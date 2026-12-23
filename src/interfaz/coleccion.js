// Colección: los personajes de pie en las baldas de la biblioteca; los que faltan, en sombra. El elegido, de cerca.
import { viva, t, nombre, letra, urlSprite, enSuSitio } from './capa.js';
import { auraDe, LUZ } from './magia.js';
import { pintarSeccion } from './marco.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { mediaCon, ROL } from '../core/tarjeta.js';
import { disponible } from '../core/descubrimiento.js';
import { modDe } from '../core/progreso.js';
import { abrirFicha } from './ventana.js';

const FILTROS = [['todos', 'Obra y variantes', (c) => c.origen !== 'collab'], ['obra', 'De la obra', (c) => c.origen === 'obra'], ['variantes', 'Variantes', (c) => c.origen !== 'obra' && c.origen !== 'collab'], ['collabs', 'Collabs', (c) => c.origen === 'collab']];
const ORDEN = { obra: 0, variante: 1, collab: 2 }, RANGO = { leyenda: 0, oro: 1, plata: 2, bronce: 3 };

export function mostrarColeccion(scene, { quieta = false } = {}) {
  const e = scene.e, P = DATA.personajes, f = FILTROS.find((x) => x[0] === scene.filtroCol) || FILTROS[0], deObra = new Set(e.plantel.filter((p) => P[p].origen === 'obra').map((p) => P[p].base));
  const todas = Object.entries(P).filter(([id]) => !id.endsWith('_inicio')).sort(([, a], [, b]) => (ORDEN[a.origen] ?? 3) - (ORDEN[b.origen] ?? 3) || (RANGO[a.rareza] ?? 4) - (RANGO[b.rareza] ?? 4));
  const tiene = (id) => e.plantel.includes(id) || (P[id].origen === 'obra' && deObra.has(P[id].base)), n = todas.filter(([id]) => tiene(id)).length;
  if (!quieta) fondo(scene, 'biblioteca');
  const med = (id) => { const m = modDe(e, id); return mediaCon(id, m.nivel, m.extra); };
  const RAR = { bronce: 'Bronce', plata: 'Plata', oro: 'Oro', leyenda: 'Leyenda' }, lista = todas.filter(([, c]) => f[2](c)), id = lista.some(([q]) => q === scene.verCol) ? scene.verCol : (lista.find(([q]) => tiene(q)) || lista[0])[0], C = P[id], mio = tiene(id);
  const re = () => enSuSitio('.baldas12', () => mostrarColeccion(scene, { quieta: true }));
  pintarSeccion(scene, 'Colección', [`${n} de ${todas.length}`], `
    <div class="abs filtro12 arriba12 luz12">${FILTROS.map(([k, x]) => `<button class="${k === f[0] ? 'si' : ''}" data-a="filtro:${k}">${x}</button>`).join('')}${disponible(e, 'vinculos') ? '<button class="btn chico azu" data-a="ir:vinculos">Álbum de vínculos</button>' : ''}</div>
    <div class="abs baldas12">${lista.map(([q]) => `<button class="${tiene(q) ? '' : 'falta12'} ${q === id ? 'si' : ''}" data-a="ver:${q}" data-ficha="${q}" style="--c:${auraDe(q)}" aria-label="${t(nombre(q))}"><i class="px" style="background-image:url(${urlSprite(q)})"></i><b>${med(q)}</b></button>`).join('')}</div>
    <div class="abs vitrina12 ${mio ? '' : 'falta12'}" style="--c:${auraDe(id)}">${viva(id, 52, '')}<div><b class="nomb12" style="font-size:${letra(id, 4.6, 14)}rem">${t(nombre(id))}</b><span class="luz12"><b style="color:var(--c)">${RAR[C.rareza]}</b> · <b style="color:${LUZ[C.rol]}">${ROL[C.rol]}</b>${C.variante ? ` · ${t(C.variante)}` : ''}</span><button class="btn chico ${mio ? 'oro' : ''}" data-a="ficha:${id}">Ver ficha</button></div></div>`, {
    quieta, clase: 'coleccion12', libre: true, vela: 'der12', bolsas: '',
    acciones: { filtro: (k) => { scene.filtroCol = k; mostrarColeccion(scene, { quieta: true }); }, ver: (q) => { scene.verCol = q; re(); }, ficha: (q) => abrirFicha(scene, q, { mods: modDe(e, q), tiene: tiene(q) }) },
  });
}
