'use strict';
// ============================================================
// Мышь (кликабельные зоны), экран настроек, кузница
// ============================================================
const Mouse = { x: -99, y: -99, click: null, zones: [], next: [] };
function toLowRes(ev) { const r = view.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H }; }
view.addEventListener('mousemove', ev => { const p = toLowRes(ev); Mouse.x = p.x; Mouse.y = p.y; });
view.addEventListener('mousedown', ev => { Mouse.click = toLowRes(ev); });
// зона регистрируется при отрисовке кадра, а проверяется в следующем обновлении
function zone(id, x, y, w, h) { Mouse.next.push({ id, x: x + STAGE_OX, y, w, h }); } // STAGE_OX: меню по центру широкого экрана
const inZone = (z, p) => p && p.x >= z.x && p.x < z.x + z.w && p.y >= z.y && p.y < z.y + z.h;
function clickedZone() { const z = Mouse.zones.find(z => inZone(z, Mouse.click)); return z ? z.id : null; }
function hoveredZone() { const z = Mouse.zones.find(z => inZone(z, Mouse)); return z ? z.id : null; }
function menuClicked() { const id = clickedZone(); return id && id.startsWith('menu:') ? +id.slice(5) : null; }
function menuHovered() { const id = hoveredZone(); return id && id.startsWith('menu:') ? +id.slice(5) : null; }
function endMouseFrame() { Mouse.zones = Mouse.next; Mouse.next = []; Mouse.click = null; }

// ---------- настройки ----------
const pct = v => Math.round(v * 100) + '%';
// открытый код: автор, адрес исходников и текст лицензии MIT (тот же, что в файле LICENSE)
const GAME_AUTHOR = 'heavencas1le';
const SOURCE_URL = 'github.com/claudeakk22834-star/fading-lantern';
const LICENSE_MIT = ['MIT License', '', 'Copyright (c) 2026 ' + GAME_AUTHOR, '',
  'Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:', '',
  'The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.', '',
  'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.'];
// неофициальный перевод (как в LICENSE.ru.md); юридическую силу имеет английский текст
const LICENSE_MIT_RU = ['Лицензия MIT', '', 'Copyright (c) 2026 ' + GAME_AUTHOR, '',
  'Данная лицензия разрешает лицам, получившим копию данного программного обеспечения и сопутствующей документации (далее — «Программное обеспечение»), безвозмездно использовать Программное обеспечение без ограничений, включая неограниченное право на использование, копирование, изменение, слияние, публикацию, распространение, сублицензирование и/или продажу копий Программного обеспечения, а также лицам, которым предоставляется данное Программное обеспечение, при соблюдении следующих условий:', '',
  'Указанное выше уведомление об авторском праве и данные условия должны быть включены во все копии или значимые части данного Программного обеспечения.', '',
  'ДАННОЕ ПРОГРАММНОЕ ОБЕСПЕЧЕНИЕ ПРЕДОСТАВЛЯЕТСЯ «КАК ЕСТЬ», БЕЗ КАКИХ-ЛИБО ГАРАНТИЙ, ЯВНО ВЫРАЖЕННЫХ ИЛИ ПОДРАЗУМЕВАЕМЫХ, ВКЛЮЧАЯ ГАРАНТИИ ТОВАРНОЙ ПРИГОДНОСТИ, СООТВЕТСТВИЯ ПО ЕГО КОНКРЕТНОМУ НАЗНАЧЕНИЮ И ОТСУТСТВИЯ НАРУШЕНИЙ, НО НЕ ОГРАНИЧИВАЯСЬ ИМИ. НИ В КАКОМ СЛУЧАЕ АВТОРЫ ИЛИ ПРАВООБЛАДАТЕЛИ НЕ НЕСУТ ОТВЕТСТВЕННОСТИ ПО КАКИМ-ЛИБО ИСКАМ, ЗА УЩЕРБ ИЛИ ПО ИНЫМ ТРЕБОВАНИЯМ, В ТОМ ЧИСЛЕ ПРИ ДЕЙСТВИИ КОНТРАКТА, ДЕЛИКТЕ ИЛИ ИНОЙ СИТУАЦИИ, ВОЗНИКШИМ ИЗ-ЗА ИСПОЛЬЗОВАНИЯ ПРОГРАММНОГО ОБЕСПЕЧЕНИЯ ИЛИ ИНЫХ ДЕЙСТВИЙ С ПРОГРАММНЫМ ОБЕСПЕЧЕНИЕМ.'];
const Settings = {
  cur: 0, ret: 'play', lastHover: null,
  open() { if (Game.state !== 'settings') this.ret = Game.state; this.cur = 0; Game.state = 'settings'; Sfx.play('select'); },
  close() { Game.state = this.ret; Sfx.play('select'); },
  items() {
    const s = FX.settings;
    return [
      { id: 'music', label: 'Музыка: ' + pct(Sfx.musicVol), adjust: true },
      { id: 'sfx', label: 'Звуки: ' + pct(Sfx.sfxVol), adjust: true },
      { id: 'shake', label: 'Тряска экрана: ' + pct(s.shake), adjust: true },
      { id: 'flash', label: 'Вспышки: ' + (s.softFlash ? 'мягкие' : 'обычные') },
      { id: 'numbers', label: 'Цифры урона: ' + (s.numbers ? 'вкл' : 'выкл') },
      { id: 'ambient', label: 'Частицы окружения: ' + (s.ambient ? 'вкл' : 'выкл') },
      { id: 'glitch', label: 'Сбои экрана: ' + (s.glitch ? 'вкл' : 'выкл') },
      { id: 'full', label: 'Полный экран: ' + (document.fullscreenElement ? 'вкл' : 'выкл') },
      { id: 'controls', label: 'Управление' },
      { id: 'reset', label: 'Сбросить прогресс', disabled: !Game.hasSave() && !Game.player },
      { id: 'licenses', label: 'Лицензии' },
      { id: 'back', label: 'Назад' },
    ];
  },
  confirm: false, cCur: 1, cHover: null,
  update() {
    if (this.confirm) return this.updateConfirm();
    if (this.lic) return this.updateLic();
    const items = this.items();
    this.cur = menuNav(this.cur, items.length);
    const hv = menuHovered(); if (hv !== null && hv !== this.lastHover) this.cur = hv; this.lastHover = hv;
    if (tap('back') || tap('settings')) return this.close();
    const ci = menuClicked();
    if (ci !== null) this.cur = ci;
    const dir = tap('right') ? 1 : tap('left') ? -1 : (tap('confirm') || ci !== null) ? 2 : 0;
    if (!dir) return;
    const it = items[this.cur], s = FX.settings;
    const step = (v, st) => dir === 2 ? (v >= 0.99 ? 0 : Math.min(1, v + st * 2.5)) : clamp(Math.round((v + dir * st) * 100) / 100, 0, 1);
    switch (it.id) {
      case 'music': Sfx.setMusicVolume(step(Sfx.musicVol, 0.1)); break;
      case 'sfx': Sfx.setSfxVolume(step(Sfx.sfxVol, 0.1)); break;
      case 'shake': s.shake = dir === 2 ? (s.shake >= 1 ? 0 : Math.min(1, s.shake + 0.25)) : clamp(s.shake + dir * 0.25, 0, 1); break;
      case 'flash': s.softFlash = !s.softFlash; break;
      case 'numbers': s.numbers = !s.numbers; break;
      case 'ambient': s.ambient = !s.ambient; break;
      case 'glitch': s.glitch = !s.glitch; break;
      case 'full': if (dir === 2) { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); } break;
      case 'controls': if (dir === 2) { Game.prevState = 'settings'; Game.state = 'controls'; } break;
      case 'licenses': if (dir === 2) { this.lic = true; this.licPage = 0; } break;
      case 'reset': if (dir === 2) { if (it.disabled) { Sfx.play('deny'); return; } this.confirm = true; this.cCur = 1; this.cArmed = -1; Sfx.play('deny'); return; } break;
      case 'back': if (dir === 2) return this.close(); break;
    }
    Sfx.play('select'); Game.saveSettings();
  },
  // подтверждение: удалить сохранение нельзя отменить, по умолчанию выбрано «Нет»
  updateConfirm() {
    const obj = { menuCur: this.cCur, lastHover: this.cHover, twice: this.cArmed };
    this.cCur = menuNav(this.cCur, 2);
    obj.menuCur = this.cCur;
    const clicked = menuMouse(obj, 2); this.cCur = obj.menuCur; this.cHover = obj.lastHover; this.cArmed = obj.twice;
    if (tap('back')) { this.confirm = false; Sfx.play('select'); return; }
    if (!tap('confirm') && !clicked) return;
    this.confirm = false;
    if (this.cCur === 0) Game.resetProgress(); else Sfx.play('select');
  },
  // экран лицензий: «Об игре», текст MIT на английском (имеет силу) и перевод на русский
  lic: false, licPage: 0,
  updateLic() {
    const z = clickedZone();
    if (tap('back') || tap('settings') || z === 'licback') { this.lic = false; Sfx.play('select'); return; }
    const d = tap('left') || z === 'licprev' ? -1 : tap('right') || tap('confirm') || z === 'licnext' ? 1 : 0;
    if (d) { this.licPage = (this.licPage + d + 4) % 4; Sfx.play('select'); }
  },
  drawLic(ctx) {
    ctx.fillStyle = 'rgba(13,11,20,0.9)'; ctx.fillRect(0, 0, W, H);
    const x0 = 22, w = W - 44, tx = x0 + 9, tw = w - 18;
    panel(ctx, x0, 8, w, H - 16, '#c08cff');
    drawText(ctx, 'ЛИЦЕНЗИИ', W / 2, 13, 8, '#fff4b0', 'center');
    drawText(ctx, ['Об игре · 1/4', 'Лицензия MIT (English) · 2/4', 'Перевод на русский · 3/4', 'Перевод на русский · 4/4'][this.licPage], W / 2, 24, 4, '#c08cff', 'center');
    let y = 33;
    const para = (str, size, col, gap = 1) => { for (const l of wrapText(ctx, str, tw, size)) { drawText(ctx, l, tx, y, size, col); y += size + 1.4; } y += gap; };
    if (this.licPage === 0) {
      para('Угасающий Фонарь', 6, '#ffd84f', 0);
      para('© 2026 ' + GAME_AUTHOR + ' · лицензия MIT', 5, '#e8e4f0', 2);
      para('Это открытый проект: код, графику, музыку и звуки можно изучать, менять и распространять, сохранив имя автора и текст лицензии (страница 2, перевод — страницы 3 и 4).', 4, '#c9c4d6', 3);
      para('Исходный код:', 4, '#8a7f9a', 0);
      para(SOURCE_URL, 5, '#9cd1ff', 4);
      para('Шрифт Press Start 2P', 5, '#ffd84f', 0);
      para('© 2012 The Press Start 2P Project Authors. SIL Open Font License 1.1, полный текст — assets/fonts/OFL.txt.', 4, '#c9c4d6', 3);
      para('Сторонних библиотек нет: чистый HTML5 Canvas и WebAudio. На телефоне игра работает в системном WebView.', 4, '#8a7f9a', 0);
    } else if (this.licPage === 1) for (const p of LICENSE_MIT) { if (!p) { y += 2; continue; } para(p, 4, p === 'MIT License' ? '#ffd84f' : '#c9c4d6', 0); }
    else { // перевод на двух страницах: русский текст длиннее английского
      const part = this.licPage === 2 ? LICENSE_MIT_RU.slice(0, 7) : ['Лицензия MIT (окончание)', '', ...LICENSE_MIT_RU.slice(8)];
      para('Неофициальный перевод. Юридическую силу имеет английский текст (страница 2).', 4, '#8a7f9a', 2);
      for (const p of part) { if (!p) { y += 2; continue; } para(p, 4, p.startsWith('Лицензия MIT') ? '#ffd84f' : '#c9c4d6', 0); }
    }
    const by = H - 21; // кнопки: листать и назад (работают мышью и касанием)
    uiButton(ctx, 'licprev', x0 + 8, by, 18, 10, '<', '#c08cff', true, 5);
    uiButton(ctx, 'licnext', x0 + w - 26, by, 18, 10, '>', '#c08cff', true, 5);
    uiButton(ctx, 'licback', W / 2 - 24, by, 48, 10, 'Назад', '#ffd84f', true, 5);
  },
  draw(ctx) {
    if (this.confirm) return this.drawConfirm(ctx);
    if (this.lic) return this.drawLic(ctx);
    ctx.fillStyle = 'rgba(13,11,20,0.85)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, 50, 10, W - 100, H - 20, '#fff4b0');
    icon(ctx, 'gear', 62, 16, 1); icon(ctx, 'gear', W - 70, 16, 1);
    drawText(ctx, 'НАСТРОЙКИ', W / 2, 16, 9, '#fff4b0', 'center');
    drawMenu(ctx, this.items(), this.cur, W / 2, 31, 6, 10.3);
    drawText(ctx, '[W/S] выбор  [A/D] изменить  [E] выбрать  [Esc] назад', W / 2, H - 23, 4, '#8a7f9a', 'center');
    drawText(ctx, 'Работает и мышью', W / 2, H - 17, 4, '#5a5a6a', 'center');
  },
  drawConfirm(ctx) {
    ctx.fillStyle = 'rgba(13,11,20,0.9)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, 50, 44, W - 100, 92, '#d13c3c');
    drawText(ctx, 'СБРОСИТЬ ПРОГРЕСС?', W / 2, 52, 8, '#ff5a5a', 'center');
    drawText(ctx, 'Сохранение будет удалено навсегда.', W / 2, 68, 5, '#e8e4f0', 'center');
    drawText(ctx, 'Отменить это нельзя.', W / 2, 77, 5, '#e8e4f0', 'center');
    drawMenu(ctx, [{ label: 'Да, удалить' }, { label: 'Нет, оставить' }], this.cCur, W / 2, 98, 6, 14);
  },
};

// строка с золотом и фрагментами (для кузни, магазина, инвентаря)
function drawMatsLine(ctx, right, y, withGold) {
  const p = Game.player; let x = right;
  for (const k of [...MAT_LIST].reverse()) {
    const t = String(p.mats[k]), w = textWidth(ctx, t, 5);
    x -= w; drawText(ctx, t, x, y, 5, MATS[k].color); x -= 10; icon(ctx, MATS[k].icon, x, y - 1.5); x -= 6;
  }
  if (withGold) { const t = String(p.gold), w = textWidth(ctx, t, 5); x -= w; drawText(ctx, t, x, y, 5, '#ffd84f'); x -= 10; icon(ctx, 'coin', x, y - 1.5); }
}
