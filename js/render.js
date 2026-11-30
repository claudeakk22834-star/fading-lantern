'use strict';
// ============================================================
// Рендер: мир в буфер 320x180, тьма, свечение, UI в полном разрешении; запуск цикла
// ============================================================
Object.assign(Game, {
  collectLights(camX, camY) {
    const p = this.player, t = this.time, L = [];
    const lp = p.lanternPos();
    L.push({ x: lp.x, y: lp.y, r: (p.light > 0 ? p.lightRadius() : 22) + Math.sin(t * 9) * 1.2 + Math.sin(t * 23) * 0.6, tint: 'rgba(255,190,90,0.07)' });
    for (const f of this.fires) {
      const big = f.kind === 'fire';
      L.push({ x: f.x, y: f.y - 6, r: (big ? 66 : 46) + Math.sin(t * 7 + f.x) * 2, tint: 'rgba(255,140,60,0.1)' });
    }
    for (const l of this.map.lights) if (!l.broken && !(l.flicker && Math.sin(t * 23 + l.x) > 0.75)) L.push({ x: l.x, y: l.y, r: l.r + (l.warm ? Math.sin(t * 5 + l.x) : 0), tint: l.violet ? 'rgba(192,140,255,0.1)' : l.warm ? 'rgba(255,200,100,0.08)' : l.cold ? 'rgba(156,209,255,0.12)' : null });
    for (const pr of this.projs) if (pr.kind === 'bolt') L.push({ x: pr.x, y: pr.y, r: 24, tint: 'rgba(255,140,60,0.12)' });
    for (const it of this.pickups) {
      if (it.kind === 'ember') L.push({ x: it.x, y: it.y - 4, r: 10 });
      else if (it.kind === 'item' && it.item.rarity !== 'common') L.push({ x: it.x, y: it.y - 6, r: 14 });
    }
    for (const cd of this.candles) if (cd.lit) L.push({ x: cd.x, y: cd.y - 12, r: 34 + Math.sin(t * 9 + cd.x) * 1.5, tint: 'rgba(255,170,80,0.1)' });
    for (const e of this.enemies) if (e.type === 'wisp' && !e.dead) L.push({ x: e.x, y: e.y - 10, r: 18, tint: 'rgba(156,209,255,0.12)' });
    for (const mu of this.mushrooms) L.push({ x: mu.x, y: mu.y - 4, r: 13 + Math.sin(t * 3 + mu.x) * 1.5, tint: 'rgba(156,209,255,0.12)' });
    NewYear.lights(L, t); // ёлка и подарки
    Emerald.lights(L, t); // зелёный ореол осколков Капли
    for (const l of this.tempLights) L.push({ x: l.x, y: l.y, r: l.r * clamp(l.life / 0.3, 0, 1) + 10 });
    if (this.homeRift) L.push({ x: this.homeRift.x, y: this.homeRift.y - 14, r: 46 + Math.sin(t * 2) * 2, tint: 'rgba(192,140,255,0.12)' });
    if (this.boss && !this.boss.dead && !this.boss.shield) L.push({ x: this.boss.x, y: this.boss.y - 20, r: 34, tint: 'rgba(255,244,176,0.08)' });
    if (this.extraLights) this.extraLights(L);
    return L.filter(l => l.x - camX > -l.r && l.y - camY > -l.r && l.x - camX < W + l.r && l.y - camY < H + l.r);
  },
  renderDarkness(camX, camY) {
    dctx.globalCompositeOperation = 'source-over';
    dctx.clearRect(0, 0, W, H);
    dctx.fillStyle = `rgba(6,4,14,${this.ambient.toFixed(3)})`; dctx.fillRect(0, 0, W, H);
    const lights = this.collectLights(camX, camY);
    // ступенчатые пиксельные круги: 3 полосы яркости
    dctx.globalCompositeOperation = 'destination-out';
    for (const l of lights) {
      const x = l.x - camX, y = l.y - camY;
      dctx.fillStyle = 'rgba(0,0,0,0.38)'; pixelCircle(dctx, x, y, l.r);
      dctx.fillStyle = 'rgba(0,0,0,0.55)'; pixelCircle(dctx, x, y, l.r * 0.76);
      dctx.fillStyle = 'rgba(0,0,0,1)'; pixelCircle(dctx, x, y, l.r * 0.52);
    }
    dctx.globalCompositeOperation = 'source-over';
    for (const l of lights) if (l.tint) { dctx.fillStyle = l.tint; pixelCircle(dctx, l.x - camX, l.y - camY, l.r * 0.6); }
  },
  render() {
    const t = this.time;
    if (this.state === 'intro') { // вступительная катсцена
      staged(bctx, () => Intro.draw(bctx), '#000'); this.blit();
      vctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); staged(vctx, () => Intro.drawUI(vctx));
      return;
    }
    if (this.state === 'ending') { // концовки и титры
      staged(bctx, () => Ending.draw(bctx), '#000'); this.blit();
      vctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); staged(vctx, () => Ending.drawUI(vctx));
      return;
    }
    if (this.state === 'create') { // создание героя
      Creator.drawBg(bctx, t); this.blit();
      vctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); staged(vctx, () => Creator.draw(vctx));
      return;
    }
    if (this.onTitle()) {
      UI.drawTitleWorld(bctx, t);
      this.blit();
      vctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      if (this.state === 'title') UI.drawTitle(vctx); else if (this.state === 'settings') Settings.draw(vctx); else staged(vctx, () => UI.drawControls(vctx), 'rgba(13,11,20,0.94)');
      return;
    }
    const camX = Math.round(this.cam.x) + FX.shakeX, camY = Math.round(this.cam.y) + FX.shakeY;
    const c = bctx;
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    if (this.map.id === 'clock' || this.map.id === 'tower') Clockwork.drawBg(c, camX, camY, t); // шестерни и маятники под мостками (и в Часовой башне)
    drawMap(c, this.map, camX, camY, t);
    Clockwork.drawFloorFx(c, camX, camY, t); // стена со сбоем, трещины, падающие плиты
    SlimeWorld.drawFloor(c, camX, camY, t); // лужи кислоты, следы улиток
    ClockTower.drawFloor(c, camX, camY, t); // стрелка Зала стрелок
    for (const tg of this.telegraphs) this.drawTelegraph(c, tg, camX, camY, false);
    if (this.boss && this.boss.type === 'king' && this.bossActive) drawKingAura(c, this.boss, camX, camY);
    // объекты, отсортированные по Y
    const list = [];
    for (const f of this.fires) list.push({ y: f.y, d: () => {
      if (f.kind === 'brazier') { c.fillStyle = PAL['n']; c.fillRect(Math.round(f.x - 6 - camX), Math.round(f.y - 4 - camY), 12, 5); c.fillStyle = PAL['0']; c.fillRect(Math.round(f.x - 4 - camX), Math.round(f.y + 1 - camY), 8, 2); if (!drawSheet(c, 'brazierFire', t * 10 + f.x, f.x - camX, f.y - 4 - 11 - camY)) drawFire(c, f.x - camX, f.y - 3 - camY, t + f.x, 0.6); }
      else if (!drawSheet(c, 'bonfire', t * 10 + f.x, f.x - camX, f.y + 2 - 20 - camY)) drawFire(c, f.x - camX, f.y - camY, t + f.x, 1); // огонь из Blender, запасной — процедурный
    } });
    for (const ch of this.chests) list.push({ y: ch.y, d: () => drawSprite(c, ch.opened ? SPR.chestOpen : SPR.chest, ch.x, ch.y + 2, camX, camY) });
    for (const d of this.decor) list.push({ y: d.y + (d.type === 'fountain' ? 4 : -20), d: () => drawDecor(c, d, camX, camY, t) });
    for (const cd of this.candles) list.push({ y: cd.y, d: () => drawCandle(c, cd, camX, camY, t) });
    for (const mu of this.mushrooms) list.push({ y: mu.y, d: () => c.drawImage(SPR.icon.mushroom.img, Math.round(mu.x - 4 - camX), Math.round(mu.y - 8 - camY)) });
    for (const n of this.npcs) list.push({ y: n.y, d: () => { const fr = SPR[NPCS[n.id].sprite][n.dir]; drawShadow(c, n.x, n.y, camX, camY); drawSprite(c, fr[n.walk ? Math.floor(n.anim * 8) % fr.length : 0], n.x, n.y, camX, camY); } }); // идущий житель шагает
    if (this.extraDraw) this.extraDraw(list, c, camX, camY, t);
    Watcher.addToList(list, c, camX, camY); // силуэт Наблюдателя вдалеке // доп. объекты (живой мир наблюдателя в тестовой версии)
    addIcePortals(list, c, camX, camY, t); // анимированный ледяной портал (спрайт-лист из Blender)
    addVoidPortals(list, c, camX, camY, t); // фиолетовый портал логова и Шпиля
    Clockwork.addToList(list, c, camX, camY, t); // часы на пьедестале
    SlimeWorld.addToList(list, c, camX, camY, t); // звери-слизни и рыбы
    Emerald.addToList(list, c, camX, camY, t); // осколки Изумрудной Капли
    NewYear.addToList(list, c, camX, camY, t); // ёлка, подарки
    ClockTower.addToList(list, c, camX, camY, t); // маятники и пилы башни
    for (const it of this.pickups) list.push({ y: it.y, d: () => drawPickup(c, it, camX, camY) });
    for (const e of this.enemies) list.push({ y: e.y, d: () => drawEnemy(c, e, camX, camY) });
    for (const a of this.afterimages) list.push({ y: a.y - 1, d: () => drawSprite(c, SPR.hero[a.dir][0], a.x, a.y, camX, camY, true, a.life / 0.22 * 0.45) });
    const p = this.player;
    if (this.state !== 'noclip' && !Clockwork.hidePlayer()) list.push({ y: p.y, d: () => p.draw(c, camX, camY) });
    for (const a of this.almonds) list.push({ y: a.y, d: () => drawAlmond(c, a, camX, camY, t) });
    list.sort((a, b) => a.y - b.y);
    for (const o of list) o.d();
    for (const pr of this.projs) drawProjectile(c, pr, camX, camY, false);
    for (const b of this.beams) drawBeamFx(c, b, camX, camY, false);
    FX.drawParticles(c, camX, camY);
    Effects.draw(c, camX, camY, false);
    // тьма
    this.renderDarkness(camX, camY);
    c.drawImage(dark, 0, 0);
    // свечение поверх тьмы: глаза, снаряды, телеграфы, сердцевины огня
    for (const e of this.enemies) drawEnemyGlow(c, e, camX, camY);
    Effects.draw(c, camX, camY, true);
    Watcher.drawRim(c, camX, camY);
    Clockwork.drawGlow(c, camX, camY, t);
    Emerald.drawGlow(c, camX, camY, t); // столб света над осколком виден и в темноте
    NewYear.drawGlow(c, camX, camY, t); // гирлянды и огни ёлки
    ClockTower.drawGlow(c, camX, camY, t); // золотая тропа к башне
    SlimeStory.drawWorld(c, camX, camY, t); // летящие осколки, огромные часы, портал и слизни в катсценах
    if (this.state !== 'noclip') drawLanternGlow(c, p, camX, camY); // ореол фонаря в руке
    FX.drawAnims(c, camX, camY); // вспышка, взрывы, искры удара (Blender)
    for (const cd of this.candles) drawCandleGlow(c, cd, camX, camY, t);
    if (this.map.id === 'backrooms') drawLamps(c, this.map, camX, camY, t);
    for (const z of this.zaps) drawZap(c, z, camX, camY);
    if (this.arrivalT > 0) drawArrival(c, camX, camY, t);
    if (this.homeRift) drawHomeRift(c, camX, camY, t);
    for (const b of this.beams) drawBeamFx(c, b, camX, camY, true);
    Effects.drawBeams(c, camX, camY);
    for (const pr of this.projs) if (pr.kind !== 'bone') drawProjectile(c, pr, camX, camY, true);
    for (const tg of this.telegraphs) this.drawTelegraph(c, tg, camX, camY, true);
    for (const mu of this.mushrooms) { c.fillStyle = Math.sin(t * 4 + mu.x) > 0 ? '#e8e4f0' : '#9cd1ff'; c.fillRect(Math.round(mu.x - 1 - camX), Math.round(mu.y - 6 - camY), 2, 1); }
    if (this.boss && !this.boss.dead && this.bossActive) { const b = this.boss; drawBossEye(c, Math.round(b.x - camX), Math.round(b.y - 22 + Math.sin(b.anim * 2) * 2 - camY), Math.atan2(p.cy - b.y + 20, p.x - b.x), b.eyeOpen, b.shield); }
    if (this.blizzardT > 0 && this.map.id === 'winter') drawBlizzard(c, t, this.blizzardT); // вьюга Хозяйки
    if (this.state === 'noclip') Backrooms.drawNoclip(c, camX, camY);
    if (this.state === 'clockin') Clockwork.drawTrans(c);
    if (this.state === 'rewind') Clockwork.drawRewind(c);
    if (this.state === 'timeshift') TimeShift.draw(c);
    if (this.state === 'homeshift') SlimeStory.drawHome(c);
    if (FX.flash > 0) { c.globalAlpha = clamp(FX.flash, 0, 1); c.fillStyle = FX.flashColor; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    this.blit();
    // UI-слой
    const u = vctx;
    u.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    FX.drawTexts(u, camX, camY);
    if (this.state === 'play') UI.drawPrompt(u, this.prompt, camX, camY);
    UI.drawVignette(u);
    if (this.state !== 'rewind' && this.state !== 'mentor' && !SlimeStory.hidesHud()) UI.drawHUD(u);
    if (this.state === 'mentor') Mentor.drawBars(u); // катсцена: рамки кадра
    SlimeStory.drawUI(u); // рамки и подписи катсцен пути к слизням
    Guide.draw(u, camX, camY); // золотая стрелка к цели
    Clockwork.drawHUD(u); // таймер обрушения
    switch (this.state) {
      case 'dialog': UI.drawDialog(u); break;
      case 'inventory': staged(u, () => Inventory.draw(u), 'rgba(7,5,12,0.6)'); break;
      case 'map': staged(u, () => WorldMap.draw(u), 'rgba(7,5,12,0.82)'); break;
      case 'shop': staged(u, () => Shop.draw(u), 'rgba(7,5,12,0.6)'); break;
      case 'settings': Settings.draw(u); break;
      case 'choice': Backrooms.drawChoice(u); break;
      case 'clock': staged(u, () => ClockUI.draw(u), 'rgba(7,5,12,0.6)'); break;
      case 'dropgame': staged(u, () => DropGame.draw(u), 'rgba(7,5,12,0.86)'); break;
      case 'rewind': Clockwork.drawRewindUI(u); break;
      case 'levelup': staged(u, () => UI.drawLevelUp(u), 'rgba(13,11,20,0.75)'); break;
      case 'pause': UI.drawPause(u); break;
      case 'controls': staged(u, () => UI.drawControls(u), 'rgba(13,11,20,0.94)'); break;
      case 'dead': UI.drawDead(u); break;
      case 'endchoice': Ending.drawChoice(u); break;
    }
    if (this.fade > 0) { u.fillStyle = `rgba(0,0,0,${this.fade})`; u.fillRect(0, 0, W, H); }
    Lag.draw(u); // сбой «сервера»
  },
  drawTelegraph(c, tg, camX, camY, glow) {
    const x = tg.x - camX, y = tg.y - camY, k = 1 - tg.t / tg.max;
    if (tg.kind === 'scream') { // волна крика расходится от плакальщицы
      c.fillStyle = glow ? (Math.sin(this.time * 24) > 0 ? '#e8e4f0' : '#9cd1ff') : 'rgba(156,209,255,0.35)';
      pixelRing(c, x, y, glow ? tg.r : Math.max(2, tg.r * k), glow ? 0.15 : 0.08);
      return;
    }
    if (tg.kind === 'cone') { // сектор удара мечом: заполняется по мере замаха
      c.fillStyle = glow ? (Math.sin(this.time * 20) > 0 ? '#ff5a5a' : '#c08cff') : 'rgba(209,60,60,0.22)';
      for (let a = tg.a - tg.spread; a <= tg.a + tg.spread; a += glow ? 0.05 : 0.04) {
        if (glow) { c.fillRect(Math.round(x + Math.cos(a) * tg.r), Math.round(y + Math.sin(a) * tg.r), 1, 1); continue; }
        for (let r = 6; r < tg.r * k; r += 2) c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 1);
      }
      if (glow) for (const a of [tg.a - tg.spread, tg.a + tg.spread]) for (let r = 6; r < tg.r; r += 3) c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 1);
      return;
    }
    if (!glow) { c.fillStyle = tg.col ? hexA(tg.col, 0.22) : 'rgba(209,60,60,0.25)'; pixelCircle(c, x, y, tg.r * k); return; }
    c.fillStyle = tg.col ? (Math.sin(this.time * 20) > 0 ? tg.col : '#ffffff') : Math.sin(this.time * 20) > 0 ? '#ff5a5a' : '#c08cff';
    pixelRing(c, x, y, tg.r, 0.2);
  },
  blit() {
    vctx.setTransform(1, 0, 0, 1, 0, 0);
    vctx.imageSmoothingEnabled = false;
    vctx.drawImage(buf, 0, 0, view.width, view.height);
  },
});

// ---------- запуск ----------
Game.init();
let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  if (Input.carry.size) { for (const c of Input.carry) Input.pressed.add(c); Input.carry.clear(); }
  try {
    TouchUI.update();
    if (TouchUI.portrait()) TouchUI.drawRotate(); // вертикальный телефон: пауза до поворота
    else { Game.update(dt); Game.render(); }
  }
  catch (err) { console.error(err); }
  Input.endFrame(); endMouseFrame();
  requestAnimationFrame(frame);
}
if (document.fonts && document.fonts.load) document.fonts.load('8px "Press Start 2P"', 'Фонарь Lantern 0-9 ★·—').catch(() => {}); // кириллица и латиница: шрифт лежит в assets/fonts
requestAnimationFrame(frame);
