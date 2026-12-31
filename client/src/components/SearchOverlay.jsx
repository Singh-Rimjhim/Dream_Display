import React, { useState, useEffect, useRef, useMemo } from 'react';
import { buildSearchResults } from '../core/searchIndex.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from './Icon.jsx';

export function SearchOverlay() {
  const { openPanel, setOpenPanel, openApp, vfs, vfsVersion, notes, events } = useDesktop();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);
  const isOpen = openPanel === 'search';

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isOpen]);

  const groups = useMemo(() => {
    if (!isOpen) return [];
    void vfsVersion;
    return buildSearchResults(query, { files: vfs.getAll(), notes, events });
  }, [isOpen, query, vfs, vfsVersion, notes, events]);

  const flatItems = useMemo(() => groups.flatMap((g) => g.items), [groups]);

  if (!isOpen) return null;

  const selectItem = (item) => {
    if (!item) return;
    setOpenPanel(null);
    if (item.type === 'app') openApp(item.id);
    else if (item.type === 'file') {
      openApp('file-explorer', item.kind === 'folder' ? { folderId: item.id } : { folderId: item.parentId, openFileId: item.id });
    } else if (item.type === 'note') {
      openApp('notes', { noteId: item.id });
    } else if (item.type === 'event') {
      openApp('calendar', { date: item.date });
    }
  };

  let cursor = 0;

  return (
    <div
      id="search-overlay"
      className="search-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
      onClick={(e) => { if (e.target === e.currentTarget) setOpenPanel(null); }}
    >
      <div className="search-panel">
        <div className="search-input-wrap">
          <Icon name="search" size={18} />
          <input
            ref={inputRef}
            id="global-search-input"
            className="search-input"
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActiveIdx(0); }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                setOpenPanel(null);
              } else if (e.key === 'ArrowDown' && flatItems.length) {
                e.preventDefault();
                setActiveIdx((i) => (i + 1) % flatItems.length);
              } else if (e.key === 'ArrowUp' && flatItems.length) {
                e.preventDefault();
                setActiveIdx((i) => (i - 1 + flatItems.length) % flatItems.length);
              } else if (e.key === 'Enter' && flatItems.length) {
                e.preventDefault();
                selectItem(flatItems[activeIdx] || flatItems[0]);
              }
            }}
            placeholder="Search apps, files, notes, events..."
            aria-label="Global search"
          />
          <span className="dd-badge" style={{ fontSize: '10px' }}>ESC</span>
        </div>

        <div className="search-results" role="listbox">
          {groups.length ? (
            groups.map((group) => (
              <React.Fragment key={group.group}>
                <div className="search-group-label">{group.group}</div>
                {group.items.map((item) => {
                  const idx = cursor++;
                  return (
                    <button
                      key={`${item.type}-${item.id}`}
                      type="button"
                      className={`search-item${idx === activeIdx ? ' is-active' : ''}`}
                      onClick={() => selectItem(item)}
                      onMouseEnter={() => setActiveIdx(idx)}
                    >
                      <span style={{ color: item.tint || 'var(--accent-2)', display: 'inline-flex' }}>
                        <Icon name={item.icon} size={18} />
                      </span>
                      <span className="search-item-meta">
                        <div className="search-item-title">{item.title}</div>
                        <div className="search-item-sub">{item.subtitle}</div>
                      </span>
                      <span className="dd-badge" style={{ fontSize: '10px' }}>{item.type}</span>
                    </button>
                  );
                })}
              </React.Fragment>
            ))
          ) : (
            <div className="dd-empty">
              <Icon name="search" size={26} />
              <span>No results for &ldquo;{query}&rdquo;</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
