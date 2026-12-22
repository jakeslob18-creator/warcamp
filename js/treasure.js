// ===== WARCAMP — treasure on the road: Treasure Troves and Treasure Chests (map nodes) =====
// A Treasure Chest is one chest: usually a modest prize, but about 3 in 20 are a single, stronger mimic. A Treasure Trove is
// a heap of chests: usually three prizes, but about 1 in 5 is a nest, and a whole mimic SWARM bursts out of it.
// Troves always pay more than lone chests, and a beaten swarm's hoard more than a lone mimic's.
// Everything a node holds (trap or not, every prize, the hoard) is rolled once, from a seed fixed by the run, the stage
// and the node, and kept in the save (s.treasure) until you walk away: quitting to the menu or reloading neither loses
// it nor rerolls it, and each prize is paid once (the save remembers what was opened, paid and taken).
//   G.placeTreasure(nodes, edges, byId)  genMap hook (js/run.js): about one treasure node per map, never two in a row
//   G.TreasureScene(node)                the chests; springs the mimic fight (BattleScene 'mimic') when it's a trap
//   G.Treasure.fightMode()               'swarm' | 'lone' | null: G.Mimic.army() builds the fight from it (js/mimic.js)
//   G.Treasure.onFight(won)              BattleScene finish() (js/scenes.js): won -> the hoard waits; lost -> it's gone
//   G.Treasure.hoardScene()              the mimic's hoard after a win (G.MimicLootScene hands over to it)
(() => {
  const RN = G.Run;
  G.TREASURE = {
    perMap: [[0, 0.22], [1, 0.56], [2, 0.22]], // treasure nodes on a stage's map (about 1 on average)
    trove: 0.2,                                 // a treasure turns out to be a whole trove about 1 time in 5 (else a lone chest); the map shows one chest icon either way
    eventWeight: 12,                            // a '?' node can be treasure too (js/events.js registry)
    trap: { trove: 0.2, chest: 0.15 },          // ...and a trap (mimics) this often (halved 2026-12-21)
    cols: [2, 6],                               // map columns they can stand in (not the opening fight, not the boss)
  };
  const T = G.TREASURE;
  const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rngFor = (tag) => { const s = RN.s, R = G.Art.rng((((s.seed | 0) >>> 0) ^ Math.imul((s.stage | 0) + 1, 7919) ^ hash(tag)) | 0); R(); R(); return R; };
  const world = () => Math.max(0, Math.min(2, Math.floor((RN.s.stage | 0) / 3)));
  const NAME = { trove: 'Treasure Trove', chest: 'Treasure Chest' };
  // The chest screens stand in the land you are travelling through: that biome's open country (no camp), drawn once and
  // dimmed so the chests and their prizes read on top. Shared by the treasure, hoard, supply-cache and mimic screens.
  let ENV = null;
  G.envBackdrop = (c, tm, key) => {
    const st = Math.min(G.BIOMES.length - 1, (RN.s && RN.s.stage) | 0), k = `${st}:${G.W}x${G.H}:${key || ''}`;
    if (!ENV || ENV.k !== k) { let T = null; try { T = G.Terrain(st, 7919 + ((RN.s && RN.s.seed) | 0) * 13 + String(key || '').length * 101 + st * 17, { w: G.W, h: G.H, noCamp: true }); } catch (e) { T = null; } ENV = { k, T }; }
    const B = G.BIOMES[st]; c.fillStyle = B.sky; c.fillRect(0, 0, G.W, G.H);
    if (ENV.T) { try { ENV.T.drawGround(c, tm); for (const d of ENV.T.drawables(tm).sort((a, b) => a.y - b.y)) d.draw(c); } catch (e) {} }
    c.fillStyle = 'rgba(12,9,16,0.58)'; c.fillRect(0, 0, G.W, G.H); // dimmed: the scenery sits back, the treasure is the subject
    const vg = c.createRadialGradient(G.W / 2, G.H / 2, Math.min(G.W, G.H) * 0.35, G.W / 2, G.H / 2, Math.max(G.W, G.H) * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)'); c.fillStyle = vg; c.fillRect(0, 0, G.W, G.H);
  };

  // ---------- the map: swap a battle or mystery node for treasure (never a fixed stop, never two treasures in a row) ----------
  G.placeTreasure = (nodes, edges) => {
    const R = rngFor('treasure-map'), x = R(); let n = 0; { let a = 0; for (const [k, p] of T.perMap) { a += p; if (x < a) { n = k; break; } } }
    const near = (a, b) => edges.some(([p, q]) => (p === a.id && q === b.id) || (p === b.id && q === a.id));
    let cand = nodes.filter((nd) => nd.col >= T.cols[0] && nd.col <= T.cols[1] && !nd.fixed && (nd.type === 'battle' || nd.type === 'event'));
    const put = [];
    for (let i = 0; i < n && cand.length; i++) {
      const ok = cand.filter((nd) => !put.some((o) => o.col === nd.col || near(o, nd))); if (!ok.length) break;
      const nd = ok[Math.floor(R() * ok.length)]; nd.type = 'chest'; put.push(nd); // (one 'treasure' node; trove or lone chest is only found out on arrival) cand = cand.filter((o) => o !== nd);
    }
  };

  // ---------- what a node holds: rolled once per node ----------
  const unitPool = (rar) => Object.values(G.UNITS).filter((d) => d.rarity === rar && !d.hidden && !d.enemyOnly);
  const rollRar = (R, mode) => { const w = RN.rarityOdds(mode), tot = w.reduce((a, b) => a + b, 0); let y = R() * tot; for (let i = 0; i < w.length; i++) { if (y < w[i]) return G.RARITIES[i].id; y -= w[i]; } return 'common'; };
  const rollUnits = (R, n, mode) => { const out = []; let g = 0;
    while (out.length < n && g++ < 60) { let r = rollRar(R, mode), k = G.RAR[r].idx, pool = unitPool(r); while (!pool.length && k > 0) pool = unitPool(G.RARITIES[--k].id);
      const d = pool[Math.floor(R() * pool.length)]; if (d && !out.some((o) => o.id === d.id)) out.push({ id: d.id, kind: 'unit', tier: 1 }); }
    return out; };
  const rollGem = (R, best, prism) => { if (R() < prism) return 'prismatic'; let r = rollRar(R); if (best) { const r2 = rollRar(R); if (G.RAR[r2].idx > G.RAR[r].idx) r = r2; } return r === 'mythic' ? 'legendary' : r; };
  function roll(node) {
    const s = RN.s, R = rngFor('treasure:' + node.id), kind = node.type === 'trove' ? 'trove' : R() < T.trove ? 'trove' : 'chest', w = world(), st = s.stage | 0, map = RN.has('treasuremap'); // (older saves may hold a 'trove' node)
    const t = { node: node.id, stage: st, kind, trap: R() < T.trap[kind], phase: 'closed', open: [], prizes: [], taken: false, paid: false };
    if (kind === 'chest') { // one modest prize
      const x = R();
      if (x < 0.4) t.prizes.push({ type: 'gold', amount: 8 + Math.floor(R() * 6) + 2 * w + (map ? 6 : 0) });
      else if (x < 0.72) t.prizes.push({ type: 'gem', rarity: rollGem(R, false, 0.06), extra: map ? 4 : 0 });
      else t.prizes.push({ type: 'cards', cards: rollUnits(R, 2), extra: map ? 4 : 0 });
    } else { // a trove: three chests, three prizes
      t.prizes.push({ type: 'gold', amount: 14 + Math.floor(R() * 9) + 3 * w + (map ? 6 : 0) });
      t.prizes.push({ type: 'gem', rarity: rollGem(R, true, 0.1) });
      t.prizes.push({ type: 'cards', cards: rollUnits(R, 3, 'special') });
      for (let i = 2; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [t.prizes[i], t.prizes[j]] = [t.prizes[j], t.prizes[i]]; } // which chest holds what
    }
    // the hoard, if it bites: a lone mimic's is the classic mimic hoard; a swarm's is half as much gold again, plus a gem and a 4th card
    const swarm = kind === 'trove', relics = Object.keys(G.RELICS).filter((r) => !s.relics.includes(r)), gemR = G.tameRarity ? G.tameRarity(st) : 'rare';
    t.hoard = { gold: (swarm ? 3 * (12 + Math.floor(R() * 8)) + 4 * st : 2 * (8 + Math.floor(R() * 10)) + 3 * st) + (map ? 8 : 0), // a swarm's purse never comes up short of a lone mimic's relic: relics.length ? relics[Math.floor(R() * relics.length)] : null,
      gems: swarm ? [gemR, gemR] : [gemR], cards: rollUnits(R, swarm ? 4 : 3, 'special') }; // (the first gem stands in for the relic once you own them all)
    return t;
  }
  const here = () => { const s = RN.s, t = s && s.treasure; return t && t.node === s.node && t.stage === s.stage ? t : null; };
  const nodeOf = (id) => RN.s.map && RN.s.map.nodes.find((q) => q.id === id);

  // a '?' node can turn out to be treasure: it becomes a treasure node for good (so a reload or Continue lands on the chests)
  ((G.addEvent) || ((e) => { (G.EVENTS = G.EVENTS || []).push(e); }))({ id: 'treasure', name: 'Treasure', weight: T.eventWeight, kind: 'risky',
    scene: () => { const n = nodeOf(RN.s.node); if (!n || !G.TreasureScene) return G.MapScene(); n.type = 'chest'; RN.save(); return G.TreasureScene(n); } });
  G.Treasure = {
    fightMode() { const t = here(); return t && t.trap && t.phase === 'fight' ? (t.kind === 'trove' ? 'swarm' : 'lone') : null; },
    fightTitle() { const m = G.Treasure.fightMode(); return m === 'swarm' ? 'Mimic Swarm!' : null; },
    onFight(won) { const t = here(); if (!t || t.phase !== 'fight') return; if (won) t.phase = 'loot'; else delete RN.s.treasure; }, // (saved by the caller)
    hoardWaiting() { const t = here(); return !!(t && t.phase === 'loot'); },
    hoardScene: () => hoardScene(),
    // shared chest art for other chest screens (e.g. the fortress strongbox): drawChest(c, look 0 wood | 1 iron | 2 red-gold, centre x, bottom y, whole-pixel scale, lid open 0..1, x jitter)
    drawChest: (c, gi, cx, by, S, open, jx) => drawChest(c, gi, cx, by, S, open, jx),
    roll, // (tests)
  };

  // ---------- art: map icons, and the chests on the treasure screen ----------
  { const mk0 = G.makeIcons; G.makeIcons = () => { mk0(); const A = G.Art;
      const ico = (fn, seed) => { const [c, g] = A.canvas(16, 16), P = A.pen(g); fn(P); return A.finish(c, { seed, noise: 0.05 }); };
      const box = (P, x, y, w, h, wood, band, lock) => { P.r(x, y + 2, w, h - 2, wood); P.r(x, y, w, 2.4, A.shade(wood, 0.18)); P.r(x, y + 2.4, w, 0.8, A.shade(wood, -0.35));
        P.r(x + 1, y, 1, h, band); P.r(x + w - 2, y, 1, h, band); P.r(x + w / 2 - 1, y + 2, 2, 2, lock); };
      G.lazy(G.icons, 'lonechest', () => ico((P) => { P.e(8, 14.2, 6.5, 1.4, '#2a1a10'); box(P, 2, 5, 12, 9, '#8a5a2a', '#6a6e78', '#e0b040'); P.r(4, 10, 8, 0.8, '#5e3a18'); }, 41)); // (each made on first use: G.lazy)
      // the trove's three chests on the treasure screen: plain wood, iron-bound, and a red-and-gold one with gems
      G.lazy(G.icons, 'tchest', () => [['#8a5a2a', '#6a6e78', '#e0b040'], ['#4c4856', '#b0b4be', '#c8ccd6'], ['#7a3226', '#e0b040', '#ffd23a']].map(([w, b2, l], i) => ico((P) => { box(P, 2, 5, 12, 9, w, b2, l); P.r(4, 10, 8, 0.8, A.shade(w, -0.3)); if (i === 2) { P.px(5, 11, '#ff3d5e'); P.px(8, 11, '#3d8bff'); P.px(11, 11, '#4cc05a'); } }, 44 + i)));
      G.lazy(G.icons, 'trove', () => ico((P) => { P.e(8, 14.4, 7.5, 1.4, '#2a1a10');
        for (const [x, y] of [[2, 12], [5, 11.5], [9, 12.2], [12, 11.8], [7, 12.6]]) { P.e(x, y + 1, 1.8, 1.2, '#d89a18'); P.px(x - 0.5, y + 0.4, '#fff0a0'); } // a spill of coins
        box(P, 0.5, 8, 7, 6, '#7a4a22', '#6a6e78', '#e0b040'); box(P, 8.5, 8.5, 7, 5.5, '#4c4856', '#b0b4be', '#c8ccd6'); box(P, 4, 2.5, 8, 6.5, '#7a3226', '#e0b040', '#ffd23a');
        P.px(6, 6, '#ff3d5e'); P.px(10, 6, '#3d8bff'); }, 43));
    }; }
  // the chests on the treasure screen: 24 x 18 art pixels (a body and a lid), drawn at a whole-number scale
  const GR = [ // plain wood · iron-bound · red-and-gold with gems
    { W: '#8a5a2a', L: '#a8743c', D: '#5e3a18', B: '#6a6e78', BL: '#b0b4be', K: '#e0b040', KD: '#a07020' },
    { W: '#4c4856', L: '#66627a', D: '#2e2a36', B: '#9aa0aa', BL: '#e0e4ec', K: '#c8ccd6', KD: '#7a7e88' },
    { W: '#7a3226', L: '#9a4a36', D: '#4a1a12', B: '#e0b040', BL: '#fff0a0', K: '#ffd23a', KD: '#b08020', gems: true } ];
  const ART = [], A0 = (c) => G.Art.shade(c, -0.3);
  const chestArt = (gi) => {
    if (ART[gi]) return ART[gi];
    const g0 = GR[gi], mk = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); fn((x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); }); return cv; };
    const body = mk(24, 12, (p) => {
      p(0, 0, 24, 12, '#1a0c08'); p(1, 0, 22, 11, g0.W); p(1, 0, 22, 1, g0.L); // outline, planks, a lit top edge
      for (const y of [4, 8]) p(1, y, 22, 1, g0.D); p(2, 2, 5, 1, g0.L); p(13, 6, 6, 1, g0.L); p(1, 10, 22, 1, g0.D);
      for (const x of [3, 19]) { p(x, 0, 2, 11, g0.B); p(x, 0, 1, 11, g0.BL); p(x + 1, 3, 1, 1, g0.D); p(x + 1, 8, 1, 1, g0.D); } // bands + rivets
      p(10, 0, 4, 5, g0.KD); p(10, 0, 4, 4, g0.K); p(11, 2, 2, 2, g0.KD); p(11, 3, 2, 1, '#1a0c08'); // lock plate, keyhole
      if (g0.gems) for (const [x, c] of [[6, '#ff3d5e'], [16, '#3d8bff']]) { p(x, 6, 2, 2, c); p(x, 6, 1, 1, '#ffffff'); }
    });
    const lid = mk(24, 8, (p) => {
      p(2, 0, 20, 8, '#1a0c08'); p(0, 2, 24, 6, '#1a0c08'); p(3, 1, 18, 7, g0.W); p(1, 3, 22, 5, g0.W); // a gently domed lid
      p(4, 1, 16, 1, g0.L); p(2, 3, 20, 1, g0.L); p(1, 6, 22, 1, g0.D); p(1, 7, 22, 1, '#1a0c08');
      for (const x of [3, 19]) { p(x, 0, 2, 8, g0.B); p(x, 0, 1, 8, g0.BL); }
      p(10, 6, 4, 2, g0.K); p(11, 7, 2, 1, g0.KD); // the hasp
      if (g0.gems) { p(11, 2, 2, 2, '#4cc05a'); p(11, 2, 1, 1, '#ffffff'); }
    });
    const lidIn = mk(24, 7, (p) => { // the lid swung back: its dark underside, bands running over the top edge
      p(0, 0, 24, 7, '#1a0c08'); p(1, 1, 22, 5, g0.D); p(1, 3, 22, 1, A0(g0.D)); p(2, 1, 20, 1, g0.W);
      for (const x of [3, 19]) { p(x, 0, 2, 7, A0(g0.B)); p(x, 0, 2, 1, g0.BL); } });
    const inside = mk(22, 6, (p) => { p(0, 0, 22, 6, '#1a0c06'); p(1, 1, 20, 5, '#2c160a'); p(2, 3, 18, 3, '#6a4a14'); p(4, 4, 14, 2, '#c8962a'); p(6, 4, 3, 1, '#fff0a0'); p(13, 5, 2, 1, '#fff0a0'); });
    return (ART[gi] = { body, lid, lidIn, inside });
  };
  // x, bottom y, scale (whole), how far the lid has swung back (0..1), jitter
  const drawChest = (c, gi, cx, by, S, open, jx) => {
    const A = chestArt(gi), x = Math.round(cx - 12 * S + (jx || 0)), y = Math.round(by - 12 * S);
    c.save(); c.imageSmoothingEnabled = false;
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(cx, by + S, 14 * S, 2.6 * S, 0, 0, 7); c.fill();
    if (open > 0) { c.drawImage(A.inside, x + S, y - 5 * S, 22 * S, 6 * S); // the lid swings up and back on its hinge: it rises and shows less and less of its face
      c.drawImage(A.body, x, y, 24 * S, 12 * S);
      if (open < 0.5) { const hk = 1 - open * 1.6; c.drawImage(A.lid, x, Math.round(y - 7 * S * hk), 24 * S, Math.max(S, Math.round(8 * S * hk))); } // swinging up...
      else { const k = (open - 0.5) * 2; c.drawImage(A.lidIn, x, Math.round(y - (1 + 6 * k) * S), 24 * S, Math.max(S, Math.round((1 + 6 * k) * S))); } // ...and back on its hinge: now its underside shows
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35 * open; c.fillStyle = '#ffc860'; c.beginPath(); c.ellipse(cx, y - 3 * S, 11 * S, 4 * S, 0, 0, 7); c.fill(); }
    else { c.drawImage(A.body, x, y, 24 * S, 12 * S); c.drawImage(A.lid, x, y - 7 * S, 24 * S, 8 * S); }
    c.restore(); };
  G.drawTreasureChest = drawChest; // (the supply cache in ui.js opens the same chest)
  // the trove's heap of coins: a mound (behind the chests) and a spill of loose coins over their feet (front)
  const drawHoard = (c, cx, y, t, front) => {
    if (!front) {
      for (const [rx, ry, col] of [[196, 40, '#7a4e0e'], [186, 35, '#a8741a'], [170, 30, '#c88e1c'], [146, 25, '#e0a826'], [104, 18, '#f4c63a'], [52, 9, '#ffe27a']]) { c.fillStyle = col; c.beginPath(); c.ellipse(cx, y, rx, ry, 0, Math.PI, 0); c.fill(); }
      for (let i = 0; i < 90; i++) { const a = i * 2.39996, r = ((i * 37) % 100) / 100, x = cx + Math.cos(a) * r * 180, yy = y - Math.sqrt(Math.max(0, 1 - (r * r))) * 34 * Math.abs(Math.sin(a * 1.7)) - 2;
        c.fillStyle = i % 4 ? '#ffd23a' : '#fff0a0'; c.fillRect(Math.round(x), Math.round(yy), 4, 2); c.fillStyle = '#9a6a12'; c.fillRect(Math.round(x), Math.round(yy) + 2, 4, 1); }
      return; }
    for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI, x = cx - Math.cos(a) * (196 + ((i * 13) % 9)), yy = y - 2 - Math.sin(a) * ((i * 7) % 5) + ((i * 5) % 3); // the front edge of the heap
      c.fillStyle = i % 3 ? '#f0c030' : '#ffe27a'; c.fillRect(Math.round(x), Math.round(yy), 5, 3); c.fillStyle = '#9a6a12'; c.fillRect(Math.round(x), Math.round(yy) + 3, 5, 1); }
    for (const [dx, dy] of [[-150, -2], [-128, 0], [-168, 1], [150, -2], [128, 0], [168, 1], [-14, -36], [12, -35]]) { c.fillStyle = '#f0c030'; c.fillRect(cx + dx, y + dy - 4, 6, 3); c.fillStyle = '#fff0a0'; c.fillRect(cx + dx + 1, y + dy - 4, 2, 1); c.fillStyle = '#9a6a12'; c.fillRect(cx + dx, y + dy - 1, 6, 1); } // coins over the chests' feet
    if (Math.sin(t * 3) > 0.6) { const k = (t * 0.7) % 1, x = cx - 100 + k * 200; c.fillStyle = '#ffffff'; c.fillRect(Math.round(x), Math.round(y - 26), 1, 3); c.fillRect(Math.round(x) - 1, Math.round(y - 25), 3, 1); } // a glint
  };

  // ---------- the treasure screen ----------
  G.TreasureScene = (node) => {
    const s = RN.s; node = node || nodeOf(s.node);
    if (!node || (node.type !== 'trove' && node.type !== 'chest')) return G.MapScene();
    let t = here(); if (!t) { t = s.treasure = roll(node); RN.save(); }
    if (t.phase === 'fight') return G.BattleScene('mimic', node.col);
    if (t.phase === 'loot') return hoardScene();
    G.townMusic(); G.onSell = null; G.handSel = null;
    const trove = t.kind === 'trove', n = trove ? 3 : 1, ot = [], sel = {}; let spring = null, left = false;
    for (let i = 0; i < n; i++) ot[i] = t.open[i] ? 9 : 0;
    const leave = () => { if (left) return; left = true; delete s.treasure; G.handSel = null; RN.save(); G.go(G.MapScene()); };
    const pay = (i) => { // a chest's prize: gold and gems the moment it opens; cards wait to be taken
      const P = t.prizes[i]; if (!P || P.paid) return; P.paid = true;
      if (P.type === 'gold') { s.money += P.amount; G.Sfx.play('coin'); setTimeout(() => G.Sfx.play('cashTotal'), 260); }
      if (P.type === 'gem') { s.gems.push(P.rarity); setTimeout(() => G.Sfx.play('gem'), 200); }
      if (P.extra) s.money += P.extra;
    };
    const open = (i) => {
      if (spring || t.open[i]) return;
      if (t.trap) { spring = { t: 0, from: i }; t.phase = 'fight'; RN.save(); G.Sfx.play('pack'); return; } // it was never treasure (saved: Continue goes straight to the fight)
      t.open[i] = true; ot[i] = 0; G.Sfx.play('pack'); pay(i); RN.save();
    };
    const full = (P) => P && P.type === 'cards' && !P.taken && P.cards.every((cd) => !['ok', 'merge'].includes(RN.canAdd(cd)));
    const allDone = () => t.prizes.every((P, i) => t.open[i] && (P.type !== 'cards' || P.taken));
    // layout: one chest centred, or a trove of three on a heap of coins (back one up top)
    const spots = trove ? [[-150, 150], [150, 150], [0, 120]] : [[0, 140]]; // a trove: two chests on the heap, the gilded one up on top
    return {
      update(dt) { for (let i = 0; i < n; i++) ot[i] += dt; if (spring) spring.t += dt; },
      draw(c, tm) {
        G.envBackdrop(c, tm, 'treasure:' + node.id);
        const gr = c.createRadialGradient(G.W / 2, G.H / 2 - 20, 5, G.W / 2, G.H / 2 - 20, 300); gr.addColorStop(0, `rgba(255,205,110,${trove ? 0.42 : 0.3})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
        G.midBlock(c, () => this.body(c, tm));
        const picking = t.prizes.find((P, i) => t.open[i] && full(P)); if (picking && !spring) G.drawHandStrip(c, tm, G.H - 78, { noGems: true }); // a full hand can sell a card to make room
      },
      body(c, tm) {
        const cx = G.W / 2;
        if (spring) return springBody(c, tm, cx);
        G.txt(c, NAME[t.kind], cx, 24, '#ffd23a', 20, 'center', true, true);
        G.txt(c, trove ? 'A heap of chests, half-buried in coin. Open them one by one.' : 'A chest by the roadside.', cx, 44, '#e8d8b8', 11, 'center');
        if (trove) drawHoard(c, cx, 152, tm); // the trove's heap of coin
        for (let i = 0; i < n; i++) {
          const [dx, by] = spots[i], x = cx + dx, S = trove ? 3 : 4, im = trove ? i : 0;
          const o = t.open[i], twitch = !o && t.trap && Math.sin(tm * 1.3 + i * 2.1) > 0.985 ? -3 : 0; // the only tell: now and then a lid twitches
          drawChest(c, im, x, by + twitch, S, o ? Math.min(1, ot[i] * 3) : 0, !o ? Math.sin(tm * 8 + i) * 0.8 : 0);
          if (trove && i === n - 1) drawHoard(c, cx, 152, tm, true); // (after the last chest: the loose coins lie over their feet)
          if (!o) { G.hit(x - 13 * S, by - 20 * S, 26 * S, 21 * S, { label: trove ? 'Open chest ' + (i + 1) : 'Open chest', click: () => open(i) }); continue; }
          prizeBody(c, tm, i, x, by + 16);
        }
        if (!t.open.some(Boolean)) G.txt(c, trove ? 'Tap a chest to open it' : 'Tap to open', cx, 172, '#ffd23a', 13, 'center');
        const picking = t.prizes.some((P, i) => t.open[i] && full(P)); // (the hand strip is up: Leave moves to the top corner, out of everyone's way)
        if (picking) G.button(c, allDone() ? 'Onward' : 'Leave', G.W - 118, 8, 106, 26, allDone() ? '#3d8b4a' : '#7a4a3a', leave, { size: 13 });
        else G.button(c, allDone() ? 'Onward' : 'Leave', cx - 55, 292, 110, 26, allDone() ? '#3d8b4a' : '#7a4a3a', leave, { size: 13 }); // (well clear of a prize's Take button)
      },
    };
    function prizeBody(c, tm, i, x, y) {
      const P = t.prizes[i], age = ot[i];
      if (age < 1.1) for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k - 4.5) * 0.22, d = age * 60 * (0.6 + (k % 3) * 0.2); c.globalAlpha = Math.max(0, 1 - age / 1.1); c.fillStyle = k % 2 ? '#ffd23a' : '#fff4dc'; c.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y - 70 + Math.sin(a) * d), 2, 2); c.globalAlpha = 1; }
      if (P.type === 'gold') { c.drawImage(G.icons.coin, x - 34, y - 2, 20, 20); G.txt(c, `+$${P.amount}`, x - 10, y + 8, '#ffd23a', 16, 'left', true, true); return; }
      if (P.type === 'gem') { const gi = G.gemInfo(P.rarity); G.drawGem(c, P.rarity, x - 13, y - 4, 26, tm); G.hit(x - 14, y - 5, 28, 28, { info: { item: { type: 'gem', rarity: P.rarity } } });
        G.txt(c, gi.name, x, y + 30, gi.color, 11, 'center', true, true); if (P.extra) G.txt(c, `+$${P.extra}`, x, y + 44, '#ffd23a', 10, 'center'); return; }
      // cards: pick one (or leave them)
      if (P.taken) { G.txt(c, 'Recruited!', x, y + 8, '#7dff8a', 12, 'center', true, true); return; }
      const cw = 58, chh = 80, gap = 6, x0 = x - (P.cards.length * (cw + gap) - gap) / 2;
      P.cards.forEach((cd, k) => { const cx = x0 + k * (cw + gap), cy = y - 6; G.drawCardFx(c, cd, cx, cy, cw, chh, { time: tm, sel: sel[i] === k });
        G.hit(cx, cy, cw, chh, { info: cd, click: () => { sel[i] = sel[i] === k ? null : k; G.Sfx.play('cardSelect'); } }); });
      if (sel[i] != null) G.button(c, 'Take', x - 34, y + chh + 5, 68, 22, '#3d8b4a', () => { const cd = P.cards[sel[i]], r = RN.addCard(cd); if (!r.ok) { G.toast(r.msg + ' — sell a card below to make room', '#ff7a7a'); G.Sfx.play('deny'); return; }
        P.taken = true; G.Sfx.play(r.merged ? 'tierup' : 'buy'); if (r.merged) G.toast(`${G.cardDef(r.merged).name} evolved to Tier ${r.merged.tier}!`, '#ffd23a'); RN.save(); }, { size: 11 });
      else if (P.extra) G.txt(c, `+$${P.extra}`, x, y + chh + 8, '#ffd23a', 10, 'center');
    }
    // it was a trap: the chests shudder... and spring to life
    function springBody(c, tm, cx) {
      const r = spring.t, swarm = trove;
      G.txt(c, NAME[t.kind], cx, 24, '#fff', 20, 'center', true, true);
      if (r < 0.45) { // shudder
        if (trove) drawHoard(c, cx, 152, tm);
        for (let i = 0; i < n; i++) { const [dx, by] = spots[i], S = trove ? 3 : 4; drawChest(c, trove ? i : 0, cx + dx, by + Math.cos(tm * 55 + i) * 1.5, S, 0, Math.sin(tm * 70 + i) * 3); }
        if (trove) drawHoard(c, cx, 152, tm, true);
        if (!spring.growl) { spring.growl = true; G.Sfx.play('thud'); }
        G.txt(c, '...', cx, 206, '#ffd23a', 16, 'center', true, true); return;
      }
      if (!spring.snap) { spring.snap = true; G.Sfx.play('roar'); G.Sfx.play('splat'); }
      const st = s.stage, pop = 1 + Math.max(0, 0.25 - (r - 0.45)) * 1.6, bite = r > 0.95 && ((r - 0.95) * 3.2) % 1 > 0.7;
      const drawM = (id, tier, x, y, z) => { const S = G.Art.sprite(G.UNITS[id].sprite, tier), f = (bite ? S.atk[1] : S.atk[0]) || S.walk[0]; c.save(); c.imageSmoothingEnabled = false; c.translate(x, y); c.scale(z * pop, z * pop); c.drawImage(f.c, -f.ax, -f.ay); c.restore(); };
      const tier = G.Mimic.tier(st);
      if (swarm) { for (const [dx, by, id, z] of [[-150, 196, 'mimicling', 2.2], [150, 196, 'mimicling', 2.2], [-104, 168, G.Mimic.alphaId(st), 2], [104, 168, G.Mimic.alphaId(st), 2], [-40, 206, 'mimicling', 2.4], [40, 206, 'mimicling', 2.4], [0, 150, G.Mimic.alphaId(st), 2.3]]) drawM(id, Math.min(3, tier), cx + dx, by, z); }
      else { const S = G.Art.sprite(G.UNITS[G.Mimic.loneId(st)].sprite, tier), f = S.atk[0] || S.walk[0]; drawM(G.Mimic.loneId(st), tier, cx, 172, Math.max(1, 112 / Math.max(10, f.h))); }
      if (r < 0.78) { c.fillStyle = `rgba(255,255,255,${Math.max(0, 1 - (r - 0.45) / 0.33) * 0.85})`; c.fillRect(0, 0, G.W, G.H); }
      for (let i = 0; i < (swarm ? 24 : 14); i++) { const a = i * 0.45 + 0.3, d = (r - 0.45) * 160; if (d > 0 && d < 140) { c.fillStyle = i % 3 ? '#ffd23a' : '#c89a3a'; c.fillRect(cx + Math.cos(a) * d - 2, 120 - Math.sin(a) * d * 0.7 + d * d * 0.004, 4, 4); } } // coins scatter
      const sc = 1 + Math.max(0, 0.2 - (r - 0.45)) * 3;
      c.save(); c.translate(cx, 238); c.scale(sc, sc); G.txt(c, swarm ? 'MIMIC SWARM!' : "IT'S A MIMIC!", 0, 0, '#ff4a4a', 26, 'center', true, true); c.restore();
      G.txt(c, swarm ? 'The whole trove was a nest. Beat them all to claim the hoard' : 'A big one. Defeat it to claim its hoard', cx, 262, '#ffd8a0', 12, 'center');
      if (r > 1.75 && !spring.went) { spring.went = true; G.go(G.BattleScene('mimic', node.col)); }
    }
  };

  // ---------- the hoard after a won mimic fight ----------
  function hoardScene() {
    const s = RN.s, t = here();
    if (!t || !t.hoard) return G.MapScene();
    const H = t.hoard, swarm = t.kind === 'trove', relic = H.relic && !s.relics.includes(H.relic) ? H.relic : null, gems = relic ? H.gems.slice(1) : H.gems.slice(0);
    if (!t.paid) { t.paid = true; s.money += H.gold; if (relic) { s.relics.push(relic); if (RN.gotRelic) RN.gotRelic(relic); } for (const g of gems) s.gems.push(g); RN.save(); }
    G.townMusic(); G.handSel = null;
    let pick = null, left = false;
    const back = () => { if (left) return; left = true; delete s.treasure; RN.save(); G.go(G.MapScene()); };
    return {
      draw(c, tm) {
        G.envBackdrop(c, tm, 'hoard:' + s.node);
        const gr = c.createRadialGradient(G.W / 2, G.H / 2 - 40, 5, G.W / 2, G.H / 2 - 40, 300); gr.addColorStop(0, 'rgba(255,200,90,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
        G.midBlock(c, () => this.body(c, tm));
        if (!t.taken && H.cards.every((cd) => !['ok', 'merge'].includes(RN.canAdd(cd)))) G.drawHandStrip(c, tm, G.H - 78, { noGems: true });
      },
      body(c, tm) {
        const cx = G.W / 2;
        G.txt(c, swarm ? "The Swarm's Hoard" : "The Mimic's Hoard", cx, 24, '#ffd23a', 20, 'center', true, true);
        G.txt(c, swarm ? 'A whole nest of mimics, and everything they ever swallowed' : 'Far richer than any supply cache', cx, 44, '#e8d8b8', 11, 'center');
        const items = [['gold']].concat(relic ? [['relic', relic]] : []).concat(gems.map((g) => ['gem', g])), bw = 132, gap = 8, x0 = cx - (items.length * (bw + gap) - gap) / 2, by = 58;
        items.forEach(([k, v], i) => { const x = x0 + i * (bw + gap); G.panel(c, x, by, bw, 50, '#1a1220');
          if (k === 'gold') { c.drawImage(G.icons.coin, x + 8, by + 9, 32, 32); G.txt(c, `+$${H.gold}`, x + 48, by + 19, '#ffd23a', 17, 'left', true, true); G.txt(c, 'gold', x + 48, by + 37, '#cfc6d8', 9, 'left'); }
          else if (k === 'relic') { const R = G.RELICS[v]; c.drawImage(G.icons[R.icon], x + 8, by + 9, 32, 32); G.txt(c, R.name, x + 46, by + 19, '#ffc531', 11, 'left', true); G.txt(c, 'Relic', x + 46, by + 36, '#cfc6d8', 9, 'left'); G.hit(x, by, bw, 50, { info: { relic: v } }); }
          else { const gi = G.gemInfo(v); G.drawGem(c, v, x + 10, by + 11, 28, tm); G.txt(c, gi.name, x + 46, by + 19, gi.color, 11, 'left', true); G.txt(c, 'Gemstone', x + 46, by + 36, '#cfc6d8', 9, 'left'); G.hit(x, by, bw, 50, { info: { item: { type: 'gem', rarity: v } } }); } });
        if (!t.taken) {
          G.txt(c, 'Something still squirms in its belly: take one', cx, 126, '#e0d8ea', 12, 'center');
          const cw = 72, k = H.cards.length, gx = cx - (k * 84) / 2;
          H.cards.forEach((cd, i) => { const x = gx + i * 84 + 6, y = 138; G.drawCardFx(c, cd, x, y, cw, 100, { time: tm, sel: pick === cd, halo: G.RAR[G.cardDef(cd).rarity].idx >= 3 ? G.RAR[G.cardDef(cd).rarity].color : null });
            G.hit(x, y, cw, 100, { info: cd, click: () => { pick = pick === cd ? null : cd; G.Sfx.play('cardSelect'); } });
            if (pick === cd) G.button(c, 'Take', x + 6, y + 106, 60, 22, '#3d8b4a', () => { const r = RN.addCard(cd); if (!r.ok) { G.toast(r.msg + ' — sell a card below to make room', '#ff7a7a'); G.Sfx.play('deny'); return; }
              t.taken = true; G.Sfx.play(r.merged ? 'tierup' : 'buy'); RN.save(); back(); }, { size: 12 }); });
        }
        const strip = !t.taken && H.cards.every((cd) => !['ok', 'merge'].includes(RN.canAdd(cd))); // (the hand strip is up: Onward goes beside the cards)
        if (strip) G.button(c, 'Onward', cx + (H.cards.length * 84) / 2 + 12, 176, 92, 24, '#7a4a3a', back, { size: 12 }); else G.button(c, 'Onward', cx - 50, 294, 100, 26, '#7a4a3a', back, { size: 12 }); // (well below the Take button)
      },
    };
  }

  // a treasure fight reads as one: coins and a few gems spilled across the mimics' side of the field
  { const Battle0 = G.Battle; G.Battle = (cfg) => { const B = Battle0(cfg), m = !(cfg && cfg.ship) && G.Treasure.fightMode(); if (!m) return B;
      let r = ((cfg && cfg.seed) | 0) * 9301 + 49297; const R = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; };
      const W = (cfg && cfg.w) || 640, H = (cfg && cfg.h) || 272, bits = [];
      for (let i = 0; i < (m === 'swarm' ? 34 : 20); i++) bits.push({ x: W * (0.6 + R() * 0.32), y: H * (0.14 + R() * 0.74), g: R() < 0.1 ? ['#ff3d5e', '#3d8bff', '#4cc05a', '#c05aff'][(R() * 4) | 0] : null, ph: R() * 6 });
      (B.groundFx = B.groundFx || []).push({ draw(c, bt) { for (const o of bits) { const x = Math.round(o.x), y = Math.round(o.y);
        if (o.g) { c.fillStyle = '#1a0c08'; c.fillRect(x - 1, y - 2, 4, 4); c.fillStyle = o.g; c.fillRect(x, y - 1, 2, 2); }
        else { c.fillStyle = '#8a5a10'; c.fillRect(x, y + 1, 4, 1); c.fillStyle = '#f0c030'; c.fillRect(x, y - 1, 4, 2); c.fillStyle = '#fff0a0'; c.fillRect(x + 1, y - 1, 1, 1); }
        if (Math.sin(bt * 2.2 + o.ph) > 0.97) { c.fillStyle = '#ffffff'; c.fillRect(x + 1, y - 3, 1, 1); } } } });
      return B; }; }

  // Continue lands back at the treasure: unopened chests, the mimic fight, or the hoard
  const resume0 = G.resume;
  G.resume = () => { const s = RN.s, t = s && !s.voyage ? here() : null, n = t && nodeOf(t.node);
    if (t && n && (n.type === 'trove' || n.type === 'chest')) { s.inBattle = null; G.go(G.TreasureScene(n)); return; }
    resume0(); };
})();
