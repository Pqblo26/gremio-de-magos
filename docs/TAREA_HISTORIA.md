# H02 · Historia ordenada y difícil

Encargo de Pablo para el Codex principal. Rama de trabajo `codex/historia`, creada desde `claude/correcciones`. Hay margen para una sesión larga, pero cada hito debe quedar terminado, probado y subido antes de empezar el siguiente. Si se acaba la sesión, lo ya subido tiene que funcionar.

## Lo que quiere Pablo

- **El juego tiene que ser difícil, no una locura.** Ganar la liga debe costar varias temporadas y buenas decisiones. Perder tiene que poder explicarse.
- No quiere más mecánicas ahora. Hay que ordenar, equilibrar y pulir las que existen.
- El lanzamiento con el banner de Navidad sigue programado antes del 31-12-2026.

## Hito 1 · Menú de Historia

Hoy hay 10 pestañas en el lateral y varias pantallas más escondidas en botones. En la Sede, el botón «Estrategia» tapa el título.

- Dejar **seis secciones como máximo** en el lateral. Propuesta: Sede, Equipo, Liga, Aldea, Viajeros y Colección. Las demás pantallas pasan a subpestañas dentro de su sección, siempre en el mismo sitio y con el mismo aspecto.
- Reparto propuesto. Equipo: alineación, mis equipos, vínculos, despensa, trayectorias. Liga: clasificación, calendario, copa, líderes, temporada. Aldea: edificios, obras públicas, encargos. Viajeros: carruaje, buscar viajeros, banners. Escudo, estrategia y agenda se abren desde la Sede.
- Ninguna pantalla se pierde. Se llega a todas en dos clics como máximo. Los avisos (carruaje listo, encargo de vuelta, obra terminada) se ven en el lateral.
- Los consejos de primera visita (`src/core/consejos.js`) siguen saliendo en su pantalla.
- Ningún texto o botón se solapa a 1280 × 720. Comprobarlo con capturas de todas las pantallas, también con nombres largos y una plantilla de más de 60 cartas.

## Hito 2 · Descubrir el juego poco a poco

Una partida nueva enseña demasiado a la vez.

- Al empezar solo se ven Sede, alineación, liga, aldea y carruaje. Lo demás se abre durante la primera temporada, con un aviso corto que explica para qué sirve. Orden orientativo: despensa y entrenamiento en la jornada 2, estrategia en la 3, encargos en la 5, copa en la 8, obras y posada en la 10, trayectorias en la temporada 2.
- Los banners se ven desde el principio, porque son el gancho del lanzamiento.
- Las condiciones van en un JSON de `src/data`. **Las partidas que ya existan no pierden acceso a nada** que tuvieran abierto o en marcha.

## Hito 3 · Medir la dificultad

Crear `pruebas/historia.js`, un simulador con semilla que juegue temporadas completas con el motor real, incluidos ingresos, entrenamiento, carruajes, aldea y compras. Tres perfiles de jugador:

1. **Descuidado.** Alineación automática, no entrena ni gasta.
2. **Normal.** Entrena, mejora la aldea y compra algo cada pocas jornadas.
3. **Experto.** Usa estrategia, encargos, obras, posada y docente.

Al menos 20 partidas de 4 temporadas por perfil e inicial. Sacar una tabla con el puesto medio, los títulos, el oro acumulado, la fase de la aldea y las cartas leyenda. El guion debe terminar en un par de minutos.

## Hito 4 · Ajustar la dificultad y la economía

Objetivos provisionales:

| Perfil | Temporada 1 | Temporada 2 | Temporada 3 | Temporada 4 |
| --- | --- | --- | --- | --- |
| Descuidado | 11.º-15.º | 11.º-15.º | 12.º-16.º | 12.º-16.º |
| Normal | 7.º-11.º | 5.º-9.º | 3.º-7.º | 2.º-6.º |
| Experto | 4.º-8.º | 2.º-5.º | gana 1 de cada 4 | gana entre 1 de cada 3 y 1 de cada 2 |

- Los tres iniciales deben quedar a menos de dos puestos de media entre sí.
- Hoy los rivales suben un nivel por temporada y se paran en el 4, así que a la larga dejan de ser un reto. Hacer que sigan mejorando de forma creíble, con mejores fichajes y no solo con más nivel.
- El oro tiene que obligar a elegir. Si un perfil acumula oro sin nada que comprar, revisar los costes. Vigilar las rutas comerciales de las obras, los encargos cortos y las leyendas de la posada.
- No subir los precios de los banners ni bajar los cristales que se ganan.
- Ajustar sobre todo en `league.json`, `village.json`, `encargos.json`, `obras.json`, `busqueda.json`, `objetivos.json` y `copa.json`. Apuntar el valor anterior y el nuevo de cada cambio.

## Hito 5 · Pulido

Solo si sobra sesión. Revisar textos de Historia: español de España, frases cortas y sin jerga interna. Quitar o rehacer cualquier pantalla que resulte confusa, y decir cuál y por qué.

## Límites

- Se pueden tocar: `HistoriaScene.js`, `TitleScene.js`, los módulos de `src/core` que solo usa Historia, sus JSON y pruebas nuevas en `test/historia.test.js` y `pruebas/historia.js`.
- **No tocar:** `src/battle`, `BattleScene.js`, `TurnBattleScene.js`, `ResultScene.js`, `ExamenScene.js`, `ViajeScene.js`, `TorreScene.js`, `SemanalScene.js`, sus módulos y datos, `characters.json`, `skills.json`, `banners.json`, `src/core/pendiente.js`, ilustraciones, música ni `main`. Claude trabaja ahí a la vez. Si hace falta un cambio, escribirlo en la entrega.
- Los guardados anteriores tienen que seguir cargando. Sin migraciones destructivas ni dependencias nuevas.
- Si cambia la posición de los botones, actualizar `pruebas/partidas.js` para que siga recorriendo el juego. No quitar comprobaciones.

## Entrega

- Commits pequeños en español, uno o más por hito, y push tras cada hito.
- Antes de cada push: `npm run build`, `node --test` y `node pruebas/navegador.js`.
- Escribir la entrega en `docs/ENTREGA_HISTORIA.md`, **en una página como mucho**: qué ha cambiado, tabla de dificultad antes y después, qué no se ha podido hacer y qué debería probar Pablo. No tocar `REGISTRO.md` ni `TURNOS.md`.
- Abrir una PR hacia `codex/desarrollo` sin fusionarla.
