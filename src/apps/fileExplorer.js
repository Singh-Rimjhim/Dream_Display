// File Explorer Application (virtual browser-local filesystem)
import { iconSvg } from '../ui/icons.js';
import { escapeHtml, formatBytes, formatDateTime } from '../core/dom.js';
import { VFS_ROOT_ID } from '../core/vfs.js';

export function mountFileExplorer(container, ctx = {}) {
  const { vfs, modal, notify, payload } = ctx;
  let currentFolderId = payload?.folderId || VFS_ROOT_ID;
  let viewMode = 'grid'; // 'grid' | 'list'
  let inTrash = false;
  let selectedId = null;
  let sortBy = 'name'; // 'name' | 'type' | 'date' | 'size'
  let searchQuery = '';
  let clipboard = null; // { mode: 'copy' | 'cut', id }
  let editingFileId = payload?.openFileId || null;

  function sortItems(items) {
    return [...items].sort((a, b) => {
      if (a.type !== b.type && sortBy !== 'type') return a.type === 'folder' ? -1 : 1;
      if (sortBy === 'date') return (b.updatedAt || 0) - (a.updatedAt || 0);
      if (sortBy === 'size') return vfs.getNodeSize(b) - vfs.getNodeSize(a);
      if (sortBy === 'type') return a.type.localeCompare(b.type) || a.name.localeCompare(b.name);
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    });
  }

  function getDisplayedItems() {
    if (inTrash) {
      const trashed = vfs.getTrashed();
      return searchQuery
        ? trashed.filter((n) => n.name.toLowerCase().includes(searchQuery.toLowerCase()))
        : sortItems(trashed);
    }
    if (searchQuery.trim()) {
      return sortItems(vfs.search(searchQuery));
    }
    return sortItems(vfs.getChildren(currentFolderId));
  }

  function render() {
    if (editingFileId) {
      renderEditor(editingFileId);
      return;
    }

    const items = getDisplayedItems();
    const crumbs = inTrash
      ? [{ id: '__trash__', name: 'Recycle Bin' }]
      : vfs.getBreadcrumbs(currentFolderId);
    const trashCount = vfs.getTrashed().length;
    const selected = selectedId ? vfs.getNode(selectedId) : null;

    container.innerHTML = `
      <div class="fe-root">
        <div class="fe-toolbar">
          <button type="button" class="dd-btn dd-btn-icon dd-btn-sm" data-fe-up title="Up folder" aria-label="Go up one folder" ${inTrash || currentFolderId === VFS_ROOT_ID ? 'disabled' : ''}>${iconSvg('arrow-up', 14)}</button>
          <div class="fe-breadcrumbs" aria-label="Current path">
            ${crumbs.map((c, idx) => `
              ${idx > 0 ? '<span class="text-muted">/</span>' : ''}
              <button type="button" class="fe-crumb${idx === crumbs.length - 1 ? ' is-current' : ''}" data-fe-crumb="${c.id}">${escapeHtml(c.name)}</button>
            `).join('')}
          </div>
          <input class="dd-input" style="width:150px;padding:5px 9px;font-size:12px" type="search" data-fe-search value="${escapeHtml(searchQuery)}" placeholder="Search..." aria-label="Search virtual files" />
          <select class="dd-select" style="width:94px;padding:5px 6px;font-size:12px" data-fe-sort aria-label="Sort files">
            <option value="name" ${sortBy === 'name' ? 'selected' : ''}>Name</option>
            <option value="date" ${sortBy === 'date' ? 'selected' : ''}>Date</option>
            <option value="size" ${sortBy === 'size' ? 'selected' : ''}>Size</option>
            <option value="type" ${sortBy === 'type' ? 'selected' : ''}>Type</option>
          </select>
          <button type="button" class="dd-btn dd-btn-icon dd-btn-sm" data-fe-view title="Toggle Grid/List view" aria-label="Switch to ${viewMode === 'grid' ? 'list' : 'grid'} view">${iconSvg(viewMode === 'grid' ? 'list' : 'grid', 14)}</button>
        </div>

        <div class="fe-toolbar" data-fe-actions style="padding:6px 12px;background:rgba(0,0,0,0.12)">
          ${!inTrash ? `
            <button type="button" class="dd-btn dd-btn-sm" data-fe-new-folder>${iconSvg('folder-plus', 14)}<span>New Folder</span></button>
            <button type="button" class="dd-btn dd-btn-sm" data-fe-new-file>${iconSvg('file-plus', 14)}<span>New File</span></button>
            ${selected ? `
              <button type="button" class="dd-btn dd-btn-sm" data-fe-rename title="Rename">${iconSvg('edit', 14)}<span>Rename</span></button>
              <button type="button" class="dd-btn dd-btn-sm" data-fe-copy title="Copy">${iconSvg('copy', 14)}</button>
              <button type="button" class="dd-btn dd-btn-sm" data-fe-cut title="Cut">${iconSvg('scissors', 14)}</button>
              <button type="button" class="dd-btn dd-btn-sm" data-fe-move title="Move to folder">${iconSvg('move-right', 14)}</button>
              <button type="button" class="dd-btn dd-btn-sm" data-fe-props title="Properties">${iconSvg('info', 14)}</button>
              <button type="button" class="dd-btn dd-btn-sm dd-btn-danger" data-fe-delete title="Move to Recycle Bin">${iconSvg('trash', 14)}</button>
            ` : ''}
            ${clipboard ? `<button type="button" class="dd-btn dd-btn-sm dd-btn-primary" data-fe-paste>${iconSvg('clipboard', 14)}<span>Paste</span></button>` : ''}
          ` : `
            <button type="button" class="dd-btn dd-btn-sm" data-fe-restore ${selected ? '' : 'disabled'}>${iconSvg('rotate-ccw', 14)}<span>Restore</span></button>
            <button type="button" class="dd-btn dd-btn-sm dd-btn-danger" data-fe-perm-del ${selected ? '' : 'disabled'}>${iconSvg('x', 14)}<span>Delete Forever</span></button>
            <button type="button" class="dd-btn dd-btn-sm dd-btn-danger" data-fe-empty ${trashCount ? '' : 'disabled'}>${iconSvg('trash', 14)}<span>Empty Bin</span></button>
          `}
        </div>

        <div class="fe-body">
          <aside class="fe-sidebar" aria-label="Virtual locations">
            <button type="button" class="fe-side-item${!inTrash && currentFolderId === VFS_ROOT_ID ? ' is-active' : ''}" data-fe-nav="${VFS_ROOT_ID}">${iconSvg('home', 15)}<span>Dream Home</span></button>
            <button type="button" class="fe-side-item${!inTrash && currentFolderId === 'fld_docs' ? ' is-active' : ''}" data-fe-nav="fld_docs">${iconSvg('folder', 15)}<span>Documents</span></button>
            <button type="button" class="fe-side-item${!inTrash && currentFolderId === 'fld_proj' ? ' is-active' : ''}" data-fe-nav="fld_proj">${iconSvg('folder', 15)}<span>Projects</span></button>
            <button type="button" class="fe-side-item${!inTrash && currentFolderId === 'fld_notes' ? ' is-active' : ''}" data-fe-nav="fld_notes">${iconSvg('folder', 15)}<span>Notes Archive</span></button>
            <div style="height:1px;background:var(--border-subtle);margin:6px 4px"></div>
            <button type="button" class="fe-side-item${inTrash ? ' is-active' : ''}" data-fe-trash>${iconSvg('trash', 15)}<span>Recycle Bin${trashCount ? ` (${trashCount})` : ''}</span></button>
            <div style="margin-top:auto;padding:8px 6px" class="text-xs text-muted">Virtual browser storage only.</div>
          </aside>

          <section class="fe-main" aria-label="Folder contents">
            ${items.length
              ? (viewMode === 'grid' ? renderGrid(items) : renderList(items))
              : `<div class="dd-empty">${iconSvg(inTrash ? 'trash' : 'folder-open', 28)}<span>${inTrash ? 'Recycle Bin is empty.' : (searchQuery ? 'No matching files found.' : 'This folder is empty.')}</span></div>`
            }
          </section>
        </div>

        <footer class="fe-status">
          <span>${items.length} item${items.length === 1 ? '' : 's'}${selected ? ` &middot; Selected: ${escapeHtml(selected.name)} (${formatBytes(vfs.getNodeSize(selected))})` : ''}</span>
          <span>${clipboard ? `Clipboard (${clipboard.mode}): ${escapeHtml(vfs.getNode(clipboard.id)?.name || 'item')}` : 'Virtual FS · LocalStorage'}</span>
        </footer>
      </div>
    `;

    bindEvents();
  }

  function renderGrid(items) {
    return `
      <div class="fe-grid">
        ${items.map((item) => `
          <div class="fe-tile${selectedId === item.id ? ' is-selected' : ''}" data-fe-item="${item.id}" role="button" tabindex="0" aria-selected="${selectedId === item.id}">
            <span style="color:${item.type === 'folder' ? '#38bdf8' : '#a78bfa'}">${iconSvg(item.type === 'folder' ? 'folder' : 'file-text', 32)}</span>
            <span class="fe-tile-name">${escapeHtml(item.name)}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderList(items) {
    return `
      <div class="fe-list">
        <div class="fe-list-row fe-list-head"><span>Name</span><span>Size</span><span>Modified</span></div>
        ${items.map((item) => `
          <div class="fe-list-row${selectedId === item.id ? ' is-selected' : ''}" data-fe-item="${item.id}" role="button" tabindex="0" aria-selected="${selectedId === item.id}">
            <span class="fe-list-name" style="color:${item.type === 'folder' ? '#38bdf8' : '#a78bfa'}">
              ${iconSvg(item.type === 'folder' ? 'folder' : 'file-text', 16)}
              <span style="color:var(--text-primary)">${escapeHtml(item.name)}</span>
            </span>
            <span class="text-muted">${item.type === 'folder' ? 'Folder' : formatBytes(vfs.getNodeSize(item))}</span>
            <span class="text-muted">${formatDateTime(item.updatedAt)}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderEditor(fileId) {
    const file = vfs.getNode(fileId);
    if (!file || file.type !== 'file') {
      editingFileId = null;
      render();
      return;
    }
    const content = file.content || '';
    const words = content.trim() ? content.trim().split(/\s+/).length : 0;

    container.innerHTML = `
      <div class="fe-editor">
        <div class="fe-editor-bar">
          <button type="button" class="dd-btn dd-btn-sm" data-ed-back>${iconSvg('chevron-left', 14)}<span>Back</span></button>
          <strong style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px">${escapeHtml(file.name)}</strong>
          <span class="text-xs text-muted" data-ed-stats>${words} words &middot; ${content.length} chars</span>
          <button type="button" class="dd-btn dd-btn-sm dd-btn-primary" data-ed-save>${iconSvg('save', 14)}<span>Save</span></button>
        </div>
        <textarea class="fe-editor-ta" data-ed-ta spellcheck="true" aria-label="Edit ${escapeHtml(file.name)}"></textarea>
        <div class="fe-status">
          <span data-ed-status>Last modified: ${formatDateTime(file.updatedAt)}</span>
          <span>Virtual Text File &middot; Ctrl+S to save</span>
        </div>
      </div>
    `;

    const ta = container.querySelector('[data-ed-ta]');
    const stats = container.querySelector('[data-ed-stats]');
    const status = container.querySelector('[data-ed-status]');
    if (ta) ta.value = content;
    ta?.focus();

    const saveFile = () => {
      if (!ta) return;
      const updated = vfs.updateFileContent(file.id, ta.value);
      if (updated && status) {
        status.textContent = `Saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
        notify?.({ title: 'File saved', message: file.name, level: 'success', duration: 2200 });
      }
    };

    ta?.addEventListener('input', () => {
      const txt = ta.value;
      const w = txt.trim() ? txt.trim().split(/\s+/).length : 0;
      if (stats) stats.textContent = `${w} words · ${txt.length} chars`;
      if (status) status.textContent = 'Unsaved changes';
    });

    ta?.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveFile();
      }
    });

    container.querySelector('[data-ed-save]')?.addEventListener('click', saveFile);
    container.querySelector('[data-ed-back]')?.addEventListener('click', () => {
      editingFileId = null;
      render();
    });
  }

  function bindEvents() {
    container.querySelector('[data-fe-up]')?.addEventListener('click', () => {
      const curr = vfs.getNode(currentFolderId);
      if (curr?.parentId) {
        currentFolderId = curr.parentId;
        selectedId = null;
        render();
      }
    });

    container.querySelectorAll('[data-fe-crumb]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.feCrumb === '__trash__') return;
        inTrash = false;
        searchQuery = '';
        currentFolderId = btn.dataset.feCrumb;
        selectedId = null;
        render();
      });
    });

    container.querySelectorAll('[data-fe-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!vfs.getNode(btn.dataset.feNav)) return;
        inTrash = false;
        searchQuery = '';
        currentFolderId = btn.dataset.feNav;
        selectedId = null;
        render();
      });
    });

    container.querySelector('[data-fe-trash]')?.addEventListener('click', () => {
      inTrash = true;
      searchQuery = '';
      selectedId = null;
      render();
    });

    container.querySelector('[data-fe-view]')?.addEventListener('click', () => {
      viewMode = viewMode === 'grid' ? 'list' : 'grid';
      render();
    });

    container.querySelector('[data-fe-sort]')?.addEventListener('change', (e) => {
      sortBy = e.target.value;
      render();
    });

    const searchInput = container.querySelector('[data-fe-search]');
    searchInput?.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const next = container.querySelector('[data-fe-search]');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    });

    container.querySelectorAll('[data-fe-item]').forEach((el) => {
      const id = el.dataset.feItem;
      el.addEventListener('click', () => {
        selectedId = id;
        render();
      });
      const openItem = () => {
        const node = vfs.getNode(id);
        if (!node || inTrash) return;
        if (node.type === 'folder') {
          currentFolderId = node.id;
          selectedId = null;
          searchQuery = '';
          render();
        } else {
          editingFileId = node.id;
          render();
        }
      };
      el.addEventListener('dblclick', openItem);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') openItem();
      });
    });

    container.querySelector('[data-fe-new-folder]')?.addEventListener('click', async () => {
      const name = await modal.prompt({
        title: 'Create Virtual Folder',
        label: 'Folder name',
        value: 'New Folder',
        confirmLabel: 'Create'
      });
      if (!name || !name.trim()) return;
      const created = vfs.createFolder(currentFolderId, name.trim());
      if (created) {
        selectedId = created.id;
        notify?.({ title: 'Folder created', message: created.name, level: 'success' });
        render();
      }
    });

    container.querySelector('[data-fe-new-file]')?.addEventListener('click', async () => {
      const name = await modal.prompt({
        title: 'Create Virtual Text File',
        label: 'File name (e.g. notes.txt)',
        value: 'Untitled.txt',
        confirmLabel: 'Create & Edit'
      });
      if (!name || !name.trim()) return;
      const created = vfs.createFile(currentFolderId, name.trim(), '');
      if (created) {
        selectedId = created.id;
        editingFileId = created.id;
        notify?.({ title: 'File created', message: created.name, level: 'success' });
        render();
      }
    });

    container.querySelector('[data-fe-props]')?.addEventListener('click', () => {
      const node = selectedId ? vfs.getNode(selectedId) : null;
      if (!node) return;
      const pathText = vfs.getBreadcrumbs(node.id).map((n) => n.name).join(' / ');
      const childCount = node.type === 'folder' ? vfs.getChildren(node.id).length : 0;
      modal.show({
        title: 'Properties',
        bodyHtml: `
          <div style="display:grid;grid-template-columns:110px 1fr;gap:8px;font-size:13px">
            <span class="text-muted">Name</span><strong>${escapeHtml(node.name)}</strong>
            <span class="text-muted">Type</span><span>${node.type === 'folder' ? 'Virtual Folder' : 'Virtual Text File'}</span>
            <span class="text-muted">Location</span><span class="mono text-xs">${escapeHtml(pathText)}</span>
            <span class="text-muted">Size</span><span>${formatBytes(vfs.getNodeSize(node))}</span>
            ${node.type === 'folder' ? `<span class="text-muted">Items</span><span>${childCount}</span>` : ''}
            <span class="text-muted">Created</span><span>${formatDateTime(node.createdAt)}</span>
            <span class="text-muted">Modified</span><span>${formatDateTime(node.updatedAt)}</span>
          </div>
        `,
        actions: [{ label: 'Close', value: true, variant: 'primary' }]
      });
    });

    container.querySelector('[data-fe-rename]')?.addEventListener('click', async () => {
      const node = selectedId ? vfs.getNode(selectedId) : null;
      if (!node) return;
      const name = await modal.prompt({
        title: 'Rename Item',
        label: 'New name',
        value: node.name,
        confirmLabel: 'Rename'
      });
      if (!name || !name.trim()) return;
      vfs.rename(node.id, name.trim());
      notify?.({ title: 'Renamed', message: name.trim(), level: 'success', duration: 2200 });
      render();
    });

    container.querySelector('[data-fe-copy]')?.addEventListener('click', () => {
      if (!selectedId) return;
      clipboard = { mode: 'copy', id: selectedId };
      notify?.({ title: 'Copied', message: vfs.getNode(selectedId)?.name || 'Item', level: 'info', duration: 2000 });
      render();
    });

    container.querySelector('[data-fe-cut]')?.addEventListener('click', () => {
      if (!selectedId) return;
      clipboard = { mode: 'cut', id: selectedId };
      notify?.({ title: 'Cut to clipboard', message: vfs.getNode(selectedId)?.name || 'Item', level: 'info', duration: 2000 });
      render();
    });

    container.querySelector('[data-fe-paste]')?.addEventListener('click', () => {
      if (!clipboard) return;
      const src = vfs.getNode(clipboard.id);
      if (!src) { clipboard = null; render(); return; }
      if (clipboard.mode === 'copy') {
        const created = vfs.copy(src.id, currentFolderId);
        if (created) {
          selectedId = created.id;
          notify?.({ title: 'Pasted copy', message: created.name, level: 'success' });
        }
      } else {
        const ok = vfs.move(src.id, currentFolderId);
        if (ok) {
          clipboard = null;
          selectedId = src.id;
          notify?.({ title: 'Moved item', message: src.name, level: 'success' });
        } else {
          notify?.({ title: 'Move blocked', message: 'Cannot move a folder into itself.', level: 'warning' });
        }
      }
      render();
    });

    container.querySelector('[data-fe-move]')?.addEventListener('click', async () => {
      const node = selectedId ? vfs.getNode(selectedId) : null;
      if (!node) return;
      const excluded = new Set([node.id, ...(node.type === 'folder' ? vfs.getDescendantIds(node.id) : [])]);
      const targets = vfs.getAll().filter((n) => n.type === 'folder' && !n.trashed && !excluded.has(n.id));
      const destId = await modal.show({
        title: `Move "${node.name}"`,
        bodyHtml: `
          <label class="text-sm text-secondary" for="fe-move-sel">Choose destination folder</label>
          <select id="fe-move-sel" class="dd-select">
            ${targets.map((t) => `<option value="${t.id}" ${t.id === node.parentId ? 'selected' : ''}>${escapeHtml(vfs.getBreadcrumbs(t.id).map((c) => c.name).join(' / '))}</option>`).join('')}
          </select>
        `,
        actions: [
          { label: 'Cancel', value: null },
          { label: 'Move Here', variant: 'primary', onClick: (r) => r.querySelector('#fe-move-sel')?.value || null }
        ]
      });
      if (!destId) return;
      if (vfs.move(node.id, destId)) {
        selectedId = null;
        notify?.({ title: 'Item moved', message: node.name, level: 'success' });
        render();
      }
    });

    container.querySelector('[data-fe-delete]')?.addEventListener('click', () => {
      const node = selectedId ? vfs.getNode(selectedId) : null;
      if (!node) return;
      vfs.moveToTrash(node.id);
      selectedId = null;
      notify?.({ title: 'Moved to Recycle Bin', message: node.name, level: 'info' });
      render();
    });

    container.querySelector('[data-fe-restore]')?.addEventListener('click', () => {
      const node = selectedId ? vfs.getNode(selectedId) : null;
      if (!node) return;
      vfs.restoreFromTrash(node.id);
      selectedId = null;
      notify?.({ title: 'Item restored', message: node.name, level: 'success' });
      render();
    });

    container.querySelector('[data-fe-perm-del]')?.addEventListener('click', async () => {
      const node = selectedId ? vfs.getNode(selectedId) : null;
      if (!node) return;
      const ok = await modal.confirm({
        title: 'Delete Permanently?',
        message: `Remove "${node.name}" permanently from virtual storage? This cannot be undone.`,
        confirmLabel: 'Delete',
        danger: true
      });
      if (!ok) return;
      vfs.deletePermanently(node.id);
      selectedId = null;
      render();
    });

    container.querySelector('[data-fe-empty]')?.addEventListener('click', async () => {
      const ok = await modal.confirm({
        title: 'Empty Recycle Bin?',
        message: 'Permanently delete all items in the virtual Recycle Bin?',
        confirmLabel: 'Empty Bin',
        danger: true
      });
      if (!ok) return;
      vfs.emptyTrash();
      selectedId = null;
      notify?.({ title: 'Recycle Bin emptied', level: 'success' });
      render();
    });
  }

  render();

  return {
    onPayload(next) {
      if (next?.openFileId) editingFileId = next.openFileId;
      if (next?.folderId) { currentFolderId = next.folderId; inTrash = false; }
      render();
    }
  };
}
