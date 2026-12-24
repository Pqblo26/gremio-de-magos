import { pestanaPruebas } from './core/pruebas.js'; // el primero: cambia dónde se guarda
import Phaser from 'phaser';
import { DATA } from './core/data.js';
import { conectarPantalla, medidas } from './core/pantalla.js';
import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { BattleScene } from './scenes/BattleScene.js';
import { ResultScene } from './scenes/ResultScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { ExamenScene } from './scenes/ExamenScene.js';
import { HistoriaScene } from './scenes/HistoriaScene.js';
import { TurnBattleScene } from './scenes/TurnBattleScene.js';
import { ViajeScene } from './scenes/ViajeScene.js';
import { SemanalScene } from './scenes/SemanalScene.js';
import { TorreScene } from './scenes/TorreScene.js';
import { AulaScene } from './scenes/AulaScene.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  // El diseño mide 1280×720, pero el lienzo ocupa toda la ventana (ver core/pantalla.js)
  width: medidas.w,
  height: medidas.h,
  // Transparente: detrás vive el escenario animado (interfaz/escenario.js)
  transparent: true,
  // Sin pixelArt global: así el texto se suaviza. Los sprites pixelados usan filtro NEAREST.
  pixelArt: false,
  antialias: true,
  roundPixels: false,
  scale: { mode: Phaser.Scale.NONE, zoom: medidas.zoom },
  scene: [BootScene, TitleScene, MenuScene, ExamenScene, HistoriaScene, ViajeScene, SemanalScene, TorreScene, AulaScene, BattleScene, TurnBattleScene, ResultScene],
});

conectarPantalla(game);
pestanaPruebas(game);

// Acceso para pruebas automáticas y depuración desde la consola.
window.__gremio = game;
window.__DATA = DATA;

// Instalable como aplicación (PC y móvil) y jugable sin conexión tras la primera visita.
if ('serviceWorker' in navigator && import.meta.env.PROD && window.isSecureContext && window.self === window.top) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {}));
}
