# Música del juego

Deja aquí los archivos de música (mp3, ogg o m4a) y escribe su nombre en `pistas.json`.
Ejemplo:

```json
{
  "titulo": "tema principal.mp3",
  "gremio": "gremio.mp3",
  "aldea": "",
  "viaje": "viaje.mp3",
  "combate": "batalla.ogg",
  "jefe": "jefe.mp3",
  "examen": "examen.mp3",
  "victoria": "victoria.mp3",
  "derrota": ""
}
```

- Una pista vacía usa la música original del juego (o silencio en victoria y derrota).
- `victoria` y `derrota` suenan una sola vez; las demás se repiten en bucle.
- Cada jugador puede además poner su propia música en Opciones > Sonido; esa manda sobre estos archivos y solo se guarda en su navegador.
- Lo que pongas aquí se publica con el juego si lo subes al repositorio.
