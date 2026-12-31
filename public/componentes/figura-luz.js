/**
 * <figura-luz> — figuras de líneas de luz que se mueven, para tarjetas, estados o fondos.
 * Web Component sin dependencias.
 *
 * shape: wave | loop | ring | bars | pulse | field     color: #rrggbb
 * level: 0 a 1, qué tan intenso se mueve (1)           speed: velocidad (1)      static: sin movimiento
 */
const TAU = Math.PI * 2;
const rgb = (s) => { const m = /^#([0-9a-f]{6})$/i.exec((s || '').trim()); return m ? [0, 2, 4].map((n) => parseInt(m[1].slice(n, n + 2), 16)) : [74, 163, 255]; };
const lift = (c, f) => c.map((v) => v + (255 - v) * f);
const ink = (c, a) => `rgba(${c.map(Math.round).join()},${a})`;

const SHAPES = {
  wave(g, w, h, t, c, l) {
    for (let k = 0; k < 22; k++) {
      const f = k / 21; g.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const u = x / w, y = h / 2 + Math.sin(Math.PI * u) ** 1.6 * h * 0.34 * l * Math.sin(u * 9 + t * 0.9 + f * 2.2) * Math.cos(u * 3 - t * 0.5 + f * 1.3);
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.strokeStyle = ink(lift(c, f * 0.5), 0.1 + 0.26 * f); g.stroke();
    }
  },
  loop(g, w, h, t, c, l) {
    for (let k = 0; k < 20; k++) {
      const o = (k / 20 - 0.5) * 0.5 * l; g.beginPath();
      for (let n = 0; n <= 120; n++) {
        const a = (n / 120) * TAU, r = 1 + o * Math.sin(a * 2 + t * 0.8), d = 1 + Math.sin(a) ** 2;
        const x = w / 2 + ((w * 0.36 * Math.cos(a)) / d) * r, y = h / 2 + ((h * 0.92 * Math.sin(a) * Math.cos(a)) / d) * (r + o * Math.cos(t * 0.6));
        n ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.strokeStyle = ink(lift(c, k / 30), 0.28); g.stroke();
    }
  },
  ring(g, w, h, t, c, l) {
    const R = Math.min(w, h) * 0.34;
    for (let k = 0; k < 24; k++) {
      const f = k / 24; g.beginPath();
      for (let n = 0; n <= 110; n++) {
        const a = (n / 110) * TAU, r = R * (1 + l * (0.2 * Math.sin(a * 3 + t * 0.7 + f * 1.8) + 0.13 * Math.sin(a * 2 - t * 0.5 + f * 3))) * (0.86 + f * 0.2);
        const x = w / 2 + r * 1.15 * Math.cos(a), y = h / 2 + r * 0.92 * Math.sin(a);
        n ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.strokeStyle = ink(lift(c, f * 0.45), 0.24); g.stroke();
    }
  },
  bars(g, w, h, t, c, l) {
    const n = Math.max(12, Math.floor(w / 9)), a = w / n;
    for (let k = 0; k < n; k++) {
      const e = Math.sin((Math.PI * k) / (n - 1)) ** 1.4, v = Math.abs(Math.sin(k * 1.7 + t * 1.3) * 0.5 + Math.sin(k * 0.6 - t * 0.9) * 0.5);
      const y = Math.max(3, h * 0.68 * e * (0.25 + v * 0.75) * l), q = g.createLinearGradient(0, h / 2 - y / 2, 0, h / 2 + y / 2);
      q.addColorStop(0, ink(lift(c, 0.55), 0.95)); q.addColorStop(1, ink(c, 0.55));
      g.fillStyle = q; g.beginPath(); g.roundRect(k * a + a * 0.24, h / 2 - y / 2, a * 0.5, y, a * 0.25); g.fill();
    }
  },
  pulse(g, w, h, t, c, l) {
    const R = Math.min(w, h) * 0.17, X = w / 2, Y = h / 2, b = R * (1 + 0.05 * Math.sin(t * 2.2));
    for (let k = 0; k < 64; k++) {
      const a = (k / 64) * TAU, r = R * 1.55, e = r + R * (0.18 + 0.34 * l * Math.abs(Math.sin(k * 1.9 + t * 1.6)));
      g.strokeStyle = ink(c, 0.75); g.beginPath(); g.moveTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); g.lineTo(X + Math.cos(a) * e, Y + Math.sin(a) * e); g.stroke();
    }
    const q = g.createRadialGradient(X - R * 0.3, Y - R * 0.4, 0, X, Y, b);
    q.addColorStop(0, ink(lift(c, 0.75), 1)); q.addColorStop(0.45, ink(c, 1)); q.addColorStop(1, ink(c.map((v) => v * 0.45), 1));
    g.fillStyle = q; g.beginPath(); g.arc(X, Y, b, 0, TAU); g.fill();
    for (const s of [-1, 1]) for (let k = 0; k < 14; k++) {
      const e = R * 0.75 * l * Math.exp(-((k - 5) ** 2) / 16) * (0.4 + 0.6 * Math.abs(Math.sin(k + t * 2))), x = X + s * (R * 2.5 + k * 5);
      g.strokeStyle = ink(c, 0.7 * (1 - k / 15)); g.beginPath(); g.moveTo(x, Y - e / 2); g.lineTo(x, Y + e / 2); g.stroke();
    }
  },
  field(g, w, h, t, c, l) {
    const p = 8;
    for (let y = p / 2; y < h; y += p) for (let x = p / 2; x < w; x += p) {
      const d = Math.hypot(((x - w / 2) / w) * 1.7, ((y - h / 2) / h) * 1.25), v = Math.max(0, Math.sin(d * 15 - t * 1.5)) * Math.max(0, 1 - d * 1.15) * l;
      if (v < 0.04) continue;
      g.fillStyle = ink(lift(c, v * 0.5), v); g.beginPath(); g.arc(x, y, 0.6 + v * 2.3, 0, TAU); g.fill();
    }
  },
};
export const FIGURAS = Object.keys(SHAPES);

/* Un solo reloj para todas las figuras visibles, a 30 cuadros por segundo. */
const live = new Set();
let running = false, last = 0;
const loop = (now) => {
  if (!live.size) { running = false; return; }
  requestAnimationFrame(loop);
  if (now - last < 32) return;
  last = now;
  for (const n of live) n._draw(now / 1000);
};
const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
export class FiguraLuz extends Base {
  static observedAttributes = ['shape', 'color', 'level', 'speed', 'static'];
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = '<style>:host{display:block;height:140px;pointer-events:none}:host([hidden]){display:none}canvas{display:block;width:100%;height:100%}</style><canvas aria-hidden="true"></canvas>';
    this._c = this.shadowRoot.querySelector('canvas'); this._seed = Math.random() * 20; this._level = null;
  }
  connectedCallback() {
    this._io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !this._still()) { live.add(this); if (!running) { running = true; requestAnimationFrame(loop); } } else live.delete(this);
    });
    this._io.observe(this);
    this._ro = new ResizeObserver(() => this._draw(performance.now() / 1000)); this._ro.observe(this);
  }
  disconnectedCallback() { live.delete(this); this._io.disconnect(); this._ro.disconnect(); }
  attributeChangedCallback() { if (this._ro) this._draw(performance.now() / 1000); }
  _still() { return this.hasAttribute('static') || matchMedia('(prefers-reduced-motion: reduce)').matches; }
  _draw(now) {
    const n = this._c, w = this.clientWidth, h = this.clientHeight, r = Math.min(devicePixelRatio || 1, 2);
    if (!w || !h) return;
    if (n.width !== Math.round(w * r) || n.height !== Math.round(h * r)) { n.width = Math.round(w * r); n.height = Math.round(h * r); }
    const num = (k) => { const v = parseFloat(this.getAttribute(k)); return Number.isFinite(v) ? v : 1; };
    const target = num('level'); this._level = this._level == null || this._still() ? target : this._level + (target - this._level) * 0.12;
    const c = rgb(this.getAttribute('color')), g = n.getContext('2d'), t = this._still() ? 3 : now * num('speed') + this._seed;
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); g.lineWidth = 1; g.lineCap = 'round';
    // Halo ovalado que se apaga antes de llegar a los bordes
    const q = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    q.addColorStop(0, ink(c, 0.22)); q.addColorStop(0.5, ink(c, 0.08)); q.addColorStop(1, ink(c, 0));
    g.save(); g.translate(w / 2, h / 2); g.scale(w / 2, h / 2); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore();
    g.globalCompositeOperation = 'lighter';
    (SHAPES[this.getAttribute('shape')] || SHAPES.wave)(g, w, h, t, c, this._level);
    g.globalCompositeOperation = 'source-over';
  }
}
if (typeof customElements !== 'undefined' && !customElements.get('figura-luz')) customElements.define('figura-luz', FiguraLuz);
