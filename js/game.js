'use strict';
// ============================================================
// Игра: состояния, карты, взаимодействия, квесты, прогрессия, сохранения
// ============================================================
const SAVE_KEY = DEV_PREFIX + 'fading_lantern_save_v1';
const SETTINGS_KEY = DEV_PREFIX + 'fading_lantern_settings';
const SAVE_VERSION = 2;
const objPx = o => ({ x: o.x * TILE + 8, y: o.y * TILE + 12 });

const Game = {
  state: 'title', prevState: 'title', stateT: 0, time: 0, playTime: 0, kills: 0,
  maps: {}, map: null, player: null, enemies: [], projs: [], pickups: [], npcs: [], chests: [], fires: [], mushrooms: [],
  telegraphs: [], tempLights: [], afterimages: [], toasts: [], cam: { x: 0, y: 0 },
  region: 'village', ambient: 0.3, bannerT: 0, bannerText: '', hintText: '', hintT: 0, shownHints: {},
  prompt: null, dialog: null, boss: null, bossActive: false, hurtVignette: 0, fade: 0,
  pendingLevels: 0, perkChoices: [], perkCur: 0, darkT: 8, victoryT: 0, lostGold: 0,
  quests: {}, flags: {}, rest: null, dropped: {},

  init() {
    buildSprites(); buildGraveSprites(); buildCitySprites(); buildWinterSprites(); buildTiles(); buildSpireTiles(); buildGraveTiles(); buildCityTiles(); buildBackroomsTiles(); buildWinterTiles(); buildClockTiles(); buildSlimeTiles(); buildSlimeSprites(); buildTowerTiles();
    this.maps.over = genOverworld(); this.maps.cave = genCave(); this.maps.spire = genSpire(); this.maps.grave = genGrave(); this.maps.winter = genWinter();
    this.loadSettings();
    const sv = savedLook(); applyAppearance(sv ? sv.look : DEFAULT_LOOK); // герой в главном меню — твой
  },
  defaultQuests() { const q = {}; for (const id in QUESTS) q[id] = { state: 'locked', progress: 0 }; return q; },
  defaultFlags() { return { chests: {}, mush: {}, killed: {}, candles: {}, guardMoved: false, shard: false, bossDead: false, kingDead: false, cryptOpen: false, necroDead: false, beam: false, riftDead: false, treantDead: false, gotLantern: false, hasOil: false, lanternLit: false, gotSword: false, gatesOpen: false, backrooms: null, riftTalk: false, keeper: false, frostDead: false, hermitGift: false, seen: {}, scoreSent: false, clockwork: null, dateShift: 0, mentor: null, rewindsUsed: 0, rewindsLocked: false, clockLevel: 0, slimePortal: null, slgiantDead: false, sljellyDead: false, slkingDead: false, slFisherGift: false, emerald: null, slimeVisited: false, slimeArrived: false, slimeHome: false, clockBroken: false, tour: null, clockPath: null, clockWinter: false, tower: null, towerDone: false, slimeSite: null, ny: null, nyDone: false }; },

  newGame() {
    FX.reset();
    this.player = new Player();
    this.player.appearance = applyAppearance(this.pendingLook || DEFAULT_LOOK); // внешность из редактора
    this.quests = this.defaultQuests(); this.flags = this.defaultFlags();
    this.quests.q_start.state = 'active'; // вводный квест: фонарь, масло, огонь, меч
    this.freshMaps();
    this.flags.backrooms = pickBackroomsSpot(); // тайное место без подсказок, своё в каждой игре
    this.flags.clockwork = pickClockSpot(); // лагающая стена к Сердцу Часов, тоже своя в каждой игре
    this.flags.mentor = pickMentorMeeting(); // где наставник Орвин найдёт героя: город, лес или пещера
    this.flags.emerald = pickEmeraldSpots(); // шесть осколков Изумрудной Капли, свои места в каждой игре
    Clockwork.reset(); this.hintQueue = []; this.timeMark = null; this.timePresent = null;
    this.kills = 0; this.playTime = 0; this.shownHints = {}; WorldMap.reset();
    this.dropped = {}; this.pickups = []; this.map = null; // вещи на земле по картам
    const f = objPx({ x: 15.5, y: 24 });
    this.rest = { map: 'over', x: f.x, y: f.y + 16 };
    this.enterMap('over', 16 * TILE + 8, 26 * TILE + 12);
    this.state = 'play';
    this.hint('start', 'Ты в Аркхольме. Иди за золотой стрелкой: Архимаг Ора ждёт у замка на севере. Подойди к ней и нажми [E].');
  },

  // карты заново: всё, что в них менялось (печать, склеп, порталы, ворота, озеро), восстанавливается по флагам при входе
  freshMaps() { this.maps = { over: genOverworld(), cave: genCave(), spire: genSpire(), grave: genGrave(), winter: genWinter(), slime: genSlimeWorld() }; },

  // ---------- сохранения ----------
  hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } },
  // текущий миг как объект сохранения: его пишет saveGame, его же запоминают Часы Безвременья (отметка и «настоящее»)
  snapshot() {
    const p = this.player; if (!p || !this.map) return null;
    const data = {
      v: SAVE_VERSION, gameVersion: GAME_VERSION, time: this.playTime, kills: this.kills, map: this.map.id, x: p.x, y: p.y, rest: this.rest,
      player: { level: p.level, xp: p.xp, gold: p.gold, lanternLv: p.lanternLv, appearance: p.appearance, potions: p.potions, mats: p.mats, hp: p.hp, light: p.light, perks: p.perks, skills: p.skills, inventory: p.inventory, equipped: p.equipped, qitems: p.qitems },
      quests: this.quests, flags: this.flags, explored: WorldMap.save(), dropped: this.droppedSnapshot(),
    };
    if (this.map.id === 'backrooms') { // из Закулисья не сохраняются: сейв уже без доступа туда
      const r = this.rest; Object.assign(data, { map: r.map, x: r.x, y: r.y });
      data.flags = JSON.parse(JSON.stringify(this.flags)); data.flags.backrooms.state = 'done';
    }
    if (this.map.id === 'clock') { const s = this.flags.clockwork; Object.assign(data, { map: s.map, x: s.x * TILE + 8, y: (s.y + 1) * TILE + 12 }); }
    if (this.map.id === 'tower') { const s = this.flags.tower.site; Object.assign(data, { map: 'over', x: s.x * TILE + 8, y: (s.y + 1) * TILE + 12 }); } // из башни сохраняемся у её двери
    return data;
  },
  saveGame() {
    const data = this.snapshot(); if (!data) return;
    if (this.timeMark) data.mark = this.timeMark; // отметка Часов и «настоящее» переживают перезапуск
    if (this.timePresent) data.present = this.timePresent;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { this.toast('Не удалось сохранить', '#ff5a5a'); }
  },
  migrate(d) {
    if (d && d.v === 1) { // v1 -> v2: зелья по типам, фрагменты, слот амулета
      const s = d.player;
      s.potions = { heal: typeof s.potions === 'number' ? s.potions : 2, big: 0, light: 0, power: 0, guard: 0 };
      s.mats = { light: 0, dark: 0, star: 0, heart: 0 };
      s.equipped = Object.assign({ amulet: null }, s.equipped);
      d.v = 2;
    }
    return d;
  },
  // d0 — готовый снимок (возврат Часами во времени), иначе сохранение из хранилища
  loadGame(d0) {
    let d;
    if (d0) d = this.migrate(JSON.parse(JSON.stringify(d0)));
    else try { d = this.migrate(JSON.parse(localStorage.getItem(SAVE_KEY))); } catch (e) { d = null; }
    if (!d || !d.player) { this.toast('Сохранение повреждено', '#ff5a5a'); return; }
    FX.reset();
    this.freshMaps();
    if (!d0) { this.timeMark = d.mark || null; this.timePresent = d.present || null; }
    const p = this.player = new Player(), s = d.player;
    Object.assign(p, { level: s.level, xp: s.xp, gold: s.gold, perks: s.perks || [], skills: s.skills || [], inventory: s.inventory || [], qitems: s.qitems || { mushroom: 0 } });
    p.potions = Object.assign({ heal: 0, big: 0, light: 0, power: 0, guard: 0, oil: 0 }, s.potions);
    p.lanternLv = s.lanternLv || 0;
    p.appearance = applyAppearance(s.appearance); // старые сейвы: прежний герой по умолчанию
    p.mats = Object.assign({ light: 0, dark: 0, star: 0, heart: 0 }, s.mats);
    p.equipped = Object.assign({ weapon: null, armor: null, lantern: null, amulet: null }, s.equipped);
    p.hp = undefined; p.recalc(); // учитывает уровень фонаря
    p.hp = clamp(s.hp || p.stats.maxHp, 1, p.stats.maxHp); p.light = clamp(s.light || 0, 0, p.stats.maxLight);
    this.quests = Object.assign(this.defaultQuests(), d.quests);
    this.flags = Object.assign(this.defaultFlags(), d.flags);
    this.kills = d.kills || 0; this.playTime = d.time || 0; this.rest = d.rest;
    if (!d0) this.shownHints = { start: true }; // при возврате во времени подсказки не повторяются
    WorldMap.load(d.explored); // старые сейвы: карта начинается с чистого листа
    this.dropped = d.dropped || {}; this.pickups = []; this.map = null;
    this.deriveSeen(); // до входа на карту, чтобы не сыпались сообщения о старых местах
    if (this.flags.bossDead && this.quests.q_king.state === 'locked') this.quests.q_king.state = 'active'; // старые сейвы после Пожирателя
    if (!this.flags.backrooms) this.flags.backrooms = pickBackroomsSpot();
    if (this.flags.backrooms.state === 'inside' || this.flags.backrooms.state === 'falling') this.flags.backrooms.state = 'done';
    if (!this.flags.clockwork) this.flags.clockwork = pickClockSpot(); // старые сейвы: стена появляется и у них
    if (!this.flags.mentor) this.flags.mentor = pickMentorMeeting(); // и наставник Орвин
    if (!this.flags.emerald) { // старые сейвы: осколки Капли раскладываются и у них; уже открытый разлом остаётся
      this.flags.emerald = pickEmeraldSpots();
      if (this.flags.slimePortal) { Object.assign(this.flags.emerald, { crafted: true, set: true }); this.quests.q_emerald.state = 'done'; }
    }
    if (this.quests.q_slimes.state === 'done' && this.quests.q_emerald.state === 'locked' && !this.flags.slimePortal) this.quests.q_emerald.state = 'active';
    // старые сейвы: путь часов по тому, что уже сделано. Зима — обычная функция часов, а не окончательный путь
    if (this.flags.clockPath === 'winter') { this.flags.clockPath = null; this.flags.clockWinter = true; }
    if (!this.flags.clockPath && (this.flags.slimeArrived || (this.flags.emerald && this.flags.emerald.set))) this.flags.clockPath = 'slime';
    if (this.flags.dateShift) this.flags.clockWinter = true;
    delete this.maps.clock; Clockwork.reset(); this.hintQueue = [];
    if (!d.flags || !('lanternLit' in d.flags)) { // сейв до вводного квеста: герой уже снаряжён
      Object.assign(this.flags, { gotLantern: true, hasOil: true, lanternLit: true, gotSword: true, gatesOpen: true });
      this.quests.q_start.state = 'done';
    }
    this.enterMap(d.map, d.x, d.y);
    this.state = 'play';
    if (this.flags.clockwork.state === 'collapsing') { Clockwork.fail('late'); return; } // вышел из игры во время обрушения
    if (!d0) this.toast('Игра загружена', '#8fd14f');
  },
  loadSettings() {
    try {
      const s = JSON.parse(localStorage.getItem(SETTINGS_KEY));
      if (s) {
        FX.settings.shake = s.shake ?? 1; FX.settings.softFlash = !!s.softFlash; FX.settings.numbers = s.numbers ?? true; FX.settings.ambient = s.ambient ?? true; FX.settings.glitch = s.glitch ?? true;
        Sfx.sfxVol = s.sfxVol ?? (s.sound === false ? 0 : 1); // старый формат: sound вкл/выкл
        Sfx.musicVol = s.musicVol ?? 0.7;
      }
    } catch (e) { /* настройки по умолчанию */ }
  },
  saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ shake: FX.settings.shake, softFlash: FX.settings.softFlash, numbers: FX.settings.numbers, ambient: FX.settings.ambient, glitch: FX.settings.glitch, sfxVol: Sfx.sfxVol, musicVol: Sfx.musicVol })); } catch (e) { /* без сохранения */ }
  },

  onTitle() {
    const s = this.state, fromTitle = Settings.ret === 'title';
    return s === 'title' || (s === 'settings' && fromTitle) || (s === 'controls' && (this.prevState === 'title' || (this.prevState === 'settings' && fromTitle)));
  },
  // ---------- музыка ----------
  musicTrack() {
    const s = this.state;
    if (s === 'ending') return Ending.track();
    if (s === 'create') return 'title';
    if (this.onTitle() || !this.map) return 'title';
    if (s === 'endchoice') return 'title';
    if (this.region === 'lair') return this.flags.bossDead ? 'village' : this.bossActive ? 'boss' : 'cave';
    if (s === 'intro') return 'title';
    if (this.region === 'backrooms') return 'backrooms';
    if (this.region === 'clock') return 'clock';
    if (this.region && this.region.startsWith('tw_')) return this.bossActive ? 'boss' : 'clock'; // Часовая башня
    if (this.region && this.region.startsWith('sl_')) return this.bossActive ? 'boss' : 'slime';
    if (this.region === 'ny_hollow') return this.bossActive ? 'boss' : 'winter';
    if (this.region === 'village' && isNewYear()) return 'newyear'; // в праздник в городе играет новогодняя музыка
    if (this.region === 'ruins') return this.bossActive ? 'boss' : 'village';
    if (this.region === 'grove') return this.bossActive ? 'boss' : 'forest';
    if (this.region === 'crypt') return this.bossActive && !this.flags.necroDead ? 'boss' : 'grave';
    if (this.region === 'grave') return 'grave';
    if (this.region === 'winter_throne') return this.bossActive && !this.flags.frostDead ? 'boss' : 'winter';
    if (this.region === 'winter' || this.region === 'winter_camp') return 'winter';
    if (this.region === 'throne') return this.flags.kingDead ? 'victory' : this.bossActive ? 'final' : 'spire';
    if (this.region === 'spire' || this.region === 'spire_hub') return 'spire';
    return this.region === 'village' ? 'village' : this.region === 'forest' ? 'forest' : 'cave';
  },
  updateMusic(dt) {
    if (!Music.ctx) return;
    const p = this.player, s = this.state;
    let intensity = 0, light = 1, level = 1;
    if (p && this.map && s !== 'title') {
      if (this.bossActive && this.boss && !this.boss.dead) intensity = this.boss.phase >= 2 ? 1 : 0;
      else {
        const fighting = this.enemies.some(e => e.aggro && !e.dead && dist(e.x, e.y, p.x, p.y) < 170);
        this.combatT = fighting ? 3 : Math.max(0, (this.combatT || 0) - dt); // гистерезис: бой «держится» 3 с
        intensity = this.combatT > 0 ? 1 : 0;
      }
      if (this.regionInfo().drain > 0) light = p.light / p.stats.maxLight;
      if (Clockwork.coll && this.map.id === 'clock') intensity = 1; // механизм рушится: ход часов чаще
    }
    if (s === 'pause' || s === 'settings') level = 0.45; else if (s === 'dead') level = 0.3; else if (s === 'inventory' || s === 'shop') level = 0.7;
    Music.update(this.musicTrack(), intensity, s === 'dead' ? 0 : light, level);
  },

  // ---------- карты ----------
  // побывал в месте впервые: в лавках открываются вещи, созданные там
  markSeen(id) {
    const s = this.flags.seen || (this.flags.seen = {});
    if (s[id]) return;
    s[id] = true;
    if (!ORIGINS[id]) return;
    let any = false;
    for (const k in SHOPS) for (const g of SHOPS[k].goods) if (g.origin === id && g.kind === 'item') { this.toast(`Новый товар у ${SHOP_OWNER[k] || 'торговца'}: ${FIXED_ITEMS[g.id]().name}`, SHOPS[k].color); any = true; }
    if (any) this.hint('origin', 'Мастера Аркхольма делают вещи из того, что ты нашёл: побывал в новом месте — в лавках появились созданные там клинки и доспехи.');
  },
  // старые сохранения: где герой уже бывал, судим по открытой карте и победам
  deriveSeen() {
    const s = this.flags.seen || (this.flags.seen = {}), f = this.flags;
    s.over = true;
    for (const id in WorldMap.explored) if (WorldMap.explored[id].some(v => v)) s[id] = true;
    if (f.shard || f.bossDead) s.cave = true;
    if (f.necroDead || f.cryptOpen || Object.keys(f.candles || {}).length) s.grave = true;
    if (f.kingDead) s.spire = true;
    if (f.frostDead || f.hermitGift) s.winter = true;
  },
  // вещи на земле: при уходе с карты запоминаем, при возвращении кладём обратно
  stashDrops() {
    if (!this.map || this.map.id === 'backrooms') return;
    const list = (this.pickups || []).filter(q => q.kind === 'item' && !q.taken).map(q => ({ item: q.item, x: Math.round(q.x), y: Math.round(q.y) }));
    if (list.length) this.dropped[this.map.id] = list; else delete this.dropped[this.map.id];
  },
  droppedSnapshot() {
    const out = { ...this.dropped };
    if (this.map && this.map.id !== 'backrooms') { const list = this.pickups.filter(q => q.kind === 'item' && !q.taken).map(q => ({ item: q.item, x: Math.round(q.x), y: Math.round(q.y) })); if (list.length) out[this.map.id] = list; else delete out[this.map.id]; }
    return out;
  },
  enterMap(id, x, y) {
    this.stashDrops();
    const m = this.map = this.maps[id];
    const p = this.player;
    p.x = x; p.y = y; p.kbx = p.kby = 0;
    this.projs = []; this.pickups = []; this.telegraphs = []; this.tempLights = []; this.afterimages = []; this.beams = []; this.candles = []; this.decor = []; this.zaps = []; this.almonds = [];
    this.npcs = []; this.chests = []; this.fires = []; this.mushrooms = [];
    for (const d of this.dropped[id] || []) this.pickups.push({ kind: 'item', item: d.item, x: d.x, y: d.y, z: 0, vz: 0, vx: 0, vy: 0, t: 1, hw: 2, hh: 2, ignoreObs: true, waitLeave: true });
    delete this.dropped[id];
    for (const o of m.objs) {
      const { x: ox, y: oy } = objPx(o);
      if (o.kind === 'npc') {
        const n = { kind: 'npc', id: o.id, x: ox, y: oy, hw: 7, hh: 4, dir: 'down', anim: 0 };
        if (o.id === 'guard' && this.flags.guardMoved) { n.x = 57 * TILE + 8; n.y = 6.5 * TILE + 12; }
        this.npcs.push(n);
      } else if (o.kind === 'chest') this.chests.push({ kind: 'chest', id: o.id, x: ox, y: oy, hw: 7, hh: 4, opened: !!this.flags.chests[o.id] });
      else if (o.kind === 'fire' || o.kind === 'brazier') this.fires.push({ kind: o.kind, id: o.id, x: ox, y: oy, hw: 6, hh: 3 });
      else if (o.kind === 'mushroom' && !this.flags.mush[o.id]) this.mushrooms.push({ id: o.id, x: ox, y: oy });
      else if (o.kind === 'decor') this.decor.push({ ...o, x: ox, y: oy });
      else if (o.kind === 'almond') this.almonds.push({ id: o.id, x: ox, y: oy });
      else if (o.kind === 'candle') this.candles.push({ kind: 'candle', id: o.id, x: ox, y: oy, ritual: !!o.ritual, crypt: !!o.crypt, lit: o.ritual ? !!this.flags.candles[o.id] : true });
    }
    Mentor.addHome(id); // наставник Орвин у Вечного огня после встречи
    Emerald.addToMap(id); // осколок Изумрудной Капли, если он здесь ещё лежит
    m.obstacles = [...this.npcs, ...this.chests, ...this.fires];
    NewYear.addToMap(id); // Новый год: Дед Мороз и ёлка на площади
    if (id === 'cave' && this.flags.shard) this.openSeal(false);
    if (id === 'cave' && this.flags.bossDead) this.openPortal(false);
    if (id === 'grave' && ritualLit() >= 4) openCrypt(false);
    if (id === 'over') { setCityGates(this.flags.gatesOpen); applyWinterOverworld(m); SlimeWorld.applyOverworld(m); ClockTower.applyOverworld(m); NewYear.applyOverworld(m); } // зимой озеро замерзает и открывается портал; зелёный разлом к слизням
    if (id === 'slime') SlimeWorld.onEnter(this, m);
    if (id === 'winter') { p.warmth = 100; this.blizzardT = 0; }
    this.markSeen(id);
    this.homeRift = id === 'spire' && this.flags.kingDead && !this.flags.keeper ? { kind: 'rift', ...HOME_RIFT } : null; // трещина домой после Короля
    this.spawnEnemies();
    Watcher.reset(); Lag.clearHistory();
    this.region = regionAt(m, p.x, p.y);
    this.ambient = this.regionInfo().ambient;
    this.announceRegion(this.region);
    this.snapCamera(); this.fade = 1;
  },
  spawnEnemies() {
    const m = this.map;
    // убитые враги не возвращаются: их номера хранятся в сохранении по картам
    const dead = new Set(this.flags.killed[m.id] || []);
    this.enemies = [];
    m.spawns.forEach((s, i) => {
      if (dead.has(i)) return;
      const e = makeEnemy(s.type, s.level || Math.max(3, this.player.level), s.x * TILE + 8, s.y * TILE + 12); // в Закулисье враги по уровню героя
      e.spawnId = i; if (s.type === 'ghoul') e.buried = true; this.enemies.push(e);
    });
    this.boss = null; this.bossActive = false;
    if (m.id === 'cave' && !this.flags.bossDead) { this.boss = makeEnemy('boss', 8, 43 * TILE + 8, 18 * TILE + 16); this.enemies.push(this.boss); }
    if (m.id === 'over' && !this.flags.riftDead) this.enemies.push(makeEnemy('rift', 3, 8 * TILE + 8, 35.6 * TILE + 12));
    if (m.id === 'over' && !this.flags.treantDead) this.enemies.push(makeEnemy('treant', 4, GROVE.x * TILE + 8, GROVE.y * TILE + 12));
    if (m.id === 'grave' && !this.flags.necroDead) { this.boss = makeEnemy('necro', 7, 23 * TILE + 8, 7 * TILE + 12); this.enemies.push(this.boss); }
    if (m.id === 'spire' && !this.flags.kingDead) { this.boss = makeEnemy('king', 12, KING_ARENA.x, KING_ARENA.y); this.enemies.push(this.boss); }
    if (m.id === 'slime') SlimeWorld.spawnBosses(this, m);
    if (m.id === 'over') NewYear.spawn(this, m); // Новый год: снеговики, пакостники, Король Сугробов
    if (m.id === 'winter' && !this.flags.frostDead) this.enemies.push(makeEnemy('frost', Math.max(3, this.player.level), WINTER_THRONE.x * TILE + 8, (WINTER_THRONE.y - 1) * TILE + 12));
  },
  openPortal(announce = true) {
    const m = this.maps.cave;
    if (tget(m, 43, 18) === T.PORTAL) return;
    tset(m, 43, 18, T.PORTAL);
    m.lights.push({ x: 43 * TILE + 8, y: 18 * TILE + 8, r: 40, violet: true });
    if (announce) { this.toast('В логове открылся портал в Шпиль Затмения!', '#c08cff'); this.showBanner('Портал открыт'); }
  },
  checkSmithQuest() {
    const q = this.quests.q_smith, def = QUESTS.q_smith;
    if (q.state === 'active' && this.player.mats.dark >= def.count && !q.told) { q.told = true; this.toast('Кристаллов хватает. Отнеси их кузнецу Грому', '#fff4b0'); }
  },
  openSeal(announce = true) {
    const m = this.maps.cave;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.t[y * m.w + x] === T.SEAL) {
      m.t[y * m.w + x] = T.CFLOOR;
      if (announce && this.map === m) FX.burst(x * TILE + 8, y * TILE + 8, 14, ['#c08cff', '#7a3cc9', '#e8e4f0'], 60, 0.8);
    }
    if (announce) { this.toast('Печать в глубине пещеры рассыпалась!', '#c08cff'); FX.addTrauma(0.4); }
  },
  regionInfo() {
    const r = REGIONS[this.region];
    if (this.region === 'lair' && this.flags.bossDead) return { ...r, ambient: 0.45, drain: 0 };
    if (this.region === 'throne' && this.flags.kingDead) return { ...r, ambient: 0.45, drain: 0 };
    if (this.region === 'crypt' && this.flags.necroDead) return { ...r, ambient: 0.6, drain: 0 };
    if (this.region === 'ruins' && this.flags.riftDead) return { ...r, ambient: 0.3, drain: 0 };
    if (this.region === 'grove' && this.flags.treantDead) return { ...r, ambient: 0.62, drain: 0.8 };
    if (this.region === 'winter_throne' && this.flags.frostDead) return { ...r, ambient: 0.42, drain: 0.6 };
    if (this.region === 'throne' && this.boss && this.boss.type === 'king' && !this.boss.dead && this.boss.phase === 3) return { ...r, ambient: 0.93 };
    return r;
  },
  // название места — тихой строкой в журнале, а не большим баннером посреди экрана; у границы зон не повторяется
  announceRegion(reg) {
    const n = REGIONS[reg] && REGIONS[reg].name; if (!n) return;
    this.regionSeenT = this.regionSeenT || {};
    if (this.time - (this.regionSeenT[n] ?? -99) < 30) return;
    this.regionSeenT[n] = this.time; this.toast(n, '#c9c4d6');
  },
  showBanner(text) { if (this.bannerText !== text || this.bannerT <= 0) { this.bannerText = text; this.bannerT = 3.2; } },
  toast(text, color = '#e8e4f0') { this.toasts.unshift({ text, color, t: 2.6 }); if (this.toasts.length > 4) this.toasts.pop(); },
  // still — подсказка ждёт, пока догорит текущая, и покажется, только если ещё к месту
  hint(key, text, still) {
    if (this.shownHints[key]) return;
    this.shownHints[key] = true;
    if (still && this.hintText && this.hintT > 1.5) { (this.hintQueue || (this.hintQueue = [])).push({ text, still }); return; }
    this.hintText = text; this.hintT = 6;
  },
  snapCamera() {
    const p = this.player, m = this.map;
    this.cam.x = clamp(p.x - W / 2, 0, m.w * TILE - W); this.cam.y = clamp(p.y - 8 - H / 2, 0, m.h * TILE - H);
  },
  nearFireGain(x, y) {
    let gain = 0;
    for (const f of this.fires) {
      const d = dist(x, y, f.x, f.y);
      if (f.kind === 'fire' && d < 46) gain = Math.max(gain, 30);
      if (f.kind === 'brazier' && d < 40) gain = Math.max(gain, 10);
    }
    if (this.region === 'village') gain = Math.max(gain, 6);
    for (const c of this.candles || []) if (c.lit && dist(x, y, c.x, c.y) < 30) gain = Math.max(gain, 8);
    return gain;
  },

  // ---------- главный цикл ----------
  update(dt) {
    if (this.state === 'play' && Lag.update(dt)) { this.updateMusic(dt); return; } // «лаг»: кадр заморожен
    this.time += dt;
    for (const t of this.toasts) t.t -= dt;
    this.toasts = this.toasts.filter(t => t.t > 0);
    this.fade = Math.max(0, this.fade - dt * 2.5);
    switch (this.state) {
      case 'title': UI.updateTitle(); FX.update(dt, dt); break;
      case 'create': Creator.update(); FX.update(dt, dt); break;
      case 'controls': if (tap('confirm') || tap('back')) this.state = this.prevState; FX.update(dt, dt); break;
      case 'play': this.updatePlay(dt); break;
      case 'dialog': UI.updateDialog(dt); break;
      case 'inventory': Inventory.update(); break;
      case 'map': WorldMap.updateScreen(dt); break;
      case 'shop': Shop.update(); break;
      case 'intro': Intro.update(dt); break;
      case 'choice': Backrooms.updateChoice(); break;
      case 'noclip': Backrooms.updateNoclip(dt); FX.update(dt, dt); break;
      case 'clock': ClockUI.update(dt); break;
      case 'clockin': Clockwork.updateTrans(dt); FX.update(dt, dt); break;
      case 'rewind': Clockwork.updateRewind(dt); FX.update(dt, dt); break;
      case 'timeshift': TimeShift.update(dt); FX.update(dt, dt); break;
      case 'mentor': Mentor.updateScene(dt); break;
      case 'keeper': TombKeeper.updateScene(dt); break; // Хранитель гробниц отдаёт Каплю (js/slimestory.js)
      case 'dropgame': DropGame.update(dt); FX.update(dt, dt); break; // мини-игра: Капля в Часы
      case 'yearscene': YearsScene.update(dt); break; // катсцена «Сто лет»
      case 'homeshift': SlimeStory.updateHome(dt); break; // единственный возврат домой
      case 'settings': Settings.update(); FX.update(dt, dt); break;
      case 'levelup': UI.updateLevelUp(); FX.update(dt, dt); break;
      case 'pause': UI.updatePause(); break;
      case 'dead': this.stateT += dt; FX.update(dt, dt); if (this.stateT > 1 && tap('use')) this.respawn(); break;
      case 'endchoice': Ending.updateChoice(); break;
      case 'ending': Ending.update(dt); FX.update(dt, dt); break;
    }
    this.updateMusic(dt);
  },
  updatePlay(dt) {
    if (tap('pause')) { this.state = 'pause'; UI.menuCur = 0; return; }
    if (tap('inv')) { Inventory.open(); return; }
    if (tap('map')) { WorldMap.open(); return; }
    if (tap('settings') || clickedZone() === 'gear') { Settings.open(); return; }
    const frozen = FX.hitstop > 0, simDt = frozen ? 0 : dt;
    FX.hitstop = Math.max(0, FX.hitstop - dt);
    if (frozen) for (const c of Input.pressed) Input.carry.add(c); // буфер ввода во время hit-stop
    this.playTime += dt;
    this.hurtVignette = Math.max(0, this.hurtVignette - dt * 1.5);
    this.bannerT -= dt; this.hintT -= dt;
    while (this.hintT <= 0 && this.hintQueue && this.hintQueue.length) { const q = this.hintQueue.shift(); if (q.still()) { this.hintText = q.text; this.hintT = 6; } }
    const p = this.player;
    if (simDt > 0) {
      p.update(simDt);
      const calm = Tour.calm(); // экскурсия по Миру Слизней: монстры ещё не замечают героя
      for (const e of this.enemies) {
        if (e.dead) continue;
        tickStatus(e, simDt);
        if (e.dead) continue;
        const edt = e.slow > 0 ? simDt * 0.5 : simDt; // мороз замедляет всё: ходьбу и атаки
        if (calm && !e.def.boss && e.hp >= e.maxHp) { Tour.calmUpdate(e, edt); continue; } // пока его не задели
        if (e.def.boss) {
          if (!this.bossActive || e !== this.boss) continue;
          updateEnemy(e, edt);
          if (e.type === 'boss') { e.x = clamp(e.x, 38 * TILE, 48 * TILE); e.y = clamp(e.y, 13 * TILE, 24 * TILE); }
          continue;
        }
        if (dist(e.x, e.y, p.x, p.y) < 380) updateEnemy(e, edt);
      }
      separateEnemies();
      updateProjectiles(simDt); updatePickups(simDt); this.updateTelegraphs(simDt);
      this.enemies = this.enemies.filter(e => !e.dead);
      for (const l of this.tempLights) { l.t += simDt; l.r = l.max * Math.min(1, l.t / 0.15); l.life -= simDt; }
      this.tempLights = this.tempLights.filter(l => l.life > 0);
      for (const z of this.zaps) z.life -= simDt;
      this.zaps = this.zaps.filter(z => z.life > 0);
      if (this.arrivalT > 0) this.arrivalT -= simDt;
      for (const b of this.beams) b.life -= simDt;
      this.beams = this.beams.filter(b => b.life > 0);
      for (const a of this.afterimages) a.life -= simDt;
      this.afterimages = this.afterimages.filter(a => a.life > 0);
      for (const n of this.npcs) {
        n.anim += simDt;
        if (dist(n.x, n.y, p.x, p.y) < 48) { const dx = p.x - n.x, dy = p.y - n.y; n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); }
      }
      this.checkMushrooms();
      for (const a of this.almonds) if (!a.taken && dist(a.x, a.y, p.x, p.y) < 10) { // миндальная вода
        a.taken = true; p.heal(p.stats.maxHp * 0.4); if (this.flags.lanternLit) p.light = Math.min(p.stats.maxLight, p.light + 40);
        Sfx.play('potion'); FX.burst(a.x, a.y - 6, 12, ['#f2e8c8', '#ffffff', '#9cd1ff'], 40, 0.6, -30); this.toast('Миндальная вода: +HP и свет', '#f2e8c8');
      }
      this.almonds = this.almonds.filter(a => !a.taken);
      if (this.flags.keeper && this.region === 'village') { // праздник в честь Хранителя: салют над городом
        this.fwT = (this.fwT || 0) - simDt;
        if (this.fwT <= 0) {
          this.fwT = rand(1.6, 3.4);
          const x = this.cam.x + rand(60, W - 60), y = this.cam.y + rand(24, 70);
          FX.burst(x, y, 30, pick([['#ffd84f', '#fff4b0'], ['#ff8c5a', '#ffd84f'], ['#9cd1ff', '#e8e4f0'], ['#c08cff', '#e8e4f0']]), 70, 1.1, 30, 2);
          this.tempLights.push({ x, y, t: 0, r: 0, max: 30, life: 0.5 });
        }
      }
      Effects.update(simDt);
    }
    FX.update(dt, simDt);
    // камера с плавным следованием
    const m = this.map, k = 1 - Math.exp(-8 * dt);
    this.cam.x = clamp(lerp(this.cam.x, p.x - W / 2, k), 0, m.w * TILE - W);
    this.cam.y = clamp(lerp(this.cam.y, p.y - 8 - H / 2, k), 0, m.h * TILE - H);
    // регион
    const reg = regionAt(m, p.x, p.y);
    if (reg !== this.region) { this.region = reg; this.announceRegion(reg); }
    this.ambient = lerp(this.ambient, this.regionInfo().ambient, 1 - Math.exp(-2 * dt));
    // у каждой зоны свой босс: входишь — бой начинается, уходишь — босс ждёт
    const zoneBoss = { lair: 'boss', throne: 'king', crypt: 'necro', ruins: 'rift', grove: 'treant', winter_throne: 'frost', sl_glade: 'slgiant', sl_lagoon: 'sljellyguard', sl_palace: 'slking', sl_frostheart: 'slfrostguard', sl_swampheart: 'slswampqueen', sl_crater: 'sljamgolem', tw_top: 'timekeeper', ny_hollow: 'snowking' }[this.region];
    if (this.bossActive && this.boss && (this.boss.dead || this.boss.type !== zoneBoss)) this.bossActive = false;
    // noBoss — режим наблюдателя в тестовой версии: боссы не просыпаются
    if (zoneBoss && !this.bossActive && !this.noBoss) { const zb = this.enemies.find(e => e.type === zoneBoss && !e.dead); if (zb) this.boss = zb; }
    if (zoneBoss && this.boss && this.boss.type === zoneBoss && !this.boss.dead && !this.bossActive && !this.noBoss) {
      this.bossActive = true; Sfx.play('boss'); FX.addTrauma(0.7); Music.duck(-12, 1.2);
      if (SlimeWorld.isBoss(this.boss.type)) SlimeWorld.bossIntro(this.boss);
      else if (this.boss.type === 'timekeeper') ClockTower.bossIntro(this.boss);
      else if (this.boss.type === 'snowking') NewYear.bossIntro(this.boss);
      else if (this.boss.type === 'rift') { this.showBanner('Тварь из Разлома'); this.hint('rift', 'Тварь прыгает после красной линии и ныряет под землю. Вспышка [L] ослепляет её.'); }
      else if (this.boss.type === 'frost') { this.showBanner('Хозяйка Вьюги'); this.hint('frost', 'Хозяйка боится огня: Искра и пламя бьют её вдвое сильнее. Во время вьюги держись у жаровен.'); }
      else if (this.boss.type === 'treant') { this.showBanner('Гнилой Древень'); this.hint('treant', 'Древень боится огня: Искра [K] бьёт его втрое сильнее. Уходи от корней и веток.'); }
      else
      if (this.boss.type === 'necro') { this.showBanner('Некромант Свечей'); this.hint('necro', 'В темноте Некромант неуязвим. Зажигай свечи зала Искрой [K] или рукой [E]: нужно хотя бы две.'); }
      else if (this.boss.type === 'king') { this.showBanner('Король Затмения'); this.hint('king', 'Король бьёт мечом по конусу и делает рывки. Следи за красными метками и уходи рывком [Пробел].'); }
      else { this.showBanner('Пожиратель Света'); this.hint('boss', 'Щит Пожирателя режет урон. Вспышка [L] рядом с ним разрушит щит. Жаровни дают свет.'); }
    }
    WorldMap.update();
    Watcher.update(dt);
    this.checkTriggers();
    const br = this.flags.backrooms; // наступил на тайное место
    if (br && br.state === 'hidden' && this.map.id === 'over' && this.state === 'play' && dist(p.x, p.y, br.x * TILE + 8, br.y * TILE + 10) < 14) Backrooms.offer();
    Clockwork.update(simDt); // лагающая стена, обрушение механизма, ловушки
    Mentor.update(dt); // наставник Орвин ищет героя
    SlimeWorld.update(simDt); // звери, рыбы и лужи Мира Слизней
    Emerald.update(simDt); // осколки Изумрудной Капли: звон рядом, подбор
    SlimeStory.update(simDt); // Хранитель гробниц ищет героя, экскурсия Булька
    NewYear.update(simDt); // Новый год: звон подарков
    ClockTower.update(simDt); // тропа к Часовой башне, маятники, шестерни, стрелка
    if (this.state === 'play') Guide.update(dt);
    if (this.state !== 'play') return;
    this.updateInteraction();
    this.updateDarkness(simDt);
    if (this.map.id === 'winter') updateCold(this, simDt); // вечная зима: холод
    if (this.state !== 'play') return;
    if (this.playTime > 75 && this.quests.q_start.state === 'done') this.hint('map', TouchUI.enabled ? 'Карта мира — кнопка со свитком сверху. Она открывается там, где ты уже побывал.' : 'Карта мира — клавиша [M]. Она открывается там, где ты уже побывал.');
    if (this.map.id === 'over' && isWinter()) this.hint('winter', 'Пришла зима. Озеро у хижины охотника замёрзло, а посреди льда мерцает портал.');
    if (this.victoryT > 0) { this.victoryT -= dt; if (this.victoryT <= 0) this.openHomeRift(); }
    if (this.pendingLevels > 0 && this.state === 'play') this.openLevelUp();
  },
  updateTelegraphs(dt) {
    const p = this.player;
    for (const t of this.telegraphs) {
      t.t -= dt;
      if (t.t <= 0) {
        t.done = true;
        if (t.kind === 'scream') { // крик плакальщицы гасит свет
          Sfx.play('scream'); FX.addTrauma(0.2);
          for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; FX.parts.push({ x: t.x, y: t.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, life: 0.4, max: 0.4, c: pick(['#e8e4f0', '#9cd1ff']), s: 1, g: 0 }); }
          if (dist(t.x, t.y, p.x, p.y) < t.r) hurtPlayer(t.atk, t.x, t.y, { drain: 20 });
          continue;
        }
        if (t.silent) continue; // только метка (место приземления)
        Sfx.play('slam'); FX.addTrauma(0.25);
        FX.burst(t.x, t.y, 16, t.colors || ['#7a3cc9', '#3a1e5a', '#0d0b14', '#c08cff'], 80, 0.5);
        const inCone = t.kind === 'cone' && dist(t.x, t.y, p.x, p.y) < t.r + 4 && Math.abs(angDiff(t.a, Math.atan2(p.y - t.y, p.x - t.x))) < t.spread;
        if (t.kind === 'cone' ? inCone : dist(t.x, t.y, p.x, p.y) < t.r + 3) hurtPlayer(t.atk, t.x, t.y);
      }
    }
    this.telegraphs = this.telegraphs.filter(t => !t.done);
  },
  updateDarkness(dt) {
    if (this.map.id === 'backrooms') return;
    if (!this.flags.lanternLit) return; // до первого огня тьма не призывает теней
    const p = this.player;
    if (this.regionInfo().drain <= 0 || p.light > 0) { this.darkT = Math.max(this.darkT, 6); return; }
    this.darkT -= dt;
    if (this.darkT > 0) return;
    this.darkT = 12;
    if (this.enemies.filter(e => e.summoned).length >= 3) return;
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2, x = p.x + Math.cos(a) * 110, y = p.y + Math.sin(a) * 80;
      if (boxSolid(this.map, x - 5, y - 3, x + 5, y + 3, true)) continue;
      const s = makeEnemy(this.map.id === 'spire' ? 'wraith' : this.map.id === 'winter' ? 'icespirit' : 'shadow', this.map.id === 'spire' ? 10 : this.map.id === 'cave' ? 5 : 3, x, y); s.aggro = true; s.summoned = true;
      this.enemies.push(s); this.toast('Тьма тянется к тебе...', '#c08cff'); break;
    }
  },
  checkTriggers() {
    const p = this.player, id = tget(this.map, Math.floor(p.x / TILE), Math.floor(p.y / TILE));
    if (this.map.id === 'over' && id === T.CAVE_IN) { Sfx.play('door'); this.enterMap('cave', 4 * TILE + 8, 18 * TILE + 10); this.saveGame(); }
    else if (this.map.id === 'cave' && id === T.CAVE_OUT) { Sfx.play('door'); this.enterMap('over', 55 * TILE + 8, 7 * TILE + 10); this.saveGame(); }
    else if (this.map.id === 'cave' && id === T.PORTAL) { Sfx.play('shield'); this.enterMap('spire', 6 * TILE + 8, 22 * TILE + 12); this.saveGame(); }
    else if (this.map.id === 'over' && id === T.GRAVE_GATE) { Sfx.play('door'); this.enterMap('grave', 23 * TILE + 8, 36 * TILE + 12); this.saveGame(); }
    else if (this.map.id === 'grave' && id === T.GATE_OUT) { Sfx.play('door'); this.enterMap('over', 15 * TILE + 8, 44 * TILE + 12); this.saveGame(); }
    else if (this.map.id === 'backrooms' && id === T.BR_EXIT) { Backrooms.exit(); }
    else if (this.map.id === 'spire' && id === T.PORTAL) { Sfx.play('shield'); this.enterMap('cave', 43 * TILE + 8, 20 * TILE + 12); this.saveGame(); }
    else if (this.map.id === 'over' && id === T.SL_PORTAL) SlimeWorld.enter(); // зелёный разлом в Мир Слизней
    else if (this.map.id === 'slime' && id === T.SL_PORTAL) SlimeWorld.exit();
    else if (this.map.id === 'over' && id === T.TW_DOOR) ClockTower.enter(); // тайная дверь Часовой башни
    else if (this.map.id === 'tower' && id === T.CK_RIFT) ClockTower.leave();
    else if (this.map.id === 'over' && id === T.WPORTAL) { // зимний портал на замёрзшем озере
      Sfx.play('shield'); FX.screenFlash(0.6, '#e8f6ff');
      this.enterMap('winter', (WINTER_EXIT.x + 2) * TILE + 8, (WINTER_EXIT.y - 1) * TILE + 12); this.saveGame();
      this.hint('winterIn', 'Здесь вечная зима: тепло тает вне огня. Замёрзнешь — умрёшь. Костры и жаровни согревают, горящий фонарь замедляет холод.');
    }
    else if (this.map.id === 'winter' && id === T.WPORTAL) {
      Sfx.play('shield'); applyWinterOverworld(this.maps.over); // если зима уже кончилась, озеро оттает до выбора места
      const L = this.maps.over.lake, pi = L && L.portal >= 0 ? L.portal : 25 * this.maps.over.w + 47;
      const pos = nearestWalkable(this.maps.over, pi % this.maps.over.w, Math.floor(pi / this.maps.over.w) + 1);
      this.enterMap('over', pos.x, pos.y); this.saveGame();
    }
  },
  checkMushrooms() {
    const p = this.player;
    for (const mu of this.mushrooms) {
      if (mu.taken || dist(mu.x, mu.y, p.x, p.y) > 10) continue;
      mu.taken = true; this.flags.mush[mu.id] = true; p.qitems.mushroom = (p.qitems.mushroom || 0) + 1;
      Sfx.play('ember'); FX.burst(mu.x, mu.y - 4, 10, ['#9cd1ff', '#e8e4f0'], 40, 0.6, -30);
      this.toast(`Светогриб (${p.qitems.mushroom})`, '#9cd1ff');
      const q = this.quests.q_mush;
      if (q.state === 'active' && p.qitems.mushroom === QUESTS.q_mush.count) this.toast('Отнеси светогрибы охотнику Тиму', '#fff4b0');
    }
    this.mushrooms = this.mushrooms.filter(mu => !mu.taken);
  },

  // ---------- взаимодействие ----------
  updateInteraction() {
    const p = this.player; let best = null, bd = 24;
    const consider = (o, label) => { const d = dist(o.x, o.y, p.x, p.y); if (d < bd) { bd = d; best = { o, label }; } };
    for (const n of this.npcs) consider(n, 'Говорить');
    for (const c of this.chests) if (!c.opened) consider(c, 'Открыть');
    for (const f of this.fires) if (f.kind === 'fire') consider(f, f.id === 'fire_village' && this.flags.hasOil && !this.flags.lanternLit ? 'Зажечь фонарь' : 'Отдохнуть');
    for (const c of this.candles) if (!c.lit) consider(c, 'Зажечь (6 света)');
    if (this.homeRift) consider(this.homeRift, 'Шагнуть к трещине');
    Clockwork.consider(consider); ClockTower.consider(consider); NewYear.consider(consider); // Смотритель Времени после победы
    this.prompt = best ? { x: best.o.x, y: best.o.y - (best.o === this.homeRift ? 56 : 30), text: '[E] ' + best.label } : null;
    if (best && tap('use')) {
      const o = best.o;
      if (o === this.homeRift) Ending.approach();
      else if (o.kind === 'npc') this.talk(o);
      else if (o.kind === 'chest') this.openChest(o);
      else if (o.kind === 'candle') tryLightCandle(o);
      else if (o.kind === 'clockped') Clockwork.take();
      else if (o.kind === 'twkeeper') ClockTower.keeperChat();
      else if (o.kind === 'nygift' || o.kind === 'nydaily') NewYear.use(o);
      else if (o.id === 'fire_village' && this.flags.hasOil && !this.flags.lanternLit) this.lightLantern();
      else this.restAt(o);
    }
  },
  // охотник живёт у озера: пока не зима, рассказывает о портале и о часах, что торопят время
  winterRumor() {
    if (isWinter()) return [];
    const cw = this.flags.clockwork;
    return ['Зимой озеро у моей хижины замерзает, и на льду открывается портал в Вечную Зиму.', cw && cw.state === 'done' ? 'Твои часы умеют торопить время. Переведи их на зиму — и озеро встанет.' : 'До зимы ещё далеко... Говорят, есть часы, что умеют торопить время.'];
  },
  say(npcId, lines, onDone) {
    this.dialog = { id: npcId, name: NPCS[npcId].name, lines: lines.map(l => genderFix(TouchUI.fix(l))), i: 0, shown: 0, onDone };
    this.state = 'dialog';
  },
  talk(n) {
    const q = this.quests, p = this.player;
    if (n.id.startsWith('sl_')) return SlimeWorld.talk(this, n); // жители Мира Слизней
    if (n.id === 'hermit') return hermitTalk(this);
    if (n.id === 'frostfather') return NewYear.talk(); // Дед Мороз
    if (n.id === 'digger') {
      if (Emerald.digger(this)) return; // Ефим сплавляет осколки Изумрудной Капли
      const qg = q.q_grave;
      if (qg.state === 'locked') return this.say('digger', ['Эй, Хранител{ь|ьница}! Я Ефим, сторожу это кладбище сорок лет.', 'С тех пор как пришла тьма, мёртвые не спят. А в склепе засел Некромант Свечей.', 'Зажги четыре ритуальные свечи по углам кладбища: Искрой [K] издалека или рукой [E].', 'Когда загорятся все четыре, печать склепа падёт. Но берегись: в темноте Некромант неуязвим.'], () => this.startQuest('q_grave'));
      if (qg.state === 'active' && !this.flags.cryptOpen) return this.say('digger', [`Свечей горит: ${ritualLit()}/4. Ищи их по углам ограды.`, 'Упыри прячутся под свежими холмиками. А огоньки... не верь огонькам: они крадут свет.']);
      if (qg.state === 'active') return this.say('digger', ['Склеп открыт. Некромант будет задувать свечи в зале.', 'Держи гореть хотя бы две, иначе твой меч пройдёт сквозь него.']);
      return this.say('digger', ['Мёртвые снова спят. Спасибо, Хранител{ь|ьница}.', 'Луч, что ты получил{|а}, пробивает тьму насквозь. Жми [U].']);
    }
    if (n.id === 'merchant' && !this.flags.hasOil) {
      if (!this.flags.gotLantern) return this.say('merchant', ['Масло для фонаря? Так у тебя и фонаря нет, стран{ник|ница}.', 'Сходи к Архимагу Оре у замка. У неё хранятся старые фонари.']);
      return this.say('merchant', ['Ох, пустой фонарь и ни монетки... Ладно, первая склянка за счёт заведения.', 'И вот тебе два зелья лечения на первое время. Зажги фонарь от Вечного огня на площади.'], () => {
        this.flags.hasOil = true; p.potions.heal += 2; p.potions.oil += 1;
        Sfx.play('potion'); this.toast('Получено: масло, запасная склянка [6] и 2 зелья', '#ffd84f');
        this.hint('oil', 'Теперь зажги фонарь: подойди к Вечному огню — большому костру в центре площади — и нажми [E].');
      });
    }
    if (n.id === 'merchant') return this.say('merchant', ['Зелья, эликсиры, масло для фонаря. Всё сварено по рецептам древних алхимиков!'], () => Shop.open('potions'));
    if (n.id === 'armorer') return this.say('armorer', ['Броня Тарна держит удар и тени, и стали. Выбирай, стран{ник|ница}.'], () => Shop.open('armor'));
    if (n.id === 'captain' && !this.flags.gotSword) {
      return this.say('captain', ['Стран{ник|ница} из трещины? И без оружия? Так ты и до ворот не дойдёшь.', 'Держи мой старый меч. Служил мне двадцать лет, послужит и тебе. Удар — клавиша [J].'], () => {
        this.flags.gotSword = true;
        if (!p.equipped.weapon) { p.equipped.weapon = fixedItem('old_sword'); p.recalc(); } else p.inventory.push(fixedItem('old_sword'));
        Sfx.play('chest'); this.toast('Получен: Старый меч', '#e8e4f0');
        this.checkStartQuest();
      });
    }
    if (n.id === 'captain') {
      const qr = q.q_rift;
      if (this.flags.riftDead) return this.say('captain', ['Квартал снова наш. Город в долгу перед тобой, стран{ник|ница}.']);
      if (qr.state === 'locked') return this.say('captain', ['Стой! В разрушенном квартале засела тварь. Она вылезла из той же трещины, что и ты.', 'Мои люди её не берут. Убей её, и город заплатит. Говорят, она боится яркого света.'], () => this.startQuest('q_rift'));
      return this.say('captain', ['Тварь ещё там, за обломками стены. Свет — твой лучший щит.']);
    }
    if (n.id === 'mentor') {
      const f = this.flags, clock = p.inventory.some(i => i.relic === 'clock') && (f.clockLevel || 0) < 2 && !f.rewindsLocked;
      return this.say('mentor', [hasSkill('traps') ? 'Ловушки теперь видны тебе, как мне. Чему ещё научить?' : 'Навыки не продаются в лавках, стран{ник|ница}. Только у меня. И помни: в Сердце Часов без Раскрытия ловушек не ходи.', ...(clock ? ['Вижу, у тебя Часы Безвременья. Я могу подтянуть их пружину — будет больше возвратов во времени. Только успей, пока они не кончились.'] : [])], () => Shop.open('mentor'));
    }
    if (n.id === 'eternal') {
      const cw = this.flags.clockwork, rumor = !cw ? [] : cw.state === 'done' ? ['Часы Безвременья у тебя... Переводи их осторожно: время помнит каждую минуту.']
        : ['Слышишь тиканье? Где-то в стенах этого мира спрятаны часы. Камень там дрожит, как отражение в воде.', 'Упрись в такую стену — и пройдёшь насквозь. Только назад придётся бежать.'];
      return this.say('eternal', ['Время здесь течёт иначе, путник.', 'Сердца затмения, звёздные осколки... За них я отдам то, чего не купишь в Аркхольме.', ...rumor], () => Shop.open('eternal'));
    }
    if (n.id === 'smith') {
      const qs = q.q_smith, def = QUESTS.q_smith;
      if (qs.state === 'locked') return this.say('smith', ['Ха, стран{ник|ница} из-за Разлома! Я Гром, лучший оружейник Аркхольма.', 'У меня есть клинки с огнём и морозом внутри. За золото и осколки тьмы.', `Принесёшь ${def.count} кристаллов тьмы — сделаю тебе особый знак.`], () => { this.startQuest('q_smith'); Shop.open('weapons'); });
      if (qs.state === 'active' && p.mats.dark >= def.count) return this.say('smith', ['Вот это кристаллы! Чистая тьма, звенит как струна.', 'Держи Знак Кузнеца. Он сам притягивает свет.'], () => { p.mats.dark -= def.count; this.completeQuest('q_smith'); Shop.open('weapons'); });
      return this.say('smith', [qs.state === 'active' ? `Кристаллов тьмы: ${p.mats.dark}/${def.count}. Их роняют элитные враги и тени.` : 'Сталь, руны и клинки с суперсилами. Выбирай!'], () => Shop.open('weapons'));
    }
    if (n.id === 'guard') {
      if (!this.flags.guardMoved) return this.say('guard', ['Дальше пещера Пожирателя.', 'Без слова Архимага не пущу. Там верная смерть.']);
      return this.say('guard', ['Архимаг за тебя поручилась. Проходи.', 'И держи фонарь поближе к сердцу.']);
    }
    if (n.id === 'hunter') {
      const def = QUESTS.q_mush, have = p.qitems.mushroom || 0;
      if (q.q_mush.state === 'locked') return this.say('hunter', ['Тише... Слышишь шёпот? Это тени в чаще.', 'Их отпугивают светогрибы: они светятся голубым в темноте.', `Принеси мне ${def.count} штук, и я отдам тебе свой охотничий клинок.`, ...this.winterRumor()], () => this.startQuest('q_mush'));
      if (q.q_mush.state === 'active') {
        if (have >= def.count) return this.say('hunter', ['Ого, целая охапка! Теперь у хижины будет светло.', 'Держи клинок. Им я загнал не одну тень.'], () => { p.qitems.mushroom -= def.count; this.completeQuest('q_mush'); });
        return this.say('hunter', [`Светогрибов пока ${have}/${def.count}. Ищи голубое свечение среди деревьев.`]);
      }
      return this.say('hunter', ['Клинок не подвёл? Помни: тень смертна, только если её осветить.', ...this.winterRumor()]);
    }
    // архимаг: вводный квест
    if (!this.flags.gotLantern) return this.say('elder', [
      '{Ещё один странник|Ещё одна странница} из трещины пустоты... Не бойся. Ты в Аркхольме, древнем городе людей.',
      'Пророчество говорило: из Разлома придёт тот, кто понесёт свет. Похоже, это ты.',
      'Возьми этот старый фонарь. Он пуст, но свет в этом мире — и магия, и защита.',
      'Масло найдётся у алхимика Миры: её лавка на западе площади.',
    ], () => {
      this.flags.gotLantern = true;
      if (!p.equipped.lantern) { p.equipped.lantern = fixedItem('old_lantern'); p.recalc(); } else p.inventory.push(fixedItem('old_lantern'));
      Sfx.play('chest'); this.toast('Получен: Старый фонарь (пустой)', '#e8e4f0');
      this.hint('lantern', 'Фонарь пуст. Масло у алхимика Миры: её лавка на западе площади. Золотая стрелка покажет дорогу.');
    });
    if (!this.flags.gatesOpen) return this.say('elder', [
      !this.flags.hasOil ? 'Фонарь пуст. Масло есть у алхимика Миры, её лавка на западе площади.'
        : !this.flags.lanternLit ? 'Зажги фонарь от Вечного огня на площади [E].'
          : 'Без клинка в лес нельзя. Капитан Вейл у разрушенного квартала даст тебе меч.',
      'Пока ты не готов{|а}, стража держит ворота закрытыми.',
    ]);
    // старейшина
    if (this.flags.keeper) return this.say('elder', ['Хранител{ь|ьница} Аркхольма! Город спит спокойно, пока горит твой фонарь.', 'Тьма ещё прячется по углам мира, но короля у неё больше нет.', 'Гром, Тарн и Мира приготовили для тебя кое-что особенное.']);
    if (q.q_king.state === 'done') return this.say('elder', ['Затмение рассеяно. Аркхольм снова видит рассвет.', 'В тронном зале открылась трещина. Я чувствую её даже отсюда.', 'Она ведёт в твой мир. Когда будешь готов{|а}, подойди к ней.']);
    if (q.q_king.state === 'active') return this.say('elder', ['Пожиратель был лишь слугой. Его хозяин, Король Затмения, ждёт в Шпиле за порталом.', 'Его защищают Обелиски Тьмы. Они рушатся только от яркого света.', 'Загляни в лавки: у Грома есть мечи с суперсилами, у Тарна броня, у Миры эликсиры.']);
    if (q.q_boss.state === 'active') return this.say('elder', ['Печать пала... Я чувствую, как Пожиратель шевелится в глубине.', 'Его щит соткан из тьмы. Только Вспышка рядом с ним разорвёт его.', 'Копи свет перед боем. Жаровни в логове помогут.']);
    if (q.q_shard.state === 'active') return this.say('elder', ['Осколок Света спрятан в дальнем зале пещеры. Его стережёт Рыцарь-скелет.', 'Помни: тени неуязвимы, пока твой свет ниже половины.']);
    if (q.q_slimes.state === 'active') {
      const def = QUESTS.q_slimes, prog = q.q_slimes.progress;
      if (prog >= def.count) return this.say('elder', ['Ты справил{ся|ась}! Слизни больше не подползут к нашим стенам.', 'Я велела стражнику Борну пропустить тебя в пещеру на северо-востоке.', 'Найди Осколок Света. Он откроет печать к логову Пожирателя.', 'И ещё: слизни лезли из запертого зелёного разлома. Ключ к нему — Изумрудная Капля, но её разбили на шесть осколков.'], () => {
        this.completeQuest('q_slimes'); this.startQuest('q_shard'); this.flags.guardMoved = true;
        const g = this.npcs.find(x => x.id === 'guard'); if (g) { g.x = 57 * TILE + 8; g.y = 6.5 * TILE + 12; }
      });
      return this.say('elder', [`Слизни всё ещё у наших стен. Осталось: ${def.count - prog}.`, 'Иди по тропе на восток, в Шепчущий лес.']);
    }
    return this.say('elder', [
      'Теперь ты готов{|а} к пути. Слушай внимательно.',
      'В пещере проснулся Пожиратель Света, и тьма ползёт из леса.',
      'Твой фонарь — наша последняя надежда. Свет для тебя и магия, и защита.',
      'Без света тени неуязвимы, а во тьме тебя ранят сильнее. Носи с собой масло [6].',
      'Сначала докажи силу: уничтожь 5 слизней в лесу к востоку.', 'И отдыхай у костров: они хранят твой путь.',
    ], () => this.startQuest('q_slimes'));
  },
  openChest(c) {
    c.opened = true; this.flags.chests[c.id] = true;
    const loot = CHESTS[c.id] || {};
    Sfx.play('chest'); Music.duck(-6, 0.4); FX.burst(c.x, c.y - 8, 14, ['#ffd84f', '#fff4b0', '#ff8c5a'], 60, 0.6, -20);
    const coins = Math.ceil((loot.gold || 0) / 10);
    for (let i = 0; i < coins; i++) dropPickup('coin', c.x, c.y + 4, { amount: Math.round(loot.gold / coins) });
    for (let i = 0; i < (loot.potions || 0); i++) dropPickup('potion', c.x, c.y + 4, { ptype: i % 2 ? 'big' : 'heal' });
    for (const k in loot.mats || {}) dropPickup('mat', c.x, c.y + 4, { mat: k, amount: loot.mats[k] });
    if (loot.item) dropPickup('item', c.x, c.y + 4, { item: makeItem(loot.item.slot, loot.item.ilvl, RAR[loot.item.rarity]) });
    if (loot.shard) {
      this.flags.shard = true; this.toast('Найден Осколок Света!', '#c08cff');
      if (this.quests.q_shard.state === 'active') this.completeQuest('q_shard');
      this.startQuest('q_boss'); this.openSeal(true);
    }
  },
  // первый огонь: фонарь загорается, появляются свет и заклинания
  lightLantern() {
    const p = this.player;
    this.flags.lanternLit = true; p.light = p.stats.maxLight;
    Sfx.play('rest'); FX.screenFlash(0.35, '#fff4b0'); FX.burst(p.x, p.cy, 30, ['#fff4b0', '#ffd84f', '#ff8c5a'], 80, 0.9, -30);
    this.toast('Фонарь горит! Свет — твой обзор, мана и защита', '#ffd84f');
    this.hint('light', 'Свет расходуется вне города. Искра [K] и Вспышка [L] тратят свет. Огни восстанавливают его.');
    if (!p.equipped.weapon) this.hint('sword', 'Осталось оружие. Капитан Вейл стоит на юге, у разрушенного квартала: он отдаст тебе свой меч.', () => !this.player.equipped.weapon);
    this.checkStartQuest();
  },
  checkStartQuest() {
    const f = this.flags;
    if (f.gatesOpen || !f.lanternLit || !this.player.equipped.weapon) return;
    f.gatesOpen = true; setCityGates(true);
    this.completeQuest('q_start');
    this.toast('Ворота Аркхольма открыты!', '#fff4b0'); this.showBanner('Ворота открыты'); Sfx.play('door');
    this.hint('gates', 'Ты готов{|а}. Вернись к Архимагу Оре: у неё есть для тебя задание.');
  },
  startStepText() {
    const f = this.flags, p = this.player;
    if (!f.gotLantern) return 'Фонарь: Архимаг у замка (север)';
    if (!f.hasOil) return 'Масло: алхимик Мира (запад)';
    if (!f.lanternLit) return 'Зажги фонарь у Вечного огня';
    if (!p.equipped.weapon) return 'Меч: капитан Вейл (юг)';
    return 'Ворота открыты';
  },
  // сброс прогресса: сохранение удаляется, игра возвращается в главное меню
  resetProgress() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* хранилище недоступно */ }
    this.player = null; this.map = null; this.boss = null; this.bossActive = false; applyAppearance(DEFAULT_LOOK);
    FX.reset(); Music.duck(-10, 0.8); Sfx.play('death');
    this.state = 'title'; UI.menuCur = 0; UI.titleMsg = 'Прогресс сброшен. Сохранение удалено.'; UI.titleMsgT = 3.5; UI.titleMsgColor = null;
  },
  // после Короля: в тронном зале раскрывается трещина, как в ночь аварии
  openHomeRift() {
    this.homeRift = { kind: 'rift', ...HOME_RIFT };
    Sfx.play('shield'); FX.screenFlash(0.5, '#c08cff'); FX.addTrauma(0.5); Music.duck(-10, 1.5);
    this.showBanner('Трещина домой');
    this.toast('В тронном зале раскрылась трещина', '#c08cff');
    this.hint('homerift', 'Трещина ведёт в твой мир, как в ту ночь на трассе. Подойди к ней [E], когда будешь готов{|а}.');
    this.saveGame();
  },
  restAt(f) {
    const p = this.player;
    p.hp = p.stats.maxHp; p.light = p.stats.maxLight; p.warmth = 100;
    this.rest = { map: this.map.id, x: f.x, y: f.y + 16 };
    this.saveGame();
    Sfx.play('rest'); FX.burst(f.x, f.y - 6, 24, ['#ffd84f', '#ff8c5a', '#fff4b0'], 50, 1, -30);
    this.toast('Отдых у костра: здоровье и свет восстановлены, путь сохранён', '#ffd84f');
  },

  // ---------- квесты ----------
  startQuest(id) {
    const q = this.quests[id]; if (q.state !== 'locked') return;
    q.state = 'active'; q.progress = 0;
    Sfx.play('quest'); this.toast('Новое задание: ' + QUESTS[id].title, '#fff4b0');
  },
  completeQuest(id) {
    const q = this.quests[id], def = QUESTS[id], p = this.player;
    if (q.state === 'done') return;
    q.state = 'done';
    Sfx.play('quest'); Music.duck(-9, 0.7); this.toast('Задание выполнено: ' + def.title, '#8fd14f');
    if (def.gold) { p.gold += def.gold; this.toast('+' + def.gold + ' золота', '#ffd84f'); }
    if (def.potions) { p.potions.heal += def.potions; this.toast('+' + def.potions + ' зелья', '#d13c3c'); }
    if (def.item) {
      const it = fixedItem(def.item);
      if (p.inventory.length < BAG_SIZE) { p.inventory.push(it); this.toast('Награда: ' + it.name + ' (в сумке, [I])', RAR[it.rarity].color); }
      else dropPickup('item', p.x, p.y, { item: it });
    }
    if (def.xp) { this.gainXp(def.xp); FX.text(p.x, p.y - 34, '+' + def.xp + ' XP', '#c08cff', true); }
    if (id === 'q_slimes') Emerald.start(); // слизни лезли из запертого разлома: ключ к нему — Изумрудная Капля
    if (id === 'q_grave') { this.flags.beam = true; this.toast('Новое заклинание: Луч света [U]', '#9cd1ff'); this.hint('beam', 'Луч света [U]: пробивает всех врагов по прямой и зажигает свечи. Стоит 20 света.'); }
  },
  onKill(e) {
    if (e.spawnId !== undefined) {
      const list = this.flags.killed[this.map.id] || (this.flags.killed[this.map.id] = []);
      if (!list.includes(e.spawnId)) list.push(e.spawnId);
    }
    const q = this.quests.q_slimes;
    if (e.type === 'slime' && q.state === 'active') {
      q.progress++;
      if (q.progress === QUESTS.q_slimes.count) this.toast('Слизней достаточно. Вернись к Архимагу', '#fff4b0');
    }
    if (e.def.boss) this.bossDefeated(e);
    this.saveGame(); // автосохранение: убитые и подобранное не пропадут, даже если закрыть игру
  },
  bossDefeated(e) {
    if (SlimeWorld.isBoss(e.type)) return SlimeWorld.bossDefeated(e);
    if (e.type === 'timekeeper') return ClockTower.bossDefeated(e);
    if (e.type === 'snowking') return NewYear.bossDefeated(e);
    this.bossActive = false;
    if (e.type === 'rift' || e.type === 'treant' || e.type === 'frost') { // боссы локаций: редкая награда
      this.flags[e.type + 'Dead'] = true;
      FX.screenFlash(0.5, '#fff4b0'); FX.addTrauma(0.7); FX.stop(0.12); Sfx.play('boss'); Music.duck(-12, 1.2);
      for (let i = 0; i < 3; i++) FX.burst(e.x + rand(-10, 10), e.y - e.bodyOff + rand(-8, 8), 22, e.def.colors, 110, 0.9);
      for (const s of this.enemies) if (s.summoned) s.dead = true;
      if (e.type === 'rift') { this.startQuest('q_rift'); this.completeQuest('q_rift'); }
      if (e.type === 'frost') { this.blizzardT = 0; this.startQuest('q_winter'); this.completeQuest('q_winter'); this.showBanner('Метель стихла'); }
      this.toast(e.def.name + ' повержен!', '#fff4b0');
      return;
    }
    if (e.type === 'boss') { // Пожиратель: портал в финальную локацию
      this.flags.bossDead = true;
      FX.screenFlash(0.8, '#fff4b0'); FX.addTrauma(1); FX.stop(0.15); Sfx.play('boss'); Music.duck(-18, 2);
      for (let i = 0; i < 4; i++) FX.burst(e.x + rand(-16, 16), e.y - 18 + rand(-12, 12), 30, ['#fff4b0', '#ffd84f', '#c08cff', '#ffffff'], 140, 1.2);
      for (const s of this.enemies) if (s.type === 'shadow') s.dead = true;
      this.completeQuest('q_boss'); this.startQuest('q_king'); this.openPortal(true);
      return;
    }
    if (e.type === 'necro') { // Некромант: склеп очищен, награда — Луч света
      this.flags.necroDead = true;
      FX.screenFlash(0.6, '#fff4b0'); FX.addTrauma(0.8); FX.stop(0.12); Sfx.play('boss'); Music.duck(-14, 1.5);
      for (let i = 0; i < 3; i++) FX.burst(e.x + rand(-10, 10), e.y - 14 + rand(-8, 8), 24, ['#fff4b0', '#c08cff', '#ffffff'], 120, 1);
      for (const s of this.enemies) if (s.summoned) s.dead = true;
      for (const c of this.candles) if (c.crypt) c.lit = true;
      this.completeQuest('q_grave');
      return;
    }
    this.flags.kingDead = true;
    FX.screenFlash(1, '#fff4b0'); FX.addTrauma(1); FX.stop(0.15);
    for (let i = 0; i < 4; i++) FX.burst(e.x + rand(-16, 16), e.y - 18 + rand(-12, 12), 30, ['#fff4b0', '#ffd84f', '#c08cff', '#ffffff'], 140, 1.2);
    Sfx.play('boss'); Music.duck(-18, 2);
    for (const s of this.enemies) if (s.type === 'wraith' || s.type === 'obelisk' || s.summoned) s.dead = true;
    this.projs = this.projs.filter(q => q.owner !== 'enemy'); this.telegraphs = [];
    this.completeQuest('q_king');
    this.victoryT = 3.2;
  },

  // ---------- прогрессия ----------
  gainXp(n) {
    const p = this.player;
    if (p.level >= MAX_LEVEL) return;
    p.xp += n;
    while (p.level < MAX_LEVEL && p.xp >= xpToNext(p.level)) { p.xp -= xpToNext(p.level); p.level++; this.pendingLevels++; }
    if (p.level >= MAX_LEVEL) p.xp = 0;
  },
  openLevelUp() {
    const p = this.player;
    p.recalc(); p.hp = p.stats.maxHp; p.light = p.stats.maxLight;
    const pool = PERKS.slice(); this.perkChoices = [];
    while (this.perkChoices.length < 3) this.perkChoices.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    this.perkCur = 1; this.state = 'levelup';
    Sfx.play('level'); Music.duck(-9, 0.8); FX.burst(p.x, p.cy, 30, ['#fff4b0', '#c08cff', '#ffd84f'], 90, 0.9); Effects.rays(p.x, p.y); FX.anim('levelup', p.x, p.y - 30, 14);
  },
  choosePerk(pk) {
    const p = this.player;
    p.perks.push(pk.id); p.recalc(); p.hp = p.stats.maxHp; p.light = p.stats.maxLight;
    this.pendingLevels--; Sfx.play('confirm'); this.toast('Получен дар: ' + pk.name, '#c08cff');
    if (this.pendingLevels > 0) this.openLevelUp(); else this.state = 'play';
  },

  // ---------- смерть ----------
  playerDied() {
    if (Clockwork.coll && this.map && this.map.id === 'clock') return Clockwork.fail('hp');
    this.lostGold = Math.floor(this.player.gold * 0.2);
    this.player.gold -= this.lostGold;
    this.state = 'dead'; this.stateT = 0; Sfx.play('death'); Music.duck(-14, 1.2); FX.addTrauma(0.8);
  },
  respawn() {
    if (this.map && this.map.id === 'backrooms') { Backrooms.lost(); this.toast('Закулисье отпустило тебя... навсегда.', '#d6c46a'); }
    const p = this.player, f = this.flags;
    if (f.slimeArrived && !f.slimeHome && (!this.rest || this.rest.map !== 'slime')) this.rest = SlimeWorld.restPoint(); // из Мира Слизней домой — только через Часы
    const r = this.rest;
    p.resetTimers(); p.hp = p.stats.maxHp; p.light = p.stats.maxLight; p.warmth = 100; this.deathCause = null;
    this.enterMap(r.map, r.x, r.y);
    this.state = 'play'; this.saveGame();
  },
};
