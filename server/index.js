import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { createApp, attachErrorHandler } from './app.js';
import { getConfig } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const CLIENT_DIR = path.join(ROOT_DIR, 'client');
const CLIENT_DIST = path.join(CLIENT_DIR, 'dist');

async function startServer() {
  const config = getConfig();
  const app = createApp();

  await connectDatabase(config.mongoUri);

  const useStaticDist = config.isProd || fs.existsSync(path.join(CLIENT_DIST, 'index.html'));

  if (!useStaticDist && !config.isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      configFile: path.join(CLIENT_DIR, 'vite.config.js'),
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(CLIENT_DIST, { index: false }));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
      const indexFile = path.join(CLIENT_DIST, 'index.html');
      if (!fs.existsSync(indexFile)) {
        return res.status(503).send('Client build missing. Run "npm run build" first.');
      }
      return res.sendFile(indexFile);
    });
  }

  attachErrorHandler(app);

  const server = app.listen(config.port, config.host, () => {
    console.log(`Dream Desktop MERN server running at http://${config.host}:${config.port} (${config.nodeEnv})`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start Dream Desktop server:', err);
  process.exit(1);
});
