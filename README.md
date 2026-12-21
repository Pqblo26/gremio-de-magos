# Gremio de magos

> **Para desarrolladores e IAs:** el estado completo del proyecto, las decisiones y lo que falta están en [docs/HANDOFF.md](docs/HANDOFF.md) (resumen en [AGENTS.md](AGENTS.md)).

Juego de navegador en pixel art inspirado en el mundo de Frieren: gestionas un gremio de magos que crece de aldea a capital, fichas personajes y compites en batallas 5 contra 5: por turnos en la liga y en tiempo real en el Examen de magos.

Estado: **versión 0.5**. Batalla 5v5 en PC, 50 personajes de la obra, 15 variantes de temporada, 23 collabs preparadas y cuatro modos:

- **Historia**: fundas tu gremio, recibes aventureros del carruaje de viajeros (cada 6 h o cada 3 jornadas), entrenas en cada jornada, compras comidas en la despensa y juegas la Liga de la Asociación (16 gremios, 30 jornadas). Cada batalla se puede jugar, ver simulada o resolver al instante.

- **Examen de magos**: eliges inicial, haces un draft de 4 compañeros y superas cinco pruebas seguidas (la última, contra la escolta de Serie). Entre pruebas eliges recompensa: fichar, entrenar o copiar un hechizo del rival. Tienes una vida extra.
- **Viaje al norte**: roguelike de cuatro eras hasta Aureole; cada parada cuesta años y los humanos envejecen.
- **Batalla rápida**: tu gremio contra el Halcón Gris, por turnos.

## Cómo se juega

### Combate por turnos (Historia y Batalla rápida)

Cada ronda eliges qué hace cada uno de tus cinco magos (atacar, hechizo, técnica firma, ocultar maná o defender) y después actúan todos por orden de velocidad. Gana quien rompa el sello rival, que solo se puede atacar cuando cae su vanguardia, o quien deje a todo el grupo rival fuera de combate. A las 30 rondas gana el más entero.

Controles: flechas e `Intro` (o el ratón) para elegir, `Esc` para volver. "Turno automático" deja que la IA elija por los que falten y "Velocidad" acelera las animaciones.

### Viaje al norte

Cuatro eras desde el sur hasta Aureole, con un jefe al final de cada una. En cada parada eliges entre combate, atajo, pueblo, ruinas, entrenar o festival, y cada opción cuesta años. Los humanos envejecen: a partir de los 50 rinden menos y a los 68 se retiran, dejando un recuerdo que fortalece a todo el grupo. Elfos y demonios no envejecen; los enanos, casi. Tienes tres intentos.

### Examen de magos (tiempo real)

Gana quien rompa el sello rival o, al acabar los 3 minutos, quien tenga el sello más entero (desempate: KOs). Cada aliado fuera de combate deja tu sello más expuesto.

Controles:

- Clic en un aliado para seleccionarlo; arrastra para dibujarle un camino.
- Clic en un enemigo (o clic derecho) para presionarlo; clic en el sello rival para atacarlo.
- `1` `2` `3` habilidades (luego clic para apuntar), `R` firma, `H` ocultar maná.
- `Espacio` pausa táctica, `Tab` cambia de aliado, `Esc` cancela.
- En los duelos, elige técnica con `1`–`6`.

### Banners y cristales de maná

En la pestaña **Banners** del modo Historia se tira con cristales de maná para conseguir variantes de temporada (Navidad abierto; Año Nuevo, San Valentín y las collabs se abren según el calendario de `src/data/banners.json`). Los cristales se ganan jugando: en cada jornada de liga, al acabar la temporada, en el Examen y en el Viaje. A las 50 tiradas sin variante, la siguiente es segura; una variante repetida se despierta y gana estadísticas. Los personajes de la obra siguen llegando en el carruaje.

## Instalar como aplicación

Desde la web publicada (GitHub Pages, https), Chrome y Edge muestran un botón de **Instalar** en la barra de direcciones; en el móvil, *Añadir a pantalla de inicio*. Se abre a pantalla completa como una aplicación y, tras la primera visita, funciona sin conexión.

## Sonido

Los efectos se generan en el navegador. La música tiene tres niveles, de más a menos prioridad:

1. La que cada jugador carga en **Sonido** (pantalla de título). Se guarda solo en su navegador.
2. Los archivos de `public/musica/` que aparezcan en `public/musica/pistas.json` (ver `public/musica/LEEME.md`).
3. La música original generada por el juego.

## Desarrollo

```bash
npm install
npm run dev      # servidor local
npm run build    # genera dist/
```

Stack: Phaser 4 + Vite, JavaScript con módulos ES. Los datos (personajes, habilidades, escuelas, formaciones) están en `src/data/*.json`. Para añadir sprites propios, mira `public/assets/sprites/LEEME.md`.

Cada push a `main` se publica en GitHub Pages con `.github/workflows/pages.yml`.
