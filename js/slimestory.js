'use strict';
// ============================================================
// Путь в Мир Слизней — продолжение js/emerald.js, сам мир в js/slimeworld.js.
// 1) Собраны все 6 осколков — Хранитель гробниц сам находит героя, сплавляет осколки в Изумрудную Каплю и отдаёт её.
// 2) Часы Безвременья, вкладка «Капля»: мини-игра — провести Каплю сквозь три вращающихся кольца (промах — заново).
// 3) Катсцена «Сто лет»: часы вырастают до неба там, где стоит герой, годы летят, стаи слизней строят портал и уходят в него,
//    последний зовёт: «Пошли с нами!»
// 4) Экскурсия по Студенцу с проводником Бульком.
// 5) Домой — только единственным возвратом Часов: время откатывается к мигу до портала, мир слизней закрывается
//    навсегда, а часы трескаются (ни даты, ни возвратов).
// ============================================================
NPCS.tombkeeper = { name: 'Хранитель гробниц', sprite: 'tombkeeper' };
function buildKeeperSprite() { SPR.tombkeeper = buildChar({ '6': '#1a1426', '9': '#2a2238', 'a': '#4a3f5c', '5': '#7a3cc9' }, 'long'); }
Object.assign(QUESTS, { q_tour: { title: 'Экскурсия по Студенцу', desc: 'Иди за проводником Бульком', type: 'flag', target: 'tour', count: 1, xp: 60, gold: 20 } });
const SLIME_QUESTS = ['q_tour', 'q_slimeking']; // после возвращения домой незаконченные задания мира слизней закрываются
const STORY_COLORS = ['#8fd14f', '#e8e4f0', '#3c8a3f', '#ffffff'];

// клетка, где можно стоять: не стена и не вода, не проход в другую локацию, рядом нет сундука, костра или жителя
const STORY_PASSAGES = () => [T.CAVE_IN, T.CAVE_OUT, T.PORTAL, T.GRAVE_GATE, T.GATE_OUT, T.SL_PORTAL, T.TW_DOOR, T.CK_RIFT, T.WPORTAL, T.BR_EXIT];
function storyOpen(m, tx, ty, pad = 0) {
  const bad = STORY_PASSAGES();
  for (let dy = -pad; dy <= pad; dy++) for (let dx = -pad; dx <= pad; dx++) {
    const x = tx + dx, y = ty + dy;
    if (x < 1 || y < 1 || x >= m.w - 1 || y >= m.h - 1) return false;
    const id = tget(m, x, y); if (SOLID.has(id) || bad.includes(id)) return false;
  }
  const near = (ox, oy) => Math.abs(ox - tx) <= pad + 1 && Math.abs(oy - ty) <= pad + 1;
  if ((m.objs || []).some(o => (o.kind === 'chest' || o.kind === 'fire' || o.kind === 'npc') && near(o.x, o.y))) return false;
  if ((m.obstacles || []).some(o => !o.dead && near(Math.floor(o.x / TILE), Math.floor(o.y / TILE)))) return false; // сундуки, костры, жители
  return true;
}
function storyOpenNear(m, tx, ty) { // ближайшая свободная клетка для героя
  for (let r = 0; r < 14; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) === r && storyOpen(m, tx + dx, ty + dy)) return { x: tx + dx, y: ty + dy };
  }
  const q = nearestWalkable(m, tx, ty); return { x: Math.floor(q.x / TILE), y: Math.floor((q.y - 12) / TILE) };
}
// портал слизней строится там, где стоит герой, когда вставил Каплю: справа сверху — портал, слева — часы
function pickSlimeSite() {
  const g = Game, m = g.map, p = g.player, px = Math.floor(p.x / TILE), py = Math.floor(p.y / TILE);
  const fits = (hx, hy, strict) => storyOpen(m, hx, hy) && storyOpen(m, hx + 2, hy - 3, strict ? 1 : 0) && (!strict || (storyOpen(m, hx - 4, hy - 4) && storyOpen(m, hx + 1, hy - 1)));
  for (const strict of [true, false]) for (let r = 0; r < 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) === r && fits(px + dx, py + dy, strict)) return { map: m.id, x: px + dx, y: py + dy };
  }
  const h = storyOpenNear(m, px, py); return { map: m.id, x: h.x, y: h.y };
}
// где встают часы и портал: запомненное место (старые сохранения — Шепчущий лес); герой — на свободной клетке, не в сундуке
function storySite() {
  const g = Game, f = g.flags;
  let s = f.slimeSite; if (!s || !g.maps[s.map]) { const m0 = g.maps.over, h0 = storyOpenNear(m0, 44, 25); s = { map: 'over', x: h0.x, y: h0.y }; }
  const m = g.maps[s.map], h = storyOpen(m, s.x, s.y) ? { x: s.x, y: s.y } : storyOpenNear(m, s.x, s.y), tx = s.x, ty = s.y - 3;
  return { map: s.map, tx, ty, clock: { x: (tx - 4) * TILE + 8, y: (ty - 1) * TILE + 4 }, portal: { x: (tx + 2) * TILE + 8, y: ty * TILE + 10 }, hero: { x: h.x * TILE + 8, y: h.y * TILE + 12 } };
}

// чёрные рамки кадра и подпись — общие для катсцен
function storyBars(u, k, caption, skip) {
  const h = Math.round(16 * k);
  u.fillStyle = '#000'; u.fillRect(0, 0, W, h); u.fillRect(0, H - h, W, h);
  if (caption) { u.globalAlpha = clamp(k, 0, 1); drawText(u, caption, W / 2, H - h + 5, 5, '#fff4b0', 'center'); u.globalAlpha = 1; }
  if (skip && k >= 1 && Math.sin(Game.time * 4) > -0.3) drawText(u, '[E] пропустить', W - 6, 4, 4, '#8a7f9a', 'right');
}

// ---------- 1. Хранитель гробниц ----------
const TombKeeper = {
  npc: null, phase: null, t: 0, bars: 0, motes: [], orb: null,
  // в игре: ждёт подходящий миг — без боя, без босса, не в тайных местах и не у слизней
  update(dt) {
    const g = Game, e = g.flags.emerald;
    if (!e || e.keeper !== 'waiting' || g.state !== 'play' || !g.map || isSecretMap(g.map.id) || g.map.id === 'slime') return;
    if (g.flags.clockPath && g.flags.clockPath !== 'slime') return; // выбран другой путь часов
    if (g.bossActive || g.arrivalT > 0 || g.enemies.some(en => !en.dead && en.aggro && dist(en.x, en.y, g.player.x, g.player.y) < 170)) return;
    e.wait = (e.wait == null ? 3 : e.wait) - dt;
    if (e.wait <= 0) this.start();
  },
  start() {
    if (!SPR.tombkeeper) buildKeeperSprite();
    const g = Game, p = g.player, pos = Mentor.spawnPoint();
    this.npc = { kind: 'npc', id: 'tombkeeper', x: pos.x, y: pos.y, hw: 7, hh: 4, dir: 'down', anim: 0, walk: true };
    g.npcs.push(this.npc);
    Object.assign(this, { t: 0, phase: 'walk', bars: 0, motes: [], orb: null });
    g.state = 'keeper'; g.prompt = null; g.hintT = 0; p.moving = false; p.anim = 0;
    Music.duck(-10, 1.5); Sfx.play('immune');
  },
  updateScene(dt) {
    const g = Game, p = g.player, n = this.npc;
    this.t += dt; n.anim += dt; this.bars = Math.min(1, this.bars + dt * 2.5);
    FX.update(dt, dt);
    if (this.phase === 'walk') {
      if (tap('use') || tap('pause') || tap('back')) return this.talk(); // пропустить подход
      const dx = p.x - n.x, dy = p.y - n.y, d = Math.hypot(dx, dy);
      n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      if (d > 23 && this.t < 9) { const s = Math.min(40 * dt, d - 21.5); n.x += dx / d * s; n.y += dy / d * s; }
      else { this.phase = 'notice'; this.t = 0; n.walk = false; p.dir = { left: 'right', right: 'left', up: 'down', down: 'up' }[n.dir]; FX.text(p.x, p.y - 30, '!', '#8fd14f', true); Sfx.play('select'); }
    } else if (this.phase === 'notice' && this.t > 0.8) return this.talk();
    else if (this.phase === 'forge') { // осколки летят из сумки к Хранителю и сливаются в Каплю
      for (const m of this.motes) { m.k = clamp((this.t - m.delay) / 0.9, 0, 1); }
      if (this.t > 1.9 && !this.orb) { this.orb = { k: 0 }; Sfx.play('anvil'); Sfx.play('level'); FX.screenFlash(0.45, '#8fd14f'); FX.burst(n.x, n.y - 22, 30, STORY_COLORS, 80, 0.9, -20); }
      if (this.orb && this.t > 2.7) { this.phase = 'give'; this.t = 0; }
    } else if (this.phase === 'give') { // Капля плывёт к герою
      this.orb.k = clamp(this.t / 0.8, 0, 1);
      if (this.t > 1) { this.phase = 'talk2'; this.giveDrop(); this.say2(); return; }
    } else if (this.phase === 'leave') { // растворяется в зелёном дыму
      if (this.t > 0.9) return this.finish();
    }
    const k = 1 - Math.exp(-3 * dt), mx = (p.x + n.x) / 2, my = (p.y + n.y) / 2; // камера смотрит на обоих
    g.cam.x = clamp(lerp(g.cam.x, mx - W / 2, k), 0, g.map.w * TILE - W);
    g.cam.y = clamp(lerp(g.cam.y, my - 8 - H / 2, k), 0, g.map.h * TILE - H);
  },
  talk() {
    const g = Game, p = g.player, n = this.npc;
    if (dist(n.x, n.y, p.x, p.y) > 26) { const a = Math.atan2(n.y - p.y, n.x - p.x); n.x = p.x + Math.cos(a) * 22; n.y = p.y + Math.sin(a) * 22; }
    const dx = p.x - n.x, dy = p.y - n.y; n.walk = false;
    n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    p.dir = { left: 'right', right: 'left', up: 'down', down: 'up' }[n.dir];
    this.phase = 'talk1';
    g.say('tombkeeper', [
      'Шесть осколков... Я слышал их звон из самой глубины склепа.',
      'Я — Хранитель гробниц. Сто лет я стерегу то, что люди спрятали от слизней. И то, что слизни спрятали от людей.',
      'Изумрудную Каплю когда-то разбили, чтобы запереть дверь между мирами. Дай мне осколки.',
    ], () => { // осколки — в руки Хранителю
      const G = Game; G.state = 'keeper'; this.phase = 'forge'; this.t = 0;
      this.motes = Array.from({ length: EMERALD_TOTAL }, (_, i) => ({ delay: i * 0.13, a: i / EMERALD_TOTAL * Math.PI * 2, k: 0 }));
      Sfx.play('ember'); Music.duck(-12, 2);
    });
  },
  giveDrop() {
    const g = Game, p = g.player, e = g.flags.emerald;
    Object.assign(e, { crafted: true, keeper: 'met' });
    const it = fixedItem('emerald_drop');
    if (p.inventory.length < BAG_SIZE) p.inventory.push(it); else dropPickup('item', p.x, p.y, { item: it });
    Sfx.play('chest'); g.toast('Получено: Изумрудная Капля', RAR.legendary.color);
  },
  say2() {
    Game.say('tombkeeper', [
      'Готово. Капля снова цела.',
      'Вставь её в Часы Безвременья: открой их в сумке [I] и выбери вкладку «Капля». Руку держи твёрдо — Капля капризна.',
      'И запомни: часы проведут тебя туда, но вернуть домой смогут лишь однажды.',
    ], () => { const G = Game; G.state = 'keeper'; this.phase = 'leave'; this.t = 0; FX.burst(this.npc.x, this.npc.y - 12, 26, ['#3c8a3f', '#8fd14f', '#4a3f5c'], 50, 1.1, -30); Sfx.play('immune'); });
  },
  finish() {
    const g = Game;
    g.npcs = g.npcs.filter(x => x !== this.npc); this.npc = null; this.phase = null;
    g.state = 'play'; g.saveGame();
    g.hintT = 0; g.hint('dropclock', 'Открой сумку [I], выбери Часы Безвременья [E] и вкладку «Капля».');
  },
  // поверх тьмы: летящие осколки, Капля, дым при уходе
  drawWorld(c, camX, camY, t) {
    const g = Game, n = this.npc; if (!n || g.state !== 'keeper' && g.state !== 'dialog') return;
    const p = g.player;
    if (this.phase === 'forge') for (const m of this.motes) {
      if (m.k >= 1) continue;
      const sx = p.x + Math.cos(m.a + t * 3) * 10, sy = p.y - 12 + Math.sin(m.a + t * 3) * 6, k = m.k * m.k;
      const x = Math.round(lerp(sx, n.x, k) - camX), y = Math.round(lerp(sy, n.y - 22, k) - camY - Math.sin(m.k * Math.PI) * 14);
      const ic = HD.i10.em_shard; if (ic) c.drawImage(ic.img, x - 5, y - 5); else { c.fillStyle = '#8fd14f'; c.fillRect(x - 1, y - 2, 3, 4); }
    }
    if (this.orb && (this.phase === 'forge' || this.phase === 'give')) {
      const k = this.phase === 'give' ? this.orb.k : 0, x = Math.round(lerp(n.x, p.x, k) - camX), y = Math.round(lerp(n.y - 22, p.y - 18, k) - camY - Math.sin(k * Math.PI) * 10);
      c.fillStyle = 'rgba(143,209,79,0.25)'; pixelCircle(c, x, y, 9 + Math.round(Math.sin(t * 8)));
      const ic = HD.i16.em_drop; if (ic) c.drawImage(ic.img, x - 8, y - 8);
    }
    if (this.phase === 'leave') { c.globalAlpha = clamp(1 - this.t / 0.9, 0, 1); c.fillStyle = 'rgba(60,138,63,0.35)'; pixelCircle(c, Math.round(n.x - camX), Math.round(n.y - 10 - camY), 12 + Math.round(this.t * 10)); c.globalAlpha = 1; }
  },
};

// ---------- 2. мини-игра: Капля в Часы ----------
const DROP_TOP = -Math.PI / 2; // прорезь для Капли — на «двенадцати»
const DropGame = {
  rings: null, stage: 0, t: 0, fails: 0, popT: 0, doneT: 0,
  open() { this.fails = 0; this.reset(); Game.state = 'dropgame'; Sfx.play('tock'); Music.duck(-6, 1); },
  reset() {
    const r0 = () => DROP_TOP + 1.2 + Math.random() * 3.5; // вырез стартует подальше от прорези
    this.rings = [{ R: 50, a: r0(), sp: 1.45, gap: 0.62, lock: false }, { R: 38, a: r0(), sp: -2.05, gap: 0.52, lock: false }, { R: 26, a: r0(), sp: 2.75, gap: 0.44, lock: false }];
    this.stage = 0; this.doneT = 0;
  },
  aligned(r) { const d = Math.atan2(Math.sin(r.a - DROP_TOP), Math.cos(r.a - DROP_TOP)); return Math.abs(d) < r.gap / 2; },
  update(dt) {
    this.t += dt; this.popT = Math.max(0, this.popT - dt);
    if (this.doneT) { this.doneT += dt; if (this.doneT > 1.4) SlimeStory.dropSet(); return; }
    for (const r of this.rings) if (!r.lock) r.a += r.sp * dt;
    const z = clickedZone();
    if (tap('back') || z === 'dgclose') { ClockUI.open(ClockUI.ret); ClockUI.tab = ClockUI.tabIndex('КАПЛЯ'); return; }
    if (this.popT > 0.45) return;
    if (!(Input.hit(['KeyE', 'Enter', 'Space']) || z === 'dgtap')) return;
    const r = this.rings[this.stage];
    if (this.aligned(r)) {
      r.lock = true; r.a = DROP_TOP; this.stage++;
      Sfx.play('clockset'); FX.addTrauma(0.12);
      if (this.stage >= this.rings.length) { this.doneT = 0.001; Sfx.play('level'); FX.screenFlash(0.5, '#8fd14f'); Music.duck(-10, 1.5); }
    } else { // промах: Капля выскакивает, всё сначала
      this.fails++; this.reset(); this.popT = 0.9;
      Sfx.play('deny'); FX.addTrauma(0.35); Game.toast('Капля выскочила! Попробуй ещё раз', '#ff8c5a');
    }
  },
  draw(u) {
    const t = Game.time, T_ = TouchUI.enabled, cx = Math.round(W / 2), cy = 96;
    u.fillStyle = 'rgba(7,5,12,0.86)'; u.fillRect(0, 0, W, H);
    zone('dgtap', 0, 18, W, H - 36);
    drawText(u, 'КАПЛЯ В ЧАСЫ', cx, 8, 8, '#8fd14f', 'center');
    drawText(u, this.doneT ? 'Капля встала на место!' : `Кольцо ${Math.min(this.stage + 1, 3)} из 3`, cx, 20, 5, this.doneT ? '#fff4b0' : '#c9c4d6', 'center');
    u.fillStyle = '#0d0b14'; pixelCircle(u, cx, cy, 60); u.fillStyle = '#2a2238'; pixelCircle(u, cx, cy, 58); u.fillStyle = '#16101f'; pixelCircle(u, cx, cy, 56);
    for (let h = 0; h < 12; h++) { const a = h / 12 * Math.PI * 2; u.fillStyle = h % 3 ? '#4a3f5c' : '#c9824a'; u.fillRect(Math.round(cx + Math.cos(a) * 57), Math.round(cy + Math.sin(a) * 57), 1, 1); }
    this.rings.forEach((r, i) => { // кольца: золотые — на месте, активное — светлое, вырез — тёмный с зелёными краями
      const act = i === this.stage && !this.doneT, base = r.lock ? '#ffd84f' : act ? '#8a7f9a' : '#3a3050', hi = r.lock ? '#fff4b0' : act ? '#c9c4d6' : '#4a3f5c';
      const steps = Math.ceil(r.R * 11);
      for (let s = 0; s < steps; s++) {
        const a = s / steps * Math.PI * 2, d = Math.atan2(Math.sin(a - r.a), Math.cos(a - r.a));
        if (!r.lock && Math.abs(d) < r.gap / 2) { if (Math.abs(Math.abs(d) - r.gap / 2) < 0.05) { u.fillStyle = act ? '#8fd14f' : '#3c8a3f'; for (let w = 0; w < 6; w++) u.fillRect(Math.round(cx + Math.cos(a) * (r.R - w)), Math.round(cy + Math.sin(a) * (r.R - w)), 1, 1); } continue; }
        for (let w = 0; w < 6; w++) { u.fillStyle = w === 0 ? hi : w === 5 ? '#0d0b14' : base; u.fillRect(Math.round(cx + Math.cos(a) * (r.R - w)), Math.round(cy + Math.sin(a) * (r.R - w)), 1, 1); }
      }
    });
    u.fillStyle = this.doneT ? '#8fd14f' : '#3c8a3f'; pixelCircle(u, cx, cy, 12); u.fillStyle = '#0d0b14'; pixelCircle(u, cx, cy, 9);
    if (this.doneT) { u.fillStyle = `rgba(143,209,79,${0.4 + Math.sin(t * 10) * 0.2})`; pixelCircle(u, cx, cy, 20 + Math.round(this.doneT * 30)); }
    // Капля: висит над активным кольцом, промах — подпрыгивает и улетает вверх
    const R = this.doneT ? 0 : this.stage < 3 ? this.rings[this.stage].R + 6 : 0, pop = this.popT > 0 ? Math.sin((0.9 - this.popT) / 0.9 * Math.PI) * 26 : 0;
    const dy = Math.round(cy - R - 4 - pop + Math.sin(t * 4) * (this.popT ? 0 : 1)), ic = HD.i16.em_drop;
    if (ic && !this.doneT) u.drawImage(ic.img, cx - 8, dy - 8);
    if (!this.doneT) { u.fillStyle = Math.sin(t * 6) > 0 ? '#8fd14f' : '#3c8a3f'; for (let q = 0; q < 3; q++) u.fillRect(cx - q, cy - 64 + q, q * 2 + 1, 1); } // стрелка прорези
    const help = this.fails >= 2 ? 'Жми, когда зелёный вырез кольца окажется прямо под Каплей' : 'Проведи Каплю сквозь вырезы трёх колец';
    drawText(u, help, cx, H - 27, 4, this.fails >= 2 ? '#ffd84f' : '#8a7f9a', 'center');
    drawText(u, (T_ ? 'Коснись экрана' : '[E] / [Пробел]') + ' — вставить' + (this.fails ? ` · промахов: ${this.fails}` : ''), cx, H - 19, 4, '#c9c4d6', 'center');
    uiButton(u, 'dgclose', W - 56, H - 14, 50, 10, T_ ? 'Назад' : '[Esc] Назад', '#8a7f9a', true, 4);
  },
};

// ---------- 3. катсцена «Сто лет» ----------
const YearsScene = {
  t: 0, site: null, slimes: [], guide: null, phase: null, fade: 0, said: false,
  T: { grow: 2.2, lapse: 4.2, done: 15.5, shrink: 16, leave: 18, talk: 21.5 },
  start() {
    const g = Game;
    Object.assign(this, { t: 0, phase: 'in', fade: 0, said: false, slimes: [], guide: null });
    if (g.map && g.map.id !== 'slime' && !isSecretMap(g.map.id)) g.flags.slimeSite = pickSlimeSite(); // портал встанет там, где стоит герой
    g.state = 'yearscene'; Music.duck(-14, 2); Sfx.play('clockset');
  },
  // переход в лес: всё за кадром, пока экран залит светом
  place() {
    const g = Game, p = g.player;
    const s = this.site = storySite();
    g.enterMap(s.map, s.hero.x, s.hero.y); g.state = 'yearscene'; g.bannerT = 0; g.toasts = [];
    g.enemies = []; g.projs = []; g.pickups = [];
    p.dir = 'up'; p.moving = false;
    const pal = ['green', 'lime', 'teal', 'blue', 'purple', 'pink', 'yellow', 'orange'];
    for (let i = 0; i < 14; i++) { // стаи слизней сбегаются строить портал
      const side = i % 2 ? 1 : -1, a = rand(-0.6, 0.6);
      this.slimes.push({ x: s.portal.x + side * (150 + i * 9), y: s.portal.y + Math.sin(a) * 60, pal: pal[i % pal.length], r: rand(4.5, 6.5), born: this.T.lapse + 0.4 + i * 0.45, gone: this.T.leave + 0.25 + i * 0.18, wx: s.portal.x + side * rand(14, 34), wy: s.portal.y + rand(-14, 16), ph: Math.random() * 6 });
    }
    g.cam.x = clamp((s.clock.x + s.portal.x) / 2 - W / 2, 0, g.map.w * TILE - W); g.cam.y = clamp(s.clock.y - 16 - H / 2, 0, g.map.h * TILE - H);
  },
  update(dt) {
    const g = Game, T = this.T;
    this.t += dt; FX.update(dt, dt);
    if (this.phase === 'in') { this.fade = Math.min(1, this.t / 0.8); if (this.t >= 0.8) { this.place(); this.phase = 'run'; this.t = 0; } return; }
    if (this.phase === 'go') return this.updateGo(dt);
    this.fade = Math.max(0, 1 - this.t / 0.7);
    if (tap('use') && this.t < T.talk) { this.t = T.talk; Sfx.play('select'); } // пропустить
    if (this.t > T.lapse && this.t < T.done && Math.random() < dt * 6) Sfx.play(Math.random() < 0.5 ? 'tick' : 'tock');
    if (this.t >= T.talk && !this.said) {
      this.said = true; const s = this.site;
      this.guide = { x: s.portal.x - 6, y: s.portal.y + 6 };
      g.say('sl_guide', [
        'Эй! Ты чего застыл{|а}? Мы строили этот портал сто лет — по слизинке, по капельке.',
        'Наши уже ушли домой, а меня оставили встретить тебя. Я Бульк!',
        'Пошли с нами! Покажу тебе наш мир. Там и правда всё из слизи, честное желейное.',
      ], () => { Game.state = 'yearscene'; this.phase = 'go'; this.t = 0; });
    }
  },
  updateGo(dt) { // герой и Бульк уходят в портал
    const g = Game, p = g.player, s = this.site, k = clamp(this.t / 1.4, 0, 1);
    p.moving = true; p.anim += dt; p.dir = s.portal.x > p.x ? 'right' : 'up';
    p.x = lerp(s.hero.x, s.portal.x, k); p.y = lerp(s.hero.y, s.portal.y + 4, k);
    this.guide.x = lerp(s.portal.x - 6, s.portal.x, Math.min(1, k * 2)); this.guide.y = s.portal.y + 2;
    this.fade = clamp((this.t - 0.9) / 0.6, 0, 1);
    if (this.t > 1.6) { p.moving = false; SlimeWorld.arrive(); }
  },
  // мир: огромные часы, портал, слизни, смена дня и ночи
  drawWorld(c, camX, camY, t) {
    if (Game.state !== 'yearscene' && !(Game.state === 'dialog' && this.said && this.phase === 'run')) return;
    const s = this.site; if (!s || this.phase === 'in') return;
    const T = this.T, tt = this.t;
    // день и ночь сменяются всё быстрее: годы летят
    if (tt > T.lapse && tt < T.done) {
      const sp = 1.5 + (tt - T.lapse) * 1.4, day = Math.sin((tt - T.lapse) * sp);
      c.fillStyle = day > 0 ? `rgba(255,214,140,${(day * 0.16).toFixed(3)})` : `rgba(10,8,40,${(-day * 0.45).toFixed(3)})`; c.fillRect(0, 0, W, H);
      const season = Math.floor((tt - T.lapse) * 0.9) % 4; // листопад, снег, весенние искры
      for (let i = 0; i < 26; i++) {
        const x = (i * 53 + tt * (season === 1 ? 14 : 30) * (1 + i % 3)) % W, y = (i * 37 + tt * (season === 1 ? 22 : 40)) % H;
        c.fillStyle = season === 0 ? (i % 2 ? '#ff8c5a' : '#ffd84f') : season === 1 ? '#e8f2fa' : season === 2 ? '#8fd14f' : '#ffd84f';
        c.fillRect(Math.round(x), Math.round(y), season === 1 && i % 4 === 0 ? 2 : 1, 1);
      }
    }
    // портал строится: лужа, столбы, арка, вихрь
    const pk = clamp((tt - T.lapse - 1.5) / (T.done - T.lapse - 2), 0, 1), px_ = Math.round(s.portal.x - camX), py_ = Math.round(s.portal.y - camY);
    if (pk > 0) {
      c.fillStyle = 'rgba(60,138,63,0.6)'; c.fillRect(px_ - Math.round(16 * Math.min(1, pk * 3)), py_ + 2, Math.round(32 * Math.min(1, pk * 3)), 3);
      const ph = Math.round(30 * clamp((pk - 0.2) / 0.4, 0, 1));
      for (const sx of [-14, 11]) { c.fillStyle = '#0d0b14'; c.fillRect(px_ + sx - 1, py_ + 2 - ph, 5, ph); c.fillStyle = '#3c8a3f'; c.fillRect(px_ + sx, py_ + 2 - ph, 3, ph); c.fillStyle = '#8fd14f'; c.fillRect(px_ + sx, py_ + 2 - ph, 1, ph); }
      if (pk > 0.6) { const ak = clamp((pk - 0.6) / 0.25, 0, 1); for (let a = 0; a <= Math.PI * ak; a += 0.06) { const x = Math.round(px_ - 1 - Math.cos(a) * 13), y = Math.round(py_ - 28 - Math.sin(a) * 10); c.fillStyle = '#0d0b14'; c.fillRect(x - 1, y - 1, 4, 4); c.fillStyle = '#8fd14f'; c.fillRect(x, y, 2, 2); } }
      if (pk > 0.85) { const vk = clamp((pk - 0.85) / 0.15, 0, 1); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 6 + t * 3, rr = (1 + i * 0.3) * vk; c.fillStyle = i % 3 ? '#8fd14f' : '#e8ff9a'; c.fillRect(Math.round(px_ - 1 + Math.cos(a) * rr * 0.8), Math.round(py_ - 14 + Math.sin(a) * rr), 1, 1); } c.fillStyle = `rgba(143,209,79,${(0.15 * vk).toFixed(3)})`; pixelCircle(c, px_ - 1, py_ - 14, 20); }
    }
    // огромные часы: вырастают, стрелки несутся, потом сжимаются обратно
    const R = tt < T.grow ? 0 : tt < T.grow + 1.6 ? Math.round(44 * (tt - T.grow) / 1.6) : tt < T.shrink ? 44 : Math.max(0, Math.round(44 * (1 - (tt - T.shrink) / 1.4)));
    if (R > 2) {
      const cx = Math.round(s.clock.x - camX), base = Math.round(s.clock.y - camY + 10), cy = base - R - 14;
      c.fillStyle = '#0d0b14'; c.fillRect(cx - 4, cy + R - 2, 9, base - cy - R + 2); c.fillStyle = '#c9822a'; c.fillRect(cx - 3, cy + R - 2, 7, base - cy - R + 2); c.fillStyle = '#ffd84f'; c.fillRect(cx - 3, cy + R - 2, 2, base - cy - R + 2);
      const sp = tt < T.lapse ? 1 : tt < T.done ? 1 + (tt - T.lapse) * 9 : 2;
      c.fillStyle = 'rgba(255,216,79,0.12)'; pixelCircle(c, cx, cy, R + 8);
      drawFace(c, cx, cy, R, 'ui', tt * sp * 0.08 - Math.PI / 2, tt * sp - Math.PI / 2);
    }
    // слизни: сбегаются, строят (подпрыгивают у портала), потом по одному прыгают в портал
    for (const sl of this.slimes) {
      if (tt < sl.born || tt > sl.gone + 0.4) continue;
      const kin = clamp((tt - sl.born) / 1.6, 0, 1), out = clamp((tt - sl.gone) / 0.4, 0, 1);
      let x = lerp(sl.x, sl.wx, kin), y = lerp(sl.y, sl.wy, kin);
      if (out > 0) { x = lerp(sl.wx, s.portal.x, out); y = lerp(sl.wy, s.portal.y - 8, out); }
      const hop = Math.abs(Math.sin(tt * 7 + sl.ph)) * (kin < 1 ? 5 : 3);
      const spr = slimeCanvas({ pal: sl.pal, r: Math.round(sl.r * 2) / 2, sq: hop > 2 ? -0.12 : 0.08, eyes: 'front', mood: 'happy', top: 3 });
      slDraw(c, spr, x, y - hop, camX, camY, false, 1 - out);
    }
    if (this.guide) { const spr = slimeCanvas({ pal: 'lime', r: 6, sq: Math.sin(t * 6) * 0.04 > 0 ? 0.04 : 0, eyes: 'front', mood: 'happy', acc: ['cap'], core: true, top: 5 }); slDraw(c, spr, this.guide.x, this.guide.y, camX, camY, false, this.phase === 'go' ? 1 - clamp((this.t - 0.6) / 0.5, 0, 1) : 1); }
  },
  caption() {
    const tt = this.t, T = this.T;
    if (tt < T.grow + 0.4) return 'Капля встала на место, и Часы рванулись из рук...';
    if (tt < T.lapse) return 'Часы выросли до самого неба.';
    if (tt < T.lapse + 2.4) return 'Прошёл год...';
    if (tt < T.lapse + 4.8) return 'Десять лет...';
    if (tt < T.lapse + 7.6) return 'Пятьдесят лет...';
    if (tt < T.done) return 'Сто лет...';
    if (tt < T.leave) return 'Портал готов. Часы снова у тебя в руках.';
    if (tt < T.talk) return 'Слизни уходили в портал один за другим...';
    return '';
  },
  drawUI(u) {
    if (this.phase === 'in') { u.fillStyle = `rgba(232,255,220,${this.fade})`; u.fillRect(0, 0, W, H); return; }
    storyBars(u, 1, Game.state === 'yearscene' && this.phase === 'run' ? this.caption() : '', this.phase === 'run' && this.t < this.T.talk);
    if (this.fade > 0) { u.fillStyle = this.phase === 'go' ? `rgba(143,209,79,${this.fade})` : `rgba(232,255,220,${this.fade})`; u.fillRect(0, 0, W, H); }
  },
};

// ---------- 4. экскурсия с Бульком ----------
const Tour = {
  npc: null, waitT: 0, delay: 0,
  stops() {
    const pe = (Game.maps.slime && Game.maps.slime.pierEnd) || { x: 50, y: 31 };
    return [
      { x: SL.PORTAL.x + 3, y: SL.PORTAL.y + 0.4, lines: ['Ну вот, ты в Мире Слизней! Портал за нами погас: он пускает только в одну сторону.', 'Не бойся. Твои Часы помнят дорогу домой — но только один раз. Как вернёшься, наш мир закроется навсегда.', 'Так что не спеши. Пошли, покажу деревню!'] },
      { x: 13, y: 29.4, lines: ['Это Студенец — наша деревня. Купола из застывшей слизи, тёплые и упругие.', 'В каждой хижине горит светляк. Ночью красиво!'] },
      { x: 20.5, y: 32.4, lines: ['Шлёпа варит зелья — пьются прямо из сумки. А Гель куёт мечи из застывшей слизи.', 'Огонь у костра наш, слизневый: можно отдохнуть и сохраниться.'] },
      { x: pe.x - 4, y: 31.4, lines: ['Слизневое море! Тёплое, но купаться не советую — засосёт.', 'Рыбак Буль сидит тут с утра до ночи. Говорит, слизнерыбки клюют на свет.'] },
      { x: 44, y: 27.4, lines: ['Отсюда дороги во все стороны: на север — Студенистый лес и дворец Короля, на юг — Медузья лагуна.', 'А за морем — мосты: на восток, к Ледяному Студню и Пенным холмам, и на юг, к Кисельным топям и Джемовому вулкану.', 'Только с тех пор как Король заболел, везде неспокойно. Монстры, стражи, пузыри...'] },
      { x: 22.5, y: 28.6, lines: ['Вот и всё! А теперь — к старосте Студню, он у костра. У него к тебе дело.', 'Найдёшь меня тут же, если что. Я Бульк, меня все знают!'] },
    ];
  },
  begin() {
    const f = Game.flags; if (f.tour && f.tour.done) return;
    f.tour = { step: 0, done: false }; this.delay = 1.4; // пусть экран сначала проявится
    Game.startQuest('q_tour');
    this.restore();
  },
  // проводник на своей остановке (и после загрузки сохранения)
  restore() {
    const g = Game, f = g.flags; this.npc = null;
    if (!g.map || g.map.id !== 'slime' || !f.slimeArrived || f.slimeHome) return;
    const st = this.stops(), i = f.tour && !f.tour.done ? f.tour.step : st.length - 1, s = st[Math.min(i, st.length - 1)];
    this.npc = { kind: 'npc', id: 'sl_guide', x: s.x * TILE + 8, y: s.y * TILE + 4, hw: 7, hh: 4, dir: 'down', anim: 0 };
    g.npcs.push(this.npc);
  },
  update(dt) {
    const g = Game, f = g.flags, n = this.npc;
    if (!n || g.state !== 'play' || !f.tour || f.tour.done || g.map.id !== 'slime') return;
    if (this.delay > 0) { this.delay -= dt; return; }
    const st = this.stops(), s = st[f.tour.step], tx = s.x * TILE + 8, ty = s.y * TILE + 4, d = dist(n.x, n.y, tx, ty);
    n.anim += dt;
    if (d > 2) { const sp = Math.min(46 * dt, d); n.x += (tx - n.x) / d * sp; n.y += (ty - n.y) / d * sp; n.walk = true; n.dir = Math.abs(tx - n.x) > Math.abs(ty - n.y) ? (tx > n.x ? 'right' : 'left') : (ty > n.y ? 'down' : 'up'); return; }
    n.walk = false; n.dir = 'down';
    const p = g.player;
    if (dist(n.x, n.y, p.x, p.y) > 44) { this.waitT += dt; if (this.waitT > 2.5 && Math.random() < dt) FX.text(n.x, n.y - 22, 'Сюда!', '#e8ff9a'); return; }
    this.waitT = 0;
    const last = f.tour.step >= st.length - 1;
    g.say('sl_guide', s.lines, () => {
      if (last) { f.tour.done = true; Game.completeQuest('q_tour'); Game.hint('tourdone', 'Бульк остаётся в деревне. Домой можно вернуться в любой момент: Часы Безвременья, вкладка «Домой». Но Мир Слизней тогда закроется навсегда.'); }
      else f.tour.step++;
      Game.saveGame();
    });
  },
  // пока идёт экскурсия, монстры Мира Слизней не нападают: бродят у своих мест (если героя не задеть первым)
  calm() { const g = Game, f = g.flags; return !!(g.map && g.map.id === 'slime' && f.tour && !f.tour.done); },
  calmUpdate(e, dt) {
    e.flash -= dt; e.anim = (e.anim || 0) + dt; e.aggro = false;
    if (e.calmHome === undefined) e.calmHome = { x: e.x, y: e.y };
    e.calmT = (e.calmT || 0) - dt;
    if (e.calmT <= 0) {
      e.calmT = rand(1.2, 2.8); const h = e.calmHome, far = dist(e.x, e.y, h.x, h.y) > 30;
      const a = far ? Math.atan2(h.y - e.y, h.x - e.x) : Math.random() * Math.PI * 2, go = far || Math.random() < 0.6;
      e.cvx = go ? Math.cos(a) * 12 : 0; e.cvy = go ? Math.sin(a) * 12 : 0;
    }
    const k = Math.exp(-9 * dt); e.kbx = (e.kbx || 0) * k; e.kby = (e.kby || 0) * k;
    moveBox(Game.map, e, ((e.cvx || 0) + e.kbx) * dt, ((e.cvy || 0) + e.kby) * dt, !!e.def.ghost);
  },
  questText() { const f = Game.flags, n = this.stops().length; return f.tour ? `Иди за Бульком ${Math.min(f.tour.step + 1, n)}/${n}` : 'Иди за Бульком'; },
};

// ---------- 5. домой: единственный возврат, часы ломаются ----------
const SlimeStory = {
  home: null, armT: 0,
  // мини-игра пройдена: Капля в часах, начинается катсцена
  dropSet() {
    const g = Game, p = g.player, e = g.flags.emerald;
    p.inventory = p.inventory.filter(i => i.relic !== 'emerald');
    Object.assign(e, { crafted: true, set: true });
    if (g.quests.q_emerald.state !== 'done') g.completeQuest('q_emerald');
    g.saveGame();
    YearsScene.start();
  },
  canGoHome() { const g = Game; return g.map && g.map.id === 'slime' && !g.flags.clockBroken && g.player.inventory.some(i => i.relic === 'clock'); },
  // кнопка «Вернуться домой» во вкладке «Домой»: первое нажатие спрашивает, второе — возвращает
  askHome() {
    const g = Game;
    if (!this.canGoHome()) return g.player.deny('Часы не отзываются');
    if (this.armT > 0) { this.armT = 0; return this.goHome(); }
    this.armT = 4; Sfx.play('deny'); g.toast('Нажми ещё раз: Мир Слизней закроется навсегда', '#ff8c5a');
  },
  goHome() {
    const g = Game; this.home = { t: 0, done: false };
    g.state = 'homeshift'; Music.duck(-16, 2.5); Sfx.play('rewind');
  },
  updateHome(dt) {
    const g = Game, h = this.home; if (!h) { g.state = 'play'; return; }
    h.t += dt; FX.update(dt, dt);
    if (!h.done && h.t >= 1.1) { // время откатилось к мигу до портала: мира слизней больше нет
      h.done = true;
      const f = g.flags, p = g.player;
      Object.assign(f, { slimeHome: true, clockBroken: true, dateShift: 0 });
      g.timeMark = null; g.timePresent = null;
      for (const id of SLIME_QUESTS) if (g.quests[id] && g.quests[id].state === 'active') g.quests[id].state = 'closed';
      for (const it of p.inventory) if (it.relic === 'clock') it.name = 'Сломанные Часы Безвременья';
      const s = storySite(); g.enterMap(s.map, s.hero.x, s.hero.y); applyWinterOverworld(g.maps.over); // туда, где строили портал, на свободную клетку
      g.state = 'homeshift'; Tour.npc = null;
    }
    if (h.t >= 1.7 && !h.crack) { h.crack = true; Sfx.play('crumble'); Sfx.play('slam'); FX.addTrauma(0.6); }
    if (h.t >= 2.8) {
      this.home = null; g.state = 'play'; g.saveGame();
      g.toast('Ты дома. Портала будто никогда и не было', '#8fd14f');
      g.toast('Часы Безвременья треснули и остановились', '#ff8c5a');
      g.hintT = 0; g.hint('clockbroken', 'Часы Безвременья сломались: дату больше не перевести, время не повернуть. Мир Слизней закрыт навсегда.');
    }
  },
  drawHome(c) {
    const h = this.home; if (!h) return;
    const k = h.t < 1.1 ? h.t / 1.1 : Math.max(0, (2.8 - h.t) / 1.7);
    c.globalCompositeOperation = 'saturation'; c.fillStyle = `rgba(128,128,128,${k})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
    c.fillStyle = `rgba(30,60,30,${(0.35 * k).toFixed(3)})`; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 2 + Math.floor(k * 6); i++) { const v = (h.t * 200 + i * 41) % (H + 20), yy = Math.floor(H - v); c.drawImage(buf, 0, yy, W, 5, Math.round(Math.sin(h.t * 18 + i) * 5 * k), yy - 2, W, 5); }
    const cx = W / 2, cy = H / 2;
    c.globalAlpha = Math.max(k, h.t > 1.5 && h.t < 2.6 ? 1 : 0);
    drawFace(c, cx, cy, 24, 'ui', -h.t * 6 - Math.PI / 2, -h.t * 30 - Math.PI / 2, '#8fd14f');
    if (h.crack) { // трещины по стеклу
      c.fillStyle = '#ffffff';
      for (const [a, len] of [[0.3, 22], [1.4, 18], [2.6, 24], [3.7, 16], [4.9, 20], [5.6, 14]]) for (let r = 2; r < len; r++) c.fillRect(Math.round(cx + Math.cos(a + Math.sin(r * 0.7) * 0.12) * r), Math.round(cy + Math.sin(a + Math.sin(r * 0.7) * 0.12) * r), 1, 1);
    }
    c.globalAlpha = 1;
    if (h.t > 0.95 && h.t < 1.3) { c.fillStyle = `rgba(255,255,255,${1 - Math.abs(h.t - 1.1) / 0.2})`; c.fillRect(0, 0, W, H); }
  },
  // хуки: обновление в игре и рисование
  update(dt) { TombKeeper.update(dt); Tour.update(dt); if (this.armT > 0) this.armT -= dt; },
  drawWorld(c, camX, camY, t) { TombKeeper.drawWorld(c, camX, camY, t); YearsScene.drawWorld(c, camX, camY, t); },
  drawUI(u) {
    const s = Game.state;
    if (s === 'keeper' || (s === 'dialog' && TombKeeper.npc)) storyBars(u, TombKeeper.bars, '', TombKeeper.phase === 'walk');
    if (s === 'yearscene' || (s === 'dialog' && YearsScene.said && YearsScene.phase === 'run')) YearsScene.drawUI(u);
  },
  hidesHud() { const s = Game.state; return s === 'keeper' || s === 'yearscene' || s === 'homeshift' || (s === 'dialog' && (TombKeeper.npc || (YearsScene.said && YearsScene.phase === 'run'))); },
};
