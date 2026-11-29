'use strict';
// ============================================================
// Наблюдатель — создатель этого мира. Его нельзя получить, с ним нельзя поговорить.
// Изредка он стоит далеко, на краю экрана, тёмным силуэтом и просто смотрит.
// Подойдёшь — исчезнет. Рядом с ним игра иногда «лагает», как будто завис сервер.
// ============================================================
const WATCHER_SPR = [
  '...000...', '..00000..', '..00000..', '..00000..', '...000...', '...000...',
  '.0000000.', '000000000', '000000000', '000000000', '000000000', '.0000000.',
  '.0000000.', '.0000000.', '.0000000.', '.0000000.', '.0000000.', '.0000000.',
  '..00000..', '..00.00..', '..00.00..', '..00.00..',
];
const WATCHER_EDGE = []; // контурные пиксели для бледного ореола во тьме
WATCHER_SPR.forEach((row, j) => [...row].forEach((ch, i) => {
  if (ch !== '0') return;
  const empty = (x, y) => !WATCHER_SPR[y] || WATCHER_SPR[y][x] !== '0';
  if (empty(i - 1, j) || empty(i + 1, j) || empty(i, j - 1) || empty(i, j + 1)) WATCHER_EDGE.push([i, j]);
}));

function drawWatcherSil(c, x, y, camX, camY, alpha = 1) {
  const sx = Math.round(x - 4 - camX), sy = Math.round(y - WATCHER_SPR.length - camY);
  c.globalAlpha = alpha;
  c.fillStyle = '#07050c';
  WATCHER_SPR.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '0') c.fillRect(sx + i, sy + j, 1, 1); });
  c.fillStyle = '#1a1426'; // чуть светлее край слева: силуэт не сливается с чёрным
  for (const [i, j] of WATCHER_EDGE) if (i <= 4) c.fillRect(sx + i, sy + j, 1, 1);
  c.globalAlpha = 1;
}

const Watcher = {
  active: null,   // { x, y, t, life, map, hideT }
  cd: 150,        // секунд до первой возможной встречи
  checkT: 15,
  reset() { this.active = null; },
  eligible() {
    const g = Game, p = g.player;
    return g.state === 'play' && g.map && p && !isSecretMap(g.map.id) && !g.bossActive && g.playTime > 120 && !(g.arrivalT > 0) &&
      !g.enemies.some(e => !e.dead && e.aggro && dist(e.x, e.y, p.x, p.y) < 140); // не во время боя
  },
  update(dt) {
    const g = Game, p = g.player, a = this.active;
    if (a) {
      if (a.map !== g.map.id) { this.active = null; return; }
      a.t += dt; a.hideT = Math.max(0, a.hideT - dt);
      if (Math.random() < dt * 0.9) a.hideT = 0.05 + Math.random() * 0.08; // мигает, будто пропадает сигнал
      const near = dist(a.x, a.y, p.x, p.y) < 5.5 * TILE;
      if (near || a.t > a.life || g.bossActive) return this.vanish();
      if (a.t > 2 && Math.random() < dt * 0.05) Lag.start({ short: true }); // мелкие подвисания, пока он смотрит
      return;
    }
    this.cd -= dt;
    if (this.cd > 0 || !this.eligible()) return;
    this.checkT -= dt;
    if (this.checkT > 0) return;
    this.checkT = 15;
    if (Math.random() < 0.14) this.spawn();
  },
  // место: в кадре, у самого края, далеко от героя и не у огня
  spawn() {
    const g = Game, m = g.map, p = g.player;
    const x0 = Math.ceil(g.cam.x / TILE) + 1, y0 = Math.ceil(g.cam.y / TILE) + 2;
    const x1 = Math.floor((g.cam.x + W) / TILE) - 2, y1 = Math.floor((g.cam.y + H) / TILE) - 1;
    const cands = [];
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const d = Math.hypot(tx + 0.5 - p.x / TILE, ty + 0.5 - p.y / TILE);
      if (d < 8) continue;
      const id = tget(m, tx, ty), up = tget(m, tx, ty - 1);
      if (SOLID.has(id) || SOLID.has(up) || id === T.WATER) continue;
      const wx = tx * TILE + 8, wy = ty * TILE + 12;
      if (g.fires.some(f => dist(f.x, f.y, wx, wy) < 56) || g.npcs.some(n => dist(n.x, n.y, wx, wy) < 24)) continue;
      cands.push({ x: wx, y: wy, d });
    }
    if (!cands.length) return false;
    cands.sort((a, b) => b.d - a.d);
    const pick = cands[Math.floor(Math.random() * Math.min(6, cands.length))];
    this.active = { x: pick.x, y: pick.y, t: 0, life: 9 + Math.random() * 14, map: m.id, hideT: 0 };
    this.cd = 180 + Math.random() * 150; this.checkT = 15;
    return true;
  },
  vanish() {
    if (!this.active) return;
    if (Lag.enabled() && Math.random() < 0.7) Lag.start({ vanish: true }); // исчезает вместе со сбоем
    else this.active = null; // или просто пропадает между кадрами
  },
  addToList(list, c, camX, camY) {
    const a = this.active;
    if (a && !(a.hideT > 0)) list.push({ y: a.y, d: () => drawWatcherSil(c, a.x, a.y, camX, camY) });
    const gh = Lag.ghost; // на долю секунды — гораздо ближе
    if (gh) list.push({ y: gh.y, d: () => drawWatcherSil(c, gh.x, gh.y, camX, camY, 0.85) });
  },
  // поверх тьмы: еле заметный лиловый контур, чтобы в темноте угадывался силуэт
  drawRim(c, camX, camY) {
    const a = this.active;
    if (!a || a.hideT > 0) return;
    const sx = Math.round(a.x - 4 - camX), sy = Math.round(a.y - WATCHER_SPR.length - camY);
    c.globalAlpha = 0.22; c.fillStyle = '#3a1e5a';
    for (const [i, j] of WATCHER_EDGE) c.fillRect(sx + i, sy + j, 1, 1);
    c.globalAlpha = 1;
  },
  drawOnMap(u, m, cx, cy, t) {
    const a = this.active;
    if (!a || a.map !== m.id || Math.sin(t * 13) < -0.2) return;
    u.fillStyle = '#3a1e5a'; u.fillRect(cx(Math.floor(a.x / TILE)), cy(Math.floor(a.y / TILE)) - 1, 1, 2);
  },
};

// ---------- «лаг»: кадр замирает, потом рвётся полосами, героя может откинуть назад ----------
const Lag = {
  phase: null, t: 0, dur: 0, opts: null, hist: [], ghost: null, bands: null,
  enabled() { return FX.settings.glitch !== false; },
  start(opts = {}) {
    if (this.phase || Game.state !== 'play' || !this.enabled()) { if (opts.vanish) Watcher.active = null; return; }
    this.opts = opts; this.phase = 'freeze'; this.t = 0;
    this.dur = opts.short ? 0.12 + Math.random() * 0.2 : 0.45 + Math.random() * 0.7;
    if (!opts.short) Music.duck(-10, this.dur);
  },
  clearHistory() { this.hist.length = 0; },
  // вызывается в начале кадра игры; true — кадр заморожен, игра стоит
  update(dt) {
    if (!this.phase) {
      const p = Game.player, now = Game.time;
      if (p) { this.hist.push({ x: p.x, y: p.y, map: Game.map.id, t: now }); while (this.hist.length && now - this.hist[0].t > 1.2) this.hist.shift(); }
      return false;
    }
    this.t += dt;
    if (this.phase === 'freeze') {
      if (this.t >= this.dur) this.unfreeze();
      return true;
    }
    this.bands = null; // каждый кадр разрыва — новые полосы
    if (this.t >= this.dur) { this.phase = null; this.ghost = null; }
    return false;
  },
  unfreeze() {
    const g = Game, p = g.player, w = Watcher.active;
    this.phase = 'tear'; this.t = 0; this.dur = 0.12 + Math.random() * 0.16;
    if (this.opts.vanish && w) {
      if (Math.random() < 0.35) this.ghost = { x: p.x + (w.x - p.x) * 0.45, y: p.y + (w.y - p.y) * 0.45 }; // мелькнул ближе
      Watcher.active = null;
    }
    if (!this.opts.short && Math.random() < 0.5) { // «сервер» вернул героя на полсекунды назад
      const back = this.hist.find(h => g.time - h.t < 0.5);
      if (back && back.map === g.map.id && !boxSolid(g.map, back.x - 3, back.y - 2, back.x + 3, back.y + 2)) { p.x = back.x; p.y = back.y; }
    }
  },
  draw(u) {
    if (!this.phase) return;
    const t = Game.time;
    if (this.phase === 'freeze') {
      if (this.opts.short || this.t < 0.3) return;
      const x = W / 2, y = H - 30; // значок ожидания, как у онлайн-игры
      u.globalAlpha = 0.85;
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * Math.PI * 2, on = (Math.floor(this.t * 12) % 8) === k;
        u.fillStyle = on ? '#e8e4f0' : '#4a3f5c';
        u.fillRect(Math.round(x - 40 + Math.cos(a) * 3), Math.round(y + 2 + Math.sin(a) * 3), 1, 1);
      }
      drawText(u, 'ожидание сервера...', x - 33, y, 4, '#8a7f9a');
      u.globalAlpha = 1;
      return;
    }
    // разрыв кадра: смещённые полосы, цветные блоки, тёмные строки
    const sc = view.width / W;
    if (!this.bands) {
      this.bands = [];
      for (let i = 0; i < 3 + Math.floor(Math.random() * 4); i++) this.bands.push({ y: Math.random() * H, h: 2 + Math.random() * 12, dx: (Math.random() - 0.5) * 26 });
      this.blocks = [];
      for (let i = 0; i < 4; i++) this.blocks.push({ x: Math.random() * W, y: Math.random() * H, w: 4 + Math.random() * 30, h: 1 + Math.random() * 3, c: ['#c08cff', '#9cd1ff', '#ff5a5a', '#e8e4f0'][i] });
    }
    u.save(); u.setTransform(1, 0, 0, 1, 0, 0); u.imageSmoothingEnabled = false;
    for (const b of this.bands) { const y = Math.round(b.y * sc), h = Math.round(b.h * sc); u.drawImage(view, 0, y, view.width, h, Math.round(b.dx * sc), y, view.width, h); }
    u.globalAlpha = 0.35;
    for (const b of this.blocks) { u.fillStyle = b.c; u.fillRect(Math.round(b.x * sc), Math.round(b.y * sc), Math.round(b.w * sc), Math.round(b.h * sc)); }
    u.globalAlpha = 0.18; u.fillStyle = '#000000';
    for (let y = (Math.floor(t * 60) % 2); y < view.height; y += Math.round(2 * sc)) u.fillRect(0, y, view.width, Math.max(1, Math.round(sc / 2)));
    u.restore();
  },
};
