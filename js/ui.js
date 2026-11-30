'use strict';
// ============================================================
// Интерфейс: примитивы, HUD, диалоги, меню (титул, пауза, смерть, победа, уровень)
// Рисуется на экранном холсте в координатах 320x180, текст остаётся чётким
// ============================================================
// панель: тёмный контур со срезанными углами, цветной кант, блик сверху, тень снизу, у больших — заклёпки
function panel(ctx, x, y, w, h, border = '#8a7f9a', fill = 'rgba(13,11,20,0.92)') {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  ctx.fillStyle = fill; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = '#0d0b14';
  ctx.fillRect(x + 1, y, w - 2, 1); ctx.fillRect(x + 1, y + h - 1, w - 2, 1); ctx.fillRect(x, y + 1, 1, h - 2); ctx.fillRect(x + w - 1, y + 1, 1, h - 2);
  ctx.fillStyle = border;
  ctx.fillRect(x + 2, y + 1, w - 4, 1); ctx.fillRect(x + 2, y + h - 2, w - 4, 1); ctx.fillRect(x + 1, y + 2, 1, h - 4); ctx.fillRect(x + w - 2, y + 2, 1, h - 4);
  if (w > 6 && h > 6) {
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x + 2, y + 2, w - 4, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(x + 2, y + h - 3, w - 4, 1);
  }
  if (w >= 40 && h >= 30) for (const [cx, cy] of [[x + 3, y + 3], [x + w - 5, y + 3], [x + 3, y + h - 5], [x + w - 5, y + h - 5]]) {
    ctx.fillStyle = '#0d0b14'; ctx.fillRect(cx, cy, 2, 2); ctx.fillStyle = border; ctx.fillRect(cx, cy, 1, 1);
  }
}
function diamond(ctx, x, y, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 3); ctx.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); }
// разделитель с ромбом посередине
function divider(ctx, x, y, w, c = '#4a3f5c') {
  ctx.fillStyle = '#0d0b14'; ctx.fillRect(x, y + 1, w, 1);
  ctx.fillStyle = c; ctx.fillRect(x, y, w, 1);
  ctx.fillStyle = '#0d0b14'; ctx.fillRect(Math.round(x + w / 2) - 2, y - 2, 5, 5); diamond(ctx, x + w / 2, y, c);
}
// кнопка: кликается мышью и пальцем
function uiButton(ctx, id, x, y, w, h, label, accent = '#ffd84f', enabled = true, size = 5) {
  zone(id, x, y, w, h);
  const hv = enabled && hoveredZone() === id;
  panel(ctx, x, y, w, h, !enabled ? '#2a2238' : hv ? '#fff4b0' : accent, hv ? 'rgba(58,48,80,0.98)' : 'rgba(26,20,40,0.96)');
  drawText(ctx, label, x + w / 2, y + h / 2 - size / 2, size, !enabled ? '#4a3f5c' : hv ? '#ffffff' : '#fff4b0', 'center');
}
function arrowL(ctx, x, y, c) { ctx.fillStyle = c; for (let k = 0; k < 3; k++) ctx.fillRect(Math.round(x) + k, Math.round(y) - k, 1, 2 * k + 1); }
function arrowR(ctx, x, y, c) { ctx.fillStyle = c; for (let k = 0; k < 3; k++) ctx.fillRect(Math.round(x) - k, Math.round(y) - k, 1, 2 * k + 1); }
function bar(ctx, x, y, w, h, frac, col, back = '#2a2238') {
  const f = Math.round(w * clamp(frac, 0, 1));
  ctx.fillStyle = PAL['0']; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = back; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = col; ctx.fillRect(x, y, f, h);
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(x, y, f, 1);
}
function icon(ctx, name, x, y, s = 1) { drawIcon(ctx, name, x, y, s); } // картинки из Blender, запасные — из кода (js/art.js)
function menuNav(cur, n) {
  if (tap('up')) { Sfx.play('select'); return (cur + n - 1) % n; }
  if (tap('down')) { Sfx.play('select'); return (cur + 1) % n; }
  return cur;
}
function drawMenu(ctx, items, cur, cx, y, size = 7, gap = 13) {
  const t = Game.time;
  items.forEach((it, i) => {
    const sel = i === cur, yy = Math.round(y + i * gap), col = it.disabled ? '#5a5a6a' : sel ? '#fff4b0' : '#c9c4d6';
    if (sel) { // плашка: мягкая подсветка, золотые линии, ромбы (у регулируемых пунктов — стрелки)
      const bw = Math.round(textWidth(ctx, it.label, size) + 30), bx = Math.round(cx - bw / 2), by = yy - 3, bh = Math.round(size + 5), my = by + Math.floor(bh / 2);
      ctx.fillStyle = 'rgba(255,216,79,0.11)'; ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = 'rgba(255,216,79,0.4)'; ctx.fillRect(bx + 5, by, bw - 10, 1); ctx.fillRect(bx + 5, by + bh - 1, bw - 10, 1);
      const pu = Math.sin(t * 6) > 0 ? 1 : 0;
      if (it.adjust) { arrowL(ctx, bx + 3 - pu, my, '#ffd84f'); arrowR(ctx, bx + bw - 4 + pu, my, '#ffd84f'); }
      else { diamond(ctx, bx + 4 + pu, my, '#ffd84f'); diamond(ctx, bx + bw - 5 - pu, my, '#ffd84f'); }
    }
    drawText(ctx, it.label, cx, yy, size, col, 'center');
    zone('menu:' + i, cx - 95, yy - 2, 190, gap);
  });
}
// выбор пункта меню мышью: наведение двигает курсор, клик подтверждает
function menuMouse(obj, n) {
  const hv = menuHovered();
  if (hv !== null && hv < n && hv !== obj.lastHover) obj.menuCur = hv;
  obj.lastHover = hv;
  const ci = menuClicked();
  if (ci !== null && ci < n) {
    // на сенсорном экране необратимый выбор требует двух касаний: первое выделяет, второе подтверждает
    if (obj.twice !== undefined && TouchUI.enabled && obj.twice !== ci) { obj.menuCur = ci; obj.twice = ci; Sfx.play('select'); return false; }
    obj.menuCur = ci; return true;
  }
  return false;
}

const UI = {
  menuCur: 0,
  drawHUD(ctx) {
    const g = Game, p = g.player, s = p.stats, T = TouchUI.enabled;
    // левый блок: медальон уровня, здоровье, свет фонаря, опыт
    const lr = p.light / s.maxLight, hr = p.hp / s.maxHp, t = g.time;
    this.hudDt = clamp(t - (this.hudT ?? t), 0, 0.1); this.hudT = t;
    this.statusFrame(ctx, 3, 3, 130, 36);
    this.levelMedal(ctx, 15, 22, p.level);
    const beat = hr < 0.3 && Math.sin(t * 9) > 0.4; // сердце бьётся, когда здоровья мало
    if (beat) ctx.drawImage(SPR.icon.heart.img, 24, 6, 10, 10); else icon(ctx, 'heart', 25, 7);
    this.fancyBar(ctx, 'hp', 36, 8, 92, 7, hr, `${Math.ceil(p.hp)}/${s.maxHp}`);
    if (p.light > 0) { ctx.fillStyle = `rgba(255,216,79,${0.16 + Math.sin(t * 7) * 0.05})`; pixelCircle(ctx, 29, 22, 6); } // ореол фонаря
    icon(ctx, p.equipped.lantern ? itemIcon(p.equipped.lantern) : 'lantern', 25, 18);
    if (p.light > 0 && Math.sin(t * 17) > -0.3) { ctx.fillStyle = '#ffffff'; ctx.fillRect(28, 21, 2, 2); } // огонёк в фонаре мерцает
    this.fancyBar(ctx, 'light', 36, 19, 92, 7, lr, `${Math.floor(p.light)}/${s.maxLight}`);
    const xr = p.level >= MAX_LEVEL ? 1 : p.xp / xpToNext(p.level); // опыт: тонкая лиловая нить
    ctx.fillStyle = '#0d0b14'; ctx.fillRect(35, 30, 94, 4); ctx.fillStyle = '#1a1426'; ctx.fillRect(36, 31, 92, 2);
    ctx.fillStyle = '#7a3cc9'; ctx.fillRect(36, 32, Math.round(92 * xr), 1); ctx.fillStyle = '#c08cff'; ctx.fillRect(36, 31, Math.round(92 * xr), 1);
    if (xr > 0 && xr < 1) { ctx.fillStyle = '#ffffff'; ctx.fillRect(36 + Math.round(92 * xr) - 1, 31, 1, 2); }
    // правый блок: золото и фрагменты
    panel(ctx, W - 92, 3, 89, 24);
    icon(ctx, 'coin', W - 88, 6); drawText(ctx, String(p.gold), W - 77, 7, 6, '#ffd84f');
    MAT_LIST.forEach((k, i) => { icon(ctx, MATS[k].icon, W - 88 + i * 21, 16); drawText(ctx, String(p.mats[k]), W - 78 + i * 21, 17, 5, MATS[k].color); });
    // кнопка настроек
    zone('gear', W - 108, 3, 14, 14);
    const gh = hoveredZone() === 'gear';
    panel(ctx, W - 108, 3, 14, 14, gh ? '#fff4b0' : '#8a7f9a', gh ? 'rgba(58,48,80,0.95)' : 'rgba(13,11,20,0.92)');
    icon(ctx, 'gear', W - 105, 6);
    drawText(ctx, 'O', W - 101, 18.5, 4, '#8a7f9a', 'center');
    // баффы эликсиров
    let bx = 5;
    const wint = g.map && g.map.id === 'winter', buy = wint ? 56 : 42; // в Вечной Зиме под панелью шкала тепла
    if (wint) drawWarmth(ctx);
    for (const b of ['power', 'guard']) if (p.buffs[b] > 0) {
      icon(ctx, POTIONS[b].icon, bx, buy); drawText(ctx, Math.ceil(p.buffs[b]) + 'с', bx + 10, buy + 1, 5, b === 'power' ? '#ff8c5a' : '#6fa8ff'); bx += 30;
    }
    // пояс зелий справа: клавиши 1-5
    POTION_LIST.forEach((t, i) => {
      const x = W - 18, y = H - 114 + i * 18, n = p.potions[t];
      panel(ctx, x, y, 16, 16, n ? '#8a7f9a' : '#2a2238');
      ctx.globalAlpha = n ? 1 : 0.35; icon(ctx, POTIONS[t].icon, x + 4, y + 4); ctx.globalAlpha = 1;
      drawText(ctx, POTIONS[t].key, x + 1.5, y + 1, 4, '#c9c4d6');
      if (n) drawText(ctx, String(n), x + 15, y + 11, 4, '#fff4b0', 'right');
    });
    // задания
    let qy = 31;
    for (const id in g.quests) {
      const q = g.quests[id]; if (q.state !== 'active') continue;
      const def = QUESTS[id];
      const qx = qy + 14 > H - 115 ? W - 21 : W - 4; // не налезать на пояс зелий
      drawText(ctx, def.title, qx, qy, 5, '#fff4b0', 'right');
      let prog = def.desc;
      if (def.type === 'kill') prog += ` ${Math.min(q.progress, def.count)}/${def.count}`;
      if (id === 'q_start') prog = g.startStepText();
      if (id === 'q_slimeking') prog = SlimeWorld.questText();
      if (id === 'q_emerald') prog = Emerald.questText();
      if (def.text) prog = def.text(); // задания с живой строкой прогресса (новые земли Мира Слизней)
      if (id === 'q_grave') prog = g.flags.cryptOpen ? 'Упокой Некроманта в склепе' : `Зажги ритуальные свечи ${ritualLit()}/4`;
      if (def.type === 'collect') prog += ` ${Math.min((def.mat ? p.mats[def.target] : p.qitems[def.target]) || 0, def.count)}/${def.count}`;
      drawText(ctx, prog, qx, qy + 7, 4, '#c9c4d6', 'right');
      qy += 17;
    }
    if (T) { if (g.state === 'play') TouchUI.drawPlay(ctx); } else this.drawSkills(ctx);
    // предупреждения о свете
    if (g.regionInfo().drain > 0) {
      if (p.light <= 0) drawText(ctx, 'ТЬМА: урон по тебе +30%. Масло [6]', W / 2, T ? 86 : 66, 6, Math.sin(g.time * 6) > 0 ? '#c08cff' : '#7a3cc9', 'center');
      else if (lr < 0.2) drawText(ctx, 'Свет угасает...', W / 2, T ? 86 : 66, 6, '#ff8c5a', 'center');
    }
    // баннер локации
    if (g.bannerT > 0) {
      ctx.globalAlpha = clamp(g.bannerT, 0, 1) * clamp((3.2 - g.bannerT) * 2, 0, 1);
      const by = T ? 72 : 50;
      drawText(ctx, g.bannerText, W / 2, by, 8, '#fff4b0', 'center');
      ctx.fillStyle = '#fff4b0'; const tw = textWidth(ctx, g.bannerText, 8);
      ctx.fillRect(Math.round(W / 2 - tw / 2), by + 11, Math.round(tw), 1);
      ctx.globalAlpha = 1;
    }
    // журнал сообщений слева над панелью навыков
    g.toasts.forEach((t, i) => {
      ctx.globalAlpha = clamp(t.t, 0, 1);
      const tw = textWidth(ctx, t.text, 5), ty = T ? 43 + i * 9 : H - 32 - i * 9, tx = T ? Math.round(W / 2 - tw / 2) : 6; // на телефоне слева джойстик: сообщения сверху
      ctx.fillStyle = 'rgba(13,11,20,0.72)'; ctx.fillRect(tx - 3, ty - 2, tw + 6, 8);
      ctx.fillStyle = t.color; ctx.fillRect(tx - 3, ty - 2, 1, 8);
      drawText(ctx, t.text, tx, ty, 5, t.color);
    });
    ctx.globalAlpha = 1;
    // подсказка под героем
    if (g.hintText && g.hintT > 0 && g.state === 'play') {
      ctx.globalAlpha = clamp(g.hintT, 0, 1);
      const hw = T ? 176 : 200, lines = wrapText(ctx, g.hintText, hw, 5), hx = T ? W / 2 - 32 : W / 2, hy = T ? 100 : 110; // не закрывать сенсорные кнопки
      panel(ctx, hx - hw / 2 - 6, hy, hw + 12, 8 + lines.length * 8, '#c08cff');
      lines.forEach((l, i) => drawText(ctx, l, hx, hy + 4 + i * 8, 5, '#e8e4f0', 'center'));
      ctx.globalAlpha = 1;
    }
    // босс
    const b = g.boss;
    if (b && !b.dead && g.bossActive) {
      const king = b.type === 'king', necro = b.type === 'necro', guarded = necro ? !necroVulnerable() : king ? b.obelisksUp : b.shield;
      const tag = necro ? (guarded ? '  [ТЬМА]' : `  свечей: ${necroLit()}/4`) : king ? (b.obelisksUp ? '  [ОБЕЛИСКИ]' : b.stun > 0 ? '  [УЯЗВИМ]' : `  фаза ${b.phase}`) : b.type === 'boss' ? (b.shield ? '  [ЩИТ]' : `  щит снят: ${Math.ceil(b.shieldT)}`) : '';
      const bx = T ? 66 : 92, bw = T ? W - 186 : 202; // на телефоне полоса босса между джойстиком и кнопками
      panel(ctx, bx, H - 21, bw, 18, king ? '#ffd84f' : '#7a3cc9');
      drawText(ctx, b.def.name + tag, bx + bw / 2, H - 19, T ? 4 : 5, guarded ? '#c08cff' : '#fff4b0', 'center');
      bar(ctx, bx + 6, H - 10, bw - 12, 4, b.hp / b.maxHp, guarded ? '#7a3cc9' : '#d13c3c');
      if (king) for (const q of [0.6, 0.25]) { ctx.fillStyle = '#fff4b0'; ctx.fillRect(bx + 6 + Math.round((bw - 12) * q), H - 11, 1, 6); }
    }
  },
  // рамка панели: тёмный камень, двойной кант и заклёпки по углам
  statusFrame(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(10,8,16,0.92)'; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = '#0d0b14'; ctx.fillRect(x + 1, y, w - 2, 1); ctx.fillRect(x + 1, y + h - 1, w - 2, 1); ctx.fillRect(x, y + 1, 1, h - 2); ctx.fillRect(x + w - 1, y + 1, 1, h - 2);
    ctx.fillStyle = '#4a3f5c'; ctx.fillRect(x + 2, y + 1, w - 4, 1); ctx.fillRect(x + 2, y + h - 2, w - 4, 1); ctx.fillRect(x + 1, y + 2, 1, h - 4); ctx.fillRect(x + w - 2, y + 2, 1, h - 4);
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(x + 3, y + 3, w - 6, 1);
    for (const [cx, cy] of [[x + 1, y + 1], [x + w - 4, y + 1], [x + 1, y + h - 4], [x + w - 4, y + h - 4]]) {
      ctx.fillStyle = '#0d0b14'; ctx.fillRect(cx, cy, 3, 3); ctx.fillStyle = '#8a7f9a'; ctx.fillRect(cx + 1, cy + 1, 1, 1);
    }
  },
  // медальон уровня: золотое кольцо и номер
  levelMedal(ctx, cx, cy, lvl) {
    ctx.fillStyle = '#0d0b14'; pixelCircle(ctx, cx, cy, 10);
    ctx.fillStyle = '#8a6a2a'; pixelCircle(ctx, cx, cy, 9);
    ctx.fillStyle = '#ffd84f'; pixelCircle(ctx, cx, cy, 8);
    ctx.fillStyle = '#c9822a'; ctx.fillRect(cx - 4, cy + 7, 9, 1); ctx.fillRect(cx + 7, cy - 3, 1, 7); // тень на кольце
    ctx.fillStyle = '#1a1426'; pixelCircle(ctx, cx, cy, 6);
    ctx.fillStyle = '#fff4b0'; ctx.fillRect(cx - 5, cy - 6, 3, 1); ctx.fillRect(cx - 7, cy - 4, 1, 3); // блик
    drawText(ctx, 'УР', cx + 0.5, cy - 13, 4, '#8a7f9a', 'center');
    drawText(ctx, String(lvl), cx + 0.5, cy - 3, lvl >= 10 ? 5 : 6, '#fff4b0', 'center');
  },
  // полоска с объёмом: блик сверху, тень снизу, деления, «призрак» потерянного значения
  fancyBar(ctx, kind, x, y, w, h, frac, label) {
    const t = Game.time, gs = this.ghost || (this.ghost = {});
    frac = clamp(frac, 0, 1);
    let gv = gs[kind] ?? frac; gv = frac >= gv ? frac : Math.max(frac, gv - this.hudDt * 0.4); gs[kind] = gv;
    const P = {
      hp: { bg: '#2a0f16', hi: '#ff9a9a', main: '#d13c3c', shade: '#7a1e2b', ghost: '#ffd0d0' },
      light: frac >= 0.5 ? { bg: '#1e1608', hi: '#fff4b0', main: '#ffd84f', shade: '#c9822a', ghost: '#fff4b0' } : { bg: '#1e1608', hi: '#ffd84f', main: '#ff8c5a', shade: '#a8442a', ghost: '#fff4b0' },
      warm: frac >= 0.25 ? { bg: '#0f1a28', hi: '#e8f6ff', main: '#9cd1ff', shade: '#4f7fd1', ghost: '#e8f6ff' } : { bg: '#0f1a28', hi: '#9cd1ff', main: '#4f9fe8', shade: '#2b4a8b', ghost: '#e8f6ff' },
    }[kind];
    const low = (kind === 'hp' && frac < 0.3) || (kind !== 'hp' && frac <= 0);
    ctx.fillStyle = '#0d0b14'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = low && Math.sin(t * 8) > 0 ? (kind === 'light' ? '#3a1e5a' : kind === 'warm' ? '#1e3a5a' : '#4a1420') : P.bg; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x, y, w, 1);
    const fw = Math.round(w * frac), gw = Math.round(w * gv);
    if (gw > fw) { ctx.fillStyle = P.ghost; ctx.globalAlpha = 0.75; ctx.fillRect(x + fw, y + 1, gw - fw, h - 2); ctx.globalAlpha = 1; }
    if (fw > 0) {
      ctx.fillStyle = low && Math.sin(t * 10) > 0 ? P.hi : P.main; ctx.fillRect(x, y, fw, h);
      ctx.fillStyle = P.hi; ctx.fillRect(x, y, fw, 1); ctx.fillRect(x, y + 1, 1, h - 2);
      ctx.fillStyle = P.shade; ctx.fillRect(x, y + h - 2, fw, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x + 1, y + 1, fw - 1, 1);
      if (kind === 'light') { // язычки пламени по верхней кромке и яркий край
        for (let i = 2; i < fw - 1; i += 5) if (Math.sin(t * 9 + i * 1.7) > 0.55) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x + i, y, 1, 1); }
        ctx.fillStyle = Math.sin(t * 23) > 0 ? '#ffffff' : P.hi; ctx.fillRect(x + fw - 1, y, 1, h - 1);
      }
      if (kind === 'hp') { const sx = Math.round((t * 30) % (w + 60)) - 30; if (sx > 0 && sx < fw - 2) { ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x + sx, y + 1, 2, h - 3); } } // пробегающий блик
    }
    ctx.fillStyle = 'rgba(13,11,20,0.45)'; for (let i = 1; i < 10; i++) ctx.fillRect(x + Math.round(w * i / 10), y + 1, 1, h - 2); // деления по 10%
    if (kind === 'light') { // порог 50%: ниже него тени неуязвимы
      const mx = x + Math.round(w / 2), mc = frac < 0.5 ? '#c08cff' : '#e8e4f0';
      ctx.fillStyle = '#0d0b14'; ctx.fillRect(mx - 2, y - 3, 5, 3); ctx.fillRect(mx - 1, y + h, 3, 2);
      ctx.fillStyle = mc; ctx.fillRect(mx - 1, y - 2, 3, 1); ctx.fillRect(mx, y - 1, 1, 2); ctx.fillRect(mx, y + h - 1, 1, 2); // зарубки сверху и снизу
    }
    drawText(ctx, label, x + w / 2, y + h / 2 - 2, 4, '#ffffff', 'center');
  },
  drawSkills(ctx) {
    const p = Game.player;
    const slots = [
      { icon: p.equipped.weapon ? itemIcon(p.equipped.weapon) : 'weapon', key: 'J', cd: p.attackCd / 0.34 },
      { icon: 'ember', key: 'K', cd: p.boltCd / SPELLS.bolt.cd, cost: p.spellCost('bolt') },
      { icon: p.equipped.lantern ? itemIcon(p.equipped.lantern) : 'lantern', key: 'L', cd: p.flashCd / SPELLS.flash.cd, cost: p.spellCost('flash') },
      { icon: null, key: 'SPC', cd: p.dashCd / 0.7 },
    ];
    if (Game.flags.beam) slots.push({ icon: 'mat_star', key: 'U', cd: p.beamCd / SPELLS.beam.cd, cost: p.spellCost('beam') });
    slots.forEach((s, i) => {
      const x = 4 + i * 21, y = H - 21;
      const lack = s.cost && p.light < s.cost;
      panel(ctx, x, y, 18, 18, lack ? '#7a1e2b' : '#8a7f9a');
      if (s.icon) icon(ctx, s.icon, x + 5, y + 4);
      else { ctx.fillStyle = '#9cd1ff'; for (let k = 0; k < 2; k++) { ctx.fillRect(x + 5 + k * 4, y + 6, 1, 5); ctx.fillRect(x + 6 + k * 4, y + 7, 1, 3); ctx.fillRect(x + 7 + k * 4, y + 8, 1, 1); } }
      if (s.cd > 0) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; const h = Math.round(16 * clamp(s.cd, 0, 1)); ctx.fillRect(x + 1, y + 1, 16, h); }
      if (lack) { ctx.fillStyle = 'rgba(122,30,43,0.45)'; ctx.fillRect(x + 1, y + 1, 16, 16); }
      drawText(ctx, s.key, x + 1.5, y + 1, 4, '#c9c4d6');
      if (s.cost) drawText(ctx, String(s.cost), x + 17, y + 12.5, 4, lack ? '#ff5a5a' : '#ffd84f', 'right');
    });
  },
  drawVignette(ctx) {
    const g = Game, p = g.player;
    const low = p.hp / p.stats.maxHp < 0.3 ? 0.18 + Math.sin(g.time * 5) * 0.06 : 0;
    const a = Math.max(low, g.hurtVignette * 0.6);
    if (a <= 0.01) return;
    ctx.fillStyle = `rgba(209,60,60,${a})`;
    for (let i = 0; i < 4; i++) { const w = 10 - i * 2.5; ctx.globalAlpha = 0.4 + i * 0.2; ctx.fillRect(0, 0, W, w); ctx.fillRect(0, H - w, W, w); ctx.fillRect(0, 0, w, H); ctx.fillRect(W - w, 0, w, H); }
    ctx.globalAlpha = 1;
  },
  drawPrompt(ctx, pr, camX, camY) {
    if (!pr) return;
    const text = TouchUI.fix(pr.text), tw = textWidth(ctx, text, 5) + 8, x = Math.round(pr.x - camX - tw / 2), y = Math.round(pr.y - camY);
    panel(ctx, x, y, tw, 11, '#ffd84f', 'rgba(20,16,32,0.94)');
    const cx = x + Math.floor(tw / 2); ctx.fillStyle = '#0d0b14'; ctx.fillRect(cx - 2, y + 11, 5, 1); ctx.fillRect(cx - 1, y + 12, 3, 1); ctx.fillStyle = '#ffd84f'; ctx.fillRect(cx - 1, y + 11, 3, 1); ctx.fillRect(cx, y + 12, 1, 1);
    drawText(ctx, text, x + tw / 2, y + 3, 5, '#fff4b0', 'center');
  },

  // ---------- диалог ----------
  updateDialog(dt) {
    const d = Game.dialog, line = d.lines[d.i];
    const before = Math.floor(d.shown);
    d.shown = Math.min(line.length, d.shown + dt * 55);
    if (Math.floor(d.shown) !== before && Math.floor(d.shown) % 3 === 0) Sfx.play('talk');
    if (tap('confirm')) {
      if (d.shown < line.length) d.shown = line.length;
      else if (d.i < d.lines.length - 1) { d.i++; d.shown = 0; }
      else { Game.state = 'play'; Game.dialog = null; if (d.onDone) d.onDone(); }
    }
  },
  drawDialog(ctx) {
    const d = Game.dialog; if (!d) return;
    const x = 8, y = H - 58, w = W - 16, h = 52, t = Game.time;
    panel(ctx, x, y, w, h, '#ffd84f', 'rgba(13,11,20,0.95)');
    const sp = d.id && NPCS[d.id] && SPR[NPCS[d.id].sprite];
    let tx = x + 9;
    if (sp && sp.down) { // портрет собеседника в рамке, на тёплом свечении
      panel(ctx, x + 5, y + 5, 42, 42, '#8a7f9a', 'rgba(26,20,40,0.98)');
      ctx.fillStyle = 'rgba(255,216,79,0.07)'; pixelCircle(ctx, x + 26, y + 28, 17); pixelCircle(ctx, x + 26, y + 28, 11);
      ctx.imageSmoothingEnabled = false; ctx.drawImage(sp.down[0].img, x + 10, y + 9 + (Math.sin(t * 2.5) > 0.7 ? -1 : 0), 32, 32);
      tx = x + 54;
    }
    const nw = textWidth(ctx, d.name, 6) + 14;
    panel(ctx, tx - 3, y - 9, nw, 12, '#ffd84f', 'rgba(42,30,20,0.98)');
    diamond(ctx, tx + 1, y - 3, '#ffd84f');
    drawText(ctx, d.name, tx + 5, y - 6, 6, '#fff4b0');
    const lines = wrapText(ctx, d.lines[d.i], x + w - tx - 10, 6);
    let left = Math.floor(d.shown);
    lines.forEach((l, i) => { if (left <= 0) return; drawText(ctx, l.slice(0, left), tx, y + 7 + i * 9, 6, '#e8e4f0'); left -= l.length + 1; });
    if (d.shown >= d.lines[d.i].length) { const by = y + h - 9 + (Math.sin(t * 7) > 0 ? 1 : 0); ctx.fillStyle = '#ffd84f'; ctx.fillRect(x + w - 12, by, 5, 1); ctx.fillRect(x + w - 11, by + 1, 3, 1); ctx.fillRect(x + w - 10, by + 2, 1, 1); }
    for (let k = 0; k < d.lines.length && d.lines.length > 1; k++) { ctx.fillStyle = k === d.i ? '#ffd84f' : k < d.i ? '#8a7f9a' : '#2a2238'; ctx.fillRect(x + w - 8 - (d.lines.length - 1 - k) * 4, y + 4, 2, 2); }
  },

  // ---------- повышение уровня ----------
  updateLevelUp() {
    const g = Game;
    if (tap('left')) { g.perkCur = (g.perkCur + 2) % 3; Sfx.play('select'); }
    if (tap('right')) { g.perkCur = (g.perkCur + 1) % 3; Sfx.play('select'); }
    if (tap('confirm')) return g.choosePerk(g.perkChoices[g.perkCur]);
    const z = clickedZone(); // касание или клик: первое выбирает дар, второе по нему же — берёт
    if (z && z.startsWith('perk:')) { const i = +z.slice(5); if (i === g.perkCur) g.choosePerk(g.perkChoices[i]); else { g.perkCur = i; Sfx.play('select'); } }
  },
  drawLevelUp(ctx) {
    const g = Game;
    ctx.fillStyle = 'rgba(13,11,20,0.75)'; ctx.fillRect(0, 0, W, H);
    drawText(ctx, 'НОВЫЙ УРОВЕНЬ: ' + g.player.level, W / 2, 26, 10, '#fff4b0', 'center');
    drawText(ctx, 'HP и свет восстановлены. Выбери дар:', W / 2, 44, 6, '#c9c4d6', 'center');
    g.perkChoices.forEach((pk, i) => {
      const x = 14 + i * 100, y = 62, sel = i === g.perkCur;
      zone('perk:' + i, x, y - 3, 92, 73);
      const oy = sel ? -3 : 0, PI = { hp: 'potion_big', atk: 'sw_rare', def: 'ar_rare', light: 'ln_legendary', crit: 'sw_epic', spell: 'ember' };
      panel(ctx, x, y + oy, 92, 70, sel ? '#ffd84f' : '#4a3f5c', sel ? 'rgba(42,34,56,0.98)' : 'rgba(13,11,20,0.95)');
      if (sel) { ctx.fillStyle = 'rgba(255,216,79,0.08)'; pixelCircle(ctx, x + 46, y + 14 + oy, 11); }
      icon(ctx, PI[pk.id] || 'ember', x + 38, y + 6 + oy, 2);
      drawText(ctx, pk.name, x + 46, y + 26 + oy, 6, sel ? '#fff4b0' : '#e8e4f0', 'center');
      wrapText(ctx, pk.desc, 80, 5).forEach((l, k) => drawText(ctx, l, x + 46, y + 38 + k * 8 + oy, 5, '#c9c4d6', 'center'));
    });
    drawText(ctx, '[A/D] выбор   [E] взять', W / 2, 150, 5, '#8a7f9a', 'center');
  },

  // ---------- главное меню ----------
  // слева — название и меню, справа — ночной пейзаж: твой герой с фонарём на холме, Аркхольм и Шпиль Затмения
  titleItems() {
    const it = [];
    if (Game.hasSave()) it.push({ label: 'Продолжить', id: 'load', info: this.saveInfo() });
    it.push({ label: 'Новая игра', id: 'new' }, { label: 'Настройки', id: 'settings' }, { label: 'Управление', id: 'controls' });
    return it;
  },
  // строка под «Продолжить»: уровень, место и время в пути (читается из сохранения раз в пару секунд)
  saveInfo() {
    if (this._infoT && Game.time - this._infoT < 2) return this._info;
    this._infoT = Game.time; this._info = ''; this._titleLook = 'cloth';
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (d && d.player) {
        const m = Game.maps[d.map], reg = m ? REGIONS[regionAt(m, d.x, d.y)] : null, place = reg ? reg.name.split(',')[0] : '';
        const tm = Math.floor(d.time || 0), hh = Math.floor(tm / 3600), mm = Math.floor(tm / 60) % 60, ss = tm % 60;
        const time = hh ? `${hh}:${String(mm).padStart(2, '0')}` : `${mm}:${String(ss).padStart(2, '0')}`;
        this._info = `ур. ${d.player.level}${place ? ' · ' + place : ''} · ${time}`;
        const a = d.player.equipped && d.player.equipped.armor;
        this._titleLook = a ? { common: 'leather', uncommon: 'chain', rare: 'plate', epic: 'void', legendary: 'gold' }[a.rarity] || 'cloth' : 'cloth';
      }
    } catch (e) { /* сохранение не читается */ }
    return this._info;
  },
  updateTitle() {
    if (this.confirmNew) return this.updateConfirmNew();
    const items = this.titleItems();
    if (this.menuCur >= items.length) this.menuCur = 0;
    this.menuCur = menuNav(this.menuCur, items.length);
    if (tap('confirm') || menuMouse(this, items.length)) {
      const it = items[this.menuCur];
      Sfx.play('confirm');
      if (it.id === 'new') { if (Game.hasSave()) { this.confirmNew = true; this.cCur = 1; } else Creator.open(); }
      else if (it.id === 'load') Game.loadGame();
      else if (it.id === 'settings') Settings.open();
      else if (it.action) it.action(); // дополнительные пункты (режим разработчика в тестовой версии)
      else { Game.prevState = 'title'; Game.state = 'controls'; }
    }
  },
  // новая игра при живом сохранении: спросить, по умолчанию «Нет»
  updateConfirmNew() {
    const o = { menuCur: this.cCur, lastHover: this.cHover };
    this.cCur = menuNav(this.cCur, 2); o.menuCur = this.cCur;
    const clicked = menuMouse(o, 2); this.cCur = o.menuCur; this.cHover = o.lastHover;
    if (tap('back')) { this.confirmNew = false; Sfx.play('select'); return; }
    if (!tap('confirm') && !clicked) return;
    this.confirmNew = false;
    if (this.cCur === 0) Creator.open(); else Sfx.play('select');
  },
  // фон главного меню: небо с северным сиянием, горы в два слоя, туман, Аркхольм и Шпиль Затмения,
  // за холмами — загадочное зелёное свечение, на холме — твой герой с фонарём
  drawTitleWorld(ctx, t, dim) {
    ctx.imageSmoothingEnabled = false;
    const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
    const GY = 150; // горизонт
    if (!this._sky || this._sky.width !== W) { // небо не меняется: рисуем один раз под ширину экрана
      const cv = makeCanvas(W, H), c = cv.getContext('2d');
      const bands = ['#04020a', '#06040d', '#090611', '#0c0816', '#100a1c', '#140c22', '#190f29', '#1e1231', '#241739', '#2a1b42', '#311f4a', '#382352'];
      const bh = GY / bands.length;
      for (let y = 0; y < H; y++) {
        const k = Math.min(bands.length - 1, Math.floor(y / bh)); c.fillStyle = bands[k]; c.fillRect(0, y, W, 1);
        if (k > 0 && y - k * bh < 2) { c.fillStyle = bands[k - 1]; for (let x = y & 1; x < W; x += 2) c.fillRect(x, y, 1, 1); } // шахматный переход между полосами
      }
      for (let y = GY - 26; y < GY; y++) { c.fillStyle = `rgba(192,120,255,${((y - GY + 26) / 26 * 0.07).toFixed(3)})`; c.fillRect(0, y, W, 1); } // сиреневая дымка у горизонта
      this._sky = cv;
    }
    ctx.drawImage(this._sky, 0, 0);
    for (let r = 0; r < 2; r++) { // северное сияние: две ленты медленно колышутся
      const col = r ? '63,196,168' : '160,110,230';
      for (let x = 0; x < W; x += 2) {
        const a = 0.085 + 0.055 * Math.sin(x * 0.04 + t * 0.6 + r * 1.7); if (a < 0.012) continue;
        const y = 20 + r * 15 + Math.sin(x * 0.021 + t * 0.25 + r * 2) * 9 + Math.sin(x * 0.053 - t * 0.17 + r) * 4, h = Math.round(10 + 6 * Math.sin(x * 0.03 + t * 0.4 + r));
        ctx.fillStyle = `rgba(${col},${a.toFixed(3)})`; ctx.fillRect(x, Math.round(y), 2, h);
        ctx.fillStyle = `rgba(${col},${(a * 0.45).toFixed(3)})`; ctx.fillRect(x, Math.round(y) + h, 2, Math.round(h * 0.8));
      }
    }
    for (let i = 0; i < 90; i++) { // звёзды мерцают и медленно плывут
      const x = ((i * 97 + 13) + t * 0.5 * (1 + i % 3)) % W, y = (i * 53 + 7) % 128, tw = Math.sin(t * 1.7 + i * 1.9);
      R(x, y, 1, 1, tw > 0.75 ? '#e8e4f0' : i % 7 === 0 ? '#9cd1ff' : i % 3 ? '#3a3050' : '#8a7f9a');
    }
    const st = t % 7; // падающая звезда
    if (st < 0.8) { const k = st / 0.8; for (let j = 0; j < 9; j++) { ctx.globalAlpha = (1 - j / 9) * (1 - k); R(W * 0.38 + k * 80 - j * 3, 14 + k * 26 - j, 1, 1, '#e8e4f0'); } ctx.globalAlpha = 1; }
    // затмение и Шпиль Затмения справа
    const ex = W - 52, ey = 46;
    for (let k = 0; k < 3; k++) { ctx.fillStyle = `rgba(122,60,201,${0.05 + k * 0.035})`; pixelCircle(ctx, ex, ey, 32 - k * 7); }
    for (let a = 0; a < Math.PI * 2; a += 0.22) if (Math.sin(a * 9 + t * 0.8) > 0.35) { const r = 14 + (Math.sin(a * 5 + t * 2) > 0 ? 2 : 1); R(ex + Math.cos(a) * r, ey + Math.sin(a) * r, 1, 1, '#c08cff'); }
    ctx.fillStyle = '#ffd84f'; pixelCircle(ctx, ex, ey, 13); ctx.fillStyle = '#fff4b0'; pixelCircle(ctx, ex, ey, 12); ctx.fillStyle = '#0d0b14'; pixelCircle(ctx, ex, ey, 11);
    for (let y = ey - 6; y < GY; y++) { const k = (y - ey + 6) / (GY - ey + 6), hw = 1.5 + k * 15; R(ex - hw, y, Math.round(hw * 2), 1, '#120d1f'); R(ex - hw, y, 1, 1, '#2c2442'); }
    for (const [dx, dy] of [[-1, 70], [3, 86], [-4, 102], [2, 118], [-2, 134]]) R(ex + dx, dy, 2, 3, Math.sin(t * 2 + dy) > -0.3 ? '#c08cff' : '#7a3cc9');
    if (Math.sin(t * 0.9) > -0.85) { R(ex - 3, ey + 4, 2, 1, '#ff5a5a'); R(ex + 2, ey + 4, 2, 1, '#ff5a5a'); } // глаза Короля моргают
    // горы в два слоя: дальние плывут медленнее ближних
    const ridge = (base, amp, f1, f2, ph, col, drift) => { for (let x = 0; x < W; x++) { const X = x + t * drift, h = base + amp * Math.sin(X * f1 + ph) + amp * 0.6 * Math.sin(X * f2 + ph * 2); R(x, GY - h, 1, Math.ceil(h), col); } };
    ridge(31, 7, 0.018, 0.047, 1, '#1b1330', 0.8);
    const hx = Math.round(W * 0.56), gx = W - 22, gy = GY - 14, pulse = 1 + Math.sin(t * 1.3) * 0.12; // зелёное свечение в лесу за Шпилем: что-то там есть
    for (let k = 0; k < 4; k++) { ctx.fillStyle = `rgba(143,209,79,${(0.03 + k * 0.022).toFixed(3)})`; pixelCircle(ctx, gx, gy, Math.round((22 - k * 5) * pulse)); }
    for (let i = 0; i < 7; i++) { const k = ((t * 0.35 + i / 7) % 1), mx = gx + Math.sin(t * 0.9 + i * 2.1) * (6 + i), my = gy + 4 - k * 34; ctx.globalAlpha = 1 - k; R(mx, my, 1, 1, i % 2 ? '#8fd14f' : '#e8ff9a'); }
    ctx.globalAlpha = 1;
    ridge(20, 6, 0.03, 0.071, 2, '#140e22', 1.6);
    // Аркхольм на горизонте: стены, башни, замок, тёплые окна
    const c0 = hx + 24, c1 = ex - 22;
    if (c1 - c0 > 24) {
      R(c0, GY - 10, c1 - c0, 10, '#120a18');
      for (let x = c0; x < c1; x += 4) R(x, GY - 12, 2, 2, '#120a18');
      const mid = Math.round((c0 + c1) / 2);
      for (const [tx, th] of [[c0, 20], [mid - 4, 28], [c1 - 6, 20]]) { R(tx, GY - th, 6, th, '#120a18'); for (let j = 0; j < 6; j++) R(tx + 3 - Math.round(j * 0.5), GY - th - 6 + j, Math.round(j + 1), 1, '#1e0f1c'); }
      R(mid - 1, GY - 40, 1, 6, '#120a18'); R(mid, GY - 40, 5, 3, Math.sin(t * 3) > 0 ? '#d13c3c' : '#b0303a'); // флаг полощется
      for (let k = 0; k < 9; k++) { const x = c0 + 3 + ((k * 13) % Math.max(1, c1 - c0 - 6)), y = GY - 6 - (k % 3) * 6; R(x, y, 1, 2, Math.sin(t * 3 + k * 2.3) > -0.6 ? '#ffd84f' : '#c9824a'); }
    }
    for (let j = 0; j < 3; j++) for (let x = 0; x < W; x += 4) { // туман у горизонта
      const a = 0.045 + 0.04 * Math.sin(x * 0.045 + t * 0.5 + j * 1.9); if (a < 0.01) continue;
      ctx.fillStyle = `rgba(150,130,200,${a.toFixed(3)})`; ctx.fillRect(x, GY - 8 + j * 4, 4, 3);
    }
    // холм, трава и тропа к герою
    const hillTop = x => { const d = (x - hx) / (W * 0.5); return GY - 6 * Math.max(0, 1 - d * d); };
    for (let x = 0; x < W; x++) { const top = hillTop(x); R(x, top, 1, H - top, (x * 7) % 11 ? '#10261a' : '#0d2014'); }
    for (let x = 0; x < W; x += 2) { // травинки колышутся
      const top = hillTop(x), h = 2 + (x * 7) % 3, sw = Math.round(Math.sin(t * 1.8 + x * 0.15));
      R(x + sw, top - h + 1, 1, h, Math.abs(x - hx) < 40 ? '#2a4a2a' : '#173322');
    }
    for (let y = GY; y < H; y++) { const k = (y - GY) / (H - GY), cx = hx + 4 - k * 30, w = 2 + k * 14; R(cx - w, y, Math.round(w * 2), 1, (y % 3) ? '#3a2a1c' : '#2e2016'); }
    const tree = (cx, base, h, w, col) => { const sway = Math.round(Math.sin(t * 0.8 + cx) * 1); for (let j = 0; j < h; j++) { const half = Math.round(j / h * w); R(cx - half + (j < h / 3 ? sway : 0), base - h + j, half * 2 + 1, 1, col); } };
    for (const [cx, h, w] of [[16, 44, 10], [W - 18, 46, 10]]) tree(cx, H + 4, h, w, '#0a1a10');
    for (const [cx, h, w] of [[6, 52, 12], [28, 40, 9], [W - 8, 56, 13], [W - 30, 42, 9]]) tree(cx, H + 4, h, w, '#07130c');
    // герой с фонарём (внешность из сохранения или новая)
    const look = (Game.hasSave() && this._titleLook) || 'cloth', set = SPR.heroLooks[look] || SPR.heroLooks.cloth;
    const s = set.right[0], S = 2, feet = GY - 5, lx = hx + 13, ly = feet - 14;
    for (let k = 0; k < 3; k++) { ctx.fillStyle = `rgba(255,216,79,${0.045 + k * 0.035})`; pixelCircle(ctx, lx, ly, 46 - k * 13 + Math.sin(t * 7) * 1.2); }
    const cape = CAPE_COLORS[look];
    if (cape) for (let r = 0; r < 14; r++) { const w = 5 + Math.floor(r / 3), sway = -Math.floor(r / 2) - Math.round(Math.sin(t * 3 + r * 0.5) * (r / 14) * 2); R(hx - w - 2 + sway, feet - 18 + r, w * 2 + 2, 1, '#0d0b14'); R(hx - w - 1 + sway, feet - 18 + r, w * 2, 1, r % 3 ? cape[0] : cape[1]); }
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(hx - 9, feet - 1, 18, 3);
    ctx.drawImage(s.img, Math.round(hx - s.w * S / 2), Math.round(feet - (s.h - 2) * S), s.w * S, s.h * S);
    R(lx - 3, ly - 5, 7, 9, '#0d0b14'); R(lx - 2, ly - 4, 5, 7, Math.sin(t * 20) > -0.5 ? '#ffd84f' : '#ff8c5a'); R(lx - 1, ly - 3, 2, 4, '#fff4b0'); R(lx, ly - 8, 1, 3, '#0d0b14');
    if (Math.random() < 0.35) FX.parts.push({ x: lx + rand(-3, 3), y: ly - 5, vx: rand(-6, 6), vy: rand(-26, -12), life: 1.5, max: 1.5, c: pick(['#ffd84f', '#ff8c5a', '#fff4b0']), s: 1, g: 0 });
    for (let i = 0; i < 14; i++) { // светлячки
      const fx = (i * 71 + Math.sin(t * 0.6 + i) * 18 + t * 4) % W, fy = 118 + (i * 17) % 52 + Math.sin(t * 1.3 + i * 2) * 6;
      if (Math.sin(t * 2.2 + i * 1.3) > -0.2) R(fx, fy, 1, 1, i % 3 ? '#e8e070' : '#9cd1ff');
    }
    if (isWinter()) for (let i = 0; i < 60; i++) { // зимой в меню идёт снег
      const sx = ((i * 89 + t * (8 + (i % 5) * 3)) % (W + 20)) - 10 + Math.sin(t + i) * 4, sy = ((i * 53 + t * (14 + (i % 4) * 5)) % (H + 10)) - 5;
      R(sx, sy, i % 7 === 0 ? 2 : 1, 1, i % 3 ? '#e8f2fa' : '#ffffff');
    }
    if (isNewYear()) { // в праздник над меню висит гирлянда
      const cols = ['#ff5a5a', '#ffd84f', '#8fd14f', '#6fa8ff', '#c08cff'];
      for (const [x0, x1, sag] of [[0, 112, 7], [112, 216, 6], [216, W, 7]]) for (let x = x0; x <= x1; x += 2) {
        const k = (x - x0) / (x1 - x0), y = 2 + Math.round(Math.sin(k * Math.PI) * sag);
        R(x, y, 2, 1, '#1e4a3e');
        if ((x - x0) % 8 === 4) { const i = x / 8 | 0, on = Math.sin(t * 4 + i * 0.9) > -0.3; if (on) { ctx.globalAlpha = 0.3; R(x - 1, y, 4, 4, cols[i % 5]); ctx.globalAlpha = 1; } R(x, y + 1, 2, 2, on ? cols[i % 5] : '#3a3346'); }
      }
    }
    FX.drawParticles(ctx, 0, 0);
    const vg = ctx.createRadialGradient(W * 0.55, H * 0.55, H * 0.42, W * 0.55, H * 0.55, W * 0.72); // виньетка по краям
    vg.addColorStop(0, 'rgba(4,2,10,0)'); vg.addColorStop(1, 'rgba(4,2,10,0.5)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (dim) { ctx.fillStyle = 'rgba(5,3,10,0.45)'; ctx.fillRect(0, 0, W, H); }
  },
  titleText(ctx, str, x, y, size, col) {
    ctx.font = `${size}px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#0d0b14';
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1], [1.5, 1.5], [2, 2]]) ctx.fillText(str, x + dx, y + dy);
    ctx.fillStyle = col; ctx.fillText(str, x, y); // col — цвет или градиент
  },
  // иконки кнопок меню 8x8 (у «Продолжить», «Новой игры» и «Настроек» — иконки из игры)
  titleIcon(ctx, id, x, y) {
    if (id === 'load') return icon(ctx, 'lantern', x, y);
    if (id === 'new' || id === 'yes') return icon(ctx, 'weapon', x, y);
    if (id === 'settings') return icon(ctx, 'gear', x, y);
    const MAPS = {
      controls: ['........', '.000000.', '01111110', '01811510', '08881160', '01811110', '.00..00.', '........'],
      no: ['........', '.0....0.', '.50..05.', '..5005..', '...55...', '..5005..', '.50..05.', '........'],
      dev: ['00000000', '0eeeeee0', '0e7e7ee0', '0eeeeee0', '00000000', '...00...', '..0000..', '........'],
    };
    const PALM = { 0: '#0d0b14', 1: '#4a3f5c', 5: '#d13c3c', 6: '#8fd14f', 7: '#7dff9a', 8: '#c9c4d6', e: '#2a6a40' };
    (MAPS[id] || MAPS.dev).forEach((row, j) => { for (let i = 0; i < 8; i++) { const ch = row[i]; if (ch !== '.') { ctx.fillStyle = PALM[ch]; ctx.fillRect(x + i, y + j, 1, 1); } } });
  },
  // кнопка меню: тёмная плашка с иконкой; выбранная выезжает вправо, горит золотом, по ней пробегает блик
  titleButton(ctx, key, i, x, y, w, h, it, sel, t) {
    const A = this._btnA || (this._btnA = {}), a = A[key] = lerp(A[key] || 0, sel ? 1 : 0, 0.28);
    zone('menu:' + i, x, y, w, h);
    x += Math.round(a * 4);
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x + 2, y + 2, w, h); // тень
    ctx.fillStyle = '#0d0b14'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = sel ? '#ffd84f' : '#3a3050'; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    const gr = ctx.createLinearGradient(x, 0, x + w, 0);
    if (sel) { gr.addColorStop(0, '#4a3418'); gr.addColorStop(0.6, '#241a20'); gr.addColorStop(1, '#16101f'); } else { gr.addColorStop(0, '#1e1729'); gr.addColorStop(1, '#120e1b'); }
    ctx.fillStyle = gr; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = sel ? 'rgba(255,244,176,0.22)' : 'rgba(255,255,255,0.06)'; ctx.fillRect(x + 2, y + 2, w - 4, 1); // верхний блик
    if (sel) {
      ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y + 2, w - 4, h - 4); ctx.clip(); // пробегающий косой блик
      const bx = x - 12 + ((t * 0.55) % 1.6) / 1.6 * (w + 28);
      ctx.fillStyle = 'rgba(255,244,176,0.12)';
      for (let k = 0; k < h; k++) ctx.fillRect(Math.round(bx - k * 0.7), y + 2 + k, 5, 1);
      ctx.restore();
      ctx.fillStyle = `rgba(255,216,79,${(0.18 + Math.sin(t * 4) * 0.08).toFixed(3)})`; // мягкое свечение вокруг
      ctx.fillRect(x - 1, y + 1, 1, h - 2); ctx.fillRect(x + w, y + 1, 1, h - 2); ctx.fillRect(x + 1, y - 1, w - 2, 1); ctx.fillRect(x + 1, y + h, w - 2, 1);
    }
    const ix = x + 4, iy = y + Math.round((h - 12) / 2); // иконка в рамке
    ctx.fillStyle = '#0d0b14'; ctx.fillRect(ix, iy, 12, 12);
    ctx.fillStyle = sel ? '#5a4220' : '#241c30'; ctx.fillRect(ix + 1, iy + 1, 10, 10);
    this.titleIcon(ctx, it.id, ix + 2, iy + 2);
    const fs = textWidth(ctx, it.label, 7) > w - 36 ? 6 : 7, tx = ix + 17, ly = it.info ? y + 4 : y + Math.round((h - fs) / 2); // длинная подпись — чуть мельче
    drawText(ctx, it.label, tx, ly, fs, sel ? (it.color || '#fff4b0') : (it.color ? '#5a8a6a' : '#c9c4d6'));
    if (it.info) drawText(ctx, it.info, tx, ly + 10, 4, sel ? '#ffd84f' : '#8a7f9a');
    if (sel && Math.sin(t * 6) > -0.4) arrowR(ctx, x + w - 6, y + Math.floor(h / 2), '#ffd84f');
  },
  drawTitle(ctx) {
    const t = Game.time, px = 14;
    // название: двухтонная заливка, «ФОНАРЬ» изредка вспыхивает
    const g1 = ctx.createLinearGradient(0, 14, 0, 27); g1.addColorStop(0, '#fff4b0'); g1.addColorStop(0.45, '#fff4b0'); g1.addColorStop(0.46, '#ffe68a'); g1.addColorStop(1, '#ffd84f');
    this.titleText(ctx, 'УГАСАЮЩИЙ', px, 14, 13, g1);
    const fl = Math.sin(t * 3) > -0.9, g2 = ctx.createLinearGradient(0, 31, 0, 44);
    g2.addColorStop(0, fl ? '#ffd84f' : '#ff8c5a'); g2.addColorStop(0.5, fl ? '#ffd84f' : '#ff8c5a'); g2.addColorStop(0.51, fl ? '#f0b030' : '#d1603c'); g2.addColorStop(1, fl ? '#e0a030' : '#c04a2a');
    this.titleText(ctx, 'ФОНАРЬ', px, 31, 13, g2);
    drawText(ctx, 'пиксельная RPG о свете и тьме', px, 50, 4, '#c9c4d6');
    // плашка обновления
    const up = 'НОВОГОДНЕЕ ОБНОВЛЕНИЕ ' + GAME_VERSION.split('-')[0], uw = Math.round(textWidth(ctx, up, 4) + 12);
    ctx.fillStyle = '#0d0b14'; ctx.fillRect(px - 1, 57, uw + 2, 10);
    ctx.fillStyle = '#7a3cc9'; ctx.fillRect(px, 58, uw, 8); ctx.fillStyle = 'rgba(26,14,40,0.95)'; ctx.fillRect(px + 1, 59, uw - 2, 6);
    ctx.fillStyle = Math.sin(t * 5) > 0 ? '#fff4b0' : '#c08cff'; ctx.fillRect(px + 3, 61, 2, 2);
    drawText(ctx, up, px + 8, 60, 4, '#c08cff');
    if (this.confirmNew) return this.drawConfirmNew(ctx);
    // кнопки
    const items = this.titleItems();
    const bw = clamp(Math.max(...items.map(it => textWidth(ctx, it.label, 7))) + 36, 132, 150); // не наезжать на героя
    let y = 72;
    items.forEach((it, i) => { const h = it.info ? 23 : 15; this.titleButton(ctx, 'm' + i, i, px - 2, y, bw, h, it, i === this.menuCur, t); y += h + 3; });
    // версия — маленькая плашка справа внизу
    const v = 'v' + GAME_VERSION, vw = Math.round(textWidth(ctx, v, 4) + 8);
    ctx.fillStyle = 'rgba(13,11,20,0.7)'; ctx.fillRect(W - vw - 3, H - 11, vw, 8);
    drawText(ctx, v, W - 7, H - 9, 4, '#8a7f9a', 'right');
    if (this.titleMsgT > 0) { this.titleMsgT -= 1 / 60; ctx.globalAlpha = clamp(this.titleMsgT, 0, 1); drawText(ctx, this.titleMsg, W / 2, 160, 5, this.titleMsgColor || '#ff8c5a', 'center'); ctx.globalAlpha = 1; }
    const ends = Ending.unlocked(), n = Ending.count(); // открытые концовки: значки и счётчик
    if (n > 0) {
      ENDING_IDS.forEach((id, i) => { const x = 6 + i * 8, on = ends[id]; ctx.fillStyle = PAL['0']; ctx.fillRect(x - 1, H - 10, 6, 6); ctx.fillStyle = on ? ENDINGS[id].color : '#2a2238'; ctx.fillRect(x, H - 9, 4, 4); });
      drawText(ctx, `Концовки: ${n}/${ENDING_IDS.length}`, 40, H - 8, 4, '#8a7f9a');
    }
  },
  drawConfirmNew(ctx) {
    const t = Game.time;
    panel(ctx, 10, 70, 152, 84, '#ff8c5a', 'rgba(13,11,20,0.95)');
    drawText(ctx, 'НАЧАТЬ ЗАНОВО?', 86, 76, 7, '#ff8c5a', 'center');
    drawText(ctx, 'Старое сохранение сотрётся,', 86, 89, 4, '#e8e4f0', 'center');
    drawText(ctx, 'как только новая игра сохранится.', 86, 96, 4, '#e8e4f0', 'center');
    this.titleButton(ctx, 'c0', 0, 18, 108, 134, 15, { label: 'Да, новый герой', id: 'yes' }, this.cCur === 0, t);
    this.titleButton(ctx, 'c1', 1, 18, 128, 134, 15, { label: 'Нет', id: 'no' }, this.cCur === 1, t);
  },
  drawControls(ctx) {
    if (TouchUI.enabled) return TouchUI.drawControls(ctx);
    ctx.fillStyle = 'rgba(13,11,20,0.94)'; ctx.fillRect(0, 0, W, H);
    drawText(ctx, 'УПРАВЛЕНИЕ', W / 2, 10, 8, '#fff4b0', 'center');
    const rows = [
      ['WASD / стрелки', 'движение'], ['J / Z', 'удар мечом (сбивает снаряды)'], ['K / X', 'Искра: снаряд, освещает путь'],
      ['L / C', 'Вспышка: оглушает, тени уязвимы'], ['U / V', 'Луч света (награда склепа)'], ['Пробел / Shift', 'рывок с неуязвимостью'], ['E / Enter', 'говорить, открыть, отдых у костра'],
      ['Q / 1 ... 5', 'зелья: лечение, большое, свет, сила, стойкость'], ['6 / R', 'залить масло в фонарь (+60 света)'], ['I / Tab, M', 'инвентарь, карта мира'], ['O', 'настройки (или шестерёнка мышью)'], ['Esc / P', 'пауза'],
    ];
    rows.forEach(([k, v], i) => { drawText(ctx, k, 20, 24 + i * 9, 5, '#ffd84f'); drawText(ctx, v, 104, 24 + i * 9, 5, '#e8e4f0'); });
    drawText(ctx, 'Свет — это обзор, мана и защита. Не дай ему погаснуть.', W / 2, 134, 5, '#c08cff', 'center');
    drawText(ctx, 'Огни сохраняют игру. В лавках Аркхольма есть мечи с суперсилами.', W / 2, 144, 5, '#c08cff', 'center');
    drawText(ctx, '[E] назад', W / 2, 162, 5, '#8a7f9a', 'center');
  },

  // ---------- пауза ----------
  pauseItems() {
    return [
      { label: 'Продолжить', id: 'resume' },
      { label: 'Карта мира', id: 'map' },
      { label: 'Настройки', id: 'settings' },
      { label: 'Управление', id: 'controls' },
      { label: 'Сохранить и выйти в меню', id: 'quit' },
    ];
  },
  updatePause() {
    const items = this.pauseItems();
    this.menuCur = menuNav(this.menuCur, items.length);
    if (tap('pause')) { Game.state = 'play'; return; }
    if (!tap('confirm') && !menuMouse(this, items.length)) return;
    const id = items[this.menuCur].id;
    Sfx.play('confirm');
    if (id === 'resume') Game.state = 'play';
    else if (id === 'map') WorldMap.open();
    else if (id === 'settings') Settings.open();
    else if (id === 'controls') { Game.prevState = 'pause'; Game.state = 'controls'; }
    else if (id === 'quit') { Game.saveGame(); Game.state = 'title'; this.menuCur = 0; FX.reset(); }
  },
  drawPause(ctx) {
    ctx.fillStyle = 'rgba(13,11,20,0.8)'; ctx.fillRect(0, 0, W, H);
    const g = Game, p = g.player;
    panel(ctx, W / 2 - 108, 12, 216, 152, '#ffd84f', 'rgba(13,11,20,0.95)');
    drawText(ctx, 'ПАУЗА', W / 2, 22, 10, '#fff4b0', 'center');
    divider(ctx, W / 2 - 90, 38, 180, '#8a6a2a');
    drawMenu(ctx, this.pauseItems(), this.menuCur, W / 2, 50, 7, 16);
    divider(ctx, W / 2 - 90, 134, 180, '#4a3f5c');
    if (p) drawText(ctx, `Уровень ${p.level} · в игре ${Math.floor(g.playTime / 60)} мин · ${REGIONS[g.region] ? REGIONS[g.region].name : ''}`, W / 2, 142, 4, '#8a7f9a', 'center');
    drawText(ctx, 'Угасающий Фонарь v' + GAME_VERSION, W / 2, 152, 4, '#5a5a6a', 'center');
  },

  // ---------- смерть ----------
  drawDead(ctx) {
    const g = Game;
    ctx.fillStyle = `rgba(20,4,10,${clamp(g.stateT * 0.8, 0, 0.85)})`; ctx.fillRect(0, 0, W, H);
    if (g.stateT < 0.8) return;
    if (g.deathCause === 'cold') drawText(ctx, '{ТЫ ЗАМЁРЗ|ТЫ ЗАМЁРЗЛА}', W / 2, 60, 10, '#9cd1ff', 'center');
    else drawText(ctx, 'ТВОЙ ФОНАРЬ ПОГАС', W / 2, 60, 10, '#d13c3c', 'center');
    drawText(ctx, 'Потеряно монет: ' + g.lostGold, W / 2, 84, 6, '#ffd84f', 'center');
    if (Math.sin(g.time * 4) > -0.3) drawText(ctx, '[E] Очнуться у последнего костра', W / 2, 112, 6, '#e8e4f0', 'center');
  },
};
