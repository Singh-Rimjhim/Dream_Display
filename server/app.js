import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import workspaceRouter from './routes/workspace.js';
import {
  createPreferencesRouter,
  createVfsRouter,
  createNotesRouter,
  createEventsRouter,
  createChecklistRouter,
  createQuickNoteRouter,
  createFocusRouter
} from './routes/data.js';
import { apiLimiter, requestLogger, errorHandler } from './middleware/index.js';
import { getConfig } from './config/env.js';

export function createApp() {
  const config = getConfig();
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: false,
      frameguard: false,
      crossOriginEmbedderPolicy: false
    })
  );

  if (config.corsOrigins.length > 0) {
    app.use(
      cors({
        origin(origin, cb) {
          if (!origin || config.corsOrigins.includes(origin)) return cb(null, true);
          return cb(null, false);
        },
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        maxAge: 600
      })
    );
  }

  app.use(express.json({ limit: '2mb' }));
  app.use(requestLogger);

  const v1 = express.Router();
  v1.use(apiLimiter);
  v1.use('/health', healthRouter);
  v1.use('/auth', authRouter);
  v1.use('/workspace', workspaceRouter);
  v1.use('/preferences', createPreferencesRouter());
  v1.use('/vfs', createVfsRouter());
  v1.use('/notes', createNotesRouter());
  v1.use('/events', createEventsRouter());
  v1.use('/checklist', createChecklistRouter());
  v1.use('/quick-note', createQuickNoteRouter());
  v1.use('/focus', createFocusRouter());

  v1.use((_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  app.use('/api/v1', v1);

  return app;
}

export function attachErrorHandler(app) {
  app.use(errorHandler);
}
