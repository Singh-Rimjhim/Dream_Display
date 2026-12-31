import React, { useState, useEffect, useRef } from 'react';
import { formatBytes } from '../core/dom.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from '../components/Icon.jsx';

function formatAudioTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function MusicPlayerApp() {
  const { audioBus, notify } = useDesktop();
  const [snap, setSnap] = useState(() => audioBus.getSnapshot());
  const fileRef = useRef(null);
  const prevVolRef = useRef(audioBus.volume || 0.8);

  useEffect(() => audioBus.subscribe(setSnap), [audioBus]);

  return (
    <div className="mp-root">
      <div className="mp-deck">
        <div className="mp-now">
          <div className="mp-art"><Icon name="music" size={26} /></div>
          <div className="mp-meta">
            <div className="mp-title">{snap.track ? snap.track.name : 'No track selected'}</div>
            <div className="mp-sub">
              {snap.track
                ? `${snap.track.type || 'Local audio'} · ${formatBytes(snap.track.size || 0)}`
                : 'Add local audio files (nothing copyrighted is bundled)'}
            </div>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="audio/*"
            multiple
            hidden
            onChange={(e) => {
              const files = e.target.files;
              const added = audioBus.addFiles(files);
              if (added > 0) {
                notify({ title: 'Audio added', message: `${added} track${added === 1 ? '' : 's'} queued in session playlist.`, level: 'success' });
              } else if (files?.length) {
                notify({ title: 'Unsupported file', message: 'Please select valid local audio files.', level: 'warning' });
              }
              e.target.value = '';
            }}
          />
          <button type="button" className="dd-btn dd-btn-sm dd-btn-primary" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={14} />
            <span>Add Audio</span>
          </button>
        </div>

        <div className="mp-progress-row">
          <span>{formatAudioTime(snap.currentTime)}</span>
          <input
            type="range"
            min={0}
            max={100}
            step={0.5}
            disabled={!snap.track}
            value={snap.duration > 0 ? (snap.currentTime / snap.duration) * 100 : 0}
            aria-label="Seek track"
            onChange={(e) => {
              if (snap.duration > 0) audioBus.seek((Number(e.target.value) / 100) * snap.duration);
            }}
          />
          <span>{formatAudioTime(snap.duration)}</span>
        </div>

        <div className="mp-controls">
          <div className="mp-transport">
            <button type="button" className="dd-btn dd-btn-icon" aria-label="Previous track" onClick={() => audioBus.prev()}>
              <Icon name="skip-back" size={16} />
            </button>
            <button
              type="button"
              className="dd-btn dd-btn-primary dd-btn-icon"
              style={{ width: '40px', height: '40px', borderRadius: '50%' }}
              disabled={!snap.track}
              aria-label="Play or pause"
              onClick={() => audioBus.togglePlay()}
            >
              <Icon name={snap.playing ? 'pause' : 'play'} size={18} />
            </button>
            <button type="button" className="dd-btn dd-btn-icon" aria-label="Next track" onClick={() => audioBus.next()}>
              <Icon name="skip-forward" size={16} />
            </button>
          </div>
          <div className="mp-vol">
            <button
              type="button"
              className="win-ctrl-btn"
              aria-label="Toggle mute"
              onClick={() => {
                if (audioBus.volume > 0) {
                  prevVolRef.current = audioBus.volume;
                  audioBus.setVolume(0);
                } else {
                  audioBus.setVolume(prevVolRef.current || 0.8);
                }
              }}
            >
              <Icon name={snap.volume <= 0 ? 'volume-x' : 'volume'} size={16} />
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={snap.volume}
              aria-label="Volume"
              onChange={(e) => audioBus.setVolume(Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      <div className="mp-playlist">
        {!snap.playlist.length ? (
          <div className="dd-empty">
            <Icon name="music" size={28} />
            <strong>Your playlist is empty</strong>
            <span>Click Add Audio to play local music files directly in your browser.</span>
          </div>
        ) : (
          snap.playlist.map((t, idx) => (
            <div
              key={t.id}
              className={`mp-track${idx === snap.currentIndex ? ' is-active' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => audioBus.selectTrack(idx, true)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); audioBus.selectTrack(idx, true); } }}
            >
              <span style={{ color: idx === snap.currentIndex ? 'var(--accent-2)' : 'var(--text-muted)' }}>
                <Icon name={idx === snap.currentIndex && snap.playing ? 'pause' : 'play'} size={14} />
              </span>
              <div className="mp-track-info">
                <div className="mp-track-name">{t.name}</div>
                <div className="mp-track-meta">
                  {formatBytes(t.size || 0)}
                  {t.duration ? ` · ${formatAudioTime(t.duration)}` : ''}
                </div>
              </div>
              <button
                type="button"
                className="win-ctrl-btn"
                aria-label={`Remove ${t.name}`}
                onClick={(e) => { e.stopPropagation(); audioBus.removeTrack(t.id); }}
              >
                <Icon name="x" size={13} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
