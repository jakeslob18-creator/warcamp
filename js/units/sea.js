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
    const [dx, dy] = dirOf(a), nx = -dy, ny = dx, brass = '#c8a050', wood = T >= 3 ? '#4a2a18' : '#6a4424', L = (8.4 + (T >= 3 ? 1.2 : 0)) * u;
    // stock: back to the shoulder, flaring into the butt
    const bx = x - dx * 3.4 * u, by = y - dy * 3.4 * u;
    P.p([[x + nx * 0.5 * u, y + ny * 0.5 * u], [bx + nx * 0.7 * u, by + ny * 0.7 * u], [bx - nx * 1.4 * u, by - ny * 1.4 * u], [x - dx * 1.2 * u - nx * 0.6 * u, y - dy * 1.2 * u - ny * 0.6 * u], [x - nx * 0.5 * u, y - ny * 0.5 * u]], wood);
    P.l(bx + nx * 0.4 * u, by + ny * 0.4 * u, x - dx * 0.5 * u + nx * 0.4 * u, y - dy * 0.5 * u + ny * 0.4 * u, 0.6, sh(wood, 0.3));
    if (T >= 2) P.l(bx - nx * 1.2 * u, by - ny * 1.2 * u, bx + nx * 0.6 * u, by + ny * 0.6 * u, 0.8 * u, brass); // butt plate
    // fore-stock and the long barrel
    P.l(x, y, x + dx * 4.6 * u, y + dy * 4.6 * u, 1.3 * u, wood);
    P.l(x + dx * 0.2 * u - nx * 0.45 * u, y + dy * 0.2 * u - ny * 0.45 * u, x + dx * L - nx * 0.45 * u, y + dy * L - ny * 0.45 * u, 0.95 * u, IRON);
    P.l(x + dx * 0.6 * u - nx * 0.75 * u, y + dy * 0.6 * u - ny * 0.75 * u, x + dx * (L - 0.6 * u) - nx * 0.75 * u, y + dy * (L - 0.6 * u) - ny * 0.75 * u, 0.5, '#8a8a96');
    P.px(x + dx * L - nx * 0.45 * u, y + dy * L - ny * 0.45 * u, '#141418'); // the muzzle
    for (const k of T >= 2 ? [2.2, 4.4, 6.6] : [4.4]) P.l(x + dx * k * u - nx * 1.0 * u, y + dy * k * u - ny * 1.0 * u, x + dx * k * u + nx * 0.5 * u, y + dy * k * u + ny * 0.5 * u, 0.6 * u, T >= 2 ? brass : '#6a6a72'); // barrel bands
    // the lock: plate, cock and frizzen just ahead of the hand
    P.r(x - dx * 0.4 * u - nx * 1.2 * u - 0.6 * u, y - dy * 0.4 * u - ny * 1.2 * u - 0.5 * u, 1.4 * u, 1.0 * u, T >= 2 ? brass : '#5a5a62');
    P.px(x - dx * 0.9 * u - nx * 1.9 * u, y - dy * 0.9 * u - ny * 1.9 * u, '#2a2a30');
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
    P.l(ex - nx * 1.6 * u, ey - ny * 1.6 * u, ex + nx * 1.6 * u, ey + ny * 1.6 * u, 0.9 * u, m);
    for (const [q, len] of [[-1.5, 2.0], [0, 2.8], [1.5, 2.0]]) { const px0 = ex + nx * q * u, py0 = ey + ny * q * u, px1 = px0 + dx * len * u, py1 = py0 + dy * len * u;
      P.l(px0, py0, px1, py1, 0.75 * u, m); P.px(px1, py1, ml);
      P.l(px1 - dx * 0.7 * u, py1 - dy * 0.7 * u, px1 - dx * 1.0 * u + nx * Math.sign(q || 1) * 0.6 * u, py1 - dy * 1.0 * u + ny * Math.sign(q || 1) * 0.6 * u, 0.5 * u, m); } // barbs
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
  const GRIP = {
    cutlass: { rest: [0.62, -1.0], a1: [-2.45, -2.25], a2: [1.45, 0.3], sh: [1.2, -0.25] },
    musket: { rest: [0.32, -1.08], a1: [0.1, -2.0], a2: [1.1, 0.75], sh: [1.32, -0.04] },
    pole: { rest: [0.95, -1.18], a1: [0.3, -0.62], a2: [1.5, -0.05], sh: [1.25, -0.35] },
    staff: { rest: [0.48, -1.5], a1: [-0.75, -1.62], a2: [1.2, -0.95], sh: [1.3, -0.92] },
    hookpole: { rest: [0.38, -1.42], a1: [-0.95, -2.05], a2: [1.4, 0.32], sh: [1.2, -0.35] }, // planted at his side; swung overhead and down
  };
  function sailor(s, pose) {
    const T = pose.tier || 1, ts = [1, 1.04, 1.08][T - 1];
    const h = Math.round(s.h * K * ts), u = h / 16, b = s.build || 1;
    const Wc = Math.ceil(h * 2.9), Hc = Math.ceil(h * 2.2);
    const [c, g] = A.canvas(Wc, Hc), P = painter(g);
    const cx = Math.round(Wc * 0.44), fy = Hc - 3;
    const ph = pose.walk || 0, sw = Math.sin(ph * PI / 2), bob = Math.abs(Math.cos(ph * PI / 2)) * 0.6 * u;
    const atk = pose.atk || 0, shoot = !!pose.shoot, un = !!pose.unarmed;
    const lean = atk === 2 ? 0.8 * u : atk === 1 ? -0.3 * u : shoot ? 0.3 * u : 0;
    const tail = s.tail, legL = 5 * u, hipY = fy - (tail ? 5.4 * u : legL) - (tail ? bob * 0.5 + Math.abs(sw) * 0.3 * u : bob);
    const tH = 5.4 * u, tW = 5 * u * b, tTop = hipY - tH, shY = tTop + 1.1 * u;
    const hr = 2.35 * u * (s.head || 1), hx = cx + 0.45 * u + lean, hy = tTop - hr * 0.78;
    const skin = s.skin, skinD = sh(skin, -0.28), top = s.top || skin, pants = s.pants || '#3a3040', boots = s.boots || LEATHER_D;
    const wk = s.weapon, G0 = GRIP[s.grip || wk] || GRIP.cutlass;
    const [th0, ph0] = shoot ? G0.sh : atk === 1 ? G0.a1 : atk === 2 ? G0.a2 : G0.rest;
    const th = th0 + (!atk && !shoot ? sw * 0.22 : 0), wa = ph0 + (!atk && !shoot ? sw * 0.08 : 0);
    const armL = 5 * u, fsx = cx + tW * 0.36 + lean * 0.5, bax = cx - tW * 0.42;
    let handX = fsx + Math.sin(th) * armL, handY = shY + Math.cos(th) * armL;
    if (wk === 'musket' && shoot) { handX = fsx + armL * 0.62; handY = shY + 1.4 * u; } // the stock tucked into the shoulder, the cheek on the stock
    const two = (wk === 'musket' || (wk === 'pole' && !s.hook)) && !un, [wdx, wdy] = dirOf(wa);
    const support = two ? [handX + wdx * (wk === 'musket' ? 3.6 : 2.8) * u, handY + wdy * (wk === 'musket' ? 3.6 : 2.8) * u] : null;

    // --- behind everything: coat tails, the tail's far fin
    if (s.coat) { const ct = s.coatTrim;
      P.p3([[cx - tW * 0.5, hipY - 1.2 * u], [cx - tW * 0.05, hipY - 0.2 * u], [cx - tW * 0.7 - sw * 0.5 * u, hipY + 3.8 * u], [cx - tW * 1.08 - sw * 0.7 * u, hipY + 3.2 * u]], sh(s.coat, -0.2));
      if (ct) P.l(cx - tW * 0.72 - sw * 0.5 * u, hipY + 3.7 * u, cx - tW * 1.05 - sw * 0.7 * u, hipY + 3.1 * u, Math.max(1, 0.5 * u), sh(ct, -0.15)); }
    // --- back arm (a hook in place of the hand for the bosun; on the weapon for two-handed grips)
    const bArm = s.armSkin ? skinD : sh(s.sleeve || top, -0.22);
    let bex, bey;
    if (support && (shoot || !atk)) { bex = support[0]; bey = support[1]; }
    else { const back = -sw * 0.6 + (atk ? -0.3 : 0); bex = bax + Math.sin(back) * armL; bey = shY + Math.cos(back) * armL; }
    P.l3(bax, shY, bex, bey, 1.9 * u * b, bArm);
    if (s.armFin) P.p([[bax + (bex - bax) * 0.45, shY + (bey - shY) * 0.45], [bax + (bex - bax) * 0.55 - 1.6 * u, shY + (bey - shY) * 0.55 + 0.4 * u], [bax + (bex - bax) * 0.85, shY + (bey - shY) * 0.85]], sh(s.armFin, -0.2));
    const hook = s.hook && !support;
    if (hook) { const hc = T >= 3 ? GOLD : STEEL; P.r(bex - 0.9 * u, bey - 0.6 * u, 1.8 * u, 1.1 * u, LEATHER_D); P.l(bex, bey + 0.4 * u, bex + 0.2 * u, bey + 1.6 * u, 0.7 * u, hc); P.l(bex + 0.2 * u, bey + 1.6 * u, bex + 1.3 * u, bey + 1.9 * u, 0.6 * u, hc); P.l(bex + 1.3 * u, bey + 1.9 * u, bex + 1.5 * u, bey + 1.1 * u, 0.6 * u, hc); }
    else if (!support) P.e(bex, bey, 0.95 * u, 0.95 * u, skinD);

    // --- legs, or the fish tail
    if (tail) {
      const tc = tail.col, td = sh(tc, -0.25), belly = tail.belly, fin = tail.fin, w0 = 2.7 * u * b;
      const pts = [[cx + 0.1 * u, hipY - 0.2 * u], [cx + 1.0 * u, hipY + 2.2 * u], [cx + 0.3 * u, fy - 1.5 * u], [cx - 2.4 * u, fy - 0.9 * u + 0.25 * u * sw], [cx - 5.0 * u, fy - 1.7 * u - 0.5 * u * sw], [cx - 7.0 * u, fy - 3.6 * u - 0.9 * u * sw]];
      const wd = [w0, w0 * 0.98, w0 * 0.86, w0 * 0.66, w0 * 0.46];
      const [ex, ey] = pts[5]; // the fin first (its root hides under the tail's end)
      P.p([[ex + 0.4 * u, ey + 0.2 * u], [ex - 2.4 * u, ey - 2.8 * u - sw * 0.3 * u], [ex - 1.0 * u, ey - 0.4 * u], [ex - 3.0 * u, ey + 0.9 * u + sw * 0.3 * u]], sh(fin, -0.12));
      P.p([[ex + 0.2 * u, ey], [ex - 1.8 * u, ey - 2.0 * u - sw * 0.3 * u], [ex - 0.9 * u, ey - 0.3 * u], [ex - 2.2 * u, ey + 0.6 * u + sw * 0.3 * u]], fin);
      for (const q of [-1, 0.2, 1]) P.l(ex, ey, ex - 2.2 * u, ey - 0.9 * u + q * 1.3 * u, 0.5, sh(fin, -0.3));
      if (tail.edge) { P.px(ex - 2.4 * u, ey - 2.8 * u, tail.edge); P.px(ex - 3.0 * u, ey + 0.9 * u, tail.edge); }
      for (let i = 0; i < 5; i++) P.l3(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], wd[i], tc);
      for (let i = 1; i < 5; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1]; P.l(x1, y1 + wd[i] * 0.3, x2, y2 + wd[Math.min(4, i + 1)] * 0.3, Math.max(1, wd[i] * 0.3), belly); } // the pale belly
      for (let i = 0; i < 5; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1]; // scales: little dark arcs in rows
        for (let k = 0; k < 3; k++) { const t = (k + 0.5) / 3, sx = x1 + (x2 - x1) * t, sy = y1 + (y2 - y1) * t - wd[i] * 0.18; P.px(sx, sy, td); P.px(sx + 1, sy + 1, td); if (i < 3) P.px(sx + 1, sy - wd[i] * 0.22, sh(tc, 0.25)); } }
      if (tail.glow) for (let i = 1; i < 5; i++) P.px(pts[i][0], pts[i][1] - wd[i] * 0.1, tail.glow);
      P.p([[cx - 1.2 * u, hipY + 1.2 * u], [cx - 3.0 * u, hipY + 2.6 * u], [cx - 0.8 * u, hipY + 2.4 * u]], sh(fin, -0.1)); // a small hip fin
    } else {
      const leg = (o, front) => {
        const lx = cx + o, col = front ? pants : sh(pants, -0.18), sk = front ? skin : skinD, bc = front ? boots : sh(boots, -0.18);
        const ex = lx + o * 0.15, ey = fy - 1.3 * u, kneeY = hipY + legL * 0.55;
        if (s.peg && front) { P.l3(lx, hipY + 0.4 * u, lx + o * 0.08, kneeY, 2 * u * b * 0.95, col); P.l(lx + o * 0.08, kneeY - 0.2 * u, lx + o * 0.1, fy - 0.3 * u, 1.05 * u, '#8a6a42'); P.l(lx + o * 0.08 + 0.3, kneeY, lx + o * 0.1 + 0.3, fy - 1 * u, 0.4 * u, '#b0905a'); P.r(lx + o * 0.1 - 0.6 * u, fy - 0.9 * u, 1.2 * u, 0.9 * u, '#4a3a2a'); return; }
        const pl = s.pantsLen || 1;
        if (pl < 1) { P.l3(lx, hipY + 0.4 * u, ex, ey, 2 * u * b * 0.82, sk); P.l3(lx, hipY + 0.4 * u, lx + (ex - lx) * pl, hipY + 0.4 * u + (ey - hipY - 0.4 * u) * pl, 2.1 * u * b, col); if (s.pantStripe) P.l(lx, hipY + 1 * u, lx + (ex - lx) * pl * 0.9, hipY + 0.4 * u + (ey - hipY) * pl * 0.9, 0.5, s.pantStripe); }
        else P.l3(lx, hipY + 0.4 * u, ex, ey, 2 * u * b * 0.95, col);
        if (s.feet === 'bare') P.e(lx + 0.6 * u, fy - 0.6 * u, 1.4 * u, 0.7 * u, sk);
        else { P.r(lx - 0.95 * u, fy - 1.7 * u, 2.1 * u * b, 1.7 * u, bc); P.r(lx - 0.95 * u, fy - 0.5, 2.9 * u * b, 1, sh(bc, -0.35)); if (s.cuff) P.r(lx - 1.2 * u, fy - 3.2 * u, 2.6 * u * b, 1.1 * u, front ? s.cuff : sh(s.cuff, -0.2)); }
      };
      leg(-sw * 1.6 * u - 0.6 * u, false); leg(sw * 1.6 * u + 0.6 * u, true);
    }

    // --- torso
    const chestT = tTop + 0.5 * u;
    P.p3([[cx - tW * 0.55, tTop + 0.3 * u], [cx + tW * 0.55, tTop + 0.3 * u], [cx + tW * 0.5, hipY + 0.6 * u], [cx - tW * 0.5, hipY + 0.6 * u]], top);
    if (s.stripes) for (let y = tTop + 1.0 * u; y < hipY - 0.2 * u; y += 1.25 * u) P.r(cx - tW * 0.5, y, tW, Math.max(1, 0.55 * u), s.stripes);
    if (s.chestV) P.p([[cx + tW * 0.02, tTop + 0.3 * u], [cx + tW * 0.42, tTop + 0.3 * u], [cx + tW * 0.24, tTop + 2.0 * u]], skin); // open collar
    if (s.pecs) { P.l(cx - tW * 0.3, tTop + 2.4 * u, cx + tW * 0.05, tTop + 2.6 * u, 0.6, skinD); P.l(cx + tW * 0.12, tTop + 2.6 * u, cx + tW * 0.42, tTop + 2.3 * u, 0.6, skinD); for (let k = 0; k < 3; k++) P.px(cx + tW * 0.05, tTop + 3.3 * u + k * 0.75 * u, skinD); }
    if (s.tattoo) { P.px(cx - tW * 0.2, tTop + 1.6 * u, s.tattoo); P.px(cx - tW * 0.1, tTop + 1.9 * u, s.tattoo); P.px(cx - tW * 0.25, tTop + 2.2 * u, s.tattoo); }
    if (s.scaleArmor) { const sc = s.scaleArmor; P.p3([[cx - tW * 0.5, chestT], [cx + tW * 0.52, chestT], [cx + tW * 0.46, hipY - 0.4 * u], [cx - tW * 0.46, hipY - 0.4 * u]], sc);
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) P.px(cx - tW * 0.38 + k * tW * 0.25 + (r % 2) * tW * 0.12, chestT + 0.7 * u + r * 1.05 * u, sh(sc, -0.35));
      if (s.scaleTrim) P.r(cx - tW * 0.5, chestT, tW * 1.02, Math.max(1, 0.5 * u), s.scaleTrim); }
    if (s.vest) { const vc = s.vest;
      P.p3([[cx - tW * 0.56, tTop + 0.3 * u], [cx - tW * 0.02, tTop + 0.3 * u], [cx - tW * 0.1, hipY + 0.5 * u], [cx - tW * 0.5, hipY + 0.5 * u]], vc);
      P.p3([[cx + tW * 0.2, tTop + 0.3 * u], [cx + tW * 0.56, tTop + 0.3 * u], [cx + tW * 0.5, hipY + 0.5 * u], [cx + tW * 0.26, hipY + 0.5 * u]], vc);
      if (s.vestBtn) for (let k = 0; k < 3; k++) P.px(cx + tW * 0.24, tTop + 1.4 * u + k * 1.2 * u, s.vestBtn); }
    if (s.coat) { const cc = s.coat, ct = s.coatTrim;
      P.p3([[cx - tW * 0.58, tTop + 0.2 * u], [cx + tW * 0.06, tTop + 0.2 * u], [cx - tW * 0.02, hipY + 0.6 * u], [cx - tW * 0.54, hipY + 0.6 * u]], cc);
      P.p3([[cx + tW * 0.3, tTop + 0.2 * u], [cx + tW * 0.58, tTop + 0.2 * u], [cx + tW * 0.54, hipY + 0.6 * u], [cx + tW * 0.36, hipY + 0.6 * u]], cc);
      if (ct) { P.l(cx + tW * 0.06, tTop + 0.3 * u, cx - tW * 0.02, hipY + 0.5 * u, Math.max(1, 0.55 * u), ct); P.l(cx + tW * 0.3, tTop + 0.3 * u, cx + tW * 0.36, hipY + 0.5 * u, Math.max(1, 0.55 * u), ct);
        for (let k = 0; k < 3; k++) P.px(cx + tW * 0.46, tTop + 1.3 * u + k * 1.3 * u, ct); }
      if (s.jabot) { P.e(cx + tW * 0.18, tTop + 0.8 * u, 0.6 * u, 0.7 * u, s.jabot); P.e(cx + tW * 0.2, tTop + 1.6 * u, 0.5 * u, 0.6 * u, sh(s.jabot, -0.08)); } }
    if (s.bandolier) { P.l(cx + tW * 0.42, tTop + 0.4 * u, cx - tW * 0.42, hipY - 0.6 * u, Math.max(1, 0.9 * u), s.bandolier); for (let k = 1; k <= 3; k++) P.r(cx + tW * 0.42 - k * tW * 0.21 - 0.4 * u, tTop + 0.4 * u + k * (hipY - tTop - 1 * u) / 4 - 0.5 * u, 0.9 * u, 1.0 * u, '#c8b890'); }
    if (s.chain) for (let k = 0; k < 6; k++) P.px(cx - tW * 0.4 + k * tW * 0.16, tTop + 0.6 * u + k * 0.75 * u, k % 2 ? STEEL_L : '#6a6e78');
    // belt or sash
    if (s.sash) { P.r(cx - tW * 0.53, hipY - 1.3 * u, tW * 1.06, Math.max(1, 1.6 * u), s.sash); P.r(cx - tW * 0.53, hipY - 0.3 * u, tW * 1.06, 1, sh(s.sash, -0.3));
      P.e(cx - tW * 0.42, hipY - 0.4 * u, 0.8 * u, 0.7 * u, sh(s.sash, 0.1)); P.l(cx - tW * 0.45, hipY, cx - tW * 0.72 - sw * 0.4 * u, hipY + 2.6 * u, 0.9 * u, s.sash); P.l(cx - tW * 0.35, hipY, cx - tW * 0.5 - sw * 0.3 * u, hipY + 2.1 * u, 0.8 * u, sh(s.sash, -0.15)); }
    else if (s.belt !== false) { P.r(cx - tW * 0.52, hipY - 0.7 * u, tW * 1.04, Math.max(1, 1.1 * u), s.belt || LEATHER_D); P.r(cx + tW * 0.02, hipY - 0.9 * u, Math.max(1, 1.4 * u), Math.max(1, 1.4 * u), s.buckle || '#c8a860'); P.px(cx + tW * 0.02 + 0.4 * u, hipY - 0.5 * u, sh(s.buckle || '#c8a860', -0.4)); }
    if (s.kelp) { for (let k = 0; k < 4; k++) P.l(cx - tW * 0.45 + k * tW * 0.3, hipY - 0.6 * u, cx - tW * 0.5 + k * tW * 0.3 + (k % 2 ? 0.5 : -0.4) * u, hipY + 1.6 * u, 0.9 * u, k % 2 ? s.kelp : sh(s.kelp, -0.2)); P.r(cx - tW * 0.52, hipY - 0.9 * u, tW * 1.04, Math.max(1, 0.8 * u), sh(s.kelp, -0.1)); }
    if (s.pistol) { P.r(cx - tW * 0.15, hipY - 2.2 * u, 0.9 * u, 2.4 * u, '#4a2a18'); P.r(cx - tW * 0.15, hipY - 2.4 * u, 2.4 * u, 0.8 * u, IRON); P.px(cx - tW * 0.15, hipY - 0.2 * u, '#c8a050'); }
    if (s.horn) { P.l3(cx - tW * 0.15, hipY + 0.2 * u, cx + tW * 0.42, hipY + 1.5 * u, 1.1 * u, '#e8dcc0'); P.px(cx + tW * 0.46, hipY + 1.6 * u, '#c8a050'); }
    if (s.coat) { // the coat's front skirts over the thighs
      P.p3([[cx - tW * 0.56, hipY - 0.3 * u], [cx - tW * 0.04, hipY - 0.3 * u], [cx - tW * 0.08 + sw * 0.4 * u, hipY + 3.2 * u], [cx - tW * 0.74, hipY + 3.4 * u]], s.coat);
      P.p3([[cx + tW * 0.32, hipY - 0.3 * u], [cx + tW * 0.56, hipY - 0.3 * u], [cx + tW * 0.66 + sw * 0.3 * u, hipY + 2.8 * u], [cx + tW * 0.38 + sw * 0.4 * u, hipY + 3.0 * u]], s.coat);
      if (s.coatTrim) { P.l(cx - tW * 0.74, hipY + 3.3 * u, cx - tW * 0.08 + sw * 0.4 * u, hipY + 3.1 * u, Math.max(1, 0.5 * u), s.coatTrim); P.l(cx + tW * 0.38 + sw * 0.4 * u, hipY + 2.9 * u, cx + tW * 0.66 + sw * 0.3 * u, hipY + 2.7 * u, Math.max(1, 0.5 * u), s.coatTrim); } }
    if (s.shell) { const pc = sh(s.shell, -0.2); P.e3(cx - tW * 0.4, shY - 0.2 * u, 1.6 * u * b, 1.2 * u, pc); for (let k = -1; k <= 1; k++) P.l(cx - tW * 0.4, shY + 0.6 * u, cx - tW * 0.4 + k * 1.1 * u, shY - 0.9 * u, 0.5, sh(pc, -0.3)); }

    // --- head
    if (s.hair && s.hairStyle === 'long') P.p3([[hx - hr * 0.9, hy - hr * 0.6], [hx + hr * 0.2, hy - hr * 0.9], [hx - hr * 0.2 - sw * 0.2 * u, hy + hr * 2.3], [hx - hr * 1.35 - sw * 0.3 * u, hy + hr * 1.9]], s.hair);
    if (s.hair && s.hairStyle === 'flow') { // merfolk hair drifting back as if under water
      P.p3([[hx - hr * 0.9, hy - hr * 0.7], [hx + hr * 0.3, hy - hr * 0.95], [hx - hr * 0.6, hy + hr * 1.2], [hx - hr * 2.4 - sw * 0.3 * u, hy + hr * 1.6], [hx - hr * 2.0, hy + hr * 0.5]], s.hair);
      for (let k = 0; k < 3; k++) P.l(hx - hr * (1.0 + k * 0.35), hy - hr * 0.2 + k * hr * 0.35, hx - hr * (2.1 + k * 0.2) - sw * 0.3 * u, hy + hr * (0.9 + k * 0.3), 0.6, sh(s.hair, 0.25)); }
    // --- the parrot on the back shoulder (behind the head)
    if (s.parrot) { const pr = s.parrot, fx = cx - tW * 0.66, fy2 = shY - 1.5 * u, flap = atk || shoot ? 1 : 0;
      P.l(fx - 0.2 * u, fy2 + 1.2 * u, fx - 1.3 * u, fy2 + 4.6 * u, 0.9 * u, pr.tail); P.l(fx + 0.1 * u, fy2 + 1.2 * u, fx - 0.7 * u, fy2 + 4.9 * u, 0.7 * u, sh(pr.body, -0.15)); // tail feathers
      P.e3(fx, fy2, 1.2 * u, 1.55 * u, pr.body); P.e3(fx + 0.55 * u, fy2 - 1.75 * u, 0.98 * u, 0.92 * u, pr.body);
      if (flap) P.p3([[fx - 0.4 * u, fy2 - 0.6 * u], [fx - 2.6 * u, fy2 - 3.4 * u], [fx - 1.4 * u, fy2 - 3.6 * u], [fx + 0.6 * u, fy2 - 0.4 * u]], pr.wing);
      else P.p3([[fx - 0.6 * u, fy2 - 0.8 * u], [fx + 0.7 * u, fy2 - 0.4 * u], [fx + 0.2 * u, fy2 + 1.4 * u], [fx - 1.0 * u, fy2 + 2.0 * u]], pr.wing);
      P.p([[fx + 1.35 * u, fy2 - 2.1 * u], [fx + 2.2 * u, fy2 - 1.7 * u], [fx + 1.9 * u, fy2 - 1.0 * u], [fx + 1.3 * u, fy2 - 1.3 * u]], '#e8e0c8'); // hooked beak
      P.px(fx + 1.0 * u, fy2 - 2.0 * u, '#ffffff'); P.px(fx + 1.0 * u + 1, fy2 - 2.0 * u, '#140c10');
      P.px(fx - 0.2 * u, fy2 + 1.6 * u, '#3a3030'); P.px(fx + 0.5 * u, fy2 + 1.6 * u, '#3a3030'); }

    P.e(hx + 0.3, hy + 0.3, hr, hr * 1.02, skinD); P.e(hx - 0.2, hy - 0.2, hr - 0.4, hr * 0.98 - 0.4, skin);
    P.e(hx + hr * 0.95, hy + hr * 0.15, hr * 0.28, hr * 0.24, skin); // nose
    if (s.finEar) { const fc = s.finEar; P.p([[hx - hr * 0.35, hy - hr * 0.15], [hx - hr * 1.5, hy - hr * 1.05], [hx - hr * 1.2, hy - hr * 0.1], [hx - hr * 1.65, hy + hr * 0.45], [hx - hr * 0.35, hy + hr * 0.45]], fc);
      for (const q of [-0.7, -0.1, 0.35]) P.l(hx - hr * 0.4, hy + hr * 0.1, hx - hr * 1.35, hy + hr * q, 0.5, sh(fc, -0.3)); }
    else P.e(hx - hr * 0.45, hy + hr * 0.1, hr * 0.26, hr * 0.32, skinD); // ear
    if (s.earring) P.px(hx - hr * 0.45, hy + hr * 0.5, GOLD);
    if (s.gills) for (let k = 0; k < 2; k++) P.l(hx - hr * 0.1 + k * 0.9, hy + hr * 0.75, hx + k * 0.9, hy + hr * 1.15, 0.5, skinD);
    if (s.hair && s.hairStyle !== 'bald' && !s.headgear) { P.e(hx - hr * 0.25, hy - hr * 0.5, hr * 0.98, hr * 0.62, s.hair); P.e(hx - hr * 0.55, hy - hr * 0.1, hr * 0.5, hr * 0.62, s.hair); P.px(hx - hr * 0.3, hy - hr * 0.85, sh(s.hair, 0.35)); }
    else if (s.hair && s.headgear) P.e(hx - hr * 0.6, hy - hr * 0.05, hr * 0.42, hr * 0.5, s.hair); // hair peeking out under the hat
    if (s.beard) { const bl = s.beardLen || 1.6, bt = s.beardTop || 0.1; P.p3([[hx - hr * 0.4, hy + hr * bt], [hx + hr * 1.05, hy + hr * (bt + 0.1)], [hx + hr * 0.7, hy + hr * bl], [hx - hr * 0.05, hy + hr * bl * 0.95], [hx - hr * 0.45, hy + hr * 0.7]], s.beard);
      if (s.beardBraid) { P.l(hx + hr * 0.3, hy + hr * bl * 0.9, hx + hr * 0.25, hy + hr * (bl + 0.7), 0.9 * u, s.beard); P.px(hx + hr * 0.25, hy + hr * (bl + 0.35), s.beardBraid); P.px(hx + hr * 0.25, hy + hr * (bl + 0.7), s.beardBraid); } }
    if (s.mustache) { P.l(hx + hr * 0.45, hy + hr * 0.42, hx + hr * 1.1, hy + hr * 0.4, 0.9, s.mustache); P.px(hx + hr * 1.2, hy + hr * 0.25, s.mustache); P.px(hx + hr * 0.4, hy + hr * 0.3, s.mustache); }
    if (s.stubble) for (let k = 0; k < 4; k++) P.px(hx + hr * (0.1 + k * 0.25), hy + hr * (0.55 + (k % 2) * 0.12), sh(skin, -0.38));
    // face: the eye is a pixel pair facing forward (white behind, black pupil in front) under a brow
    const ex = hx + hr * 0.33 - (hr >= 6 ? 2 : 1) - 0.6, ey = hy + hr * 0.08, ek = hr >= 6 ? 2 : 1;
    const eyeAt = [];
    if (s.eyepatch) { P.r(Math.round(ex), Math.round(ey) - ek + 1, 2 * ek, 2 * ek, '#141010'); P.l(ex, ey - ek + 1, hx - hr * 0.85, hy - hr * 0.6, 0.5, '#141010'); }
    else { const X = Math.round(ex), Y = Math.round(ey); P.r(X, Y, ek, ek, '#ffffff'); P.r(X + ek, Y, ek, ek, '#140c10'); eyeAt.push([X, Y, ek]); }
    P.r(ex - 1.3, ey - 1.2, 3, 1, s.brow || sh(s.hair || skin, -0.35));
    if (!s.beard && !s.mustache) P.px(hx + hr * 0.55, hy + hr * 0.55, sh(skin, -0.45));
    if (s.scar) P.l(hx + hr * 0.1, hy - hr * 0.5, hx + hr * 0.6, hy + hr * 0.3, 0.6, '#a04a4a');
    // headgear
    const hg = s.headgear, hc = s.hatCol;
    if (hg === 'bandana') {
      P.e3(hx - hr * 0.12, hy - hr * 0.58, hr * 1.02, hr * 0.6, hc); P.r(hx - hr * 0.95, hy - hr * 0.48, hr * 1.9, Math.max(1, 0.5 * u), sh(hc, -0.25));
      const kx = hx - hr * 1.0, ky = hy - hr * 0.35; P.e(kx, ky, 0.65 * u, 0.65 * u, hc);
      P.l(kx, ky, kx - hr * 0.85 - sw * 0.3 * u, ky + hr * 0.75, 0.85 * u, hc); P.l(kx, ky, kx - hr * 0.6 - sw * 0.2 * u, ky + hr * 1.05, 0.7 * u, sh(hc, -0.2));
      if (s.hatDots) for (const [p, q] of [[-0.5, -0.75], [0.1, -0.85], [0.5, -0.6], [-0.15, -0.5]]) P.px(hx + hr * p, hy + hr * q, s.hatDots);
      if (s.hatSkull) { P.px(hx + hr * 0.15, hy - hr * 0.72, '#f0ece0'); P.px(hx + hr * 0.15 + 1, hy - hr * 0.72, '#f0ece0'); P.px(hx + hr * 0.15, hy - hr * 0.55, '#f0ece0'); }
    } else if (hg === 'tricorn') {
      const z = s.hatK || 1, by = hy - hr * 0.55, X = (p) => hx + hr * p * z, Y = (q) => by - hr * q * z;
      P.e(hx - hr * 0.1, Y(0.35), hr * 0.85 * z, hr * 0.5 * z, sh(hc, -0.25)); // the crown, mostly hidden by the cocked brim
      P.p3([[X(-1.6), Y(0.5)], [X(-0.9), Y(-0.08)], [X(0.95), Y(-0.08)], [X(1.65), Y(0.45)], [X(0.7), Y(0.72)], [X(0.05), Y(1.22)], [X(-0.75), Y(0.8)]], hc);
      P.l(X(-0.75), Y(0.78), X(0.05), Y(1.18), Math.max(1, 0.5 * u), sh(hc, 0.25)); // a lit edge on the raised corner
      if (s.hatTrim) { const tw = Math.max(1, 0.5 * u); P.l(X(-1.6), Y(0.5), X(-0.75), Y(0.8), tw, s.hatTrim); P.l(X(-0.75), Y(0.8), X(0.05), Y(1.22), tw, s.hatTrim); P.l(X(0.05), Y(1.22), X(0.7), Y(0.72), tw, s.hatTrim); P.l(X(0.7), Y(0.72), X(1.65), Y(0.45), tw, s.hatTrim); }
      if (s.hatSkull) { const sx = X(0.2), sy = Y(0.5); P.r(sx - 0.6 * u, sy - 0.5 * u, 1.3 * u, 1.0 * u, '#f0ece0'); P.px(sx - 0.2 * u, sy - 0.1 * u, '#141010'); P.px(sx + 0.4 * u, sy - 0.1 * u, '#141010'); }
      if (s.plume) { const pc = s.plume; P.l(X(-0.3), Y(0.9), X(-1.1) - sw * 0.2 * u, Y(1.45), 1.1 * u, pc); P.l(X(-1.1) - sw * 0.2 * u, Y(1.45), X(-1.75), Y(1.0), 0.8 * u, pc); if (s.plume2) P.l(X(-0.2), Y(0.85), X(-0.85), Y(1.2), 0.7 * u, s.plume2); }
    } else if (hg === 'cap') { // a knitted sailor's cap with a rolled brim
      P.e3(hx - hr * 0.15, hy - hr * 0.5, hr * 1.0, hr * 0.72, hc); P.r(hx - hr * 0.95, hy - hr * 0.42, hr * 1.95, Math.max(1, 0.8 * u), sh(hc, -0.2)); P.e(hx - hr * 0.8, hy - hr * 1.0, 0.6 * u, 0.6 * u, sh(hc, 0.2));
    } else if (hg === 'shellhelm') { // a nautilus shell worn as a helm, with a fin crest
      P.e3(hx - hr * 0.1, hy - hr * 0.5, hr * 1.08, hr * 0.74, hc); P.r(hx - hr * 1.0, hy - hr * 0.3, hr * 2.0, Math.max(1, 0.55 * u), sh(hc, -0.3));
      for (let k = 0; k < 4; k++) P.l(hx - hr * 0.8 + k * hr * 0.5, hy - hr * 0.35, hx - hr * 0.6 + k * hr * 0.42, hy - hr * 1.05, 0.5, sh(hc, -0.28));
      P.p([[hx - hr * 0.7, hy - hr * 1.0], [hx - hr * 1.5, hy - hr * 1.9], [hx + hr * 0.2, hy - hr * 1.15]], s.crest || '#7ae0d0');
    } else if (hg === 'shellcrown') { // little spiral shells and spikes of coral, a pearl at the front
      for (let k = 0; k < 4; k++) { const x0 = hx - hr * 0.7 + k * hr * 0.5; P.p([[x0 - 0.6 * u, hy - hr * 0.62], [x0 + 0.1 * u, hy - hr * (1.25 + (k % 2) * 0.35)], [x0 + 0.7 * u, hy - hr * 0.62]], k % 2 ? hc : sh(hc, -0.15)); }
      P.r(hx - hr * 0.8, hy - hr * 0.7, hr * 1.7, Math.max(1, 0.6 * u), sh(hc, -0.2)); P.e(hx + hr * 0.45, hy - hr * 0.72, 0.6 * u, 0.6 * u, '#f4f0ff');
    }

    // --- front arm and weapon
    const sleeve = s.armSkin ? skin : (s.sleeve || top);
    if (!un) {
      if (wk === 'cutlass') cutlass(P, handX, handY, wa, u, T, s);
      else if (wk === 'musket') musket(P, handX, handY, wa, u, T);
      else if (wk === 'pole') pole(P, handX, handY, wa, u, T, s.poleHead);
    }
    if (s.armFin) P.p([[fsx + (handX - fsx) * 0.45, shY + (handY - shY) * 0.45], [fsx + (handX - fsx) * 0.55 - 1.6 * u, shY + (handY - shY) * 0.55 + 0.5 * u], [fsx + (handX - fsx) * 0.88, shY + (handY - shY) * 0.88]], s.armFin);
    P.l3(fsx, shY, handX, handY, 1.9 * u * b, sleeve);
    if (s.cuffs) { const cx2 = fsx + (handX - fsx) * 0.82, cy2 = shY + (handY - shY) * 0.82; P.e(cx2, cy2, 1.15 * u, 1.15 * u, s.cuffs); }
    if (s.bracer) P.l(fsx + (handX - fsx) * 0.62, shY + (handY - shY) * 0.62, fsx + (handX - fsx) * 0.9, shY + (handY - shY) * 0.9, 2 * u * b * 0.85, s.bracer);
    P.e(handX, handY, 0.95 * u, 0.95 * u, skin);
    let orb = null;
    if (!un && wk === 'staff') orb = coral(P, handX, handY, wa, u, T);
    if (support && (shoot || !atk)) P.e(support[0], support[1], 0.9 * u, 0.9 * u, skinD); // the back hand on the stock / shaft
    if (wk === 'musket' && shoot && !un) P.e(handX + wdx * 9.2 * u, handY + wdy * 9.2 * u - 0.4 * u, 0.9 * u, 0.8 * u, '#ffe8a0'); // the flash at the muzzle

    A.finish(c, { seed: h * 13 + ph * 3 + T * 101 + (s.seed || 0) + (atk || 0) * 7 + (shoot ? 29 : 0), noise: s.noise || 0.06, grad: 0.1 });
    { const g2 = c.getContext('2d'); // the shading pass dims the eye a touch: put back pure white and black wherever it still shows
      for (const [X, Y, k] of eyeAt) { const d = g2.getImageData(X, Y, 2 * k, 1).data, j = 4 * k;
        if (d[3] && d[j + 3] && d[0] > 190 && d[1] > 190 && d[2] > 190 && d[j] + d[j + 1] + d[j + 2] < 70) { g2.fillStyle = '#ffffff'; g2.fillRect(X, Y, k, k); g2.fillStyle = '#140c10'; g2.fillRect(X + k, Y, k, k); } } }
    if (orb) glowPx(c, orb[0], orb[1], orb[2] * 2.6, '#5ac8ff', shoot || atk ? 0.7 : 0.45);
    if (wk === 'musket' && shoot && !un) glowPx(c, handX + wdx * 9.2 * u, handY + wdy * 9.2 * u, 2.4 * u, '#ffb040', 0.6);
    if (s.tail && s.tail.glow) glowPx(c, cx - 2.4 * u, fy - 1.2 * u, 3 * u, s.tail.glow, 0.25);
    const topY = s.headgear === 'tricorn' ? hy - hr * 1.6 : hy - hr * 1.1;
    // where the body bends, for the ragdoll (js/ragdoll.js): relative to the feet anchor (a fish tail folds like a robe)
    const rl = (x, y) => [x - cx, y - fy], lgJ = (o) => { const lx = cx + o, ex2 = lx + o * 0.15; return [rl(lx, hipY + 0.3 * u), rl((lx + ex2) / 2, hipY + legL * 0.55), rl(ex2, fy - 1.3 * u)]; };
    const [jhB, jkB, jfB] = lgJ(-sw * 1.6 * u - 0.6 * u), [jhF, jkF, jfF] = lgJ(sw * 1.6 * u + 0.6 * u);
    const joints = { neck: rl((cx + hx) / 2, tTop + 0.2 * u), pelvis: rl(cx, hipY), head: rl(hx, hy), hr, tw: tW * 0.52, aw: 0.95 * u * b, lw: 0.95 * u * b, robe: tail ? true : undefined,
      shF: rl(fsx, shY), elF: rl((fsx + handX) / 2, (shY + handY) / 2), haF: rl(handX, handY), shB: rl(bax, shY), elB: rl((bax + bex) / 2, (shY + bey) / 2), haB: rl(bex, bey),
      hipF: tail ? null : jhF, knF: tail ? null : jkF, ftF: tail ? null : jfF, hipB: tail ? null : jhB, knB: tail ? null : jkB, ftB: tail ? null : jfB,
      wpn: wk && !un && !two ? { at: rl(handX, handY), dir: [wdx, wdy], w: 0.7 * u } : undefined };
    return { c, ax: cx, ay: fy, h: fy - topY, face: { x: hx + hr * 0.2, y: hy, r: hr * 1.15 }, joints };
  }

  // ---------- specs per tier ----------
  const SKINS = ['#d8a070', '#c08860', '#a87050', '#e0b088'];
  const PIRATE = {
    pirate_deckhand: (T) => Object.assign({ h: 15.5, skin: SKINS[0], hair: '#3a2818', weapon: 'cutlass', seed: 3, stubble: true, pants: '#3a4a6a', headgear: 'bandana' },
      T === 1 ? { top: '#e8e0d0', stripes: '#c83a3a', chestV: true, pantsLen: 0.62, feet: 'bare', hatCol: '#c83a3a', belt: '#4a3020' }
      : T === 2 ? { top: '#e8e0d0', stripes: '#2a4a8a', vest: '#5a3a22', hatCol: '#2a4a8a', hatDots: '#f0ece0', earring: true, boots: '#3a2a1a', sash: '#a02a2a', pants: '#2a2a3a' }
      : { top: '#e8e0d0', stripes: '#2a2a36', vest: '#2a1a2a', vestBtn: GOLD, hatCol: '#1a1a22', hatSkull: true, earring: true, scar: true, sash: '#b8202a', pistol: true, boots: '#1e1610', cuff: '#3a2a1a', pants: '#2a2430' }),
    pirate_musketeer: (T) => Object.assign({ h: 15.5, skin: SKINS[1], hair: '#5a3a20', weapon: 'musket', seed: 5, pants: '#4a3a2a', boots: '#3a2818' },
      T === 1 ? { top: '#7a5a3a', headgear: 'cap', hatCol: '#7a2a2a', bandolier: LEATHER_D, stubble: true }
      : T === 2 ? { top: '#3a4a5a', vest: '#2a2a2a', headgear: 'tricorn', hatCol: '#2a2420', hatK: 0.82, bandolier: LEATHER_D, horn: true, earring: true }
      : { top: '#e0d8c8', coat: '#2e3a2a', coatTrim: '#c8a050', headgear: 'tricorn', hatCol: '#1e1a18', hatK: 0.9, hatTrim: '#c8a050', plume: '#e8e0d0', eyepatch: true, horn: true, bandolier: '#3a2418', cuff: '#2a2018', mustache: '#3a2418' }),
    pirate_bosun: (T) => Object.assign({ h: 18, build: 1.3, head: 1.1, skin: '#b8805a', hair: '#2a1a12', beard: '#3a2418', beardLen: 1.55, beardTop: 0.32, eyepatch: T >= 2, weapon: 'pole', grip: 'hookpole', poleHead: 'hook', hook: true, peg: true, seed: 7, armSkin: true, top: '#b8805a', pecs: true, pants: '#2a2a3a', boots: '#2a2018', tattoo: '#2a4a7a' },
      T === 1 ? { vest: '#3a4a5a', headgear: 'bandana', hatCol: '#b83a2a', belt: '#3a2a1a' }
      : T === 2 ? { vest: '#5a2a2a', headgear: 'bandana', hatCol: '#c8b890', chain: true, earring: true, sash: '#3a3a5a' }
      : { vest: '#1a1010', vestBtn: GOLD, headgear: 'bandana', hatCol: '#1a1414', hatSkull: true, chain: true, earring: true, beardBraid: GOLD, sash: '#6a1a1a', scar: true }),
    pirate_captain: (T) => Object.assign({ h: 17.5, build: 1.08, skin: SKINS[3], hair: '#1a1412', hairStyle: 'long', mustache: '#1a1412', weapon: 'cutlass', seed: 11, top: '#e8e0d0', jabot: '#f4f0e8', headgear: 'tricorn', boots: '#1a1412', cuff: '#2a2018', pants: '#2a2430', belt: '#1e1610', buckle: GOLD },
      T === 1 ? { coat: '#7a2a22', coatTrim: '#a08040', hatCol: '#1e1a1c', cuffs: '#5a1a16', parrot: { body: '#2a9a4a', wing: '#1e6a8a', tail: '#d8c030' } }
      : T === 2 ? { coat: '#8a1a1e', coatTrim: GOLD, hatCol: '#1a1416', hatTrim: GOLD, hatSkull: true, cuffs: '#6a1216', earring: true, parrot: { body: '#d83a2a', wing: '#2a6ad8', tail: '#2a6ad8' } }
      : { coat: '#5a0e18', coatTrim: GOLD, hatCol: '#141012', hatTrim: GOLD, hatSkull: true, hatK: 1.08, plume: '#f4f0e8', plume2: '#c8202a', cuffs: GOLD, earring: true, scar: true, sash: '#1e1a40', parrot: { body: '#e8302a', wing: '#2a7ae8', tail: '#ffd23a' } }),
    merfolk_warrior: (T) => Object.assign({ h: 16.5, build: 1.05, skin: '#6aa8a0', hair: '#1e4a3a', hairStyle: 'flow', finEar: '#7ae0d0', gills: true, armSkin: true, top: '#6aa8a0', pecs: true, armFin: '#5ac8b8', weapon: 'pole', poleHead: 'trident', belt: false, seed: 13, brow: '#1e3a30',
      tail: { col: '#2a7a8a', belly: '#9ad8c8', fin: '#7ae0d0' } },
      T === 1 ? { kelp: '#3a7a3a' }
      : T === 2 ? { kelp: '#2a6a3a', shell: '#e8b8a0', scaleArmor: '#3a8a9a', headgear: 'shellhelm', hatCol: '#e8c8b0', crest: '#7ae0d0', tail: { col: '#2a6a8a', belly: '#9ad8c8', fin: '#6ad0e0' } }
      : { kelp: '#1e5a3a', shell: '#f0d8a0', scaleArmor: '#1e6a8a', scaleTrim: GOLD, headgear: 'shellhelm', hatCol: '#f0d8a0', crest: '#ffd23a', tail: { col: '#1e5a7a', belly: '#8ac8d8', fin: '#5ac0e8', edge: GOLD } }),
    merfolk_tidecaller: (T) => Object.assign({ h: 16.5, build: 0.92, skin: '#8ac0c8', hair: '#2a3a6a', hairStyle: 'flow', finEar: '#c8a8ff', gills: true, armSkin: true, top: '#8ac0c8', armFin: '#b8a0f0', weapon: 'staff', belt: false, seed: 17, brow: '#2a3050',
      tail: { col: '#5a4a9a', belly: '#b8a8e0', fin: '#c8a8ff' } },
      T === 1 ? { scaleArmor: '#4a6a9a', kelp: '#3a6a5a' }
      : T === 2 ? { scaleArmor: '#3a5a9a', scaleTrim: '#e8d8f8', kelp: '#2a5a5a', headgear: 'shellcrown', hatCol: '#f0c8d8', tail: { col: '#4a3a8a', belly: '#b0a0e0', fin: '#d0b0ff' } }
      : { scaleArmor: '#2a2a6a', scaleTrim: '#a0f0ff', kelp: '#1e4a4a', headgear: 'shellcrown', hatCol: '#e8e0ff', shell: '#d8c8f8', tail: { col: '#2e2a6a', belly: '#9a90d8', fin: '#a0e8ff', edge: '#a0f0ff', glow: '#5ac8ff' } }),
  };
  for (const id of Object.keys(PIRATE)) A.register(id, (p, t) => sailor(PIRATE[id](t), p), { shoot: id === 'pirate_musketeer' || id === 'merfolk_tidecaller' });

  // ---------- the kraken's tentacle: a segmented, sucker-lined limb rising over the rail ----------
  // pose: walk 0-3 (swaying, coiling), atk 1 (reared up high), atk 2 (slammed down ahead). The base is the ground point.
  const TCOL = [{ c: '#8a3050', u: '#e8a0b0', sp: '#5a1a34' }, { c: '#7a1e3a', u: '#e090a0', sp: '#4a0e22', barn: true }, { c: '#4a1e5a', u: '#c890d8', sp: '#2a0e3a', barn: true, lum: '#5af0ff' }];
  // Where the rails sit relative to an arm's ground point (js/sea.js layout): a near arm stands 11 px below the near
  // rail's cap with the waterline 6 px under it; a far arm touches the deck at the foot of the far bulwark, whose cap is
  // 19 px up. Arms are as thick as the kraken's own (TW: base thickness by tier), tapering to a fine curling tip.
  // (RAILS in battlefield px; the sprite is painted in art px, G.SCALE (K) battlefield px each, so they're divided by K)
  const RAILS = { near: { cap: 11 / K, water: 6 / K }, far: { cap: 19 / K } }, TW = [9, 10.8, 12.6], drapeX = (w0) => -(w0 * 0.75 + 1);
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
      const yc = capYa(w0), xd = drapeX(w0), r = -xd / 2; // up from the sea out of sight behind the bulwark: only its back shows, rounded over the cap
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
    // shadow, body, lit back; the pale underside of the curl, lined with suckers along the free end (the root's press against the hull)
    const n = path.length - 1, Q = path.map(([x, y]) => [x + ox, y + oy]), wd = (i) => path[i][2];
    const nrm = (i) => { const [xa, ya] = Q[Math.max(0, i - 1)], [xb2, yb] = Q[Math.min(n, i + 1)], d = Math.hypot(xb2 - xa, yb - ya) || 1; return [-(yb - ya) / d, (xb2 - xa) / d]; };
    for (let i = 0; i <= n; i++) { const [px, py] = Q[i], r = wd(i) / 2; P.e(px + 0.5, py + 0.6, r, r, C.sp); }
    for (let i = 0; i <= n; i++) { const [px, py] = Q[i], r = wd(i) / 2; P.e(px - 0.2, py - 0.2, r * 0.92, r * 0.92, C.c); }
    for (let i = 0; i < n; i++) { const [nx, ny] = nrm(i), r = wd(i) / 2, [p1x, p1y] = Q[i], [p2x, p2y] = Q[i + 1];
      P.l(p1x - nx * r * 0.45, p1y - ny * r * 0.45, p2x - nx * r * 0.45, p2y - ny * r * 0.45, Math.max(0.6, r * 0.32), sh(C.c, 0.22)); }
    for (let i = 0; i < n; i++) { const [nx, ny] = nrm(i), r = wd(i) / 2, [p1x, p1y] = Q[i], [p2x, p2y] = Q[i + 1], f = Math.min(1, Math.max(0, (i - nRoot + 6) / 6)); // the underside widens into view as the arm leaves the rail
      P.l(p1x + nx * r * (0.72 - f * 0.22), p1y + ny * r * (0.72 - f * 0.22), p2x + nx * r * (0.72 - f * 0.22), p2y + ny * r * (0.72 - f * 0.22), Math.max(0.7, r * (0.2 + f * 0.3)), f > 0.5 ? C.u : sh(C.u, -0.15)); }
    for (let i = nRoot + 1; i < n - 1; i += 2) { const [nx, ny] = nrm(i), r = wd(i) / 2, [px, py] = Q[i], sr = Math.max(0.6, r * 0.3), qx = px + nx * r * 0.78, qy = py + ny * r * 0.78;
      P.e(qx, qy, sr + 0.3, sr + 0.3, sh(C.u, -0.25)); P.e(qx - 0.15, qy - 0.15, sr, sr, sh(C.u, 0.15)); if (r > 1.6) P.px(qx, qy, sh(C.u, -0.5));
      if (T >= 3 && (i - nRoot) % 4 === 1) P.px(px + nx * r * 0.95, py + ny * r * 0.95, '#f0f0f0'); } // hooked suckers
    for (let i = 2; i < n - 1; i += 2) { const [nx, ny] = nrm(i), r = wd(i) / 2, [px, py] = Q[i]; P.l(px - nx * r * 0.85, py - ny * r * 0.85, px + nx * r * 0.2, py + ny * r * 0.2, 0.5, sh(C.c, -0.28)); } // segment rings
    for (let i = 1; i < n; i++) { if (R() < 0.6) { const [nx, ny] = nrm(i), r = wd(i) / 2, [px, py] = Q[i], q = 0.2 + R() * 0.5; P.px(px - nx * r * q, py - ny * r * q, R() < 0.5 ? sh(C.c, -0.3) : sh(C.c, 0.3)); } } // mottling
    for (let i = 3; i < n; i += 5) { const [nx, ny] = nrm(i), r = wd(i) / 2, [px, py] = Q[i]; P.px(px - nx * r * 0.55, py - ny * r * 0.55, '#ffffff'); } // wet sheen
    if (C.barn) for (const i of [2, 5, nRoot + 2]) { const [nx, ny] = nrm(i), r = wd(i) / 2, [px, py] = Q[i]; P.e(px - nx * r * 0.5, py - ny * r * 0.5, 1.1, 0.9, '#c8c0b0'); P.px(px - nx * r * 0.5, py - ny * r * 0.5, '#6a6458'); }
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
    const W = 132 * k, Hh = 70 * k, [c, g, P] = cv(W, Hh);
    const s0 = Math.sin(ph * PI / 2), c0 = Math.abs(Math.cos(ph * PI / 2)), fy = Hh - 3;
    const cx = W * 0.38 + (atk === 2 ? 2 * k : 0), heave = (atk ? 0 : c0 * 1.2 - 0.6) * k; // the shell rises as the flippers push
    const sy = fy - 21 * k - heave, srx = 33 * k, sry = 22 * k; // the shell's centre and radii
    const skin = C.skin, skinD = sh(skin, -0.28);
    // far flippers first (in shadow)
    const flip = (x, y, a, len, wdt, col) => { const [dx, dy] = dirOf(a), nx = -dy, ny = dx;
      P.p([[x - nx * wdt * 0.5, y - ny * wdt * 0.5], [x + dx * len * 0.55 - nx * wdt * 0.62, y + dy * len * 0.55 - ny * wdt * 0.62], [x + dx * len, y + dy * len], [x + dx * len * 0.6 + nx * wdt * 0.3, y + dy * len * 0.6 + ny * wdt * 0.3], [x + nx * wdt * 0.5, y + ny * wdt * 0.5]], col);
      P.l(x + dx * len * 0.2, y + dy * len * 0.2, x + dx * len * 0.85, y + dy * len * 0.85, 0.6, sh(col, 0.18));
      for (const t of [0.5, 0.75]) P.px(x + dx * len * t - nx * wdt * 0.3, y + dy * len * t - ny * wdt * 0.3, sh(col, -0.3)); };
    const fA = atk ? 0.9 : 0.95 + s0 * 0.35, rA = atk ? 2.4 : 2.45 - s0 * 0.3;
    flip(cx + 20 * k, sy + 8 * k, fA + 0.25, 20 * k, 9 * k, sh(skinD, -0.1)); // far front flipper
    flip(cx - 22 * k, sy + 9 * k, rA - 0.2, 14 * k, 7 * k, sh(skinD, -0.1)); // far rear flipper
    // tail: short, thick, ridged with spikes
    const tx0 = cx - 30 * k, ty0 = sy + 7 * k, tw = s0 * 1.5 * k;
    P.p([[tx0 + 4 * k, ty0 - 4 * k], [tx0 - 12 * k, ty0 + 3 * k + tw], [tx0 - 16 * k, ty0 + 6 * k + tw], [tx0 - 8 * k, ty0 + 6 * k], [tx0 + 4 * k, ty0 + 5 * k]], skin);
    for (let i = 0; i < 3; i++) P.p([[tx0 - 2 * k - i * 4.5 * k, ty0 - 1.5 * k + i * 2 * k + tw * i / 3], [tx0 - 4 * k - i * 4.5 * k, ty0 - 5 * k + i * 2 * k + tw * i / 3], [tx0 - 5 * k - i * 4.5 * k, ty0 + i * 2 * k + tw * i / 3]], C.spike);
    // neck and head: drawn back (atk 1), lunging (atk 2), or swaying with the stride
    const nb = [cx + 26 * k, sy + 2 * k], hd = atk === 1 ? [cx + 36 * k, sy - 15 * k] : atk === 2 ? [cx + 52 * k, sy - 2 * k] : [cx + 44 * k + s0 * 1.2 * k, sy - 6 * k - c0 * 1 * k];
    const nm = [(nb[0] + hd[0]) / 2 + (atk === 1 ? -3 * k : 0), (nb[1] + hd[1]) / 2 + 3 * k];
    P.l3(nb[0], nb[1], nm[0], nm[1], 14 * k, skin); P.l3(nm[0], nm[1], hd[0], hd[1], 11 * k, skin);
    P.l(nb[0] + 1 * k, nb[1] + 4 * k, nm[0] + 1 * k, nm[1] + 4 * k, 4 * k, C.belly); P.l(nm[0] + 1 * k, nm[1] + 3.5 * k, hd[0], hd[1] + 3 * k, 3.2 * k, C.belly); // throat plates
    for (let i = 0; i < 4; i++) { const t = (i + 0.5) / 4, px = nb[0] + (hd[0] - nb[0]) * t, py = nb[1] + (hd[1] - nb[1]) * t - 5 * k; P.p([[px - 2 * k, py + 1.5 * k], [px - 0.5 * k, py - 3.5 * k], [px + 1.5 * k, py + 1.2 * k]], sh(C.rim, 0.1)); } // a fin crest down the neck
    // the head: a long draconic skull with swept horns, a frill and heavy jaws
    const [hx, hy] = hd, jaw = atk === 1 ? 0.35 : atk === 2 ? 0.75 : 0.06, ha = atk === 1 ? -0.25 : atk === 2 ? 0.1 : 0;
    const R2 = (px, py) => [hx + px * Math.cos(ha) - py * Math.sin(ha), hy + px * Math.sin(ha) + py * Math.cos(ha)];
    const hk = k * 1.35, poly = (pp, col) => P.p(pp.map(([p, q]) => R2(p * hk, q * hk)), col);
    poly([[-5, -3], [-8, -9], [-1, -5]], C.horn); poly([[-3, -4], [-10, -12], [-11, -11], [-2, -6]], sh(C.horn, -0.12)); // swept-back horns
    poly([[-6, -5], [-9, 0], [-6, 3], [-3, -1]], sh(C.rim, -0.05)); // frill
    poly([[-4, -5], [4, -6], [11, -4], [14, -1], [13, 1], [4, 1], [-4, 2]], skin); // skull and snout
    poly([[-3, -4], [6, -5], [12, -2.5], [5, -3]], sh(skin, 0.18)); // brow highlight
    const jr = jaw * 6, kk = k; { const k = hk; // lower jaw swings open
    poly([[-3, 1.5], [4, 1.5 + jr * 0.3], [12, 1 + jr], [12, 2.5 + jr], [4, 4 + jr * 0.5], [-3, 4]], sh(skin, -0.1));
    if (jaw > 0.2) { poly([[0, 1.5], [12, 0.8], [12, 1.2 + jr], [0, 2.8]], '#5a1424'); for (let i = 0; i < 4; i++) { const [p1, q1] = R2((3 + i * 2.5) * k, 1.2 * k); P.px(p1, q1, '#f4f0e0'); const [p2, q2] = R2((3.6 + i * 2.5) * k, (1.2 + jr * 0.85) * k); P.px(p2, q2, '#f4f0e0'); } }
    const [nx0, ny0] = R2(13 * k, -1.8 * k); P.px(nx0, ny0, '#1a2018'); // nostril
    var [ex0, ey0] = R2(3.5 * k, -3.2 * k); P.e(ex0, ey0, 1.4 * k, 1.0 * k, '#1a1414'); P.e(ex0 + 0.2 * k, ey0, 1.0 * k, 0.75 * k, C.eye); P.r(ex0 + 0.1 * k, ey0 - 0.7 * k, Math.max(1, 0.45 * k), 1.4 * k, '#140c10'); }
    // near rear flipper, then the shell over the body, then the near front flipper
    flip(cx - 18 * k, sy + 11 * k, rA, 15 * k, 8 * k, skinD);
    P.e(cx, sy + 9 * k, srx * 0.96, 8 * k, C.belly); P.e(cx, sy + 10.5 * k, srx * 0.9, 5.5 * k, sh(C.belly, -0.2)); // the plastron's edge under the shell
    P.e(cx + 0.6, sy + 0.8, srx, sry, sh(C.shell, -0.4)); P.e(cx - 0.4, sy - 0.6, srx - 1.2, sry - 1.4, sh(C.shell, -0.12)); P.e(cx - 1.2, sy - 1.6, srx - 4, sry - 4.5, C.shell);
    // scutes: a ring of plates around a central row, outlined in the rim colour
    const scute = (x, y, r) => { const pp = []; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + PI / 6; pp.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.72]); } P.p(pp, sh(C.shell, -0.45)); P.p(pp.map(([p, q]) => [x + (p - x) * 0.8 - 0.3, y + (q - y) * 0.8 - 0.3]), sh(C.shell, 0.1)); P.p(pp.map(([p, q]) => [x - r * 0.12 + (p - x) * 0.42, y - r * 0.12 + (q - y) * 0.42]), sh(C.shell, 0.24)); P.px(x - r * 0.3, y - r * 0.3, sh(C.rim, 0.3)); };
    for (const [ox, oy, r] of [[-22, 4, 6], [-8, 5, 7], [7, 5, 7], [21, 4, 6], [-15, -6, 7.5], [0, -10, 8], [15, -6, 7.5]]) scute(cx + ox * k, sy + oy * k, r * k);
    // marginal scutes: little tiles around the rim, then the spikes along the ridge and the rim
    for (let i = 0; i < 13; i++) { const a = PI * (0.05 + i * 0.9 / 12), x = cx - Math.cos(a) * srx * 0.98, y = sy + 9 * k - Math.sin(a) * 2.5 * k; P.r(x - 2 * k, y - 1.4 * k, 3.6 * k, 2.6 * k, sh(C.rim, -0.35)); P.r(x - 1.8 * k, y - 1.3 * k, 3.0 * k, 1.9 * k, i % 2 ? C.rim : sh(C.rim, -0.12)); }
    const spike = (x, y, hgt, w, lean) => { P.p([[x - w, y], [x + lean, y - hgt], [x + w, y]], C.spike); P.p([[x - w * 0.3, y - hgt * 0.2], [x + lean, y - hgt], [x + w * 0.2, y - hgt * 0.3]], sh(C.spike, 0.2)); P.e(x, y, w * 1.1, w * 0.5, sh(C.shell, -0.3)); };
    const sp = T >= 3 ? [[-20, -10, 7], [-9, -15, 9], [3, -16, 10], [15, -12, 8], [25, -5, 6]] : T >= 2 ? [[-17, -11, 6], [-5, -15, 8], [8, -15, 8], [19, -10, 6]] : [[-13, -13, 6], [0, -16, 7], [13, -13, 6]];
    for (const [ox, oy, hgt] of sp) spike(cx + ox * k, sy + (oy - 3) * k, hgt * k, 2.1 * k, -1.2 * k);
    for (const ox of [-27, -18, 18, 27]) spike(cx + ox * k, sy + (Math.abs(ox) > 20 ? 4 : -2) * k, 3.4 * k, 1.4 * k, -0.6 * k);
    if (C.barn) for (const [ox, oy] of [[-24, 2], [-20, 6], [22, 1], [10, 8], [-4, 9]]) { P.e(cx + ox * k, sy + oy * k, 1.3 * k, 1.0 * k, '#d0c8b8'); P.px(cx + ox * k, sy + oy * k, '#5a544a'); }
    if (C.coral) for (const [ox, oy, q] of [[-26, -2, 1], [24, -3, -1]]) { const x0 = cx + ox * k, y0 = sy + oy * k; P.l(x0, y0, x0 + q * 2 * k, y0 - 5 * k, 1.1 * k, '#e86a7a'); P.l(x0 + q * 1 * k, y0 - 2.5 * k, x0 + q * 3.5 * k, y0 - 3.5 * k, 0.9 * k, '#f08a9a'); }
    // seaweed draped over the rim
    for (const ox of [-16, 5, 19]) { P.l(cx + ox * k, sy + 7 * k, cx + (ox - 1) * k, sy + 12 * k + s0 * 0.8 * k, 1.1 * k, '#3a7a3a'); }
    flip(cx + 18 * k, sy + 10 * k, fA, 22 * k, 10 * k, skin); // near front flipper
    for (let i = 0; i < 3; i++) P.px(cx + 18 * k + Math.cos(fA) * 21 * k - i * 1.2 * k, sy + 10 * k + Math.sin(fA) * 21 * k + i * 0.4 * k, '#e8dcc0'); // claws at the flipper's edge
    A.finish(c, { seed: 610 + T * 19 + ph * 3 + atk * 13, noise: 0.07, outline: '#0a1410' });
    glow(c, ex0 + 0.2 * hk, ey0, 2.2 * hk, C.eye, T >= 3 ? 0.6 : 0.35);
    if (C.lum) for (const [ox, oy] of [[-14, -4], [0, -7], [14, -4]]) glow(c, cx + ox * k, sy + oy * k, 2.4 * k, C.lum, 0.3);
    if (atk === 2) for (let i = 0; i < 3; i++) { const [p, q] = R2((15 + i * 2) * hk, (0.5 + jr * 0.4) * hk); glowPx(c, p * K, q * K, 2.2 * k * K, '#e8f4ff', 0.28); } // steam curling from the jaws
    const top = Math.min(sy - sry - 3 * k, hd[1] - 12 * k);
    return { c, ax: cx * K, ay: fy * K, h: (fy - top) * K, face: { x: hx * K, y: hy * K, r: 8 * k * K } };
  }
  A.register('dragon_turtle', (p, t) => dturtle(p, t));

  // ---------- units (enemy-only: never in shops, packs, summons or random armies) ----------
  if (G.RACES && !G.RACES.Merfolk) G.RACES.Merfolk = '#4ab8b0'; // card frame / race chip colour (no trait: they never join an army)
  const eo = { hidden: true, enemyOnly: true };
  Object.assign(G.UNITS, {
    pirate_deckhand: Object.assign({ name: 'Pirate Deckhand', tierNames: ['Pirate Deckhand', 'Cutthroat', 'Corsair'], race: 'Humans', cls: 'brawler', rarity: 'common', count: 2, hp: 24, atk: 4, armor: 5, range: 10, speed: 34, aspd: 0.9, cost: 1,
      sprite: 'pirate_deckhand', weapon: 'sword', body: 'biped', foot: [2, 'bare'], ability: { id: 'pounce', mana: 45, name: 'Boarding Leap', desc: 'Leaps onto the weakest enemy nearby, cutlass first.' } }, eo),
    pirate_musketeer: Object.assign({ name: 'Pirate Musketeer', tierNames: ['Pirate Musketeer', 'Sharpshooter', 'Deadeye'], race: 'Humans', cls: 'marksman', rarity: 'uncommon', count: 1, hp: 20, atk: 9, armor: 0, range: 110, speed: 28, aspd: 2.1, cost: 1,
      sprite: 'pirate_musketeer', weapon: 'bow', ranged: true, proj: 'rock', body: 'biped', foot: [2, 'boot'], passive: 'musket_smoke', ability: { id: 'aimed', mana: 50, name: 'Steady Aim', desc: 'Braces and fires a heavy ball for triple damage (T3: it punches through the line).' } }, eo),
    pirate_bosun: Object.assign({ name: 'Pirate Bosun', tierNames: ['Pirate Bosun', 'Quartermaster', 'Dread Bosun'], race: 'Humans', cls: 'tank', rarity: 'rare', count: 1, hp: 80, atk: 9, armor: 15, range: 16, speed: 26, aspd: 1.3, cost: 2,
      sprite: 'pirate_bosun', weapon: 'spear', body: 'biped', foot: [3, 'boot'], ability: { id: 'bosun_hook', mana: 55, name: 'Haul In', desc: 'Hurls his boarding hook at a distant foe and drags it across the deck to him, stunned.', up: ['T2: Harder yank.', 'T3: Drags two foes in, one after the other.'] } }, eo),
    pirate_captain: Object.assign({ name: 'Pirate Captain', tierNames: ['Pirate Captain', 'Dread Captain', 'Pirate Lord'], race: 'Humans', cls: 'brawler', rarity: 'epic', count: 1, hp: 130, atk: 14, armor: 15, range: 12, speed: 32, aspd: 1.0, cost: 3,
      sprite: 'pirate_captain', weapon: 'sword', body: 'biped', foot: [2, 'boot'], ability: { id: 'broadside', mana: 70, name: 'Broadside!', desc: 'Signals his ship: its cannons fire a salvo into your ranks, and his crew fights harder for a few seconds.', up: ['T2: Four cannonballs.', 'T3: Five cannonballs, and they set the deck alight.'] } }, eo),
    merfolk_warrior: Object.assign({ name: 'Merfolk Warrior', tierNames: ['Merfolk Warrior', 'Reef Guard', 'Tide Champion'], race: 'Merfolk', cls: 'brawler', rarity: 'uncommon', count: 2, hp: 30, atk: 5, armor: 10, range: 16, speed: 30, aspd: 1.1, cost: 1,
      sprite: 'merfolk_warrior', weapon: 'spear', body: 'biped', foot: [3, 'paw'], ability: { id: 'charge', mana: 50, name: 'Tidal Rush', desc: 'Surges forward on its tail and drives the trident home.' } }, eo),
    merfolk_tidecaller: Object.assign({ name: 'Merfolk Tidecaller', tierNames: ['Merfolk Tidecaller', 'Wavecaller', 'Abyssal Tidecaller'], race: 'Merfolk', cls: 'mage', rarity: 'rare', count: 1, hp: 42, atk: 7, armor: 5, range: 100, speed: 26, aspd: 1.5, cost: 2,
      sprite: 'merfolk_tidecaller', weapon: 'staff', ranged: true, proj: 'bolt', projColor: '#5ac8ff', dmgType: 'frost', body: 'biped', foot: [3, 'paw'], ability: { id: 'tide_wave', mana: 60, name: 'Tidal Surge', desc: 'Calls a wave across the deck: it batters everything in its path, knocks it back and leaves it drenched and slowed.', up: ['T2: A wider wave.', 'T3: The wave also heals nearby merfolk.'] } }, eo),
    kraken_tentacle: Object.assign({ name: 'Kraken Tentacle', tierNames: ['Kraken Tentacle', 'Kraken Arm', 'Elder Kraken Arm'], race: 'Aberrations', cls: 'brawler', rarity: 'epic', count: 1, hp: 120, atk: 12, armor: 10, range: 30, speed: 0, aspd: 1.7, cost: 3,
      sprite: 'kraken_tentacle', weapon: 'club', body: 'serpent', heavy: true, rad: [11, 12, 13], foot: [3, 'bare'], passive: 'tentacle', ability: { id: 'kraken_squeeze', mana: 55, name: 'Crushing Coil', desc: 'Wraps around a foe and squeezes, holding it helpless, then slams it to the planks (big foes just get the slam).', up: ['T2: Squeezes harder.', 'T3: Slams down hard enough to stun everyone nearby.'] } }, eo),
    dragon_turtle: Object.assign({ name: 'Dragon Turtle', tierNames: ['Dragon Turtle', 'Elder Dragon Turtle', 'Ancient Dragon Turtle'], race: 'Dragonkind', cls: 'tank', rarity: 'legendary', count: 1, hp: 330, atk: 22, armor: 42, range: 22, speed: 13, aspd: 1.8, cost: 5,
      tierMul: [1, 1.7, 2.9], sprite: 'dragon_turtle', weapon: 'bite', body: 'quad', heavy: true, big: true, rad: [18, 21, 24], foot: [8, 'claw'], resist: { fire: 0.5, frost: 0.3 }, passive: 'turtle_crush',
      ability: { id: 'steam_breath', mana: 45, name: 'Scalding Steam', desc: 'Breathes a long cone of scalding steam that sears everything in front of it.', up: ['T2: Longer, hotter cone.', 'T3: The steam blinds: struck foes are stunned briefly.'] } }, eo),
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
          api.damage(u, v, u.atk * (tier >= 2 ? 1.6 : 1.2), {}); api.stun(v, 0.8); api.text(v.x, v.y - v.spr.h - 8, 'HOOKED!', '#ffd080', 1);
          if (!v.big && !v.heavy) { const dx = u.x + u.face * (u.rad + v.rad + 4) - v.x, dy = u.y - v.y; v.z = 1; v.vz = 70; v.vx = dx / 0.42; v.vy = dy / 0.42; }
          api.S.play('swish'); }
        return h.t < 1; });
    };
    const list = far.length ? far : t ? [t] : []; if (!list.length) return;
    u.swing = 0.3; pullOne(list[0], 0); if (tier >= 3 && list[1]) pullOne(list[1], 0.6);
  };

  // the captain signals his ship: a salvo of cannonballs from the pirate hull alongside, and a rallying cry
  G.ABILITIES.broadside = (api, u, t, tier) => {
    const B = api.B, T = B.T, foes = api.enemies(u).filter((v) => !v.gone), n = tier >= 3 ? 5 : tier >= 2 ? 4 : 3; if (!foes.length) return;
    api.label(u, 'BROADSIDE!'); u.swing = 0.35;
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
    const B = api.B; if (!t) return; const dir = Math.sign(t.x - u.x) || u.face, wid = tier >= 2 ? 34 : 26, len = 150, y0 = t.y;
    const w = { x: u.x + dir * 8, y: y0, t: 0, hit: new Set() }; u.swing = 0.35; api.label(u, 'Tidal Surge');
    fxList(B).push({ y: () => w.y + wid / 2, life: () => w.t < len / 140 + 0.2, draw: (c, time) => { const a = Math.max(0, Math.min(1, (len / 140 + 0.2 - w.t) * 3));
      c.globalAlpha = 0.85 * a; for (let i = -wid / 2; i <= wid / 2; i += 2) { const x = w.x + Math.sin(i * 0.4 + time * 9) * 2, hgt = 7 + Math.sin(i * 0.7 + time * 6) * 2;
        c.fillStyle = '#2a7ac8'; c.fillRect(Math.round(x - dir * 6), Math.round(w.y + i - hgt), 7, hgt); c.fillStyle = '#5ac8ff'; c.fillRect(Math.round(x - dir * 3), Math.round(w.y + i - hgt), 4, hgt - 2); c.fillStyle = '#e8ffff'; c.fillRect(Math.round(x), Math.round(w.y + i - hgt - 1), 2, 2); }
      c.globalAlpha = 1; } });
    tick(B, (dt) => { w.t += dt; w.x += dir * 140 * dt; if (Math.random() < 0.8) splash(B, w.x, w.y + (Math.random() - 0.5) * wid, 2, false);
      if (B.T.wet) B.T.wet(w.x, w.y, wid * 0.5);
      for (const v of api.enemies(u)) if (!w.hit.has(v) && !v.gone && !api.flying(v) && Math.abs(v.x - w.x) < 10 && Math.abs(v.y - w.y) < wid / 2 + v.rad) {
        w.hit.add(v); api.damage(u, v, u.atk * 1.6 * (tier >= 2 ? 1.15 : 1), { knock: 0, type: 'frost' }); api.buff(v, 'spd', 0.55, 3);
        if (!v.big && !v.heavy && v.z < 1) { v.z = 1; v.vz = 50; v.vx = dir * 110; v.vy = 0; } }
      if (tier >= 3) for (const v of api.allies(u)) if (!w.hit.has(v) && Math.abs(v.x - w.x) < 10 && Math.abs(v.y - w.y) < wid / 2 + v.rad) { w.hit.add(v); api.heal(v, v.maxhp * 0.15); }
      return w.t < len / 140; });
  };

  // crushing coil: a tentacle wraps a foe, squeezes, then slams it to the planks
  G.ABILITIES.kraken_squeeze = (api, u, t, tier) => {
    const B = api.B, reach = u.range + u.rad + 14, v = api.enemies(u).filter((q) => !q.gone && !api.flying(q) && api.dist(u, q) < reach + q.rad).sort((a, b) => api.dist(u, a) - api.dist(u, b))[0] || null; if (!v) return;
    u.swing = 0.3; api.label(u, 'Crushing Coil');
    const slam = () => { api.damage(u, v, u.atk * (tier >= 2 ? 1.7 : 1.4), { knock: 50 }); api.B.shake = Math.max(api.B.shake || 0, 4); api.FX.dust(v.x, v.y, 12); if (B.T.crack) B.T.crack(v.x, v.y);
      if (tier >= 3) for (const q of api.enemies(u)) if (q !== v && api.dist(q, v) < 30 && !api.flying(q)) api.stun(q, 0.6); };
    if (v.big || v.heavy || (v.card && v.card.boss)) { u.swing = 0.3; slam(); return; }
    const hold = { t: 0, T: 2.2 };
    v.coiled = u; api.stun(v, hold.T + 0.1);
    fxList(B).push({ y: () => v.y + 0.3, life: () => hold.t < hold.T && v.alive && u.alive, draw: (c, time) => { // coils wrapped round the victim, and the arm reaching to them
      const tr = clampT(u.card && u.card.tier), C = TCOL[tr - 1], w = TW[tr - 1] * K, bx = u.x, by = u.y - (u.rail === 'near' ? 11 : 6), vx = v.x, vy = v.y - v.z - v.spr.h * 0.45;
      const qx = (bx + vx) / 2, qy = Math.min(by, vy) - 18, at = (t) => [(1 - t) * (1 - t) * bx + 2 * (1 - t) * t * qx + t * t * vx, (1 - t) * (1 - t) * by + 2 * (1 - t) * t * qy + t * t * vy];
      c.lineCap = 'round'; // the arm reaching out to its victim, as thick as the arm where it leaves the rail and thinning toward the coils
      for (const [col, add, dy] of [['#1a0814', 2, 0], [C.c, 0, 0], [C.u, -w * 0.55, w * 0.18]]) for (let i = 0; i < 12; i++) { const [x1, y1] = at(i / 12), [x2, y2] = at((i + 1) / 12);
        c.strokeStyle = col; c.lineWidth = Math.max(1, w * (0.85 - i / 12 * 0.4) + add); c.beginPath(); c.moveTo(x1, y1 + dy); c.lineTo(x2, y2 + dy); c.stroke(); }
      c.lineCap = 'butt';
      const sq = 1 + Math.sin(time * 14) * 0.12, rx = Math.max(5, v.rad * 1.1) * sq;
      for (let k = 0; k < 3; k++) { const yy = vy - 5 + k * 4; c.fillStyle = '#1a0814'; c.fillRect(Math.round(vx - rx - 1), Math.round(yy - 1), Math.round(rx * 2 + 2), 4); c.fillStyle = C.c; c.fillRect(Math.round(vx - rx), Math.round(yy), Math.round(rx * 2), 2); c.fillStyle = C.u; c.fillRect(Math.round(vx - rx * 0.3), Math.round(yy + 1), 2, 1); } } });
    tick(B, (dt) => { hold.t += dt; if (!u.alive || !v.alive) { v.coiled = null; if (v.alive) v.stun = Math.min(v.stun, 0.2); return false; }
      v.stun = Math.max(v.stun, 0.15); api.damage(u, v, u.atk * (tier >= 2 ? 1.25 : 1.0) * dt, { knock: 0, dot: true });
      if (Math.random() < dt * 6) api.FX.blood(v.x, v.y, v.spr.h * 0.5, 2, 0, v);
      if (hold.t >= hold.T) { v.coiled = null; slam(); return false; } return true; });
  };

  // scalding steam: the dragon turtle breathes a long cone of steam
  G.ABILITIES.steam_breath = (api, u, t, tier) => {
    const B = api.B, len = tier >= 2 ? 100 : 82, half = 0.46, dps = u.atk * (tier >= 2 ? 1.05 : 0.9); if (!t) return;
    u.face = Math.sign(t.x - u.x) || u.face; api.label(u, 'Scalding Steam'); const ang = Math.atan2((t.y - u.y) * 1.6, t.x - u.x), hit = new Set();
    api.channel(u, 1.3, (a, uu, dt, el) => {
      uu.swing = Math.max(uu.swing, 0.12);
      const mx = uu.x + uu.face * uu.rad * 1.6, my = uu.y, mz = uu.spr.h * 0.42;
      for (let i = 0; i < 4; i++) { const aa = ang + (Math.random() - 0.5) * half * 1.6, sp = 90 + Math.random() * 60; parts(B, { k: 'p', x: mx, y: my, z: mz, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp * 0.6, vz: -mz / (len / sp) * 0.7 + Math.random() * 12, life: len / sp, c: Math.random() < 0.5 ? '#f4f8ff' : '#c8d8e4', s: 2 + (Math.random() * 2 | 0), g: 0, fade: 1, grow: 1 }); }
      for (const v of api.enemies(uu)) { if (v.gone || api.flying(v)) continue; const dx = v.x - mx, dy = (v.y - my) * 1.6, d = Math.hypot(dx, dy); if (d > len + v.rad) continue;
        let da = Math.atan2(dy, dx) - ang; while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI; if (Math.abs(da) > half) continue;
        api.damage(uu, v, dps * dt, { knock: 0, dot: true, type: 'fire' }); if (Math.random() < dt * 4) api.FX.mote(v.x, v.y, v.spr.h * 0.6, '#ffffff', 0.5);
        if (tier >= 3 && !hit.has(v)) { hit.add(v); api.stun(v, 0.5); } }
    });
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
      api.S.play('boom'); }
    u._pa = u.atkT; } };
  // a tentacle stays rooted where it rose over the rail, swaying and coiling while it waits
  G.PASSIVES.tentacle = {
    onTick: (api, u, dt) => { u.anim = (u.anim || 0) + dt * 2.4; u._mvHold = 0.2; u.vx = 0; u.vy = 0; },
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
