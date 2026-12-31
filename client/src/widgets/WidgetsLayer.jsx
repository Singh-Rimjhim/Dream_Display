import React, { useState } from 'react';
import { clamp } from '../core/dom.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from '../components/Icon.jsx';
import { ClockWidget } from './ClockWidget.jsx';
import { CalendarWidget } from './CalendarWidget.jsx';
import { ChecklistWidget } from './ChecklistWidget.jsx';
import { QuickNotesWidget } from './QuickNotesWidget.jsx';
import { FocusWidget } from './FocusWidget.jsx';
import { MusicWidget } from './MusicWidget.jsx';
import { WeatherWidget } from './WeatherWidget.jsx';

export const WIDGET_CATALOG = [
  { id: 'clock', title: 'Digital Clock', icon: 'clock', defaultOffset: { right: 22, top: 22 }, Component: ClockWidget },
  { id: 'calendar', title: 'Calendar', icon: 'calendar', defaultOffset: { right: 22, top: 148 }, Component: CalendarWidget },
  { id: 'checklist', title: 'Daily Checklist', icon: 'check-square', defaultOffset: { right: 22, top: 386 }, Component: ChecklistWidget },
  { id: 'quickNotes', title: 'Quick Notes', icon: 'notebook', defaultOffset: { right: 290, top: 22 }, Component: QuickNotesWidget },
  { id: 'focus', title: 'Focus Timer', icon: 'timer', defaultOffset: { right: 290, top: 198 }, Component: FocusWidget },
  { id: 'music', title: 'Music Controls', icon: 'music', defaultOffset: { right: 290, top: 356 }, Component: MusicWidget },
  { id: 'weather', title: 'Weather', icon: 'cloud-sun', defaultOffset: { right: 290, top: 492 }, Component: WeatherWidget }
];

export function WidgetsLayer() {
  const { prefs, updatePrefs } = useDesktop();
  const [draggingId, setDraggingId] = useState(null);
  const [dragPos, setDragPos] = useState({});

  if (prefs.showWidgets === false) return <section id="widgets-layer" className="widgets-layer" aria-label="Desktop widgets" />;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const states = prefs.widgetStates || {};

  const startDrag = (e, meta, currentX, currentY) => {
    if (e.button !== 0 || e.target.closest('button')) return;
    const widgetEl = e.currentTarget.closest('.dd-widget');
    const startX = e.clientX;
    const startY = e.clientY;
    let latest = { x: currentX, y: currentY };
    setDraggingId(meta.id);

    const onMove = (ev) => {
      const w = widgetEl?.offsetWidth || 248;
      const nx = clamp(currentX + (ev.clientX - startX), 8, Math.max(8, window.innerWidth - w - 8));
      const ny = clamp(currentY + (ev.clientY - startY), 8, Math.max(8, window.innerHeight - 90));
      latest = { x: nx, y: ny };
      setDragPos((prev) => ({ ...prev, [meta.id]: latest }));
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setDraggingId(null);
      setDragPos((prev) => {
        const next = { ...prev };
        delete next[meta.id];
        return next;
      });
      const current = prefs.widgetStates?.[meta.id] || { visible: true };
      updatePrefs({
        widgetStates: {
          [meta.id]: { ...current, x: Math.round(latest.x), y: Math.round(latest.y) }
        }
      });
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <section id="widgets-layer" className="widgets-layer" aria-label="Desktop widgets">
      {WIDGET_CATALOG.map((meta) => {
        const ws = states[meta.id];
        if (!ws || !ws.visible) return null;
        const defaultX = Math.max(18, vw - 248 - (meta.defaultOffset.right || 22));
        const defaultY = clamp(meta.defaultOffset.top || 22, 16, Math.max(16, vh - 210));
        const baseX = typeof ws.x === 'number' ? clamp(ws.x, 8, Math.max(8, vw - 256)) : defaultX;
        const baseY = typeof ws.y === 'number' ? clamp(ws.y, 8, Math.max(8, vh - 120)) : defaultY;
        const pos = dragPos[meta.id] || { x: baseX, y: baseY };
        const WidgetComponent = meta.Component;

        return (
          <article
            key={meta.id}
            className={`dd-widget${draggingId === meta.id ? ' is-dragging' : ''}`}
            data-widget-id={meta.id}
            aria-label={`${meta.title} widget`}
            style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
          >
            <header className="dd-widget-header" onPointerDown={(e) => startDrag(e, meta, pos.x, pos.y)}>
              <span className="dd-widget-title">
                <Icon name={meta.icon} size={13} />
                <span>{meta.title}</span>
              </span>
              <button
                type="button"
                className="dd-widget-close"
                title="Hide widget"
                aria-label={`Hide ${meta.title} widget`}
                onClick={(e) => {
                  e.stopPropagation();
                  updatePrefs({ widgetStates: { [meta.id]: { ...ws, visible: false } } });
                }}
              >
                <Icon name="x" size={12} />
              </button>
            </header>
            <div className="dd-widget-body">
              <WidgetComponent />
            </div>
          </article>
        );
      })}
    </section>
  );
}
