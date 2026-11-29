'use strict';
// ============================================================
// Закулисье (Уровень 0): одноразовая тайная локация
// Случайное место на лесных тропах без подсказок -> выбор «шагнуть/отойти» -> провал сквозь текстуры.
// Внутри: жёлтый лабиринт, гул ламп, Бледные ползуны и Улыбки. Выход один, второго шанса нет.
// ============================================================
Object.assign(T, { BR_FLOOR: 45, BR_WALL: 46, BR_EXIT: 47 });
SOLID.add(T.BR_WALL); OPAQUE.add(T.BR_WALL);
REGIONS.backrooms = { name: 'Закулисье · Уровень 0', ambient: 0.42, drain: 0.3 };

function buildBackroomsTiles() {
  const many = (n, fn, seed) => Array.from({ length: n }, (_, k) => tileCanvas(fn, seed + k * 101));
  TILESET[T.BR_FLOOR] = many(4, (x, r) => { // влажный ковёр
    px(x, '#9c8a48', 0, 0, 16, 16); speckle(x, r, '#8a783c', 22); speckle(x, r, '#b0a058', 10);
    if (r() < 0.25) { const i = Math.floor(r() * 10), j = Math.floor(r() * 10); px(x, '#7e6c36', i, j, 4 + Math.floor(r() * 3), 3); }
  }, 81);
  TILESET[T.BR_WALL] = many(2, (x, r) => { // жёлтые обои
    px(x, '#d6c46a', 0, 0, 16, 16);
    for (let i = 1; i < 16; i += 3) px(x, '#c8b45a', i, 0, 1, 13);
    for (let j = 2; j < 12; j += 4) for (let i = 0; i < 16; i += 6) px(x, '#e2d27a', i + (j % 8 ? 3 : 0), j, 1, 1);
    px(x, '#e8dc90', 0, 0, 16, 1); px(x, '#7a6a3a', 0, 13, 16, 2); px(x, '#5a4a2a', 0, 15, 16, 1);
    if (r() < 0.3) px(x, '#b8a44e', Math.floor(r() * 12), 4 + Math.floor(r() * 6), 3, 2);
  }, 82);
  TILESET[T.BR_EXIT] = [tileCanvas((x, r) => {
    px(x, '#9c8a48', 0, 0, 16, 16);
    px(x, '#3a2a18', 3, 1, 10, 15); px(x, '#6a5a3a', 4, 2, 8, 14); px(x, '#ffd84f', 10, 9, 1, 2);
    px(x, '#0d0b14', 4, 0, 8, 3); px(x, '#3c8a3f', 5, 0, 6, 2); px(x, '#e8e4f0', 7, 1, 3, 1); px(x, '#e8e4f0', 9, 0, 1, 1);
  }, 83)];
}

// ---------- лабиринт ----------
function genBackrooms(seed) {
  const m = newMap('backrooms', 56, 56, T.BR_FLOOR, T.BR_FLOOR), rng = mulberry32(seed);
  m.name = 'Закулисье';
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (x < 1 || y < 1 || x > m.w - 2 || y > m.h - 2) tset(m, x, y, T.BR_WALL);
  for (let y = 3; y < m.h - 2; y += 4) for (let x = 3; x < m.w - 2; x += 4) {
    const r = rng(), len = 2 + Math.floor(rng() * 4);
    if (r < 0.38) for (let i = 0; i < len; i++) tset(m, x + i, y, T.BR_WALL);
    else if (r < 0.74) for (let i = 0; i < len; i++) tset(m, x, y + i, T.BR_WALL);
    else if (r < 0.86) { tset(m, x, y, T.BR_WALL); if (rng() < 0.5) { tset(m, x + 1, y, T.BR_WALL); tset(m, x, y + 1, T.BR_WALL); tset(m, x + 1, y + 1, T.BR_WALL); } }
  }
  for (let y = 2; y <= 6; y++) for (let x = 2; x <= 6; x++) tset(m, x, y, T.BR_FLOOR); // место падения
  m.reach = floodReach(m, 4, 4);
  for (let i = 0; i < m.w * m.h; i++) if (!m.reach[i] && m.t[i] === T.BR_FLOOR) m.t[i] = T.BR_WALL; // замурованные карманы
  // выход — самая дальняя по пути клетка
  const distMap = new Int32Array(m.w * m.h).fill(-1), q = [[4, 4]]; distMap[4 * m.w + 4] = 0;
  let far = [4, 4];
  while (q.length) {
    const [x, y] = q.shift(), d = distMap[y * m.w + x];
    if (d > distMap[far[1] * m.w + far[0]]) far = [x, y];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, i = ny * m.w + nx;
      if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || distMap[i] >= 0 || SOLID.has(m.t[i])) continue;
      distMap[i] = d + 1; q.push([nx, ny]);
    }
  }
  tset(m, far[0], far[1], T.BR_EXIT);
  m.exit = { x: far[0], y: far[1] };
  // лампы дневного света: часть мерцает, часть перегорела (тёмные зоны)
  for (let y = 2; y < m.h - 1; y += 5) for (let x = 2; x < m.w - 1; x += 5) {
    if (SOLID.has(tget(m, x, y))) continue;
    const r = rng();
    m.lights.push({ x: x * 16 + 8, y: y * 16 + 8, r: 40, lamp: true, broken: r < 0.22, flicker: r >= 0.22 && r < 0.45 });
  }
  const dark = (x, y) => !m.lights.some(l => !l.broken && Math.hypot(l.x - (x * 16 + 8), l.y - (y * 16 + 8)) < 44);
  const away = (x, y) => Math.hypot(x - 4, y - 4) > 12;
  for (const p of pickTiles(m, rng, (x, y) => away(x, y), 7, 7)) m.spawns.push({ type: 'hound', level: 0, x: p.x, y: p.y });
  for (const p of pickTiles(m, rng, (x, y) => away(x, y) && dark(x, y), 6, 6)) m.spawns.push({ type: 'smiler', level: 0, x: p.x, y: p.y });
  for (const p of pickTiles(m, rng, (x, y) => Math.hypot(x - 4, y - 4) > 6, 7, 8)) m.objs.push({ kind: 'almond', id: 'al' + p.x + '_' + p.y, x: p.x, y: p.y });
  return m;
}

// ---------- случайное место на поверхности (без подсказок) ----------
function pickBackroomsSpot() {
  const m = Game.maps.over, cand = [];
  for (let y = 2; y < m.h - 2; y++) for (let x = 31; x < m.w - 2; x++) {
    const i = y * m.w + x;
    if (m.t[i] !== T.PATH || !m.reach[i]) continue;
    if (Math.hypot(x - 53, y - 10) < 6 || Math.hypot(x - 40, y - 37) < 5 || Math.hypot(x - 55, y - 6) < 4) continue; // не у костров и пещеры
    if (Math.hypot(x - GROVE.x, y - GROVE.y) < GROVE.r + 2) continue;
    cand.push({ x, y });
  }
  const s = cand[Math.floor(Math.random() * cand.length)] || { x: 40, y: 24 };
  return { x: s.x, y: s.y, state: 'hidden', seed: Math.floor(Math.random() * 1e9) };
}

// ---------- выбор и катсцена провала ----------
const Backrooms = {
  t: 0, cur: 1, lastHover: null,
  offer() {
    Game.state = 'choice'; this.cur = 1; this.armed = -1;
    Sfx.play('immune'); FX.addTrauma(0.2);
  },
  updateChoice() {
    this.cur = menuNav(this.cur, 2);
    const o = { menuCur: this.cur, lastHover: this.lastHover, twice: this.armed }, clicked = menuMouse(o, 2);
    this.cur = o.menuCur; this.lastHover = o.lastHover; this.armed = o.twice;
    if (!tap('confirm') && !clicked && !tap('back')) return;
    if (tap('back') || this.cur === 1) { // отказ — второго шанса не будет
      Game.flags.backrooms.state = 'declined'; Game.state = 'play'; Game.saveGame();
      Sfx.play('select'); return;
    }
    Game.flags.backrooms.state = 'falling'; Game.state = 'noclip'; this.t = 0;
    Sfx.play('flash'); Music.duck(-18, 3);
  },
  drawChoice(u) {
    u.fillStyle = 'rgba(5,3,10,0.55)'; u.fillRect(0, 0, W, H);
    panel(u, 30, 52, W - 60, 82, '#9c8a48', 'rgba(13,11,20,0.94)');
    const lines = ['Под ногами что-то не так. Трава будто нарисована...', 'а сквозь неё видна жёлтая пустота и слышен гул.', 'Такое случается лишь однажды.'];
    lines.forEach((l, i) => drawText(u, l, W / 2, 60 + i * 9, 5, i === 2 ? '#d6c46a' : '#e8e4f0', 'center'));
    drawMenu(u, [{ label: 'Шагнуть вниз' }, { label: 'Отойти' }], this.cur, W / 2, 98, 6, 13);
    if (TouchUI.enabled) drawText(u, 'Выбор навсегда: коснись дважды', W / 2, 139, 5, '#8a7f9a', 'center');
  },
  updateNoclip(dt) {
    this.t += dt;
    FX.addTrauma(dt * 0.6);
    if (this.t > 0.2 && this.t < 2.2 && Math.random() < 0.15) Sfx.play('immune');
    if (this.t >= 3.2) this.enter();
  },
  // глитч поверх кадра: смещённые полосы, «отсутствующая текстура», герой проваливается
  drawNoclip(c, camX, camY) {
    const t = this.t, p = Game.player, x = Math.round(p.x - camX), y = Math.round(p.y - camY);
    const r = Math.min(40, t * 26);
    for (let j = -r; j <= r; j += 4) for (let i = -r; i <= r; i += 4) {
      if (i * i + j * j > r * r) continue;
      c.fillStyle = ((i + j) / 4 & 1) ? '#ff00ff' : '#000000'; c.fillRect(x + i, y + j, 4, 4);
    }
    if (t < 2.2) { // герой уходит в пол
      const sink = Math.min(16, Math.max(0, (t - 0.8) * 14)), s = SPR.heroLooks[p.look()][p.dir][0];
      c.save(); c.beginPath(); c.rect(x - 10, y - 20, 20, 21); c.clip(); c.drawImage(s.img, x - 8, y - 14 + sink); c.restore();
    }
    for (let k = 0; k < 6 + t * 6; k++) { // разрывы кадра
      const sy = Math.floor(Math.random() * H), h = 1 + Math.floor(Math.random() * 6), off = Math.round((Math.random() - 0.5) * 30 * t);
      c.drawImage(buf, 0, sy, W, h, off, sy, W, h);
    }
    if (t > 2.2) { c.fillStyle = `rgba(0,0,0,${Math.min(1, (t - 2.2) * 1.5)})`; c.fillRect(0, 0, W, H); }
    if (t > 2.6) { c.fillStyle = 'rgba(214,196,106,0.25)'; for (let k = 0; k < 40; k++) c.fillRect(Math.floor(Math.random() * W), Math.floor(Math.random() * H), 1, 6); }
  },
  enter() {
    const g = Game, b = g.flags.backrooms;
    b.state = 'inside';
    g.maps.backrooms = genBackrooms(b.seed);
    g.player.hidden = false;
    g.enterMap('backrooms', 4 * TILE + 8, 4 * TILE + 12);
    g.state = 'play'; g.fade = 1; FX.addTrauma(0.6); Sfx.play('slam');
    g.toast('Ты провалил{ся|ась} сквозь реальность. Найди выход.', '#d6c46a');
    g.hint('backrooms', 'Здесь можно побыть лишь однажды. Ищи дверь с зелёной табличкой. Улыбки боятся света.');
  },
  exit() {
    const g = Game, b = g.flags.backrooms, p = g.player;
    b.state = 'done';
    const it = fixedItem('backrooms_tag');
    if (p.inventory.length < BAG_SIZE) p.inventory.push(it); else p.equipped.amulet ? p.inventory.push(it) : (p.equipped.amulet = it);
    p.recalc(); g.gainXp(150);
    g.enterMap('over', b.x * TILE + 8, b.y * TILE + 12);
    delete g.maps.backrooms;
    Sfx.play('quest'); Music.duck(-10, 1.5); FX.screenFlash(0.5, '#d6c46a');
    g.toast('Ты выбрал{ся|ась} из Закулисья. Проход исчез навсегда.', '#d6c46a');
    g.toast('Получено: Бирка Закулисья (+150 XP)', RAR.legendary.color);
    g.saveGame();
  },
  lost() { // смерть или выход из игры внутри — Закулисье потеряно
    const g = Game; g.flags.backrooms.state = 'done'; delete g.maps.backrooms;
  },
};

// ---------- обитатели ----------
function updateBackroomsEnemy(e, dt) {
  const g = Game, p = g.player, m = g.map;
  e.flash -= dt; e.contactCd -= dt; e.anim += dt; e.exposed -= dt;
  const k = Math.exp(-9 * dt); e.kbx *= k; e.kby *= k;
  if (e.stun > 0) { e.stun -= dt; moveBox(m, e, e.kbx * dt, e.kby * dt, !!e.def.ghost); return; }
  const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, sp = e.def.speed;
  let vx = 0, vy = 0;
  if (e.type === 'hound') { // Бледный ползун: замечает и бросается
    if (!e.aggro && d < 150 && losClear(m, e.x, e.y - 4, p.x, p.cy)) { e.aggro = true; Sfx.play('hurt'); FX.text(e.x, e.y - 18, '!', '#ff5a5a'); }
    if (e.aggro && d > 300) e.aggro = false;
    e.atkT -= dt;
    if (e.state === 'wind') { e.t -= dt; if (e.t <= 0) { e.state = 'lunge'; e.t = 0.25; Sfx.play('dash'); } }
    else if (e.state === 'lunge') { e.t -= dt; vx = e.lx * 220; vy = e.ly * 220; if (e.t <= 0) { e.state = 'chase'; e.atkT = rand(1.4, 2); } }
    else if (e.aggro) { vx = ux * sp; vy = uy * sp; if (d < 55 && e.atkT <= 0) { e.state = 'wind'; e.t = 0.28; e.lx = ux; e.ly = uy; } }
    else { e.t -= dt; if (e.t <= 0) { e.t = rand(1, 2.5); const a = Math.random() * Math.PI * 2; e.wx = Math.cos(a); e.wy = Math.sin(a); } vx = (e.wx || 0) * sp * 0.3; vy = (e.wy || 0) * sp * 0.3; }
  } else if (e.type === 'smiler') { // Улыбка: подкрадывается в темноте, боится света
    const lit = d < p.lightRadius() * 0.55 && p.light > 0;
    if (d < 170) e.aggro = true;
    if (e.aggro) { if (lit) { vx = -ux * sp * 0.6; vy = -uy * sp * 0.6; } else { vx = ux * sp; vy = uy * sp; } }
    else { vx = Math.cos(e.anim * 0.5) * 8; vy = Math.sin(e.anim * 0.7) * 6; }
  }
  moveBox(m, e, (vx + e.kbx) * dt, (vy + e.kby) * dt, !!e.def.ghost);
  if (d < e.r + 6 && e.contactCd <= 0) {
    if (hurtPlayer(e.atk, e.x, e.y, { mult: e.state === 'lunge' ? 1.4 : 1, drain: e.type === 'smiler' ? 25 : 0 })) e.contactCd = 0.9;
  }
}
function drawBackroomsEnemy(ctx, e, camX, camY) {
  const X = Math.round(e.x - camX), Y = Math.round(e.y - camY), white = e.flash > 0 || (e.state === 'wind' && Math.floor(e.t * 18) % 2 === 0);
  if (e.type === 'smiler') { // тело видно только при свете
    if (!shadowVulnerable(e)) return;
    ctx.globalAlpha = 0.85; ctx.fillStyle = white ? '#ffffff' : '#0d0b14';
    for (let j = 0; j < 14; j++) { const w = 6 - Math.abs(j - 6) * 0.5; ctx.fillRect(X - Math.round(w), Y - 16 + j, Math.round(w) * 2, 1); }
    ctx.globalAlpha = 1; return;
  }
  const art = monArt('hound');
  if (art) { // Бледный ползун из Blender
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(X - 10, Y, 20, 2);
    drawMonFrame(ctx, art, e.anim * (e.aggro ? 12 : 5), e.x, e.y, camX, camY, { white, flip: (e.lx || 1) < 0 });
    return;
  }
  // Бледный ползун: длинное бледное тело на четырёх тонких конечностях
  const t = e.anim, step = Math.sin(t * (e.aggro ? 16 : 6)), f = (e.lx || 1) < 0 ? -1 : 1;
  const C = c => (white ? '#ffffff' : c);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(X - 9, Y, 18, 2);
  for (const [lx, ph] of [[-7, 1], [-3, -1], [3, 1], [7, -1]]) {
    ctx.fillStyle = C('#8a8278'); ctx.fillRect(X + lx, Y - 5 + Math.round(step * ph), 1, 5 - Math.round(step * ph));
    ctx.fillRect(X + lx - 1, Y - 1, 2, 1);
  }
  ctx.fillStyle = C('#0d0b14'); ctx.fillRect(X - 9, Y - 9, 16, 5);
  ctx.fillStyle = C('#d8d0c0'); ctx.fillRect(X - 8, Y - 8, 14, 3); ctx.fillStyle = C('#e8e2d6'); ctx.fillRect(X - 8, Y - 8, 14, 1);
  const hx = X + (f > 0 ? 6 : -11);
  ctx.fillStyle = C('#0d0b14'); ctx.fillRect(hx - 1, Y - 13, 7, 7);
  ctx.fillStyle = C('#d8d0c0'); ctx.fillRect(hx, Y - 12, 5, 5);
  ctx.fillStyle = '#0d0b14'; ctx.fillRect(hx + 1, Y - 11, 1, 2); ctx.fillRect(hx + 3, Y - 11, 1, 2); ctx.fillRect(hx + 1, Y - 8, 3, 1);
  if (e.hp < e.maxHp) { ctx.fillStyle = PAL['0']; ctx.fillRect(X - 7, Y - 17, 14, 3); ctx.fillStyle = '#d13c3c'; ctx.fillRect(X - 6, Y - 16, Math.max(0, Math.round(12 * e.hp / e.maxHp)), 1); }
}
function drawBackroomsGlow(ctx, e, camX, camY) {
  if (e.type !== 'smiler') return;
  const X = Math.round(e.x - camX), Y = Math.round(e.y - 10 + Math.sin(e.anim * 2) * 1.5 - camY);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(X - 4, Y - 4, 2, 2); ctx.fillRect(X + 2, Y - 4, 2, 2);
  for (let i = -5; i <= 5; i++) ctx.fillRect(X + i, Y + 2 + Math.round((25 - i * i) / 12), 1, 1); // широкая улыбка
  for (let i = -4; i <= 4; i += 2) ctx.fillRect(X + i, Y + 2 + Math.round((25 - i * i) / 12) - 1, 1, 1);
}
// лампы дневного света видны поверх полумрака
function drawLamps(ctx, m, camX, camY, t) {
  for (const l of m.lights) {
    if (!l.lamp) continue;
    const x = Math.round(l.x - camX), y = Math.round(l.y - camY);
    if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue;
    const on = !l.broken && !(l.flicker && Math.sin(t * 23 + l.x) > 0.75);
    ctx.fillStyle = PAL['0']; ctx.fillRect(x - 6, y - 2, 12, 4);
    ctx.fillStyle = on ? '#fffbe0' : '#4a4630'; ctx.fillRect(x - 5, y - 1, 10, 2);
  }
}
function drawAlmond(ctx, a, camX, camY, t) {
  const x = Math.round(a.x - camX), y = Math.round(a.y - camY) - Math.round(Math.sin(t * 3 + a.x) * 1.5);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - 3, Math.round(a.y - camY), 6, 1);
  ctx.fillStyle = PAL['0']; ctx.fillRect(x - 3, y - 9, 6, 9); ctx.fillRect(x - 1, y - 11, 2, 2);
  ctx.fillStyle = '#f2e8c8'; ctx.fillRect(x - 2, y - 8, 4, 7); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 2, y - 8, 1, 4);
  ctx.fillStyle = '#4f7fd1'; ctx.fillRect(x - 2, y - 5, 4, 2);
}
