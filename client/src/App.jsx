import React, { useEffect, useState } from 'react';
import { useDesktop } from './context/DesktopContext.jsx';
import { WallpaperLayer } from './components/WallpaperLayer.jsx';
import { DesktopIcons } from './components/DesktopIcons.jsx';
import { WindowFrame } from './components/WindowFrame.jsx';
import { Taskbar } from './components/Taskbar.jsx';
import { StartMenu } from './components/StartMenu.jsx';
import { SearchOverlay } from './components/SearchOverlay.jsx';
import { NotificationCenter } from './components/NotificationCenter.jsx';
import { QuickSettings } from './components/QuickSettings.jsx';
import { ClockPopover } from './components/ClockPopover.jsx';
import { ContextMenu } from './components/ContextMenu.jsx';
import { ModalHost } from './components/ModalHost.jsx';
import { ToastRegion } from './components/ToastRegion.jsx';
import { WidgetsLayer } from './widgets/WidgetsLayer.jsx';

import { FileExplorerApp } from './apps/FileExplorerApp.jsx';
import { NotesApp } from './apps/NotesApp.jsx';
import { CalculatorApp } from './apps/CalculatorApp.jsx';
import { MusicPlayerApp } from './apps/MusicPlayerApp.jsx';
import { GalleryApp } from './apps/GalleryApp.jsx';
import { TerminalApp } from './apps/TerminalApp.jsx';
import { SystemMonitorApp } from './apps/SystemMonitorApp.jsx';
import { CalendarApp } from './apps/CalendarApp.jsx';
import { FocusModeApp } from './apps/FocusModeApp.jsx';
import { WallpaperStudioApp } from './apps/WallpaperStudioApp.jsx';
import { SettingsApp } from './apps/SettingsApp.jsx';

function renderApp(win) {
  switch (win.appId) {
    case 'file-explorer':
      return <FileExplorerApp payload={win.payload} />;
    case 'notes':
      return <NotesApp payload={win.payload} />;
    case 'calculator':
      return <CalculatorApp />;
    case 'music-player':
      return <MusicPlayerApp />;
    case 'gallery':
      return <GalleryApp />;
    case 'terminal':
      return <TerminalApp />;
    case 'system-monitor':
      return <SystemMonitorApp />;
    case 'calendar':
      return <CalendarApp payload={win.payload} />;
    case 'focus-mode':
      return <FocusModeApp />;
    case 'wallpaper-studio':
      return <WallpaperStudioApp />;
    case 'settings':
      return <SettingsApp />;
    default:
      return (
        <div style={{ padding: '24px' }}>
          <p>Application &ldquo;{win.appId}&rdquo; could not be loaded.</p>
        </div>
      );
  }
}

function BootScreen() {
  const [hidden, setHidden] = useState(false);
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setHidden(true), 360);
    const removeTimer = setTimeout(() => setMounted(false), 780);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (!mounted) return null;

  return (
    <div
      id="boot-screen"
      className={`boot-screen${hidden ? ' is-hidden' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Loading Dream Desktop"
    >
      <div className="boot-logo" aria-hidden="true">
        <div className="boot-ring" />
        <div className="boot-core" />
      </div>
      <p className="boot-title">Dream Desktop</p>
      <p className="boot-subtitle">Initializing personal workspace&hellip;</p>
      <div className="boot-progress" aria-hidden="true">
        <div className="boot-progress-bar" />
      </div>
    </div>
  );
}

export function App() {
  const { windows, focusedWindowId, focusAmbientActive, closeAllPanels } = useDesktop();

  const handleDesktopPointerDown = (e) => {
    if (e.target.closest('.popover-panel, #taskbar, .context-menu, .search-overlay, .modal-backdrop')) {
      return;
    }
    closeAllPanels();
  };

  return (
    <>
      <a className="skip-link" href="#icons-layer">
        Skip to desktop icons
      </a>

      <BootScreen />

      <div
        id="desktop"
        className="desktop"
        role="application"
        aria-label="Dream Desktop environment"
        onPointerDown={handleDesktopPointerDown}
      >
        <WallpaperLayer />

        <div
          id="focus-ambient-layer"
          className={`focus-ambient-layer${focusAmbientActive ? ' is-active' : ''}`}
          aria-hidden="true"
        />

        <DesktopIcons />
        <WidgetsLayer />

        <div id="windows-layer" className="windows-layer">
          {windows.map((win) => (
            <WindowFrame key={win.id} win={win} isFocused={win.id === focusedWindowId}>
              {renderApp(win)}
            </WindowFrame>
          ))}
        </div>

        <Taskbar />
        <StartMenu />
        <SearchOverlay />
        <NotificationCenter />
        <QuickSettings />
        <ClockPopover />
        <ContextMenu />
        <ModalHost />
        <ToastRegion />
      </div>
    </>
  );
}

export default App;
