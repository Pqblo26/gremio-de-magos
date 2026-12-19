# Sprites

Aquí van tus sprites. Para cambiar el placeholder de un personaje:

1. Guarda la imagen como PNG en esta carpeta, por ejemplo `frieren.png`.
2. Añade una línea en `src/data/sprites.json`: `"frieren": "assets/sprites/frieren.png"`.

La clave es el campo `base` del personaje en `src/data/characters.json`, así que todas
las variantes de Frieren usan `frieren.png` salvo que pongas una propia
(por ejemplo `"frieren_navidad": "assets/sprites/frieren_navidad.png"`, que tiene prioridad).

Tamaño recomendado: 24x28 px o múltiplos. El juego lo escala sin difuminar (pixel art).
Se dibuja mirando a la derecha; el juego lo voltea para el equipo rival.
