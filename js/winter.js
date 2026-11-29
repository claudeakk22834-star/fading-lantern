'use strict';
// ============================================================
// «Вечная Зима» — локация, которая открывается только зимой (декабрь, январь, февраль по часам устройства).
// Прогресс и концовки не важны: приходит зима — озеро на поверхности замерзает, посреди льда мерцает портал.
// Внутри вечная зима: тепло тает вне огня, и если герой замёрзнет — он умрёт. Костры и жаровни согревают,
// горящий фонарь замедляет холод. Враги: снежные волки, ледяные духи, снежные големы. Босс — Хозяйка Вьюги.
// ============================================================
Object.assign(T, { SNOW: 48, ICE: 49, FTREE: 50, ICEROCK: 51, ICEWALL: 52, WPORTAL: 53, DRIFT: 54 });
for (const id of [T.FTREE, T.ICEROCK, T.ICEWALL]) SOLID.add(id);
for (const id of [T.FTREE, T.ICEWALL]) OPAQUE.add(id);
for (const id of [T.FTREE, T.ICEROCK]) OVERLAY.add(id);
ANIM.add(T.WPORTAL); ANIM_RATE[T.WPORTAL] = 9;

Object.assign(REGIONS, {
  winter: { name: 'Вечная Зима', ambient: 0.42, drain: 1.0 },
  winter_camp: { name: 'Тёплый лагерь', ambient: 0.36, drain: 0 },
  winter_throne: { name: 'Трон Вьюги', ambient: 0.6, drain: 1.2 },
});
const WINTER_CAMP = { x: 9, y: 37, r: 7 }, WINTER_THRONE = { x: 48, y: 9, r: 8 };
const WINTER_EXIT = { x: 5, y: 39 };

// дата мира: часы устройства плюс сдвиг, который задают Часы Безвременья (Game.flags.dateShift, мс)
const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
function gameDate() {
  const g = Game, shift = g.player && g.flags && g.flags.dateShift ? g.flags.dateShift : 0;
  return new Date(Date.now() + shift);
}
const dateText = d => d.getDate() + ' ' + MONTHS_GEN[d.getMonth()];
// зима по дате мира; в тестовой версии её можно включить или выключить вручную (Game.winterOverride)
function isWinter() {
  if (Game.winterOverride === true || Game.winterOverride === false) return Game.winterOverride;
  const m = gameDate().getMonth();
  return m === 11 || m === 0 || m === 1;
}

// ---------- тайлы ----------
function buildWinterTiles() {
  const many = (n, fn, seed) => Array.from({ length: n }, (_, k) => tileCanvas(fn, seed + k * 101));
  const snow = (x, r) => {
    px(x, '#dfeaf4', 0, 0, 16, 16); speckle(x, r, '#cbdbe8', 14); speckle(x, r, '#f2f7fb', 10);
    if (r() < 0.3) { const i = Math.floor(r() * 12), j = Math.floor(r() * 12); px(x, '#c4d6e6', i, j, 3, 1); }
  };
  TILESET[T.SNOW] = many(4, snow, 91);
  TILESET[T.ICE] = many(3, (x, r) => {
    px(x, '#8cc4e8', 0, 0, 16, 16); speckle(x, r, '#7ab4dc', 10); speckle(x, r, '#a8d8f4', 8);
    for (let k = 0; k < 3; k++) { const i = Math.floor(r() * 14), j = Math.floor(r() * 14); px(x, '#c8ecff', i, j, 2 + Math.floor(r() * 3), 1); }
    if (r() < 0.5) { let i = Math.floor(r() * 16), j = Math.floor(r() * 16); for (let k = 0; k < 6; k++) { px(x, '#5f94bc', i, j); i += r() < 0.5 ? 1 : -1; j += 1; } }
    if (r() < 0.4) px(x, '#ffffff', Math.floor(r() * 15), Math.floor(r() * 15));
  }, 92);
  TILESET[T.DRIFT] = many(2, (x, r) => {
    snow(x, r);
    for (let j = 0; j < 5; j++) { const w = 10 - Math.abs(j - 2) * 3; px(x, j < 2 ? '#f6fafd' : '#c6d8e8', 8 - w / 2, 9 + j, w, 1); }
  }, 93);
  TILESET[T.FTREE] = many(3, (x, r) => {
    px(x, 'rgba(0,0,0,0.25)', 3, 14, 10, 2);
    px(x, '#3a2418', 7, 12, 2, 4);
    for (let j = 0; j < 12; j++) {
      const w = Math.round(1 + j * 0.55 + (j % 4 === 3 ? -1 : 0));
      px(x, '#0d0b14', 8 - w - 1, 1 + j, w * 2 + 2, 1);
      px(x, j % 4 === 0 ? '#e8f2fa' : '#1e4a3e', 8 - w, 1 + j, w * 2, 1);
      if (j % 4 === 1) px(x, '#2c6452', 8 - w, 1 + j, Math.max(1, w - 1), 1);
    }
    px(x, '#ffffff', 7, 1, 2, 1);
    if (r() < 0.6) px(x, '#ffffff', 4 + Math.floor(r() * 8), 6 + Math.floor(r() * 4));
  }, 94);
  TILESET[T.ICEROCK] = many(2, (x, r) => {
    px(x, 'rgba(0,0,0,0.25)', 2, 13, 12, 2);
    px(x, '#0d0b14', 2, 4, 12, 10); px(x, '#0d0b14', 4, 2, 8, 2);
    px(x, '#7ab4dc', 3, 4, 10, 9); px(x, '#5a8cb4', 3, 10, 10, 3); px(x, '#c8ecff', 4, 3, 7, 3); px(x, '#ffffff', 5, 4, 2, 1);
    if (r() < 0.5) px(x, '#4a7aa4', 8, 6, 1, 5);
  }, 95);
  TILESET[T.ICEWALL] = many(2, (x, r) => {
    px(x, '#5a86ac', 0, 0, 16, 16);
    for (let i = 0; i < 16; i += 3 + Math.floor(r() * 2)) px(x, '#7ab0d8', i, 0, 1 + Math.floor(r() * 2), 16);
    px(x, '#c8e4f8', 0, 0, 16, 2); px(x, '#3a5a7a', 0, 13, 16, 3);
    speckle(x, r, '#e8f6ff', 4);
  }, 96);
  TILESET[T.WPORTAL] = [0, 1, 2, 3].map(f => tileCanvas(x => {
    px(x, '#0a1a2a', 0, 0, 16, 16);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const dx = i - 7.5, dy = j - 7.5, d = Math.hypot(dx, dy);
      if (d > 7.6) { px(x, '#8cc4e8', i, j); continue; }
      const a = Math.atan2(dy, dx), band = Math.floor((a / (Math.PI * 2)) * 6 + d * 0.8 - f * 0.75 + 12) % 4;
      px(x, d > 6.8 ? '#0d0b14' : ['#1e3a5a', '#4f9fe8', '#9cd1ff', '#ffffff'][band], i, j);
    }
  }, 97));
}

// ---------- карта ----------
function genWinter() {
  const m = newMap('winter', 60, 44, T.SNOW, T.SNOW);
  m.name = 'Вечная Зима';
  // ледяные скалы по краям, край неровный
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const e = Math.min(x, y, m.w - 1 - x, m.h - 1 - y);
    if (e < 2 || (e < 3 && hash2(x, y, 41) < 0.55) || (e < 4 && hash2(x, y, 42) < 0.18)) tset(m, x, y, T.ICEWALL);
  }
  // тропа от лагеря к трону и отвороты к сундукам
  const route = [[9, 37], [16, 33], [22, 31], [31, 34], [39, 29], [45, 23], [47, 16], [48, 10]];
  const branches = [[[16, 33], [16, 25]], [[39, 29], [53, 32]], [[47, 16], [41, 12]], [[22, 31], [24, 38]]];
  const segs = [];
  for (let i = 0; i < route.length - 1; i++) segs.push([route[i], route[i + 1]]);
  for (const b of branches) segs.push(b);
  const pathDist = (x, y) => Math.min(...segs.map(([a, b]) => segDist(x, y, a[0], a[1], b[0], b[1])));
  // замёрзшее озеро
  const lake = (x, y) => ((x - 29) / 7.5) ** 2 + ((y - 22) / 4.5) ** 2;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    if (m.t[y * m.w + x] === T.ICEWALL) continue;
    const L = lake(x, y), nearCamp = Math.hypot(x - WINTER_CAMP.x, y - WINTER_CAMP.y), nearThrone = Math.hypot(x - WINTER_THRONE.x, y - WINTER_THRONE.y);
    if (L < 1 + (hash2(x, y, 43) - 0.5) * 0.3) { tset(m, x, y, T.ICE); continue; }
    if (nearThrone < 6.5) { tset(m, x, y, T.ICE); continue; } // ледяной пол трона
    if (nearThrone < 7.6 && !(y > WINTER_THRONE.y + 4 && Math.abs(x - WINTER_THRONE.x) < 3)) { tset(m, x, y, T.ICEROCK); continue; } // кольцо льдин, вход с юга
    const pd = pathDist(x, y);
    if (nearCamp < 6 || pd < 1.6 || L < 1.6) { if (hash2(x, y, 44) < 0.08) tset(m, x, y, T.DRIFT); continue; }
    const dens = 0.16 + vnoise(x / 6, y / 6, 45) * 0.38;
    const h = hash2(x, y, 46);
    if (h < dens) tset(m, x, y, h < 0.05 ? T.ICEROCK : T.FTREE);
    else if (h < dens + 0.06) tset(m, x, y, T.DRIFT);
  }
  // расчистка вокруг объектов
  const clear = (cx, cy, r) => { for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) { const id = tget(m, x, y); if ((id === T.FTREE || id === T.ICEROCK || id === T.DRIFT) && Math.hypot(x - cx, y - cy) <= r) tset(m, x, y, T.SNOW); } };
  m.objs.push(
    { kind: 'fire', id: 'fire_winter', x: 10, y: 36 },
    { kind: 'fire', id: 'fire_winter2', x: 31, y: 33 },
    { kind: 'fire', id: 'fire_winter3', x: 44, y: 24 },
    { kind: 'brazier', id: 'wbr1', x: 20, y: 30 }, { kind: 'brazier', id: 'wbr2', x: 38, y: 31 }, { kind: 'brazier', id: 'wbr3', x: 47, y: 18 },
    { kind: 'brazier', id: 'wbr_t1', x: 44, y: 6 }, { kind: 'brazier', id: 'wbr_t2', x: 52, y: 6 }, { kind: 'brazier', id: 'wbr_t3', x: 44, y: 12 }, { kind: 'brazier', id: 'wbr_t4', x: 52, y: 12 },
    { kind: 'npc', id: 'hermit', x: 12.5, y: 35.5 },
    { kind: 'chest', id: 'chest_winter1', x: 16, y: 25 },
    { kind: 'chest', id: 'chest_winter2', x: 53, y: 32 },
    { kind: 'chest', id: 'chest_winter3', x: 41, y: 12 },
  );
  for (const o of m.objs) clear(Math.round(o.x), Math.round(o.y), 1);
  tset(m, WINTER_EXIT.x, WINTER_EXIT.y, T.WPORTAL); clear(WINTER_EXIT.x + 1, WINTER_EXIT.y - 1, 1);
  m.lights.push({ x: WINTER_EXIT.x * 16 + 8, y: WINTER_EXIT.y * 16 + 8, r: 40, cold: true });
  for (const [dx, dy] of [[0, -4], [4, 0], [0, 4], [-4, 0]]) m.lights.push({ x: (WINTER_THRONE.x + dx) * 16 + 8, y: (WINTER_THRONE.y + dy) * 16 + 8, r: 18, cold: true });
  // обитатели: уровень 0 = по уровню героя (зима приходит, когда бы ни пришла)
  const sp = [
    ['wolf', 21, 27], ['wolf', 23, 28], ['wolf', 35, 37], ['wolf', 37, 36], ['wolf', 34, 16], ['wolf', 36, 15], ['wolf', 50, 27],
    ['icespirit', 26, 30], ['icespirit', 41, 20], ['icespirit', 15, 19], ['icespirit', 52, 22],
    ['golem', 30, 13], ['golem', 50, 33], ['golem', 25, 38],
  ];
  for (const [type, x, y] of sp) { clear(x, y, 1); m.spawns.push({ type, level: 0, x, y }); }
  m.reach = floodReach(m, WINTER_CAMP.x, WINTER_CAMP.y);
  return m;
}
function winterRegion(tx, ty) {
  if (Math.hypot(tx - WINTER_CAMP.x - 0.5, ty - WINTER_CAMP.y - 0.5) < WINTER_CAMP.r) return 'winter_camp';
  if (Math.hypot(tx - WINTER_THRONE.x - 0.5, ty - WINTER_THRONE.y - 0.5) < WINTER_THRONE.r) return 'winter_throne';
  return 'winter';
}

// ---------- поверхность зимой: озеро замерзает, посреди льда — портал ----------
function nearestWalkable(m, tx, ty) {
  for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = tx + dx, y = ty + dy;
    if (x > 0 && y > 0 && x < m.w - 1 && y < m.h - 1 && !solidAt(m, x, y) && tget(m, x, y) !== T.WPORTAL && tget(m, x, y) !== T.SL_PORTAL) return { x: x * TILE + 8, y: y * TILE + 12 };
  }
  return { x: tx * TILE + 8, y: ty * TILE + 12 };
}
function applyWinterOverworld(m) {
  if (!m.lake) { // запоминаем воду один раз и находим середину самого большого озера
    const water = [], seen = new Set(); let best = [];
    for (let i = 0; i < m.t.length; i++) if (m.t[i] === T.WATER) water.push(i);
    for (const s of water) {
      if (seen.has(s)) continue;
      const comp = [], st = [s]; seen.add(s);
      while (st.length) { const i = st.pop(); comp.push(i); for (const j of [i + 1, i - 1, i + m.w, i - m.w]) if (j >= 0 && j < m.t.length && !seen.has(j) && m.t[j] === T.WATER) { seen.add(j); st.push(j); } }
      if (comp.length > best.length) best = comp;
    }
    let portal = -1;
    if (best.length) {
      const cx = best.reduce((s, i) => s + i % m.w, 0) / best.length, cy = best.reduce((s, i) => s + Math.floor(i / m.w), 0) / best.length;
      portal = best.reduce((a, i) => (Math.hypot(i % m.w - cx, Math.floor(i / m.w) - cy) < Math.hypot(a % m.w - cx, Math.floor(a / m.w) - cy) ? i : a), best[0]);
    }
    m.lake = { water, portal, light: null, frozen: false };
  }
  const on = isWinter(), L = m.lake;
  if (on === L.frozen || L.portal < 0) return;
  L.frozen = on;
  for (const i of L.water) m.t[i] = on ? T.ICE : T.WATER;
  if (on) {
    m.t[L.portal] = T.WPORTAL;
    L.light = { x: (L.portal % m.w) * TILE + 8, y: Math.floor(L.portal / m.w) * TILE + 8, r: 48, cold: true };
    m.lights.push(L.light);
  } else { m.t[L.portal] = T.WATER; m.lights = m.lights.filter(l => l !== L.light); }
}

// ---------- ледяной портал из Blender: 12 кадров 48x48 (assets/fx/ice_portal.png) ----------
function icePortalSpots(g) {
  const m = g.map, out = [];
  if (m.id === 'over' && m.lake && m.lake.frozen && m.lake.portal >= 0) out.push({ x: (m.lake.portal % m.w) * TILE + 8, y: Math.floor(m.lake.portal / m.w) * TILE + 8 });
  if (m.id === 'winter') out.push({ x: WINTER_EXIT.x * TILE + 8, y: WINTER_EXIT.y * TILE + 8 });
  return out;
}
// вставляется в общий список отрисовки по высоте, чтобы герой правильно заходил спереди и сзади
function addIcePortals(list, c, camX, camY, t) {
  if (!FX_SHEETS.icePortal || !FX_SHEETS.icePortal.ok) return; // пока не загрузился — виден обычный тайл портала
  for (const p of icePortalSpots(Game)) {
    if (p.x - camX < -30 || p.y - camY < -30 || p.x - camX > W + 30 || p.y - camY > H + 30) continue;
    list.push({ y: p.y + 6, d: () => drawSheet(c, 'icePortal', t * 10, p.x - camX, p.y - camY) });
  }
}

// фиолетовые порталы (логово Пожирателя и Шпиль): ищем тайлы портала только в пределах экрана
function addVoidPortals(list, c, camX, camY, t) {
  if (!FX_SHEETS.voidPortal || !FX_SHEETS.voidPortal.ok) return;
  const m = Game.map, x0 = Math.max(0, Math.floor(camX / TILE) - 2), y0 = Math.max(0, Math.floor(camY / TILE) - 2);
  for (let ty = y0; ty < Math.min(m.h, y0 + Math.ceil(H / TILE) + 4); ty++) for (let tx = x0; tx < Math.min(m.w, x0 + Math.ceil(W / TILE) + 4); tx++) {
    if (m.t[ty * m.w + tx] !== T.PORTAL) continue;
    const px = tx * TILE + 8, py = ty * TILE + 8;
    list.push({ y: py + 6, d: () => drawSheet(c, 'voidPortal', t * 10, px - camX, py - camY) });
  }
}

// ---------- холод ----------
// тепло 0..100: тает вне огня, у костра и жаровни восстанавливается; на нуле — замерзание и смерть
function warmthNear(g, x, y) {
  let gain = 0;
  for (const f of g.fires) {
    const d = dist(x, y, f.x, f.y);
    if (f.kind === 'fire' && d < 52) gain = Math.max(gain, 30);
    if (f.kind === 'brazier' && d < 42) gain = Math.max(gain, 14);
  }
  if (g.region === 'winter_camp') gain = Math.max(gain, 12);
  return gain;
}
function updateCold(g, dt) {
  const p = g.player;
  if (p.warmth == null) p.warmth = 100;
  if (g.blizzardT > 0) g.blizzardT -= dt;
  if (dt <= 0 || p.hp <= 0) return;
  const gain = warmthNear(g, p.x, p.y), amulet = Math.min(0.8, ['amulet', 'armor', 'weapon', 'lantern'].reduce((a, k) => a + ((p.equipped[k] && p.equipped[k].warm) || 0), 0)); // тепло от вещей (Сердце Зимы, Ледяная кираса)
  if (gain > 0) { p.warmth = Math.min(100, p.warmth + gain * dt); p.freezeT = 0; return; }
  let loss = (g.flags.lanternLit && p.light > 0) ? 0.9 : 1.6;       // фонарь греет, пока в нём есть свет
  if (g.blizzardT > 0) loss += 3.2;                                  // вьюга Хозяйки
  if (amulet) loss *= 1 - amulet;                                    // Сердце Вечной Зимы, Ледяная кираса
  p.warmth = Math.max(0, p.warmth - loss * dt);
  if (p.warmth <= 0) { // замерзание: здоровье тает, на нуле — смерть
    p.freezeT = (p.freezeT || 0) + dt;
    p.hp -= p.stats.maxHp * 0.1 * dt; p.noHitT = 0;
    if (Math.random() < dt * 6) FX.parts.push({ x: p.x + rand(-6, 6), y: p.y - rand(2, 16), vx: 0, vy: -8, life: 0.6, max: 0.6, c: pick(['#9cd1ff', '#e8f0ff']), s: 1, g: 0 });
    if (p.freezeT > 0.5 && Math.floor(p.freezeT) !== Math.floor(p.freezeT - dt)) Sfx.play('hurt');
    if (p.hp <= 0) { p.hp = 0; g.deathCause = 'cold'; g.playerDied(); }
  }
}
// шкала тепла под основной панелью HUD
function drawWarmth(ctx) {
  const g = Game, p = g.player, w = p.warmth == null ? 100 : p.warmth, frac = w / 100;
  if (frac < 0.35) { // иней по краям экрана
    const a = (0.35 - frac) / 0.35 * 0.5 + (w <= 0 ? Math.sin(g.time * 6) * 0.08 : 0);
    ctx.fillStyle = `rgba(156,209,255,${a})`;
    for (let i = 0; i < 4; i++) { const s = 12 - i * 3; ctx.globalAlpha = 0.35 + i * 0.2; ctx.fillRect(0, 0, W, s); ctx.fillRect(0, H - s, W, s); ctx.fillRect(0, 0, s, H); ctx.fillRect(W - s, 0, s, H); }
    ctx.globalAlpha = 1;
  }
  UI.statusFrame(ctx, 3, 40, 130, 14);
  ctx.fillStyle = '#e8f6ff'; // снежинка
  for (const [dx, dy] of [[3, 0], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [3, 6], [0, 3], [1, 3], [2, 3], [4, 3], [5, 3], [6, 3], [1, 1], [5, 1], [1, 5], [5, 5]]) ctx.fillRect(27 + dx, 43 + dy, 1, 1);
  drawText(ctx, 'тепло', 6, 44, 4, frac < 0.25 ? '#9cd1ff' : '#8a7f9a');
  UI.fancyBar(ctx, 'warm', 36, 44, 92, 6, frac, Math.ceil(w) + '%');
  if (w <= 0) drawText(ctx, 'ТЫ ЗАМЕРЗАЕШЬ! СКОРЕЕ К ОГНЮ', W / 2, 96, 6, Math.sin(g.time * 6) > 0 ? '#ffffff' : '#9cd1ff', 'center');
  else if (frac < 0.25) drawText(ctx, 'Холодно... Ищи костёр или жаровню', W / 2, 96, 5, '#9cd1ff', 'center');
}
// вьюга Хозяйки: снежные полосы поверх мира
function drawBlizzard(c, t, k) {
  const a = clamp(Math.min(k, 4.5 - k) * 1.2, 0, 1);
  c.fillStyle = `rgba(232,244,255,${0.22 * a})`; c.fillRect(0, 0, W, H);
  c.fillStyle = `rgba(255,255,255,${0.8 * a})`;
  for (let i = 0; i < 90; i++) { const x = ((i * 53 + t * 260) % (W + 40)) - 20, y = ((i * 31 + t * 70 + i * i) % (H + 20)) - 10; c.fillRect(Math.round(x), Math.round(y), 3 + (i % 3), 1); }
}

// ---------- обитатели ----------
Object.assign(ENEMIES, {
  wolf: { name: 'Снежный волк', sprite: 'wolf', hw: 6, hh: 3, r: 7, speed: 66, ai: 'knight', stats: L => ({ hp: 20 + 8 * (L - 1), atk: 6 + 2 * (L - 1), def: Math.floor(L / 2), xp: 9 + 3 * (L - 1) }), gold: [2, 5], colors: ['#e8f0f8', '#8a9ab0', '#4a5a70'] },
  icespirit: { name: 'Ледяной дух', sprite: 'icespirit', hw: 5, hh: 3, r: 6, speed: 34, ai: 'mage', ghost: true, proj: 'icicle', stats: L => ({ hp: 16 + 7 * (L - 1), atk: 6 + 2 * (L - 1), def: Math.floor(L / 3), xp: 11 + 3 * (L - 1) }), gold: [3, 6], colors: ['#9cd1ff', '#e8f0ff', '#4f7fd1'] },
  golem: { name: 'Снежный голем', sprite: 'golem', hw: 7, hh: 4, r: 9, speed: 24, ai: 'knight', elite: true, stats: L => ({ hp: 55 + 18 * (L - 1), atk: 8 + Math.round(2.4 * (L - 1)), def: 2 + Math.floor(L / 2), xp: 24 + 6 * (L - 1) }), gold: [6, 12], colors: ['#e8f0f8', '#c8dcf0', '#5a6a80'] },
  frost: { name: 'Хозяйка Вьюги', sprite: 'frost', hw: 8, hh: 5, r: 12, speed: 40, boss: true, ai: 'frost', stats: L => ({ hp: 320 + 42 * L, atk: 6 + Math.round(1.3 * L), def: 2 + Math.floor(L / 2), xp: 180 + 20 * L }), gold: [80, 80], colors: ['#9cd1ff', '#e8f0ff', '#4f7fd1', '#ffffff'] },
});
const WOLF_TOP = [
  '................', '................', '..00........00..', '..040......040..', '..044000000440..', '..044444444440..', '..04b444444b40..',
  '..044444444440..', '...0443443440...', '....04400440....', '...0344444430...', '..034444444430..', '..034444444430..', '..033444444330..',
];
const WOLF_LEGS = [['...030....030...', '...000....000...'], ['....030..030....', '....000..000....']];
const GOLEM = [
  ['................', '.....000000.....', '....04444440....', '...0440440440...', '...0444hh4440...', '...0444444440...', '....00444400....', '.5..04444440..5.',
    '..504444444405..', '...0444444440...', '..044444444440..', '..044434443440..', '..044444444440..', '...0444444440...', '....00000000....', '................'],
  ['................', '.....000000.....', '....04444440....', '...0440440440...', '...0444hh4440...', '...0444444440...', '....00444400....', '5...04444440...5',
    '.5.0444444440.5.', '...0444444440...', '..044444444440..', '..044434443440..', '..044444444440..', '...0444444440...', '....00000000....', '................'],
];
function buildWinterSprites() {
  SPR.wolf = WOLF_LEGS.map(l => spr(WOLF_TOP.concat(l), null, false, true));
  SPR.golem = GOLEM.map(r => spr(r, null, false, true));
  SPR.icespirit = SHADOW_TAILS.map(t => spr(SHADOW_TOP.concat(t), { '1': 'b', 'k': 'a', 'm': '4' }));
  SPR.hermit = buildChar({ '6': '4', '9': '#3a5a7a', 'a': '#8cc4e8', '5': '#5a3a22' }, 'long');
}
Object.assign(NPCS, { hermit: { name: 'Отшельник Ивар', sprite: 'hermit' } });
Object.assign(QUESTS, { q_winter: { title: 'Вечная Зима', desc: 'Победи Хозяйку Вьюги на ледяном троне', type: 'flag', target: 'frostDead', count: 1, xp: 160, gold: 90 } });
Object.assign(FIXED_ITEMS, {
  winter_heart: () => ({ slot: 'amulet', name: 'Сердце Вечной Зимы', rarity: 'legendary', ilvl: 8, warm: 0.5, mods: [{ stat: 'maxHp', kind: 'flat', value: 30 }, { stat: 'def', kind: 'flat', value: 3 }, { stat: 'lightRegen', kind: 'flat', value: 1 }], value: 320 }),
});
Object.assign(CHESTS, {
  chest_winter1: { gold: 60, potions: 2, mats: { light: 4 } },
  chest_winter2: { gold: 80, potions: 2, item: { slot: 'armor', ilvl: 8, rarity: 'epic' } },
  chest_winter3: { gold: 100, mats: { star: 1, dark: 2 }, item: { slot: 'weapon', ilvl: 9, rarity: 'epic' } },
});
function hermitTalk(g) {
  const f = g.flags, p = g.player;
  if (f.frostDead) return g.say('hermit', ['Метель стихла... Впервые за сто лет я слышу тишину.', 'Но зима здесь вечная. Заходи погреться, {странник|странница}.']);
  if (!f.hermitGift) return g.say('hermit', [
    '{Живой|Живая}?! Сюда редко кто заходит. Это Вечная Зима — мир, где снег не тает никогда.',
    'Холод здесь убивает быстрее любой твари. Если замёрзнешь — не встанешь.',
    'Держись огня: костры и жаровни согревают. Фонарь тоже греет, пока в нём есть свет.',
    'На севере, на ледяном троне, сидит Хозяйка Вьюги. Это она держит зиму. Огонь ей не по нраву.',
    'Возьми масло. Без света тут долго не протянуть.',
  ], () => { f.hermitGift = true; p.potions.oil += 2; p.potions.heal += 1; Sfx.play('potion'); g.toast('Получено: 2 масла и зелье лечения', '#ffd84f'); g.startQuest('q_winter'); });
  return g.say('hermit', ['Грейся, пока можешь. Хозяйка Вьюги ждёт на севере.', 'Её вьюга выдувает тепло. Держись у жаровен вокруг трона.']);
}

// ---------- Хозяйка Вьюги ----------
BOSS_IMPL.frost = {
  setup(e) { Object.assign(e, { state: 'idle', t: 2, phase: 1, cast: null, castT: 0, bodyOff: 24, blizzT: 7, summonT: 5, face: 1 }); },
  mult(e, src) { return src === 'bolt' ? 2 : src === 'burn' ? 2 : 1; }, // боится огня
  flash(e) { e.stun = Math.max(e.stun, 1.2); FX.text(e.x, e.y - 44, 'ОСЛЕПЛЕНА!', '#fff4b0'); },
  update(e, dt) {
    const g = Game, p = g.player;
    e.flash -= dt; e.anim += dt; e.contactCd -= dt;
    if (e.phase === 1 && e.hp < e.maxHp * 0.5) { e.phase = 2; g.toast('Хозяйка Вьюги зовёт стаю!', '#9cd1ff'); Sfx.play('boss'); FX.addTrauma(0.5); }
    if (dist(p.x, p.y, e.x, e.y) < 16 && e.contactCd <= 0 && hurtPlayer(e.atk, e.x, e.y, { chill: 10 })) e.contactCd = 1;
    if (e.stun > 0) { e.stun -= dt; return; }
    const f = e.phase === 2 ? 0.75 : 1, dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    e.face = dx < 0 ? -1 : 1;
    if (!e.cast) { // плывёт над льдом и держит дистанцию
      const want = d > 92 ? 1 : d < 58 ? -1 : 0, side = Math.sin(e.anim * 0.7) > 0 ? 1 : -1;
      e.x += (dx / d * want - dy / d * side * 0.6) * e.def.speed * dt; e.y += (dy / d * want + dx / d * side * 0.6) * e.def.speed * dt;
    }
    const cx = WINTER_THRONE.x * TILE + 8, cy = WINTER_THRONE.y * TILE + 8, ax = e.x - cx, ay = e.y - cy, ad = Math.hypot(ax, ay), R = 5.2 * TILE;
    if (ad > R) { e.x = cx + ax / ad * R; e.y = cy + ay / ad * R; }
    e.blizzT -= dt;
    if (e.blizzT <= 0) { e.blizzT = rand(13, 16) * f; g.blizzardT = 4.5; g.toast('Вьюга! Держись у жаровен', '#e8f0ff'); Sfx.play('scream'); FX.addTrauma(0.3); }
    if (e.phase === 2) {
      e.summonT -= dt;
      if (e.summonT <= 0) {
        e.summonT = 14;
        const alive = g.enemies.filter(q => q.summoned && q.type === 'wolf' && !q.dead).length;
        for (let i = 0; i < Math.min(2, 3 - alive); i++) { const s = makeEnemy('wolf', Math.max(2, e.level - 1), e.x + rand(-36, 36), e.y + rand(16, 30)); s.aggro = true; s.summoned = true; g.enemies.push(s); FX.burst(s.x, s.y - 6, 12, ['#e8f0f8', '#9cd1ff'], 50, 0.5); }
      }
    }
    if (e.cast) { e.castT -= dt; if (e.castT <= 0) e.cast = null; return; }
    e.t -= dt;
    if (e.t > 0) return;
    e.t = rand(1.5, 2.2) * f;
    const a = Math.atan2(p.cy - (e.y - 20), p.x - e.x);
    if (Math.random() < 0.55) { // веер сосулек
      e.cast = 'icicles'; e.castT = 0.5;
      const n = e.phase === 2 ? 7 : 5;
      for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * 0.2; g.projs.push({ x: e.x, y: e.y - 20, vx: Math.cos(b) * 110, vy: Math.sin(b) * 110, r: 3, owner: 'enemy', kind: 'icicle', atk: e.atk * 0.8, life: 2.6 }); }
      Sfx.play('shoot');
    } else { // ледяные шипы из-под снега
      e.cast = 'spikes'; e.castT = 0.6;
      for (let i = 0; i < 3 + e.phase; i++) { const tt = 0.9 + i * 0.12; g.telegraphs.push({ x: p.x + (i ? rand(-34, 34) : 0), y: p.y + (i ? rand(-24, 24) : 0), r: 14, t: tt, max: tt, atk: e.atk * 1.2 }); }
      Sfx.play('slam');
    }
  },
  draw(ctx, e, camX, camY) {
    const t = e.anim, X = Math.round(e.x - camX), Y = Math.round(e.y - camY), hover = Math.round(Math.sin(t * 2) * 2) - 4, white = e.flash > 0;
    const R = (x, y, w, h, c) => { ctx.fillStyle = white ? '#ffffff' : c; ctx.fillRect(X + x, Y + y + hover, w, h); };
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(X - 12, Y + 1, 24, 3);
    const fa = monArt('frost');
    if (fa) {
      drawMonFrame(ctx, fa, t * 4, e.x, e.y + hover + 4, camX, camY, { white, flip: Game.player.x < e.x });
      for (let i = 0; i < 4; i++) { const a = t * 1.6 + i * Math.PI / 2; R(Math.round(Math.cos(a) * 16), -16 + Math.round(Math.sin(a) * 6), 2, 3, '#c8ecff'); } // осколки вокруг
      return;
    }
    for (let j = 0; j < 22; j++) { // платье-метель
      const w = 3 + Math.round(j * 0.55), sway = Math.round(Math.sin(t * 3 + j * 0.3) * (j / 22) * 2);
      R(-w - 1 + sway, -22 + j, w * 2 + 2, 1, '#0d0b14');
      R(-w + sway, -22 + j, w * 2, 1, j % 4 === 0 ? '#e8f6ff' : j % 4 === 2 ? '#8cc4e8' : '#b8dcf4');
    }
    R(-4, -30, 8, 9, '#0d0b14'); R(-3, -29, 6, 7, '#dce8f4');                 // лицо
    for (let k = 0; k < 10; k++) R(-6 - (k % 2), -30 + k, 2, 1, '#e8f6ff'), R(4 + (k % 2), -30 + k, 2, 1, '#e8f6ff'); // длинные белые волосы
    for (const [cx, h] of [[-5, 4], [-2, 6], [1, 6], [4, 4]]) R(cx, -30 - h, 2, h, '#9cd1ff'); // ледяная корона
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) R(s * (6 + k), -20 + Math.round(k * 0.4) + (e.cast ? -2 : 0), 1, 1, '#c8ecff'); // руки
    for (let i = 0; i < 4; i++) { const a = t * 1.6 + i * Math.PI / 2; R(Math.round(Math.cos(a) * 16), -16 + Math.round(Math.sin(a) * 6), 2, 3, '#c8ecff'); } // осколки вокруг
  },
  glow(ctx, e, camX, camY) {
    const X = Math.round(e.x - camX), Y = Math.round(e.y - camY) + Math.round(Math.sin(e.anim * 2) * 2) - 4, fa = monArt('frost');
    if (fa && fa.glow) drawMonFrame(ctx, fa, e.anim * 4, e.x, Y + camY + 4, camX, camY, { glow: true, flip: Game.player.x < e.x });
    else { ctx.fillStyle = e.phase === 2 ? '#ffffff' : '#9cf0ff'; ctx.fillRect(X - 2, Y - 27, 1, 1); ctx.fillRect(X + 1, Y - 27, 1, 1); }
    if (e.cast === 'icicles') { ctx.fillStyle = '#e8f6ff'; for (let i = 0; i < 6; i++) ctx.fillRect(X + rand(-10, 10), Y - 24 + rand(-6, 6), 1, 1); }
  },
};
