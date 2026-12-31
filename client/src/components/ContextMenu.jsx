import React, { useEffect, useRef, useLayoutEffect, useState } from 'react';
import { clamp } from '../core/dom.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from './Icon.jsx';

export function ContextMenu() {
  const { contextMenu, closeContextMenu } = useDesktop();
  const menuRef = useRef(null);
  const [pos, setPos] = useState({ left: 0, top: 0 });

  useLayoutEffect(() => {
    if (!contextMenu || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    setPos({
      left: clamp(contextMenu.x, 8, Math.max(8, window.innerWidth - rect.width - 8)),
      top: clamp(contextMenu.y, 8, Math.max(8, window.innerHeight - rect.height - 8))
    });
    const first = menuRef.current.querySelector('.context-menu-item:not(:disabled)');
    first?.focus();
  }, [contextMenu]);

  useEffect(() => {
    if (!contextMenu) return undefined;
    const onResize = () => closeContextMenu();
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeContextMenu();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const items = [...(menuRef.current?.querySelectorAll('.context-menu-item:not(:disabled)') || [])];
        if (!items.length) return;
        const idx = items.indexOf(document.activeElement);
        const next = e.key === 'ArrowDown'
          ? items[(idx + 1) % items.length]
          : items[(idx - 1 + items.length) % items.length];
        next?.focus();
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
    };
  }, [contextMenu, closeContextMenu]);

  if (!contextMenu || !contextMenu.items?.length) return null;

  return (
    <div
      id="context-menu"
      ref={menuRef}
      className="context-menu"
      role="menu"
      aria-label="Context menu"
      style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
    >
      {contextMenu.items.map((item, idx) => {
        if (item.type === 'separator') {
          return <div key={`sep-${idx}`} className="context-menu-sep" role="separator" />;
        }
        if (item.type === 'label') {
          return <div key={`lbl-${idx}`} className="context-menu-label">{item.label}</div>;
        }
        return (
          <button
            key={`${item.label}-${idx}`}
            type="button"
            className={`context-menu-item${item.danger ? ' is-danger' : ''}`}
            role="menuitem"
            disabled={item.disabled}
            onClick={() => {
              closeContextMenu();
              item.action?.();
            }}
          >
            {item.icon ? <Icon name={item.icon} size={15} /> : <span style={{ width: '15px' }} />}
            <span>{item.label}</span>
            {item.shortcut && <span className="cm-shortcut">{item.shortcut}</span>}
          </button>
        );
      })}
    </div>
  );
}
