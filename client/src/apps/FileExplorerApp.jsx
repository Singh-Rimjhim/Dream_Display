import React, { useState, useEffect } from 'react';
import { formatBytes, formatDateTime } from '../core/dom.js';
import { VFS_ROOT_ID } from '../core/vfs.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from '../components/Icon.jsx';

export function FileExplorerApp({ payload }) {
  const { vfs, vfsVersion, notifyVfsChange, modal, notify, user } = useDesktop();
  void vfsVersion;

  const [currentFolderId, setCurrentFolderId] = useState(payload?.folderId || VFS_ROOT_ID);
  const [viewMode, setViewMode] = useState('grid');
  const [inTrash, setInTrash] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [sortBy, setSortBy] = useState('name');
  const [searchQuery, setSearchQuery] = useState('');
  const [clipboard, setClipboard] = useState(null);
  const [editingFileId, setEditingFileId] = useState(payload?.openFileId || null);
  const [editorText, setEditorText] = useState('');
  const [editorStatus, setEditorStatus] = useState('');

  useEffect(() => {
    if (payload?.openFileId) {
      setEditingFileId(payload.openFileId);
    }
    if (payload?.folderId) {
      setCurrentFolderId(payload.folderId);
      setInTrash(false);
    }
  }, [payload?.openFileId, payload?.folderId, payload?._ts]);

  useEffect(() => {
    if (!editingFileId) return;
    const f = vfs.getNode(editingFileId);
    if (f && f.type === 'file') {
      setEditorText(f.content || '');
      setEditorStatus(`Last modified: ${formatDateTime(f.updatedAt)}`);
    } else {
      setEditingFileId(null);
    }
  }, [editingFileId, vfs]);

  if (editingFileId) {
    const file = vfs.getNode(editingFileId);
    if (file && file.type === 'file') {
      const words = editorText.trim() ? editorText.trim().split(/\s+/).length : 0;
      const saveFile = () => {
        vfs.updateFileContent(file.id, editorText);
        notifyVfsChange();
        setEditorStatus(`Saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`);
        notify({ title: 'File saved', message: file.name, level: 'success', duration: 2200 });
      };

      return (
        <div className="fe-editor">
          <div className="fe-editor-bar">
            <button type="button" className="dd-btn dd-btn-sm" onClick={() => setEditingFileId(null)}>
              <Icon name="chevron-left" size={14} />
              <span>Back</span>
            </button>
            <strong style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '13px' }}>
              {file.name}
            </strong>
            <span className="text-xs text-muted">{words} words &middot; {editorText.length} chars</span>
            <button type="button" className="dd-btn dd-btn-sm dd-btn-primary" onClick={saveFile}>
              <Icon name="save" size={14} />
              <span>Save</span>
            </button>
          </div>
          <textarea
            className="fe-editor-ta"
            spellCheck
            value={editorText}
            aria-label={`Edit ${file.name}`}
            onChange={(e) => { setEditorText(e.target.value); setEditorStatus('Unsaved changes'); }}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                e.preventDefault();
                saveFile();
              }
            }}
          />
          <div className="fe-status">
            <span>{editorStatus}</span>
            <span>Virtual Text File &middot; Ctrl+S to save</span>
          </div>
        </div>
      );
    }
  }

  const sortItems = (list) =>
    [...list].sort((a, b) => {
      if (a.type !== b.type && sortBy !== 'type') return a.type === 'folder' ? -1 : 1;
      if (sortBy === 'date') return (b.updatedAt || 0) - (a.updatedAt || 0);
      if (sortBy === 'size') return vfs.getNodeSize(b) - vfs.getNodeSize(a);
      if (sortBy === 'type') return a.type.localeCompare(b.type) || a.name.localeCompare(b.name);
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    });

  const items = (() => {
    if (inTrash) {
      const trashed = vfs.getTrashed();
      return searchQuery ? trashed.filter((n) => n.name.toLowerCase().includes(searchQuery.toLowerCase())) : sortItems(trashed);
    }
    if (searchQuery.trim()) return sortItems(vfs.search(searchQuery));
    return sortItems(vfs.getChildren(currentFolderId));
  })();

  const crumbs = inTrash ? [{ id: '__trash__', name: 'Recycle Bin' }] : vfs.getBreadcrumbs(currentFolderId);
  const trashCount = vfs.getTrashed().length;
  const selected = selectedId ? vfs.getNode(selectedId) : null;

  const openItem = (node) => {
    if (!node || inTrash) return;
    if (node.type === 'folder') {
      setCurrentFolderId(node.id);
      setSelectedId(null);
      setSearchQuery('');
    } else {
      setEditingFileId(node.id);
    }
  };

  return (
    <div className="fe-root">
      <div className="fe-toolbar">
        <button
          type="button"
          className="dd-btn dd-btn-icon dd-btn-sm"
          title="Up folder"
          aria-label="Go up one folder"
          disabled={inTrash || currentFolderId === VFS_ROOT_ID}
          onClick={() => {
            const curr = vfs.getNode(currentFolderId);
            if (curr?.parentId) { setCurrentFolderId(curr.parentId); setSelectedId(null); }
          }}
        >
          <Icon name="arrow-up" size={14} />
        </button>

        <div className="fe-breadcrumbs" aria-label="Current path">
          {crumbs.map((c, idx) => (
            <React.Fragment key={c.id}>
              {idx > 0 && <span className="text-muted">/</span>}
              <button
                type="button"
                className={`fe-crumb${idx === crumbs.length - 1 ? ' is-current' : ''}`}
                onClick={() => {
                  if (c.id === '__trash__') return;
                  setInTrash(false);
                  setSearchQuery('');
                  setCurrentFolderId(c.id);
                  setSelectedId(null);
                }}
              >
                {c.name}
              </button>
            </React.Fragment>
          ))}
        </div>

        <input
          className="dd-input"
          style={{ width: '150px', padding: '5px 9px', fontSize: '12px' }}
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search..."
          aria-label="Search virtual files"
        />

        <select className="dd-select" style={{ width: '94px', padding: '5px 6px', fontSize: '12px' }} value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort files">
          <option value="name">Name</option>
          <option value="date">Date</option>
          <option value="size">Size</option>
          <option value="type">Type</option>
        </select>

        <button
          type="button"
          className="dd-btn dd-btn-icon dd-btn-sm"
          title="Toggle Grid/List view"
          aria-label={`Switch to ${viewMode === 'grid' ? 'list' : 'grid'} view`}
          onClick={() => setViewMode((m) => (m === 'grid' ? 'list' : 'grid'))}
        >
          <Icon name={viewMode === 'grid' ? 'list' : 'grid'} size={14} />
        </button>
      </div>

      <div className="fe-toolbar" style={{ padding: '6px 12px', background: 'rgba(0,0,0,0.12)' }}>
        {!inTrash ? (
          <>
            <button
              type="button"
              className="dd-btn dd-btn-sm"
              onClick={async () => {
                const name = await modal.prompt({ title: 'Create Virtual Folder', label: 'Folder name', value: 'New Folder', confirmLabel: 'Create' });
                if (!name?.trim()) return;
                const created = vfs.createFolder(currentFolderId, name.trim());
                if (created) { notifyVfsChange(); setSelectedId(created.id); notify({ title: 'Folder created', message: created.name, level: 'success' }); }
              }}
            >
              <Icon name="folder-plus" size={14} /><span>New Folder</span>
            </button>
            <button
              type="button"
              className="dd-btn dd-btn-sm"
              onClick={async () => {
                const name = await modal.prompt({ title: 'Create Virtual Text File', label: 'File name (e.g. notes.txt)', value: 'Untitled.txt', confirmLabel: 'Create & Edit' });
                if (!name?.trim()) return;
                const created = vfs.createFile(currentFolderId, name.trim(), '');
                if (created) { notifyVfsChange(); setSelectedId(created.id); setEditingFileId(created.id); notify({ title: 'File created', message: created.name, level: 'success' }); }
              }}
            >
              <Icon name="file-plus" size={14} /><span>New File</span>
            </button>
            {selected && (
              <>
                <button
                  type="button"
                  className="dd-btn dd-btn-sm"
                  title="Rename"
                  onClick={async () => {
                    const name = await modal.prompt({ title: 'Rename Item', label: 'New name', value: selected.name, confirmLabel: 'Rename' });
                    if (!name?.trim()) return;
                    vfs.rename(selected.id, name.trim());
                    notifyVfsChange();
                    notify({ title: 'Renamed', message: name.trim(), level: 'success', duration: 2200 });
                  }}
                >
                  <Icon name="edit" size={14} /><span>Rename</span>
                </button>
                <button type="button" className="dd-btn dd-btn-sm" title="Copy" onClick={() => { setClipboard({ mode: 'copy', id: selected.id }); notify({ title: 'Copied', message: selected.name, level: 'info', duration: 2000 }); }}>
                  <Icon name="copy" size={14} />
                </button>
                <button type="button" className="dd-btn dd-btn-sm" title="Cut" onClick={() => { setClipboard({ mode: 'cut', id: selected.id }); notify({ title: 'Cut to clipboard', message: selected.name, level: 'info', duration: 2000 }); }}>
                  <Icon name="scissors" size={14} />
                </button>
                <button
                  type="button"
                  className="dd-btn dd-btn-sm"
                  title="Move to folder"
                  onClick={async () => {
                    const excluded = new Set([selected.id, ...(selected.type === 'folder' ? vfs.getDescendantIds(selected.id) : [])]);
                    const targets = vfs.getAll()
                      .filter((n) => n.type === 'folder' && !n.trashed && !excluded.has(n.id))
                      .map((t) => ({ id: t.id, label: vfs.getBreadcrumbs(t.id).map((c) => c.name).join(' / ') }));
                    const destId = await modal.custom({ type: 'move', title: `Move "${selected.name}"`, targets, initialId: selected.parentId });
                    if (!destId) return;
                    if (vfs.move(selected.id, destId)) { notifyVfsChange(); setSelectedId(null); notify({ title: 'Item moved', message: selected.name, level: 'success' }); }
                  }}
                >
                  <Icon name="move-right" size={14} />
                </button>
                <button
                  type="button"
                  className="dd-btn dd-btn-sm"
                  title="Properties"
                  onClick={() => {
                    const pathText = vfs.getBreadcrumbs(selected.id).map((n) => n.name).join(' / ');
                    const rows = [
                      ['Name', selected.name, false],
                      ['Type', selected.type === 'folder' ? 'Virtual Folder' : 'Virtual Text File', false],
                      ['Location', pathText, true],
                      ['Size', formatBytes(vfs.getNodeSize(selected)), false]
                    ];
                    if (selected.type === 'folder') rows.push(['Items', String(vfs.getChildren(selected.id).length), false]);
                    rows.push(['Created', formatDateTime(selected.createdAt), false]);
                    rows.push(['Modified', formatDateTime(selected.updatedAt), false]);
                    modal.custom({ type: 'props', title: 'Properties', rows });
                  }}
                >
                  <Icon name="info" size={14} />
                </button>
                <button
                  type="button"
                  className="dd-btn dd-btn-sm dd-btn-danger"
                  title="Move to Recycle Bin"
                  onClick={() => {
                    vfs.moveToTrash(selected.id);
                    notifyVfsChange();
                    setSelectedId(null);
                    notify({ title: 'Moved to Recycle Bin', message: selected.name, level: 'info' });
                  }}
                >
                  <Icon name="trash" size={14} />
                </button>
              </>
            )}
            {clipboard && (
              <button
                type="button"
                className="dd-btn dd-btn-sm dd-btn-primary"
                onClick={() => {
                  const src = vfs.getNode(clipboard.id);
                  if (!src) { setClipboard(null); return; }
                  if (clipboard.mode === 'copy') {
                    const created = vfs.copy(src.id, currentFolderId);
                    if (created) { notifyVfsChange(); setSelectedId(created.id); notify({ title: 'Pasted copy', message: created.name, level: 'success' }); }
                  } else if (vfs.move(src.id, currentFolderId)) {
                    setClipboard(null);
                    notifyVfsChange();
                    setSelectedId(src.id);
                    notify({ title: 'Moved item', message: src.name, level: 'success' });
                  } else {
                    notify({ title: 'Move blocked', message: 'Cannot move a folder into itself.', level: 'warning' });
                  }
                }}
              >
                <Icon name="clipboard" size={14} /><span>Paste</span>
              </button>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              className="dd-btn dd-btn-sm"
              disabled={!selected}
              onClick={() => {
                if (!selected) return;
                vfs.restoreFromTrash(selected.id);
                notifyVfsChange();
                setSelectedId(null);
                notify({ title: 'Item restored', message: selected.name, level: 'success' });
              }}
            >
              <Icon name="rotate-ccw" size={14} /><span>Restore</span>
            </button>
            <button
              type="button"
              className="dd-btn dd-btn-sm dd-btn-danger"
              disabled={!selected}
              onClick={async () => {
                if (!selected) return;
                const ok = await modal.confirm({ title: 'Delete Permanently?', message: `Remove "${selected.name}" permanently?`, confirmLabel: 'Delete', danger: true });
                if (!ok) return;
                vfs.deletePermanently(selected.id);
                notifyVfsChange();
                setSelectedId(null);
              }}
            >
              <Icon name="x" size={14} /><span>Delete Forever</span>
            </button>
            <button
              type="button"
              className="dd-btn dd-btn-sm dd-btn-danger"
              disabled={!trashCount}
              onClick={async () => {
                const ok = await modal.confirm({ title: 'Empty Recycle Bin?', message: 'Permanently delete all items in the virtual Recycle Bin?', confirmLabel: 'Empty Bin', danger: true });
                if (!ok) return;
                vfs.emptyTrash();
                notifyVfsChange();
                setSelectedId(null);
                notify({ title: 'Recycle Bin emptied', level: 'success' });
              }}
            >
              <Icon name="trash" size={14} /><span>Empty Bin</span>
            </button>
          </>
        )}
      </div>

      <div className="fe-body">
        <aside className="fe-sidebar" aria-label="Virtual locations">
          {[
            [VFS_ROOT_ID, 'Dream Home', 'home'],
            ['fld_docs', 'Documents', 'folder'],
            ['fld_proj', 'Projects', 'folder'],
            ['fld_notes', 'Notes Archive', 'folder']
          ].map(([id, label, icon]) => (
            <button
              key={id}
              type="button"
              className={`fe-side-item${!inTrash && currentFolderId === id ? ' is-active' : ''}`}
              onClick={() => {
                if (!vfs.getNode(id)) return;
                setInTrash(false);
                setSearchQuery('');
                setCurrentFolderId(id);
                setSelectedId(null);
              }}
            >
              <Icon name={icon} size={15} /><span>{label}</span>
            </button>
          ))}
          <div style={{ height: '1px', background: 'var(--border-subtle)', margin: '6px 4px' }} />
          <button
            type="button"
            className={`fe-side-item${inTrash ? ' is-active' : ''}`}
            onClick={() => { setInTrash(true); setSearchQuery(''); setSelectedId(null); }}
          >
            <Icon name="trash" size={15} /><span>Recycle Bin{trashCount ? ` (${trashCount})` : ''}</span>
          </button>
          <div style={{ marginTop: 'auto', padding: '8px 6px' }} className="text-xs text-muted">
            {user ? 'Synced with MongoDB.' : 'Virtual browser storage only.'}
          </div>
        </aside>

        <section className="fe-main" aria-label="Folder contents">
          {items.length ? (
            viewMode === 'grid' ? (
              <div className="fe-grid">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className={`fe-tile${selectedId === item.id ? ' is-selected' : ''}`}
                    role="button"
                    tabIndex={0}
                    aria-selected={selectedId === item.id}
                    onClick={() => setSelectedId(item.id)}
                    onDoubleClick={() => openItem(item)}
                    onKeyDown={(e) => { if (e.key === 'Enter') openItem(item); }}
                  >
                    <span style={{ color: item.type === 'folder' ? '#38bdf8' : '#a78bfa' }}>
                      <Icon name={item.type === 'folder' ? 'folder' : 'file-text'} size={32} />
                    </span>
                    <span className="fe-tile-name">{item.name}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="fe-list">
                <div className="fe-list-row fe-list-head"><span>Name</span><span>Size</span><span>Modified</span></div>
                {items.map((item) => (
                  <div
                    key={item.id}
                    className={`fe-list-row${selectedId === item.id ? ' is-selected' : ''}`}
                    role="button"
                    tabIndex={0}
                    aria-selected={selectedId === item.id}
                    onClick={() => setSelectedId(item.id)}
                    onDoubleClick={() => openItem(item)}
                    onKeyDown={(e) => { if (e.key === 'Enter') openItem(item); }}
                  >
                    <span className="fe-list-name" style={{ color: item.type === 'folder' ? '#38bdf8' : '#a78bfa' }}>
                      <Icon name={item.type === 'folder' ? 'folder' : 'file-text'} size={16} />
                      <span style={{ color: 'var(--text-primary)' }}>{item.name}</span>
                    </span>
                    <span className="text-muted">{item.type === 'folder' ? 'Folder' : formatBytes(vfs.getNodeSize(item))}</span>
                    <span className="text-muted">{formatDateTime(item.updatedAt)}</span>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="dd-empty">
              <Icon name={inTrash ? 'trash' : 'folder-open'} size={28} />
              <span>{inTrash ? 'Recycle Bin is empty.' : (searchQuery ? 'No matching files found.' : 'This folder is empty.')}</span>
            </div>
          )}
        </section>
      </div>

      <footer className="fe-status">
        <span>
          {items.length} item{items.length === 1 ? '' : 's'}
          {selected ? ` · Selected: ${selected.name} (${formatBytes(vfs.getNodeSize(selected))})` : ''}
        </span>
        <span>
          {clipboard ? `Clipboard (${clipboard.mode}): ${vfs.getNode(clipboard.id)?.name || 'item'}` : (user ? 'Virtual FS · Cloud Synced' : 'Virtual FS · LocalStorage')}
        </span>
      </footer>
    </div>
  );
}
