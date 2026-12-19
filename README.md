# Gremio de magos

Juego de navegador en pixel art inspirado en el mundo de Frieren: gestionas un gremio de magos que crece de aldea a capital, fichas personajes y compites en batallas 5 contra 5 en tiempo real.

Estado: **versión 0.3**. Batalla 5v5 en PC, 45 personajes y tres modos:

- **Historia**: fundas tu gremio, recibes aventureros del carruaje de viajeros (cada 6 h o cada 3 jornadas), entrenas en cada jornada, compras comidas en la despensa y juegas la Liga de la Asociación (16 gremios, 30 jornadas). Cada batalla se puede jugar, ver simulada o resolver al instante.

- **Examen de magos**: eliges inicial, haces un draft de 4 compañeros y superas cinco pruebas seguidas (la última, contra la escolta de Serie). Entre pruebas eliges recompensa: fichar, entrenar o copiar un hechizo del rival. Tienes una vida extra.
- **Batalla rápida**: tu gremio contra el Halcón Gris.

## Cómo se juega

En la batalla gana quien rompa el sello rival o, al acabar los 3 minutos, quien tenga el sello más entero (desempate: KOs). Cada aliado fuera de combate deja tu sello más expuesto.

Controles:

- Clic en un aliado para seleccionarlo; arrastra para dibujarle un camino.
- Clic en un enemigo (o clic derecho) para presionarlo; clic en el sello rival para atacarlo.
- `1` `2` `3` habilidades (luego clic para apuntar), `R` firma, `H` ocultar maná.
- `Espacio` pausa táctica, `Tab` cambia de aliado, `Esc` cancela.
- En los duelos, elige técnica con `1`–`6`.

## Desarrollo

```bash
npm install
npm run dev      # servidor local
npm run build    # genera dist/
```

Stack: Phaser 4 + Vite, JavaScript con módulos ES. Los datos (personajes, habilidades, escuelas, formaciones) están en `src/data/*.json`. Para añadir sprites propios, mira `public/assets/sprites/LEEME.md`.

Cada push a `main` se publica en GitHub Pages con `.github/workflows/pages.yml`.
