// Dream Desktop — Main Application Entry & Orchestrator
import { hydrateIcons } from './ui/icons.js';
import { StateStore, applyThemeToDocument } from './core/state.js';
import { clearAllDreamData, onStorageError } from './core/storage.js';
import { WallpaperEngine } from './core/wallpaperEngine.js';
import { getBlobRecord, saveBlob, deleteBlob, isSupportedImageFile } from './core/indexedDb.js';
import { DesktopIcons } from './ui/desktopIcons.js';
import { ContextMenu, ModalManager } from './ui/contextMenu.js';
import { Taskbar } from './ui/taskbar.js';
import { StartMenu } from './ui/startMenu.js';
import { WindowManager } from './core/windowManager.js';
import { SearchOverlay } from './ui/searchOverlay.js';
import { NotificationService } from './core/notifications.js';
import { NotificationCenter } from './ui/notificationCenter.js';
import { QuickSettings } from './ui/quickSettings.js';
import { SystemClock } from './ui/systemClock.js';
import { WidgetManager } from './core/widgetManager.js';
import { mountClockWidget } from './widgets/clockWidget.js';
import { mountCalendarWidget } from './widgets/calendarWidget.js';
import { mountQuickNotesWidget } from './widgets/quickNotesWidget.js';
import { mountChecklistWidget } from './widgets/checklistWidget.js';
import { createFocusWidgetMount } from './widgets/focusWidget.js';
import { createMusicWidgetMount } from './widgets/musicWidget.js';
import { mountWeatherWidget } from './widgets/weatherWidget.js';
import { VirtualFileSystem } from './core/vfs.js';
import { FocusTimerService } from './core/focusTimer.js';
import { AudioBus } from './core/audioBus.js';
import { attachGlobalShortcuts } from './core/shortcuts.js';
import { buildBackupPayload, validateBackupPayload, applyBackupData, downloadJsonFile } from './core/backup.js';
import { mountWallpaperStudio } from './apps/wallpaperStudio.js';
import { mountFileExplorer } from './apps/fileExplorer.js';
import { mountNotes, loadNotes } from './apps/notes.js';
import { mountCalculator } from './apps/calculator.js';
import { mountMusicPlayer } from './apps/musicPlayer.js';
import { mountGallery } from './apps/gallery.js';
import { mountTerminal } from './apps/terminal.js';
import { mountSystemMonitor } from './apps/systemMonitor.js';
import { mountCalendar, loadEvents } from './apps/calendar.js';
import { mountFocusMode } from './apps/focusMode.js';
import { mountSettings } from './apps/settings.js';
import { uid } from './core/dom.js';

function boot() {
  hydrateIcons(document);

  const stateStore = new StateStore();
  const vfs = new VirtualFileSystem();
  const modal = new ModalManager(document.getElementById('modal-root'));
  const contextMenu = new ContextMenu(document.getElementById('context-menu'));
  const audioBus = new AudioBus();

  const notifService = new NotificationService({
    toastRegion: document.getElementById('toast-region'),
    badgeEl: document.getElementById('notif-badge'),
    onChange: () => notifCenter.render()
  });
  const notify = (opts) => notifService.push(opts);

  onStorageError((info) => {
    notify({
      title: info.quota ? 'Browser storage is full' : 'Storage warning',
      message: info.quota
        ? 'Could not save recent changes. Export a backup or delete old virtual files.'
        : `Failed to persist "${info.key}". Changes remain in memory for this session.`,
      level: 'warning',
      duration: 6000
    });
  });

  window.addEventListener('unhandledrejection', (ev) => {
    console.error('Unhandled async error:', ev.reason);
  });

  const wallpaperEngine = new WallpaperEngine({
    gradientEl: document.getElementById('wallpaper-gradient'),
    imageEl: document.getElementById('wallpaper-image'),
    canvasEl: document.getElementById('wallpaper-canvas')
  });
  wallpaperEngine.init();

  let currentWallpaperObjectUrl = null;
  async function syncWallpaper(prefs) {
    const wp = { ...(prefs.wallpaper || {}) };
    if (wp.type === 'image' && wp.imageId) {
      const rec = await getBlobRecord(wp.imageId);
      if (rec?.blob) {
        if (currentWallpaperObjectUrl) URL.revokeObjectURL(currentWallpaperObjectUrl);
        currentWallpaperObjectUrl = URL.createObjectURL(rec.blob);
        wp.imageSrc = currentWallpaperObjectUrl;
      } else {
        wp.type = 'preset';
        wp.presetId = wp.presetId || 'nebula';
      }
    } else if (currentWallpaperObjectUrl) {
      URL.revokeObjectURL(currentWallpaperObjectUrl);
      currentWallpaperObjectUrl = null;
    }
    const animate = prefs.animations !== false && !prefs.reducedMotion;
    wallpaperEngine.apply(wp, { animate, intensity: prefs.animationIntensity ?? 1 });
  }

  const focusAmbient = document.getElementById('focus-ambient-layer');
  const focusService = new FocusTimerService({
    onAmbientChange: (active) => focusAmbient?.classList.toggle('is-active', Boolean(active)),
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

  const windowManager = new WindowManager({
    layer: document.getElementById('windows-layer'),
    getDockPosition: () => stateStore.getPrefs().dockPosition || 'bottom',
    onChange: ({ windows, focusedId }) => {
      taskbar.render({ windows, focusedId, pinnedIds: stateStore.getPrefs().pinnedApps });
    }
  });

  const openApp = (appId, payload = null) => windowManager.open(appId, payload);

  const taskbar = new Taskbar({
    appsContainer: document.getElementById('taskbar-apps'),
    showDesktopBtn: document.getElementById('show-desktop-btn'),
    onAppClick: (appId) => windowManager.handleTaskbarClick(appId),
    onShowDesktop: () => windowManager.minimizeAll(),
    onAppContextMenu: (e, app, isRunning) => {
      const items = [
        { label: `Open ${app.title}`, icon: app.icon, action: () => openApp(app.id) }
      ];
      if (isRunning) {
        const win = windowManager.findByApp(app.id);
        items.push({ type: 'separator' });
        items.push({
          label: win?.minimized ? 'Restore' : 'Minimize',
          icon: 'minus',
          action: () => (win?.minimized ? windowManager.restore(win.id) : windowManager.minimize(win.id))
        });
        items.push({ label: 'Close', icon: 'x', danger: true, action: () => windowManager.close(win.id) });
      }
      contextMenu.open(e.clientX, e.clientY, items);
    }
  });

  // Popovers & Overlay coordination
  const startMenu = new StartMenu({
    el: document.getElementById('start-menu'),
    getTheme: () => stateStore.getPrefs().theme,
    onOpenApp: openApp,
    onToggleTheme: () => {
      const curr = stateStore.getPrefs().theme;
      stateStore.updatePrefs({ theme: curr === 'light' ? 'dark' : 'light' });
    },
    onClose: () => taskbar.setPanelActive('start-btn', false)
  });

  const notifCenter = new NotificationCenter({
    el: document.getElementById('notification-center'),
    service: notifService,
    onClose: () => taskbar.setPanelActive('notif-btn', false)
  });

  const quickSettings = new QuickSettings({
    el: document.getElementById('quick-settings'),
    getPrefs: () => stateStore.getPrefs(),
    onUpdatePrefs: (patch) => stateStore.updatePrefs(patch),
    onOpenApp: openApp,
    onClose: () => taskbar.setPanelActive('quick-settings-btn', false)
  });

  const systemClock = new SystemClock({
    timeEl: document.getElementById('clock-time'),
    dateEl: document.getElementById('clock-date'),
    popoverEl: document.getElementById('clock-popover'),
    onOpenCalendar: () => openApp('calendar'),
    onClose: () => taskbar.setPanelActive('clock-btn', false)
  });
  systemClock.start();

  const searchOverlay = new SearchOverlay({
    el: document.getElementById('search-overlay'),
    getData: () => ({
      files: vfs.getAll(),
      notes: loadNotes(),
      events: loadEvents()
    }),
    onSelect: (item) => {
      if (!item) return;
      if (item.type === 'app') openApp(item.id);
      else if (item.type === 'file') {
        openApp('file-explorer', item.kind === 'folder' ? { folderId: item.id } : { folderId: item.parentId, openFileId: item.id });
      } else if (item.type === 'note') {
        openApp('notes', { noteId: item.id });
      } else if (item.type === 'event') {
        openApp('calendar', { date: item.date });
      }
    },
    onClose: () => taskbar.setPanelActive('search-btn', false)
  });

  function closeAllPopovers(except = null) {
    if (except !== 'start') startMenu.close();
    if (except !== 'notif') notifCenter.close();
    if (except !== 'qs') quickSettings.close();
    if (except !== 'clock') systemClock.close();
    if (except !== 'search') searchOverlay.close();
    contextMenu.close();
  }

  document.getElementById('start-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeAllPopovers('start');
    startMenu.toggle();
    taskbar.setPanelActive('start-btn', startMenu.isOpen);
  });

  document.getElementById('search-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeAllPopovers('search');
    searchOverlay.toggle();
    taskbar.setPanelActive('search-btn', searchOverlay.isOpen);
  });

  document.getElementById('notif-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeAllPopovers('notif');
    notifCenter.toggle();
    taskbar.setPanelActive('notif-btn', notifCenter.isOpen);
  });

  document.getElementById('quick-settings-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeAllPopovers('qs');
    quickSettings.toggle();
    taskbar.setPanelActive('quick-settings-btn', quickSettings.isOpen);
  });

  document.getElementById('clock-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeAllPopovers('clock');
    systemClock.toggle();
    taskbar.setPanelActive('clock-btn', systemClock.isOpen);
  });

  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.popover-panel, #taskbar, .context-menu, .search-overlay')) return;
    closeAllPopovers();
  });

  // Desktop Icons
  const desktopIcons = new DesktopIcons({
    layer: document.getElementById('icons-layer'),
    marqueeEl: document.getElementById('selection-marquee'),
    getPositions: () => stateStore.getPrefs().desktopIconPositions,
    getCellSize: () => Math.max(84, (Number(stateStore.getPrefs().iconSize) || 76) + 24),
    getGridSnap: () => stateStore.getPrefs().gridSnap !== false,
    onPositionsChange: (positions) => stateStore.updatePrefs({ desktopIconPositions: positions }),
    onOpen: openApp,
    onContextMenu: (e, app) => {
      contextMenu.open(e.clientX, e.clientY, [
        { label: `Open ${app.title}`, icon: app.icon, action: () => openApp(app.id) },
        { type: 'separator' },
        { label: 'Reset Icon Layout', icon: 'rotate-ccw', action: () => desktopIcons.resetLayout() },
        { label: 'Personalize', icon: 'palette', action: () => openApp('wallpaper-studio') }
      ]);
    }
  });

  // Desktop blank-area context menu
  document.getElementById('icons-layer')?.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.desktop-icon')) return;
    e.preventDefault();
    const prefs = stateStore.getPrefs();
    contextMenu.open(e.clientX, e.clientY, [
      { type: 'label', label: 'Dream Desktop' },
      { label: 'Open Search', icon: 'search', shortcut: 'Ctrl+K', action: () => { closeAllPopovers('search'); searchOverlay.open(); } },
      { label: 'Wallpaper Studio', icon: 'palette', action: () => openApp('wallpaper-studio') },
      { label: 'New Text Note', icon: 'notebook', action: () => openApp('notes') },
      { label: 'Open Terminal Simulator', icon: 'terminal', action: () => openApp('terminal') },
      { type: 'separator' },
      { label: prefs.theme === 'light' ? 'Switch to Dark Theme' : 'Switch to Light Theme', icon: prefs.theme === 'light' ? 'moon' : 'sun', action: () => stateStore.updatePrefs({ theme: prefs.theme === 'light' ? 'dark' : 'light' }) },
      { label: prefs.showWidgets !== false ? 'Hide Desktop Widgets' : 'Show Desktop Widgets', icon: 'layout', action: () => stateStore.updatePrefs({ showWidgets: prefs.showWidgets === false }) },
      { label: 'Snap Icons to Grid', icon: 'grid', action: () => desktopIcons.snapAllToGrid() },
      { label: 'Reset Icon Layout', icon: 'rotate-ccw', action: () => desktopIcons.resetLayout() },
      { type: 'separator' },
      { label: 'Settings', icon: 'settings', action: () => openApp('settings') }
    ]);
  });

  // Widgets
  const widgetManager = new WidgetManager({
    layer: document.getElementById('widgets-layer'),
    getPrefs: () => stateStore.getPrefs(),
    onUpdatePrefs: (patch) => stateStore.updatePrefs(patch),
    notify
  });
  widgetManager.register('clock', mountClockWidget);
  widgetManager.register('calendar', mountCalendarWidget);
  widgetManager.register('quickNotes', mountQuickNotesWidget);
  widgetManager.register('checklist', mountChecklistWidget);
  widgetManager.register('focus', createFocusWidgetMount(focusService));
  widgetManager.register('music', createMusicWidgetMount(audioBus, () => openApp('music-player')));
  widgetManager.register('weather', mountWeatherWidget);

  // Register all 11 built-in applications
  windowManager.registerApp('file-explorer', (el, c) => mountFileExplorer(el, { ...c, vfs, modal, notify }));
  windowManager.registerApp('notes', (el, c) => mountNotes(el, { ...c, modal, notify }));
  windowManager.registerApp('calculator', (el, c) => mountCalculator(el, c));
  windowManager.registerApp('music-player', (el, c) => mountMusicPlayer(el, { ...c, audioBus, notify }));
  windowManager.registerApp('gallery', (el, c) => mountGallery(el, { ...c, modal, notify }));
  windowManager.registerApp('terminal', (el, c) => mountTerminal(el, {
    ...c,
    vfs,
    onOpenApp: openApp,
    onToggleTheme: () => stateStore.updatePrefs({ theme: stateStore.getPrefs().theme === 'light' ? 'dark' : 'light' })
  }));
  windowManager.registerApp('system-monitor', (el, c) => mountSystemMonitor(el, {
    ...c,
    getOpenWindowCount: () => windowManager.windows.size
  }));
  windowManager.registerApp('calendar', (el, c) => mountCalendar(el, { ...c, modal, notify }));
  windowManager.registerApp('focus-mode', (el, c) => mountFocusMode(el, { ...c, focusService, modal }));
  windowManager.registerApp('wallpaper-studio', (el, c) => mountWallpaperStudio(el, {
    ...c,
    getPrefs: () => stateStore.getPrefs(),
    onUpdatePrefs: (patch) => stateStore.updatePrefs(patch),
    notify,
    onUploadImage: async (file) => {
      if (!isSupportedImageFile(file)) return { ok: false, error: 'Choose a PNG, JPEG, WebP, GIF, or SVG image.' };
      if (file.size > 10 * 1024 * 1024) return { ok: false, error: 'Image must be 10 MB or smaller.' };
      const id = uid('wpimg');
      const res = await saveBlob(id, file, { name: file.name, type: file.type, category: 'wallpaper' });
      if (!res.ok) return res;
      return { ok: true, id, url: URL.createObjectURL(file) };
    },
    onRemoveImage: async () => {
      const oldId = stateStore.getPrefs().wallpaper?.imageId;
      if (oldId) await deleteBlob(oldId);
      stateStore.updatePrefs({ wallpaper: { type: 'preset', presetId: 'nebula', imageId: null, imageSrc: null, mode: 'particles' } });
    }
  }));
  windowManager.registerApp('settings', (el, c) => mountSettings(el, {
    ...c,
    getPrefs: () => stateStore.getPrefs(),
    onUpdatePrefs: (patch) => stateStore.updatePrefs(patch),
    onResetPrefs: () => stateStore.resetPrefs(),
    onResetIcons: () => desktopIcons.resetLayout(),
    onOpenApp: openApp,
    modal,
    notify,
    onExportBackup: () => {
      const payload = buildBackupPayload({ prefs: stateStore.getPrefs(), vfsNodes: vfs.getAll() });
      const dateStr = new Date().toISOString().slice(0, 10);
      downloadJsonFile(payload, `dream-desktop-backup-${dateStr}.json`);
      notify({ title: 'Backup exported', message: `dream-desktop-backup-${dateStr}.json`, level: 'success' });
    },
    onImportBackup: async (file) => {
      try {
        const text = await file.text();
        const json = JSON.parse(text);
        const check = validateBackupPayload(json);
        if (!check.ok) {
          notify({ title: 'Invalid backup JSON', message: check.errors[0], level: 'error', duration: 6000 });
          return;
        }
        const applied = applyBackupData(check.data, { stateStore, vfs });
        widgetManager.renderAll();
        notify({ title: 'Backup restored', message: `Imported: ${applied.join(', ')}.`, level: 'success' });
      } catch {
        notify({ title: 'Import failed', message: 'Selected file is not valid JSON.', level: 'error' });
      }
    },
    onClearAllData: () => {
      clearAllDreamData();
      window.location.reload();
    }
  }));

  // Apply initial preferences & react to future updates
  const initialPrefs = stateStore.getPrefs();
  applyThemeToDocument(initialPrefs);
  syncWallpaper(initialPrefs);
  desktopIcons.render();
  widgetManager.renderAll();
  taskbar.render({ windows: [], focusedId: null, pinnedIds: initialPrefs.pinnedApps });

  let prevIconSize = initialPrefs.iconSize;
  let prevWidgetKey = JSON.stringify({ show: initialPrefs.showWidgets, states: initialPrefs.widgetStates });

  stateStore.subscribe((topic, prefs) => {
    if (topic !== 'prefs') return;
    applyThemeToDocument(prefs);
    syncWallpaper(prefs);
    windowManager.clampAllToViewport();
    taskbar.render({ windows: windowManager.getList(), focusedId: windowManager.focusedId, pinnedIds: prefs.pinnedApps });
    if (prefs.iconSize !== prevIconSize) {
      prevIconSize = prefs.iconSize;
      desktopIcons.render();
    }
    const nextWidgetKey = JSON.stringify({ show: prefs.showWidgets, states: prefs.widgetStates });
    if (nextWidgetKey !== prevWidgetKey) {
      prevWidgetKey = nextWidgetKey;
      widgetManager.renderAll();
    }
  });

  // Global keyboard shortcuts
  attachGlobalShortcuts({
    onSearch: () => { closeAllPopovers('search'); searchOverlay.toggle(); taskbar.setPanelActive('search-btn', searchOverlay.isOpen); },
    onStartMenu: () => { closeAllPopovers('start'); startMenu.toggle(); taskbar.setPanelActive('start-btn', startMenu.isOpen); },
    onMinimizeAll: () => windowManager.minimizeAll(),
    onCloseFocused: () => { if (windowManager.focusedId) windowManager.close(windowManager.focusedId); },
    onCycleWindow: () => {
      const list = windowManager.getList();
      if (!list.length) return;
      const idx = list.findIndex((w) => w.id === windowManager.focusedId);
      const next = list[(idx + 1) % list.length];
      if (next.minimized) windowManager.restore(next.id);
      else windowManager.focus(next.id);
    },
    onEscape: () => {
      closeAllPopovers();
      desktopIcons.clearSelection();
    }
  });

  // Keep windows clamped on viewport resize
  window.addEventListener('resize', () => {
    windowManager.clampAllToViewport();
  });

  // Clean up timers, object URLs & loops on unload
  window.addEventListener('beforeunload', () => {
    wallpaperEngine.destroy();
    systemClock.destroy();
    focusService.destroy();
    audioBus.destroy();
    widgetManager.destroy();
    if (currentWallpaperObjectUrl) URL.revokeObjectURL(currentWallpaperObjectUrl);
  });

  // Launch configured startup apps
  const startup = Array.isArray(initialPrefs.startupApps) ? initialPrefs.startupApps : [];
  if (startup.length) {
    setTimeout(() => startup.forEach((id) => openApp(id)), 280);
  }

  // Dismiss boot screen cleanly
  const bootScreen = document.getElementById('boot-screen');
  if (bootScreen) {
    setTimeout(() => {
      bootScreen.classList.add('is-hidden');
      setTimeout(() => bootScreen.remove(), 420);
    }, 360);
  }

  // Welcome notification (silent badge only so workspace stays serene)
  notifService.push({
    title: 'Welcome to Dream Desktop',
    message: 'Press Ctrl+K to search or right-click the desktop to personalize.',
    level: 'info',
    toast: false
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
