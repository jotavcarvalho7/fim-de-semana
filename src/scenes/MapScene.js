import Phaser from 'phaser';
import { PHASES } from '../data/phases.js';
import { BBOX, LAND, ROADS, POINTS, ROUTES } from '../data/geo.js';
import { status, on, emit } from '../state.js';
import { SPRITES, ICONS } from '../art/sprites.js';
import { M } from '../art/palette.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Projeção simples (equiretangular) do mapa real de Salvador pra pixels do mundo do jogo.
// ~92 px por km: dá pra ver o bairro inteiro e ainda separar as fases do Centro Histórico.
const PX_PER_DEG = 10200;
const KX = PX_PER_DEG * Math.cos((12.98 * Math.PI) / 180);
const project = ([lon, lat]) => [(lon - BBOX.west) * KX, (BBOX.north - lat) * PX_PER_DEG];
const WORLD_W = Math.ceil((BBOX.east - BBOX.west) * KX);
const WORLD_H = Math.ceil((BBOX.north - BBOX.south) * PX_PER_DEG);

// Nomes no mapa (lon, lat). Ficam em HTML por cima do jogo, pra letra sair nítida.
const LABELS = [
  { t: 'Baía de Todos os Santos', p: [-38.5395, -12.9755], sea: true },
  { t: 'Oceano Atlântico', p: [-38.503, -13.0185], sea: true },
  { t: 'Santo Antônio', p: [-38.4985, -12.9595] },
  { t: 'Pelourinho', p: [-38.5045, -12.9748] },
  { t: 'Comércio', p: [-38.5185, -12.9688] },
  { t: 'Campo Grande', p: [-38.5195, -12.9885] },
  { t: 'Graça', p: [-38.5205, -13.0005] },
  { t: 'Barra', p: [-38.5265, -13.0075] },
  { t: 'Ondina', p: [-38.5105, -13.0075] },
  { t: 'Rio Vermelho', p: [-38.4925, -13.0065] },
  { t: 'Amaralina', p: [-38.4765, -13.0055] },
  { t: 'Pituba', p: [-38.4625, -13.0005] },
];

function scanFill(ctx, pts, height, ox = 0, oy = 0) {
  for (let y = 0; y < height; y++) {
    const yc = y + 0.5;
    const xs = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i];
      const [xj, yj] = pts[j];
      if (yi > yc !== yj > yc) xs.push(xi + ((yc - yi) / (yj - yi)) * (xj - xi));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const x0 = Math.round(xs[k]);
      const x1 = Math.round(xs[k + 1]);
      if (x1 > x0) ctx.fillRect(x0 + ox, y + oy, x1 - x0, 1);
    }
  }
}

function inPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// Linha de 1 px sem suavização (Bresenham).
function pixelLine(ctx, x0, y0, x1, y1, size = 1) {
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  x1 = Math.round(x1);
  y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    ctx.fillRect(x0, y0, size, size);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
  }
}

function pixelCircle(g, cx, cy, r) {
  for (let dy = -r; dy <= r; dy++) {
    const dx = Math.floor(Math.sqrt(r * r - dy * dy));
    g.fillRect(cx - dx, cy + dy, dx * 2 + 1, 1);
  }
}

function pixelRing(g, cx, cy, r) {
  for (let d = -r; d <= r; d++) {
    const o = Math.floor(Math.sqrt(r * r - d * d));
    g.fillRect(cx - o, cy + d, 1, 1);
    g.fillRect(cx + o, cy + d, 1, 1);
    g.fillRect(cx + d, cy - o, 1, 1);
    g.fillRect(cx + d, cy + o, 1, 1);
  }
}

const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
const polyLength = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

// Mapa de Salvador com a geografia real; mostra as fases e os trajetos de um dia por vez.
export class MapScene extends Phaser.Scene {
  constructor() {
    super('map');
  }

  init(data) {
    this.day = (data && data.day) || 'sab';
    this.pendingWalk = null;
    this.drag = null;
  }

  create() {
    this.ensureTextures();
    this.add.image(0, 0, 'world').setOrigin(0);

    this.phases = PHASES.filter((p) => p.day === this.day);
    this.pathLayer = this.add.graphics();
    this.nodeLayer = this.add.container(0, 0);
    this.drawPaths();
    this.drawNodes();
    this.placeCouple();
    this.addLabels();

    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_W, WORLD_H);
    cam.centerOn(this.couple.x - 15, this.couple.y - 6);
    cam.roundPixels = true;
    this.setupDrag();

    const offs = [
      on('completed', ({ id }) => this.onCompleted(id)),
      on('sheetClosed', () => this.flushWalk()),
      on('recenter', () => this.recenter()),
      on('reset', () => this.scene.restart({ day: this.day })),
    ];
    this.events.once('shutdown', () => {
      offs.forEach((off) => off());
      this.labelEls.forEach((el) => el.destroy());
    });
    cam.fadeIn(250, 61, 47, 91);
  }

  ensureTextures() {
    for (const [key, cfg] of Object.entries(SPRITES)) {
      if (!this.textures.exists(key)) this.textures.generate(key, cfg);
    }
    for (const [name, data] of Object.entries(ICONS)) {
      const key = `ic-${name}`;
      if (!this.textures.exists(key)) this.textures.generate(key, { data, pixelWidth: 1, palette: { w: '#3d2f5b' } });
    }
    if (!this.textures.exists('ic-lock-muted')) {
      this.textures.generate('ic-lock-muted', { data: ICONS.lock, pixelWidth: 1, palette: { w: '#9a8fb3' } });
    }
    if (!this.textures.exists('world')) this.textures.addCanvas('world', this.paintWorld());
  }

  // Desenha a cidade uma vez só num canvas: mar, contorno da costa, areia, terra e avenidas.
  paintWorld() {
    const canvas = document.createElement('canvas');
    canvas.width = WORLD_W;
    canvas.height = WORLD_H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const land = LAND.map(project);
    const rnd = new Phaser.Math.RandomDataGenerator(['salvador']);

    ctx.fillStyle = hex(M.sea);
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    ctx.fillStyle = hex(M.wave);
    for (let i = 0; i < 260; i++) {
      const x = rnd.between(2, WORLD_W - 6);
      const y = rnd.between(3, WORLD_H - 3);
      if (inPoly(x - 4, y, land) || inPoly(x + 8, y, land) || inPoly(x, y + 5, land) || inPoly(x, y - 5, land)) continue;
      ctx.fillRect(x, y, 2, 1);
      ctx.fillRect(x + 2, y - 1, 2, 1);
    }

    ctx.fillStyle = hex(M.coast);
    for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
      scanFill(ctx, land, WORLD_H, ox, oy);
    }
    ctx.fillStyle = hex(M.sand);
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) scanFill(ctx, land, WORLD_H, ox, oy);
    ctx.fillStyle = hex(M.land);
    scanFill(ctx, land, WORLD_H);

    ctx.fillStyle = hex(M.landDot);
    for (let i = 0; i < 2200; i++) {
      const x = rnd.between(0, WORLD_W - 1);
      const y = rnd.between(0, WORLD_H - 1);
      if (inPoly(x - 3, y, land) && inPoly(x + 3, y, land)) ctx.fillRect(x, y, 1, 1);
    }

    // avenidas: as menores primeiro, as grandes por cima
    for (const big of [false, true]) {
      ctx.fillStyle = big ? hex(M.roadBig) : hex(M.road);
      for (const r of ROADS) {
        if (r.big !== big) continue;
        const pts = r.pts.map(project);
        for (let i = 1; i < pts.length; i++) pixelLine(ctx, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], big ? 2 : 1);
      }
    }

    // arvorezinhas espalhadas na terra, longe das avenidas grandes
    const tree = SPRITES.tree;
    for (let i = 0; i < 140; i++) {
      const x = rnd.between(0, WORLD_W - 6);
      const y = rnd.between(0, WORLD_H - 7);
      if (!inPoly(x - 3, y - 3, land) || !inPoly(x + 8, y + 9, land)) continue;
      tree.data.forEach((row, ry) =>
        [...row].forEach((ch, rx) => {
          if (ch === '.') return;
          ctx.fillStyle = tree.palette[ch];
          ctx.fillRect(x + rx, y + ry, 1, 1);
        }),
      );
    }
    return canvas;
  }

  pos(p) {
    const [x, y] = project(POINTS[p.id]);
    return { x: Math.round(x), y: Math.round(y) };
  }

  routeFor(p) {
    return (ROUTES[p.id] || []).map(project);
  }

  addLabels() {
    this.labelEls = LABELS.map(({ t, p, sea }) => {
      const [x, y] = project(p);
      const el = document.createElement('span');
      el.className = `map-label${sea ? ' sea' : ''}`;
      el.textContent = t;
      return this.add.dom(Math.round(x), Math.round(y), el).setOrigin(0.5);
    });
  }

  drawPaths() {
    const g = this.pathLayer;
    g.clear();
    for (let i = 1; i < this.phases.length; i++) {
      const p = this.phases[i];
      const pts = this.routeFor(p);
      if (pts.length < 2) continue;
      g.fillStyle(status(p) === 'done' ? M.pathDone : M.pathTodo);
      const a = this.pos(this.phases[i - 1]);
      const b = this.pos(p);
      let carry = 0;
      for (let k = 1; k < pts.length; k++) {
        const [x0, y0] = pts[k - 1];
        const [x1, y1] = pts[k];
        const len = Math.hypot(x1 - x0, y1 - y0);
        for (let d = carry; d < len; d += 4) {
          const x = Math.round(x0 + ((x1 - x0) * d) / len);
          const y = Math.round(y0 + ((y1 - y0) * d) / len);
          if (Math.hypot(x - a.x, y - a.y) < 11 || Math.hypot(x - b.x, y - b.y) < 11) continue;
          g.fillRect(x, y, 2, 2);
        }
        carry = (carry - len) % 4;
        if (carry < 0) carry += 4;
      }
    }
  }

  drawNodes() {
    this.nodeLayer.removeAll(true);
    for (const p of this.phases) {
      const st = status(p);
      const { x, y } = this.pos(p);
      const node = this.add.container(0, 0);

      if (st === 'current') {
        const ring = this.add.graphics();
        ring.fillStyle(M.ring);
        pixelRing(ring, x, y, 12);
        node.add(ring);
        if (!reduceMotion) {
          this.tweens.add({ targets: ring, alpha: { from: 1, to: 0.15 }, duration: 700, yoyo: true, repeat: -1 });
        }
      }

      const badge = this.add.graphics();
      badge.fillStyle(M.nodeLine);
      pixelCircle(badge, x, y, 9);
      badge.fillStyle(st === 'done' ? M.done : st === 'current' ? M.current : M.locked);
      pixelCircle(badge, x, y, 8);
      badge.fillStyle(0xffffff, 0.6);
      badge.fillRect(x - 5, y - 6, 3, 1);
      badge.fillRect(x - 6, y - 5, 1, 2);
      node.add(badge);

      const icon = st === 'locked' ? 'ic-lock-muted' : `ic-${p.icon}`;
      node.add(this.add.image(x - 3, y - 3, icon).setOrigin(0));

      const zone = this.add.zone(x, y, 26, 26).setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => {
        if (this.drag && this.drag.moved) return; // foi arrasto, não toque
        if (st === 'locked') {
          this.shake(node);
          emit('locked', { id: p.id });
        } else {
          emit('open', { id: p.id });
        }
      });
      node.add(zone);
      this.nodeLayer.add(node);
    }
  }

  // Arrastar o dedo move o mapa.
  setupDrag() {
    const cam = this.cameras.main;
    this.input.on('pointerdown', (p) => {
      this.drag = { x: p.x, y: p.y, sx: cam.scrollX, sy: cam.scrollY, moved: false };
    });
    this.input.on('pointermove', (p) => {
      if (!p.isDown || !this.drag) return;
      const dx = p.x - this.drag.x;
      const dy = p.y - this.drag.y;
      if (!this.drag.moved && Math.hypot(dx, dy) < 5) return;
      this.drag.moved = true;
      cam.stopFollow();
      cam.setScroll(this.drag.sx - dx, this.drag.sy - dy);
    });
    this.input.on('pointerup', () => {
      // libera depois dos toques nas fases checarem se foi arrasto
      setTimeout(() => (this.drag = null), 0);
    });
  }

  shake(target) {
    this.tweens.add({ targets: target, x: { from: -2, to: 2 }, duration: 60, yoyo: true, repeat: 2, onComplete: () => (target.x = 0) });
  }

  placeCouple() {
    const current = this.phases.find((p) => status(p) === 'current');
    const lastDone = [...this.phases].reverse().find((p) => status(p) === 'done');
    const at = this.pos(current || lastDone || this.phases[0]);
    this.couple = this.add.image(at.x + 15, at.y + 6, 'coupleFront').setOrigin(0.5, 1).setDepth(5);
    if (!reduceMotion) {
      this.bob = this.tweens.add({ targets: this.couple, y: '-=1', duration: 380, yoyo: true, repeat: -1, ease: 'Stepped' });
    }
  }

  recenter() {
    this.cameras.main.pan(this.couple.x - 15, this.couple.y - 6, 400, 'Sine.easeInOut');
  }

  onCompleted(id) {
    if (!this.phases.some((p) => p.id === id)) return;
    this.drawPaths();
    this.drawNodes();
    this.pendingWalk = id; // anda quando o cartão da fase fechar
  }

  // O casal anda pelas ruas até a próxima fase, com a câmera acompanhando.
  flushWalk() {
    if (!this.pendingWalk) return;
    const done = this.phases.find((p) => p.id === this.pendingWalk);
    this.pendingWalk = null;
    const from = this.pos(done);
    this.burst(from.x, from.y - 4, 8);

    const next = this.phases.find((p) => status(p) === 'current');
    if (!next) return;
    const to = this.pos(next);
    const route = this.routeFor(next);
    const pts = (route.length >= 2 ? route : [[from.x, from.y], [to.x, to.y]]).map(([x, y]) => [x + 15, y + 6]);
    pts[pts.length - 1] = [to.x + 15, to.y + 6];
    const total = polyLength(pts);
    const duration = reduceMotion ? 1 : Phaser.Math.Clamp(total / 0.09, 900, 3500);

    const cam = this.cameras.main;
    if (this.bob) this.bob.pause();
    cam.startFollow(this.couple, true, 0.12, 0.12);
    this.tweens.addCounter({
      from: 0,
      to: total,
      delay: 450,
      duration,
      ease: 'Sine.easeInOut',
      onUpdate: (tw) => {
        let d = tw.getValue();
        for (let i = 1; i < pts.length; i++) {
          const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
          if (d <= seg || i === pts.length - 1) {
            const t = seg ? Math.min(1, d / seg) : 1;
            this.couple.x = Math.round(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t);
            this.couple.y = Math.round(pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t);
            break;
          }
          d -= seg;
        }
      },
      onComplete: () => {
        cam.stopFollow();
        if (this.bob) this.bob.resume();
        this.burst(to.x, to.y - 4, 4);
      },
    });
  }

  burst(x, y, count) {
    if (reduceMotion) return;
    const rnd = Phaser.Math.RND;
    for (let k = 0; k < count; k++) {
      const h = this.add.image(x, y, 'heartSmall').setDepth(6);
      this.tweens.add({
        targets: h,
        x: x + rnd.between(-16, 16),
        y: y - rnd.between(12, 28),
        alpha: 0,
        duration: 900 + rnd.between(0, 300),
        ease: 'Sine.easeOut',
        onComplete: () => h.destroy(),
      });
    }
  }
}
