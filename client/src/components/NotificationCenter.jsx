import React, { useEffect } from 'react';
import { formatDateTime } from '../core/dom.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from './Icon.jsx';

export function NotificationCenter() {
  const { openPanel, setOpenPanel, notifications, dismissNotification, clearNotifications, markAllNotificationsRead } = useDesktop();
  const isOpen = openPanel === 'notif';

  useEffect(() => {
    if (isOpen) markAllNotificationsRead();
  }, [isOpen, markAllNotificationsRead]);

  if (!isOpen) return null;

  return (
    <aside id="notification-center" className="popover-panel notification-center" role="region" aria-label="Notification center">
      <div className="panel-header">
        <div>
          <h3>Notifications</h3>
          <span className="text-xs text-muted">{notifications.length} recent</span>
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          {notifications.length > 0 && (
            <button type="button" className="dd-btn dd-btn-sm" onClick={clearNotifications}>
              Clear all
            </button>
          )}
          <button type="button" className="dd-btn dd-btn-icon" aria-label="Close notifications" onClick={() => setOpenPanel(null)}>
            <Icon name="x" size={15} />
          </button>
        </div>
      </div>
      <div className="panel-body">
        {notifications.length ? (
          notifications.map((n) => (
            <article key={n.id} className="notif-item">
              <div className="notif-item-content">
                <div className="notif-item-title">{n.title}</div>
                {n.message && <div className="notif-item-msg">{n.message}</div>}
                <div className="notif-item-time">{formatDateTime(n.timestamp)}</div>
              </div>
              <button
                type="button"
                className="win-ctrl-btn"
                aria-label={`Dismiss ${n.title}`}
                onClick={() => dismissNotification(n.id)}
              >
                <Icon name="x" size={13} />
              </button>
            </article>
          ))
        ) : (
          <div className="dd-empty">
            <Icon name="bell" size={28} />
            <strong>All caught up</strong>
            <span>Notifications from apps will appear here.</span>
          </div>
        )}
      </div>
    </aside>
  );
}
