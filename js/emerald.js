'use strict';
// ============================================================
// Изумрудная Капля — ключ к Миру Слизней (js/slimeworld.js).
// Капля разбита на 6 осколков. Они лежат в шести местах: на поверхности, в пещере, в Шпиле Затмения,
// на кладбище, в Сердце Часов и в Вечной Зиме. Клетки случайные, свои в каждой игре (flags.emerald.spots).
// Могильщик Ефим на кладбище сплавляет осколки в Каплю, а Капля, вставленная в Часы Безвременья,
// открывает зелёный разлом в Шепчущем лесу.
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
Object.assign(ITEM_DESC, { emerald_drop: 'Шесть осколков, сплавленных в огне ритуальных свечей. Вставь Каплю в Часы Безвременья, и откроется путь к слизням.' });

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
    if (n === EMERALD_TOTAL) {
      g.showBanner('Все осколки Капли');
      g.toast('Отнеси осколки могильщику Ефиму на кладбище', '#fff4b0');
      g.hint('emerald6', 'Все шесть осколков! Могильщик Ефим на кладбище умеет сплавлять такие вещи в огне ритуальных свечей.', () => true);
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
    if (e.crafted) return g.player.inventory.some(i => i.relic === 'clock') ? 'Вставь Каплю в Часы [I]' : 'Капле нужны Часы Безвременья';
    if (n >= EMERALD_TOTAL) return 'Отнеси осколки Ефиму на кладбище';
    return `Найди осколки Капли ${n}/${EMERALD_TOTAL}`;
  },
  // могильщик Ефим сплавляет осколки (js/game.js, разговор с digger); true — разговор взят на себя
  digger(g) {
    const e = g.flags.emerald; if (!e || e.crafted) return false;
    const n = this.count();
    if (n >= EMERALD_TOTAL) {
      g.say('digger', [
        'Постой-ка... Что это у тебя так светится? Осколки Изумрудной Капли! Все шесть.',
        'Дед рассказывал: Каплю разбили, чтобы запереть разлом слизней. Сплавить её можно только в огне ритуальных свечей.',
        'Давай сюда. Подержу над свечой... Тише, тише, сейчас схватится.',
        'Готово. Тёплая, как живая. Говорят, её вставляли в часы, что тикают вне времени.',
      ], () => this.craft());
      return true;
    }
    if (n > 0 && g.quests.q_grave.state === 'done') {
      g.say('digger', [`Осколки Изумрудной Капли? У тебя ${n} из ${EMERALD_TOTAL}.`, 'Принеси все шесть, и я сплавлю их в огне свечей.']);
      return true;
    }
    return false;
  },
  craft() {
    const g = Game, p = g.player, e = g.flags.emerald, n = g.npcs.find(x => x.id === 'digger') || p;
    e.crafted = true;
    const it = fixedItem('emerald_drop');
    if (p.inventory.length < BAG_SIZE) p.inventory.push(it); else dropPickup('item', p.x, p.y, { item: it });
    Sfx.play('anvil'); Sfx.play('level'); Music.duck(-8, 0.8); FX.addTrauma(0.3); FX.screenFlash(0.35, '#8fd14f');
    FX.burst(n.x, n.y - 14, 34, EMERALD_COLORS, 90, 1, -24); Effects.rays(p.x, p.y);
    g.toast('Получено: Изумрудная Капля', RAR.legendary.color);
    g.hintT = 0; g.hint('emeralddrop', 'Изумрудная Капля в сумке. Открой сумку [I], выбери Каплю и вставь её в Часы Безвременья [E].');
    g.saveGame();
  },
  // Капля + Часы Безвременья = разлом в Мир Слизней (кнопка [E] у Капли в сумке)
  combine(item) {
    const g = Game, p = g.player;
    if (!p.inventory.some(i => i.relic === 'clock')) return p.deny('Капле нужны Часы Безвременья из Сердца Часов');
    if (isSecretMap(g.map.id)) return p.deny('Здесь время спит: Часы не отзываются');
    p.inventory = p.inventory.filter(i => i.uid !== item.uid);
    Object.assign(g.flags.emerald, { crafted: true, set: true });
    g.state = 'play';
    Sfx.play('clockset'); Sfx.play('shield'); Music.duck(-10, 1.2); FX.addTrauma(0.4); FX.screenFlash(0.6, '#8fd14f');
    FX.burst(p.x, p.y - 12, 40, EMERALD_COLORS, 100, 1.1, -30); Effects.rays(p.x, p.y);
    g.toast('Капля встала в Часы: стрелки позеленели и пошли назад', '#8fd14f');
    SlimeWorld.unlock();
    g.completeQuest('q_emerald');
    g.saveGame();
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
