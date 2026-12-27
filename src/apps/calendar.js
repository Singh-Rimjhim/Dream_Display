// Calendar & Clock Application with persistent local events
import { iconSvg } from '../ui/icons.js';
import { escapeHtml, uid } from '../core/dom.js';
import { loadData, saveData } from '../core/storage.js';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function toDateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function loadEvents() {
  const saved = loadData('calendar_events', null);
  if (Array.isArray(saved)) return saved;
  return [
    {
      id: 'ev_welcome',
      title: 'Explore Dream Desktop',
      date: toDateKey(new Date()),
      time: '10:00',
      description: 'Customize your workspace theme, wallpaper, and widgets.'
    }
  ];
}

export function mountCalendar(container, ctx = {}) {
  const { modal, notify, payload } = ctx;
  let events = loadEvents();
  const now = new Date();
  let viewDate = payload?.date ? new Date(`${payload.date}T12:00:00`) : new Date(now.getFullYear(), now.getMonth(), 1);
  if (Number.isNaN(viewDate.getTime())) viewDate = new Date(now.getFullYear(), now.getMonth(), 1);
  let selectedDate = payload?.date || toDateKey(now);

  const persist = () => saveData('calendar_events', events);

  async function openEventModal(existing = null) {
    const isEdit = Boolean(existing);
    const result = await modal.show({
      title: isEdit ? 'Edit Event' : 'New Local Event',
      bodyHtml: `
        <label class="text-xs text-secondary">Title
          <input id="ev-title" class="dd-input" type="text" value="${escapeHtml(existing?.title || '')}" placeholder="Event title" />
        </label>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <label class="text-xs text-secondary">Date
            <input id="ev-date" class="dd-input" type="date" value="${escapeHtml(existing?.date || selectedDate)}" />
          </label>
          <label class="text-xs text-secondary">Time (optional)
            <input id="ev-time" class="dd-input" type="time" value="${escapeHtml(existing?.time || '')}" />
          </label>
        </div>
        <label class="text-xs text-secondary">Notes
          <textarea id="ev-desc" class="dd-textarea" rows="3" placeholder="Optional details...">${escapeHtml(existing?.description || '')}</textarea>
        </label>
      `,
      actions: [
        { label: 'Cancel', value: null },
        {
          label: isEdit ? 'Save Changes' : 'Create Event',
          variant: 'primary',
          onClick: (root) => {
            const title = root.querySelector('#ev-title')?.value.trim();
            const date = root.querySelector('#ev-date')?.value;
            if (!title || !date) return false;
            return {
              title,
              date,
              time: root.querySelector('#ev-time')?.value || '',
              description: root.querySelector('#ev-desc')?.value.trim() || ''
            };
          }
        }
      ]
    });

    if (!result) return;
    if (isEdit) {
      Object.assign(existing, result);
      notify?.({ title: 'Event updated', message: result.title, level: 'success' });
    } else {
      events.push({ id: uid('ev'), ...result });
      notify?.({ title: 'Event added', message: `${result.title} (${result.date})`, level: 'success' });
    }
    selectedDate = result.date;
    persist();
    render();
  }

  function render() {
    const todayKey = toDateKey(new Date());
    const y = viewDate.getFullYear();
    const m = viewDate.getMonth();
    const first = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const prevDays = new Date(y, m, 0).getDate();
    const monthLabel = viewDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

    const cells = [];
    for (let i = first - 1; i >= 0; i -= 1) {
      const d = new Date(y, m - 1, prevDays - i);
      cells.push({ day: d.getDate(), key: toDateKey(d), other: true });
    }
    for (let dNum = 1; dNum <= daysInMonth; dNum += 1) {
      const d = new Date(y, m, dNum);
      cells.push({ day: dNum, key: toDateKey(d), other: false });
    }
    while (cells.length % 7 !== 0) {
      const nextNum = cells.length - first - daysInMonth + 1;
      const d = new Date(y, m + 1, nextNum);
      cells.push({ day: nextNum, key: toDateKey(d), other: true });
    }

    const dayEvents = events
      .filter((ev) => ev.date === selectedDate)
      .sort((a, b) => (a.time || '').localeCompare(b.time || ''));

    container.innerHTML = `
      <div class="cal-layout">
        <section class="cal-main">
          <div class="cal-head">
            <div style="display:flex;align-items:center;gap:6px">
              <button type="button" class="dd-btn dd-btn-icon dd-btn-sm" data-cal-prev aria-label="Previous month">${iconSvg('chevron-left', 15)}</button>
              <h2 style="min-width:155px;text-align:center">${monthLabel}</h2>
              <button type="button" class="dd-btn dd-btn-icon dd-btn-sm" data-cal-next aria-label="Next month">${iconSvg('chevron-right', 15)}</button>
              <button type="button" class="dd-btn dd-btn-sm" data-cal-today>Today</button>
            </div>
            <span class="cal-clock-pill" data-cal-clock>${new Date().toLocaleTimeString()}</span>
          </div>
          <div class="cal-grid">
            ${DOW.map((d) => `<div class="cal-dow">${d}</div>`).join('')}
            ${cells.map((c) => {
              const evCount = events.filter((ev) => ev.date === c.key).length;
              return `
                <button type="button" class="cal-cell${c.other ? ' is-other' : ''}${c.key === todayKey ? ' is-today' : ''}${c.key === selectedDate ? ' is-selected' : ''}" data-cal-day="${c.key}" aria-label="${c.key}${evCount ? `, ${evCount} event(s)` : ''}">
                  <span class="cal-day-num">${c.day}</span>
                  ${evCount ? `<div class="cal-dots">${Array.from({ length: Math.min(evCount, 4) }, () => '<span class="cal-dot"></span>').join('')}</div>` : ''}
                </button>
              `;
            }).join('')}
          </div>
        </section>

        <aside class="cal-side">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <div>
              <h3>${selectedDate}</h3>
              <span class="text-xs text-muted">${dayEvents.length} local event${dayEvents.length === 1 ? '' : 's'}</span>
            </div>
            <button type="button" class="dd-btn dd-btn-sm dd-btn-primary" data-cal-add>${iconSvg('plus', 14)}<span>Add</span></button>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;flex:1">
            ${dayEvents.length
              ? dayEvents.map((ev) => `
                <article class="cal-ev-card">
                  <div class="cal-ev-head">
                    <strong style="font-size:13px">${escapeHtml(ev.title)}</strong>
                    <div style="display:flex;gap:2px">
                      <button type="button" class="win-ctrl-btn" style="width:22px;height:22px" data-ev-edit="${ev.id}" aria-label="Edit ${escapeHtml(ev.title)}">${iconSvg('edit', 12)}</button>
                      <button type="button" class="win-ctrl-btn" style="width:22px;height:22px" data-ev-del="${ev.id}" aria-label="Delete ${escapeHtml(ev.title)}">${iconSvg('trash', 12)}</button>
                    </div>
                  </div>
                  ${ev.time ? `<span class="text-xs text-accent">${escapeHtml(ev.time)}</span>` : ''}
                  ${ev.description ? `<p class="text-xs text-secondary">${escapeHtml(ev.description)}</p>` : ''}
                </article>
              `).join('')
              : `<div class="dd-empty">${iconSvg('calendar', 24)}<span>No events on this day.</span></div>`
            }
          </div>
        </aside>
      </div>
    `;

    container.querySelector('[data-cal-prev]')?.addEventListener('click', () => { viewDate = new Date(y, m - 1, 1); render(); });
    container.querySelector('[data-cal-next]')?.addEventListener('click', () => { viewDate = new Date(y, m + 1, 1); render(); });
    container.querySelector('[data-cal-today]')?.addEventListener('click', () => {
      const t = new Date();
      viewDate = new Date(t.getFullYear(), t.getMonth(), 1);
      selectedDate = toDateKey(t);
      render();
    });
    container.querySelectorAll('[data-cal-day]').forEach((btn) => {
      btn.addEventListener('click', () => { selectedDate = btn.dataset.calDay; render(); });
    });
    container.querySelector('[data-cal-add]')?.addEventListener('click', () => openEventModal(null));
    container.querySelectorAll('[data-ev-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = events.find((ev) => ev.id === btn.dataset.evEdit);
        if (target) openEventModal(target);
      });
    });
    container.querySelectorAll('[data-ev-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const target = events.find((ev) => ev.id === btn.dataset.evDel);
        if (!target) return;
        const ok = await modal.confirm({
          title: 'Delete Event?',
          message: `Remove "${target.title}" from your local calendar?`,
          confirmLabel: 'Delete',
          danger: true
        });
        if (!ok) return;
        events = events.filter((ev) => ev.id !== target.id);
        persist();
        render();
      });
    });
  }

  render();
  const clockInterval = setInterval(() => {
    const el = container.querySelector('[data-cal-clock]');
    if (el) el.textContent = new Date().toLocaleTimeString();
  }, 1000);

  return {
    destroy() {
      clearInterval(clockInterval);
    },
    onPayload(next) {
      if (next?.date) {
        selectedDate = next.date;
        const parsed = new Date(`${next.date}T12:00:00`);
        if (!Number.isNaN(parsed.getTime())) viewDate = new Date(parsed.getFullYear(), parsed.getMonth(), 1);
        render();
      }
    }
  };
}
