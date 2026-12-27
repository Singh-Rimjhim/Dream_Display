// Wallpaper & Ambient Lighting Engine (base layered canvas renderer)
export const WALLPAPER_PRESETS = [
  {
    id: 'nebula',
    name: 'Midnight Nebula',
    category: 'gradient',
    gradient:
      'radial-gradient(circle at 18% 18%, rgba(139, 92, 246, 0.45), transparent 46%), radial-gradient(circle at 84% 22%, rgba(34, 211, 238, 0.3), transparent 44%), radial-gradient(circle at 50% 88%, rgba(59, 130, 246, 0.28), transparent 52%), linear-gradient(145deg, #050711 0%, #0b1124 52%, #130b2d 100%)',
    mode: 'particles'
  },
  {
    id: 'starfield',
    name: 'Deep Starfield',
    category: 'animated',
    gradient:
      'radial-gradient(circle at 50% 35%, rgba(56, 189, 248, 0.2), transparent 55%), linear-gradient(180deg, #020309 0%, #070b1a 55%, #0c1026 100%)',
    mode: 'starfield'
  },
  {
    id: 'cyber-grid',
    name: 'Abstract Geometry',
    category: 'animated',
    gradient:
      'radial-gradient(circle at 25% 75%, rgba(168, 85, 247, 0.34), transparent 50%), radial-gradient(circle at 75% 20%, rgba(34, 211, 238, 0.28), transparent 45%), linear-gradient(155deg, #060814 0%, #0d122b 60%, #170d2e 100%)',
    mode: 'geometric'
  },
  {
    id: 'aurora',
    name: 'Polar Aurora',
    category: 'gradient',
    gradient:
      'radial-gradient(circle at 22% 30%, rgba(16, 185, 129, 0.36), transparent 48%), radial-gradient(circle at 70% 18%, rgba(34, 211, 238, 0.32), transparent 46%), radial-gradient(circle at 60% 85%, rgba(99, 102, 241, 0.3), transparent 50%), linear-gradient(160deg, #040914 0%, #071929 55%, #0a1026 100%)',
    mode: 'none'
  },
  {
    id: 'sunset-prism',
    name: 'Prism Dusk',
    category: 'gradient',
    gradient:
      'radial-gradient(circle at 18% 80%, rgba(244, 63, 94, 0.38), transparent 48%), radial-gradient(circle at 78% 22%, rgba(139, 92, 246, 0.42), transparent 46%), radial-gradient(circle at 50% 45%, rgba(251, 146, 60, 0.18), transparent 48%), linear-gradient(140deg, #0a0616 0%, #1c0f2f 52%, #0c1430 100%)',
    mode: 'none'
  },
  {
    id: 'daylight-mist',
    name: 'Daylight Mist',
    category: 'gradient',
    gradient:
      'radial-gradient(circle at 15% 20%, rgba(139, 92, 246, 0.25), transparent 48%), radial-gradient(circle at 86% 24%, rgba(34, 211, 238, 0.28), transparent 46%), linear-gradient(150deg, #dbeafe 0%, #ede9fe 52%, #e0f2fe 100%)',
    mode: 'none'
  }
];

export class WallpaperEngine {
  constructor({ gradientEl, imageEl, canvasEl }) {
    this.gradientEl = gradientEl;
    this.imageEl = imageEl;
    this.canvasEl = canvasEl;
    this.ctx = canvasEl ? canvasEl.getContext('2d') : null;
    this.rafId = null;
    this.width = 0;
    this.height = 0;
    this.mode = 'none';
    this.animate = true;
    this.particles = [];
    this.onResizeBound = () => this.resize();
    this.activeObjectUrl = null;
  }

  init() {
    this.resize();
    window.addEventListener('resize', this.onResizeBound);
  }

  destroy() {
    this.stop();
    window.removeEventListener('resize', this.onResizeBound);
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
      this.activeObjectUrl = null;
    }
  }

  resize() {
    if (!this.canvasEl) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvasEl.width = Math.max(1, Math.floor(this.width * dpr));
    this.canvasEl.height = Math.max(1, Math.floor(this.height * dpr));
    this.canvasEl.style.width = `${this.width}px`;
    this.canvasEl.style.height = `${this.height}px`;
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (this.mode !== 'none' && !this.animate) {
      this.drawStaticFrame();
    }
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  clearCanvas() {
    if (!this.ctx) return;
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  apply(config = {}, options = {}) {
    const animate = options.animate !== false;
    this.animate = animate;

    const preset = WALLPAPER_PRESETS.find((p) => p.id === config.presetId) || WALLPAPER_PRESETS[0];
    const gradient = config.type === 'custom-gradient' && config.customGradient
      ? config.customGradient
      : preset.gradient;

    if (this.gradientEl) {
      this.gradientEl.style.background = gradient;
    }

    if (this.imageEl) {
      if (config.type === 'image' && config.imageSrc) {
        this.imageEl.style.backgroundImage = `url("${config.imageSrc.replace(/"/g, '\\"')}")`;
        this.imageEl.style.backgroundSize = config.fit || 'cover';
        this.imageEl.style.backgroundPosition = config.position || 'center';
        this.imageEl.classList.add('is-visible');
      } else {
        this.imageEl.classList.remove('is-visible');
        this.imageEl.style.backgroundImage = '';
      }
    }

    this.mode = config.type === 'image' ? 'none' : (config.mode || preset.mode || 'none');
    this.stop();
    this.clearCanvas();
  }

  drawStaticFrame() {
    this.clearCanvas();
  }
}
