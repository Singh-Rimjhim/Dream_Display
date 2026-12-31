import React, { useState, useRef } from 'react';
import { APP_REGISTRY } from '../core/appRegistry.js';
import { WIDGET_CATALOG } from '../widgets/WidgetsLayer.jsx';
import { ACCENT_OPTIONS, KEYBOARD_SHORTCUTS } from '../core/constants.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from '../components/Icon.jsx';

const TABS = [
  { id: 'appearance', label: 'Appearance', icon: 'palette' },
  { id: 'desktop', label: 'Desktop & Dock', icon: 'layout' },
  { id: 'widgets', label: 'Widgets', icon: 'grid' },
  { id: 'startup', label: 'Startup Apps', icon: 'play' },
  { id: 'shortcuts', label: 'Shortcuts', icon: 'keyboard' },
  { id: 'account', label: 'Account & Sync', icon: 'sparkles' },
  { id: 'data', label: 'Data & Backup', icon: 'save' }
];

export function SettingsApp() {
  const {
    prefs,
    updatePrefs,
    resetPrefs,
    resetIconLayout,
    openApp,
    modal,
    notify,
    exportBackup,
    importBackup,
    clearAllLocalData,
    user,
    dbStatus,
    syncState,
    refreshHealth,
    login,
    register,
    logout,
    migrateLocalToCloud
  } = useDesktop();

  const [activeTab, setActiveTab] = useState('appearance');
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ email: '', displayName: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const importRef = useRef(null);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    const res = authMode === 'login'
      ? await login({ email: authForm.email, password: authForm.password })
      : await register(authForm);
    setAuthBusy(false);
    if (!res.ok) setAuthError(res.error || 'Authentication failed');
    else setAuthForm({ email: '', displayName: '', password: '' });
  };

  return (
    <div className="set-layout">
      <nav className="set-nav" aria-label="Settings sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`set-nav-btn${t.id === activeTab ? ' is-active' : ''}`}
            onClick={() => setActiveTab(t.id)}
          >
            <Icon name={t.icon} size={16} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      <section className="set-main">
        {activeTab === 'appearance' && (
          <>
            <h2>Appearance</h2>
            <div className="set-row">
              <div className="set-row-info"><span className="set-row-title">Theme</span><span className="set-row-desc">Switch between dark glassmorphism and light frosted UI.</span></div>
              <select className="dd-select" style={{ width: '130px' }} value={prefs.theme || 'dark'} aria-label="Desktop theme" onChange={(e) => updatePrefs({ theme: e.target.value })}>
                <option value="dark">Dark</option>
                <option value="light">Light</option>
              </select>
            </div>

            <div className="set-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
              <div className="set-row-info"><span className="set-row-title">Accent Color</span><span className="set-row-desc">Choose a preset or pick a custom brand accent.</span></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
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
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Custom:
                  <input
                    type="color"
                    value={prefs.customAccent || '#8b5cf6'}
                    style={{ width: '32px', height: '26px', border: '1px solid var(--border-subtle)', borderRadius: '6px', background: 'transparent', cursor: 'pointer' }}
                    onChange={(e) => updatePrefs({ customAccent: e.target.value })}
                  />
                </label>
              </div>
            </div>

            <div className="set-row">
              <div className="set-row-info"><span className="set-row-title">Window Style</span><span className="set-row-desc">Adjust glass blur and border softness across windows.</span></div>
              <select className="dd-select" style={{ width: '150px' }} value={prefs.windowStyle || 'glass'} aria-label="Window style" onChange={(e) => updatePrefs({ windowStyle: e.target.value })}>
                <option value="glass">Frosted Glass</option>
                <option value="ultra-glass">Ultra Glass</option>
                <option value="crisp">Crisp Corners</option>
                <option value="solid">Solid Surface</option>
              </select>
            </div>

            <div className="set-row">
              <div className="set-row-info"><span className="set-row-title">Wallpaper</span><span className="set-row-desc">Customize gradients, particles, starfield, or uploaded images.</span></div>
              <button type="button" className="dd-btn dd-btn-sm dd-btn-primary" onClick={() => openApp('wallpaper-studio')}>
                <Icon name="palette" size={14} /><span>Wallpaper Studio</span>
              </button>
            </div>

            <div className="set-row">
              <div className="set-row-info"><span className="set-row-title">Glass Opacity ({Math.round((prefs.glassOpacity ?? 0.74) * 100)}%)</span><span className="set-row-desc">Tune window surface opacity for readability.</span></div>
              <input type="range" min={0.45} max={0.96} step={0.02} value={prefs.glassOpacity ?? 0.74} style={{ width: '150px' }} aria-label="Window opacity" onChange={(e) => updatePrefs({ glassOpacity: Number(e.target.value) })} />
            </div>

            <div className="set-row">
              <div className="set-row-info"><span className="set-row-title">Reduced Motion</span><span className="set-row-desc">Disable wallpaper loops and minimize UI transitions.</span></div>
              <label className="dd-switch">
                <input type="checkbox" checked={Boolean(prefs.reducedMotion || prefs.animations === false)} onChange={(e) => updatePrefs({ reducedMotion: e.target.checked, animations: !e.target.checked })} />
                <span className="dd-switch-slider" />
              </label>
            </div>

            <div className="set-row">
              <div className="set-row-info"><span className="set-row-title">Animation Intensity ({Math.round((prefs.animationIntensity ?? 1) * 100)}%)</span><span className="set-row-desc">Speed multiplier for animated wallpaper canvases.</span></div>
              <input type="range" min={0.3} max={2} step={0.1} value={prefs.animationIntensity ?? 1} style={{ width: '150px' }} aria-label="Animation intensity" onChange={(e) => updatePrefs({ animationIntensity: Number(e.target.value) })} />
            </div>
          </>
        )}

        {activeTab === 'desktop' && (
          <>
            <h2>Desktop &amp; Dock</h2>
            <div className="set-row">
              <div className="set-row-info"><span className="set-row-title">Icon Style</span><span className="set-row-desc">Visual styling for desktop app icons.</span></div>
              <select className="dd-select" style={{ width: '140px' }} value={prefs.iconStyle || 'glass'} aria-label="Icon style" onChange={(e) => updatePrefs({ iconStyle: e.target.value })}>
                <option value="glass">Glass</option>
                <option value="neon">Neon Outline</option>
                <option value="solid">Solid Gradient</option>
                <option value="minimal">Minimal</option>
              </select>
            </div>

            <div className="set-row">
              <div className="set-row-info"><span className="set-row-title">Icon Size ({prefs.iconSize || 76}px)</span><span className="set-row-desc">Adjust desktop shortcut dimensions.</span></div>
              <input type="range" min={58} max={100} step={2} value={prefs.iconSize || 76} style={{ width: '150px' }} aria-label="Desktop icon size" onChange={(e) => updatePrefs({ iconSize: Number(e.target.value) })} />
            </div>

            <div className="set-row">
              <div className="set-row-info"><span className="set-row-title">Grid Snapping</span><span className="set-row-desc">Align dragged desktop icons to an even grid.</span></div>
              <label className="dd-switch">
                <input type="checkbox" checked={prefs.gridSnap !== false} onChange={(e) => updatePrefs({ gridSnap: e.target.checked })} />
                <span className="dd-switch-slider" />
              </label>
            </div>

            <div className="set-row">
              <div className="set-row-info"><span className="set-row-title">Dock Position</span><span className="set-row-desc">Move the taskbar/dock to the bottom, top, or left edge.</span></div>
              <select className="dd-select" style={{ width: '140px' }} value={prefs.dockPosition || 'bottom'} aria-label="Dock position" onChange={(e) => updatePrefs({ dockPosition: e.target.value })}>
                <option value="bottom">Bottom</option>
                <option value="top">Top</option>
                <option value="left">Left</option>
              </select>
            </div>

            <div className="set-row">
              <div className="set-row-info"><span className="set-row-title">Reset Icon Layout</span><span className="set-row-desc">Restore all desktop icons to their default positions.</span></div>
              <button type="button" className="dd-btn dd-btn-sm" onClick={() => { resetIconLayout(); notify({ title: 'Icon layout reset', level: 'success' }); }}>
                Reset Layout
              </button>
            </div>
          </>
        )}

        {activeTab === 'widgets' && (
          <>
            <h2>Desktop Widgets</h2>
            <div className="set-row">
              <div className="set-row-info"><span className="set-row-title">Show Widgets Layer</span><span className="set-row-desc">Toggle all floating widgets on the desktop.</span></div>
              <label className="dd-switch">
                <input type="checkbox" checked={prefs.showWidgets !== false} onChange={(e) => updatePrefs({ showWidgets: e.target.checked })} />
                <span className="dd-switch-slider" />
              </label>
            </div>
            {WIDGET_CATALOG.map((w) => {
              const curr = prefs.widgetStates?.[w.id] || { visible: false, x: null, y: null };
              return (
                <div key={w.id} className="set-row">
                  <div className="set-row-info"><span className="set-row-title">{w.title}</span><span className="set-row-desc">Drag widget header on desktop to reposition.</span></div>
                  <label className="dd-switch">
                    <input type="checkbox" checked={Boolean(curr.visible)} onChange={(e) => updatePrefs({ widgetStates: { [w.id]: { ...curr, visible: e.target.checked } } })} />
                    <span className="dd-switch-slider" />
                  </label>
                </div>
              );
            })}
          </>
        )}

        {activeTab === 'startup' && (
          <>
            <h2>Startup Applications</h2>
            <p className="text-sm text-muted">Selected apps will open automatically when Dream Desktop loads.</p>
            {APP_REGISTRY.map((app) => {
              const checked = (prefs.startupApps || []).includes(app.id);
              return (
                <div key={app.id} className="set-row">
                  <div className="set-row-info"><span className="set-row-title">{app.title}</span><span className="set-row-desc">{app.description}</span></div>
                  <label className="dd-switch">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const set = new Set(prefs.startupApps || []);
                        if (e.target.checked) set.add(app.id);
                        else set.delete(app.id);
                        updatePrefs({ startupApps: [...set] });
                      }}
                    />
                    <span className="dd-switch-slider" />
                  </label>
                </div>
              );
            })}
          </>
        )}

        {activeTab === 'shortcuts' && (
          <>
            <h2>Keyboard Shortcuts</h2>
            <div className="dd-card">
              <div className="set-shortcut-list">
                {KEYBOARD_SHORTCUTS.map(([desc, keys]) => (
                  <React.Fragment key={desc}>
                    <span>{desc}</span>
                    <kbd className="kbd">{keys}</kbd>
                  </React.Fragment>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'account' && (
          <>
            <h2>Account &amp; Cloud Sync</h2>
            <div className="dd-card" style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span className="set-row-title">Backend Database Status</span>
                <button type="button" className="dd-btn dd-btn-sm" onClick={refreshHealth}>
                  <Icon name="refresh" size={13} /><span>Check</span>
                </button>
              </div>
              <div className="text-sm text-secondary">
                {dbStatus.connected
                  ? 'MongoDB is connected. Sign in to sync your preferences, virtual files, notes, events, checklist, quick note, and focus log.'
                  : `MongoDB is currently ${dbStatus.status}. Dream Desktop continues working in local browser storage mode. Configure MONGODB_URI on the server to enable accounts and cloud sync.`}
              </div>
            </div>

            {user ? (
              <div className="dd-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div>
                  <div className="set-row-title">{user.displayName}</div>
                  <div className="text-xs text-muted">{user.email} &middot; Sync state: {syncState}</div>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="dd-btn dd-btn-sm dd-btn-primary"
                    onClick={async () => {
                      const ok = await modal.confirm({
                        title: 'Upload Local Workspace?',
                        message: 'Copy your current local browser preferences, virtual files, notes, events, checklist, quick note, and focus history to your MongoDB account?',
                        confirmLabel: 'Upload & Sync'
                      });
                      if (ok) migrateLocalToCloud({ overwrite: false });
                    }}
                  >
                    <Icon name="upload" size={14} /><span>Migrate Local Data</span>
                  </button>
                  <button type="button" className="dd-btn dd-btn-sm dd-btn-danger" onClick={logout}>
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <div className="dd-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button type="button" className={`start-cat-pill${authMode === 'login' ? ' is-active' : ''}`} onClick={() => { setAuthMode('login'); setAuthError(''); }}>Sign In</button>
                  <button type="button" className={`start-cat-pill${authMode === 'register' ? ' is-active' : ''}`} onClick={() => { setAuthMode('register'); setAuthError(''); }}>Create Account</button>
                </div>
                <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {authMode === 'register' && (
                    <input className="dd-input" type="text" placeholder="Display name" required value={authForm.displayName} onChange={(e) => setAuthForm((f) => ({ ...f, displayName: e.target.value }))} />
                  )}
                  <input className="dd-input" type="email" placeholder="Email address" required value={authForm.email} onChange={(e) => setAuthForm((f) => ({ ...f, email: e.target.value }))} />
                  <input className="dd-input" type="password" placeholder={authMode === 'register' ? 'Password (min 8 characters)' : 'Password'} minLength={authMode === 'register' ? 8 : 1} required value={authForm.password} onChange={(e) => setAuthForm((f) => ({ ...f, password: e.target.value }))} />
                  {authError && <div className="text-xs" style={{ color: 'var(--color-danger, #f87171)' }}>{authError}</div>}
                  <button type="submit" className="dd-btn dd-btn-primary" disabled={authBusy || !dbStatus.connected}>
                    {authBusy ? 'Please wait...' : (authMode === 'login' ? 'Sign In' : 'Create Account')}
                  </button>
                </form>
                <p className="text-xs text-muted">
                  Session tokens stay in memory only and are never saved to localStorage.
                </p>
              </div>
            )}
          </>
        )}

        {activeTab === 'data' && (
          <>
            <h2>Data &amp; Backup</h2>
            <div className="set-row">
              <div className="set-row-info"><span className="set-row-title">Export Workspace JSON</span><span className="set-row-desc">Download preferences, virtual files, notes, events, checklist, and focus history.</span></div>
              <button type="button" className="dd-btn dd-btn-sm dd-btn-primary" onClick={exportBackup}>
                <Icon name="download" size={14} /><span>Export JSON</span>
              </button>
            </div>
            <div className="set-row">
              <div className="set-row-info"><span className="set-row-title">Import Workspace JSON</span><span className="set-row-desc">Restore a validated Dream Desktop JSON backup file.</span></div>
              <div>
                <input
                  ref={importRef}
                  type="file"
                  accept="application/json,.json"
                  hidden
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) await importBackup(file);
                  }}
                />
                <button type="button" className="dd-btn dd-btn-sm" onClick={() => importRef.current?.click()}>
                  <Icon name="upload" size={14} /><span>Import JSON</span>
                </button>
              </div>
            </div>
            <div className="set-row">
              <div className="set-row-info"><span className="set-row-title">Reset Preferences</span><span className="set-row-desc">Restore default theme, wallpaper, dock, and widget preferences.</span></div>
              <button
                type="button"
                className="dd-btn dd-btn-sm"
                onClick={async () => {
                  const ok = await modal.confirm({
                    title: 'Reset Preferences?',
                    message: 'Restore default theme, accent, dock position, wallpaper, and widget visibility? Your files, notes, and events will remain safe.',
                    confirmLabel: 'Reset Preferences',
                    danger: true
                  });
                  if (!ok) return;
                  resetPrefs();
                  notify({ title: 'Preferences reset', level: 'success' });
                }}
              >
                <Icon name="rotate-ccw" size={14} /><span>Reset Prefs</span>
              </button>
            </div>
            <div className="set-row">
              <div className="set-row-info"><span className="set-row-title">Clear All Local Data</span><span className="set-row-desc">Erase all saved Dream Desktop data from LocalStorage and reload.</span></div>
              <button
                type="button"
                className="dd-btn dd-btn-sm dd-btn-danger"
                onClick={async () => {
                  const ok = await modal.confirm({
                    title: 'Erase All Local Data?',
                    message: 'This removes saved preferences, virtual files, notes, events, and focus history from this browser.',
                    confirmLabel: 'Erase Everything',
                    danger: true
                  });
                  if (ok) clearAllLocalData();
                }}
              >
                <Icon name="trash" size={14} /><span>Clear Data</span>
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
