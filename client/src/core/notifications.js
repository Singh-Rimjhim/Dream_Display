// In-app Notification Center & Toast service
import { iconSvg } from '../ui/icons.js';
import { escapeHtml, uid } from './dom.js';

export class NotificationService {
  constructor({ toastRegion, badgeEl, onChange }) {
    this.toastRegion = toastRegion;
    this.badgeEl = badgeEl;
    this.onChange = onChange;
    this.items = [];
  }

  push({ title, message = '', level = 'info', toast = true, duration = 4200 }) {
    const entry = {
      id: uid('notif'),
      title: String(title || 'Notification'),
      message: String(message || ''),
      level,
      read: false,
      timestamp: Date.now()
    };
    this.items.unshift(entry);
    if (this.items.length > 40) this.items.pop();
    this.syncBadge();
    this.onChange?.(this.items);
    if (toast) this.showToast(entry, duration);
    return entry;
  }

  dismiss(id) {
    this.items = this.items.filter((i) => i.id !== id);
    this.syncBadge();
    this.onChange?.(this.items);
  }

  markAllRead() {
    this.items.forEach((i) => { i.read = true; });
    this.syncBadge();
    this.onChange?.(this.items);
  }

  clearAll() {
    this.items = [];
    this.syncBadge();
    this.onChange?.(this.items);
  }

  getUnreadCount() {
    return this.items.filter((i) => !i.read).length;
  }

  syncBadge() {
    if (!this.badgeEl) return;
    const count = this.getUnreadCount();
    this.badgeEl.hidden = count === 0;
    this.badgeEl.textContent = count > 9 ? '9+' : String(count);
  }

  showToast(entry, duration = 4200) {
    if (!this.toastRegion) return;
    const el = document.createElement('div');
    const iconName = entry.level === 'success' ? 'check' : entry.level === 'warning' || entry.level === 'error' ? 'alert-triangle' : 'bell';
    el.className = `toast is-${entry.level}`;
    el.innerHTML = `
      <span style="display:inline-flex;margin-top:2px;color:var(--accent-2)">${iconSvg(iconName, 16)}</span>
      <div class="toast-body">
        <div class="toast-title">${escapeHtml(entry.title)}</div>
        ${entry.message ? `<div class="toast-msg">${escapeHtml(entry.message)}</div>` : ''}
      </div>
      <button type="button" class="win-ctrl-btn" data-toast-close aria-label="Dismiss notification">${iconSvg('x', 13)}</button>
    `;
    const remove = () => el.remove();
    el.querySelector('[data-toast-close]')?.addEventListener('click', remove);
    this.toastRegion.appendChild(el);
    if (duration > 0) {
      setTimeout(remove, duration);
    }
  }
}
