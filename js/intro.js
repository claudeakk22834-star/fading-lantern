'use strict';
// ============================================================
// Вступительная катсцена: ночная трасса -> авария -> трещина пустоты -> древний город
// Рисуется процедурно в буфер 320x180, подписи — в UI-слое. [E]/[Esc] — пропустить.
// ============================================================
const INTRO_LEN = 21.2;
const INTRO_CAPTIONS = [
  [0.6, 4.6, 'Ночь. Пустая трасса. До дома ещё час...'],
  [5.0, 7.5, 'Что это на дороге?!'],
  [9.0, 12.0, 'Я жив{|а}... А вот от машины почти ничего не осталось.'],
  [12.5, 15.5, 'В воздухе раскрылась трещина. Пустота тянет меня внутрь!'],
  [17.6, 20.8, 'Я очнул{ся|ась} в другом мире. Передо мной был древний город.'],
];
const Intro = {
  t: 0, dist: 0, parts: [], crashed: false, sucked: false,
  start() {
    Object.assign(this, { t: 0, dist: 0, parts: [], crashed: false, sucked: false, flashed: false });
    Game.state = 'intro'; FX.reset();
  },
  finish() { Game.newGame(); Game.arrivalT = 2.5; },
  speed() { const t = this.t; return t < 5 ? 1 : t < 7.6 ? Math.max(0.15, 1 - (t - 5) / 2.4) : 0; },
  update(dt) {
    if (tap('use') || tap('pause') || tap('confirm')) return this.finish();
    this.t += dt; const t = this.t;
    this.dist += this.speed() * 170 * dt;
    if (t >= 7.6 && !this.crashed) { this.crashed = true; Sfx.play('slam'); Sfx.play('boss'); Sfx.play('death'); FX.addTrauma(1); FX.screenFlash(1, '#ffffff'); Music.duck(-18, 2.5); }
    if (t >= 12.2 && t < 12.3 && !this.riftSfx) { this.riftSfx = true; Sfx.play('shield'); }
    if (t >= 15.6 && !this.sucked) { this.sucked = true; Sfx.play('flash'); }
    if (t >= 17 && !this.flashed) { this.flashed = true; FX.screenFlash(1, '#ffffff'); }
    // частицы: дым, искры, втягивание в трещину
    if (t > 8 && t < 12.2 && Math.random() < 0.6) this.parts.push({ x: 176 + rand(-4, 4), y: 132, vx: rand(-6, 6), vy: rand(-22, -12), life: 1.6, max: 1.6, c: pick(['#4a4858', '#6a6878', '#2a2238']) });
    if (t > 12.2 && t < 16.5) for (let i = 0; i < 3; i++) { const a = Math.random() * Math.PI * 2, r = rand(40, 90); this.parts.push({ x: 210 + Math.cos(a) * r, y: 120 + Math.sin(a) * r, tx: 210, ty: 120, life: 1, max: 1, c: pick(['#c08cff', '#7a3cc9', '#e8e4f0']) }); }
    for (const p of this.parts) {
      p.life -= dt;
      if (p.tx !== undefined) { p.x += (p.tx - p.x) * dt * 2.2; p.y += (p.ty - p.y) * dt * 2.2; } else { p.x += p.vx * dt; p.y += p.vy * dt; }
    }
    this.parts = this.parts.filter(p => p.life > 0);
    FX.update(dt, dt);
    if (t >= INTRO_LEN) this.finish();
  },
  // ---------- рисование ----------
  draw(c) {
    const t = this.t;
    if (t < 17.2) this.drawNight(c, t); else this.drawDawn(c, t);
    if (t > 15.6 && t < 17.2) this.drawVortex(c, t);
    if (FX.flash > 0) { c.globalAlpha = clamp(FX.flash, 0, 1); c.fillStyle = FX.flashColor; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  },
  drawNight(c, t) {
    const sx = FX.shakeX, sy = FX.shakeY;
    for (let y = 0; y < 132; y++) { c.fillStyle = y < 40 ? '#0c0920' : y < 80 ? '#120d28' : y < 110 ? '#181236' : '#20163e'; c.fillRect(0, y, W, 1); }
    for (let i = 0; i < 40; i++) { c.fillStyle = i % 3 ? '#4a3f5c' : '#e8e4f0'; c.fillRect((i * 73) % W, (i * 37) % 100, 1, 1); }
    c.fillStyle = '#e8e4f0'; pixelCircle(c, 262, 30, 9); c.fillStyle = '#c9c4d6'; c.fillRect(258, 27, 3, 2); c.fillRect(264, 33, 2, 2);
    const off = this.dist;
    // далёкие холмы и лес (параллакс)
    c.fillStyle = '#0c0a18';
    for (let x = 0; x < W; x++) { const h = 18 + Math.sin((x + off * 0.1) * 0.03) * 8 + Math.sin((x + off * 0.1) * 0.07) * 4; c.fillRect(x + sx, 132 - h + sy, 1, h); }
    for (let i = -1; i < 12; i++) {
      const x = Math.round(i * 34 - (off * 0.6) % 34) + sx;
      c.fillStyle = '#081210';
      for (let j = 0; j < 22; j++) { const w = Math.round((22 - j) * 0.35); c.fillRect(x - w, 131 - j + sy, w * 2 + 1, 1); }
    }
    // дорога
    c.fillStyle = '#1a1a22'; c.fillRect(0, 132 + sy, W, 30); c.fillStyle = '#3a3a48'; c.fillRect(0, 132 + sy, W, 1);
    c.fillStyle = '#d8c060';
    for (let x = -24; x < W + 24; x += 24) c.fillRect(Math.round(x - off % 24) + sx, 146 + sy, 12, 1);
    c.fillStyle = '#10180f'; c.fillRect(0, 162 + sy, W, 18);
    for (let i = -1; i < 8; i++) { const x = Math.round(i * 52 - off % 52) + sx; c.fillStyle = '#2a2238'; c.fillRect(x, 112 + sy, 2, 20); c.fillStyle = '#8a7f9a'; c.fillRect(x - 3, 112 + sy, 8, 1); }
    // трещина на дороге впереди
    if (t > 4.8 && t < 8.4) {
      const cx = Math.round(330 - (this.dist - this.crackAt()) ) + sx, hgt = 26;
      for (let j = 0; j < hgt; j++) { const jx = cx + Math.round(Math.sin(j * 1.7) * 2); c.fillStyle = j % 3 ? '#c08cff' : '#e8e4f0'; c.fillRect(jx - 1, 140 - j + sy, 3, 1); c.fillStyle = '#05030a'; c.fillRect(jx, 140 - j + sy, 1, 1); }
    }
    if (t < 7.6) {
      if (t > 5) { c.fillStyle = '#0d0b14'; c.fillRect(40 + sx, 141 + sy, Math.round((t - 5) * 25), 1); } // тормозной след
      this.drawCar(c, 70 + sx, 128 + sy, t, false);
    } else {
      this.drawCar(c, 150 + sx, 128 + sy, t, true);
      // герой: лежит, потом встаёт и уходит к трещине
      const hero = SPR.heroModern;
      if (t < 9.6) { c.save(); c.translate(Math.round(122 + sx), Math.round(150 + sy)); c.rotate(-Math.PI / 2); c.drawImage(hero.right[0].img, -8, -14); c.restore(); }
      else {
        const k = clamp((t - 12.6) / 3, 0, 1), hx = 120 + k * 86, frame = k > 0 && k < 1 ? Math.floor(t * 8) % 2 : 0;
        if (t < 15.8) { c.globalAlpha = 1 - clamp((t - 15.2) / 0.6, 0, 1); drawSprite(c, hero.right[frame], hx, 152, -sx, -sy); c.globalAlpha = 1; }
      }
    }
    if (t > 12.2) this.drawRift(c, t, sx, sy);
    for (const p of this.parts) { c.globalAlpha = clamp(p.life / p.max * 1.5, 0, 1); c.fillStyle = p.c; c.fillRect(Math.round(p.x + sx), Math.round(p.y + sy), 1, 1); }
    c.globalAlpha = 1;
  },
  crackAt() { return 852; }, // трещина оказывается у капота ровно в момент удара
  drawCar(c, x, y, t, wrecked) {
    const R = (dx, dy, w, h, col) => { c.fillStyle = col; c.fillRect(x + dx, y + dy, w, h); };
    if (!wrecked) { // свет фар
      c.fillStyle = 'rgba(255,244,176,0.12)';
      for (let i = 0; i < 70; i++) c.fillRect(x + 48 + i, y + 6 - Math.round(i * 0.18), 1, 4 + Math.round(i * 0.36));
    }
    if (wrecked) { // смятая машина
      R(4, 4, 34, 11, PAL['0']); R(5, 5, 32, 9, PAL['f']); R(10, 0, 16, 6, PAL['0']); R(11, 1, 14, 4, '#2a3048');
      R(30, 2, 10, 6, PAL['0']); R(31, 3, 8, 4, PAL['5']);
      R(8, 14, 6, 4, PAL['0']); R(28, 14, 6, 4, PAL['0']);
      drawFire(c, x + 34, y + 4, t, 0.45, true);
      return;
    }
    R(0, 6, 48, 10, PAL['0']); R(1, 7, 46, 8, PAL['g']); R(1, 7, 46, 2, '#ff6a5a'); R(1, 13, 46, 2, PAL['f']);
    R(10, 0, 26, 8, PAL['0']); R(11, 1, 24, 6, PAL['g']); R(13, 2, 9, 4, '#2a3048'); R(24, 2, 9, 4, '#2a3048'); R(13, 2, 3, 1, '#9cd1ff'); R(24, 2, 3, 1, '#9cd1ff');
    R(45, 8, 3, 3, PAL['j']); R(0, 8, 2, 3, PAL['g']);
    for (const wx of [10, 38]) {
      c.fillStyle = PAL['0']; pixelCircle(c, x + wx, y + 16, 4); c.fillStyle = PAL['n']; c.fillRect(x + wx - 1, y + 15, 2, 2);
      const a = this.dist * 0.2; c.fillStyle = PAL['3']; c.fillRect(Math.round(x + wx + Math.cos(a) * 2), Math.round(y + 16 + Math.sin(a) * 2), 1, 1);
    }
  },
  drawRift(c, t, sx, sy) {
    const k = clamp((t - 12.2) / 1.6, 0, 1), hgt = Math.round(64 * k), cx = 210 + sx, cy = 120 + sy;
    for (let j = -hgt / 2; j < hgt / 2; j++) {
      const w = Math.max(1, Math.round((1 - Math.abs(j) / (hgt / 2 + 1)) * 7 * k)), jx = cx + Math.round(Math.sin(j * 0.9 + t * 4) * 2);
      c.fillStyle = '#7a3cc9'; c.fillRect(jx - w - 2, cy + j, w * 2 + 4, 1);
      c.fillStyle = '#c08cff'; c.fillRect(jx - w - 1, cy + j, w * 2 + 2, 1);
      c.fillStyle = '#05030a'; c.fillRect(jx - w + 1, cy + j, Math.max(1, w * 2 - 2), 1);
    }
    c.fillStyle = '#ffffff'; if (Math.random() < 0.5) c.fillRect(cx + rand(-6, 6), cy + rand(-hgt / 2, hgt / 2), 1, 1);
  },
  drawVortex(c, t) {
    const k = (t - 15.6) / 1.6;
    c.fillStyle = `rgba(5,3,10,${clamp(k * 1.2, 0, 0.9)})`; c.fillRect(0, 0, W, H);
    for (let r = 4; r < 200; r += 6) {
      c.fillStyle = ['#3a1e5a', '#7a3cc9', '#c08cff'][(r / 6 | 0) % 3];
      for (let a = 0; a < Math.PI * 2; a += 0.12) { const aa = a + t * (3 - r * 0.01) + r * 0.05; c.fillRect(Math.round(160 + Math.cos(aa) * r * (1 - k * 0.6)), Math.round(90 + Math.sin(aa) * r * 0.7 * (1 - k * 0.6)), 1, 1); }
    }
  },
  drawDawn(c, t) {
    const bands = ['#2a1c46', '#5a2a5a', '#a8445a', '#e07050', '#f0a060', '#ffd08a'];
    for (let y = 0; y < H; y++) { c.fillStyle = bands[Math.min(bands.length - 1, Math.floor(y / 22))]; c.fillRect(0, y, W, 1); }
    c.fillStyle = '#fff4b0'; pixelCircle(c, 160, 128, 18);
    // холм и силуэт древнего города: стены, башни с конусами, замок с флагом
    c.fillStyle = '#1a1020';
    for (let x = 0; x < W; x++) { const h = 40 + Math.sin(x * 0.012) * 10; c.fillRect(x, H - h, 1, h); }
    c.fillStyle = '#120a18';
    c.fillRect(70, 112, 180, 26);
    for (let x = 70; x < 250; x += 8) c.fillRect(x, 108, 5, 4);
    for (const [tx, th] of [[66, 44], [118, 36], [196, 36], [246, 44]]) {
      c.fillRect(tx, 136 - th, 12, th);
      for (let j = 0; j < 10; j++) c.fillRect(tx + 6 - Math.round((j + 1) * 0.7), 136 - th - 10 + j, Math.round((j + 1) * 1.4), 1); // конусная крыша
    }
    c.fillRect(140, 70, 40, 50); for (let x = 140; x < 180; x += 8) c.fillRect(x, 66, 5, 4);
    c.fillRect(158, 50, 4, 20); c.fillStyle = '#d13c3c'; c.fillRect(162, 50 + Math.round(Math.sin(t * 4)), 10, 5);
    c.fillStyle = '#ffd84f'; for (const [wx, wy] of [[148, 84], [168, 84], [158, 98], [92, 120], [222, 120]]) c.fillRect(wx, wy, 2, 3);
    for (let i = 0; i < 4; i++) { const bx = (t * 22 + i * 60) % 360 - 20, by = 40 + i * 9 + Math.sin(t * 3 + i) * 3; c.fillStyle = '#1a1020'; c.fillRect(Math.round(bx), Math.round(by), 3, 1); c.fillRect(Math.round(bx) + 1, Math.round(by) - 1, 1, 1); }
  },
  drawUI(u) {
    const t = this.t;
    for (const [a, b, text] of INTRO_CAPTIONS) {
      if (t < a || t > b) continue;
      u.globalAlpha = clamp(Math.min(t - a, b - t) * 3, 0, 1);
      const lines = wrapText(u, text, 260, 6);
      panel(u, 20, 12, W - 40, 14 + (lines.length - 1) * 9, '#4a3f5c', 'rgba(5,3,10,0.85)'); // подписи сверху, не закрывают героя
      lines.forEach((l, i) => drawText(u, l, W / 2, 16 + i * 9, 6, '#e8e4f0', 'center'));
      u.globalAlpha = 1;
    }
    drawText(u, '[E] пропустить', W - 4, H - 8, 4, '#8a7f9a', 'right');
  },
};
// эффект закрывающейся трещины на месте прибытия героя в город
function drawArrival(c, camX, camY, t) {
  const p = Game.player, k = clamp(Game.arrivalT / 2.5, 0, 1), hgt = Math.round(40 * k);
  const cx = Math.round(p.x + 14 - camX), cy = Math.round(p.y - 14 - camY);
  for (let j = -hgt / 2; j < hgt / 2; j++) {
    const w = Math.max(1, Math.round((1 - Math.abs(j) / (hgt / 2 + 1)) * 5 * k)), jx = cx + Math.round(Math.sin(j * 0.9 + t * 4) * 2);
    c.fillStyle = '#c08cff'; c.fillRect(jx - w - 1, cy + j, w * 2 + 2, 1); c.fillStyle = '#05030a'; c.fillRect(jx - w + 1, cy + j, Math.max(1, w * 2 - 2), 1);
  }
}
