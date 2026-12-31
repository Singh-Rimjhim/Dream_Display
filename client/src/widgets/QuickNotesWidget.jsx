import React, { useState } from 'react';
import { useDesktop } from '../context/DesktopContext.jsx';

export function QuickNotesWidget() {
  const { quickNote, updateQuickNote, user } = useDesktop();
  const [status, setStatus] = useState(user ? 'Synced' : 'Saved locally');

  const handleChange = (e) => {
    const val = e.target.value;
    updateQuickNote(val);
    setStatus(`Saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
  };

  return (
    <>
      <textarea
        className="widget-notes-ta"
        value={quickNote}
        onChange={handleChange}
        placeholder="Jot down a quick thought..."
        aria-label="Quick notes"
      />
      <div className="text-xs text-muted">{status}</div>
    </>
  );
}
