# Changelog

All notable changes to **Dream Desktop** are documented here.

## [1.0.0] — 2026-12-28

### Added
- **Desktop Environment**: Glassmorphism workspace, layered wallpaper/ambient lighting canvas, selectable/draggable icons with marquee selection, keyboard arrow navigation, grid snapping, right-click context menus, Start menu launcher, global search (`Ctrl+K`), notification center with toasts, quick settings panel, and taskbar/dock (bottom, top, left).
- **Window Manager**: Multi-window overlapping management with focus/z-index tracking, dragging, 8-direction resizing, minimize, maximize, restore, close, and viewport clamping.
- **Customization Engine**: Dark and light themes, 6 accent presets + custom hex accent, icon styles (`glass`, `neon`, `solid`, `minimal`), icon sizing, window styles, opacity control, animation intensity, reduced-motion toggle, and dock placement.
- **Wallpaper Studio**: Built-in gradient presets, animated particle/starfield/geometric Canvas scenes, custom gradient creator, IndexedDB image upload with scaling/positioning, live preview, and favorites.
- **Desktop Widgets (7)**: Digital Clock, Monthly Calendar, Daily Productivity Checklist, Quick Notes, Focus Timer, Music Controls, and Weather (optional Open-Meteo API with honest unconfigured/offline states).
- **Built-in Applications (11)**:
  - File Explorer (virtual browser-local filesystem, text editor, copy/cut/paste/move/rename/delete, properties, search, sort, grid/list views, Recycle Bin with restore)
  - Notes (autosave, pinning, search, rename, delete, timestamps)
  - Calculator (safe parser, keyboard input, error handling)
  - Music Player (user-selected local audio files, play/pause/seek/volume/playlist)
  - Gallery (IndexedDB image import, thumbnails, zoom viewer, keyboard nav)
  - Terminal Simulator (explicitly simulated harmless commands and history)
  - System Monitor (explicitly simulated CPU, memory, and battery telemetry + canvas chart)
  - Calendar & Clock (monthly view, live clock, persistent local event CRUD)
  - Focus Mode (Pomodoro timer, configurable durations, ambient overlay, session log)
  - Wallpaper Studio
  - Settings (appearance, desktop/dock, widgets, startup apps, shortcuts, backup, reset)
- **Persistence & Reliability**: Centralized `localStorage` wrapper with quota/error callbacks, `IndexedDB` blob store for media, strict JSON backup export/import validation, object URL revocation, and corrupt-data guards.
- **Accessibility & Responsive Design**: Semantic HTML, skip link, `:focus-visible` outlines, reduced-motion support, forced-colors support, and tablet/mobile layouts.
- **Verification**: Syntax checker (`scripts/check-syntax.js`), 10 unit/integration tests, and HTTP/ES-module/path-traversal E2E smoke test.
