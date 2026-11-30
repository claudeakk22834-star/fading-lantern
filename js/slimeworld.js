'use strict';
// ============================================================
// «Мир Слизней» — второй мир. Всё из слизи: желейная земля, студенистые деревья, Слизневое море с рыбами,
// деревня Студенец с жителями-слизнями, звери-слизни, монстры, два мини-босса и Король Слизней.
// Вход: Изумрудная Капля в Часах Безвременья → катсцена «Сто лет», слизни строят портал (js/slimestory.js).
// Портал пускает только сюда; домой — единственным возвратом Часов, после чего мир закрывается навсегда.
// Враги — по уровню героя (мир можно открыть когда угодно). Свои вещи: слизневые мечи, доспехи, амулеты,
// фонарь-банка и зелья, которые пьются прямо из сумки.
// ============================================================
Object.assign(T, {
  SL_GEL: 60, SL_GEL2: 61, SL_MOSS: 62, SL_PATH: 63, SL_SAND: 64, SL_SEA: 65, SL_SHALLOW: 66, SL_TREE: 67, SL_BUSH: 68,
  SL_ROCK: 69, SL_HUTWALL: 70, SL_HUTROOF: 71, SL_HUTDOOR: 72, SL_HUTWIN: 73, SL_WALL: 74, SL_MEMBRANE: 75, SL_PIER: 76, SL_PORTAL: 77, SL_FLOWER: 78,
  SL_ROOFL: 79, SL_ROOFR: 80, SL_ARCH: 81,
});
for (const id of [T.SL_SEA, T.SL_TREE, T.SL_BUSH, T.SL_ROCK, T.SL_HUTWALL, T.SL_HUTROOF, T.SL_ROOFL, T.SL_ROOFR, T.SL_HUTDOOR, T.SL_HUTWIN, T.SL_WALL, T.SL_MEMBRANE]) SOLID.add(id);
for (const id of [T.SL_TREE, T.SL_HUTWALL, T.SL_HUTROOF, T.SL_HUTWIN, T.SL_HUTDOOR, T.SL_WALL]) OPAQUE.add(id);
for (const id of [T.SL_TREE, T.SL_BUSH, T.SL_ROCK, T.SL_ROOFL, T.SL_ROOFR, T.SL_HUTROOF, T.SL_PORTAL, T.SL_ARCH]) OVERLAY.add(id); // под прозрачными краями видна земля
for (const [id, rate] of [[T.SL_SEA, 3], [T.SL_SHALLOW, 3], [T.SL_PORTAL, 8], [T.SL_MEMBRANE, 4]]) { ANIM.add(id); ANIM_RATE[id] = rate; }

const SL_REG = ['sl_meadow', 'sl_forest', 'sl_village', 'sl_shore', 'sl_glade', 'sl_lagoon', 'sl_palace'];
Object.assign(REGIONS, {
  sl_meadow: { name: 'Желейные луга', ambient: 0.22, drain: 0.4 },
  sl_forest: { name: 'Студенистый лес', ambient: 0.45, drain: 0.6 },
  sl_village: { name: 'Деревня Студенец', ambient: 0.18, drain: 0 },
  sl_shore: { name: 'Берег Слизневого моря', ambient: 0.2, drain: 0.3 },
  sl_glade: { name: 'Поляна Великана', ambient: 0.3, drain: 0.5 },
  sl_lagoon: { name: 'Медузья лагуна', ambient: 0.34, drain: 0.5 },
  sl_palace: { name: 'Дворец Короля Слизней', ambient: 0.55, drain: 0.8 },
});
const SL = {
  PORTAL: { x: 4, y: 28 }, FIRE: { x: 22, y: 30 }, VILLAGE: { x0: 11, y0: 20, x1: 34, y1: 40 },
  GLADE: { x: 33, y: 9, r: 6.5 }, LAGOON: { x: 50, y: 45, r: 6.5 }, PALACE: { x: 50, y: 10, r: 8.5 },
  HUTS: [[13, 22], [18, 21], [26, 21], [30, 25], [13, 35], [27, 35], [31, 31]],
};

// ---------- тайлы: всё из слизи ----------
function buildSlimeTiles() {
  const many = (n, fn, seed) => Array.from({ length: n }, (_, k) => tileCanvas(fn, seed + k * 101));
  const bubble = (x, r, col, hi) => { const i = 2 + Math.floor(r() * 11), j = 2 + Math.floor(r() * 11); px(x, col, i, j - 1); px(x, col, i - 1, j); px(x, col, i + 1, j); px(x, col, i, j + 1); px(x, hi, i, j); };
  const gel = (x, r, base, dk, lt) => {
    px(x, base, 0, 0, 16, 16); speckle(x, r, dk, 6); speckle(x, r, lt, 4);
    for (let k = 0; k < 2; k++) { // полупрозрачные пятна-капли: тёмная середина, светлый край сверху
      const i = Math.floor(r() * 11), j = 1 + Math.floor(r() * 12), w = 3 + Math.floor(r() * 3);
      px(x, dk, i, j, w, 2); px(x, lt, i + 1, j - 1, w - 2, 1); px(x, dk, i + 1, j + 2, w - 2, 1);
    }
    const gi = Math.floor(r() * 12), gj = Math.floor(r() * 12); px(x, '#e8ffe0', gi, gj, 2, 1); px(x, lt, gi + 2, gj + 1, 1, 1); // блик
    if (r() < 0.55) bubble(x, r, lt, '#ffffff');
  };
  TILESET[T.SL_GEL] = many(4, (x, r) => gel(x, r, '#5cc47a', '#48a866', '#8ae69a'), 301);
  TILESET[T.SL_GEL2] = many(4, (x, r) => gel(x, r, '#46ac6a', '#379256', '#6cd088'), 302);
  TILESET[T.SL_MOSS] = many(4, (x, r) => gel(x, r, '#2f8a6a', '#24705a', '#43a37e'), 303);
  TILESET[T.SL_FLOWER] = many(3, (x, r) => {
    gel(x, r, '#5cc47a', '#48a866', '#8ae69a');
    for (let k = 0; k < 3; k++) { // цветы-капельки
      const i = 2 + Math.floor(r() * 12), j = 3 + Math.floor(r() * 11), c = rpick(r, ['#ff8cc8', '#ffd84f', '#9cd1ff', '#c08cff']);
      px(x, '#2f7e44', i, j + 1, 1, 2); px(x, c, i - 1, j - 1, 3, 2); px(x, '#ffffff', i - 1, j - 1);
    }
  }, 304);
  TILESET[T.SL_PATH] = many(3, (x, r) => { // дорожка из застывших капель
    px(x, '#9ccf7c', 0, 0, 16, 16);
    for (let k = 0; k < 7; k++) { const i = Math.floor(r() * 13), j = Math.floor(r() * 13), w = 2 + Math.floor(r() * 2); px(x, '#7fb466', i, j + w - 1, w + 1, 1); px(x, '#c8eba0', i, j, w, w - 1); px(x, '#ecffd8', i, j); }
  }, 305);
  TILESET[T.SL_SAND] = many(3, (x, r) => { px(x, '#d6e6a0', 0, 0, 16, 16); speckle(x, r, '#bfd488', 18); speckle(x, r, '#eef5c8', 10); if (r() < 0.4) bubble(x, r, '#bfd488', '#ffffff'); }, 306);
  const sea = (x, f, deep) => { // волны слизи бегут по кругу кадров
    px(x, deep ? '#1f7a6e' : '#3fae8e', 0, 0, 16, 16);
    for (let j = 0; j < 16; j += 4) {
      const off = (f * 4 + j * 3) % 16;
      px(x, deep ? '#2fa08c' : '#6fd0ac', off, j + 1, 6, 1); px(x, deep ? '#16605a' : '#2f8e74', (off + 8) % 16, j + 3, 5, 1);
    }
    if (f % 2 === 0) { px(x, '#7fe0c8', (f * 5 + 3) % 14 + 1, (f * 7 + 5) % 13 + 1); px(x, '#c8fff0', (f * 5 + 3) % 14 + 1, (f * 7 + 4) % 13 + 1); }
    if (!deep) { px(x, '#9fd4a0', (f * 3) % 12 + 2, 13, 3, 1); }
  };
  TILESET[T.SL_SEA] = [0, 1, 2, 3].map(f => tileCanvas(x => sea(x, f, true), 307 + f));
  TILESET[T.SL_SHALLOW] = [0, 1, 2, 3].map(f => tileCanvas(x => sea(x, f, false), 311 + f));
  TILESET[T.SL_TREE] = many(4, (x, r) => { // студенистое дерево: желейная крона на прозрачном стволе
    const col = rpick(r, [['#1e6e3a', '#3fbf5f', '#a0f08a'], ['#1e6e3a', '#3fbf5f', '#a0f08a'], ['#15605e', '#2fb0a0', '#9cf0e0'], ['#7a1e5a', '#e07ab0', '#ffc8e8']]);
    px(x, 'rgba(0,0,0,0.25)', 3, 14, 10, 2);
    px(x, '#2f8a4a', 7, 10, 2, 5); px(x, '#5fbf6a', 7, 10, 1, 5);
    paintRoundBlob(x, r, 8, 6.5, 6.5, col[0], col[1], col[2], col[1]);
    px(x, '#ffffff', 5, 3, 2, 1); px(x, col[2], 9, 7, 2, 2); px(x, col[2], 6, 8, 1, 1); // блик и пузырьки внутри
  }, 315);
  TILESET[T.SL_BUSH] = many(3, (x, r) => { paintRoundBlob(x, r, 8, 10, 5, '#1e6e3a', '#4fc062', '#a0f08a', '#3fae55'); px(x, '#ffffff', 6, 7); }, 319);
  TILESET[T.SL_ROCK] = many(2, (x, r) => { paintRoundBlob(x, r, 8, 9.5, 5.5, '#2a4a40', '#6a9a8a', '#c8f0e0', '#5a8a7a'); px(x, '#ffffff', 5, 6, 2, 1); px(x, '#ffffff', 10, 10); }, 322);
  const hutCol = ['#7fd46e', '#3f9a52', '#c8f5a0'];
  const roof = (x, part) => { // купол из желе на три клетки: левый край, середина, правый край
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const gx = part * 16 + i, dx = (gx + 0.5 - 24) / 24, dy = (j + 0.5 - 17) / 15.5;
      if (dx * dx + dy * dy > 1) continue;
      const edge = (((gx - 0.5 - 24) / 24) ** 2 + dy * dy > 1) || (((gx + 1.5 - 24) / 24) ** 2 + dy * dy > 1) || ((dx * dx + ((j - 0.5 - 17) / 15.5) ** 2) > 1);
      const lit = -(dx * 0.6 + dy * 0.8);
      px(x, edge ? '#1e6e3a' : j > 13 ? hutCol[1] : lit > 0.75 ? '#e8ffd0' : lit > 0.45 ? hutCol[2] : lit < -0.1 ? '#5fb05a' : hutCol[0], i, j);
    }
    if (part === 0) { px(x, '#ffffff', 9, 5, 3, 1); px(x, '#ffffff', 8, 6, 1, 1); }
    if (part === 1) { px(x, '#c8f5a0', 3, 6, 1, 1); px(x, '#c8f5a0', 11, 9, 1, 1); }
  };
  TILESET[T.SL_ROOFL] = [tileCanvas(x => roof(x, 0), 325)];
  TILESET[T.SL_HUTROOF] = [tileCanvas(x => roof(x, 1), 326)];
  TILESET[T.SL_ROOFR] = [tileCanvas(x => roof(x, 2), 327)];
  const wall = (x, r) => { px(x, hutCol[1], 0, 0, 16, 16); px(x, hutCol[0], 0, 0, 16, 2); speckle(x, r, '#5fae5c', 8); px(x, '#1e6e3a', 0, 14, 16, 2); };
  TILESET[T.SL_HUTWALL] = many(2, wall, 329);
  TILESET[T.SL_HUTWIN] = [tileCanvas((x, r) => { wall(x, r); px(x, '#1e6e3a', 4, 4, 8, 7); px(x, '#ffd84f', 5, 5, 6, 5); px(x, '#fff4b0', 5, 5, 3, 2); px(x, '#1e6e3a', 7, 5, 1, 5); }, 331)];
  TILESET[T.SL_HUTDOOR] = [tileCanvas((x, r) => { wall(x, r); px(x, '#10301a', 4, 3, 8, 13); px(x, '#1e4d2b', 5, 4, 6, 12); px(x, '#10301a', 5, 3, 6, 1); px(x, '#ffd84f', 9, 9); }, 332)];
  TILESET[T.SL_WALL] = many(3, (x, r) => { // стены дворца: густая тёмная слизь с потёками
    px(x, '#1e4d2b', 0, 0, 16, 16); speckle(x, r, '#16402a', 14); speckle(x, r, '#2f6e44', 8);
    px(x, '#3c8a3f', 0, 0, 16, 2); px(x, '#8fd14f', 1, 0, 6, 1);
    for (let k = 0; k < 2; k++) { const i = Math.floor(r() * 14); px(x, '#3c8a3f', i, 2, 2, 3 + Math.floor(r() * 5)); }
    px(x, '#10301a', 0, 14, 16, 2);
  }, 333);
  TILESET[T.SL_MEMBRANE] = [0, 1, 2, 3].map(f => tileCanvas(x => { // пузырь на воротах: переливается
    px(x, 'rgba(156,240,224,0.55)', 0, 0, 16, 16);
    const cols = ['#ff8cc8', '#ffd84f', '#8fd14f', '#9cd1ff'];
    for (let j = 0; j < 16; j++) px(x, cols[(j + f) % 4], (j * 5 + f * 3) % 16, j, 2, 1);
    px(x, '#ffffff', 3 + f, 3, 2, 1); px(x, '#e8ffff', 0, 0, 16, 1); px(x, '#e8ffff', 0, 15, 16, 1);
  }, 337 + f));
  TILESET[T.SL_PIER] = many(2, (x, r) => { // мостки из застывшей слизи над морем
    px(x, '#1f7a6e', 0, 0, 16, 16);
    for (let j = 0; j < 16; j += 4) { px(x, '#b8e08a', 0, j, 16, 3); px(x, '#e0f5b8', 0, j, 16, 1); px(x, '#7fb466', 0, j + 2, 16, 1); }
    if (r() < 0.5) px(x, '#7fb466', Math.floor(r() * 12), Math.floor(r() * 4) * 4 + 1, 2, 1);
  }, 341);
  TILESET[T.SL_PORTAL] = [0, 1, 2, 3].map(f => tileCanvas(x => { // зелёный разлом-воронка: круглый, края прозрачные — под ним видна земля
    const P = ['#1e4d2b', '#3c8a3f', '#6fcf5a', '#a8ee80', '#e8ff8f'];
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const dx = i + 0.5 - 8, dy = j + 0.5 - 8, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const R = 6.4 + 0.7 * Math.sin(a * 3 + f * Math.PI / 2); // край дрожит, как студень
      if (d > R + 1) continue;
      if (d > R) { px(x, '#10301a', i, j); continue; }
      const sw = Math.sin(a * 2 - d * 0.9 + f * Math.PI / 2); // спиральные рукава крутятся к центру
      const k = Math.max(0, Math.min(4, Math.round((1 - d / R) * 3 + sw * 0.9)));
      px(x, P[k], i, j);
    }
    px(x, '#ffffff', 7, 7, 2, 2);
    for (let b = 0; b < 3; b++) { const a = b * 2.1 + f * 0.9; px(x, '#e8ff8f', Math.round(7.5 + Math.cos(a) * 7.2), Math.round(7.5 + Math.sin(a) * 7.2)); } // капли на кромке
  }, 345 + f));
  TILESET[T.SL_ARCH] = [tileCanvas(x => { // погасший портал слизней: каменное кольцо, внутри застывшая тёмная слизь
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const d = Math.hypot(i + 0.5 - 8, j + 0.5 - 8);
      if (d > 7.6) continue;
      if (d > 6.6) px(x, '#10301a', i, j);
      else if (d > 5) px(x, (i + j) % 3 ? '#4a5a4a' : '#6a7a62', i, j);
      else px(x, d < 2 ? '#2a4a2e' : '#1e3a24', i, j);
    }
    px(x, '#8a9a7a', 5, 2, 2, 1); px(x, '#3c8a3f', 7, 7, 2, 2);
  }, 349)];
  buildLandTiles(); // лёд, пена, топи, джем (js/slimelands.js)
}

// ---------- слизни из кода: купол с контуром, три тона, блик, прозрачная середина, глаза и наряды ----------
const SL_PAL = {
  green: ['#10301a', '#3c8a3f', '#6fcf5a', '#a8ee80', '#ffffff'],
  lime: ['#1e4d2b', '#7fbf3f', '#b8e65a', '#e8ff9a', '#ffffff'],
  teal: ['#0d2a2a', '#1f8a7a', '#3fc4a8', '#9cf0dc', '#ffffff'],
  blue: ['#0d1a3a', '#2b5aa8', '#4f8fe0', '#9cd1ff', '#ffffff'],
  purple: ['#1a0d2a', '#5a2a9a', '#8a4fd8', '#c8a0ff', '#ffffff'],
  pink: ['#3a0d2a', '#c0508a', '#f07ab8', '#ffc8e8', '#ffffff'],
  orange: ['#3a1a0d', '#c0602a', '#f0904a', '#ffd0a0', '#ffffff'],
  yellow: ['#3a2a0d', '#c0a02a', '#f0d84a', '#fff4b0', '#ffffff'],
  lilac: ['#2a1a3a', '#8a6ab0', '#b89ae0', '#e8d8ff', '#ffffff'],
  acid: ['#1a2a0d', '#6aa02a', '#a8e02a', '#e8ff8f', '#ffffff'],
  king: ['#10301a', '#2f8a3f', '#4fc05a', '#9ff07a', '#ffffff'],
};
const SL_CACHE = {}; let SL_CACHE_N = 0; // кэш спрайтов слизней; ключи квантованы, но на всякий случай есть потолок
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
function slimeCanvas(o) {
  const key = JSON.stringify(o);
  if (SL_CACHE[key]) return SL_CACHE[key];
  if (++SL_CACHE_N > 1500) { for (const k in SL_CACHE) delete SL_CACHE[k]; SL_CACHE_N = 1; } // иначе холсты копятся и браузер теряет контекст
  const P = SL_PAL[o.pal] || SL_PAL.green, r = o.r, sq = o.sq || 0;
  const a0 = r * (1 + 0.28 * sq), b0 = r * 0.82 * (1 - 0.32 * sq), top = Math.ceil(o.top || (o.acc && o.acc.length ? r * 0.7 + 2 : 1));
  const tent = o.jelly ? Math.ceil(r * 0.9) : 0, side = o.spikes ? 4 : 1;
  const Wc = Math.ceil(a0 * 2) + side * 2 + 2, Hc = Math.ceil(top + b0 * (o.jelly ? 1 : 1.8) + tent + 3);
  const cv = makeCanvas(Wc, Hc), x = cv.getContext('2d'), cx = Wc / 2, cy = top + b0 + 0.5;
  const bottom = o.jelly ? 0.05 : 0.8;
  const inside = (i, j) => {
    const dx = (i + 0.5 - cx) / a0, dy = (j + 0.5 - cy) / b0;
    if (dy < 0) return dx * dx + dy * dy <= 1;
    if (o.jelly) return dy <= bottom && Math.abs(dx) <= 1;
    return Math.pow(Math.abs(dx), 2.2) + Math.pow(dy / bottom, 4) <= 1;
  };
  const dot = (i, j, c) => { x.fillStyle = c; x.fillRect(Math.round(i), Math.round(j), 1, 1); };
  // тело
  for (let j = 0; j < Hc; j++) for (let i = 0; i < Wc; i++) {
    if (!inside(i, j)) continue;
    const dx = (i + 0.5 - cx) / a0, dy = (j + 0.5 - cy) / b0, lit = -(dx * 0.55 + dy * 0.8);
    let c = P[2];
    if (!inside(i - 1, j) || !inside(i + 1, j) || !inside(i, j - 1) || !inside(i, j + 1)) c = P[0];
    else if (dy > bottom - 0.32 && !o.jelly) c = P[1];
    else if (lit > 0.6) c = P[3];
    else if (lit < -0.3) c = P[1];
    else if (o.core && (dx / 0.55) ** 2 + ((dy - 0.12) / 0.5) ** 2 < 1 && (i + j) % 2 === 0) c = P[3]; // прозрачная середина
    dot(i, j, c);
  }
  // блик
  const hx = cx - a0 * 0.4, hy = cy - b0 * 0.48, hrx = Math.max(1, a0 * 0.17), hry = Math.max(1, b0 * 0.13);
  for (let j = Math.floor(hy - hry); j <= hy + hry; j++) for (let i = Math.floor(hx - hrx); i <= hx + hrx; i++) if (((i + 0.5 - hx) / hrx) ** 2 + ((j + 0.5 - hy) / hry) ** 2 <= 1 && inside(i, j)) dot(i, j, P[4]);
  // пузырьки внутри
  for (let k = 0; k < (o.bubbles || 0); k++) {
    const bx = cx + Math.cos(k * 2.4 + 1) * a0 * 0.45, by = cy + Math.sin(k * 1.7 + 0.5) * b0 * 0.35 + b0 * 0.1;
    if (inside(bx, by)) { dot(bx, by, P[3]); dot(bx + 1, by - 1, P[4]); }
  }
  // щупальца медузы
  if (o.jelly) for (let k = 0; k < 5; k++) {
    const tx = cx + (k - 2) * a0 * 0.38;
    for (let l = 0; l < tent; l++) dot(tx + Math.sin(l * 0.8 + k + (o.ph || 0)) * 1.2, cy + b0 * 0.05 + l + 1, l % 3 === 2 ? P[3] : P[1]);
  }
  // шипы
  if (o.spikes) for (let k = 0; k < 7; k++) {
    const a = Math.PI + (k + 0.5) / 7 * Math.PI, ex = cx + Math.cos(a) * (a0 + 0.5), ey = cy + Math.sin(a) * (b0 + 0.5);
    for (let l = 0; l < 3; l++) dot(ex + Math.cos(a) * l, ey + Math.sin(a) * l, l === 2 ? '#ffffff' : '#e8e4f0');
  }
  // капли кислоты снизу
  if (o.drip) for (const f of [-0.5, 0.15, 0.6]) { const dx = cx + f * a0, dy = cy + b0 * bottom; dot(dx, dy + 1, P[2]); dot(dx, dy + 2, P[3]); }
  // глаза
  const big = r >= 14, ew = big ? 3 : r >= 7 ? 2 : 1, eh = big ? 5 : r >= 7 ? 3 : 2;
  if (o.eyes && o.eyes !== 'none') {
    const shift = o.eyes === 'left' ? -a0 * 0.28 : o.eyes === 'right' ? a0 * 0.28 : 0, gap = a0 * 0.36, ey = cy - b0 * (o.jelly ? 0.35 : 0.05) - eh / 2;
    for (const s of [-1, 1]) {
      const ex = Math.round(cx + shift + s * gap - ew / 2);
      if ((o.eyes === 'left' && s === 1) || (o.eyes === 'right' && s === -1)) { if (Math.abs(shift) > gap * 0.6) continue; }
      x.fillStyle = '#0d0b14'; x.fillRect(ex, Math.round(ey), ew, eh);
      x.fillStyle = '#ffffff'; x.fillRect(ex, Math.round(ey), 1, 1);
      if (o.mood === 'angry') { x.fillStyle = P[0]; for (let q = 0; q <= ew; q++) x.fillRect(ex + (s < 0 ? q : ew - q), Math.round(ey) - 2 + Math.floor(q * 0.7), 1, 1); }
    }
    const my = Math.round(cy + b0 * (o.jelly ? -0.05 : 0.28)), mx = Math.round(cx + shift);
    if (o.mood === 'happy') { x.fillStyle = '#0d0b14'; x.fillRect(mx - 1, my, 3, 1); x.fillRect(mx - 2, my - 1, 1, 1); x.fillRect(mx + 2, my - 1, 1, 1); }
    else if (o.mood === 'angry' && r >= 6) { x.fillStyle = '#0d0b14'; x.fillRect(mx - Math.ceil(r * 0.2), my, Math.ceil(r * 0.4) + 1, big ? 2 : 1); x.fillStyle = '#ffffff'; x.fillRect(mx - Math.ceil(r * 0.2), my, 1, 1); x.fillRect(mx + Math.ceil(r * 0.2), my, 1, 1); }
  }
  // наряды
  const ty = Math.round(cy - b0), tcx = Math.round(cx);
  for (const acc of o.acc || []) {
    if (acc === 'crown') {
      const w = Math.round(a0 * 1.1), h = Math.round(r * 0.45), x0 = tcx - Math.round(w / 2), y0 = ty - h + Math.round(r * 0.15);
      x.fillStyle = '#5a2a1e'; x.fillRect(x0 - 1, y0 + h - 3, w + 2, 4);
      x.fillStyle = '#ffd84f'; x.fillRect(x0, y0 + h - 2, w, 2);
      for (let k = 0; k < 5; k++) { const kx = x0 + Math.round(k / 4 * (w - 1)), kh = k % 2 ? h - 2 : h; x.fillStyle = '#c9822a'; x.fillRect(kx - 1, y0 + h - kh, 3, kh); x.fillStyle = '#ffd84f'; x.fillRect(kx, y0 + h - kh, 1, kh - 1); }
      x.fillStyle = '#d13c3c'; x.fillRect(tcx - 1, y0 + h - 2, 2, 1); x.fillStyle = '#9cd1ff'; x.fillRect(x0 + 2, y0 + h - 2, 1, 1); x.fillRect(x0 + w - 3, y0 + h - 2, 1, 1);
    } else if (acc === 'cap') { // красная шапочка торговки
      x.fillStyle = '#0d0b14'; x.fillRect(tcx - 4, ty - 2, 9, 4); x.fillStyle = '#d13c3c'; x.fillRect(tcx - 3, ty - 2, 7, 3); x.fillStyle = '#ff8c5a'; x.fillRect(tcx - 2, ty - 2, 2, 1); x.fillStyle = '#ffd84f'; x.fillRect(tcx, ty - 3, 1, 1);
    } else if (acc === 'straw') { // соломенная шляпа рыбака
      x.fillStyle = '#5a2a1e'; x.fillRect(tcx - 6, ty, 13, 2); x.fillStyle = '#f2c48d'; x.fillRect(tcx - 5, ty, 11, 1); x.fillRect(tcx - 3, ty - 3, 7, 3); x.fillStyle = '#c9824a'; x.fillRect(tcx - 3, ty - 1, 7, 1);
    } else if (acc === 'helmet') { // шлем стражника
      x.fillStyle = '#0d0b14'; x.fillRect(tcx - 4, ty - 3, 9, 5); x.fillStyle = '#9a9aaa'; x.fillRect(tcx - 3, ty - 2, 7, 3); x.fillStyle = '#e8e4f0'; x.fillRect(tcx - 2, ty - 2, 2, 1); x.fillStyle = '#d13c3c'; x.fillRect(tcx, ty - 5, 1, 3);
    } else if (acc === 'goggles') { // очки кузнеца
      x.fillStyle = '#5a2a1e'; x.fillRect(Math.round(cx - a0) + 1, ty + 2, Math.round(a0 * 2) - 2, 1); x.fillStyle = '#0d0b14'; x.fillRect(tcx - 4, ty + 1, 3, 3); x.fillRect(tcx + 2, ty + 1, 3, 3); x.fillStyle = '#9cd1ff'; x.fillRect(tcx - 3, ty + 2, 1, 1); x.fillRect(tcx + 3, ty + 2, 1, 1);
    } else if (acc === 'beard') { // борода старосты
      const by = Math.round(cy + b0 * 0.15);
      x.fillStyle = '#e8e4f0'; x.fillRect(tcx - 3, by, 7, 2); x.fillRect(tcx - 2, by + 2, 5, 1); x.fillRect(tcx - 1, by + 3, 3, 1); x.fillStyle = '#c9c4d6'; x.fillRect(tcx - 3, by + 1, 1, 1);
    } else if (acc === 'bow') { // бантик слизнёнка
      x.fillStyle = '#0d0b14'; x.fillRect(tcx - 3, ty - 2, 7, 3); x.fillStyle = '#ffd84f'; x.fillRect(tcx - 2, ty - 1, 2, 1); x.fillRect(tcx + 1, ty - 1, 2, 1); x.fillStyle = '#fff4b0'; x.fillRect(tcx, ty - 1, 1, 1);
    } else if (acc === 'ears') { // уши зайца
      x.fillStyle = P[0]; x.fillRect(tcx - 2, ty - 4, 1, 4); x.fillRect(tcx + 1, ty - 4, 1, 4); x.fillStyle = '#ffc8e8'; x.fillRect(tcx - 2, ty - 3, 1, 2); x.fillRect(tcx + 1, ty - 3, 1, 2);
    } else if (acc === 'shell') { // ракушка улитки
      x.fillStyle = '#3a1a0d'; x.fillRect(tcx - 1, ty - 4, 6, 6); x.fillStyle = '#f0904a'; x.fillRect(tcx, ty - 3, 4, 4); x.fillStyle = '#ffd0a0'; x.fillRect(tcx + 1, ty - 2, 2, 2); x.fillStyle = '#c0602a'; x.fillRect(tcx + 2, ty - 1, 1, 1);
    } else if (acc === 'claws') { // клешни краба
      for (const s of [-1, 1]) { const kx = Math.round(cx + s * (a0 + 1)); x.fillStyle = '#0d0b14'; x.fillRect(kx - 1, Math.round(cy - 2), 3, 3); x.fillStyle = '#f0904a'; x.fillRect(kx, Math.round(cy - 1), 1, 1); }
    }
  }
  const out = { img: cv, white: whiteOf(cv), w: Wc, h: Hc };
  SL_CACHE[key] = out;
  return out;
}
const slDraw = (ctx, s, x, y, camX, camY, white, alpha = 1) => {
  ctx.globalAlpha = alpha; ctx.drawImage(white ? s.white : s.img, Math.round(x - s.w / 2 - camX), Math.round(y - s.h + 2 - camY)); ctx.globalAlpha = 1;
};

// жители-слизни: те же спрайты по сторонам, что у людей (down/up/left/right), чтобы работали разговоры и портреты
const SL_FOLK = {
  sl_elder: { name: 'Староста Студень', pal: 'lilac', acc: ['beard'], r: 7 },
  sl_trader: { name: 'Торговка Шлёпа', pal: 'orange', acc: ['cap'], r: 6.5 },
  sl_smith: { name: 'Кузнец Гель', pal: 'teal', acc: ['goggles'], r: 7 },
  sl_fisher: { name: 'Рыбак Буль', pal: 'blue', acc: ['straw'], r: 6.5 },
  sl_kid: { name: 'Слизнёнок Пип', pal: 'pink', acc: ['bow'], r: 5 },
  sl_guard: { name: 'Стражник Желток', pal: 'yellow', acc: ['helmet'], r: 7 },
  sl_guide: { name: 'Проводник Бульк', pal: 'lime', acc: ['cap'], r: 6 },
};
function buildSlimeSprites() {
  for (const id in SL_FOLK) {
    const f = SL_FOLK[id], set = {};
    for (const dir of ['down', 'up', 'left', 'right']) set[dir] = [0, 0.12].map(sq => slimeCanvas({ pal: f.pal, r: f.r, sq, eyes: dir === 'up' ? 'none' : dir === 'down' ? 'front' : dir, mood: 'happy', acc: f.acc, core: true, top: 5 }));
    SPR['slime_' + id] = set;
    NPCS[id] = { name: f.name, sprite: 'slime_' + id };
  }
}

// ---------- карта ----------
function genSlimeWorld() {
  const m = newMap('slime', 104, 80, T.SL_GEL, T.SL_GEL), W_ = m.w, H_ = m.h; // за внутренним морем — новые земли (js/slimelands.js)
  m.name = 'Мир Слизней';
  const at = (x, y) => tget(m, x, y), set = (x, y, id) => tset(m, x, y, id);
  const d2 = (x, y, o) => Math.hypot(x - o.x, y - o.y);
  // море: внутреннее, полосой вдоль восточного и южного берега; за ним — новые земли
  for (let y = 0; y < H_; y++) for (let x = 0; x < W_; x++) if (SlimeLands.isSea(x, y)) set(x, y, T.SL_SEA);
  SlimeLands.terrain(m);
  // лагуна мини-босса — песчаное кольцо, посередине пруд
  for (let y = 0; y < H_; y++) for (let x = 0; x < W_; x++) {
    const d = d2(x, y, SL.LAGOON);
    if (d < 2.3) set(x, y, T.SL_SEA); else if (d < SL.LAGOON.r) set(x, y, T.SL_SAND);
  }
  for (let x = SL.LAGOON.x - 1; x <= SL.LAGOON.x + 1; x++) for (let y = SL.LAGOON.y - 10; y < SL.LAGOON.y - 5; y++) set(x, y, T.SL_SAND); // вход в лагуну с севера
  // берег: песок у моря, мелководье у песка
  const seaNear = (x, y, r) => { const n = Math.ceil(r); for (let dy = -n; dy <= n; dy++) for (let dx = -n; dx <= n; dx++) if (at(x + dx, y + dy) === T.SL_SEA && Math.hypot(dx, dy) <= r) return true; return false; };
  const sandMask = [];
  for (let y = 0; y < H_; y++) for (let x = 0; x < W_; x++) if (at(x, y) !== T.SL_SEA && seaNear(x, y, 1.5)) sandMask.push([x, y]);
  for (const [x, y] of sandMask) set(x, y, T.SL_SAND);
  const shallow = [];
  for (let y = 0; y < H_; y++) for (let x = 0; x < W_; x++) if (at(x, y) === T.SL_SEA && d2(x, y, SL.LAGOON) > 2.6) { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(x + dx, y + dy) === T.SL_SAND) { shallow.push([x, y]); break; } }
  for (const [x, y] of shallow) set(x, y, T.SL_SHALLOW);
  // мостки рыбака
  let pierX = -1;
  for (let x = 44; x < W_ - 2; x++) if (at(x, 31) === T.SL_SHALLOW || at(x, 31) === T.SL_SEA) { pierX = x; break; }
  if (pierX > 0) for (let x = pierX; x < Math.min(W_ - 2, pierX + 6); x++) { set(x, 31, T.SL_PIER); set(x, 32, T.SL_PIER); }
  m.pierEnd = { x: Math.min(W_ - 3, pierX + 5), y: 31 };
  SlimeLands.bridges(m); // мосты через море к новым землям
  // тропы
  const segs = [[[5, 28], [13, 29]], [[22, 30], [22, 17]], [[22, 17], [33, 16]], [[33, 16], [33, 14]], [[31, 30], [44, 27]], [[44, 27], [50, 22]], [[50, 22], [50, 19]],
    [[44, 27], [48, 36]], [[48, 36], [50, 38]], [[31, 31], [pierX - 1, 31]], [[22, 39], [26, 46]]];
  const pathDist = (x, y) => Math.min(...segs.map(([a, b]) => segDist(x, y, a[0], a[1], b[0], b[1])));
  const inVillage = (x, y) => x >= SL.VILLAGE.x0 && x <= SL.VILLAGE.x1 && y >= SL.VILLAGE.y0 && y <= SL.VILLAGE.y1;
  const forest = (x, y) => (y < 19 && x < 44 && d2(x, y, SL.GLADE) > SL.GLADE.r + 1.5) || x < 9 || (y < 8);
  for (let y = 0; y < H_; y++) for (let x = 0; x < W_; x++) {
    const id = at(x, y); if (id !== T.SL_GEL) continue;
    const e = Math.min(x, y, W_ - 1 - x, H_ - 1 - y);
    if (e < 2 || (e < 3 && hash2(x, y, 511) < 0.6)) { set(x, y, T.SL_TREE); continue; } // кромка мира — студенистый лес
    const pd = pathDist(x, y), vd = inVillage(x, y), pal = d2(x, y, SL.PALACE), gl = d2(x, y, SL.GLADE), por = d2(x, y, SL.PORTAL);
    if (pal < SL.PALACE.r) continue; // дворец ниже
    if (gl < SL.GLADE.r) { set(x, y, T.SL_GEL2); continue; }
    if (gl < SL.GLADE.r + 0.9 && !(y > SL.GLADE.y && Math.abs(x - SL.GLADE.x) < 2)) { set(x, y, T.SL_ROCK); continue; } // кольцо валунов, вход с юга
    if (pd < 1.3 && !vd) { set(x, y, T.SL_PATH); continue; }
    if (vd) { const fd = d2(x, y, SL.FIRE); set(x, y, fd < 4.5 || pd < 1.3 ? T.SL_PATH : hash2(x, y, 512) < 0.12 ? T.SL_FLOWER : T.SL_GEL); continue; }
    if (por < 3) continue;
    const fz = forest(x, y), h = hash2(x, y, 513), dens = fz ? 0.36 + vnoise(x / 5, y / 5, 514) * 0.3 : 0.06 + vnoise(x / 7, y / 7, 515) * 0.12;
    if (fz) set(x, y, T.SL_MOSS);
    if (pd < 2.2) continue;
    if (h < dens) set(x, y, h < dens * 0.18 ? T.SL_ROCK : h < dens * 0.45 && !fz ? T.SL_BUSH : T.SL_TREE);
    else if (!fz && h < dens + 0.08) set(x, y, T.SL_FLOWER);
    else if (!fz && vnoise(x / 9, y / 9, 516) > 0.62) set(x, y, T.SL_GEL2);
  }
  SlimeLands.flora(m); // лёд, пена, топи, лава, деревня и арены новых земель
  for (let i = 0; i < m.t.length; i++) if (OVERLAY.has(m.t[i])) { const x = i % W_, y = (i - x) / W_; m.b[i] = SlimeLands.groundAt(x, y) || (forest(x, y) ? T.SL_MOSS : T.SL_GEL); }
  // хижины деревни Студенец: купол сверху, стена с окнами и дверью
  for (const [hx, hy] of SL.HUTS) { for (let k = 0; k < 3; k++) { tset(m, hx + k, hy, k === 0 ? T.SL_ROOFL : k === 2 ? T.SL_ROOFR : T.SL_HUTROOF, T.SL_GEL); set(hx + k, hy + 1, k === 1 ? T.SL_HUTDOOR : T.SL_HUTWIN); } m.lights.push({ x: (hx + 1) * 16 + 8, y: (hy + 2) * 16, r: 26, warm: true }); }
  // дворец Короля: кольцо стен, на южных воротах пузырь
  const P = SL.PALACE;
  for (let y = Math.floor(P.y - P.r - 1); y <= Math.ceil(P.y + P.r + 1); y++) for (let x = Math.floor(P.x - P.r - 1); x <= Math.ceil(P.x + P.r + 1); x++) {
    const d = d2(x, y, P); if (x < 1 || y < 1 || x >= W_ - 1) continue;
    if (d < P.r - 1.5) set(x, y, T.SL_PATH);
    else if (d < P.r) set(x, y, y > P.y && Math.abs(x - P.x) <= 1 ? T.SL_MEMBRANE : T.SL_WALL);
  }
  m.membrane = []; for (let i = 0; i < m.t.length; i++) if (m.t[i] === T.SL_MEMBRANE) m.membrane.push(i);
  for (const [dx, dy] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) m.lights.push({ x: (P.x + dx) * 16 + 8, y: (P.y + dy) * 16 + 8, r: 26, warm: true });
  // разлом домой
  { const was = at(SL.PORTAL.x, SL.PORTAL.y); set(SL.PORTAL.x, SL.PORTAL.y, T.SL_ARCH); m.b[SL.PORTAL.y * W_ + SL.PORTAL.x] = OVERLAY.has(was) || was === T.SL_ARCH ? T.SL_GEL : was; } // портал слизней погас: пускает только сюда
  m.lights.push({ x: SL.PORTAL.x * 16 + 8, y: SL.PORTAL.y * 16 + 8, r: 24 });
  const BLOCKERS = new Set([T.SL_TREE, T.SL_BUSH, T.SL_ROCK, T.SL_ICETREE, T.SL_REED, T.SL_MUD, T.SL_LAVA, T.SL_GEYSER]);
  const clear = (cx, cy, r) => { for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) { const id = at(x, y); if (BLOCKERS.has(id) && Math.hypot(x - cx, y - cy) <= r + 0.5) set(x, y, SlimeLands.groundAt(x, y) || (forest(x, y) ? T.SL_MOSS : T.SL_GEL)); } };
  m.objs.push(
    { kind: 'fire', id: 'fire_slime', x: SL.FIRE.x, y: SL.FIRE.y },
    { kind: 'fire', id: 'fire_slime2', x: 46, y: 22 },
    { kind: 'fire', id: 'fire_slime3', x: 44, y: 39 },
    { kind: 'npc', id: 'sl_elder', x: 22.5, y: 26.4 },
    { kind: 'npc', id: 'sl_trader', x: 17.5, y: 30.4 },
    { kind: 'npc', id: 'sl_smith', x: 27.5, y: 30.4 },
    { kind: 'npc', id: 'sl_kid', x: 20, y: 34.4 },
    { kind: 'npc', id: 'sl_fisher', x: m.pierEnd.x, y: 31.6 },
    { kind: 'npc', id: 'sl_guard', x: 47.5, y: 20.4 },
    { kind: 'chest', id: 'chest_sl1', x: 7, y: 11 },
    { kind: 'chest', id: 'chest_sl2', x: 39, y: 13 },
    { kind: 'chest', id: 'chest_sl3', x: 30, y: 45 },
    { kind: 'chest', id: 'chest_sl4', x: 50, y: 4 },
    ...SlimeLands.objects(),
  );
  for (const o of m.objs) clear(Math.round(o.x), Math.round(o.y), 1);
  clear(SL.PORTAL.x + 1, SL.PORTAL.y, 2);
  m.reach = floodReach(m, SL.PORTAL.x + 1, SL.PORTAL.y);
  // сундук или житель за стеной деревьев: прорубаем тропинку к ближайшему месту, куда можно дойти
  let carved = false;
  for (const o of m.objs) {
    const s0 = Math.floor(o.y) * W_ + Math.floor(o.x); if (m.reach[s0]) continue;
    const prev = new Int32Array(W_ * H_).fill(-1), q = [s0]; prev[s0] = s0; let hit = -1;
    for (let h = 0; h < q.length && hit < 0; h++) {
      const i = q[h], x = i % W_, y = (i - x) / W_;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, j = ny * W_ + nx;
        if (nx < 1 || ny < 1 || nx >= W_ - 1 || ny >= H_ - 1 || prev[j] >= 0 || (SOLID.has(m.t[j]) && !BLOCKERS.has(m.t[j]))) continue;
        prev[j] = i; if (m.reach[j]) { hit = j; break; } q.push(j);
      }
    }
    for (let i = hit; i >= 0; i = prev[i]) { if (BLOCKERS.has(m.t[i])) { const x = i % W_, y = (i - x) / W_; set(x, y, SlimeLands.groundAt(x, y) || (forest(x, y) ? T.SL_MOSS : T.SL_GEL)); carved = true; } if (prev[i] === i) break; }
  }
  if (carved) m.reach = floodReach(m, SL.PORTAL.x + 1, SL.PORTAL.y);
  // области: луга, лес, деревня, берег, поляна, лагуна, дворец
  m.reg = new Uint8Array(W_ * H_);
  for (let y = 0; y < H_; y++) for (let x = 0; x < W_; x++) {
    let r = SlimeLands.region(x, y); // новые земли и их арены
    if (r) { m.reg[y * W_ + x] = r; continue; }
    if (d2(x, y, P) < P.r - 1.2) r = 6; else if (d2(x, y, SL.LAGOON) < SL.LAGOON.r + 0.5) r = 5; else if (d2(x, y, SL.GLADE) < SL.GLADE.r + 0.5) r = 4;
    else if (inVillage(x, y)) r = 2; else if (seaNear(x, y, 3)) r = 3; else if (forest(x, y)) r = 1;
    m.reg[y * W_ + x] = r;
  }
  // обитатели: уровень 0 — по уровню героя
  const rng = mulberry32(5150);
  const ok = (x, y) => x < 70 && y < 54 && !inVillage(x, y) && d2(x, y, SL.PORTAL) > 7 && d2(x, y, P) > P.r + 2 && d2(x, y, SL.GLADE) > SL.GLADE.r + 2 && d2(x, y, SL.LAGOON) > SL.LAGOON.r + 2;
  const nearSea = (x, y) => seaNear(x, y, 3);
  const put = (type, n, filter, spacing) => { for (const p of pickTiles(m, rng, (x, y) => ok(x, y) && filter(x, y), n, spacing)) m.spawns.push({ type, level: 0, x: p.x, y: p.y }); };
  put('slgreen', 10, (x, y) => !forest(x, y) && !nearSea(x, y), 4);
  put('slbubble', 5, () => true, 6);
  put('slsplit', 4, (x, y) => forest(x, y), 6);
  put('slspike', 4, (x, y) => !nearSea(x, y), 7);
  put('slacid', 4, (x, y) => forest(x, y) || y > 34, 6);
  put('sljelly', 6, nearSea, 5);
  SlimeLands.spawns(m, rng); // ледышки, пенники, тинники, джемовики
  // звери-слизни: зайцы на лугах, улитки в лесу, крабы на песке
  m.critters = [];
  const crit = (type, n, filter) => { for (const p of pickTiles(m, rng, (x, y, t) => filter(x, y, t), n, 5)) m.critters.push({ type, x: p.x * 16 + 8, y: p.y * 16 + 12 }); };
  crit('bunny', 9, (x, y) => x < 70 && y < 54 && !forest(x, y) && !nearSea(x, y) && !inVillage(x, y));
  crit('snail', 6, (x, y) => x < 70 && y < 54 && forest(x, y));
  crit('crab', 7, (x, y, t) => t === T.SL_SAND && d2(x, y, SL.LAGOON) > SL.LAGOON.r);
  return m;
}
function slimeRegion(m, tx, ty) {
  const x = Math.floor(tx), y = Math.floor(ty);
  if (!m.reg || x < 0 || y < 0 || x >= m.w || y >= m.h) return 'sl_meadow';
  return SL_REG[m.reg[y * m.w + x]];
}

// ---------- монстры-слизни ----------
// L — уровень героя (в мире слизней все по уровню героя), у боссов не меньше 4
Object.assign(ENEMIES, {
  slgreen: { name: 'Желейка', sprite: 'slgreen', hw: 5, hh: 3, r: 6, speed: 44, stats: L => ({ hp: 18 + 8 * (L - 1), atk: 5 + 2 * (L - 1), def: L - 1, xp: 7 + 3 * (L - 1) }), gold: [1, 4], colors: ['#6fcf5a', '#3c8a3f', '#a8ee80'] },
  slmini: { name: 'Капелька', sprite: 'slmini', hw: 3, hh: 2, r: 4, speed: 70, stats: L => ({ hp: 8 + 4 * (L - 1), atk: 3 + 1.4 * (L - 1), def: 0, xp: 3 + (L - 1) }), gold: [0, 1], colors: ['#b8e65a', '#7fbf3f', '#e8ff9a'] },
  slsplit: { name: 'Делитель', sprite: 'slsplit', hw: 6, hh: 4, r: 8, speed: 34, stats: L => ({ hp: 30 + 11 * (L - 1), atk: 6 + 2 * (L - 1), def: 1 + (L - 1) * 0.6, xp: 12 + 4 * (L - 1) }), gold: [2, 6], colors: ['#b8e65a', '#7fbf3f', '#e8ff9a'] },
  slbubble: { name: 'Пузырник', sprite: 'slbubble', hw: 5, hh: 3, r: 6, speed: 30, fly: true, stats: L => ({ hp: 16 + 7 * (L - 1), atk: 6 + 2 * (L - 1), def: 0, xp: 10 + 3 * (L - 1) }), gold: [1, 4], colors: ['#9cd1ff', '#4f8fe0', '#ffffff'] },
  slspike: { name: 'Колючник', sprite: 'slspike', hw: 5, hh: 3, r: 7, speed: 36, stats: L => ({ hp: 28 + 9 * (L - 1), atk: 8 + 2.2 * (L - 1), def: 2 + (L - 1) * 0.7, xp: 14 + 4 * (L - 1) }), gold: [2, 6], colors: ['#8a4fd8', '#5a2a9a', '#e8e4f0'] },
  slacid: { name: 'Кислотник', sprite: 'slacid', hw: 5, hh: 3, r: 6.5, speed: 40, stats: L => ({ hp: 22 + 8 * (L - 1), atk: 6 + 2 * (L - 1), def: L - 1, xp: 11 + 3 * (L - 1) }), gold: [1, 5], colors: ['#a8e02a', '#6aa02a', '#e8ff8f'] },
  sljelly: { name: 'Медузник', sprite: 'sljelly', hw: 5, hh: 3, r: 6, speed: 26, ghost: true, fly: true, stats: L => ({ hp: 18 + 7 * (L - 1), atk: 6 + 2 * (L - 1), def: 0, xp: 11 + 3 * (L - 1) }), gold: [1, 5], colors: ['#f07ab8', '#c0508a', '#ffc8e8'] },
  slgiant: { name: 'Слизень-Великан', sprite: 'slgiant', hw: 12, hh: 7, r: 17, speed: 30, boss: true, stats: L => ({ hp: 260 + 45 * L, atk: 7 + Math.round(1.4 * L), def: 2 + Math.floor(L / 2), xp: 140 + 18 * L }), gold: [60, 60], colors: ['#6fcf5a', '#3c8a3f', '#a8ee80', '#ffffff'] },
  sljellyguard: { name: 'Медузий Страж', sprite: 'sljellyguard', hw: 10, hh: 6, r: 14, speed: 30, boss: true, ghost: true, stats: L => ({ hp: 240 + 42 * L, atk: 7 + Math.round(1.4 * L), def: 2 + Math.floor(L / 2.5), xp: 140 + 18 * L }), gold: [60, 60], colors: ['#f07ab8', '#9cd1ff', '#ffc8e8', '#ffffff'] },
  slking: { name: 'Король Слизней', sprite: 'slking', hw: 16, hh: 9, r: 22, speed: 34, boss: true, stats: L => ({ hp: 700 + 80 * L, atk: 9 + Math.round(1.8 * L), def: 4 + Math.floor(L * 0.6), xp: 400 + 40 * L }), gold: [200, 200], colors: ['#4fc05a', '#ffd84f', '#9ff07a', '#ffffff'] },
});
const SL_LOOK = { // внешность каждого вида
  slgreen: { pal: 'green', r: 6, core: true, bubbles: 1 },
  slmini: { pal: 'lime', r: 4, core: false },
  slsplit: { pal: 'lime', r: 8, core: true, bubbles: 3 },
  slbubble: { pal: 'blue', r: 6, core: true, bubbles: 2 },
  slspike: { pal: 'purple', r: 7, spikes: true },
  slacid: { pal: 'acid', r: 6.5, drip: true, bubbles: 2 },
  sljelly: { pal: 'pink', r: 6, jelly: true, core: true },
  slgiant: { pal: 'green', r: 17, core: true, bubbles: 6 },
  sljellyguard: { pal: 'pink', r: 14, jelly: true, core: true, bubbles: 4 },
  slking: { pal: 'king', r: 22, core: true, bubbles: 7, acc: ['crown'] },
};
const SL_BOSSES = ['slgiant', 'sljellyguard', 'slking'];
function slSprite(e, sq) {
  const L = SL_LOOK[e.type], p = Game.player, dx = p.x - e.x;
  const eyes = Math.abs(dx) > 30 ? (dx < 0 ? 'left' : 'right') : 'front';
  return slimeCanvas({ ...L, sq: Math.round(sq * 20) / 20, eyes, mood: e.aggro || e.def.boss ? 'angry' : 'calm', ph: L.jelly ? Math.floor(e.anim * 6) % 6 : 0, acc: L.acc || [] });
}
// общая часть: таймеры, отдача, оглушение
function slTick(e, dt) {
  e.flash -= dt; e.contactCd -= dt; e.anim += dt; e.exposed -= dt;
  const k = Math.exp(-9 * dt); e.kbx *= k; e.kby *= k;
  if (e.stun > 0) { e.stun -= dt; moveBox(Game.map, e, e.kbx * dt, e.kby * dt, !!e.def.ghost); return true; }
  return false;
}
function slAggro(e, range = 110) {
  const p = Game.player, d = dist(e.x, e.y, p.x, p.y);
  if (!e.aggro && d < range && (e.def.ghost || losClear(Game.map, e.x, e.y - 6, p.x, p.cy))) { e.aggro = true; FX.text(e.x, e.y - 20, '!', '#ff5a5a'); }
  if (e.aggro && d > range * 2.4) e.aggro = false;
  return d;
}
function slContact(e, mult = 1, reach = 6) {
  const p = Game.player;
  if (dist(e.x, e.y, p.x, p.y) < e.r + reach && e.contactCd <= 0 && hurtPlayer(e.atk, e.x, e.y, { mult })) e.contactCd = 0.8;
}
function slGoo(x, y, a, sp, atk, kind = 'goo') { Game.projs.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 3, owner: 'enemy', kind, atk, life: 3 }); }
// прыгун: короткие прыжки к герою, в воздухе вытягивается
function slHop(e, dt, power = 1, onLand) {
  const p = Game.player, d = slAggro(e), sp = e.def.speed;
  e.t -= dt;
  if (e.hopT > 0) {
    e.hopT -= dt; moveBox(Game.map, e, (e.vx + e.kbx) * dt, (e.vy + e.kby) * dt);
    if (e.hopT <= 0 && onLand) onLand(e);
  } else {
    moveBox(Game.map, e, e.kbx * dt, e.kby * dt);
    if (e.t <= 0) {
      e.t = e.aggro ? rand(0.55, 0.95) : rand(1.4, 2.6); e.hopT = 0.34;
      let a = e.aggro ? Math.atan2(p.y - e.y, p.x - e.x) + rand(-0.3, 0.3) : Math.random() * Math.PI * 2;
      if (!e.aggro && dist(e.x, e.y, e.hx, e.hy) > 40) a = Math.atan2(e.hy - e.y, e.hx - e.x);
      const s = sp * (e.aggro ? 2.6 : 1.3) * power; e.vx = Math.cos(a) * s; e.vy = Math.sin(a) * s;
    }
  }
  slContact(e);
  return d;
}
function slSquash(e) { // форма по движению: прыжок — вытянут, перед прыжком — сплющен, иначе дышит
  if (e.hopT > 0) return { sq: -0.22, lift: -Math.round(Math.sin((1 - e.hopT / 0.34) * Math.PI) * 5) };
  if (e.t < 0.15 && e.aggro) return { sq: 0.3, lift: 0 };
  return { sq: Math.sin(e.anim * 4) * 0.08, lift: 0 };
}
// лужи кислоты
const SlPuddles = {
  list: [], hurtT: 0,
  add(x, y, r, atk) { if (this.list.length > 14) this.list.shift(); this.list.push({ x, y, r, atk, life: 6, max: 6 }); },
  update(dt) {
    const p = Game.player; this.hurtT -= dt;
    for (const q of this.list) {
      q.life -= dt;
      if (this.hurtT <= 0 && dist(q.x, q.y, p.x, p.y) < q.r && p.dashT <= 0) { this.hurtT = 0.6; if (hurtPlayer(Math.max(2, q.atk * 0.5), q.x, q.y - 4)) FX.burst(p.x, p.y - 2, 6, ['#a8e02a', '#e8ff8f'], 30, 0.3); }
    }
    this.list = this.list.filter(q => q.life > 0);
  },
  draw(c, camX, camY, t) {
    for (const q of this.list) {
      const a = Math.min(1, q.life / 1.2) * 0.55, x = q.x - camX, y = q.y - camY;
      c.fillStyle = `rgba(168,224,42,${a})`; for (let j = -3; j <= 3; j++) { const w = Math.round(q.r * Math.sqrt(1 - (j / 3.6) ** 2)); c.fillRect(Math.round(x - w), Math.round(y + j), w * 2, 1); }
      c.fillStyle = `rgba(232,255,143,${a})`; if (Math.sin(t * 6 + q.x) > 0.5) c.fillRect(Math.round(x + Math.sin(t * 3 + q.y) * q.r * 0.5), Math.round(y - 1), 1, 1);
    }
  },
};
// реестр: обычные слизни тоже подключаются через BOSS_IMPL — у них свой ИИ и рисунок
const slImpl = (setup, update, extra = {}) => ({
  setup(e) { e.bodyOff = Math.round(e.r * 0.8); e.hopT = 0; e.t = rand(0.3, 1.5); if (setup) setup(e); },
  update, immune: () => false, flash(e) { e.stun = Math.max(e.stun, 1.2); },
  draw(ctx, e, camX, camY) {
    const s = extra.shape ? extra.shape(e) : slSquash(e), spr = slSprite(e, s.sq);
    drawShadow(ctx, e.x, e.y, camX, camY, Math.round(e.r * 1.5));
    slDraw(ctx, spr, e.x, e.y + (s.lift || 0), camX, camY, e.flash > 0 || (e.state === 'wind' && Math.floor(e.t * 16) % 2 === 0));
    if (!e.def.boss) drawEnemyBars(ctx, e, camX, camY, spr.h - (s.lift || 0) - 2);
  },
  glow(ctx, e, camX, camY) { // глаза светятся в темноте
    if (!e.aggro) return;
    const s = extra.shape ? extra.shape(e) : slSquash(e), y = Math.round(e.y + (s.lift || 0) - e.r * 0.9 - camY), x = Math.round(e.x - camX), g = Math.max(2, Math.round(e.r * 0.36));
    ctx.fillStyle = e.def.boss ? '#ffd84f' : '#e8ff8f'; ctx.fillRect(x - g, y, 1, 1); ctx.fillRect(x + g - 1, y, 1, 1);
  },
  ...extra,
});
BOSS_IMPL.slgreen = slImpl(null, function (e, dt) { if (slTick(e, dt)) return; slHop(e, dt); });
BOSS_IMPL.slmini = slImpl(null, function (e, dt) { if (slTick(e, dt)) return; slHop(e, dt, 0.9); });
BOSS_IMPL.slsplit = slImpl(null, function (e, dt) { if (slTick(e, dt)) return; slHop(e, dt, 0.8); }, {
  onDeath(e) { // распадается на капельки
    for (const s of [-1, 1]) { const m = makeEnemy('slmini', e.level, e.x + s * 8, e.y); m.aggro = true; m.kbx = s * 120; Game.enemies.push(m); }
    FX.burst(e.x, e.y - 6, 14, ['#b8e65a', '#e8ff9a'], 60, 0.5); Sfx.play('immune');
  },
});
BOSS_IMPL.slacid = slImpl(null, function (e, dt) {
  if (slTick(e, dt)) return;
  slHop(e, dt, 1, q => { if (q.aggro && Math.random() < 0.55) SlPuddles.add(q.x, q.y, 9, q.atk); });
});
BOSS_IMPL.slbubble = slImpl(null, function (e, dt) { // держит дистанцию и плюётся пузырями
  if (slTick(e, dt)) return;
  const g = Game, p = g.player, d = slAggro(e, 130), sp = e.def.speed;
  let vx = Math.cos(e.anim * 0.9) * 8, vy = Math.sin(e.anim * 1.3) * 6;
  if (e.aggro) {
    const ux = (p.x - e.x) / (d || 1), uy = (p.y - e.y) / (d || 1), side = Math.sin(e.anim * 0.7) > 0 ? 1 : -1;
    if (d < 60) { vx = -ux * sp; vy = -uy * sp; } else if (d > 105) { vx = ux * sp; vy = uy * sp; } else { vx = -uy * side * sp * 0.6; vy = ux * side * sp * 0.6; }
    e.atkT -= dt;
    if (e.atkT <= 0 && d < 160) { e.atkT = rand(1.8, 2.6); const a = Math.atan2(p.cy - (e.y - 10), p.x - e.x); for (const s of e.level > 6 ? [-0.25, 0, 0.25] : [0]) slGoo(e.x, e.y - 10, a + s, 80, e.atk, 'bubble'); Sfx.play('shoot'); }
  }
  moveBox(g.map, e, (vx + e.kbx) * dt, (vy + e.kby) * dt, false);
  slContact(e);
}, { shape: e => ({ sq: Math.sin(e.anim * 3) * 0.1, lift: -6 + Math.round(Math.sin(e.anim * 2.5) * 2) }) });
BOSS_IMPL.slspike = slImpl(null, function (e, dt) { // замах — и катится колесом
  if (slTick(e, dt)) return;
  const g = Game, p = g.player, d = slAggro(e, 120);
  if (e.state === 'wind') { e.t -= dt; if (e.t <= 0) { e.state = 'roll'; e.t = 0.55; Sfx.play('dash'); } }
  else if (e.state === 'roll') { e.t -= dt; const r = moveBox(g.map, e, e.lx * 205 * dt, e.ly * 205 * dt); if (r.hitX || r.hitY || e.t <= 0) { e.state = 'rest'; e.t = 0.8; if (r.hitX || r.hitY) { FX.addTrauma(0.15); Sfx.play('slam'); } } slContact(e, 1.5); return; }
  else if (e.state === 'rest') { e.t -= dt; if (e.t <= 0) e.state = 'idle'; }
  else {
    if (e.aggro) { const ux = (p.x - e.x) / (d || 1), uy = (p.y - e.y) / (d || 1); moveBox(g.map, e, (ux * e.def.speed + e.kbx) * dt, (uy * e.def.speed + e.kby) * dt); e.atkT -= dt; if (d < 110 && e.atkT <= 0) { e.state = 'wind'; e.t = 0.5; e.lx = ux; e.ly = uy; e.atkT = rand(1.5, 2.2); } }
    else { e.t -= dt; if (e.t <= 0) { e.t = rand(1.5, 3); const a = Math.random() * 6.28; e.wx = Math.cos(a); e.wy = Math.sin(a); } moveBox(g.map, e, ((e.wx || 0) * 12 + e.kbx) * dt, ((e.wy || 0) * 12 + e.kby) * dt); }
  }
  slContact(e);
}, { shape: e => (e.state === 'wind' ? { sq: 0.35, lift: 0 } : e.state === 'roll' ? { sq: Math.sin(e.anim * 30) * 0.25, lift: 0 } : { sq: Math.sin(e.anim * 4) * 0.08, lift: 0 }) });
BOSS_IMPL.sljelly = slImpl(null, function (e, dt) { // парит у берега, бьёт током по кругу
  if (slTick(e, dt)) return;
  const g = Game, p = g.player, d = slAggro(e, 110);
  let vx = Math.cos(e.anim * 0.8) * 10, vy = Math.sin(e.anim * 1.1) * 8;
  if (e.aggro) { const ux = (p.x - e.x) / (d || 1), uy = (p.y - e.y) / (d || 1); if (d > 30) { vx += ux * e.def.speed; vy += uy * e.def.speed; } }
  if (dist(e.x, e.y, e.hx, e.hy) > 70) { const a = Math.atan2(e.hy - e.y, e.hx - e.x); vx += Math.cos(a) * 30; vy += Math.sin(a) * 30; }
  moveBox(g.map, e, (vx + e.kbx) * dt, (vy + e.kby) * dt, true);
  e.atkT -= dt;
  if (e.aggro && e.atkT <= 0 && d < 70) { e.atkT = rand(2.6, 3.4); g.telegraphs.push({ x: e.x, y: e.y, r: 26, t: 0.85, max: 0.85, atk: e.atk, col: '#ffc8e8', colors: ['#f07ab8', '#ffc8e8', '#ffffff'] }); Sfx.play('immune'); }
  slContact(e);
}, { shape: e => ({ sq: Math.sin(e.anim * 3) * 0.12, lift: -7 + Math.round(Math.sin(e.anim * 2) * 2) }) });

// ---------- мини-босс: Слизень-Великан (поляна на севере) ----------
function slJumpUpdate(e, dt, o) { // общий прыжок с тенью-меткой и ударной волной
  const g = Game;
  if (e.state === 'jwind') { e.t -= dt; if (e.t <= 0) { e.state = 'air'; e.t = o.air; e.jx0 = e.x; e.jy0 = e.y; Sfx.play('dash'); } return true; }
  if (e.state === 'air') {
    e.t -= dt; const k = 1 - e.t / o.air;
    e.x = lerp(e.jx0, e.tx, k); e.y = lerp(e.jy0, e.ty, k); e.z = Math.sin(k * Math.PI) * o.height;
    if (e.t <= 0) {
      e.z = 0; e.state = 'rest'; e.t = o.rest;
      Sfx.play('slam'); Sfx.play('boss'); FX.addTrauma(o.trauma);
      FX.burst(e.x, e.y - 4, 26, e.def.colors, 110, 0.7);
      for (let i = 0; i < o.ring; i++) slGoo(e.x, e.y - 6, i / o.ring * Math.PI * 2 + e.anim, 90, e.atk * 0.8);
      const p = g.player; if (dist(e.x, e.y, p.x, p.y) < e.r + 12) hurtPlayer(e.atk * 1.3, e.x, e.y);
    }
    return true;
  }
  return false;
}
function slStartJump(e, tx, ty, wind, arena) {
  const a = arena, d = Math.hypot(tx - a.cx, ty - a.cy);
  if (d > a.r) { tx = a.cx + (tx - a.cx) / d * a.r; ty = a.cy + (ty - a.cy) / d * a.r; }
  e.tx = tx; e.ty = ty; e.state = 'jwind'; e.t = wind;
  Game.telegraphs.push({ x: tx, y: ty, r: e.r + 10, t: wind + 0.75, max: wind + 0.75, atk: 0, col: '#a8ee80', colors: e.def.colors, silent: true });
}
const slBossDraw = (ctx, e, camX, camY) => {
  const s = e.state === 'jwind' ? { sq: 0.4 } : e.state === 'air' ? { sq: -0.25 } : e.state === 'roll' ? { sq: Math.sin(e.anim * 28) * 0.22 } : { sq: Math.sin(e.anim * 3) * 0.07 };
  const spr = slSprite(e, s.sq), lift = -(e.z || 0) + (SL_LOOK[e.type].jelly ? -10 + Math.round(Math.sin(e.anim * 1.6) * 3) : 0);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; const sw = Math.round(e.r * 1.6 * (1 - (e.z || 0) / 120)); ctx.fillRect(Math.round(e.x - sw / 2 - camX), Math.round(e.y - camY), sw, 3);
  slDraw(ctx, spr, e.x, e.y + lift, camX, camY, e.flash > 0);
  if (e.stun > 0) for (let i = 0; i < 4; i++) { const a = Game.time * 5 + i * 1.6; ctx.fillStyle = '#fff4b0'; ctx.fillRect(Math.round(e.x + Math.cos(a) * e.r * 0.8 - camX), Math.round(e.y + lift - spr.h + 4 + Math.sin(a) * 2 - camY), 1, 1); }
};
BOSS_IMPL.slgiant = {
  setup(e) { Object.assign(e, { state: 'idle', t: 1.5, phase: 1, z: 0, bodyOff: 14, split: false, arena: { cx: SL.GLADE.x * 16 + 8, cy: SL.GLADE.y * 16 + 8, r: (SL.GLADE.r - 1.2) * 16 } }); },
  immune: e => e.state === 'air' && e.z > 10,
  flash(e) { if (e.state !== 'air') { e.stun = Math.max(e.stun, 1.1); e.state = 'idle'; } },
  mult: (e, src) => (src === 'bolt' || src === 'burn' ? 1.5 : 1), // слизь шипит от огня
  update(e, dt) {
    const g = Game, p = g.player;
    e.flash -= dt; e.anim += dt; e.contactCd -= dt;
    if (!e.split && e.hp < e.maxHp * 0.5) { // теряет куски
      e.split = true; e.phase = 2; g.toast('Великан теряет куски слизи!', '#8fd14f'); FX.addTrauma(0.5);
      for (let i = 0; i < 3; i++) { const s = makeEnemy('slgreen', e.level, e.x + Math.cos(i * 2.1) * 26, e.y + Math.sin(i * 2.1) * 16); s.aggro = true; s.summoned = true; g.enemies.push(s); }
    }
    if (e.stun > 0) { e.stun -= dt; return; }
    const fast = e.hp < e.maxHp * 0.25 ? 0.6 : e.phase === 2 ? 0.8 : 1;
    if (slJumpUpdate(e, dt, { air: 0.75 * fast + 0.15, height: 46, rest: 0.9 * fast, ring: e.phase === 2 ? 12 : 9, trauma: 0.6 })) return;
    if (e.state === 'rest') { e.t -= dt; if (e.t <= 0) { e.state = 'idle'; e.t = 0.6; } return; }
    // ползёт к герою, потом прыгает
    const d = dist(e.x, e.y, p.x, p.y);
    if (d > 8) moveBox(g.map, e, (p.x - e.x) / d * e.def.speed * 0.6 * dt, (p.y - e.y) / d * e.def.speed * 0.6 * dt, true);
    e.x = clamp(e.x, e.arena.cx - e.arena.r, e.arena.cx + e.arena.r); e.y = clamp(e.y, e.arena.cy - e.arena.r, e.arena.cy + e.arena.r);
    e.t -= dt;
    if (e.t <= 0) slStartJump(e, p.x + p.kbx * 0.2, p.y + p.kby * 0.2, 0.55 * fast, e.arena);
    if (d < e.r + 8 && e.contactCd <= 0 && hurtPlayer(e.atk, e.x, e.y)) e.contactCd = 1;
  },
  draw: slBossDraw,
  glow(ctx, e, camX, camY) { const y = Math.round(e.y - (e.z || 0) - e.r * 0.85 - camY), x = Math.round(e.x - camX); ctx.fillStyle = '#e8ff8f'; ctx.fillRect(x - 6, y, 2, 1); ctx.fillRect(x + 5, y, 2, 1); },
  loot(e, x, y) { dropPickup('item', x, y, { item: fixedItem('goo_blade') }); dropPickup('mat', x, y, { mat: 'light', amount: 4 }); dropPickup('mat', x, y, { mat: 'dark', amount: 1 }); },
};

// ---------- мини-босс: Медузий Страж (лагуна) ----------
BOSS_IMPL.sljellyguard = {
  setup(e) { Object.assign(e, { state: 'idle', t: 2, phase: 1, cycle: 0, bodyOff: 22, called: false, home: { x: SL.LAGOON.x * 16 + 8, y: SL.LAGOON.y * 16 + 8 } }); },
  immune: () => false,
  flash(e) { e.stun = Math.max(e.stun, 1.6); FX.text(e.x, e.y - 40, 'ОСЛЕПЛЁН!', '#fff4b0'); },
  mult: (e, src) => (e.stun > 0 ? 1.4 : 1), // оглушённый Вспышкой — уязвимее
  update(e, dt) {
    const g = Game, p = g.player;
    e.flash -= dt; e.anim += dt; e.contactCd -= dt;
    if (!e.called && e.hp < e.maxHp * 0.5) {
      e.called = true; e.phase = 2; g.toast('Медузий Страж зовёт медузников!', '#f07ab8');
      for (let i = 0; i < 3; i++) { const s = makeEnemy('sljelly', e.level, e.home.x + Math.cos(i * 2.1) * 40, e.home.y + Math.sin(i * 2.1) * 30); s.aggro = true; s.summoned = true; g.enemies.push(s); }
    }
    if (e.stun > 0) { e.stun -= dt; return; }
    // плавает по кругу над прудом
    const a = e.anim * (e.phase === 2 ? 0.7 : 0.5);
    e.x = lerp(e.x, e.home.x + Math.cos(a) * 34, Math.min(1, dt * 2)); e.y = lerp(e.y, e.home.y + Math.sin(a) * 22, Math.min(1, dt * 2));
    e.t -= dt;
    if (e.t <= 0) {
      const kind = ['volley', 'rings', 'volley', 'rain'][e.cycle++ % 4], f = e.phase === 2 ? 0.75 : 1;
      if (kind === 'volley') { const a0 = Math.atan2(p.cy - (e.y - 22), p.x - e.x); for (let k = -2; k <= 2; k++) slGoo(e.x, e.y - 22, a0 + k * 0.22, 95, e.atk * 0.8, 'bubble'); Sfx.play('shoot'); e.t = 1.8 * f; }
      else if (kind === 'rings') { for (let k = 0; k < 3; k++) g.telegraphs.push({ x: e.x, y: e.y, r: 28 + k * 22, t: 0.7 + k * 0.45, max: 0.7 + k * 0.45, atk: e.atk, col: '#ffc8e8', colors: ['#f07ab8', '#ffffff'] }); Sfx.play('immune'); e.t = 2.6 * f; }
      else { for (let k = 0; k < (e.phase === 2 ? 5 : 3); k++) { const t = 0.9 + k * 0.2; g.telegraphs.push({ x: p.x + rand(-30, 30), y: p.y + rand(-22, 22), r: 14, t, max: t, atk: e.atk * 1.1, col: '#9cd1ff', colors: ['#9cd1ff', '#ffffff'] }); } e.t = 2.2 * f; }
    }
    if (dist(e.x, e.y, p.x, p.y) < e.r + 6 && e.contactCd <= 0 && hurtPlayer(e.atk, e.x, e.y)) e.contactCd = 1;
  },
  draw: slBossDraw,
  glow(ctx, e, camX, camY) {
    const y = Math.round(e.y - 10 + Math.sin(e.anim * 1.6) * 3 - e.r * 0.9 - camY), x = Math.round(e.x - camX);
    ctx.fillStyle = Math.sin(e.anim * 8) > 0 ? '#ffc8e8' : '#ffffff'; ctx.fillRect(x - 5, y, 2, 1); ctx.fillRect(x + 4, y, 2, 1);
    for (let k = 0; k < 4; k++) { ctx.fillStyle = '#9cd1ff'; ctx.fillRect(Math.round(x + (k - 1.5) * 8 + Math.sin(e.anim * 5 + k) * 2), Math.round(y + e.r + 6 + Math.sin(e.anim * 4 + k) * 2), 1, 1); }
  },
  loot(e, x, y) { dropPickup('item', x, y, { item: fixedItem('jelly_amulet') }); dropPickup('mat', x, y, { mat: 'light', amount: 4 }); dropPickup('mat', x, y, { mat: 'dark', amount: 1 }); },
};

// ---------- босс: Король Слизней (дворец) ----------
BOSS_IMPL.slking = {
  setup(e) { Object.assign(e, { state: 'idle', t: 2, phase: 1, cycle: 0, z: 0, bodyOff: 20, summonT: 9, arena: { cx: SL.PALACE.x * 16 + 8, cy: SL.PALACE.y * 16 + 8, r: (SL.PALACE.r - 3) * 16 } }); },
  immune: e => e.state === 'air' && e.z > 12,
  flash(e) { if (e.state !== 'air') { e.stun = Math.max(e.stun, 1.2); if (e.state === 'roll' || e.state === 'wind') e.state = 'idle'; FX.text(e.x, e.y - 50, 'ЗАЖМУРИЛСЯ!', '#fff4b0'); } },
  mult: (e, src) => (src === 'bolt' || src === 'burn' ? 1.6 : 1),
  update(e, dt) {
    const g = Game, p = g.player;
    e.flash -= dt; e.anim += dt; e.contactCd -= dt;
    const newPhase = e.hp < e.maxHp * 0.3 ? 3 : e.hp < e.maxHp * 0.6 ? 2 : 1;
    if (newPhase > e.phase) {
      e.phase = newPhase; Sfx.play('boss'); FX.addTrauma(0.8); Music.duck(-10, 1);
      g.toast(newPhase === 2 ? 'Король Слизней злится: с потолка капает слизь!' : 'Король Слизней в ярости: он катится по залу!', '#8fd14f');
    }
    if (e.stun > 0) { e.stun -= dt; return; }
    e.summonT -= dt;
    if (e.summonT <= 0) { // зовёт подданных
      e.summonT = e.phase === 1 ? 12 : 9;
      const alive = g.enemies.filter(q => q.summoned && !q.dead).length;
      for (let i = 0; i < Math.min(2, 4 - alive); i++) { const s = makeEnemy(e.phase >= 2 && i === 0 ? 'slsplit' : 'slgreen', e.level, e.x + (i ? 40 : -40), e.y + 10); s.aggro = true; s.summoned = true; g.enemies.push(s); FX.burst(s.x, s.y - 6, 10, ['#6fcf5a', '#a8ee80'], 50, 0.5); }
    }
    const f = e.phase === 3 ? 0.65 : e.phase === 2 ? 0.8 : 1;
    if (slJumpUpdate(e, dt, { air: 0.85 * f + 0.15, height: 60, rest: 1.0 * f, ring: e.phase >= 2 ? 16 : 12, trauma: 0.8 })) return;
    if (e.state === 'wind') { e.t -= dt; if (e.t <= 0) { e.state = 'roll'; e.t = 1.2; Sfx.play('dash'); } return; }
    if (e.state === 'roll') { // катится и отскакивает от стен
      e.t -= dt; e.x += e.lx * 230 * dt; e.y += e.ly * 230 * dt;
      const A = e.arena, dx = e.x - A.cx, dy = e.y - A.cy, d = Math.hypot(dx, dy);
      if (d > A.r) { const nx = dx / d, ny = dy / d, dot = e.lx * nx + e.ly * ny; e.lx -= 2 * dot * nx; e.ly -= 2 * dot * ny; e.x = A.cx + nx * A.r; e.y = A.cy + ny * A.r; FX.addTrauma(0.3); Sfx.play('slam'); FX.burst(e.x, e.y, 14, e.def.colors, 80, 0.4); }
      if (dist(e.x, e.y, p.x, p.y) < e.r + 6 && e.contactCd <= 0 && hurtPlayer(e.atk * 1.4, e.x, e.y)) e.contactCd = 0.8;
      if (e.t <= 0) { e.state = 'rest'; e.t = 0.9; }
      return;
    }
    if (e.state === 'rest') { e.t -= dt; if (e.t <= 0) { e.state = 'idle'; e.t = 0.5; } return; }
    const d = dist(e.x, e.y, p.x, p.y);
    if (d > 10) { e.x += (p.x - e.x) / d * e.def.speed * 0.5 * dt; e.y += (p.y - e.y) / d * e.def.speed * 0.5 * dt; }
    e.t -= dt;
    if (e.t <= 0) {
      const kind = e.phase === 3 ? ['jump', 'roll', 'rain', 'roll'][e.cycle++ % 4] : e.phase === 2 ? ['jump', 'rain', 'jump'][e.cycle++ % 3] : 'jump';
      if (kind === 'jump') slStartJump(e, p.x, p.y, 0.6 * f, e.arena);
      else if (kind === 'roll') { const a = Math.atan2(p.y - e.y, p.x - e.x); e.lx = Math.cos(a); e.ly = Math.sin(a); e.state = 'wind'; e.t = 0.6; }
      else { for (let k = 0; k < 6; k++) { const t = 0.9 + k * 0.15; g.telegraphs.push({ x: p.x + rand(-40, 40), y: p.y + rand(-30, 30), r: 15, t, max: t, atk: e.atk, col: '#a8ee80', colors: e.def.colors }); } e.t = 1.6; Sfx.play('immune'); }
      if (kind === 'rain') e.t = 1.6;
    }
    if (d < e.r + 6 && e.contactCd <= 0 && hurtPlayer(e.atk, e.x, e.y)) e.contactCd = 1;
  },
  draw: slBossDraw,
  glow(ctx, e, camX, camY) {
    const y = Math.round(e.y - (e.z || 0) - e.r * 0.85 - camY), x = Math.round(e.x - camX);
    ctx.fillStyle = e.phase === 3 ? '#ff5a5a' : '#ffd84f'; ctx.fillRect(x - 8, y, 3, 1); ctx.fillRect(x + 6, y, 3, 1);
    if (Math.sin(e.anim * 4) > 0.3) { ctx.fillStyle = '#fff4b0'; ctx.fillRect(x - 2, Math.round(y - e.r * 0.95 - 4), 1, 1); }
  },
  loot(e, x, y) { dropPickup('item', x, y, { item: fixedItem('slime_crown') }); for (const [k, n] of [['light', 6], ['dark', 3], ['star', 2]]) dropPickup('mat', x, y, { mat: k, amount: n }); },
};

// ---------- вещи из слизи ----------
Object.assign(POWERS, { slime: { name: 'Вязкость', desc: 'враг вязнет в слизи и замедляется вдвое на 2 с', color: '#8fd14f' } });
Object.assign(POWER_BLADE, { slime: ['#3c8a3f', '#b8e65a'] });
Object.assign(SLOT_NAMES, { consumable: 'Зелье' });
Object.assign(FIXED_ITEMS, {
  jelly_sword: () => ({ slot: 'weapon', name: 'Желейный меч', rarity: 'rare', ilvl: 6, power: 'slime', icon: 'sw_jelly', mods: [{ stat: 'atk', kind: 'flat', value: 7 }], value: 160 }),
  goo_blade: () => ({ slot: 'weapon', name: 'Студенистый клинок', rarity: 'epic', ilvl: 8, power: 'slime', icon: 'sw_goo', mods: [{ stat: 'atk', kind: 'flat', value: 10 }, { stat: 'crit', kind: 'flat', value: 0.06 }], value: 300 }),
  jelly_armor: () => ({ slot: 'armor', name: 'Желейный доспех', rarity: 'rare', ilvl: 6, icon: 'ar_jelly', mods: [{ stat: 'def', kind: 'flat', value: 6 }, { stat: 'maxHp', kind: 'flat', value: 25 }], value: 160 }),
  bubble_mail: () => ({ slot: 'armor', name: 'Пузырчатая броня', rarity: 'epic', ilvl: 8, icon: 'ar_bubble', mods: [{ stat: 'def', kind: 'flat', value: 9 }, { stat: 'maxHp', kind: 'flat', value: 40 }, { stat: 'speed', kind: 'flat', value: 0.05 }], value: 280 }),
  slimeking_shell: () => ({ slot: 'armor', name: 'Панцирь Короля Слизней', rarity: 'legendary', ilvl: 11, icon: 'ar_slimeking', mods: [{ stat: 'def', kind: 'flat', value: 14 }, { stat: 'maxHp', kind: 'flat', value: 70 }, { stat: 'lifesteal', kind: 'flat', value: 0.04 }], value: 600 }),
  goo_drop: () => ({ slot: 'amulet', name: 'Капля-оберег', rarity: 'uncommon', ilvl: 4, icon: 'am_goo', mods: [{ stat: 'maxHp', kind: 'flat', value: 15 }, { stat: 'lightRegen', kind: 'flat', value: 0.5 }], value: 70 }),
  bubble_charm: () => ({ slot: 'amulet', name: 'Пузырь-талисман', rarity: 'rare', ilvl: 6, icon: 'am_bubble', mods: [{ stat: 'crit', kind: 'flat', value: 0.06 }, { stat: 'speed', kind: 'flat', value: 0.05 }], value: 150 }),
  jelly_amulet: () => ({ slot: 'amulet', name: 'Медузий амулет', rarity: 'epic', ilvl: 8, icon: 'am_jelly', mods: [{ stat: 'lightRegen', kind: 'flat', value: 1.5 }, { stat: 'def', kind: 'flat', value: 3 }], value: 260 }),
  slime_crown: () => ({ slot: 'amulet', name: 'Желейная корона', rarity: 'legendary', ilvl: 11, icon: 'am_slimecrown', mods: [{ stat: 'atk', kind: 'flat', value: 6 }, { stat: 'maxHp', kind: 'flat', value: 40 }, { stat: 'lifesteal', kind: 'flat', value: 0.05 }], value: 550 }),
  glow_jar: () => ({ slot: 'lantern', name: 'Банка со светляком', rarity: 'rare', ilvl: 6, icon: 'ln_jar', mods: [{ stat: 'maxLight', kind: 'flat', value: 30 }, { stat: 'lightRegen', kind: 'flat', value: 0.8 }], value: 170 }),
  // зелья из слизи пьются прямо из сумки
  jelly_potion: () => ({ slot: 'consumable', use: 'heal', name: 'Желейное зелье', rarity: 'uncommon', ilvl: 1, icon: 'pt_jelly', mods: [], value: 12 }),
  bubble_elixir: () => ({ slot: 'consumable', use: 'power', name: 'Пузырьковый эликсир', rarity: 'rare', ilvl: 1, icon: 'pt_bubble', mods: [], value: 25 }),
  sticky_brew: () => ({ slot: 'consumable', use: 'guard', name: 'Липкий отвар', rarity: 'rare', ilvl: 1, icon: 'pt_sticky', mods: [], value: 25 }),
  slime_oil: () => ({ slot: 'consumable', use: 'light', name: 'Слизневое масло', rarity: 'uncommon', ilvl: 1, icon: 'pt_slimeoil', mods: [], value: 10 }),
});
const SL_DRINK = {
  heal: { text: 'Лечит 60% здоровья', act: p => { const h = p.heal(p.stats.maxHp * 0.6); FX.text(p.x, p.y - 24, '+' + Math.round(h), '#8fd14f'); } },
  power: { text: 'Атака +35% на 40 с', act: p => { p.buffs.power = 40; } },
  guard: { text: 'Урон по тебе −35% на 40 с', act: p => { p.buffs.guard = 40; } },
  light: { text: 'Фонарь заправлен до краёв', act: p => { p.light = p.stats.maxLight; } },
};
Object.assign(ITEM_DESC, {
  jelly_sword: 'Клинок из застывшей слизи. Враги вязнут в нём и двигаются вдвое медленнее.',
  goo_blade: 'Выдран из брюха Слизня-Великана. Липкий, острый и очень злой.',
  jelly_armor: 'Доспех из упругого желе: удары вязнут в нём и гаснут.',
  bubble_mail: 'Пузыри внутри брони лопаются под ударом и толкают тебя вперёд.',
  slimeking_shell: 'Панцирь, сброшенный Королём Слизней. Пьёт силу врагов.',
  goo_drop: 'Капля из Слизневого моря. Тёплая и пахнет мятой.',
  bubble_charm: 'Пузырь, который никогда не лопается. Говорят, приносит удачу.',
  jelly_amulet: 'Сердце Медузьего Стража. Тихо светится и копит свет.',
  slime_crown: 'Корона Короля Слизней. Липкая, но настоящая.',
  glow_jar: 'В банке живёт светляк-слизень. Светит сам, даже без масла.',
  jelly_potion: 'Зелёное желе в колбе. Лечит 60% здоровья. Пьётся прямо из сумки.',
  bubble_elixir: 'Шипучая оранжевая слизь. Атака +35% на 40 секунд.',
  sticky_brew: 'Голубая липкая слизь обволакивает кожу. Урон по тебе −35% на 40 секунд.',
  slime_oil: 'Светящаяся слизь. Заправляет фонарь до краёв.',
});
Object.assign(SHOPS, {
  sl_potions: { title: 'ЗЕЛЬЯ ШЛЁПЫ', color: '#8fd14f', goods: [
    { kind: 'item', id: 'jelly_potion', price: 30 }, { kind: 'item', id: 'slime_oil', price: 25 },
    { kind: 'item', id: 'bubble_elixir', price: 55 }, { kind: 'item', id: 'sticky_brew', price: 55 },
    { kind: 'item', id: 'goo_drop', price: 90 }, { kind: 'item', id: 'bubble_charm', price: 180, mats: { light: 2 } },
  ] },
  sl_gear: { title: 'КУЗНЯ ГЕЛЯ', color: '#3fc4a8', goods: [
    { kind: 'item', id: 'jelly_sword', price: 200 }, { kind: 'item', id: 'jelly_armor', price: 190 },
    { kind: 'item', id: 'glow_jar', price: 240 }, { kind: 'item', id: 'bubble_mail', price: 340, mats: { light: 3, dark: 1 } },
  ] },
});
Object.assign(SHOP_OWNER, { sl_potions: 'Шлёпы', sl_gear: 'Геля' });
Object.assign(CHESTS, {
  chest_sl1: { gold: 50, potions: 2, mats: { light: 3 } },
  chest_sl2: { gold: 70, mats: { light: 2, dark: 1 }, item: { slot: 'amulet', ilvl: 7, rarity: 'rare' } },
  chest_sl3: { gold: 60, potions: 1, item: { slot: 'weapon', ilvl: 7, rarity: 'rare' } },
  chest_sl4: { gold: 160, mats: { star: 1, dark: 2 }, item: { slot: 'lantern', ilvl: 10, rarity: 'epic' } },
});
Object.assign(QUESTS, { q_slimeking: { title: 'Король Слизней', desc: 'Освободи деревню Студенец', type: 'flag', target: 'slkingDead', count: 1, xp: 200, gold: 120, item: 'slimeking_shell' } });

// ---------- мир ----------
const SlimeWorld = {
  critters: [], fish: [], fishT: 1, trail: [],
  isBoss: t => SL_BOSSES.includes(t),
  // зелёный разлом в Шепчущем лесу
  unlock(quiet) {
    const g = Game, f = g.flags; if (f.slimePortal) return;
    const q = nearestWalkable(g.maps.over, 44, 22);
    f.slimePortal = { x: Math.floor(q.x / TILE), y: Math.floor((q.y - 12) / TILE) };
    if (g.map === g.maps.over) this.applyOverworld(g.maps.over);
    if (quiet) return;
    g.toast('В Шепчущем лесу открылся зелёный разлом!', '#8fd14f'); g.showBanner('Разлом Слизней');
    g.hint('slimeportal', 'Капля и Часы открыли зелёный разлом в Шепчущем лесу, к востоку от города. На карте мира [M] он отмечен целью.');
    Sfx.play('shield'); FX.addTrauma(0.3);
  },
  applyOverworld(m) {
    const s = Game.flags.slimePortal; if (!s) return;
    const i = s.y * m.w + s.x, was = m.t[i];
    if (was !== T.SL_PORTAL) tset(m, s.x, s.y, T.SL_PORTAL, OVERLAY.has(was) ? m.b[i] : was); // под разломом — та земля, что была
    if (!m.lights.some(l => l.slime)) m.lights.push({ x: s.x * TILE + 8, y: s.y * TILE + 8, r: 40, slime: true });
  },
  enter() { this.arrive(); }, // старые сохранения с разломом в лесу
  restPoint() { return { map: 'slime', x: (SL.PORTAL.x + 2) * TILE + 8, y: SL.PORTAL.y * TILE + 12 }; },
  // прибытие через портал слизней (после катсцены «Сто лет»): начинается экскурсия
  arrive() {
    const g = Game, f = g.flags;
    Object.assign(f, { slimeVisited: true, slimeArrived: true });
    Sfx.play('shield'); FX.screenFlash(0.6, '#8fd14f');
    g.enterMap('slime', (SL.PORTAL.x + 2) * TILE + 8, SL.PORTAL.y * TILE + 12); g.state = 'play'; g.fade = 1;
    g.rest = this.restPoint(); // смерть возвращает к порталу слизней, а не домой
    Tour.begin();
    g.saveGame();
    g.hint('slimein', 'Здесь всё из слизи: земля, деревья, море, даже жители. Огонь бьёт слизней сильнее.');
  },
  exit() {
    const g = Game; if (!g.flags.slimePortal) this.unlock(true); // попали сюда без разлома (режим разработчика) — откроем его
    const s = g.flags.slimePortal; Sfx.play('shield');
    const q = nearestWalkable(g.maps.over, s.x, s.y + 1);
    g.enterMap('over', q.x, q.y); g.saveGame();
  },
  onEnter(g, m) { // жители-звери и рыбы при входе на карту
    this.critters = (m.critters || []).map(c => ({ ...c, hx: c.x, hy: c.y, vx: 0, vy: 0, t: rand(0, 2), anim: rand(0, 6), dir: 'down' }));
    this.fish = []; this.trail = []; SlPuddles.list = [];
    if (g.flags.slgiantDead && g.flags.sljellyDead) this.openGate(m, false);
    Tour.restore(); // проводник Бульк на своей остановке
  },
  spawnBosses(g, m) {
    const L = Math.max(4, g.player.level), f = g.flags;
    if (!f.slgiantDead) g.enemies.push(makeEnemy('slgiant', L, SL.GLADE.x * TILE + 8, SL.GLADE.y * TILE + 8));
    if (!f.sljellyDead) g.enemies.push(makeEnemy('sljellyguard', L, SL.LAGOON.x * TILE + 8, SL.LAGOON.y * TILE + 8));
    if (!f.slkingDead) { const k = makeEnemy('slking', L, SL.PALACE.x * TILE + 8, (SL.PALACE.y - 1) * TILE + 8); g.enemies.push(k); }
  },
  openGate(m, announce) {
    for (const i of m.membrane || []) if (m.t[i] === T.SL_MEMBRANE) m.t[i] = T.SL_PATH;
    if (!announce) return;
    const g = Game; Sfx.play('shield'); FX.addTrauma(0.4); g.showBanner('Пузырь на воротах лопнул');
    g.toast('Пузырь на воротах дворца лопнул! Король Слизней ждёт', '#8fd14f');
  },
  bossIntro(b) {
    const g = Game, n = { slgiant: ['Слизень-Великан', 'Великан прыгает туда, где ты стоишь: тень на земле — место удара. Уходи рывком [Пробел]. Огонь жжёт слизь.'], sljellyguard: ['Медузий Страж', 'Страж бьёт током по кругу и пускает пузыри. Вспышка [L] ослепляет его, и он получает больше урона.'], slking: ['Король Слизней', 'Король прыгает, зовёт подданных, роняет капли с потолка, а в ярости катится по залу. Искра [K] бьёт слизь сильнее.'] }[b.type];
    g.showBanner(n[0]); g.hint('boss_' + b.type, n[1]);
  },
  bossDefeated(e) {
    const g = Game, f = g.flags;
    g.bossActive = false;
    FX.screenFlash(0.6, '#e8ff9a'); FX.addTrauma(0.8); FX.stop(0.12); Sfx.play('boss'); Music.duck(-12, 1.2);
    for (let i = 0; i < 3; i++) FX.burst(e.x + rand(-12, 12), e.y - e.r + rand(-8, 8), 26, e.def.colors, 120, 1);
    for (const s of g.enemies) if (s.summoned) s.dead = true;
    if (e.type === 'slgiant') { f.slgiantDead = true; g.toast('Слизень-Великан растёкся лужей!', '#fff4b0'); }
    if (e.type === 'sljellyguard') { f.sljellyDead = true; g.toast('Медузий Страж лопнул!', '#fff4b0'); }
    if ((e.type === 'slgiant' || e.type === 'sljellyguard') && f.slgiantDead && f.sljellyDead) this.openGate(g.map, true);
    if (e.type === 'slking') {
      f.slkingDead = true; g.showBanner('Король Слизней повержен');
      g.toast('Король Слизней повержен! Возвращайся к старосте Студню', '#fff4b0');
      for (let i = 0; i < 6; i++) setTimeout(() => FX.burst(e.x + rand(-60, 60), e.y + rand(-50, 30), 20, ['#8fd14f', '#ffd84f', '#9cd1ff', '#ff8cc8'], 90, 1), i * 180);
    }
  },
  questText() {
    const f = Game.flags, n = (f.slgiantDead ? 1 : 0) + (f.sljellyDead ? 1 : 0);
    if (f.slkingDead) return 'Вернись к старосте Студню';
    return n < 2 ? `Победи стражей пузыря ${n}/2` : 'Победи Короля во дворце';
  },
  // жители
  talk(g, n) {
    const f = g.flags, p = g.player, q = g.quests.q_slimeking;
    switch (n.id) {
      case 'sl_elder':
        if (q.state === 'locked') return g.say('sl_elder', [
          'Ох! Человек! Да ещё и с фонарём... Добро пожаловать в Студенец, деревню слизней.',
          'Беда у нас, {путник|путница}. Наш Король Слизней проглотил Сердце моря и сошёл с ума.',
          'Он заперся во дворце на северо-востоке, а через разлом гонит слизней в ваш лес.',
          'Ворота дворца держит волшебный пузырь. Его хранят двое: Слизень-Великан на северной поляне и Медузий Страж в лагуне на юге.',
          'Победи их, и пузырь лопнет. А потом... верни нам доброго Короля.',
        ], () => g.startQuest('q_slimeking'));
        if (q.state === 'active' && f.slkingDead) return g.say('sl_elder', ['Студенец снова дышит! Море успокоилось, а Король... Король уснул и видит добрые сны.', 'Прими его панцирь. Он сбросил его, когда пришёл в себя. Ты {заслужил|заслужила}.'], () => { g.completeQuest('q_slimeking'); FX.burst(n.x, n.y - 10, 30, ['#8fd14f', '#ffd84f', '#ff8cc8'], 90, 1); });
        if (q.state === 'done') return g.say('sl_elder', ['Заходи, {друг|подруга}! В Студенце тебе всегда рады. Желе за наш счёт!']);
        return g.say('sl_elder', [this.questText() + '.', 'Слизь боится огня: Искра [K] жжёт её сильнее. А за зельями — к Шлёпе.']);
      case 'sl_trader': return g.say('sl_trader', ['Свежие зелья из слизи! Пьются прямо из сумки, булькают в животе. Брать будешь?'], () => Shop.open('sl_potions'));
      case 'sl_smith': return g.say('sl_smith', ['Я Гель, кузнец. Кую из застывшей слизи: мечи липнут к врагам, доспехи пружинят.'], () => Shop.open('sl_gear'));
      case 'sl_fisher':
        if (!f.slFisherGift) return g.say('sl_fisher', ['Тише... рыба клюёт. Видишь, как прыгают слизнерыбки над волнами?', 'Слизневое море тёплое, но купаться не советую: засосёт. Держи желе — на удачу.'], () => { f.slFisherGift = true; if (p.inventory.length < BAG_SIZE) { p.inventory.push(fixedItem('jelly_potion')); g.toast('Получено: Желейное зелье (в сумке)', '#8fd14f'); } else { p.potions.heal++; g.toast('Получено: зелье лечения', '#8fd14f'); } Sfx.play('potion'); });
        return g.say('sl_fisher', [f.sljellyDead ? 'С тех пор как Страж лопнул, рыба вернулась в лагуну!' : 'Медузий Страж распугал всю рыбу в лагуне. Эх...']);
      case 'sl_kid': return g.say('sl_kid', [pick(['А правда, что у людей внутри не желе? Фу-у!', 'Я умею прыгать выше всех! Ну, почти выше всех.', 'Мама говорит, зайцы-слизни пугливые. Не гоняйся за ними!', 'Король раньше катал нас на спине. Верни его, а?'])]);
      case 'sl_guide': return g.say('sl_guide', [pick([
        'Домой тебя вернут только Часы: открой их, вкладка «Домой». Но тогда наш мир закроется насовсем — не спеши!',
        'Слизь боится огня. Искра [K] жжёт её сильнее, а горящий фонарь — лучший друг в Студенистом лесу.',
        'Староста Студень у костра. Если у него есть для тебя дело — не откладывай.',
        'Мы строили портал сто лет. Ты бы видел{|а}, как Пип таскал капельки — по одной!',
      ])]);
      case 'sl_guard': return g.say('sl_guard', [f.slgiantDead && f.sljellyDead ? (f.slkingDead ? 'Ворота открыты, а во дворце тишина. Спасибо тебе.' : 'Пузырь лопнул! Король там, внутри. Удачи...') : `Ворота держит пузырь. Стражи живы: ${(f.slgiantDead ? 0 : 1) + (f.sljellyDead ? 0 : 1)} из 2.`]);
    }
  },
  // зелья из сумки
  drink(item) {
    const g = Game, p = g.player, D = SL_DRINK[item.use];
    if (!D) return;
    p.inventory = p.inventory.filter(i => i.uid !== item.uid);
    D.act(p); Sfx.play('potion'); FX.burst(p.x, p.y - 10, 12, ['#8fd14f', '#e8ff9a', '#ffffff'], 50, 0.5);
    g.toast((D.verb || 'Выпито') + ': ' + item.name + ' — ' + D.text, '#8fd14f');
  },
  // каждый кадр в мире слизней
  update(dt) {
    const g = Game; if (!g.map || g.map.id !== 'slime' || dt <= 0) return;
    const p = g.player, m = g.map;
    SlPuddles.update(dt);
    const onArch = tget(m, Math.floor(p.x / TILE), Math.floor(p.y / TILE)) === T.SL_ARCH; // погасший портал: подсказать дорогу домой
    if (onArch && !this.archT) { this.archT = 1; g.toast(g.flags.clockBroken ? 'Портал погас навсегда' : 'Портал погас. Домой — через Часы Безвременья, вкладка «Домой»', '#8fd14f'); }
    if (!onArch) this.archT = 0;
    for (const c of this.critters) { // зайцы прыгают, улитки ползут, крабы бегают боком; от героя убегают
      c.anim += dt; c.t -= dt;
      const d = dist(c.x, c.y, p.x, p.y), sp = c.type === 'snail' ? 6 : c.type === 'crab' ? 28 : 40;
      if (d < 40 && c.type !== 'snail') { const a = Math.atan2(c.y - p.y, c.x - p.x); c.vx = Math.cos(a) * sp * 1.6; c.vy = Math.sin(a) * sp * 1.6; c.t = 0.4; }
      else if (c.t <= 0) {
        c.t = c.type === 'bunny' ? rand(0.6, 1.8) : rand(1.5, 3.5);
        let a = Math.random() * 6.28; if (dist(c.x, c.y, c.hx, c.hy) > 50) a = Math.atan2(c.hy - c.y, c.hx - c.x);
        const s = Math.random() < 0.35 ? 0 : sp; c.vx = Math.cos(a) * s; c.vy = c.type === 'crab' ? Math.sin(a) * s * 0.3 : Math.sin(a) * s;
        if (c.type === 'bunny') c.hop = 0.3;
      }
      if (c.type === 'bunny') { c.hop = (c.hop || 0) - dt; if (c.hop <= 0) { c.vx *= 0.8; c.vy *= 0.8; } }
      moveBox(m, Object.assign(c, { hw: 3, hh: 2 }), c.vx * dt, c.vy * dt);
      if (Math.abs(c.vx) > 1) c.dir = c.vx < 0 ? 'left' : 'right';
      if (c.type === 'snail' && Math.random() < dt * 3) { this.trail.push({ x: c.x, y: c.y, life: 4 }); if (this.trail.length > 60) this.trail.shift(); }
    }
    for (const q of this.trail) q.life -= dt;
    this.trail = this.trail.filter(q => q.life > 0);
    // рыбы выпрыгивают из моря рядом с героем
    this.fishT -= dt;
    if (this.fishT <= 0) {
      this.fishT = rand(0.6, 1.6);
      for (let k = 0; k < 8; k++) {
        const tx = Math.floor((g.cam.x + rand(0, W)) / TILE), ty = Math.floor((g.cam.y + rand(0, H)) / TILE);
        if (tget(m, tx, ty) !== T.SL_SEA) continue;
        this.fish.push({ x: tx * TILE + 8, y: ty * TILE + 10, t: 0, max: rand(0.7, 1), dir: Math.random() < 0.5 ? -1 : 1, col: pick(['#ff8cc8', '#9cd1ff', '#ffd84f', '#a8ee80']), h: rand(10, 18) });
        break;
      }
    }
    for (const f of this.fish) { f.t += dt; if (f.t >= f.max && !f.splash) { f.splash = true; FX.burst(f.x + f.dir * 14, f.y, 6, ['#9cf0dc', '#ffffff'], 30, 0.3, -20); } }
    this.fish = this.fish.filter(f => f.t < f.max + 0.05);
  },
  drawFloor(c, camX, camY, t) {
    if (Game.map.id !== 'slime') return;
    for (const q of this.trail) { c.fillStyle = `rgba(232,255,154,${Math.min(0.5, q.life / 6)})`; c.fillRect(Math.round(q.x - camX), Math.round(q.y - camY), 2, 1); }
    SlPuddles.draw(c, camX, camY, t);
  },
  addToList(list, c, camX, camY, t) {
    if (Game.map.id !== 'slime') return;
    for (const cr of this.critters) {
      const L = { bunny: { pal: 'lilac', r: 3.5, acc: ['ears'] }, snail: { pal: 'yellow', r: 3.5, acc: ['shell'] }, crab: { pal: 'orange', r: 3.5, acc: ['claws'] } }[cr.type];
      const hopping = cr.type === 'bunny' && cr.hop > 0, lift = hopping ? -Math.round(Math.sin((1 - cr.hop / 0.3) * Math.PI) * 4) : 0;
      const spr = slimeCanvas({ ...L, sq: hopping ? -0.2 : Math.round(Math.sin(cr.anim * 4) * 2) * 0.04, eyes: cr.dir === 'left' ? 'left' : cr.dir === 'right' ? 'right' : 'front', mood: 'calm', top: 5 });
      list.push({ y: cr.y, d: () => { drawShadow(c, cr.x, cr.y, camX, camY, 6); slDraw(c, spr, cr.x, cr.y + lift, camX, camY, false); } });
    }
    for (const f of this.fish) { // рыбка по дуге
      const k = f.t / f.max, x = f.x + f.dir * k * 14, y = f.y - Math.sin(Math.min(1, k) * Math.PI) * f.h;
      list.push({ y: f.y + 2, d: () => {
        const X = Math.round(x - camX), Y = Math.round(y - camY), a = Math.cos(k * Math.PI) * -f.dir;
        c.fillStyle = '#0d0b14'; c.fillRect(X - 3, Y - 1, 6, 3); c.fillStyle = f.col; c.fillRect(X - 2, Y, 4, 1); c.fillRect(X + (f.dir > 0 ? -3 : 2), Y - 1 + (a > 0 ? 0 : 1), 1, 2);
        c.fillStyle = '#ffffff'; c.fillRect(X + (f.dir > 0 ? 1 : -2), Y, 1, 1);
      } });
    }
  },
};
