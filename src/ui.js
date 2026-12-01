import { START } from './config.js';

const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');

export function setupUI() {
  const teaser = $('teaser');

  $('start').addEventListener('click', () => {
    teaser.hidden = false;
    requestAnimationFrame(() => teaser.classList.add('open'));
  });

  $('back').addEventListener('click', () => {
    teaser.classList.remove('open');
    setTimeout(() => (teaser.hidden = true), 250);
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
