import React, { useState, useEffect, useRef, useCallback } from 'react';
import { formatBytes, formatDateTime, uid } from '../core/dom.js';
import { saveBlob, listBlobsByCategory, deleteBlob, isSupportedImageFile } from '../core/indexedDb.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from '../components/Icon.jsx';

export function GalleryApp() {
  const { modal, notify } = useDesktop();
  const [items, setItems] = useState([]);
  const [viewerIdx, setViewerIdx] = useState(-1);
  const [zoom, setZoom] = useState(1);
  const fileRef = useRef(null);
  const viewerRef = useRef(null);
  const urlsRef = useRef([]);

  const revokeAll = useCallback(() => {
    for (const u of urlsRef.current) URL.revokeObjectURL(u);
    urlsRef.current = [];
  }, []);

  const loadImages = useCallback(async () => {
    const records = await listBlobsByCategory('gallery');
    revokeAll();
    const mapped = records
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .map((rec) => {
        const url = URL.createObjectURL(rec.blob);
        urlsRef.current.push(url);
        return {
          id: rec.id,
          name: rec.name || rec.id,
          type: rec.type || 'image/*',
          size: rec.size || rec.blob?.size || 0,
          createdAt: rec.createdAt || Date.now(),
          url
        };
      });
    setItems(mapped);
  }, [revokeAll]);

  useEffect(() => {
    loadImages();
    return () => revokeAll();
  }, [loadImages, revokeAll]);

  useEffect(() => {
    if (viewerIdx >= 0) viewerRef.current?.focus();
  }, [viewerIdx]);

  if (viewerIdx >= 0 && viewerIdx < items.length) {
    const img = items[viewerIdx];
    return (
      <div
        ref={viewerRef}
        className="gal-viewer"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' && items.length > 1) { setViewerIdx((viewerIdx - 1 + items.length) % items.length); setZoom(1); }
          else if (e.key === 'ArrowRight' && items.length > 1) { setViewerIdx((viewerIdx + 1) % items.length); setZoom(1); }
          else if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(4, +(z + 0.25).toFixed(2)));
          else if (e.key === '-') setZoom((z) => Math.max(0.25, +(z - 0.25).toFixed(2)));
          else if (e.key === 'Escape') setViewerIdx(-1);
        }}
      >
        <div className="gal-bar">
          <button type="button" className="dd-btn dd-btn-sm" onClick={() => setViewerIdx(-1)}>
            <Icon name="chevron-left" size={14} />
            <span>Grid</span>
          </button>
          <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '13px', fontWeight: 600 }}>
            {img.name}
          </span>
          <span className="text-xs text-muted">{Math.round(zoom * 100)}% &middot; {formatBytes(img.size)}</span>
          <button type="button" className="dd-btn dd-btn-icon dd-btn-sm" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.25, +(z - 0.25).toFixed(2)))}>
            <Icon name="zoom-out" size={14} />
          </button>
          <button type="button" className="dd-btn dd-btn-icon dd-btn-sm" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(4, +(z + 0.25).toFixed(2)))}>
            <Icon name="zoom-in" size={14} />
          </button>
          <button type="button" className="dd-btn dd-btn-sm" onClick={() => setZoom(1)}>100%</button>
        </div>
        <div className="gal-stage">
          {items.length > 1 && (
            <button type="button" className="gal-nav-btn is-prev" aria-label="Previous image" onClick={() => { setViewerIdx((viewerIdx - 1 + items.length) % items.length); setZoom(1); }}>
              <Icon name="chevron-left" size={18} />
            </button>
          )}
          <img src={img.url} alt={img.name} style={{ transform: `scale(${zoom})` }} />
          {items.length > 1 && (
            <button type="button" className="gal-nav-btn is-next" aria-label="Next image" onClick={() => { setViewerIdx((viewerIdx + 1) % items.length); setZoom(1); }}>
              <Icon name="chevron-right" size={18} />
            </button>
          )}
        </div>
        <div className="fe-status">
          <span>{viewerIdx + 1} / {items.length} &middot; {img.type}</span>
          <span>Imported {formatDateTime(img.createdAt)}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="gal-root">
      <div className="gal-bar">
        <div>
          <strong>Gallery</strong>
          <span className="text-xs text-muted" style={{ marginLeft: '8px' }}>
            {items.length} image{items.length === 1 ? '' : 's'} stored locally
          </span>
        </div>
        <div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={async (e) => {
              const files = [...(e.target.files || [])];
              let imported = 0;
              let skipped = 0;
              for (const file of files) {
                if (!isSupportedImageFile(file)) { skipped += 1; continue; }
                const res = await saveBlob(uid('gal'), file, { name: file.name, type: file.type, category: 'gallery', createdAt: Date.now() });
                if (res.ok) imported += 1;
              }
              e.target.value = '';
              if (imported > 0) {
                notify({ title: 'Images imported', message: `Added ${imported} image${imported === 1 ? '' : 's'} to Gallery.`, level: 'success' });
                await loadImages();
              }
              if (skipped > 0) {
                notify({ title: 'Some files skipped', message: `${skipped} unsupported file(s) ignored.`, level: 'warning' });
              }
            }}
          />
          <button type="button" className="dd-btn dd-btn-sm dd-btn-primary" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={14} />
            <span>Import Images</span>
          </button>
        </div>
      </div>

      {items.length ? (
        <div className="gal-grid">
          {items.map((img, idx) => (
            <article
              key={img.id}
              className="gal-card"
              role="button"
              tabIndex={0}
              aria-label={`View ${img.name}`}
              onClick={() => { setViewerIdx(idx); setZoom(1); }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setViewerIdx(idx); setZoom(1); } }}
            >
              <img className="gal-thumb" src={img.url} alt={img.name} loading="lazy" />
              <div className="gal-card-meta">
                <span className="gal-card-name" title={img.name}>{img.name}</span>
                <button
                  type="button"
                  className="win-ctrl-btn"
                  style={{ width: '22px', height: '22px' }}
                  aria-label={`Delete ${img.name}`}
                  onClick={async (e) => {
                    e.stopPropagation();
                    const ok = await modal.confirm({
                      title: 'Remove Image?',
                      message: `Delete "${img.name}" from Gallery storage?`,
                      confirmLabel: 'Delete',
                      danger: true
                    });
                    if (!ok) return;
                    await deleteBlob(img.id);
                    URL.revokeObjectURL(img.url);
                    setItems((prev) => prev.filter((i) => i.id !== img.id));
                  }}
                >
                  <Icon name="trash" size={12} />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="dd-empty" style={{ flex: 1 }}>
          <Icon name="image" size={34} />
          <strong>No imported images</strong>
          <span>Import PNG, JPEG, WebP, GIF, or SVG images to browse and zoom offline.</span>
          <button type="button" className="dd-btn dd-btn-primary dd-btn-sm" onClick={() => fileRef.current?.click()}>
            Import Your First Image
          </button>
        </div>
      )}
    </div>
  );
}
