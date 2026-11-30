'use strict';
// ============================================================
// Эффекты: пыль, направленные искры, лучи уровня, частицы окружения, столбы света над редким лутом
// ============================================================
const AMBIENT = {
  village: { kinds: ['firefly'], max: 12, rate: 4 },
  forest: { kinds: ['spore', 'spore', 'leaf'], max: 18, rate: 6 },
  cave: { kinds: ['mote'], max: 14, rate: 4 },
  lair: { kinds: ['mote', 'ember'], max: 14, rate: 4 },
  spire_hub: { kinds: ['ember'], max: 14, rate: 5 },
  spire: { kinds: ['ember'], max: 22, rate: 8 },
  throne: { kinds: ['ember', 'ember', 'mote'], max: 26, rate: 10 },
  grave: { kinds: ['mote', 'mote', 'spore'], max: 20, rate: 6 },
  backrooms: { kinds: ['mote'], max: 16, rate: 5 },
  clock: { kinds: ['mote', 'ember'], max: 18, rate: 6 },
  sl_meadow: { kinds: ['bubble'], max: 14, rate: 5 }, sl_forest: { kinds: ['bubble', 'spore'], max: 16, rate: 6 }, sl_village: { kinds: ['bubble', 'firefly'], max: 12, rate: 4 },
  sl_shore: { kinds: ['bubble', 'bubble'], max: 18, rate: 7 }, sl_glade: { kinds: ['bubble'], max: 14, rate: 5 }, sl_lagoon: { kinds: ['bubble'], max: 20, rate: 8 }, sl_palace: { kinds: ['bubble', 'mote'], max: 16, rate: 6 },
  crypt: { kinds: ['mote'], max: 12, rate: 4 },
  winter: { kinds: ['snow'], max: 46, rate: 20 },
  winter_camp: { kinds: ['snow', 'snow', 'ember'], max: 30, rate: 12 },
  winter_throne: { kinds: ['snow'], max: 60, rate: 28 },
  overWinter: { kinds: ['snow'], max: 32, rate: 14 }, // поверхность зимой
};
const GLOW_KINDS = new Set(['firefly', 'spore', 'ember']);
const DUST_COLORS = { over: ['#8b5a2b', '#a8743f'], cave: ['#3a3048', '#4a3f5c'], spire: ['#2c2442', '#4a3f5c'], grave: ['#3a2a20', '#38443a'], backrooms: ['#8a783c', '#b0a058'], clock: ['#4a3f5c', '#8b4a2b'], slime: ['#46a04e', '#7fd46e'], winter: ['#e8f2fa', '#c8dcec'], tower: ['#4a3f5c', '#8b4a2b'] };

const Effects = {
  amb: [],
  dust(x, y) {
    const cols = (Game.map && DUST_COLORS[Game.map.id]) || DUST_COLORS.over; // новая карта без своих цветов не ломает игру
    for (let i = 0; i < 2; i++) FX.parts.push({ x: x + rand(-3, 3), y: y + 1, vx: rand(-12, 12), vy: rand(-10, -3), life: 0.35, max: 0.35, c: pick(cols), s: 1, g: 25 });
  },
  // искры летят по направлению удара
  spray(x, y, nx, ny, n, colors) {
    const a0 = Math.atan2(ny, nx);
    for (let i = 0; i < n; i++) {
      const a = a0 + rand(-0.6, 0.6), s = rand(60, 160), l = rand(0.15, 0.35);
      FX.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: l, max: l, c: pick(colors), s: 1, g: 0 });
    }
  },
  rays(x, y) {
    for (let i = 0; i < 30; i++) { const l = rand(0.5, 1); FX.parts.push({ x: x + rand(-12, 12), y: y - rand(0, 6), vx: 0, vy: rand(-110, -40), life: l, max: l, c: pick(['#fff4b0', '#ffd84f', '#ffffff', '#c08cff']), s: 1, g: 0 }); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; FX.parts.push({ x, y: y - 6, vx: Math.cos(a) * 90, vy: Math.sin(a) * 60, life: 0.4, max: 0.4, c: '#fff4b0', s: 1, g: 0 }); }
  },
  spawnAmbient(kind) {
    const c = Game.cam, p = { kind, x: c.x + rand(-10, W + 10), y: c.y + rand(-10, H + 10), vx: 0, vy: 0, life: rand(3, 6), ph: Math.random() * 6 };
    p.max = p.life;
    if (kind === 'leaf') { p.y = c.y - 6; p.vy = rand(10, 18); p.vx = rand(-6, 6); p.c = pick(['#3c8a3f', '#8b4a2b', '#c9824a']); }
    else if (kind === 'spore') { p.vy = rand(-8, -3); p.c = '#9cd1ff'; }
    else if (kind === 'ember') { p.vy = rand(-18, -8); p.vx = rand(-4, 4); p.c = pick(['#c08cff', '#7a3cc9', '#e8e4f0']); }
    else if (kind === 'snow') { p.y = c.y - 6; p.vy = rand(14, 26); p.vx = rand(-10, 2); p.c = pick(['#ffffff', '#e8f2fa', '#c8dcf0']); p.life = rand(5, 9); p.max = p.life; }
    else if (kind === 'bubble') { p.vy = rand(-12, -5); p.vx = rand(-3, 3); p.c = pick(['#e8ff9a', '#c8f5d8', '#9cf0dc', '#ffffff']); }
    else if (kind === 'mote') { p.vx = rand(-4, 4); p.vy = rand(-3, 3); p.c = '#5f5375'; }
    else { p.c = '#e8ff8f'; }
    this.amb.push(p);
  },
  update(dt) {
    const g = Game, cfg = g.map && g.map.id === 'over' && isWinter() ? AMBIENT.overWinter : AMBIENT[g.region];
    if (!FX.settings.ambient || !g.map || !cfg) { this.amb.length = 0; return; }
    if (this.amb.length < cfg.max && Math.random() < cfg.rate * dt) this.spawnAmbient(pick(cfg.kinds));
    for (const p of this.amb) {
      p.life -= dt; p.ph += dt;
      if (p.kind === 'firefly') { p.vx = Math.sin(p.ph * 1.3) * 10; p.vy = Math.cos(p.ph * 0.9) * 7; }
      if (p.kind === 'leaf') p.vx = Math.sin(p.ph * 2) * 14;
      if (p.kind === 'snow') p.vx = Math.sin(p.ph * 1.4 + p.y * 0.05) * 9 - 4;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    this.amb = this.amb.filter(p => p.life > 0 && p.x > g.cam.x - 40 && p.x < g.cam.x + W + 40 && p.y > g.cam.y - 40 && p.y < g.cam.y + H + 40);
  },
  draw(ctx, camX, camY, glow) {
    for (const p of this.amb) {
      if (GLOW_KINDS.has(p.kind) !== glow) continue;
      const fade = clamp(Math.min(p.life, p.max - p.life) * 1.5, 0, 1);
      if (p.kind === 'firefly' && Math.sin(p.ph * 4) < -0.2) continue; // мерцание
      ctx.globalAlpha = fade * (p.kind === 'mote' ? 0.6 : 1);
      ctx.fillStyle = p.c;
      ctx.fillRect(Math.round(p.x - camX), Math.round(p.y - camY), p.kind === 'leaf' ? 2 : 1, 1);
    }
    ctx.globalAlpha = 1;
  },
  // столбы света над редким лутом видны и в темноте
  drawBeams(ctx, camX, camY) {
    const t = Game.time;
    for (const it of Game.pickups) {
      let color = null;
      if (it.kind === 'item' && RARITY.findIndex(r => r.id === it.item.rarity) >= 2) color = RAR[it.item.rarity].color;
      if (it.kind === 'mat' && (it.mat === 'star' || it.mat === 'heart')) color = MATS[it.mat].color;
      if (!color) continue;
      const x = Math.round(it.x - camX), y = Math.round(it.y - camY), h = 30 + Math.round(Math.sin(t * 3 + it.x) * 4);
      ctx.fillStyle = color;
      for (let j = 0; j < h; j++) { ctx.globalAlpha = (1 - j / h) * 0.55; ctx.fillRect(x - (j < 6 ? 1 : 0), y - 4 - j, j < 6 ? 3 : 1, 1); }
      ctx.globalAlpha = 1;
      if (Math.random() < 0.2) FX.parts.push({ x: it.x + rand(-4, 4), y: it.y - rand(4, 20), vx: 0, vy: -12, life: 0.6, max: 0.6, c: color, s: 1, g: 0 });
    }
  },
};
