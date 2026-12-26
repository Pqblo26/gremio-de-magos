# Registro de desarrollo

## 26 de diciembre de 2026 · Revisión completa del juego

Claude · rama `claude/revision-completa` · Encargo de Pablo: revisar todo el juego jugándolo y arreglar lo que falle.

- **Fallos de juego**: la ficha de un personaje quedaba por debajo de los demás; en «Fichar» del Examen los aspirantes salían amontonados y sus botones no se podían pulsar; al cambiar de modo podían quedar datos de la partida anterior; quien estaba aturdido seguía defendiendo; en el Examen, los golpes cuerpo a cuerpo gastaban maná aunque el rival estuviera lejos.
- **Nuevo**: botón «Rendirse» (con confirmación) en los dos combates.
- **Lectura**: textos que se cortaban o se perdían sobre el fondo en Sonido, Runas, Formaciones, Órdenes, Mis equipos, Edificios, Posada, premios de banner y fin de temporada. Einsam y Revolte, más pequeños en combate. Pantalla completa (16:9) repasada en menús, Viaje, Examen y combates.
- **Partida de pruebas**: «Ganar» y «Perder este combate» sirven también en el Examen.

Equilibrio: no se han tocado cifras. Cambian dos reglas: el aturdido no defiende y un golpe cuerpo a cuerpo sin nadie a su alcance devuelve el maná.

Pruebas: 106 de Node y compilación. Partidas al azar (unas 6.300 pulsaciones) sin errores ni bloqueos; después de ellas solo se han hecho retoques visuales y recorridos cortos. Liga, Copa entera, cambio de temporada, Viaje, Examen entero, Torre, Semanal, Aula y duelo local vistos en capturas. Sin comprobar: el sonido de oído, un PC real y el móvil.

## 24 de diciembre de 2026 · Ilustraciones en todos los menús

Claude · rama `claude/repaso-visual` · Pablo da por buenas las 83 ilustraciones.

- **Las 83 dentro del juego**, incluidas collabs y las variantes de Navidad y Año Nuevo. Las de San Valentín usan la de su personaje.
- **Regla de Pablo**: en los menús, ilustraciones; los chibis solo en la aldea y en los combates (y en el mapa por el que se camina en el Viaje).
- Piezas en `src/interfaz/capa.js`: `viva` (grande), `cuerpo` (de pie en una escena), `busto` (cabeza y pecho, para filas y estanterías) y `retrato` (solo la cara). `retratoChibi` queda para los combates. El encuadre sale de `src/data/caras.json`.

Equilibrio: no cambia nada.

## 23 de diciembre de 2026 · Menús nuevos: la escena es el menú

Claude · rama `claude/repaso-visual` · Encargo de Pablo: menús innovadores, fieles a la obra y fáciles de entender.

- **Todas las pantallas rehechas** sin cuadros encima del fondo: portada, fundación, aldea, las secciones del gremio, entradas a los modos, Torre, Semanal, Duelo, Viaje, Examen, ficha, resultado y fin de temporada. Reglas en `docs/ESTILO.md`; piezas en `src/interfaz/careo.js` y `src/interfaz/magia.js`.
- **Combates**: cartas de acción y rótulos con el mismo estilo de noche.
- **Leyendas más lentas**: cuando solo quedan leyendas por llegar, cada carruaje deja un rastro y 150 de oro, y el sexto trae una.

Equilibrio (`pruebas/historia.js`, liga simulada): al acabar la temporada 3 se tienen unas 2,1 leyendas en lugar de 6, y entre 4,3 y 4,8 en la 4. El puesto medio en la liga apenas cambia: temporada 4, Normal 5,78, Experto 3,70 y Experto+ 1,43 (41 títulos de 60). Los combates no cambian.

Pruebas: 106 de Node, compilación y `pruebas/partidas.js` sin errores. Capturas a 1280×720, 1600×760 y 1920×910. Sin probar en móvil ni medido en un PC real.

## 23 de diciembre de 2026 · Segunda pasada gráfica

Claude · rama `claude/repaso-visual` · Encargo de Pablo: centrarse en lo visual.

- **Combate por turnos**: los mandos pasan a HTML (`src/interfaz/turnos.js`). Cartas de acción con icono, coste y a quién hace más daño; orden de turno con caras; quién hace qué y a quién. El campo ocupa toda la ventana, los personajes son mayores y al lanzar un hechizo se oscurece quien no participa. Sin crónica de texto.
- **Combate del Examen**: la cámara se acerca a la pelea y se abre cuando el grupo se separa. Personajes, barras y números mayores.
- **Torre, Reto semanal y Duelo**: grupos y rivales dibujados en su escenario, plantas de la torre a la vista.
- **Copa** con el cuadro entero, **Líderes** con podio, **Buscar viajeros** con carteles y **Posada** con el carruaje.
- **Impactos** (`src/core/impactos.js`): cada golpe se ve según lo que es: tajo, fuego, hielo, viento, rayo, agua, tierra o magia. Se elige por el nombre del hechizo.
- **Temporada** con escena en cada objetivo y vitrina de trofeos.
- Sin cambios en reglas, premios ni dificultad.

## 22 de diciembre de 2026 · Interfaz nueva «Cielo»

Claude · rama `claude/project-thread-0wwzbx` · Maqueta aprobada por Pablo y pasada al juego.

- **Portada** solo con «Historia: Tu gremio». Fundar el gremio tiene pantalla propia, con nombre a elegir.
- **La aldea es el menú**: cada lugar abre su sección o su modo. Frieren da el tutorial y los avisos y se va. De día o de noche según la hora.
- **Entrada a cada modo**: explicación, pruebas o eras, ilustración grande con estadísticas y hechizos, y selector. La Arena online sale como «Próximamente»; desde ahí se llega al duelo local.
- **Equipo**: titulares ilustrados en su formación, ficha, vínculos y reserva.
- **Mapa vivo** del Viaje: viajeros, horas del día y estación según los años.
- **Todos los menús** con el estilo nuevo y letra pixel en rótulos, estadísticas y hechizos (`docs/ESTILO.md`). Se retira Cinzel.
- «Nuevo gremio» ya no borra la partida anterior hasta que se funda el siguiente.
- **Sin cambios** de reglas, equilibrio ni partidas guardadas. Los premios que se anuncian son los que ya existían: los modos aún no suben de nivel al gremio.
- Pruebas: 99 de Node, compilación, `pruebas/navegador.js` (con la portada, la aldea, los modos y el equipo nuevos), y capturas a 1918×914, 2560×1080, 1366×700 y 1024×768. Sin medir en móvil ni en un PC real.

## 22 de diciembre de 2026 · Pantalla completa, sonido y personajes más grandes

Claude · rama `claude/project-thread-0wwzbx` · Primeras quejas de Pablo tras probar la remodelación.

- **Pantalla completa** (`src/core/pantalla.js`): el lienzo ocupa toda la ventana a su resolución real y el diseño de 1280×720 queda centrado. Lo que sobra lo llenan el escenario y las bandas. Se adapta al cambiar el tamaño de la ventana.
- **Sonido**: volumen exacto de 0 a 100, con barra, botones y número escrito a mano. La música intenta sonar al cargar; si el navegador lo impide, la portada pide un clic.
- **Personajes más grandes** en Sede, Equipo y combates por turnos. Las listas usan la cara de cerca (`busto`) en lugar del cuerpo entero.
- **Examen, Viaje y Nuevo gremio**: ilustraciones más grandes y con píxeles iguales.
- Fuera los 14 mp3 repetidos de la raíz. Los del juego siguen en `public/musica/`.
- **Sin cambios** de reglas, equilibrio ni partidas guardadas.
- Pruebas: 99 de Node, compilación, `pruebas/navegador.js`, y capturas a 1918×914, 1366×768, 1280×720 y 1024×768.

## 22 de diciembre de 2026 · Remodelación gráfica completa

Claude · rama `claude/project-thread-0wwzbx` · Encargo de Pablo: rehacer gráficos, interfaz y menús, todo menos los personajes.

- **Escenarios**: 33 pinturas en pixel art (secciones, eras del Viaje, batallas, mapa del mundo) hechas con PixelLab y retocadas por código. Sin personajes ni material del anime. Sustituyen a `dibujoArena.js`, que se retira.
- **Interfaz**: pergamino, cuero, oro y esmalte (`docs/ESTILO.md`). El texto elige la tinta según el fondo.
- **Aldea** con edificios nuevos que cambian con el nivel y la fase, carruaje, 32 iconos, sello de cristal y círculo mágico.
- **Viaje**: mapa nuevo con el camino que recorre la ficha. **Combates**: el campo cambia con el modo, la era, la aldea y el rival; crónica de la ronda; hechizos en pixel art.
- Fuentes propias en el repositorio: ya no dependen de internet.
- **Sin cambios** de reglas, equilibrio ni partidas guardadas. El único dato nuevo es `arena.casa` y `arena.era` al empezar un combate, y solo sirve para elegir el fondo.
- Pruebas: 99 de Node, compilación, y `pruebas/navegador.js` (30 jornadas, Viaje de 16 etapas, Examen y arranque sin conexión).

## Torre y Semanal · referencia previa desde e38b8cc

`node pruebas/torre-semanal.js 26012 150 312` tarda unos 7 s. Cada perfil juega 450 ascensos equilibrados entre grupos y 312 semanas desde la 2900, con cuatro combates independientes por semana. El motor de turnos controla los dos bandos. La meta es completar la primera vuelta de guardianes. El piso alcanzado incluye el de la derrota y se limita a 15. Los porcentajes de paso se calculan sobre todos los ascensos.

| Perfil | Piso | Supera 5 | Supera 10 | Supera 15 | Gana el Semanal |
|---|---:|---:|---:|---:|---:|
| Descuidado | 8,51 | 77,8 % | 27,3 % | 11,8 % | 38,9 % |
| Normal | 11,19 | 83,8 % | 58,2 % | 43,1 % | 50,5 % |
| Experto | 12,79 | 91,8 % | 76,0 % | 68,9 % | 78,9 % |

El descuidado elige al azar. El normal prioriza supervivencia y acepta la alineación semanal propuesta. El experto compara rivales, busca potencia y combina roles y vínculos. La tasa experta del piso 15 varía mucho entre Guardia (89,3 %), Archivo (93,3 %) y Jardín (24,0 %).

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
- **Decisión de Pablo** — Actualmente no hay jugadores activos. El objetivo es abrir el juego a todo el público cuando esté terminado. La fecha de Navidad del traspaso sigue en pie: Pablo lo confirmó el 22-12. La web de pruebas ya es accesible públicamente.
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

<a id="v01-fragua"></a>
## 21 de diciembre de 2026 · V01 · La fragua del pueblo

Primera entrega histórica. La [ampliación de V01](#v01-pueblos) sustituye la repetición de la fragua en las eras posteriores.

- Responsable de Viaje (Amigo 1, Codex) · `equipo/viaje` desde `f8805b5`, idéntico a `codex/desarrollo` al empezar. 223944c marca el turno en curso. 74a140a añade reglas, contenido y pruebas. 4b04a37 incorpora la pantalla.
- Archivos de juego y pruebas · `src/core/puebloViaje.js`, `src/data/puebloViaje.json`, `src/scenes/ViajeScene.js` y `test/viaje.test.js`. Relevo en `docs/REGISTRO.md` y `docs/TURNOS.md`. El módulo importa su JSON directamente para mantener intacto el acceso compartido a datos.
- Recorrido · Viaje al norte → elegir inicial y cuatro compañeros → Pueblo (si no sale antes, está disponible junto al jefe) → La fragua del pueblo. Volver conserva ofertas y saldo. Se puede reclutar antes o después, o pulsar «Seguir el viaje» sin participar. La visita normal sigue costando un año.
- Equilibrio provisional · 60 de oro, el precio de un bronce, dan +1 de defensa a cada miembro presente, incluidos suplentes. Escoltar cuesta otro año, con declive y retiros, y paga 40 de oro como un festival. Una sola elección por era evita acumular premios al repetir pueblo ante el jefe. Máximo de +4 de defensa por miembro o 160 de oro en cuatro eras. Sin cristales.
- Compatibilidad · El campo opcional `gremio_viaje.fragua[era]` guarda el índice elegido junto al efecto. Su ausencia deja la elección disponible. La pantalla se abre sobre la fase pueblo y al recargar se vuelve al pueblo. Las cartas se conservan.
- Validación local · `npm run build` y `node --test` (28/28, tres de V01). Chromium con Playwright sobre la compilación, perfil vacío y estado de prueba para forzar pueblo y retiro. Verificados vuelta sin gasto, ambas elecciones, recarga sin duplicar y reclutamiento de sustitución. También pasó `probarPartidas` de `pruebas/partidas.js` (16 etapas de Viaje y cinco pruebas de Examen con victorias inyectadas). No se jugó manualmente una expedición completa.
- Relevo · Pablo debe comprobar Actions, probar la fragua con grupo lleno y valorar el coste frente a reclutar. Tras integrar y confirmar el turno, actualizar `equipo/examen` por avance rápido desde `codex/desarrollo` si no hay divergencias y empezar E01 según TURNOS. No queda implementación pendiente de V01.

<a id="v01-pueblos"></a>
## 21 de diciembre de 2026 · V01 · Cuatro encuentros en el camino

Responsable de Viaje (Amigo 1, Codex) · [PR #1](https://github.com/Pqblo26/gremio-de-magos/pull/1) desde `equipo/viaje` hacia `codex/desarrollo`. Base integrada f8805b5. Se retomó 75dcdca tras comprobar [Actions de la primera entrega](https://github.com/Pqblo26/gremio-de-magos/actions/runs/50919978295). Sin cambios en motores, guardado global, arte, música ni otros modos.

- d40f9f7 introduce encuentros diferentes por era y mejoras individuales para titulares o suplentes.
- 248ffa2 incorpora confirmación, previsión de retiros, declive y recuerdos. Las cifras de atributos incluyen mejoras y recuerdos antes de los multiplicadores de combate por nivel, vínculos y posición.
- 853093d permite planificar desde la ruta y consultar el historial al terminar. a84cc57 comprueba todas las combinaciones de decisiones.
- Archivos · `src/data/puebloViaje.json` contiene las ofertas, `src/core/puebloViaje.js` aplica las reglas, `src/core/guiaPueblosViaje.js` dibuja la consulta y `src/scenes/ViajeScene.js` gestiona la interacción. Pruebas en `test/viaje.test.js`. Relevo en `docs/REGISTRO.md` y `docs/TURNOS.md`.

### Recorrido y equilibrio provisional

Viaje al norte → elegir inicial y cuatro compañeros → Pueblos para comparar opciones sin gastar → Volver al camino → Pueblo. Hay visita garantizada junto a cada jefe. Visitar cuesta un año. Se puede reclutar antes o después del encuentro. Elegir una opción, seleccionar ficha si procede y pulsar Confirmar. Volver al pueblo descarta la selección. Seguir el viaje permite pasar sin participar. La decisión sigue disponible en otra visita de la misma era si se aplazó.

| Era | Primera opción | Segunda opción |
| --- | --- | --- |
| Fragua | 60 de oro por +1 de defensa al grupo | Un año por 40 de oro |
| Escuela | 80 de oro por 3 XP para alguien por debajo de nivel 6 | Un año por +5 de maná al grupo |
| Muralla | 100 de oro por +16 de vida y +2 de defensa a una persona | Un año por +3 de velocidad al grupo |
| Refugio | 150 de oro por un intento perdido | 90 de oro por +5 de poder a una persona |

Una decisión por era. Las mejoras de grupo alcanzan a quienes sigan presentes tras los retiros. No se puede pagar por un intento sobrante ni gastar un año en una mejora colectiva sin beneficiarios. Los fichajes posteriores no heredan las mejoras. Sin cristales. El coste máximo de las cuatro decisiones es 390 de oro. La ruta que invierte más tiempo suma tres años además de las visitas.

El campo opcional `gremio_viaje.pueblos[era]` guarda índice, año y, cuando procede, destinatario. Se respeta `fragua[era]` de la primera entrega, incluido el índice cero. Una partida sin ambos campos se puede continuar. Consultar Pueblos y cambiar de opinión no altera la partida. Al recargar sin confirmar se vuelve al pueblo.

### Verificación y relevo

- Compilación con caché de 88 archivos y 37/37 pruebas Node. Las doce de Viaje incluyen 81 rutas (dos opciones o pasar en cada era), recargas, jefe sin cambios y correo. En esas rutas se simula la victoria sobre cada jefe con `avanzar(e, true)`.
- Chromium con Playwright sobre la compilación, perfil vacío y estados de prueba. Verificadas las ocho opciones, selección de suplente, grupo de ocho, cancelación, recarga, reclutamiento por retiro, planificación e historial mixto. Recorrido general de `pruebas/partidas.js` con victorias inyectadas en Viaje y Examen.
- Comprobación local adicional con `resolverBatalla` y 240 combates reales de IA. Veinte rivales por jefe, cada uno contra el mismo grupo sin encargo y con cada opción por separado. Stark inicial, Eisen, Fern, Land y Sein a niveles 1 a 4 según la era, con dos intentos y mejoras individuales para Fern. Victorias sin encargo / primera / segunda sobre 20 en orden de era: 19/19/19, 18/18/18, 9/10/12 y 5/5/7. No mide la utilidad del intento extra ni el coste acumulado de oro y años.
- Pablo debe revisar Actions de la última revisión y probar una expedición manual, especialmente la patrulla frente al escudo y el intento frente al arma. Sin implementación pendiente de V01. Una vez integrada la PR, confirmar el turno en desarrollo y actualizar `equipo/examen` por avance rápido si no hay divergencias. Continuar con E01 según TURNOS.

<a id="v01-expediciones"></a>
## 21 de diciembre de 2026 · V01 · Tres expediciones completas y formación de relevos

Responsable de Viaje (Amigo 1, Codex) · `equipo/viaje` desde 8b227a1, con f8805b5 de `codex/desarrollo` integrado. [PR #1](https://github.com/Pqblo26/gremio-de-magos/pull/1) sin fusionar. [Actions de la entrega anterior](https://github.com/Pqblo26/gremio-de-magos/actions/runs/50923214010).

### Partidas de principio a fin

Chromium y Playwright, perfil vacío por partida, desde Viaje al norte hasta la pantalla de victoria o derrota. Se pulsaron las opciones de la interfaz, «Turno automático» en cada ronda y «Continuar el viaje» tras cada resultado. Para acelerar solo se omitieron esperas y transiciones visuales del combate. Sin escribir estados de partida, cambiar el azar, llamar al procesador de resultados ni inyectar victorias. Se priorizaron grupos 2-2-1, entrenamientos iniciales, correo, ruinas y una visita antes de cada jefe. Las elecciones y los rivales variaron.

| Inicial | Resultado | Años | Victorias / derrotas | Rondas | Retiros | Intentos finales | Oro final | Cristales |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Frieren | Aureole | 57 | 8 / 1 | 105 | 6 | 2 | 1390 | 680 |
| Fern | Derrota ante Macht | 62 | 8 / 6 | 132 | 4 | 0 | 1000 | 315 |
| Stark | Aureole | 62 | 6 / 1 | 91 | 5 | 3 | 440 | 650 |

- Frieren en 8b227a1 eligió armaduras, ejercicios, patrulla y arma. Perdió contra Macht en 10 rondas y ganó en 15 al segundo intento. Granat se retiró en los años 19, 37 y 56. Sus reincorporaciones con edad inicial y recuerdos acumulados motivaron 4f1f272.
- Fern y Stark jugaron con las reglas de 4dfddc9. Fern eligió armaduras, ejercicios, patrulla y provisiones. Formó a Land con las notas de Scharf. Perdió sus dos intentos finales contra Macht en 7 y 9 rondas después de cuatro retiros. La compra permitió un segundo combate.
- Stark eligió escolta, matrícula, escudo y provisiones. Formó a Kanone, Heiter y Kraft por 600 de oro en total. El escudo se perdió al retirarse Stark un año después de adquirirlo. El grupo venció a Macht en 18 rondas tras gastar 350 de oro en el último pueblo. Entre las tres partidas se usaron las ocho decisiones. Los cambios posteriores a estas partidas son de presentación y previsión.

### Cambios y compatibilidad

- 4f1f272 · `src/core/viaje.js` y `src/core/puebloViaje.js`. Las ofertas nuevas excluyen por identidad a los retirados. Solo si se agotan todos los aspirantes ordinarios y faltan titulares se permite un candidato de emergencia. Un retiro repetido no añade otro recuerdo de la misma identidad. Las partidas anteriores conservan sus ofertas ya guardadas y todos los recuerdos previos.
- 4dfddc9 · `src/core/relevosViaje.js`, `src/core/puebloViaje.js`, `src/data/puebloViaje.json` y `src/scenes/ViajeScene.js`. Tras un retiro, abrir Pueblo → Formar un relevo. Elegir titular o suplente con un recuerdo del mismo rol y nivel inferior a 2. Pagar 100 de oro por nivel, como máximo hasta nivel 2, una vez por era. El pago es definitivo. Volver antes de pagar conserva la elección. La formación no gasta años, XP, recuerdos ni el encuentro. La visita sigue costando un año. El campo opcional `gremio_viaje.relevos[era]` guarda destinatario, guía, niveles, coste y año.
- 3d5a932 y 78159ed · `src/core/guiaPueblosViaje.js`, escena y módulos de Viaje. La ruta señala cuántos se retirarán o perderán nivel al llegar. Pueblos conserva el historial de formación. Las mejoras individuales y la formación avisan del tiempo hasta el retiro antes de pagar.
- Pruebas y documentación en `test/viaje.test.js`, `docs/REGISTRO.md` y `docs/TURNOS.md`. Compilación con caché de 88 archivos y 43/43 pruebas Node, 18 de Viaje. En pruebas independientes con estados preparados en Chromium se comprobaron grupo de ocho, aviso de retiro a un año, cancelación, saldo insuficiente, pago de un nivel a un suplente, recarga e historial. La prueba general de Actions sigue inyectando victorias para recorrer pantallas. Los resultados de la tabla proceden exclusivamente de las tres expediciones independientes.

### Equilibrio y siguiente paso

900 duelos adicionales con `resolverBatalla`. Para cada jefe, 20 rivales por grupo y tres grupos a nivel 1, 2, 3 o 4 según la era. Se repitió cada cruce con el mismo azar sin encargo y con cada alternativa. Grupos de referencia en orden de formación 2-2-1: Stark inicial/Eisen/Fern/Land/Sein, Richter/Kraft/Frieren inicial/Genau/Methode y Laufen/Stark/Fern inicial/Übel/Heiter. Escudo para la primera vanguardia, matrícula y arma para la primera posición media.

| Jefe | Sin encargo | Primera opción | Segunda opción |
| --- | ---: | ---: | ---: |
| Bandidos | 60/60 | Armaduras 59/60 | Escolta 60/60 |
| Aura | 48/60 | Matrícula 52/60 | Ejercicios 48/60 |
| Qual | 37/60 | Escudo 42/60 | Patrulla 43/60 |
| Macht | 16/60 | Provisiones 16/60 | Arma 22/60 |

Otros 180 duelos ante Macht con el recuerdo de Granat y la primera vanguardia recién incorporada a nivel 0, 1 o 2 dieron 13, 13 y 14 victorias sobre 60. La formación cuesta más por nivel que la matrícula de la escuela porque se puede combinar con el encuentro de cualquier era. El beneficio observado en ese escenario fue pequeño. El oro de la escolta y el intento de las provisiones no se aprovechan en un único duelo. No se modificaron las cifras de los ocho encargos ni los jefes. Tres partidas automáticas no bastan para estimar la dificultad por inicial.

Pablo debe comprobar la última ejecución de Actions, contrastar en juego manual si merece la pena gastar 200 de oro por dos niveles y revisar el aviso de retiro. Para repetirlo, esperar un retiro, reclutar un sustituto de su rol y abrir la formación antes de entrenar. Verificar que al recargar no se puede volver a pagar en la misma era y que el jefe sigue pendiente. No queda implementación abierta. Tras integrar V01, confirmar el turno y actualizar `equipo/examen` desde desarrollo por avance rápido si procede. E01 sigue en espera.

<a id="v01-campamento"></a>
## 21 de diciembre de 2026 · V01 · Campamento, aprendizaje y precio de los relevos

Responsable de Viaje (Amigo 1, Codex) · `equipo/viaje` desde 26a4778 con la base f8805b5 de `codex/desarrollo`. [PR #1](https://github.com/Pqblo26/gremio-de-magos/pull/1) en revisión. [Pruebas de la entrega anterior](https://github.com/Pqblo26/gremio-de-magos/actions/runs/50926205058). Las cifras de esta entrada sustituyen el precio anterior.

### Recorrido desde el menú y cambios

- b47bcac · Viaje al norte → formar grupo → después de un retiro, Pueblo → Formar un relevo. Ahora cuesta 70 de oro por nivel y 140 por dos, una formación por era y hasta nivel 2. La escuela sigue costando 80 por 3 XP y llega a niveles superiores. El relevo exige recuerdo del mismo rol y en el ensayo anterior pasar del nivel 0 al 2 solo mejoró de 13 a 14 victorias sobre 60 ante Macht. Se mantiene la ventaja de poder combinarlo con el encuentro de pueblo.
- b9ed6e5 · Desde la ruta → Campamento → comparar opciones y medias → Confirmar preparación. Se paga una vez por era, sin gastar años. El efecto se reserva para los titulares del siguiente combate, aunque se visite el pueblo o se cambie de alineación. Se consume al terminar el combate, incluso con derrota o empate. Interrumpirlo conserva la preparación. Filo de brasa cuesta 65 y aporta +4 poder y −2 defensa. Guardia de hielo cuesta 85 y aporta +10 vida y +2 defensa. Guías del paso cuesta 60, da 1 XP a todo el grupo al resolver el combate y evita dos años adicionales por derrota o empate. Se siguen pagando el intento y los años de la parada.
- ad9c27d · Reclutar un suplente en el pueblo → Ordenar el grupo → Aprendiz de viaje → elegir suplente de menor nivel que un titular de su rol → Asignar aprendiz. En cada victoria el titular del mismo rol con mayor nivel cede 1 XP del premio habitual, incluso si al nivel 6 la perdería. El mentor se recalcula según la alineación. La plaza se libera si al volver a la ruta el aprendiz es titular o ya no tiene mentor. Se puede cancelar desde la misma pantalla. No se reparten las bonificaciones de cartas ni guías.
- d56d05b · El grupo identifica al aprendiz y el campamento usado muestra coste, año y resultado. Se acorta el indicador del atajo para que no se solape con el título. Comprobada la interacción con el nivel máximo.
- Compatibilidad · En `gremio_viaje` son opcionales `campamentos[era]` (id, coste, año y resultado cuando procede) y `aprendiz` (id del suplente). Los costes guardados de antiguos relevos permanecen intactos. Sin cambio en motores, guardado global, arte, música, banners ni otros modos.
- Archivos · `src/data/puebloViaje.json`, `src/data/campamentoViaje.json`, `src/core/campamentoViaje.js`, `src/core/vistaCampamentoViaje.js`, `src/core/aprendizViaje.js`, `src/core/vistaAprendizViaje.js`, `src/scenes/ViajeScene.js`, `test/viaje.test.js`, `docs/REGISTRO.md` y `docs/TURNOS.md`.

### Cuatro partidas completas sin victorias inyectadas

Chromium y Playwright, cada vez con perfil vacío, desde portada hasta victoria o derrota. Se pulsaron los controles del juego, incluido Turno automático en cada ronda y Continuar el viaje tras cada resultado. Solo se omitieron esperas y transiciones visuales de los combates. Sin escribir la partida, fijar el azar o sustituir resultados. Las dos primeras partidas probaron b9ed6e5 y las siguientes incorporaron ad9c27d. Los cambios posteriores de presentación se comprobaron aparte.

| Inicial y estrategia | Final | Años | Victorias / derrotas | Rondas | Retiros | Niveles de relevo | Gasto en relevos | Gasto en campamento | Oro final |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Frieren, preparar jefes | Aureole | 61 | 6 / 0 | 57 | 6 | 5 | 350 | 210 | 420 |
| Fern, preparar el primer combate de cada era | Aureole | 69 | 9 / 1 | 112 | 7 | 7 | 490 | 295 | 685 |
| Stark, contratar y formar suplentes | Aureole | 70 | 7 / 1 | 84 | 8 | 2 | 140 | 270 | 380 |
| Frieren, aprendizaje con menos años de entreno | Derrota ante Macht | 58 | 7 / 4 | 98 | 4 | 2 | 140 | 275 | 40 |

35 combates, 351 rondas. En la cuarta partida Frieren y Ehre cedieron XP a Neu, que llegó al nivel 3. Macht rompió el sello en los tres intentos finales. Los 16 niveles costaron 1120 de oro frente a 1600 a la tarifa previa para las mismas compras. Es una comparación de precios, no una repetición de las partidas. Stark llegó al jefe con 5 de oro tras pagar 70 por un relevo y 60 por los guías. El coste anterior habría impedido combinar ambas compras con ese saldo. Mantener 70 por ahora.

### Equilibrio, pruebas y relevo

960 combates de IA adicionales con el mismo motor, los tres grupos de referencia de la entrega anterior y niveles 1 a 4 según la era. Para cada jefe se generaron 20 rivales por grupo y se repitió cada cruce con el mismo azar en cuatro condiciones. Victorias sobre 60 en cada columna.

| Jefe | Sin preparación | Filo | Guardia | Guías |
| --- | ---: | ---: | ---: | ---: |
| Bandidos | 60 | 59 | 60 | 60 |
| Aura | 48 | 53 | 55 | 48 |
| Qual | 37 | 50 | 47 | 37 |
| Macht | 16 | 24 | 28 | 16 |

Filo obtuvo más victorias ante Qual y Guardia ante Macht. Los guías actúan tras el combate. En las expediciones se ganaron los cinco combates con guías, así que el ahorro por retirada solo se comprobó en las pruebas lógicas. La muestra no permite estimar tasas de victoria de jugadores ni aislar el efecto del precio.

Compilación con caché de 88 archivos y 51/51 pruebas Node, 26 de Viaje. En Chromium se comprobaron también cancelación sin gasto, persistencia al recargar, imposibilidad de repetir la compra, selección y retirada del aprendiz. El recorrido general de Actions usa victorias inyectadas y se contabiliza aparte.

Pendiente de revisión humana por Pablo. Probar los guías antes de un atajo difícil y comprobar que perder cuesta un intento sin sumar los dos años extra. Comparar después el coste del relevo con formar un aprendiz antes de que se retire su mentor. No queda implementación pendiente de esta entrega. Pablo revisa Actions y la PR antes de habilitar E01 tras la integración. El siguiente responsable debe actualizar `equipo/examen` desde desarrollo por avance rápido si no hay divergencias.

<a id="v01-historias"></a>
## 2026-12-22 · V01 · Cierre jugable de Viaje al norte

Amigo 1 · Codex · `equipo/viaje` · [PR #1](https://github.com/Pqblo26/gremio-de-magos/pull/1) hacia `codex/desarrollo`. Base integrada `f8805b5`. Desde `2453c7a` se añadieron lógica y datos en `52bef29`, interfaz en `1c43451` y ajustes de dificultad y previsión en `243b9f0`.

### Cómo jugar y retomar una partida

- Abrir **Nueva historia** en el mapa. Cada era sortea uno de dos sucesos y dos voces del grupo. Se puede cerrar, responder antes de dejar la era o ignorarlo. Hay ocho historias en total. Las conversaciones se pueden consultar aunque los compañeros se hayan retirado.
- Cada respuesta concede una reliquia sin gastar tiempo ni oro. Hay diez posibles entre todas las partidas, incluidas dos exclusivas. Las tres primeras se equipan automáticamente. En **Reliquias** se puede quitar una y equipar otra. Se aplican al grupo sin modificar las fichas originales.
- Tras responder en las eras 2 y 4, desde la tercera parada, abrir **Desvío secreto**, investigar y desafiar a Revolte o Solitär. Solo se resuelve una vez por era. Consume la preparación del campamento y mantiene la ruta y el jefe obligatorio. Ganar cuesta un año y concede experiencia y la reliquia exclusiva, sin oro ni cristales. Perder o empatar cuesta un intento y tres años, uno con Guías. Puede terminar la partida.
- En **Leer el desenlace** hay cinco finales de victoria por orden de prioridad. Vencer a ambos guardianes, ayudar al menos tres veces, acumular al menos tres retiradas o llegar en hasta 40 años o en más de 40. Las dos derrotas distinguen si hubo retiradas. La colección queda en modo lectura.
- El guardado `gremio_viaje` admite los campos opcionales `historias[era]` (índice, voces, año, elección y resultado del desafío) y `equipadas`. Se reconstruyen los hallazgos desde las decisiones. Una partida antigua puede empezar en su era sin premios retroactivos. Mantener el orden de sucesos y los identificadores al editar el JSON.
- Se conserva la formación de relevos a 70 de oro por nivel. Quedan fuera el hambre, la gestión de provisiones y la fabricación de equipo. Sin cambios en motores compartidos, recursos gráficos, música ni banners.

### Equilibrio

1.080 combates de referencia tras el ajuste con `resolverBatalla`. Tres grupos 2-2-1 de las [primeras expediciones](#v01-expediciones), nivel igual al número de era, 20 semillas por grupo y el mismo rival en cada comparación. Victorias de 60 por celda, sin campamento. Las columnas de respuestas usan las tres últimas reliquias disponibles de esa línea, sin las exclusivas.

| Rival | Sin reliquias | Primeras respuestas | Segundas respuestas |
| --- | ---: | ---: | ---: |
| Bandidos | 59 | 59 | 58 |
| Ejército de Aura | 49 | 52 | 48 |
| Qual | 31 | 38 | 42 |
| Macht | 16 | 22 | 17 |
| Revolte | 27 | 33 | 37 |
| Solitär | 24 | 23 | 27 |

Sin reliquias se ganaban 58 y 51 duelos contra los guardianes en niveles 2 y 4. Se subieron a 5 y 6 para que el riesgo de perder un intento pese en la decisión. Los niveles obligatorios se mantienen. La mayor mejora observada fue contra Qual con las segundas respuestas. Las formaciones, la progresión y el equipo que elija una persona pueden cambiar estos resultados.

### Pruebas

Pasaron 59 pruebas de Node, 34 de Viaje, la compilación de producción y `git diff --check`. En Chromium se comprobó también cancelar, recargar, volver desde la vista previa y el máximo de tres reliquias con escenarios preparados aparte.

Expediciones desde el título en perfiles nuevos sobre la compilación de producción, con botones de Phaser, **Turno automático** y **Continuar el viaje**. Se aceleraron las esperas visuales sin modificar el azar ni inyectar victorias. Se separan de las simulaciones y de las pruebas generales de integración.

| Inicio | Versión | Años | Combates ganados/total | Guardianes vencidos | Desenlace |
| --- | --- | ---: | ---: | ---: | --- |
| Frieren | Inicial | 58 | 10/10 | 2 | Al otro lado del espejo |
| Fern | Inicial | 58 | 10/12 | 0, omitidos | Una luz en cada casa |
| Stark | Ajustada | 65 | 10/13 | 2 | Al otro lado del espejo |
| Frieren | Ajustada | 57 | 12/13 | 1 | La mesa de los ausentes |

Las cuatro llegaron a Aureole. En la última, Frieren perdió contra Revolte, conservó la ruta y venció a Solitär y Macht. Stark necesitó dos intentos contra Macht. Se observaron tres desenlaces en partidas completas y los siete se cubrieron en pruebas de lógica. Dos expediciones ajustadas con entrenamiento deliberado son insuficientes para estimar la dificultad para principiantes.

### Archivos y relevo

- `src/data/historiasViaje.json` contiene textos, umbrales, bonificaciones y rivales. `src/core/historiasViaje.js` resuelve decisiones, colección, desvíos y finales.
- `src/core/vistaHistoriasViaje.js` y `src/scenes/ViajeScene.js` enlazan mapa, diálogo, combate y cierre. `src/core/campamentoViaje.js` y `src/core/puebloViaje.js` aplican efectos al combate y las previsiones.
- `test/viaje.test.js`, `docs/REGISTRO.md` y `docs/TURNOS.md` recogen regresiones y relevo.

Desarrollo solicitado de Viaje completo. Pendiente de revisión humana por Pablo. Probar una partida antigua, omitir la primera historia y comparar en la tercera era la previsión de Qual con y sin reliquias. En la cuarta, cancelar el desvío y comprobar que sigue disponible Macht. Si hace falta ajustar, empezar por los valores del JSON y repetir `node --test` y `npm run build`. Mantener la PR abierta. E01 espera a que Pablo integre V01 y confirme el relevo.

## 22-12-2026 · Claude · Los modos suben de nivel al gremio

- Nuevo `progreso`: niveles con experiencia, pergaminos, reliquias permanentes y lazos por victorias. Pantalla **Mejorar** (HTML) desde Sede y Equipo.
- La Torre se puede subir con tu gremio y perdona la primera interrupción de cada planta, como los demás modos.
- Rivales de élite de la liga más fuertes desde la segunda temporada (6/8/12 y 6/9/12 → 8/13/17 y 8/14/18, tope 12 → 20). Puesto medio con `node pruebas/historia.js 8 4242`:

| Perfil | T1 | T2 | T3 | T4 | Títulos T2–T4 |
|---|---|---|---|---|---|
| Normal, solo liga | 10,5 | 8,3 | 7,7 | 6,2 | 0 % |
| Normal y modos | 8,6 | 4,9 | 4,4 | 3,9 | 0 % |
| Experto, solo liga | 7,5 | 4,1 | 3,8 | 3,8 | 0 % |
| Experto y modos | 5,8 | 2,4 | 2,2 | 1,5 | 21, 21 y 67 % |

El simulador reparte los premios de los modos como una cantidad fija por temporada; no juega esos modos.
- **Banners** en HTML (`src/interfaz/banners.js`): escaparate con el personaje elegido en grande y su ficha, garantía con barra y cartas que se giran al tirar. Mismas reglas, precios y probabilidades.
- **Guía del gremio** (`src/interfaz/guia.js`), desde la aldea: siete temas, con los números sacados de los datos. Los consejos de la primera visita vuelven a salir en Equipo, Mejorar y Banners.
- **Música**: fundidos al cambiar de pista, cada una sigue por donde iba y calla con la pestaña escondida.
- **Sede, Liga y Posada** en HTML (`src/interfaz/sede.js`, `liga.js`, `posada.js`) con marco común (`marco.js`: menú, barra y avisos). Los viajeros bajan del carruaje boca abajo y se giran. Mismas reglas.
- **Edificios, Mercado, Colección y fin de temporada** en HTML. En Edificios la aldea pintada ocupa la pantalla (la dibuja Phaser debajo de la capa). El Mercado deja elegir primero la comida y luego a quién, y pide confirmar con «Comprar».
- **Encargos, Copa, Calendario, Agenda, Estrategia y Órdenes** en HTML (`encargos.js`, `copa.js`, `preparar.js`), y también **Escudo, Trayectorias y Obras** (`gremio.js`), **Mis equipos, Vínculos y Buscar viajeros** (`parejas.js`), **Temporada y Líderes** (`palmares.js`). Ya no queda ninguna sección del gremio en Phaser. Las listas se desplazan en vez de ir por páginas. Mismas reglas.
- **Torre, Reto semanal, Aula y resultado del combate** en HTML (`torre.js`, `semanal.js`, `aula.js`, `resultado.js`). El resultado enseña en grande al mejor de los tuyos y el informe se abre ahí mismo. Mismas reglas. Falta pasar Viaje, Examen y el menú de duelo.
- **Reto semanal**: 120 + 80 cristales (antes 50 + 25, menos de una tirada).

## 22-12 · Letra lisa en los datos

A petición de Pablo, atributos, hechizos, premios y menú de combate dejan la letra pixel y pasan a «Grimorio Lisa»: la misma letra de fantasía sin pixelar. Las cifras se retocan en `scripts/fuente-lisa.py` porque el 1 original parecía una I. Títulos, nombres y botones siguen en pixel. De paso, el aviso «¡Ventaja de escuela!» ya no se sale del panel de combate.

Después, también a petición de Pablo, los atributos y sus cifras pasan a la versión sin negrita; el papel (Media, Vanguardia, Retaguardia), los hechizos y los premios la conservan.

## 23-12 · Lista de Pablo: combates, Examen y menús dibujados

- **Combates por turnos**: el Auto juega entero hasta que se vuelve a pulsar, velocidad ×5, órdenes por personaje (Sede > Órdenes automáticas) y combates más cortos. Los hechizos normales enseñan un solo golpe; la animación entera queda para la Ulti (se puede acortar en Sonido).
- **Animaciones y Ulti para todos**, collabs y variantes incluidas. Las variantes de San Valentín aún no tienen animación. En Laid-Off se elige cara rara o normal.
- **Examen**: el duelo de hechizos pasa de seis técnicas a tres con un solo triángulo (Ataque gana a Análisis, Análisis a Barrera y Barrera a Ataque). IA nueva: frente, formación, objetivo común y planes. HUD en HTML (`campal.js`). Los hechizos para copiar ya no pueden ser uno que todo el grupo sepa.
- **Menús**: `src/interfaz/estampa.js` tiene las piezas para enseñar en vez de escribir: `estampa` (paisaje con gente), `tablero` (dos formaciones cara a cara), `efectos8` y `pago` (icono y cifra). Las usan el Examen, el Viaje, Estrategia, Agenda, Vínculos, Mis equipos, Encargos y Obras.
- **Escudos** nuevos en la liga y taller para el propio. Monedas y gemas nuevas. Los banners ya no dicen cuál es el siguiente. Atajos entre secciones desde Equipo, Edificios y Banners.
- **Partida de pruebas** con `?pruebas` en la dirección: todo desbloqueado y guardado aparte (`src/core/pruebas.js`).

Equilibrio: los combates del Examen bajan de unos 170 s a 65-110 s y de 43 a 8-12 bajas. La escolta de Serie baja de nivel 2 a 1. Victorias de la IA en 50 combates con la ventaja de cada inicial y sin fichajes ni hechizos copiados (final con grupos variados en 2-2-1 y cuatro entrenamientos):

| Inicial | 1.ª | 2.ª | 3.ª | Semifinal | Final |
|---|---:|---:|---:|---:|---:|
| Frieren | 50 | 45 | 34 | 20 | 25 |
| Fern | 50 | 49 | 42 | 27 | 20 |
| Stark | 50 | 39 | 21 | 13 | 19 |

No se ha probado en móvil ni medido en un PC real.
