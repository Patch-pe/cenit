// Datos inventados para ver la plataforma en marcha. Todos llevan ej:1 y se quitan desde Ajustes.
import { hoy, sumar, sumarMes, diasDelMes } from './fechas.js';
export function ejemplo() {
  const H = hoy(), mes = H.slice(0, 7), A = Math.max(2027, new Date().getFullYear()), ops = []; let n = 0;
  const p = (c, d, id) => { id ||= 'ej' + (++n).toString(36) + c.slice(0, 3); ops.push({ c, id, d: { ...d, ej: 1 } }); return id; };
  const dia = (m, d) => `${m}-${String(Math.min(d, diasDelMes(m))).padStart(2, '0')}`;
  const ban = p('cuentas', { nombre: 'Banco', tipo: 'banco', inicial: 240000 }), efe = p('cuentas', { nombre: 'Billetera', tipo: 'efectivo', inicial: 18000 }), aho = p('cuentas', { nombre: 'Ahorro', tipo: 'ahorro', inicial: 150000 });
  const web = p('trabajos', { nombre: 'Página para cafetería', cliente: 'Café Andén', estado: 'curso', monto: 180000, entrega: sumar(H, 6) }), vid = p('trabajos', { nombre: 'Pack de 8 videos', cliente: 'Estudio Norte', estado: 'revision', monto: 240000, entrega: sumar(H, 2) });
  p('trabajos', { nombre: 'Logo y tarjetas', cliente: 'Panadería Lía', estado: 'propuesta', monto: 65000 }); const cur = p('trabajos', { nombre: 'Edición de curso', cliente: 'Aula Viva', estado: 'entregado', monto: 120000, entrega: sumar(H, -9) });
  p('metas', { titulo: 'Fondo de emergencia', area: 'dinero', tipo: 'ahorro', cuenta: aho, objetivo: 600000, actual: 0, desde: 0, inicio: sumarMes(mes, -3) + '-01', limite: `${A}-09-30`, porque: 'Dormir tranquilo si un mes no entra nada.', pasos: [] });
  const ing = p('metas', { titulo: 'Conversar en inglés sin trabarme', area: 'aprender', tipo: 'pasos', inicio: H, limite: `${A}-11-30`, pasos: ['Elegir un curso', 'Terminar el nivel 1', '10 conversaciones de 20 minutos', 'Ver una serie sin subtítulos'].map((t, k) => ({ t, h: k < 1 })) });
  p('metas', { titulo: 'Correr 10 km', area: 'salud', tipo: 'numero', actual: 4, objetivo: 10, desde: 0, unidad: 'km', inicio: sumarMes(mes, -1) + '-01', limite: `${A}-06-30`, pasos: [] });
  p('metas', { titulo: 'Conseguir 6 clientes fijos', area: 'trabajo', tipo: 'numero', actual: 2, objetivo: 6, desde: 0, unidad: 'clientes', inicio: sumarMes(mes, -2) + '-01', limite: `${A}-12-31`, pasos: [] });
  p('metas', { titulo: 'Una cena familiar al mes', area: 'relaciones', tipo: 'numero', actual: 0, objetivo: 12, desde: 0, unidad: 'cenas', inicio: `${A}-01-01`, limite: `${A}-12-31`, pasos: [] });
  const t = (titulo, fecha, x = {}) => p('tareas', { titulo, fecha, prioridad: 0, creada: H, ...x });
  t('Enviar avance de los videos 5 y 6', H, { hora: '10:30', prioridad: 3, trabajo: vid, proyecto: 'Clientes' }); t('Pagar el internet', H, { hora: '13:00' }); t('Salir a correr 4 km', H, { hora: '18:15', proyecto: 'Salud' }); t('Confirmar textos del menú', sumar(H, -1), { trabajo: web, proyecto: 'Clientes' });
  t('Planear los contenidos de enero', H, { haciendo: true, pasos: [{ t: 'Lista de temas', h: true }, { t: 'Guiones', h: false }, { t: 'Fechas', h: false }], proyecto: 'Canal' });
  t('Publicar la primera versión de la web', sumar(H, 3), { trabajo: web, prioridad: 2, proyecto: 'Clientes' }); t('Clase de inglés', sumar(H, 1), { hora: '19:00', repetir: 'semana', meta: ing }); t('Renovar el dominio', sumar(H, 12)); t('Ordenar fotos del celular', ''); t('Buscar seguro de salud', '');
  for (let k = 0; k < 16; k++) t(['Responder correos', 'Editar video', 'Llamar al cliente', 'Comprar víveres'][k % 4], sumar(H, -k), { hecha: sumar(H, -k) });
  p('eventos', { titulo: 'Almuerzo con la familia', fecha: sumar(H, 1), hora: '13:30' }); p('eventos', { titulo: 'Reunión con Estudio Norte', fecha: sumar(H, 5), hora: '16:00' }); p('eventos', { titulo: 'Cumpleaños de Ana', fecha: sumar(H, 9), repetir: 'anio' });
  for (const [nombre, monto, d, categoria, tipo = 'gasto'] of [['Internet', 8900, 5, 'servicios'], ['Alquiler', 85000, 2, 'casa'], ['Gimnasio', 9900, 8, 'salud'], ['Música', 2090, 15, 'suscripciones'], ['Celular', 3990, 21, 'servicios'], ['Clases que dicto', 90000, 28, 'sueldo', 'ingreso']]) { let f = dia(mes, d); if (f < H) f = dia(sumarMes(mes, 1), d); p('fijos', { nombre, monto, tipo, categoria, cada: 'mes', dia: d, proxima: f }); }
  const G = [['Almuerzo', 1800, 'comida'], ['Mercado', 9600, 'comida'], ['Taxi', 1500, 'transporte'], ['Café', 950, 'comida'], ['Cine', 4200, 'ocio'], ['Farmacia', 3100, 'salud'], ['Bus', 600, 'transporte'], ['Libro', 5500, 'educacion'], ['Cena', 6400, 'comida']];
  for (let m = 0; m < 7; m++) {
    const M = sumarMes(mes, -m), f = d => dia(M, d), pon = (d, x) => f(d) <= H && p('movs', { fecha: f(d), destino: '', trabajo: '', cuenta: ban, ...x });
    pon(1, { tipo: 'ingreso', monto: 90000, titulo: 'Clases que dicto', categoria: 'sueldo' }); pon(12, { tipo: 'ingreso', monto: 130000 + (m * 37 % 5) * 22000, titulo: 'Trabajos del mes', categoria: 'trabajos' });
    pon(2, { tipo: 'gasto', monto: 85000, titulo: 'Alquiler', categoria: 'casa' }); pon(5, { tipo: 'gasto', monto: 8900, titulo: 'Internet', categoria: 'servicios' });
    for (let k = 0; k < 17; k++) { const g = G[(k * 5 + m * 2) % 9]; pon(1 + (k * 7 + m) % 30, { tipo: 'gasto', monto: g[1] + (k * m * 130) % 900, titulo: g[0], categoria: g[2], cuenta: k % 2 ? efe : ban }); }
    pon(16, { tipo: 'transferencia', monto: 30000, titulo: 'Al ahorro', destino: aho }); pon(10, { tipo: 'transferencia', monto: 40000, titulo: 'Retiro', destino: efe });
  }
  p('movs', { tipo: 'ingreso', monto: 120000, titulo: 'Edición de curso', categoria: 'trabajos', fecha: sumar(H, -7), cuenta: ban, destino: '', trabajo: cur }); p('movs', { tipo: 'ingreso', monto: 80000, titulo: 'Adelanto de videos', categoria: 'trabajos', fecha: sumar(H, -4), cuenta: ban, destino: '', trabajo: vid });
  for (const [k, m] of [['comida', 60000], ['transporte', 15000], ['ocio', 12000], ['salud', 15000]]) p('presupuestos', { monto: m }, k);
  p('deudas', { nombre: 'Laptop en cuotas', tipo: 'debo', total: 320000, pagado: 180000, vence: sumar(H, 60) }); p('deudas', { nombre: 'Préstamo a Marco', tipo: 'deben', total: 30000, pagado: 10000 });
  const hab = [['Tomar agua', { cantidad: 8, unidad: 'vasos', area: 'salud' }], ['Leer', { cantidad: 15, unidad: 'páginas', area: 'aprender' }], ['Entrenar', { cantidad: 1, dias: [1, 2, 4, 6], area: 'salud' }], ['Sin celular al despertar', { cantidad: 1, area: 'personal' }]].map(([nombre, x], k) => [p('habitos', { nombre, dias: [0, 1, 2, 3, 4, 5, 6], orden: k, ...x }), x.cantidad]);
  const mar = {}; hab.forEach(([id, c], k) => { for (let d = 0; d < 170; d++) { const f = sumar(H, -d), r = (d * 7 + k * 13 + d * d % 11) % 10; if (d && r > 6 - (d > 90 ? 2 : 0)) continue; const v = d ? (r < 5 ? c : Math.ceil(c * .6)) : Math.floor(c * .4); if (v) (mar[id + f.slice(0, 4) + f.slice(5, 7)] ??= {})[+f.slice(8)] = v; } });
  for (const [id, d] of Object.entries(mar)) p('marcas', { d }, id);
  p('notas', { titulo: 'Ideas para el canal', texto: 'Tres errores al empezar a invertir\nCómo organizo mi semana\nMi escritorio en 2027\n\n#canal #ideas', editada: Date.now(), fijada: true }); p('notas', { titulo: 'Lista para el viaje', texto: 'Documentos, cargador, casaca, audífonos\n\n#viaje', editada: Date.now() - 864e5 * 2 });
  p('plan', { t: 'Menos cosas, mejor hechas.' }, 'a' + A); p('plan', { t: 'Ordenar mis finanzas y cerrar 2 clientes nuevos.' }, `q${A}1`); p('plan', { t: 'Arrancar con calma: rutina, presupuesto y curso de inglés.' }, `m${A}01`);
  return ops;
}
