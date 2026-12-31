import { Router } from 'express';
import crypto from 'node:crypto';
import {
  UserPreferences,
  VfsStore,
  Note,
  CalendarEvent,
  ChecklistState,
  QuickNote,
  FocusState
} from '../models/index.js';
import { requireDb, requireAuth } from '../middleware/index.js';
import {
  parseBody,
  isValidSafeId,
  prefsSchema,
  vfsNodesArraySchema,
  noteCreateSchema,
  noteUpdateSchema,
  eventCreateSchema,
  eventUpdateSchema,
  checklistSchema,
  quickNoteSchema,
  focusSchema
} from '../utils/validation.js';
import {
  getDefaultPrefs,
  getDefaultVfsNodes,
  getDefaultChecklist,
  getDefaultFocus
} from '../utils/defaults.js';

function mapNote(doc) {
  return {
    id: doc.noteId,
    title: doc.title,
    content: doc.content,
    pinned: Boolean(doc.pinned),
    createdAt: doc.createdAtMs,
    updatedAt: doc.updatedAtMs
  };
}

function mapEvent(doc) {
  return {
    id: doc.eventId,
    title: doc.title,
    date: doc.date,
    time: doc.time || '',
    description: doc.description || ''
  };
}

function createId(prefix) {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

export function createPreferencesRouter() {
  const r = Router();
  r.use(requireDb, requireAuth);

  r.get('/', async (req, res) => {
    const doc = await UserPreferences.findOne({ userId: req.user._id }).lean();
    res.json({ prefs: doc?.prefs || getDefaultPrefs() });
  });

  r.put('/', async (req, res) => {
    const parsed = parseBody(prefsSchema, req.body?.prefs ?? req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });

    const existing = await UserPreferences.findOne({ userId: req.user._id }).lean();
    const base = { ...getDefaultPrefs(), ...(existing?.prefs || {}) };
    const patch = parsed.data;
    const merged = {
      ...base,
      ...patch,
      wallpaper: patch.wallpaper ? { ...(base.wallpaper || {}), ...patch.wallpaper, imageSrc: null } : base.wallpaper,
      weatherConfig: patch.weatherConfig ? { ...(base.weatherConfig || {}), ...patch.weatherConfig } : base.weatherConfig,
      widgetStates: patch.widgetStates ? { ...(base.widgetStates || {}), ...patch.widgetStates } : base.widgetStates
    };

    await UserPreferences.findOneAndUpdate(
      { userId: req.user._id },
      { $set: { prefs: merged } },
      { upsert: true }
    );
    return res.json({ prefs: merged });
  });

  r.post('/reset', async (req, res) => {
    const defaults = getDefaultPrefs();
    await UserPreferences.findOneAndUpdate(
      { userId: req.user._id },
      { $set: { prefs: defaults } },
      { upsert: true }
    );
    return res.json({ prefs: defaults });
  });

  return r;
}

export function createVfsRouter() {
  const r = Router();
  r.use(requireDb, requireAuth);

  r.get('/', async (req, res) => {
    const doc = await VfsStore.findOne({ userId: req.user._id }).lean();
    res.json({ nodes: Array.isArray(doc?.nodes) ? doc.nodes : getDefaultVfsNodes() });
  });

  r.put('/', async (req, res) => {
    const parsed = parseBody(vfsNodesArraySchema, req.body?.nodes ?? req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });
    await VfsStore.findOneAndUpdate(
      { userId: req.user._id },
      { $set: { nodes: parsed.data } },
      { upsert: true }
    );
    return res.json({ nodes: parsed.data });
  });

  return r;
}

export function createNotesRouter() {
  const r = Router();
  r.use(requireDb, requireAuth);

  r.get('/', async (req, res) => {
    const docs = await Note.find({ userId: req.user._id }).sort({ pinned: -1, updatedAtMs: -1 }).lean();
    res.json({ notes: docs.map(mapNote) });
  });

  r.post('/', async (req, res) => {
    const parsed = parseBody(noteCreateSchema, req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });
    const now = Date.now();
    const noteId = parsed.data.id || createId('note');
    const doc = await Note.findOneAndUpdate(
      { userId: req.user._id, noteId },
      {
        $set: {
          title: parsed.data.title,
          content: parsed.data.content,
          pinned: Boolean(parsed.data.pinned),
          createdAtMs: parsed.data.createdAt || now,
          updatedAtMs: parsed.data.updatedAt || now
        }
      },
      { upsert: true, new: true }
    ).lean();
    return res.status(201).json({ note: mapNote(doc) });
  });

  r.put('/:id', async (req, res) => {
    if (!isValidSafeId(req.params.id)) return res.status(400).json({ error: 'Invalid note id' });
    const parsed = parseBody(noteUpdateSchema, req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });

    const update = { updatedAtMs: parsed.data.updatedAt || Date.now() };
    if (parsed.data.title !== undefined) update.title = parsed.data.title;
    if (parsed.data.content !== undefined) update.content = parsed.data.content;
    if (parsed.data.pinned !== undefined) update.pinned = parsed.data.pinned;

    const doc = await Note.findOneAndUpdate(
      { userId: req.user._id, noteId: req.params.id },
      { $set: update },
      { new: true }
    ).lean();
    if (!doc) return res.status(404).json({ error: 'Note not found' });
    return res.json({ note: mapNote(doc) });
  });

  r.delete('/:id', async (req, res) => {
    if (!isValidSafeId(req.params.id)) return res.status(400).json({ error: 'Invalid note id' });
    const result = await Note.deleteOne({ userId: req.user._id, noteId: req.params.id });
    if (result.deletedCount === 0) return res.status(404).json({ error: 'Note not found' });
    return res.json({ ok: true });
  });

  return r;
}

export function createEventsRouter() {
  const r = Router();
  r.use(requireDb, requireAuth);

  r.get('/', async (req, res) => {
    const docs = await CalendarEvent.find({ userId: req.user._id }).sort({ date: 1, time: 1 }).lean();
    res.json({ events: docs.map(mapEvent) });
  });

  r.post('/', async (req, res) => {
    const parsed = parseBody(eventCreateSchema, req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });
    const eventId = parsed.data.id || createId('ev');
    const doc = await CalendarEvent.findOneAndUpdate(
      { userId: req.user._id, eventId },
      {
        $set: {
          title: parsed.data.title,
          date: parsed.data.date,
          time: parsed.data.time || '',
          description: parsed.data.description || ''
        }
      },
      { upsert: true, new: true }
    ).lean();
    return res.status(201).json({ event: mapEvent(doc) });
  });

  r.put('/:id', async (req, res) => {
    if (!isValidSafeId(req.params.id)) return res.status(400).json({ error: 'Invalid event id' });
    const parsed = parseBody(eventUpdateSchema, req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });

    const doc = await CalendarEvent.findOneAndUpdate(
      { userId: req.user._id, eventId: req.params.id },
      { $set: parsed.data },
      { new: true }
    ).lean();
    if (!doc) return res.status(404).json({ error: 'Event not found' });
    return res.json({ event: mapEvent(doc) });
  });

  r.delete('/:id', async (req, res) => {
    if (!isValidSafeId(req.params.id)) return res.status(400).json({ error: 'Invalid event id' });
    const result = await CalendarEvent.deleteOne({ userId: req.user._id, eventId: req.params.id });
    if (result.deletedCount === 0) return res.status(404).json({ error: 'Event not found' });
    return res.json({ ok: true });
  });

  return r;
}

export function createChecklistRouter() {
  const r = Router();
  r.use(requireDb, requireAuth);

  r.get('/', async (req, res) => {
    const doc = await ChecklistState.findOne({ userId: req.user._id }).lean();
    res.json({ items: Array.isArray(doc?.items) ? doc.items : getDefaultChecklist() });
  });

  r.put('/', async (req, res) => {
    const parsed = parseBody(checklistSchema, req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });
    await ChecklistState.findOneAndUpdate(
      { userId: req.user._id },
      { $set: { items: parsed.data.items } },
      { upsert: true }
    );
    return res.json({ items: parsed.data.items });
  });

  return r;
}

export function createQuickNoteRouter() {
  const r = Router();
  r.use(requireDb, requireAuth);

  r.get('/', async (req, res) => {
    const doc = await QuickNote.findOne({ userId: req.user._id }).lean();
    res.json({ content: typeof doc?.content === 'string' ? doc.content : '' });
  });

  r.put('/', async (req, res) => {
    const parsed = parseBody(quickNoteSchema, req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });
    await QuickNote.findOneAndUpdate(
      { userId: req.user._id },
      { $set: { content: parsed.data.content } },
      { upsert: true }
    );
    return res.json({ content: parsed.data.content });
  });

  return r;
}

export function createFocusRouter() {
  const r = Router();
  r.use(requireDb, requireAuth);

  r.get('/', async (req, res) => {
    const doc = await FocusState.findOne({ userId: req.user._id }).lean();
    if (!doc) return res.json({ focus: getDefaultFocus() });
    return res.json({
      focus: {
        focusMinutes: doc.focusMinutes,
        breakMinutes: doc.breakMinutes,
        longBreakMinutes: doc.longBreakMinutes,
        task: doc.task,
        ambientEnabled: Boolean(doc.ambientEnabled),
        sessionsCompleted: doc.sessionsCompleted,
        history: Array.isArray(doc.history) ? doc.history : []
      }
    });
  });

  r.put('/', async (req, res) => {
    const parsed = parseBody(focusSchema, req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });
    const existing = await FocusState.findOne({ userId: req.user._id }).lean();
    const merged = {
      ...getDefaultFocus(),
      ...(existing ? {
        focusMinutes: existing.focusMinutes,
        breakMinutes: existing.breakMinutes,
        longBreakMinutes: existing.longBreakMinutes,
        task: existing.task,
        ambientEnabled: existing.ambientEnabled,
        sessionsCompleted: existing.sessionsCompleted,
        history: existing.history || []
      } : {}),
      ...parsed.data
    };
    await FocusState.findOneAndUpdate(
      { userId: req.user._id },
      { $set: merged },
      { upsert: true }
    );
    return res.json({ focus: merged });
  });

  return r;
}
