// Versión sin servidor (GitHub Pages): responde lo mismo que server.js, pero guarda en este navegador.
export const WEB = !!globalThis.document?.querySelector('meta[name="cenit-modo"][content="navegador"]');

const COLECCIONES = ['ajustes', 'tareas', 'metas', 'eventos', 'cuentas', 'movs', 'fijos', 'presupuestos', 'categorias', 'deudas', 'trabajos', 'habitos', 'marcas', 'notas', 'plan', 'revisiones', 'archivos'];
const ID = /^[a-z0-9]{1,40}$/, MB = 1048576;
const fallo = (codigo, mensaje) => Object.assign(new Error(mensaje), { codigo });
const esFicha = d => d && typeof d === 'object' && !Array.isArray(d) && JSON.stringify(d).length <= 65536;
export function limpiar(datos) {
  const r = {};
  for (const c of COLECCIONES) { r[c] = {}; for (const [id, d] of Object.entries(datos?.[c] && typeof datos[c] === 'object' ? datos[c] : {})) if (ID.test(id) && esFicha(d)) r[c][id] = d; }
  return r;
}

let base = null;
const abrir = () => base ??= new Promise((ok, mal) => {
  const r = indexedDB.open('cenit', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('cuenta'); r.result.createObjectStore('archivos'); };
  r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); base = null; }; ok(r.result); };
  r.onerror = () => { base = null; mal(fallo(500, 'Este navegador no deja guardar datos. Prueba fuera del modo privado.')); };
});
/** Lee la cuenta y aplica `fn` en una sola operación, para que dos pestañas no se pisen. */
async function operar(modo, fn) {
  const b = await abrir();
  return new Promise((ok, mal) => {
    const t = b.transaction(['cuenta', 'archivos'], modo), cuenta = t.objectStore('cuenta'), archivos = t.objectStore('archivos'); let v, error;
    t.oncomplete = () => ok(v);
    t.onabort = () => mal(error || fallo(507, t.error?.name === 'QuotaExceededError' ? 'No queda espacio en este navegador' : 'No se pudo guardar en este navegador'));
    cuenta.get('yo').onsuccess = e => { try { v = fn(e.target.result, u => cuenta.put(u, 'yo'), archivos, cuenta); } catch (x) { error = x; t.abort(); } };
  });
}
const sesion = u => ({ usuario: { id: 'navegador', nombre: u.nombre }, rev: u.rev, datos: u.datos });
const conCuenta = u => { if (!u) throw fallo(401, 'Tu sesión terminó'); return u; };

export async function api(ruta, cuerpo, metodo) {
  if (ruta === 'api/sesion') return operar('readonly', u => ({ clientId: '', local: false, ...(u ? sesion(u) : { usuario: null }) }));
  if (ruta === 'api/entrar') {
    navigator.storage?.persist?.().catch(() => {}); // pide al navegador que no borre los datos por falta de espacio
    return operar('readwrite', (u, guardar) => { if (!u) guardar(u = { nombre: '', creada: new Date().toISOString(), rev: 1, datos: limpiar() }); return sesion(u); });
  }
  if (ruta === 'api/cambios') return operar('readwrite', (u, guardar) => {
    conCuenta(u); const ops = cuerpo.ops || [], alDia = cuerpo.rev === u.rev;
    for (const o of ops) if (!COLECCIONES.includes(o.c) || !ID.test(o.id) || !(o.d === null || esFicha(o.d))) throw fallo(400, 'Hay un cambio que no se puede guardar');
    for (const { c, id, d } of ops) { u.datos[c] ??= {}; if (d === null) delete u.datos[c][id]; else u.datos[c][id] = d; }
    if (ops.length) { u.rev++; guardar(u); }
    return alDia ? { rev: u.rev } : { rev: u.rev, datos: u.datos };
  });
  if (ruta === 'api/restaurar') return operar('readwrite', (u, guardar) => { conCuenta(u); const n = limpiar(cuerpo.datos); n.archivos = u.datos.archivos || {}; u.datos = n; u.rev++; guardar(u); return { rev: u.rev, datos: u.datos }; });
  if (ruta === 'api/eliminar-cuenta') return operar('readwrite', (u, guardar, archivos, cuenta) => { archivos.clear(); cuenta.clear(); return { ok: true }; });
  if (ruta.startsWith('api/archivos/') && metodo === 'DELETE') {
    const id = ruta.split('/')[2]; URL.revokeObjectURL(enlaces.get(id)); enlaces.delete(id);
    return operar('readwrite', (u, guardar, archivos) => { conCuenta(u); delete u.datos.archivos?.[id]; archivos.delete(id); u.rev++; guardar(u); return { rev: u.rev }; });
  }
  throw fallo(404, 'No encontrado');
}

/* ---------- Archivos ---------- */
// Solo fotos y PDF se abren dentro del navegador; lo demás se descarga, para que un archivo no ejecute nada aquí.
const VER = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', pdf: 'application/pdf' };
const tipo = nombre => VER[String(nombre).split('.').pop().toLowerCase()];
export const seAbre = nombre => !!tipo(nombre);
export const subirAqui = (f, carpeta) => operar('readwrite', (u, guardar, archivos) => {
  conCuenta(u); const usado = Object.values(u.datos.archivos ??= {}).reduce((s, a) => s + (a.tam || 0), 0);
  if (usado + f.size > 500 * MB) throw fallo(413, 'Llegaste a los 500 MB de archivos');
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 10), nombre = f.name.replace(/[\x00-\x1f\\/]/g, '').slice(0, 160) || 'archivo';
  const d = u.datos.archivos[id] = { nombre, carpeta: carpeta.slice(0, 60), tam: f.size, creado: new Date().toISOString() };
  archivos.put(f.slice(0, f.size, tipo(nombre) || 'application/octet-stream'), id); u.rev++; guardar(u); return { id, d, rev: u.rev };
});
const enlaces = new Map();
/** Dirección para ver un archivo. Si aún no está lista devuelve '' y avisa con `listo`. */
export function enlace(id, listo) {
  if (!enlaces.has(id)) {
    enlaces.set(id, '');
    operar('readonly', (u, g, archivos) => archivos.get(id)).then(r => { if (r.result) { enlaces.set(id, URL.createObjectURL(r.result)); listo(); } }).catch(() => enlaces.delete(id));
  }
  return enlaces.get(id);
}
