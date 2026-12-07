import { START } from './config.js';
import { createMusic } from './audio/music.js';
import { DEV } from './state.js';
import { setupMapUI } from './mapUI.js';
import { POEM } from './data/poem.js';

const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');

export function setupUI(game) {
  const teaser = $('teaser');
  const music = createMusic();
  const map = setupMapUI(game, music);
  const canPlay = () => DEV || Date.now() >= START.getTime();
  const sound = $('sound');

  const showSound = () => {
    sound.setAttribute('aria-pressed', String(!music.muted));
    sound.setAttribute('aria-label', music.muted ? 'Ligar a música' : 'Desligar a música');
  };
  showSound();
  sound.addEventListener('click', () => {
    music.toggle();
    showSound();
  });

  $('start').addEventListener('click', () => {
    music.start();
    if (canPlay()) {
      $('ui').hidden = true;
      game.scene.stop('home');
      map.open();
      return;
    }
    teaser.hidden = false;
    requestAnimationFrame(() => teaser.classList.add('open'));
  });

  $('back').addEventListener('click', () => {
    teaser.classList.remove('open');
    setTimeout(() => (teaser.hidden = true), 250);
  });

  // ── a dica: poesia escrita letra por letra, como caixa de diálogo de jogo ──
  const poem = $('poem');
  const poemText = $('poem-text');
  let typing = null;
  const showAll = () => {
    clearInterval(typing);
    typing = null;
    poemText.textContent = POEM;
    $('poem-skip').hidden = true;
  };
  $('open-poem').addEventListener('click', () => {
    poem.hidden = false;
    $('poem-close').focus();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return showAll();
    $('poem-skip').hidden = false;
    let i = 0;
    clearInterval(typing);
    typing = setInterval(() => {
      i += 1;
      poemText.textContent = POEM.slice(0, i);
      const caret = document.createElement('span');
      caret.className = 'caret';
      poemText.append(caret);
      if (i >= POEM.length) showAll();
    }, 32);
  });
  poemText.addEventListener('click', () => typing && showAll());
  $('poem-close').addEventListener('click', () => {
    showAll();
    poem.hidden = true;
  });
  poem.addEventListener('click', (e) => {
    if (e.target === poem) {
      showAll();
      poem.hidden = true;
    }
  });

  const tick = () => {
    const ms = START.getTime() - Date.now();
    if (ms <= 0) {
      $('countdown-wrap').hidden = true;
      $('started').hidden = false;
      return;
    }
    const s = Math.floor(ms / 1000);
    $('cd-d').textContent = Math.floor(s / 86400);
    $('cd-h').textContent = pad(Math.floor((s % 86400) / 3600));
    $('cd-m').textContent = pad(Math.floor((s % 3600) / 60));
    $('cd-s').textContent = pad(s % 60);
  };
  tick();
  setInterval(tick, 1000);

  // No iPhone, fora do modo app, ensina a colocar na tela de início.
  const isIOS =
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS && !navigator.standalone) $('install').hidden = false;
}
