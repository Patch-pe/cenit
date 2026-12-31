// Hoy, Tareas y Calendario
import { E, h, i, crudo, lista, uno, poner, cambiar, op, dinero, plural, ajustes, refrescar } from '../nucleo.js';
import { hoy, sumar, entre, lunes, larga, relativa, corta, nombreMes, sumarMes, diasDelMes, mayus, DIAS, fecha } from '../fechas.js';
import { mesDinero, pendientes, tocaHabito, cumplido, marca, racha } from '../calculos.js';
import { agenda, completar, proyectos, PRIORIDAD } from '../fichas.js';
import { captura } from '../captura.js';
import { colorDe } from '../areas.js';
import { tarjetaMeta, ordenMetas } from './avance.js';

export const ANIO = () => Math.max(2027, new Date().getFullYear());
const pend = () => lista('tareas').filter(t => !t.hecha);
const orden = (a, b) => (a.fecha || '9').localeCompare(b.fecha || '9') || (a.hora || '99').localeCompare(b.hora || '99') || (b.prioridad || 0) - (a.prioridad || 0) || (a.creada || '').localeCompare(b.creada || '');

export function filaTarea(t, { fechaVisible = true } = {}) {
  const tarde = !t.hecha && t.fecha && t.fecha < hoy(), pasos = t.pasos?.length;
  return h`<li class="tarea ${t.hecha ? 'hecha' : ''}" data-k="t-${t.id}" draggable="true" data-arrastra="tareas:${t.id}">
    <button class="marca p${t.prioridad || 0}" data-a="completar" data-id="${t.id}" aria-pressed="${!!t.hecha}" aria-label="${t.hecha ? 'Marcar como pendiente' : 'Marcar como hecha'}: ${t.titulo}">${i('check', 15)}</button>
    <button class="cuerpo" data-a="tarea" data-id="${t.id}"><b>${t.titulo}</b><span class="datos">
      ${fechaVisible && t.fecha ? h`<span class="${tarde ? 'tarde' : ''}">${tarde ? 'Atrasada: ' : ''}${relativa(t.fecha)}</span>` : ''}${t.hora ? h`<span>${t.hora}</span>` : ''}${t.prioridad === 3 && !t.hecha ? h`<span class="alta">${i('bandera', 13)} Alta</span>` : ''}
      ${t.repetir ? h`<span aria-label="Se repite">${i('repetir', 13)}</span>` : ''}${pasos ? h`<span>${t.pasos.filter(p => p.h).length} de ${pasos}</span>` : ''}${t.proyecto ? h`<span>#${t.proyecto}</span>` : ''}${t.min ? h`<span>${t.min} min</span>` : ''}</span></button>
    ${t.hecha ? '' : h`<button class="redondo enf" data-a="enfocar" data-id="${t.id}" aria-label="Enfocarme en ${t.titulo}" data-tip="Enfocarme 25 min">${i('play', 18)}</button>`}</li>`;
}
export const vacio = (texto, accion = '', boton = '') => h`<div class="vacio"><p>${texto}</p>${boton ? h`<button class="btn" data-a="${accion}">${boton}</button>` : ''}</div>`;

/* ---------- Hoy ---------- */
function lectura() {
  const H = hoy(), p = pend(), n = p.filter(t => t.fecha === H).length, tarde = p.filter(t => t.fecha && t.fecha < H).length, d = mesDinero(E.datos, H.slice(0, 7)), f = [];
  if (n) f.push(`Tienes ${plural(n, 'tarea')} para hoy`); if (tarde) f.push(`${n ? '' : 'Tienes '}${plural(tarde, 'atrasada')}`);
  let s = f.length ? f.join(' y ') + '.' : lista('tareas').length ? 'No te queda nada pendiente para hoy.' : 'Empieza por lo primero que quieras sacar de la cabeza.';
  if (d.diario != null) s += d.libre >= 0 ? ` Puedes gastar ${dinero(d.diario, { redondo: true })} ${d.quedan > 1 ? 'al día hasta fin de mes' : 'hoy, último día del mes'}.` : ` Este mes ya gastaste ${dinero(-d.libre, { redondo: true })} de más.`;
  return s;
}
export function filaHabito(x, d = hoy()) {
  const c = x.cantidad || 1, n = marca(E.datos, x, d), ok = n >= c, r = racha(E.datos, x);
  return h`<li class="habito" data-k="h-${x.id}"><button class="anillo ${ok ? 'ok' : ''}" style="--p:${Math.min(1, n / c)}" data-a="sumarHabito" data-id="${x.id}" data-d="${d}" aria-pressed="${ok}" aria-label="${x.nombre}: ${c > 1 ? `${n} de ${c}` : ok ? 'hecho' : 'pendiente'}">${ok ? i('check', 15) : c > 1 ? n : ''}</button>
    <span class="cuerpo"><b>${x.nombre}</b><span class="datos">${c > 1 ? h`<span>${n} de ${c} ${x.unidad}</span>` : ''}<span>${r ? `${plural(r, 'día')} seguidos`.replace('1 día seguidos', '1 día') : 'Empieza hoy'}</span></span></span></li>`;
}
function hoyVista() {
  const H = hoy(), p = pend().filter(t => t.fecha && t.fecha <= H).sort(orden), hechas = lista('tareas').filter(t => t.hecha === H), ag = (agenda(H, H).get(H) || []).filter(x => x.a !== 'tarea' && x.a !== 'fijo');
  const D = E.datos, d = mesDinero(D, H.slice(0, 7)), pagos = pendientes(D, sumarMes(H.slice(0, 7), 1)).slice(0, 4), hab = lista('habitos').filter(x => tocaHabito(x, H)).sort((a, b) => (a.orden || 0) - (b.orden || 0));
  const dias = Array.from({ length: 14 }, (_, n) => sumar(H, n - 13)), g = Object.fromEntries(dias.map(x => [x, 0])); for (const m of lista('movs')) if (m.tipo === 'gasto' && m.fecha in g) g[m.fecha] += m.monto;
  const tope = Math.max(1, ...Object.values(g)), metas = ordenMetas().slice(0, 4), falta = entre(H, `${ANIO()}-01-01`);
  return h`<div class="dos"><div class="principal">
    <section class="portada"><span class="chip">${larga(H)}${falta > 0 ? `. ${falta === 1 ? 'Mañana empieza' : `Faltan ${falta} días para`} ${ANIO()}` : ''}</span>
      <h1>¿Qué quieres lograr hoy${ajustes().nombre ? `, ${ajustes().nombre}` : ''}?</h1><p class="lectura">${lectura()}</p>
      ${captura('hoy')}
      <div class="atajos">${[['tarea', 'tareas', 'Tarea'], ['mov', 'dinero', 'Gasto o ingreso'], ['evento', 'calendario', 'Evento'], ['meta', 'metas', 'Meta'], ['nota', 'notas', 'Nota']].map(([a, ic, t]) => h`<button class="atajo" data-a="${a}">${i(ic, 18)}${t}</button>`)}</div></section>
    <section><header class="cab"><h2>Para hoy</h2><a href="#/tareas">Todas las tareas ${i('flecha', 16)}</a></header>
      ${ag.length ? h`<ul class="lista">${ag.map(x => h`<li class="suelto" data-k="a-${x.a}${x.id}"><span class="cuad">${i({ evento: 'calendario', meta: 'metas', trabajo: 'trabajos' }[x.a], 17)}</span><button class="cuerpo" data-a="${x.a}" data-id="${x.id}"><b>${x.t}</b><span class="datos"><span>${x.tipo}${x.hora ? `, ${x.hora}` : ''}</span></span></button></li>`)}</ul>` : ''}
      ${p.length || hechas.length ? h`<ul class="lista">${p.map(t => filaTarea(t))}${hechas.map(t => filaTarea(t, { fechaVisible: false }))}</ul>` : ag.length ? '' : vacio('Nada para hoy. Escribe arriba, por ejemplo, «revisar correo hoy a las 9».')}</section>
    <section><header class="cab"><h2>Metas ${ANIO()}</h2><a href="#/metas">Ver todas ${i('flecha', 16)}</a></header>
      ${metas.length ? h`<div class="metas">${metas.map(tarjetaMeta)}</div>` : vacio('Elige una cosa que quieras haber logrado en diciembre.', 'meta', 'Crear mi primera meta')}</section></div>
  <aside class="lateral">
    <div class="reloj"><reloj-solar font="none" data-fijo></reloj-solar><div class="marcas" data-fijo></div></div>
    <section class="panel luz"><header class="cab"><h2>Dinero</h2><a href="#/finanzas">Abrir ${i('flecha', 16)}</a></header>
      ${d.diario != null ? h`<p class="cifra">${dinero(d.libre >= 0 ? d.diario : d.libre, { redondo: true })}</p><p class="tenue">${d.libre >= 0 ? `para gastar hoy${d.quedan > 1 ? `. Te quedan ${dinero(d.libre, { redondo: true })} este mes` : ', último día del mes'}` : 'te pasaste este mes'}</p>` : h`<p class="cifra">${dinero(d.gastos, { redondo: true })}</p><p class="tenue">gastados este mes. Anota un ingreso para saber cuánto puedes gastar al día</p>`}
      <div class="barritas" role="img" aria-label="Gasto de los últimos 14 días">${dias.map(x => h`<i class="${x === H ? 'on' : ''}" style="height:${Math.max(4, g[x] / tope * 100)}%" data-tip="${relativa(x)}: ${dinero(g[x])}"></i>`)}</div><div class="ejes"><span>${corta(dias[0])}</span><span>Hoy</span></div></section>
    <section class="panel"><header class="cab"><h2>Hábitos</h2><a href="#/habitos">Abrir ${i('flecha', 16)}</a></header>${hab.length ? h`<ul class="lista">${hab.map(x => filaHabito(x))}</ul>` : vacio('Un hábito pequeño cada día.', 'habito', 'Crear hábito')}</section>
    <section class="panel"><header class="cab"><h2>Próximos pagos</h2><a href="#/finanzas/pagos">Abrir ${i('flecha', 16)}</a></header>${pagos.length ? h`<ul class="lista">${pagos.map(f => filaPago(f))}</ul>` : vacio('Internet, alquiler, suscripciones…', 'fijo', 'Agregar pago fijo')}</section></aside></div>`;
}
export function filaPago(f, boton) {
  const tarde = f.fecha < hoy();
  return h`<li class="suelto" data-k="p-${f.id}${f.fecha}"><span class="ficha-pago" style="--c:${colorDe(f.nombre)}">${[...f.nombre][0]?.toUpperCase()}</span><button class="cuerpo" data-a="fijo" data-id="${f.id}"><b>${f.nombre}</b><span class="datos"><span class="${tarde ? 'tarde' : ''}">${tarde ? 'Venció: ' : ''}${relativa(f.fecha)}</span></span></button><span class="monto">${f.tipo === 'ingreso' ? '+' : ''}${dinero(f.monto)}</span>${boton ? h`<button class="btn chico" data-a="pagarFijo" data-id="${f.id}">${f.tipo === 'ingreso' ? 'Cobrado' : 'Pagado'}</button>` : ''}</li>`;
}

/* ---------- Tareas ---------- */
function grupos(ts) {
  const H = hoy(), dom = sumar(lunes(H), 6), g = [['Atrasadas', t => t.fecha && t.fecha < H], ['Hoy', t => t.fecha === H], ['Mañana', t => t.fecha === sumar(H, 1)], ['Esta semana', t => t.fecha && t.fecha <= dom], ['Más adelante', t => t.fecha], ['Sin fecha', () => true]].map(([n, f]) => ({ n, f, t: [] }));
  for (const t of ts) g.find(x => x.f(t)).t.push(t); return g.filter(x => x.t.length);
}
function tareasVista() {
  const u = E.ui.tareas ??= { ver: 'pendientes', modo: 'lista', proyecto: '' }, ps = proyectos(); if (u.proyecto && !ps.includes(u.proyecto)) u.proyecto = '';
  const base = lista('tareas').filter(t => !u.proyecto || t.proyecto === u.proyecto), p = base.filter(t => !t.hecha).sort(orden), hechas = base.filter(t => t.hecha).sort((a, b) => b.hecha.localeCompare(a.hecha));
  const seg = (k, o) => h`<div class="segmento">${Object.entries(o).map(([v, t]) => h`<button data-a="ui" data-v="tareas.${k}" data-x="${v}" aria-pressed="${u[k] === v}">${t}</button>`)}</div>`;
  const col = (e, t, l) => h`<section class="columna" data-suelta="estado:${e}"><header><h3>${t}</h3><span class="tenue">${l.length}</span></header><ul class="lista">${l.slice(0, 60).map(x => filaTarea(x))}</ul></section>`;
  return h`<header class="titular"><div><h1>Tareas</h1><p class="tenue">${p.length ? plural(p.length, 'pendiente') : 'Nada pendiente'}. ${plural(hechas.filter(t => t.hecha >= lunes(hoy())).length, 'hecha')} esta semana</p></div><button class="btn pri" data-a="tarea">${i('mas', 18)} Nueva tarea</button></header>
  <div class="filtros">${seg('ver', { pendientes: 'Pendientes', hechas: 'Hechas' })}${seg('modo', { lista: 'Lista', tablero: 'Tablero' })}${ps.length ? h`<div class="corre">${['', ...ps].map(x => h`<button class="chip boton" data-a="ui" data-v="tareas.proyecto" data-x="${x}" aria-pressed="${u.proyecto === x}">${x ? '#' + x : 'Todos los proyectos'}</button>`)}</div>` : ''}</div>
  ${u.modo === 'tablero' ? h`<div class="tablero tres">${col('por', 'Por hacer', p.filter(t => !t.haciendo))}${col('haciendo', 'Haciendo', p.filter(t => t.haciendo))}${col('hecha', 'Hechas', hechas)}</div><p class="tenue nota-pie">Arrastra una tarea para cambiarla de columna.</p>`
    : u.ver === 'hechas' ? hechas.length ? h`<ul class="lista">${hechas.slice(0, 200).map(t => filaTarea(t))}</ul>` : vacio('Aquí verás lo que vas terminando.')
      : p.length ? grupos(p).map(g => h`<section class="grupo" data-k="g-${g.n}"><header class="cab"><h2>${g.n}</h2><span class="tenue">${g.t.length}</span></header><ul class="lista">${g.t.map(t => filaTarea(t, { fechaVisible: !['Hoy', 'Mañana'].includes(g.n) }))}</ul></section>`) : vacio('Todo al día. ¿Qué sigue?', 'tarea', 'Nueva tarea')}`;
}

/* ---------- Calendario ---------- */
const punto = x => h`<button class="ev ${x.a} ${x.hecho ? 'hecho' : ''}" data-a="${x.a}" data-id="${x.id}" ${x.a === 'tarea' ? crudo(`draggable="true" data-arrastra="tareas:${x.id}"`) : ''}>${x.hora ? h`<i>${x.hora}</i> ` : ''}${x.t}</button>`;
function calendarioVista() {
  const u = E.ui.cal ??= { modo: 'mes', dia: hoy() }, mes = u.dia.slice(0, 7), sem = u.modo === 'semana', ini = lunes(sem ? u.dia : mes + '-01'), n = sem ? 7 : Math.ceil((entre(ini, `${mes}-${diasDelMes(mes)}`) + 1) / 7) * 7, dias = Array.from({ length: n }, (_, k) => sumar(ini, k)), ag = agenda(ini, dias.at(-1)), H = hoy();
  const sig = [...agenda(sumar(u.dia, 0), sumar(u.dia, 60))].sort(([a], [b]) => a.localeCompare(b)).flatMap(([f, v]) => v.filter(x => !x.hecho).map(x => ({ ...x, f })))[0];
  const del = ag.get(u.dia) || agenda(u.dia, u.dia).get(u.dia) || [], sueltas = lista('tareas').filter(t => !t.hecha && !t.fecha).slice(0, 12);
  return h`<header class="titular"><div><h1>${sem ? `Semana del ${corta(ini)}` : nombreMes(mes)}</h1></div><div class="fila"><div class="segmento">${[['mes', 'Mes'], ['semana', 'Semana']].map(([v, t]) => h`<button data-a="ui" data-v="cal.modo" data-x="${v}" aria-pressed="${u.modo === v}">${t}</button>`)}</div>
    <button class="redondo" data-a="calMover" data-n="-1" aria-label="Anterior">${i('izq')}</button><button class="btn" data-a="calHoy">Hoy</button><button class="redondo" data-a="calMover" data-n="1" aria-label="Siguiente">${i('der')}</button><button class="btn pri" data-a="evento">${i('mas', 18)} Evento</button></div></header>
  <div class="dos cal"><div class="principal"><div class="rejilla ${sem ? 'semana' : ''}">${dias.slice(0, 7).map(d => h`<div class="ds">${mayus(DIAS[fecha(d).getDay()].slice(0, 3))}</div>`)}
    ${dias.map(d => { const v = ag.get(d) || [], tope = sem ? 14 : 3; return h`<div class="dia ${!sem && !d.startsWith(mes) ? 'fuera' : ''} ${d === H ? 'hoy' : ''} ${d === u.dia ? 'sel' : ''}" data-suelta="dia:${d}" data-k="d-${d}"><button class="nd" data-a="calDia" data-d="${d}" aria-label="${larga(d)}${v.length ? `, ${plural(v.length, 'elemento')}` : ''}">${+d.slice(8)}</button><div class="evs">${v.slice(0, tope).map(punto)}${v.length > tope ? h`<button class="ev otros" data-a="calDia" data-d="${d}">${v.length - tope} más</button>` : ''}</div>${v.length ? h`<span class="hay" aria-hidden="true">${v.slice(0, 3).map(x => h`<i class="${x.a}"></i>`)}</span>` : ''}</div>`; })}</div></div>
  <aside class="lateral"><hoja-dia data-fijo-attr date="${u.dia}" marked="${JSON.stringify([...agenda(lunes(u.dia), sumar(lunes(u.dia), 13)).keys()])}" ${sig ? h`note="${sig.t}" note-detail="${sig.tipo}, ${relativa(sig.f).toLowerCase()}${sig.hora ? ` ${sig.hora}` : ''}" data-ea="${sig.a}" data-eid="${sig.id}"` : ''}></hoja-dia>
    <section class="panel"><header class="cab"><h2>${relativa(u.dia)}</h2><button class="redondo" data-a="tareaDia" data-d="${u.dia}" aria-label="Nueva tarea este día">${i('mas')}</button></header>${del.length ? h`<ul class="lista">${del.map(x => h`<li class="suelto" data-k="x-${x.a}${x.id}"><i class="pt ${x.a}"></i><button class="cuerpo" data-a="${x.a}" data-id="${x.id}"><b>${x.t}</b><span class="datos"><span>${x.tipo}${x.hora ? `, ${x.hora}` : ''}${x.monto ? `, ${dinero(x.monto)}` : ''}</span></span></button></li>`)}</ul>` : vacio('Día libre.')}</section>
    ${sueltas.length ? h`<section class="panel"><header class="cab"><h2>Sin fecha</h2></header><p class="tenue">Arrastra una tarea a un día del calendario.</p><ul class="lista">${sueltas.map(t => filaTarea(t))}</ul></section>` : ''}</aside></div>`;
}

export const vistas = { hoy: hoyVista, tareas: tareasVista, calendario: calendarioVista };
export const acciones = {
  completar: e => completar(e.dataset.id),
  calMover: e => { const u = E.ui.cal, n = +e.dataset.n; u.dia = u.modo === 'semana' ? sumar(u.dia, n * 7) : sumarMes(u.dia.slice(0, 7), n) + '-01'; if (u.modo === 'mes' && hoy().startsWith(u.dia.slice(0, 7))) u.dia = hoy(); refrescar(); },
  calHoy: () => { E.ui.cal.dia = hoy(); refrescar(); }, calDia: e => { E.ui.cal.dia = e.dataset.d; refrescar(); },
};
export function soltar(destino, id) {
  const [t, v] = destino.split(':'), x = uno('tareas', id); if (!x) return;
  if (t === 'dia' && x.fecha !== v) poner('tareas', id, { fecha: v }, `Movida a ${relativa(v).toLowerCase()}`);
  if (t === 'estado') { if (v === 'hecha') { if (!x.hecha) completar(id); } else cambiar([op('tareas', id, { hecha: null, haciendo: v === 'haciendo' })]); }
}
