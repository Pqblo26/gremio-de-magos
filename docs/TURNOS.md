# Turnos y hoja de ruta

**Reparto vigente desde el 22-12-2026.** Pablo ha parado los turnos de los dos amigos. V01 y E01 ya están juntos en `claude/correcciones`.

| Responsable | Rama | Tarea | Ámbito |
| --- | --- | --- | --- |
| Codex principal | codex/historia, desde claude/correcciones | [H02 · Historia ordenada y difícil](TAREA_HISTORIA.md) | Historia y portada |
| Claude | claude/correcciones | Fallos de Examen y Viaje, motor en tiempo real y dificultad | src/battle, Examen, Viaje, Torre, Semanal y resultado |

Todo va a codex/desarrollo mediante PR. Nadie toca main. Lo que sigue es el historial de los encargos anteriores.

## V01 · Encuentros en el pueblo

Encargo original. Añadir un encuentro opcional de dos decisiones al visitar el pueblo de Viaje. Mostrar costes y efectos. Permitir seguir sin participar. Evitar repetir el premio al recargar, respetar el envejecimiento y no saltar jefes. Conservar el reclutamiento y el correo. Limitarse a ViajeScene.js, viaje.js, módulos y JSON propios de Viaje y test/viaje.test.js, además de los dos documentos del relevo.

[Historias, reliquias, guardianes y desenlaces](REGISTRO.md#v01-historias) · [Campamento y cuatro partidas](REGISTRO.md#v01-campamento) · [Primeras expediciones y relevos](REGISTRO.md#v01-expediciones) · [Encuentros](REGISTRO.md#v01-pueblos) · [PR #1](https://github.com/Pqblo26/gremio-de-magos/pull/1). Siguiente turno propuesto: E01 cuando Pablo integre V01 y confirme el relevo.

## E01 · Comparación de recompensas

Entregadas las comparaciones de relevos y técnicas y la ampliación autorizada por Pablo con mesa táctica, ensayos, convocatorias, grimorio, apoyos, prácticas, retos, lecciones, oral, acta, honor y diplomas. Revisar un guardado antiguo en plena copia y probar el tribunal con Fern o Stark. Pablo habilita I01 tras integrar V01 y E01.

Propuesta inicial. Antes de confirmar un fichaje o una copia en el Examen, mostrar qué cambiará en el equipo o qué técnica se sustituirá. Volver sin consumir la elección ni repetir el sorteo. Mantener pergaminos, niveles y cristales. Limitarse a ExamenScene.js, módulos propios de Examen y test/examen.test.js, además de los documentos del relevo.

## I01 · Integración

Pablo revisa cada PR antes de dar paso a la siguiente. Tras ambas, comprobar compatibilidad de partidas, pruebas y límites entre modos. Actualizar el informe para Claude y proponer la siguiente tanda.

## Cambio de turno

En tu rama, indica en curso al empezar y en revisión al entregar. Añade el siguiente turno propuesto y un enlace al registro. Pablo confirma la integración y habilita al siguiente responsable. Si se interrumpe una tarea, dejar su rama y commit pendientes en el registro. No duplicar el trabajo.
