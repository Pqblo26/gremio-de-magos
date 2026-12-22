# Turnos y hoja de ruta

**V01 en revisión · Cierre jugable de Viaje al norte.**

| Orden | Responsable | Rama | Tarea | Estado |
| --- | --- | --- | --- | --- |
| 1 | Amigo 1 | equipo/viaje | V01 | En revisión |
| 2 | Amigo 2 | equipo/examen | E01 | Espera integración de V01 |
| 3 | Pablo y Codex | codex/desarrollo | I01 | Espera integración de E01 |

**Ampliación de Examen en curso en equipo/examen.** El orden de integración se mantiene. [Pruebas y relevo de E01](REGISTRO.md#e01).

## V01 · Encuentros en el pueblo

Propuesta inicial. Añadir un encuentro opcional de dos decisiones al visitar el pueblo de Viaje. Mostrar costes y efectos. Permitir seguir sin participar. Evitar repetir el premio al recargar, respetar el envejecimiento y no saltar jefes. Conservar el reclutamiento y el correo. Limitarse a ViajeScene.js, viaje.js, módulos y JSON propios de Viaje y test/viaje.test.js, además de los dos documentos del relevo.

## E01 · Comparación de recompensas

Implementada la comparación de relevos y de técnicas. Tras revisar V01 y E01, Pablo decide cuándo iniciar I01. Comprobar primero una partida antigua en plena recompensa.

Propuesta inicial. Antes de confirmar un fichaje o una copia en el Examen, mostrar qué cambiará en el equipo o qué técnica se sustituirá. Volver sin consumir la elección ni repetir el sorteo. Mantener pergaminos, niveles y cristales. Limitarse a ExamenScene.js, módulos propios de Examen y test/examen.test.js, además de los documentos del relevo.

## I01 · Integración

Pablo revisa cada PR antes de dar paso a la siguiente. Tras ambas, comprobar compatibilidad de partidas, pruebas y límites entre modos. Actualizar el informe para Claude y proponer la siguiente tanda.

## Cambio de turno

En tu rama, indica en curso al empezar y en revisión al entregar. Añade el siguiente turno propuesto y un enlace al registro. Pablo confirma la integración y habilita al siguiente responsable. Si se interrumpe una tarea, dejar su rama y commit pendientes en el registro. No duplicar el trabajo.
