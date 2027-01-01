// Prepara la versión para GitHub Pages en `sitio/`: npm run pagina
import { cp, rm, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const de = fileURLToPath(new URL('../public', import.meta.url)), a = fileURLToPath(new URL('../sitio', import.meta.url));
await rm(a, { recursive: true, force: true }); await cp(de, a, { recursive: true });
await rm(a + '/privacidad.html'); // describe la versión con servidor y cuentas de Google
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'self'";
const f = a + '/index.html', s = await readFile(f, 'utf8'), marca = '<meta charset="utf-8">';
if (!s.includes(marca)) throw new Error('No encuentro dónde marcar la página');
await writeFile(f, s.replace(marca, `${marca}\n<meta http-equiv="Content-Security-Policy" content="${CSP}">\n<meta name="cenit-modo" content="navegador">`));
console.log('Lista en', a);
