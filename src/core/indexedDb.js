// IndexedDB Blob Storage for larger user-created media (wallpapers, gallery images)
const DB_NAME = 'DreamDesktopDB';
const DB_VERSION = 1;
const STORE_BLOBS = 'blobs';

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is unavailable in this environment.'));
  }
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB.'));
  });
  return dbPromise;
}

export async function saveBlob(id, blob, meta = {}) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, 'readwrite');
      tx.objectStore(STORE_BLOBS).put({
        id,
        blob,
        name: meta.name || id,
        type: blob.type || meta.type || 'application/octet-stream',
        size: blob.size || 0,
        category: meta.category || 'general',
        createdAt: meta.createdAt || Date.now()
      });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    return { ok: true, id };
  } catch (err) {
    return { ok: false, error: err?.message || 'Unable to store file.' };
  }
}

export async function getBlobRecord(id) {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, 'readonly');
      const req = tx.objectStore(STORE_BLOBS).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function listBlobsByCategory(category) {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, 'readonly');
      const req = tx.objectStore(STORE_BLOBS).getAll();
      req.onsuccess = () => {
        const all = req.result || [];
        resolve(category ? all.filter((r) => r.category === category) : all);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function deleteBlob(id) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, 'readwrite');
      tx.objectStore(STORE_BLOBS).delete(id);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch {
    return false;
  }
}

export function isSupportedImageFile(file) {
  return Boolean(file && /^image\/(png|jpeg|jpg|webp|gif|svg\+xml)$/i.test(file.type));
}

export function isSupportedAudioFile(file) {
  return Boolean(file && /^audio\//i.test(file.type));
}
