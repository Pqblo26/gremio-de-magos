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
