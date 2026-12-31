import React, { useState, useEffect } from 'react';
import { APP_REGISTRY, getApp } from '../core/appRegistry.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from './Icon.jsx';

export function Taskbar() {
  const {
    prefs,
    windows,
    focusedWindowId,
    openPanel,
    setOpenPanel,
    unreadCount,
    openApp,
    handleTaskbarAppClick,
    minimizeWindow,
    restoreWindow,
    closeWindow,
    minimizeAll,
    openContextMenu
  } = useDesktop();

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const pinned = prefs.pinnedApps || APP_REGISTRY.filter((a) => a.pinned).map((a) => a.id);
  const runningIds = [...new Set(windows.map((w) => w.appId))];
  const orderedIds = [...new Set([...pinned, ...runningIds])];

  const togglePanel = (panel) => {
    setOpenPanel((curr) => (curr === panel ? null : panel));
  };

  return (
    <footer id="taskbar" className="taskbar" role="toolbar" aria-label="Desktop dock and system tray">
      <div className="taskbar-left">
        <button
          id="start-btn"
          className={`taskbar-btn start-btn${openPanel === 'start' ? ' is-active' : ''}`}
          type="button"
          aria-haspopup="true"
          aria-expanded={openPanel === 'start'}
          aria-controls="start-menu"
          title="Start Menu (Alt+Space / Ctrl+Esc)"
          onClick={(e) => { e.stopPropagation(); togglePanel('start'); }}
        >
          <span className="start-glyph" aria-hidden="true" />
          <span className="sr-only">Open application launcher</span>
        </button>
        <button
          id="search-btn"
          className={`taskbar-btn${openPanel === 'search' ? ' is-active' : ''}`}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={openPanel === 'search'}
          aria-controls="search-overlay"
          title="Search (Ctrl+K)"
          onClick={(e) => { e.stopPropagation(); togglePanel('search'); }}
        >
          <Icon name="search" size={18} />
          <span className="sr-only">Search apps, files, notes, and events</span>
        </button>
      </div>

      <nav id="taskbar-apps" className="taskbar-apps" aria-label="Pinned and running applications">
        {orderedIds.map((appId) => {
          const app = getApp(appId);
          if (!app) return null;
          const appWindows = windows.filter((w) => w.appId === appId);
          const isRunning = appWindows.length > 0;
          const isFocused = appWindows.some((w) => w.id === focusedWindowId && !w.minimized);
          return (
            <button
              key={appId}
              type="button"
              className={`taskbar-btn taskbar-app-btn${isRunning ? ' is-running' : ''}${isFocused ? ' is-focused is-active' : ''}`}
              data-app-id={appId}
              style={{ '--icon-tint': app.tint }}
              title={app.title}
              aria-label={`${app.title}${isRunning ? (isFocused ? ' (active)' : ' (running)') : ''}`}
              onClick={() => handleTaskbarAppClick(appId)}
              onContextMenu={(e) => {
                e.preventDefault();
                const items = [{ label: `Open ${app.title}`, icon: app.icon, action: () => openApp(app.id) }];
                if (isRunning) {
                  const win = appWindows[0];
                  items.push({ type: 'separator' });
                  items.push({
                    label: win?.minimized ? 'Restore' : 'Minimize',
                    icon: 'minus',
                    action: () => (win?.minimized ? restoreWindow(win.id) : minimizeWindow(win.id))
                  });
                  items.push({ label: 'Close', icon: 'x', danger: true, action: () => closeWindow(win.id) });
                }
                openContextMenu(e.clientX, e.clientY, items);
              }}
            >
              <Icon name={app.icon} size={20} />
            </button>
          );
        })}
      </nav>

      <div className="taskbar-right">
        <button
          id="quick-settings-btn"
          className={`taskbar-btn tray-btn${openPanel === 'qs' ? ' is-active' : ''}`}
          type="button"
          aria-haspopup="true"
          aria-expanded={openPanel === 'qs'}
          aria-controls="quick-settings"
          title="Quick Settings"
          onClick={(e) => { e.stopPropagation(); togglePanel('qs'); }}
        >
          <Icon name="sliders" size={18} />
          <span className="sr-only">Open quick settings</span>
        </button>
        <button
          id="notif-btn"
          className={`taskbar-btn tray-btn${openPanel === 'notif' ? ' is-active' : ''}`}
          type="button"
          aria-haspopup="true"
          aria-expanded={openPanel === 'notif'}
          aria-controls="notification-center"
          title="Notification Center"
          onClick={(e) => { e.stopPropagation(); togglePanel('notif'); }}
        >
          <Icon name="bell" size={18} />
          {unreadCount > 0 && <span id="notif-badge" className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
          <span className="sr-only">Open notifications</span>
        </button>
        <button
          id="clock-btn"
          className={`taskbar-clock${openPanel === 'clock' ? ' is-active' : ''}`}
          type="button"
          aria-haspopup="true"
          aria-expanded={openPanel === 'clock'}
          aria-controls="clock-popover"
          title="Calendar & Clock"
          onClick={(e) => { e.stopPropagation(); togglePanel('clock'); }}
        >
          <span id="clock-time" className="clock-time">
            {now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
          </span>
          <span id="clock-date" className="clock-date">
            {now.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </span>
        </button>
        <button
          id="show-desktop-btn"
          className="taskbar-peek"
          type="button"
          title="Minimize all windows (Alt+D)"
          aria-label="Minimize all windows"
          onClick={minimizeAll}
        />
      </div>
    </footer>
  );
}
