// Caja para escribir o dictar cualquier cosa. Muestra lo que entendió antes de guardar.
import { h, i, $, dinero, poner, avisar } from './nucleo.js';
import { interpretar } from './interprete.js';
import { relativa, CADA, hoy, mayus } from './fechas.js';
import { nombreCategoria, guardarMov, fichaMeta, PRIORIDAD } from './fichas.js';

const NOMBRE = { tarea: 'Tarea', gasto: 'Gasto', ingreso: 'Ingreso', nota: 'Nota', evento: 'Evento', meta: 'Meta' };
const Voz = window.SpeechRecognition || window.webkitSpeechRecognition;
export const captura = id => h`<form class="captura" data-fijo data-k="cap-${id}" data-captura>
  <textarea rows="2" maxlength="400" aria-label="Escribe una tarea, un gasto o una idea" placeholder="Escribe como hablas: gasto 25 almuerzo, llamar a Luis mañana 6pm…"></textarea>
  <div class="oye" hidden><figura-luz shape="bars" color="#ffae3b"></figura-luz><span>Te escucho…</span></div>
  <div class="pie"><div class="entendido" aria-live="polite"></div>
    ${Voz ? h`<button type="button" class="redondo" data-voz aria-label="Dictar">${i('micro')}</button>` : ''}
    <button class="btn pri" disabled>Guardar</button></div></form>`;

const fichas = r => [NOMBRE[r.tipo], r.monto ? dinero(r.monto) : r.tipo === 'gasto' || r.tipo === 'ingreso' ? 'Falta el monto' : '', r.categoria && nombreCategoria(r.categoria, r.tipo), r.fecha && relativa(r.fecha), r.hora, r.repetir && CADA[r.repetir], r.prioridad && `Prioridad ${PRIORIDAD[r.prioridad].toLowerCase()}`, r.proyecto && `#${r.proyecto}`].filter(Boolean);
export function mirar(f) {
  const r = interpretar($('textarea', f).value), b = $('.pri', f), listo = r && (r.tipo === 'gasto' || r.tipo === 'ingreso' ? r.monto > 0 : r.titulo);
  $('.entendido', f).innerHTML = String(h`${r ? fichas(r).map((t, n) => h`<span class="chip ${n ? '' : 'on'}">${t}</span>`) : ''}`);
  b.disabled = !listo; b.textContent = r ? `Guardar ${NOMBRE[r.tipo].toLowerCase()}` : 'Guardar'; return listo ? r : null;
}
export function guardar(f) {
  const r = mirar(f); if (!r) return false;
  const { tipo, ...d } = r; d.titulo = mayus(d.titulo || '');
  if (tipo === 'tarea') poner('tareas', null, { ...d, creada: hoy() }, d.fecha ? `Tarea guardada para ${relativa(d.fecha).toLowerCase()}` : 'Tarea guardada');
  else if (tipo === 'evento') poner('eventos', null, d, `Evento guardado: ${relativa(d.fecha).toLowerCase()}`);
  else if (tipo === 'nota') poner('notas', null, { titulo: d.titulo.slice(0, 120), texto: d.titulo.length > 120 ? d.titulo : '', editada: Date.now() }, 'Nota guardada');
  else if (tipo === 'meta') fichaMeta(null, { titulo: d.titulo });
  else guardarMov({ tipo, monto: d.monto, fecha: d.fecha, titulo: d.titulo, categoria: d.categoria });
  $('textarea', f).value = ''; mirar(f); return true;
}
let oyendo = null;
export function dictar(f) {
  if (oyendo) return oyendo.stop();
  const v = new Voz(), t = $('textarea', f), antes = t.value ? t.value + ' ' : ''; oyendo = v;
  v.lang = 'es-PE'; v.interimResults = true; $('.oye', f).hidden = false; t.hidden = true;
  v.onresult = e => { t.value = antes + [...e.results].map(r => r[0].transcript).join(''); $('.oye span', f).textContent = t.value; mirar(f); };
  v.onerror = e => { if (e.error === 'not-allowed') avisar('El navegador no tiene permiso para usar el micrófono.'); else if (e.error !== 'aborted' && e.error !== 'no-speech') avisar('No se pudo dictar. Escríbelo aquí.'); };
  v.onend = () => { oyendo = null; $('.oye', f).hidden = true; $('.oye span', f).textContent = 'Te escucho…'; t.hidden = false; t.focus(); mirar(f); };
  try { v.start(); } catch { v.onend(); }
}
