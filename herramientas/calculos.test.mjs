import test from 'node:test';
import assert from 'node:assert/strict';
import { interpretar as i, aCentavos } from '../public/js/interprete.js';
import { siguiente, repeticiones, sumar, lunes } from '../public/js/fechas.js';
import { saldo, mesDinero, pendientes, avanceMeta, racha } from '../public/js/calculos.js';
const B = '2026-12-31'; // jueves
const ve = (frase, esperado) => { const r = i(frase, B); for (const k in esperado) assert.equal(r[k], esperado[k], `${frase} → ${k}: ${r[k]}`); };

test('montos', () => { for (const [a, b] of [['1,250.50', 125050], ['1250,5', 125050], ['1.250', 125000], ['25', 2500], ['0.99', 99], ['1.250.000', 125000000], ['-40', -4000], ['', 0]]) assert.equal(aCentavos(a), b, a); });
test('tareas', () => {
  ve('Llamar a Luis mañana 6pm', { tipo: 'tarea', titulo: 'Llamar a Luis', fecha: '2027-01-01', hora: '18:00' });
  ve('Pagar internet el 15 de enero !alta', { titulo: 'Pagar internet', fecha: '2027-01-15', prioridad: 3 });
  ve('entregar video el lunes #clientes', { titulo: 'entregar video', fecha: '2027-01-04', proyecto: 'clientes' });
  ve('Regar plantas cada lunes', { titulo: 'Regar plantas', repetir: 'semana', fecha: '2027-01-04' });
  ve('Revisar informe en 3 días', { titulo: 'Revisar informe', fecha: '2027-01-03' });
  ve('reunión con Ana 5/1 a las 10:30', { tipo: 'evento', titulo: 'reunión con Ana', fecha: '2027-01-05', hora: '10:30' });
  ve('Comprar 3 cuadernos', { titulo: 'Comprar 3 cuadernos', fecha: '' });
  ve('Entrenar a las 7', { titulo: 'Entrenar', hora: '07:00', fecha: B });
  ve('Pasado mañana dentista', { titulo: 'dentista', fecha: '2027-01-02' });
  ve('correr mañana por la mañana', { fecha: '2027-01-01' });
  ve('Estudiar año nuevo', { titulo: 'Estudiar año nuevo' });
});
test('dinero escrito', () => {
  ve('gasto 25 almuerzo', { tipo: 'gasto', monto: 2500, titulo: 'almuerzo', categoria: 'comida', fecha: B });
  ve('Gasté S/ 18.50 en taxi ayer', { tipo: 'gasto', monto: 1850, titulo: 'taxi', categoria: 'transporte', fecha: '2026-12-30' });
  ve('+1500 cliente Marca X', { tipo: 'ingreso', monto: 150000, titulo: 'cliente Marca X', categoria: 'trabajos' });
  ve('-40 cine', { tipo: 'gasto', monto: 4000, categoria: 'ocio' });
  ve('nota ideas para el canal', { tipo: 'nota', titulo: 'ideas para el canal' });
  ve('meta correr 10 km', { tipo: 'meta', titulo: 'correr 10 km' });
});
test('repeticiones', () => {
  assert.equal(siguiente('2027-01-31', 'mes', 31), '2027-02-28');
  assert.equal(siguiente('2027-02-28', 'mes', 31), '2027-03-31');
  assert.equal(siguiente('2027-01-01', 'laborable'), '2027-01-04');
  assert.deepEqual(repeticiones('2027-01-04', 'semana', '2027-01-10', '2027-01-31'), ['2027-01-11', '2027-01-18', '2027-01-25']);
  assert.equal(sumar('2026-12-31', 1), '2027-01-01'); assert.equal(lunes('2027-01-03'), '2026-12-28');
});
test('finanzas del mes', () => {
  const D = { cuentas: { a: { inicial: 10000 }, b: { inicial: 0 } }, presupuestos: {}, movs: {
    x: { tipo: 'ingreso', monto: 310000, fecha: '2027-01-02', cuenta: 'a' }, y: { tipo: 'gasto', monto: 10000, fecha: '2027-01-03', cuenta: 'a', categoria: 'comida' },
    z: { tipo: 'transferencia', monto: 50000, fecha: '2027-01-03', cuenta: 'a', destino: 'b' } },
    fijos: { f: { nombre: 'Luz', tipo: 'gasto', monto: 20000, proxima: '2027-01-20', cada: 'mes', dia: 20 }, g: { nombre: 'Gym', tipo: 'gasto', monto: 1000, proxima: '2027-01-25', cada: 'semana' } } };
  assert.equal(saldo(D, 'a'), 260000); assert.equal(saldo(D, 'b'), 50000);
  const m = mesDinero(D, '2027-01', '2027-01-22');
  assert.equal(m.gastos, 10000); assert.equal(m.porPagar, 21000); assert.equal(m.libre, 279000); assert.equal(m.quedan, 10); assert.equal(m.diario, 27900);
  assert.equal(pendientes(D, '2027-02', 'gasto').filter(f => f.nombre === 'Luz').length, 2); // enero sin pagar + febrero
});
test('metas y rachas', () => {
  const r = avanceMeta({}, { tipo: 'numero', actual: 30, objetivo: 100, inicio: '2027-01-01', limite: '2027-12-31' }, '2027-07-02');
  assert.equal(r.p, .3); assert.ok(Math.abs(r.tiempo - .5) < .01);
  const D = { marcas: { h202701: { d: { 1: 1, 4: 1, 5: 1 } } } };
  assert.equal(racha(D, { id: 'h', dias: [1, 2, 3, 4, 5] }, '2027-01-06'), 3); // salta el fin de semana
});
