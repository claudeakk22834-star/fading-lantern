'use strict';
// ============================================================
// Новый год в Аркхольме (по дате мира с 20 декабря по 14 января).
// На площади — ёлка, на крышах — гирлянды, в городе играет новогодняя музыка. У ёлки — Дед Мороз:
// сюжет «Звезда для ёлки» (пять подарков в лесу → Король Сугробов в Морозной лощине → Звезда) ведёт
// к новогодней концовке «Новогодняя ночь». В лесу — злые снеговики и ледяные пакостники,
// под ёлкой каждый праздничный день появляется подарок. Новогодние вещи: свитер, посох-сосулька, шапка, мандарины.
// ============================================================

// ---------- даты ----------
// праздник по дате мира; в тестовой версии его можно включить или выключить вручную (Game.nyOverride)
function isNewYear() {
  if (Game.nyOverride === true || Game.nyOverride === false) return Game.nyOverride;
  const d = gameDate(), m = d.getMonth(), day = d.getDate();
  return (m === 11 && day >= 20) || (m === 0 && day <= 14);
}
const nyDayKey = () => { const d = gameDate(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

// ---------- места ----------
const NY = {
  TREE: { x: 13, y: 23.3 },      // ёлка на площади Аркхольма (левее Вечного огня)
  FROST: { x: 14.6, y: 25.8 },   // Дед Мороз
  DAILY: { x: 11.6, y: 24.2 },   // подарок под ёлкой
  HOLLOW: { x: 42, y: 12, r: 5 }, // Морозная лощина: логово Короля Сугробов
  GIFTS: 5,
};
Object.assign(REGIONS, { ny_hollow: { name: 'Морозная лощина', ambient: 0.4, drain: 0.3 } });
NPCS.frostfather = { name: 'Дед Мороз', sprite: 'frostfather' };

// ---------- задание ----------
Object.assign(QUESTS, {
  q_ny: { title: 'Звезда для ёлки', desc: 'Помоги Деду Морозу', type: 'flag', target: 'nyDone', count: 1, xp: 300, gold: 150, item: 'ny_hat', text: () => NewYear.questText() },
});

// ---------- вещи ----------
Object.assign(FIXED_ITEMS, {
  ny_hat: () => ({ slot: 'amulet', name: 'Шапка Деда Мороза', rarity: 'legendary', ilvl: 8, icon: 'ny_hat', warm: 0.3, mods: [{ stat: 'maxHp', kind: 'flat', value: 30 }, { stat: 'lightRegen', kind: 'flat', value: 1.2 }, { stat: 'crit', kind: 'flat', value: 0.05 }], value: 300 }),
  ny_sweater: () => ({ slot: 'armor', name: 'Свитер с оленями', rarity: 'epic', ilvl: 7, icon: 'ny_sweater', warm: 0.4, mods: [{ stat: 'def', kind: 'flat', value: 7 }, { stat: 'maxHp', kind: 'flat', value: 35 }], value: 220 }),
  ny_staff: () => ({ slot: 'weapon', name: 'Посох-сосулька', rarity: 'epic', ilvl: 8, power: 'frost', icon: 'ny_staff', mods: [{ stat: 'atk', kind: 'flat', value: 11 }, { stat: 'crit', kind: 'flat', value: 0.05 }], value: 260 }),
  ny_mandarin: () => ({ slot: 'consumable', use: 'mandarin', name: 'Мандарин', rarity: 'uncommon', ilvl: 1, icon: 'ny_mandarin', mods: [], value: 6 }),
});
Object.assign(ITEM_DESC, {
  ny_hat: 'Красная, с белой опушкой. Пока она на голове, фонарь горит веселее, а мороз кусает вполсилы.',
  ny_sweater: 'Колючий, тёплый и с оленями. Связан к празднику, а держит удар не хуже кольчуги.',
  ny_staff: 'Сосулька с крыши самого Деда Мороза. Не тает и примораживает врагов.',
  ny_mandarin: 'Пахнет Новым годом. Лечит и бодрит.',
});
SL_DRINK.mandarin = { text: 'Лечит 35% здоровья, +25% света', verb: 'Съеден', label: 'Съесть', act: p => { const h = p.heal(p.stats.maxHp * 0.35); p.light = Math.min(p.stats.maxLight, p.light + p.stats.maxLight * 0.25); FX.text(p.x, p.y - 24, '+' + Math.round(h), '#ff8c5a'); } };

// ---------- Дед Мороз: красная шуба с белой опушкой, борода, шапка с помпоном ----------
HAIR_STYLES.frost = {
  down: ['.......04.......', '.....0ggg0......', '....0gggggg0....', '...0444444440...', '...0888888880...', '...08E8888E80...', '...0444884440...', '...0444444440...'],
  up: ['.......04.......', '.....0ggg0......', '....0gggggg0....', '...0444444440...', '...0444444440...', '...0444444440...', '...0044444400...', '....00444400....'],
  side: ['......04........', '....0ggg0.......', '...0ggggg0......', '...04444440.....', '...04488880.....', '...0448E880.....', '...04444440.....', '....0444440.....'],
  body: { down: { 0: '...0g444444g0...', 1: '..04g444444g40..' }, side: { 0: '....0444440.....' } },
};
function buildNYSprites() {
  if (SPR.frostfather) return;
  SPR.frostfather = buildChar({ '9': 'g', 'a': '4', '5': 'f' }, 'frost');
}

// ---------- монстры ----------
Object.assign(ENEMIES, {
  evilsnowman: { name: 'Злой снеговик', sprite: 'skeleton', hw: 6, hh: 4, r: 8, speed: 24, stats: L => ({ hp: 40 + 14 * (L - 1), atk: 7 + 2 * (L - 1), def: 2 + (L - 1) * 0.6, xp: 16 + 4 * (L - 1) }), gold: [2, 6], colors: ['#e8f2fa', '#9cd1ff', '#ff8c5a'] },
  iceimp: { name: 'Ледяной пакостник', sprite: 'skeleton', hw: 4, hh: 3, r: 6, speed: 62, stats: L => ({ hp: 26 + 9 * (L - 1), atk: 6 + 1.8 * (L - 1), def: 1 + (L - 1) * 0.4, xp: 14 + 3 * (L - 1) }), gold: [2, 5], colors: ['#9cd1ff', '#e8f6ff', '#4f7fd1'] },
  snowking: { name: 'Король Сугробов', sprite: 'skeleton', hw: 12, hh: 7, r: 16, speed: 26, boss: true, stats: L => ({ hp: 700 + 80 * L, atk: 9 + Math.round(2 * L), def: 4 + Math.floor(L * 0.5), xp: 400 + 40 * L }), gold: [150, 150], colors: ['#e8f2fa', '#9cd1ff', '#ffd84f', '#ffffff'] },
});
const SNOW_C = { O: '#0d0b14', W: '#f2f7fb', S: '#c4d6e6', D: '#8aa4c0' };
// снежный ком с тенью и бликом
function snowBall(c, x, y, r, white) {
  c.fillStyle = SNOW_C.O; pixelCircle(c, x, y, r + 1);
  c.fillStyle = white ? '#ffffff' : SNOW_C.D; pixelCircle(c, x, y, r);
  if (white) return;
  c.fillStyle = SNOW_C.S; pixelCircle(c, x - Math.round(r * 0.15), y - Math.round(r * 0.15), Math.max(1, r - 1));
  c.fillStyle = SNOW_C.W; pixelCircle(c, x - Math.round(r * 0.3), y - Math.round(r * 0.3), Math.max(1, Math.round(r * 0.6)));
}
// злой снеговик: три кома, ведро на голове, красный шарф, нос-морковка, руки-ветки
function drawEvilSnowman(c, e, camX, camY, white) {
  const X = Math.round(e.x - camX), Y = Math.round(e.y - camY), f = e.face || 1, t = e.anim || 0, aim = e.state === 'throw';
  const bob = Math.round(Math.sin(t * 4) * 0.6), P = (x, y, w, h, col) => { c.fillStyle = white ? '#ffffff' : col; c.fillRect(f > 0 ? X + x : X - x - w, Y + bob + y, w, h); };
  snowBall(c, X, Y - 7 + bob, 7, white); snowBall(c, X, Y - 18 + bob, 5, white); snowBall(c, X, Y - 27 + bob, 4, white);
  for (const yy of [-20, -16, -9]) P(0, yy, 1, 1, SNOW_C.O); // пуговицы-угольки
  P(-5, -23, 10, 2, '#7a1e2b'); P(-5, -23, 10, 1, '#d13c3c'); P(-6 + (f > 0 ? 0 : 0), -22, 2, 4, '#d13c3c'); // шарф
  P(-1, -29, 1, 1, SNOW_C.O); P(2, -29, 1, 1, SNOW_C.O); P(-2, -31, 2, 1, SNOW_C.O); P(2, -31, 2, 1, SNOW_C.O); // злые брови и глаза
  P(3, -28, 3, 1, '#ff8c5a'); P(5, -28, 1, 1, '#a8442a'); // морковка
  P(-1, -26, 1, 1, SNOW_C.O); P(1, -25, 2, 1, SNOW_C.O); // кривая ухмылка
  P(-4, -36, 8, 4, SNOW_C.O); P(-3, -35, 6, 3, '#5a5a6a'); P(-3, -35, 2, 3, '#9a9aaa'); P(-5, -33, 10, 1, SNOW_C.O); // ведро
  // руки-ветки: при броске задняя рука поднята со снежком
  P(5, -19, 4, 1, '#5a2a1e'); P(8, -20, 1, 1, '#5a2a1e');
  if (aim) { P(-8, -27, 1, 8, '#5a2a1e'); P(-9, -30, 3, 3, SNOW_C.O); P(-8, -29, 1, 1, '#ffffff'); }
  else { P(-9, -18, 4, 1, '#5a2a1e'); P(-10, -19, 1, 1, '#5a2a1e'); }
}
// ледяной пакостник: маленький, голубой, с рожками-сосульками и острыми ушами
function drawIceImp(c, e, camX, camY, white) {
  const X = Math.round(e.x - camX), Y = Math.round(e.y - camY), f = e.face || 1, t = e.anim || 0;
  const hop = e.state === 'dash' ? -2 : Math.round(-Math.abs(Math.sin(t * 12)) * 2), P = (x, y, w, h, col) => { c.fillStyle = white ? '#ffffff' : col; c.fillRect(f > 0 ? X + x : X - x - w, Y + hop + y, w, h); };
  const B = '#4f9fe8', L = '#9cd1ff', O = '#0d0b14';
  P(-4, -10, 8, 9, O); P(-3, -9, 6, 7, B); P(-3, -9, 2, 5, L); // тельце
  P(-3, -2, 2, 2, O); P(1, -2, 2, 2, O); // лапки
  P(-4, -16, 8, 7, O); P(-3, -15, 6, 5, L); // голова
  P(-5, -15, 2, 2, O); P(-6, -16, 2, 1, L); P(3, -15, 2, 2, O); P(4, -16, 2, 1, L); // уши
  P(-2, -19, 1, 3, '#e8f6ff'); P(2, -19, 1, 3, '#e8f6ff'); // рожки-сосульки
  P(0, -13, 1, 1, e.state === 'aim' ? '#ffffff' : '#ffd84f'); P(2, -13, 1, 1, e.state === 'aim' ? '#ffffff' : '#ffd84f'); // глаза
  P(0, -11, 3, 1, O); P(1, -11, 1, 1, '#ffffff'); // ухмылка с клыком
  P(-6, -6, 3, 1, B); P(-7, -7, 1, 1, '#e8f6ff'); // хвост
}
// общий шаг для снежных монстров: брожение, пока героя не заметили
function nyWander(e, dt, sp) {
  e.wt = (e.wt || 0) - dt;
  if (e.wt <= 0) { e.wt = rand(1.2, 2.8); const a = Math.random() * Math.PI * 2, go = Math.random() < 0.6 && dist(e.x, e.y, e.hx, e.hy) < 50; e.wvx = go ? Math.cos(a) * sp * 0.35 : (e.hx - e.x) * 0.3; e.wvy = go ? Math.sin(a) * sp * 0.35 : (e.hy - e.y) * 0.3; }
  moveBox(Game.map, e, ((e.wvx || 0) + e.kbx) * dt, ((e.wvy || 0) + e.kby) * dt);
}
function nySpot(g, p, e, range) { // заметил ли героя
  const d = dist(e.x, e.y, p.x, p.y);
  if (!e.aggro && d < range && losClear(g.map, e.x, e.y - 6, p.x, p.cy)) { e.aggro = true; FX.text(e.x, e.y - 34, '!', '#ff5a5a'); }
  if (e.aggro && d > range * 2.2) e.aggro = false;
  return d;
}
const fireMult = (e, src) => (src === 'bolt' ? 1.6 : src === 'burn' ? 1.8 : 1); // снег тает от огня
BOSS_IMPL.evilsnowman = {
  setup(e) { Object.assign(e, { state: 'walk', t: rand(0.8, 1.6), bodyOff: 14, face: 1 }); },
  immune: () => false, mult: fireMult,
  flash(e) { e.stun = Math.max(e.stun, 1.2); FX.text(e.x, e.y - 34, 'ТАЕТ!', '#9cd1ff'); },
  update(e, dt) {
    if (slTick(e, dt)) return;
    const g = Game, p = g.player, d = nySpot(g, p, e, 120);
    if (!e.aggro) return nyWander(e, dt, e.def.speed);
    const ux = (p.x - e.x) / (d || 1), uy = (p.y - e.y) / (d || 1);
    e.face = ux >= 0 ? 1 : -1;
    if (e.state === 'throw') {
      e.t -= dt;
      if (e.t <= 0) {
        const sy = e.y - 22, dd = Math.hypot(p.x - e.x, p.cy - sy) || 1;
        g.projs.push({ x: e.x + e.face * 6, y: sy, vx: (p.x - e.x) / dd * 118, vy: (p.cy - sy) / dd * 118, r: 3, owner: 'enemy', kind: 'snowball', atk: e.atk, life: 2.4 });
        Sfx.play('swing'); e.state = 'walk'; e.t = rand(1.6, 2.6);
      }
      return;
    }
    const want = d < 50 ? -1 : d > 92 ? 1 : 0; // держится на расстоянии броска
    moveBox(g.map, e, (ux * want * e.def.speed + e.kbx) * dt, (uy * want * e.def.speed + e.kby) * dt);
    e.t -= dt; if (e.t <= 0 && d < 170) { e.state = 'throw'; e.t = 0.55; }
    if (d < e.r + 5 && e.contactCd <= 0 && hurtPlayer(e.atk * 0.7, e.x, e.y, { chill: 6 })) e.contactCd = 1;
  },
  draw(ctx, e, camX, camY) { drawShadow(ctx, e.x, e.y, camX, camY, 9); drawEvilSnowman(ctx, e, camX, camY, e.flash > 0); drawEnemyBars(ctx, e, camX, camY, 42); },
  glow(ctx, e, camX, camY) { if (!e.aggro) return; const f = e.face || 1, X = Math.round(e.x - camX), Y = Math.round(e.y - camY); ctx.fillStyle = 'rgba(255,90,90,0.5)'; ctx.fillRect(f > 0 ? X - 1 : X - 2, Y - 29, 4, 1); },
  loot(e, x, y) { if (Math.random() < 0.3) dropPickup('item', x, y, { item: fixedItem('ny_mandarin') }); },
};
BOSS_IMPL.iceimp = {
  setup(e) { Object.assign(e, { state: 'skulk', t: rand(1, 2), bodyOff: 8, face: 1, orb: Math.random() * 6.28, odir: Math.random() < 0.5 ? 1 : -1 }); },
  immune: () => false, mult: fireMult,
  flash(e) { e.stun = Math.max(e.stun, 1.4); e.state = 'skulk'; FX.text(e.x, e.y - 24, 'ОСЛЕП!', '#fff4b0'); },
  update(e, dt) {
    if (slTick(e, dt)) return;
    const g = Game, p = g.player, d = nySpot(g, p, e, 110);
    if (!e.aggro) return nyWander(e, dt, e.def.speed);
    const ux = (p.x - e.x) / (d || 1), uy = (p.y - e.y) / (d || 1);
    if (e.state !== 'dash') e.face = ux >= 0 ? 1 : -1;
    if (e.state === 'skulk') { // кружит вокруг героя и выжидает
      e.orb += dt * 1.7 * e.odir;
      const tx = p.x + Math.cos(e.orb) * 46, ty = p.y + Math.sin(e.orb) * 30, dd = dist(e.x, e.y, tx, ty) || 1;
      moveBox(g.map, e, ((tx - e.x) / dd * e.def.speed + e.kbx) * dt, ((ty - e.y) / dd * e.def.speed + e.kby) * dt);
      e.t -= dt; if (e.t <= 0) { e.state = 'aim'; e.t = 0.35; e.lx = ux; e.ly = uy; Sfx.play('tick'); }
    } else if (e.state === 'aim') { e.t -= dt; if (e.t <= 0) { e.state = 'dash'; e.t = 0.28; Sfx.play('dash'); } }
    else if (e.state === 'dash') {
      e.t -= dt; moveBox(g.map, e, e.lx * 210 * dt, e.ly * 210 * dt);
      if (d < e.r + 7 && e.contactCd <= 0 && hurtPlayer(e.atk, e.x, e.y, { drain: 8, chill: 4 })) { e.contactCd = 0.8; FX.text(p.x, p.y - 34, 'свет украден!', '#9cd1ff'); }
      if (e.t <= 0) { e.state = 'flee'; e.t = 0.55; }
    } else { e.t -= dt; moveBox(g.map, e, (-ux * e.def.speed * 1.2 + e.kbx) * dt, (-uy * e.def.speed * 1.2 + e.kby) * dt); if (e.t <= 0) { e.state = 'skulk'; e.t = rand(1.2, 2.2); e.odir = -e.odir; } }
  },
  draw(ctx, e, camX, camY) { drawShadow(ctx, e.x, e.y, camX, camY, 6); drawIceImp(ctx, e, camX, camY, e.flash > 0); drawEnemyBars(ctx, e, camX, camY, 26); },
  glow(ctx, e, camX, camY) { ctx.fillStyle = 'rgba(156,209,255,0.35)'; pixelCircle(ctx, Math.round(e.x - camX), Math.round(e.y - camY) - 9, 6); },
  loot(e, x, y) { if (Math.random() < 0.2) dropPickup('item', x, y, { item: fixedItem('ny_mandarin') }); },
};
// Король Сугробов: огромный снеговик в ледяной короне со скипетром-сосулькой.
// Залп снежков веером, катится огромным комом (сначала линия-предупреждение), прыгает и бьёт ледяным кольцом.
// На половине здоровья лепит двух злых снеговиков. Вспышка ослепляет, огонь бьёт сильнее.
BOSS_IMPL.snowking = {
  setup(e) { Object.assign(e, { state: 'walk', t: 1.6, phase: 1, cycle: 0, bodyOff: 26, face: 1, z: 0, roll: 0 }); },
  immune: () => false,
  mult: (e, src) => fireMult(e, src) * (e.state === 'dizzy' ? 1.35 : 1),
  flash(e) { if (e.state === 'roll' || e.state === 'jump') return; e.stun = Math.max(e.stun, 1.2); FX.text(e.x, e.y - 52, 'ОСЛЕП!', '#fff4b0'); },
  update(e, dt) {
    if (slTick(e, dt)) return;
    const g = Game, p = g.player, d = dist(e.x, e.y, p.x, p.y), ux = (p.x - e.x) / (d || 1), uy = (p.y - e.y) / (d || 1);
    e.aggro = true;
    if (e.phase === 1 && e.hp < e.maxHp * 0.5) { // лепит подмогу
      e.phase = 2; FX.screenFlash(0.35, '#9cd1ff'); Sfx.play('boss'); FX.addTrauma(0.5); g.toast('Король Сугробов лепит снеговиков!', '#9cd1ff');
      for (const s of [-1, 1]) { const a = makeEnemy('evilsnowman', e.level, e.x + s * 50, e.y + 20); a.summoned = true; a.aggro = true; g.enemies.push(a); FX.burst(a.x, a.y - 14, 14, ['#ffffff', '#c4d6e6'], 60, 0.6); }
    }
    const fast = e.phase === 2 ? 1.25 : 1;
    if (e.state === 'walk') {
      e.face = ux >= 0 ? 1 : -1;
      moveBox(g.map, e, (ux * e.def.speed * fast + e.kbx) * dt, (uy * e.def.speed * fast + e.kby) * dt);
      e.t -= dt;
      if (e.t <= 0) {
        const k = e.cycle++ % 3;
        if (k === 0) { e.state = 'windup'; e.t = 0.6; }
        else if (k === 1) { e.state = 'aimroll'; e.t = 0.85; e.lx = ux; e.ly = uy; Sfx.play('tick'); }
        else { e.state = 'jump'; e.t = 0.75; e.jx = e.x; e.jy = e.y; e.tx = p.x; e.ty = p.y; g.telegraphs.push({ x: p.x, y: p.y, r: 34, t: 0.75, max: 0.75, atk: e.atk * 1.2, col: '#9cd1ff', colors: ['#ffffff', '#9cd1ff'] }); Sfx.play('swing'); }
      }
    } else if (e.state === 'windup') { // залп снежков веером
      e.t -= dt;
      if (e.t <= 0) {
        const n = e.phase === 2 ? 7 : 5, a = Math.atan2(p.cy - (e.y - 30), p.x - e.x);
        for (let i = 0; i < n; i++) { const aa = a + (i - (n - 1) / 2) * 0.2; g.projs.push({ x: e.x, y: e.y - 30, vx: Math.cos(aa) * 120 * fast, vy: Math.sin(aa) * 120 * fast, r: 3, owner: 'enemy', kind: 'snowball', atk: e.atk * 0.8, life: 3 }); }
        Sfx.play('shoot'); e.state = 'walk'; e.t = 1.6;
      }
    } else if (e.state === 'aimroll') { e.t -= dt; if (e.t <= 0) { e.state = 'roll'; e.t = 1.6; e.bounce = 0; Sfx.play('dash'); FX.addTrauma(0.3); } }
    else if (e.state === 'roll') { // катится огромным комом, отскакивает от стен
      e.t -= dt; e.roll += dt * 14;
      const sp = 215 * fast, hit = moveBox(g.map, e, e.lx * sp * dt, e.ly * sp * dt);
      if (hit.hitX) { e.lx = -e.lx; e.bounce++; FX.addTrauma(0.3); Sfx.play('slam'); }
      if (hit.hitY) { e.ly = -e.ly; e.bounce++; FX.addTrauma(0.3); Sfx.play('slam'); }
      if (Math.random() < 0.6) FX.parts.push({ x: e.x + rand(-10, 10), y: e.y, vx: rand(-20, 20), vy: rand(-30, -10), life: 0.4, max: 0.4, c: pick(['#ffffff', '#c4d6e6']), s: 1, g: 60 });
      if (d < e.r + 8 && e.contactCd <= 0 && hurtPlayer(e.atk * 1.4, e.x, e.y, { chill: 10 })) e.contactCd = 0.9;
      if (e.t <= 0 || e.bounce > 2) { e.state = 'dizzy'; e.t = 1.1; }
    } else if (e.state === 'dizzy') { e.t -= dt; if (e.t <= 0) { e.state = 'walk'; e.t = 1.4; } }
    else if (e.state === 'jump') { // прыжок к метке и ледяное кольцо
      e.t -= dt; const q = 1 - clamp(e.t / 0.75, 0, 1);
      e.z = Math.sin(q * Math.PI) * 40; e.x = lerp(e.jx, e.tx, q); e.y = lerp(e.jy, e.ty, q);
      if (e.t <= 0) {
        e.z = 0; e.state = 'walk'; e.t = 1.5; Sfx.play('slam'); FX.addTrauma(0.6);
        for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; FX.parts.push({ x: e.x, y: e.y, vx: Math.cos(a) * 110, vy: Math.sin(a) * 60, life: 0.45, max: 0.45, c: pick(['#ffffff', '#9cd1ff']), s: 2, g: 0 }); }
        if (e.phase === 2) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.projs.push({ x: e.x, y: e.y - 8, vx: Math.cos(a) * 100, vy: Math.sin(a) * 100, r: 3, owner: 'enemy', kind: 'icicle', atk: e.atk * 0.7, life: 1.6 }); }
      }
    }
    if (e.state !== 'roll' && e.state !== 'jump' && d < e.r + 6 && e.contactCd <= 0 && hurtPlayer(e.atk * 0.8, e.x, e.y, { chill: 6 })) e.contactCd = 1;
  },
  draw(ctx, e, camX, camY) {
    const X = Math.round(e.x - camX), Y = Math.round(e.y - camY), t = Game.time, white = e.flash > 0, f = e.face || 1;
    drawShadow(ctx, e.x, e.y, camX, camY, 18);
    if (e.state === 'aimroll') { // линия, куда покатится
      ctx.globalAlpha = 0.45 + Math.sin(t * 20) * 0.25; pxLine(ctx, X, Y - 6, Math.round(X + e.lx * 160), Math.round(Y - 6 + e.ly * 160), '#9cd1ff', 1); ctx.globalAlpha = 1;
    }
    if (e.state === 'roll') { // огромный ком: по нему бегут пятна
      snowBall(ctx, X, Y - 15, 15, white);
      for (let i = 0; i < 5; i++) { const a = e.roll + i * 1.26; if (Math.cos(a) < 0) continue; ctx.fillStyle = white ? '#ffffff' : SNOW_C.D; ctx.fillRect(Math.round(X + Math.sin(a) * 11 * (e.lx >= 0 ? 1 : -1)), Math.round(Y - 15 + (i - 2) * 4), 2, 2); }
      ctx.fillStyle = '#9cd1ff'; for (let i = 0; i < 3; i++) ctx.fillRect(Math.round(X + rand(-12, 12)), Math.round(Y - 30 + rand(-2, 2)), 2, 1); // осколки короны
      drawEnemyBars(ctx, e, camX, camY, 44); return;
    }
    const z = Math.round(e.z || 0), by = Y - z, P = (x, y, w, h, col) => { ctx.fillStyle = white ? '#ffffff' : col; ctx.fillRect(f > 0 ? X + x : X - x - w, by + y, w, h); };
    snowBall(ctx, X, by - 12, 13, white); snowBall(ctx, X, by - 32, 10, white); snowBall(ctx, X, by - 48, 8, white);
    for (const yy of [-38, -31, -24, -14]) P(0, yy, 2, 2, SNOW_C.O);
    P(-10, -42, 20, 3, '#2b4a8b'); P(-10, -42, 20, 1, '#4f7fd1'); // ледяной воротник-мантия
    const eye = e.phase === 2 ? (Math.sin(t * 10) > 0 ? '#ff5a5a' : '#ffd84f') : SNOW_C.O;
    P(-4, -51, 2, 2, eye); P(3, -51, 2, 2, eye); P(-5, -54, 3, 1, SNOW_C.O); P(3, -54, 3, 1, SNOW_C.O);
    P(5, -48, 5, 2, '#ff8c5a'); P(9, -48, 1, 1, '#a8442a'); // нос-морковка
    for (let i = -3; i <= 3; i++) P(i, -44 + (Math.abs(i) === 3 ? -1 : 0), 1, 1, SNOW_C.O); // рот
    // ледяная корона: золотой обод и сосульки
    P(-7, -58, 14, 3, SNOW_C.O); P(-6, -57, 12, 1, '#ffd84f'); P(-6, -56, 12, 1, '#c9822a');
    for (let i = 0; i < 5; i++) { const x = -6 + i * 3, h = i === 2 ? 7 : i % 2 ? 4 : 5; P(x, -58 - h, 2, h, SNOW_C.O); P(x, -57 - h, 1, h - 1, i === 2 ? '#ffffff' : '#9cd1ff'); }
    // руки-ветки и скипетр-сосулька
    P(9, -34, 7, 1, '#5a2a1e'); P(15, -36, 1, 3, '#5a2a1e');
    const up = e.state === 'windup' ? -8 : 0;
    P(-16, -34 + up, 7, 1, '#5a2a1e'); P(-18, -46 + up, 2, 14, SNOW_C.O); P(-17, -45 + up, 1, 12, '#c8ecff'); P(-19, -48 + up, 4, 3, '#ffffff');
    if (e.state === 'dizzy' || e.stun > 0) for (let i = 0; i < 4; i++) { const a = t * 5 + i * 1.6; ctx.fillStyle = '#fff4b0'; ctx.fillRect(Math.round(X + Math.cos(a) * 12), Math.round(by - 66 + Math.sin(a) * 2), 1, 1); }
    drawEnemyBars(ctx, e, camX, camY, 72 + z);
  },
  glow(ctx, e, camX, camY) { ctx.fillStyle = 'rgba(156,209,255,0.3)'; pixelCircle(ctx, Math.round(e.x - camX), Math.round(e.y - camY - (e.z || 0)) - 60, 9); },
  loot(e, x, y) {
    dropPickup('item', x, y, { item: fixedItem('ny_staff') });
    for (let i = 0; i < 3; i++) dropPickup('item', x, y, { item: fixedItem('ny_mandarin') });
    for (const [k, n] of [['light', 5], ['star', 1], ['heart', 1]]) dropPickup('mat', x, y, { mat: k, amount: n });
  },
};

// ---------- ёлка ----------
// k — масштаб (1 в мире, крупнее в концовке); lit — горят ли огни; star: 0 — нет, 1 — тусклая, 2 — сияет
const TREE_BALLS = [[-14, -12, '#d13c3c'], [9, -10, '#ffd84f'], [-3, -16, '#4f7fd1'], [15, -14, '#c08cff'], [-9, -27, '#ffd84f'], [7, -25, '#d13c3c'], [-1, -31, '#8fd14f'], [-5, -40, '#4f7fd1'], [5, -38, '#ffd84f'], [0, -49, '#d13c3c'], [-17, -8, '#8fd14f'], [12, -21, '#4f7fd1']];
function drawNYTree(c, X, Y, t, lit, star, k = 1) {
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(X + x * k), Math.round(Y + y * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))); };
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(Math.round(X - 18 * k), Math.round(Y - 1), Math.round(36 * k), Math.max(2, Math.round(3 * k)));
  R(-4, -8, 8, 8, '#0d0b14'); R(-3, -8, 6, 8, '#5a2a1e'); R(-3, -8, 2, 8, '#8b4a2b');
  const tiers = [[-5, 22, 18], [-18, 17, 17], [-31, 12, 15], [-43, 7, 13]];
  for (const [by, hw, h] of tiers) for (let j = 0; j < h; j++) {
    const w = Math.round(1 + (hw - 1) * j / (h - 1)), y = by - h + j;
    R(-w - 1, y, w * 2 + 2, 1, '#0d0b14'); R(-w, y, w * 2, 1, '#1e4a3e'); R(-w, y, Math.max(1, Math.round(w * 0.7)), 1, '#2e6b4a');
    if (j >= h - 2) for (let i = -w; i < w; i += 3) R(i, y, 2, 1, j === h - 1 ? '#c4d6e6' : '#f2f7fb'); // снег на лапах
  }
  for (const [bx, by, col] of TREE_BALLS) { R(bx - 1, by - 1, 3, 3, '#0d0b14'); R(bx - 1, by - 1, 2, 2, col); R(bx - 1, by - 1, 1, 1, '#ffffff'); }
  // гирлянда: три провисающие нити, лампочки бегут волной, пока ёлка горит
  const cols = ['#ff5a5a', '#ffd84f', '#8fd14f', '#6fa8ff', '#c08cff'];
  [[-8, 19], [-21, 14], [-34, 9]].forEach(([y0, hw], ti) => {
    for (let i = 0; i <= 8; i++) {
      const x = -hw + i * hw * 2 / 8, y = y0 + Math.sin(i / 8 * Math.PI) * 3, on = lit && Math.sin(t * 5 - i * 0.9 + ti * 1.3) > -0.3;
      R(x, y, 1, 1, on ? cols[(i + ti) % 5] : '#3a3346');
    }
  });
  if (star) { // звезда
    const sx = 0, sy = -58, glow = star === 2, col = glow ? '#ffd84f' : '#8a7f9a', hi = glow ? '#fff4b0' : '#c9c4d6';
    R(sx - 1, sy - 5, 3, 11, '#0d0b14'); R(sx - 5, sy - 1, 11, 3, '#0d0b14');
    R(sx, sy - 4, 1, 9, col); R(sx - 4, sy, 9, 1, col); R(sx - 1, sy - 1, 3, 3, col); R(sx, sy - 1, 1, 1, hi); R(sx - 2, sy - 2, 1, 1, col); R(sx + 2, sy - 2, 1, 1, col); R(sx - 2, sy + 2, 1, 1, col); R(sx + 2, sy + 2, 1, 1, col);
  }
}
// подарок: коробка с лентой
function drawGiftBox(c, X, Y, col, t, k = 1) {
  const R = (x, y, w, h, cc) => { c.fillStyle = cc; c.fillRect(Math.round(X + x * k), Math.round(Y + y * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))); };
  R(-6, -9, 12, 9, '#0d0b14'); R(-5, -8, 10, 7, col); R(-5, -8, 3, 7, 'rgba(255,255,255,0.25)');
  R(-6, -11, 12, 3, '#0d0b14'); R(-5, -10, 10, 1, col);
  R(-1, -11, 2, 11, '#ffd84f'); R(-6, -6, 12, 1, '#ffd84f');
  const w = Math.round(Math.sin(t * 3) * 0.5); R(-4 + w, -14, 3, 3, '#0d0b14'); R(1 - w, -14, 3, 3, '#0d0b14'); R(-3 + w, -13, 2, 1, '#ffd84f'); R(2 - w, -13, 2, 1, '#ffd84f');
}

// ---------- праздник в мире ----------
const NewYear = {
  bulbs: null, snow: [],
  flags() { const f = Game.flags; if (!f.ny) f.ny = { stage: 0, gifts: [], daily: {}, bossDead: false, star: false }; return f.ny; },
  on() { return isNewYear(); },
  treePos() { return objPx(NY.TREE); },
  inHollow(tx, ty) { return this.on() && this.flags().stage >= 2 && Math.hypot(tx - NY.HOLLOW.x - 0.5, ty - NY.HOLLOW.y - 0.5) < NY.HOLLOW.r; },
  // при входе на поверхность: лощина расчищена и засыпана снегом
  applyOverworld(m) {
    if (!this.on() || m.nyHollow) return;
    m.nyHollow = true; const H = NY.HOLLOW;
    for (let y = H.y - H.r - 1; y <= H.y + H.r + 1; y++) for (let x = H.x - H.r - 1; x <= H.x + H.r + 1; x++) {
      if (Math.hypot(x - H.x, y - H.y) > H.r + 0.3) continue;
      const id = tget(m, x, y); if (id === T.WATER || id === T.CITYWALL || id === undefined) continue;
      tset(m, x, y, Math.hypot(x - H.x, y - H.y) < H.r - 1.5 ? T.ICE : T.SNOW);
    }
  },
  // Дед Мороз и ёлка (препятствие) появляются на площади на время праздника
  addToMap(id) {
    const g = Game; if (id !== 'over' || !this.on()) return;
    buildNYSprites();
    const fp = objPx(NY.FROST), n = { kind: 'npc', id: 'frostfather', x: fp.x, y: fp.y, hw: 7, hh: 4, dir: 'down', anim: 0 };
    g.npcs.push(n); g.map.obstacles.push(n);
    const tp = this.treePos(); g.map.obstacles.push({ x: tp.x, y: tp.y - 2, hw: 10, hh: 5 });
  },
  // снежные монстры в лесу: у ненайденных подарков и в случайных местах; Король Сугробов в лощине
  spawn(g, m) {
    if (!this.on()) return;
    const f = this.flags(), L = Math.max(3, g.player.level), reach = m.nyReach || (m.nyReach = floodReach(m, 31, 23));
    if (f.stage === 1) f.gifts.forEach((s, i) => { if (!s.got) { const q = nearestWalkable(m, s.x + (i % 2 ? 2 : -2), s.y + 1); g.enemies.push(makeEnemy(i % 2 ? 'iceimp' : 'evilsnowman', L, q.x, q.y)); } });
    const spots = this.forestSpots(m, reach, 7, g.player, 10);
    spots.forEach((s, i) => g.enemies.push(makeEnemy(i % 3 === 2 ? 'iceimp' : 'evilsnowman', L, s.x * TILE + 8, s.y * TILE + 12)));
    if (f.stage >= 2 && !f.bossDead) { const H = NY.HOLLOW; g.enemies.push(makeEnemy('snowking', Math.max(6, L + 1), H.x * TILE + 8, H.y * TILE + 8)); }
  },
  // случайные клетки леса: не в городе, не в лощине, не у воды и не у героя
  forestSpots(m, reach, n, p, minFromHero) {
    const out = [], H = NY.HOLLOW;
    for (let tries = 0; tries < 400 && out.length < n; tries++) {
      const x = randi(30, m.w - 3), y = randi(3, m.h - 3), i = y * m.w + x;
      if (!reach[i] || SOLID.has(m.t[i])) continue;
      if (Math.hypot(x - H.x, y - H.y) < H.r + 2 || Math.hypot(x - GROVE.x, y - GROVE.y) < GROVE.r + 2) continue;
      if (p && Math.hypot(x * TILE - p.x, y * TILE - p.y) < minFromHero * TILE) continue;
      if (out.some(o => Math.hypot(o.x - x, o.y - y) < 5)) continue;
      out.push({ x, y });
    }
    return out;
  },
  // пять подарков Деда Мороза: случайные места в лесу, подальше друг от друга
  pickGifts() {
    const m = Game.maps.over, reach = m.nyReach || (m.nyReach = floodReach(m, 31, 23)), H = NY.HOLLOW, cand = [];
    const busy = m.objs.filter(o => o.kind !== 'decor').map(o => [o.x, o.y]);
    for (let y = 3; y < m.h - 2; y++) for (let x = 30; x < m.w - 2; x++) {
      const i = y * m.w + x; if (!reach[i] || SOLID.has(m.t[i])) continue;
      if (Math.hypot(x - H.x, y - H.y) < H.r + 2 || Math.hypot(x - GROVE.x, y - GROVE.y) < GROVE.r + 2) continue;
      let wet = false; for (let dy = -2; dy <= 2 && !wet; dy++) for (let dx = -2; dx <= 2; dx++) if (tget(m, x + dx, y + dy) === T.WATER) { wet = true; break; }
      if (wet || busy.some(([ox, oy]) => Math.abs(ox - x) < 3 && Math.abs(oy - y) < 3)) continue;
      cand.push({ x, y });
    }
    const out = [];
    while (out.length < NY.GIFTS && cand.length) { // каждый следующий — как можно дальше от уже выбранных
      let best = null, bd = -1;
      for (let k = 0; k < 40; k++) { const c = cand[Math.floor(Math.random() * cand.length)], d = out.length ? Math.min(...out.map(o => Math.hypot(o.x - c.x, o.y - c.y))) : Math.random() * 10; if (d > bd) { bd = d; best = c; } }
      out.push({ x: best.x, y: best.y, got: false });
    }
    return out;
  },
  giftsFound() { return this.flags().gifts.filter(s => s.got).length; },
  questText() {
    const f = this.flags();
    if (!this.on() && f.stage < 4) return 'Праздник кончился. Дед Мороз вернётся 20 декабря';
    if (f.stage === 1) return this.giftsFound() < NY.GIFTS ? `Найди подарки Деда Мороза ${this.giftsFound()}/${NY.GIFTS}` : 'Вернись к Деду Морозу у ёлки';
    if (f.stage === 2) return 'Отбери Звезду у Короля Сугробов в Морозной лощине';
    if (f.stage === 3) return 'Отнеси Звезду Деду Морозу';
    return 'Помоги Деду Морозу';
  },
  // ---------- разговор с Дедом Морозом ----------
  talk() {
    const g = Game, f = this.flags(), p = g.player;
    buildNYSprites();
    if (f.stage === 0) return g.say('frostfather', [
      'Хо-хо-хо! Здравствуй, Хранител{ь|ьница}! Я Дед Мороз, пришёл в Аркхольм на праздник.',
      'Да вот беда: ледяные пакостники утащили Звезду с ёлки, а мои подарки раскидали по всему лесу.',
      'Без Звезды ёлка не зажжётся, и Новый год не наступит! Найди сначала подарки — их пять, они блестят в снегу за городом.',
      'Держи мандарины в дорогу. Снеговики нынче злые и кидаются снежками, а пакостники воруют свет из фонаря.',
    ], () => {
      f.stage = 1; f.gifts = this.pickGifts(); g.startQuest('q_ny');
      for (let i = 0; i < 3; i++) { const it = fixedItem('ny_mandarin'); if (p.inventory.length < BAG_SIZE) p.inventory.push(it); else dropPickup('item', p.x, p.y, { item: it }); }
      g.toast('Дед Мороз дал 3 мандарина (в сумке, [I])', '#ff8c5a');
      g.hint('nygifts', 'Подарки Деда Мороза лежат в лесу за городом: над каждым поднимается золотой столб света. Рядом бродят злые снеговики.');
      if (g.map.id === 'over') f.gifts.forEach((s, i) => { const q = nearestWalkable(g.map, s.x + (i % 2 ? 2 : -2), s.y + 1); g.enemies.push(makeEnemy(i % 2 ? 'iceimp' : 'evilsnowman', Math.max(3, p.level), q.x, q.y)); });
      g.saveGame();
    });
    if (f.stage === 1 && this.giftsFound() < NY.GIFTS) return g.say('frostfather', [`Нашлось подарков: ${this.giftsFound()} из ${NY.GIFTS}. Ищи золотой свет в снегу за городом!`]);
    if (f.stage === 1) return g.say('frostfather', [
      'Все пять! Ну, Хранител{ь|ьница}, выручил{|а} старика. Дети будут рады.',
      'А пакостники-то проболтались: Звезду унёс их главарь — Король Сугробов. Засел в Морозной лощине, к северо-востоку от города.',
      'Держи свитер с оленями — сам вязал. В нём никакой мороз не страшен.',
    ], () => {
      f.stage = 2; const it = fixedItem('ny_sweater');
      if (p.inventory.length < BAG_SIZE) { p.inventory.push(it); g.toast('Награда: ' + it.name + ' (в сумке, [I])', RAR[it.rarity].color); } else dropPickup('item', p.x, p.y, { item: it });
      const m = g.maps.over; m.nyHollow = false; this.applyOverworld(m); // лощина засыпана снегом
      if (g.map.id === 'over') { const H = NY.HOLLOW; g.enemies.push(makeEnemy('snowking', Math.max(6, p.level + 1), H.x * TILE + 8, H.y * TILE + 8)); }
      g.hint('nyking', 'Король Сугробов ждёт в Морозной лощине, к северо-востоку от города. На карте мира [M] она отмечена целью. Снег тает от огня: Искра [K] бьёт сильнее.');
      g.saveGame();
    });
    if (f.stage === 2) return g.say('frostfather', ['Король Сугробов в Морозной лощине, к северо-востоку. Огонь его плавит, а Вспышка слепит. Верни Звезду!']);
    if (f.stage === 3) return g.say('frostfather', [
      'Звезда! Ты её вернул{|а}! Смотри, как сияет...',
      'До полуночи совсем чуть-чуть. Весь город уже на площади — пойдём к ёлке!',
    ], () => Ending.start('newyear'));
    if (!f.daily[nyDayKey()]) return g.say('frostfather', [pick(['С Новым годом, Хранител{ь|ьница}!', 'Хо-хо! Ёлка горит — значит, праздник идёт как надо.']), 'Загляни под ёлку: там тебя ждёт подарок.']);
    return g.say('frostfather', [pick([
      'С Новым годом! Подарок под ёлкой появляется каждый праздничный день — приходи завтра.',
      'Береги свет, Хранител{ь|ьница}. Зимой ночи длинные.',
      'Король Сугробов тает где-то в лощине. Весной опять слепится, вот увидишь.',
      'Мандарины на морозе — самые вкусные. Это я тебе как Дед Мороз говорю.',
    ])]);
  },
  // ---------- взаимодействие: подарки ----------
  consider(consider) {
    const g = Game; if (!g.map || g.map.id !== 'over' || !this.on()) return;
    const f = this.flags();
    if (f.stage === 1) for (const s of f.gifts) if (!s.got) consider({ kind: 'nygift', gift: s, x: s.x * TILE + 8, y: s.y * TILE + 12 }, 'Взять подарок');
    if (!f.daily[nyDayKey()]) { const d = objPx(NY.DAILY); consider({ kind: 'nydaily', x: d.x, y: d.y }, 'Открыть подарок'); }
  },
  use(o) {
    const g = Game, f = this.flags(), p = g.player;
    if (o.kind === 'nygift') {
      o.gift.got = true; Sfx.play('chest'); FX.burst(o.x, o.y - 8, 18, ['#ffd84f', '#d13c3c', '#ffffff'], 60, 0.6);
      const n = this.giftsFound();
      g.toast(`Подарок Деда Мороза: ${n}/${NY.GIFTS}`, '#ffd84f');
      if (n >= NY.GIFTS) g.toast('Все подарки найдены! Вернись к Деду Морозу у ёлки', '#ff8c5a');
      g.saveGame(); return;
    }
    if (o.kind === 'nydaily') { // подарок дня: золото, мандарины, зелья, фрагменты или вещь
      f.daily[nyDayKey()] = true; Sfx.play('chest'); FX.burst(o.x, o.y - 8, 22, ['#ff5a5a', '#ffd84f', '#8fd14f', '#6fa8ff'], 70, 0.7);
      const r = Math.random(), x = o.x, y = o.y;
      let msg;
      if (r < 0.28) { const n = randi(40, 90); dropPickup('coin', x, y, { amount: Math.round(n / 2) }); dropPickup('coin', x, y, { amount: n - Math.round(n / 2) }); msg = n + ' золота'; }
      else if (r < 0.48) { for (let i = 0; i < 3; i++) dropPickup('item', x, y, { item: fixedItem('ny_mandarin') }); msg = 'три мандарина'; }
      else if (r < 0.62) { dropPickup('potion', x, y, { ptype: 'big' }); dropPickup('potion', x, y, { ptype: 'heal' }); msg = 'зелья'; }
      else if (r < 0.78) { const k = pick([['light', 3], ['dark', 2], ['star', 1]]); dropPickup('mat', x, y, { mat: k[0], amount: k[1] }); msg = 'фрагменты'; }
      else if (r < 0.9) {
        const own = id => p.inventory.some(i => i.id === id) || Object.values(p.equipped).some(i => i && i.id === id);
        const id = ['ny_sweater', 'ny_staff'].find(i => !own(i));
        if (id) { dropPickup('item', x, y, { item: fixedItem(id) }); msg = fixedItem(id).name; } else { dropPickup('coin', x, y, { amount: 80 }); msg = '80 золота'; }
      } else { dropPickup('item', x, y, { item: makeItem(pick(SLOT_LIST), p.level, RARITY[2]) }); msg = 'редкая вещь'; }
      g.toast('Подарок под ёлкой: ' + msg + '!', '#ff8c5a');
      g.saveGame();
    }
  },
  update(dt) {
    const g = Game; if (!g.map || g.map.id !== 'over' || !this.on() || dt <= 0) return;
    const f = this.flags(), p = g.player;
    if (f.stage === 1) for (const s of f.gifts) { // звон рядом с подарком
      if (s.got) continue; const d = dist(p.x, p.y, s.x * TILE + 8, s.y * TILE + 12);
      if (d < 120 && Math.random() < dt * (d < 50 ? 1.6 : 0.6)) Sfx.play('tickfar');
    }
    if (g.region === 'village' && !this.greet) { this.greet = true; g.hint('nytown', 'В Аркхольм пришёл Новый год! У ёлки на площади ждёт Дед Мороз.'); }
  },
  // ---------- рисование ----------
  lit() { return this.flags().stage >= 4; },
  lights(L, t) {
    const g = Game; if (!g.map || g.map.id !== 'over' || !this.on()) return;
    const tp = this.treePos(), f = this.flags();
    L.push({ x: tp.x, y: tp.y - 24, r: this.lit() ? 52 + Math.sin(t * 3) * 3 : 26, warm: true });
    if (f.stage === 1) for (const s of f.gifts) if (!s.got) L.push({ x: s.x * TILE + 8, y: s.y * TILE + 6, r: 22, warm: true });
  },
  addToList(list, c, camX, camY, t) {
    const g = Game; if (!g.map || g.map.id !== 'over' || !this.on()) return;
    const f = this.flags(), tp = this.treePos();
    if (tp.x - camX > -40 && tp.x - camX < W + 40 && tp.y - camY > -20 && tp.y - camY < H + 80) list.push({ y: tp.y, d: () => drawNYTree(c, Math.round(tp.x - camX), Math.round(tp.y - camY), t, this.lit(), this.lit() ? 2 : 0) });
    if (!f.daily[nyDayKey()]) { const d = objPx(NY.DAILY), cols = ['#d13c3c', '#3c8a3f', '#4f7fd1', '#7a3cc9']; list.push({ y: d.y, d: () => drawGiftBox(c, Math.round(d.x - camX), Math.round(d.y - camY), cols[gameDate().getDate() % 4], t) }); }
    if (f.stage === 1) for (const s of f.gifts) {
      if (s.got) continue; const x = s.x * TILE + 8, y = s.y * TILE + 12;
      if (x - camX < -20 || x - camX > W + 20 || y - camY < -20 || y - camY > H + 20) continue;
      list.push({ y, d: () => drawGiftBox(c, Math.round(x - camX), Math.round(y - camY + Math.sin(t * 2.5 + s.x) * 1), '#d13c3c', t) });
    }
  },
  // гирлянды на крышах города, огни ёлки и столбы света над подарками — поверх темноты
  drawGlow(c, camX, camY, t) {
    const g = Game; if (!g.map || g.map.id !== 'over' || !this.on()) return;
    const m = g.map, f = this.flags();
    if (!this.bulbs) { // края крыш в городе
      this.bulbs = [];
      for (let y = CITY.y0; y <= CITY.y1; y++) for (let x = CITY.x0; x <= CITY.x1; x++) if (tget(m, x, y) === T.SROOF && tget(m, x, y + 1) !== T.SROOF) for (let k = 0; k < 4; k++) this.bulbs.push({ x: x * TILE + 2 + k * 4, y: (y + 1) * TILE - 1 + (k === 1 || k === 2 ? 1 : 0), i: this.bulbs.length });
    }
    const cols = ['#ff5a5a', '#ffd84f', '#8fd14f', '#6fa8ff', '#c08cff'];
    for (const b of this.bulbs) {
      const x = Math.round(b.x - camX), y = Math.round(b.y - camY); if (x < -4 || y < -4 || x > W + 4 || y > H + 4) continue;
      const on = Math.sin(t * 3 + b.i * 0.7) > -0.2, col = cols[b.i % 5];
      if (on) { c.globalAlpha = 0.25; c.fillStyle = col; c.fillRect(x - 1, y - 1, 3, 3); c.globalAlpha = 1; }
      c.fillStyle = on ? col : '#3a3346'; c.fillRect(x, y, 1, 1);
    }
    const tp = this.treePos(), X = Math.round(tp.x - camX), Y = Math.round(tp.y - camY);
    if (this.lit() && X > -40 && X < W + 40 && Y > -20 && Y < H + 80) { // огни ёлки и сияющая звезда
      c.globalAlpha = 0.18 + Math.sin(t * 4) * 0.05; c.fillStyle = '#ffd84f'; pixelCircle(c, X, Y - 58, 7); c.globalAlpha = 1;
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + t * 0.6, r = 9 + Math.sin(t * 3 + i) * 2; c.fillStyle = i % 2 ? '#fff4b0' : '#ffd84f'; c.fillRect(Math.round(X + Math.cos(a) * r), Math.round(Y - 58 + Math.sin(a) * r), 1, 1); }
      drawNYTree(c, X, Y, t, true, 2); // поверх темноты, чтобы огоньки светились
    }
    if (f.stage === 1) for (const s of f.gifts) { // золотой столб света над подарком
      if (s.got) continue; const x = Math.round(s.x * TILE + 8 - camX), y = Math.round(s.y * TILE + 4 - camY);
      if (x < -10 || x > W + 10 || y < -80 || y > H + 20) continue;
      for (let k = 0; k < 40; k += 2) { c.globalAlpha = (1 - k / 40) * (0.35 + Math.sin(t * 3 + k * 0.3) * 0.1); c.fillStyle = '#ffd84f'; c.fillRect(x, y - k, 1, 2); }
      c.globalAlpha = 0.5 + Math.sin(t * 6) * 0.3; c.fillStyle = '#fff4b0'; c.fillRect(x + Math.round(Math.sin(t * 2) * 4), y - 8 - Math.round((t * 10) % 20), 1, 1); c.globalAlpha = 1;
    }
  },
  mapMarkers(m, add, out) {
    if (m.id !== 'over' || !this.on()) return;
    const f = this.flags();
    if (f.stage === 2) out.push({ kind: 'goal', tx: NY.HOLLOW.x, ty: NY.HOLLOW.y });
    if (f.stage === 3 || (f.stage === 1 && this.giftsFound() >= NY.GIFTS)) out.push({ kind: 'goal', tx: Math.floor(NY.TREE.x), ty: Math.floor(NY.TREE.y) });
  },
  // ---------- Король Сугробов ----------
  bossIntro() { Game.showBanner('Король Сугробов'); Game.hint('boss_snowking', 'Король Сугробов кидает снежки веером, катится огромным комом (уходи с синей линии) и прыгает ледяным кольцом. Огонь плавит снег, Вспышка [L] слепит.'); },
  bossDefeated(e) {
    const g = Game, f = this.flags();
    g.bossActive = false; f.bossDead = true; f.star = true; if (f.stage < 3) f.stage = 3;
    FX.screenFlash(0.6, '#fff4b0'); FX.addTrauma(0.8); FX.stop(0.15); Sfx.play('boss'); Music.duck(-12, 1.5);
    for (let i = 0; i < 4; i++) FX.burst(e.x + rand(-16, 16), e.y - 30 + rand(-14, 14), 24, ['#ffffff', '#c4d6e6', '#9cd1ff', '#ffd84f'], 120, 1);
    for (const s of g.enemies) if (s.summoned) s.dead = true;
    g.showBanner('Звезда для ёлки!');
    g.toast('Король Сугробов растаял. Звезда снова твоя!', '#ffd84f');
    g.hint('nystar', 'Звезда для ёлки у тебя. Отнеси её Деду Морозу на площадь Аркхольма.');
  },
  // после новогодней концовки праздник продолжается в городе
  afterEnding() {
    const g = Game, f = this.flags(), p = g.player;
    f.stage = 4; g.flags.nyDone = true;
    if (g.quests.q_ny.state === 'active') g.completeQuest('q_ny');
    p.hp = p.stats.maxHp; p.light = p.stats.maxLight; p.dir = 'down';
    const fp = objPx({ x: NY.FROST.x - 1.4, y: NY.FROST.y + 1.4 });
    g.enterMap('over', fp.x, fp.y); g.state = 'play'; g.saveGame();
    Sfx.play('quest'); g.toast('С Новым годом!', '#ff8c5a');
    g.hint('nydone', 'Ёлка горит до конца праздника. Каждый праздничный день под ней появляется новый подарок.');
  },
};

// ---------- новогодняя концовка «Новогодняя ночь» ----------
const NY_CREW = [['captain', 38, 168], ['smith', 64, 175], ['elder', 90, 167], ['guard', 113, 176], ['digger', 208, 176], ['merchant', 232, 167], ['armorer', 257, 175], ['hunter', 283, 168]];
NewYear.endingEvents = function (E, dt) {
  const t = E.t;
  for (let i = 10; i >= 1; i--) E.at('cd' + i, 8 + (10 - i) * 0.55, () => Sfx.play(i <= 3 ? 'tick' : 'tock'));
  E.at('ny', 13.6, () => { FX.screenFlash(0.9, '#fff4b0'); Sfx.play('clockset'); Sfx.play('level'); FX.addTrauma(0.4); });
  E.at('star', 4.2, () => Sfx.play('shield'));
  if (t > 13.8 && t < 24) { E.fwT -= dt; if (E.fwT <= 0) { E.fwT = rand(0.35, 0.8); E.firework(rand(30, 290), rand(22, 70)); if (Math.random() < 0.6) Sfx.play('ember'); } }
};
NewYear.drawEnding = function (c, t, E) {
  // небо, звёзды, снег
  const sky = ['#0a0a1e', '#10122a', '#161a36', '#1e2244', '#272a52', '#30305a'];
  for (let y = 0; y < 128; y++) { c.fillStyle = sky[Math.min(5, Math.floor(y / 22))]; c.fillRect(0, y, W, 1); }
  for (let i = 0; i < 40; i++) { c.fillStyle = Math.sin(t * 2 + i) > 0.6 ? '#ffffff' : '#5a5375'; c.fillRect((i * 83) % W, (i * 29) % 70, 1, 1); }
  // дома Аркхольма с огнями и гирляндами
  const houses = [[0, 36, 28], [34, 30, 34], [62, 40, 24], [100, 26, 30], [226, 30, 32], [256, 38, 26], [292, 28, 30]];
  houses.forEach(([x, w, h], k) => {
    const top = 128 - h; c.fillStyle = '#141228'; c.fillRect(x, top, w, h); c.fillStyle = '#1e2240'; for (let j = 0; j < 6; j++) c.fillRect(x - 2 + j, top - 6 + j, w + 4 - j * 2, 1);
    for (let j = 0; j < 3; j++) for (let i = 0; i < Math.floor(w / 9); i++) if ((i + j + k) % 3) { c.fillStyle = (i * 7 + j + k) % 5 ? '#ffd84f' : '#fff4b0'; c.fillRect(x + 4 + i * 9, top + 6 + j * 8, 3, 3); }
    for (let i = 0; i < w; i += 3) { const on = Math.sin(t * 4 + i * 0.5 + k) > -0.2; c.fillStyle = on ? ['#ff5a5a', '#ffd84f', '#8fd14f', '#6fa8ff'][(i / 3 + k) % 4] : '#3a3346'; c.fillRect(x + i, top + 1 + Math.round(Math.sin(i / w * Math.PI) * 2), 1, 1); }
  });
  // заснеженная площадь
  c.fillStyle = '#c4d6e6'; c.fillRect(0, 128, W, 52); c.fillStyle = '#dfeaf4'; for (let i = 0; i < 60; i++) c.fillRect((i * 53) % W, 130 + (i * 17) % 48, 3, 1);
  c.fillStyle = '#f2f7fb'; c.fillRect(0, 128, W, 2);
  // ёлка: огни зажигаются в полночь
  const lit = t >= 13.6;
  drawNYTree(c, 160, 156, t, lit, t >= 7.6 ? (lit ? 2 : 1) : 0, 1.55);
  if (lit) { c.globalAlpha = 0.2 + Math.sin(t * 4) * 0.06; c.fillStyle = '#ffd84f'; pixelCircle(c, 160, 66, 12); c.globalAlpha = 1; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + t * 0.5, r = 14 + Math.sin(t * 3 + i) * 3; c.fillStyle = i % 2 ? '#fff4b0' : '#ffd84f'; c.fillRect(Math.round(160 + Math.cos(a) * r), Math.round(66 + Math.sin(a) * r), 1, 1); } }
  // жители и герой; после полуночи все подпрыгивают
  const jump = (i) => (lit ? Math.round(-Math.abs(Math.sin(t * 6 + i)) * 3) : 0);
  NY_CREW.forEach(([id, x, y], i) => { const s = SPR[NPCS[id] ? NPCS[id].sprite : id]; if (s && s.down) drawSprite(c, s.down[0], x, y + jump(i), 0, 0); });
  buildNYSprites();
  const fx = 185, fy = 168; drawSprite(c, SPR.frostfather.down[0], fx, fy + jump(9), 0, 0);
  const look = Game.player ? Game.player.look() : 'cloth', hs = SPR.heroLooks[look] || SPR.hero; drawSprite(c, hs.down[0], 137, 168 + jump(10), 0, 0);
  // Звезда плывёт от Деда Мороза к верхушке
  if (t >= 3.6 && t < 7.6) {
    const q = clamp((t - 3.6) / 4, 0, 1), e = q * q * (3 - 2 * q), sx = lerp(fx + 6, 160, e), sy = lerp(fy - 18, 66, e) - Math.sin(q * Math.PI) * 18;
    c.fillStyle = '#ffd84f'; c.fillRect(Math.round(sx) - 1, Math.round(sy) - 3, 3, 7); c.fillRect(Math.round(sx) - 3, Math.round(sy) - 1, 7, 3); c.fillStyle = '#fff4b0'; c.fillRect(Math.round(sx), Math.round(sy), 1, 1);
    for (let i = 0; i < 3; i++) { c.fillStyle = '#fff4b0'; c.fillRect(Math.round(sx - (i + 1) * 4 * Math.cos(q * 3)), Math.round(sy + (i + 1) * 3), 1, 1); }
  }
  // снегопад
  for (let i = 0; i < 70; i++) { const x = (i * 47 + Math.sin(t + i) * 8 + t * 6) % W, y = (i * 31 + t * (14 + (i % 4) * 5)) % H; c.fillStyle = i % 3 ? '#f2f7fb' : '#c4d6e6'; c.fillRect(Math.round((x + W) % W), Math.round(y), 1, 1); }
};
// большие цифры отсчёта и «С Новым годом!» в слое интерфейса
NewYear.drawEndingUI = function (u, t) {
  if (t >= 8 && t < 13.5) {
    const i = 10 - Math.floor((t - 8) / 0.55), k = ((t - 8) % 0.55) / 0.55;
    u.globalAlpha = clamp(1.3 - k, 0, 1); drawText(u, String(i), W / 2, 34, Math.round(16 + (1 - k) * 6), i <= 3 ? '#ff8c5a' : '#fff4b0', 'center'); u.globalAlpha = 1;
  }
  if (t >= 13.6 && t < 20) {
    const a = clamp(Math.min(t - 13.6, 20 - t) * 2, 0, 1), cols = ['#ff5a5a', '#ffd84f', '#8fd14f', '#6fa8ff', '#c08cff'];
    u.globalAlpha = a; drawText(u, 'С НОВЫМ ГОДОМ!', W / 2, 30, 12, cols[Math.floor(t * 6) % 5], 'center'); u.globalAlpha = 1;
  }
};
