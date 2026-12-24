# Guía de estilo visual

Idea: **la escena es el menú**. No hay cuadros encima de un fondo: los personajes, grandes y de pie sobre círculos mágicos, son lo que se mira y lo que se pulsa. Alrededor, cielo de noche, constelaciones y runas.

**Quién sale y cómo.** En los menús, siempre la ilustración: `viva` para la figura principal, `cuerpo` para grupos de pie en una escena, `busto` en filas y estanterías, `retrato` cuando solo cabe la cara. Los chibis, solo en la aldea, en el mapa del Viaje y en los combates.

- **Navegar**: una rueda de runas a la izquierda y las pestañas arriba, en línea, con la actual en grande (`marco.js`, `magia.js`).
- **Dos bandos**: la pantalla se parte en diagonal, cada grupo en su lado y un «VS» en medio (`careo`, `bando` y `hueste` en `careo.js`).
- **Elegir uno de varios**: figuras en fila con su botón debajo (`eleccion`) o escenas altas inclinadas (`ofrendas`). Nunca tarjetas iguales con texto.
- **Un personaje**: figura enorme en el centro y, a la derecha, pentágono de atributos y hechizos en runas (`quien`).
- **Avanzar**: rombos unidos por una línea (`senda`).
- Los datos van sueltos sobre el paisaje, con sombra de tinta. Los estilos están en `magia.css` (gremio) y `modos.css` (modos, combates y pantallas 16:9).

## Tres capas

1. `#escenario` (`src/interfaz/escenario.js`): el paisaje vivo, en WebGL. Viento, agua, luces, clima, día, noche y estaciones.
2. `#game` (Phaser, transparente): combates, ventanas y las pantallas de dentro de Viaje y Examen.
3. `#capa` (`src/interfaz/capa.js` + `interfaz.css`): pantallas grandes en HTML: portada, fundar, aldea, entrada a los modos, equipo, mejorar, banners, guía y mapa del Viaje. Todas las secciones del gremio son HTML y comparten el marco de `marco.js` (`pintarSeccion`: título, menú y avisos). Torre, Reto semanal y Aula usan `pintarModo`. Al repintar una lista larga, usar `enSuSitio()` para no perder el desplazamiento.

Solo hay una pantalla HTML a la vez. `pintar(escena, html, { pin, acciones })` la dibuja y `quitar()` la retira. Un botón lleva `data-a="accion:argumento"`. Las ventanas que van encima (ficha, sonido) se abren con `ventana()` de `src/interfaz/ventana.js`; se cierran con Escape o pulsando fuera. Las medidas van en rem: 128 × 72 rem caben siempre, y 1 rem son 10 unidades del diseño de Phaser.

## Colores

| Color | Significado |
|---|---|
| Crema `0xfff6e0` | Botones normales y texto |
| Noche `#151031` | Velos, cartas de combate y ventanas |
| Tinta `0x2a2042` | Bordes, texto y barras vacías |
| Verde `0x63d14f` | Seguir: jugar, entrar, confirmar |
| Amarillo `0xffc93c` | Lo que está elegido |
| Azul `0x4aa3f0` | Información y acciones secundarias |
| Rojo `0xef5a66` | Rival, peligro y avisos |

Cada modo tiene además su color (`COLOR` en `src/interfaz/modos.js`).

## Piezas de Phaser (`src/core/ui.js`)

| Pieza | Uso |
|---|---|
| `panel` / `marco` | Panel crema. Un borde de color marca la rareza o lo elegido. |
| `boton` | Crema por defecto. `fill: 0x3a3218` sale verde; `COL.elegido` o `setBorde(COL.oro)`, amarillo. |
| `banda` | Cabecera crema de lado a lado, para que los textos de arriba no floten sobre el dibujo. |
| `cinta`, `barra` | Rótulos y barras. |

## Texto

- **Grimorio Pixel** (Almendra pixelada, licencia OFL) en títulos, botones y nombres. **Grimorio Lisa** (Almendra negrita sin pixelar y con cifras retocadas en `scripts/fuente-lisa.py`, OFL; `dato: true` en `texto()`, `--dato` en CSS; los atributos y sus cifras van sin negrita: `dato: 'fino'`, peso 400) en estadísticas, hechizos y premios. **Nunito** en descripciones y frases.
- `texto()` elige la letra sola: pixel desde 26 px o si es un rótulo corto. Se fuerza con `{ pixel: true }` o `{ pixel: false }`.
- A la letra pixel le faltan ★ ☆ ♥ ♡ → y el signo menos: esos salen en Nunito.
- La tinta se elige según lo que haya debajo. Un texto suelto pequeño recibe una plaquita crema. Si dibujas una superficie propia con `Graphics`, avisa con `zona()`.

## Enseñar antes que escribir (`src/interfaz/estampa.js`)

Una pantalla no puede ser solo texto. Usa `estampa` para el lugar y la gente, `tablero` para las formaciones y `efectos8` o `pago` para lo que se gana o se pierde (icono y cifra, verde o rojo). El texto que quede, en una frase.

## Escenarios (`src/core/fondos.js`)

- Pantallas 640×360 (el mapa, 768×340), batallas por turnos 640×260 y batallas desde arriba 640×360.
- `fondo(escena, nombre, opciones)` pone el paisaje vivo. Su máscara, si la tiene, está en `fondos/mascaras/` y dice qué se mueve: viento, agua y brillo.
- Para cambiar uno basta con sustituir el PNG por otro del mismo tamaño. Los originales están en la carpeta `arte/fondos` del proyecto.

## Combate

- Los mandos son HTML encima de Phaser: `turnos.js` (por turnos) y `campal.js` (Examen). Phaser solo pinta campo, personajes y efectos. Lo que se dice con una cara o un icono no se escribe.

- `campoDe` (`hudCombate.js`) decide el campo según el modo, la era, la aldea o el rival. Nunca un campo de fútbol.
- Los hechizos se dibujan con `pixelFx.js` sobre la rejilla de 2×2, sin círculos suaves.

## Pantalla completa

- El diseño de Phaser es 1280×720 y queda centrado. `vista` (`src/core/pantalla.js`) dice qué parte se ve de verdad.
- Una banda o un velo se dibuja con las medidas de `SOBRA`, no con 1280.
- Los textos usan `nitidez()`; las texturas de pixel art, `pixelar()`.
- Retratos: `busto()` en Phaser y `retrato()` en HTML. En una lista, mejor la cara de cerca que el cuerpo entero pequeño.
