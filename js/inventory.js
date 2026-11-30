'use strict';
// ============================================================
// Инвентарь (4 слота экипировки, сумка, сравнение, фрагменты) и магазины
// ============================================================
const GRID_C = 6, GRID_R = 3;
// маленький замок: дужка и корпус
function drawLock(ctx, x, y) {
  ctx.fillStyle = '#0d0b14'; ctx.fillRect(x - 3, y - 4, 7, 9);
  ctx.fillStyle = '#c9822a'; ctx.fillRect(x - 1, y - 3, 3, 1); ctx.fillRect(x - 2, y - 2, 1, 2); ctx.fillRect(x + 2, y - 2, 1, 2);
  ctx.fillStyle = '#ffd84f'; ctx.fillRect(x - 2, y, 5, 4); ctx.fillStyle = '#0d0b14'; ctx.fillRect(x, y + 1, 1, 2);
}

function itemSlotBox(ctx, x, y, item, sel, size = 18) {
  panel(ctx, x, y, size, size, sel ? '#fff4b0' : item ? RAR[item.rarity].color : '#2a2238', sel ? 'rgba(58,48,80,0.98)' : 'rgba(20,16,32,0.95)');
  if (sel) { ctx.fillStyle = 'rgba(255,244,176,0.08)'; ctx.fillRect(x + 2, y + 2, size - 4, size - 4); diamond(ctx, x + size - 3, y + 2, '#fff4b0'); }
  if (item && RARITY.findIndex(r => r.id === item.rarity) >= 3) { ctx.fillStyle = RAR[item.rarity].color; ctx.globalAlpha = 0.12 + Math.sin(Game.time * 3) * 0.05; ctx.fillRect(x + 2, y + 2, size - 4, size - 4); ctx.globalAlpha = 1; } // эпик и легенда мерцают
  if (!item) return;
  if (size >= 18) icon(ctx, itemIcon(item), x + Math.floor((size - 16) / 2), y + Math.floor((size - 16) / 2), 2); else icon(ctx, itemIcon(item), x + Math.floor((size - 8) / 2), y + Math.floor((size - 8) / 2));
  if (item.up) drawText(ctx, '+' + item.up, x + size - 1.5, y + size - 6, 4, '#ffd84f', 'right');
}
function mainStatDiff(item, other) {
  const main = upgradedMods(item)[0].stat;
  const v = it => (it ? upgradedMods(it).filter(m => m.stat === main).reduce((a, m) => a + m.value, 0) : 0);
  return { stat: main, diff: Math.round((v(item) - v(other)) * 100) / 100 };
}
function drawItemInfo(ctx, item, x, y, w, compareTo, priceLabel, maxY = 999) {
  if (!item) { drawText(ctx, 'Пусто', x, y, 5, '#5a5a6a'); return; }
  if (item.slot === 'consumable') { // зелье из Мира Слизней: пьётся прямо из сумки
    let yy = y;
    for (const l of wrapText(ctx, item.name, w, 6)) { drawText(ctx, l, x, yy, 6, RAR[item.rarity].color); yy += 8; }
    drawText(ctx, 'Зелье · выпить [E] из сумки', x, yy + 1, 4, '#8a7f9a'); yy += 9;
    for (const l of wrapText(ctx, (SL_DRINK[item.use] || {}).text || '', w, 5)) { drawText(ctx, l, x, yy, 5, '#8fd14f'); yy += 7; }
    if (priceLabel) drawText(ctx, priceLabel, x, yy + 3, 5, '#ffd84f');
    return;
  }
  if (item.relic === 'emerald') { // Изумрудная Капля: ключ к Миру Слизней (js/emerald.js)
    let yy = y;
    for (const l of wrapText(ctx, item.name, w, 6)) { drawText(ctx, l, x, yy, 6, RAR[item.rarity].color); yy += 8; }
    drawText(ctx, 'Реликвия · сплавлена Ефимом', x, yy + 1, 4, '#8a7f9a'); yy += 9;
    for (const l of wrapText(ctx, 'Вставь Каплю в Часы Безвременья — откроется разлом в Мир Слизней.', w, 4)) { drawText(ctx, l, x, yy, 4, '#8fd14f'); yy += 6; }
    const clock = Game.player.inventory.some(i => i.relic === 'clock');
    drawText(ctx, clock ? '[E] Вставить в часы' : 'Нужны Часы Безвременья', x, yy + 1, 4, clock ? '#fff4b0' : '#ff8c5a');
    return;
  }
  if (item.relic === 'clock' && Game.flags.clockBroken) { // сломанные часы: память о Мире Слизней
    let yy = y;
    for (const l of wrapText(ctx, item.name, w, 6)) { drawText(ctx, l, x, yy, 6, '#8a7f9a'); yy += 8; }
    drawText(ctx, 'Реликвия · сломаны', x, yy + 1, 4, '#8a7f9a'); yy += 9;
    for (const l of wrapText(ctx, 'Треснули, когда вернули тебя домой из Мира Слизней. Стрелки замерли: дату не перевести, время не повернуть.', w, 4)) { drawText(ctx, l, x, yy, 4, '#c9c4d6'); yy += 6; }
    drawText(ctx, 'В корпусе тускло светится Изумрудная Капля', x, yy + 1, 4, '#3c8a3f');
    return;
  }
  if (item.relic) { // Часы Безвременья: без характеристик, зато с датой мира
    let yy = y;
    for (const l of wrapText(ctx, item.name, w, 6)) { drawText(ctx, l, x, yy, 6, RAR[item.rarity].color); yy += 8; }
    drawText(ctx, 'Реликвия · из Сердца Часов', x, yy + 1, 4, '#8a7f9a'); yy += 9;
    for (const l of wrapText(ctx, 'Переводят дату мира и возвращают к отмеченному мигу.', w, 4)) { drawText(ctx, l, x, yy, 4, '#9cd1ff'); yy += 6; }
    drawText(ctx, 'Сейчас: ' + dateText(gameDate()), x, yy + 1, 4, '#fff4b0');
    const spent = TimeShift.spent() || TimeShift.left() <= 0;
    drawText(ctx, spent ? 'Возвраты исчерпаны' : 'Возвратов: ' + TimeShift.left() + ' из ' + TimeShift.max(), x, yy + 8, 4, spent ? '#ff5a5a' : '#c08cff');
    if (Game.flags.emerald && Game.flags.emerald.set) drawText(ctx, 'В корпусе — Изумрудная Капля', x, yy + 15, 4, '#8fd14f');
    return;
  }
  const r = RAR[item.rarity], lines = wrapText(ctx, itemName(item), w, 6), mods = upgradedMods(item);
  const extra = s => wrapText(ctx, s, w, 4).length * 6 + 2;
  const tall = lines.length * 8 + 9 + mods.length * 8 + (item.warm ? extra('★ Тепло: холод Вечной Зимы слабее на 35%') : 0) + (item.power ? extra('★ ' + POWERS[item.power].name + ': ' + POWERS[item.power].desc) : 0) + (compareTo !== undefined ? 8 : 0) + (priceLabel ? 8 : 0);
  const tight = y + tall > maxY, step = tight ? 7 : 8; // не влезает в карточку — строки плотнее
  lines.forEach((l, i) => drawText(ctx, l, x, y + i * 8, 6, r.color));
  let yy = y + lines.length * 8 + 1;
  drawText(ctx, `${r.name} · ${SLOT_NAMES[item.slot]} · ур. ${item.ilvl}`, x, yy, 4, '#8a7f9a'); yy += tight ? 7 : 8;
  for (const m of mods) { drawText(ctx, modText(m), x, yy, 5, '#e8e4f0'); yy += step; }
  if (item.warm) { for (const l of wrapText(ctx, '★ Тепло: холод Вечной Зимы слабее на ' + Math.round(item.warm * 100) + '%', w, 4)) { drawText(ctx, l, x, yy, 4, '#9cd1ff'); yy += 6; } yy += tight ? 1 : 2; }
  if (item.power) { const P = POWERS[item.power]; for (const l of wrapText(ctx, '★ ' + P.name + ': ' + P.desc, w, 4)) { drawText(ctx, l, x, yy, 4, P.color); yy += 6; } yy += tight ? 1 : 2; }
  if (compareTo !== undefined && compareTo !== item) {
    const { stat, diff } = mainStatDiff(item, compareTo);
    if (diff !== 0) drawText(ctx, `${diff > 0 ? '▲ +' : '▼ '}${PCT_STATS.has(stat) ? Math.round(diff * 100) + '%' : diff} ${STAT_NAMES[stat]} к надетому`, x, yy, 4, diff > 0 ? '#8fd14f' : '#ff5a5a');
    yy += 8;
  }
  if (priceLabel) drawText(ctx, priceLabel, x, yy, 5, '#ffd84f');
}

const Inventory = {
  cur: { c: 1, r: 0 },
  open() { Game.state = 'inventory'; this.cur = { c: 1, r: 0 }; Sfx.play('select'); },
  selected() {
    const p = Game.player;
    if (this.cur.c === 0) return { where: 'equip', slot: SLOT_LIST[this.cur.r], item: p.equipped[SLOT_LIST[this.cur.r]] };
    const idx = this.cur.r * GRID_C + (this.cur.c - 1);
    return { where: 'bag', idx, item: p.inventory[idx] };
  },
  update() {
    const p = Game.player;
    if (tap('inv') || tap('back')) { Game.state = 'play'; return; }
    const c = this.cur, rows = () => (c.c === 0 ? SLOT_LIST.length : GRID_R);
    if (tap('left')) { c.c = (c.c + GRID_C) % (GRID_C + 1); c.r = Math.min(c.r, rows() - 1); Sfx.play('select'); }
    if (tap('right')) { c.c = (c.c + 1) % (GRID_C + 1); c.r = Math.min(c.r, rows() - 1); Sfx.play('select'); }
    if (tap('up')) { c.r = (c.r + rows() - 1) % rows(); Sfx.play('select'); }
    if (tap('down')) { c.r = (c.r + 1) % rows(); Sfx.play('select'); }
    const z = clickedZone();
    if (z === 'invclose') { Game.state = 'play'; Sfx.play('select'); return; }
    let act = Input.hit(['KeyE', 'Enter', 'Space']) || z === 'invact';
    if (z && z.startsWith('inv:')) { const [, cc, rr] = z.split(':'); const same = +cc === c.c && +rr === c.r; c.c = +cc; c.r = +rr; act = same; Sfx.play('select'); }
    const sel = this.selected();
    if (act) {
      if (!sel.item) return Sfx.play('deny');
      if (sel.where === 'bag' && sel.item.relic === 'emerald') return Emerald.combine(sel.item); // Капля + Часы = разлом к слизням
      if (sel.where === 'bag' && sel.item.relic) return ClockUI.open('inventory'); // часы не надеваются, а заводятся
      if (sel.where === 'bag' && sel.item.slot === 'consumable') return SlimeWorld.drink(sel.item); // зелье из слизи — выпить
      if (sel.where === 'bag') { p.equip(sel.item); Sfx.play('confirm'); }
      else if (p.unequip(sel.slot)) Sfx.play('confirm'); else p.deny('Сумка полна');
    }
    if ((tap('drop') || z === 'invdrop') && sel.where === 'bag' && sel.item) { if (sel.item.relic) p.deny(sel.item.relic === 'emerald' ? 'Каплю нельзя выбросить' : 'Часы нельзя выбросить'); else this.drop(sel); }
  },
  // выбросить: вещь падает к ногам и лежит, пока её не подберут (подобрать — отойти и вернуться)
  drop(sel) {
    const p = Game.player, a = { down: Math.PI / 2, up: -Math.PI / 2, left: Math.PI, right: 0 }[p.dir] ?? Math.PI / 2;
    p.inventory.splice(sel.idx, 1);
    dropPickup('item', p.x, p.y - 2, { item: sel.item, waitLeave: true, vx: Math.cos(a) * 45, vy: Math.sin(a) * 45, vz: 80 });
    Game.toast('Выброшено: ' + itemName(sel.item) + ' — лежит у ног', '#8a7f9a'); Sfx.play('door');
    FX.burst(p.x, p.y - 6, 6, [RAR[sel.item.rarity].color, '#e8e4f0'], 40, 0.3);
  },
  draw(ctx) {
    const p = Game.player, s = p.stats, t = Game.time, T = TouchUI.enabled, sel = this.selected();
    ctx.fillStyle = 'rgba(7,5,12,0.72)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, 4, 4, W - 8, H - 8, '#ffd84f', 'rgba(13,11,20,0.96)');
    drawText(ctx, 'СУМКА ГЕРОЯ', 12, 10, 7, '#fff4b0');
    drawMatsLine(ctx, W - 12, 11, true);
    divider(ctx, 10, 21, W - 20, '#8a6a2a');
    // кукла героя: снаряжение вокруг, фонарь в руке светится
    panel(ctx, 9, 25, 142, 74, '#4a3f5c', 'rgba(20,16,32,0.96)');
    const hx = 80, hy = 90;
    ctx.fillStyle = 'rgba(255,216,79,0.05)'; pixelCircle(ctx, hx, hy - 17, 24); pixelCircle(ctx, hx, hy - 17, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(hx - 11, hy - 1, 22, 2);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(SPR.heroLooks[p.look()].down[0].img, hx - 16, hy - 32 + (Math.sin(t * 2.5) > 0.6 ? -1 : 0), 32, 32);
    const fr = p.equipped.lantern && HD.held[heldVariant(p.equipped.lantern)];
    if (fr) ctx.drawImage(fr[p.light > 0 ? Math.floor(t * 9) & 3 : 4].img, hx + 9, hy - 16, 10, 16);
    const pos = { weapon: [15, 29], armor: [15, 63], lantern: [123, 29], amulet: [123, 63] };
    const ghost = { weapon: 'sw_common', armor: 'ar_common', lantern: 'ln_common', amulet: 'am_common' };
    SLOT_LIST.forEach((slot, i) => {
      const [x, y] = pos[slot], it = p.equipped[slot], sc = this.cur.c === 0 && this.cur.r === i;
      zone(`inv:0:${i}`, x, y, 22, 22);
      itemSlotBox(ctx, x, y, it, sc, 22);
      if (!it) { ctx.globalAlpha = 0.18; icon(ctx, ghost[slot], x + 3, y + 3, 2); ctx.globalAlpha = 1; }
      drawText(ctx, SLOT_NAMES[slot], x + 11, y + 24, 4, sc ? '#fff4b0' : '#8a7f9a', 'center');
    });
    if (p.skills && p.skills.length) { // изученные навыки — над головой героя
      const n = p.skills.length, x0 = Math.round(80 - (n * 18 - 2) / 2);
      p.skills.forEach((id, i) => { if (SKILLS[id]) icon(ctx, SKILLS[id].icon, x0 + i * 18, 27, 2); });
    }
    // характеристики в две колонки
    panel(ctx, 9, 102, 142, 66, '#4a3f5c', 'rgba(20,16,32,0.96)');
    const st = [
      ['HP', `${Math.ceil(p.hp)}/${s.maxHp}`, '#ff5a5a'], ['Атака', Math.round(p.effAtk()), '#ff8c5a'], ['Защита', s.def, '#9cd1ff'], ['Свет', `${Math.floor(p.light)}/${s.maxLight}`, '#ffd84f'], ['Фонарь', `ур. ${p.lanternLv || 0}`, '#ffd84f'],
      ['Крит', pct(s.crit), '#fff4b0'], ['Вампиризм', pct(s.lifesteal), '#ff5a5a'], ['Скорость', '+' + pct(s.speed), '#8fd14f'], ['Свет/сек', s.lightRegen.toFixed(1), '#ffd84f'], ['Заклинания', `${p.spellCost('bolt')}/${p.spellCost('flash')}`, '#c08cff'],
    ];
    st.forEach(([k, v, c], i) => {
      const col = i < 5 ? 0 : 1, row = i % 5, x = 14 + col * 70, y = 107 + row * 12;
      ctx.fillStyle = c; ctx.fillRect(x, y + 1, 2, 2);
      drawText(ctx, k, x + 4, y, 4, '#c9c4d6'); drawText(ctx, String(v), x + 64, y, 4, '#fff4b0', 'right');
      if (row < 4) { ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(x, y + 8, 64, 1); }
    });
    // сумка: 6x3 ячеек с крупными иконками
    drawText(ctx, 'Сумка', 160, 25, 5, '#c9c4d6');
    const full = p.inventory.length / BAG_SIZE;
    ctx.fillStyle = '#0d0b14'; ctx.fillRect(193, 26, 62, 4); ctx.fillStyle = '#2a2238'; ctx.fillRect(194, 27, 60, 2);
    ctx.fillStyle = full >= 1 ? '#ff5a5a' : full > 0.75 ? '#ff8c5a' : '#8fd14f'; ctx.fillRect(194, 27, Math.round(60 * full), 2);
    drawText(ctx, `${p.inventory.length}/${BAG_SIZE}`, 259, 25, 4, full >= 1 ? '#ff5a5a' : '#8a7f9a');
    for (let r = 0; r < GRID_R; r++) for (let c = 0; c < GRID_C; c++) {
      const idx = r * GRID_C + c, x = 161 + c * 23, y = 34 + r * 22;
      zone(`inv:${c + 1}:${r}`, x, y, 20, 20);
      itemSlotBox(ctx, x, y, p.inventory[idx], this.cur.c === c + 1 && this.cur.r === r, 20); // чётный размер: иконка 16x16 ровно по центру
    }
    // карточка выбранной вещи
    const it = sel.item;
    panel(ctx, 156, 101, 152, 59, it ? RAR[it.rarity].color : '#4a3f5c', 'rgba(20,16,32,0.96)');
    if (it) {
      itemSlotBox(ctx, 161, 106, it, false, 22);
      drawItemInfo(ctx, it, 186, 105, 117, undefined, null, 157);
      const cmp = sel.where === 'bag' ? p.equipped[it.slot] : undefined;
      if (cmp !== undefined) { // сравнение с надетым — под иконкой, чтобы карточка влезала у любой вещи
        const { stat, diff } = mainStatDiff(it, cmp || null);
        if (diff) {
          drawText(ctx, (diff > 0 ? '▲+' : '▼') + (PCT_STATS.has(stat) ? Math.round(diff * 100) + '%' : diff), 172, 132, 5, diff > 0 ? '#8fd14f' : '#ff5a5a', 'center');
          drawText(ctx, ({ atk: 'атака', def: 'защита', maxHp: 'HP', maxLight: 'свет', lightRegen: 'реген', crit: 'крит', lifesteal: 'вамп.', speed: 'скор.', spellCost: 'закл.' })[stat] || '', 172, 140, 4, '#8a7f9a', 'center'); // коротко: колонка под иконкой узкая
        } else drawText(ctx, '=', 172, 132, 5, '#8a7f9a', 'center');
      }
    }
    else drawText(ctx, sel.where === 'equip' ? 'Слот пуст: надень вещь из сумки' : 'Пустая ячейка', 232, 127, 5, '#5a5a6a', 'center');
    // кнопки
    const k = lbl => (T ? lbl.replace(/^\[.\] /, '') : lbl);
    uiButton(ctx, 'invact', 156, 163, 44, 10, k(sel.where === 'bag' ? (it && it.relic === 'emerald' ? '[E] В часы' : it && it.relic ? '[E] Завести' : it && it.slot === 'consumable' ? '[E] ' + ((SL_DRINK[it.use] || {}).label || 'Выпить') : '[E] Надеть') : '[E] Снять'), '#ffd84f', !!it, 4);
    uiButton(ctx, 'invdrop', 203, 163, 56, 10, k('[X] Выбросить'), '#ff8c5a', sel.where === 'bag' && !!it && !it.relic, 4);
    uiButton(ctx, 'invclose', 262, 163, 46, 10, k('[I] Закрыть'), '#8a7f9a', true, 4);
  },
};

// ---------- магазины: деревенская лавка и Торговец Вечности ----------
// улучшение фонаря: товар считается на лету по текущему уровню
const lanternDesc = lv => `Ур. ${lv}: +${LANTERN_UP.light * lv} к запасу света, свет тратится на ${Math.round(LANTERN_UP.drain * lv * 100)}% медленнее, враги крадут на ${Math.round(LANTERN_UP.resist * lv * 100)}% меньше света.`;
function lanternGood() {
  const lv = Game.player.lanternLv || 0;
  if (lv >= LANTERN_UP.max) return { kind: 'lanternup', maxed: true, name: 'Фонарь: макс.', desc: 'Фонарь улучшен до максимума. ' + lanternDesc(lv), price: 0 };
  const c = LANTERN_UP.cost(lv);
  return { kind: 'lanternup', name: `Фонарь: ур. ${lv + 1}`, desc: `Улучшение фонаря с ур. ${lv} до ${lv + 1}, навсегда. ` + lanternDesc(lv + 1), price: c.gold, mats: Object.keys(c.mats).length ? c.mats : undefined };
}
// навык у наставника: товар считается на лету — изучен или нет
function skillGood(g) {
  const S = SKILLS[g.id];
  return { kind: 'skill', id: g.id, name: S.name, desc: S.desc, icon: S.icon, price: S.price, mats: S.mats, owned: hasSkill(g.id) };
}
// пружина Часов Безвременья у Орвина: +1 возврат за игру, два уровня (3 → 5)
function clockGood() {
  const f = Game.flags, lv = f.clockLevel || 0, has = Game.player.inventory.some(i => i.relic === 'clock');
  if (lv >= 2) return { kind: 'clockup', maxed: true, icon: 'clock', name: 'Пружина часов: макс.', desc: 'Пружина Часов Безвременья подтянута до предела: ' + TimeShift.CAP + ' возвратов за игру.', price: 0 };
  const c = [{ price: 180, mats: { light: 2 } }, { price: 320, mats: { dark: 2 } }][lv];
  const why = !has ? 'Нужны Часы Безвременья' : f.clockBroken ? 'Часы сломаны' : ''; // и после последнего возврата пружина нужна — для пути к Часовой башне
  return { kind: 'clockup', icon: 'clock', name: `Пружина часов: ур. ${lv + 1}`, price: c.price, mats: c.mats, why,
    desc: `Орвин подтянет пружину Часов Безвременья: ещё один возврат во времени за эту игру (станет ${TimeShift.BASE + lv + 1} из ${TimeShift.CAP}). Две пружины открывают в часах путь к Часовой башне.` + (f.rewindsLocked ? ' Возвраты уже исчерпаны, но для башни пружина всё равно нужна.' : '') + (why ? ' ' + why + '.' : '') };
}
const Shop = {
  kind: 'village', tab: 0, cur: 0, lastHover: null,
  open(kind = 'village') { Game.state = 'shop'; this.kind = kind; this.tab = 0; this.cur = 0; Sfx.play('chest'); },
  goods() { return SHOPS[this.kind].goods.filter(g => !g.post || Game.flags.keeper).map(g => (g.kind === 'lanternup' ? lanternGood() : g.kind === 'skill' ? skillGood(g) : g.kind === 'clockup' ? clockGood() : g)); }, // post — вещи Хранителя после концовки
  goodItem(g) { return g.kind === 'item' ? { up: 0, id: g.id, ...FIXED_ITEMS[g.id]() } : null; }, // id — для описания вещи
  goodName(g) { return g.kind === 'item' ? FIXED_ITEMS[g.id]().name : g.kind === 'potion' ? POTIONS[g.type].name : g.name; },
  goodIcon(g) { return g.kind === 'skill' || g.kind === 'clockup' ? g.icon : g.kind === 'item' ? itemIcon(FIXED_ITEMS[g.id]()) : g.kind === 'potion' ? POTIONS[g.type].icon : g.kind === 'mystery' ? 'amulet' : g.kind === 'lanternup' ? 'lantern' : g.kind === 'exchange' ? MATS[Object.keys(g.give)[0]].icon : g.kind; },
  sellPrice(it) { return Math.max(1, Math.floor(it.value * 0.5)); },
  list() { return this.tab === 0 ? this.goods() : Game.player.inventory; },
  canAfford(g) { const p = Game.player; if (p.gold < g.price) return false; for (const k in g.mats || {}) if (p.mats[k] < g.mats[k]) return false; return true; },
  update() {
    const p = Game.player;
    const sz = clickedZone();
    if (tap('back') || tap('inv') || sz === 'shopclose') { Game.state = 'play'; return; }
    if (tap('left') || tap('right') || sz === 'shop:tab') { this.tab = 1 - this.tab; this.cur = 0; Sfx.play('select'); }
    const n = this.list().length;
    if (!n) return;
    this.cur = menuNav(Math.min(this.cur, n - 1), n);
    const hv = menuHovered(); if (hv !== null && hv !== this.lastHover && hv < n) this.cur = hv; this.lastHover = hv;
    const ci = menuClicked();
    if (ci !== null && ci < n) { // на сенсорном экране первое касание выбирает товар, второе — сделка
      const same = ci === this.cur; this.cur = ci;
      if (TouchUI.enabled && !same) { Sfx.play('select'); return; }
    }
    if (!Input.hit(['KeyE', 'Enter', 'Space']) && ci === null && sz !== 'shopdeal') return;
    if (this.tab === 1) {
      const it = p.inventory[this.cur], price = this.sellPrice(it);
      if (it.relic) return p.deny(it.name + ' не продаётся');
      p.inventory.splice(this.cur, 1); p.gold += price; Sfx.play('coin');
      Game.toast(`Продано: ${itemName(it)} (+${price})`, '#ffd84f');
      this.cur = Math.max(0, Math.min(this.cur, p.inventory.length - 1));
      return;
    }
    const g = this.goods()[this.cur];
    if (!originOpen(g.origin)) return p.deny('Сначала побывай: ' + ORIGINS[g.origin].name);
    if (g.maxed) return p.deny(g.kind === 'clockup' ? 'Пружина часов уже на пределе' : 'Фонарь уже улучшен до максимума');
    if (g.why) return p.deny(g.why);
    if (g.owned) return p.deny('Этот навык уже изучен');
    if (!this.canAfford(g)) return p.deny(p.gold < g.price ? 'Не хватает золота' : 'Не хватает фрагментов');
    if ((g.kind === 'item' || g.kind === 'mystery') && p.inventory.length >= BAG_SIZE) return p.deny('Сумка полна');
    p.gold -= g.price; for (const k in g.mats || {}) p.mats[k] -= g.mats[k];
    Sfx.play('coin');
    if (g.kind === 'potion') { p.potions[g.type]++; Game.toast('+1 ' + POTIONS[g.type].name, '#d13c3c'); }
    else if (g.kind === 'lanternup') {
      p.lanternLv = (p.lanternLv || 0) + 1; p.recalc(); p.light = Math.min(p.stats.maxLight, p.light + LANTERN_UP.light);
      Sfx.play('anvil'); Music.duck(-6, 0.4); FX.screenFlash(0.2, '#ffd84f');
      Game.toast(`Фонарь улучшен до ур. ${p.lanternLv}: горит дольше и прочнее`, '#ffd84f');
    }
    else if (g.kind === 'oil') { p.light = Math.min(p.stats.maxLight, p.light + 60); Game.toast('Фонарь заправлен: +60 света', '#ffd84f'); }
    else if (g.kind === 'clockup') {
      Game.flags.clockLevel = (Game.flags.clockLevel || 0) + 1; Sfx.play('anvil'); Sfx.play('clockset'); FX.screenFlash(0.2, '#c08cff');
      for (const snap of [Game.timeMark, Game.timePresent]) { // пружина вне времени: возврат её не снимет, а цена спишется и там
        if (!snap) continue;
        snap.flags.clockLevel = Game.flags.clockLevel; snap.player.gold = Math.max(0, snap.player.gold - g.price);
        for (const k in g.mats || {}) snap.player.mats[k] = Math.max(0, (snap.player.mats[k] || 0) - g.mats[k]);
      }
      Game.toast('Пружина часов подтянута: возвратов за игру — ' + TimeShift.max(), '#c08cff');
    }
    else if (g.kind === 'skill') {
      p.skills.push(g.id); Sfx.play('level'); FX.screenFlash(0.2, '#8fd14f'); Music.duck(-6, 0.5);
      Game.toast('Изучен навык: ' + g.name, '#8fd14f');
    }
    else if (g.kind === 'exchange') { for (const k in g.give) p.mats[k] += g.give[k]; Game.toast(g.name + ': готово', '#c08cff'); Sfx.play('anvil'); }
    else if (g.kind === 'mystery') {
      const it = makeItem(pick(SLOT_LIST), 10, rollRarity(Math.random, 3));
      p.inventory.push(it); Game.toast('Из ларца: ' + it.name + ' (' + RAR[it.rarity].name + ')', RAR[it.rarity].color); Sfx.play('chest');
      if (it.rarity === 'legendary' || it.rarity === 'epic') { FX.screenFlash(0.25, RAR[it.rarity].color); Music.duck(-8, 0.6); }
    } else { const it = fixedItem(g.id); p.inventory.push(it); Game.toast('Куплено: ' + it.name, RAR[it.rarity].color); }
  },
  draw(ctx) {
    const p = Game.player, S = SHOPS[this.kind], T = TouchUI.enabled, t = Game.time;
    ctx.fillStyle = 'rgba(7,5,12,0.72)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, 4, 4, W - 8, H - 8, S.color, 'rgba(13,11,20,0.96)');
    drawText(ctx, S.title, 12, 10, 7, S.color);
    drawMatsLine(ctx, W - (T ? 30 : 12), 11, true);
    if (T) uiButton(ctx, 'shopclose', W - 24, 7, 15, 11, 'X', '#8a7f9a');
    divider(ctx, 10, 21, W - 20, '#4a3f5c');
    // вкладки
    zone('shop:tab', 10, 24, 112, 12);
    ['КУПИТЬ', 'ПРОДАТЬ'].forEach((tb, i) => {
      const x = 10 + i * 57, on = this.tab === i;
      panel(ctx, x, 24, 54, 12, on ? S.color : '#2a2238', on ? 'rgba(58,48,80,0.98)' : 'rgba(20,16,32,0.95)');
      drawText(ctx, tb, x + 27, 27, 5, on ? '#fff4b0' : '#5a5a6a', 'center');
    });
    const list = this.list();
    if (!list.length) drawText(ctx, this.tab ? 'Нечего продать' : 'Товар закончился', 85, 70, 5, '#5a5a6a', 'center');
    // список: строки с крупными иконками
    const rows = 6, start = clamp(this.cur - 2, 0, Math.max(0, list.length - rows));
    list.slice(start, start + rows).forEach((g, k) => {
      const i = start + k, y = 39 + k * 21, sel = i === this.cur;
      let name, price, color = '#e8e4f0', ic, ok = true, sub = '';
      if (this.tab === 0) {
        name = this.goodName(g); price = g.price; ic = this.goodIcon(g); ok = this.canAfford(g);
        const it = this.goodItem(g); if (it) { color = RAR[it.rarity].color; sub = RAR[it.rarity].name + ' · ' + SLOT_NAMES[it.slot]; }
        else if (g.kind === 'potion') sub = POTIONS[g.type].desc; else if (g.kind === 'skill') sub = 'навык навсегда'; else if (g.kind === 'clockup') sub = g.maxed ? 'на пределе' : g.why ? g.why.toLowerCase() : '+1 возврат за игру'; else if (g.mats) sub = 'нужны фрагменты';
        if (!originOpen(g.origin)) { color = '#5a5a6a'; sub = 'откроется: ' + ORIGINS[g.origin].short; }
      } else { name = itemName(g); price = this.sellPrice(g); ic = itemIcon(g); color = RAR[g.rarity].color; sub = g.relic ? SLOT_NAMES.relic : RAR[g.rarity].name + ' · ' + SLOT_NAMES[g.slot]; }
      zone('menu:' + i, 10, y, 150, 20);
      panel(ctx, 10, y, 150, 20, sel ? '#fff4b0' : '#2a2238', sel ? 'rgba(58,48,80,0.98)' : 'rgba(20,16,32,0.92)');
      if (sel) diamond(ctx, 157, y + 3, '#fff4b0');
      const locked = this.tab === 0 && !originOpen(g.origin);
      if (locked) ctx.globalAlpha = 0.3;
      icon(ctx, ic, 13, y + 2, 2);
      ctx.globalAlpha = 1;
      if (locked) drawLock(ctx, 22, y + 9);
      drawText(ctx, name, 32, y + 4, 5, sel && !locked ? '#fff4b0' : color);
      if (sub) drawText(ctx, sub.length > 24 ? sub.slice(0, 23) + '…' : sub, 32, y + 12, 4, locked ? '#8a6a2a' : '#8a7f9a');
      if (locked) { drawText(ctx, '???', 156, y + 12, 5, '#5a5a6a', 'right'); return; }
      if (g.relic) { drawText(ctx, 'не продаётся', 156, y + 12, 4, '#8a7f9a', 'right'); return; }
      if (g.owned) { drawText(ctx, 'изучено', 156, y + 12, 4, '#8fd14f', 'right'); return; }
      if (g.kind === 'clockup' && g.maxed) { drawText(ctx, 'макс.', 156, y + 12, 4, '#8a7f9a', 'right'); return; }
      const ps = String(price) + (g.mats && this.tab === 0 ? '+' : ''), pw = textWidth(ctx, ps, 5);
      drawText(ctx, ps, 156, y + 12, 5, ok ? '#ffd84f' : '#ff5a5a', 'right');
      drawIcon(ctx, 'coin', Math.round(156 - pw - 10), y + 10); // монетка по центру строки с ценой
    });
    if (start > 0) { ctx.fillStyle = '#8a7f9a'; ctx.fillRect(160, 41, 3, 1); ctx.fillRect(161, 40, 1, 1); }
    if (start + rows < list.length) { ctx.fillStyle = '#8a7f9a'; ctx.fillRect(160, 158, 3, 1); ctx.fillRect(161, 159, 1, 1); } // стрелка «ещё ниже» у края списка
    // карточка товара
    const g = list[this.cur];
    panel(ctx, 165, 24, 143, 138, '#4a3f5c', 'rgba(20,16,32,0.96)');
    if (!g) return;
    if (this.tab === 1 || g.kind === 'item') {
      const it = this.tab === 0 ? this.goodItem(g) : g;
      itemSlotBox(ctx, 170, 29, it, false, 24);
      // внизу карточки: описание вещи и откуда она родом (а пока не побывал там — замок и подсказка)
      const open = !g.origin || originOpen(g.origin), O = g.origin && ORIGINS[g.origin], foot = [];
      for (const l of wrapText(ctx, itemDesc(it), 130, 4).slice(0, 3)) foot.push([l, '#c9c4d6']);
      if (this.tab === 0 && O) for (const l of wrapText(ctx, open ? O.lore : 'Мастер сделает эту вещь, когда ты побываешь там, где её создают: ' + O.name + '.', 130, 4)) foot.push([l, open ? '#8a7f9a' : '#ffd84f']);
      const top = 129 - foot.length * 6;
      drawItemInfo(ctx, it, 198, 30, 105, p.equipped[it.slot] || null, this.tab === 0 ? null : 'Продать за ' + this.sellPrice(g), top - 2);
      foot.forEach(([l, c], i) => drawText(ctx, l, 171, top + i * 6, 4, c));
      if (!open) drawLock(ctx, 186, 46);
    } else {
      panel(ctx, 170, 29, 24, 24, '#8a7f9a', 'rgba(26,20,40,0.98)'); icon(ctx, this.goodIcon(g), 174, 33, 2);
      const desc = g.kind === 'potion' ? POTIONS[g.type].desc + `. Клавиша [${POTIONS[g.type].key}]. Есть: ${p.potions[g.type]}` : g.desc;
      wrapText(ctx, this.goodName(g), 105, 6).forEach((l, i) => drawText(ctx, l, 198, 31 + i * 8, 6, '#fff4b0'));
      if (g.kind === 'skill') drawText(ctx, g.owned ? 'изучено' : 'навык · навсегда', 198, 47, 4, g.owned ? '#8fd14f' : '#8a7f9a');
      const dl = wrapText(ctx, desc, 130, 5);
      dl.forEach((l, i) => drawText(ctx, l, 171, 58 + i * 8, 5, '#c9c4d6'));
      if (g.kind === 'potion' && POTIONS[g.type].about) wrapText(ctx, POTIONS[g.type].about, 130, 4).forEach((l, i) => drawText(ctx, l, 171, 62 + dl.length * 8 + i * 6, 4, '#8a7f9a'));
    }
    if (this.tab === 0) { // цена и кнопка сделки
      divider(ctx, 171, 133, 131, '#4a3f5c');
      let x = 171; drawIcon(ctx, 'coin', x, 138); drawText(ctx, String(g.price), x + 11, 139, 5, p.gold >= g.price ? '#ffd84f' : '#ff5a5a'); x += 36;
      for (const mk in g.mats || {}) { icon(ctx, MATS[mk].icon, x, 138); drawText(ctx, `${p.mats[mk]}/${g.mats[mk]}`, x + 10, 139, 5, p.mats[mk] >= g.mats[mk] ? MATS[mk].color : '#ff5a5a'); x += 32; }
      const lockedG = !originOpen(g.origin);
      uiButton(ctx, 'shopdeal', 171, 148, 131, 11, lockedG ? 'Закрыто: ' + ORIGINS[g.origin].short : g.owned ? 'Изучено' : g.why ? g.why : (T ? '' : '[E] ') + (g.maxed ? 'Уже максимум' : 'Купить'), S.color, !lockedG && !g.maxed && !g.owned && !g.why && this.canAfford(g), lockedG || g.why ? 4 : 5);
    } else uiButton(ctx, 'shopdeal', 171, 148, 131, 11, g.relic ? 'Не продаётся' : (T ? '' : '[E] ') + 'Продать за ' + this.sellPrice(g), '#ffd84f', !g.relic);
    if (!T) drawText(ctx, '[A/D] купить/продать · [W/S] выбор · [Esc] выход', 160, 166, 4, '#5a5a6a', 'center');
  },
};
