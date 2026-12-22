// Salir de un modo: se vuelve a la plaza de la aldea o, si aún no hay gremio, a la portada.
export function volverAldea(scene) {
  let hay = false;
  try { hay = !!JSON.parse(localStorage.getItem('gremio_historia'))?.nombre; } catch { /* sin almacenamiento */ }
  scene.scene.start(hay ? 'Historia' : 'Title');
}
