// Monthly Calendar Desktop Widget
const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function mountCalendarWidget(body) {
  let cursor = new Date();

  const render = () => {
    const now = new Date();
    const y = cursor.getFullYear();
    const m = cursor.getMonth();
    const first = new Date(y, m, 1).getDay();
    const total = new Date(y, m + 1, 0).getDate();
    const label = cursor.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });

    const cells = [];
    for (let i = 0; i < first; i += 1) cells.push('<div class="mini-cal-day is-other"></div>');
    for (let d = 1; d <= total; d += 1) {
      const today = d === now.getDate() && m === now.getMonth() && y === now.getFullYear();
      cells.push(`<div class="mini-cal-day${today ? ' is-today' : ''}" style="padding:3px 0;font-size:11px">${d}</div>`);
    }

    body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
        <button type="button" class="dd-btn dd-btn-sm" data-prev style="padding:2px 6px" aria-label="Previous month">&lsaquo;</button>
        <strong style="font-size:12px">${label}</strong>
        <button type="button" class="dd-btn dd-btn-sm" data-next style="padding:2px 6px" aria-label="Next month">&rsaquo;</button>
      </div>
      <div class="mini-cal-grid">
        ${DOW.map((d) => `<div class="mini-cal-dow" style="padding:2px 0">${d}</div>`).join('')}
        ${cells.join('')}
      </div>
    `;
    body.querySelector('[data-prev]')?.addEventListener('click', () => {
      cursor = new Date(y, m - 1, 1);
      render();
    });
    body.querySelector('[data-next]')?.addEventListener('click', () => {
      cursor = new Date(y, m + 1, 1);
      render();
    });
  };

  render();
}
