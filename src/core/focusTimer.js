// Shared Focus / Pomodoro Timer Service with persistence & session log
import { loadData, saveData } from './storage.js';
import { uid } from './dom.js';

export const DEFAULT_FOCUS_STATE = {
  focusMinutes: 25,
  breakMinutes: 5,
  longBreakMinutes: 15,
  task: '',
  ambientEnabled: false,
  sessionsCompleted: 0,
  history: []
};

export function formatTimerSeconds(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export class FocusTimerService {
  constructor({ onComplete, onAmbientChange } = {}) {
    this.onComplete = onComplete;
    this.onAmbientChange = onAmbientChange;
    const saved = loadData('focus', null);
    this.config = { ...DEFAULT_FOCUS_STATE, ...(saved || {}) };
    if (!Array.isArray(this.config.history)) this.config.history = [];
    this.phase = 'focus'; // 'focus' | 'break'
    this.remaining = this.config.focusMinutes * 60;
    this.running = false;
    this.intervalId = null;
    this.listeners = new Set();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    const snap = this.getSnapshot();
    for (const fn of this.listeners) {
      try { fn(snap); } catch { /* ignore */ }
    }
  }

  persist() {
    saveData('focus', this.config);
  }

  getSnapshot() {
    return {
      ...this.config,
      phase: this.phase,
      remaining: this.remaining,
      running: this.running
    };
  }

  setConfig(patch) {
    this.config = { ...this.config, ...patch };
    if (!this.running) {
      this.remaining = (this.phase === 'focus' ? this.config.focusMinutes : this.config.breakMinutes) * 60;
    }
    this.persist();
    this.onAmbientChange?.(this.config.ambientEnabled && this.running && this.phase === 'focus');
    this.emit();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.onAmbientChange?.(this.config.ambientEnabled && this.phase === 'focus');
    this.intervalId = setInterval(() => this.tick(), 1000);
    this.emit();
  }

  pause() {
    if (!this.running) return;
    this.running = false;
    clearInterval(this.intervalId);
    this.intervalId = null;
    this.onAmbientChange?.(false);
    this.emit();
  }

  toggle() {
    if (this.running) this.pause();
    else this.start();
  }

  reset() {
    this.pause();
    this.remaining = (this.phase === 'focus' ? this.config.focusMinutes : this.config.breakMinutes) * 60;
    this.emit();
  }

  switchPhase(phase) {
    this.pause();
    this.phase = phase === 'break' ? 'break' : 'focus';
    this.remaining = (this.phase === 'focus' ? this.config.focusMinutes : this.config.breakMinutes) * 60;
    this.emit();
  }

  tick() {
    this.remaining -= 1;
    if (this.remaining <= 0) {
      this.finishPhase();
      return;
    }
    this.emit();
  }

  finishPhase() {
    const finishedPhase = this.phase;
    this.pause();
    if (finishedPhase === 'focus') {
      this.config.sessionsCompleted = (this.config.sessionsCompleted || 0) + 1;
      this.config.history.unshift({
        id: uid('sess'),
        task: this.config.task || 'Focus session',
        minutes: this.config.focusMinutes,
        completedAt: Date.now()
      });
      if (this.config.history.length > 60) this.config.history.pop();
      this.persist();
      this.phase = 'break';
      this.remaining = this.config.breakMinutes * 60;
      this.onComplete?.({ phase: 'focus', task: this.config.task });
    } else {
      this.phase = 'focus';
      this.remaining = this.config.focusMinutes * 60;
      this.onComplete?.({ phase: 'break' });
    }
    this.emit();
  }

  clearHistory() {
    this.config.history = [];
    this.config.sessionsCompleted = 0;
    this.persist();
    this.emit();
  }

  destroy() {
    this.pause();
  }
}
