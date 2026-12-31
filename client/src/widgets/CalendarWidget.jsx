import React, { useState } from 'react';

const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function CalendarWidget() {
  const [cursor, setCursor] = useState(() => new Date());
  const now = new Date();
  const y = cursor.getFullYear();
  const m = cursor.getMonth();
  const first = new Date(y, m, 1).getDay();
  const total = new Date(y, m + 1, 0).getDate();
  const label = cursor.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });

  const blanks = Array.from({ length: first }, (_, i) => i);
  const days = Array.from({ length: total }, (_, i) => i + 1);

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
        <button type="button" className="dd-btn dd-btn-sm" style={{ padding: '2px 6px' }} aria-label="Previous month" onClick={() => setCursor(new Date(y, m - 1, 1))}>
          &lsaquo;
        </button>
        <strong style={{ fontSize: '12px' }}>{label}</strong>
        <button type="button" className="dd-btn dd-btn-sm" style={{ padding: '2px 6px' }} aria-label="Next month" onClick={() => setCursor(new Date(y, m + 1, 1))}>
          &rsaquo;
        </button>
      </div>
      <div className="mini-cal-grid">
        {DOW.map((d, idx) => <div key={`dow-${idx}`} className="mini-cal-dow" style={{ padding: '2px 0' }}>{d}</div>)}
        {blanks.map((b) => <div key={`b-${b}`} className="mini-cal-day is-other" />)}
        {days.map((d) => {
          const today = d === now.getDate() && m === now.getMonth() && y === now.getFullYear();
          return (
            <div key={`d-${d}`} className={`mini-cal-day${today ? ' is-today' : ''}`} style={{ padding: '3px 0', fontSize: '11px' }}>
              {d}
            </div>
          );
        })}
      </div>
    </>
  );
}
