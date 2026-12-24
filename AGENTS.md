# AGENTS.md: instrucciones para agentes de IA

Lee primero **[docs/HANDOFF.md](docs/HANDOFF.md)**: es el documento de traspaso completo (visión, decisiones, código, datos, arte, tareas pendientes y reglas de trabajo).

Lo imprescindible:

- Habla con Pablo en **español de España**. Términos técnicos en inglés si hace falta.
- **Hitos pequeños y jugables**; `npm run build` debe pasar antes de cada push a `main` (se publica solo en GitHub Pages).
- **Propón antes de cualquier cambio grande** de estructura y espera su sí.
- Si algo falla, **pide el error de la consola** antes de adivinar.
- Contenido en `src/data/*.json`, nunca dentro de la lógica. Al añadir o tocar contenido, da una **nota de equilibrio**.
- **No dibujes personajes del anime** ni subas nada con copyright (música, imágenes). El arte lo pone Pablo (PixelLab).
- En los menús, los personajes salen con su **ilustración**; los chibis solo en la aldea y en los combates (regla de Pablo).
- Commits pequeños con mensaje en español y registro de cada sesión en `docs/REGISTRO.md`: Claude revisará el trabajo.
