// ===== WARCAMP — deploy + battle + rewards, and the shop =====
G.FIELD_H = 272; G.ZONE_X = 300;

G.BattleScene = (kind, col = 0) => {
  const RN = G.Run, s = RN.s, seed = (s.seed + s.visited.length * 977 + s.stats.wins * 31) | 0;
  const enemies = RN.enemyArmy(kind, col), FH = G.FIELD_H;
  let placed = [], B = null, phase = 'deploy', speed = 1, spellSel = null, used = new Set(), res = null, ghost = null, rt = 0;
  const build = () => { B = G.Battle({ biome: s.stage, seed, allies: placed, enemies, atkMul: RN.has('whetstone') ? 1.15 : 1, tutorial: kind === 'tutorial' }); };
  build();
  const cost = () => placed.reduce((a, p) => a + G.UNITS[p.card.id].cost, 0);
  const inHand = () => s.hand.filter((c) => !placed.some((p) => p.card === c));
  const title = { tutorial: 'First Skirmish', battle: 'Battle', elite: 'Fortress Assault', boss: 'BOSS', tame: 'Wild Beast' }[kind];

  function tryPlace(card, x, y) {
    if (y > FH - 8 || x > G.ZONE_X) return false;
    if (cost() + G.UNITS[card.id].cost > RN.teamMax()) { G.toast(`Not enough team size (${cost()}/${RN.teamMax()})`, '#ff7a7a'); G.Sfx.play('deny'); return false; }
    placed.push({ card, x: Math.max(20, Math.min(G.ZONE_X - 10, x)), y: Math.max(36, Math.min(FH - 14, y)) }); build(); G.Sfx.play('place'); return true;
  }
  function autoDeploy() {
    const cards = inHand().sort((a, b) => G.UNITS[b.id].cost * (b.tier || 1) - G.UNITS[a.id].cost * (a.tier || 1));
    for (const cd of cards) {
      const d = G.UNITS[cd.id]; if (cost() + d.cost > RN.teamMax()) continue;
      const n = placed.length, x = d.ranged ? 90 + (n % 2) * 30 : d.rogue ? 200 : 230 + (n % 2) * 30, y = 60 + ((n * 67) % 180);
      placed.push({ card: cd, x, y });
    }
    build(); G.Sfx.play('place');
  }
  function startDrag(card, fromPlaced) {
    G.input.drag = {
      move: (x, y) => { ghost = { card, x, y }; },
      drop: (x, y, moved) => {
        ghost = null;
        if (!moved && !fromPlaced) { G.showCard(card, []); return; }
        if (!tryPlace(card, x, y) && fromPlaced) { build(); G.Sfx.play('card'); }
      },
    };
    ghost = { card, x: G.input.x, y: G.input.y };
  }
  function finish() {
    const won = B.winner === 0;
    res = { won, lines: [], total: 0, shown: 0, t: 0, tame: null };
    s.stats.kills += B.units.filter((u) => u.team === 1 && !u.alive).length;
    if (won) {
      res.lines = RN.reward(B.survivingCards().size, kind);
      res.total = res.lines.reduce((a, l) => a + l[1], 0);
      s.money += res.total; s.stats.wins++;
      if (kind === 'tame') { const w = enemies[0].card; res.tame = { card: { id: w.id, kind: 'unit', tier: w.tier }, ok: RN.rnd() < 0.5, rolled: false }; }
    }
    if (kind === 'tutorial') { s.started = true; RN.genMap(); }
    RN.save();
  }
  function cont() {
    if (!res.won) { if (kind === 'tame') { G.go(G.MapScene()); return; } RN.clear(); G.go(G.GameOverScene('Your army was routed.')); return; }
    if (res.tame && res.tame.ok) { const r = RN.addCard(res.tame.card); if (!r.ok) G.toast(r.msg + ' — the beast wanders off', '#ff7a7a'); }
    RN.save();
    if (kind === 'boss') { G.go(G.StageClearScene()); return; }
    if (kind === 'tame') { G.go(G.MapScene()); return; }
    RN.newShop(false); s.afterShop = 'map'; G.go(G.ShopScene());
  }

  return {
    update(dt) {
      if (phase === 'deploy') { B.update(dt); return; }
      const steps = speed; for (let i = 0; i < steps; i++) B.update(Math.min(dt, 1 / 30));
      if (phase === 'fight' && B.over && B.endT <= 0) { phase = 'result'; finish(); }
      if (res) { res.t += dt; const n = Math.min(res.lines.length, Math.floor(res.t / 0.35)); while (res.shown < n) { res.shown++; G.Sfx.play('coin'); } }
    },
    draw(c, t) {
      G.drawBattle(c, B, t);
      // header
      c.fillStyle = 'rgba(10,6,12,0.55)'; c.fillRect(0, 0, G.W, 16);
      G.txt(c, `${G.BIOMES[s.stage].stage} · ${title}`, 6, 8, kind === 'boss' ? '#ff6a5a' : '#fff', 9);
      G.drawMoney(c, 200, 8, 9);
      if (phase !== 'deploy') { const a = B.units.filter((u) => u.alive && u.team === 0).length, e = B.units.filter((u) => u.alive && u.team === 1).length; G.txt(c, `${a}`, 300, 8, '#6aa8ff', 10, 'right'); G.txt(c, 'vs', 310, 8, '#cfc6d8', 8, 'center'); G.txt(c, `${e}`, 320, 8, '#ff6a6a', 10); }
      if (phase === 'deploy') drawDeploy(c, t); else drawFight(c, t);
      if (res) drawResult(c, t);
    },
    tapEmpty(x, y) { if (phase === 'fight' && spellSel && y < FH) { B.castSpell(spellSel.id, x, y); used.add(spellSel.uid); spellSel = null; } },
  };

  function bar(c) {
    const gr = c.createLinearGradient(0, FH, 0, G.H); gr.addColorStop(0, '#3a2a22'); gr.addColorStop(1, '#22160f'); c.fillStyle = gr; c.fillRect(0, FH, G.W, G.H - FH);
    c.fillStyle = '#140c10'; c.fillRect(0, FH, G.W, 2); c.fillStyle = '#5a4030'; c.fillRect(0, FH + 2, G.W, 1);
  }
  function drawDeploy(c, t) {
    // zones
    c.fillStyle = `rgba(61,120,255,${ghost ? 0.18 : 0.08})`; c.fillRect(6, 18, G.ZONE_X - 6, FH - 22);
    c.strokeStyle = 'rgba(120,170,255,0.7)'; c.setLineDash([4, 3]); c.strokeRect(6.5, 18.5, G.ZONE_X - 7, FH - 23); c.setLineDash([]);
    c.fillStyle = 'rgba(255,60,60,0.06)'; c.fillRect(340, 18, 294, FH - 22);
    G.txt(c, 'YOUR SIDE', 12, 26, '#9ac0ff', 7); G.txt(c, 'ENEMY', 628, 26, '#ff9a9a', 7, 'right');
    // tap enemies for info
    const seen = new Set();
    for (const u of B.units) if (u.team === 1 && !seen.has(u.card.uid)) { seen.add(u.card.uid); G.hit(u.x - 12, u.y - u.spr.h - 4, 24, u.spr.h + 8, { click: () => G.showCard(Object.assign({ kind: 'unit' }, u.card), [], u.card.boss ? 'Leader of this army' : 'Enemy') }); }
    // placed groups: drag to move
    for (const p of placed) {
      c.strokeStyle = '#ffffff'; c.globalAlpha = 0.35 + Math.sin(t * 4) * 0.15; c.beginPath(); c.ellipse(p.x, p.y + 2, 16, 7, 0, 0, 7); c.stroke(); c.globalAlpha = 1;
      G.hit(p.x - 18, p.y - 22, 36, 32, { down: () => { placed = placed.filter((q) => q !== p); build(); startDrag(p.card, true); } });
    }
    bar(c);
    // hand
    const hand = inHand(); let x = 8;
    hand.forEach((cd) => { const hov = G.over(x, FH + 10, 46, 64), afford = cost() + G.UNITS[cd.id].cost <= RN.teamMax();
      G.drawCard(c, cd, x, FH + 12 - (hov ? 6 : 0), 46, 64, { time: t, dim: !afford });
      const cx = x; G.hit(x, FH + 8, 46, 70, { down: () => startDrag(cd, false) }); x += 49; });
    if (!hand.length && !placed.length) G.txt(c, 'No units! Visit a shop.', 12, FH + 40, '#ff9a9a', 9);
    s.spells.forEach((sp, i) => { const sx = 8 + hand.length * 49 + 10 + i * 36; G.drawCard(c, sp, sx, FH + 20, 32, 46, { time: t, dim: true }); G.hit(sx, FH + 20, 32, 46, { click: () => G.showCard(sp, []) }); });
    // team size + buttons
    const mx = 470;
    G.txt(c, 'TEAM SIZE', mx, FH + 14, '#b8d0ff', 7);
    const tm = RN.teamMax(), cu = cost(); for (let i = 0; i < tm; i++) { c.fillStyle = '#140c10'; c.fillRect(mx + i * 9, FH + 22, 8, 8); c.fillStyle = i < cu ? '#3d8bff' : '#3a3040'; c.fillRect(mx + i * 9 + 1, FH + 23, 6, 6); }
    G.txt(c, `${cu}/${tm}`, mx + tm * 9 + 4, FH + 26, '#fff', 8);
    G.button(c, 'Auto', mx, FH + 40, 50, 22, '#5a4a6a', autoDeploy, { disabled: !inHand().length });
    G.button(c, 'FIGHT!', mx + 58, FH + 36, 100, 30, '#c0402a', () => { phase = 'fight'; B.start(); }, { disabled: !placed.length, size: 13 });
    if (kind === 'tutorial' && !placed.length) { const k = (t % 1.6) / 1.6; G.txt(c, 'Drag your card onto the blue zone ↑', 60, FH - 12 - k * 6, '#ffd23a', 10); }
    if (ghost) {
      const ok = ghost.y < FH && ghost.x < G.ZONE_X;
      c.fillStyle = ok ? 'rgba(80,150,255,0.35)' : 'rgba(255,80,80,0.3)'; c.beginPath(); c.ellipse(ghost.x, ghost.y, 20, 9, 0, 0, 7); c.fill();
      G.drawCard(c, ghost.card, ghost.x - 20, ghost.y - 66, 40, 56, { time: t });
    }
  }
  function drawFight(c, t) {
    if (spellSel && G.input.y < FH) { const sp = G.SPELLS[spellSel.id], r = sp.radius > 200 ? 30 : sp.radius; c.strokeStyle = '#ffd23a'; c.lineWidth = 1; c.setLineDash([3, 2]); c.beginPath(); c.ellipse(G.input.x, G.input.y, r, r * 0.55, 0, 0, 7); c.stroke(); c.setLineDash([]); }
    bar(c);
    // your cards: alive counts
    let x = 8;
    placed.forEach((p) => { const alive = B.units.filter((u) => u.alive && u.team === 0 && u.card === p.card).length;
      G.drawCard(c, p.card, x, FH + 12, 40, 56, { time: t, dim: !alive }); if (!alive) c.drawImage(G.icons.skull, x + 12, FH + 28, 16, 16); else { c.fillStyle = '#140c10'; c.fillRect(x + 13, FH + 2, 14, 9); G.txt(c, `${alive}`, x + 20, FH + 6.5, '#7dff8a', 8, 'center', false); } x += 43; });
    // spells: tap, then tap the battlefield
    x += 10; G.txt(c, s.spells.length ? 'SPELLS' : '', x, FH + 8, '#d8c8ff', 7);
    s.spells.forEach((sp) => { const u = used.has(sp.uid), sel = spellSel === sp;
      G.drawCard(c, sp, x, FH + 12 - (sel ? 6 : 0), 40, 56, { time: t, dim: u || B.over, sel });
      if (!u && !B.over) G.hit(x, FH + 8, 40, 64, { click: () => { spellSel = sel ? null : sp; G.Sfx.play('card'); } }); x += 43; });
    if (spellSel) G.txt(c, `Tap the battlefield to cast ${G.SPELLS[spellSel.id].name}`, G.W / 2, FH - 10, '#ffd23a', 9, 'center');
    G.button(c, `${speed}x`, 560, FH + 14, 70, 24, '#5a4a6a', () => (speed = speed % 3 + 1));
    G.txt(c, `${Math.floor(B.time)}s`, 595, FH + 54, B.time > 60 ? '#ff6a5a' : '#cfc6d8', 8, 'center');
    if (B.time > 60) G.txt(c, 'SUDDEN DEATH', G.W / 2, 28, '#ff4a4a', 10, 'center');
  }
  function drawResult(c, t) {
    c.fillStyle = 'rgba(8,4,10,0.6)'; c.fillRect(0, 0, G.W, G.H);
    const w = 300, h = 200, x = (G.W - w) / 2, y = 60;
    G.panel(c, x, y, w, h, '#241a2c', '#140c10', res.won ? '#ffd23a' : '#ff4a4a');
    G.hit(x, y, w, h, { click: () => {} });
    if (!res.won) {
      G.txt(c, kind === 'tame' ? 'The beast escaped' : 'DEFEAT', G.W / 2, y + 40, '#ff6a5a', 22, 'center');
      G.txt(c, kind === 'tame' ? 'No reward this time, but your camp stands.' : 'Your camp has fallen. The run is over.', G.W / 2, y + 80, '#d8c0c0', 9, 'center');
      G.button(c, kind === 'tame' ? 'Back to map' : 'Continue', G.W / 2 - 60, y + h - 40, 120, 26, '#7a4a3a', cont); return;
    }
    G.txt(c, kind === 'tame' ? 'Beast defeated!' : 'Territory claimed!', G.W / 2, y + 24, '#ffd23a', 16, 'center');
    res.lines.slice(0, res.shown).forEach(([l, v], i) => { G.txt(c, l, x + 20, y + 52 + i * 16, '#e8dcc0', 9); G.txt(c, `+$${v}`, x + w - 20, y + 52 + i * 16, '#ffd23a', 10, 'right'); });
    const done = res.shown >= res.lines.length;
    if (done) G.txt(c, `Total  +$${res.total}`, x + w - 20, y + 52 + res.lines.length * 16 + 6, '#fff', 12, 'right');
    if (done && res.tame) {
      const ty = y + 128, rolled = res.t > res.lines.length * 0.35 + 1.2;
      if (!rolled) G.txt(c, 'Attempting to tame' + '.'.repeat(1 + ((t * 4) | 0) % 3), G.W / 2, ty + 10, '#cfe4ff', 10, 'center');
      else { if (!res.tame.rolled) { res.tame.rolled = true; G.Sfx.play(res.tame.ok ? 'tierup' : 'deny'); }
        G.txt(c, res.tame.ok ? `Tamed! ${G.UNITS[res.tame.card.id].name} joins your army` : 'It broke free and fled (50% chance)', G.W / 2, ty + 10, res.tame.ok ? '#7dff8a' : '#ff9a9a', 10, 'center'); }
      if (!rolled) return;
    }
    if (done) G.button(c, kind === 'boss' ? 'Claim the stage' : kind === 'tame' ? 'Back to map' : 'To the shop', G.W / 2 - 65, y + h - 36, 130, 26, '#3d8b4a', cont);
  }
};

// ---------- SHOP (Balatro layout: rerollable cards on top, relic bottom-left, packs bottom-right) ----------
G.ShopScene = () => {
  const RN = G.Run, s = RN.s; if (!s.shop) RN.newShop(false);
  s.resumeShop = true; RN.save();
  let flip = 1;
  const shop = s.shop, sh = () => shop;
  const buyCard = (slot) => {
    if (s.money < slot.price) { G.toast('Not enough gold', '#ff7a7a'); G.Sfx.play('deny'); return; }
    const r = RN.addCard(slot.card); if (!r.ok) { G.toast(r.msg, '#ff7a7a'); G.Sfx.play('deny'); return; }
    s.money -= slot.price; slot.sold = true; G.Sfx.play(r.merged ? 'tierup' : 'buy');
    if (r.merged) G.toast(`${G.cardDef(r.merged).name} evolved to Tier ${r.merged.tier}!`, '#ffd23a'); RN.save();
  };
  const reroll = () => { const cst = RN.rerollCost(shop); if (s.money < cst) { G.toast('Not enough gold', '#ff7a7a'); G.Sfx.play('deny'); return; } s.money -= cst; sh().rerolls++; RN.fillSlots(); flip = 0; G.Sfx.play('reroll'); RN.save(); };
  const next = () => { s.shop = null; s.resumeShop = false; if (!s.map) RN.genMap(); RN.save(); G.go(G.MapScene()); };
  return {
    update(dt) { flip = Math.min(1, flip + dt * 3); },
    draw(c, t) {
      // tavern backdrop
      const gr = c.createLinearGradient(0, 0, 0, G.H); gr.addColorStop(0, '#3a2418'); gr.addColorStop(1, '#1e120c'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
      c.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 0; y < G.H; y += 14) c.fillRect(0, y, G.W, 1);
      // sidebar
      G.panel(c, 6, 6, 136, 276, '#2a1e30', '#140c10');
      G.txt(c, sh().special ? 'RARE MERCHANT' : 'WAR CAMP SHOP', 74, 20, sh().special ? '#ffc531' : '#fff', 10, 'center');
      G.txt(c, `Stage ${G.BIOMES[s.stage].stage}`, 74, 36, '#cfc6d8', 8, 'center');
      G.panel(c, 14, 46, 120, 34, '#1a1220'); G.drawMoney(c, 24, 63, 16);
      G.txt(c, `Team size ${RN.teamMax()}`, 18, 94, '#b8d0ff', 8);
      G.txt(c, `Units ${s.hand.length}/10`, 18, 108, '#cfc6d8', 8); G.txt(c, `Spells ${s.spells.length}/${RN.spellMax()}`, 80, 108, '#cfc6d8', 8);
      s.relics.forEach((r, i) => { const rx = 16 + (i % 6) * 20, ry = 120 + ((i / 6) | 0) * 20; c.drawImage(G.icons[G.RELICS[r].icon], rx, ry, 16, 16); G.hit(rx, ry, 16, 16, { click: () => G.toast(`${G.RELICS[r].name}: ${G.RELICS[r].desc}`) }); });
      const rc = RN.rerollCost(shop);
      G.button(c, `Reroll $${rc}`, 16, 196, 116, 30, '#3d8b4a', reroll, { disabled: s.money < rc, size: 11 });
      G.button(c, 'Next Round', 16, 236, 116, 34, '#c0602a', next, { size: 12 });
      // rerollable card row
      G.panel(c, 150, 6, 484, 150, '#2a1e30', '#140c10');
      const n = sh().slots.length, cw = 72, ch = 102, gap = 18, x0 = 150 + (484 - (n * cw + (n - 1) * gap)) / 2;
      sh().slots.forEach((sl, i) => {
        const x = x0 + i * (cw + gap), y = 16, k = Math.min(1, Math.max(0, flip * 1.6 - i * 0.15)), sx = Math.abs(Math.cos(k * Math.PI));
        if (sl.sold) { c.strokeStyle = 'rgba(255,255,255,0.12)'; c.setLineDash([3, 3]); c.strokeRect(x + 0.5, y + 0.5, cw, ch); c.setLineDash([]); G.txt(c, 'SOLD', x + cw / 2, y + ch / 2, '#6a5a70', 9, 'center'); return; }
        const hov = G.over(x, y, cw, ch), yy = y + Math.sin(t * 2 + i) * 1.5 - (hov ? 3 : 0);
        c.save(); c.translate(x + cw / 2, 0); c.scale(Math.max(0.05, sx), 1);
        if (k > 0.5) G.drawCard(c, sl.card, -cw / 2, yy, cw, ch, { time: t }); else G.drawCardBack(c, -cw / 2, yy, cw, ch, '#6a4a8a');
        c.restore();
        G.panel(c, x + 14, y + ch + 8, cw - 28, 16, '#1a1220'); G.txt(c, `$${sl.price}`, x + cw / 2, y + ch + 16, s.money >= sl.price ? '#ffd23a' : '#a05a4a', 10, 'center');
        const st = RN.canAdd(sl.card); if (st === 'merge') G.txt(c, 'EVOLVE', x + cw / 2, y + ch + 32, '#7dff8a', 7, 'center');
        G.hit(x, y, cw, ch + 26, { click: () => G.showCard(sl.card, [{ label: `Buy $${sl.price}`, fn: () => buyCard(sl), disabled: s.money < sl.price }], st === 'merge' ? 'Buying this evolves your copy!' : st !== 'ok' ? st : '') });
      });
      // relic (bottom-left) + packs (bottom-right)
      G.panel(c, 150, 162, 200, 120, '#2a1e30', '#140c10'); G.txt(c, 'RELIC', 160, 174, '#ffc531', 8);
      if (sh().relic) {
        const r = G.RELICS[sh().relic], x = 162, y = 182;
        G.drawRelic(c, r, x, y, 64, 88, t);
        G.txt(c, r.name, 236, 196, '#fff', 9); const words = r.desc.split(' '); let line = '', ly = 212; for (const w of words) { if ((line + w).length > 22) { G.txt(c, line, 236, ly, '#d8cce0', 7); ly += 10; line = ''; } line += w + ' '; } G.txt(c, line, 236, ly, '#d8cce0', 7);
        G.button(c, '$20', 236, 250, 60, 20, '#b08a2a', () => { if (s.money < 20) { G.toast('Not enough gold', '#ff7a7a'); G.Sfx.play('deny'); return; } s.money -= 20; s.relics.push(sh().relic); sh().relic = null; G.Sfx.play('tierup'); RN.save(); }, { disabled: s.money < 20 });
      } else G.txt(c, sh().special ? 'No relics here' : 'Sold out', 250, 222, '#6a5a70', 9, 'center');
      G.panel(c, 358, 162, 276, 120, '#2a1e30', '#140c10'); G.txt(c, 'BOOSTER PACKS', 368, 174, '#ffc531', 8);
      sh().packs.forEach((p, i) => {
        const x = 372 + i * 130, y = 184;
        if (p.sold) { G.txt(c, 'SOLD', x + 30, y + 40, '#6a5a70', 9, 'center'); return; }
        const hov = G.over(x, y, 60, 84);
        G.drawCardBack(c, x, y - (hov ? 3 : 0) + Math.sin(t * 2 + i * 2) * 1.5, 60, 84, p.kind === 'spell' ? '#3d6bff' : '#c0402a', p.kind === 'spell' ? 'MAGIC' : 'CREATURE');
        G.txt(c, p.kind === 'spell' ? 'Magic Pack' : 'Creature Pack', x + 66, y + 12, '#fff', 8); G.txt(c, p.kind === 'spell' ? '1 of 3 spells' : '1 of 4 units', x + 66, y + 26, '#cfc6d8', 7);
        G.button(c, `$${p.price}`, x + 66, y + 56, 50, 20, '#b08a2a', () => { if (s.money < p.price) return; s.money -= p.price; p.sold = true; RN.save(); G.go(G.PackScene(p.kind, RN.packCards(p.kind), { after: () => G.go(G.ShopScene()) })); }, { disabled: s.money < p.price });
      });
      if (!sh().packs.length) G.txt(c, 'The merchant sells no packs', 496, 222, '#6a5a70', 9, 'center');
      G.drawHandStrip(c, t, 294);
    },
  };
};
G.drawRelic = (c, r, x, y, w, h, t) => {
  c.fillStyle = '#140c10'; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = '#c8a040'; c.fillRect(x, y, w, h);
  const gr = c.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, w); gr.addColorStop(0, '#4a3a5a'); gr.addColorStop(1, '#1a1220'); c.fillStyle = gr; c.fillRect(x + 3, y + 3, w - 6, h - 6);
  const s = 3; c.drawImage(G.icons[r.icon], x + w / 2 - 8 * s, y + h / 2 - 8 * s + Math.sin(t * 2) * 2, 16 * s, 16 * s);
};
