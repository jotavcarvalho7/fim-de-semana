// Trilha original em chiptune, tocada ao vivo pela Web Audio API (sem arquivo de áudio).
// Clima de caixinha de música: lento, em Dó maior, progressão C – Am – F – G.

const BPM = 84;
const EIGHTH = 60 / BPM / 2; // duração de uma colcheia, em segundos
const VOLUME = 0.55;
const STORAGE_KEY = 'fds-muted';

const SEMITONE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function freq(name) {
  const [, letter, sharp, octave] = name.match(/^([A-G])(#?)(\d)$/);
  const midi = 12 * (Number(octave) + 1) + SEMITONE[letter] + (sharp ? 1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

// Melodia: [nota, duração em colcheias]. null é pausa. 8 compassos.
const MELODY = [
  ['E5', 2], ['G5', 2], ['C6', 3], ['B5', 1],
  ['A5', 4], ['G5', 2], ['E5', 2],
  ['F5', 2], ['A5', 2], ['C6', 2], ['A5', 2],
  ['G5', 6], [null, 2],
  ['E5', 2], ['G5', 2], ['C6', 3], ['D6', 1],
  ['E6', 4], ['D6', 2], ['C6', 2],
  ['A5', 2], ['C6', 2], ['B5', 2], ['D6', 2],
  ['C6', 6], [null, 2],
];

// Acompanhamento por meio compasso: [baixo, arpejo de 4 colcheias].
const ARP = {
  C: ['C5', 'E5', 'G5', 'E5'],
  Am: ['A4', 'C5', 'E5', 'C5'],
  F: ['F4', 'A4', 'C5', 'A4'],
  G: ['G4', 'B4', 'D5', 'B4'],
  Cend: ['C5', 'E5', 'G5', 'C6'],
};
const HALVES = [
  ['C3', ARP.C], ['G2', ARP.C],
  ['A2', ARP.Am], ['E2', ARP.Am],
  ['F2', ARP.F], ['C3', ARP.F],
  ['G2', ARP.G], ['D3', ARP.G],
  ['C3', ARP.C], ['G2', ARP.C],
  ['A2', ARP.Am], ['E2', ARP.Am],
  ['F2', ARP.F], ['G2', ARP.G],
  ['C3', ARP.C], ['C3', ARP.Cend],
];

const LOOP = 64 * EIGHTH;

function readMuted() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}
function saveMuted(muted) {
  try {
    localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // sem armazenamento (aba anônima etc.): só não lembra a escolha
  }
}

export function createMusic() {
  let ctx = null;
  let master = null;
  let bus = null;
  let echo = null;
  let nextLoop = 0;
  let timer = null;
  let muted = readMuted();

  function voice(type, f, t, hold, peak, release, withEcho = false) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = f;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + hold + release);
    osc.connect(gain).connect(bus);
    if (withEcho) gain.connect(echo);
    osc.start(t);
    osc.stop(t + hold + release + 0.05);
  }

  function scheduleLoop(t0) {
    let t = t0;
    for (const [note, len] of MELODY) {
      if (note) voice('triangle', freq(note), t, len * EIGHTH * 0.6, 0.22, 0.35, true);
      t += len * EIGHTH;
    }
    HALVES.forEach(([bass, arp], i) => {
      const th = t0 + i * 4 * EIGHTH;
      voice('triangle', freq(bass), th, 4 * EIGHTH * 0.8, 0.16, 0.1);
      arp.forEach((note, k) => voice('square', freq(note), th + k * EIGHTH, 0.02, 0.028, 0.18));
    });
  }

  // Agenda sempre um pouco à frente do relógio do áudio. Se o áudio estiver pausado, não acumula nada.
  function tick() {
    if (nextLoop < ctx.currentTime) nextLoop = ctx.currentTime + 0.05;
    while (nextLoop < ctx.currentTime + 1.5) {
      scheduleLoop(nextLoop);
      nextLoop += LOOP;
    }
  }

  function build() {
    // Safari 17+: toca mesmo com o iPhone no modo silencioso, como um player de música.
    if (navigator.audioSession) {
      try {
        navigator.audioSession.type = 'playback';
      } catch {
        // navegador sem suporte: segue normal
      }
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    ctx = new Ctx();

    master = ctx.createGain();
    master.gain.value = VOLUME;
    master.connect(ctx.destination);

    const soften = ctx.createBiquadFilter();
    soften.type = 'lowpass';
    soften.frequency.value = 3200;
    soften.connect(master);
    bus = soften;

    // eco leve só na melodia, pra ficar sonhador
    echo = ctx.createDelay(1);
    echo.delayTime.value = EIGHTH * 3;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.28;
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    echo.connect(feedback).connect(echo);
    echo.connect(wet).connect(bus);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ctx.suspend();
      else if (!muted) ctx.resume();
    });
  }

  function play() {
    if (!ctx) build();
    ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(VOLUME, ctx.currentTime, 0.05);
    if (!timer) {
      nextLoop = ctx.currentTime + 0.1;
      tick();
      timer = setInterval(tick, 250);
    }
  }

  function silence() {
    if (!ctx) return;
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    setTimeout(() => muted && ctx.suspend(), 300);
  }

  return {
    get muted() {
      return muted;
    },
    // Chamar dentro de um toque/clique: o Safari só libera áudio assim.
    start() {
      if (!muted) play();
    },
    // Fanfarra curta de "jogo completo", tocada por cima da trilha.
    fanfare() {
      if (muted || !ctx) return;
      ctx.resume();
      const notes = ['C5', 'E5', 'G5', 'C6', 'G5', 'C6', 'E6'];
      const t0 = ctx.currentTime + 0.05;
      const step = EIGHTH * 0.5;
      notes.forEach((n, i) => {
        const last = i === notes.length - 1;
        voice('square', freq(n), t0 + i * step, last ? 0.6 : 0.05, 0.05, last ? 0.6 : 0.12);
        voice('triangle', freq(n), t0 + i * step, last ? 0.6 : 0.05, 0.18, last ? 0.8 : 0.15, last);
      });
    },
    toggle() {
      muted = !muted;
      saveMuted(muted);
      if (muted) silence();
      else play();
      return muted;
    },
  };
}
