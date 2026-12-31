import React, { useState, useEffect } from 'react';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from './Icon.jsx';

const DOW_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function ClockPopover() {
  const { openPanel, setOpenPanel, openApp } = useDesktop();
  const isOpen = openPanel === 'clock';
  const [now, setNow] = useState(() => new Date());
  const [viewDate, setViewDate] = useState(() => new Date());

  useEffect(() => {
    if (!isOpen) return undefined;
    setViewDate(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [isOpen]);

  if (!isOpen) return null;

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const monthLabel = viewDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  const cells = [];
  for (let i = firstDay - 1; i >= 0; i -= 1) {
    cells.push({ label: prevMonthDays - i, other: true, today: false, key: `p-${i}` });
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const today = d === now.getDate() && month === now.getMonth() && year === now.getFullYear();
    cells.push({ label: d, other: false, today, key: `c-${d}` });
  }
  while (cells.length % 7 !== 0) {
    const n = cells.length - firstDay - daysInMonth + 1;
    cells.push({ label: n, other: true, today: false, key: `n-${n}` });
  }

  return (
    <aside id="clock-popover" className="popover-panel clock-popover" role="region" aria-label="Clock and mini calendar">
      <div className="panel-header">
        <div>
          <div id="pop-live-time" style={{ fontSize: '20px', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
            {now.toLocaleTimeString()}
          </div>
          <div className="text-xs text-muted">
            {now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
          </div>
        </div>
        <button type="button" className="dd-btn dd-btn-icon" aria-label="Close calendar popover" onClick={() => setOpenPanel(null)}>
          <Icon name="x" size={15} />
        </button>
      </div>
      <div className="panel-body">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button type="button" className="dd-btn dd-btn-icon dd-btn-sm" aria-label="Previous month" onClick={() => setViewDate(new Date(year, month - 1, 1))}>
            <Icon name="chevron-left" size={14} />
          </button>
          <strong style={{ fontSize: '13px' }}>{monthLabel}</strong>
          <button type="button" className="dd-btn dd-btn-icon dd-btn-sm" aria-label="Next month" onClick={() => setViewDate(new Date(year, month + 1, 1))}>
            <Icon name="chevron-right" size={14} />
          </button>
        </div>
        <div className="mini-cal-grid">
          {DOW_LABELS.map((d) => <div key={d} className="mini-cal-dow">{d}</div>)}
          {cells.map((c) => (
            <div key={c.key} className={`mini-cal-day${c.other ? ' is-other' : ''}${c.today ? ' is-today' : ''}`}>
              {c.label}
            </div>
          ))}
        </div>
        <button type="button" className="dd-btn dd-btn-primary" style={{ width: '100%' }} onClick={() => { setOpenPanel(null); openApp('calendar'); }}>
          <Icon name="calendar" size={15} />
          <span>Open Full Calendar</span>
        </button>
      </div>
    </aside>
  );
}
