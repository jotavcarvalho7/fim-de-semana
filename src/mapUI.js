// Interface do mapa em HTML (por cima do Phaser): abas, progresso, cartão da fase, foto e álbum.
import { PHASES, DAYS } from './data/phases.js';
import * as S from './state.js';
import { savePhoto, getPhoto, clearPhotos, shrink, shareOrDownload } from './storage/photos.js';
import { cloudOn, albumPageUrl, queueUpload, syncUploads, startAutoSync, pendingCount } from './storage/cloud.js';

const HOWTO_KEY = 'fds-howto-v1';

const $ = (id) => document.getElementById(id);
const HEART_SVG =
  '<svg viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true"><path fill="#ff5d8f" d="M1 0h2v1h1V0h2v1h1v3H6v1H5v1H4v1H3V6H2V5H1V4H0V1h1z"/></svg>';

const fmtWhen = (iso) => {
  const d = new Date(iso);
  const day = d.toLocaleDateString('pt-BR', { weekday: 'long' });
  const time = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return `concluída ${day} às ${time}`;
};

export function setupMapUI(game, music) {
  let day = 'sab';
  let openId = null;
  let pending = null; // foto escolhida, ainda não salva
  const urls = new Set(); // object URLs pra liberar depois

  const objectUrl = (blob) => {
    const u = URL.createObjectURL(blob);
    urls.add(u);
    return u;
  };
  const freeUrls = () => {
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls.clear();
  };

  // ── toast ──
  let toastTimer = null;
  const toast = (msg, ms = 2800) => {
    const el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.hidden = true), ms);
  };

  // ── abas e progresso ──
  const refreshProgress = () => {
    $('progress').innerHTML = `${HEART_SVG} ${S.doneCount()} de ${PHASES.length}`;
  };

  const showDay = (d) => {
    day = d;
    document.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.day === d)));
    if (game.scene.isActive('map')) game.scene.getScene('map').scene.restart({ day: d });
    else game.scene.start('map', { day: d });
    if (!S.dayOpen(d)) toast(`O ${DAYS[d].short} libera no dia certo. Sem espiar!`);
  };

  document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => b.dataset.day !== day && showDay(b.dataset.day)));

  // ── cartão da fase ──
  const sheet = $('sheet');

  const showTodo = () => {
    $('ph-todo').hidden = false;
    $('ph-finished').hidden = true;
    $('ph-pick').hidden = Boolean(pending);
    $('ph-preview').hidden = !pending;
  };

  const showFinished = async (p) => {
    $('ph-todo').hidden = true;
    $('ph-finished').hidden = false;
    $('ph-when').textContent = fmtWhen(S.doneAt(p.id));
    const blob = await getPhoto(p.id).catch(() => null);
    $('ph-photo').hidden = !blob;
    $('ph-save').hidden = !blob;
    if (blob) $('ph-photo').src = objectUrl(blob);
  };

  const openSheet = (id) => {
    const p = S.phaseById(id);
    openId = id;
    pending = null;
    $('ph-kicker').textContent = `fase ${S.phaseNumber(id)} · ${DAYS[p.day].short} · ${p.time}`;
    $('ph-title').textContent = p.title;
    $('ph-place').textContent = `${p.place} ↗`;
    $('ph-place').href = `https://maps.apple.com/?q=${encodeURIComponent(p.address)}`;
    $('ph-text').textContent = p.text;
    $('ph-mission').textContent = p.mission;
    if (S.isDone(id)) showFinished(p);
    else showTodo();
    sheet.hidden = false;
    $('sheet-close').focus();
  };

  const closeSheet = () => {
    if (sheet.hidden) return;
    sheet.hidden = true;
    pending = null;
    $('ph-file').value = '';
    freeUrls();
    const justFinished = openId && S.isDone(openId) && sheet.dataset.justDone === openId;
    sheet.dataset.justDone = '';
    S.emit('sheetClosed');
    if (justFinished) afterComplete(openId);
    openId = null;
  };

  $('sheet-close').addEventListener('click', closeSheet);
  sheet.addEventListener('click', (e) => e.target === sheet && closeSheet());

  $('ph-file').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      pending = await shrink(file);
      $('ph-img').src = objectUrl(pending);
      showTodo();
    } catch {
      toast('Não consegui abrir essa foto. Tenta outra?');
    }
  });

  $('ph-retake').addEventListener('click', () => {
    $('ph-file').value = '';
    $('ph-file').click();
  });

  $('ph-done').addEventListener('click', async () => {
    if (!pending || !openId) return;
    const id = openId;
    $('ph-done').disabled = true;
    try {
      await savePhoto(id, pending);
      queueUpload(id);
      syncUploads();
    } catch {
      // se o armazenamento falhar, a fase conclui mesmo assim (o importante é seguir o passeio)
      toast('Não deu pra guardar a foto aqui, mas a fase foi concluída.');
    }
    $('ph-done').disabled = false;
    pending = null;
    sheet.dataset.justDone = id;
    S.complete(id);
    refreshProgress();
    showFinished(S.phaseById(id));
  });

  $('ph-save').addEventListener('click', async () => {
    const blob = await getPhoto(openId).catch(() => null);
    if (blob) shareOrDownload(blob, `fase-${S.phaseNumber(openId)}-${openId}.jpg`);
  });

  const afterComplete = (id) => {
    const p = S.phaseById(id);
    const next = S.currentPhase();
    if (S.doneCount() === PHASES.length) {
      setTimeout(openFinale, 900);
    } else if (p.after) {
      toast(p.after, 5000);
    } else if (next && next.day === p.day) {
      toast(`Próxima fase: ${next.title}`);
    } else {
      toast(`Fim do ${DAYS[p.day].short}! Amanhã tem mais.`, 4000);
    }
  };

  // ── álbum ──
  const album = $('album');
  const openAlbum = async (finale = false) => {
    const grid = $('album-grid');
    grid.innerHTML = '';
    const done = PHASES.filter((p) => S.isDone(p.id));
    $('album-empty').hidden = done.length > 0;
    $('album-title').textContent = finale ? 'nosso fim de semana' : 'nosso álbum';
    $('album-sub').textContent = finale
      ? 'Todas as fases concluídas. Obrigado por viver isso comigo.'
      : `${done.length} de ${PHASES.length} fases. Toque numa foto pra salvar.`;
    for (const p of done) {
      const blob = await getPhoto(p.id).catch(() => null);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'polaroid';
      card.setAttribute('aria-label', `Salvar a foto da fase ${p.title}`);
      if (blob) {
        const img = document.createElement('img');
        img.src = objectUrl(blob);
        img.alt = '';
        card.append(img);
        card.addEventListener('click', () => shareOrDownload(blob, `fase-${S.phaseNumber(p.id)}-${p.id}.jpg`));
      }
      const label = document.createElement('span');
      label.textContent = `${S.phaseNumber(p.id)}. ${p.title}`;
      card.append(label);
      grid.append(card);
    }
    $('album-online').hidden = !cloudOn() || done.length === 0;
    $('album-online').href = albumPageUrl();
    album.hidden = false;
    $('album-close').focus();
  };

  // ── como jogar ──
  const howto = $('howto');
  const seenHowto = () => {
    try {
      return localStorage.getItem(HOWTO_KEY) === '1';
    } catch {
      return false;
    }
  };
  const openHowto = () => {
    howto.hidden = false;
    $('howto-go').focus();
  };
  $('howto-go').addEventListener('click', () => {
    howto.hidden = true;
    try {
      localStorage.setItem(HOWTO_KEY, '1');
    } catch {
      // sem armazenamento: mostra de novo na próxima vez, sem problema
    }
  });
  $('open-howto').addEventListener('click', openHowto);
  $('recenter').addEventListener('click', () => S.emit('recenter'));

  // ── jogo completo ──
  const finale = $('finale');
  const spawnConfetti = () => {
    const box = $('confetti');
    box.innerHTML = '';
    for (let i = 0; i < 26; i++) {
      const piece = document.createElement('i');
      if (i % 3 === 0) piece.className = 'y';
      piece.style.left = `${Math.random() * 96}%`;
      piece.style.animationDuration = `${3 + Math.random() * 3}s`;
      piece.style.animationDelay = `${-Math.random() * 5}s`;
      box.append(piece);
    }
  };
  const openFinale = async () => {
    const total = PHASES.length;
    $('finale-kicker').textContent = `${S.doneCount()} fases · ${S.doneCount()} memórias`;
    $('finale-msg').textContent = 'Você zerou o nosso fim de semana. Obrigado por viver cada fase comigo.';
    const link = $('finale-album');
    if (cloudOn()) {
      link.href = albumPageUrl();
      link.textContent = 'abrir nosso álbum';
      $('finale-share').hidden = false;
    } else {
      link.removeAttribute('href');
      link.textContent = 'ver nosso álbum';
      $('finale-share').hidden = true;
    }
    spawnConfetti();
    finale.hidden = false;
    if (music) music.fanfare();
    $('finale-close').focus();
    if (cloudOn()) {
      const left = await syncUploads();
      if (left > 0) {
        $('finale-msg').textContent += ` (${left} de ${total} fotos ainda estão subindo; o álbum completa assim que tiver internet.)`;
      }
    }
  };
  $('finale-album').addEventListener('click', (e) => {
    if (cloudOn()) return; // segue o link
    e.preventDefault();
    finale.hidden = true;
    openAlbum(true);
  });
  $('finale-share').addEventListener('click', async () => {
    const url = albumPageUrl();
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Nosso fim de semana', url });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast('Link do álbum copiado!');
    } catch {
      toast(url, 6000);
    }
  });
  $('finale-close').addEventListener('click', () => (finale.hidden = true));
  const closeAlbum = () => {
    album.hidden = true;
    freeUrls();
  };
  $('open-album').addEventListener('click', () => openAlbum());
  $('album-close').addEventListener('click', closeAlbum);
  album.addEventListener('click', (e) => e.target === album && closeAlbum());

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeSheet();
    closeAlbum();
  });

  // ── eventos do mapa ──
  S.on('open', ({ id }) => openSheet(id));
  S.on('locked', ({ id }) => toast(S.lockReason(S.phaseById(id))));

  // ── modo teste (?dev=1) ──
  if (S.DEV) {
    // Atalho de teste no console: __fds.photo() simula a escolha de uma foto no cartão aberto.
    window.__fds = {
      game,
      finale: () => openFinale(),
      pending: () => pendingCount(),
      async photo(color = '#ff7aa2') {
        const c = document.createElement('canvas');
        c.width = 800;
        c.height = 1000;
        const ctx = c.getContext('2d');
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 800, 1000);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 120px sans-serif';
        ctx.fillText(openId || 'foto', 60, 520);
        pending = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
        $('ph-img').src = objectUrl(pending);
        showTodo();
      },
    };
    $('dev-reset').hidden = false;
    $('dev-reset').addEventListener('click', async () => {
      await clearPhotos().catch(() => {});
      try {
        localStorage.removeItem(HOWTO_KEY);
      } catch {
        // ignora
      }
      S.reset();
      refreshProgress();
      closeAlbum();
      showDay('sab');
    });
  }

  return {
    open() {
      $('map-ui').hidden = false;
      refreshProgress();
      showDay(S.defaultDay());
      startAutoSync();
      if (!seenHowto()) openHowto();
    },
  };
}
