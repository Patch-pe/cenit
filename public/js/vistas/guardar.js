// Notas, Archivos y Ajustes
import { E, h, i, $, lista, uno, poner, cambiar, op, nuevoId, plural, ajustes, MONEDAS, opciones, pedir, avisar, confirmar, refrescar, enviar, hayPendientes, olvidar, formulario, WEB } from '../nucleo.js';
import { enlace, seAbre, subirAqui } from '../navegador.js';
import { hoy, corta, iso } from '../fechas.js';
import { AREAS } from '../areas.js';
import { nombreCategoria } from '../fichas.js';
import { vacio } from './dia.js';

/* ---------- Notas ---------- */
const etiquetas = n => [...new Set((`${n.titulo} ${n.texto}`.match(/(?<!\S)#[\p{L}\p{N}_-]+/gu) || []).map(s => s.slice(1).toLowerCase()))];
function notasVista(sub) {
  const u = E.ui.notas ??= { buscar: '', etiqueta: '' }, todas = lista('notas').sort((a, b) => !!b.fijada - !!a.fijada || (b.editada || 0) - (a.editada || 0)), q = u.buscar.toLowerCase(), tags = [...new Set(todas.flatMap(etiquetas))].sort(); if (u.etiqueta && !tags.includes(u.etiqueta)) u.etiqueta = '';
  const l = todas.filter(n => (!q || `${n.titulo} ${n.texto}`.toLowerCase().includes(q)) && (!u.etiqueta || etiquetas(n).includes(u.etiqueta))), abierta = !!uno('notas', sub), n = uno('notas', sub) || l[0];
  return h`<header class="titular"><div><h1>Notas</h1></div><button class="btn pri" data-a="nota">${i('mas', 18)} Nueva nota</button></header>
  ${!todas.length ? vacio('Ideas, listas y apuntes: todo lo que no quieres olvidar.', 'nota', 'Escribir la primera') : h`<div class="notas ${abierta ? 'abierta' : ''}"><div class="indice"><label class="busca">${i('buscar', 18)}<input type="search" data-ui="notas.buscar" value="${u.buscar}" placeholder="Buscar" aria-label="Buscar notas"></label>${tags.length ? h`<div class="corre">${tags.map(t => h`<button class="chip boton" data-a="ui" data-v="notas.etiqueta" data-x="${u.etiqueta === t ? '' : t}" aria-pressed="${u.etiqueta === t}">#${t}</button>`)}</div>` : ''}
    <ul class="lista">${l.map(x => h`<li data-k="n-${x.id}"><a class="una-nota" href="#/notas/${x.id}" ${x.id === n?.id ? h`aria-current="true"` : ''}><b>${x.fijada ? i('pin', 14) : ''}${x.titulo || 'Sin título'}</b><span>${(x.texto || '').slice(0, 90) || 'Vacía'}</span><small>${x.editada ? corta(iso(new Date(x.editada))) : ''}</small></a></li>`)}</ul>${l.length ? '' : vacio('Nada coincide.')}</div>
    <div class="editor">${n ? h`<div class="fila"><a class="btn chico solo-movil" href="#/notas">${i('izq', 16)} Notas</a><span class="aire"></span><button class="btn chico" data-a="fijarNota" data-id="${n.id}" aria-pressed="${!!n.fijada}">${i('pin', 16)} ${n.fijada ? 'Fijada' : 'Fijar'}</button><button class="redondo" data-a="borrarNota" data-id="${n.id}" aria-label="Eliminar nota">${i('papelera', 18)}</button></div>
      <input class="t-nota" data-nota="titulo" data-id="${n.id}" value="${n.titulo || ''}" maxlength="200" placeholder="Título" aria-label="Título" data-k="nt-${n.id}"><textarea data-nota="texto" data-id="${n.id}" maxlength="40000" placeholder="Escribe aquí. Usa #etiquetas para encontrarla después." aria-label="Texto de la nota" data-k="nx-${n.id}">${n.texto || ''}</textarea>` : vacio('Elige una nota o crea una nueva.')}</div></div>`}`;
}

/* ---------- Archivos ---------- */
const COLOR = ['#4a6cf7', '#e5603a', '#0f9f7c', '#8f5cf0', '#d64580', '#c58a10'], IMG = /\.(png|jpe?g|webp|gif)$/i;
const peso = n => n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))} KB` : `${(n / 1e6).toFixed(1)} MB`;
const verArchivo = id => WEB ? enlace(id, refrescar) : 'api/archivos/' + id;
let subida = null; // { nombre, xhr }
function archivosVista(sub) {
  if (subida?.fin && !$('#subida')) subida = null; // ya terminó y saliste de la pantalla
  const todos = lista('archivos').sort((a, b) => (b.creado || '').localeCompare(a.creado || '')), cs = [...new Set(todos.map(a => a.carpeta || ''))].sort(), abierta = sub === undefined ? null : sub === 'sueltos' ? '' : sub, l = abierta === null ? todos : todos.filter(a => (a.carpeta || '') === abierta), tot = todos.reduce((s, a) => s + (a.tam || 0), 0);
  return h`<header class="titular"><div><h1>Archivos</h1><p class="tenue">${todos.length ? `${plural(todos.length, 'archivo')}, ${peso(tot)} de 500 MB` : 'Contratos, recibos, fotos y documentos, a mano'}</p></div><button class="btn pri" data-a="elegir">${i('subir', 18)} Subir archivos</button><input type="file" id="elige" multiple hidden></header>
  <div class="zona" data-zona>${subida ? h`<subida-progreso id="subida" data-fijo font="none" heading="${subida.nombre}" action-label="Subir otro"></subida-progreso>` : ''}
  ${todos.length ? h`<div class="carpetas">${cs.map((c, n) => { const x = todos.filter(a => (a.carpeta || '') === c); return h`<carpeta-archivos data-k="cp-${c}" data-carpeta="${c || 'sueltos'}" heading="${c || 'Sin carpeta'}" note="${plural(x.length, 'archivo')}" color="${COLOR[n % COLOR.length]}" images="${JSON.stringify(x.filter(a => IMG.test(a.nombre)).slice(0, 3).map(a => verArchivo(a.id)).filter(Boolean))}" ${abierta === c ? h`selected` : ''}></carpeta-archivos>`; })}</div>
    <section><header class="cab"><h2>${abierta === null ? 'Recientes' : abierta || 'Sin carpeta'}</h2>${abierta !== null ? h`<a href="#/archivos">Ver todos</a>` : ''}</header><ul class="lista">${l.slice(0, 200).map(a => h`<li class="suelto" data-k="f-${a.id}"><span class="cuad ${IMG.test(a.nombre) ? 'foto' : ''}">${IMG.test(a.nombre) ? h`<img src="${verArchivo(a.id)}" alt="" loading="lazy">` : a.nombre.split('.').pop().slice(0, 4).toUpperCase()}</span><a class="cuerpo" href="${verArchivo(a.id)}" ${WEB && !seAbre(a.nombre) ? h`download="${a.nombre}"` : h`target="_blank" rel="noopener"`}><b>${a.nombre}</b><span class="datos"><span>${peso(a.tam || 0)}</span><span>${a.creado ? corta(iso(new Date(a.creado))) : ''}</span></span></a><button class="redondo" data-a="archivo" data-id="${a.id}" aria-label="Opciones de ${a.nombre}">${i('puntos')}</button></li>`)}</ul></section>`
    : subida ? '' : h`<div class="sin-archivos"><carpeta-archivos empty heading="" note="" color="#4a6cf7"></carpeta-archivos>${vacio('Arrastra archivos aquí. Hasta 25 MB cada uno.', 'elegir', 'Elegir archivos')}</div>`}</div>`;
}
// La pantalla se dibuja en el siguiente cuadro; el tiempo límite cubre una pestaña en segundo plano
const dibujado = () => new Promise(ok => { requestAnimationFrame(() => requestAnimationFrame(ok)); setTimeout(ok, 400); });
export async function subirArchivos(archivos) {
  const l = [...archivos]; if (!l.length || (subida && !subida.fin)) return;
  if (hayPendientes()) await enviar();
  const [, , sub] = location.hash.split('/'), carpeta = sub && sub !== 'sueltos' ? decodeURIComponent(sub) : '';
  for (const f of l) {
    if (f.size > 25 * 1048576) { avisar(`«${f.name}» pasa de 25 MB`); continue; }
    subida = { nombre: f.name }; refrescar(); await dibujado(); const n = $('#subida') || {}; n.reset?.();
    const ok = WEB ? await subirAqui(f, carpeta).then(r => { (E.datos.archivos ??= {})[r.id] = r.d; E.rev = r.rev; return true; }, e => { avisar(e.message); return false; }) : await new Promise(fin => {
      const x = subida.xhr = new XMLHttpRequest(); x.open('POST', 'api/archivos'); x.setRequestHeader('X-Cenit', '1'); x.setRequestHeader('X-Nombre', encodeURIComponent(f.name)); x.setRequestHeader('X-Carpeta', encodeURIComponent(carpeta));
      x.upload.onprogress = e => n.progress?.(e.loaded, e.total);
      x.onload = () => { let r = {}; try { r = JSON.parse(x.responseText); } catch { /* sin detalle */ } if (x.status === 200) { (E.datos.archivos ??= {})[r.id] = r.d; E.rev = r.rev; fin(true); } else { avisar(r.error || 'No se pudo subir'); fin(false); } };
      x.onerror = () => fin(false); x.onabort = () => fin(null); x.send(f);
    });
    if (ok) { n.state = 'complete'; subida.fin = true; } else { if (ok === false) n.state = 'error'; subida.fin = true; if (ok === null) subida = null; }
    refrescar();
  }
}
document.addEventListener('pause', e => { if (e.target.id === 'subida') { e.preventDefault(); subida?.xhr?.abort(); } }, true);
document.addEventListener('action', e => { if (e.target.id === 'subida') $('#elige').click(); });
document.addEventListener('retry', e => { if (e.target.id === 'subida') { e.preventDefault(); $('#elige').click(); } }, true);
function fichaArchivo(id) {
  const a = uno('archivos', id); formulario({
    titulo: 'Archivo', campos: [{ n: 'nombre', etq: 'Nombre', valor: a.nombre, req: 1 }, { n: 'carpeta', etq: 'Carpeta', valor: a.carpeta, lista: [...new Set(lista('archivos').map(x => x.carpeta).filter(Boolean))], ej: 'Contratos, Recibos…' }],
    guardar: v => void poner('archivos', id, { nombre: v.nombre, carpeta: v.carpeta.slice(0, 60) }),
    borrar: () => confirmar('¿Eliminar el archivo?', `«${a.nombre}» se borra para siempre.`, 'Eliminar', async () => { try { await enviar(); const r = await pedir('api/archivos/' + id, undefined, 'DELETE'); delete E.datos.archivos[id]; E.rev = r.rev; refrescar(); } catch (e) { avisar(e.message); } }),
  });
}

/* ---------- Ajustes ---------- */
const hayAlgo = () => ['tareas', 'metas', 'movs', 'habitos', 'trabajos', 'notas', 'eventos', 'fijos'].some(c => Object.keys(E.datos[c] || {}).length), hayEjemplo = () => Object.values(E.datos).some(c => Object.values(c || {}).some(d => d.ej));
function ajustesVista() {
  const a = ajustes(), cta = Object.fromEntries(lista('cuentas').map(c => [c.id, c.nombre]));
  return h`<header class="titular"><div><h1>Ajustes</h1></div></header><div class="ajustes">
  <section class="panel"><h2>Sobre ti</h2><label class="campo"><span class="etq">Cómo te llamamos</span><input data-ajuste="nombre" value="${a.nombre}" maxlength="40"></label><label class="campo"><span class="etq">Moneda</span><select data-ajuste="moneda">${opciones(MONEDAS, a.moneda)}</select><small>Cambia cómo se muestran los montos. No los convierte.</small></label>${Object.keys(cta).length > 1 ? h`<label class="campo"><span class="etq">Cuenta de uso diario</span><select data-ajuste="cuenta">${opciones(cta, a.cuenta)}</select></label>` : ''}</section>
  <section class="panel"><h2>Tus datos</h2><p class="tenue">${WEB ? 'Están solo en este navegador. Descarga una copia cada cierto tiempo: si borras los datos de navegación, se pierden. La copia no incluye los archivos que subiste.' : 'Descarga una copia cuando quieras. No incluye los archivos que subiste.'}</p><div class="fila"><button class="btn" data-a="exportar">${i('bajar', 18)} Descargar copia</button><button class="btn" data-a="importar">${i('subir', 18)} Restaurar copia</button><button class="btn" data-a="csv">${i('bajar', 18)} Movimientos (CSV)</button></div><input type="file" id="restaura" accept="application/json,.json" hidden>
    ${hayEjemplo() ? h`<button class="btn" data-a="quitarEjemplo">Quitar los datos de ejemplo</button>` : hayAlgo() ? '' : h`<button class="btn" data-a="ponerEjemplo">Llenar con datos de ejemplo</button>`}</section>
  ${window.Notification && Notification.permission === 'default' ? h`<section class="panel"><h2>Avisos</h2><p class="tenue">Te avisamos a la hora de cada tarea mientras Cenit esté abierto.</p><div class="fila"><button class="btn" data-a="permitirAvisos">Activar avisos</button></div></section>` : ''}
  <section class="panel"><h2>${WEB ? 'Este navegador' : 'Sesión'}</h2><p class="tenue">${WEB ? 'Para pasar tus datos a otro equipo, descarga una copia aquí y restáurala allá.' : E.local ? 'La cuenta de esta computadora y la de Google se guardan por separado. Para pasar tus datos, descarga una copia aquí y restáurala en la otra.' : h`De Google solo guardamos tu nombre y un identificador. Lee nuestra <a href="privacidad">política de privacidad</a>.`}</p><div class="fila">${WEB ? '' : h`<button class="btn" data-a="salir">${i('salir', 18)} Cerrar sesión</button>`}<button class="btn peligro" data-a="eliminarCuenta">${WEB ? 'Borrar mis datos' : 'Eliminar mi cuenta'}</button></div></section></div>`;
}
const descargar = (nombre, texto, tipo) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: tipo })); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
/* Una celda que empieza con = + - @ se ejecutaría como fórmula al abrirla en Excel */
const celda = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s; return /[",\n;]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
export const vistas = { notas: notasVista, archivos: archivosVista, ajustes: ajustesVista };
export const acciones = {
  nota: () => { location.hash = '#/notas/' + poner('notas', null, { titulo: '', texto: '', editada: Date.now() }); setTimeout(() => $('.t-nota')?.focus(), 60); },
  fijarNota: e => poner('notas', e.dataset.id, { fijada: !uno('notas', e.dataset.id).fijada }), borrarNota: e => { location.hash = '#/notas'; poner('notas', e.dataset.id, null, 'Nota eliminada'); },
  elegir: () => $('#elige').click(), archivo: e => fichaArchivo(e.dataset.id),
  exportar: () => descargar(`cenit-${hoy()}.json`, JSON.stringify({ app: 'cenit', fecha: hoy(), datos: E.datos }, null, 1), 'application/json'),
  importar: () => $('#restaura').click(),
  csv: () => descargar(`movimientos-${hoy()}.csv`, '\ufeff' + [['Fecha', 'Tipo', 'Descripción', 'Categoría', 'Cuenta', 'Monto'], ...lista('movs').sort((a, b) => a.fecha.localeCompare(b.fecha)).map(m => [m.fecha, m.tipo, m.titulo, m.tipo === 'transferencia' ? '' : nombreCategoria(m.categoria, m.tipo), uno('cuentas', m.cuenta)?.nombre, ((m.tipo === 'gasto' ? -1 : 1) * m.monto / 100).toFixed(2)])].map(f => f.map(celda).join(',')).join('\r\n'), 'text/csv'),
  quitarEjemplo: () => cambiar(Object.entries(E.datos).flatMap(([c, o]) => Object.entries(o || {}).filter(([, d]) => d.ej).map(([id]) => op(c, id, null))), 'Datos de ejemplo eliminados'),
  ponerEjemplo: async () => { const { ejemplo } = await import('../ejemplo.js'); cambiar(ejemplo(), 'Datos de ejemplo listos'); location.hash = '#/hoy'; },
  eliminarCuenta: () => confirmar(WEB ? '¿Borrar tus datos?' : '¿Eliminar tu cuenta?', 'Se borran tus tareas, finanzas, notas y archivos. No se puede deshacer.', 'Eliminar para siempre', async () => { try { await pedir('api/eliminar-cuenta', {}); olvidar(); location.hash = ''; location.reload(); } catch (e) { avisar(e.message); } }),
};
export function restaurar(f) {
  if (!f) return; f.text().then(t => { const d = JSON.parse(t); if (d.app !== 'cenit' || typeof d.datos !== 'object') throw 0; confirmar('¿Restaurar esta copia?', `Reemplaza todo lo que hay ahora por la copia del ${corta(/^\d{4}-\d\d-\d\d$/.test(d.fecha) ? d.fecha : hoy())}.`, 'Restaurar', async () => { try { await enviar(); const r = await pedir('api/restaurar', { datos: d.datos }); E.datos = r.datos; E.rev = r.rev; refrescar(); avisar('Copia restaurada'); } catch (e) { avisar(e.message); } }); }).catch(() => avisar('Ese archivo no es una copia de Cenit.'));
}
