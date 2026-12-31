import React, { useState, useEffect } from 'react';
import { toDateKey } from '../core/constants.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from '../components/Icon.jsx';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarApp({ payload }) {
  const { events, createEvent, updateEvent, deleteEvent, modal, notify } = useDesktop();
  const nowInitial = new Date();
  const [viewDate, setViewDate] = useState(() => {
    if (payload?.date) {
      const parsed = new Date(`${payload.date}T12:00:00`);
      if (!Number.isNaN(parsed.getTime())) return new Date(parsed.getFullYear(), parsed.getMonth(), 1);
    }
    return new Date(nowInitial.getFullYear(), nowInitial.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => payload?.date || toDateKey(nowInitial));
  const [clockText, setClockText] = useState(() => new Date().toLocaleTimeString());

  useEffect(() => {
    if (payload?.date) {
      setSelectedDate(payload.date);
      const parsed = new Date(`${payload.date}T12:00:00`);
      if (!Number.isNaN(parsed.getTime())) setViewDate(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
    }
  }, [payload?.date, payload?._ts]);

  useEffect(() => {
    const id = setInterval(() => setClockText(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(id);
  }, []);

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

  const openEventModal = async (existing = null) => {
    const result = await modal.custom({
      type: 'event',
      title: existing ? 'Edit Event' : 'New Local Event',
      existing,
      defaultDate: selectedDate
    });
    if (!result) return;
    if (existing) {
      updateEvent(existing.id, result);
      notify({ title: 'Event updated', message: result.title, level: 'success' });
    } else {
      createEvent(result);
      notify({ title: 'Event added', message: `${result.title} (${result.date})`, level: 'success' });
    }
    setSelectedDate(result.date);
  };

  const handleDelete = async (ev) => {
    const ok = await modal.confirm({
      title: 'Delete Event?',
      message: `Remove "${ev.title}" from your calendar?`,
      confirmLabel: 'Delete',
      danger: true
    });
    if (!ok) return;
    deleteEvent(ev.id);
  };

  return (
    <div className="cal-layout">
      <section className="cal-main">
        <div className="cal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button type="button" className="dd-btn dd-btn-icon dd-btn-sm" aria-label="Previous month" onClick={() => setViewDate(new Date(y, m - 1, 1))}>
              <Icon name="chevron-left" size={15} />
            </button>
            <h2 style={{ minWidth: '155px', textAlign: 'center' }}>{monthLabel}</h2>
            <button type="button" className="dd-btn dd-btn-icon dd-btn-sm" aria-label="Next month" onClick={() => setViewDate(new Date(y, m + 1, 1))}>
              <Icon name="chevron-right" size={15} />
            </button>
            <button
              type="button"
              className="dd-btn dd-btn-sm"
              onClick={() => {
                const t = new Date();
                setViewDate(new Date(t.getFullYear(), t.getMonth(), 1));
                setSelectedDate(toDateKey(t));
              }}
            >
              Today
            </button>
          </div>
          <span className="cal-clock-pill">{clockText}</span>
        </div>

        <div className="cal-grid">
          {DOW.map((d) => <div key={d} className="cal-dow">{d}</div>)}
          {cells.map((c) => {
            const evCount = events.filter((ev) => ev.date === c.key).length;
            return (
              <button
                key={c.key}
                type="button"
                className={`cal-cell${c.other ? ' is-other' : ''}${c.key === todayKey ? ' is-today' : ''}${c.key === selectedDate ? ' is-selected' : ''}`}
                aria-label={`${c.key}${evCount ? `, ${evCount} event(s)` : ''}`}
                onClick={() => setSelectedDate(c.key)}
              >
                <span className="cal-day-num">{c.day}</span>
                {evCount > 0 && (
                  <div className="cal-dots">
                    {Array.from({ length: Math.min(evCount, 4) }, (_, idx) => <span key={idx} className="cal-dot" />)}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <aside className="cal-side">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <div>
            <h3>{selectedDate}</h3>
            <span className="text-xs text-muted">{dayEvents.length} event{dayEvents.length === 1 ? '' : 's'}</span>
          </div>
          <button type="button" className="dd-btn dd-btn-sm dd-btn-primary" onClick={() => openEventModal(null)}>
            <Icon name="plus" size={14} />
            <span>Add</span>
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
          {dayEvents.length ? (
            dayEvents.map((ev) => (
              <article key={ev.id} className="cal-ev-card">
                <div className="cal-ev-head">
                  <strong style={{ fontSize: '13px' }}>{ev.title}</strong>
                  <div style={{ display: 'flex', gap: '2px' }}>
                    <button type="button" className="win-ctrl-btn" style={{ width: '22px', height: '22px' }} aria-label={`Edit ${ev.title}`} onClick={() => openEventModal(ev)}>
                      <Icon name="edit" size={12} />
                    </button>
                    <button type="button" className="win-ctrl-btn" style={{ width: '22px', height: '22px' }} aria-label={`Delete ${ev.title}`} onClick={() => handleDelete(ev)}>
                      <Icon name="trash" size={12} />
                    </button>
                  </div>
                </div>
                {ev.time && <span className="text-xs text-accent">{ev.time}</span>}
                {ev.description && <p className="text-xs text-secondary">{ev.description}</p>}
              </article>
            ))
          ) : (
            <div className="dd-empty">
              <Icon name="calendar" size={24} />
              <span>No events on this day.</span>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
