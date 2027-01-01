// ===== WARCAMP — the Rustling Bush ('?' event, stage 1-1 only, once a run) =====
// A bush by the road rustles. Tap it (or part the leaves) to see what's inside. Usually something snagged in the
// branches: a coin pouch, a gem, now and then a relic or a lost recruit napping in there. About 1 time in 8 it's two
// goblins who were... having fun. All you see is two green shapes, blurred, bumping away, the
// bush shaking in time and little hearts floating up — until they notice you ("!!"). Then you fight them: the same two
// goblins as the opening skirmish, minus every stitch of clothing (blurred below the waist in every frame; nothing is drawn under
// the blur). The roll is made once per node from the run's seed and kept in the save (RN.s.bush), so a reload or
// Main Menu -> Continue never rerolls it or pays twice.
(() => {
  const RN = G.Run, EV = G._EV, EA = G.EventArt;
  if (!EV) return;
  const { S, AW, art, frame, blitArt, clipArt, say, choices, mkScene, relicIcon, unowned, sky, pines, ground, rect, px, ell, poly } = EV;
  const BUSH = { gob: 0.12, weight: 40 }; // goblins about 1 in 8; on 1-1's '?' stops the bush comes up about 1 time in 4
  G.WIN_GOLD.bush = 3; // a small fight's purse (like a den or a mimic)

  // ---------- the two goblins, sans clothing (enemy only, hidden from the codex) ----------
  const U0 = G.UNITS.goblin_stabbers, GOB = G._GOB;
  const bare = (id, name, sprite) => { G.UNITS[id] = Object.assign({}, U0, { id, name, count: 1, sprite, hidden: true, enemyOnly: true, noCodex: true, veil: 1 }); }; // (veil: the blurred box stays on its hips when it falls, too: js/ragdoll.js)
  bare('goblin_bare', 'Startled Goblin', 'goblin_bare'); bare('goblin_bare_f', 'Flustered Goblin', 'goblin_bare_f');
  if (GOB && G.Art && G.Art.register) {
    const { SPECS, humanoidGen } = GOB;
    // a box of blurred green below the waist (no blocks, no shape in it)
    const groin = (Gx) => { const { P, u } = Gx, T = ['#5c8a40', '#6c9a4c', '#7eaa5a', '#90ba6a', '#a2ca7c', '#b4d890'], x0 = Math.round(Gx.cx - Gx.tW * 0.6), x1 = Math.round(Gx.cx + Gx.tW * 0.6), y0 = Math.round(Gx.hipY - 0.75 * u), y1 = Math.round(Gx.hipY + 2.15 * u), w = x1 - x0, h = y1 - y0; for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) { const a = (x + 0.5) / (w + 1) * 2 - 1, b = (y + 0.5) / (h + 1); P.r(x0 + x, y0 + y, 1, 1, T[Math.max(0, Math.min(5, Math.round(2.6 + 1.5 * Math.cos((Math.abs(a) - 0.48) * 3.6) - a * 0.7 - b * 1.1)))]); } };
    SPECS.goblin_bare = Object.assign({}, SPECS.goblin, { legCol: () => null, boot: () => null, face: () => ({ eye: '#ffe24a' }),
      torso(Gx) { groin(Gx); }, headGear() {}, armGear() {}, weapon: () => 'shank', weapon2: () => null });
    SPECS.goblin_bare_f = Object.assign({}, SPECS.goblin_bare, { seed: 23, face: () => ({ eye: '#ffe24a', earring: true }),
      headGear(Gx) { const { P, hx, hy, hr, u } = Gx; P.se(hx + hr * 0.15, hy - hr * 1.05, 1.5 * u, 1.2 * u, '#2a3a1a'); P.px(hx - hr * 0.1, hy - hr * 1.25, '#44582a'); } }); // a little topknot
    G.Art.register('goblin_bare', humanoidGen('goblin_bare'), { throwPose: true });
    G.Art.register('goblin_bare_f', humanoidGen('goblin_bare_f'), { throwPose: true });
  }

  // ---------- the roll: once per node, from the run's seed ----------
  const nodeOf = () => RN.s.map && RN.s.map.nodes.find((q) => q.id === RN.s.node);
  const colOf = () => { const n = nodeOf(); return n ? n.col : 1; };
  const roll = () => {
    const s = RN.s, R = G.Art.rng((((s.seed | 0) >>> 0) ^ Math.imul((s.node | 0) + 11, 40503) ^ 0x5bd1e995) | 0); R(); R();
    const b = { node: s.node, phase: 'closed' };
    if (R() < (RN.luck ? RN.luck(BUSH.gob, false) : BUSH.gob)) { b.out = 'gobs'; return b; } // (Loaded Dice: fewer startled goblins)
    const y = R();
    if (y < 0.55) { b.out = 'gold'; b.amount = 6 + Math.floor(R() * 7); }
    else if (y < 0.55 + G.GEMS.bush) { b.out = 'gem'; b.gem = G.rollGem('found', R); }
    else if (y < 0.63 + G.GEMS.bush && unowned().length) { const l = unowned(); b.out = 'relic'; b.relic = l[Math.floor(R() * l.length)]; }
    else { b.out = 'card'; b.card = Object.assign(RN.foundUnit(R), { uid: 'bush' + s.node, recruit: 1 }); }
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
  // two green shapes, bumping away, out of focus: nothing but soft blobs is ever drawn, melting into the green of the bush
  const goblins = (g, t, noticed, cx, by) => {
    const beat = noticed ? 0 : Math.max(0, Math.sin(t * 9)) * 2.2, a = cx - 6 + beat, b = cx + 6 - beat, y0 = by - 22;
    const RB = ['#2e4a22', '#38582a', '#446a2e', '#517e33', '#5f923a', '#6da643', '#7cb84e'], BL = [[a, by - 8.5, 6.4, 8.6, 1], [b, by - 8.5, 6.4, 8.6, 1], [a, by - 18, 5, 4.8, 0.9], [b, by - 18, 5, 4.8, 0.9]];
    for (let y = y0 - 1; y < by; y++) for (let x = Math.round(cx) - 14; x < cx + 15; x++) { let f = 0; for (const [X, Y, rx, ry, w] of BL) { const q = ((x + 0.5 - X) / rx) ** 2 + ((y + 0.5 - Y) / ry) ** 2; f = Math.max(f, w * Math.exp(-q * 0.95)); } const e = Math.max(Math.abs(x + 0.5 - cx) / 14, (by - y) / 24); if (f < 0.1 && e > 0.9) continue; g.fillStyle = RB[Math.max(0, Math.min(6, Math.round(f * 6.6 + 0.35 * Math.sin(x * 0.7 + y * 0.5 + t * 2))))]; g.fillRect(x, y, 1, 1); } // (the blur, breathing a little)
    // the goblins' ears poke out above the blur
    poly(g, [[a - 2, y0 + 1], [a - 6, y0 - 3], [a - 1, y0 - 1]], '#72b03c'); poly(g, [[b + 2, y0 + 1], [b + 6, y0 - 3], [b + 1, y0 - 1]], '#72b03c');
    if (!noticed) for (let i = 0; i < 3; i++) { const ph = (t * 0.55 + i / 3) % 1; if (ph < 0.85) heart(g, Math.round(cx - 3 + Math.sin(t * 2 + i * 2) * 5), Math.round(y0 - 6 - ph * 14), ph < 0.5 ? '#ff6a9a' : '#ff9abc'); }
  };
  const landOf = () => { const l = G.EvLand && G.EvLand.of(), A = G.EventArtB && G.EventArtB.roads; if (l && A && A.LAND[l]) return l; const q = palOf(); return q === PAL.snow ? 'snow' : q === PAL.ash ? 'ash' : 'forest'; };
  const draw = (g, t, b, openT) => { if (G.EventArtB) return G.EventArtB.bush(g, t, b, openT, { land: landOf(), goblins }); // (the moonlit thicket of js/eventart_b.js)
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
    const fight = () => { b.phase = 'fight'; RN.save(); G.Sfx.play('roar'); G.go(G.fight('bush', colOf())); };
    const full = () => b.out === 'card' && !b.taken && !['ok', 'merge'].includes(RN.canAdd(b.card));
    const sc = mkScene({ top: '#141e14', bot: '#060a06', tick: (dt) => { openT += dt; }, body(c, t) {
      const W = G.EvRoads.say('bush'), L = frame(c, W.title, '#9ad86a', true); // (the words of the land: js/eventwords.js)
      const e = art('bush', '#8ac0e8'); draw(e.g, t, b, openT); blitArt(c, e, L); if (G.EventArtB) clipArt(c, L, () => G.EventArtB.bushLight(c, L, t, b, openT, landOf()));
      if (b.phase === 'closed') {
        // (opened only with the 'Part the leaves' button: tapping the picture does nothing)
        say(c, L, W.who, `${W.scene} Something is in there.`);
        choices(c, L, [{ label: W.part, fn: openIt }, { label: 'Leave it be', col: '#7a4a3a', fn: done }]);
        return;
      }
      if (b.out === 'gobs') {
        const noticed = openT > 1.8;
        if (noticed) clipArt(c, L, () => { const x = L.ax + 60 * S, y = L.ay + 30 * S; G.txt(c, '!!', x - 8, y, '#ffe24a', 22, 'center', true, true); });
        say(c, L, noticed ? 'Oh. Oh no.' : 'Oh.', noticed ? 'Two goblins are... having fun. They freeze. They look at you. You look at them. "!!" They grab their shanks — and nothing else.' : 'Two goblins are... having fun.');
        if (noticed) choices(c, L, [{ label: 'Fight!', col: '#b03a2a', fn: fight }]);
        return;
      }
      const HEAD = { gold: W.gold, gem: W.gem, relic: 'Something old and odd', card: 'A lost recruit' };
      const nm = b.card ? (G.unitName ? G.unitName(G.UNITS[b.card.id], 1) : G.UNITS[b.card.id].name) : '';
      const msg = b.out === 'gold' ? `A coin pouch, ${W.twig}: +$${b.amount}.` : b.out === 'gem' ? `A ${G.gemInfo(b.gem).name} gemstone, ${W.fork}.`
        : b.out === 'relic' ? `Someone hid the ${G.RELICS[b.relic] ? G.RELICS[b.relic].name : 'relic'} in here and never came back for it.`
        : (G.UNITS[b.card.id].count || 1) > 1 ? (b.taken ? `The ${nm} fall in with your army.` : `A few ${nm} were napping ${W.nap}. "Is the war still on? Can we come?"`)
        : (b.taken ? `The ${nm} falls in with your army.` : `${/^[AEIOU]/i.test(nm) ? 'An' : 'A'} ${nm} was napping ${W.nap}. "Is the war still on? Can I come?"`);
      L.side = b.out === 'card' ? 66 : 0; L.keep = b.out === 'card' ? 0 : 34; let y = say(c, L, HEAD[b.out], msg, '#9affb0') + 4;
      if (b.out === 'gold') { c.drawImage(G.icons.coin, L.px, y, 26, 26); G.txt(c, `+$${b.amount}`, L.px + 32, y + 13, '#ffd23a', 16, 'left', true, true); }
      if (b.out === 'gem' && G.gemIcon && G.gemIcon[b.gem]) { G.drawGem(c, b.gem, L.px, y, 30, t); G.hit(L.px, y, 30, 30, { info: { item: { type: 'gem', rarity: b.gem } } }); }
      if (b.out === 'relic') { relicIcon(c, b.relic, L.px, y, 30); G.hit(L.px, y, 30, 30, { info: { relic: b.relic } }); }
      if (b.out === 'card') {
        const yy = L.py + 17; G.drawOffer(c, b.card, L.px, yy, 56, 78, { time: t, taken: b.taken }); G.hit(L.px, yy, 56, 78, { info: b.card });
        if (!b.taken && full()) G.prose(c, 'Hand full: tap a card below to sell one', L.px + 66, y + 1, L.pw - 66, { col: '#ff9a8a', h: L.ay + L.ah * S - 38 - y });
        if (!b.taken) { choices(c, L, [{ label: 'Take them in', fn: () => { const r = G.Run.addCard(b.card); if (!r.ok) { G.toast(r.msg, '#ff7a7a'); G.Sfx.play('deny'); return; } b.taken = true; G.Sfx.play(r.merged ? 'tierup' : 'buy'); if (r.merged) G.toast(`${G.UNITS[b.card.id].name} evolved to Tier ${r.merged.tier}!`, '#ffd23a'); RN.save(); } },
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
  { const ea = RN.enemyArmy; RN.enemyArmy = (kind, col, full) => kind !== 'bush' ? ea.call(RN, kind, col, full) : [
      { card: { id: 'goblin_bare', kind: 'unit', tier: 1, n: 1, uid: 'bz0' }, x: 428, y: 134 }, { card: { id: 'goblin_bare_f', kind: 'unit', tier: 1, n: 1, uid: 'bz1' }, x: 436, y: 160 }]; }
  { const rw = RN.reward; RN.reward = (unused, kind, peek, spells) => { const lines = rw.call(RN, unused, kind, peek, spells); if (kind !== 'bush') return lines;
      if (lines[0]) lines[0][0] = 'Goblins flushed out'; lines.splice(1, 0, ['Caught with their trousers down', 2]); // (they had no trousers)
      const b = RN.s.bush; if (b && !peek) b.phase = 'done'; return lines; }; } // (saved by the battle's finish)
  G.BUSH_LOSS = 'Routed by two naked goblins. The bards will be singing about this one for years.';
  // Main Menu -> Continue: back to the bush (opened or not), or back into the fight
  { const resume0 = G.resume; G.resume = () => { const s = RN.s, b = s && !s.voyage ? here() : null;
      if (b && b.phase === 'fight') { G.go(G.fight('bush', colOf())); return; }
      if (b && (b.phase === 'closed' || b.phase === 'open')) { G.go(bushScene()); return; }
      resume0(); }; }
})();
