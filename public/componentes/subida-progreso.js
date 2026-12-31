/**
 * <subida-progreso> — tarjeta de subida con anillo, cometa de puntos y chispas.
 * Web Component sin dependencias: funciona en HTML, React, Vue, Svelte, Angular…
 * Guía de uso: README.md
 */

const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const rgba = (c, a = 1) => `rgba(${c.map((v) => Math.round(v)).join(',')},${clamp(a, 0, 1).toFixed(3)})`;
const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];
const RED = [255, 82, 74];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hex = (s) => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((s || '').trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};

/* Medidas en unidades de diseño: la tarjeta mide 740 de ancho. */
const W = 740, H = 791, CX = 370, CY = 449, R = 169, STROKE = 11.5, GRID = 6.9;

const TEXT = {
  es: {
    locale: 'es-419', heading: 'Fotos', unit: 'archivos',
    active: 'Respaldando · <b>{n}</b> de {t} {u}', plain: 'Respaldando', paused: 'En pausa · <b>{n}</b> de {t} {u}', plainPaused: 'En pausa',
    done: 'Al día · {t} {u}', plainDone: 'Al día', failed: 'Interrumpido · <b>{n}</b> de {t} {u}', plainFailed: 'Interrumpido',
    lPreparing: 'Preparando', lUploading: 'Subiendo', lPaused: 'En pausa', lError: 'Sin conexión',
    left: '<b>{e}</b> restantes', doneNote: 'Listo · Ahora mismo',
    pause: 'Pausar', resume: 'Reanudar', retry: 'Reintentar', complete: 'Completado',
  },
  en: {
    locale: 'en-US', heading: 'Photo Library', unit: 'items',
    active: 'Backing up · <b>{n}</b> of {t} {u}', plain: 'Backing up', paused: 'Paused · <b>{n}</b> of {t} {u}', plainPaused: 'Paused',
    done: 'Up to date · {t} {u}', plainDone: 'Up to date', failed: 'Interrupted · <b>{n}</b> of {t} {u}', plainFailed: 'Interrupted',
    lPreparing: 'Preparing', lUploading: 'Uploading', lPaused: 'Paused', lError: 'No connection',
    left: '<b>{e}</b> left', doneNote: 'Last backup · Just now',
    pause: 'Pause', resume: 'Resume', retry: 'Retry', complete: 'Complete',
  },
};

const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  cloud: svg('<path d="M7.2 17.6H6.6a4.3 4.3 0 0 1-.7-8.5 6.2 6.2 0 0 1 12-.5 4.6 4.6 0 0 1-.5 9h-.6"/><path d="M12 20.4v-7.6M9.2 15.2 12 12.4l2.8 2.8"/>'),
  pause: svg('<rect x="6.6" y="5" width="3.9" height="14" rx="1.2"/><rect x="13.5" y="5" width="3.9" height="14" rx="1.2"/>'),
  play: svg('<path d="M8 5.6v12.8a.8.8 0 0 0 1.2.7l10-6.4a.8.8 0 0 0 0-1.4l-10-6.4a.8.8 0 0 0-1.2.7Z"/>'),
  retry: svg('<path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4"/><path d="M19.8 3.6v4.2h-4.2"/>'),
  check: svg('<path d="m5.5 12.6 4.2 4.2 8.8-9.2" stroke-width="2.4"/>'),
  arrow: svg('<path d="M7 17 17 7M8.6 7H17v8.4" stroke-width="2.2"/>'),
};

const u = (n) => `${((n / W) * 100).toFixed(3)}cqw`;
const CSS = `
:host{display:inline-block;flex:none;width:380px;vertical-align:top}
:host([hidden]){display:none}
.root{position:relative;width:100%;aspect-ratio:${W}/${H};container-type:inline-size;color:#f4f4f5;line-height:1.2;
  font-family:var(--subida-font,'Geist','Inter',system-ui,sans-serif);-webkit-font-smoothing:antialiased}
.card{position:absolute;inset:0;border-radius:${u(60)};overflow:hidden;
  background:radial-gradient(70% 34% at 42% 0,rgba(255,255,255,.085),transparent),linear-gradient(#1b1b1c,#101012 34%,#0a0a0c)}
.edge{position:absolute;inset:0;border-radius:inherit;padding:max(1px,${u(1.7)});pointer-events:none;
  background:radial-gradient(${u(300)} ${u(300)} at var(--hx,50%) var(--hy,50%),rgba(var(--accent),var(--ha,0)),transparent),
    linear-gradient(160deg,rgba(255,255,255,.42),rgba(255,255,255,.13) 32%,rgba(255,255,255,.07) 60%,rgba(255,255,255,.12));
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;
  mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
header{position:absolute;left:${u(41)};right:${u(42)};top:${u(42)};display:flex;align-items:center;gap:${u(22)}}
.tile{flex:none;width:${u(85)};height:${u(85)};border-radius:${u(24)};display:grid;place-items:center;color:#dcdcde;
  background:linear-gradient(#303031,#222223);box-shadow:inset 0 0 0 1px rgba(255,255,255,.06),inset 0 1px 0 rgba(255,255,255,.07)}
.tile svg,.tile ::slotted(svg){width:${u(38)};height:${u(38)}}
.titles{flex:1;min-width:0}
.titles strong,.sub{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.titles strong{font-size:max(14px,${u(28.5)});font-weight:500;letter-spacing:-.01em;margin-bottom:${u(9)}}
.sub{font-size:max(11.5px,${u(20)});color:#8c8c90}
b{font-weight:500;color:#f4f4f5;font-variant-numeric:tabular-nums}
.ctrl{flex:none;position:relative;width:${u(69)};height:${u(69)};border-radius:50%;border:0;padding:0;display:grid;place-items:center;cursor:pointer;
  color:#cfcfd2;background:#262627;box-shadow:inset 0 0 0 1px rgba(255,255,255,.07);transition:background .2s,opacity .3s,filter .3s,visibility .3s}
.ctrl::after{content:'';position:absolute;inset:50%;width:44px;height:44px;margin:-22px}
.ctrl:hover{background:#333335}
.ctrl svg{width:${u(28)};height:${u(28)}}
button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.center{position:absolute;left:0;right:0;top:${u(CY)};height:0;text-align:center}
.num{position:absolute;left:0;right:0;top:${u(-60)};display:flex;justify-content:center;align-items:baseline;line-height:1;
  font-size:${u(92)};font-weight:500;letter-spacing:-.035em;font-variant-numeric:tabular-nums;transition:opacity .28s,filter .28s,transform .28s}
.num i{font-style:normal;font-size:${u(37)};font-weight:400;color:#6f6f74;margin-left:${u(5)};letter-spacing:0}
.label{position:absolute;left:50%;top:${u(45)};width:${u(280)};margin-left:${u(-140)};font-size:max(11px,${u(19)});color:#85858a;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:opacity .28s,filter .28s}
.ok{position:absolute;left:50%;top:0;width:${u(123)};height:${u(123)};margin:${u(-61.5)};border-radius:50%;display:grid;place-items:center;color:#fff;
  background:radial-gradient(circle,rgba(10,10,14,.9) 22%,rgba(var(--accent),.5) 100%);
  box-shadow:inset 0 0 0 max(1px,${u(2.2)}) rgba(var(--soft),.95),0 0 ${u(26)} rgba(var(--accent),.22);
  opacity:0;filter:blur(${u(10)});transform:scale(.72);transition:opacity .34s,filter .34s,transform .5s cubic-bezier(.2,1.3,.4,1)}
.ok svg{width:${u(52)};height:${u(52)}}
.ok path{stroke-dasharray:22;stroke-dashoffset:22;transition:stroke-dashoffset .36s .16s ease-out}
footer{position:absolute;left:${u(47)};right:${u(42)};bottom:${u(42)};height:${u(68)};display:flex;align-items:center;justify-content:space-between;gap:12px;
  font-size:max(12px,${u(21)});color:#85858a;white-space:nowrap}
.meta{min-width:0;overflow:hidden;text-overflow:ellipsis}
.meta span+span{margin-left:${u(24)}}
.action{flex:none;font:inherit;font-weight:500;color:#fff;height:max(36px,${u(68)});padding:0 ${u(18)};border:0;border-radius:99px;display:flex;align-items:center;gap:${u(12)};cursor:pointer;
  background:linear-gradient(rgba(var(--accent),.34),rgba(var(--accent),.14) 50%,rgba(var(--accent),.34)),#0a0c18;
  box-shadow:inset 0 0 0 max(1px,${u(2)}) rgba(var(--soft),.85),0 0 ${u(24)} rgba(var(--accent),.2);
  opacity:0;filter:blur(${u(9)});transform:translateY(${u(10)});visibility:hidden;transition:opacity .4s .3s,filter .4s .3s,transform .4s .3s,visibility 0s .3s}
.action[hidden]{display:none}
.action:hover{background:linear-gradient(rgba(var(--accent),.5),rgba(var(--accent),.28) 50%,rgba(var(--accent),.5)),#0a0c18}
.action svg{width:${u(22)};height:${u(22)}}
.root[data-state=complete] .num{opacity:0;filter:blur(${u(12)});transform:scale(.94)}
.root[data-state=complete] .label{opacity:0;filter:blur(${u(6)})}
.root[data-state=complete] .ctrl,.root[data-control=off] .ctrl{opacity:0;filter:blur(${u(6)});visibility:hidden}
.root[data-control=off] .ctrl{display:none}
.root[data-state=complete] .ok{opacity:1;filter:none;transform:none}
.root[data-state=complete] .ok path{stroke-dashoffset:0}
.root[data-state=complete] .action{opacity:1;filter:none;transform:none;visibility:visible}
.root[data-state=error] .label{color:#ff8a82}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media (prefers-reduced-motion:reduce){*{transition-duration:.01s!important;transition-delay:0s!important}}
`;

const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;

export class SubidaProgreso extends Base {
  static observedAttributes = ['value', 'state', 'heading', 'items', 'unit', 'speed', 'eta', 'detail', 'action-label', 'done-note', 'color', 'lang', 'no-control', 'font'];

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${CSS}</style><div class="root" data-state="preparing">
      <div class="card" part="card"><canvas aria-hidden="true"></canvas><div class="edge"></div></div>
      <header>
        <div class="tile" part="icon"><slot name="icon">${ICON.cloud}</slot></div>
        <div class="titles"><strong part="heading"></strong><span class="sub"></span></div>
        <button class="ctrl" part="control" type="button"></button>
      </header>
      <div class="center" role="progressbar" aria-valuemin="0" aria-valuemax="100">
        <div class="num" part="number" aria-hidden="true"><span>0</span><i>%</i></div>
        <div class="label" aria-hidden="true"></div>
        <div class="ok" aria-hidden="true">${ICON.check}</div>
      </div>
      <footer><div class="meta"></div><button class="action" part="action" type="button" hidden>${ICON.arrow}<span></span></button></footer>
      <div class="sr" role="status"></div>
    </div>`;
    const $ = (s) => root.querySelector(s);
    this._el = {
      root: $('.root'), canvas: $('canvas'), edge: $('.edge'), heading: $('.titles strong'), sub: $('.sub'), ctrl: $('.ctrl'),
      bar: $('.center'), num: $('.num span'), label: $('.label'), meta: $('.meta'), action: $('.action'), actionText: $('.action span'), sr: $('.sr'),
    };
    this._ctx = this._el.canvas.getContext('2d');
    this._cache = new Map();
    this._reset();

    this._el.ctrl.addEventListener('click', () => {
      const s = this._state;
      if (s === 'error') this._ask('retry', 'uploading');
      else if (s === 'paused') this._ask('resume', 'uploading');
      else this._ask('pause', 'paused');
    });
    this._el.action.addEventListener('click', () => this._emit('action'));
  }

  _reset() {
    this._shown = 0;       // porcentaje dibujado
    this._now = 0;         // velocidad reciente (%/s)
    this._avg = 0;         // velocidad media (%/s)
    this._power = 0;       // fuerza del cometa, 0–1
    this._full = 0;        // mezcla hacia el anillo completo
    this._flow = 0;        // reloj propio: se frena cuando la subida se atasca
    this._sparks = [];
    this._bytes = null;
    this._doneAt = 0;
  }

  /* ── API pública ── */

  /** preparing | uploading | paused | error | complete */
  get state() { return this._state; }
  set state(s) { this.setAttribute('state', s); }
  get value() { return clamp(parseFloat(this.getAttribute('value')) || 0, 0, 100); }
  set value(v) { this.setAttribute('value', v); }

  /** Cambia varios datos a la vez: update({ value, speed, eta, detail, state… }). null borra. */
  update(data) {
    for (const [k, v] of Object.entries(data)) {
      const name = k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
      if (v == null) this.removeAttribute(name); else this.setAttribute(name, v);
    }
  }
  /** Para subidas reales: calcula porcentaje, MB/s y tiempo restante a partir de los bytes. */
  progress(loaded, total) {
    if (!(total > 0)) return;
    const t = performance.now();
    const b = this._bytes ??= { t, loaded, rate: 0 };
    const dt = (t - b.t) / 1000;
    if (dt >= 0.25) {
      const r = Math.max(0, loaded - b.loaded) / dt;
      b.rate = b.rate ? lerp(b.rate, r, 0.35) : r;
      b.t = t;
      b.loaded = loaded;
    }
    this.update({
      value: (loaded / total) * 100,
      speed: b.rate ? (b.rate / 1e6).toFixed(1) : null,
      eta: b.rate ? Math.ceil((total - loaded) / b.rate) : null,
    });
  }
  /** Vuelve a 0 para empezar otra subida. */
  reset() {
    this._reset();
    this.update({ state: null, value: 0, speed: null, eta: null, detail: null });
    this._render();
  }

  /* ── Ciclo de vida ── */

  connectedCallback() {
    if (this.getAttribute('font') !== 'none' && !document.querySelector('link[data-subida-progreso]')) {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.dataset.subidaProgreso = '';
      l.href = 'https://fonts.googleapis.com/css2?family=Geist:wght@400;500&display=swap';
      document.head.append(l);
    }
    // Si ya nace en pausa, con error o completa, se dibuja directo en su valor
    const initial = this.getAttribute('state');
    if (!this._ro && ['paused', 'error', 'complete'].includes(initial)) {
      this._shown = initial === 'complete' ? 100 : this.value;
      if (initial === 'complete') { this._full = 1; this._doneAt = 1; }
    }
    this._ro = new ResizeObserver(() => this._wake());
    this._ro.observe(this);
    this._visible = true;
    this._io = new IntersectionObserver(([e]) => { this._visible = e.isIntersecting; if (this._visible) this._wake(); });
    this._io.observe(this);
    this._render();
  }
  disconnectedCallback() {
    this._ro?.disconnect();
    this._io?.disconnect();
    cancelAnimationFrame(this._raf);
    this._raf = 0;
  }
  attributeChangedCallback() { if (this._ro) this._render(); }

  _emit(name) { return this.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true, cancelable: true, detail: { value: this.value, state: this._state } })); }
  _ask(name, next) { if (this._emit(name)) this.state = next; } // preventDefault() evita el cambio automático

  /* ── Textos ── */

  _set(key, node, html) { if (this._cache.get(key) !== html) { this._cache.set(key, html); node.innerHTML = html; } }

  _render() {
    const el = this._el;
    const lang = (this.getAttribute('lang') || document.documentElement.lang || 'es').slice(0, 2);
    const T = this._t = TEXT[lang] || TEXT.en;
    const asked = this.getAttribute('state');
    const known = ['preparing', 'uploading', 'paused', 'error', 'complete'].includes(asked);
    let state = known ? asked : this.value > 0 ? 'uploading' : 'preparing';
    this._finishing = state === 'complete' || (state === 'uploading' && this.value >= 100);
    if (this._finishing) state = this._doneAt && performance.now() >= this._doneAt ? 'complete' : 'uploading';
    else this._doneAt = 0;
    const changed = this._state && state !== this._state;
    this._state = state;
    el.root.dataset.state = state;
    el.root.dataset.control = this.hasAttribute('no-control') ? 'off' : 'on';

    this._color = hex(this.getAttribute('color')) || [64, 108, 255];
    el.root.style.setProperty('--accent', this._color.join(','));
    el.root.style.setProperty('--soft', mix(this._color, WHITE, 0.42).map(Math.round).join(','));

    this._nf = new Intl.NumberFormat(T.locale, { useGrouping: 'always' });
    this._items = parseInt(this.getAttribute('items'), 10) || 0;
    this._set('heading', el.heading, esc(this.getAttribute('heading') || T.heading));
    this._set('ctrl', el.ctrl, state === 'paused' ? ICON.play : state === 'error' ? ICON.retry : ICON.pause);
    el.ctrl.setAttribute('aria-label', state === 'paused' ? T.resume : state === 'error' ? T.retry : T.pause);
    const label = { preparing: T.lPreparing, uploading: T.lUploading, paused: T.lPaused, error: T.lError, complete: T.complete }[state];
    const shownLabel = state === 'uploading' && !this._finishing && this.getAttribute('detail') || label;
    this._set('label', el.label, esc(shownLabel));

    const eta = parseFloat(this.getAttribute('eta'));
    const speed = this.getAttribute('speed');
    const moving = state === 'uploading' && !this._finishing;
    if (state === 'complete') this._set('meta', el.meta, `<span>${esc(this.getAttribute('done-note') || T.doneNote)}</span>`);
    else {
      this._set('meta', el.meta, `<span><b>${moving && speed ? esc(speed) : '0.0'}</b> MB/s</span>`
        + `<span>${T.left.replace('{e}', this._finishing ? '0 s' : moving && Number.isFinite(eta) ? this._time(eta) : '—')}</span>`);
    }
    const action = this.getAttribute('action-label');
    el.action.hidden = !action;
    this._set('action', el.actionText, esc(action || ''));

    el.bar.setAttribute('aria-label', el.heading.textContent);
    el.bar.setAttribute('aria-valuenow', Math.round(this.value));
    el.bar.setAttribute('aria-valuetext', `${Math.round(this.value)}%, ${label}`);
    this._numbers();
    if (changed) {
      el.sr.textContent = label;
      if (state === 'complete') this._emit('complete');
    }
    this._wake();
  }

  _time(s) {
    if (s < 60) return `${Math.ceil(s)} s`;
    if (s < 3600) return `${Math.round(s / 60)} min`;
    return `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`;
  }

  _numbers() {
    const T = this._t, s = this._state, n = Math.round(this._shown);
    this._set('num', this._el.num, String(n));
    const [full, plain] = { complete: [T.done, T.plainDone], paused: [T.paused, T.plainPaused], error: [T.failed, T.plainFailed] }[s] || [T.active, T.plain];
    this._set('sub', this._el.sub, !this._items ? plain : full
      .replace('{n}', this._nf.format(Math.round((this._items * this._shown) / 100)))
      .replace('{t}', this._nf.format(this._items))
      .replace('{u}', esc(this.getAttribute('unit') || T.unit)));
  }

  /* ── Animación ── */

  _wake() {
    if (this._raf || !this.isConnected) return;
    this._last = performance.now();
    this._raf = requestAnimationFrame((t) => this._frame(t));
  }

  _frame(now) {
    this._raf = 0;
    const dt = clamp((now - this._last) / 1000, 0.001, 0.05);
    this._last = now;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const s = this._state;
    const target = this._finishing || s === 'complete' ? 100 : this.value;
    const before = this._shown;

    if (target < before - 0.01 || calm) this._shown = target;
    else if (s !== 'paused' && s !== 'error') {
      this._shown += (target - before) * (1 - Math.exp(-dt * 5));
      if (target - this._shown < 0.03) this._shown = target;
    }

    // Fuerza del cometa: velocidad de ahora frente a la media, así también luce en subidas lentas
    const v = Math.max(0, this._shown - before) / dt;
    this._now = lerp(this._now, v, 1 - Math.exp(-dt * 4));
    this._avg = lerp(this._avg, v, 1 - Math.exp(-dt * (v > this._avg ? 1.6 : 0.16)));
    const ratio = this._avg > 0.001 ? clamp(this._now / this._avg, 0, 1) : 0;
    const want = s === 'uploading' && !(this._finishing && this._shown >= 100) ? 0.42 + 0.58 * ratio : 0;
    this._power = calm ? want : lerp(this._power, want, 1 - Math.exp(-dt * (this._finishing ? 4.5 : 5)));
    if (this._power < 0.004 && !want) this._power = 0;
    this._full = lerp(this._full, s === 'complete' ? 1 : 0, 1 - Math.exp(-dt * 6));
    if (Math.abs(this._full - (s === 'complete' ? 1 : 0)) < 0.004) this._full = s === 'complete' ? 1 : 0;
    this._flow += dt * (0.12 + 0.88 * ratio);
    if (!calm) this._stepSparks(dt * (0.18 + 0.82 * ratio), ratio);

    if (this._finishing && this._shown >= 100 && s !== 'complete') {
      if (!this._doneAt) this._doneAt = now + (calm ? 0 : 320);
      else if (now >= this._doneAt) this._render();
    }

    this._numbers();
    this._paint();
    const still = !this._power && !this._sparks.length && this._shown === target && (this._full === 0 || this._full === 1) && (!this._finishing || s === 'complete');
    if (this._visible && !still && !(calm && this._shown === target && (!this._finishing || s === 'complete'))) this._raf = requestAnimationFrame((t) => this._frame(t));
  }

  _stepSparks(dt, ratio) {
    this._due = (this._due || 0) + dt * 15 * this._power * (ratio > 0.05 ? 1 : 0);
    const a = (this._shown / 100) * TAU;
    while (this._due >= 1) {
      this._due -= 1;
      if (a < 0.05) continue;
      const back = Math.random() * 0.3;
      this._sparks.push({
        a: Math.max(0, a - back), r: R + (Math.random() - 0.5) * 16,
        va: -(0.02 + Math.random() * 0.1), vr: (Math.random() - 0.5) * 30, // grados de libertad: se quedan atrás y se abren
        life: 0, max: 0.9 + Math.random() * 1.1, size: 1.3 + Math.random() * 1.3,
      });
    }
    for (const p of this._sparks) { p.life += dt; p.a += p.va * dt; p.r += p.vr * dt; p.vr *= Math.exp(-dt * 1.2); }
    this._sparks = this._sparks.filter((p) => p.life < p.max);
  }

  _paint() {
    const { canvas, root, edge } = this._el;
    const css = root.clientWidth;
    if (!css) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(css * dpr), h = Math.round((css * H * dpr) / W);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const ctx = this._ctx, k = w / W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);

    const s = this._state;
    const base = s === 'error' ? RED : s === 'paused' ? mix(this._color, [120, 122, 132], 0.55) : this._color;
    const deep = mix(base, BLACK, 0.26), pale = mix(base, WHITE, 0.82);
    const P = this._power, f = this._shown / 100, a = f * TAU;
    const at = (ang, r) => [CX + Math.sin(ang) * r, CY - Math.cos(ang) * r];
    const [hx, hy] = at(a, R);

    // Guías
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(255,255,255,.045)';
    ctx.beginPath(); ctx.arc(CX, CY, 193, 0, TAU); ctx.stroke();
    ctx.lineWidth = STROKE;
    ctx.strokeStyle = 'rgba(255,255,255,.095)';
    ctx.beginPath(); ctx.arc(CX, CY, R, 0, TAU); ctx.stroke();

    // Cometa: elipse de luz recostada sobre la tangente, un poco detrás de la punta
    const tail = a - 0.24;
    const [ex, ey] = at(tail, R + 9);
    const cos = Math.cos(tail), sin = Math.sin(tail);
    const L = 185 * (0.62 + 0.38 * P), B = 50 * (0.7 + 0.3 * P);
    if (P > 0) {
      ctx.globalCompositeOperation = 'lighter';
      const wash = ctx.createRadialGradient(hx, hy, 0, hx, hy, 330);
      wash.addColorStop(0, rgba(base, 0.085 * P));
      wash.addColorStop(1, rgba(base, 0));
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.transform(cos, sin, -sin, cos, ex, ey);
      ctx.scale(L, B);
      const g = ctx.createRadialGradient(0.22, 0, 0, 0, 0, 1);
      for (const [o, al] of [[0, 0.72], [0.25, 0.52], [0.5, 0.29], [0.75, 0.1], [1, 0]]) g.addColorStop(o, rgba(mix(base, [20, 50, 255], 0.25), al * P));
      ctx.fillStyle = g;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }

    // Arco
    if (f > 0) {
      ctx.globalCompositeOperation = 'source-over';
      const g = ctx.createConicGradient(-Math.PI / 2, CX, CY);
      const start = mix(deep, base, this._full);
      const heat = P * 0.95;
      g.addColorStop(0, rgba(start));
      if (f < 1) {
        g.addColorStop(f * 0.55, rgba(mix(start, base, 0.8)));
        g.addColorStop(Math.max(f * 0.55, f - 0.17), rgba(base));
        g.addColorStop(Math.max(f * 0.55, f - 0.07), rgba(mix(base, pale, heat * 0.72)));
        g.addColorStop(f, rgba(mix(base, WHITE, heat)));
        g.addColorStop(Math.min(1, f + 0.012), rgba(mix(base, WHITE, heat)));
        g.addColorStop(Math.min(1, f + 0.013), rgba(start));
      } else {
        g.addColorStop(0.5, rgba(base));
        g.addColorStop(0.84, rgba(base));
        g.addColorStop(0.94, rgba(mix(base, pale, heat * 0.72)));
        g.addColorStop(1, rgba(mix(base, WHITE, heat)));
      }
      ctx.strokeStyle = g;
      ctx.shadowColor = rgba(base, 0.6);
      ctx.shadowBlur = 15 * k;
      ctx.lineWidth = STROKE + this._full * 1.2;
      ctx.beginPath(); ctx.arc(CX, CY, R, -Math.PI / 2, -Math.PI / 2 + a); ctx.stroke();
      ctx.shadowBlur = 0;
      // punta redonda y marca blanca del inicio
      if (f < 1) {
        ctx.fillStyle = rgba(mix(base, WHITE, heat));
        ctx.beginPath(); ctx.arc(hx, hy, STROKE / 2, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = rgba(mix(base, WHITE, 0.72), (1 - this._full) * clamp((1 - f) * 20, 0, 1));
      ctx.beginPath(); ctx.arc(CX, CY - R, STROKE / 2, Math.PI / 2, -Math.PI / 2); ctx.fill();
    }

    ctx.globalCompositeOperation = 'lighter';
    if (P > 0) {
      // Trama de puntos alineada a una rejilla fija; parpadea con el flujo
      const x0 = Math.floor((ex - 130) / GRID), x1 = Math.ceil((ex + 130) / GRID);
      const y0 = Math.floor((ey - 130) / GRID), y1 = Math.ceil((ey + 130) / GRID);
      const soft = mix(base, WHITE, 0.55);
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        const x = i * GRID, y = j * GRID, dx = x - ex, dy = y - ey;
        const lx = (dx * cos + dy * sin) / (L * 0.62), ly = (-dx * sin + dy * cos) / (B * 0.92);
        const e = 1 - lx * lx - ly * ly;
        if (e <= 0) continue;
        const wave = 0.87 + 0.13 * Math.sin(lx * 8 + this._flow * 7 + Math.sin(i * 12.9 + j * 78.2) * 2);
        const q = Math.pow(e, 1.25) * (0.62 + 0.38 * clamp(lx + 0.4, 0, 1)) * wave * P;
        if (q < 0.03) continue;
        ctx.fillStyle = rgba(mix(soft, WHITE, q * 0.7), q * 0.95);
        ctx.beginPath(); ctx.arc(x, y, 0.75 + 1.35 * q, 0, TAU); ctx.fill();
      }
      // Punta encendida
      for (const [r, al] of [[46, 0.34], [21, 0.75], [9.5, 1]]) {
        const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, r);
        g.addColorStop(0, rgba(mix(base, WHITE, r < 30 ? 0.92 : 0.35), al * P));
        g.addColorStop(1, rgba(base, 0));
        ctx.fillStyle = g;
        ctx.fillRect(hx - r, hy - r, r * 2, r * 2);
      }
    }

    // Chispas
    for (const p of this._sparks) {
      const [x, y] = at(p.a, p.r);
      const al = Math.min(1, p.life * 8) * (1 - p.life / p.max) * (s === 'complete' ? 1 - this._full : 1);
      ctx.fillStyle = rgba(base, al * 0.32);
      ctx.beginPath(); ctx.arc(x, y, p.size * 2.6, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(mix(base, WHITE, 0.75), al);
      ctx.beginPath(); ctx.arc(x, y, p.size, 0, TAU); ctx.fill();
    }

    edge.style.setProperty('--hx', `${(hx / W) * 100}%`);
    edge.style.setProperty('--hy', `${(hy / H) * 100}%`);
    edge.style.setProperty('--ha', (0.55 * P).toFixed(2));
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('subida-progreso')) customElements.define('subida-progreso', SubidaProgreso);
