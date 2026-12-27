# Dream Desktop

A futuristic, customizable personal web-based desktop environment built with **vanilla HTML5, CSS3, and ES6+ JavaScript** — zero runtime dependencies, zero build step required.

---

## Screenshots

> Add your screenshots to `docs/screenshots/` after running the app locally.

- `docs/screenshots/desktop-dark.png` — Dark glassmorphism desktop with floating widgets & dock *(placeholder)*
- `docs/screenshots/wallpaper-studio.png` — Wallpaper Studio with live preview & custom gradients *(placeholder)*
- `docs/screenshots/apps-multitask.png` — Multiple overlapping application windows *(placeholder)*

---

## Features & Checklist

### Desktop Environment
- [x] Desktop icons with click/multi-select, marquee drag selection, double-click launch, and arrow-key navigation
- [x] Drag-and-drop icon positioning with optional grid snapping & layout reset
- [x] Right-click context menus (blank desktop, icons, taskbar app buttons)
- [x] Floating glass taskbar/dock (bottom, top, or left edge) with running/active indicators
- [x] Start Menu application launcher with search and category filtering
- [x] Multi-window manager with focus/z-index stacking, dragging, 8-direction resizing, minimize, maximize, restore, close, and viewport clamping
- [x] Live system clock & date with mini calendar popover
- [x] Notification center with dismiss controls, unread badge, empty states, and toasts
- [x] Quick Settings panel (theme, widgets, animations, grid snap, accents)
- [x] Global search overlay (`Ctrl+K`) across apps, virtual files, notes, and calendar events

### Built-in Applications (11)
- [x] **File Explorer** — Virtual browser-local filesystem with folder creation, navigation, breadcrumbs, rename, text editor (`Ctrl+S`), copy/cut/paste/move, grid/list views, search, sort, properties, and Recycle Bin with restore
- [x] **Notes** — Create, edit, rename, delete, search, pin notes, timestamps, and autosave
- [x] **Calculator** — Safe custom recursive-descent parser (no `eval`), keyboard input, and error handling
- [x] **Music Player** — Local user-selected audio files only (play, pause, seek, volume, mute, playlist management; no copyrighted audio bundled)
- [x] **Gallery** — Import images into IndexedDB, browse thumbnails, zoom viewer, and keyboard navigation (`←`/`→`/`+`/`-`)
- [x] **Terminal** — Explicitly **simulated** harmless commands (`help`, `about`, `apps`, `open`, `ls`, `date`, `time`, `echo`, `whoami`, `uname`, `theme`, `history`, `clear`) with history
- [x] **System Monitor** — Explicitly **simulated** CPU, memory, and battery telemetry with live canvas chart
- [x] **Calendar & Clock** — Monthly calendar, live clock, and persistent local event CRUD
- [x] **Focus Mode** — Pomodoro timer, configurable focus/break durations, task input, optional ambient overlay, and persistent session log
- [x] **Wallpaper Studio** — Gradient presets, particle/starfield/geometric Canvas animations, custom gradient creator, image upload (IndexedDB), scaling/positioning, live preview, and favorites
- [x] **Settings** — Dark/light themes, accent presets + custom color picker, window styles, opacity, icon style/size, dock position, widgets, startup apps, shortcuts reference, JSON export/import, and reset with confirmation

### Desktop Widgets (7)
- [x] Digital Clock
- [x] Monthly Calendar
- [x] Daily Productivity Checklist
- [x] Quick Notes (autosaved)
- [x] Focus Timer (synced with Focus Mode)
- [x] Music Controls (synced with Music Player)
- [x] Weather (optional legitimate Open-Meteo API; honest unconfigured/offline state, never fabricates weather)

---

## Quick Start on Windows 11

**Prerequisites:** [Node.js](https://nodejs.org/) v18+ (only used for the lightweight local static server and test runner).

Open VS Code or Windows Terminal inside the project folder and run:

```powershell
npm start
```

Then open **http://127.0.0.1:5173** in Chrome, Edge, or Firefox.

You can also run all automated checks and tests:

```powershell
npm run check      # JS syntax verification across all source/scripts/tests
npm test           # Unit & integration tests (Node built-in test runner)
npm run test:e2e   # HTTP server, ES module graph, CSS & path-traversal smoke test
```

> Tip: You can customize the port with `$env:PORT = 3000; npm start`.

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

## Local Data Storage

All data stays **locally in your browser** — nothing is transmitted to external servers by default.

- **`localStorage` (`dream_desktop_v1:*`)**:
  - `prefs` — Theme, accent, dock position, icon layout, wallpaper selection, widget positions/visibility, startup apps, weather coordinates
  - `vfs` — Virtual folder/file hierarchy and Recycle Bin items
  - `notes` — Notes list and content
  - `calendar_events` — Local calendar events
  - `checklist` — Daily productivity checklist items
  - `quick_note` — Quick Notes widget text
  - `focus` — Focus Mode durations, completed counter, and session history
- **`IndexedDB` (`DreamDesktopDB`)**:
  - `blobs` store — Uploaded custom wallpaper images and Gallery imported images (up to browser quota)
- **Session-only Object URLs**:
  - Local audio files selected in Music Player stay in memory for the current session only and are revoked when removed or on page unload.

You can export or import all `localStorage` data as a schema-validated JSON file via **Settings → Data & Backup**.

---

## Optional Weather API Configuration

The Weather widget does **not** fabricate live weather data. By default it shows **API Not Configured**.

To enable live weather:
1. Open **Settings → Widgets** and toggle **Weather** on.
2. On the desktop Weather widget, click **Configure Location**.
3. Enter a city label, latitude, longitude, and temperature unit (`°C` / `°F`), then click **Save & Fetch**.
4. Data is fetched directly from the public [Open-Meteo API](https://open-meteo.com/) (no API key required). If you are offline or blocked, an honest unavailable notice is shown.

---

## Project Structure

```text
Dream_Display/
├── index.html
├── package.json
├── CONTRIBUTING.md
├── README.md
├── scripts/
│   ├── serve.js              # Lightweight Node static server with path-traversal guard
│   └── check-syntax.js       # Node --check verification across all JS modules
├── src/
│   ├── main.js               # Entry point & desktop orchestrator
│   ├── apps/                 # 11 built-in desktop applications
│   ├── core/                 # State, storage, IndexedDB, VFS, WM, audio, focus, search, backup
│   ├── styles/               # Modular CSS (tokens, themes, glassmorphism, apps, a11y, responsive)
│   ├── ui/                   # Icons, icons grid, taskbar, Start menu, popovers, search, menus
│   └── widgets/              # 7 interactive desktop widgets
└── tests/
    ├── unit/core.test.js
    ├── integration/workflows.test.js
    └── e2e/smoke.js
```

---

## Limitations & Honesty Notes

- **Virtual filesystem only:** File Explorer does not read or modify your Windows files.
- **Simulated Terminal:** Commands run harmlessly in JavaScript; no real shell access exists.
- **Simulated System Monitor:** Browsers restrict hardware metrics, so CPU/RAM/battery readouts are procedurally simulated and clearly labeled.
- **Session audio files:** Browsers cannot silently persist arbitrary disk paths for audio files; re-select local tracks after refreshing.
- **Wallpaper images in JSON export:** JSON backup exports preferences, files, notes, events, checklist, and focus history, but excludes binary IndexedDB images to keep exports small and fast.

## Troubleshooting

- **Blank page when opening `index.html` directly (`file://`):** ES modules require HTTP. Always launch using `npm start` and open `http://127.0.0.1:5173`.
- **Storage quota warning:** Delete unused images in Gallery or export and reset data from **Settings → Data & Backup**.
- **Animations feel distracting:** Enable **Reduced Motion** in Quick Settings or **Settings → Appearance** (system `prefers-reduced-motion` is also honored).
- **Reset broken layout:** Right-click the desktop and choose **Reset Icon Layout**, or press `Alt+D` to restore windows.

---

## License

MIT — see repository details.
