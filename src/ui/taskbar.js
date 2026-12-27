// Taskbar / Dock UI Component
import { iconSvg } from './icons.js';
import { escapeHtml } from '../core/dom.js';
import { APP_REGISTRY, getApp } from '../core/appRegistry.js';

export class Taskbar {
  constructor({ appsContainer, showDesktopBtn, onAppClick, onShowDesktop, onAppContextMenu }) {
    this.appsContainer = appsContainer;
    this.showDesktopBtn = showDesktopBtn;
    this.onAppClick = onAppClick;
    this.onShowDesktop = onShowDesktop;
    this.onAppContextMenu = onAppContextMenu;
    this.showDesktopBtn?.addEventListener('click', () => this.onShowDesktop?.());
  }

  render({ windows = [], focusedId = null, pinnedIds = null }) {
    if (!this.appsContainer) return;
    const pinned = pinnedIds || APP_REGISTRY.filter((a) => a.pinned).map((a) => a.id);
    const runningIds = [...new Set(windows.map((w) => w.appId))];
    const orderedIds = [...new Set([...pinned, ...runningIds])];

    this.appsContainer.innerHTML = '';
    for (const appId of orderedIds) {
      const app = getApp(appId);
      if (!app) continue;
      const appWindows = windows.filter((w) => w.appId === appId);
      const isRunning = appWindows.length > 0;
      const isFocused = appWindows.some((w) => w.id === focusedId && !w.minimized);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `taskbar-btn taskbar-app-btn${isRunning ? ' is-running' : ''}${isFocused ? ' is-focused is-active' : ''}`;
      btn.dataset.appId = appId;
      btn.style.setProperty('--icon-tint', app.tint);
      btn.title = app.title;
      btn.setAttribute('aria-label', `${app.title}${isRunning ? (isFocused ? ' (active)' : ' (running)') : ''}`);
      btn.innerHTML = iconSvg(app.icon, 20);
      btn.addEventListener('click', () => this.onAppClick?.(appId));
      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        this.onAppContextMenu?.(e, app, isRunning);
      });
      this.appsContainer.appendChild(btn);
    }
  }

  setPanelActive(buttonId, active) {
    const btn = document.getElementById(buttonId);
    if (!btn) return;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-expanded', active ? 'true' : 'false');
  }
}
