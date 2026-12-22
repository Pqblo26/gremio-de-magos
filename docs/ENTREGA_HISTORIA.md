# Historia · Entrega H02

`codex/historia` desde `6900ee5`. Seis secciones y avisos laterales. Estrategia ya no tapa el título. Solo las partidas nuevas desbloquean opciones por jornada. Banners desde el inicio, objetivo en J4, Copa en J8 y docente en T2.

## Liga antes y después

`node pruebas/historia.js 60 26012` en `6553c2d` y tras el ajuste. 540 partidas de cuatro temporadas por versión, 60 por perfil e inicial. Puesto medio antes → después. Sin tiradas ni esperas de seis horas.

| Perfil | T1 | T2 | T3 | T4 |
|---|---|---|---|---|
| Descuidado | 7,19 → 11,50 | 3,52 → 12,21 | 5,14 → 12,35 | 6,41 → 13,54 |
| Normal | 3,62 → 10,29 | 1 → 7,93 | 1 → 7,00 | 1 → 5,90 |
| Experto | 1,45 → 7,92 | 1 → 3,44 | 1 → 2,28 | 1 → 2,08 |

Títulos del experto por cada 180 ligas, de 127/180/180/180 a 0/19/43/73. Diferencia máxima entre iniciales de 1,60 puestos. El oro final medio baja de 40 419 a 20 267, de 13 056 a 4388 y de 9477 a 4726, respectivamente.

## Ajustes de equilibrio

- Niveles iniciales anteriores y nuevos en `league.json`. Antes +1 anual hasta 4 y sin fichajes. Ahora cada rival sigue la tabla `niveles` de T2 a T4, busca un fichaje anual por rol y después sube cada dos años hasta 12.
- Entrenamiento por nivel 0–6. Foco de 1/2/2/3/3/4/4 a 0,5 hasta el nivel 3 y 0,75 después. Vida de 2 × nivel a 0/0,75/1/1,25/1,25/1,5/1,75. Crepes 4→5, pan 3→4, grimorio 3→1.
- Victoria 300→240, empate 150→135, mercado 20→14 por nivel, taquilla de habitantes/40 con máximo 600 a /65 con máximo 280. Exponente de costes 1,6→1,75. Cosecha 28→18, baliza 120→70, encargos cortos 50/15→35/10.
- Posada, leyenda 3600→4900. Probabilidades en % por nivel n, leyenda 2+0,6n→0,5+0,4n y oro 10+2,5n→7+2n. Al agotarse bronce y plata se garantiza una plaza en vez de rellenar tres al azar. Banners y cristales intactos.

## Revisión de Pablo

Textos revisados. Compilación, 90 pruebas y Chrome sin conexión correctos. Revisé capturas de las 22 vistas con 91 cartas y nombre largo.

Prueba una partida antigua con obra o búsqueda activa y otra nueva hasta J10. El simulador usa resultado rápido. Aceptar a todos los viajeros aún da las seis leyendas en T3. Queda validar la liga manual y los cambios paralelos de Claude.
