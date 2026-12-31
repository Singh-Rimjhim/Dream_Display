// Draggable, Toggleable Desktop Widgets Framework
import { iconSvg } from '../ui/icons.js';
import { escapeHtml, clamp } from './dom.js';

export const WIDGET_CATALOG = [
  { id: 'clock', title: 'Digital Clock', icon: 'clock', defaultOffset: { right: 22, top: 22 } },
  { id: 'calendar', title: 'Calendar', icon: 'calendar', defaultOffset: { right: 22, top: 148 } },
  { id: 'checklist', title: 'Daily Checklist', icon: 'check-square', defaultOffset: { right: 22, top: 386 } },
  { id: 'quickNotes', title: 'Quick Notes', icon: 'notebook', defaultOffset: { right: 290, top: 22 } },
  { id: 'focus', title: 'Focus Timer', icon: 'timer', defaultOffset: { right: 290, top: 198 } },
  { id: 'music', title: 'Music Controls', icon: 'music', defaultOffset: { right: 290, top: 356 } },
  { id: 'weather', title: 'Weather', icon: 'cloud-sun', defaultOffset: { right: 290, top: 492 } }
];

export class WidgetManager {
  constructor({ layer, getPrefs, onUpdatePrefs, notify }) {
    this.layer = layer;
    this.getPrefs = getPrefs;
    this.onUpdatePrefs = onUpdatePrefs;
    this.notify = notify;
    this.renderers = new Map();
    this.mounted = new Map();
  }

  register(id, mountFn) {
    this.renderers.set(id, mountFn);
  }

  renderAll() {
    if (!this.layer) return;
    const prefs = this.getPrefs();
    const visibleGlobal = prefs.showWidgets !== false;

    for (const entry of this.mounted.values()) {
      try { entry.cleanup?.(); } catch { /* ignore */ }
      entry.el.remove();
    }
    this.mounted.clear();

    if (!visibleGlobal) return;

    const states = prefs.widgetStates || {};
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    for (const meta of WIDGET_CATALOG) {
      const ws = states[meta.id];
      if (!ws || !ws.visible) continue;
      const mountFn = this.renderers.get(meta.id);
      if (!mountFn) continue;

      const el = document.createElement('article');
      el.className = 'dd-widget';
      el.dataset.widgetId = meta.id;
      el.setAttribute('aria-label', `${meta.title} widget`);

      const defaultX = Math.max(18, vw - 248 - (meta.defaultOffset.right || 22));
      const defaultY = clamp(meta.defaultOffset.top || 22, 16, Math.max(16, vh - 210));
      const x = typeof ws.x === 'number' ? clamp(ws.x, 8, Math.max(8, vw - 256)) : defaultX;
      const y = typeof ws.y === 'number' ? clamp(ws.y, 8, Math.max(8, vh - 120)) : defaultY;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;

      el.innerHTML = `
        <header class="dd-widget-header">
          <span class="dd-widget-title">${iconSvg(meta.icon, 13)}<span>${escapeHtml(meta.title)}</span></span>
          <button type="button" class="dd-widget-close" data-hide-widget="${meta.id}" title="Hide widget" aria-label="Hide ${escapeHtml(meta.title)} widget">${iconSvg('x', 12)}</button>
        </header>
        <div class="dd-widget-body"></div>
      `;

      const body = el.querySelector('.dd-widget-body');
      this.layer.appendChild(el);
      this.attachDrag(el, meta.id);

      el.querySelector('[data-hide-widget]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.setWidgetVisible(meta.id, false);
      });

      const cleanup = mountFn(body, { notify: this.notify, getPrefs: this.getPrefs, onUpdatePrefs: this.onUpdatePrefs });
      this.mounted.set(meta.id, { el, cleanup: typeof cleanup === 'function' ? cleanup : null });
    }
  }

  attachDrag(el, id) {
    const header = el.querySelector('.dd-widget-header');
    header?.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button')) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const origX = parseFloat(el.style.left) || 0;
      const origY = parseFloat(el.style.top) || 0;
      el.classList.add('is-dragging');

      const onMove = (ev) => {
        const nx = clamp(origX + (ev.clientX - startX), 8, Math.max(8, window.innerWidth - el.offsetWidth - 8));
        const ny = clamp(origY + (ev.clientY - startY), 8, Math.max(8, window.innerHeight - 90));
        el.style.left = `${nx}px`;
        el.style.top = `${ny}px`;
      };

      const onUp = () => {
        el.classList.remove('is-dragging');
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        const prefs = this.getPrefs();
        const current = prefs.widgetStates?.[id] || { visible: true };
        this.onUpdatePrefs?.({
          widgetStates: {
            [id]: { ...current, x: Math.round(parseFloat(el.style.left) || 0), y: Math.round(parseFloat(el.style.top) || 0) }
          }
        });
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  }

  setWidgetVisible(id, visible) {
    const prefs = this.getPrefs();
    const current = prefs.widgetStates?.[id] || { visible: false, x: null, y: null };
    this.onUpdatePrefs?.({
      widgetStates: {
        [id]: { ...current, visible: Boolean(visible) }
      }
    });
    this.renderAll();
  }

  destroy() {
    for (const entry of this.mounted.values()) {
      try { entry.cleanup?.(); } catch { /* ignore */ }
      entry.el.remove();
    }
    this.mounted.clear();
  }
}
