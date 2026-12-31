/**
 * <carpeta-archivos> — carpeta de vidrio con papeles que asoman al pasar por encima.
 * Web Component sin dependencias. Se comporta como un botón: escucha «click».
 *
 * heading, note: textos     color: #rrggbb     images: JSON con hasta 3 direcciones de imagen
 * selected: carpeta abierta
 */
const CSS = `
:host{display:block;width:200px;font-family:inherit;color:#fff}:host([hidden]){display:none}
button{all:unset;box-sizing:border-box;display:block;position:relative;width:100%;aspect-ratio:200/158;cursor:pointer;-webkit-tap-highlight-color:transparent}
button:focus-visible{outline:2px solid #fff;outline-offset:4px;border-radius:18px}
.back{position:absolute;inset:8% 0 0;border-radius:16px;background:linear-gradient(color-mix(in srgb,var(--c),#000 32%),color-mix(in srgb,var(--c),#000 62%))}
.back::before{content:'';position:absolute;left:0;top:-9%;width:46%;height:22%;border-radius:14px 14px 0 0;background:color-mix(in srgb,var(--c),#000 32%)}
.p{position:absolute;left:9%;right:9%;top:16%;height:62%;border-radius:10px;background:#f3f1ed center/cover;box-shadow:0 1px 5px rgba(0,0,0,.35);transition:transform .35s cubic-bezier(.2,.9,.3,1.2)}
.p:nth-child(2){transform:translateY(-1%) scale(.9);filter:brightness(.8)}.p:nth-child(3){transform:translateY(5%) scale(.95);filter:brightness(.92)}.p:nth-child(4){transform:translateY(12%)}
.front{position:absolute;inset:40% 0 0;border-radius:14px 14px 16px 16px;padding:12px 14px;display:flex;flex-direction:column;justify-content:flex-end;transform-origin:50% 100%;transition:transform .35s cubic-bezier(.2,.8,.3,1);
  background:linear-gradient(160deg,color-mix(in srgb,var(--c),transparent 22%),color-mix(in srgb,var(--c),#000 48%));backdrop-filter:blur(9px);-webkit-backdrop-filter:blur(9px);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 10px 22px -10px #000}
strong{font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 3px rgba(0,0,0,.45)}small{font-size:13px;color:rgba(255,255,255,.88);text-shadow:0 1px 3px rgba(0,0,0,.45)}
:host([empty]) .p{display:none}
button:hover .front,button:focus-visible .front,:host([selected]) .front{transform:perspective(600px) rotateX(-16deg)}
button:hover .p:nth-child(2),:host([selected]) .p:nth-child(2){transform:translateY(-22%) scale(.9) rotate(-3deg)}button:hover .p:nth-child(3),:host([selected]) .p:nth-child(3){transform:translateY(-12%) scale(.95) rotate(2deg)}button:hover .p:nth-child(4),:host([selected]) .p:nth-child(4){transform:translateY(-1%)}
@media (prefers-reduced-motion:reduce){.p,.front{transition:none}}`;
const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
export class CarpetaArchivos extends Base {
  static observedAttributes = ['heading', 'note', 'color', 'images', 'selected'];
  constructor() {
    super();
    this.attachShadow({ mode: 'open', delegatesFocus: true }).innerHTML = `<style>${CSS}</style><button type="button"><div class="back"></div><div class="p"></div><div class="p"></div><div class="p"></div><div class="front" part="front"><strong></strong><small></small></div></button>`;
  }
  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }
  _render() {
    const q = (x) => this.shadowRoot.querySelector(x), c = this.getAttribute('color') || '';
    this.style.setProperty('--c', /^#[0-9a-f]{6}$/i.test(c) ? c : '#4a6cf7');
    q('strong').textContent = this.getAttribute('heading') || ''; q('small').textContent = this.getAttribute('note') || ''; q('button').setAttribute('aria-pressed', this.hasAttribute('selected'));
    let im = []; try { im = JSON.parse(this.getAttribute('images') || '[]'); } catch { /* sin imágenes */ }
    this.shadowRoot.querySelectorAll('.p').forEach((p, n) => { p.style.backgroundImage = im[2 - n] ? `url("${encodeURI(String(im[2 - n])).replace(/["\\]/g, '')}")` : ''; });
  }
}
if (typeof customElements !== 'undefined' && !customElements.get('carpeta-archivos')) customElements.define('carpeta-archivos', CarpetaArchivos);
