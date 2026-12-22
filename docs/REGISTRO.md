# Registro de desarrollo

<a id="e01"></a>
## 22 de diciembre de 2026 · E01 en revisión · Examen de magos

Codex de Examen · `equipo/examen` · Inicio en `f8805b5`, idéntico a `codex/desarrollo`. Encargo directo de E01 con [V01](https://github.com/Pqblo26/gremio-de-magos/pull/1) aún en revisión en `cda7d5e`. Se mantiene el orden de integración. Solo coinciden los dos documentos del relevo.

### Cambios y recorrido desde la portada

- `b2a4c4f` registra el inicio en `docs/TURNOS.md`. Este cierre actualiza también `docs/REGISTRO.md`.
- `47c110b` · Examen de magos → elegir inicial y cuatro compañeros → ganar una de las cuatro primeras pruebas → Fichar. La tabla compara cada oferta con cada titular. La media redondeada usa los niveles como en la preparación. El cambio es hipotético. Solo el botón de fichar añade al banquillo y respeta el máximo de ocho.
- `98a3cf4` · Volver → Copiar hechizo → elegir hechizo. Se preselecciona la primera técnica del primer miembro apto. Pulsar otra compara nombre, coste, recarga y efecto. Se puede volver dos veces y consultar los mismos fichajes. Solo «Olvidar…» sustituye la técnica seleccionada. También funciona con suplentes y copias anteriores.
- `src/scenes/ExamenScene.js` dibuja y gestiona las elecciones. `src/core/recompensasExamen.js` calcula los cambios y valida la confirmación. Si una partida antigua conserva únicamente la lista visible, se reutiliza en el campo existente de ofertas. La selección provisional de técnica se reinicia al recargar. Sin claves nuevas.

### Validación y equilibrio

- `npm ci` con caché temporal, `npm run build` con 88 archivos iniciales y `node --test` con 29 pruebas superadas. Las cuatro de `test/examen.test.js` cubren relevos, límites, ofertas antiguas, copias, suplentes y confirmación repetida.
- Chromium a 1280 × 720 con Playwright por falta de ChromeDriver local. Se ejecutó `probarPartidas` de `pruebas/partidas.js` sobre la compilación, con 30 jornadas, cambio de temporada, 16 etapas de Viaje y cinco pruebas de Examen. Reinicio sin red correcto. Viaje y Examen usan victorias inyectadas. No se ha jugado un Examen completo a mano.
- Prueba adicional con ratón y guardado preparado. Cargar siete miembros sin ofertas persistentes, volver, verificar las tres ofertas y fichar al octavo. Recargar en copia, seleccionar la segunda técnica de Stark, comprobar que el guardado sigue intacto, volver, repetir y confirmar. Magia defensiva pasó a Zoltraak. Se conservaron las otras dos técnicas, nivel 2, Temple usado y 90 cristales.
- Sin cambios de estadísticas, sorteo, rivales ni premios. La tabla orienta sobre la media y deja fuera vínculos y posición. `node pruebas/equilibrio.js` reproduce la referencia con cuatro entrenamientos, 2-2-1 y final de nivel 2. Frieren gana 20/50, Fern 2/50 y Stark 7/50. Son simulaciones independientes que no miden el efecto de elegir mejor las recompensas.

### Ampliación jugable autorizada por Pablo · [PR 2](https://github.com/Pqblo26/gremio-de-magos/pull/2)

El primer cierre de E01 fue `e7637cf`. Pablo amplió el encargo durante la revisión (`e8e82e1`). Las cifras de arriba corresponden a la primera entrega. El recorrido actualizado empieza en la portada → Examen de magos.

1. Elegir inicial y cuatro compañeros. Se muestran huecos y vínculos. Buscar una alternativa permite comparar y recuperar la carta original una vez por examen (`4f2971e`). El código ordinario de cuatro cifras permite repetir los sorteos en Simulacro con el mismo inicial y decisiones. El combate mantiene su azar (`a8c12df`).
2. Abrir la Guía y la Mesa táctica. Comparar formación, relevos, afinidades y vínculos. Volver cancela el borrador. Aplicar plan lo guarda. Ensayo libre permite combatir o ver a la IA contra el rival actual sin gastar vida, pergamino ni progreso (`978b1b5`, `3297927`, `2ba7216`). El ensayo indica el efecto conjunto sobre sello y coste de maná.
3. En las cuatro primeras pruebas se puede elegir uno de dos retos o continuar sin reto. Ganar con reto da un crédito para Impacto, Guardia o Ritmo. Una lección por miembro durante ese examen (`8875e59`). En cada ronda se puede responder una pregunta de duelos o escuelas. Los intentos posteriores conservan la respuesta (`723716a`, `e9ab87e`).
4. Tras ganar, explorar Fichar y Copiar antes de confirmar. Entrenar se aplica al pulsar. La tabla de fichajes compara medias sin efectos temporales y permite ensayar los puestos y vínculos en las cuatro formaciones (`fa4c774`). El Grimorio permite volver a equipar técnicas personales sin tocar la firma (`8120223`).
5. Tras fichar, seleccionar un suplente en la Mesa para que apoye al equipo. Tras copiar también se puede elegir Cobertura u Ofensiva. Son excluyentes y cesan al retirar al apoyo (`c389c31`, `2b296a4`).
6. Consultar el acta y repasar respuestas. Abandonar pide confirmación. Al aprobar se puede jugar un único duelo de honor. Cuatro aciertos desbloquean la cuarta opción. El duelo conserva el aprobado, excluye banquillo, apoyos, prácticas y pergaminos, y no paga cristales. Mis diplomas reúne doce distinciones (`577f0e5`, `d605b91`, `654afcd`, `a9b4eaf`).

### Archivos y guardado

- `src/scenes/ExamenScene.js` y `src/data/exam.json` coordinan el modo y sus contenidos. En `src/core/`, módulos propios terminados en `Examen.js` para convocatoria, selección, recompensas, táctica, méritos, oral, honor, diplomas, guía, grimorio y sus vistas. Pruebas en `test/examen.test.js` con servidor aislado desde `ded6791`. Relevo en estos dos documentos. Sin cambios en motores, otros modos, recursos, dependencias o despliegue.
- En `gremio_examen` todos los campos nuevos son opcionales. Una partida antigua no recibe código ni pierde sus ofertas. El grimorio recupera las técnicas de origen. Las copias descartadas antes de existir el archivo personal no se pueden reconstruir. El acta identifica las pruebas antiguas sin datos.
- `gremio_examen_record` conserva pruebas e inicial y añade diplomas sin duplicados. Un aprobado antiguo acredita su inicial. Cada victoria oficial mantiene los 30 cristales y aprobar aporta 200 más. El simulacro con código no modifica saldo, récord ni diplomas. El ensayo y el honor interrumpidos permiten volver a intentarlo.

### Pruebas y equilibrio de la ampliación

- Compilación con 88 archivos iniciales y 50 pruebas Node superadas, 25 de Examen. Chromium a 1280 × 720, recorrido del proyecto y recarga sin red correctos. Hay victorias inyectadas en el recorrido general y en pruebas de pantallas. El simulacro 0005 terminó con cinco resultados inyectados sin cambiar los 87 cristales ni el récord anterior.
- Guardado preparado sin código en `copiarUnidad`. Cancelar, recargar, recuperar ofertas, enseñar Tajo a Aura suplente de nivel 2, alinearla, comprobar la técnica en Battle, interrumpir el ensayo y abandonar. Se conservaron 90 cristales, Temple usado y el aprobado anterior de Stark.
- 216 exámenes automatizados hasta su desenlace durante el desarrollo, con 1095 combates oficiales y 12 de honor adicionales, sin imponer ganadores. Dos series de 96 con IA y dos de 12 con órdenes programadas. Son recorridos acelerados, con pocos sorteos repetidos y sin prueba humana completa. La última serie combinó oral, retos, cuatro lecciones, fichaje, copia, apoyo y práctica en la versión `2ba7216`. Aprobó 12/12 y ganó 6/12 duelos secretos.
- Segunda serie de IA con códigos 1709 a 1712 y tres iniciales. Aprobados sobre 12 por plan. Entrenar 5, entrenar con retos 8, fichaje y primera copia 0, copia selectiva 1, con apoyo 1, fichaje tardío 2, Cobertura 4 y Ofensiva 5. Las prácticas compensan parte de los dos entrenamientos sacrificados. No se puede inferir la dificultad humana de estas muestras.
- En finales preparadas con IA, cuatro entrenamientos dieron 125/220 victorias frente a 56/220 con dos entrenamientos, fichaje, copia y apoyo. Con Cobertura fueron 114/220 y con Ofensiva 98/220. Se conserva el nivel 2 de la final oficial. En honor se ajustaron solo los niveles de los rivales opcionales. Con 24 grupos y diez semillas por grupo se ganaron 109/240 contra el reflejo, 82/240 contra los héroes, 74/240 contra los sabios y 43/240 en Última lección. De estas últimas, 39 fueron de Frieren, 3 de Fern y 1 de Stark.
- Riesgo para Pablo y Claude. En otras 240 finales por variante, ordenar al grupo atacar el sello una vez dio 98 victorias y repetir cada nueve segundos dio 221. Incluso duplicar la vida del sello rival en la simulación dejó 207 victorias. Revisar la respuesta defensiva del motor compartido en una tarea aparte si Pablo lo autoriza.
- Una ruta por cada uno de los 10 000 códigos. Sin duplicados de base en las ofertas comprobadas. En 24 de 120 000 posiciones no quedaba alternativa válida del mismo rol. Se desactiva la opción. Leyendas en el 34,70 % y 35,23 % de las dos últimas recompensas.

### Relevo para Claude, Pablo e I01

Revisar V01 primero. La comprobación de combinación con `cda7d5e` mediante `git merge-tree` no encontró conflictos. Tras la integración de V01, volver a comprobar la base y conservar ambas entradas en los documentos. Ejecutar `npm run build`, `node --test`, `node pruebas/navegador.js` con ChromeDriver y `node pruebas/equilibrio.js`. Repetir el guardado antiguo descrito arriba y jugar con Fern o Stark sin órdenes repetidas al sello. Comparar con el simulacro del mismo código. Valorar si se entienden las opciones de la preparación y la dificultad del tribunal. Quedan la revisión humana y la decisión de integración de Pablo. I01 espera a ambas propuestas.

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

## 21 de diciembre de 2026 · Desarrollo jugable y pausa para organizar el equipo

[Informe completo para Claude](INFORME_CLAUDE.md) · [Guía de coordinación](EQUIPO.md) · [Formato de animaciones](ANIMACIONES.md)

- Historia · 7f69dd3, 5b96fc8, 2ceef8a, 63109db, 2bb83f4 y ffad7c0. Encargos de suplentes, preparación de rivales, objetivos y palmarés, carreras y escuela, escudos, obras públicas.
- Competición · 319f17a, 58a8b22, 3bd27b5, 3f9d0f0 y dacd75d. Copa, calendario, amistosos, informes individuales, distinciones y órdenes automáticas.
- Plantilla · c7b45bc, 674d729, f14a9cc y 7c1eeab. Posada, álbum de vínculos, equipos guardados y agenda.
- Otros modos · 94a0d7c, a5f1f14, 07b478f, 59f3d6b, 3b6fa27 y ff39f25. Desafío semanal, correo de Viaje, pergaminos del Examen, Torre sin fin, duelos locales o contra la IA y Aula.
- Soporte · 0cfb685 prepara hojas de 64 px sin integrar arte. 6c0150f amplía las comprobaciones a propuestas hacia codex/desarrollo. 7fde2f6, 9a9e646 y ce3c791 ajustan los tests de Vite, las etiquetas y la duración de las animaciones en Chrome.
- Equilibrio · Prima anual máxima de 500 de oro y Copa de 680. El semanal concede hasta 75 cristales por semana local. Obras y encargos aceleran la economía. La búsqueda permite fichar leyendas por 3600 de oro con posada de nivel 3. Valorar en pruebas humanas antes de retocar. No se han abierto banners ni cambiado niveles de rivales del Examen.
- Pablo pidió detener el trabajo tras el Aula para organizar la posible incorporación de dos personas más. Sin ramas adicionales, invitaciones, fusión o publicación. Sin nueva música ni ilustraciones.
- [Pruebas del último cambio jugable ff39f25](https://github.com/Pqblo26/gremio-de-magos/actions/runs/50915892861) · Compilación, 25 pruebas de Node, Chrome, arranque sin red y simulaciones superados. Las victorias de Viaje y Examen se inyectan para comprobar progresión. Falta revisión manual y de equilibrio.

## Preparación de tres relevos

Desde 571d718. [Traspaso maestro](EQUIPO.md) y [turnos](TURNOS.md). V01 y E01 son propuestas iniciales para Viaje y Examen. Integración supervisada por Pablo en codex/desarrollo. Sin cambios jugables, de equilibrio ni guardado.
