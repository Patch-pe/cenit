// Metas, Hábitos y Mi año
import { E, h, i, lista, uno, poner, dinero, plural, cambiar, op, refrescar } from '../nucleo.js';
import { hoy, sumar, entre, lunes, corta, relativa, MESES, mayus, diasDelMes, DIAS } from '../fechas.js';
import { avanceMeta, tocaHabito, cumplido, marca, racha, mesDinero } from '../calculos.js';
import { valorMeta, marcar } from '../fichas.js';
import { AREAS, area } from '../areas.js';
import { ANIO, vacio, filaTarea } from './dia.js';

export const ordenMetas = () => lista('metas').sort((a, b) => !!a.hecha - !!b.hecha || (a.limite || '9').localeCompare(b.limite || '9'));
/** Traduce el avance a una frase útil. */
function ritmo(m, v) {
  if (m.hecha || v.p >= 1) return 'Meta cumplida';
  if (v.dias != null && v.dias < 0) return `Venció ${relativa(m.limite).toLowerCase()}`;
  if (m.inicio && m.inicio > hoy()) return `Empieza el ${corta(m.inicio)}`;
  if (v.tiempo == null) return 'Sin fecha límite';
  const dif = Math.round((v.p - v.tiempo) * 100);
  if (m.tipo === 'ahorro' && dif < 0) return `Junta ${dinero(Math.ceil((m.objetivo - v.actual) / Math.max(1, v.dias / 30.4)), { redondo: true })} al mes para llegar`;
  return dif >= 8 ? 'Vas adelantado al plan' : dif >= -5 ? 'Vas al ritmo' : 'Dale un empujón esta semana';
}
export function tarjetaMeta(m) {
  const a = area(m.area), v = avanceMeta(E.datos, m), pc = Math.round(v.p * 100);
  return h`<article class="meta ${v.p >= 1 || m.hecha ? 'lista-ya' : ''}" data-k="m-${m.id}" style="--c:${a.c}"><button class="toda" data-a="verMeta" data-id="${m.id}" aria-label="${m.titulo}, ${pc} %"></button><span class="chip">${a.t}</span><figura-luz shape="${a.f}" color="${a.c}" level="${(.45 + v.p * .55).toFixed(2)}"></figura-luz>
    <div class="base"><h3>${m.titulo}</h3><p class="tenue">${ritmo(m, v)}</p><div class="linea" style="--p:${v.p}"><i></i></div><div class="extremos"><span>${m.tipo === 'pasos' ? m.pasos?.length ? `${v.actual} de ${m.pasos.length} pasos` : 'Sin pasos aún' : `${valorMeta(m, v.actual)} de ${valorMeta(m, m.objetivo)}`}</span><b>${pc} %</b></div></div></article>`;
}
function metasVista(sub) {
  if (sub && uno('metas', sub)) return unaMeta(uno('metas', sub));
  const u = E.ui.metas ??= { area: '' }, todas = ordenMetas(), l = todas.filter(m => !u.area || m.area === u.area), listas = todas.filter(m => m.hecha || avanceMeta(E.datos, m).p >= 1).length;
  return h`<header class="titular"><div><h1>Metas</h1><p class="tenue">${todas.length ? `${listas} de ${todas.length} cumplidas` : `Lo que quieres haber logrado cuando termine ${ANIO()}`}</p></div><button class="btn pri" data-a="meta">${i('mas', 18)} Nueva meta</button></header>
  ${todas.length ? h`<div class="filtros"><div class="corre">${[['', 'Todas'], ...Object.entries(AREAS).filter(([k]) => todas.some(m => m.area === k)).map(([k, a]) => [k, a.t])].map(([k, t]) => h`<button class="chip boton" data-a="ui" data-v="metas.area" data-x="${k}" aria-pressed="${u.area === k}">${t}</button>`)}</div></div><div class="metas grandes">${l.map(tarjetaMeta)}</div>`
    : h`<div class="elige"><p class="lectura">Elige un área para crear tu primera meta.</p><div class="metas">${Object.entries(AREAS).map(([k, a]) => h`<article class="meta" style="--c:${a.c}"><button class="toda" data-a="metaArea" data-area="${k}" aria-label="Nueva meta de ${a.t}"></button><figura-luz shape="${a.f}" color="${a.c}"></figura-luz><div class="base"><h3>${a.t}</h3><p class="tenue">${{ dinero: 'Ahorrar, salir de deudas, invertir', trabajo: 'Clientes, proyectos, un puesto nuevo', salud: 'Entrenar, dormir, comer mejor', aprender: 'Un idioma, un curso, leer más', relaciones: 'Familia, amigos, pareja', personal: 'Un viaje, un gusto, un proyecto tuyo' }[k]}</p></div></article>`)}</div></div>`}`;
}
function unaMeta(m) {
  const a = area(m.area), v = avanceMeta(E.datos, m), tareas = lista('tareas').filter(t => t.meta === m.id), listo = m.hecha || v.p >= 1;
  return h`<a class="volver" href="#/metas">${i('izq', 18)} Metas</a><div class="dos"><div class="principal"><section class="gran-meta" style="--c:${a.c}"><figura-luz shape="${a.f}" color="${a.c}" level="${(.45 + v.p * .55).toFixed(2)}"></figura-luz><span class="chip">${a.t}</span><h1>${m.titulo}</h1>${m.porque ? h`<p class="lectura">${m.porque}</p>` : ''}
      <div class="fila">${m.tipo !== 'pasos' && !(m.tipo === 'ahorro' && m.cuenta) ? h`<button class="btn pri" data-a="avanzarMeta" data-id="${m.id}">${m.tipo === 'ahorro' ? 'Sumar dinero' : 'Anotar avance'}</button>` : ''}${m.tipo === 'pasos' ? h`<button class="btn ${listo ? '' : 'pri'}" data-a="cumplirMeta" data-id="${m.id}">${m.hecha ? 'Volver a abrir' : 'Marcar como cumplida'}</button>` : ''}<button class="btn" data-a="meta" data-id="${m.id}">${i('lapiz', 18)} Editar</button></div></section>
    ${m.tipo === 'pasos' ? h`<section><header class="cab"><h2>Pasos</h2></header>${m.pasos?.length ? h`<ul class="lista">${m.pasos.map((p, n) => h`<li class="tarea ${p.h ? 'hecha' : ''}"><button class="marca" data-a="pasoMeta" data-id="${m.id}" data-n="${n}" aria-pressed="${p.h}" aria-label="${p.t}">${i('check', 15)}</button><span class="cuerpo"><b>${p.t}</b></span></li>`)}</ul>` : vacio('Divide la meta en pasos pequeños.', '', '')}</section>` : ''}
    <section><header class="cab"><h2>Tareas de esta meta</h2><button class="btn chico" data-a="tareaMeta" data-id="${m.id}">${i('mas', 16)} Tarea</button></header>${tareas.length ? h`<ul class="lista">${tareas.map(t => filaTarea(t))}</ul>` : vacio('¿Cuál es la siguiente acción, por pequeña que sea?')}</section></div>
  <aside class="lateral"><section class="panel luz" style="--luz:${a.c}"><numero-puntos value="${Math.round(v.p * 100)}%" style="height:64px"></numero-puntos><p class="sube">${ritmo(m, v)}</p><div class="linea" style="--p:${v.p};--c:${a.c}"><i></i>${v.tiempo != null && !listo ? h`<u style="left:${v.tiempo * 100}%" data-tip="Aquí deberías ir hoy"></u>` : ''}</div>
    <dl><dt>${m.tipo === 'pasos' ? 'Pasos hechos' : 'Vas en'}</dt><dd>${m.tipo === 'pasos' ? `${v.actual} de ${m.pasos?.length || 0}` : valorMeta(m, v.actual)}</dd>${m.tipo !== 'pasos' ? h`<dt>Objetivo</dt><dd>${valorMeta(m, m.objetivo)}</dd>` : ''}${m.cuenta ? h`<dt>Sigue a la cuenta</dt><dd>${uno('cuentas', m.cuenta)?.nombre || 'Eliminada'}</dd>` : ''}${m.limite ? h`<dt>Fecha límite</dt><dd>${corta(m.limite)}</dd><dt>Quedan</dt><dd>${v.dias >= 0 ? plural(v.dias, 'día') : 'Venció'}</dd>` : ''}</dl></section></aside></div>`;
}

/* ---------- Hábitos ---------- */
function habitosVista() {
  const H = hoy(), hab = lista('habitos').sort((a, b) => (a.orden || 0) - (b.orden || 0)), dias = Array.from({ length: 7 }, (_, n) => sumar(lunes(H), n)), cont = hab.filter(x => x.cantidad > 1);
  const deHoy = hab.filter(x => tocaHabito(x, H)), ok = deHoy.filter(x => cumplido(E.datos, x, H)).length;
  return h`<header class="titular"><div><h1>Hábitos</h1><p class="tenue">${hab.length ? `${ok} de ${deHoy.length} hechos hoy` : 'Lo que repites es lo que te cambia'}</p></div><button class="btn pri" data-a="habito">${i('mas', 18)} Nuevo hábito</button></header>
  ${!hab.length ? vacio('Prueba con «tomar agua», 8 vasos al día, o «leer 10 páginas».', 'habito', 'Crear mi primer hábito') : h`
  ${cont.length ? h`<div class="aguas">${cont.map(x => h`<contador-agua data-k="ca-${x.id}" data-habito="${x.id}" heading="${x.nombre}" value="${marca(E.datos, x, H)}" goal="${x.cantidad}" unit="${x.unidad || ''}" color="${x.area === 'personal' || !x.area || /^(vasos?|litros?|ml|agua)/i.test(x.unidad || '') ? '#2696ff' : area(x.area).c}"></contador-agua>`)}</div>` : ''}
  <div class="tabla-h"><table class="habitos"><thead><tr><th scope="col">Esta semana</th>${dias.map(d => h`<th scope="col" class="${d === H ? 'hoy' : ''}"><span>${'DLMXJVS'[new Date(d + 'T12:00').getDay()]}</span>${+d.slice(8)}</th>`)}<th scope="col">Racha</th></tr></thead><tbody>${hab.map(x => h`<tr data-k="ht-${x.id}" style="--c:${area(x.area).c}"><th scope="row"><button data-a="habito" data-id="${x.id}">${x.nombre}</button></th>${dias.map(d => { const n = marca(E.datos, x, d), c = x.cantidad || 1, t = tocaHabito(x, d); return h`<td><button class="punto ${n >= c ? 'ok' : ''} ${t ? '' : 'no'}" style="--p:${Math.min(1, n / c)}" data-a="sumarHabito" data-id="${x.id}" data-d="${d}" ${d > H ? h`disabled` : ''} aria-pressed="${n >= c}" aria-label="${x.nombre}, ${DIAS[new Date(d + 'T12:00').getDay()]}: ${n >= c ? 'hecho' : `${n} de ${c}`}">${n >= c ? i('check', 15) : c > 1 && n ? n : ''}</button></td>`; })}<td class="racha">${racha(E.datos, x)}</td></tr>`)}</tbody></table></div>
  <section><header class="cab"><h2>Últimas 26 semanas</h2></header><div class="calor-lista">${hab.map(x => { const ini = sumar(lunes(H), -25 * 7), n = entre(ini, H) + 1; return h`<div class="calor" data-k="hc-${x.id}" style="--c:${area(x.area).c}"><b>${x.nombre}</b><div class="puntitos" role="img" aria-label="${x.nombre}: ${plural(Array.from({ length: n }, (_, k) => sumar(ini, k)).filter(d => cumplido(E.datos, x, d)).length, 'día')} en 26 semanas">${Array.from({ length: n }, (_, k) => { const d = sumar(ini, k), p = Math.min(1, marca(E.datos, x, d) / (x.cantidad || 1)); return h`<i style="--p:${p}" data-tip="${corta(d)}: ${p >= 1 ? 'hecho' : p ? 'a medias' : 'sin marcar'}"></i>`; })}</div></div>`; })}</div></section>`}`;
}

/* ---------- Mi año ---------- */
const plan = k => E.datos.plan?.[k]?.t || '';
const campo = (k, etq, ej, filas = 2) => h`<label class="libre"><span>${etq}</span><textarea data-plan="${k}" rows="${filas}" maxlength="2000" placeholder="${ej}">${plan(k)}</textarea></label>`;
function actividad(anio) {
  const a = {}; const mas = (d, n = 1) => { if (d?.startsWith(anio)) a[d] = (a[d] || 0) + n; };
  for (const t of lista('tareas')) mas(t.hecha);
  for (const x of lista('habitos')) for (let m = 1; m <= 12; m++) for (const [d, n] of Object.entries(E.datos.marcas?.[x.id + anio + String(m).padStart(2, '0')]?.d || {})) if (n >= (x.cantidad || 1)) mas(`${anio}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  return a;
}
function anioVista() {
  const A = String(ANIO()), H = hoy(), act = actividad(A), tope = Math.max(3, ...Object.values(act)), n = entre(`${A}-01-01`, H) + 1, largo = entre(`${A}-01-01`, `${+A + 1}-01-01`), lun = lunes(H), rev = E.datos.revisiones?.['s' + lun.replaceAll('-', '')] || {};
  const sem = lista('tareas').filter(t => t.hecha >= lun).length, gast = lista('movs').filter(m => m.tipo === 'gasto' && m.fecha >= lun && m.fecha <= H).reduce((s, m) => s + m.monto, 0), habOk = lista('habitos').reduce((s, x) => s + Array.from({ length: 7 }, (_, k) => sumar(lun, k)).filter(d => d <= H && cumplido(E.datos, x, d)).length, 0);
  const metasEn = (a, b) => ordenMetas().filter(m => m.limite >= a && m.limite <= b);
  return h`<header class="titular"><div><h1>Mi ${A}</h1><p class="tenue">${n < 1 ? n === 0 ? 'Empieza mañana. Hoy es buen día para planearlo' : `Faltan ${1 - n} días` : `Día ${n} de ${largo}`}</p></div><numero-puntos value="${Math.max(0, Math.min(largo, n))}/${largo}" aria-label="Día ${Math.max(0, n)} de ${largo}" style="height:46px"></numero-puntos></header>
  <section class="panel anio" role="img" aria-label="Actividad de cada día de ${A}">${MESES.map((m, k) => { const mes = `${A}-${String(k + 1).padStart(2, '0')}`; return h`<div class="mes"><span>${mayus(m.slice(0, 3))}</span>${Array.from({ length: diasDelMes(mes) }, (_, d) => { const f = `${mes}-${String(d + 1).padStart(2, '0')}`, v = act[f] || 0; return h`<i class="${f === H ? 'hoy' : ''}" style="--p:${v ? .3 + .7 * v / tope : 0}" data-tip="${corta(f)}: ${v ? `${v} ${v === 1 ? 'logro' : 'logros'}` : 'sin registros'}"></i>`; })}</div>`; })}<p class="tenue">Cada punto es un día. Brilla más con las tareas y hábitos que cumples.</p></section>
  <section class="lema">${campo(`a${A}`, `La frase de mi ${A}`, 'Por ejemplo: menos cosas, mejor hechas', 1)}</section>
  <section><header class="cab"><h2>Trimestres</h2></header><div class="trimestres">${[0, 1, 2, 3].map(q => { const a = `${A}-${String(q * 3 + 1).padStart(2, '0')}-01`, m = `${A}-${String(q * 3 + 3).padStart(2, '0')}`, ms = metasEn(a, `${m}-31`); return h`<div class="panel ${H >= a && H <= m + '-31' ? 'luz' : ''}"><h3>${mayus(MESES[q * 3])} a ${MESES[q * 3 + 2]}</h3>${campo(`q${A}${q + 1}`, 'En qué me enfoco', 'Una o dos cosas', 3)}${ms.length ? h`<ul class="mini-metas">${ms.map(x => { const p = avanceMeta(E.datos, x).p; return h`<li><a href="#/metas/${x.id}"><i class="pt" style="background:${area(x.area).c}"></i>${x.titulo}</a><b>${Math.round(p * 100)} %</b></li>`; })}</ul>` : ''}</div>`; })}</div></section>
  <section><header class="cab"><h2>Mes a mes</h2></header><div class="meses">${MESES.map((m, k) => { const mes = `${A}-${String(k + 1).padStart(2, '0')}`, d = mesDinero(E.datos, mes), t = lista('tareas').filter(x => x.hecha?.startsWith(mes)).length; return h`<div class="un-mes ${H.startsWith(mes) ? 'ahora' : ''}">${campo(`m${A}${String(k + 1).padStart(2, '0')}`, mayus(m), 'Lo importante de este mes')}<p class="tenue">${[t && plural(t, 'tarea') + ' hechas'.slice(0, t === 1 ? 6 : 7), (d.ingresos || d.gastos) && `${d.ingresos >= d.gastos ? 'Guardaste' : 'Gastaste de más'} ${dinero(Math.abs(d.ingresos - d.gastos), { redondo: true })}`].filter(Boolean).join('. ')}</p></div>`; })}</div></section>
  <section class="panel revision"><header class="cab"><h2>Revisión de la semana</h2><span class="tenue">${corta(lun)} al ${corta(sumar(lun, 6))}</span></header><div class="hechos"><div><b>${sem}</b>tareas hechas</div><div><b>${habOk}</b>hábitos cumplidos</div><div><b>${dinero(gast, { redondo: true })}</b>gastados</div></div>
    <div class="preguntas">${[['bien', '¿Qué salió bien?'], ['ajustar', '¿Qué cambiarías?'], ['foco', '¿Qué es lo más importante de la próxima semana?']].map(([k, q]) => h`<label class="libre"><span>${q}</span><textarea data-revision="${k}" data-sem="${lun}" rows="3" maxlength="3000">${rev[k] || ''}</textarea></label>`)}</div></section>`;
}
export const vistas = { metas: metasVista, habitos: habitosVista, anio: anioVista };
export const acciones = {
  sumarHabito: e => { const x = uno('habitos', e.dataset.id), n = marca(E.datos, x, e.dataset.d), c = x.cantidad || 1; marcar(x.id, e.dataset.d, n >= c ? 0 : n + 1); },
  verMeta: e => { location.hash = '#/metas/' + e.dataset.id; },
  pasoMeta: e => { const m = uno('metas', e.dataset.id), pasos = m.pasos.map((p, n) => n === +e.dataset.n ? { ...p, h: !p.h } : p); poner('metas', m.id, { pasos }); },
  cumplirMeta: e => { const m = uno('metas', e.dataset.id); poner('metas', m.id, { hecha: m.hecha ? null : hoy() }, m.hecha ? null : 'Meta cumplida'); },
};
