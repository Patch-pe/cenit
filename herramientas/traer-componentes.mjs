// Copia la última versión de tus componentes a la app: npm run componentes
import { cp, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const de = new URL('../../componentes/', import.meta.url), a = new URL('../public/componentes/', import.meta.url);
for (const c of ['reloj-solar', 'subida-progreso', 'figura-luz', 'calendario-espiral', 'hoja-dia', 'contador-agua', 'carpeta-archivos', 'numero-puntos', 'regla-luz']) {
  const f = new URL(`${c}/${c}.js`, de);
  await access(f); await cp(fileURLToPath(f), fileURLToPath(new URL(`${c}.js`, a)));
  console.log('Copiado', c);
}
