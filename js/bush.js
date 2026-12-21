// ===== WARCAMP — the Rustling Bush ('?' event, stage 1-1 only, once a run) =====
// A bush by the road rustles. Tap it (or part the leaves) to see what's inside. Usually something snagged in the
// branches: a coin pouch, a gem, now and then a relic or a lost recruit napping in there. About 1 time in 8 it's two
// goblins who were... having fun. All you see is two green shapes behind a big pixel-mosaic censor, bumping away, the
// bush shaking in time and little hearts floating up — until they notice you ("!!"). Then you fight them: the same two
// goblins as the opening skirmish, minus every stitch of clothing (mosaic-censored in every frame; nothing is drawn under
// the censor). The roll is made once per node from the run's seed and kept in the save (RN.s.bush), so a reload or
// Main Menu -> Continue never rerolls it or pays twice.
(() => {
  const RN = G.Run, EV = G._EV, EA = G.EventArt;
  if (!EV) return;
  const { S, AW, art, frame, blitArt, clipArt, say, choices, mkScene, relicIcon, unowned, sky, pines, ground, rect, px, ell, poly } = EV;
  const BUSH = { gob: 0.12, weight: 40 }; // goblins about 1 in 8; on 1-1's '?' stops the bush comes up about 1 time in 4
  G.WIN_GOLD.bush = 6; // a small fight's purse (like a den or a mimic)

  // ---------- the two goblins, sans clothing (enemy only, hidden from the codex) ----------
  const U0 = G.UNITS.goblin_stabbers, GOB = G._GOB;
  const bare = (id, name, sprite) => { G.UNITS[id] = Object.assign({}, U0, { id, name, count: 1, sprite, hidden: true, enemyOnly: true, noCodex: true }); };
  bare('goblin_bare', 'Startled Goblin', 'goblin_bare'); bare('goblin_bare_f', 'Flustered Goblin', 'goblin_bare_f');
  if (GOB && G.Art && G.Art.register) {
    const { SPECS, humanoidGen } = GOB;
    // a censor block: chunky mosaic cells (twice the sprite's pixel size) in mixed greens, so it reads as "pixelated" at a glance
    const LIT = ['#f4fae6', '#e2f2c4', '#fbfdf2'], DRK = ['#2c5016', '#3a6020', '#24440f'];
    const mosaic = (Gx, x0, y0, w, h) => { const { P, u } = Gx, cs = Math.max(2, Math.round(u * 1.6)); // a high-contrast checker of big cells: unmistakably "censored"
      for (let y = y0, j = 0; y < y0 + h - 0.01; y += cs, j++) for (let x = x0, i = 0; x < x0 + w - 0.01; x += cs, i++) P.r(x, y, Math.min(cs, x0 + w - x), Math.min(cs, y0 + h - y), ((i + j) & 1 ? LIT : DRK)[(i * 7 + j * 3) % 3]); };
    const groin = (Gx) => mosaic(Gx, Gx.cx - Gx.tW * 0.62, Gx.hipY - 0.9 * Gx.u, Gx.tW * 1.24, 3.6 * Gx.u); // (a touch wider than the hips, so it reads as laid over them)
    SPECS.goblin_bare = Object.assign({}, SPECS.goblin, { legCol: () => null, boot: () => null, face: () => ({ eye: '#ffe24a' }),
      torso(Gx) { groin(Gx); }, headGear() {}, armGear() {}, weapon: () => 'shank', weapon2: () => null });
    SPECS.goblin_bare_f = Object.assign({}, SPECS.goblin_bare, { seed: 23, face: () => ({ eye: '#ffe24a', earring: true }),
      torso(Gx) { groin(Gx); mosaic(Gx, Gx.cx - Gx.tW * 0.62, Gx.tTop + 0.8 * Gx.u, Gx.tW * 1.24, 2.2 * Gx.u); }, // and a censor bar across the chest
      headGear(Gx) { const { P, hx, hy, hr, u } = Gx; P.se(hx + hr * 0.15, hy - hr * 1.05, 1.5 * u, 1.2 * u, '#2a3a1a'); P.px(hx - hr * 0.1, hy - hr * 1.25, '#44582a'); } }); // a little topknot
    G.Art.register('goblin_bare', humanoidGen('goblin_bare'), { throwPose: true });
    G.Art.register('goblin_bare_f', humanoidGen('goblin_bare_f'), { throwPose: true });
  }

  // ---------- the roll: once per node, from the run's seed ----------
  const nodeOf = () => RN.s.map && RN.s.map.nodes.find((q) => q.id === RN.s.node);
  const colOf = () => { const n = nodeOf(); return n ? n.col : 1; };
  const roll = () => {
    const s = RN.s, R = G.Art.rng((((s.seed | 0) >>> 0) ^ Math.imul((s.node | 0) + 11, 40503) ^ 0x5bd1e995) | 0); R(); R();
    const rr = () => { const w = RN.rarityOdds(); let x = R() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return G.RARITIES[i].id; } return 'common'; };
    const b = { node: s.node, phase: 'closed' };
    if (R() < BUSH.gob) { b.out = 'gobs'; return b; }
    const y = R();
    if (y < 0.45) { b.out = 'gold'; b.amount = 6 + Math.floor(R() * 7); }
    else if (y < 0.72) { const r = rr(); b.out = 'gem'; b.gem = r === 'mythic' ? 'legendary' : r; }
    else if (y < 0.8 && unowned().length) { const l = unowned(); b.out = 'relic'; b.relic = l[Math.floor(R() * l.length)]; }
    else { const rar = rr(), pool = (r) => Object.values(G.UNITS).filter((d) => d.rarity === r && !d.hidden && !d.enemyOnly && d.rarity !== 'mythic');
      const l = pool(rar).length ? pool(rar) : pool('common'); b.out = 'card'; b.card = { id: l[Math.floor(R() * l.length)].id, kind: 'unit', tier: 1, uid: 'bush' + s.node }; }
    return b;
  };
  const here = () => { const b = RN.s && RN.s.bush; return b && b.node === RN.s.node ? b : null; };

  // ---------- the picture (100 x 64, shown 3x) ----------
  const PAL = { forest: ['#24461c', '#3d7a2e', '#5aa83a', '#86c64a'], snow: ['#2a4a3a', '#4a7a62', '#9ab8a8', '#e8f0f4'], ash: ['#2a2220', '#4a3a32', '#6a5a4a', '#8a7a64'] };
  const palOf = () => { const k = (G.BIOME_KEYS && G.BIOME_KEYS[RN.s.stage]) || 'forest'; return /snow|frost|tundra|ice|rime/.test(k) ? PAL.snow : /ash|magma|hell|avern|styx|throne|cinder/.test(k) ? PAL.ash : PAL.forest; };
  const sprOf = (key, w, h, paint) => (EA && EA.spr ? EA.spr(key, w, h, paint) : (() => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')); return c; })());
  // one half of the bush (side -1 left, +1 right): a mound of leaf clusters, dark underneath, lit from the top left
  const half = (side, pal) => sprOf(`bush:${pal[1]}:${side}`, 26, 26, (g) => {
    const blobs = [[13, 18, 11, 7], [9, 13, 8, 7], [17, 12, 7, 6], [13, 7, 7, 5], [6, 19, 6, 5], [20, 19, 6, 5]].map(([x, y, rx, ry]) => [side < 0 ? x : 26 - x, y, rx, ry]);
    for (const [x, y, rx, ry] of blobs) ell(g, x + 0.6, y + 0.8, rx, ry, pal[0]);
    for (const [x, y, rx, ry] of blobs) ell(g, x, y, rx - 0.6, ry - 0.6, pal[1]);
    for (const [x, y, rx, ry] of blobs) ell(g, x - rx * 0.25, y - ry * 0.3, rx * 0.55, ry * 0.45, pal[2]);
    for (let i = 0; i < 26; i++) { const x = 3 + ((i * 37) % 20), y = 4 + ((i * 53) % 18); px(g, x + (i % 3), y, i % 4 ? pal[3] : pal[2]); px(g, x + 1, y + 1, pal[0]); } // leaf tips and shadows
    for (let i = 0; i < 5; i++) px(g, 6 + i * 4, 23 + (i % 2), pal[0]);
  });
  const heart = (g, x, y, col) => { rect(g, x, y, 2, 2, col); rect(g, x + 3, y, 2, 2, col); rect(g, x, y + 1, 5, 2, col); rect(g, x + 1, y + 3, 3, 1, col); px(g, x + 2, y + 4, col); px(g, x, y, '#ffd0e0'); };
  // the prize, glinting in the parted leaves
  const prizePic = (g, b, t, cx, by) => {
    const gl = 0.5 + 0.5 * Math.sin(t * 5);
    if (b.out === 'gold') { ell(g, cx, by - 4, 4, 3, '#7a5228'); ell(g, cx - 1, by - 5, 3, 2, '#9a6a34'); rect(g, cx - 2, by - 9, 4, 2, '#5a3a1c'); for (let i = 0; i < 3; i++) px(g, cx - 2 + i * 2, by - 1, '#ffd23a'); px(g, cx + 3, by - 2, '#ffe88a'); }
    else if (b.out === 'gem') { const col = (G.gemInfo && G.gemInfo(b.gem).color) || '#5aa8ff'; poly(g, [[cx, by - 10], [cx + 4, by - 6], [cx, by - 1], [cx - 4, by - 6]], col); poly(g, [[cx, by - 10], [cx - 4, by - 6], [cx, by - 6]], '#ffffff80'); px(g, cx - 1, by - 8, '#ffffff'); }
    else if (b.out === 'relic') { rect(g, cx - 4, by - 7, 8, 6, '#6a4a2a'); rect(g, cx - 4, by - 8, 8, 2, '#8a6a3a'); rect(g, cx - 1, by - 6, 2, 2, '#ffd23a'); }
    else if (b.out === 'card') { ell(g, cx, by - 3, 5, 3, '#8a7a6a'); ell(g, cx - 3, by - 5, 2, 2, '#d8b088'); px(g, cx - 4, by - 5, '#2a1a10'); for (let i = 0; i < 2; i++) { const ph = (t * 0.6 + i * 0.5) % 1; px(g, cx + 2 + ph * 4, by - 9 - ph * 6, '#e8e8f0'); } } // a recruit, napping ("z")
    if (gl > 0.7) { px(g, cx + 5, by - 11, '#fff8d0'); px(g, cx + 4, by - 12, '#fff8d0'); px(g, cx + 6, by - 12, '#fff8d0'); }
  };
  // two green shapes, bumping away behind a big mosaic. Nothing but blobs is ever drawn; the mosaic covers them entirely
  const goblins = (g, t, noticed, cx, by) => {
    const beat = noticed ? 0 : Math.max(0, Math.sin(t * 9)) * 2.2, a = cx - 6 + beat, b = cx + 6 - beat;
    const MG = ['#6aa83c', '#7cbc4a', '#5a9432', '#8ccc5a'], BG = ['#2e4a22', '#3a5a2a', '#345226'];
    const inBlob = (x, y) => [[a, by - 9, 5, 8], [b, by - 9, 5, 8], [a, by - 18, 3.5, 3.5], [b, by - 18, 3.5, 3.5]].some(([X, Y, rx, ry]) => ((x - X) / rx) ** 2 + ((y - Y) / ry) ** 2 <= 1);
    const x0 = cx - 13, y0 = by - 22, sh = Math.floor(t * 6); // the censor: chunky 3px cells over the whole pair, shimmering a little
    for (let y = y0; y < by; y += 3) for (let x = x0; x < cx + 14; x += 3) { const k = (Math.imul(x + 101, 73856093) ^ Math.imul(y + 37, 19349663) ^ Math.imul(sh, 83492791)) >>> 0; rect(g, x, y, Math.min(3, cx + 14 - x), Math.min(3, by - y), inBlob(x + 1.5, y + 1.5) ? MG[(k >>> 3) % MG.length] : BG[(k >>> 5) % BG.length]); }
    // the goblins' ears poke out above the censor
    poly(g, [[a - 2, y0 + 1], [a - 6, y0 - 3], [a - 1, y0 - 1]], '#72b03c'); poly(g, [[b + 2, y0 + 1], [b + 6, y0 - 3], [b + 1, y0 - 1]], '#72b03c');
    if (!noticed) for (let i = 0; i < 3; i++) { const ph = (t * 0.55 + i / 3) % 1; if (ph < 0.85) heart(g, Math.round(cx - 3 + Math.sin(t * 2 + i * 2) * 5), Math.round(y0 - 6 - ph * 14), ph < 0.5 ? '#ff6a9a' : '#ff9abc'); }
  };
  const draw = (g, t, b, openT) => {
    const pal = palOf(), snowy = pal === PAL.snow, ash = pal === PAL.ash;
    sky(g, AW, 64, ash ? ['#3a2422', '#5a3028', '#7a4030', '#9a5a3a'] : snowy ? ['#9ab8d0', '#b0c8dc', '#c8d8e4', '#dce6ee'] : ['#8ac0e8', '#a0cce8', '#bcd8e8', '#d0e4e8'], 30);
    pines(g, AW, 32, ash ? '#3a2a26' : snowy ? '#4a6a6a' : '#3e6a4a', 71, 10);
    ground(g, AW, 64, 33, ash ? '#5a4a3e' : snowy ? '#e4ecf0' : '#5a8a3a', ash ? '#6a5a4a' : snowy ? '#c8d8e0' : '#6a9a48');
    poly(g, [[0, 64], [24, 33], [34, 33], [20, 64]], ash ? '#7a6a58' : snowy ? '#c8c0b0' : '#a08a5a'); // the road
    const cx = 60, by = 58, pal3 = pal, open = b && b.phase !== 'closed' ? Math.min(1, openT * 3) : 0;
    // the rustle: a burst every couple of seconds while it's closed; in time with the goblins once they're revealed
    const gobs = b && b.out === 'gobs' && open > 0, noticed = gobs && openT > 1.8, rust = !open ? (t % 2.6 < 0.6 ? Math.sin(t * 40) * 1.2 : 0) : gobs && !noticed ? Math.sin(t * 9) * 1 : 0;
    ell(g, cx, by + 1, 22, 3, ash ? '#3a2e26' : snowy ? '#b8c4cc' : '#3a5a26'); // the bush's shadow
    if (open > 0) { if (gobs) goblins(g, t, noticed, cx, by - 1); else prizePic(g, b, t, cx, by - 2); }
    const L0 = half(-1, pal3), R0 = half(1, pal3), d = Math.round(open * 9);
    g.drawImage(R0, Math.round(cx - 1 + d - rust * 0.6), by - 24); g.drawImage(L0, Math.round(cx - 25 - d + rust), by - 24); // (closed: the two halves overlap, so there's no seam)
    if (!open && t % 2.6 < 0.9) for (let i = 0; i < 3; i++) { const ph = ((t % 2.6) / 0.9 + i * 0.3) % 1; px(g, cx - 10 + i * 9 + Math.sin(t * 6 + i) * 3, by - 22 + ph * 22, pal3[i % 2 ? 2 : 3]); } // leaves drifting off
  };

  // ---------- the scene ----------
  const bushScene = () => {
    G.townMusic(); if (G.Voice) G.Voice.reset();
    const s = RN.s; let b = here(); if (!b) { b = s.bush = roll(); RN.save(); }
    let openT = b.phase === 'closed' ? 0 : 9;
    const pay = () => { if (b.paid) return; b.paid = true;
      if (b.out === 'gold') { s.money += b.amount; G.Sfx.play('coin'); }
      else if (b.out === 'gem') { s.gems.push(b.gem); G.Sfx.play('gem'); }
      else if (b.out === 'relic') { s.relics.push(b.relic); if (RN.gotRelic) RN.gotRelic(b.relic); G.Sfx.play('relic'); } };
    const openIt = () => { if (b.phase !== 'closed') return; b.phase = 'open'; openT = 0; if (b.out !== 'gobs' && b.out !== 'card') pay(); RN.save(); G.Sfx.play(b.out === 'gobs' ? 'squeak' : 'pack'); };
    const done = () => { b.phase = 'done'; RN.save(); G.go(G.MapScene()); };
    const fight = () => { b.phase = 'fight'; RN.save(); G.Sfx.play('roar'); G.go(G.BattleScene('bush', colOf())); };
    const full = () => b.out === 'card' && !b.taken && !['ok', 'merge'].includes(RN.canAdd(b.card));
    const sc = mkScene({ top: '#141e14', bot: '#060a06', tick: (dt) => { openT += dt; }, body(c, t) {
      const L = frame(c, 'The Rustling Bush', '#9ad86a', true);
      const e = art('bush', '#8ac0e8'); draw(e.g, t, b, openT); blitArt(c, e, L);
      if (b.phase === 'closed') {
        G.hit(L.ax, L.ay, AW * S, L.ah * S, { label: 'Tap the bush', click: openIt });
        if (t % 1.6 < 1.1) G.txt(c, 'Tap the bush', L.ax + AW * S / 2, L.ay + L.ah * S - 14, '#ffffff', 12, 'center', true, true);
        say(c, L, 'A rustling bush', 'By the roadside, a thick bush rustles... stops... and rustles again. Something is in there.');
        choices(c, L, [{ label: 'Part the leaves', fn: openIt }, { label: 'Leave it be', col: '#7a4a3a', fn: done }]);
        return;
      }
      if (b.out === 'gobs') {
        const noticed = openT > 1.8;
        if (noticed) clipArt(c, L, () => { const x = L.ax + 60 * S, y = L.ay + 30 * S; G.txt(c, '!!', x - 8, y, '#ffe24a', 22, 'center', true, true); });
        say(c, L, noticed ? 'Oh. Oh no.' : 'Oh.', noticed ? 'Two goblins are... having fun. They freeze. They look at you. You look at them. "!!" They grab their shanks — and nothing else.' : 'Two goblins are... having fun.');
        if (noticed) choices(c, L, [{ label: 'Fight!', col: '#b03a2a', fn: fight }]);
        return;
      }
      const HEAD = { gold: 'Snagged in the branches', gem: 'A glint among the leaves', relic: 'Something old and odd', card: 'A lost recruit' };
      const nm = b.card ? (G.unitName ? G.unitName(G.UNITS[b.card.id], 1) : G.UNITS[b.card.id].name) : '';
      const msg = b.out === 'gold' ? `A coin pouch, caught on a twig: +$${b.amount}.` : b.out === 'gem' ? `A ${G.gemInfo(b.gem).name} gemstone, wedged between two branches.`
        : b.out === 'relic' ? `Someone hid the ${G.RELICS[b.relic] ? G.RELICS[b.relic].name : 'relic'} in here and never came back for it.`
        : (G.UNITS[b.card.id].count || 1) > 1 ? (b.taken ? `The ${nm} fall in with your army.` : `A few ${nm} were napping in the bush. "Is the war still on? Can we come?"`)
        : (b.taken ? `The ${nm} falls in with your army.` : `${/^[AEIOU]/i.test(nm) ? 'An' : 'A'} ${nm} was napping in the bush. "Is the war still on? Can I come?"`);
      let y = say(c, L, HEAD[b.out], msg, '#9affb0') + 4;
      if (b.out === 'gold') { c.drawImage(G.icons.coin, L.px, y, 26, 26); G.txt(c, `+$${b.amount}`, L.px + 32, y + 13, '#ffd23a', 16, 'left', true, true); }
      if (b.out === 'gem' && G.gemIcon && G.gemIcon[b.gem]) { c.drawImage(G.gemIcon[b.gem], L.px, y, 30, 30); G.hit(L.px, y, 30, 30, { info: { item: { type: 'gem', rarity: b.gem } } }); }
      if (b.out === 'relic') { relicIcon(c, b.relic, L.px, y, 30); G.hit(L.px, y, 30, 30, { info: { relic: b.relic } }); }
      if (b.out === 'card') {
        const yy = Math.min(y, L.ay + L.ah * S - 122); G.drawCardFx(c, b.card, L.px, yy, 56, 78, { time: t }); G.hit(L.px, yy, 56, 78, { info: b.card });
        if (!b.taken && full()) G.txt(c, 'Hand full: tap a card below to sell one', L.px + 64, yy + 40, '#ff9a8a', 10);
        if (!b.taken) { choices(c, L, [{ label: 'Take them in', fn: () => { const r = RN.addCard(b.card); if (!r.ok) { G.toast(r.msg, '#ff7a7a'); G.Sfx.play('deny'); return; } b.taken = true; G.Sfx.play(r.merged ? 'tierup' : 'buy'); if (r.merged) G.toast(`${G.UNITS[b.card.id].name} evolved to Tier ${r.merged.tier}!`, '#ffd23a'); RN.save(); } },
          { label: 'Let them sleep', col: '#7a4a3a', fn: done }]); return; }
      }
      choices(c, L, [{ label: 'Onward', fn: done }]);
    }, after: (c, t) => { if (b.out === 'card' && b.phase === 'open' && !b.taken && full()) G.drawHandStrip(c, t, G.H - 78, { noGems: true }); } });
    sc._dbg = () => ({ b: JSON.parse(JSON.stringify(b)), openT });
    return sc;
  };

  // ---------- registry, fight, rewards and resume hooks ----------
  (G.addEvent || ((e) => { (G.EVENTS = G.EVENTS || []).push(e); }))({ id: 'bush', name: 'The Rustling Bush', weight: BUSH.weight, kind: 'risky',
    ok: () => (RN.s.stage | 0) === 0 && !RN.s.bushSeen, // 1-1 only, and once a run
    scene: () => { RN.s.bushSeen = true; RN.save(); return bushScene(); } });
  G.BushScene = bushScene;
  // the fight: the opening skirmish's two goblins, minus their clothes
  { const ea = RN.enemyArmy; RN.enemyArmy = (kind, col) => kind !== 'bush' ? ea.call(RN, kind, col) : [
      { card: { id: 'goblin_bare', kind: 'unit', tier: 1, n: 1, uid: 'bz0' }, x: 428, y: 134 }, { card: { id: 'goblin_bare_f', kind: 'unit', tier: 1, n: 1, uid: 'bz1' }, x: 436, y: 160 }]; }
  { const rw = RN.reward; RN.reward = (unused, kind) => { const lines = rw.call(RN, unused, kind); if (kind !== 'bush') return lines;
      if (lines[0]) lines[0][0] = 'Goblins flushed out'; lines.splice(1, 0, ['Caught with their trousers down', 2]); // (they had no trousers)
      const b = RN.s.bush; if (b) b.phase = 'done'; return lines; }; } // (saved by the battle's finish)
  G.BUSH_LOSS = 'Routed by two naked goblins. The bards will be singing about this one for years.';
  // Main Menu -> Continue: back to the bush (opened or not), or back into the fight
  { const resume0 = G.resume; G.resume = () => { const s = RN.s, b = s && !s.voyage ? here() : null;
      if (b && b.phase === 'fight') { G.go(G.BattleScene('bush', colOf())); return; }
      if (b && (b.phase === 'closed' || b.phase === 'open')) { G.go(bushScene()); return; }
      resume0(); }; }
})();
