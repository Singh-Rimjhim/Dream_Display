// Centralized API client for Dream Desktop MERN backend
// Auth token is stored strictly in JS memory (never in localStorage/sessionStorage).

const API_BASE = (() => {
  const configured = (import.meta.env?.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  return configured ? `${configured}/api/v1` : '/api/v1';
})();

let memoryToken = null;

export function setAuthToken(token) {
  memoryToken = token || null;
}

export function getAuthToken() {
  return memoryToken;
}

export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const headers = { Accept: 'application/json' };
  const authToken = token !== undefined ? token : memoryToken;
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch (err) {
    return {
      ok: false,
      status: 0,
      offline: true,
      error: err?.message || 'Unable to reach server'
    };
  }

  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await res.json();
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      unavailable: res.status === 503,
      error: data?.message || data?.error || `Request failed (${res.status})`,
      data
    };
  }

  return { ok: true, status: res.status, data };
}

export const api = {
  health: () => apiRequest('/health'),
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: payload }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  me: () => apiRequest('/auth/me'),
  getWorkspace: () => apiRequest('/workspace'),
  migrateLocal: (payload) => apiRequest('/workspace/migrate-local', { method: 'POST', body: payload }),
  getPrefs: () => apiRequest('/preferences'),
  savePrefs: (prefs) => apiRequest('/preferences', { method: 'PUT', body: { prefs } }),
  resetPrefs: () => apiRequest('/preferences/reset', { method: 'POST' }),
  saveVfs: (nodes) => apiRequest('/vfs', { method: 'PUT', body: { nodes } }),
  listNotes: () => apiRequest('/notes'),
  createNote: (note) => apiRequest('/notes', { method: 'POST', body: note }),
  updateNote: (id, patch) => apiRequest(`/notes/${encodeURIComponent(id)}`, { method: 'PUT', body: patch }),
  deleteNote: (id) => apiRequest(`/notes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  listEvents: () => apiRequest('/events'),
  createEvent: (ev) => apiRequest('/events', { method: 'POST', body: ev }),
  updateEvent: (id, patch) => apiRequest(`/events/${encodeURIComponent(id)}`, { method: 'PUT', body: patch }),
  deleteEvent: (id) => apiRequest(`/events/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  saveChecklist: (items) => apiRequest('/checklist', { method: 'PUT', body: { items } }),
  saveQuickNote: (content) => apiRequest('/quick-note', { method: 'PUT', body: { content } }),
  saveFocus: (focus) => apiRequest('/focus', { method: 'PUT', body: focus })
};
