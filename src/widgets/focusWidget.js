// Focus Timer Desktop Widget
import { formatTimerSeconds } from '../core/focusTimer.js';
import { iconSvg } from '../ui/icons.js';
import { escapeHtml } from '../core/dom.js';

export function createFocusWidgetMount(focusService) {
  return (body) => {
    const render = (snap) => {
      body.innerHTML = `
        <div class="text-xs text-muted" style="text-align:center">${snap.phase === 'focus' ? 'Focus Session' : 'Break Time'} &middot; #${snap.sessionsCompleted + 1}</div>
        <div class="widget-focus-time">${formatTimerSeconds(snap.remaining)}</div>
        ${snap.task ? `<div class="text-xs text-secondary" style="text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(snap.task)}</div>` : ''}
        <div style="display:flex;justify-content:center;gap:8px;margin-top:4px">
          <button type="button" class="dd-btn dd-btn-sm dd-btn-primary" data-fw-toggle>${iconSvg(snap.running ? 'pause' : 'play', 13)}<span>${snap.running ? 'Pause' : 'Start'}</span></button>
          <button type="button" class="dd-btn dd-btn-sm" data-fw-reset aria-label="Reset timer">${iconSvg('rotate-ccw', 13)}</button>
        </div>
      `;
      body.querySelector('[data-fw-toggle]')?.addEventListener('click', () => focusService.toggle());
      body.querySelector('[data-fw-reset]')?.addEventListener('click', () => focusService.reset());
    };

    render(focusService.getSnapshot());
    return focusService.subscribe(render);
  };
}
