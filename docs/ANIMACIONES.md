# Animaciones de ataque

Los 50 personajes de la obra tienen su ataque aprobado por Pablo dentro del juego. También las collabs y las variantes de Navidad y Año Nuevo. Las de San Valentín todavía usan el sprite quieto.

Hay dos cosas distintas:

- **Combates**: `public/assets/animaciones/<id>.png`, una hoja por personaje, con su ficha en `src/data/animaciones.json`. Se generan con `python3 scripts/hojas-ataque.py <carpeta definitivas>`; no se editan a mano.
- **Escena completa**: `public/assets/ataques/<id>.webp`, con efectos y escenario. Se ve con «Ver ataque» en la ficha y se descarga solo al pedirla. Se generan con `python3 scripts/escenas-ataque.py <carpeta demo>`.

## La ficha de una hoja

```json
"stark": {
  "ruta": "assets/animaciones/stark.png",
  "celda": [96, 80],
  "ataque": { "cuadros": [0, 1, 2, 3, 4, 5, 6, 7, 8, 8, 8, 8], "fps": 14, "impacto": 5 },
  "correr": { "cuadros": [11, 12, 13, 14, 15, 16], "fps": 12 }
}
```

- El índice 0 es la esquina superior izquierda y se recorre por filas. Sin `celda`, las celdas son de 64 × 64.
- El muñeco de 64 px va centrado y apoyado abajo en la celda, con el mismo hueco a los dos lados, para poder voltearlo sin que salte.
- `impacto` es la posición dentro de `cuadros` en la que llega el golpe: el daño, el proyectil o el rayo salen en ese momento.
- `correr` solo lo tienen los que pelean cuerpo a cuerpo: van corriendo hasta el rival y vuelven.
- `reposo` es opcional; si falta, en reposo se ve el sprite quieto.
- `gigante`: Revolte y Einsam se dibujan al doble que los demás en combate, también en reposo. En menús y retratos siguen con su sprite de 64 px.
- La carta de la obra hereda la hoja de su base (`fern_inicio` usa la de `fern`). Una variante o collab necesita su propia entrada.
- Si la hoja falta o no es válida, se queda el sprite quieto y el combate sigue igual. La animación nunca interviene en el cálculo del daño.
