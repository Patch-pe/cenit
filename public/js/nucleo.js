// Datos, guardado con deshacer, plantillas seguras, diálogos y avisos.
import { ico } from './iconos.js';
import { WEB, api } from './navegador.js';
export { ico, WEB };

/* ---------- Plantillas: todo valor se escapa salvo lo que ya viene de h`` ---------- */
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
export const crudo = s => new Html(s);
export const i = (n, t) => crudo(ico(n, t));
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pasar = v => v instanceof Html ? v.s : Array.isArray(v) ? v.map(pasar).join('') : v == null || v === false || v === true ? '' : esc(v);
export const h = (s, ...v) => crudo(s.reduce((r, x, n) => r + x + (n < v.length ? (typeof v[n] === 'boolean' && x.endsWith('="') ? v[n] : pasar(v[n])) : ''), ''));
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- Actualizar la pantalla sin perder foco ni animaciones ---------- */
export function pintar(nodo, html) { const t = document.createElement('template'); t.innerHTML = String(html); hijos(nodo, t.content); }
function hijos(a, b) {
  const claves = new Map(); for (const n of a.children) if (n.dataset.k) claves.set(n.dataset.k, n);
  let c = a.firstChild;
  for (const n of [...b.childNodes]) {
    const k = n.nodeType === 1 && n.dataset.k; let m = null;
    if (k) { m = claves.get(k) || null; claves.delete(k); }
    else if (c && c.nodeName === n.nodeName && !(c.nodeType === 1 && c.dataset.k)) m = c;
    if (m && m.nodeName === n.nodeName) { if (m === c) c = c.nextSibling; else a.insertBefore(m, c); nodo(m, n); }
    else a.insertBefore(n, c);
  }
  while (c) { const s = c.nextSibling; c.remove(); c = s; }
}
function nodo(a, b) {
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  const fijo = 'fijo' in a.dataset, propios = a.nodeName.includes('-') && a.constructor.observedAttributes;
  if (!fijo) for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && !(name === 'open' && a.nodeName === 'DETAILS') && !(propios && !propios.includes(name))) a.removeAttribute(name);
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value && !(fijo && name === 'style')) a.setAttribute(name, value);
  if (fijo || propios) return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(a.nodeName)) {
    if (a.type === 'checkbox' || a.type === 'radio') a.checked = b.hasAttribute('checked');
    else if (a !== document.activeElement && a.nodeName === 'INPUT') a.value = b.getAttribute('value') || '';
    else if (a !== document.activeElement && a.nodeName === 'TEXTAREA') a.value = b.textContent;
    if (a.nodeName !== 'SELECT') return;
  }
  hijos(a, b);
  if (a.nodeName === 'SELECT') a.value = b.value;
}

/* ---------- Estado ---------- */
export const E = { usuario: null, datos: {}, rev: 0, clientId: '', local: false, ui: {}, guardado: 'listo' };
export const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const lista = c => Object.entries(E.datos[c] || {}).map(([id, d]) => ({ id, ...d }));
export const uno = (c, id) => E.datos[c]?.[id] ? { id, ...E.datos[c][id] } : null;
export const ajustes = () => ({ moneda: monedaLocal(), nombre: E.usuario?.nombre || '', ...E.datos.ajustes?.general });
let alCambiar = () => {}, alSalir = () => {};
export const conectar = (cambio, salir) => { alCambiar = cambio; alSalir = salir; };
export const refrescar = () => alCambiar();

const MONEDAS_ZONA = [[/Lima/, 'PEN'], [/Mexico|Monterrey|Tijuana|Cancun/, 'MXN'], [/Bogota/, 'COP'], [/Santiago/, 'CLP'], [/Argentina|Buenos_Aires/, 'ARS'], [/La_Paz/, 'BOB'], [/^Europe|Canary/, 'EUR']];
const monedaLocal = () => { const z = Intl.DateTimeFormat().resolvedOptions().timeZone; return MONEDAS_ZONA.find(([r]) => r.test(z))?.[1] || 'USD'; };
export const MONEDAS = { PEN: 'Sol peruano', USD: 'Dólar', EUR: 'Euro', MXN: 'Peso mexicano', COP: 'Peso colombiano', CLP: 'Peso chileno', ARS: 'Peso argentino', BOB: 'Boliviano' };
const REGION = { PEN: 'es-PE', USD: 'en-US', EUR: 'es-ES', MXN: 'es-MX', COP: 'es-CO', CLP: 'es-CL', ARS: 'es-AR', BOB: 'es-BO' };
export function dinero(c, { signo = false, redondo = false } = {}) {
  const m = ajustes().moneda, n = (c || 0) / 100, cero = redondo || c % 100 === 0;
  const s = new Intl.NumberFormat(REGION[m] || 'es', { style: 'currency', currency: m, minimumFractionDigits: cero ? 0 : 2, maximumFractionDigits: cero ? 0 : 2 }).format(Math.abs(n));
  return (c < 0 ? '−' : signo && c > 0 ? '+' : '') + s;
}
export const numero = (n, d = 1) => new Intl.NumberFormat('es-PE', { maximumFractionDigits: d }).format(n);
export const plural = (n, uno, varios = uno + 's') => `${n} ${n === 1 ? uno : varios}`;

/* ---------- Guardado ---------- */
export async function pedir(ruta, cuerpo, metodo = 'POST') {
  if (WEB) return api(ruta, cuerpo, metodo);
  const r = await fetch(ruta, { method: metodo, headers: { 'Content-Type': 'application/json', 'X-Cenit': '1' }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'No se pudo completar'), { codigo: r.status });
  return d;
}
let cola = [], reloj = 0, enviando = false, espera = 1000;
const llave = () => 'cenit-cola-' + E.usuario?.id;
const anotar = () => { try { cola.length ? localStorage.setItem(llave(), JSON.stringify(cola)) : localStorage.removeItem(llave()); } catch { /* sin espacio local: igual se envía */ } };
const aplicar = ops => { for (const { c, id, d } of ops) { E.datos[c] ??= {}; if (d === null) delete E.datos[c][id]; else E.datos[c][id] = d; } };
const sinId = ({ id, ...d }) => d;

/** Aplica cambios al instante y los envía. `mensaje` muestra un aviso con Deshacer. */
export function cambiar(ops, mensaje) {
  const antes = ops.map(o => ({ c: o.c, id: o.id, d: E.datos[o.c]?.[o.id] ? structuredClone(E.datos[o.c][o.id]) : null })).reverse();
  aplicar(ops); cola.push(...structuredClone(ops)); anotar(); programar(250); alCambiar();
  if (mensaje) avisar(mensaje, () => cambiar(antes));
}
export const op = (c, id, parcial) => ({ c, id, d: parcial === null ? null : sinId({ ...E.datos[c]?.[id], ...parcial }) });
export const poner = (c, id, parcial, mensaje) => { id ||= nuevoId(); cambiar([op(c, id, parcial)], mensaje); return id; };
function programar(ms) { clearTimeout(reloj); reloj = setTimeout(enviar, ms); E.guardado = cola.length ? 'guardando' : E.guardado; estadoGuardado(); }
export async function enviar() {
  if (enviando || !E.usuario) return;
  enviando = true; const lote = cola.slice(0, 5000);
  try {
    const r = await pedir('api/cambios', { ops: lote, rev: E.rev });
    cola.splice(0, lote.length); anotar(); E.rev = r.rev; espera = 1000;
    if (r.datos) { E.datos = r.datos; aplicar(cola); alCambiar(); }
    E.guardado = cola.length ? 'guardando' : 'listo';
    if (cola.length) programar(50);
  } catch (e) {
    if (e.codigo === 401) { E.usuario = null; alSalir(); }
    else if (e.codigo === 400 || e.codigo === 413) { cola.splice(0, lote.length); anotar(); avisar(e.message); E.rev = 0; programar(300); }
    else { E.guardado = 'sin conexión'; espera = Math.min(espera * 2, 30000); clearTimeout(reloj); reloj = setTimeout(enviar, espera); }
  }
  enviando = false; estadoGuardado();
}
export function iniciarSesion(r) {
  E.usuario = r.usuario; E.datos = r.datos || {}; E.rev = r.rev || 0;
  try { cola = JSON.parse(localStorage.getItem(llave())) || []; } catch { cola = []; }
  aplicar(cola); if (cola.length) programar(100);
}
export function olvidar() { cola = []; anotar(); E.usuario = null; E.datos = {}; E.rev = 0; }
export const hayPendientes = () => cola.length > 0;
function estadoGuardado() { const n = $('#guardado'); if (n) { n.dataset.e = E.guardado; n.textContent = { listo: 'Guardado', guardando: 'Guardando', 'sin conexión': WEB ? 'No se pudo guardar. Descarga una copia en Ajustes' : 'Sin conexión: se guardará al volver' }[E.guardado]; } }
document.addEventListener('visibilitychange', () => { if (E.usuario) enviar(); });
addEventListener('online', () => { if (E.usuario) enviar(); });
setInterval(() => { if (!document.hidden && E.usuario) enviar(); }, 60000);
addEventListener('beforeunload', e => { if (E.usuario && cola.length && E.guardado === 'sin conexión') e.preventDefault(); });

/* ---------- Avisos ---------- */
let quitar = 0;
export function avisar(texto, deshacer) {
  const n = $('#aviso'); clearTimeout(quitar);
  n.replaceChildren(Object.assign(document.createElement('span'), { textContent: texto }));
  if (deshacer) { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Deshacer' }); b.onclick = () => { n.hidden = true; deshacer(); }; n.append(b); }
  n.hidden = false; if (n.showPopover) { try { n.hidePopover(); } catch { /* ya estaba oculto */ } n.showPopover(); }
  quitar = setTimeout(() => { n.hidden = true; }, deshacer ? 6000 : 3500);
}

/* ---------- Diálogos y formularios ---------- */
export function dialogo(html, { clase = '', alCerrar } = {}) {
  const d = document.createElement('dialog'); d.className = clase; d.innerHTML = String(html); document.body.append(d);
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-cerrar]')) d.close(); });
  d.addEventListener('close', () => { alCerrar?.(); d.remove(); });
  d.showModal(); return d;
}
export const opciones = (o, v) => (Array.isArray(o) ? o : Object.entries(o)).map(([k, t]) => h`<option value="${k}" ${String(k) === String(v ?? '') ? crudo('selected') : ''}>${t}</option>`);
function campo(c) {
  const id = 'c-' + c.n, req = c.req ? crudo('required') : '', v = c.valor ?? '';
  const caja = {
    area: () => h`<textarea id="${id}" name="${c.n}" rows="${c.filas || 3}" placeholder="${c.ej || ''}" ${req}>${v}</textarea>`,
    select: () => h`<select id="${id}" name="${c.n}">${opciones(c.op, v)}</select>`,
    monto: () => h`<input id="${id}" name="${c.n}" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${v ? (v / 100).toFixed(2) : ''}" ${req}>`,
    numero: () => h`<input id="${id}" name="${c.n}" type="number" step="any" min="${c.min ?? ''}" value="${v}" ${req}>`,
    dias: () => h`<div class="fichas" role="group" aria-label="${c.etq}">${[1, 2, 3, 4, 5, 6, 0].map(d => h`<label class="ficha"><input type="checkbox" name="${c.n}" value="${d}" ${!v || v.includes(d) ? crudo('checked') : ''}><span>${'DLMXJVS'[d]}</span></label>`)}</div>`,
    fichas: () => h`<div class="fichas" role="radiogroup" aria-label="${c.etq}">${Object.entries(c.op).map(([k, t]) => h`<label class="ficha"><input type="radio" name="${c.n}" value="${k}" ${String(v) === k ? crudo('checked') : ''}><span>${t}</span></label>`)}</div>`,
  }[c.tipo] || (() => h`<input id="${id}" name="${c.n}" type="${{ fecha: 'date', hora: 'time' }[c.tipo] || 'text'}" value="${v}" maxlength="300" placeholder="${c.ej || ''}" autocomplete="off" ${c.lista ? crudo(`list="${id}-l"`) : ''} ${req}>${c.lista ? h`<datalist id="${id}-l">${c.lista.map(x => h`<option value="${x}">`)}</datalist>` : ''}`);
  const grupo = c.tipo === 'dias' || c.tipo === 'fichas';
  return h`<div class="campo ${c.medio ? 'medio' : ''}" data-campo="${c.n}">${grupo ? h`<span class="etq">${c.etq}</span>` : h`<label class="etq" for="${id}">${c.etq}</label>`}${caja()}${c.ayuda ? h`<small>${c.ayuda}</small>` : ''}</div>`;
}
/** Formulario en diálogo. `si` en un campo decide si se muestra según los demás valores. */
export function formulario({ titulo, campos, guardar, borrar, boton = 'Guardar', extra = '', aCentavos }) {
  const d = dialogo(h`<form class="form" novalidate><header><h2>${titulo}</h2><button type="button" class="redondo" data-cerrar aria-label="Cerrar">${i('cerrar')}</button></header>
    <div class="campos">${campos.map(campo)}</div>${extra}<p class="error" role="alert"></p>
    <footer>${borrar ? h`<button type="button" class="btn peligro" data-borrar>${i('papelera', 18)} Eliminar</button>` : ''}<span class="aire"></span><button class="btn pri">${boton}</button></footer></form>`, { clase: 'hoja' });
  const f = $('form', d);
  const leer = () => { const fd = new FormData(f), v = {}; for (const c of campos) v[c.n] = c.tipo === 'dias' ? fd.getAll(c.n).map(Number) : c.tipo === 'monto' ? aCentavos(fd.get(c.n)) : c.tipo === 'numero' ? +fd.get(c.n) || 0 : String(fd.get(c.n) ?? '').trim(); return v; };
  const ver = () => { const v = leer(); for (const c of campos) if (c.si) $(`[data-campo="${c.n}"]`, f).hidden = !c.si(v); };
  f.addEventListener('input', ver); f.addEventListener('change', ver); ver();
  f.addEventListener('submit', e => {
    e.preventDefault(); const v = leer();
    const falta = campos.find(c => c.req && (!c.si || c.si(v)) && !(Array.isArray(v[c.n]) ? v[c.n].length : v[c.n]));
    const mal = falta ? `Completa «${falta.etq}».` : guardar(v);
    if (typeof mal === 'string') { $('.error', f).textContent = mal; if (falta) $(`[name="${falta.n}"]`, f)?.focus(); return; }
    d.close();
  });
  if (borrar) $('[data-borrar]', f).onclick = () => { d.close(); borrar(); };
  if (matchMedia('(pointer:fine)').matches) $('input:not([type=radio]):not([type=checkbox]),textarea', f)?.focus();
  return d;
}
export function confirmar(titulo, texto, boton, alAceptar) {
  const d = dialogo(h`<div class="form"><header><h2>${titulo}</h2></header><p class="tenue">${texto}</p><footer><span class="aire"></span><button class="btn" data-cerrar>Cancelar</button><button class="btn peligro lleno" data-si>${boton}</button></footer></div>`, { clase: 'hoja chica' });
  $('[data-si]', d).onclick = () => { d.close(); alAceptar(); };
}
