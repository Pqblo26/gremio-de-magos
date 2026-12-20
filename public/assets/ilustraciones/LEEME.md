# Ilustraciones de personajes

Aquí van las ilustraciones principales (pixel art a escala normal, no chibi). Se ven al abrir carruajes, en los banners, en la ficha y en la colección.

1. Guarda el PNG con el id del personaje, por ejemplo `frieren.png` (o `frieren_invierno.png` para una variante).
2. Añade una línea en `src/data/ilustraciones.json`: `"frieren": "assets/ilustraciones/frieren.png"`.

Si una variante no tiene ilustración propia, usa la de su personaje base. Si no hay ninguna, el juego enseña el sprite de combate.
Tamaño previsto: unos 128 × 128 px de medio cuerpo (pendiente de probar), fondo transparente. El juego la amplía con filtro de píxel nítido.
