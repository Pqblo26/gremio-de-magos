# Ilustraciones de personajes

Las ilustraciones principales (pixel art de cuerpo entero, no chibi). Se ven en todos los menús; los chibis de `assets/sprites` quedan para la aldea y los combates.

1. Guarda el PNG con el id de la carta, por ejemplo `frieren.png` o `frieren_navidad.png`: 256 × 256 px, fondo transparente, los pies a pocos píxeles del borde de abajo.
2. Añade su ruta en `src/data/ilustraciones.json`.
3. Añade dónde tiene la cabeza en `src/data/caras.json`: `[x del centro, y de los ojos, tamaño de la cabeza]`. De ahí salen las caras y los bustos.

Si una variante no tiene ilustración propia, usa la de su personaje base. Si no hay ninguna, el juego enseña el chibi.
