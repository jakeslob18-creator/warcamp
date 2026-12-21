// ===== WARCAMP — mimics: treasure chests that bite back (enemy-only) =====
// Some '?' chests are mimics. Opening one springs it to life, and you fight it (plus a few mimiclings) as hard as a
// beast den of that sub-stage; beat it and its hoard pays out far more than a normal chest.
(() => {
  const A = G.Art, K = G.SCALE, sh = A.shade;
  function cv(w, h) { const [c, g] = A.canvas(Math.ceil(w * K), Math.ceil(h * K)); g.scale(K, K); return [c, g, A.pen(g)]; }
  function glow(c, x, y, r, col, a = 0.5) {
    const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.fillStyle = col;
    for (let i = 3; i >= 1; i--) { g.globalAlpha = a * (0.16 + (3 - i) * 0.17); g.beginPath(); g.arc(Math.round(x * K), Math.round(y * K), Math.max(1, r * K * i / 3), 0, 7); g.fill(); }
    g.restore();
  }
  // the three chests: a plain wooden one (rare), an iron-bound one (epic) and a gilded hoard chest with gems (legendary)
  const GRADE = {
    wood: { wood: '#8a5a2a', woodD: '#5e3a18', band: '#6a6e78', bandL: '#b0b4be', lock: '#c89a3a', k: 1 },
    iron: { wood: '#4c4856', woodD: '#2e2a36', band: '#8e929c', bandL: '#d0d4de', lock: '#c8ccd6', k: 1.12 },
    gold: { wood: '#7a3226', woodD: '#4a1a12', band: '#e0b040', bandL: '#fff0a0', lock: '#ffd23a', k: 1.24, gems: true },
  };
  // pose: no legs: it HOPS (the motion layer in js/motion.js throws the whole box along an arc; def.hop). The walk frames
  // follow one hop: 0 landed / resting (lid ajar, tongue lolling), 1 crouched to spring (lid clamped shut), 2 rising
  // (the lid flaps open, the tongue trails), 3 falling (lid half open, tongue flung up). atk 1: lid thrown wide, tongue
  // lashing out; atk 2: snapped shut, lunging
  function mimic(gk, pose, tier, small) {
    const G0 = GRADE[gk], T = tier, k = G0.k * (small ? 0.62 : 1), ph = (pose.walk || 0) | 0, atk = pose.atk || 0;
    const W = 38 * k, H = 34 * k, [c, g, P] = cv(W, H);
    const cx = W * 0.44, fy = H - 2, lean = atk === 2 ? 1.6 * k : 0;
    const bx0 = cx - 11 * k + lean, bx1 = cx + 11 * k + lean, botY = fy - 0.4 * k, rimY = botY - 10.6 * k, bh = botY - rimY;
    const ang = atk === 1 ? 0.98 : atk === 2 ? 0.05 : [0.3, 0.07, 0.78, 0.5][ph]; // the lid's opening angle
    const L = bx1 - bx0, lidH = 5.2 * k, tooth = (2.1 + 0.35 * T) * k;
    const flesh = '#b0506a', fleshD = '#6a2238';
    // the underside: a dark, worn base board it lands on (no legs any more)
    P.r(bx0 + 0.5 * k, botY - 0.2 * k, L - 1 * k, 1.1 * k, sh(G0.woodD, -0.35));
    // the maw: a dark wedge between the rim and the opened lid
    const lx = bx0 + Math.cos(ang) * L, ly = rimY - Math.sin(ang) * L;
    P.p([[bx0, rimY], [bx1 + 0.5 * k, rimY], [lx, ly]], '#200810'); P.p([[bx0, rimY], [bx0 + L * 0.55, rimY], [bx0 + Math.cos(ang) * L * 0.5, rimY - Math.sin(ang) * L * 0.5]], '#0e0306');
    const eyes = [];
    if (ang > 0.22) { // eyes glinting deep inside
      const ex = bx0 + L * 0.42, ey = rimY - Math.sin(ang) * L * 0.3;
      for (const [dx, sz] of T >= 3 ? [[-2.6, 1], [1.4, 1.15], [4.8, 0.85]] : [[-1.6, 1], [2.4, 1.05]]) { const x = ex + dx * k, y = ey + (dx > 3 ? 1.2 : 0) * k;
        P.e(x, y, 1.35 * k * sz, 1.05 * k * sz, '#ffd23a'); P.r(x - 0.2 * k, y - 0.8 * k * sz, 0.6 * k, 1.6 * k * sz, '#1a0606'); eyes.push([x, y]); }
    }
    // the box: planks, bands at both ends, a trimmed bottom
    P.r(bx0, rimY, L, bh, G0.wood); P.r(bx0, botY - 1.4 * k, L, 1.4 * k, G0.woodD);
    for (const yy of [0.36, 0.7]) P.r(bx0 + 1, rimY + bh * yy, L - 2, Math.max(0.6, 0.6 * k), G0.woodD);
    P.r(bx0 + 0.5, rimY + 0.6 * k, L - 1, 0.8 * k, sh(G0.wood, 0.25));
    for (const x of [bx0 + 1.4 * k, bx1 - 3.6 * k]) { P.r(x, rimY, 2.2 * k, bh, G0.band); P.r(x, rimY, 0.7 * k, bh, G0.bandL); if (T >= 2) for (const yy of [0.25, 0.75]) P.px(x + 1.1 * k, rimY + bh * yy, G0.bandL); }
    if (T >= 2) for (const [x, y] of [[bx0, rimY], [bx1 - 2.4 * k, rimY], [bx0, botY - 2.4 * k], [bx1 - 2.4 * k, botY - 2.4 * k]]) P.r(x, y, 2.4 * k, 2.4 * k, sh(G0.band, -0.15)); // corner caps
    if (G0.gems) for (const [x, col] of [[bx0 + L * 0.5, '#ff3d5e'], [bx0 + L * 0.28, '#3d8bff'], [bx0 + L * 0.72, '#4cc05a']]) { P.e(x, rimY + bh * 0.52, 1.2 * k, 1.2 * k, col); P.px(x - 0.4 * k, rimY + bh * 0.45, '#ffffff'); }
    // lower teeth along the rim
    for (let x = bx0 + 2.2 * k; x < bx1 - 1.2 * k; x += 2.5 * k) P.p([[x - 1 * k, rimY + 0.2], [x + 1 * k, rimY + 0.2], [x, rimY - tooth * 0.8]], '#f4ecd8');
    // the lid, hinged at the back: planks and bands, a lock plate on its front lip, a row of fangs under it
    g.save(); g.translate(bx0, rimY); g.rotate(-ang);
    for (let x = 1.8 * k; x < L - 1 * k; x += 2.5 * k) P.p([[x - 1.05 * k, 0], [x + 1.05 * k, 0], [x, tooth]], '#f4ecd8'); // fangs (hang into the mouth)
    P.r(0, -lidH, L, lidH, G0.wood); P.e(L / 2, -lidH + 0.3 * k, L / 2, 1.9 * k, G0.wood); P.e(L / 2 - 1 * k, -lidH, L / 2.6, 0.8 * k, sh(G0.wood, 0.25));
    P.r(0, -0.9 * k, L, 0.9 * k, G0.woodD);
    for (const x of [1.4 * k, L - 3.6 * k]) { P.r(x, -lidH - 1.4 * k, 2.2 * k, lidH + 1.4 * k, G0.band); P.r(x, -lidH - 1.2 * k, 0.7 * k, lidH + 1, G0.bandL); }
    if (T >= 3 && !small) for (const x of [1.4 * k, L - 3.6 * k]) P.p([[x, -lidH - 1.2 * k], [x + 2.2 * k, -lidH - 1.2 * k], [x + 1.1 * k, -lidH - 3.4 * k]], G0.bandL); // spiked bands
    P.r(L - 2.4 * k, -2.8 * k, 3.2 * k, 3.6 * k, G0.lock); P.r(L - 1.2 * k, -1.8 * k, 0.8 * k, 1.4 * k, '#1a0e08'); // lock plate + keyhole
    if (G0.gems) { P.e(L * 0.5, -lidH - 0.6 * k, 1.5 * k, 1.3 * k, '#ff3d5e'); P.px(L * 0.5 - 0.5 * k, -lidH - 1.1 * k, '#ffffff'); }
    g.restore();
    // the tongue: out over the front rim, drooping (or lashing straight out while it attacks)
    const tw = 2.6 * k, tx0 = bx0 + L * 0.45, tA = atk === 1 ? [[tx0, rimY - 1 * k], [bx1 + 2 * k, rimY - 3 * k], [bx1 + 7 * k, rimY - 3.5 * k], [bx1 + 10 * k, rimY - 1.5 * k]]
      : atk === 2 || ph === 1 ? null // clamped shut to spring: tongue in
      : ph === 2 ? [[tx0, rimY - 1.2 * k], [bx1 - 0.5 * k, rimY - 1.6 * k], [bx1 + 2.6 * k, rimY + 0.4 * k], [bx1 + 3.4 * k, rimY + 3.6 * k]] // rising: it trails down and back
      : ph === 3 ? [[tx0, rimY - 1 * k], [bx1 - 0.5 * k, rimY - 2.2 * k], [bx1 + 3 * k, rimY - 4 * k], [bx1 + 5.4 * k, rimY - 3.2 * k]] // falling: flung up and out
      : [[tx0, rimY - 0.8 * k], [bx1 - 1 * k, rimY - 0.8 * k], [bx1 + 2.5 * k, rimY + 1.5 * k], [bx1 + 3.2 * k, rimY + 5 * k]]; // resting: lolling over the rim
    if (tA && ang > 0.15) {
      for (let i = 0; i < tA.length - 1; i++) { const [a1, b1] = tA[i], [a2, b2] = tA[i + 1]; P.l(a1, b1, a2, b2, tw * (1 - i * 0.12), fleshD); P.l(a1, b1 - 0.4 * k, a2, b2 - 0.4 * k, tw * (0.62 - i * 0.08), '#e0607e'); }
      const [ex, ey] = tA[tA.length - 1]; P.e(ex, ey, 1.4 * k, 1.1 * k, '#e0607e'); P.px(ex - 0.4 * k, ey - 0.5 * k, '#ff9ab0');
    }
    A.finish(c, { seed: 880 + T * 7 + atk * 11 + (small ? 50 : 0), noise: 0.08, outline: '#1a0c08' }); // (one grain for every hop frame: the planks don't shimmer as it bounds)
    for (const [x, y] of eyes) glow(c, x, y, 2.6 * k, '#ffd23a', 0.5);
    if (G0.gems) glow(c, bx0 + L * 0.5, rimY + bh * 0.52, 2.2 * k, '#ff6a80', 0.25);
    const top = Math.min(rimY - lidH - 1.5 * k, ly - 2 * k);
    return { c, ax: cx * K, ay: fy * K, h: (fy - top) * K, face: { x: (bx0 + L * 0.5) * K, y: (rimY - 2 * k) * K, r: 7.5 * k * K } };
  }
  A.register('mimic_wood', (p, t) => mimic('wood', p, t));
  A.register('mimic_iron', (p, t) => mimic('iron', p, t));
  A.register('mimic_gold', (p, t) => mimic('gold', p, t));
  A.register('mimicling', (p, t) => mimic('wood', p, t, true));

  // ---------- units (enemy-only: never in shops, packs, summons or random armies) ----------
  const base = { race: 'Aberrations', cls: 'brawler', count: 1, range: 14, speed: 26, aspd: 1.25, cost: 3, weapon: 'bite', body: 'blob', hop: true, hidden: true, enemyOnly: true, foot: [7, 'box'], // hop: no legs, it bounds along (js/motion.js); box: the base board's print where it lands
    ability: { id: 'mimic_gulp', mana: 60, name: 'Gulp', desc: 'Snaps its lid shut on a small enemy and swallows it whole (spat out if the mimic dies); bigger foes get a crushing bite, and anything out of reach gets the tongue.', up: ['T2: Harder bite.', 'T3: The tongue drags its prey in.'] } };
  Object.assign(G.UNITS, {
    mimic_r: Object.assign({}, base, { name: 'Mimic', rarity: 'rare', hp: 120, atk: 13, armor: 15, rad: 10, sprite: 'mimic_wood' }),
    mimic_e: Object.assign({}, base, { name: 'Iron Mimic', rarity: 'epic', hp: 200, atk: 19, armor: 25, rad: 11, sprite: 'mimic_iron' }),
    mimic_l: Object.assign({}, base, { name: 'Hoard Mimic', rarity: 'legendary', hp: 240, atk: 18, armor: 28, rad: 12, sprite: 'mimic_gold' }),
    mimicling: Object.assign({}, base, { name: 'Mimicling', rarity: 'uncommon', hp: 34, atk: 6, armor: 10, rad: 6, cost: 1, speed: 30, aspd: 1.1, range: 10, sprite: 'mimicling', foot: [4, 'box'], ability: null }),
  });
  for (const id of ['mimic_r', 'mimic_e', 'mimic_l', 'mimicling']) { G.UNITS[id].id = id; if (!G.UNITS[id].ability) delete G.UNITS[id].ability; }

  G.ABILITIES.mimic_gulp = (api, u, t, tier) => {
    const v = t && t.alive && !t.gone ? t : null; if (!v) return;
    const d = api.dist(u, v), reach = u.range + u.rad + v.rad + 10;
    if (d <= reach) { u.swing = 0.3; if (api.swallow) api.swallow(u, v); else api.damage(u, v, u.atk * (tier >= 2 ? 2.4 : 2), { knock: 30 }); return; }
    // out of reach: the tongue lashes out (and at T3 drags the prey in)
    api.damage(u, v, u.atk * 1.3, {}); api.text(v.x, v.y - 18, 'lick!', '#ff8aa0', 0.9);
    if (tier >= 3 && !v.big && !v.heavy) { v.vx += Math.sign(u.x - v.x) * 140; }
  };

  // ---------- the fight: built like a beast den of this sub-stage (same tiers, pack leader bonus and escort count) ----------
  const ALPHA = { rare: 'mimic_r', epic: 'mimic_e', legendary: 'mimic_l' };
  // extra tuning on top of the beast match: later dens hold dragons, hydras and wyverns whose breath, heads and wings are worth
  // more than their raw stats, so later mimics get extra (per sub-stage 1-1 … 3-3; tuned with work/events_a/sim.js against the dens)
  // an army's strength, Lanchester style: the square of the summed sqrt(effective health x damage per second) of every body
  const power = (army) => { let sum = 0;
    for (const e of army) { const c = e.card, d = G.UNITS[c.id], st = G.tierStats(d, c.tier || 1), n = c.n || st.count || 1;
      const hp = st.hp * (c.boss ? 1.25 : 1) * (c.alphaHp || 1), dps = st.atk * (c.boss ? 1.15 : 1) * (c.alphaAtk || 1) / Math.max(0.3, d.aspd || 1), ehp = hp / Math.max(0.1, 1 - G.armorPct(st.armor) / 100);
      sum += n * Math.sqrt(ehp * dps); }
    return sum * sum; };
  const totals = (army) => { let ehp = 0, dps = 0; // summed effective health and damage per second of every body
    for (const e of army) { const c = e.card, d = G.UNITS[c.id], st = G.tierStats(d, c.tier || 1), n = c.n || st.count || 1;
      ehp += n * st.hp * (c.boss ? 1.25 : 1) * (c.alphaHp || 1) / Math.max(0.1, 1 - G.armorPct(st.armor) / 100); dps += n * st.atk * (c.boss ? 1.15 : 1) * (c.alphaAtk || 1) / Math.max(0.3, d.aspd || 1); }
    return { ehp, dps }; };
  const K_ST = [1, 1.06, 1, 1.06, 1.12, 1.2, 1.45, 1.5, 1.55], MIMIC_K = () => K_ST[Math.min(K_ST.length - 1, G.Run.s.stage)], MIMIC_HP = 1, MIMIC_ATK = 1;
  G.Mimic = {
    alphaId: (st) => ALPHA[G.tameRarity ? G.tameRarity(st) : 'rare'] || 'mimic_r',
    tier: (st) => { const S = G.BEAST_DEN && G.BEAST_DEN.stages; return S ? S[Math.min(S.length - 1, st)][0] : 1; },
    // a Treasure Chest's mimic: one rarity up from the den's (the Iron or the Hoard Mimic), alone
    loneId: (st) => { const r = G.tameRarity ? G.tameRarity(st) : 'rare', up = G.RARITIES[Math.min(G.RAR.legendary.idx, G.RAR[r].idx + 1)].id; return ALPHA[up] || 'mimic_e'; },
    // the fight: a '?' chest's mimic (a beast den's strength), or a treasure node's (js/treasure.js): a Treasure Chest's single
    // big mimic, as strong as the den; a Treasure Trove's swarm (two mimics and a crowd of mimiclings), about a third stronger
    army() {
      const mode = G.Treasure && G.Treasure.fightMode ? G.Treasure.fightMode() : null, base = G.Mimic.denArmy();
      if (!mode) return base;
      const st = G.Run.s.stage, tier = G.Mimic.tier(st), P0 = power(base), RN = G.Run;
      let army;
      if (mode === 'lone') army = [{ card: { id: G.Mimic.loneId(st), kind: 'unit', tier, boss: true, uid: 'm0' }, x: 470, y: 146 }];
      else { const escT = Math.min(3, (G.BEAST_DEN.stages[Math.min(G.BEAST_DEN.stages.length - 1, st)] || [])[2] || tier), m = Math.max(3, Math.min(6, (base.length - 1) * 2));
        army = [{ card: { id: G.Mimic.alphaId(st), kind: 'unit', tier, boss: true, uid: 'm0' }, x: 492, y: 118 }, { card: { id: G.Mimic.alphaId(st), kind: 'unit', tier, uid: 'm1' }, x: 492, y: 176 }];
        for (let i = 0; i < m; i++) army.push({ card: { id: 'mimicling', kind: 'unit', tier: escT, uid: 'm' + (i + 2), n: 4 }, x: 410 + (i % 2) * 26 + RN.rnd() * 10, y: 146 + (i - (m - 1) / 2) * Math.min(40, 210 / m) + (RN.rnd() - 0.5) * 8 }); }
      if (mode === 'lone') { // one body carries the den's whole health; its bite grows only with the root of the den's damage (one huge bite a second would just overkill)
        const D = totals(base), L = totals(army), c = army[0].card; c.alphaHp = G.Mimic.LONE_H[Math.min(2, Math.floor(st / 3))] * D.ehp / Math.max(1, L.ehp); c.alphaAtk = G.Mimic.LONE_A * Math.sqrt(D.dps / Math.max(0.1, L.dps)); }
      else { const f = Math.sqrt(G.Mimic.SWARM_K * P0 / Math.max(1, power(army))); for (const e of army) { e.card.alphaHp = f; e.card.alphaAtk = f; } }
      return army;
    },
    LONE_H: [0.85, 1, 1.1], LONE_A: 1, SWARM_K: 1.5, // LONE_H per world: early teams can't burn down one huge body yet // vs the den-matched '?' mimic (tuned with work/mimictrove/sim.js)
    // the den's strength, with mimics in place of beasts: each card is scaled to a beast the den could have rolled
    denArmy() {
      const RN = G.Run, st = RN.s.stage, rar = G.tameRarity(st), S = G.BEAST_DEN.stages, [tier, n, escT, aHp, aAtk] = S[Math.min(S.length - 1, st)];
      const tl = G.tameables(), ref = (r) => { const l = tl.filter((d) => d.rarity === r); return l.length ? RN.pick(l) : null; };
      // match a beast's toughness through armor too (effective health = hp / (1 - armor)), and its pack size (n: mimiclings per escort)
      const ehp = (q) => q.hp / Math.max(0.1, 1 - G.armorPct(q.armor) / 100);
      const match = (id, t, refDef) => { const m = G.tierStats(G.UNITS[id], t), r = refDef ? G.tierStats(refDef, t) : m; return [ehp(r) / Math.max(1, ehp(m)) * MIMIC_HP * MIMIC_K(), r.atk / Math.max(0.1, m.atk) * MIMIC_ATK * MIMIC_K(), r.count || 1]; };
      const aid = ALPHA[rar] || 'mimic_r', [mh, ma] = match(aid, tier, ref(rar));
      const army = [{ card: { id: aid, kind: 'unit', tier, boss: true, uid: 'm0', alphaHp: (aHp || 1) * mh, alphaAtk: (aAtk || 1) * ma }, x: 490, y: 146 }];
      const lo = G.RARITIES[Math.max(0, G.RAR[rar].idx - 1)].id;
      for (let i = 0; i < n; i++) { const [eh, ea, cnt] = match('mimicling', Math.min(3, escT), ref(lo));
        army.push({ card: { id: 'mimicling', kind: 'unit', tier: Math.min(3, escT), uid: 'm' + (i + 1), n: Math.min(4, cnt), alphaHp: eh, alphaAtk: ea }, x: 420 + RN.rnd() * 16, y: 146 + (i - (n - 1) / 2) * Math.min(62, 200 / Math.max(1, n)) + (RN.rnd() - 0.5) * 10 }); }
      return army;
    },
    // the chest scene when the chest is a mimic: it looks like any other cache until you open it
    chestBody(c, t, m) {
      const cx = G.W / 2, s = 6;
      G.txt(c, 'Abandoned Supply Cache', cx, 26, '#fff', 18, 'center', true, true);
      if (!m.open) {
        const twitch = Math.sin(t * 1.3) > 0.985 ? -3 : 0; // the only tell: now and then the lid twitches
        c.drawImage(G.icons.chest, cx - 8 * s + Math.sin(t * 8) * 1.5, 56 + twitch, 16 * s, 16 * s);
        G.txt(c, 'Tap to open', cx, 172, '#ffd23a', 14, 'center');
        G.hit(cx - 60, 50, 120, 120, { click: () => { m.open = true; m.ot = 0; G.Sfx.play('pack'); } });
        return;
      }
      const r = m.ot, st = G.Run.s.stage;
      if (r < 0.42) { // it shudders...
        const j = 3; c.drawImage(G.icons.chest, cx - 8 * s + Math.sin(t * 70) * j, 56 + Math.cos(t * 55) * j * 0.6, 16 * s, 16 * s);
        if (!m.growl) { m.growl = true; G.Sfx.play('thud'); }
        G.txt(c, '...', cx, 172, '#ffd23a', 16, 'center', true, true); return;
      }
      // ...and springs to life
      if (!m.snap) { m.snap = true; G.Sfx.play('roar'); G.Sfx.play('splat'); }
      const S = G.Art.sprite(G.UNITS[G.Mimic.alphaId(st)].sprite, G.Mimic.tier(st)), f = S.atk[r > 0.95 && ((r - 0.95) * 3.2) % 1 > 0.7 ? 1 : 0] || S.walk[0]; // jaws flung wide, then chomping (mostly open)
      const z = Math.max(1, 108 / Math.max(10, f.h)), pop = 1 + Math.max(0, 0.25 - (r - 0.42)) * 1.6;
      c.save(); c.imageSmoothingEnabled = false; c.translate(cx, 168); c.scale(z * pop, z * pop); c.drawImage(f.c, -f.ax, -f.ay); c.restore();
      if (r < 0.75) { c.fillStyle = `rgba(255,255,255,${Math.max(0, 1 - (r - 0.42) / 0.33) * 0.85})`; c.fillRect(0, 0, G.W, G.H); }
      for (let i = 0; i < 14; i++) { const a = i * 0.45 + 0.3, d = (r - 0.42) * 160; if (d > 0 && d < 130) { c.fillStyle = i % 3 ? '#ffd23a' : '#c89a3a'; c.fillRect(cx + Math.cos(a) * d - 2, 120 - Math.sin(a) * d * 0.7 + d * d * 0.004, 4, 4); } } // coins scatter
      const sc = 1 + Math.max(0, 0.2 - (r - 0.42)) * 3;
      c.save(); c.translate(cx, 196); c.scale(sc, sc); G.txt(c, "IT'S A MIMIC!", 0, 0, '#ff4a4a', 26, 'center', true, true); c.restore();
      G.txt(c, 'Defeat it to claim its hoard', cx, 224, '#ffd8a0', 12, 'center');
      if (r > 1.7 && !m.went) { m.went = true; const nd = G.Run.s.map && G.Run.s.map.nodes.find((n) => n.id === G.Run.s.node); G.go(G.BattleScene('mimic', nd ? nd.col : 3)); }
    },
  };

  // ---------- the hoard: twice a chest's gold, a relic (or a gem if you own them all) and a pick of three fine cards ----------
  G.MimicLootScene = () => {
    if (G.Treasure && G.Treasure.hoardWaiting && G.Treasure.hoardWaiting()) return G.Treasure.hoardScene(); // a Treasure Trove's or Treasure Chest's mimic (js/treasure.js)
    const RN = G.Run, s = RN.s, st = s.stage;
    G.townMusic();
    const gold = 2 * (8 + ((RN.rnd() * 10) | 0)) + st * 3 + (RN.has('treasuremap') ? 8 : 0);
    const left = Object.keys(G.RELICS).filter((r) => !s.relics.includes(r)), relic = left.length ? RN.pick(left) : null;
    const gemR = G.tameRarity ? G.tameRarity(st) : 'rare';
    const cards = []; let g = 0; while (cards.length < 3 && g++ < 40) { const cd = RN.randomCard('unit', 'special'); if (!cards.some((o) => o.id === cd.id)) cards.push(cd); }
    s.money += gold; if (relic) s.relics.push(relic); else s.gems.push(gemR); RN.save();
    let pick = null, t0 = 0;
    const back = () => G.go(G.MapScene());
    return {
      update(dt) { t0 += dt; },
      draw(c, t) {
        if (G.envBackdrop) G.envBackdrop(c, t, 'mimic:' + RN.s.node); else { const B = G.BIOMES[st]; c.fillStyle = B.sky; c.fillRect(0, 0, G.W, G.H); }
        const gr = c.createRadialGradient(G.W / 2, G.H / 2 - 40, 5, G.W / 2, G.H / 2 - 40, 300); gr.addColorStop(0, 'rgba(255,200,90,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
        G.midBlock(c, () => this.body(c, t));
      },
      body(c, t) {
        const cx = G.W / 2;
        G.txt(c, "The Mimic's Hoard", cx, 24, '#ffd23a', 20, 'center', true, true);
        G.txt(c, 'Far richer than any supply cache', cx, 44, '#e8d8b8', 11, 'center');
        // gold and the relic / gem, side by side
        const by = 58, bw = 150;
        G.panel(c, cx - bw - 8, by, bw, 50, '#1a1220'); c.drawImage(G.icons.coin, cx - bw, by + 9, 32, 32); G.txt(c, `+$${gold}`, cx - bw + 42, by + 19, '#ffd23a', 18, 'left', true, true); G.txt(c, 'gold (twice a cache)', cx - bw + 42, by + 37, '#cfc6d8', 9, 'left');
        G.panel(c, cx + 8, by, bw, 50, '#1a1220');
        if (relic) { const R = G.RELICS[relic]; c.drawImage(G.icons[R.icon], cx + 16, by + 9, 32, 32); G.txt(c, R.name, cx + 56, by + 19, '#ffc531', 12, 'left', true); G.txt(c, 'Relic', cx + 56, by + 36, '#cfc6d8', 9, 'left'); G.hit(cx + 8, by, bw, 50, { info: { relic } }); }
        else { c.drawImage(G.gemIcon[gemR], cx + 16, by + 9, 32, 32); G.txt(c, `${G.RAR[gemR].name} Gem`, cx + 56, by + 19, G.RAR[gemR].color, 12, 'left', true); G.txt(c, 'Evolves a unit', cx + 56, by + 36, '#cfc6d8', 9, 'left'); G.hit(cx + 8, by, bw, 50, { info: { item: { type: 'gem', rarity: gemR } } }); }
        G.txt(c, 'Something still squirms in its belly: take one', cx, 126, '#e0d8ea', 12, 'center');
        cards.forEach((cd, i) => { const x = cx - (cards.length * 84) / 2 + i * 84 + 6, y = 138; G.drawCardFx(c, cd, x, y, 72, 100, { time: t, sel: pick === cd, halo: G.RAR[G.cardDef(cd).rarity].idx >= 3 ? G.RAR[G.cardDef(cd).rarity].color : null });
          G.hit(x, y, 72, 100, { info: cd, click: () => { pick = pick === cd ? null : cd; G.Sfx.play('cardSelect'); } });
          if (pick === cd) G.button(c, 'Take', x + 6, y + 106, 60, 22, '#3d8b4a', () => { const r = RN.addCard(cd); if (!r.ok) { G.toast(r.msg, '#ff7a7a'); G.Sfx.play('deny'); return; } G.Sfx.play(r.merged ? 'tierup' : 'buy'); RN.save(); back(); }, { size: 12 }); });
        G.button(c, 'Onward', cx - 50, 300, 100, 24, '#7a4a3a', back, { size: 12 });
      },
    };
  };
})();
