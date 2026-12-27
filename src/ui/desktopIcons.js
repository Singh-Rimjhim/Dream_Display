// Desktop Icon Grid Rendering Component
import { iconSvg } from './icons.js';
import { escapeHtml } from '../core/dom.js';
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
  constructor({ layer, onOpen, onContextMenu, onPositionsChange, getPositions, getCellSize }) {
    this.layer = layer;
    this.onOpen = onOpen;
    this.onContextMenu = onContextMenu;
    this.onPositionsChange = onPositionsChange;
    this.getPositions = getPositions;
    this.getCellSize = getCellSize || (() => 104);
    this.apps = getDesktopApps();
    this.selected = new Set();
    this.lastFocusedId = null;
    this.elements = new Map();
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
      this.selectOnly(app.id);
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
