// Built-in application registry for Dream Desktop
export const APP_REGISTRY = [
  {
    id: 'file-explorer',
    title: 'File Explorer',
    icon: 'folder',
    tint: '#38bdf8',
    category: 'System',
    description: 'Browse and manage virtual folders, files, and recycle bin.',
    defaultSize: { width: 820, height: 520 },
    minSize: { width: 420, height: 320 },
    pinned: true,
    showOnDesktop: true,
    keywords: ['files', 'folders', 'explorer', 'vfs', 'trash', 'recycle bin']
  },
  {
    id: 'notes',
    title: 'Notes',
    icon: 'notebook',
    tint: '#a78bfa',
    category: 'Productivity',
    description: 'Autosaving notes with pinning, timestamps, and search.',
    defaultSize: { width: 740, height: 480 },
    minSize: { width: 420, height: 320 },
    pinned: true,
    showOnDesktop: true,
    keywords: ['notes', 'memo', 'write', 'text', 'todo']
  },
  {
    id: 'calculator',
    title: 'Calculator',
    icon: 'calculator',
    tint: '#34d399',
    category: 'Utilities',
    description: 'Clean calculator with keyboard input and error handling.',
    defaultSize: { width: 320, height: 470 },
    minSize: { width: 280, height: 410 },
    pinned: true,
    showOnDesktop: true,
    keywords: ['math', 'calc', 'numbers', 'arithmetic']
  },
  {
    id: 'music-player',
    title: 'Music Player',
    icon: 'music',
    tint: '#f472b6',
    category: 'Media',
    description: 'Play user-selected local audio files with playlists.',
    defaultSize: { width: 640, height: 440 },
    minSize: { width: 380, height: 320 },
    pinned: false,
    showOnDesktop: true,
    keywords: ['audio', 'music', 'player', 'mp3', 'playlist', 'sound']
  },
  {
    id: 'gallery',
    title: 'Gallery',
    icon: 'image',
    tint: '#fb923c',
    category: 'Media',
    description: 'Import images, browse thumbnails, and inspect with zoom.',
    defaultSize: { width: 780, height: 520 },
    minSize: { width: 420, height: 320 },
    pinned: false,
    showOnDesktop: true,
    keywords: ['photos', 'images', 'pictures', 'viewer', 'zoom']
  },
  {
    id: 'terminal',
    title: 'Terminal',
    icon: 'terminal',
    tint: '#22d3ee',
    category: 'System',
    description: 'Simulated command terminal with history and harmless commands.',
    defaultSize: { width: 680, height: 420 },
    minSize: { width: 380, height: 260 },
    pinned: true,
    showOnDesktop: true,
    keywords: ['shell', 'console', 'cli', 'terminal', 'simulator', 'commands']
  },
  {
    id: 'system-monitor',
    title: 'System Monitor',
    icon: 'activity',
    tint: '#4ade80',
    category: 'System',
    description: 'Clearly labeled simulated CPU, memory, and battery telemetry.',
    defaultSize: { width: 680, height: 460 },
    minSize: { width: 380, height: 320 },
    pinned: false,
    showOnDesktop: true,
    keywords: ['cpu', 'memory', 'ram', 'battery', 'performance', 'metrics', 'simulated']
  },
  {
    id: 'calendar',
    title: 'Calendar',
    icon: 'calendar',
    tint: '#60a5fa',
    category: 'Productivity',
    description: 'Monthly calendar, clock, and persistent local events.',
    defaultSize: { width: 780, height: 520 },
    minSize: { width: 440, height: 360 },
    pinned: false,
    showOnDesktop: true,
    keywords: ['date', 'time', 'events', 'schedule', 'clock']
  },
  {
    id: 'focus-mode',
    title: 'Focus Mode',
    icon: 'timer',
    tint: '#facc15',
    category: 'Productivity',
    description: 'Pomodoro timer, task tracking, ambient overlay, and session log.',
    defaultSize: { width: 580, height: 500 },
    minSize: { width: 360, height: 380 },
    pinned: false,
    showOnDesktop: true,
    keywords: ['pomodoro', 'focus', 'timer', 'productivity', 'break']
  },
  {
    id: 'wallpaper-studio',
    title: 'Wallpaper Studio',
    icon: 'palette',
    tint: '#e879f9',
    category: 'Personalization',
    description: 'Built-in scenes, custom gradients, image uploads, and favorites.',
    defaultSize: { width: 820, height: 540 },
    minSize: { width: 440, height: 360 },
    pinned: false,
    showOnDesktop: true,
    keywords: ['wallpaper', 'background', 'gradient', 'particles', 'starfield', 'theme']
  },
  {
    id: 'settings',
    title: 'Settings',
    icon: 'settings',
    tint: '#94a3b8',
    category: 'System',
    description: 'Themes, accents, widgets, startup apps, backup, and reset.',
    defaultSize: { width: 780, height: 530 },
    minSize: { width: 420, height: 340 },
    pinned: true,
    showOnDesktop: true,
    keywords: ['preferences', 'theme', 'accent', 'export', 'import', 'reset', 'shortcuts']
  }
];

export const APP_MAP = Object.fromEntries(APP_REGISTRY.map((app) => [app.id, app]));

export function getApp(appId) {
  return APP_MAP[appId] || null;
}

export function getDesktopApps() {
  return APP_REGISTRY.filter((app) => app.showOnDesktop);
}

export function getAppCategories() {
  return ['All', ...new Set(APP_REGISTRY.map((app) => app.category))];
}
