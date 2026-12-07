// Gera src/data/geo.js com a geografia real de Salvador (OpenStreetMap):
// contorno da terra, avenidas principais e o trajeto por rua entre as fases.
//
// Uso: node scripts/build-geo.mjs <pasta-com-coast.json-e-roads.json>
// (coast.json e roads.json são respostas do Overpass; ver README)
//
// Dados © colaboradores do OpenStreetMap (ODbL). Rotas: OSRM / FOSSGIS.
import { readFileSync, writeFileSync } from 'node:fs';
import { PHASES } from '../src/data/phases.js';

const dir = process.argv[2];
if (!dir) throw new Error('passe a pasta com coast.json e roads.json');

// Recorte do mapa (graus). Cobre de Santo Antônio (norte) à Pituba (leste) e ao Farol (sul).
const BBOX = { north: -12.952, south: -13.022, west: -38.546, east: -38.452 };
const inside = ([lon, lat]) => lon >= BBOX.west && lon <= BBOX.east && lat >= BBOX.south && lat <= BBOX.north;
const r5 = (n) => Math.round(n * 1e5) / 1e5;

// ── simplificação (Douglas–Peucker) ──
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  let idx = -1;
  let max = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1e-12;
    const d = Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / len;
    if (d > max) {
      max = d;
      idx = i;
    }
  }
  if (max <= tol) return [a, b];
  return [...simplify(pts.slice(0, idx + 1), tol).slice(0, -1), ...simplify(pts.slice(idx), tol)];
}

// ── costa: junta os trechos numa linha só e fecha o polígono da terra pela borda do recorte ──
const coastWays = JSON.parse(readFileSync(`${dir}/coast.json`, 'utf8')).elements.map((w) =>
  w.geometry.map((g) => [g.lon, g.lat]),
);
const key = ([lon, lat]) => `${lon.toFixed(7)},${lat.toFixed(7)}`;
const byStart = new Map(coastWays.map((w) => [key(w[0]), w]));
const used = new Set();
const chains = [];
for (const w of coastWays) {
  if (used.has(w)) continue;
  // anda pra trás até o começo da cadeia
  let head = w;
  const seen = new Set([w]);
  for (;;) {
    const prev = coastWays.find((o) => !seen.has(o) && key(o[o.length - 1]) === key(head[0]));
    if (!prev) break;
    seen.add(prev);
    head = prev;
  }
  const chain = [...head];
  used.add(head);
  let cur = head;
  for (;;) {
    const next = byStart.get(key(cur[cur.length - 1]));
    if (!next || used.has(next)) break;
    chain.push(...next.slice(1));
    used.add(next);
    cur = next;
  }
  chains.push(chain);
}
// a costa do continente é a cadeia com mais pontos dentro do recorte
const mainland = chains.sort((a, b) => b.filter(inside).length - a.filter(inside).length)[0];

// recorta: mantém o trecho contínuo mais longo dentro do recorte, com os pontos de entrada e saída na borda
function clipToBox(line) {
  const segs = [];
  let cur = [];
  const edgePoint = (p, q) => {
    // interseção do segmento p->q com a borda (p dentro, q fora ou vice-versa)
    let t = 1;
    const [x0, y0] = p;
    const [dx, dy] = [q[0] - x0, q[1] - y0];
    for (const [v, lo, hi, d] of [
      [x0, BBOX.west, BBOX.east, dx],
      [y0, BBOX.south, BBOX.north, dy],
    ]) {
      if (d > 0 && v + d * t > hi) t = (hi - v) / d;
      if (d < 0 && v + d * t < lo) t = (lo - v) / d;
    }
    return [x0 + dx * t, y0 + dy * t];
  };
  for (let i = 0; i < line.length; i++) {
    const p = line[i];
    if (inside(p)) {
      if (!cur.length && i > 0) cur.push(edgePoint(p, line[i - 1]));
      cur.push(p);
    } else if (cur.length) {
      cur.push(edgePoint(line[i - 1], p));
      segs.push(cur);
      cur = [];
    }
  }
  if (cur.length) segs.push(cur);
  return segs.sort((a, b) => b.length - a.length)[0];
}
const coastLine = clipToBox(mainland);

// fecha o polígono andando pela borda do recorte; escolhe o sentido que deixa a Graça (terra) dentro
const corners = [
  [BBOX.west, BBOX.north],
  [BBOX.east, BBOX.north],
  [BBOX.east, BBOX.south],
  [BBOX.west, BBOX.south],
];
const perim = ([lon, lat]) => {
  // posição ao longo do perímetro, sentido horário a partir do canto noroeste
  const w = BBOX.east - BBOX.west;
  const h = BBOX.north - BBOX.south;
  if (Math.abs(lat - BBOX.north) < 1e-9) return lon - BBOX.west;
  if (Math.abs(lon - BBOX.east) < 1e-9) return w + (BBOX.north - lat);
  if (Math.abs(lat - BBOX.south) < 1e-9) return w + h + (BBOX.east - lon);
  return 2 * w + h + (lat - BBOX.south);
};
const cornerPos = corners.map(perim);
const total = 2 * (BBOX.east - BBOX.west) + 2 * (BBOX.north - BBOX.south);
function close(line, clockwise) {
  const from = perim(line[line.length - 1]);
  const to = perim(line[0]);
  const between = corners
    .map((c, i) => ({ c, d: clockwise ? (cornerPos[i] - from + total) % total : (from - cornerPos[i] + total) % total }))
    .filter(({ d }) => d < (clockwise ? (to - from + total) % total : (from - to + total) % total))
    .sort((a, b) => a.d - b.d)
    .map(({ c }) => c);
  return [...line, ...between];
}
function contains(poly, [x, y]) {
  let ok = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ok = !ok;
  }
  return ok;
}
const GRACA = [-38.5255, -12.9978];
let land = close(coastLine, true);
if (!contains(land, GRACA)) land = close(coastLine, false);
if (!contains(land, GRACA)) throw new Error('não consegui fechar o polígono da terra');
land = simplify(land, 0.00008).map(([a, b]) => [r5(a), r5(b)]);

// ── avenidas ──
const roads = [];
for (const w of JSON.parse(readFileSync(`${dir}/roads.json`, 'utf8')).elements) {
  const big = w.tags && /trunk|primary/.test(w.tags.highway);
  const line = w.geometry.map((g) => [g.lon, g.lat]);
  const clipped = clipToBox(line);
  if (!clipped || clipped.length < 2) continue;
  roads.push({ big, pts: simplify(clipped, 0.00012).map(([a, b]) => [r5(a), r5(b)]) });
}

// ── coordenadas das fases ──
const COORDS = JSON.parse(readFileSync(`${dir}/coords.json`, 'utf8'));

// ── trajetos por rua entre fases consecutivas do mesmo dia ──
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function route(a, b) {
  const meters = Math.hypot((b.lon - a.lon) * 108400, (b.lat - a.lat) * 110600);
  const foot = meters < 1500;
  const url = foot
    ? `https://routing.openstreetmap.de/routed-foot/route/v1/foot/${a.lon},${a.lat};${b.lon},${b.lat}?overview=full&geometries=geojson`
    : `https://router.project-osrm.org/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}?overview=full&geometries=geojson`;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'fim-de-semana-map-builder' } });
      const data = await res.json();
      if (data.routes && data.routes[0]) {
        return simplify(data.routes[0].geometry.coordinates, 0.00006).map(([x, y]) => [r5(x), r5(y)]);
      }
    } catch {
      // tenta de novo
    }
    await wait(1500 * (attempt + 1));
  }
  console.warn('sem rota, usando linha reta:', a, b);
  return [
    [a.lon, a.lat],
    [b.lon, b.lat],
  ];
}

const routes = {};
for (let i = 1; i < PHASES.length; i++) {
  const prev = PHASES[i - 1];
  const p = PHASES[i];
  if (prev.day !== p.day) continue;
  routes[p.id] = await route(COORDS[prev.id], COORDS[p.id]);
  await wait(1100);
}

const pts = Object.fromEntries(PHASES.map((p) => [p.id, [r5(COORDS[p.id].lon), r5(COORDS[p.id].lat)]]));

const out = `// Gerado por scripts/build-geo.mjs — não edite à mão.
// Dados © colaboradores do OpenStreetMap (ODbL, openstreetmap.org/copyright). Rotas: OSRM / FOSSGIS.
export const BBOX = ${JSON.stringify(BBOX)};
export const LAND = ${JSON.stringify(land)};
export const ROADS = ${JSON.stringify(roads)};
export const POINTS = ${JSON.stringify(pts)};
export const ROUTES = ${JSON.stringify(routes)};
`;
writeFileSync(new URL('../src/data/geo.js', import.meta.url), out);
console.log(`geo.js: terra ${land.length} pts, ${roads.length} avenidas, ${Object.keys(routes).length} trajetos`);
