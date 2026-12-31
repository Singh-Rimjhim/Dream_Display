import React, { useState, useEffect, useRef } from 'react';
import { APP_REGISTRY, getAppCategories } from '../core/appRegistry.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from './Icon.jsx';

export function StartMenu() {
  const { prefs, updatePrefs, openApp, openPanel, setOpenPanel } = useDesktop();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const inputRef = useRef(null);
  const isOpen = openPanel === 'start';

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setCategory('All');
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const categories = getAppCategories();
  const q = query.trim().toLowerCase();
  const filtered = APP_REGISTRY.filter((app) => {
    const catOk = category === 'All' || app.category === category;
    if (!catOk) return false;
    if (!q) return true;
    return (
      app.title.toLowerCase().includes(q) ||
      app.description.toLowerCase().includes(q) ||
      app.keywords.some((k) => k.includes(q))
    );
  });

  const isDark = prefs.theme !== 'light';

  return (
    <aside
      id="start-menu"
      className="popover-panel start-menu"
      role="dialog"
      aria-modal="false"
      aria-label="Application launcher"
    >
      <div className="start-header">
        <div className="start-search-wrap">
          <Icon name="search" size={16} />
          <input
            ref={inputRef}
            id="start-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && filtered.length) {
                setOpenPanel(null);
                openApp(filtered[0].id);
              }
            }}
            placeholder="Search applications..."
            aria-label="Search applications"
          />
        </div>
        <div className="start-categories" role="tablist" aria-label="Application categories">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={cat === category}
              className={`start-cat-pill${cat === category ? ' is-active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="start-grid" role="list">
        {filtered.length ? (
          filtered.map((app) => (
            <button
              key={app.id}
              type="button"
              className="start-app-tile"
              title={app.description}
              onClick={() => {
                setOpenPanel(null);
                openApp(app.id);
              }}
            >
              <span className="start-app-icon" style={{ '--icon-tint': app.tint }}>
                <Icon name={app.icon} size={22} />
              </span>
              <span className="start-app-name">{app.title}</span>
            </button>
          ))
        ) : (
          <div className="dd-empty" style={{ gridColumn: '1/-1' }}>
            <Icon name="search" size={24} />
            <span>No matching applications</span>
          </div>
        )}
      </div>

      <div className="start-footer">
        <span className="text-xs text-muted">Dream Desktop v1.0</span>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            type="button"
            className="dd-btn dd-btn-sm"
            title="Toggle Light/Dark theme"
            onClick={() => updatePrefs({ theme: isDark ? 'light' : 'dark' })}
          >
            <Icon name={isDark ? 'sun' : 'moon'} size={14} />
            <span>{isDark ? 'Light' : 'Dark'}</span>
          </button>
          <button
            type="button"
            className="dd-btn dd-btn-sm"
            onClick={() => {
              setOpenPanel(null);
              openApp('settings');
            }}
          >
            <Icon name="settings" size={14} />
            <span>Settings</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
