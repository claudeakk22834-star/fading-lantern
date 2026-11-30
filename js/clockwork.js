'use strict';
// ============================================================
// «Сердце Часов»: тайная локация за лагающей стеной и реликвия «Часы Безвременья».
// В каждой игре своя стена: случайное место на поверхности, в пещере или на кладбище. Камень дрожит, как от сбоя,
// а рядом слышно тиканье. Упрись в неё — и пройдёшь насквозь. Внутри пусто: мостки над бездной, в темноте крутятся
// шестерни и качаются маятники. На пьедестале лежат часы. Взял — механизм рушится от пьедестала к выходу.
// Успел к сломанной стене — часы твои. Не успел — время поворачивается вспять: сохранение стирается, игра заново.
// Часы переводят дату мира (Game.flags.dateShift): декабрь, январь, февраль — на поверхность приходит Вечная Зима.
// ============================================================
Object.assign(T, { CK_VOID: 55, CK_FLOOR: 56, CK_LIP: 57, CK_PED: 58, CK_RIFT: 59 });
for (const id of [T.CK_VOID, T.CK_LIP, T.CK_PED]) SOLID.add(id);
REGIONS.clock = { name: 'Сердце Часов', ambient: 0.52, drain: 0 };
// DELAY — пауза перед первой трещиной, SPEED — скорость волны (клеток/с; герой бежит ~4.9), CRACK — сколько плита дрожит
const CK = { DELAY: 1.8, SPEED: 3.0, CRACK: 0.8, SPAWN: { x: 5, y: 21 } };
const daysIn = m => new Date(new Date().getFullYear(), m + 1, 0).getDate();
const seasonOf = m => (m === 11 || m <= 1 ? ['Зима', '#9cd1ff'] : m <= 4 ? ['Весна', '#8fd14f'] : m <= 7 ? ['Лето', '#ffd84f'] : ['Осень', '#ff8c5a']);

// ---------- тайлы ----------
function buildClockTiles() {
  const many = (n, fn, seed) => Array.from({ length: n }, (_, k) => tileCanvas(fn, seed + k * 101));
  TILESET[T.CK_VOID] = [makeCanvas(16, 16)]; // прозрачно: сквозь пустоту видны шестерни фона
  const plate = (x, r) => { // металлическая плита с латунными заклёпками
    px(x, '#2a2238', 0, 0, 16, 16); px(x, '#4a3f5c', 1, 1, 14, 14);
    for (let k = 0; k < 7; k++) px(x, '#433956', 2 + Math.floor(r() * 12), 2 + Math.floor(r() * 12));
    px(x, '#5e5374', 1, 1, 14, 1); px(x, '#5e5374', 1, 2, 1, 12);
    px(x, '#352c45', 1, 14, 14, 1); px(x, '#352c45', 14, 2, 1, 12);
    for (const [i, j] of [[2, 2], [13, 2], [2, 12], [13, 12]]) { px(x, '#c9824a', i, j); px(x, '#5a2a1e', i, j + 1); }
  };
  TILESET[T.CK_FLOOR] = many(4, (x, r) => {
    plate(x, r);
    const v = r();
    if (v < 0.3) { // латунная шестерёнка в полу
      for (let a = 0; a < 8; a++) { const q = a / 8 * Math.PI * 2; px(x, '#8b4a2b', Math.round(7.5 + Math.cos(q) * 4.6), Math.round(7.5 + Math.sin(q) * 4.6)); }
      for (let a = 0; a < 16; a++) { const q = a / 16 * Math.PI * 2; px(x, a < 8 ? '#c9824a' : '#8b4a2b', Math.round(7.5 + Math.cos(q) * 3), Math.round(7.5 + Math.sin(q) * 3)); }
      px(x, '#2a2238', 7, 7, 2, 2);
    } else if (v < 0.55) { // решётка
      for (let i = 4; i <= 11; i += 2) px(x, '#2a2238', i, 5, 1, 6);
      px(x, '#5e5374', 4, 4, 8, 1);
    }
  }, 131);
  TILESET[T.CK_LIP] = [tileCanvas(x => { // торец мостков над бездной
    px(x, '#1a1426', 0, 0, 16, 5); px(x, '#2a2238', 0, 0, 16, 4);
    for (let i = 1; i < 16; i += 5) px(x, '#8b4a2b', i, 1);
    px(x, 'rgba(0,0,0,0.45)', 0, 5, 16, 2); px(x, 'rgba(0,0,0,0.2)', 0, 7, 16, 2);
  }, 135)];
  TILESET[T.CK_PED] = [tileCanvas((x, r) => { // пьедестал часов
    plate(x, r);
    px(x, '#0d0b14', 3, 11, 10, 4); px(x, '#5a2a1e', 4, 12, 8, 2);
    px(x, '#0d0b14', 4, 4, 8, 8); px(x, '#5a2a1e', 5, 5, 6, 7); px(x, '#8b4a2b', 5, 5, 2, 7);
    px(x, '#0d0b14', 2, 2, 12, 4); px(x, '#c9822a', 3, 3, 10, 2); px(x, '#ffd84f', 3, 3, 10, 1);
  }, 136)];
  TILESET[T.CK_RIFT] = TILESET[T.CK_FLOOR]; // поверх рисуется кусок стены со сбоем
}

// ---------- шестерни: кадры поворота считаются попиксельно, тун в три тона и контур ----------
const CK_TONES = {
  near: ['#0d0b14', '#5a2a1e', '#8b4a2b', '#c9824a', '#f2c48d'],
  steel: ['#0d0b14', '#4a3f5c', '#8a7f9a', '#c9c4d6', '#ffffff'],
  far: ['#07050c', '#16111f', '#211a2e', '#2e2640', '#3a3150'],
};
const hexRGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const GEAR_CACHE = {};
function gearFrames(R, teeth, tone, n = 8) {
  const key = R + '|' + teeth + '|' + tone;
  if (GEAR_CACHE[key]) return GEAR_CACHE[key];
  const C = CK_TONES[tone].map(hexRGB), S = R * 2 + 3, c0 = S / 2, depth = Math.max(2, Math.round(R * 0.15));
  const spokes = R >= 12 ? (teeth % 5 === 0 ? 5 : 6) : 0, hub = Math.max(2, R * 0.26), axle = Math.max(1.2, R * 0.1);
  const win0 = hub + 1.5, win1 = R - depth - Math.max(2, R * 0.14), sw = Math.max(1.3, R * 0.075);
  const frames = [];
  for (let f = 0; f < n; f++) {
    const rot = f / n * Math.PI * 2 / teeth, mask = new Uint8Array(S * S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const dx = i + 0.5 - c0, dy = j + 0.5 - c0, r = Math.hypot(dx, dy);
      if (r > R || r < axle) continue;
      const a = Math.atan2(dy, dx) - rot;
      if (r > R - depth) { const ph = (((a * teeth) / (Math.PI * 2)) % 1 + 1) % 1; if (Math.abs(ph - 0.5) > 0.22 + (R - r) / depth * 0.08) continue; }
      if (spokes && r > win0 && r < win1) { const s = Math.PI * 2 / spokes; let d = ((a % s) + s) % s; d = Math.min(d, s - d); if (d * r > sw) continue; }
      mask[j * S + i] = 1;
    }
    const cv = makeCanvas(S, S), x = cv.getContext('2d'), img = x.createImageData(S, S), D = img.data;
    const at = (i, j) => i >= 0 && j >= 0 && i < S && j < S && mask[j * S + i];
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      if (!mask[j * S + i]) continue;
      const dx = i + 0.5 - c0, dy = j + 0.5 - c0, r = Math.hypot(dx, dy) || 1, lit = -(dx + dy) / (r * 1.414);
      let k = 2;
      if (!at(i - 1, j) || !at(i + 1, j) || !at(i, j - 1) || !at(i, j + 1)) k = 0;
      else if (!at(i - 1, j - 1)) k = 3;
      else if (!at(i + 1, j + 1)) k = 1;
      else if (r > R - depth - 1.5) k = lit > 0.35 ? 3 : lit < -0.35 ? 1 : 2;
      else if (Math.abs(r - hub) < 0.8) k = 3;
      else if (r < hub) k = lit > 0.2 ? 3 : 2;
      if (k === 3 && lit > 0.85 && r > R * 0.55) k = 4;
      const o = (j * S + i) * 4, c = C[k]; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255;
    }
    x.putImageData(img, 0, 0); frames.push(cv);
  }
  return (GEAR_CACHE[key] = { frames, S, n, teeth });
}
function drawGear(c, gr, x, y, ang) {
  const G = gearFrames(gr.R, gr.teeth, gr.tone), P = Math.PI * 2 / G.teeth;
  const k = Math.floor((((ang % P) + P) % P) / P * G.n) % G.n;
  c.drawImage(G.frames[k], Math.round(x - G.S / 2), Math.round(y - G.S / 2));
}
// пиксельная линия
function pxLine(c, x0, y0, x1, y1, col, w = 1) {
  c.fillStyle = col;
  const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
  for (let i = 0; i <= n; i++) { const k = n ? i / n : 0; c.fillRect(Math.round(x0 + (x1 - x0) * k - (w - 1) / 2), Math.round(y0 + (y1 - y0) * k - (w - 1) / 2), w, w); }
}
// циферблат: ободок, 12 рисок (каждая третья длиннее)
const FACE_TONES = {
  ui: { o: '#0d0b14', bez: '#c9822a', hi: '#ffd84f', face: '#1a1426', tick: '#8a7f9a', big: '#ffd84f' },
  far: { o: '#07050c', bez: '#211a2e', hi: '#2e2640', face: '#0c0912', tick: '#211a2e', big: '#2e2640' },
  broken: { o: '#0d0b14', bez: '#5a5a6a', hi: '#9a9aaa', face: '#16121f', tick: '#4a3f5c', big: '#8a7f9a' }, // сломанные Часы Безвременья
};
const FACE_CACHE = {};
function clockFace(R, tone = 'ui') {
  const key = R + tone;
  if (FACE_CACHE[key]) return FACE_CACHE[key];
  const P = FACE_TONES[tone], S = R * 2 + 4, cv = makeCanvas(S, S), x = cv.getContext('2d'), c0 = S / 2;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const dx = i + 0.5 - c0, dy = j + 0.5 - c0, r = Math.hypot(dx, dy);
    let col = null;
    if (r <= R + 1 && r > R - 2) col = r > R ? P.o : (dx + dy < 0 ? P.hi : P.bez);
    else if (r <= R - 2 && r > R - 3) col = P.o;
    else if (r <= R - 3) col = P.face;
    if (col) { x.fillStyle = col; x.fillRect(i, j, 1, 1); }
  }
  for (let h = 0; h < 12; h++) {
    const a = h / 12 * Math.PI * 2 - Math.PI / 2, big = h % 3 === 0, r0 = R - 5, r1 = R - (big ? 9 : 7);
    pxLine(x, c0 + Math.cos(a) * r0 - 0.5, c0 + Math.sin(a) * r0 - 0.5, c0 + Math.cos(a) * r1 - 0.5, c0 + Math.sin(a) * r1 - 0.5, big ? P.big : P.tick, big && R > 20 ? 2 : 1);
  }
  return (FACE_CACHE[key] = cv);
}
function drawFace(c, x, y, R, tone, aHour, aMin, handCol = '#fff4b0') {
  const cv = clockFace(R, tone);
  c.drawImage(cv, Math.round(x - cv.width / 2), Math.round(y - cv.height / 2));
  pxLine(c, x, y, x + Math.cos(aMin) * R * 0.72, y + Math.sin(aMin) * R * 0.72, handCol, 1);
  pxLine(c, x, y, x + Math.cos(aHour) * R * 0.48, y + Math.sin(aHour) * R * 0.48, handCol, R > 20 ? 2 : 1);
  c.fillStyle = '#d13c3c'; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
}
// круг-инкрустация на полу вокруг пьедестала
let CK_INLAY = null;
function clockInlay() {
  if (CK_INLAY) return CK_INLAY;
  const R = 34, S = R * 2 + 4, cv = makeCanvas(S, S), x = cv.getContext('2d'), c0 = S / 2;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const r = Math.hypot(i + 0.5 - c0, j + 0.5 - c0);
    if (Math.abs(r - R) < 0.7) { x.fillStyle = '#8b4a2b'; x.fillRect(i, j, 1, 1); }
    else if (Math.abs(r - (R - 3)) < 0.55) { x.fillStyle = '#5a2a1e'; x.fillRect(i, j, 1, 1); }
  }
  for (let h = 0; h < 12; h++) { const a = h / 12 * Math.PI * 2; pxLine(x, c0 + Math.cos(a) * (R - 2) - 0.5, c0 + Math.sin(a) * (R - 2) - 0.5, c0 + Math.cos(a) * (R - 6) - 0.5, c0 + Math.sin(a) * (R - 6) - 0.5, h % 3 ? '#8b4a2b' : '#c9824a'); }
  return (CK_INLAY = cv);
}

// ---------- карта ----------
function genClock() {
  const m = newMap('clock', 46, 28, T.CK_VOID, T.CK_VOID), spine = new Set();
  m.name = 'Сердце Часов';
  const fl = (x, y) => tset(m, x, y, T.CK_FLOOR);
  for (let y = 19; y <= 23; y++) for (let x = 3; x <= 7; x++) fl(x, y); // площадка у входа
  const nodes = [[5, 21], [15, 21], [15, 12], [25, 12], [25, 21], [35, 21], [35, 7], [40, 7]]; // извилистые мостки шириной 3
  for (let k = 0; k < nodes.length - 1; k++) {
    let [x, y] = nodes[k]; const [x1, y1] = nodes[k + 1], sx = Math.sign(x1 - x), sy = Math.sign(y1 - y);
    for (;;) {
      for (let d = -1; d <= 1; d++) sx ? fl(x, y + d) : fl(x + d, y);
      fl(x - 1, y - 1); fl(x + 1, y - 1); fl(x - 1, y + 1); fl(x + 1, y + 1); // углы поворотов
      spine.add(y * m.w + x);
      if (x === x1 && y === y1) break;
      x += sx; y += sy;
    }
  }
  for (let y = 3; y <= 11; y++) for (let x = 38; x <= 44; x++) fl(x, y); // зал с часами
  m.ped = { x: 42, y: 7 }; tset(m, 42, 7, T.CK_PED); m.pedIdx = 7 * m.w + 42; m.pedTile = { x: 42, y: 7 };
  m.rift = { x: 2, y: 21 }; tset(m, 2, 21, T.CK_RIFT); m.riftIdx = 21 * m.w + 2; spine.add(m.riftIdx);
  spine.add(21 * m.w + 3); spine.add(21 * m.w + 4); // от входа до начала мостков
  for (let y = 1; y < m.h; y++) for (let x = 0; x < m.w; x++) { // торцы мостков
    const i = y * m.w + x, up = m.t[i - m.w];
    if (m.t[i] === T.CK_VOID && (up === T.CK_FLOOR || up === T.CK_PED || up === T.CK_RIFT)) m.t[i] = T.CK_LIP;
  }
  m.spine = spine;
  m.reach = floodReach(m, CK.SPAWN.x, CK.SPAWN.y);
  [...spine].filter((_, k) => k % 7 === 3).forEach(i => m.lights.push({ x: (i % m.w) * TILE + 8, y: Math.floor(i / m.w) * TILE + 8, r: 40, warm: true }));
  m.lights.push({ x: 42 * TILE + 8, y: 7 * TILE + 4, r: 64, warm: true, ped: true });
  m.lights.push({ x: 2 * TILE + 8, y: 21 * TILE + 8, r: 30, violet: true });
  m.bg = clockBackdrop(4242);
  m.falls = []; // плиты, которые сейчас падают в бездну
  // пилы: шестерни-лезвия ходят поперёк мостков (их видно всегда)
  m.saws = [[11, 21, 'y'], [20, 12, 'y'], [25, 17, 'x'], [35, 14, 'x']].map(([x, y, axis], i) => ({ x: x * TILE + 8, y: y * TILE + 8, axis, ph: i * 1.7, tx: x, ty: y }));
  m.traps = placeTraps(m);
  return m;
}
// скрытые ловушки: их видно только с навыком «Раскрытие ловушек» (или когда сработали)
const TRAP_INFO = {
  spikes: { name: 'Шипы', col: '#ff5a5a', delay: 0.3 },
  spring: { name: 'Пружина', col: '#ffd84f', delay: 0.12 },
  loop: { name: 'Петля времени', col: '#9cd1ff', delay: 0.15 },
  stop: { name: 'Стоп-часы', col: '#c08cff', delay: 0.1 },
  false: { name: 'Обманная плита', col: '#ff8c5a', delay: 0.45 },
};
function placeTraps(m) {
  const out = [], free = [];
  for (let y = 0; y < m.h; y++) for (let x = 9; x < m.w; x++) { // площадка у входа без ловушек
    if (m.t[y * m.w + x] !== T.CK_FLOOR) continue;
    if (Math.abs(x - m.ped.x) <= 1 && Math.abs(y - m.ped.y) <= 1) continue; // у пьедестала можно спокойно встать
    free.push([x, y]);
  }
  for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }
  for (const [kind, n] of [['spikes', 9], ['spring', 5], ['loop', 4], ['stop', 4], ['false', 6]]) {
    let k = 0;
    for (const [x, y] of free) {
      if (k >= n) break;
      if (kind === 'false' && m.spine.has(y * m.w + x)) continue; // обманные плиты не на средней линии: путь есть всегда
      if (m.saws && m.saws.some(sw => Math.abs(sw.tx - x) <= 1 && Math.abs(sw.ty - y) <= 1)) continue;
      if (out.some(t => Math.abs(t.x - x) + Math.abs(t.y - y) < 3)) continue; // не кучей
      out.push({ x, y, kind, st: 'armed', t: 0, cd: 0, seen: false }); k++;
    }
  }
  return out;
}
// фон: дальний слой (тусклые шестерни и огромный циферблат) и ближний (бронзовые шестерни и маятники)
function clockBackdrop(seed, o = {}) { // o — размеры слоёв и циферблат (Часовой башне нужен высокий фон)
  const rng = mulberry32(seed), bg = { far: [], near: [], pend: [], face: o.face || { x: 230, y: 118, R: 62 } };
  const place = (list, tone, area, count, rMin, rMax) => {
    for (let tries = 0; list.length < count && tries < 500; tries++) {
      const R = Math.round(rMin + rng() * (rMax - rMin)), x = rng() * area.w, y = rng() * area.h;
      if (list.some(o => Math.hypot(o.x - x, o.y - y) < o.R + R + 4)) continue;
      if (tone === 'far' && Math.hypot(x - bg.face.x, y - bg.face.y) < bg.face.R + R) continue;
      const teeth = Math.max(6, Math.round(R * 0.5)), sp = (0.25 + rng() * 0.35) * (rng() < 0.5 ? -1 : 1) * 12 / teeth, g = { x, y, R, teeth, tone, sp, ph: rng() * 6.28 };
      list.push(g);
      if (rng() < 0.75) { // сцепленная соседка крутится в другую сторону
        const R2 = Math.max(rMin, Math.round(rMin + rng() * (rMax - rMin) * 0.7)), t2 = Math.max(6, Math.round(R2 * 0.5)), a = rng() * 6.28, d = R + R2 - Math.max(2, Math.round(Math.min(R, R2) * 0.15));
        const x2 = x + Math.cos(a) * d, y2 = y + Math.sin(a) * d;
        if (!list.some(o => o !== g && Math.hypot(o.x - x2, o.y - y2) < o.R + R2 + 2)) list.push({ x: x2, y: y2, R: R2, teeth: t2, tone, sp: -sp * teeth / t2, ph: rng() * 6.28 });
      }
    }
  };
  place(bg.far, 'far', o.far || { w: 470, h: 300 }, o.farN || (o.far ? 34 : 16), 10, 32);
  place(bg.near, 'near', o.near || { w: 590, h: 370 }, o.nearN || (o.near ? 28 : 12), 12, 44);
  for (let i = 0; i < 3; i++) bg.pend.push({ x: 80 + i * 200 + rng() * 40, len: 80 + rng() * 50, ph: rng() * 6.28, sp: 1.1 + rng() * 0.4 });
  return bg;
}

// плита уходит в бездну: на её месте пустота (или торец мостков, если сверху ещё пол)
function dropTile(m, x, y) {
  const i = y * m.w + x, above = tget(m, x, y - 1);
  m.t[i] = above === T.CK_FLOOR || above === T.CK_PED || above === T.CK_RIFT ? T.CK_LIP : T.CK_VOID;
  if (tget(m, x, y + 1) === T.CK_LIP) tset(m, x, y + 1, T.CK_VOID);
  m.falls.push({ x, y, t: 0 });
}

// ---------- случайная стена (без подсказок) ----------
function pickClockSpot() {
  const g = Game, cand = [];
  const scan = (id, sx, sy, walls) => {
    const m = g.maps[id]; if (!m) return;
    const pass = t => !SOLID.has(t) || t === T.PORTCULLIS || t === T.SEAL || t === T.CRYPTDOOR; // ворота, печать и склеп когда-нибудь откроются
    const reach = new Uint8Array(m.w * m.h), st = [[sx, sy]];
    while (st.length) {
      const [x, y] = st.pop(); if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue;
      const i = y * m.w + x; if (reach[i] || !pass(m.t[i])) continue;
      reach[i] = 1; st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    const exits = new Set(MAP_EXITS());
    const busy = m.objs.filter(o => o.kind !== 'decor').map(o => [o.x, o.y]);
    for (let y = 2; y < m.h - 3; y++) for (let x = 2; x < m.w - 2; x++) {
      const i = y * m.w + x;
      if (!walls.includes(m.t[i]) || !SOLID.has(m.t[i - m.w])) continue; // настоящая стена, а не одинокий камень
      if (!reach[i + m.w] || SOLID.has(m.t[i + m.w]) || SOLID.has(m.t[i + 2 * m.w])) continue; // перед стеной есть где встать
      if (busy.some(([ox, oy]) => Math.abs(ox - x) < 3 && Math.abs(oy - y) < 3)) continue;
      let nearExit = false;
      for (let dy = -3; dy <= 3 && !nearExit; dy++) for (let dx = -3; dx <= 3; dx++) if (exits.has(tget(m, x + dx, y + dy))) { nearExit = true; break; }
      if (!nearExit) cand.push({ map: id, x, y, wall: m.t[i] });
    }
  };
  scan('over', 16, 26, [T.CITYWALL, T.SHOUSE]);
  scan('cave', 4, 18, [T.CWALL]);
  scan('grave', 23, 36, [T.CRYPTWALL]);
  const maps = [...new Set(cand.map(c => c.map))], mp = maps[Math.floor(Math.random() * maps.length)];
  const list = cand.filter(c => c.map === mp), s = list[Math.floor(Math.random() * list.length)] || { map: 'over', x: 10, y: 6, wall: T.CITYWALL };
  return { ...s, state: 'hidden' };
}

// ---------- стена со сбоем ----------
function glitchTile(c, sx, sy, t, seed) {
  const strong = FX.settings.glitch !== false, burst = (t * 0.37 + seed) % 1 < 0.1;
  const amp = burst ? (strong ? 7 : 3) : 2;
  for (let k = 0; k < (burst ? 5 : 2); k++) { // строки картинки съезжают
    if (Math.random() > (burst ? 0.95 : 0.4)) continue;
    const yy = Math.floor(Math.random() * 15), h = 1 + Math.floor(Math.random() * 3), off = Math.round((Math.random() - 0.5) * 2 * amp);
    if (off) c.drawImage(buf, sx, sy + yy, 16, h, sx + off, sy + yy, 16, h);
  }
  if (burst || Math.random() < 0.25) { // цвета расслаиваются
    c.fillStyle = 'rgba(255,60,220,0.55)'; c.fillRect(sx + randi(-1, 1), sy + randi(0, 15), 16, 1);
    c.fillStyle = 'rgba(60,230,255,0.5)'; c.fillRect(sx + randi(-1, 1), sy + randi(0, 15), 16, 1);
  }
  if (!burst) return;
  if (strong && Math.random() < 0.5) { // «нет текстуры»
    const qx = sx + (Math.random() < 0.5 ? 0 : 8), qy = sy + (Math.random() < 0.5 ? 0 : 8);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { c.fillStyle = (i + j) % 2 ? '#000000' : '#ff00ff'; c.fillRect(qx + i * 4, qy + j * 4, 4, 4); }
  } else if (Math.random() < 0.4) c.drawImage(TILESET[T.CK_FLOOR][1], 0, 0, 16, 8, sx, sy + 4, 16, 8); // мелькнул пол механизма
}

// ---------- логика ----------
const Clockwork = {
  pushT: 0, tickT: 0, tock: false, trans: 0, coll: null, rw: null, lastCrumble: 0, hist: [], stopT: 0, sh: null,
  reset() { this.pushT = 0; this.coll = null; this.rw = null; this.trans = 0; this.hist = []; this.stopT = 0; },
  spot() { return Game.flags && Game.flags.clockwork; },
  outsidePos(s) { return { x: s.x * TILE + 8, y: (s.y + 1) * TILE + 12 }; },
  // каждый кадр игры
  update(dt) {
    const g = Game; if (g.state !== 'play' || !g.map) return;
    if (g.map.id === 'clock') return this.updateInside(dt);
    const s = this.spot(); if (!s || s.state !== 'hidden' || s.map !== g.map.id) { this.pushT = 0; return; }
    const p = g.player, wx = s.x * TILE + 8, wb = (s.y + 1) * TILE, d = dist(p.x, p.y, wx, wb + 4);
    if (d < 88) { this.tickT -= dt; if (this.tickT <= 0) { this.tickT = 1; this.tock = !this.tock; Sfx.play(d < 44 ? (this.tock ? 'tock' : 'tick') : 'tickfar'); } }
    const pushing = p.moving && p.ay < -0.5 && Math.abs(p.x - wx) < 8 && p.y - wb < p.hh + 3; // упирается в стену снизу
    this.pushT = pushing ? this.pushT + dt : Math.max(0, this.pushT - dt * 2);
    if (pushing && Math.random() < dt * 25) FX.parts.push({ x: wx + rand(-7, 7), y: wb - rand(2, 14), vx: rand(-20, 20), vy: rand(-30, -10), life: 0.3, max: 0.3, c: pick(['#ff4fd8', '#4fe8ff', '#ffffff']), s: 1, g: 0 });
    if (this.pushT > 0.45) this.enter();
  },
  enter() {
    Game.state = 'clockin'; this.trans = 0; this.pushT = 0;
    Sfx.play('immune'); Sfx.play('tock'); Music.duck(-16, 2); FX.addTrauma(0.3);
  },
  updateTrans(dt) {
    this.trans += dt; FX.addTrauma(dt * 0.5);
    if (Math.random() < dt * 7) Sfx.play('tick');
    if (this.trans >= 1.5) this.arrive();
  },
  arrive() {
    const g = Game;
    g.maps.clock = genClock();
    g.enterMap('clock', CK.SPAWN.x * TILE + 8, CK.SPAWN.y * TILE + 12);
    g.player.dir = 'right';
    g.state = 'play'; g.fade = 1; FX.addTrauma(0.4); Sfx.play('slam');
    g.toast('Ты прош{ёл|ла} сквозь стену. Здесь тикает само время.', '#ffd84f');
    g.hint('clockroom', 'Где-то впереди лежат часы. Выход — сломанная стена за спиной, через неё ты и приш{ёл|ла}.');
  },
  updateInside(dt) {
    const g = Game, p = g.player, m = g.map;
    if (tget(m, Math.floor(p.x / TILE), Math.floor(p.y / TILE)) === T.CK_RIFT) return this.coll ? this.escape() : this.leave();
    this.hist.push({ x: p.x, y: p.y, t: g.time }); while (this.hist.length && g.time - this.hist[0].t > 3) this.hist.shift();
    for (const f of m.falls) f.t += dt;
    m.falls = m.falls.filter(f => f.t < 0.7);
    this.updateTraps(dt); if (g.state !== 'play' || g.map !== m) return;
    this.updateSaws(dt); if (g.state !== 'play' || g.map !== m) return;
    if (this.coll) this.updateCollapse(dt); else this.keepOnFloor();
  },
  // герой стоит на краю осыпавшейся плиты — сдвинуть на свою клетку, чтобы не застрял в пустоте; плита ушла из-под ног — падение
  keepOnFloor() {
    const p = Game.player, m = Game.map, tx = Math.floor(p.x / TILE), ty = Math.floor(p.y / TILE), under = tget(m, tx, ty);
    if (under !== T.CK_FLOOR && under !== T.CK_RIFT) { this.fall(); return false; }
    if (solidAt(m, tx - 1, ty) && p.x - p.hw < tx * TILE) p.x = tx * TILE + p.hw;
    if (solidAt(m, tx + 1, ty) && p.x + p.hw > (tx + 1) * TILE) p.x = (tx + 1) * TILE - p.hw;
    if (solidAt(m, tx, ty - 1) && p.y - p.hh < ty * TILE) p.y = ty * TILE + p.hh;
    if (solidAt(m, tx, ty + 1) && p.y + p.hh > (ty + 1) * TILE) p.y = (ty + 1) * TILE - p.hh;
    return true;
  },
  updateTraps(dt) {
    const g = Game, p = g.player, m = g.map, slow = hasSkill('step') ? 2 : 1;
    const tx = Math.floor(p.x / TILE), ty = Math.floor(p.y / TILE);
    for (const tr of m.traps) {
      if (tr.gone) continue;
      if (m.t[tr.y * m.w + tr.x] !== T.CK_FLOOR) { tr.gone = true; continue; } // плита осыпалась вместе с ловушкой
      tr.cd -= dt;
      const on = tx === tr.x && ty === tr.y;
      if (tr.st === 'armed') {
        if (!on || tr.cd > 0 || p.dashT > 0) continue; // рывком ловушку можно перескочить
        tr.st = 'wind'; tr.t = 0; tr.seen = true; Sfx.play('immune');
        if (!hasSkill('traps')) g.hint('trapsHidden', Game.flags.mentor && Game.flags.mentor.state === 'met' ? 'Ловушка! Без навыка «Раскрытие ловушек» их не видно. Ему учит наставник Орвин у Вечного огня.' : 'Ловушка! Их не видно, пока не сработают. Говорят, по миру ходит странник, который учит видеть ловушки.');
      } else if (tr.st === 'wind') {
        tr.t += dt;
        if (tr.t >= TRAP_INFO[tr.kind].delay * slow) { this.fireTrap(tr, on); if (g.state !== 'play' || g.map !== m) return; }
      } else if (tr.st === 'up') {
        tr.t += dt;
        if (tr.kind === 'spikes' && on && !tr.hit) { tr.hit = true; hurtPlayer(Math.max(6, Math.round(p.stats.maxHp * 0.15)), p.x, p.y - 4); if (g.state !== 'play') return; }
        if (tr.t > 0.5) { tr.st = 'armed'; tr.cd = tr.kind === 'spikes' ? 1.2 : 3; }
      }
    }
  },
  fireTrap(tr, on) {
    const g = Game, p = g.player, m = g.map, cx = tr.x * TILE + 8, cy = tr.y * TILE + 8;
    tr.st = 'up'; tr.t = 0; tr.hit = false;
    if (tr.kind === 'spikes') { Sfx.play('parry'); if (on) { tr.hit = true; hurtPlayer(Math.max(6, Math.round(p.stats.maxHp * 0.15)), p.x, p.y - 4); } }
    else if (tr.kind === 'spring') {
      Sfx.play('dash'); Sfx.play('parry');
      if (on) {
        hurtPlayer(Math.max(3, Math.round(p.stats.maxHp * 0.06)), p.x + p.ax * 10, p.y + p.ay * 10);
        const a = Math.atan2(-p.ay, -p.ax); p.kbx = Math.cos(a) * 330; p.kby = Math.sin(a) * 330; // отбрасывает назад
        FX.burst(cx, cy, 10, ['#ffd84f', '#c9824a'], 70, 0.4, -40);
      }
    } else if (tr.kind === 'loop') {
      Sfx.play('rewind'); FX.screenFlash(0.3, '#9cd1ff');
      const back = this.hist[0];
      // петля возвращает туда, где герой был пару секунд назад, — если там ещё есть пол
      if (on && back && tget(m, Math.floor(back.x / TILE), Math.floor(back.y / TILE)) === T.CK_FLOOR) {
        FX.burst(p.x, p.y - 8, 14, ['#9cd1ff', '#e8f6ff'], 60, 0.5); p.x = back.x; p.y = back.y; p.kbx = p.kby = 0; this.hist.length = 0;
        FX.burst(p.x, p.y - 8, 14, ['#9cd1ff', '#e8f6ff'], 60, 0.5); g.toast('Петля времени отбросила тебя назад!', '#9cd1ff');
      }
    } else if (tr.kind === 'stop') {
      Sfx.play('tock');
      if (on) { p.rootT = hasSkill('step') ? 0.65 : 1.3; this.stopT = p.rootT; g.toast('Стоп-часы! Время застыло', '#c08cff'); }
    } else if (tr.kind === 'false') { // обманная плита уходит из-под ног
      Sfx.play('crumble'); dropTile(m, tr.x, tr.y); tr.gone = true;
      const fx = Math.floor(p.x / TILE), fy = Math.floor(p.y / TILE);
      if (fx === tr.x && fy === tr.y) return this.fall();
    }
  },
  // пилы ходят поперёк мостков; падают вместе со своей плитой
  updateSaws(dt) {
    const g = Game, p = g.player, m = g.map;
    for (const sw of m.saws) {
      if (sw.gone) continue;
      if (m.t[sw.ty * m.w + sw.tx] !== T.CK_FLOOR) { sw.gone = true; continue; }
      const off = Math.sin(g.time * 2.2 + sw.ph) * 16, x = sw.axis === 'x' ? sw.x + off : sw.x, y = sw.axis === 'y' ? sw.y + off : sw.y;
      sw.cx = x; sw.cy = y;
      if (dist(x, y + 2, p.x, p.y - 2) < 10) { hurtPlayer(Math.max(5, Math.round(p.stats.maxHp * 0.12)), x, y); if (g.state !== 'play') return; }
    }
  },
  // сорвался в бездну: до того как взял часы — механизм выплёвывает наружу, во время обрушения — время вспять
  fall() {
    if (this.coll) return this.fail('fall');
    const g = Game, s = this.spot(), o = this.outsidePos(s), p = g.player;
    g.enterMap(s.map, o.x, o.y); delete g.maps.clock;
    p.hp = Math.max(1, Math.round(p.hp - p.stats.maxHp * 0.3)); p.dir = 'down'; p.iframes = 1;
    Sfx.play('hurt'); FX.addTrauma(0.6); FX.screenFlash(0.4, '#c08cff');
    g.toast('Ты сорвал{ся|ась} в бездну... и механизм выплюнул тебя обратно', '#c08cff');
  },
  leave() { // часы не взяты: обратно на ту сторону, стена ждёт
    const g = Game, s = this.spot(), o = this.outsidePos(s);
    g.enterMap(s.map, o.x, o.y); delete g.maps.clock;
    g.player.dir = 'down'; Sfx.play('immune');
    g.toast('Стена выпустила тебя обратно', '#c9c4d6');
  },
  // пьедестал: подойти и нажать [E]
  consider(consider) {
    const m = Game.map; if (!m || m.id !== 'clock' || this.coll || !m.ped) return;
    consider({ kind: 'clockped', x: m.ped.x * TILE + 8, y: m.ped.y * TILE + 10 }, 'Взять часы');
  },
  take() {
    const g = Game, p = g.player, m = g.map;
    if (p.inventory.length >= BAG_SIZE) return p.deny('Сумка полна: выбрось что-нибудь [I]');
    p.inventory.push(fixedItem('time_clock'));
    m.ped = null; m.lights = m.lights.filter(l => !l.ped);
    this.spot().state = 'collapsing';
    this.coll = this.makeCollapse(m);
    g.saveGame(); // точка невозврата: если закрыть игру сейчас, время всё равно повернётся вспять
    Sfx.play('chest'); Sfx.play('boss'); FX.addTrauma(0.8); FX.screenFlash(0.5, '#ffd84f'); Music.duck(-8, 0.8);
    FX.burst(p.x, p.y - 14, 20, ['#ffd84f', '#fff4b0', '#c9824a'], 80, 0.7, -20);
    g.toast('Получено: Часы Безвременья', RAR.legendary.color);
    g.toast('Механизм рушится! Беги к выходу!', '#ff5a5a');
    g.showBanner('Механизм рушится');
    g.hintT = 0; g.hint('collapse', 'Беги к сломанной стене! Рывок [Пробел]. Не успеешь — всё начнётся заново.');
  },
  makeCollapse(m) {
    // расстояние по мосткам от пьедестала: волна идёт к выходу
    const N = m.w * m.h, d = new Int16Array(N).fill(-1), q = [m.pedIdx];
    d[m.pedIdx] = 0;
    for (let h = 0; h < q.length; h++) {
      const i = q[h], x = i % m.w, y = (i - x) / m.w;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, j = ny * m.w + nx;
        if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || d[j] >= 0) continue;
        if (m.t[j] !== T.CK_FLOOR && m.t[j] !== T.CK_RIFT) continue;
        d[j] = d[i] + 1; q.push(j);
      }
    }
    const floors = [], max = d[m.riftIdx];
    for (let i = 0; i < N; i++) if (d[i] >= 0) floors.push(i);
    // слабые плиты осыпаются раньше волны, но не на средней линии мостков: проход есть всегда
    const weak = [];
    const trapAt = new Set(m.traps.map(t => t.y * m.w + t.x)); // на ловушках слабых плит нет: стоп-часы не должны держать над трещиной
    for (const i of floors) if (!m.spine.has(i) && !trapAt.has(i) && d[i] > 4 && Math.random() < 0.13) weak.push({ i, at: 1 + Math.random() * (CK.DELAY + d[i] / CK.SPEED - 1) * 0.85 });
    return { t: 0, d, floors, max, total: CK.DELAY + max / CK.SPEED + CK.CRACK, crk: new Float32Array(N).fill(-1), debris: [], debT: 2.4, weak };
  },
  updateCollapse(dt) {
    const g = Game, c = this.coll, m = g.map, p = g.player;
    c.t += dt;
    const front = (c.t - CK.DELAY) * CK.SPEED;
    for (const i of c.floors) if (c.crk[i] < 0 && c.d[i] <= front) c.crk[i] = c.t;
    for (const w of c.weak) if (c.t >= w.at && c.crk[w.i] < 0) c.crk[w.i] = c.t;
    let crumbled = 0;
    for (const i of c.floors) {
      if (c.crk[i] < 0 || c.t - c.crk[i] < CK.CRACK) continue;
      const id = m.t[i]; if (id !== T.CK_FLOOR && id !== T.CK_RIFT && id !== T.CK_PED) continue;
      if (i === m.riftIdx) return this.fail('time'); // выход рухнул
      dropTile(m, i % m.w, Math.floor(i / m.w)); crumbled++;
    }
    const pi = Math.floor(p.y / TILE) * m.w + Math.floor(p.x / TILE);
    if (p.rootT > 0 && c.crk[pi] >= 0) { p.rootT = 0; FX.text(p.x, p.y - 30, 'время дрогнуло', '#c08cff'); } // пол трескается — стоп-часы отпускают
    if (crumbled && g.time - this.lastCrumble > 0.12) { Sfx.play('crumble'); this.lastCrumble = g.time; FX.addTrauma(0.06); }
    if (!this.keepOnFloor()) return;
    // обломки шестерней сверху: тень растёт, потом удар
    c.debT -= dt;
    if (c.debT <= 0) {
      c.debT = rand(0.55, 0.95);
      for (let k = 0; k < 6; k++) {
        const x = p.x + p.ax * rand(10, 46) + rand(-26, 26), y = p.y + p.ay * rand(10, 46) + rand(-18, 18);
        if (tget(m, Math.floor(x / TILE), Math.floor(y / TILE)) !== T.CK_FLOOR) continue;
        c.debris.push({ x, y, t: 0, max: 0.95, R: pick([5, 6, 7]) }); break;
      }
    }
    for (const d of c.debris) {
      d.t += dt;
      if (d.hit || d.t < d.max) continue;
      d.hit = true; Sfx.play('slam'); FX.addTrauma(0.25);
      FX.burst(d.x, d.y - 2, 12, ['#c9824a', '#8b4a2b', '#5a2a1e', '#ffd84f'], 70, 0.5);
      if (dist(d.x, d.y, p.x, p.y) < 13) hurtPlayer(Math.max(8, Math.round(p.stats.maxHp * 0.18)), d.x, d.y);
      if (g.state !== 'play') return; // обломок добил — время уже поворачивается
    }
    c.debris = c.debris.filter(d => d.t < d.max + 0.35);
    if (c.t >= c.total) this.fail('time');
  },
  escape() { // успел к сломанной стене
    const g = Game, s = this.spot(), o = this.outsidePos(s), p = g.player;
    this.coll = null; s.state = 'done';
    g.enterMap(s.map, o.x, o.y); delete g.maps.clock; delete g.dropped.clock;
    p.dir = 'down'; p.iframes = 1;
    g.gainXp(120);
    Sfx.play('quest'); FX.screenFlash(0.6, '#fff4b0'); Music.duck(-10, 1.5);
    g.toast('Ты успел{|а}! Механизм рухнул за спиной.', '#ffd84f');
    g.toast('Стена больше не дрожит (+120 XP)', '#c08cff');
    g.hintT = 0; g.hint('clockuse', 'Часы Безвременья лежат в сумке [I]. Выбери их и нажми [E], чтобы перевести дату мира. Декабрь, январь или февраль — и придёт Вечная Зима.');
    g.saveGame();
  },
  // во время обрушения стрелка ведёт к выходу
  exitTarget() {
    const m = Game.map;
    if (!this.coll || !m || m.id !== 'clock') return null;
    return { map: 'clock', x: m.rift.x * TILE + 8, y: m.rift.y * TILE + 12, name: 'Выход', color: '#ff8c5a', off: 22 };
  },

  // ---------- не успел: время поворачивается вспять ----------
  fail(kind) {
    const g = Game, p = g.player;
    if (this.rw) return;
    this.rw = { t: 0, kind, fell: kind === 'fall', fx: p.x, fy: p.y, dir: p.dir, look: p.look() };
    this.coll = null;
    g.state = 'rewind'; g.hintT = 0; Music.duck(-20, 2.5); FX.addTrauma(0.6);
    Sfx.play(kind === 'fall' ? 'death' : 'boss'); Sfx.play('rewind');
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* хранилище недоступно */ } // закрыть игру сейчас уже ничего не изменит
  },
  updateRewind(dt) {
    const r = this.rw; if (!r) return;
    const before = r.t; r.t += dt;
    if (before < 4.4 && r.t >= 4.4) Sfx.play('flash');
    if (r.t >= 5.6) this.restart();
  },
  restart() { // всё заново: вступление, новая игра с тем же героем
    const g = Game, look = g.player && g.player.appearance;
    this.reset();
    if (look) g.pendingLook = look;
    g.boss = null; g.bossActive = false; g.toasts = [];
    Intro.start();
  },

  // ---------- отрисовка ----------
  drawBg(c, camX, camY, t) {
    const bg = Game.map.bg, sp = this.coll ? 1 + Math.min(4, this.coll.t * 0.25) : 1; // при обрушении механизм разгоняется
    c.fillStyle = '#07050c'; c.fillRect(0, 0, W, H);
    const fx = camX * 0.3, fy = camY * 0.3, F = bg.face;
    drawFace(c, F.x - fx, F.y - fy, F.R, 'far', t * 0.02 * sp - Math.PI / 2, t * 0.24 * sp - Math.PI / 2, '#2e2640');
    for (const gr of bg.far) { const x = gr.x - fx, y = gr.y - fy; if (x > -gr.R - 2 && y > -gr.R - 2 && x < W + gr.R + 2 && y < H + gr.R + 2) drawGear(c, gr, x, y, gr.ph + t * gr.sp * sp); }
    const nx = camX * 0.55, ny = camY * 0.55;
    for (const pd of bg.pend) { // маятники
      const x0 = pd.x - nx, a = Math.sin(t * pd.sp * Math.min(sp, 2) + pd.ph) * 0.45, x1 = x0 + Math.sin(a) * pd.len, y1 = -10 - ny * 0.2 + Math.cos(a) * pd.len;
      if (Math.max(x0, x1) < -12 || Math.min(x0, x1) > W + 12) continue;
      pxLine(c, x0, -10, x1, y1, '#3a2418', 2); pxLine(c, x0 + 1, -10, x1 + 1, y1, '#5a3a22', 1);
      c.fillStyle = '#0d0b14'; pixelCircle(c, x1, y1, 9); c.fillStyle = '#5a2a1e'; pixelCircle(c, x1, y1, 8); c.fillStyle = '#8b4a2b'; pixelCircle(c, x1 - 1, y1 - 1, 6); c.fillStyle = '#c9824a'; pixelCircle(c, x1 - 3, y1 - 3, 2);
    }
    for (const gr of bg.near) { const x = gr.x - nx, y = gr.y - ny; if (x > -gr.R - 2 && y > -gr.R - 2 && x < W + gr.R + 2 && y < H + gr.R + 2) drawGear(c, gr, x, y, gr.ph + t * gr.sp * sp); }
  },
  // сразу после тайлов карты: стена со сбоем, круг у пьедестала, трещины, падающие плиты, тени обломков
  drawFloorFx(c, camX, camY, t) {
    const g = Game, m = g.map, s = this.spot();
    if (m.id === 'clock') {
      if (!this.coll || this.coll.t < CK.DELAY) { const iv = clockInlay(), P = m.pedTile; c.drawImage(iv, Math.round(P.x * TILE + 8 - camX - iv.width / 2), Math.round(P.y * TILE + 8 - camY - iv.height / 2)); }
      const C = this.coll;
      if (C) {
        for (const i of C.floors) {
          if (C.crk[i] < 0) continue;
          const id = m.t[i]; if (id !== T.CK_FLOOR && id !== T.CK_RIFT && id !== T.CK_PED) continue;
          const x = i % m.w, y = (i - x) / m.w, sx = x * TILE - camX, sy = y * TILE - camY;
          if (sx < -16 || sy < -16 || sx > W || sy > H) continue;
          const k = clamp((C.t - C.crk[i]) / CK.CRACK, 0, 1);
          if (id !== T.CK_RIFT) drawTileImg(c, id, x, y, sx + Math.round((Math.random() - 0.5) * 2 * k), sy + Math.round((Math.random() - 0.5) * 2 * k), t);
          c.fillStyle = '#0d0b14'; // трещины расходятся от центра
          for (let n = 0; n < 1 + k * 4; n++) {
            const a = hash2(x, y, n) * 6.28, len = 3 + k * 6;
            for (let l = 0; l < len; l++) c.fillRect(Math.round(sx + 8 + Math.cos(a) * l + Math.sin(l * 1.7 + n) * 0.8), Math.round(sy + 8 + Math.sin(a) * l), 1, 1);
          }
          if (k > 0.6) { c.fillStyle = `rgba(209,60,60,${(k - 0.6) * 0.5})`; c.fillRect(sx + 1, sy + 1, 14, 14); }
        }
      }
      if (C || m.falls.length) {
        for (const f of m.falls) { // плита уходит вниз и тает
          const k = f.t / 0.7, sz = Math.max(2, Math.round(16 * (1 - k * 0.6)));
          c.globalAlpha = 1 - k; c.drawImage(TILESET[T.CK_FLOOR][0], Math.round(f.x * TILE + 8 - camX - sz / 2), Math.round(f.y * TILE + 8 - camY - sz / 2 + k * k * 30), sz, sz); c.globalAlpha = 1;
        }
        if (C) for (const d of C.debris) if (!d.hit) {
          const k = d.t / d.max;
          c.fillStyle = 'rgba(0,0,0,0.45)'; pixelCircle(c, d.x - camX, d.y - camY, 2 + k * (d.R + 2));
          if (k > 0.55 && Math.sin(t * 30) > 0) { c.fillStyle = 'rgba(255,90,90,0.8)'; pixelRing(c, d.x - camX, d.y - camY, d.R + 4); }
        }
      }
      this.drawTraps(c, m, camX, camY, t);
      const rx = m.rift.x * TILE - camX, ry = m.rift.y * TILE - camY; // сломанная стена — выход
      if (rx > -16 && ry > -16 && rx < W && ry < H) {
        const wall = TILESET[(s && s.wall) || T.CITYWALL] || TILESET[T.CWALL];
        c.drawImage(wall[0], rx, ry);
        glitchTile(c, rx, ry, t, 0.5);
      }
      return;
    }
    if (!s || s.state !== 'hidden' || s.map !== m.id) return;
    const sx = s.x * TILE - camX, sy = s.y * TILE - camY;
    if (sx > -16 && sy > -16 && sx < W && sy < H) glitchTile(c, sx, sy, t, (s.x * 0.13 + s.y * 0.07) % 1);
  },
  // ловушки на полу: с навыком «Раскрытие ловушек» видны все, без него — только сработавшие
  drawTraps(c, m, camX, camY, t) {
    const see = hasSkill('traps'), px = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    for (const sw of m.saws) { // прорезь, по которой ходит пила
      if (sw.gone) continue;
      const sx = Math.round(sw.x - camX), sy = Math.round(sw.y - camY);
      if (sw.axis === 'y') { px(sx - 1, sy - 18, 3, 36, '#0d0b14'); px(sx, sy - 17, 1, 34, '#2a2238'); } else { px(sx - 18, sy - 1, 36, 3, '#0d0b14'); px(sx - 17, sy, 34, 1, '#2a2238'); }
    }
    for (const tr of m.traps) {
      if (tr.gone) continue;
      const sx = tr.x * TILE - camX, sy = tr.y * TILE - camY;
      if (sx < -16 || sy < -16 || sx > W || sy > H) continue;
      const I = TRAP_INFO[tr.kind];
      if (tr.st === 'wind') { // щелчок: плита дрогнула — заметно всем
        if (Math.sin(t * 40) > 0) { c.fillStyle = 'rgba(255,90,90,0.35)'; c.fillRect(sx + 1, sy + 1, 14, 14); }
      }
      if (tr.st === 'up') {
        const k = clamp(tr.t / 0.12, 0, 1);
        if (tr.kind === 'spikes') for (const ox of [3, 7, 11]) for (let h = 0; h < Math.round(7 * k); h++) { px(sx + ox + Math.floor(h / 3), sy + 12 - h, Math.max(1, 3 - Math.floor(h / 2.5)), 1, h > 4 ? '#ffffff' : '#c9c4d6'); }
        else if (tr.kind === 'spring') { px(sx + 3, sy + 5 - Math.round(3 * k), 10, 2, '#ffd84f'); for (let j = 0; j < 3; j++) px(sx + 5, sy + 8 + j * 2 - Math.round(2 * k), 6, 1, '#c9824a'); }
        else { c.fillStyle = I.col; pixelRing(c, sx + 8, sy + 8, 4 + tr.t * 20); }
        continue;
      }
      if (see || tr.seen) {
        const a = see ? 0.55 + 0.35 * Math.sin(t * 4 + tr.x) : 0.5;
        c.globalAlpha = a;
        for (const [ox, oy, w, h] of [[1, 1, 4, 1], [1, 1, 1, 4], [11, 1, 4, 1], [14, 1, 1, 4], [1, 14, 4, 1], [1, 11, 1, 4], [11, 14, 4, 1], [14, 11, 1, 4]]) px(sx + ox, sy + oy, w, h, '#ff5a5a');
        if (tr.kind === 'spikes') for (const ox of [4, 8, 12]) { px(sx + ox - 1, sy + 7, 2, 2, '#0d0b14'); px(sx + ox - 1, sy + 7, 1, 1, '#c9c4d6'); }
        else if (tr.kind === 'spring') for (let j = 0; j < 3; j++) px(sx + 4, sy + 5 + j * 3, 8, 1, I.col);
        else if (tr.kind === 'loop') { c.fillStyle = I.col; for (let q = 0; q < 14; q++) { const ang = q / 16 * 6.28; c.fillRect(Math.round(sx + 8 + Math.cos(ang) * 4), Math.round(sy + 8 + Math.sin(ang) * 4), 1, 1); } px(sx + 11, sy + 4, 2, 1, I.col); }
        else if (tr.kind === 'stop') { c.fillStyle = I.col; pixelRing(c, sx + 8, sy + 8, 4); px(sx + 8, sy + 5, 1, 3, I.col); px(sx + 8, sy + 8, 2, 1, I.col); }
        else { px(sx + 4, sy + 5, 5, 1, '#0d0b14'); px(sx + 8, sy + 6, 1, 5, '#0d0b14'); px(sx + 8, sy + 10, 4, 1, '#0d0b14'); px(sx + 12, sy + 3, 1, 4, I.col); px(sx + 12, sy + 8, 1, 1, I.col); }
        c.globalAlpha = 1;
      } else if (((t * 0.2 + hash2(tr.x, tr.y, 7)) % 1) < 0.025) px(sx + 7, sy + 7, 1, 1, '#8a7f9a'); // редкий блик выдаёт ловушку внимательным
    }
  },
  // часы на пьедестале и пилы — в общий список по высоте
  addToList(list, c, camX, camY, t) {
    const m = Game.map;
    if (m.id !== 'clock') return;
    for (const sw of m.saws) if (!sw.gone && sw.cx !== undefined) list.push({ y: sw.cy + 4, d: () => { drawGear(c, { R: 7, teeth: 8, tone: 'steel' }, sw.cx - camX, sw.cy - 3 - camY, t * 14); } });
    if (!m.ped) return;
    const x = m.ped.x * TILE + 8, y = m.ped.y * TILE + 2;
    list.push({ y: m.ped.y * TILE + 12, d: () => drawIcon(c, 'clock', x - 8 - camX, y - 13 + Math.round(Math.sin(t * 2) * 1.5) - camY, 2) });
  },
  // поверх тьмы: сияние часов, искры стены, падающие обломки
  drawGlow(c, camX, camY, t) {
    const g = Game, m = g.map, s = this.spot();
    if (m.id === 'clock') {
      if (m.ped) {
        const x = m.ped.x * TILE + 8 - camX, y = m.ped.y * TILE - 5 - camY + Math.sin(t * 2) * 1.5;
        c.fillStyle = Math.sin(t * 3) > 0 ? '#fff4b0' : '#ffd84f';
        for (let k = 0; k < 4; k++) { const a = t * 1.5 + k * Math.PI / 2; c.fillRect(Math.round(x + Math.cos(a) * 11), Math.round(y + Math.sin(a) * 6), 1, 1); }
      }
      const p = g.player;
      if (p.rootT > 0) { // стоп-часы: над героем замерший циферблат
        drawFace(c, Math.round(p.x - camX), Math.round(p.y - 30 - camY), 8, 'ui', -Math.PI / 2, -Math.PI / 2 + p.rootT * 4, '#c08cff');
      }
      if (this.coll) for (const d of this.coll.debris) if (!d.hit) {
        const k = d.t / d.max;
        drawGear(c, { R: d.R, teeth: 6, tone: 'near' }, d.x - camX, d.y - 6 - (1 - k) * (1 - k) * 130 - camY, t * 8);
      }
      if (this.rw && this.rw.fell && this.rw.t < 1.1) { // герой срывается в бездну
        const k = this.rw.t / 1.1, sp = SPR.heroLooks[this.rw.look][this.rw.dir][0], sz = Math.max(2, Math.round(16 * (1 - k)));
        c.globalAlpha = 1 - k * 0.7; c.drawImage(sp.img, Math.round(this.rw.fx - camX - sz / 2), Math.round(this.rw.fy - camY - sz + k * 26), sz, sz); c.globalAlpha = 1;
      }
      return;
    }
    if (!s || s.state !== 'hidden' || s.map !== m.id) return;
    if ((t * 0.37 + (s.x * 0.13 + s.y * 0.07) % 1) % 1 < 0.1) { // во время сбоя стену видно и в темноте
      const sx = s.x * TILE - camX, sy = s.y * TILE - camY;
      for (let k = 0; k < 5; k++) { c.fillStyle = pick(['#ff4fd8', '#4fe8ff', '#ffffff']); c.fillRect(sx + randi(0, 15), sy + randi(0, 15), randi(1, 3), 1); }
    }
  },
  hidePlayer() { return Game.state === 'rewind' && this.rw && this.rw.fell; },
  // таймер обрушения
  drawHUD(u) {
    const g = Game;
    if (g.timeMark && g.state === 'play' && !this.coll && !TimeShift.spent()) { // есть отметка времени: маленькие часы под панелью героя
      const y = TouchUI.enabled ? 46 : 40;
      icon(u, 'clock', 7, y); drawText(u, 'отметка: ' + ((g.timeMark.meta && g.timeMark.meta.place) || '') + ' · возвратов ' + TimeShift.left(), 19, y + 2, 4, '#c08cff');
    }
    if (!this.coll || !g.map || g.map.id !== 'clock' || g.state !== 'play') return;
    const left = Math.max(0, this.coll.total - this.coll.t), urgent = left < 6, y = TouchUI.enabled ? 22 : 14;
    u.fillStyle = `rgba(209,60,60,${0.07 + 0.05 * Math.sin(g.time * 6)})`; // красная кайма
    u.fillRect(0, 0, W, 4); u.fillRect(0, H - 4, W, 4); u.fillRect(0, 0, 4, H); u.fillRect(W - 4, 0, 4, H);
    panel(u, W / 2 - 32, y, 64, 20, urgent ? '#ff5a5a' : '#ffd84f', 'rgba(13,11,20,0.92)');
    drawText(u, '0:' + String(Math.ceil(left)).padStart(2, '0'), W / 2, y + 2, 8, urgent && Math.sin(g.time * 12) > 0 ? '#ff5a5a' : '#fff4b0', 'center');
    drawText(u, 'БЕГИ К ВЫХОДУ', W / 2, y + 13, 4, '#ff8c5a', 'center');
  },
  // переход сквозь стену
  drawTrans(c) {
    const k = clamp(this.trans / 1.5, 0, 1);
    for (let i = 0; i < 4 + k * 16; i++) {
      const sy = Math.floor(Math.random() * H), h = 1 + Math.floor(Math.random() * 5), off = Math.round((Math.random() - 0.5) * 40 * k);
      c.drawImage(buf, 0, sy, W, h, off, sy, W, h);
    }
    for (let i = 0; i < 3; i++) { c.fillStyle = i % 2 ? `rgba(60,230,255,${0.3 * k})` : `rgba(255,60,220,${0.3 * k})`; c.fillRect(0, Math.floor(Math.random() * H), W, 1); }
    c.globalAlpha = k * 0.9; drawFace(c, W / 2, H / 2, 40, 'ui', -this.trans * 9, -this.trans * 30); c.globalAlpha = 1;
    if (k > 0.6) { c.fillStyle = `rgba(0,0,0,${(k - 0.6) / 0.4})`; c.fillRect(0, 0, W, H); }
  },
  // перемотка: кадр выцветает, полосы бегут вверх, в конце вспышка и чернота
  drawRewind(c) {
    const r = this.rw; if (!r) return;
    const t = r.t, k = clamp(t / 1.2, 0, 1);
    c.globalCompositeOperation = 'saturation'; c.fillStyle = `rgba(128,128,128,${k})`; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = `rgba(40,20,60,${0.4 * k})`; c.fillRect(0, 0, W, H);
    if (t > 0.6) {
      for (let i = 0; i < 3 + Math.floor((t - 0.6) * 5); i++) {
        const yy = Math.floor(H - ((t * 150 + i * 47) % (H + 20)));
        c.drawImage(buf, 0, yy, W, 6, Math.round(Math.sin(t * 20 + i) * 6), yy - 3, W, 6);
        c.fillStyle = 'rgba(232,228,240,0.22)'; c.fillRect(0, yy, W, 2);
      }
    }
    if (t > 4.4) {
      const f = clamp((t - 4.4) / 0.5, 0, 1);
      c.fillStyle = `rgba(255,255,255,${f})`; c.fillRect(0, 0, W, H);
      if (t > 4.9) { c.fillStyle = `rgba(0,0,0,${clamp((t - 4.9) / 0.5, 0, 1)})`; c.fillRect(0, 0, W, H); }
    }
  },
  drawRewindUI(u) {
    const r = this.rw; if (!r) return;
    const t = r.t, a = clamp((t - 0.8) / 0.6, 0, 1) * (t > 4.3 ? clamp(1 - (t - 4.3) / 0.4, 0, 1) : 1);
    if (a <= 0) return;
    u.globalAlpha = a;
    const cx = W / 2, cy = H / 2 - 22, R = 30, sp = Math.pow(Math.max(0, t - 0.8), 2) * 5; // стрелки бегут назад всё быстрее
    drawFace(u, cx, cy, R, 'ui', -sp * Math.PI / 6 - Math.PI / 2, -sp * Math.PI * 2 - Math.PI / 2);
    const why = { time: 'Механизм рухнул раньше, чем ты выбрал{ся|ась}.', fall: 'Ты сорвал{ся|ась} в бездну между шестернями.', hp: 'Обломки механизма сбили тебя с ног.', late: 'Ты покинул{|а} игру, не выбравшись из Сердца Часов.' }[r.kind];
    if (t > 1.6) drawText(u, 'ВРЕМЯ ПОВЕРНУЛОСЬ ВСПЯТЬ', W / 2, cy + R + 8, 8, '#fff4b0', 'center');
    if (t > 2.3) drawText(u, why, W / 2, cy + R + 22, 5, '#c9c4d6', 'center');
    if (t > 3) drawText(u, 'Всё начнётся заново.', W / 2, cy + R + 31, 5, '#ff8c5a', 'center');
    u.globalAlpha = 1;
  },
};

// ---------- возврат во времени: отметка, возврат к ней, возврат в настоящее ----------
// Отметка — снимок мига (как сохранение): место, здоровье, вещи, задания. «Вернуться» отменяет всё, что было после,
// и сцену можно переиграть сколько угодно. Перед возвратом запоминается «настоящее» — в него можно вернуться обратно.
// Дата мира и отправленный рекорд не откатываются.
// Возвратов за игру: 3, пружина часов у Орвина добавляет по одному, всего до 5. Кончились — до новой игры.
// Счётчик не откатывается ни возвратом, ни «В настоящее» (flags.rewindsUsed, flags.rewindsLocked, flags.clockLevel).
const TimeShift = {
  sh: null, BASE: 3, CAP: 5,
  max() { return Math.min(this.CAP, this.BASE + ((Game.flags && Game.flags.clockLevel) || 0)); },
  left() { return Math.max(0, this.max() - ((Game.flags && Game.flags.rewindsUsed) || 0)); },
  spent() { return !!(Game.flags && Game.flags.rewindsLocked); },
  place() { const g = Game; return (REGIONS[g.region] && REGIONS[g.region].name) || (g.map && g.map.name) || ''; },
  stamp() { const d = JSON.parse(JSON.stringify(Game.snapshot())); d.meta = { place: this.place(), time: Game.playTime }; return d; },
  blocked() { return Game.map && (isSecretMap(Game.map.id) || Game.map.id === 'slime' || Game.flags.clockBroken); }, // у слизней — только «Домой», сломанные — ничего
  mark() {
    const g = Game;
    if (g.flags.clockBroken) return g.player.deny('Часы сломаны');
    if (this.blocked()) return g.player.deny('Здесь время не держит отметок');
    if (this.spent()) return g.player.deny('Возвраты исчерпаны — отметка уже не поможет');
    g.timeMark = this.stamp();
    Sfx.play('clockset'); FX.screenFlash(0.25, '#c08cff');
    g.toast('Миг отмечен: ' + g.timeMark.meta.place, '#c08cff');
    g.state = 'play'; g.saveGame();
  },
  back() {
    const g = Game;
    if (this.spent() || this.left() <= 0) return g.player.deny('Возвраты исчерпаны — до новой игры');
    if (!g.timeMark) return g.player.deny('Сначала отметь миг');
    if (this.blocked()) return g.player.deny('Отсюда время не повернуть');
    g.timePresent = this.stamp(); // настоящее — чтобы было куда вернуться
    g.flags.rewindsUsed = (g.flags.rewindsUsed || 0) + 1;
    if (this.left() <= 0) g.flags.rewindsLocked = true; // последний: больше часы назад не повернут
    this.start(-1, g.timeMark);
  },
  forward() {
    const g = Game;
    if (!g.timePresent) return g.player.deny('Ты и так в настоящем');
    if (this.blocked()) return g.player.deny('Отсюда время не повернуть');
    this.start(1, g.timePresent);
  },
  start(dir, target) {
    this.sh = { t: 0, dir, target, done: false };
    Game.state = 'timeshift'; Music.duck(-14, 1.5);
    Sfx.play(dir < 0 ? 'rewind' : 'clockset');
  },
  update(dt) {
    const g = Game, sh = this.sh; if (!sh) { g.state = 'play'; return; }
    sh.t += dt;
    if (!sh.done && sh.t >= 0.75) {
      sh.done = true;
      // дата мира, рекорд и счётчик возвратов не откатываются
      const keep = { dateShift: g.flags.dateShift || 0, scoreSent: !!g.flags.scoreSent, used: g.flags.rewindsUsed || 0, locked: !!g.flags.rewindsLocked, lv: g.flags.clockLevel || 0, path: g.flags.clockPath || null, winter: !!g.flags.clockWinter, tower: g.flags.tower || null };
      g.loadGame(sh.target);
      g.flags.dateShift = keep.dateShift; g.flags.scoreSent = g.flags.scoreSent || keep.scoreSent;
      g.flags.rewindsUsed = keep.used; g.flags.clockLevel = Math.max(keep.lv, g.flags.clockLevel || 0); g.flags.rewindsLocked = keep.locked || this.left() <= 0;
      if (keep.path) g.flags.clockPath = keep.path; if (keep.winter) g.flags.clockWinter = true; if (keep.tower) g.flags.tower = keep.tower; // выбор пути — навсегда, возврат его не отменит
      applyWinterOverworld(g.maps.over);
      if (sh.dir > 0) g.timePresent = null;
      g.state = 'timeshift';
      g.toast(sh.dir < 0 ? 'Время вернулось к отметке: ' + ((g.timeMark && g.timeMark.meta && g.timeMark.meta.place) || '') : 'Ты снова в настоящем', '#c08cff');
      if (sh.dir < 0) g.toast(this.spent() ? 'Это был последний возврат. Больше часы назад не повернут' : 'Возвратов осталось: ' + this.left() + ' из ' + this.max(), this.spent() ? '#ff8c5a' : '#c08cff');
    }
    if (sh.t >= 1.5) { this.sh = null; g.state = 'play'; g.saveGame(); }
  },
  // кадр выцветает, полосы бегут (назад — вверх, в настоящее — вниз), в центре циферблат
  draw(c) {
    const sh = this.sh; if (!sh) return;
    const k = sh.t < 0.75 ? sh.t / 0.75 : Math.max(0, (1.5 - sh.t) / 0.75);
    c.globalCompositeOperation = 'saturation'; c.fillStyle = `rgba(128,128,128,${k})`; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = `rgba(58,30,90,${0.35 * k})`; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 2 + Math.floor(k * 6); i++) {
      const v = (sh.t * 180 + i * 41) % (H + 20), yy = Math.floor(sh.dir < 0 ? H - v : v - 20);
      c.drawImage(buf, 0, yy, W, 5, Math.round(Math.sin(sh.t * 18 + i) * 5 * k), yy - 2, W, 5);
      c.fillStyle = `rgba(232,228,240,${0.25 * k})`; c.fillRect(0, yy, W, 1);
    }
    c.globalAlpha = k; drawFace(c, W / 2, H / 2, 24, 'ui', sh.dir * sh.t * 5 - Math.PI / 2, sh.dir * sh.t * 24 - Math.PI / 2, '#c08cff'); c.globalAlpha = 1;
    if (sh.t > 0.6 && sh.t < 0.9) { c.fillStyle = `rgba(255,255,255,${1 - Math.abs(sh.t - 0.75) / 0.15})`; c.fillRect(0, 0, W, H); }
  },
};

// ---------- экран часов: дата мира и возврат во времени ----------
const ClockUI = {
  day: 1, month: 0, field: 1, ret: 'play', t: 0, spin: 0, tab: 0,
  open(ret = 'play') {
    const d = gameDate();
    Object.assign(this, { day: d.getDate(), month: d.getMonth(), field: 1, ret, t: 0, spin: 0 });
    const f = Game.flags; if (this.tab >= this.tabs().length || (!f.clockPath && !f.clockWinter)) this.tab = 0; // ничего ещё не выбрано — сначала выбор
    if (!this.canPick(this.pathSel)) this.pathSel = [0, 1, 2].find(i => this.canPick(i)) ?? 0;
    Game.state = 'clock'; Sfx.play(Game.flags.clockBroken ? 'deny' : 'tock');
  },
  hasDrop() { return Game.player.inventory.some(i => i.relic === 'emerald'); },
  inSlime() { return Game.map && Game.map.id === 'slime'; },
  // вкладки: путь, возврат (у слизней — «Домой»), «Дата» (Зима — обычная функция) и вкладка пути, выбранного навсегда
  tabs() {
    const f = Game.flags, p = f.clockPath, out = ['ПУТЬ', this.inSlime() ? 'ДОМОЙ' : 'ВОЗВРАТ'];
    if (f.clockWinter) out.push('ДАТА');
    if (p === 'slime' && !(f.emerald && f.emerald.set)) out.push('КАПЛЯ');
    if (p === 'tower') out.push('МАРШРУТ');
    return out;
  },
  tabIndex(name) { return Math.max(0, this.tabs().indexOf(name)); },
  pathSel: 0, pathArm: 0,
  // три пути: что нужно, чтобы выбрать
  paths() {
    const f = Game.flags, n = typeof Emerald !== 'undefined' ? Emerald.count() : 0, lv = f.clockLevel || 0;
    return [
      { id: 'winter', name: 'Вечная Зима', col: '#9cd1ff', icon: 'winter', need: 'ничего', ok: true, desc: 'Обычные часы: перевод даты, зимой — Вечная Зима. Другие пути не закроются.' },
      { id: 'slime', name: 'Мир Слизней', col: '#8fd14f', icon: 'em_drop', need: `осколки Капли ${Math.min(n, 6)}/6`, ok: n >= 6, desc: 'Вставь Изумрудную Каплю в часы — слизни построят портал. Домой — лишь однажды.' },
      { id: 'tower', name: 'Часовая башня', col: '#ffd84f', icon: 'clock', need: `пружина часов ${Math.min(lv, 2)}/2`, ok: lv >= 2, desc: 'Тропа к тайной двери. Внутри — испытания и Смотритель.' },
    ];
  },
  // можно ли ещё взять карточку: Зиму — пока не взята (в любой момент), Слизней или Башню — пока не выбран ни один из них
  canPick(i) {
    const f = Game.flags, p = this.paths()[i]; if (!p) return false;
    return p.id === 'winter' ? !f.clockWinter : !f.clockPath;
  },
  choosePath(id) {
    const g = Game, f = g.flags;
    this.pathArm = 0;
    Sfx.play('clockset'); Sfx.play('level'); FX.screenFlash(0.45, { winter: '#9cd1ff', slime: '#8fd14f', tower: '#ffd84f' }[id]); Music.duck(-8, 1);
    const P = this.paths().find(x => x.id === id);
    if (id === 'winter') { // обычная функция часов: ничего не закрывает, выбор пути остаётся
      f.clockWinter = true;
      g.toast(f.clockPath ? 'Часы научились переводить дату' : 'Часы научились переводить дату. Мир Слизней и Часовая башня ещё ждут выбора', P.col);
      g.hint('pathwinter', 'Теперь Часы переводят дату мира — вкладка «Дата». Декабрь, январь, февраль — зима. Вкладка «Путь» осталась: Мир Слизней или Часовую башню можно выбрать потом.');
      this.tab = this.tabIndex('ДАТА'); g.saveGame(); return;
    }
    f.clockPath = id;
    g.toast('Путь выбран: ' + P.name + '. Другой путь закрыт навсегда', P.col);
    if (id !== 'slime' && g.quests.q_emerald && g.quests.q_emerald.state === 'active') { g.quests.q_emerald.state = 'closed'; if (typeof Emerald !== 'undefined') Emerald.list = []; }
    if (id === 'slime') g.hint('pathslime', 'Вкладка «Капля»: вставь Изумрудную Каплю в часы. Если Капли ещё нет — Хранитель гробниц сам тебя найдёт.');
    if (id === 'tower') ClockTower.activateRoute();
    this.tab = this.tabIndex(id === 'slime' ? 'КАПЛЯ' : 'МАРШРУТ');
    g.saveGame();
  },
  close() { Game.state = this.ret === 'inventory' ? 'inventory' : 'play'; Sfx.play('select'); },
  change(f, dv) {
    if (f === 1) { this.month = (this.month + dv + 12) % 12; this.day = Math.min(this.day, daysIn(this.month)); this.spin += dv * 2; }
    else { const n = daysIn(this.month); this.day = ((this.day - 1 + dv) % n + n) % n + 1; this.spin += dv * 0.4; }
    Sfx.play(dv > 0 ? 'tick' : 'tock');
  },
  update(dt) {
    this.t += dt; this.spin *= Math.exp(-4 * dt);
    const z = clickedZone();
    if (tap('back') || tap('inv') || z === 'ckclose') return this.close();
    if (Game.flags.clockBroken) { if (tap('confirm')) this.close(); return; } // сломанные часы ничего не умеют
    const nt = this.tabs().length;
    if (Input.hit(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'KeyQ']) || (z && z.startsWith('cktab:'))) { // вкладки
      this.tab = z && z.startsWith('cktab:') ? +z.split(':')[1] : Input.hit(['Digit1']) ? 0 : Input.hit(['Digit2']) ? 1 : Input.hit(['Digit3']) ? 2 : Input.hit(['Digit4']) ? 3 : (this.tab + 1) % nt;
      this.tab = Math.min(this.tab, nt - 1); Sfx.play('select'); return;
    }
    const name = this.tabs()[this.tab];
    if (name === 'ПУТЬ') return this.updatePath(z);
    if (name === 'КАПЛЯ') { if ((Input.hit(['KeyE', 'Enter', 'Space']) || z === 'dropins') && this.hasDrop()) DropGame.open(); return; }
    if (name === 'МАРШРУТ') return;
    if (name === 'ДОМОЙ') { if (Input.hit(['KeyR', 'KeyE', 'Enter']) || z === 'tmhome') SlimeStory.askHome(); return; }
    if (name === 'ВОЗВРАТ') {
      if (Input.hit(['KeyE', 'Enter', 'Space']) || z === 'tmmark') return TimeShift.mark();
      if (Input.hit(['KeyR']) || z === 'tmback') return TimeShift.back();
      if (Input.hit(['KeyF']) || z === 'tmnow') return TimeShift.forward();
      return;
    }
    if (tap('left') || tap('right')) { this.field = 1 - this.field; Sfx.play('select'); }
    if (z && z.startsWith('ck:')) { const [, f, sg] = z.split(':'); this.field = +f; if (sg) this.change(+f, sg === '+' ? 1 : -1); else Sfx.play('select'); }
    if (tap('up')) this.change(this.field, 1);
    if (tap('down')) this.change(this.field, -1);
    if (Input.hit(['KeyR']) || z === 'ckreal') return this.apply(true);
    if (Input.hit(['KeyE', 'Enter', 'Space']) || z === 'ckok') return this.apply(false);
  },
  updatePath(z) {
    this.pathArm = Math.max(0, this.pathArm - 1 / 60);
    const f = Game.flags; if (f.clockPath && f.clockWinter) return; // всё уже выбрано
    const P = this.paths();
    if (tap('left')) { this.pathSel = (this.pathSel + 2) % 3; this.pathArm = 0; Sfx.play('select'); }
    if (tap('right')) { this.pathSel = (this.pathSel + 1) % 3; this.pathArm = 0; Sfx.play('select'); }
    if (z && z.startsWith('ckpath:')) { const i = +z.split(':')[1]; if (i !== this.pathSel) { this.pathSel = i; this.pathArm = 0; Sfx.play('select'); return; } }
    if (!(Input.hit(['KeyE', 'Enter', 'Space']) || (z && z.startsWith('ckpath:')) || z === 'ckchoose')) return;
    const p = P[this.pathSel];
    if (!this.canPick(this.pathSel)) return Game.player.deny(p.id === 'winter' ? 'Часы уже переводят дату' : f.clockPath === p.id ? 'Этот путь уже выбран' : 'Этот путь закрыт навсегда');
    if (p.id === 'winter') return this.choosePath('winter'); // обычная функция — без подтверждения, ничего не закрывает
    if (!p.ok) return Game.player.deny('Нужно: ' + p.need);
    if (this.pathArm > 0) return this.choosePath(p.id);
    this.pathArm = 4; Sfx.play('deny');
  },
  apply(real) {
    const g = Game, was = isWinter();
    if (real) g.flags.dateShift = 0;
    else {
      const now = new Date(), tgt = new Date(now.getFullYear(), this.month, this.day, now.getHours(), now.getMinutes(), now.getSeconds());
      g.flags.dateShift = tgt.getTime() - now.getTime();
    }
    Sfx.play('clockset'); FX.screenFlash(0.35, '#fff4b0');
    g.toast((real ? 'Настоящее время вернулось: ' : 'Время переведено: ') + dateText(gameDate()), '#ffd84f');
    this.onDateChanged(was);
    g.state = 'play'; g.saveGame();
  },
  onDateChanged(was) {
    const g = Game, now = isWinter(), m = g.maps.over;
    applyWinterOverworld(m);
    if (g.map === m) { // озеро оттаяло под ногами — на берег
      const p = g.player;
      if (boxSolid(m, p.x - p.hw, p.y - p.hh, p.x + p.hw, p.y + p.hh, true)) { const q = nearestWalkable(m, Math.floor(p.x / TILE), Math.floor(p.y / TILE)); p.x = q.x; p.y = q.y; }
    }
    for (const id in WorldMap.cache) WorldMap.cache[id].dirty = true;
    if (now && !was) { g.toast('Пришла зима! Озеро у хижины охотника замёрзло', '#9cd1ff'); FX.screenFlash(0.4, '#e8f6ff'); }
    else if (!now && was) g.toast('Зима отступила: озеро оттаяло', '#8fd14f');
  },
  draw(u) {
    const T_ = TouchUI.enabled, k = lbl => (T_ ? lbl.replace(/^\[[^\]]+\] /, '') : lbl), t = Game.time, g = Game;
    u.fillStyle = 'rgba(7,5,12,0.72)'; u.fillRect(0, 0, W, H);
    const x0 = 34, y0 = 16, w = 252, h = 148, tabs = this.tabs(), TC = ['#ffd84f', '#c08cff', '#8fd14f'];
    if (this.tab >= tabs.length) this.tab = 0;
    if (g.flags.clockBroken) return this.drawBroken(u, x0, y0, w, h, k);
    const TCN = { 'ПУТЬ': '#fff4b0', 'ВОЗВРАТ': '#c08cff', 'ДОМОЙ': '#8fd14f', 'ДАТА': '#9cd1ff', 'КАПЛЯ': '#8fd14f', 'МАРШРУТ': '#ffd84f' }, tcol = i => TCN[tabs[i]] || TC[i];
    panel(u, x0, y0, w, h, tcol(this.tab), 'rgba(13,11,20,0.97)');
    drawText(u, 'ЧАСЫ БЕЗВРЕМЕНЬЯ', x0 + 8, y0 + 6, tabs.length > 3 ? 5 : tabs.length > 2 ? 6 : 7, '#fff4b0');
    tabs.forEach((nm, i) => { // вкладки
      const bw = tabs.length > 3 ? 37 : tabs.length > 2 ? 40 : 48, gp = tabs.length > 3 ? 2 : 3, bx = x0 + w - 6 - (tabs.length - i) * (bw + gp), on = this.tab === i;
      zone('cktab:' + i, bx, y0 + 4, bw, 11);
      panel(u, bx, y0 + 4, bw, 11, on ? tcol(i) : '#2a2238', on ? 'rgba(58,48,80,0.98)' : 'rgba(20,16,32,0.95)');
      drawText(u, (T_ ? '' : (i + 1) + ' ') + nm, bx + bw / 2, y0 + 7, 4, on ? '#fff4b0' : '#5a5a6a', 'center');
    });
    divider(u, x0 + 8, y0 + 18, w - 16, '#4a3f5c');
    const cx = x0 + 46, cy = y0 + 64, R = 32;
    const name = tabs[this.tab];
    if (name === 'ПУТЬ') return this.drawPath(u, x0, y0, w, h, k, t);
    if (name === 'КАПЛЯ') return this.drawDrop(u, x0, y0, w, h, cx, cy, R, k, t);
    if (name === 'МАРШРУТ') return this.drawRoute(u, x0, y0, w, h, cx, cy, R, k, t);
    if (name === 'ДОМОЙ') return this.drawHome(u, x0, y0, w, h, cx, cy, R, k, t);
    if (name === 'ВОЗВРАТ') return this.drawBack(u, x0, y0, w, h, cx, cy, R, k, t);
    // циферблат-календарь: короткая стрелка — месяц (12 месяцев на 12 делениях), длинная — день
    const aH = (this.month + (this.day - 1) / daysIn(this.month)) / 12 * Math.PI * 2 - Math.PI / 2 + this.spin * 0.5;
    const aM = (this.day - 1) / daysIn(this.month) * Math.PI * 2 - Math.PI / 2 + this.spin * 2;
    drawFace(u, cx, cy, R, 'ui', aH, aM);
    drawText(u, 'месяц и день', cx, cy + R + 5, 4, '#8a7f9a', 'center');
    const fx = x0 + 96, fy = y0 + 36;
    drawText(u, 'Дата в мире', fx, y0 + 24, 4, '#8a7f9a');
    const field = (f, x, wd, label, size) => {
      const sel = this.field === f;
      zone(`ck:${f}`, x, fy, wd, 22);
      panel(u, x, fy, wd, 22, sel ? '#fff4b0' : '#4a3f5c', sel ? 'rgba(58,48,80,0.98)' : 'rgba(20,16,32,0.95)');
      drawText(u, label, x + wd / 2, fy + (size === 8 ? 7 : 8), size, sel ? '#fff4b0' : '#c9c4d6', 'center');
      for (const [sg, yy, dir] of [['+', fy - 9, -1], ['-', fy + 24, 1]]) { // стрелки над и под полем
        zone(`ck:${f}:${sg}`, x + wd / 2 - 8, yy, 16, 8);
        const ax = Math.round(x + wd / 2), ay = yy + (dir < 0 ? 5 : 2), col = sel ? '#ffd84f' : '#8a7f9a';
        u.fillStyle = col; for (let q = 0; q < 3; q++) u.fillRect(ax - q, ay + dir * -q, q * 2 + 1, 1);
      }
    };
    field(0, fx, 34, String(this.day), 8);
    field(1, fx + 40, 104, MONTHS_GEN[this.month], 6);
    const [sn, sc] = seasonOf(this.month), winter = sn === 'Зима';
    drawText(u, winter ? 'Зима · откроется Вечная Зима' : sn, fx, fy + 36, 5, sc);
    drawText(u, 'Сейчас в мире: ' + dateText(gameDate()), fx, fy + 47, 4, '#c9c4d6');
    drawText(u, 'Декабрь, январь, февраль — зима', fx, fy + 56, 4, '#8a7f9a');
    if (!T_) drawText(u, '[A/D] поле · [W/S] изменить', fx, fy + 65, 4, '#5a5a6a');
    if (winter && Math.sin(t * 3) > 0.6) { u.fillStyle = '#e8f6ff'; u.fillRect(Math.round(cx + Math.cos(t * 2) * (R + 3)), Math.round(cy + Math.sin(t * 2) * (R + 3)), 1, 1); }
    const by = y0 + h - 16;
    uiButton(u, 'ckok', x0 + 8, by, 96, 11, k('[E] Перевести время'), '#ffd84f', true, 4);
    uiButton(u, 'ckreal', x0 + 110, by, 82, 11, k('[R] Настоящее время'), '#9cd1ff', !!g.flags.dateShift, 4);
    uiButton(u, 'ckclose', x0 + 198, by, 48, 11, k('[Esc] Назад'), '#8a7f9a', true, 4);
  },
  // вкладка «Путь»: три карточки, выбор один раз навсегда
  drawPath(u, x0, y0, w, h, k, t) {
    const f = Game.flags, chosen = f.clockPath, P = this.paths(), cw = 76, ch = 92, gap = 6, sx = x0 + Math.round((w - (cw * 3 + gap * 2)) / 2), sy = y0 + 24;
    P.forEach((p, i) => {
      const isCh = p.id === 'winter' ? !!f.clockWinter : chosen === p.id, closed = p.id !== 'winter' && chosen && !isCh;
      const x = sx + i * (cw + gap), sel = i === this.pathSel && !isCh && !closed;
      zone('ckpath:' + i, x, sy, cw, ch);
      panel(u, x, sy, cw, ch, isCh ? p.col : sel ? '#fff4b0' : closed ? '#2a2238' : '#4a3f5c', isCh ? 'rgba(40,34,20,0.98)' : sel ? 'rgba(46,38,60,0.98)' : 'rgba(18,14,28,0.95)');
      u.globalAlpha = closed ? 0.35 : 1;
      const ix = x + cw / 2 - 8, iy = sy + 6;
      if (p.icon === 'winter') { u.fillStyle = '#9cd1ff'; for (let a = 0; a < 6; a++) { const an = a / 6 * Math.PI * 2; for (let r = 1; r < 8; r++) u.fillRect(Math.round(ix + 8 + Math.cos(an) * r), Math.round(iy + 8 + Math.sin(an) * r), 1, 1); } u.fillStyle = '#ffffff'; u.fillRect(ix + 7, iy + 7, 2, 2); }
      else if (HD.i16[p.icon]) u.drawImage(HD.i16[p.icon].img, ix, iy);
      wrapText(u, p.name, cw - 8, 5).forEach((l, j) => drawText(u, l, x + cw / 2, sy + 26 + j * 7, 5, closed ? '#5a5a6a' : p.col, 'center'));
      u.globalAlpha = 1;
      if (isCh) drawText(u, 'ВЫБРАН', x + cw / 2, sy + 42, 4, p.col, 'center');
      else if (closed) drawText(u, 'ЗАКРЫТ', x + cw / 2, sy + 42, 4, '#8a7f9a', 'center');
      else drawText(u, 'нужно:', x + cw / 2, sy + 42, 4, '#8a7f9a', 'center');
      u.globalAlpha = closed ? 0.35 : 1;
      drawText(u, p.need, x + cw / 2, sy + 49, 4, p.ok ? '#8fd14f' : '#ff8c5a', 'center');
      wrapText(u, p.desc, cw - 8, 4).slice(0, 5).forEach((l, j) => drawText(u, l, x + 4, sy + 58 + j * 6, 4, '#c9c4d6'));
      u.globalAlpha = 1;
    });
    const by = y0 + h - 16;
    const p = P[this.pathSel], can = this.canPick(this.pathSel), armed = this.pathArm > 0 && p.id !== 'winter';
    if (can) {
      const note = p.id === 'winter' ? 'Зима — обычная функция часов: выбор пути останется.' : armed ? 'Нажми ещё раз: другой путь закроется навсегда!' : 'Мир Слизней или Часовая башня — только один, навсегда.';
      drawText(u, note, x0 + w / 2, by - 8, 4, armed ? (Math.sin(t * 8) > 0 ? '#ffd84f' : '#ff8c5a') : '#8a7f9a', 'center');
      uiButton(u, 'ckchoose', x0 + 8, by, 120, 11, k((armed ? '[E] Да, выбрать: ' : '[E] Выбрать: ') + p.name), p.ok ? p.col : '#4a3f5c', p.ok, 4);
    } else drawText(u, chosen && f.clockWinter ? 'Всё выбрано. Вкладки — справа.' : chosen ? 'Путь выбран навсегда. Зиму можно взять в любой момент.' : 'Часы уже переводят дату. Выбери Мир Слизней или Башню.', x0 + 10, by + 2, 4, '#8a7f9a');
    uiButton(u, 'ckclose', x0 + 198, by, 48, 11, k('[Esc] Назад'), '#8a7f9a', true, 4);
  },
  // вкладка «Маршрут»: куда ведёт тропа к Часовой башне
  drawRoute(u, x0, y0, w, h, cx, cy, R, k, t) {
    const f = Game.flags, tw = f.tower || {}, s = tw.site;
    drawFace(u, cx, cy, R, 'ui', t * 0.4 - Math.PI / 2, Math.atan2(1, 1) + Math.sin(t * 2) * 0.1, '#ffd84f'); // стрелка смотрит на юго-восток, на край мира
    drawText(u, 'стрелка ведёт', cx, cy + R + 5, 4, '#8a7f9a', 'center');
    const fx = x0 + 96;
    drawText(u, 'Часовая башня', fx, y0 + 24, 5, '#ffd84f');
    const lines = tw.done ? 'Ты поднял{ся|ась} на вершину и остановил{|а} Смотрителя Времени. Дверь башни открыта для тебя всегда.'
      : 'По поверхности мира светится золотая тропа: она ведёт от тебя к тайной двери в самом углу мира, на юго-востоке. На карте мира [M] дверь отмечена целью. Внутри — этажи испытаний: маятники, шестерни, стрелки, заводные стражи. Наверху ждёт Смотритель Времени.';
    wrapText(u, lines, 144, 4).forEach((l, i) => drawText(u, l, fx, y0 + 35 + i * 6, 4, '#c9c4d6'));
    if (s) drawText(u, `Дверь: клетка ${s.x}, ${s.y}`, fx, y0 + 108, 4, '#8a7f9a');
    uiButton(u, 'ckclose', x0 + 198, y0 + h - 16, 48, 11, k('[Esc] Назад'), '#8a7f9a', true, 4);
  },
  // вкладка «Капля»: вставить Изумрудную Каплю (мини-игра DropGame в js/slimestory.js)
  drawDrop(u, x0, y0, w, h, cx, cy, R, k, t) {
    drawFace(u, cx, cy, R, 'ui', t * 0.3 - Math.PI / 2, t * 2 - Math.PI / 2, '#8fd14f');
    const ic = HD.i16.em_drop, has = this.hasDrop(); if (ic && has) u.drawImage(ic.img, cx - 8, cy - R - 14 + Math.round(Math.sin(t * 3)));
    drawText(u, 'гнездо для Капли', cx, cy + R + 5, 4, '#8a7f9a', 'center');
    const fx = x0 + 96;
    drawText(u, 'Изумрудная Капля', fx, y0 + 24, 5, '#8fd14f');
    wrapText(u, 'В корпусе часов есть гнездо. Капля пройдёт к нему сквозь три вращающихся кольца — вставляй её, когда вырез кольца окажется прямо под ней. Промахнёшься — Капля выскочит, и придётся заново.', 144, 4).forEach((l, i) => drawText(u, l, fx, y0 + 36 + i * 6, 4, '#c9c4d6'));
    const n = typeof Emerald !== 'undefined' ? Emerald.count() : 0;
    const note = has ? 'Что будет дальше — не знает никто.' : n >= 6 ? 'Капли пока нет. Осколки собраны — Хранитель гробниц сам тебя найдёт.' : `Капли пока нет: собери осколки (${n}/6) — Хранитель гробниц сам тебя найдёт.`;
    wrapText(u, note, 144, 4).forEach((l, i) => drawText(u, l, fx, y0 + 94 + i * 6, 4, has ? '#8a7f9a' : '#ff8c5a'));
    const by = y0 + h - 16;
    uiButton(u, 'dropins', x0 + 8, by, 110, 11, k('[E] Вставить Каплю'), '#8fd14f', has, 4);
    uiButton(u, 'ckclose', x0 + 198, by, 48, 11, k('[Esc] Назад'), '#8a7f9a', true, 4);
  },
  // вкладка «Домой» в Мире Слизней: единственный возврат, после него мир закроется
  drawHome(u, x0, y0, w, h, cx, cy, R, k, t) {
    const g = Game, armed = SlimeStory.armT > 0;
    drawFace(u, cx, cy, R, 'ui', -t * 0.5 - Math.PI / 2, -t * 3 - Math.PI / 2, '#8fd14f');
    drawText(u, 'один возврат', cx, cy + R + 5, 4, '#8fd14f', 'center');
    const fx = x0 + 96;
    drawText(u, 'Вернуться домой', fx, y0 + 24, 5, '#8fd14f');
    wrapText(u, 'Капля даёт часам один-единственный возврат: время откатится к мигу, когда портала ещё не было, и ты окажешься в Шепчущем лесу. Вещи и опыт останутся с тобой.', 144, 4).forEach((l, i) => drawText(u, l, fx, y0 + 35 + i * 6, 4, '#c9c4d6'));
    wrapText(u, 'Мир Слизней закроется навсегда, а часы этого не выдержат. Всё, что не успел{|а} здесь, останется здесь.', 144, 4).forEach((l, i) => drawText(u, l, fx, y0 + 72 + i * 6, 4, '#ff8c5a'));
    if (armed) drawText(u, 'Нажми ещё раз, чтобы вернуться', fx, y0 + 100, 4, Math.sin(t * 8) > 0 ? '#ffd84f' : '#ff8c5a');
    const by = y0 + h - 16;
    uiButton(u, 'tmhome', x0 + 8, by, 110, 11, k(armed ? '[R] Да, домой' : '[R] Вернуться домой'), armed ? '#ff8c5a' : '#8fd14f', SlimeStory.canGoHome(), 4);
    uiButton(u, 'ckclose', x0 + 198, by, 48, 11, k('[Esc] Назад'), '#8a7f9a', true, 4);
  },
  // сломанные часы: стрелки замерли, стекло в трещинах
  drawBroken(u, x0, y0, w, h, k) {
    panel(u, x0, y0, w, h, '#5a5a6a', 'rgba(13,11,20,0.97)');
    drawText(u, 'ЧАСЫ БЕЗВРЕМЕНЬЯ', x0 + 8, y0 + 6, 7, '#8a7f9a');
    divider(u, x0 + 8, y0 + 18, w - 16, '#3a3050');
    const cx = x0 + 46, cy = y0 + 64, R = 32;
    drawFace(u, cx, cy, R, 'broken', -Math.PI / 2 + 0.6, -Math.PI / 2 + 2.2, '#5a5a6a');
    u.fillStyle = '#e8e4f0';
    for (const [a, len] of [[0.3, 30], [1.5, 22], [2.7, 28], [3.8, 18], [5.0, 26]]) for (let r = 3; r < len; r++) u.fillRect(Math.round(cx + Math.cos(a + Math.sin(r * 0.6) * 0.12) * r), Math.round(cy + Math.sin(a + Math.sin(r * 0.6) * 0.12) * r), 1, 1);
    drawText(u, 'стрелки замерли', cx, cy + R + 5, 4, '#5a5a6a', 'center');
    const fx = x0 + 96;
    drawText(u, 'Часы сломаны', fx, y0 + 24, 5, '#ff8c5a');
    wrapText(u, 'Они треснули, когда вернули тебя домой из Мира Слизней. Дату мира больше не перевести, время не повернуть.', 144, 4).forEach((l, i) => drawText(u, l, fx, y0 + 36 + i * 6, 4, '#c9c4d6'));
    drawText(u, 'Сейчас в мире: ' + dateText(gameDate()), fx, y0 + 70, 4, '#8a7f9a');
    uiButton(u, 'ckclose', x0 + 198, y0 + h - 16, 48, 11, k('[Esc] Назад'), '#8a7f9a', true, 4);
  },
  drawBack(u, x0, y0, w, h, cx, cy, R, k, t) {
    const g = Game, M = g.timeMark, P = g.timePresent, blocked = TimeShift.blocked();
    drawFace(u, cx, cy, R, 'ui', -t * 0.5 - Math.PI / 2, -t * 3 - Math.PI / 2, '#c08cff'); // стрелки идут назад
    drawText(u, 'время назад', cx, cy + R + 5, 4, '#8a7f9a', 'center');
    const fx = x0 + 96, ago = s => { const m = Math.max(0, Math.floor(s / 60)); return m < 1 ? 'только что' : m + ' мин назад'; };
    drawText(u, 'Отметка времени', fx, y0 + 24, 5, '#c08cff');
    if (M) {
      drawText(u, 'Место: ' + ((M.meta && M.meta.place) || '—'), fx, y0 + 35, 4, '#e8e4f0');
      drawText(u, 'Отмечено: ' + ago(g.playTime - ((M.meta && M.meta.time) || 0)), fx, y0 + 43, 4, '#c9c4d6');
    } else drawText(u, 'Отметки пока нет', fx, y0 + 35, 4, '#8a7f9a');
    if (P) drawText(u, 'Настоящее ждёт: ' + ((P.meta && P.meta.place) || ''), fx, y0 + 51, 4, '#9cd1ff');
    const TS = TimeShift, left = TS.left(), spent = TS.spent() || left <= 0;
    drawText(u, spent ? 'Возвраты исчерпаны' : 'Возвратов осталось: ' + left + ' из ' + TS.max(), fx, y0 + 60, 5, spent ? '#ff5a5a' : left === 1 ? '#ff8c5a' : '#c08cff');
    const help = blocked ? 'В этом месте время не слушается часов.'
      : spent ? 'Повернуть время назад можно будет только в новой игре. «В настоящее» ещё работает, если ты ушёл назад.'
        : 'Отметка запоминает миг: место, здоровье, вещи, задания. «Вернуться» отменяет всё, что было после, «В настоящее» вернёт обратно. За игру ' + TS.BASE + ' возврата, пружина часов у Орвина даёт до ' + TS.CAP + '. Кончатся — только новая игра.';
    wrapText(u, help, 144, 4).forEach((l, i) => drawText(u, l, fx, y0 + 71 + i * 6, 4, blocked || spent ? '#ff8c5a' : '#8a7f9a'));
    // песочные часы под циферблатом: полные — возвраты есть, тёмные — потрачены, пунктир — можно добавить пружиной
    const used = (g.flags.rewindsUsed || 0), mx = TS.max();
    for (let i = 0; i < TS.CAP; i++) {
      const hx = Math.round(cx - 22 + i * 10), hy = cy + R + 14, col = i >= mx ? null : i < mx - Math.min(mx, used) ? '#c08cff' : '#4a3f5c';
      u.fillStyle = '#0d0b14'; u.fillRect(hx - 3, hy, 7, 9);
      u.fillStyle = col || '#2a2238'; u.fillRect(hx - 2, hy + 1, 5, 1); u.fillRect(hx - 2, hy + 7, 5, 1);
      if (col) { u.fillRect(hx - 1, hy + 2, 3, 1); u.fillRect(hx, hy + 3, 1, 2); u.fillRect(hx - 1, hy + 5, 3, 2); }
    }
    const by = y0 + h - 16;
    uiButton(u, 'tmmark', x0 + 8, by, 54, 11, k('[E] Отметить'), '#c08cff', !blocked && !spent, 4);
    uiButton(u, 'tmback', x0 + 66, by, 58, 11, k('[R] Вернуться'), '#c08cff', !!M && !blocked && !spent, 4);
    uiButton(u, 'tmnow', x0 + 128, by, 66, 11, k('[F] В настоящее'), '#9cd1ff', !!P && !blocked, 4);
    uiButton(u, 'ckclose', x0 + 198, by, 48, 11, k('[Esc] Назад'), '#8a7f9a', true, 4);
  },
};
