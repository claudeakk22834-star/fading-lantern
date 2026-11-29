'use strict';
// ============================================================
// Путеводная стрелка вводного задания: фонарь у Архимага, масло у Миры, Вечный огонь, меч у капитана, снова Архимаг.
// Цель на экране — над ней качается золотая стрелка. Цель за краем — стрелка у края экрана в её сторону и имя.
// На карте мира цель отмечена золотым ромбом. Упёрся в закрытые ворота — напоминание, что делать дальше.
// ============================================================
const GUIDE_STEPS = [
  { done: f => f.gotLantern, id: 'elder', name: 'Архимаг Ора' },
  { done: f => f.hasOil, id: 'merchant', name: 'Алхимик Мира' },
  { done: f => f.lanternLit, id: 'fire_village', name: 'Вечный огонь', off: 26 },
  { done: (f, p) => !!p.equipped.weapon, id: 'captain', name: 'Капитан Вейл' },
  { done: (f, p, q) => q.q_slimes.state !== 'locked', id: 'elder', name: 'Архимаг Ора' },
];

// пиксельная стрелка с контуром, смотрит по углу a (0 — вправо)
function drawArrowPx(u, x, y, a, col) {
  const cs = Math.cos(a), sn = Math.sin(a);
  const shape = (ax, ay, g) => (ax >= -1 - g && ax <= 4 + g && Math.abs(ay) <= (4 + g - ax) * 0.9 + g * 0.3) || (ax >= -5 - g && ax < -1 && Math.abs(ay) <= 1.2 + g);
  for (const [g, c] of [[1, '#0d0b14'], [0, col]]) {
    u.fillStyle = c;
    for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
      const ax = i * cs + j * sn, ay = -i * sn + j * cs;
      if (shape(ax, ay, g)) u.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1);
    }
  }
}

const Guide = {
  gateT: 0,
  step() {
    const g = Game;
    if (!g.player || !g.flags || !g.quests || !g.quests.q_slimes) return null;
    return GUIDE_STEPS.find(s => !s.done(g.flags, g.player, g.quests)) || null;
  },
  // где цель: живой житель на карте или его место из описания карты
  target() {
    const s = this.step(); if (!s) return null;
    const g = Game, live = g.map && g.map.id === 'over' && (g.npcs.find(n => n.id === s.id) || g.fires.find(f => f.id === s.id));
    if (live) return { map: 'over', x: live.x, y: live.y, name: s.name, off: s.off };
    const o = g.maps.over.objs.find(q => q.id === s.id); if (!o) return null;
    const pos = objPx(o);
    return { map: 'over', x: pos.x, y: pos.y, name: s.name, off: s.off };
  },
  // упёрся в закрытые ворота города — подсказать, что ещё нужно
  update(dt) {
    const g = Game, f = g.flags, p = g.player;
    this.gateT -= dt;
    if (f.gatesOpen || !g.map || g.map.id !== 'over' || this.gateT > 0) return;
    const east = Math.abs(p.x - (CITY.x1 * TILE + 8)) < 22 && p.y > 22 * TILE - 4 && p.y < 26 * TILE + 8;
    const south = Math.abs(p.y - (CITY.y1 * TILE + 8)) < 22 && p.x > 14 * TILE - 4 && p.x < 17 * TILE + 4;
    if (!east && !south) return;
    this.gateT = 6; Sfx.play('deny');
    g.toast('Ворота закрыты. ' + g.startStepText(), '#ff8c5a');
  },
  draw(u, camX, camY) {
    const g = Game; if (g.state !== 'play' || !g.player || !g.map) return;
    const tg = Clockwork.exitTarget() || this.target();
    if (!tg || tg.map !== g.map.id) return;
    const p = g.player, t = g.time, col = tg.color || '#ffd84f';
    if (dist(p.x, p.y, tg.x, tg.y) < 40) return; // рядом уже видна подсказка [E]
    const sx = tg.x - camX, fy = tg.y - camY, sy = fy - (tg.off || 30), bob = Math.round(Math.sin(t * 5) * 2);
    if (sx > 8 && sx < W - 8 && fy > 4 && fy < H - 4) { // цель на экране
      if (sy > 12) drawArrowPx(u, sx, sy - 4 + bob, Math.PI / 2, col); // стрелка вниз над головой
      else drawArrowPx(u, sx, fy + 10 - bob, -Math.PI / 2, col); // у верхнего края — под ногами, смотрит вверх
      return;
    }
    // цель за краем: стрелка у края экрана в её сторону
    const T_ = TouchUI.enabled, hintOn = g.hintText && g.hintT > 0; // панель подсказки внизу: стрелка встаёт над ней
    const top = T_ ? 54 : 46, bot = hintOn ? (T_ ? 90 : 100) : H - (T_ ? 56 : 36), L = T_ ? 72 : 12, R = W - (T_ ? 72 : 26);
    const px0 = p.x - camX, py0 = p.y - 8 - camY, a = Math.atan2(sy - py0, sx - px0), cs = Math.cos(a), sn = Math.sin(a);
    const tx = cs > 0 ? (R - px0) / cs : cs < 0 ? (L - px0) / cs : 1e9, ty = sn > 0 ? (bot - py0) / sn : sn < 0 ? (top - py0) / sn : 1e9, k = Math.max(0, Math.min(tx, ty));
    const ex = clamp(px0 + cs * k, L, R), ey = clamp(py0 + sn * k, top, bot);
    u.fillStyle = 'rgba(13,11,20,0.72)'; pixelCircle(u, ex, ey, 7);
    drawArrowPx(u, ex + cs, ey + sn, a, Math.sin(t * 6) > 0 ? col : '#fff4b0');
    const tw = textWidth(u, tg.name, 4), lx = clamp(ex, tw / 2 + 4, W - tw / 2 - 4), ly = ey + (sn < -0.3 ? 9 : -15);
    u.fillStyle = 'rgba(13,11,20,0.75)'; u.fillRect(Math.round(lx - tw / 2 - 2), Math.round(ly - 1), Math.round(tw + 4), 7);
    drawText(u, tg.name, lx, ly, 4, col, 'center');
  },
};
