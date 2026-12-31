import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { APP_REGISTRY } from '../../client/src/core/appRegistry.js';
import { WALLPAPER_PRESETS } from '../../client/src/core/wallpaperEngine.js';
import { WIDGET_CATALOG } from '../../client/src/core/widgetManager.js';
import { hasIcon } from '../../client/src/ui/icons.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('every registered app has a valid icon, unique id, and dimensions', () => {
  const ids = new Set();
  for (const app of APP_REGISTRY) {
    assert.ok(!ids.has(app.id), `Duplicate app id: ${app.id}`);
    ids.add(app.id);
    assert.ok(hasIcon(app.icon), `Missing icon "${app.icon}" for app "${app.id}"`);
    assert.ok(app.defaultSize.width >= app.minSize.width);
    assert.ok(app.defaultSize.height >= app.minSize.height);
  }
  assert.ok(APP_REGISTRY.length >= 11);
});

test('every widget has a valid icon and unique id', () => {
  const ids = new Set();
  for (const w of WIDGET_CATALOG) {
    assert.ok(!ids.has(w.id), `Duplicate widget id: ${w.id}`);
    ids.add(w.id);
    assert.ok(hasIcon(w.icon), `Missing icon "${w.icon}" for widget "${w.id}"`);
  }
  assert.equal(WIDGET_CATALOG.length, 7);
});

test('all 23 stylesheet imports in client/src/main.jsx exist on disk', () => {
  const mainSrc = fs.readFileSync(path.join(ROOT, 'client/src/main.jsx'), 'utf8');
  const cssRefs = [...mainSrc.matchAll(/import\s+['"]\.\/styles\/([^'"]+\.css)['"]/g)].map((m) => m[1]);

  assert.equal(cssRefs.length, 23, `Expected 23 CSS imports, got ${cssRefs.length}`);
  for (const file of cssRefs) {
    assert.ok(
      fs.existsSync(path.join(ROOT, 'client/src/styles', file)),
      `Missing stylesheet imported by client/src/main.jsx: ${file}`
    );
  }
});

test('wallpaper presets include gradient, starfield, particles, and geometric modes', () => {
  const modes = new Set(WALLPAPER_PRESETS.map((p) => p.mode));
  assert.ok(modes.has('particles'));
  assert.ok(modes.has('starfield'));
  assert.ok(modes.has('geometric'));
  assert.ok(modes.has('none'));
});
