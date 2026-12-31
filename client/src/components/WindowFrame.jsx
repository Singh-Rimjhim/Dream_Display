import React, { useState } from 'react';
import { clamp } from '../core/dom.js';
import { getWorkArea } from '../core/constants.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from './Icon.jsx';

const RESIZE_DIRS = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

export function WindowFrame({ win, isFocused, children }) {
  const { prefs, focusWindow, minimizeWindow, toggleMaximizeWindow, closeWindow, updateWindowBounds } = useDesktop();
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);

  const handleHeaderPointerDown = (e) => {
    if (e.button !== 0 || e.target.closest('.dd-window-controls')) return;
    if (win.maximized) return;
    focusWindow(win.id);
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = win.x;
    const origY = win.y;
    setDragging(true);

    const onMove = (ev) => {
      const work = getWorkArea(prefs.dockPosition || 'bottom');
      const nextX = clamp(origX + (ev.clientX - startX), work.x - win.width + 100, work.x + work.width - 100);
      const nextY = clamp(origY + (ev.clientY - startY), work.y, work.y + work.height - 40);
      updateWindowBounds(win.id, { x: nextX, y: nextY });
    };

    const onUp = () => {
      setDragging(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleResizePointerDown = (e, dir) => {
    if (e.button !== 0 || win.maximized) return;
    e.stopPropagation();
    focusWindow(win.id);
    const startX = e.clientX;
    const startY = e.clientY;
    const orig = { x: win.x, y: win.y, w: win.width, h: win.height };
    setResizing(true);

    const onMove = (ev) => {
      const work = getWorkArea(prefs.dockPosition || 'bottom');
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      let { x, y, w, h } = orig;

      if (dir.includes('e')) w = clamp(orig.w + dx, win.minWidth, work.x + work.width - orig.x);
      if (dir.includes('s')) h = clamp(orig.h + dy, win.minHeight, work.y + work.height - orig.y);
      if (dir.includes('w')) {
        const maxW = orig.x + orig.w - work.x;
        w = clamp(orig.w - dx, win.minWidth, maxW);
        x = orig.x + (orig.w - w);
      }
      if (dir.includes('n')) {
        const maxH = orig.y + orig.h - work.y;
        h = clamp(orig.h - dy, win.minHeight, maxH);
        y = orig.y + (orig.h - h);
      }

      updateWindowBounds(win.id, { x, y, width: w, height: h });
    };

    const onUp = () => {
      setResizing(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const className = [
    'dd-window',
    isFocused && !win.minimized ? 'is-focused' : '',
    win.minimized ? 'is-minimized' : '',
    win.maximized ? 'is-maximized' : '',
    dragging ? 'is-dragging' : '',
    resizing ? 'is-resizing' : ''
  ].filter(Boolean).join(' ');

  return (
    <section
      id={win.id}
      className={className}
      data-app-id={win.appId}
      role="dialog"
      aria-label={win.title}
      aria-hidden={win.minimized ? 'true' : undefined}
      style={{
        left: `${win.x}px`,
        top: `${win.y}px`,
        width: `${win.width}px`,
        height: `${win.height}px`,
        zIndex: win.zIndex,
        '--icon-tint': win.tint
      }}
      onPointerDown={() => { if (!isFocused) focusWindow(win.id); }}
    >
      <header
        className="dd-window-header"
        onDoubleClick={(e) => {
          if (e.target.closest('.dd-window-controls')) return;
          toggleMaximizeWindow(win.id);
        }}
        onPointerDown={handleHeaderPointerDown}
      >
        <div className="dd-window-title-group">
          <span className="dd-window-icon"><Icon name={win.icon} size={16} /></span>
          <span className="dd-window-title">{win.title}</span>
        </div>
        <div className="dd-window-controls">
          <button
            type="button"
            className="win-ctrl-btn"
            title="Minimize"
            aria-label={`Minimize ${win.title}`}
            onClick={(e) => { e.stopPropagation(); minimizeWindow(win.id); }}
          >
            <Icon name="minus" size={14} />
          </button>
          <button
            type="button"
            className="win-ctrl-btn"
            title={win.maximized ? 'Restore' : 'Maximize'}
            aria-label={`${win.maximized ? 'Restore' : 'Maximize'} ${win.title}`}
            onClick={(e) => { e.stopPropagation(); toggleMaximizeWindow(win.id); }}
          >
            <Icon name={win.maximized ? 'copy-win' : 'square'} size={12} />
          </button>
          <button
            type="button"
            className="win-ctrl-btn is-close"
            title="Close (Alt+W)"
            aria-label={`Close ${win.title}`}
            onClick={(e) => { e.stopPropagation(); closeWindow(win.id); }}
          >
            <Icon name="x" size={14} />
          </button>
        </div>
      </header>
      <div className="dd-window-body">{children}</div>
      {RESIZE_DIRS.map((dir) => (
        <div
          key={dir}
          className={`win-resize-handle win-resize-${dir}`}
          aria-hidden="true"
          onPointerDown={(e) => handleResizePointerDown(e, dir)}
        />
      ))}
    </section>
  );
}
