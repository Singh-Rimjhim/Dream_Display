// System Monitor Application — CLEARLY LABELED SIMULATED telemetry (no fake hardware claims)
import { iconSvg } from '../ui/icons.js';

export function mountSystemMonitor(container, ctx = {}) {
  const { getOpenWindowCount } = ctx;
  const maxPts = 36;
  const cpuHist = Array.from({ length: maxPts }, (_, i) => 22 + Math.round(Math.sin(i * 0.35) * 6));
  const memHist = Array.from({ length: maxPts }, (_, i) => 46 + Math.round(Math.cos(i * 0.25) * 4));
  let cpu = cpuHist[cpuHist.length - 1];
  let mem = memHist[memHist.length - 1];
  let battery = 84;
  let paused = false;

  container.innerHTML = `
    <div class="mon-root">
      <div class="mon-banner">
        <span class="dd-badge dd-badge-sim">SIMULATED DATA</span>
        <span>CPU, memory, and battery values below are simulated for demonstration. Browsers do not expose real OS hardware telemetry.</span>
      </div>

      <div class="mon-cards">
        <div class="mon-card">
          <div class="mon-card-top"><span>CPU Usage</span>${iconSvg('cpu', 15)}</div>
          <div class="mon-val" data-mon-cpu>${cpu}%</div>
          <div class="mon-bar"><div class="mon-bar-fill" data-mon-cpu-bar style="width:${cpu}%"></div></div>
          <span class="text-xs text-muted">Simulated load</span>
        </div>
        <div class="mon-card">
          <div class="mon-card-top"><span>Memory</span>${iconSvg('activity', 15)}</div>
          <div class="mon-val" data-mon-mem>${mem}%</div>
          <div class="mon-bar"><div class="mon-bar-fill" data-mon-mem-bar style="width:${mem}%;background:linear-gradient(90deg,#34d399,#22d3ee)"></div></div>
          <span class="text-xs text-muted" data-mon-mem-sub>${((mem / 100) * 16).toFixed(1)} / 16.0 GB (sim)</span>
        </div>
        <div class="mon-card">
          <div class="mon-card-top"><span>Battery</span>${iconSvg('battery', 15)}</div>
          <div class="mon-val" data-mon-bat>${battery}%</div>
          <div class="mon-bar"><div class="mon-bar-fill" data-mon-bat-bar style="width:${battery}%;background:linear-gradient(90deg,#fbbf24,#34d399)"></div></div>
          <span class="text-xs text-muted">Simulated charge</span>
        </div>
      </div>

      <div class="mon-chart-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <div>
            <strong>Simulated Activity History</strong>
            <div class="text-xs text-muted">Violet: CPU &middot; Cyan: Memory</div>
          </div>
          <button type="button" class="dd-btn dd-btn-sm" data-mon-pause>${iconSvg('pause', 13)}<span>Pause</span></button>
        </div>
        <canvas class="mon-canvas" data-mon-canvas width="600" height="140" aria-label="Simulated CPU and memory chart"></canvas>
      </div>

      <div class="dd-card">
        <span class="label-caps" style="display:block;margin-bottom:8px">Session Overview</span>
        <div class="mon-meta-grid">
          <span class="text-muted">Open Desktop Windows</span><strong data-mon-wins>${getOpenWindowCount ? getOpenWindowCount() : 1}</strong>
          <span class="text-muted">Runtime Mode</span><strong>Browser ES6+ Sandbox</strong>
          <span class="text-muted">Telemetry Source</span><strong>Procedural Simulation</strong>
          <span class="text-muted">Viewport</span><strong data-mon-vp>${window.innerWidth} × ${window.innerHeight}</strong>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector('[data-mon-canvas]');
  const ctx2d = canvas?.getContext('2d');

  function drawChart() {
    if (!canvas || !ctx2d) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx2d.clearRect(0, 0, w, h);

    // Subtle grid lines
    ctx2d.strokeStyle = 'rgba(148, 163, 255, 0.14)';
    ctx2d.lineWidth = 1;
    for (let g = 1; g < 4; g += 1) {
      const y = (h / 4) * g;
      ctx2d.beginPath();
      ctx2d.moveTo(0, y);
      ctx2d.lineTo(w, y);
      ctx2d.stroke();
    }

    const plot = (arr, color, fill) => {
      ctx2d.beginPath();
      arr.forEach((v, i) => {
        const x = (i / (maxPts - 1)) * w;
        const y = h - (v / 100) * (h - 8) - 4;
        if (i === 0) ctx2d.moveTo(x, y);
        else ctx2d.lineTo(x, y);
      });
      ctx2d.strokeStyle = color;
      ctx2d.lineWidth = 2.2;
      ctx2d.stroke();

      ctx2d.lineTo(w, h);
      ctx2d.lineTo(0, h);
      ctx2d.closePath();
      ctx2d.fillStyle = fill;
      ctx2d.fill();
    };

    plot(memHist, '#22d3ee', 'rgba(34, 211, 238, 0.1)');
    plot(cpuHist, '#8b5cf6', 'rgba(139, 92, 246, 0.14)');
  }

  function step() {
    if (paused) return;
    const winBoost = getOpenWindowCount ? Math.min(20, getOpenWindowCount() * 2.5) : 4;
    cpu = Math.round(Math.max(6, Math.min(96, cpu + (Math.random() - 0.48) * 14 + (20 + winBoost - cpu) * 0.18)));
    mem = Math.round(Math.max(22, Math.min(92, mem + (Math.random() - 0.5) * 4 + (42 + winBoost - mem) * 0.12)));
    battery = Math.max(15, Math.min(100, battery + (Math.random() < 0.1 ? -1 : 0)));

    cpuHist.push(cpu);
    cpuHist.shift();
    memHist.push(mem);
    memHist.shift();

    const setTxt = (sel, txt) => { const el = container.querySelector(sel); if (el) el.textContent = txt; };
    const setW = (sel, pct) => { const el = container.querySelector(sel); if (el) el.style.width = `${pct}%`; };

    setTxt('[data-mon-cpu]', `${cpu}%`);
    setW('[data-mon-cpu-bar]', cpu);
    setTxt('[data-mon-mem]', `${mem}%`);
    setW('[data-mon-mem-bar]', mem);
    setTxt('[data-mon-mem-sub]', `${((mem / 100) * 16).toFixed(1)} / 16.0 GB (sim)`);
    setTxt('[data-mon-bat]', `${battery}%`);
    setW('[data-mon-bat-bar]', battery);
    setTxt('[data-mon-wins]', String(getOpenWindowCount ? getOpenWindowCount() : 1));
    setTxt('[data-mon-vp]', `${window.innerWidth} × ${window.innerHeight}`);
    drawChart();
  }

  const pauseBtn = container.querySelector('[data-mon-pause]');
  pauseBtn?.addEventListener('click', () => {
    paused = !paused;
    pauseBtn.innerHTML = `${iconSvg(paused ? 'play' : 'pause', 13)}<span>${paused ? 'Resume' : 'Pause'}</span>`;
  });

  drawChart();
  const timer = setInterval(step, 1200);
  return () => clearInterval(timer);
}
