# Dream Desktop — MERN Migration Plan & Repository Audit

## 1. Repository Audit Summary

- **Original Stack**: Vanilla HTML5, CSS3 (23 modular stylesheets), ES6+ JavaScript (44 reachable modules), zero runtime dependencies.
- **Entry Points**: `index.html` → `src/main.js`, served by `scripts/serve.js` (defaulting to `127.0.0.1:5173`).
- **Existing Scripts**: `start`, `dev`, `test`, `test:unit`, `test:integration`, `test:e2e`, `check`.
- **Git Status**: The `.git` directory is **not present** in this imported AI Studio workspace, so existing Git history cannot be inspected here and no commits/pushes can be performed from this environment.
- **Database Availability**: `mongod` is not installed locally in this container. MongoDB integration is implemented via Mongoose with environment-based `MONGODB_URI` configuration, honest health reporting, and full offline/local-only desktop usability when MongoDB is unconfigured or unreachable.
- **Baseline Tests (Before Migration)**:
  - `npm run check`: Passed (49 JS files)
  - `npm test`: Passed (10/10 unit & integration tests)
  - `npm run test:e2e`: Passed (23 CSS files, 44 ES modules, path traversal blocked)

### Existing Feature Inventory

| Feature | Original Source Files | Current Behavior | Migration Approach | Verification |
| --- | --- | --- | --- | --- |
| Desktop Shell & Boot Splash | `index.html`, `src/main.js`, `src/styles/desktop.css` | Animated boot splash, layered wallpaper, ambient orbs, focus ambient overlay, toast region | React `DesktopShell` + `BootScreen` + `WallpaperLayer` keeping exact CSS classes | Visual & DOM smoke check |
| Desktop Icons Grid | `src/ui/desktopIcons.js`, `src/core/appRegistry.js` | Click/multi-select, marquee drag selection, drag-drop with grid snap, arrow-key navigation, reset layout | React `DesktopIcons` component with pointer drag & marquee state | Interaction check + layout persistence |
| Window Manager | `src/core/windowManager.js`, `src/styles/windows.css` | Multi-window stacking, single-instance focus/restore, drag, 8-direction resize, minimize/maximize/restore/close, viewport clamping | React `WindowManager` context + `WindowFrame` component | Open/resize/drag/maximize/minimize/close checks |
| Taskbar / Dock & Tray | `src/ui/taskbar.js`, `src/ui/systemClock.js`, `src/styles/taskbar.css` | Dock edge (bottom/top/left), pinned + running apps, context menu, tray icons, unread badge, live clock + mini calendar popover, show-desktop peek | React `Taskbar` + `ClockPopover` components | Interaction + dock edge switching |
| Start Menu | `src/ui/startMenu.js`, `src/styles/menus.css` | App search, category tabs, theme toggle, settings shortcut | React `StartMenu` component | Filter & launch checks |
| Global Search Overlay | `src/ui/searchOverlay.js`, `src/core/searchIndex.js` | `Ctrl+K` grouped search across apps, VFS files, notes, and events with keyboard navigation | React `SearchOverlay` component reusing `searchIndex.js` | Unit test + keyboard navigation |
| Notification Center & Toasts | `src/core/notifications.js`, `src/ui/notificationCenter.js` | Unread badge, dismiss, clear all, auto-dismissing live toasts | React context + `NotificationCenter` + `ToastRegion` | Trigger/dismiss checks |
| Quick Settings | `src/ui/quickSettings.js` | Theme, widgets visibility, animations, grid snap, accent swatches, quick app launchers | React `QuickSettings` component | Live toggle verification |
| Context Menus & Modals | `src/ui/contextMenu.js` | Keyboard-accessible dynamic context menu & promise-based `alert`/`confirm`/`prompt`/custom modal | React `ContextMenu` + `ModalHost` | Keyboard + focus restoration |
| Wallpaper Engine | `src/core/wallpaperEngine.js` | Presets, custom gradients, Canvas animations (particles, starfield, geometric), IndexedDB image backgrounds | Reuse `WallpaperEngine` controlled from React `WallpaperLayer` ref | Mode switch + reduced motion |
| File Explorer (Virtual FS) | `src/apps/fileExplorer.js`, `src/core/vfs.js` | Folder/file CRUD, breadcrumbs, rename, copy/cut/paste/move, cycle guard, sort, search, grid/list view, text editor (`Ctrl+S`), properties, Recycle Bin | React `FileExplorerApp` reusing `VirtualFileSystem` + API sync | Unit tests + CRUD verification |
| Notes | `src/apps/notes.js` | Create, edit, rename, delete, search, pin, timestamps, autosave | React `NotesApp` + API sync (`GET/POST/PUT/DELETE /api/v1/notes`) | CRUD + autosave + sync |
| Calculator | `src/apps/calculator.js`, `src/core/calculatorEngine.js` | Safe recursive-descent math parser, keyboard input, error handling | React `CalculatorApp` reusing `calculatorEngine.js` | Unit tests + keyboard check |
| Music Player | `src/apps/musicPlayer.js`, `src/core/audioBus.js` | Session-only local user-selected audio playback, seek, volume, mute, playlist | React `MusicPlayerApp` subscribing to `AudioBus` | State & controls check |
| Gallery | `src/apps/gallery.js`, `src/core/indexedDb.js` | Import images into IndexedDB, thumbnails, zoom viewer, arrow/zoom keys | React `GalleryApp` reusing `indexedDb.js` | Import/zoom/delete check |
| Terminal Simulator | `src/apps/terminal.js` | Explicitly simulated harmless commands (`help`, `about`, `apps`, `open`, `ls`, `date`, `time`, `echo`, `whoami`, `uname`, `theme`, `history`, `clear`) with history | React `TerminalApp` | Command execution & history |
| System Monitor | `src/apps/systemMonitor.js` | Explicitly simulated CPU, memory, battery telemetry + Canvas chart + pause | React `SystemMonitorApp` | Pause/resume & chart check |
| Calendar & Clock | `src/apps/calendar.js` | Monthly grid, live clock, persistent event CRUD | React `CalendarApp` + API sync (`/api/v1/events`) | CRUD + month navigation |
| Focus Mode | `src/apps/focusMode.js`, `src/core/focusTimer.js` | Pomodoro timer, configurable durations, ambient overlay, session history | React `FocusModeApp` subscribing to `FocusTimerService` + API sync | Timer & log check |
| Wallpaper Studio | `src/apps/wallpaperStudio.js` | Live preview, presets, custom gradient builder, animated modes, image upload, favorites | React `WallpaperStudioApp` | Preview/apply/favorites |
| Settings | `src/apps/settings.js`, `src/core/backup.js` | Appearance, Desktop & Dock, Widgets, Startup Apps, Shortcuts, JSON Export/Import, Reset, Clear Data, plus Account & Cloud Sync | React `SettingsApp` with Account/Sync tab preserving all original tabs | All controls + backup validation |
| 7 Desktop Widgets | `src/widgets/*.js`, `src/core/widgetManager.js` | Clock, Calendar, Checklist, Quick Notes, Focus Timer, Music Controls, Weather (Open-Meteo honest unconfigured state) | React `WidgetsLayer` + 7 widget components with header dragging | Drag/hide/sync checks |

### Existing `localStorage` Keys Preserved
- `dream_desktop_v1:prefs`
- `dream_desktop_v1:vfs`
- `dream_desktop_v1:notes`
- `dream_desktop_v1:calendar_events`
- `dream_desktop_v1:checklist`
- `dream_desktop_v1:quick_note`
- `dream_desktop_v1:focus`
- IndexedDB `DreamDesktopDB` (`blobs` object store) for uploaded wallpapers & gallery images.

---

## 2. Proposed MERN Architecture

```text
Dream_Display/
├── client/                     # Vite + React 18 SPA
│   ├── index.html              # Synced title/meta & root mount
│   ├── vite.config.js          # Dev proxy /api -> localhost:3000 & build -> client/dist
│   └── src/
│       ├── main.jsx            # React root + stylesheet imports
│       ├── App.jsx             # Providers & DesktopShell
│       ├── api/client.js       # Centralized fetch client (in-memory Bearer token)
│       ├── styles/             # All 23 original CSS stylesheets preserved verbatim
│       ├── core/               # Pure engines (state, storage, vfs, calc, search, backup, etc.)
│       ├── context/            # DesktopContext (prefs, windows, auth, sync, modals, notifs)
│       ├── components/         # Shell, taskbar, start menu, search, quick settings, clock, menus, modals, auth modal
│       ├── apps/               # 11 React app components
│       └── widgets/            # 7 React widget components
├── server/                     # Node.js + Express + Mongoose API
│   ├── index.js                # Entry point (serves /api/v1/* + Vite dev middleware / client/dist)
│   ├── app.js                  # Express app wiring, helmet, CORS, logging, error handling
│   ├── config/
│   │   ├── env.js              # Validated env config
│   │   └── db.js               # Mongoose connection manager with graceful offline state
│   ├── models/                 # User, Session, UserPreferences, VfsNode, Note, CalendarEvent, ChecklistState, QuickNote, FocusState
│   ├── middleware/             # requireAuth, requireDb, rateLimit, errorHandler, requestLogger
│   ├── routes/                 # health, auth, workspace, preferences, vfs, notes, events, checklist, quickNote, focus
│   ├── utils/                  # crypto password hashing (scrypt), validation (zod), defaults
│   └── tests/                  # API, validation, auth & security tests
├── docs/
│   └── MIGRATION_PLAN.md       # This document
├── tests/                      # Existing unit, integration & e2e tests (updated imports)
├── scripts/
│   └── check-syntax.js         # Syntax check across JS/MJS modules
├── .env.example                # Environment variable placeholders only
└── package.json                # Unified npm scripts for AI Studio & local MERN usage
```

---

## 3. API Specification (`/api/v1`)

| Method & Path | Auth | Purpose |
| --- | --- | --- |
| `GET /api/v1/health` | Public | Returns server status, uptime, and honest MongoDB connection status |
| `POST /api/v1/auth/register` | Public (rate-limited) | Creates user account with `scrypt`-hashed password & starts session |
| `POST /api/v1/auth/login` | Public (rate-limited) | Verifies credentials & returns in-memory Bearer token |
| `POST /api/v1/auth/logout` | Bearer | Revokes active session server-side |
| `GET /api/v1/auth/me` | Bearer | Returns sanitized user profile (never password hash) |
| `GET /api/v1/workspace` | Bearer | Loads user's full desktop state (prefs, vfs, notes, events, checklist, quickNote, focus) |
| `POST /api/v1/workspace/migrate-local` | Bearer | Safely imports existing `localStorage` data into the authenticated user's MongoDB workspace without overwriting silently |
| `GET / PUT /api/v1/preferences` | Bearer | Read or update user desktop preferences |
| `POST /api/v1/preferences/reset` | Bearer | Reset preferences to defaults |
| `GET / PUT /api/v1/vfs` | Bearer | Read or replace virtual filesystem tree |
| `GET / POST /api/v1/notes` | Bearer | List or create notes |
| `PUT / DELETE /api/v1/notes/:id` | Bearer | Update or delete owned note |
| `GET / POST /api/v1/events` | Bearer | List or create calendar events |
| `PUT / DELETE /api/v1/events/:id` | Bearer | Update or delete owned event |
| `GET / PUT /api/v1/checklist` | Bearer | Read or update checklist items |
| `GET / PUT /api/v1/quick-note` | Bearer | Read or update quick note text |
| `GET / PUT /api/v1/focus` | Bearer | Read or update focus mode settings & session log |

---

## 4. Database Models (Mongoose)

- `User`: `email` (unique lowercase index), `displayName`, `passwordHash`, `passwordSalt`, `createdAt`, `updatedAt`
- `Session`: `tokenHash` (unique index, SHA-256 of opaque token), `userId` (indexed ref), `expiresAt` (TTL index)
- `UserPreferences`: `userId` (unique index), `prefs` (validated object)
- `VfsNode`: `userId` (unique index), `nodes` (validated array containing root folder)
- `Note`: `userId` (indexed), `noteId` (unique per user), `title`, `content`, `pinned`, `createdAt`, `updatedAt`
- `CalendarEvent`: `userId` (indexed), `eventId` (unique per user), `title`, `date` (indexed), `time`, `description`
- `ChecklistState`: `userId` (unique index), `items` (array of `{ id, text, done }`)
- `QuickNote`: `userId` (unique index), `content`
- `FocusState`: `userId` (unique index), `focusMinutes`, `breakMinutes`, `longBreakMinutes`, `task`, `ambientEnabled`, `sessionsCompleted`, `history`

---

## 5. Security Considerations

- Passwords hashed with Node `crypto.scrypt` + 16-byte random salt, verified with `crypto.timingSafeEqual`.
- Opaque session tokens stored only as SHA-256 hashes in MongoDB `Session` collection and sent via `Authorization: Bearer <token>` held in React memory (never persisted in `localStorage`).
- Every protected query filters strictly by `userId: req.user.id` to enforce record ownership.
- Zod schemas validate all inputs, blocking NoSQL operator injection (`$gt`, `$ne`, etc.) and unexpected fields.
- Rate limiting on `/api/v1/auth/*` endpoints; `helmet` security headers with `frameguard: false` for iframe compatibility.
- Strict CORS origin allowlist (`CORS_ORIGIN`); never wildcard `*` with credentials.
- No secrets hardcoded; `.env.example` contains placeholders only.
- Existing IndexedDB images and local audio files remain client-side and are never transmitted unexpectedly.

---

## 6. Test & Verification Plan

- **Frontend build**: `npm run build` (Vite production bundle in `client/dist`)
- **Syntax checks**: `npm run check`
- **Unit & integration tests**: Existing 10 tests migrated to `client/src/core/*`
- **Server & API tests**: Express health, validation, auth middleware, rate-limit, offline DB 503 handling, and security headers tests using Node test runner
- **E2E smoke test**: Full HTTP server serving built `client/dist`, `/api/v1/health`, SPA fallback, and security header checks
- **MongoDB live DB tests**: Run only when `MONGODB_URI` is configured and reachable; otherwise explicitly marked as **not run**.

---

## 7. Deployment Plan & Rollback Procedure

- **Hosting**: Single Node.js service (`npm run build && npm start`) serving both `/api/v1/*` and `client/dist` on port `PORT` (default `3000`, host `0.0.0.0`), with MongoDB Atlas via `MONGODB_URI`.
- **Rollback**: Because the original files remain untouched until the React build and server tests pass, rollback is simply restoring the previous entry point / branch (`scripts/serve.js` + root `index.html`).
