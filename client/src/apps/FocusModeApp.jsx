import React, { useState, useEffect } from 'react';
import { formatTimerSeconds } from '../core/focusTimer.js';
import { formatDateTime } from '../core/dom.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from '../components/Icon.jsx';

export function FocusModeApp() {
  const { focusService, modal } = useDesktop();
  const [snap, setSnap] = useState(() => focusService.getSnapshot());
  const [taskDraft, setTaskDraft] = useState(snap.task || '');

  useEffect(() => focusService.subscribe((next) => {
    setSnap(next);
  }), [focusService]);

  const totalSec = (snap.phase === 'focus' ? snap.focusMinutes : snap.breakMinutes) * 60 || 1;
  const progress = Math.max(0, Math.min(1, snap.remaining / totalSec));

  return (
    <div className="fm-root">
      <section className="fm-main">
        <div className="fm-phases" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={snap.phase === 'focus'}
            className={`start-cat-pill${snap.phase === 'focus' ? ' is-active' : ''}`}
            onClick={() => focusService.switchPhase('focus')}
          >
            Focus ({snap.focusMinutes}m)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={snap.phase === 'break'}
            className={`start-cat-pill${snap.phase === 'break' ? ' is-active' : ''}`}
            onClick={() => focusService.switchPhase('break')}
          >
            Break ({snap.breakMinutes}m)
          </button>
        </div>

        <div className="fm-ring-wrap">
          <div className="fm-ring" style={{ '--progress': progress }} />
          <div className="fm-timer-readout">
            <div className="fm-clock">{formatTimerSeconds(snap.remaining)}</div>
            <div className="text-xs text-muted" style={{ marginTop: '4px' }}>{snap.sessionsCompleted} completed</div>
          </div>
        </div>

        <input
          type="text"
          className="dd-input"
          style={{ maxWidth: '300px', textAlign: 'center' }}
          value={taskDraft}
          onChange={(e) => setTaskDraft(e.target.value)}
          onBlur={() => focusService.setConfig({ task: taskDraft.trim() })}
          placeholder="What are you focusing on?"
          aria-label="Current focus task"
        />

        <div className="fm-controls">
          <button type="button" className="dd-btn dd-btn-primary" onClick={() => focusService.toggle()}>
            <Icon name={snap.running ? 'pause' : 'play'} size={16} />
            <span>{snap.running ? 'Pause' : 'Start'}</span>
          </button>
          <button type="button" className="dd-btn" onClick={() => focusService.reset()}>
            <Icon name="rotate-ccw" size={15} />
            <span>Reset</span>
          </button>
        </div>

        <div className="fm-config-row">
          <label className="text-xs text-secondary">
            Focus (min)
            <input
              className="dd-input"
              type="number"
              min={1}
              max={120}
              value={snap.focusMinutes}
              onChange={(e) => focusService.setConfig({ focusMinutes: Math.max(1, Math.min(120, Number(e.target.value) || 25)) })}
            />
          </label>
          <label className="text-xs text-secondary">
            Break (min)
            <input
              className="dd-input"
              type="number"
              min={1}
              max={60}
              value={snap.breakMinutes}
              onChange={(e) => focusService.setConfig({ breakMinutes: Math.max(1, Math.min(60, Number(e.target.value) || 5)) })}
            />
          </label>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '12px', color: 'var(--text-secondary)' }}>
          <span className="dd-switch">
            <input
              type="checkbox"
              checked={Boolean(snap.ambientEnabled)}
              onChange={(e) => focusService.setConfig({ ambientEnabled: e.target.checked })}
            />
            <span className="dd-switch-slider" />
          </span>
          <span>Ambient lighting overlay while focusing</span>
        </label>
      </section>

      <aside className="fm-history">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3>Session Log</h3>
          {snap.history.length > 0 && (
            <button
              type="button"
              className="text-xs text-muted"
              onClick={async () => {
                const ok = await modal.confirm({
                  title: 'Clear Session History?',
                  message: 'Remove all recorded focus sessions and reset the counter?',
                  confirmLabel: 'Clear',
                  danger: true
                });
                if (ok) focusService.clearHistory();
              }}
            >
              Clear
            </button>
          )}
        </div>
        {snap.history.length ? (
          snap.history.map((h) => (
            <div key={h.id} className="fm-hist-item">
              <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.task}</div>
              <div className="text-xs text-muted">{h.minutes} min &middot; {formatDateTime(h.completedAt)}</div>
            </div>
          ))
        ) : (
          <div className="dd-empty">
            <Icon name="timer" size={22} />
            <span>Completed focus sessions are recorded here.</span>
          </div>
        )}
      </aside>
    </div>
  );
}
