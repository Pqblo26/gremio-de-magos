# Gremio de magos · Traspaso de Codex a Claude

Rama [codex/desarrollo](https://github.com/Pqblo26/gremio-de-magos/tree/codex/desarrollo) · [Diferencias respecto a main](https://github.com/Pqblo26/gremio-de-magos/compare/main...codex/desarrollo) · [Registro detallado](REGISTRO.md)

## Antes de continuar

Trabaja desde el último commit de la rama y lee también AGENTS.md y docs/HANDOFF.md. El punto de partida fue 9dd8df1. El informe actualiza el traspaso de diciembre. Las decisiones más recientes de Pablo prevalecen.

- La prioridad es ampliar las mecánicas jugables. Reservar la revisión de fallos y el equilibrio general para el final. **El lanzamiento con el banner de Navidad sigue programado antes del 31-12-2026** (confirmado por Pablo el 22-12).
- Historia conserva todas las cartas, incluidas las promocionales, y alinea cinco. Viaje y Examen conservan los límites propios de cada partida.
- Pablo y Claude preparan las ilustraciones de cuerpo entero a 512 × 512 con PixelLab. Los sprites de combate siguen a 64 × 64. Esperar al lote completo y al aviso de Pablo. No se ha añadido arte de personajes.
- La música está aplazada hasta que Pablo entregue los archivos. Antes de incluir grabaciones en una compilación pública queda por aclarar su distribución.
- Codex trabaja directamente en GitHub. La rama ejecuta comprobaciones remotas y no publica en Pages. Evitar integrar a ciegas si Claude ha avanzado en paralelo. Revisar en particular HistoriaScene.js, data.js y los JSON de contenido.

## Trabajo anterior hasta 1c782ec

| Área | Cambios y correcciones | Referencias |
| --- | --- | --- |
| Integración continua | Flujo aparte con Node 22, compilación Vite, pruebas lógicas, Chrome y simulaciones reproducibles. Admite cartas sin técnica de firma. | d480196, 3e8649e, 48abffe |
| Liga | El resultado rápido usa los turnos de la IA y bajas reales. Puntos por ganador, incluso cuando se rompe el sello con menos KO. Calendario estable de ida y vuelta. Las jornadas ya guardadas no se recalculan. | 70f056b, 28a67ad, 19e41cc |
| Plantilla y economía | Sin tope de 16. Páginas, filtros, sustituciones entre páginas, entrenamiento con cinco y validación del saldo al comprar. Ofertas de carruaje persistentes, llegadas por hora, duplicados y agotamiento del catálogo. Protección frente a tiradas repetidas o de banners cerrados. | 4f22674, 6474c65, 5856baf |
| Viaje | Los cuatro jefes son obligatorios. Prepararse antes del jefe cuesta años y no salta la era. Salida de ruinas al perder el grupo por retiros. | 5adfa5a |
| Examen | Tras interrumpir una prueba se conserva rival, equipo y vida. Las ofertas para fichar y copiar se mantienen al volver o recargar. | 93dcd71, b550f96 |
| Arte y aplicación sin conexión | Ilustraciones bajo demanda, hasta doce texturas recientes más las que estén en uso, ampliación de ficha y acceso desde el carruaje. Caché generada al compilar. Chrome arrancó con partida guardada tras detener el servidor. | f0b93cd, 08073cc, c489807 |
| Equilibrio | Simulaciones con semilla y grupos de referencia. Se detectó una final exigente en Examen. Con cuatro entrenamientos y 2-2-1 ante rivales de nivel 2 se ganaron 20/50 con Frieren, 2/50 con Fern y 7/50 con Stark. Se probaron otros niveles sin cambiar los publicados. | 2aa73d4, 2288377, bd01dd2 |

## Desarrollo de esta sesión

Las cantidades siguientes son decisiones provisionales de diseño de Codex. Los datos se leen desde src/data a través de src/core/data.js. Los nombres de los módulos de lógica y vista en las secciones siguientes son relativos a src/core.

### Historia

1. **Encargos** · 7f69dd3, 7fde2f6. En Encargos elige uno de tres contratos rotativos y dos suplentes de distinta identidad. La oferta se determina por fecha de liga. Hay nueve historias, de una a tres jornadas. El grupo queda fuera de alineación automática, manual y banquillo. Puede cruzar la temporada. La recompensa de oro o habitantes queda fijada al salir y se abona al cerrar la jornada de regreso, antes de evaluar la fase de la aldea. Un rol adecuado añade un 20 %, un vínculo un 15 % y cada nivel de edificio un 3 %. Los porcentajes se suman. Ver encargos.js y tablon.js.
2. **Estrategia** · 5b96fc8. En Sede o Liga se pueden examinar los cinco rivales, sus vínculos y las ventajas de escuela. Equilibrio conserva los valores habituales. Asalto intercambia cinco puntos de defensa por cinco de poder. Celeridad da seis de velocidad y encarece el maná un 12 %. Bastión añade un 20 % al sello y resta cuatro de poder. Reserva reduce un 12 % el coste y resta cinco de velocidad. Los multiplicadores se combinan con la aldea. Jugar, simular y resolver rápido comparten prepararPartido. Caduca al cerrar la jornada. Ver planes.js y estrategia.js.
3. **Temporada** · 2ceef8a. Se elige puntuación, KO o encargos hasta completar la quinta jornada. Por defecto cuenta la puntuación. Solo se cobra el mejor tramo al pulsar Nueva temporada. Las primas máximas son 480, 500 y 360 de oro. El palmarés registra clasificación, campeón, puntos, balance, KO, objetivo y prima de cada año a partir de la actualización. Ver temporada.js y palmares.js.

### Desafío semanal · 94a0d7c

Quinto modo en portada. Renovación los lunes a las 00:00 UTC. Nueve préstamos de la obra, tres por rol, y cinco titulares. El oponente toma cinco del mismo grupo. La selección semanal es reproducible. El azar del combate sigue activo. Hay seis reglas simétricas y una meta secundaria por regla. Se puede reintentar sin límite. Primera victoria +50 cristales y objetivo adicional +25, una vez cada uno por semana y perfil local. La marca recuerda intentos, alineación y mejor número de rondas. No hay servidor ni clasificación en línea. El reloj y el almacenamiento del navegador son de confianza. Ver semanal.js, SemanalScene.js, TurnBattleScene.js y ResultScene.js.

### Viaje al norte · a5f1f14

En la ruta aparece Carta del norte. Cuatro capítulos opcionales, uno por era, con tres decisiones cada uno. Se puede aplazar hasta cambiar de era. Hay alternativas sin coste y otras que gastan oro o hacen pasar un año, con el envejecimiento y los retiros normales. Las mejoras afectan al grupo presente. Las cartas no saltan etapas ni jefes y no dan cristales. El diario conserva las consecuencias y se consulta también al final. Ver cartasViaje.js y correo.js.

### Examen · 07b478f

En la preparación se puede equipar un pergamino. Barrera da un 25 % de vida al sello, Manantial reduce el coste de maná un 20 % y Temple añade cinco puntos de poder y defensa al grupo, incluido el banquillo. Cada uno se usa una vez por examen. Una victoria o derrota lo consume. Los empates y las interrupciones lo conservan. Se distingue al que aprueba sin usarlos. Sin cambios en los niveles de los rivales ni en los premios. Ver pergaminos.js y estuche.js.

### Trayectorias y escuela · 63109db

Sede → Trayectorias. La antigüedad, los partidos, las victorias, los encargos y las clases empiezan a contabilizarse al incorporar esta versión. Cada temporada suma un año de edad por identidad base. Las variantes comparten edad, pero no estadísticas de carrera. Un suplente veterano, con un año de antigüedad o cinco partidos, puede pasar voluntariamente a enseñar. El cambio es reversible y conserva todas las cartas. Mientras enseña no juega ni sale de encargo. Añade defensa, poder o velocidad según el rol a todos los titulares. La bonificación pasa de dos a tres y cuatro puntos a los 15 y 45 partidos. Historia no aplica pérdida de nivel por edad. Viaje mantiene su retiro natural. Ver trayectorias.js y escuela.js.

### Torre sin fin · 59f3d6b

Sexto modo en portada. Tres expediciones de cinco, tres intentos y dos salas alternativas por piso. Hay tres encuentros de guardianes en rotación cada cinco pisos. El rival sube un nivel cada tres plantas. Se elige una de tres recompensas por victoria. Hay diez tipos de recompensa. Las mejoras duran un ascenso. Una derrota o un empate gasta un intento y conserva las rutas. Existe retirada con confirmación y un récord local de plantas, sin premios de cristales. Ver torre.js y TorreScene.js.

### Insignias · 2bb83f4

Sede → Escudo. Ocho colores y doce símbolos. Cuatro están disponibles desde el principio. Se desbloquean los demás con victorias de liga, encargos, crecimiento de la aldea, título de liga y los récords locales de los demás modos. La vista previa se aplica al guardar. El cambio es cosmético y se refleja en los duelos, la tabla, los resultados y el podio.

### Obras públicas · ffad7c0

Aldea → Obras públicas. Puente de 400 de oro en tres jornadas, huerta de 850 en cuatro y faro de 1600 en cinco. Cada uno tiene dos usos excluyentes, con confirmación previa. Una obra en curso como máximo. Las mejoras se dibujan en el pueblo y no cuentan como niveles de los seis edificios. Revisar la rentabilidad a largo plazo de las rutas comerciales y el crecimiento de población, sobre todo con encargos cortos y comedor.

### Copa · 319f17a

Liga → Copa. Torneo opcional de 16 gremios en campo neutral. Las rondas se abren en las jornadas 1, 8, 16 y 24. Los premios por victoria son 80, 120, 180 y 300 de oro. Si el jugador empata repite el cruce. Las eliminatorias no consumen el plan ni avanzan la liga, el entrenamiento, los encargos o las obras. Se aplican biblioteca y docente. El cuadro se guarda y la temporada archiva el resultado. Una copa sin terminar se cierra al pasar de año. Ver copa.js y cuadro.js.

### Coordinación y calendario · 6c0150f, 58a8b22

[Guía de reparto](EQUIPO.md) para tres hilos. El flujo Comprobar el juego se ejecuta también para las propuestas cuya base sea codex/desarrollo. Esta configuración no crea ramas, tareas ni permisos para otras personas.

Sede → Calendario permite consultar los 240 duelos de la temporada. Registra el ganador real y los KO en orden local y visitante. Las fechas antiguas sin datos muestran «Sin acta». Los amistosos usan la plantilla y los bonos actuales. No son una reproducción histórica, no dan premios y no avanzan la liga. Se puede repetir un amistoso desde su resultado.

### Batalla rápida y estadísticas · 3b6fa27, 3bd27b5

- En Batalla rápida → Duelo local o IA se elige entre seis grupos. Se permite usar el mismo equipo. Dos personas pueden compartir el dispositivo. El panel oculta las órdenes al pasar los controles, luego el motor de turnos resuelve ambas selecciones juntas. Es un duelo presencial sin red y sin premios.
- En los resultados por turnos hay un informe por personaje de daño, sello, curación, protección, daño recibido y bajas. Respeta vida restante, curación efectiva y absorción atribuida al mago que lanzó la barrera. El resumen original de daño al sello conserva su cálculo bruto. El calendario guarda los detalles del jugador durante la temporada, también si se elige el resultado rápido. No se guarda cada acción de la batalla.

### Preparación de PixelLab · 0cfb685

El manifiesto src/data/animaciones.json está vacío de recursos. El código de movimiento admite hojas de 64 × 64 por celda, reposo y ataque opcionales, tanto por turnos como en tiempo real. Mantiene el PNG si no hay hoja válida. Se carga solo lo que entra en combate. Ver [instrucciones de exportación](ANIMACIONES.md). La cuadrícula geométrica usada en Chrome se crea en memoria. Sigue pendiente verificar los archivos reales cuando Pablo los entregue.

### Reclutamiento, vínculos y equipos · c7b45bc, 674d729, f14a9cc

- Carruaje → Buscar viajeros. Una búsqueda a la vez. Solo personajes de la obra que faltan. Para bronce, plata, oro y leyenda se requieren niveles de posada 0, 1, 2 y 3. Tardan 3, 5, 9 y 15 jornadas y cuestan 250, 550, 1450 y 3600 de oro. Tener un contacto vinculado ahorra una jornada. Solo se paga al fichar. La adquisición por otro medio cancela la búsqueda sin coste y una oferta del carruaje tiene preferencia.
- Colección → Álbum de vínculos. Veinticinco parejas, filtros, victorias conjuntas de liga y propuesta de cinco titulares con formación. Las variantes cuentan por identidad. La propuesta prioriza continuidad y compatibilidad por rol. El usuario confirma antes de cambiar el equipo.
- Alineación → Mis equipos. Tres combinaciones guardadas con sus formaciones. No se duplican cartas ni mejoras. Los equipos con alguien ausente quedan guardados y se pueden reutilizar al regreso.

### Clasificaciones, órdenes y agenda · 3f9d0f0, dacd75d, 7c1eeab

- Temporada → Líderes de liga. Clasificaciones por KO, daño, daño al sello, curación y protección, con filtro por gremio. En caso de empate se comparte la distinción. Una fila del palmarés abre los premios y el resumen de Copa de ese año. Sin bonificación económica.
- Sede → Estrategia → Órdenes automáticas. Prioridad de blancos por fila y cuatro ritmos para la IA del jugador. La selección solo considera objetivos permitidos por el motor. Se conserva entre encuentros de Historia, amistosos y Copa. En manual se puede cambiar el blanco sugerido. Los valores predeterminados conservan el comportamiento anterior.
- Agenda reúne las tareas de la jornada y abre las pantallas relacionadas. Se priorizan entrenamiento, ofertas y plazos próximos. Consultarla no consume recursos.

### Aula de combate · ff39f25

Se accede desde la portada. Seis situaciones de un turno sobre alcance, escuela, curación, provocación, ocultación y ruptura de sello. Usan TurnBattle y no consumen recursos. Se pueden repetir y consultar pistas. Se añade una prueba que intenta todas las opciones de cada situación y un recorrido de Chrome.

## Partidas y datos

Se mantienen las claves existentes del navegador. Los campos nuevos son opcionales. No hay migración destructiva ni sincronización entre personas o dispositivos.

| Almacenamiento | Datos relevantes |
| --- | --- |
| gremio_historia | encargos, plan, servicios, objetivo, historial, carreras, edades, mentor, blason, copa, actas, busqueda, lazos, equipos, rendimiento y ordenes. Dentro de aldea se añaden construccion y obras. |
| gremio_viaje | cartas guarda el año y la opción elegida por era. |
| gremio_examen | pergamino y usados se conservan mientras dure la partida. |
| gremio_semanal | Resultados por semana UTC, con premios ya cobrados y selección. |
| gremio_aula | Ejercicios resueltos en el navegador. |
| gremio_torre | Estado actual, rutas sorteadas, reliquias y récord. |
| gremio_cristales | Bolsa común del perfil. De los modos nuevos solo el semanal añade cristales. |

Las cifras de la sesión son provisionales. En particular, comparar el tiempo hasta capital antes y después de obras y encargos, la capacidad de adquirir leyendas y el rendimiento de los pergaminos en la prueba final. El simulador anterior no cubre todas estas decisiones.

## Comprobación final y entrega

[Último cambio jugable ff39f25](https://github.com/Pqblo26/gremio-de-magos/commit/ff39f254159265a8763b73e154d13922ecf1489c) · [GitHub Actions](https://github.com/Pqblo26/gremio-de-magos/actions/runs/50915892861)

- Compilación correcta, caché inicial de 88 archivos y 25 pruebas de Node superadas. Se verificaron también los seis ejercicios del Aula. Chrome completó el cambio a la segunda temporada, el regreso a portada y el arranque sin servidor. La mediana de la jornada rápida con redibujado fue de 11,2 ms en el ejecutor de pruebas.
- El recorrido de Historia simula una eliminatoria de Copa y un partido de liga con el motor, sin esperas visuales, y las otras 29 jornadas usan el resultado rápido. También comprueba la posada, el puente, el tablón, estrategias, palmarés, docente, colección completa de prueba y equipos favoritos. Incluye una partida semanal, una planta de Torre, un duelo local y el Aula.
- Las victorias de Viaje y Examen se inyectan para cubrir 16 etapas y cinco pruebas. En el Examen se entra además en un combate real y se interrumpe para comprobar que conserva su estado. Las simulaciones de equilibrio se ejecutan aparte. No equivale a superar manualmente esos modos ni garantiza el equilibrio de todas las combinaciones.
- Correcciones de las pruebas durante esta sesión. 7fde2f6 evita ejecutar un test antes de cargar los módulos de Vite. 9a9e646 normaliza el separador invisible de las ligaduras de la fuente. ce3c791 restaura las animaciones entre pruebas para evitar perder la transición de la Torre.
- Sigue pendiente la revisión visual humana, sobre todo de textos largos, ilustraciones finales y hojas reales de animación. Revisar la economía tras varias temporadas y hacer pruebas con partidas antiguas antes de publicar. No se ha verificado un despliegue de estos cambios en Pages.

Pablo pidió parar tras el Aula para decidir cómo incorporar a otras dos personas. No se han creado hilos, invitaciones ni ramas para ellas. La propuesta de reparto se encuentra en [EQUIPO.md](EQUIPO.md). En el momento del cierre, main sigue en 9dd8df1. El código jugable está en codex/desarrollo.
