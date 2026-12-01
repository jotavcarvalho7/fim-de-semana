// Gera os ícones do app (coração em pixel art sobre o céu do pôr do sol) sem dependências.
// Uso: npm run icons
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const SKY = ['#5b4b8a', '#7c5fa6', '#a86fb3', '#d982b0', '#f6a0a8', '#ffbf9e'];
const OUTLINE = '#3d2f5b';
const HEART = { 1: '#ff5d8f', 2: '#ffc2d4' };
const HEART_DATA = ['.11.11.', '1221111', '1211111', '1111111', '.11111.', '..111..', '...1...'];

const GRID = 22; // ícone em 22x22 "pixels de arte"
const SCALE = 2; // coração 7x7 desenhado em 2x
const OFFSET = (GRID - HEART_DATA.length * SCALE) / 2;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function heartAt(x, y) {
  const hx = Math.floor((x - OFFSET) / SCALE);
  const hy = Math.floor((y - OFFSET) / SCALE);
  if (hx < 0 || hy < 0 || hy >= HEART_DATA.length || hx >= HEART_DATA[0].length) return null;
  const ch = HEART_DATA[hy][hx];
  return ch === '.' ? null : ch;
}

// Monta a grade de cores: céu em faixas, coração com contorno de 1 pixel.
const grid = [];
for (let y = 0; y < GRID; y++) {
  const row = [];
  for (let x = 0; x < GRID; x++) {
    const h = heartAt(x, y);
    if (h) row.push(HEART[h]);
    else {
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => heartAt(x + dx, y + dy));
      row.push(near ? OUTLINE : SKY[Math.floor((y / GRID) * SKY.length)]);
    }
  }
  grid.push(row);
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function png(size) {
  const raw = Buffer.alloc(size * (size * 3 + 1));
  let o = 0;
  for (let y = 0; y < size; y++) {
    raw[o++] = 0; // sem filtro
    for (let x = 0; x < size; x++) {
      const [r, g, b] = hex(grid[Math.floor((y * GRID) / size)][Math.floor((x * GRID) / size)]);
      raw[o++] = r;
      raw[o++] = g;
      raw[o++] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bits por canal
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const out = new URL('../public/icons/', import.meta.url);
mkdirSync(out, { recursive: true });
for (const [name, size] of [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
  ['favicon-32.png', 32],
]) {
  writeFileSync(new URL(name, out), png(size));
  console.log('ícone gerado:', name);
}
