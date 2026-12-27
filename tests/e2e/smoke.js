// End-to-End HTTP Server, Module Graph & Asset Smoke Test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStaticServer } from '../../scripts/serve.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function collectLocalImports(filePath, seen = new Set()) {
  const abs = path.resolve(filePath);
  if (seen.has(abs)) return seen;
  seen.add(abs);
  const src = fs.readFileSync(abs, 'utf8');
  const dir = path.dirname(abs);
  const re = /(?:import|export)\s+(?:[^'"]*from\s+)?['"](\.[^'"]+)['"]/g;
  for (const m of src.matchAll(re)) {
    const target = path.resolve(dir, m[1]);
    assert.ok(fs.existsSync(target), `Broken ES module import "${m[1]}" in ${path.relative(ROOT, abs)}`);
    collectLocalImports(target, seen);
  }
  return seen;
}

async function run() {
  // 1. Validate entire ES module import graph starting at src/main.js
  const modules = collectLocalImports(path.join(ROOT, 'src/main.js'));
  assert.ok(modules.size >= 30, `Expected >= 30 reachable modules, got ${modules.size}`);

  // 2. Start local static server on ephemeral port and verify serving
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    assert.match(homeRes.headers.get('content-type') || '', /text\/html/);
    const html = await homeRes.text();
    assert.ok(html.includes('Dream Desktop'));
    assert.ok(html.includes('src/main.js'));

    // Fetch every stylesheet referenced by index.html
    const cssLinks = [...html.matchAll(/href="(src\/styles\/[^"]+)"/g)].map((m) => m[1]);
    assert.ok(cssLinks.length >= 15);
    for (const rel of cssLinks) {
      const res = await fetch(`${baseUrl}/${rel}`);
      assert.equal(res.status, 200, `Failed to serve CSS: ${rel}`);
      assert.match(res.headers.get('content-type') || '', /text\/css/);
    }

    // Fetch every reachable JS module via HTTP
    for (const abs of modules) {
      const rel = path.relative(ROOT, abs).replace(/\\/g, '/');
      const res = await fetch(`${baseUrl}/${rel}`);
      assert.equal(res.status, 200, `Failed to serve JS module: ${rel}`);
      assert.match(res.headers.get('content-type') || '', /javascript/);
    }

    // Path traversal guard check using raw http.get so client does not normalize path
    const travStatus = await new Promise((resolve, reject) => {
      http.get({ host: '127.0.0.1', port: addr.port, path: '/%2e%2e/package.json' }, (res) => {
        res.resume();
        resolve(res.statusCode);
      }).on('error', reject);
    });
    assert.equal(travStatus, 403, `Expected 403 for traversal attempt, got ${travStatus}`);

    // 404 check
    const missRes = await fetch(`${baseUrl}/does-not-exist.xyz`);
    assert.equal(missRes.status, 404);

    console.log(`E2E smoke passed: ${cssLinks.length} CSS files, ${modules.size} ES modules, path traversal blocked.`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

run().catch((err) => {
  console.error('E2E smoke test failed:', err);
  process.exit(1);
});
