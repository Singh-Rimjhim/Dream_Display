// Settings & Customization Engine Application
import { iconSvg } from '../ui/icons.js';
import { escapeHtml } from '../core/dom.js';
import { APP_REGISTRY } from '../core/appRegistry.js';
import { WIDGET_CATALOG } from '../core/widgetManager.js';
import { ACCENT_OPTIONS } from '../ui/quickSettings.js';

const TABS = [
  { id: 'appearance', label: 'Appearance', icon: 'palette' },
  { id: 'desktop', label: 'Desktop & Dock', icon: 'layout' },
  { id: 'widgets', label: 'Widgets', icon: 'grid' },
  { id: 'startup', label: 'Startup Apps', icon: 'play' },
  { id: 'shortcuts', label: 'Shortcuts', icon: 'keyboard' },
  { id: 'data', label: 'Data & Backup', icon: 'save' }
];

export const KEYBOARD_SHORTCUTS = [
  ['Global search', 'Ctrl + K'],
  ['Toggle application launcher', 'Alt + Space / Ctrl + Esc'],
  ['Minimize / restore all windows', 'Alt + D'],
  ['Close focused window', 'Alt + W'],
  ['Cycle open windows', 'Alt + Tab'],
  ['Navigate desktop icons', 'Arrow Keys + Enter'],
  ['Close active menu or modal', 'Escape'],
  ['Save virtual text file', 'Ctrl + S']
];

export function mountSettings(container, ctx = {}) {
  const {
    getPrefs,
    onUpdatePrefs,
    onResetPrefs,
    onResetIcons,
    onOpenApp,
    onExportBackup,
    onImportBackup,
    onClearAllData,
    modal,
    notify
  } = ctx;

  let activeTab = 'appearance';

  function render() {
    const prefs = getPrefs();
    container.innerHTML = `
      <div class="set-layout">
        <nav class="set-nav" aria-label="Settings sections">
          ${TABS.map((t) => `
            <button type="button" class="set-nav-btn${t.id === activeTab ? ' is-active' : ''}" data-set-tab="${t.id}">
              ${iconSvg(t.icon, 16)}
              <span>${escapeHtml(t.label)}</span>
            </button>
          `).join('')}
        </nav>
        <section class="set-main">
          ${renderTab(prefs)}
        </section>
      </div>
    `;
    bindEvents(prefs);
  }

  function renderTab(prefs) {
    if (activeTab === 'appearance') {
      return `
        <h2>Appearance</h2>
        <div class="set-row">
          <div class="set-row-info"><span class="set-row-title">Theme</span><span class="set-row-desc">Switch between dark glassmorphism and light frosted UI.</span></div>
          <select class="dd-select" style="width:130px" data-set-theme aria-label="Desktop theme">
            <option value="dark" ${prefs.theme !== 'light' ? 'selected' : ''}>Dark</option>
            <option value="light" ${prefs.theme === 'light' ? 'selected' : ''}>Light</option>
          </select>
        </div>

        <div class="set-row" style="flex-direction:column;align-items:stretch">
          <div class="set-row-info"><span class="set-row-title">Accent Color</span><span class="set-row-desc">Choose a preset or pick a custom brand accent.</span></div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:6px">
            ${ACCENT_OPTIONS.map((a) => `
              <button type="button" class="accent-swatch${prefs.accent === a.id && !prefs.customAccent ? ' is-active' : ''}" data-set-accent="${a.id}" style="background:linear-gradient(135deg,${a.color},${a.color2})" title="${escapeHtml(a.label)}" aria-label="${escapeHtml(a.label)} accent"></button>
            `).join('')}
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--text-secondary)">
              Custom:
              <input type="color" data-set-custom-accent value="${prefs.customAccent || '#8b5cf6'}" style="width:32px;height:26px;border:1px solid var(--border-subtle);border-radius:6px;background:transparent;cursor:pointer" />
            </label>
          </div>
        </div>

        <div class="set-row">
          <div class="set-row-info"><span class="set-row-title">Window Style</span><span class="set-row-desc">Adjust glass blur and border softness across windows.</span></div>
          <select class="dd-select" style="width:150px" data-set-winstyle aria-label="Window style">
            <option value="glass" ${prefs.windowStyle === 'glass' ? 'selected' : ''}>Frosted Glass</option>
            <option value="ultra-glass" ${prefs.windowStyle === 'ultra-glass' ? 'selected' : ''}>Ultra Glass</option>
            <option value="crisp" ${prefs.windowStyle === 'crisp' ? 'selected' : ''}>Crisp Corners</option>
            <option value="solid" ${prefs.windowStyle === 'solid' ? 'selected' : ''}>Solid Surface</option>
          </select>
        </div>

        <div class="set-row">
          <div class="set-row-info"><span class="set-row-title">Wallpaper</span><span class="set-row-desc">Customize gradients, particles, starfield, or uploaded images.</span></div>
          <button type="button" class="dd-btn dd-btn-sm dd-btn-primary" data-set-open-ws>${iconSvg('palette', 14)}<span>Wallpaper Studio</span></button>
        </div>

        <div class="set-row">
          <div class="set-row-info"><span class="set-row-title">Glass Opacity (${Math.round((prefs.glassOpacity ?? 0.74) * 100)}%)</span><span class="set-row-desc">Tune window surface opacity for readability.</span></div>
          <input type="range" min="0.45" max="0.96" step="0.02" value="${prefs.glassOpacity ?? 0.74}" data-set-opacity style="width:150px" aria-label="Window opacity" />
        </div>

        <div class="set-row">
          <div class="set-row-info"><span class="set-row-title">Reduced Motion</span><span class="set-row-desc">Disable wallpaper loops and minimize UI transitions.</span></div>
          <label class="dd-switch">
            <input type="checkbox" data-set-reduced ${prefs.reducedMotion || prefs.animations === false ? 'checked' : ''} />
            <span class="dd-switch-slider"></span>
          </label>
        </div>

        <div class="set-row">
          <div class="set-row-info"><span class="set-row-title">Animation Intensity (${Math.round((prefs.animationIntensity ?? 1) * 100)}%)</span><span class="set-row-desc">Speed multiplier for animated wallpaper canvases.</span></div>
          <input type="range" min="0.3" max="2" step="0.1" value="${prefs.animationIntensity ?? 1}" data-set-intensity style="width:150px" aria-label="Animation intensity" />
        </div>
      `;
    }

    if (activeTab === 'desktop') {
      return `
        <h2>Desktop &amp; Dock</h2>
        <div class="set-row">
          <div class="set-row-info"><span class="set-row-title">Icon Style</span><span class="set-row-desc">Visual styling for desktop app icons.</span></div>
          <select class="dd-select" style="width:140px" data-set-iconstyle aria-label="Icon style">
            <option value="glass" ${prefs.iconStyle === 'glass' ? 'selected' : ''}>Glass</option>
            <option value="neon" ${prefs.iconStyle === 'neon' ? 'selected' : ''}>Neon Outline</option>
            <option value="solid" ${prefs.iconStyle === 'solid' ? 'selected' : ''}>Solid Gradient</option>
            <option value="minimal" ${prefs.iconStyle === 'minimal' ? 'selected' : ''}>Minimal</option>
          </select>
        </div>

        <div class="set-row">
          <div class="set-row-info"><span class="set-row-title">Icon Size (${prefs.iconSize || 76}px)</span><span class="set-row-desc">Adjust desktop shortcut dimensions.</span></div>
          <input type="range" min="58" max="100" step="2" value="${prefs.iconSize || 76}" data-set-iconsize style="width:150px" aria-label="Desktop icon size" />
        </div>

        <div class="set-row">
          <div class="set-row-info"><span class="set-row-title">Grid Snapping</span><span class="set-row-desc">Align dragged desktop icons to an even grid.</span></div>
          <label class="dd-switch">
            <input type="checkbox" data-set-snap ${prefs.gridSnap !== false ? 'checked' : ''} />
            <span class="dd-switch-slider"></span>
          </label>
        </div>

        <div class="set-row">
          <div class="set-row-info"><span class="set-row-title">Dock Position</span><span class="set-row-desc">Move the taskbar/dock to the bottom, top, or left edge.</span></div>
          <select class="dd-select" style="width:140px" data-set-dock aria-label="Dock position">
            <option value="bottom" ${prefs.dockPosition === 'bottom' ? 'selected' : ''}>Bottom</option>
            <option value="top" ${prefs.dockPosition === 'top' ? 'selected' : ''}>Top</option>
            <option value="left" ${prefs.dockPosition === 'left' ? 'selected' : ''}>Left</option>
          </select>
        </div>

        <div class="set-row">
          <div class="set-row-info"><span class="set-row-title">Reset Icon Layout</span><span class="set-row-desc">Restore all desktop icons to their default positions.</span></div>
          <button type="button" class="dd-btn dd-btn-sm" data-set-reset-icons>Reset Layout</button>
        </div>
      `;
    }

    if (activeTab === 'widgets') {
      const states = prefs.widgetStates || {};
      return `
        <h2>Desktop Widgets</h2>
        <div class="set-row">
          <div class="set-row-info"><span class="set-row-title">Show Widgets Layer</span><span class="set-row-desc">Toggle all floating widgets on the desktop.</span></div>
          <label class="dd-switch">
            <input type="checkbox" data-set-allwidgets ${prefs.showWidgets !== false ? 'checked' : ''} />
            <span class="dd-switch-slider"></span>
          </label>
        </div>
        ${WIDGET_CATALOG.map((w) => `
          <div class="set-row">
            <div class="set-row-info"><span class="set-row-title">${escapeHtml(w.title)}</span><span class="set-row-desc">Drag widget header on desktop to reposition.</span></div>
            <label class="dd-switch">
              <input type="checkbox" data-set-widget="${w.id}" ${states[w.id]?.visible ? 'checked' : ''} />
              <span class="dd-switch-slider"></span>
            </label>
          </div>
        `).join('')}
      `;
    }

    if (activeTab === 'startup') {
      const chosen = new Set(prefs.startupApps || []);
      return `
        <h2>Startup Applications</h2>
        <p class="text-sm text-muted">Selected apps will open automatically when Dream Desktop loads.</p>
        ${APP_REGISTRY.map((app) => `
          <div class="set-row">
            <div class="set-row-info"><span class="set-row-title">${escapeHtml(app.title)}</span><span class="set-row-desc">${escapeHtml(app.description)}</span></div>
            <label class="dd-switch">
              <input type="checkbox" data-set-startup="${app.id}" ${chosen.has(app.id) ? 'checked' : ''} />
              <span class="dd-switch-slider"></span>
            </label>
          </div>
        `).join('')}
      `;
    }

    if (activeTab === 'shortcuts') {
      return `
        <h2>Keyboard Shortcuts</h2>
        <div class="dd-card">
          <div class="set-shortcut-list">
            ${KEYBOARD_SHORTCUTS.map(([desc, keys]) => `<span>${escapeHtml(desc)}</span><kbd class="kbd">${escapeHtml(keys)}</kbd>`).join('')}
          </div>
        </div>
      `;
    }

    return `
      <h2>Data &amp; Backup</h2>
      <div class="set-row">
        <div class="set-row-info"><span class="set-row-title">Export Workspace JSON</span><span class="set-row-desc">Download preferences, virtual files, notes, events, checklist, and focus history.</span></div>
        <button type="button" class="dd-btn dd-btn-sm dd-btn-primary" data-set-export>${iconSvg('download', 14)}<span>Export JSON</span></button>
      </div>
      <div class="set-row">
        <div class="set-row-info"><span class="set-row-title">Import Workspace JSON</span><span class="set-row-desc">Restore a validated Dream Desktop JSON backup file.</span></div>
        <div>
          <input type="file" accept="application/json,.json" data-set-import-file hidden />
          <button type="button" class="dd-btn dd-btn-sm" data-set-import>${iconSvg('upload', 14)}<span>Import JSON</span></button>
        </div>
      </div>
      <div class="set-row">
        <div class="set-row-info"><span class="set-row-title">Reset Preferences</span><span class="set-row-desc">Restore default theme, wallpaper, dock, and widget preferences.</span></div>
        <button type="button" class="dd-btn dd-btn-sm" data-set-reset-prefs>${iconSvg('rotate-ccw', 14)}<span>Reset Prefs</span></button>
      </div>
      <div class="set-row">
        <div class="set-row-info"><span class="set-row-title">Clear All Local Data</span><span class="set-row-desc">Erase all saved Dream Desktop data from LocalStorage and reload.</span></div>
        <button type="button" class="dd-btn dd-btn-sm dd-btn-danger" data-set-clear-all>${iconSvg('trash', 14)}<span>Clear Data</span></button>
      </div>
    `;
  }

  function bindEvents(prefs) {
    container.querySelectorAll('[data-set-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { activeTab = btn.dataset.setTab; render(); });
    });

    container.querySelector('[data-set-theme]')?.addEventListener('change', (e) => {
      onUpdatePrefs?.({ theme: e.target.value });
    });
    container.querySelectorAll('[data-set-accent]').forEach((btn) => {
      btn.addEventListener('click', () => {
        onUpdatePrefs?.({ accent: btn.dataset.setAccent, customAccent: null });
        render();
      });
    });
    container.querySelector('[data-set-custom-accent]')?.addEventListener('input', (e) => {
      onUpdatePrefs?.({ customAccent: e.target.value });
    });
    container.querySelector('[data-set-winstyle]')?.addEventListener('change', (e) => {
      onUpdatePrefs?.({ windowStyle: e.target.value });
    });
    container.querySelector('[data-set-open-ws]')?.addEventListener('click', () => onOpenApp?.('wallpaper-studio'));
    container.querySelector('[data-set-opacity]')?.addEventListener('input', (e) => {
      onUpdatePrefs?.({ glassOpacity: Number(e.target.value) });
    });
    container.querySelector('[data-set-reduced]')?.addEventListener('change', (e) => {
      onUpdatePrefs?.({ reducedMotion: e.target.checked, animations: !e.target.checked });
    });
    container.querySelector('[data-set-intensity]')?.addEventListener('input', (e) => {
      onUpdatePrefs?.({ animationIntensity: Number(e.target.value) });
    });

    container.querySelector('[data-set-iconstyle]')?.addEventListener('change', (e) => {
      onUpdatePrefs?.({ iconStyle: e.target.value });
    });
    container.querySelector('[data-set-iconsize]')?.addEventListener('input', (e) => {
      onUpdatePrefs?.({ iconSize: Number(e.target.value) });
    });
    container.querySelector('[data-set-snap]')?.addEventListener('change', (e) => {
      onUpdatePrefs?.({ gridSnap: e.target.checked });
    });
    container.querySelector('[data-set-dock]')?.addEventListener('change', (e) => {
      onUpdatePrefs?.({ dockPosition: e.target.value });
    });
    container.querySelector('[data-set-reset-icons]')?.addEventListener('click', () => {
      onResetIcons?.();
      notify?.({ title: 'Icon layout reset', level: 'success' });
    });

    container.querySelector('[data-set-allwidgets]')?.addEventListener('change', (e) => {
      onUpdatePrefs?.({ showWidgets: e.target.checked });
    });
    container.querySelectorAll('[data-set-widget]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const id = cb.dataset.setWidget;
        const curr = getPrefs().widgetStates?.[id] || { visible: false, x: null, y: null };
        onUpdatePrefs?.({ widgetStates: { [id]: { ...curr, visible: cb.checked } } });
      });
    });

    container.querySelectorAll('[data-set-startup]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const id = cb.dataset.setStartup;
        const set = new Set(getPrefs().startupApps || []);
        if (cb.checked) set.add(id);
        else set.delete(id);
        onUpdatePrefs?.({ startupApps: [...set] });
      });
    });

    container.querySelector('[data-set-export]')?.addEventListener('click', () => onExportBackup?.());
    const importFile = container.querySelector('[data-set-import-file]');
    container.querySelector('[data-set-import]')?.addEventListener('click', () => importFile?.click());
    importFile?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      await onImportBackup?.(file);
      importFile.value = '';
      render();
    });

    container.querySelector('[data-set-reset-prefs]')?.addEventListener('click', async () => {
      const ok = await modal.confirm({
        title: 'Reset Preferences?',
        message: 'Restore default theme, accent, dock position, wallpaper, and widget visibility? Your files, notes, and events will remain safe.',
        confirmLabel: 'Reset Preferences',
        danger: true
      });
      if (!ok) return;
      onResetPrefs?.();
      notify?.({ title: 'Preferences reset', level: 'success' });
      render();
    });

    container.querySelector('[data-set-clear-all]')?.addEventListener('click', async () => {
      const ok = await modal.confirm({
        title: 'Erase All Local Data?',
        message: 'This removes saved preferences, virtual files, notes, events, and focus history from this browser.',
        confirmLabel: 'Erase Everything',
        danger: true
      });
      if (!ok) return;
      onClearAllData?.();
    });
  }

  render();
}
