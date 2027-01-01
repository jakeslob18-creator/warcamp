// ===== WARCAMP — sea folk: pirates, merfolk, the kraken's arms and the dragon turtle (enemy-only) =====
// Fought only on the voyages between levels (js/sea.js). Pirates and merfolk share one sailor painter (legs or a fish
// tail); the kraken's tentacles and the dragon turtle have their own generators.
(() => {
  const A = G.Art, K = G.SCALE, sh = A.shade, H = G._H;
  const { painter, GOLD, STEEL, STEEL_D, STEEL_L, IRON, LEATHER, LEATHER_D, WOOD } = H;
  const PI = Math.PI;
  function cv(w, h) { const [c, g] = A.canvas(Math.ceil(w * K), Math.ceil(h * K)); g.scale(K, K); return [c, g, painter(g)]; }
  // additive glow, coordinates in canvas pixels
  function glowPx(c, x, y, r, col, a = 0.5) {
    const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.fillStyle = col;
    for (let i = 3; i >= 1; i--) { g.globalAlpha = a * (0.16 + (3 - i) * 0.17); g.beginPath(); g.arc(Math.round(x), Math.round(y), Math.max(1, r * i / 3), 0, 7); g.fill(); }
    g.restore();
  }
  const dirOf = (a) => [Math.cos(a), Math.sin(a)];

  // ---------- held weapons (canvas px; a = the weapon's angle, 0 = pointing forward) ----------
  function cutlass(P, x, y, a, u, T, s) {
    const [dx, dy] = dirOf(a), nx = -dy, ny = dx, L = (6.6 + (T >= 3 ? 0.8 : 0)) * u, guard = T >= 3 ? GOLD : T >= 2 ? '#c8a050' : '#8a8478';
    P.l(x - dx * 1.3 * u, y - dy * 1.3 * u, x, y, 1.1 * u, LEATHER_D); P.e(x - dx * 1.5 * u, y - dy * 1.5 * u, 0.6 * u, 0.6 * u, guard); // grip + pommel
    const pt = (t) => [x + dx * (0.7 * u + t * L) - nx * t * t * 1.5 * u, y + dy * (0.7 * u + t * L) - ny * t * t * 1.5 * u]; // the blade curves back toward its spine
    for (let i = 0; i < 4; i++) { const [x1, y1] = pt(i / 4), [x2, y2] = pt((i + 1) / 4), w = (1.45 - i * 0.18) * u;
      P.l(x1, y1, x2, y2, w, STEEL_D); P.l(x1 - nx * 0.25 * u, y1 - ny * 0.25 * u, x2 - nx * 0.25 * u, y2 - ny * 0.25 * u, Math.max(1, w * 0.45), STEEL_L); }
    const [tx, ty] = pt(1); P.l(tx, ty, tx + dx * 0.9 * u - nx * 0.6 * u, ty + dy * 0.9 * u - ny * 0.6 * u, 0.7 * u, STEEL_L);
    P.e(x + dx * 0.55 * u + nx * 0.3 * u, y + dy * 0.55 * u + ny * 0.3 * u, 1.05 * u, 1.35 * u, sh(guard, -0.15)); P.e(x + dx * 0.55 * u, y + dy * 0.55 * u, 0.75 * u, 1.0 * u, guard); // basket guard
    if (T >= 3) P.px(x + dx * 0.6 * u, y + dy * 0.6 * u, '#ff3a3a'); // a ruby in the guard
  }
  function musket(P, x, y, a, u, T) {
    const [dx, dy] = dirOf(a), nx = -dy, ny = dx, brass = '#d8b060', wood = T >= 3 ? '#6e4026' : '#8e5e34', L = (8.4 + (T >= 3 ? 1.2 : 0)) * u, at = (d, w) => [x + dx * d * u + nx * w * u, y + dy * d * u + ny * w * u];
    const stock = [at(4.8, 0.6), at(-0.6, 0.75), at(-1.6, 1.0), at(-3.7, 2.3), at(-4.4, 0.2), at(-2.0, -0.55), at(-0.6, -0.7), at(4.8, -0.35)];
    const line = (p, q, w, c) => P.l(p[0], p[1], q[0], q[1], w, c);
    line(at(-0.4, -0.55), at(L / u + 0.2, -0.55), 1.05 * u + 1.1, '#14141a'); P.p(stock.map(([p, q]) => [p + (p - x) * 0.05, q + (q - y) * 0.05]), sh(wood, -0.62)); P.p(stock, sh(wood, -0.22)); // contour, then the stock: down the barrel, a wrist at the lock, a flared butt
    P.p([at(4.6, 0.25), at(-0.6, 0.35), at(-3.6, 1.5), at(-4.0, 0.5), at(-1.9, -0.3), at(4.6, -0.3)], wood); line(at(-3.6, 0.5), at(-0.8, -0.35), 0.9, sh(wood, 0.32)); if (T >= 2) line(at(-3.6, 2.1), at(-4.3, 0.3), Math.max(1.2, 0.9 * u), brass); // butt plate
    line(at(-0.2, -0.55), at(L / u, -0.55), 1.05 * u, '#565b66'); line(at(0, -0.85), at(L / u - 0.3, -0.85), Math.max(0.9, 0.45 * u), '#a8aeba'); { const m = at(L / u, -0.55); P.px(m[0], m[1], '#0c0c10'); }
    for (const k of T >= 2 ? [2.2, 4.4, 6.6] : [4.4]) line(at(k, -1.1), at(k, 0.6), Math.max(1, 0.75 * u), T >= 2 ? brass : '#8a8f9a'); // barrel bands
    line(at(-0.7, -0.3), at(0.7, -0.3), 1.2 * u, T >= 2 ? brass : '#7a7f8a'); line(at(-0.5, -0.9), at(-1.0, -2.0), Math.max(1, 0.7 * u), '#3a3c44'); line(at(-1.0, -2.0), at(-0.4, -2.1), Math.max(1, 0.6 * u), '#8a8f9a'); // the lock: plate and cock
  }
  function pole(P, x, y, a, u, T, head) {
    const [dx, dy] = dirOf(a), nx = -dy, ny = dx, gold = head === 'trident' && T >= 3, shaft = head === 'trident' ? (T >= 3 ? '#e8d8b0' : '#7a8a8a') : '#7a5430', L = 7.6 * u;
    P.l(x - dx * 3.2 * u, y - dy * 3.2 * u, x + dx * L, y + dy * L, 1.0 * u, sh(shaft, -0.2)); P.l(x - dx * 3.2 * u - nx * 0.3, y - dy * 3.2 * u - ny * 0.3, x + dx * L - nx * 0.3, y + dy * L - ny * 0.3, Math.max(1, 0.45 * u), shaft);
    const ex = x + dx * L, ey = y + dy * L;
    if (head === 'hook') { // a bosun's boarding hook: an iron spike with a recurved hook behind it
      const m = T >= 3 ? '#c8a050' : IRON, ml = T >= 3 ? '#fff0a0' : '#9a9aa6';
      P.l(ex - dx * 0.6 * u, ey - dy * 0.6 * u, ex + dx * 1.8 * u, ey + dy * 1.8 * u, 1.0 * u, m); P.px(ex + dx * 1.8 * u, ey + dy * 1.8 * u, ml);
      const hk = [[0, 0], [0.4, -1.4], [-0.5, -2.6], [-1.8, -2.4], [-2.2, -1.5]].map(([p, q]) => [ex + dx * p * u + nx * q * u, ey + dy * p * u + ny * q * u]);
      for (let i = 0; i < hk.length - 1; i++) P.l(hk[i][0], hk[i][1], hk[i + 1][0], hk[i + 1][1], (1.05 - i * 0.12) * u, m);
      P.px(hk[1][0], hk[1][1], ml);
      if (T >= 2) for (const q of [-0.8, 0.8]) P.l(ex - dx * 1.6 * u, ey - dy * 1.6 * u, ex - dx * 1.6 * u + nx * q * u, ey - dy * 1.6 * u + ny * q * u, 0.6 * u, m); // a lug below the head
      return;
    }
    // trident: a crossbar and three barbed prongs
    const m = gold ? GOLD : T >= 2 ? '#c8d8e0' : '#9aa8b0', ml = gold ? '#fff4b0' : '#ffffff';
    P.l(ex - nx * 1.9 * u, ey - ny * 1.9 * u, ex + nx * 1.9 * u, ey + ny * 1.9 * u, 1.0 * u, m);
    for (const [q, len] of [[-1.9, 2.7], [0, 3.7], [1.9, 2.7]]) { const px0 = ex + nx * q * u, py0 = ey + ny * q * u, px1 = px0 + dx * len * u, py1 = py0 + dy * len * u;
      P.l(px0, py0, px1, py1, 0.75 * u, m); P.px(px1, py1, ml); }
    if (T >= 3) P.e(ex - dx * 0.5 * u, ey - dy * 0.5 * u, 0.7 * u, 0.7 * u, '#f0f0ff'); // a pearl at the socket
  }
  // a coral staff crowned with a floating orb of seawater (returns the orb's centre for its glow)
  function coral(P, x, y, a, u, T) {
    const [dx, dy] = dirOf(a), nx = -dy, ny = dx, col = T >= 3 ? '#e8e0f8' : T >= 2 ? '#f08a8a' : '#e89a6a', L = 6.2 * u;
    P.l(x - dx * 3.6 * u, y - dy * 3.6 * u, x + dx * L, y + dy * L, 1.0 * u, sh(col, -0.25)); P.l(x - dx * 3.6 * u, y - dy * 3.6 * u, x + dx * L, y + dy * L, Math.max(1, 0.5 * u), col);
    const ex = x + dx * L, ey = y + dy * L;
    for (const [t, q, l] of [[0.7, 1, 1.6], [0.85, -1, 1.9], [1, 1, 1.2], [1, -1, 1.1]]) { const bx = x + dx * L * t, by = y + dy * L * t;
      P.l(bx, by, bx + dx * l * 0.6 * u + nx * q * l * u, by + dy * l * 0.6 * u + ny * q * l * u, 0.6 * u, col); P.px(bx + dx * l * 0.6 * u + nx * q * l * u, by + dy * l * 0.6 * u + ny * q * l * u, sh(col, 0.4)); }
    const ox = ex + dx * 2.2 * u, oy = ey + dy * 2.2 * u, r = (1.5 + T * 0.25) * u;
    P.e(ox, oy, r, r, '#2a7ac8'); P.e(ox - r * 0.15, oy - r * 0.15, r * 0.78, r * 0.78, '#5ac8ff'); P.e(ox - r * 0.4, oy - r * 0.4, r * 0.3, r * 0.3, '#e8ffff');
    return [ox, oy, r];
  }

  // ---------- the sailor: one painter for pirates (legs, coats, hats) and merfolk (a fish tail instead of legs) ----------
  // pose: walk 0-3, atk 1 (wind-up) / 2 (strike), shoot (firing / casting), unarmed
  // where the near hand goes from its shoulder (u) and the weapon's angle, for each grip: at rest, wound up, striking, shooting
  const GRIP = {
    cutlass: { rest: [4.4, 2.4, -0.95], a1: [-1.0, -4.9, -2.4], a2: [5.9, 0.9, 0.24], sh: [5.6, 1, -0.25] },
    musket: { rest: [3.5, 2.8, -0.95], a1: [3.8, 1.2, -1.15], a2: [4.4, 1.7, 0.36], sh: [3.1, 0.6, -0.04] },
    pole: { rest: [3.7, 2.7, -1.05], a1: [0.6, 1.9, -0.2], a2: [4.2, 1.6, -0.04], sh: [5.6, 1, -0.35] },
    staff: { rest: [4.8, 1.8, -1.35], a1: [4.9, -0.5, -1.3], a2: [5.6, 0.7, -0.95], sh: [5.8, -0.1, -0.78] },
    hookpole: { rest: [4.9, 2.2, -1.2], a1: [-1.4, -4.7, -2.25], a2: [5.9, 1, 0.3], sh: [5.6, 1, -0.35] }, // planted at his side; swung overhead and down
  };
  function sailor(s, pose) {
    const T = pose.tier || 1, ts = [1, 1.04, 1.08][T - 1];
    const h = Math.round(s.h * K * ts * 1.07), u = h / 16, b = s.build || 1;
    const Wc = Math.ceil(h * 2.9), Hc = Math.ceil(h * 2.2);
    const [c, g] = A.canvas(Wc, Hc), P = painter(g), KT = G.Sculpt.kit(g);
    const cx = Math.round(Wc * 0.44), fy = Hc - 3;
    const ph = pose.walk || 0, atk = pose.atk || 0, shoot = !!pose.shoot, un = !!pose.unarmed, still = atk || shoot;
    const sw = still ? 0 : Math.sin(ph * PI / 2), GA = !s.tail && G.Gait && G.Gait.two(pose, { A: 3.8 * u, up: 1.9 * u, leg: 5.4 * u, bob: 0.75 * u, n: -0.1 * u, f: 0.35 * u, L: 3.3 * u, fc: 0.35 * u, legs: s.peg ? [{ c: 0.25, x: -0.1 * u, z: u, kind: 'peg', L: 1.8 * u, fc: 0 }, { c: 0.75, x: 0.35 * u, z: -u }] : undefined, kind: s.feet === 'bare' ? 'bare' : 'boot' }), bob = GA ? 0.45 * u - GA.bob : still ? 0 : Math.abs(Math.cos(ph * PI / 2)) * 0.5 * u;
    const lean = atk === 2 ? 0.95 * u : atk === 1 ? -0.5 * u : shoot ? 0.25 * u : 0;
    const tail = s.tail, OL = (col) => sh(col, -0.66), hipY = fy - (tail ? 6.1 : 6.0) * u - bob * (tail ? 0.5 : GA ? -1 : -0.6) + (atk === 2 ? 0.35 * u : 0) - (tail ? Math.abs(sw) * 0.3 * u : 0);
    const tH = (tail ? 5.3 : 4.75) * u, tW = 4.5 * u * b, tTop = hipY - tH, shY = tTop + 1.05 * u, chx = cx + lean * 0.7;
    const hr = 2.35 * u * (s.head || 1), hx = chx + 0.6 * u + lean * 0.35, hy = tTop - hr * 0.76;
    const skin = s.skin, skinD = sh(skin, -0.28), top = s.top || skin, pants = s.pants || '#3a3040', boots = s.boots || LEATHER_D;
    // ----- masses, as the other people are built (humans.js): closed shapes with a contour, a shadow and a lit side; two-part limbs
    const path = (pts, dx = 0, dy = 0) => { const n = pts.length; g.beginPath(); for (let i = 0; i < n; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % n], ax = (x0 + x1) / 2 + dx, ay = (y0 + y1) / 2 + dy; if (!i) g.moveTo((pts[n - 1][0] + x0) / 2 + dx, (pts[n - 1][1] + y0) / 2 + dy); g.quadraticCurveTo(x0 + dx, y0 + dy, ax, ay); } g.closePath(); };
    const mass = (pts, col, inside, q = 0.75) => { path(pts); if (q) { g.lineJoin = 'round'; g.strokeStyle = OL(col); g.lineWidth = q * 1.2; g.stroke(); } g.fillStyle = sh(col, -0.34); g.fill(); g.save(); path(pts); g.clip(); path(pts, -0.75 * u, -0.45 * u); g.fillStyle = col; g.fill(); path(pts, -2.6 * u * b, -1.2 * u); g.fillStyle = sh(col, 0.15); g.fill(); if (inside) inside(); g.restore(); };
    const fold = (x0, y0, x1, y1, col, bow = 0) => { g.lineCap = 'round'; g.lineWidth = 0.95; for (const [o, c2] of [[0, sh(col, -0.42)], [-1, sh(col, 0.2)]]) { g.strokeStyle = c2; g.beginPath(); g.moveTo(x0 + o, y0); g.quadraticCurveTo((x0 + x1) / 2 + o + bow, (y0 + y1) / 2, x1 + o, y1); g.stroke(); } };
    const seg = (a, d, w0, w1, col, q = 0.6) => { if (q) KT.cap(a[0], a[1], d[0], d[1], w0 + q * 0.7, w1 + q * 0.7, OL(col)); KT.cap(a[0], a[1], d[0], d[1], w0, w1, sh(col, -0.26)); KT.cap(a[0] - 0.3, a[1] - 0.3, d[0] - 0.3, d[1] - 0.3, w0 * 0.72, w1 * 0.72, col); if (w0 > 1.2) KT.cap(a[0] - w0 * 0.42, a[1] - w0 * 0.42, d[0] - w1 * 0.42, d[1] - w1 * 0.42, w0 * 0.24, w1 * 0.2, sh(col, 0.24)); };
    const ik = (a, d, L, dir) => G.Sculpt.ik2(a, d, L, L, dir), at2 = (a, d, t) => [a[0] + (d[0] - a[0]) * t, a[1] + (d[1] - a[1]) * t];
    // ----- where the hands go -----
    const wk = s.weapon, G0 = GRIP[s.grip || wk] || GRIP.cutlass, gp = shoot ? G0.sh : atk === 1 ? G0.a1 : atk === 2 ? G0.a2 : G0.rest;
    const wa = gp[2] + (still ? 0 : sw * 0.08), shN = [chx - tW * 0.2, shY + 0.1 * u], shF = [chx + tW * 0.3, shY], UL = 3.05 * u, /* (seen a little from the front: the near shoulder back on the trunk, the far one at its front edge, behind it) */ aw = 0.95 * u * Math.min(1.25, b);
    const hand = [shN[0] + (gp[0] + sw * 0.3) * u, shN[1] + (gp[1] - Math.abs(sw) * 0.2) * u], [handX, handY] = hand, [wdx, wdy] = dirOf(wa);
    const two = (wk === 'musket' || (wk === 'pole' && !s.hook)) && !un, reachK = wk === 'musket' ? 3.6 : 2.7;
    const back = two ? [handX + wdx * reachK * u, handY + wdy * reachK * u] : atk === 1 ? [shF[0] + 2.8 * u, shF[1] + 2.8 * u] : atk === 2 ? [shF[0] + 0.5 * u, shF[1] + 4.4 * u] : wk === 'staff' && shoot ? [shF[0] + 3.8 * u, shF[1] + 1.8 * u] : [shF[0] + (1 + sw * 1.7) * u, shF[1] + (4.5 - Math.abs(sw) * 0.5) * u];
    const bareArm = !!s.armSkin, slv = bareArm ? skin : (s.sleeve || (s.coat ? sh(s.coat, 0.16) : top)), elN = ik(shN, hand, UL, hand[0] < shN[0] && hand[1] < shN[1] - 2 * u ? 1 : -1), elF = ik(shF, back, UL, -1);
    const fist = (p, near) => { const col = near ? skin : skinD; P.e(p[0], p[1], 0.92 * u + 0.5, 0.92 * u + 0.5, OL(col)); P.e(p[0], p[1], 0.92 * u, 0.92 * u, sh(col, -0.12)); P.e(p[0] - 0.3, p[1] - 0.3, 0.66 * u, 0.66 * u, sh(col, 0.1)); };
    const arm = (a, e, d, near) => { const col = near ? slv : sh(slv, -0.24), sk = near ? skin : skinD;
      if (s.armFin) { const m = at2(e, d, 0.1), m2 = at2(e, d, 0.86), fc = near ? s.armFin : sh(s.armFin, -0.25), dx = d[0] - e[0], dy = d[1] - e[1], L = Math.hypot(dx, dy) || 1, nx = dy / L, ny = -dx / L, k = nx * -0.4 + ny * 0.9 > 0 ? 1 : -1; // a webbed fin along the forearm, on its outer side
        const o1 = [m[0] + (nx * 2.3 * k - dx / L * 1) * u, m[1] + (ny * 2.3 * k - dy / L * 1) * u], o2 = at2(m, m2, 0.55), o3 = [o2[0] + nx * 1.7 * k * u, o2[1] + ny * 1.7 * k * u]; KT.poly([m, o1, at2(o1, o3, 0.55), o3, m2], fc, 0.6); P.l(m[0], m[1], o1[0], o1[1], 0.8, sh(fc, -0.35)); P.l(o2[0], o2[1], o3[0], o3[1], 0.8, sh(fc, -0.35)); }
      seg(a, e, aw * 1.16, aw * 0.94, col, near ? 0.7 : 0.5); seg(e, d, aw * 0.94, aw * 0.74, col, near ? 0.6 : 0.4);
      if (bareArm) { const m = at2(a, e, 0.45); P.e(m[0] - 0.35 * u, m[1] - 0.35 * u, aw * 0.62, aw * 0.42, sh(col, 0.2)); P.px(e[0] - 0.3 * u, e[1] + 0.5 * u, sh(col, -0.4)); if (s.tattoo && near) { P.px(m[0], m[1] + 0.2 * u, s.tattoo); P.px(m[0] + 1, m[1] + 0.2 * u + 1, s.tattoo); P.px(m[0] - 1, m[1] + 0.2 * u + 1, s.tattoo); } }
      else { const q1 = at2(e, d, 0.05); P.l(q1[0] - 0.5 * u, q1[1] - 0.5 * u, q1[0] + 0.4 * u, q1[1] + 0.6 * u, 0.9, sh(col, -0.42)); }
      if (s.cuffs) { const cc = near ? s.cuffs : sh(s.cuffs, -0.25), q0 = at2(e, d, 0.5), q1 = at2(e, d, 0.84); seg(q0, q1, aw * 1.0, aw * 1.22, cc, 0.6); const q2 = at2(e, d, 0.95); P.e(q2[0], q2[1], 0.75 * u, 0.75 * u, near ? '#f4f0e8' : '#b8b0a4'); } // a turned-back cuff, lace at the wrist
      else if (!bareArm && s.shirtCuff !== false) { const q2 = at2(e, d, 0.8); P.l(q2[0] - wdy * 0, q2[1] - 0.6 * u, q2[0], q2[1] + 0.6 * u, 1, sh(col, 0.25)); }
      if (s.bracer) seg(at2(e, d, 0.28), at2(e, d, 0.78), aw, aw * 0.88, near ? s.bracer : sh(s.bracer, -0.25), 0.6); };

    // --- behind everything: the coat's long tails
    const trimW = Math.max(1, 0.55 * u), ct = s.coatTrim;
    A.part(g, 'cape', { t: 4 }); if (s.coat) { const cT2 = [[cx - tW * 0.1, hipY - 1.6 * u], [cx - tW * 0.56, hipY - 1.4 * u], [cx - tW * 0.86 - sw * 0.4 * u - lean * 0.3, hipY + 2 * u], [cx - tW * 1.1 - sw * 0.7 * u - lean * 0.5, hipY + 4.3 * u], [cx - tW * 0.72 - sw * 0.6 * u, hipY + 4.6 * u], [cx - tW * 0.34 - sw * 0.4 * u, hipY + 4.2 * u], [cx + tW * 0.08, hipY + 1 * u]];
      mass(cT2, sh(s.coat, -0.2), () => { fold(cx - tW * 0.42, hipY, cx - tW * 0.78 - sw * 0.5 * u, hipY + 4.4 * u, sh(s.coat, -0.2), -0.4 * u); if (ct) P.l(cx - tW * 1.14 - sw * 0.7 * u, hipY + 4.1 * u, cx - tW * 0.3, hipY + 4.2 * u, trimW * 1.3, sh(ct, -0.15)); }); }
    // --- far arm (a hook in place of the hand for the bosun). On a two-handed weapon its hand holds the shaft ahead of the chest
    A.part(g, 'armF'); arm(shF, elF, back, false);
    if (s.hook && !two) { const hc = T >= 3 ? GOLD : STEEL, [bx, by] = back, d = Math.atan2(by - elF[1], bx - elF[0]), H2 = (a, r) => [bx + Math.cos(d) * a * u - Math.sin(d) * r * u, by + Math.sin(d) * a * u + Math.cos(d) * r * u], pp = [H2(0.4, 0), H2(1.5, 0), H2(2.6, -0.5), H2(2.9, -1.6), H2(2.1, -2.2), H2(1.5, -1.7)];
      seg(H2(-0.8, 0), H2(0.3, 0), aw * 1.0, aw * 0.85, LEATHER_D, 0.6); for (const [w, cl] of [[1.5 * u, OL(hc)], [0.85 * u, hc]]) for (let i = 0; i < 5; i++) P.l(pp[i][0], pp[i][1], pp[i + 1][0], pp[i + 1][1], w * (1 - i * 0.08), cl); P.px(pp[2][0], pp[2][1], sh(hc, 0.5)); }
    else fist(back, false);
    if (s.shell) { A.part(g, 'armF', { zs: 1 }); const pc = sh(s.shell, -0.2), x = chx + tW * 0.46, y = shY - 0.1 * u; KT.mus(x, y, 1.5 * u * b, 1.15 * u, -0.1, pc, 0.6, 0.3); for (let k = -2; k <= 2; k++) P.l(x + 0.2 * u, y + 1.1 * u, x + k * 0.8 * u, y - 1.1 * u, 0.8, sh(pc, -0.32)); }

    // --- legs, or the fish tail
    const LG = {};
    if (tail) {
      A.part(g, 'tail', { zs: 1 }); const tc = tail.col, td = sh(tc, -0.34), belly = tail.belly, fin = tail.fin, w0 = 2.55 * u * b, N = 16;
      const ctl = [[cx - 0.1 * u, hipY - 0.6 * u], [cx + 1.5 * u, hipY + 2.4 * u], [cx + 0.7 * u, fy - 1.2 * u], [cx - 2.6 * u, fy - 1.1 * u + 0.2 * u * sw], [cx - 5.6 * u, fy - 2.0 * u - 0.5 * u * sw], [cx - 7.4 * u, fy - 4.6 * u - 0.9 * u * sw]];
      const cr = (t) => { const f = t * 5, i = Math.min(4, f | 0), q = f - i, p = (j) => ctl[Math.max(0, Math.min(5, j))], [a, d, e, f2] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; return [0, 1].map((n) => 0.5 * (2 * d[n] + (e[n] - a[n]) * q + (2 * a[n] - 5 * d[n] + 4 * e[n] - f2[n]) * q * q + (3 * d[n] - a[n] - 3 * e[n] + f2[n]) * q * q * q)); };
      const pts = []; for (let i = 0; i <= N; i++) pts.push(cr(i / N)); const wd = pts.map((_, i) => w0 * (1 - 0.8 * Math.pow(i / N, 1.15)) * (i < 4 ? 0.98 + i * 0.02 : 1.05));
      // the fluke first (its root hides under the tail's end): two webbed lobes with rays
      const [ex, ey] = pts[N], lobe = (a, L, cl) => { const d = dirOf(a), n = [-d[1], d[0]], p = (r, q) => [ex + (d[0] * r + n[0] * q) * u, ey + (d[1] * r + n[1] * q) * u]; KT.poly([p(-0.6, 0.3), p(L * 0.45, 1.3), p(L * 0.85, 1.15), p(L, 0.25), p(L * 0.82, -0.25), p(L * 0.6, -0.9), p(0, -0.7)], cl, 0.7); for (const [r, q] of [[0.95, 0.3], [0.8, 0.95], [0.6, -0.6]]) { const e = p(L * r, q); P.l(ex, ey, e[0], e[1], 0.8, sh(cl, -0.32)); } const e = p(L * 0.5, 0.75); P.l(ex, ey - 0.3 * u, e[0], e[1] - 0.2 * u, 0.8, sh(cl, 0.3)); if (tail.edge) { const q = p(L, 0.25), q2 = p(L * 0.85, 1.15); P.l(q[0], q[1], q2[0], q2[1], 1, tail.edge); } };
      lobe(-2.95 - sw * 0.1, 3.7, sh(fin, -0.18)); lobe(-1.85 + sw * 0.1, 4.0, fin);
      const run = (kr, off, cl, add = 0) => { for (let i = 0; i < N; i++) KT.cap(pts[i][0] - wd[i] * off, pts[i][1] - wd[i] * off, pts[i + 1][0] - wd[i + 1] * off, pts[i + 1][1] - wd[i + 1] * off, wd[i] * kr + add, wd[i + 1] * kr + add, cl); };
      run(1, 0, OL(tc), 0.7); run(1, 0, sh(tc, -0.32)); run(0.78, 0.14, tc); const nrm = (i) => { const a = pts[Math.max(0, i - 1)], d = pts[Math.min(N, i + 1)], L = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1; return [-(d[1] - a[1]) / L, (d[0] - a[0]) / L]; };
      for (let i = 0; i < N; i++) { const [nx, ny] = nrm(i), [mx, my] = nrm(i + 1), r = wd[i], r2 = wd[i + 1]; P.p([[pts[i][0] - nx * r * 0.98, pts[i][1] - ny * r * 0.98], [pts[i][0] - nx * r * 0.52, pts[i][1] - ny * r * 0.52], [pts[i + 1][0] - mx * r2 * 0.52, pts[i + 1][1] - my * r2 * 0.52], [pts[i + 1][0] - mx * r2 * 0.98, pts[i + 1][1] - my * r2 * 0.98]], i % 2 ? belly : sh(belly, -0.14)); } // the banded belly
      for (let i = 1; i < N; i++) { const [nx, ny] = nrm(i), r = wd[i], [x, y] = pts[i]; for (let q = -0.25 + (i % 2) * 0.28; q < 0.95; q += 0.56) if (r > 0.9 * u) { const sx = x + nx * r * q, sy = y + ny * r * q; P.px(sx, sy, td); P.px(sx + ny * 1, sy + 1, td); P.px(sx - 1, sy - 1, sh(tc, q > 0.3 ? 0.34 : 0.16)); } } // rows of scales
      run(0.2, 0.6, sh(tc, 0.3)); if (tail.glow) for (let i = 2; i < N; i += 3) P.px(pts[i][0] + nrm(i)[0] * wd[i] * 0.2, pts[i][1] + nrm(i)[1] * wd[i] * 0.2, tail.glow);
      { const f = pts[5], n = nrm(5), r = wd[5]; KT.poly([[f[0] + n[0] * r * 0.8, f[1] + n[1] * r * 0.8], [f[0] - 3.6 * u, f[1] - 1.7 * u - sw * 0.3 * u], [f[0] - 2.4 * u, f[1] + 0.2 * u]], sh(fin, -0.06), 0.6); P.l(f[0] + n[0] * r * 0.8, f[1] + n[1] * r * 0.8, f[0] - 3.2 * u, f[1] - 1.4 * u, 0.8, sh(fin, -0.35)); } // a fin at the hip
    } else {
      const leg = (near) => { const k = near ? 1 : -1, stx = atk === 2 ? (near ? 1.9 : -1.6) : atk === 1 ? (near ? 0.5 : -0.9) : shoot ? (near ? 0.9 : -0.9) : k * sw * 2.3, lift = still ? 0 : Math.max(0, k * Math.cos(ph * PI / 2)) * (ph === 2 || !near ? 0.55 : 0.0) * u, f = near ? 0 : -0.24;
        const F = GA && (near ? GA.n : GA.f), hp0 = [cx + k * (F ? 0.5 : 0.8) * u * b, hipY + 0.2 * u], fx = F ? cx + F.X : cx + (near ? 1.65 : -2.15) * u * Math.min(1.12, b) + stx * u, fY = F ? fy + F.y : fy - lift, an = F ? G.Gait.ankle(F, fx - 0.2 * u, fY - 1.0 * u, fx + 1.6 * u, fx - 0.95 * u, fY) : [fx - 0.2 * u, fY - 1.0 * u], kn = ik(hp0, an, 2.72 * u, 1); LG[near ? 'F' : 'B'] = [hp0, kn, an];
        const col = f ? sh(pants, f) : pants, bc = f ? sh(boots, f) : boots, sk = near ? skin : skinD, bare = s.feet === 'bare', q = near ? 0.7 : 0.4;
        if (s.peg && near) { // a turned wooden leg, strapped on below the knee
          const wd = '#9a7446'; KT.cap(kn[0], kn[1] + 0.6 * u, an[0] + 0.1 * u, fY - 0.4 * u, 0.95 * u + 0.6, 0.55 * u + 0.6, OL(wd)); KT.cap(kn[0], kn[1] + 0.6 * u, an[0] + 0.1 * u, fY - 0.4 * u, 0.95 * u, 0.55 * u, sh(wd, -0.25)); P.l(kn[0] - 0.35 * u, kn[1] + 0.8 * u, an[0] - 0.1 * u, fY - 0.6 * u, 0.6 * u, sh(wd, 0.22)); P.r(an[0] - 0.6 * u, fY - 1.0 * u, 1.4 * u, 0.9 * u, IRON); P.r(an[0] - 0.6 * u, fY - 1.0 * u, 0.6 * u, 0.4 * u, '#9a9aa6');
          seg(hp0, kn, 1.2 * u * b, 1.0 * u * b, col, q); P.l(kn[0] - 1.1 * u, kn[1] + 0.7 * u, kn[0] + 1.1 * u, kn[1] + 0.9 * u, 1.3 * u * 0.8, LEATHER_D); P.px(kn[0] + 0.4 * u, kn[1] + 0.7 * u, '#c8a050'); return; }
        const pl = s.pantsLen || 1;
        seg(hp0, kn, 1.2 * u * b, 0.94 * u * b, col, q); seg(kn, an, 0.9 * u * b, 0.62 * u * b, bare ? sk : col, q);
        if (pl < 1) { const m = at2(kn, an, 0.22); seg(kn, m, 1.0 * u * b, 1.06 * u * b, col, 0); P.l(m[0] - 1.1 * u, m[1] + 0.3 * u, m[0] + 1.1 * u, m[1] + 0.4 * u, 1, sh(col, -0.42)); for (const d of [-0.8, 0.1, 0.8]) P.px(m[0] + d * u, m[1] + 0.8 * u, sh(col, -0.1)); } // breeches torn off at the knee
        if (!bare) { const m = at2(kn, an, 0.3); seg(m, an, 0.98 * u * b, 0.8 * u * b, bc, q); const cf = s.cuff ? (near ? s.cuff : sh(s.cuff, -0.2)) : null; if (cf) { seg([m[0], m[1] - 0.5 * u], [m[0], m[1] + 0.3 * u], 1.32 * u * b, 1.05 * u * b, sh(cf, 0.12), q); P.l(m[0] - 1.1 * u * b, m[1] - 0.9 * u, m[0] + 1.0 * u * b, m[1] - 0.9 * u, 0.9, sh(cf, 0.34)); } else P.l(m[0] - 0.9 * u, m[1], m[0] + 0.9 * u, m[1], 1, sh(bc, 0.24)); }
        const fc = bare ? sk : bc; G.Gait.foot(g, F, fx + 1.6 * u, fx - 0.95 * u, fY, () => { mass([[fx - 1.1 * u, fY - 1.55 * u], [fx + 0.5 * u, fY - 1.5 * u], [fx + 1.7 * u, fY - 0.85 * u], [fx + 1.95 * u, fY + 0.1 * u], [fx - 1.15 * u, fY + 0.1 * u]], fc, null, q); if (bare) { for (const d of [0.7, 1.3]) P.px(fx + d * u, fY - 0.5 * u, sh(fc, -0.3)); } else { P.r(fx - 1.1 * u, fY - 0.4, 3 * u, 1, sh(fc, -0.45)); if (s.coat) P.r(fx + 0.2 * u, fY - 1.3 * u, Math.max(1, 0.7 * u), Math.max(1, 0.6 * u), near ? '#d8b868' : '#8a7440'); } }); };
      A.part(g, 'legF'); leg(false); A.part(g, 'legN'); leg(true);
    }

    // --- torso: chest and shoulders over the pelvis, everything on it cut to its shape
    const mx = (f) => chx + (cx - chx) * f, kk = (f) => shY + (hipY - shY) * f, cT = tTop + 0.2 * u, cB = hipY + 0.6 * u;
    const shp = [[chx - tW * 0.32, tTop], [chx - tW * 0.66, shY + 0.3 * u], [mx(0.4) - tW * 0.56, kk(0.5)], [mx(0.8) - tW * 0.4, kk(0.85)], [cx - tW * 0.5, hipY + 0.9 * u], [cx + tW * 0.5, hipY + 0.9 * u], [mx(0.8) + tW * 0.46, kk(0.85)], [mx(0.4) + tW * 0.62, kk(0.5)], [chx + tW * 0.6, shY + 0.5 * u], [chx + tW * 0.3, tTop]];
    A.part(g, 'torso', { zs: 1.25 });
    if (!tail && !s.coat && top !== skin) mass([[cx - tW * 0.46, hipY - 0.9 * u], [cx - tW * 0.6, hipY + 0.9 * u], [cx, hipY + 1.4 * u], [cx + tW * 0.62, hipY + 0.9 * u], [cx + tW * 0.48, hipY - 0.9 * u]], top, null, 1); // the shirt's tail
    mass(shp, top, () => {
      if (s.stripes) for (let y = tTop + 0.9 * u; y < hipY + 0.2 * u; y += 1.35 * u) { P.r(chx - tW, y, tW * 1.35, Math.max(1, 0.62 * u), s.stripes); P.r(chx + tW * 0.35, y, tW * 0.5, Math.max(1, 0.62 * u), sh(s.stripes, -0.3)); }
      if (s.pecs) { P.e(chx + tW * 0.22, shY + 0.75 * u, tW * 0.28, 1.1 * u, sh(top, 0.14)); P.e(chx - tW * 0.24, shY + 0.65 * u, tW * 0.26, 1.05 * u, sh(top, 0.2)); KT.curve(chx - tW * 0.46, shY + 1.5 * u, chx - tW * 0.2, shY + 2.05 * u, chx + tW * 0.02, shY + 1.5 * u, 0.9, sh(top, -0.36)); KT.curve(chx + tW * 0.04, shY + 1.5 * u, chx + tW * 0.28, shY + 2.05 * u, chx + tW * 0.5, shY + 1.4 * u, 0.9, sh(top, -0.36)); P.l(chx + tW * 0.03, shY + 0.1 * u, mx(0.8) + tW * 0.05, kk(0.95), 0.8, sh(top, -0.3)); for (const f of [0.62, 0.84]) KT.curve(mx(f) - tW * 0.26, kk(f), mx(f) + tW * 0.04, kk(f) + 0.35 * u, mx(f) + tW * 0.34, kk(f), 0.8, sh(top, -0.26)); }
      else if (!s.stripes && !s.scaleArmor) { fold(chx + tW * 0.12, shY + 1.1 * u, mx(1) - tW * 0.12, hipY - 0.6 * u, top, 0.7 * u); fold(chx + tW * 0.42, shY + 1.3 * u, mx(1) + tW * 0.24, hipY - 0.5 * u, top, 0.4 * u); }
      if (s.chestV) P.p([[chx + tW * 0.04, tTop - 0.2 * u], [chx + tW * 0.44, tTop - 0.2 * u], [chx + tW * 0.26, shY + 1.4 * u]], skin); // open collar
      if (s.scaleArmor) { const sc = s.scaleArmor; P.r(chx - tW, cT - u, tW * 2.2, cB - cT + 2 * u, sh(sc, -0.3)); for (let r = 0, y = cT; y < cB; y += 1.05 * u, r++) for (let i = 0; i < 6; i++) { const x = mx((y - cT) / (cB - cT)) - tW * 0.66 + (i + (r % 2) * 0.5) * tW * 0.24, l = x > chx + tW * 0.18 ? -0.2 : 0.02; P.e(x, y + 0.35 * u, tW * 0.14, 0.78 * u, sh(sc, l - 0.42)); P.e(x - 0.15 * u, y + 0.1 * u, tW * 0.115, 0.62 * u, sh(sc, l)); P.px(x - 0.4 * u, y - 0.2 * u, sh(sc, l + 0.38)); } // overlapping scales
        if (s.scaleTrim) P.l(chx - tW * 0.6, cT + 0.5 * u, chx + tW * 0.6, cT + 0.6 * u, Math.max(1.4, 0.8 * u), s.scaleTrim); }
      if (s.vest) { const vc = s.vest; P.p([[chx - tW * 0.8, cT - u], [chx - tW * 0.02, cT - u], [mx(1) - tW * 0.1, cB + u], [cx - tW * 0.8, cB + u]], vc); P.p([[chx + tW * 0.42, cT - u], [chx + tW * 0.9, cT - u], [cx + tW * 0.9, cB + u], [cx + tW * 0.36, cB + u]], sh(vc, -0.26)); P.l(chx - tW * 0.02, cT, mx(1) - tW * 0.1, cB, 0.9, OL(vc)); P.l(chx - tW * 0.14, cT, mx(1) - tW * 0.22, cB, 0.8, sh(vc, 0.3)); fold(chx - tW * 0.42, shY + 0.6 * u, cx - tW * 0.34, hipY, vc); if (s.vestBtn) for (let k = 0; k < 3; k++) P.px(chx - tW * 0.1, shY + (0.5 + k * 1.15) * u, s.vestBtn); }
      if (s.coat) { const cc = s.coat; P.p([[chx - tW * 0.8, cT - u], [chx + tW * 0.0, cT - u], [mx(1) - tW * 0.06, cB + u], [cx - tW * 0.8, cB + u]], cc); P.p([[chx + tW * 0.42, cT - u], [chx + tW * 0.9, cT - u], [cx + tW * 0.9, cB + u], [cx + tW * 0.36, cB + u]], sh(cc, -0.26)); fold(chx - tW * 0.42, shY + 0.5 * u, cx - tW * 0.34, hipY, cc);
        P.p([[chx - tW * 0.02, cT - u], [chx - tW * 0.3, cT + 0.2 * u], [chx - tW * 0.2, shY + 1.6 * u], [mx(0.6) - tW * 0.03, kk(0.72)]], sh(cc, 0.16)); if (ct) { P.l(chx - tW * 0.02, cT, mx(1) - tW * 0.06, cB, trimW, ct); P.l(chx + tW * 0.42, cT, cx + tW * 0.36, cB, trimW, sh(ct, -0.18)); P.l(chx - tW * 0.3, cT + 0.2 * u, chx - tW * 0.2, shY + 1.6 * u, 0.9, ct); for (let k = 0; k < 3; k++) P.px(chx - tW * 0.16, shY + (0.8 + k * 1.05) * u, sh(ct, 0.4)); } // broad lapels, braid and buttons
        if (s.jabot) for (const [dx, dy, r] of [[0.2, -0.2, 0.95], [0.24, 0.75, 0.85], [0.18, 1.6, 0.7]]) { P.e(chx + tW * dx, shY + dy * u, r * u, 0.62 * u, sh(s.jabot, -0.26)); P.e(chx + tW * dx - 0.2 * u, shY + (dy - 0.15) * u, r * 0.8 * u, 0.42 * u, s.jabot); } }
      if (s.bandolier) { P.l(chx + tW * 0.46, cT, cx - tW * 0.5, hipY - 0.2 * u, 1.35 * u, OL(s.bandolier)); P.l(chx + tW * 0.46, cT, cx - tW * 0.5, hipY - 0.2 * u, 1.0 * u, sh(s.bandolier, 0.12)); for (let k = 0; k < 4; k++) { const [x, y] = at2([chx + tW * 0.36, cT + 0.5 * u], [cx - tW * 0.38, hipY - 0.9 * u], k / 3); P.r(x - 0.45 * u, y - 0.7 * u, 0.95 * u, 1.5 * u, '#8a7a58'); P.r(x - 0.45 * u, y - 0.7 * u, 0.95 * u, 0.6 * u, '#e0d4ac'); } } // wooden powder charges
      if (s.chain) for (const o of [0, 1.5]) for (let k = 0; k < 8; k++) { const [x, y] = at2([chx - tW * 0.5, cT + (0.4 + o) * u], [cx + tW * 0.5, hipY - (1.9 - o) * u], k / 7); P.e(x, y, 0.6 * u, 0.5 * u, k % 2 ? '#4a4e58' : '#8a909c'); P.px(x - 0.2 * u, y - 0.2 * u, k % 2 ? '#8a909c' : STEEL_L); }
    });
    // belt or sash
    if (s.sash) { const y = hipY - 0.5 * u; P.l(cx - tW * 0.46, y, cx + tW * 0.48, y + 0.2 * u, 1.9 * u + 0.9, OL(s.sash)); P.l(cx - tW * 0.46, y, cx + tW * 0.48, y + 0.2 * u, 1.9 * u, s.sash); P.l(cx - tW * 0.44, y - 0.4 * u, cx + tW * 0.3, y - 0.2 * u, 0.9, sh(s.sash, 0.24)); P.l(cx - tW * 0.4, y + 0.55 * u, cx + tW * 0.46, y + 0.65 * u, 0.9, sh(s.sash, -0.32));
      const kx = cx - tW * 0.4, ex = kx - (0.9 + sw * 0.5) * u; KT.poly([[kx - 0.5 * u, y], [kx + 0.7 * u, y + 0.2 * u], [ex + 0.9 * u, y + 3.6 * u], [ex - 0.6 * u, y + 3.2 * u]], sh(s.sash, -0.12), 0.6); KT.poly([[kx - 0.7 * u, y], [kx + 0.2 * u, y], [ex - 0.7 * u, y + 2.7 * u], [ex - 1.7 * u, y + 2.2 * u]], s.sash, 0.6); P.e(kx, y + 0.1 * u, 0.95 * u, 0.85 * u, OL(s.sash)); P.e(kx - 0.1 * u, y, 0.8 * u, 0.7 * u, sh(s.sash, 0.16)); }
    else if (s.belt !== false) { const bc = s.belt || LEATHER_D, y = hipY - 0.5 * u, w = Math.max(1.6, 1.2 * u); P.l(cx - tW * 0.46, y + 0.3, cx + tW * 0.5, y + 0.6, w + 0.9, OL(bc)); P.l(cx - tW * 0.46, y, cx + tW * 0.5, y + 0.2, w, bc); P.l(cx - tW * 0.42, y - 0.4, cx, y - 0.4, 0.8, sh(bc, 0.3)); const bk = s.buckle || '#c8a860'; P.r(cx + tW * 0.1, y - w * 0.62, Math.max(2, 1.6 * u), Math.max(2, 1.5 * u), bk); P.px(cx + tW * 0.1 + 0.6 * u, y, sh(bk, -0.55)); }
    if (s.kelp) { for (let k = 0; k < 5; k++) { const x = cx + tW * (-0.46 + k * 0.23), len = (1.5 + ((k * 5) % 3) * 0.45) * u, kc = k % 2 ? s.kelp : sh(s.kelp, -0.2), dx = (k % 2 ? 0.6 : -0.5) * u - sw * 0.4 * u; KT.curve(x, hipY - 0.6 * u, x + dx, hipY + len * 0.5, x - 0.3 * u + dx * 0.4, hipY + len, 1.5 * u, OL(kc)); KT.curve(x, hipY - 0.6 * u, x + dx, hipY + len * 0.5, x - 0.3 * u + dx * 0.4, hipY + len, 0.95 * u, kc); P.px(x + dx * 0.4, hipY + len * 0.4, sh(kc, 0.35)); } P.l(cx - tW * 0.5, hipY - 0.7 * u, cx + tW * 0.5, hipY - 0.5 * u, Math.max(1.5, 1.1 * u), sh(s.kelp, -0.32)); P.l(cx - tW * 0.46, hipY - 0.95 * u, cx + tW * 0.2, hipY - 0.8 * u, 0.8, sh(s.kelp, 0.25)); }
    if (s.pistol) { const x = cx - tW * 0.05, y = hipY - 1.4 * u; P.l(x - 0.6 * u, y + 1.9 * u, x, y, 1.5 * u, '#1e100a'); P.l(x - 0.6 * u, y + 1.8 * u, x, y, 1.0 * u, '#6a3c20'); P.l(x, y, x + 2.5 * u, y - 0.7 * u, 0.95 * u, IRON); P.l(x + 0.2 * u, y - 0.4 * u, x + 2.3 * u, y - 1.0 * u, 0.6, '#9a9aa6'); P.e(x - 0.7 * u, y + 2.1 * u, 0.65 * u, 0.6 * u, '#c8a050'); }
    if (s.horn) { const x = cx - tW * 0.12, y = hipY + 0.9 * u; KT.curve(x - 1.2 * u, y - 0.9 * u, x + 0.2 * u, y + 1.3 * u, x + 2.2 * u, y + 0.2 * u, 1.5 * u + 0.8, '#3a2c1a'); KT.curve(x - 1.2 * u, y - 0.9 * u, x + 0.2 * u, y + 1.3 * u, x + 2.2 * u, y + 0.2 * u, 1.35 * u, '#d8caa4'); P.e(x + 2.2 * u, y + 0.1 * u, 0.6 * u, 0.5 * u, '#c8a050'); P.e(x - 1.2 * u, y - 0.9 * u, 0.8 * u, 0.7 * u, '#c8a050'); } // powder horn
    if (s.coat) { // the coat's skirts over the thighs, open at the front
      for (const [pp, cc, near] of [[[[cx + tW * 0.3, hipY - 0.5 * u], [cx + tW * 0.56, hipY - 0.5 * u], [cx + tW * 0.72 + sw * 0.3 * u, hipY + 1.6 * u], [cx + tW * 0.8 + sw * 0.4 * u, hipY + 3.2 * u], [cx + tW * 0.4 + sw * 0.5 * u, hipY + 3.4 * u]], sh(s.coat, -0.16), 1], [[[cx - tW * 0.58, hipY - 0.6 * u], [cx - tW * 0.02, hipY - 0.6 * u], [cx - tW * 0.02 + sw * 0.4 * u, hipY + 1.8 * u], [cx - tW * 0.1 + sw * 0.4 * u, hipY + 3.7 * u], [cx - tW * 0.78, hipY + 3.9 * u], [cx - tW * 0.7, hipY + 1.6 * u]], s.coat, 0]]) mass(pp, cc, () => { if (!near) fold(cx - tW * 0.36, hipY + 0.4 * u, cx - tW * 0.5, hipY + 3.8 * u, cc, -0.3 * u); if (ct) { const n = pp.length; if (near) { P.l(pp[0][0], pp[0][1], pp[4][0], pp[4][1], trimW * 1.6, ct); P.l(pp[4][0], pp[4][1] - 0.1 * u, pp[3][0], pp[3][1], trimW * 1.5, ct); } else { P.l(pp[1][0], pp[1][1], pp[3][0], pp[3][1], trimW * 1.7, ct); P.l(pp[3][0], pp[3][1] - 0.2 * u, pp[4][0], pp[4][1] - 0.2 * u, trimW * 1.7, ct); } void n; } }); if (s.sash) P.l(cx - tW * 0.46, hipY - 0.5 * u, cx + tW * 0.48, hipY - 0.3 * u, 1.5 * u, s.sash); else P.l(cx - tW * 0.46, hipY - 0.5 * u, cx + tW * 0.5, hipY - 0.3 * u, 1.1 * u, s.belt || LEATHER_D), P.r(cx + tW * 0.1, hipY - 1.2 * u, 1.6 * u, 1.5 * u, s.buckle || '#c8a860'); }

    // --- the near arm and weapon: over everything
    let orb = null; const held = wk === 'musket' || (wk === 'pole' && !s.hook);
    const frontArm = () => {
      const wpn = () => { if (un) return; A.part(g, 'weaponN', two ? { z: 0.45 } : {}); if (wk === 'cutlass') cutlass(P, handX, handY, wa, u, T, s); else if (wk === 'musket') musket(P, handX, handY, wa, u, T); else if (wk === 'pole') pole(P, handX, handY, wa, u, T, s.poleHead); else if (wk === 'staff') orb = coral(P, handX, handY, wa, u, T); };
      if (held) wpn();
      if (!held && wk !== 'cutlass') wpn();
      A.part(g, 'armN'); arm(shN, elN, hand, true);
      if (s.shell) { const x = shN[0] - 0.1 * u, y = shN[1] + 0.35 * u; KT.mus(x, y, 1.45 * u * b, 1.1 * u, 0.1, s.shell, 0.6, 0.35); for (let k = -1; k <= 1; k++) P.l(x + 0.1 * u, y + 0.8 * u, x + k * 0.85 * u, y - 0.8 * u, 0.8, sh(s.shell, -0.3)); if (T >= 3) P.e(x + 0.1 * u, y + 0.8 * u, 0.5 * u, 0.45 * u, GOLD); }
      if (!held && wk === 'cutlass') wpn(); A.part(g, 'armN'); fist(hand, true); };
    // --- head
    A.part(g, 'mane'); if (s.hair && s.hairStyle === 'long') { mass([[hx - hr * 0.2, hy - hr * 0.8], [hx - hr * 1.0, hy - hr * 0.6], [hx - hr * 1.25, hy + hr * 0.7], [hx - hr * 1.5 - sw * 0.3 * u, hy + hr * 2.0], [hx - hr * 0.7 - sw * 0.2 * u, hy + hr * 2.2], [hx + hr * 0.1, hy + hr * 1.2]], s.hair, null, 1); for (const q of [-0.9, -0.5]) P.l(hx + hr * q, hy - hr * 0.1, hx + hr * (q - 0.3), hy + hr * 1.8, 0.8, sh(s.hair, 0.4)); }
    if (s.hair && s.hairStyle === 'flow') { // merfolk hair drifting back as if under water
      const w = sw * 0.35 * u; for (const [y0, x1, y1, x2, y2, r, d] of [[0.4, -1.3, 1.5, -2.1, 1.35, 0.5, -0.2], [0, -1.6, 0.75, -2.7, 0.55, 0.62, -0.08], [-0.45, -1.5, -0.25, -2.6, -0.45, 0.6, 0.06]]) { for (const [wd, cl] of [[r * hr * 0.9 + 1.2, OL(s.hair)], [r * hr * 0.9, sh(s.hair, d)]]) KT.curve(hx - hr * 0.5, hy + hr * y0, hx + hr * x1, hy + hr * y1 + w, hx + hr * x2 - w, hy + hr * y2, wd, cl); KT.curve(hx - hr * 0.6, hy + hr * (y0 - 0.15), hx + hr * x1, hy + hr * (y1 - 0.2) + w, hx + hr * (x2 + 0.1) - w, hy + hr * (y2 - 0.1), 0.9, sh(s.hair, d + 0.35)); } }
    // --- the parrot on the back shoulder (behind the head)
    A.part(g, 'rider', { z: -0.6 }); if (s.parrot) { const pr = s.parrot, fx = chx - tW * 0.72, fy2 = shY - 1.7 * u, flap = atk || shoot ? 1 : 0;
      KT.poly([[fx - 0.7 * u, fy2 + 1 * u], [fx + 0.5 * u, fy2 + 1.2 * u], [fx - 0.5 * u, fy2 + 5 * u], [fx - 1.6 * u, fy2 + 4.8 * u]], pr.tail, 0.7); P.l(fx - 0.1 * u, fy2 + 1.2 * u, fx - 0.8 * u, fy2 + 4.6 * u, 0.9, sh(pr.body, -0.2)); // tail feathers
      KT.mus(fx, fy2, 1.3 * u, 1.7 * u, 0.15, pr.body, 0.7, 0.3); KT.mus(fx + 0.6 * u, fy2 - 1.9 * u, 1.1 * u, 1.0 * u, 0, pr.body, 0.7, 0.35); P.e(fx + 0.5 * u, fy2 - 1.6 * u, 0.8 * u, 0.9 * u, pr.body);
      if (flap) { KT.poly([[fx + 0.4 * u, fy2 - 0.4 * u], [fx - 0.8 * u, fy2 - 3.6 * u], [fx - 2.2 * u, fy2 - 4.6 * u], [fx - 3.2 * u, fy2 - 3.4 * u], [fx - 2.6 * u, fy2 - 1.6 * u], [fx - 0.8 * u, fy2 + 0.5 * u]], pr.wing, 0.7); for (const q of [-4.2, -3.2, -1.9]) P.l(fx - 0.2 * u, fy2 - 0.2 * u, fx - 2.7 * u, fy2 + q * u, 0.8, sh(pr.wing, 0.3)); }
      else { KT.poly([[fx - 0.8 * u, fy2 - 1 * u], [fx + 0.7 * u, fy2 - 0.5 * u], [fx + 0.4 * u, fy2 + 1.4 * u], [fx - 0.9 * u, fy2 + 2.6 * u]], pr.wing, 0.5); P.l(fx - 0.4 * u, fy2 - 0.2 * u, fx - 0.6 * u, fy2 + 1.9 * u, 0.8, sh(pr.wing, 0.35)); }
      KT.poly([[fx + 1.3 * u, fy2 - 2.4 * u], [fx + 2.4 * u, fy2 - 1.9 * u], [fx + 2.1 * u, fy2 - 0.9 * u], [fx + 1.3 * u, fy2 - 1.4 * u]], '#e8e0c8', 0.5); // hooked beak
      P.px(fx + 0.9 * u, fy2 - 2.1 * u, '#ffffff'); P.px(fx + 0.9 * u + 1, fy2 - 2.1 * u, '#140c10'); }
    A.part(g, 'neck'); P.l(chx + 0.25 * u, tTop + 0.8 * u, hx - 0.2 * u, hy + hr * 0.6, 2.1 * u * Math.min(1.15, b), sh(skin, -0.42)); // the neck, in the chin's shadow
    A.part(g, 'ink', { t: 0.2 }); P.e(hx + 0.1, hy + 0.2, hr + 0.6, hr * 1.02 + 0.6, OL(skin));
    A.part(g, 'head'); P.e(hx + 0.3, hy + 0.3, hr, hr * 1.02, skinD); P.e(hx - 0.2, hy - 0.2, hr - 0.4, hr * 0.98 - 0.4, skin); P.e(hx + hr * 0.3, hy + hr * 0.62, hr * 0.52, hr * 0.36, sh(skin, -0.1)); P.e(hx + hr * 0.1, hy - hr * 0.35, hr * 0.5, hr * 0.3, sh(skin, 0.14));
    P.e(hx + hr * 0.98, hy + hr * 0.18, hr * 0.32, hr * 0.27, sh(skin, -0.12)); P.e(hx + hr * 0.95, hy + hr * 0.12, hr * 0.27, hr * 0.22, sh(skin, 0.08)); // nose
    if (s.finEar) { const fc = s.finEar; A.part(g, 'ear', { z: 0, zp: hr * 0.85, t: 0.7, out: 0.7, root: [hx - hr * 0.3, hy + hr * 0.1] }); KT.poly([[hx - hr * 0.3, hy - hr * 0.25], [hx - hr * 1.6, hy - hr * 1.15], [hx - hr * 1.15, hy - hr * 0.3], [hx - hr * 1.95, hy - hr * 0.05], [hx - hr * 1.2, hy + hr * 0.3], [hx - hr * 1.6, hy + hr * 0.85], [hx - hr * 0.3, hy + hr * 0.5]], fc, 0.7);
      for (const [p, q] of [[-1.4, -0.95], [-1.7, -0.05], [-1.4, 0.68]]) P.l(hx - hr * 0.35, hy + hr * 0.12, hx + hr * p, hy + hr * q, 0.8, sh(fc, -0.34)); A.part(g, 'head'); }
    else { P.e(hx - hr * 0.42, hy + hr * 0.12, hr * 0.3, hr * 0.36, OL(skin)); P.e(hx - hr * 0.42, hy + hr * 0.1, hr * 0.22, hr * 0.28, sh(skin, -0.08)); } // ear
    if (s.earring) { P.px(hx - hr * 0.42, hy + hr * 0.52, GOLD); P.px(hx - hr * 0.42, hy + hr * 0.52 + 1, sh(GOLD, -0.2)); }
    if (s.gills) for (let k = 0; k < 3; k++) P.l(hx - hr * 0.25 + k * 1.3, hy + hr * 0.62, hx - hr * 0.1 + k * 1.3, hy + hr * 1.0, 0.8, sh(skin, -0.4));
    if (s.hair && s.hairStyle !== 'bald' && !s.headgear) { P.e(hx - hr * 0.25, hy - hr * 0.5, hr * 1.0, hr * 0.64, s.hair); P.e(hx - hr * 0.58, hy - hr * 0.05, hr * 0.5, hr * 0.66, s.hair); P.l(hx - hr * 0.6, hy - hr * 0.8, hx + hr * 0.2, hy - hr * 0.95, 0.9, sh(s.hair, 0.4)); if (s.hairStyle === 'flow') KT.poly([[hx - hr * 0.9, hy - hr * 0.8], [hx - hr * 0.5, hy - hr * 1.75], [hx + hr * 0.1, hy - hr * 1.35], [hx + hr * 0.75, hy - hr * 0.8]], s.finEar || s.hair, 0.6); } // a crest of fin
    else if (s.hair && s.headgear) P.e(hx - hr * 0.62, hy - hr * 0.02, hr * 0.42, hr * 0.56, s.hair); // hair under the hat
    if (s.beard || s.mustache) A.part(g, 'face', { zs: 1.5, t: hr * 0.92 });
    if (s.beard) { const bl = s.beardLen || 1.6, bt = s.beardTop || 0.1; mass([[hx - hr * 0.5, hy + hr * (bt - 0.1)], [hx + hr * 0.2, hy + hr * (bt + 0.25)], [hx + hr * 1.15, hy + hr * (bt + 0.05)], [hx + hr * 1.0, hy + hr * (bl * 0.75)], [hx + hr * 0.45, hy + hr * (bl + 0.2)], [hx - hr * 0.2, hy + hr * bl], [hx - hr * 0.6, hy + hr * 0.8]], s.beard, () => { for (const q of [-0.2, 0.2, 0.6]) P.l(hx + hr * q, hy + hr * 0.6, hx + hr * (q * 0.7 + 0.12), hy + hr * bl, 0.8, sh(s.beard, 0.4)); }, 1); P.l(hx + hr * 0.35, hy + hr * 0.62, hx + hr * 0.95, hy + hr * 0.6, 0.9, sh(s.beard, -0.5));
      if (s.beardBraid) { const x = hx + hr * 0.36; P.l(x, hy + hr * bl, x - 0.2 * u, hy + hr * (bl + 0.95), 1.3 * u, OL(s.beard)); P.l(x, hy + hr * bl, x - 0.2 * u, hy + hr * (bl + 0.95), 0.9 * u, s.beard); for (const q of [0.35, 0.85]) P.r(x - 0.6 * u, hy + hr * (bl + q), 1.2 * u, 1, s.beardBraid); } }
    if (s.mustache) { KT.curve(hx + hr * 0.95, hy + hr * 0.42, hx + hr * 0.6, hy + hr * 0.68, hx + hr * 0.2, hy + hr * 0.42, 1.1, s.mustache); P.px(hx + hr * 1.2, hy + hr * 0.3, s.mustache); P.px(hx + hr * 0.1, hy + hr * 0.28, s.mustache); P.r(hx + hr * 0.5, hy + hr * 0.85, 1.2, 0.9, s.mustache); }
    A.part(g, 'head'); if (s.stubble) for (let k = 0; k < 5; k++) P.px(hx + hr * (-0.1 + k * 0.22), hy + hr * (0.6 + (k % 2) * 0.16), sh(skin, -0.36));
    // face: the eye is a pixel pair facing forward (white behind, black pupil in front) under a brow
    const ex = hx + hr * 0.33 - (hr >= 6 ? 2 : 1) - 0.6, ey = hy + hr * 0.08, ek = hr >= 6 ? 2 : 1, eyeAt = [];
    if (s.eyepatch) { P.l(ex + 1, ey - ek, hx - hr * 0.95, hy - hr * 0.5, 0.9, '#141010'); P.l(ex + 1, ey - ek, hx + hr * 0.9, hy - hr * 0.5, 0.9, '#141010'); P.e(ex + ek, ey, 1.5 * ek * 0.9, 1.5 * ek * 0.8, '#141010'); P.px(ex + ek - 0.6, ey - 0.8, '#4a4248'); }
    else { const X1 = Math.round(ex), Y1 = Math.round(ey); G.Sculpt.eyeM(g, hr); P.r(X1, Y1, ek, ek, '#ffffff'); P.r(X1 + ek, Y1, ek, ek, '#140c10'); A.part(g, 'head'); eyeAt.push([X1, Y1, ek]); }
    P.r(ex - 1.3, ey - 1.2, 3, 1, s.brow || sh(s.hair || skin, -0.35));
    if (!s.beard && !s.mustache) P.l(hx + hr * 0.45, hy + hr * 0.58, hx + hr * 0.85, hy + hr * 0.54, 0.8, sh(skin, -0.5));
    if (s.scar) P.l(hx + hr * 0.1, hy - hr * 0.45, hx + hr * 0.6, hy + hr * 0.4, 0.8, '#a04a4a');
    // headgear
    A.part(g, 'hat'); const hg = s.headgear, hc = s.hatCol;
    if (hg === 'bandana') {
      const kx = hx - hr * 0.98, ky = hy - hr * 0.3; for (const [x1, y1, w1, d] of [[-0.95, 1.25, 0.95, -0.2], [-1.15, 0.6, 1.05, 0]]) { const x2 = kx + hr * x1 - sw * 0.3 * u, y2 = ky + hr * y1; KT.poly([[kx, ky - 0.5 * u], [kx + 0.3 * u, ky + 0.5 * u], [x2 + 0.6 * u, y2 + w1 * 0.5 * u], [x2 - 0.5 * u, y2 - w1 * 0.4 * u]], sh(hc, d), 0.6); } // the knot's two tails
      mass([[hx - hr * 1.12, hy - hr * 0.1], [hx - hr * 1.1, hy - hr * 0.85], [hx - hr * 0.3, hy - hr * 1.38], [hx + hr * 0.7, hy - hr * 1.1], [hx + hr * 1.08, hy - hr * 0.42], [hx + hr * 0.9, hy - hr * 0.22]], hc, () => { fold(hx - hr * 0.7, hy - hr * 0.35, hx + hr * 0.1, hy - hr * 1.2, hc, 0.3 * u); fold(hx - hr * 0.2, hy - hr * 0.3, hx + hr * 0.6, hy - hr * 0.95, hc, 0.3 * u); }, 1); P.l(hx - hr * 1.0, hy - hr * 0.3, hx + hr * 0.98, hy - hr * 0.42, Math.max(1.2, 0.8 * u), sh(hc, -0.26)); P.e(kx, ky, 0.8 * u, 0.75 * u, OL(hc)); P.e(kx - 0.1 * u, ky - 0.1 * u, 0.6 * u, 0.55 * u, sh(hc, 0.14));
      if (s.hatDots) for (const [p, q] of [[-0.62, -0.72], [-0.1, -1.02], [0.42, -0.86], [0.02, -0.64], [0.72, -0.56]]) P.px(hx + hr * p, hy + hr * q, s.hatDots);
      if (s.hatSkull) { const x = Math.round(hx + hr * 0.22), y = Math.round(hy - hr * 0.86); P.r(x - 1, y - 1, 4, 2, '#f0ece0'); P.r(x, y + 1, 2, 1, '#f0ece0'); P.px(x, y, '#141010'); P.px(x + 2, y, '#141010'); }
    } else if (hg === 'tricorn') {
      const z = s.hatK || 1, by = hy - hr * 0.5, X1 = (p) => hx + hr * p * z, Y1 = (q) => by - hr * q * z, tw = Math.max(1.1, 0.62 * u);
      KT.mus(hx - hr * 0.05, Y1(0.62), hr * 0.86 * z, hr * 0.72 * z, 0, sh(hc, 0.05), 0.6, 0.3); // the crown behind the cocked brim
      const br = [[X1(-1.75), Y1(0.62)], [X1(-1.0), Y1(-0.1)], [X1(0), Y1(-0.22)], [X1(1.05), Y1(-0.1)], [X1(1.85), Y1(0.5)], [X1(0.85), Y1(0.62)], [X1(0.1), Y1(0.98)], [X1(-0.75), Y1(0.72)]]; KT.poly(br, sh(hc, -0.1), 0.8); P.p([[X1(-1.55), Y1(0.58)], [X1(-0.95), Y1(0.08)], [X1(0), Y1(0)], [X1(0.1), Y1(0.86)], [X1(-0.75), Y1(0.62)]], sh(hc, 0.16)); P.p([[X1(0), Y1(0)], [X1(1.0), Y1(0.08)], [X1(1.6), Y1(0.48)], [X1(0.82), Y1(0.54)], [X1(0.1), Y1(0.86)]], sh(hc, -0.02));
      const rim = [br[0], br[7], br[6], br[5], br[4]]; for (let i = 0; i < 4; i++) P.l(rim[i][0], rim[i][1], rim[i + 1][0], rim[i + 1][1], tw, s.hatTrim || sh(hc, 0.34)); P.l(br[1][0], br[1][1], br[3][0], br[3][1], 0.9, OL(hc));
      if (s.hatSkull) { const x = Math.round(X1(0.42)), y = Math.round(Y1(0.42)); P.r(x - 1, y - 1, 4, 2, '#f0ece0'); P.r(x, y + 1, 2, 1, '#f0ece0'); P.px(x, y, '#141010'); P.px(x + 2, y, '#141010'); }
      if (s.plume) { A.part(g, 'hat', { t: 1.4 * u }); const w = sw * 0.25 * u; for (const [pc, o, l] of [[s.plume2, 0.35, 0.82], [s.plume, 0, 1]]) if (pc) { for (const [wd, cl] of [[2.4 * u, OL(pc)], [1.7 * u, sh(pc, -0.12)], [0.8 * u, sh(pc, 0.2)]]) { KT.curve(X1(-0.35), Y1(0.75 + o * 0.2), X1(-1.1), Y1(1.95 - o), X1(-1.75 * l) - w, Y1(1.35 - o), wd, cl); KT.curve(X1(-1.75 * l) - w, Y1(1.35 - o), X1(-2.1 * l) - w, Y1(1.1 - o), X1(-2.0 * l) - w, Y1(0.75 - o), wd * 0.7, cl); } } }
    } else if (hg === 'cap') { // a knitted sailor's cap with a rolled brim
      mass([[hx - hr * 1.12, hy - hr * 0.3], [hx - hr * 1.2, hy - hr * 0.95], [hx - hr * 0.8, hy - hr * 1.5], [hx + hr * 0.2, hy - hr * 1.35], [hx + hr * 0.95, hy - hr * 0.8], [hx + hr * 1.0, hy - hr * 0.3]], hc, () => { for (const q of [-0.7, -0.25, 0.2, 0.6]) P.l(hx + hr * q, hy - hr * 0.4, hx + hr * (q * 0.6 - 0.25), hy - hr * 1.35, 0.8, sh(hc, -0.28)); }, 1); P.l(hx - hr * 0.95, hy - hr * 0.34, hx + hr * 0.92, hy - hr * 0.42, 1.5 * u + 0.8, OL(hc)); P.l(hx - hr * 0.95, hy - hr * 0.34, hx + hr * 0.92, hy - hr * 0.42, 1.4 * u, sh(hc, -0.06)); P.l(hx - hr * 0.9, hy - hr * 0.45, hx + hr * 0.4, hy - hr * 0.53, 0.8, sh(hc, 0.28)); P.e(hx - hr * 0.85, hy - hr * 1.48, 0.85 * u, 0.8 * u, OL(hc)); P.e(hx - hr * 0.88, hy - hr * 1.5, 0.65 * u, 0.6 * u, sh(hc, 0.22));
    } else if (hg === 'shellhelm') { // a nautilus shell worn as a helm: its whorl over the ear, ribs fanning to the brow, a fin crest
      KT.poly([[hx - hr * 0.9, hy - hr * 0.9], [hx - hr * 1.75, hy - hr * 2.0], [hx - hr * 0.7, hy - hr * 1.75], [hx - hr * 0.3, hy - hr * 2.35], [hx + hr * 0.05, hy - hr * 1.7], [hx + hr * 0.55, hy - hr * 1.75], [hx + hr * 0.55, hy - hr * 1.1]], s.crest || '#7ae0d0', 0.7); for (const [p, q] of [[-1.5, -1.8], [-0.35, -2.1], [0.45, -1.6]]) P.l(hx - hr * 0.2, hy - hr * 0.9, hx + hr * p, hy + hr * q, 0.8, sh(s.crest || '#7ae0d0', -0.35));
      mass([[hx - hr * 1.2, hy + hr * 0.35], [hx - hr * 1.3, hy - hr * 0.6], [hx - hr * 0.6, hy - hr * 1.4], [hx + hr * 0.5, hy - hr * 1.3], [hx + hr * 1.15, hy - hr * 0.55], [hx + hr * 1.0, hy - hr * 0.32], [hx - hr * 0.1, hy - hr * 0.28], [hx - hr * 0.5, hy + hr * 0.3]], hc, () => { for (const [p, q] of [[1.0, -0.5], [0.72, -1.05], [0.2, -1.4], [-0.4, -1.4], [-0.95, -1.05], [-1.25, -0.5]]) P.l(hx - hr * 0.5, hy - hr * 0.35, hx + hr * p, hy + hr * q, 0.9, sh(hc, -0.3)); }, 1); P.e(hx - hr * 0.6, hy - hr * 0.3, hr * 0.42, hr * 0.42, sh(hc, -0.3)); P.e(hx - hr * 0.64, hy - hr * 0.34, hr * 0.32, hr * 0.32, sh(hc, 0.16)); KT.curve(hx - hr * 0.45, hy - hr * 0.3, hx - hr * 0.6, hy - hr * 0.05, hx - hr * 0.78, hy - hr * 0.35, 0.9, sh(hc, -0.42)); P.l(hx - hr * 0.1, hy - hr * 0.2, hx + hr * 1.0, hy - hr * 0.28, 1, sh(hc, 0.4));
    } else if (hg === 'shellcrown') { // little spiral shells and spikes of coral, a pearl at the front
      for (let k = 0; k < 5; k++) { const x0 = hx - hr * 0.8 + k * hr * 0.42, hh2 = (k % 2 ? 1.0 : 0.62) + (k === 2 ? 0.15 : 0); KT.poly([[x0 - 0.75 * u, hy - hr * 0.62], [x0 + 0.1 * u - 0.25 * u * (2 - k), hy - hr * (0.75 + hh2)], [x0 + 0.8 * u, hy - hr * 0.62]], k % 2 ? hc : sh(hc, -0.15), 0.6); P.px(x0 - 0.15 * u, hy - hr * (0.75 + hh2 * 0.4), sh(hc, 0.4)); }
      P.l(hx - hr * 0.95, hy - hr * 0.5, hx + hr * 0.85, hy - hr * 0.64, Math.max(1.5, 1.0 * u) + 0.8, OL(hc)); P.l(hx - hr * 0.95, hy - hr * 0.5, hx + hr * 0.85, hy - hr * 0.64, Math.max(1.5, 1.0 * u), sh(hc, -0.12)); P.e(hx + hr * 0.6, hy - hr * 0.62, 0.85 * u, 0.85 * u, '#6a6a86'); P.e(hx + hr * 0.6, hy - hr * 0.64, 0.7 * u, 0.7 * u, '#f4f0ff');
    }
    frontArm();
    A.part(g, 'weaponN', { z: 0.45, t: 1.6 }); if (wk === 'musket' && shoot && !un) { const fxm = handX + wdx * (T >= 3 ? 10.2 : 9.2) * u, fym = handY + wdy * 9.2 * u - 0.5 * u; P.e(fxm, fym, 1.1 * u, 0.9 * u, '#ffe8a0'); P.p([[fxm, fym - 0.5 * u], [fxm + 2.6 * u, fym], [fxm, fym + 0.5 * u]], '#ffb040'); } // the flash at the muzzle
    A.finish(c, { seed: h * 13 + ph * 3 + T * 101 + (s.seed || 0) + (atk || 0) * 7 + (shoot ? 29 : 0), noise: s.noise || 0.05, grad: 0.1 });
    { const g2 = c.getContext('2d'); // the shading pass dims the eye a touch: put back pure white and black wherever it still shows
      for (const [X, Y, k] of eyeAt) { const d = g2.getImageData(X, Y, 2 * k, 1).data, j = 4 * k;
        if (d[3] && d[j + 3] && d[0] > 190 && d[1] > 190 && d[2] > 190 && d[j] + d[j + 1] + d[j + 2] < 70) { g2.fillStyle = '#ffffff'; g2.fillRect(X, Y, k, k); g2.fillStyle = '#140c10'; g2.fillRect(X + k, Y, k, k); } } }
    if (orb) glowPx(c, orb[0], orb[1], orb[2] * 2.6, '#5ac8ff', shoot || atk ? 0.7 : 0.45);
    if (wk === 'musket' && shoot && !un) glowPx(c, handX + wdx * 9.2 * u, handY + wdy * 9.2 * u, 2.4 * u, '#ffb040', 0.6);
    if (s.tail && s.tail.glow) glowPx(c, cx - 2.4 * u, fy - 1.2 * u, 3 * u, s.tail.glow, 0.25);
    const topY = s.headgear === 'tricorn' ? hy - hr * 1.6 : hy - hr * 1.1;
    // where the body bends, for the ragdoll (js/ragdoll.js): relative to the feet anchor (a fish tail folds like a robe)
    const rl = (p) => [p[0] - cx, p[1] - fy], [jhB, jkB, jfB] = tail ? [] : LG.B.map(rl), [jhF, jkF, jfF] = tail ? [] : LG.F.map(rl);
    const joints = { neck: rl([(cx + hx) / 2, tTop + 0.2 * u]), pelvis: rl([cx, hipY]), head: rl([hx, hy]), hr, tw: tW * 0.55, aw: 0.95 * u * b, lw: 0.95 * u * b, robe: tail ? true : undefined,
      shF: rl(shN), elF: rl(elN), haF: rl(hand), shB: rl(shF), elB: rl(elF), haB: rl(back),
      hipF: tail ? null : jhF, knF: tail ? null : jkF, ftF: tail ? null : jfF, hipB: tail ? null : jhB, knB: tail ? null : jkB, ftB: tail ? null : jfB,
      wpn: wk && !un && !two ? { at: rl(hand), dir: [wdx, wdy], w: 0.7 * u } : undefined };
    return { c, ax: cx, ay: fy, h: fy - topY, face: { x: hx + hr * 0.2, y: hy, r: hr * 1.15 }, joints };
  }

  // ---------- specs per tier ----------
  const SKINS = ['#d8a070', '#c08860', '#a87050', '#e0b088'];
  const PIRATE = {
    pirate_deckhand: (T) => Object.assign({ h: 15.5, skin: SKINS[0], hair: '#3a2818', weapon: 'cutlass', seed: 3, stubble: true, pants: '#3a4a6a', headgear: 'bandana' },
      T === 1 ? { top: '#e8e0d0', stripes: '#c83a3a', chestV: true, pantsLen: 0.62, feet: 'bare', hatCol: '#c83a3a', belt: '#4a3020' }
      : T === 2 ? { top: '#e8e0d0', stripes: '#2a4a8a', vest: '#5a3a22', hatCol: '#2a4a8a', hatDots: '#f0ece0', earring: true, boots: '#3a2a1a', sash: '#a02a2a', pants: '#44486a' }
      : { top: '#e8e0d0', stripes: '#2a2a36', vest: '#4a2a48', vestBtn: GOLD, hatCol: '#1a1a22', hatSkull: true, earring: true, scar: true, sash: '#b8202a', pistol: true, boots: '#3a2a1c', cuff: '#54402c', pants: '#4a4258' }),
    pirate_musketeer: (T) => Object.assign({ h: 15.5, skin: SKINS[1], hair: '#5a3a20', weapon: 'musket', seed: 5, pants: '#6a5440', boots: '#4a3422' },
      T === 1 ? { top: '#7f8e62', headgear: 'cap', hatCol: '#a03a34', bandolier: LEATHER_D, stubble: true }
      : T === 2 ? { top: '#4e6a86', vest: '#4a3a30', headgear: 'tricorn', hatCol: '#443a34', hatK: 0.82, bandolier: LEATHER_D, horn: true, earring: true }
      : { top: '#e0d8c8', coat: '#3e5a3c', coatTrim: '#d0a858', headgear: 'tricorn', hatCol: '#3a3230', hatK: 0.9, hatTrim: '#c8a050', plume: '#e8e0d0', eyepatch: true, horn: true, bandolier: '#3a2418', cuff: '#4a3828', mustache: '#3a2418' }),
    pirate_bosun: (T) => Object.assign({ h: 18, build: 1.3, head: 1.1, skin: '#b8805a', hair: '#2a1a12', beard: '#3a2418', beardLen: 1.55, beardTop: 0.32, eyepatch: T >= 2, weapon: 'pole', grip: 'hookpole', poleHead: 'hook', hook: true, peg: true, seed: 7, armSkin: true, top: '#b8805a', pecs: true, pants: '#44486a', boots: '#4e3a26', tattoo: '#2a4a7a' },
      T === 1 ? { vest: '#3a4a5a', headgear: 'bandana', hatCol: '#b83a2a', belt: '#3a2a1a' }
      : T === 2 ? { vest: '#5a2a2a', headgear: 'bandana', hatCol: '#c8b890', chain: true, earring: true, sash: '#3a3a5a' }
      : { vest: '#4a2230', vestBtn: GOLD, headgear: 'bandana', hatCol: '#1a1414', hatSkull: true, chain: true, earring: true, beardBraid: GOLD, sash: '#6a1a1a', scar: true }),
    pirate_captain: (T) => Object.assign({ h: 17.5, build: 1.08, skin: SKINS[3], hair: '#1a1412', hairStyle: 'long', mustache: '#1a1412', weapon: 'cutlass', seed: 11, top: '#e8e0d0', jabot: '#f4f0e8', headgear: 'tricorn', boots: '#3a2c26', cuff: '#4a382c', pants: '#5a5064', belt: '#2e2218', buckle: GOLD },
      T === 1 ? { coat: '#9a3428', coatTrim: '#b89048', hatCol: '#3a3034', cuffs: '#5a1a16', parrot: { body: '#2a9a4a', wing: '#1e6a8a', tail: '#d8c030' } }
      : T === 2 ? { coat: '#a42026', coatTrim: GOLD, hatCol: '#342a30', hatTrim: GOLD, hatSkull: true, cuffs: '#6a1216', earring: true, parrot: { body: '#d83a2a', wing: '#2a6ad8', tail: '#2a6ad8' } }
      : { coat: '#7a1422', coatTrim: GOLD, hatCol: '#2c2430', hatTrim: GOLD, hatSkull: true, hatK: 1.08, plume: '#f4f0e8', plume2: '#c8202a', cuffs: GOLD, earring: true, scar: true, sash: '#1e1a40', parrot: { body: '#e8302a', wing: '#2a7ae8', tail: '#ffd23a' } }),
    merfolk_warrior: (T) => Object.assign({ h: 16.5, build: 1.05, skin: '#78c0b2', hair: '#2f7f62', hairStyle: 'flow', finEar: '#7ae0d0', gills: true, armSkin: true, top: '#78c0b2', pecs: true, armFin: '#5ac8b8', weapon: 'pole', poleHead: 'trident', belt: false, seed: 13, brow: '#1e3a30',
      tail: { col: '#2a7a8a', belly: '#9ad8c8', fin: '#7ae0d0' } },
      T === 1 ? { kelp: '#3a7a3a' }
      : T === 2 ? { kelp: '#2a6a3a', shell: '#e8b8a0', scaleArmor: '#3a8a9a', headgear: 'shellhelm', hatCol: '#e8c8b0', crest: '#7ae0d0', tail: { col: '#2a6a8a', belly: '#9ad8c8', fin: '#6ad0e0' } }
      : { kelp: '#1e5a3a', shell: '#f0d8a0', scaleArmor: '#2a80a4', scaleTrim: GOLD, headgear: 'shellhelm', hatCol: '#f0d8a0', crest: '#ffd23a', tail: { col: '#1e5a7a', belly: '#8ac8d8', fin: '#5ac0e8', edge: GOLD } }),
    merfolk_tidecaller: (T) => Object.assign({ h: 16.5, build: 0.92, skin: '#98d0d6', hair: '#4256a8', hairStyle: 'flow', finEar: '#c8a8ff', gills: true, armSkin: true, top: '#98d0d6', armFin: '#b8a0f0', weapon: 'staff', belt: false, seed: 17, brow: '#2a3050',
      tail: { col: '#5a4a9a', belly: '#b8a8e0', fin: '#c8a8ff' } },
      T === 1 ? { scaleArmor: '#4a6a9a', kelp: '#3a6a5a' }
      : T === 2 ? { scaleArmor: '#3a5a9a', scaleTrim: '#e8d8f8', kelp: '#2a5a5a', headgear: 'shellcrown', hatCol: '#f0c8d8', tail: { col: '#4a3a8a', belly: '#b0a0e0', fin: '#d0b0ff' } }
      : { scaleArmor: '#3c3c92', scaleTrim: '#a0f0ff', kelp: '#1e4a4a', headgear: 'shellcrown', hatCol: '#e8e0ff', shell: '#d8c8f8', tail: { col: '#403a92', belly: '#9a90d8', fin: '#a0e8ff', edge: '#a0f0ff', glow: '#5ac8ff' } }),
  };
  for (const id of Object.keys(PIRATE)) A.register(id, (p, t) => sailor(PIRATE[id](t), p), { shoot: id === 'pirate_musketeer' || id === 'merfolk_tidecaller' });

  // ---------- the kraken's tentacle: a segmented, sucker-lined limb rising over the rail ----------
  // pose: walk 0-3 (swaying, coiling), atk 1 (reared up high), atk 2 (slammed down ahead). The base is the ground point.
  const TCOL = [{ c: '#8a3050', u: '#e8a0b0', sp: '#5a1a34' }, { c: '#7a1e3a', u: '#e090a0', sp: '#4a0e22', barn: true }, { c: '#4a1e5a', u: '#c890d8', sp: '#2a0e3a', barn: true, lum: '#5af0ff' }];
  // Where the rails sit relative to an arm's ground point (js/sea.js layout): a near arm stands 11 px below the near
  // rail's cap with the waterline 6 px under it; a far arm touches the deck at the foot of the far bulwark, whose cap is
  // 19 px up. Arms are as thick as the kraken's own (TW: base thickness by tier), tapering to a fine curling tip.
  // (RAILS in battlefield px; the sprite is painted in art px, G.SCALE (K) battlefield px each, so they're divided by K)
  const RAILS = { near: { cap: 11 / K, water: 6 / K }, far: { cap: 19 / K } }, TW = [9, 10.8, 12.6], drapeX = (w0) => -(w0 * 0.62 + 9);
  const capYa = (w0) => -RAILS.far.cap - w0 * 0.5 + 1.2 / K, clampT = (t) => Math.max(1, Math.min(3, t || 1));
  // js/sea.js joins the arm the kraken trails through the water to the far end of a far arm's stretch over the cap (battlefield px)
  G.Sea = Object.assign(G.Sea || {}, { ARM: { width: (tier) => TW[clampT(tier) - 1] * K, capY: (tier) => capYa(TW[clampT(tier) - 1]) * K, backX: (tier) => drapeX(TW[clampT(tier) - 1]) * K } });
  function tentacle(pose, tier, low) { // low: a far-rail arm: it comes over the far rail, hangs down the bulwark, then arches forward over the deck
    const T = tier, C = TCOL[T - 1], k = [1, 1.13, 1.27][T - 1], ph = pose.walk || 0, atk = pose.atk || 0, w0 = TW[T - 1];
    const s0 = Math.sin(ph * PI / 2), N = 26;
    // ---- the free end: a heading that turns more and more toward the tip (a curl), with a travelling sway while idle ----
    const a0 = low ? (atk === 1 ? -PI / 2 - 0.15 : atk === 2 ? -PI / 2 + 0.25 : -PI / 2 + 0.12 + s0 * 0.08) : atk === 1 ? -PI / 2 - 0.3 : atk === 2 ? -PI / 2 + 0.2 : -PI / 2 - 0.06 + s0 * 0.09;
    const head = (t) => low ? (atk === 1 ? a0 + 2.0 * t * t : atk === 2 ? a0 + 3.1 * Math.pow(t, 1.1) : a0 + 2.6 * Math.pow(t, 1.6) + Math.sin(t * 4.2 + ph * 1.6) * 0.22 * t)
      : atk === 1 ? a0 + 2.3 * t * t * t : atk === 2 ? a0 + 2.9 * Math.pow(t, 1.25) : a0 + 3.4 * t * t * t + Math.sin(t * 4.2 + ph * 1.6) * 0.26 * t;
    const Lf = (low ? 44 : 54) * k * (atk === 1 ? 1.06 : 1);
    const R0 = low ? RAILS.far : RAILS.near;
    // ---- one continuous limb: the root (how it reaches its ground point from the sea), then the free end ----
    const path = []; // [x, y, width] in local coords (ground point at 0,0)
    let fx0, fy0;
    if (low) { // lying over the cap (its far end runs on out of sight behind the rail), down the bulwark's inner face, a U-turn on the planks, then up
      const yc = capYa(w0), xd = drapeX(w0), r = w0 * 0.45; // up from the sea out of sight behind the bulwark: only its back shows, rounded over the cap
      for (let y = yc; y <= -r; y += 1) path.push([xd + Math.sin((y - yc) * 0.25) * 0.4, y, w0 * (1.02 - (y - yc) / 90)]); // down the inner face
      for (let i = 1; i <= 8; i++) { const a = PI - i / 8 * PI; path.push([xd / 2 + Math.cos(a) * r, -r + Math.sin(a) * r, w0 * 0.97]); } // round the bottom, on the planks
      fx0 = 0; fy0 = -r;
    } else { // up out of the water, climbing the outside of the hull to the rail's cap
      for (let y = R0.water + 3; y > -R0.cap; y -= 1) { const t = (R0.water + 3 - y) / (R0.water + 3 + R0.cap); path.push([0.6 - t * 1.2 + Math.sin(t * PI) * 0.8, y, w0 * (1.08 - t * 0.08)]); }
      fx0 = -0.6; fy0 = -R0.cap;
    }
    const nRoot = path.length;
    const wf = (t) => w0 * (low ? 0.97 : 1) * (0.19 + 0.81 * Math.pow(1 - t, 1.15)); // thick at the base, a fine tip
    const free = [[fx0, fy0]]; { let x = fx0, y = fy0; for (let i = 1; i <= N; i++) { const a = head((i - 0.5) / N); x += Math.cos(a) * Lf / N; y += Math.sin(a) * Lf / N; free.push([x, y]); } }
    free.forEach((q, i) => path.push([q[0], q[1], wf(i / N)]));
    // ---- canvas sized to the whole arm ----
    const pad = 3, x0 = Math.min(...path.map((p) => p[0] - p[2] / 2)) - pad, x1 = Math.max(...path.map((p) => p[0] + p[2] / 2)) + pad;
    const y0 = Math.min(...path.map((p) => p[1] - p[2] / 2)) - pad, y1 = Math.max(...path.map((p) => p[1] + p[2] / 2)) + pad;
    const W = x1 - x0, Hh = y1 - y0, [c, g, P] = cv(W, Hh), ox = -x0, oy = -y0;
    const R = A.rng(41 + T * 7 + ph + atk * 3);
    // painted as one wet limb: contour, shadow, body and a lit back; the pale underside rolls into view along the free end,
    // lined with a double row of cupped suckers (the root's press against the hull)
    const KT = G.Sculpt.kit(g), px = 1 / K, n = path.length - 1, Q = path.map(([x, y]) => [x + ox, y + oy]), wd = (i) => path[i][2];
    const nrm = (i) => { const [xa, ya] = Q[Math.max(0, i - 1)], [xb2, yb] = Q[Math.min(n, i + 1)], d = Math.hypot(xb2 - xa, yb - ya) || 1; return [-(yb - ya) / d, (xb2 - xa) / d]; };
    const band = (off, f, col, add = 0) => { for (let i = 0; i < n; i++) { const [ax, ay] = nrm(i), [bx, by] = nrm(i + 1), r = wd(i) / 2, r2 = wd(i + 1) / 2; KT.cap(Q[i][0] + ax * r * off, Q[i][1] + ay * r * off, Q[i + 1][0] + bx * r2 * off, Q[i + 1][1] + by * r2 * off, r * f + add, r2 * f + add, col); } };
    band(0, 1, C.sp, 0.35); band(0, 1, sh(C.c, -0.42)); band(-0.12, 0.84, sh(C.c, -0.12)); band(-0.26, 0.62, C.c); band(-0.44, 0.34, sh(C.c, 0.16)); band(-0.6, 0.13, sh(C.c, 0.42));
    for (let i = 2; i < n - 1; i += 2) { const [nx, ny] = nrm(i), [tx, ty] = [ny, -nx], r = wd(i) / 2, [x, y] = Q[i]; if (r > 1.2) KT.curve(x - nx * r * 0.96, y - ny * r * 0.96, x - nx * r * 0.2 - tx * r * 0.24, y - ny * r * 0.2 - ty * r * 0.24, x + nx * r * 0.42, y + ny * r * 0.42, px, sh(C.c, -0.36)); } // creases round the muscle
    { const roll = (i) => Math.min(1, Math.max(0, (i - nRoot + 6) / 6)); // the underside widens into view as the arm leaves the rail
      for (const [a0, b0, col, d] of [[0.3, 0.99, sh(C.u, -0.4), 0], [0.38, 0.97, sh(C.u, -0.12), 0], [0.44, 0.76, sh(C.u, 0.08), 0]]) for (let i = 0; i < n; i++) { const [ax, ay] = nrm(i), [bx, by] = nrm(i + 1), r = wd(i) / 2, r2 = wd(i + 1) / 2, s1 = a0 + (1 - roll(i)) * (0.74 - a0 * 0.4), s2 = a0 + (1 - roll(i + 1)) * (0.74 - a0 * 0.4), e = b0; if (s1 < e) P.p([[Q[i][0] + ax * r * s1, Q[i][1] + ay * r * s1], [Q[i][0] + ax * r * e, Q[i][1] + ay * r * e], [Q[i + 1][0] + bx * r2 * e, Q[i + 1][1] + by * r2 * e], [Q[i + 1][0] + bx * r2 * Math.min(e, s2), Q[i + 1][1] + by * r2 * Math.min(e, s2)]], col); void d; } }
    { let acc = 0, side = 0; for (let i = nRoot + 1; i < n - 1; i++) { acc += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); const r = wd(i) / 2, sr = Math.max(0.7, r * 0.34); if (acc < sr * 1.7) continue; acc = 0; side ^= 1; // the suckers: a dark socket, a pale cup, a hollow
        const [nx, ny] = nrm(i), o = side ? 0.92 : 0.56, x = Q[i][0] + nx * r * o, y = Q[i][1] + ny * r * o; P.e(x + 0.12, y + 0.16, sr + px * 0.8, sr + px * 0.8, sh(C.u, -0.55)); P.e(x, y, sr, sr, sh(C.u, 0.3)); if (sr > 0.95) { P.e(x + 0.1, y + 0.1, sr * 0.52, sr * 0.52, sh(C.u, -0.5)); P.px(x - sr * 0.55, y - sr * 0.55, '#ffffff'); }
        if (T >= 3 && side && r > 1.6) { P.l(x + nx * sr * 0.4, y + ny * sr * 0.4, x + nx * (sr + 1.5), y + ny * (sr + 1.5) + 0.4, 0.9, '#e8e4ec'); } } } // hooked suckers
    for (let i = 1; i < n; i++) if (R() < 0.7) { const [nx, ny] = nrm(i), r = wd(i) / 2, [x, y] = Q[i], q = 0.05 + R() * 0.75, s2 = 0.35 + R() * r * 0.16; P.e(x - nx * r * q, y - ny * r * q, s2, s2 * 0.8, q > 0.45 ? sh(C.c, 0.3) : sh(C.c, -0.3)); } // mottled hide
    for (let i = 4; i < n - 2; i += 6) { const [nx, ny] = nrm(i), [mx, my] = nrm(i + 2), r = wd(i) / 2, r2 = wd(i + 2) / 2; P.l(Q[i][0] - nx * r * 0.62, Q[i][1] - ny * r * 0.62, Q[i + 2][0] - mx * r2 * 0.62, Q[i + 2][1] - my * r2 * 0.62, px * 1.3, '#ffe8f0'); } // wet sheen
    if (C.barn) for (const [i, q, z] of [[2, 0.5, 1.2], [4, 0.2, 0.9], [7, 0.62, 1], [nRoot + 2, 0.45, 1.2], [nRoot + 4, 0.7, 0.8]]) { const [nx, ny] = nrm(i), r = wd(i) / 2, x = Q[i][0] - nx * r * q, y = Q[i][1] - ny * r * q; P.e(x, y, z + 0.3, z * 0.85 + 0.3, '#4a443a'); P.e(x - 0.1, y - 0.1, z, z * 0.8, '#d4ccba'); P.e(x, y, z * 0.4, z * 0.34, '#4a443a'); }
    const F = { Q: Q.slice(nRoot), nrm: (i) => nrm(nRoot + i) };
    A.finish(c, { seed: 300 + T * 17 + ph * 5 + atk * 11 + (low ? 3 : 0), noise: 0.07, outline: '#1a0814' });
    if (C.lum) for (let i = 4; i < N; i += 4) { const [nx, ny] = F.nrm(i), r = wf(i / N) / 2, [px, py] = F.Q[i]; glow(c, px - nx * r * 0.3, py - ny * r * 0.3, 1.8, C.lum, 0.55); }
    const top = Math.min(...free.map((p, i) => p[1] - wf(i / N) / 2)), tip = free[N];
    // the arm's spine from where it comes out of the water (or over the rail) to the tip, relative to the anchor: the
    // ragdoll keeps the root where it is and lets the rest flop down (js/ragdoll.js)
    const spine = Q.map((q, i) => [(q[0] - ox) * K, (q[1] - oy) * K, wd(Math.min(i, Q.length - 1)) / 2 * K]);
    return { c, ax: ox * K, ay: oy * K, h: -top * K, face: { x: (tip[0] + ox) * K, y: (tip[1] + oy) * K, r: 4 * K }, spine };
  }
  function glow(c, x, y, r, col, a) { glowPx(c, x * K, y * K, r * K, col, a); }
  A.register('kraken_tentacle', (p, t) => tentacle(p, t));
  A.register('kraken_tentacle_low', (p, t) => tentacle(p, t, true));

  // ---------- the dragon turtle: a spiked shell the size of a cottage, flippers, and a dragon's head ----------
  // pose: walk 0-3 (heaving forward on its flippers), atk 1 (head drawn back, jaws parting), atk 2 (lunging bite / breath)
  const DT = [
    { skin: '#3a7a6a', belly: '#b8c890', shell: '#3a6a4e', rim: '#a08a4a', spike: '#e8dcc0', eye: '#ffd23a', horn: '#d8ccb0' },
    { skin: '#2e6a72', belly: '#a8c0a0', shell: '#2e5468', rim: '#8a9a7a', spike: '#f0e4c8', eye: '#ffe060', horn: '#e0d4b8', barn: true },
    { skin: '#24505a', belly: '#9ab89a', shell: '#263e4e', rim: '#c8a050', spike: '#fff0d0', eye: '#a0ffe0', horn: '#f0e0b0', barn: true, coral: true, lum: '#5af0d0' },
  ];
  function dturtle(pose, tier) {
    const T = tier, C = DT[T - 1], k = [0.9, 1.03, 1.18][T - 1] * G.artScale('dragon_turtle', T), ph = pose.walk || 0, atk = pose.atk || 0;
    const W = 142 * k, Hh = 70 * k, [c, g] = cv(W, Hh), P = G.Sculpt.kit(g), px = 1 / K;
    const s0 = atk ? 0 : Math.sin(ph * PI / 2), c0 = atk ? 0.5 : Math.abs(Math.cos(ph * PI / 2)), fy = Hh - 3;
    const GA = G.Gait && G.Gait.four(pose, { k: k * K, A: 6.4, up: 3.6, leg: 22, cad: 0.9, dMin: 0.55, gait: 'walk', bob: 1.8, hn: -21, hf: -19, fn: 36, ff: 34, L: 13, fc: 2.6, z: 6, kind: 'web' }), cx = 60 * k + (atk === 2 ? 2 * k : 0), heave = (atk === 1 ? -0.8 : atk === 2 ? 0.8 : GA ? 0.9 - GA.bob : c0 * 1.2 - 0.6) * k; // the shell rises as the legs push
    const X = (x) => cx + x * k, Y = (y) => fy - heave - y * k, F = (y) => fy - y * k, pt = (x, y) => [X(x), Y(y)];
    const skin = C.skin, OL = (col) => sh(col, -0.64), mixP = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const poly = (pp, col, q = 0) => P.poly(pp, col, q);
    // a limb, neck or tail as one smooth tube: contour, shadow, base and a lit back laid along the whole length (no beads)
    const tube = (pts, rs, col, q = 0.7) => { const run = (kr, off, cl, add = 0) => { for (let i = 0; i < pts.length - 1; i++) { const r1 = rs[i], r2 = rs[i + 1]; P.cap(pts[i][0] - r1 * off, pts[i][1] - r1 * off * 1.1, pts[i + 1][0] - r2 * off, pts[i + 1][1] - r2 * off * 1.1, r1 * kr + add, r2 * kr + add, cl); } };
      if (q) run(1, 0, OL(col), q); run(1, 0, sh(col, -0.34)); run(0.78, 0.16, col); run(0.3, 0.46, sh(col, 0.2)); };
    const bez = (a, b, d, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n; o.push([a[0] * (1 - t) * (1 - t) + 2 * b[0] * t * (1 - t) + d[0] * t * t, a[1] * (1 - t) * (1 - t) + 2 * b[1] * t * (1 - t) + d[1] * t * t]); } return o; };
    // hide: limbs, tail and neck are painted as one smooth body, no contour between the masses (flesh(), js/units/dragons.js)
    const flesh = (parts, opt) => { const F = G.DRAGON_ART.flesh(g, new Set(), K); F.t = parts.map(([pts, rs, o]) => F.tube('t', pts.map((p, i) => [p[0], p[1], rs[i]]), o)); F.build().light(Object.assign({ tex: 0.9, step: 4.4, th: [-0.1, 0.2, 0.5, 0.86], at: [cx, fy] }, opt)); return F; };
    const c32 = (cc) => { const p = A.hex(cc); return (0xff000000 | (p[2] << 16) | (p[1] << 8) | p[0]) >>> 0; };
    // ---- a leg: a heavy scaled forearm bent at the elbow, ending in a broad webbed paddle with claws. phs: where it is in the stride
    const limb = (x, y, reach, back, phs, col, size, q) => { const Fg = GA && (back ? (q ? GA.hn : GA.hf) : q ? GA.fn : GA.ff), st = Fg ? Fg.x : atk ? (back ? -1.2 : atk === 2 ? 3 : -1) : phs * 4.2, lift = Fg ? -Fg.y : atk ? 0 : Math.max(0, Math.cos(ph * PI / 2 + (phs === s0 ? 0 : PI))) * 0.9;
      const sh0 = [X(x), Y(y)], wr = [X(x + reach + st), F(3.4 * size + lift)], el = [X(x + reach * 0.42 + st * 0.45 + (back ? -3.4 : 2.6) * size), F(8.6 * size + lift * 0.6)];
      const d = back ? 0.86 : 1, wx = wr[0], wy = wr[1]; // the paddle: a web between four toes, each with a claw
      const toes = [[6.6 * d, 3.1], [8.4 * d, 1.9], [8.6 * d, 0.7], [6.6 * d, -0.1]].map(([a, b]) => [wx + a * size * k, F(b * size + lift)]);
      poly([[wx - 1.6 * size * k, wy - 1.6 * size * k], [wx + 1.6 * size * k, wy - 2.6 * size * k], ...toes, [wx - 1.8 * size * k, F(-0.1 + lift)], [wx - 3.4 * size * k, F(1.4 * size + lift)]], sh(col, -0.16), q * 0.9);
      const fl = flesh([[[sh0, mixP(sh0, el, 0.55), el, mixP(el, wr, 0.55), wr, [wx + 2.6 * size * k, wy + 0.9 * size * k]], [6.2, 5.4, 4.3, 3.5, 2.9, 1.7].map((r) => r * size * k)]], { col });
      fl.stamp((i) => fl.D[i] < 0); // (shoulder to wrist in one, running out over the web of the foot)
      for (let i = 0; i < 4; i++) { const [tx, ty] = toes[i]; P.l(wx + 2.2 * size * k, wy + (i - 0.6) * 0.7 * k, tx - 0.5 * k, ty, 1.5 * size * k, i < 2 ? sh(col, 0.06) : col); P.p([[tx - 0.5 * k, ty - 0.8 * size * k], [tx + 2.3 * size * k, ty + 0.5 * size * k], [tx - 0.4 * k, ty + 0.7 * size * k]], i < 3 ? '#efe4c6' : '#c8bc9c'); }
    };
    // ---- far side, in shadow
    A.part(g, 'legF', { z: -0.7 }); limb(-17, 11.5, -5.5, true, -s0, sh(skin, -0.34), 0.88, 0); limb(24, 12.5, 6.5, false, -s0, sh(skin, -0.34), 0.94, 0);
    // ---- the tail: thick, ringed and ridged, ending in a fin
    A.part(g, 'tail', { zs: 1 }); { const tw = s0 * 1.6, tp = bez(pt(-24, 12), pt(-40, 8 + tw * 0.4), pt(-49, 13 + tw), 9), tr = tp.map((_, i) => (6.2 - 4.9 * Math.pow(i / 9, 0.8)) * k), [ex, ey] = tp[9];
      poly([[ex + 2.5 * k, ey - 1 * k], [ex - 1.4 * k, ey - 6.6 * k], [ex - 3.6 * k, ey - 3 * k], [ex - 6.2 * k, ey - 3.2 * k], [ex - 4.4 * k, ey + 0.4 * k], [ex - 4.6 * k, ey + 3.4 * k], [ex + 1.6 * k, ey + 1.8 * k]], sh(C.rim, -0.12), 0.7); for (const [a, b] of [[-1.2, -5.6], [-5.2, -2.8], [-3.9, 2.6]]) P.l(ex + 1.4 * k, ey, ex + a * k, ey + b * k, px * 1.2, sh(C.rim, 0.28));
      for (let i = 1; i < 8; i++) { const [x, y] = tp[i], r = tr[i], hgt = (4.6 - i * 0.35) * k; P.p([[x + 1.8 * k, y - r * 0.7], [x - 1.7 * k, y - r - hgt], [x - 2.2 * k, y - r * 0.7]], OL(C.spike)); P.p([[x + 1.4 * k, y - r * 0.7], [x - 1.4 * k, y - r - hgt + 0.9 * k], [x - 1.7 * k, y - r * 0.7]], i % 2 ? C.spike : sh(C.spike, -0.12)); }
      const ft = flesh([[tp.slice().reverse(), tr.slice().reverse()]], { col: skin, belly: C.belly, vb: () => 0.42, seam: 4.6 * k, cut: 0.9, rings: () => 1.2 }); ft.stamp((i) => ft.D[i] < 0); }
    // ---- the neck: a thick S out of the shell's mouth. The head is drawn back (atk 1), lunging (atk 2) or swaying with the stride
    const hd = atk === 1 ? pt(36, 37) : atk === 2 ? [X(50), F(22)] : pt(43 + s0 * 1.2, 27 + c0), ha = atk === 1 ? -0.3 : atk === 2 ? 0.12 : 0.02 + s0 * 0.03, jw = atk === 1 ? 0.3 : atk === 2 ? 0.62 : 0.03;
    A.part(g, 'neck', { zs: 1 }); const np = bez(pt(20, 15), atk === 1 ? pt(41, 17) : atk === 2 ? [X(35), F(14.5)] : pt(37, 14.5), [hd[0] - 2 * k, hd[1] + 1.5 * k], 10), nr = np.map((_, i) => (9 - 3.4 * (i / 10)) * k);
    const nn = (i) => { const a = np[Math.max(0, i - 1)], b = np[Math.min(10, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / L, -(b[0] - a[0]) / L]; }; // toward the neck's back
    { const tips = []; for (let i = 2; i <= 10; i++) { const [nx, ny] = nn(i), r = nr[i], hgt = (i % 2 ? 2.2 : 5.2 - Math.abs(i - 6) * 0.35) * k; tips.push([np[i][0] + nx * (r + hgt) - 1.6 * k, np[i][1] + ny * (r + hgt)]); } // a webbed crest down the nape
      poly([...tips, [np[10][0], np[10][1]], [np[5][0], np[5][1]], [np[2][0], np[2][1]]], sh(C.rim, -0.1), 0.7); for (let i = 2; i <= 10; i += 2) P.l(np[i][0], np[i][1], tips[i - 2][0], tips[i - 2][1], px * 1.4, sh(C.rim, 0.32)); }
    const hk = k * 1.35, [hx, hy] = hd, ch = Math.cos(ha), shh = Math.sin(ha), R2 = (p, q) => [hx + (p * ch - q * shh) * hk, hy + (p * shh + q * ch) * hk];
    // the neck, its throat plates, the back of the skull and the hinge of the jaw, all one
    const nf = flesh([[np, nr], [[R2(-2.6, -0.8), R2(0.6, -2.1), R2(4.4, -1.4)], [3.7 * hk, 4.3 * hk, 3.1 * hk], { k: 1.4 }], [[R2(-2.6, 1.6), R2(1, 1.9 + jw * 1.2), R2(4, 2.4 + jw * 3.4)], [2 * hk, 2.2 * hk, 1.7 * hk], { k: 1.6 }]], { col: skin, belly: C.belly, vb: () => 0.26, seam: 3.7 * k, cut: 0.9 });
    const onNeck = (i, e) => { const j = nf.idx(nf.t[0], i); return j >= 0 && nf.t[0].sd[j] < 1.5 && nf.t[0].S[j] < nf.t[0].L - e; };
    nf.stamp((i) => nf.D[i] < 0 && onNeck(i, 1.5 * hk));
    // ---- near hind leg, then the shell over it all
    A.part(g, 'legN', { z: 0.7 }); limb(-20, 11, -5, true, s0, sh(skin, -0.12), 0.96, 0.7); limb(25, 11.5, 7.4, false, s0, skin, 1.12, 0.7); // (both come out from under the rim of the shell)
    A.part(g, 'body', { zs: 1.2 });
    { const b0 = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * PI; b0.push([X(-Math.cos(a) * 30), Y(10.5 - Math.sin(a) * 6)]); } poly(b0, sh(C.belly, -0.34), 0.7); for (let i = 1; i < 7; i++) P.l(X(-30 + i * 8.6), Y(11), X(-28.5 + i * 8.2), Y(6), px * 1.2, sh(C.belly, -0.55)); // the plastron, in the shell's shadow
      P.er(X(0), Y(11.5), 31 * k, 2.8 * k, 0, sh(C.shell, -0.72)); }
    // the carapace as a real dome: u runs tail to head, v from the rim (0) to the keel (1)
    const hU = (u) => 27.5 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.5)), 0.56), rimY = (u) => 14.6 - 2.6 * (1 - u * u) + (u > 0 ? u * u * 1.6 : 0), S = (u, v) => [X(34 * u - 2.4 * v), Y(rimY(u) + hU(u) * v)];
    const edge = (uv, n = 4) => { const o = []; for (let i = 0; i < uv.length; i++) { const [a, b] = uv[i], [d, e] = uv[(i + 1) % uv.length]; for (let j = 0; j < n; j++) o.push(S(a + (d - a) * j / n, b + (e - b) * j / n)); } return o; };
    { const o = []; for (let i = 0; i <= 24; i++) o.push(S(-1 + i / 12, 1)); for (let i = 24; i >= 0; i--) o.push(S(-1 + i / 12, 0)); poly(o, sh(C.shell, -0.56), 0.8); }
    const plate = (uv) => { let mu = 0, mv = 0; for (const [a, b] of uv) { mu += a / uv.length; mv += b / uv.length; } const f = -0.3 + 0.5 * mv - 0.2 * mu, ins = (q, du = 0, dv = 0) => edge(uv.map(([a, b]) => [mu + (a - mu) * q + du, mv + (b - mv) * q + dv])), tone = (d) => sh(C.shell, Math.max(-0.6, Math.min(0.6, f + d)));
      P.p(ins(0.93), tone(-0.12)); P.p(ins(0.84, -0.012, 0.03), tone(0.02)); P.p(ins(0.62, -0.012, 0.03), tone(-0.1)); P.p(ins(0.55, -0.016, 0.04), tone(0.12)); P.p(ins(0.3, -0.02, 0.05), tone(0.28)); // growth rings, climbing to a boss
      const e = ins(0.9), n = e.length; for (let i = 0; i < n; i++) { const a = e[i], b = e[(i + 1) % n]; if (b[0] - a[0] > Math.abs(b[1] - a[1]) * 0.4 && a[1] < S(mu, mv)[1]) P.l(a[0], a[1], b[0], b[1], px * 1.1, tone(0.36)); } // the lit upper lip
      return [S(mu, mv), f]; };
    const uv = [-0.965, -0.64, -0.22, 0.22, 0.64, 0.965], uc = [-0.965, -0.43, 0, 0.43, 0.965], cen = [];
    for (let i = 0; i < 4; i++) cen.push(plate([[uc[i], 0.14], [uc[i], i ? 0.58 : 0.7], [uv[i + 1], 0.74], [uc[i + 1], i < 3 ? 0.58 : 0.7], [uc[i + 1], 0.14]]));
    for (let i = 0; i < 5; i++) plate(i === 0 || i === 4 ? [[uv[i], 0.76], [uv[i], 0.99], [uv[i + 1], 0.99], [uv[i + 1], 0.77]] : [[uv[i], 0.77], [uv[i], 0.99], [uv[i + 1], 0.99], [uv[i + 1], 0.77], [uc[i], 0.62]]);
    // moss and weed grown into the grooves, cracks of light on the elder
    if (C.lum) for (const [a, b, d, e] of [[-0.43, 0.5, -0.22, 0.72], [0, 0.18, 0, 0.56], [0.43, 0.24, 0.43, 0.56], [0.22, 0.76, 0.43, 0.6]]) { const p1 = S(a, b), p2 = S(d, e); P.l(p1[0], p1[1], p2[0], p2[1], px * 1.2, sh(C.lum, -0.2)); }
    else for (const [a, b] of [[-0.44, 0.2], [-0.42, 0.52], [0.01, 0.24], [0.44, 0.22], [0.22, 0.75], [-0.22, 0.75]]) { const [x, y] = S(a, b); P.e(x, y, 1.7 * k, 0.9 * k, '#5a7a3a'); P.px(x - 0.5 * k, y - 0.4 * k, '#8aa85a'); }
    // the rim: overlapping marginal plates, their back corners jutting out like a saw
    { const n = 11, O = (u, d) => [X(36.6 * u - (u < 0 ? 0 : 0)), Y(rimY(u) - d)]; for (let i = n - 1; i >= 0; i--) { const u0 = -1 + 2 * i / n, u1 = -1 + 2 * (i + 1) / n, f = -0.02 - 0.16 * (u0 + u1) / 2 + (i % 2 ? 0.04 : -0.06), pp = [S(u0, 0.16), S((u0 + u1) / 2, 0.17), S(u1, 0.16), O(u1, 2.2), O((u0 + u1) / 2, 3.6), O(u0 - 0.035, 4.6)];
        poly(pp, sh(C.rim, f - 0.3), 0.55); P.p(pp.map(([x, y]) => [x - 0.25 * k, y - 0.55 * k]).map((q, j) => mixP(q, S((u0 + u1) / 2, 0.02), j > 2 ? 0.16 : 0.1)), sh(C.rim, f)); const a = S(u0 + 0.03, 0.12), b = S(u1 - 0.02, 0.12); P.l(a[0], a[1], b[0], b[1], px * 1.1, sh(C.rim, f + 0.32)); } }
    // spikes: horn, broad at the root, a lit and a shaded side, curving back; the great ones along the keel, small ones on the bosses
    const spike = (x, y, hgt, w, lean, q = 0.6) => { const tip = [x + lean * k, y - hgt * k], L = [x - w * k, y + 0.8 * k], Rr = [x + w * k, y + 0.8 * k];
      P.er(x, y + 0.6 * k, w * 1.35 * k, w * 0.6 * k, 0, sh(C.shell, -0.5)); g.lineJoin = 'round'; for (const [cl, i0, i1, st] of [[OL(C.spike), 0, 1, q], [sh(C.spike, -0.32), 0, 1, 0], [C.spike, 0, 0.62, 0], [sh(C.spike, 0.3), 0.06, 0.26, 0]]) { const a = mixP(L, Rr, i0), b = mixP(L, Rr, i1); g.fillStyle = cl; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(a[0] + lean * 0.1 * k, y - hgt * 0.55 * k, tip[0], tip[1]); g.quadraticCurveTo(b[0] + lean * 0.35 * k, y - hgt * 0.4 * k, b[0], b[1]); g.closePath(); g.fill(); if (st) { g.strokeStyle = cl; g.lineWidth = st * 2; g.stroke(); } }
      for (let i = 1; i < 3; i++) P.l(x - w * (1 - i * 0.28) * k + lean * i * 0.16 * k, y - hgt * i * 0.2 * k, x + w * (0.8 - i * 0.26) * k + lean * i * 0.2 * k, y - hgt * i * 0.2 * k + 0.3 * k, px, sh(C.spike, -0.24)); };
    A.part(g, 'spine', { t: 2 }); const keel = T >= 3 ? [[-0.8, 5.5], [-0.48, 8.5], [-0.14, 11], [0.2, 10], [0.5, 7.5], [0.78, 5]] : T >= 2 ? [[-0.72, 5], [-0.36, 8], [0.02, 9.5], [0.38, 7.5], [0.7, 5]] : [[-0.6, 5], [-0.2, 7.6], [0.2, 7.6], [0.58, 5]];
    for (const [a, hgt] of keel) { const [x, y] = S(a, 0.95); spike(x, y, hgt, 2.3 + hgt * 0.09, -2.4 - hgt * 0.12); }
    A.part(g, 'body', { zs: 1.2 }); cen.forEach(([[x, y]], i) => spike(x, y - 0.6 * k, (T >= 2 ? 4.4 : 3.4) + (i === 1 || i === 2 ? 1 : 0), 1.9, -1.8, 0.5));
    if (C.barn) for (const [a, b, r] of [[-0.78, 0.3, 1.5], [-0.7, 0.2, 1.1], [0.62, 0.26, 1.4], [0.2, 0.3, 1.2], [-0.16, 0.26, 1.2], [-0.1, 0.2, 0.9]]) { const [x, y] = S(a, b); P.e(x, y, (r + 0.35) * k, (r * 0.85 + 0.35) * k, '#4a463e'); P.e(x - 0.15 * k, y - 0.15 * k, r * k, r * 0.8 * k, '#d8d0be'); P.e(x, y, r * 0.42 * k, r * 0.34 * k, '#4a443a'); }
    if (C.coral) for (const [a, b, q] of [[-0.8, 0.62, -1], [0.74, 0.66, 1]]) { const [x, y] = S(a, b); A.part(g, 'flat', { z: 0.5, t: 2.4 * k }); // a branching coral grown out of the shell
      for (const [w, cl] of [[1.0, '#5a1428'], [0, '#e0586c']]) for (const [x1, y1, x2, y2, r] of [[0, 1, 0.8, -3.6, 1.9], [0.8, -3.6, 0.2, -8.6, 1.5], [0.6, -2.2, 3.6, -4.2, 1.3], [3.6, -4.2, 4.2, -7, 1.1], [0.6, -4.6, -2.4, -6.4, 1.2], [-2.4, -6.4, -2.6, -8.6, 1]]) P.l(x + x1 * q * k, y + y1 * k, x + x2 * q * k, y + y2 * k, (r + w) * k, cl);
      for (const [dx, dy] of [[0.2, -8.6], [4.2, -7], [-2.6, -8.6]]) P.e(x + dx * q * k, y + dy * k, 0.8 * k, 0.8 * k, '#ffc4cc'); A.part(g, 'body', { zs: 1.2 }); }
    for (const [a, len] of [[-0.56, 7], [-0.2, 5], [0.3, 6.4], [0.62, 5]]) { const [x, y] = [X(36 * a), Y(rimY(a) - 2)]; P.curve(x, y, x - 1.6 * k, y + len * 0.5 * k, x - (0.4 - s0 * 1.2) * k, y + len * k, 1.7 * k, '#24481f'); P.curve(x - 0.2 * k, y, x - 1.8 * k, y + len * 0.5 * k, x - (0.6 - s0 * 1.2) * k, y + len * 0.92 * k, 0.8 * k, '#5a9a3e'); } // weed trailing off the rim
    // ---- the head, in front of the shell: a long horned skull with a hooked beak. (p, q): forward and down from its root
    const cj = Math.cos(jw), sj = Math.sin(jw), J = (p, q) => { const a = p + 1.5, b = q - 1; return R2(a * cj - b * sj - 1.5, a * sj + b * cj + 1); };
    const hp = (pp, col, q = 0, M = R2) => poly(pp.map(([a, b]) => M(a, b)), col, q), hl = (a, b, d, e, w, col, M = R2) => { const p1 = M(a, b), p2 = M(d, e); P.l(p1[0], p1[1], p2[0], p2[1], w, col); };
    const horn = (pp, r0, col) => { const o = bez(R2(...pp[0]), R2(...pp[1]), R2(...pp[2]), 8); tube(o, o.map((_, i) => Math.max(0.3 * hk, r0 * hk * (1 - i / 8.6))), col, 0.6); for (let i = 1; i < 6; i++) { const r = r0 * hk * (1 - i / 8.6); P.l(o[i][0] - 0.2 * k, o[i][1] - r * 0.9, o[i][0] + 0.5 * k, o[i][1] + r * 0.9, px, sh(col, -0.34)); } };
    A.part(g, 'horn', { z: 0.4 }); if (T >= 2) horn([[-3.6, -1.6], [-7.6, -2], [-10.6, -5.2]], 1.25, sh(C.horn, -0.14));
    A.part(g, 'ear', { z: 0, zp: 3.4 * hk * K, t: 0.8, out: 0.7, root: R2(-2.5, 0) }); { const w = [[-2, -3], [-7.8, -4.2], [-7, -1.8], [-10, -0.4], [-7.6, 1.2], [-8.4, 4.4], [-4.8, 3.6], [-2, 4]]; hp(w, sh(C.rim, -0.16), 0.6); for (const [a, b] of [[-7.4, -3.9], [-9.5, -0.4], [-8, 4.1]]) hl(-2.4, 0.4, a, b, px * 1.4, sh(C.rim, 0.34)); } // a webbed frill at the jaw's hinge
    A.part(g, 'head', { zs: 1.1 }); nf.stamp((i) => { if (nf.D[i] >= 0) return false; if (!onNeck(i, 1.5 * hk)) return true; const a = nf.idx(nf.t[1], i), b = nf.idx(nf.t[2], i); return (a >= 0 && nf.t[1].sd[a] < 0) || (b >= 0 && nf.t[2].sd[b] < 0); }, 3);
    g.save(); g.beginPath(); [[1.4, -40], [1.4, -5.6], [2.6, -2], [3, 1], [4.6, 3], [4.6, 40], [60, 40], [60, -40]].forEach(([a, b], i) => { const p = R2(a, b); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.clip(); // (the face, from behind the eye on: no line where it meets the neck)
    if (jw > 0.15) { const Ji = (a, b) => { const m = J(a, b), dx = (m[0] - hx) / hk, dy = (m[1] - hy) / hk; return [dx * ch + dy * shh, -dx * shh + dy * ch]; }, j0 = Ji(6.6, 1.4); hp([[-1, 1.2], [8.6, 0.8], [(6.6 + j0[0]) / 2 - 0.2, (1 + j0[1]) / 2], Ji(8.8, 1.6), Ji(5, 2.4), Ji(-1, 2.6)], '#4a0e1e'); // (the web at the hinge: ahead of it you see out between the jaws)
      hp([[1, 1.8], [6, 0.5], [9.4, -0.5], [10.3, -0.8], [10.2, 0.4], [6, 2], [1, 3]], '#c04a5e', 0, J); }
    hp([[-3.4, 0.4], [1, 1.5], [6, 1.5], [10.6, 0.8], [12.6, 0.2], [12.8, 1.7], [10.4, 3.5], [5, 4.5], [0, 4.4], [-3.4, 3]], sh(skin, -0.3), 0.7, J); hp([[-2.6, 0.9], [1, 1.9], [6, 1.9], [10.6, 1.1], [12, 0.8], [11.4, 1.9], [6, 2.9], [0, 3.1]], sh(skin, -0.06), 0, J); hp([[0, 3.6], [6, 3.2], [10.8, 2.2], [10, 3.3], [5, 4.3], [0.6, 4.2]], sh(C.belly, -0.12), 0, J);
    for (let i = 0; i < 5; i++) hp([[3 + i * 1.9, 1.5 - i * 0.1], [3.6 + i * 1.9, -0.1 - i * 0.12], [4.3 + i * 1.9, 1.45 - i * 0.1]], '#f6f0dc', 0, J); // lower teeth
    if (T >= 2) for (const [a, l] of [[8.6, 4], [6.4, 3]]) { const p1 = J(a, 3.8), p2 = J(a - 1.6, 3.8 + l); P.curve(p1[0], p1[1], p1[0], (p1[1] + p2[1]) / 2, p2[0] + s0 * k, p2[1], 1.2 * k, sh(C.rim, 0.05)); } // barbels under the chin
    const skull = [[-4.8, 2], [-5.6, -1.6], [-4, -5], [-0.6, -6.7], [2.6, -6.2], [5, -4.6], [8.4, -4.5], [11.8, -3.7], [14, -1.7], [14.8, 0.8], [14.3, 2.6], [13, 1], [10.6, 1.1], [6, 1.8], [1, 2.2]];
    hp(skull, sh(skin, -0.34), 0.75); hp(skull.map(([a, b]) => [a * 0.95 - 0.25, b * 0.86 - 0.62]), skin); hp([[-3.8, -4.4], [-0.6, -6.1], [2.4, -5.7], [4.8, -4.2], [8.4, -4.1], [11.4, -3.4], [12.8, -2.2], [8.6, -3], [4.6, -3], [0, -4.2]], sh(skin, 0.2)); // the lit crown and bridge of the snout
    hp([[11.4, 0.6], [13, -2.4], [14, -1.7], [14.8, 0.8], [14.3, 2.6], [13, 1]], sh(C.horn, -0.2)); hp([[12.4, -1.4], [13.2, -2.1], [14.3, 0.4], [13.6, 0.6]], sh(C.horn, 0.15)); // the beak
    for (let i = 0; i < 5; i++) hp([[2.6 + i * 2, 1.7 - i * 0.16], [3.3 + i * 2, 3.4 - i * 0.16], [4 + i * 2, 1.6 - i * 0.16]], i % 2 ? '#f6f0dc' : '#e2d8ba'); // upper teeth over the lip
    hl(2.8, 1.8, 11.6, 0.9, px * 1.3, sh(skin, -0.5)); hp([[10.6, -3.9], [10.9, -6.6], [12.4, -3.3]], C.horn, 0.45); { const [nx, ny] = R2(11.9, -1.9); P.e(nx, ny, 0.7 * k, 0.5 * k, '#0e1412'); }
    for (const [a, b] of [[6.4, -1.2], [8, -0.6], [7.4, -2.2], [9.4, -1.8], [5, -0.2]]) { const [x, y] = R2(a, b); P.px(x, y, sh(skin, -0.32)); }
    g.restore();
    const [ex0, ey0] = R2(3.7, -2.9); G.Sculpt.eyeM(g, 4.4 * hk * K); P.er(ex0, ey0, 1.75 * hk, 1.15 * hk, ha + 0.15, '#0e0c0e'); P.er(ex0 + 0.1 * hk, ey0 + 0.05 * hk, 1.3 * hk, 0.85 * hk, ha + 0.15, C.eye); P.r(ex0 + 0.1 * hk, ey0 - 0.8 * hk, Math.max(px, 0.42 * hk), 1.6 * hk, '#140c10');
    A.part(g, 'head', { zs: 1.1 }); hp([[-0.8, -4.6], [2.2, -7.2], [6.9, -4], [6.3, -3.2], [1.4, -4]], sh(skin, -0.36), 0.4); hp([[-0.6, -4.9], [2.2, -7], [6.4, -4.1], [2, -5]], sh(skin, 0.26)); // a heavy brow, shading the eye
    A.part(g, 'horn', { z: 0.4 }); horn([[-1.6, -5], [-7, -6.4], [-12.4, -12]], 1.9, C.horn); // the great swept-back horn
    A.finish(c, { seed: 610 + T * 19 + ph * 3 + atk * 13, noise: 0.06, outline: '#0a1410' });
    glow(c, ex0 + 0.1 * hk, ey0, 2.2 * hk, C.eye, T >= 3 ? 0.6 : 0.35);
    if (C.lum) for (const [a, b] of [[-0.33, 0.6], [0, 0.4], [0.43, 0.42]]) { const [x, y] = S(a, b); glow(c, x, y, 2.6 * k, C.lum, 0.32); }
    if (atk === 2) for (let i = 0; i < 3; i++) { const [p, q] = R2(15 + i * 2, 3.4 + i * 0.4); glowPx(c, p * K, q * K, 2.2 * k * K, '#e8f4ff', 0.28); } // steam curling from the jaws
    const top = Math.min(S(0, 1)[1] - 3 * k, hd[1] - 12 * k);
    return { c, ax: cx * K, ay: fy * K, h: (fy - top) * K, face: { x: hx * K, y: hy * K, r: 8 * k * K } };
  }
  A.register('dragon_turtle', (p, t) => dturtle(p, t));

  // ---------- units (enemy-only: never in shops, packs, summons or random armies) ----------
  if (G.RACES && !G.RACES.Merfolk) G.RACES.Merfolk = '#4ab8b0'; // card frame / race chip colour (no trait: they never join an army)
  const eo = { hidden: true, enemyOnly: true };
  Object.assign(G.UNITS, {
    pirate_deckhand: Object.assign({ name: 'Pirate Deckhands', tierNames: ['Pirate Deckhands', 'Cutthroats', 'Corsairs'], race: 'Humans', cls: 'brawler', rarity: 'common', count: 2, hp: 24, atk: 4, armor: 5, range: 10, speed: 34, aspd: 0.9, cost: 1,
      sprite: 'pirate_deckhand', weapon: 'sword', body: 'biped', foot: [2, 'bare'], ability: { id: 'pounce', mana: 45, name: 'Boarding Leap', desc: 'Leaps onto the weakest enemy nearby, cutlass first.' } }, eo),
    pirate_musketeer: Object.assign({ name: 'Pirate Musketeer', tierNames: ['Pirate Musketeer', 'Sharpshooter', 'Deadeye'], race: 'Humans', cls: 'marksman', rarity: 'uncommon', count: 1, hp: 20, atk: 9, armor: 0, range: 110, speed: 28, aspd: 2.1, cost: 1,
      sprite: 'pirate_musketeer', weapon: 'bow', ranged: true, proj: 'rock', body: 'biped', foot: [2, 'boot'], passive: 'musket_smoke', ability: { id: 'aimed', mana: 50, name: 'Steady Aim', desc: 'Braces and fires a heavy ball for triple damage (T3: it punches through the line).' } }, eo),
    pirate_bosun: Object.assign({ name: 'Pirate Bosun', tierNames: ['Pirate Bosun', 'Quartermaster', 'Dread Bosun'], race: 'Humans', cls: 'tank', rarity: 'rare', count: 1, hp: 80, atk: 9, armor: 15, range: 16, speed: 26, aspd: 1.3, cost: 2,
      sprite: 'pirate_bosun', weapon: 'spear', body: 'biped', foot: [3, 'boot'], ability: { id: 'bosun_hook', mana: 55, name: 'Haul In', desc: 'Hurls his boarding hook at a distant foe and drags it across the deck to him, stunned.', up: ['T2: Harder yank.', 'T3: Drags two foes in, one after the other.'] } }, eo),
    pirate_captain: Object.assign({ name: 'Pirate Captain', tierNames: ['Pirate Captain', 'Dread Captain', 'Pirate Lord'], race: 'Humans', cls: 'brawler', rarity: 'epic', count: 1, hp: 130, atk: 14, armor: 15, range: 12, speed: 32, aspd: 1.0, cost: 3,
      sprite: 'pirate_captain', weapon: 'sword', body: 'biped', foot: [2, 'boot'], ability: { id: 'broadside', mana: 70, name: 'Broadside!', desc: 'Signals his ship: its cannons fire a salvo into your ranks, and his crew fights harder for a few seconds.', up: ['T2: Four cannonballs.', 'T3: Five cannonballs, and they set the deck alight.'] } }, eo),
    merfolk_warrior: Object.assign({ name: 'Merfolk Warriors', tierNames: ['Merfolk Warriors', 'Reef Guards', 'Tide Champions'], race: 'Merfolk', cls: 'brawler', rarity: 'uncommon', count: 2, hp: 30, atk: 5, armor: 10, range: 16, speed: 30, aspd: 1.1, cost: 1,
      sprite: 'merfolk_warrior', weapon: 'spear', body: 'biped', foot: [3, 'paw'], ability: { id: 'charge', mana: 50, name: 'Tidal Rush', desc: 'Surges forward on its tail and drives the trident home.' } }, eo),
    merfolk_tidecaller: Object.assign({ name: 'Merfolk Tidecaller', tierNames: ['Merfolk Tidecaller', 'Wavecaller', 'Abyssal Tidecaller'], race: 'Merfolk', cls: 'mage', rarity: 'rare', count: 1, hp: 42, atk: 7, armor: 5, range: 100, speed: 26, aspd: 1.5, cost: 2,
      sprite: 'merfolk_tidecaller', weapon: 'staff', ranged: true, proj: 'bolt', projColor: '#5ac8ff', dmgType: 'frost', body: 'biped', foot: [3, 'paw'], ability: { id: 'tide_wave', mana: 60, name: 'Tidal Surge', desc: 'A wave batters everything in its path, knocks it back and slows it.', up: ['T2: A wider wave.', 'T3: The wave also heals nearby merfolk.'] } }, eo),
    kraken_tentacle: Object.assign({ name: 'Kraken Tentacle', tierNames: ['Kraken Tentacle', 'Kraken Arm', 'Elder Kraken Arm'], race: 'Aberrations', cls: 'brawler', rarity: 'epic', count: 1, hp: 120, atk: 12, armor: 10, range: 30, speed: 0, aspd: 1.7, cost: 3,
      sprite: 'kraken_tentacle', weapon: 'club', body: 'serpent', noTurn: true, heavy: true, rad: [11, 12, 13], foot: [3, 'bare'], passive: 'tentacle', swats: 0.6, ability: { id: 'kraken_squeeze', mana: 55, name: 'Crushing Coil', desc: 'Holds a foe helpless and squeezes, then slams it to the planks (big foes just get the slam).', up: ['T2: Squeezes harder.', 'T3: Slams down hard enough to stun everyone nearby.'] } }, eo),
    dragon_turtle: Object.assign({ name: 'Dragon Turtle', tierNames: ['Dragon Turtle', 'Elder Dragon Turtle', 'Ancient Dragon Turtle'], race: 'Dragonkind', cls: 'tank', rarity: 'legendary', count: 1, hp: 475, atk: 38, armor: 42, range: 22, speed: 16, aspd: 1.8, cost: 6,
      tierMul: [1, 1.82, 3.7], tierHp: [1, 1.01, 0.9], sprite: 'dragon_turtle', weapon: 'bite', body: 'quad', heavy: true, big: true, rad: [18, 21, 24], foot: [8, 'claw'], resist: { fire: 0.5, frost: 0.3 }, passive: 'turtle_crush', seaTame: true /* (it can be tamed after the fight, and is then on sale like any card: js/sea.js, js/run.js G.onSale) */,
      ability: { id: 'steam_breath', mana: 45, name: 'Scalding Steam', desc: 'Breathes a long cone of scalding steam that sears everything in front of it.', up: ['T2: Longer, wider, hotter cone.', 'T3: Wider still, and it blinds: struck foes are stunned briefly.'] } }, eo),
  });
  for (const id of ['pirate_deckhand', 'pirate_musketeer', 'pirate_bosun', 'pirate_captain', 'merfolk_warrior', 'merfolk_tidecaller', 'kraken_tentacle', 'dragon_turtle']) G.UNITS[id].id = id;

  // ---------- abilities ----------
  const fxList = (B) => (B.T.fx || (B.T.fx = [])); // short-lived drawings the ship terrain y-sorts with the units (js/sea.js)
  const tick = (B, fn) => (B.tickers || (B.tickers = [])).push(fn);
  const parts = (B, o) => { if (B.parts.length < 1400) B.parts.push(o); };
  const splash = (B, x, y, n, big) => { for (let i = 0; i < n; i++) { const a = Math.random() * PI * 2, v = (big ? 40 : 20) + Math.random() * (big ? 70 : 40);
    parts(B, { k: 'p', x, y, z: 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.4, vz: (big ? 60 : 40) + Math.random() * 60, life: 0.5 + Math.random() * 0.4, c: B.T && B.T.soul ? (Math.random() < 0.4 ? '#e4fff2' : Math.random() < 0.5 ? '#8af0c4' : '#3ad89a') : Math.random() < 0.4 ? '#ffffff' : Math.random() < 0.5 ? '#a8e0ff' : '#5ab0e8', s: Math.random() < 0.3 ? 2 : 1, g: 260, fade: 1 }); } }; // (soul ectoplasm on the last crossing)
  G.Sea = G.Sea || {}; G.Sea.splash = splash;

  // the bosun hurls his hook at a distant foe and hauls it in
  G.ABILITIES.bosun_hook = (api, u, t, tier) => {
    const B = api.B, far = api.enemies(u).filter((v) => !v.gone && !api.flying(v) && api.dist(u, v) > 34 && api.dist(u, v) < 150).sort((a, b) => (b.def.ranged ? 1 : 0) - (a.def.ranged ? 1 : 0) || api.dist(u, b) - api.dist(u, a));
    const pullOne = (v, delay) => {
      const h = { u, v, t: -delay, T: 0.32, hit: false };
      fxList(B).push({ y: () => Math.max(u.y, v.y) + 0.5, life: () => h.t < 0.95 && u.alive, draw: (c) => { if (h.t < 0) return;
        const ux = u.x + u.face * 6, uy = u.y - u.spr.h * 0.55, k = Math.min(1, h.t / h.T), vx = v.x, vy = v.y - v.z - v.spr.h * 0.5;
        const ex = ux + (vx - ux) * k, ey = uy + (vy - uy) * k - Math.sin(k * PI) * 10;
        c.strokeStyle = '#3a2a1a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(ux, uy); c.quadraticCurveTo((ux + ex) / 2, Math.max(uy, ey) + 6, ex, ey); c.stroke();
        c.strokeStyle = '#b8986a'; c.lineWidth = 0.8; c.stroke(); c.fillStyle = '#8a8a96'; c.fillRect(Math.round(ex) - 1, Math.round(ey) - 2, 3, 3); c.fillStyle = '#d0d4de'; c.fillRect(Math.round(ex), Math.round(ey) - 2, 1, 1); } });
      tick(B, (dt) => { h.t += dt; if (!u.alive || !v.alive) return h.t < 1;
        if (!h.hit && h.t >= h.T) { h.hit = true;
          api.damage(u, v, u.atk * (u.ap || 1) * (tier >= 2 ? 1.6 : 1.2), {}); api.stun(v, 0.8); api.text(v.x, v.y - v.spr.h - 8, 'HOOKED!', '#ffd080', 1);
          if (!v.big && !v.heavy) { const dx = u.x + u.face * (u.rad + v.rad + 4) - v.x, dy = u.y - v.y; v.z = 1; v.vz = 70; v.vx = dx / 0.42; v.vy = dy / 0.42; }
          api.S.play('swish'); }
        return h.t < 1; });
    };
    const list = far.length ? far : t ? [t] : []; if (!list.length) return;
    u.swing = 0.3; if (G.Moves) G.Moves.act(u, 'hu_castline', 0.72, { hit: 0.05 }); pullOne(list[0], 0); if (tier >= 3 && list[1]) pullOne(list[1], 0.6);
  };

  // the captain signals his ship: a salvo of cannonballs from the pirate hull alongside, and a rallying cry
  G.ABILITIES.broadside = (api, u, t, tier) => {
    const B = api.B, T = B.T, foes = api.enemies(u).filter((v) => !v.gone), n = tier >= 3 ? 5 : tier >= 2 ? 4 : 3; if (!foes.length) return;
    api.label(u, 'BROADSIDE!'); u.swing = 0.35; if (G.Moves) G.Moves.act(u, 'hu_broadside', 0.75, { hit: 0.16 });
    for (const v of api.allies(u)) if (api.dist(u, v) < 90) api.buff(v, 'atk', 1.25, 4);
    for (let i = 0; i < n; i++) { const v = foes[(Math.random() * foes.length) | 0], ax = v.x + (Math.random() - 0.5) * 24, ay = v.y + (Math.random() - 0.5) * 14;
      const sx = T.gunX ? T.gunX(ax, i) : ax - 20, sy = T.gunY != null ? T.gunY : 8;
      tick(B, ((d) => { let w = d; return (dt) => { w -= dt; if (w > 0) return true; // staggered shots, each with a puff of smoke from the gunport
        for (let k = 0; k < 5; k++) parts(B, { k: 'p', x: sx + (Math.random() - 0.5) * 6, y: sy + 30, z: 30 + Math.random() * 4, vx: (Math.random() - 0.5) * 16, vy: 6, vz: 6 + Math.random() * 8, life: 1.2, c: '#d8d4cc', s: 3, g: 0, fade: 1, grow: 1 });
        api.shoot(u, null, { kind: 'boulder', size: 2.6, aim: { x: ax, y: ay }, x: sx, y: sy + 30, z: 30, sx, sy: sy + 30, sz: 30, speed: 210, arc: 28, aoe: 20, dmg: u.atk * 1.15, knock: 60, ignite: tier >= 3 ? 0.4 : 0 });
        api.S.play('boom'); return false; }; })(0.15 + i * 0.22));
    }
  };

  // tidal surge: a curling wave rolls across the deck from the caller
  G.ABILITIES.tide_wave = (api, u, t, tier) => {
    const B = api.B; if (!t) return; const dir = Math.sign(t.x - u.x) || u.face, wid = tier >= 2 ? 34 : 26, len = 150, y0 = t.y, WC = u.def.like ? ['#1c7a62', '#5fe0b0', '#eafff6', '#8af0c4'] : ['#2a7ac8', '#5ac8ff', '#e8ffff', '#9ad8ff']; // (the dead call up the Styx itself)
    const w = { x: u.x + dir * 8, y: y0, t: 0, hit: new Set() }, END = len / 140 + 0.3; u.swing = 0.35; /* (END: it has run out by then; its clock runs on till then, or it would stand on the deck for good. User, 25 Dec) */ api.label(u, u.def.ability.name); if (G.Moves) G.Moves.act(u, 'hu_tide', 0.7, { hit: 0.1 }); api.castTo(u, u.x + dir * 30, y0 - 4, WC[3], { r: 10, w: 4 }); // (called up with the staff)
    fxList(B).push({ y: () => w.y + wid / 2, life: () => w.t < END && !(B.over && (w.o = (w.o || 0) + 1 / 60) > 0.6), draw: (c, time) => { const a = Math.max(0, Math.min(1, (END - w.t) * 3, w.o ? (0.6 - w.o) * 3 : 1));
      c.globalAlpha = 0.85 * a; for (let i = -wid / 2; i <= wid / 2; i += 2) { const x = w.x + Math.sin(i * 0.4 + time * 9) * 2, hgt = 7 + Math.sin(i * 0.7 + time * 6) * 2;
        c.fillStyle = WC[0]; c.fillRect(Math.round(x - dir * 6), Math.round(w.y + i - hgt), 7, hgt); c.fillStyle = WC[1]; c.fillRect(Math.round(x - dir * 3), Math.round(w.y + i - hgt), 4, hgt - 2); c.fillStyle = WC[2]; c.fillRect(Math.round(x), Math.round(w.y + i - hgt - 1), 2, 2); }
      c.globalAlpha = 1; } });
    tick(B, (dt) => { w.t += dt; if (w.t >= len / 140) { w.x += dir * 50 * dt; return w.t < END; } /* (spent: it only runs on a little and sinks away) */ w.x += dir * 140 * dt; if (Math.random() < 0.8) splash(B, w.x, w.y + (Math.random() - 0.5) * wid, 2, false);
      if (B.T.wet) B.T.wet(w.x, w.y, wid * 0.5);
      for (const v of api.enemies(u)) if (!w.hit.has(v) && !v.gone && !api.flying(v) && Math.abs(v.x - w.x) < 10 && Math.abs(v.y - w.y) < wid / 2 + v.rad) {
        w.hit.add(v); api.damage(u, v, u.atk * api.powUp(u) * 1.6 * (tier >= 2 ? 1.15 : 1), { knock: 0, type: 'frost' }); api.buff(v, 'spd', 0.55, 3);
        if (!v.big && !v.heavy && v.z < 1) { v.z = 1; v.vz = 50; v.vx = dir * 110; v.vy = 0; } }
      if (tier >= 3) for (const v of api.allies(u)) if (!w.hit.has(v) && Math.abs(v.x - w.x) < 10 && Math.abs(v.y - w.y) < wid / 2 + v.rad) { w.hit.add(v); api.mend(u, v, 0.15); }
      return true; });
  };

  // crushing coil: a tentacle wraps a foe, squeezes, then slams it to the planks
  G.ABILITIES.kraken_squeeze = (api, u, t, tier) => {
    const B = api.B, reach = u.range + u.rad + 14, v = api.enemies(u).filter((q) => !q.gone && !api.flying(q) && api.gap(u, q) < reach + q.rad).sort((a, b) => api.dist(u, a) - api.dist(u, b))[0] || null; if (!v) return;
    u.swing = 0.3; api.label(u, u.def.ability.name);
    const slam = () => { api.damage(u, v, u.atk * (u.ap || 1) * (tier >= 2 ? 1.7 : 1.4), { knock: 50 }); api.B.shake = Math.max(api.B.shake || 0, 4); api.FX.dust(v.x, v.y, 12); if (B.T.crack) B.T.crack(v.x, v.y);
      if (tier >= 3) for (const q of api.enemies(u)) if (q !== v && api.dist(q, v) < 30 && !api.flying(q)) api.stun(q, 0.6); };
    if (v.big || v.heavy || (v.card && v.card.boss)) { u.swing = 0.3; slam(); return; }
    const hold = { t: 0, T: 2.2, n: 0 }, BEAT = 0.55; // (it squeezes four times, once a beat, and that is when it hurts. It used to hurt anew with every picture, sixty times a second: a buzzing clank on anyone in armour, sparks and flinching all the while. User, 26 Dec: "when a kraken grabs something there is an aggressive vibrating sound and visual match")
    v.coiled = u; api.stun(v, hold.T + 0.1); if (G.Moves) G.Moves.act(u, 'kr_coil', 1.75, { loop: [0.24, 0.42, BEAT], hit: 0.25, out: 0.83 }); // (what is left of it over the rail winds up with every squeeze, and comes down as the slam does: js/moves/aberrations.js)
    // an arm of the crossing's kind (js/sea.js G.Sea.Art.limb) reaches from the rail to its victim and winds round it: the turns behind the body are drawn behind it, the others over it. Painted again 15 times a second
    const tr = clampT(u.card && u.card.tier), dead = u.def.like && G.Sea.styx ? 3 : 0, w = TW[tr - 1] * K * 0.46, slots = [], arms = { f: -1, back: [], front: [] };
    const wind = (time) => { const f = Math.floor(time * 15); if (arms.f === f) return; arms.f = f; arms.back.length = arms.front.length = 0; const R = G.Sea.Art; if (!R) return; const bx = u.x, by = u.y - (u.rail === 'near' ? 4 : 7), vx = v.x, vy = v.y - v.z - v.spr.h * 0.42, sd = bx >= vx ? 1 : -1, sq = 1 - 0.13 * Math.exp(-7 * ((hold.t / BEAT) % 1)) * (hold.n > 0 ? 1 : 0), rx = Math.max(6, v.rad * 1.15) * sq, in1 = Math.min(1, hold.t / 0.25), ry = rx * 0.34, P = [], ex = vx + sd * rx, ey = vy + 6, qy = Math.min(by, ey) - 24 + Math.sin(time * 5) * 2, turns = 1.95 * in1, dr = sd > 0 ? 1 : -1, a0 = sd > 0 ? 0 : PI;
      for (let i = 0; i <= 16; i++) { const t = i / 16 * (0.6 + 0.4 * in1), q = 1 - t; P.push([q * q * bx + 2 * q * t * (bx + ex) / 2 + t * t * ex, q * q * by + 2 * q * t * qy + t * t * ey, w * (1 - 0.42 * t), 1]); }
      const n = Math.round(turns * 16); for (let i = 1; i <= n; i++) { const t = i / n, a = a0 + dr * t * turns * PI * 2, s1 = Math.sin(a); P.push([vx + Math.cos(a) * rx * (1 - t * 0.12), ey - t * 14 + s1 * ry, Math.max(1.3, w * (0.58 - 0.4 * t)), s1 >= 0 ? 1 : 0]); }
      let run = [P[0]], k = 0; const end = () => { if (run.length > 1) { const p = R.limb(run, tr + dead, { roll: dr * 1.4, t: time, into: slots[k] && slots[k].c }); if (p) { slots[k++] = p; (run[run.length - 1][3] ? arms.front : arms.back).push(p); } } }; for (let i = 1; i < P.length; i++) { if (P[i][3] !== run[run.length - 1][3]) { const j = run[run.length - 1]; end(); run = [[j[0], j[1], j[2], P[i][3]]]; } run.push(P[i]); } end(); };
    const life = () => hold.t < hold.T && v.alive && u.alive, lay = (L) => (c, time) => { wind(time); for (const p of L) c.drawImage(p.c, 0, 0, p.w, p.h, p.x, p.y, p.w, p.h); };
    fxList(B).push({ y: () => v.y - 0.3, life, draw: lay(arms.back) }, { y: () => v.y + 0.3, life, draw: lay(arms.front) });
    tick(B, (dt) => { hold.t += dt; if (!u.alive || !v.alive || v.gone || v.held || v.team === u.team || api.gap(u, v) > reach + v.rad + 40) { if (v.coiled === u) v.coiled = null; if (u._act && u._act.v === 'kr_coil') u._act = null; hold.t = hold.T; /* (cut, dead, or its prey is out of its reach: swallowed, carried off, on its side now) */ if (v.alive) v.stun = Math.min(v.stun, 0.2); return false; }
      v.grounded = Math.max(v.grounded || 0, 0.12); if (v.z > 0) { v.z = Math.max(0, v.z - dt * 90); v.vz = Math.min(0, v.vz || 0); } v.vx = v.vy = 0; // (wound up tight, it is held down on the planks)
      v.stun = Math.max(v.stun, 0.15);
      if (hold.n < Math.floor(hold.t / BEAT + 1e-6)) { hold.n++; api.damage(u, v, u.atk * (u.ap || 1) * (tier >= 2 ? 1.25 : 1.0) * BEAT, { knock: 0, dot: true }); api.S.play('creak', { pitch: -3 + hold.n, vol: 0.5 }); if (v.alive) api.FX.blood(v.x, v.y, v.spr.h * 0.5, 3, 0, v); if (!v.alive) return true; }
      if (hold.t >= hold.T) { v.coiled = null; slam(); return false; } return true; });
  };

  // scalding steam: the dragon turtle breathes a long cone of steam
  G.ABILITIES.steam_breath = (api, u, t, tier) => {
    const B = api.B, wild = u.card && u.card.boss /* (the beast at sea breathes as it always did; the one you have tamed hotter, and with every tier farther and wider: in an army it lives by that) */, len = wild ? (tier >= 2 ? 100 : 82) : [82, 110, 125][tier - 1], half = wild ? 0.46 : [0.46, 0.62, 0.8][tier - 1], dps = u.atk * (u.ap || 1) * (wild ? (tier >= 2 ? 1.22 : 1.04) : [1.5, 2, 2.3][tier - 1]); if (!t) return;
    u.face = Math.sign(t.x - u.x) || u.face; const ang = Math.atan2((t.y - u.y) * 1.6, t.x - u.x), hit = new Set(), IN = 0.24, OUT = 1.24; let tick = 0;
    api.channel(u, 1.3, (a, uu, dt, el) => {
      uu.swing = Math.max(uu.swing, 0.12); uu._stm = B.time; uu._stE = el; if (el < IN || el > OUT) return; // (its head goes back and its jaws open first: js/eight/oddities.js)
      const vm = (G.mouthOf && G.mouthOf(uu, B, 0, ang)) || { x: uu.x + uu.face * uu.rad * 1.6, z: uu.spr.h * 0.42 }, z0 = vm.zr != null ? vm.zr : vm.z, mz = Math.max(z0, uu.spr.h * 0.24), my = uu.y + mz - z0; // (between its jaws as they are drawn; with its head toward you that is low on the screen: nearer to you, not down in the ground)
      for (let i = 0; i < 6; i++) { const aa = ang + (Math.random() - 0.5) * half * 1.6, sp = 90 + Math.random() * 60, w = Math.random() * dt; parts(B, { k: 'p', x: vm.x + Math.cos(aa) * sp * w, y: my + Math.sin(aa) * sp * 0.6 * w, z: mz, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp * 0.6, vz: -mz / (len / sp) * 0.7 + Math.random() * 12, life: len / sp, c: Math.random() < 0.5 ? '#f4f8ff' : '#c8d8e4', s: 1 + (Math.random() * 2 | 0), g: 0, fade: 1, grow: 1 }); }
      if ((tick -= dt) > 0) return; const burst = 0.13; tick += burst; // (it scalds in puffs, as every other breath does, not anew with every picture: that was sixty little hits a second)
      const ox = uu.x + Math.cos(ang) * uu.rad * 0.6, oy = uu.y + Math.sin(ang) * uu.rad * 0.4, far = len + uu.rad; // (whoever stands right under its chin is in it too)
      for (const v of api.enemies(uu)) { if (v.gone || api.flying(v)) continue; const dx = v.x - ox, dy = (v.y - oy) * 1.6, d = Math.hypot(dx, dy); if (d > far + v.rad) continue;
        let da = Math.atan2(dy, dx) - ang; while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI; if (Math.abs(da) > half) continue;
        api.damage(uu, v, dps * burst, { knock: 0, dot: true, type: 'fire' }); if (Math.random() < burst * 4) api.FX.mote(v.x, v.y, v.spr.h * 0.6, '#ffffff', 0.5);
        if (tier >= 3 && !hit.has(v)) { hit.add(v); api.stun(v, 0.5); } }
    });
    if (G.Moves) G.Moves.act(u, 'tu_steam', 1.8, { loop: [0.42, 0.62, 1.02], hit: IN, out: 0.5 }); // (its head into the shell, and out again from side to side: js/moves/foes.js)
  };

  // ---------- passives ----------
  G.PASSIVES = G.PASSIVES || {};
  // the dragon turtle's bite comes with a sweep of its flippers: everything right beside the victim is battered too
  G.PASSIVES.turtle_crush = { onHit: (api, u, t, eff) => { if (!t) return; for (const v of api.enemies(u)) if (v !== t && !v.gone && !api.flying(v) && api.dist(v, t) < 24 + v.rad) api.damage(u, v, u.atk * 0.4, { knock: 40 }); } };
  // a puff of black-powder smoke each time a musket goes off
  G.PASSIVES.musket_smoke = { onTick: (api, u, dt) => {
    if (u.atkT > (u._pa != null ? u._pa : 99) + 0.05 && u.swingKind === 'shot') { const B = api.B, mx = u.x + u.face * 15, mz = u.spr.h * 0.62;
      for (let k = 0; k < 6; k++) parts(B, { k: 'p', x: mx + u.face * Math.random() * 6, y: u.y + (Math.random() - 0.5) * 2, z: mz + (Math.random() - 0.5) * 3, vx: u.face * (10 + Math.random() * 16) + (B.T.windAt ? B.T.windAt(B.time) * 8 : 0), vy: (Math.random() - 0.5) * 4, vz: 4 + Math.random() * 8, life: 1.1 + Math.random() * 0.6, c: k % 3 ? '#d8d4cc' : '#a8a49c', s: 2, g: 0, fade: 1, grow: 1 });
      parts(B, { k: 'p', x: mx + u.face * 2, y: u.y, z: mz, vx: 0, vy: 0, vz: 0, life: 0.08, c: '#fff0a0', s: 3, g: 0, fade: 1 });
      api.S.play('boom'); u._ram = 1; }
    if (u._ram && !(u.swing > 0) && !u._act) { if (!(u.atkT > 0.8) || u._aimT || !G.Moves) u._ram = 0; else if (!u.moving && !u.channel) { u._ram = 0; G.Moves.act(u, 'pi_reload', Math.min(1.5, u.atkT), { free: 1 }); } } // (and in with the next one, if he stands still for it: js/moves/foes.js)
    u._pa = u.atkT; } };
  // With nobody in its reach an arm feels for the cannonballs in the rack beside it, takes one in its tip and hurls it at whoever is out there; a rack holds what it holds
  G.KRAKEN_SHOT = { wait: 1, reach: 84, range: 360, take: 0.14, aim: 0.55, every: 4.2, dmg: 0.9, chance: 0.65 };
  // a tentacle stays rooted where it rose over the rail, swaying and coiling while it waits
  G.PASSIVES.tentacle = {
    onTick: (api, u, dt) => { if (!G.still(u)) u.anim = (u.anim || 0) + dt * 2.4; u._mvHold = 0.2; u.vx = 0; u.vy = 0; },
    onAct: (api, u, dt) => { const B = api.B, T = B.T, K = G.KRAKEN_SHOT, S = u._shot; if (!T || !T.racks || !u.rail) return false; u._shotCd = Math.max(0, (u._shotCd == null ? api.R() * 1.6 : u._shotCd) - dt);
      const foes = api.enemies(u).filter((v) => v.alive && !v.gone && !v.held && !v.swallowed && !(v.invis > 0));
      if (!S) { if (u.throwA || u.pend || u.channel || foes.some((v) => api.gap(u, v) < u.range + u.rad + v.rad + 6 && api.reachUp(u, v))) { u._far = 0; return false; }
        if ((u._far = (u._far || 0) + dt) < K.wait || u._shotCd > 0 || !foes.length) return false; const r = T.racks.filter((q) => q.left > 0 && q.rail === u.rail && Math.abs(q.x - u.x) < K.reach).sort((a, b) => Math.abs(a.x - u.x) - Math.abs(b.x - u.x))[0]; if (!r) return false;
        u._shot = { t: 0, r }; u.face = Math.sign(r.x - u.x) || -1; u.swing = 0.25; u.swingKind = 'melee'; if (G.Moves) G.Moves.act(u, '', 0.42, { hit: K.take }); return true; } // (it comes down on the rack)
      S.t += dt; if (S.t < K.aim * 0.7) u.face = Math.sign(S.r.x - u.x) || u.face; if (!S.got && S.t >= K.take) { S.got = true; if (S.r.left < 1) { u._shot = null; return false; } S.r.left--; u._tipBall = T.ball; api.S.play('clank'); // (drawn in the arm's own tip: js/fx.js heldRock)
        }
      if (S.t < K.aim) return true; u._shot = null; u._shotCd = K.every; const near = foes.sort((a, b) => api.dist(u, a) - api.dist(u, b)).slice(0, 3), v = near[(api.R() * near.length) | 0]; if (!v) { u._tipBall = null; return false; }
      api.throwAct(u, v, { kind: 'boulder', img: T.ball, dmg: u.atk * K.dmg, chance: K.chance, poise: u.atk * 1.4, speed: 210, arc: 22, knock: 40 }, { style: 'head', any: true, range: K.range, onRelease: () => { u._tipBall = null; } }); return true; },
    // a severed arm doesn't lie on the deck: it spasms, spurts ink and slithers back over the rail into the sea
    onDeath: (api, u) => {
      const B = api.B, T = B.T, f = u.spr.atk[0], x = u.x, y = u.y, far = u.rail !== 'near', d = { t: 0, T: 0.9 }, face = u.face || -1;
      u.alive = false; u.hp = 0; u.coiled = null; api.S.play('splat'); B.shake = Math.max(B.shake || 0, 3);
      api.FX.blood(x, y, f.h * 0.5, 14, 0, u); api.text(x, y - f.h - 6, 'SEVERED', '#d8a0ff', 1.1);
      // a far arm is hauled back up over the far rail (it vanishes past the cap); a near one slides down the hull into the sea
      const L = T.L, cut = far ? L.RT - TW[clampT(u.card && u.card.tier) - 1] * K : L.WL + 1, fh = f.c.height;
      fxList(B).push({ y: () => y + 0.1, life: () => (d.t += 1 / 60) < d.T, draw: (c, time) => { const k = d.t / d.T, mv = Math.pow(k, 1.5) * (fh + 6), wob = Math.sin(time * 40) * (1 - k) * 2;
        c.save(); c.beginPath(); if (far) c.rect(0, cut, T.W, T.H); else c.rect(0, -40, T.W, cut + 40); c.clip();
        c.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1; c.translate(Math.round(x + wob - (far ? face * k * 6 : 0)), Math.round(y + (far ? -mv : mv)));
        if (face < 0) c.scale(-1, 1); c.drawImage(f.c, -f.ax, -f.ay); c.restore(); } });
      tick(B, ((n) => (dt) => { n -= dt; if (n > 0) return true; splash(B, x, far ? T.L.RT : T.H - 3, 16, true); return false; })(0.7));
      return 'vanish'; // it dies (kill credit, stats) but leaves no ragdoll: it sinks back over the rail instead
    },
  };
})();
