import React, { useState } from 'react';
import { uid } from '../core/dom.js';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from '../components/Icon.jsx';

export function ChecklistWidget() {
  const { checklist, replaceChecklist } = useDesktop();
  const [text, setText] = useState('');
  const doneCount = checklist.filter((i) => i.done).length;

  const handleAdd = (e) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    replaceChecklist((prev) => [{ id: uid('chk'), text: clean, done: false }, ...prev]);
    setText('');
  };

  return (
    <>
      <form onSubmit={handleAdd} style={{ display: 'flex', gap: '6px' }}>
        <input
          className="dd-input"
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add task..."
          style={{ padding: '5px 8px', fontSize: '12px' }}
          aria-label="New checklist task"
        />
        <button type="submit" className="dd-btn dd-btn-sm dd-btn-primary" aria-label="Add task">
          <Icon name="plus" size={13} />
        </button>
      </form>
      <div className="widget-check-list">
        {checklist.length ? (
          checklist.map((item) => (
            <div key={item.id} className={`widget-check-item${item.done ? ' is-done' : ''}`}>
              <input
                type="checkbox"
                checked={Boolean(item.done)}
                aria-label={`Mark ${item.text} complete`}
                onChange={(e) => replaceChecklist((prev) => prev.map((it) => (it.id === item.id ? { ...it, done: e.target.checked } : it)))}
              />
              <span title={item.text}>{item.text}</span>
              <button
                type="button"
                className="win-ctrl-btn"
                style={{ width: '20px', height: '20px' }}
                aria-label="Delete task"
                onClick={() => replaceChecklist((prev) => prev.filter((it) => it.id !== item.id))}
              >
                <Icon name="x" size={11} />
              </button>
            </div>
          ))
        ) : (
          <div className="text-xs text-muted" style={{ textAlign: 'center', padding: '8px 0' }}>No tasks yet.</div>
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} className="text-xs text-muted">
        <span>{doneCount}/{checklist.length} done</span>
        {doneCount > 0 && (
          <button type="button" className="text-xs text-accent" onClick={() => replaceChecklist((prev) => prev.filter((i) => !i.done))}>
            Clear done
          </button>
        )}
      </div>
    </>
  );
}
