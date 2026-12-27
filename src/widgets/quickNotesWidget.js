// Quick Notes Desktop Widget (autosaves to localStorage)
import { loadData, saveData } from '../core/storage.js';
import { debounce } from '../core/dom.js';

export function mountQuickNotesWidget(body) {
  const initial = loadData('quick_note', '');
  body.innerHTML = `
    <textarea class="widget-notes-ta" data-qn-ta placeholder="Jot down a quick thought..." aria-label="Quick notes"></textarea>
    <div class="text-xs text-muted" data-qn-status>Saved locally</div>
  `;
  const ta = body.querySelector('[data-qn-ta]');
  const status = body.querySelector('[data-qn-status]');
  if (ta) ta.value = typeof initial === 'string' ? initial : '';

  const persist = debounce((val) => {
    saveData('quick_note', val);
    if (status) status.textContent = `Saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }, 300);

  ta?.addEventListener('input', () => {
    if (status) status.textContent = 'Saving…';
    persist(ta.value);
  });

  return () => persist.cancel();
}
