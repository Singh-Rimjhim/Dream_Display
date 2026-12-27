// Digital Clock Desktop Widget
export function mountClockWidget(body) {
  body.innerHTML = `
    <div class="widget-clock-time" data-wc-time>--:--</div>
    <div class="widget-clock-date" data-wc-date>Loading&hellip;</div>
  `;
  const timeEl = body.querySelector('[data-wc-time]');
  const dateEl = body.querySelector('[data-wc-date]');

  const update = () => {
    const now = new Date();
    if (timeEl) {
      timeEl.textContent = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    }
    if (dateEl) {
      dateEl.textContent = now.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
    }
  };

  update();
  const id = setInterval(update, 1000);
  return () => clearInterval(id);
}
