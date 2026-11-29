'use strict';
// ============================================================
// Кладбище Блуждающих Огней: туманное кладбище за южными воротами деревни
// Ритуальные свечи (Искрой или рукой) открывают склеп; внутри Некромант Свечей,
// неуязвимый, пока в зале горит меньше двух свечей. Награда — заклинание «Луч света».
// ============================================================
Object.assign(T, { GDIRT: 27, DEADTREE: 28, IRONFENCE: 29, TOMB: 30, CRYPTWALL: 31, CRYPTFLOOR: 32, CRYPTDOOR: 33, GATE_OUT: 34, GRAVE_GATE: 35 });
for (const id of [T.DEADTREE, T.IRONFENCE, T.TOMB, T.CRYPTWALL, T.CRYPTDOOR]) SOLID.add(id);
for (const id of [T.DEADTREE, T.CRYPTWALL, T.CRYPTDOOR]) OPAQUE.add(id);
for (const id of [T.DEADTREE, T.IRONFENCE, T.TOMB]) OVERLAY.add(id);
Object.assign(REGIONS, {
  grave: { name: 'Кладбище Блуждающих Огней', ambient: 0.82, drain: 1.1 },
  crypt: { name: 'Склеп Некроманта', ambient: 0.9, drain: 1.3 },
});
const CRYPT = { x0: 16, y0: 3, x1: 30, y1: 12 };
const NECRO_SPOTS = [[20.5, 7], [25.5, 7], [23, 5], [23, 9.5]];

// ---------- тайлы ----------
function buildGraveTiles() {
  const many = (n, fn, seed) => Array.from({ length: n }, (_, k) => tileCanvas(fn, seed + k * 101));
  const dirt = (x, r) => {
    px(x, '#28302a', 0, 0, 16, 16); speckle(x, r, '#1e241f', 16); speckle(x, r, '#38443a', 8);
    for (let k = 0; k < 2; k++) { const i = Math.floor(r() * 15), j = Math.floor(r() * 14); px(x, '#3a5a3a', i, j, 1, 2); }
  };
  TILESET[T.GDIRT] = many(4, dirt, 51);
  TILESET[T.DEADTREE] = many(3, (x, r) => {
    px(x, 'rgba(0,0,0,0.35)', 3, 14, 10, 2);
    px(x, '#0d0b14', 6, 5, 4, 11); px(x, '#3a2a20', 7, 6, 2, 10); px(x, '#5a3f2a', 7, 6, 1, 9);
    const br = [[7, 6, -1, -1], [8, 7, 1, -1], [7, 9, -1, 0], [8, 4, 1, -1]];
    for (const [bx, by, dx, dy] of br) for (let k = 0; k < 4 + Math.floor(r() * 3); k++) px(x, k % 2 ? '#2a1e18' : '#3a2a20', bx + dx * k, by + dy * Math.floor(k / 1.5), 1, 1);
  }, 52);
  TILESET[T.IRONFENCE] = [tileCanvas(x => {
    for (let i = 1; i < 16; i += 4) { px(x, '#0d0b14', i - 1, 3, 3, 12); px(x, '#4a3f5c', i, 4, 1, 10); px(x, '#8a7f9a', i, 2, 1, 2); }
    px(x, '#0d0b14', 0, 6, 16, 2); px(x, '#4a3f5c', 0, 6, 16, 1); px(x, '#0d0b14', 0, 11, 16, 2); px(x, '#4a3f5c', 0, 11, 16, 1);
  }, 53)];
  TILESET[T.TOMB] = many(3, (x, r) => {
    px(x, 'rgba(0,0,0,0.35)', 3, 13, 10, 2);
    px(x, '#0d0b14', 3, 3, 10, 11); px(x, '#0d0b14', 4, 2, 8, 1);
    px(x, '#5a5a6a', 4, 3, 8, 10); px(x, '#8a8a9a', 4, 3, 2, 9); px(x, '#3a3a48', 10, 4, 2, 9);
    px(x, '#2a2a36', 7, 5, 2, 6); px(x, '#2a2a36', 5, 7, 6, 2); // крест
    if (r() < 0.6) { px(x, '#3c5a3c', 4, 11, 3, 2); px(x, '#3c5a3c', 9, 12, 2, 1); }
  }, 54);
  TILESET[T.CRYPTWALL] = many(2, (x, r) => {
    px(x, '#3a3648', 0, 0, 16, 16);
    px(x, '#26222f', 0, 7, 16, 1); px(x, '#26222f', 0, 15, 16, 1); px(x, '#26222f', 7, 0, 1, 7); px(x, '#26222f', 3, 8, 1, 7); px(x, '#26222f', 11, 8, 1, 7);
    px(x, '#55506a', 0, 0, 7, 1); px(x, '#55506a', 8, 0, 8, 1); px(x, '#55506a', 4, 8, 7, 1);
    speckle(x, r, '#2e2a3a', 8);
  }, 55);
  TILESET[T.CRYPTFLOOR] = many(3, (x, r) => {
    px(x, '#24202e', 0, 0, 16, 16); px(x, '#1a1722', 0, 15, 16, 1); px(x, '#1a1722', 15, 0, 1, 16);
    px(x, '#2e2a3a', 0, 0, 15, 1); speckle(x, r, '#1c1926', 10);
  }, 56);
  TILESET[T.CRYPTDOOR] = [tileCanvas(x => {
    px(x, '#3a3648', 0, 0, 16, 16); px(x, '#0d0b14', 2, 1, 12, 15); px(x, '#3a2a20', 3, 2, 10, 14);
    px(x, '#2a1e18', 7, 2, 2, 14);
    for (let a = 0; a < Math.PI * 2; a += 0.4) px(x, '#7a3cc9', Math.round(8 + Math.cos(a) * 3.5), Math.round(8 + Math.sin(a) * 3.5));
    px(x, '#c08cff', 7, 7, 2, 2);
  }, 57)];
  TILESET[T.GATE_OUT] = [tileCanvas((x, r) => {
    dirt(x, r);
    px(x, '#0d0b14', 0, 0, 3, 16); px(x, '#0d0b14', 13, 0, 3, 16); px(x, '#4a3f5c', 1, 0, 1, 16); px(x, '#4a3f5c', 14, 0, 1, 16);
    px(x, '#0d0b14', 0, 0, 16, 2); px(x, '#4a3f5c', 0, 0, 16, 1);
  }, 58)];
  TILESET[T.GRAVE_GATE] = [tileCanvas((x, r) => {
    paintGrass(x, r, ...GRASS_C);
    px(x, '#5a3f2a', 5, 0, 6, 16);
    px(x, '#0d0b14', 0, 1, 3, 15); px(x, '#0d0b14', 13, 1, 3, 15); px(x, '#5a5a6a', 1, 2, 1, 14); px(x, '#5a5a6a', 14, 2, 1, 14);
    for (let i = 3; i < 13; i += 3) px(x, '#2a2238', i, 3, 1, 4);
    px(x, '#0d0b14', 0, 0, 16, 3); px(x, '#4a3f5c', 0, 1, 16, 1);
    px(x, '#e8e4f0', 7, 0, 2, 2); px(x, '#0d0b14', 7, 1, 1, 1);
  }, 59)];
}

// ---------- спрайты ----------
const GHOUL = mirror(['........', '........', '.....000', '....0ddd', '...0dddd', '...0dg0d', '...0dddd', '....0d00',
  '..00nnnd', '.0dnnnnn', '0d0nnnnn', '0d.0nnnn', '00.0nnnn', '...0nn0.', '...0d0..', '..00d0..']);
const BANSHEE = mirror(['........', '.....000', '....0333', '...03444', '...034b4', '...03444', '...03440', '..033444',
  '..0b3444', '.03bb444', '.03bbbb4', '.0bbbbbb', '0bbbbbbb', '0b.bbb.b', '.0..bb..', '........']);
const NECRO = mirror(['........', '......00', '.....0kk', '....0kkk', '....0k00', '...0k044', '...0k0g4', '...0k044',
  '...0kk04', '..0kkkk0', '.0lkkkkk', '0llkkkkk', '0lk0kkkk', '0lk04kkk', '.0k0kkkk', '..0kkkkk', '..0kkmkk', '..0kkkkk',
  '.0kkkkkk', '.0kkkkkk', '0kkkkkkk', '0lkkkkkk', '0llkklkk', '.0000000']);
function buildGraveSprites() {
  SPR.ghoul = [spr(GHOUL, null, false, true), spr(GHOUL.map((r, j) => j >= 13 ? r.split('').reverse().join('') : r), null, false, true)];
  SPR.banshee = [spr(BANSHEE, null, false, true)];
  SPR.necro = spr(NECRO, null, false, true);
  SPR.digger = buildChar({ '6': '3', '9': '5', 'a': '6', '5': 'n' });
}

// ---------- карта ----------
function genGrave() {
  const m = newMap('grave', 46, 40, T.GDIRT, T.GDIRT), rng = mulberry32(777);
  m.name = 'Кладбище';
  const inCrypt = (x, y) => x >= CRYPT.x0 - 1 && x <= CRYPT.x1 + 1 && y >= CRYPT.y0 - 1 && y <= CRYPT.y1 + 2;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    if (x < 2 || y < 2 || x > m.w - 3 || y > m.h - 3 || (!inCrypt(x, y) && (x < 4 || y < 14 || x > 41 || y > 35) && hash2(x, y, 41) < 0.35)) tset(m, x, y, T.DEADTREE);
  }
  for (let y = 36; y <= 37; y++) for (let x = 19; x <= 27; x++) tset(m, x, y, T.GDIRT); // площадка у входа
  // кованая ограда с воротами снизу и проходом к склепу сверху
  for (let x = 4; x <= 41; x++) { if (x < 22 || x > 24) { tset(m, x, 14, T.IRONFENCE); tset(m, x, 35, T.IRONFENCE); } }
  for (let y = 14; y <= 35; y++) { tset(m, 4, y, T.IRONFENCE); tset(m, 41, y, T.IRONFENCE); }
  // склеп
  for (let y = CRYPT.y0; y <= CRYPT.y1; y++) for (let x = CRYPT.x0; x <= CRYPT.x1; x++) {
    const wall = x === CRYPT.x0 || x === CRYPT.x1 || y === CRYPT.y0 || y === CRYPT.y1;
    tset(m, x, y, wall ? T.CRYPTWALL : T.CRYPTFLOOR, T.CRYPTFLOOR);
  }
  tset(m, 23, CRYPT.y1, T.CRYPTDOOR);
  for (let y = 13; y <= 14; y++) for (let x = 20; x <= 26; x++) if (tget(m, x, y) === T.DEADTREE) tset(m, x, y, T.GDIRT);
  // тропа от ворот к склепу
  for (let y = 13; y <= 37; y++) tset(m, 23, y, T.PATH);
  // ряды надгробий; свечи и тропа остаются свободными
  const candles = [[7, 17], [38, 17], [7, 32], [38, 32]];
  const nearCandle = (x, y) => candles.some(([cx, cy]) => Math.abs(cx - x) <= 1 && Math.abs(cy - y) <= 1);
  for (let y = 17; y <= 32; y += 3) for (let x = 6; x <= 39; x += 3) {
    const tx = x + (rng() < 0.3 ? 1 : 0);
    if (tx >= 21 && tx <= 25) continue;
    if (nearCandle(tx, y) || rng() < 0.18) continue;
    tset(m, tx, y, T.TOMB);
  }
  tset(m, 23, 38, T.GATE_OUT);
  m.lights.push({ x: 21 * 16 + 8, y: 36 * 16 + 4, r: 30, warm: true });
  m.objs.push(
    { kind: 'npc', id: 'digger', x: 21, y: 36 },
    { kind: 'fire', id: 'fire_grave', x: 25.5, y: 36.4 },
    ...candles.map(([x, y], k) => ({ kind: 'candle', id: 'rc' + k, ritual: true, x, y })),
    ...[[19, 5], [27, 5], [19, 10], [27, 10]].map(([x, y], k) => ({ kind: 'candle', id: 'cc' + k, crypt: true, x, y })),
    { kind: 'chest', id: 'chest_grave', x: 38, y: 24 },
  );
  m.reach = floodReach(m, 23, 36);
  const far = (x, y) => Math.hypot(x - 23, y - 36) > 7;
  for (const p of pickTiles(m, rng, (x, y) => far(x, y) && tget(m, x, y - 1) === T.TOMB, 9, 3)) m.spawns.push({ type: 'ghoul', level: p.y > 25 ? 4 : 5, x: p.x, y: p.y });
  for (const p of pickTiles(m, rng, (x, y) => far(x, y) && y > 14, 6, 5)) m.spawns.push({ type: 'wisp', level: p.y > 25 ? 4 : 5, x: p.x, y: p.y });
  for (const p of pickTiles(m, rng, (x, y) => far(x, y) && y > 14 && y < 27, 3, 7)) m.spawns.push({ type: 'banshee', level: 6, x: p.x, y: p.y });
  return m;
}

// ---------- свечи ----------
const ritualLit = () => Object.keys(Game.flags.candles || {}).length;
function lightCandle(c, silent = false) {
  if (c.lit) return;
  c.lit = true;
  if (c.ritual) { Game.flags.candles[c.id] = true; }
  if (!silent) { Sfx.play('ember'); FX.burst(c.x, c.y - 10, 12, ['#ffd84f', '#ff8c5a', '#fff4b0'], 40, 0.6, -30); }
  if (c.ritual) {
    const n = ritualLit();
    Game.toast(`Ритуальная свеча зажжена (${n}/4)`, '#ffd84f');
    if (n >= 4) openCrypt(true);
    Game.saveGame();
  }
}
function tryLightCandle(c) {
  const p = Game.player;
  if (p.light < 6) return p.deny('Нужно 6 света, чтобы зажечь');
  p.light -= 6; lightCandle(c);
}
function openCrypt(announce) {
  const m = Game.maps.grave;
  Game.flags.cryptOpen = true;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.t[y * m.w + x] === T.CRYPTDOOR) {
    m.t[y * m.w + x] = T.CRYPTFLOOR;
    if (announce && Game.map === m) FX.burst(x * 16 + 8, y * 16 + 8, 18, ['#c08cff', '#7a3cc9', '#e8e4f0'], 60, 0.8);
  }
  if (announce) { Game.toast('Печать склепа рассыпалась!', '#c08cff'); Game.showBanner('Склеп открыт'); FX.addTrauma(0.4); Sfx.play('shield'); }
}
function drawCandle(ctx, c, camX, camY, t) {
  const x = Math.round(c.x - camX), y = Math.round(c.y - camY);
  ctx.fillStyle = PAL['0']; ctx.fillRect(x - 5, y - 4, 10, 5);
  ctx.fillStyle = PAL['n']; ctx.fillRect(x - 4, y - 4, 8, 4); ctx.fillStyle = PAL['o']; ctx.fillRect(x - 4, y - 4, 8, 1);
  ctx.fillStyle = PAL['0']; ctx.fillRect(x - 2, y - 11, 4, 8);
  ctx.fillStyle = c.lit ? PAL['4'] : PAL['3']; ctx.fillRect(x - 1, y - 10, 2, 6);
  if (c.lit) {
    const h = 3 + Math.round(Math.sin(t * 11 + c.x) * 1);
    ctx.fillStyle = PAL['h']; ctx.fillRect(x - 1, y - 11 - h, 2, h);
    ctx.fillStyle = PAL['j']; ctx.fillRect(x, y - 11 - h + 1, 1, h - 1);
  } else { ctx.fillStyle = PAL['2']; ctx.fillRect(x, y - 12, 1, 1); }
}
function drawCandleGlow(ctx, c, camX, camY, t) {
  if (!c.lit) return;
  const x = Math.round(c.x - camX), y = Math.round(c.y - camY), h = 3 + Math.round(Math.sin(t * 11 + c.x) * 1);
  ctx.fillStyle = PAL['i']; ctx.fillRect(x - 1, y - 11 - h, 2, h);
  ctx.fillStyle = PAL['j']; ctx.fillRect(x, y - 11 - h + 1, 1, h - 1);
}

// ---------- враги кладбища ----------
function updateGraveEnemy(e, dt) {
  const g = Game, p = g.player, m = g.map;
  e.flash -= dt; e.contactCd -= dt; e.anim += dt;
  const k = Math.exp(-9 * dt); e.kbx *= k; e.kby *= k;
  if (e.stun > 0) { e.stun -= dt; moveBox(m, e, e.kbx * dt, e.kby * dt, !!e.def.ghost); return; }
  const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, sp = e.def.speed;
  let vx = 0, vy = 0;
  if (e.type === 'ghoul') {
    if (e.buried) { // прячется под могилой, пока герой не подойдёт
      if (d < 44) { e.buried = false; e.rise = 0.6; e.aggro = true; FX.burst(e.x, e.y - 2, 16, ['#5a3f2a', '#3a2a20', '#8b4a2b'], 50, 0.6, 60); Sfx.play('slam'); FX.addTrauma(0.15); }
      return;
    }
    if (e.rise > 0) { e.rise -= dt; return; }
    e.atkT -= dt;
    if (e.state === 'windup') { e.t -= dt; if (e.t <= 0) { e.state = 'lunge'; e.t = 0.22; Sfx.play('dash'); } }
    else if (e.state === 'lunge') { e.t -= dt; vx = e.lx * 190; vy = e.ly * 190; if (e.t <= 0) { e.state = 'chase'; e.atkT = rand(1.8, 2.6); } }
    else { vx = ux * sp; vy = uy * sp; if (d < 55 && e.atkT <= 0) { e.state = 'windup'; e.t = 0.32; e.lx = ux; e.ly = uy; } }
  } else if (e.type === 'wisp') { // обманный огонёк: подлетает, крадёт свет и удирает
    if (e.flee > 0) { e.flee -= dt; vx = -ux * sp * 1.6; vy = -uy * sp * 1.6; }
    else if (d < 110) { e.aggro = true; const w = Math.sin(e.anim * 5); vx = (ux - uy * w) * sp; vy = (uy + ux * w) * sp; }
    else { vx = Math.cos(e.anim * 1.1) * 18; vy = Math.sin(e.anim * 1.7) * 12; }
  } else if (e.type === 'banshee') {
    e.atkT -= dt;
    if (e.screamT > 0) { e.screamT -= dt; }
    else {
      if (d < 120) e.aggro = true;
      if (e.aggro) { if (d < 60) { vx = -ux * sp; vy = -uy * sp; } else if (d > 90) { vx = ux * sp; vy = uy * sp; } }
      else { vx = Math.cos(e.anim * 0.7) * 10; vy = Math.sin(e.anim) * 8; }
      if (e.aggro && e.atkT <= 0 && d < 110) {
        e.screamT = 0.9; e.atkT = rand(3.6, 4.4);
        g.telegraphs.push({ kind: 'scream', x: e.x, y: e.y - 6, r: 62, t: 0.9, max: 0.9, atk: e.atk });
      }
    }
  }
  moveBox(m, e, (vx + e.kbx) * dt, (vy + e.kby) * dt, !!e.def.ghost);
  if (d < e.r + 6 && e.contactCd <= 0) {
    if (e.type === 'wisp') { if (hurtPlayer(e.atk, e.x, e.y, { drain: 15 })) { e.contactCd = 1.5; e.flee = 2; e.stolen = (e.stolen || 0) + 15; } }
    else if (hurtPlayer(e.atk, e.x, e.y, { mult: e.state === 'lunge' ? 1.4 : 1 })) e.contactCd = 0.8;
  }
}
function drawGraveEnemy(ctx, e, camX, camY) {
  const t = Game.time;
  if (e.type === 'ghoul' && e.buried) { // свежий холмик, дрожит, если герой рядом
    const near = dist(e.x, e.y, Game.player.x, Game.player.y) < 70, sh = near ? Math.round(Math.sin(t * 30)) : 0;
    const x = Math.round(e.x - camX) + sh, y = Math.round(e.y - camY);
    ctx.fillStyle = '#3a2a20'; ctx.fillRect(x - 6, y - 2, 12, 3); ctx.fillStyle = '#5a3f2a'; ctx.fillRect(x - 4, y - 3, 8, 1);
    ctx.fillStyle = '#1e1610'; ctx.fillRect(x - 1, y - 2, 1, 2); ctx.fillRect(x + 2, y - 1, 1, 1);
    return;
  }
  if (e.type === 'wisp' && monArt('wisp')) { // огонёк из Blender, ярко светится в проходе свечения
    if (Math.random() < 0.5) FX.parts.push({ x: e.x + rand(-2, 2), y: e.y - 8, vx: rand(-6, 6), vy: rand(4, 12), life: 0.4, max: 0.4, c: pick(['#9cd1ff', '#6fa8ff', '#e8e4f0']), s: 1, g: 0 });
    drawMonFrame(ctx, monArt('wisp'), e.anim * 8, e.x, e.y + Math.sin(e.anim * 4) * 2 - 4, camX, camY, { white: e.flash > 0, alpha: 0.6 });
    return;
  }
  if (e.type === 'wisp') {
    const x = Math.round(e.x - camX), y = Math.round(e.y - 10 + Math.sin(e.anim * 4) * 2 - camY);
    ctx.fillStyle = 'rgba(111,168,255,0.35)'; ctx.fillRect(x - 3, y - 2, 6, 5); ctx.fillRect(x - 2, y - 3, 4, 7);
    ctx.fillStyle = e.flash > 0 ? '#ffffff' : '#9cd1ff'; ctx.fillRect(x - 1, y - 1, 3, 3);
    if (Math.random() < 0.5) FX.parts.push({ x: e.x + rand(-2, 2), y: e.y - 8, vx: rand(-6, 6), vy: rand(4, 12), life: 0.4, max: 0.4, c: pick(['#9cd1ff', '#6fa8ff', '#e8e4f0']), s: 1, g: 0 });
    return;
  }
  const rise = e.rise > 0 ? e.rise / 0.6 : 0;
  const lift = e.type === 'banshee' ? Math.round(Math.sin(e.anim * 2.5) * 2) - 4 : Math.round(rise * 10);
  drawShadow(ctx, e.x, e.y, camX, camY, 10);
  const frame = e.type === 'ghoul' ? Math.floor(e.anim * 6) % 2 : 0;
  const s = SPR[e.type][frame], white = e.flash > 0 || (e.state === 'windup' && Math.floor(e.t * 18) % 2 === 0), art = monArt(e.type);
  if (rise > 0) { ctx.save(); ctx.beginPath(); ctx.rect(Math.round(e.x - 14 - camX), Math.round(e.y - 26 - camY), 28, 28); ctx.clip(); }
  if (art) drawMonFrame(ctx, art, e.anim * (e.type === 'ghoul' ? 6 : 4), e.x, e.y + (e.type === 'banshee' ? lift + 2 : lift), camX, camY, { white, alpha: e.type === 'banshee' ? 0.85 : 1, flip: Game.player.x < e.x });
  else drawSprite(ctx, s, e.x, e.y + lift, camX, camY, white, e.type === 'banshee' ? 0.85 : 1);
  if (rise > 0) ctx.restore();
  if (e.hp < e.maxHp) {
    const w = 12, x = Math.round(e.x - w / 2 - camX), y = Math.round(e.y - 19 + lift - camY);
    ctx.fillStyle = PAL['0']; ctx.fillRect(x - 1, y - 1, w + 2, 3); ctx.fillStyle = '#d13c3c'; ctx.fillRect(x, y, Math.max(0, Math.round(w * e.hp / e.maxHp)), 1);
  }
}
function drawGraveGlow(ctx, e, camX, camY) {
  const sx = Math.round(e.x - 8 - camX), sy = Math.round(e.y - 14 - camY);
  if (e.type === 'wisp' && monArt('wisp')) { const a = monArt('wisp'); if (a.glow) drawMonFrame(ctx, a, e.anim * 8, e.x, e.y + Math.sin(e.anim * 4) * 2 - 4, camX, camY, { glow: true }); return; }
  const ga = monArt(e.type);
  if (ga && (e.type === 'banshee' || (e.type === 'ghoul' && !e.buried))) {
    const rise = e.rise > 0 ? e.rise / 0.6 : 0, lift = e.type === 'banshee' ? Math.round(Math.sin(e.anim * 2.5) * 2) - 2 : Math.round(rise * 10);
    if (ga.glow) drawMonFrame(ctx, ga, e.anim * (e.type === 'ghoul' ? 6 : 4), e.x, e.y + lift, camX, camY, { glow: true, flip: Game.player.x < e.x });
    if (e.type === 'banshee' && e.screamT > 0) { ctx.fillStyle = '#e8e4f0'; ctx.fillRect(sx + 7, sy + 2 + lift, 2, 2); }
    return;
  }
  if (e.type === 'wisp') {
    const x = Math.round(e.x - camX), y = Math.round(e.y - 10 + Math.sin(e.anim * 4) * 2 - camY);
    ctx.fillStyle = '#e8e4f0'; ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillStyle = '#fff4b0'; ctx.fillRect(x, y, 1, 1);
  } else if (e.type === 'ghoul' && !e.buried) { const l = e.rise > 0 ? Math.round(e.rise / 0.6 * 10) : 0; ctx.fillStyle = '#ff5a5a'; ctx.fillRect(sx + 5, sy + 5 + l, 1, 1); ctx.fillRect(sx + 10, sy + 5 + l, 1, 1); }
  else if (e.type === 'banshee') {
    const l = Math.round(Math.sin(e.anim * 2.5) * 2) - 4;
    ctx.fillStyle = '#9cd1ff'; ctx.fillRect(sx + 6, sy + 4 + l, 1, 1); ctx.fillRect(sx + 9, sy + 4 + l, 1, 1);
    if (e.screamT > 0) { ctx.fillStyle = '#e8e4f0'; ctx.fillRect(sx + 7, sy + 6 + l, 2, 2); }
  }
}

// ---------- Некромант Свечей ----------
const necroLit = () => Game.candles.filter(c => c.crypt && c.lit).length;
const necroVulnerable = () => necroLit() >= 2;
function setupNecro(e) { Object.assign(e, { phase: 1, t: 2, cast: null, castT: 0, hitsTaken: 0, tpT: 6, summonT: 9, blowT: 6, bodyOff: 14, hw: 6, hh: 4 }); }
function updateNecro(e, dt) {
  const g = Game, p = g.player;
  e.flash -= dt; e.anim += dt; e.contactCd -= dt;
  if (e.phase === 1 && e.hp < e.maxHp * 0.5) { e.phase = 2; g.toast('Некромант поднимает мёртвых!', '#c08cff'); Sfx.play('boss'); FX.addTrauma(0.6); }
  if (e.stun > 0) { e.stun -= dt; return; }
  const f = e.phase === 2 ? 0.75 : 1;
  if (dist(p.x, p.y, e.x, e.y) < 16 && e.contactCd <= 0 && hurtPlayer(e.atk, e.x, e.y)) e.contactCd = 1;
  if (e.cast) { e.castT -= dt; if (e.castT <= 0) { necroCast(e, e.cast); e.cast = null; } return; }
  e.t -= dt; e.tpT -= dt; e.summonT -= dt; e.blowT -= dt;
  if (e.tpT <= 0 || e.hitsTaken >= 5) { necroTeleport(e); e.tpT = rand(5, 7) * f; e.hitsTaken = 0; }
  else if (e.blowT <= 0 && necroLit() > 0) { e.cast = 'blow'; e.castT = 0.9; e.blowT = rand(6.5, 8.5) * f; FX.text(e.x, e.y - 34, 'Тьма, приди!', '#c08cff'); }
  else if (e.summonT <= 0) { e.cast = 'summon'; e.castT = 0.7; e.summonT = e.phase === 2 ? 10 : 14; }
  else if (e.t <= 0) { e.cast = 'volley'; e.castT = 0.45; e.t = rand(1.6, 2.2) * f; }
}
function necroCast(e, kind) {
  const g = Game, p = g.player;
  if (kind === 'volley') {
    const n = e.phase === 2 ? 5 : 3, a0 = Math.atan2(p.cy - (e.y - 16), p.x - e.x);
    for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.22; g.projs.push({ x: e.x, y: e.y - 16, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, r: 3, owner: 'enemy', kind: 'bone', atk: e.atk * 0.8, life: 2.4 }); }
    Sfx.play('shoot');
  } else if (kind === 'summon') {
    const alive = g.enemies.filter(q => q.type === 'ghoul' && !q.dead && q.summoned).length;
    for (let i = 0; i < Math.min(e.phase === 2 ? 3 : 2, 4 - alive); i++) {
      for (let tries = 0; tries < 10; tries++) {
        const a = Math.random() * Math.PI * 2, x = p.x + Math.cos(a) * rand(28, 48), y = p.y + Math.sin(a) * rand(24, 40);
        if (boxSolid(g.map, x - 5, y - 3, x + 5, y + 3, true)) continue;
        const z = makeEnemy('ghoul', 6, x, y); z.summoned = true; z.aggro = true; z.rise = 0.6;
        FX.burst(x, y - 2, 14, ['#5a3f2a', '#3a2a20', '#c08cff'], 50, 0.6, 60); g.enemies.push(z); break;
      }
    }
    Sfx.play('slam');
  } else if (kind === 'blow') { // задувает до двух свечей зала
    const lit = g.candles.filter(c => c.crypt && c.lit).sort(() => Math.random() - 0.5).slice(0, 2);
    for (const c of lit) { c.lit = false; FX.burst(c.x, c.y - 12, 10, ['#5a5a6a', '#8a7f9a', '#2a2238'], 30, 0.9, -25); }
    Sfx.play('door'); FX.addTrauma(0.25);
    g.hint('necro', 'В темноте Некромант неуязвим. Зажигай свечи зала Искрой [K] или рукой [E]: нужно хотя бы две.');
  }
}
function necroTeleport(e) {
  const opts = NECRO_SPOTS.map(([x, y]) => ({ x: x * TILE + 8, y: y * TILE + 12 })).filter(s => dist(s.x, s.y, e.x, e.y) > 20);
  const s = pick(opts);
  FX.burst(e.x, e.y - 12, 16, ['#3a1e5a', '#c08cff', '#0d0b14'], 70, 0.5);
  e.x = s.x; e.y = s.y;
  FX.burst(e.x, e.y - 12, 16, ['#3a1e5a', '#c08cff', '#e8e4f0'], 70, 0.5);
  Sfx.play('dash');
}
function drawNecro(ctx, e, camX, camY) {
  const t = e.anim, bob = Math.round(Math.sin(t * 2) * 1.5) - 2, vul = necroVulnerable();
  drawShadow(ctx, e.x, e.y, camX, camY, 12);
  const casting = e.cast && Math.floor(e.castT * 16) % 2 === 0;
  const na = monArt('necro');
  if (na) drawMonFrame(ctx, na, t * 4, e.x, e.y + bob + 2, camX, camY, { white: e.flash > 0 || casting, alpha: vul ? 1 : 0.7 });
  else {
    drawSprite(ctx, SPR.necro, e.x, e.y + bob, camX, camY, e.flash > 0 || casting, vul ? 1 : 0.7);
    // посох с черепом-сферой
    const sx = Math.round(e.x + 9 - camX), sy = Math.round(e.y + bob - camY);
    ctx.fillStyle = PAL['0']; ctx.fillRect(sx - 1, sy - 26, 3, 26); ctx.fillStyle = PAL['6']; ctx.fillRect(sx, sy - 25, 1, 24);
    ctx.fillStyle = PAL['0']; ctx.fillRect(sx - 2, sy - 31, 5, 5); ctx.fillStyle = PAL['4']; ctx.fillRect(sx - 1, sy - 30, 3, 3);
  }
  if (!vul) { // тёмный покров, пока свечей мало
    ctx.fillStyle = PAL['k'];
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2 + t * 1.8; if (i % 3) ctx.fillRect(Math.round(e.x + Math.cos(a) * 13 - camX), Math.round(e.y - 12 + bob + Math.sin(a) * 15 - camY), 1, 1); }
  }
}
function drawNecroGlow(ctx, e, camX, camY) {
  const bob = Math.round(Math.sin(e.anim * 2) * 1.5) - 2, x0 = Math.round(e.x - 8 - camX), y0 = Math.round(e.y - 22 + bob - camY), na = monArt('necro');
  if (na) { if (na.glow) drawMonFrame(ctx, na, e.anim * 4, e.x, e.y + bob + 2, camX, camY, { glow: true }); return; }
  ctx.fillStyle = '#ff5a5a'; ctx.fillRect(x0 + 6, y0 + 6, 1, 1); ctx.fillRect(x0 + 9, y0 + 6, 1, 1);
  const sx = Math.round(e.x + 9 - camX), sy = Math.round(e.y + bob - camY);
  ctx.fillStyle = e.cast ? '#e8e4f0' : '#c08cff'; ctx.fillRect(sx, sy - 29, 1, 1);
}

// ---------- Луч света ----------
function segDist(px0, py0, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1;
  const t = clamp(((px0 - x1) * dx + (py0 - y1) * dy) / l2, 0, 1);
  return Math.hypot(px0 - (x1 + dx * t), py0 - (y1 + dy * t));
}
function drawBeamFx(ctx, b, camX, camY, glow) {
  const n = Math.ceil(dist(b.sx, b.sy, b.ex, b.ey)), k = clamp(b.life / 0.25, 0, 1);
  for (let i = 0; i < n; i++) {
    const x = Math.round(lerp(b.sx, b.ex, i / n) - camX), y = Math.round(lerp(b.sy, b.ey, i / n) - camY);
    if (!glow) { ctx.fillStyle = `rgba(156,209,255,${0.5 * k})`; ctx.fillRect(x - 1, y - 1, 3, 3); }
    else { ctx.globalAlpha = k; ctx.fillStyle = i % 3 ? '#ffffff' : '#fff4b0'; ctx.fillRect(x, y, 1, 1); ctx.globalAlpha = 1; }
  }
}
