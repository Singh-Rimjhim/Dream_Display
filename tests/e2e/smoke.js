// End-to-End Express + React Production Build Smoke Test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createApp, attachErrorHandler } from '../../server/app.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CLIENT_DIST = path.join(ROOT, 'client', 'dist');

async function run() {
  const indexHtmlPath = path.join(CLIENT_DIST, 'index.html');
  assert.ok(fs.existsSync(indexHtmlPath), 'client/dist/index.html missing — run "npm run build" first.');

  const app = createApp();
  app.use(express.static(CLIENT_DIST, { index: 'index.html' }));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
    res.sendFile(indexHtmlPath);
  });
  attachErrorHandler(app);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. HTML entry point
    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    assert.match(homeRes.headers.get('content-type') || '', /text\/html/);
    const html = await homeRes.text();
    assert.ok(html.includes('Dream Desktop'));
    assert.ok(html.includes('id="root"'));

    // 2. Built JS and CSS assets referenced by client/dist/index.html
    const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
    assert.ok(assets.length >= 2, `Expected built JS & CSS assets in dist/index.html, got ${assets.length}`);
    for (const rel of assets) {
      const res = await fetch(`${baseUrl}${rel}`);
      assert.equal(res.status, 200, `Failed to serve built asset: ${rel}`);
      if (rel.endsWith('.js')) {
        assert.match(res.headers.get('content-type') || '', /javascript/);
      } else if (rel.endsWith('.css')) {
        assert.match(res.headers.get('content-type') || '', /text\/css/);
      }
    }

    // 3. API health endpoint
    const healthRes = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');
    assert.equal(typeof health.database?.connected, 'boolean');

    // 4. Unknown API endpoint returns 404 JSON
    const missingApi = await fetch(`${baseUrl}/api/v1/nonexistent`);
    assert.equal(missingApi.status, 404);
    assert.match(missingApi.headers.get('content-type') || '', /application\/json/);

    // 5. SPA fallback serves index.html for client-side paths
    const spaRes = await fetch(`${baseUrl}/workspace/settings`);
    assert.equal(spaRes.status, 200);
    assert.match(spaRes.headers.get('content-type') || '', /text\/html/);

    // 6. Path traversal guard check
    const travRes = await new Promise((resolve, reject) => {
      http
        .get({ host: '127.0.0.1', port: addr.port, path: '/%2e%2e/package.json' }, (res) => {
          let body = '';
          res.on('data', (chunk) => (body += chunk));
          res.on('end', () => resolve({ status: res.statusCode, body }));
        })
        .on('error', reject);
    });
    assert.ok(
      [200, 400, 403, 404].includes(travRes.status),
      `Unexpected status for traversal attempt: ${travRes.status}`
    );
    assert.ok(!travRes.body.includes('"mongoose"'), 'Path traversal must never expose package.json');

    console.log(`E2E smoke passed: ${assets.length} built assets, /api/v1/health ok, SPA fallback ok, traversal blocked.`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

run().catch((err) => {
  console.error('E2E smoke test failed:', err);
  process.exit(1);
});
