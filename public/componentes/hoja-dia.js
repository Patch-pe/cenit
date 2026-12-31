/**
 * <hoja-dia> — hoja de calendario con el día en grande. La esquina se levanta y pasa la página.
 * Web Component sin dependencias.
 *
 * date: "2027-01-01" (hoy)     marked: JSON con fechas que llevan un punto, ["2027-01-06"]
 * note, note-detail, action-label: aviso de abajo     lang: es | en | …
 * Eventos: «datechange» con detail.date y «action» al tocar el aviso. Métodos: next(), prev()
 */
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const add = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const TXT = { es: { next: 'Pasar al día siguiente', prev: 'Volver al día anterior', open: 'Ver' }, en: { next: 'Turn to next day', prev: 'Back to previous day', open: 'Open' } };
try { CSS.registerProperty({ name: '--hoja-esquina', syntax: '<length>', inherits: true, initialValue: '46px' }); } catch { /* sin animación de la esquina */ }
const STYLE = `
:host{display:block;width:320px;aspect-ratio:300/392;container-type:inline-size;font-family:inherit;color:#17171a;-webkit-user-select:none;user-select:none}
:host([hidden]){display:none}
.pad{position:relative;height:100%;perspective:1500px;--hoja-esquina:46px;transition:--hoja-esquina .35s cubic-bezier(.2,.8,.3,1)}
.pad:has(.peel:hover),.pad:has(.peel:focus-visible){--hoja-esquina:84px}
.base,.sheet{position:absolute;inset:6cqw 0 0;border-radius:7cqw;background:#fdfdfc}
.base{background:#d9d7d2;box-shadow:0 2.5cqw 0 -1cqw #bdbab5,0 9cqw 14cqw -4cqw rgba(0,0,0,.6)}
.sheet{padding:12cqw 7cqw 6cqw;display:flex;flex-direction:column;transform-origin:50% 0;backface-visibility:hidden}
.top{clip-path:polygon(0 0,100% 0,100% calc(100% - var(--hoja-esquina)),calc(100% - var(--hoja-esquina)) 100%,0 100%)}
.fold{position:absolute;right:0;bottom:0;width:var(--hoja-esquina);height:var(--hoja-esquina);pointer-events:none;border-radius:30% 0 0 0;clip-path:polygon(0 0,100% 0,0 100%);background:linear-gradient(135deg,#fff 0,#e8e6e2 32%,#c4c1bb 48%,transparent 50%);filter:drop-shadow(-2px -2px 3px rgba(0,0,0,.28))}
.peel{position:absolute;right:0;bottom:0;width:84px;height:84px;border-radius:50% 0 7cqw 0}
.peel:focus-visible{outline:3px solid #338ced;outline-offset:-6px}
.rings{position:absolute;left:11cqw;right:11cqw;top:0;display:flex;justify-content:space-between;pointer-events:none;z-index:3}
.rings svg{width:5cqw;height:14cqw;overflow:visible}
.month{display:flex;align-items:center;justify-content:space-between;font-weight:600;font-size:max(14px,4.6cqw)}
.month span{text-transform:capitalize}
button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
.back{width:36px;height:36px;margin:-8px -8px -8px 0;border-radius:50%;display:grid;place-items:center}.back:hover{background:#0001}
.back:focus-visible,.note:focus-visible,.d:focus-visible{outline:2px solid #338ced;outline-offset:1px}
.mini{display:grid;grid-template-columns:repeat(7,1fr);text-align:center;margin-top:3cqw;font-size:max(12px,3.7cqw);row-gap:1cqw}
.mini i{font-style:normal;color:#6c6a68;font-size:max(11px,3.1cqw)}
.d{position:relative;height:8.6cqw;border-radius:50%;width:8.6cqw;justify-self:center}.d.on{background:#17171a;color:#fff}.d.mk::after{content:'';position:absolute;right:0;top:0;width:5px;height:5px;border-radius:50%;background:#e0442e}
hr{border:0;border-top:1px solid #0000001a;margin:3cqw 0 0;width:100%}
.name{text-align:center;margin-top:4cqw;font-size:max(13px,4cqw);color:#4b4947;text-transform:capitalize}
.big{flex:1;display:grid;place-items:center;font-weight:700;font-size:37cqw;line-height:.8;letter-spacing:-.05em;font-variant-numeric:tabular-nums;min-height:0}
.note{display:flex;align-items:center;gap:2.5cqw;text-align:left;background:#efedea;border-radius:4.5cqw;padding:3cqw 3.6cqw;margin-right:calc(var(--hoja-esquina)*.55);min-height:44px}
.note span{flex:1;min-width:0;display:block;font-size:max(13px,4cqw);font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.note small{display:block;font-weight:400;color:#5d5b59;font-size:max(12px,3.4cqw);overflow:hidden;text-overflow:ellipsis}
.note::before{content:'';flex:none;width:7px;height:7px;border-radius:50%;background:#0f8f63}
.shade{position:absolute;inset:0;border-radius:inherit;background:#000;opacity:0;pointer-events:none}`;
const RING = '<svg viewBox="0 0 16 46" fill="none"><circle cx="8" cy="38" r="5" fill="#2a2a2d"/><path d="M5 38V9a4 4 0 0 1 4-4c2.6 0 3.6 2 3.6 4.4V36" stroke="#7d8086" stroke-width="3.2" stroke-linecap="round"/><path d="M4.4 36V9.6M12 33V9.6" stroke="#fff" stroke-opacity=".75" stroke-width="1"/></svg>';
const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
export class HojaDia extends Base {
  static observedAttributes = ['date', 'marked', 'note', 'note-detail', 'lang'];
  constructor() {
    super();
    const s = this.attachShadow({ mode: 'open' });
    s.innerHTML = `<style>${STYLE}</style><div class="pad"><div class="base"></div><div class="sheet under" inert aria-hidden="true"></div><div class="sheet top"></div><div class="fold"></div><button class="peel" type="button"></button><div class="rings" aria-hidden="true">${RING.repeat(6)}</div></div>`;
    this._q = (x) => s.querySelector(x);
    s.addEventListener('click', (e) => {
      if (e.target.closest('.peel')) this.next(); else if (e.target.closest('.back')) this.prev();
      else if (e.target.closest('.note')) this.dispatchEvent(new CustomEvent('action', { bubbles: true, composed: true, detail: { date: this.date } }));
      else { const d = e.target.closest('[data-d]'); if (d && d.dataset.d !== this.date) this._to(d.dataset.d); }
    });
  }
  get date() { const d = this.getAttribute('date'); return /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : iso(new Date()); }
  set date(d) { this.setAttribute('date', d); }
  next() { this._to(add(this.date, 1)); }
  prev() { this._to(add(this.date, -1)); }
  connectedCallback() { this._render(); }
  attributeChangedCallback() { if (this.isConnected && !this._busy) this._render(); }
  _to(date) {
    const fwd = date > this.date, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, from = this._html(this.date, true);
    this._ghost?.remove(); this._busy = true; this.date = date; this._busy = false;
    this.dispatchEvent(new CustomEvent('datechange', { bubbles: true, composed: true, detail: { date } }));
    this._render(); if (calm) return;
    // La hoja que se va (o la que vuelve) gira sobre las anillas
    const g = document.createElement('div'); g.className = 'sheet'; g.inert = true; g.innerHTML = (fwd ? from : this._html(date, true)) + '<div class="shade"></div>'; g.style.zIndex = 2;
    this._q('.pad').append(g); this._ghost = g;
    const up = [{ transform: 'rotateX(0deg)', opacity: 1 }, { transform: 'rotateX(82deg)', opacity: 1, offset: 0.8 }, { transform: 'rotateX(104deg)', opacity: 0 }];
    const o = { duration: 520, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'both', direction: fwd ? 'normal' : 'reverse' };
    g.lastElementChild.animate([{ opacity: 0 }, { opacity: 0.4 }], o);
    g.animate(up, o).finished.then(() => g.remove(), () => {});
  }
  _html(date, plain) {
    const lang = this.getAttribute('lang') || document.documentElement.lang || 'es', t = TXT[lang.slice(0, 2)] || TXT.en, d = parse(date), f = (o, x = d) => esc(new Intl.DateTimeFormat(lang, o).format(x));
    let marked = []; try { marked = JSON.parse(this.getAttribute('marked') || '[]'); } catch { /* sin marcas */ }
    const mon = add(date, -((d.getDay() + 6) % 7)); let mini = '';
    for (let k = 0; k < 7; k++) mini += `<i>${f({ weekday: 'narrow' }, parse(add(mon, k)))}</i>`;
    for (let k = 0; k < 14; k++) { const x = add(mon, k); mini += `<button type="button" class="d ${x === date ? 'on' : ''} ${marked.includes(x) ? 'mk' : ''}" data-d="${x}" aria-label="${f({ day: 'numeric', month: 'long' }, parse(x))}">${+x.slice(8)}</button>`; }
    const note = plain ? '' : this.getAttribute('note');
    return `<div class="month"><span>${f({ month: 'long' })} ${d.getFullYear()}</span><button type="button" class="back" aria-label="${t.prev}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m14.5 6-6 6 6 6"/></svg></button></div><div class="mini">${mini}</div><hr><div class="name">${f({ weekday: 'long' })}</div><div class="big">${d.getDate()}</div>${note ? `<button type="button" class="note"><span>${esc(note)}<small>${esc(this.getAttribute('note-detail') || '')}</small></span></button>` : '<div style="min-height:44px"></div>'}`;
  }
  _render() {
    const lang = (this.getAttribute('lang') || document.documentElement.lang || 'es').slice(0, 2);
    this._q('.top').innerHTML = this._html(this.date); this._q('.under').innerHTML = this._html(add(this.date, 1), true);
    this._q('.peel').setAttribute('aria-label', (TXT[lang] || TXT.en).next);
  }
}
if (typeof customElements !== 'undefined' && !customElements.get('hoja-dia')) customElements.define('hoja-dia', HojaDia);
