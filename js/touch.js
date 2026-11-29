'use strict';
// ============================================================
// Сенсорное управление для телефонов и планшетов
// Слева — плавающий джойстик, справа — кнопки меча, заклинаний, рывка и действия.
// Пояс зелий, сумка, пауза и настройки — касанием по иконкам HUD. Меню и диалоги — касанием.
// Касания превращаются в те же нажатия, что и клавиатура (Input.pressed / Input.down),
// поэтому игровая логика не знает, откуда пришёл ввод.
// Слой включается при первом касании (или сразу на устройствах без мыши) и прячется, если нажата клавиша.
// ============================================================

// подсказки с клавишами на сенсорном экране заменяются целиком
const TOUCH_TEXT = {
  '[E] пропустить': 'Пропустить ►',
  '[E] Продолжить путь Хранител{я|ьницы}': 'Коснись: продолжить путь Хранител{я|ьницы}',
  '[E] В главное меню': 'Коснись: в главное меню',
  '[E] надеть  [X] выбросить  [I] закрыть': 'Коснись вещи дважды, чтобы надеть',
  '[E] снять  [I] закрыть': 'Коснись дважды, чтобы снять',
  '[A/D] купить/продать  [W/S] выбор  [E] сделка  [Esc] выход': 'Коснись товара дважды, чтобы купить или продать',
  '[W/S] выбор  [A/D] изменить  [E] выбрать  [Esc] назад': 'Коснись пункта, чтобы изменить',
  '[A/D] выбор   [E] взять': 'Коснись дара дважды, чтобы взять',
  '[E] назад': 'Коснись, чтобы вернуться',
  '[E] Очнуться у последнего костра': 'Коснись, чтобы очнуться у костра',
  'ТЬМА: урон по тебе +30%. Масло [6]': 'ТЬМА: урон по тебе +30%. Масло на поясе',
};
// кнопки справа (координаты экрана 320x180)
const TOUCH_BTNS = [
  { id: 'attack', code: 'KeyJ', x: 272, y: 150, r: 16 },
  { id: 'dash', code: 'Space', x: 240, y: 166, r: 11 },
  { id: 'bolt', code: 'KeyK', x: 238, y: 138, r: 11, spell: 'bolt' },
  { id: 'flash', code: 'KeyL', x: 250, y: 111, r: 11, spell: 'flash' },
  { id: 'beam', code: 'KeyU', x: 214, y: 152, r: 11, spell: 'beam', need: () => Game.flags.beam },
  { id: 'use', code: 'KeyE', x: 281, y: 116, r: 11, need: () => !!Game.prompt },
];
const STICK_R = 18;
const btnX = b => b.x + W - 320; // кнопки прижаты к правому краю при любой ширине кадра

const TouchUI = {
  enabled: !!(window.matchMedia && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches),
  touches: new Map(), stick: null, sx: 0, sy: 0, held: {}, fsTried: false, cache: new Map(),

  // ---------- текст ----------
  fix(s) {
    if (!this.enabled || typeof s !== 'string' || s.indexOf('[') < 0) return s;
    let r = this.cache.get(s);
    if (r !== undefined) return r;
    r = TOUCH_TEXT[s];
    if (r === undefined) {
      r = s.replace('клавиша [J]', 'кнопка с мечом').replace('Жми [U]', 'Жми кнопку луча').replace('нажми [E]', 'нажми кнопку «!»')
        .replace(/^\[E\]\s+/, '').replace(/,?\s?\[I\]/g, '').replace(/\s?\[(?:E|J|K|L|U|Q|R|6|Пробел)\]/g, '');
    }
    this.cache.set(s, r);
    return r;
  },

  // ---------- касания ----------
  press(code) { Input.pressed.add(code); },
  buttonAt(p) {
    let best = null, bd = 1e9;
    for (const b of TOUCH_BTNS) {
      if (b.need && !b.need()) continue;
      const d = Math.hypot(p.x - btnX(b), p.y - b.y);
      if (d < b.r + 5 && d < bd) { bd = d; best = b; }
    }
    return best;
  },
  start(id, p) {
    const st = Game.state;
    if (st === 'play') {
      const z = Mouse.zones.find(z => inZone(z, p));
      if (z && (z.id === 'gear' || z.id === 'tinv' || z.id === 'tpause' || z.id === 'tmap' || z.id.startsWith('belt:'))) {
        if (z.id === 'gear') Mouse.click = p;
        else if (z.id === 'tinv') this.press('KeyI');
        else if (z.id === 'tmap') this.press('KeyM');
        else if (z.id === 'tpause') this.press('Escape');
        else this.press('Digit' + POTIONS[POTION_LIST[+z.id.slice(5)]].key);
        this.touches.set(id, { kind: 'zone' });
        return;
      }
      const b = this.buttonAt(p);
      if (b) {
        this.press(b.code); Input.down.add(b.code); this.held[b.id] = true;
        this.touches.set(id, { kind: 'btn', b });
        return;
      }
      if (p.x < W * 0.5 && !this.stick) {
        this.stick = { id, ox: p.x, oy: p.y, kx: p.x, ky: p.y };
        this.touches.set(id, { kind: 'stick' });
        return;
      }
      this.touches.set(id, { kind: 'none' });
      return;
    }
    // меню, диалоги, катсцены
    this.touches.set(id, { kind: 'tap' });
    if (st === 'intro' || (st === 'ending' && Ending.phase === 'scene')) { if (p.x > Math.floor((W - 320) / 2) + 220 && p.y > H - 34) this.press('KeyE'); return; }
    if (st === 'map') { this.press('KeyM'); return; } // карта закрывается касанием
    if (st === 'dialog' || st === 'controls' || st === 'dead' || (st === 'ending' && Ending.phase === 'credits')) { this.press('KeyE'); return; }
    if (st === 'noclip') return;
    const z = Mouse.zones.find(z => inZone(z, p));
    if (z && z.id === 'tclose') return this.press('Escape');
    if (z && z.id === 'tdrop') return this.press('KeyX');
    Mouse.click = p;
  },
  move(id, p) {
    const s = this.stick;
    if (!s || s.id !== id) return;
    let dx = p.x - s.ox, dy = p.y - s.oy, d = Math.hypot(dx, dy);
    if (d > STICK_R) { s.ox = p.x - dx / d * STICK_R; s.oy = p.y - dy / d * STICK_R; dx = p.x - s.ox; dy = p.y - s.oy; d = STICK_R; } // база тянется за пальцем
    s.kx = s.ox + dx; s.ky = s.oy + dy;
    if (d < 3) { this.sx = 0; this.sy = 0; } else { this.sx = dx / d; this.sy = dy / d; }
  },
  end(id) {
    const t = this.touches.get(id);
    this.touches.delete(id);
    if (!t) return;
    if (t.kind === 'btn') { Input.down.delete(t.b.code); this.held[t.b.id] = false; }
    if (t.kind === 'stick') { this.stick = null; this.sx = 0; this.sy = 0; }
  },
  stickActive() { return this.enabled && !!this.stick && (this.sx !== 0 || this.sy !== 0); },
  // каждый кадр до обновления игры: удержание меча — серия ударов
  update() {
    if (!this.enabled) return;
    if (this.held.attack && Game.state === 'play') this.press('KeyJ');
  },
  // первое касание: полный экран и альбомная ориентация (если браузер разрешит)
  tryFullscreen() {
    if (this.fsTried || !this.enabled) return;
    this.fsTried = true;
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen().then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }).catch(() => {});
    }
  },
  portrait() { return this.enabled && innerHeight > innerWidth * 1.05; },

  // ---------- рисование ----------
  hudBtn(u, id, x, y, drawIcon) {
    zone(id, x - 1, y - 1, 16, 16);
    panel(u, x, y, 14, 14, '#8a7f9a', 'rgba(13,11,20,0.92)');
    drawIcon();
  },
  smallBtn(u, id, x, y, w, h, label) {
    zone(id, x - 3, y - 3, w + 6, h + 6);
    panel(u, x, y, w, h, '#fff4b0', 'rgba(42,34,56,0.98)');
    drawText(u, label, x + w / 2, y + h / 2 - 2.5, 5, '#fff4b0', 'center');
  },
  // HUD в игре: вместо панели навыков — джойстик и круглые кнопки
  drawPlay(u) {
    const g = Game, p = g.player;
    this.hudBtn(u, 'tinv', W - 124, 3, () => icon(u, 'armor', W - 121, 6));
    this.hudBtn(u, 'tpause', W - 140, 3, () => { u.fillStyle = '#e8e4f0'; u.fillRect(W - 136, 6, 2, 8); u.fillRect(W - 132, 6, 2, 8); });
    this.hudBtn(u, 'tmap', W - 156, 3, () => { // свиток карты
      u.fillStyle = '#c9824a'; u.fillRect(W - 153, 6, 8, 8); u.fillStyle = '#f2c48d'; u.fillRect(W - 152, 7, 6, 6);
      u.fillStyle = '#3c8a3f'; u.fillRect(W - 151, 8, 2, 2); u.fillStyle = '#d13c3c'; u.fillRect(W - 148, 10, 1, 1); u.fillRect(W - 147, 11, 1, 1);
    });
    POTION_LIST.forEach((t, i) => zone('belt:' + i, W - 21, H - 115 + i * 18, 21, 18));
    // джойстик: в покое — бледная подсказка, при касании — там, где палец
    const s = this.stick, ox = s ? s.ox : 40, oy = s ? s.oy : H - 44;
    u.globalAlpha = s ? 0.5 : 0.2; u.fillStyle = '#0d0b14'; pixelCircle(u, ox, oy, STICK_R + 3);
    u.fillStyle = '#c9c4d6'; pixelRing(u, ox, oy, STICK_R + 3, 0.06);
    u.globalAlpha = s ? 0.85 : 0.3; u.fillStyle = '#e8e4f0'; pixelCircle(u, s ? s.kx : ox, s ? s.ky : oy, 8);
    u.globalAlpha = 1;
    // кнопки действий
    for (const b of TOUCH_BTNS) {
      if (b.need && !b.need()) continue;
      const down = this.held[b.id], X = btnX(b);
      const cd = b.id === 'attack' ? p.attackCd / 0.34 : b.id === 'dash' ? p.dashCd / 0.7 : b.spell ? p[b.spell + 'Cd'] / SPELLS[b.spell].cd : 0;
      const cost = b.spell ? p.spellCost(b.spell) : 0, lack = cost && p.light < cost;
      u.globalAlpha = down ? 0.95 : 0.72;
      u.fillStyle = down ? '#3a3050' : '#0d0b14'; pixelCircle(u, X, b.y, b.r);
      if (cd > 0) { // перезарядка: тёмная заливка сверху вниз
        u.save(); u.beginPath(); u.rect(X - b.r - 1, b.y - b.r - 1, b.r * 2 + 2, (b.r * 2 + 2) * clamp(cd, 0, 1)); u.clip();
        u.fillStyle = '#000000'; pixelCircle(u, X, b.y, b.r); u.restore();
      }
      const ring = lack ? '#d13c3c' : b.id === 'use' ? (Math.sin(g.time * 6) > 0 ? '#fff4b0' : '#ffd84f') : down ? '#fff4b0' : '#8a7f9a';
      u.fillStyle = ring; pixelRing(u, X, b.y, b.r, 0.04);
      u.globalAlpha = lack ? 0.5 : 1;
      if (b.id === 'attack') icon(u, 'weapon', X - 8, b.y - 8, 2);
      else if (b.id === 'bolt') icon(u, 'ember', X - 4, b.y - 5);
      else if (b.id === 'flash') icon(u, 'lantern', X - 4, b.y - 5);
      else if (b.id === 'beam') icon(u, 'mat_star', X - 4, b.y - 5);
      else if (b.id === 'use') drawText(u, '!', X + 0.5, b.y - 4, 8, '#fff4b0', 'center');
      else { u.fillStyle = '#9cd1ff'; for (let k = 0; k < 2; k++) { const x = X - 4 + k * 4; u.fillRect(x, b.y - 3, 1, 5); u.fillRect(x + 1, b.y - 2, 1, 3); u.fillRect(x + 2, b.y - 1, 1, 1); } }
      u.globalAlpha = 1;
      if (cost) drawText(u, String(cost), X + b.r - 1, b.y + b.r - 5, 4, lack ? '#ff5a5a' : '#ffd84f', 'right');
    }
  },
  // кнопки поверх меню: закрыть сумку или лавку, выбросить вещь
  drawOverlay(u) {
    const st = Game.state;
    if (st !== 'inventory' && st !== 'shop') return;
    this.smallBtn(u, 'tclose', 136, 8, 16, 11, 'X');
    if (st === 'inventory') { const sel = Inventory.selected(); if (sel.where === 'bag' && sel.item) this.smallBtn(u, 'tdrop', W - 74, H - 17, 62, 11, 'Выбросить'); }
  },
  // телефон держат вертикально: игра ждёт поворота
  drawRotate() {
    const u = vctx, t = performance.now() / 1000;
    u.setTransform(1, 0, 0, 1, 0, 0); u.fillStyle = '#07050c'; u.fillRect(0, 0, view.width, view.height);
    u.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    const a = (Math.sin(t * 2) * 0.5 + 0.5) * Math.PI / 2;
    u.save(); u.translate(W / 2, 70); u.rotate(-a);
    u.fillStyle = '#8a7f9a'; u.fillRect(-12, -20, 24, 40); u.fillStyle = '#0d0b14'; u.fillRect(-10, -16, 20, 30);
    u.fillStyle = '#ffd84f'; u.fillRect(-2, -4, 4, 6);
    u.restore();
    drawText(u, 'Поверни телефон', W / 2, 112, 8, '#fff4b0', 'center');
    drawText(u, 'горизонтально', W / 2, 126, 8, '#fff4b0', 'center');
  },
  // экран управления для сенсорного режима
  drawControls(ctx) {
    ctx.fillStyle = 'rgba(13,11,20,0.94)'; ctx.fillRect(0, 0, W, H);
    drawText(ctx, 'УПРАВЛЕНИЕ', W / 2, 10, 8, '#fff4b0', 'center');
    const rows = [
      ['Джойстик слева', 'движение (палец в любом месте слева)'], ['Кнопка с мечом', 'удар; держи — серия ударов'], ['Искра', 'снаряд, освещает путь'],
      ['Фонарь', 'Вспышка: оглушает, тени уязвимы'], ['Звезда', 'Луч света (награда склепа)'], ['Стрелки', 'рывок с неуязвимостью'],
      ['Кнопка «!»', 'говорить, открыть, отдых у костра'], ['Пояс справа', 'выпить зелье или залить масло'], ['Иконки сверху', 'карта, пауза, сумка, настройки'],
    ];
    rows.forEach(([k, v], i) => { drawText(ctx, k, 16, 26 + i * 10, 5, '#ffd84f'); drawText(ctx, v, 104, 26 + i * 10, 5, '#e8e4f0'); });
    drawText(ctx, 'Свет — это обзор, мана и защита. Не дай ему погаснуть.', W / 2, 128, 5, '#c08cff', 'center');
    drawText(ctx, 'Цифра на кнопке заклинания — сколько света оно стоит.', W / 2, 138, 5, '#c08cff', 'center');
    drawText(ctx, 'Коснись, чтобы вернуться', W / 2, 160, 5, '#8a7f9a', 'center');
  },
};

function touchPos(t) { const r = view.getBoundingClientRect(); return { x: (t.clientX - r.left) / r.width * W, y: (t.clientY - r.top) / r.height * H }; }
addEventListener('touchstart', e => {
  e.preventDefault(); // без прокрутки, зума и «мышиных» кликов-дублей
  TouchUI.enabled = true; Sfx.unlock();
  for (const t of e.changedTouches) TouchUI.start(t.identifier, touchPos(t));
}, { passive: false });
addEventListener('touchmove', e => {
  e.preventDefault();
  for (const t of e.changedTouches) TouchUI.move(t.identifier, touchPos(t));
}, { passive: false });
function touchEnd(e) {
  e.preventDefault();
  for (const t of e.changedTouches) TouchUI.end(t.identifier);
  Sfx.unlock(); // iOS открывает звук только по завершённому касанию
  TouchUI.tryFullscreen();
}
addEventListener('touchend', touchEnd, { passive: false });
addEventListener('touchcancel', touchEnd, { passive: false });
TEXT_FIX = s => TouchUI.fix(s);
addEventListener('keydown', () => { if (TouchUI.enabled && !TouchUI.touches.size) { TouchUI.enabled = false; TouchUI.cache.clear(); } });
