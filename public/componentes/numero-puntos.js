/**
 * <numero-puntos> — números hechos con puntos que se encienden y se apagan al cambiar.
 * Web Component sin dependencias. Usa el color del texto y la altura que le des.
 *
 * value: cifras, y los signos % / : . −     off: opacidad de los puntos apagados (0.09)
 */
const GLYPHS = { 0: '0E11131519110E', 1: '040C040404040E', 2: '0E11010608101F', 3: '1F02040201110E', 4: '02060A12 1F0202', 5: '1F101E0101110E', 6: '0608101E11110E', 7: '1F010204080808', 8: '0E11110E11110E', 9: '0E11110F01020C', '%': '18190204081303', '/': '00010204081000', ':': '00040400040400', '.': '00000000000404', '-': '0000000E000000' };
const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
export class NumeroPuntos extends Base {
  static observedAttributes = ['value', 'off'];
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = '<style>:host{display:inline-block;height:42px;line-height:0}:host([hidden]){display:none}svg{height:100%;fill:currentColor;overflow:visible}circle{transition:opacity .35s}@media (prefers-reduced-motion:reduce){circle{transition:none}}</style><svg aria-hidden="true"></svg>';
    this._svg = this.shadowRoot.querySelector('svg');
  }
  get value() { return this.getAttribute('value') || ''; }
  set value(v) { this.setAttribute('value', v); }
  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }
  _render() {
    const text = this.value.replace(/[−–]/g, '-'), off = parseFloat(this.getAttribute('off')) || 0.09, dots = []; let x = 0;
    for (const ch of text) {
      const g = GLYPHS[ch]?.replace(/ /g, ''); if (!g) { x += 3; continue; }
      const narrow = ch === ':' || ch === '.';
      for (let r = 0; r < 7; r++) { const b = parseInt(g.slice(r * 2, r * 2 + 2), 16); for (let k = narrow ? 2 : 0; k < (narrow ? 3 : 5); k++) dots.push([x + k - (narrow ? 2 : 0), r, (b >> (4 - k)) & 1]); }
      x += narrow ? 2 : 6;
    }
    this._svg.setAttribute('viewBox', `0 0 ${Math.max(1, x - 1)} 7`);
    while (this._svg.childElementCount < dots.length) { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', 0.4); this._svg.append(c); }
    while (this._svg.childElementCount > dots.length) this._svg.lastElementChild.remove();
    dots.forEach(([cx, cy, on], n) => { const c = this._svg.children[n]; c.setAttribute('cx', cx + 0.5); c.setAttribute('cy', cy + 0.5); c.style.opacity = on ? 1 : off; });
    this.setAttribute('role', 'img'); if (!this.hasAttribute('aria-label') || this._own) { this._own = true; this.setAttribute('aria-label', this.value); }
  }
}
if (typeof customElements !== 'undefined' && !customElements.get('numero-puntos')) customElements.define('numero-puntos', NumeroPuntos);
