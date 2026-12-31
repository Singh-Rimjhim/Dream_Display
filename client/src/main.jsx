import React from 'react';
import { createRoot } from 'react-dom/client';

// Preserve exact original stylesheet load order from Dream Desktop index.html
import './styles/tokens.css';
import './styles/base.css';
import './styles/typography.css';
import './styles/themes.css';
import './styles/desktop.css';
import './styles/menus.css';
import './styles/taskbar.css';
import './styles/windows.css';
import './styles/widgets.css';
import './styles/apps-wallpaper.css';
import './styles/apps-explorer.css';
import './styles/apps-notes.css';
import './styles/apps-calc.css';
import './styles/apps-music.css';
import './styles/apps-gallery.css';
import './styles/apps-terminal.css';
import './styles/apps-monitor.css';
import './styles/apps-calendar.css';
import './styles/apps-focus.css';
import './styles/apps-settings.css';
import './styles/animations.css';
import './styles/a11y.css';
import './styles/responsive.css';

import { DesktopProvider } from './context/DesktopContext.jsx';
import { App } from './App.jsx';

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <DesktopProvider>
        <App />
      </DesktopProvider>
    </React.StrictMode>
  );
}
