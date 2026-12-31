import React from 'react';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from './Icon.jsx';

export function ToastRegion() {
  const { toasts, dismissToast } = useDesktop();
  return (
    <div id="toast-region" className="toast-region" role="status" aria-live="polite" aria-atomic="false">
      {toasts.map((t) => (
        <div key={t.id} className={`toast is-${t.level || 'info'}`}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="toast-title">{t.title}</div>
            {t.message && <div className="toast-msg">{t.message}</div>}
          </div>
          <button
            type="button"
            className="win-ctrl-btn"
            style={{ width: '22px', height: '22px' }}
            aria-label="Dismiss notification"
            onClick={() => dismissToast(t.id)}
          >
            <Icon name="x" size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}
