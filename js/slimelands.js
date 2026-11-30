'use strict';
// ============================================================
// Новые земли Мира Слизней (js/slimeworld.js): карта стала вдвое больше — 104×80 вместо 72×56.
// Старый материк остался на месте, а за внутренним Слизневым морем (два моста) лежат:
//   Ледяной Студень (северо-восток) — замёрзшая деревня, мини-босс Морозный Страж в ледяной чаще;
//   Пенные холмы (восток) — пенные гейзеры;
//   Кисельные топи (юго-запад) — потерявшиеся слизнята, мини-босс Королева Топей;
//   Джемовый вулкан (юго-восток) — лавовые реки, Огнеслизень Карамель, финальный босс Джемовый Голем.
// Сюжет после Короля Слизней: «Застывший Студень» → «Пропавшие слизнята» → «Королева Топей» → «Джемовый вулкан» → «Сердце моря».
// ============================================================
Object.assign(T, { SL_ICE: 82, SL_ICETREE: 83, SL_SWAMP: 84, SL_MUD: 85, SL_REED: 86, SL_JAM: 87, SL_LAVA: 88, SL_FOAM: 89, SL_GEYSER: 90 });
for (const id of [T.SL_ICETREE, T.SL_MUD, T.SL_REED, T.SL_LAVA, T.SL_GEYSER]) SOLID.add(id);
OPAQUE.add(T.SL_ICETREE);
for (const id of [T.SL_ICETREE, T.SL_REED]) OVERLAY.add(id);
for (const [id, rate] of [[T.SL_LAVA, 3], [T.SL_MUD, 2], [T.SL_GEYSER, 5]]) { ANIM.add(id); ANIM_RATE[id] = rate; }

const LANDS = {
  FV: { x: 88, y: 14 }, FH: { x: 96, y: 6, r: 5 }, FO: { x: 89, y: 44 },
  SH: { x: 14, y: 71, r: 6 }, VC: { x: 87, y: 70, r: 7 },
  KIDS: [{ x: 33, y: 66 }, { x: 22, y: 76 }, { x: 41, y: 74 }],
  HUTS: [[81, 10], [86, 8], [91, 16], [82, 17]],
};
const LAND_REG = { 7: 'sl_frost', 8: 'sl_foam', 9: 'sl_swamp', 10: 'sl_jam', 11: 'sl_frostheart', 12: 'sl_swampheart', 13: 'sl_crater' };
for (const k in LAND_REG) SL_REG[k] = LAND_REG[k];
Object.assign(REGIONS, {
  sl_frost: { name: 'Ледяной Студень', ambient: 0.32, drain: 0.5 },
  sl_foam: { name: 'Пенные холмы', ambient: 0.2, drain: 0.35 },
  sl_swamp: { name: 'Кисельные топи', ambient: 0.55, drain: 0.7 },
  sl_jam: { name: 'Джемовый вулкан', ambient: 0.3, drain: 0.5 },
  sl_frostheart: { name: 'Ледяная чаща', ambient: 0.45, drain: 0.7 },
  sl_swampheart: { name: 'Сердце топей', ambient: 0.6, drain: 0.8 },
  sl_crater: { name: 'Кратер вулкана', ambient: 0.35, drain: 0.7 },
});
Object.assign(SL_PAL, {
  ice: ['#0d2a3a', '#5a9ac0', '#9cd1ff', '#e8f6ff', '#ffffff'],
  mud: ['#1a1426', '#4a5a3a', '#6a7a4a', '#a8b07a', '#ffffff'],
  jam: ['#3a0d14', '#a8302a', '#e0603a', '#ffb08a', '#ffffff'],
  foam: ['#2a4a5a', '#7ab8cc', '#c8eaf4', '#ffffff', '#ffffff'],
});
Object.assign(SL_FOLK, {
  sl_frostelder: { name: 'Старейшина Иней', pal: 'ice', acc: ['beard'], r: 7 },
  sl_lost1: { name: 'Слизнёнок Тап', pal: 'yellow', acc: ['bow'], r: 4.5 },
  sl_lost2: { name: 'Слизнёнок Кап', pal: 'blue', acc: ['bow'], r: 4.5 },
  sl_lost3: { name: 'Слизнёнок Хлюп', pal: 'orange', acc: ['bow'], r: 4.5 },
  sl_jamkeeper: { name: 'Огнеслизень Карамель', pal: 'jam', acc: ['goggles'], r: 7 },
});

// ---------- тайлы ----------
function buildLandTiles() {
  const many = (n, fn, seed) => Array.from({ length: n }, (_, k) => tileCanvas(fn, seed + k * 101));
  const ground = (x, r, base, dk, lt, hi) => {
    px(x, base, 0, 0, 16, 16); speckle(x, r, dk, 7); speckle(x, r, lt, 4);
    for (let k = 0; k < 2; k++) { const i = Math.floor(r() * 11), j = 1 + Math.floor(r() * 12), w = 3 + Math.floor(r() * 3); px(x, dk, i, j, w, 2); px(x, lt, i + 1, j - 1, w - 2, 1); }
    px(x, hi, Math.floor(r() * 14), Math.floor(r() * 14));
  };
  TILESET[T.SL_ICE] = many(4, (x, r) => { ground(x, r, '#9cc8dc', '#7aa8c0', '#d8f0fa', '#ffffff'); if (r() < 0.5) { const i = 2 + Math.floor(r() * 11), j = 2 + Math.floor(r() * 11); px(x, '#ffffff', i, j - 1); px(x, '#ffffff', i - 1, j); px(x, '#ffffff', i + 1, j); px(x, '#ffffff', i, j + 1); } }, 801);
  TILESET[T.SL_FOAM] = many(4, (x, r) => { ground(x, r, '#c8e8f0', '#a0d0e0', '#ffffff', '#ffffff'); for (let k = 0; k < 2; k++) { const i = 2 + Math.floor(r() * 11), j = 2 + Math.floor(r() * 11); px(x, '#7ab8cc', i - 1, j, 3, 1); px(x, '#ffffff', i, j - 1); } }, 802);
  TILESET[T.SL_SWAMP] = many(4, (x, r) => { ground(x, r, '#4a5a3a', '#3a4a2e', '#6a7a4a', '#a8b07a'); if (r() < 0.6) px(x, '#6a4a7a', Math.floor(r() * 14), Math.floor(r() * 14), 2, 1); }, 803);
  TILESET[T.SL_JAM] = many(4, (x, r) => { ground(x, r, '#a8442a', '#7a2a1e', '#e0603a', '#ffd84f'); if (r() < 0.5) px(x, '#ffb08a', Math.floor(r() * 14), Math.floor(r() * 14), 2, 1); }, 804);
  TILESET[T.SL_MUD] = [0, 1, 2].map(f => tileCanvas((x, r) => { // топь: тёмная жижа, пузыри поднимаются
    px(x, '#2a2a22', 0, 0, 16, 16); speckle(x, r, '#3a3a2e', 10); speckle(x, r, '#4a3a5a', 4);
    for (let k = 0; k < 3; k++) { const i = (3 + k * 5 + f * 2) % 14, j = (4 + k * 4 + f * 3) % 13; px(x, '#6a7a4a', i, j, 2, 2); px(x, '#a8b07a', i, j); }
  }, 805 + f));
  TILESET[T.SL_LAVA] = [0, 1, 2].map(f => tileCanvas((x, r) => { // горячий джем течёт
    px(x, '#e0402a', 0, 0, 16, 16);
    for (let j = 0; j < 16; j += 4) { const o = (j * 3 + f * 5) % 16; px(x, '#ff8c3a', o, j, 6, 2); px(x, '#ffd84f', (o + 3) % 16, j + 1, 2, 1); }
    speckle(x, r, '#a8302a', 6); px(x, '#fff4b0', (5 + f * 4) % 15, (9 + f * 3) % 15);
  }, 808 + f));
  TILESET[T.SL_GEYSER] = [0, 1, 2, 3].map(f => tileCanvas((x, r) => { // пенный гейзер: кольцо пены, из жерла поднимаются пузыри
    ground(x, r, '#c8e8f0', '#a0d0e0', '#ffffff', '#ffffff');
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const d = Math.hypot(i + 0.5 - 8, j + 0.5 - 10); if (d < 5) px(x, d < 3 ? '#2a4a5a' : '#7ab8cc', i, j); }
    for (let k = 0; k < 3; k++) { const yy = 9 - ((f * 3 + k * 4) % 10), xx = 7 + (k % 2 ? 1 : -1) * (k === 2 ? 2 : 1); px(x, '#ffffff', xx, yy, 2, 2); }
  }, 812 + f));
  TILESET[T.SL_ICETREE] = many(3, (x, r) => { // ледяной кристалл-дерево, края прозрачные
    const rows = ['.......00.......', '......0bb0......', '......0bw0......', '.....0bbbb0.....', '.....0bwbb0.....', '....0bbbbbb0....', '....0bbwbbb0....', '...0bbbbbbbb0...', '...0bbbbbwbb0...', '..0bbbbbbbbbb0..', '..0dbbbbbbbbd0..', '...0ddbbbbdd0...', '....00dddd00....', '......0dd0......', '......0dd0......', '.......00.......'];
    const P = { 0: '#0d2a3a', b: rpick(r, ['#9cd1ff', '#b8e0ff']), w: '#ffffff', d: '#5a9ac0' };
    rows.forEach((row, j) => { for (let i = 0; i < 16; i++) if (row[i] !== '.') px(x, P[row[i]], i, j); });
  }, 815);
  TILESET[T.SL_REED] = many(3, (x, r) => { // камыш
    for (let k = 0; k < 6; k++) { const i = 2 + Math.floor(r() * 12), h = 6 + Math.floor(r() * 7); px(x, '#1a2a12', i, 15 - h, 2, h); px(x, '#5a7a3a', i, 15 - h, 1, h); px(x, '#8a5a3a', i, 14 - h, 2, 3); }
  }, 818);
}

// ---------- карта ----------
const SlimeLands = {
  ex1: y => 74 + (vnoise(y / 6, 3.3, 603) - 0.5) * 6, // западный берег восточной земли
  sy1: x => 61 + (vnoise(x / 6, 7.7, 604) - 0.5) * 5, // северный берег южной земли
  // внутреннее море: полосой между материком и новыми землями
  isSea(x, y) {
    const east = x > 59 + (vnoise(x / 6, y / 5, 501) - 0.5) * 6, south = y > 48 + (vnoise(x / 5, y / 6, 502) - 0.5) * 5;
    const ex1 = this.ex1(y), sy1 = this.sy1(x);
    return (east || south) && x < ex1 && y < sy1;
  },
  zone(x, y) { // какая из новых земель
    const eastLand = x >= this.ex1(y), southLand = y >= this.sy1(x);
    if (!eastLand && !southLand) return null;
    if (eastLand && !southLand) return y < 30 ? 'frost' : 'foam';
    if (!eastLand) return x < 46 ? 'swamp' : 'jam';
    return x < 46 ? 'swamp' : 'jam';
  },
  groundOf: z => ({ frost: T.SL_ICE, foam: T.SL_FOAM, swamp: T.SL_SWAMP, jam: T.SL_JAM })[z],
  groundAt(x, y) { const z = this.zone(x, y); return z ? this.groundOf(z) : null; },
  terrain(m) { for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const g = this.groundAt(x, y); if (g) tset(m, x, y, g); } },
  // мосты через море: на восток (от берега у деревни) и на юг (от тропы у лагуны)
  bridges(m) {
    const isWater = (x, y) => { const t = tget(m, x, y); return t === T.SL_SEA || t === T.SL_SHALLOW; };
    let x = 50; while (x < m.w - 1 && !isWater(x, 34)) x++;
    const east0 = x; while (x < m.w - 1 && (isWater(x, 34) || isWater(x, 35))) { tset(m, x, 34, T.SL_PIER); tset(m, x, 35, T.SL_PIER); x++; }
    m.bridgeE = { x0: east0, x1: x, y: 34.5 };
    let y = 44; while (y < m.h - 1 && !isWater(26, y)) y++;
    const south0 = y; while (y < m.h - 1 && (isWater(26, y) || isWater(27, y))) { tset(m, 26, y, T.SL_PIER); tset(m, 27, y, T.SL_PIER); y++; }
    m.bridgeS = { x: 26.5, y0: south0, y1: y };
  },
  segs(m) {
    const e = m.bridgeE, s = m.bridgeS, F = LANDS.FV, O = LANDS.FO, V = LANDS.VC, H = LANDS.SH;
    return [[[e.x1, 34.5], [84, 34]], [[84, 34], [O.x, O.y]], [[84, 34], [86, 22]], [[86, 22], [F.x, F.y]], [[F.x, F.y], [93, 9]],
      [[O.x, O.y], [88, 56]], [[88, 56], [V.x, V.y - V.r - 1]],
      [[26.5, s.y1], [26, 66]], [[26, 66], [33, 66]], [[26, 66], [H.x + H.r + 2, 69]], [[26, 66], [44, 68]], [[44, 68], [60, 66]], [[60, 66], [71, 66]], [[71, 66], [V.x - V.r - 1, V.y]],
      [[33, 66], [41, 74]], [[26, 66], [22, 76]]];
  },
  // деревья, камни, топи, лава, гейзеры, деревня и арены
  flora(m) {
    const segs = this.segs(m), pd = (x, y) => Math.min(...segs.map(([a, b]) => segDist(x, y, a[0], a[1], b[0], b[1])));
    const d2 = (x, y, o) => Math.hypot(x - o.x, y - o.y), F = LANDS.FH, H = LANDS.SH, V = LANDS.VC;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const z = this.zone(x, y); if (!z) continue;
      const t = tget(m, x, y); if (t === T.SL_SAND || t === T.SL_PIER) continue;
      const e = Math.min(x, y, m.w - 1 - x, m.h - 1 - y), h = hash2(x, y, 711), p = pd(x, y);
      const tree = { frost: T.SL_ICETREE, foam: T.SL_TREE, swamp: T.SL_TREE, jam: T.SL_ROCK }[z];
      if (e < 2 || (e < 3 && h < 0.6)) { tset(m, x, y, tree); continue; } // кромка мира
      // арены: кольцо, вход с одной стороны, внутри чисто
      const fh = d2(x, y, F), sh = d2(x, y, H), vc = d2(x, y, V);
      if (fh < F.r) { tset(m, x, y, T.SL_ICE); continue; }
      if (fh < F.r + 1 && !(x < F.x && y > F.y)) { tset(m, x, y, T.SL_ICETREE); continue; }
      if (sh < H.r) { tset(m, x, y, T.SL_SWAMP); continue; }
      if (sh < H.r + 1 && !(x > H.x && Math.abs(y - H.y) < 2.5)) { tset(m, x, y, T.SL_REED); continue; }
      if (vc < V.r) { tset(m, x, y, T.SL_JAM); continue; }
      if (vc < V.r + 1.2 && !((x < V.x && Math.abs(y - V.y) < 2) || (y < V.y && Math.abs(x - V.x) < 2))) { tset(m, x, y, vc < V.r + 0.6 ? T.SL_ROCK : T.SL_LAVA); continue; }
      if (p < 1.3) { tset(m, x, y, { frost: T.SL_FOAM, foam: T.SL_SAND, swamp: T.SL_PATH, jam: T.SL_SAND }[z]); continue; } // тропа под стать земле
      if (p < 2.2 || d2(x, y, LANDS.FV) < 6) continue;
      if (z === 'frost') { if (h < 0.17) tset(m, x, y, T.SL_ICETREE); else if (h < 0.21) tset(m, x, y, T.SL_ROCK); }
      else if (z === 'foam') { if (h < 0.05) tset(m, x, y, T.SL_GEYSER); else if (h < 0.11) tset(m, x, y, T.SL_BUSH); else if (h < 0.14) tset(m, x, y, T.SL_TREE); }
      else if (z === 'swamp') { if (vnoise(x / 4, y / 4, 712) > 0.64) tset(m, x, y, T.SL_MUD); else if (h < 0.12) tset(m, x, y, T.SL_REED); else if (h < 0.2) tset(m, x, y, T.SL_TREE); }
      else { if (vnoise(x / 5, y / 3, 713) > 0.68 && vc > V.r + 3) tset(m, x, y, T.SL_LAVA); else if (h < 0.07) tset(m, x, y, T.SL_ROCK); }
    }
    // замёрзшая деревня: хижины-купола, свет в окнах
    for (const [hx, hy] of LANDS.HUTS) { for (let k = 0; k < 3; k++) { tset(m, hx + k, hy, k === 0 ? T.SL_ROOFL : k === 2 ? T.SL_ROOFR : T.SL_HUTROOF, T.SL_ICE); tset(m, hx + k, hy + 1, k === 1 ? T.SL_HUTDOOR : T.SL_HUTWIN); } m.lights.push({ x: (hx + 1) * 16 + 8, y: (hy + 2) * 16, r: 24, cold: true }); }
    // свет: лава светится, в ледяной чаще холодно
    for (let i = 0, n = 0; i < m.t.length && n < 40; i += 7) if (m.t[i] === T.SL_LAVA && hash2(i % m.w, Math.floor(i / m.w), 714) < 0.3) { m.lights.push({ x: (i % m.w) * 16 + 8, y: Math.floor(i / m.w) * 16 + 8, r: 28, warm: true }); n++; }
    m.lights.push({ x: F.x * 16 + 8, y: F.y * 16 + 8, r: 40, cold: true }, { x: V.x * 16 + 8, y: V.y * 16 + 8, r: 48, warm: true });
  },
  objects() {
    const K = LANDS.KIDS;
    return [
      { kind: 'npc', id: 'sl_frostelder', x: LANDS.FV.x - 1.5, y: LANDS.FV.y + 1.4 },
      { kind: 'npc', id: 'sl_lost1', x: K[0].x + 0.5, y: K[0].y + 0.4 }, { kind: 'npc', id: 'sl_lost2', x: K[1].x + 0.5, y: K[1].y + 0.4 }, { kind: 'npc', id: 'sl_lost3', x: K[2].x + 0.5, y: K[2].y + 0.4 },
      { kind: 'npc', id: 'sl_jamkeeper', x: 70.5, y: 66.4 },
      { kind: 'fire', id: 'fire_slime4', x: 83, y: 37 }, { kind: 'fire', id: 'fire_slime5', x: 29, y: 64 }, { kind: 'fire', id: 'fire_slime6', x: 74, y: 68 },
      { kind: 'chest', id: 'chest_sl5', x: 99, y: 24 }, { kind: 'chest', id: 'chest_sl6', x: 97, y: 48 }, { kind: 'chest', id: 'chest_sl7', x: 6, y: 76 }, { kind: 'chest', id: 'chest_sl8', x: 99, y: 74 },
    ];
  },
  region(x, y) {
    const d2 = (o) => Math.hypot(x - o.x, y - o.y);
    if (d2(LANDS.FH) < LANDS.FH.r + 0.5) return 11;
    if (d2(LANDS.SH) < LANDS.SH.r + 0.5) return 12;
    if (d2(LANDS.VC) < LANDS.VC.r + 0.5) return 13;
    const z = this.zone(x, y); return z ? { frost: 7, foam: 8, swamp: 9, jam: 10 }[z] : 0;
  },
  spawns(m, rng) {
    const d2 = (x, y, o) => Math.hypot(x - o.x, y - o.y);
    const ok = (x, y, z) => this.zone(x, y) === z && d2(x, y, LANDS.FH) > LANDS.FH.r + 2 && d2(x, y, LANDS.SH) > LANDS.SH.r + 2 && d2(x, y, LANDS.VC) > LANDS.VC.r + 2 && d2(x, y, LANDS.FV) > 7 && tget(m, x, y) !== T.SL_PIER && !LANDS.KIDS.some(k => d2(x, y, k) < 4);
    const put = (type, n, z, sp = 5) => { for (const p of pickTiles(m, rng, (x, y) => ok(x, y, z), n, sp)) m.spawns.push({ type, level: 0, x: p.x, y: p.y }); };
    put('slfrost', 9, 'frost'); put('sljelly', 2, 'frost', 7);
    put('slfoam', 6, 'foam'); put('slbubble', 4, 'foam', 7);
    put('slmud', 8, 'swamp'); put('slspike', 3, 'swamp', 7);
    put('slfire', 9, 'jam'); put('slsplit', 2, 'jam', 8);
  },
};

// ---------- монстры новых земель ----------
Object.assign(ENEMIES, {
  slfrost: { name: 'Ледышка', sprite: 'slgreen', hw: 5, hh: 3, r: 6, speed: 40, stats: L => ({ hp: 24 + 9 * (L - 1), atk: 6 + 2 * (L - 1), def: 1 + (L - 1) * 0.8, xp: 10 + 3 * (L - 1) }), gold: [1, 5], colors: ['#9cd1ff', '#5a9ac0', '#e8f6ff'] },
  slfoam: { name: 'Пенник', sprite: 'slsplit', hw: 6, hh: 4, r: 8, speed: 34, stats: L => ({ hp: 32 + 11 * (L - 1), atk: 6 + 2 * (L - 1), def: 1 + (L - 1) * 0.6, xp: 13 + 4 * (L - 1) }), gold: [2, 6], colors: ['#c8eaf4', '#7ab8cc', '#ffffff'] },
  slmud: { name: 'Тинник', sprite: 'slacid', hw: 5, hh: 3, r: 6.5, speed: 36, stats: L => ({ hp: 26 + 9 * (L - 1), atk: 7 + 2 * (L - 1), def: L - 1, xp: 12 + 3 * (L - 1) }), gold: [1, 5], colors: ['#6a7a4a', '#4a5a3a', '#a8b07a'] },
  slfire: { name: 'Джемовик', sprite: 'slgreen', hw: 5, hh: 3, r: 6, speed: 42, stats: L => ({ hp: 24 + 8 * (L - 1), atk: 7 + 2.2 * (L - 1), def: L - 1, xp: 13 + 4 * (L - 1) }), gold: [2, 6], colors: ['#e0603a', '#a8302a', '#ffd84f'] },
  slfrostguard: { name: 'Морозный Страж', sprite: 'sljellyguard', hw: 10, hh: 6, r: 15, speed: 30, boss: true, ghost: true, stats: L => ({ hp: 300 + 48 * L, atk: 8 + Math.round(1.5 * L), def: 3 + Math.floor(L / 2.5), xp: 200 + 22 * L }), gold: [90, 90], colors: ['#9cd1ff', '#e8f6ff', '#5a9ac0', '#ffffff'] },
  slswampqueen: { name: 'Королева Топей', sprite: 'slgiant', hw: 13, hh: 8, r: 18, speed: 30, boss: true, stats: L => ({ hp: 360 + 55 * L, atk: 9 + Math.round(1.6 * L), def: 3 + Math.floor(L / 2), xp: 240 + 24 * L }), gold: [110, 110], colors: ['#6a7a4a', '#4a5a3a', '#a8b07a', '#ffffff'] },
  sljamgolem: { name: 'Джемовый Голем', sprite: 'slking', hw: 17, hh: 10, r: 24, speed: 34, boss: true, stats: L => ({ hp: 850 + 95 * L, atk: 10 + Math.round(2 * L), def: 5 + Math.floor(L * 0.6), xp: 520 + 45 * L }), gold: [260, 260], colors: ['#e0603a', '#ffd84f', '#ffb08a', '#ffffff'] },
});
Object.assign(SL_LOOK, {
  slfrost: { pal: 'ice', r: 6, core: true, spikes: true },
  slfoam: { pal: 'foam', r: 8, core: true, bubbles: 4 },
  slmud: { pal: 'mud', r: 6.5, drip: true, bubbles: 2 },
  slfire: { pal: 'jam', r: 6, core: true, drip: true, bubbles: 2 },
  slfrostguard: { pal: 'ice', r: 15, jelly: true, core: true, bubbles: 4 },
  slswampqueen: { pal: 'mud', r: 18, core: true, bubbles: 5, acc: ['crown'] },
  sljamgolem: { pal: 'jam', r: 24, core: true, bubbles: 7, spikes: true },
});
SL_BOSSES.push('slfrostguard', 'slswampqueen', 'sljamgolem');
BOSS_IMPL.slfrost = slImpl(null, function (e, dt) { // при приземлении рядом примораживает
  if (slTick(e, dt)) return;
  slHop(e, dt, 0.85, q => {
    const p = Game.player; if (!q.aggro || Math.random() > 0.35) return;
    FX.burst(q.x, q.y - 4, 8, ['#e8f6ff', '#9cd1ff'], 40, 0.4);
    if (dist(q.x, q.y, p.x, p.y) < 26 && p.dashT <= 0) { p.rootT = Math.max(p.rootT || 0, 0.4); FX.text(p.x, p.y - 26, 'ЗАМЁРЗ!', '#9cd1ff'); Sfx.play('immune'); }
  });
});
BOSS_IMPL.slfoam = BOSS_IMPL.slsplit; // распадается на капельки
BOSS_IMPL.slmud = BOSS_IMPL.slacid; // оставляет лужи
BOSS_IMPL.slfire = slImpl(null, function (e, dt) { // прыгает и плюётся горячим джемом
  if (slTick(e, dt)) return;
  const p = Game.player;
  slHop(e, dt, 0.95);
  e.atkT = (e.atkT || rand(1, 2)) - dt;
  if (e.aggro && e.atkT <= 0 && dist(e.x, e.y, p.x, p.y) < 130) { e.atkT = rand(2, 3); slGoo(e.x, e.y - 8, Math.atan2(p.cy - (e.y - 8), p.x - e.x), 95, e.atk); FX.burst(e.x, e.y - 8, 6, ['#ffd84f', '#e0603a'], 40, 0.3); Sfx.play('shoot'); }
}, { mult: (e, src) => (src === 'frost' ? 1.5 : src === 'burn' ? 0.5 : 1) }); // мороз гасит джем, огонь — нет
// мини-боссы и Голем — родня Медузьего Стража, Великана и Короля, но на своих аренах и со своей добычей
const slVariant = (base, fix, extra) => ({ ...base, setup(e) { base.setup(e); fix(e); }, ...extra });
BOSS_IMPL.slfrostguard = slVariant(BOSS_IMPL.sljellyguard, e => { e.home = { x: e.x, y: e.y }; }, {
  loot(e, x, y) { dropPickup('mat', x, y, { mat: 'light', amount: 5 }); dropPickup('mat', x, y, { mat: 'dark', amount: 2 }); },
});
BOSS_IMPL.slswampqueen = slVariant(BOSS_IMPL.slgiant, e => { e.arena = { cx: e.x, cy: e.y, r: (LANDS.SH.r - 1.2) * 16 }; }, {
  loot(e, x, y) { dropPickup('mat', x, y, { mat: 'light', amount: 5 }); dropPickup('mat', x, y, { mat: 'dark', amount: 3 }); dropPickup('mat', x, y, { mat: 'star', amount: 1 }); },
});
BOSS_IMPL.sljamgolem = slVariant(BOSS_IMPL.slking, e => { e.arena = { cx: e.x, cy: e.y + 16, r: (LANDS.VC.r - 2.4) * 16 }; }, {
  mult: (e, src) => (src === 'frost' ? 1.6 : src === 'bolt' || src === 'burn' ? 0.8 : 1), // джем любит холод меньше всего
  loot(e, x, y) { for (const [k, n] of [['light', 8], ['dark', 4], ['star', 2], ['heart', 1]]) dropPickup('mat', x, y, { mat: k, amount: n }); },
});
const LAND_BOSSES = {
  slfrostguard: { flag: 'slFrostDead', name: 'Морозный Страж', hint: 'Страж бьёт стужей по кругу и пускает ледяные пузыри. Вспышка [L] ослепляет его.', dead: 'Морозный Страж раскололся! Вернись к Старейшине Инею' },
  slswampqueen: { flag: 'slQueenDead', name: 'Королева Топей', hint: 'Королева прыгает туда, где ты стоишь: тень на земле — место удара. Уходи рывком [Пробел].', dead: 'Королева Топей ушла в трясину навсегда!' },
  sljamgolem: { flag: 'slGolemDead', name: 'Джемовый Голем', hint: 'Голем катится по кратеру и зовёт джемовиков. Огонь ему почти не вредит — бей мечом, а лучше морозом.', dead: 'Джемовый Голем застыл карамелью!' },
};
Object.assign(CHESTS, {
  chest_sl5: { gold: 120, potions: 2, mats: { light: 3, dark: 1 }, item: { slot: 'weapon', ilvl: 9, rarity: 'epic' } },
  chest_sl6: { gold: 100, mats: { light: 4 }, item: { slot: 'amulet', ilvl: 9, rarity: 'rare' } },
  chest_sl7: { gold: 110, potions: 2, mats: { dark: 2 }, item: { slot: 'armor', ilvl: 9, rarity: 'epic' } },
  chest_sl8: { gold: 200, mats: { star: 1, dark: 2, heart: 1 }, item: { slot: 'lantern', ilvl: 11, rarity: 'legendary' } },
});

// ---------- награды ----------
Object.assign(FIXED_ITEMS, {
  frost_jelly_blade: () => ({ slot: 'weapon', name: 'Морозный студень', rarity: 'epic', ilvl: 9, power: 'frost', icon: 'sw_frost', mods: [{ stat: 'atk', kind: 'flat', value: 11 }, { stat: 'crit', kind: 'flat', value: 0.05 }], value: 330 }),
  mud_mail: () => ({ slot: 'armor', name: 'Тинная броня', rarity: 'rare', ilvl: 8, icon: 'ar_jelly', mods: [{ stat: 'def', kind: 'flat', value: 8 }, { stat: 'maxHp', kind: 'flat', value: 35 }], value: 220 }),
  jam_plate: () => ({ slot: 'armor', name: 'Джемовые латы', rarity: 'epic', ilvl: 10, icon: 'ar_slimeking', mods: [{ stat: 'def', kind: 'flat', value: 12 }, { stat: 'maxHp', kind: 'flat', value: 55 }, { stat: 'atk', kind: 'flat', value: 3 }], value: 430 }),
  sea_heart: () => ({ slot: 'amulet', name: 'Сердце моря', rarity: 'legendary', ilvl: 12, icon: 'am_bubble', mods: [{ stat: 'maxHp', kind: 'flat', value: 60 }, { stat: 'lightRegen', kind: 'flat', value: 2 }, { stat: 'lifesteal', kind: 'flat', value: 0.05 }], value: 700 }),
});
Object.assign(ITEM_DESC, {
  frost_jelly_blade: 'Клинок из вечного льда Студня. Враги стынут и замедляются.',
  mud_mail: 'Сплетена из камыша и застывшей тины. Неказистая, зато держит удар.',
  jam_plate: 'Латы из застывшего джема. Тёплые, тяжёлые и пахнут карамелью.',
  sea_heart: 'Сердце Слизневого моря. Старейшины Студенца отдали его тебе — в знак вечной дружбы.',
});

// ---------- задания ----------
const kidsFound = () => { const k = Game.flags.slKids || {}; return [1, 2, 3].filter(i => k[i]).length; };
Object.assign(QUESTS, {
  q_sl_frost: { title: 'Застывший Студень', desc: 'Победи Морозного Стража', type: 'flag', target: 'slFrostDead', count: 1, xp: 220, gold: 120, item: 'frost_jelly_blade',
    text: () => (Game.flags.slFrostDead ? 'Вернись к Старейшине Инею' : 'Ледяная чаща на северо-востоке') },
  q_sl_kids: { title: 'Пропавшие слизнята', desc: 'Найди слизнят в топях', type: 'flag', target: 'slKids', count: 1, xp: 160, gold: 80, item: 'mud_mail',
    text: () => (kidsFound() < 3 ? `Найди слизнят в Кисельных топях ${kidsFound()}/3` : 'Вернись к Пипу в Студенец') },
  q_sl_swamp: { title: 'Королева Топей', desc: 'Победи Королеву Топей', type: 'flag', target: 'slQueenDead', count: 1, xp: 260, gold: 140, text: () => 'Сердце топей на юго-западе' },
  q_sl_jam: { title: 'Джемовый вулкан', desc: 'Победи Джемового Голема', type: 'flag', target: 'slGolemDead', count: 1, xp: 320, gold: 180, item: 'jam_plate', text: () => 'Кратер вулкана на юго-востоке' },
  q_sl_heart: { title: 'Сердце моря', desc: 'Отнеси Сердце моря старосте', type: 'flag', target: 'slHeartBack', count: 1, xp: 400, gold: 300, item: 'sea_heart', text: () => 'Отнеси Сердце моря старосте Студню' },
});
SLIME_QUESTS.push('q_sl_frost', 'q_sl_kids', 'q_sl_swamp', 'q_sl_jam', 'q_sl_heart');

// разговоры: новые жители и продолжение у старосты и Пипа; true — разговор взят на себя
SlimeLands.talk = function (g, n) {
  const q = g.quests, f = g.flags, st = id => q[id].state;
  const start = id => { if (st(id) === 'locked') g.startQuest(id); };
  switch (n.id) {
    case 'sl_elder':
      if (st('q_slimeking') !== 'done') return false;
      if (st('q_sl_heart') === 'active' && g.player.qitems.seaheart) {
        g.say('sl_elder', ['Это... Сердце моря! Слышишь, как море запело?', 'Король очнулся, вулкан уснул, топи притихли, Студень оттаял. Ты спас{|ла} весь наш мир.', 'Возьми Сердце себе. Где бы ты ни был{|а}, Слизневое море будет помнить тебя.'], () => {
          const G = Game; G.player.qitems.seaheart = 0; G.flags.slHeartBack = true; G.completeQuest('q_sl_heart'); G.flags.slFestival = true;
          for (let i = 0; i < 8; i++) setTimeout(() => FX.burst(n.x + rand(-50, 50), n.y - 30 + rand(-30, 20), 22, ['#8fd14f', '#ffd84f', '#9cd1ff', '#ff8cc8', '#e0603a'], 90, 1), i * 160);
          G.showBanner('Праздник в Студенце'); Sfx.play('level');
          G.hint('slfinale', 'Мир Слизней спасён! Оставайся сколько хочешь. Домой вернут Часы Безвременья — вкладка «Домой», но этот мир тогда закроется навсегда.');
        });
        return true;
      }
      if (st('q_sl_frost') === 'locked') {
        g.say('sl_elder', ['Король очнулся и рассказал страшное: пока он болел, беда расползлась по всему морю.', 'На северо-востоке, за мостом, замёрз Ледяной Студень. Морозный Страж сковал его льдом.', 'Мост на восток начинается у берега за деревней. Помоги им, прошу!'], () => start('q_sl_frost'));
        return true;
      }
      if (f.slFestival) { g.say('sl_elder', ['Студенец празднует! Желе, песни и фонарики до утра. Ты — наш почётный гость.']); return true; }
      for (const id of ['q_sl_frost', 'q_sl_kids', 'q_sl_swamp', 'q_sl_jam', 'q_sl_heart']) if (st(id) === 'active') { g.say('sl_elder', ['Как продвигается? ' + QUESTS[id].title + ': ' + QUESTS[id].text().toLowerCase() + '.']); return true; }
      return false;
    case 'sl_kid':
      if (st('q_sl_kids') === 'active' && kidsFound() >= 3) {
        g.say('sl_kid', ['Тап! Кап! Хлюп! Вы вернулись!', 'Они говорят, их утащила Королева Топей. Она до сих пор там, в самом сердце топей...', 'Держи, это мама сплела. Тинная броня — от топей самое то!'], () => { Game.completeQuest('q_sl_kids'); start('q_sl_swamp'); });
        return true;
      }
      if (st('q_sl_kids') === 'active') { g.say('sl_kid', [`Мои друзья в Кисельных топях, на юге за мостом. Нашлось: ${kidsFound()} из 3.`]); return true; }
      if (st('q_sl_kids') === 'locked' && st('q_sl_frost') === 'done') { g.say('sl_kid', ['Помоги! Тап, Кап и Хлюп ушли в Кисельные топи и не вернулись!', 'Мост на юг — за лагуной, у тропы. Пожалуйста, найди их!'], () => start('q_sl_kids')); return true; }
      return false;
    case 'sl_frostelder':
      if (st('q_sl_frost') === 'done') { g.say('sl_frostelder', ['Студень оттаял, дети снова катаются с ледяных горок. Спасибо, тёплое сердце.']); return true; }
      if (f.slFrostDead) {
        g.say('sl_frostelder', ['Лёд тает! Я слышу, как капает с крыш...', 'Возьми Морозный студень. Этот клинок помнит стужу, но служит теплу.', 'И ещё: малыш Пип из Студенца плачет — его друзья ушли в Кисельные топи.'], () => { Game.completeQuest('q_sl_frost'); start('q_sl_kids'); });
        return true;
      }
      g.say('sl_frostelder', ['Х-холодно... Морозный Страж сковал наш Студень.', 'Он засел в ледяной чаще к северо-востоку отсюда. Вспышка слепит его, а огонь растапливает лёд.'], () => start('q_sl_frost'));
      return true;
    case 'sl_lost1': case 'sl_lost2': case 'sl_lost3': {
      const i = +n.id.slice(-1), k = f.slKids || (f.slKids = {});
      if (k[i]) { g.say(n.id, ['Спасибо, что нашёл{|ла} нас! Мы больше не пойдём в топи. Наверное.']); return true; }
      const lines = { 1: ['Ой! Ты приш{ёл|ла} за нами? Я Тап. Я застрял в тине по самую макушку!', 'Бегу домой, к Пипу!'], 2: ['Тсс... Тут кто-то большой ходит. Я Кап. Спасибо, что наш{ёл|ла}!', 'Я побежал домой!'], 3: ['Хлюп-хлюп! Я Хлюп. Я и не терялся, я исследовал. Ну ладно, терялся.', 'Домой, домой!'] }[i];
      g.say(n.id, lines, () => {
        const G = Game; k[i] = true; start('q_sl_kids');
        FX.burst(n.x, n.y - 8, 14, ['#8fd14f', '#fff4b0', '#ffc8e8'], 50, 0.6); G.npcs = G.npcs.filter(x => x !== n);
        G.toast(`Слизнят найдено: ${kidsFound()}/3`, '#8fd14f'); if (kidsFound() >= 3) G.toast('Все нашлись! Вернись к Пипу в Студенец', '#fff4b0'); G.saveGame();
      });
      return true;
    }
    case 'sl_jamkeeper':
      if (f.slGolemDead) { g.say('sl_jamkeeper', ['Вулкан спит, джем остывает в карамель. Красота! Спасибо тебе.']); return true; }
      g.say('sl_jamkeeper', ['Ш-ш-ш... Осторожно, горячо! Я Карамель, сторож вулкана.', 'Вулкан проснулся, из кратера вылез Джемовый Голем. Он утащил Сердце моря — без него наше море болеет!', 'Голем сидит в кратере к востоку. Огонь ему нипочём, а вот мороз он не любит.'], () => start('q_sl_jam'));
      return true;
  }
  return false;
};
const _slTalk = SlimeWorld.talk.bind(SlimeWorld);
SlimeWorld.talk = (g, n) => { if (!SlimeLands.talk(g, n)) _slTalk(g, n); };

// боссы новых земель: появление, вступление, победа
const _slSpawn = SlimeWorld.spawnBosses.bind(SlimeWorld);
SlimeWorld.spawnBosses = (g, m) => {
  _slSpawn(g, m);
  const L = Math.max(5, g.player.level), f = g.flags;
  if (!f.slFrostDead) g.enemies.push(makeEnemy('slfrostguard', L, LANDS.FH.x * TILE + 8, LANDS.FH.y * TILE + 8));
  if (!f.slQueenDead) g.enemies.push(makeEnemy('slswampqueen', L, LANDS.SH.x * TILE + 8, LANDS.SH.y * TILE + 8));
  if (!f.slGolemDead) g.enemies.push(makeEnemy('sljamgolem', L + 1, LANDS.VC.x * TILE + 8, (LANDS.VC.y - 1) * TILE + 8));
};
const _slIntro = SlimeWorld.bossIntro.bind(SlimeWorld);
SlimeWorld.bossIntro = b => { const B = LAND_BOSSES[b.type]; if (!B) return _slIntro(b); Game.showBanner(B.name); Game.hint('boss_' + b.type, B.hint); };
const _slDefeat = SlimeWorld.bossDefeated.bind(SlimeWorld);
SlimeWorld.bossDefeated = e => {
  const B = LAND_BOSSES[e.type]; if (!B) return _slDefeat(e);
  const g = Game, f = g.flags, p = g.player, q = g.quests;
  g.bossActive = false;
  FX.screenFlash(0.6, '#e8ff9a'); FX.addTrauma(0.8); FX.stop(0.12); Sfx.play('boss'); Music.duck(-12, 1.2);
  for (let i = 0; i < 3; i++) FX.burst(e.x + rand(-12, 12), e.y - e.r + rand(-8, 8), 26, e.def.colors, 120, 1);
  for (const s of g.enemies) if (s.summoned) s.dead = true;
  f[B.flag] = true; g.showBanner(B.name + ' повержен' + (e.type === 'slswampqueen' ? 'а' : ''));
  g.toast(B.dead, '#fff4b0');
  if (e.type === 'slswampqueen') { if (q.q_sl_swamp.state !== 'done') g.completeQuest('q_sl_swamp'); if (q.q_sl_jam.state === 'locked') { g.startQuest('q_sl_jam'); g.toast('Из топей видно, как дымит вулкан на юго-востоке...', '#ff8c5a'); } }
  if (e.type === 'sljamgolem') {
    p.qitems.seaheart = 1; g.toast('Получено: Сердце моря', RAR.legendary.color);
    if (q.q_sl_jam.state !== 'done') g.completeQuest('q_sl_jam');
    if (q.q_sl_heart.state === 'locked') g.startQuest('q_sl_heart');
  }
};
// найденные слизнята ждут дома, рядом с Пипом
const _slOnEnter = SlimeWorld.onEnter.bind(SlimeWorld);
SlimeWorld.onEnter = (g, m) => {
  _slOnEnter(g, m);
  const k = g.flags.slKids || {};
  for (const n of g.npcs) if (/^sl_lost\d$/.test(n.id) && k[+n.id.slice(-1)]) { const i = +n.id.slice(-1); n.x = (19 + i * 1.6) * TILE; n.y = 35.6 * TILE; }
};
