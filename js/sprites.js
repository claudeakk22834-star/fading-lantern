'use strict';
// ============================================================
// Пиксель-арт: палитра, спрайты-строки, иконки, процедурный босс и огонь
// ============================================================
const PAL = {
  '0': '#0d0b14', '1': '#2a2238', '2': '#4a3f5c', '3': '#8a7f9a', '4': '#e8e4f0',
  '5': '#5a2a1e', '6': '#8b4a2b', '7': '#c9824a', '8': '#f2c48d',
  '9': '#2b4a8b', 'a': '#4f7fd1', 'b': '#9cd1ff',
  'c': '#1e4d2b', 'd': '#3c8a3f', 'e': '#8fd14f',
  'f': '#7a1e2b', 'g': '#d13c3c', 'h': '#ff8c5a', 'i': '#ffd84f', 'j': '#fff4b0',
  'k': '#3a1e5a', 'l': '#7a3cc9', 'm': '#c08cff', 'n': '#5a5a6a', 'o': '#9a9aaa',
  'E': '#0d0b14', // глаза: у NPC чёрные, у героя — цвет из редактора внешности
};

function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function whiteOf(img, color = '#ffffff') {
  const c = makeCanvas(img.width, img.height), x = c.getContext('2d');
  x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in';
  x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  return c;
}
// Объёмное затенение: верхняя кромка светлее, нижняя темнее (свет сверху-слева)
function shadeCanvas(c) {
  const x = c.getContext('2d'), w = c.width, h = c.height, d = x.getImageData(0, 0, w, h), a = d.data, src = new Uint8ClampedArray(a);
  const out = k => src[k + 3] === 0 || (src[k] === 13 && src[k + 1] === 11 && src[k + 2] === 20);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4; if (out(k)) continue;
    const up = j === 0 || out(k - w * 4), dn = j === h - 1 || out(k + w * 4), lf = i === 0 || out(k - 4);
    const f = up ? 1.25 : dn ? 0.75 : lf ? 1.1 : 1;
    if (f !== 1) for (let q = 0; q < 3; q++) a[k + q] = Math.min(255, src[k + q] * f);
  }
  x.putImageData(d, 0, 0);
}
const mirror = halves => halves.map(hh => hh + [...hh].reverse().join(''));
// rows: массив строк, символ = цвет палитры, '.' = прозрачный
function spr(rows, remap = null, flip = false, shade = false) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  const c = makeCanvas(w, h), x = c.getContext('2d');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let ch = rows[j][i];
    if (!ch || ch === '.' || ch === ' ') continue;
    if (remap && remap[ch]) ch = remap[ch];
    x.fillStyle = PAL[ch] || (ch[0] === '#' ? ch : '#ff00ff'); // в remap можно класть и цвет напрямую (внешность героя)
    x.fillRect(flip ? w - 1 - i : i, j, 1, 1);
  }
  if (shade) shadeCanvas(c);
  return { img: c, white: whiteOf(c), w, h };
}

// ---------- герой: голова 8 строк (причёска) + тело 5 строк + ноги 3 строки ----------
// символы: 6 — волосы, 8 — кожа, E — глаза, 9 — одежда, a — отделка, 5 — пояс и обувь
const HERO_BODY = {
  down: ['...0a999999a0...', '..08a9a99a9a80..', '..080999999080..', '...0a955559a0...', '...0999999990...'],
  up: ['...0a999999a0...', '..08a999999a80..', '..080999999080..', '...0a955559a0...', '...0999999990...'],
  side: ['....0a99990.....', '....0a99980.....', '....0a99980.....', '....0955590.....', '....0999990.....'],
};
// причёски: строки головы для вида спереди, сзади и сбоку; body — правки верхних строк тела (длинные волосы, хвост)
const HAIR_STYLES = {
  short: {
    down: ['................', '.....000000.....', '....06666660....', '...0666666660...', '...0668888660...', '...068E88E860...', '...0088888800...', '....00888800....'],
    up: ['................', '.....000000.....', '....06666660....', '...0666666660...', '...0666666660...', '...0666666660...', '...0066666600...', '....00888800....'],
    side: ['................', '.....00000......', '....0666660.....', '...066666660....', '...066668880....', '...06668E800....', '...006888880....', '....0088880.....'],
  },
  long: {
    down: ['................', '.....000000.....', '....06666660....', '...0666666660...', '...0668888660...', '...068E88E860...', '...0688888860...', '...0668888660...'],
    up: ['................', '.....000000.....', '....06666660....', '...0666666660...', '...0666666660...', '...0666666660...', '...0666666660...', '...0666666660...'],
    side: ['................', '.....00000......', '....0666660.....', '...066666660....', '...066668880....', '...06668E800....', '...066888880....', '...06608880.....'],
    body: { down: { 0: '..06a999999a60..' }, up: { 0: '...0a666666a0...', 1: '..08a066660a80..' }, side: { 0: '...06a99990.....' } },
  },
  spiky: {
    down: ['....00.00.00....', '...0660660660...', '...0666666660...', '...0666666660...', '...0668888660...', '...068E88E860...', '...0088888800...', '....00888800....'],
    up: ['....00.00.00....', '...0660660660...', '...0666666660...', '...0666666660...', '...0666666660...', '...0666666660...', '...0066666600...', '....00888800....'],
    side: ['...00.00........', '...0660660......', '...066666660....', '...066666660....', '...066668880....', '...06668E800....', '...006888880....', '....0088880.....'],
  },
  tail: {
    down: ['................', '.....000000.....', '....06666660....', '...0666666660...', '...0668888660...', '...068E88E860...', '...0088888800...', '....00888800....'],
    up: ['................', '.....000000.....', '....06666660....', '...0666666660...', '...0666666660...', '...0666666660...', '...0066666600...', '....00666600....'],
    side: ['................', '.....00000......', '....0666660.....', '..0066666660....', '.06066668880....', '.0606668E800....', '..0006888880....', '....0088880.....'],
    body: { up: { 0: '...0a906609a0...' } },
  },
  curly: {
    down: ['................', '....00000000....', '...0666666660...', '..066666666660..', '..066688886660..', '..0668E88E8660..', '..006888888600..', '....00888800....'],
    up: ['................', '....00000000....', '...0666666660...', '..066666666660..', '..066666666660..', '..066666666660..', '..006666666600..', '....00888800....'],
    side: ['................', '....000000......', '...06666660.....', '..0666666660....', '..0666668880....', '..066668E800....', '..0066888880....', '....0088880.....'],
  },
  bald: {
    down: ['................', '.....000000.....', '....08888880....', '...0888888880...', '...0888888880...', '...088E88E880...', '...0088888800...', '....00888800....'],
    up: ['................', '.....000000.....', '....08888880....', '...0888888880...', '...0888888880...', '...0888888880...', '...0088888800...', '....00888800....'],
    side: ['................', '.....00000......', '....0888880.....', '...088888880....', '...088888880....', '...08888E800....', '...008888880....', '....0088880.....'],
  },
};
const HERO_LEGS = {
  front: [
    ['....09900990....', '....05500550....', '....00000000....'],
    ['...09900.0990...', '...0550..0550...', '...000....000...'],
  ],
  side: [
    ['....099990......', '....055550......', '....000000......'],
    ['...0990.0990....', '...0550.0550....', '...000...000....'],
  ],
};
function heroRows(style, view) {
  const H = HAIR_STYLES[style] || HAIR_STYLES.short, body = HERO_BODY[view].slice(), fix = H.body && H.body[view];
  if (fix) for (const k in fix) body[k] = fix[k];
  return H[view].concat(body);
}
function buildChar(remap, style = 'short') {
  const r = {};
  for (const dir of ['down', 'up', 'right', 'left']) {
    const view = dir === 'down' ? 'down' : dir === 'up' ? 'up' : 'side', body = heroRows(style, view);
    const legs = (dir === 'down' || dir === 'up') ? HERO_LEGS.front : HERO_LEGS.side;
    r[dir] = legs.map(l => spr(body.concat(l), remap, dir === 'left', true));
  }
  return r;
}

// ---------- враги ----------
const SLIME = [
  ['................', '................', '................', '................', '................',
    '......0000......', '....00eeee00....', '...0eeeeeeee0...', '..0ee4eeee4ee0..', '..0ee0eeee0ee0..',
    '..0eeeeeeeeee0..', '..0deeeeeeeed0..', '..0ddeeeeeedd0..', '...0dddddddd0...', '....00000000....', '................'],
  ['................', '................', '................', '................', '................', '................',
    '.....000000.....', '...00eeeeee00...', '..0eeeeeeeeee0..', '.0ee4eeeeee4ee0.', '.0ee0eeeeee0ee0.',
    '.0eeeeeeeeeeee0.', '.0ddeeeeeeeedd0.', '..0dddddddddd0..', '...0000000000...', '................'],
];
const BAT = [
  ['................', '................', '................', '.0............0.', '.00....00....00.',
    '.0k0..0kk0..0k0.', '.0kk00kkkk00kk0.', '.0kkkkgkkgkkkk0.', '..0kkkkkkkkkk0..', '...00.0kk0.00...',
    '......0000......', '................', '................', '................', '................', '................'],
  ['................', '................', '................', '................', '................',
    '......0kk0......', '.....0kkkk0.....', '...00kgkkgk00...', '.00kkkkkkkkkk00.', '0kkk0kkkkkk0kkk0',
    '0kk0.0kkkk0.0kk0', '0k0...0000...0k0', '00............00', '................', '................', '................'],
];
const SKEL_TOP = [
  '................', '.....000000.....', '....04444440....', '...0444444440...', '...0400440040...',
  '...0444004440...', '....04343430....', '.....000000.....', '....00444400....', '...0403443040...',
  '...0400440040...', '...0403443040...', '....00444400....',
];
const SKEL_LEGS = [
  ['....04000040....', '....04000040....', '...0040..0400...'],
  ['...040....040...', '...040....040...', '..0040....0400..'],
];
const SHADOW_TOP = [
  '................', '......0000......', '.....011110.....', '....01111110....', '....01m11m10....',
  '....01111110....', '...0111111110...', '...0k111111k0...', '..0k11111111k0..', '..0k11111111k0..',
  '..011111111110..', '...0111111110...', '...01k1111k10...',
];
const SHADOW_TAILS = [
  ['....01.11.10....', '....0..00..0....', '................'],
  ['....0.1..1.0....', '.....0....0.....', '................'],
];
const VK_TOP = mirror(['........', '.....000', '....0222', '...02232', '...022mm', '...02222', '..000222', '.0ll0122', '.0lm0112', '..00k112', '...0k121', '...0kkmk', '....0111']);
const VK_LEGS = [mirror(['....010.', '....010.', '...000..']), mirror(['...010..', '...010..', '..000...'])];
const MAGE = mirror(['........', '......00', '.....0kk', '....0kkk', '...0kk00', '...0k0m0', '...0kk00', '...0lkkk', '..0llkkl', '..0lkkll', '..0lkkkl', '.0llkkkl', '.0lkkkkl', '.0lkkkll', '.0llkkll', '..000000']);
const CHEST = [
  '................', '................', '................', '................',
  '..000000000000..', '.06666666666660.', '.06777777777760.', '.06666666666660.',
  '.000000ii000000.', '.06666i00i66660.', '.06777i00i77760.', '.06666666666660.',
  '.06777777777760.', '.06666666666660.', '..000000000000..', '................',
];
const CHEST_OPEN = CHEST.slice(0, 4).concat(['..000000000000..', '.01111111111110.', '.01111111111110.', '.06666666666660.'], CHEST.slice(8));

// ---------- иконки 8x8 ----------
const ICONS = {
  potion: ['...00...', '..0660..', '..0440..', '.0gggg0.', '0gg4ggg0', '0gggggg0', '0gggggg0', '.000000.'],
  oil: ['...00...', '..0660..', '..0jj0..', '.0iiii0.', '0ii4iii0', '0iiiiii0', '0hhhhhh0', '.000000.'],
  weapon: ['......04', '.....043', '....0430', '...0430.', '0.0430..', '.0730...', '0770....', '00......'],
  armor: ['........', '.00..00.', '0aa00aa0', '0aaaaaa0', '.0abba0.', '.0aaaa0.', '.0aaaa0.', '..0000..'],
  lantern: ['...00...', '..0..0..', '.000000.', '.0ijji0.', '.0ijji0.', '.0iiii0.', '.000000.', '........'],
  ember: ['...0....', '..0h0...', '.0hih0..', '.0hjih0.', '0hijjih0', '0hijjih0', '.0hiih0.', '..0000..'],
  coin: ['..0000..', '.0iiii0.', '0iijiii0', '0ijiiii0', '0iiiii60', '0iiii660', '.066660.', '..0000..'],
  mushroom: ['..0000..', '.0bbbb0.', '0bb4bbb0', '0bbbbbb0', '.000000.', '..0440..', '..0440..', '..0000..'],
  shard: ['...00...', '..0m40..', '..0ml0..', '.0mml40.', '.0mlll0.', '.0llkl0.', '..0lk0..', '...00...'],
  heart: ['.00.00..', '0gg0gg0.', '0ggggg0.', '0ggggg0.', '.0ggg0..', '..0g0...', '...0....', '........'],
  amulet: ['.000000.', '0......0', '.0....0.', '..0..0..', '..0ii0..', '.0ihhi0.', '.0ihhi0.', '..0000..'],
  potion_big: ['..0000..', '..0660..', '.0g44g0.', '0gggggg0', '0gg4ggg0', '0gggggg0', '0ffffff0', '.000000.'],
  potion_light: ['...00...', '..0660..', '..0bb0..', '.0bbbb0.', '0bb4bbb0', '0bbbbbb0', '0aaaaaa0', '.000000.'],
  potion_power: ['...00...', '..0660..', '..0hh0..', '.0hhhh0.', '0hh4hhh0', '0hhhhhh0', '0gggggg0', '.000000.'],
  potion_guard: ['...00...', '..0660..', '..0aa0..', '.0aaaa0.', '0aa4aaa0', '0aaaaaa0', '09999990', '.000000.'],
  mat_light: ['...0....', '..0j0...', '.0jij0..', '0jiiij0.', '.0jij0..', '..0j0...', '...0....', '........'],
  mat_dark: ['...00...', '..0ml0..', '.0mmll0.', '.0mlkl0.', '.0llkk0.', '..0lk0..', '...00...', '........'],
  mat_star: ['...a....', '..0b0...', 'a0bbb0a.', '.0b4b0..', 'a0bbb0a.', '..0b0...', '...a....', '........'],
  mat_heart: ['.00.00..', '0hh0hh0.', '0hgggh0.', '0ggfgg0.', '.0gfg0..', '..0g0...', '...0....', '........'],
  gear: ['...33...', '.3.33.3.', '..3333..', '333..333', '333..333', '..3333..', '.3.33.3.', '...33...'],
};
// внешность героя зависит от брони: ткань, кожа, кольчуга, латы, тьма, золото
const HERO_LOOKS = {
  cloth: null,
  leather: { '9': '5', 'a': '7', '5': '0' },
  chain: { '9': 'n', 'a': 'o', '5': '5' },
  plate: { '9': '3', 'a': '4', '5': 'n' },
  void: { '9': 'k', 'a': 'l', '5': 'm' },
  gold: { '9': '7', 'a': 'i', '5': 'h' },
};
const CAPE_COLORS = { plate: ['#7a1e2b', '#d13c3c'], void: ['#1a0f2e', '#3a1e5a'], gold: ['#7a1e2b', '#d13c3c'] };
const BLADE_COLORS = { common: ['#8a7f9a', '#c9c4d6'], uncommon: ['#9a9aaa', '#e8e4f0'], rare: ['#4f7fd1', '#9cd1ff'], epic: ['#7a3cc9', '#c08cff'], legendary: ['#ff8c5a', '#fff4b0'] };

const SPR = {};
function buildSprites() {
  SPR.heroLooks = {};
  for (const k in HERO_LOOKS) SPR.heroLooks[k] = buildChar(HERO_LOOKS[k]);
  SPR.hero = SPR.heroLooks.cloth;
  SPR.elder = buildChar({ '6': '4', '9': 'l', 'a': 'm', '5': 'i' });
  SPR.smith = buildChar({ '6': '0', '9': '5', 'a': '6', '5': 'n' });
  SPR.smith2 = buildChar({ '6': 'b', '9': '2', 'a': '3', '5': 'b', '8': 'o' });
  SPR.eternal = buildChar({ '6': 'm', '9': 'k', 'a': 'l', '5': 'i' });
  SPR.merchant = buildChar({ '6': 'h', '9': 'c', 'a': 'd', '5': '6' });
  SPR.hunter = buildChar({ '6': '5', '9': '6', 'a': '7', '5': 'c' });
  SPR.guard = buildChar({ '6': 'n', '9': 'n', 'a': 'o', '5': '5' });
  SPR.mentor = buildChar({ '6': '3', '9': 'c', 'a': 'd', '5': '0' }); // наставник Орвин: седой, в зелёном плаще
  SPR.slime = SLIME.map(r => spr(r, null, false, true));
  SPR.slimeRed = SLIME.map(r => spr(r, { 'e': 'h', 'd': 'g' }, false, true));
  SPR.bat = BAT.map(r => spr(r, null, false, true));
  SPR.skeleton = SKEL_LEGS.map(l => spr(SKEL_TOP.concat(l), null, false, true));
  SPR.knight = SKEL_LEGS.map(l => spr(SKEL_TOP.concat(l), { '4': 'o', '3': 'g' }, false, true));
  SPR.shadow = SHADOW_TAILS.map(t => spr(SHADOW_TOP.concat(t)));
  SPR.wraith = SHADOW_TAILS.map(t => spr(SHADOW_TOP.concat(t), { '1': '2', 'k': '3', 'm': 'b' }));
  SPR.voidknight = VK_LEGS.map(l => spr(VK_TOP.concat(l), null, false, true));
  SPR.mage = [spr(MAGE, null, false, true), spr(MAGE, null, false, true)];
  SPR.chest = spr(CHEST, null, false, true); SPR.chestOpen = spr(CHEST_OPEN, null, false, true);
  SPR.icon = {};
  for (const k in ICONS) SPR.icon[k] = spr(ICONS[k]);
  SPR.boss = makeBossBody();
}

// Процедурное тело босса: тёмная сфера с дизерингом
function makeBossBody() {
  const S = 40, c = makeCanvas(S, S), x = c.getContext('2d'), r = 17, rng = mulberry32(99);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const dx = i - S / 2 + 0.5, dy = j - S / 2 + 0.5, d = Math.hypot(dx, dy);
    if (d > r) continue;
    let col = PAL['1'];
    if (d > r - 1.2) col = PAL['0'];
    else if (dx + dy < -14 && (i + j) % 2 === 0) col = PAL['l'];
    else if (dx + dy < -8) col = PAL['k'];
    else if (dx + dy > 14) col = PAL['0'];
    else if (rng() < 0.12) col = PAL['k'];
    x.fillStyle = col; x.fillRect(i, j, 1, 1);
  }
  return { img: c, white: whiteOf(c), w: S, h: S };
}

// Глаз босса, следит за героем
function drawBossEye(ctx, cx, cy, ang, open, shielded) {
  const ex = Math.round(cx), ey = Math.round(cy);
  const h = Math.max(1, Math.round(4 * open));
  // миндалевидный глаз: ширина строки сужается к верху и низу
  for (let dy = -h - 1; dy <= h; dy++) {
    const k = Math.abs(dy + 0.5) / (h + 1);
    const half = Math.round(8 * Math.sqrt(Math.max(0, 1 - k * k)));
    if (half <= 0) continue;
    ctx.fillStyle = PAL['0']; ctx.fillRect(ex - half - 1, ey + dy, half * 2 + 2, 1);
    if (half > 1 && dy > -h - 1 && dy < h) { ctx.fillStyle = shielded ? PAL['m'] : PAL['j']; ctx.fillRect(ex - half + 1, ey + dy, half * 2 - 2, 1); }
  }
  if (open > 0.3) {
    const px = Math.round(ex + Math.cos(ang) * 3), py = Math.round(ey - 0.5 + Math.sin(ang) * 1.5);
    ctx.fillStyle = shielded ? PAL['k'] : PAL['f']; ctx.fillRect(px - 2, py - 2, 4, 4);
    ctx.fillStyle = PAL['0']; ctx.fillRect(px - 1, py - 2, 2, 4);
    ctx.fillStyle = PAL['4']; ctx.fillRect(px - 2, py - 2, 1, 1);
  }
}

// Анимированный огонь (костёр, жаровня)
function drawFire(ctx, x, y, t, size = 1, lit = true) {
  x = Math.round(x); y = Math.round(y);
  // поленья
  ctx.fillStyle = PAL['5']; ctx.fillRect(x - 6, y - 2, 12, 3);
  ctx.fillStyle = PAL['6']; ctx.fillRect(x - 5, y - 3, 4, 2); ctx.fillRect(x + 1, y - 3, 4, 2);
  ctx.fillStyle = PAL['0']; ctx.fillRect(x - 6, y + 1, 12, 1);
  if (!lit) { ctx.fillStyle = PAL['2']; ctx.fillRect(x - 2, y - 4, 4, 1); return; }
  const cols = [PAL['f'], PAL['g'], PAL['h'], PAL['i'], PAL['j']];
  for (let i = 0; i < 5; i++) {
    const hgt = Math.round((9 - i * 1.5) * size + Math.sin(t * 9 + i * 1.7) * 1.5);
    const w = Math.max(1, Math.round((7 - i * 1.3) * size));
    const sway = Math.round(Math.sin(t * 6 + i) * 0.8);
    ctx.fillStyle = cols[i];
    ctx.fillRect(x - Math.floor(w / 2) + sway, y - 3 - hgt, w, hgt);
  }
}

// Пиксельный круг (заливка сканлайнами), основа для света и телеграфов
function pixelCircle(ctx, cx, cy, r) {
  cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy));
    ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
  }
}
function pixelRing(ctx, cx, cy, r, step = 0.12) {
  for (let a = 0; a < Math.PI * 2; a += step) ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1);
}
