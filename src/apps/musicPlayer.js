// Music Player Application — local user-selected audio files only
import { iconSvg } from '../ui/icons.js';
import { escapeHtml, formatBytes } from '../core/dom.js';

function formatAudioTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function mountMusicPlayer(container, ctx = {}) {
  const { audioBus, notify } = ctx;

  function renderStructure() {
    container.innerHTML = `
      <div class="mp-root">
        <div class="mp-deck">
          <div class="mp-now">
            <div class="mp-art">${iconSvg('music', 26)}</div>
            <div class="mp-meta">
              <div class="mp-title" data-mp-title>No track selected</div>
              <div class="mp-sub" data-mp-sub>Add local audio files (MP3, WAV, OGG, M4A)</div>
            </div>
            <input type="file" accept="audio/*" multiple data-mp-file hidden />
            <button type="button" class="dd-btn dd-btn-sm dd-btn-primary" data-mp-add>${iconSvg('upload', 14)}<span>Add Audio</span></button>
          </div>
          <div class="mp-progress-row">
            <span data-mp-cur>0:00</span>
            <input type="range" min="0" max="100" step="0.5" value="0" data-mp-seek aria-label="Seek track" />
            <span data-mp-dur>0:00</span>
          </div>
          <div class="mp-controls">
            <div class="mp-transport">
              <button type="button" class="dd-btn dd-btn-icon" data-mp-prev aria-label="Previous track">${iconSvg('skip-back', 16)}</button>
              <button type="button" class="dd-btn dd-btn-primary dd-btn-icon" data-mp-play style="width:40px;height:40px;border-radius:50%" aria-label="Play or pause">${iconSvg('play', 18)}</button>
              <button type="button" class="dd-btn dd-btn-icon" data-mp-next aria-label="Next track">${iconSvg('skip-forward', 16)}</button>
            </div>
            <div class="mp-vol">
              <button type="button" class="win-ctrl-btn" data-mp-mute aria-label="Toggle mute">${iconSvg('volume', 16)}</button>
              <input type="range" min="0" max="1" step="0.02" value="${audioBus.volume}" data-mp-vol aria-label="Volume" />
            </div>
          </div>
        </div>
        <div class="mp-playlist" data-mp-list></div>
      </div>
    `;

    const fileInput = container.querySelector('[data-mp-file]');
    container.querySelector('[data-mp-add]')?.addEventListener('click', () => fileInput?.click());
    fileInput?.addEventListener('change', (e) => {
      const files = e.target.files;
      const added = audioBus.addFiles(files);
      if (added > 0) {
        notify?.({ title: 'Audio added', message: `${added} track${added === 1 ? '' : 's'} queued in session playlist.`, level: 'success' });
      } else if (files?.length) {
        notify?.({ title: 'Unsupported file', message: 'Please select valid local audio files.', level: 'warning' });
      }
      fileInput.value = '';
    });

    container.querySelector('[data-mp-prev]')?.addEventListener('click', () => audioBus.prev());
    container.querySelector('[data-mp-play]')?.addEventListener('click', () => audioBus.togglePlay());
    container.querySelector('[data-mp-next]')?.addEventListener('click', () => audioBus.next());
    container.querySelector('[data-mp-seek]')?.addEventListener('input', (e) => {
      const snap = audioBus.getSnapshot();
      if (snap.duration > 0) audioBus.seek((Number(e.target.value) / 100) * snap.duration);
    });
    container.querySelector('[data-mp-vol]')?.addEventListener('input', (e) => {
      audioBus.setVolume(Number(e.target.value));
    });
    let prevVol = audioBus.volume || 0.8;
    container.querySelector('[data-mp-mute]')?.addEventListener('click', () => {
      if (audioBus.volume > 0) {
        prevVol = audioBus.volume;
        audioBus.setVolume(0);
      } else {
        audioBus.setVolume(prevVol || 0.8);
      }
    });
  }

  function sync(snap) {
    const titleEl = container.querySelector('[data-mp-title]');
    const subEl = container.querySelector('[data-mp-sub]');
    const curEl = container.querySelector('[data-mp-cur]');
    const durEl = container.querySelector('[data-mp-dur]');
    const seekEl = container.querySelector('[data-mp-seek]');
    const playBtn = container.querySelector('[data-mp-play]');
    const volEl = container.querySelector('[data-mp-vol]');
    const muteBtn = container.querySelector('[data-mp-mute]');
    const listEl = container.querySelector('[data-mp-list]');

    if (titleEl) titleEl.textContent = snap.track ? snap.track.name : 'No track selected';
    if (subEl) {
      subEl.textContent = snap.track
        ? `${snap.track.type || 'Local audio'} · ${formatBytes(snap.track.size || 0)}`
        : 'Add local audio files (nothing copyrighted is bundled)';
    }
    if (curEl) curEl.textContent = formatAudioTime(snap.currentTime);
    if (durEl) durEl.textContent = formatAudioTime(snap.duration);
    if (seekEl && document.activeElement !== seekEl) {
      seekEl.value = snap.duration > 0 ? String((snap.currentTime / snap.duration) * 100) : '0';
      seekEl.disabled = !snap.track;
    }
    if (playBtn) {
      playBtn.innerHTML = iconSvg(snap.playing ? 'pause' : 'play', 18);
      playBtn.disabled = !snap.track;
    }
    if (volEl && document.activeElement !== volEl) volEl.value = String(snap.volume);
    if (muteBtn) muteBtn.innerHTML = iconSvg(snap.volume <= 0 ? 'volume-x' : 'volume', 16);

    if (listEl) {
      if (!snap.playlist.length) {
        listEl.innerHTML = `<div class="dd-empty">${iconSvg('music', 28)}<strong>Your playlist is empty</strong><span>Click Add Audio to play local music files directly in your browser.</span></div>`;
      } else {
        listEl.innerHTML = snap.playlist.map((t, idx) => `
          <div class="mp-track${idx === snap.currentIndex ? ' is-active' : ''}" data-mp-select="${idx}" role="button" tabindex="0">
            <span style="color:${idx === snap.currentIndex ? 'var(--accent-2)' : 'var(--text-muted)'}">${iconSvg(idx === snap.currentIndex && snap.playing ? 'pause' : 'play', 14)}</span>
            <div class="mp-track-info">
              <div class="mp-track-name">${escapeHtml(t.name)}</div>
              <div class="mp-track-meta">${formatBytes(t.size || 0)}${t.duration ? ` · ${formatAudioTime(t.duration)}` : ''}</div>
            </div>
            <button type="button" class="win-ctrl-btn" data-mp-rm="${t.id}" aria-label="Remove ${escapeHtml(t.name)}">${iconSvg('x', 13)}</button>
          </div>
        `).join('');

        listEl.querySelectorAll('[data-mp-select]').forEach((row) => {
          row.addEventListener('click', (e) => {
            if (e.target.closest('[data-mp-rm]')) return;
            audioBus.selectTrack(Number(row.dataset.mpSelect), true);
          });
        });
        listEl.querySelectorAll('[data-mp-rm]').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            audioBus.removeTrack(btn.dataset.mpRm);
          });
        });
      }
    }
  }

  renderStructure();
  sync(audioBus.getSnapshot());
  const unsub = audioBus.subscribe(sync);
  return () => unsub();
}
