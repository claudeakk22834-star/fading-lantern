'use strict';
// ============================================================
// Король Затмения: три фазы, Обелиски Тьмы, процедурная модель
// Фаза 1 — ближний бой и рывки; фаза 2 (<60%) — обелиски делают его неуязвимым;
// фаза 3 (<25%) — ярость, новые обелиски, аура пожирает свет героя
// ============================================================
const KING_ARENA = { x: 53 * TILE + 8, y: 22 * TILE + 12, rx: 6 * TILE, ry: 6 * TILE };

function setupKing(e) {
  Object.assign(e, { phase: 1, state: 'idle', t: 1.6, face: 1, obelisksUp: false, swingA: 0, swingP: 0, combo: 0, novaQ: 0, trailT: 0, ldx: 1, ldy: 0, bodyOff: 16 });
}
const kingFast = e => (e.phase === 3 ? 0.65 : e.phase === 2 ? 0.85 : 1);

function enterKingPhase(e, n) {
  const g = Game;
  e.phase = n; e.state = 'recover'; e.t = 1.2;
  FX.addTrauma(0.8); FX.screenFlash(0.45, '#c08cff'); Sfx.play('boss'); Music.duck(-10, 1);
  g.toast(n === 2 ? 'Король призывает Обелиски Тьмы!' : 'Король в ярости! Тьма сгущается', '#c08cff');
  g.showBanner(n === 2 ? 'Обелиски Тьмы' : 'Ярость Короля');
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 - Math.PI / 2 + (n === 3 ? Math.PI / 3 : 0);
    const o = makeEnemy('obelisk', 12, KING_ARENA.x + Math.cos(a) * 72, KING_ARENA.y + Math.sin(a) * 56);
    o.aggro = true; o.atkT = 1 + i * 0.8; o.bodyOff = 12; g.enemies.push(o);
    FX.burst(o.x, o.y - 12, 20, ['#3a1e5a', '#c08cff', '#0d0b14'], 70, 0.7);
  }
  e.obelisksUp = true;
  g.hint('obelisk', 'Пока стоят Обелиски Тьмы, Король неуязвим. Разбей их при ярком свете или после Вспышки [L]!');
}

function startKingAttack(e, d) {
  const g = Game, p = g.player, f = kingFast(e);
  const pool = d < 50 ? ['slash', 'slash', 'nova', 'rain'] : ['dash', 'rain', 'nova', 'dash'];
  if (e.phase >= 2) pool.push('rain');
  const kind = pick(pool), a = Math.atan2(p.y - e.y, p.x - e.x);
  if (kind === 'slash') {
    e.state = 'slashWind'; e.t = 0.55 * f; e.swingA = a; e.combo = e.phase === 3 ? 1 : 0;
    g.telegraphs.push({ kind: 'cone', x: e.x, y: e.y - 4, a, spread: 0.95, r: 48, t: e.t, max: e.t, atk: e.atk * 1.5 });
  } else if (kind === 'dash') {
    e.state = 'dashWind'; e.t = 0.55 * f; e.ldx = Math.cos(a); e.ldy = Math.sin(a);
  } else if (kind === 'nova') {
    e.state = 'cast'; e.t = 0.6 * f;
  } else {
    for (let i = 0; i < 3 + e.phase; i++) {
      const tt = 0.9 + i * 0.15;
      g.telegraphs.push({ x: p.x + (i ? rand(-40, 40) : 0), y: p.y + (i ? rand(-30, 30) : 0), r: 15, t: tt, max: tt, atk: e.atk * 1.2 });
    }
    e.state = 'recover'; e.t = 0.9 * f; Sfx.play('boss');
  }
}
function kingNova(e, offset) {
  const n = 14 + e.phase * 4;
  for (let i = 0; i < n; i++) {
    const a = (i + offset) / n * Math.PI * 2;
    Game.projs.push({ x: e.x, y: e.y - 16, vx: Math.cos(a) * 75, vy: Math.sin(a) * 75, r: 3, owner: 'enemy', kind: 'orb', atk: e.atk * 0.75, life: 4 });
  }
  Sfx.play('shoot'); FX.addTrauma(0.2);
}

function updateKing(e, dt) {
  const g = Game, p = g.player, m = g.map;
  e.flash -= dt; e.anim += dt; e.contactCd -= dt;
  const ratio = e.hp / e.maxHp;
  if (e.phase === 1 && ratio < 0.6) enterKingPhase(e, 2);
  else if (e.phase === 2 && ratio < 0.25) enterKingPhase(e, 3);
  const up = g.enemies.some(o => o.type === 'obelisk' && !o.dead);
  if (e.obelisksUp && !up) {
    e.stun = 3; e.state = 'idle'; e.t = 1;
    FX.feedback('large', e.x, e.y - 16, ['#fff4b0', '#c08cff', '#ffffff']); Sfx.play('shield');
    g.toast('Обелиски пали, Король уязвим!', '#fff4b0'); FX.text(e.x, e.y - 46, 'УЯЗВИМ!', '#fff4b0', true);
  }
  e.obelisksUp = up;
  if (e.novaQ > 0) { e.novaQ -= dt; if (e.novaQ <= 0) kingNova(e, 0.5); }
  if (e.phase >= 2 && dist(p.x, p.y, e.x, e.y) < 110) p.light = Math.max(0, p.light - (e.phase === 3 ? 5 : 2.5) * p.lightResist() * dt); // аура пожирает свет
  if (e.stun > 0) { e.stun -= dt; return; }
  const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, f = kingFast(e);
  if (e.state !== 'dash' && e.state !== 'slash') e.face = dx < 0 ? -1 : 1;
  switch (e.state) {
    case 'idle': {
      const sp = e.def.speed * (e.phase === 3 ? 1.3 : 1);
      if (d > 36) moveBox(m, e, dx / d * sp * dt, dy / d * sp * dt);
      e.t -= dt; if (e.t <= 0) startKingAttack(e, d);
      break;
    }
    case 'slashWind': e.t -= dt; if (e.t <= 0) { e.state = 'slash'; e.t = 0.2; Sfx.play('swing'); Sfx.play('slam'); FX.addTrauma(0.3); } break;
    case 'slash':
      e.t -= dt; e.swingP = clamp(1 - e.t / 0.2, 0, 1);
      if (e.t <= 0) {
        if (e.combo > 0) { // в ярости бьёт дважды
          e.combo--; const a = Math.atan2(p.y - e.y, p.x - e.x);
          e.state = 'slashWind'; e.t = 0.35; e.swingA = a;
          g.telegraphs.push({ kind: 'cone', x: e.x, y: e.y - 4, a, spread: 0.95, r: 48, t: 0.35, max: 0.35, atk: e.atk * 1.5 });
        } else { e.state = 'recover'; e.t = 0.5 * f; }
      }
      break;
    case 'dashWind': e.t -= dt; if (e.t <= 0) { e.state = 'dash'; e.t = 0.38; Sfx.play('dash'); } break;
    case 'dash': {
      e.t -= dt; const r = moveBox(m, e, e.ldx * 250 * dt, e.ldy * 250 * dt);
      e.trailT -= dt;
      if (e.trailT <= 0) { e.trailT = 0.07; g.projs.push({ x: e.x, y: e.y - 8, vx: rand(-8, 8), vy: rand(-8, 8), r: 3, owner: 'enemy', kind: 'orb', atk: e.atk * 0.6, life: 1.4 }); }
      if (e.t <= 0 || r.hitX || r.hitY) { e.state = 'recover'; e.t = 0.6 * f; FX.addTrauma(0.25); }
      break;
    }
    case 'cast': e.t -= dt; if (e.t <= 0) { kingNova(e, 0); if (e.phase >= 2) e.novaQ = 0.35; e.state = 'recover'; e.t = 0.7 * f; } break;
    case 'recover': e.t -= dt; if (e.t <= 0) { e.state = 'idle'; e.t = rand(0.5, 1.0) * f; } break;
  }
  // держим Короля в арене
  const ax = e.x - KING_ARENA.x, ay = e.y - KING_ARENA.y, k = (ax / KING_ARENA.rx) ** 2 + (ay / KING_ARENA.ry) ** 2;
  if (k > 1) { const s = 1 / Math.sqrt(k); e.x = KING_ARENA.x + ax * s; e.y = KING_ARENA.y + ay * s; }
  if (d < 18 && e.contactCd <= 0 && hurtPlayer(e.atk, e.x, e.y, { mult: e.state === 'dash' ? 1.4 : 0.8 })) e.contactCd = 0.9;
}

// ---------- модель Короля (процедурная, анимированная) ----------
function drawKing(ctx, e, camX, camY) {
  const t = e.anim, f = e.face, X = Math.round(e.x - camX), Y = Math.round(e.y - camY) + (Math.sin(t * 2) > 0.3 ? -1 : 0);
  const white = e.flash > 0 || ((e.state === 'dashWind' || e.state === 'slashWind') && Math.floor(e.t * 18) % 2 === 0);
  const R = (x, y, w, h, c) => { ctx.fillStyle = white ? '#ffffff' : c; ctx.fillRect(X + x, Y + y, w, h); };
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(X - 11, Y + 1, 22, 3);
  const ka = monArt('king');
  if (ka) { drawMonFrame(ctx, ka, e.state === 'idle' ? t * 6 : 0, e.x, e.y + (Math.sin(t * 2) > 0.3 ? -1 : 0), camX, camY, { white, flip: f < 0 }); drawKingSword(ctx, e, X, Y, white); return; }
  // плащ развевается
  for (let r = 0; r < 22; r++) {
    const w = 6 + Math.floor(r * 0.45), sway = Math.round(Math.sin(t * 3 + r * 0.35) * r * 0.06) - f * Math.floor(r / 7);
    R(-w - 1 + sway, -24 + r, w * 2 + 2, 1, PAL['0']);
    R(-w + sway, -24 + r, w * 2, 1, r % 5 === 0 ? PAL['k'] : '#1a0f2e');
  }
  // ноги
  const step = e.state === 'idle' ? Math.round(Math.sin(t * 6)) : 0;
  R(-6, -9, 5, 9, PAL['0']); R(1, -9, 5, 9, PAL['0']);
  R(-5, -8 + step, 3, 7, PAL['2']); R(2, -8 - step, 3, 7, PAL['2']);
  R(-5, -8 + step, 1, 7, PAL['3']); R(2, -8 - step, 1, 7, PAL['3']);
  // корпус
  R(-8, -21, 16, 13, PAL['0']); R(-7, -20, 14, 11, PAL['2']); R(-7, -20, 2, 11, PAL['3']); R(5, -20, 2, 11, PAL['1']);
  R(-3, -19, 6, 7, PAL['1']);
  R(-1, -17, 2, 3, e.phase === 3 ? PAL['g'] : Math.sin(t * 4) > 0 ? PAL['m'] : PAL['l']);
  R(-7, -10, 14, 1, PAL['i']); R(-1, -10, 2, 1, PAL['h']);
  // наплечники с шипами
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -13 : 7;
    R(x0, -23, 6, 5, PAL['0']); R(x0 + 1, -22, 4, 3, PAL['l']); R(x0 + 1, -22, 4, 1, PAL['m']);
    R(x0 + (s < 0 ? 0 : 5), -25, 1, 2, PAL['0']);
  }
  // шлем и корона
  R(-5, -30, 10, 9, PAL['0']); R(-4, -29, 8, 7, PAL['1']); R(-4, -29, 2, 7, PAL['2']);
  R(-3, -26, 6, 1, PAL['0']);
  R(-5, -31, 10, 2, PAL['i']); R(-5, -33, 1, 2, PAL['i']); R(-1, -34, 2, 3, PAL['i']); R(4, -33, 1, 2, PAL['i']); R(-1, -31, 2, 1, PAL['g']);
  drawKingSword(ctx, e, X, Y, white);
}
function kingSwordAngle(e) {
  if (e.state === 'slash') return e.swingA - 1.3 + 2.6 * e.swingP;
  if (e.state === 'slashWind') return e.swingA - 1.6;
  if (e.state === 'dash' || e.state === 'dashWind') return Math.atan2(e.ldy, e.ldx);
  return e.face > 0 ? 1.15 : Math.PI - 1.15;
}
function drawKingSword(ctx, e, X, Y, white) {
  const a = kingSwordAngle(e), hx = X + e.face * 9, hy = Y - 15, ca = Math.cos(a), sa = Math.sin(a);
  ctx.fillStyle = white ? '#ffffff' : PAL['0'];
  for (let i = 3; i < 24; i++) ctx.fillRect(Math.round(hx + ca * i) - 1, Math.round(hy + sa * i) - 1, 3, 3);
  for (let i = 3; i < 23; i++) { ctx.fillStyle = white ? '#ffffff' : i % 4 === 0 ? PAL['m'] : PAL['l']; ctx.fillRect(Math.round(hx + ca * i), Math.round(hy + sa * i), 1, 1); }
  ctx.fillStyle = white ? '#ffffff' : PAL['i'];
  ctx.fillRect(Math.round(hx + ca * 3) - 2, Math.round(hy + sa * 3) - 1, 4, 2);
  ctx.fillStyle = white ? '#ffffff' : PAL['5']; ctx.fillRect(Math.round(hx) - 1, Math.round(hy) - 1, 2, 2);
  if (e.state === 'slash') { // след удара
    ctx.fillStyle = PAL['m'];
    for (let aa = e.swingA - 1.3; aa < a; aa += 0.08) for (const r of [18, 21, 24]) ctx.fillRect(Math.round(hx + Math.cos(aa) * r), Math.round(hy + Math.sin(aa) * r), 1, 1);
  }
}
// поверх тьмы: глаза, линия рывка, связи с обелисками, щит
function drawKingGlow(ctx, e, camX, camY) {
  const X = Math.round(e.x - camX), Y = Math.round(e.y - camY) + (Math.sin(e.anim * 2) > 0.3 ? -1 : 0), ka = monArt('king');
  if (ka && ka.glow) drawMonFrame(ctx, ka, e.state === 'idle' ? e.anim * 6 : 0, e.x, e.y + (Math.sin(e.anim * 2) > 0.3 ? -1 : 0), camX, camY, { glow: true, flip: e.face < 0 });
  else { ctx.fillStyle = e.phase === 3 ? '#ff5a5a' : '#fff4b0'; ctx.fillRect(X - 3, Y - 26, 2, 1); ctx.fillRect(X + 1, Y - 26, 2, 1); }
  if (e.state === 'dashWind') {
    ctx.fillStyle = Math.sin(Game.time * 30) > 0 ? '#ff5a5a' : '#c08cff';
    for (let i = 10; i < 110; i += 4) ctx.fillRect(Math.round(X + e.ldx * i), Math.round(Y - 6 + e.ldy * i), 2, 1);
  }
  drawKingAuraGlow(ctx, e, camX, camY);
  if (!e.obelisksUp) return;
  for (const o of Game.enemies) if (o.type === 'obelisk' && !o.dead) {
    const ox = o.x - camX, oy = o.y - 12 - camY, n = Math.ceil(dist(ox, oy, X, Y - 16) / 5);
    ctx.fillStyle = '#c08cff';
    for (let i = 0; i < n; i++) if ((i + Math.floor(Game.time * 12)) % 3 === 0) ctx.fillRect(Math.round(lerp(ox, X, i / n)), Math.round(lerp(oy, Y - 16, i / n)), 1, 1);
  }
  ctx.fillStyle = PAL['m'];
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2 + e.anim * 2; if (i % 3) ctx.fillRect(Math.round(X + Math.cos(a) * 16), Math.round(Y - 16 + Math.sin(a) * 18), 1, 1); }
}
// кольцо ауры, пожирающей свет (фаза 2+), рисуется до тьмы
function drawKingAura(ctx, e, camX, camY) {
  if (e.phase < 2 || e.dead) return;
  const X = e.x - camX, Y = e.y - camY, r = 110;
  ctx.fillStyle = e.phase === 3 ? 'rgba(122,30,43,0.5)' : 'rgba(58,30,90,0.5)';
  for (let a = 0; a < Math.PI * 2; a += 0.05) if (Math.sin(a * 6 + e.anim * 3) > 0) ctx.fillRect(Math.round(X + Math.cos(a) * r), Math.round(Y + Math.sin(a) * r * 0.75), 1, 1);
}

// ---------- Обелиск Тьмы ----------
function drawObelisk(ctx, e, camX, camY) {
  const X = Math.round(e.x - camX), Y = Math.round(e.y - camY), vul = shadowVulnerable(e), white = e.flash > 0, H = 24;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(X - 6, Y, 12, 2);
  const oa = monArt(vul ? 'obelisk_v' : 'obelisk');
  if (oa) { drawMonFrame(ctx, oa, e.anim * 5, e.x, e.y, camX, camY, { white }); if (oa.glow) drawMonFrame(ctx, oa, e.anim * 5, e.x, e.y, camX, camY, { glow: true }); }
  else for (let r = 0; r < H; r++) {
    const half = r < 6 ? Math.round(r * 0.8) : r > H - 3 ? 6 : 5, y = Y - H + r;
    ctx.fillStyle = white ? '#ffffff' : PAL['0']; ctx.fillRect(X - half - 1, y, half * 2 + 2, 1);
    if (half <= 0) continue;
    ctx.fillStyle = white ? '#ffffff' : vul ? (r % 6 < 2 ? PAL['m'] : PAL['l']) : (r % 6 < 2 ? PAL['k'] : PAL['1']);
    ctx.fillRect(X - half, y, half * 2, 1);
    ctx.fillStyle = white ? '#ffffff' : vul ? PAL['4'] : PAL['l']; ctx.fillRect(X - half, y, 1, 1);
  }
  if (!oa) { ctx.fillStyle = Math.sin(e.anim * 5) > 0 ? PAL['m'] : PAL['l']; ctx.fillRect(X - 1, Y - 14, 2, 5); }
  if (!vul && Math.random() < 0.3) FX.parts.push({ x: e.x + rand(-6, 6), y: e.y - rand(0, 24), vx: 0, vy: -18, life: 0.6, max: 0.6, c: pick(['#3a1e5a', '#7a3cc9']), s: 1, g: 0 });
  const w = 14, bx = X - 7, by = Y - H - 5;
  ctx.fillStyle = PAL['0']; ctx.fillRect(bx - 1, by - 1, w + 2, 3);
  ctx.fillStyle = vul ? '#fff4b0' : '#7a3cc9'; ctx.fillRect(bx, by, Math.round(w * Math.max(0, e.hp) / e.maxHp), 1);
}
function drawKingAuraGlow(ctx, e, camX, camY) {
  if (e.phase < 2) return;
  ctx.fillStyle = e.phase === 3 ? '#d13c3c' : '#7a3cc9';
  const X = e.x - camX, Y = e.y - camY;
  for (let a = 0; a < Math.PI * 2; a += 0.09) if (Math.sin(a * 6 + e.anim * 3) > 0.6) ctx.fillRect(Math.round(X + Math.cos(a) * 110), Math.round(Y + Math.sin(a) * 82), 1, 1);
}
