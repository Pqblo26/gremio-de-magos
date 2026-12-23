// Se ejecuta tras Vite: los nombres de JS ya incluyen la huella de la versión.
// Solo se precarga el juego básico. Las ilustraciones y la música son opcionales.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const dist = 'dist';
const rutas = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter(e => e.isFile())
  .map(e => join(e.parentPath, e.name).replaceAll('\\', '/').slice(dist.length + 1))
  .filter(p => /^(index\.html|manifest\.webmanifest|icon-\d+\.png|assets\/[^/]+\.(js|css)|assets\/(sprites|fondos|viajeros|animaciones)\/(mascaras\/)?[^/]+\.png|assets\/(aldea|iconos)\.(png|json)|assets\/fuentes\/[^/]+\.woff2)$/.test(p))
  .sort();
if (!rutas.includes('index.html') || !rutas.some(p => p.endsWith('.js'))) throw Error('Compilación incompleta');
const hash = createHash('sha256');
for (const ruta of rutas) hash.update(ruta).update(readFileSync(join(dist, ruta)));
const version = hash.digest('hex').slice(0, 20);
const worker = join(dist, 'sw.js');
const original = readFileSync(worker, 'utf8');
writeFileSync(worker, original.replace('/* LISTA */ []', JSON.stringify(rutas)).replace('/* VERSION */ "dev"', JSON.stringify(version)));
console.log('Inicio sin conexión preparado para ' + rutas.length + ' archivos.');
