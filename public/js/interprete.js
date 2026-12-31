// Convierte una frase en algo que se puede guardar: tarea, gasto, ingreso, nota, evento o meta.
import { hoy, sumar, fecha, iso, MESES } from './fechas.js';

const plano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** '1,250.50', '1250,5' y '1.250' → centavos */
export function aCentavos(v) {
  const s = String(v ?? '').replace(/[^\d.,-]/g, ''), p = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
  let e = s, f = '';
  if (p >= 0 && s.length - p - 1 <= 2) { e = s.slice(0, p); f = s.slice(p + 1); }
  const n = Math.abs(+e.replace(/[^\d]/g, '') || 0) * 100 + +((f + '00').slice(0, 2));
  return s.startsWith('-') ? -n : n;
}
export const PISTAS = {
  comida: 'almuerzo cena desayuno comida restaurante cafe mercado super supermercado pan menu pizza snack delivery',
  transporte: 'taxi uber bus pasaje gasolina combustible metro peaje estacionamiento moto',
  casa: 'alquiler renta muebles limpieza casa hipoteca',
  servicios: 'luz agua internet telefono celular gas cable recibo plan',
  salud: 'farmacia medico doctor dentista gimnasio gym pastillas medicina',
  educacion: 'curso libro universidad colegio clase clases taller',
  ocio: 'cine juego juegos salida fiesta concierto viaje bar',
  ropa: 'ropa zapatos zapatillas polo camisa',
  suscripciones: 'netflix spotify suscripcion hosting dominio icloud youtube',
};
export const PISTAS_INGRESO = { sueldo: 'sueldo salario planilla quincena', trabajos: 'cliente trabajo proyecto video edicion', ventas: 'venta vendi', inversiones: 'dividendo dividendos intereses trading' };
const categoria = (t, pistas) => { const w = plano(t).split(/[^a-z0-9]+/); return Object.keys(pistas).find(k => pistas[k].split(' ').some(x => w.includes(x))) || 'otros'; };

const SEMANA = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
/* (?<![a-z0-9]) hace de borde de palabra; \b fallaría con letras acentuadas del original */
const re = s => new RegExp(`(?<![a-z0-9])(?:${s})(?![a-z0-9])`);

export function interpretar(original, base = hoy()) {
  let t = original.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  const sacar = r => { const m = r.exec(plano(t)); if (!m) return null; t = (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim(); return m; };

  // Tipo
  let tipo = 'tarea', m;
  if ((m = sacar(/^(gasto|gaste|pague|compre)(?= .*\d)(?![a-z])/)) || (m = sacar(/^-(?= ?\d)/))) tipo = 'gasto';
  else if ((m = sacar(/^(ingreso|cobre|recibi|gane)(?= .*\d)(?![a-z])/)) || (m = sacar(/^\+(?= ?\d)/))) tipo = 'ingreso';
  else if (sacar(/^nota\b:?/)) return { tipo: 'nota', titulo: t };
  else if (sacar(/^meta\b:?/)) return { tipo: 'meta', titulo: t };
  else if (sacar(/^(evento|cita|reunion)\b:?/)) { tipo = 'evento'; if (!/^evento/.test(plano(original.trim()))) t = original.trim().split(/[\s:]/)[0] + ' ' + t; }

  // Repetición
  let cada = '', dia = null;
  if (tipo === 'tarea' || tipo === 'evento') {
    if (sacar(re('cada dia|todos los dias|diario'))) cada = 'dia';
    else if (sacar(re('cada semana|semanal'))) cada = 'semana';
    else if (sacar(re('cada mes|mensual'))) cada = 'mes';
    else if (sacar(re('cada ano|anual'))) cada = 'anio';
    else if ((m = sacar(re(`(?:cada|todos los) (${SEMANA.join('|')})`)))) { cada = 'semana'; dia = proximo(m[1], base); }
  }
  // Fecha
  if (!dia) {
    if (sacar(re('pasado manana'))) dia = sumar(base, 2);
    else if (sacar(re('(?:(?:para|de) )?manana')) && !/(?:por|de) la$/.test(plano(t))) dia = sumar(base, 1);
    else if (sacar(re('(?:para )?hoy'))) dia = base;
    else if (sacar(re('ayer'))) dia = sumar(base, -1);
    else if ((m = sacar(re('en (\\d{1,3}) (dias?|semanas?)')))) dia = sumar(base, m[1] * (m[2][0] === 's' ? 7 : 1));
    else if ((m = sacar(re(`(?:el )?(\\d{1,2}) de (${MESES.join('|')})(?: (?:de |del )?(\\d{4}))?`)))) dia = exacta(+m[1], MESES.indexOf(m[2]) + 1, m[3] && +m[3], base);
    else if ((m = sacar(re('(?:el )?(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}))?')))) dia = exacta(+m[1], +m[2], m[3] && +m[3], base);
    else if ((m = sacar(re(`(?:(?:el|este|proximo) )?(${SEMANA.join('|')})`)))) dia = proximo(m[1], base);
  }
  // Hora
  let hora = '';
  if ((m = /(?<![a-z0-9:])(?:a las? )?(\d{1,2})(?::(\d{2}))? ?(am|pm|a\.m\.|p\.m\.)(?![a-z])/.exec(plano(t)) || /(?<![a-z0-9:])(?:a las? )?(\d{1,2}):(\d{2})(?![\d:])/.exec(plano(t)) || /(?<![a-z0-9])a las? (\d{1,2})(?![\d:])/.exec(plano(t)))) {
    let h = +m[1]; const tarde = m[3]?.[0] === 'p';
    if (m[3]) h = h % 12 + (tarde ? 12 : 0);
    if (h < 24 && +(m[2] || 0) < 60 && tipo !== 'gasto' && tipo !== 'ingreso') { hora = `${String(h).padStart(2, '0')}:${m[2] || '00'}`; t = (t.slice(0, m.index) + t.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim(); }
  }
  if (hora && !dia) dia = base;

  if (tipo === 'gasto' || tipo === 'ingreso') {
    m = sacar(/(?:s\/\.? ?|\$ ?|€ ?)?(\d[\d.,]*\d|\d)(?: ?(?:soles|dolares|euros|pesos))?/);
    const monto = aCentavos(m?.[1]);
    const titulo = t.replace(/^(en|de|por|para) /i, '').trim();
    return { tipo, monto, titulo, fecha: dia || base, categoria: categoria(titulo, tipo === 'gasto' ? PISTAS : PISTAS_INGRESO) };
  }
  // Prioridad y proyecto
  let prioridad = 0;
  if ((m = sacar(/(?<!\S)!(alta|media|baja)(?!\S)/))) prioridad = { alta: 3, media: 2, baja: 1 }[m[1]];
  else if ((m = sacar(/(?<!\S)(!{1,3})(?!\S)/))) prioridad = m[1].length;
  let proyecto = '';
  const mp = /(?<!\S)#([\p{L}\p{N}_-]+)/u.exec(t);
  if (mp) { proyecto = mp[1].replaceAll('_', ' '); t = (t.slice(0, mp.index) + t.slice(mp.index + mp[0].length)).replace(/\s+/g, ' ').trim(); }
  t = t.replace(/ (el|para|a)$/i, '');
  if (tipo === 'evento') return { tipo, titulo: t, fecha: dia || base, hora, repetir: cada };
  return { tipo, titulo: t, fecha: dia || (cada ? base : ''), hora, repetir: cada, prioridad, proyecto };
}
function proximo(nombre, base) { const n = (SEMANA.indexOf(nombre) - fecha(base).getDay() + 7) % 7; return sumar(base, n || 7); }
function exacta(d, m, a, base) {
  const hacer = y => { const x = new Date(y, m - 1, d, 12); return x.getMonth() === m - 1 && x.getDate() === d ? iso(x) : null; };
  const y = +base.slice(0, 4), r = hacer(a || y);
  return !a && r && r < base ? hacer(y + 1) : r;
}
