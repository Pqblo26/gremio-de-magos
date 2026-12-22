# Traspaso maestro de Gremio de magos

La referencia es [codex/desarrollo](https://github.com/Pqblo26/gremio-de-magos/tree/codex/desarrollo). Pablo coordina la integración. Cada colaborador trabaja desde su propia cuenta de GitHub y Codex. Nunca se comparten credenciales. El turno cambia al entregar un hito revisable.

## Lectura al empezar

1. [Instrucciones](../AGENTS.md) y [traspaso original de Claude](HANDOFF.md).
2. [Informe acumulado](INFORME_CLAUDE.md) y últimas entradas del [registro](REGISTRO.md).
3. [Tablero y turno vigente](TURNOS.md) en la rama de integración. Revisar también las PR abiertas y la última entrega. La documentación de diciembre es histórica cuando la contradigan las decisiones posteriores de Pablo.

El desarrollo de mecánicas tiene prioridad. Mantener plantilla ilimitada en Historia, cinco titulares, ilustraciones 512 × 512 y sprites 64 × 64. Música y arte nuevos esperan a Pablo. No abrir banners ni cambiar motores, guardados globales, dependencias o despliegue. Proponer a Pablo cualquier cambio estructural antes de realizarlo.

## Procedimiento para cada relevo

- Pablo invita a los dos colaboradores como miembros Standard de Business y colaboradores del repositorio. Cada uno acepta ambas invitaciones y conecta su propio GitHub en Codex Cloud.
- El responsable abre una tarea en la nube sobre su rama. Comprobar que incluye el último commit de codex/desarrollo. Si está atrasada sin cambios propios, actualizar por avance rápido. Si hay divergencias, conservar todo y avisar a Pablo. No forzar ni borrar ramas. Si el entorno genera otra rama, indicar cuál se usó en la entrega.
- Marcar la tarea en curso en su copia del tablero. Trabajar solo en el alcance indicado. Contenido en src/data, pruebas en un archivo propio de test. Si se necesita un cambio compartido, documentar la dependencia y acordarla con Pablo.
- Hacer commits pequeños en español. Al cerrar, completar la plantilla de abajo en docs/REGISTRO.md y actualizar docs/TURNOS.md. Si el trabajo queda incompleto, marcarlo como pendiente y abrir una PR en borrador. Nunca entregar secretos, cuentas o partidas reales.
- Abrir una propuesta de cambios (PR) con base **codex/desarrollo**. Revisar la base antes de enviarla. Si Codex muestra Crear PR, usar ese botón. Si falta acceso, conservar los cambios e indicar el bloqueo.
- Pablo comprueba el diff y GitHub Actions, prueba el recorrido descrito e integra una sola propuesta cada vez. Comprobar el resultado en desarrollo antes de liberar el turno siguiente. El tablero de la rama integrada prevalece. Si se eliminó una rama ya fusionada, recrearla desde el último desarrollo. Nadie publica en main.

## Plantilla de cierre para el registro

- Tarea, responsable, rama y commit inicial
- Commits de implementación y cambios jugables
- Cómo reproducirlos desde el menú
- Guardado anterior y nota de equilibrio
- Pruebas ejecutadas, resultado y pruebas pendientes
- Bloqueos, decisiones y siguiente paso concreto

Poner en la descripción de la PR el enlace al último commit, el estado de las pruebas y qué debe revisar Pablo. La comprobación remota incluye compilación, Node, Chrome y simulaciones. Viaje y Examen usan victorias inyectadas en parte del recorrido. Probar también el cambio específico.

## Mensaje reutilizable para Codex

Trabaja en Pqblo26/gremio-de-magos. Lee AGENTS.md, docs/HANDOFF.md, docs/EQUIPO.md, docs/INFORME_CLAUDE.md, docs/REGISTRO.md y docs/TURNOS.md. Comprueba el turno en codex/desarrollo y que tu rama incluye esa revisión. Ejecuta solo la tarea asignada. Prueba el hito, registra el relevo y abre una PR hacia codex/desarrollo sin fusionarla. Si no puedes abrirla, dime la rama y el último commit. No toques main.
