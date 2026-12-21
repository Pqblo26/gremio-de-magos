# Registro de desarrollo

## 21 de diciembre de 2026 · Inicio de la rama de desarrollo

- **Punto de partida** — `codex/desarrollo` se creó desde `main` en [9dd8df1](https://github.com/Pqblo26/gremio-de-magos/commit/9dd8df104d1a18b6da19bd67426639d133f51962). [Historial del registro](https://github.com/Pqblo26/gremio-de-magos/commits/codex/desarrollo/docs/REGISTRO.md).
- **Decisión de Pablo** — Actualmente no hay jugadores activos. El objetivo es abrir el juego a todo el público cuando esté terminado. La fecha de Navidad del traspaso queda como referencia provisional. La web de pruebas ya es accesible públicamente.
- **Comprobaciones** — La [ejecución 44](https://github.com/Pqblo26/gremio-de-magos/actions/runs/50845113418) compiló y desplegó correctamente la versión de partida. La página y el JavaScript principal respondieron con HTTP 200. No se han probado partidas completas.
- **Alcance** — Solo documentación en la rama de desarrollo. Sin cambios de jugabilidad, equilibrio, guardado ni arte.
- **Pendiente** — Validar la compilación en la rama antes de integrar cambios en `main`. Revisar la caché y completar una temporada de Historia, un Viaje y un Examen.

## 21 de diciembre de 2026 · Primeros hitos jugables

### Decisiones de Pablo
- Plantilla de Historia sin límite, con cinco titulares. Se descarta la propuesta de 16 plazas y sustituciones de colección. Examen y Viaje mantienen los límites de cada expedición.
- Una ilustración de 512 × 512 por personaje. Pablo y Claude preparan el arte en PixelLab. Ninguna ilustración nueva integrada. Se conservan los sprites de combate de 64 × 64.
- Música aplazada hasta que Pablo aporte los archivos. No se ha modificado el audio. Aclarar las condiciones de distribución antes de incluir grabaciones en la web pública.

### Cambios en codex/desarrollo
- d480196, 3e8649e, 48abffe · Compilación y pruebas remotas en Node 22 y Chrome. No despliegan Pages. Las firmas pueden ser nulas.
- 5adfa5a · Viaje exige vencer a los cuatro jefes. Entrenar y visitar pueblos cuesta años sin saltar de era. Salida de ruinas si se retira todo el grupo.
- 93dcd71 · Examen conserva rival, equipo y vida al interrumpir una prueba. Se vuelve a la preparación del combate.
- 4f22674, 6474c65 · Plantilla sin límite, páginas de 16, selección de titular desde otra página, filtros por rol y promociones, entrenamiento solo con cinco titulares. La despensa comprueba el saldo al confirmar. Una oferta duplicada por un premio se retira. Si no quedan viajeros no se consume el carruaje.
- f0b93cd · Arte bajo demanda, hasta 12 texturas recientes más las que estén en uso, ampliación de ficha y acceso desde la oferta del carruaje. Sin migración de guardado.
- 2aa73d4 · Simulaciones con semilla fija. Contra Halcón Gris en rápida, con el equipo inicial de cada rol y 200 duelos por carta, Frieren gana 154, Fern 144 y Stark 126. Las variantes navideñas ganan entre 177 y 192. Es un rival de referencia, no toda la liga.

### Validación y equilibrio
- [Comprobaciones de la rama](https://github.com/Pqblo26/gremio-de-magos/actions/runs/50859978372). Chrome recorre las pestañas de Historia, 30 jornadas rápidas y la temporada siguiente. Para cubrir las pantallas de Viaje y Examen se inyectan victorias. Se simulan los motores de combate por separado. Queda una revisión visual y manual.
- Las estadísticas y precios siguen intactos. Una carta nueva ya no se liquida por falta de espacio. Al agotarse bronces y platas, el carruaje puede ofrecer cartas más raras de las que quedan. Revisar la economía de colecciones avanzadas.

### Continuación · Liga, carruaje y arranque sin red

- 2288377 · [Curva de dificultad por ronda](https://github.com/Pqblo26/gremio-de-magos/actions/runs/50860184626). Sobre 50 combates independientes por inicial, con cuatro entrenamientos y el grupo de rápida, la final dio 12 victorias a Frieren, ninguna a Fern y ninguna a Stark. El equipo de referencia no reproduce todas las elecciones posibles del draft. Antes de ajustar cifras conviene medir grupos con fichajes, hechizos copiados y otras formaciones.
- 70f056b, 28a67ad, 19e41cc · Calendario y puntos según el ganador real. En lugar de estimar por medias, la resolución rápida usa la IA de la simulación visible y cuenta bajas reales. Fue una recomendación de Codex al consultar Pablo, pendiente de valorar en juego. Cambia la influencia de formaciones, mejoras y vínculos. La tabla de una temporada guardada no recalcula jornadas anteriores.
- [Pruebas de liga](https://github.com/Pqblo26/gremio-de-magos/actions/runs/50860963499) · 20 comparaciones con idéntica semilla, incluido el bonus de la aldea. En el navegador del runner la mediana de la jornada con redibujado fue 9,7 ms. El recorrido ahora juega la primera jornada en simulación con las pausas de animación omitidas y las otras 29 con resultado rápido.
- 5856baf · Los viajeros pendientes sobreviven al cambio de pestaña. Se controla la llegada por hora al actualizar la pantalla. Las tiradas comprueban que el banner siga abierto y que no haya premios pendientes.
- 08073cc · El postbuild de Vite genera la lista y versión de la caché con Node 22. El paquete básico incluye el HTML, el código, los iconos y los sprites. Solo se guardan las ilustraciones vistas. La primera prueba falló al recuperar la portada. Verificar el último resultado del arranque en Chrome tras detener el servidor del juego.
- La rama no publica en Pages. Antes de integrar, verificar visualmente los textos con los PNG definitivos de 512 px y revisar la dificultad del Examen. El audio sigue pendiente de Pablo.

## 21 de diciembre de 2026 · Segunda revisión del Examen

- c489807 · Confirmado en Chrome el arranque sin servidor, con sprite y partida de la segunda temporada. Se ignoran cabeceras Vary al consultar la copia local del juego.
- b550f96 · Cada victoria conserva las ofertas de fichaje y copia al cambiar de pantalla o volver al menú. Se borran al elegir recompensa. El guardado admite partidas anteriores sin ofertas almacenadas.
- [Validación y 300 finales con grupos variados](https://github.com/Pqblo26/gremio-de-magos/actions/runs/50868022340). El recorrido de Chrome ficha, copia y entrena. En simulaciones separadas con cuatro entrenamientos, 2-2-1 gana 20/50 con Frieren, 2/50 con Fern y 7/50 con Stark. Con 1-3-1 y grupos adaptados gana 5, 0 y 1 respectivamente. Son grupos muestreados por rol y rareza, no partidas humanas.
- Próximo paso: revisar las filas por nivel rival del resumen de GitHub Actions y contrastar el resultado con una estrategia de fichajes y copias. Se mantienen los niveles publicados. No se han cambiado las estadísticas ni se ha integrado música o arte.

### Prioridad de Pablo para la próxima sesión · 21 de diciembre

**Avanzar en el desarrollo jugable. Dejar las correcciones de fallos para el final.** Esta instrucción sustituye el próximo paso de revisión indicado arriba. Mantener las comprobaciones automáticas normales. No dedicar la sesión a auditorías, pruebas de equilibrio ni retoques de errores existentes. Propuesta de primer hito jugable: ampliar la gestión de la aldea y las decisiones de temporada en Historia. Consultar antes de cambios estructurales. Mantener plantilla ilimitada, ilustraciones 512 × 512 y música en pausa.

Cierre de pruebas de bd01dd2 · [Resultados](https://github.com/Pqblo26/gremio-de-magos/actions/runs/50868324879). Victorias sobre 50 en formación 2-2-1 con niveles rivales 2 / 1 / 0. Frieren 20 / 36 / 46, Fern 2 / 12 / 25, Stark 7 / 10 / 27. Solo simulación, sin modificar la dificultad. Retomar el ajuste en la fase final.
