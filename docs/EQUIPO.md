# Desarrollo en paralelo

Propuesta de reparto para tres hilos independientes en el mismo repositorio. Antes de empezar, comprobar la rama real de destino, las tareas en curso, AGENTS.md, docs/HANDOFF.md y el último registro en docs/REGISTRO.md.

| Responsable | Rama de trabajo | Alcance del primer encargo |
| --- | --- | --- |
| Integración | codex/desarrollo | Historia, navegación, datos compartidos, motores, recursos comunes, integración y registro |
| Viaje | equipo/viaje | Encuentros del camino, src/scenes/ViajeScene.js, src/core/viaje.js y nuevos módulos del modo |
| Examen | equipo/examen | Recompensas, src/scenes/ExamenScene.js y nuevos módulos del modo |

## Para Pablo

1. Crear las tareas de Viaje y Examen desde la misma revisión de codex/desarrollo, en entornos independientes. Si intervienen personas distintas, cada una usa su propia cuenta con acceso al repositorio.
2. Encargar a cada hilo un objetivo concreto y una rama independiente. Si Codex crea una rama con otro prefijo, basta con que sea distinta y salga del punto acordado.
3. Revisar que cada propuesta tenga como base **codex/desarrollo**. No usar la rama de publicación como destino de los hilos auxiliares.
4. Encargar al hilo de integración la revisión de ambas propuestas. Incorporar una, comprobar el conjunto y actualizar la segunda con los últimos cambios antes de incorporarla.

## Para los hilos de desarrollo

- Trabajar únicamente en la rama asignada. No fusionar, desplegar, reescribir la historia ni tocar archivos de otro hilo.
- Escribir el contenido nuevo en un JSON independiente y las pruebas propias en test/viaje.test.js o test/examen.test.js. Si hace falta un punto de conexión en data.js, coordinarlo antes con quien integra para que las ramas compilen. Lo mismo se aplica a los cambios de motor y al retorno desde ResultScene.js.
- Adjuntar a la propuesta un resumen de lo que se puede jugar, cómo probarlo, compatibilidad del guardado y una nota de equilibrio. Acordar con el integrador la entrada del registro para evitar que varios hilos editen el mismo final de archivo.
- Verificar la compilación, las pruebas de Node, el recorrido de navegador y las simulaciones en la revisión actualizada. Las pruebas automáticas de Viaje y Examen inyectan victorias para cubrir la progresión. Revisar también el juego real.
- Si dos tareas necesitan el mismo cambio, acordar quién lo implementa y actualizar la otra rama antes de continuar. No elegir en bloque una de las dos versiones para resolver conflictos.

Un proyecto compartido puede servir para los documentos de diseño. En GitHub, los commits y las propuestas de cambio son la referencia para coordinar versiones.
