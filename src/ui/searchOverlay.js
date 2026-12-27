// Global Search Overlay Component (Ctrl+K)
import { iconSvg } from './icons.js';
import { escapeHtml } from '../core/dom.js';
import { buildSearchResults } from '../core/searchIndex.js';

export class SearchOverlay {
  constructor({ el, getData, onSelect, onClose }) {
    this.el = el;
    this.getData = getData;
    this.onSelect = onSelect;
    this.onClose = onClose;
    this.isOpen = false;
    this.query = '';
    this.activeIdx = 0;
    this.flatItems = [];

    this.el?.addEventListener('click', (e) => {
      if (e.target === this.el) this.close();
    });
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  open() {
    if (!this.el) return;
    this.query = '';
    this.activeIdx = 0;
    this.isOpen = true;
    this.el.hidden = false;
    this.render();
    this.el.querySelector('#global-search-input')?.focus();
  }

  close() {
    if (!this.el || !this.isOpen) return;
    this.isOpen = false;
    this.el.hidden = true;
    this.onClose?.();
  }

  render() {
    const groups = buildSearchResults(this.query, this.getData ? this.getData() : {});
    this.flatItems = groups.flatMap((g) => g.items);
    if (this.activeIdx >= this.flatItems.length) this.activeIdx = 0;

    let cursor = 0;
    const resultsHtml = groups.length
      ? groups.map((group) => `
          <div class="search-group-label">${escapeHtml(group.group)}</div>
          ${group.items.map((item) => {
            const idx = cursor++;
            return `
              <button type="button" class="search-item${idx === this.activeIdx ? ' is-active' : ''}" data-search-idx="${idx}">
                <span style="color:${item.tint || 'var(--accent-2)'};display:inline-flex">${iconSvg(item.icon, 18)}</span>
                <span class="search-item-meta">
                  <div class="search-item-title">${escapeHtml(item.title)}</div>
                  <div class="search-item-sub">${escapeHtml(item.subtitle)}</div>
                </span>
                <span class="dd-badge" style="font-size:10px">${escapeHtml(item.type)}</span>
              </button>
            `;
          }).join('')}
        `).join('')
      : `<div class="dd-empty">${iconSvg('search', 26)}<span>No results for &ldquo;${escapeHtml(this.query)}&rdquo;</span></div>`;

    this.el.innerHTML = `
      <div class="search-panel">
        <div class="search-input-wrap">
          ${iconSvg('search', 18)}
          <input id="global-search-input" class="search-input" type="search" value="${escapeHtml(this.query)}" placeholder="Search apps, files, notes, events..." aria-label="Global search" />
          <span class="dd-badge" style="font-size:10px">ESC</span>
        </div>
        <div class="search-results" role="listbox">${resultsHtml}</div>
      </div>
    `;

    const input = this.el.querySelector('#global-search-input');
    input?.addEventListener('input', (e) => {
      this.query = e.target.value;
      this.activeIdx = 0;
      const pos = e.target.selectionStart;
      this.render();
      const next = this.el.querySelector('#global-search-input');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    });

    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
      } else if (e.key === 'ArrowDown' && this.flatItems.length) {
        e.preventDefault();
        this.activeIdx = (this.activeIdx + 1) % this.flatItems.length;
        this.syncActive();
      } else if (e.key === 'ArrowUp' && this.flatItems.length) {
        e.preventDefault();
        this.activeIdx = (this.activeIdx - 1 + this.flatItems.length) % this.flatItems.length;
        this.syncActive();
      } else if (e.key === 'Enter' && this.flatItems.length) {
        e.preventDefault();
        const item = this.flatItems[this.activeIdx];
        this.close();
        this.onSelect?.(item);
      }
    });

    this.el.querySelectorAll('[data-search-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = this.flatItems[Number(btn.dataset.searchIdx)];
        this.close();
        this.onSelect?.(item);
      });
    });
  }

  syncActive() {
    this.el.querySelectorAll('[data-search-idx]').forEach((btn) => {
      const active = Number(btn.dataset.searchIdx) === this.activeIdx;
      btn.classList.toggle('is-active', active);
      if (active) btn.scrollIntoView({ block: 'nearest' });
    });
  }
}
