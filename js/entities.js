'use strict';
// ============================================================
// Герой, снаряды, подбираемые предметы, объекты мира
// ============================================================
const BAG_SIZE = 18;
const SWING_TIME = 0.22, SWING_RANGE = 1.2;

function drawSprite(ctx, s, x, y, camX, camY, flash = false, alpha = 1) {
  const dx = Math.round(x - s.w / 2 - camX), dy = Math.round(y - s.h + 2 - camY);
  if (alpha < 1) ctx.globalAlpha = alpha;
  ctx.drawImage(flash ? s.white : s.img, dx, dy);
  if (alpha < 1) ctx.globalAlpha = 1;
}
function drawShadow(ctx, x, y, camX, camY, w = 8) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  const sx = Math.round(x - camX), sy = Math.round(y - camY);
  ctx.fillRect(sx - w / 2, sy, w, 2); ctx.fillRect(sx - w / 2 + 1, sy + 2, w - 2, 1);
}

class Player {
  constructor() {
    this.x = 0; this.y = 0; this.hw = 4; this.hh = 3;
    this.dir = 'down'; this.ax = 0; this.ay = 1;
    this.level = 1; this.xp = 0; this.gold = 0; // после аварии у героя ничего нет
    this.potions = { heal: 0, big: 0, light: 0, power: 0, guard: 0 };
    this.warmth = 100; // тепло в Вечной Зиме
    this.mats = { light: 0, dark: 0, star: 0, heart: 0 };
    this.buffs = { power: 0, guard: 0 };
    this.perks = []; this.skills = []; this.inventory = []; this.equipped = { weapon: null, armor: null, lantern: null, amulet: null };
    this.qitems = { mushroom: 0 };
    this.lanternLv = 0; this.potions.oil = 0; this.noHitT = 0;
    this.recalc(); this.hp = this.stats.maxHp; this.light = this.stats.maxLight;
    this.resetTimers();
  }
  resetTimers() {
    this.anim = 0; this.moving = false; this.attackT = 0; this.attackCd = 0; this.swingHit = new Set(); this.swingA = 0;
    this.dashT = 0; this.dashCd = 0; this.iframes = 0; this.potionCd = 0; this.boltCd = 0; this.flashCd = 0; this.beamCd = 0;
    this.kbx = 0; this.kby = 0; this.dashX = 0; this.dashY = 0; this.hurtT = 0; this.denyT = 0; this.trailT = 0; this.stepT = 0; this.swingCount = 0; this.rootT = 0;
  }
  allMods() {
    const mods = [];
    for (const s in this.equipped) { const it = this.equipped[s]; if (it) for (const m of upgradedMods(it)) mods.push({ ...m, source: it.uid }); }
    this.perks.forEach((pid, i) => { const p = PERKS.find(q => q.id === pid); if (p) mods.push({ ...p.mod, source: 'perk' + i }); });
    return mods;
  }
  // база + стек модификаторов; база не меняется предметами, поэтому снятие возвращает статы точно
  recalc() {
    const base = heroBase(this.level), mods = this.allMods(), s = {};
    for (const k in base) {
      let flat = 0, pct = 0;
      for (const m of mods) if (m.stat === k) { if (m.kind === 'flat') flat += m.value; else pct += m.value; }
      s[k] = (base[k] + flat) * (1 + pct);
    }
    s.maxHp = Math.round(s.maxHp); s.atk = Math.round(s.atk); s.def = Math.round(s.def);
    s.maxLight = Math.round(s.maxLight + LANTERN_UP.light * (this.lanternLv || 0)); s.crit = clamp(s.crit, 0, 0.6); s.spellCost = clamp(s.spellCost, 0.4, 1);
    s.lifesteal = clamp(s.lifesteal, 0, 0.3); s.speed = clamp(s.speed, 0, 0.5); s.lightRegen = clamp(s.lightRegen, 0, 10);
    this.stats = s;
    // одно правило везде: текущие HP и свет сохраняют абсолютное значение, обрезанное по максимуму
    if (this.hp !== undefined) { this.hp = Math.min(this.hp, s.maxHp); this.light = Math.min(this.light, s.maxLight); }
  }
  spellCost(id) { return Math.round(SPELLS[id].cost * this.stats.spellCost); }
  lanternDrain() { return Math.max(0.5, 1 - LANTERN_UP.drain * (this.lanternLv || 0)); }
  lightResist() { return 1 - Math.min(0.6, LANTERN_UP.resist * (this.lanternLv || 0)); }
  effAtk() { return this.stats.atk * (this.buffs.power > 0 ? 1.35 : 1); }
  look() {
    const a = this.equipped.armor;
    if (!a) return 'cloth';
    return { common: 'leather', uncommon: 'chain', rare: 'plate', epic: 'void', legendary: 'gold' }[a.rarity];
  }
  weaponRarity() { return this.equipped.weapon ? this.equipped.weapon.rarity : 'common'; }
  weaponPower() { return this.equipped.weapon ? this.equipped.weapon.power || null : null; }
  bladeColors() { return POWER_BLADE[this.weaponPower()] || BLADE_COLORS[this.weaponRarity()]; }
  equip(item) {
    const old = this.equipped[item.slot];
    this.inventory = this.inventory.filter(i => i.uid !== item.uid);
    if (old) this.inventory.push(old);
    this.equipped[item.slot] = item; this.recalc();
  }
  unequip(slot) {
    const it = this.equipped[slot];
    if (!it || this.inventory.length >= BAG_SIZE) return false;
    this.equipped[slot] = null; this.inventory.push(it); this.recalc(); return true;
  }
  get cx() { return this.x; }
  get cy() { return this.y - 7; }
  lanternPos() {
    const o = { down: [5, -6], up: [-5, -7], right: [5, -5], left: [-5, -5] }[this.dir];
    return { x: this.x + o[0], y: this.y + o[1] };
  }
  lightRadius() { return 30 + 70 * clamp(this.light / this.stats.maxLight, 0, 1); }

  update(dt) {
    const g = Game, m = g.map;
    this.attackCd -= dt; this.dashCd -= dt; this.iframes -= dt; this.potionCd -= dt; this.boltCd -= dt;
    this.flashCd -= dt; this.hurtT -= dt; this.denyT -= dt; this.beamCd -= dt;
    for (const b in this.buffs) if (this.buffs[b] > 0) { this.buffs[b] -= dt; if (this.buffs[b] <= 0) Game.toast(POTIONS[b].name + ': действие закончилось', '#8a7f9a'); }
    let ix = (held('right') ? 1 : 0) - (held('left') ? 1 : 0), iy = (held('down') ? 1 : 0) - (held('up') ? 1 : 0);
    if (TouchUI.stickActive()) { ix = TouchUI.sx; iy = TouchUI.sy; } // сенсорный джойстик: любое направление
    if (this.rootT > 0) { this.rootT -= dt; ix = iy = 0; } // стоп-часы: герой застыл
    const len = Math.hypot(ix, iy);
    if (len) {
      ix /= len; iy /= len; this.ax = ix; this.ay = iy;
      if (this.attackT <= 0) {
        if (Math.abs(ix) > Math.abs(iy) + 0.01) this.dir = ix > 0 ? 'right' : 'left';
        else if (Math.abs(iy) > Math.abs(ix) + 0.01) this.dir = iy > 0 ? 'down' : 'up';
        else if (!((this.dir === 'left' && ix < 0) || (this.dir === 'right' && ix > 0) || (this.dir === 'up' && iy < 0) || (this.dir === 'down' && iy > 0))) this.dir = ix > 0 ? 'right' : 'left';
      }
    }
    this.moving = len > 0;
    // действия
    if (tap('dash') && this.dashCd <= 0 && !(this.rootT > 0)) {
      const dx = len ? ix : this.ax, dy = len ? iy : this.ay;
      this.dashT = 0.16; this.dashCd = hasSkill('dash') ? 0.45 : 0.7; this.iframes = Math.max(this.iframes, 0.26); // навык «Быстрый рывок»
      this.dashX = dx; this.dashY = dy; Sfx.play('dash');
      FX.burst(this.x, this.y, 6, ['#e8e4f0', '#8a7f9a'], 40, 0.3);
    }
    if (tap('attack') && this.attackCd <= 0 && this.dashT <= 0 && !this.equipped.weapon) this.deny('Нет оружия. Капитан Вейл даст меч');
    else if (tap('attack') && this.attackCd <= 0 && this.dashT <= 0) {
      this.attackT = SWING_TIME; this.attackCd = 0.34; this.swingHit.clear();
      this.swingA = Math.atan2(this.ay, this.ax); Sfx.play('swing');
      if (this.weaponPower() === 'void' && ++this.swingCount % 3 === 0) { // волна пустоты
        Game.projs.push({ x: this.cx + this.ax * 8, y: this.cy + this.ay * 8, vx: this.ax * 160, vy: this.ay * 160, r: 7, owner: 'player', kind: 'wave', mult: 0.8, life: 0.6, pierce: true, hit: new Set(), a: this.swingA });
        Sfx.play('shield');
      }
    }
    if (tap('bolt') && this.boltCd <= 0) this.castBolt();
    if (tap('flash') && this.flashCd <= 0) this.castFlash();
    if (tap('beam') && this.beamCd <= 0) this.castBeam();
    if (tap('potion')) this.drinkPotion(this.potions.heal > 0 || this.potions.big <= 0 ? 'heal' : 'big');
    if (tap('p2')) this.drinkPotion('big');
    if (tap('p3')) this.drinkPotion('light');
    if (tap('p4')) this.drinkPotion('power');
    if (tap('p5')) this.drinkPotion('guard');
    if (tap('p6')) this.drinkPotion('oil');
    // движение
    let vx = 0, vy = 0;
    if (this.dashT > 0) {
      this.dashT -= dt; vx = this.dashX * 235; vy = this.dashY * 235;
      this.trailT -= dt;
      if (this.trailT <= 0) { this.trailT = 0.035; g.afterimages.push({ x: this.x, y: this.y, dir: this.dir, life: 0.22 }); }
    } else {
      const sp = (this.attackT > 0 ? 34 : 78) * (1 + this.stats.speed);
      vx = ix * sp; vy = iy * sp;
    }
    vx += this.kbx; vy += this.kby;
    const k = Math.exp(-10 * dt); this.kbx *= k; this.kby *= k;
    moveBox(m, this, vx * dt, vy * dt);
    if (this.moving || this.dashT > 0) this.anim += dt; else this.anim = 0;
    if (this.moving && this.dashT <= 0) { this.stepT -= dt; if (this.stepT <= 0) { this.stepT = 0.28; Effects.dust(this.x, this.y); } }
    // удар мечом
    if (this.attackT > 0) { this.attackT -= dt; this.swingHits(); }
    // свет: убывает в лесу и пещере, растёт у огня
    if (!g.flags.lanternLit) this.light = 0; // без горящего фонаря света нет
    else {
    const near = g.nearFireGain(this.x, this.y);
    if (near > 0) this.light = Math.min(this.stats.maxLight, this.light + near * dt);
    else this.light = Math.max(0, this.light - g.regionInfo().drain * this.lanternDrain() * dt);
    // вне боя здоровье понемногу восстанавливается: не нужно бегать к костру после каждой драки
    this.noHitT += dt;
    const second = hasSkill('regen'); // навык «Второе дыхание»: раньше и вдвое быстрее
    if (this.noHitT > (second ? 3.5 : 6) && !g.bossActive && this.hp < this.stats.maxHp) { this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * (second ? 0.05 : 0.025) * dt); if (Math.random() < 0.05) FX.parts.push({ x: this.x + rand(-5, 5), y: this.y - rand(2, 12), vx: 0, vy: -14, life: 0.5, max: 0.5, c: '#8fd14f', s: 1, g: 0 }); }
    if (this.stats.lightRegen > 0) this.light = Math.min(this.stats.maxLight, this.light + this.stats.lightRegen * dt);
    }
  }
  heal(n) {
    const before = this.hp;
    this.hp = Math.min(this.stats.maxHp, this.hp + n);
    return this.hp - before;
  }
  swingHits() {
    const g = Game, cx = this.cx, cy = this.cy;
    for (const e of g.enemies) {
      if (e.dead || e.buried || this.swingHit.has(e)) continue;
      const ex = e.x, ey = e.y - e.bodyOff, d = dist(cx, cy, ex, ey);
      if (d > (this.weaponPower() === 'void' ? 25 : 18) + e.r) continue;
      if (d > 6 && Math.abs(angDiff(this.swingA, Math.atan2(ey - cy, ex - cx))) > SWING_RANGE) continue;
      this.swingHit.add(e);
      const a = Math.atan2(ey - cy, ex - cx);
      hitEnemy(e, 1, Math.cos(a), Math.sin(a), 'melee');
    }
    // парирование тёмных снарядов
    for (const p of g.projs) {
      if (p.owner !== 'enemy' || p.dead) continue;
      const d = dist(cx, cy, p.x, p.y);
      if (d < 20 && Math.abs(angDiff(this.swingA, Math.atan2(p.y - cy, p.x - cx))) < SWING_RANGE + 0.3) {
        p.dead = true; Sfx.play('parry'); FX.burst(p.x, p.y, 6, ['#ffffff', '#c08cff'], 60, 0.3);
        this.light = Math.min(this.stats.maxLight, this.light + 3);
      }
    }
  }
  deny(msg) { if (this.denyT <= 0) { Sfx.play('deny'); Game.toast(msg, '#ff8c5a'); this.denyT = 0.8; } }
  castBolt() {
    if (!Game.flags.lanternLit) return this.deny('Фонарь не горит');
    const cost = this.spellCost('bolt');
    if (this.light < cost) return this.deny('Мало света для Искры');
    this.light -= cost; this.boltCd = SPELLS.bolt.cd;
    const sx = this.x + this.ax * 6, sy = this.cy + this.ay * 6;
    Game.projs.push({ x: sx, y: sy, vx: this.ax * 190, vy: this.ay * 190, r: 4, owner: 'player', kind: 'bolt', mult: SPELLS.bolt.mult, life: 1.4 });
    Sfx.play('bolt'); FX.burst(sx, sy, 5, ['#ffd84f', '#ff8c5a'], 40, 0.25);
  }
  castFlash() {
    if (!Game.flags.lanternLit) return this.deny('Фонарь не горит');
    const cost = this.spellCost('flash');
    if (this.light < cost) return this.deny('Мало света для Вспышки');
    this.light -= cost; this.flashCd = SPELLS.flash.cd;
    const g = Game, R = SPELLS.flash.radius;
    Sfx.play('flash'); FX.screenFlash(0.55, '#fff4b0'); FX.addTrauma(0.45); FX.stop(0.08);
    g.tempLights.push({ x: this.x, y: this.cy, r: 0, max: 140, life: 0.6, t: 0 });
    FX.anim('flash', this.x, this.cy, 22); // кольцо света из Blender
    for (let i = 0; i < 40; i++) {
      const a = i / 40 * Math.PI * 2;
      FX.parts.push({ x: this.x, y: this.cy, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, life: 0.45, max: 0.45, c: pick(['#fff4b0', '#ffd84f', '#ffffff']), s: 1, g: 0 });
    }
    for (const e of g.enemies) {
      if (e.dead || e.buried) continue;
      const d = dist(this.x, this.cy, e.x, e.y - e.bodyOff);
      if (e.def.boss) { if (d < R + 40) bossFlashed(e); continue; }
      if (d > R + e.r) continue;
      e.exposed = 4; e.stun = 1.2;
      const a = Math.atan2(e.y - this.y, e.x - this.x);
      hitEnemy(e, SPELLS.flash.mult, Math.cos(a) * 1.5, Math.sin(a) * 1.5, 'flash');
    }
    for (const p of g.projs) if (p.owner === 'enemy' && dist(this.x, this.cy, p.x, p.y) < R) p.dead = true;
    for (const c of g.candles) if (!c.lit && c.crypt && dist(this.x, this.cy, c.x, c.y - 8) < R + 20) lightCandle(c);
  }
  // Луч света: мгновенный луч, пробивает всех врагов на линии и зажигает свечи
  castBeam() {
    if (!Game.flags.lanternLit) return this.deny('Фонарь не горит');
    const g = Game;
    if (!g.flags.beam) return this.deny('Луч света ещё не изучен');
    const cost = this.spellCost('beam');
    if (this.light < cost) return this.deny('Мало света для Луча');
    this.light -= cost; this.beamCd = SPELLS.beam.cd;
    const sx = this.x, sy = this.cy, ax = this.ax, ay = this.ay;
    let len = 6;
    while (len < SPELLS.beam.range && !OPAQUE.has(tget(g.map, Math.floor((sx + ax * len) / TILE), Math.floor((sy + ay * len) / TILE)))) len += 3;
    const ex = sx + ax * len, ey = sy + ay * len;
    g.beams.push({ sx, sy, ex, ey, life: 0.25 });
    for (let d = 0; d < len; d += 32) g.tempLights.push({ x: sx + ax * d, y: sy + ay * d, r: 0, max: 26, life: 0.35, t: 0 });
    for (const e of g.enemies) {
      if (e.dead || e.buried) continue;
      if (segDist(e.x, e.y - e.bodyOff, sx, sy, ex, ey) < e.r + 4) hitEnemy(e, SPELLS.beam.mult, ax, ay, 'beam');
    }
    for (const c of g.candles) if (!c.lit && segDist(c.x, c.y - 8, sx, sy, ex, ey) < 10) lightCandle(c);
    Sfx.play('beam'); FX.addTrauma(0.2); FX.burst(ex, ey, 10, ['#ffffff', '#9cd1ff', '#fff4b0'], 60, 0.4);
  }
  drinkPotion(type) {
    if (this.potionCd > 0) return;
    const P = POTIONS[type];
    if (!this.potions[type]) return this.deny('Нет: ' + P.name);
    if ((type === 'heal' || type === 'big') && this.hp >= this.stats.maxHp) return this.deny('Здоровье полное');
    if (type === 'light' && this.light >= this.stats.maxLight) return this.deny('Свет полон');
    if (type === 'oil' && !Game.flags.lanternLit) return this.deny('Сначала зажги фонарь у Вечного огня');
    if (type === 'oil' && this.light >= this.stats.maxLight) return this.deny('Фонарь полон');
    this.potions[type]--; this.potionCd = 0.6;
    if (type === 'heal' || type === 'big') {
      const n = this.heal(Math.round(this.stats.maxHp * (type === 'big' ? 0.75 : 0.4)));
      FX.text(this.x, this.y - 20, '+' + n, '#8fd14f'); FX.burst(this.x, this.cy, 12, ['#8fd14f', '#e8e4f0'], 40, 0.6, -40);
    } else if (type === 'oil') {
      this.light = Math.min(this.stats.maxLight, this.light + 60);
      FX.text(this.x, this.y - 20, '+60 света', '#ffd84f'); FX.burst(this.lanternPos().x, this.lanternPos().y, 14, ['#ffd84f', '#ff8c5a', '#fff4b0'], 40, 0.6, -40);
    } else if (type === 'light') {
      this.light = Math.min(this.stats.maxLight, this.light + 80);
      FX.text(this.x, this.y - 20, '+80 света', '#fff4b0'); FX.burst(this.x, this.cy, 14, ['#fff4b0', '#9cd1ff'], 50, 0.7, -40);
    } else {
      this.buffs[type] = BUFF_TIME;
      Game.toast(P.name + ': ' + P.desc, type === 'power' ? '#ff8c5a' : '#6fa8ff');
      FX.burst(this.x, this.cy, 18, type === 'power' ? ['#ff8c5a', '#d13c3c', '#ffd84f'] : ['#6fa8ff', '#9cd1ff', '#e8e4f0'], 60, 0.8, -30);
    }
    Sfx.play('potion');
  }
  draw(ctx, camX, camY) {
    const blink = this.iframes > 0 && this.dashT <= 0 && Math.floor(this.iframes * 14) % 2 === 0;
    const frame = (this.moving || this.dashT > 0) ? Math.floor(this.anim * 8) % 2 : 0;
    const look = this.look(), s = SPR.heroLooks[look][this.dir][frame];
    const bob = this.moving ? (frame ? -1 : 0) : (Math.sin(Game.time * 2.5) > 0.6 ? -1 : 0); // дыхание и шаг
    drawShadow(ctx, this.x, this.y, camX, camY);
    const lp = this.lanternPos();
    const cape = CAPE_COLORS[look];
    if (this.dir === 'up') { this.drawLantern(ctx, lp, camX, camY); this.drawBlade(ctx, camX, camY, bob); }
    else if (cape && !blink) this.drawCape(ctx, camX, camY, cape, bob);
    if (!blink) drawSprite(ctx, s, this.x, this.y + bob, camX, camY, this.hurtT > 0.15);
    if (this.dir === 'up' && cape && !blink) this.drawCape(ctx, camX, camY, cape, bob);
    if (this.dir !== 'up') { this.drawLantern(ctx, lp, camX, camY); if (this.attackT <= 0) this.drawBlade(ctx, camX, camY, bob); }
    if (this.attackT > 0) this.drawSwing(ctx, camX, camY);
    if (this.buffs.power > 0 && Math.random() < 0.3) FX.parts.push({ x: this.x + rand(-5, 5), y: this.y - rand(2, 14), vx: 0, vy: -20, life: 0.4, max: 0.4, c: pick(['#ff8c5a', '#d13c3c']), s: 1, g: 0 });
    if (this.buffs.guard > 0 && Math.random() < 0.3) FX.parts.push({ x: this.x + rand(-6, 6), y: this.y - rand(2, 14), vx: 0, vy: -12, life: 0.5, max: 0.5, c: pick(['#6fa8ff', '#9cd1ff']), s: 1, g: 0 });
  }
  drawCape(ctx, camX, camY, [dark, light], bob) {
    const x = Math.round(this.x - camX), y = Math.round(this.y - camY) + bob, t = Game.time, side = this.dir === 'right' ? -1 : this.dir === 'left' ? 1 : 0;
    for (let r = 0; r < 9; r++) {
      const w = 4 + Math.floor(r / 3), sway = Math.round(Math.sin(t * 6 + r * 0.6) * (r / 9) * (this.moving ? 1.6 : 0.6)) + side * Math.floor(r / 2);
      ctx.fillStyle = PAL['0']; ctx.fillRect(x - w - 1 + sway, y - 9 + r, w * 2 + 2, 1);
      ctx.fillStyle = r % 3 === 0 ? light : dark; ctx.fillRect(x - w + sway, y - 9 + r, w * 2, 1);
    }
  }
  drawBlade(ctx, camX, camY, bob) {
    if (!this.equipped.weapon) return;
    const [d, l] = this.bladeColors(), up = this.equipped.weapon ? (this.weaponPower() ? 3 : this.equipped.weapon.up || 0) : 0;
    const o = { down: [-6, -5], up: [6, -6], right: [-3, -6], left: [3, -6] }[this.dir];
    const x = Math.round(this.x + o[0] - camX), y = Math.round(this.y + o[1] - camY) + bob;
    ctx.fillStyle = PAL['0']; ctx.fillRect(x - 1, y - 7, 3, 9);
    ctx.fillStyle = d; ctx.fillRect(x, y - 6, 1, 6); ctx.fillStyle = l; ctx.fillRect(x, y - 6, 1, 3);
    ctx.fillStyle = PAL['i']; ctx.fillRect(x - 1, y, 3, 1);
    ctx.fillStyle = PAL['6']; ctx.fillRect(x, y + 1, 1, 1);
    if ((up >= 3 || this.weaponRarity() === 'legendary') && Math.random() < 0.25) FX.parts.push({ x: this.x + o[0] + rand(-1, 1), y: this.y + o[1] - rand(0, 6), vx: rand(-4, 4), vy: -14, life: 0.4, max: 0.4, c: l, s: 1, g: 0 });
  }
  drawLantern(ctx, lp, camX, camY) {
    if (!this.equipped.lantern) return;
    const x = Math.round(lp.x - camX), y = Math.round(lp.y - camY), lit = this.light > 0;
    const fr = HD.held[heldVariant(this.equipped.lantern)];
    if (fr && fr.length === 5) { // фонарь из Blender: 4 кадра мерцания и «погас»
      const t = Game.time, low = this.light < this.stats.maxLight * 0.2;
      let f = lit ? Math.floor(t * 9 + Math.sin(t * 3.7) * 2) & 3 : 4;
      if (lit && low && Math.sin(t * 31) > 0.3) f = 2; // свет угасает — пламя дрожит и сжимается
      const sway = this.moving ? Math.round(Math.sin(this.anim * 16)) : 0;
      ctx.drawImage(fr[f].img, x - 2 + sway, y - 3);
      if (lit && Math.random() < (low ? 0.04 : 0.1)) FX.parts.push({ x: lp.x + sway + rand(-1, 1), y: lp.y - 2, vx: rand(-6, 6), vy: rand(-26, -14), life: 0.5, max: 0.5, c: pick(['#ffd84f', '#ff8c5a', '#fff4b0']), s: 1, g: 0 });
      return;
    }
    ctx.fillStyle = PAL['0']; ctx.fillRect(x - 2, y - 3, 4, 5);
    ctx.fillStyle = lit ? (Math.sin(Game.time * 20) > -0.6 ? PAL['i'] : PAL['h']) : PAL['2'];
    ctx.fillRect(x - 1, y - 2, 2, 3);
  }
  drawSwing(ctx, camX, camY) {
    const p = 1 - this.attackT / SWING_TIME, a0 = this.swingA - SWING_RANGE, a1 = this.swingA + SWING_RANGE;
    const lead = a0 + (a1 - a0) * Math.min(1, p * 1.3);
    const cx = this.cx - camX, cy = this.cy - camY;
    const [dk, lt] = this.bladeColors(), up = this.equipped.weapon ? (this.weaponPower() ? 3 : this.equipped.weapon.up || 0) : 0;
    for (let a = Math.max(a0, lead - 1.1); a <= lead; a += 0.07) {
      const k = (a - (lead - 1.1)) / 1.1;
      ctx.fillStyle = k > 0.75 ? '#ffffff' : k > 0.4 ? lt : dk;
      if (up >= 3 && k > 0.6 && Math.random() < 0.15) FX.parts.push({ x: this.cx + Math.cos(a) * 15, y: this.cy + Math.sin(a) * 15, vx: Math.cos(a) * 30, vy: Math.sin(a) * 30, life: 0.3, max: 0.3, c: up >= 5 ? pick(['#ffd84f', '#ff8c5a']) : lt, s: 1, g: 0 });
      for (let r = 9; r <= 16; r += 1.5) if (r > 16 - k * 7) ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1);
    }
  }
}

function hurtPlayer(atk, sx, sy, opts = {}) {
  const p = Game.player;
  if (p.iframes > 0 || Game.state !== 'play' || p.hp <= 0) return false;
  const darkMult = (p.light <= 0 && Game.flags.lanternLit ? DARK_DMG_MULT : 1) * (p.buffs.guard > 0 ? 0.65 : 1);
  const { dmg } = calcDamage(atk, p.stats.def, (opts.mult || 1) * darkMult * ENEMY_DMG_MULT, 0);
  p.hp -= dmg; p.iframes = 0.8; p.hurtT = 0.3; p.noHitT = 0;
  if (Game.map && Game.map.id === 'winter') p.warmth = Math.max(0, (p.warmth ?? 100) - 4 - (opts.chill || 0)); // на морозе раны остужают
  const a = Math.atan2(p.y - sy, p.x - sx);
  p.kbx = Math.cos(a) * 150; p.kby = Math.sin(a) * 150;
  if (opts.drain) { const dr = Math.round(opts.drain * p.lightResist()); p.light = Math.max(0, p.light - dr); FX.text(p.x, p.y - 30, '-' + dr + ' света', '#c08cff'); }
  FX.text(p.x, p.y - 20, '-' + dmg, '#ff5a5a', dmg > p.stats.maxHp * 0.2);
  FX.addTrauma(0.35); FX.stop(0.06); FX.burst(p.x, p.cy, 8, ['#d13c3c', '#7a1e2b', '#ffffff'], 60, 0.4);
  Game.hurtVignette = 0.5;
  Sfx.play('hurt');
  if (p.hp <= 0) { p.hp = 0; Game.playerDied(); }
  return true;
}

// ---------- снаряды ----------
function updateProjectiles(dt) {
  const g = Game, p = g.player;
  for (const pr of g.projs) {
    if (pr.dead) continue;
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
    if (pr.life <= 0) { pr.dead = true; continue; }
    if (OPAQUE.has(tget(g.map, Math.floor(pr.x / TILE), Math.floor(pr.y / TILE)))) {
      pr.dead = true; FX.burst(pr.x, pr.y, 5, pr.owner === 'player' ? ['#ffd84f', '#ff8c5a'] : ['#c08cff', '#3a1e5a'], 40, 0.3); continue;
    }
    if (pr.kind === 'bolt' && Math.random() < 0.6) FX.parts.push({ x: pr.x, y: pr.y, vx: rand(-10, 10), vy: rand(-10, 10), life: 0.25, max: 0.25, c: pick(['#ffd84f', '#ff8c5a', '#d13c3c']), s: 1, g: 0 });
    if (pr.owner === 'player') {
      for (const c of g.candles) if (!c.lit && dist(pr.x, pr.y, c.x, c.y - 9) < 9) { lightCandle(c); pr.dead = true; break; }
      if (pr.dead) continue;
      for (const e of g.enemies) {
        if (e.dead || e.buried || dist(pr.x, pr.y, e.x, e.y - e.bodyOff) > e.r + pr.r) continue;
        if (pr.pierce) { if (pr.hit.has(e)) continue; pr.hit.add(e); const l = Math.hypot(pr.vx, pr.vy) || 1; hitEnemy(e, pr.mult, pr.vx / l, pr.vy / l, 'wave'); continue; }
        pr.dead = true; const l = Math.hypot(pr.vx, pr.vy) || 1;
        hitEnemy(e, pr.mult, pr.vx / l, pr.vy / l, 'bolt');
        FX.burst(pr.x, pr.y, 8, ['#ffd84f', '#ff8c5a', '#ffffff'], 60, 0.35); break;
      }
    } else if (dist(pr.x, pr.y, p.x, p.cy) < pr.r + 5) {
      if (hurtPlayer(pr.atk, pr.x, pr.y, { mult: pr.mult || 1, chill: pr.kind === 'icicle' ? 12 : pr.kind === 'snowball' ? 8 : 0 })) pr.dead = true;
    }
  }
  g.projs = g.projs.filter(q => !q.dead);
}
function drawProjectile(ctx, pr, camX, camY, glowPass) {
  const x = Math.round(pr.x - camX), y = Math.round(pr.y - camY);
  if (pr.kind === 'bolt' && FX_SHEETS.spark && FX_SHEETS.spark.ok) { // огненный шарик из Blender
    if (glowPass) drawSheet(ctx, 'spark', Game.time * 16, x, y);
  } else if (pr.kind === 'bolt') {
    ctx.fillStyle = glowPass ? '#fff4b0' : '#ff8c5a'; ctx.fillRect(x - 2, y - 2, 4, 4);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 1, 2, 2);
  } else if (pr.kind === 'wave') { // серп пустоты
    for (let a = -0.9; a <= 0.9; a += 0.15) { ctx.fillStyle = glowPass ? '#e8e4f0' : '#7a3cc9'; ctx.fillRect(Math.round(x + Math.cos(pr.a + a) * 6), Math.round(y + Math.sin(pr.a + a) * 6), 2, 2); }
  } else if (pr.kind === 'thorn') { // шип Древня
    ctx.fillStyle = '#3c8a3f'; ctx.fillRect(x - 2, y - 1, 4, 2); ctx.fillStyle = '#8fd14f'; ctx.fillRect(x - 1, y - 1, 2, 1);
  } else if (pr.kind === 'icicle') { // сосулька
    const a = Math.atan2(pr.vy, pr.vx);
    for (let k = 0; k < 5; k++) { ctx.fillStyle = k === 0 ? '#ffffff' : glowPass ? '#c8ecff' : '#4f9fe8'; ctx.fillRect(Math.round(x - Math.cos(a) * k), Math.round(y - Math.sin(a) * k), k < 2 ? 2 : 1, k < 2 ? 2 : 1); }
  } else if (pr.kind === 'goo') { // комок слизи
    ctx.fillStyle = '#10301a'; ctx.fillRect(x - 3, y - 2, 6, 5); ctx.fillStyle = glowPass ? '#e8ff9a' : '#6fcf5a'; ctx.fillRect(x - 2, y - 1, 4, 3); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 1, 1, 1);
  } else if (pr.kind === 'bubble') { // пузырь
    ctx.fillStyle = glowPass ? '#ffffff' : '#9cd1ff'; ctx.fillRect(x - 2, y - 3, 4, 1); ctx.fillRect(x - 2, y + 2, 4, 1); ctx.fillRect(x - 3, y - 2, 1, 4); ctx.fillRect(x + 2, y - 2, 1, 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 2, 1, 1);
  } else if (pr.kind === 'snowball') { // снежок злого снеговика
    ctx.fillStyle = '#0d0b14'; pixelCircle(ctx, x, y, 3); ctx.fillStyle = glowPass ? '#ffffff' : '#c4d6e6'; pixelCircle(ctx, x, y, 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 1, 1, 1);
  } else if (pr.kind === 'gear') { // латунная шестерёнка Смотрителя Времени
    const a = Game.time * 14;
    ctx.fillStyle = '#0d0b14'; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.fillStyle = glowPass ? '#fff4b0' : '#c9822a'; ctx.fillRect(x - 2, y - 2, 4, 4);
    ctx.fillStyle = '#ffd84f'; for (let k = 0; k < 4; k++) ctx.fillRect(Math.round(x + Math.cos(a + k * 1.57) * 3), Math.round(y + Math.sin(a + k * 1.57) * 3), 1, 1);
    ctx.fillStyle = '#0d0b14'; ctx.fillRect(x, y, 1, 1);
  } else if (pr.kind === 'bone') {
    const f = Math.floor(Game.time * 12) % 2;
    ctx.fillStyle = '#e8e4f0'; if (f) ctx.fillRect(x - 3, y, 6, 1); else ctx.fillRect(x, y - 3, 1, 6);
    ctx.fillStyle = '#8a7f9a'; ctx.fillRect(x - 1, y - 1, 2, 2);
  } else {
    ctx.fillStyle = '#0d0b14'; ctx.fillRect(x - 3, y - 3, 6, 6);
    ctx.fillStyle = '#7a3cc9'; ctx.fillRect(x - 2, y - 2, 4, 4);
    ctx.fillStyle = '#c08cff'; ctx.fillRect(x - 1, y - 1, 2, 2);
  }
}

// ---------- подбираемые предметы ----------
function dropPickup(kind, x, y, extra = {}) {
  const a = Math.random() * Math.PI * 2, s = rand(20, 55);
  Game.pickups.push({ kind, x, y, z: 0, vz: rand(60, 100), vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, hw: 2, hh: 2, ignoreObs: true, ...extra });
}
function updatePickups(dt) {
  const g = Game, p = g.player;
  for (const it of g.pickups) {
    it.t += dt;
    it.vz -= 300 * dt; it.z += it.vz * dt;
    if (it.z <= 0) { it.z = 0; it.vz = Math.abs(it.vz) * 0.4 < 20 ? 0 : Math.abs(it.vz) * 0.4; }
    const k = Math.exp(-4 * dt); it.vx *= k; it.vy *= k;
    moveBox(g.map, it, it.vx * dt, it.vy * dt);
    const d = dist(it.x, it.y, p.x, p.y - 3);
    const magnet = it.kind === 'coin' || it.kind === 'ember' || it.kind === 'mat';
    if (magnet && it.t > 0.35 && d < 40) { const sp = 140 * (1 - d / 50) + 40; it.x += (p.x - it.x) / d * sp * dt; it.y += (p.y - 3 - it.y) / d * sp * dt; }
    if (it.waitLeave) { if (d > 20) it.waitLeave = false; continue; } // выброшенную вещь не подбираем сразу же
    if (it.t > 0.25 && d < 9) collectPickup(it);
  }
  g.pickups = g.pickups.filter(q => !q.taken);
}
function collectPickup(it) {
  const p = Game.player;
  if (it.kind === 'item') {
    if (p.inventory.length >= BAG_SIZE) { p.deny('Сумка полна'); return; }
    p.inventory.push(it.item);
    Game.toast('Найдено: ' + it.item.name, RAR[it.item.rarity].color); Sfx.play('chest');
  } else if (it.kind === 'coin') { p.gold += it.amount; FX.text(p.x, p.y - 20, '+' + it.amount, '#ffd84f'); Sfx.play('coin'); }
  else if (it.kind === 'ember') { p.light = Math.min(p.stats.maxLight, p.light + it.amount); FX.text(p.x, p.y - 26, '+' + it.amount + ' света', '#ffd84f'); Sfx.play('ember'); }
  else if (it.kind === 'potion') { const t = it.ptype || 'heal'; p.potions[t]++; Game.toast('+1 ' + POTIONS[t].name, '#d13c3c'); Sfx.play('coin'); }
  else if (it.kind === 'mat') { p.mats[it.mat] += it.amount; Game.toast(`+${it.amount} ${MATS[it.mat].name}`, MATS[it.mat].color); Sfx.play(it.mat === 'light' ? 'ember' : 'chest'); Game.checkSmithQuest(); }
  it.taken = true;
  FX.burst(it.x, it.y - it.z, 4, ['#ffffff', '#ffd84f'], 30, 0.25);
}
function drawPickup(ctx, it, camX, camY) {
  const icon = { coin: 'coin', ember: 'ember', potion: POTIONS[it.ptype || 'heal'].icon, mat: it.mat && MATS[it.mat].icon, item: it.item ? itemIcon(it.item) : 'coin' }[it.kind];
  const bob = it.z || (it.kind === 'item' ? Math.sin(Game.time * 4) * 1.5 + 1.5 : 0);
  const x = Math.round(it.x - 4 - camX), y = Math.round(it.y - 8 - bob - camY);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(Math.round(it.x - 3 - camX), Math.round(it.y - camY), 6, 1);
  const hd = icon !== 'coin' && HD.i10[icon];
  if (hd && it.kind === 'item') { // обводка цветом редкости, мигает
    const tc = tintedArt(icon, hd, RAR[it.item.rarity].color);
    ctx.globalAlpha = 0.6 + Math.sin(Game.time * 5) * 0.3;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(tc, x - 1 + dx, y - 1 + dy);
    ctx.globalAlpha = 1;
  }
  if (hd) ctx.drawImage(hd.img, x - 1, y - 1); else drawIcon(ctx, icon, x, y);
}
