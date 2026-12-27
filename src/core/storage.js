// Centralized localStorage persistence with safe fallbacks
const STORAGE_PREFIX = 'dream_desktop_v1:';
const memoryFallback = new Map();

let storageAvailable = null;
const errorListeners = new Set();

export function onStorageError(fn) {
  errorListeners.add(fn);
  return () => errorListeners.delete(fn);
}

function emitStorageError(info) {
  for (const fn of errorListeners) {
    try { fn(info); } catch { /* ignore */ }
  }
}

function isLocalStorageAvailable() {
  if (storageAvailable !== null) return storageAvailable;
  try {
    const testKey = `${STORAGE_PREFIX}__probe__`;
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
  return storageAvailable;
}

export function getStorageKey(name) {
  return `${STORAGE_PREFIX}${name}`;
}

export function loadData(name, defaultValue) {
  const key = getStorageKey(name);
  try {
    const raw = isLocalStorageAvailable()
      ? window.localStorage.getItem(key)
      : memoryFallback.get(key) ?? null;
    if (raw === null || raw === undefined) return defaultValue;
    const parsed = JSON.parse(raw);
    return parsed === null ? defaultValue : parsed;
  } catch {
    return defaultValue;
  }
}

export function saveData(name, value) {
  const key = getStorageKey(name);
  let serialized;
  try {
    serialized = JSON.stringify(value);
  } catch (err) {
    return { ok: false, error: `Serialization failed: ${err.message}` };
  }
  try {
    if (isLocalStorageAvailable()) {
      window.localStorage.setItem(key, serialized);
    } else {
      memoryFallback.set(key, serialized);
    }
    return { ok: true };
  } catch (err) {
    const info = {
      ok: false,
      key: name,
      quota: err?.name === 'QuotaExceededError',
      error: err?.message || 'Storage write failed'
    };
    emitStorageError(info);
    return info;
  }
}

export function getStorageUsageBytes() {
  let bytes = 0;
  try {
    if (isLocalStorageAvailable()) {
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(STORAGE_PREFIX)) {
          const v = window.localStorage.getItem(k) || '';
          bytes += (k.length + v.length) * 2;
        }
      }
    }
  } catch {
    return 0;
  }
  return bytes;
}

export function removeData(name) {
  const key = getStorageKey(name);
  try {
    if (isLocalStorageAvailable()) {
      window.localStorage.removeItem(key);
    }
    memoryFallback.delete(key);
    return true;
  } catch {
    return false;
  }
}

export function clearAllDreamData() {
  const removed = [];
  try {
    if (isLocalStorageAvailable()) {
      for (let i = window.localStorage.length - 1; i >= 0; i -= 1) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(STORAGE_PREFIX)) {
          window.localStorage.removeItem(k);
          removed.push(k);
        }
      }
    }
  } catch {
    // ignore
  }
  for (const k of [...memoryFallback.keys()]) {
    if (k.startsWith(STORAGE_PREFIX)) {
      memoryFallback.delete(k);
      removed.push(k);
    }
  }
  return removed.length;
}
