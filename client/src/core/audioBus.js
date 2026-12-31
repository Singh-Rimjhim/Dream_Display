// Shared Local Audio Player Bus (user-selected files only, zero bundled copyrighted audio)
import { uid } from './dom.js';

export class AudioBus {
  constructor() {
    this.audio = typeof Audio !== 'undefined' ? new Audio() : null;
    this.playlist = []; // { id, name, artist, url, duration }
    this.currentIndex = -1;
    this.volume = 0.8;
    this.listeners = new Set();

    if (this.audio) {
      this.audio.volume = this.volume;
      this.audio.addEventListener('timeupdate', () => this.emit());
      this.audio.addEventListener('loadedmetadata', () => {
        const track = this.getCurrentTrack();
        if (track && Number.isFinite(this.audio.duration)) {
          track.duration = this.audio.duration;
        }
        this.emit();
      });
      this.audio.addEventListener('play', () => this.emit());
      this.audio.addEventListener('pause', () => this.emit());
      this.audio.addEventListener('ended', () => this.next());
    }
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

  getCurrentTrack() {
    return this.currentIndex >= 0 && this.currentIndex < this.playlist.length
      ? this.playlist[this.currentIndex]
      : null;
  }

  getSnapshot() {
    return {
      playlist: this.playlist,
      currentIndex: this.currentIndex,
      track: this.getCurrentTrack(),
      playing: Boolean(this.audio && !this.audio.paused),
      currentTime: this.audio ? this.audio.currentTime || 0 : 0,
      duration: this.audio && Number.isFinite(this.audio.duration) ? this.audio.duration : 0,
      volume: this.volume
    };
  }

  addFiles(fileList) {
    let added = 0;
    for (const file of fileList || []) {
      if (!file.type.startsWith('audio/')) continue;
      const url = URL.createObjectURL(file);
      const cleanName = file.name.replace(/\.[^.]+$/, '');
      this.playlist.push({
        id: uid('trk'),
        name: cleanName,
        size: file.size,
        type: file.type,
        url,
        duration: 0
      });
      added += 1;
    }
    if (added > 0 && this.currentIndex === -1) {
      this.selectTrack(0, false);
    } else {
      this.emit();
    }
    return added;
  }

  selectTrack(index, autoplay = true) {
    if (index < 0 || index >= this.playlist.length) return;
    this.currentIndex = index;
    const track = this.playlist[index];
    if (this.audio) {
      this.audio.src = track.url;
      this.audio.load();
      if (autoplay) {
        this.audio.play().catch(() => { /* autoplay blocked */ });
      }
    }
    this.emit();
  }

  removeTrack(id) {
    const idx = this.playlist.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const [removed] = this.playlist.splice(idx, 1);
    if (removed?.url) URL.revokeObjectURL(removed.url);

    if (!this.playlist.length) {
      this.currentIndex = -1;
      if (this.audio) {
        this.audio.pause();
        this.audio.removeAttribute('src');
        this.audio.load();
      }
    } else if (idx === this.currentIndex) {
      this.currentIndex = Math.min(idx, this.playlist.length - 1);
      this.selectTrack(this.currentIndex, false);
    } else if (idx < this.currentIndex) {
      this.currentIndex -= 1;
    }
    this.emit();
  }

  togglePlay() {
    if (!this.audio || !this.getCurrentTrack()) return;
    if (this.audio.paused) this.audio.play().catch(() => {});
    else this.audio.pause();
    this.emit();
  }

  seek(seconds) {
    if (!this.audio || !Number.isFinite(seconds)) return;
    this.audio.currentTime = Math.max(0, seconds);
    this.emit();
  }

  setVolume(v) {
    this.volume = Math.min(1, Math.max(0, Number(v) || 0));
    if (this.audio) this.audio.volume = this.volume;
    this.emit();
  }

  next() {
    if (!this.playlist.length) return;
    this.selectTrack((this.currentIndex + 1) % this.playlist.length, true);
  }

  prev() {
    if (!this.playlist.length) return;
    this.selectTrack((this.currentIndex - 1 + this.playlist.length) % this.playlist.length, true);
  }

  destroy() {
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute('src');
    }
    for (const track of this.playlist) {
      if (track.url) URL.revokeObjectURL(track.url);
    }
    this.playlist = [];
  }
}
