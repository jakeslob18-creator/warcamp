// ===== WARCAMP — mimics: treasure chests that bite back (enemy-only) =====
// Some chests are mimics, and look it only once they open: shut, a mimic is the very chest it posed as. A '?' supply cache's
// brings a few mimiclings and fights as hard as a beast den of that sub-stage; a Treasure Chest's fights alone; a Treasure
// Trove's three chests are three mimics (js/treasure.js). Beat them and the hoard pays out far more than a normal chest.
(() => {
  const A = G.Art, K = G.SCALE, sh = A.shade;
  function cv(w, h) { const [c, g] = A.canvas(Math.ceil(w * K), Math.ceil(h * K)); g.scale(K, K); return [c, g, A.pen(g)]; }
  function glow(c, x, y, r, col, a = 0.5) {
    const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.fillStyle = col;
    for (let i = 3; i >= 1; i--) { g.globalAlpha = a * (0.16 + (3 - i) * 0.17); g.beginPath(); g.arc(Math.round(x * K), Math.round(y * K), Math.max(1, r * K * i / 3), 0, 7); g.fill(); }
    g.restore();
  }
  // The very chests of the treasure screens (js/treasure.js G.chestArt: plain wood, iron-bound, red and gold with gems), alive:
  // shut, a mimic IS the chest's picture, pixel for pixel; open, the lid is its upper jaw.
  //   paint(o)  o: { gi (0 wood | 1 iron | 2 red-gold), g (grain: 1 as on the treasure screen; 1.5, 2 finer, for the field), T (tier),
  //               lo, hi (how far the lid is up at its left and its right end, in the chest's own pixels), tg (the tongue: [[x, y], ...]
  //               from the middle of the rim, or null), snap (jaws clenched: fangs over the seam), look (-1..1), bl (a blink), dx, drool }
  //             -> { c, ax, ay (the middle of its foot), top, face }; lo = hi = 0 and no snap: the chest, nothing else
  const FL = { gum: '#8e3a52', gumL: '#b45a74', flesh: '#d65a78', fleshD: '#8a2c48', fleshL: '#ff9ab0', deep: '#0e0306', dark: '#200810', wall: '#3a0e1c', rib: '#5a1a2c', bone: '#f4ecd8', boneD: '#b8a47c', ink: '#1a0c08' };
  function paint(o) {
    const g0 = o.g || 1.5, u = (v) => Math.round(v * g0), T = o.T || 1, art = G.chestArt(o.gi, g0), BW = art.body.width, BH = art.body.height, LH = art.lid.height, LY = art.LY, ov = LH - LY, lo = u(o.lo || 0), hi = u(o.hi || 0), up = Math.max(lo, hi);
    const tx = o.tg && o.tg.length ? Math.max(...o.tg.map((q) => q[0])) : 0, ty = o.tg && o.tg.length ? Math.max(...o.tg.map((q) => q[1])) : 0, ML = u(9), MR = u(Math.max(17, tx - 7)), MT = up + 2, W = ML + BW + MR, H = MT + LY + BH + u(Math.max(1, ty - 8)), /* (room for the whole of its tongue) */ [c, g] = A.canvas(W, H), X0 = ML + u(o.dx || 0), Y0 = MT + LY; // (X0, Y0: the rim's left end)
    const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, dy = (x) => Math.round(lo + (hi - lo) * Math.max(0, Math.min(1, x / (BW - 1)))), th = g0 < 1.3 ? 1 : 2;
    const open = up > 0, gapAt = (x) => dy(x) - ov; // (rows of dark between the jaws; ov: how far the shut lid's lip hangs over the box)
    if (open) { // the maw: its walls bulge in between the jaws, black at the back, ridged flesh under the lid
      A.part(g, 'maw');
      const gl = gapAt(0), gr = gapAt(BW - 1), side = (gap, y) => Math.round(Math.min(u(2.2), gap * 0.16) * Math.sin(Math.PI * Math.max(0, Math.min(1, y / Math.max(1, gap)))));
      for (let x = 0; x < BW; x++) { const gp = gapAt(x); if (gp < 1) continue; for (let y = 1; y <= gp; y++) { const a = side(gl, y), b = BW - 1 - side(gr, y); if (x < a || x > b) continue;
          const e = Math.min(x - a, b - x), t = y / (gp + 1); let col = e < 1 ? FL.ink : e < 1 + th ? FL.wall : e < 1 + th * 2 ? FL.dark : FL.deep;
          if (e >= 1 + th && gp > u(5)) { if (t > 0.9) col = FL.wall; else if (t < 0.12) col = FL.wall; else if (t < 0.36 && (Math.round(t * gp) % (th * 2 + 1)) === 0 && e > th * 3) col = FL.rib; }
          px(X0 + x, Y0 - y, 1, 1, col); } }
      // eyes glinting deep inside, slit, under a heavy fold of flesh; they open as the lid does
      A.part(g, 'eye1');
      const L = T >= 3 ? [[0.3, 1, 0.1], [0.52, 1.2, -0.05], [0.72, 1, 0.12]] : [[0.36, 1, 0], [0.62, 1.1, 0]], tilt = Math.min(1, Math.abs(hi - lo) / u(8)), sh2 = tilt * 0.1 * Math.sign(hi - lo);
      for (const [fx, sz, fy] of L) { const cx = X0 + Math.round(BW * (fx + sh2)), gp = gapAt(cx - X0), ew = Math.round((g0 < 1.3 ? 3 : g0 < 1.8 ? 5 : 6) * (sz > 1.15 ? 1.2 : 1)), eh = Math.min(ew, Math.max(1, Math.round(gp * 0.4)) + (gp > u(6) ? 1 : 0)); if (gp < 3) continue;
        const ey = Y0 - Math.round(gp * (0.56 + fy)) - (eh >> 1), ex = cx - (ew >> 1), lk = Math.round((o.look || 0) * (ew > 4 ? 1.4 : 1)), s = fx < 0.5 ? 1 : -1;
        if (o.bl) { px(ex - 1, ey, ew + 2, eh, '#5a1a2c'); px(ex, ey + (eh >> 1), ew, 1, '#1a0606'); continue; } // (a blink)
        if (gp > 4) { px(ex - 1, ey, ew + 2, eh, '#4a1424'); px(ex, ey - 1, ew, eh + 2, '#4a1424'); }
        px(ex, ey, ew, eh, '#ffb020'); px(ex, ey, ew, Math.max(1, eh - 1), '#ffd23a'); if (eh > 2) for (let i = 0; i < ew; i++) if ((s > 0 ? ew - 1 - i : i) < (ew >> 1)) px(ex + i, ey, 1, 1, '#4a1424'); px(ex + (s > 0 ? 0 : ew - 1), ey, 1, 1, '#fff4b0'); if (ew > 2) px(ex + (ew >> 1) + (ew > 4 ? lk : 0), ey, 1, eh, '#1a0606'); } // (the brow comes down toward the middle: it glowers)
    }
    // the chest: its box, and its lid column by column up the slope it is thrown open to
    A.part(g, 'body'); g.drawImage(art.body, X0, Y0); for (let x = 0; x < BW; x++) g.drawImage(art.lid, x, 0, 1, LH, X0 + x, Y0 - LY - dy(x), 1, LH);
    // gums and fangs along both rims: uneven, a long one now and then
    A.part(g, 'teeth');
    const pitch = g0 < 1.3 ? 4 : g0 < 1.8 ? 5 : 6, tw = pitch - 1 - (g0 >= 1.8 ? 1 : 0), len = (g0 < 1.3 ? 2.6 : g0 < 1.8 ? 4 : 5.2) * (0.92 + 0.12 * T), n = Math.floor((BW - 2) / pitch), off = Math.round((BW - n * pitch + 1) / 2);
    const fang = (x, y, l, d) => { for (let i = 0; i < l; i++) { const w = Math.max(1, Math.round(tw * (1 - i / l * 0.95))), x1 = x + ((tw - w) >> 1); px(x1, y + d * i, w, 1, FL.bone); if (w > 1) px(x1 + w - 1, y + d * i, 1, 1, FL.boneD); if (i === l - 1) px(x1, y + d * i, 1, 1, l > 2 ? '#ffffff' : FL.bone); } };
    if (o.snap) { // (clenched: the two rows locked into each other along the seam, either side of the lock)
      const m = g0 < 1.3 ? 2 : g0 < 1.8 ? 3 : 4, w2 = Math.round((g0 < 1.3 ? 3.4 : g0 < 1.8 ? 5 : 7) * (0.85 + 0.1 * T)), k0 = u(10), k1 = BW - u(10); for (const [a, b] of [[1, k0], [k1, BW - 1]]) for (let x = a; x < b; x++) { const q = (x < BW / 2 ? x - a : b - 1 - x) % (m * 2), yb = (w2 - 1) * (1 - Math.abs(q - m) / m), lit = (x < BW / 2 ? q : m * 2 - q) <= m;
          for (let y = 0; y < w2; y++) { const v = y - yb; px(X0 + x, Y0 - (w2 >> 1) + y, 1, 1, Math.abs(v) <= 0.67 ? FL.ink : lit === v < 0 ? FL.bone : FL.boneD); } }
      for (const [a, b] of [[1, k0], [k1, BW - 1]]) { px(X0 + a, Y0 - (w2 >> 1) - 1, b - a, 1, FL.gum); px(X0 + a, Y0 - (w2 >> 1) + w2, b - a, 1, FL.gum); } }
    else if (open) for (let x = 1; x < BW - 1; x++) { const gp = gapAt(x); if (gp < 3) continue; px(X0 + x, Y0 - dy(x) + ov, 1, 1, x % 5 ? FL.gum : FL.gumL); px(X0 + x, Y0 - 1, 1, 1, x % 7 ? FL.gum : FL.gumL); }
    if (open && !o.snap) for (let i = 0; i < n; i++) { const x = off + i * pitch, xm = x + (tw >> 1), gp = gapAt(xm); if (gp < 4) continue; const mx = (gp - 1) * 0.5, l1 = Math.max(1, Math.round(Math.min(mx, len * (i % 3 === 1 ? 1.25 : 0.85)))), l2 = Math.max(1, Math.round(Math.min(mx - 1, len * (i % 3 === 0 ? 0.95 : 0.62))));
      fang(X0 + x, Y0 - dy(xm) + ov, l1, 1); if (l2 > 0) fang(X0 + x + (g0 < 1.3 ? 1 : 2) - (i === n - 1 ? 2 : 0), Y0 - 1, l2, -1); }
    // the tongue: out of the middle of the maw and over the rim, thick at the root, tapering to a forked tip
    if (o.tg && open) { A.part(g, 'tongue'); const CX = X0 + BW / 2, P = [], K0 = o.tg.map(([x, y]) => [CX + x * g0, Y0 + y * g0]), N = K0.length - 1, r0 = (2 + 0.12 * T) * g0;
      for (let i = 0; i < N; i++) { const a = K0[Math.max(0, i - 1)], b = K0[i], d = K0[i + 1], e = K0[Math.min(N, i + 2)]; for (let k = 0; k < 8; k++) { const q = k / 8; P.push([0, 1].map((j) => 0.5 * (2 * b[j] + (d[j] - a[j]) * q + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * q * q + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * q * q * q))); } } P.push(K0[N]);
      const M = P.length - 1, [ex, ey] = P[M], ang = Math.atan2(ey - P[M - 2][1], ex - P[M - 2][0]), S = []; for (let i = 0; i < M; i++) S.push([P[i], P[i + 1], r0 * (1 - 0.42 * i / M), r0 * (1 - 0.42 * (i + 1) / M), i / M]); for (const s of [-0.55, 0.55]) S.push([[ex, ey], [ex + Math.cos(ang + s) * 2.4 * g0, ey + Math.sin(ang + s) * 2.4 * g0], r0 * 0.5, 0.35 * g0, 1]);
      let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const [p, q] of S) for (const z of [p, q]) { a0 = Math.min(a0, z[0]); a1 = Math.max(a1, z[0]); b0 = Math.min(b0, z[1]); b1 = Math.max(b1, z[1]); }
      const R = Math.ceil(r0) + 2; for (let y = Math.floor(b0 - R); y <= b1 + R; y++) for (let x = Math.floor(a0 - R); x <= a1 + R; x++) { let bd = 9, bn = 0, bt = 0; // (the nearest of its stretches: how far across it, -1 its upper left edge .. 1 its lower right)
          for (const [p, q, ra, rb, t] of S) { const vx = q[0] - p[0], vy = q[1] - p[1], L2 = vx * vx + vy * vy || 1, k = Math.max(0, Math.min(1, ((x + 0.5 - p[0]) * vx + (y + 0.5 - p[1]) * vy) / L2)), ddx = x + 0.5 - p[0] - vx * k, ddy = y + 0.5 - p[1] - vy * k, d = Math.hypot(ddx, ddy) - (ra + (rb - ra) * k); if (d < bd) { bd = d; bn = (ddx * 0.5 + ddy * 0.85) / Math.max(0.5, ra); bt = t; } }
          if (bd < 0) { if (bt < 0.12 && y >= Y0) continue; px(x, y, 1, 1, bn < -0.35 ? FL.fleshL : bn > 0.42 ? FL.fleshD : FL.flesh); } else if (bd < 0.95 && bt > 0.08) px(x, y, 1, 1, '#2a0a14'); }
      if (o.drool) { px(Math.round(ex), Math.round(ey + r0 + 1), 1, th, '#d8f0e8'); px(Math.round(ex), Math.round(ey + r0 + 2 + th * 1.5), 1, 1, '#ffffff'); } }
    return { c, ax: X0 - u(o.dx || 0) + BW / 2, ay: Y0 + BH, top: Y0 - LY - up, BW, BH, h: BH + LY + (lo + hi) / 2, face: { x: X0 + BW / 2, y: Y0 - Math.max(1, (lo + hi) / 4), r: BW * 0.3 } };
  }
  // its poses, side on (it goes the way it faces with its front to you: the jaws gape that way) and from the front:
  // rest (lid ajar, tongue lolling), shut (gathered to spring: a chest and nothing more), rise, fall (the flights of a hop),
  // gape (lid flung wide, tongue lashing out), snap (clenched, lunging)
  const POSE = {
    rest: { lo: 3, hi: 9, tg: [[-1, -1.2], [3, -0.6], [5, 2.4], [4.6, 6.4]], look: 1, drool: 1 }, shut: { lo: 0, hi: 0 },
    rise: { lo: 4, hi: 14, tg: [[-1, -2], [4, -1.2], [6, 2.4], [4.4, 5.6]], look: 1 }, fall: { lo: 3, hi: 10.5, tg: [[-1, -1.6], [7, -2], [13, -4.4], [17, -3]], look: 1 },
    gape: { lo: 6.5, hi: 20, tg: [[-2, -1.4], [7, -2.6], [16, -4], [23, -1.6]], look: 1 }, snap: { lo: 0, hi: 0, snap: 1, dx: 1.2 },
  };
  // seen from the front (the treasure screens; js/eight.js): the lid goes straight up, the tongue comes down over the rim
  const FRONT = (lift, sway, T) => ({ lo: lift, hi: lift, look: 0, tg: lift > 3.4 ? [[1.6, -Math.min(3, lift * 0.24)], [3.8, -0.8], [5.4 + sway * 0.4, 3.2], [4.6 + sway, Math.min(7.2, 3.8 + lift * 0.3)]] : null, T });
  const kept = new Map();
  // the chest of the treasure screens with its jaws open so far (J: from springAt), just where and as big as js/treasure.js drawChest draws it shut
  function drawJaws(c, gi, cx, by, S, J, jx) {
    const id = [gi, J.lift, J.sway, J.snap ? 1 : 0].join(); let f = kept.get(id); if (!f) { if (kept.size > 160) kept.clear(); kept.set(id, (f = paint(Object.assign({ gi, g: 2, snap: J.snap }, J.snap ? { lo: 0, hi: 0 } : FRONT(J.lift, J.sway, 1))))); }
    const up = J.up || 0, k = 1 - Math.min(0.3, up / 60), F = G.chestFit(c, cx, by, S, jx); c.save(); c.imageSmoothingEnabled = false; for (const [w, a] of [[14.6, 0.16], [13.2, 0.26]]) { c.fillStyle = `rgba(0,0,0,${a})`; c.beginPath(); c.ellipse(cx, by + S * 0.4, w * S * k, w * 0.17 * S * k, 0, 0, 7); c.fill(); }
    c.drawImage(f.c, F.x - (f.ax - f.BW / 2) * F.q, F.y - (f.ay + Math.round(up / F.q)) * F.q, f.c.width * F.q, f.c.height * F.q); c.restore(); }
  // a chest springing to life. t: seconds from the moment it does (before it, the lid creeps up on two eyes in the dark): how far its
  // lid is up (whole px), clenched or not, the tongue's sway, how high it bounds; null: still shut, still a chest
  function springAt(t, tm) {
    if (t < -0.26) return null; if (t < 0) return { lift: Math.max(1, Math.round((t + 0.26) / 0.26 * 4)), sway: 0 };
    const open = 12 * Math.min(1, t / 0.07) + 1.5 * Math.sin(Math.min(1, t / 0.3) * Math.PI), q = t > 0.62 ? ((t - 0.62) * 2.6) % 1 : 0, bite = q > 0.62 ? Math.sin((q - 0.62) / 0.38 * Math.PI) : 0, lift = Math.max(4, Math.round(open * (1 - bite * 1.25)));
    return { lift: open * (1 - bite * 1.25) < 1.5 ? 0 : lift, snap: open * (1 - bite * 1.25) < 1.5, sway: Math.round(Math.sin(tm * 5) * 3) / 2, up: t < 0.34 ? Math.round(Math.sin(t / 0.34 * Math.PI) * 6) : 0 };
  }
  const LOOK = { mimic_wood: [0, 1.5], mimic_iron: [1, 1.5], mimic_gold: [2, 1.5], mimicling: [0, 1], mimic_big: [0, 2] }; // (which chest, and its grain: a mimicling is the small one)
  const WALK = ['rest', 'shut', 'rise', 'fall'];
  for (const [key, [gi, g]] of Object.entries(LOOK)) A.register(key, (p, T) => paint(Object.assign({ gi, g, T }, POSE[p.atk === 1 ? 'gape' : p.atk ? 'snap' : WALK[(p.walk || 0) | 0] || 'rest'])));

  // ---------- units (enemy-only: never in shops, packs, summons or random armies) ----------
  const base = { race: 'Aberrations', cls: 'brawler', count: 1, range: 14, speed: 26, aspd: 1.25, cost: 3, weapon: 'bite', body: 'blob', hop: true, hidden: true, enemyOnly: true, foot: [7, 'box'], // hop: no legs, it bounds along (js/motion.js); box: the base board's print where it lands
    ability: { id: 'mimic_gulp', mana: 60, name: 'Gulp', desc: 'Swallows a small enemy whole (spat out if the mimic dies). Bigger foes get a crushing bite, distant ones the tongue.', up: ['T2: Harder bite.', 'T3: The tongue drags its prey in.'] } };
  Object.assign(G.UNITS, {
    mimic_r: Object.assign({}, base, { name: 'Mimic', rarity: 'rare', hp: 120, atk: 13, armor: 15, rad: 13, sprite: 'mimic_wood' }),
    mimic_e: Object.assign({}, base, { name: 'Iron Mimic', rarity: 'epic', hp: 200, atk: 19, armor: 25, rad: 13, sprite: 'mimic_iron' }),
    mimic_l: Object.assign({}, base, { name: 'Hoard Mimic', rarity: 'legendary', hp: 240, atk: 18, armor: 28, rad: 13, sprite: 'mimic_gold' }),
    mimic_big: Object.assign({}, base, { name: 'Mimic', rarity: 'epic', hp: 200, atk: 19, armor: 25, rad: 16, sprite: 'mimic_big', foot: [9, 'box'], noCodex: true }), // a lone Treasure Chest: the plain one, and as big as that screen shows it
    mimicling: Object.assign({}, base, { name: 'Mimicling', rarity: 'uncommon', hp: 34, atk: 6, armor: 10, rad: 7, cost: 1, speed: 30, aspd: 1.1, range: 10, sprite: 'mimicling', foot: [4, 'box'], ability: null }),
  });
  for (const id of ['mimic_r', 'mimic_e', 'mimic_l', 'mimic_big', 'mimicling']) { G.UNITS[id].id = id; if (!G.UNITS[id].ability) delete G.UNITS[id].ability; }

  G.ABILITIES.mimic_gulp = (api, u, t, tier) => {
    const v = t && t.alive && !t.gone ? t : null; if (!v) return;
    const d = api.dist(u, v), reach = u.range + u.rad + v.rad + 10;
    if (G.Moves) G.Moves.act(u, d <= reach ? 'mi_gulp' : 'mi_lick', d <= reach ? 1.3 : 0.9, { hit: 0.1 }); // (js/moves/aberrations.js)
    if (d <= reach) { u.swing = 0.3; if (api.swallow) api.swallow(u, v); else api.damage(u, v, u.atk * (u.ap || 1) * (tier >= 2 ? 2.4 : 2), { knock: 30 }); return; }
    // out of reach: the tongue lashes out (and at T3 drags the prey in)
    api.damage(u, v, u.atk * (u.ap || 1) * 1.3, {}); api.text(v.x, v.y - 18, 'lick!', '#ff8aa0', 0.9);
    if (tier >= 3 && !v.big && !v.heavy) { v.vx += Math.sign(u.x - v.x) * 140; }
  };

  // ---------- the fight: built like a beast den of this sub-stage (same tiers, pack leader bonus and escort count) ----------
  // which mimic wears which chest (js/treasure.js: 0 plain wood, 1 iron-bound, 2 red and gold): a trove's three, one for each
  const CHESTS = ['mimic_r', 'mimic_e', 'mimic_l'], ROOM = [0, 2, 1]; // (ROOM: how the trove's three lie from left to right, the gilded one up in the middle)
  // extra tuning on top of the beast match: later dens hold dragons, hydras and wyverns whose breath, heads and wings are worth
  // more than their raw stats, so later mimics get extra (per sub-stage 1-1 … 3-3; tuned with work/events_a/sim.js against the dens)
  const totals = (army) => { let ehp = 0, dps = 0; // an army's strength: the summed effective health and damage per second of every body
    for (const e of army) { const c = e.card, d = G.UNITS[c.id], st = G.tierStats(d, c.tier || 1), n = c.n || st.count || 1;
      ehp += n * st.hp * (c.boss ? 1.25 : 1) * (c.alphaHp || 1) / Math.max(0.1, 1 - G.armorPct(st.armor) / 100); dps += n * st.atk * (c.boss ? 1.15 : 1) * (c.alphaAtk || 1) / Math.max(0.3, d.aspd || 1); }
    return { ehp, dps }; };
  const K_ST = [1, 1.06, 1, 1.06, 1.12, 1.2, 1.45, 1.5, 1.55], MIMIC_K = () => K_ST[Math.min(K_ST.length - 1, G.Run.s.stage)], MIMIC_HP = 1, MIMIC_ATK = 1;
  G.Mimic = {
    paint, drawJaws, springAt, POSE, FRONT, LOOK, // (its art: the treasure screens, js/eight/bosses.js)
    tier: (st) => { const S = G.BEAST_DEN && G.BEAST_DEN.stages; return S ? S[Math.min(S.length - 1, st)][0] : 1; },
    chests: CHESTS, loneId: 'mimic_big', cacheId: 'mimic_big', // (the lone Treasure Chest and the supply cache are both the plain wooden one)
    // the fight: one chest is one big mimic, be it a Treasure Chest or a '?' supply cache (which used to be a rare one with a flock of mimiclings, far too strong for its frame in world 3: user, 26 Dec);
    // a Treasure Trove's are three (js/treasure.js), a chest each and all as strong as one another, about a third stronger
    army() {
      const mode = (G.Treasure && G.Treasure.fightMode && G.Treasure.fightMode()) || 'lone', base = G.Mimic.denArmy(); // (base: how strong a den would be here)
      const M = G.Mimic, st = G.Run.s.stage, tier = M.tier(st), w = st ? Math.min(3, 1 + Math.floor(st / 3)) : 0, D = totals(base), body = (id, uid, x, y) => ({ card: { id, kind: 'unit', tier, boss: true, uid }, x, y });
      const army = mode === 'lone' ? [body(M.loneId, 'm0', 470, 146)] : ROOM.map((k, i) => body(CHESTS[k], 'm' + i, i === 1 ? 500 : 466, 146 + (i - 1) * 62)); // (the trove's order, from the top of the field down, the gilded one a little behind)
      // so few bodies share the den's whole health; their bites grow only with the root of its damage (one huge bite a second would just overkill)
      const n = army.length, H = (n > 1 ? M.SWARM_H : M.LONE_H)[w] * D.ehp / n, B = (n > 1 ? M.SWARM_A : M.LONE_A)[w] * Math.sqrt(D.dps / n * M.BITE * G.tierStats(G.UNITS.mimic_big, tier).atk);
      const top = M.cap(st) * (n > 1 ? 1.3 : 1) / n;
      for (const e of army) { const t = totals([e]); e.card.alphaHp = Math.min(H / t.ehp, top / (G.tierStats(G.UNITS[e.card.id], tier).hp * 1.25)); e.card.alphaAtk = B / t.dps; }
      return army;
    },
    // stage 1-1, then the rest of world 1, world 2, world 3: how much of the den's health they share, how hard each bites (tuned with
    // work/mimic3/simf.js for a team size of 6 + 2 a stage: a typical warband beats the lone one or the three about 5-8 times in 10 in
    // world 1 and 9 in 10 after it, as before the team size came down)
    // v0.9.130 (user, 26 Dec: "Ensure mimics cannot have more hp than final bosses, as late game ones were stupid tanky. Mimics being easier later is fine"): the dens it was measured by grow far past what one body should have
    // (2,700 to 4,100 health in world 3, a final boss has 1,450 to 1,800). From world 2 on its health goes by the weakest final boss's: at 3-3 a little less than the least of their second forms; a trove's three share 1.3 times that
    CAP: [1, 1, 1, 0.411, 0.467, 0.514, 0.551, 0.598, 0.635], cap: (st) => G.Mimic.CAP[Math.min(8, st)] * Math.min(...(G.FINAL_BOSSES || []).map((f) => G.UNITS[f.unit || f.id]).filter(Boolean).map((d) => G.tierStats(d, 1).hp), 1800),
    LONE_H: [0.74, 0.58, 0.68, 0.95], LONE_A: [0.88, 0.68, 0.78, 0.92] /* (world 1's a touch weaker since 25 Dec, the user's wish: it was harder than a trove's three) */, SWARM_H: [0.65, 0.55, 0.55, 0.78], SWARM_A: [0.55, 0.52, 0.52, 0.65], BITE: 0.92,
    // the den's strength, with mimics in place of beasts: each card is scaled to a beast the den could have rolled
    denArmy() {
      const RN = G.Run, st = RN.s.stage, rar = G.tameRarity(st), S = G.BEAST_DEN.stages, [tier, n, escT, aHp, aAtk] = S[Math.min(S.length - 1, st)];
      const tl = G.tameables(), ref = (r) => { const l = tl.filter((d) => d.rarity === r); return l.length ? RN.pick(l) : null; };
      // match a beast's toughness through armor too (effective health = hp / (1 - armor)), and its pack size (n: mimiclings per escort)
      const ehp = (q) => q.hp / Math.max(0.1, 1 - G.armorPct(q.armor) / 100);
      const match = (id, t, refDef) => { const m = G.tierStats(G.UNITS[id], t), r = refDef ? G.tierStats(refDef, t) : m; return [ehp(r) / Math.max(1, ehp(m)) * MIMIC_HP * MIMIC_K(), r.atk / Math.max(0.1, m.atk) * MIMIC_ATK * MIMIC_K(), r.count || 1]; };
      const aid = 'mimic_r', [mh, ma] = match(aid, tier, ref(rar));
      const army = [{ card: { id: aid, kind: 'unit', tier, boss: true, uid: 'm0', alphaHp: (aHp || 1) * mh, alphaAtk: (aAtk || 1) * ma }, x: 490, y: 146 }];
      const lo = G.RARITIES[Math.max(0, G.RAR[rar].idx - 1)].id;
      for (let i = 0; i < n; i++) { const [eh, ea, cnt] = match('mimicling', Math.min(3, escT), ref(lo));
        army.push({ card: { id: 'mimicling', kind: 'unit', tier: Math.min(3, escT), uid: 'm' + (i + 1), n: Math.min(4, cnt), alphaHp: eh, alphaAtk: ea }, x: 420 + RN.rnd() * 16, y: 146 + (i - (n - 1) / 2) * Math.min(62, 200 / Math.max(1, n)) + (RN.rnd() - 0.5) * 10 }); }
      return army;
    },
    // the chest scene when the chest is a mimic: it looks like any other cache until you open it
    chestBody(c, t, m, D = 0) { // (D: how far down it all stands, js/ui.js G.sceneDrop)
      const cx = G.W / 2, S = 4, by = 140, gi = G.EvRoads ? G.EvRoads.cacheChest() : 0, look = (dx, dy, k) => { if (k) drawJaws(c, gi, cx, by + dy, S, k, dx); else G.drawTreasureChest(c, gi, cx, by + dy, S, 0, dx); }; // (the very chest, spot and size of the honest one: js/ui.js EventScene)
      if (m.ot < 0.42) G.txt(c, G.EvRoads ? G.EvRoads.cacheTitle() : 'Abandoned Supply Cache', cx, 26 + G.dropTitle(D), '#fff', 18, 'center', true, true); // (then the lid needs the room)
      G.shiftBlock(c, D, () => {
      G.drawSupplies(c, cx, by, S);
      if (!m.open) {
        const twitch = Math.sin(t * 1.3) > 0.985 ? -3 : 0; // the only tell: now and then the lid twitches
        G.drawTreasureChest(c, gi, cx, by + twitch, S, 0, Math.sin(t * 8) * 0.8);
        G.txt(c, 'Tap to open', cx, 172, '#ffd23a', 14, 'center');
        G.hit(cx - 60, 50, 120, 120, { click: () => { m.open = true; m.ot = 0; G.Sfx.play('pack'); } });
        return;
      }
      const r = m.ot, J = springAt(r - 0.42, t);
      if (r < 0.42) { // it shudders... and its lid creeps up on two eyes
        look(Math.sin(t * 70) * 3, Math.cos(t * 55) * 1.5, J);
        if (!m.growl) { m.growl = true; G.Sfx.play('thud'); }
        G.txt(c, '...', cx, 172, '#ffd23a', 16, 'center', true, true); return;
      }
      // ...and springs to life
      if (!m.snap) { m.snap = true; G.Sfx.play('roar'); G.Sfx.play('splat'); }
      look(0, 0, J);
      for (let i = 0; i < 14; i++) { const a = i * 0.45 + 0.3, d = (r - 0.42) * 160; if (d > 24 && d < 130) { c.fillStyle = i % 3 ? '#ffd23a' : '#c89a3a'; c.fillRect(cx + Math.cos(a) * d - 2, 120 - Math.sin(a) * d * 0.7 + d * d * 0.004, 4, 4); } } // coins scatter
      const sc = 1 + Math.max(0, 0.2 - (r - 0.42)) * 3;
      c.save(); c.translate(cx, 196); c.scale(sc, sc); G.txt(c, "IT'S A MIMIC!", 0, 0, '#ff4a4a', 26, 'center', true, true); c.restore();
      G.txt(c, 'Defeat it to claim its hoard', cx, 224, '#ffd8a0', G.bodyPx('body', 12), 'center');
      if (r > 1.7 && !m.went) { m.went = true; const nd = G.Run.s.map && G.Run.s.map.nodes.find((n) => n.id === G.Run.s.node); G.go(G.fight('mimic', nd ? nd.col : 3)); }
      });
    },
  };

  // ---------- the hoard: the gold of a trove (js/treasure.js), a relic (or a gem if you own them all) and a pick of three fine cards ----------
  G.MimicLootScene = (keep) => {
    if (G.Treasure && G.Treasure.hoardWaiting && G.Treasure.hoardWaiting()) return G.Treasure.hoardScene(); /* keep: back to a hoard already paid out (js/resume.js) */ // a Treasure Trove's or Treasure Chest's mimic (js/treasure.js)
    const RN = G.Run, s = RN.s, st = s.stage;
    G.townMusic();
    const gold = keep ? keep.gold : 14 + ((RN.rnd() * 9) | 0) + st * 2 + (RN.has('treasuremap') ? 8 : 0);
    const relic = keep ? keep.relic : RN.pickRelic();
    const gemR = keep ? keep.gemR : G.rollGem('hoard', Math.random);
    const cards = keep ? keep.cards : []; let g = 0; while (!keep && cards.length < 3 && g++ < 40) { const cd = RN.foundUnit(Math.random, { mode: 'special' }); if (!cards.some((o) => o.id === cd.id)) cards.push(cd); }
    if (!keep) { s.money += gold; if (relic) { s.relics.push(relic); RN.gotRelic(relic); } else s.gems.push(gemR); RN.save(); }
    let pick = null, t0 = 0, left = false; G.handSel = null; const full = () => !left && cards.every((cd) => !['ok', 'merge'].includes(RN.canAdd(cd)));
    const back = () => { left = true; G.go(G.MapScene()); };
    return {
      mark: () => ({ k: 'loot', gold, relic, gemR, cards }), band: true, rests: 6,
      update(dt) { t0 += dt; },
      draw(c, t) {
        if (G.envBackdrop) G.envBackdrop(c, t, 'mimic:' + RN.s.node); else { const B = G.BIOMES[st]; c.fillStyle = B.sky; c.fillRect(0, 0, G.W, G.H); }
        const gr = c.createRadialGradient(G.W / 2, G.H / 2 - 40, 5, G.W / 2, G.H / 2 - 40, 300); gr.addColorStop(0, 'rgba(255,200,90,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
        G.midBlock(c, () => this.body(c, t)); if (full()) G.drawHandStrip(c, t, G.H - 78, { noGems: true }); // (a full hand can sell a card to make room, as at the other hoards)
      },
      body(c, t) {
        const cx = G.W / 2, F = full();
        G.txt(c, "The Mimic's Hoard", cx, 24, '#ffd23a', 20, 'center', true, true);
        G.txt(c, 'Far richer than any supply cache', cx, 44, '#e8d8b8', G.bodyPx(), 'center');
        // gold and the relic / gem, side by side
        const by = F ? 53 : 58, bw = 150;
        G.panel(c, cx - bw - 8, by, bw, 50, '#1a1220'); c.drawImage(G.icons.coin, cx - bw, by + 9, 32, 32); G.txt(c, `+$${gold}`, cx - bw + 42, by + 19, '#ffd23a', 18, 'left', true, true); G.txt(c, 'gold', cx - bw + 42, by + 37, '#cfc6d8', 9, 'left');
        G.panel(c, cx + 8, by, bw, 50, '#1a1220');
        if (relic) { const R = G.RELICS[relic]; c.drawImage(G.icons[R.icon], cx + 16, by + 9, 32, 32); G.prizeName(c, R.name, 'Relic', cx + 56, by, bw - 56, '#ffc531', 12); G.hit(cx + 8, by, bw, 50, { info: { relic } }); }
        else { G.drawGem(c, gemR, cx + 16, by + 9, 32); G.txt(c, `${G.RAR[gemR].name} Gem`, cx + 56, by + 19, G.RAR[gemR].color, 12, 'left', true); G.txt(c, 'Evolves a card', cx + 56, by + 36, '#cfc6d8', 9, 'left'); G.hit(cx + 8, by, bw, 50, { info: { item: { type: 'gem', rarity: gemR } } }); }
        G.txt(c, 'Something still squirms in its belly: take one', cx, F ? 109.5 : 119, '#e0d8ea', G.bodyPx('body', 12), 'center');
        cards.forEach((cd, i) => { const x = cx - (cards.length * 84) / 2 + i * 84 + 6, y = F ? 130 : 139; G.drawOffer(c, cd, x, y, 72, 100, { time: t, sel: pick === cd, halo: G.RAR[G.cardDef(cd).rarity].idx >= 3 ? G.RAR[G.cardDef(cd).rarity].color : null });
          G.hit(x, y, 72, 100, { info: cd, click: () => { pick = pick === cd ? null : cd; G.Sfx.play('cardSelect'); } });
          if (pick === cd) G.button(c, 'Take', x - 4, y + (F ? 100 : 109), 80, F ? 24 : 27, '#3d8b4a', () => { const r = RN.addCard(cd); if (!r.ok) { G.toast(r.msg + (F ? ' — sell a card below to make room' : ''), '#ff7a7a'); G.Sfx.play('deny'); return; } G.Sfx.play(r.merged ? 'tierup' : 'buy'); RN.save(); back(); }, { size: 16 }); });
        if (F) G.button(c, 'Onward', cx + (cards.length * 84) / 2 + 12, 176, 92, 24, '#7a4a3a', back, { size: 12 }); else G.button(c, 'Onward', cx - 50, 300, 100, 24, '#7a4a3a', back, { size: 12 });
      },
    };
  };
})();
