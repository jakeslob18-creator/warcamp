// ===== WARCAMP — main loop, popups, title, packs, map, events =====
const RN = G.Run;
G.time = 0;
G.go = (scene) => { G.fade = { t: 0.25, next: scene }; };
G.toast = (s, col = '#fff') => { G.toasts = (G.toasts || []).concat([{ s, col, t: 1.6 }]); };

// ---------- popups ----------
G.popup = null;
G.showCard = (card, actions = [], extra) => { G.popup = { card, actions, extra }; G.Sfx.play('card'); };
function drawPopup(c, t) {
  const p = G.popup; if (!p) return;
  c.fillStyle = 'rgba(8,4,10,0.72)'; c.fillRect(0, 0, G.W, G.H);
  G.hit(0, 0, G.W, G.H, { click: () => (G.popup = null) });
  if (p.draw) { p.draw(c, t); return; }
  const card = p.card, def = G.cardDef(card), spell = card.kind === 'spell';
  const cw = 132, ch = 184, cx = 150, cy = (G.H - ch) / 2 - 8;
  G.drawCard(c, card, cx, cy + Math.sin(t * 2) * 2, cw, ch, { time: t });
  const x = 310, w = 260; let y = cy;
  G.panel(c, x - 8, y - 6, w + 16, ch + 12, '#241a2c');
  G.hit(x - 8, y - 6, w + 16, ch + 12, { click: () => {} });
  const rar = G.RAR[def.rarity];
  G.txt(c, def.name, x, y + 8, '#fff', 13);
  G.txt(c, `${rar.name}${spell ? ' Spell' : ' · ' + def.race}${card.tier > 1 ? ' · Tier ' + card.tier : ''}`, x, y + 24, rar.color, 8);
  y += 40;
  const wrap = (s, yy, col = '#d8cce0') => { const words = s.split(' '); let line = ''; for (const wd of words) { if ((line + wd).length * 4.3 > w) { G.txt(c, line, x, yy, col, 8); yy += 11; line = ''; } line += wd + ' '; } G.txt(c, line, x, yy, col, 8); return yy + 13; };
  if (spell) { y = wrap(def.desc, y); y = wrap(`Cast once per battle: tap the spell, then tap the field.`, y, '#9a90a8'); }
  else {
    const st = G.tierStats(def, card.tier || 1);
    G.txt(c, `ATK ${Math.round(st.atk)}   ARMOR ${st.armor}%   HP ${st.hp}   ×${st.count}`, x, y, '#ffe0b0', 8); y += 14;
    G.txt(c, `Team size ${def.cost}  ·  ${def.ranged ? 'Ranged' : 'Melee'}${def.fly ? ' · Flies' : ''}${def.rogue ? ' · Stealth' : ''}${def.heavy ? ' · Heavy' : ''}`, x, y, '#b8d0ff', 8); y += 16;
    if (def.ability) { G.txt(c, def.ability.name, x, y, '#9ad0ff', 9); y += 12; y = wrap(def.ability.desc, y); }
    if (def.rarity !== 'mythic' && (card.tier || 1) < 3) y = wrap(`Find another copy to evolve to Tier ${(card.tier || 1) + 1}.`, y, '#9a90a8');
    else if (def.rarity === 'mythic') y = wrap('Mythic: unique, cannot evolve.', y, '#ff7a8a');
  }
  if (p.extra) G.txt(c, p.extra, x, cy + ch - 34, '#ffd23a', 8);
  p.actions.forEach((a, i) => G.button(c, a.label, x + i * 128, cy + ch - 22, 120, 22, a.col || '#3d8b4a', () => { G.popup = null; a.fn(); }, { disabled: a.disabled }));
}

// ---------- shared HUD + hand strip ----------
G.drawMoney = (c, x, y, size = 16) => { const m = G.moneyShown == null ? RN.s.money : G.moneyShown; c.drawImage(G.icons.coin, x, y - size / 2, size, size); G.txt(c, '$' + Math.round(m), x + size + 4, y, '#ffd23a', size); };
G.drawHandStrip = (c, t, y, opts = {}) => {
  const s = RN.s, cw = 40, ch = 56; let x = 8;
  c.fillStyle = 'rgba(10,6,12,0.55)'; c.fillRect(0, y - 4, G.W, G.H - y + 4);
  [...s.hand, ...s.spells].forEach((card, i) => {
    if (i === s.hand.length) x += 8;
    const hov = G.over(x, y, cw, ch);
    G.drawCard(c, card, x, y - (hov ? 4 : 0), cw, ch, { time: t, dim: opts.dim && opts.dim(card) });
    G.hit(x, y, cw, ch, { click: () => (opts.onCard ? opts.onCard(card) : G.showCard(card, [{ label: `Sell $${G.sellPrice(card)}`, col: '#b0402a', fn: () => { RN.sell(card); G.Sfx.play('coin'); RN.save(); } }])) });
    x += cw + 3;
  });
  s.gems.forEach((g, i) => { const gx = G.W - 24 - i * 20; c.drawImage(G.gemIcon[g], gx, y + 18, 16, 16); G.hit(gx, y + 18, 16, 16, { click: () => G.gemPicker(i) }); });
  if (s.gems.length) G.txt(c, 'Gems', G.W - 10, y + 8, '#cfc6d8', 7, 'right');
};
G.gemPicker = (gi) => {
  const rar = RN.s.gems[gi];
  G.popup = { draw(c, t) {
    G.panel(c, 120, 60, 400, 220, '#241a2c');
    G.hit(120, 60, 400, 220, { click: () => {} });
    c.drawImage(G.gemIcon[rar], 136, 72, 24, 24);
    G.txt(c, `${G.RAR[rar].name} Gemstone`, 168, 80, G.RAR[rar].color, 12);
    G.txt(c, `Evolves any ${G.RAR[rar].name.toLowerCase()} unit one tier, no duplicate needed.`, 136, 104, '#d8cce0', 8);
    const ok = RN.s.hand.filter((cd) => G.UNITS[cd.id].rarity === rar && (cd.tier || 1) < 3);
    if (!ok.length) G.txt(c, 'No eligible units yet. Keep it for later.', 136, 130, '#9a90a8', 8);
    ok.forEach((cd, i) => { const x = 136 + i * 58, y = 120; G.drawCard(c, cd, x, y, 50, 70, { time: t }); G.hit(x, y, 50, 70, { click: () => { RN.useGem(gi, cd); G.popup = null; G.Sfx.play('tierup'); G.toast(`${G.UNITS[cd.id].name} → Tier ${cd.tier}!`, '#ffd23a'); RN.save(); } }); });
    G.button(c, 'Close', 400, 248, 100, 20, '#5a4a6a', () => (G.popup = null));
  } };
};
G.armyPopup = () => { G.popup = { draw(c, t) {
  G.panel(c, 40, 30, 560, 290, '#241a2c'); G.hit(40, 30, 560, 290, { click: () => {} });
  G.txt(c, 'Your Warband', 56, 46, '#fff', 13);
  G.txt(c, `Team size ${RN.teamMax()} · Units ${RN.s.hand.length}/10 · Spells ${RN.s.spells.length}/${RN.spellMax()}`, 200, 46, '#b8d0ff', 8);
  [...RN.s.hand, ...RN.s.spells].forEach((cd, i) => { const x = 56 + (i % 9) * 58, y = 62 + ((i / 9) | 0) * 80; G.drawCard(c, cd, x, y, 52, 72, { time: t }); G.hit(x, y, 52, 72, { click: () => G.showCard(cd, []) }); });
  RN.s.relics.forEach((r, i) => { c.drawImage(G.icons[G.RELICS[r].icon], 56 + i * 22, 292, 18, 18); });
  RN.s.gems.forEach((g, i) => { c.drawImage(G.gemIcon[g], 560 - i * 20, 292, 16, 16); G.hit(560 - i * 20, 292, 16, 16, { click: () => G.gemPicker(i) }); });
  G.button(c, 'Close', 490, 60 + 200, 90, 20, '#5a4a6a', () => (G.popup = null));
} }; };

// ---------- title (a live skirmish plays behind the logo) ----------
G.TitleScene = () => {
  const mk = () => G.Battle({ biome: 0, seed: (Math.random() * 1e6) | 0,
    allies: [{ card: { id: 'farmhands', tier: 2, uid: 'a' }, x: 200, y: 120 }, { card: { id: 'militia_archers', tier: 1, uid: 'b' }, x: 100, y: 180 }, { card: { id: 'pyromancer', tier: 1, uid: 'c' }, x: 60, y: 110 }],
    enemies: [{ card: { id: 'goblin_stabbers', tier: 2, uid: 'd' }, x: 440, y: 130 }, { card: { id: 'orc_grunts', tier: 1, uid: 'e' }, x: 460, y: 200 }, { card: { id: 'goblin_sneaks', tier: 1, uid: 'f' }, x: 520, y: 90 }] });
  let B = mk(); B.start();
  return {
    update(dt) { G.Sfx.quiet = true; B.update(dt); G.Sfx.quiet = false; if (B.over && B.endT < -1.5) { B = mk(); B.start(); } },
    draw(c, t) {
      c.save(); c.translate(0, 44); G.drawBattle(c, B, t); c.restore();
      c.fillStyle = 'rgba(10,6,14,0.45)'; c.fillRect(0, 0, G.W, G.H);
      const y = 92 + Math.sin(t * 1.5) * 3;
      G.txt(c, 'WARCAMP', G.W / 2 + 3, y + 4, '#140c10', 64, 'center', false);
      G.txt(c, 'WARCAMP', G.W / 2, y, '#ffd23a', 64, 'center');
      G.txt(c, 'claim the land, card by card', G.W / 2, y + 44, '#e8dcc0', 11, 'center');
      const has = RN.hasSave();
      G.button(c, 'New Run', G.W / 2 - 70, 196, 140, 30, '#c0402a', () => { RN.fresh(); RN.clear(); G.go(G.PackScene('unit', RN.starterPack(), { free: true, title: 'Free Starter Pack', after: () => G.go(G.BattleScene('tutorial')) })); }, { size: 12 });
      if (has) G.button(c, 'Continue', G.W / 2 - 70, 236, 140, 26, '#3d6bff', () => { RN.load(); G.resume(); }, { size: 11 });
      const fy = has ? 274 : 238;
      if (G.installPrompt) { // Chrome offered to install the app: show our own button for it
        G.button(c, 'Fullscreen', G.W / 2 - 115, fy, 110, 20, '#5a4a6a', G.toggleFullscreen, { size: 9 });
        G.button(c, 'Install app', G.W / 2 + 5, fy, 110, 20, '#3d8b4a', () => { const p = G.installPrompt; G.installPrompt = null; try { p.prompt(); } catch (e) {} }, { size: 9 });
      } else if (!G.standalone) G.button(c, G.isFullscreen() ? 'Exit fullscreen' : 'Fullscreen', G.W / 2 - 55, fy, 110, 20, '#5a4a6a', G.toggleFullscreen, { size: 9 });
      G.txt(c, 'Working title · prototype v0.1.4', G.W / 2, G.H - 12, '#8a8098', 7, 'center');
    },
  };
};
G.resume = () => { const s = RN.s; if (s.resumeShop && s.shop) G.go(G.ShopScene()); else G.go(G.MapScene()); };

// ---------- booster pack opening ----------
G.PackScene = (kind, cards, o = {}) => {
  let phase = 'pack', pt = 0, sel = -1, done = false;
  const n = cards.length, cw = 84, ch = 118, gap = 14, x0 = (G.W - (n * cw + (n - 1) * gap)) / 2;
  const col = kind === 'spell' ? '#3d6bff' : '#c0402a';
  const finish = () => { if (done) return; done = true; (o.after || (() => G.go(G.ShopScene())))(); };
  return {
    update(dt) { pt += dt; if (phase === 'pack' && pt > 0.9) { phase = 'reveal'; pt = 0; G.Sfx.play('pack'); } },
    draw(c, t) {
      const gr = c.createRadialGradient(G.W / 2, 150, 10, G.W / 2, 150, 380); gr.addColorStop(0, '#3a2a4a'); gr.addColorStop(1, '#120a16'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
      for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(255,220,150,0.25)'; c.fillRect((i * 97 + t * 10) % G.W, (i * 53 - t * 14 * (1 + i % 3)) % G.H + (i * 53 - t * 14 * (1 + i % 3) < 0 ? G.H : 0), 1, 1); }
      G.txt(c, o.title || (kind === 'spell' ? 'Magic Standard Pack' : 'Creature Standard Pack'), G.W / 2, 26, '#fff', 14, 'center');
      G.txt(c, 'Choose 1 card', G.W / 2, 44, '#cfc6d8', 9, 'center');
      if (phase === 'pack') {
        const sh = Math.sin(pt * 40) * pt * 4;
        G.drawCardBack(c, G.W / 2 - 50 + sh, 90 - pt * 6, 100, 140, col, kind === 'spell' ? 'MAGIC' : 'CREATURE');
        G.hit(0, 0, G.W, G.H, { click: () => { pt = 0.9; } });
        return;
      }
      cards.forEach((cd, i) => {
        const k = G.ease((pt - i * 0.12) * 3), fx = G.W / 2 - cw / 2 + (x0 + i * (cw + gap) - (G.W / 2 - cw / 2)) * k;
        const y = 70 + (1 - k) * 40 - (sel === i ? 10 : 0) + Math.sin(t * 2 + i) * 1.5;
        const flip = Math.min(1, Math.max(0, (pt - i * 0.12 - 0.25) * 4));
        if (flip > 0 && flip < 1 && !cd._s) { cd._s = 1; G.Sfx.play('card'); }
        const sx = Math.abs(Math.cos(flip * Math.PI)), front = flip > 0.5;
        c.save(); c.translate(fx + cw / 2, y); c.scale(Math.max(0.05, sx), 1);
        if (front) G.drawCard(c, cd, -cw / 2, 0, cw, ch, { time: t, sel: sel === i }); else G.drawCardBack(c, -cw / 2, 0, cw, ch, col);
        c.restore();
        if (front) {
          const r = RN.canAdd(cd); if (r === 'merge') G.txt(c, 'EVOLVES!', fx + cw / 2, y + ch + 10, '#ffd23a', 8, 'center');
          if (G.RAR[G.cardDef(cd).rarity].idx >= 3 && flip >= 1) { c.strokeStyle = G.RAR[G.cardDef(cd).rarity].color; c.globalAlpha = 0.4 + Math.sin(t * 5) * 0.3; c.lineWidth = 2; c.strokeRect(fx - 3, y - 3, cw + 6, ch + 6); c.globalAlpha = 1; }
          G.hit(fx, y, cw, ch, { click: () => { sel = i; G.Sfx.play('card'); } });
        }
      });
      if (sel >= 0) {
        const cd = cards[sel], def = G.cardDef(cd);
        G.txt(c, def.ability ? `${def.ability.name}: ${def.ability.desc}` : def.desc || '', G.W / 2, 222, '#cfe4ff', 8, 'center');
        G.button(c, 'Details', G.W / 2 - 150, 250, 90, 24, '#5a4a6a', () => G.showCard(cd, []));
        G.button(c, 'Take', G.W / 2 - 45, 250, 90, 24, '#3d8b4a', () => {
          const r = RN.addCard(cd);
          if (!r.ok) { G.toast(r.msg, '#ff7a7a'); G.Sfx.play('deny'); return; }
          if (r.merged) { G.Sfx.play('tierup'); G.toast(`${G.cardDef(r.merged).name} evolved to Tier ${r.merged.tier}!`, '#ffd23a'); } else G.Sfx.play('buy');
          RN.save(); finish();
        });
      }
      if (!o.free) G.button(c, 'Skip', G.W / 2 + 60, 250, 90, 24, '#7a4a3a', finish);
      G.drawHandStrip(c, t, 296, { onCard: (cd) => G.showCard(cd, []) });
    },
  };
};

// ---------- map: choose your path left → right ----------
G.MapScene = () => {
  RN.s.resumeShop = false; RN.save();
  const B = G.BIOMES[RN.s.stage], nodes = RN.s.map.nodes, next = new Set(RN.nextNodes().map((n) => n.id));
  const pos = (n) => [50 + n.col * 77, 62 + n.y * 196];
  const ICON = { camp: 'tent', battle: 'sword', elite: 'castle', event: 'question', tame: 'paw', shop: 'shop', special: 'crown', boss: 'skull' };
  const NAME = { camp: 'Camp', battle: 'Battle', elite: 'Fortress', event: 'Treasure', tame: 'Wild Beast', shop: 'Shop', special: 'Rare Merchant', boss: 'BOSS' };
  const enter = (n) => {
    RN.s.node = n.id; RN.s.visited.push(n.id); RN.save(); G.Sfx.play('place');
    const col = n.col;
    if (n.type === 'battle' || n.type === 'elite' || n.type === 'boss' || n.type === 'tame') G.go(G.BattleScene(n.type, col));
    else if (n.type === 'shop' || n.type === 'special') { RN.newShop(n.type === 'special'); RN.s.afterShop = 'map'; G.go(G.ShopScene()); }
    else G.go(G.EventScene());
  };
  return {
    draw(c, t) {
      c.fillStyle = B.sky; c.fillRect(0, 0, G.W, G.H);
      c.fillStyle = '#d8c294'; c.fillRect(14, 30, G.W - 28, 246);
      c.fillStyle = 'rgba(120,80,40,0.12)'; for (let i = 0; i < 60; i++) c.fillRect(14 + ((i * 131) % (G.W - 40)), 30 + ((i * 71) % 240), 6, 2);
      c.strokeStyle = '#8a6a3a'; c.lineWidth = 2; c.strokeRect(15, 31, G.W - 30, 244);
      G.txt(c, `Stage ${B.stage} · ${B.name}`, 20, 15, '#fff', 12);
      G.drawMoney(c, 470, 15, 12);
      G.txt(c, `Team ${RN.teamMax()}`, 560, 15, '#b8d0ff', 10);
      for (const [a, b] of RN.s.map.edges) {
        const na = nodes.find((n) => n.id === a), nb = nodes.find((n) => n.id === b), [x1, y1] = pos(na), [x2, y2] = pos(nb);
        const walked = RN.s.visited.includes(a) && RN.s.visited.includes(b), live = a === RN.s.node;
        c.fillStyle = walked ? '#8a2a1a' : live ? '#5a3a1a' : 'rgba(90,60,30,0.45)';
        const d = Math.hypot(x2 - x1, y2 - y1); for (let s = 10; s < d - 10; s += 6) c.fillRect((x1 + (x2 - x1) * s / d) | 0, (y1 + (y2 - y1) * s / d) | 0, 2, 2);
      }
      for (const n of nodes) {
        const [x, y] = pos(n), cur = n.id === RN.s.node, can = next.has(n.id), vis = RN.s.visited.includes(n.id);
        const r = n.type === 'boss' ? 17 : 12, pul = can ? 1 + Math.sin(t * 5) * 0.12 : 1;
        c.fillStyle = '#140c10'; c.beginPath(); c.arc(x, y, r * pul + 1.5, 0, 7); c.fill();
        c.fillStyle = cur ? '#ffd23a' : can ? '#f4e8c8' : vis ? '#8a7a60' : '#c4ae80'; c.beginPath(); c.arc(x, y, r * pul, 0, 7); c.fill();
        const s = n.type === 'boss' ? 24 : 16; c.globalAlpha = can || cur ? 1 : 0.6; c.drawImage(G.icons[ICON[n.type]], x - s / 2, y - s / 2, s, s); c.globalAlpha = 1;
        if (can) { G.txt(c, NAME[n.type], x, y + r + 8, '#3a2210', 7, 'center', false); G.hit(x - r - 4, y - r - 4, r * 2 + 8, r * 2 + 16, { click: () => enter(n) }); }
      }
      G.txt(c, 'Choose your next move →', G.W / 2, 266, '#5a3a1a', 8, 'center', false);
      G.button(c, 'Warband', 14, 290, 80, 22, '#5a4a6a', G.armyPopup);
      G.txt(c, `Units ${RN.s.hand.length}/10 · Spells ${RN.s.spells.length}/${RN.spellMax()} · Relics ${RN.s.relics.length} · Gems ${RN.s.gems.length}`, 104, 301, '#cfc6d8', 8);
      RN.s.relics.forEach((r, i) => c.drawImage(G.icons[G.RELICS[r].icon], 104 + i * 20, 316, 16, 16));
    },
  };
};

// ---------- treasure event ----------
G.EventScene = () => {
  const ev = RN.rollEvent(); let open = false, ot = 0, claimed = false;
  const back = () => G.go(G.MapScene());
  return {
    update(dt) { if (open) ot += dt; },
    draw(c, t) {
      const B = G.BIOMES[RN.s.stage]; c.fillStyle = B.sky; c.fillRect(0, 0, G.W, G.H);
      const gr = c.createRadialGradient(G.W / 2, 170, 5, G.W / 2, 170, 260); gr.addColorStop(0, 'rgba(255,210,120,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
      G.txt(c, 'Abandoned Supply Cache', G.W / 2, 30, '#fff', 14, 'center');
      const sh = !open ? Math.sin(t * 8) * 1.5 : 0, s = 6;
      c.drawImage(G.icons.chest, G.W / 2 - 8 * s + sh, 80 - (open ? Math.min(10, ot * 40) : 0), 16 * s, 16 * s);
      if (!open) { G.txt(c, 'Tap to open', G.W / 2, 196, '#ffd23a', 10, 'center'); G.hit(G.W / 2 - 60, 70, 120, 120, { click: () => { open = true; G.Sfx.play('pack'); if (ev.type === 'gold') { RN.s.money += ev.amount; G.Sfx.play('coin'); } if (ev.type === 'gem') RN.s.gems.push(ev.rarity); RN.save(); } }); return; }
      if (ev.type === 'gold') { G.txt(c, `+$${ev.amount} gold`, G.W / 2, 200, '#ffd23a', 16, 'center'); G.button(c, 'Onward', G.W / 2 - 50, 232, 100, 24, '#3d8b4a', back); }
      if (ev.type === 'gem') { c.drawImage(G.gemIcon[ev.rarity], G.W / 2 - 16, 186, 32, 32); G.txt(c, `${G.RAR[ev.rarity].name} Gemstone`, G.W / 2, 228, G.RAR[ev.rarity].color, 12, 'center'); G.txt(c, 'Evolves one unit of that rarity a tier. Tap it in your hand strip to use.', G.W / 2, 244, '#d8cce0', 8, 'center'); G.button(c, 'Onward', G.W / 2 - 50, 258, 100, 22, '#3d8b4a', back); }
      if (ev.type === 'scroll' || ev.type === 'card') {
        const opts = ev.type === 'scroll' ? ev.options : [ev.card];
        G.txt(c, ev.type === 'scroll' ? 'Ancient scrolls: learn one spell' : 'A lone mercenary offers to join', G.W / 2, 186, '#d8cce0', 9, 'center');
        opts.forEach((cd, i) => { const x = G.W / 2 - (opts.length * 70) / 2 + i * 70, y = 196; G.drawCard(c, cd, x, y - 70 + 70, 60, 84, { time: t });
          G.hit(x, y, 60, 84, { click: () => G.showCard(cd, [{ label: 'Take', fn: () => { const r = RN.addCard(cd); if (!r.ok) { G.toast(r.msg, '#ff7a7a'); return; } G.Sfx.play(r.merged ? 'tierup' : 'buy'); RN.save(); back(); } }]) }); });
        G.button(c, 'Leave it', G.W - 120, 320, 100, 22, '#7a4a3a', back);
      }
    },
  };
};

// ---------- stage clear / game over ----------
G.StageClearScene = () => {
  const old = RN.teamMax(), last = RN.s.stage >= G.BIOMES.length - 1;
  return { draw(c, t) {
    c.fillStyle = '#120a16'; c.fillRect(0, 0, G.W, G.H);
    for (let i = 0; i < 40; i++) { c.fillStyle = ['#ffd23a', '#ff6a3a', '#3d8bff', '#4cc05a'][i % 4]; c.fillRect((i * 83 + t * 30 * (1 + i % 3)) % G.W, (i * 47 + t * 60 * (1 + i % 2)) % G.H, 3, 3); }
    if (last) { G.txt(c, 'VICTORY!', G.W / 2, 110, '#ffd23a', 40, 'center'); G.txt(c, 'The Demon Lord falls. The land is yours.', G.W / 2, 150, '#fff', 11, 'center');
      G.button(c, 'New Run', G.W / 2 - 60, 200, 120, 28, '#c0402a', () => { RN.clear(); G.go(G.TitleScene()); }); return; }
    const nb = G.BIOMES[RN.s.stage + 1];
    G.txt(c, `Stage ${G.BIOMES[RN.s.stage].stage} conquered!`, G.W / 2, 100, '#ffd23a', 24, 'center');
    G.txt(c, `Team size ${old} → ${old + 2}`, G.W / 2, 140, '#b8d0ff', 12, 'center');
    G.txt(c, `Next: ${nb.stage} · ${nb.name}`, G.W / 2, 166, '#fff', 11, 'center');
    G.button(c, 'March on', G.W / 2 - 60, 200, 120, 28, '#3d8b4a', () => { RN.s.stage++; RN.genMap(); RN.newShop(false); RN.s.afterShop = 'map'; RN.save(); G.go(G.ShopScene()); });
  } };
};
G.GameOverScene = (why) => ({ draw(c, t) {
  c.fillStyle = '#16080a'; c.fillRect(0, 0, G.W, G.H);
  G.txt(c, 'YOUR CAMP HAS FALLEN', G.W / 2, 110, '#ff4a4a', 26, 'center');
  G.txt(c, why || '', G.W / 2, 146, '#d8c0c0', 10, 'center');
  G.txt(c, `Reached ${G.BIOMES[RN.s.stage].stage} · ${RN.s.stats.wins} battles won`, G.W / 2, 170, '#fff', 10, 'center');
  G.button(c, 'Try again', G.W / 2 - 60, 210, 120, 28, '#c0402a', () => { RN.clear(); G.go(G.TitleScene()); });
} });

// ---------- main loop ----------
G.boot = () => {
  const cv = document.getElementById('game');
  G.initScreen(cv); G.initInput(cv); G.makeIcons();
  const snap = window.claude && window.claude.hot; if (snap && snap.snapshot) snap.snapshot(() => RN.s || {});
  G.scene = G.TitleScene();
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; G.time += dt;
    const c = G.ctx; c.setTransform(G.S, 0, 0, G.S, 0, 0); c.imageSmoothingEnabled = false;
    G.input.hits = [];
    if (G.moneyShown != null && RN.s) { G.moneyShown += (RN.s.money - G.moneyShown) * Math.min(1, dt * 8); if (Math.abs(G.moneyShown - RN.s.money) < 0.5) G.moneyShown = RN.s.money; }
    else if (RN.s) G.moneyShown = RN.s.money;
    if (G.scene.update) G.scene.update(dt);
    G.scene.draw(c, G.time);
    if (G.popup) drawPopup(c, G.time);
    G.toasts = (G.toasts || []).filter((o) => (o.t -= dt) > 0);
    G.toasts.forEach((o, i) => { c.globalAlpha = Math.min(1, o.t * 3); G.txt(c, o.s, G.W / 2, 60 + i * 16 - (1.6 - o.t) * 8, o.col, 11, 'center'); c.globalAlpha = 1; });
    // sound toggle
    c.globalAlpha = 0.7; G.txt(c, G.Sfx.muted ? '♪ off' : '♪ on', G.W - 6, G.H - 8, '#cfc6d8', 7, 'right'); c.globalAlpha = 1;
    G.hit(G.W - 34, G.H - 16, 34, 16, { click: () => G.Sfx.toggle() });
    // fullscreen toggle (four corner brackets), bottom-right next to sound
    { const fx = G.W - 52, fy = G.H - 14, fs = G.isFullscreen(), hov = G.over(fx - 3, fy - 3, 16, 16);
      c.fillStyle = hov ? '#ffd23a' : 'rgba(207,198,216,0.75)';
      const k = fs ? 3 : 0; // brackets point inward when already fullscreen
      for (const [x, y, dx, dy] of [[fx, fy, 1, 1], [fx + 10, fy, -1, 1], [fx, fy + 10, 1, -1], [fx + 10, fy + 10, -1, -1]]) {
        const ox = x + (fs ? dx * k : 0), oy = y + (fs ? dy * k : 0);
        c.fillRect(Math.min(ox, ox + dx * 4) + (dx < 0 ? 1 : 0), oy, 4, 1); c.fillRect(ox, Math.min(oy, oy + dy * 4) + (dy < 0 ? 1 : 0), 1, 4);
      }
      G.hit(fx - 4, fy - 4, 18, 18, { click: G.toggleFullscreen });
    }
    if (G.fade) { G.fade.t -= dt; const a = G.fade.t > 0 ? 1 - G.fade.t / 0.25 : 0; if (G.fade.t <= 0 && G.fade.next) { G.scene = G.fade.next; G.popup = null; G.fade = { t: -0.0001, out: 0.25 }; }
      if (G.fade.out != null) { G.fade.out -= dt; c.fillStyle = `rgba(8,4,10,${Math.max(0, G.fade.out / 0.25)})`; c.fillRect(0, 0, G.W, G.H); if (G.fade.out <= 0) G.fade = null; }
      else { c.fillStyle = `rgba(8,4,10,${a})`; c.fillRect(0, 0, G.W, G.H); } }
    if (G.portrait) { c.fillStyle = 'rgba(8,4,10,0.9)'; c.fillRect(0, 0, G.W, G.H); G.txt(c, 'Rotate your device to landscape', G.W / 2, G.H / 2, '#ffd23a', 18, 'center'); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};
