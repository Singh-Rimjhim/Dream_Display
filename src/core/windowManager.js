// Window Manager Foundation — multi-window state and DOM lifecycle
import { iconSvg } from '../ui/icons.js';
import { escapeHtml, clamp, uid } from './dom.js';
import { getApp } from './appRegistry.js';

export class WindowManager {
  constructor({ layer, onChange, getDockPosition }) {
    this.layer = layer;
    this.onChange = onChange;
    this.getDockPosition = getDockPosition || (() => 'bottom');
    this.windows = new Map();
    this.factories = new Map();
    this.zCounter = 120;
    this.focusedId = null;
    this.cascadeIndex = 0;
  }

  registerApp(appId, mountFn) {
    this.factories.set(appId, mountFn);
  }

  getWorkArea() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const dock = this.getDockPosition();
    const bar = 68;
    if (dock === 'top') return { x: 0, y: bar, width: vw, height: Math.max(240, vh - bar) };
    if (dock === 'left') return { x: 74, y: 0, width: Math.max(280, vw - 74), height: vh };
    return { x: 0, y: 0, width: vw, height: Math.max(240, vh - bar) };
  }

  open(appId, payload = null) {
    const app = getApp(appId);
    if (!app) return null;

    // Single-instance behavior: focus or restore existing window for same app
    const existing = this.findByApp(appId);
    if (existing) {
      if (existing.minimized) this.restore(existing.id);
      else this.focus(existing.id);
      if (payload && typeof existing.onPayload === 'function') {
        existing.onPayload(payload);
      }
      return existing.id;
    }

    const work = this.getWorkArea();
    const width = Math.min(app.defaultSize.width, Math.max(280, work.width - 28));
    const height = Math.min(app.defaultSize.height, Math.max(240, work.height - 28));
    const offset = (this.cascadeIndex % 7) * 26;
    this.cascadeIndex += 1;

    const x = clamp(work.x + Math.round((work.width - width) / 2) + offset - 40, work.x + 8, Math.max(work.x + 8, work.x + work.width - width - 8));
    const y = clamp(work.y + Math.round((work.height - height) / 2) + offset - 32, work.y + 8, Math.max(work.y + 8, work.y + work.height - height - 8));

    const winId = uid('win');
    const el = document.createElement('section');
    el.className = 'dd-window';
    el.id = winId;
    el.dataset.appId = appId;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', app.title);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.width = `${width}px`;
    el.style.height = `${height}px`;
    el.style.setProperty('--icon-tint', app.tint);

    el.innerHTML = `
      <header class="dd-window-header">
        <div class="dd-window-title-group">
          <span class="dd-window-icon">${iconSvg(app.icon, 16)}</span>
          <span class="dd-window-title">${escapeHtml(app.title)}</span>
        </div>
        <div class="dd-window-controls">
          <button type="button" class="win-ctrl-btn" data-win-action="minimize" title="Minimize" aria-label="Minimize ${escapeHtml(app.title)}">${iconSvg('minus', 14)}</button>
          <button type="button" class="win-ctrl-btn" data-win-action="maximize" title="Maximize" aria-label="Maximize ${escapeHtml(app.title)}">${iconSvg('square', 12)}</button>
          <button type="button" class="win-ctrl-btn is-close" data-win-action="close" title="Close (Alt+W)" aria-label="Close ${escapeHtml(app.title)}">${iconSvg('x', 14)}</button>
        </div>
      </header>
      <div class="dd-window-body"></div>
    `;

    this.layer?.appendChild(el);
    const bodyEl = el.querySelector('.dd-window-body');
    const state = {
      id: winId,
      appId,
      title: app.title,
      el,
      bodyEl,
      x,
      y,
      width,
      height,
      minWidth: app.minSize.width,
      minHeight: app.minSize.height,
      minimized: false,
      maximized: false,
      prevBounds: null,
      cleanup: null,
      onPayload: null
    };

    this.windows.set(winId, state);
    this.bindWindowEvents(state);

    const mountFn = this.factories.get(appId);
    if (mountFn) {
      const api = mountFn(bodyEl, {
        winId,
        setTitle: (t) => this.setTitle(winId, t),
        close: () => this.close(winId),
        payload
      });
      if (typeof api === 'function') state.cleanup = api;
      else if (api && typeof api === 'object') {
        state.cleanup = api.destroy || null;
        state.onPayload = api.onPayload || null;
      }
    } else {
      bodyEl.innerHTML = `<div class="dd-empty">${iconSvg(app.icon, 28)}<span>${escapeHtml(app.title)} is loading&hellip;</span></div>`;
    }

    this.focus(winId);
    this.emitChange();
    return winId;
  }

  bindWindowEvents(state) {
    state.el.querySelector('[data-win-action="close"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.close(state.id);
    });
  }

  setTitle(winId, title) {
    const win = this.windows.get(winId);
    if (!win) return;
    win.title = title;
    const tEl = win.el.querySelector('.dd-window-title');
    if (tEl) tEl.textContent = title;
    win.el.setAttribute('aria-label', title);
  }

  findByApp(appId) {
    for (const w of this.windows.values()) {
      if (w.appId === appId) return w;
    }
    return null;
  }

  focus(winId) {
    const win = this.windows.get(winId);
    if (!win) return;
    this.zCounter += 1;
    win.el.style.zIndex = String(this.zCounter);
    this.focusedId = winId;
    for (const w of this.windows.values()) {
      w.el.classList.toggle('is-focused', w.id === winId);
    }
    this.emitChange();
  }

  close(winId) {
    const win = this.windows.get(winId);
    if (!win) return;
    try {
      win.cleanup?.();
    } catch (err) {
      console.error(`Cleanup failed for ${win.appId}:`, err);
    }
    win.el.remove();
    this.windows.delete(winId);
    if (this.focusedId === winId) {
      this.focusedId = this.findTopVisibleId();
      if (this.focusedId) this.focus(this.focusedId);
    }
    this.emitChange();
  }

  findTopVisibleId() {
    let bestId = null;
    let bestZ = -1;
    for (const w of this.windows.values()) {
      if (w.minimized) continue;
      const z = Number(w.el.style.zIndex) || 0;
      if (z > bestZ) {
        bestZ = z;
        bestId = w.id;
      }
    }
    return bestId;
  }

  getList() {
    return [...this.windows.values()].map((w) => ({
      id: w.id,
      appId: w.appId,
      title: w.title,
      minimized: w.minimized,
      maximized: w.maximized
    }));
  }

  emitChange() {
    this.onChange?.({ windows: this.getList(), focusedId: this.focusedId });
  }
}
