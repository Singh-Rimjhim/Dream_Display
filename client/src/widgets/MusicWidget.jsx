import React, { useState, useEffect } from 'react';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from '../components/Icon.jsx';

export function MusicWidget() {
  const { audioBus, openApp } = useDesktop();
  const [snap, setSnap] = useState(() => audioBus.getSnapshot());

  useEffect(() => audioBus.subscribe(setSnap), [audioBus]);

  const hasTrack = Boolean(snap.track);

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
        <strong style={{ fontSize: '12px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {hasTrack ? snap.track.name : 'No track loaded'}
        </strong>
        <span className="text-xs text-muted">
          {hasTrack ? `${snap.playlist.length} in playlist` : 'Select local audio in Music Player'}
        </span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '4px' }}>
        <button type="button" className="dd-btn dd-btn-sm dd-btn-icon" disabled={!hasTrack} aria-label="Previous track" onClick={() => audioBus.prev()}>
          <Icon name="skip-back" size={14} />
        </button>
        <button type="button" className="dd-btn dd-btn-sm dd-btn-primary dd-btn-icon" disabled={!hasTrack} aria-label={snap.playing ? 'Pause' : 'Play'} onClick={() => audioBus.togglePlay()}>
          <Icon name={snap.playing ? 'pause' : 'play'} size={14} />
        </button>
        <button type="button" className="dd-btn dd-btn-sm dd-btn-icon" disabled={!hasTrack} aria-label="Next track" onClick={() => audioBus.next()}>
          <Icon name="skip-forward" size={14} />
        </button>
        <button type="button" className="dd-btn dd-btn-sm" onClick={() => openApp('music-player')}>Player</button>
      </div>
    </>
  );
}
