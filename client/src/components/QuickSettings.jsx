import React from 'react';
import { ACCENT_OPTIONS } from '../core/constants.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from './Icon.jsx';

export function QuickSettings() {
  const { prefs, updatePrefs, openPanel, setOpenPanel, openApp } = useDesktop();
  if (openPanel !== 'qs') return null;

  const isDark = prefs.theme !== 'light';
  const animationsOn = prefs.animations !== false && !prefs.reducedMotion;
  const widgetsOn = prefs.showWidgets !== false;
  const gridSnap = prefs.gridSnap !== false;

  return (
    <aside id="quick-settings" className="popover-panel quick-settings" role="region" aria-label="Quick settings">
      <div className="panel-header">
        <h3>Quick Settings</h3>
        <button type="button" className="dd-btn dd-btn-icon" aria-label="Close quick settings" onClick={() => setOpenPanel(null)}>
          <Icon name="x" size={15} />
        </button>
      </div>
      <div className="panel-body">
        <div className="qs-grid">
          <button type="button" className={`qs-tile${isDark ? ' is-active' : ''}`} onClick={() => updatePrefs({ theme: isDark ? 'light' : 'dark' })}>
            <Icon name={isDark ? 'moon' : 'sun'} size={18} />
            <span className="qs-tile-label">{isDark ? 'Dark Mode' : 'Light Mode'}</span>
            <span className="qs-tile-sub">Click to switch</span>
          </button>
          <button type="button" className={`qs-tile${widgetsOn ? ' is-active' : ''}`} onClick={() => updatePrefs({ showWidgets: !widgetsOn })}>
            <Icon name="layout" size={18} />
            <span className="qs-tile-label">Widgets</span>
            <span className="qs-tile-sub">{widgetsOn ? 'Visible' : 'Hidden'}</span>
          </button>
          <button type="button" className={`qs-tile${animationsOn ? ' is-active' : ''}`} onClick={() => updatePrefs({ animations: !animationsOn, reducedMotion: animationsOn })}>
            <Icon name="sparkles" size={18} />
            <span className="qs-tile-label">Animations</span>
            <span className="qs-tile-sub">{animationsOn ? 'Enabled' : 'Reduced'}</span>
          </button>
          <button type="button" className={`qs-tile${gridSnap ? ' is-active' : ''}`} onClick={() => updatePrefs({ gridSnap: !gridSnap })}>
            <Icon name="grid" size={18} />
            <span className="qs-tile-label">Grid Snap</span>
            <span className="qs-tile-sub">{gridSnap ? 'On' : 'Freeform'}</span>
          </button>
        </div>

        <div className="dd-card" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span className="label-caps">Accent Color</span>
          <div className="qs-accents">
            {ACCENT_OPTIONS.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`accent-swatch${prefs.accent === a.id && !prefs.customAccent ? ' is-active' : ''}`}
                style={{ background: `linear-gradient(135deg,${a.color},${a.color2})` }}
                title={a.label}
                aria-label={`${a.label} accent`}
                onClick={() => updatePrefs({ accent: a.id, customAccent: null })}
              />
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="button" className="dd-btn" style={{ flex: 1 }} onClick={() => { setOpenPanel(null); openApp('wallpaper-studio'); }}>
            <Icon name="palette" size={15} />
            <span>Wallpapers</span>
          </button>
          <button type="button" className="dd-btn" style={{ flex: 1 }} onClick={() => { setOpenPanel(null); openApp('settings'); }}>
            <Icon name="settings" size={15} />
            <span>All Settings</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
