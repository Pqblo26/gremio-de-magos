# Hojas de movimiento para PixelLab

El juego ya funciona con los PNG estáticos. No hay hojas de personajes activadas. Pablo y Claude decidirán cuándo añadir las definitivas.

## Exportación

Usa una cuadrícula PNG transparente de celdas de 64 × 64 sin borde ni separación. Mantén el mismo punto de apoyo de los pies y la orientación del PNG estático. Evita recortar automáticamente los fotogramas. Las ilustraciones grandes de 512 × 512 se mantienen aparte.

Coloca la hoja en public/animaciones y registra su ruta relativa en src/data/animaciones.json. Este ejemplo ficticio tiene ocho celdas distribuidas en dos filas de cuatro.

```json
{
  "id_de_carta": {
    "ruta": "animaciones/id_de_carta.png",
    "reposo": { "cuadros": [0, 1, 2, 1], "fps": 6 },
    "ataque": { "cuadros": [3, 4, 5, 6, 7], "fps": 12 }
  }
}
```

- El índice 0 es la esquina superior izquierda. Se recorre cada fila de izquierda a derecha. Se pueden repetir índices. Se admite una sola pista o ambas.
- La carta de la obra puede heredar la hoja de su identidad base. Una variante o colaboración requiere su propia entrada.
- El reposo se repite y el ataque vuelve al reposo o al PNG original. La velocidad visual se adapta al combate sin intervenir en el cálculo de daño ni en el reloj de las acciones.
- Las hojas se piden al entrar en combate. Si faltan, se está sin red o la cuadrícula no es válida, permanece el sprite estático. La portada no las descarga.
- Al integrar la primera hoja real, revisar ambos lados del campo, ataques seguidos, cámara rápida, pausa del Examen, eliminación y vuelta a portada en Chrome. La comprobación automática usa una cuadrícula de prueba creada en memoria.
