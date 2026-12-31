// Fechas como texto 'AAAA-MM-DD' en hora local. Nada de toISOString: cambiaría el día.
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const p2 = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const fecha = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d || 1, 12); };
export const hoy = () => iso(new Date());
export const sumar = (s, n) => { const d = fecha(s); d.setDate(d.getDate() + n); return iso(d); };
export const entre = (a, b) => Math.round((fecha(b) - fecha(a)) / 864e5);
export const diasDelMes = mes => { const [a, m] = mes.split('-').map(Number); return new Date(a, m, 0).getDate(); };
export const sumarMes = (mes, n) => { const [a, m] = mes.split('-').map(Number); const d = new Date(a, m - 1 + n, 1, 12); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}`; };
export const lunes = s => sumar(s, -((fecha(s).getDay() + 6) % 7));
export const mayus = s => s.charAt(0).toUpperCase() + s.slice(1);
export const nombreMes = mes => { const [a, m] = mes.split('-'); return `${mayus(MESES[m - 1])} ${a}`; };
export const corta = s => { const d = fecha(s); return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`; };
export const larga = s => { const d = fecha(s); return `${mayus(DIAS[d.getDay()])} ${d.getDate()} de ${MESES[d.getMonth()]}`; };
export function relativa(s, base = hoy()) {
  const n = entre(base, s);
  if (n === 0) return 'Hoy'; if (n === 1) return 'Mañana'; if (n === -1) return 'Ayer';
  if (n > 1 && n < 7) return mayus(DIAS[fecha(s).getDay()]);
  return corta(s);
}
/** Siguiente fecha de algo que se repite. `dia` conserva el 31 al pasar por meses cortos. */
export function siguiente(s, cada, dia) {
  if (cada === 'dia') return sumar(s, 1);
  if (cada === 'laborable') { let n = sumar(s, 1); while ([0, 6].includes(fecha(n).getDay())) n = sumar(n, 1); return n; }
  if (cada === 'semana') return sumar(s, 7);
  if (cada === 'quincena') return sumar(s, 14);
  const mes = sumarMes(s.slice(0, 7), cada === 'anio' ? 12 : 1);
  return `${mes}-${p2(Math.min(dia || +s.slice(8), diasDelMes(mes)))}`;
}
/** Fechas en las que cae algo entre dos días, incluidos. */
export function repeticiones(inicio, cada, desde, hasta, dia = +inicio.slice(8)) {
  const r = [];
  for (let f = inicio, i = 0; f <= hasta && i < 4000; i++) { if (f >= desde) r.push(f); if (!cada) break; f = siguiente(f, cada, dia); }
  return r;
}
export const CADA = { '': 'No se repite', dia: 'Cada día', laborable: 'De lunes a viernes', semana: 'Cada semana', quincena: 'Cada 2 semanas', mes: 'Cada mes', anio: 'Cada año' };
