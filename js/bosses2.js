'use strict';
// ============================================================
// Боссы локаций: Тварь из Разлома (разрушенный квартал Аркхольма) и Гнилой Древень (лесная роща)
// Подключаются через реестр BOSS_IMPL: setup / update / draw / glow / flash / immune / mult
// ============================================================
const BOSS_IMPL = {};

// ---------- Тварь из Разлома: прошла сквозь трещину вслед за героем ----------
BOSS_IMPL.rift = {
  setup(e) { Object.assign(e, { state: 'idle', t: 1.6, phase: 1, face: 1, ldx: 1, ldy: 0, bodyOff: 8, tx: 0, ty: 0 }); },
  immune(e) { return e.state === 'hidden' || e.state === 'sink'; },
  flash(e) { // боится света: Вспышка оглушает и вытаскивает из-под земли
    if (e.state === 'hidden' || e.state === 'sink') { e.x = e.tx; e.y = e.ty; }
    e.state = 'recover'; e.t = 0.5; e.stun = 2;
    FX.text(e.x, e.y - 28, 'ОСЛЕПЛЕНА!', '#fff4b0');
  },
  update(e, dt) {
    const g = Game, p = g.player, m = g.map;
    e.flash -= dt; e.anim += dt; e.contactCd -= dt;
    if (e.phase === 1 && e.hp < e.maxHp * 0.5) {
      e.phase = 2; g.toast('Тварь зовёт тени из Разлома!', '#c08cff'); Sfx.play('boss'); FX.addTrauma(0.5);
      for (let i = 0; i < 2; i++) { const s = makeEnemy('shadow', 2, e.x + (i ? 24 : -24), e.y); s.aggro = true; s.summoned = true; g.enemies.push(s); FX.burst(s.x, s.y - 6, 12, ['#3a1e5a', '#c08cff'], 50, 0.5); }
    }
    if (e.stun > 0) { e.stun -= dt; return; }
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, f = e.phase === 2 ? 0.75 : 1;
    if (e.state !== 'leap') e.face = dx < 0 ? -1 : 1;
    switch (e.state) {
      case 'idle': { // кружит вокруг героя
        const side = Math.sin(e.anim * 0.8) > 0 ? 1 : -1, want = d > 60 ? 1 : d < 40 ? -1 : 0;
        moveBox(m, e, (dx / d * want - dy / d * side * 0.7) * e.def.speed * dt, (dy / d * want + dx / d * side * 0.7) * e.def.speed * dt);
        e.t -= dt;
        if (e.t <= 0) {
          if (d < 110 && Math.random() < 0.65) { e.state = 'wind'; e.t = 0.55 * f; e.ldx = dx / d; e.ldy = dy / d; }
          else { e.state = 'sink'; e.t = 0.45; Sfx.play('door'); }
        }
        break;
      }
      case 'wind': e.t -= dt; if (e.t <= 0) { e.state = 'leap'; e.t = 0.36; Sfx.play('dash'); } break;
      case 'leap': {
        e.t -= dt; const r = moveBox(m, e, e.ldx * 230 * dt, e.ldy * 230 * dt);
        if (Math.random() < 0.6) FX.parts.push({ x: e.x + rand(-4, 4), y: e.y - rand(2, 10), vx: 0, vy: 0, life: 0.35, max: 0.35, c: pick(['#3a1e5a', '#c08cff']), s: 1, g: 0 });
        if (e.t <= 0 || r.hitX || r.hitY) { e.state = 'recover'; e.t = 0.6 * f; }
        break;
      }
      case 'sink': // ныряет в трещину
        e.t -= dt;
        if (e.t <= 0) {
          e.state = 'hidden'; e.t = 0.85; e.tx = p.x; e.ty = p.y;
          g.telegraphs.push({ x: e.tx, y: e.ty, r: 16, t: 0.85, max: 0.85, atk: e.atk * 1.3 });
          FX.burst(e.x, e.y - 4, 14, ['#3a1e5a', '#c08cff', '#0d0b14'], 50, 0.5);
        }
        break;
      case 'hidden':
        e.t -= dt;
        if (e.t <= 0) { e.x = e.tx; e.y = e.ty; e.state = 'recover'; e.t = 0.7 * f; FX.burst(e.x, e.y - 6, 18, ['#c08cff', '#e8e4f0', '#3a1e5a'], 80, 0.6); FX.addTrauma(0.3); }
        break;
      case 'recover': e.t -= dt; if (e.t <= 0) { e.state = 'idle'; e.t = rand(0.8, 1.3) * f; } break;
    }
    if (e.state !== 'hidden') { // остаётся в разрушенном квартале
      e.x = clamp(e.x, RUINS.x0 * TILE + 10, (RUINS.x1 + 1) * TILE - 10); e.y = clamp(e.y, RUINS.y0 * TILE + 10, (RUINS.y1 + 1) * TILE - 4);
    }
    if (e.state !== 'hidden' && e.state !== 'sink' && d < 16 && e.contactCd <= 0 && hurtPlayer(e.atk, e.x, e.y, { mult: e.state === 'leap' ? 1.5 : 1 })) e.contactCd = 0.8;
  },
  draw(ctx, e, camX, camY) {
    if (e.state === 'hidden') return;
    const t = e.anim, f = e.face, sink = e.state === 'sink' ? 1 - e.t / 0.45 : 0;
    const X = Math.round(e.x - camX), Y = Math.round(e.y - camY) + Math.round(sink * 10);
    const white = e.flash > 0 || (e.state === 'wind' && Math.floor(e.t * 18) % 2 === 0);
    const R = (x, y, w, h, c) => { ctx.fillStyle = white ? '#ffffff' : c; ctx.fillRect(X + x * f - (f < 0 ? w - 1 : 0), Y + y, w, h); };
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(X - 11, Y + 1, 22, 2);
    const ra = monArt('rift');
    if (ra) { drawMonFrame(ctx, ra, e.state === 'idle' ? t * 8 : 1, e.x, e.y + Math.round(sink * 10), camX, camY, { white, flip: f < 0 }); return; }
    const step = e.state === 'idle' ? Math.round(Math.sin(t * 10)) : 0;
    // лапы
    for (const [lx, ph] of [[-8, 1], [-4, -1], [4, 1], [8, -1]]) { R(lx, -4 + ph * step, 2, 4, PAL['0']); }
    // тело
    R(-10, -11, 20, 8, PAL['0']); R(-9, -10, 18, 6, '#1a0f2e'); R(-9, -10, 18, 1, PAL['k']);
    // трещины пустоты по телу
    for (const [cx, cy] of [[-6, -8], [-1, -9], [4, -7]]) R(cx, cy, 2, 1, Math.sin(t * 6 + cx) > 0 ? PAL['m'] : PAL['l']);
    // голова и пасть
    R(8, -14, 8, 7, PAL['0']); R(9, -13, 6, 5, '#1a0f2e'); R(13, -9, 4, 2, PAL['0']); R(14, -9, 1, 1, PAL['4']); R(16, -9, 1, 1, PAL['4']);
    R(9, -16, 2, 3, PAL['0']); R(13, -16, 2, 3, PAL['0']);
    // хвост-дым
    for (let k = 0; k < 4; k++) R(-11 - k * 2, -10 + Math.round(Math.sin(t * 5 + k) * 2), 2, 2, k % 2 ? PAL['k'] : PAL['l']);
  },
  glow(ctx, e, camX, camY) {
    if (e.state === 'hidden') return;
    const f = e.face, X = Math.round(e.x - camX), Y = Math.round(e.y - camY), ra = monArt('rift');
    if (ra && ra.glow) { const sink = e.state === 'sink' ? 1 - e.t / 0.45 : 0; drawMonFrame(ctx, ra, e.state === 'idle' ? e.anim * 8 : 1, e.x, e.y + Math.round(sink * 10), camX, camY, { glow: true, flip: f < 0 }); }
    else { ctx.fillStyle = '#e8e4f0'; ctx.fillRect(X + (f > 0 ? 11 : -12), Y - 12, 2, 1); }
    if (e.state === 'wind') { ctx.fillStyle = Math.sin(Game.time * 30) > 0 ? '#ff5a5a' : '#c08cff'; for (let i = 10; i < 90; i += 4) ctx.fillRect(Math.round(X + e.ldx * i), Math.round(Y - 4 + e.ldy * i), 2, 1); }
  },
};

// ---------- Гнилой Древень: босс лесной рощи, слаб к огню ----------
BOSS_IMPL.treant = {
  setup(e) { Object.assign(e, { t: 2, phase: 1, cast: null, castT: 0, summonT: 4, bodyOff: 22, hw: 10, hh: 6 }); },
  mult(e, src) { return src === 'bolt' ? 2.5 : src === 'burn' ? 2 : 1; },
  flash(e) { e.stun = Math.max(e.stun, 1.2); },
  update(e, dt) {
    const g = Game, p = g.player;
    e.flash -= dt; e.anim += dt; e.contactCd -= dt;
    if (e.phase === 1 && e.hp < e.maxHp * 0.5) { e.phase = 2; g.toast('Древень пробуждает лесную слизь!', '#8fd14f'); Sfx.play('boss'); FX.addTrauma(0.5); }
    if (dist(p.x, p.y, e.x, e.y - 4) < 20 && e.contactCd <= 0 && hurtPlayer(e.atk, e.x, e.y)) e.contactCd = 1;
    if (e.stun > 0) { e.stun -= dt; return; }
    const f = e.phase === 2 ? 0.75 : 1, d = dist(p.x, p.y, e.x, e.y);
    if (e.cast) { e.castT -= dt; if (e.castT <= 0) e.cast = null; return; }
    if (e.phase === 2) {
      e.summonT -= dt;
      if (e.summonT <= 0) {
        e.summonT = 12;
        const alive = g.enemies.filter(q => q.summoned && q.type === 'slime' && !q.dead).length;
        for (let i = 0; i < Math.min(2, 3 - alive); i++) { const s = makeEnemy('slime', 3, e.x + rand(-40, 40), e.y + rand(14, 30)); s.aggro = true; s.summoned = true; g.enemies.push(s); FX.burst(s.x, s.y - 4, 10, ['#8fd14f', '#3c8a3f'], 40, 0.5); }
      }
    }
    e.t -= dt;
    if (e.t > 0) return;
    e.t = rand(1.4, 2.0) * f;
    const a = Math.atan2(p.y - e.y, p.x - e.x);
    if (d < 52) { // удар ветвями по конусу
      e.cast = 'slam'; e.castT = 0.7;
      g.telegraphs.push({ kind: 'cone', x: e.x, y: e.y - 6, a, spread: 0.85, r: 52, t: 0.7, max: 0.7, atk: e.atk * 1.4 });
    } else if (Math.random() < 0.5) { // корни из-под земли
      e.cast = 'roots'; e.castT = 0.5;
      for (let i = 0; i < 3 + e.phase; i++) { const tt = 0.8 + i * 0.15; g.telegraphs.push({ x: p.x + (i ? rand(-36, 36) : 0), y: p.y + (i ? rand(-26, 26) : 0), r: 14, t: tt, max: tt, atk: e.atk * 1.2 }); }
      Sfx.play('slam');
    } else { // веер шипов
      e.cast = 'thorns'; e.castT = 0.4;
      const n = e.phase === 2 ? 9 : 7;
      for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * 0.18; g.projs.push({ x: e.x, y: e.y - 20, vx: Math.cos(b) * 105, vy: Math.sin(b) * 105, r: 3, owner: 'enemy', kind: 'thorn', atk: e.atk * 0.7, life: 2.6 }); }
      Sfx.play('shoot');
    }
  },
  draw(ctx, e, camX, camY) {
    const t = e.anim, X = Math.round(e.x - camX), Y = Math.round(e.y - camY), white = e.flash > 0;
    const R = (x, y, w, h, c) => { ctx.fillStyle = white ? '#ffffff' : c; ctx.fillRect(X + x, Y + y, w, h); };
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(X - 18, Y, 36, 4);
    const ta = monArt(e.cast === 'slam' && monArt('treant_slam') ? 'treant_slam' : 'treant');
    if (ta) { drawMonFrame(ctx, ta, t * 3, e.x, e.y, camX, camY, { white }); return; }
    // корни
    for (const [rx, w] of [[-16, 6], [-9, 4], [6, 4], [12, 6]]) R(rx, -3, w, 3, PAL['5']);
    // ствол
    R(-10, -34, 20, 32, PAL['0']); R(-9, -33, 18, 30, '#4a3220'); R(-9, -33, 3, 30, PAL['6']); R(4, -33, 5, 30, '#3a2418');
    for (const [kx, ky] of [[-4, -28], [2, -18], [-5, -10]]) R(kx, ky, 3, 1, '#2a1810');
    // лицо: дупла-глаза и пасть
    R(-6, -27, 4, 3, PAL['0']); R(2, -27, 4, 3, PAL['0']);
    R(-4, -19, 8, 4, PAL['0']); R(-3, -18, 1, 2, '#c9b89a'); R(1, -18, 1, 2, '#c9b89a');
    // ветви-руки, качаются
    const sw = Math.round(Math.sin(t * 2) * 2), slam = e.cast === 'slam' ? 4 : 0;
    for (const s of [-1, 1]) {
      for (let k = 0; k < 9; k++) R(s * (10 + k) - (s < 0 ? 1 : 0), -30 + Math.round(k * 0.6) + (s > 0 ? sw : -sw) + slam, 2, 2, k % 3 ? '#4a3220' : PAL['0']);
      R(s * 19 - 2, -28 + sw * s + slam, 4, 3, '#3c6a2a');
    }
    // гниющая крона
    for (let j = 0; j < 14; j++) {
      const w = 15 - Math.abs(j - 6) * 1.2;
      R(-Math.round(w) - 1, -48 + j, Math.round(w) * 2 + 2, 1, PAL['0']);
      R(-Math.round(w), -48 + j, Math.round(w) * 2, 1, j % 3 ? '#2f5a2a' : '#3c6a2a');
    }
    for (const [sx, sy] of [[-8, -44], [5, -41], [-2, -38], [9, -45]]) R(sx, sy, 2, 2, Math.sin(t * 3 + sx) > 0 ? PAL['l'] : PAL['k']);
  },
  glow(ctx, e, camX, camY) {
    const X = Math.round(e.x - camX), Y = Math.round(e.y - camY), ta = monArt(e.cast === 'slam' && monArt('treant_slam') ? 'treant_slam' : 'treant');
    if (ta) { if (ta.glow) drawMonFrame(ctx, ta, e.anim * 3, e.x, e.y, camX, camY, { glow: true }); return; }
    ctx.fillStyle = e.phase === 2 ? '#ff5a5a' : '#ff8c5a';
    ctx.fillRect(X - 5, Y - 26, 2, 1); ctx.fillRect(X + 3, Y - 26, 2, 1);
    ctx.fillStyle = '#c08cff'; for (const [sx, sy] of [[-8, -44], [9, -45]]) if (Math.sin(Game.time * 3 + sx) > 0.5) ctx.fillRect(X + sx, Y + sy, 1, 1);
  },
};
