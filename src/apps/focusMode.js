// Focus Mode Application — Pomodoro timer, configurable durations, ambient toggle & session history
import { iconSvg } from '../ui/icons.js';
import { escapeHtml, formatDateTime } from '../core/dom.js';
import { formatTimerSeconds } from '../core/focusTimer.js';

export function mountFocusMode(container, ctx = {}) {
  const { focusService, modal } = ctx;

  function render(snap) {
    const totalSec = (snap.phase === 'focus' ? snap.focusMinutes : snap.breakMinutes) * 60 || 1;
    const progress = Math.max(0, Math.min(1, snap.remaining / totalSec));

    container.innerHTML = `
      <div class="fm-root">
        <section class="fm-main">
          <div class="fm-phases" role="tablist">
            <button type="button" role="tab" aria-selected="${snap.phase === 'focus'}" class="start-cat-pill${snap.phase === 'focus' ? ' is-active' : ''}" data-fm-phase="focus">Focus (${snap.focusMinutes}m)</button>
            <button type="button" role="tab" aria-selected="${snap.phase === 'break'}" class="start-cat-pill${snap.phase === 'break' ? ' is-active' : ''}" data-fm-phase="break">Break (${snap.breakMinutes}m)</button>
          </div>

          <div class="fm-ring-wrap">
            <div class="fm-ring" style="--progress:${progress}"></div>
            <div class="fm-timer-readout">
              <div class="fm-clock">${formatTimerSeconds(snap.remaining)}</div>
              <div class="text-xs text-muted" style="margin-top:4px">${snap.sessionsCompleted} completed</div>
            </div>
          </div>

          <input type="text" class="dd-input" style="max-width:300px;text-align:center" data-fm-task value="${escapeHtml(snap.task || '')}" placeholder="What are you focusing on?" aria-label="Current focus task" />

          <div class="fm-controls">
            <button type="button" class="dd-btn dd-btn-primary" data-fm-toggle>${iconSvg(snap.running ? 'pause' : 'play', 16)}<span>${snap.running ? 'Pause' : 'Start'}</span></button>
            <button type="button" class="dd-btn" data-fm-reset>${iconSvg('rotate-ccw', 15)}<span>Reset</span></button>
          </div>

          <div class="fm-config-row">
            <label class="text-xs text-secondary">Focus (min)
              <input class="dd-input" type="number" min="1" max="120" value="${snap.focusMinutes}" data-fm-fmin />
            </label>
            <label class="text-xs text-secondary">Break (min)
              <input class="dd-input" type="number" min="1" max="60" value="${snap.breakMinutes}" data-fm-bmin />
            </label>
          </div>

          <label style="display:flex;align-items:center;gap:10px;font-size:12px;color:var(--text-secondary)">
            <span class="dd-switch">
              <input type="checkbox" data-fm-ambient ${snap.ambientEnabled ? 'checked' : ''} />
              <span class="dd-switch-slider"></span>
            </span>
            <span>Ambient lighting overlay while focusing</span>
          </label>
        </section>

        <aside class="fm-history">
          <div style="display:flex;align-items:center;justify-content:space-between">
            <h3>Session Log</h3>
            ${snap.history.length ? `<button type="button" class="text-xs text-muted" data-fm-clear>Clear</button>` : ''}
          </div>
          ${snap.history.length
            ? snap.history.map((h) => `
              <div class="fm-hist-item">
                <div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(h.task)}</div>
                <div class="text-xs text-muted">${h.minutes} min &middot; ${formatDateTime(h.completedAt)}</div>
              </div>
            `).join('')
            : `<div class="dd-empty">${iconSvg('timer', 22)}<span>Completed focus sessions are recorded here.</span></div>`
          }
        </aside>
      </div>
    `;

    container.querySelectorAll('[data-fm-phase]').forEach((btn) => {
      btn.addEventListener('click', () => focusService.switchPhase(btn.dataset.fmPhase));
    });
    container.querySelector('[data-fm-toggle]')?.addEventListener('click', () => focusService.toggle());
    container.querySelector('[data-fm-reset]')?.addEventListener('click', () => focusService.reset());
    container.querySelector('[data-fm-task]')?.addEventListener('change', (e) => {
      focusService.setConfig({ task: e.target.value.trim() });
    });
    container.querySelector('[data-fm-fmin]')?.addEventListener('change', (e) => {
      const val = Math.max(1, Math.min(120, Number(e.target.value) || 25));
      focusService.setConfig({ focusMinutes: val });
    });
    container.querySelector('[data-fm-bmin]')?.addEventListener('change', (e) => {
      const val = Math.max(1, Math.min(60, Number(e.target.value) || 5));
      focusService.setConfig({ breakMinutes: val });
    });
    container.querySelector('[data-fm-ambient]')?.addEventListener('change', (e) => {
      focusService.setConfig({ ambientEnabled: e.target.checked });
    });
    container.querySelector('[data-fm-clear]')?.addEventListener('click', async () => {
      const ok = await modal.confirm({
        title: 'Clear Session History?',
        message: 'Remove all recorded focus sessions and reset the counter?',
        confirmLabel: 'Clear',
        danger: true
      });
      if (ok) focusService.clearHistory();
    });
  }

  render(focusService.getSnapshot());
  const unsub = focusService.subscribe((snap) => {
    // Avoid overwriting text input while user is actively typing
    if (document.activeElement && container.contains(document.activeElement) && document.activeElement.dataset.fmTask !== undefined) {
      const clock = container.querySelector('.fm-clock');
      const ring = container.querySelector('.fm-ring');
      const totalSec = (snap.phase === 'focus' ? snap.focusMinutes : snap.breakMinutes) * 60 || 1;
      if (clock) clock.textContent = formatTimerSeconds(snap.remaining);
      if (ring) ring.style.setProperty('--progress', String(Math.max(0, Math.min(1, snap.remaining / totalSec))));
      return;
    }
    render(snap);
  });
  return () => unsub();
}
