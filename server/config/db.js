import mongoose from 'mongoose';

let lastError = null;
let lastAttemptAt = null;
let stateLabel = 'unconfigured';

mongoose.set('strictQuery', true);
mongoose.set('bufferCommands', false);

const READY_STATE_MAP = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting'
};

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

export function getDbStatus() {
  const readyState = mongoose.connection.readyState;
  const connected = readyState === 1;
  return {
    configured: stateLabel !== 'unconfigured',
    connected,
    status: connected ? 'connected' : (stateLabel === 'unconfigured' ? 'unconfigured' : READY_STATE_MAP[readyState] || stateLabel),
    lastError: connected ? null : lastError,
    lastAttemptAt
  };
}

export async function connectDatabase(mongoUri) {
  if (!mongoUri) {
    stateLabel = 'unconfigured';
    lastError = 'MONGODB_URI is not configured';
    return false;
  }

  lastAttemptAt = new Date().toISOString();
  stateLabel = 'connecting';
  lastError = null;

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 4000,
      connectTimeoutMS: 4000
    });
    stateLabel = 'connected';
    return true;
  } catch (err) {
    stateLabel = 'unavailable';
    lastError = err?.message || 'Unable to connect to MongoDB';
    console.warn(`[Dream Desktop API] MongoDB unavailable: ${lastError}. Running with local-only frontend mode.`);
    return false;
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  stateLabel = 'disconnected';
}
