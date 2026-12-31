import { Router } from 'express';
import { User, Session, UserPreferences, VfsStore, Note, CalendarEvent, ChecklistState, QuickNote, FocusState } from '../models/index.js';
import { requireDb, requireAuth, authLimiter } from '../middleware/index.js';
import { hashPassword, verifyPassword, generateSessionToken, hashSessionToken } from '../utils/crypto.js';
import { registerSchema, loginSchema, parseBody } from '../utils/validation.js';
import {
  getDefaultPrefs,
  getDefaultVfsNodes,
  getDefaultChecklist,
  getDefaultFocus,
  getDefaultNotes,
  getDefaultEvents
} from '../utils/defaults.js';
import { getConfig } from '../config/env.js';

const router = Router();

function formatUser(user) {
  return {
    id: user._id ? user._id.toString() : user.id,
    email: user.email,
    displayName: user.displayName,
    createdAt: user.createdAt
  };
}

async function seedNewUserWorkspace(userId) {
  const defaultNotes = getDefaultNotes();
  const defaultEvents = getDefaultEvents();
  const defaultFocus = getDefaultFocus();

  await Promise.all([
    UserPreferences.updateOne({ userId }, { $setOnInsert: { userId, prefs: getDefaultPrefs() } }, { upsert: true }),
    VfsStore.updateOne({ userId }, { $setOnInsert: { userId, nodes: getDefaultVfsNodes() } }, { upsert: true }),
    ChecklistState.updateOne({ userId }, { $setOnInsert: { userId, items: getDefaultChecklist() } }, { upsert: true }),
    QuickNote.updateOne({ userId }, { $setOnInsert: { userId, content: '' } }, { upsert: true }),
    FocusState.updateOne({ userId }, { $setOnInsert: { userId, ...defaultFocus } }, { upsert: true }),
    ...defaultNotes.map((n) =>
      Note.updateOne(
        { userId, noteId: n.id },
        {
          $setOnInsert: {
            userId,
            noteId: n.id,
            title: n.title,
            content: n.content,
            pinned: Boolean(n.pinned),
            createdAtMs: n.createdAt,
            updatedAtMs: n.updatedAt
          }
        },
        { upsert: true }
      )
    ),
    ...defaultEvents.map((ev) =>
      CalendarEvent.updateOne(
        { userId, eventId: ev.id },
        {
          $setOnInsert: {
            userId,
            eventId: ev.id,
            title: ev.title,
            date: ev.date,
            time: ev.time || '',
            description: ev.description || ''
          }
        },
        { upsert: true }
      )
    )
  ]);
}

async function createSessionForUser(userId) {
  const { sessionTtlMs } = getConfig();
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + sessionTtlMs);
  await Session.create({ tokenHash, userId, expiresAt });
  return { token, expiresAt: expiresAt.toISOString() };
}

router.post('/register', authLimiter, requireDb, async (req, res) => {
  const parsed = parseBody(registerSchema, req.body);
  if (!parsed.ok) return res.status(400).json({ error: parsed.error });

  const { email, displayName, password } = parsed.data;
  const existing = await User.findOne({ email }).select('_id').lean();
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const { salt, hash } = await hashPassword(password);
  const user = await User.create({
    email,
    displayName,
    passwordSalt: salt,
    passwordHash: hash
  });

  await seedNewUserWorkspace(user._id);
  const session = await createSessionForUser(user._id);

  return res.status(201).json({
    user: formatUser(user),
    token: session.token,
    expiresAt: session.expiresAt
  });
});

router.post('/login', authLimiter, requireDb, async (req, res) => {
  const parsed = parseBody(loginSchema, req.body);
  if (!parsed.ok) return res.status(400).json({ error: parsed.error });

  const { email, password } = parsed.data;
  const user = await User.findOne({ email }).lean();
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const valid = await verifyPassword(password, user.passwordSalt, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const session = await createSessionForUser(user._id);
  return res.status(200).json({
    user: formatUser(user),
    token: session.token,
    expiresAt: session.expiresAt
  });
});

router.post('/logout', requireDb, requireAuth, async (req, res) => {
  await Session.deleteOne({ _id: req.sessionId, userId: req.user._id });
  return res.status(200).json({ ok: true });
});

router.get('/me', requireDb, requireAuth, async (req, res) => {
  return res.status(200).json({ user: formatUser(req.user) });
});

export default router;
