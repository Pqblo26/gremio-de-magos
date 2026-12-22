// Se guarda un acumulado por carta y gremio, no el historial de cada golpe.
export const CATEGORIAS = [
  ['kos','KO'],['dano','Daño'],['sello','Sello'],['cura','Curación'],['escudo','Protección'],
];

export function acumular(e,gremio,filas) {
  if (!filas) return;
  e.rendimiento ??= {};
  for (const f of filas) {
    const clave = gremio + '/' + f.id;
    const r = e.rendimiento[clave] ??= { gremio,id:f.id,pj:0 };
    r.pj++;
    for (const [k] of CATEGORIAS) r[k] = (r[k] || 0) + f[k];
  }
}

export function ranking(e,k,propios = false) {
  return Object.values(e.rendimiento || {}).filter(r => (!propios || r.gremio === 0) && r[k] > 0)
    .sort((a,b) => b[k]-a[k] || a.pj-b.pj || a.gremio-b.gremio || a.id.localeCompare(b.id));
}

export function premiosAnuales(e) {
  return CATEGORIAS.flatMap(([k]) => {
    const orden = ranking(e,k);
    if (!orden.length) return [];
    const ganadores = orden.filter(r => r[k] === orden[0][k]);
    return [{ k,valor:orden[0][k],ganadores:ganadores.map(r => ({gremio:r.gremio,id:r.id})) }];
  });
}
