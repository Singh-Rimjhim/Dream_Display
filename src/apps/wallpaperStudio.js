// Wallpaper Studio Application — live preview, presets, custom gradient, favorites & upload hook
import { iconSvg } from '../ui/icons.js';
import { escapeHtml } from '../core/dom.js';
import { WALLPAPER_PRESETS } from '../core/wallpaperEngine.js';

export function mountWallpaperStudio(container, ctx = {}) {
  const { getPrefs, onUpdatePrefs, onUploadImage, onRemoveImage, notify } = ctx;
  let draft = structuredClone(getPrefs().wallpaper || { type: 'preset', presetId: 'nebula', mode: 'particles' });
  let colorA = '#1e1b4b';
  let colorB = '#06b6d4';
  let angle = 135;
  let tab = 'all';

  function computeCustomGradient() {
    return `linear-gradient(${angle}deg, ${colorA} 0%, ${colorB} 100%)`;
  }

  function getPreviewStyle() {
    if (draft.type === 'image' && draft.imageSrc) {
      return `background-image:url('${draft.imageSrc.replace(/'/g, "\\'")}');background-size:${draft.fit || 'cover'};background-position:${draft.position || 'center'}`;
    }
    if (draft.type === 'custom-gradient' && draft.customGradient) {
      return `background:${draft.customGradient}`;
    }
    const preset = WALLPAPER_PRESETS.find((p) => p.id === draft.presetId) || WALLPAPER_PRESETS[0];
    return `background:${preset.gradient}`;
  }

  function render() {
    const prefs = getPrefs();
    const favs = new Set(prefs.favoriteWallpapers || []);
    const list = tab === 'favorites'
      ? WALLPAPER_PRESETS.filter((p) => favs.has(p.id))
      : WALLPAPER_PRESETS;

    const previewLabel = draft.type === 'image'
      ? `Custom image (${draft.fit || 'cover'})`
      : draft.type === 'custom-gradient'
        ? `Custom gradient (${angle}deg)`
        : `${(WALLPAPER_PRESETS.find((p) => p.id === draft.presetId) || WALLPAPER_PRESETS[0]).name} · ${draft.mode || 'none'}`;

    container.innerHTML = `
      <div class="ws-layout">
        <aside class="ws-sidebar">
          <div>
            <h3>Live Preview</h3>
            <p class="text-xs text-muted">Preview changes before applying.</p>
          </div>
          <div class="ws-preview" style="${getPreviewStyle()}">
            <span class="ws-preview-tag">${escapeHtml(previewLabel)}</span>
          </div>
          <div style="display:flex;gap:8px">
            <button type="button" class="dd-btn dd-btn-primary" style="flex:1" data-ws-apply>${iconSvg('check', 15)}<span>Apply</span></button>
            <button type="button" class="dd-btn" data-ws-reset title="Revert draft">Reset</button>
          </div>

          <div class="dd-card" style="display:flex;flex-direction:column;gap:8px">
            <span class="label-caps">Animated Effect</span>
            <select class="dd-select" data-ws-mode aria-label="Wallpaper animation effect">
              <option value="none" ${draft.mode === 'none' ? 'selected' : ''}>None (Static)</option>
              <option value="particles" ${draft.mode === 'particles' ? 'selected' : ''}>Floating Particles</option>
              <option value="starfield" ${draft.mode === 'starfield' ? 'selected' : ''}>Starfield</option>
              <option value="geometric" ${draft.mode === 'geometric' ? 'selected' : ''}>Abstract Geometric</option>
            </select>
          </div>

          <div class="dd-card" style="display:flex;flex-direction:column;gap:8px">
            <span class="label-caps">Custom Gradient</span>
            <div class="ws-color-row">
              <label class="ws-color-field">Start<input type="color" data-ws-c1 value="${colorA}" /></label>
              <label class="ws-color-field">End<input type="color" data-ws-c2 value="${colorB}" /></label>
            </div>
            <label class="text-xs text-secondary">Angle: <span data-ws-angle-lbl>${angle}</span>&deg;
              <input type="range" min="0" max="360" value="${angle}" data-ws-angle style="width:100%" />
            </label>
            <button type="button" class="dd-btn dd-btn-sm" data-ws-use-grad>Preview Gradient</button>
          </div>

          <div class="dd-card" style="display:flex;flex-direction:column;gap:8px">
            <span class="label-caps">Custom Image</span>
            <input type="file" accept="image/*" data-ws-file hidden />
            <button type="button" class="dd-btn dd-btn-sm" data-ws-upload>${iconSvg('upload', 14)}<span>Upload Image</span></button>
            ${draft.type === 'image' ? `
              <label class="text-xs text-secondary">Scaling
                <select class="dd-select" data-ws-fit>
                  <option value="cover" ${draft.fit === 'cover' ? 'selected' : ''}>Cover (Fill)</option>
                  <option value="contain" ${draft.fit === 'contain' ? 'selected' : ''}>Contain (Fit)</option>
                  <option value="100% 100%" ${draft.fit === '100% 100%' ? 'selected' : ''}>Stretch</option>
                  <option value="auto" ${draft.fit === 'auto' ? 'selected' : ''}>Center Original</option>
                </select>
              </label>
              <label class="text-xs text-secondary">Position
                <select class="dd-select" data-ws-pos>
                  <option value="center" ${draft.position === 'center' ? 'selected' : ''}>Center</option>
                  <option value="top" ${draft.position === 'top' ? 'selected' : ''}>Top</option>
                  <option value="bottom" ${draft.position === 'bottom' ? 'selected' : ''}>Bottom</option>
                  <option value="left" ${draft.position === 'left' ? 'selected' : ''}>Left</option>
                  <option value="right" ${draft.position === 'right' ? 'selected' : ''}>Right</option>
                </select>
              </label>
              <button type="button" class="dd-btn dd-btn-sm dd-btn-danger" data-ws-clear-img>Remove Uploaded Image</button>
            ` : ''}
          </div>
        </aside>

        <section class="ws-main">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <h2>Wallpaper Presets</h2>
            <div style="display:flex;gap:6px">
              <button type="button" class="start-cat-pill${tab === 'all' ? ' is-active' : ''}" data-ws-tab="all">All Presets</button>
              <button type="button" class="start-cat-pill${tab === 'favorites' ? ' is-active' : ''}" data-ws-tab="favorites">Favorites (${favs.size})</button>
            </div>
          </div>

          <div class="ws-grid">
            ${list.length
              ? list.map((p) => {
                const selected = draft.type === 'preset' && draft.presetId === p.id;
                const isFav = favs.has(p.id);
                return `
                  <div class="ws-card${selected ? ' is-selected' : ''}" data-ws-preset="${p.id}" role="button" tabindex="0" aria-label="Preview ${escapeHtml(p.name)}">
                    <div class="ws-card-thumb" style="background:${p.gradient}"></div>
                    <div class="ws-card-meta">
                      <span>${escapeHtml(p.name)}</span>
                      <button type="button" class="ws-fav-btn${isFav ? ' is-fav' : ''}" data-ws-fav="${p.id}" aria-label="${isFav ? 'Remove from favorites' : 'Save to favorites'}">${iconSvg('heart', 14)}</button>
                    </div>
                  </div>
                `;
              }).join('')
              : `<div class="dd-empty" style="grid-column:1/-1">${iconSvg('heart', 24)}<span>No favorite wallpapers saved yet.</span></div>`
            }
          </div>
        </section>
      </div>
    `;

    bindEvents();
  }

  function bindEvents() {
    container.querySelectorAll('[data-ws-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { tab = btn.dataset.wsTab; render(); });
    });

    container.querySelectorAll('[data-ws-preset]').forEach((card) => {
      const pick = () => {
        const preset = WALLPAPER_PRESETS.find((p) => p.id === card.dataset.wsPreset);
        if (!preset) return;
        draft = { ...draft, type: 'preset', presetId: preset.id, mode: preset.mode || 'none' };
        render();
      };
      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-ws-fav]')) return;
        pick();
      });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); }
      });
    });

    container.querySelectorAll('[data-ws-fav]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.wsFav;
        const curr = new Set(getPrefs().favoriteWallpapers || []);
        if (curr.has(id)) curr.delete(id);
        else curr.add(id);
        onUpdatePrefs?.({ favoriteWallpapers: [...curr] });
        render();
      });
    });

    container.querySelector('[data-ws-mode]')?.addEventListener('change', (e) => {
      draft.mode = e.target.value;
      render();
    });

    container.querySelector('[data-ws-c1]')?.addEventListener('input', (e) => { colorA = e.target.value; });
    container.querySelector('[data-ws-c2]')?.addEventListener('input', (e) => { colorB = e.target.value; });
    container.querySelector('[data-ws-angle]')?.addEventListener('input', (e) => {
      angle = Number(e.target.value);
      const lbl = container.querySelector('[data-ws-angle-lbl]');
      if (lbl) lbl.textContent = String(angle);
    });
    container.querySelector('[data-ws-use-grad]')?.addEventListener('click', () => {
      draft = { ...draft, type: 'custom-gradient', customGradient: computeCustomGradient() };
      render();
    });

    const fileInput = container.querySelector('[data-ws-file]');
    container.querySelector('[data-ws-upload]')?.addEventListener('click', () => fileInput?.click());
    fileInput?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file || !onUploadImage) return;
      const res = await onUploadImage(file);
      if (res?.ok) {
        draft = { ...draft, type: 'image', imageId: res.id, imageSrc: res.url, fit: draft.fit || 'cover', position: draft.position || 'center' };
        render();
        notify?.({ title: 'Wallpaper uploaded', message: 'Click Apply to set it as your desktop background.', level: 'info' });
      } else {
        notify?.({ title: 'Upload failed', message: res?.error || 'Unsupported image file.', level: 'error' });
      }
      fileInput.value = '';
    });

    container.querySelector('[data-ws-fit]')?.addEventListener('change', (e) => { draft.fit = e.target.value; render(); });
    container.querySelector('[data-ws-pos]')?.addEventListener('change', (e) => { draft.position = e.target.value; render(); });
    container.querySelector('[data-ws-clear-img]')?.addEventListener('click', async () => {
      await onRemoveImage?.();
      draft = { ...draft, type: 'preset', presetId: 'nebula', imageId: null, imageSrc: null, mode: 'particles' };
      render();
    });

    container.querySelector('[data-ws-reset]')?.addEventListener('click', () => {
      draft = structuredClone(getPrefs().wallpaper || { type: 'preset', presetId: 'nebula', mode: 'particles' });
      render();
    });

    container.querySelector('[data-ws-apply]')?.addEventListener('click', () => {
      const toSave = { ...draft };
      // Never persist ephemeral blob URLs inside localStorage
      if (toSave.type === 'image') toSave.imageSrc = null;
      onUpdatePrefs?.({ wallpaper: toSave });
      notify?.({ title: 'Wallpaper applied', message: 'Your desktop background has been updated.', level: 'success' });
    });
  }

  render();
}
