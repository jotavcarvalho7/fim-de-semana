// Página pública do álbum: mostra a foto mais recente de cada fase, na ordem do roteiro.
import './album.css';
import { PHASES, DAYS } from './data/phases.js';
import { cloudOn, listAlbum } from './storage/cloud.js';

const $ = (id) => document.getElementById(id);

async function render() {
  if (!cloudOn()) {
    $('status').textContent = 'O álbum online ainda não foi configurado.';
    return;
  }
  let photos;
  try {
    photos = await listAlbum();
  } catch {
    $('status').textContent = 'Não consegui carregar as fotos agora. Tenta de novo daqui a pouco.';
    return;
  }

  const grid = $('grid');
  let count = 0;
  for (const [i, p] of PHASES.entries()) {
    const photo = photos.get(p.id);
    if (!photo) continue;
    count++;
    const card = document.createElement('a');
    card.className = 'polaroid';
    card.href = photo.url;
    card.target = '_blank';
    card.rel = 'noopener';
    const img = document.createElement('img');
    img.src = photo.url;
    img.alt = `Foto da fase ${i + 1}: ${p.title}`;
    img.loading = 'lazy';
    const cap = document.createElement('span');
    cap.innerHTML = `<b>fase ${i + 1} · ${DAYS[p.day].short}</b>`;
    cap.append(document.createTextNode(p.title));
    card.append(img, cap);
    grid.append(card);
  }

  $('status').textContent =
    count === 0
      ? 'Ainda não tem foto aqui. As fases vão aparecendo conforme forem concluídas.'
      : count === PHASES.length
        ? `As ${count} fases, todas concluídas.`
        : `${count} de ${PHASES.length} fases até agora.`;
}

render();
