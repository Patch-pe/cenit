/**
 * <calendario-espiral> — mes con anillas y marcas en los días, como un calendario de papel.
 * Web Component sin dependencias.
 *
 * month: "2027-01" (el actual)     selected: "2027-01-15"     lang: es | en | …     dark: versión oscura
 * marks: JSON con [{ "date":"2027-01-15", "label":"Internet", "color":"#338ced", "done":true }]
 * Eventos: «dayclick» con detail.date y «monthchange» con detail.month
 */
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const safe = (c) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#338ced');
const TXT = { es: { prev: 'Mes anterior', next: 'Mes siguiente', done: 'hecho' }, en: { prev: 'Previous month', next: 'Next month', done: 'done' } };
const CSS = `
:host{display:block;max-width:420px;font-family:inherit;--paper:#fdfdfc;--under:#dcdad6;--ink:#17171a;--soft:#6c6a68;--off:#b9b6b2;--wire:#8d8f94;--hole:#2a2a2d;-webkit-user-select:none;user-select:none}
:host([hidden]){display:none}
:host([dark]){--paper:#1c1c20;--under:#0c0c0e;--ink:#f3f1ee;--soft:#a5a2a0;--off:#5b595a;--hole:#000}
.sheet{position:relative;margin-top:16px;padding:34px 18px 18px;border-radius:22px;background:var(--paper);color:var(--ink);box-shadow:0 5px 0 -1px var(--under),0 10px 0 -3px color-mix(in srgb,var(--under) 80%,#000),0 24px 40px -12px rgba(0,0,0,.55)}
.rings{position:absolute;left:26px;right:26px;top:-15px;display:flex;justify-content:space-between;pointer-events:none}
.rings svg{width:12px;height:36px;overflow:visible}
header{display:flex;align-items:center;gap:2px;margin-bottom:8px}
h3{flex:1;margin:0;font-size:17px;font-weight:600;text-transform:capitalize}h3 span{font-weight:400;color:var(--soft)}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;padding:0}
.nav{width:40px;height:40px;border-radius:50%;display:grid;place-items:center}.nav:hover{background:color-mix(in srgb,var(--ink) 8%,transparent)}
.grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;text-align:center}
.wd{font-size:12px;color:var(--soft);padding:4px 0;text-transform:capitalize}
.day{position:relative;aspect-ratio:1;max-height:48px;width:100%;border-radius:12px;font-size:15px;display:grid;place-items:center;font-variant-numeric:tabular-nums}
.day:hover{background:color-mix(in srgb,var(--ink) 7%,transparent)}
.day:focus-visible,.nav:focus-visible{outline:2px solid #338ced;outline-offset:1px}
.out{color:var(--off)}
.today .n{background:var(--ink);color:var(--paper);border-radius:50%;width:32px;height:32px;display:grid;place-items:center}
.sel{box-shadow:inset 0 0 0 1.5px var(--ink)}
.tag{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;color:#fff;font-size:13px;font-weight:600;background:linear-gradient(160deg,color-mix(in srgb,var(--c),#fff 16%),color-mix(in srgb,var(--c),#000 28%));box-shadow:0 2px 5px rgba(0,0,0,.3)}
.day small{position:absolute;right:1px;bottom:1px;min-width:16px;padding:1px 3px;border-radius:6px;background:var(--paper);font-size:11px;line-height:1.2;color:var(--ink)}
.more{position:absolute;top:1px;right:2px;font-size:11px;font-weight:600}
.done .tag{opacity:.42}
.grid.in{animation:in .3s cubic-bezier(.2,.8,.3,1)}@keyframes in{from{opacity:0;transform:translateX(var(--from))}}
@media (prefers-reduced-motion:reduce){.grid.in{animation:none}}`;
const RING = '<svg viewBox="0 0 12 36" fill="none"><circle cx="6" cy="29" r="4" fill="var(--hole)"/><path d="M4 29V7a3 3 0 0 1 3-3c2 0 2.5 1.5 2.5 3" stroke="var(--wire)" stroke-width="2.6" stroke-linecap="round"/><path d="M3.3 27V8" stroke="#fff" stroke-opacity=".65" stroke-width=".8"/></svg>';
const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
export class CalendarioEspiral extends Base {
  static observedAttributes = ['month', 'selected', 'marks', 'lang'];
  constructor() {
    super();
    const s = this.attachShadow({ mode: 'open' });
    s.innerHTML = `<style>${CSS}</style><div class="sheet" part="sheet"><div class="rings" aria-hidden="true">${RING.repeat(9)}</div><header><h3 aria-live="polite"></h3><button class="nav" type="button" data-go="-1"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m14.5 6-6 6 6 6"/></svg></button><button class="nav" type="button" data-go="1"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m9.5 6 6 6-6 6"/></svg></button></header><div class="grid"></div></div>`;
    s.addEventListener('click', (e) => {
      const go = e.target.closest('[data-go]'), day = e.target.closest('[data-d]');
      if (go) this.go(+go.dataset.go);
      if (day) this.dispatchEvent(new CustomEvent('dayclick', { bubbles: true, composed: true, detail: { date: day.dataset.d } }));
    });
    this._s = s;
  }
  get month() { const m = this.getAttribute('month'); return /^\d{4}-(0[1-9]|1[0-2])$/.test(m || '') ? m : iso(new Date()).slice(0, 7); }
  set month(m) { this.setAttribute('month', m); }
  /** Avanza o retrocede meses. */
  go(n) { const [y, m] = this.month.split('-').map(Number), d = new Date(y, m - 1 + n, 1, 12); this._dir = n; this.month = iso(d).slice(0, 7); this.dispatchEvent(new CustomEvent('monthchange', { bubbles: true, composed: true, detail: { month: this.month } })); }
  connectedCallback() { this._render(); }
  attributeChangedCallback() { if (this.isConnected) this._render(); }
  _render() {
    const lang = this.getAttribute('lang') || document.documentElement.lang || 'es', t = TXT[lang.slice(0, 2)] || TXT.en, [y, m] = this.month.split('-').map(Number);
    let marks = []; try { marks = JSON.parse(this.getAttribute('marks') || '[]'); } catch { /* sin marcas */ }
    const by = {}; for (const k of marks) (by[k.date] ??= []).push(k);
    const first = new Date(y, m - 1, 1, 12), start = 1 - ((first.getDay() + 6) % 7), cells = Math.ceil((1 - start + new Date(y, m, 0).getDate()) / 7) * 7, today = iso(new Date());
    this._s.querySelector('h3').innerHTML = `${esc(new Intl.DateTimeFormat(lang, { month: 'long' }).format(first))} <span>${y}</span>`;
    this._s.querySelectorAll('.nav').forEach((b, n) => b.setAttribute('aria-label', n ? t.next : t.prev));
    const wd = new Intl.DateTimeFormat(lang, { weekday: 'short' }), full = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long' }); let h = '';
    for (let k = 0; k < 7; k++) h += `<div class="wd" aria-hidden="true">${esc(wd.format(new Date(2027, 0, 4 + k, 12)).replace('.', ''))}</div>`;
    for (let k = 0; k < cells; k++) {
      const d = new Date(y, m - 1, start + k, 12), s = iso(d), x = by[s] || [], c = ['day', d.getMonth() !== m - 1 && 'out', s === today && 'today', s === this.getAttribute('selected') && 'sel', x.length && x.every((q) => q.done) && 'done'].filter(Boolean).join(' ');
      const body = x.length ? `<span class="tag" style="--c:${safe(x[0].color)}">${esc([...String(x[0].label || '·')][0].toUpperCase())}</span><small>${d.getDate()}</small>${x.length > 1 ? `<span class="more">+${x.length - 1}</span>` : ''}` : `<span class="n">${d.getDate()}</span>`;
      h += `<button type="button" class="${c}" data-d="${s}" ${s === today ? 'aria-current="date"' : ''} title="${esc(x.map((q) => q.label).join(', '))}" aria-label="${esc([full.format(d), ...x.map((q) => q.label + (q.done ? `, ${t.done}` : ''))].join('. '))}">${body}</button>`;
    }
    const g = this._s.querySelector('.grid'); g.innerHTML = h;
    if (this._dir) { g.style.setProperty('--from', `${this._dir * 18}px`); g.classList.remove('in'); void g.offsetWidth; g.classList.add('in'); this._dir = 0; }
  }
}
if (typeof customElements !== 'undefined' && !customElements.get('calendario-espiral')) customElements.define('calendario-espiral', CalendarioEspiral);
