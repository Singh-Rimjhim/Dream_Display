import React, { useState, useEffect } from 'react';
import { formatTimerSeconds } from '../core/focusTimer.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from '../components/Icon.jsx';

export function FocusWidget() {
  const { focusService } = useDesktop();
  const [snap, setSnap] = useState(() => focusService.getSnapshot());

  useEffect(() => focusService.subscribe(setSnap), [focusService]);

  return (
    <>
      <div className="text-xs text-muted" style={{ textAlign: 'center' }}>
        {snap.phase === 'focus' ? 'Focus Session' : 'Break Time'} &middot; #{snap.sessionsCompleted + 1}
      </div>
      <div className="widget-focus-time">{formatTimerSeconds(snap.remaining)}</div>
      {snap.task && (
        <div className="text-xs text-secondary" style={{ textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {snap.task}
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '4px' }}>
        <button type="button" className="dd-btn dd-btn-sm dd-btn-primary" onClick={() => focusService.toggle()}>
          <Icon name={snap.running ? 'pause' : 'play'} size={13} />
          <span>{snap.running ? 'Pause' : 'Start'}</span>
        </button>
        <button type="button" className="dd-btn dd-btn-sm" aria-label="Reset timer" onClick={() => focusService.reset()}>
          <Icon name="rotate-ccw" size={13} />
        </button>
      </div>
    </>
  );
}
