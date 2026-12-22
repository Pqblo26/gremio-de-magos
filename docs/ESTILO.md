# Guía de estilo visual

Idea: el juego es un **grimorio abierto delante de un paisaje**. La interfaz es papel, cuero, oro y esmalte; detrás siempre hay un escenario pintado.

## Piezas (`src/core/ui.js`)

| Pieza | Uso |
|---|---|
| `panel` / `marco` | Hoja de pergamino con marco de cuero. Desde 230×100 lleva cantoneras de oro. Con `liso` se quitan. |
| `boton` | Cuero marrón. Principal: `fill: 0x3a3218` (sale esmalte azul). Verde `0x315544` para aceptar, granate `0x663344` para lo peligroso. Desde 110 px de alto y con relleno claro es una carta de pergamino. |
| `cinta` | Título importante (victoria, duelo). |
| `separador`, `barra`, `barraMarco` | Divisiones y barras. |
| `hornacina` (`tarjeta.js`) | Nicho para el retrato de un personaje. |
| `ventana` (`fondos.js`) | Trozo de un escenario con marco. |
| `medalla` (`mapaViaje.js`) | Paradas y progreso. |

## Texto

- Nunito para leer, Cinzel desde 26 px para títulos. Las dos están en `public/assets/fuentes/`.
- Usa los colores de `HEX` por su significado (`oro`, `tenue`, `vida`, `mal`…). **La tinta se elige sola** según lo que haya debajo: marrón sobre pergamino, clara sobre cuero.
- Un texto suelto de menos de 24 px sobre el paisaje recibe una placa oscura. Con `sinPlaca: true` se evita.
- Si dibujas una superficie propia con `Graphics`, avisa con `zona(g, x, y, w, h, color)` para que los textos la conozcan.

## Escenarios (`src/core/fondos.js`)

- Pantallas 640×360, batallas por turnos 640×260 y batallas desde arriba 640×360. Se muestran ×2.
- `fondo(escena, nombre, { velo })` pone el paisaje con sus partículas. Cada sección y cada era tiene el suyo.
- Para cambiar uno basta con sustituir el PNG de `public/assets/fondos/` por otro del mismo tamaño.
- Los originales y los guiones de montaje están en la carpeta `arte/fondos` del proyecto.

## Combate

- `campoDe` (`hudCombate.js`) decide el campo según el modo, la era del Viaje, la fase de la aldea o el rival. Nunca un campo de fútbol.
- Los hechizos se dibujan con `pixelFx.js` sobre la rejilla de 2×2, sin círculos suaves.

## Pantalla completa

- El diseño sigue siendo 1280×720 y queda centrado. `vista` (`src/core/pantalla.js`) dice qué parte se ve de verdad: puede sobrar sitio a los lados, o arriba y abajo.
- Un fondo pasa por `fondo()` o `cubrir()`. Una banda o un velo se dibuja con las medidas de `SOBRA`, no con 1280.
- Los textos usan `nitidez()`; las texturas de pixel art, `pixelar()`.
- Retratos: `busto()` recorta la cara. En una lista, mejor la cara de cerca que el cuerpo entero pequeño.
