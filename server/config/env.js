import dotenv from 'dotenv';

dotenv.config({ quiet: true });

export function getConfig() {
  const port = Number(process.env.PORT) || 3000;
  const host = process.env.HOST || '0.0.0.0';
  const nodeEnv = process.env.NODE_ENV || 'development';
  const mongoUri = (process.env.MONGODB_URI || '').trim();
  const corsOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const sessionTtlHours = Math.max(1, Math.min(24 * 30, Number(process.env.SESSION_TTL_HOURS) || 168));

  return {
    port,
    host,
    nodeEnv,
    isProd: nodeEnv === 'production',
    mongoUri,
    corsOrigins,
    sessionTtlMs: sessionTtlHours * 60 * 60 * 1000
  };
}
