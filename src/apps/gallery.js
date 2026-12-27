// Image Gallery Application — IndexedDB persistence, thumbnails, zoom & keyboard navigation
import { iconSvg } from '../ui/icons.js';
import { escapeHtml, formatBytes, formatDateTime, uid } from '../core/dom.js';
import { saveBlob, listBlobsByCategory, deleteBlob, isSupportedImageFile } from '../core/indexedDb.js';

export function mountGallery(container, ctx = {}) {
  const { modal, notify } = ctx;
  let items = []; // { id, name, type, size, createdAt, url }
  let viewerIdx = -1;
  let zoom = 1;
  let disposed = false;

  function revokeAll() {
    for (const item of items) {
      if (item.url) URL.revokeObjectURL(item.url);
    }
    items = [];
  }

  async function loadImages() {
    const records = await listBlobsByCategory('gallery');
    if (disposed) return;
    revokeAll();
    items = records
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .map((rec) => ({
        id: rec.id,
        name: rec.name || rec.id,
        type: rec.type || 'image/*',
        size: rec.size || rec.blob?.size || 0,
        createdAt: rec.createdAt || Date.now(),
        url: URL.createObjectURL(rec.blob)
      }));
    render();
  }

  function render() {
    if (disposed) return;
    if (viewerIdx >= 0 && viewerIdx < items.length) {
      renderViewer();
      return;
    }

    container.innerHTML = `
      <div class="gal-root">
        <div class="gal-bar">
          <div>
            <strong>Gallery</strong>
            <span class="text-xs text-muted" style="margin-left:8px">${items.length} image${items.length === 1 ? '' : 's'} stored locally</span>
          </div>
          <div>
            <input type="file" accept="image/*" multiple data-gal-file hidden />
            <button type="button" class="dd-btn dd-btn-sm dd-btn-primary" data-gal-import>${iconSvg('upload', 14)}<span>Import Images</span></button>
          </div>
        </div>
        ${items.length
          ? `<div class="gal-grid">
              ${items.map((img, idx) => `
                <article class="gal-card" data-gal-open="${idx}" role="button" tabindex="0" aria-label="View ${escapeHtml(img.name)}">
                  <img class="gal-thumb" src="${img.url}" alt="${escapeHtml(img.name)}" loading="lazy" />
                  <div class="gal-card-meta">
                    <span class="gal-card-name" title="${escapeHtml(img.name)}">${escapeHtml(img.name)}</span>
                    <button type="button" class="win-ctrl-btn" style="width:22px;height:22px" data-gal-del="${img.id}" aria-label="Delete ${escapeHtml(img.name)}">${iconSvg('trash', 12)}</button>
                  </div>
                </article>
              `).join('')}
            </div>`
          : `<div class="dd-empty" style="flex:1">${iconSvg('image', 34)}<strong>No imported images</strong><span>Import PNG, JPEG, WebP, GIF, or SVG images to browse and zoom offline.</span><button type="button" class="dd-btn dd-btn-primary dd-btn-sm" data-gal-import>Import Your First Image</button></div>`
        }
      </div>
    `;

    const fileInput = container.querySelector('[data-gal-file]');
    container.querySelectorAll('[data-gal-import]').forEach((btn) => {
      btn.addEventListener('click', () => fileInput?.click());
    });
    fileInput?.addEventListener('change', async (e) => {
      const files = [...(e.target.files || [])];
      let imported = 0;
      let skipped = 0;
      for (const file of files) {
        if (!isSupportedImageFile(file)) { skipped += 1; continue; }
        const id = uid('gal');
        const res = await saveBlob(id, file, { name: file.name, type: file.type, category: 'gallery', createdAt: Date.now() });
        if (res.ok) imported += 1;
      }
      fileInput.value = '';
      if (imported > 0) {
        notify?.({ title: 'Images imported', message: `Added ${imported} image${imported === 1 ? '' : 's'} to Gallery.`, level: 'success' });
        await loadImages();
      }
      if (skipped > 0) {
        notify?.({ title: 'Some files skipped', message: `${skipped} unsupported file(s) ignored.`, level: 'warning' });
      }
    });

    container.querySelectorAll('[data-gal-open]').forEach((card) => {
      const open = () => { viewerIdx = Number(card.dataset.galOpen); zoom = 1; render(); };
      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-gal-del]')) return;
        open();
      });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
      });
    });

    container.querySelectorAll('[data-gal-del]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = btn.dataset.galDel;
        const target = items.find((i) => i.id === id);
        if (!target) return;
        const ok = await modal.confirm({
          title: 'Remove Image?',
          message: `Delete "${target.name}" from Gallery storage?`,
          confirmLabel: 'Delete',
          danger: true
        });
        if (!ok) return;
        await deleteBlob(id);
        URL.revokeObjectURL(target.url);
        items = items.filter((i) => i.id !== id);
        render();
      });
    });
  }

  function renderViewer() {
    const img = items[viewerIdx];
    container.innerHTML = `
      <div class="gal-viewer" tabindex="0">
        <div class="gal-bar">
          <button type="button" class="dd-btn dd-btn-sm" data-gal-back>${iconSvg('chevron-left', 14)}<span>Grid</span></button>
          <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:600">${escapeHtml(img.name)}</span>
          <span class="text-xs text-muted">${Math.round(zoom * 100)}% &middot; ${formatBytes(img.size)}</span>
          <button type="button" class="dd-btn dd-btn-icon dd-btn-sm" data-gal-out aria-label="Zoom out">${iconSvg('zoom-out', 14)}</button>
          <button type="button" class="dd-btn dd-btn-icon dd-btn-sm" data-gal-in aria-label="Zoom in">${iconSvg('zoom-in', 14)}</button>
          <button type="button" class="dd-btn dd-btn-sm" data-gal-reset>100%</button>
        </div>
        <div class="gal-stage">
          ${items.length > 1 ? `<button type="button" class="gal-nav-btn is-prev" data-gal-prev aria-label="Previous image">${iconSvg('chevron-left', 18)}</button>` : ''}
          <img src="${img.url}" alt="${escapeHtml(img.name)}" style="transform:scale(${zoom})" />
          ${items.length > 1 ? `<button type="button" class="gal-nav-btn is-next" data-gal-next aria-label="Next image">${iconSvg('chevron-right', 18)}</button>` : ''}
        </div>
        <div class="fe-status">
          <span>${viewerIdx + 1} / ${items.length} &middot; ${escapeHtml(img.type)}</span>
          <span>Imported ${formatDateTime(img.createdAt)}</span>
        </div>
      </div>
    `;

    const viewer = container.querySelector('.gal-viewer');
    container.querySelector('[data-gal-back]')?.addEventListener('click', () => { viewerIdx = -1; render(); });
    container.querySelector('[data-gal-in]')?.addEventListener('click', () => { zoom = Math.min(4, +(zoom + 0.25).toFixed(2)); renderViewer(); });
    container.querySelector('[data-gal-out]')?.addEventListener('click', () => { zoom = Math.max(0.25, +(zoom - 0.25).toFixed(2)); renderViewer(); });
    container.querySelector('[data-gal-reset]')?.addEventListener('click', () => { zoom = 1; renderViewer(); });
    container.querySelector('[data-gal-prev]')?.addEventListener('click', () => { viewerIdx = (viewerIdx - 1 + items.length) % items.length; zoom = 1; renderViewer(); });
    container.querySelector('[data-gal-next]')?.addEventListener('click', () => { viewerIdx = (viewerIdx + 1) % items.length; zoom = 1; renderViewer(); });

    viewer?.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' && items.length > 1) { viewerIdx = (viewerIdx - 1 + items.length) % items.length; zoom = 1; renderViewer(); }
      else if (e.key === 'ArrowRight' && items.length > 1) { viewerIdx = (viewerIdx + 1) % items.length; zoom = 1; renderViewer(); }
      else if (e.key === '+' || e.key === '=') { zoom = Math.min(4, +(zoom + 0.25).toFixed(2)); renderViewer(); }
      else if (e.key === '-') { zoom = Math.max(0.25, +(zoom - 0.25).toFixed(2)); renderViewer(); }
      else if (e.key === 'Escape') { viewerIdx = -1; render(); }
    });
    viewer?.focus();
  }

  loadImages();

  return () => {
    disposed = true;
    revokeAll();
  };
}
