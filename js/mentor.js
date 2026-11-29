'use strict';
// ============================================================
// Наставник Орвин: странник, который сам находит героя и продаёт навыки (SKILLS в js/data.js).
// Встреча одна за игру, место случайное: в городе, в лесу или в пещере (flags.mentor.where), после открытия ворот.
// Катсцена: кадр в чёрных рамках, Орвин выходит из-за края экрана, подходит, над героем «!», разговор и лавка.
// После встречи Орвин живёт в Аркхольме у Вечного огня — за навыками можно прийти в любой момент.
// ============================================================
const MENTOR_HOME = { x: 19.5, y: 25 };

function pickMentorMeeting() {
  return { where: pick(['village', 'forest', 'cave']), state: 'waiting', wait: rand(25, 70) };
}

const Mentor = {
  t: 0, phase: null, npc: null, bars: 0, stepT: 0,
  // в игре: ждём подходящий момент — нужное место, без боя и без босса
  update(dt) {
    const g = Game, f = g.flags, m = f.mentor;
    if (!m || m.state !== 'waiting' || g.state !== 'play' || !f.gatesOpen || !g.map) return;
    const reg = g.region, here = m.where === 'village' ? reg === 'village'
      : m.where === 'forest' ? g.map.id === 'over' && (reg === 'forest' || reg === 'grove') : g.map.id === 'cave' && reg === 'cave';
    if (!here || g.bossActive || g.arrivalT > 0 || g.enemies.some(e => !e.dead && e.aggro && dist(e.x, e.y, g.player.x, g.player.y) < 170)) return;
    m.wait -= dt;
    if (m.wait <= 0) this.start();
  },
  start() {
    const g = Game, p = g.player, pos = this.spawnPoint();
    this.npc = { kind: 'npc', id: 'mentor', x: pos.x, y: pos.y, hw: 7, hh: 4, dir: 'down', anim: 0, walk: true };
    g.npcs.push(this.npc);
    Object.assign(this, { t: 0, phase: 'walk', bars: 0, stepT: 0 });
    g.state = 'mentor'; g.prompt = null; g.hintT = 0; p.moving = false; p.anim = 0;
    Music.duck(-8, 1.5); Sfx.play('talk');
  },
  // за краем экрана, откуда до героя прямая свободная дорога
  spawnPoint() {
    const g = Game, p = g.player, m = g.map;
    const clear = (x0, y0) => {
      const n = Math.ceil(dist(x0, y0, p.x, p.y) / 4);
      for (let i = 0; i <= n; i++) { const x = lerp(x0, p.x, i / n), y = lerp(y0, p.y, i / n); if (boxSolid(m, x - 5, y - 4, x + 5, y + 4, true)) return false; }
      return true;
    };
    for (const d of [175, 150, 125, 100, 80, 60]) {
      const a0 = Math.random() * Math.PI * 2;
      for (let k = 0; k < 16; k++) { const a = a0 + k / 16 * Math.PI * 2, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.7; if (clear(x, y)) return { x, y }; }
    }
    return { x: p.x + 24, y: p.y };
  },
  updateScene(dt) {
    const g = Game, p = g.player, n = this.npc;
    this.t += dt; n.anim += dt; this.bars = Math.min(1, this.bars + dt * 2.5);
    FX.update(dt, dt);
    if (tap('use') || tap('pause') || tap('back')) return this.talk(); // пропустить
    if (this.phase === 'walk') {
      const dx = p.x - n.x, dy = p.y - n.y, d = Math.hypot(dx, dy);
      n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      if (d > 23) {
        const s = Math.min(48 * dt, d - 21.5); n.x += dx / d * s; n.y += dy / d * s; // останавливается в шаге от героя
        this.stepT -= dt; if (this.stepT <= 0) { this.stepT = 0.3; Effects.dust(n.x, n.y); }
      } else {
        this.phase = 'notice'; this.t = 0; n.walk = false;
        p.dir = { left: 'right', right: 'left', up: 'down', down: 'up' }[n.dir];
        FX.text(p.x, p.y - 30, '!', '#ffd84f', true); Sfx.play('select');
      }
      if (this.t > 9) return this.talk(); // страховка
    } else if (this.phase === 'notice' && this.t > 0.8) return this.talk();
    // камера плавно смотрит на обоих
    const k = 1 - Math.exp(-3 * dt), mx = (p.x + n.x) / 2, my = (p.y + n.y) / 2;
    g.cam.x = clamp(lerp(g.cam.x, mx - W / 2, k), 0, g.map.w * TILE - W);
    g.cam.y = clamp(lerp(g.cam.y, my - 8 - H / 2, k), 0, g.map.h * TILE - H);
  },
  talk() {
    const g = Game, p = g.player, n = this.npc;
    this.phase = null; n.walk = false;
    if (dist(n.x, n.y, p.x, p.y) > 26) { // пропустили проход: Орвин уже рядом (на той же свободной прямой)
      const a = Math.atan2(n.y - p.y, n.x - p.x); n.x = p.x + Math.cos(a) * 22; n.y = p.y + Math.sin(a) * 22;
    }
    const dx = p.x - n.x, dy = p.y - n.y;
    n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    p.dir = { left: 'right', right: 'left', up: 'down', down: 'up' }[n.dir];
    g.map.obstacles.push(n);
    g.flags.mentor.state = 'met';
    g.saveGame();
    g.say('mentor', [
      'Эй, стран{ник|ница}! Постой... Так это ты носишь тот самый фонарь?',
      'Я Орвин. Хожу по миру и учу тому, чего не продают в лавках: видеть, успевать, выживать.',
      'В стенах этого мира есть место, где тикает само время. Пол там полон ловушек — без Раскрытия ловушек туда лучше не соваться.',
      'Хочешь купить навык? Плати золотом, и он твой навсегда.',
      'А потом ищи меня в Аркхольме, у Вечного огня. Я там остановлюсь.',
    ], () => { Shop.open('mentor'); Game.hint('mentor', 'Наставник Орвин теперь живёт в Аркхольме у Вечного огня. Навыки покупаются один раз и навсегда.'); });
  },
  // после встречи Орвин стоит в городе у Вечного огня
  addHome(mapId) {
    const g = Game, f = g.flags;
    if (mapId !== 'over' || !f.mentor || f.mentor.state !== 'met' || g.npcs.some(n => n.id === 'mentor')) return;
    const { x, y } = objPx(MENTOR_HOME);
    g.npcs.push({ kind: 'npc', id: 'mentor', x, y, hw: 7, hh: 4, dir: 'down', anim: 0 });
  },
  // чёрные рамки кадра на время катсцены
  drawBars(u) {
    const h = Math.round(16 * this.bars);
    u.fillStyle = '#000'; u.fillRect(0, 0, W, h); u.fillRect(0, H - h, W, h);
    if (this.bars >= 1 && Math.sin(Game.time * 4) > -0.3) drawText(u, '[E] пропустить', W - 6, H - 11, 4, '#8a7f9a', 'right');
  },
};
