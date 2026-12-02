import Phaser from 'phaser';
import { PHASES } from '../data/phases.js';
import { status, on, emit } from '../state.js';
import { SPRITES, ICONS } from '../art/sprites.js';
import { M } from '../art/palette.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Contorno da terra em cada dia (fração da tela). O mar fica à esquerda (baía) e, no sábado, embaixo também.
const LAND = {
  sab: [
    [0.46, 0], [0.44, 0.2], [0.4, 0.4], [0.33, 0.52], [0.22, 0.6], [0.17, 0.66], [0.24, 0.71],
    [0.4, 0.76], [0.56, 0.83], [0.72, 0.9], [0.86, 0.95], [1, 0.97], [1, 0],
  ],
  dom: [
    [0.4, 0], [0.38, 0.18], [0.42, 0.3], [0.4, 0.45], [0.36, 0.6], [0.3, 0.74], [0.2, 0.84],
    [0.18, 0.92], [0.22, 1], [1, 1], [1, 0],
  ],
};

function inPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// Preenche um polígono linha por linha, pra borda sair pixelada (sem suavização).
function scanFill(g, pts, height, ox = 0, oy = 0) {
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
      if (x1 > x0) g.fillRect(x0 + ox, y + oy, x1 - x0, 1);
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

function distToSegment(px, py, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1;
  const t = Phaser.Math.Clamp(((px - a.x) * dx + (py - a.y) * dy) / len2, 0, 1);
  return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
}

// Mapa de um dia: fases ligadas por uma trilha, e o casal andando de uma pra outra.
export class MapScene extends Phaser.Scene {
  constructor() {
    super('map');
  }

  init(data) {
    this.day = (data && data.day) || 'sab';
    this.pendingWalk = null;
  }

  create() {
    this.W = this.scale.width;
    this.H = this.scale.height;
    this.ensureTextures();

    this.land = LAND[this.day].map(([x, y]) => [x * this.W, y * this.H]);
    this.phases = PHASES.filter((p) => p.day === this.day);
    this.rnd = new Phaser.Math.RandomDataGenerator([`mapa-${this.day}`]);

    this.drawGround();
    this.drawDecor();
    this.pathLayer = this.add.graphics();
    this.nodeLayer = this.add.container(0, 0);
    this.drawPath();
    this.drawNodes();
    this.placeCouple();

    const offs = [
      on('completed', ({ id }) => this.onCompleted(id)),
      on('sheetClosed', () => this.flushWalk()),
      on('reset', () => this.scene.restart({ day: this.day })),
    ];
    this.events.once('shutdown', () => offs.forEach((off) => off()));
    this.cameras.main.fadeIn(250, 61, 47, 91);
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
  }

  pos(p) {
    return { x: Math.round(p.x * this.W), y: Math.round(p.y * this.H) };
  }

  drawGround() {
    const g = this.add.graphics();
    g.fillStyle(M.sea);
    g.fillRect(0, 0, this.W, this.H);

    // ondinhas no mar
    g.fillStyle(M.wave);
    for (let i = 0; i < 45; i++) {
      const x = this.rnd.between(2, this.W - 6);
      const y = this.rnd.between(3, this.H - 3);
      if (inPoly(x - 3, y, this.land) || inPoly(x + 7, y, this.land) || inPoly(x, y + 4, this.land)) continue;
      g.fillRect(x, y, 2, 1);
      g.fillRect(x + 2, y - 1, 2, 1);
    }

    // contorno escuro, faixa de areia e a terra
    g.fillStyle(M.coast);
    for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
      scanFill(g, this.land, this.H, ox, oy);
    }
    g.fillStyle(M.sand);
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) scanFill(g, this.land, this.H, ox, oy);
    g.fillStyle(M.land);
    scanFill(g, this.land, this.H);

    // textura de terra
    g.fillStyle(M.landDot);
    for (let i = 0; i < 160; i++) {
      const x = this.rnd.between(0, this.W - 1);
      const y = this.rnd.between(0, this.H - 1);
      if (inPoly(x - 3, y, this.land) && inPoly(x + 3, y, this.land)) g.fillRect(x, y, 1, 1);
    }
  }

  // Arvorezinhas, casinhas e barquinhos, longe das fases e da trilha.
  drawDecor() {
    const nodes = this.phases.map((p) => this.pos(p));
    const segments = nodes.slice(1).map((b, i) => [nodes[i], b]);
    const placed = [];
    const free = (x, y, w, h) => {
      const cx = x + w / 2;
      const cy = y + h / 2;
      if (cy < this.H * 0.2) return false; // deixa o topo limpo pra interface
      if (nodes.some((n) => Math.hypot(n.x - cx, n.y - cy) < 18)) return false;
      if (segments.some(([a, b]) => distToSegment(cx, cy, a, b) < 9)) return false;
      if (placed.some((p) => Math.hypot(p.x - cx, p.y - cy) < 9)) return false;
      return true;
    };

    for (let i = 0; i < 90 && placed.length < 26; i++) {
      const x = this.rnd.between(0, this.W - 7);
      const y = this.rnd.between(0, this.H - 7);
      if (!inPoly(x - 2, y - 2, this.land) || !inPoly(x + 8, y + 8, this.land)) continue;
      if (!free(x, y, 6, 6)) continue;
      const key = this.rnd.frac() < 0.4 ? 'house' : 'tree';
      this.add.image(x, y, key).setOrigin(0);
      placed.push({ x: x + 3, y: y + 3 });
    }

    let boats = 0;
    for (let i = 0; i < 60 && boats < 3; i++) {
      const x = this.rnd.between(4, this.W - 12);
      const y = this.rnd.between(Math.round(this.H * 0.25), this.H - 8);
      if (inPoly(x - 4, y - 4, this.land) || inPoly(x + 11, y + 8, this.land)) continue;
      if (!free(x, y, 7, 5)) continue;
      const boat = this.add.image(x, y, 'boat').setOrigin(0);
      placed.push({ x: x + 3, y: y + 2 });
      boats++;
      if (!reduceMotion) {
        this.tweens.add({ targets: boat, y: y + 1, duration: 900 + boats * 200, yoyo: true, repeat: -1 });
      }
    }
  }

  drawPath() {
    const g = this.pathLayer;
    g.clear();
    for (let i = 0; i + 1 < this.phases.length; i++) {
      const a = this.pos(this.phases[i]);
      const b = this.pos(this.phases[i + 1]);
      const done = status(this.phases[i + 1]) === 'done';
      g.fillStyle(done ? M.pathDone : M.pathTodo);
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const steps = Math.floor(len / 4);
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const x = Math.round(a.x + (b.x - a.x) * t);
        const y = Math.round(a.y + (b.y - a.y) * t);
        if (Math.hypot(x - a.x, y - a.y) < 11 || Math.hypot(x - b.x, y - b.y) < 11) continue;
        g.fillRect(x, y, 2, 2);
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

  shake(target) {
    this.tweens.add({ targets: target, x: { from: -2, to: 2 }, duration: 60, yoyo: true, repeat: 2, onComplete: () => (target.x = 0) });
  }

  placeCouple() {
    const current = this.phases.find((p) => status(p) === 'current');
    const lastDone = [...this.phases].reverse().find((p) => status(p) === 'done');
    const at = this.pos(current || lastDone || this.phases[0]);
    this.couple = this.add.image(at.x + 15, at.y + 6, 'coupleFront').setOrigin(0.5, 1);
    if (!reduceMotion) {
      this.bob = this.tweens.add({ targets: this.couple, y: '-=1', duration: 380, yoyo: true, repeat: -1, ease: 'Stepped' });
    }
  }

  onCompleted(id) {
    if (!this.phases.some((p) => p.id === id)) return;
    this.drawPath();
    this.drawNodes();
    this.pendingWalk = id; // anda quando o cartão da fase fechar
  }

  flushWalk() {
    if (!this.pendingWalk) return;
    const done = this.phases.find((p) => p.id === this.pendingWalk);
    this.pendingWalk = null;
    const from = this.pos(done);
    this.burst(from.x, from.y - 4, 8);

    const next = this.phases.find((p) => status(p) === 'current');
    if (!next) return;
    const to = this.pos(next);
    const tx = to.x + 15;
    const ty = to.y + 6;
    const dist = Math.hypot(tx - this.couple.x, ty - this.couple.y);
    if (this.bob) this.bob.pause();
    this.tweens.add({
      targets: this.couple,
      x: tx,
      y: ty,
      delay: 450,
      duration: reduceMotion ? 1 : Math.max(500, (dist / 38) * 1000),
      onUpdate: () => {
        this.couple.x = Math.round(this.couple.x);
        this.couple.y = Math.round(this.couple.y);
      },
      onComplete: () => {
        if (this.bob) this.bob.resume();
        this.burst(to.x, to.y - 4, 4);
      },
    });
  }

  burst(x, y, count) {
    if (reduceMotion) return;
    for (let k = 0; k < count; k++) {
      const h = this.add.image(x, y, 'heartSmall');
      this.tweens.add({
        targets: h,
        x: x + this.rnd.between(-16, 16),
        y: y - this.rnd.between(12, 28),
        alpha: 0,
        duration: 900 + this.rnd.between(0, 300),
        ease: 'Sine.easeOut',
        onComplete: () => h.destroy(),
      });
    }
  }
}
