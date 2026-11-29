'use strict';
// ============================================================
// Враги: создание, ИИ (конечные автоматы), урон, смерть, лут, босс
// ============================================================
function makeEnemy(type, level, x, y) {
  const def = ENEMIES[type], st = def.stats(level);
  const e = {
    type, def, level, x, y, hx: x, hy: y, hw: def.hw, hh: def.hh, r: def.r, bodyOff: def.boss ? 18 : 6,
    hp: st.hp, maxHp: st.hp, atk: st.atk, defense: st.def, xp: st.xp,
    state: 'idle', t: rand(0.5, 2), vx: 0, vy: 0, kbx: 0, kby: 0, flash: 0, stun: 0, exposed: 0, contactCd: 0,
    anim: rand(0, 1), atkT: rand(1, 2), hopT: 0, ignoreObs: true, dead: false, aggro: false, wx: 0, wy: 0,
  };
  if (BOSS_IMPL[type]) BOSS_IMPL[type].setup(e);
  else if (type === 'king') setupKing(e); else if (type === 'necro') setupNecro(e); else if (def.boss) setupBoss(e);
  return e;
}

function updateEnemy(e, dt) {
  if (BOSS_IMPL[e.type]) return BOSS_IMPL[e.type].update(e, dt);
  if (e.def.boss) return e.type === 'king' ? updateKing(e, dt) : e.type === 'necro' ? updateNecro(e, dt) : updateBoss(e, dt);
  if (e.def.ai === 'grave') return updateGraveEnemy(e, dt);
  if (e.def.ai === 'brooms') return updateBackroomsEnemy(e, dt);
  const g = Game, p = g.player, m = g.map;
  e.flash -= dt; e.contactCd -= dt; e.exposed -= dt; e.anim += dt;
  const k = Math.exp(-9 * dt); e.kbx *= k; e.kby *= k;
  const ghost = !!e.def.ghost;
  if (e.stun > 0) { e.stun -= dt; moveBox(m, e, e.kbx * dt, e.kby * dt, ghost); return; }
  const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  // обнаружение: яркий фонарь виден издалека
  const range = e.def.shadowlike || e.type === 'shadow' ? 130 : e.type === 'mage' ? 150 : 60 + p.lightRadius() * 0.5;
  if (!e.aggro && d < range && (ghost || losClear(m, e.x, e.y - 6, p.x, p.cy))) { e.aggro = true; FX.text(e.x, e.y - 22, '!', '#ff5a5a'); }
  if (e.aggro && d > range * 2.2) e.aggro = false;
  let vx = 0, vy = 0;
  const sp = e.def.speed;
  // блуждание у дома
  const wander = () => {
    e.t -= dt;
    if (e.t <= 0) { e.t = rand(1.2, 2.8); const a = Math.random() * Math.PI * 2, r = Math.random() < 0.3 ? 0 : 1; e.wx = Math.cos(a) * r; e.wy = Math.sin(a) * r; if (dist(e.x, e.y, e.hx, e.hy) > 40) { const h = Math.atan2(e.hy - e.y, e.hx - e.x); e.wx = Math.cos(h); e.wy = Math.sin(h); } }
    vx = e.wx * sp * 0.4; vy = e.wy * sp * 0.4;
  };
  switch (e.def.ai || e.type) {
    case 'slime': case 'slimeRed': {
      e.t -= dt;
      if (e.hopT > 0) { e.hopT -= dt; vx = e.vx; vy = e.vy; }
      else if (e.t <= 0) {
        e.t = e.aggro ? rand(0.6, 1.0) : rand(1.4, 2.6); e.hopT = 0.32;
        let a = e.aggro ? Math.atan2(dy, dx) + rand(-0.3, 0.3) : Math.random() * Math.PI * 2;
        if (!e.aggro && dist(e.x, e.y, e.hx, e.hy) > 40) a = Math.atan2(e.hy - e.y, e.hx - e.x);
        const s = sp * (e.aggro ? 2.6 : 1.4); e.vx = Math.cos(a) * s; e.vy = Math.sin(a) * s;
      }
      break;
    }
    case 'bat': {
      if (e.aggro) { const wob = Math.sin(e.anim * 6) * 0.9; vx = (ux - uy * wob) * sp; vy = (uy + ux * wob) * sp; }
      else { vx = Math.cos(e.anim * 1.3) * 20; vy = Math.sin(e.anim * 2.1) * 14; }
      break;
    }
    case 'skeleton': {
      if (!e.aggro) { wander(); break; }
      const strafe = Math.sin(e.anim * 0.9) > 0 ? 1 : -1;
      if (d < 46) { vx = -ux * sp; vy = -uy * sp; } else if (d > 80) { vx = ux * sp; vy = uy * sp; } else { vx = -uy * strafe * sp * 0.6; vy = ux * strafe * sp * 0.6; }
      e.atkT -= dt;
      if (e.atkT <= 0 && d < 150 && losClear(m, e.x, e.y - 6, p.x, p.cy)) {
        e.atkT = rand(1.6, 2.2);
        const a = Math.atan2(p.cy - (e.y - 8), p.x - e.x);
        g.projs.push({ x: e.x, y: e.y - 8, vx: Math.cos(a) * 105, vy: Math.sin(a) * 105, r: 3, owner: 'enemy', kind: 'bone', atk: e.atk, life: 2 });
        Sfx.play('shoot');
      }
      break;
    }
    case 'knight': {
      if (!e.aggro) { wander(); break; }
      if (e.state === 'idle' || e.state === 'chase') {
        e.state = 'chase'; vx = ux * sp; vy = uy * sp; e.atkT -= dt;
        if (d < 44 && e.atkT <= 0) { e.state = 'windup'; e.t = 0.45; e.lx = ux; e.ly = uy; }
      } else if (e.state === 'windup') {
        e.t -= dt; if (e.t <= 0) { e.state = 'lunge'; e.t = 0.24; Sfx.play('dash'); }
      } else if (e.state === 'lunge') {
        e.t -= dt; vx = e.lx * 210; vy = e.ly * 210;
        if (e.t <= 0) { e.state = 'recover'; e.t = 0.6; }
      } else if (e.state === 'recover') {
        e.t -= dt; if (e.t <= 0) { e.state = 'chase'; e.atkT = rand(1.2, 1.8); }
      }
      break;
    }
    case 'shadow': {
      if (!e.aggro) { wander(); break; }
      const s = p.light <= 0 ? sp * 1.6 : sp;
      vx = ux * s; vy = uy * s;
      break;
    }
    case 'mage': {
      if (!e.aggro) { wander(); break; }
      e.atkT -= dt; e.tpT = (e.tpT ?? 2) - dt;
      if (e.castT > 0) { // телеграф заклинания: стоит и светится
        e.castT -= dt;
        if (e.castT <= 0) {
          const a0 = Math.atan2(p.cy - (e.y - 8), p.x - e.x);
          for (const sp2 of [-0.28, 0, 0.28]) g.projs.push({ x: e.x, y: e.y - 8, vx: Math.cos(a0 + sp2) * 100, vy: Math.sin(a0 + sp2) * 100, r: 3, owner: 'enemy', kind: e.def.proj || 'orb', atk: e.atk, life: 2.5 });
          Sfx.play('shoot');
        }
        break;
      }
      if (d < 52 && e.tpT <= 0) { // телепорт от героя
        for (let i = 0; i < 12; i++) {
          const a = Math.random() * Math.PI * 2, nx = p.x + Math.cos(a) * rand(80, 110), ny = p.y + Math.sin(a) * rand(60, 90);
          if (boxSolid(m, nx - 5, ny - 3, nx + 5, ny + 3, true)) continue;
          FX.burst(e.x, e.y - 8, 12, ['#c08cff', '#3a1e5a'], 60, 0.4); e.x = nx; e.y = ny; FX.burst(nx, ny - 8, 12, ['#c08cff', '#e8e4f0'], 60, 0.4);
          Sfx.play('dash'); break;
        }
        e.tpT = 3.5; break;
      }
      const strafe = Math.sin(e.anim * 0.8) > 0 ? 1 : -1;
      if (d < 70) { vx = -ux * sp; vy = -uy * sp; } else if (d > 115) { vx = ux * sp; vy = uy * sp; } else { vx = -uy * strafe * sp * 0.5; vy = ux * strafe * sp * 0.5; }
      if (e.atkT <= 0 && d < 170 && losClear(m, e.x, e.y - 8, p.x, p.cy)) { e.castT = 0.45; e.atkT = rand(2.2, 2.8); }
      break;
    }
    case 'obelisk': {
      e.atkT -= dt;
      if (e.atkT <= 0) {
        e.atkT = 3.6;
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + e.anim; g.projs.push({ x: e.x, y: e.y - 12, vx: Math.cos(a) * 55, vy: Math.sin(a) * 55, r: 3, owner: 'enemy', kind: 'orb', atk: e.atk * 0.6, life: 3 }); }
      }
      break;
    }
  }
  moveBox(m, e, (vx + e.kbx) * dt, (vy + e.kby) * dt, ghost);
  // контактный урон
  if (d < e.r + 6 && e.contactCd <= 0 && e.type !== 'obelisk') {
    const lunge = e.state === 'lunge' ? 1.5 : 1;
    if (hurtPlayer(e.atk, e.x, e.y, { mult: lunge, drain: e.type === 'shadow' ? 8 : 0 })) e.contactCd = 0.7;
  }
}

// расталкиваем врагов, чтобы не слипались в одну точку
function separateEnemies() {
  const es = Game.enemies;
  for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
    const a = es[i], b = es[j];
    if (a.dead || b.dead || a.def.boss || b.def.boss || a.type === 'obelisk' || b.type === 'obelisk') continue;
    const d = dist(a.x, a.y, b.x, b.y), min = a.r + b.r - 2;
    if (d > 0 && d < min) {
      const push = (min - d) / 2, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
      moveBox(Game.map, a, -ux * push, -uy * push, a.def.ghost); moveBox(Game.map, b, ux * push, uy * push, b.def.ghost);
    }
  }
}

function shadowVulnerable(e) { const p = Game.player; return e.exposed > 0 || p.light >= p.stats.maxLight * 0.5; }
const isShadowlike = e => e.type === 'shadow' || !!e.def.shadowlike;

function hitEnemy(e, mult, nx, ny, src) {
  const g = Game, p = g.player;
  if (e.dead) return;
  e.aggro = true;
  if (e.buried) return;
  if (e.type === 'necro') {
    if (!necroVulnerable()) {
      FX.text(e.x, e.y - 36, 'ЗАЩИЩЁН ТЬМОЙ', '#8a7f9a'); Sfx.play('immune');
      g.hint('necro', 'В темноте Некромант неуязвим. Зажигай свечи зала Искрой [K] или рукой [E]: нужно хотя бы две.');
      return;
    }
    e.hitsTaken = (e.hitsTaken || 0) + 1;
  }
  if (e.type === 'king' && e.obelisksUp) {
    FX.text(e.x, e.y - 40, 'ЗАЩИЩЁН', '#8a7f9a'); Sfx.play('immune');
    g.hint('obelisk', 'Пока стоят Обелиски Тьмы, Король неуязвим. Разбей их при ярком свете или после Вспышки!');
    return;
  }
  if (BOSS_IMPL[e.type] && BOSS_IMPL[e.type].immune && BOSS_IMPL[e.type].immune(e)) return;
  if (BOSS_IMPL[e.type] && BOSS_IMPL[e.type].mult) mult *= BOSS_IMPL[e.type].mult(e, src);
  const lightBlade = src === 'melee' && p.weaponPower() === 'light';
  if (isShadowlike(e) && !shadowVulnerable(e) && !lightBlade) {
    FX.text(e.x, e.y - 20, 'НЕУЯЗВИМ', '#8a7f9a'); Sfx.play('immune');
    FX.burst(e.x, e.y - 6, 4, ['#8a7f9a', '#3a1e5a'], 30, 0.3); e.kbx = nx * 40; e.kby = ny * 40;
    g.hint(e.type === 'obelisk' ? 'obelisk' : 'shadow', e.type === 'obelisk' ? 'Обелиск неуязвим, пока свет ниже 50%. Используй Вспышку [L]!' : 'Тени неуязвимы, пока свет ниже 50%. Используй Вспышку [L]!');
    return;
  }
  let { dmg, crit } = calcDamage(p.effAtk(), e.defense, mult, p.stats.crit);
  let blocked = false;
  if (e.def.boss && e.shield) { dmg = Math.max(1, Math.round(dmg * 0.2)); blocked = true; g.hint('boss', 'Щит Пожирателя! Вспышка [L] рядом с ним разрушит щит.'); }
  e.hp -= dmg; e.flash = 0.12;
  if (src === 'melee') weaponPower(e, dmg);
  if (p.stats.lifesteal > 0 && !blocked) { const h = p.heal(dmg * p.stats.lifesteal); if (h >= 1 && Math.random() < 0.5) FX.text(p.x, p.y - 22, '+' + Math.round(h), '#8fd14f'); }
  Effects.spray(e.x, e.y - e.bodyOff, nx, ny, crit ? 14 : 7, crit ? ['#ffffff', '#ffd84f', ...e.def.colors] : ['#ffffff', ...e.def.colors]);
  const kb = e.def.boss || e.type === 'obelisk' ? 0 : e.def.elite ? 55 : 150;
  e.kbx = nx * kb; e.kby = ny * kb;
  if (e.type === 'knight' && e.state === 'windup' && crit) { e.state = 'recover'; e.t = 0.8; }
  FX.text(e.x, e.y - e.bodyOff - 12, crit ? dmg + '!' : String(dmg), blocked ? '#8a7f9a' : crit ? '#ffd84f' : '#ffffff', crit);
  FX.feedback(src === 'flash' ? 'small' : crit ? 'large' : 'medium', e.x, e.y - e.bodyOff, e.def.colors);
  if (src !== 'flash') FX.anim('hit', e.x + rand(-3, 3), e.y - e.bodyOff + rand(-3, 3), 26);
  Sfx.play(crit ? 'crit' : 'hit');
  if (e.hp <= 0) killEnemy(e);
}

function killEnemy(e) {
  const g = Game, p = g.player;
  e.dead = true; g.kills++;
  FX.feedback('large', e.x, e.y - e.bodyOff, e.def.colors); Sfx.play('kill');
  FX.anim(e.def.boss ? 'bossBurst' : 'poof', e.x, e.y - e.bodyOff, e.def.boss ? 14 : 18);
  g.gainXp(e.xp); FX.text(e.x, e.y - 32, '+' + e.xp + ' XP', '#c08cff');
  if (p.weaponPower() === 'blood') { const h = p.heal(p.stats.maxHp * 0.1); if (h >= 1) FX.text(p.x, p.y - 24, '+' + Math.round(h), '#d13c3c'); }
  // если тень умерла в стене, лут падает к герою
  let lx = e.x, ly = e.y;
  if (boxSolid(g.map, lx - 2, ly - 2, lx + 2, ly + 2, true)) { lx = p.x; ly = p.y; }
  const gold = randi(e.def.gold[0], e.def.gold[1]), coins = Math.min(4, Math.max(1, Math.ceil(gold / 4)));
  for (let i = 0; i < coins; i++) dropPickup('coin', lx, ly, { amount: Math.max(1, Math.round(gold / coins)) });
  const embers = e.type === 'shadow' ? 2 : e.type === 'wisp' ? 2 + Math.ceil((e.stolen || 0) / 8) : e.def.boss ? 0 : 1;
  for (let i = 0; i < embers; i++) dropPickup('ember', lx, ly, { amount: randi(6, 10) });
  if (Math.random() < (e.def.elite ? 0.6 : e.def.boss ? 1 : 0.07)) {
    const r = Math.random(), ptype = r < 0.42 ? 'heal' : r < 0.62 ? 'oil' : r < 0.74 ? 'light' : r < 0.87 ? 'big' : r < 0.94 ? 'power' : 'guard';
    dropPickup('potion', lx, ly, { ptype });
  }
  const mats = matDrops(e);
  for (const k in mats) dropPickup('mat', lx, ly, { mat: k, amount: mats[k] });
  if (e.type === 'boss') dropPickup('item', lx, ly, { item: fixedItem('devourer_heart') });
  if (e.type === 'rift') dropPickup('item', lx, ly, { item: fixedItem('void_blade') });
  if (e.type === 'treant') dropPickup('item', lx, ly, { item: fixedItem('storm_blade') });
  if (e.type === 'frost') dropPickup('item', lx, ly, { item: fixedItem('winter_heart') });
  if (e.type === 'king') dropPickup('item', lx, ly, { item: fixedItem('king_crown') });
  const impl = BOSS_IMPL[e.type]; // свои трофеи и смерть (слизни Мира Слизней)
  if (impl && impl.loot) impl.loot(e, lx, ly);
  if (impl && impl.onDeath) impl.onDeath(e, lx, ly);
  if (e.type !== 'obelisk' && (e.def.boss || e.def.elite || Math.random() < 0.05)) {
    const slot = pick(SLOT_LIST);
    dropPickup('item', lx, ly, { item: makeItem(slot, e.level, rollRarity(Math.random, e.def.boss ? 4 : e.def.elite ? 2 : 1)) });
  }
  g.onKill(e);
}

// ---------- босс ----------
function setupBoss(e) {
  e.shield = true; e.shieldT = 0; e.phase = 1; e.cycle = 0; e.atkT = 2.5; e.summonT = 8;
  e.eyeOpen = 1; e.homeX = e.x; e.homeY = e.y; e.volley = 0; e.volleyT = 0; e.hw = 14; e.hh = 8;
}
function bossFlashed(e) {
  if (BOSS_IMPL[e.type]) { BOSS_IMPL[e.type].flash(e); return; }
  if (e.type === 'king') { if (!e.obelisksUp) e.stun = Math.max(e.stun, 0.8); return; }
  if (e.type === 'necro') { e.stun = Math.max(e.stun, 1.0); return; }
  if (!e.shield) { e.stun = Math.max(e.stun, 0.6); return; }
  e.shield = false; e.shieldT = 4.5; e.stun = 1.5;
  Sfx.play('shield'); FX.text(e.x, e.y - 46, 'ЩИТ РАЗРУШЕН!', '#fff4b0', true);
  FX.feedback('large', e.x, e.y - 18, ['#c08cff', '#fff4b0', '#ffffff']);
}
function updateBoss(e, dt) {
  const g = Game, p = g.player;
  e.flash -= dt; e.anim += dt; e.contactCd -= dt;
  if (!e.shield) { e.shieldT -= dt; if (e.shieldT <= 0) { e.shield = true; Sfx.play('shield'); FX.text(e.x, e.y - 46, 'Щит восстановлен', '#c08cff'); } }
  if (e.phase === 1 && e.hp < e.maxHp * 0.5) {
    e.phase = 2; e.summonT = 2; FX.addTrauma(0.8); Sfx.play('boss'); g.toast('Пожиратель в ярости!', '#c08cff');
  }
  if (e.stun > 0) { e.stun -= dt; e.eyeOpen = lerp(e.eyeOpen, 0.15, 0.2); }
  else {
    e.eyeOpen = lerp(e.eyeOpen, 1, 0.1);
    const tx = e.phase === 2 ? lerp(e.homeX, p.x, 0.35) : e.homeX + Math.sin(e.anim * 0.6) * 30;
    const ty = e.phase === 2 ? lerp(e.homeY, p.y, 0.35) : e.homeY + Math.sin(e.anim * 0.9) * 14;
    e.x += (tx - e.x) * Math.min(1, dt * 0.8); e.y += (ty - e.y) * Math.min(1, dt * 0.8);
    e.atkT -= dt;
    if (e.atkT <= 0) bossAttack(e);
    if (e.volley > 0) {
      e.volleyT -= dt;
      if (e.volleyT <= 0) {
        e.volley--; e.volleyT = 0.28;
        const a0 = Math.atan2(p.cy - (e.y - 18), p.x - e.x);
        for (const s of [-0.22, 0, 0.22]) g.projs.push({ x: e.x, y: e.y - 18, vx: Math.cos(a0 + s) * 115, vy: Math.sin(a0 + s) * 115, r: 3, owner: 'enemy', kind: 'orb', atk: e.atk * 0.8, life: 3 });
        Sfx.play('shoot');
      }
    }
    if (e.phase === 2) {
      e.summonT -= dt;
      if (e.summonT <= 0) {
        e.summonT = 14;
        const alive = g.enemies.filter(q => q.type === 'shadow' && !q.dead).length;
        for (let i = 0; i < Math.min(2, 3 - alive); i++) {
          const s = makeEnemy('shadow', 6, e.x + (i ? 30 : -30), e.y + 10); s.aggro = true; g.enemies.push(s);
          FX.burst(s.x, s.y - 6, 12, ['#3a1e5a', '#c08cff'], 50, 0.5);
        }
      }
    }
  }
  if (dist(p.x, p.y, e.x, e.y - 6) < 22 && e.contactCd <= 0) { if (hurtPlayer(e.atk, e.x, e.y)) e.contactCd = 1; }
}
function bossAttack(e) {
  const g = Game, p = g.player, fast = e.phase === 2 ? 0.7 : 1, cx = e.x, cy = e.y - 18;
  const kind = ['ring', 'volley', 'slam'][e.cycle % 3]; e.cycle++;
  if (kind === 'ring') {
    const n = e.phase === 2 ? 18 : 14, off = Math.random();
    for (let i = 0; i < n; i++) { const a = (i + off) / n * Math.PI * 2; g.projs.push({ x: cx, y: cy, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, r: 3, owner: 'enemy', kind: 'orb', atk: e.atk * 0.8, life: 4 }); }
    Sfx.play('boss'); FX.addTrauma(0.2); e.atkT = 2.0 * fast;
  } else if (kind === 'volley') { e.volley = e.phase === 2 ? 5 : 3; e.volleyT = 0; e.atkT = 2.0 * fast; }
  else {
    const n = e.phase === 2 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const t = 0.9 + i * 0.18;
      g.telegraphs.push({ x: p.x + (i ? rand(-34, 34) : p.kbx * 0), y: p.y + (i ? rand(-26, 26) : 0), r: 16, t, max: t, atk: e.atk * 1.3 });
    }
    e.atkT = 2.4 * fast;
  }
}

// ---------- рисование ----------
function drawEnemy(ctx, e, camX, camY) {
  if (BOSS_IMPL[e.type]) return BOSS_IMPL[e.type].draw(ctx, e, camX, camY);
  if (e.type === 'king') return drawKing(ctx, e, camX, camY);
  if (e.type === 'necro') return drawNecro(ctx, e, camX, camY);
  if (e.def.ai === 'grave') return drawGraveEnemy(ctx, e, camX, camY);
  if (e.def.ai === 'brooms') return drawBackroomsEnemy(ctx, e, camX, camY);
  if (e.type === 'obelisk') return drawObelisk(ctx, e, camX, camY);
  if (e.def.boss) return drawBoss(ctx, e, camX, camY);
  const set = SPR[e.def.sprite];
  let frame = Math.floor(e.anim * (e.type === 'bat' ? 10 : 4)) % 2;
  if (e.type === 'slime' || e.type === 'slimeRed') frame = e.hopT > 0 ? 0 : Math.floor(e.anim * 2.5) % 2;
  const lift = e.type === 'bat' ? Math.round(Math.sin(e.anim * 5) * 2) - 5 : e.type === 'mage' ? Math.round(Math.sin(e.anim * 3) * 1.5) - 3 : 0;
  drawShadow(ctx, e.x, e.y, camX, camY, Math.round(e.r * 1.4));
  let alpha = 1;
  if (isShadowlike(e)) alpha = shadowVulnerable(e) ? 0.95 : 0.5 + Math.sin(e.anim * 5) * 0.1;
  const white = e.flash > 0 || (e.state === 'windup' && Math.floor(e.t * 16) % 2 === 0) || (e.castT > 0 && Math.floor(e.castT * 18) % 2 === 0);
  const art = monArt(e.def.sprite);
  if (art) { // модель из Blender
    const ps = monPose(e);
    drawMonFrame(ctx, art, ps.i, e.x, e.y + ps.lift, camX, camY, { flip: ps.flip, white, alpha });
    drawEnemyBars(ctx, e, camX, camY, art.h - art.foot + 2 - ps.lift);
    return;
  }
  drawSprite(ctx, set[frame], e.x, e.y + lift, camX, camY, white, alpha);
  if (e.stun > 0) { // звёздочки оглушения
    for (let i = 0; i < 3; i++) { const a = Game.time * 6 + i * 2.1; ctx.fillStyle = '#fff4b0'; ctx.fillRect(Math.round(e.x + Math.cos(a) * 6 - camX), Math.round(e.y - 17 + lift + Math.sin(a) * 2 - camY), 1, 1); }
  }
  if (e.hp < e.maxHp || e.def.elite) {
    const w = e.def.elite ? 18 : 12, x = Math.round(e.x - w / 2 - camX), y = Math.round(e.y - 18 + lift - camY - (e.def.elite ? 2 : 0));
    ctx.fillStyle = PAL['0']; ctx.fillRect(x - 1, y - 1, w + 2, 3);
    ctx.fillStyle = e.def.elite ? '#ff8c5a' : '#d13c3c'; ctx.fillRect(x, y, Math.max(0, Math.round(w * e.hp / e.maxHp)), 1);
  }
}
// звёздочки оглушения и полоска здоровья над моделью высотой top
function drawEnemyBars(ctx, e, camX, camY, top) {
  if (e.stun > 0) for (let i = 0; i < 3; i++) { const a = Game.time * 6 + i * 2.1; ctx.fillStyle = '#fff4b0'; ctx.fillRect(Math.round(e.x + Math.cos(a) * 6 - camX), Math.round(e.y - top + 1 + Math.sin(a) * 2 - camY), 1, 1); }
  if (e.hp < e.maxHp || e.def.elite) {
    const w = e.def.elite ? 18 : 12, x = Math.round(e.x - w / 2 - camX), y = Math.round(e.y - top - 2 - camY - (e.def.elite ? 2 : 0));
    ctx.fillStyle = PAL['0']; ctx.fillRect(x - 1, y - 1, w + 2, 3);
    ctx.fillStyle = e.def.elite ? '#ff8c5a' : '#d13c3c'; ctx.fillRect(x, y, Math.max(0, Math.round(w * e.hp / e.maxHp)), 1);
  }
}
// глаза, которые видно и в полной темноте
function drawEnemyGlow(ctx, e, camX, camY) {
  if (e.type === 'boss') return; // глаз Пожирателя рисуется отдельно (раньше здесь отсекались все боссы, и их свечение не рисовалось)
  if (!e.def.boss && !BOSS_IMPL[e.type] && e.def.ai !== 'grave' && e.def.ai !== 'brooms' && e.type !== 'obelisk') {
    const art = monArt(e.def.sprite);
    if (art) { if (art.glow) { const ps = monPose(e); drawMonFrame(ctx, art, ps.i, e.x, e.y + ps.lift, camX, camY, { flip: ps.flip, glow: true }); } return; }
  }
  const sx = Math.round(e.x - 8 - camX), sy = Math.round(e.y - 14 - camY);
  if (BOSS_IMPL[e.type]) return BOSS_IMPL[e.type].glow(ctx, e, camX, camY);
  if (e.type === 'king') return drawKingGlow(ctx, e, camX, camY);
  if (e.type === 'necro') return drawNecroGlow(ctx, e, camX, camY);
  if (e.def.ai === 'grave') return drawGraveGlow(ctx, e, camX, camY);
  if (e.def.ai === 'brooms') return drawBackroomsGlow(ctx, e, camX, camY);
  if (e.type === 'obelisk') return;
  if (e.type === 'shadow' || e.type === 'wraith') { ctx.fillStyle = e.type === 'wraith' ? '#9cd1ff' : '#c08cff'; ctx.fillRect(sx + 6, sy + 4, 1, 1); ctx.fillRect(sx + 9, sy + 4, 1, 1); }
  else if (e.type === 'mage') { const l = Math.round(Math.sin(e.anim * 3) * 1.5) - 3; ctx.fillStyle = '#c08cff'; ctx.fillRect(sx + 6, sy + 5 + l, 1, 1); ctx.fillRect(sx + 9, sy + 5 + l, 1, 1); if (e.castT > 0) { ctx.fillStyle = '#e8e4f0'; ctx.fillRect(sx + 7, sy + 9 + l, 2, 2); } }
  else if (e.type === 'voidknight') { ctx.fillStyle = e.state === 'windup' ? '#ffffff' : '#c08cff'; ctx.fillRect(sx + 6, sy + 4, 4, 1); }
  else if (e.type === 'bat' && e.aggro) { const l = Math.round(Math.sin(e.anim * 5) * 2) - 5; ctx.fillStyle = '#ff5a5a'; ctx.fillRect(sx + 6, sy + 7 + l, 1, 1); ctx.fillRect(sx + 9, sy + 7 + l, 1, 1); }
  else if ((e.type === 'skeleton' || e.type === 'knight') && e.aggro) { ctx.fillStyle = '#ff5a5a'; ctx.fillRect(sx + 5, sy + 4, 1, 1); ctx.fillRect(sx + 10, sy + 4, 1, 1); }
}
function drawBoss(ctx, e, camX, camY) {
  const t = e.anim, bx = Math.round(e.x - camX), by = Math.round(e.y - 20 + Math.sin(t * 2) * 2 - camY);
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(bx - 14, Math.round(e.y - camY) + 2, 28, 3);
  const art = monArt('boss');
  if (art) { // тело и щупальца из Blender, глаз и щит — из кода
    drawMonFrame(ctx, art, t * 5, e.x, e.y + Math.sin(t * 2) * 2, camX, camY, { white: e.flash > 0 });
    if (art.glow) drawMonFrame(ctx, art, t * 5, e.x, e.y + Math.sin(t * 2) * 2, camX, camY, { glow: true });
  } else {
  // щупальца
  for (let k = 0; k < 6; k++) {
    const a = Math.PI / 2 + (k - 2.5) * 0.45;
    for (let j = 1; j <= 7; j++) {
      const sway = Math.sin(t * 3 + k * 1.3 + j * 0.6) * j * 0.7;
      const x = bx + Math.cos(a) * (12 + j * 3) + sway, y = by + 6 + Math.sin(a) * (8 + j * 2.4);
      ctx.fillStyle = j % 2 ? PAL['0'] : PAL['k']; const s = Math.max(1, 4 - Math.floor(j / 2));
      ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
    }
  }
  ctx.drawImage(e.flash > 0 ? SPR.boss.white : SPR.boss.img, bx - 20, by - 20);
  }
  const p = Game.player;
  drawBossEye(ctx, bx, by - 2, Math.atan2(p.cy - e.y + 20, p.x - e.x), e.eyeOpen, e.shield);
  if (e.shield) { // вращающийся щит
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * Math.PI * 2 + t * 1.5, r = 23 + Math.sin(t * 4 + i) * 1;
      if (i % 4 === 3) continue;
      ctx.fillStyle = i % 2 ? PAL['m'] : PAL['l'];
      ctx.fillRect(Math.round(bx + Math.cos(a) * r), Math.round(by + Math.sin(a) * r * 0.9), 1, 1);
    }
  }
}

// ---------- суперсилы мечей и статусы (горение, замедление) ----------
// урон от статусов уважает все щиты: тьму Некроманта, обелиски, щит Пожирателя, неуязвимость теней
function statusDamage(e, n, color) {
  if (e.dead || e.buried) return;
  const impl = BOSS_IMPL[e.type];
  if (impl && impl.immune && impl.immune(e)) return;
  if (e.type === 'necro' && !necroVulnerable()) return;
  if (e.type === 'king' && e.obelisksUp) return;
  if (isShadowlike(e) && !shadowVulnerable(e)) return;
  if (e.type === 'boss' && e.shield) n = Math.max(1, Math.round(n * 0.2));
  n = Math.max(1, Math.round(n)); e.hp -= n;
  FX.text(e.x + rand(-4, 4), e.y - e.bodyOff - 10, String(n), color);
  if (e.hp <= 0) killEnemy(e);
}
function weaponPower(e, dmg) {
  const g = Game, p = g.player, pw = p.weaponPower();
  if (!pw || e.dead) return;
  if (pw === 'fire') { e.burn = 3; e.burnDmg = Math.max(1, p.effAtk() * 0.25); }
  else if (pw === 'frost') { e.slow = 2; FX.burst(e.x, e.y - e.bodyOff, 6, ['#9cd1ff', '#e8e4f0'], 40, 0.4); }
  else if (pw === 'slime') { e.slow = 2; FX.burst(e.x, e.y - e.bodyOff, 6, ['#8fd14f', '#e8ff9a'], 40, 0.4); } // вязкость
  else if (pw === 'light') { p.light = Math.min(p.stats.maxLight, p.light + 3); }
  else if (pw === 'storm' && Math.random() < 0.3) { // цепная молния к двум ближайшим
    const near = g.enemies.filter(o => o !== e && !o.dead && !o.buried && dist(o.x, o.y, e.x, e.y) < 70).sort((a, b) => dist(a.x, a.y, e.x, e.y) - dist(b.x, b.y, e.x, e.y)).slice(0, 2);
    let from = e;
    for (const o of near) { g.zaps.push({ x1: from.x, y1: from.y - from.bodyOff, x2: o.x, y2: o.y - o.bodyOff, life: 0.18 }); statusDamage(o, dmg * 0.5, '#fff4b0'); from = o; }
    g.zaps.push({ x1: p.x, y1: p.cy - 10, x2: e.x, y2: e.y - e.bodyOff, life: 0.12 });
    Sfx.play('bolt');
  }
}
function tickStatus(e, dt) {
  if (e.burn > 0) {
    e.burn -= dt; e.burnTick = (e.burnTick || 0) - dt;
    if (Math.random() < 0.4) FX.parts.push({ x: e.x + rand(-5, 5), y: e.y - rand(2, 14), vx: rand(-4, 4), vy: -24, life: 0.4, max: 0.4, c: pick(['#ff8c5a', '#d13c3c', '#ffd84f']), s: 1, g: 0 });
    if (e.burnTick <= 0) { e.burnTick = 0.5; const impl = BOSS_IMPL[e.type]; statusDamage(e, e.burnDmg * (impl && impl.mult ? impl.mult(e, 'burn') : 1), '#ff8c5a'); }
  }
  if (e.slow > 0) { e.slow -= dt; if (Math.random() < 0.2) FX.parts.push({ x: e.x + rand(-6, 6), y: e.y - rand(0, 14), vx: 0, vy: 8, life: 0.5, max: 0.5, c: pick(['#9cd1ff', '#e8e4f0']), s: 1, g: 0 }); }
}
function drawZap(ctx, z, camX, camY) {
  const n = Math.max(2, Math.ceil(dist(z.x1, z.y1, z.x2, z.y2) / 6));
  let px0 = z.x1 - camX, py0 = z.y1 - camY;
  ctx.fillStyle = Math.random() < 0.5 ? '#fff4b0' : '#ffffff';
  for (let i = 1; i <= n; i++) {
    const t = i / n, x = lerp(z.x1, z.x2, t) - camX + (i < n ? rand(-3, 3) : 0), y = lerp(z.y1, z.y2, t) - camY + (i < n ? rand(-3, 3) : 0);
    const steps = Math.ceil(Math.hypot(x - px0, y - py0));
    for (let k = 0; k <= steps; k++) ctx.fillRect(Math.round(lerp(px0, x, k / steps)), Math.round(lerp(py0, y, k / steps)), 1, 1);
    px0 = x; py0 = y;
  }
}
