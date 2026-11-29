'use strict';
// ============================================================
// Данные RPG: формулы, враги, предметы, лут, перки, квесты, диалоги
// Работает и в браузере, и в node (tools/balance.js)
// ============================================================
const DEF_K = 25;          // защита, при которой урон делится пополам
const CRIT_MULT = 1.75;
const MAX_LEVEL = 15;

// Формула с отношением: каждая единица защиты добавляет одинаковую «эффективную HP», неуязвимости не бывает
function calcDamage(atk, def, mult = 1, critChance = 0, rng = Math.random) {
  const crit = rng() < critChance;
  const variance = 0.9 + rng() * 0.2;
  const raw = atk * mult * DEF_K / (DEF_K + Math.max(0, def)) * variance * (crit ? CRIT_MULT : 1);
  return { dmg: Math.max(1, Math.round(raw)), crit };
}
const xpToNext = L => Math.round(25 * Math.pow(L, 1.5) + 10 * L);

// базовые статы героя на уровне L (без экипировки и перков)
function heroBase(L) {
  return { maxHp: 40 + 6 * (L - 1), atk: 8 + (L - 1), def: 2 + (L - 1), maxLight: 100, crit: 0.05, spellCost: 1, lifesteal: 0, lightRegen: 0, speed: 0 };
}

// ---------- враги ----------
const ENEMIES = {
  slime: { name: 'Слизень', sprite: 'slime', hw: 5, hh: 3, r: 6, speed: 42, stats: L => ({ hp: 18 + 8 * (L - 1), atk: 5 + 2 * (L - 1), def: L - 1, xp: 6 + 3 * (L - 1) }), gold: [1, 3], colors: ['#8fd14f', '#3c8a3f', '#e8e4f0'] },
  slimeRed: { name: 'Огнеслизень', sprite: 'slimeRed', hw: 5, hh: 3, r: 6, speed: 50, stats: L => ({ hp: 20 + 9 * (L - 1), atk: 6 + 2 * (L - 1), def: L - 1, xp: 7 + 3 * (L - 1) }), gold: [2, 5], colors: ['#ff8c5a', '#d13c3c', '#ffd84f'] },
  bat: { name: 'Нетопырь', sprite: 'bat', hw: 4, hh: 3, r: 6, speed: 72, fly: true, stats: L => ({ hp: 12 + 6 * (L - 1), atk: 6 + 2 * (L - 1), def: 0, xp: 7 + 3 * (L - 1) }), gold: [1, 4], colors: ['#7a3cc9', '#3a1e5a', '#d13c3c'] },
  skeleton: { name: 'Скелет', sprite: 'skeleton', hw: 5, hh: 3, r: 6, speed: 34, stats: L => ({ hp: 30 + 8 * (L - 1), atk: 8 + 2 * (L - 1), def: 3 + (L - 1), xp: 12 + 4 * (L - 1) }), gold: [3, 7], colors: ['#e8e4f0', '#8a7f9a', '#9a9aaa'] },
  knight: { name: 'Рыцарь-скелет', sprite: 'knight', hw: 6, hh: 4, r: 8, speed: 40, elite: true, stats: L => ({ hp: 90 + 20 * (L - 1), atk: 12 + 3 * (L - 1), def: 6 + L, xp: 40 + 10 * (L - 1) }), gold: [15, 25], colors: ['#d13c3c', '#9a9aaa', '#e8e4f0'] },
  shadow: { name: 'Тень', sprite: 'shadow', hw: 5, hh: 3, r: 7, speed: 30, ghost: true, stats: L => ({ hp: 26 + 8 * (L - 1), atk: 7 + 2 * (L - 1), def: 0, xp: 14 + 4 * (L - 1) }), gold: [2, 6], colors: ['#3a1e5a', '#c08cff', '#2a2238'] },
  voidknight: { name: 'Страж Затмения', sprite: 'voidknight', hw: 6, hh: 4, r: 8, speed: 46, elite: true, ai: 'knight', stats: L => ({ hp: 110 + 22 * (L - 1), atk: 13 + 3 * (L - 1), def: 7 + L, xp: 60 + 12 * (L - 1) }), gold: [20, 35], colors: ['#7a3cc9', '#c08cff', '#4a3f5c'] },
  mage: { name: 'Колдун Пустоты', sprite: 'mage', hw: 5, hh: 3, r: 7, speed: 38, ai: 'mage', stats: L => ({ hp: 40 + 10 * (L - 1), atk: 10 + 2.5 * (L - 1), def: 3 + (L - 1) * 0.5, xp: 30 + 6 * (L - 1) }), gold: [8, 15], colors: ['#c08cff', '#3a1e5a', '#e8e4f0'] },
  wraith: { name: 'Призрак', sprite: 'wraith', hw: 5, hh: 3, r: 7, speed: 40, ghost: true, ai: 'shadow', shadowlike: true, stats: L => ({ hp: 30 + 10 * (L - 1), atk: 9 + 2.5 * (L - 1), def: 2, xp: 22 + 5 * (L - 1) }), gold: [5, 10], colors: ['#9cd1ff', '#8a7f9a', '#e8e4f0'] },
  obelisk: { name: 'Обелиск Тьмы', sprite: 'obelisk', hw: 5, hh: 4, r: 8, speed: 0, ai: 'obelisk', shadowlike: true, stats: L => ({ hp: 160, atk: 20, def: 5, xp: 40 }), gold: [0, 0], colors: ['#3a1e5a', '#c08cff', '#0d0b14'] },
  king: { name: 'Король Затмения', sprite: 'king', hw: 8, hh: 5, r: 12, speed: 50, boss: true, ai: 'king', stats: L => ({ hp: 1700, atk: 30, def: 14, xp: 1500 }), gold: [400, 400], colors: ['#c08cff', '#ffd84f', '#0d0b14', '#7a3cc9'] },
  wisp: { name: 'Блуждающий огонёк', sprite: 'wisp', hw: 3, hh: 3, r: 6, speed: 62, ghost: true, fly: true, ai: 'grave', stats: L => ({ hp: 14 + 5 * (L - 1), atk: 4 + 1.5 * (L - 1), def: 0, xp: 10 + 3 * (L - 1) }), gold: [1, 3], colors: ['#9cd1ff', '#e8e4f0', '#6fa8ff'] },
  ghoul: { name: 'Упырь', sprite: 'ghoul', hw: 5, hh: 3, r: 6, speed: 58, ai: 'grave', stats: L => ({ hp: 34 + 9 * (L - 1), atk: 9 + 2.2 * (L - 1), def: 2 + (L - 1) * 0.7, xp: 14 + 4 * (L - 1) }), gold: [2, 6], colors: ['#8fd14f', '#5a5a6a', '#3c8a3f'] },
  banshee: { name: 'Плакальщица', sprite: 'banshee', hw: 5, hh: 3, r: 7, speed: 30, ghost: true, ai: 'grave', stats: L => ({ hp: 40 + 10 * (L - 1), atk: 10 + 2 * (L - 1), def: 1, xp: 20 + 5 * (L - 1) }), gold: [4, 9], colors: ['#e8e4f0', '#9cd1ff', '#8a7f9a'] },
  necro: { name: 'Некромант Свечей', sprite: 'necro', hw: 6, hh: 4, r: 9, speed: 0, boss: true, ai: 'necro', stats: L => ({ hp: 650, atk: 18, def: 6, xp: 400 }), gold: [120, 120], colors: ['#c08cff', '#3a1e5a', '#e8e4f0', '#ffd84f'] },
  hound: { name: 'Бледный ползун', sprite: 'hound', hw: 6, hh: 3, r: 7, speed: 88, ai: 'brooms', stats: L => ({ hp: 30 + 9 * (L - 1), atk: 9 + 2.2 * (L - 1), def: 1 + (L - 1) * 0.5, xp: 20 + 5 * (L - 1) }), gold: [3, 8], colors: ['#d8d0c0', '#8a8278', '#e8e2d6'] },
  smiler: { name: 'Улыбка', sprite: 'smiler', hw: 5, hh: 3, r: 7, speed: 46, ghost: true, shadowlike: true, ai: 'brooms', stats: L => ({ hp: 28 + 8 * (L - 1), atk: 10 + 2 * (L - 1), def: 0, xp: 24 + 5 * (L - 1) }), gold: [2, 6], colors: ['#ffffff', '#0d0b14', '#d6c46a'] },
  rift: { name: 'Тварь из Разлома', sprite: 'rift', hw: 7, hh: 4, r: 10, speed: 64, boss: true, ai: 'rift', stats: L => ({ hp: 230, atk: 7, def: 2, xp: 120 }), gold: [40, 40], colors: ['#3a1e5a', '#c08cff', '#e8e4f0', '#0d0b14'] },
  treant: { name: 'Гнилой Древень', sprite: 'treant', hw: 10, hh: 6, r: 14, speed: 0, boss: true, ai: 'treant', stats: L => ({ hp: 480, atk: 11, def: 4, xp: 220 }), gold: [70, 70], colors: ['#3c8a3f', '#5a3f2a', '#7a3cc9', '#8fd14f'] },
  boss: { name: 'Пожиратель Света', sprite: 'boss', hw: 14, hh: 8, r: 17, speed: 18, ghost: false, boss: true, stats: L => ({ hp: 1000, atk: 16, def: 8, xp: 500 }), gold: [150, 150], colors: ['#7a3cc9', '#c08cff', '#0d0b14', '#fff4b0'] },
};

// ---------- предметы ----------
const RARITY = [
  { id: 'common', name: 'Обычный', color: '#e8e4f0', w: 60, extra: 0, mult: 1.0, value: 1 },
  { id: 'uncommon', name: 'Необычный', color: '#8fd14f', w: 25, extra: 0, mult: 1.35, value: 1.6 },
  { id: 'rare', name: 'Редкий', color: '#6fa8ff', w: 10, extra: 1, mult: 1.6, value: 2.5 },
  { id: 'epic', name: 'Эпический', color: '#c08cff', w: 4, extra: 1, mult: 2.0, value: 4 },
  { id: 'legendary', name: 'Легендарный', color: '#ff8c5a', w: 1, extra: 2, mult: 2.5, value: 7 },
];
const RAR = Object.fromEntries(RARITY.map(r => [r.id, r]));
const STAT_NAMES = { maxHp: 'Макс. HP', atk: 'Атака', def: 'Защита', maxLight: 'Макс. свет', crit: 'Крит', spellCost: 'Цена закл.', lifesteal: 'Вампиризм', lightRegen: 'Свет/сек', speed: 'Скорость' };
const AFFIX = { maxHp: 'жизни', atk: 'силы', def: 'стойкости', maxLight: 'рассвета', crit: 'ярости', spellCost: 'мудрости', lifesteal: 'крови', lightRegen: 'сияния', speed: 'ветра' };
const BASE_NAMES = {
  weapon: ['Меч', 'Клинок', 'Рунный клинок'],
  armor: ['Куртка', 'Кольчуга', 'Латы'],
  lantern: ['Фонарь', 'Светильник', 'Звёздный фонарь'],
  amulet: ['Амулет', 'Талисман', 'Реликвия'],
};
const SLOT_ICON = { weapon: 'weapon', armor: 'armor', lantern: 'lantern', amulet: 'amulet' };
const SLOT_NAMES = { weapon: 'Оружие', armor: 'Броня', lantern: 'Фонарь', amulet: 'Амулет', relic: 'Реликвия' };
const SLOT_LIST = ['weapon', 'armor', 'lantern', 'amulet'];
const PCT_STATS = new Set(['crit', 'lifesteal', 'speed']);

function rollMod(stat, ilvl, mult, rng) {
  const v = {
    atk: () => ({ kind: 'flat', value: Math.max(1, Math.round((1 + ilvl * 0.8) * mult * (0.85 + rng() * 0.3))) }),
    def: () => ({ kind: 'flat', value: Math.max(1, Math.round((1 + ilvl * 0.6) * mult * (0.85 + rng() * 0.3))) }),
    maxHp: () => ({ kind: 'flat', value: Math.round((4 + ilvl * 2) * mult * (0.85 + rng() * 0.3)) }),
    maxLight: () => ({ kind: 'flat', value: Math.round((8 + ilvl * 3) * mult * (0.85 + rng() * 0.3)) }),
    crit: () => ({ kind: 'flat', value: Math.round(2 * mult + rng() * 2) / 100 }),
    spellCost: () => ({ kind: 'pct', value: -Math.round(4 * mult + rng() * 3) / 100 }),
    lifesteal: () => ({ kind: 'flat', value: Math.round(2 + mult * 1.5 + rng() * 2) / 100 }),
    lightRegen: () => ({ kind: 'flat', value: Math.round((0.4 + ilvl * 0.12) * mult * 10) / 10 }),
    speed: () => ({ kind: 'flat', value: Math.round(3 + mult * 2 + rng() * 2) / 100 }),
  }[stat]();
  return { stat, ...v };
}
// веса 60/25/10/4/1; luck > 1 сдвигает шансы к редким (элита, босс)
function rollRarity(rng = Math.random, luck = 1) {
  const ws = RARITY.map((r, i) => r.w * Math.pow(luck, i));
  let x = rng() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < RARITY.length; i++) { x -= ws[i]; if (x < 0) return RARITY[i]; }
  return RARITY[0];
}
function makeItem(slot, ilvl, rarity, rng = Math.random) {
  const main = { weapon: 'atk', armor: 'def', lantern: 'maxLight', amulet: ['crit', 'lifesteal', 'lightRegen', 'speed'][Math.floor(rng() * 4)] }[slot];
  const pool = { weapon: ['crit', 'maxHp', 'maxLight', 'lifesteal'], armor: ['maxHp', 'maxLight', 'crit', 'speed'], lantern: ['spellCost', 'crit', 'maxHp', 'lightRegen'], amulet: ['maxHp', 'crit', 'lifesteal', 'lightRegen', 'speed'].filter(x => x !== main) }[slot].slice();
  const mods = [rollMod(main, ilvl, rarity.mult, rng)];
  for (let i = 0; i < rarity.extra && pool.length; i++) mods.push(rollMod(pool.splice(Math.floor(rng() * pool.length), 1)[0], ilvl, rarity.mult, rng));
  const tier = ilvl < 3 ? 0 : ilvl < 6 ? 1 : 2;
  const name = BASE_NAMES[slot][tier] + (mods[1] ? ' ' + AFFIX[mods[1].stat] : slot === 'amulet' ? ' ' + AFFIX[main] : '');
  return { uid: uid(), slot, name, rarity: rarity.id, ilvl, mods, up: 0, value: Math.round((10 + ilvl * 6) * rarity.value) };
}
const FIXED_ITEMS = {
  old_sword: () => ({ slot: 'weapon', name: 'Старый меч', rarity: 'common', ilvl: 1, mods: [{ stat: 'atk', kind: 'flat', value: 1 }], value: 4 }),
  old_lantern: () => ({ slot: 'lantern', name: 'Старый фонарь', rarity: 'common', ilvl: 1, mods: [{ stat: 'maxLight', kind: 'flat', value: 0 }], value: 2 }),
  leather_armor: () => ({ slot: 'armor', name: 'Кожаная куртка', rarity: 'common', ilvl: 2, mods: [{ stat: 'def', kind: 'flat', value: 2 }, { stat: 'maxHp', kind: 'flat', value: 5 }], value: 30 }),
  steel_sword: () => ({ slot: 'weapon', name: 'Стальной меч', rarity: 'uncommon', ilvl: 3, mods: [{ stat: 'atk', kind: 'flat', value: 4 }], value: 60 }),
  chain_mail: () => ({ slot: 'armor', name: 'Кольчуга', rarity: 'uncommon', ilvl: 4, mods: [{ stat: 'def', kind: 'flat', value: 4 }, { stat: 'maxHp', kind: 'flat', value: 10 }], value: 100 }),
  hunter_blade: () => ({ slot: 'weapon', name: 'Клинок охотника', rarity: 'rare', ilvl: 4, mods: [{ stat: 'atk', kind: 'flat', value: 5 }, { stat: 'crit', kind: 'flat', value: 0.05 }], value: 90 }),
  elder_lantern: () => ({ slot: 'lantern', name: 'Фонарь Старейшины', rarity: 'epic', ilvl: 6, mods: [{ stat: 'maxLight', kind: 'flat', value: 40 }, { stat: 'spellCost', kind: 'pct', value: -0.1 }], value: 160 }),
  bone_amulet: () => ({ slot: 'amulet', name: 'Костяной оберег', rarity: 'common', ilvl: 2, mods: [{ stat: 'crit', kind: 'flat', value: 0.03 }], value: 40 }),
  blood_amulet: () => ({ slot: 'amulet', name: 'Кровавый клык', rarity: 'rare', ilvl: 5, mods: [{ stat: 'lifesteal', kind: 'flat', value: 0.05 }, { stat: 'maxHp', kind: 'flat', value: 15 }], value: 140 }),
  smith_mark: () => ({ slot: 'amulet', name: 'Знак Кузнеца', rarity: 'epic', ilvl: 7, mods: [{ stat: 'lightRegen', kind: 'flat', value: 1.5 }, { stat: 'crit', kind: 'flat', value: 0.06 }], value: 200 }),
  devourer_heart: () => ({ slot: 'lantern', name: 'Сердце Пожирателя', rarity: 'legendary', ilvl: 8, mods: [{ stat: 'maxLight', kind: 'flat', value: 60 }, { stat: 'spellCost', kind: 'pct', value: -0.15 }, { stat: 'lightRegen', kind: 'flat', value: 1 }], value: 300 }),
  dawn_blade: () => ({ slot: 'weapon', name: 'Клинок Рассвета', rarity: 'legendary', ilvl: 10, power: 'light', mods: [{ stat: 'atk', kind: 'flat', value: 14 }, { stat: 'lifesteal', kind: 'flat', value: 0.06 }, { stat: 'maxLight', kind: 'flat', value: 30 }], value: 420 }),
  eclipse_plate: () => ({ slot: 'armor', name: 'Латы Затмения', rarity: 'epic', ilvl: 10, mods: [{ stat: 'def', kind: 'flat', value: 12 }, { stat: 'maxHp', kind: 'flat', value: 40 }, { stat: 'speed', kind: 'flat', value: 0.05 }], value: 330 }),
  eternity_eye: () => ({ slot: 'amulet', name: 'Око Вечности', rarity: 'legendary', ilvl: 10, mods: [{ stat: 'lightRegen', kind: 'flat', value: 2 }, { stat: 'crit', kind: 'flat', value: 0.1 }, { stat: 'lifesteal', kind: 'flat', value: 0.04 }], value: 380 }),
  knight_sword: () => ({ slot: 'weapon', name: 'Рыцарский меч', rarity: 'rare', ilvl: 4, mods: [{ stat: 'atk', kind: 'flat', value: 6 }, { stat: 'crit', kind: 'flat', value: 0.04 }], value: 120 }),
  rune_sword: () => ({ slot: 'weapon', name: 'Рунный меч', rarity: 'rare', ilvl: 6, mods: [{ stat: 'atk', kind: 'flat', value: 9 }, { stat: 'maxLight', kind: 'flat', value: 15 }], value: 200 }),
  royal_sword: () => ({ slot: 'weapon', name: 'Королевский клинок', rarity: 'epic', ilvl: 8, mods: [{ stat: 'atk', kind: 'flat', value: 12 }, { stat: 'crit', kind: 'flat', value: 0.08 }], value: 320 }),
  void_blade: () => ({ slot: 'weapon', name: 'Клинок Пустоты', rarity: 'rare', ilvl: 3, power: 'void', mods: [{ stat: 'atk', kind: 'flat', value: 4 }], value: 150 }),
  fire_blade: () => ({ slot: 'weapon', name: 'Пламенный клинок', rarity: 'epic', ilvl: 5, power: 'fire', mods: [{ stat: 'atk', kind: 'flat', value: 7 }], value: 260 }),
  frost_blade: () => ({ slot: 'weapon', name: 'Морозный клинок', rarity: 'epic', ilvl: 5, power: 'frost', mods: [{ stat: 'atk', kind: 'flat', value: 7 }, { stat: 'def', kind: 'flat', value: 2 }], value: 260 }),
  storm_blade: () => ({ slot: 'weapon', name: 'Громовой клинок', rarity: 'epic', ilvl: 5, power: 'storm', mods: [{ stat: 'atk', kind: 'flat', value: 8 }, { stat: 'crit', kind: 'flat', value: 0.05 }], value: 280 }),
  blood_blade: () => ({ slot: 'weapon', name: 'Кровавый клинок', rarity: 'epic', ilvl: 7, power: 'blood', mods: [{ stat: 'atk', kind: 'flat', value: 10 }, { stat: 'lifesteal', kind: 'flat', value: 0.08 }], value: 340 }),
  knight_plate: () => ({ slot: 'armor', name: 'Рыцарские латы', rarity: 'rare', ilvl: 6, mods: [{ stat: 'def', kind: 'flat', value: 7 }, { stat: 'maxHp', kind: 'flat', value: 25 }], value: 200 }),
  dragon_scale: () => ({ slot: 'armor', name: 'Чешуя дракона', rarity: 'legendary', ilvl: 11, mods: [{ stat: 'def', kind: 'flat', value: 15 }, { stat: 'maxHp', kind: 'flat', value: 60 }, { stat: 'speed', kind: 'flat', value: 0.06 }], value: 480 }),
  time_clock: () => ({ slot: 'relic', relic: 'clock', name: 'Часы Безвременья', rarity: 'legendary', ilvl: 1, icon: 'clock', mods: [], value: 0 }), // переводят дату мира (js/clockwork.js)
  backrooms_tag: () => ({ slot: 'amulet', name: 'Бирка Закулисья', rarity: 'legendary', ilvl: 6, mods: [{ stat: 'speed', kind: 'flat', value: 0.08 }, { stat: 'crit', kind: 'flat', value: 0.06 }, { stat: 'lightRegen', kind: 'flat', value: 1 }], value: 300 }),
  vigil_candle: () => ({ slot: 'lantern', name: 'Свеча Вечного Бдения', rarity: 'epic', ilvl: 7, mods: [{ stat: 'maxLight', kind: 'flat', value: 35 }, { stat: 'lightRegen', kind: 'flat', value: 1.2 }, { stat: 'spellCost', kind: 'pct', value: -0.08 }], value: 220 }),
  // вещи Хранителя: появляются в лавках после концовки «Хранитель Фонаря»
  // вещи, созданные в особых местах: в лавке появляются, когда герой там побывает (origin у товара)
  bone_blade: () => ({ slot: 'weapon', name: 'Костяной клинок', rarity: 'epic', ilvl: 6, icon: 'sw_bone', mods: [{ stat: 'atk', kind: 'flat', value: 9 }, { stat: 'lifesteal', kind: 'flat', value: 0.05 }], value: 300 }),
  shadow_blade: () => ({ slot: 'weapon', name: 'Клинок Затмения', rarity: 'epic', ilvl: 9, power: 'void', mods: [{ stat: 'atk', kind: 'flat', value: 12 }, { stat: 'crit', kind: 'flat', value: 0.05 }], value: 420 }),
  frost_mail: () => ({ slot: 'armor', name: 'Ледяная кираса', rarity: 'epic', ilvl: 7, icon: 'ar_frost', warm: 0.35, mods: [{ stat: 'def', kind: 'flat', value: 8 }, { stat: 'maxHp', kind: 'flat', value: 30 }], value: 360 }),
  grave_shroud: () => ({ slot: 'armor', name: 'Саван Склепа', rarity: 'rare', ilvl: 6, icon: 'ar_grave', mods: [{ stat: 'def', kind: 'flat', value: 6 }, { stat: 'maxHp', kind: 'flat', value: 20 }, { stat: 'lifesteal', kind: 'flat', value: 0.03 }], value: 260 }),
  keeper_blade: () => ({ slot: 'weapon', name: 'Клинок Хранителя', rarity: 'legendary', ilvl: 12, power: 'light', mods: [{ stat: 'atk', kind: 'flat', value: 16 }, { stat: 'crit', kind: 'flat', value: 0.08 }, { stat: 'maxLight', kind: 'flat', value: 30 }], value: 500 }),
  keeper_mail: () => ({ slot: 'armor', name: 'Доспех Хранителя', rarity: 'legendary', ilvl: 12, mods: [{ stat: 'def', kind: 'flat', value: 16 }, { stat: 'maxHp', kind: 'flat', value: 60 }, { stat: 'lightRegen', kind: 'flat', value: 1.5 }], value: 480 }),
  keeper_lantern: () => ({ slot: 'lantern', name: 'Фонарь Хранителя', rarity: 'legendary', ilvl: 12, mods: [{ stat: 'maxLight', kind: 'flat', value: 70 }, { stat: 'lightRegen', kind: 'flat', value: 1.5 }, { stat: 'spellCost', kind: 'pct', value: -0.2 }], value: 450 }),
  king_crown: () => ({ slot: 'amulet', name: 'Корона Затмения', rarity: 'legendary', ilvl: 12, mods: [{ stat: 'atk', kind: 'flat', value: 8 }, { stat: 'crit', kind: 'flat', value: 0.12 }, { stat: 'speed', kind: 'flat', value: 0.08 }], value: 600 }),
};
function fixedItem(id) { return { uid: uid(), id, ...FIXED_ITEMS[id]() }; }
function modText(m) {
  const sign = m.value >= 0 ? '+' : '';
  if (PCT_STATS.has(m.stat)) return `${sign}${Math.round(m.value * 100)}% ${STAT_NAMES[m.stat]}`;
  if (m.stat === 'lightRegen') return `${sign}${m.value.toFixed(1)} ${STAT_NAMES.lightRegen}`;
  if (m.kind === 'pct') return `${sign}${Math.round(m.value * 100)}% ${STAT_NAMES[m.stat]}`;
  return `${sign}${m.value} ${STAT_NAMES[m.stat]}`;
}

// ---------- магазин и сундуки ----------
// лавки Аркхольма: мечи (в том числе с суперсилами), броня, зелья; лучшее — у Торговца Вечности
const SHOPS = {
  weapons: { title: 'ОРУЖЕЙНАЯ ГРОМА', color: '#ff8c5a', goods: [
    { kind: 'item', id: 'steel_sword', price: 70 },
    { kind: 'item', id: 'knight_sword', price: 150 },
    { kind: 'item', id: 'rune_sword', price: 260, mats: { light: 4 } },
    { kind: 'item', id: 'fire_blade', price: 320, mats: { dark: 2 } },
    { kind: 'item', id: 'frost_blade', price: 320, mats: { dark: 2 }, origin: 'winter' },
    { kind: 'item', id: 'bone_blade', price: 360, mats: { light: 4, dark: 1 }, origin: 'grave' },
    { kind: 'item', id: 'blood_blade', price: 400, mats: { dark: 3, star: 1 } },
    { kind: 'item', id: 'royal_sword', price: 460, mats: { star: 1 } },
    { kind: 'item', id: 'shadow_blade', price: 480, mats: { dark: 4, star: 1 }, origin: 'spire' },
    { kind: 'item', id: 'keeper_blade', price: 650, mats: { light: 8, dark: 4 }, post: true },
  ] },
  armor: { title: 'БРОНИ ТАРНА', color: '#9a9aaa', goods: [
    { kind: 'item', id: 'leather_armor', price: 40 },
    { kind: 'item', id: 'chain_mail', price: 120 },
    { kind: 'item', id: 'knight_plate', price: 240, mats: { light: 4 } },
    { kind: 'item', id: 'grave_shroud', price: 260, mats: { light: 3, dark: 1 }, origin: 'grave' },
    { kind: 'item', id: 'frost_mail', price: 380, mats: { star: 1 }, origin: 'winter' },
    { kind: 'item', id: 'eclipse_plate', price: 420, mats: { dark: 4, star: 1 }, origin: 'spire' },
    { kind: 'item', id: 'keeper_mail', price: 600, mats: { light: 6, dark: 4 }, post: true },
  ] },
  potions: { title: 'АЛХИМИЯ МИРЫ', color: '#8fd14f', goods: [
    { kind: 'potion', type: 'heal', price: 15 },
    { kind: 'potion', type: 'big', price: 40 },
    { kind: 'potion', type: 'light', price: 20 },
    { kind: 'potion', type: 'power', price: 45 },
    { kind: 'potion', type: 'guard', price: 45 },
    { kind: 'potion', type: 'oil', price: 10 },
    { kind: 'lanternup' },
    { kind: 'item', id: 'keeper_lantern', price: 560, mats: { light: 10 }, post: true },
  ] },
  mentor: { title: 'НАВЫКИ ОРВИНА', color: '#8fd14f', goods: [{ kind: 'skill', id: 'traps' }, { kind: 'skill', id: 'step' }, { kind: 'skill', id: 'dash' }, { kind: 'skill', id: 'regen' }, { kind: 'clockup' }] },
  eternal: { title: 'ТОРГОВЕЦ ВЕЧНОСТИ', color: '#c08cff', goods: [
    { kind: 'potion', type: 'big', price: 35 },
    { kind: 'potion', type: 'light', price: 18 },
    { kind: 'potion', type: 'power', price: 40 },
    { kind: 'potion', type: 'guard', price: 40 },
    { kind: 'item', id: 'royal_sword', price: 420 },
    { kind: 'item', id: 'dawn_blade', price: 520, mats: { star: 3, heart: 1 } },
    { kind: 'item', id: 'dragon_scale', price: 540, mats: { star: 2, heart: 1 } },
  ] },
};
// откуда родом вещь: пока герой там не побывал, в лавке она под замком
const ORIGINS = {
  winter: { name: 'Вечная Зима', short: 'Вечная Зима', lore: 'Выковано изо льда Вечной Зимы.' },
  grave: { name: 'Кладбище Блуждающих Огней', short: 'Кладбище', lore: 'Сделано из костей и савана старого кладбища.' },
  spire: { name: 'Шпиль Затмения', short: 'Шпиль', lore: 'Закалено тьмой Шпиля Затмения.' },
};
const SHOP_OWNER = { weapons: 'Грома', armor: 'Тарна', potions: 'Миры', eternal: 'Торговца Вечности', mentor: 'Орвина' };
// навыки наставника Орвина: покупаются один раз и навсегда (Game.player.skills)
const SKILLS = {
  traps: { name: 'Раскрытие ловушек', icon: 'sk_traps', price: 120, desc: 'Видишь скрытые ловушки: шипы, пружины, петли времени, стоп-часы и обманные плиты подсвечены красным. Без этого навыка они невидимы, пока не сработают.' },
  step: { name: 'Лёгкая поступь', icon: 'sk_step', price: 90, desc: 'Ловушки срабатывают вдвое медленнее: успеваешь сойти с плиты. Стоп-часы держат вполовину меньше.' },
  dash: { name: 'Быстрый рывок', icon: 'sk_dash', price: 150, mats: { light: 2 }, desc: 'Рывок [Пробел] перезаряжается на 35% быстрее. Пригодится, когда пол рушится под ногами.' },
  regen: { name: 'Второе дыхание', icon: 'sk_regen', price: 140, desc: 'Вне боя здоровье начинает восстанавливаться раньше и идёт вдвое быстрее.' },
};
const SKILL_LIST = ['traps', 'step', 'dash', 'regen'];
const hasSkill = id => !!(Game.player && Game.player.skills && Game.player.skills.includes(id));
// описания товаров: что это за вещь и откуда она (карточка в лавке)
const ITEM_DESC = {
  old_sword: 'Меч капитана Вейла. Двадцать лет службы: зазубрины на лезвии помнят каждую битву.',
  old_lantern: 'Пустой фонарь из хранилища Архимага. Ждёт масла и огня.',
  steel_sword: 'Простая и надёжная сталь Аркхольма. Лучше старого меча во всём.',
  knight_sword: 'Клинок рыцарей, что охраняли город до прихода тьмы. Чуть легче, точнее бьёт в щели доспехов.',
  rune_sword: 'Руны на лезвии светятся, когда рядом тени, и копят свет фонаря.',
  fire_blade: 'В рукояти тлеет уголь из Вечного огня. Каждый удар поджигает врага.',
  frost_blade: 'Лёд Вечной Зимы не тает даже в кузнице Грома. Удар замораживает и замедляет.',
  bone_blade: 'Выточен из кости кладбищенского исполина. Пьёт жизнь из ран.',
  blood_blade: 'Красная сталь, закалённая в крови Твари из Разлома. Убийства лечат хозяина.',
  royal_sword: 'Клинок погибших королей Аркхольма. Тяжёлый, но бьёт точно и больно.',
  shadow_blade: 'Тьма Шпиля, пойманная в сталь. Длинный замах, каждый третий удар пускает волну пустоты.',
  keeper_blade: 'Клинок Хранителя Фонаря. Светится сам и ранит тени даже во тьме.',
  leather_armor: 'Куртка из дублёной кожи. Лёгкая, не мешает рывку, держит слабые удары.',
  chain_mail: 'Кольчуга городской стражи. Звенит при ходьбе, зато держит когти и клыки.',
  knight_plate: 'Латы старого ордена. Тяжёлые, но с ними не страшна и толпа скелетов.',
  grave_shroud: 'Саван из склепа Некроманта. Мертвецы принимают тебя за своего.',
  frost_mail: 'Кираса изо льда Вечной Зимы. Холод почти не пробирает того, кто её носит.',
  eclipse_plate: 'Латы стражей Короля Затмения. Тьма в них густая, как смола.',
  keeper_mail: 'Доспех Хранителя Фонаря, выкованный в честь спасения Аркхольма.',
  keeper_lantern: 'Фонарь Хранителя: горит ярче и дольше любого другого.',
  dawn_blade: 'Клинок, выкованный на первом рассвете мира. Свет в нём не гаснет никогда.',
  dragon_scale: 'Чешуя древнего дракона из-за грани времени. Самая крепкая броня, что можно купить.',
  hunter_blade: 'Клинок охотника Тима. Им он загнал не одну тень в чаще.',
  elder_lantern: 'Фонарь Старейшины. Свет в нём густой и тёплый, заклинания обходятся дешевле.',
  backrooms_tag: 'Бирка с надписью «Жилец». Откуда она у тебя — лучше не вспоминать.',
  time_clock: 'Часы из Сердца Часов. Переводят дату мира, отмечают миг и возвращают в него.',
};
const itemDesc = it => (it && it.id && ITEM_DESC[it.id]) || '';
const originOpen = o => !o || !!(Game.flags && Game.flags.seen && Game.flags.seen[o]);
// суперсилы мечей
const POWERS = {
  fire: { name: 'Пламя', desc: 'поджигает врага на 3 с', color: '#ff8c5a' },
  frost: { name: 'Мороз', desc: 'замедляет врага вдвое на 2 с', color: '#9cd1ff' },
  storm: { name: 'Гром', desc: '30%: молния бьёт ещё 2 врагов', color: '#ffd84f' },
  void: { name: 'Пустота', desc: 'длиннее замах, каждый 3-й удар пускает волну', color: '#c08cff' },
  light: { name: 'Рассвет', desc: 'удар даёт 3 света и ранит тени даже во тьме', color: '#fff4b0' },
  blood: { name: 'Кровь', desc: 'каждое убийство лечит 10% HP', color: '#d13c3c' },
};
const POWER_BLADE = { fire: ['#d13c3c', '#ff8c5a'], frost: ['#4f7fd1', '#9cd1ff'], storm: ['#ffd84f', '#fff4b0'], void: ['#3a1e5a', '#c08cff'], light: ['#ff8c5a', '#fff4b0'], blood: ['#7a1e2b', '#d13c3c'] };
const CHESTS = {
  chest_lake: { gold: 30, potions: 2 },
  chest_deep: { gold: 45, item: { slot: 'armor', ilvl: 3, rarity: 'rare' } },
  chest_cave1: { gold: 50, potions: 1, item: { slot: 'lantern', ilvl: 5, rarity: 'rare' } },
  chest_cave2: { gold: 60, potions: 2, item: { slot: 'weapon', ilvl: 5, rarity: 'epic' } },
  chest_shard: { gold: 40, shard: true, mats: { dark: 1 } },
  chest_grave: { gold: 50, potions: 2, mats: { light: 4, dark: 1 }, item: { slot: 'amulet', ilvl: 5, rarity: 'rare' } },
  chest_spire1: { gold: 90, potions: 2, mats: { dark: 2, star: 1 }, item: { slot: 'amulet', ilvl: 9, rarity: 'epic' } },
  chest_spire2: { gold: 90, potions: 2, mats: { light: 6, dark: 2 }, item: { slot: 'armor', ilvl: 9, rarity: 'epic' } },
  chest_spire3: { gold: 120, mats: { star: 1, heart: 1 }, item: { slot: 'weapon', ilvl: 10, rarity: 'legendary' } },
};

// ---------- фрагменты (материалы для кузни и редких покупок) ----------
const MATS = {
  light: { name: 'Осколок света', color: '#fff4b0', icon: 'mat_light', rarity: 'common' },
  dark: { name: 'Кристалл тьмы', color: '#c08cff', icon: 'mat_dark', rarity: 'rare' },
  star: { name: 'Звёздный осколок', color: '#6fa8ff', icon: 'mat_star', rarity: 'epic' },
  heart: { name: 'Сердце затмения', color: '#ff8c5a', icon: 'mat_heart', rarity: 'legendary' },
};
const MAT_LIST = ['light', 'dark', 'star', 'heart'];
// шанс выпадения фрагментов с врагов: [осколок, кристалл, звезда, сердце]
function matDrops(e, rng = Math.random) {
  const out = {}, add = (k, n) => { if (n > 0) out[k] = (out[k] || 0) + n; };
  const t = e.type, d = e.def;
  if (t === 'boss') { add('dark', 3); add('star', 2); add('light', 6); return out; }
  if (t === 'king') { add('heart', 2); add('star', 3); add('dark', 5); return out; }
  if (t === 'obelisk') { add('light', 2); return out; }
  if (t === 'rift') { add('light', 4); add('dark', 1); return out; }
  if (t === 'treant') { add('light', 5); add('dark', 2); return out; }
  if (t === 'frost') { add('light', 6); add('star', 1); return out; }
  if (t === 'necro') { add('light', 4); add('dark', 2); add('star', 1); return out; }
  if (rng() < 0.3) add('light', 1 + (rng() < 0.3 ? 1 : 0));
  if (d.elite) { add('dark', 2); if (rng() < 0.15) add('star', 1); if (e.level >= 8 && rng() < 0.05) add('heart', 1); }
  else if (t === 'shadow' || t === 'wraith') { if (rng() < 0.12) add('dark', 1); }
  else if (t === 'mage') { if (rng() < 0.25) add('dark', 1); if (rng() < 0.04) add('star', 1); }
  return out;
}

// ---------- зелья ----------
const POTIONS = {
  heal: { name: 'Зелье лечения', short: 'Лечение', icon: 'potion', desc: 'Лечит 40% HP', key: '1', about: 'Красный отвар Миры на травах с опушки. Пей, когда HP мало.' },
  big: { name: 'Большое зелье', short: 'Большое', icon: 'potion_big', desc: 'Лечит 75% HP', key: '2', about: 'Двойная порция отвара с корнем Древня. Спасает в бою с боссом.' },
  light: { name: 'Зелье света', short: 'Свет', icon: 'potion_light', desc: '+80 света', key: '3', about: 'Голубая вода со светогрибов. Заливает свет прямо в фонарь.' },
  power: { name: 'Эликсир силы', short: 'Сила', icon: 'potion_power', desc: '+35% атаки на 30 с', key: '4', about: 'Горький эликсир на угольной пыли. Удары бьют сильнее.' },
  guard: { name: 'Эликсир стойкости', short: 'Стойкость', icon: 'potion_guard', desc: '-35% урона по тебе на 30 с', key: '5', about: 'Настой на железной стружке. Удары врагов слабеют.' },
  oil: { name: 'Масло для фонаря', short: 'Масло', icon: 'oil', desc: '+60 света в фонарь', key: '6', about: 'Запасная склянка масла. Фонарь не погаснет в пещере.' },
};
const POTION_LIST = ['heal', 'big', 'light', 'power', 'guard', 'oil'];
// улучшение фонаря в лавке Миры: дольше горит (запас и расход) и прочнее (враги крадут меньше света)
const LANTERN_UP = { max: 5, light: 15, drain: 0.1, resist: 0.12, cost: lv => ({ gold: [40, 80, 140, 220, 320][lv], mats: lv >= 3 ? { light: (lv - 1) * 2 } : {} }) };
const ENEMY_DMG_MULT = 0.8; // общий множитель урона врагов (монстры были слишком больными)
const DARK_DMG_MULT = 1.3;  // штраф, когда свет на нуле
const BUFF_TIME = 30;

// ---------- кузница: улучшение до +5 ----------
const UPGRADE_MAX = 5;
function upgradeCost(item) {
  const u = item.up || 0, r = RARITY.findIndex(x => x.id === item.rarity);
  const mats = { light: 2 + u * 2 };
  if (u >= 2) mats.dark = u - 1;
  if (u >= 4) mats.star = 1;
  return { gold: Math.round((20 + item.ilvl * 8) * (1 + u * 0.6) * (1 + r * 0.3)), mats };
}
// улучшение усиливает главный (первый) модификатор на 15% за уровень, минимум +1 для целых статов
function upgradedMods(item) {
  const u = item.up || 0;
  if (!u) return item.mods;
  return item.mods.map((m, i) => {
    if (i > 0) return m;
    const intStat = ['atk', 'def', 'maxHp', 'maxLight'].includes(m.stat);
    const v = intStat ? m.value + Math.max(u, Math.round(m.value * 0.15 * u)) : Math.round(m.value * (1 + 0.15 * u) * 1000) / 1000;
    return { ...m, value: v };
  });
}
const itemName = it => it.name + (it.up ? ' +' + it.up : '');

// ---------- перки при повышении уровня ----------
const PERKS = [
  { id: 'hp', name: 'Крепость', desc: '+12 макс. HP', mod: { stat: 'maxHp', kind: 'flat', value: 12 } },
  { id: 'atk', name: 'Сила', desc: '+2 атаки', mod: { stat: 'atk', kind: 'flat', value: 2 } },
  { id: 'def', name: 'Стойкость', desc: '+2 защиты', mod: { stat: 'def', kind: 'flat', value: 2 } },
  { id: 'light', name: 'Внутренний свет', desc: '+20 макс. света', mod: { stat: 'maxLight', kind: 'flat', value: 20 } },
  { id: 'crit', name: 'Ярость', desc: '+5% шанс крита', mod: { stat: 'crit', kind: 'flat', value: 0.05 } },
  { id: 'spell', name: 'Мудрость', desc: 'Заклинания -12% света', mod: { stat: 'spellCost', kind: 'pct', value: -0.12 } },
];

// ---------- заклинания ----------
const SPELLS = {
  bolt: { name: 'Искра', cost: 12, mult: 1.6, cd: 0.45 },
  flash: { name: 'Вспышка', cost: 35, mult: 1.0, cd: 1.2, radius: 72 },
  beam: { name: 'Луч света', cost: 20, mult: 1.3, cd: 1.0, range: 130 },
};

// ---------- квесты ----------
const QUESTS = {
  q_start: { title: 'Стран{ник|ница} из Разлома', desc: 'Подготовься к пути', type: 'flag', target: 'gatesOpen', count: 1, xp: 20, gold: 15 },
  q_slimes: { title: 'Слизь у порога', desc: 'Убей слизней в лесу', type: 'kill', target: 'slime', count: 5, xp: 40, gold: 25 },
  q_mush: { title: 'Светогрибы', desc: 'Собери светогрибы для Тима', type: 'collect', target: 'mushroom', count: 5, xp: 50, gold: 0, item: 'hunter_blade', potions: 2 },
  q_shard: { title: 'Осколок Света', desc: 'Найди осколок в пещере', type: 'flag', target: 'shard', count: 1, xp: 120, gold: 30, item: 'elder_lantern' },
  q_boss: { title: 'Пожиратель Света', desc: 'Победи Пожирателя в логове', type: 'flag', target: 'bossDead', count: 1, xp: 0, gold: 0 },
  q_rift: { title: 'Тварь из Разлома', desc: 'Убей тварь в разрушенном квартале', type: 'flag', target: 'riftDead', count: 1, xp: 80, gold: 40 },
  q_grave: { title: 'Свечи памяти', desc: 'Зажги свечи и упокой Некроманта', type: 'flag', target: 'necroDead', count: 1, xp: 150, gold: 60, item: 'vigil_candle' },
  q_king: { title: 'Король Затмения', desc: 'Войди в портал и победи Короля', type: 'flag', target: 'kingDead', count: 1, xp: 0, gold: 0 },
  q_smith: { title: 'Сила кузни', desc: 'Принеси Грому кристаллы тьмы', type: 'collect', target: 'dark', mat: true, count: 5, xp: 150, gold: 50, item: 'smith_mark' },
};

// ---------- NPC ----------
const NPCS = {
  elder: { name: 'Архимаг Ора', sprite: 'elder' },
  merchant: { name: 'Алхимик Мира', sprite: 'merchant' },
  hunter: { name: 'Охотник Тим', sprite: 'hunter' },
  guard: { name: 'Стражник Борн', sprite: 'guard' },
  smith: { name: 'Оружейник Гром', sprite: 'smith' },
  armorer: { name: 'Бронник Тарн', sprite: 'armorer' },
  captain: { name: 'Капитан Вейл', sprite: 'captain' },
  digger: { name: 'Могильщик Ефим', sprite: 'digger' },
  smith2: { name: 'Призрачный кузнец', sprite: 'smith2' },
  eternal: { name: 'Торговец Вечности', sprite: 'eternal' },
  mentor: { name: 'Наставник Орвин', sprite: 'mentor' },
  ora_voice: { name: 'Голос Архимага Оры', sprite: 'elder' },
};

if (typeof module !== 'undefined') {
  module.exports = { DEF_K, CRIT_MULT, MAX_LEVEL, calcDamage, xpToNext, heroBase, ENEMIES, RARITY, makeItem, rollRarity, FIXED_ITEMS, PERKS, SPELLS, QUESTS, upgradedMods, upgradeCost };
}
