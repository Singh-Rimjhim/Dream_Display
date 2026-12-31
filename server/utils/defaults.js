export const VFS_ROOT_ID = 'root';

export function getDefaultPrefs() {
  return {
    theme: 'dark',
    accent: 'violet',
    customAccent: null,
    iconStyle: 'glass',
    iconSize: 76,
    gridSnap: true,
    dockPosition: 'bottom',
    windowStyle: 'glass',
    glassOpacity: 0.74,
    animations: true,
    reducedMotion: false,
    animationIntensity: 1,
    showWidgets: true,
    startupApps: [],
    wallpaper: {
      type: 'preset',
      presetId: 'nebula',
      customGradient: null,
      imageId: null,
      imageSrc: null,
      fit: 'cover',
      position: 'center',
      mode: 'particles'
    },
    favoriteWallpapers: ['nebula', 'starfield'],
    desktopIconPositions: {},
    widgetStates: {
      clock: { visible: true, x: null, y: null },
      calendar: { visible: true, x: null, y: null },
      checklist: { visible: true, x: null, y: null },
      quickNotes: { visible: false, x: null, y: null },
      focus: { visible: false, x: null, y: null },
      music: { visible: false, x: null, y: null },
      weather: { visible: false, x: null, y: null }
    },
    weatherConfig: {
      provider: 'open-meteo',
      city: '',
      latitude: '',
      longitude: '',
      unit: 'C'
    },
    pinnedApps: ['file-explorer', 'notes', 'calculator', 'terminal', 'settings']
  };
}

export function getDefaultVfsNodes() {
  const now = Date.now();
  return [
    { id: VFS_ROOT_ID, parentId: null, name: 'Dream Home', type: 'folder', createdAt: now, updatedAt: now, trashed: false },
    { id: 'fld_docs', parentId: VFS_ROOT_ID, name: 'Documents', type: 'folder', createdAt: now, updatedAt: now, trashed: false },
    { id: 'fld_proj', parentId: VFS_ROOT_ID, name: 'Projects', type: 'folder', createdAt: now, updatedAt: now, trashed: false },
    { id: 'fld_notes', parentId: VFS_ROOT_ID, name: 'Notes Archive', type: 'folder', createdAt: now, updatedAt: now, trashed: false },
    {
      id: 'file_welcome',
      parentId: VFS_ROOT_ID,
      name: 'Welcome.txt',
      type: 'file',
      content:
        'Welcome to Dream Desktop!\n\nThis is a VIRTUAL filesystem synced with your Dream Desktop account when connected to MongoDB, or stored locally in your browser when offline.\n\nTry creating folders, editing text files, copying, moving, or restoring items from the Recycle Bin.',
      createdAt: now,
      updatedAt: now,
      trashed: false
    },
    {
      id: 'file_shortcuts',
      parentId: 'fld_docs',
      name: 'Keyboard-Shortcuts.md',
      type: 'file',
      content:
        '# Dream Desktop Shortcuts\n\n- Ctrl+K: Open global search\n- Alt+Space / Ctrl+Esc: Toggle Start menu\n- Alt+D: Minimize / restore all windows\n- Alt+W: Close focused window\n- Escape: Close menus / modals / overlays\n- Arrow Keys + Enter: Navigate desktop icons',
      createdAt: now,
      updatedAt: now,
      trashed: false
    },
    {
      id: 'file_roadmap',
      parentId: 'fld_proj',
      name: 'Workspace-Ideas.txt',
      type: 'file',
      content: '1. Customize wallpaper in Wallpaper Studio\n2. Enable Focus Timer widget\n3. Export a JSON backup from Settings',
      createdAt: now,
      updatedAt: now,
      trashed: false
    }
  ];
}

export function getDefaultChecklist() {
  return [
    { id: 'chk_1', text: 'Explore Dream Desktop apps', done: false },
    { id: 'chk_2', text: 'Customize wallpaper & theme', done: false }
  ];
}

export function getDefaultFocus() {
  return {
    focusMinutes: 25,
    breakMinutes: 5,
    longBreakMinutes: 15,
    task: '',
    ambientEnabled: false,
    sessionsCompleted: 0,
    history: []
  };
}

export function getDefaultNotes() {
  const now = Date.now();
  return [
    {
      id: 'note_welcome',
      title: 'Welcome to Dream Notes',
      content:
        'Your notes autosave locally and sync to your MongoDB account when signed in.\n\nTips:\n• Pin important notes to keep them at the top.\n• Use the search bar (or global Ctrl+K) to find notes fast.\n• Export everything from Settings → Data & Backup.',
      pinned: true,
      createdAt: now,
      updatedAt: now
    }
  ];
}

export function getDefaultEvents() {
  const d = new Date();
  const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return [
    {
      id: 'ev_welcome',
      title: 'Explore Dream Desktop',
      date: dateKey,
      time: '10:00',
      description: 'Customize your workspace theme, wallpaper, and widgets.'
    }
  ];
}
