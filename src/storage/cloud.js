// Envio das fotos pro Supabase Storage e leitura do álbum online, só com fetch (sem SDK).
import { SUPABASE_URL, SUPABASE_ANON_KEY, BUCKET, ALBUM_ID } from '../config.js';
import { getPhoto } from './photos.js';

const PENDING_KEY = 'fds-upload-pending';

export const cloudOn = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const authHeaders = (extra = {}) => ({
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  ...extra,
});

// Endereço da página do álbum, ao lado do jogo (funciona em qualquer subcaminho do GitHub Pages).
export const albumPageUrl = () => new URL('album.html', document.baseURI).href;

async function uploadPhoto(phaseId, blob) {
  const path = `${ALBUM_ID}/${phaseId}-${Date.now()}.jpg`;
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'image/jpeg' }),
    body: blob,
  });
  if (!res.ok) throw new Error(`upload ${res.status}`);
}

// ── fila de envio: a fase conclui na hora, a foto sobe quando tiver internet ──
function readPending() {
  try {
    return JSON.parse(localStorage.getItem(PENDING_KEY)) || [];
  } catch {
    return [];
  }
}
function writePending(list) {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(list));
  } catch {
    // sem armazenamento: tenta de novo só nesta sessão
  }
}

export const pendingCount = () => readPending().length;

export function queueUpload(phaseId) {
  const list = readPending().filter((id) => id !== phaseId);
  list.push(phaseId);
  writePending(list);
}

let syncing = null;
export function syncUploads() {
  if (!cloudOn() || !navigator.onLine) return Promise.resolve(pendingCount());
  if (syncing) return syncing;
  syncing = (async () => {
    for (const id of readPending()) {
      try {
        const blob = await getPhoto(id);
        if (blob) await uploadPhoto(id, blob);
        writePending(readPending().filter((x) => x !== id));
      } catch {
        break; // sem sinal ou erro do servidor: tenta de novo depois
      }
    }
    syncing = null;
    return pendingCount();
  })();
  return syncing;
}

export function startAutoSync() {
  syncUploads();
  window.addEventListener('online', () => syncUploads());
  document.addEventListener('visibilitychange', () => !document.hidden && syncUploads());
}

// Lista as fotos do álbum: a mais recente de cada fase.
export async function listAlbum() {
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/list/${BUCKET}`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ prefix: `${ALBUM_ID}/`, limit: 500, offset: 0, sortBy: { column: 'name', order: 'asc' } }),
  });
  if (!res.ok) throw new Error(`list ${res.status}`);
  const latest = new Map();
  for (const obj of await res.json()) {
    const m = obj.name && obj.name.match(/^(.+)-(\d+)\.jpg$/);
    if (!m) continue;
    const [, phaseId, stamp] = m;
    const prev = latest.get(phaseId);
    if (!prev || Number(stamp) > prev.stamp) {
      latest.set(phaseId, {
        phaseId,
        stamp: Number(stamp),
        url: `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${ALBUM_ID}/${obj.name}`,
      });
    }
  }
  return latest;
}
