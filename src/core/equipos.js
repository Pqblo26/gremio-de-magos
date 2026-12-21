import { DATA } from './data.js';
import { ausente } from './encargos.js';

export function estadoEquipo(e,grupo) {
  if (!grupo || !DATA.formaciones[grupo.formacion] || grupo.titulares.length !== 5 ||
    new Set(grupo.titulares).size !== 5) return { listo:false, motivo:'Faltan titulares' };
  const id = grupo.titulares.find(p => !e.plantel.includes(p) || ausente(e,p) || !DATA.personajes[p]);
  const motivo = id ? (DATA.personajes[id]?.nombre || 'Carta retirada') +
    (e.mentor === id ? ' está enseñando' : ausente(e,id) ? ' está de viaje' : ' no está en el gremio') : '';
  return { listo:!id,motivo };
}

export function guardarEquipo(e,i) {
  if (![0,1,2].includes(i) || !estadoEquipo(e,e).listo) return false;
  e.equipos ??= {};
  e.equipos[i] = { titulares:[...e.titulares],formacion:e.formacion };
  return true;
}

export function usarEquipo(e,i) {
  const grupo = e.equipos?.[i];
  if (!estadoEquipo(e,grupo).listo) return false;
  e.titulares = [...grupo.titulares];
  e.formacion = grupo.formacion;
  return true;
}
