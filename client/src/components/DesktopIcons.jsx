import React, { useState, useRef, useMemo } from 'react';
import { getDesktopApps } from '../core/appRegistry.js';
import { clamp } from '../core/dom.js';
import { computeDefaultIconPositions } from '../core/constants.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from './Icon.jsx';

export function DesktopIcons() {
  const { prefs, updatePrefs, openApp, openContextMenu, resetIconLayout, setOpenPanel } = useDesktop();
  const apps = useMemo(() => getDesktopApps(), []);
  const layerRef = useRef(null);
  const btnRefs = useRef(new Map());

  const [selected, setSelected] = useState(() => new Set());
  const [draggingId, setDraggingId] = useState(null);
  const [dragPos, setDragPos] = useState({});
  const [marquee, setMarquee] = useState(null);
  const lastFocusedRef = useRef(null);

  const cellSize = Math.max(84, (Number(prefs.iconSize) || 76) + 24);
  const defaults = useMemo(
    () => computeDefaultIconPositions(apps, typeof window !== 'undefined' ? window.innerHeight : 720, cellSize, 18),
    [apps, cellSize]
  );

  const getPos = (appId) => {
    if (dragPos[appId]) return dragPos[appId];
    return prefs.desktopIconPositions?.[appId] || defaults[appId] || { x: 18, y: 18 };
  };

  const snapAllToGrid = () => {
    const pad = 18;
    const layerW = layerRef.current?.clientWidth || window.innerWidth;
    const layerH = layerRef.current?.clientHeight || window.innerHeight;
    const nextPositions = {};
    for (const app of apps) {
      const p = getPos(app.id);
      const el = btnRefs.current.get(app.id);
      const w = el?.offsetWidth || cellSize;
      const h = el?.offsetHeight || cellSize;
      nextPositions[app.id] = {
        x: Math.round(clamp(pad + Math.round((p.x - pad) / cellSize) * cellSize, 12, Math.max(16, layerW - w - 12))),
        y: Math.round(clamp(pad + Math.round((p.y - pad) / cellSize) * cellSize, 12, Math.max(16, layerH - h - 76)))
      };
    }
    updatePrefs({ desktopIconPositions: nextPositions });
  };

  const moveFocus = (direction) => {
    const ids = apps.map((a) => a.id);
    if (!ids.length) return;
    const currentId = lastFocusedRef.current || ids[0];
    const currentEl = btnRefs.current.get(currentId);
    if (!currentEl) {
      setSelected(new Set([ids[0]]));
      btnRefs.current.get(ids[0])?.focus();
      return;
    }
    const cRect = currentEl.getBoundingClientRect();
    const cx = cRect.left + cRect.width / 2;
    const cy = cRect.top + cRect.height / 2;
    let bestId = null;
    let bestScore = Infinity;

    for (const app of apps) {
      if (app.id === currentId) continue;
      const el = btnRefs.current.get(app.id);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const dx = r.left + r.width / 2 - cx;
      const dy = r.top + r.height / 2 - cy;
      let valid = false;
      let score = Infinity;
      if (direction === 'ArrowRight' && dx > 12) { valid = true; score = dx + Math.abs(dy) * 2.2; }
      if (direction === 'ArrowLeft' && dx < -12) { valid = true; score = -dx + Math.abs(dy) * 2.2; }
      if (direction === 'ArrowDown' && dy > 12) { valid = true; score = dy + Math.abs(dx) * 2.2; }
      if (direction === 'ArrowUp' && dy < -12) { valid = true; score = -dy + Math.abs(dx) * 2.2; }
      if (valid && score < bestScore) { bestScore = score; bestId = app.id; }
    }

    if (!bestId) {
      const idx = ids.indexOf(currentId);
      const step = direction === 'ArrowRight' || direction === 'ArrowDown' ? 1 : -1;
      bestId = ids[(idx + step + ids.length) % ids.length];
    }
    lastFocusedRef.current = bestId;
    setSelected(new Set([bestId]));
    btnRefs.current.get(bestId)?.focus();
  };

  const handleLayerPointerDown = (e) => {
    if (e.button !== 0 || e.target !== layerRef.current) return;
    const startX = e.clientX;
    const startY = e.clientY;
    let active = false;

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!active && Math.hypot(dx, dy) < 6) return;
      active = true;
      const x = Math.min(startX, ev.clientX);
      const y = Math.min(startY, ev.clientY);
      const w = Math.abs(dx);
      const h = Math.abs(dy);
      setMarquee({ x, y, w, h });
      const box = { left: x, top: y, right: x + w, bottom: y + h };
      const hits = new Set();
      for (const app of apps) {
        const el = btnRefs.current.get(app.id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (!(r.right < box.left || r.left > box.right || r.bottom < box.top || r.top > box.bottom)) {
          hits.add(app.id);
        }
      }
      setSelected(hits);
    };

    const onUp = () => {
      setMarquee(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleIconPointerDown = (e, app) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const origin = getPos(app.id);
    const el = btnRefs.current.get(app.id);
    let dragging = false;
    let latest = origin;

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!dragging && Math.hypot(dx, dy) < 5) return;
      if (!dragging) {
        dragging = true;
        setDraggingId(app.id);
        setSelected(new Set([app.id]));
      }
      const maxX = Math.max(16, (layerRef.current?.clientWidth || window.innerWidth) - (el?.offsetWidth || cellSize) - 12);
      const maxY = Math.max(16, (layerRef.current?.clientHeight || window.innerHeight) - (el?.offsetHeight || cellSize) - 76);
      latest = { x: clamp(origin.x + dx, 12, maxX), y: clamp(origin.y + dy, 12, maxY) };
      setDragPos((prev) => ({ ...prev, [app.id]: latest }));
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (!dragging) return;
      let finalX = latest.x;
      let finalY = latest.y;
      if (prefs.gridSnap !== false) {
        const pad = 18;
        finalX = pad + Math.round((finalX - pad) / cellSize) * cellSize;
        finalY = pad + Math.round((finalY - pad) / cellSize) * cellSize;
      }
      const maxX = Math.max(16, (layerRef.current?.clientWidth || window.innerWidth) - (el?.offsetWidth || cellSize) - 12);
      const maxY = Math.max(16, (layerRef.current?.clientHeight || window.innerHeight) - (el?.offsetHeight || cellSize) - 76);
      finalX = Math.round(clamp(finalX, 12, maxX));
      finalY = Math.round(clamp(finalY, 12, maxY));
      setDraggingId(null);
      setDragPos((prev) => {
        const copy = { ...prev };
        delete copy[app.id];
        return copy;
      });
      updatePrefs({
        desktopIconPositions: {
          ...(prefs.desktopIconPositions || {}),
          [app.id]: { x: finalX, y: finalY }
        }
      });
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleDesktopContextMenu = (e) => {
    if (e.target.closest('.desktop-icon')) return;
    e.preventDefault();
    openContextMenu(e.clientX, e.clientY, [
      { type: 'label', label: 'Dream Desktop' },
      { label: 'Open Search', icon: 'search', shortcut: 'Ctrl+K', action: () => setOpenPanel('search') },
      { label: 'Wallpaper Studio', icon: 'palette', action: () => openApp('wallpaper-studio') },
      { label: 'New Text Note', icon: 'notebook', action: () => openApp('notes') },
      { label: 'Open Terminal Simulator', icon: 'terminal', action: () => openApp('terminal') },
      { type: 'separator' },
      {
        label: prefs.theme === 'light' ? 'Switch to Dark Theme' : 'Switch to Light Theme',
        icon: prefs.theme === 'light' ? 'moon' : 'sun',
        action: () => updatePrefs({ theme: prefs.theme === 'light' ? 'dark' : 'light' })
      },
      {
        label: prefs.showWidgets !== false ? 'Hide Desktop Widgets' : 'Show Desktop Widgets',
        icon: 'layout',
        action: () => updatePrefs({ showWidgets: prefs.showWidgets === false })
      },
      { label: 'Snap Icons to Grid', icon: 'grid', action: snapAllToGrid },
      { label: 'Reset Icon Layout', icon: 'rotate-ccw', action: resetIconLayout },
      { type: 'separator' },
      { label: 'Settings', icon: 'settings', action: () => openApp('settings') }
    ]);
  };

  const handleKeyDown = (e) => {
    const targetBtn = e.target.closest('.desktop-icon');
    if (e.key === 'Enter' && targetBtn) {
      e.preventDefault();
      openApp(targetBtn.dataset.appId);
    } else if (e.key === ' ' && targetBtn) {
      e.preventDefault();
      const id = targetBtn.dataset.appId;
      setSelected((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    } else if (['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      moveFocus(e.key);
    } else if (e.key === 'Escape') {
      setSelected(new Set());
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a' && e.target === layerRef.current) {
      e.preventDefault();
      setSelected(new Set(apps.map((a) => a.id)));
    }
  };

  return (
    <>
      <main
        id="icons-layer"
        ref={layerRef}
        className="icons-layer"
        aria-label="Desktop icons"
        tabIndex={-1}
        onClick={(e) => { if (e.target === layerRef.current) setSelected(new Set()); }}
        onPointerDown={handleLayerPointerDown}
        onContextMenu={handleDesktopContextMenu}
        onKeyDown={handleKeyDown}
      >
        {apps.map((app) => {
          const pos = getPos(app.id);
          const isSelected = selected.has(app.id);
          return (
            <button
              key={app.id}
              ref={(el) => {
                if (el) btnRefs.current.set(app.id, el);
                else btnRefs.current.delete(app.id);
              }}
              type="button"
              className={`desktop-icon${isSelected ? ' is-selected' : ''}${draggingId === app.id ? ' is-dragging' : ''}`}
              data-app-id={app.id}
              aria-label={`${app.title} application`}
              aria-selected={isSelected}
              style={{ left: `${pos.x}px`, top: `${pos.y}px`, '--icon-tint': app.tint }}
              onClick={(e) => {
                e.stopPropagation();
                if (e.ctrlKey || e.metaKey || e.shiftKey) {
                  setSelected((prev) => {
                    const next = new Set(prev);
                    if (next.has(app.id)) next.delete(app.id);
                    else next.add(app.id);
                    return next;
                  });
                } else {
                  setSelected(new Set([app.id]));
                }
              }}
              onFocus={() => { lastFocusedRef.current = app.id; }}
              onDoubleClick={(e) => { e.stopPropagation(); openApp(app.id); }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setSelected(new Set([app.id]));
                openContextMenu(e.clientX, e.clientY, [
                  { label: `Open ${app.title}`, icon: app.icon, action: () => openApp(app.id) },
                  { type: 'separator' },
                  { label: 'Reset Icon Layout', icon: 'rotate-ccw', action: resetIconLayout },
                  { label: 'Personalize', icon: 'palette', action: () => openApp('wallpaper-studio') }
                ]);
              }}
              onPointerDown={(e) => handleIconPointerDown(e, app)}
            >
              <span className="desktop-icon-glyph"><Icon name={app.icon} size={26} /></span>
              <span className="desktop-icon-label">{app.title}</span>
            </button>
          );
        })}
      </main>
      {marquee && (
        <div
          id="selection-marquee"
          className="selection-marquee"
          aria-hidden="true"
          style={{ left: `${marquee.x}px`, top: `${marquee.y}px`, width: `${marquee.w}px`, height: `${marquee.h}px` }}
        />
      )}
    </>
  );
}
