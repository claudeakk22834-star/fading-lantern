'use strict';
// ============================================================
// Часовая башня на краю мира — третий путь Часов Безвременья (выбор пути — вкладка «Путь», js/clockwork.js).
// Нужно: пружина часов на пределе (обе пружины у Орвина). Выбрал башню — часы показывают маршрут:
// светящаяся тропа по поверхности ведёт к тайной двери в самом углу мира.
// За дверью — длинная Дорога над бездной: осыпающиеся плиты, маятники, пилы, паровые клапаны, пушки и стражи.
// Потом подъём по этажам: Зал маятников, Зал шестерён, Зал стрелок, Зал заводных стражей,
// а на вершине, в Сердце механизма, — Смотритель Времени. Награда: Стрелка Смотрителя, а Смотритель заводит
// Часы заново (возвраты снова полные).
// ============================================================
Object.assign(T, { TW_DOOR: 91, TW_SEAL: 92, TW_HOLE: 93 }); // TW_HOLE — дыра на месте осыпавшейся плиты (не стена: можно упасть)
SOLID.add(T.TW_SEAL); OVERLAY.add(T.TW_DOOR); ANIM.add(T.TW_DOOR); ANIM_RATE[T.TW_DOOR] = 4;
const TW = {
  W: 27, H: 184, ARRIVE: { x: 13, y: 175 }, RIFT: { x: 13, y: 179 }, GATE: { x: 13, y: 93 },
  F1: { x0: 11, y0: 74, x1: 15, y1: 89 }, F2: { x0: 6, y0: 57, x1: 20, y1: 69 }, F3: { x: 13, y: 46, r: 6.5 },
  F4: { x0: 6, y0: 22, x1: 20, y1: 34 }, TOP: { x: 13, y: 9, r: 7.5 },
};
Object.assign(REGIONS, {
  tw_path: { name: 'Дорога над бездной', ambient: 0.5, drain: 0.2 },
  tw_gate: { name: 'Подножие Часовой башни', ambient: 0.45, drain: 0 },
  tw_f1: { name: 'Зал маятников', ambient: 0.5, drain: 0.3 },
  tw_f2: { name: 'Зал шестерён', ambient: 0.5, drain: 0.3 },
  tw_f3: { name: 'Зал стрелок', ambient: 0.5, drain: 0.3 },
  tw_f4: { name: 'Зал заводных стражей', ambient: 0.55, drain: 0.4 },
  tw_top: { name: 'Сердце механизма', ambient: 0.5, drain: 0.4 },
  tw_bridge: { name: 'Лестница над бездной', ambient: 0.55, drain: 0.2 },
});
NPCS.tw_keeper = { name: 'Смотритель Времени', sprite: 'timekeeper' };
function buildKeeperPortrait() { // 16×16: циферблат вместо лица, фиолетовая мантия с золотой каймой
  const cv = makeCanvas(16, 16), c = cv.getContext('2d'), P = (col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  for (let j = 0; j < 7; j++) { const w = 3 + j; P('#0d0b14', 8 - w - 1, 9 + j, w * 2 + 2, 1); P(j === 6 ? '#ffd84f' : '#3a1e5a', 8 - w, 9 + j, w * 2, 1); }
  P('#7a3cc9', 7, 10, 2, 6);
  for (let y = 0; y < 10; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 5); if (d <= 5) P(d > 4.1 ? '#0d0b14' : d > 3.3 ? '#c9822a' : '#fff4b0', x, y); }
  P('#0d0b14', 7, 2, 1, 3); P('#0d0b14', 8, 4, 2, 1); P('#d13c3c', 7, 4, 1, 1);
  const fr = [{ img: cv, w: 16, h: 16 }];
  SPR.timekeeper = { down: fr, up: fr, left: fr, right: fr };
}
Object.assign(QUESTS, { q_tower: { title: 'Часовая башня', desc: 'Поднимись на вершину башни', type: 'flag', target: 'towerDone', count: 1, xp: 450, gold: 250,
  text: () => (Game.map && Game.map.id === 'tower' ? 'Поднимись в Сердце механизма' : 'Иди по светящейся тропе к краю мира') } });
Object.assign(FIXED_ITEMS, { keeper_hand: () => ({ slot: 'weapon', name: 'Стрелка Смотрителя', rarity: 'legendary', ilvl: 13, power: 'light', icon: 'sw_light', mods: [{ stat: 'atk', kind: 'flat', value: 17 }, { stat: 'crit', kind: 'flat', value: 0.1 }, { stat: 'speed', kind: 'flat', value: 0.05 }], value: 900 }) });
Object.assign(ITEM_DESC, { keeper_hand: 'Минутная стрелка главных часов мира. Смотритель снял её сам — значит, время на твоей стороне.' });

function buildTowerTiles() {
  TILESET[T.TW_DOOR] = [0, 1, 2, 3].map(f => tileCanvas(x => { // тайная дверь: латунная арка, внутри дрожит циферблат
    for (let j = 1; j < 16; j++) for (let i = 2; i < 14; i++) {
      const top = j < 6 ? Math.hypot(i + 0.5 - 8, j + 0.5 - 6) <= 6 : true; if (!top) continue;
      const edge = i === 2 || i === 13 || (j < 6 && Math.hypot(i + 0.5 - 8, j + 0.5 - 6) > 5);
      px(x, edge ? '#0d0b14' : (i === 3 || i === 12 || (j < 7 && Math.hypot(i + 0.5 - 8, j + 0.5 - 6) > 4)) ? '#c9822a' : (i + j + f) % 5 === 0 ? '#3a1e5a' : '#1a1426', i, j);
    }
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; px(x, k % 3 ? '#8a7f9a' : '#ffd84f', Math.round(7.5 + Math.cos(a) * 3), Math.round(8.5 + Math.sin(a) * 3)); }
    const a = f / 4 * Math.PI * 2 - Math.PI / 2; px(x, '#fff4b0', Math.round(7.5 + Math.cos(a) * 2), Math.round(8.5 + Math.sin(a) * 2)); px(x, '#ffd84f', 7, 8, 2, 2);
  }, 901 + f));
  TILESET[T.TW_HOLE] = [tileCanvas(x => { // дыра: сквозь неё видна бездна, по краям — обломки плиты
    for (let i = 0; i < 16; i++) { if ((i * 7) % 5 < 3) px(x, '#3a3346', i, 0, 1, 1 + (i % 3)); if ((i * 3) % 4 < 2) px(x, '#241d30', i, 15 - (i % 2), 1, 1); }
    for (const [i, j] of [[0, 4], [0, 9], [15, 6], [15, 11], [1, 13], [14, 2]]) px(x, '#3a3346', i, j, 1, 2);
  }, 906)];
  TILESET[T.TW_SEAL] = [tileCanvas(x => { // решётка: открывается, когда стражи побеждены
    px(x, '#16101f', 0, 0, 16, 16);
    for (let i = 1; i < 16; i += 4) { px(x, '#0d0b14', i - 1, 0, 3, 16); px(x, '#c9822a', i, 0, 1, 16); }
    px(x, '#0d0b14', 0, 6, 16, 3); px(x, '#ffd84f', 0, 7, 16, 1);
  }, 905)];
}

// Дорога над бездной (снизу вверх): площадка у двери → осыпающийся мост → галерея маятников → площадка стражей →
// шестерённый пролёт → паровая лестница → площадка фонаря → последний мост → к подножию башни
const TW_PATH = [
  { x0: 10, y0: 172, x1: 16, y1: 178 }, { x0: 13, y0: 179, x1: 13, y1: 179 }, // площадка у двери, внизу — разлом наружу
  { x0: 13, y0: 158, x1: 13, y1: 171 },                                     // осыпающийся мост в одну плиту
  { x0: 9, y0: 152, x1: 17, y1: 157 },                                      // площадка первого фонаря
  { x0: 2, y0: 154, x1: 8, y1: 155 }, { x0: 2, y0: 132, x1: 3, y1: 153 },   // галерея маятников
  { x0: 1, y0: 124, x1: 8, y1: 131 },                                       // площадка стражей с клапанами
  { x0: 9, y0: 129, x1: 23, y1: 131 },                                      // шестерённый пролёт (три полосы)
  { x0: 22, y0: 112, x1: 23, y1: 128 },                                     // паровая лестница
  { x0: 17, y0: 104, x1: 25, y1: 111 },                                     // площадка второго фонаря
  { x0: 5, y0: 106, x1: 16, y1: 107 },                                      // последний мост
  { x0: 4, y0: 99, x1: 6, y1: 105 }, { x0: 4, y0: 96, x1: 14, y1: 98 },     // пилы на подъёме и выход к подножию
];
const TW_CRUMBLE = [[13, 158, 13, 171], [4, 154, 7, 155], [9, 106, 12, 107], [2, 136, 3, 137]]; // треснувшие плиты [x0, y0, x1, y1]
const TW_LANTERNS = [{ x: 15, y: 174 }, { x: 15, y: 153 }, { x: 24, y: 110 }, { x: 15, y: 91 }]; // часовые фонари: запоминают, куда вернуть
function genTower() {
  const m = newMap('tower', TW.W, TW.H, T.CK_VOID, T.CK_VOID);
  m.name = 'Часовая башня';
  const fl = (x, y) => tset(m, x, y, T.CK_FLOOR), rect = (r) => { for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) fl(x, y); };
  const disk = (c) => { for (let y = Math.floor(c.y - c.r); y <= Math.ceil(c.y + c.r); y++) for (let x = Math.floor(c.x - c.r); x <= Math.ceil(c.x + c.r); x++) if (Math.hypot(x - c.x, y - c.y) <= c.r) fl(x, y); };
  rect({ x0: 10, y0: 90, x1: 16, y1: 95 }); rect(TW.F1); rect(TW.F2); disk(TW.F3); rect(TW.F4); disk(TW.TOP);
  for (const [y0, y1] of [[70, 73], [53, 56], [35, 39], [17, 21]]) rect({ x0: 12, y0, x1: 14, y1 }); // лестницы над бездной
  for (const r of TW_PATH) rect(r); // Дорога над бездной: от двери зигзагом к подножию
  tset(m, TW.RIFT.x, TW.RIFT.y, T.CK_RIFT);
  m.crumble = new Set(); for (const [x0, y0, x1, y1] of TW_CRUMBLE) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m.crumble.add(y * m.w + x);
  for (let x = 12; x <= 14; x++) tset(m, x, 21, T.TW_SEAL); // решётка над залом стражей
  for (let y = 1; y < m.h; y++) for (let x = 0; x < m.w; x++) { // торцы плит
    const i = y * m.w + x, up = m.t[i - m.w];
    if (m.t[i] === T.CK_VOID && (up === T.CK_FLOOR || up === T.CK_RIFT || up === T.TW_SEAL)) m.t[i] = T.CK_LIP;
  }
  for (const [x, y] of [[13, 84], [13, 76], [9, 63], [17, 63], [13, 46], [9, 28], [17, 28], [8, 9], [18, 9], [13, 165], [5, 154], [3, 142], [16, 130], [22, 120], [11, 106], [5, 102], [9, 97]]) m.lights.push({ x: x * 16 + 8, y: y * 16 + 8, r: 34, warm: true });
  for (const c of TW_LANTERNS) m.lights.push({ x: c.x * 16 + 8, y: c.y * 16 + 2, r: 26, warm: true, lantern: c });
  m.bg = clockBackdrop(7777, { far: { w: 320, h: 1020 }, near: { w: 360, h: 1720 }, farN: 44, nearN: 40, face: { x: 160, y: 300, R: 64 } });
  m.reach = floodReach(m, TW.ARRIVE.x, TW.ARRIVE.y);
  return m;
}

// ---------- заводной страж ----------
Object.assign(ENEMIES, {
  automaton: { name: 'Заводной страж', sprite: 'skeleton', hw: 5, hh: 3, r: 8, speed: 40, stats: L => ({ hp: 36 + 12 * (L - 1), atk: 8 + 2.2 * (L - 1), def: 2 + (L - 1) * 0.8, xp: 18 + 4 * (L - 1) }), gold: [3, 8], colors: ['#c9822a', '#ffd84f', '#5a3a22'] },
  timekeeper: { name: 'Смотритель Времени', sprite: 'skeleton', hw: 10, hh: 6, r: 14, speed: 40, boss: true, stats: L => ({ hp: 950 + 95 * L, atk: 10 + Math.round(2 * L), def: 5 + Math.floor(L * 0.6), xp: 650 + 50 * L }), gold: [300, 300], colors: ['#ffd84f', '#c08cff', '#fff4b0', '#ffffff'] },
});
// заводной страж: латунный корпус-бочка, шлем с горящим глазом, окошко с шестернёй, поршневые ноги, клинок и ключ на спине
function drawAutomaton(ctx, e, camX, camY, white) {
  const f = e.face || 1, X = Math.round(e.x - camX), Y = Math.round(e.y - camY), t = e.anim || 0;
  const walk = e.state === 'walk', wind = e.state === 'wind', lunge = e.state === 'lunge';
  const lean = lunge ? 2 : wind ? -1 : 0, crouch = wind ? 1 : 0, ph = walk ? Math.sin(t * 11) : 0;
  const bob = walk ? Math.round(Math.abs(Math.sin(t * 11)) * -1) : 0, by = Y + crouch + bob;
  // R: прямоугольник в координатах стража (x — вперёд по взгляду), зеркалится по стороне
  const R = (x, y, w, h, c, yy = by) => { ctx.fillStyle = white ? '#ffffff' : c; ctx.fillRect(f > 0 ? X + x : X - x - w, yy + y, w, h); };
  const O = '#0d0b14', BD = '#5a3a22', BM = '#8b5a2b', B = '#c9822a', BL = '#ffd84f', HI = '#fff4b0', SD = '#3a3346', S = '#8a7f9a', SL = '#c9c4d6';
  // ноги-поршни (шагают по очереди)
  for (const [lx, side] of [[-4, 1], [1, -1]]) {
    const lift = walk ? Math.max(0, Math.round(ph * side * 2)) : 0, sx = walk ? Math.round(ph * side) : 0, fy = Y - lift;
    R(lx - 1 + sx, -2, 5, 2, O, fy); R(lx + sx, -2, 4, 1, BM, fy); R(lx + sx, -1, 4, 1, BD, fy); // ступня
    R(lx + sx, -7, 3, 5, O, fy); R(lx + 1 + sx, -7, 1, 5, SL, fy); R(lx + 2 + sx, -7, 1, 4, S, fy); // голень-поршень
    R(lx + sx, -9 + crouch, 3, 3, O, Y + bob); R(lx + 1 + sx, -8 + crouch, 1, 1, BL, Y + bob); // колено
  }
  // ключ на спине: крутится, при заводе — быстрее
  const kw = Math.round(Math.abs(Math.cos(e.key || 0)) * 3);
  R(-9 + lean, -17, 3, 1, O); R(-9 + lean, -17, 2, 1, S);
  R(-11 + lean, -19 - kw + 2, 2, 2 + kw * 2 - 2 + 2, O); R(-11 + lean, -18 - kw + 2, 1, kw * 2, SL);
  // задняя рука
  R(-8 + lean, -19, 3, 7, O); R(-7 + lean, -18, 1, 5, S); R(-8 + lean, -13, 3, 2, BM);
  // корпус-бочка
  R(-6 + lean, -22, 12, 13, O);
  R(-5 + lean, -21, 10, 11, B); R(-5 + lean, -21, 2, 11, BL); R(3 + lean, -21, 2, 11, BM); R(-5 + lean, -11, 10, 1, BD);
  R(-5 + lean, -18, 10, 1, BM); R(-5 + lean, -14, 10, 1, BM); // обручи
  for (const [rx, ry] of [[-4, -20], [3, -20], [-4, -12], [3, -12]]) R(rx + lean, ry, 1, 1, HI); // заклёпки
  // окошко на груди: шестерёнка и сердце-лампа
  R(-2 + lean, -18, 5, 5, O); R(-1 + lean, -17, 3, 3, '#2a1e3a');
  const ga = (e.key || 0) * 0.7, gx = Math.round(Math.cos(ga)), gy = Math.round(Math.sin(ga));
  R(lean + gx, -16 + gy, 1, 1, B); R(lean - gx, -16 - gy, 1, 1, B);
  R(lean, -16, 1, 1, wind ? (Math.sin(t * 30) > 0 ? HI : BL) : (Math.sin(t * 5) > 0 ? '#ff5a5a' : '#8b2a2a'));
  // пояс
  R(-6 + lean, -10, 12, 2, O); R(-5 + lean, -10, 10, 1, SD); R(-1 + lean, -10, 2, 1, BL);
  // наплечники
  R(-8 + lean, -23, 5, 4, O); R(-7 + lean, -22, 3, 2, BL); R(-7 + lean, -20, 3, 1, BM);
  R(4 + lean, -23, 5, 4, O); R(5 + lean, -22, 3, 2, B); R(5 + lean, -20, 3, 1, BD);
  // шлем-купол с прорезью и глазом
  R(-4 + lean, -30, 9, 8, O);
  R(-3 + lean, -29, 7, 6, B); R(-3 + lean, -29, 3, 2, BL); R(-2 + lean, -29, 1, 1, HI); R(2 + lean, -27, 2, 4, BM);
  R(-3 + lean, -26, 7, 2, O); const eye = wind ? HI : lunge ? BL : '#ff5a5a';
  R(1 + lean, -26, 3, 1, eye); R(2 + lean, -25, 1, 1, eye);
  R(-1 + lean, -32, 2, 2, O); R(-1 + lean, -32, 1, 1, S); // трубка-дымоход
  // передняя рука с клинком: при выпаде вытянута вперёд
  if (lunge) {
    R(5 + lean, -19, 6, 3, O); R(5 + lean, -18, 5, 1, S); R(10 + lean, -19, 3, 3, BM);
    R(13 + lean, -19, 7, 2, O); R(13 + lean, -19, 6, 1, SL); R(19 + lean, -19, 1, 1, HI);
  } else {
    const sw = wind ? -2 : walk ? Math.round(-ph) : 0;
    R(5 + lean, -19, 3, 7, O); R(6 + lean, -18, 1, 5, S); R(5 + lean, -13, 3, 2, BM);
    R(7 + lean + sw, -16, 2, 9, O); R(7 + lean + sw, -16, 1, 8, SL); R(8 + lean + sw, -9, 1, 1, HI); // клинок вниз
  }
  // пар из трубки при заводе
  if (wind && !white) { ctx.globalAlpha = 0.7; ctx.fillStyle = '#e8e4f0'; for (let k = 0; k < 3; k++) { const q = (t * 3 + k / 3) % 1; ctx.fillRect(X + Math.round((f > 0 ? 0 : -1) + Math.sin(t * 8 + k) * 2), by - 33 - Math.round(q * 8), 1 + (k % 2), 1); } ctx.globalAlpha = 1; }
}
BOSS_IMPL.automaton = {
  setup(e) { Object.assign(e, { state: 'walk', t: rand(0.5, 1.2), bodyOff: 15, face: 1, key: Math.random() * 6, aggro: true }); },
  immune: () => false,
  flash(e) { e.stun = Math.max(e.stun, 1.4); FX.text(e.x, e.y - 26, 'ЗАКЛИНИЛО!', '#fff4b0'); },
  update(e, dt) {
    if (slTick(e, dt)) return;
    const g = Game, p = g.player, d = dist(e.x, e.y, p.x, p.y), ux = (p.x - e.x) / (d || 1), uy = (p.y - e.y) / (d || 1);
    e.key += dt * (e.state === 'wind' ? 22 : 5); e.aggro = true; if (e.state !== 'lunge' && Math.abs(p.x - e.x) > 2) e.face = p.x > e.x ? 1 : -1;
    if (e.state === 'walk') { moveBox(g.map, e, (ux * e.def.speed + e.kbx) * dt, (uy * e.def.speed + e.kby) * dt); e.t -= dt; if (d < 36 && e.t <= 0) { e.state = 'wind'; e.t = 0.45; e.lx = ux; e.ly = uy; Sfx.play('tick'); } }
    else if (e.state === 'wind') { e.t -= dt; if (e.t <= 0) { e.state = 'lunge'; e.t = 0.26; Sfx.play('swing'); } }
    else if (e.state === 'lunge') { e.t -= dt; moveBox(g.map, e, e.lx * 230 * dt, e.ly * 230 * dt); if (d < e.r + 9 && e.contactCd <= 0 && hurtPlayer(e.atk * 1.3, e.x, e.y)) e.contactCd = 0.8; if (e.t <= 0) { e.state = 'walk'; e.t = rand(0.8, 1.4); } }
    if (d < e.r + 4 && e.contactCd <= 0 && hurtPlayer(e.atk * 0.6, e.x, e.y)) e.contactCd = 0.9;
  },
  draw(ctx, e, camX, camY) { drawShadow(ctx, e.x, e.y, camX, camY, 11); drawAutomaton(ctx, e, camX, camY, e.flash > 0); drawEnemyBars(ctx, e, camX, camY, 36); },
  glow(ctx, e, camX, camY) { const f = e.face || 1, X = Math.round(e.x - camX), Y = Math.round(e.y - camY); ctx.fillStyle = e.state === 'wind' ? '#fff4b0' : '#ff5a5a'; ctx.fillRect(X + (f > 0 ? 1 : -4), Y - 26, 3, 2); ctx.fillRect(X - (f > 0 ? 0 : 1), Y - 16, 1, 1); },
};

// ---------- Смотритель Времени ----------
BOSS_IMPL.timekeeper = {
  setup(e) { Object.assign(e, { state: 'idle', t: 2.2, phase: 1, cycle: 0, beams: [], loop: null, called: false, bodyOff: 22, home: { x: e.x, y: e.y } }); },
  immune: () => false,
  flash(e) { e.stun = Math.max(e.stun, 1.3); e.beams = []; FX.text(e.x, e.y - 44, 'ВРЕМЯ ЗАМЕРЛО!', '#fff4b0'); },
  mult: () => 1,
  update(e, dt) {
    if (slTick(e, dt)) return;
    const g = Game, p = g.player; e.aggro = true;
    e.ang = (e.ang || 0) + dt * 0.6; // плывёт по кругу над залом
    const tx = e.home.x + Math.cos(e.ang) * 40, ty = e.home.y + Math.sin(e.ang * 1.3) * 22;
    moveBox(g.map, e, ((tx - e.x) * 1.5 + e.kbx) * dt, ((ty - e.y) * 1.5 + e.kby) * dt, true);
    if (e.phase === 1 && e.hp < e.maxHp * 0.5) { // вторая фаза: зовёт заводных стражей, стрелки быстрее
      e.phase = 2; FX.screenFlash(0.4, '#c08cff'); Sfx.play('boss'); FX.addTrauma(0.5); g.toast('Смотритель заводит стражей!', '#ffd84f');
      for (const s of [-1, 1]) { const a = makeEnemy('automaton', e.level, e.home.x + s * 60, e.home.y + 30); a.summoned = true; g.enemies.push(a); }
    }
    // стрелки: сначала тонкий намёк, потом бьют
    for (const b of e.beams) { b.t += dt; b.a += b.sp * dt; if (b.t > b.warn) { const dx = p.x - e.x, dy = p.cy - (e.y - 18), d = Math.hypot(dx, dy), da = Math.atan2(Math.sin(Math.atan2(dy, dx) - b.a), Math.cos(Math.atan2(dy, dx) - b.a)); if (d < b.len && Math.abs(da) * d < 7 && p.dashT <= 0) hurtPlayer(e.atk * 0.9, e.x, e.y); } }
    e.beams = e.beams.filter(b => b.t < b.life);
    if (e.loop) { // петля времени: через миг героя тянет назад, к метке
      e.loop.t -= dt;
      if (e.loop.t <= 0) { const L = e.loop; e.loop = null; FX.burst(p.x, p.y - 8, 12, ['#c08cff', '#fff4b0'], 60, 0.5); p.x = L.x; p.y = L.y; FX.text(p.x, p.y - 28, 'ПЕТЛЯ!', '#c08cff'); Sfx.play('rewind'); g.telegraphs.push({ x: L.x, y: L.y, r: 22, t: 0.6, max: 0.6, atk: e.atk, col: '#c08cff', colors: ['#c08cff', '#fff4b0'] }); }
    }
    e.t -= dt; if (e.t > 0) return;
    const pick_ = e.cycle++ % 3;
    if (pick_ === 0) { // стрелки часов
      const n = e.phase === 2 ? 3 : 2, a0 = Math.random() * 6.28;
      for (let i = 0; i < n; i++) e.beams.push({ a: a0 + i / n * Math.PI * 2, sp: (e.phase === 2 ? 1.5 : 1.05) * (i % 2 ? -1 : 1), len: 120, t: 0, warn: 0.9, life: 4 });
      Sfx.play('clockset'); e.t = 4.6;
    } else if (pick_ === 1) { // веер шестерёнок
      const a = Math.atan2(p.cy - (e.y - 18), p.x - e.x), n = e.phase === 2 ? 9 : 7;
      for (let i = 0; i < n; i++) g.projs.push({ x: e.x, y: e.y - 18, vx: Math.cos(a + (i - (n - 1) / 2) * 0.22) * 95, vy: Math.sin(a + (i - (n - 1) / 2) * 0.22) * 95, r: 3, owner: 'enemy', kind: 'gear', atk: e.atk * 0.8, life: 3 });
      Sfx.play('shoot'); e.t = 2.4;
    } else { // петля времени
      e.loop = { x: p.x, y: p.y, t: 1.7 }; Sfx.play('tock'); FX.text(p.x, p.y - 30, 'запомнено...', '#c08cff'); e.t = 2.8;
    }
  },
  draw(ctx, e, camX, camY) {
    const t = Game.time, x = Math.round(e.x - camX), bob = Math.round(Math.sin(t * 2) * 2), y = Math.round(e.y - camY) + bob, white = e.flash > 0;
    for (const b of e.beams) { // стрелки поверх пола
      const warn = b.t < b.warn, x2 = x + Math.cos(b.a) * b.len, y2 = y - 18 + Math.sin(b.a) * b.len;
      if (warn) { ctx.globalAlpha = 0.5 + Math.sin(t * 20) * 0.3; pxLine(ctx, x, y - 18, x2, y2, '#c08cff', 1); ctx.globalAlpha = 1; }
      else { pxLine(ctx, x, y - 18, x2, y2, '#0d0b14', 4); pxLine(ctx, x, y - 18, x2, y2, '#ffd84f', 2); }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x - 12, Math.round(e.y - camY), 24, 3);
    const R = (xx, yy, w, h, c) => { ctx.fillStyle = white ? '#ffffff' : c; ctx.fillRect(x + xx, y + yy, w, h); };
    for (let j = 0; j < 20; j++) { const w = 6 + Math.floor(j * 0.45); R(-w - 1, -20 + j, w * 2 + 2, 1, '#0d0b14'); R(-w, -20 + j, w * 2, 1, j % 6 === 5 ? '#ffd84f' : '#3a1e5a'); } // мантия
    R(-2, -18, 4, 16, '#7a3cc9');
    R(14, -30, 2, 30, '#0d0b14'); R(14, -30, 1, 30, '#c9822a'); // посох-маятник
    const pa = Math.sin(t * 2.4) * 0.5, px2 = x + 15 + Math.sin(pa) * 10, py2 = y - 6 + Math.cos(pa) * 4;
    ctx.fillStyle = '#0d0b14'; pixelCircle(ctx, px2, py2, 3); ctx.fillStyle = white ? '#ffffff' : '#ffd84f'; pixelCircle(ctx, px2, py2, 2);
    if (white) { ctx.fillStyle = '#ffffff'; pixelCircle(ctx, x, y - 30, 9); }
    else drawFace(ctx, x, y - 30, 9, 'ui', t * 0.7 - Math.PI / 2, t * 6 - Math.PI / 2); // голова-циферблат
    if (e.loop) { const lx = Math.round(e.loop.x - camX), ly = Math.round(e.loop.y - camY); ctx.globalAlpha = 0.6; ctx.fillStyle = '#c08cff'; for (let a = 0; a < 6.28; a += 0.3) ctx.fillRect(Math.round(lx + Math.cos(a + t * 3) * 10), Math.round(ly + Math.sin(a + t * 3) * 5), 1, 1); ctx.globalAlpha = 1; }
    if (e.stun > 0) for (let i = 0; i < 4; i++) { const a = t * 5 + i * 1.6; ctx.fillStyle = '#fff4b0'; ctx.fillRect(Math.round(x + Math.cos(a) * 12), Math.round(y - 44 + Math.sin(a) * 2), 1, 1); }
  },
  glow(ctx, e, camX, camY) { ctx.fillStyle = 'rgba(255,216,79,0.25)'; pixelCircle(ctx, Math.round(e.x - camX), Math.round(e.y - camY) - 30, 12); },
  loot(e, x, y) { dropPickup('item', x, y, { item: fixedItem('keeper_hand') }); for (const [k, n] of [['light', 8], ['dark', 4], ['star', 2], ['heart', 1]]) dropPickup('mat', x, y, { mat: k, amount: n }); },
};

// ---------- башня в игре ----------
const ClockTower = {
  hz: null, path: [], pathT: 0, lastTile: -1,
  // тайная дверь — в самом углу мира, куда можно дойти
  site() {
    const m = Game.maps.over; let best = null;
    for (let y = 30; y < m.h - 1; y++) for (let x = 44; x < m.w - 1; x++) { const i = y * m.w + x; if (!m.reach[i] || SOLID.has(m.t[i])) continue; if (!best || x + y > best.x + best.y) best = { x, y }; }
    return best || { x: 60, y: 44 };
  },
  routeOn() { const f = Game.flags.tower; return !!(f && f.route); },
  activateRoute() {
    const g = Game; g.flags.tower = Object.assign({ done: false }, g.flags.tower || {}, { route: true });
    g.flags.tower.site = this.site();
    if (g.quests.q_tower.state === 'locked') g.startQuest('q_tower');
    this.applyOverworld(g.maps.over); this.path = []; this.lastTile = -1;
    g.hintT = 0; g.hint('towerroute', 'Часы указали маршрут: светящаяся тропа по поверхности ведёт к тайной двери на самом краю мира. На карте мира [M] — цель.');
  },
  applyOverworld(m) {
    const f = Game.flags.tower; if (!f || !f.route || !f.site) return;
    const s = f.site, i = s.y * m.w + s.x, was = m.t[i];
    if (was !== T.TW_DOOR) tset(m, s.x, s.y, T.TW_DOOR, OVERLAY.has(was) ? m.b[i] : was);
    if (!m.lights.some(l => l.tower)) m.lights.push({ x: s.x * TILE + 8, y: s.y * TILE + 8, r: 36, warm: true, tower: true });
  },
  // тропа: каждые полсекунды ищем дорогу от героя к двери
  updateRoute(dt) {
    const g = Game, f = g.flags.tower; if (!f || !f.route || f.done || g.map.id !== 'over') { this.path = []; return; }
    const m = g.map, p = g.player, tile = Math.floor(p.y / TILE) * m.w + Math.floor(p.x / TILE);
    this.pathT -= dt; if (tile === this.lastTile && this.pathT > 0) return;
    this.lastTile = tile; this.pathT = 0.5;
    const goal = f.site.y * m.w + f.site.x, prev = new Int32Array(m.w * m.h).fill(-1), q = [tile]; prev[tile] = tile;
    for (let h = 0; h < q.length; h++) {
      const i = q[h]; if (i === goal) break;
      const x = i % m.w, y = (i - x) / m.w;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, j = ny * m.w + nx; if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || prev[j] >= 0) continue; if (SOLID.has(m.t[j]) && j !== goal) continue; prev[j] = i; q.push(j); }
    }
    const path = []; if (prev[goal] >= 0) for (let i = goal; i !== tile; i = prev[i]) { path.push(i); if (path.length > 400) break; }
    this.path = path.reverse();
  },
  enter() {
    const g = Game;
    Sfx.play('clockset'); Sfx.play('door'); FX.screenFlash(0.5, '#ffd84f');
    g.maps.tower = genTower();
    g.enterMap('tower', TW.ARRIVE.x * TILE + 8, TW.ARRIVE.y * TILE + 12); g.state = 'play'; g.fade = 1;
    this.setupHazards(); this.cp = { x: TW.ARRIVE.x, y: TW.ARRIVE.y }; this.cpI = 0;
    for (const [x, y] of [[3, 126], [6, 129], [19, 105], [22, 107]]) { const a = makeEnemy('automaton', Math.max(5, g.player.level), x * TILE + 8, y * TILE + 8); a.pathGuard = true; g.enemies.push(a); } // стражи дороги
    if (!g.flags.tower.done) g.enemies.push(makeEnemy('timekeeper', Math.max(8, g.player.level + 1), TW.TOP.x * TILE + 8, (TW.TOP.y - 1) * TILE + 8));
    else this.openTopRift();
    const h = this.homePos(); // Смотритель в своём зале; если разговор прервался — отмотает время ещё раз и договорит
    this.keeper = g.flags.tower.done ? { x: h.x, y: h.y, fx: h.x, fy: h.y, phase: g.quests.q_tower.state === 'done' ? 'stand' : 'rewind', t: -0.6, motes: [], trail: [] } : null;
    g.toast('Ты вош{ёл|ла} в Часовую башню. Где-то наверху бьётся сердце мира', '#ffd84f');
    g.hint('towerin', 'До башни — Дорога над бездной. Треснувшие плиты осыпаются под ногами: не стой на них, а дыру перескочи рывком [Пробел]. Часовые фонари запоминают, куда вернуть, если сорвёшься. Выход — разлом у двери.');
  },
  leave() {
    const g = Game, s = g.flags.tower.site, q = nearestWalkable(g.maps.over, s.x, s.y + 1);
    Sfx.play('door'); g.enterMap('over', q.x, q.y); g.saveGame();
  },
  setupHazards() {
    const L = Game.player.level, atk = 6 + L * 1.6;
    this.hz = {
      atk, stage4: false, cleared4: false,
      pend: [86, 82, 78].map((y, i) => ({ x0: 13 * TILE + 8, y: y * TILE + 8, amp: 2.6 * TILE, ph: i * 2.1, sp: 1.6 + i * 0.35 })),
      gears: [[66, 52, 1], [63, 72, -1], [60, 92, 1]].map(([y, sp, dir], i) => ({ x: (8 + i * 4) * TILE, y: y * TILE + 8, vx: sp * dir, min: 7 * TILE, max: 20 * TILE, r: 8, a: 0 })),
      hand: { cx: TW.F3.x * TILE + 8, cy: TW.F3.y * TILE + 8, a: 0, sp: 1.1, len: TW.F3.r * TILE },
    };
    const H = this.hz, P = (x, y, ph, sp) => ({ x0: x * TILE, y: y * TILE + 8, amp: 1.35 * TILE, ph, sp });
    // Дорога над бездной
    H.pend.push(P(3, 150, 0, 1.9), P(3, 145, 1.3, 2.2), P(3, 140, 2.6, 1.7), P(23, 118, 0.7, 2.0)); // маятники поперёк узких мостков
    H.gears.push( // пилы ездят по крайним полосам пролёта, посередине бьёт пушка
      { x: 12 * TILE, y: 129 * TILE + 8, vx: 70, min: 9 * TILE + 8, max: 23 * TILE + 8, r: 6, a: 0 },
      { x: 20 * TILE, y: 131 * TILE + 8, vx: -85, min: 9 * TILE + 8, max: 23 * TILE + 8, r: 6, a: 0 },
      { axis: 'y', x: 4 * TILE + 8, y: 101 * TILE, vy: 60, min: 99 * TILE + 8, max: 105 * TILE + 8, r: 6, a: 0 },
      { axis: 'y', x: 6 * TILE + 8, y: 104 * TILE, vy: -75, min: 99 * TILE + 8, max: 105 * TILE + 8, r: 6, a: 0 });
    H.vents = [[3, 125, 0], [6, 128, 1.1], [7, 125, 2.2], [22, 126, 0], [23, 123, 0.55], [22, 120, 1.1], [23, 117, 1.65], [22, 114, 2.2], [23, 112, 2.75]]
      .map(([x, y, ph]) => ({ x: x * TILE + 8, y: y * TILE + 8, ph, per: 3.3, on: false }));
    H.turrets = [ // латунные пушки на краю бездны: метят вдоль мостков, полосы чередуются
      { x: 24 * TILE + 6, lanes: [130], dir: -1, per: 1.5, ph: 0, t: 0, k: 0 },
      { x: 4 * TILE + 10, lanes: [106, 107], dir: 1, per: 1.25, ph: 0.6, t: 0, k: 0 },
    ];
    H.cr = {}; // треснувшие плиты: сколько стоят и когда вернутся
  },
  // Дорога над бездной: треснувшие плиты, паровые клапаны, пушки, часовые фонари
  updatePath(dt) {
    const g = Game, p = g.player, m = g.map, H = this.hz, t = g.time;
    // фонарь: подошёл — он зажигается и запоминает это место
    TW_LANTERNS.forEach((c, i) => {
      if (i > this.cpI && dist(p.x, p.y, c.x * TILE + 8, c.y * TILE + 12) < 30) {
        this.cpI = i; this.cp = { x: c.x - 1, y: c.y + 1 }; Sfx.play('clockset'); FX.burst(c.x * TILE + 8, c.y * TILE - 6, 14, ['#ffd84f', '#fff4b0'], 50, 0.6);
        g.toast(i === TW_LANTERNS.length - 1 ? 'Часовой фонарь у подножия башни зажёгся' : 'Часовой фонарь зажёгся: сорвёшься — вернёшься сюда', '#ffd84f');
      }
    });
    // плиты: наступил — трещат и через миг уходят в бездну; потом встают на место
    const ft = Math.floor((p.y - 2) / TILE) * m.w + Math.floor(p.x / TILE);
    if (m.crumble.has(ft) && m.t[ft] === T.CK_FLOOR && !H.cr[ft]) { H.cr[ft] = { t: 0.6, gone: 0 }; Sfx.play('tick'); }
    for (const k in H.cr) {
      const c = H.cr[k], i = +k;
      if (c.gone > 0) { c.gone -= dt; if (c.gone <= 0) { m.t[i] = T.CK_FLOOR; delete H.cr[k]; FX.burst((i % m.w) * TILE + 8, Math.floor(i / m.w) * TILE + 8, 6, ['#8a7f9a', '#c9c4d6'], 30, 0.4); } continue; }
      c.t -= dt;
      if (c.t <= 0) { m.t[i] = T.TW_HOLE; c.gone = 3.2; Sfx.play('crumble'); FX.burst((i % m.w) * TILE + 8, Math.floor(i / m.w) * TILE + 10, 10, ['#3a3346', '#8a7f9a', '#5a3a22'], 50, 0.6); }
    }
    if (m.t[ft] === T.TW_HOLE && p.dashT <= 0) return this.fallPath(); // рывком дыру можно перескочить
    // паровые клапаны: шипят — и бьют струёй пара
    for (const v of H.vents) {
      const ph = (t + v.ph) % v.per, blast = ph > v.per - 0.8, warn = !blast && ph > v.per - 1.6;
      if (blast && !v.on && dist(v.x, v.y, p.x, p.y) < 160) Sfx.play('dash');
      v.on = blast; v.warn = warn;
      if (blast && dist(v.x, v.y + 2, p.x, p.y - 2) < 11 && p.dashT <= 0) hurtPlayer(H.atk * 0.9, v.x, v.y + 6);
    }
    // пушки: подсвечиваются и стреляют шестернёй вдоль мостков
    for (const tu of H.turrets) {
      tu.t += dt; const ph = (tu.t + tu.ph) % tu.per; tu.warn = ph > tu.per - 0.45;
      if (tu.last !== undefined && ph < tu.last) {
        const lane = tu.lanes[tu.k++ % tu.lanes.length], y = lane * TILE + 4;
        g.projs.push({ x: tu.x + tu.dir * 6, y, vx: tu.dir * 120, vy: 0, r: 3, owner: 'enemy', kind: 'gear', atk: H.atk * 0.85, life: 2.6 });
        if (Math.abs(p.y - y) < 120 && Math.abs(p.x - tu.x) < 320) Sfx.play('shoot');
        tu.kick = 0.15;
      }
      tu.last = ph; if (tu.kick > 0) tu.kick -= dt;
    }
  },
  // сорвался в дыру: урон и обратно к последнему зажжённому фонарю
  fallPath() {
    const g = Game, p = g.player, cp = this.cp || TW.ARRIVE;
    FX.burst(p.x, p.y - 6, 16, ['#3a3346', '#8a7f9a', '#c08cff'], 70, 0.6); Sfx.play('hurt'); Sfx.play('crumble');
    p.hp = Math.max(1, Math.round(p.hp - p.stats.maxHp * 0.15)); p.iframes = 1.2; p.kbx = p.kby = 0; p.dashT = 0;
    p.x = cp.x * TILE + 8; p.y = cp.y * TILE + 12; g.snapCamera(); g.fade = 0.7;
    FX.addTrauma(0.5); FX.screenFlash(0.35, '#c08cff');
    g.toast('Ты сорвал{ся|ась} в бездну... часовой фонарь вернул тебя назад', '#c08cff');
  },
  region(m, tx, ty) {
    const inR = (r) => tx >= r.x0 && tx < r.x1 + 1 && ty >= r.y0 && ty < r.y1 + 1, inC = (c) => Math.hypot(tx - c.x - 0.5, ty - c.y - 0.5) <= c.r + 0.5;
    if (ty >= 95.5) return 'tw_path';
    if (ty >= 89.5) return 'tw_gate';
    if (inR(TW.F1)) return 'tw_f1'; if (inR(TW.F2)) return 'tw_f2'; if (inC(TW.F3)) return 'tw_f3'; if (inR(TW.F4)) return 'tw_f4'; if (inC(TW.TOP)) return 'tw_top';
    return 'tw_bridge';
  },
  openTopRift() { const m = Game.map; if (m && m.id === 'tower') tset(m, TW.TOP.x, TW.TOP.y + 2, T.CK_RIFT); },
  update(dt) {
    const g = Game; if (!g.map) return;
    if (g.map.id === 'over') return this.updateRoute(dt);
    if (g.map.id !== 'tower' || !this.hz || dt <= 0) return;
    this.updateKeeper(dt);
    const p = g.player, H = this.hz, t = g.time, hit = (x, y, r) => { if (dist(x, y, p.x, p.y - 4) < r && p.dashT <= 0) hurtPlayer(H.atk, x, y); };
    for (const pd of H.pend) { const bx = pd.x0 + Math.sin(t * pd.sp + pd.ph) * pd.amp; hit(bx, pd.y, 10); }
    for (const gr of H.gears) {
      if (gr.axis === 'y') { gr.y += gr.vy * dt; gr.a += gr.vy * dt * 0.12; if (gr.y < gr.min || gr.y > gr.max) { gr.vy = -gr.vy; gr.y = clamp(gr.y, gr.min, gr.max); } }
      else { gr.x += gr.vx * dt; gr.a += gr.vx * dt * 0.12; if (gr.x < gr.min || gr.x > gr.max) { gr.vx = -gr.vx; gr.x = clamp(gr.x, gr.min, gr.max); } }
      hit(gr.x, gr.y, gr.r + 4);
    }
    if (g.region === 'tw_path' || g.region === 'tw_gate') { this.updatePath(dt); if (g.state !== 'play') return; }
    const hd = H.hand; hd.a += hd.sp * dt * (1 + 0.4 * Math.sin(t * 0.7));
    if (g.region === 'tw_f3') { const dx = p.x - hd.cx, dy = p.y - 4 - hd.cy, d = Math.hypot(dx, dy), da = Math.atan2(Math.sin(Math.atan2(dy, dx) - hd.a), Math.cos(Math.atan2(dy, dx) - hd.a)); if (d < hd.len && Math.abs(da) * Math.max(d, 8) < 7 && p.dashT <= 0) hurtPlayer(H.atk, hd.cx, hd.cy); }
    if (g.region === 'tw_f4' && !H.stage4) { // стражи просыпаются, решётка закрыта, пока все не повержены
      H.stage4 = true; Sfx.play('slam'); FX.addTrauma(0.3); g.showBanner('Заводные стражи');
      for (const [x, y] of [[9, 26], [17, 26], [8, 31], [18, 31], [13, 24]]) { const a = makeEnemy('automaton', Math.max(5, p.level), x * TILE + 8, y * TILE + 8); a.tower = true; g.enemies.push(a); }
    }
    if (H.stage4 && !H.cleared4 && !g.enemies.some(e => e.tower && !e.dead)) {
      H.cleared4 = true; for (let x = 12; x <= 14; x++) tset(g.map, x, 21, T.CK_FLOOR);
      Sfx.play('door'); Sfx.play('clockset'); g.toast('Решётка поднялась: путь наверх открыт', '#ffd84f');
    }
  },
  // стрелка Зала стрелок — под ногами, остальное — по глубине
  drawFloor(c, camX, camY, t) {
    if (!Game.map || Game.map.id !== 'tower' || !this.hz) return;
    this.drawPathFloor(c, camX, camY, t);
    const hd = this.hz.hand, x = Math.round(hd.cx - camX), y = Math.round(hd.cy - camY);
    if (y < -120 || y > H + 120) return;
    const x2 = x + Math.cos(hd.a) * hd.len, y2 = y + Math.sin(hd.a) * hd.len;
    pxLine(c, x, y, x2, y2, '#0d0b14', 5); pxLine(c, x, y, x2, y2, '#c9822a', 3); pxLine(c, x, y, x2, y2, '#ffd84f', 1);
    c.fillStyle = '#0d0b14'; pixelCircle(c, x, y, 6); c.fillStyle = '#ffd84f'; pixelCircle(c, x, y, 5); c.fillStyle = '#c9822a'; pixelCircle(c, x, y, 2);
  },
  // трещины на плитах, которые осыпаются, и решётки паровых клапанов
  drawPathFloor(c, camX, camY, t) {
    const m = Game.map, HZ = this.hz;
    const x0 = Math.max(0, Math.floor(camX / TILE)), y0 = Math.max(0, Math.floor(camY / TILE)), x1 = Math.min(m.w - 1, Math.floor((camX + W) / TILE)), y1 = Math.min(m.h - 1, Math.floor((camY + H) / TILE));
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const i = ty * m.w + tx; if (!m.crumble.has(i) || m.t[i] !== T.CK_FLOOR) continue;
      const cr = HZ.cr[i], shake = cr ? Math.round(Math.sin(t * 60 + i) * (cr.t < 0.35 ? 1 : 0)) : 0, sx = tx * TILE - camX + shake, sy = ty * TILE - camY;
      c.fillStyle = cr ? '#ff8c5a' : '#1a1426'; // тонкие трещины видны всегда, под ногами — краснеют
      for (const [a, b, w, h] of [[3, 2, 1, 4], [4, 6, 3, 1], [7, 6, 1, 3], [8, 9, 4, 1], [11, 9, 1, 4], [2, 11, 4, 1], [12, 3, 1, 3], [10, 2, 3, 1]]) c.fillRect(Math.round(sx + a), Math.round(sy + b), w, h);
      if (cr) { c.globalAlpha = 0.25 + 0.25 * Math.sin(t * 30); c.fillStyle = '#ff5a5a'; c.fillRect(Math.round(sx), Math.round(sy), 16, 16); c.globalAlpha = 1; }
    }
    for (const v of HZ.vents || []) {
      const X = Math.round(v.x - camX), Y = Math.round(v.y - camY); if (X < -12 || Y < -12 || X > W + 12 || Y > H + 12) continue;
      c.fillStyle = '#0d0b14'; c.fillRect(X - 6, Y - 5, 12, 10); c.fillStyle = v.on ? '#c9c4d6' : v.warn ? '#ff8c5a' : '#5a3a22';
      for (let k = 0; k < 4; k++) c.fillRect(X - 5 + k * 3, Y - 4, 2, 8);
      c.fillStyle = '#c9822a'; c.fillRect(X - 6, Y - 5, 12, 1); c.fillRect(X - 6, Y + 4, 12, 1);
    }
  },
  addToList(list, c, camX, camY, t) {
    if (!Game.map || Game.map.id !== 'tower' || !this.hz) return;
    this.drawKeeper(list, c, camX, camY, t);
    const HZ = this.hz, vis = (x, y, r = 24) => x - camX > -r && x - camX < W + r && y - camY > -r - 60 && y - camY < H + r;
    TW_LANTERNS.forEach((L, i) => { // часовой фонарь: латунный столб, циферблат-лампа
      const lx = L.x * TILE + 8, ly = L.y * TILE + 12; if (!vis(lx, ly)) return;
      const lit = i <= (this.cpI ?? 0);
      list.push({ y: ly, d: () => {
        const X = Math.round(lx - camX), Y = Math.round(ly - camY);
        c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(X - 5, Y - 1, 10, 3);
        c.fillStyle = '#0d0b14'; c.fillRect(X - 2, Y - 22, 4, 22); c.fillStyle = '#c9822a'; c.fillRect(X - 1, Y - 21, 2, 20);
        c.fillStyle = '#0d0b14'; c.fillRect(X - 4, Y - 2, 8, 2);
        c.fillStyle = '#0d0b14'; pixelCircle(c, X, Y - 26, 6); c.fillStyle = lit ? '#ffd84f' : '#3a3346'; pixelCircle(c, X, Y - 26, 5);
        c.fillStyle = lit ? '#fff4b0' : '#5a5a6a'; pixelCircle(c, X, Y - 26, 3);
        const a = t * (lit ? 2 : 0.2); c.fillStyle = '#0d0b14'; c.fillRect(Math.round(X + Math.cos(a) * 2), Math.round(Y - 26 + Math.sin(a) * 2), 1, 1); c.fillRect(X, Y - 26, 1, 1);
      } });
    });
    for (const tu of HZ.turrets || []) { // пушка на краю бездны
      const ty0 = Math.min(...tu.lanes) * TILE, ty1 = (Math.max(...tu.lanes) + 1) * TILE; if (!vis(tu.x, ty1)) continue;
      list.push({ y: ty1 - 2, d: () => {
        const X = Math.round(tu.x - camX), Y0 = Math.round(ty0 - camY), Y1 = Math.round(ty1 - camY), kick = tu.kick > 0 ? -tu.dir * 2 : 0;
        c.fillStyle = '#0d0b14'; c.fillRect(X - 5, Y0 - 2, 10, Y1 - Y0 + 6); c.fillStyle = '#5a3a22'; c.fillRect(X - 4, Y0 - 1, 8, Y1 - Y0 + 4);
        c.fillStyle = '#c9822a'; c.fillRect(X - 4, Y0 - 1, 8, 2);
        for (const ln of tu.lanes) { const ly = Math.round(ln * TILE + 4 - camY); c.fillStyle = '#0d0b14'; c.fillRect(X + kick + (tu.dir > 0 ? 2 : -9), ly - 3, 7, 6); c.fillStyle = '#8a7f9a'; c.fillRect(X + kick + (tu.dir > 0 ? 3 : -8), ly - 2, 5, 4); c.fillStyle = tu.warn ? (Math.sin(t * 40) > 0 ? '#ff5a5a' : '#ffd84f') : '#3a3346'; c.fillRect(X - 1, ly - 1, 2, 2); }
      } });
    }
    for (const v of HZ.vents || []) { // струя пара
      if (!(v.on || v.warn) || !vis(v.x, v.y)) continue;
      list.push({ y: v.y + 3, d: () => {
        const X = Math.round(v.x - camX), Y = Math.round(v.y - camY);
        if (v.warn) { c.globalAlpha = 0.6; c.fillStyle = '#c9c4d6'; for (let k = 0; k < 3; k++) { const q = (t * 3 + k / 3) % 1; c.fillRect(Math.round(X - 3 + k * 3 + Math.sin(t * 9 + k) * 1), Math.round(Y - 2 - q * 8), 1, 1); } c.globalAlpha = 1; return; }
        for (let k = 0; k < 9; k++) { const q = (t * 2.4 + k / 9) % 1, r = 2 + q * 5; c.globalAlpha = 0.75 * (1 - q); c.fillStyle = k % 3 ? '#e8e4f0' : '#ffffff'; pixelCircle(c, Math.round(X + Math.sin(t * 7 + k * 2) * 3 * q), Math.round(Y - 2 - q * 30), Math.round(r)); }
        c.globalAlpha = 1;
      } });
    }
    for (const pd of this.hz.pend) { // маятник: штанга сверху, тяжёлый груз
      const bx = pd.x0 + Math.sin(t * pd.sp + pd.ph) * pd.amp, top = pd.y - 54;
      list.push({ y: pd.y + 2, d: () => { const X = Math.round(bx - camX), Y = Math.round(pd.y - camY); pxLine(c, Math.round(pd.x0 - camX), Math.round(top - camY), X, Y - 6, '#5a3a22', 2); c.fillStyle = '#0d0b14'; pixelCircle(c, X, Y - 4, 8); c.fillStyle = '#c9822a'; pixelCircle(c, X, Y - 4, 7); c.fillStyle = '#ffd84f'; pixelCircle(c, X - 2, Y - 6, 3); } });
    }
    for (const gr of this.hz.gears) { if (!vis(gr.x, gr.y)) continue; list.push({ y: gr.y + 4, d: () => { // зубчатая пила
      const X = Math.round(gr.x - camX), Y = Math.round(gr.y - camY), R = gr.r, n = R > 7 ? 10 : 8;
      for (let k = 0; k < n; k++) { const a = gr.a + k / n * Math.PI * 2; c.fillStyle = '#0d0b14'; c.fillRect(Math.round(X + Math.cos(a) * (R + 2)) - 1, Math.round(Y - 4 + Math.sin(a) * (R + 2)) - 1, 3, 3); c.fillStyle = '#c9c4d6'; c.fillRect(Math.round(X + Math.cos(a) * (R + 2)), Math.round(Y - 4 + Math.sin(a) * (R + 2)), 1, 1); }
      c.fillStyle = '#0d0b14'; pixelCircle(c, X, Y - 4, R); c.fillStyle = '#8a7f9a'; pixelCircle(c, X, Y - 4, R - 1); c.fillStyle = '#c9c4d6'; pixelCircle(c, X, Y - 4, Math.max(2, R - 4)); c.fillStyle = '#0d0b14'; pixelCircle(c, X, Y - 4, 1);
    } }); }
  },
  // тропа к двери светится поверх тьмы
  drawGlow(c, camX, camY, t) {
    const g = Game; if (!g.map || g.map.id !== 'over' || !this.path.length) return;
    const m = g.map;
    const wave = (t * 9) % (this.path.length + 12); // искра бежит по тропе к двери
    this.path.forEach((i, k) => {
      const x = Math.round((i % m.w) * TILE + 8 - camX), y = Math.round(Math.floor(i / m.w) * TILE + 10 - camY);
      if (x < -10 || y < -10 || x > W + 10 || y > H + 10) return;
      const near = Math.max(0, 1 - Math.abs(k - wave) / 3), a = 0.45 + 0.25 * Math.sin(t * 4 - k * 0.5) + near * 0.3;
      c.globalAlpha = 0.16 + near * 0.2; c.fillStyle = '#ffd84f'; pixelCircle(c, x, y, 4 + Math.round(near * 2));
      c.globalAlpha = a; c.fillStyle = '#ffd84f'; c.fillRect(x - 1, y - 1, 3, 3); c.fillStyle = '#fff4b0'; c.fillRect(x, y - 1, 1, 2);
      if (near > 0.6) { c.fillStyle = '#ffffff'; c.fillRect(x, y - 4, 1, 1); }
    });
    c.globalAlpha = 1;
  },
  bossIntro(b) { Game.showBanner('Смотритель Времени'); Game.hint('boss_timekeeper', 'Смотритель вертит стрелки часов, мечет шестерни и запоминает, где ты стоишь, — через миг утянет тебя обратно. Вспышка [L] останавливает его время.'); },
  bossDefeated(e) {
    const g = Game, f = g.flags;
    g.bossActive = false; f.tower.done = true; f.towerDone = true;
    FX.screenFlash(0.7, '#fff4b0'); FX.addTrauma(0.8); FX.stop(0.15); Sfx.play('boss'); Music.duck(-12, 1.5);
    for (let i = 0; i < 4; i++) FX.burst(e.x + rand(-14, 14), e.y - 24 + rand(-10, 10), 26, e.def.colors, 120, 1);
    for (const s of g.enemies) if (s.summoned) s.dead = true;
    g.showBanner('Смотритель Времени остановился');
    this.keeper = { x: e.x, y: e.y, fx: e.x, fy: e.y, phase: 'rewind', t: -0.9, motes: [], trail: [] }; // через миг он отмотает своё время назад
  },
  homePos() { return { x: TW.TOP.x * TILE + 8, y: (TW.TOP.y - 1) * TILE + 8 }; },
  // отмотка: обломки летят обратно, Смотритель скользит назад на своё место и снова стоит
  updateKeeper(dt) {
    const k = this.keeper; if (!k) return;
    k.t += dt;
    if (k.phase === 'stand') { k.trail = []; return; }
    if (k.t < 0) return;
    if (!k.started) { k.started = true; Sfx.play('rewind'); FX.text(k.fx, k.fy - 46, 'ВРЕМЯ ВСПЯТЬ', '#c08cff'); FX.addTrauma(0.3); }
    const h = this.homePos(), q = clamp(k.t / 1.9, 0, 1), e = q * q * (3 - 2 * q);
    k.x = lerp(k.fx, h.x, e); k.y = lerp(k.fy, h.y, e);
    if (Math.random() < 0.45) k.trail.push({ x: k.x, y: k.y, a: 0.5 }); for (const tr of k.trail) tr.a -= dt * 0.9; k.trail = k.trail.filter(tr => tr.a > 0);
    for (let i = 0; i < 3 && k.t < 1.6; i++) { const a = Math.random() * Math.PI * 2, r = rand(40, 90); k.motes.push({ x: k.x + Math.cos(a) * r, y: k.y - 26 + Math.sin(a) * r * 0.7, c: pick(['#ffd84f', '#c08cff', '#fff4b0', '#ffffff']) }); }
    for (const m of k.motes) { m.x = lerp(m.x, k.x, 1 - Math.exp(-6 * dt)); m.y = lerp(m.y, k.y - 26, 1 - Math.exp(-6 * dt)); }
    k.motes = k.motes.filter(m => dist(m.x, m.y, k.x, k.y - 26) > 3);
    if (Math.random() < dt * 8) Sfx.play('tock');
    if (k.t >= 1.9) {
      k.phase = 'stand'; k.motes = []; Sfx.play('clockset'); FX.screenFlash(0.5, '#fff4b0'); FX.burst(k.x, k.y - 26, 18, ['#ffd84f', '#fff4b0', '#c08cff'], 60, 0.6);
      if (Game.quests.q_tower.state !== 'done') this.keeperTalk();
    }
  },
  keeperTalk() {
    if (!SPR.timekeeper) buildKeeperPortrait();
    const G = Game; if (G.state !== 'play' || !G.map || G.map.id !== 'tower') return;
    G.say('tw_keeper', [
      'Хватит, хватит... Ты подня{лся|лась} на самую вершину времени. Сто лет никто не заводил эту башню.',
      'Я Смотритель. Я завожу мир, чтобы время шло вперёд. Твои Часы — моя старая работа: я узнал их по ходу.',
      'Возьми мою Стрелку. А Часы я заведу заново — все твои возвраты снова при тебе.',
      'Выход — в сердце механизма. Иди, и пусть время будет к тебе добрым.',
    ], () => {
      const H = Game; H.flags.rewindsUsed = 0; H.flags.rewindsLocked = false;
      if (H.quests.q_tower.state !== 'done') H.completeQuest('q_tower');
      H.toast('Смотритель завёл твои Часы: возвраты снова полные', '#c08cff');
      this.openTopRift(); Sfx.play('clockset'); H.saveGame();
    });
  },
  // после победы Смотритель стоит в своём зале: с ним можно поговорить ещё
  consider(consider) {
    const k = this.keeper; if (!k || k.phase !== 'stand' || !Game.map || Game.map.id !== 'tower') return;
    consider({ kind: 'twkeeper', x: k.x, y: k.y + 2 }, 'Говорить');
  },
  keeperChat() {
    if (!SPR.timekeeper) buildKeeperPortrait();
    Game.say('tw_keeper', [pick([
      'Слышишь? Тик... так... Время снова идёт вперёд. Это хорошо.',
      'Береги возвраты. Часы помнят каждый, даже когда ты забыл{|а}.',
      'Сто лет я заводил этот механизм один. Спасибо, что поднял{ся|ась}.',
    ]), 'Выход — в сердце механизма, за моей спиной.']);
  },
  drawKeeper(list, c, camX, camY, t) {
    const k = this.keeper; if (!k || k.t < 0 && k.phase === 'rewind') return;
    const fake = { x: k.x, y: k.y, beams: [], loop: null, stun: 0, flash: 0 }, rw = k.phase === 'rewind';
    list.push({ y: k.y, d: () => {
      for (const tr of k.trail) { c.globalAlpha = tr.a * 0.5; BOSS_IMPL.timekeeper.draw(c, { ...fake, x: tr.x, y: tr.y }, camX, camY); } // призраки — время идёт назад
      c.globalAlpha = rw ? 0.55 + 0.45 * clamp(k.t / 1.9, 0, 1) : 1;
      BOSS_IMPL.timekeeper.draw(c, fake, camX, camY); c.globalAlpha = 1;
      if (rw) { // кольцо делений крутится против часовой стрелки
        const X = Math.round(k.x - camX), Y = Math.round(k.y - 26 - camY), R = 22 - 8 * clamp(k.t / 1.9, 0, 1);
        for (let i = 0; i < 12; i++) { const a = -t * 9 + i / 12 * Math.PI * 2; c.fillStyle = i % 3 ? '#c08cff' : '#fff4b0'; c.fillRect(Math.round(X + Math.cos(a) * R), Math.round(Y + Math.sin(a) * R * 0.8), i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
        for (const m of k.motes) { c.fillStyle = m.c; c.fillRect(Math.round(m.x - camX), Math.round(m.y - camY), 1, 1); }
      }
    } });
  },
};
