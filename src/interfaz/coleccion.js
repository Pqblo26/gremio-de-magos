// Colección: todos los personajes que existen, con los que faltan en sombra.
import { cromo, conVentana } from './capa.js';
import { pintarSeccion } from './marco.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { mediaCon } from '../core/tarjeta.js';
import { disponible } from '../core/descubrimiento.js';
import { modDe } from '../core/progreso.js';
import { abrirFicha } from '../core/ficha.js';

const FILTROS = [['todos', 'Obra y variantes', (c) => c.origen !== 'collab'], ['obra', 'De la obra', (c) => c.origen === 'obra'], ['variantes', 'Variantes', (c) => c.origen !== 'obra' && c.origen !== 'collab'], ['collabs', 'Collabs', (c) => c.origen === 'collab']];
const ORDEN = { obra: 0, variante: 1, collab: 2 }, RANGO = { leyenda: 0, oro: 1, plata: 2, bronce: 3 };

export function mostrarColeccion(scene, { quieta = false } = {}) {
  const e = scene.e, P = DATA.personajes, f = FILTROS.find((x) => x[0] === scene.filtroCol) || FILTROS[0], deObra = new Set(e.plantel.filter((p) => P[p].origen === 'obra').map((p) => P[p].base));
  const todas = Object.entries(P).filter(([id]) => !id.endsWith('_inicio')).sort(([, a], [, b]) => (ORDEN[a.origen] ?? 3) - (ORDEN[b.origen] ?? 3) || (RANGO[a.rareza] ?? 4) - (RANGO[b.rareza] ?? 4));
  const tiene = (id) => e.plantel.includes(id) || (P[id].origen === 'obra' && deObra.has(P[id].base)), n = todas.filter(([id]) => tiene(id)).length;
  if (!quieta) fondo(scene, 'biblioteca');
  const med = (id) => { const m = modDe(e, id); return mediaCon(id, m.nivel, m.extra); };
  pintarSeccion(scene, 'Colección', [`${n} de ${todas.length}`], `<div class="filtros0">${FILTROS.map(([k, x]) => `<button class="btn chico ${k === f[0] ? 'oro' : ''}" data-a="filtro:${k}">${x}</button>`).join('')}${disponible(e, 'vinculos') ? '<button class="btn chico azu" style="margin-left:auto" data-a="ir:vinculos">Álbum de vínculos</button>' : ''}</div>
    <div class="panel album0">${todas.filter(([, c]) => f[2](c)).map(([id]) => `<span class="${tiene(id) ? '' : 'falta'}">${cromo(scene, id, med(id), 9.6, `data-a="ficha:${id}"`)}</span>`).join('')}</div>`, {
    quieta, clase: 'coleccion',
    acciones: { filtro: (k) => { scene.filtroCol = k; mostrarColeccion(scene, { quieta: true }); }, ficha: (q) => conVentana(() => abrirFicha(scene, q, { mods: modDe(e, q), tiene: tiene(q) })) },
  });
}
