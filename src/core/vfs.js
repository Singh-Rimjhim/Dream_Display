// Virtual Filesystem (VFS) Data Model — pure browser-local tree with Recycle Bin
import { uid } from './dom.js';
import { loadData, saveData } from './storage.js';

export const VFS_ROOT_ID = 'root';

export function createDefaultVfs() {
  const now = Date.now();
  return [
    { id: VFS_ROOT_ID, parentId: null, name: 'Dream Home', type: 'folder', createdAt: now, updatedAt: now, trashed: false },
    { id: 'fld_docs', parentId: VFS_ROOT_ID, name: 'Documents', type: 'folder', createdAt: now, updatedAt: now, trashed: false },
    { id: 'fld_proj', parentId: VFS_ROOT_ID, name: 'Projects', type: 'folder', createdAt: now, updatedAt: now, trashed: false },
    { id: 'fld_notes', parentId: VFS_ROOT_ID, name: 'Notes Archive', type: 'folder', createdAt: now, updatedAt: now, trashed: false },
    {
      id: 'file_welcome',
      parentId: VFS_ROOT_ID,
      name: 'Welcome.txt',
      type: 'file',
      content:
        'Welcome to Dream Desktop!\n\nThis is a VIRTUAL filesystem stored locally in your browser (localStorage).\nIt does not access your real Windows files.\n\nTry creating folders, editing text files, copying, moving, or restoring items from the Recycle Bin.',
      createdAt: now,
      updatedAt: now,
      trashed: false
    },
    {
      id: 'file_shortcuts',
      parentId: 'fld_docs',
      name: 'Keyboard-Shortcuts.md',
      type: 'file',
      content:
        '# Dream Desktop Shortcuts\n\n- Ctrl+K: Open global search\n- Alt+Space / Ctrl+Esc: Toggle Start menu\n- Alt+D: Minimize / restore all windows\n- Alt+W: Close focused window\n- Escape: Close menus / modals / overlays\n- Arrow Keys + Enter: Navigate desktop icons',
      createdAt: now,
      updatedAt: now,
      trashed: false
    },
    {
      id: 'file_roadmap',
      parentId: 'fld_proj',
      name: 'Workspace-Ideas.txt',
      type: 'file',
      content: '1. Customize wallpaper in Wallpaper Studio\n2. Enable Focus Timer widget\n3. Export a JSON backup from Settings',
      createdAt: now,
      updatedAt: now,
      trashed: false
    }
  ];
}

export class VirtualFileSystem {
  constructor(initialNodes = null) {
    const stored = initialNodes || loadData('vfs', null);
    const sanitized = Array.isArray(stored)
      ? stored.filter((n) => n && typeof n.id === 'string' && typeof n.name === 'string' && (n.type === 'folder' || n.type === 'file'))
      : [];
    this.nodes = sanitized.some((n) => n.id === VFS_ROOT_ID)
      ? sanitized
      : createDefaultVfs();
  }

  persist() {
    return saveData('vfs', this.nodes);
  }

  getAll() {
    return this.nodes;
  }

  getNode(id) {
    return this.nodes.find((n) => n.id === id) || null;
  }

  getChildren(parentId, { includeTrashed = false } = {}) {
    return this.nodes.filter((n) => n.parentId === parentId && (includeTrashed || !n.trashed));
  }

  getTrashed() {
    return this.nodes.filter((n) => n.trashed && n.id !== VFS_ROOT_ID);
  }

  getBreadcrumbs(folderId) {
    const trail = [];
    let current = this.getNode(folderId);
    const guard = new Set();
    while (current && !guard.has(current.id)) {
      guard.add(current.id);
      trail.unshift(current);
      current = current.parentId ? this.getNode(current.parentId) : null;
    }
    return trail;
  }

  getDescendantIds(folderId) {
    const ids = [];
    const stack = [folderId];
    while (stack.length) {
      const curr = stack.pop();
      for (const node of this.nodes) {
        if (node.parentId === curr && !ids.includes(node.id)) {
          ids.push(node.id);
          if (node.type === 'folder') stack.push(node.id);
        }
      }
    }
    return ids;
  }

  uniqueName(parentId, desiredName, excludeId = null) {
    const clean = String(desiredName || 'Untitled').trim() || 'Untitled';
    const siblings = new Set(
      this.getChildren(parentId).filter((n) => n.id !== excludeId).map((n) => n.name.toLowerCase())
    );
    if (!siblings.has(clean.toLowerCase())) return clean;
    const dot = clean.lastIndexOf('.');
    const base = dot > 0 ? clean.slice(0, dot) : clean;
    const ext = dot > 0 ? clean.slice(dot) : '';
    let i = 2;
    while (siblings.has(`${base} (${i})${ext}`.toLowerCase())) i += 1;
    return `${base} (${i})${ext}`;
  }

  createFolder(parentId, name = 'New Folder') {
    if (!this.getNode(parentId)) return null;
    const now = Date.now();
    const node = {
      id: uid('fld'),
      parentId,
      name: this.uniqueName(parentId, name),
      type: 'folder',
      createdAt: now,
      updatedAt: now,
      trashed: false
    };
    this.nodes.push(node);
    this.persist();
    return node;
  }

  createFile(parentId, name = 'New File.txt', content = '') {
    if (!this.getNode(parentId)) return null;
    const now = Date.now();
    const node = {
      id: uid('file'),
      parentId,
      name: this.uniqueName(parentId, name),
      type: 'file',
      content: String(content || ''),
      createdAt: now,
      updatedAt: now,
      trashed: false
    };
    this.nodes.push(node);
    this.persist();
    return node;
  }

  rename(id, newName) {
    const node = this.getNode(id);
    if (!node || id === VFS_ROOT_ID) return null;
    const trimmed = String(newName || '').trim();
    if (!trimmed) return null;
    node.name = this.uniqueName(node.parentId, trimmed, id);
    node.updatedAt = Date.now();
    this.persist();
    return node;
  }

  updateFileContent(id, content) {
    const node = this.getNode(id);
    if (!node || node.type !== 'file') return null;
    node.content = String(content ?? '');
    node.updatedAt = Date.now();
    this.persist();
    return node;
  }

  move(id, targetParentId) {
    const node = this.getNode(id);
    const target = this.getNode(targetParentId);
    if (!node || !target || target.type !== 'folder' || id === VFS_ROOT_ID || id === targetParentId) {
      return false;
    }
    if (node.type === 'folder' && this.getDescendantIds(id).includes(targetParentId)) {
      return false; // Prevent circular move into own descendant
    }
    node.parentId = targetParentId;
    node.name = this.uniqueName(targetParentId, node.name, id);
    node.updatedAt = Date.now();
    this.persist();
    return true;
  }

  copy(id, targetParentId) {
    const source = this.getNode(id);
    const target = this.getNode(targetParentId);
    if (!source || !target || target.type !== 'folder' || id === VFS_ROOT_ID) return null;
    const cloneTree = (node, newParentId, isRootCopy) => {
      const now = Date.now();
      const desired = isRootCopy && node.parentId === newParentId
        ? `${node.name.replace(/(\.[^.]+)?$/, '')} - Copy${node.name.match(/\.[^.]+$/)?.[0] || ''}`
        : node.name;
      const copyNode = {
        ...node,
        id: uid(node.type === 'folder' ? 'fld' : 'file'),
        parentId: newParentId,
        name: this.uniqueName(newParentId, desired),
        createdAt: now,
        updatedAt: now,
        trashed: false
      };
      this.nodes.push(copyNode);
      if (node.type === 'folder') {
        for (const child of this.getChildren(node.id)) {
          cloneTree(child, copyNode.id, false);
        }
      }
      return copyNode;
    };
    const rootCopy = cloneTree(source, targetParentId, true);
    this.persist();
    return rootCopy;
  }

  moveToTrash(id) {
    const node = this.getNode(id);
    if (!node || id === VFS_ROOT_ID) return false;
    const now = Date.now();
    node.trashed = true;
    node.trashedAt = now;
    node.originalParentId = node.parentId;
    for (const did of this.getDescendantIds(id)) {
      const d = this.getNode(did);
      if (d) { d.trashed = true; d.trashedAt = now; }
    }
    this.persist();
    return true;
  }

  restoreFromTrash(id) {
    const node = this.getNode(id);
    if (!node || !node.trashed) return false;
    const parent = node.originalParentId ? this.getNode(node.originalParentId) : this.getNode(node.parentId);
    if (!parent || parent.trashed) {
      node.parentId = VFS_ROOT_ID;
    } else {
      node.parentId = parent.id;
    }
    node.trashed = false;
    delete node.trashedAt;
    node.name = this.uniqueName(node.parentId, node.name, node.id);
    for (const did of this.getDescendantIds(id)) {
      const d = this.getNode(did);
      if (d) { d.trashed = false; delete d.trashedAt; }
    }
    this.persist();
    return true;
  }

  deletePermanently(id) {
    if (id === VFS_ROOT_ID) return false;
    const toRemove = new Set([id, ...this.getDescendantIds(id)]);
    this.nodes = this.nodes.filter((n) => !toRemove.has(n.id));
    this.persist();
    return true;
  }

  emptyTrash() {
    this.nodes = this.nodes.filter((n) => !n.trashed || n.id === VFS_ROOT_ID);
    this.persist();
  }

  getNodeSize(node) {
    if (!node) return 0;
    if (node.type === 'file') return new TextEncoder().encode(node.content || '').length;
    return this.getDescendantIds(node.id).reduce((sum, did) => {
      const d = this.getNode(did);
      return sum + (d && d.type === 'file' ? new TextEncoder().encode(d.content || '').length : 0);
    }, 0);
  }

  search(query, { parentId = null } = {}) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return [];
    const scope = parentId ? new Set(this.getDescendantIds(parentId)) : null;
    return this.nodes.filter((n) => {
      if (n.id === VFS_ROOT_ID || n.trashed) return false;
      if (scope && !scope.has(n.id)) return false;
      return n.name.toLowerCase().includes(q) || (n.content || '').toLowerCase().includes(q);
    });
  }

  replaceAll(nodes) {
    if (!Array.isArray(nodes) || !nodes.some((n) => n.id === VFS_ROOT_ID)) return false;
    this.nodes = nodes;
    this.persist();
    return true;
  }
}
