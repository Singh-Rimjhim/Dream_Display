import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp, attachErrorHandler } from '../app.js';
import {
  hashPassword,
  verifyPassword,
  generateSessionToken,
  hashSessionToken
} from '../utils/crypto.js';
import {
  parseBody,
  registerSchema,
  loginSchema,
  noteCreateSchema,
  eventCreateSchema,
  vfsNodesArraySchema,
  prefsSchema,
  isValidSafeId
} from '../utils/validation.js';
import { VFS_ROOT_ID } from '../utils/defaults.js';

function startTestServer() {
  const app = createApp();
  attachErrorHandler(app);
  const server = http.createServer(app);
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test('crypto helpers hash and verify passwords securely with random salts', async () => {
  const a = await hashPassword('super-secret-pass');
  const b = await hashPassword('super-secret-pass');
  assert.notEqual(a.salt, b.salt);
  assert.notEqual(a.hash, b.hash);
  assert.equal(await verifyPassword('super-secret-pass', a.salt, a.hash), true);
  assert.equal(await verifyPassword('wrong-password', a.salt, a.hash), false);
  assert.equal(await verifyPassword('', a.salt, a.hash), false);

  const token = generateSessionToken();
  assert.ok(token.length >= 32);
  assert.equal(hashSessionToken(token).length, 64);
  assert.notEqual(hashSessionToken(token), token);
});

test('Zod validation schemas accept valid input and reject invalid/unsafe payloads', () => {
  const regOk = parseBody(registerSchema, {
    email: '  USER@Example.COM ',
    displayName: 'Alex',
    password: 'password123'
  });
  assert.equal(regOk.ok, true);
  assert.equal(regOk.data.email, 'user@example.com');

  const regShort = parseBody(registerSchema, {
    email: 'bad',
    displayName: '',
    password: 'short'
  });
  assert.equal(regShort.ok, false);
  assert.ok(typeof regShort.error === 'string' && regShort.error.length > 0);

  assert.equal(parseBody(loginSchema, { email: 'a@b.co', password: 'x' }).ok, true);
  assert.equal(parseBody(noteCreateSchema, { title: 'Hi', content: 'Body' }).ok, true);
  assert.equal(parseBody(eventCreateSchema, { title: 'Demo', date: '2026-12-31' }).ok, true);
  assert.equal(parseBody(eventCreateSchema, { title: 'Demo', date: '12/31/2026' }).ok, false);
  assert.equal(
    parseBody(vfsNodesArraySchema, [{ id: VFS_ROOT_ID, parentId: null, name: 'Home', type: 'folder' }]).ok,
    true
  );
  assert.equal(parseBody(vfsNodesArraySchema, []).ok, false);
  assert.equal(parseBody(prefsSchema, { theme: 'dark', dockPosition: 'left' }).ok, true);
  assert.equal(parseBody(prefsSchema, { theme: 'neon-invalid' }).ok, false);
  assert.equal(isValidSafeId('node_123-abc'), true);
  assert.equal(isValidSafeId('$where'), false);
  assert.equal(isValidSafeId('../etc/passwd'), false);
});

test('Express API serves honest health status, security headers, 404 JSON, 400 malformed JSON, and 503 when DB is offline', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    // Health endpoint returns 200 with honest disconnected DB state
    const healthRes = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers.get('x-powered-by'), null);
    assert.equal(healthRes.headers.get('x-frame-options'), null);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');
    assert.equal(health.database.connected, false);
    assert.ok(['unconfigured', 'disconnected', 'error'].includes(health.database.status));

    // Unknown API route returns 404 JSON
    const missingRes = await fetch(`${baseUrl}/api/v1/does-not-exist`);
    assert.equal(missingRes.status, 404);
    const missing = await missingRes.json();
    assert.equal(missing.error, 'API endpoint not found');

    // Malformed JSON returns 400 JSON
    const badJsonRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json'
    });
    assert.equal(badJsonRes.status, 400);

    // DB-backed routes honestly return 503 when MongoDB is not connected
    for (const [method, url] of [
      ['POST', '/api/v1/auth/register'],
      ['POST', '/api/v1/auth/login'],
      ['GET', '/api/v1/auth/me'],
      ['GET', '/api/v1/workspace'],
      ['GET', '/api/v1/notes'],
      ['GET', '/api/v1/events'],
      ['GET', '/api/v1/vfs'],
      ['GET', '/api/v1/preferences']
    ]) {
      const res = await fetch(`${baseUrl}${url}`, {
        method,
        headers: method === 'POST' ? { 'Content-Type': 'application/json' } : {},
        body: method === 'POST' ? JSON.stringify({}) : undefined
      });
      assert.equal(res.status, 503, `Expected 503 for ${method} ${url}, got ${res.status}`);
      const payload = await res.json();
      assert.ok(payload.error, `Expected error message for ${method} ${url}`);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
