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
    const W = 40 * k, H = 34 * k, [c, g, P] = cv(W, H), KT = G.Sculpt.kit(g), px = 1 / K, metal = gk !== 'wood';
    const cx = 16.7 * k, fy = H - 2, lean = atk === 2 ? 1.6 * k : 0;
    const bx0 = cx - 11 * k + lean, bx1 = cx + 11 * k + lean, botY = fy - 0.4 * k, rimY = botY - 10.6 * k, bh = botY - rimY;
    const ang = atk === 1 ? 0.98 : atk === 2 ? 0.05 : [0.3, 0.07, 0.78, 0.5][ph]; // the lid's opening angle
    const L = bx1 - bx0, lidH = 5.2 * k, tooth = (2.3 + 0.35 * T) * k;
    const gum = '#8e3a52', flesh = '#d65a78', fleshD = '#6a2238', wd = G0.wood, wD = G0.woodD, ol = '#1a0c08';
    // a run of planks with their grain, lit from the upper left: from (x, y), w by h, split into rows
    const planks = (x, y, w, hh, rows, lit = 0) => { for (let i = 0; i < rows; i++) { const y0 = y + hh * i / rows, h1 = hh / rows, f = 0.1 - i * 0.09 + lit; P.r(x, y0, w, h1 + px, sh(wd, f)); P.r(x, y0, w, px, sh(wd, f + 0.24)); P.r(x, y0 + h1 - px, w, px, sh(wD, -0.2)); P.r(x + w * 0.72, y0 + px, w * 0.28, h1 - 2 * px, sh(wd, f - 0.13));
        if (!small) for (let j = 0; j < 3; j++) { const gx = x + w * (0.2 + ((i * 7 + j * 5) % 9) / 13), gl = (1.6 + ((i + j) % 3)) * k; P.r(gx, y0 + h1 * (0.38 + 0.26 * (j % 2)), gl, px, sh(wd, f - 0.24)); } } };
    // an iron strap: a dark edge, a bevel, a bright left lip and round-headed nails
    const strap = (x, y, w, hh, nails) => { P.r(x - px, y, w + 2 * px, hh, sh(G0.band, -0.62)); P.r(x, y, w, hh, sh(G0.band, -0.12)); P.r(x, y, w * 0.62, hh, G0.band); P.r(x, y, px, hh, G0.bandL); for (const t of nails) { P.r(x + w * 0.5 - px, y + hh * t, 2 * px, 2 * px, sh(G0.band, -0.45)); P.px(x + w * 0.5 - px, y + hh * t - px * 0.5, G0.bandL); } };
    // the underside: a worn base board on two skids (no legs any more)
    // (a box: the same depth all through, a little less for what is inside it; for the turning views, js/turn.js)
    A.part(g, 'body', { zs: 99, t: 7.4 * k * K }); P.r(bx0 + 0.5 * k, botY - 0.2 * k, L - 1 * k, 1.1 * k, sh(wD, -0.35)); for (const x of [bx0 + 1 * k, bx1 - 4.4 * k]) P.r(x, botY - 0.1 * k, 3.4 * k, 1.2 * k, sh(wD, -0.12));
    // the maw: a dark throat between the rim and the opened lid, wet flesh glistening round its walls
    const lx = bx0 + Math.cos(ang) * L, ly = rimY - Math.sin(ang) * L, M = (a, b) => [bx0 + (Math.cos(ang * b)) * L * a, rimY - Math.sin(ang * b) * L * a];
    A.part(g, 'maw', { zs: 99, t: 6.4 * k * K }); P.p([[bx0, rimY], [bx1 + 0.5 * k, rimY], [lx, ly]], '#3a0e1c'); if (ang > 0.2) { P.p([M(0, 0), M(0.9, 0.06), M(0.94, 0.34), M(0.88, 0.62), M(0.9, 0.92)], '#200810'); P.p([M(0, 0), M(0.62, 0.1), M(0.68, 0.5), M(0.6, 0.88)], '#0e0306');
      for (const a of [0.72, 0.86]) { const p = [M(a, 0.08), M(a + 0.05, 0.48), M(a, 0.9)]; KT.curve(...p[0], ...p[1], ...p[2], px * 1.2, a > 0.8 ? '#8a2c44' : '#5a1a2c'); } }
    const eyes = [];
    if (ang > 0.22) { // eyes glinting deep inside, each under a fold of flesh
      A.part(g, 'eye1'); const ex = bx0 + L * 0.42, ey = rimY - Math.sin(ang) * L * 0.3;
      for (const [dx, sz] of T >= 3 ? [[-2.6, 1], [1.4, 1.15], [4.8, 0.85]] : [[-1.6, 1], [2.4, 1.05]]) { const x = ex + dx * k, y = ey + (dx > 3 ? 1.2 : 0) * k;
        P.e(x, y, 1.75 * k * sz, 1.45 * k * sz, '#4a1424'); P.e(x, y, 1.35 * k * sz, 1.05 * k * sz, '#ffd23a'); P.e(x - 0.3 * k, y - 0.3 * k, 0.6 * k * sz, 0.4 * k * sz, '#fff4b0'); P.r(x - 0.2 * k, y - 0.8 * k * sz, 0.6 * k, 1.6 * k * sz, '#1a0606'); P.l(x - 1.6 * k * sz, y - 1.5 * k * sz, x + 1.5 * k * sz, y - 0.8 * k * sz, 0.8 * k, '#6a2238'); eyes.push([x, y]); }
    }
    // the box: grained planks between the straps, a plinth along the bottom
    A.part(g, 'body', { zs: 99, t: 7.4 * k * K }); planks(bx0, rimY, L, bh - 1.4 * k, 3); P.r(bx0, botY - 1.5 * k, L, 1.5 * k, wD); P.r(bx0, botY - 1.5 * k, L, px, sh(wD, 0.3));
    P.r(bx0, rimY, L, 1.1 * k, sh(wD, -0.1)); P.r(bx0, rimY, L, px, sh(wd, 0.36)); // the rim's rail
    for (const x of [bx0 + 1.2 * k, bx1 - 3.8 * k]) strap(x, rimY, 2.6 * k, bh, T >= 2 ? [0.16, 0.48, 0.8] : [0.16, 0.8]);
    if (metal || T >= 2) for (const [x, y, d, e] of [[bx0, botY, 1, -1], [bx1, botY, -1, -1], [bx0, rimY, 1, 1], [bx1, rimY, -1, 1]]) { const s = 3.4 * k; P.p([[x, y], [x + d * s, y], [x + d * s * 0.3, y + e * s * 0.3], [x, y + e * s]], sh(G0.band, -0.45)); P.p([[x + d * px, y + e * px], [x + d * s * 0.8, y + e * px], [x + d * s * 0.28, y + e * s * 0.28], [x + d * px, y + e * s * 0.8]], sh(G0.band, d > 0 ? 0.1 : -0.12)); P.px(x + d * 1.1 * k, y + e * 1.1 * k, G0.bandL); } // corner irons
    if (!small) { const hx = bx0 + L * 0.5, hy = rimY + bh * 0.42; if (!G0.gems) { KT.curve(hx - 2 * k, hy, hx, hy + 3.6 * k, hx + 2 * k, hy, 1.5 * k, ol); KT.curve(hx - 2 * k, hy, hx, hy + 3.4 * k, hx + 2 * k, hy, 0.8 * k, G0.band); for (const d of [-2, 2]) { P.e(hx + d * k, hy, 0.9 * k, 0.9 * k, sh(G0.band, -0.5)); P.px(hx + d * k - px, hy - px, G0.bandL); } } } // a drop handle
    if (G0.gems) for (const [x, col] of [[bx0 + L * 0.5, '#ff3d5e'], [bx0 + L * 0.29, '#3d8bff'], [bx0 + L * 0.71, '#4cc05a']]) { const y = rimY + bh * 0.48; P.e(x, y, 1.9 * k, 1.9 * k, sh(G0.band, -0.4)); P.e(x, y, 1.6 * k, 1.6 * k, G0.band); P.e(x, y, 1.15 * k, 1.15 * k, sh(col, -0.25)); P.e(x - 0.2 * k, y - 0.2 * k, 0.8 * k, 0.8 * k, col); P.px(x - 0.5 * k, y - 0.6 * k, '#ffffff'); }
    // gums and lower teeth along the rim: uneven, a long fang now and then
    const fang = (x, y, w, l, d, bend) => { P.p([[x - w, y], [x + w, y], [x + bend, y + d * l]], '#8a7a5a'); P.p([[x - w * 0.85, y], [x + w * 0.6, y], [x + bend, y + d * l * 0.92]], '#f4ecd8'); P.l(x - w * 0.4, y + d * l * 0.1, x + bend * 0.8, y + d * l * 0.7, px, '#ffffff'); };
    A.part(g, 'teeth', { zs: 99, t: 6.8 * k * K }); if (ang > 0.12) { P.r(bx0 + 0.8 * k, rimY - 0.7 * k, L - 1.4 * k, 1.1 * k, gum); P.r(bx0 + 0.8 * k, rimY - 0.7 * k, L - 1.4 * k, px, sh(gum, 0.3)); }
    { let i = 0; for (let x = bx0 + 2.2 * k; x < bx1 - 1.2 * k; x += 2.5 * k, i++) fang(x, rimY - (ang > 0.12 ? 0.4 : -0.2) * k, (i % 3 === 1 ? 1.15 : 0.95) * k, tooth * (i % 3 === 1 ? 1.05 : 0.7), -1, 0.15 * k); }
    // the lid, hinged at the back: a barrel of planks under straps, a lock plate on its front lip, a row of fangs under it
    g.save(); g.translate(bx0, rimY); g.rotate(-ang);
    if (ang > 0.12) P.r(0.8 * k, -0.2 * k, L - 1.4 * k, 0.9 * k, gum); { let i = 0; for (let x = 1.8 * k; x < L - 1 * k; x += 2.5 * k, i++) fang(x, (ang > 0.12 ? 0.5 : 0) * k, (i % 3 === 0 ? 1.15 : 0.95) * k, tooth * (i % 3 === 0 ? 1.15 : 0.85), 1, 0.15 * k); } // fangs (hang into the mouth)
    A.part(g, 'body', { zs: 99, t: 7.4 * k * K }); P.r(0, -lidH * 0.62, L, lidH * 0.62, wd); P.e(L / 2, -lidH * 0.62, L / 2, lidH * 0.72, wd); planks(0, -lidH * 0.62, L, lidH * 0.62 - 0.8 * k, 2, 0.02);
    P.e(L / 2 - 0.6 * k, -lidH * 0.72, L / 2 - 1.2 * k, lidH * 0.5, sh(wd, 0.14)); P.e(L / 2 - 2 * k, -lidH * 0.92, L / 3, lidH * 0.18, sh(wd, 0.38)); P.r(1 * k, -lidH * 0.66, L - 2 * k, px, sh(wD, -0.15)); P.r(3 * k, -lidH * 0.98, L - 6.4 * k, px, sh(wd, -0.22));
    P.r(0, -1 * k, L, 1 * k, wD); P.r(0, -1 * k, L, px, sh(wd, 0.28));
    for (const x of [1.2 * k, L - 3.8 * k]) { strap(x, -lidH - 1.1 * k, 2.6 * k, lidH + 1.1 * k, [0.18, 0.7]); if (T >= 3 && !small) { P.p([[x, -lidH - 0.9 * k], [x + 2.6 * k, -lidH - 0.9 * k], [x + 1.0 * k, -lidH - 3.9 * k]], sh(G0.band, -0.5)); P.p([[x + 0.3 * k, -lidH - 0.9 * k], [x + 1.6 * k, -lidH - 0.9 * k], [x + 1.0 * k, -lidH - 3.4 * k]], G0.bandL); } } // spiked bands
    A.part(g, 'lock', { zs: 99, t: 2 * k * K }); { const x = L - 2.4 * k; P.r(x - px, -3 * k - px, 3.4 * k + 2 * px, 4 * k + 2 * px, sh(G0.lock, -0.62)); P.r(x, -3 * k, 3.4 * k, 4 * k, G0.lock); P.r(x, -3 * k, 3.4 * k, px, sh(G0.lock, 0.5)); P.r(x, -3 * k, px, 4 * k, sh(G0.lock, 0.4)); P.r(x, 1 * k - px, 3.4 * k, px, sh(G0.lock, -0.35)); P.e(x + 1.7 * k, -1.5 * k, 0.75 * k, 0.75 * k, '#1a0e08'); P.r(x + 1.4 * k, -1.4 * k, 0.65 * k, 1.5 * k, '#1a0e08'); } // lock plate + keyhole
    A.part(g, 'lock', { zs: 99, t: 1.6 * k * K }); if (G0.gems) { P.e(L * 0.5, -lidH - 0.5 * k, 2.1 * k, 1.8 * k, sh(G0.band, -0.4)); P.e(L * 0.5, -lidH - 0.6 * k, 1.8 * k, 1.5 * k, G0.band); P.e(L * 0.5, -lidH - 0.6 * k, 1.3 * k, 1.1 * k, '#ff3d5e'); P.px(L * 0.5 - 0.6 * k, -lidH - 1.1 * k, '#ffffff'); }
    g.restore();
    // the tongue: out over the front rim, drooping (or lashing straight out while it attacks): thick at the root, a fork at the tip
    const tw = 2.9 * k, tx0 = bx0 + L * 0.45, tA = atk === 1 ? [[tx0, rimY - 1 * k], [bx1 + 2 * k, rimY - 3 * k], [bx1 + 7 * k, rimY - 3.5 * k], [bx1 + 10 * k, rimY - 1.5 * k]]
      : atk === 2 || ph === 1 ? null // clamped shut to spring: tongue in
      : ph === 2 ? [[tx0, rimY - 1.2 * k], [bx1 - 0.5 * k, rimY - 1.6 * k], [bx1 + 2.6 * k, rimY + 0.4 * k], [bx1 + 3.4 * k, rimY + 3.6 * k]] // rising: it trails down and back
      : ph === 3 ? [[tx0, rimY - 1 * k], [bx1 - 0.5 * k, rimY - 2.2 * k], [bx1 + 3 * k, rimY - 4 * k], [bx1 + 5.4 * k, rimY - 3.2 * k]] // falling: flung up and out
      : [[tx0, rimY - 0.8 * k], [bx1 - 1 * k, rimY - 0.8 * k], [bx1 + 2.5 * k, rimY + 1.5 * k], [bx1 + 3.2 * k, rimY + 5 * k]]; // resting: lolling over the rim
    A.part(g, 'tongue', { zs: 1.1, z: 0 }); if (tA && ang > 0.15) {
      const N = 12, at = (t) => { const f = t * 3, i = Math.min(2, f | 0), q = f - i, p = (j) => tA[Math.max(0, Math.min(3, j))], [a, b, d, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; return [0, 1].map((n) => 0.5 * (2 * b[n] + (d[n] - a[n]) * q + (2 * a[n] - 5 * b[n] + 4 * d[n] - e[n]) * q * q + (3 * b[n] - a[n] - 3 * d[n] + e[n]) * q * q * q)); };
      const pp = []; for (let i = 0; i <= N; i++) pp.push(at(i / N)); const r = (i) => tw * (0.56 - 0.22 * i / N);
      const run = (f, dy, col, add = 0) => { for (let i = 0; i < N; i++) KT.cap(pp[i][0], pp[i][1] + dy, pp[i + 1][0], pp[i + 1][1] + dy, r(i) * f + add, r(i + 1) * f + add, col); };
      const [ex, ey] = pp[N], [qx, qy] = pp[N - 1], a = Math.atan2(ey - qy, ex - qx); for (const [o, l] of [[-0.5, 2], [0.55, 1.8]]) KT.cap(ex, ey, ex + Math.cos(a + o) * l * k, ey + Math.sin(a + o) * l * k, r(N) * 0.85 + px * 0.7, 0.35 * k + px * 0.7, fleshD), KT.cap(ex, ey, ex + Math.cos(a + o) * l * k, ey + Math.sin(a + o) * l * k, r(N) * 0.8, 0.35 * k, flesh);
      run(1, 0, fleshD, px * 0.6); run(0.86, -0.1 * k, flesh); run(0.32, -0.45 * k, '#ff9ab0'); for (let i = 2; i < N; i += 2) P.px(pp[i][0], pp[i][1] + 0.3 * k, '#a83a58');
      if (ph === 0 && !atk && !small) { P.r(ex - px, ey + 1.6 * k, px, 1.8 * k, '#d8f0e8'); P.px(ex - px, ey + 3.6 * k, '#ffffff'); } // drool
    }
    A.finish(c, { seed: 880 + T * 7 + atk * 11 + (small ? 50 : 0), noise: 0.05, outline: '#1a0c08' }); // (one grain for every hop frame: the planks don't shimmer as it bounds)
    for (const [x, y] of eyes) glow(c, x, y - (ph === 0 && !atk ? 0.8 * k : 0), (ph === 0 && !atk ? 1.7 : 2.6) * k, '#ffd23a', ph === 0 && !atk ? 0.25 : 0.42);
    if (G0.gems) glow(c, bx0 + L * 0.5, rimY + bh * 0.48, 2.2 * k, '#ff6a80', 0.25);
    const top = Math.min(rimY - lidH - 1.5 * k, ly - 2 * k);
    return { c, ax: cx * K, ay: fy * K, h: (fy - top) * K, face: { x: (bx0 + L * 0.5) * K, y: (rimY - 2 * k) * K, r: 7.5 * k * K } };
  }
  A.register('mimic_wood', (p, t) => mimic('wood', p, t));
  A.register('mimic_iron', (p, t) => mimic('iron', p, t));
  A.register('mimic_gold', (p, t) => mimic('gold', p, t));
  A.register('mimicling', (p, t) => mimic('wood', p, t, true));
  G.Turn.set(['mimic_wood', 'mimic_iron', 'mimic_gold', 'mimicling'], { max: 80 }); // (every part noted: js/turn.js)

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
  G.MimicLootScene = (keep) => {
    if (G.Treasure && G.Treasure.hoardWaiting && G.Treasure.hoardWaiting()) return G.Treasure.hoardScene(); /* keep: back to a hoard already paid out (js/resume.js) */ // a Treasure Trove's or Treasure Chest's mimic (js/treasure.js)
    const RN = G.Run, s = RN.s, st = s.stage;
    G.townMusic();
    const gold = keep ? keep.gold : 2 * (8 + ((RN.rnd() * 10) | 0)) + st * 3 + (RN.has('treasuremap') ? 8 : 0);
    const left = Object.keys(G.RELICS).filter((r) => !s.relics.includes(r)), relic = keep ? keep.relic : left.length ? RN.pick(left) : null;
    const gemR = keep ? keep.gemR : G.tameRarity ? G.tameRarity(st) : 'rare';
    const cards = keep ? keep.cards : []; let g = 0; while (!keep && cards.length < 3 && g++ < 40) { const cd = RN.randomCard('unit', 'special'); if (!cards.some((o) => o.id === cd.id)) cards.push(cd); }
    if (!keep) { s.money += gold; if (relic) s.relics.push(relic); else s.gems.push(gemR); RN.save(); }
    let pick = null, t0 = 0;
    const back = () => G.go(G.MapScene());
    return {
      mark: () => ({ k: 'loot', gold, relic, gemR, cards }),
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
