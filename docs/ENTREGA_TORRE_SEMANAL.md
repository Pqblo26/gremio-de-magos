# Torre y Desafío semanal · Entrega

Partimos de `main` en `e38b8cc`. [Referencia inicial](REGISTRO.md#torre-y-semanal--referencia-previa-desde-e38b8cc) en `a7c151c`, correcciones en `5239a72` y equilibrio en `864ceb9`.

## Resultados antes → después

La Torre es infinita. La meta propuesta es **vencer al tercer guardián, en el piso 15**. El piso medio incluye el de la derrota y se limita a 15. Cada porcentaje de jefe se calcula sobre todos los ascensos. En el Semanal se mide la victoria por intento.

| Perfil | Piso medio | Supera 5 | Supera 10 | Supera 15 | Gana el Semanal |
|---|---:|---:|---:|---:|---:|
| Descuidado | 8,51 → 6,10 | 77,8 → 53,6 % | 27,3 → 8,0 % | 11,8 → 0,7 % | 38,9 → 28,4 % |
| Normal | 11,19 → 7,88 | 83,8 → 69,1 % | 58,2 → 24,4 % | 43,1 → 8,0 % | 50,5 → 32,1 % |
| Experto | 12,79 → 9,71 | 91,8 → 79,3 % | 76,0 → 43,6 % | 68,9 → 23,3 % | 78,9 → 69,2 % |

`node pruebas/torre-semanal.js` tarda unos 7 s. Semilla 26012, 450 ascensos y 1248 combates semanales por perfil. Misma IA de combate para todos. Cambian las decisiones de ruta, botín y equipo. La semilla 47631 confirmó el objetivo con 23,0 % de expertos en Torre y 34,4 % normal y 68,2 % experto en el Semanal.

## Cambios y comprobaciones

- La Torre cobra un intento por abandono, respeta resultados pendientes, recupera rutas dañadas y comprueba los límites de reliquias al cargar, calcular y recoger.
- El Semanal cuenta al entrar, evita registrar dos veces el resultado y descarta equipos incompletos o repetidos. Los préstamos funcionan sin Historia. Se mantienen los reintentos ilimitados y los premios únicos.
- Los rivales de Torre empiezan a nivel 1. Tras la primera vuelta suben cada dos pisos. Bajan los bonos de Ascua, Raíz, Espejo y Rosal. Se refuerzan Guardia y Jardín. El experto supera el piso 15 con cada grupo entre el 20,7 % y el 26,7 %. Los ecos ganan 1 de poder y 8 de vida.
- Compilación, 99 pruebas, Chrome y reinicio sin conexión correctos. En 300 ascensos expertos, el 2,3 % superó el piso 60. Se reproduce con `node pruebas/torre-semanal.js 26012 100 6 4`.

## Dudas para Pablo

¿La primera vuelta resulta justa jugando a mano con Jardín? ¿Compensa perder un intento incluso por un cierre accidental? Conviene probar ambos casos antes de fusionar.
