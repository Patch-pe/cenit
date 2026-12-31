export const AREAS = {
  dinero: { t: 'Dinero', c: '#ffae3b', f: 'bars' }, trabajo: { t: 'Trabajo', c: '#4aa3ff', f: 'wave' }, salud: { t: 'Salud', c: '#ff4a5c', f: 'pulse' },
  aprender: { t: 'Aprender', c: '#8f72ff', f: 'ring' }, relaciones: { t: 'Relaciones', c: '#ff5cae', f: 'loop' }, personal: { t: 'Personal', c: '#35d3b4', f: 'field' },
};
export const area = k => AREAS[k] || AREAS.personal;
/* Colores de los cuadritos de pagos: cada nombre conserva siempre el suyo */
const FICHAS = ['#338ced', '#d2561c', '#0a9278', '#b27a05', '#c93f77', '#138a24', '#7a68dc', '#cc4a4b'];
export const colorDe = s => FICHAS[[...String(s)].reduce((n, c) => (n * 31 + c.codePointAt(0)) >>> 0, 7) % FICHAS.length];
