import Phaser from 'phaser';
import './style.css';
import { GAME_WIDTH, GAME_HEIGHT_MIN, GAME_HEIGHT_MAX } from './config.js';
import { HomeScene } from './scenes/HomeScene.js';
import { MapScene } from './scenes/MapScene.js';
import { setupUI } from './ui.js';

// A altura lógica segue a proporção da tela, pra ocupar o iPhone inteiro sem tarja.
const ratio = window.innerHeight / window.innerWidth;
const height = Math.round(Phaser.Math.Clamp(GAME_WIDTH * ratio, GAME_HEIGHT_MIN, GAME_HEIGHT_MAX));
document.documentElement.style.setProperty('--game-w', GAME_WIDTH);
document.documentElement.style.setProperty('--game-h', height);

const game = new Phaser.Game({
  // Canvas 2D: a arte é pequena, não precisa de WebGL, e evita erro de framebuffer em alguns navegadores.
  type: Phaser.CANVAS,
  parent: 'stage',
  width: GAME_WIDTH,
  height,
  pixelArt: true,
  roundPixels: true,
  backgroundColor: '#3d2f5b',
  banner: false,
  dom: { createContainer: true }, // nomes dos bairros no mapa, em HTML nítido
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [HomeScene, MapScene], // só a primeira começa sozinha
});

setupUI(game);
