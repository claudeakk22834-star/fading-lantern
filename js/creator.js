'use strict';
// ============================================================
// Создание героя: кожа, глаза, цвет волос, причёска, одежда -> вступительная катсцена
// Внешность хранится в сохранении (player.appearance) и пересобирает все спрайты героя,
// включая доспехи (броня меняет одежду, но лицо и волосы остаются твоими) и героя во вступлении.
// ============================================================
const APPEARANCE = {
  gender: [{ name: 'Герой' }, { name: 'Героиня' }], // меняет формы слов в сюжете: «Я очнулся» / «Я очнулась»
  skin: [
    { name: 'Светлая', c: '#f2c48d' }, { name: 'Бледная', c: '#ffe2cc' }, { name: 'Загорелая', c: '#d9a066' },
    { name: 'Смуглая', c: '#b0743f' }, { name: 'Тёмная', c: '#7a4a2a' }, { name: 'Очень тёмная', c: '#4e2e1c' },
  ],
  eyes: [
    { name: 'Чёрные', c: '#0d0b14' }, { name: 'Карие', c: '#6a3a1e' }, { name: 'Голубые', c: '#4f9fe8' }, { name: 'Зелёные', c: '#3c9a3f' },
    { name: 'Серые', c: '#8a8f9a' }, { name: 'Янтарные', c: '#e0a020' }, { name: 'Фиолетовые', c: '#a060e0' },
  ],
  hair: [
    { name: 'Каштановые', c: '#8b4a2b' }, { name: 'Чёрные', c: '#1e1a26' }, { name: 'Тёмно-русые', c: '#5a3a22' }, { name: 'Светлые', c: '#d8b060' },
    { name: 'Рыжие', c: '#c9502a' }, { name: 'Седые', c: '#c9c4d6' }, { name: 'Синие', c: '#4f7fd1' }, { name: 'Розовые', c: '#e070a0' },
  ],
  style: [
    { id: 'short', name: 'Короткая' }, { id: 'long', name: 'Длинная' }, { id: 'spiky', name: 'Ёжик' },
    { id: 'tail', name: 'Хвост' }, { id: 'curly', name: 'Кудри' }, { id: 'bald', name: 'Бритая' },
  ],
  cloth: [ // одежда без брони: основной цвет, отделка, пояс и обувь
    { name: 'Синяя', c: ['#2b4a8b', '#4f7fd1', '#5a2a1e'] }, { name: 'Красная', c: ['#7a1e2b', '#d13c3c', '#3a1a14'] },
    { name: 'Зелёная', c: ['#1e4d2b', '#3c8a3f', '#5a2a1e'] }, { name: 'Серая', c: ['#4a4a5a', '#8a8a9a', '#2a2238'] },
    { name: 'Фиолетовая', c: ['#3a1e5a', '#7a3cc9', '#2a2238'] }, { name: 'Коричневая', c: ['#5a2a1e', '#c9824a', '#2a1a12'] },
    { name: 'Белая', c: ['#8a8a9a', '#e8e4f0', '#4a3f5c'] },
  ],
};
const LOOK_PARTS = ['gender', 'skin', 'eyes', 'hair', 'style', 'cloth'];
const DEFAULT_LOOK = { gender: 0, skin: 0, eyes: 0, hair: 0, style: 0, cloth: 0 }; // совпадает с прежним героем
// герой или героиня сейчас: в редакторе — выбор, во вступлении — выбранное, в игре — из сохранения
HERO_FEM = () => {
  const s = Game.state, a = s === 'create' ? Creator.look : s === 'intro' ? Game.pendingLook : Game.player && Game.player.appearance;
  return !!(a && a.gender === 1);
};
function fixLook(a) {
  const r = { ...DEFAULT_LOOK };
  if (a) for (const k of LOOK_PARTS) if (Number.isInteger(a[k]) && a[k] >= 0 && a[k] < APPEARANCE[k].length) r[k] = a[k];
  return r;
}
// пересобрать все спрайты героя под внешность
function applyAppearance(a) {
  a = fixLook(a);
  const base = { '8': APPEARANCE.skin[a.skin].c, 'E': APPEARANCE.eyes[a.eyes].c, '6': APPEARANCE.hair[a.hair].c };
  const cl = APPEARANCE.cloth[a.cloth].c, clothes = { '9': cl[0], 'a': cl[1], '5': cl[2] }, style = APPEARANCE.style[a.style].id;
  SPR.heroLooks = {};
  for (const k in HERO_LOOKS) SPR.heroLooks[k] = buildChar({ ...base, ...(HERO_LOOKS[k] || clothes) }, style);
  SPR.hero = SPR.heroLooks.cloth;
  SPR.heroModern = buildChar({ ...base, '9': cl[0], 'a': '3', '5': '0' }, style); // в нашем мире: куртка цвета одежды, джинсы, кеды
  return a;
}
// внешность из сохранения — для героя на титульном экране
function savedLook() {
  try { const d = JSON.parse(localStorage.getItem(SAVE_KEY)); return d && d.player ? { look: fixLook(d.player.appearance), armor: d.player.equipped && d.player.equipped.armor } : null; } catch (e) { return null; }
}

// ---------- экран создания ----------
const CR_ROWS = [
  { part: 'gender', label: 'Кто ты' }, { part: 'skin', label: 'Кожа' }, { part: 'eyes', label: 'Глаза' }, { part: 'hair', label: 'Цвет волос' },
  { part: 'style', label: 'Причёска' }, { part: 'cloth', label: 'Одежда' },
];
const Creator = {
  look: { ...DEFAULT_LOOK }, cur: 0, t: 0, lastHover: null, heads: null,
  open() {
    this.look = { ...DEFAULT_LOOK }; this.cur = 0; this.t = 0;
    applyAppearance(this.look); this.buildHeads();
    Game.state = 'create'; Sfx.play('confirm');
  },
  // миниатюры причёсок (только голова) в текущих цветах
  buildHeads() {
    const a = this.look, remap = { '8': APPEARANCE.skin[a.skin].c, 'E': APPEARANCE.eyes[a.eyes].c, '6': APPEARANCE.hair[a.hair].c };
    this.heads = APPEARANCE.style.map(st => spr(HAIR_STYLES[st.id].down, remap, false, true));
  },
  set(part, v) {
    const n = APPEARANCE[part].length;
    this.look[part] = (v + n) % n;
    applyAppearance(this.look); this.buildHeads(); Sfx.play('select');
  },
  randomize() {
    for (const k of LOOK_PARTS) this.look[k] = Math.floor(Math.random() * APPEARANCE[k].length);
    applyAppearance(this.look); this.buildHeads(); Sfx.play('confirm');
  },
  start() { // внешность готова: дальше вступительная катсцена
    Sfx.play('confirm'); Game.pendingLook = { ...this.look };
    Intro.start();
  },
  back() { Game.state = 'title'; applyAppearance(savedLook() ? savedLook().look : DEFAULT_LOOK); Sfx.play('select'); },
  update() {
    this.t += 1 / 60;
    const n = CR_ROWS.length + 2; // + «Случайно» и «Начать путь»
    if (tap('back')) return this.back();
    if (tap('up')) { this.cur = (this.cur + n - 1) % n; Sfx.play('select'); }
    if (tap('down')) { this.cur = (this.cur + 1) % n; Sfx.play('select'); }
    const row = CR_ROWS[this.cur];
    if (row && (tap('left') || tap('right'))) this.set(row.part, this.look[row.part] + (tap('right') ? 1 : -1));
    if (tap('confirm')) {
      if (this.cur === CR_ROWS.length) return this.randomize();
      if (this.cur === CR_ROWS.length + 1) return this.start();
      this.cur = Math.min(n - 1, this.cur + 1); Sfx.play('select'); // E на строке — к следующей
    }
    const z = clickedZone(); // мышь и касания
    if (!z || !z.startsWith('cr:')) return;
    const [, what, a, b] = z.split(':');
    if (what === 'sw') { this.cur = +a; this.set(CR_ROWS[+a].part, +b); }
    else if (what === 'arrow') { this.cur = +a; this.set(CR_ROWS[+a].part, this.look[CR_ROWS[+a].part] + +b); }
    else if (what === 'random') { this.cur = CR_ROWS.length; this.randomize(); }
    else if (what === 'start') this.start();
    else if (what === 'back') this.back();
  },
  // фон: тот же ночной пейзаж, что и в главном меню, но приглушённый
  drawBg(c, t) { UI.drawTitleWorld(c, t, true); },
  btn(u, id, x, y, w, h, label, sel, col = '#fff4b0') {
    zone(id, x, y, w, h);
    panel(u, x, y, w, h, sel ? col : '#5a5a6a', sel ? 'rgba(58,48,80,0.96)' : 'rgba(13,11,20,0.92)');
    drawText(u, label, x + w / 2, y + h / 2 - 2.5, 5, sel ? col : '#c9c4d6', 'center');
  },
  draw(u) {
    const a = this.look, t = this.t;
    drawText(u, 'СОЗДАНИЕ {ГЕРОЯ|ГЕРОИНИ}', W / 2, 7, 8, '#fff4b0', 'center');
    // слева — большой предпросмотр: герой поворачивается и иногда шагает
    panel(u, 8, 22, 112, 132, '#4a3f5c', 'rgba(13,11,20,0.82)');
    const dirs = ['down', 'right', 'up', 'left'], dir = dirs[Math.floor(t / 1.6) % 4], walk = Math.floor(t / 1.6) % 8 >= 4;
    const s = SPR.heroLooks.cloth[dir][walk ? Math.floor(t * 6) % 2 : 0], S = 4, cx = 64, feet = 96;
    for (let k = 0; k < 3; k++) { u.fillStyle = `rgba(255,216,79,${0.04 + k * 0.03})`; pixelCircle(u, cx + 10, feet - 30, 40 - k * 11 + Math.sin(t * 7)); }
    u.fillStyle = 'rgba(0,0,0,0.35)'; u.fillRect(cx - 18, feet - 2, 36, 4); u.fillRect(cx - 14, feet - 3, 28, 6);
    u.drawImage(s.img, Math.round(cx - s.w * S / 2), Math.round(feet - (s.h - 2) * S), s.w * S, s.h * S);
    drawText(u, 'Броня поменяет одежду,', 64, 103, 4, '#8a7f9a', 'center');
    drawText(u, 'а лицо и волосы останутся', 64, 110, 4, '#8a7f9a', 'center');
    // в нашем мире и в латах — маленькие превью
    const mini = [[SPR.heroModern, 'дома'], [SPR.heroLooks.plate, 'в латах'], [SPR.heroLooks.gold, 'легенда']];
    mini.forEach(([set, label], i) => { const x = 22 + i * 34, im = set.down[0]; u.drawImage(im.img, x, 121, 16, 16); drawText(u, label, x + 8, 140, 4, '#8a7f9a', 'center'); });
    // справа — настройки
    panel(u, 126, 22, 186, 132, '#4a3f5c', 'rgba(13,11,20,0.82)');
    CR_ROWS.forEach((r, i) => {
      const y = 26 + i * 21, sel = this.cur === i, list = APPEARANCE[r.part], v = a[r.part];
      if (sel) { u.fillStyle = 'rgba(255,216,79,0.08)'; u.fillRect(128, y - 2, 182, 20); }
      drawText(u, r.label, 133, y, 5, sel ? '#fff4b0' : '#c9c4d6');
      drawText(u, list[v].name, 306, y, 5, sel ? '#ffd84f' : '#8a7f9a', 'right');
      // стрелки по краям строки
      zone(`cr:arrow:${i}:-1`, 128, y + 7, 12, 12); drawText(u, '◄', 134, y + 10, 5, sel ? '#fff4b0' : '#5a5a6a', 'center');
      zone(`cr:arrow:${i}:1`, 298, y + 7, 12, 12); drawText(u, '►', 304, y + 10, 5, sel ? '#fff4b0' : '#5a5a6a', 'center');
      if (r.part === 'gender') { // две кнопки: герой и героиня
        list.forEach((o, k) => {
          const x = 142 + k * 78, on = k === v;
          zone(`cr:sw:${i}:${k}`, x - 1, y + 7, 74, 12);
          panel(u, x, y + 7, 72, 11, on ? '#fff4b0' : '#4a3f5c', on ? 'rgba(58,48,80,0.96)' : 'rgba(13,11,20,0.9)');
          drawText(u, o.name, x + 36, y + 10, 5, on ? '#fff4b0' : '#8a7f9a', 'center');
        });
      } else if (r.part === 'style') { // миниатюры причёсок
        this.heads.forEach((h, k) => {
          const x = 142 + k * 25, on = k === v;
          zone(`cr:sw:${i}:${k}`, x - 1, y + 7, 22, 12);
          u.fillStyle = on ? '#fff4b0' : '#2a2238'; u.fillRect(x - 1, y + 7, 22, 12);
          u.fillStyle = '#0d0b14'; u.fillRect(x, y + 8, 20, 10);
          u.drawImage(h.img, 0, 0, 16, 8, x + 2, y + 9, 16, 8);
        });
      } else { // цветные квадратики
        const step = Math.min(20, Math.floor(150 / list.length));
        list.forEach((o, k) => {
          const x = 142 + k * step, on = k === v, col = r.part === 'cloth' ? o.c[0] : o.c, col2 = r.part === 'cloth' ? o.c[1] : null;
          zone(`cr:sw:${i}:${k}`, x - 1, y + 7, step, 12);
          u.fillStyle = on ? '#fff4b0' : '#2a2238'; u.fillRect(x - 1, y + 7, 13, 12);
          u.fillStyle = col; u.fillRect(x, y + 8, 11, 10);
          if (col2) { u.fillStyle = col2; u.fillRect(x, y + 8, 11, 3); }
          if (on) { u.fillStyle = '#0d0b14'; u.fillRect(x + 4, y + 11, 3, 3); u.fillStyle = '#fff4b0'; u.fillRect(x + 5, y + 12, 1, 1); }
        });
      }
    });
    // кнопки
    this.btn(u, 'cr:back', 8, 159, 58, 15, '◄ Назад', false, '#c9c4d6');
    this.btn(u, 'cr:random', 132, 159, 76, 15, 'Случайно', this.cur === CR_ROWS.length);
    this.btn(u, 'cr:start', 214, 159, 98, 15, 'Начать путь ►', this.cur === CR_ROWS.length + 1, '#ffd84f');
  },
};
