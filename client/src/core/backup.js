// JSON Export, Import & Strict Schema Validation for Dream Desktop
import { loadData, saveData } from './storage.js';
import { VFS_ROOT_ID } from './vfs.js';

export const BACKUP_SCHEMA_VERSION = 1;

export function buildBackupPayload({ prefs, vfsNodes, notes, events, checklist, quickNote, focus } = {}) {
  return {
    app: 'Dream Desktop',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      prefs: prefs ?? loadData('prefs', null),
      vfs: vfsNodes ?? loadData('vfs', null),
      notes: notes ?? loadData('notes', null),
      calendar_events: events ?? loadData('calendar_events', null),
      checklist: checklist ?? loadData('checklist', null),
      quick_note: quickNote ?? loadData('quick_note', ''),
      focus: focus ?? loadData('focus', null)
    }
  };
}

export function validateBackupPayload(input) {
  const errors = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['Backup file must be a JSON object.'] };
  }
  if (input.app !== 'Dream Desktop') {
    errors.push('Missing or invalid "app" identifier (expected "Dream Desktop").');
  }
  if (typeof input.schemaVersion !== 'number' || input.schemaVersion > BACKUP_SCHEMA_VERSION) {
    errors.push(`Unsupported schemaVersion: ${String(input.schemaVersion)}.`);
  }
  const data = input.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, errors: [...errors, 'Missing or invalid "data" section.'] };
  }

  if (data.prefs !== null && data.prefs !== undefined && (typeof data.prefs !== 'object' || Array.isArray(data.prefs))) {
    errors.push('"data.prefs" must be an object.');
  }
  if (data.vfs !== null && data.vfs !== undefined) {
    if (!Array.isArray(data.vfs) || !data.vfs.some((n) => n && n.id === VFS_ROOT_ID)) {
      errors.push('"data.vfs" must be an array containing the root folder.');
    }
  }
  if (data.notes !== null && data.notes !== undefined) {
    if (!Array.isArray(data.notes) || !data.notes.every((n) => n && typeof n.id === 'string' && typeof n.title === 'string')) {
      errors.push('"data.notes" must be an array of note objects with id and title.');
    }
  }
  if (data.calendar_events !== null && data.calendar_events !== undefined) {
    if (!Array.isArray(data.calendar_events) || !data.calendar_events.every((e) => e && typeof e.id === 'string' && typeof e.title === 'string' && typeof e.date === 'string')) {
      errors.push('"data.calendar_events" must be an array of event objects with id, title, and date.');
    }
  }
  if (data.checklist !== null && data.checklist !== undefined && !Array.isArray(data.checklist)) {
    errors.push('"data.checklist" must be an array.');
  }
  if (data.quick_note !== undefined && data.quick_note !== null && typeof data.quick_note !== 'string') {
    errors.push('"data.quick_note" must be a string.');
  }
  if (data.focus !== null && data.focus !== undefined && (typeof data.focus !== 'object' || Array.isArray(data.focus))) {
    errors.push('"data.focus" must be an object.');
  }

  return { ok: errors.length === 0, errors, data: errors.length === 0 ? data : null };
}

export function applyBackupData(data, { stateStore, vfs } = {}) {
  const applied = [];
  if (data.prefs && stateStore) {
    stateStore.updatePrefs(data.prefs);
    applied.push('preferences');
  } else if (data.prefs) {
    saveData('prefs', data.prefs);
    applied.push('preferences');
  }
  if (data.vfs) {
    if (vfs) vfs.replaceAll(data.vfs);
    else saveData('vfs', data.vfs);
    applied.push('virtual files');
  }
  if (data.notes) {
    saveData('notes', data.notes);
    applied.push('notes');
  }
  if (data.calendar_events) {
    saveData('calendar_events', data.calendar_events);
    applied.push('calendar events');
  }
  if (data.checklist) {
    saveData('checklist', data.checklist);
    applied.push('checklist');
  }
  if (typeof data.quick_note === 'string') {
    saveData('quick_note', data.quick_note);
    applied.push('quick notes');
  }
  if (data.focus) {
    saveData('focus', data.focus);
    applied.push('focus history');
  }
  return applied;
}

export function downloadJsonFile(payload, filename = 'dream-desktop-backup.json') {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
