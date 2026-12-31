// Cuentas de dinero, hábitos y metas. Todo en centavos. Sin pantalla: se prueba con `npm test`.
import { hoy as hoyReal, sumar, entre, fecha, diasDelMes, siguiente } from './fechas.js';
const L = o => Object.entries(o || {}).map(([id, d]) => ({ id, ...d }));

export function saldo(D, id) {
  let s = D.cuentas?.[id]?.inicial || 0;
  for (const m of Object.values(D.movs || {})) {
    if (m.tipo === 'transferencia') { if (m.cuenta === id) s -= m.monto; if (m.destino === id) s += m.monto; }
    else if (m.cuenta === id) s += m.tipo === 'ingreso' ? m.monto : -m.monto;
  }
  return s;
}
export const saldoTotal = D => Object.keys(D.cuentas || {}).reduce((s, id) => s + saldo(D, id), 0);

/** Pagos y cobros fijos que faltan hasta el final del mes, incluidos los atrasados. */
export function pendientes(D, mes, tipo) {
  const fin = `${mes}-${diasDelMes(mes)}`, r = [];
  for (const f of L(D.fijos)) {
    if (f.pausado || (tipo && f.tipo !== tipo)) continue;
    for (let d = f.proxima, i = 0; d && d <= fin && i < 60; i++) { r.push({ ...f, fecha: d }); d = siguiente(d, f.cada || 'mes', f.dia); }
  }
  return r.sort((a, b) => a.fecha.localeCompare(b.fecha));
}
export function mesDinero(D, mes, hoy = hoyReal()) {
  let ingresos = 0, gastos = 0; const porCategoria = {}, porDia = Array(diasDelMes(mes)).fill(0);
  for (const m of Object.values(D.movs || {})) {
    if (!m.fecha?.startsWith(mes)) continue;
    if (m.tipo === 'ingreso') ingresos += m.monto;
    if (m.tipo === 'gasto') { gastos += m.monto; porCategoria[m.categoria || 'otros'] = (porCategoria[m.categoria || 'otros'] || 0) + m.monto; porDia[+m.fecha.slice(8) - 1] += m.monto; }
  }
  const actual = hoy.startsWith(mes), presupuesto = Object.values(D.presupuestos || {}).reduce((s, p) => s + p.monto, 0);
  const porPagar = actual ? pendientes(D, mes, 'gasto').reduce((s, f) => s + f.monto, 0) : 0;
  const base = ingresos || presupuesto, quedan = actual ? diasDelMes(mes) - +hoy.slice(8) + 1 : 0;
  const libre = base - gastos - porPagar;
  return { ingresos, gastos, porCategoria, porDia, porPagar, libre, quedan, diario: quedan && base ? Math.floor(libre / quedan) : null, base: ingresos ? 'ingresos' : presupuesto ? 'presupuesto' : null };
}
export const cobrado = (D, id) => Object.values(D.movs || {}).reduce((s, m) => s + (m.trabajo === id && m.tipo === 'ingreso' ? m.monto : 0), 0);

export function avanceMeta(D, m, hoy = hoyReal()) {
  let p = 0, actual = m.actual || 0;
  if (m.tipo === 'pasos') { const n = m.pasos?.length || 0; actual = (m.pasos || []).filter(x => x.h).length; p = n ? actual / n : m.hecha ? 1 : 0; }
  else {
    if (m.tipo === 'ahorro' && m.cuenta && D.cuentas?.[m.cuenta]) actual = saldo(D, m.cuenta);
    const desde = m.desde || 0, tramo = (m.objetivo || 0) - desde; p = tramo ? (actual - desde) / tramo : 0;
  }
  p = Math.max(0, Math.min(1, p));
  let tiempo = null;
  if (m.limite && m.inicio && m.limite > m.inicio) tiempo = Math.max(0, Math.min(1, entre(m.inicio, hoy) / entre(m.inicio, m.limite)));
  return { p, actual, tiempo, dias: m.limite ? entre(hoy, m.limite) : null };
}

const toca = (h, d) => !h.dias?.length || h.dias.includes(fecha(d).getDay());
export const tocaHabito = toca;
export const marca = (D, h, d) => D.marcas?.[h.id + d.slice(0, 4) + d.slice(5, 7)]?.d?.[+d.slice(8)] || 0;
export const cumplido = (D, h, d) => marca(D, h, d) >= (h.cantidad || 1);
/** Días seguidos cumplidos, contando solo los que tocan. Hoy no rompe la racha si aún falta. */
export function racha(D, h, hoy = hoyReal()) {
  let n = 0, d = hoy;
  if (!cumplido(D, h, d)) d = sumar(d, -1);
  for (let i = 0; i < 1500; i++, d = sumar(d, -1)) { if (!toca(h, d)) continue; if (!cumplido(D, h, d)) break; n++; }
  return n;
}
