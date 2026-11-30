'use strict';
// ============================================================
// Ядро: константы, холсты, ввод, звук, эффекты, текст
// ============================================================
const GAME_VERSION = '0.9.8-beta'; // версия игры: титульный экран, пауза, сохранение
// W — ширина кадра: 320 на компьютере; на телефоне растёт до 420 под вытянутый экран, чтобы не было чёрных полос
let W = 320;
const H = 180, TILE = 16;
const DEV_PREFIX = window.DEV_BUILD ? 'dev_' : ''; // тестовая версия (creator-test/game) хранит сейвы отдельно
const ASSET_BASE = window.DEV_BUILD ? '../../' : ''; // картинки из assets/ (тестовая версия лежит на две папки глубже)
// спрайт-листы эффектов (кадры в один ряд), например отрендеренные в Blender; пока не загрузились — рисуется старый вариант
const FX_SHEETS = {};
function loadSheet(id, src, fw, fh, frames) {
  const img = new Image(), s = { img, fw, fh, frames, ok: false };
  img.onload = () => { s.ok = true; };
  img.src = ASSET_BASE + src; FX_SHEETS[id] = s; return s;
}
// эффекты, отрендеренные в Blender (палитра игры, без сглаживания): assets/fx/*.png, кадры в один ряд
const FX_SHEET_LIST = [
  ['bonfire', 'assets/fx/bonfire.png', 32, 40, 8], ['brazierFire', 'assets/fx/brazier_fire.png', 16, 22, 8],
  ['spark', 'assets/fx/spark.png', 12, 12, 4], ['hit', 'assets/fx/hit.png', 16, 16, 4], ['flash', 'assets/fx/flash.png', 144, 144, 10],
  ['poof', 'assets/fx/poof.png', 32, 32, 8], ['bossBurst', 'assets/fx/boss_burst.png', 96, 96, 12], ['levelup', 'assets/fx/levelup.png', 32, 64, 10],
  ['icePortal', 'assets/fx/ice_portal.png', 48, 48, 12], ['voidPortal', 'assets/fx/void_portal.png', 48, 48, 12],
];
for (const [id, src, w, h, n] of FX_SHEET_LIST) loadSheet(id, src, w, h, n);
function drawSheet(ctx, id, frame, cx, cy) {
  const s = FX_SHEETS[id]; if (!s || !s.ok) return false;
  const f = ((Math.floor(frame) % s.frames) + s.frames) % s.frames;
  ctx.drawImage(s.img, f * s.fw, 0, s.fw, s.fh, Math.round(cx - s.fw / 2), Math.round(cy - s.fh / 2), s.fw, s.fh);
  return true;
}
const FILL_SCREEN = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
const FONT = '"Press Start 2P", "Courier New", monospace';

const view = document.getElementById('game');
const vctx = view.getContext('2d');
const buf = document.createElement('canvas'); buf.width = W; buf.height = H;
const bctx = buf.getContext('2d');
const dark = document.createElement('canvas'); dark.width = W; dark.height = H;
const dctx = dark.getContext('2d');
let SCALE = 3, STAGE_OX = 0;

function resize() {
  const dpr = window.devicePixelRatio || 1;
  if (FILL_SCREEN) { // телефон: кадр шире и масштаб дробный — игра занимает весь экран
    W = Math.max(320, Math.min(420, Math.round(H * innerWidth / innerHeight)));
    SCALE = Math.min(innerWidth * dpr / W, innerHeight * dpr / H);
  } else { // компьютер: целый масштаб, пиксели ровные
    W = 320;
    SCALE = Math.max(1, Math.floor(Math.min(innerWidth * dpr / W, innerHeight * dpr / H)));
  }
  view.width = Math.round(W * SCALE); view.height = Math.round(H * SCALE);
  view.style.width = (view.width / dpr) + 'px';
  view.style.height = (view.height / dpr) + 'px';
  if (buf.width !== W) { buf.width = W; dark.width = W; }
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 250)); // iOS сообщает новый размер с задержкой
if (window.visualViewport) visualViewport.addEventListener('resize', resize); // панели браузера на телефоне
// «сцена 320»: катсцены и меню, нарисованные под ширину 320, на широком экране рисуются по центру
function staged(ctx, fn, fill) {
  const full = W;
  if (full === 320) return fn();
  const ox = Math.floor((full - 320) / 2);
  if (fill) { ctx.fillStyle = fill; ctx.fillRect(0, 0, full, H); }
  ctx.save(); ctx.translate(ox, 0); ctx.beginPath(); ctx.rect(0, 0, 320, H); ctx.clip();
  W = 320; STAGE_OX = ox;
  try { fn(); } finally { W = full; STAGE_OX = 0; ctx.restore(); }
}
resize();

// ---------- математика ----------
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash2(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
let UID = 1;
const uid = () => 'u' + (Date.now() % 1e7).toString(36) + (UID++).toString(36);

// ---------- ввод ----------
const Input = {
  down: new Set(), pressed: new Set(), carry: new Set(), // carry: нажатия во время hit-stop не теряются
  isDown(codes) { return codes.some(c => this.down.has(c)); },
  hit(codes) { return codes.some(c => this.pressed.has(c)); },
  endFrame() { this.pressed.clear(); },
};
const KEYS = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  attack: ['KeyJ', 'KeyZ'], bolt: ['KeyK', 'KeyX'], flash: ['KeyL', 'KeyC'], dash: ['Space', 'ShiftLeft', 'ShiftRight'],
  use: ['KeyE', 'Enter'], inv: ['KeyI', 'Tab'], map: ['KeyM'], potion: ['KeyQ', 'Digit1'], pause: ['Escape', 'KeyP'], settings: ['KeyO'],
  p2: ['Digit2'], p3: ['Digit3'], p4: ['Digit4'], p5: ['Digit5'], beam: ['KeyU', 'KeyV'], p6: ['Digit6', 'KeyR'],
  confirm: ['Enter', 'KeyE', 'Space', 'KeyJ', 'KeyZ'], back: ['Escape', 'Backspace'], drop: ['KeyX', 'Delete'],
};
const held = k => Input.isDown(KEYS[k]);
const tap = k => Input.hit(KEYS[k]);
const BLOCK_DEFAULT = new Set(['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace']);
addEventListener('keydown', e => {
  if (!e.repeat) Input.pressed.add(e.code);
  Input.down.add(e.code);
  if (BLOCK_DEFAULT.has(e.code)) e.preventDefault();
  Sfx.unlock();
});
addEventListener('keyup', e => Input.down.delete(e.code));
addEventListener('blur', () => Input.down.clear());
addEventListener('mousedown', () => Sfx.unlock());
document.addEventListener('visibilitychange', () => {
  if (!Sfx.ctx) return;
  if (document.hidden) Sfx.ctx.suspend(); else Sfx.ctx.resume();
});

// ---------- звук (синтез WebAudio) ----------
// Шины: [звуки -> master(SFX)] + [музыка -> Music.vol] -> mix -> лимитер (страховка от клиппинга) -> выход
const Sfx = {
  ctx: null, master: null, mix: null, noiseBuf: null, sfxVol: 1, musicVol: 0.7,
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const lim = c.createDynamicsCompressor();
      lim.threshold.value = -6; lim.knee.value = 4; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.25;
      lim.connect(c.destination);
      this.mix = c.createGain(); this.mix.gain.value = 0.9; this.mix.connect(lim);
      this.master = c.createGain(); this.master.connect(this.mix);
      this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.setSfxVolume(this.sfxVol);
      Music.start(c, this.mix, this.musicVol);
    } catch (e) { this.ctx = null; }
  },
  // ползунок 0..1 -> квадрат -> усиление шины
  setSfxVolume(v) { this.sfxVol = v; if (this.master) this.master.gain.value = 0.45 * v * v; },
  setMusicVolume(v) { this.musicVol = v; Music.setVolume(v); },
  tone(freq, dur, type = 'square', vol = 0.5, slide = 0, delay = 0) {
    if (!this.ctx || this.sfxVol <= 0) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol = 0.4, freq = 1200, delay = 0) {
    if (!this.ctx || this.sfxVol <= 0) return;
    const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; // общий буфер шума, случайное смещение
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random() * Math.max(0, 1 - dur), dur + 0.02);
  },
  play(name) {
    switch (name) {
      case 'swing': this.noise(0.08, 0.22, 3200); break;
      case 'hit': this.tone(190, 0.1, 'square', 0.35, -120); this.noise(0.06, 0.3, 2000); break;
      case 'crit': this.tone(330, 0.16, 'square', 0.4, -250); this.noise(0.1, 0.4, 2600); break;
      case 'immune': this.tone(1300, 0.06, 'triangle', 0.2); break;
      case 'hurt': this.tone(150, 0.22, 'sawtooth', 0.35, -90); break;
      case 'kill': this.tone(420, 0.08, 'square', 0.28, 300); this.tone(720, 0.1, 'square', 0.22, 0, 0.06); break;
      case 'coin': this.tone(920, 0.05, 'square', 0.2); this.tone(1380, 0.09, 'square', 0.2, 0, 0.05); break;
      case 'ember': this.tone(520, 0.12, 'triangle', 0.3, 420); break;
      case 'bolt': this.tone(640, 0.18, 'sawtooth', 0.22, -420); break;
      case 'flash': this.tone(220, 0.5, 'triangle', 0.45, 900); this.noise(0.4, 0.28, 5000); break;
      case 'dash': this.noise(0.12, 0.25, 900); break;
      case 'level': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.18, 'square', 0.25, 0, i * 0.09)); break;
      case 'quest': [392, 523, 659].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.4, 0, i * 0.1)); break;
      case 'talk': this.tone(rand(480, 620), 0.03, 'square', 0.1); break;
      case 'select': this.tone(700, 0.04, 'square', 0.16); break;
      case 'confirm': this.tone(880, 0.07, 'square', 0.2); this.tone(1320, 0.07, 'square', 0.18, 0, 0.05); break;
      case 'deny': this.tone(160, 0.15, 'square', 0.25); break;
      case 'potion': this.tone(400, 0.25, 'sine', 0.4, 500); break;
      case 'rest': [262, 330, 392, 523].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.32, 0, i * 0.12)); break;
      case 'door': this.noise(0.3, 0.3, 400); break;
      case 'death': this.tone(300, 0.9, 'sawtooth', 0.35, -260); break;
      case 'boss': this.tone(70, 0.7, 'sawtooth', 0.45, -30); this.noise(0.6, 0.35, 300); break;
      case 'shoot': this.tone(260, 0.12, 'triangle', 0.22, -100); break;
      case 'chest': [600, 800, 1000].forEach((f, i) => this.tone(f, 0.1, 'square', 0.22, 0, i * 0.07)); break;
      case 'parry': this.tone(1500, 0.06, 'square', 0.18, -600); break;
      case 'shield': this.tone(1000, 0.3, 'triangle', 0.3, -700); this.noise(0.3, 0.3, 3000); break;
      case 'slam': this.noise(0.25, 0.45, 500); this.tone(90, 0.25, 'square', 0.3, -40); break;
      case 'scream': this.tone(980, 0.7, 'sawtooth', 0.22, -700); this.tone(1240, 0.6, 'triangle', 0.15, -800, 0.05); this.noise(0.5, 0.18, 4000); break;
      case 'beam': this.tone(1400, 0.3, 'sine', 0.3, -900); this.tone(700, 0.35, 'triangle', 0.25, 300); this.noise(0.2, 0.2, 7000); break;
      case 'tick': this.tone(2600, 0.03, 'triangle', 0.12); break;
      case 'tock': this.tone(1750, 0.04, 'triangle', 0.12); break;
      case 'tickfar': this.tone(2600, 0.025, 'triangle', 0.045); break;
      case 'clockset': [1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, 0.35, 'sine', 0.22, 0, i * 0.08)); this.noise(0.25, 0.12, 6000); break;
      case 'crumble': this.noise(0.35, 0.35, 700); this.tone(70, 0.3, 'square', 0.18, -25); break;
      case 'rewind': {
        this.tone(220, 1.8, 'sawtooth', 0.14, 1100); // перемотка: звук ползёт вверх, тиканье всё чаще
        for (let i = 0, d = 0.1; i < 26; i++) { this.tone(i % 2 ? 1750 : 2600, 0.02, 'triangle', 0.1, 0, d); d += 0.2 * Math.pow(0.88, i); }
        break;
      }
      case 'anvil': this.tone(1250, 0.25, 'triangle', 0.3, -50); this.tone(1870, 0.18, 'sine', 0.18, 0, 0.01); this.noise(0.06, 0.35, 6000); this.tone(1250, 0.2, 'triangle', 0.12, -50, 0.22); break;
    }
  },
};

// ---------- эффекты: частицы, цифры, тряска, hit-stop ----------
const FX = {
  parts: [], texts: [], trauma: 0, hitstop: 0, flash: 0, flashColor: '#ffffff', shakeT: 0, shakeX: 0, shakeY: 0,
  settings: { shake: 1, softFlash: false, numbers: true, ambient: true, glitch: true },
  anims: [], // разовые анимации из спрайт-листов (вспышка, взрывы, искры удара)
  reset() { this.parts.length = 0; this.texts.length = 0; this.anims.length = 0; this.trauma = 0; this.hitstop = 0; this.flash = 0; },
  anim(id, x, y, fps = 18) { const s = FX_SHEETS[id]; if (s && s.ok) this.anims.push({ id, x, y, t: 0, fps, n: s.frames }); },
  drawAnims(ctx, camX, camY) { for (const a of this.anims) drawSheet(ctx, a.id, a.t * a.fps, a.x - camX, a.y - camY); },
  burst(x, y, n, colors, speed = 60, life = 0.5, grav = 0, size = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * rand(0.3, 1);
      const l = life * rand(0.5, 1);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: l, max: l, c: pick(colors), s: size, g: grav });
    }
  },
  text(x, y, str, color = '#ffffff', big = false) {
    const life = big ? 1.1 : 0.8;
    this.texts.push({ x: x + rand(-3, 3), y, str: String(str), color, big, life, max: life, vy: big ? -34 : -26 });
  },
  addTrauma(a) { this.trauma = Math.min(1, this.trauma + a); },
  stop(d) { this.hitstop = Math.max(this.hitstop, d); }, // наложение: берём более длинный, не сбрасываем
  screenFlash(a, color = '#ffffff') {
    this.flash = Math.max(this.flash, this.settings.softFlash ? a * 0.3 : a);
    this.flashColor = color;
  },
  // тиры отклика из скилла game-feel
  feedback(tier, x, y, colors) {
    if (tier === 'small') { this.addTrauma(0.12); this.burst(x, y, 3, colors, 40, 0.3); }
    else if (tier === 'medium') { this.addTrauma(0.3); this.stop(0.05); this.burst(x, y, 8, colors, 70, 0.45); }
    else { this.addTrauma(0.6); this.stop(0.11); this.burst(x, y, 26, colors, 110, 0.7); }
  },
  update(dt, simDt) {
    this.trauma = Math.max(0, this.trauma - 1.3 * dt); // реальное время: тряска гаснет и во время hit-stop
    this.shakeT += dt * 30;
    const s = this.trauma * this.trauma * this.settings.shake;
    this.shakeX = Math.round(6 * s * Math.sin(this.shakeT * 1.7));
    this.shakeY = Math.round(4 * s * Math.sin(this.shakeT * 2.3));
    if (this.trauma === 0) { this.shakeX = 0; this.shakeY = 0; }
    this.flash = Math.max(0, this.flash - dt * 2.5);
    for (const a of this.anims) a.t += simDt;
    this.anims = this.anims.filter(a => a.t * a.fps < a.n);
    const drag = Math.exp(-3.5 * simDt);
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.vy += p.g * simDt; p.vx *= drag; if (!p.g) p.vy *= drag;
      p.x += p.vx * simDt; p.y += p.vy * simDt; p.life -= simDt;
      if (p.life <= 0) this.parts.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.y += t.vy * dt; t.vy *= Math.exp(-4 * dt); t.life -= dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
  },
  drawParticles(ctx, cx, cy) {
    for (const p of this.parts) {
      ctx.globalAlpha = clamp(p.life / p.max * 1.5, 0, 1);
      ctx.fillStyle = p.c;
      ctx.fillRect(Math.round(p.x - cx), Math.round(p.y - cy), p.s, p.s);
    }
    ctx.globalAlpha = 1;
  },
  drawTexts(ctx, cx, cy) {
    if (!this.settings.numbers) return;
    for (const t of this.texts) {
      const k = t.life / t.max;
      ctx.globalAlpha = clamp(k * 2, 0, 1);
      const pop = t.big ? 1 + Math.max(0, (k - 0.8)) * 2.5 : 1; // небольшой «поп» в начале
      drawText(ctx, t.str, t.x - cx, t.y - cy, Math.round((t.big ? 8 : 6) * pop), t.color, 'center');
    }
    ctx.globalAlpha = 1;
  },
};

// ---------- текст (UI-слой, координаты низкого разрешения) ----------
let TEXT_FIX = null; // сенсорный режим подменяет подсказки с клавишами (js/touch.js)
// тексты с формами героя и героини пишутся как {мужская|женская}: «Я очнул{ся|ась}»
let HERO_FEM = () => false; // задаётся в js/creator.js
function genderFix(s) {
  if (typeof s !== 'string' || s.indexOf('{') < 0) return s;
  const f = HERO_FEM();
  return s.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, m, w) => (f ? w : m));
}
function fixText(s) { return genderFix(TEXT_FIX ? TEXT_FIX(s) : s); }
function drawText(ctx, str, x, y, size = 6, color = '#ffffff', align = 'left', shadow = true) {
  str = fixText(str);
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'top';
  if (shadow) { ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillText(str, x + 0.7, y + 0.7); }
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function textWidth(ctx, str, size = 6) { ctx.font = `${size}px ${FONT}`; return ctx.measureText(str).width; }
function wrapText(ctx, str, maxW, size = 6) {
  str = fixText(str);
  ctx.font = `${size}px ${FONT}`;
  const out = [];
  for (const para of String(str).split('\n')) {
    let line = '';
    for (const w of para.split(' ')) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test;
    }
    out.push(line);
  }
  return out;
}
