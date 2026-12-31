import test from 'node:test';
import assert from 'node:assert/strict';

import { evaluateExpression } from '../../client/src/core/calculatorEngine.js';
import { VirtualFileSystem, VFS_ROOT_ID, createDefaultVfs } from '../../client/src/core/vfs.js';
import { buildSearchResults } from '../../client/src/core/searchIndex.js';
import { validateBackupPayload, buildBackupPayload } from '../../client/src/core/backup.js';
import { formatTimerSeconds } from '../../client/src/core/focusTimer.js';
import { mergePrefs, DEFAULT_PREFS } from '../../client/src/core/state.js';
import { escapeHtml, formatBytes, clamp } from '../../client/src/core/dom.js';

test('calculator evaluates arithmetic, precedence, parentheses, and unary signs', () => {
  assert.deepEqual(evaluateExpression('2 + 3 * 4'), { ok: true, value: '14' });
  assert.deepEqual(evaluateExpression('(2 + 3) * 4'), { ok: true, value: '20' });
  assert.deepEqual(evaluateExpression('0.1 + 0.2'), { ok: true, value: '0.3' });
  assert.deepEqual(evaluateExpression('10 % 3'), { ok: true, value: '1' });
  assert.deepEqual(evaluateExpression('-5 + 12'), { ok: true, value: '7' });
  assert.deepEqual(evaluateExpression('9 ÷ 3 × 2'), { ok: true, value: '6' });
});

test('calculator rejects division by zero and unsafe input', () => {
  assert.equal(evaluateExpression('10 / 0').ok, false);
  assert.equal(evaluateExpression('5 % 0').ok, false);
  assert.equal(evaluateExpression('(2 + 3').ok, false);
  assert.equal(evaluateExpression('alert(1)').ok, false);
});

test('virtual filesystem supports folder/file CRUD, copy, move, cycle guard, and recycle bin', () => {
  const vfs = new VirtualFileSystem(createDefaultVfs());
  const folder = vfs.createFolder(VFS_ROOT_ID, 'Specs');
  assert.ok(folder);
  const sub = vfs.createFolder(folder.id, 'Drafts');
  assert.ok(sub);

  // Prevent moving folder into its own descendant
  assert.equal(vfs.move(folder.id, sub.id), false);

  // Create, edit, rename file
  const file = vfs.createFile(folder.id, 'plan.txt', 'hello');
  vfs.updateFileContent(file.id, 'hello world');
  assert.equal(vfs.getNode(file.id).content, 'hello world');
  vfs.rename(file.id, 'roadmap.txt');
  assert.equal(vfs.getNode(file.id).name, 'roadmap.txt');

  // Copy & trash/restore
  const copy = vfs.copy(file.id, sub.id);
  assert.ok(copy);
  assert.equal(copy.content, 'hello world');
  assert.equal(vfs.moveToTrash(folder.id), true);
  assert.equal(vfs.getNode(folder.id).trashed, true);
  assert.equal(vfs.getNode(sub.id).trashed, true);
  assert.equal(vfs.restoreFromTrash(folder.id), true);
  assert.equal(vfs.getNode(folder.id).trashed, false);
  assert.equal(vfs.getNode(sub.id).trashed, false);
  assert.equal(vfs.getNode(VFS_ROOT_ID).trashed, false);
});

test('global search returns grouped results across apps, files, notes, and events', () => {
  const vfs = new VirtualFileSystem(createDefaultVfs());
  const groups = buildSearchResults('dream', {
    files: vfs.getAll(),
    notes: [{ id: 'n1', title: 'Dream plan', content: 'Build workspace' }],
    events: [{ id: 'e1', title: 'Dream demo', date: '2026-12-28', time: '09:00' }]
  });
  const names = groups.map((g) => g.group);
  assert.ok(names.includes('Applications') || names.includes('Virtual Files'));
  assert.ok(names.includes('Notes'));
  assert.ok(names.includes('Calendar Events'));
});

test('backup payload validation accepts valid exports and rejects corrupted files', () => {
  const valid = buildBackupPayload({
    prefs: DEFAULT_PREFS,
    vfsNodes: createDefaultVfs(),
    notes: [{ id: 'n1', title: 'Test', content: 'ok' }],
    events: [{ id: 'e1', title: 'Meet', date: '2026-12-28' }],
    checklist: [],
    quickNote: 'hi',
    focus: { focusMinutes: 25, breakMinutes: 5 }
  });
  assert.equal(validateBackupPayload(valid).ok, true);

  assert.equal(validateBackupPayload(null).ok, false);
  assert.equal(validateBackupPayload({ app: 'Wrong', schemaVersion: 1, data: {} }).ok, false);
  assert.equal(validateBackupPayload({ app: 'Dream Desktop', schemaVersion: 99, data: {} }).ok, false);
  assert.equal(validateBackupPayload({ app: 'Dream Desktop', schemaVersion: 1, data: { notes: 'bad' } }).ok, false);
  assert.equal(validateBackupPayload({ app: 'Dream Desktop', schemaVersion: 1, data: { vfs: [] } }).ok, false);
});

test('DOM utilities and prefs merging behave safely', () => {
  assert.equal(escapeHtml('<script>"\'&'), '&lt;script&gt;&quot;&#39;&amp;');
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(1024), '1.0 KB');
  assert.equal(clamp(150, 0, 100), 100);
  assert.equal(formatTimerSeconds(125), '02:05');

  const merged = mergePrefs({ theme: 'light', wallpaper: { presetId: 'aurora' } });
  assert.equal(merged.theme, 'light');
  assert.equal(merged.wallpaper.presetId, 'aurora');
  assert.equal(merged.wallpaper.fit, 'cover');
});
