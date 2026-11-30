'use strict';
// ============================================================
// Карта мира: открывается по мере исследования и сохраняется вместе с игрой.
// Цвет клетки — средний цвет её тайла, поэтому новые локации появляются на карте сами.
// ============================================================
const MAP_EXITS = () => [T.CAVE_IN, T.CAVE_OUT, T.PORTAL, T.GRAVE_GATE, T.GATE_OUT, T.WPORTAL, T.SL_PORTAL];
const MAP_LEGEND = [
  ['you', 'ты здесь'], ['goal', 'цель'], ['mark', 'отметка'], ['fire', 'костёр'], ['exit', 'переход'], ['chest', 'сундук'], ['npc', 'житель'], ['boss', 'опасность'], ['emerald', 'осколок Капли'],
];

const WorldMap = {
  explored: {},  // id карты → Uint8Array(w*h): 1 — клетка открыта
  cache: {},     // id карты → готовая картинка карты (1 пиксель = 1 клетка)
  colors: {},    // id тайла → средний цвет
  lastTile: null, t: 0,

  reset() { this.explored = {}; this.cache = {}; this.lastTile = null; },
  grid(m) {
    let g = this.explored[m.id];
    if (!g || g.length !== m.w * m.h) g = this.explored[m.id] = new Uint8Array(m.w * m.h);
    return g;
  },
  reveal(m, cx, cy, r) {
    const g = this.grid(m); let changed = false;
    for (let y = Math.max(0, cy - r); y <= Math.min(m.h - 1, cy + r); y++)
      for (let x = Math.max(0, cx - r); x <= Math.min(m.w - 1, cx + r); x++) {
        const i = y * m.w + x;
        if (!g[i] && (x - cx) ** 2 + (y - cy) ** 2 <= r * r + r) { g[i] = 1; changed = true; }
      }
    if (changed && this.cache[m.id]) this.cache[m.id].dirty = true;
  },
  // каждый кадр игры: открываем клетки вокруг героя, когда он перешёл на новую клетку
  update() {
    const g = Game, m = g.map, p = g.player;
    if (!m || !p || isSecretMap(m.id)) return;
    const tx = Math.floor(p.x / TILE), ty = Math.floor(p.y / TILE), key = m.id + ':' + tx + ':' + ty;
    if (key === this.lastTile) return;
    this.lastTile = key;
    this.reveal(m, tx, ty, p.light > 0 ? 6 : 4); // без света видно меньше
  },

  // ---------- сохранение: битовая маска в base64 ----------
  save() {
    const out = {};
    for (const id in this.explored) {
      if (isSecretMap(id)) continue;
      const g = this.explored[id]; let s = '';
      for (let i = 0; i < g.length; i += 8) { let b = 0; for (let k = 0; k < 8; k++) if (g[i + k]) b |= 1 << k; s += String.fromCharCode(b); }
      out[id] = btoa(s);
    }
    return out;
  },
  load(data) {
    this.reset();
    if (!data) return;
    for (const id in data) {
      const m = Game.maps[id]; if (!m) continue;
      let s; try { s = atob(data[id]); } catch (e) { continue; }
      const g = this.grid(m);
      for (let i = 0; i < g.length; i++) g[i] = (s.charCodeAt(i >> 3) >> (i & 7)) & 1;
    }
  },
  percent(m) {
    const g = this.grid(m); let open = 0, all = 0;
    for (let i = 0; i < g.length; i++) if (!SOLID.has(m.t[i])) { all++; if (g[i]) open++; }
    return all ? Math.round(open / all * 100) : 0;
  },

  // ---------- картинка карты ----------
  tileColor(id) {
    if (this.colors[id]) return this.colors[id];
    const arr = TILESET[id], cv = Array.isArray(arr) ? arr[0] : arr;
    let c = [26, 20, 38];
    if (cv && cv.getContext) {
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      let r = 0, gg = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
      if (n) c = [r / n, gg / n, b / n];
    }
    if (SOLID.has(id)) c = c.map(v => v * 0.62); // стены и деревья темнее, проходы читаются
    else { const lum = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; if (lum < 95) c = c.map(v => Math.min(255, v * Math.min(2.4, 95 / Math.max(lum, 1)))); } // тёмный пол пещер и Шпиля светлее
    return (this.colors[id] = c.map(Math.round));
  },
  image(m) {
    let cc = this.cache[m.id];
    if (!cc || cc.w !== m.w || cc.h !== m.h) cc = this.cache[m.id] = { cv: makeCanvas(m.w, m.h), w: m.w, h: m.h, dirty: true };
    if (!cc.dirty) return cc.cv;
    const x = cc.cv.getContext('2d'), img = x.createImageData(m.w, m.h), g = this.grid(m), d = img.data;
    for (let ty = 0; ty < m.h; ty++) for (let tx = 0; tx < m.w; tx++) {
      const i = ty * m.w + tx;
      let c;
      if (g[i]) {
        c = this.tileColor(m.t[i]);
        const edge = (tx > 0 && !g[i - 1]) || (tx < m.w - 1 && !g[i + 1]) || (ty > 0 && !g[i - m.w]) || (ty < m.h - 1 && !g[i + m.w]);
        if (edge) c = c.map(v => v * 0.6); // мягкий край тумана
      } else c = (tx + ty) % 2 ? [13, 11, 20] : [19, 14, 30]; // туман: шахматка
      d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255;
    }
    x.putImageData(img, 0, 0); cc.dirty = false;
    return cc.cv;
  },

  // ---------- экран карты ----------
  open() {
    if (!Game.map) return;
    for (const id in this.cache) this.cache[id].dirty = true; // тайлы могли поменяться: озеро замёрзло, печать пала
    this.t = 0; this.pct = isSecretMap(Game.map.id) ? 0 : this.percent(Game.map);
    Game.state = 'map'; Sfx.play('select');
  },
  close() { Game.state = 'play'; Sfx.play('select'); },
  updateScreen(dt) {
    this.t += dt;
    if (this.t > 0.1 && (tap('map') || tap('back') || tap('inv') || tap('pause') || tap('use') || clickedZone() === 'tclose')) this.close();
  },
  markers(m) {
    const g = Game, out = [], seen = this.grid(m), at = (x, y) => seen[y * m.w + x];
    const add = (kind, tx, ty) => { if (tx >= 0 && ty >= 0 && tx < m.w && ty < m.h && at(tx, ty)) out.push({ kind, tx, ty }); };
    const exits = new Set(MAP_EXITS().filter(v => v !== undefined));
    const placed = [];
    for (let i = 0; i < m.t.length; i++) if (exits.has(m.t[i])) {
      const tx = i % m.w, ty = Math.floor(i / m.w);
      if (placed.some(q => Math.abs(q[0] - tx) + Math.abs(q[1] - ty) < 3)) continue; // широкие ворота — одна метка
      placed.push([tx, ty]); add('exit', tx, ty);
    }
    for (const o of m.objs) {
      if (o.kind === 'fire') add(g.rest && g.rest.map === m.id && Math.abs(g.rest.x - (o.x * TILE + 8)) < 24 && Math.abs(g.rest.y - (o.y * TILE + 12)) < 40 ? 'rest' : 'fire', Math.floor(o.x), Math.floor(o.y));
      else if (o.kind === 'chest' && !g.flags.chests[o.id]) add('chest', Math.floor(o.x), Math.floor(o.y));
    }
    if (m === g.map) {
      for (const n of g.npcs) add('npc', Math.floor(n.x / TILE), Math.floor(n.y / TILE));
      for (const e of g.enemies) if (e.def.boss && !e.dead) add('boss', Math.floor(e.x / TILE), Math.floor(e.y / TILE));
    }
    const tm = g.timeMark; // отметка Часов Безвременья
    if (tm && tm.map === m.id) out.push({ kind: 'mark', tx: Math.floor(tm.x / TILE), ty: Math.floor(tm.y / TILE) });
    NewYear.mapMarkers(m, add, out); // Морозная лощина и ёлка — цели новогоднего задания
    Emerald.mapMarkers(m, add); // ненайденный осколок Изумрудной Капли — там, где герой уже прошёл
    const sp = g.flags.slimePortal; // открывшийся разлом к слизням отмечен целью, пока в него не вошли
    if (sp && !g.flags.slimeVisited && m.id === 'over') out.push({ kind: 'goal', tx: sp.x, ty: sp.y });
    const gt = Guide.target(); // цель вводного задания — видна даже в тумане
    if (gt && gt.map === m.id) out.push({ kind: 'goal', tx: Math.floor(gt.x / TILE), ty: Math.floor(gt.y / TILE) });
    return out;
  },
  drawMarker(u, kind, cx, cy, t) {
    const dot = (x, y, w, h, c) => { u.fillStyle = c; u.fillRect(x, y, w, h); };
    switch (kind) {
      case 'fire': case 'rest':
        dot(cx - 2, cy - 3, 5, 6, '#0d0b14'); dot(cx - 1, cy - 1, 3, 3, '#ff8c5a'); dot(cx, cy - 2, 1, 1, '#ffd84f'); dot(cx, cy, 1, 1, '#fff4b0');
        if (kind === 'rest') { u.fillStyle = Math.sin(t * 4) > 0 ? '#8fd14f' : '#3c8a3f'; for (const [dx, dy] of [[-3, -4], [3, -4], [-3, 3], [3, 3]]) u.fillRect(cx + dx, cy + dy, 1, 1); }
        break;
      case 'exit':
        dot(cx - 1, cy - 3, 3, 7, '#0d0b14'); dot(cx - 3, cy - 1, 7, 3, '#0d0b14');
        dot(cx, cy - 2, 1, 5, '#c08cff'); dot(cx - 2, cy, 5, 1, '#c08cff'); dot(cx - 1, cy - 1, 3, 3, '#c08cff'); dot(cx, cy, 1, 1, '#ffffff');
        break;
      case 'chest':
        dot(cx - 2, cy - 2, 5, 4, '#0d0b14'); dot(cx - 1, cy - 1, 3, 2, '#c9824a'); dot(cx, cy - 1, 1, 1, '#ffd84f');
        break;
      case 'npc':
        dot(cx - 1, cy - 1, 3, 3, '#0d0b14'); dot(cx, cy, 1, 1, '#e8e4f0');
        break;
      case 'boss':
        dot(cx - 2, cy - 2, 5, 5, '#0d0b14');
        u.fillStyle = Math.sin(t * 6) > 0 ? '#ff5a5a' : '#d13c3c';
        for (const [dx, dy] of [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]) u.fillRect(cx + dx, cy + dy, 1, 1);
        break;
      case 'goal': {
        const s = Math.sin(t * 5) > 0 ? 3 : 2;
        u.fillStyle = '#0d0b14'; for (let k = -s - 1; k <= s + 1; k++) u.fillRect(cx - (s + 1 - Math.abs(k)), cy + k, (s + 1 - Math.abs(k)) * 2 + 1, 1);
        u.fillStyle = '#ffd84f'; for (let k = -s; k <= s; k++) u.fillRect(cx - (s - Math.abs(k)), cy + k, (s - Math.abs(k)) * 2 + 1, 1);
        u.fillStyle = '#fff4b0'; u.fillRect(cx, cy - s + 1, 1, 1);
        break;
      }
      case 'emerald': // осколок Изумрудной Капли: зелёный ромбик с искрой
        dot(cx - 2, cy - 3, 5, 7, '#0d0b14'); dot(cx - 1, cy - 2, 3, 5, '#3c8a3f'); dot(cx, cy - 3, 1, 7, '#0d0b14'); dot(cx, cy - 2, 1, 5, Math.sin(t * 5) > 0 ? '#8fd14f' : '#3c8a3f'); dot(cx - 1, cy - 1, 1, 1, '#e8e4f0');
        break;
      case 'mark': // песочные часы
        dot(cx - 2, cy - 3, 5, 7, '#0d0b14'); dot(cx - 1, cy - 2, 3, 1, '#c08cff'); dot(cx, cy - 1, 1, 2, '#c08cff'); dot(cx - 1, cy + 1, 3, 2, Math.sin(t * 4) > 0 ? '#c08cff' : '#7a3cc9');
        break;
      case 'you':
        dot(cx - 2, cy - 2, 5, 5, '#0d0b14');
        dot(cx - 1, cy - 1, 3, 3, Math.sin(t * 8) > 0 ? '#fff4b0' : '#ffd84f');
        break;
    }
  },
  draw(u) {
    const g = Game, m = g.map, t = g.time, p = g.player;
    const bx = 6, by = 18, bw = 200, bh = 154;
    u.fillStyle = 'rgba(7,5,12,0.92)'; u.fillRect(0, 0, 320, H);
    drawText(u, 'КАРТА МИРА', bx + 2, 6, 8, '#fff4b0');
    UI.statusFrame(u, bx, by, bw, bh);
    if (isSecretMap(m.id)) { // в Закулисье и Сердце Часов карта не работает
      for (let i = 0; i < 900; i++) { u.fillStyle = Math.random() < 0.5 ? '#2a2238' : '#4a3f5c'; u.fillRect(bx + 4 + Math.floor(Math.random() * (bw - 8)), by + 4 + Math.floor(Math.random() * (bh - 8)), 2, 1); }
      drawText(u, 'НЕТ СИГНАЛА', bx + bw / 2, by + bh / 2 - 6, 8, Math.sin(t * 3) > 0 ? '#e8e4f0' : '#8a7f9a', 'center');
      drawText(u, 'Этого места нет ни на одной карте', bx + bw / 2, by + bh / 2 + 8, 4, '#8a7f9a', 'center');
    } else {
      const s = Math.min(3, Math.floor((bw - 6) / m.w), Math.floor((bh - 6) / m.h)), mw = m.w * s, mh = m.h * s;
      const ox = bx + Math.floor((bw - mw) / 2), oy = by + Math.floor((bh - mh) / 2);
      u.imageSmoothingEnabled = false;
      u.drawImage(this.image(m), ox, oy, mw, mh);
      const cx = tx => ox + tx * s + Math.floor(s / 2), cy = ty => oy + ty * s + Math.floor(s / 2);
      for (const mk of this.markers(m)) this.drawMarker(u, mk.kind, cx(mk.tx), cy(mk.ty), t);
      if (typeof Watcher !== 'undefined') Watcher.drawOnMap(u, m, cx, cy, t); // кто-то стоит вдалеке
      this.drawMarker(u, 'you', cx(Math.floor(p.x / TILE)), cy(Math.floor(p.y / TILE)), t);
    }
    // правая колонка: где ты, сколько открыто, легенда
    const rx = bx + bw + 8, rw = 320 - rx - 6;
    drawText(u, m.name || '', rx, by + 2, 6, '#fff4b0');
    let y = by + 12;
    for (const line of wrapText(u, REGIONS[g.region] ? REGIONS[g.region].name : '', rw, 4)) { drawText(u, line, rx, y, 4, '#c9c4d6'); y += 7; }
    y += 3;
    drawText(u, isSecretMap(m.id) ? 'Открыто: ???' : 'Открыто: ' + this.pct + '%', rx, y, 5, '#8a7f9a');
    y += 9; u.fillStyle = '#1a1426'; u.fillRect(rx, y, rw - 4, 3);
    if (!isSecretMap(m.id)) { u.fillStyle = '#8fd14f'; u.fillRect(rx, y, Math.round((rw - 4) * this.pct / 100), 3); }
    y += 10;
    for (const [k, label] of MAP_LEGEND) { this.drawMarker(u, k, rx + 3, y + 2, t); drawText(u, label, rx + 10, y, 4, '#c9c4d6'); y += 9; }
    drawText(u, 'Зелёные уголки —', rx, y + 2, 4, '#8fd14f'); drawText(u, 'место отдыха', rx, y + 9, 4, '#8fd14f');
    drawText(u, TouchUI.enabled ? 'Коснись, чтобы закрыть' : '[M] закрыть', rx, H - 12, 4, '#8a7f9a');
    if (TouchUI.enabled) TouchUI.smallBtn(u, 'tclose', 300, 4, 14, 11, 'X');
  },
};
