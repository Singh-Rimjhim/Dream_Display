// Notification Center Panel UI
import { iconSvg } from './icons.js';
import { escapeHtml, formatDateTime } from '../core/dom.js';

export class NotificationCenter {
  constructor({ el, service, onClose }) {
    this.el = el;
    this.service = service;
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
    this.service?.markAllRead();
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
    const items = this.service?.items || [];
    this.el.innerHTML = `
      <div class="panel-header">
        <div>
          <h3>Notifications</h3>
          <span class="text-xs text-muted">${items.length} recent</span>
        </div>
        <div style="display:flex;gap:6px">
          ${items.length ? `<button type="button" class="dd-btn dd-btn-sm" data-clear-all>Clear all</button>` : ''}
          <button type="button" class="dd-btn dd-btn-icon" data-close-panel aria-label="Close notifications">${iconSvg('x', 15)}</button>
        </div>
      </div>
      <div class="panel-body">
        ${items.length
          ? items.map((n) => `
            <article class="notif-item">
              <div class="notif-item-content">
                <div class="notif-item-title">${escapeHtml(n.title)}</div>
                ${n.message ? `<div class="notif-item-msg">${escapeHtml(n.message)}</div>` : ''}
                <div class="notif-item-time">${formatDateTime(n.timestamp)}</div>
              </div>
              <button type="button" class="win-ctrl-btn" data-dismiss="${n.id}" aria-label="Dismiss ${escapeHtml(n.title)}">${iconSvg('x', 13)}</button>
            </article>
          `).join('')
          : `<div class="dd-empty">${iconSvg('bell', 28)}<strong>All caught up</strong><span>Notifications from apps will appear here.</span></div>`
        }
      </div>
    `;

    this.el.querySelector('[data-close-panel]')?.addEventListener('click', () => this.close());
    this.el.querySelector('[data-clear-all]')?.addEventListener('click', () => {
      this.service.clearAll();
      this.render();
    });
    this.el.querySelectorAll('[data-dismiss]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.service.dismiss(btn.dataset.dismiss);
        this.render();
      });
    });
  }
}
