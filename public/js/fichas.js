// Formularios y acciones de cada tipo de dato. Los usan todas las pantallas.
import { E, h, i, lista, uno, poner, cambiar, op, nuevoId, formulario, confirmar, avisar, dinero, ajustes, plural } from './nucleo.js';
import { hoy, sumar, siguiente, repeticiones, CADA, relativa } from './fechas.js';
import { aCentavos } from './interprete.js';
import { cobrado, avanceMeta } from './calculos.js';
import { AREAS } from './areas.js';

export const GASTOS = { comida: 'Comida', transporte: 'Transporte', casa: 'Casa', servicios: 'Servicios', salud: 'Salud', educacion: 'Educación', ocio: 'Ocio', ropa: 'Ropa', suscripciones: 'Suscripciones', otros: 'Otros' };
export const INGRESOS = { sueldo: 'Sueldo', trabajos: 'Trabajos', ventas: 'Ventas', inversiones: 'Inversiones', otros: 'Otros' };
export const categoriasDe = t => ({ ...(t === 'ingreso' ? INGRESOS : GASTOS), ...Object.fromEntries(lista('categorias').filter(c => c.tipo === t).map(c => [c.id, c.nombre])) });
export const nombreCategoria = (c, t = 'gasto') => categoriasDe(t)[c] || 'Otros';
export const iconoCategoria = c => ({ ...GASTOS, ...INGRESOS })[c] ? c : 'otros';
export const PRIORIDAD = { 0: 'Normal', 1: 'Baja', 2: 'Media', 3: 'Alta' };
export const ESTADOS = { propuesta: 'Propuesta', curso: 'En curso', revision: 'En revisión', entregado: 'Entregado' };
export const CUENTAS = { efectivo: 'Efectivo', banco: 'Banco', ahorro: 'Ahorro', tarjeta: 'Tarjeta de crédito', inversion: 'Inversión' };

const form = o => formulario({ aCentavos, ...o });
const pasosDe = (texto, antes = []) => texto.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 200).map(t => ({ t: t.slice(0, 300), h: !!antes.find(x => x.t === t)?.h }));
const enTexto = p => (p || []).map(x => x.t).join('\n');
const conVacio = (o, t) => [['', t], ...Object.entries(o)];
const porNombre = (c, k = 'nombre') => Object.fromEntries(lista(c).map(x => [x.id, x[k]]));

/* ---------- Tareas ---------- */
export const proyectos = () => [...new Set(lista('tareas').map(t => t.proyecto).filter(Boolean))].sort((a, b) => a.localeCompare(b));
export function fichaTarea(id, base = {}) {
  const t = id ? uno('tareas', id) : { fecha: '', prioridad: 0, ...base }; if (!t) return;
  form({
    titulo: id ? 'Editar tarea' : 'Nueva tarea', campos: [
      { n: 'titulo', etq: 'Qué hay que hacer', valor: t.titulo, req: 1 },
      { n: 'fecha', etq: 'Fecha', tipo: 'fecha', valor: t.fecha, medio: 1 }, { n: 'hora', etq: 'Hora', tipo: 'hora', valor: t.hora, medio: 1 },
      { n: 'prioridad', etq: 'Prioridad', tipo: 'fichas', op: PRIORIDAD, valor: t.prioridad || 0 },
      { n: 'repetir', etq: 'Repetir', tipo: 'select', op: CADA, valor: t.repetir, medio: 1 },
      { n: 'proyecto', etq: 'Proyecto', valor: t.proyecto, lista: proyectos(), medio: 1, ej: 'Casa, Estudios…' },
      ...(lista('metas').length ? [{ n: 'meta', etq: 'Acerca a la meta', tipo: 'select', op: conVacio(porNombre('metas', 'titulo'), 'Ninguna'), valor: t.meta, medio: 1 }] : []),
      ...(lista('trabajos').length ? [{ n: 'trabajo', etq: 'Trabajo', tipo: 'select', op: conVacio(porNombre('trabajos'), 'Ninguno'), valor: t.trabajo, medio: 1 }] : []),
      { n: 'pasos', etq: 'Pasos', tipo: 'area', valor: enTexto(t.pasos), ej: 'Uno por línea' }, { n: 'nota', etq: 'Nota', tipo: 'area', valor: t.nota, filas: 2 },
    ],
    guardar: v => { if (v.repetir && !v.fecha) v.fecha = hoy(); poner('tareas', id, { creada: hoy(), ...v, prioridad: +v.prioridad, pasos: pasosDe(v.pasos, t.pasos) }, id ? null : 'Tarea guardada'); },
    borrar: id && (() => poner('tareas', id, null, 'Tarea eliminada')),
  });
}
export function completar(id) {
  const t = uno('tareas', id); if (!t) return;
  if (t.hecha) return cambiar([op('tareas', id, { hecha: null })]);
  const ops = [op('tareas', id, { hecha: hoy(), haciendo: false })];
  if (t.repetir) {
    let f = t.fecha || hoy(); const dia = t.dia || +f.slice(8);
    do f = siguiente(f, t.repetir, dia); while (f <= hoy());
    ops.push({ c: 'tareas', id: nuevoId(), d: { ...E.datos.tareas[id], hecha: null, haciendo: false, fecha: f, dia, min: 0, pasos: (t.pasos || []).map(p => ({ ...p, h: false })) } });
  }
  cambiar(ops, t.repetir ? `Hecha. Vuelve el ${relativa(ops[1].d.fecha).toLowerCase()}` : 'Tarea hecha');
}

/* ---------- Eventos ---------- */
export function fichaEvento(id, base = {}) {
  const e = id ? uno('eventos', id) : { fecha: hoy(), ...base }; if (!e) return;
  form({
    titulo: id ? 'Editar evento' : 'Nuevo evento', campos: [
      { n: 'titulo', etq: 'Evento', valor: e.titulo, req: 1, ej: 'Cumpleaños, cita, reunión…' }, { n: 'fecha', etq: 'Fecha', tipo: 'fecha', valor: e.fecha, req: 1 },
      { n: 'hora', etq: 'Empieza', tipo: 'hora', valor: e.hora, medio: 1 }, { n: 'fin', etq: 'Termina', tipo: 'hora', valor: e.fin, medio: 1 },
      { n: 'repetir', etq: 'Repetir', tipo: 'select', op: CADA, valor: e.repetir, medio: 1 }, { n: 'lugar', etq: 'Lugar', valor: e.lugar, medio: 1 }, { n: 'nota', etq: 'Nota', tipo: 'area', valor: e.nota, filas: 2 }],
    guardar: v => void poner('eventos', id, v, id ? null : 'Evento guardado'), borrar: id && (() => poner('eventos', id, null, 'Evento eliminado')),
  });
}
/** Todo lo que cae entre dos fechas: Map fecha → elementos ordenados por hora. */
export function agenda(desde, hasta) {
  const m = new Map(), pon = (f, x) => { if (f >= desde && f <= hasta) m.set(f, [...(m.get(f) || []), x]); };
  for (const t of lista('tareas')) if (t.fecha) pon(t.fecha, { a: 'tarea', id: t.id, t: t.titulo, hora: t.hora, hecho: !!t.hecha, tipo: 'Tarea' });
  for (const e of lista('eventos')) for (const f of repeticiones(e.fecha, e.repetir, desde, hasta)) pon(f, { a: 'evento', id: e.id, t: e.titulo, hora: e.hora, tipo: 'Evento' });
  for (const p of lista('fijos')) if (!p.pausado) for (const f of repeticiones(p.proxima, p.cada || 'mes', desde, hasta, p.dia)) pon(f, { a: 'fijo', id: p.id, t: p.nombre, monto: p.monto, ingreso: p.tipo === 'ingreso', tipo: p.tipo === 'ingreso' ? 'Cobro' : 'Pago' });
  for (const g of lista('metas')) if (g.limite && !g.hecha) pon(g.limite, { a: 'meta', id: g.id, t: g.titulo, tipo: 'Meta' });
  for (const w of lista('trabajos')) if (w.entrega && w.estado !== 'entregado') pon(w.entrega, { a: 'trabajo', id: w.id, t: w.nombre, tipo: 'Entrega' });
  for (const v of m.values()) v.sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99'));
  return m;
}

/* ---------- Dinero ---------- */
/** Devuelve [id de la cuenta habitual, operaciones para crearla si no hay ninguna]. */
export function cuentaBase() {
  const c = lista('cuentas'); if (c.length) return [uno('cuentas', ajustes().cuenta)?.id || c[0].id, []];
  return ['efectivo', [{ c: 'cuentas', id: 'efectivo', d: { nombre: 'Efectivo', tipo: 'efectivo', inicial: 0 } }]];
}
export function fichaMov(id, base = {}) {
  const [cta, crear] = cuentaBase(), m = id ? uno('movs', id) : { tipo: 'gasto', fecha: hoy(), cuenta: cta, ...base }; if (!m) return;
  const cuentas = crear.length ? { efectivo: 'Efectivo' } : porNombre('cuentas'), varias = Object.keys(cuentas).length > 1;
  form({
    titulo: id ? 'Editar movimiento' : 'Nuevo movimiento', campos: [
      { n: 'tipo', etq: 'Tipo', tipo: 'fichas', op: { gasto: 'Gasto', ingreso: 'Ingreso', ...(varias ? { transferencia: 'Entre mis cuentas' } : {}) }, valor: m.tipo },
      { n: 'monto', etq: 'Monto', tipo: 'monto', valor: m.monto, req: 1, medio: 1 }, { n: 'fecha', etq: 'Fecha', tipo: 'fecha', valor: m.fecha, req: 1, medio: 1 },
      { n: 'titulo', etq: 'Descripción', valor: m.titulo, ej: 'Almuerzo, taxi, cliente…' },
      { n: 'cg', etq: 'Categoría', tipo: 'select', op: categoriasDe('gasto'), valor: m.categoria, si: v => v.tipo === 'gasto', medio: 1 }, { n: 'ci', etq: 'Categoría', tipo: 'select', op: categoriasDe('ingreso'), valor: m.categoria, si: v => v.tipo === 'ingreso', medio: 1 },
      { n: 'cuenta', etq: 'Cuenta', tipo: 'select', op: cuentas, valor: m.cuenta, medio: 1 }, { n: 'destino', etq: 'Hacia', tipo: 'select', op: cuentas, valor: m.destino, si: v => v.tipo === 'transferencia', medio: 1 },
      ...(lista('trabajos').length ? [{ n: 'trabajo', etq: 'Cobro del trabajo', tipo: 'select', op: conVacio(porNombre('trabajos'), 'Ninguno'), valor: m.trabajo, si: v => v.tipo === 'ingreso' }] : [])],
    guardar: v => {
      if (v.monto <= 0) return 'El monto tiene que ser mayor que cero.';
      if (v.tipo === 'transferencia' && v.cuenta === v.destino) return 'Elige dos cuentas distintas.';
      const d = { tipo: v.tipo, monto: v.monto, fecha: v.fecha, titulo: v.titulo, categoria: v.tipo === 'gasto' ? v.cg : v.tipo === 'ingreso' ? v.ci : '', cuenta: v.cuenta, destino: v.tipo === 'transferencia' ? v.destino : '', trabajo: v.tipo === 'ingreso' ? v.trabajo || '' : '' };
      cambiar([...crear, op('movs', id || nuevoId(), d)], id ? null : `${{ gasto: 'Gasto', ingreso: 'Ingreso', transferencia: 'Traslado' }[v.tipo]} de ${dinero(v.monto)} guardado`);
    },
    borrar: id && (() => poner('movs', id, null, 'Movimiento eliminado')),
  });
}
export function guardarMov(d) { const [cuenta, crear] = cuentaBase(); cambiar([...crear, { c: 'movs', id: nuevoId(), d: { cuenta, destino: '', trabajo: '', ...d } }], `${d.tipo === 'gasto' ? 'Gasto' : 'Ingreso'} de ${dinero(d.monto)} guardado`); }
export function fichaCuenta(id) {
  const c = id ? uno('cuentas', id) : { tipo: 'banco' }, n = id ? lista('movs').filter(m => m.cuenta === id || m.destino === id) : [];
  form({
    titulo: id ? 'Editar cuenta' : 'Nueva cuenta', campos: [{ n: 'nombre', etq: 'Nombre', valor: c.nombre, req: 1, ej: 'Billetera, ahorro…' }, { n: 'tipo', etq: 'Tipo', tipo: 'select', op: CUENTAS, valor: c.tipo, medio: 1 },
      { n: 'inicial', etq: 'Saldo al empezar', tipo: 'monto', valor: c.inicial, medio: 1, ayuda: 'En una tarjeta, escribe lo que debes con signo menos.' }],
    guardar: v => void poner('cuentas', id, v),
    borrar: id && (() => confirmar('¿Eliminar la cuenta?', n.length ? `También se eliminan sus ${plural(n.length, 'movimiento')}.` : 'No tiene movimientos.', 'Eliminar', () => cambiar([op('cuentas', id, null), ...n.map(m => op('movs', m.id, null))], 'Cuenta eliminada'))),
  });
}
export function fichaFijo(id, base = {}) {
  const f = id ? uno('fijos', id) : { tipo: 'gasto', cada: 'mes', proxima: hoy(), categoria: 'servicios', ...base }; if (!f) return;
  form({
    titulo: id ? 'Editar pago fijo' : 'Nuevo pago fijo', campos: [
      { n: 'tipo', etq: 'Tipo', tipo: 'fichas', op: { gasto: 'Pago', ingreso: 'Cobro' }, valor: f.tipo }, { n: 'nombre', etq: 'Nombre', valor: f.nombre, req: 1, ej: 'Internet, alquiler, sueldo…' },
      { n: 'monto', etq: 'Monto', tipo: 'monto', valor: f.monto, req: 1, medio: 1 }, { n: 'proxima', etq: 'Próxima fecha', tipo: 'fecha', valor: f.proxima, req: 1, medio: 1 },
      { n: 'cada', etq: 'Se repite', tipo: 'select', op: { semana: CADA.semana, quincena: CADA.quincena, mes: CADA.mes, anio: CADA.anio }, valor: f.cada, medio: 1 },
      { n: 'cg', etq: 'Categoría', tipo: 'select', op: categoriasDe('gasto'), valor: f.categoria, si: v => v.tipo === 'gasto', medio: 1 }, { n: 'ci', etq: 'Categoría', tipo: 'select', op: categoriasDe('ingreso'), valor: f.categoria, si: v => v.tipo === 'ingreso', medio: 1 }],
    guardar: ({ cg, ci, ...v }) => v.monto > 0 ? void poner('fijos', id, { ...v, dia: +v.proxima.slice(8), categoria: v.tipo === 'gasto' ? cg : ci }) : 'El monto tiene que ser mayor que cero.',
    borrar: id && (() => poner('fijos', id, null, 'Pago fijo eliminado')),
  });
}
export function pagarFijo(id) {
  const f = uno('fijos', id), [cuenta, crear] = cuentaBase(); if (!f) return;
  cambiar([...crear, { c: 'movs', id: nuevoId(), d: { tipo: f.tipo, monto: f.monto, fecha: hoy(), titulo: f.nombre, categoria: f.categoria, cuenta, destino: '', trabajo: '', fijo: id } }, op('fijos', id, { proxima: siguiente(f.proxima, f.cada || 'mes', f.dia) })], `${f.nombre}: ${f.tipo === 'ingreso' ? 'cobrado' : 'pagado'}`);
}
export function fichaPresupuesto(cat) {
  const o = categoriasDe('gasto'); form({
    titulo: cat ? `Límite de ${o[cat]}` : 'Límite mensual', campos: [...(cat ? [] : [{ n: 'cat', etq: 'Categoría', tipo: 'select', op: o }]), { n: 'monto', etq: 'Máximo al mes', tipo: 'monto', valor: E.datos.presupuestos?.[cat]?.monto, req: 1 }],
    guardar: v => void poner('presupuestos', cat || v.cat, { monto: v.monto }), borrar: cat && E.datos.presupuestos?.[cat] && (() => poner('presupuestos', cat, null, 'Límite eliminado')),
  });
}
export function fichaCategoria() { form({ titulo: 'Nueva categoría', campos: [{ n: 'tipo', etq: 'Para', tipo: 'fichas', op: { gasto: 'Gastos', ingreso: 'Ingresos' }, valor: 'gasto' }, { n: 'nombre', etq: 'Nombre', req: 1 }], guardar: v => void poner('categorias', null, v, 'Categoría creada') }); }
export function fichaDeuda(id) {
  const d = id ? uno('deudas', id) : { tipo: 'debo' };
  form({
    titulo: id ? 'Editar deuda' : 'Nueva deuda', campos: [{ n: 'tipo', etq: 'Tipo', tipo: 'fichas', op: { debo: 'Yo debo', deben: 'Me deben' }, valor: d.tipo }, { n: 'nombre', etq: 'Con quién o de qué', valor: d.nombre, req: 1 },
      { n: 'total', etq: 'Total', tipo: 'monto', valor: d.total, req: 1, medio: 1 }, { n: 'pagado', etq: 'Ya pagado', tipo: 'monto', valor: d.pagado, medio: 1 }, { n: 'vence', etq: 'Vence', tipo: 'fecha', valor: d.vence }],
    guardar: v => v.pagado > v.total ? 'Lo pagado no puede pasar del total.' : void poner('deudas', id, v), borrar: id && (() => poner('deudas', id, null, 'Deuda eliminada')),
  });
}
export function abonar(id) {
  const d = uno('deudas', id), falta = d.total - (d.pagado || 0);
  form({
    titulo: d.tipo === 'debo' ? `Pagar a ${d.nombre}` : `Cobro de ${d.nombre}`, campos: [{ n: 'monto', etq: 'Monto', tipo: 'monto', valor: falta, req: 1, ayuda: `Faltan ${dinero(falta)}. Se anota también en tus movimientos.` }],
    guardar: v => {
      if (v.monto <= 0 || v.monto > falta) return `Escribe un monto entre ${dinero(1)} y ${dinero(falta)}.`;
      const [cuenta, crear] = cuentaBase();
      cambiar([...crear, op('deudas', id, { pagado: (d.pagado || 0) + v.monto }), { c: 'movs', id: nuevoId(), d: { tipo: d.tipo === 'debo' ? 'gasto' : 'ingreso', monto: v.monto, fecha: hoy(), titulo: d.nombre, categoria: 'otros', cuenta, destino: '', trabajo: '' } }], 'Abono guardado');
    },
  });
}

/* ---------- Metas ---------- */
const areas = Object.fromEntries(Object.entries(AREAS).map(([k, a]) => [k, a.t]));
export const valorMeta = (m, n) => m.tipo === 'ahorro' ? dinero(n) : `${numeroBonito(n)}${m.unidad ? ' ' + m.unidad : ''}`;
const numeroBonito = n => new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 }).format(n || 0);
export function fichaMeta(id, base = {}) {
  const anio = Math.max(2027, new Date().getFullYear());
  const m = id ? uno('metas', id) : { area: 'personal', tipo: 'pasos', inicio: hoy() < `${anio}-01-01` ? `${anio}-01-01` : hoy(), limite: `${anio}-12-31`, ...base }; if (!m) return;
  const cta = porNombre('cuentas');
  form({
    titulo: id ? 'Editar meta' : 'Nueva meta', campos: [
      { n: 'titulo', etq: 'Qué quieres lograr', valor: m.titulo, req: 1, ej: 'Correr 10 km, ahorrar para un viaje…' }, { n: 'area', etq: 'Área', tipo: 'fichas', op: areas, valor: m.area },
      { n: 'tipo', etq: 'Cómo se mide', tipo: 'fichas', op: { pasos: 'Por pasos', numero: 'Con un número', ahorro: 'Con dinero' }, valor: m.tipo },
      { n: 'pasos', etq: 'Pasos', tipo: 'area', valor: enTexto(m.pasos), filas: 4, ej: 'Uno por línea', si: v => v.tipo === 'pasos' },
      { n: 'an', etq: 'Vas en', tipo: 'numero', valor: m.tipo === 'numero' ? m.actual || 0 : 0, si: v => v.tipo === 'numero', medio: 1 }, { n: 'on', etq: 'Quieres llegar a', tipo: 'numero', valor: m.tipo === 'numero' ? m.objetivo : '', si: v => v.tipo === 'numero', req: 1, medio: 1 },
      { n: 'unidad', etq: 'Unidad', valor: m.unidad, ej: 'km, libros, kilos…', si: v => v.tipo === 'numero' },
      ...(Object.keys(cta).length ? [{ n: 'cuenta', etq: 'Seguir el saldo de', tipo: 'select', op: conVacio(cta, 'Ninguna: lo anoto yo'), valor: m.cuenta, si: v => v.tipo === 'ahorro' }] : []),
      { n: 'am', etq: 'Ya tienes', tipo: 'monto', valor: m.tipo === 'ahorro' ? m.actual : 0, si: v => v.tipo === 'ahorro' && !v.cuenta, medio: 1 }, { n: 'om', etq: 'Quieres juntar', tipo: 'monto', valor: m.tipo === 'ahorro' ? m.objetivo : 0, si: v => v.tipo === 'ahorro', req: 1, medio: 1 },
      { n: 'inicio', etq: 'Empieza', tipo: 'fecha', valor: m.inicio, medio: 1 }, { n: 'limite', etq: 'Fecha límite', tipo: 'fecha', valor: m.limite, medio: 1 }, { n: 'porque', etq: 'Por qué te importa', tipo: 'area', valor: m.porque, filas: 2 }],
    guardar: v => {
      if (v.limite && v.inicio && v.limite <= v.inicio) return 'La fecha límite tiene que ser posterior al inicio.';
      const d = { titulo: v.titulo, area: v.area, tipo: v.tipo, porque: v.porque, inicio: v.inicio, limite: v.limite, pasos: v.tipo === 'pasos' ? pasosDe(v.pasos, m.pasos) : [], unidad: v.unidad, cuenta: v.tipo === 'ahorro' ? v.cuenta || '' : '', actual: v.tipo === 'ahorro' ? v.am : v.an, objetivo: v.tipo === 'ahorro' ? v.om : v.on };
      if (v.tipo === 'numero') d.desde = m.tipo === 'numero' ? m.desde ?? 0 : d.actual > d.objetivo ? d.actual : 0; else d.desde = 0;
      poner('metas', id, d, id ? null : 'Meta creada');
    },
    borrar: id && (() => poner('metas', id, null, 'Meta eliminada')),
  });
}
export function avanzarMeta(id) {
  const m = uno('metas', id), { actual } = avanceMeta(E.datos, m), din = m.tipo === 'ahorro';
  form({
    titulo: m.titulo, campos: [{ n: 'v', etq: din ? 'Cuánto sumas hoy' : 'En cuánto vas ahora', tipo: din ? 'monto' : 'numero', valor: din ? '' : actual, req: 1, ayuda: `Vas en ${valorMeta(m, actual)} de ${valorMeta(m, m.objetivo)}.` }],
    guardar: v => void poner('metas', id, { actual: din ? actual + v.v : v.v }, 'Avance guardado'),
  });
}

/* ---------- Trabajos ---------- */
export function fichaTrabajo(id, base = {}) {
  const t = id ? uno('trabajos', id) : { estado: 'propuesta', ...base }; if (!t) return;
  form({
    titulo: id ? 'Editar trabajo' : 'Nuevo trabajo', campos: [{ n: 'nombre', etq: 'Trabajo', valor: t.nombre, req: 1, ej: 'Edición de video, página web…' }, { n: 'cliente', etq: 'Cliente', valor: t.cliente, lista: [...new Set(lista('trabajos').map(x => x.cliente).filter(Boolean))], medio: 1 },
      { n: 'estado', etq: 'Estado', tipo: 'select', op: ESTADOS, valor: t.estado, medio: 1 }, { n: 'monto', etq: 'Precio acordado', tipo: 'monto', valor: t.monto, medio: 1 }, { n: 'entrega', etq: 'Entrega', tipo: 'fecha', valor: t.entrega, medio: 1 }, { n: 'nota', etq: 'Notas', tipo: 'area', valor: t.nota }],
    guardar: v => void poner('trabajos', id, v, id ? null : 'Trabajo guardado'), borrar: id && (() => poner('trabajos', id, null, 'Trabajo eliminado')),
  });
}
export function cobrarTrabajo(id) { const t = uno('trabajos', id); fichaMov(null, { tipo: 'ingreso', monto: Math.max(0, (t.monto || 0) - cobrado(E.datos, id)), titulo: [t.nombre, t.cliente].filter(Boolean).join(' · '), categoria: 'trabajos', trabajo: id }); }

/* ---------- Hábitos ---------- */
export function fichaHabito(id) {
  const x = id ? uno('habitos', id) : { cantidad: 1 };
  form({
    titulo: id ? 'Editar hábito' : 'Nuevo hábito', campos: [{ n: 'nombre', etq: 'Hábito', valor: x.nombre, req: 1, ej: 'Leer, entrenar, tomar agua…' }, { n: 'dias', etq: 'Qué días', tipo: 'dias', valor: x.dias, req: 1 },
      { n: 'cantidad', etq: 'Veces al día', tipo: 'numero', min: 1, valor: x.cantidad || 1, medio: 1 }, { n: 'unidad', etq: 'Unidad', valor: x.unidad, ej: 'vasos, páginas…', medio: 1, si: v => v.cantidad > 1 }, { n: 'area', etq: 'Área', tipo: 'fichas', op: areas, valor: x.area || 'personal' }],
    guardar: v => void poner('habitos', id, { ...v, cantidad: Math.min(100, Math.max(1, Math.round(v.cantidad))), orden: x.orden ?? Date.now() }),
    borrar: id && (() => cambiar([op('habitos', id, null), ...Object.keys(E.datos.marcas || {}).filter(k => k.startsWith(id) && k.length === id.length + 6).map(k => op('marcas', k, null))], 'Hábito eliminado')),
  });
}
export function marcar(id, dia, n) { const k = id + dia.slice(0, 4) + dia.slice(5, 7), d = { ...E.datos.marcas?.[k]?.d }; if (n > 0) d[+dia.slice(8)] = n; else delete d[+dia.slice(8)]; cambiar([{ c: 'marcas', id: k, d: { d } }]); }
