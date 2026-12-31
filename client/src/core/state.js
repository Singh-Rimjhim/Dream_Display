// Central reactive state & preferences store
import { loadData, saveData } from './storage.js';

export const DEFAULT_PREFS = {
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

export function mergePrefs(saved) {
  const base = structuredClone(DEFAULT_PREFS);
  if (!saved || typeof saved !== 'object') return base;
  return {
    ...base,
    ...saved,
    wallpaper: { ...base.wallpaper, ...(saved.wallpaper || {}) },
    weatherConfig: { ...base.weatherConfig, ...(saved.weatherConfig || {}) },
    desktopIconPositions: { ...(saved.desktopIconPositions || {}) },
    widgetStates: { ...base.widgetStates, ...(saved.widgetStates || {}) },
    favoriteWallpapers: Array.isArray(saved.favoriteWallpapers) ? saved.favoriteWallpapers : base.favoriteWallpapers,
    startupApps: Array.isArray(saved.startupApps) ? saved.startupApps : base.startupApps,
    pinnedApps: Array.isArray(saved.pinnedApps) ? saved.pinnedApps : base.pinnedApps
  };
}

export class StateStore {
  constructor() {
    this.prefs = mergePrefs(loadData('prefs', null));
    this.listeners = new Set();
  }

  getPrefs() {
    return this.prefs;
  }

  updatePrefs(patch) {
    this.prefs = mergePrefs({
      ...this.prefs,
      ...patch,
      wallpaper: patch.wallpaper ? { ...this.prefs.wallpaper, ...patch.wallpaper } : this.prefs.wallpaper,
      weatherConfig: patch.weatherConfig ? { ...this.prefs.weatherConfig, ...patch.weatherConfig } : this.prefs.weatherConfig,
      widgetStates: patch.widgetStates ? { ...this.prefs.widgetStates, ...patch.widgetStates } : this.prefs.widgetStates
    });
    const res = saveData('prefs', this.prefs);
    this.emit('prefs', this.prefs);
    return res;
  }

  resetPrefs() {
    this.prefs = structuredClone(DEFAULT_PREFS);
    const res = saveData('prefs', this.prefs);
    this.emit('prefs', this.prefs);
    return res;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(topic, payload) {
    for (const fn of this.listeners) {
      try {
        fn(topic, payload);
      } catch (err) {
        console.error('State listener error:', err);
      }
    }
  }
}

export function applyThemeToDocument(prefs) {
  const root = document.documentElement;
  root.dataset.theme = prefs.theme === 'light' ? 'light' : 'dark';
  root.dataset.accent = prefs.accent || 'violet';
  root.dataset.iconStyle = prefs.iconStyle || 'glass';
  root.dataset.dockPos = prefs.dockPosition || 'bottom';
  root.dataset.windowStyle = prefs.windowStyle || 'glass';
  const reduced = prefs.reducedMotion || prefs.animations === false;
  root.dataset.motion = reduced ? 'reduced' : 'full';
  root.style.setProperty('--glass-opacity', String(prefs.glassOpacity ?? 0.74));
  const iconSize = Number(prefs.iconSize) || 76;
  root.style.setProperty('--icon-size', `${iconSize}px`);
  root.style.setProperty('--icon-cell', `${Math.max(84, iconSize + 24)}px`);

  if (prefs.customAccent && /^#[0-9a-f]{6}$/i.test(prefs.customAccent)) {
    const hex = prefs.customAccent.slice(1);
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    root.style.setProperty('--accent', prefs.customAccent);
    root.style.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
  } else {
    root.style.removeProperty('--accent');
    root.style.removeProperty('--accent-rgb');
  }
}
