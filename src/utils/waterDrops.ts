interface PaletteRGB {
  tint: number[];
  rim: number[];
  shadow: number[];
  highlight: number[];
}

interface DropProfile {
  scale: number;
  fall: number;
  rings: number;
  crown: number;
  jet: boolean;
  bead: boolean;
  runner: boolean;
  echoes: number;
}

const TWO_PI = Math.PI * 2;

const config = {
  enabled: true,
  respectReducedMotion: true,
  maxEntities: 400,
  colors: {
    light: { tint: '#ae8950', rim: '#80643b', shadow: '#29271f', highlight: '#ffffff' },
    dark: { tint: '#dfc28b', rim: '#c5a46a', shadow: '#080909', highlight: '#ffffff' },
  },
  wet: { radius: 34, duration: 650 },
  ripple: { maxRadius: 46, duration: 950, stagger: 95, lineWidth: 2.2 },
  profiles: {
    primary: { scale: 1, fall: 0, rings: 3, crown: 0, jet: false, bead: false, runner: false, echoes: 0 },
    nav: { scale: 0.85, fall: 0, rings: 2, crown: 0, jet: false, bead: false, runner: false, echoes: 0 },
    icon: { scale: 0.7, fall: 0, rings: 2, crown: 0, jet: false, bead: false, runner: false, echoes: 0 },
    check: { scale: 0.85, fall: 0, rings: 3, crown: 0, jet: false, bead: false, runner: false, echoes: 0 },
    destructive: { scale: 1.3, fall: 0, rings: 3, crown: 0, jet: false, bead: false, runner: false, echoes: 0 },
    tile: { scale: 1, fall: 0, rings: 3, crown: 0, jet: false, bead: false, runner: false, echoes: 0 },
    default: { scale: 0.8, fall: 0, rings: 2, crown: 0, jet: false, bead: false, runner: false, echoes: 0 },
  } as Record<string, DropProfile>,
};

let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let rafId: number | null = null;
let lastTime = 0;
let reducedMotion = false;
let resizeAttached = false;
let clickAttached = false;
let entities: WaterRipple[] = [];

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

function hexToRgb(hex: string): number[] {
  let clean = hex.replace('#', '');
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgba(rgb: number[], a: number): string {
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
}

function currentPalette(): PaletteRGB {
  const isDark = typeof document !== 'undefined' && document.body.classList.contains('dark');
  const pal = isDark ? config.colors.dark : config.colors.light;
  return {
    tint: hexToRgb(pal.tint),
    rim: hexToRgb(pal.rim),
    shadow: hexToRgb(pal.shadow),
    highlight: hexToRgb(pal.highlight),
  };
}

function canAnimate(): boolean {
  if (!config.enabled) return false;
  if (config.respectReducedMotion && reducedMotion) return false;
  return true;
}

function resizeCanvas(): void {
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function ensureCanvas(): void {
  if (canvas) return;
  canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = `
    position: fixed;
    top: 0; left: 0;
    width: 100%; height: 100%;
    pointer-events: none;
    z-index: 9999;
  `;
  ctx = canvas.getContext('2d');
  resizeCanvas();
  document.body.appendChild(canvas);
  if (!resizeAttached) {
    window.addEventListener('resize', resizeCanvas);
    resizeAttached = true;
  }
}

class WaterRipple {
  x: number;
  y: number;
  pal: PaletteRGB;
  maxR: number;
  delay: number;
  dur: number;
  lw: number;
  strength: number;
  wet: boolean;
  life = 0;
  p = 0;
  started = false;

  constructor(
    x: number,
    y: number,
    pal: PaletteRGB,
    opts: {
      maxRadius: number;
      delay?: number;
      duration: number;
      lineWidth?: number;
      strength?: number;
      wet?: boolean;
    },
  ) {
    this.x = x;
    this.y = y;
    this.pal = pal;
    this.maxR = opts.maxRadius;
    this.delay = opts.delay || 0;
    this.dur = opts.duration;
    this.lw = opts.lineWidth || 1;
    this.strength = opts.strength == null ? 1 : opts.strength;
    this.wet = !!opts.wet;
  }

  update(dt: number): boolean {
    this.life += dt;
    if (this.life < this.delay) return true;
    this.started = true;
    this.p = Math.min(1, (this.life - this.delay) / this.dur);
    return this.p < 1;
  }

  draw(): void {
    if (!ctx || !this.started) return;
    const p = this.p;
    const r = this.maxR * easeOutCubic(p);
    const alpha = this.strength * Math.min(1, p / 0.06) * Math.pow(1 - p, 1.5);
    if (r < 0.5 || alpha <= 0.01) return;
    const pal = this.pal;
    ctx.save();
    if (this.wet) {
      const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r);
      grad.addColorStop(0, rgba(pal.tint, 0));
      grad.addColorStop(0.7, rgba(pal.tint, 0.05 * alpha));
      grad.addColorStop(1, rgba(pal.tint, 0.16 * alpha));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(this.x, this.y, r, 0, TWO_PI);
      ctx.fill();
    } else {
      const lw = this.lw * (1 - p * 0.55);
      const offset = r * 0.72;
      const grad = ctx.createLinearGradient(
        this.x - offset,
        this.y - offset,
        this.x + offset,
        this.y + offset,
      );
      grad.addColorStop(0, rgba(pal.highlight, 0.95 * alpha));
      grad.addColorStop(0.42, rgba(pal.rim, 0.32 * alpha));
      grad.addColorStop(0.58, rgba(pal.rim, 0.32 * alpha));
      grad.addColorStop(1, rgba(pal.shadow, 0.7 * alpha));
      ctx.lineWidth = lw;
      ctx.strokeStyle = grad;
      ctx.beginPath();
      ctx.arc(this.x, this.y, r, 0, TWO_PI);
      ctx.stroke();

      ctx.lineWidth = lw * 0.5;
      ctx.strokeStyle = rgba(pal.rim, 0.12 * alpha);
      ctx.beginPath();
      ctx.arc(this.x, this.y, r * 0.9, 0, TWO_PI);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function spawnDrop(x: number, y: number, pal: PaletteRGB, prof: DropProfile): void {
  const scale = prof.scale;
  const sqrtScale = Math.sqrt(scale);
  entities.push(
    new WaterRipple(x, y, pal, {
      wet: true,
      maxRadius: config.wet.radius * scale,
      duration: config.wet.duration / 1000,
      strength: 1,
    }),
  );
  for (let i = 0; i < prof.rings; i++) {
    const ratio = prof.rings > 1 ? i / (prof.rings - 1) : 1;
    entities.push(
      new WaterRipple(x, y, pal, {
        maxRadius: config.ripple.maxRadius * scale * (0.5 + 0.5 * ratio),
        delay: (i * config.ripple.stagger) / 1000,
        duration: (config.ripple.duration / 1000) * (0.75 + 0.25 * ratio),
        lineWidth: config.ripple.lineWidth * Math.max(0.7, sqrtScale) * (1 - 0.15 * i),
        strength: 1 - 0.18 * i,
      }),
    );
  }
}

function tick(now: number): void {
  if (!canvas) {
    rafId = null;
    return;
  }
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  ctx?.clearRect(0, 0, window.innerWidth, window.innerHeight);
  for (let i = entities.length - 1; i >= 0; i--) {
    if (entities[i].update(dt)) {
      entities[i].draw();
    } else {
      entities.splice(i, 1);
    }
  }
  rafId = entities.length > 0 ? requestAnimationFrame(tick) : null;
}

function startLoop(): void {
  if (rafId !== null) return;
  lastTime = performance.now();
  rafId = requestAnimationFrame(tick);
}

function triggerRipple(x: number, y: number, scale = 1): void {
  if (!canAnimate() || !isFinite(x) || !isFinite(y) || entities.length > config.maxEntities) return;
  ensureCanvas();
  spawnDrop(x, y, currentPalette(), {
    scale,
    fall: 0,
    rings: scale >= 1 ? 3 : 2,
    crown: 0,
    jet: false,
    bead: false,
    runner: false,
    echoes: 0,
  });
  startLoop();
}

function triggerProfile(x: number, y: number, profile = 'default'): void {
  if (!canAnimate() || !isFinite(x) || !isFinite(y) || entities.length > config.maxEntities) return;
  ensureCanvas();
  const prof = config.profiles[profile] || config.profiles.default;
  spawnDrop(x, y, currentPalette(), prof);
  startLoop();
}

function detectProfile(el: HTMLElement | null): string {
  if (!el || typeof el.closest !== 'function') return 'default';
  if (el.closest('.new-list-button, .modal-submit, .btn-primary')) return 'primary';
  if (el.closest('.nav-item, .sidebar-list')) return 'nav';
  if (el.closest('.icon-button, .dots-button, .top-icon, .theme-toggle')) return 'icon';
  if (el.closest('.task-check')) return 'check';
  if (el.closest('.task-delete')) return 'destructive';
  if (el.closest('.list-tile')) return 'tile';
  return 'default';
}

function handleDocumentClick(e: MouseEvent): void {
  const target = e.target as HTMLElement | null;
  if (!target || typeof target.closest !== 'function') return;
  if (!target.closest('button, a, [role=button], .task-check')) return;
  const profile = detectProfile(target);
  triggerProfile(e.clientX, e.clientY, profile);
}

export function initWaterDrops(): () => void {
  if (typeof window === 'undefined') return () => {};
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion = mq.matches;
  const onMqChange = (e: MediaQueryListEvent) => {
    reducedMotion = e.matches;
    if (reducedMotion && config.respectReducedMotion) {
      entities = [];
    }
  };
  mq.addEventListener?.('change', onMqChange);

  if (!clickAttached) {
    document.addEventListener('click', handleDocumentClick);
    clickAttached = true;
  }

  return () => {
    mq.removeEventListener?.('change', onMqChange);
    entities = [];
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = null;
    if (resizeAttached) {
      window.removeEventListener('resize', resizeCanvas);
      resizeAttached = false;
    }
    if (clickAttached) {
      document.removeEventListener('click', handleDocumentClick);
      clickAttached = false;
    }
    if (canvas && canvas.parentNode) {
      canvas.parentNode.removeChild(canvas);
    }
    canvas = null;
    ctx = null;
  };
}
