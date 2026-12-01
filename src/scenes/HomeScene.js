import Phaser from 'phaser';
import { C } from '../art/palette.js';
import { SPRITES } from '../art/sprites.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Desenha um círculo "pixelado", linha por linha.
function pixelCircle(g, cx, cy, r) {
  for (let dy = -r; dy <= r; dy++) {
    const dx = Math.floor(Math.sqrt(r * r - dy * dy));
    g.fillRect(cx - dx, cy + dy, dx * 2 + 1, 1);
  }
}

// Tela inicial: o casal num promontório com forte e farol, vendo o sol se pôr no mar.
export class HomeScene extends Phaser.Scene {
  constructor() {
    super('home');
  }

  create() {
    this.W = this.scale.width;
    this.H = this.scale.height;
    this.horizon = Math.round(this.H * 0.6);
    this.landTop = this.horizon - 8;
    this.landRight = Math.round(this.W * 0.5);
    this.sun = { x: Math.round(this.W * 0.72), y: this.horizon, r: 16 };
    this.rnd = new Phaser.Math.RandomDataGenerator(['nosso-fim-de-semana']);

    for (const [key, cfg] of Object.entries(SPRITES)) {
      if (!this.textures.exists(key)) this.textures.generate(key, cfg);
    }

    this.drawSky();
    this.drawStars();
    this.drawSun();
    this.addClouds();
    this.drawSea();
    this.addShine();
    this.drawLand();
    this.drawFortAndLighthouse();
    this.addCouple();
    this.addFloatingHearts();
  }

  update(_time, delta) {
    for (const c of this.clouds) {
      c.x += (c.speed * delta) / 1000;
      if (c.x > this.W + 4) c.x = -20;
      c.img.x = Math.round(c.x);
    }
  }

  drawSky() {
    const g = this.add.graphics();
    const bands = C.sky;
    const bh = this.horizon / bands.length;
    bands.forEach((col, i) => {
      g.fillStyle(col);
      g.fillRect(0, Math.floor(i * bh), this.W, Math.ceil(bh) + 1);
    });
    // Pontilhado na transição entre faixas, pra parecer degradê de 16 bits.
    for (let i = 1; i < bands.length; i++) {
      const y = Math.floor(i * bh);
      g.fillStyle(bands[i]);
      for (let x = 0; x < this.W; x++) {
        if (x % 4 === 0) g.fillRect(x, y - 2, 1, 1);
        if (x % 2 === 0) g.fillRect(x + 1, y - 1, 1, 1);
      }
    }
  }

  drawStars() {
    const maxY = Math.round(this.horizon * 0.42);
    for (let i = 0; i < 26; i++) {
      const x = this.rnd.between(2, this.W - 3);
      const y = this.rnd.between(3, maxY);
      let star;
      if (i < 4) {
        star = this.add.graphics({ x, y });
        star.fillStyle(C.star);
        star.fillRect(0, -1, 1, 3);
        star.fillRect(-1, 0, 3, 1);
      } else {
        star = this.add.rectangle(x, y, 1, 1, C.star).setOrigin(0);
      }
      if (!reduceMotion) {
        this.tweens.add({
          targets: star,
          alpha: { from: 1, to: 0.2 },
          duration: this.rnd.between(900, 2200),
          delay: this.rnd.between(0, 2000),
          yoyo: true,
          repeat: -1,
        });
      }
    }
  }

  drawSun() {
    const { x, y, r } = this.sun;
    const glow = this.add.graphics();
    glow.fillStyle(C.glow, 0.25);
    pixelCircle(glow, x, y, r + 8);
    if (!reduceMotion) {
      this.tweens.add({ targets: glow, alpha: { from: 0.6, to: 1 }, duration: 2400, yoyo: true, repeat: -1 });
    }

    const g = this.add.graphics();
    g.fillStyle(C.sunOuter);
    pixelCircle(g, x, y, r);
    g.fillStyle(C.sunInner);
    pixelCircle(g, x, y - 1, r - 3);
  }

  addClouds() {
    const spots = [
      { x: 12, y: Math.round(this.horizon * 0.5), speed: 2.2 },
      { x: 110, y: Math.round(this.horizon * 0.68), speed: 1.4 },
    ];
    this.clouds = spots.map((s) => ({
      ...s,
      img: this.add.image(s.x, s.y, 'cloud').setOrigin(0),
    }));
  }

  drawSea() {
    const g = this.add.graphics();
    const top = this.horizon;
    const h = this.H - top;
    const weights = [1, 2, 3, 5];
    const total = weights.reduce((a, b) => a + b, 0);
    let y = top;
    C.sea.forEach((col, i) => {
      const bh = Math.ceil((h * weights[i]) / total);
      g.fillStyle(col);
      g.fillRect(0, y, this.W, bh);
      y += bh;
    });
    g.fillStyle(C.shine, 0.7);
    g.fillRect(0, top, this.W, 1);
  }

  // Reflexo do sol na água, tremulando.
  addShine() {
    const g = this.add.graphics();
    const draw = () => {
      g.clear();
      const { x, r } = this.sun;
      for (let i = 0; i < 10; i++) {
        const y = this.horizon + 2 + i * 3;
        const w = Math.max(2, Math.round(r * 1.6 * (1 - i / 11)));
        const jitter = this.rnd.between(-1, 1);
        g.fillStyle(C.shine, 0.85 - i * 0.06);
        g.fillRect(Math.round(x - w / 2) + jitter, y, w, 1);
      }
      g.fillStyle(C.star, 0.8);
      for (let k = 0; k < 6; k++) {
        g.fillRect(
          this.rnd.between(this.landRight + 10, this.W - 2),
          this.rnd.between(this.horizon + 4, this.H - 4),
          1,
          1,
        );
      }
    };
    draw();
    if (!reduceMotion) this.time.addEvent({ delay: 450, loop: true, callback: draw });
  }

  // Promontório em primeiro plano, descendo em degraus até o mar.
  drawLand() {
    const g = this.add.graphics();
    const edgeAt = (y) => this.landRight + Math.floor(((y - this.landTop) * 0.45) / 2) * 2;

    g.fillStyle(C.night);
    for (let y = this.landTop; y < this.H; y++) g.fillRect(0, y, edgeAt(y), 1);

    // pedras na linha d'água
    for (const dy of [6, 15, 27, 41]) {
      const y = this.horizon + dy;
      if (y < this.H) g.fillRect(edgeAt(y) - 1, y, 4, 2);
    }

    g.fillStyle(C.rim);
    g.fillRect(0, this.landTop, this.landRight, 1);
  }

  drawFortAndLighthouse() {
    const t = this.landTop;
    const g = this.add.graphics();
    g.fillStyle(C.night);

    // muralha do forte com ameias
    g.fillRect(6, t - 9, 58, 9);
    for (let x = 6; x <= 61; x += 6) g.fillRect(x, t - 12, 3, 3);

    // torre do farol, afinando pra cima
    const cx = 30;
    const base = t - 9;
    const th = 34;
    for (let i = 0; i < th; i++) {
      const w = Math.round(10 - (4 * i) / th);
      g.fillRect(cx - Math.floor(w / 2), base - i - 1, w, 1);
    }
    const gal = base - th;
    g.fillRect(cx - 5, gal - 2, 10, 2); // varanda
    g.fillRect(cx - 3, gal - 8, 6, 6); // casa da lanterna
    g.fillRect(cx - 3, gal - 9, 6, 1); // cúpula
    g.fillRect(cx - 2, gal - 10, 4, 1);
    g.fillRect(cx - 1, gal - 11, 2, 1);

    // luz piscando
    const glow = this.add.graphics();
    glow.fillStyle(C.sunInner, 0.3);
    pixelCircle(glow, cx, gal - 6, 7);
    const light = this.add.rectangle(cx - 2, gal - 7, 4, 3, C.sunInner).setOrigin(0);
    if (!reduceMotion) {
      this.tweens.add({ targets: glow, alpha: { from: 0.2, to: 1 }, duration: 1200, yoyo: true, repeat: -1 });
      this.tweens.add({ targets: light, alpha: { from: 0.6, to: 1 }, duration: 1200, yoyo: true, repeat: -1 });
    }
  }

  addCouple() {
    this.couple = this.add.image(this.landRight - 18, this.landTop, 'couple').setOrigin(0, 1);
  }

  // Coraçõezinhos subindo do casal.
  addFloatingHearts() {
    if (reduceMotion) return;
    this.time.addEvent({
      delay: 1500,
      loop: true,
      callback: () => {
        const bx = this.couple.x + 7 + this.rnd.between(-2, 2);
        const by = this.couple.y - 13;
        const heart = this.add.image(bx, by, 'heartSmall');
        this.tweens.addCounter({
          from: 0,
          to: 1,
          duration: 2600,
          ease: 'Sine.easeOut',
          onUpdate: (tw) => {
            const p = tw.getValue();
            heart.y = Math.round(by - p * 38);
            heart.x = Math.round(bx + Math.sin(p * Math.PI * 2) * 3);
            heart.alpha = 1 - p * p;
          },
          onComplete: () => heart.destroy(),
        });
      },
    });
  }
}
