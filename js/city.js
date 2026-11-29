'use strict';
// ============================================================
// Аркхольм — древний город вместо деревни: крепостные стены, замок, площадь с фонтаном,
// лавки (оружие, броня, алхимия) и разрушенный квартал, где прячется Тварь из Разлома
// ============================================================
Object.assign(T, { CITYWALL: 36, COBBLE: 37, SHOUSE: 38, SWINDOW: 39, SROOF: 40, FOUNTAIN: 41, STALL: 42, LAMP: 43, PORTCULLIS: 44 });
SOLID.add(44);
for (const id of [T.CITYWALL, T.SHOUSE, T.SWINDOW, T.SROOF, T.FOUNTAIN, T.STALL, T.LAMP]) SOLID.add(id);
for (const id of [T.CITYWALL, T.SHOUSE, T.SWINDOW, T.SROOF]) OPAQUE.add(id);
for (const id of [T.STALL, T.LAMP]) OVERLAY.add(id);
Object.assign(REGIONS, {
  ruins: { name: 'Разрушенный квартал', ambient: 0.62, drain: 0.4 },
  grove: { name: 'Гнилая роща', ambient: 0.8, drain: 1.0 },
});
REGIONS.village.name = 'Аркхольм, древний город';
const CITY = { x0: 3, y0: 6, x1: 28, y1: 40 };
const RUINS = { x0: 4, y0: 32, x1: 12, y1: 39 };
const GROVE = { x: 47, y: 42, r: 5.5 };

function buildCityTiles() {
  const many = (n, fn, seed) => Array.from({ length: n }, (_, k) => tileCanvas(fn, seed + k * 101));
  TILESET[T.CITYWALL] = many(2, (x, r) => {
    px(x, '#6a6878', 0, 0, 16, 16);
    for (let j = 0; j < 16; j += 5) { px(x, '#4a4858', 0, j + 4, 16, 1); for (let i = (j / 5) % 2 ? 4 : 0; i < 16; i += 8) px(x, '#4a4858', i, j, 1, 4); }
    px(x, '#8a8898', 0, 0, 16, 1); px(x, '#3a3848', 0, 15, 16, 1);
    speckle(x, r, '#5a5868', 10); speckle(x, r, '#7a7888', 6);
  }, 61);
  TILESET[T.COBBLE] = many(3, (x, r) => {
    px(x, '#46424e', 0, 0, 16, 16);
    for (let j = 0; j < 16; j += 4) for (let i = (j / 4) % 2 ? 2 : 0; i < 16; i += 4) {
      const c = rpick(r, ['#5a5560', '#625d6a', '#56525c']);
      px(x, c, i, j, 3, 3); px(x, '#6e6a76', i, j, 2, 1);
    }
  }, 62);
  const plaster = (x) => {
    px(x, '#c9b89a', 0, 0, 16, 16);
    px(x, '#5a2a1e', 0, 0, 2, 16); px(x, '#5a2a1e', 14, 0, 2, 16); px(x, '#5a2a1e', 0, 7, 16, 2);
    for (let k = 0; k < 7; k++) { px(x, '#5a2a1e', 2 + k, 9 + k, 1, 1); px(x, '#5a2a1e', 13 - k, 9 + k, 1, 1); }
    px(x, '#3a1a10', 0, 15, 16, 1); px(x, '#e0d2b6', 2, 1, 12, 1);
  };
  TILESET[T.SHOUSE] = [tileCanvas(plaster, 63)];
  TILESET[T.SWINDOW] = [tileCanvas(x => {
    plaster(x); px(x, '#3a1a10', 4, 1, 8, 7); px(x, '#ffd84f', 5, 2, 6, 5); px(x, '#fff4b0', 5, 2, 2, 2); px(x, '#3a1a10', 7, 2, 2, 5);
  }, 64)];
  TILESET[T.SROOF] = many(2, (x, r) => {
    px(x, '#3a4a6a', 0, 0, 16, 16);
    for (let j = 3; j < 16; j += 4) px(x, '#2a3a5a', 0, j, 16, 1);
    for (let j = 0; j < 16; j += 4) for (let i = (j / 4) % 2 ? 2 : 0; i < 16; i += 4) { px(x, '#5a6a8a', i, j, 2, 1); px(x, '#2a3a5a', i + 3, j, 1, 3); }
  }, 65);
  TILESET[T.FOUNTAIN] = [tileCanvas((x, r) => { px(x, '#7d7a8c', 0, 0, 16, 16); speckle(x, r, '#6d6a7c', 10); }, 66)];
  TILESET[T.STALL] = [0, 1].map(v => tileCanvas(x => {
    px(x, 'rgba(0,0,0,0.35)', 1, 14, 14, 2);
    px(x, '#3a1a10', 1, 8, 14, 7); px(x, '#8b4a2b', 2, 9, 12, 5); px(x, '#c9824a', 2, 9, 12, 1);
    px(x, '#ffd84f', 4, 8, 2, 1); px(x, '#d13c3c', 8, 8, 2, 1); px(x, '#8fd14f', 11, 8, 2, 1);
    px(x, '#3a1a10', 1, 3, 1, 6); px(x, '#3a1a10', 14, 3, 1, 6);
    for (let i = 0; i < 16; i += 2) px(x, (i / 2) % 2 ? '#e8e4f0' : (v ? '#4f7fd1' : '#d13c3c'), i, 1, 2, 3);
    px(x, '#0d0b14', 0, 4, 16, 1);
  }, 67 + v));
  TILESET[T.PORTCULLIS] = [tileCanvas((x, r) => { // опущенная решётка ворот
    px(x, '#46424e', 0, 0, 16, 16);
    for (let i = 1; i < 16; i += 4) { px(x, '#0d0b14', i - 1, 0, 3, 16); px(x, '#5a5a6a', i, 0, 1, 15); px(x, '#9a9aaa', i, 14, 1, 2); }
    for (let j = 3; j < 16; j += 5) { px(x, '#0d0b14', 0, j, 16, 2); px(x, '#5a5a6a', 0, j, 16, 1); }
  }, 70)];
  TILESET[T.LAMP] = [tileCanvas(x => {
    px(x, 'rgba(0,0,0,0.35)', 5, 14, 6, 2);
    px(x, '#0d0b14', 7, 4, 2, 11); px(x, '#4a3f5c', 7, 5, 1, 10);
    px(x, '#0d0b14', 5, 0, 6, 5); px(x, '#ffd84f', 6, 1, 4, 3); px(x, '#fff4b0', 7, 1, 2, 2);
  }, 69)];
}

function cityBuilding(m, x, y, w, h, roofRows = 2, windows = true) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const roof = j < roofRows;
    tset(m, x + i, y + j, roof ? T.SROOF : (windows && j === roofRows && i % 2 === 1 ? T.SWINDOW : T.SHOUSE), T.COBBLE);
    if (!roof && windows && j === roofRows && i % 2 === 1) m.lights.push({ x: (x + i) * 16 + 8, y: (y + j) * 16 + 6, r: 14, warm: true });
  }
}

// город накладывается на поверхность после генерации леса
function buildCity(m) {
  const { x0, y0, x1, y1 } = CITY;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const wall = x === x0 || x === x1 || y === y0 || y === y1;
    tset(m, x, y, wall ? T.CITYWALL : T.COBBLE, T.COBBLE);
  }
  for (const [cx, cy] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) tset(m, cx + i, cy + j, T.CITYWALL, T.COBBLE); // башни
  for (let y = 22; y <= 25; y++) tset(m, x1, y, T.COBBLE);      // восточные ворота в лес
  for (let x = 14; x <= 16; x++) tset(m, x, y1, T.COBBLE);      // южные ворота к кладбищу
  // замок
  cityBuilding(m, 8, 7, 16, 6, 2, true);
  for (let y = 7; y <= 12; y++) { tset(m, 8, y, T.CITYWALL, T.COBBLE); tset(m, 23, y, T.CITYWALL, T.COBBLE); }
  for (let y = 9; y <= 12; y++) for (let x = 9; x <= 22; x++) if (tget(m, x, y) === T.SHOUSE) tset(m, x, y, T.CITYWALL, T.COBBLE); // замок из камня
  tset(m, 15, 12, T.DOOR, T.COBBLE); tset(m, 16, 12, T.DOOR, T.COBBLE);
  // площадь с фонтаном
  for (let y = 16; y <= 28; y++) for (let x = 11; x <= 20; x++) tset(m, x, y, T.STONE, T.COBBLE);
  for (let y = 18; y <= 19; y++) for (let x = 15; x <= 16; x++) tset(m, x, y, T.FOUNTAIN, T.COBBLE);
  for (const [x, y] of [[11, 16], [20, 16], [11, 28], [20, 28], [26, 21], [26, 26], [13, 39], [17, 39]]) { tset(m, x, y, T.LAMP, T.COBBLE); m.lights.push({ x: x * 16 + 8, y: y * 16 + 2, r: 26, warm: true }); }
  tset(m, 12, 20, T.STALL, T.COBBLE); tset(m, 19, 20, T.STALL, T.COBBLE); tset(m, 12, 26, T.STALL, T.COBBLE);
  // лавки и дома
  cityBuilding(m, 21, 14, 6, 4); tset(m, 23, 17, T.DOOR, T.COBBLE);   // оружейная
  cityBuilding(m, 21, 29, 6, 4); tset(m, 23, 32, T.DOOR, T.COBBLE);   // бронник
  cityBuilding(m, 4, 20, 6, 4); tset(m, 6, 23, T.DOOR, T.COBBLE);     // алхимик
  cityBuilding(m, 4, 13, 5, 4); tset(m, 6, 16, T.DOOR, T.COBBLE);
  cityBuilding(m, 18, 35, 5, 4); tset(m, 20, 38, T.DOOR, T.COBBLE);
  // разрушенный квартал: обломки стен, трава, щебень и трещина Разлома
  for (let y = RUINS.y0; y <= RUINS.y1; y++) for (let x = RUINS.x0; x <= RUINS.x1; x++) {
    const h = hash2(x, y, 71);
    tset(m, x, y, h < 0.5 ? T.GRASS : T.COBBLE, T.GRASS);
    if (h > 0.9 && Math.hypot(x - 8, y - 35.5) > 2.5) tset(m, x, y, T.ROCK, T.GRASS);
  }
  for (let x = RUINS.x0; x <= RUINS.x1 + 1; x++) if (hash2(x, 31, 72) < 0.7) tset(m, x, 31, T.CITYWALL, T.COBBLE);
  for (let y = 31; y <= RUINS.y1; y++) if (y < 35 || y > 36) tset(m, RUINS.x1 + 1, y, T.CITYWALL, T.COBBLE);
  tset(m, 8, 35, T.PORTAL, T.GRASS);
  m.lights.push({ x: 8 * 16 + 8, y: 35 * 16 + 8, r: 30, violet: true });
  m.objs.push(
    { kind: 'fire', id: 'fire_village', x: 15.5, y: 24 },
    { kind: 'decor', type: 'fountain', x: 15.5, y: 18.9 },
    { kind: 'decor', type: 'sign', icon: 'weapon', x: 21.3, y: 16.4 },
    { kind: 'decor', type: 'sign', icon: 'armor', x: 21.3, y: 31.4 },
    { kind: 'decor', type: 'sign', icon: 'potion', x: 8.7, y: 22.4 },
    { kind: 'decor', type: 'banner', x: 11, y: 10.6 }, { kind: 'decor', type: 'banner', x: 20, y: 10.6 },
    { kind: 'npc', id: 'elder', x: 15.5, y: 13.4 },
    { kind: 'npc', id: 'smith', x: 23, y: 18.4 },
    { kind: 'npc', id: 'armorer', x: 23, y: 33.4 },
    { kind: 'npc', id: 'merchant', x: 6, y: 24.4 },
    { kind: 'npc', id: 'captain', x: 14.6, y: 34.6 },
  );
}

// ---------- украшения города: фонтан, вывески, знамёна ----------
function drawDecor(ctx, d, camX, camY, t) {
  const x = Math.round(d.x - camX), y = Math.round(d.y - camY);
  if (d.type === 'fountain') {
    ctx.fillStyle = PAL['0']; ctx.fillRect(x - 15, y - 10, 30, 14);
    ctx.fillStyle = PAL['o']; ctx.fillRect(x - 14, y - 9, 28, 12); ctx.fillStyle = PAL['3']; ctx.fillRect(x - 14, y + 1, 28, 2);
    ctx.fillStyle = '#2b4a8b'; ctx.fillRect(x - 12, y - 7, 24, 8);
    ctx.fillStyle = '#4f7fd1'; for (let i = 0; i < 4; i++) ctx.fillRect(x - 11 + ((i * 7 + Math.floor(t * 6)) % 22), y - 6 + (i % 3) * 2, 3, 1);
    ctx.fillStyle = PAL['3']; ctx.fillRect(x - 2, y - 18, 4, 12); ctx.fillStyle = PAL['o']; ctx.fillRect(x - 2, y - 18, 1, 12);
    ctx.fillStyle = '#9cd1ff'; ctx.fillRect(x - 1, y - 22, 2, 4);
    if (Math.random() < 0.6) FX.parts.push({ x: d.x + rand(-1, 1), y: d.y - 21, vx: rand(-14, 14), vy: rand(-30, -14), life: 0.6, max: 0.6, c: pick(['#9cd1ff', '#e8e4f0', '#4f7fd1']), s: 1, g: 90 });
  } else if (d.type === 'sign') {
    ctx.fillStyle = PAL['0']; ctx.fillRect(x - 6, y - 6, 12, 11); ctx.fillStyle = PAL['6']; ctx.fillRect(x - 5, y - 5, 10, 9);
    ctx.drawImage(SPR.icon[d.icon].img, x - 4, y - 4);
  } else if (d.type === 'banner') {
    const wave = Math.round(Math.sin(t * 3 + d.x) * 1);
    ctx.fillStyle = PAL['0']; ctx.fillRect(x - 4, y - 12, 8, 1);
    ctx.fillStyle = PAL['f']; ctx.fillRect(x - 3, y - 11, 6, 12 + wave); ctx.fillStyle = PAL['g']; ctx.fillRect(x - 3, y - 11, 2, 11 + wave);
    ctx.fillStyle = PAL['i']; ctx.fillRect(x - 1, y - 7, 2, 3);
  }
}

function buildCitySprites() {
  SPR.armorer = buildChar({ '6': '5', '9': 'n', 'a': 'o', '5': '6' });
  SPR.captain = buildChar({ '6': 'n', '9': 'f', 'a': 'g', '5': 'i' });
  SPR.heroModern = buildChar({ 'a': '3', '5': '0' });
}

// ворота города: решётки опущены, пока герой не получил меч и не зажёг фонарь
function setCityGates(open) {
  const m = Game.maps.over, id = open ? T.COBBLE : T.PORTCULLIS;
  for (let y = 22; y <= 25; y++) tset(m, CITY.x1, y, id);
  for (let x = 14; x <= 16; x++) tset(m, x, CITY.y1, id);
}
