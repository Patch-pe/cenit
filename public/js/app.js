// Arranque, entrada con Google, navegación y eventos.
import { E, h, i, dinero, $, $$, pintar, conectar, iniciarSesion, olvidar, pedir, enviar, hayPendientes, avisar, dialogo, lista, uno, poner, refrescar, ajustes, confirmar, WEB } from './nucleo.js';
import { hoy, corta } from './fechas.js';
import { pendientes } from './calculos.js';
import * as F from './fichas.js';
import { captura, mirar, guardar, dictar } from './captura.js';
import { marcarReloj } from './reloj.js';
import * as dia from './vistas/dia.js';
import * as avance from './vistas/avance.js';
import * as din from './vistas/dinero.js';
import * as guarda from './vistas/guardar.js';
import '../componentes/reloj-solar.js';
import '../componentes/subida-progreso.js';
import '../componentes/figura-luz.js';
import '../componentes/calendario-espiral.js';
import '../componentes/hoja-dia.js';
import '../componentes/contador-agua.js';
import '../componentes/carpeta-archivos.js';
import '../componentes/numero-puntos.js';
import '../componentes/regla-luz.js';

const VISTAS = { ...dia.vistas, ...avance.vistas, ...din.vistas, ...guarda.vistas };
const NAV = [['Día', [['hoy', 'Hoy', 'sol'], ['tareas', 'Tareas', 'tareas'], ['calendario', 'Calendario', 'calendario']]], ['Avance', [['metas', 'Metas', 'metas'], ['habitos', 'Hábitos', 'habitos'], ['anio', `Mi ${dia.ANIO()}`, 'anio']]], ['Dinero', [['finanzas', 'Finanzas', 'dinero'], ['trabajos', 'Trabajos', 'trabajos']]], ['Guardado', [['notas', 'Notas', 'notas'], ['archivos', 'Archivos', 'archivos']]]];
const TITULO = { ...Object.fromEntries(NAV.flatMap(([, l]) => l.map(([k, t]) => [k, t]))), ajustes: 'Ajustes' };
const ruta = () => { const [, v, s] = location.hash.split('/'); let sub = s; try { sub = s && decodeURIComponent(s); } catch { /* se usa tal cual */ } return [VISTAS[v] ? v : 'hoy', sub || undefined]; };

/* ---------- Pantalla ---------- */
let anterior = '';
function render() {
  if (!E.usuario) return;
  const [v, sub] = ruta(), H = hoy(), n = { tareas: lista('tareas').filter(t => !t.hecha && t.fecha && t.fecha <= H).length, finanzas: pendientes(E.datos, H.slice(0, 7), 'gasto').filter(f => f.fecha <= H).length };
  const nota = { tareas: 'para hoy', finanzas: 'pagos por vencer' };
  const enlace = ([k, t, ic]) => h`<a href="#/${k}" ${k === v ? h`aria-current="page"` : ''}>${i(ic)}<span>${t}</span>${n[k] ? h`<b class="cuenta" aria-label="${n[k]} ${nota[k]}">${n[k]}</b>` : ''}</a>`;
  document.title = `${TITULO[v]} · Cenit`;
  pintar($('#app'), h`<div class="marco" data-k="marco"><nav class="lado" aria-label="Principal"><a class="marca-app" href="#/hoy"><img src="icono.svg" width="30" height="30" alt="">Cenit</a>
    <button class="buscador" data-a="paleta">${i('buscar', 18)}<span>Buscar o anotar</span><kbd>Ctrl K</kbd></button>
    ${NAV.map(([g, l]) => h`<div class="grupo-nav"><h2>${g}</h2>${l.map(enlace)}</div>`)}<span class="aire"></span>${enlace(['ajustes', 'Ajustes', 'ajustes'])}<span id="guardado" role="status" data-fijo data-e="listo">Guardado</span></nav>
    <main id="contenido" class="v-${v}"><div class="vista" data-k="${v}">${VISTAS[v](sub)}</div></main>
    <nav class="abajo" aria-label="Principal">${[['hoy', 'Hoy', 'sol'], ['tareas', 'Tareas', 'tareas']].map(enlace)}<button class="nuevo" data-a="paleta" aria-label="Anotar o buscar">${i('mas', 24)}</button>${enlace(['finanzas', 'Finanzas', 'dinero'])}<button data-a="menu">${i('ajustes')}<span>Menú</span></button></nav></div>`);
  const r = v + '/' + (sub || ''); if (r !== anterior) { scrollTo(0, 0); anterior = r; }
  if (v === 'hoy') ponerMarcas();
}
const ponerMarcas = () => marcarReloj($('.reloj') || document, F.agenda(hoy(), hoy()).get(hoy()) || []);
let pendiente = 0;
const pedirRender = () => { if (!pendiente) pendiente = requestAnimationFrame(() => { pendiente = 0; render(); }); };

/* ---------- Entrada ---------- */
let gsi = null;
function entrada(error = '') {
  document.title = 'Entrar · Cenit';
  $('#app').innerHTML = String(h`<main class="puerta"><section><p class="marca-app"><img src="icono.svg" width="34" height="34" alt="">Cenit</p><h1>Tu ${dia.ANIO()}, en un solo lugar</h1><p class="lectura">Tareas, metas, gastos, trabajos y notas. Escríbelo una vez y olvídate de recordarlo.</p>
    <div class="acceso"><div id="google"></div>${E.clientId || WEB ? '' : h`<p class="tenue">${E.local ? 'El acceso con Google se activa al conectar tu ID de cliente.' : 'El acceso con Google aún no está configurado en este servidor.'}</p>`}${E.local || WEB ? h`<button class="btn ${E.clientId ? '' : 'pri'}" data-a="entrarLocal">${WEB ? 'Empezar' : 'Entrar en esta computadora'}</button>` : ''}<p class="error" role="alert">${error}</p></div>
    <small class="tenue">${WEB ? 'Tus datos se guardan solo en este navegador: nadie más los ve y no pasan a tus otros equipos. Puedes descargar una copia cuando quieras.' : h`De Google solo guardamos tu nombre y un identificador. Puedes descargar o borrar tus datos cuando quieras. Al entrar aceptas nuestra <a href="privacidad">política de privacidad</a>.`}</small></section><div class="reloj"><reloj-solar font="none"></reloj-solar></div></main>`);
  if (E.clientId) botonGoogle();
}
async function botonGoogle() {
  try {
    await (gsi ??= new Promise((ok, mal) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok; s.onerror = () => { gsi = null; mal(); }; document.head.append(s); }));
    google.accounts.id.initialize({ client_id: E.clientId, callback: r => entrar({ credencial: r.credential }) });
    if ($('#google')) google.accounts.id.renderButton($('#google'), { type: 'standard', theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', width: 300, locale: 'es' });
  } catch { const e = $('.acceso .error'); if (e) e.textContent = 'No se pudo cargar el acceso con Google. Revisa tu conexión.'; }
}
async function entrar(p) { try { iniciarSesion(await pedir('api/entrar', p)); $('#app').innerHTML = ''; anterior = ''; render(); bienvenida(); } catch (e) { const n = $('.acceso .error'); if (n) n.textContent = e.message; } }
function bienvenida() {
  if (E.datos.ajustes?.general?.listo) return;
  const d = dialogo(h`<form class="form"><header><h2>Preparemos tu ${dia.ANIO()}</h2></header><div class="campos"><div class="campo medio"><label class="etq" for="b-n">Cómo te llamamos</label><input id="b-n" value="${ajustes().nombre}" maxlength="40" autocomplete="given-name"></div><div class="campo medio"><label class="etq" for="b-m">Tu moneda</label><select id="b-m">${Object.entries({ PEN: 'Sol peruano', USD: 'Dólar', EUR: 'Euro', MXN: 'Peso mexicano', COP: 'Peso colombiano', CLP: 'Peso chileno', ARS: 'Peso argentino', BOB: 'Boliviano' }).map(([k, t]) => h`<option value="${k}" ${k === ajustes().moneda ? h`selected` : ''}>${t}</option>`)}</select></div></div>
    <p class="tenue">Puedes empezar en blanco o mirar primero cómo se ve con datos inventados. Se quitan con un botón en Ajustes.</p><footer><button class="btn" value="ejemplo">Ver con ejemplo</button><span class="aire"></span><button class="btn pri" value="blanco">Empezar en blanco</button></footer></form>`, { clase: 'hoja' });
  $('form', d).onsubmit = e => { e.preventDefault(); const ej = e.submitter?.value === 'ejemplo'; poner('ajustes', 'general', { nombre: $('#b-n').value.trim(), moneda: $('#b-m').value, listo: true }); d.close(); if (ej) guarda.acciones.ponerEjemplo(); };
}

/* ---------- Buscar y anotar ---------- */
const plano = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function resultados(q) {
  q = plano(q).trim(); const r = [], va = (t, ic, a, id, sub) => r.length < 9 && r.push({ t, ic, a, id, sub });
  if (q.length < 2) return [];
  for (const [k, t] of Object.entries(TITULO)) if (plano(t).includes(q)) va(t, NAV.flatMap(x => x[1]).find(x => x[0] === k)?.[2] || 'ajustes', 'ir', k, 'Ir a');
  for (const t of lista('tareas')) if (plano(t.titulo + ' ' + t.nota).includes(q)) va(t.titulo, 'tareas', 'tarea', t.id, t.hecha ? 'Tarea hecha' : 'Tarea');
  for (const n of lista('notas')) if (plano(n.titulo + ' ' + n.texto).includes(q)) va(n.titulo || 'Sin título', 'notas', 'ir', 'notas/' + n.id, 'Nota');
  for (const m of lista('metas')) if (plano(m.titulo).includes(q)) va(m.titulo, 'metas', 'ir', 'metas/' + m.id, 'Meta');
  for (const t of lista('trabajos')) if (plano(t.nombre + ' ' + t.cliente).includes(q)) va(t.nombre, 'trabajos', 'trabajo', t.id, t.cliente || 'Trabajo');
  for (const e of lista('eventos')) if (plano(e.titulo).includes(q)) va(e.titulo, 'calendario', 'evento', e.id, 'Evento');
  for (const a of lista('archivos')) if (plano(a.nombre).includes(q)) va(a.nombre, 'archivos', 'ir', 'archivos/' + encodeURIComponent(a.carpeta || 'sueltos'), 'Archivo');
  for (const m of lista('movs').sort((a, b) => b.fecha.localeCompare(a.fecha))) if (plano(m.titulo).includes(q)) va(m.titulo, 'dinero', 'mov', m.id, `${m.tipo === 'gasto' ? '−' : ''}${dinero(m.monto)}, ${corta(m.fecha)}`);
  return r;
}
function paleta() {
  if ($('.paleta')) return;
  const d = dialogo(h`${captura('paleta')}<ul class="hallados"></ul>`, { clase: 'paleta' }), t = $('textarea', d);
  t.placeholder = 'Busca algo o anota: gasto 25 almuerzo…'; t.rows = 1; t.focus();
  t.addEventListener('input', () => { $('.hallados', d).innerHTML = String(h`${resultados(t.value).map(x => h`<li><button data-a="${x.a}" data-id="${x.id}" data-cerrar>${i(x.ic, 18)}<span>${x.t}</span><small>${x.sub}</small></button></li>`)}`); });
}

/* ---------- Enfoque ---------- */
let foco = null; try { foco = JSON.parse(localStorage.getItem('cenit-foco')); } catch { /* ninguno */ }
const guardaFoco = () => foco ? localStorage.setItem('cenit-foco', JSON.stringify(foco)) : localStorage.removeItem('cenit-foco');
function pintarFoco() {
  const n = $('#enfoque'), t = foco && E.usuario && uno('tareas', foco.id); n.hidden = !t; if (!t) return;
  const s = Math.max(0, Math.round(foco.pausa ? foco.resta : (foco.fin - Date.now()) / 1000));
  pintar(n, h`<span class="aro" style="--p:${1 - s / foco.total}"></span><div><b>${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}</b><span>${t.titulo}</span></div><button class="redondo" data-a="pausaFoco" aria-label="${foco.pausa ? 'Seguir' : 'Pausar'}">${i(foco.pausa ? 'play' : 'pausa', 18)}</button><button class="redondo" data-a="finFoco" aria-label="Terminar y anotar el tiempo">${i('cerrar', 18)}</button>`);
  if (!s && !foco.pausa) terminarFoco(true);
}
function terminarFoco(completo) {
  const f = foco; foco = null; guardaFoco(); pintarFoco(); const t = uno('tareas', f.id), min = Math.round((f.total - (completo ? 0 : f.pausa ? f.resta : (f.fin - Date.now()) / 1000)) / 60);
  if (t && min > 0) poner('tareas', t.id, { min: (t.min || 0) + min });
  if (completo) { notificar('Terminó tu enfoque', `${min} minutos en ${t?.titulo || 'tu tarea'}. Descansa un poco.`); try { const c = new AudioContext(); [523, 659, 784].forEach((hz, k) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.setValueAtTime(.0001, c.currentTime + k * .18); g.gain.exponentialRampToValueAtTime(.12, c.currentTime + k * .18 + .02); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + k * .18 + .9); o.connect(g).connect(c.destination); o.start(c.currentTime + k * .18); o.stop(c.currentTime + k * .18 + 1); }); } catch { /* sin sonido */ } }
  else if (min > 0) avisar(`${min} min anotados`);
}
function notificar(t, b) { avisar(`${t}. ${b}`); if (document.hidden && window.Notification?.permission === 'granted') { try { new Notification(t, { body: b, icon: 'icono.svg' }); } catch { /* el móvil no lo permite así */ } } }
let diaVisto = hoy(), minutoVisto = '';
setInterval(() => {
  if (!E.usuario) return; if (foco) pintarFoco();
  const d = new Date(), m = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (m !== minutoVisto) { if (minutoVisto) for (const x of F.agenda(hoy(), hoy()).get(hoy()) || []) if (x.hora === m && !x.hecho) notificar(x.t, `${x.tipo} de las ${m}`); minutoVisto = m; }
  if (hoy() !== diaVisto) { diaVisto = hoy(); if (E.ui.cal) E.ui.cal.dia = diaVisto; if (E.ui.din) E.ui.din.mes = diaVisto.slice(0, 7); render(); }
}, 1000);

/* ---------- Acciones ---------- */
const A = {
  ...dia.acciones, ...avance.acciones, ...din.acciones, ...guarda.acciones, paleta,
  ui: e => { const [v, k] = e.dataset.v.split('.'); E.ui[v][k] = e.dataset.x; refrescar(); }, ir: e => { location.hash = '#/' + e.dataset.id; },
  tarea: e => F.fichaTarea(e.dataset.id), tareaDia: e => F.fichaTarea(null, { fecha: e.dataset.d }), tareaMeta: e => F.fichaTarea(null, { meta: e.dataset.id }), evento: e => F.fichaEvento(e.dataset.id, { fecha: E.ui.cal?.dia && ruta()[0] === 'calendario' ? E.ui.cal.dia : hoy() }),
  mov: e => F.fichaMov(e.dataset.id), cuenta: e => F.fichaCuenta(e.dataset.id), fijo: e => F.fichaFijo(e.dataset.id), pagarFijo: e => F.pagarFijo(e.dataset.id), presupuesto: e => F.fichaPresupuesto(e.dataset.id), categoria: () => F.fichaCategoria(), deuda: e => F.fichaDeuda(e.dataset.id), abonar: e => F.abonar(e.dataset.id),
  meta: e => F.fichaMeta(e.dataset.id), metaArea: e => F.fichaMeta(null, { area: e.dataset.area, tipo: e.dataset.area === 'dinero' ? 'ahorro' : 'pasos' }), avanzarMeta: e => F.avanzarMeta(e.dataset.id), metaAhorro: () => F.fichaMeta(null, { titulo: `Ahorrar el ${E.ui.din.ahorro} % de lo que gano`, area: 'dinero', tipo: 'ahorro' }),
  trabajo: e => F.fichaTrabajo(e.dataset.id), cobrar: e => F.cobrarTrabajo(e.dataset.id), habito: e => F.fichaHabito(e.dataset.id),
  menu: () => dialogo(h`<nav class="menu-movil" aria-label="Todo">${NAV.flatMap(([, l]) => l).concat([['ajustes', 'Ajustes', 'ajustes']]).map(([k, t, ic]) => h`<a href="#/${k}" data-cerrar>${i(ic, 24)}${t}</a>`)}</nav>`, { clase: 'hoja' }),
  enfocar: e => { foco = { id: e.dataset.id, total: 1500, fin: Date.now() + 15e5 }; guardaFoco(); pintarFoco(); }, finFoco: () => terminarFoco(false),
  pausaFoco: () => { foco = foco.pausa ? { ...foco, pausa: false, fin: Date.now() + foco.resta * 1000 } : { ...foco, pausa: true, resta: (foco.fin - Date.now()) / 1000 }; guardaFoco(); pintarFoco(); },
  permitirAvisos: async () => { const r = await Notification.requestPermission(); avisar(r === 'granted' ? 'Avisos activados' : 'El navegador bloqueó los avisos'); refrescar(); },
  entrarLocal: () => entrar({ local: true }),
  salir: async () => { await enviar(); const ir = async () => { try { await pedir('api/salir', {}); } catch { /* sin conexión: igual se cierra aquí */ } window.google?.accounts?.id.disableAutoSelect(); olvidar(); entrada(); }; hayPendientes() ? confirmar('Hay cambios sin guardar', 'No hay conexión. Si sales ahora, se pierden.', 'Salir igual', ir) : ir(); },
};
document.addEventListener('click', e => {
  const n = e.target.closest?.('[data-a]'); if (n && A[n.dataset.a]) { $('#tip').hidden = true; A[n.dataset.a](n); return; }
  if (e.target.closest?.('[data-voz]')) return dictar(e.target.closest('form'));
  const c = e.target.closest?.('carpeta-archivos'); if (c) { const v = '#/archivos/' + encodeURIComponent(c.dataset.carpeta); location.hash = location.hash === v ? '#/archivos' : v; }
});
document.addEventListener('submit', e => { const f = e.target.closest('[data-captura]'); if (!f) return; e.preventDefault(); if (guardar(f)) f.closest('dialog')?.close(); });
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && E.usuario) { e.preventDefault(); paleta(); }
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.closest?.('[data-captura] textarea')) { e.preventDefault(); e.target.form.requestSubmit(); }
});
let escribe = {}; const luego = (k, fn, ms = 500) => { clearTimeout(escribe[k]?.t); escribe[k] = { fn, t: setTimeout(() => { delete escribe[k]; fn(); }, ms) }; };
const vaciar = () => { for (const k in escribe) { clearTimeout(escribe[k].t); escribe[k].fn(); } escribe = {}; };
document.addEventListener('input', e => {
  const n = e.target, d = n.dataset || {};
  if (n.closest?.('[data-captura]')) return mirar(n.closest('form'));
  if (d.ui) { const [v, k] = d.ui.split('.'); E.ui[v][k] = n.value; pedirRender(); }
  if (d.nota) luego('n' + d.nota + d.id, () => uno('notas', d.id) && poner('notas', d.id, { [d.nota]: n.value, editada: Date.now() }));
  if (d.plan) luego(d.plan, () => poner('plan', d.plan, { t: n.value.trim() ? n.value : '' }), 700);
  if (d.revision) luego('r' + d.revision, () => poner('revisiones', 's' + d.sem.replaceAll('-', ''), { [d.revision]: n.value }), 700);
  if (n.nodeName === 'REGLA-LUZ') { E.ui.din.ahorro = n.value; $('#ahorro').textContent = din.textoAhorro(n.value); $('#ahorro-p').textContent = n.value + ' %'; }
});
document.addEventListener('focusout', vaciar); addEventListener('pagehide', () => { vaciar(); enviar(); });
document.addEventListener('change', e => {
  const n = e.target, d = n.dataset || {};
  if (d.ajuste) poner('ajustes', 'general', { [d.ajuste]: n.value.trim() }, 'Ajuste guardado');
  if (d.mover) din.moverTrabajo(d.mover, n.value);
  if (n.id === 'elige') { guarda.subirArchivos(n.files); n.value = ''; } if (n.id === 'restaura') { guarda.restaurar(n.files[0]); n.value = ''; }
  if (d.habito) F.marcar(d.habito, hoy(), e.detail.value);
});
document.addEventListener('datechange', e => { E.ui.cal.dia = e.detail.date; refrescar(); });
document.addEventListener('action', e => { if (e.target.nodeName === 'HOJA-DIA') A[e.target.dataset.ea]?.({ dataset: { id: e.target.dataset.eid } }); });
document.addEventListener('monthchange', e => { E.ui.din.mes = e.detail.month; refrescar(); });
document.addEventListener('dayclick', e => { const x = pendientes(E.datos, e.detail.date.slice(0, 7)).filter(f => f.fecha === e.detail.date); x.length === 1 ? F.fichaFijo(x[0].id) : x.length ? avisar(x.map(f => f.nombre).join(', ')) : F.fichaFijo(null, { proxima: e.detail.date }); });
document.addEventListener('timechange', e => { if (e.detail.live && e.target.closest('.lateral')) ponerMarcas(); });

/* Arrastrar tareas y trabajos */
let lleva = '';
document.addEventListener('dragstart', e => { const n = e.target.closest?.('[data-arrastra]'); if (n) { lleva = n.dataset.arrastra; e.dataTransfer.setData('text/plain', lleva); e.dataTransfer.effectAllowed = 'move'; } });
document.addEventListener('dragend', () => { lleva = ''; $$('.encima').forEach(n => n.classList.remove('encima')); });
document.addEventListener('dragover', e => {
  const n = lleva && e.target.closest?.('[data-suelta]'), z = !lleva && ruta()[0] === 'archivos' && [...e.dataTransfer.types].includes('Files'); if (!n && !z) return; e.preventDefault();
  const m = z ? $('[data-zona]') : n; if (!m.classList.contains('encima')) { $$('.encima').forEach(x => x.classList.remove('encima')); m.classList.add('encima'); }
});
document.addEventListener('drop', e => {
  const n = e.target.closest?.('[data-suelta]'); $$('.encima').forEach(x => x.classList.remove('encima'));
  if (!lleva && e.dataTransfer.files.length && ruta()[0] === 'archivos') { e.preventDefault(); return guarda.subirArchivos(e.dataTransfer.files); }
  if (!n || !lleva) return; e.preventDefault(); const [c, id] = lleva.split(':');
  if (c === 'tareas') dia.soltar(n.dataset.suelta, id); else if (n.dataset.suelta.startsWith('trabajo:')) din.moverTrabajo(id, n.dataset.suelta.split(':')[1]);
});
/* Etiquetas al pasar el puntero o enfocar */
const tip = e => { const n = e.target.closest?.('[data-tip]'), t = $('#tip'); if (!n) { t.hidden = true; return; } t.textContent = n.dataset.tip; t.hidden = false; const r = n.getBoundingClientRect(), w = t.offsetWidth; t.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; t.style.top = (r.top > 46 ? r.top - t.offsetHeight - 8 : r.bottom + 8) + 'px'; };
document.addEventListener('pointerover', tip); document.addEventListener('focusin', tip); addEventListener('scroll', () => { $('#tip').hidden = true; }, { passive: true });

/* ---------- Arranque ---------- */
conectar(pedirRender, () => entrada('Tu sesión terminó. Vuelve a entrar; tus cambios siguen guardados aquí.'));
addEventListener('hashchange', () => { vaciar(); render(); });
(async () => {
  try {
    const r = await pedir('api/sesion', undefined, 'GET'); E.clientId = r.clientId; E.local = r.local;
    if (r.usuario) { iniciarSesion(r); $('#app').innerHTML = ''; render(); bienvenida(); pintarFoco(); } else entrada();
  } catch (e) { console.error(e); $('#app').innerHTML = '<p class="cargando">No se pudo conectar. Revisa tu conexión y recarga la página.</p>'; }
})();
