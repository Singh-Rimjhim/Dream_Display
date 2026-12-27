// Desktop Icon Grid Rendering Component
import { iconSvg } from './icons.js';
import { escapeHtml, clamp } from '../core/dom.js';
import { getDesktopApps } from '../core/appRegistry.js';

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

export class DesktopIcons {
  constructor({ layer, marqueeEl, onOpen, onContextMenu, onPositionsChange, getPositions, getCellSize, getGridSnap }) {
    this.layer = layer;
    this.marqueeEl = marqueeEl || null;
    this.onOpen = onOpen;
    this.onContextMenu = onContextMenu;
    this.onPositionsChange = onPositionsChange;
    this.getPositions = getPositions;
    this.getCellSize = getCellSize || (() => 104);
    this.getGridSnap = getGridSnap || (() => true);
    this.apps = getDesktopApps();
    this.selected = new Set();
    this.lastFocusedId = null;
    this.elements = new Map();
    this.marqueeState = null;
    this.bindLayerEvents();
  }

  bindLayerEvents() {
    if (!this.layer) return;

    this.layer.addEventListener('click', (e) => {
      if (e.target === this.layer) this.clearSelection();
    });

    this.layer.addEventListener('keydown', (e) => {
      const targetBtn = e.target.closest('.desktop-icon');
      if (e.key === 'Enter' && targetBtn) {
        e.preventDefault();
        this.onOpen?.(targetBtn.dataset.appId);
        return;
      }
      if (e.key === ' ' && targetBtn) {
        e.preventDefault();
        this.toggleSelection(targetBtn.dataset.appId);
        return;
      }
      if (['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
        e.preventDefault();
        this.moveFocus(e.key);
      } else if (e.key === 'Escape') {
        this.clearSelection();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a' && e.target === this.layer) {
        e.preventDefault();
        this.apps.forEach((a) => this.selected.add(a.id));
        this.syncSelectionUI();
      }
    });

    this.layer.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target !== this.layer || !this.marqueeEl) return;
      const startX = e.clientX;
      const startY = e.clientY;
      this.marqueeState = { startX, startY, active: false };
      const onMove = (ev) => {
        if (!this.marqueeState) return;
        const dx = ev.clientX - this.marqueeState.startX;
        const dy = ev.clientY - this.marqueeState.startY;
        if (!this.marqueeState.active && Math.hypot(dx, dy) < 6) return;
        this.marqueeState.active = true;
        const x = Math.min(this.marqueeState.startX, ev.clientX);
        const y = Math.min(this.marqueeState.startY, ev.clientY);
        const w = Math.abs(dx);
        const h = Math.abs(dy);
        this.marqueeEl.hidden = false;
        this.marqueeEl.style.left = `${x}px`;
        this.marqueeEl.style.top = `${y}px`;
        this.marqueeEl.style.width = `${w}px`;
        this.marqueeEl.style.height = `${h}px`;
        const box = { left: x, top: y, right: x + w, bottom: y + h };
        this.selected.clear();
        for (const [id, el] of this.elements.entries()) {
          const r = el.getBoundingClientRect();
          const hit = !(r.right < box.left || r.left > box.right || r.bottom < box.top || r.top > box.bottom);
          if (hit) this.selected.add(id);
        }
        this.syncSelectionUI();
      };
      const onUp = () => {
        this.marqueeState = null;
        this.marqueeEl.hidden = true;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  }

  moveFocus(direction) {
    const ids = this.apps.map((a) => a.id);
    if (!ids.length) return;
    const currentId = this.lastFocusedId || ids[0];
    const currentEl = this.elements.get(currentId);
    if (!currentEl) {
      this.focusIcon(ids[0]);
      return;
    }
    const cRect = currentEl.getBoundingClientRect();
    const cx = cRect.left + cRect.width / 2;
    const cy = cRect.top + cRect.height / 2;

    let bestId = null;
    let bestScore = Infinity;

    for (const [id, el] of this.elements.entries()) {
      if (id === currentId) continue;
      const r = el.getBoundingClientRect();
      const dx = (r.left + r.width / 2) - cx;
      const dy = (r.top + r.height / 2) - cy;
      let valid = false;
      let score = Infinity;
      if (direction === 'ArrowRight' && dx > 12) { valid = true; score = dx + Math.abs(dy) * 2.2; }
      if (direction === 'ArrowLeft' && dx < -12) { valid = true; score = -dx + Math.abs(dy) * 2.2; }
      if (direction === 'ArrowDown' && dy > 12) { valid = true; score = dy + Math.abs(dx) * 2.2; }
      if (direction === 'ArrowUp' && dy < -12) { valid = true; score = -dy + Math.abs(dx) * 2.2; }
      if (valid && score < bestScore) {
        bestScore = score;
        bestId = id;
      }
    }

    if (!bestId) {
      const idx = ids.indexOf(currentId);
      const step = direction === 'ArrowRight' || direction === 'ArrowDown' ? 1 : -1;
      bestId = ids[(idx + step + ids.length) % ids.length];
    }
    this.focusIcon(bestId);
  }

  focusIcon(appId) {
    this.selectOnly(appId);
    const el = this.elements.get(appId);
    if (el) el.focus();
  }

  toggleSelection(appId) {
    if (this.selected.has(appId)) this.selected.delete(appId);
    else this.selected.add(appId);
    this.lastFocusedId = appId;
    this.syncSelectionUI();
  }

  render() {
    if (!this.layer) return;
    const saved = this.getPositions ? this.getPositions() : {};
    const defaults = computeDefaultIconPositions(
      this.apps,
      this.layer.clientHeight || window.innerHeight,
      this.getCellSize(),
      18
    );

    this.layer.innerHTML = '';
    this.elements.clear();

    for (const app of this.apps) {
      const pos = saved && saved[app.id] ? saved[app.id] : defaults[app.id];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'desktop-icon';
      btn.dataset.appId = app.id;
      btn.setAttribute('aria-label', `${app.title} application`);
      btn.setAttribute('aria-selected', this.selected.has(app.id) ? 'true' : 'false');
      btn.style.left = `${pos.x}px`;
      btn.style.top = `${pos.y}px`;
      btn.style.setProperty('--icon-tint', app.tint);
      if (this.selected.has(app.id)) btn.classList.add('is-selected');
      btn.innerHTML = `
        <span class="desktop-icon-glyph">${iconSvg(app.icon, 26)}</span>
        <span class="desktop-icon-label">${escapeHtml(app.title)}</span>
      `;
      this.attachBasicEvents(btn, app);
      this.layer.appendChild(btn);
      this.elements.set(app.id, btn);
    }
  }

  attachBasicEvents(btn, app) {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.ctrlKey || e.metaKey || e.shiftKey) {
        this.toggleSelection(app.id);
      } else {
        this.selectOnly(app.id);
      }
    });
    btn.addEventListener('focus', () => {
      this.lastFocusedId = app.id;
    });
    btn.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      this.onOpen?.(app.id);
    });
    btn.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.selectOnly(app.id);
      this.onContextMenu?.(e, app);
    });

    btn.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      const startX = e.clientX;
      const startY = e.clientY;
      const originX = parseFloat(btn.style.left) || 0;
      const originY = parseFloat(btn.style.top) || 0;
      let dragging = false;

      const onMove = (ev) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!dragging && Math.hypot(dx, dy) < 5) return;
        if (!dragging) {
          dragging = true;
          btn.classList.add('is-dragging');
          this.selectOnly(app.id);
        }
        const maxX = Math.max(16, (this.layer.clientWidth || window.innerWidth) - btn.offsetWidth - 12);
        const maxY = Math.max(16, (this.layer.clientHeight || window.innerHeight) - btn.offsetHeight - 76);
        btn.style.left = `${clamp(originX + dx, 12, maxX)}px`;
        btn.style.top = `${clamp(originY + dy, 12, maxY)}px`;
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        if (!dragging) return;
        btn.classList.remove('is-dragging');
        let finalX = parseFloat(btn.style.left) || originX;
        let finalY = parseFloat(btn.style.top) || originY;
        if (this.getGridSnap()) {
          const cell = this.getCellSize();
          const pad = 18;
          finalX = pad + Math.round((finalX - pad) / cell) * cell;
          finalY = pad + Math.round((finalY - pad) / cell) * cell;
        }
        const maxX = Math.max(16, (this.layer.clientWidth || window.innerWidth) - btn.offsetWidth - 12);
        const maxY = Math.max(16, (this.layer.clientHeight || window.innerHeight) - btn.offsetHeight - 76);
        finalX = clamp(finalX, 12, maxX);
        finalY = clamp(finalY, 12, maxY);
        btn.style.left = `${finalX}px`;
        btn.style.top = `${finalY}px`;
        const current = { ...(this.getPositions ? this.getPositions() : {}) };
        current[app.id] = { x: Math.round(finalX), y: Math.round(finalY) };
        this.onPositionsChange?.(current);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  }

  snapAllToGrid() {
    const cell = this.getCellSize();
    const pad = 18;
    const positions = {};
    for (const [id, el] of this.elements.entries()) {
      const x = parseFloat(el.style.left) || pad;
      const y = parseFloat(el.style.top) || pad;
      const maxX = Math.max(16, (this.layer.clientWidth || window.innerWidth) - el.offsetWidth - 12);
      const maxY = Math.max(16, (this.layer.clientHeight || window.innerHeight) - el.offsetHeight - 76);
      const sx = clamp(pad + Math.round((x - pad) / cell) * cell, 12, maxX);
      const sy = clamp(pad + Math.round((y - pad) / cell) * cell, 12, maxY);
      el.style.left = `${sx}px`;
      el.style.top = `${sy}px`;
      positions[id] = { x: Math.round(sx), y: Math.round(sy) };
    }
    this.onPositionsChange?.(positions);
  }

  selectOnly(appId) {
    this.selected.clear();
    if (appId) this.selected.add(appId);
    this.lastFocusedId = appId || null;
    this.syncSelectionUI();
  }

  clearSelection() {
    this.selected.clear();
    this.syncSelectionUI();
  }

  syncSelectionUI() {
    for (const [id, el] of this.elements.entries()) {
      const isSelected = this.selected.has(id);
      el.classList.toggle('is-selected', isSelected);
      el.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    }
  }

  resetLayout() {
    const defaults = computeDefaultIconPositions(
      this.apps,
      this.layer.clientHeight || window.innerHeight,
      this.getCellSize(),
      18
    );
    this.onPositionsChange?.(defaults);
    this.render();
  }
}
