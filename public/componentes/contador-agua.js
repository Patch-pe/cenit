/**
 * <contador-agua> — contador que se llena de agua hecha de puntos.
 * Web Component sin dependencias.
 *
 * value, goal: cuánto llevas y a cuánto quieres llegar     heading, unit: textos
 * color: color del agua (#rrggbb)     lang: es | en     Evento «change» con detail.value
 */
const rgb = (s) => { const m = /^#([0-9a-f]{6})$/i.exec((s || '').trim()); return m ? [0, 2, 4].map((n) => parseInt(m[1].slice(n, n + 2), 16)) : [38, 150, 255]; };
const T = { es: { left: (n) => `Falta${n === 1 ? '' : 'n'} ${n}`, done: 'Meta cumplida', add: 'Sumar uno', sub: 'Quitar uno', of: 'de' }, en: { left: (n) => `${n} to go`, done: 'Goal reached', add: 'Add one', sub: 'Remove one', of: 'of' } };
const CSS = `
:host{display:block;width:240px;height:290px;font-family:inherit;color:#f4f2ef}
:host([hidden]){display:none}
.card{position:relative;height:100%;border-radius:24px;overflow:hidden;background:linear-gradient(#1b1b1f,#101013);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08),inset 0 1px 0 rgba(255,255,255,.08)}
canvas{position:absolute;inset:0;width:100%;height:100%}
.text{position:absolute;inset:18px 20px auto;display:flex;flex-direction:column;gap:3px;text-shadow:0 1px 8px rgba(0,0,0,.45)}
strong{font-size:16px;font-weight:500;overflow-wrap:anywhere}small{font-size:13px;color:rgba(255,255,255,.72)}
.num{position:absolute;left:20px;right:64px;bottom:16px;font-size:60px;font-weight:300;line-height:1;letter-spacing:-.03em;text-shadow:0 2px 14px rgba(0,0,0,.5)}
.num span{display:block;font-size:15px;font-weight:400;line-height:1.3;letter-spacing:0;color:rgba(255,255,255,.92)}
.keys{position:absolute;right:14px;bottom:14px;display:flex;flex-direction:column;gap:8px}
button{width:44px;height:44px;border-radius:50%;border:0;cursor:pointer;font:inherit;font-size:24px;line-height:1;display:grid;place-items:center;transition:transform .15s}
.add{background:#fff;color:#111}.sub{background:rgba(0,0,0,.45);color:#fff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.2)}
button:active{transform:scale(.92)}button:focus-visible{outline:2px solid #fff;outline-offset:2px}button:disabled{opacity:.35;cursor:default}
@media (prefers-reduced-motion:reduce){button{transition:none}}`;
const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
export class ContadorAgua extends Base {
  static observedAttributes = ['value', 'goal', 'heading', 'unit', 'color', 'lang'];
  constructor() {
    super();
    const s = this.attachShadow({ mode: 'open' });
    s.innerHTML = `<style>${CSS}</style><div class="card" part="card"><canvas aria-hidden="true"></canvas><div class="text"><strong part="heading"></strong><small aria-live="polite"></small></div><div class="num" part="number"><b style="font-weight:inherit"></b><span></span></div><div class="keys"><button class="sub" type="button">−</button><button class="add" type="button">+</button></div></div>`;
    this._q = (x) => s.querySelector(x); this._level = null; this._splash = 0;
    this._q('.add').onclick = () => this._step(1); this._q('.sub').onclick = () => this._step(-1);
  }
  get value() { return Math.max(0, parseFloat(this.getAttribute('value')) || 0); }
  set value(v) { this.setAttribute('value', v); }
  get goal() { return Math.max(1, parseFloat(this.getAttribute('goal')) || 8); }
  connectedCallback() {
    this._io = new IntersectionObserver(([e]) => { this._seen = e.isIntersecting; this._wake(); }); this._io.observe(this);
    this._ro = new ResizeObserver(() => this._paint(performance.now() / 1000)); this._ro.observe(this); this._render();
  }
  disconnectedCallback() { this._io.disconnect(); this._ro.disconnect(); cancelAnimationFrame(this._raf); this._raf = 0; }
  attributeChangedCallback() { if (this._ro) this._render(); }
  _step(n) { const v = Math.max(0, this.value + n); if (v === this.value) return; this._splash = 1; this.value = v; this.dispatchEvent(new CustomEvent('change', { bubbles: true, composed: true, detail: { value: v, goal: this.goal } })); }
  _render() {
    const t = T[(this.getAttribute('lang') || document.documentElement.lang || 'es').slice(0, 2)] || T.en, left = Math.max(0, this.goal - this.value);
    this._q('strong').textContent = this.getAttribute('heading') || ''; this._q('small').textContent = left ? t.left(left) : t.done;
    this._q('.num b').textContent = this.value; this._q('.num span').textContent = `${t.of} ${this.goal} ${this.getAttribute('unit') || ''}`.trim();
    this._q('.add').setAttribute('aria-label', t.add); this._q('.sub').setAttribute('aria-label', t.sub); this._q('.sub').disabled = !this.value; this._wake();
  }
  _calm() { return matchMedia('(prefers-reduced-motion: reduce)').matches; }
  _wake() { if (this._calm()) { this._level = null; this._paint(3); return; } if (!this._raf && this._seen) this._raf = requestAnimationFrame((n) => this._tick(n)); }
  _tick(now) { this._raf = this._seen ? requestAnimationFrame((n) => this._tick(n)) : 0; if (now - (this._last || 0) < 32) return; this._last = now; this._paint(now / 1000); }
  _paint(t) {
    const n = this._q('canvas'), w = this.clientWidth, h = this.clientHeight, r = Math.min(devicePixelRatio || 1, 2); if (!w || !h) return;
    if (n.width !== Math.round(w * r) || n.height !== Math.round(h * r)) { n.width = Math.round(w * r); n.height = Math.round(h * r); }
    const goal = Math.min(1, this.value / this.goal); this._level = this._level == null ? goal : this._level + (goal - this._level) * 0.1; this._splash *= 0.94;
    const g = n.getContext('2d'), c = rgb(this.getAttribute('color')), amp = 2.5 + this._splash * 9, base = h * (1 - this._level * 0.9);
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); if (this._level < 0.004) return;
    const top = (x) => base + Math.sin(x / 30 + t * 2) * amp * 0.6 + Math.sin(x / 17 - t * 2.6) * amp * 0.4;
    const q = g.createLinearGradient(0, base, 0, h); q.addColorStop(0, `rgb(${c.map((v) => Math.round(v * 0.62))})`); q.addColorStop(1, `rgb(${c.map((v) => Math.round(v * 0.26))})`);
    g.fillStyle = q; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w + 5; x += 5) g.lineTo(x, top(x)); g.lineTo(w, h); g.fill();
    for (let y = 2.5; y < h; y += 5) for (let x = 2.5; x < w; x += 5) {
      const o = top(x) + 2; if (y < o) continue;
      const v = 0.5 + 0.5 * Math.sin(x * 0.05 + t * 0.7 + Math.sin(y * 0.07 - t * 0.5) * 2.4) - Math.min(0.45, ((y - o) / h) * 0.7); if (v < 0.25) continue;
      g.fillStyle = `rgba(${c.map((k) => Math.round(k + (255 - k) * (v > 0.8 ? 0.45 : 0)))},${(0.2 + v * 0.6) * (x < w - 64 && y > h - 96 ? 0.28 : 1)})`; g.fillRect(x - 1.6, y - 1.6, 3.2, 3.2);
    }
  }
}
if (typeof customElements !== 'undefined' && !customElements.get('contador-agua')) customElements.define('contador-agua', ContadorAgua);
