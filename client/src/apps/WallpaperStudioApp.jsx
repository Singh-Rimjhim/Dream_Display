import React, { useState, useRef } from 'react';
import { WALLPAPER_PRESETS } from '../core/wallpaperEngine.js';
import { saveBlob, deleteBlob, isSupportedImageFile } from '../core/indexedDb.js';
import { uid } from '../core/dom.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from '../components/Icon.jsx';

export function WallpaperStudioApp() {
  const { prefs, updatePrefs, notify } = useDesktop();
  const [draft, setDraft] = useState(() => structuredClone(prefs.wallpaper || { type: 'preset', presetId: 'nebula', mode: 'particles' }));
  const [colorA, setColorA] = useState('#1e1b4b');
  const [colorB, setColorB] = useState('#06b6d4');
  const [angle, setAngle] = useState(135);
  const [tab, setTab] = useState('all');
  const fileRef = useRef(null);

  const favs = new Set(prefs.favoriteWallpapers || []);
  const list = tab === 'favorites' ? WALLPAPER_PRESETS.filter((p) => favs.has(p.id)) : WALLPAPER_PRESETS;

  const previewStyle = (() => {
    if (draft.type === 'image' && draft.imageSrc) {
      return {
        backgroundImage: `url("${draft.imageSrc}")`,
        backgroundSize: draft.fit || 'cover',
        backgroundPosition: draft.position || 'center'
      };
    }
    if (draft.type === 'custom-gradient' && draft.customGradient) {
      return { background: draft.customGradient };
    }
    const preset = WALLPAPER_PRESETS.find((p) => p.id === draft.presetId) || WALLPAPER_PRESETS[0];
    return { background: preset.gradient };
  })();

  const previewLabel = draft.type === 'image'
    ? `Custom image (${draft.fit || 'cover'})`
    : draft.type === 'custom-gradient'
      ? `Custom gradient (${angle}deg)`
      : `${(WALLPAPER_PRESETS.find((p) => p.id === draft.presetId) || WALLPAPER_PRESETS[0]).name} · ${draft.mode || 'none'}`;

  return (
    <div className="ws-layout">
      <aside className="ws-sidebar">
        <div>
          <h3>Live Preview</h3>
          <p className="text-xs text-muted">Preview changes before applying.</p>
        </div>
        <div className="ws-preview" style={previewStyle}>
          <span className="ws-preview-tag">{previewLabel}</span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            className="dd-btn dd-btn-primary"
            style={{ flex: 1 }}
            onClick={() => {
              const toSave = { ...draft };
              if (toSave.type === 'image') toSave.imageSrc = null;
              updatePrefs({ wallpaper: toSave });
              notify({ title: 'Wallpaper applied', message: 'Your desktop background has been updated.', level: 'success' });
            }}
          >
            <Icon name="check" size={15} />
            <span>Apply</span>
          </button>
          <button
            type="button"
            className="dd-btn"
            title="Revert draft"
            onClick={() => setDraft(structuredClone(prefs.wallpaper || { type: 'preset', presetId: 'nebula', mode: 'particles' }))}
          >
            Reset
          </button>
        </div>

        <div className="dd-card" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span className="label-caps">Animated Effect</span>
          <select className="dd-select" value={draft.mode || 'none'} aria-label="Wallpaper animation effect" onChange={(e) => setDraft((d) => ({ ...d, mode: e.target.value }))}>
            <option value="none">None (Static)</option>
            <option value="particles">Floating Particles</option>
            <option value="starfield">Starfield</option>
            <option value="geometric">Abstract Geometric</option>
          </select>
        </div>

        <div className="dd-card" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span className="label-caps">Custom Gradient</span>
          <div className="ws-color-row">
            <label className="ws-color-field">Start<input type="color" value={colorA} onChange={(e) => setColorA(e.target.value)} /></label>
            <label className="ws-color-field">End<input type="color" value={colorB} onChange={(e) => setColorB(e.target.value)} /></label>
          </div>
          <label className="text-xs text-secondary">
            Angle: {angle}&deg;
            <input type="range" min={0} max={360} value={angle} style={{ width: '100%' }} onChange={(e) => setAngle(Number(e.target.value))} />
          </label>
          <button
            type="button"
            className="dd-btn dd-btn-sm"
            onClick={() => setDraft((d) => ({ ...d, type: 'custom-gradient', customGradient: `linear-gradient(${angle}deg, ${colorA} 0%, ${colorB} 100%)` }))}
          >
            Preview Gradient
          </button>
        </div>

        <div className="dd-card" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span className="label-caps">Custom Image</span>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              if (!isSupportedImageFile(file)) {
                notify({ title: 'Upload failed', message: 'Choose a PNG, JPEG, WebP, GIF, or SVG image.', level: 'error' });
                return;
              }
              if (file.size > 10 * 1024 * 1024) {
                notify({ title: 'Upload failed', message: 'Image must be 10 MB or smaller.', level: 'error' });
                return;
              }
              const id = uid('wpimg');
              const res = await saveBlob(id, file, { name: file.name, type: file.type, category: 'wallpaper' });
              if (res.ok) {
                setDraft((d) => ({ ...d, type: 'image', imageId: id, imageSrc: URL.createObjectURL(file), fit: d.fit || 'cover', position: d.position || 'center' }));
                notify({ title: 'Wallpaper uploaded', message: 'Click Apply to set it as your desktop background.', level: 'info' });
              } else {
                notify({ title: 'Upload failed', message: res.error || 'Could not save image.', level: 'error' });
              }
            }}
          />
          <button type="button" className="dd-btn dd-btn-sm" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={14} />
            <span>Upload Image</span>
          </button>
          {draft.type === 'image' && (
            <>
              <label className="text-xs text-secondary">
                Scaling
                <select className="dd-select" value={draft.fit || 'cover'} onChange={(e) => setDraft((d) => ({ ...d, fit: e.target.value }))}>
                  <option value="cover">Cover (Fill)</option>
                  <option value="contain">Contain (Fit)</option>
                  <option value="100% 100%">Stretch</option>
                  <option value="auto">Center Original</option>
                </select>
              </label>
              <label className="text-xs text-secondary">
                Position
                <select className="dd-select" value={draft.position || 'center'} onChange={(e) => setDraft((d) => ({ ...d, position: e.target.value }))}>
                  <option value="center">Center</option>
                  <option value="top">Top</option>
                  <option value="bottom">Bottom</option>
                  <option value="left">Left</option>
                  <option value="right">Right</option>
                </select>
              </label>
              <button
                type="button"
                className="dd-btn dd-btn-sm dd-btn-danger"
                onClick={async () => {
                  const oldId = prefs.wallpaper?.imageId;
                  if (oldId) await deleteBlob(oldId);
                  updatePrefs({ wallpaper: { type: 'preset', presetId: 'nebula', imageId: null, imageSrc: null, mode: 'particles' } });
                  setDraft((d) => ({ ...d, type: 'preset', presetId: 'nebula', imageId: null, imageSrc: null, mode: 'particles' }));
                }}
              >
                Remove Uploaded Image
              </button>
            </>
          )}
        </div>
      </aside>

      <section className="ws-main">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
          <h2>Wallpaper Presets</h2>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button type="button" className={`start-cat-pill${tab === 'all' ? ' is-active' : ''}`} onClick={() => setTab('all')}>All Presets</button>
            <button type="button" className={`start-cat-pill${tab === 'favorites' ? ' is-active' : ''}`} onClick={() => setTab('favorites')}>Favorites ({favs.size})</button>
          </div>
        </div>

        <div className="ws-grid">
          {list.length ? (
            list.map((p) => {
              const selected = draft.type === 'preset' && draft.presetId === p.id;
              const isFav = favs.has(p.id);
              return (
                <div
                  key={p.id}
                  className={`ws-card${selected ? ' is-selected' : ''}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Preview ${p.name}`}
                  onClick={() => setDraft((d) => ({ ...d, type: 'preset', presetId: p.id, mode: p.mode || 'none' }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setDraft((d) => ({ ...d, type: 'preset', presetId: p.id, mode: p.mode || 'none' }));
                    }
                  }}
                >
                  <div className="ws-card-thumb" style={{ background: p.gradient }} />
                  <div className="ws-card-meta">
                    <span>{p.name}</span>
                    <button
                      type="button"
                      className={`ws-fav-btn${isFav ? ' is-fav' : ''}`}
                      aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
                      onClick={(e) => {
                        e.stopPropagation();
                        const next = new Set(prefs.favoriteWallpapers || []);
                        if (next.has(p.id)) next.delete(p.id);
                        else next.add(p.id);
                        updatePrefs({ favoriteWallpapers: [...next] });
                      }}
                    >
                      <Icon name="heart" size={14} />
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="dd-empty" style={{ gridColumn: '1/-1' }}>
              <Icon name="heart" size={24} />
              <span>No favorite wallpapers saved yet.</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
