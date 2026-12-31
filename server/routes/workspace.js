import { Router } from 'express';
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
import { migrateLocalSchema, parseBody } from '../utils/validation.js';
import { getDefaultPrefs, getDefaultVfsNodes, getDefaultChecklist, getDefaultFocus } from '../utils/defaults.js';

const router = Router();

router.use(requireDb, requireAuth);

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

router.get('/', async (req, res) => {
  const userId = req.user._id;
  const [prefsDoc, vfsDoc, notesDocs, eventDocs, checklistDoc, quickNoteDoc, focusDoc] = await Promise.all([
    UserPreferences.findOne({ userId }).lean(),
    VfsStore.findOne({ userId }).lean(),
    Note.find({ userId }).sort({ pinned: -1, updatedAtMs: -1 }).lean(),
    CalendarEvent.find({ userId }).sort({ date: 1, time: 1 }).lean(),
    ChecklistState.findOne({ userId }).lean(),
    QuickNote.findOne({ userId }).lean(),
    FocusState.findOne({ userId }).lean()
  ]);

  res.status(200).json({
    prefs: prefsDoc?.prefs || getDefaultPrefs(),
    vfs: Array.isArray(vfsDoc?.nodes) ? vfsDoc.nodes : getDefaultVfsNodes(),
    notes: notesDocs.map(mapNote),
    events: eventDocs.map(mapEvent),
    checklist: Array.isArray(checklistDoc?.items) ? checklistDoc.items : getDefaultChecklist(),
    quickNote: typeof quickNoteDoc?.content === 'string' ? quickNoteDoc.content : '',
    focus: focusDoc
      ? {
          focusMinutes: focusDoc.focusMinutes,
          breakMinutes: focusDoc.breakMinutes,
          longBreakMinutes: focusDoc.longBreakMinutes,
          task: focusDoc.task,
          ambientEnabled: Boolean(focusDoc.ambientEnabled),
          sessionsCompleted: focusDoc.sessionsCompleted,
          history: Array.isArray(focusDoc.history) ? focusDoc.history : []
        }
      : getDefaultFocus()
  });
});

router.post('/migrate-local', async (req, res) => {
  const parsed = parseBody(migrateLocalSchema, req.body);
  if (!parsed.ok) return res.status(400).json({ error: parsed.error });

  const userId = req.user._id;
  const { overwrite, prefs, vfs, notes, events, checklist, quickNote, focus } = parsed.data;
  const migrated = [];

  if (prefs) {
    const safePrefs = {
      ...getDefaultPrefs(),
      ...prefs,
      wallpaper: {
        ...getDefaultPrefs().wallpaper,
        ...(prefs.wallpaper || {}),
        imageSrc: null
      }
    };
    await UserPreferences.findOneAndUpdate(
      { userId },
      { $set: { prefs: safePrefs } },
      { upsert: true }
    );
    migrated.push('preferences');
  }

  if (vfs) {
    await VfsStore.findOneAndUpdate(
      { userId },
      { $set: { nodes: vfs } },
      { upsert: true }
    );
    migrated.push('virtual files');
  }

  if (Array.isArray(notes)) {
    if (overwrite) await Note.deleteMany({ userId });
    const now = Date.now();
    await Promise.all(
      notes.map((n) =>
        Note.findOneAndUpdate(
          { userId, noteId: n.id },
          {
            $set: {
              title: n.title,
              content: n.content || '',
              pinned: Boolean(n.pinned),
              createdAtMs: n.createdAt || now,
              updatedAtMs: n.updatedAt || now
            }
          },
          { upsert: true }
        )
      )
    );
    migrated.push('notes');
  }

  if (Array.isArray(events)) {
    if (overwrite) await CalendarEvent.deleteMany({ userId });
    await Promise.all(
      events.map((ev) =>
        CalendarEvent.findOneAndUpdate(
          { userId, eventId: ev.id },
          {
            $set: {
              title: ev.title,
              date: ev.date,
              time: ev.time || '',
              description: ev.description || ''
            }
          },
          { upsert: true }
        )
      )
    );
    migrated.push('calendar events');
  }

  if (Array.isArray(checklist)) {
    await ChecklistState.findOneAndUpdate(
      { userId },
      { $set: { items: checklist } },
      { upsert: true }
    );
    migrated.push('checklist');
  }

  if (typeof quickNote === 'string') {
    await QuickNote.findOneAndUpdate(
      { userId },
      { $set: { content: quickNote } },
      { upsert: true }
    );
    migrated.push('quick note');
  }

  if (focus) {
    await FocusState.findOneAndUpdate(
      { userId },
      { $set: { ...getDefaultFocus(), ...focus } },
      { upsert: true }
    );
    migrated.push('focus history');
  }

  res.status(200).json({ ok: true, migrated });
});

export default router;
