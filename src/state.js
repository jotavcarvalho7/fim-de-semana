// Progresso do jogo (salvo no aparelho) e um barramento de eventos entre o mapa (Phaser) e a interface (HTML).
import { PHASES, DAYS } from './data/phases.js';

const KEY = 'fds-progress-v1';

// ?dev=1 na URL: ignora as datas (pra testar antes do fim de semana) e mostra o botão de reiniciar.
export const DEV = new URLSearchParams(location.search).has('dev');

const bus = new EventTarget();
export function on(type, fn) {
  const handler = (e) => fn(e.detail || {});
  bus.addEventListener(type, handler);
  return () => bus.removeEventListener(type, handler);
}
export const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    return raw && raw.done ? raw : { done: {} };
  } catch {
    return { done: {} };
  }
}
let state = load();
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // sem armazenamento: o progresso vale só enquanto a página estiver aberta
  }
}

export const isDone = (id) => Boolean(state.done[id]);
export const doneAt = (id) => state.done[id] || null;
export const doneCount = () => PHASES.filter((p) => isDone(p.id)).length;
export const phaseById = (id) => PHASES.find((p) => p.id === id);
export const phaseNumber = (id) => PHASES.findIndex((p) => p.id === id) + 1;

export const dayOpen = (day) => DEV || Date.now() >= DAYS[day].opensAt.getTime();

// 'done' | 'current' | 'locked'
export function status(phase) {
  if (isDone(phase.id)) return 'done';
  const i = PHASES.indexOf(phase);
  const prevDone = i === 0 || isDone(PHASES[i - 1].id);
  return prevDone && dayOpen(phase.day) ? 'current' : 'locked';
}

export function lockReason(phase) {
  if (!dayOpen(phase.day)) return `Essa fase libera no ${DAYS[phase.day].label}.`;
  return 'Ainda não! Termina a fase anterior primeiro.';
}

export const currentPhase = () => PHASES.find((p) => status(p) === 'current') || null;

export function defaultDay() {
  const cur = currentPhase();
  if (cur) return cur.day;
  const last = [...PHASES].reverse().find((p) => isDone(p.id));
  return last ? last.day : 'sab';
}

export function complete(id) {
  state.done[id] = new Date().toISOString();
  save();
  emit('completed', { id });
}

export function reset() {
  state = { done: {} };
  save();
  emit('reset');
}
