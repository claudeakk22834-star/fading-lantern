'use strict';
// ============================================================
// Изумрудная Капля — ключ к Миру Слизней (js/slimeworld.js).
// Капля разбита на 6 осколков. Они лежат в шести местах: на поверхности, в пещере, в Шпиле Затмения,
// на кладбище, в Сердце Часов и в Вечной Зиме. Клетки случайные, свои в каждой игре (flags.emerald.spots).
// Когда собраны все шесть, Хранитель гробниц сам находит героя и сплавляет их в Каплю. Капля, вставленная в
// Часы Безвременья, открывает путь в Мир Слизней (дальше — js/slimestory.js).
// ============================================================
const EMERALD_PARTS = [
  { map: 'over', name: 'на поверхности', from: [16, 26] },
  { map: 'cave', name: 'в пещере', from: [4, 18] },
  { map: 'spire', name: 'в Шпиле Затмения', from: [6, 22] },
  { map: 'grave', name: 'на кладбище', from: [23, 36] },
  { map: 'clock', name: 'в Сердце Часов' }, // клетка выбирается при входе: карта часов собирается заново
  { map: 'winter', name: 'в Вечной Зиме', from: 'camp' },
];
const EMERALD_TOTAL = EMERALD_PARTS.length;
const EMERALD_COLORS = ['#8fd14f', '#e8e4f0', '#3c8a3f', '#ffffff'];

Object.assign(QUESTS, { q_emerald: { title: 'Изумрудная Капля', desc: 'Собери осколки Капли', type: 'flag', target: 'emerald', count: 1, xp: 160, gold: 0 } });
Object.assign(FIXED_ITEMS, { emerald_drop: () => ({ slot: 'relic', relic: 'emerald', name: 'Изумрудная Капля', rarity: 'legendary', ilvl: 1, icon: 'em_drop', mods: [], value: 0 }) });
Object.assign(ITEM_DESC, { emerald_drop: 'Шесть осколков, сплавленных Хранителем гробниц. Вставь Каплю в Часы Безвременья (вкладка «Капля»), и откроется путь к слизням.' });

// случайная клетка, куда можно дойти от входа: ворота, печать и склеп когда-нибудь откроются
function emeraldSpot(m, from, avoid) {
  const pass = t => !SOLID.has(t) || t === T.PORTCULLIS || t === T.SEAL || t === T.CRYPTDOOR;
  const reach = new Uint8Array(m.w * m.h), st = [[from[0], from[1]]];
  while (st.length) {
    const [x, y] = st.pop(); if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue;
    const i = y * m.w + x; if (reach[i] || !pass(m.t[i])) continue;
    reach[i] = 1; st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  const exits = new Set(MAP_EXITS()), busy = m.objs.filter(o => o.kind !== 'decor').map(o => [Math.floor(o.x), Math.floor(o.y)]);
  const cand = [];
  for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) {
    const i = y * m.w + x, t = m.t[i];
    if (!reach[i] || SOLID.has(t) || exits.has(t)) continue;
    if (m.id === 'over' && (t === T.WATER || t === T.ICE)) continue; // не на озере: зимой оно замёрзнет, весной растает
    if (Math.hypot(x - from[0], y - from[1]) < 8) continue; // не у самого входа
    if (busy.some(([ox, oy]) => Math.abs(ox - x) < 2 && Math.abs(oy - y) < 2)) continue; // не под жителем, сундуком, костром
    if (avoid && avoid.some(([ax, ay]) => Math.hypot(ax - x, ay - y) < 3)) continue;
    let open = 0; for (const j of [i - 1, i + 1, i - m.w, i + m.w]) if (!SOLID.has(m.t[j])) open++;
    if (open >= 3) cand.push({ x, y }); // не в щели между камнями
  }
  return cand.length ? pick(cand) : { x: from[0], y: from[1] + 2 };
}
function pickEmeraldSpots() {
  const g = Game, spots = {};
  for (const P of EMERALD_PARTS) {
    const m = g.maps[P.map]; if (!m || !P.from) continue;
    const from = P.from === 'camp' ? [WINTER_CAMP.x, WINTER_CAMP.y] : P.from;
    spots[P.map] = emeraldSpot(m, from, P.map === 'over' ? [[44, 22]] : null); // и не там, где откроется разлом
  }
  return { spots, got: {}, crafted: false, set: false };
}

const Emerald = {
  list: [], chimeT: 0,
  count() { const e = Game.flags.emerald; return e ? EMERALD_PARTS.filter(P => e.got[P.map]).length : 0; },
  // осколок этой карты, если он ещё не найден
  addToMap(mapId) {
    this.list = [];
    const g = Game, e = g.flags.emerald;
    if (!e || e.crafted || e.got[mapId] || !EMERALD_PARTS.some(P => P.map === mapId)) return;
    if (g.flags.clockPath && g.flags.clockPath !== 'slime') return; // выбран другой путь — осколки не нужны
    if (mapId === 'clock' && !e.spots.clock) e.spots.clock = this.clockSpot(g.map);
    const s = e.spots[mapId]; if (!s) return;
    this.list.push({ map: mapId, x: s.x * TILE + 8, y: s.y * TILE + 11, t: Math.random() * 6 });
  },
  // в Сердце Часов: на средней линии мостков (она держится до волны обрушения) или в зале с часами
  clockSpot(m) {
    const spine = [...m.spine].filter(i => i % m.w >= 12 && m.t[i] === T.CK_FLOOR), hall = [];
    for (let y = 4; y <= 10; y++) for (let x = 38; x <= 44; x++) { const i = y * m.w + x; if (m.t[i] === T.CK_FLOOR && (Math.abs(x - 42) > 1 || Math.abs(y - 7) > 1)) hall.push(i); }
    const i = Math.random() < 0.4 && hall.length ? pick(hall) : pick(spine);
    return { x: i % m.w, y: Math.floor(i / m.w) };
  },
  update(dt) {
    const g = Game, p = g.player; if (!this.list.length || !g.map || !p) return;
    for (const s of this.list) {
      s.t += dt;
      if (g.map.id === 'clock' && Clockwork.coll) s.magnet = true; // механизм рушится: осколок сам летит к герою, его не потерять
      if (s.magnet) { const k = 1 - Math.exp(-8 * dt); s.x = lerp(s.x, p.x, k); s.y = lerp(s.y, p.y, k); }
      const d = dist(s.x, s.y, p.x, p.y);
      if (d < 12) { this.take(s); continue; }
      if (d < 110) { // рядом осколок тихо звенит и сыплет искрами
        this.chimeT -= dt;
        if (this.chimeT <= 0) { this.chimeT = 2.6; Sfx.play('ember'); FX.burst(s.x, s.y - 10, 5, EMERALD_COLORS, 24, 0.6, -24); }
      }
    }
    this.list = this.list.filter(s => !s.taken);
  },
  take(s) {
    const g = Game, p = g.player, e = g.flags.emerald;
    s.taken = true; e.got[s.map] = true;
    const n = this.count();
    Sfx.play('chest'); Sfx.play('level'); Music.duck(-7, 0.7); FX.screenFlash(0.18, '#8fd14f');
    FX.burst(s.x, s.y - 8, 26, EMERALD_COLORS, 80, 0.8, -30);
    FX.text(p.x, p.y - 30, n + '/' + EMERALD_TOTAL, '#8fd14f', true);
    g.toast(`Осколок Изумрудной Капли ${n}/${EMERALD_TOTAL}`, '#8fd14f');
    this.start();
    if (n === EMERALD_TOTAL) { // теперь Хранитель гробниц сам найдёт героя (js/slimestory.js)
      e.keeper = 'waiting'; e.wait = 4;
      g.showBanner('Все осколки Капли');
      g.toast('Осколки звенят всё громче... Кто-то идёт на их звон', '#fff4b0');
    }
    g.saveGame();
  },
  // задание: Архимаг рассказывает о Капле после «Слизи у порога», или герой сам находит первый осколок
  start() {
    const g = Game; if (!g.quests.q_emerald || g.quests.q_emerald.state !== 'locked') return;
    g.startQuest('q_emerald');
    g.hint('emeraldq', 'Ключ к разлому слизней — Изумрудная Капля. Её разбили на 6 осколков и разбросали по миру.', () => true);
    g.hint('emeraldq2', 'Осколки: на поверхности, в пещере, в Шпиле Затмения, на кладбище, в Сердце Часов и в Вечной Зиме.', () => true);
    g.hint('emeraldq3', 'Осколок мерцает зелёным и звенит, когда ты рядом. Если ты прош{ёл|ла} мимо, он виден на карте мира [M].', () => true);
  },
  questText() {
    const g = Game, e = g.flags.emerald || {}, n = this.count();
    if (g.flags.clockPath && g.flags.clockPath !== 'slime') return 'Путь к слизням закрыт';
    if (e.crafted) return g.player.inventory.some(i => i.relic === 'clock') ? 'Часы [I] → вкладка «Капля»' : 'Капле нужны Часы Безвременья';
    if (n >= EMERALD_TOTAL) return 'Хранитель гробниц ищет тебя';
    return `Найди осколки Капли ${n}/${EMERALD_TOTAL}`;
  },
  // могильщик Ефим: сам осколки не сплавляет, но подсказывает про Хранителя гробниц (js/game.js, разговор с digger)
  digger(g) {
    const e = g.flags.emerald; if (!e || e.crafted) return false;
    const n = this.count();
    if (n >= EMERALD_TOTAL) { g.say('digger', ['Слышишь, как звенят твои осколки? В склепе проснулся Хранитель гробниц.', 'Не ищи его — он сам тебя найдёт. Он всегда находит тех, кто собрал все шесть.']); return true; }
    if (n > 0 && g.quests.q_grave.state === 'done') { g.say('digger', [`Осколки Изумрудной Капли? У тебя ${n} из ${EMERALD_TOTAL}.`, 'Не моё это ремесло. Говорят, их чует Хранитель гробниц — он придёт, когда соберёшь все шесть.']); return true; }
    return false;
  },
  // кнопка [E] у Капли в сумке: открыть Часы на вкладке «Капля» (там мини-игра, js/slimestory.js)
  combine(item) {
    const g = Game, p = g.player;
    if (!p.inventory.some(i => i.relic === 'clock')) return p.deny('Капле нужны Часы Безвременья из Сердца Часов');
    if (g.flags.clockBroken) return p.deny('Часы сломаны');
    if (isSecretMap(g.map.id)) return p.deny('Здесь время спит: Часы не отзываются');
    const path = g.flags.clockPath;
    if (path && path !== 'slime') return p.deny('Путь к слизням закрыт: ты выбрал другой путь');
    ClockUI.open('inventory');
    if (!path) { ClockUI.tab = 0; ClockUI.pathSel = 1; } else ClockUI.tab = ClockUI.tabIndex('КАПЛЯ'); // сначала выбрать путь «Мир Слизней»
  },
  // ---------- рисование ----------
  lights(L, t) { for (const s of this.list) L.push({ x: s.x, y: s.y - 7, r: 20 + Math.sin(t * 3 + s.t) * 2, tint: 'rgba(143,209,79,0.14)' }); },
  addToList(list, c, camX, camY, t) {
    for (const s of this.list) list.push({ y: s.y, d: () => {
      const bob = Math.round(Math.sin(s.t * 2.2) * 1.5), x = Math.round(s.x - camX), y = Math.round(s.y - camY);
      drawShadow(c, s.x, s.y, camX, camY, 6);
      const ic = HD.i10.em_shard;
      if (ic) c.drawImage(ic.img, x - 5, y - 13 + bob);
      else { c.fillStyle = '#10301a'; c.fillRect(x - 2, y - 11 + bob, 5, 8); c.fillStyle = '#8fd14f'; c.fillRect(x - 1, y - 10 + bob, 3, 6); c.fillStyle = '#e8e4f0'; c.fillRect(x - 1, y - 9 + bob, 1, 2); }
    } });
  },
  // поверх тьмы: тонкий столб света и искры, чтобы осколок было видно издалека и в тёмной пещере
  drawGlow(c, camX, camY, t) {
    for (const s of this.list) {
      const x = Math.round(s.x - camX), y = Math.round(s.y - camY);
      if (x < -20 || y < -40 || x > W + 20 || y > H + 20) continue;
      for (let k = 0; k < 26; k++) { c.globalAlpha = (1 - k / 26) * (0.28 + Math.sin(t * 3 + s.t) * 0.08); c.fillStyle = '#8fd14f'; c.fillRect(x, y - 12 - k, 1, 1); }
      c.globalAlpha = 1;
      for (let k = 0; k < 3; k++) {
        const a = t * 2 + s.t + k * 2.1, sx = x + Math.round(Math.cos(a) * 7), sy = y - 8 + Math.round(Math.sin(a) * 4);
        c.fillStyle = Math.sin(t * 7 + k) > 0 ? '#e8e4f0' : '#8fd14f'; c.fillRect(sx, sy, 1, 1);
      }
    }
  },
  // карта мира: ненайденный осколок там, где герой уже прошёл
  mapMarkers(m, add) {
    const e = Game.flags.emerald; if (!e || e.crafted || e.got[m.id]) return;
    const s = e.spots[m.id]; if (s) add('emerald', s.x, s.y);
  },
};
