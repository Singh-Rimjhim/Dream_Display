import React, { useState, useEffect, useRef } from 'react';
import { useDesktop } from '../context/DesktopContext.jsx';
import { Icon } from '../components/Icon.jsx';

const MAX_PTS = 36;

export function SystemMonitorApp() {
  const { windows } = useDesktop();
  const [paused, setPaused] = useState(false);
  const [metrics, setMetrics] = useState(() => {
    const cpuHist = Array.from({ length: MAX_PTS }, (_, i) => 22 + Math.round(Math.sin(i * 0.35) * 6));
    const memHist = Array.from({ length: MAX_PTS }, (_, i) => 46 + Math.round(Math.cos(i * 0.25) * 4));
    return {
      cpuHist,
      memHist,
      cpu: cpuHist[cpuHist.length - 1],
      mem: memHist[memHist.length - 1],
      battery: 84,
      viewport: `${window.innerWidth} × ${window.innerHeight}`
    };
  });
  const canvasRef = useRef(null);
  const winCountRef = useRef(windows.length);
  winCountRef.current = windows.length;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx2d = canvas?.getContext('2d');
    if (!canvas || !ctx2d) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx2d.clearRect(0, 0, w, h);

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
        const x = (i / (MAX_PTS - 1)) * w;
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

    plot(metrics.memHist, '#22d3ee', 'rgba(34, 211, 238, 0.1)');
    plot(metrics.cpuHist, '#8b5cf6', 'rgba(139, 92, 246, 0.14)');
  }, [metrics]);

  useEffect(() => {
    if (paused) return undefined;
    const id = setInterval(() => {
      setMetrics((prev) => {
        const winBoost = Math.min(20, winCountRef.current * 2.5);
        const cpu = Math.round(Math.max(6, Math.min(96, prev.cpu + (Math.random() - 0.48) * 14 + (20 + winBoost - prev.cpu) * 0.18)));
        const mem = Math.round(Math.max(22, Math.min(92, prev.mem + (Math.random() - 0.5) * 4 + (42 + winBoost - prev.mem) * 0.12)));
        const battery = Math.max(15, Math.min(100, prev.battery + (Math.random() < 0.1 ? -1 : 0)));
        return {
          cpu,
          mem,
          battery,
          cpuHist: [...prev.cpuHist.slice(1), cpu],
          memHist: [...prev.memHist.slice(1), mem],
          viewport: `${window.innerWidth} × ${window.innerHeight}`
        };
      });
    }, 1200);
    return () => clearInterval(id);
  }, [paused]);

  return (
    <div className="mon-root">
      <div className="mon-banner">
        <span className="dd-badge dd-badge-sim">SIMULATED DATA</span>
        <span>CPU, memory, and battery values below are simulated for demonstration. Browsers do not expose real OS hardware telemetry.</span>
      </div>

      <div className="mon-cards">
        <div className="mon-card">
          <div className="mon-card-top"><span>CPU Usage</span><Icon name="cpu" size={15} /></div>
          <div className="mon-val">{metrics.cpu}%</div>
          <div className="mon-bar"><div className="mon-bar-fill" style={{ width: `${metrics.cpu}%` }} /></div>
          <span className="text-xs text-muted">Simulated load</span>
        </div>
        <div className="mon-card">
          <div className="mon-card-top"><span>Memory</span><Icon name="activity" size={15} /></div>
          <div className="mon-val">{metrics.mem}%</div>
          <div className="mon-bar"><div className="mon-bar-fill" style={{ width: `${metrics.mem}%`, background: 'linear-gradient(90deg,#34d399,#22d3ee)' }} /></div>
          <span className="text-xs text-muted">{((metrics.mem / 100) * 16).toFixed(1)} / 16.0 GB (sim)</span>
        </div>
        <div className="mon-card">
          <div className="mon-card-top"><span>Battery</span><Icon name="battery" size={15} /></div>
          <div className="mon-val">{metrics.battery}%</div>
          <div className="mon-bar"><div className="mon-bar-fill" style={{ width: `${metrics.battery}%`, background: 'linear-gradient(90deg,#fbbf24,#34d399)' }} /></div>
          <span className="text-xs text-muted">Simulated charge</span>
        </div>
      </div>

      <div className="mon-chart-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <div>
            <strong>Simulated Activity History</strong>
            <div className="text-xs text-muted">Violet: CPU &middot; Cyan: Memory</div>
          </div>
          <button type="button" className="dd-btn dd-btn-sm" onClick={() => setPaused((p) => !p)}>
            <Icon name={paused ? 'play' : 'pause'} size={13} />
            <span>{paused ? 'Resume' : 'Pause'}</span>
          </button>
        </div>
        <canvas ref={canvasRef} className="mon-canvas" width={600} height={140} aria-label="Simulated CPU and memory chart" />
      </div>

      <div className="dd-card">
        <span className="label-caps" style={{ display: 'block', marginBottom: '8px' }}>Session Overview</span>
        <div className="mon-meta-grid">
          <span className="text-muted">Open Desktop Windows</span><strong>{windows.length}</strong>
          <span className="text-muted">Runtime Mode</span><strong>React + Express MERN</strong>
          <span className="text-muted">Telemetry Source</span><strong>Procedural Simulation</strong>
          <span className="text-muted">Viewport</span><strong>{metrics.viewport}</strong>
        </div>
      </div>
    </div>
  );
}
