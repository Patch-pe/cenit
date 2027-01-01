"use strict";
// Cenit: servidor sin dependencias.
// Variables: PORT, GOOGLE_CLIENT_ID, DATA_DIR, CORREOS_PERMITIDOS (separados por coma, opcional),
// CONTACTO (correo que se muestra en /privacidad), ESPACIO_GB (tope de todas las cuentas juntas),
// MUDADO_A (dirección nueva: esta instalación solo redirige allí y no acepta cambios).
// `node server.js --local` abre una cuenta sin Google y solo escucha en esta computadora.
const http = require("node:http"), fs = require("node:fs"), path = require("node:path"), os = require("node:os"), crypto = require("node:crypto");
const { pipeline } = require("node:stream/promises"), { Transform } = require("node:stream");

const LOCAL = process.argv.includes("--local");
const PORT = process.env.PORT || (LOCAL ? 4200 : 3000);
const CLIENTE = (process.env.GOOGLE_CLIENT_ID || "").trim();
const PERMITIDOS = (process.env.CORREOS_PERMITIDOS || "").toLowerCase().split(",").map(s => s.trim()).filter(Boolean);
const MUDADO = process.env.MUDADO_A ? new URL(process.env.MUDADO_A).origin : "";
const CONTACTO = (process.env.CONTACTO || "").trim();
const PUBLICO = path.join(__dirname, "public");
const DIAS = 30, MB = 1048576;
const MAX_DATOS = 12 * MB, MAX_FICHA = 65536, MAX_ARCHIVO = 25 * MB, MAX_ESPACIO = 500 * MB, COPIAS = 14, MAX_POR_MINUTO = 300;
const MAX_TOTAL = LOCAL ? Infinity : (+process.env.ESPACIO_GB || 10) * 1024 * MB;
const COLECCIONES = ["ajustes", "tareas", "metas", "eventos", "cuentas", "movs", "fijos", "presupuestos", "categorias", "deudas", "trabajos", "habitos", "marcas", "notas", "plan", "revisiones", "archivos"];
const ID = /^[a-z0-9]{1,40}$/;

/* Los datos viven fuera de la app para que un nuevo despliegue no los borre */
function carpetaDatos() {
  for (const d of [process.env.DATA_DIR, path.join(os.homedir(), "cenit-datos"), path.join(__dirname, "datos")].filter(Boolean)) {
    try {
      for (const s of ["usuarios", "copias", "archivos"]) fs.mkdirSync(path.join(d, s), { recursive: true, mode: 0o700 });
      fs.accessSync(d, fs.constants.W_OK); return path.resolve(d);
    } catch (e) { console.error(`No se puede usar ${d}: ${e.code}`); }
  }
  throw new Error("No hay ninguna carpeta donde guardar los datos");
}
const DATOS = carpetaDatos();
const CLAVE = (() => {
  const f = path.join(DATOS, "clave");
  try { fs.writeFileSync(f, crypto.randomBytes(32).toString("hex"), { flag: "wx", mode: 0o600 }); } catch (e) { if (e.code !== "EEXIST") throw e; }
  return fs.readFileSync(f, "utf8");
})();

/* ---------- Fichas de usuario ---------- */
const clave = sub => crypto.createHash("sha256").update(sub).digest("hex");
const ficha = k => path.join(DATOS, "usuarios", k + ".json");
const leer = async k => { try { return JSON.parse(await fs.promises.readFile(ficha(k), "utf8")); } catch (e) { if (e.code === "ENOENT") return null; throw e; } };
async function escribir(k, u) {
  const texto = JSON.stringify(u); if (texto.length > MAX_DATOS) throw aviso(413, "Llegaste al límite de datos de la cuenta");
  await copiar(k);
  const t = `${ficha(k)}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  await fs.promises.writeFile(t, texto, { mode: 0o600 }); await fs.promises.rename(t, ficha(k));
}
/* Antes del primer cambio de cada día se guarda una copia del día anterior */
async function copiar(k) {
  const dir = path.join(DATOS, "copias", k), f = path.join(dir, new Date().toISOString().slice(0, 10) + ".json");
  if (fs.existsSync(f) || !fs.existsSync(ficha(k))) return;
  await fs.promises.mkdir(dir, { recursive: true, mode: 0o700 }); await fs.promises.copyFile(ficha(k), f);
  for (const v of (await fs.promises.readdir(dir)).sort().slice(0, -COPIAS)) await fs.promises.unlink(path.join(dir, v));
}
/* Un cambio a la vez por usuario: dos pestañas no se pisan */
const turnos = new Map();
function enTurno(k, fn) {
  const p = (turnos.get(k) || Promise.resolve()).then(fn, fn), fin = p.catch(() => {});
  turnos.set(k, fin); fin.then(() => { if (turnos.get(k) === fin) turnos.delete(k); });
  return p;
}
const aviso = (codigo, mensaje) => Object.assign(new Error(mensaje), { codigo });

/* ---------- Límites: que una cuenta no perjudique a las demás ni llene el disco ---------- */
let total = 0, totalHasta = 0, midiendo = null;
async function medir(dir) {
  let n = 0;
  for (const e of await fs.promises.readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const f = path.join(dir, e.name);
    n += e.isDirectory() ? await medir(f) : (await fs.promises.stat(f).catch(() => ({ size: 0 }))).size;
  }
  return n;
}
/* Espacio de todas las cuentas. Se mide cada 5 minutos; entre medidas se suman las subidas */
async function ocupado() {
  if (LOCAL) return 0;
  if (Date.now() > totalHasta) await (midiendo ??= medir(DATOS).then(n => { total = n; totalHasta = Date.now() + 3e5; }).finally(() => { midiendo = null; }));
  return total;
}
/* Los archivos y las cuentas nuevas paran en el tope; las notas de quien ya está dentro siguen hasta el doble */
async function hayEspacio(tope, mas = 0) { if (await ocupado() + mas > tope) throw aviso(507, "Cenit no tiene espacio en este momento. Inténtalo más tarde."); }
const pedidos = new Map();
setInterval(() => pedidos.clear(), 60000).unref();
function contar(k) { const n = (pedidos.get(k) || 0) + 1; pedidos.set(k, n); if (n > MAX_POR_MINUTO) throw aviso(429, "Demasiados pedidos seguidos. Espera un minuto."); }

/* ---------- Sesión y Google ---------- */
const firma = s => crypto.createHmac("sha256", CLAVE).update(s).digest("base64url");
const crearSesion = sub => { const s = `${Buffer.from(sub).toString("base64url")}.${Date.now() + DIAS * 864e5}`; return `${s}.${firma(s)}`; };
function leerSesion(req) {
  const m = /(?:^|;\s*)cenit=([\w-]+)\.(\d+)\.([\w-]+)/.exec(req.headers.cookie || ""); if (!m) return null;
  const a = Buffer.from(m[3]), b = Buffer.from(firma(`${m[1]}.${m[2]}`));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b) || +m[2] < Date.now()) return null;
  const sub = Buffer.from(m[1], "base64url").toString();
  return sub === "local" && !LOCAL ? null : sub;
}
let certs = {}, certsHasta = 0;
async function certificado(kid) {
  if (!Object.hasOwn(certs, kid) || Date.now() > certsHasta) {
    if (Date.now() < certsHasta - 3540e3) return null; // no pedirlos más de una vez por minuto
    const r = await fetch("https://www.googleapis.com/oauth2/v1/certs", { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error("Google no respondió");
    certs = await r.json(); certsHasta = Date.now() + 3600e3;
  }
  return Object.hasOwn(certs, kid) ? certs[kid] : null;
}
async function verificarGoogle(token) {
  try {
    const p = String(token).split("."); if (!CLIENTE || p.length !== 3) return null;
    const cab = JSON.parse(Buffer.from(p[0], "base64url")), d = JSON.parse(Buffer.from(p[1], "base64url"));
    if (cab.alg !== "RS256") return null;
    const pem = await certificado(String(cab.kid)); if (!pem) return null;
    const ok = crypto.verify("RSA-SHA256", Buffer.from(`${p[0]}.${p[1]}`), new crypto.X509Certificate(pem).publicKey, Buffer.from(p[2], "base64url"));
    return ok && d.aud === CLIENTE && ["https://accounts.google.com", "accounts.google.com"].includes(d.iss) && d.exp > Date.now() / 1000 && d.sub ? d : null;
  } catch (e) { console.error("Verificación de Google:", e.message); return null; }
}

/* ---------- API ---------- */
function json(res, d, codigo = 200) { res.writeHead(codigo, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }); res.end(JSON.stringify(d)); }
async function cuerpo(req, max = MAX_DATOS) {
  const t = []; let n = 0;
  for await (const x of req.iterator({ destroyOnReturn: false })) { n += x.length; if (n > max) throw aviso(413, "El pedido es demasiado grande"); t.push(x); }
  let d; try { d = JSON.parse(Buffer.concat(t).toString()); } catch { /* sigue abajo */ }
  if (!d || typeof d !== "object") throw aviso(400, "Pedido no válido");
  return d;
}
const esFicha = d => d && typeof d === "object" && !Array.isArray(d) && JSON.stringify(d).length <= MAX_FICHA;
function limpiar(datos) {
  const r = {};
  for (const c of COLECCIONES) {
    r[c] = {};
    for (const [id, d] of Object.entries(datos?.[c] && typeof datos[c] === "object" ? datos[c] : {})) if (ID.test(id) && esFicha(d)) r[c][id] = d;
  }
  return r;
}
async function api(req, res, ruta) {
  const sub = leerSesion(req), k = sub && clave(sub);
  const galleta = (v, s) => res.setHeader("Set-Cookie", `cenit=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${s}${/^https/.test(req.headers["x-forwarded-proto"] || "") ? "; Secure" : ""}`);
  const persona = u => ({ id: k?.slice(0, 12), nombre: u.nombre });
  if (k) contar(k);

  if (req.method === "GET") {
    const u = k ? await leer(k) : null;
    if (ruta === "/api/sesion") return json(res, { clientId: CLIENTE, local: LOCAL, usuario: u && persona(u), rev: u?.rev, datos: u?.datos });
    const m = /^\/api\/archivos\/([a-z0-9]{1,40})$/.exec(ruta);
    if (m && u) return bajar(res, k, m[1], u);
    return json(res, { error: u ? "No encontrado" : "Tu sesión terminó" }, u ? 404 : 401);
  }
  // Esta cabecera impide que otra web envíe acciones en nombre del usuario
  if (!["POST", "DELETE"].includes(req.method) || req.headers["x-cenit"] !== "1") throw aviso(403, "No permitido");

  if (ruta === "/api/entrar") {
    const p = await cuerpo(req, 16384), local = p.local === true && LOCAL;
    const g = local ? { sub: "local", given_name: "" } : await verificarGoogle(p.credencial);
    if (!g) throw aviso(401, "Google no pudo confirmar la cuenta. Inténtalo otra vez.");
    if (!local && PERMITIDOS.length && !(g.email_verified && PERMITIDOS.includes(String(g.email).toLowerCase()))) throw aviso(403, "Esta plataforma es privada y ese correo no está en la lista.");
    const id = clave(g.sub);
    const u = await enTurno(id, async () => {
      let u = await leer(id);
      if (!u) { await hayEspacio(MAX_TOTAL, MAX_DATOS); await escribir(id, u = { nombre: String(g.given_name || g.name || "").slice(0, 80), creada: new Date().toISOString(), rev: 1, datos: limpiar() }); }
      return u;
    });
    galleta(crearSesion(g.sub), DIAS * 86400);
    return json(res, { usuario: { id: id.slice(0, 12), nombre: u.nombre }, rev: u.rev, datos: u.datos });
  }
  if (ruta === "/api/salir") { galleta("", 0); return json(res, { ok: true }); }
  if (!k || !fs.existsSync(ficha(k))) throw aviso(401, "Tu sesión terminó");

  if (ruta === "/api/cambios") {
    const p = await cuerpo(req), ops = Array.isArray(p.ops) ? p.ops : [];
    if (ops.length > 20000) throw aviso(413, "Demasiados cambios a la vez");
    for (const o of ops) if (!COLECCIONES.includes(o?.c) || !ID.test(o.id) || !(o.d === null || esFicha(o.d)) || (o.c === "archivos" && o.d === null)) throw aviso(400, "Hay un cambio que no se puede guardar");
    return json(res, await enTurno(k, async () => {
      const u = await leer(k); if (!u) throw aviso(401, "Tu sesión terminó");
      const alDia = p.rev === u.rev;
      if (ops.length) {
        if (ops.some(o => o.d)) await hayEspacio(2 * MAX_TOTAL);
        for (const { c, id, d } of ops) { u.datos[c] ??= {}; if (d === null) delete u.datos[c][id]; else u.datos[c][id] = d; }
        u.rev++; await escribir(k, u);
      }
      return alDia ? { rev: u.rev } : { rev: u.rev, datos: u.datos };
    }));
  }
  if (ruta === "/api/restaurar") {
    const p = await cuerpo(req);
    return json(res, await enTurno(k, async () => {
      const u = await leer(k), n = limpiar(p.datos); if (!u) throw aviso(401, "Tu sesión terminó");
      await hayEspacio(2 * MAX_TOTAL);
      n.archivos = u.datos.archivos || {}; u.datos = n; u.rev++;
      await escribir(k, u); return { rev: u.rev, datos: u.datos };
    }));
  }
  if (ruta === "/api/eliminar-cuenta") {
    await enTurno(k, async () => {
      for (const d of ["copias", "archivos"]) await fs.promises.rm(path.join(DATOS, d, k), { recursive: true, force: true });
      await fs.promises.rm(ficha(k), { force: true });
    });
    galleta("", 0); return json(res, { ok: true });
  }
  if (ruta === "/api/archivos" && req.method === "POST") return subir(req, res, k);
  const m = /^\/api\/archivos\/([a-z0-9]{1,40})$/.exec(ruta);
  if (m && req.method === "DELETE") return json(res, await enTurno(k, async () => {
    const u = await leer(k); if (!u) throw aviso(401, "Tu sesión terminó");
    if (u.datos.archivos) delete u.datos.archivos[m[1]];
    await fs.promises.rm(path.join(DATOS, "archivos", k, m[1]), { force: true });
    u.rev++; await escribir(k, u); return { rev: u.rev };
  }));
  throw aviso(404, "No encontrado");
}

/* ---------- Archivos del usuario ---------- */
const subiendo = new Map();
async function subir(req, res, k) {
  const dir = path.join(DATOS, "archivos", k), tam = Number(req.headers["content-length"] ?? NaN);
  if (!Number.isInteger(tam)) throw aviso(411, "Falta el tamaño del archivo");
  if (tam > MAX_ARCHIVO) throw aviso(413, "El archivo pasa de 25 MB");
  // Se aparta el espacio antes de recibir, para que varias subidas a la vez no pasen el tope
  await enTurno(k, async () => {
    let usado = subiendo.get(k) || 0;
    for (const f of await fs.promises.readdir(dir).catch(() => [])) if (!f.endsWith(".tmp")) usado += (await fs.promises.stat(path.join(dir, f)).catch(() => ({ size: 0 }))).size;
    if (usado + tam > MAX_ESPACIO) throw aviso(413, "Llegaste a los 500 MB de archivos");
    await hayEspacio(MAX_TOTAL, tam);
    total += tam; subiendo.set(k, (subiendo.get(k) || 0) + tam);
  });
  let listo = false;
  try { await recibir(req, res, k, dir); listo = true; }
  finally {
    await enTurno(k, () => { const n = subiendo.get(k) - tam; if (n > 0) subiendo.set(k, n); else subiendo.delete(k); if (!listo) total -= tam; });
  }
}
async function recibir(req, res, k, dir) {
  let nombre = "archivo", carpeta = ""; try { nombre = decodeURIComponent(req.headers["x-nombre"] || nombre); carpeta = decodeURIComponent(req.headers["x-carpeta"] || ""); } catch { /* nombre por defecto */ }
  nombre = nombre.replace(/[\x00-\x1f\\/]/g, "").slice(0, 160) || "archivo";
  const id = Date.now().toString(36) + crypto.randomBytes(5).toString("hex"), destino = path.join(dir, id), tmp = destino + ".tmp";
  let n = 0;
  try {
    await fs.promises.mkdir(dir, { recursive: true, mode: 0o700 });
    await pipeline(req, new Transform({ transform(x, _, ok) { n += x.length; ok(n > MAX_ARCHIVO ? aviso(413, "El archivo es demasiado grande") : null, x); } }), fs.createWriteStream(tmp, { mode: 0o600 }));
    await fs.promises.rename(tmp, destino);
  } catch (e) {
    await fs.promises.rm(tmp, { force: true });
    throw fs.existsSync(ficha(k)) ? e : aviso(401, "Tu sesión terminó");
  }
  json(res, await enTurno(k, async () => {
    const u = await leer(k);
    if (!u) { await fs.promises.rm(dir, { recursive: true, force: true }); throw aviso(401, "Tu sesión terminó"); } // la cuenta se eliminó durante la subida
    const d = { nombre, carpeta: carpeta.slice(0, 60), tam: n, creado: new Date().toISOString() };
    u.datos.archivos ??= {}; u.datos.archivos[id] = d; u.rev++; await escribir(k, u);
    return { id, d, rev: u.rev };
  }));
}
const VER = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".pdf": "application/pdf" };
async function bajar(res, k, id, u) {
  const d = u.datos.archivos && Object.hasOwn(u.datos.archivos, id) ? u.datos.archivos[id] : null, f = path.join(DATOS, "archivos", k, id);
  const s = d && await fs.promises.stat(f).catch(() => null); if (!s) return json(res, { error: "No encontrado" }, 404);
  const tipo = VER[path.extname(String(d.nombre)).toLowerCase()];
  res.writeHead(200, {
    "Content-Type": tipo || "application/octet-stream", "Content-Length": s.size, "Cache-Control": "private, max-age=3600",
    "Content-Disposition": `${tipo ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(String(d.nombre)).replace(/['()*]/g, c => "%" + c.charCodeAt(0).toString(16))}`,
    "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; object-src 'self'; frame-ancestors 'self'"
  });
  fs.createReadStream(f).on("error", () => res.destroy()).pipe(res);
}

/* ---------- Archivos de la app ---------- */
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json", ".png": "image/png" };
const html = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
/* El correo de contacto sale de la configuración para que no quede en el código público */
async function privacidad(req, res) {
  const c = html(CONTACTO), linea = c ? `Para cualquier duda o pedido sobre tus datos, escribe a <a href="mailto:${c}">${c}</a>.` : "Quien administra esta instalación aún no ha indicado un correo de contacto.";
  enviarHtml(req, res, (await fs.promises.readFile(path.join(__dirname, "paginas", "privacidad.html"), "utf8")).replace("{{CONTACTO}}", () => linea));
}
function enviarHtml(req, res, texto) {
  const t = Buffer.from(texto), etag = `"${crypto.createHash("sha256").update(t).digest("hex").slice(0, 16)}"`;
  res.setHeader("ETag", etag); res.setHeader("Cache-Control", "no-cache");
  if (req.headers["if-none-match"] === etag) { res.writeHead(304); return res.end(); }
  res.writeHead(200, { "Content-Type": TIPOS[".html"], "Content-Length": t.length }); res.end(req.method === "HEAD" ? undefined : t);
}
/* El hosting entrega public/ por su cuenta y el navegador lo guarda 7 días. Con la versión en la dirección,
   cada publicación estrena direcciones: nadie se queda con código viejo ni mezcla dos versiones. */
const VERSION = LOCAL ? "" : (() => {
  const h = crypto.createHash("sha256");
  for (const f of fs.readdirSync(PUBLICO, { recursive: true }).map(String).sort()) if (/\.(js|css)$/.test(f)) h.update(f).update(fs.readFileSync(path.join(PUBLICO, f)));
  return h.digest("hex").slice(0, 12);
})();
async function portada(req, res) {
  const t = await fs.promises.readFile(path.join(PUBLICO, "index.html"), "utf8");
  enviarHtml(req, res, VERSION ? t.replace(/(href|src)="(css|js)\//g, `$1="/v/${VERSION}/$2/`) : t);
}
async function estatico(req, res, ruta) {
  if (/^\/privacidad(\.html)?\/?$/.test(ruta)) return privacidad(req, res);
  if (ruta === "/" || ruta === "/index.html") return portada(req, res);
  const v = /^\/v\/([0-9a-f]{12})(\/(?:js|css|componentes)\/.+)$/.exec(ruta); if (v) ruta = v[2];
  const f = path.resolve(PUBLICO, ruta.slice(1)), tipo = TIPOS[path.extname(f)];
  const s = f.startsWith(PUBLICO + path.sep) && tipo && await fs.promises.stat(f).catch(() => null);
  if (!s || !s.isFile()) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("No encontrado"); }
  const etag = `"${s.size.toString(36)}-${Math.floor(s.mtimeMs).toString(36)}"`;
  res.setHeader("ETag", etag); res.setHeader("Cache-Control", v?.[1] === VERSION ? "public, max-age=31536000, immutable" : "no-cache");
  if (req.headers["if-none-match"] === etag) { res.writeHead(304); return res.end(); }
  res.writeHead(200, { "Content-Type": tipo, "Content-Length": s.size });
  if (req.method === "HEAD") return res.end();
  fs.createReadStream(f).on("error", () => res.destroy()).pipe(res);
}

const CSP = "default-src 'self'; script-src 'self' https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com/gsi/style; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' https://accounts.google.com/gsi/; frame-src https://accounts.google.com/gsi/; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
http.createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff"); res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups"); res.setHeader("Content-Security-Policy", CSP);
  try {
    if (LOCAL && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || "")) throw aviso(403, "No permitido");
    if (MUDADO) {
      if (req.url.startsWith("/api/")) throw aviso(410, `Cenit se mudó a ${MUDADO}`);
      const a = /^\/privacidad/.test(req.url) ? "/privacidad" : "/";
      res.writeHead(302, { Location: MUDADO + a, "Cache-Control": "no-store" }); return res.end();
    }
    let ruta; try { ruta = decodeURIComponent(req.url.split("?")[0]); } catch { throw aviso(400, "Dirección no válida"); }
    if (ruta.includes("\0")) throw aviso(400, "Dirección no válida");
    if (ruta.startsWith("/api/")) return await api(req, res, ruta);
    if (req.method !== "GET" && req.method !== "HEAD") throw aviso(405, "No permitido");
    await estatico(req, res, ruta);
  } catch (e) {
    if (!e.codigo) console.error(e);
    if (res.headersSent) return res.destroy();
    if (!req.complete) res.setHeader("Connection", "close");
    json(res, { error: e.codigo ? e.message : "Error del servidor" }, e.codigo || 500);
  }
}).listen(PORT, LOCAL ? "127.0.0.1" : undefined, () => console.log(`Cenit lista en http://localhost:${PORT}. Datos: ${DATOS}. Google: ${CLIENTE ? "conectado" : "sin configurar"}${LOCAL ? ". Modo local" : ""}`));
