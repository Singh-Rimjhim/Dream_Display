import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { DEFAULT_PREFS, mergePrefs, applyThemeToDocument } from '../core/state.js';
import { loadData, saveData, clearAllDreamData, onStorageError } from '../core/storage.js';
import { VirtualFileSystem } from '../core/vfs.js';
import { FocusTimerService } from '../core/focusTimer.js';
import { AudioBus } from '../core/audioBus.js';
import { getApp } from '../core/appRegistry.js';
import { buildBackupPayload, validateBackupPayload, downloadJsonFile } from '../core/backup.js';
import { clamp, uid, debounce } from '../core/dom.js';
import { attachGlobalShortcuts } from '../core/shortcuts.js';
import { api, setAuthToken } from '../api/client.js';
import { getDefaultNotes, getDefaultEvents, DEFAULT_CHECKLIST, getWorkArea, computeDefaultIconPositions } from '../core/constants.js';
import { getDesktopApps } from '../core/appRegistry.js';

const DesktopContext = createContext(null);

export function useDesktop() {
  const ctx = useContext(DesktopContext);
  if (!ctx) throw new Error('useDesktop must be used inside DesktopProvider');
  return ctx;
}

export function DesktopProvider({ children }) {
  // Core services (persisted across renders)
  const vfsRef = useRef(null);
  if (!vfsRef.current) vfsRef.current = new VirtualFileSystem();

  const audioBusRef = useRef(null);
  if (!audioBusRef.current) audioBusRef.current = new AudioBus();

  const focusServiceRef = useRef(null);
  const zCounterRef = useRef(120);
  const cascadeRef = useRef(0);
  const authRef = useRef({ user: null });

  // Theme & workspace preferences
  const [prefs, setPrefs] = useState(() => mergePrefs(loadData('prefs', null)));
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  // Shared persisted app data
  const [vfsVersion, setVfsVersion] = useState(0);
  const [notes, setNotes] = useState(() => {
    const saved = loadData('notes', null);
    return Array.isArray(saved) ? saved : getDefaultNotes();
  });
  const [events, setEvents] = useState(() => {
    const saved = loadData('calendar_events', null);
    return Array.isArray(saved) ? saved : getDefaultEvents();
  });
  const [checklist, setChecklist] = useState(() => {
    const saved = loadData('checklist', DEFAULT_CHECKLIST);
    return Array.isArray(saved) ? saved : [...DEFAULT_CHECKLIST];
  });
  const [quickNote, setQuickNote] = useState(() => {
    const saved = loadData('quick_note', '');
    return typeof saved === 'string' ? saved : '';
  });

  // Auth & API health state
  const [user, setUser] = useState(null);
  authRef.current.user = user;
  const [dbStatus, setDbStatus] = useState({ checked: false, connected: false, configured: false, status: 'checking', lastError: null });
  const [syncState, setSyncState] = useState('local'); // 'local' | 'syncing' | 'synced' | 'error'

  // Focus ambient overlay
  const [focusAmbientActive, setFocusAmbientActive] = useState(false);

  // Windows state
  const [windows, setWindows] = useState([]);
  const [focusedWindowId, setFocusedWindowId] = useState(null);
  const focusedRef = useRef(null);
  focusedRef.current = focusedWindowId;

  // Popovers & overlays
  const [openPanel, setOpenPanel] = useState(null); // null | 'start' | 'search' | 'notif' | 'qs' | 'clock'
  const [contextMenu, setContextMenu] = useState(null); // { x, y, items } | null
  const [modalState, setModalState] = useState(null);
  const modalResolveRef = useRef(null);

  // Notifications & toasts
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(({ title, message = '', level = 'info', duration = 3800, toast = true }) => {
    const item = {
      id: uid('notif'),
      title: String(title || 'Notification'),
      message: String(message || ''),
      level,
      timestamp: Date.now()
    };
    setNotifications((prev) => [item, ...prev].slice(0, 60));
    setUnreadCount((c) => c + 1);
    if (toast) {
      setToasts((prev) => [...prev, item]);
      if (duration > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== item.id));
        }, duration);
      }
    }
    return item;
  }, []);

  const dismissNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
    setUnreadCount(0);
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setUnreadCount(0);
  }, []);

  // Debounced cloud sync helpers
  const syncPrefsRemote = useMemo(
    () =>
      debounce(async (nextPrefs) => {
        if (!authRef.current.user) return;
        setSyncState('syncing');
        const payload = { ...nextPrefs, wallpaper: { ...nextPrefs.wallpaper, imageSrc: null } };
        const res = await api.savePrefs(payload);
        setSyncState(res.ok ? 'synced' : 'error');
      }, 450),
    []
  );

  const syncVfsRemote = useMemo(
    () =>
      debounce(async (nodes) => {
        if (!authRef.current.user) return;
        setSyncState('syncing');
        const res = await api.saveVfs(nodes);
        setSyncState(res.ok ? 'synced' : 'error');
      }, 450),
    []
  );

  const syncChecklistRemote = useMemo(
    () =>
      debounce(async (items) => {
        if (!authRef.current.user) return;
        setSyncState('syncing');
        const res = await api.saveChecklist(items);
        setSyncState(res.ok ? 'synced' : 'error');
      }, 350),
    []
  );

  const syncQuickNoteRemote = useMemo(
    () =>
      debounce(async (text) => {
        if (!authRef.current.user) return;
        setSyncState('syncing');
        const res = await api.saveQuickNote(text);
        setSyncState(res.ok ? 'synced' : 'error');
      }, 450),
    []
  );

  const syncFocusRemote = useMemo(
    () =>
      debounce(async (config) => {
        if (!authRef.current.user) return;
        setSyncState('syncing');
        const res = await api.saveFocus(config);
        setSyncState(res.ok ? 'synced' : 'error');
      }, 450),
    []
  );

  // Initialize FocusTimerService
  if (!focusServiceRef.current) {
    focusServiceRef.current = new FocusTimerService({
      onAmbientChange: (active) => setFocusAmbientActive(Boolean(active)),
      onComplete: ({ phase, task }) => {
        if (phase === 'focus') {
          notify({
            title: 'Focus session complete!',
            message: task ? `Finished "${task}". Time for a short break.` : 'Great work — take a short break.',
            level: 'success',
            duration: 6000
          });
        } else {
          notify({ title: 'Break finished', message: 'Ready for your next focus session.', level: 'info', duration: 5000 });
        }
      }
    });
    const origPersist = focusServiceRef.current.persist.bind(focusServiceRef.current);
    focusServiceRef.current.persist = () => {
      origPersist();
      syncFocusRemote(focusServiceRef.current.config);
    };
  }

  // Apply theme CSS attributes whenever prefs change
  useEffect(() => {
    applyThemeToDocument(prefs);
  }, [prefs]);

  // Storage quota/error warnings
  useEffect(() => {
    const unsub = onStorageError((info) => {
      notify({
        title: info.quota ? 'Browser storage is full' : 'Storage warning',
        message: info.quota
          ? 'Could not save recent changes. Export a backup or delete old virtual files.'
          : `Failed to persist "${info.key}". Changes remain in memory for this session.`,
        level: 'warning',
        duration: 6000
      });
    });
    return unsub;
  }, [notify]);

  // Check API health honestly on boot
  const refreshHealth = useCallback(async () => {
    const res = await api.health();
    if (res.ok && res.data?.database) {
      setDbStatus({ checked: true, ...res.data.database });
    } else {
      setDbStatus({
        checked: true,
        connected: false,
        configured: false,
        status: res.offline ? 'api-offline' : 'unavailable',
        lastError: res.error || 'Health check failed'
      });
    }
    return res;
  }, []);

  useEffect(() => {
    refreshHealth();
    notify({
      title: 'Welcome to Dream Desktop',
      message: 'Press Ctrl+K to search or right-click the desktop to personalize.',
      level: 'info',
      toast: false
    });
  }, [refreshHealth, notify]);

  // Cleanup services on unmount
  useEffect(() => {
    const audio = audioBusRef.current;
    const focus = focusServiceRef.current;
    return () => {
      syncPrefsRemote.cancel();
      syncVfsRemote.cancel();
      syncChecklistRemote.cancel();
      syncQuickNoteRemote.cancel();
      syncFocusRemote.cancel();
      audio?.destroy();
      focus?.destroy();
    };
  }, [syncPrefsRemote, syncVfsRemote, syncChecklistRemote, syncQuickNoteRemote, syncFocusRemote]);

  // Preferences mutators
  const updatePrefs = useCallback(
    (patch) => {
      setPrefs((prev) => {
        const next = mergePrefs({
          ...prev,
          ...patch,
          wallpaper: patch.wallpaper ? { ...prev.wallpaper, ...patch.wallpaper } : prev.wallpaper,
          weatherConfig: patch.weatherConfig ? { ...prev.weatherConfig, ...patch.weatherConfig } : prev.weatherConfig,
          widgetStates: patch.widgetStates ? { ...prev.widgetStates, ...patch.widgetStates } : prev.widgetStates
        });
        saveData('prefs', next);
        syncPrefsRemote(next);
        return next;
      });
    },
    [syncPrefsRemote]
  );

  const resetPrefs = useCallback(() => {
    const defaults = structuredClone(DEFAULT_PREFS);
    setPrefs(defaults);
    saveData('prefs', defaults);
    if (authRef.current.user) {
      api.resetPrefs().catch(() => {});
    }
  }, []);

  const resetIconLayout = useCallback(() => {
    const apps = getDesktopApps();
    const cell = Math.max(84, (Number(prefsRef.current.iconSize) || 76) + 24);
    const defaults = computeDefaultIconPositions(apps, window.innerHeight, cell, 18);
    updatePrefs({ desktopIconPositions: defaults });
  }, [updatePrefs]);

  // VFS change notifier (triggers re-renders and optional cloud sync)
  const notifyVfsChange = useCallback(() => {
    setVfsVersion((v) => v + 1);
    syncVfsRemote(vfsRef.current.getAll());
  }, [syncVfsRemote]);

  // Notes mutators (localStorage + API sync)
  const persistNotes = useCallback((next) => {
    saveData('notes', next);
  }, []);

  const createNote = useCallback((note) => {
    const now = Date.now();
    const newNote = {
      id: note?.id || uid('note'),
      title: note?.title ?? 'Untitled Note',
      content: note?.content ?? '',
      pinned: Boolean(note?.pinned),
      createdAt: now,
      updatedAt: now
    };
    setNotes((prev) => {
      const next = [newNote, ...prev];
      persistNotes(next);
      return next;
    });
    if (authRef.current.user) {
      setSyncState('syncing');
      api.createNote(newNote).then((r) => setSyncState(r.ok ? 'synced' : 'error'));
    }
    return newNote;
  }, [persistNotes]);

  const noteSyncTimersRef = useRef(new Map());
  const updateNote = useCallback((id, patch) => {
    const now = Date.now();
    setNotes((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: now } : n));
      persistNotes(next);
      return next;
    });
    if (authRef.current.user) {
      const map = noteSyncTimersRef.current;
      if (map.has(id)) clearTimeout(map.get(id));
      map.set(
        id,
        setTimeout(() => {
          map.delete(id);
          setSyncState('syncing');
          api.updateNote(id, { ...patch, updatedAt: now }).then((r) => setSyncState(r.ok ? 'synced' : 'error'));
        }, 420)
      );
    }
  }, [persistNotes]);

  const deleteNote = useCallback((id) => {
    setNotes((prev) => {
      const next = prev.filter((n) => n.id !== id);
      persistNotes(next);
      return next;
    });
    if (authRef.current.user) {
      setSyncState('syncing');
      api.deleteNote(id).then((r) => setSyncState(r.ok ? 'synced' : 'error'));
    }
  }, [persistNotes]);

  // Calendar events mutators
  const createEvent = useCallback((ev) => {
    const item = { id: ev.id || uid('ev'), title: ev.title, date: ev.date, time: ev.time || '', description: ev.description || '' };
    setEvents((prev) => {
      const next = [...prev, item];
      saveData('calendar_events', next);
      return next;
    });
    if (authRef.current.user) {
      setSyncState('syncing');
      api.createEvent(item).then((r) => setSyncState(r.ok ? 'synced' : 'error'));
    }
    return item;
  }, []);

  const updateEvent = useCallback((id, patch) => {
    setEvents((prev) => {
      const next = prev.map((ev) => (ev.id === id ? { ...ev, ...patch } : ev));
      saveData('calendar_events', next);
      return next;
    });
    if (authRef.current.user) {
      setSyncState('syncing');
      api.updateEvent(id, patch).then((r) => setSyncState(r.ok ? 'synced' : 'error'));
    }
  }, []);

  const deleteEvent = useCallback((id) => {
    setEvents((prev) => {
      const next = prev.filter((ev) => ev.id !== id);
      saveData('calendar_events', next);
      return next;
    });
    if (authRef.current.user) {
      setSyncState('syncing');
      api.deleteEvent(id).then((r) => setSyncState(r.ok ? 'synced' : 'error'));
    }
  }, []);

  // Checklist mutator
  const replaceChecklist = useCallback(
    (updater) => {
      setChecklist((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        saveData('checklist', next);
        syncChecklistRemote(next);
        return next;
      });
    },
    [syncChecklistRemote]
  );

  // Quick note mutator
  const updateQuickNote = useCallback(
    (text) => {
      setQuickNote(text);
      saveData('quick_note', text);
      syncQuickNoteRemote(text);
    },
    [syncQuickNoteRemote]
  );

  // Apply cloud workspace snapshot to React state + local cache
  const hydrateFromCloud = useCallback((ws) => {
    if (!ws) return;
    if (ws.prefs) {
      const merged = mergePrefs(ws.prefs);
      setPrefs(merged);
      saveData('prefs', merged);
    }
    if (Array.isArray(ws.vfs)) {
      vfsRef.current.replaceAll(ws.vfs);
      setVfsVersion((v) => v + 1);
    }
    if (Array.isArray(ws.notes)) {
      setNotes(ws.notes);
      saveData('notes', ws.notes);
    }
    if (Array.isArray(ws.events)) {
      setEvents(ws.events);
      saveData('calendar_events', ws.events);
    }
    if (Array.isArray(ws.checklist)) {
      setChecklist(ws.checklist);
      saveData('checklist', ws.checklist);
    }
    if (typeof ws.quickNote === 'string') {
      setQuickNote(ws.quickNote);
      saveData('quick_note', ws.quickNote);
    }
    if (ws.focus && focusServiceRef.current) {
      focusServiceRef.current.config = { ...focusServiceRef.current.config, ...ws.focus };
      saveData('focus', focusServiceRef.current.config);
      focusServiceRef.current.emit();
    }
  }, []);

  // Auth actions
  const login = useCallback(async ({ email, password }) => {
    const res = await api.login({ email, password });
    if (!res.ok) return res;
    setAuthToken(res.data.token);
    setUser(res.data.user);
    setSyncState('syncing');
    const wsRes = await api.getWorkspace();
    if (wsRes.ok) {
      hydrateFromCloud(wsRes.data);
      setSyncState('synced');
    } else {
      setSyncState('error');
    }
    notify({ title: `Welcome back, ${res.data.user.displayName}`, message: 'Cloud workspace synced.', level: 'success' });
    return { ok: true, user: res.data.user };
  }, [hydrateFromCloud, notify]);

  const register = useCallback(async ({ email, displayName, password }) => {
    const res = await api.register({ email, displayName, password });
    if (!res.ok) return res;
    setAuthToken(res.data.token);
    setUser(res.data.user);
    setSyncState('syncing');
    const wsRes = await api.getWorkspace();
    if (wsRes.ok) {
      hydrateFromCloud(wsRes.data);
      setSyncState('synced');
    } else {
      setSyncState('error');
    }
    notify({ title: `Account created`, message: `Signed in as ${res.data.user.displayName}.`, level: 'success' });
    return { ok: true, user: res.data.user };
  }, [hydrateFromCloud, notify]);

  const logout = useCallback(async () => {
    await api.logout();
    setAuthToken(null);
    setUser(null);
    setSyncState('local');
    notify({ title: 'Signed out', message: 'Switched back to local browser storage.', level: 'info' });
  }, [notify]);

  const migrateLocalToCloud = useCallback(async ({ overwrite = false } = {}) => {
    if (!authRef.current.user) return { ok: false, error: 'Sign in first to migrate local data.' };
    setSyncState('syncing');
    const payload = {
      overwrite,
      prefs: { ...prefsRef.current, wallpaper: { ...prefsRef.current.wallpaper, imageSrc: null } },
      vfs: vfsRef.current.getAll(),
      notes,
      events,
      checklist,
      quickNote,
      focus: focusServiceRef.current?.config
    };
    const res = await api.migrateLocal(payload);
    if (res.ok) {
      setSyncState('synced');
      notify({ title: 'Local data migrated', message: `Uploaded: ${res.data.migrated.join(', ')}.`, level: 'success' });
    } else {
      setSyncState('error');
      notify({ title: 'Migration failed', message: res.error, level: 'error' });
    }
    return res;
  }, [notes, events, checklist, quickNote, notify]);

  // Window Manager operations
  const focusWindow = useCallback((winId) => {
    zCounterRef.current += 1;
    const z = zCounterRef.current;
    setWindows((prev) => prev.map((w) => (w.id === winId ? { ...w, zIndex: z } : w)));
    setFocusedWindowId(winId);
  }, []);

  const openApp = useCallback((appId, payload = null) => {
    const app = getApp(appId);
    if (!app) return null;

    setWindows((prev) => {
      const existing = prev.find((w) => w.appId === appId);
      if (existing) {
        zCounterRef.current += 1;
        const z = zCounterRef.current;
        setFocusedWindowId(existing.id);
        return prev.map((w) =>
          w.id === existing.id
            ? { ...w, minimized: false, zIndex: z, payload: payload ? { ...payload, _ts: Date.now() } : w.payload }
            : w
        );
      }

      const work = getWorkArea(prefsRef.current.dockPosition || 'bottom');
      const width = Math.min(app.defaultSize.width, Math.max(280, work.width - 28));
      const height = Math.min(app.defaultSize.height, Math.max(240, work.height - 28));
      const offset = (cascadeRef.current % 7) * 26;
      cascadeRef.current += 1;
      const x = clamp(work.x + Math.round((work.width - width) / 2) + offset - 40, work.x + 8, Math.max(work.x + 8, work.x + work.width - width - 8));
      const y = clamp(work.y + Math.round((work.height - height) / 2) + offset - 32, work.y + 8, Math.max(work.y + 8, work.y + work.height - height - 8));
      const id = uid('win');
      zCounterRef.current += 1;
      setFocusedWindowId(id);
      return [
        ...prev,
        {
          id,
          appId,
          title: app.title,
          icon: app.icon,
          tint: app.tint,
          x,
          y,
          width,
          height,
          minWidth: app.minSize.width,
          minHeight: app.minSize.height,
          minimized: false,
          maximized: false,
          prevBounds: null,
          zIndex: zCounterRef.current,
          payload: payload ? { ...payload, _ts: Date.now() } : null
        }
      ];
    });
    return true;
  }, []);

  const closeWindow = useCallback((winId) => {
    setWindows((prev) => {
      const next = prev.filter((w) => w.id !== winId);
      if (focusedRef.current === winId) {
        const visible = next.filter((w) => !w.minimized).sort((a, b) => b.zIndex - a.zIndex);
        setFocusedWindowId(visible[0]?.id || null);
      }
      return next;
    });
  }, []);

  const minimizeWindow = useCallback((winId) => {
    setWindows((prev) => {
      const next = prev.map((w) => (w.id === winId ? { ...w, minimized: true } : w));
      if (focusedRef.current === winId) {
        const visible = next.filter((w) => !w.minimized).sort((a, b) => b.zIndex - a.zIndex);
        setFocusedWindowId(visible[0]?.id || null);
      }
      return next;
    });
  }, []);

  const restoreWindow = useCallback((winId) => {
    zCounterRef.current += 1;
    const z = zCounterRef.current;
    setWindows((prev) => prev.map((w) => (w.id === winId ? { ...w, minimized: false, zIndex: z } : w)));
    setFocusedWindowId(winId);
  }, []);

  const toggleMaximizeWindow = useCallback((winId) => {
    zCounterRef.current += 1;
    const z = zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) => {
        if (w.id !== winId) return w;
        if (!w.maximized) {
          const work = getWorkArea(prefsRef.current.dockPosition || 'bottom');
          return {
            ...w,
            maximized: true,
            prevBounds: { x: w.x, y: w.y, width: w.width, height: w.height },
            x: work.x,
            y: work.y,
            width: work.width,
            height: work.height,
            zIndex: z
          };
        }
        const b = w.prevBounds || { x: 80, y: 60, width: 640, height: 420 };
        return { ...w, maximized: false, x: b.x, y: b.y, width: b.width, height: b.height, zIndex: z };
      })
    );
    setFocusedWindowId(winId);
  }, []);

  const updateWindowBounds = useCallback((winId, bounds) => {
    setWindows((prev) => prev.map((w) => (w.id === winId ? { ...w, ...bounds } : w)));
  }, []);

  const minimizeAll = useCallback(() => {
    setWindows((prev) => {
      const anyVisible = prev.some((w) => !w.minimized);
      if (anyVisible) {
        setFocusedWindowId(null);
        return prev.map((w) => ({ ...w, minimized: true }));
      }
      const next = prev.map((w) => ({ ...w, minimized: false }));
      const top = [...next].sort((a, b) => b.zIndex - a.zIndex)[0];
      setFocusedWindowId(top?.id || null);
      return next;
    });
  }, []);

  const handleTaskbarAppClick = useCallback((appId) => {
    setWindows((prev) => {
      const win = prev.find((w) => w.appId === appId);
      if (!win) {
        // defer open outside updater
        setTimeout(() => openApp(appId), 0);
        return prev;
      }
      if (win.minimized) {
        zCounterRef.current += 1;
        setFocusedWindowId(win.id);
        return prev.map((w) => (w.id === win.id ? { ...w, minimized: false, zIndex: zCounterRef.current } : w));
      }
      if (focusedRef.current === win.id) {
        const next = prev.map((w) => (w.id === win.id ? { ...w, minimized: true } : w));
        const visible = next.filter((w) => !w.minimized).sort((a, b) => b.zIndex - a.zIndex);
        setFocusedWindowId(visible[0]?.id || null);
        return next;
      }
      zCounterRef.current += 1;
      setFocusedWindowId(win.id);
      return prev.map((w) => (w.id === win.id ? { ...w, zIndex: zCounterRef.current } : w));
    });
  }, [openApp]);

  // Clamp windows on viewport resize or dock position change
  useEffect(() => {
    const clampAll = () => {
      const work = getWorkArea(prefsRef.current.dockPosition || 'bottom');
      setWindows((prev) =>
        prev.map((w) => {
          if (w.maximized) {
            return { ...w, x: work.x, y: work.y, width: work.width, height: work.height };
          }
          const width = Math.min(w.width, Math.max(260, work.width - 12));
          const height = Math.min(w.height, Math.max(220, work.height - 12));
          const x = clamp(w.x, work.x, Math.max(work.x, work.x + work.width - width));
          const y = clamp(w.y, work.y, Math.max(work.y, work.y + work.height - height));
          return { ...w, x, y, width, height };
        })
      );
    };
    clampAll();
    window.addEventListener('resize', clampAll);
    return () => window.removeEventListener('resize', clampAll);
  }, [prefs.dockPosition]);

  // Launch configured startup apps once
  const startupDoneRef = useRef(false);
  useEffect(() => {
    if (startupDoneRef.current) return;
    startupDoneRef.current = true;
    const startup = Array.isArray(prefs.startupApps) ? prefs.startupApps : [];
    if (startup.length) {
      const t = setTimeout(() => startup.forEach((id) => openApp(id)), 280);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [prefs.startupApps, openApp]);

  // Global keyboard shortcuts
  useEffect(() => {
    return attachGlobalShortcuts({
      onSearch: () => setOpenPanel((p) => (p === 'search' ? null : 'search')),
      onStartMenu: () => setOpenPanel((p) => (p === 'start' ? null : 'start')),
      onMinimizeAll: () => minimizeAll(),
      onCloseFocused: () => {
        if (focusedRef.current) closeWindow(focusedRef.current);
      },
      onCycleWindow: () => {
        setWindows((prev) => {
          if (!prev.length) return prev;
          const idx = prev.findIndex((w) => w.id === focusedRef.current);
          const nextWin = prev[(idx + 1) % prev.length];
          zCounterRef.current += 1;
          setFocusedWindowId(nextWin.id);
          return prev.map((w) => (w.id === nextWin.id ? { ...w, minimized: false, zIndex: zCounterRef.current } : w));
        });
      },
      onEscape: () => {
        setOpenPanel(null);
        setContextMenu(null);
      }
    });
  }, [minimizeAll, closeWindow]);

  // Modal promise API
  const resolveModal = useCallback((value) => {
    const fn = modalResolveRef.current;
    modalResolveRef.current = null;
    setModalState(null);
    fn?.(value);
  }, []);

  const modal = useMemo(
    () => ({
      confirm({ title, message, confirmLabel = 'Confirm', danger = false }) {
        return new Promise((resolve) => {
          modalResolveRef.current = (v) => resolve(v === true);
          setModalState({ type: 'confirm', title, message, confirmLabel, danger });
        });
      },
      prompt({ title, label, value = '', placeholder = '', confirmLabel = 'Save' }) {
        return new Promise((resolve) => {
          modalResolveRef.current = resolve;
          setModalState({ type: 'prompt', title, label, value, placeholder, confirmLabel });
        });
      },
      custom(spec) {
        return new Promise((resolve) => {
          modalResolveRef.current = resolve;
          setModalState({ type: 'custom', ...spec });
        });
      }
    }),
    []
  );

  // Backup export / import / clear all
  const exportBackup = useCallback(() => {
    const payload = buildBackupPayload({
      prefs,
      vfsNodes: vfsRef.current.getAll(),
      notes,
      events,
      checklist,
      quickNote,
      focus: focusServiceRef.current?.config
    });
    const dateStr = new Date().toISOString().slice(0, 10);
    downloadJsonFile(payload, `dream-desktop-backup-${dateStr}.json`);
    notify({ title: 'Backup exported', message: `dream-desktop-backup-${dateStr}.json`, level: 'success' });
  }, [prefs, notes, events, checklist, quickNote, notify]);

  const importBackup = useCallback(async (file) => {
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const check = validateBackupPayload(json);
      if (!check.ok) {
        notify({ title: 'Invalid backup JSON', message: check.errors[0], level: 'error', duration: 6000 });
        return;
      }
      const data = check.data;
      const applied = [];
      if (data.prefs) {
        updatePrefs(data.prefs);
        applied.push('preferences');
      }
      if (data.vfs) {
        vfsRef.current.replaceAll(data.vfs);
        notifyVfsChange();
        applied.push('virtual files');
      }
      if (data.notes) {
        setNotes(data.notes);
        saveData('notes', data.notes);
        applied.push('notes');
      }
      if (data.calendar_events) {
        setEvents(data.calendar_events);
        saveData('calendar_events', data.calendar_events);
        applied.push('calendar events');
      }
      if (data.checklist) {
        replaceChecklist(data.checklist);
        applied.push('checklist');
      }
      if (typeof data.quick_note === 'string') {
        updateQuickNote(data.quick_note);
        applied.push('quick notes');
      }
      if (data.focus && focusServiceRef.current) {
        focusServiceRef.current.setConfig(data.focus);
        applied.push('focus history');
      }
      notify({ title: 'Backup restored', message: `Imported: ${applied.join(', ')}.`, level: 'success' });
    } catch {
      notify({ title: 'Import failed', message: 'Selected file is not valid JSON.', level: 'error' });
    }
  }, [updatePrefs, notifyVfsChange, replaceChecklist, updateQuickNote, notify]);

  const clearAllLocalData = useCallback(() => {
    clearAllDreamData();
    window.location.reload();
  }, []);

  const value = {
    prefs,
    updatePrefs,
    resetPrefs,
    resetIconLayout,
    vfs: vfsRef.current,
    vfsVersion,
    notifyVfsChange,
    notes,
    createNote,
    updateNote,
    deleteNote,
    events,
    createEvent,
    updateEvent,
    deleteEvent,
    checklist,
    replaceChecklist,
    quickNote,
    updateQuickNote,
    focusService: focusServiceRef.current,
    audioBus: audioBusRef.current,
    focusAmbientActive,
    windows,
    focusedWindowId,
    openApp,
    closeWindow,
    focusWindow,
    minimizeWindow,
    restoreWindow,
    toggleMaximizeWindow,
    updateWindowBounds,
    minimizeAll,
    handleTaskbarAppClick,
    openPanel,
    setOpenPanel,
    closeAllPanels: () => {
      setOpenPanel(null);
      setContextMenu(null);
    },
    contextMenu,
    openContextMenu: (x, y, items) => setContextMenu({ x, y, items }),
    closeContextMenu: () => setContextMenu(null),
    modalState,
    modal,
    resolveModal,
    notifications,
    unreadCount,
    toasts,
    notify,
    dismissToast,
    dismissNotification,
    clearNotifications,
    markAllNotificationsRead,
    exportBackup,
    importBackup,
    clearAllLocalData,
    user,
    dbStatus,
    syncState,
    refreshHealth,
    login,
    register,
    logout,
    migrateLocalToCloud
  };

  return <DesktopContext.Provider value={value}>{children}</DesktopContext.Provider>;
}
