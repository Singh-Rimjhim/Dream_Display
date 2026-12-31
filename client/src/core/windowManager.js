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

    const directions = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
    for (const dir of directions) {
      const h = document.createElement('div');
      h.className = `win-resize-handle win-resize-${dir}`;
      h.dataset.resizeDir = dir;
      h.setAttribute('aria-hidden', 'true');
      el.appendChild(h);
    }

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
    state.el.addEventListener('pointerdown', () => {
      if (this.focusedId !== state.id) this.focus(state.id);
    });

    state.el.querySelector('[data-win-action="close"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.close(state.id);
    });

    state.el.querySelector('[data-win-action="minimize"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.minimize(state.id);
    });

    state.el.querySelector('[data-win-action="maximize"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleMaximize(state.id);
    });

    const header = state.el.querySelector('.dd-window-header');
    header?.addEventListener('dblclick', (e) => {
      if (e.target.closest('.dd-window-controls')) return;
      this.toggleMaximize(state.id);
    });
    header?.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('.dd-window-controls')) return;
      if (state.maximized) return;
      this.focus(state.id);
      const startX = e.clientX;
      const startY = e.clientY;
      const origX = state.x;
      const origY = state.y;
      state.el.classList.add('is-dragging');

      const onMove = (ev) => {
        const work = this.getWorkArea();
        const nextX = clamp(origX + (ev.clientX - startX), work.x - state.width + 100, work.x + work.width - 100);
        const nextY = clamp(origY + (ev.clientY - startY), work.y, work.y + work.height - 40);
        state.x = nextX;
        state.y = nextY;
        state.el.style.left = `${nextX}px`;
        state.el.style.top = `${nextY}px`;
      };

      const onUp = () => {
        state.el.classList.remove('is-dragging');
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });

    state.el.querySelectorAll('[data-resize-dir]').forEach((handle) => {
      handle.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || state.maximized) return;
        e.stopPropagation();
        this.focus(state.id);
        const dir = handle.dataset.resizeDir;
        const startX = e.clientX;
        const startY = e.clientY;
        const orig = { x: state.x, y: state.y, w: state.width, h: state.height };
        state.el.classList.add('is-resizing');

        const onMove = (ev) => {
          const work = this.getWorkArea();
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;
          let { x, y, w, h } = orig;

          if (dir.includes('e')) w = clamp(orig.w + dx, state.minWidth, work.x + work.width - orig.x);
          if (dir.includes('s')) h = clamp(orig.h + dy, state.minHeight, work.y + work.height - orig.y);
          if (dir.includes('w')) {
            const maxW = orig.x + orig.w - work.x;
            w = clamp(orig.w - dx, state.minWidth, maxW);
            x = orig.x + (orig.w - w);
          }
          if (dir.includes('n')) {
            const maxH = orig.y + orig.h - work.y;
            h = clamp(orig.h - dy, state.minHeight, maxH);
            y = orig.y + (orig.h - h);
          }

          state.x = x;
          state.y = y;
          state.width = w;
          state.height = h;
          state.el.style.left = `${x}px`;
          state.el.style.top = `${y}px`;
          state.el.style.width = `${w}px`;
          state.el.style.height = `${h}px`;
        };

        const onUp = () => {
          state.el.classList.remove('is-resizing');
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    });
  }

  clampAllToViewport() {
    const work = this.getWorkArea();
    for (const w of this.windows.values()) {
      if (w.maximized) {
        w.el.style.left = `${work.x}px`;
        w.el.style.top = `${work.y}px`;
        w.el.style.width = `${work.width}px`;
        w.el.style.height = `${work.height}px`;
        continue;
      }
      w.width = Math.min(w.width, Math.max(260, work.width - 12));
      w.height = Math.min(w.height, Math.max(220, work.height - 12));
      w.x = clamp(w.x, work.x, Math.max(work.x, work.x + work.width - w.width));
      w.y = clamp(w.y, work.y, Math.max(work.y, work.y + work.height - w.height));
      w.el.style.left = `${w.x}px`;
      w.el.style.top = `${w.y}px`;
      w.el.style.width = `${w.width}px`;
      w.el.style.height = `${w.height}px`;
    }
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

  minimize(winId) {
    const win = this.windows.get(winId);
    if (!win || win.minimized) return;
    win.minimized = true;
    win.el.classList.add('is-minimized');
    win.el.classList.remove('is-focused');
    win.el.setAttribute('aria-hidden', 'true');
    if (this.focusedId === winId) {
      this.focusedId = this.findTopVisibleId();
      if (this.focusedId) this.focus(this.focusedId);
    }
    this.emitChange();
  }

  restore(winId) {
    const win = this.windows.get(winId);
    if (!win) return;
    win.minimized = false;
    win.el.classList.remove('is-minimized');
    win.el.removeAttribute('aria-hidden');
    this.focus(winId);
  }

  toggleMaximize(winId) {
    const win = this.windows.get(winId);
    if (!win) return;
    const maxBtn = win.el.querySelector('[data-win-action="maximize"]');
    if (!win.maximized) {
      win.prevBounds = { x: win.x, y: win.y, width: win.width, height: win.height };
      const work = this.getWorkArea();
      win.maximized = true;
      win.el.classList.add('is-maximized');
      win.el.style.left = `${work.x}px`;
      win.el.style.top = `${work.y}px`;
      win.el.style.width = `${work.width}px`;
      win.el.style.height = `${work.height}px`;
      if (maxBtn) {
        maxBtn.innerHTML = iconSvg('copy-win', 12);
        maxBtn.title = 'Restore';
        maxBtn.setAttribute('aria-label', `Restore ${win.title}`);
      }
    } else {
      win.maximized = false;
      win.el.classList.remove('is-maximized');
      const b = win.prevBounds || { x: 80, y: 60, width: 640, height: 420 };
      win.x = b.x;
      win.y = b.y;
      win.width = b.width;
      win.height = b.height;
      win.el.style.left = `${b.x}px`;
      win.el.style.top = `${b.y}px`;
      win.el.style.width = `${b.width}px`;
      win.el.style.height = `${b.height}px`;
      if (maxBtn) {
        maxBtn.innerHTML = iconSvg('square', 12);
        maxBtn.title = 'Maximize';
        maxBtn.setAttribute('aria-label', `Maximize ${win.title}`);
      }
    }
    this.focus(winId);
  }

  minimizeAll() {
    let anyVisible = false;
    for (const w of this.windows.values()) {
      if (!w.minimized) { anyVisible = true; break; }
    }
    if (anyVisible) {
      for (const w of this.windows.values()) {
        if (!w.minimized) {
          w.minimized = true;
          w.el.classList.add('is-minimized');
          w.el.classList.remove('is-focused');
          w.el.setAttribute('aria-hidden', 'true');
        }
      }
      this.focusedId = null;
    } else {
      for (const w of this.windows.values()) {
        w.minimized = false;
        w.el.classList.remove('is-minimized');
        w.el.removeAttribute('aria-hidden');
      }
      this.focusedId = this.findTopVisibleId();
      if (this.focusedId) this.focus(this.focusedId);
    }
    this.emitChange();
  }

  handleTaskbarClick(appId) {
    const win = this.findByApp(appId);
    if (!win) {
      this.open(appId);
      return;
    }
    if (win.minimized) {
      this.restore(win.id);
    } else if (this.focusedId === win.id) {
      this.minimize(win.id);
    } else {
      this.focus(win.id);
    }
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
