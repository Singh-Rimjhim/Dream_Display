// Live Taskbar System Clock, Date & Mini Calendar Popover
import { iconSvg } from './icons.js';

const DOW_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export class SystemClock {
  constructor({ timeEl, dateEl, popoverEl, onOpenCalendar, onClose }) {
    this.timeEl = timeEl;
    this.dateEl = dateEl;
    this.popoverEl = popoverEl;
    this.onOpenCalendar = onOpenCalendar;
    this.onClose = onClose;
    this.timer = null;
    this.isOpen = false;
    this.viewDate = new Date();
  }

  start() {
    this.tick();
    this.timer = setInterval(() => this.tick(), 1000);
  }

  destroy() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  tick() {
    const now = new Date();
    if (this.timeEl) {
      this.timeEl.textContent = now.toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit'
      });
    }
    if (this.dateEl) {
      this.dateEl.textContent = now.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric'
      });
    }
    const popTime = this.popoverEl?.querySelector('#pop-live-time');
    if (popTime) {
      popTime.textContent = now.toLocaleTimeString();
    }
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  open() {
    if (!this.popoverEl) return;
    this.viewDate = new Date();
    this.isOpen = true;
    this.popoverEl.hidden = false;
    this.renderPopover();
  }

  close() {
    if (!this.popoverEl || !this.isOpen) return;
    this.isOpen = false;
    this.popoverEl.hidden = true;
    this.onClose?.();
  }

  renderPopover() {
    const now = new Date();
    const year = this.viewDate.getFullYear();
    const month = this.viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();
    const monthLabel = this.viewDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

    const cells = [];
    for (let i = firstDay - 1; i >= 0; i -= 1) {
      cells.push({ label: prevMonthDays - i, other: true, today: false });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const today = d === now.getDate() && month === now.getMonth() && year === now.getFullYear();
      cells.push({ label: d, other: false, today });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ label: cells.length - firstDay - daysInMonth + 1, other: true, today: false });
    }

    this.popoverEl.innerHTML = `
      <div class="panel-header">
        <div>
          <div id="pop-live-time" style="font-size:20px;font-weight:700;font-variant-numeric:tabular-nums">${now.toLocaleTimeString()}</div>
          <div class="text-xs text-muted">${now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</div>
        </div>
        <button type="button" class="dd-btn dd-btn-icon" data-close-panel aria-label="Close calendar popover">${iconSvg('x', 15)}</button>
      </div>
      <div class="panel-body">
        <div style="display:flex;align-items:center;justify-content:space-between">
          <button type="button" class="dd-btn dd-btn-icon dd-btn-sm" data-prev-month aria-label="Previous month">${iconSvg('chevron-left', 14)}</button>
          <strong style="font-size:13px">${monthLabel}</strong>
          <button type="button" class="dd-btn dd-btn-icon dd-btn-sm" data-next-month aria-label="Next month">${iconSvg('chevron-right', 14)}</button>
        </div>
        <div class="mini-cal-grid">
          ${DOW_LABELS.map((d) => `<div class="mini-cal-dow">${d}</div>`).join('')}
          ${cells.map((c) => `<div class="mini-cal-day${c.other ? ' is-other' : ''}${c.today ? ' is-today' : ''}">${c.label}</div>`).join('')}
        </div>
        <button type="button" class="dd-btn dd-btn-primary" style="width:100%" data-open-cal>${iconSvg('calendar', 15)}<span>Open Full Calendar</span></button>
      </div>
    `;

    this.popoverEl.querySelector('[data-close-panel]')?.addEventListener('click', () => this.close());
    this.popoverEl.querySelector('[data-prev-month]')?.addEventListener('click', () => {
      this.viewDate = new Date(year, month - 1, 1);
      this.renderPopover();
    });
    this.popoverEl.querySelector('[data-next-month]')?.addEventListener('click', () => {
      this.viewDate = new Date(year, month + 1, 1);
      this.renderPopover();
    });
    this.popoverEl.querySelector('[data-open-cal]')?.addEventListener('click', () => {
      this.close();
      this.onOpenCalendar?.();
    });
  }
}
