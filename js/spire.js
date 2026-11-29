'use strict';
// ============================================================
// Финальная локация «Шпиль Затмения»: платформы над звёздной бездной
// Лагерь у портала (кузнец, торговец, костёр) -> залы со стражами -> тронный зал Короля
// ============================================================
Object.assign(T, { VFLOOR: 21, VOID: 22, CLIFF: 23, PILLAR: 24, RUNE: 25, PORTAL: 26 });
for (const id of [T.VOID, T.CLIFF, T.PILLAR]) SOLID.add(id);
OPAQUE.add(T.PILLAR);
OVERLAY.add(T.PILLAR);
for (const id of [T.VOID, T.RUNE, T.PORTAL]) ANIM.add(id);
const ANIM_RATE = { [T.WATER]: 2, [T.SEAL]: 8, [T.VOID]: 1.5, [T.RUNE]: 2, [T.PORTAL]: 10 };

Object.assign(REGIONS, {
  spire_hub: { name: 'Лагерь у Портала', ambient: 0.42, drain: 0 },
  spire: { name: 'Шпиль Затмения', ambient: 0.85, drain: 1.7 },
  throne: { name: 'Тронный зал', ambient: 0.78, drain: 1.6 },
});

function buildSpireTiles() {
  const many = (n, fn, seed) => Array.from({ length: n }, (_, k) => tileCanvas(fn, seed + k * 101));
  const floor = (x, r) => {
    px(x, '#262038', 0, 0, 16, 16);
    px(x, '#18132a', 0, 7, 16, 1); px(x, '#18132a', 0, 15, 16, 1); px(x, '#18132a', 7, 0, 1, 7); px(x, '#18132a', 11, 8, 1, 7);
    px(x, '#352c4f', 0, 0, 7, 1); px(x, '#352c4f', 8, 0, 8, 1); px(x, '#352c4f', 0, 8, 11, 1); px(x, '#352c4f', 12, 8, 4, 1);
    speckle(x, r, '#1f1a31', 10);
    if (r() < 0.35) { const i = 1 + Math.floor(r() * 12), j = 1 + Math.floor(r() * 12); px(x, '#3a1e5a', i, j, 1, 2); px(x, '#3a1e5a', i + 1, j + 2, 1, 2); }
  };
  TILESET[T.VFLOOR] = many(4, floor, 31);
  const stars = (x, r, f) => {
    px(x, '#05030a', 0, 0, 16, 16);
    for (let k = 0; k < 5; k++) {
      const i = Math.floor(r() * 16), j = Math.floor(r() * 16), c = rpick(r, ['#e8e4f0', '#6fa8ff', '#c08cff', '#3a3050', '#3a3050']);
      if ((k + f) % 3 !== 0) px(x, c, i, j);
    }
  };
  TILESET[T.VOID] = [0, 1].map(f => tileCanvas((x, r) => stars(x, r, f), 32));
  TILESET[T.CLIFF] = [tileCanvas((x, r) => {
    stars(x, r, 0);
    const rows = ['#2c2442', '#2c2442', '#221b36', '#1b152c', '#151022', '#100c1a', '#0b0813'];
    rows.forEach((c, j) => px(x, c, 0, j, 16, 1));
    for (let i = 0; i < 16; i++) if (r() < 0.5) px(x, '#0b0813', i, 7, 1, 1 + Math.floor(r() * 3));
    for (let i = 0; i < 16; i += 3 + Math.floor(r() * 3)) px(x, '#3a3050', i, 1, 1, 3);
  }, 33)];
  TILESET[T.PILLAR] = [tileCanvas(x => {
    px(x, 'rgba(0,0,0,0.4)', 1, 14, 14, 2);
    px(x, '#0d0b14', 2, 12, 12, 4); px(x, '#2c2442', 3, 12, 10, 3);
    px(x, '#0d0b14', 3, 1, 10, 12); px(x, '#3a3050', 4, 2, 8, 10); px(x, '#5f5375', 4, 2, 2, 10); px(x, '#221b36', 10, 2, 2, 10);
    px(x, '#0d0b14', 2, 0, 12, 3); px(x, '#4a3f5c', 3, 0, 10, 2);
    px(x, '#c08cff', 7, 5, 2, 1); px(x, '#7a3cc9', 7, 6, 2, 3); px(x, '#c08cff', 7, 9, 2, 1);
  }, 34)];
  TILESET[T.RUNE] = [0, 1].map(f => tileCanvas((x, r) => {
    floor(x, r);
    const c = f ? '#c08cff' : '#7a3cc9';
    for (let a = 0; a < Math.PI * 2; a += 0.3) px(x, c, Math.round(7.5 + Math.cos(a) * 5), Math.round(7.5 + Math.sin(a) * 5));
    px(x, c, 7, 4, 2, 8); px(x, c, 4, 7, 8, 2); px(x, f ? '#e8e4f0' : '#c08cff', 7, 7, 2, 2);
  }, 35));
  TILESET[T.PORTAL] = [0, 1, 2, 3].map(f => tileCanvas(x => {
    px(x, '#05030a', 0, 0, 16, 16);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const dx = i - 7.5, dy = j - 7.5, d = Math.hypot(dx, dy);
      if (d > 7.6) continue;
      const a = Math.atan2(dy, dx), band = Math.floor((a / (Math.PI * 2)) * 6 + d * 0.8 - f * 0.75 + 12) % 4;
      px(x, d > 6.8 ? '#0d0b14' : ['#3a1e5a', '#7a3cc9', '#c08cff', '#e8e4f0'][band], i, j);
    }
  }, 36));
}

function genSpire() {
  const m = newMap('spire', 62, 44, T.VOID, T.VFLOOR);
  m.name = 'Шпиль Затмения';
  const rect = (x0, y0, x1, y1, id = T.VFLOOR) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tset(m, x, y, id); };
  rect(3, 16, 14, 27);                       // лагерь
  rect(15, 21, 20, 22);                      // мост A
  rect(21, 14, 33, 29);                      // большой зал
  for (const [x, y] of [[24, 18], [29, 18], [24, 24], [29, 24]]) rect(x, y, x + 1, y + 1, T.VOID); // провалы в зале
  rect(28, 10, 29, 13); rect(25, 4, 32, 9);  // северный мост и сокровищница
  rect(28, 30, 29, 33); rect(25, 34, 32, 39); // южный мост и зал
  rect(34, 21, 38, 22);                      // мост B
  rect(39, 17, 44, 26);                      // преддверие
  rect(45, 21, 46, 22);                      // мост C
  for (let y = 14; y <= 30; y++) for (let x = 45; x <= 61; x++) if ((x - 53) ** 2 + (y - 22) ** 2 <= 52) tset(m, x, y, T.VFLOOR); // арена
  for (const [x, y] of [[22, 15], [32, 15], [22, 28], [32, 28], [39, 17], [44, 17], [39, 26], [44, 26]]) tset(m, x, y, T.PILLAR);
  // руны: свет и украшение
  const runes = [[8, 20], [5, 25], [12, 25], [27, 21], [28, 6], [28, 37]];
  for (let i = 0; i < 8; i++) runes.push([Math.round(53 + Math.cos(i / 8 * Math.PI * 2) * 4), Math.round(22 + Math.sin(i / 8 * Math.PI * 2) * 4)]);
  for (const [x, y] of runes) { tset(m, x, y, T.RUNE); m.lights.push({ x: x * 16 + 8, y: y * 16 + 8, r: 16, violet: true }); }
  tset(m, 4, 21, T.PORTAL);
  m.lights.push({ x: 4 * 16 + 8, y: 21 * 16 + 8, r: 40, violet: true });
  // обрыв: клетка бездны прямо под платформой рисуется как скальная стена
  for (let y = m.h - 1; y > 0; y--) for (let x = 0; x < m.w; x++) {
    const above = tget(m, x, y - 1);
    if (tget(m, x, y) === T.VOID && (above === T.VFLOOR || above === T.RUNE || above === T.PILLAR || above === T.PORTAL)) tset(m, x, y, T.CLIFF);
  }
  m.objs.push(
    { kind: 'fire', id: 'fire_spire', x: 9, y: 23 },
    { kind: 'npc', id: 'eternal', x: 12, y: 17.5 },
    { kind: 'chest', id: 'chest_spire1', x: 28, y: 5 },
    { kind: 'chest', id: 'chest_spire2', x: 28, y: 38 },
    { kind: 'chest', id: 'chest_spire3', x: 43, y: 19 },
    { kind: 'brazier', id: 'sbr1', x: 50, y: 17 }, { kind: 'brazier', id: 'sbr2', x: 56, y: 17 },
    { kind: 'brazier', id: 'sbr3', x: 50, y: 27 }, { kind: 'brazier', id: 'sbr4', x: 56, y: 27 },
  );
  m.spawns.push(
    { type: 'voidknight', level: 9, x: 27, y: 21 }, { type: 'mage', level: 9, x: 23, y: 16 }, { type: 'mage', level: 9, x: 31, y: 27 },
    { type: 'wraith', level: 9, x: 31, y: 16 }, { type: 'wraith', level: 9, x: 23, y: 27 }, { type: 'skeleton', level: 9, x: 27, y: 15 }, { type: 'skeleton', level: 9, x: 27, y: 28 },
    { type: 'mage', level: 10, x: 26, y: 6 }, { type: 'mage', level: 10, x: 31, y: 6 }, { type: 'wraith', level: 10, x: 28, y: 8 },
    { type: 'voidknight', level: 10, x: 28, y: 36 }, { type: 'wraith', level: 10, x: 26, y: 37 }, { type: 'wraith', level: 10, x: 31, y: 37 },
    { type: 'voidknight', level: 10, x: 41, y: 20 }, { type: 'voidknight', level: 10, x: 41, y: 24 }, { type: 'mage', level: 10, x: 43, y: 22 },
  );
  m.reach = floodReach(m, 6, 22);
  return m;
}
