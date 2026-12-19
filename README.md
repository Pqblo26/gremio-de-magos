# Gremio de magos

Juego de navegador en pixel art inspirado en el mundo de Frieren: gestionas un gremio de magos que crece de aldea a capital, fichas personajes y compites en batallas 5 contra 5 en tiempo real.

Estado: **versión 0.2**. Batalla 5v5 en PC, 45 personajes (30 de la obra) y dos modos:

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
