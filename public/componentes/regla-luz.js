/**
 * <regla-luz> — control deslizante con forma de regla y un punto de luz.
 * Web Component sin dependencias. Funciona con teclado y lector de pantalla.
 *
 * min, max, step, value     label: nombre del control     unit: texto tras los números (%)
 * color: color de la luz     Eventos «input» y «change», con .value
 */
const CSS = `
:host{display:block;font-family:inherit;color:#f2f0ed}:host([hidden]){display:none}
.w{position:relative;height:64px}
svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
line{stroke:currentColor;stroke-width:1.4;stroke-linecap:round;opacity:.26;transition:opacity .2s}line.on{opacity:.95}
text{fill:currentColor;opacity:.62;font-size:12px;text-anchor:middle}
input{position:absolute;left:0;right:0;top:0;width:100%;height:40px;margin:0;opacity:0;cursor:grab}input:active{cursor:grabbing}
.dot{position:absolute;top:20px;width:14px;height:14px;margin:-7px;border-radius:50%;background:#fff;pointer-events:none;box-shadow:0 0 0 4px color-mix(in srgb,var(--c) 45%,transparent),0 0 22px 6px var(--c)}
input:focus-visible~.dot{outline:2px solid #fff;outline-offset:6px}`;
const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
export class ReglaLuz extends Base {
  static observedAttributes = ['min', 'max', 'step', 'value', 'label', 'unit', 'color'];
  constructor() {
    super();
    const s = this.attachShadow({ mode: 'open' });
    s.innerHTML = `<style>${CSS}</style><div class="w"><svg aria-hidden="true"></svg><input type="range"><div class="dot"></div></div>`;
    this._svg = s.querySelector('svg'); this._in = s.querySelector('input'); this._dot = s.querySelector('.dot');
    this._in.addEventListener('input', (e) => { e.stopPropagation(); this._move(); this.dispatchEvent(new Event('input', { bubbles: true, composed: true })); });
    this._in.addEventListener('change', (e) => { e.stopPropagation(); this.dispatchEvent(new Event('change', { bubbles: true, composed: true })); });
  }
  _n(k, d) { const v = parseFloat(this.getAttribute(k)); return Number.isFinite(v) ? v : d; }
  get value() { return +this._in.value; }
  set value(v) { this.setAttribute('value', v); }
  connectedCallback() { this._ro = new ResizeObserver(() => this._draw()); this._ro.observe(this); this._setup(); }
  disconnectedCallback() { this._ro.disconnect(); }
  attributeChangedCallback() { if (this._ro) this._setup(); }
  _setup() {
    const i = this._in; i.min = this._n('min', 0); i.max = this._n('max', 100); i.step = this._n('step', 1); i.value = this._n('value', +i.min);
    i.setAttribute('aria-label', this.getAttribute('label') || ''); this.style.setProperty('--c', /^#[0-9a-f]{6}$/i.test(this.getAttribute('color') || '') ? this.getAttribute('color') : '#7a6bff'); this._draw();
  }
  _x(f) { return 9 + f * (this.clientWidth - 18); }
  _draw() {
    const w = this.clientWidth; if (!w) return;
    const n = Math.max(20, Math.min(100, Math.floor(w / 80) * 10)), big = n / (w < 340 ? 2 : 4), min = +this._in.min, max = +this._in.max; let s = '';
    for (let k = 0; k <= n; k++) { const x = this._x(k / n), m = Number.isInteger(k / big), l = m ? 11 : 6; s += `<line data-f="${k / n}" x1="${x}" x2="${x}" y1="${20 - l}" y2="${20 + l}"/>`; if (m) s += `<text x="${Math.min(w - 16, Math.max(12, x))}" y="56">${Math.round((min + ((max - min) * k) / n) * 10) / 10}</text>`; }
    this._svg.innerHTML = s; this._move();
  }
  _move() {
    const i = this._in, f = (i.value - i.min) / (i.max - i.min || 1); this._dot.style.left = this._x(f) + 'px';
    for (const l of this._svg.querySelectorAll('line')) l.classList.toggle('on', +l.dataset.f <= f + 0.0001);
    i.setAttribute('aria-valuetext', i.value + (this.getAttribute('unit') || ''));
  }
}
if (typeof customElements !== 'undefined' && !customElements.get('regla-luz')) customElements.define('regla-luz', ReglaLuz);
