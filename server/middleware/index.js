import { rateLimit } from 'express-rate-limit';
import { isDbConnected } from '../config/db.js';
import { Session, User } from '../models/index.js';
import { hashSessionToken } from '../utils/crypto.js';

export function requireDb(req, res, next) {
  if (!isDbConnected()) {
    return res.status(503).json({
      error: 'Database unavailable',
      message: 'MongoDB is not connected. Set MONGODB_URI on the server to enable accounts and cloud sync; Dream Desktop continues working locally.'
    });
  }
  return next();
}

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const token = header.slice(7).trim();
  if (!token || token.length < 16 || token.length > 256) {
    return res.status(401).json({ error: 'Invalid authentication token' });
  }

  try {
    const tokenHash = hashSessionToken(token);
    const session = await Session.findOne({ tokenHash, expiresAt: { $gt: new Date() } }).lean();
    if (!session) {
      return res.status(401).json({ error: 'Session expired or invalid' });
    }
    const user = await User.findById(session.userId).select('_id email displayName createdAt').lean();
    if (!user) {
      return res.status(401).json({ error: 'Account not found' });
    }
    req.user = {
      id: user._id.toString(),
      _id: user._id,
      email: user.email,
      displayName: user.displayName,
      createdAt: user.createdAt
    };
    req.sessionId = session._id;
    return next();
  } catch (err) {
    return next(err);
  }
}

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' }
});

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 240,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Rate limit exceeded. Please slow down.' }
});

export function requestLogger(req, res, next) {
  const started = Date.now();
  res.on('finish', () => {
    if (req.path.startsWith('/api/')) {
      const ms = Date.now() - started;
      const entry = {
        ts: new Date().toISOString(),
        method: req.method,
        path: req.originalUrl.split('?')[0],
        status: res.statusCode,
        durationMs: ms
      };
      console.log(JSON.stringify(entry));
    }
  });
  next();
}

export function errorHandler(err, req, res, _next) {
  const isProd = process.env.NODE_ENV === 'production';

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON request body' });
  }
  if (err?.code === 11000) {
    return res.status(409).json({ error: 'A record with that unique value already exists' });
  }
  if (err?.name === 'ValidationError' || err?.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid input data' });
  }
  if (err?.name === 'MongooseError' || err?.name === 'MongoNetworkError' || err?.name === 'MongoServerSelectionError') {
    return res.status(503).json({ error: 'Database temporarily unavailable' });
  }

  const status = Number.isInteger(err?.statusCode) ? err.statusCode : 500;
  if (status >= 500) {
    console.error('[Dream Desktop API Error]', err?.message || err);
  }
  return res.status(status).json({
    error: status >= 500 && isProd ? 'Internal server error' : (err?.message || 'Request failed')
  });
}
