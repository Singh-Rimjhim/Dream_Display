// Daily Productivity Checklist Desktop Widget
import { loadData, saveData } from '../core/storage.js';
import { escapeHtml, uid } from '../core/dom.js';
import { iconSvg } from '../ui/icons.js';

const DEFAULT_ITEMS = [
  { id: 'chk_1', text: 'Explore Dream Desktop apps', done: false },
  { id: 'chk_2', text: 'Customize wallpaper & theme', done: false }
];

export function mountChecklistWidget(body) {
  let items = loadData('checklist', DEFAULT_ITEMS);
  if (!Array.isArray(items)) items = [...DEFAULT_ITEMS];

  const persist = () => saveData('checklist', items);

  const render = () => {
    const doneCount = items.filter((i) => i.done).length;
    body.innerHTML = `
      <form data-chk-form style="display:flex;gap:6px">
        <input class="dd-input" type="text" data-chk-input placeholder="Add task..." style="padding:5px 8px;font-size:12px" aria-label="New checklist task" />
        <button type="submit" class="dd-btn dd-btn-sm dd-btn-primary" aria-label="Add task">${iconSvg('plus', 13)}</button>
      </form>
      <div class="widget-check-list">
        ${items.length
          ? items.map((item) => `
            <div class="widget-check-item${item.done ? ' is-done' : ''}">
              <input type="checkbox" data-chk-toggle="${item.id}" ${item.done ? 'checked' : ''} aria-label="Mark ${escapeHtml(item.text)} complete" />
              <span title="${escapeHtml(item.text)}">${escapeHtml(item.text)}</span>
              <button type="button" class="win-ctrl-btn" style="width:20px;height:20px" data-chk-del="${item.id}" aria-label="Delete task">${iconSvg('x', 11)}</button>
            </div>
          `).join('')
          : '<div class="text-xs text-muted" style="text-align:center;padding:8px 0">No tasks yet.</div>'
        }
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center" class="text-xs text-muted">
        <span>${doneCount}/${items.length} done</span>
        ${doneCount > 0 ? '<button type="button" class="text-xs text-accent" data-chk-clear>Clear done</button>' : ''}
      </div>
    `;

    body.querySelector('[data-chk-form]')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = body.querySelector('[data-chk-input]');
      const text = input?.value.trim();
      if (!text) return;
      items.unshift({ id: uid('chk'), text, done: false });
      persist();
      render();
    });

    body.querySelectorAll('[data-chk-toggle]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const target = items.find((i) => i.id === cb.dataset.chkToggle);
        if (target) target.done = cb.checked;
        persist();
        render();
      });
    });

    body.querySelectorAll('[data-chk-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        items = items.filter((i) => i.id !== btn.dataset.chkDel);
        persist();
        render();
      });
    });

    body.querySelector('[data-chk-clear]')?.addEventListener('click', () => {
      items = items.filter((i) => !i.done);
      persist();
      render();
    });
  };

  render();
}
