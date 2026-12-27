// Music Controls Desktop Widget
import { iconSvg } from '../ui/icons.js';
import { escapeHtml } from '../core/dom.js';

export function createMusicWidgetMount(audioBus, onOpenPlayer) {
  return (body) => {
    const render = (snap) => {
      const hasTrack = Boolean(snap.track);
      body.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:2px;min-width:0">
          <strong style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${hasTrack ? escapeHtml(snap.track.name) : 'No track loaded'}</strong>
          <span class="text-xs text-muted">${hasTrack ? `${snap.playlist.length} in playlist` : 'Select local audio in Music Player'}</span>
        </div>
        <div style="display:flex;justify-content:center;gap:8px;margin-top:4px">
          <button type="button" class="dd-btn dd-btn-sm dd-btn-icon" data-mw-prev ${hasTrack ? '' : 'disabled'} aria-label="Previous track">${iconSvg('skip-back', 14)}</button>
          <button type="button" class="dd-btn dd-btn-sm dd-btn-primary dd-btn-icon" data-mw-play ${hasTrack ? '' : 'disabled'} aria-label="${snap.playing ? 'Pause' : 'Play'}">${iconSvg(snap.playing ? 'pause' : 'play', 14)}</button>
          <button type="button" class="dd-btn dd-btn-sm dd-btn-icon" data-mw-next ${hasTrack ? '' : 'disabled'} aria-label="Next track">${iconSvg('skip-forward', 14)}</button>
          <button type="button" class="dd-btn dd-btn-sm" data-mw-open>Player</button>
        </div>
      `;
      body.querySelector('[data-mw-prev]')?.addEventListener('click', () => audioBus.prev());
      body.querySelector('[data-mw-play]')?.addEventListener('click', () => audioBus.togglePlay());
      body.querySelector('[data-mw-next]')?.addEventListener('click', () => audioBus.next());
      body.querySelector('[data-mw-open]')?.addEventListener('click', () => onOpenPlayer?.());
    };

    render(audioBus.getSnapshot());
    return audioBus.subscribe(render);
  };
}
