'use strict';
// ============================================================
// Финал «Дорога домой»: после Короля в тронном зале раскрывается трещина, как в ночь аварии.
// Выбор: вернуться домой / остаться Хранителем / «Шагнуть вниз» (только с Биркой Закулисья).
// Катсцены рисуются процедурно в буфер 320x180 (как вступление), подписи и титры — в UI-слое.
// Открытые концовки хранятся отдельно от сейва, как достижения: сброс прогресса их не стирает.
// ============================================================
const ENDINGS_KEY = DEV_PREFIX + 'fading_lantern_endings';
const ENDINGS = {
  home: { name: 'Дорога домой', color: '#9cd1ff', len: 22, cuts: [3, 10.4] },
  stay: { name: 'Хранител{ь|ьница} Фонаря', color: '#ffd84f', len: 22, cuts: [6.8, 15] },
  secret: { name: 'Уровень 0', color: '#d6c46a', len: 24, cuts: [4, 12, 17.6] },
  newyear: { name: 'Новогодняя ночь', color: '#ff8c5a', len: 26, cuts: [] }, // js/newyear.js: Звезда на ёлке, отсчёт, салют
};
const ENDING_IDS = ['home', 'stay', 'secret', 'newyear'];
const HOME_RIFT = { x: 53 * TILE + 8, y: 19 * TILE + 8 }; // у северного края арены Короля
const ENDING_CAPTIONS = {
  home: [
    [0.4, 2.8, 'Я шагнул{|а} в трещину. Пустота отпустила меня.'],
    [3.8, 6.8, 'Я открыл{|а} глаза. Та же трасса. Та же разбитая машина.'],
    [7.1, 10.0, 'Мигалки скорой. Кто-то говорит, что я родил{ся|ась} в рубашке.'],
    [10.8, 13.8, 'Врачи сказали, я пролежал{|а} без сознания всего час.'],
    [14.2, 17.2, 'Но на тумбочке стоял старый фонарь. Погасший.'],
    [17.8, 21.6, 'Иногда по ночам он вспыхивает сам. Будто кто-то зовёт меня обратно.'],
  ],
  stay: [
    [0.5, 3.4, 'Я отпустил{|а} трещину. Она сомкнулась за моей спиной.'],
    [3.8, 6.4, 'Дороги домой больше нет. Но страха не было.'],
    [7.2, 10.6, 'Аркхольм зажёг все огни в честь {нового Хранителя|новой Хранительницы}.'],
    [11.0, 14.6, 'Гром ковал, Мира варила эликсиры, а Ора впервые улыбалась.'],
    [15.4, 18.4, 'Мой дом теперь здесь.'],
    [18.8, 21.6, 'И пока горит мой фонарь, тьма не вернётся.'],
  ],
  newyear: [
    [0.4, 3.4, 'Последний вечер года. Весь Аркхольм собрался на площади.'],
    [3.8, 7.6, 'Дед Мороз поднял Звезду, и она сама поплыла к верхушке ёлки.'],
    [14.8, 18.2, 'Ёлка вспыхнула огнями, а небо — салютом.'],
    [18.6, 22.0, 'Гром пускал ракеты, Мира раздавала мандарины, а Ора смеялась громче всех.'],
    [22.4, 25.6, 'В эту ночь тьма даже не пыталась вернуться.'],
  ],
  secret: [
    [0.5, 3.6, 'Я шагнул{|а} в трещину. Но она вела не домой.'],
    [4.6, 7.8, 'Снова жёлтые стены. Снова гул ламп.'],
    [8.2, 11.6, 'Я помню этот запах сырого ковра. Я здесь уже был{|а}.'],
    [12.4, 14.3, 'Бирка на груди вдруг потеплела.'],
    [15.0, 17.2, 'Надпись на ней изменилась.'],
    [18.0, 20.8, 'Вдали гасли лампы. Одна за другой.'],
    [21.2, 23.6, 'Кажется, кто-то улыбался мне из темноты.'],
  ],
};

// ---------- общие рисовалки ----------
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function shadeMix(a, b, k) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * k)},${Math.round(A[1] + (B[1] - A[1]) * k)},${Math.round(A[2] + (B[2] - A[2]) * k)})`;
}
// вертикальная трещина пустоты: k — ширина (0..1)
function drawRiftShape(c, cx, cy, hgt, k, t, cols = ['#7a3cc9', '#c08cff', '#05030a']) {
  cx = Math.round(cx); cy = Math.round(cy);
  for (let j = -Math.floor(hgt / 2); j < hgt / 2; j++) {
    const w = Math.max(1, Math.round((1 - Math.abs(j) / (hgt / 2 + 1)) * 6 * k)), jx = cx + Math.round(Math.sin(j * 0.9 + t * 4) * 2);
    c.fillStyle = cols[0]; c.fillRect(jx - w - 2, cy + j, w * 2 + 4, 1);
    c.fillStyle = cols[1]; c.fillRect(jx - w - 1, cy + j, w * 2 + 2, 1);
    c.fillStyle = cols[2]; c.fillRect(jx - w + 1, cy + j, Math.max(1, w * 2 - 2), 1);
  }
}
// трещина в тронном зале: рисуется поверх тьмы, искры втягиваются внутрь
function drawHomeRift(c, camX, camY, t) {
  const cx = HOME_RIFT.x - camX, cy = HOME_RIFT.y - 14 - camY;
  if (cx < -30 || cy < -40 || cx > W + 30 || cy > H + 40) return;
  drawRiftShape(c, cx, cy, 36 + Math.round(Math.sin(t * 2) * 2), 1, t);
  for (let i = 0; i < 8; i++) {
    const a = i * 0.8 + t * 0.7, r = 22 - ((t * 14 + i * 5) % 22);
    c.fillStyle = i % 2 ? '#e8e4f0' : '#c08cff';
    c.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.9), 1, 1);
  }
  if (Math.random() < 0.5) { c.fillStyle = '#ffffff'; c.fillRect(Math.round(cx + rand(-4, 4)), Math.round(cy + rand(-16, 16)), 1, 1); }
}
function endVortex(c, t, k, cols) {
  c.fillStyle = '#05030a'; c.fillRect(0, 0, W, H);
  const s = 1 - k * 0.7;
  for (let r = 4; r < 200; r += 6) {
    c.fillStyle = cols[(r / 6 | 0) % cols.length];
    for (let a = 0; a < Math.PI * 2; a += 0.12) {
      const aa = a + t * (3 - r * 0.01) + r * 0.05;
      c.fillRect(Math.round(160 + Math.cos(aa) * r * s), Math.round(90 + Math.sin(aa) * r * 0.7 * s), 1, 1);
    }
  }
}

const Ending = {
  kind: null, t: 0, phase: 'scene', cur: 0, lastHover: null, opts: [], parts: [], once: {}, creditsT: 0, lines: null, fwT: 0, _u: null,
  // ---------- открытые концовки ----------
  unlocked() {
    if (!this._u) { try { this._u = JSON.parse(localStorage.getItem(ENDINGS_KEY)) || {}; } catch (e) { this._u = {}; } }
    return this._u;
  },
  unlock(k) { const u = this.unlocked(); u[k] = true; try { localStorage.setItem(ENDINGS_KEY, JSON.stringify(u)); } catch (e) { /* без записи */ } },
  count() { const u = this.unlocked(); return ENDING_IDS.filter(k => u[k]).length; },
  hasTag() { const p = Game.player; return !!p && ((p.equipped.amulet && p.equipped.amulet.id === 'backrooms_tag') || p.inventory.some(i => i.id === 'backrooms_tag')); },

  // ---------- трещина и выбор ----------
  approach() {
    const g = Game, first = !g.flags.riftTalk;
    g.flags.riftTalk = true;
    g.saveGame(); // контрольная точка: после «домой» можно вернуться сюда и выбрать иначе
    const lines = first ? [
      'Хранител{ь|ьница}... Ты меня слышишь? Это Ора. Король пал, и Разлом откликнулся.',
      'Эта трещина ведёт туда, откуда ты {пришёл|пришла}. На ту ночную трассу.',
      'Уйдёшь — фонарь останется здесь, и без Хранител{я|ьницы} мир снова начнёт угасать.',
      'Останешься — трещина закроется навсегда, а Аркхольм станет твоим домом.',
    ] : ['Трещина всё ещё ждёт тебя, Хранител{ь|ьница}. Решай.'];
    if (this.hasTag()) lines.push('...Странно. От тебя пахнет сырым ковром, и я слышу гул ламп. Где ты был{|а}?');
    g.say('ora_voice', lines, () => this.openChoice());
  },
  options() {
    const o = [{ id: 'home', label: 'Вернуться домой' }, { id: 'stay', label: 'Остаться Хранител{ем|ьницей}' }];
    if (this.hasTag()) o.push({ id: 'secret', label: 'Шагнуть вниз' });
    o.push({ id: 'wait', label: 'Ещё не время' });
    return o;
  },
  openChoice() { Game.state = 'endchoice'; this.opts = this.options(); this.cur = this.opts.length - 1; this.lastHover = null; this.armed = -1; Sfx.play('shield'); },
  updateChoice() {
    const n = this.opts.length;
    this.cur = menuNav(this.cur, n);
    const o = { menuCur: this.cur, lastHover: this.lastHover, twice: this.armed }, clicked = menuMouse(o, n);
    this.cur = o.menuCur; this.lastHover = o.lastHover; this.armed = o.twice;
    if (tap('back')) return this.choose('wait');
    if (tap('confirm') || clicked) this.choose(this.opts[this.cur].id);
  },
  choose(id) {
    if (id === 'wait') { Game.state = 'play'; Sfx.play('select'); Game.toast('Трещина подождёт. Она никуда не денется.', '#c08cff'); return; }
    Sfx.play('confirm'); this.start(id);
  },
  drawChoice(u) {
    u.fillStyle = 'rgba(5,3,10,0.6)'; u.fillRect(0, 0, W, H);
    const n = this.opts.length, h = 46 + n * 13, y0 = Math.round((H - h) / 2) - 4;
    panel(u, 36, y0, W - 72, h, '#c08cff', 'rgba(13,11,20,0.95)');
    drawText(u, 'ТРЕЩИНА ДОМОЙ', W / 2, y0 + 8, 7, '#c08cff', 'center');
    this.opts.forEach((it, i) => {
      const sel = i === this.cur, y = y0 + 24 + i * 13, sec = it.id === 'secret';
      let label = it.label;
      if (sec && Math.random() < 0.12) label = label.split('').map(ch => (Math.random() < 0.3 ? pick(['#', '%', '?', '_']) : ch)).join('');
      const col = sec ? (sel ? '#fff0a0' : '#d6c46a') : sel ? '#fff4b0' : '#c9c4d6';
      const jit = sec && Math.random() < 0.1 ? pick([-1, 1]) : 0;
      drawText(u, (sel ? '> ' : '  ') + label + (sel ? ' <' : '  '), W / 2 + jit, y, 6, col, 'center');
      zone('menu:' + i, W / 2 - 95, y - 2, 190, 13);
    });
    const desc = {
      home: 'Путь закончится. Сохранение останется у трещины.',
      stay: 'Трещина закроется навсегда. Игра продолжится.',
      secret: 'Под ногами снова гудят лампы...',
      wait: 'Вернуться к трещине позже.',
    }[this.opts[this.cur].id];
    if (TouchUI.enabled) drawText(u, 'Коснись дважды, чтобы выбрать', W / 2, y0 + h + 4, 5, '#8a7f9a', 'center');
    drawText(u, desc, W / 2, y0 + h - 12, 4, this.opts[this.cur].id === 'secret' ? '#d6c46a' : '#8a7f9a', 'center');
  },

  // ---------- катсцена ----------
  start(kind) {
    Object.assign(this, { kind, t: 0, phase: 'scene', parts: [], once: {}, creditsT: 0, lines: null, fwT: 0, newRecord: false });
    const g = Game, p = g.player;
    if (kind !== 'newyear') { p.x = HOME_RIFT.x; p.y = HOME_RIFT.y + 26; p.dir = 'up'; } p.resetTimers && p.resetTimers();
    this.unlock(kind);
    if (!g.flags.scoreSent && kind !== 'newyear') this.submitRecord(kind, g.playTime); // праздник — не прохождение: рекорд не отправляется
    g.state = 'ending'; FX.reset(); Music.duck(-12, 1.5);
    Sfx.play(kind === 'stay' ? 'rest' : kind === 'newyear' ? 'clockset' : 'flash');
  },
  // ---------- рекорд Миниапки ----------
  // Время прохождения до любой концовки, «минуты.секунды» (87 мин 21 с = 87.21), меньше — лучше.
  // Один раз за забег: отметка scoreSent сразу пишется и в сохранение, иначе после возврата к трещине время ушло бы второй раз.
  // Вне Миниапки window.Miniapka нет — тогда ничего не происходит.
  submitRecord(kind, seconds) {
    const g = Game, M = window.Miniapka;
    if (!M || typeof M.submitScore !== 'function') return;
    g.flags.scoreSent = true;
    try { const d = JSON.parse(localStorage.getItem(SAVE_KEY)); if (d && d.flags) { d.flags.scoreSent = true; localStorage.setItem(SAVE_KEY, JSON.stringify(d)); } } catch (e) { /* без записи */ }
    const s = Math.max(0, Math.floor(seconds)), score = Math.floor(s / 60) + (s % 60) / 100;
    try {
      Promise.resolve(M.submitScore(Math.round(score * 100) / 100, { lowerIsBetter: true })).then(r => {
        if (!r || !r.best || this.kind !== kind || this.phase === 'done') return;
        this.newRecord = true;
        if (this.lines) this.lines = this.creditLines(); // титры уже идут: добавить строку
      }).catch(() => { /* без ответа — титры как обычно */ });
    } catch (e) { /* игра работает и без Миниапки */ }
  },
  at(key, time, fn) { if (this.t >= time && !this.once[key]) { this.once[key] = true; fn(); } },
  track() {
    const k = this.kind, cr = this.phase === 'credits';
    if (k === 'stay') return 'victory';
    if (k === 'newyear') return 'newyear';
    if (k === 'secret' && !cr && this.t >= 3.8) return 'backrooms';
    return 'title';
  },
  update(dt) {
    this.t += dt;
    const skip = tap('use') || tap('pause') || tap('confirm');
    if (this.phase === 'credits') {
      this.creditsT += dt;
      this.updateParts(dt);
      if (skip && this.creditsT > 1) this.finish();
      return;
    }
    this.events(dt);
    this.updateParts(dt);
    if ((skip && this.t > 0.8) || this.t >= ENDINGS[this.kind].len) {
      this.phase = 'credits'; this.creditsT = 0; this.lines = this.creditLines(); this.parts = []; FX.flash = 0;
    }
  },
  events(dt) {
    const k = this.kind;
    if (k === 'home') {
      this.at('in', 2.4, () => { FX.screenFlash(1, '#ffffff'); Sfx.play('shield'); });
      this.at('hosp', 10.2, () => Sfx.play('select'));
      this.at('lamp', 19.2, () => Sfx.play('ember'));
    } else if (k === 'stay') {
      this.at('close', 3.0, () => {
        Game.homeRift = null; FX.screenFlash(0.7, '#fff4b0'); FX.addTrauma(0.5); Sfx.play('slam');
        const cam = this.throneCam(), x = HOME_RIFT.x - cam.x, y = HOME_RIFT.y - 14 - cam.y;
        for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, s = rand(20, 70); this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.6, 1.4), max: 1.4, c: pick(['#c08cff', '#fff4b0', '#e8e4f0']), g: 0 }); }
      });
      if (this.t > 7.4) { // фейерверки над городом
        this.fwT -= dt;
        if (this.fwT <= 0) {
          this.fwT = rand(0.5, 1.2);
          const hill = this.t > 15;
          this.firework(hill ? rand(170, 300) : rand(60, 260), hill ? rand(40, 84) : rand(40, 76));
          if (Math.random() < 0.5) Sfx.play('ember');
        }
      }
    } else if (k === 'newyear') NewYear.endingEvents(this, dt);
    else {
      this.at('glitch', 2.2, () => { Sfx.play('immune'); FX.addTrauma(0.6); });
      this.at('fall', 3.8, () => { FX.screenFlash(1, '#d6c46a'); Sfx.play('slam'); });
      this.at('tag', 12.2, () => Sfx.play('immune'));
      this.at('tag2', 14.7, () => { Sfx.play('immune'); FX.addTrauma(0.25); });
    }
  },
  firework(x, y) {
    const cols = pick([['#ffd84f', '#fff4b0'], ['#ff8c5a', '#ffd84f'], ['#9cd1ff', '#e8e4f0'], ['#c08cff', '#e8e4f0'], ['#8fd14f', '#fff4b0']]);
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2, s = rand(22, 42);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.8, 1.4), max: 1.4, c: pick(cols), g: 22, s: 2 });
    }
  },
  updateParts(dt) {
    for (const p of this.parts) { p.life -= dt; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985; }
    this.parts = this.parts.filter(p => p.life > 0);
  },
  drawParts(c) {
    for (const p of this.parts) { c.globalAlpha = clamp(p.life / p.max * 1.6, 0, 1); c.fillStyle = p.c; c.fillRect(Math.round(p.x), Math.round(p.y), p.s || 1, p.s || 1); }
    c.globalAlpha = 1;
  },
  draw(c) {
    c.imageSmoothingEnabled = false;
    if (this.phase === 'credits') { this.drawCreditsBg(c); return; }
    const t = this.t, k = this.kind, E = ENDINGS[k];
    if (k === 'home') { if (t < 3) endVortex(c, t, t / 3, ['#3a1e5a', '#7a3cc9', '#c08cff']); else if (t < 10.4) this.drawRoad(c, t); else this.drawHospital(c, t); }
    else if (k === 'stay') { if (t < 6.8) this.drawThrone(c, t); else if (t < 15) this.drawCity(c, t); else this.drawHill(c, t); }
    else if (k === 'newyear') NewYear.drawEnding(c, t, this);
    else { if (t < 4) this.drawFall(c, t); else if (t < 12) this.drawCorridor(c, t, false); else if (t < 17.6) this.drawTag(c, t); else this.drawCorridor(c, t, true); }
    this.drawParts(c);
    if (FX.flash > 0) { c.globalAlpha = clamp(FX.flash, 0, 1); c.fillStyle = FX.flashColor; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    // плавные склейки между сценами и затемнение в конце
    let fade = Math.max(0, 1 - t / 0.5);
    for (const x of E.cuts) fade = Math.max(fade, 1 - Math.abs(t - x) / 0.35);
    fade = Math.max(fade, clamp((t - (E.len - 0.9)) / 0.9, 0, 1));
    if (fade > 0) { c.fillStyle = `rgba(0,0,0,${clamp(fade, 0, 1)})`; c.fillRect(0, 0, W, H); }
  },

  // ---------- «Дорога домой» ----------
  drawRoad(c, t) {
    const bands = ['#141230', '#1c1840', '#2a2250', '#46305e', '#6a3e66', '#94506a'];
    for (let y = 0; y < 132; y++) { c.fillStyle = bands[Math.min(5, Math.floor(y / 22))]; c.fillRect(0, y, W, 1); }
    for (let i = 0; i < 30; i++) { c.fillStyle = i % 3 ? '#4a3f5c' : '#c9c4d6'; c.fillRect((i * 73) % W, (i * 37) % 70, 1, 1); }
    c.fillStyle = '#0c0a18';
    for (let x = 0; x < W; x++) { const h = 18 + Math.sin(x * 0.03) * 8 + Math.sin(x * 0.07) * 4; c.fillRect(x, Math.round(132 - h), 1, Math.round(h)); }
    for (let i = 0; i < 10; i++) { const x = i * 34 + 10; c.fillStyle = '#081210'; for (let j = 0; j < 22; j++) { const w = Math.round((22 - j) * 0.35); c.fillRect(x - w, 131 - j, w * 2 + 1, 1); } }
    c.fillStyle = '#1a1a22'; c.fillRect(0, 132, W, 30); c.fillStyle = '#3a3a48'; c.fillRect(0, 132, W, 1);
    c.fillStyle = '#d8c060'; for (let x = 0; x < W; x += 24) c.fillRect(x, 146, 12, 1);
    c.fillStyle = '#10180f'; c.fillRect(0, 162, W, 18);
    Intro.drawCar(c, 150, 128, t, true);
    this.drawAmbulance(c, 236, 126, t);
    const hero = SPR.heroModern;
    if (t < 7) { c.save(); c.translate(122, 150); c.rotate(-Math.PI / 2); c.drawImage(hero.right[0].img, -8, -14); c.restore(); }
    else drawSprite(c, hero.right[0], 124, 152, 0, 0);
    const eo = clamp((t - 3.3) / 1.4, 0, 1); // глаза открываются
    if (eo < 1) { const bh = Math.round((1 - eo) * H / 2); c.fillStyle = '#000'; c.fillRect(0, 0, W, bh); c.fillRect(0, H - bh, W, bh); }
  },
  drawAmbulance(c, x, y, t) {
    const R = (dx, dy, w, h, col) => { c.fillStyle = col; c.fillRect(x + dx, y + dy, w, h); };
    const on = Math.floor(t * 6) % 2;
    c.fillStyle = on ? 'rgba(255,90,90,0.07)' : 'rgba(111,168,255,0.07)'; pixelCircle(c, x + 24, y + 6, 34);
    R(0, 0, 44, 16, PAL['0']); R(1, 1, 42, 14, '#e8e4f0'); R(1, 8, 42, 2, '#d13c3c');
    R(31, 2, 11, 5, '#2a3048'); R(9, 2, 2, 6, '#d13c3c'); R(7, 4, 6, 2, '#d13c3c');
    R(17, -3, 5, 3, on ? '#ff5a5a' : '#5a1a1a'); R(23, -3, 5, 3, on ? '#2a2a6a' : '#6fa8ff');
    for (const wx of [8, 35]) { c.fillStyle = PAL['0']; pixelCircle(c, x + wx, y + 16, 4); c.fillStyle = PAL['n']; c.fillRect(x + wx - 1, y + 15, 2, 2); }
  },
  drawHospital(c, t) {
    c.save(); c.scale(2, 2);
    const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    R(0, 0, 160, 62, '#4f5d5e'); R(0, 50, 160, 12, '#3f4c4d'); R(0, 50, 160, 1, '#5f6e6f');
    R(0, 62, 160, 28, '#2e2c36'); for (let x = 0; x < 160; x += 10) R(x, 62, 1, 28, '#26242e'); R(0, 74, 160, 1, '#26242e');
    // окно: утро над городом нашего мира
    R(98, 8, 44, 36, PAL['0']); R(99, 9, 42, 34, '#8a8f9a');
    const sky = ['#9cc4e8', '#b8c0dc', '#e0b8b8', '#f4c89c'];
    for (let y = 0; y < 32; y++) R(100, 10 + y, 40, 1, sky[Math.floor(y / 8)]);
    c.fillStyle = '#fff4b0'; pixelCircle(c, 128, 36, 5);
    for (const [bx, bw, bh] of [[100, 6, 10], [107, 5, 14], [113, 8, 8], [131, 4, 12], [136, 4, 9]]) R(bx, 42 - bh, bw, bh, '#6a7898');
    R(119, 10, 2, 32, '#8a8f9a'); R(100, 25, 40, 2, '#8a8f9a');
    c.fillStyle = 'rgba(255,236,190,0.06)';
    for (let y = 44; y < 90; y++) c.fillRect(Math.round(100 - (y - 44) / 46 * 30), y, 40, 1);
    // монитор пульса
    R(36, 20, 18, 12, PAL['0']); R(37, 21, 16, 10, '#0d1a14'); R(44, 32, 2, 18, '#5a5a6a');
    for (let i = 0; i < 16; i++) { const ph = (((i - t * 12) % 16) + 16) % 16, b = ph >= 8 && ph < 9 ? -3 : ph >= 9 && ph < 10 ? 2 : 0; R(37 + i, 26 + b, 1, 1, '#8fd14f'); }
    // кровать и герой
    R(14, 38, 3, 24, '#8a8a9a'); R(16, 50, 54, 6, '#e8e4f0'); R(16, 56, 54, 4, '#6a6a7a'); R(18, 60, 2, 8, '#5a5a6a'); R(66, 60, 2, 8, '#5a5a6a');
    R(18, 45, 12, 6, '#ffffff'); R(18, 50, 12, 1, '#c9c4d6');
    c.save(); c.translate(34, 48); c.rotate(-Math.PI / 2); c.drawImage(SPR.heroModern.right[0].img, -8, -14); c.restore();
    R(30, 46, 40, 7, '#4f7fd1'); R(30, 46, 40, 1, '#6fa8ff'); R(30, 52, 40, 1, '#3a5a9a');
    // тумбочка
    R(74, 46, 16, 16, '#5a3a2a'); R(74, 46, 16, 2, '#7a5a3a'); R(76, 52, 12, 1, '#3a2418'); R(81, 54, 2, 1, '#ffd84f');
    // наступает ночь, и фонарь вспыхивает сам
    const night = clamp((t - 16.6) / 1.5, 0, 0.72);
    if (night > 0) { c.fillStyle = `rgba(6,4,20,${night})`; c.fillRect(0, 0, 160, 90); }
    const lit = t > 19.2 && Math.sin(t * 13) + Math.sin(t * 7.3) > -0.9;
    if (lit) for (let k = 0; k < 3; k++) { c.fillStyle = `rgba(255,216,79,${0.05 + k * 0.04})`; pixelCircle(c, 82, 40, 24 - k * 7 + Math.sin(t * 7)); }
    R(79, 32, 6, 1, PAL['0']); R(81, 30, 2, 2, PAL['0']); R(78, 33, 8, 12, PAL['0']);
    R(79, 34, 6, 10, lit ? PAL['i'] : '#2a2238'); if (lit) R(81, 36, 2, 5, PAL['j']);
    R(77, 45, 10, 1, PAL['0']);
    c.restore();
  },

  // ---------- «Хранитель Фонаря» ----------
  throneCam() {
    const m = Game.map;
    return { x: Math.round(clamp(HOME_RIFT.x - W / 2, 0, m.w * TILE - W)), y: Math.round(clamp(HOME_RIFT.y - H / 2 + 6, 0, m.h * TILE - H)) };
  },
  drawThrone(c, t) {
    const g = Game, p = g.player, cam = this.throneCam();
    drawMap(c, g.map, cam.x, cam.y, t);
    for (const f of g.fires) if (f.kind === 'brazier') {
      c.fillStyle = PAL['n']; c.fillRect(Math.round(f.x - 6 - cam.x), Math.round(f.y - 4 - cam.y), 12, 5);
      drawFire(c, f.x - cam.x, f.y - 3 - cam.y, t + f.x, 0.6);
    }
    p.dir = 'up'; p.draw(c, cam.x, cam.y);
    g.ambient = 0.6; g.renderDarkness(cam.x, cam.y); c.drawImage(dark, 0, 0);
    const k = clamp((t - 0.6) / 2.4, 0, 1); // трещина сжимается и смыкается
    if (k < 1) drawRiftShape(c, HOME_RIFT.x - cam.x, HOME_RIFT.y - 14 - cam.y, Math.max(2, Math.round(36 * (1 - k * k))), 1 - k * 0.8, t);
    if (t > 3) { // фонарь героя разгорается ярче
      const lp = p.lanternPos(), r = 10 + clamp((t - 3) / 2, 0, 1) * 18;
      c.fillStyle = 'rgba(255,216,79,0.12)'; pixelCircle(c, lp.x - cam.x, lp.y - cam.y, r + Math.sin(t * 8));
    }
  },
  drawCity(c, t) {
    Intro.drawDawn(c, t);
    for (let x = 72; x < 248; x += 4) { // гирлянда флажков вдоль стены
      const y = 110 + Math.round(Math.sin((x - 72) / 176 * Math.PI) * 4);
      c.fillStyle = ['#d13c3c', '#ffd84f', '#8fd14f', '#6fa8ff'][(x / 4) % 4]; c.fillRect(x, y, 2, 2);
    }
    const lt = t - 7.2; // окна зажигаются одно за другим
    for (let i = 0; i < 46; i++) {
      if (lt < i * 0.1) break;
      c.fillStyle = (i * 7 + Math.floor(t * 3)) % 11 === 0 ? '#fff4b0' : '#ffd84f';
      c.fillRect(72 + (i * 37) % 176, 115 + (i * 13) % 19, 2, 2);
    }
  },
  drawHill(c, t) {
    c.save(); c.scale(2, 2);
    const bands = ['#0c0920', '#110c26', '#16102e', '#1c1438', '#221840'];
    for (let y = 0; y < 64; y++) { c.fillStyle = bands[Math.min(4, Math.floor(y / 13))]; c.fillRect(0, y, 160, 1); }
    for (let i = 0; i < 34; i++) { c.fillStyle = (i + Math.floor(t * 3)) % 9 === 0 ? '#4a3f5c' : i % 3 ? '#8a7f9a' : '#e8e4f0'; c.fillRect((i * 47) % 160, (i * 29) % 46, 1, 1); }
    c.fillStyle = '#100c1a'; c.fillRect(0, 64, 160, 26);
    // Аркхольм вдали, весь в огнях
    c.fillStyle = '#120a18'; c.fillRect(70, 52, 90, 12);
    for (let x = 70; x < 160; x += 5) c.fillRect(x, 50, 3, 2);
    for (const [tx, th] of [[74, 16], [100, 12], [128, 22], [150, 14]]) {
      c.fillRect(tx, 64 - th, 7, th);
      for (let j = 0; j < 6; j++) c.fillRect(tx + 3 - Math.round(j * 0.6), 64 - th - 6 + j, Math.round(j * 1.2) + 1, 1);
    }
    for (let i = 0; i < 32; i++) { c.fillStyle = (i + Math.floor(t * 2)) % 7 === 0 ? '#fff4b0' : '#ffd84f'; c.fillRect(72 + (i * 23) % 86, 53 + (i * 7) % 10, 1, 1); }
    // холм и герой с фонарём
    c.fillStyle = '#0a0812';
    for (let x = 0; x < 80; x++) { const h = x < 40 ? 30 : 30 - (x - 40) * 0.45; c.fillRect(x, Math.round(90 - h), 1, Math.round(h)); }
    const s = SPR.heroLooks[Game.player.look()].right[0];
    for (let k = 0; k < 3; k++) { c.fillStyle = `rgba(255,216,79,${0.05 + k * 0.05})`; pixelCircle(c, 36, 54, 26 - k * 8 + Math.sin(t * 7) * 0.8); }
    drawSprite(c, s, 30, 61, 0, 0);
    c.fillStyle = PAL['0']; c.fillRect(35, 51, 4, 5); c.fillStyle = PAL['i']; c.fillRect(36, 52, 2, 3);
    c.restore();
  },

  // ---------- тайная «Уровень 0» ----------
  drawFall(c, t) {
    endVortex(c, t, t / 4, t < 2 ? ['#3a1e5a', '#7a3cc9', '#c08cff'] : ['#5a4a2a', '#9c8a48', '#d6c46a']);
    if (t > 1.8) for (let i = 0; i < 4 + (t - 1.8) * 10; i++) { // разрывы кадра
      const sy = Math.floor(Math.random() * H), h = 1 + Math.floor(Math.random() * 5);
      c.drawImage(buf, 0, sy, W, h, Math.round((Math.random() - 0.5) * 24 * t), sy, W, h);
    }
    if (t > 2.6) { // «отсутствующая текстура» расползается из центра
      const r = Math.min(90, (t - 2.6) * 70);
      for (let j = -r; j <= r; j += 4) for (let i = -r; i <= r; i += 4) {
        if (i * i + j * j > r * r) continue;
        c.fillStyle = (Math.round((i + j) / 4) & 1) ? '#ff00ff' : '#000000'; c.fillRect(Math.round(160 + i), Math.round(90 + j), 4, 4);
      }
    }
  },
  // коридор Закулисья в перспективе: стены, потолок с лампами, ковёр
  drawCorridor(c, t, dark) {
    const fx0 = 142, fx1 = 178, fy0 = 70, fy1 = 96, z = k => 1 / (1 - 0.92 * k);
    for (let y = 0; y < fy0; y++) { // потолок
      const k = y / fy0, xl = Math.round(fx0 * k), xr = Math.round(W - (W - fx1) * k);
      c.fillStyle = shadeMix(Math.floor(z(k) * 2) % 2 ? '#e0d6a0' : '#d6cc94', '#3a3420', k); c.fillRect(xl, y, xr - xl, 1);
    }
    for (let y = fy1; y < H; y++) { // ковёр
      const k = (H - y) / (H - fy1), xl = Math.round(fx0 * k), xr = Math.round(W - (W - fx1) * k);
      c.fillStyle = shadeMix(Math.floor(z(k) * 2) % 2 ? '#9c8a48' : '#94823f', '#2a2410', k); c.fillRect(xl, y, xr - xl, 1);
    }
    for (let x = 0; x < fx0; x++) { // левая стена
      const k = x / fx0, y0 = Math.round(fy0 * k), y1 = Math.round(H - (H - fy1) * k);
      c.fillStyle = shadeMix(Math.floor(z(k) * 3) % 2 ? '#d6c46a' : '#c8b45a', '#3a3018', k); c.fillRect(x, y0, 1, y1 - y0);
    }
    for (let x = fx1; x < W; x++) { // правая стена
      const k = (W - 1 - x) / (W - fx1), y0 = Math.round(fy0 * k), y1 = Math.round(H - (H - fy1) * k);
      c.fillStyle = shadeMix(Math.floor(z(k) * 3) % 2 ? '#d6c46a' : '#c8b45a', '#3a3018', k); c.fillRect(x, y0, 1, y1 - y0);
    }
    c.fillStyle = '#1a160a'; c.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0); // темнота вдали
    // лампы: в конце гаснут от дальней к ближней
    const N = 8; let lit = 0;
    for (let i = 0; i < N; i++) {
      const zz = 1.2 + i * 1.4, k = (1 - 1 / zz) / 0.92, y = Math.round(fy0 * k), xl = fx0 * k, xr = W - (W - fx1) * k, w = Math.max(2, Math.round((xr - xl) * 0.2));
      let on = !(i === 2 && Math.sin(t * 31) > 0.6) && !(i === 5 && Math.sin(t * 17) > 0.3);
      if (dark && t > 18 + (N - 1 - i) * 0.34) on = false;
      if (on) lit++;
      c.fillStyle = on ? '#fffbe0' : '#5a5434'; c.fillRect(Math.round(160 - w / 2), y, w, Math.max(1, Math.round(5 * (1 - k))));
    }
    // герой: в начале идёт вглубь коридора, в конце стоит
    const look = Game.player.look();
    const walk = !dark ? clamp((t - 4) / 8, 0, 1) : 1, sc = 3 - walk * 1.2, hy = 178 - walk * 26;
    const s = SPR.heroLooks[look].up[!dark && Math.floor(t * 6) % 2 ? 1 : 0] || SPR.heroLooks[look].up[0];
    const darkness = dark ? (1 - lit / N) * 0.9 : 0.08 + (Math.sin(t * 23) > 0.85 ? 0.12 : 0);
    c.fillStyle = `rgba(4,3,2,${darkness})`; c.fillRect(0, 0, W, H);
    c.drawImage(s.img, Math.round(160 - s.w * sc / 2), Math.round(hy - s.h * sc), Math.round(s.w * sc), Math.round(s.h * sc));
    if (dark) { // последний свет — фонарь героя
      c.fillStyle = 'rgba(255,216,79,0.1)'; pixelCircle(c, 166, hy - 18, 26 + Math.sin(t * 8));
      if (t > 20.8) { // из темноты улыбаются
        const a = clamp((t - 20.8) / 1.2, 0, 1), sx = 160, sy = 80;
        c.globalAlpha = a; c.fillStyle = '#ffffff';
        c.fillRect(sx - 4, sy - 3, 2, 2); c.fillRect(sx + 2, sy - 3, 2, 2);
        for (let i = -5; i <= 5; i++) c.fillRect(sx + i, sy + 2 + Math.round((25 - i * i) / 12), 1, 1);
        c.globalAlpha = 1;
      }
    }
  },
  tagOff(t) { return Math.round(Math.sin(t * 1.5) * 2); },
  drawTag(c, t) {
    const ox = this.tagOff(t);
    c.fillStyle = '#2a2410'; c.fillRect(0, 0, W, H);
    for (let r = 160; r > 40; r -= 20) { c.fillStyle = `rgba(214,196,106,${0.03})`; pixelCircle(c, 160, 90, r); }
    c.fillStyle = '#8a8270'; for (let y = 0; y < 60; y += 4) c.fillRect(158 + Math.round(ox * y / 60), y, 3, 2); // цепочка
    const x = 100 + ox, y = 58;
    c.fillStyle = PAL['0']; c.fillRect(x, y + 1, 120, 62); c.fillRect(x + 1, y, 118, 64);
    c.fillStyle = '#b8b098'; c.fillRect(x + 2, y + 2, 116, 60);
    c.fillStyle = '#d8d0b8'; c.fillRect(x + 2, y + 2, 116, 2);
    c.fillStyle = '#8a8270'; c.fillRect(x + 2, y + 59, 116, 3);
    c.fillStyle = PAL['0']; pixelCircle(c, 160 + ox, y + 7, 3);
    c.fillStyle = '#9a9280'; for (let i = 0; i < 6; i++) c.fillRect(x + 8 + i * 19, y + 52, 10, 1); // гравировка
  },
  drawTagText(u, t) {
    const ox = this.tagOff(t), cx = 160 + ox, changed = t > 14.7, glitch = t > 14.3 && t < 15.1;
    const rows = changed ? [['{ЖИЛЕЦ|ЖИЛИЦА} №' + ((Game.flags.backrooms && Game.flags.backrooms.seed) % 9000 + 1000), 5, '#3a3218'], ['{ХРАНИТЕЛЬ|ХРАНИТЕЛЬНИЦА} ФОНАРЯ', HERO_FEM() ? 5 : 6, '#1a1408'], ['УРОВЕНЬ 0', 5, '#3a3218'], ['ВЫХОД: НЕТ', 5, '#7a1a1a']]
      : [['ЗАКУЛИСЬЕ', 5, '#3a3218'], ['{ПОСЕТИТЕЛЬ|ПОСЕТИТЕЛЬНИЦА}', 6, '#1a1408'], ['УРОВЕНЬ 0', 5, '#3a3218'], ['ВЫХОД НАЙДЕН', 5, '#3a5a2a']];
    rows.forEach(([s, size, col], i) => {
      let txt = genderFix(s);
      if (glitch) txt = s.split('').map(ch => (Math.random() < 0.5 ? pick(['#', '%', '?', '0', '_']) : ch)).join('');
      drawText(u, txt, cx + (glitch ? pick([-1, 0, 1]) : 0), 72 + i * 10, size, col, 'center', false);
    });
  },
  drawUI(u) {
    if (this.phase === 'credits') { this.drawCredits(u); return; }
    const t = this.t;
    if (this.kind === 'secret' && t >= 12 && t < 17.6) {
      const a = clamp(Math.min(t - 12, 17.6 - t) * 3, 0, 1); u.globalAlpha = a; this.drawTagText(u, t); u.globalAlpha = 1;
    }
    if (this.kind === 'newyear') NewYear.drawEndingUI(u, t); // отсчёт до полуночи
    for (const [a, b, text] of ENDING_CAPTIONS[this.kind]) {
      if (t < a || t > b) continue;
      u.globalAlpha = clamp(Math.min(t - a, b - t) * 3, 0, 1);
      const lines = wrapText(u, text, 260, 6);
      panel(u, 20, 12, W - 40, 14 + (lines.length - 1) * 9, '#4a3f5c', 'rgba(5,3,10,0.85)');
      lines.forEach((l, i) => drawText(u, l, W / 2, 16 + i * 9, 6, '#e8e4f0', 'center'));
      u.globalAlpha = 1;
    }
    drawText(u, '[E] пропустить', W - 4, H - 8, 4, '#8a7f9a', 'right');
  },

  // ---------- титры ----------
  creditLines() {
    const g = Game, p = g.player, f = g.flags, E = ENDINGS[this.kind], n = this.count();
    const mins = Math.floor(g.playTime / 60), secs = Math.floor(g.playTime % 60);
    const bosses = [['riftDead', 'Тварь из Разлома'], ['treantDead', 'Гнилой Древень'], ['bossDead', 'Пожиратель Света'], ['necroDead', 'Некромант Свечей'], ['kingDead', 'Король Затмения']].filter(([k]) => f[k]).map(([, v]) => [v, 5, '#e8e4f0']);
    const br = f.backrooms, brText = !br || br.state === 'hidden' ? 'не найдено' : br.state === 'declined' ? 'шаг не сделан' : this.hasTag() ? 'пройдено' : 'потеряно';
    const people = ['Архимаг Ора', 'Алхимик Мира', 'Оружейник Гром', 'Бронник Тарн', 'Капитан Вейл', 'Охотник Тим', 'Стражник Борн', 'Могильщик Ефим', 'Торговец Вечности'].map(x => [x, 5, '#e8e4f0']);
    const L = [
      [this.kind === 'secret' ? 'ТАЙНАЯ КОНЦОВКА' : this.kind === 'newyear' ? 'НОВОГОДНЯЯ КОНЦОВКА' : 'КОНЦОВКА', 5, '#8a7f9a'], [E.name.toUpperCase(), 10, E.color], ['', 2], [`Открыто концовок: ${n} из ${ENDING_IDS.length}`, 5, '#c9c4d6'], ['', 14],
      ['УГАСАЮЩИЙ ФОНАРЬ', 9, '#fff4b0'], ['пиксельная RPG о свете и тьме', 5, '#c9c4d6'], ['', 14],
      ['ЛЕТОПИСЬ ПУТИ', 6, '#c08cff'], ['', 2],
      [`Уровень {героя|героини}: ${p.level}`, 5, '#e8e4f0'], [`Побеждено врагов: ${g.kills}`, 5, '#e8e4f0'], [`Время в пути: ${mins}:${String(secs).padStart(2, '0')}`, 5, '#e8e4f0'], ...(this.newRecord ? [['Новый рекорд прохождения!', 5, '#ffd84f']] : []),
      [`Закулисье: ${brText}`, 5, '#d6c46a'], ['', 10],
      ['ПОВЕРЖЕНЫ', 6, '#c08cff'], ['', 2], ...bosses, ['', 10],
      ['ЖИТЕЛИ АРКХОЛЬМА', 6, '#c08cff'], ['', 2], ...people, ['', 16],
      ['Спасибо за игру!', 7, '#fff4b0'],
    ];
    if (n < ENDING_IDS.length) L.push(['', 6], [n === ENDING_IDS.length - 1 && !this.unlocked().secret ? 'Последняя концовка спрятана очень глубоко...' : n === ENDING_IDS.length - 1 && !this.unlocked().newyear ? 'Последняя концовка ждёт под ёлкой — с 20 декабря по 14 января...' : 'У этой истории есть и другие концовки...', 5, '#8a7f9a']);
    return L;
  },
  creditsHeight() { return this.lines.reduce((s, [, size]) => s + size + 6, 0); },
  drawCreditsBg(c) {
    c.fillStyle = '#05030a'; c.fillRect(0, 0, W, H);
    const t = this.creditsT;
    for (let i = 0; i < 60; i++) {
      const x = (i * 73) % W, y = ((i * 37) % H + H - (t * (4 + (i % 3) * 3)) % H) % H;
      c.fillStyle = i % 5 === 0 ? '#c9c4d6' : i % 2 ? '#3a3050' : '#5a5375'; c.fillRect(x, Math.round(y), 1, 1);
    }
    const tint = { home: 'rgba(156,209,255,0.018)', stay: 'rgba(255,216,79,0.022)', secret: 'rgba(214,196,106,0.022)', newyear: 'rgba(255,140,90,0.024)' }[this.kind];
    c.fillStyle = tint; for (const r of [150, 120, 90]) pixelCircle(c, 160, 210, r);
  },
  drawCredits(u) {
    const speed = 26, total = this.creditsHeight();
    const bottom = H - 24; // нижняя полоса занята подсказкой [E]
    let y = bottom - this.creditsT * speed;
    for (const [text, size, col] of this.lines) {
      if (text && y > -12 && y < bottom) { u.globalAlpha = clamp(Math.min(y + 10, bottom - y) / 14, 0, 1); drawText(u, text, W / 2, Math.round(y), size, col, 'center'); }
      y += size + 6;
    }
    u.globalAlpha = 1;
    const endT = (total + bottom + 12) / speed, k = clamp((this.creditsT - endT) / 1.2, 0, 1);
    if (k > 0) {
      u.globalAlpha = k;
      drawText(u, 'КОНЕЦ', W / 2, H / 2 - 20, 12, '#fff4b0', 'center');
      drawText(u, ENDINGS[this.kind].name, W / 2, H / 2 + 2, 6, ENDINGS[this.kind].color, 'center');
      u.globalAlpha = 1;
    }
    if (this.creditsT > 1 && Math.sin(Game.time * 4) > -0.3) drawText(u, this.kind === 'stay' ? '[E] Продолжить путь Хранител{я|ьницы}' : this.kind === 'newyear' ? '[E] Продолжить праздник' : '[E] В главное меню', W / 2, H - 12, 5, '#c9c4d6', 'center');
  },
  finish() {
    const g = Game, kind = this.kind, E = ENDINGS[kind], p = g.player;
    this.phase = 'done';
    if (kind === 'newyear') return NewYear.afterEnding(); // праздник продолжается в городе
    if (kind === 'stay') { // путь продолжается: трещины больше нет, в лавках вещи Хранителя
      g.flags.keeper = true; g.homeRift = null;
      const f = objPx({ x: 15.5, y: 24 }); g.rest = { map: 'over', x: f.x, y: f.y + 16 };
      p.hp = p.stats.maxHp; p.light = p.stats.maxLight; p.dir = 'down';
      g.enterMap('over', 16 * TILE + 8, 26 * TILE + 12); g.state = 'play'; g.saveGame();
      Sfx.play('quest');
      g.toast('В лавках появились вещи Хранителя', '#fff4b0');
      g.toast('Ты теперь Хранител{ь|ьница} Аркхольма', '#ffd84f');
      g.hint('keeper', 'Путь продолжается. У Грома, Тарна и Миры появились легендарные вещи Хранителя.');
      return;
    }
    g.state = 'title'; UI.menuCur = 0; FX.reset();
    UI.titleMsg = `Концовка «${E.name}» открыта · ${this.count()}/${ENDING_IDS.length}`; UI.titleMsgT = 4.5; UI.titleMsgColor = E.color;
  },
};
