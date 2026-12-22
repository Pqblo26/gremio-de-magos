import etapas from '../data/historia.json' with { type: 'json' };

// Solo las fundaciones nuevas llevan la marca. Las anteriores conservan todos los accesos.
export function disponible(e, id) {
  if (!e.descubrimiento) return true;
  const paso = etapas.find(p => p.abre.includes(id));
  return !paso || e.temporada > paso.temporada ||
    (e.temporada === paso.temporada && e.jornada + 1 >= paso.jornada);
}

export function novedad(e) {
  return e.descubrimiento && etapas.find(p => p.temporada === e.temporada && p.jornada === e.jornada + 1)?.aviso;
}

export function apertura(e,id) {
  const etapa = etapas.find(p => p.abre.includes(id));
  return e.descubrimiento && etapa?.temporada === e.temporada ? etapa.jornada : 1;
}
