import React, { useState, useEffect, useRef } from 'react';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from './Icon.jsx';

export function ModalHost() {
  const { modalState, resolveModal } = useDesktop();
  const [promptVal, setPromptVal] = useState('');
  const [eventForm, setEventForm] = useState({ title: '', date: '', time: '', description: '' });
  const [moveDest, setMoveDest] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!modalState) return;
    if (modalState.type === 'prompt') {
      setPromptVal(modalState.value || '');
    } else if (modalState.type === 'event') {
      setEventForm({
        title: modalState.existing?.title || '',
        date: modalState.existing?.date || modalState.defaultDate || '',
        time: modalState.existing?.time || '',
        description: modalState.existing?.description || ''
      });
    } else if (modalState.type === 'move') {
      setMoveDest(modalState.initialId || modalState.targets?.[0]?.id || '');
    }
    setTimeout(() => inputRef.current?.focus(), 10);
  }, [modalState]);

  useEffect(() => {
    if (!modalState) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        resolveModal(modalState.type === 'confirm' ? false : null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalState, resolveModal]);

  if (!modalState) return null;

  const cancelValue = modalState.type === 'confirm' ? false : null;

  return (
    <div id="modal-root" className="modal-root" onClick={(e) => { if (e.target === e.currentTarget) resolveModal(cancelValue); }}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-label={modalState.title}>
        <div className="modal-header">
          <h3>{modalState.title}</h3>
          <button type="button" className="dd-btn dd-btn-icon" aria-label="Close dialog" onClick={() => resolveModal(cancelValue)}>
            <Icon name="x" size={16} />
          </button>
        </div>

        {modalState.type === 'confirm' && (
          <>
            <div className="modal-body">
              <p className="text-secondary">{modalState.message}</p>
            </div>
            <div className="modal-footer">
              <button type="button" className="dd-btn" onClick={() => resolveModal(false)}>Cancel</button>
              <button
                ref={inputRef}
                type="button"
                className={`dd-btn ${modalState.danger ? 'dd-btn-danger' : 'dd-btn-primary'}`}
                onClick={() => resolveModal(true)}
              >
                {modalState.confirmLabel || 'Confirm'}
              </button>
            </div>
          </>
        )}

        {modalState.type === 'prompt' && (
          <form onSubmit={(e) => { e.preventDefault(); resolveModal(promptVal); }}>
            <div className="modal-body">
              <label className="text-sm text-secondary" htmlFor="dd-modal-prompt-input">{modalState.label}</label>
              <input
                ref={inputRef}
                id="dd-modal-prompt-input"
                className="dd-input"
                type="text"
                value={promptVal}
                placeholder={modalState.placeholder || ''}
                onChange={(e) => setPromptVal(e.target.value)}
              />
            </div>
            <div className="modal-footer">
              <button type="button" className="dd-btn" onClick={() => resolveModal(null)}>Cancel</button>
              <button type="submit" className="dd-btn dd-btn-primary">{modalState.confirmLabel || 'Save'}</button>
            </div>
          </form>
        )}

        {modalState.type === 'event' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!eventForm.title.trim() || !eventForm.date) return;
              resolveModal({
                title: eventForm.title.trim(),
                date: eventForm.date,
                time: eventForm.time || '',
                description: eventForm.description.trim()
              });
            }}
          >
            <div className="modal-body">
              <label className="text-xs text-secondary">
                Title
                <input
                  ref={inputRef}
                  className="dd-input"
                  type="text"
                  value={eventForm.title}
                  onChange={(e) => setEventForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Event title"
                  required
                />
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <label className="text-xs text-secondary">
                  Date
                  <input
                    className="dd-input"
                    type="date"
                    value={eventForm.date}
                    onChange={(e) => setEventForm((f) => ({ ...f, date: e.target.value }))}
                    required
                  />
                </label>
                <label className="text-xs text-secondary">
                  Time (optional)
                  <input
                    className="dd-input"
                    type="time"
                    value={eventForm.time}
                    onChange={(e) => setEventForm((f) => ({ ...f, time: e.target.value }))}
                  />
                </label>
              </div>
              <label className="text-xs text-secondary">
                Notes
                <textarea
                  className="dd-textarea"
                  rows={3}
                  value={eventForm.description}
                  onChange={(e) => setEventForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Optional details..."
                />
              </label>
            </div>
            <div className="modal-footer">
              <button type="button" className="dd-btn" onClick={() => resolveModal(null)}>Cancel</button>
              <button type="submit" className="dd-btn dd-btn-primary">
                {modalState.existing ? 'Save Changes' : 'Create Event'}
              </button>
            </div>
          </form>
        )}

        {modalState.type === 'move' && (
          <form onSubmit={(e) => { e.preventDefault(); resolveModal(moveDest || null); }}>
            <div className="modal-body">
              <label className="text-sm text-secondary" htmlFor="fe-move-sel">Choose destination folder</label>
              <select
                ref={inputRef}
                id="fe-move-sel"
                className="dd-select"
                value={moveDest}
                onChange={(e) => setMoveDest(e.target.value)}
              >
                {(modalState.targets || []).map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </div>
            <div className="modal-footer">
              <button type="button" className="dd-btn" onClick={() => resolveModal(null)}>Cancel</button>
              <button type="submit" className="dd-btn dd-btn-primary">Move Here</button>
            </div>
          </form>
        )}

        {modalState.type === 'props' && (
          <>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: '8px', fontSize: '13px' }}>
                {(modalState.rows || []).map(([k, v, mono]) => (
                  <React.Fragment key={k}>
                    <span className="text-muted">{k}</span>
                    <span className={mono ? 'mono text-xs' : undefined} style={k === 'Name' ? { fontWeight: 700 } : undefined}>{v}</span>
                  </React.Fragment>
                ))}
              </div>
            </div>
            <div className="modal-footer">
              <button ref={inputRef} type="button" className="dd-btn dd-btn-primary" onClick={() => resolveModal(true)}>Close</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
