# Dream Desktop (MERN Edition)

A futuristic, customizable personal web-based desktop environment upgraded to the **MERN stack** (**MongoDB, Express.js, React 19, Node.js**) while preserving the original visual identity, 23 stylesheets, 11 built-in apps, 7 widgets, animations, keyboard shortcuts, and full offline/local-only browser usability.

---

## Architecture Overview

```text
Dream_Display/
├── client/                     # React 19 + Vite 8 frontend
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx            # Entry point (loads all 23 original stylesheets in exact order)
│       ├── App.jsx             # Desktop shell, BootScreen, WindowFrame layer, popovers
│       ├── api/client.js       # Fetch client for /api/v1 (in-memory Bearer token only)
│       ├── context/            # DesktopContext (state, WM, VFS, sync, auth, modals, toasts)
│       ├── components/         # Shell UI (Taskbar, StartMenu, SearchOverlay, Dock, etc.)
│       ├── apps/               # 11 React desktop applications
│       ├── widgets/            # 7 interactive draggable widgets
│       ├── core/               # Shared domain logic (VFS, calculator parser, search, backup)
│       ├── ui/icons.js         # Static SVG icon definitions
│       └── styles/             # All 23 preserved CSS stylesheets
├── server/                     # Express 5 + Mongoose 9 backend
│   ├── index.js                # Entry point (API + static serving / Vite dev middleware)
│   ├── app.js                  # Express app factory (Helmet, CORS, rate limit, /api/v1)
│   ├── config/                 # Validated env config & MongoDB connection manager
│   ├── models/index.js         # Mongoose schemas & indexes
│   ├── middleware/index.js     # requireDb, requireAuth, rate limiters, logger, errorHandler
│   ├── routes/                 # health, auth, workspace, preferences, vfs, notes, events, etc.
│   ├── utils/                  # scrypt crypto, Zod 4 validation, default workspace seeds
│   └── tests/api.test.js       # Backend API, crypto, and validation tests
├── docs/
│   └── MIGRATION_PLAN.md       # Repository audit, architecture, API, security & rollback plan
├── scripts/
│   └── check-syntax.js         # Node --check verification across JS modules
├── tests/
│   ├── unit/core.test.js
│   ├── integration/workflows.test.js
│   └── e2e/smoke.js
├── .env.example                # Environment variable placeholders (no secrets)
└── package.json
```

> Note: Original vanilla files (`index.html`, `src/`, `scripts/serve.js`) may remain in the repository root as a reference/rollback point until you choose to remove them; see `docs/MIGRATION_PLAN.md`.

---

## Preserved Features

### Desktop Environment
- Desktop icons with click/multi-select, marquee drag selection, double-click launch, arrow-key navigation, drag-and-drop positioning, optional grid snap, and layout reset
- Right-click context menus (desktop, icons, taskbar app buttons)
- Floating glass taskbar/dock (bottom, top, or left edge) with running/active indicators
- Start Menu launcher with search and category filtering
- Multi-window manager with focus/z-index stacking, dragging, 8-direction resizing, minimize, maximize, restore, close, and viewport clamping
- Live system clock & date with mini calendar popover
- Notification center with dismiss controls, unread badge, empty states, and toasts
- Quick Settings panel (theme, widgets, animations, grid snap, accents)
- Global search overlay (`Ctrl+K`) across apps, virtual files, notes, and calendar events

### Built-in Applications (11)
- **File Explorer** — Virtual filesystem with folders, navigation, breadcrumbs, rename, text editor (`Ctrl+S`), copy/cut/paste/move, grid/list views, search, sort, properties, and Recycle Bin with restore
- **Notes** — Create, edit, rename, delete, search, pin notes, timestamps, and autosave
- **Calculator** — Safe recursive-descent math parser (no `eval`), keyboard input, and error handling
- **Music Player** — Local user-selected audio files only (play, pause, seek, volume, mute, playlist; session-only Object URLs)
- **Gallery** — Import images into IndexedDB, browse thumbnails, zoom viewer, keyboard navigation
- **Terminal** — Explicitly **simulated** harmless commands (`help`, `about`, `apps`, `open`, `ls`, `date`, `time`, `echo`, `whoami`, `uname`, `theme`, `history`, `clear`, `status`)
- **System Monitor** — Explicitly **simulated** CPU, memory, and battery telemetry with live canvas chart
- **Calendar & Clock** — Monthly calendar, live clock, and persistent event CRUD
- **Focus Mode** — Pomodoro timer, configurable durations, task input, ambient overlay, and session log
- **Wallpaper Studio** — Gradient presets, particle/starfield/geometric Canvas animations, custom gradient creator, image upload (IndexedDB), scaling/positioning, preview, and favorites
- **Settings** — Dark/light themes, accent presets + custom color picker, window styles, opacity, icon style/size, dock position, widgets, startup apps, shortcuts reference, JSON export/import, reset with confirmation, **plus Account & Sync** for optional MongoDB cloud sync

### Desktop Widgets (7)
- Digital Clock, Monthly Calendar, Daily Productivity Checklist, Quick Notes, Focus Timer (synced), Music Controls (synced), and Weather (optional legitimate Open-Meteo API with honest unconfigured/offline states)

---

## New MERN Features

- **Versioned Express 5 API (`/api/v1`)** with Helmet security headers, explicit CORS allowlist, rate limiting, safe structured request logging, centralized error handling, and Zod 4 request validation.
- **MongoDB / Mongoose 9 Models**: `User`, `Session` (TTL-indexed), `UserPreferences`, `VfsStore`, `Note`, `CalendarEvent`, `ChecklistState`, `QuickNote`, `FocusState`.
- **Secure Authentication**: Passwords hashed with Node `crypto.scrypt` + random 16-byte salt and `timingSafeEqual` verification; opaque session tokens stored as SHA-256 hashes server-side and held strictly in JavaScript memory on the client (never written to `localStorage`).
- **Honest Offline Fallback**: When `MONGODB_URI` is unconfigured or unreachable, `/api/v1/health` reports `database.connected: false`, DB-backed routes return HTTP `503`, and the desktop continues working seamlessly using browser `localStorage` and `IndexedDB`.
- **Account & Sync UI** inside **Settings → Account & Sync** with live database connection status, register/login/logout, and one-click local-to-cloud data migration.

---

## Prerequisites & Local Setup

- **Node.js** v18+ (tested on Node v22)
- **MongoDB** (optional for local-only mode; required for account auth & cloud sync) — either a local `mongod` instance or a MongoDB Atlas cluster

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy the environment template and fill in your values (never commit `.env`):
   ```bash
   cp .env.example .env
   ```
3. Build the React frontend:
   ```bash
   npm run build
   ```
4. Start the server (serves both `/api/v1` and the built React client on port `3000`):
   ```bash
   npm start
   ```
   Then open `http://127.0.0.1:3000`.

### Environment Variables (`.env.example`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development` or `production` |
| `PORT` | `3000` | HTTP server port |
| `HOST` | `0.0.0.0` | Bind interface |
| `MONGODB_URI` | *(empty)* | MongoDB connection string (leave empty for local-only mode) |
| `CORS_ORIGIN` | *(empty)* | Comma-separated allowed cross-origin URLs |
| `SESSION_TTL_HOURS` | `168` | Session expiration lifetime in hours (7 days) |
| `VITE_API_BASE_URL` | `/api/v1` | Optional override for frontend API base path |

---

## API Endpoints (`/api/v1`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Public | Server & honest MongoDB connection status |
| `POST` | `/api/v1/auth/register` | Public | Create user account + default workspace + session |
| `POST` | `/api/v1/auth/login` | Public | Sign in and receive opaque Bearer token |
| `POST` | `/api/v1/auth/logout` | Bearer | Revoke active session |
| `GET` | `/api/v1/auth/me` | Bearer | Fetch current signed-in user profile |
| `GET` | `/api/v1/workspace` | Bearer | Load full synced workspace snapshot |
| `POST` | `/api/v1/workspace/migrate-local` | Bearer | Upload browser `localStorage` data to MongoDB |
| `GET/PUT` | `/api/v1/preferences` | Bearer | Read/update desktop preferences |
| `GET/PUT` | `/api/v1/vfs` | Bearer | Read/replace virtual filesystem nodes |
| `GET/POST/PUT/DELETE` | `/api/v1/notes` (`/:id`) | Bearer | Notes CRUD |
| `GET/POST/PUT/DELETE` | `/api/v1/events` (`/:id`) | Bearer | Calendar events CRUD |
| `GET/PUT` | `/api/v1/checklist` | Bearer | Daily checklist state |
| `GET/PUT` | `/api/v1/quick-note` | Bearer | Quick Notes widget content |
| `GET/PUT` | `/api/v1/focus` | Bearer | Focus Mode config & session history |

*All DB-backed routes return HTTP `503` with a clear JSON message when MongoDB is unconfigured or disconnected.*

---

## Scripts & Tests

```bash
npm run build            # Build React client with Vite -> client/dist
npm run check            # Syntax check server, client core/api/ui JS, scripts, and tests
npm run lint             # Alias for check
npm test                 # Unit, integration, and backend API tests
npm run test:unit        # Core unit tests only
npm run test:integration # App/widget/CSS integration tests only
npm run test:api         # Express API, crypto, and Zod validation tests only
npm run test:e2e         # Built asset, /api/v1/health, SPA fallback & traversal smoke test
```

---

## Keyboard Shortcuts

| Action | Shortcut |
| --- | --- |
| Open global search | `Ctrl + K` |
| Toggle Start Menu / launcher | `Alt + Space` or `Ctrl + Esc` |
| Minimize / restore all windows | `Alt + D` |
| Close focused window | `Alt + W` |
| Cycle open windows | `Alt + Tab` |
| Navigate desktop icons | `Arrow Keys` + `Enter` |
| Close active popover / menu / modal | `Escape` |
| Save virtual text file in editor | `Ctrl + S` |

---

## Storage Modes

- **Local mode (default, no DB required):** `localStorage` (`dream_desktop_v1:*`) for preferences, VFS, notes, events, checklist, quick notes, and focus data; `IndexedDB` (`DreamDesktopDB`) for uploaded wallpaper and gallery images; in-memory Object URLs for Music Player audio.
- **Cloud sync mode (when MongoDB is connected and signed in):** Changes sync to MongoDB per user account while keeping a local browser cache. Binary images remain in IndexedDB, and audio files remain session-only.

---

## Deployment Notes

1. Set `NODE_ENV=production`, `PORT` (provided by host), `MONGODB_URI`, and `CORS_ORIGIN` (if serving client separately) in your hosting provider's environment settings.
2. Build command: `npm run build`
3. Start command: `npm start`
4. Verify `/api/v1/health` returns `database.connected: true` after configuring `MONGODB_URI`.

---

## Limitations & Honesty Notes

- **Virtual filesystem only:** File Explorer operates on an isolated virtual tree, not your local disk.
- **Simulated Terminal & System Monitor:** Both run harmlessly in browser JavaScript and are clearly labeled.
- **Session audio files:** Browsers cannot silently persist arbitrary disk paths; re-select tracks after refreshing.
- **No bundled secrets or fabricated weather/DB states:** Weather requires user-configured coordinates via Open-Meteo; MongoDB status is reported accurately from Mongoose connection state.

## License

MIT — see repository details.
