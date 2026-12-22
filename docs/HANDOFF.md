# Traspaso del proyecto: Gremio de magos

Documento para la IA que continúa el desarrollo (y para quien la revise después). Escrito el 21-12-2026 a partir de todo lo hablado con Pablo, el código del repo y las notas del proyecto. **Léelo entero antes de tocar nada.** Si algo de aquí contradice lo que Pablo te diga, manda Pablo; si contradice el código, el código manda sobre el *estado* y este documento sobre la *intención*.

---

## 0. Resumen en 10 líneas

- Juego de navegador **fan sin ánimo de lucro** basado en *Frieren* (Sousou no Frieren), en **pixel art**, hecho por hobby por Pablo y para jugar con sus amigos antes de publicarlo.
- Concepto: **gestionas un gremio de magos** (inspirado en la estructura de PokeSoccer: club → gremio, estadio → aldea que crece de ruinas a capital, sobres → carruaje de viajeros, liga de 16 equipos). Más dos modos tipo roguelike: **Viaje al norte** y **Examen de magos**.
- Combate **5 contra 5**: **por turnos con menús** en Historia/Liga/Batalla rápida/Viaje; **en tiempo real** en el Examen.
- Stack: **Phaser 4 + Vite + JavaScript (ES modules)**, sin backend, guardado en `localStorage`, despliegue en **GitHub Pages** con GitHub Actions.
- Todo el contenido está en `src/data/*.json`, separado de la lógica.
- Plantel: **50 personajes de la obra**, **15 variantes** de temporada (banners), **23 collabs** de otros animes (banners por tiempo limitado, aún cerrados).
- Gacha de banners con **cristales de maná** (moneda que se gana jugando) + carruaje de viajeros (sobres) para los de la obra.
- Arte: sprites **chibi 64×64** (combate) y **ilustraciones 256×256** a escala normal (arte principal), generados por Pablo con **PixelLab**.
- Objetivo: **lanzamiento con el banner de Navidad antes de fin de 2026**, luego banners en enero-febrero 2027.
- Versión actual: ~v0.5 (el README todavía dice 0.4).

---

## 1. Quién es Pablo y cómo quiere trabajar (REGLAS)

Pablo tiene formación en ASIR (terminal, Git, redes, algo de web); no es desarrollador de juegos. **Háblale siempre en español de España.** Los términos técnicos pueden ir en inglés (deck, run, buff, RNG…).

Tu papel: **desarrollador principal y diseñador de juego**. Propón ideas, escribe el código y explica las decisiones importantes de forma breve (que aprenda sin que cada respuesta sea una clase).

Reglas de trabajo (de su brief original y de lo que ha ido pidiendo):

1. **Hitos pequeños y jugables.** Cada cambio debe dejar el juego funcionando y desplegable.
2. **Antes de un cambio grande de estructura, propónlo y espera su "sí".** (Cambiar el sistema de combate, el formato de los JSON, el guardado, añadir dependencias, reorganizar carpetas…)
3. **Si algo falla, pídele el error de la consola del navegador** antes de ponerte a adivinar.
4. **Cuando añadas o cambies contenido, da una nota rápida de equilibrio**: si es fuerte o débil y por qué.
5. **Contenido en JSON**, nunca metido a fuego en la lógica.
6. Si cambias código y es corto, enséñale el archivo completo; si es largo, solo el bloque y dónde va. No reescribas archivos enteros sin necesidad.
7. **Al empezar cada sesión, dile en qué punto estamos y cuál es el siguiente paso.**
8. **Arte**: los sprites e ilustraciones los pone Pablo (PixelLab). **No dibujes personajes del anime.** Si necesitas arte nuevo que no sea de personajes (UI, iconos, escenarios), puede ser original y procedural (como ya se hace). Los textos del juego sí pueden usar nombres, ataques y conceptos del anime.
9. **No le pidas ni integres ilustraciones nuevas hasta que él diga que las tiene todas** (las está terminando esta semana con Claude; ver §9).
10. Pablo valora mucho que no le hagas perder tiempo: respuestas claras, primero lo importante.
11. Pablo quiere **trabajo continuo**: cuando te da vía libre, sigue avanzando por hitos sin pararte a preguntar cosas pequeñas; pregunta solo lo que cambia el diseño.
12. Música: Pablo pondrá él mismo la banda sonora del anime en local (ver §7.8). **No descargues ni subas al repo música, imágenes ni nada con copyright.**

### Cómo dejar el trabajo para la revisión de la semana que viene

Claude revisará tu trabajo cuando se le reinicie el límite (~28-12-2026). Para que la revisión sea fácil:

- **Commits pequeños**, uno por cambio lógico, con mensaje en español que diga qué cambia para el jugador (mira `git log` para el estilo: "Liga: en la primera vuelta empiezas contra los gremios más flojos").
- Lleva un registro en **`docs/REGISTRO.md`** (créalo): por cada sesión, fecha, qué has hecho (con hash de commit), qué decisiones ha tomado Pablo, notas de equilibrio y qué queda a medias.
- Si Pablo toma una decisión de diseño nueva, **añádela a la §4 de este documento** (o al registro) con fecha.
- Comprueba siempre que `npm run build` pasa antes de subir.

---

## 2. Historia del diseño (para no repetir lo descartado)

- **v1 RECHAZADA**: mapa de nodos + combate por turnos estilo Pokelike. Pablo: "es literalmente el Pokelike". Quiere algo más original.
- **v2 "Mil años de magia"**: combate 3v3 en tiempo real con movimiento dibujado, modo Viaje por eras (el tiempo es recurso), modo Examen con draft. Se aprovechó en parte.
- **v3 "Gremio de magos" (ACTUAL)**: Pablo pidió copiar a fondo la estructura de **PokeSoccer** (pokesoccer.com, sus guías en pokesoccer.com/guias/) adaptada a Frieren, **sin estética de fútbol** (arena, no campo), manteniendo Viaje y Examen.
- Otra referencia de Pablo: pokelike.xyz.
- Un prototipo de "duelos dibujados" se descartó.
- El combate de liga empezó en tiempo real y **se pasó a turnos por menús** (JRPG clásico) el 19-12; el Examen se quedó en tiempo real.
- Hubo 12 personajes **originales** inventados; **se quitaron todos** (20-12): el plantel es solo de la obra + variantes + collabs.

---

## 3. Concepto actual del juego

### 3.1 Modos (pantalla de título, `TitleScene`)

| Modo | Escena | Combate | Resumen |
|---|---|---|---|
| **Historia** | `HistoriaScene` | Turnos (`TurnBattleScene`) | Fundas un gremio, recibes aventureros, mejoras la aldea, juegas la Liga de la Asociación (16 gremios, 30 jornadas, ida y vuelta). Pestañas: Sede, Aldea, Alineación, Liga, Carruaje, Banners, Colección, Despensa. |
| **Viaje al norte** | `ViajeScene` + `core/viaje.js` | Turnos | Roguelike: 4 eras del sur a Aureole, 3 paradas + jefe por era (jefes Aura, Qual, Macht…). Cada parada (combate, atajo, pueblo, ruinas, entrenar, festival) cuesta años. Humanos rinden menos desde los 50 y se retiran a los 68 dejando un "recuerdo" (+stats al grupo). Elfos y demonios no envejecen; enanos casi. 3 intentos. |
| **Examen de magos** | `ExamenScene` + `BattleScene` | **Tiempo real** | Roguelike: eliges inicial, draft de 4 compañeros, 5 pruebas seguidas (la final contra la escolta de Serie). Entre pruebas: fichar, entrenar o copiar un hechizo del rival. 1 vida extra. |
| **Batalla rápida** | `MenuScene` → `TurnBattleScene` | Turnos | Tu gremio contra el Halcón Gris. Prototipo/pruebas. |

Inicial a elegir en todos los modos (vitrina común, `tarjeta.js vitrina()`): **Frieren, Fern o Stark**, en versión **débil** ("Inicio", rareza plata), no chetados. Equilibrio medido (simulaciones contra Halcón Gris): Stark ~46-67 %, Frieren ~61 %, Fern ~52 % según versión; Stark se bajó a 125 vida / 29 poder / 27 defensa.

### 3.2 Combate por turnos (`battle/TurnBattle.js`, `scenes/TurnBattleScene.js`)

- 5v5 por menús. Cada ronda eliges la acción de tus cinco: **atacar, hechizo (habilidad), técnica firma, ocultar maná, defender**. Luego todos actúan por orden de velocidad.
- **Sello**: cada equipo tiene un sello (300 de vida) que **solo se puede atacar cuando cae su vanguardia**. Gana quien rompa el sello rival o deje KO a todo el grupo. A las **30 rondas** (`MAX_RONDAS`) gana el más entero. Partidas típicas de 10-14 rondas.
- Las recargas de habilidades (definidas en segundos para el tiempo real) se convierten: `floor(cd/3) + 1` rondas. Hechizos de cd corto reciben un pequeño bonus.
- La mecánica del sello es **provisional**: si a Pablo no le convence, se pasa a solo KO total.
- Controles: flechas + Intro o ratón; Esc volver; "Turno automático" (IA elige por los que falten); "Velocidad" (guardada en `gremio_vel_turnos`).
- Cada batalla de liga se puede **jugar, ver simulada o resolver al instante**.
- Resultado (`ResultScene`): escudos de los gremios, grupos en el suelo, los ganadores saltan, chispas.

### 3.3 Combate en tiempo real (`battle/Battle.js`, `battle/ai.js`, `scenes/BattleScene.js`)

- Modelo separado del dibujo (se puede simular sin gráficos).
- 3 minutos. Sello de 350 de vida que solo recibe un 15 % del daño con todos los defensores en pie, un 45 % con uno KO y desde un 170 % con dos o más (`SELLO_ABIERTO`). La orden de atacarlo se rompe al recibir un golpe y tarda 12 s en volver a estar disponible. Las firmas le hacen un 40 %. Reaparición a los 9 s. Al acabar el tiempo decide el sello si hay 15 puntos de diferencia; si no, los KOs.
- Controles: clic en aliado para seleccionar, arrastrar para dibujarle un camino; clic en enemigo (o clic derecho) para presionarlo; clic en sello rival para atacarlo; `1` `2` `3` habilidades, `R` firma, `H` ocultar maná, `Espacio` pausa táctica, `Tab` cambiar aliado, `Esc` cancelar. En los duelos, técnica con `1`–`6`.
- IA por rol: vanguardia, media, retaguardia.

### 3.4 Reglas comunes (`battle/rules.js` + JSON)

- **Escuelas** (tipos), `schools.json`: ofensiva, defensiva, elemental, maldición, sacerdotal, ilusión, física. Fuerte ×1.45; si el defensor es fuerte contra el atacante, ×0.75.
- **Roles y formaciones** (`formations.json`: 2-2-1, 1-3-1, 3-1-1, 1-2-2): fuera de rol, −10 % stats. Ojo: el tablero de Alineación reparte los huecos **igual que `TurnBattle.crearEquipo`** (primer titular de cada rol); si cambias uno, cambia el otro.
- **Vínculos** (`bonds.json`): si dos personajes vinculados están en el campo, +6 % a todo, apilable.
- **Stats** de cada carta: vida, mana, poder, defensa, velocidad (px/s), control (ocultar y regenerar maná). Rarezas: bronce, plata, oro, leyenda.
- **Habilidades** (`skills.json`): tipos beam, bolt, area, barrier, heal, buff, dash, strike, taunt; `dmg`/`heal` multiplican el Poder; `cd` en segundos.

### 3.5 Historia / gestión del gremio

- **Aldea** (`core/aldea.js`, `village.json`, dibujo en `core/dibujoAldea.js`): 6 fases (Ruinas, Aldea, Pueblo, Villa, Ciudad, Capital) y 6 edificios (plaza, posada, entreno, iglesia, murallas, biblioteca). La fase sube con habitantes + suma de niveles; cada edificio llega como máximo al número de la fase. Los edificios dan bonos al resto del juego. La arena de casa cambia según la fase.
- **Carruaje de viajeros** (= sobres de PokeSoccer): llega uno **cada 6 h reales o cada 3 jornadas**; al fundar llegan 3 de bienvenida (9 aventureros, con mínimo de vanguardias y retaguardias). Solo trae personajes de la obra.
- **Despensa**: comidas compradas que dan efectos (`league.json → comidas`).
- **Entrenamiento** en cada jornada.
- **Liga de la Asociación** (`league.json`): 15 rivales; `nivel` sube sus stats un 8 % por nivel. En la primera vuelta te enfrentas primero a los más flojos. Fin de temporada con podio de escudos.
- **Escudos de gremio** procedurales 16×18 (`core/escudos.js`).
- **Consejos de primera visita** (`core/consejos.js`): bocadillo con tu inicial explicando cada pantalla; se puede desactivar. En las pantallas HTML los pinta `consejoCapa` (`src/interfaz/guia.js`), junto a la **Guía**: si cambias una regla, repasa sus textos.
- Portada con "Continuar" si hay partida empezada.
- **Paso de los años** en la historia: idea del concepto v3, no implementada del todo.

### 3.5 bis. Los modos alimentan al gremio (`core/progreso.js`, `data/progreso.json`, `interfaz/progreso.js`)

Decisión de Pablo (22-12): los modos viven dentro de Historia, suben de nivel a los personajes y se ayudan entre sí. Viaje = experiencia, Examen = pergaminos de hechizo, Torre = reliquias, Semanal = cristales y experiencia. Cada modo llama a `premiar()`, que abre `gremio_historia`, suma y guarda. `modDe(e, id)` devuelve los mods con la reliquia puesta: úsalo siempre que enseñes o hagas combatir a alguien del gremio. El reparto exacto lo propuso Claude y Pablo aún no lo ha probado.

### 3.6 Gacha / banners (`core/gacha.js`, `core/cristales.js`, `banners.json`)

- **Cristales de maná**: moneda global (compartida entre modos, `gremio_cristales`). Se ganan: victoria de liga 60, fin de temporada 200 + 25·puesto, Examen 30/200, Viaje 15/80/300.
- Tirada 100, multi ×10 = 900. Probabilidades: destacado 5 %, oro 10 %, plata 25 %. **Garantía**: a las 50 tiradas sin variante, la siguiente es segura. Repetida → **despertar** (hasta ×5, gana stats).
- Fuente de los deseos en la aldea (`src/interfaz/banners.js`; el paisaje de cada banner está en `AIRE`). Un banner sale si `abierto !== false` y está dentro de `desde`/`hasta` (fechas opcionales).
- **Decidido por Pablo: se mantienen las dos vías**: carruaje (personajes de la obra) + gacha (variantes y collabs).

---

## 4. Decisiones tomadas y su estado

| Tema | Decisión | Estado |
|---|---|---|
| Concepto | v3 "Gremio de magos" + Viaje + Examen | Decidido |
| Estilo | Pixel art en todo lo posible (personajes, mapas, UI). Menús actuales = prototipo, pulir "estilo PokeSoccer" | Decidido; pulido pendiente |
| Tipografía | Nunito (descripciones) + Grimorio Pixel (rótulos, estadísticas y hechizos), texto a resolución ×2; sin `pixelArt` global, sprites con filtro NEAREST. Pablo se quejaba de la letra ilegible de PokeSoccer | Decidido |
| Escenario | Arena, **nunca campo de fútbol** | Decidido |
| Combate liga/historia | 5v5 por turnos con menús | Decidido |
| Combate examen | 5v5 tiempo real | Decidido |
| Sello = "gol" | Se mantiene de prueba; alternativa: solo KO | **Provisional** |
| Iniciales | Frieren / Fern / Stark, débiles | Decidido |
| Plantel | 50-60 de la obra, sin originales; 24 variantes (12 lanzamiento + 12 después); ~20 collabs tras el lanzamiento | Decidido (hay 50 / 15 / 23) |
| Sobres + gacha | Se mantienen ambos | Decidido |
| Progresión | Solo dentro de cada partida/run; los cristales y la colección son globales | Decidido |
| Duración de una run | Sin decidir | Abierto |
| Plataforma | **PC primero, móvil al final** (ya es PWA instalable) | Decidido |
| Arte principal | Ilustración 256×256 por personaje (carta del carruaje, banner, ficha, colección); chibi 64×64 en combate | Decidido; ilustraciones en curso |
| Ultis animadas | Animación tipo gacha ~5 s por personaje en el 5v5 | **Al final**; herramienta sin decidir |
| Música | OST del anime puesta por Pablo/jugador en local; efectos generados | Decidido |
| Copyright | Pack Frieren para amigos; al publicar decidir entre pack "inspirado" o fan game declarado | Abierto |
| Crossovers | Collabs como banners de tiempo limitado; la idea original era organizar el contenido en "packs" (`data/packs/frieren/`) | Packs **no implementados** (todo está en `src/data/`) |

### 4.1 Calendario de banners (Pablo, 20-12; puede adelantarse)

| Cuándo | Banner | Personajes | En el juego |
|---|---|---|---|
| Lanzamiento (antes de fin de 2026) | **Navidad** | Frieren, Fern, Stark, Himmel, Aura | `abierto` (sprites hechos) |
| Principios de enero | **Año Nuevo** | Übel, Flamme, Frieren, Laufen, Sein | cerrado (sprites hechos) |
| Mediados de enero | Collab **Laid-Off + Student Council** | Rein, Lily, Margaret, Mirabelle / Hisako, Arisu, Satomi, Komaro, Tan, Ume | cerrado |
| Finales de enero | Collab **Overgeared + DanMachi** | Grid, Jishuka, Yura / Bell, Ais, Hestia, Ryu | cerrado |
| 14 de febrero | **San Valentín** | Fern, Stark, Lawine, Kanne, Linie | cerrado (**sin sprites**: aplazado por Pablo) |
| Mediados de febrero | Collab **Magical Explorer + Firefly Wedding** (+ otra por decidir) | Kousuke, Ludivine, Yukine, Nanami / Satoko, Shinpei | cerrado |
| Finales de febrero | Nuevas variantes | por decidir | — |

Para abrir un banner: `"abierto": true` (o quitar la clave) en `src/data/banners.json`. Se puede añadir `desde`/`hasta` (fecha `AAAA-MM-DD`) para que se abra y cierre solo.

Datos de collabs que Pablo corrigió: en *Student Council* **Tan y Ume son chicos** y la presidenta es **Hisako**. Las técnicas de las collabs deben salir de su obra (investiga al personaje antes de inventar). Roles y stats de collabs son **provisionales**.

---

## 5. Stack, estructura y cómo ejecutar

### 5.1 Ejecutar

```bash
npm install
npm run dev       # servidor local de Vite
npm run build     # genera dist/ (debe pasar siempre antes de subir)
npm run preview   # sirve dist/
```

Node 22 (el workflow usa 22). Dependencias: `phaser ^4.3.0`, `vite ^8`. No añadas dependencias sin consultarlo.

Depuración: `window.__gremio` (el `Phaser.Game`) y `window.__DATA` (todo el contenido) están expuestos en la consola.

### 5.2 Despliegue

- Cada push a `main` ejecuta `.github/workflows/pages.yml` (build + deploy a GitHub Pages).
- Para que funcione, en GitHub: **Settings → Pages → Source = GitHub Actions** (lo tiene que activar Pablo; no se ha podido comprobar desde aquí si ya está).
- URL esperada: `https://pqblo26.github.io/gremio-de-magos/`.
- `vite.config.js` usa `base: './'` para que funcione en subcarpeta.
- Es **PWA**: `public/manifest.webmanifest`, `public/sw.js` (solo se registra en producción y https). **Si cambias assets y no se ven, puede ser la caché del service worker**: sube la versión de la caché en `sw.js` cuando cambies cosas importantes.
- Rama principal: `main`. Repo: github.com/Pqblo26/gremio-de-magos (público).

### 5.3 Estructura

```
index.html
src/main.js                 Config de Phaser (lienzo a ventana completa) y lista de escenas
src/scenes/
  BootScene.js              Carga
  TitleScene.js             Portada (el dibujo está en interfaz/portada.js; los modos, en la aldea)
  HistoriaScene.js          Modo Historia (gremio, aldea, liga, carruaje, banners, colección, despensa) ~950 líneas
  ViajeScene.js             Modo Viaje (mapa del mundo pixel)
  ExamenScene.js            Modo Examen (draft, pruebas, recompensas)
  MenuScene.js              Batalla rápida (inicial, alineación, formación)
  TurnBattleScene.js        Dibujo e input del combate por turnos
  BattleScene.js            Dibujo e input del combate en tiempo real
  ResultScene.js            Pantalla de resultado
src/battle/
  TurnBattle.js             Modelo del combate por turnos (sin gráficos)
  Battle.js                 Modelo del combate en tiempo real (sin gráficos)
  ai.js                     IA del tiempo real
  rules.js                  Escuelas, daño, duelos
src/core/
  data.js                   Punto único de acceso a src/data/*.json (DATA)
  aldea.js / dibujoAldea.js Lógica y dibujo de la aldea
  viaje.js                  Lógica del Viaje
  gacha.js / cristales.js   Banners y moneda
  ficha.js                  Ficha de personaje (overlay)
  tarjeta.js                Tarjeta de personaje y vitrina de iniciales
  sprites.js                Qué textura usa cada personaje (PNG o placeholder)
  placeholders.js           Sprites provisionales generados desde 'aspecto'
  fondos.js                 Escenarios pintados de public/assets/fondos (640×360 ×2) y partículas de ambiente
  mapaViaje.js              Curva del camino, paradas y medallas del mapa del Viaje
  hudCombate.js             Listón de cuero de los combates y qué campo toca en cada batalla (campoDe)
  pixelFx.js / circuloMagico.js  Formas de los hechizos en pixel art
  iconos.js                 Iconos 36×36 de public/assets/iconos.png (respaldo procedural 16×16)
  escudos.js                Escudos de gremio procedurales
  ui.js                     Texto con tinta automática, botones, marcos, cintas y paneles (ui.marco/panel)
  consejos.js               Consejos de primera visita
  sonido.js / opcionesSonido.js  Efectos Web Audio, música de archivos y música generada
src/data/                   TODO el contenido (ver §6)
public/assets/sprites/      Sprites chibi 64×64 (<id>.png) + LEEME.md
public/assets/ilustraciones/ Ilustraciones recortadas al contenido (<id>.png)
public/musica/              LEEME.md con la lista de pistas; los archivos los pone Pablo
.github/workflows/pages.yml Despliegue
```

### 5.4 Guardado (`localStorage`)

| Clave | Qué guarda |
|---|---|
| `gremio_historia` | Partida de Historia (gremio, plantilla, aldea, liga, carruajes, gacha…) |
| `gremio_viaje`, `gremio_viaje_record` | Partida y récord del Viaje |
| `gremio_examen`, `gremio_examen_record` | Partida y récord del Examen |
| `gremio_cristales` | Cristales de maná (global) |
| `gremio_consejos` | Consejos ya vistos / desactivados |
| `gremio_audio` | Volúmenes |
| `gremio_menu`, `gremio_vel_turnos` | Preferencias de menú y velocidad de turnos |

**Si cambias el formato de una partida guardada, migra las partidas viejas** (los amigos de Pablo ya juegan); no las rompas.

---

## 6. Contenido de datos (`src/data/`)

Cada JSON empieza con un campo `_nota` que explica el formato. Léelos.

- **`characters.json`** (91 cartas): clave = id de carta. Campos: `base` (personaje, para vínculos/sprite), `nombre`, `variante`, `rareza`, `origen` (`obra` | `variante` | `collab`), `collab` (obra de origen), `especie` (humano, elfo, enano, demonio… importa en el Viaje), `rol`, `escuela`, `stats`, `alcance`, `basico`, `habilidades` (3), `firma`, `aspecto` (paleta del placeholder).
  - **53 de la obra** (50 personajes distintos + las 3 versiones "Inicio" de Frieren/Fern/Stark): aura, demonio_espada, denken, draht, edel, ehre, einsam, eisen, falsch, fern, flamme, frieren, genau, granat, grausam, heiter, hermon, heroe_sur, himmel, kanne, kanone, kraft, land, lange, laufen, lawine, lernen, linie, lugner, macht, methode, milliarde, neu, qual, revolte, richter, rivale, scharf, schlacht, sein, sense, serie, solitar, stark, stoltz, tot, ubel, wirbel, yun, zorida.
  - **15 variantes**: ids `<base>_navidad`, `<base>_ano_nuevo`, `<base>_san_valentin`. Stats = mejor carta de su base ×1.05-1.25, rareza leyenda. Variantes viejas de prueba (invierno/verano/brujas) retiradas.
  - **23 collabs**: DanMachi (bell, ais, hestia, ryu), Overgeared (grid, jishuka, yura), Firefly Wedding (satoko, shinpei), Laid-Off Cheat-Granting Mage (rein, lily, margaret, mirabelle), Even the Student Council Has Its Holes! (hisako, arisu, satomi, komaro, tan, ume), Magical Explorer (kousuke, ludivine, yukine, nanami).
- **`skills.json`**: habilidades (ver §3.4).
- **`schools.json`**, **`bonds.json`**, **`formations.json`**: ver §3.4.
- **`league.json`**: 15 gremios rivales (`nivel`, `rarezas`) y `comidas` de la despensa.
- **`teams.json`**: plantilla de la batalla rápida y gremios fijos (solo obra).
- **`village.json`**: fases y edificios.
- **`exam.json`**: 5 pruebas y gremios rivales del examen.
- **`banners.json`**: coste, probabilidades, garantía, despertar y lista de banners (§4.1).
- **`sprites.json`**: id → `assets/sprites/<id>.png` (84 entradas). Busca primero el id de la carta y luego el `base`. Si no hay PNG, se genera un placeholder.
- **`ilustraciones.json`**: id → `assets/ilustraciones/<id>.png`. Hay 11: frieren, fern, stark, himmel, heiter, ubel, eisen, rein, lily, margaret, mirabelle. Si falta, se usa el sprite. **Las variantes y collabs NO heredan la ilustración de su base** (llevan otra ropa); una variante con ilustración propia usaría su id (p. ej. `frieren_navidad`).

### 6.1 Convenciones de datos

- Ids en minúsculas, sin tildes ni ü (`ubel`, `lugner`, `solitar`, `lange`, `heroe_sur`); el nombre bonito va en `nombre`.
- Variantes: `<base>_<tema>`. Collabs: id = nombre del personaje (único).
- Cualquier carta nueva necesita `_nota`-compatible: todos los campos de arriba, 3 habilidades existentes en `skills.json` y una `firma`.
- Equilibrio: las iniciales son plata y flojas; oro/leyenda deben notarse pero no romper la liga. Tras tocar stats, simula (el modelo `TurnBattle` funciona sin gráficos: puedes lanzar cientos de combates desde Node o la consola) y da la nota de equilibrio a Pablo.

## 7. Convenciones de código

- JavaScript ES modules, sin TypeScript, sin frameworks extra. Comentarios y nombres **en español** (como el código actual).
- **Lógica separada del dibujo**: modelos puros en `battle/` y `core/` (aldea, viaje, gacha, cristales), escenas que solo pintan y traducen input.
- Todo el contenido en `src/data/*.json`, accedido vía `core/data.js`.
- Pixel art: escenarios a 640×360 mostrados al doble y marcos sobre rejilla de 2×2, siempre con filtro NEAREST. Guía de estilo en `docs/ESTILO.md`. Texto con `ui.texto`, que elige entre Nunito y Grimorio Pixel.
- Diseño de 1280×720 centrado en un lienzo que ocupa toda la ventana (`core/pantalla.js`).
- UI reutilizable en `ui.js` (botones, marcos, paneles) y `tarjeta.js` (con `opts.compacta`). Vigila que los textos no se salgan de las tarjetas.
- Sprites mirando a la derecha; el rival se dibuja espejado.
- Música: archivos de `public/musica/` con el nombre de la pista (lista y temas propuestos en su `LEEME.md`) > música generada. `vite.config.js` detecta los archivos al compilar.

---

## 8. Lo que falta, priorizado

### P0: para el lanzamiento con el banner de Navidad (antes del 31-12-2026)
1. **Comprobar el despliegue** en GitHub Pages (que Pages esté activado y la web cargue), y que el service worker no sirva versiones viejas.
2. **Partida completa sin errores**: jugar una temporada entera de Historia, un Viaje y un Examen buscando bloqueos, textos que se salen y errores de consola. Arreglar lo que salga.
3. **Actualizar el README** (dice v0.4, 38 personajes y 3 banners de prueba).
4. **Equilibrio general** con el plantel de 50 + variantes de Navidad: que las variantes leyenda no rompan la liga; curva de dificultad de la liga y del Examen.
5. Revisar que el **banner de Navidad** funciona de principio a fin (tirada, garantía, despertar, ficha, colección) y que los cristales se ganan a buen ritmo.

### P1: semana siguiente (plan de Pablo: "animaciones, desarrollo y pixel art de mapas")
6. **Integrar las ilustraciones** cuando Pablo diga que están todas (ver §9.3 para el procedimiento).
7. **Animaciones de los sprites** chibi (idle/ataque) cuando Pablo las genere con PixelLab (Animate with Text): preparar el sistema de spritesheets/animaciones en `core/sprites.js` y en las escenas de combate, con caída a estático si no hay animación.
8. **Pixel art de mapas**: mapa del Viaje y aldea más bonitos; si Pablo genera tilesets con PixelLab, integrarlos.
9. **Pulido de menús "estilo PokeSoccer"** (los actuales son prototipo).
10. **Paso de los años** en Historia (envejecimiento entre temporadas, retiros), coherente con el Viaje.
11. Decidir con Pablo la **duración de una run** y ajustar Viaje/Examen.

### P2: calendario (enero-febrero 2027)
12. Abrir **Año Nuevo** a principios de enero (sprites ya hechos).
13. Collab Laid-Off + Student Council (mediados de enero), Overgeared + DanMachi (finales), Magical Explorer + Firefly Wedding (mediados de febrero): revisar roles, stats y técnicas de cada collab según su obra antes de abrir.
14. San Valentín (14-2): faltan sprites.
15. Nuevas variantes (finales de febrero).

### P3: al final
16. **Ultis animadas** tipo gacha (~5 s) en el combate 5v5: herramienta por decidir.
17. **Versión móvil** (controles táctiles del tiempo real, tamaños de texto, menús).
18. Decidir el tema del **copyright** antes de publicar.
19. Rehacer los sprites con quejas (lista en §9.4) si Pablo lo pide.
20. Opcional del concepto: mazmorra sin fin, desafío semanal, duelo local; sistema de "packs" de contenido para crossovers.

---

## 9. Arte

### 9.1 Herramienta y formato
- **PixelLab** (ganó a ChatGPT, Gemini y Retro Diffusion). Pablo paga el Tier 1; tiene un presupuesto limitado de generaciones y no quiere pagar más.
- **Sprites chibi 64×64**, una dirección (mirando a la derecha). En `public/assets/sprites/<id>.png`. Ahora son **provisionales**: de cada hoja de 16 variantes se eligió una (lista en `sprites.json → _nota`); **la definitiva la elige Pablo al final**, basta con copiarla encima.
- **Ilustraciones 256×256** (cuerpo entero, fondo transparente). Se **recortan al contenido** antes de meterlas en `public/assets/ilustraciones/<id>.png`.

### 9.2 Dónde está el arte original
El arte fuente está en la carpeta compartida del proyecto de Claude (`/mnt/project-files/arte/`), **que tú no ves**: si necesitas algo, pídeselo a Pablo. Estructura, para que sepas qué pedir:
- `arte/<nombre>_pixellab/`: hoja 256×256 de cada personaje (`<nombre>_hoja.png`), cortada en 16 (`<nombre>_01..16.png`) y una vista numerada. 73 carpetas (50 obra + 23 collab).
- `arte/variantes/<id>/<id>_NN.png`: variantes de Navidad y Año Nuevo.
- `arte/ilustraciones/<nombre>_ilustracion.png`: ilustraciones definitivas (lo demás en esa carpeta son pruebas descartadas).
- `arte/prompts/tanda_NN_*.md`: prompts usados; `arte/referencias/`: referencias oficiales; `arte/pendientes_rehacer.md`: quejas.

### 9.3 Procedimiento para integrar arte que te pase Pablo
- **Sprite**: copiar el PNG 64×64 a `public/assets/sprites/<id>.png` y añadir `"<id>": "assets/sprites/<id>.png"` en `sprites.json` si no estaba.
- **Ilustración**: recortar al bounding box de los píxeles no transparentes (sin reescalar ni suavizar), guardar en `public/assets/ilustraciones/<id>.png` y añadir la entrada en `ilustraciones.json`. Se ven en ficha, colección, banners, premios del gacha y carruaje.
- **No integres ilustraciones** hasta que Pablo diga que están todas (§1 regla 9). Esta semana las está haciendo con Claude: Student Council y resto de collabs primero, luego el resto.

### 9.4 Quejas apuntadas (rehacer al final, no ahora)
- Sprites: Eisen (enano vikingo genérico), Sein (llama en vez de libro), Himmel/Heiter/Sein (poses repetidas), Lawine (cara), Genau (quiere también versión sin alas), Laufen (falta la media cúpula del bastón), Draht (hilos plateados, deben ser morados), Qual (ataque poco logrado).
- Ilustraciones: Rein (no tiene la pose de la referencia, algo tiesa), Himmel y Stark (sonrisa rara).

---

## 10. Problemas conocidos y avisos

- README desactualizado (ver P0.3).
- No se ha podido verificar desde aquí si GitHub Pages está activado.
- Aviso de Vite al compilar: `core/data.js` se importa dinámicamente en `main.js` y estáticamente en el resto (inofensivo; solo para la consola de depuración).
- `HistoriaScene.js` (~950 líneas) y `TurnBattleScene.js` (~870) son grandes; si los partes, propónlo antes (regla 2).
- El sello en turnos es 300 y en tiempo real 350: son valores distintos a propósito.
- Las collabs tienen roles, stats y técnicas provisionales.
- San Valentín no tiene sprites; mientras no los haya, las variantes usan el sprite de su base.
- No hay tests automáticos. Valida con `npm run build`, partidas reales y simulaciones del modelo `TurnBattle`.
- El service worker puede dejar versiones viejas en caché a los amigos de Pablo.
- La idea de "packs" de contenido (`data/packs/frieren/`) del diseño no está implementada.

---

## 11. Primer mensaje recomendado a Pablo

Empieza diciéndole en qué punto está el proyecto (este documento, §0 y §8) y proponiéndole el primer hito: P0.1 + P0.2 (comprobar el despliegue y una partida completa arreglando lo que falle). Pregúntale solo lo que necesites para eso.
