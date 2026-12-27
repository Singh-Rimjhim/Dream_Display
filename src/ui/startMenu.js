// Start Menu / Application Launcher
import { iconSvg } from './icons.js';
import { escapeHtml } from '../core/dom.js';
import { APP_REGISTRY, getAppCategories } from '../core/appRegistry.js';

export class StartMenu {
  constructor({ el, onOpenApp, onToggleTheme, onClose, getTheme }) {
    this.el = el;
    this.onOpenApp = onOpenApp;
    this.onToggleTheme = onToggleTheme;
    this.onClose = onClose;
    this.getTheme = getTheme || (() => 'dark');
    this.query = '';
    this.category = 'All';
    this.isOpen = false;
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  open() {
    if (!this.el) return;
    this.query = '';
    this.category = 'All';
    this.isOpen = true;
    this.el.hidden = false;
    this.render();
    this.el.querySelector('#start-search-input')?.focus();
  }

  close() {
    if (!this.el || !this.isOpen) return;
    this.isOpen = false;
    this.el.hidden = true;
    this.onClose?.();
  }

  render() {
    const categories = getAppCategories();
    const q = this.query.trim().toLowerCase();
    const filtered = APP_REGISTRY.filter((app) => {
      const catOk = this.category === 'All' || app.category === this.category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        app.title.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q) ||
        app.keywords.some((k) => k.includes(q))
      );
    });

    const theme = this.getTheme();

    this.el.innerHTML = `
      <div class="start-header">
        <div class="start-search-wrap">
          ${iconSvg('search', 16)}
          <input id="start-search-input" type="search" value="${escapeHtml(this.query)}" placeholder="Search applications..." aria-label="Search applications" />
        </div>
        <div class="start-categories" role="tablist" aria-label="Application categories">
          ${categories.map((cat) => `
            <button type="button" role="tab" aria-selected="${cat === this.category}" class="start-cat-pill${cat === this.category ? ' is-active' : ''}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>
          `).join('')}
        </div>
      </div>
      <div class="start-grid" role="list">
        ${filtered.length
          ? filtered.map((app) => `
            <button type="button" class="start-app-tile" data-open-app="${app.id}" title="${escapeHtml(app.description)}">
              <span class="start-app-icon" style="--icon-tint:${app.tint}">${iconSvg(app.icon, 22)}</span>
              <span class="start-app-name">${escapeHtml(app.title)}</span>
            </button>
          `).join('')
          : `<div class="dd-empty" style="grid-column:1/-1">${iconSvg('search', 24)}<span>No matching applications</span></div>`
        }
      </div>
      <div class="start-footer">
        <span class="text-xs text-muted">Dream Desktop v1.0</span>
        <div style="display:flex;gap:6px">
          <button type="button" class="dd-btn dd-btn-sm" data-start-theme title="Toggle Light/Dark theme">
            ${iconSvg(theme === 'dark' ? 'sun' : 'moon', 14)}
            <span>${theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
          <button type="button" class="dd-btn dd-btn-sm" data-open-app="settings">
            ${iconSvg('settings', 14)}
            <span>Settings</span>
          </button>
        </div>
      </div>
    `;

    const input = this.el.querySelector('#start-search-input');
    input?.addEventListener('input', (e) => {
      this.query = e.target.value;
      const pos = e.target.selectionStart;
      this.render();
      const nextInput = this.el.querySelector('#start-search-input');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(pos, pos);
      }
    });
    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && filtered.length) {
        this.close();
        this.onOpenApp?.(filtered[0].id);
      }
    });

    this.el.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.category = btn.dataset.cat;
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

    this.el.querySelector('[data-start-theme]')?.addEventListener('click', () => {
      this.onToggleTheme?.();
      this.render();
    });
  }
}
