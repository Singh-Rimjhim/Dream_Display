import React, { useState, useEffect, useRef } from 'react';
import { formatDateTime } from '../core/dom.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from '../components/Icon.jsx';

export function NotesApp({ payload }) {
  const { notes, createNote, updateNote, deleteNote, modal, notify, user } = useDesktop();
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState(payload?.noteId || notes[0]?.id || null);
  const [status, setStatus] = useState('');
  const titleRef = useRef(null);

  useEffect(() => {
    if (payload?.noteId) setActiveId(payload.noteId);
  }, [payload?.noteId, payload?._ts]);

  const q = search.trim().toLowerCase();
  const list = [...notes]
    .filter((n) => !q || n.title.toLowerCase().includes(q) || (n.content || '').toLowerCase().includes(q))
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || (b.updatedAt || 0) - (a.updatedAt || 0));

  const effectiveActiveId = activeId && notes.some((n) => n.id === activeId) ? activeId : (list[0]?.id || null);
  const active = notes.find((n) => n.id === effectiveActiveId) || null;

  const handleNew = () => {
    const created = createNote({ title: 'Untitled Note', content: '' });
    setActiveId(created.id);
    setStatus(user ? 'Synced to cloud' : 'Saved locally');
    setTimeout(() => titleRef.current?.select(), 20);
  };

  const handleDelete = async () => {
    if (!active) return;
    const ok = await modal.confirm({
      title: 'Delete Note?',
      message: `Delete "${active.title || 'Untitled Note'}"? This cannot be undone.`,
      confirmLabel: 'Delete',
      danger: true
    });
    if (!ok) return;
    deleteNote(active.id);
    setActiveId(notes.find((n) => n.id !== active.id)?.id || null);
    notify({ title: 'Note deleted', level: 'info', duration: 2000 });
  };

  return (
    <div className="notes-layout">
      <aside className="notes-sidebar">
        <div className="notes-side-head">
          <button type="button" className="dd-btn dd-btn-primary dd-btn-sm" onClick={handleNew}>
            <Icon name="plus" size={14} />
            <span>New Note</span>
          </button>
          <input
            type="search"
            className="dd-input"
            style={{ padding: '5px 8px', fontSize: '12px' }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes..."
            aria-label="Search notes"
          />
        </div>
        <div className="notes-list" role="listbox" aria-label="Notes list">
          {list.length ? (
            list.map((n) => (
              <button
                key={n.id}
                type="button"
                className={`notes-item${n.id === effectiveActiveId ? ' is-active' : ''}`}
                role="option"
                aria-selected={n.id === effectiveActiveId}
                onClick={() => { setActiveId(n.id); setStatus(''); }}
              >
                <div className="notes-item-title">
                  {n.pinned && <span style={{ color: 'var(--accent-2)' }}><Icon name="pin" size={12} /></span>}
                  {n.title || 'Untitled Note'}
                </div>
                <div className="notes-item-preview">{(n.content || 'Empty note').replace(/\n/g, ' ').slice(0, 56)}</div>
                <div className="text-xs text-muted">{formatDateTime(n.updatedAt)}</div>
              </button>
            ))
          ) : (
            <div className="dd-empty">
              <Icon name="notebook" size={22} />
              <span>No notes found</span>
            </div>
          )}
        </div>
      </aside>

      <section className="notes-editor">
        {active ? (
          <>
            <div className="notes-ed-head">
              <input
                ref={titleRef}
                type="text"
                className="notes-title-input"
                value={active.title}
                placeholder="Note title..."
                aria-label="Note title"
                onChange={(e) => {
                  updateNote(active.id, { title: e.target.value });
                  setStatus(`Autosaved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`);
                }}
              />
              <button
                type="button"
                className={`dd-btn dd-btn-icon dd-btn-sm${active.pinned ? ' dd-btn-primary' : ''}`}
                title={active.pinned ? 'Unpin note' : 'Pin note'}
                aria-label={active.pinned ? 'Unpin note' : 'Pin note'}
                onClick={() => updateNote(active.id, { pinned: !active.pinned })}
              >
                <Icon name="pin" size={14} />
              </button>
              <button
                type="button"
                className="dd-btn dd-btn-icon dd-btn-sm dd-btn-danger"
                title="Delete note"
                aria-label="Delete note"
                onClick={handleDelete}
              >
                <Icon name="trash" size={14} />
              </button>
            </div>
            <textarea
              className="notes-body-ta"
              value={active.content || ''}
              placeholder="Start typing your note..."
              aria-label="Note content"
              onChange={(e) => {
                updateNote(active.id, { content: e.target.value });
                setStatus(`Autosaved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`);
              }}
            />
            <div className="notes-ed-foot">
              <span>{status || `Updated ${formatDateTime(active.updatedAt)}`}</span>
              <span>{(active.content || '').length} chars</span>
            </div>
          </>
        ) : (
          <div className="dd-empty" style={{ flex: 1 }}>
            <Icon name="notebook" size={32} />
            <strong>No note selected</strong>
            <button type="button" className="dd-btn dd-btn-primary dd-btn-sm" onClick={handleNew}>
              Create a Note
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
