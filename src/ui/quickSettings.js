// Quick Settings Panel UI
import { iconSvg } from './icons.js';
import { escapeHtml } from '../core/dom.js';

export const ACCENT_OPTIONS = [
  { id: 'violet', label: 'Violet', color: '#8b5cf6', color2: '#22d3ee' },
  { id: 'cyan', label: 'Cyan', color: '#06b6d4', color2: '#818cf8' },
  { id: 'emerald', label: 'Emerald', color: '#10b981', color2: '#38bdf8' },
  { id: 'rose', label: 'Rose', color: '#f43f5e', color2: '#a855f7' },
  { id: 'amber', label: 'Amber', color: '#f59e0b', color2: '#f472b6' },
  { id: 'blue', label: 'Electric Blue', color: '#3b82f6', color2: '#22d3ee' }
];

export class QuickSettings {
  constructor({ el, getPrefs, onUpdatePrefs, onOpenApp, onClose }) {
    this.el = el;
    this.getPrefs = getPrefs;
    this.onUpdatePrefs = onUpdatePrefs;
    this.onOpenApp = onOpenApp;
    this.onClose = onClose;
    this.isOpen = false;
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  open() {
    if (!this.el) return;
    this.isOpen = true;
    this.el.hidden = false;
    this.render();
  }

  close() {
    if (!this.el || !this.isOpen) return;
    this.isOpen = false;
    this.el.hidden = true;
    this.onClose?.();
  }

  render() {
    if (!this.el || !this.isOpen) return;
    const prefs = this.getPrefs ? this.getPrefs() : {};
    const isDark = prefs.theme !== 'light';
    const animationsOn = prefs.animations !== false && !prefs.reducedMotion;
    const widgetsOn = prefs.showWidgets !== false;
    const gridSnap = prefs.gridSnap !== false;

    this.el.innerHTML = `
      <div class="panel-header">
        <h3>Quick Settings</h3>
        <button type="button" class="dd-btn dd-btn-icon" data-close-panel aria-label="Close quick settings">${iconSvg('x', 15)}</button>
      </div>
      <div class="panel-body">
        <div class="qs-grid">
          <button type="button" class="qs-tile${isDark ? ' is-active' : ''}" data-qs-action="theme">
            ${iconSvg(isDark ? 'moon' : 'sun', 18)}
            <span class="qs-tile-label">${isDark ? 'Dark Mode' : 'Light Mode'}</span>
            <span class="qs-tile-sub">Click to switch</span>
          </button>
          <button type="button" class="qs-tile${widgetsOn ? ' is-active' : ''}" data-qs-action="widgets">
            ${iconSvg('layout', 18)}
            <span class="qs-tile-label">Widgets</span>
            <span class="qs-tile-sub">${widgetsOn ? 'Visible' : 'Hidden'}</span>
          </button>
          <button type="button" class="qs-tile${animationsOn ? ' is-active' : ''}" data-qs-action="motion">
            ${iconSvg('sparkles', 18)}
            <span class="qs-tile-label">Animations</span>
            <span class="qs-tile-sub">${animationsOn ? 'Enabled' : 'Reduced'}</span>
          </button>
          <button type="button" class="qs-tile${gridSnap ? ' is-active' : ''}" data-qs-action="snap">
            ${iconSvg('grid', 18)}
            <span class="qs-tile-label">Grid Snap</span>
            <span class="qs-tile-sub">${gridSnap ? 'On' : 'Freeform'}</span>
          </button>
        </div>

        <div class="dd-card" style="display:flex;flex-direction:column;gap:8px">
          <span class="label-caps">Accent Color</span>
          <div class="qs-accents">
            ${ACCENT_OPTIONS.map((a) => `
              <button type="button" class="accent-swatch${prefs.accent === a.id ? ' is-active' : ''}" data-accent-pick="${a.id}" style="background:linear-gradient(135deg,${a.color},${a.color2})" title="${escapeHtml(a.label)}" aria-label="${escapeHtml(a.label)} accent"></button>
            `).join('')}
          </div>
        </div>

        <div style="display:flex;gap:8px">
          <button type="button" class="dd-btn" style="flex:1" data-open-app="wallpaper-studio">${iconSvg('palette', 15)}<span>Wallpapers</span></button>
          <button type="button" class="dd-btn" style="flex:1" data-open-app="settings">${iconSvg('settings', 15)}<span>All Settings</span></button>
        </div>
      </div>
    `;

    this.el.querySelector('[data-close-panel]')?.addEventListener('click', () => this.close());
    this.el.querySelector('[data-qs-action="theme"]')?.addEventListener('click', () => {
      this.onUpdatePrefs?.({ theme: isDark ? 'light' : 'dark' });
      this.render();
    });
    this.el.querySelector('[data-qs-action="widgets"]')?.addEventListener('click', () => {
      this.onUpdatePrefs?.({ showWidgets: !widgetsOn });
      this.render();
    });
    this.el.querySelector('[data-qs-action="motion"]')?.addEventListener('click', () => {
      this.onUpdatePrefs?.({ animations: !animationsOn, reducedMotion: animationsOn });
      this.render();
    });
    this.el.querySelector('[data-qs-action="snap"]')?.addEventListener('click', () => {
      this.onUpdatePrefs?.({ gridSnap: !gridSnap });
      this.render();
    });
    this.el.querySelectorAll('[data-accent-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.onUpdatePrefs?.({ accent: btn.dataset.accentPick, customAccent: null });
        this.render();
      });
    });
    this.el.querySelectorAll('[data-open-app]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.openApp;
        this.close();
        this.onOpenApp?.(id);
      });
    });
  }
}
