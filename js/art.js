'use strict';
// ============================================================
// Картинки из Blender (tools/blender/): иконки предметов 16x16 и 10x10, фонарь в руке героя, спрайты монстров.
// Пока картинка не загрузилась (или её нет), рисуется прежний пиксель-арт из кода.
// ============================================================
const ITEM_ICON_NAMES = [
  'sw_common', 'sw_uncommon', 'sw_rare', 'sw_epic', 'sw_legendary', 'sw_fire', 'sw_frost', 'sw_void', 'sw_storm', 'sw_blood', 'sw_light',
  'ln_common', 'ln_uncommon', 'ln_rare', 'ln_epic', 'ln_legendary', 'ln_candle',
  'potion', 'potion_big', 'potion_light', 'potion_power', 'potion_guard', 'oil',
  'ar_common', 'ar_uncommon', 'ar_rare', 'ar_epic', 'ar_legendary',
  'am_common', 'am_uncommon', 'am_rare', 'am_epic', 'am_legendary',
  'ember', 'coin', 'sw_bone', 'ar_frost', 'ar_grave', 'clock',
  'sk_traps', 'sk_step', 'sk_dash', 'sk_regen',
  'sw_jelly', 'sw_goo', 'ar_jelly', 'ar_bubble', 'ar_slimeking', 'am_goo', 'am_bubble', 'am_jelly', 'am_slimecrown', 'ln_jar', // Мир Слизней
  'pt_jelly', 'pt_bubble', 'pt_sticky', 'pt_slimeoil',
  'em_shard', 'em_drop', // осколок и Изумрудная Капля — ключ к Миру Слизней
  'ny_hat', 'ny_sweater', 'ny_staff', 'ny_mandarin', 'ny_gift', 'ny_star', // Новый год
];
const HELD_VARIANTS = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'candle'];
const HD = { i16: {}, i10: {}, held: {}, tint: {} };
const ICON_ALIAS = { weapon: 'sw_common', lantern: 'ln_common', armor: 'ar_common', amulet: 'am_common' };
const ICON_FALLBACK = { sw: 'weapon', ln: 'lantern', ar: 'armor', am: 'amulet' };
const SMALL_SKIP = new Set(['coin']); // монета 8x8 из кода в мелком размере читается лучше

function sliceStrip(img, fw) {
  const out = [];
  for (let i = 0; i * fw < img.width; i++) {
    const c = makeCanvas(fw, img.height);
    c.getContext('2d').drawImage(img, i * fw, 0, fw, img.height, 0, 0, fw, img.height);
    out.push({ img: c, white: whiteOf(c), w: fw, h: img.height });
  }
  return out;
}
function loadArt(src, fw, onLoad) {
  const img = new Image();
  img.onload = () => onLoad(sliceStrip(img, fw));
  img.src = ASSET_BASE + src;
}
loadArt('assets/items/icons16.png', 16, fr => ITEM_ICON_NAMES.forEach((n, i) => { if (fr[i]) HD.i16[n] = fr[i]; }));
loadArt('assets/items/icons10.png', 10, fr => ITEM_ICON_NAMES.forEach((n, i) => { if (fr[i]) HD.i10[n] = fr[i]; }));
// фонарь в руке 5x8: в таком размере 3D-рендер теряет форму, поэтому он нарисован по пикселям в форме фонаря из Blender:
// кольцо-ручка, крыша, стекло с огнём между тёмными стойками, основание. 4 кадра мерцания и «погас».
const HELD_LANTERN = ['.mmm.', '.m.m.', '.dMd.', 'dMMMd', 'dG1Gd', 'dG2Gd', 'dGGGd', 'dmmmd'];
const HELD_CANDLE = ['..2..', '..1..', '.www.', '.wWw.', '.www.', '.www.', 'MMMMM', '.mmm.'];
const HELD_PAL = {
  common: { m: '#8b4a2b', M: '#c9824a', G: '#c9822a', F: '#ff8c5a', f: '#fff4b0' },
  uncommon: { m: '#8a7f9a', M: '#c9c4d6', G: '#c9822a', F: '#ff8c5a', f: '#fff4b0' },
  rare: { m: '#4f7fd1', M: '#9cd1ff', G: '#2b4a8b', F: '#9cd1ff', f: '#ffffff' },
  epic: { m: '#7a3cc9', M: '#c08cff', G: '#3a1e5a', F: '#c08cff', f: '#ffffff' },
  legendary: { m: '#c9822a', M: '#ffd84f', G: '#a8442a', F: '#ff8c5a', f: '#ffffff' },
  candle: { m: '#c9822a', M: '#ffd84f', G: '#2a2238', F: '#ff8c5a', f: '#fff4b0', w: '#c9c4d6', W: '#ffffff' },
};
// огонь по кадрам: что стоит на местах «1» и «2» (последний кадр — фонарь погас)
const HELD_FLAME = [['F', 'f'], ['f', 'W'], ['G', 'F'], ['F', 'W'], ['G', 'G']];
const CANDLE_FLAME = [['f', 'F'], ['W', 'F'], ['.', 'F'], ['f', 'f'], ['.', 'd']];
function buildHeldLanterns() {
  for (const v of HELD_VARIANTS) {
    const P = HELD_PAL[v], rows = v === 'candle' ? HELD_CANDLE : HELD_LANTERN;
    HD.held[v] = HELD_FLAME.map(([a, b], k) => {
      const c = makeCanvas(5, 8), x = c.getContext('2d');
      rows.forEach((row, j) => [...row].forEach((ch, i) => {
        if (v === 'candle' && (ch === '1' || ch === '2')) ch = CANDLE_FLAME[k][ch === '2' ? 0 : 1]; // [верх, низ] пламени свечи
        else if (ch === '1') ch = a;
        else if (ch === '2') ch = b;
        if (ch === '.') return;
        if (k === 4 && ch === 'G' && v !== 'candle') ch = 'U'; // погасший: стекло тёмное
        x.fillStyle = ch === 'd' ? '#0d0b14' : ch === 'U' ? '#1a1426' : ch === 'W' ? '#ffffff' : P[ch] || '#ff00ff';
        x.fillRect(i, j, 1, 1);
      }));
      return { img: c, white: whiteOf(c), w: 5, h: 8 };
    });
  }
}
buildHeldLanterns();

// какая картинка у вещи: мечи — по силе клинка или редкости, фонари — по редкости (свеча отдельно)
function itemIcon(it) {
  if (!it) return 'coin';
  if (it.icon && (HD.i16[it.icon] || HD.i10[it.icon])) return it.icon; // особая картинка вещи
  if (it.slot === 'weapon') return it.power ? 'sw_' + it.power : 'sw_' + it.rarity;
  if (it.slot === 'lantern') return /Свеч/.test(it.name) ? 'ln_candle' : 'ln_' + it.rarity;
  if (it.slot === 'armor') return 'ar_' + it.rarity;
  if (it.slot === 'consumable') return 'potion';
  return 'am_' + it.rarity;
}
function heldVariant(it) { return !it ? 'common' : /Свеч/.test(it.name) ? 'candle' : it.rarity; }
// силуэт картинки нужным цветом (обводка редкости у вещей на земле)
function tintedArt(key, a, color) {
  const k = key + color;
  return HD.tint[k] || (HD.tint[k] = whiteOf(a.img, color));
}
// рисует иконку: s=1 — мелкая (10x10 вокруг клетки 8x8), s>=2 — крупная 16x16
function drawIcon(ctx, name, x, y, s = 1) {
  x = Math.round(x); y = Math.round(y); // целые координаты: на любом масштабе иконка стоит ровно, без полупикселей
  const key = ICON_ALIAS[name] || name;
  if (s >= 2 && HD.i16[key]) { ctx.drawImage(HD.i16[key].img, x, y, 8 * s, 8 * s); return; }
  if (s === 1 && HD.i10[key] && !SMALL_SKIP.has(key)) { ctx.drawImage(HD.i10[key].img, x - 1, y - 1); return; }
  const old = SPR.icon[name] || SPR.icon[ICON_FALLBACK[key.slice(0, 2)]] || SPR.icon.coin;
  ctx.drawImage(old.img, x, y, 8 * s, 8 * s);
}

// ореол вокруг фонаря поверх тьмы: цвет по фонарю, дышит вместе с пламенем
const LANTERN_GLOW = { common: '#ffd84f', uncommon: '#ffd84f', rare: '#9cd1ff', epic: '#c08cff', legendary: '#fff4b0', candle: '#ff8c5a' };
function drawLanternGlow(c, p, camX, camY) {
  if (!p || !p.equipped.lantern || p.light <= 0) return;
  const lp = p.lanternPos(), t = Game.time, col = LANTERN_GLOW[heldVariant(p.equipped.lantern)] || '#ffd84f';
  const x = Math.round(lp.x - camX), y = Math.round(lp.y + 2 - camY);
  const k = clamp(p.light / p.stats.maxLight, 0, 1), fl = 1 + Math.sin(t * 9) * 0.1 + Math.sin(t * 21) * 0.06;
  c.fillStyle = col;
  c.globalAlpha = 0.09 * fl; pixelCircle(c, x, y, Math.round(5 + 3 * k));
  c.globalAlpha = 0.16 * fl; pixelCircle(c, x, y, 3);
  c.globalAlpha = 0.5 * fl; c.fillRect(x - 1, y - 2, 2, 2); // яркая сердцевина пламени
  c.globalAlpha = 1;
}

// ---------- монстры и боссы из Blender (tools/blender/monsters.py) ----------
// имя: [ширина кадра, высота, кадров, отступ земли от низа, есть ли светящийся слой]
const MON_META = {
  slime: [20, 18, 4, 2.5, 1], slimeRed: [20, 18, 4, 2.5, 1], bat: [22, 18, 4, 2.5, 1], skeleton: [20, 22, 4, 2.5, 1], knight: [22, 22, 4, 2.5, 1],
  shadow: [20, 22, 4, 2.5, 1], wraith: [20, 22, 4, 2.5, 1], icespirit: [20, 22, 4, 2.5, 1], banshee: [24, 24, 4, 2.5, 1], voidknight: [22, 24, 4, 2.5, 1],
  mage: [20, 24, 4, 2.5, 1], wolf: [26, 20, 4, 2.5, 1], golem: [26, 26, 4, 2.5, 1], ghoul: [22, 22, 4, 2.5, 1], hound: [26, 16, 4, 2.5, 0],
  wisp: [12, 16, 4, 2.5, 1], obelisk: [14, 28, 4, 2.5, 1], obelisk_v: [14, 28, 4, 2.5, 1],
  boss: [56, 56, 4, 2.5, 1], rift: [40, 28, 4, 2.5, 1], treant: [52, 58, 4, 3.5, 1], treant_slam: [52, 58, 1, 3.5, 1], necro: [30, 32, 4, 2.5, 1], king: [46, 48, 4, 2.5, 1], frost: [44, 44, 4, 2.5, 1],
};
const MON = {};
for (const name in MON_META) {
  const [w, h, n, foot, hasGlow] = MON_META[name];
  MON[name] = { w, h, n, foot, frames: null, glow: null };
  loadArt('assets/monsters/' + name + '.png', w, fr => { MON[name].frames = fr; });
  if (hasGlow) loadArt('assets/monsters/' + name + '_glow.png', w, fr => { MON[name].glow = fr.map(f => f.img); });
}
function monArt(name) { const a = MON[name]; return a && a.frames ? a : null; }
// кадр существа: ноги в точке (x, y); flip — смотрит влево; glow — светящийся слой (глаза, руны) поверх тьмы
function drawMonFrame(ctx, a, i, x, y, camX, camY, o = {}) {
  const f = ((Math.floor(i) % a.n) + a.n) % a.n;
  const img = o.glow ? a.glow && a.glow[f] : o.white ? a.frames[f].white : a.frames[f].img;
  if (!img) return;
  const dx = Math.round(x - a.w / 2 - camX), dy = Math.round(y - (a.h - a.foot) - camY);
  if (o.alpha !== undefined && o.alpha < 1) ctx.globalAlpha = o.alpha;
  if (o.flip) { ctx.save(); ctx.translate(dx + a.w, dy); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0); ctx.restore(); }
  else ctx.drawImage(img, dx, dy);
  ctx.globalAlpha = 1;
}
// кадр и смещение обычного монстра (одинаково для тела и свечения)
function monPose(e) {
  const fps = e.type === 'bat' ? 10 : isShadowlike(e) || e.type === 'mage' || e.type === 'icespirit' || e.type === 'banshee' ? 4 : 6;
  let i = Math.floor(e.anim * fps);
  if (e.type === 'slime' || e.type === 'slimeRed') i = e.hopT > 0 ? 1 : Math.floor(e.anim * 3);
  const lift = e.type === 'bat' ? Math.round(Math.sin(e.anim * 5) * 2) - 2 : e.type === 'mage' ? Math.round(Math.sin(e.anim * 3) * 1.5) : 0;
  return { i, lift, flip: Game.player && Game.player.x < e.x };
}
