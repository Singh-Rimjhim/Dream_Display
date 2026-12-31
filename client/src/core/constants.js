export const ACCENT_OPTIONS = [
  { id: 'violet', label: 'Violet', color: '#8b5cf6', color2: '#22d3ee' },
  { id: 'cyan', label: 'Cyan', color: '#06b6d4', color2: '#818cf8' },
  { id: 'emerald', label: 'Emerald', color: '#10b981', color2: '#38bdf8' },
  { id: 'rose', label: 'Rose', color: '#f43f5e', color2: '#a855f7' },
  { id: 'amber', label: 'Amber', color: '#f59e0b', color2: '#f472b6' },
  { id: 'blue', label: 'Electric Blue', color: '#3b82f6', color2: '#22d3ee' }
];

export const KEYBOARD_SHORTCUTS = [
  ['Global search', 'Ctrl + K'],
  ['Toggle application launcher', 'Alt + Space / Ctrl + Esc'],
  ['Minimize / restore all windows', 'Alt + D'],
  ['Close focused window', 'Alt + W'],
  ['Cycle open windows', 'Alt + Tab'],
  ['Navigate desktop icons', 'Arrow Keys + Enter'],
  ['Close active menu or modal', 'Escape'],
  ['Save virtual text file', 'Ctrl + S']
];

export function toDateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDefaultNotes() {
  const now = Date.now();
  return [
    {
      id: 'note_welcome',
      title: 'Welcome to Dream Notes',
      content:
        'Your notes autosave locally in your browser.\n\nTips:\n• Pin important notes to keep them at the top.\n• Use the search bar (or global Ctrl+K) to find notes fast.\n• Export everything from Settings → Data & Backup.',
      pinned: true,
      createdAt: now,
      updatedAt: now
    }
  ];
}

export function getDefaultEvents() {
  return [
    {
      id: 'ev_welcome',
      title: 'Explore Dream Desktop',
      date: toDateKey(new Date()),
      time: '10:00',
      description: 'Customize your workspace theme, wallpaper, and widgets.'
    }
  ];
}

export const DEFAULT_CHECKLIST = [
  { id: 'chk_1', text: 'Explore Dream Desktop apps', done: false },
  { id: 'chk_2', text: 'Customize wallpaper & theme', done: false }
];

export function computeDefaultIconPositions(apps, containerHeight = 720, cell = 104, pad = 18) {
  const usableHeight = Math.max(240, containerHeight - 108);
  const rowsPerCol = Math.max(1, Math.floor(usableHeight / cell));
  const positions = {};
  apps.forEach((app, index) => {
    const col = Math.floor(index / rowsPerCol);
    const row = index % rowsPerCol;
    positions[app.id] = {
      x: pad + col * cell,
      y: pad + row * cell
    };
  });
  return positions;
}

export function getWorkArea(dockPosition = 'bottom') {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const bar = 68;
  if (dockPosition === 'top') return { x: 0, y: bar, width: vw, height: Math.max(240, vh - bar) };
  if (dockPosition === 'left') return { x: 74, y: 0, width: Math.max(280, vw - 74), height: vh };
  return { x: 0, y: 0, width: vw, height: Math.max(240, vh - bar) };
}
