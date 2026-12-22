# Gremio de magos

> **Para desarrolladores e IAs:** el estado completo del proyecto, las decisiones y lo que falta están en [docs/HANDOFF.md](docs/HANDOFF.md) (resumen en [AGENTS.md](AGENTS.md)).

Juego de navegador en pixel art inspirado en el mundo de Frieren: gestionas un gremio de magos que crece de aldea a capital, fichas personajes y compites en batallas 5 contra 5: por turnos en la liga y en tiempo real en el Examen de magos.

Estado: **versión 0.5**. Batalla 5v5 en PC, 50 personajes de la obra, 15 variantes de temporada, 23 collabs preparadas y cuatro modos:

- **Historia**: fundas tu gremio, recibes aventureros del carruaje de viajeros (cada 6 h o cada 3 jornadas), entrenas en cada jornada, compras comidas en la despensa y juegas la Liga de la Asociación (16 gremios, 30 jornadas). Cada batalla se puede jugar, ver simulada o resolver al instante.

- **Examen de magos**: eliges inicial, haces un draft de 4 compañeros y superas cinco pruebas seguidas (la última, contra la escolta de Serie). Entre pruebas eliges recompensa: fichar, entrenar o copiar un hechizo del rival. Tienes una vida extra.
- **Viaje al norte**: roguelike de cuatro eras hasta Aureole; cada parada cuesta años y los humanos envejecen.
- **Batalla rápida**: tu gremio contra el Halcón Gris, por turnos.

## Cómo se juega

### Gremio y alineación

En Historia puedes conservar todas las cartas, incluidas las promocionales. Siempre combaten cinco titulares. Las páginas de Alineación y Despensa muestran hasta 16 cartas cada una. Usa los filtros de rol o **Promos** para encontrar a alguien. Con cinco titulares, elige primero la carta que entra y después a quien sale en el tablero. **Cancelar** mantiene tu equipo.

En **Liga** puedes consultar el calendario. **Resultado rápido** utiliza el motor de turnos con IA en ambos bandos y omite las animaciones. Los combates usan azar, así que repetir el mismo duelo puede dar resultados distintos. La victoria suma tres puntos y el empate uno. Se puede ganar rompiendo el sello aunque el rival consiga más KO.

Cuando una ficha tiene ilustración, pulsa la imagen o **Ampliar ilustración** para verla en grande. Cierra la ampliación con Esc o con el botón de vuelta.

### Combate por turnos (Historia y Batalla rápida)

Cada ronda eliges qué hace cada uno de tus cinco magos (atacar, hechizo, técnica firma, ocultar maná o defender) y después actúan todos por orden de velocidad. Gana quien rompa el sello rival, que solo se puede atacar cuando cae su vanguardia, o quien deje a todo el grupo rival fuera de combate. A las 30 rondas gana el más entero.

Controles: flechas e `Intro` (o el ratón) para elegir, `Esc` para volver. "Turno automático" deja que la IA elija por los que falten y "Velocidad" acelera las animaciones.

### Viaje al norte

Cuatro eras desde el sur hasta Aureole, con un jefe al final de cada una. En cada parada eliges entre combate, atajo, pueblo, ruinas, entrenar o festival, y cada opción cuesta años. Los humanos envejecen: a partir de los 50 rinden menos y a los 68 se retiran, dejando un recuerdo que fortalece a todo el grupo. Solo se puede entrenar dos veces por era. Elfos y demonios no envejecen; los enanos, casi. Tienes tres intentos.

### Examen de magos (tiempo real)

Gana quien rompa el sello rival o, al acabar los 3 minutos, quien tenga el sello más entero (si la diferencia es menor de 15 puntos, deciden los KOs). El sello apenas recibe daño mientras todos sus defensores siguen en pie y se abre cuando caen dos o más. Quien va a por el sello se detiene si le golpean.

Controles:

- Clic en un aliado para seleccionarlo; arrastra para dibujarle un camino.
- Clic en un enemigo (o clic derecho) para presionarlo; clic en el sello rival para atacarlo.
- `1` `2` `3` habilidades (luego clic para apuntar), `R` firma, `H` ocultar maná.
- `Espacio` pausa táctica, `Tab` cambia de aliado, `Esc` cancela.
- En los duelos, elige técnica con `1`–`6`.

### Banners y cristales de maná

En la pestaña **Banners** del modo Historia se tira con cristales de maná para conseguir variantes de temporada (Navidad abierto; Año Nuevo, San Valentín y las collabs se abren según el calendario de `src/data/banners.json`). Los cristales se ganan jugando: en cada jornada de liga, al acabar la temporada, en el Examen y en el Viaje. Si las primeras 49 tiradas de un banner no dan una variante, la número 50 la garantiza. El contador se reinicia al conseguirla. Una variante repetida se despierta y gana estadísticas. Los personajes de la obra siguen llegando en el carruaje.

## Instalar como aplicación

En navegadores compatibles, abre la web de GitHub Pages y elige **Instalar** o **Añadir a pantalla de inicio**. Espera a que termine la primera descarga antes de desconectarte. La copia de arranque incluye las escenas y los sprites. Las ilustraciones se descargan cuando aparecen en pantalla. Si falta alguna, verás el sprite. Las partidas se guardan en el navegador de ese dispositivo.

## Sonido

Los efectos se generan en el navegador. La música tiene tres niveles, de más a menos prioridad:

1. La que cada jugador carga en **Sonido** (pantalla de título). Se guarda solo en su navegador.
2. Los archivos de `public/musica/` que aparezcan en `public/musica/pistas.json` (ver `public/musica/LEEME.md`).
3. La música original generada por el juego.

## Desarrollo

```bash
npm ci           # Node 22
npm run dev      # servidor local
npm run build    # genera dist/ y prepara el arranque sin conexión
node --test      # reglas, datos y simulación de liga
```

Stack: Phaser 4 + Vite, JavaScript con módulos ES. Los datos (personajes, habilidades, escuelas, formaciones) están en `src/data/*.json`. Para añadir sprites propios, mira `public/assets/sprites/LEEME.md`.

El flujo de comprobación de `codex/desarrollo` compila y ejecuta las pruebas en Linux. `node pruebas/navegador.js` necesita Chrome, ChromeDriver y la compilación previa. Inicia un perfil de prueba, recorre los modos y comprueba la recarga sin servidor. `node pruebas/equilibrio.js` compara equipos con semillas fijas. Los resultados están en el resumen de cada ejecución de GitHub Actions.

Cada push a `main` se publica en GitHub Pages con `.github/workflows/pages.yml`.
