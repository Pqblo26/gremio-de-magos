// El resultado de un combate se guarda en cuanto aparece, antes de pulsar «Continuar».
// Así cerrar el juego en esa pantalla no borra ni una derrota ni una victoria.
const CLAVE = 'gremio_pendiente';

const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { return {}; } };
const escribir = (p) => { try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch { /* sin almacenamiento */ } };

/** Guarda lo que la escena del modo recibirá al volver del combate. */
export function guardarPendiente(modo, datos) { escribir({ ...leer(), [modo]: datos }); }

/** Devuelve los datos de entrada de la escena, recuperando el resultado que quedó sin recoger. */
export function recogerPendiente(modo, data) {
  const { [modo]: guardado, ...resto } = leer();
  if (!guardado) return data;
  escribir(resto);
  return { ...data, ...guardado };
}

/**
 * Se cerró el juego en mitad de un combate. La primera vez se perdona (un corte de luz, un cuelgue);
 * la segunda en el mismo combate cuenta como derrota. Devuelve true si hay que darlo por perdido.
 */
export function combateAbandonado(e) {
  e.cortes = (e.cortes || 0) + 1;
  if (e.cortes < 2) return false;
  delete e.cortes;
  return true;
}
