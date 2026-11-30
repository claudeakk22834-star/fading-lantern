'use strict';
// ============================================================
// Мир: тайлы (процедурный пиксель-арт), генерация карт, коллизии, регионы
// ============================================================
const T = {
  GRASS: 0, DGRASS: 1, FLOWER: 2, PATH: 3, STONE: 4, WATER: 5, BRIDGE: 6, TREE: 7, BUSH: 8, ROCK: 9,
  FENCE: 10, WALL: 11, WINDOW: 12, ROOF: 13, DOOR: 14, CAVE_IN: 15, CFLOOR: 16, CWALL: 17, CRYSTAL: 18,
  CAVE_OUT: 19, SEAL: 20,
};
const SOLID = new Set([T.WATER, T.TREE, T.BUSH, T.ROCK, T.FENCE, T.WALL, T.WINDOW, T.ROOF, T.DOOR, T.CWALL, T.CRYSTAL, T.SEAL]);
const OPAQUE = new Set([T.TREE, T.WALL, T.WINDOW, T.ROOF, T.DOOR, T.CWALL, T.CRYSTAL, T.ROCK, T.SEAL]);
const OVERLAY = new Set([T.TREE, T.BUSH, T.ROCK, T.FENCE]);
const ANIM = new Set([T.WATER, T.SEAL]);
const TILESET = {};

const REGIONS = {
  village: { name: 'Деревня Тлеющих Углей', ambient: 0.28, drain: 0 },
  forest: { name: 'Шепчущий лес', ambient: 0.75, drain: 0.8 },
  cave: { name: 'Пещера Пожирателя', ambient: 0.9, drain: 1.4 },
  lair: { name: 'Логово Пожирателя', ambient: 0.86, drain: 1.4 },
};

// ---------- рисование тайлов ----------
const rpick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
function tileCanvas(fn, seed) { const c = makeCanvas(16, 16), x = c.getContext('2d'); fn(x, mulberry32(seed)); return c; }
function px(x, color, i, j, w = 1, h = 1) { x.fillStyle = color; x.fillRect(i, j, w, h); }
function speckle(x, rng, color, n, w = 1, h = 1) { for (let k = 0; k < n; k++) px(x, color, Math.floor(rng() * 16), Math.floor(rng() * 16), w, h); }

function paintGrass(x, rng, base, darkC, lightC) {
  px(x, base, 0, 0, 16, 16);
  speckle(x, rng, darkC, 14); speckle(x, rng, lightC, 7);
  for (let k = 0; k < 3; k++) { const i = Math.floor(rng() * 15), j = Math.floor(rng() * 14); px(x, lightC, i, j, 1, 2); px(x, darkC, i + 1, j + 1); }
}
const GRASS_C = ['#3c8a3f', '#2f6e33', '#57a84a'];
const DGRASS_C = ['#2b5a35', '#1f4529', '#3a7342'];
function paintRoundBlob(x, rng, cx, cy, r, outline, fill, hi, dither) {
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    const dx = i - cx, dy = j - cy, d = Math.hypot(dx, dy);
    if (d > r) continue;
    let c = fill;
    if (d > r - 1) c = outline; else if (dx + dy < -r * 0.5) c = hi; else if (rng() < 0.18) c = dither;
    px(x, c, i, j);
  }
}

function buildTiles() {
  const many = (n, fn, seed) => Array.from({ length: n }, (_, k) => tileCanvas(fn, seed + k * 101));
  TILESET[T.GRASS] = many(4, (x, r) => paintGrass(x, r, ...GRASS_C), 1);
  TILESET[T.DGRASS] = many(4, (x, r) => paintGrass(x, r, ...DGRASS_C), 2);
  TILESET[T.FLOWER] = many(3, (x, r) => {
    paintGrass(x, r, ...GRASS_C);
    for (let k = 0; k < 3; k++) {
      const i = 2 + Math.floor(r() * 12), j = 2 + Math.floor(r() * 12), c = rpick(r, ['#ffd84f', '#ff8c5a', '#c08cff', '#e8e4f0']);
      px(x, c, i - 1, j); px(x, c, i + 1, j); px(x, c, i, j - 1); px(x, c, i, j + 1); px(x, '#ffd84f', i, j);
    }
  }, 3);
  TILESET[T.PATH] = many(3, (x, r) => {
    px(x, '#a8743f', 0, 0, 16, 16); speckle(x, r, '#8b5a2b', 18); speckle(x, r, '#c9924f', 10);
    for (let k = 0; k < 2; k++) { const i = Math.floor(r() * 14), j = Math.floor(r() * 15); px(x, '#9a9aaa', i, j, 2, 1); px(x, '#5a5a6a', i, j + 1, 2, 1); }
  }, 4);
  TILESET[T.STONE] = many(2, (x, r) => {
    px(x, '#7d7a8c', 0, 0, 16, 16);
    px(x, '#5d5a6c', 0, 7, 16, 1); px(x, '#5d5a6c', 0, 15, 16, 1);
    px(x, '#5d5a6c', 7, 0, 1, 7); px(x, '#5d5a6c', 3, 8, 1, 7); px(x, '#5d5a6c', 11, 8, 1, 7);
    px(x, '#9d9aac', 0, 0, 7, 1); px(x, '#9d9aac', 8, 0, 8, 1); px(x, '#9d9aac', 0, 8, 3, 1); px(x, '#9d9aac', 4, 8, 7, 1); px(x, '#9d9aac', 12, 8, 4, 1);
    speckle(x, r, '#6d6a7c', 6);
  }, 5);
  TILESET[T.WATER] = [0, 1].map(f => tileCanvas((x, r) => {
    px(x, '#2b4a8b', 0, 0, 16, 16); speckle(x, r, '#26427d', 10);
    for (let j = 2; j < 16; j += 5) px(x, '#4f7fd1', ((j * 3 + f * 4) % 12), j, 4, 1);
    px(x, '#9cd1ff', (f * 7 + 3) % 16, (f * 5 + 9) % 16);
  }, 6));
  TILESET[T.BRIDGE] = [tileCanvas(x => {
    px(x, '#2b4a8b', 0, 0, 16, 16);
    for (let i = 0; i < 16; i += 4) { px(x, '#c9824a', i, 1, 3, 14); px(x, '#5a2a1e', i + 3, 1, 1, 14); }
    px(x, '#5a2a1e', 0, 0, 16, 1); px(x, '#5a2a1e', 0, 15, 16, 1);
  }, 7)];
  TILESET[T.TREE] = many(3, (x, r) => {
    px(x, 'rgba(0,0,0,0.35)', 3, 14, 10, 2);
    px(x, '#5a2a1e', 6, 10, 4, 6); px(x, '#8b4a2b', 7, 10, 1, 6);
    paintRoundBlob(x, r, 7.5, 6.5, 7.2, '#10301a', '#1e5a2e', '#3c8a3f', '#2f7a3a');
  }, 8);
  TILESET[T.BUSH] = many(2, (x, r) => {
    paintRoundBlob(x, r, 7.5, 9.5, 5.5, '#10301a', '#2f7a3a', '#57a84a', '#1e5a2e');
    px(x, '#d13c3c', 5, 9); px(x, '#d13c3c', 9, 11); px(x, '#d13c3c', 10, 7);
  }, 9);
  TILESET[T.ROCK] = many(2, (x, r) => {
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const dx = (i - 7.5) / 6.5, dy = (j - 10) / 4.5, d = dx * dx + dy * dy;
      if (d > 1) continue;
      px(x, d > 0.75 && dy > 0 ? '#2a2238' : dx + dy < -0.6 ? '#9a9aaa' : r() < 0.15 ? '#4a4a5a' : '#5a5a6a', i, j);
    }
  }, 10);
  TILESET[T.FENCE] = [tileCanvas(x => {
    for (const i of [2, 12]) { px(x, '#3a1a10', i - 1, 4, 4, 11); px(x, '#c9824a', i, 5, 2, 9); }
    px(x, '#3a1a10', 0, 6, 16, 4); px(x, '#c9824a', 0, 7, 16, 2);
    px(x, '#3a1a10', 0, 11, 16, 3); px(x, '#c9824a', 0, 12, 16, 1);
  }, 11)];
  const wall = (x) => {
    px(x, '#8b4a2b', 0, 0, 16, 16);
    for (let i = 0; i < 16; i += 4) px(x, '#5a2a1e', i, 0, 1, 16);
    px(x, '#5a2a1e', 0, 0, 16, 1); px(x, '#3a1a10', 0, 15, 16, 1); px(x, '#a8603a', 1, 1, 2, 14);
  };
  TILESET[T.WALL] = [tileCanvas(wall, 12)];
  TILESET[T.WINDOW] = [tileCanvas(x => {
    wall(x); px(x, '#3a1a10', 3, 3, 10, 9); px(x, '#ffd84f', 4, 4, 8, 7); px(x, '#fff4b0', 5, 5, 2, 2);
    px(x, '#3a1a10', 7, 4, 2, 7); px(x, '#3a1a10', 4, 7, 8, 1);
  }, 13)];
  TILESET[T.ROOF] = many(2, (x, r) => {
    px(x, '#7a1e2b', 0, 0, 16, 16);
    for (let j = 3; j < 16; j += 4) px(x, '#4a1018', 0, j, 16, 1);
    for (let j = 0; j < 16; j += 4) for (let i = (j / 4) % 2 ? 2 : 0; i < 16; i += 4) { px(x, '#a83040', i, j, 2, 1); px(x, '#4a1018', i + 3, j, 1, 3); }
  }, 14);
  TILESET[T.DOOR] = [tileCanvas(x => {
    wall(x); px(x, '#3a1a10', 3, 2, 10, 14); px(x, '#5a2a1e', 4, 3, 8, 13);
    px(x, '#3a1a10', 7, 3, 1, 13); px(x, '#ffd84f', 10, 9, 1, 2);
  }, 15)];
  TILESET[T.CAVE_IN] = [tileCanvas((x, r) => {
    paintGrass(x, r, ...DGRASS_C);
    px(x, '#5a5a6a', 0, 0, 16, 16); speckle(x, r, '#4a4a5a', 16); px(x, '#9a9aaa', 0, 0, 16, 1);
    px(x, '#0d0b14', 3, 5, 10, 11); px(x, '#0d0b14', 4, 3, 8, 2); px(x, '#0d0b14', 5, 2, 6, 1);
    px(x, '#2a2238', 4, 13, 8, 3);
  }, 16)];
  TILESET[T.CFLOOR] = many(4, (x, r) => {
    px(x, '#2a2238', 0, 0, 16, 16); speckle(x, r, '#221a30', 20); speckle(x, r, '#3a3048', 8);
    if (r() < 0.4) { const i = Math.floor(r() * 13), j = Math.floor(r() * 14); px(x, '#4a3f5c', i, j, 2, 1); px(x, '#15101f', i, j + 1, 2, 1); }
  }, 17);
  const cwall = (x, r) => {
    px(x, '#4a3f5c', 0, 0, 16, 16); speckle(x, r, '#3a3050', 18); speckle(x, r, '#5f5375', 8);
    px(x, '#5f5375', 0, 0, 16, 2); px(x, '#2a2238', 0, 13, 16, 3); px(x, '#1a1428', 0, 15, 16, 1);
    const i = Math.floor(r() * 12); px(x, '#2a2238', i, 4, 1, 5); px(x, '#2a2238', i + 1, 8, 1, 3);
  };
  TILESET[T.CWALL] = many(4, cwall, 18);
  TILESET[T.CRYSTAL] = many(2, (x, r) => {
    cwall(x, r);
    const shards = [[4, 6, 3, 8], [8, 3, 3, 11], [11, 7, 2, 7]];
    for (const [i, j, w, h] of shards) { px(x, '#0d0b14', i - 1, j - 1, w + 2, h + 1); px(x, '#7a3cc9', i, j, w, h); px(x, '#c08cff', i, j, 1, h - 1); px(x, '#e8e4f0', i, j, 1, 2); }
  }, 19);
  TILESET[T.CAVE_OUT] = [tileCanvas((x, r) => {
    px(x, '#2a2238', 0, 0, 16, 16); speckle(x, r, '#3a3048', 8);
    px(x, '#fff4b0', 3, 0, 10, 16); px(x, '#ffd84f', 3, 0, 1, 16); px(x, '#ffd84f', 12, 0, 1, 16);
    px(x, '#8b4a2b', 4, 0, 1, 16); px(x, '#8b4a2b', 11, 0, 1, 16);
    for (let j = 1; j < 16; j += 3) px(x, '#c9824a', 4, j, 8, 1);
  }, 20)];
  TILESET[T.SEAL] = [0, 1, 2, 3].map(f => tileCanvas((x, r) => {
    px(x, '#2a2238', 0, 0, 16, 16);
    for (let i = 0; i < 16; i++) { const k = (i + f * 2) % 8; if (k < 3) px(x, k === 1 ? '#c08cff' : '#7a3cc9', i, 0, 1, 16); }
    for (let j = (f * 3) % 4; j < 16; j += 4) px(x, '#e8e4f0', (j * 5 + f) % 16, j);
  }, 21));
}

// ---------- карта ----------
function newMap(id, w, h, fill, base) {
  return { id, w, h, t: new Uint8Array(w * h).fill(fill), b: new Uint8Array(w * h).fill(base), objs: [], lights: [], spawns: [], reach: null, obstacles: [] };
}
const tget = (m, x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h ? T.CWALL : m.t[y * m.w + x]);
function tset(m, x, y, id, base) { if (x < 0 || y < 0 || x >= m.w || y >= m.h) return; m.t[y * m.w + x] = id; if (base !== undefined) m.b[y * m.w + x] = base; }
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, sm = t => t * t * (3 - 2 * t);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return lerp(lerp(a, b, sm(xf)), lerp(c, d, sm(xf)), sm(yf));
}
function floodReach(m, sx, sy) {
  const r = new Uint8Array(m.w * m.h), st = [[sx, sy]];
  while (st.length) {
    const [x, y] = st.pop();
    if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue;
    const i = y * m.w + x;
    if (r[i] || SOLID.has(m.t[i])) continue;
    r[i] = 1; st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return r;
}
// выбрать n проходимых клеток с минимальным расстоянием между ними
function pickTiles(m, rng, filter, n, spacing) {
  const out = [];
  for (let tries = 0; tries < 4000 && out.length < n; tries++) {
    const x = Math.floor(rng() * m.w), y = Math.floor(rng() * m.h), i = y * m.w + x;
    if (!m.reach[i] || !filter(x, y, m.t[i])) continue;
    if (out.some(p => Math.hypot(p.x - x, p.y - y) < spacing)) continue;
    out.push({ x, y });
  }
  return out;
}

function placeHouse(m, x, y, w = 5) {
  for (let i = 0; i < w; i++) {
    tset(m, x + i, y, T.ROOF); tset(m, x + i, y + 1, T.ROOF);
    tset(m, x + i, y + 2, i % 2 ? T.WINDOW : T.WALL); tset(m, x + i, y + 3, T.WALL);
  }
  tset(m, x + Math.floor(w / 2), y + 3, T.DOOR);
  m.lights.push({ x: (x + 1) * 16 + 8, y: (y + 2) * 16 + 8, r: 14, warm: true }, { x: (x + w - 2) * 16 + 8, y: (y + 2) * 16 + 8, r: 14, warm: true });
}
function carvePath(m, pts, clearR = 1) {
  for (let s = 0; s < pts.length - 1; s++) {
    let [x, y] = pts[s]; const [x1, y1] = pts[s + 1];
    while (true) {
      for (let dy = -clearR; dy <= clearR; dy++) for (let dx = -clearR; dx <= clearR; dx++) {
        const id = tget(m, x + dx, y + dy);
        if (id === T.TREE || id === T.BUSH || id === T.ROCK) tset(m, x + dx, y + dy, m.b[(y + dy) * m.w + x + dx]);
      }
      const id = tget(m, x, y);
      tset(m, x, y, id === T.WATER ? T.BRIDGE : T.PATH);
      if (x === x1 && y === y1) break;
      if (x !== x1) x += Math.sign(x1 - x); else y += Math.sign(y1 - y);
    }
  }
}

function genOverworld() {
  const m = newMap('over', 64, 48, T.GRASS, T.GRASS), rng = mulberry32(1337);
  m.name = 'Поверхность';
  const village = (x, y) => x >= CITY.x0 - 1 && x <= CITY.x1 + 1 && y >= CITY.y0 - 1 && y <= CITY.y1 + 1;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const forestGround = x > 29 + Math.round((hash2(x, y, 3) - 0.5) * 3);
    const g = forestGround ? T.DGRASS : T.GRASS;
    let id = g;
    if (!village(x, y)) {
      if (x >= 30 && (vnoise(x / 4.5, y / 4.5, 11) > 0.56 || hash2(x, y, 7) < 0.06)) id = T.TREE;
      else if (x < 30 && hash2(x, y, 8) < 0.22) id = T.TREE;
      else if (hash2(x, y, 9) < 0.025) id = T.BUSH;
      else if (x >= 30 && hash2(x, y, 10) < 0.015) id = T.ROCK;
    } else if (hash2(x, y, 4) < 0.07) id = T.FLOWER;
    if (x < 2 || y < 2 || x > m.w - 3 || y > m.h - 3) id = T.TREE;
    tset(m, x, y, id, g);
  }
  // древний город Аркхольм (стены, замок, лавки, разрушенный квартал)
  buildCity(m);
  // озеро
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const d = ((x - 47) / 5.5) ** 2 + ((y - 25) / 3.5) ** 2;
    if (d < 1 + (hash2(x, y, 12) - 0.5) * 0.3) tset(m, x, y, T.WATER);
  }
  // хижина охотника
  for (let y = 30; y <= 37; y++) for (let x = 39; x <= 47; x++) tset(m, x, y, m.b[y * m.w + x]);
  placeHouse(m, 41, 31);
  // поляна у пещеры
  for (let y = 2; y <= 14; y++) for (let x = 48; x <= 60; x++) if (Math.hypot(x - 53, y - 10) < 4.5) tset(m, x, y, m.b[y * m.w + x]);
  for (let x = 52; x <= 58; x++) { tset(m, x, 3, T.ROCK); tset(m, x, 4, T.ROCK); }
  for (const x of [52, 53, 54, 56, 57, 58]) tset(m, x, 5, T.ROCK);
  tset(m, 55, 5, T.CAVE_IN);
  for (let y = 6; y <= 8; y++) for (let x = 54; x <= 57; x++) tset(m, x, y, m.b[y * m.w + x]);
  // тропы
  carvePath(m, [[29, 24], [36, 24], [36, 15], [50, 15], [50, 7], [55, 7], [55, 6]]);
  carvePath(m, [[36, 24], [36, 36], [43, 36], [43, 35]]);
  carvePath(m, [[36, 20], [42, 20], [42, 19]], 0);
  carvePath(m, [[15, 41], [15, 45]]);
  tset(m, 15, 46, T.GRAVE_GATE);
  // тропа расчищает соседние клетки, поэтому скалы у входа ставим после неё
  for (let x = 52; x <= 58; x++) { tset(m, x, 3, T.ROCK); tset(m, x, 4, T.ROCK); if (x !== 55) tset(m, x, 5, T.ROCK); }
  tset(m, 55, 5, T.CAVE_IN);
  // объекты
  m.objs.push(
    { kind: 'fire', id: 'fire_forest', x: 53, y: 10 },
    { kind: 'fire', id: 'fire_hut', x: 40, y: 36.6 },
    { kind: 'npc', id: 'hunter', x: 45, y: 36 },
    { kind: 'npc', id: 'guard', x: 55, y: 5.5 },
    { kind: 'chest', id: 'chest_lake', x: 41, y: 22 },
    { kind: 'chest', id: 'chest_deep', x: 58, y: 42 },
  );
  // гарантируем проход к сундукам
  carvePath(m, [[36, 22], [41, 22]], 0);
  for (let y = 40; y <= 43; y++) for (let x = 56; x <= 60; x++) tset(m, x, y, m.b[y * m.w + x]);
  carvePath(m, [[36, 36], [36, 41], [57, 41], [57, 42]], 0);
  // Гнилая роща: поляна босса на тропе к дальнему сундуку
  for (let y = 36; y <= 46; y++) for (let x = 41; x <= 53; x++) if (Math.hypot(x - GROVE.x, y - GROVE.y) < GROVE.r && y < m.h - 2) tset(m, x, y, m.b[y * m.w + x]);
  const outGrove = (x, y) => Math.hypot(x - GROVE.x, y - GROVE.y) > GROVE.r + 1;
  m.reach = floodReach(m, 16, 26);
  // светогрибы
  const mush = pickTiles(m, rng, (x, y, id) => x >= 32 && id === T.DGRASS && outGrove(x, y), 7, 6);
  mush.forEach((p, k) => m.objs.push({ kind: 'mushroom', id: 'mush' + k, x: p.x, y: p.y }));
  // враги
  const nearFire = (x, y) => Math.hypot(x - 53, y - 10) < 6;
  for (const p of pickTiles(m, rng, (x, y, id) => x >= 31 && id !== T.PATH && !nearFire(x, y) && outGrove(x, y), 15, 4)) {
    m.spawns.push({ type: 'slime', level: p.x < 42 ? 1 : p.x < 52 ? 2 : 3, x: p.x, y: p.y });
  }
  for (const p of pickTiles(m, rng, (x, y, id) => x >= 46 && id !== T.PATH && !nearFire(x, y) && outGrove(x, y), 4, 6)) {
    m.spawns.push({ type: 'shadow', level: 3, x: p.x, y: p.y });
  }
  return m;
}

function genCave() {
  const m = newMap('cave', 50, 36, T.CWALL, T.CFLOOR), rng = mulberry32(4242);
  m.name = 'Пещера';
  const carve = (cx, cy, r) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r * r + r) continue;
      const x = cx + dx, y = cy + dy;
      if (x >= 1 && y >= 1 && x <= m.w - 2 && y <= m.h - 2) tset(m, x, y, T.CFLOOR);
    }
  };
  const walk = (x, y, tx, ty, maxX) => {
    let steps = 0;
    while ((Math.abs(x - tx) > 1 || Math.abs(y - ty) > 1) && steps++ < 4000) {
      carve(x, y, rng() < 0.25 ? 2 : 1);
      if (rng() < 0.55) { if (Math.abs(tx - x) > Math.abs(ty - y)) x += Math.sign(tx - x); else y += Math.sign(ty - y); }
      else { const d = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(rng() * 4)]; x += d[0]; y += d[1]; }
      x = clamp(x, 3, maxX); y = clamp(y, 3, m.h - 4);
    }
    carve(tx, ty, 1);
  };
  walk(4, 18, 31, 18, 31);
  const chambers = [[11, 8, 3], [18, 27, 3], [26, 9, 4], [27, 28, 3]];
  for (const [cx, cy, r] of chambers) { carve(cx, cy, r); walk(cx, cy, cx, 18, 31); }
  // стена-печать отделяет логово
  for (let y = 1; y < m.h - 1; y++) for (let x = 34; x <= 36; x++) tset(m, x, y, T.CWALL);
  for (let x = 31; x <= 38; x++) for (let y = 17; y <= 19; y++) tset(m, x, y, T.CFLOOR);
  carve(43, 18, 6);
  for (let y = 17; y <= 19; y++) tset(m, 35, y, T.SEAL);
  carve(3, 18, 1);
  tset(m, 2, 18, T.CAVE_OUT);
  m.lights.push({ x: 2 * 16 + 8, y: 18 * 16 + 8, r: 42, warm: true });
  // кристаллы на стенах рядом с полом
  for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) {
    if (tget(m, x, y) !== T.CWALL) continue;
    const nearFloor = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => tget(m, x + dx, y + dy) === T.CFLOOR);
    if (nearFloor && hash2(x, y, 21) < 0.07) { tset(m, x, y, T.CRYSTAL); m.lights.push({ x: x * 16 + 8, y: y * 16 + 8, r: 20, violet: true }); }
  }
  m.objs.push(
    { kind: 'fire', id: 'fire_cave', x: 18, y: 27 },
    { kind: 'chest', id: 'chest_shard', x: 26, y: 8 },
    { kind: 'chest', id: 'chest_cave1', x: 11, y: 7 },
    { kind: 'chest', id: 'chest_cave2', x: 28, y: 29 },
    { kind: 'brazier', id: 'br1', x: 40, y: 14 }, { kind: 'brazier', id: 'br2', x: 46, y: 14 },
    { kind: 'brazier', id: 'br3', x: 40, y: 22 }, { kind: 'brazier', id: 'br4', x: 46, y: 22 },
  );
  m.reach = floodReach(m, 3, 18);
  const far = (x, y) => Math.hypot(x - 3, y - 18) > 7 && Math.hypot(x - 18, y - 27) > 5 && x < 33;
  for (const p of pickTiles(m, rng, (x, y) => far(x, y), 8, 4)) m.spawns.push({ type: 'bat', level: p.x < 18 ? 4 : 5, x: p.x, y: p.y });
  for (const p of pickTiles(m, rng, (x, y) => far(x, y) && x > 8, 5, 5)) m.spawns.push({ type: 'skeleton', level: p.x < 20 ? 4 : 5, x: p.x, y: p.y });
  for (const p of pickTiles(m, rng, (x, y) => far(x, y), 4, 5)) m.spawns.push({ type: 'slimeRed', level: 4, x: p.x, y: p.y });
  for (const p of pickTiles(m, rng, (x, y) => far(x, y) && x > 14, 3, 6)) m.spawns.push({ type: 'shadow', level: 5, x: p.x, y: p.y });
  m.spawns.push({ type: 'knight', level: 6, x: 26, y: 11 }, { type: 'skeleton', level: 6, x: 23, y: 9 }, { type: 'skeleton', level: 6, x: 29, y: 9 });
  return m;
}

function regionAt(m, px, py) {
  const tx = px / TILE, ty = py / TILE;
  if (m.id === 'over') {
    if (tx >= RUINS.x0 && tx < RUINS.x1 + 1 && ty >= RUINS.y0 && ty < RUINS.y1 + 1) return 'ruins';
    if (tx >= CITY.x0 && tx < CITY.x1 + 1 && ty >= CITY.y0 && ty < CITY.y1 + 1) return 'village';
    if (NewYear.inHollow(tx, ty)) return 'ny_hollow'; // Морозная лощина (Новый год)
    return Math.hypot(tx - GROVE.x - 0.5, ty - GROVE.y - 0.5) < GROVE.r ? 'grove' : 'forest';
  }
  if (m.id === 'backrooms') return 'backrooms';
  if (m.id === 'clock') return 'clock';
  if (m.id === 'tower') return ClockTower.region(m, tx, ty);
  if (m.id === 'slime') return slimeRegion(m, tx, ty);
  if (m.id === 'winter') return winterRegion(tx, ty);
  if (m.id === 'grave') return tx >= CRYPT.x0 && tx < CRYPT.x1 + 1 && ty >= CRYPT.y0 && ty < CRYPT.y1 + 1 ? 'crypt' : 'grave';
  if (m.id === 'spire') return tx < 15.5 ? 'spire_hub' : tx >= 45.5 ? 'throne' : 'spire';
  return tx >= 35.5 ? 'lair' : 'cave';
}

// тайные места, которых нет на карте мира: Закулисье и Сердце Часов
function isSecretMap(id) { return id === 'backrooms' || id === 'clock' || id === 'tower'; }

// ---------- коллизии ----------
function solidAt(m, tx, ty) { return SOLID.has(tget(m, tx, ty)); }
function boxSolid(m, x0, y0, x1, y1, ignoreObs) {
  const tx0 = Math.floor(x0 / TILE), ty0 = Math.floor(y0 / TILE), tx1 = Math.floor((x1 - 0.01) / TILE), ty1 = Math.floor((y1 - 0.01) / TILE);
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (solidAt(m, tx, ty)) return true;
  if (!ignoreObs) for (const o of m.obstacles) {
    if (o.dead || o.passable) continue;
    if (x1 > o.x - o.hw && x0 < o.x + o.hw && y1 > o.y - o.hh && y0 < o.y + o.hh) return true;
  }
  return false;
}
function moveBox(m, e, dx, dy, ghost = false) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 2));
  const sx = dx / n, sy = dy / n; let hitX = false, hitY = false;
  const blocked = () => !ghost && boxSolid(m, e.x - e.hw, e.y - e.hh, e.x + e.hw, e.y + e.hh, e.ignoreObs);
  for (let i = 0; i < n; i++) {
    if (!hitX && sx) { e.x += sx; if (blocked()) { e.x -= sx; hitX = true; } }
    if (!hitY && sy) { e.y += sy; if (blocked()) { e.y -= sy; hitY = true; } }
  }
  if (ghost) { e.x = clamp(e.x, 8, m.w * TILE - 8); e.y = clamp(e.y, 8, m.h * TILE - 8); }
  return { hitX, hitY };
}
function losClear(m, x0, y0, x1, y1) {
  const d = dist(x0, y0, x1, y1), n = Math.ceil(d / 4);
  for (let i = 1; i < n; i++) {
    const x = lerp(x0, x1, i / n), y = lerp(y0, y1, i / n);
    if (OPAQUE.has(tget(m, Math.floor(x / TILE), Math.floor(y / TILE)))) return false;
  }
  return true;
}

function drawMap(ctx, m, camX, camY, time) {
  const x0 = Math.max(0, Math.floor(camX / TILE)), y0 = Math.max(0, Math.floor(camY / TILE));
  const x1 = Math.min(m.w - 1, Math.floor((camX + W) / TILE)), y1 = Math.min(m.h - 1, Math.floor((camY + H) / TILE));
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * m.w + tx, id = m.t[i], sx = tx * TILE - camX, sy = ty * TILE - camY;
    if (OVERLAY.has(id)) drawTileImg(ctx, m.b[i], tx, ty, sx, sy, time);
    drawTileImg(ctx, id, tx, ty, sx, sy, time);
  }
}
function drawTileImg(ctx, id, tx, ty, sx, sy, time) {
  const arr = TILESET[id];
  const f = ANIM.has(id) ? (Math.floor(time * (ANIM_RATE[id] || 2)) + tx) % arr.length : Math.floor(hash2(tx, ty, id) * arr.length);
  ctx.drawImage(arr[f], sx, sy);
}
