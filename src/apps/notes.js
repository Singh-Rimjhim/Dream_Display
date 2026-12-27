// Notes Application — autosave, pinning, rename, delete, search & timestamps
import { iconSvg } from '../ui/icons.js';
import { escapeHtml, debounce, formatDateTime, uid } from '../core/dom.js';
import { loadData, saveData } from '../core/storage.js';

export function getDefaultNotes() {
  const now = Date.now();
  return [
    {
      id: 'note_welcome',
      title: 'Welcome to Dream Notes',
      content:
        'Your notes autosave locally in your browser.\n\nTips:\n• Pin important notes to keep them at the top.\n• Use the search bar (or global Ctrl+K) to find notes fast.\n• Export everything from Settings → Data & Backup.',
      pinned: true,
      createdAt: now,
      updatedAt: now
    }
  ];
}

export function loadNotes() {
  const data = loadData('notes', null);
  return Array.isArray(data) ? data : getDefaultNotes();
}

export function mountNotes(container, ctx = {}) {
  const { modal, notify, payload } = ctx;
  let notes = loadNotes();
  let search = '';
  let activeId = payload?.noteId || notes[0]?.id || null;

  const persist = () => saveData('notes', notes);
  const saveDebounced = debounce(() => {
    persist();
    const st = container.querySelector('[data-note-status]');
    if (st) st.textContent = `Autosaved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
  }, 260);

  function getFiltered() {
    const q = search.trim().toLowerCase();
    return [...notes]
      .filter((n) => !q || n.title.toLowerCase().includes(q) || (n.content || '').toLowerCase().includes(q))
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || (b.updatedAt || 0) - (a.updatedAt || 0));
  }

  function render() {
    const list = getFiltered();
    if (activeId && !notes.some((n) => n.id === activeId)) activeId = list[0]?.id || null;
    const active = notes.find((n) => n.id === activeId) || null;

    container.innerHTML = `
      <div class="notes-layout">
        <aside class="notes-sidebar">
          <div class="notes-side-head">
            <button type="button" class="dd-btn dd-btn-primary dd-btn-sm" data-note-new>${iconSvg('plus', 14)}<span>New Note</span></button>
            <input type="search" class="dd-input" style="padding:5px 8px;font-size:12px" data-note-search value="${escapeHtml(search)}" placeholder="Search notes..." aria-label="Search notes" />
          </div>
          <div class="notes-list" role="listbox" aria-label="Notes list">
            ${list.length
              ? list.map((n) => `
                <button type="button" class="notes-item${n.id === activeId ? ' is-active' : ''}" data-note-select="${n.id}" role="option" aria-selected="${n.id === activeId}">
                  <div class="notes-item-title">${n.pinned ? `<span style="color:var(--accent-2)">${iconSvg('pin', 12)}</span>` : ''}${escapeHtml(n.title || 'Untitled Note')}</div>
                  <div class="notes-item-preview">${escapeHtml((n.content || 'Empty note').replace(/\n/g, ' ').slice(0, 56))}</div>
                  <div class="text-xs text-muted">${formatDateTime(n.updatedAt)}</div>
                </button>
              `).join('')
              : `<div class="dd-empty">${iconSvg('notebook', 22)}<span>No notes found</span></div>`
            }
          </div>
        </aside>

        <section class="notes-editor">
          ${active ? `
            <div class="notes-ed-head">
              <input type="text" class="notes-title-input" data-note-title value="${escapeHtml(active.title)}" placeholder="Note title..." aria-label="Note title" />
              <button type="button" class="dd-btn dd-btn-icon dd-btn-sm${active.pinned ? ' dd-btn-primary' : ''}" data-note-pin title="${active.pinned ? 'Unpin note' : 'Pin note'}" aria-label="${active.pinned ? 'Unpin note' : 'Pin note'}">${iconSvg('pin', 14)}</button>
              <button type="button" class="dd-btn dd-btn-icon dd-btn-sm dd-btn-danger" data-note-del title="Delete note" aria-label="Delete note">${iconSvg('trash', 14)}</button>
            </div>
            <textarea class="notes-body-ta" data-note-body placeholder="Start typing your note..." aria-label="Note content"></textarea>
            <div class="notes-ed-foot">
              <span data-note-status>Updated ${formatDateTime(active.updatedAt)}</span>
              <span data-note-count>${(active.content || '').length} chars</span>
            </div>
          ` : `
            <div class="dd-empty" style="flex:1">${iconSvg('notebook', 32)}<strong>No note selected</strong><button type="button" class="dd-btn dd-btn-primary dd-btn-sm" data-note-new>Create a Note</button></div>
          `}
        </section>
      </div>
    `;

    const bodyTa = container.querySelector('[data-note-body]');
    if (bodyTa && active) bodyTa.value = active.content || '';

    bindEvents(active);
  }

  function bindEvents(active) {
    container.querySelectorAll('[data-note-new]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const now = Date.now();
        const note = { id: uid('note'), title: 'Untitled Note', content: '', pinned: false, createdAt: now, updatedAt: now };
        notes.unshift(note);
        activeId = note.id;
        persist();
        render();
        container.querySelector('[data-note-title]')?.select();
      });
    });

    container.querySelector('[data-note-search]')?.addEventListener('input', (e) => {
      search = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const next = container.querySelector('[data-note-search]');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    });

    container.querySelectorAll('[data-note-select]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeId = btn.dataset.noteSelect;
        render();
      });
    });

    if (!active) return;

    const titleEl = container.querySelector('[data-note-title]');
    titleEl?.addEventListener('input', () => {
      active.title = titleEl.value;
      active.updatedAt = Date.now();
      const st = container.querySelector('[data-note-status]');
      if (st) st.textContent = 'Saving…';
      saveDebounced();
    });

    const bodyEl = container.querySelector('[data-note-body]');
    bodyEl?.addEventListener('input', () => {
      active.content = bodyEl.value;
      active.updatedAt = Date.now();
      const cnt = container.querySelector('[data-note-count]');
      if (cnt) cnt.textContent = `${bodyEl.value.length} chars`;
      const st = container.querySelector('[data-note-status]');
      if (st) st.textContent = 'Saving…';
      saveDebounced();
    });

    container.querySelector('[data-note-pin]')?.addEventListener('click', () => {
      active.pinned = !active.pinned;
      active.updatedAt = Date.now();
      persist();
      render();
    });

    container.querySelector('[data-note-del]')?.addEventListener('click', async () => {
      const ok = await modal.confirm({
        title: 'Delete Note?',
        message: `Delete "${active.title || 'Untitled Note'}"? This cannot be undone.`,
        confirmLabel: 'Delete',
        danger: true
      });
      if (!ok) return;
      notes = notes.filter((n) => n.id !== active.id);
      activeId = notes[0]?.id || null;
      persist();
      notify?.({ title: 'Note deleted', level: 'info', duration: 2000 });
      render();
    });
  }

  render();

  return {
    destroy() {
      saveDebounced.cancel();
      persist();
    },
    onPayload(next) {
      if (next?.noteId) { activeId = next.noteId; render(); }
    }
  };
}
