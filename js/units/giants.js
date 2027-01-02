// ===== WARCAMP — Giants & Constructs family: unit data, sprites and abilities (see CONTRACT.md) =====
// Giants: Ogre, Forest Troll, Hill Giant (biped(), below); Cyclops, Frost Giant, Fire Giant, Storm Giant (their own painter, at the end of this file).
// Constructs: Animated Armor, Clay Golem, Stone Golem, Ice Golem, Steel Construct, Lava Golem, and the four Elementals.
// Tier looks: giants go hide wraps → bone & leather → iron plates, chains, trophies and a bigger weapon;
// golems gain plating, runes and brighter cores; elementals grow and wear a crown of their element.
(() => {
  const A = G.Art, K = G.SCALE, sh = A.shade;
  const PI = Math.PI;

  // ---------- drawing toolkit (design units: feet at y = 0, top of a 100-unit body at y = -100) ----------
  const J = (x, y, L, a) => [x + Math.sin(a) * L, y + Math.cos(a) * L]; // a = 0 points down, + swings forward (right)
  const LX = -0.55, LY = -0.83; // light comes from the top-left
  const OL = (col) => sh(col, -0.62); // dark contour colour for a material
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // pen plus a rotated ellipse, for muscles that follow a limb
  function pen2(g) { const P = A.pen(g); P.er = (x, y, rx, ry, rot, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot || 0, 0, 7); g.fill(); }; return P; }
  function ball(P, x, y, rx, ry, col, hi = 0.24, lo = -0.36) {
    P.e(x + rx * 0.05, y + ry * 0.06, rx, ry, sh(col, lo));
    P.e(x + LX * rx * 0.14, y + LY * ry * 0.14, rx * 0.84, ry * 0.82, col);
    P.e(x + LX * rx * 0.42, y + LY * ry * 0.44, rx * 0.38, ry * 0.3, sh(col, hi));
  }
  function limb(P, x1, y1, x2, y2, w, col) {
    P.l(x1, y1, x2, y2, w, sh(col, -0.34));
    const o = w * 0.13; P.l(x1 - o, y1 - o, x2 - o, y2 - o, w * 0.72, col);
    const o2 = w * 0.27; P.l(x1 - o2, y1 - o2, x2 - o2, y2 - o2, w * 0.22, sh(col, 0.24));
  }
  // outlined versions: a dark contour around each part so overlapping limbs and muscles read clearly
  function oball(P, x, y, rx, ry, col, hi, lo) { P.e(x + rx * 0.04, y + ry * 0.05, rx + 1.2, ry + 1.2, OL(col)); ball(P, x, y, rx, ry, col, hi, lo); }
  function olimb(P, x1, y1, x2, y2, w, col) { P.l(x1, y1, x2, y2, w + 2.4, OL(col)); limb(P, x1, y1, x2, y2, w, col); }
  // tapered capsule
  function cap(P, x1, y1, x2, y2, r1, r2, col) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 0.01, nx = -dy / L, ny = dx / L;
    P.e(x1, y1, r1, r1, col); P.e(x2, y2, r2, r2, col);
    P.p([[x1 + nx * r1, y1 + ny * r1], [x2 + nx * r2, y2 + ny * r2], [x2 - nx * r2, y2 - ny * r2], [x1 - nx * r1, y1 - ny * r1]], col);
  }
  // shaded, outlined, tapered body segment: contour → shadow → base → lit ridge
  function seg(P, x1, y1, x2, y2, r1, r2, col, q = 1.2) {
    if (q) cap(P, x1, y1, x2, y2, r1 + q, r2 + q, OL(col));
    cap(P, x1, y1, x2, y2, r1, r2, sh(col, -0.32));
    cap(P, x1 + LX * r1 * 0.22, y1 + LY * r1 * 0.22, x2 + LX * r2 * 0.22, y2 + LY * r2 * 0.22, r1 * 0.74, r2 * 0.72, col);
    cap(P, x1 + LX * r1 * 0.52, y1 + LY * r1 * 0.52, x2 + LX * r2 * 0.52, y2 + LY * r2 * 0.52, r1 * 0.24, r2 * 0.2, sh(col, 0.2));
  }
  // a muscle mass (rotated ellipse): contour, shadow, base, highlight
  function mus(P, x, y, rx, ry, rot, col, q = 0, hi = 0.22) { // q > 0 adds a contour of that width
    if (q) P.er(x, y, rx + q, ry + q, rot, OL(col));
    P.er(x, y, rx, ry, rot, sh(col, -0.32));
    P.er(x + LX * rx * 0.16, y + LY * ry * 0.2, rx * 0.8, ry * 0.76, rot, col);
    P.er(x + LX * rx * 0.42, y + LY * ry * 0.48, rx * 0.34, ry * 0.28, rot, sh(col, hi));
  }
  // two-bone IK: returns the middle joint; dir +1 bends it to the right of a→t (knees forward), -1 to the left (elbows back)
  function ik(a, t, L1, L2, dir) {
    const dx = t[0] - a[0], dy = t[1] - a[1], d = Math.max(0.01, Math.min(L1 + L2 - 0.01, Math.hypot(dx, dy)));
    const base = Math.atan2(dy, dx), k = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
    return [a[0] + Math.cos(base - dir * k) * L1, a[1] + Math.sin(base - dir * k) * L1];
  }
  function band(P, x1, y1, x2, y2, t, w, col) { // a strap / bracer around a limb segment at fraction t
    const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t, a = Math.atan2(y2 - y1, x2 - x1) + PI / 2;
    P.l(x - Math.cos(a) * w, y - Math.sin(a) * w, x + Math.cos(a) * w, y + Math.sin(a) * w, w * 0.55, col);
  }
  function rivets(P, pts, col) { for (const [x, y] of pts) { P.e(x, y, 0.9, 0.9, sh(col, -0.4)); P.px(x - 0.4, y - 0.4, sh(col, 0.5)); } }
  function flame(P, x, y, s, seed, cols = ['#8a1c0c', '#e0461a', '#ff8a1e', '#ffd450', '#fff3b0']) {
    const R = A.rng(seed);
    for (let i = 0; i < cols.length; i++) {
      const k = 1 - i / cols.length, w = s * 0.55 * k + 0.6, hgt = s * (0.9 + R() * 0.5) * k + 1;
      const lean = (R() - 0.5) * s * 0.4;
      P.p([[x - w, y], [x - w * 0.6, y - hgt * 0.45], [x + lean, y - hgt], [x + w * 0.6, y - hgt * 0.5], [x + w, y]], cols[i]);
    }
  }
  function bolt(P, x1, y1, x2, y2, seed, w = 1.2, col = '#e8f6ff') {
    const R = A.rng(seed); let px = x1, py = y1; const n = 6;
    for (let i = 1; i <= n; i++) { const t = i / n, nx = x1 + (x2 - x1) * t + (i < n ? (R() - 0.5) * 6 : 0), ny = y1 + (y2 - y1) * t + (i < n ? (R() - 0.5) * 4 : 0); P.l(px, py, nx, ny, w * 2.2, '#6a8aff'); P.l(px, py, nx, ny, w, col); px = nx; py = ny; }
  }
  // post-pass glow cracks (works on dark pixels, like the dragon's veins)
  const glow = (c, col, seed, n, region) => A.veins(c, col, seed, n, region);

  // ---------- GIANT BIPEDS ----------
  // spec: { h (visual px), skin, build, belly, hunch, armL, headR, headX, head, weapon, twoHand, weaponFn, gear*(P, j), fistFn, boulder, post }
  // Built like a sculpture: tapered limbs with bicep, forearm, quad and calf masses; V-tapered torso with traps, lats,
  // pecs and abs (or a gut); every mass gets a contour, shadow, base and highlight, lit from the top-left.
  function biped(spec, pose, tier) {
    const H = Math.round(spec.h * (1 + (tier - 1) * (spec.grow != null ? spec.grow : 0.05)) * G.artScale(spec._art, tier)), S = H / 100, q = 1.1 / S; // q ≈ one screen pixel
    const W = Math.ceil(H * (spec.wide || 2.0)) + 14, Hc = Math.ceil(H * 1.85) + 8;
    const [c, g] = A.canvas(W, Hc), P = pen2(g);
    const ox = Math.round(W * 0.42), oy = Hc - 3;
    g.translate(ox, oy); g.scale(S, S);
    const atk = pose.atk || 0, wing = spec.boulder ? pose.wing || 0 : 0, still = atk || wing;
    const ph = (pose.walk || 0) * PI / 2, sw = still ? 0 : Math.sin(ph), cw = still ? 0 : Math.cos(ph);
    const b0 = spec.build || 1, GA = G.Gait && G.Gait.two(pose, { k: S, A: 17, up: 8, leg: 40, cad: 0.68, bob: 3.4, n: 2, f: 1, L: 19 * b0, fc: 4.6 * b0, z: 5, kind: 'bare' }); // (walking, js/gait.js: feet planted, the knees solved, the body sinking as its weight comes down)
    const bob = GA ? 2.6 - GA.bob : still ? 0 : -Math.abs(cw) * 1.8;
    const b = (spec.build || 1) * (1 + (tier - 1) * 0.035), hun = spec.hunch || 0, aL = spec.armL || 1, skin = spec.skin, skF = sh(skin, -0.2);
    const lean = atk === 2 ? 6 : atk === 1 ? -4 : wing ? -1 : 0, crouch = atk === 2 ? 3 : wing === 1 ? 5 : wing === 2 ? 1 : 0;
    // legs: hips over planted feet, knees solved by IK (a wide, heavy stance)
    const hipY = -44 + bob + crouch, hipN = [(GA ? 3 : 5) * b + lean * 0.3, hipY], hipF = [(GA ? -4 : -7) * b + lean * 0.3, hipY];
    const stp = atk === 2 ? [11, -9] : atk === 1 ? [4, -6] : wing ? [8, -9] : [sw * 10, -sw * 10];
    const footN = [hipN[0] + 4 + stp[0], -Math.max(0, cw) * 3.5], footF = [hipF[0] - 1 + stp[1], -Math.max(0, -cw) * 3.5];
    if (GA) for (const [v, F, x] of [[footN, GA.n, 2], [footF, GA.f, 1]]) { v[0] = x + F.x; v[1] = F.y; v.F = F; v.toe = v[0] + 10 * b; v.heel = v[0] - 4 * b; v.an = G.Gait.ankle(F, v[0], v[1] - 4, v.toe, v.heel, v[1]); }
    const TL = 23, SL = 22, kneeN = ik(hipN, footN.an || [footN[0], footN[1] - 4], TL, SL, 1), kneeF = ik(hipF, footF.an || [footF[0], footF[1] - 4], TL, SL, 1);
    // torso and head
    const cx = hun * 4 + lean, chestY = -67 + hun * 5 + bob + crouch;
    // seen a little from the front: the near shoulder sits back on the ribcage (its arm hangs beside the body, over everything);
    // the far one is at the chest's front edge, behind it, so only what reaches out past the body shows
    const shN = [cx - 5.5 * b, chestY - 9.5 + hun * 1.5], shF = [cx + 12 * b, chestY - 8.5 + hun * 2];
    const headR = spec.headR || 9.5, head = [cx + (spec.headX != null ? spec.headX : 11) * Math.min(1.25, b) + hun * 6 + lean * 0.3, chestY - 21 + hun * 9];
    // arms: hand targets per pose, elbows by IK
    const UL = 21 * aL, FL = 20 * aL, reach = UL + FL, fists = spec.weapon === 'fists', two = spec.twoHand;
    let hdN, hdF; const armed = !!spec.weaponFn && !fists && !pose.unarmed, near2 = (v) => { const dx = v[0] - shF[0], dy = v[1] - shF[1], d = Math.hypot(dx, dy) || 1, m = Math.min(1, reach * 0.98 / d); return [shF[0] + dx * m, shF[1] + dy * m]; }; // (near2: the far hand on the same haft, as far as its arm goes)
    if (wing) { const by = head[1] - headR - (wing === 2 ? 17 : 8); hdN = [cx + 2 - 11 * b, by + 4]; hdF = [cx + 2 + 12 * b, by + 6]; }
    else if (atk === 1) {
      if (fists) { hdN = [head[0] - 14, head[1] - headR - 11]; hdF = [head[0] - 2, head[1] - headR - 13]; }
      else { hdN = [shN[0] - (two ? 14 : 11), shN[1] - reach * (two ? 0.78 : 0.8)]; hdF = two ? near2([hdN[0] + 4, hdN[1] + 6]) : [shF[0] + 14, shF[1] + reach * 0.58]; }
    } else if (atk === 2) {
      hdN = [shN[0] + reach * 0.91, shN[1] + reach * 0.38];
      hdF = two ? near2([hdN[0] + 9, hdN[1] - 1]) : fists ? [hdN[0] + 5, hdN[1] - 4] : [shF[0] + 5, shF[1] + reach * 0.72];
    } else { // idle / walk: an armed giant carries its weapon with the elbow bent and the hand out front (so a club or spear
      // is held up ahead of the face instead of dragging on the ground or standing up through the head); empty hands swing
      hdN = armed ? J(shN[0], shN[1], reach * 0.86, 0.95 - sw * 0.1) : J(shN[0], shN[1], reach * 0.9, -sw * 0.34 + 0.2);
      hdF = armed && two ? near2([hdN[0] + 7, hdN[1] - 7.5]) : J(shF[0], shF[1], reach * 0.9, sw * 0.3 + 0.32); }
    if (atk && pose.atkVar === 'sweep' && !wing) { // a flat sweep: wound back low behind the hip, then swung straight out in front
      if (atk === 1) { hdN = [shN[0] - reach * 0.52, shN[1] + reach * 0.46]; hdF = two ? near2([hdN[0] + 8, hdN[1]]) : [shF[0] + 8, shF[1] + reach * 0.76]; }
      else { hdN = [shN[0] + reach * 0.94, shN[1] + reach * 0.28]; hdF = two ? near2([hdN[0] + 8, hdN[1] + 1.5]) : [shF[0] + 4, shF[1] + reach * 0.74]; }
    }
    const elN = ik(shN, hdN, UL, FL, hdN[1] < shN[1] - 8 && hdN[0] < shN[0] + 12 ? 1 : -1), elF = ik(shF, hdF, UL, FL, -1);
    const jt = { capeB: [cx - 6 * b, chestY - 9], capeF: [cx + 3 * b, chestY - 10 + hun * 2], hipN, hipF, kneeN, kneeF, footN, footF, shN, shF, elN, elF, hdN, hdF, head, headR, cx, chestY, b, hipY, sw, pose, tier, q, S, H, skin, g };
    const crease = (x, y, rx, ry, rot, t0, t1, col, w = q * 0.9) => { // a dark curved line along part of an ellipse
      let px = null, py = null; const cr = Math.cos(rot), sr = Math.sin(rot);
      for (let i = 0; i <= 6; i++) { const t = t0 + (t1 - t0) * i / 6, ex = Math.cos(t) * rx, ey = Math.sin(t) * ry, X = x + ex * cr - ey * sr, Y = y + ex * sr + ey * cr; if (px != null) P.l(px, py, X, Y, w, col); px = X; py = Y; }
    };
    const arm = (s0, el, hd, col, near) => {
      const a1 = ang(s0, el), a2 = ang(el, hd), L1 = Math.hypot(el[0] - s0[0], el[1] - s0[1]), L2 = Math.hypot(hd[0] - el[0], hd[1] - el[1]), k = near ? q : 0, dk = sh(col, -0.5);
      seg(P, s0[0], s0[1], el[0], el[1], 7 * b, 5.2 * b, col, k); // upper arm
      const m = lerp(s0, el, 0.52); mus(P, m[0] + Math.sin(a1) * 1.5 * b, m[1] - Math.cos(a1) * 1.5 * b, L1 * 0.34, 6.3 * b, a1, sh(col, 0.05), 0, 0.26); // bicep
      seg(P, el[0], el[1], hd[0], hd[1], 6.3 * b, 4.3 * b, col, k); // forearm
      const f = lerp(el, hd, 0.3); mus(P, f[0], f[1], L2 * 0.3, 5.6 * b, a2, sh(col, 0.02), 0, 0.24); // forearm swell
      crease(f[0], f[1], L2 * 0.3, 5.6 * b, a2, 0.3, 1.6, dk); // its shadowed underside
      const d = lerp(s0, el, 0.06); mus(P, d[0] - 0.5, d[1] - 1.5, 8.8 * b, 8 * b, a1, sh(col, 0.07), k, 0.3); // deltoid cap
      crease(d[0] - 0.5, d[1] - 1.5, 8.8 * b, 8 * b, a1, -0.4, 1.4, dk); // deltoid / bicep split
    };
    const fist = (el, hd, col) => {
      const a = ang(el, hd), d = [Math.cos(a), Math.sin(a)], n = d[0] > 0 ? [d[1], -d[0]] : [-d[1], d[0]]; // n points up-ish (thumb side)
      const fx = hd[0] + d[0] * 2.5 * b, fy = hd[1] + d[1] * 2.5 * b;
      mus(P, fx, fy, 7.4 * b, 6.4 * b, a, col, q, 0.22);
      for (const k of [-1, 0, 1]) P.e(fx + d[0] * 4.6 * b + n[0] * k * 2.7 * b + LX * 0.6, fy + d[1] * 4.6 * b + n[1] * k * 2.7 * b + LY * 0.6, 1.5 * b, 1.4 * b, sh(col, 0.22)); // knuckles
      for (const k of [-0.5, 0.5]) P.l(fx + d[0] * 3.4 * b + n[0] * k * 2.7 * b, fy + d[1] * 3.4 * b + n[1] * k * 2.7 * b, fx + d[0] * 7.2 * b + n[0] * k * 2.7 * b, fy + d[1] * 7.2 * b + n[1] * k * 2.7 * b, q * 0.9, OL(col));
      mus(P, fx + n[0] * 4.6 * b - d[0] * 0.5 * b, fy + n[1] * 4.6 * b - d[1] * 0.5 * b, 3.4 * b, 2.2 * b, a, col, q * 0.8, 0.26); // thumb
      if (spec.fistFn) spec.fistFn(P, jt, fx, fy, a);
    };
    const leg = (hip, knee, foot, col, near) => {
      const ank = foot.an || [foot[0], foot[1] - 4], a1 = ang(hip, knee), a2 = ang(knee, ank), k = near ? q : 0, dk = sh(col, -0.5);
      seg(P, hip[0], hip[1], knee[0], knee[1], 9.4 * b, 6.2 * b, col, k); // thigh
      const m = lerp(hip, knee, 0.45); mus(P, m[0] + 1.8 * b, m[1], TL * 0.42, 7.4 * b, a1, sh(col, 0.05), 0, 0.26); // quad
      crease(m[0] + 1.8 * b, m[1], TL * 0.42, 7.4 * b, a1, 0.4, 1.9, dk);
      seg(P, knee[0], knee[1], ank[0], ank[1], 6.2 * b, 4.4 * b, col, k); // shin
      const cm = lerp(knee, ank, 0.32); mus(P, cm[0] - 1.8 * b, cm[1], SL * 0.3, 5.4 * b, a2, col, 0, 0.22); // calf
      mus(P, knee[0] + 1.8 * b, knee[1] + 0.5, 4 * b, 3.6 * b, 0, sh(col, 0.08), 0, 0.3); // kneecap
      const step = () => { mus(P, foot[0] + 4 * b, foot[1] - 3, 9 * b, 3.9, 0, col, k, 0.18); // foot
      for (let i = 0; i < 3; i++) { const tx = foot[0] + 9.4 * b + i * 0.2, ty = foot[1] - 1.6 - i * 2.2; P.e(tx, ty, 2.1 * b, 1.5, sh(col, 0.04 - i * 0.05)); P.e(tx + 1.1 * b, ty - 0.2, 0.9 * b, 0.8, '#d8c8a8'); } }; // toes and nails
      if (foot.F) G.Gait.foot(g, foot.F, foot.toe, foot.heel, foot[1], step); else step();
    };
    A.part(g, 'cape'); if (spec.gearBack) spec.gearBack(P, jt); // capes and cloaks hang behind everything
    A.part(g, 'armF'); arm(shF, elF, hdF, skF, false); if (!wing) fist(elF, hdF, skF); // far arm (behind)
    if (spec.gearFarArm) spec.gearFarArm(P, jt);
    A.part(g, 'legF'); leg(hipF, kneeF, footF, skF, false); A.part(g, 'legN'); leg(hipN, kneeN, footN, skin, true);
    if (spec.gearLegs) spec.gearLegs(P, jt);
    // torso: traps behind, then pelvis, lats, ribcage, gut or abs, pecs (shaded masses, creases only where muscles meet)
    const bel = spec.belly || 1, dk = sh(skin, -0.5);
    A.part(g, 'torso'); mus(P, (shF[0] + head[0]) / 2 - 1, chestY - 13 + hun * 3, 13 * b, 7.5, -0.2 + hun * 0.35, skin, 0, 0.3); // trapezius hump
    mus(P, cx - 2 * b, hipY - 4, 14 * b, 9.5, 0, sh(skin, -0.14)); // pelvis / glutes
    mus(P, cx - 7 * b, chestY + 3, 11 * b, 16, -0.25, sh(skin, 0.02), 0, 0.28); // lats / back
    mus(P, cx + 2 * b, chestY - 2, 17 * b, 13.5, 0.12, skin, 0, 0.24); // ribcage
    if (bel > 1.05) { // gut hanging over the belt
      const gx = cx + 5 + (bel - 1) * 8, gy = chestY + 14, rx = 13 * b * bel, ry = 11 * (0.9 + bel * 0.15);
      mus(P, gx, gy, rx, ry, 0, skin, 0, 0.2);
      crease(gx, gy, rx, ry, 0, 0.2, 2.6, dk);
      P.e(gx + rx * 0.35, gy + ry * 0.25, 1.4 * q, 1 * q, OL(skin)); // navel
    } else {
      mus(P, cx + 3 * b, chestY + 14, 10 * b, 10, 0.05, sh(skin, -0.03), 0, 0.2); // waist and obliques
      if (H >= 40) { // six-pack: lit blocks split by the linea alba and two creases
        const ax = cx + 4.2 * b, ay = chestY + 5;
        for (let r = 0; r < 3; r++) for (const kx of [-2.7, 2.7]) P.e(ax + kx * b + r * 0.4 - 0.6, ay + r * 4.6 - 0.6, 2.2 * b, 1.6, sh(skin, 0.14 - r * 0.05));
        P.l(ax, ay - 2, ax + 1.2, ay + 12, q * 0.9, dk); for (let r = 0; r < 2; r++) P.l(ax - 5 * b + r * 0.4, ay + 2.3 + r * 4.6, ax + 5 * b + r * 0.4, ay + 2.3 + r * 4.6, q * 0.8, dk);
      }
    }
    mus(P, cx - 3 * b, chestY - 5, 8 * b, 6, -0.12, sh(skin, -0.08), 0, 0.2); // far pec
    crease(cx - 3 * b, chestY - 5, 8 * b, 6, -0.12, 0.5, 2.4, dk);
    mus(P, cx + 8 * b, chestY - 4, 9.6 * b, 6.8, 0.24, sh(skin, 0.05), 0, 0.3); // near pec
    crease(cx + 8 * b, chestY - 4, 9.6 * b, 6.8, 0.24, 0.1, 2.5, dk);
    if (spec.muscles) for (let i = 0; i < 3; i++) P.l(cx + 13 * b, chestY + 4 + i * 3.2, cx + 15.5 * b, chestY + 2.5 + i * 3.2, q * 0.9, dk); // serratus
    jt.sculpt = (col) => { // a moulded muscle cuirass: the torso masses again, in metal, with a contour and a rim
      mus(P, cx + 2 * b, chestY - 1, 17 * b, 14, 0.12, col, q, 0.3); mus(P, cx + 3 * b, chestY + 13, 10.5 * b, 9.5, 0.05, sh(col, -0.06), q, 0.26);
      mus(P, cx - 3 * b, chestY - 5, 8 * b, 6, -0.12, sh(col, -0.1), 0, 0.3); crease(cx - 3 * b, chestY - 5, 8 * b, 6, -0.12, 0.5, 2.4, sh(col, -0.5));
      mus(P, cx + 8 * b, chestY - 4, 9.6 * b, 6.8, 0.24, sh(col, 0.04), 0, 0.4); crease(cx + 8 * b, chestY - 4, 9.6 * b, 6.8, 0.24, 0.1, 2.5, sh(col, -0.5));
      P.l(cx + 4.2 * b, chestY + 3, cx + 5 * b, chestY + 18, q * 0.9, sh(col, -0.45)); for (let r = 0; r < 2; r++) P.l(cx - 1 * b, chestY + 7.5 + r * 4.6, cx + 9.5 * b, chestY + 7.5 + r * 4.6, q * 0.7, sh(col, -0.35));
      P.l(cx - 8 * b, chestY + 21, cx + 13 * b, chestY + 20, 2.4 * q, sh(col, -0.4)); P.l(cx - 8 * b, chestY + 20.3, cx + 13 * b, chestY + 19.3, q, sh(col, 0.35)); // rim
    };
    // how far his hips and thighs reach at height y: [back, front]; and the belly that hangs over them (js: waistOf)
    jt.gut = bel > 1.05 ? [cx + 5 + (bel - 1) * 8, chestY + 14, 13 * b * bel, 11 * (0.9 + bel * 0.15)] : null;
    jt.hips = (y) => { let l = 1e9, r = -1e9; const ell = (X, Y, rx, ry, t) => { const c = Math.cos(t), s = Math.sin(t), d = y - Y, A0 = c * c / rx / rx + s * s / ry / ry, B0 = c * s * (1 / rx / rx - 1 / ry / ry) * d, C0 = (s * s / rx / rx + c * c / ry / ry) * d * d - 1, D0 = B0 * B0 - A0 * C0; if (D0 > 0) { const v = Math.sqrt(D0); l = Math.min(l, X + (-B0 - v) / A0); r = Math.max(r, X + (-B0 + v) / A0); } };
      ell(cx - 2 * b, hipY - 4, 14 * b, 9.5, 0); ell(cx - 7 * b, chestY + 3, 11 * b, 16, -0.25); if (!jt.gut) ell(cx + 3 * b, chestY + 14, 10 * b, 10, 0.05); for (const [h, k] of [[hipF, kneeF], [hipN, kneeN]]) for (let i = 0; i <= 8; i++) { const t = i / 8, w = (9.4 - 3.2 * t) * b, d = y - h[1] - (k[1] - h[1]) * t; if (Math.abs(d) < w) { const X = h[0] + (k[0] - h[0]) * t, v = Math.sqrt(w * w - d * d); l = Math.min(l, X - v); r = Math.max(r, X + v); } } return l > r ? [cx - 8 * b, cx + 8 * b] : [l, r]; };
    if (spec.gearTorso) spec.gearTorso(P, jt);
    if (spec.torsoVeins) veinsIn(g, (gg) => { ellP(gg, cx + 2 * b, chestY - 2, 17 * b, 13.5, 0.12); ellP(gg, cx - 7 * b, chestY + 3, 11 * b, 16, -0.25); ellP(gg, cx + 3 * b, chestY + 14, 10 * b, 10, 0.05); },
      cx, chestY + 8, 40 * b, 40, spec.torsoVeins, (spec.seed || 9) * 13, 3 + tier * 2, q);
    // the head, then the near arm with its weapon and fist over everything
    A.part(g, 'head'); spec.headFn(P, jt);
    A.part(g, 'armN'); arm(shN, elN, hdN, skin, true);
    if (!pose.unarmed && spec.weaponFn && !wing) { A.part(g, 'weaponN', two && atk ? { z: 0.4 } : {}); const k = spec.wk || 1; g.save(); g.translate(hdN[0], hdN[1]); g.scale(k, k); g.translate(-hdN[0], -hdN[1]); spec.weaponFn(P, jt); g.restore(); }
    if (wing) { // a boulder torn from the ground, held overhead
      const bx = (hdN[0] + hdF[0]) / 2, by = Math.min(hdN[1], hdF[1]) - 8;
      A.part(g, 'armF'); fist(elF, hdF, skF); // (the far hand grips its far side)
      A.part(g, 'hat'); chunk(P, 'rock', bx, by, 26 * b, 20 * b, '#9a8a72', 7 + tier); P.e(bx - 6 * b, by + 7 * b, 4 * b, 2 * b, '#5a6a32'); // moss and earth still on it
      if (wing === 1) for (let i = 0; i < 6; i++) P.e(bx - 10 * b + i * 4 * b, by + 9 * b + (i % 3) * 3, 1.3 * q, 1.1 * q, i % 2 ? '#6a5a44' : '#4a3a2a'); // falling dirt
    }
    A.part(g, 'armN'); fist(elN, hdN, skin);
    if (spec.gearArm) spec.gearArm(P, jt);
    g.setTransform(1, 0, 0, 1, 0, 0);
    A.finish(c, { seed: (spec.seed || 9) + (pose.walk || 0) * 3 + atk * 7 + wing * 11, noise: 0.07, grad: 0.12 });
    if (spec.post) spec.post(c, jt, ox, oy, S);
    return { c, ax: ox, ay: oy, h: H, face: { x: Math.round(ox + (head[0] + headR * 0.3) * S), y: Math.round(oy + head[1] * S), r: Math.round(headR * S * 1.35) },
      hand: [ox + hdN[0] * S, oy + hdN[1] * S], elbow: [ox + elN[0] * S, oy + elN[1] * S], handF: [ox + hdF[0] * S, oy + hdF[1] * S], // (hands: where a torn-up rock or tree club is held, js/props.js)
      joints: { neck: rl(lerp(head, [cx + 2 * b, chestY - 12], 0.6)), pelvis: rl([(hipN[0] + hipF[0]) / 2, hipY]), head: rl(head), hr: headR * S * 1.1, tw: 15 * b * S, aw: 3.3 * b * S, lw: 5.5 * b * S, // where the body bends, for the ragdoll (js/ragdoll.js)
        shF: rl(shN), elF: rl(elN), haF: rl(hdN), shB: rl(shF), elB: rl(elF), haB: rl(hdF), hipF: rl(hipN), knF: rl(kneeN), ftF: rl([footN[0], footN[1] - 3]), hipB: rl(hipF), knB: rl(kneeF), ftB: rl([footF[0], footF[1] - 3]) } };
    function rl(v) { return [v[0] * S, v[1] * S]; }
  }

  // ---------- weapons ----------
  // weapon angle per pose: raised (atk 1) / slammed down (atk 2) / carried; the 'sweep' attack swings it back low, then flat across in front
  const AW = (j, up, down, idle) => j.pose.atk && j.pose.atkVar === 'sweep' ? (j.pose.atk === 1 ? -1.5 : 1.35) : j.pose.atk === 1 ? up : j.pose.atk === 2 ? down : idle;
  const W8 = {
    club(P, j, big, tier = big ? 3 : 1) { // gnarled wood → studded with bone teeth → iron-banded with steel spikes
      const a = AW(j, -2.6, 1.75, 2.3 + j.sw * 0.06), L = tier >= 3 ? 34 : 30; // carried angled up and forward
      const [hx, hy] = j.hdN, [tx, ty] = J(hx, hy, L, a), [bx, by] = J(hx, hy, 4, a + PI), wood = tier >= 3 ? '#5a3e26' : '#6b4a2e';
      const d = [(tx - hx) / L, (ty - hy) / L], n = [-d[1], d[0]];
      cap(P, bx, by, tx, ty, 2.6, tier >= 3 ? 7.2 : 6.4, OL(wood)); cap(P, bx, by, tx, ty, 1.9, tier >= 3 ? 6.4 : 5.6, sh(wood, -0.25)); cap(P, bx - 0.6, by - 0.6, tx - 0.8, ty - 0.8, 1.1, tier >= 3 ? 4.6 : 4, wood);
      P.l(bx - 0.8, by - 0.8, tx - 2, ty - 2, 0.9, sh(wood, 0.3)); // lit grain
      for (let i = 0; i < 3; i++) { const p = lerp([hx, hy], [tx, ty], 0.45 + i * 0.17); P.e(p[0] + n[0] * 2, p[1] + n[1] * 2, 1.2, 1, sh(wood, -0.45)); } // knots
      if (tier === 2) for (let i = 0; i < 4; i++) { const p = lerp([hx, hy], [tx, ty], 0.62 + i * 0.12), s = i % 2 ? 1 : -1; spike(P, p[0] + n[0] * s * 4, p[1] + n[1] * s * 4, Math.atan2(n[0] * s, -n[1] * s), 4, 1.2, '#efe6c8'); } // bone teeth
      if (tier >= 3) { band(P, hx, hy, tx, ty, 0.55, 5.4, '#4a4e56'); band(P, hx, hy, tx, ty, 0.86, 6.6, '#5a5e66'); band(P, hx, hy, tx, ty, 0.86, 5.8, '#9aa0aa');
        for (let i = 0; i < 5; i++) { const aa = Math.atan2(d[1], d[0]) + (i - 2) * 0.6; spike(P, tx + Math.cos(aa) * 5, ty + Math.sin(aa) * 5, aa + PI / 2, 6, 1.6); } }
      if (tier >= 2) band(P, hx, hy, tx, ty, 0.08, 3, '#3a2616'); // leather grip
    },
    trunk(P, j, tier) { // a whole tree trunk; iron-capped at tier 3
      const a = AW(j, -2.55, 1.7, 2.2 + j.sw * 0.06), L = 46;
      const [hx, hy] = j.hdN, [tx, ty] = J(hx, hy, L, a), [bx, by] = J(hx, hy, 8, a + PI);
      limb(P, bx, by, tx, ty, 9, '#5e4028');
      for (let i = 0; i < 5; i++) { const t = 0.2 + i * 0.17; P.l(hx + (tx - hx) * t - 2, hy + (ty - hy) * t, hx + (tx - hx) * t + 2, hy + (ty - hy) * t + 1, 0.8, '#3e2a18'); }
      const [rx, ry] = J(hx, hy, 30, a + 0.5); P.l(hx + (tx - hx) * 0.6, hy + (ty - hy) * 0.6, rx, ry, 2.2, '#5e4028');
      if (tier < 3) { ball(P, rx, ry, 5, 4, '#4a7a34'); ball(P, tx, ty, 8, 7, '#3e6e2e'); }
      else { ball(P, tx, ty, 8.5, 8.5, '#6a6e76'); band(P, hx, hy, tx, ty, 0.85, 6, '#4a4e56'); for (let i = 0; i < 6; i++) { const aa = i * PI / 3; P.p([[tx + Math.cos(aa) * 7, ty + Math.sin(aa) * 7], [tx + Math.cos(aa) * 13, ty + Math.sin(aa) * 13], [tx + Math.cos(aa + 0.35) * 7, ty + Math.sin(aa + 0.35) * 7]], '#bfc4cc'); } }
    },
  };

  // ---------- heads ----------
  function eye(P, x, y, r, col, glow) { P.e(x, y, r, r * 0.8, glow ? sh(col, 0.4) : '#f4efd8'); P.e(x + r * 0.2, y, r * 0.55, r * 0.55, col); P.px(x + r * 0.3, y, '#140c08'); }
  const HEADS = {
    troll(P, j) {
      const [x, y] = j.head, r = j.headR, sk = j.skin;
      P.p([[x - r * 0.9, y - r * 0.3], [x - r * 1.8, y - r * 1.1], [x - r * 0.6, y + r * 0.2]], sh(sk, -0.1)); // ear
      oball(P, x, y, r * 1.05, r * 0.95, sk);
      oball(P, x + r * 0.55, y + r * 0.55, r * 0.75, r * 0.5, sh(sk, -0.05)); // jaw
      P.p([[x + r * 0.6, y - r * 0.15], [x + r * 1.75, y + r * 0.35], [x + r * 1.5, y + r * 0.55], [x + r * 0.7, y + r * 0.35]], sh(sk, 0.05)); // long nose
      P.e(x + r * 1.55, y + r * 0.5, r * 0.18, r * 0.12, sh(sk, -0.4));
      P.l(x + r * 0.05, y - r * 0.38, x + r * 0.95, y - r * 0.28, r * 0.3, sh(sk, -0.35)); // brow ridge
      G.Sculpt.eyeM(j.g, r * j.S); eye(P, x + r * 0.62, y - r * 0.12, r * 0.22, j.tier >= 3 ? '#ffe04a' : '#e8c040', j.tier >= 3); A.part(j.g, 'head');
      P.p([[x + r * 0.55, y + r * 0.85], [x + r * 0.68, y + r * 0.35], [x + r * 0.8, y + r * 0.85]], '#efe6c8'); // tusk
      P.p([[x + r * 1.0, y + r * 0.8], [x + r * 1.1, y + r * 0.45], [x + r * 1.2, y + r * 0.8]], '#efe6c8');
      for (let i = 0; i < 5; i++) P.l(x - r * 0.6 + i * r * 0.3, y - r * 0.8, x - r * 1.0 + i * r * 0.25, y + r * 0.2, 1.1, '#2a3320'); // stringy hair
      if (j.tier >= 2) for (let i = 0; i < 3; i++) P.e(x - r * 0.2 + i * 0.3, y + r * 1.3 + i * 0.8, 1.2, 1, '#e8dcc0');
      if (j.tier >= 3) { for (const dx of [-0.5, 0.2]) P.l(x + r * dx, y - r * 0.8, x + r * (dx - 0.5), y - r * 2.0, 1.6, '#e0d4b0'); P.l(x - r * 0.4, y - r * 1.5, x - r * 1.0, y - r * 1.6, 1.2, '#e0d4b0'); }
    },
    ogre(P, j) {
      const [x, y] = j.head, r = j.headR, sk = j.skin;
      oball(P, x, y, r * 0.95, r * 0.9, sk);
      oball(P, x + r * 0.35, y + r * 0.6, r * 0.95, r * 0.55, sh(sk, -0.05)); // big underbite jaw
      // a bald, lumpy crown with a few warts (the eyes are crisp 2-pixel eyes added after finishing: GIANTS.ogre.post)
      const q = j.q, dk = sh(sk, -0.34);
      P.e(x - r * 0.38, y - r * 0.6, r * 0.3, r * 0.2, sh(sk, 0.1)); P.e(x + r * 0.15, y - r * 0.7, r * 0.26, r * 0.16, sh(sk, 0.12)); // bumps
      for (const [wx, wy] of [[-0.6, -0.15], [0.02, -0.48], [0.72, 0.28]]) P.e(x + r * wx, y + r * wy, q * 0.6, q * 0.6, sh(sk, -0.24)); // warts
      P.l(x + r * 0.1, y - r * 0.27, x + r * 0.92, y - r * 0.2, q * 1.15, dk); // heavy brow ridge over the eye
      P.e(x + r * 1.0, y + r * 0.18, r * 0.22, r * 0.18, sh(sk, 0.05));
      P.p([[x + r * 0.45, y + r * 0.45], [x + r * 0.55, y + r * 0.05], [x + r * 0.65, y + r * 0.45]], '#efe6c8');
      P.p([[x + r * 1.05, y + r * 0.45], [x + r * 1.12, y + r * 0.12], [x + r * 1.2, y + r * 0.45]], '#efe6c8');
      if (j.tier >= 2) { // a crude iron skullcap, strapped on and riveted (sits above the brow, the eyes stay clear)
        P.e(x - r * 0.14, y - r * 0.6, r * 0.84, r * 0.42, '#24242a');
        ball(P, x - r * 0.14, y - r * 0.63, r * 0.78, r * 0.36, j.tier >= 3 ? '#80848c' : '#6c6f76');
        P.l(x - r * 0.9, y - r * 0.34, x + r * 0.6, y - r * 0.42, q * 1.1, '#4a3424'); // strap rim
        rivets(P, [[x - r * 0.48, y - r * 0.5], [x + r * 0.12, y - r * 0.55]], j.tier >= 3 ? '#80848c' : '#6c6f76');
      }
      if (j.tier >= 3) for (let i = 0; i < 3; i++) spike(P, x - r * 0.62 + i * r * 0.42, y - r * 0.88 - (i === 1 ? r * 0.06 : 0), -0.35 + i * 0.3, r * 0.42, 1.3); // three iron spikes on the cap
    },
    hill(P, j) {
      const [x, y] = j.head, r = j.headR, sk = j.skin, hair = j.tier >= 3 ? '#4a2e1a' : '#5a3a22';
      P.e(x - r * 0.4, y - r * 0.15, r * 1.1, r * 1.05, hair); // wild hair mass
      oball(P, x, y, r * 0.92, r * 0.95, sk);
      P.p([[x - r * 0.2, y + r * 0.2], [x + r * 1.0, y + r * 0.15], [x + r * 0.8, y + r * 1.55], [x + r * 0.3, y + r * 1.9], [x - r * 0.2, y + r * 1.3]], hair); // beard
      for (let i = 0; i < 4; i++) P.l(x + r * (0.0 + i * 0.25), y + r * 0.5, x + r * (0.1 + i * 0.2), y + r * 1.6, 0.6, sh(hair, -0.3));
      P.l(x + r * 0.15, y - r * 0.32, x + r * 0.9, y - r * 0.26, r * 0.22, sh(hair, -0.2));
      G.Sculpt.eyeM(j.g, r * j.S); eye(P, x + r * 0.55, y - r * 0.1, r * 0.2, '#3a5a8a'); A.part(j.g, 'head');
      P.p([[x + r * 0.75, y - r * 0.05], [x + r * 1.25, y + r * 0.3], [x + r * 0.8, y + r * 0.35]], sh(sk, 0.05));
      if (j.tier >= 3) { // boar-skull helm
        ball(P, x + r * 0.1, y - r * 0.65, r * 1.0, r * 0.55, '#e0d4b4');
        P.e(x + r * 0.95, y - r * 0.55, r * 0.35, r * 0.25, '#d0c4a4'); P.e(x + r * 0.45, y - r * 0.6, r * 0.14, r * 0.12, '#2a1a12');
        for (const s of [0, 1]) P.p([[x + r * (0.9 + s * 0.15), y - r * 0.4], [x + r * (1.05 + s * 0.15), y - r * 0.95], [x + r * (1.15 + s * 0.15), y - r * 0.35]], '#f4ecd8');
      }
    },
  };

  // ---------- giant gear by tier: hide wraps → bone & leather → iron plates, chains, trophies ----------
  // the waist: the line a belt lies along, from his back (u 0) to his front (1), as wide as the body is there; under a big belly it dips and the
  // belly hangs over it. at(u, y): a point of the cloth hung from it, at height y: it follows the hips and thighs, but can't spread or gather too fast
  function waistOf(j) {
    if (j.waist) return j.waist; const { hipY, gut } = j, yb = hipY - 7, m = 0.5, L = [j.hips(yb)[0] - m], top1 = (x, u) => { const base = yb + 1.4 * u + 2.2 * Math.sin(u * PI); if (!gut) return base; const d = (x - gut[0]) / gut[2]; return Math.abs(d) < 1 ? Math.max(base, Math.min(hipY + 2.6, gut[1] + gut[3] * Math.sqrt(1 - d * d) - 1.8)) : base; };
    const R = [j.hips(gut ? hipY : hipY - 5.6)[1] + m], yr = top1(R[0], 1); for (let i = 1; i <= 14; i++) { const h = j.hips(yb + i * 2), k = j.hips(yr + i * 2), l = L[i - 1], r = R[i - 1]; L.push(Math.max(l - 0.9, Math.min(l + 0.7, h[0] - m))); R.push(Math.min(r + 0.9, Math.max(r - 0.7, k[1] + m))); }
    const pick = (A, d) => { const k = Math.max(0, Math.min(13.99, d / 2)), i = k | 0; return A[i] + (A[i + 1] - A[i]) * (k - i); }, top = (u) => { const x = L[0] + (R[0] - L[0]) * u; return [x, top1(x, u)]; };
    return (j.waist = { top, at: (u, y) => { const l = pick(L, y - yb), r = pick(R, y - yr); return [l + (r - l) * u, y]; } }); }
  const along = (P, j, dy, w, col, u0 = 0.015, u1 = 0.985) => { const W = waistOf(j); let p = W.top(u0); for (let i = 1; i <= 14; i++) { const q = W.top(u0 + (u1 - u0) * i / 14); P.l(p[0], p[1] + dy, q[0], q[1] + dy, w, col); p = q; } }; // (a rope or belt round the waist)
  const HEM = [7, 12, 9, 13, 10, 15, 12, 14, 19, 13, 10, 12, 8];
  function hideLoin(P, j, col) { // ragged hide skirt with a longer front flap, folds and a rope belt
    const { hipY, b } = j, q = j.q || 1.2, W = waistOf(j), more = j.gut ? 3 : 0, N = HEM.length - 1, hem = HEM.map((h, i) => W.at(i / N, hipY + h + more)), T = [], sd = (u, k) => { const a = W.top(u), y1 = hipY + (u ? 8 : 7) + more; return W.at(u, a[1] + (y1 - a[1]) * k); };
    for (let i = 0; i <= 12; i++) T.push(W.top(i / 12)); const all = T.concat([0.25, 0.5, 0.75].map((k) => sd(1, k)), hem.slice().reverse(), [0.75, 0.5, 0.25].map((k) => sd(0, k)));
    all.forEach((p, i) => { const e = all[(i + 1) % all.length]; P.l(p[0], p[1], e[0], e[1], q * 1.7, OL(col)); }); P.p(all, sh(col, -0.3)); // contour, shadow
    const inn = (u0, u1, k, x = 0) => { const o = []; for (let i = 0; i <= 10; i++) o.push(W.top(u0 + (u1 - u0) * i / 10)); for (let i = 10; i >= 0; i--) { const u = u0 + (u1 - u0) * i / 10, t = W.top(u)[1], f = u * N, n = Math.min(N - 1, f | 0), h = HEM[n] + (HEM[n + 1] - HEM[n]) * (f - n); o.push(W.at(u, t + (hipY + h + more - t) * k)); } return o.map(([X, Y]) => [X + x, Y]); };
    P.p(inn(0.01, 0.93, 0.86), col); P.p(inn(0.03, 0.42, 0.62), sh(col, 0.16)); // lit side
    for (let i = 0; i < 5; i++) { const u = 0.15 + i * 0.175, a = W.top(u), e = W.at(u + 0.02, hipY + 9 + more - (i % 2) * 3); P.l(a[0], a[1] + 3, e[0], e[1], q * 0.9, sh(col, -0.42)); } // folds
    for (let i = 0; i < 3; i++) { const p = W.at(0.2 + i * 0.27, hipY + 3 + more + (i % 2) * 3); P.e(p[0], p[1], 1.2 * q, 0.9 * q, sh(col, -0.2)); } // hide spots
    along(P, j, 0.5, 2.8, '#4a3220'); along(P, j, 0, 1, '#8a6a44'); // rope belt
  }
  function cuff(P, j, a, z, t0, t1, r, col, studs) { // a wrap / bracer / greave around part of a limb
    const p0 = lerp(a, z, t0), p1 = lerp(a, z, t1); seg(P, p0[0], p0[1], p1[0], p1[1], r, r * 0.94, col, j.q);
    const n = 3; if (studs) for (let i = 0; i < n; i++) { const p = lerp(p0, p1, (i + 0.5) / n); P.e(p[0] + LX, p[1] + LY, 1.1 * j.q, 1.1 * j.q, studs); P.px(p[0] + LX - 0.5, p[1] + LY - 0.5, '#ffffff'); }
  }
  function spike(P, x, y, a, L, w, col = '#cfd4dc') { const d = [Math.sin(a), -Math.cos(a)], n = [d[1], -d[0]]; // a = 0 points up
    P.p([[x - n[0] * w, y - n[1] * w], [x + d[0] * L, y + d[1] * L], [x + n[0] * w, y + n[1] * w]], sh(col, -0.35)); P.p([[x - n[0] * w, y - n[1] * w], [x + d[0] * L, y + d[1] * L], [x, y]], col); }
  function bonePad(P, x, y, s) { oball(P, x, y, 8 * s, 5.5 * s, '#e0d4b0', 0.3); P.l(x - 6 * s, y + 1.5 * s, x + 6 * s, y + 1.5 * s, 1, '#a89878'); for (let i = 0; i < 3; i++) spike(P, x - 4 * s + i * 4 * s, y - 3 * s, -0.3 + i * 0.3, 7 * s, 1.6 * s, '#f0e8d0'); }
  function ironPlate(P, x, y, rx, ry, col = '#7a808a') { // a bevelled metal plate: contour, shadow, base, lit bevel, shine, rivets
    const oct = (k, dx = 0, dy = 0) => [[-0.7, -1], [0.7, -1], [1, -0.55], [1, 0.6], [0.6, 1], [-0.6, 1], [-1, 0.6], [-1, -0.55]].map(([u, v]) => [x + dx + u * rx * k, y + dy + v * ry * k]);
    P.p(oct(1.13, 0.3, 0.4), OL(col)); P.p(oct(1), sh(col, -0.32)); P.p(oct(0.84, -rx * 0.08, -ry * 0.1), col);
    P.p(oct(0.48, -rx * 0.3, -ry * 0.36), sh(col, 0.2));
    P.l(x - rx * 0.6, y - ry * 0.86, x + rx * 0.45, y - ry * 0.86, 0.9, sh(col, 0.6));
    rivets(P, [[x - rx * 0.7, y - ry * 0.5], [x + rx * 0.7, y - ry * 0.5], [x - rx * 0.6, y + ry * 0.62], [x + rx * 0.6, y + ry * 0.62]], col);
  }
  function pauldron(P, x, y, s, col, nSpikes = 3) { // three overlapping lames, the top one spiked
    for (let i = 2; i >= 0; i--) oball(P, x + i * 1.2 * s, y + i * 3.4 * s, (10.5 - i * 1.4) * s, (5.4 - i * 0.7) * s, sh(col, -i * 0.1), 0.34);
    for (let i = 0; i < 3; i++) P.l(x - (8 - i * 1.4) * s + i * 1.2 * s, y + i * 3.4 * s + 3.2 * s, x + (8 - i * 1.4) * s + i * 1.2 * s, y + i * 3.4 * s + 3.2 * s, 0.8, sh(col, -0.5));
    rivets(P, [[x - 6 * s, y - 1 * s], [x + 6 * s, y - 1 * s]], col);
    for (let i = 0; i < nSpikes; i++) { const t = nSpikes > 1 ? i / (nSpikes - 1) : 0.5; spike(P, x - 6 * s + t * 12 * s, y - 3.6 * s, -0.5 + t * 1, 8 * s, 1.8 * s); }
  }
  function chain(P, x1, y1, x2, y2, n = 6) { for (let i = 0; i <= n; i++) { const t = i / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t + Math.sin(t * PI) * 4; P.e(x, y, 1.9, 1.3, '#3a3e46'); P.e(x, y, 1.5, 1, i % 2 ? '#8a8e96' : '#c8ccd4'); } }
  function skullTrophy(P, x, y, s = 1) { oball(P, x, y, 3.2 * s, 3 * s, '#ece4cc', 0.24); P.e(x - 1.1 * s, y - 0.2 * s, 0.9 * s, 0.9 * s, '#1a1410'); P.e(x + 1.1 * s, y - 0.2 * s, 0.9 * s, 0.9 * s, '#1a1410'); P.r(x - 1.5 * s, y + 2 * s, 3 * s, 1.5 * s, '#d8d0b8'); P.l(x - 0.8 * s, y + 2 * s, x - 0.8 * s, y + 3.4 * s, 0.5, '#5a5040'); P.l(x + 0.6 * s, y + 2 * s, x + 0.6 * s, y + 3.4 * s, 0.5, '#5a5040'); }
  function toothNecklace(P, j) { const { head, headR, b } = j; for (let i = 0; i < 6; i++) { const t = i / 5, x = head[0] - headR * 1.1 + t * headR * 1.6, y = head[1] + headR * 0.95 + Math.sin(t * PI) * 3 * b; P.e(x, y, 0.9, 0.9, '#5a3a22'); spike(P, x, y + 0.5, PI + (t - 0.5) * 0.6, 3.6, 1.1, '#f0e8d0'); } }
  const tierGear = (loinCol, opt = {}) => ({
    gearTorso(P, j) {
      const t = j.tier, { cx, chestY, b, hipY } = j;
      hideLoin(P, j, t >= 3 ? (opt.loin3 || '#4a3a30') : t >= 2 ? (opt.loin2 || '#6b4a2e') : loinCol);
      if (t >= 2) { // studded leather harness, broad belt with a bone buckle
        const lc = opt.leather || '#6a4428', s0 = [cx + 10 * b, chestY - 12], W = waistOf(j), s1 = W.top(0.1);
        P.l(s0[0], s0[1], s1[0], s1[1], 4.4, OL(lc)); P.l(s0[0], s0[1], s1[0], s1[1], 3, lc); P.l(s0[0] - 0.6, s0[1] - 0.6, s1[0] - 0.6, s1[1] - 0.6, 0.8, sh(lc, 0.3));
        for (let i = 1; i < 5; i++) { const p = lerp(s0, s1, i / 5); P.e(p[0], p[1], 1.1, 1.1, t >= 3 ? '#c8ccd4' : '#e0d4b0'); }
        if (opt.belt !== false) { along(P, j, 0, 4.4, OL(lc)); along(P, j, 0, 3, sh(lc, -0.15)); along(P, j, -0.9, 0.8, sh(lc, 0.2)); const [bx, by] = W.top(0.7); if (t >= 3) ironPlate(P, bx, by, 4.2, 3.4, opt.plate || '#7a808a'); else skullTrophy(P, bx, by, 0.9); }
      }
      if (t >= 3) { // iron chest plate, a chain across the body and skull trophies on the belt
        ironPlate(P, cx + 6 * b, chestY - 2, 10 * b, 8, opt.plate || '#7a808a');
        chain(P, j.capeB[0] + 2, j.capeB[1] + 3, cx + 15 * b, chestY + 12, 8);
        for (let i = 0; i < 3; i++) { const p = waistOf(j).top(0.14 + i * 0.18); skullTrophy(P, p[0], p[1] + 6, 0.85); }
      }
      if (opt.torso) opt.torso(P, j);
    },
    gearArm(P, j) {
      const t = j.tier;
      if (t === 1 && opt.wrap !== false) cuff(P, j, j.elN, j.hdN, 0.7, 0.92, 4.6 * j.b, '#8a7458'); // a hide wrist wrap
      if (t === 2) { cuff(P, j, j.elN, j.hdN, 0.52, 0.88, 4.5 * j.b, opt.leather || '#6a4428', '#e0d4b0'); bonePad(P, j.shN[0] - 1, j.shN[1] - 4, 0.85 * j.b); }
      if (t >= 3) { cuff(P, j, j.elN, j.hdN, 0.48, 0.88, 4.7 * j.b, opt.plate || '#7a808a', '#d8dce4'); pauldron(P, j.shN[0] - 2, j.shN[1] - 5, 0.82 * j.b, opt.plate || '#7a808a'); }
      if (opt.arm) opt.arm(P, j);
    },
    gearFarArm(P, j) { if (j.tier >= 2) cuff(P, j, j.elF, j.hdF, 0.52, 0.88, 4.4 * j.b, j.tier >= 3 ? sh(opt.plate || '#7a808a', -0.2) : '#4a3020'); },
    gearLegs(P, j) {
      const t = j.tier, ank = (f) => f.an || [f[0], f[1] - 4];
      if (t >= 2) { A.part(j.g, 'legF'); cuff(P, j, j.kneeF, ank(j.footF), 0.72, 0.95, 4.3 * j.b, t >= 3 ? '#4a4e56' : '#4a3020'); A.part(j.g, 'legN'); cuff(P, j, j.kneeN, ank(j.footN), t >= 3 ? 0.45 : 0.7, 0.95, 4.5 * j.b, t >= 3 ? (opt.plate || '#7a808a') : '#6a4428', t >= 3 ? '#d8dce4' : null); }
      if (t >= 3) ironPlate(P, j.kneeN[0] + 1.5, j.kneeN[1], 4.8 * j.b, 4.2, opt.plate || '#7a808a');
    },
  });

  // ---------- giant specs ----------
  const furRuff = (P, j, col, n = 7) => { // a jagged fur ruff over the shoulders, behind the head
    const { capeB: shF, capeF: shN } = j, pts = [[shF[0] - 6, shF[1] - 5]];
    for (let i = 0; i <= n; i++) { const t = i / n, x = shF[0] - 4 + (shN[0] + 6 - shF[0]) * t, y = shF[1] + (shN[1] - shF[1]) * t; pts.push([x, y + (i % 2 ? 9 : 5)]); }
    pts.push([shN[0] + 6, shN[1] - 6], [(shF[0] + shN[0]) / 2, Math.min(shF[1], shN[1]) - 10]);
    P.p(pts.map(([x, y]) => [x + 0.6, y + 1]), OL(col)); P.p(pts, sh(col, -0.25)); P.p(pts.map(([x, y]) => [x - 1, y - 2.2]), col);
    for (let i = 0; i < n; i++) { const x = shF[0] + (shN[0] - shF[0]) * (i + 0.5) / n; P.l(x, shF[1] - 4, x + 1, shF[1] + 3, 0.9, sh(col, -0.35)); P.l(x - 2, shF[1] - 6, x - 1, shF[1] - 1, 0.8, sh(col, 0.4)); }
  };
  const GIANTS = {
    ogre: Object.assign({ h: 34, skin: '#a08e5c', build: 1.25, belly: 1.5, hunch: 0.25, headR: 14, headX: 9, head: 'ogre', seed: 21, wk: 1.35,
      weaponFn: (P, j) => W8.club(P, j, j.tier >= 3, j.tier),
      // two crisp pixels under the brow, about a third of the way back from the face: pale yellowed white behind, dark pupil in front
      post: (c, j, ox, oy, S) => { const g = c.getContext('2d'), [x, y] = j.head, r = j.headR, ex = Math.round(ox + (x + r * 0.38) * S), ey = Math.round(oy + (y - r * 0.08) * S);
        G.Sculpt.eyeM(g, r * S); g.fillStyle = '#f0e2a8'; g.fillRect(ex, ey, 1, 1); g.fillStyle = '#140c08'; g.fillRect(ex + 1, ey, 1, 1); A.part(g, null); } }, tierGear('#7a6a50')),
    troll: Object.assign({ h: 41, skin: '#5f8458', build: 1.1, belly: 0.95, hunch: 1, armL: 1.35, headR: 11.5, headX: 11, head: 'troll', seed: 33, wk: 1.4,
      weaponFn: (P, j) => W8.club(P, j, j.tier >= 2, j.tier) }, tierGear('#6b5a3a', { loin3: '#3a3028' })),
    hill_giant: Object.assign({ h: 55, skin: '#c8966a', build: 1.3, belly: 1.2, hunch: 0.2, headR: 11.5, head: 'hill', seed: 45, twoHand: true, wk: 1.1,
      weaponFn: (P, j) => W8.trunk(P, j, j.tier) }, tierGear('#8a7458', { torso(P, j) { if (j.tier >= 2) furRuff(P, j, '#8a7052', 5); } })), // a bear-pelt mantle from tier 2
  };
  for (const k in GIANTS) { const s = GIANTS[k]; s.headFn = HEADS[s.head]; }

  // ---------- BLOCKY CONSTRUCTS (golems) ----------
  function block(P, x, y, w, h, col, o = {}) { // chunky block: base face, lit top, shaded side, cracks
    const d = o.depth || Math.min(w, h) * 0.18;
    P.p([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], sh(col, -0.32));
    P.p([[x - w / 2, y - h / 2], [x + w / 2 - d, y - h / 2], [x + w / 2 - d, y + h / 2 - d], [x - w / 2, y + h / 2 - d]], col);
    P.p([[x - w / 2, y - h / 2], [x + w / 2 - d, y - h / 2], [x + w / 2 - d * 1.6, y - h / 2 + d * 0.7], [x - w / 2 + d * 0.5, y - h / 2 + d * 0.7]], sh(col, 0.22));
    if (o.crack) { P.l(x - w * 0.2, y - h * 0.3, x, y, 0.7, sh(col, -0.45)); P.l(x, y, x - w * 0.1, y + h * 0.3, 0.7, sh(col, -0.45)); }
    if (o.rivet) rivets(P, [[x - w / 2 + 2, y - h / 2 + 2], [x + w / 2 - d - 2, y - h / 2 + 2], [x - w / 2 + 2, y + h / 2 - d - 2], [x + w / 2 - d - 2, y + h / 2 - d - 2]], col);
  }
  const R4 = (P, x, y, s, col, w = 1) => { // a carved rune: dark groove, coloured glow, bright core
    const st = (x1, y1, x2, y2) => { P.l(x1, y1, x2, y2, 2.6 * w, sh(col, -0.6)); P.l(x1, y1, x2, y2, 1.6 * w, col); P.l(x1, y1, x2, y2, 0.6 * w, sh(col, 0.6)); };
    st(x - s, y + s * 0.2, x + s, y - s * 0.2); st(x - s * 0.2, y - s, x + s * 0.3, y + s); st(x + s * 0.3, y + s, x + s, y + s * 0.5); };
  // material chunks: rock (jagged boulder), clay (soft lump), ice (faceted crystal), steel (riveted plate)
  // Glowing veins (lava, amethyst) painted inside a body part as it is drawn: a fixed pattern per part (its own seed), clipped
  // to the part's outline, so the veins ride on that part in every frame instead of being sprinkled over the finished sprite.
  function veinsIn(g, clipPath, x, y, w, h, col, seed, n, q) {
    const R = A.rng(seed), core = sh(col, 0.55); g.save(); g.beginPath(); clipPath(g); g.clip();
    for (let k = 0; k < n; k++) { let vx = x - w / 2 + R() * w, vy = y - h / 2 + R() * h; for (let st = 0; st < 14; st++) { g.fillStyle = st % 3 === 0 ? core : col; g.fillRect(vx, vy, q, q); vx += (R() * 2.4 - 1.2) * q; vy += (R() * 2 - 0.7) * q; } }
    g.restore();
  }
  const ellP = (gg, ex, ey, rx, ry, rot) => { gg.moveTo(ex + rx * Math.cos(rot), ey + rx * Math.sin(rot)); gg.ellipse(ex, ey, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, 7); };
  let VEIN = null; // { g, col, q, dens } while a chunk-built body with veins is being drawn: every rock chunk carries its own
  function chunk(P, kind, x, y, w, h, col, seed) {
    const R = A.rng(seed), dk = OL(col);
    if (kind === 'clay') { oball(P, x, y, w / 2, h / 2, col, 0.18); P.e(x + w * 0.1, y + h * 0.05, w * 0.08, h * 0.06, sh(col, -0.3)); return; }
    if (kind === 'steel') { ironPlate(P, x, y, w / 2 + 0.8, h / 2 + 0.8, col); return; } // bevelled, riveted plate with cut corners
    const n = kind === 'ice' ? 6 : 8, pts = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 - PI / 2 + (kind === 'ice' ? 0 : (R() - 0.5) * 0.3), j = kind === 'ice' ? (i % 2 ? 0.86 : 1.06) : 0.84 + R() * 0.24; pts.push([x + Math.cos(a) * w / 2 * j, y + Math.sin(a) * h / 2 * j]); }
    P.p(pts.map(([px, py]) => [x + (px - x) * 1.12 + 0.4, y + (py - y) * 1.12 + 0.6]), dk);
    P.p(pts, sh(col, -0.22));
    P.p(pts.map(([px, py]) => [x - w * 0.06 + (px - x) * 0.8, y - h * 0.07 + (py - y) * 0.78]), col);
    P.p([pts[n - 1], pts[0], pts[1], [x - w * 0.05, y - h * 0.08]].map(([px, py]) => [px * 0.95 + x * 0.05, py * 0.95 + y * 0.05]), sh(col, kind === 'ice' ? 0.45 : 0.2)); // lit top facet
    if (kind === 'ice') { P.l(x - w * 0.2, y - h * 0.25, x + w * 0.05, y + h * 0.2, 0.8, '#ffffff'); }
    else { P.l(x - w * 0.15, y - h * 0.1, x + w * 0.1, y + h * 0.15, 0.6, sh(col, -0.45)); if (R() < 0.6) P.l(x + w * 0.1, y + h * 0.15, x + w * 0.22, y + h * 0.05, 0.6, sh(col, -0.45)); }
    if (VEIN) veinsIn(VEIN.g, (gg) => { pts.forEach(([px, py], i) => (i ? gg.lineTo(px, py) : gg.moveTo(px, py))); gg.closePath(); }, x, y, w * 0.9, h * 0.9, VEIN.col, seed * 7 + 13, Math.max(1, Math.round((w * h) / 260 * VEIN.dens)), VEIN.q);
  }
  // shading per material: ice darkens into deep blue, not grey
  const hx3 = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  let TINT = null; const tn = (c, k) => { if (!TINT || k >= 0) return sh(c, k); const a = hx3(c), t = Math.min(0.92, -k * 1.25); return '#' + a.map((v, i) => Math.round(v + (TINT[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  // One length of a construct's body, cut the way its material is: tapered from a to b (half widths w1 → w2), with a lit
  // plane on the light's side, a face, and a shaded plane. rock: chipped stone · lava: the same, with fire in its seams ·
  // ice: a long cut shard · steel: a rimmed, riveted plate · clay: moulded round by hand
  function hewn(P, kind, a, e, w1, w2, col, seed, q) {
    const dx = e[0] - a[0], dy = e[1] - a[1], L = Math.hypot(dx, dy) || 0.01, d = [dx / L, dy / L]; let n = [-d[1], d[0]]; if (n[0] * LX + n[1] * LY < 0) n = [-n[0], -n[1]];
    const at = (t, s) => { const w = w1 + (w2 - w1) * t; return [a[0] + dx * t + n[0] * w * s, a[1] + dy * t + n[1] * w * s]; };
    if (kind === 'clay') { seg(P, a[0], a[1], e[0], e[1], w1, w2, col, q); P.l(...at(0.55, -0.7), ...at(0.66, 0.1), q * 0.7, tn(col, -0.36)); return; } // (a pinch left by the maker's thumb)
    const R = A.rng(seed), rock = kind === 'rock' || kind === 'lava', j = () => (rock ? (R() - 0.5) * 0.22 : 0);
    const pr = kind === 'ice' ? [[-0.04, 0.45], [0.16, 1.08], [0.6, 0.94], [1.04, 0.6]] : kind === 'steel' ? [[-0.02, 0.86], [0.08, 1], [0.92, 1], [1.02, 0.86]] : [[-0.03, 0.7], [0.12, 1.02], [0.52, 1.06], [0.86, 1], [1.03, 0.72]];
    const A1 = pr.map(([t, s]) => [t, s + j()]), B1 = pr.map(([t, s]) => [t, -s - j()]).reverse(), all = A1.concat(B1), wm = (w1 + w2) / 2;
    P.p(all.map(([t, s]) => at(t + (t < 0.5 ? -1 : 1) * q / L * 0.8, s + Math.sign(s) * q / wm)), OL(col)); // contour
    P.p(all.map(([t, s]) => at(t, s)), tn(col, -0.34));
    P.p(A1.map(([t, s]) => at(t, s)).concat(B1.map(([t, s]) => at(t, s * 0.34 + 0.02))), col);
    const i0 = kind === 'ice' ? 0.3 : 0.5; P.p(A1.slice(0, -1).map(([t, s]) => at(t, s)).concat([at(0.78, i0 + 0.12), at(0.42, i0 - 0.08), at(0.06, i0)]), tn(col, kind === 'ice' ? 0.42 : 0.24));
    if (kind === 'ice') { P.l(...at(0.1, 0.72), ...at(0.7, 0.62), q * 0.6, '#ffffff'); P.l(...at(0.2, -0.3), ...at(0.95, 0.1), q * 0.55, tn(col, 0.5)); }
    else if (kind === 'steel') { for (const [t0, t1] of [[0, 0.13], [0.87, 1]]) { P.p([at(t0, 0.98), at(t1, 1.06), at(t1, -1.06), at(t0, -0.98)], tn(col, -0.42)); P.l(...at((t0 + t1) / 2, 0.9), ...at((t0 + t1) / 2, 0), q * 0.6, tn(col, 0.3)); } P.l(...at(0.24, -0.4), ...at(0.76, -0.4), q * 0.55, tn(col, -0.5)); }
    else { P.l(...at(0.3, 0.3), ...at(0.5, -0.2), q * 0.65, tn(col, -0.5)); P.l(...at(0.5, -0.2), ...at(0.8, 0.05), q * 0.65, tn(col, -0.5)); }
    if (VEIN && kind === 'lava') veinsIn(VEIN.g, (gg) => { all.forEach(([t, s], i) => { const p = at(t, s * 0.86); i ? gg.lineTo(p[0], p[1]) : gg.moveTo(p[0], p[1]); }); gg.closePath(); }, (a[0] + e[0]) / 2, (a[1] + e[1]) / 2, Math.abs(dx) + wm, Math.abs(dy) + wm, VEIN.col, seed * 7 + 13, Math.max(1, Math.round(L * wm / 130 * VEIN.dens)), VEIN.q);
  }
  // a flat-faced mass (chest, hips, foot, head): the outline pts, then its planes [pts, shade]
  function slab(P, pts, col, q, planes) {
    const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    P.p(pts.map(([x, y]) => { const l = Math.hypot(x - mx, y - my) || 1, k = 1 + q * 1.15 / l; return [mx + (x - mx) * k, my + (y - my) * k]; }), OL(col));
    P.p(pts, col); for (const [pp, k] of planes || []) P.p(pp, typeof k === 'string' ? k : tn(col, k));
  }
  function golem(spec, pose, tier) {
    const H = Math.round(spec.h * (1 + (tier - 1) * (spec.grow != null ? spec.grow : 0.05))), S = H / 100, q = 1.1 / S;
    const W = Math.ceil(H * 1.9) + 10, Hc = Math.ceil(H * 1.6) + 8;
    const [c, g] = A.canvas(W, Hc), P = pen2(g);
    const ox = Math.round(W * 0.42), oy = Hc - 3;
    g.translate(ox, oy); g.scale(S, S);
    const ph = (pose.walk || 0) * PI / 2, sw = Math.sin(ph), atk = pose.atk || 0, GA = G.Gait && G.Gait.two(pose, { k: S, A: 14, up: 7, leg: 36, cad: 0.72, bob: 2.8, n: 1.5, f: 0, L: 17 * (spec.build || 1), fc: 1.4 * (spec.build || 1), z: 5, kind: spec.kind === 'clay' ? 'bare' : 'slab' }), bob = GA ? 2.8 - GA.bob : -Math.abs(Math.cos(ph)) * 1.4 * (atk ? 0 : 1); // (GA: walking, js/gait.js)
    const col = spec.cols ? spec.cols[tier - 1] : spec.col, core = spec.core, b = spec.build || 1, kind = spec.kind || 'rock', sd = spec.seed || 5, clay = kind === 'clay', ice = kind === 'ice', steel = kind === 'steel', lava = kind === 'lava';
    const hipY = -40 + bob + (atk === 2 ? 1.5 : 0), lean = atk === 2 ? 4.5 : atk === 1 ? -3 : 0;
    const chestY = -61 + bob + (atk === 2 ? 1.5 : 0), cx = lean, hc = lean * 0.35; // (the hips give a little with the blow)
    const shN = [cx + (atk === 2 ? -5 : -13) * b, chestY - 7.5], shF = [cx + 16 * b, chestY - 8]; // (seen a little from the front: the near shoulder toward its back, over the chest; the far one at the front edge, behind it. The chest turns into the blow)
    let uaN, faN, uaF, faF;
    // haymaker: pull the fist back, then swing it through; walking, the arms hang and swing against the legs
    if (atk === 1) { uaN = -1.15; faN = -2.35; uaF = 0.6; faF = 1.15; } else if (atk === 2) { uaN = 1.32; faN = 1.5; uaF = -0.15; faF = 0.2; } else { uaN = -0.06 - sw * 0.24; faN = uaN + 0.3; uaF = 0.2 + sw * 0.2; faF = uaF + 0.24; } // swing against the legs, but never so far that an arm vanishes into the torso
    const elN = J(shN[0], shN[1], atk === 2 ? 21 : 19, uaN), hdN = J(elN[0], elN[1], atk === 2 ? 20 : 18, faN), elF = J(shF[0], shF[1], 19, uaF), hdF = J(elF[0], elF[1], 18, faF);
    const st = atk === 2 ? 3 : 0, footN = [8.5 * b + sw * 9 + st, 0], footF = [-8 * b - sw * 9 - st, 0];
    const hpN = [hc + 5.8 * b, hipY - 0.5], hpF = [hc - 5.8 * b, hipY - 0.5], kneeN = [7.6 * b + sw * 5.5 + st + 0.6, -20 + bob * 0.4], kneeF = [-6.4 * b - sw * 5.5 - st * 0.4, -20 + bob * 0.4];
    if (GA) { hpN[0] = 3.4 * b; hpF[0] = -3.4 * b; for (const [v, F, x, hp, kn] of [[footN, GA.n, 1.5, hpN, kneeN], [footF, GA.f, 0, hpF, kneeF]]) { const T = { tilt: F.tilt * 0.6 }; v[0] = x + F.x; v[1] = F.y; v.F = T; v.toe = v[0] + 9 * b; v.heel = v[0] - 6.5 * b; v.an = G.Gait.ankle(T, v[0], v[1] - 5, v.toe, v.heel, v[1]); [kn[0], kn[1]] = G.Gait.knee(hp[0], hp[1], v.an[0], v.an[1], 19.5, 16.5, 1); } }
    const hx = cx + 7 * b + (spec.headX || 0), hy = chestY - 25 - (spec.headY || 0);
    TINT = ice ? [34, 92, 164] : null; VEIN = spec.lavaVeins ? { g, col: spec.lavaVeins, q, dens: 0.75 + tier * 0.25 } : null; // lava cracks ride on every rock of the body
    // whole screen pixels at a rig position, so eyes and seams stay crisp at any size
    const dot = (x, y, w, h, cc) => { g.fillStyle = cc; g.fillRect((Math.round(ox + x * S) - ox) / S, (Math.round(oy + y * S) - oy) / S, w / S, h / S); };
    const jt = { g, cx, chestY, hipY, shN, shF, elN, hdN, elF, hdF, kneeN, kneeF, footN, footF, b, tier, pose, sw, q, S, hx, hy, dot, col };
    const jointC = steel ? '#c89a3a' : lava ? '#e8601a' : tn(col, -0.45), joint = (p, r, far) => { P.e(p[0], p[1], r + q * 0.8, r + q * 0.8, OL(col)); P.e(p[0], p[1], r, r, far ? sh(jointC, -0.35) : jointC); if (steel || lava) P.e(p[0] - r * 0.3, p[1] - r * 0.3, r * 0.4, r * 0.4, sh(jointC, far ? 0 : 0.5)); };
    const arm = (s, e, h, far) => { const cc = far ? tn(col, -0.24) : col, k = far ? 100 : 50;
      hewn(P, kind, [s[0], s[1] + 2], e, 5 * b, 4.2 * b, cc, sd + k + 1, q); if (!clay) joint(e, 3.1 * b, far);
      hewn(P, kind, lerp(e, h, 0.06), lerp(e, h, 0.8), 4.1 * b, 5.1 * b, cc, sd + k + 2, q);
      const d = [Math.sin(ang(e, h)), 0], a = ang(e, h), u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], F = (l, w) => [h[0] + u[0] * l * b + v[0] * w * b, h[1] + u[1] * l * b + v[1] * w * b]; // the fist: a square block of knuckles, the fingers cut into it
      if (clay) { seg(P, ...F(-1, 0), ...F(4.4, 0), 6 * b, 6.2 * b, cc, q); } else hewn(P, kind, F(-2.6, 0), F(8.6, 0), 6.4 * b, 6.9 * b, tn(cc, 0.08), sd + k + 3, q);
      for (const w of [-2.4, 1.4]) P.l(...F(4.6, w), ...F(9.2, w), q * 0.8, tn(cc, -0.5)); };
    const leg = (hp, k, f, far) => { const cc = far ? tn(col, -0.22) : col, sk = far ? 10 : 20;
      hewn(P, kind, hp, k, 6.1 * b, 4.8 * b, cc, sd + sk, q); if (!clay) joint(k, 3.3 * b, far);
      hewn(P, kind, lerp(k, f.an || f, 0.08), f.an || [f[0], -5], 4.7 * b, 5.6 * b, cc, sd + sk + 1, q);
      if (f.F) { g.save(); g.translate(0, f[1]); if (f.F.tilt) { const px = f.F.tilt > 0 ? f.toe : f.heel; g.translate(px, 0); g.rotate(f.F.tilt); g.translate(-px, 0); } }
      const X = (x) => f[0] + x * b; if (clay) { P.er(X(1.6), -3.6, 8.2 * b + q, 4 + q * 0.6, 0, OL(cc)); P.er(X(1.6), -3.6, 8.2 * b, 4, 0, tn(cc, -0.3)); P.er(X(1), -4.4, 7 * b, 2.9, 0, cc); for (const x of [5, 7.6]) P.l(X(x), -4, X(x + 0.8), -0.6, q * 0.6, tn(cc, -0.45)); }
      else slab(P, [[X(-6), -7.5], [X(2.4), -8.6], [X(7.6), -5.4], [X(9.8), -3], [X(9.4), 0], [X(-7), 0]], tn(cc, -0.05), q, [[[[X(-6), -7.5], [X(2.4), -8.6], [X(7.6), -5.4], [X(1), -4.6], [X(-6.4), -4.6]], ice ? 0.4 : 0.2], [[[X(-6.8), -2.4], [X(9.6), -2.4], [X(9.4), 0], [X(-7), 0]], -0.3]]); if (f.F) g.restore(); };
    // a shoulder: a cap set on the corner of the chest
    const cap2 = (s, far) => { const cc = far ? tn(col, -0.1) : tn(col, 0.05), k = far ? 0.92 : 1, Z = (x) => s[0] + x * b * k, V = (y) => s[1] + y * k;
      if (clay) { P.er(Z(0), V(0), 7 * b * k + q, 6 * k + q, 0.1, OL(cc)); P.er(Z(0), V(0), 7 * b * k, 6 * k, 0.1, tn(cc, -0.28)); P.er(Z(-0.7), V(-0.9), 6 * b * k, 4.8 * k, 0.1, cc); P.er(Z(-2.2), V(-2.6), 2.8 * b * k, 1.7 * k, 0.1, tn(cc, 0.24)); return; }
      const p = ice ? [[-7.4, 2], [-5.4, -4.4], [0.6, -8], [6.6, -3.6], [7.6, 3], [1, 6.4]] : steel ? [[-7.6, 4.4], [-7.6, -2.6], [-4.6, -6], [4.6, -6], [7.6, -2.6], [7.6, 4.4]] : [[-7.4, 3.6], [-7, -3.6], [-2.6, -6.4], [4.4, -5.8], [7.6, -1.2], [7, 4.4], [0.4, 6]], T = p.map(([x, y]) => [Z(x), V(y)]);
      slab(P, T, cc, q, [[[T[0], T[1], T[2], T[3], [Z(3), V(-2.4)], [Z(-4.4), V(-0.6)]], ice ? 0.5 : 0.26], [[T[3], T[4], T[5], [Z(2.6), V(4.4)], [Z(3), V(-2.4)]], -0.3]]);
      if (steel) { P.l(Z(-7), V(2.6), Z(7), V(2.6), q * 0.8, tn(col, -0.5)); rivets(P, [[Z(-4.4), V(-1)], [Z(3.6), V(-1)]], col); }
      if (lava) P.l(Z(-4), V(1.4), Z(4), V(3), q * 0.8, '#ff7a1a'); };
    // back to front: the far arm and its shoulder, the far leg, the body, the near leg, the head, the near arm
    A.part(g, 'armF'); arm(shF, elF, hdF, true); cap2(shF, true); if (spec.shF) spec.shF(P, jt);
    A.part(g, 'legF'); leg(hpF, kneeF, footF, true);
    A.part(g, 'torso', { zs: 1.25 }); const X = (x) => cx + x * b, Y = (y) => chestY + y, HX = (x) => hc + x * b;
    if (!clay) slab(P, [[HX(-9.6), hipY - 6], [HX(10), hipY - 6], [HX(11), hipY + 1], [HX(4), hipY + 6], [HX(-4), hipY + 6], [HX(-10.4), hipY + 1]], tn(col, -0.3), q, [[[[HX(-9.6), hipY - 6], [HX(10), hipY - 6], [HX(10.4), hipY - 3], [HX(-9.8), hipY - 3]], -0.05]]); // the girdle the thighs hang from
    A.part(g, 'legN'); leg(hpN, kneeN, footN, false);
    // hips, then a waist, then a chest that opens out to the shoulders
    A.part(g, 'torso', { zs: 1.25 }); if (clay) { seg(P, HX(-3.4), hipY + 0.6, HX(3.6), hipY + 0.6, 7.4, 7.4, tn(col, -0.12), q); seg(P, (cx + hc) / 2, hipY - 5, X(0), Y(3), 9 * b, 11.4 * b, tn(col, -0.06), q); }
    else {
      slab(P, [[HX(-8), hipY - 4], [X(-9.6), Y(6)], [X(10.6), Y(6)], [HX(9), hipY - 4]], tn(col, steel ? -0.5 : -0.24), q, steel ? [] : [[[[HX(3.4), hipY - 4], [X(4), Y(6)], [X(10.6), Y(6)], [HX(9), hipY - 4]], -0.42]]);
      if (lava) { P.l(X(-8.6), Y(7.4), X(-2), Y(9), q * 0.9, '#ff7a1a'); P.l(X(-2), Y(9), X(4), hipY - 5, q * 0.9, '#ff9a2a'); P.l(X(4), hipY - 5, X(9), hipY - 7, q * 0.9, '#ff7a1a'); }
      if (steel) for (let i = 0; i < 3; i++) { const t = i / 2.6 + 0.1, y = hipY - 5 + (Y(7) - hipY + 5) * t; P.l(X(-8), y, X(9), y, q * 0.9, i % 2 ? '#c89a3a' : tn(col, -0.1)); } // the bellows at its waist
    }
    A.part(g, 'spine', { t: 3 }); if (spec.back) spec.back(P, jt); A.part(g, 'torso', { zs: 1.25 }); 
    if (clay) { seg(P, X(-9), Y(-6), X(9.4), Y(-6), 8.8, 8.8, col, q); P.er(X(0.5), Y(0), 14.4 * b, 11, 0, tn(col, -0.3)); P.er(X(-0.8), Y(-1.4), 13.4 * b, 9.6, 0, col); P.er(X(-6), Y(-8.6), 7.4 * b, 3.4, -0.1, tn(col, 0.2)); }
    else {
      const o = [[-9, -16.5], [-16, -12.5], [-17, -4], [-13.6, 6], [-9.6, 11.5], [10.4, 11.5], [14.4, 6], [17, -4], [16, -12.5], [9.6, -16.5]].map(([x, y], i) => { const rr = A.rng(sd * 3 + i); return kind === 'rock' || lava ? [X(x + (rr() - 0.5) * 1.6), Y(y + (rr() - 0.5) * 1.6)] : [X(x), Y(y)]; });
      slab(P, o, col, q, ice ? [
        [[o[0], o[1], [X(-5), Y(-6)], [X(2), Y(-15)]], 0.5], [[o[1], o[2], [X(-6), Y(3)], [X(-5), Y(-6)]], 0.24], [[o[2], o[3], o[4], [X(-6), Y(3)]], -0.08], [[o[4], o[5], [X(8), Y(4)], [X(-6), Y(3)]], -0.2], [[o[5], o[6], o[7], [X(8), Y(4)]], -0.42], [[o[7], o[8], [X(9), Y(-6)], [X(8), Y(4)]], -0.22], [[o[8], o[9], [X(2), Y(-15)], [X(9), Y(-6)]], 0.12]]
        : [[[o[0], o[1], o[2], [X(-10), Y(-7)], [X(8), Y(-8)], o[8], o[9]], 0.22], [[o[3], o[4], o[5], o[6], [X(9), Y(4.6)], [X(-8), Y(5.4)]], -0.22], [[o[5], o[6], o[7], o[8], [X(11.4), Y(-7)], [X(9.6), Y(4.6)]], -0.36]]);
      if (kind === 'rock' || lava) { const sc = lava ? '#ff7a1a' : tn(col, -0.52); P.l(X(1.6), Y(-15.6), X(2.4), Y(-8), q * 0.8, sc); P.l(X(-13), Y(5.4), X(-6.6), Y(4.4), q * 0.8, sc); P.l(X(-13.6), Y(-3), X(-8.6), Y(0.4), q * 0.7, sc); P.l(X(-8.6), Y(0.4), X(-9.6), Y(4.4), q * 0.7, sc); P.l(X(-1), Y(8), X(1), Y(11), q * 0.7, sc); }
      if (steel) { P.l(X(-15), Y(-11.6), X(14.6), Y(-11.6), q * 0.7, tn(col, 0.6)); P.l(X(-12.6), Y(6.4), X(13), Y(6.4), q * 0.9, tn(col, -0.5)); rivets(P, [[X(-13.6), Y(-8)], [X(-13), Y(2)], [X(-6), Y(-13.6)], [X(-7.6), Y(9)], [X(7.6), Y(9)]], col); }
      if (VEIN) veinsIn(g, (gg) => { o.forEach((p, i) => (i ? gg.lineTo(p[0], p[1]) : gg.moveTo(p[0], p[1]))); gg.closePath(); }, cx, chestY, 30 * b, 26, VEIN.col, sd * 7 + 31, Math.round(3 * VEIN.dens + 1), q);
    }
    if (spec.torso) spec.torso(P, jt);
    if (core) { // glowing core grows with tier, in a socket cut for it: on the front of the chest, so from the side it sits toward the edge the golem faces, narrowed by the turn
      const k = cx + (8.6 - tier * 0.35) * b, ky = chestY - 1.5, r = 3.6 + tier * 0.95, rx = r * 0.74; A.part(g, 'eye1'); P.e(k, ky, rx + 1.8, r + 2.2, OL(col)); P.e(k, ky, rx + 0.9, r + 1.1, sh(core, -0.5)); P.e(k, ky, rx, r, core); P.e(k + rx * 0.05, ky - r * 0.28, rx * 0.46, r * 0.46, sh(core, 0.65));
      if (tier >= 3 && !spec.noRays) for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; P.l(k + Math.cos(a) * (r + 1.6), ky + Math.sin(a) * (r + 1.6), k + Math.cos(a) * (r + 5), ky + Math.sin(a) * (r + 5), q * 0.8, core); }
    }
    const rc = spec.runeCol || core || '#4af0e0'; if (spec.runes !== false && tier >= 2) { A.part(g, 'torso', { zs: 1.25 }); R4(P, X(-1.5), Y(-6.8), 3, rc, q * 0.7); if (tier >= 3) { A.part(g, 'legN'); R4(P, (kneeN[0] + footN[0]) / 2, (footN.an ? (kneeN[1] + footN.an[1]) / 2 : -12), 2.6, rc, q * 0.7); } }
    // the neck and head, up clear of the shoulders and out in front of them
    A.part(g, 'neck'); { const n0 = [cx + 3 * b, chestY - 15], n1 = [hx - 1.4, hy + 5]; P.l(n0[0], n0[1], n1[0], n1[1], 9.4 + q * 1.6, OL(col)); P.l(n0[0], n0[1], n1[0], n1[1], 9.4, tn(col, steel ? -0.5 : -0.4)); P.l(n0[0] - 2.4, n0[1], n1[0] - 2.4, n1[1], 2.6, tn(col, -0.18));
      if (clay) { P.er(cx + 2.6 * b, chestY - 14.2, 8.6 + q * 0.5, 3 + q * 0.5, 0.05, OL(col)); P.er(cx + 2.6 * b, chestY - 14.6, 8.4, 2.5, 0.05, tn(col, 0.12)); } else { const cl = steel ? '#c89a3a' : tn(col, 0.1); slab(P, [[X(-6), Y(-13.4)], [X(-4.4), Y(-18)], [X(9.6), Y(-18)], [X(11.4), Y(-13.4)]], cl, q * 0.8, [[[[X(-4.4), Y(-18)], [X(9.6), Y(-18)], [X(9.8), Y(-16.6)], [X(-5), Y(-16.6)]], 0.3]]); } } // the collar
    A.part(g, 'head'); HEADG[spec.face || kind](P, hx, hy, q, tn(col, 0.06), jt, spec.eye || core || '#4af0e0');
    if (spec.head) spec.head(P, jt, hx, hy);
    // near arm and its shoulder, over everything
    A.part(g, 'armN'); arm(shN, elN, hdN, false); cap2(shN, false);
    if (spec.arm) spec.arm(P, jt);
    g.setTransform(1, 0, 0, 1, 0, 0);
    VEIN = null; TINT = null;
    A.finish(c, { seed: sd + (pose.walk || 0) * 5 + atk * 3, noise: spec.noise || 0.1, grad: 0.1 });
    if (spec.post) spec.post(c, jt, ox, oy, S);
    return { c, ax: ox, ay: oy, h: H, face: { x: Math.round(ox + hx * S), y: Math.round(oy + hy * S), r: Math.round(10 * S) },
      hand: [ox + hdN[0] * S, oy + hdN[1] * S], elbow: [ox + elN[0] * S, oy + elN[1] * S], handF: [ox + hdF[0] * S, oy + hdF[1] * S] };
  }
  // the faces: each turned to the foe, two lit eyes under a brow, a jaw of its own
  const HEADG = {
    rock(P, x, y, q, col, j, ec) { // a carved block: a heavy brow, a blunt nose, a square jaw
      slab(P, [[x - 8, y - 6], [x - 5.4, y - 9], [x + 5.6, y - 9], [x + 8.6, y - 5.4], [x + 9.4, y + 1], [x + 8, y + 7.4], [x + 0.6, y + 8.6], [x - 6.4, y + 5.6], [x - 8.4, y]], col, q, [
        [[[x - 8, y - 6], [x - 5.4, y - 9], [x + 5.6, y - 9], [x + 8.6, y - 5.4], [x + 1, y - 4.6]], 0.26], [[[x - 8.4, y], [x - 8, y - 6], [x - 2, y - 4.8], [x - 2.6, y + 6.8], [x - 6.4, y + 5.6]], -0.2], [[[x - 2.6, y + 3.4], [x + 8.8, y + 3.4], [x + 8, y + 7.4], [x + 0.6, y + 8.6], [x - 2.6, y + 6.8]], -0.12]]);
      P.p([[x - 2.6, y - 5], [x + 10.4, y - 5.4], [x + 10, y - 2.4], [x - 2.4, y - 2]], tn(col, 0.14)); eyes(j, x, y - 1.6, ec, col); P.l(x + 1, y + 4.6, x + 8.4, y + 4.2, q * 0.8, tn(col, -0.6)); },
    lava(P, x, y, q, col, j, ec) { // cracked basalt with a furnace for a mouth
      slab(P, [[x - 8, y - 5], [x - 4.6, y - 9], [x + 3.4, y - 9.4], [x + 8.8, y - 5.6], [x + 9.6, y - 1], [x + 8.6, y + 6], [x + 4, y + 9], [x - 4.6, y + 7], [x - 8.6, y + 1]], col, q, [
        [[[x - 8, y - 5], [x - 4.6, y - 9], [x + 3.4, y - 9.4], [x + 8.8, y - 5.6], [x + 0.6, y - 4.6]], 0.3], [[[x - 8.6, y + 1], [x - 8, y - 5], [x - 2.6, y - 4.6], [x - 3, y + 7], [x - 4.6, y + 7]], -0.3]]);
      P.p([[x - 2.6, y - 5.2], [x + 10.2, y - 6], [x + 9.6, y - 2.4], [x + 3.4, y - 2.8], [x - 2.4, y - 2]], tn(col, 0.2)); eyes(j, x, y - 1.8, '#ffd060', col); P.p([[x, y + 3.4], [x + 8.8, y + 2.8], [x + 7.6, y + 6.4], [x + 1.4, y + 7]], '#5a1408'); P.p([[x + 0.8, y + 4.2], [x + 8.2, y + 3.6], [x + 7.2, y + 5.8], [x + 1.8, y + 6.2]], ec); P.l(x + 4.6, y + 3.4, x + 4.4, y + 6.4, q * 0.7, tn(col, -0.2)); P.l(x - 6.4, y - 3, x - 3.4, y + 1.4, q * 0.7, ec); },
    ice(P, x, y, q, col, j, ec) { // cut like a gem: a sharp brow, long cheeks to a point
      slab(P, [[x - 8.4, y - 3], [x - 5, y - 9], [x + 3, y - 10.6], [x + 9, y - 5.6], [x + 9.4, y + 0.6], [x + 5, y + 9.6], [x - 1.6, y + 7.4], [x - 7.4, y + 3.4]], col, q, [
        [[[x - 8.4, y - 3], [x - 5, y - 9], [x + 3, y - 10.6], [x + 1.4, y - 5]], 0.5], [[[x + 3, y - 10.6], [x + 9, y - 5.6], [x + 1.4, y - 5]], 0.2], [[[x - 8.4, y - 3], [x + 1.4, y - 5], [x - 1.6, y + 7.4], [x - 7.4, y + 3.4]], -0.16], [[[x + 9.4, y + 0.6], [x + 5, y + 9.6], [x - 1.6, y + 7.4], [x + 3, y + 3]], -0.3]]);
      P.p([[x - 2.4, y - 5.2], [x + 10.4, y - 5.8], [x + 9.2, y - 2.8], [x - 1.8, y - 2.2]], '#f2fbff'); eyes(j, x, y - 2, ec, '#6aa8d0'); P.l(x + 2, y + 5, x + 7, y + 4.2, q * 0.7, tn(col, -0.6)); },
    steel(P, x, y, q, col, j, ec) { // a great helm: a domed crown, a visor slit, a grille over the jaw
      slab(P, [[x - 8.6, y - 2], [x - 7, y - 7.6], [x - 2, y - 10.4], [x + 4, y - 10], [x + 8.6, y - 6.4], [x + 9.6, y - 1], [x + 9.2, y + 6.4], [x + 5, y + 8.8], [x - 5, y + 8], [x - 8.4, y + 5]], col, q, [
        [[[x - 8.6, y - 2], [x - 7, y - 7.6], [x - 2, y - 10.4], [x + 4, y - 10], [x + 2, y - 6.6], [x - 5, y - 4]], 0.34], [[[x - 8.6, y - 2], [x - 5, y - 3], [x - 4.4, y + 8], [x - 5, y + 8], [x - 8.4, y + 5]], -0.3], [[[x - 1, y + 2.6], [x + 9.4, y + 2.4], [x + 9.2, y + 6.4], [x + 5, y + 8.8], [x - 0.6, y + 8.2]], -0.18]]);
      P.p([[x - 3.6, y - 5.4], [x + 10.6, y - 5.6], [x + 10.6, y - 3.4], [x - 3.6, y - 3.2]], '#c89a3a'); eyes(j, x, y - 2.4, ec, col, true); for (const k of [1.4, 4.4, 7.4]) P.l(x + k, y + 4, x + k, y + 7.4, q * 0.7, tn(col, -0.62)); P.e(x - 5.6, y + 1, 2.4, 2.4, OL(col)); P.e(x - 5.8, y + 0.8, 1.7, 1.7, '#c89a3a'); },
    clay(P, x, y, q, col, j, ec) { // pressed out by hand: a round crown, thumbed eye hollows, a slot of a mouth
      P.er(x, y, 9.4 + q, 9.8 + q, 0, OL(col)); P.er(x, y, 9.4, 9.8, 0, tn(col, -0.26)); P.er(x + 0.4, y - 1.2, 8.4, 8.2, 0, col); P.er(x - 1.4, y - 5.8, 5, 2.4, -0.15, tn(col, 0.26));
      P.er(x + 3, y - 2.8, 7, 1.6, -0.04, tn(col, 0.16)); eyes(j, x, y - 1.4, ec, col); P.er(x + 4.4, y + 5.6, 3.6, 1.3, -0.05, tn(col, -0.62)); },
  };
  // the eyes: whole pixels, a dark hollow with two lit pupils
  function eyes(j, x, y, ec, col, slit) { const { dot, S, tier, g } = j, w = Math.max(4, Math.round(10.4 * S)), h = S > 0.4 ? 2 : 1, dk = '#120c12', px = 1 / S, x0 = x - (S < 0.4 ? 2 : 0.8);
    dot(x0, y, w, h + (S > 0.4 ? 1 : 1), dk); const e = S > 0.5 ? 2 : 1; G.Sculpt.eyeN(g, 8.5 * S); dot(x0 + px, y, e, h, ec); G.Sculpt.eyeF(g, 8.5 * S); dot(x0 + (w - e) * px - (slit ? px * 0.6 : 0), y, e, h, ec);
    if (tier >= 2) { G.Sculpt.eyeN(g, 8.5 * S); dot(x0 + px, y, 1, 1, sh(ec, 0.6)); G.Sculpt.eyeF(g, 8.5 * S); dot(x0 + (w - 1) * px - (slit ? px * 0.6 : 0), y, 1, 1, sh(ec, 0.6)); } A.part(j.g, 'head'); }
  const GOLEMS = {
    clay_golem: { h: 33, headY: 1.5, headX: 1, kind: 'clay', cols: ['#9a6a4a', '#b0603a', '#a8583a'], core: '#ffd23a', runeCol: '#ffe08a', eye: '#ffe08a', build: 1.05, seed: 11, noise: 0.08, // raw clay → kiln-fired, rope-bound → iron-riveted
      head(P, j, hx, hy) { R4(P, hx + 1.4, hy - 7, 1.8, j.tier >= 3 ? '#fff0a0' : '#ffd23a', j.q * 0.55); }, // the 'emet' rune on the brow
      torso(P, j) { const { cx, chestY, tier, q, hipY } = j;
        for (let i = 0; i < 3; i++) P.l(cx - 8 + i * 6, chestY + 9, cx - 7 + i * 6, chestY + 12, q * 0.9, sh(j.col, -0.4)); // finger gouges down its middle
        if (tier >= 2) { for (const [y, w] of [[hipY - 7, 10.4], [hipY - 2.4, 10.8]]) { P.l(cx - w, y, cx + w + 1, y + 1.2, 3.2 * q, '#4a3220'); P.l(cx - w, y - 0.6, cx + w + 1, y + 0.6, 1.6 * q, '#c8a060'); for (let k = 0; k < 4; k++) P.l(cx - w + 3 + k * 5, y - 1.6, cx - w + 5 + k * 5, y + 1.8, 0.7 * q, '#7a5a30'); } } // rope wound round its waist
        if (tier >= 3) { P.p([[cx - 11, chestY - 9], [cx + 13, chestY - 9], [cx + 11, chestY + 6.4], [cx + 1, chestY + 9], [cx - 9, chestY + 6.4]], OL('#7a808a')); P.p([[cx - 9.6, chestY - 7.8], [cx + 11.6, chestY - 7.8], [cx + 9.8, chestY + 5.4], [cx + 1, chestY + 7.4], [cx - 8, chestY + 5.4]], '#7a808a'); P.p([[cx - 9.6, chestY - 7.8], [cx + 11.6, chestY - 7.8], [cx + 11.2, chestY - 4.8], [cx - 9.2, chestY - 4.8]], '#b8bec8'); rivets(P, [[cx - 7, chestY + 3], [cx + 9, chestY + 3]], '#7a808a'); } }, // an iron breastplate
      arm(P, j) { if (j.tier >= 2) band(P, j.elN[0], j.elN[1], j.hdN[0], j.hdN[1], 0.62, 5.6, '#4a3220'), band(P, j.elN[0], j.elN[1], j.hdN[0], j.hdN[1], 0.58, 5, j.tier >= 3 ? '#8a909a' : '#c8a060'); if (j.tier >= 3) ironPlate(P, j.shN[0], j.shN[1] - 1.6, 6.6, 5, '#7a808a'); } },
    stone_golem: { h: 44, cols: ['#a5a49c', '#a8a59b', '#ada9a0'], core: '#4af0e0', build: 1.15, seed: 17, // mossy boulders → carved runes and iron bands → crystal growths
      back(P, j) { const { cx, chestY, tier } = j; if (tier >= 3) for (let i = 0; i < 4; i++) { const x = cx - 15 + i * 5.4, hh = 9 + (i % 2) * 6; P.p([[x - 3, chestY - 11], [x - 1 - (3 - i), chestY - 13 - hh], [x + 3, chestY - 11]], '#1a5a6a'); P.p([[x - 2.2, chestY - 11], [x - 1 - (3 - i), chestY - 12 - hh], [x + 2.2, chestY - 11]], '#2a9ab0'); P.p([[x - 2.2, chestY - 11], [x - 1 - (3 - i), chestY - 12 - hh], [x - 0.4, chestY - 11]], '#9af8ff'); } }, // crystals growing out of its back
      torso(P, j) { const { cx, chestY, tier } = j;
        for (let i = 0; i < 4 - tier; i++) { const x = cx - 14 + i * 5.4, y = chestY - 12.6 - (i % 2) * 2; P.e(x + 0.4, y + 0.8, 3.8, 2.2, '#2e4a22'); P.e(x, y, 3.2, 1.7, '#5a8a3a'); P.e(x - 1, y - 0.7, 1.2, 0.8, '#8ac05a'); } }, // moss
      arm(P, j) { const { shN, elN, hdN, tier, b, q } = j; if (tier === 1) { P.e(shN[0] - 1.4, shN[1] - 5, 4.6, 2, '#2e4a22'); P.e(shN[0] - 1.8, shN[1] - 5.6, 3.8, 1.5, '#5a8a3a'); P.e(shN[0] - 3, shN[1] - 6.2, 1.3, 0.8, '#8ac05a'); }
        if (tier >= 2) { band(P, elN[0], elN[1], hdN[0], hdN[1], 0.58, 6.8 * b, OL('#5a5e66')); band(P, elN[0], elN[1], hdN[0], hdN[1], 0.58, 6 * b, '#6a6e78'); const m = lerp(elN, hdN, 0.58); P.e(m[0] - 1.6, m[1] - 0.6, 1.3, 1.3, '#d0d6de'); R4(P, shN[0], shN[1] - 0.4, 2.4, '#4af0e0', q * 0.7); } // an iron cuff, a rune on the shoulder
        if (tier >= 3) for (let i = 0; i < 2; i++) { const x = shN[0] + 1 + i * 4.4, hh = 8 - i * 2.6; P.p([[x - 2.2, shN[1] - 5], [x + 2 + i * 2, shN[1] - 5 - hh], [x + 2.4, shN[1] - 4]], '#2a9ab0'); P.p([[x - 2.2, shN[1] - 5], [x + 2 + i * 2, shN[1] - 5 - hh], [x, shN[1] - 4.6]], '#9af8ff'); } },
      head(P, j, hx, hy) { if (j.tier >= 2) { P.p([[hx - 8.8, hy - 9.6], [hx + 9, hy - 9.8], [hx + 9.4, hy - 6], [hx - 9, hy - 5.8]], OL('#5a5e66')); P.p([[hx - 8, hy - 9], [hx + 8.4, hy - 9.2], [hx + 8.6, hy - 6.6], [hx - 8.2, hy - 6.4]], '#6a6e78'); P.l(hx - 7.4, hy - 8.6, hx + 8, hy - 8.8, j.q * 0.7, '#b8bec8'); if (j.tier >= 3) { P.p([[hx + 2, hy - 11], [hx + 4.4, hy - 7.8], [hx + 2, hy - 4.8], [hx - 0.4, hy - 7.8]], '#0e4a56'); P.p([[hx + 2, hy - 10], [hx + 3.6, hy - 7.8], [hx + 2, hy - 5.8], [hx + 0.4, hy - 7.8]], '#6af8ff'); } } } }, // an iron circlet, then a crystal set in it
    ice_golem: { h: 44, kind: 'ice', col: '#b4e4fa', core: '#2a7aff', runeCol: '#2a7aff', eye: '#1a5aff', runes: false, build: 1.1, seed: 23, noise: 0.07,
      back(P, j) { for (let i = 0; i < 2 + j.tier; i++) { const x = j.cx - 16 + i * 5.6, hh = 9 + (i % 2) * 6 + j.tier * 1.5, l = -4 + i * 1.2; P.p([[x - 3.4, j.chestY - 11], [x + l, j.chestY - 12 - hh], [x + 3.4, j.chestY - 11]], '#4a86b0'); P.p([[x - 2.6, j.chestY - 11], [x + l, j.chestY - 11 - hh], [x + 2.4, j.chestY - 11]], '#bfe8fb'); P.p([[x - 2.6, j.chestY - 11], [x + l, j.chestY - 11 - hh], [x - 0.6, j.chestY - 11]], '#ffffff'); } }, // icicles standing off its back
      arm(P, j) { const a = ang(j.elN, j.hdN), v = [-Math.sin(a), Math.cos(a)], s = v[1] < 0 || (Math.abs(v[1]) < 0.3 && v[0] < 0) ? 1 : -1; for (let i = 0; i < 1 + j.tier; i++) { const p = lerp(j.elN, j.hdN, 0.1 + i * 0.24), t = [p[0] + v[0] * s * 11 - Math.cos(a) * 5, p[1] + v[1] * s * 11 - Math.sin(a) * 5]; P.p([[p[0] - Math.cos(a) * 2.6 + v[0] * s * 3, p[1] - Math.sin(a) * 2.6 + v[1] * s * 3], t, [p[0] + Math.cos(a) * 2.6 + v[0] * s * 3, p[1] + Math.sin(a) * 2.6 + v[1] * s * 3]], i % 2 ? '#d8f4ff' : '#f4fdff'); } }, // blades of ice down the forearm
      head(P, j, hx, hy) { const n = j.tier >= 3 ? 5 : j.tier + 1; A.part(j.g, 'hat'); for (let i = 0; i < n; i++) { const x = hx - 6 + i * (12 / n), hh = (j.tier >= 3 ? 8 : 4.6) + (i % 2) * 4; P.p([[x - 2, hy - 8], [x + (i - n / 2) * 0.8, hy - 9 - hh], [x + 2.4, hy - 8.4]], '#5a9ac4'); P.p([[x - 1.6, hy - 8], [x + (i - n / 2) * 0.8, hy - 8.6 - hh], [x + 1, hy - 8.2]], '#f0fbff'); } } }, // a crown of icicles
    lava_golem: { h: 50, kind: 'lava', col: '#4a3e3a', core: '#ff7a1a', runes: false, build: 1.18, seed: 29, grow: 0.06, lavaVeins: '#ff6a14',
      head(P, j, hx, hy) { A.part(j.g, 'hat'); if (j.tier >= 2) for (let i = 0; i < 2 + j.tier; i++) flame(P, hx - 6 + i * (13 / (1 + j.tier)), hy - 7.4, 5 + j.tier * 1.4, 7 + i + (j.pose.walk || 0)); },
      back(P, j) { if (j.tier >= 2) for (let i = 0; i < 3; i++) { const x = j.cx - 15 + i * 5.4, hh = 7 + (i % 2) * 5; P.p([[x - 3.4, j.chestY - 11], [x - 3 + i, j.chestY - 12 - hh], [x + 3.4, j.chestY - 11]], '#1c1614'); P.l(x - 1, j.chestY - 12, x - 2.6 + i, j.chestY - 9 - hh, j.q * 0.8, '#ff8a2a'); } }, // slabs of crust stood up on its back
      shF(P, j) { if (j.tier >= 3) flame(P, j.shF[0] - 1, j.shF[1] - 4, 8, 5 + (j.pose.walk || 0)); },
      arm(P, j) { if (j.tier >= 3) flame(P, j.shN[0] + 1, j.shN[1] - 4.6, 8, 3 + (j.pose.walk || 0)); } },
    steel_construct: { h: 56, kind: 'steel', col: '#9aa2ac', core: '#ff8a2a', eye: '#ff3a2a', runes: false, noRays: true, build: 1.16, seed: 37, noise: 0.06,
      back(P, j) { const { cx, chestY } = j; for (const [x, h] of [[-15.6, 27], [-8, 21]]) { P.r(cx + x - 3.6, chestY - 12 - h * 0.7, 7.2, h * 0.7, '#22252a'); P.r(cx + x - 2.6, chestY - 11 - h * 0.7, 5.2, h * 0.7, '#6a6e76'); P.r(cx + x - 2, chestY - 11 - h * 0.7, 1.6, h * 0.7, '#a0a6b0'); P.r(cx + x - 4, chestY - 13.4 - h * 0.7, 8, 3, '#2e3238'); } }, // smokestacks behind the shoulder
      torso(P, j) { const { cx, chestY, tier, q, b } = j; // the furnace grille under the core, a brass collar plate, a crested gorget
        P.p([[cx - 6 * b, chestY + 6], [cx + 9 * b, chestY + 6], [cx + 7.4 * b, chestY + 11], [cx - 5 * b, chestY + 11]], '#1c1618'); for (let i = 0; i < 4; i++) P.l(cx - 3.6 * b + i * 3.4 * b, chestY + 6.8, cx - 3 * b + i * 3.2 * b, chestY + 10.4, q * 0.9, '#ff8a2a');
        if (tier >= 2) { P.p([[cx - 14.4 * b, chestY - 13], [cx + 4 * b, chestY - 13], [cx + 1 * b, chestY - 8.4], [cx - 14.8 * b, chestY - 6]], sh('#c89a3a', -0.5)); P.p([[cx - 13.8 * b, chestY - 12.4], [cx + 3 * b, chestY - 12.4], [cx + 0.4 * b, chestY - 9], [cx - 14 * b, chestY - 7]], '#c89a3a'); P.l(cx - 13 * b, chestY - 11.8, cx + 1 * b, chestY - 11.8, q * 0.7, '#f4d880'); } },
      shF(P, j) { if (j.tier >= 3) for (let i = 0; i < 3; i++) spike(P, j.shF[0] - 5 + i * 4.4, j.shF[1] - 5, -0.5 + i * 0.3, 7, 1.9, '#e8c040'); },
      arm(P, j) { const { elN, hdN, shN, q, tier, b } = j, a = ang(elN, hdN), v = [-Math.sin(a) * 3.6 * b, Math.cos(a) * 3.6 * b], p0 = lerp(shN, elN, 0.6), p1 = lerp(elN, hdN, 0.5); // a brass piston across the elbow
        P.l(p0[0] + v[0] * 0.4, p0[1] + v[1] * 0.4, p1[0] + v[0] * 0.4, p1[1] + v[1] * 0.4, q * 2, '#3a2a10'); P.l(p0[0] + v[0] * 0.4, p0[1] + v[1] * 0.4, p1[0] + v[0] * 0.4, p1[1] + v[1] * 0.4, q * 1.1, '#e0b450');
        if (tier >= 2) { P.l(shN[0] - 6.6 * b, shN[1] + 3, shN[0] + 6.6 * b, shN[1] + 3, q * 1.3, '#c89a3a'); }
        if (tier >= 3) { for (let i = 0; i < 3; i++) spike(P, shN[0] - 4 + i * 4.4, shN[1] - 5.4, -0.3 + i * 0.3, 7.6, 2, '#e8c040'); const u = [Math.cos(a), Math.sin(a)], w = [-u[1], u[0]]; for (const k of [-3.8, 0, 3.8]) { const t = [hdN[0] + u[0] * 9 * b + w[0] * k * b, hdN[1] + u[1] * 9 * b + w[1] * k * b]; P.p([[t[0] - w[0] * 1.8, t[1] - w[1] * 1.8], [t[0] + u[0] * 5.4, t[1] + u[1] * 5.4], [t[0] + w[0] * 1.8, t[1] + w[1] * 1.8]], '#eef2f6'); } } }, // steel claws
      head(P, j, hx, hy) { if (j.tier >= 2) { A.part(j.g, 'hat'); const t3 = j.tier >= 3, o = [[hx - 6, hy - 8], [hx - 3.4, hy - (t3 ? 17 : 13.4)], [hx + 1.6, hy - (t3 ? 18.6 : 14.4)], [hx + 5.6, hy - 9.6]]; P.p(o.map(([x, y]) => [hx + (x - hx) * 1.18, y - 1]), sh('#c89a3a', -0.6)); P.p(o, t3 ? '#e8c040' : '#c89a3a'); P.p([o[0], o[1], [hx - 1, hy - 9]], '#f8e08a'); } } }, // a brass crest on the helm
  };

  // ---------- ANIMATED ARMOR (common construct): an empty knight's suit, held up by the light inside it ----------
  // T1 rusty plate, a leather-faced shield · T2 steel, a red shield with a gold cross, a crest · T3 gilded plate, tabard, plume and soul-gem
  function animatedArmor(pose, tier) {
    const K2 = G.Sculpt, t2 = tier >= 2, t3 = tier >= 3, h = [0, 29, 30, 32][tier], { c, g, cx, fy, P } = K2.stage(h, 2.7, 1.8);
    const m = K2.posed(pose, h, { build: 1.35, shield: true, headR: 0.125, stance: 0.055, aw: 0.05, lw: 0.055 }), { chest: ch, hipC: hp, head: [x, y], hr, shN, shF, hdN, hdF, elN, elF } = m;
    const steel = t3 ? '#c4cad6' : t2 ? '#a2aab6' : '#878a92', far = sh(steel, -0.34), dark = '#15121c', soul = t3 ? '#6ae6ff' : '#4aa8f0', gold = '#e8c040', trim = t3 ? gold : sh(steel, 0.35), q = 0.6;
    A.part(g, 'cape', { t: 5 }); if (t3) P.cloth([hp[0] - 0.12 * h, hp[1] - 0.06 * h], [hp[0] + 0.1 * h, hp[1] - 0.06 * h], [hp[0] - 0.17 * h - m.sw, -0.12 * h], [hp[0] + 0.1 * h, -0.1 * h], '#a02228', { n: 5, rag: 1.5 }); // tabard
    A.part(g, 'armF'); K2.armOf(P, shF, elF, hdF, 0.05 * h, far, sh(steel, -0.25), 0); P.mus(shF[0], shF[1], 0.075 * h, 0.058 * h, 0, far, 0.5);
    { const s = 0.17 * h, sx = hdF[0] + 0.04 * h, sy = hdF[1] - 0.01 * h, sc = t3 ? '#34489e' : t2 ? '#8a3232' : '#7a5636', o = [[-1, -1.05], [0, -1.2], [1, -1.05], [0.95, 0.4], [0, 1.4], [-0.95, 0.4]].map(([a, b]) => [sx + a * s * 0.92, sy + b * s]); // the shield on the far arm
      A.part(g, 'shieldF', { z: -1.35, t: 1.8 }); P.poly(o, t3 ? gold : sh(steel, -0.1), 0.8); const f = (k, dx) => o.map(([a, b]) => [sx + (a - sx) * k + dx, sy + (b - sy) * k + dx]); P.p(f(0.82, 0), sh(sc, -0.3)); P.p(f(0.7, -0.5), sc); P.p([o[0], o[1], [sx, sy], o[5]].map(([a, b]) => [sx + (a - sx) * 0.62, sy + (b - sy) * 0.62]), sh(sc, 0.18)); if (t2) { P.l(sx, sy - s * 0.85, sx, sy + s * 0.9, 1.2, gold); P.l(sx - s * 0.6, sy - s * 0.25, sx + s * 0.6, sy - s * 0.25, 1.2, gold); } else { P.px(sx - 2, sy - 2, '#3a2a1c'); P.px(sx + 1, sy + 2, '#3a2a1c'); } }
    const leg = (hip, kn, ft, near) => { const cc = near ? steel : far; P.seg(hip, kn, 0.03 * h, 0.028 * h, dark); K2.legOf(P, [hip[0] * 0.8 + kn[0] * 0.2, hip[1] * 0.8 + kn[1] * 0.2], kn, ft, 0.058 * h, cc, sh(cc, -0.1), near ? q : 0, { cuff: near ? sh(steel, 0.08) : far, knee: near ? sh(steel, 0.15) : 0 }); if (t3 && near) P.px(kn[0] + 0.5, kn[1], gold); };
    A.part(g, 'legF'); leg(m.hipF, m.knF, m.footF, false); A.part(g, 'legN'); leg(m.hipN, m.knN, m.footN, true);
    A.part(g, 'torso', { zs: 1.25 }); P.mus((ch[0] + hp[0]) / 2, hp[1] - 0.075 * h, 0.08 * h, 0.05 * h, 0, dark); P.l(hp[0] - 0.05 * h, hp[1] - 0.08 * h, hp[0] + 0.07 * h, hp[1] - 0.08 * h, 1.1, soul); // nothing at the waist but light
    for (const [o, k] of [[-0.075, -0.18], [0.085, -0.06], [0.005, 0.02]]) { const tx = hp[0] + o * h; P.poly([[tx - 0.05 * h, hp[1] - 0.045 * h], [tx + 0.05 * h, hp[1] - 0.045 * h], [tx + 0.058 * h, hp[1] + 0.07 * h], [tx, hp[1] + 0.1 * h], [tx - 0.058 * h, hp[1] + 0.07 * h]], sh(steel, k), 0.5); P.l(tx - 0.03 * h, hp[1] - 0.03 * h, tx - 0.035 * h, hp[1] + 0.05 * h, 0.9, sh(steel, 0.4)); }
    P.l(hp[0] - 0.12 * h, hp[1] - 0.045 * h, hp[0] + 0.13 * h, hp[1] - 0.045 * h, 1.4, t3 ? gold : '#4a3626');
    K2.plateAt(P, ch[0], ch[1] - 0.01 * h, 0.165 * h, 0.125 * h, 0.08, steel); P.curve(ch[0] + 0.05 * h, ch[1] - 0.11 * h, ch[0] + 0.075 * h, ch[1], ch[0] + 0.045 * h, ch[1] + 0.09 * h, 1, sh(steel, 0.6)); P.curve(ch[0] - 0.12 * h, ch[1] + 0.045 * h, ch[0] + 0.02 * h, ch[1] + 0.12 * h, ch[0] + 0.14 * h, ch[1] + 0.03 * h, 1, t3 ? gold : sh(steel, -0.48));
    if (!t2) for (const [dx, dy] of [[-0.08, -0.02], [0.08, 0.04], [-0.02, 0.06]]) { P.e(ch[0] + dx * h, ch[1] + dy * h, 1.4, 1, '#8a4a22'); P.px(ch[0] + dx * h - 0.5, ch[1] + dy * h - 0.5, '#c07a3a'); } // rust
    if (t3) { P.e(ch[0] + 0.03 * h, ch[1] - 0.01 * h, 1.9, 1.9, gold); P.e(ch[0] + 0.03 * h, ch[1] - 0.01 * h, 1.2, 1.2, soul); }
    P.er(ch[0] + 0.03 * h, ch[1] - 0.125 * h, 0.06 * h, 0.028 * h, 0, dark); P.l(ch[0], ch[1] - 0.13 * h, ch[0] + 0.06 * h, ch[1] - 0.13 * h, 1, soul); // the empty collar
    // the sword arm, painted last
    const nearArm = () => { if (!pose.unarmed) { const a = m.wa, dx = Math.cos(a), dy = Math.sin(a), L = (t3 ? 0.48 : 0.42) * h, w = t3 ? 1.5 : 1.2, at = (l, s = 0) => [hdN[0] + dx * l - dy * s, hdN[1] + dy * l + dx * s]; A.part(g, 'weaponN'); P.poly([at(1, -w), at(L * 0.85, -w * 0.9), at(L), at(L * 0.85, w * 0.9), at(1, w)], t2 ? '#aab2be' : '#8e8a86', 0.5); P.l(...at(1.5, -w * 0.5), ...at(L * 0.85, -w * 0.45), 1, '#f6faff'); P.l(...at(1.2, -0.085 * h), ...at(1.2, 0.085 * h), 1.5, t3 ? gold : '#6a5a3a'); P.l(...at(-2.4), ...at(0), 1.3, '#4a3020'); }
    A.part(g, 'armN'); K2.armOf(P, shN, elN, hdN, 0.052 * h, steel, sh(steel, 0.05), q, { cuff: sh(steel, 0.12) }); P.mus(elN[0], elN[1], 0.048 * h, 0.045 * h, 0, sh(steel, 0.12), 0.4, 0.5);
    K2.plateAt(P, shN[0] + 0.005 * h, shN[1] + 0.03 * h, 0.07 * h, 0.045 * h, 0.1, sh(steel, -0.12)); K2.plateAt(P, shN[0], shN[1] - 0.01 * h, 0.088 * h, 0.062 * h, 0.05, steel, t3 ? gold : null); };
    // the great helm: a domed crown, one visor slit with the light behind it, breathing holes, a straight rim
    A.part(g, 'spine', { t: 1.6 }); if (t2) P.poly(t3 ? [[x + hr * 0.2, y - hr * 1.0], [x - hr * 0.1, y - hr * 2.1], [x - hr * 1.2, y - hr * 2.0], [x - hr * 2.0, y - hr * 0.9], [x - hr * 1.7, y + hr * 0.4], [x - hr * 1.1, y - hr * 0.5]] : [[x + hr * 0.5, y - hr * 1.05], [x + hr * 0.1, y - hr * 1.75], [x - hr * 0.8, y - hr * 1.6], [x - hr * 1.15, y - hr * 0.5]], t3 ? '#c0282e' : '#5a6270', 0.5);
    if (t3) P.curve(x - hr * 0.1, y - hr * 1.85, x - hr * 1.3, y - hr * 1.7, x - hr * 1.6, y - hr * 0.5, 1, '#ec6a60');
    A.part(g, 'head'); P.poly([[x - hr * 1.0, y + hr * 1.15], [x - hr * 1.1, y - hr * 0.4], [x - hr * 0.62, y - hr * 1.12], [x + hr * 0.1, y - hr * 1.34], [x + hr * 0.78, y - hr * 1.04], [x + hr * 1.14, y - hr * 0.34], [x + hr * 1.2, y + hr * 0.3], [x + hr * 1.0, y + hr * 1.2], [x - hr * 0.3, y + hr * 1.25]], sh(steel, -0.14), 0.6); P.mus(x - hr * 0.18, y - hr * 0.52, hr * 0.86, hr * 0.7, -0.1, steel, 0, 0.5); // a closed pot of steel, straight down to the collar: no jaw, no mouth
    P.p([[x + hr * 0.12, y + hr * 0.26], [x + hr * 1.16, y + hr * 0.26], [x + hr * 0.96, y + hr * 1.12], [x + hr * 0.12, y + hr * 1.16]], sh(steel, 0.12)); P.l(x + hr * 0.1, y + hr * 0.3, x + hr * 0.1, y + hr * 1.1, 1, sh(steel, -0.42)); P.l(x - hr * 0.95, y - hr * 0.34, x + hr * 1.08, y - hr * 0.38, 1, trim); P.l(x - hr * 0.9, y + hr * 1.08, x + hr * 0.9, y + hr * 1.12, 1, t3 ? gold : sh(steel, -0.4)); // the face plate riveted on, its seam, the brow band, the rim
    nearArm();
    A.finish(c, { seed: 13 + (pose.walk || 0), noise: 0.05, grad: 0.1 });
    const lit = (a, b, cc) => { g.fillStyle = cc; g.fillRect(Math.round(a), Math.round(b), 1, 1); }; { const n = Math.round(hr * 1.3), X = Math.round(x + hr * 1.12) - n, Y = Math.round(y - hr * 0.06); for (let k = 0; k < n; k++) { lit(X + k, Y + 1, dark); lit(X + k, Y, k === 0 ? soul : k < n - 1 ? '#c8f2ff' : soul); } for (const r of [0, 1]) lit(X + n - 2, Y + 3 + r * 2, sh(steel, -0.5)); } /* (one slit from side to side, all light; two breathing holes) */ lit(hp[0] + 1, hp[1] - 0.085 * h, soul); lit(hp[0] - 1, hp[1] - 0.085 * h, sh(soul, -0.2));
    return { c, ax: cx, ay: fy, h, face: { x: cx + x + hr * 0.3, y: fy + y, r: hr * 1.4 }, joints: m.joints };
  }

  // ---------- ELEMENTALS: hulking bodies of living fire, water, rock and wind, bigger and crowned at higher tiers ----------
  const ELEM = {
    fire_elemental: { cols: ['#7a140a', '#c8320e', '#ff6a1a', '#ffb43a', '#fff0a0'], eye: '#fff8d0', seed: 101 },
    water_elemental: { cols: ['#123a7a', '#1e5aa8', '#2e86d0', '#6ab8ec', '#d8f4ff'], eye: '#e8ffff', seed: 131 },
    earth_elemental: { cols: ['#3a2a1e', '#5a4430', '#7a6048', '#9a8064', '#b8a084'], eye: '#c070ff', seed: 151 },
    air_elemental: { cols: ['#4a6480', '#7a98b4', '#a8c4dc', '#d8e8f4', '#ffffff'], eye: '#7af0ff', seed: 171 },
  };
  function elemental(key, pose, tier) {
    const E = ELEM[key], fire = key === 'fire_elemental', water = key === 'water_elemental', earth = key === 'earth_elemental', air = key === 'air_elemental', t2 = tier >= 2, t3 = tier >= 3;
    const H = Math.round(37 * (1 + (tier - 1) * 0.13)), S = H / 100, q = 1.1 / S, W = Math.ceil(H * 2.05) + 8, Hc = Math.ceil(H * 1.55) + 8, [c, g] = A.canvas(W, Hc), P = pen2(g), ox = Math.round(W * 0.45), oy = Hc - 3;
    g.translate(ox, oy); g.scale(S, S);
    const wk = pose.walk || 0, atk = pose.atk || 0, f = wk + atk * 4, w1 = Math.sin(wk * PI / 2), w2 = Math.cos(wk * PI / 2), [c0, c1, c2, c3, c4] = E.cols, lean = atk === 2 ? 7 : atk === 1 ? -4 : 0;
    const cx = lean, cy = -63 + (earth ? 0 : w2 * 1.4) + (atk === 2 ? 2 : 0), shN = [cx - (earth ? 9 : 8), cy - (earth ? 6 : 7)], shF = [cx + (earth ? 14 : 12), cy - 7], UL = earth ? 22 : 20, FL = earth ? 21 : 19;
    const hdN = atk === 1 ? [shN[0] - 13, shN[1] - 28] : atk === 2 ? [shN[0] + (earth ? 41 : 37), shN[1] + 9] : [shN[0] + (earth ? 13 : 15) - w1 * 5, shN[1] + (earth ? 35 : 30)], hdF = atk === 1 ? [shF[0] + 20, shF[1] + 20] : atk === 2 ? [shF[0] + 5, shF[1] + 32] : [shF[0] + 9 + w1 * 5, shF[1] + (earth ? 35 : 30)];
    const elN = ik(shN, hdN, UL, FL, atk === 1 ? 1 : -1), elF = ik(shF, hdF, UL, FL, -1), hx = cx + (earth ? 13 : air ? 7 : 9), hy = cy - (earth ? 25 : 24), R = A.rng(E.seed + f * 17);
    // a glowing body: the same masses drawn again and again, smaller and hotter toward the light
    const nest = (parts, cols, ks) => cols.forEach((col, i) => { const k = ks[i], d = (1 - k) * 0.28; for (const p of parts) { if (p.length === 6) cap(P, p[0] - p[4] * d, p[1] - p[4] * d, p[2] - p[5] * d, p[3] - p[5] * d, p[4] * k + (i ? 0 : q * 0.6), p[5] * k + (i ? 0 : q * 0.6), col); else P.er(p[0] - p[2] * d, p[1] - p[3] * d, p[2] * k + (i ? 0 : q * 0.6), p[3] * k + (i ? 0 : q * 0.6), p[4] || 0, col); } });
    const tongue = (x, y, w, h, ln, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 1.2 + ln * 0.1, y - h * 0.5, x + ln, y - h); g.quadraticCurveTo(x + w * 0.5 + ln * 0.3, y - h * 0.55, x + w, y); g.quadraticCurveTo(x, y + w * 0.6, x - w, y); g.fill(); };
    const blaze = (x, y, w, h, ln) => { tongue(x, y, w, h, ln, c1); tongue(x, y, w * 0.7, h * 0.72, ln * 0.7, c2); tongue(x, y, w * 0.4, h * 0.45, ln * 0.4, c3); };
    const armP = (s, e, d, k) => [[s[0], s[1], e[0], e[1], 8.5 * k, 6.4 * k], [e[0], e[1], d[0], d[1], 7 * k, 6 * k], [s[0], s[1], 10 * k, 9.4 * k], [d[0], d[1] + 1, 8.6 * k, 8 * k]];
    const lo = [0.98, 0.8, 0.54], KS = [1, 0.82, 0.58, 0.3];
    if (fire) {
      A.part(g, 'cape'); for (const [x, h, l] of [[-12, 28, -10], [-3, 34, -12], [6, 26, -5]]) blaze(cx * 0.5 + x + w1 * 2, cy + 6 - 10, 7, h * 0.95 + (x + f * 5) % 4, l - w1 * 3); // flames streaming off its back
      A.part(g, 'armF'); nest(armP(shF, elF, hdF, 0.95), [c0, sh(c0, 0.12), c1], lo);
      A.part(g, 'body', { zs: 1 }); for (const [x, h, l] of [[-9, 40, -13], [11, 36, 12], [-14, 24, -9], [16, 20, 8]]) blaze(x * 0.8, -1, 8, h + ((f + x) & 3) * 1.6, l + w1 * 3); // it stands on a leaping fire, not on legs
      nest([[1 + w1 * 1.5, -6, cx * 0.7, cy + 16, 8, 13]], [c0, c1, c2, c3], KS); for (const [x, h, l] of [[-8, 24, 4], [8, 27, -4], [0, 32, 3]]) blaze(x, 0, 7, h + ((f + x) & 1) * 4, l - w1 * 3);
      { const b = [-9, -3, 4, 10]; b.forEach((x, k) => tongue(x, k % 3 ? 0 : -2, 4.6, 9 + ((k + f) % 2) * 4, (k - 1.5) * 2, k % 2 ? c4 : c3)); }
      A.part(g, 'torso'); nest([[cx - 4, cy + 1, 19, 16.5, 0.1], [cx + 6, cy - 2, 14, 13, 0], [cx, cy + 13, 11.5, 10, 0]], [c0, c1, c2, c3], KS); A.part(g, 'eye1'); P.er(cx + 4, cy - 1, 7, 6.4, 0, c3); P.er(cx + 4, cy - 1, 4.6, 4.2, 0, c4); P.er(cx + 3.4, cy - 1.6, 2.4, 2, 0, '#ffffff'); // the furnace in its chest
      A.part(g, 'torso'); for (const [a, b, d, e] of [[-13, -7, -6, 1], [-10, 6, -3, 11], [12, 8, 7, 13]]) P.l(cx + a, cy + b, cx + d, cy + e, q * 0.8, c0);
      A.part(g, 'mane'); for (const [dx, h, l] of [[-7, 19, -9], [-1, 25 + tier * 2, -7], [5, 17, -2]]) blaze(hx + dx, hy - 2, 5.4, h + ((f + dx) & 1) * 3, l - w1 * 2);
      A.part(g, 'head'); nest([[hx, hy, 9.6, 10, 0], [hx + 3, hy + 5, 6.8, 5.6, 0]], [c0, c1, c2, c3], [1, 0.84, 0.6, 0.3]);
      if (t2) for (const s of [-1, 1]) { const b = hx + (s < 0 ? -6 : 6); A.part(g, 'horn', { z: s < 0 ? 0.35 : -0.35, mirror: false }); P.p([[b - 3, hy - 5], [b + s * 9 - 2, hy - 13], [b + s * 9, hy - 23 - tier * 2], [b + s * 4, hy - 13], [b + 2.6, hy - 7]], '#2a0a08'); P.l(b, hy - 7, b + s * 6.5, hy - 14, q * 0.9, '#7a3020'); } // horns of cinder
      A.part(g, 'hat'); if (t3) for (let i = 0; i < 5; i++) tongue(hx - 8 + i * 4, hy - 8, 2.2, 9 + (i % 2) * 6, (f + i) % 2 ? 1 : -1, i % 2 ? c4 : c3);
      G.Sculpt.eyeN(g, 10 * S); P.p([[hx - 1, hy - 2.6], [hx + 5.4, hy - 0.4], [hx + 4, hy + 2.2], [hx - 0.4, hy + 1.2]], '#3a0804'); G.Sculpt.eyeF(g, 10 * S); P.p([[hx + 7, hy - 0.4], [hx + 11, hy - 2.6], [hx + 10.5, hy + 1], [hx + 7.4, hy + 2]], '#3a0804'); A.part(g, 'eye1'); P.p([[hx + 0.5, hy + 5.4], [hx + 9.6, hy + 4.6], [hx + 8, hy + 8.6 + (atk === 2 ? 3 : 0)], [hx + 2, hy + 8.8 + (atk === 2 ? 3 : 0)]], '#5a0e06'); for (const k of [2.6, 6.4]) P.p([[hx + k - 1.2, hy + 5], [hx + k, hy + 7.4], [hx + k + 1.2, hy + 5]], c4);
      A.part(g, 'armN'); nest(armP(shN, elN, hdN, 1), [c0, c1, c2, c3], KS); blaze(shN[0] - 3, shN[1] - 5, 5, 14 + (f % 2) * 3, -5); blaze(hdN[0] - 2, hdN[1] - 3, 5, 11 + tier * 2, -4 - w1); for (const k of [-3, 0.5, 4]) P.l(hdN[0] + k, hdN[1] + 4, hdN[0] + k + 1, hdN[1] + 8, q * 0.8, c0);
    } else if (water) {
      A.part(g, 'armF'); nest(armP(shF, elF, hdF, 0.95), [c0, sh(c0, 0.1), c1], lo);
      A.part(g, 'body', { zs: 1 }); g.fillStyle = c0; const wave = (y0, w, col, dx) => { g.fillStyle = col; g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(-w * 1.05 + dx, y0 * 0.7, -w * 0.62 + dx, y0 * 0.75); g.quadraticCurveTo(-w * 0.35, y0 * 0.3, -w * 0.1, y0 * 0.55); g.quadraticCurveTo(w * 0.2, y0 * 0.25, w * 0.5 + dx, y0); g.quadraticCurveTo(w * 1.0 + dx, y0 * 0.95, w * 0.98 + dx, y0 * 0.45); g.quadraticCurveTo(w * 1.05, 0, w * 1.1, 0); g.fill(); };
      const col = (k, cc, o = 0) => { g.fillStyle = cc; g.beginPath(); g.moveTo(-20 * k + o, 0); g.quadraticCurveTo(-13 * k + o + w1 * 3, -22, cx - 12 * k + o, cy + 10); g.lineTo(cx + 13 * k + o, cy + 10); g.quadraticCurveTo(14 * k + o + w1 * 3, -20, 22 * k + o, 0); g.fill(); };
      col(0.9, c0); col(0.8, c1); col(0.6, c2, -2); col(0.3, c3, -4); for (let i = 0; i < 4; i++) { const y = -10 - i * 9; g.strokeStyle = i % 2 ? c3 : c4; g.lineWidth = q * 0.9; g.beginPath(); g.moveTo(-13 + w1 * 2, y + 4); g.quadraticCurveTo(0 + w1 * 3, y + 7, 12 + w1 * 2, y - 2); g.stroke(); } // the current winding up its body
      { const curl = (s2, k, cc) => { g.fillStyle = cc; g.beginPath(); g.moveTo(-2 * s2, 0); g.quadraticCurveTo(12 * s2, -6 * k, 17 * s2 * k, -19 * k + w1 * s2); g.quadraticCurveTo(22 * s2 * k, -30 * k + w1 * s2, 31 * s2 * k, -24 * k); g.quadraticCurveTo(34 * s2 * k, -18 * k, 28 * s2 * k, -17 * k); g.quadraticCurveTo(29 * s2 * k, -21 * k, 25 * s2 * k, -19 * k); g.quadraticCurveTo(22 * s2, -8 * k, 29 * s2, 0); g.fill(); }; for (const s2 of [-1, 1]) { curl(s2, 1.05, c0); curl(s2, 0.94, c2); curl(s2, 0.72, c3); P.e(27 * s2, -23, 2.6, 1.8, '#ffffff'); P.e(21 * s2, -22, 2, 1.6, c4); } } wave(-9, 24, c2, w1 * 2); wave(-5.5, 22, c3, w1 * 2); for (let i = 0; i < 8; i++) P.e(-24 + i * 7 + w1, -1.4 - (i % 2) * 1.4, 2.6, 1.7, i % 2 ? '#ffffff' : c4);
      A.part(g, 'torso'); nest([[cx - 4, cy + 1, 19, 16, 0.1], [cx + 6, cy - 2, 14, 13, 0], [cx, cy + 13, 12, 9, 0]], [c0, c1, c2, c3], [1, 0.86, 0.62, 0.26]);
      A.part(g, 'eye1'); { let px2 = null; for (let k = 0; k <= 16; k++) { const a = k * 0.62 + f * 0.5, r0 = 1.5 + k * 0.72, p = [cx + 4 + Math.cos(a) * r0, cy + 1 + Math.sin(a) * r0 * 0.85]; if (px2) P.l(px2[0], px2[1], p[0], p[1], q * 0.9, k % 5 < 3 ? c4 : c3); px2 = p; } } // the whirlpool in its chest
      A.part(g, 'torso'); P.er(cx - 11, cy - 9, 5, 2.4, -0.5, c4);
      A.part(g, 'mane'); const cr = (k, cc, o) => { g.fillStyle = cc; g.beginPath(); g.moveTo(hx + 7, hy - 7 * k); g.quadraticCurveTo(hx - 2, hy - 20 * k, hx - 17 * k - w1 * 2, hy - 13 * k + o); g.quadraticCurveTo(hx - 25 * k - w1 * 2, hy - 8 * k + o, hx - 21 * k - w1 * 2, hy + 2 + o); g.quadraticCurveTo(hx - 15 * k, hy - 5 + o, hx - 9 * k, hy + 2); g.fill(); };
      cr(1.12, c0, 0); cr(1, c1, 0); cr(0.8, c2, -1); A.part(g, 'head'); nest([[hx, hy, 9.6, 9.8, 0], [hx + 3.4, hy + 5, 6.6, 5.2, 0]], [c0, c1, c2, c3], [1, 0.86, 0.62, 0.28]); A.part(g, 'mane'); g.strokeStyle = '#ffffff'; g.lineWidth = q; g.beginPath(); g.moveTo(hx + 4, hy - 9); g.quadraticCurveTo(hx - 4, hy - 17, hx - 16 - w1 * 2, hy - 11); g.stroke(); P.e(hx - 18 - w1 * 2, hy - 4, 2.2, 2, '#ffffff'); // a breaking wave for hair
      A.part(g, 'hat'); if (t2) for (let i = 0; i < (t3 ? 5 : 3); i++) { const b = hx - 7 + i * (t3 ? 3.8 : 6), tl = (t3 ? 13 : 8) + (i % 2) * 4; P.p([[b - 2.4, hy - 7], [b, hy - 8 - tl], [b + 2.4, hy - 7]], c3); P.p([[b - 1.4, hy - 7], [b, hy - 8 - tl], [b, hy - 7]], '#ffffff'); } // a crown of ice
      G.Sculpt.eyeN(g, 10 * S); P.p([[hx - 0.5, hy - 2.4], [hx + 5.2, hy - 0.4], [hx + 4, hy + 2], [hx, hy + 1.2]], '#0a2452'); G.Sculpt.eyeF(g, 10 * S); P.p([[hx + 7, hy - 0.4], [hx + 10.8, hy - 2.4], [hx + 10.4, hy + 1], [hx + 7.4, hy + 1.8]], '#0a2452'); A.part(g, 'eye1'); P.er(hx + 5, hy + 6.6, 3.8, atk === 2 ? 3.4 : 1.4, 0, '#0a2452');
      A.part(g, 'armN'); nest(armP(shN, elN, hdN, 1), [c0, c1, c2, c3], [1, 0.84, 0.58, 0.24]); for (const p of [shN, elN, hdN]) P.er(p[0] - 3, p[1] - 4, 2.6, 1.5, -0.4, c4); if (t2) for (const k of [-1.2, -0.6, 0]) P.p([[shN[0] + k * 6 - 2.4, shN[1] - 4 + k * -2], [shN[0] + k * 7 - 6, shN[1] - 9 - tier + k * -5], [shN[0] + k * 6 + 1.4, shN[1] - 6 + k * -2]], c4); for (const k of [-3, 0.5, 4]) P.l(hdN[0] + k, hdN[1] + 3, hdN[0] + k + 1, hdN[1] + 8, q * 0.8, c0);
      A.part(g, 'armN'); for (let i = 0; i < 4; i++) { const p = lerp(hdN, elN, R()); P.e(p[0] + 4, p[1] + 9 + R() * 8, 1.4, 2, c3); }
    } else if (earth) {
      VEIN = { g, col: t3 ? '#d060ff' : '#9a50d8', q: 1.1 / S, dens: 0.3 + tier * 0.35 }; const hw = (a, e, w1, w2, cc, k) => hewn(P, 'lava', a, e, w1, w2, cc, E.seed + k, q);
      const stp = atk === 2 ? [9, -8] : atk === 1 ? [2, -5] : [w1 * 8, -w1 * 8], GA = G.Gait && G.Gait.two(pose, { k: S, A: 15, up: 7, leg: 36, cad: 0.8, dMin: 0.58, bob: 0, n: 3, f: -4, L: 21, fc: 1.7, z: 6, kind: 'slab' }), lift = GA ? [-GA.n.y, -GA.f.y] : [Math.max(0, w2) * 3, Math.max(0, -w2) * 3], fN = GA ? GA.n.X : 11 + stp[0], fF = GA ? GA.f.X : -12 + stp[1];
      const limb3 = (s, e, h, cc, k) => { hw(s, e, 7.6, 6, cc, k); hw(lerp(e, h, 0.05), lerp(e, h, 0.8), 6, 7.2, sh(cc, 0.04), k + 1); const a = ang(e, h), u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], F = (l, w) => [h[0] + u[0] * l + v[0] * w, h[1] + u[1] * l + v[1] * w]; hw(F(-4, 0), F(9, 0), 8.6, 8.8, sh(cc, 0.12), k + 2); for (const w of [-3, 1.8]) P.l(...F(4.6, w), ...F(9.4, w), q * 0.8, sh(cc, -0.5)); };
      const stump = (x, f, lf, cc, k) => { hw([x, -40], [x * 0.6 + f * 0.55, -22 - lf * 0.5], 8.4, 6.8, cc, k); hw([x * 0.55 + f * 0.5, -23 - lf * 0.5], [f, -7 - lf], 6.6, 7.8, cc, k + 1); slab(P, [[f - 8, -9 - lf], [f + 4, -10 - lf], [f + 10.6, -6 - lf], [f + 12.4, -lf], [f - 9, -lf]], sh(cc, 0.02), q, [[[[f - 8, -9 - lf], [f + 4, -10 - lf], [f + 10.6, -6 - lf], [f - 8.4, -5.4 - lf]], 0.22], [[[f - 8.8, -2.6 - lf], [f + 11.6, -2.6 - lf], [f + 12.4, -lf], [f - 9, -lf]], -0.3]]); };
      A.part(g, 'armF'); limb3(shF, elF, hdF, c1, 1);
      A.part(g, 'legF'); stump(-8, fF, lift[1], c1, 4);
      A.part(g, 'legN'); stump(8, fN, lift[0], c2, 6);
      A.part(g, 'torso', { zs: 1.25 }); slab(P, [[cx * 0.5 - 11, -48], [cx * 0.5 + 12, -48], [cx * 0.4 + 12.4, -39], [3, -33], [-3, -33], [cx * 0.4 - 12, -39]], sh(c2, -0.12), q, [[[[cx * 0.5 + 4, -48], [cx * 0.5 + 12, -48], [cx * 0.4 + 12.4, -39], [3, -33]], -0.34]]);
      A.part(g, 'spine', { t: 3 }); if (t2) for (let i = 0; i < 3 + tier; i++) { const b = cx - 22 + i * 6, tl = 12 + (i % 2) * 8 + tier * 2, l = -5 + i * 1.4; P.p([[b - 4, cy - 8], [b + l, cy - 11 - tl], [b + 4, cy - 8]], '#4a1a7a'); P.p([[b - 3, cy - 8], [b + l, cy - 10 - tl], [b + 2.6, cy - 8]], '#9a50d8'); P.p([[b - 3, cy - 8], [b + l, cy - 10 - tl], [b - 0.4, cy - 8]], '#e4b0ff'); } // amethysts breaking out of its back
      A.part(g, 'torso', { zs: 1.25 }); { const o = [[-13, -16], [-21, -9], [-20, 2], [-12.6, 14], [-9.6, 19], [11.6, 19], [16, 10], [19.6, -1], [16.6, -12], [6, -17]].map(([x, y]) => [cx + x, cy + y]), at = (x, y) => [cx + x, cy + y]; // the hunched chest, narrowing to the waist
        slab(P, o, c2, q, [[[o[0], o[1], at(-10, -5), at(6, -7), o[8], o[9]], 0.24], [[at(-6, -6), at(9, -8), at(17, -4), at(14, 8), at(2, 11), at(-7, 5)], 0.1], [[o[3], o[4], o[5], o[6], at(2, 11), at(-8, 6)], -0.2], [[o[5], o[6], o[7], at(13, 6)], -0.38]]);
        for (const [x1, y1, x2, y2] of [[-18, -4, -10, -5], [-10, -5, -7, 5], [-7, 5, -11, 13], [2, 11, 4, 18], [13, 6, 17, 1]]) P.l(...at(x1, y1), ...at(x2, y2), q * 0.8, sh(c0, -0.2));
        veinsIn(g, (gg) => { o.forEach((p, i) => (i ? gg.lineTo(p[0], p[1]) : gg.moveTo(p[0], p[1]))); gg.closePath(); }, cx, cy, 32, 30, VEIN.col, E.seed * 7, Math.round(2 * VEIN.dens + 0.6), VEIN.q); }
      for (const [dx, dy, r] of [[-16, -13, 4.4], [-8, -16, 5], [1, -16.6, 3.6]]) { P.er(cx + dx, cy + dy, r, 2.4, 0, '#33501f'); P.er(cx + dx - 0.6, cy + dy - 0.8, r * 0.75, 1.5, 0, '#6f9e42'); } // moss
      A.part(g, 'eye1'); P.er(cx + 6, cy + 1, 5.2, 6, 0.2, '#2a1240'); P.p([[cx + 2, cy + 1], [cx + 6, cy - 5], [cx + 10, cy + 1], [cx + 6, cy + 7]], '#a050e0'); P.p([[cx + 2, cy + 1], [cx + 6, cy - 5], [cx + 6, cy + 2]], '#ecc4ff'); // the geode at its heart
      A.part(g, 'neck'); P.l(cx + 5, cy - 13, hx - 3, hy + 5, 11 + q * 1.6, OL(c1)); P.l(cx + 5, cy - 13, hx - 3, hy + 5, 11, c1); P.l(cx + 2.6, cy - 13.6, hx - 5.4, hy + 4, 3, c2);
      A.part(g, 'head'); slab(P, [[hx - 10, hy - 2], [hx - 7.4, hy - 7.4], [hx + 5, hy - 8], [hx + 10.6, hy - 4], [hx + 12, hy + 5], [hx + 11, hy + 11], [hx + 1, hy + 12], [hx - 7, hy + 7.6]], c3, q, [
        [[[hx - 10, hy - 2], [hx - 7.4, hy - 7.4], [hx + 5, hy - 8], [hx + 10.6, hy - 4], [hx - 2, hy - 3.6]], 0.22], [[[hx - 10, hy - 2], [hx - 3, hy - 3], [hx - 2.4, hy + 9.8], [hx - 7, hy + 7.6]], -0.24], [[[hx - 1.6, hy + 5.6], [hx + 12, hy + 5], [hx + 11, hy + 11], [hx + 1, hy + 12]], -0.12]]);
      P.p([[hx - 6, hy - 3.4], [hx + 13, hy - 4.4], [hx + 13, hy - 0.4], [hx - 5, hy + 0.8]], sh(c1, -0.1)); P.l(hx - 5, hy - 3.2, hx + 12, hy - 4.2, q, c4); P.r(hx, hy + 1, 11, 3, '#1c0f26'); P.l(hx + 1, hy + 8, hx + 11, hy + 7.4, q, c0); // a jutting brow over buried eyes
      A.part(g, 'hat'); if (t3) for (let i = 0; i < 4; i++) { const b = hx - 6 + i * 4.4, tl = 9 + (i % 2) * 6; P.p([[b - 2.6, hy - 5], [b + (i - 1.5) * 1.4, hy - 6 - tl], [b + 2.6, hy - 5]], '#8a3ac8'); P.p([[b - 2, hy - 5], [b + (i - 1.5) * 1.4, hy - 6 - tl], [b, hy - 5]], '#f0c8ff'); }
      A.part(g, 'armN'); limb3(shN, elN, hdN, c2, 15);
      { const [x, y] = shN, T = [[-9.4, 3], [-8.4, -5], [-2, -9], [6, -7.6], [9.6, -1], [8, 5.6], [0, 7.4]].map(([a, b]) => [x + a, y + b]); slab(P, T, c3, q, [[[T[0], T[1], T[2], T[3], [x + 3, y - 2.6], [x - 5, y - 0.4]], 0.24], [[T[3], T[4], T[5], [x + 3, y + 5], [x + 3, y - 2.6]], -0.3]]); }
    } else {
      const cloud = (x, y, s, far) => nest([[x, y, 10 * s, 8.6 * s], [x - 8 * s, y + 3 * s, 7 * s, 6 * s], [x + 8 * s, y + 3 * s, 6.6 * s, 5.8 * s], [x - 3 * s, y - 5 * s, 7 * s, 6 * s], [x + 5 * s, y - 4 * s, 6 * s, 5 * s]], far ? [c0, sh(c0, 0.15), c1] : [c0, c1, c2, c3], far ? lo : [1, 0.86, 0.66, 0.4]);
      A.part(g, 'armF'); nest(armP(shF, elF, hdF, 0.9), [c0, sh(c0, 0.15), c1], lo); cloud(shF[0] + 3, shF[1] - 2, 0.85, true);
      A.part(g, 'body', { zs: 1 }); for (let i = 0; i < 9; i++) { const t = i / 8, y = -1 - i * 5.4, w = 3 + t * t * 13 + t * 6, x = cx * t + Math.sin(i * 0.9 + f * 1.4) * 4 * (1 - t * 0.6); P.er(x, y, w + q * 0.7, 4.4, 0.05, c0); P.er(x - 0.4, y - 0.6, w, 3.6, 0.05, i % 2 ? c1 : c2); P.er(x - w * 0.22, y - 1.2, w * 0.68, 2, 0.05, i % 2 ? c2 : c3); P.er(x - w * 0.4, y - 1.8, w * 0.32, 1, 0.05, c4); if (i % 3 === 1) { g.strokeStyle = c4; g.lineWidth = q * 0.8; g.beginPath(); g.ellipse(x, y, w + 5, 4.2, 0.05, 0.4 + f, 2.6 + f); g.stroke(); } } // the funnel
      A.part(g, 'flat', { t: 1 }); for (let i = 0; i < 3 + tier; i++) { const a = i * 2.1 + f * 1.2, r0 = 13 + (i % 3) * 5; P.er(Math.cos(a) * r0, -10 - i * 7, 2, 1.1, a, i % 2 ? '#7aa84a' : '#b08a48'); } // leaves caught in it
      A.part(g, 'torso'); nest([[cx - 4, cy + 1, 18, 15.5, 0.1], [cx + 6, cy - 2, 14, 12.5, 0], [cx, cy + 12, 11, 9, 0]], [c0, c1, c2, c3], [1, 0.87, 0.68, 0.36]);
      A.part(g, 'torso'); for (let k = 0; k < 3; k++) { g.strokeStyle = k % 2 ? c4 : c1; g.lineWidth = q; g.beginPath(); g.moveTo(cx - 14, cy - 5 + k * 7); g.quadraticCurveTo(cx + 2, cy + 2 + k * 7, cx + 17, cy - 7 + k * 7); g.stroke(); }
      A.part(g, 'mane'); for (let i = 0; i < 4; i++) { g.strokeStyle = i % 2 ? c2 : c4; g.lineWidth = q * (i === 1 ? 2.4 : 1.6); g.beginPath(); g.moveTo(hx + 2, hy - 8 + i * 3); g.quadraticCurveTo(hx - 12, hy - 14 + i * 4 - w1 * 2, hx - 21 - i * 2, hy - 8 + i * 5 + w1 * 3); g.stroke(); } // hair blown back
      A.part(g, 'head'); nest([[hx, hy, 9.4, 9.6, 0], [hx + 3.4, hy + 5, 6.4, 5, 0]], [c0, c1, c2, c3], [1, 0.87, 0.68, 0.4]);
      G.Sculpt.eyeN(g, 10 * S); P.p([[hx - 2, hy - 3.6], [hx + 5.4, hy - 0.8], [hx + 4.4, hy + 2.4], [hx - 0.8, hy + 1.4]], '#2a4a68'); G.Sculpt.eyeF(g, 10 * S); P.p([[hx + 7, hy - 0.8], [hx + 11, hy - 3.4], [hx + 10.4, hy + 1.4], [hx + 7.4, hy + 2]], '#2a4a68'); A.part(g, 'eye1'); P.er(hx + 5.6, hy + 7, 2.6, atk === 2 ? 3.4 : 1.9, 0, '#2a4a68'); // blowing
      A.part(g, 'hat'); if (t2) for (let k = 0; k < (t3 ? 3 : 2); k++) { g.strokeStyle = k % 2 ? c2 : c4; g.lineWidth = q * 1.3; g.beginPath(); g.ellipse(hx - 0.5, hy - 11 - k * 3.4, 10 + k * 3, 3, -0.08, f + k, f + k + 4.6); g.stroke(); } if (t3) bolt(P, hx - 2, hy - 17, hx + 8, hy - 32, 9 + f, 0.8, '#eaffff'); // a halo of whirling wind
      A.part(g, 'armN'); nest(armP(shN, elN, hdN, 0.94), [c0, c1, c2, c3], [1, 0.85, 0.64, 0.34]); cloud(shN[0], shN[1] - 1, 0.95, false); for (let k = 0; k < 2; k++) { const p = lerp(elN, hdN, 0.35 + k * 0.4); g.strokeStyle = c4; g.lineWidth = q * 0.9; g.beginPath(); g.ellipse(p[0], p[1], 10, 3.6, ang(elN, hdN) + PI / 2, 0.2, 2.9); g.stroke(); } for (const k of [-3, 0.5, 4]) P.l(hdN[0] + k, hdN[1] + 3, hdN[0] + k + 1, hdN[1] + 7.4, q * 0.8, c1);
    }
    A.part(g, 'flat', { t: 1 }); if (!earth) for (let i = 0; i < 4 + tier * 2; i++) { const a = R() * PI * 2, rr = 24 + R() * 16; P.e(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.9, 1.2, 1.2, i % 2 ? c4 : c3); }
    g.setTransform(1, 0, 0, 1, 0, 0); VEIN = null;
    A.finish(c, { seed: E.seed + f, noise: earth ? 0.12 : 0.05, grad: 0.06, outline: fire ? '#3a0804' : water ? '#081a3a' : air ? '#23344a' : undefined });
    const pt = (X, Y, cc) => { g.fillStyle = cc; g.fillRect(Math.round(ox + X * S), Math.round(oy + Y * S), 1, 1); }, ey = earth ? hy + 2 : hy + 0.2; G.Sculpt.eyeN(g, 10 * S); pt(hx + 2.2, ey, '#ffffff'); pt(hx + 2.2 + 1 / S, ey, E.eye); G.Sculpt.eyeF(g, 10 * S); pt(hx + 9, ey, E.eye);
        return { c, ax: ox, ay: oy, h: H, face: { x: Math.round(ox + (hx + 2) * S), y: Math.round(oy + hy * S), r: Math.round(12 * S) }, grip: [hdN[0] * S, hdN[1] * S], gripF: [hdF[0] * S, hdF[1] * S] }; // (the fists, relative to the anchor: where a tree club is held, js/props.js)
  }

  // ---------- register sprites ----------
  for (const k in GIANTS) GIANTS[k]._art = k === 'troll' ? 'troll' : 'gi_' + k; // its key in G.ART_SHRINK
  for (const k in GIANTS) A.register(GIANTS[k]._art, (pose, tier) => biped(GIANTS[k], pose, tier), { atkVars: ['sweep'] });
  for (const k in GOLEMS) A.register('gi_' + k, (pose, tier) => golem(GOLEMS[k], pose, tier));
  A.register('gi_animated_armor', animatedArmor);
  G._GIANTS = { golem, chunk, block, band, ironPlate, R4, pen2 }; // the golem rig, for golems defined in other files (js/units/econ.js)
  for (const k in ELEM) A.register('gi_' + k, (pose, tier) => elemental(k, pose, tier));

  // ---------- unit data ----------
  const up = (t2, t3) => ['T2: ' + t2, 'T3: ' + t3];
  const U = {
    // Constructs: common → epic
    animated_armor: { name: 'Animated Armors', race: 'Constructs', cls: 'tank', rarity: 'common', foot: [2, 'boot'], count: 2, hp: 14, atk: 3, armor: 35,
      range: 12, speed: 24, aspd: 1.2, cost: 1, sprite: 'gi_animated_armor', weapon: 'sword', shield: true, rad: 6, resist: { poison: 1 },
      ability: { id: 'gi_shield_bash', mana: 50, name: 'Shield Bash', desc: 'Slams its shield into the target, stunning it for 1s.', up: up('+40% damage and +15 armor for 4s.', 'Stuns for 1.6s and bashes everyone in front of it.') } },
    clay_golem: { name: 'Clay Golem', race: 'Constructs', cls: 'brawler', rarity: 'uncommon', foot: [4, 'bare'], count: 1, hp: 50, atk: 7, armor: 15,
      range: 14, speed: 20, aspd: 1.3, cost: 2, sprite: 'gi_clay_golem', weapon: 'fists', rad: 9, resist: { poison: 1 },
      ability: { id: 'gi_reform', mana: 60, name: 'Reform', desc: 'Kneads its body back together, healing 30%.', up: up('Heals 40% and hardens: +20 armor for 4s.', 'Heals 50% and splashes mending clay on nearby allies (15%).') } },
    stone_golem: { name: 'Stone Golem', race: 'Constructs', cls: 'tank', rarity: 'rare', foot: [7, 'bare'], count: 1, hp: 140, atk: 12, armor: 40,
      range: 16, speed: 18, aspd: 1.6, cost: 3, sprite: 'gi_stone_golem', weapon: 'fists', heavy: true, rad: 12, resist: { poison: 1 },
      ability: { id: 'gi_stone_slam', mana: 60, name: 'Petrifying Slam', desc: 'Crushes the target for heavy damage and stuns it for 1s.', up: up('Stun lasts 1.4s and +30% damage.', 'The slam cracks the ground, hitting and stunning everything nearby.') } },
    ice_golem: { name: 'Ice Golem', race: 'Constructs', cls: 'tank', rarity: 'rare', foot: [7, 'bare'], count: 1, hp: 120, atk: 11, armor: 35,
      range: 16, speed: 19, aspd: 1.5, cost: 3, sprite: 'gi_ice_golem', weapon: 'fists', heavy: true, rad: 12, dmgType: 'frost', resist: { frost: 1, poison: 1, fire: -0.25 }, biomes: ['tundra', 'grotto'],
      ability: { id: 'gi_glacial_shell', mana: 60, name: 'Glacial Shell', desc: 'Encases itself in ice (+25 armor for 4s) and chills nearby enemies.', up: up('+35 armor and a stronger chill.', 'Shatters outward, freezing everything nearby solid.') } },
    steel_construct: { name: 'Steel Construct', race: 'Constructs', cls: 'tank', rarity: 'epic', foot: [8, 'boot'], count: 1, hp: 260, atk: 22, armor: 50,
      range: 18, speed: 18, aspd: 1.5, cost: 5, sprite: 'gi_steel_construct', weapon: 'fists', heavy: true, rad: 15, resist: { poison: 1, lightning: -0.3 },
      ability: { id: 'gi_piston_barrage', mana: 70, name: 'Piston Barrage', desc: 'Hammers its target with a flurry of steam-driven punches.', up: up('A longer barrage that ends with a knockback.', 'Ends in a boiler blast that shocks everything around it.') } },
    lava_golem: { name: 'Lava Golem', race: 'Constructs', cls: 'brawler', rarity: 'epic', foot: [7, 'bare'], count: 1, hp: 240, atk: 22, armor: 30,
      range: 18, speed: 19, aspd: 1.6, cost: 5, sprite: 'gi_lava_golem', weapon: 'fists', heavy: true, rad: 14, dmgType: 'fire', resist: { fire: 1, poison: 1, frost: -0.3 }, biomes: ['volcano', 'magma'],
      ability: { id: 'gi_eruption', mana: 70, name: 'Eruption', desc: 'Erupts in molten rock, burning everything around it and setting the ground alight.', up: up('A wider eruption.', 'A massive eruption that leaves a cratered lava field.') } },
    // Elementals (rare constructs)
    fire_elemental: { name: 'Fire Elemental', race: 'Constructs', cls: 'mage', rarity: 'rare', passive: 'gi_float', count: 1, hp: 80, atk: 11, armor: 0,
      range: 14, speed: 30, aspd: 1.0, cost: 3, sprite: 'gi_fire_elemental', weapon: 'fists', rad: 9, dmgType: 'fire', resist: { fire: 1, poison: 1, frost: -0.5 }, biomes: ['volcano', 'magma', 'hell'],
      ability: { id: 'gi_flame_burst', mana: 55, name: 'Flame Burst', desc: 'Bursts into a ring of fire, burning nearby enemies and the ground.', up: up('A bigger, hotter burst.', 'Becomes an inferno: +50% attack speed for 4s after bursting.') } },
    water_elemental: { name: 'Water Elemental', aoeLook: 'sweep', race: 'Constructs', cls: 'support', rarity: 'rare', passive: 'gi_float', count: 1, hp: 110, atk: 9, armor: 15,
      range: 50, speed: 26, aspd: 1.3, cost: 3, sprite: 'gi_water_elemental', weapon: 'fists', ranged: true, proj: 'arcane', projColor: '#6ab8ec', rad: 9, resist: { fire: 0.5, poison: 1 },
      ability: { id: 'gi_tidal_wave', mana: 60, name: 'Tidal Wave', desc: 'Sends a wave crashing forward: enemies are knocked back, allies in it are healed 10% and doused.', up: up('A longer wave that heals 15%.', 'An icy wave: enemies it hits are chilled.') } },
    earth_elemental: { name: 'Earth Elemental', race: 'Constructs', cls: 'tank', rarity: 'rare', foot: [6, 'bare'], count: 1, hp: 150, atk: 11, armor: 40,
      range: 15, speed: 18, aspd: 1.6, cost: 3, sprite: 'gi_earth_elemental', weapon: 'fists', heavy: true, rad: 11, resist: { lightning: 1, poison: 1 },
      ability: { id: 'gi_tremor', mana: 60, name: 'Tremor', desc: 'Shakes the earth, damaging and stunning enemies around it.', up: up('Wider tremor and a longer stun.', 'The ground splits into a crater; the stun lasts 1.4s.') } },
    air_elemental: { name: 'Air Elemental', aoeLook: 'spin', race: 'Constructs', cls: 'brawler', rarity: 'rare', passive: 'gi_float', count: 1, hp: 70, atk: 10, armor: 0,
      range: 12, speed: 44, aspd: 0.8, cost: 3, sprite: 'gi_air_elemental', weapon: 'fists', rad: 8, hover: true, resist: { lightning: 0.5, poison: 1 },
      ability: { id: 'gi_gale', mana: 50, name: 'Cyclone Form', desc: 'Becomes a tornado for 2.6s: batters everything it passes and flings small units onto their friends.', up: up('Spins for 3.2s.', 'A bigger tornado that hits harder and lifts larger foes.') } },
    // Giants
    ogre: { name: 'Ogre Brute', race: 'Giants', cls: 'brawler', rarity: 'uncommon', foot: [4, 'bare'], count: 1, hp: 48, atk: 8, armor: 5,
      range: 15, speed: 23, aspd: 1.4, cost: 2, sprite: 'gi_ogre', weapon: 'club', heavy: true, rad: 9, tameable: true,
      ability: { id: 'gi_ogre_smash', mana: 55, name: 'Ogre Smash', desc: 'Brings its club down in a crushing blow that stuns everyone around the target.', up: up('A wider smash with double damage.', 'The smash craters the ground and sends small foes flying.') } },
    hill_giant: { name: 'Hill Giant', race: 'Giants', cls: 'brawler', rarity: 'rare', foot: [7, 'bare'], count: 1, hp: 150, atk: 14, armor: 5,
      range: 22, speed: 20, aspd: 1.7, cost: 3, sprite: 'gi_hill_giant', weapon: 'club', heavy: true, rad: 14, tameable: true,
      ability: { id: 'gi_trunk_sweep', mana: 60, name: 'Trunk Sweep', desc: 'Swings a whole tree trunk through everything in front of it, knocking them back.', up: up('A wider, harder sweep.', 'The sweep also stuns, and rips up the ground.') } },
    frost_giant: { name: 'Frost Giant', race: 'Giants', cls: 'tank', rarity: 'epic', foot: [8, 'boot'], count: 1, hp: 230, atk: 20, armor: 20,
      range: 22, speed: 20, aspd: 1.7, cost: 5, sprite: 'gi_frost_giant', weapon: 'axe', heavy: true, rad: 16, dmgType: 'frost', resist: { frost: 1, fire: -0.25 }, biomes: ['tundra', 'grotto'],
      ability: { id: 'gi_frost_nova', mana: 65, name: 'Winter\'s Wrath', desc: 'Slams the ground, sending out a freezing shockwave that chills everything nearby.', up: up('A wider wave that chills twice as hard.', 'The wave freezes everything it touches solid.') } },
    fire_giant: { name: 'Fire Giant', race: 'Giants', cls: 'brawler', rarity: 'epic', foot: [8, 'boot'], count: 1, hp: 250, atk: 22, armor: 25,
      range: 24, speed: 19, aspd: 1.8, cost: 5, sprite: 'gi_fire_giant', weapon: 'greataxe', heavy: true, rad: 16, dmgType: 'fire', resist: { fire: 1, frost: -0.25 }, biomes: ['volcano', 'magma', 'hell'],
      ability: { id: 'gi_magma_slam', mana: 65, name: 'Magma Slam', desc: 'Drives its blazing sword into the ground, exploding in fire at the target.', up: up('A bigger blast.', 'Opens a fissure of fire from the giant to its target.') } },
    storm_giant: { name: 'Storm Giant', race: 'Giants', cls: 'mage', rarity: 'legendary', foot: [9, 'boot'], count: 1, hp: 420, atk: 34, armor: 25,
      range: 32 /* (26 until 28 Dec; he fights at the length of his trident) */, swats: 0.9 /* (and with it he reaches whatever flies within his own height) */, speed: 20, aspd: 1.6, cost: 6, sprite: 'gi_storm_giant', weapon: 'spear', blow: [0.24, 0.34, 1], heavy: true, big: true, rad: 18, dmgType: 'lightning', resist: { lightning: 1 },
      ability: { id: 'gi_thunderstrike', mana: 70, name: 'Thunderstrike', desc: 'Calls lightning down on 3 enemies, the greatest bolt on its own target.', up: up('Lightning strikes 5 enemies.', 'Lightning strikes 7 enemies and leaves them shocked.') } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });

  // Redraws of existing giants, with their identity kept
  if (G.UNITS.forest_troll) Object.assign(G.UNITS.forest_troll, { cls: 'brawler', regen: 0.012, rad: 12, tameable: true, foot: [5, 'bare'],
    ability: Object.assign(G.UNITS.forest_troll.ability || {}, { desc: 'Heals 35%. It also regenerates constantly, but burning or acid halves all its healing.' }) });
  // Regenerate as js/battle.js has it (castGo 'regen'), to the letter, and he is seen to do it (js/moves/giants.js tr_knit)
  G.ABILITIES.regen = (api, u, t, tier) => { if (G.Moves) G.Moves.act(u, 'tr_knit', 0.95, { hit: 0.44 }); api.mend(u, u, tier === 2 ? 0.45 : 0.35); u.wounds.length = 0; if (u.scars) { u.scars = u.scars.filter((s) => u.stuckW && u.stuckW.includes(s.w)); if (!u.scars.length) u.scars = null; } if (tier >= 3) api.mendOver(u, u, 0.05, 5); };
  if (G.UNITS.cyclops) Object.assign(G.UNITS.cyclops, { cls: 'brawler', rad: 17, tameable: true, foot: [8, 'bare'] }); // (v0.9.225, user, 30 Dec: "Remove cyclops' boulder throw from his ability, as he can throw objects from the environment now": what he throws lies about on the field, js/props.js)

  // ---------- abilities ----------
  const AB = G.ABILITIES;
  const stun = (t, d) => { if (t && t.alive && !t.stunImm) t.stun = Math.max(t.stun || 0, d); };
  const near = (api, u, x, y, r) => api.enemies(u).filter((v) => !api.flying(v) && Math.hypot(v.x - x, v.y - y) < r + (v.rad || 4));
  const st = (api, v, type, dur, pow, u) => { try { api.status(v, type, dur, pow, u); } catch (e) {} };
  const lift = (u, v, p) => { if (!v.alive || v.rad > 10 || v.stunImm) return; const a = Math.atan2(v.y - u.y, v.x - u.x); v.vx = Math.cos(a) * 80 * p; v.vy = Math.sin(a) * 50 * p; v.vz = 140 * p; v.z = 1; };
  const boom = (api, x, y, r, col) => { api.FX.ring(x, y, r, col); api.FX.dust(x, y, Math.round(r / 2)); if (api.B) api.B.shake = Math.max(api.B.shake || 0, r / 6); };

  AB.gi_shield_bash = (api, u, t, tier) => {
    if (!t) return; if (G.Moves) G.Moves.act(u, 'aa_bash', 0.5, { hit: 0.06 }); const dmg = u.atk * u.ap * (tier >= 2 ? 1.96 : 1.4);
    const hits = tier >= 3 ? near(api, u, u.x + u.face * 12, u.y, 18) : [t];
    for (const v of hits) { api.damage(u, v, dmg, { knock: 40 }); stun(v, tier >= 3 ? 1.6 : 1); }
    if (tier >= 2) api.buff(u, 'armor', 15, 4); api.S.play('clank'); api.FX.ring(t.x, t.y, 10, '#cfd4dc');
  };
  AB.gi_reform = (api, u, t, tier) => {
    if (G.Moves) G.Moves.act(u, 'cl_reform', 1.1, { hit: 0.4 });
    api.mend(u, u, tier >= 3 ? 0.5 : tier >= 2 ? 0.4 : 0.3);
    if (tier >= 2) api.buff(u, 'armor', 20, 4);
    if (tier >= 3) for (const v of api.allies(u)) if (v !== u && api.dist(u, v) < 50) api.mend(u, v, 0.15);
    api.FX.ring(u.x, u.y, 18, '#c07a4a'); api.S.play('heal');
  };
  AB.gi_stone_slam = (api, u, t, tier) => {
    if (!t) return; if (G.Moves) G.Moves.act(u, 'sg_slam', 0.7, { hit: 0 }); /* (it has just landed: js/moves/constructs.js) */ const dmg = u.atk * u.ap * (tier >= 2 ? 2.3 : 1.8), sd = tier >= 2 ? 1.4 : 1;
    const hits = tier >= 3 ? near(api, u, t.x, t.y, 26) : [t];
    for (const v of hits) { api.damage(u, v, dmg, { knock: 30 }); stun(v, sd); }
    api.T.crater(t.x, t.y, tier >= 3 ? 12 : 6); boom(api, t.x, t.y, tier >= 3 ? 26 : 14, '#a8a8a0'); api.S.play('thud');
  };
  AB.gi_glacial_shell = (api, u, t, tier) => {
    if (G.Moves) G.Moves.act(u, 'ic_shell', 0.8, { hit: 0 });
    api.buff(u, 'armor', tier >= 2 ? 35 : 25, 4);
    const r = tier >= 3 ? 60 : 44;
    for (const v of near(api, u, u.x, u.y, r)) { st(api, v, 'frost', 3, 1, u); if (tier >= 2) st(api, v, 'frost', 3, 1, u); if (tier >= 3) { st(api, v, 'frost', 3, 1, u); api.damage(u, v, u.atk * u.ap * 1.2, { type: 'frost' }); } }
    api.FX.ring(u.x, u.y, r, '#bfeaff'); api.FX.sparkle(u.x, u.y - 20, '#e8faff', 12); api.S.play('clank');
  };
  AB.gi_piston_barrage = (api, u, t, tier) => {
    if (!t) return; const dur = tier >= 2 ? 1.5 : 1.2; let next = 0, last = tier < 2 || !G.Moves;
    api.channel(u, dur, (api, u, dt, el) => {
      const tg = u.tgt && u.tgt.alive ? u.tgt : null; if (!tg) return;
      u.swing = 0.12; u.face = Math.sign(tg.x - u.x) || u.face; if (!last && el >= dur - 0.2) { last = true; G.Moves.act(u, tier >= 3 ? 'st_blast' : 'st_last', 0.65, { hit: 0.2 }); }
      if (el >= next && api.gap(u, tg) < u.range + u.rad + tg.rad + 10) { next += 0.15; api.damage(u, tg, u.atk * u.ap * 0.45, { knock: 0 }); api.FX.dust(tg.x, tg.y, 2); api.S.play('clank'); }
      if (G.Moves && !u._act && el < dur - 0.25) G.Moves.act(u, 'st_barrage', dur, { loop: [0.285, 0.56, 0.3], hit: Math.max(0.05, next - el), out: 0.3 }); // (a blow each 0.15 s: left, right; taken up again if it was stunned in the middle of it)
      if (el + dt >= dur) {
        if (tier >= 2) api.damage(u, tg, u.atk * u.ap * 0.8, { knock: 90 });
        if (tier >= 3) { if (api.aoeLand) api.aoeLand(u, 'burst'); for (const v of near(api, u, u.x, u.y, 40)) { api.damage(u, v, u.atk * u.ap, { type: 'fire' }); st(api, v, 'burn', 2, 3 * u.ap * api.atkUp(u), u); } boom(api, u.x, u.y, 40, '#ff9a3a'); api.FX.smoke(u.x, u.y - 30); api.S.play('boom'); }
      }
    });
  };
  AB.gi_eruption = (api, u, t, tier) => {
    if (G.Moves) G.Moves.act(u, 'lv_erupt', 0.95, { hit: 0 });
    const r = tier >= 3 ? 62 : tier >= 2 ? 52 : 44; // (always wider than the golem's plain swarm slam)
    api.explode(u.x, u.y, r, u.atk * u.ap * 1.6, u, { ignite: 1, crater: tier >= 3, type: 'fire' });
    if (tier >= 3) for (let i = 0; i < 5; i++) { const a = i * 1.26; api.T.ignite(u.x + Math.cos(a) * r * 0.8, u.y + Math.sin(a) * r * 0.5, 10, 1); }
  };
  AB.gi_flame_burst = (api, u, t, tier) => {
    api.explode(u.x, u.y, tier >= 2 ? 36 : 28, u.atk * u.ap * 1.4, u, { ignite: 1, type: 'fire' });
    if (tier >= 3) api.buff(u, 'aspd', 1.5, 4);
  };
  AB.gi_tidal_wave = (api, u, t, tier) => {
    if (!t) return; if (G.Moves) G.Moves.act(u, 'wa_tidal', 0.6, { hit: 0 }); const L = tier >= 2 ? 150 : 120, a = Math.atan2(t.y - u.y, t.x - u.x), ca = Math.cos(a), sa = Math.sin(a); api.castTo(u, u.x + ca * L * 0.8, u.y + sa * L * 0.8, '#9ad8ff', { r: 10, w: 5, lift: 10 }); // (flung out of its hand)
    const inLine = (v) => { const dx = v.x - u.x, dy = v.y - u.y, along = dx * ca + dy * sa, across = Math.abs(-dx * sa + dy * ca); return along > -6 && along < L && across < 20 + (v.rad || 4); };
    for (const v of api.enemies(u)) if (!api.flying(v) && inLine(v)) { api.damage(u, v, u.atk * u.ap * 1.2, { knock: 80 }); if (v.alive) { v.vx = (v.vx || 0) + ca * 90; v.vy = (v.vy || 0) + sa * 60; } if (tier >= 3) { st(api, v, 'frost', 3, 1, u); st(api, v, 'frost', 3, 1, u); } }
    for (const v of api.allies(u)) if (inLine(v) || v === u) { api.mend(u, v, tier >= 2 ? 0.15 : 0.1); v.burn = 0; }
    for (let s = 0; s < L; s += 14) api.FX.sparkle(u.x + ca * s, u.y + sa * s, '#9ad8ff', 3);
    api.S.play('swish');
  };
  AB.gi_tremor = (api, u, t, tier) => {
    if (G.Moves) G.Moves.act(u, 'ea_tremor', 0.9, { hit: 0 });
    const r = tier >= 2 ? 54 : 44, sd = tier >= 3 ? 1.4 : tier >= 2 ? 1.1 : 0.8;
    for (const v of near(api, u, u.x, u.y, r)) { api.damage(u, v, u.atk * u.ap * 1.2, {}); stun(v, sd); }
    if (tier >= 3) api.T.crater(u.x, u.y, 16); api.T.trample(u.x, u.y, r * 0.7, 0.6); boom(api, u.x, u.y, r, '#b89a70'); api.S.play('boom');
  };
  // Cyclone Form: the elemental itself becomes a big tornado (js/tornado.js) for a few seconds and races into the enemy;
  // it batters what it passes and flings small units out to land on their friends
  AB.gi_gale = (api, u, t, tier) => {
    const D = tier >= 2 ? 3.2 : 2.6, AP = u.atk * (u.ap || 1), Tr = api.T;
    const X0 = Math.max(6, (Tr.campX || 0) + 4), X1 = Tr.wallX ? Tr.wallX - 6 : Tr.W - 6, Y0 = Tr.Y0 != null ? Tr.Y0 : 26, Y1 = Tr.Y1 != null ? Tr.Y1 : Tr.H - 6;
    if (!G.Tornado) { if (t) for (const v of near(api, u, t.x, t.y, 30)) { api.damage(u, v, AP, {}); lift(u, v, 1.2); } return; }
    G.Tornado.spawn(api, u, u.x, u.y, { follow: u, r: tier >= 3 ? 21 : 17, H: tier >= 3 ? 76 : 64, life: D, dps: AP * (tier >= 3 ? 0.75 : 0.6), liftMax: tier >= 3 ? 13 : tier >= 2 ? 9 : 6.5, big: true }); // (BALANCE-2: a T1 cyclone lifts only small foes; the T3 one lifts larger ones)
    let turn = 0; api.channel(u, D, (api, u, dt, el) => {
      if (G.Moves && (el >= turn || (turn < 99 && el + dt >= D))) { G.Moves.act(u, el + dt >= D ? 'ai_calm' : turn ? 'ai_storm' : 'ai_wind', 0.42); turn = el + dt >= D ? 99 : turn + 0.42; } // (round and round inside its storm)
      const foes = api.enemies(u).filter((v) => v.alive && !v.gone && !api.flying(v));
      const tg = foes.length ? foes.reduce((b, v) => (api.dist(u, v) < api.dist(u, b) ? v : b)) : null;
      if (tg) { const dx = tg.x - u.x, dy = tg.y - u.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 6);
        u.x = Math.max(X0, Math.min(X1, u.x + (dx / d) * 85 * dt * k + Math.sin(api.B.time * 5) * 10 * dt)); u.y = Math.max(Y0, Math.min(Y1, u.y + (dy / d) * 68 * dt * k));
        u.face = Math.sign(dx) || u.face; u.moving = true; }
    });
  };
  AB.gi_ogre_smash = (api, u, t, tier) => {
    if (!t) return; const r = tier >= 3 ? 34 : tier === 2 ? 31 : 28, dmg = u.atk * u.ap * (tier >= 2 ? 2 : 1.8);
    for (const v of near(api, u, t.x, t.y, r)) { api.damage(u, v, dmg, {}); stun(v, 0.6); if (tier >= 3) lift(t, v, 1); }
    if (tier >= 3) api.T.crater(t.x, t.y, 10); boom(api, t.x, t.y, r, '#c8a070'); api.S.play('thud');
  };
  AB.gi_trunk_sweep = (api, u, t, tier) => {
    const r = tier >= 2 ? 68 : 56, dmg = u.atk * u.ap * (tier >= 2 ? 1.8 : 1.5), f = u.face || 1;
    for (const v of api.enemies(u)) { if (api.flying(v)) continue; const dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy);
      if (d < r + (v.rad || 4) && dx * f > -8 && Math.abs(dy) < r * 0.8) { api.damage(u, v, dmg, { knock: 90 }); if (v.alive && v.rad < 12) { v.vx = (v.vx || 0) + f * 120; v.vy = (v.vy || 0) + Math.sign(dy) * 30; } if (tier >= 3) stun(v, 0.8); } }
    if (tier >= 3) for (let i = 1; i <= 3; i++) api.T.crater(u.x + f * i * 14, u.y + (i - 2) * 6, 6);
    api.T.trample(u.x + f * 20, u.y, r * 0.6, 0.5); api.FX.dust(u.x + f * 25, u.y, 14); api.S.play('swish');
  };
  AB.gi_frost_nova = (api, u, t, tier) => {
    const r = tier >= 3 ? 76 : tier >= 2 ? 64 : 52, stacks = tier >= 3 ? 3 : tier >= 2 ? 2 : 1;
    for (const v of near(api, u, u.x, u.y, r)) { api.damage(u, v, u.atk * u.ap * 1.2, { type: 'frost' }); for (let i = 0; i < stacks; i++) st(api, v, 'frost', 3, 1, u); if (tier >= 3) stun(v, 1.5); }
    api.FX.ring(u.x, u.y, r, '#bfeaff'); api.FX.ring(u.x, u.y, r * 0.6, '#ffffff'); api.FX.sparkle(u.x, u.y - 10, '#e8faff', 18);
    if (api.B) api.B.shake = Math.max(api.B.shake || 0, 6); api.S.play('boom');
  };
  AB.gi_magma_slam = (api, u, t, tier) => {
    if (!t) return; const r = tier >= 2 ? 38 : 31, dmg = u.atk * u.ap * 2;
    api.explode(t.x, t.y, r, dmg, u, { ignite: 1, type: 'fire' });
    if (tier >= 3) { const n = Math.max(2, Math.floor(api.dist(u, t) / 18)); for (let i = 1; i < n; i++) { const x = u.x + (t.x - u.x) * i / n, y = u.y + (t.y - u.y) * i / n; api.T.ignite(x, y, 8, 1); api.T.scorch(x, y, 6); for (const v of near(api, u, x, y, 10)) { api.damage(u, v, dmg * 0.4, { type: 'fire' }); st(api, v, 'burn', 3, 3 * u.ap * api.atkUp(u), u); } api.FX.fireBit(x, y, 0, 3); } }
  };
  AB.gi_thunderstrike = (api, u, t, tier) => { if (t) api.castTo(u, u.x + u.face * 14, u.y - 150, '#cfe8ff', { r: 12, w: 4, lift: 0 }); // (thrown up into the clouds from its hand)
    const n = tier >= 3 ? 7 : tier >= 2 ? 5 : 3, R = api.R, all = api.enemies(u).sort(() => R() - 0.5), es = (all.includes(t) ? [t].concat(all.filter((v) => v !== t)) : all).slice(0, n);
    for (const v of es) { const k = v === es[0] ? 2.5 : 0.85; // (the first bolt, its own target's, is the great one; v0.9.127: all were 1.8 and 8 at Tier 3: +20 points in a mixed army, average one to one)
      const pts = [[v.x + (R() - 0.5) * 30, -10], [v.x + (R() - 0.5) * 16, v.y * 0.35], [v.x + (R() - 0.5) * 10, v.y * 0.7], [v.x, v.y - (v.alt || 0)]];
      if (api.B && api.B.bolts) api.B.bolts.push({ pts, t: 0.35 });
      api.damage(u, v, u.atk * u.ap * k, { type: 'lightning' }); st(api, v, 'lightning', 0.4, api.atkUp(u) * api.powUp(u), u); if (tier >= 3) st(api, v, 'lightning', 0.4, api.atkUp(u) * api.powUp(u), u);
      if (R() < 0.35) api.T.ignite(v.x, v.y, 5, 0.6);
    }
    if (api.B) api.B.shake = Math.max(api.B.shake || 0, 5); api.S.play('zap');
  };

  G.PASSIVES.gi_float = {
    onTick(api, u, dt) {
      u.stride = 0; // drifts instead of stepping: no footprints
      if (!u.moving) return;
      if (u.def.id === 'fire_elemental' && api.R() < dt * 3) { api.T.scorch(u.x, u.y, 3); if (api.R() < 0.25) api.T.ignite(u.x, u.y, 3, 0.4); }
      else if (u.def.id === 'air_elemental' && api.R() < dt * 4) api.FX.dust(u.x, u.y, 1);
    },
  };
})();
// >>> the four great giants
// ===== The great ones: Cyclops, Frost Giant, Fire Giant (epic), Storm Giant and the Colossus (legendary), in every view =====
// One painter for the side view (A.register, below) and the four others , so a giant has the same
// body and the same gear whichever way he turns. Everything is laid out in rig units: a body 100 tall, a point is [f ahead, z to his
// right, y up], feet at 0. A part is modelled as a height field: ellipsoids and tapered limbs melted into one another (R.on .. R.off),
// lit from the top left, painted in the seven tones of its material, with a dark line wherever one part stands in front of another
// and a shadow where it keeps the light off. Then the usual finish (js/art.js) and, last, what shines by itself.
(() => {
  const A = G.Art, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mixn = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len = (v) => Math.hypot(v[0], v[1], v[2]);
  const unit = (v) => { const l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const u32 = (c) => { const q = A.hex(c); return (255 << 24 | q[2] << 16 | q[1] << 8 | q[0]) >>> 0; };
  // ---------- materials: seven tones, dark to light; ol the line round it; metal: a hard shine; em: it glows, no shade falls on it; top: nor any line; cut: chiselled stone, the light falls on planes ----------
  // (nine tones, as the hydra has them (js/hyart.js): the seven painted ones with the steps between; the middle one is the colour itself. far: the same on his far side, cooler and darker; ink: the line on it where something passes in front)
  const M = [null], c3 = (v) => [v & 255, v >>> 8 & 255, v >>> 16 & 255], u3 = (q) => (255 << 24 | Math.round(q[2]) << 16 | Math.round(q[1]) << 8 | Math.round(q[0])) >>> 0, inkOf = (v) => { const q = c3(v); return u3([q[0] * 0.24 + 6, q[1] * 0.22 + 3, q[2] * 0.24 + 9]); };
  const mat = (ramp, o = {}) => { const q = ramp.map((c) => c3(u32(c))), r = [], f = []; for (let i = 0; i < 9; i++) { const t = Math.min(6, o.em ? i * 0.75 : i < 4 ? i * 0.82 : 3.3 + (i - 4) * 0.675), a = Math.min(5, t | 0), c = mix(q[a], q[a + 1], t - a); r.push(u3(c)); f.push(o.em ? u3(c) : u3(mix(c.map((v) => v * 0.8), [26, 36, 64], 0.17))); }
    M.push(Object.assign({ r, f, ri: r.map(inkOf), fi: f.map(inkOf), ol: u32(o.line || A.shade(ramp[0], -0.35)) }, o)); return M.length - 1; };
  const TAN = mat(['#2c1a18', '#4a2c22', '#6d4430', '#8f5f40', '#ad7a52', '#cb9a6c', '#e8c494']), LEATHER = mat(['#1c100c', '#321e16', '#4c3020', '#69462c', '#86603c', '#a67e52', '#caa274']), DARKL = mat(['#120c0e', '#201618', '#322422', '#46332c', '#5c463a', '#786050', '#9a806a']),
    OCHRE = mat(['#3a1c10', '#5e2e14', '#86481a', '#ac6424', '#cc8434', '#e4a850', '#f8d080']), RUST = mat(['#2a1210', '#4a1e14', '#6e301a', '#904422', '#ae5c2e', '#c87c42', '#e4a468']), BONE = mat(['#4c3a2e', '#7a6450', '#a48e70', '#c8b692', '#e0d2ae', '#f2e8cc', '#fffae8']),
    BRONZE = mat(['#2a140e', '#512812', '#824a18', '#b27024', '#d89a3a', '#f4c866', '#fff4be'], { metal: 1 }), GOLD = mat(['#38200c', '#6a440e', '#9e6e18', '#cf982a', '#f0c248', '#ffe27c', '#fffcd8'], { metal: 1 }), IRON = mat(['#0c0c12', '#181820', '#272932', '#393d49', '#525866', '#7c8492', '#c6ced8'], { metal: 1 }),
    STEEL = mat(['#18202e', '#2a364a', '#43526a', '#627490', '#8598b2', '#b2c6d8', '#f0f8ff'], { metal: 1 }), ROPE = mat(['#3a2818', '#5c4226', '#806038', '#a48050', '#c0a06c', '#d8bf8c', '#f0dfb4']), HAIRK = mat(['#0e0a0c', '#1a1214', '#2a1e1e', '#3c2c28', '#524038', '#6e584c', '#907a68']),
    BLUE = mat(['#16203e', '#24375e', '#385684', '#5178a8', '#739cc8', '#9cc2e2', '#d2ecfa']), FROSTH = mat(['#54688a', '#7c94b4', '#a6bcd4', '#c8d9e8', '#e2edf6', '#f4fafe', '#ffffff']), FURW = mat(['#4c5c78', '#74869e', '#9cafc4', '#bfcfde', '#dbe6ef', '#eff6fa', '#ffffff']), FURB = mat(['#241c1c', '#3c3030', '#584844', '#76645a', '#948274', '#b4a494', '#d8ccbc']), FURG = mat(['#2a2c36', '#444854', '#626874', '#848a94', '#a6acb4', '#c8ccd0', '#eceeef']),
    ICE = mat(['#0f3462', '#1c5890', '#3684be', '#60b0e2', '#94d8f6', '#ccf2ff', '#ffffff'], { metal: 1, line: '#0c2444' }), COAL = mat(['#0e090d', '#1a1115', '#291c1f', '#3b2a2a', '#523d39', '#705650', '#967a70']), EMBER = mat(['#7a140a', '#c0300c', '#ee5a14', '#ff8a22', '#ffb63c', '#ffe070', '#fff8d0'], { em: 1, line: '#4a0c08' }),
    SKY = mat(['#1e2250', '#303a78', '#4a5a9e', '#6a7cc0', '#8e9fda', '#b4c3f0', '#e0e9fe']), CLOUDH = mat(['#48548a', '#6e7eb0', '#98a8d0', '#bfcde8', '#dde7f6', '#f3f8fe', '#ffffff']), CAPEB = mat(['#0e1638', '#18265a', '#253a80', '#3552a4', '#4c70c4', '#7094dc', '#a4c2f2']), CAPEV = mat(['#180e36', '#291a58', '#3e287e', '#583aa4', '#7654c4', '#9a7ade', '#c8b0f6']),
    KILT = mat(['#0e1a3e', '#182c62', '#26448a', '#3860ae', '#5280cc', '#7ca6e6', '#b6d6fa']), CLOUD = mat(['#343a62', '#525a88', '#7a84ae', '#a6b0d2', '#ccd6ec', '#ebf1fb', '#ffffff'], { soft: 1 }), SAPH = mat(['#0a2a6a', '#1450a0', '#2080d8', '#46b4ff', '#84dcff', '#c8f6ff', '#ffffff'], { metal: 1 }), RED = mat(['#2e0a0c', '#4e1010', '#741816', '#9a2820', '#ba3e2e', '#d46048', '#ee9478']), MAW = mat(['#1a0608', '#2a0a0c', '#3e1014', '#5a181c', '#7a2828', '#984040', '#b86060']);
  const LUM = [-0.5, -0.66, 0.56]; // the light: from the top left, and from in front
  // ---------- the raster ----------
  let W = 0, H = 0, N = 0, gz, gx, gy, gw, gm, ga, gt, mk, o1, o2, serial = 0; const POOL = [];
  const grow = (n) => { if (gz && gz.length >= n) return; gz = new Float32Array(n).fill(-1e9); gx = new Float32Array(n); gy = new Float32Array(n); gw = new Float32Array(n); gm = new Uint8Array(n); ga = new Float32Array(n); gt = new Float32Array(n); mk = new Uint32Array(n); o1 = new Uint32Array(n); o2 = new Uint32Array(n); serial = 0; POOL.length = 0; };
  function raster(V, S, w, h, ox, oy, o = {}) {
    W = w; H = h; N = w * h; grow(N); const vc = V.c, vs = V.s, T = o.tilt, layers = []; let L = null, k = 0, id = 0, B = null, used = 0, inside = false, tone0 = 0, soft0 = 0, m0 = gm;
    const fine = S < 0.5, R = { V, S, W, H, ox, oy, layers, post: [], forms: [], fine, front: vs > 0.1, back: vs < -0.1 };
    let turned = null; const vx = (p) => (p[0] * vc - p[1] * vs) * S, vd = (p) => (p[0] * vs + p[1] * vc) * S, vy = (p) => -p[2] * S + (p[0] * vs + p[1] * vc) * S * T, dir = (p) => { if (turned) p = turned(p, 0); return [vx(p), vy(p), vd(p) + p[2] * S * T]; };
    R.turn = (f) => ((turned = f), R); /* (the whole body tipped over: f(point, 1 | direction, 0) -> the same after the fall; set before anything is laid down: js/eight/undefeated.js) */ R.pt = (p) => { if (turned) p = turned(p, 1); const d = vd(p); return [ox + vx(p), oy + vy(p), d + p[2] * S * T]; }; R.dir = dir; R.K = (p) => clamp(1 + (p[0] * vs + p[1] * vc) * (o.persp == null ? 0.0036 : o.persp), 0.82, 1.4); R.see = (f, z) => f * vs + z * vc; // (see > 0: a face looking that way is turned to you)
    R.lift = 0; // (R.lift: how far a part is held off toward you, so what lies under it doesn't come through)
    R.layer = (name) => { R.lift = 0; L = layers.find((l) => l.name === name); if (!L) { L = POOL[used] || (POOL[used] = { z: new Float32Array(gz.length), t: new Float32Array(gz.length), m: new Uint8Array(gz.length), i: new Uint16Array(gz.length), lo: 0, hi: gz.length }); used++; if (L.hi > L.lo) L.z.fill(-1e9, L.lo, L.hi); L.lo = gz.length; L.hi = 0; L.name = name; L.far = V.c > 0.35 && (name === 'armF' || name === 'legF'); L.x0 = w; L.y0 = h; L.x1 = -1; L.y1 = -1; layers.push(L); } return R; };
    // a part: what is laid down between on and off melts together over kk px. tone: lighter (+) or darker; same: no line between it and the part before
    R.on = (kk = 1.6, tone = 0, same = 0, soft = 0) => { k = kk; tone0 = tone; soft0 = soft; if (!same) id++; B = [w, h, -1, -1]; inside = true; return R; };
    // a pattern that follows the form (fur, feathers): a px along it, b px round it -> lighter or darker
    const grain = (Q, a, b) => { const row = Math.floor(b / Q.tw + 40), c = (((a + row * Q.tj) % Q.tl) + Q.tl) % Q.tl; if (Q.tex === 2) { const u = Math.abs(((b / Q.tw + 40) % 1) - 0.5) * 2, d = (((a + (row & 1) * Q.tl / 2 + u * u * 1.7) % Q.tl) + Q.tl) % Q.tl; return d < 1 ? -0.15 : d > Q.tl - 1.1 && u < 0.6 ? 0.1 : 0; } return c < Q.tl * (Q.dk || 0.31) ? -0.15 : Q.dk ? 0 : c > Q.tl * 0.58 && c < Q.tl * 0.8 ? 0.13 : 0; };
    const put = (i, x, y, z, nx, ny, nz, m, t) => {
      const z0 = gz[i]; if (x < B[0]) B[0] = x; if (x > B[2]) B[2] = x; if (y < B[1]) B[1] = y; if (y > B[3]) B[3] = y;
      if (z0 < -1e8) { gz[i] = z; gx[i] = nx; gy[i] = ny; gw[i] = nz; gm[i] = m; ga[i] = 0; gt[i] = t; return; }
      const q = k > 0 ? 0.5 + 0.5 * (z - z0) / k : z > z0 ? 1 : 0; if (q <= 0) return; if (q >= 1) { gz[i] = z; gx[i] = nx; gy[i] = ny; gw[i] = nz; gm[i] = m; ga[i] = 0; gt[i] = t; return; }
      const v = q * (1 - q), c = 1 - (gx[i] * nx + gy[i] * ny + gw[i] * nz); ga[i] = Math.max(ga[i] * (1 - q), v * 4 * Math.min(1, c * 1.5)); gz[i] = z0 + (z - z0) * q + k * v; gx[i] += (nx - gx[i]) * q; gy[i] += (ny - gy[i]) * q; gw[i] += (nz - gw[i]) * q; if (q > 0.5) gm[i] = m; gt[i] += (t - gt[i]) * q; };
    const note = (kind, q) => { if (R.forms.length < 220) R.forms.push({ name: L.name, kind, on: 0, q }); }, FY = o.feet == null ? oy : o.feet; // (what it is made of: js/hyart.js GEO)
    // an ellipsoid: middle, its three half axes (rig units); m a material or (a, b, c on its own unit ball) => material (or [material, tone])
    R.ell = (c, a1, a2, a3, m, t = 0) => { const [cx, cy, cz] = R.pt(c), u = dir(a1), v = dir(a2), q = dir(a3); const d = u[0] * (v[1] * q[2] - v[2] * q[1]) - v[0] * (u[1] * q[2] - u[2] * q[1]) + q[0] * (u[1] * v[2] - u[2] * v[1]); if (Math.abs(d) < 1e-6) return R; if (Math.max(len(a1), len(a2), len(a3)) * S > 1.6) note('e', new Float32Array([cx - ox, cy - FY, cz + R.lift * S, ...u, ...v, ...q]));
      const i00 = (v[1] * q[2] - v[2] * q[1]) / d, i01 = (v[2] * q[0] - v[0] * q[2]) / d, i02 = (v[0] * q[1] - v[1] * q[0]) / d, i10 = (u[2] * q[1] - u[1] * q[2]) / d, i11 = (u[0] * q[2] - u[2] * q[0]) / d, i12 = (u[1] * q[0] - u[0] * q[1]) / d, i20 = (u[1] * v[2] - u[2] * v[1]) / d, i21 = (u[2] * v[0] - u[0] * v[2]) / d, i22 = (u[0] * v[1] - u[1] * v[0]) / d;
      const bb = i02 * i02 + i12 * i12 + i22 * i22, ex = Math.hypot(u[0], v[0], q[0]), ey = Math.hypot(u[1], v[1], q[1]), x0 = Math.max(0, Math.floor(cx - ex)), x1 = Math.min(w - 1, Math.ceil(cx + ex)), y0 = Math.max(0, Math.floor(cy - ey)), y1 = Math.min(h - 1, Math.ceil(cy + ey)), fn = typeof m === 'function', l1 = len(a1) * S, l2 = len(a2) * S, l3 = len(a3) * S, ax = l1 > l3 * 1.15 && l1 > l2 ? 1 : l2 > l3 * 1.15 && l2 > l1 ? 2 : 3;
      for (let y = y0; y <= y1; y++) { const dy = y + 0.5 - cy; for (let x = x0; x <= x1; x++) { const dx = x + 0.5 - cx, a = dx * i00 + dy * i01, b = dx * i10 + dy * i11, e = dx * i20 + dy * i21, ab = a * i02 + b * i12 + e * i22, D = ab * ab - bb * (a * a + b * b + e * e - 1); if (D < 0) continue;
        const dz = (-ab + Math.sqrt(D)) / bb, p = a + dz * i02, r = b + dz * i12, s = e + dz * i22; let mm = m, tt = t; if (fn) { mm = m(p, r, s); if (!mm) continue; if (mm.length) { tt = t + mm[1]; mm = mm[0]; } }
        const Q = M[mm]; if (Q.tex) tt += ax === 1 ? grain(Q, -p * l1, Math.atan2(r, s) * (l2 + l3) / 2) : ax === 2 ? grain(Q, r * l2, Math.atan2(p, s) * (l1 + l3) / 2) : grain(Q, -s * l3, Math.atan2(r, p) * (l1 + l2) / 2);
        let nx = p * i00 + r * i10 + s * i20, ny = p * i01 + r * i11 + s * i21, nz = p * i02 + r * i12 + s * i22; const l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz); put(y * w + x, x, y, cz + dz, nx * l, ny * l, nz * l, mm, tt); } } return R; };
    // a tapered limb from a to b (half widths ra, rb); m a material or (t along it, u across it -1 .. 1) => material (or [material, tone])
    R.limb = (a3, b3, ra, rb, m, t = 0) => { const a = R.pt(a3), b = R.pt(b3); ra *= S; rb *= S; const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], Ln = Math.hypot(dx, dy, dz) || 0.01, ux = dx / Ln, uy = dy / Ln, uz = dz / Ln, rm = (Math.max(ra, rb) > 1.3 && note('t', new Float32Array([a[0] - ox, a[1] - FY, ra, a[2] + R.lift * S, b[0] - ox, b[1] - FY, rb, b[2] + R.lift * S])), Math.max(ra, rb)), aa = 1 - uz * uz, fn = typeof m === 'function', l2 = Math.hypot(ux, uy) || 1;
      const x0 = Math.max(0, Math.floor(Math.min(a[0] - ra, b[0] - rb))), x1 = Math.min(w - 1, Math.ceil(Math.max(a[0] + ra, b[0] + rb))), y0 = Math.max(0, Math.floor(Math.min(a[1] - ra, b[1] - rb))), y1 = Math.min(h - 1, Math.ceil(Math.max(a[1] + ra, b[1] + rb)));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + 0.5 - a[0], py = y + 0.5 - a[1], ma = px * ux + py * uy, mm = px * px + py * py; let z = -1e9, nx = 0, ny = 0, nz = 0, s = 0;
        if (aa > 0.02) { let r = ra + (rb - ra) * clamp(ma / aa / Ln, 0, 1), ok = false, zz = 0, tt = 0; for (let n = 0; n < 2; n++) { const D = ma * ma * uz * uz - aa * (mm - ma * ma - r * r); if (D < 0) { ok = false; break; } zz = (ma * uz + Math.sqrt(D)) / aa; tt = (ma + zz * uz) / Ln; ok = tt >= 0 && tt <= 1; r = ra + (rb - ra) * clamp(tt, 0, 1); } if (ok) { z = a[2] + zz; s = tt; const q = tt * Ln; nx = (px - q * ux) / r; ny = (py - q * uy) / r; nz = (zz - q * uz) / r; } }
        if (z < -1e8) { const D = ra * ra - mm; if (D > 0) { const e = Math.sqrt(D); if (a[2] + e > z) { z = a[2] + e; s = 0; nx = px / ra; ny = py / ra; nz = e / ra; } } const qx = px - dx, qy = py - dy, D2 = rb * rb - qx * qx - qy * qy; if (D2 > 0) { const e = Math.sqrt(D2); if (b[2] + e > z) { z = b[2] + e; s = 1; nx = qx / rb; ny = qy / rb; nz = e / rb; } } }
        if (z < -1e8) continue; let m2 = m, t2 = t; if (fn) { m2 = m(s, (px * uy - py * ux) / l2 / (ra + (rb - ra) * s)); if (!m2) continue; if (m2.length) { t2 = t + m2[1]; m2 = m2[0]; } } if (M[m2].tex) { const rr = ra + (rb - ra) * s; t2 += grain(M[m2], s * Ln, Math.asin(clamp((px * uy - py * ux) / l2 / rr, -1, 1)) * rr); } put(y * w + x, x, y, z, nx, ny, nz, m2, t2); } return R; };
    // a flat facet through three points; its light from the way it faces, or tone alone (flat != null)
    const tri = (a, b, c, m, t = 0, flat) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]; let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const ar = nz; if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; } const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (Math.abs(ar) < 0.02) return;
      if (flat) { nx = flat[0]; ny = flat[1]; nz = flat[2]; } const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - 0.5)), x1 = Math.min(w - 1, Math.ceil(Math.max(a[0], b[0], c[0]) + 0.5)), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - 0.5)), y1 = Math.min(h - 1, Math.ceil(Math.max(a[1], b[1], c[1]) + 0.5)), ia = 1 / ar, za = Math.min(a[2], b[2], c[2]), zb = Math.max(a[2], b[2], c[2]);
      const e0 = 0.3 * (Math.abs(b[0] - c[0]) + Math.abs(b[1] - c[1])) * Math.abs(ia), e1 = 0.3 * (Math.abs(c[0] - a[0]) + Math.abs(c[1] - a[1])) * Math.abs(ia), e2 = 0.3 * (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])) * Math.abs(ia);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + 0.5, py = y + 0.5, w0 = ((b[0] - px) * (c[1] - py) - (b[1] - py) * (c[0] - px)) * ia, w1 = ((c[0] - px) * (a[1] - py) - (c[1] - py) * (a[0] - px)) * ia, w2 = 1 - w0 - w1; if (w0 < -e0 || w1 < -e1 || w2 < -e2) continue; put(y * w + x, x, y, clamp(a[2] * w0 + b[2] * w1 + c[2] * w2, za, zb), nx, ny, nz, m, t); } };
    R.tri = (a, b, c, m, t, flat) => { tri(R.pt(a), R.pt(b), R.pt(c), m, t, flat); return R; }; R.quad = (a, b, c, d, m, t, flat) => { const p = [a, b, c, d].map(R.pt); tri(p[0], p[1], p[2], m, t, flat); tri(p[0], p[2], p[3], m, t, flat); return R; };
    // a shape in front of its middle: pts round it, all at the depth of p
    // cloth: a grid of points (rows of equal length); smooth light over it; m a material or (u along a row, v down) => material
    R.cloth = (g, m, t = 0) => { const P = g.map((r) => r.map(R.pt)), n = P.length, c = P[0].length; note('w', { ni: n, nj: c, q: new Float32Array(P.flatMap((r) => r.flatMap((p) => [p[0] - ox, p[1] - FY, p[2] + R.lift * S]))) }); const Nm = P.map((r, i) => r.map((p, j) => { const l = r[Math.max(0, j - 1)], q = r[Math.min(c - 1, j + 1)], u = P[Math.max(0, i - 1)][j], d = P[Math.min(n - 1, i + 1)][j], ax = q[0] - l[0], ay = q[1] - l[1], az = q[2] - l[2], bx = d[0] - u[0], by = d[1] - u[1], bz = d[2] - u[2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; if (z < 0) { x = -x; y = -y; z = -z; } x *= 2.2; const L1 = Math.hypot(x, y, z) || 1; return [x / L1, y / L1, z / L1]; })), fn = typeof m === 'function';
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < c - 1; j++) { const a = Nm[i][j], b = Nm[i + 1][j + 1], e = Nm[i][j + 1], f = Nm[i + 1][j], nm = [(a[0] + b[0] + e[0] + f[0]) / 4, (a[1] + b[1] + e[1] + f[1]) / 4, (a[2] + b[2] + e[2] + f[2]) / 4]; let mm = m, tt = t; if (fn) { mm = m((j + 0.5) / (c - 1), (i + 0.5) / (n - 1)); if (!mm) continue; if (mm.length) { tt = t + mm[1]; mm = mm[0]; } } tri(P[i][j], P[i][j + 1], P[i + 1][j + 1], mm, tt, nm); tri(P[i][j], P[i + 1][j + 1], P[i + 1][j], mm, tt, nm); } return R; };
    // light the part and lay it into its layer
    R.off = () => { inside = false; const up = R.lift * S, lz = L.z, lt = L.t, lm = L.m, li = L.i, my = (soft0 ? id | 0x8000 : id) | (L.far ? 0x4000 : 0); for (let y = B[1]; y <= B[3]; y++) for (let x = B[0], i = y * w + x; x <= B[2]; x++, i++) { const z = gz[i] + up; if (z < -1e8) continue; gz[i] = -1e9; if (z <= lz[i]) continue; const m = gm[i], Q = M[m]; let nx = gx[i], ny = gy[i], nz = gw[i]; const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= l; ny *= l; nz *= l; if (Q.cut) { const c = Q.cut, ax = Math.round(nx * c) / c, ay = Math.round(ny * c) / c, az = Math.round(nz * c) / c, e = 0.8 / (Math.sqrt(ax * ax + ay * ay + az * az) || 1); nx = nx * 0.2 + ax * e; ny = ny * 0.2 + ay * e; nz = nz * 0.2 + az * e; } let t; const lum = -0.42 * nx - 0.72 * ny + 0.55 * nz, off = gt[i] + tone0; // (the hydra's light, js/hyart.js: from the top left, in clean steps, the middle one wide and calm)
        if (Q.em) t = off; else { let q; if (Q.metal) q = lum < -0.5 ? 2 : lum < -0.2 ? 0 : lum < 0.16 ? 1 : lum < 0.4 ? 3 : lum < 0.72 ? 4 : lum < 0.85 ? 6 : lum < 0.95 ? 7 : 8; else { q = lum < -0.42 ? 0 : lum < -0.14 ? 1 : lum < 0.1 ? 2 : lum < 0.3 ? 3 : lum < 0.8 ? 4 : lum < 0.92 ? 5 : 6; if (ga[i] > 0.62 && q > 1 && !fine) q--; } q += Math.round(off * 7); t = (Math.max(0, Math.min(8, q)) + 0.5) / 9; }
        lz[i] = z; lt[i] = t; lm[i] = m; li[i] = my; } if (B[2] >= 0) { L.lo = Math.min(L.lo, B[1] * w + B[0]); L.hi = Math.max(L.hi, B[3] * w + B[2] + 1); L.x0 = Math.min(L.x0, B[0]); L.x1 = Math.max(L.x1, B[2]); L.y0 = Math.min(L.y0, B[1]); L.y1 = Math.max(L.y1, B[3]); } return R; };
    // ---------- drawn on the part's surface (what faces you of it): m a material (0: only lighter or darker by t) ----------
    const dab = (x, y, z, m, t, tol, set) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = y * w + x; if (mk[i] === serial) return; if (L.z[i] < -1e8 || z < L.z[i] - tol) return; mk[i] = serial; if (m) L.m[i] = m; if (set) L.t[i] = t; else L.t[i] += t; };
    // a line through points: wd px wide
    R.line = (pts, wd, m, t = 0, o2 = {}) => { serial++; const P = pts.map((p) => p && R.pt(p)), tol = (o2.tol || 5) * S, r = wd / 2; for (let n = 0; n < P.length - 1; n++) { const a = P[n], b = P[n + 1]; if (!a || !b) continue; const l = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.6)); for (let q = 0; q <= l; q++) { const f = q / l, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, z = a[2] + (b[2] - a[2]) * f; if (wd <= 1.2) { dab(x | 0, y | 0, z, m, t, tol, o2.set); continue; } for (let yy = Math.floor(y - r); yy <= y + r; yy++) for (let xx = Math.floor(x - r); xx <= x + r; xx++) { const ex = xx + 0.5 - x, ey = yy + 0.5 - y; if (ex * ex + ey * ey <= r * r) dab(xx, yy, z, m, t, tol, o2.set); } } } return R; };
    // whole pixels at a point: ww x hh from (dx, dy) px beside it
    R.holds = (p, dx, dy) => { const q = R.pt(p), x = Math.floor(q[0] + dx), y = Math.floor(q[1] + dy); return x > 0 && y > 0 && x < w - 1 && y < h && L.z[y * w + x] > -1e8; }; // (is there something of this layer at that pixel)
    R.px = (p, dx, dy, ww, hh, m, t, tol = 4) => { serial++; const q = R.pt(p), x = Math.floor(q[0] + dx), y = Math.floor(q[1] + dy); for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) dab(x + i, y + j, q[2], m, t, tol * S, true); return R; };
    // a tuft, thorn or tooth: a small cone; and a stud
    R.cone = (a, b, r, m, t = 0) => R.limb(a, b, r, 0.12, m, t); R.ball = (c, r, m, t = 0) => R.ell(c, [r, 0, 0], [0, r, 0], [0, 0, r], m, t);
    // ---------- flames: tongues of [root, middle, tip, half width]: hottest at the root and inside ----------
    R.fire = (list, m = EMBER, hot = 0, lift = 0) => { B = [w, h, -1, -1]; id++; for (const [r0, r1, r2, wd] of list) { const a = R.pt(r0), b = R.pt(r1), c = R.pt(r2), n = 7; let px = a[0], py = a[1], pz = a[2]; for (let q = 1; q <= n; q++) { const s1 = q / n, s0 = (q - 1) / n, u = 1 - s1, x = u * u * a[0] + 2 * u * s1 * b[0] + s1 * s1 * c[0], y = u * u * a[1] + 2 * u * s1 * b[1] + s1 * s1 * c[1], z = u * u * a[2] + 2 * u * s1 * b[2] + s1 * s1 * c[2], w0 = wd * S * (0.75 + s0 * 0.9) * (1 - s0) * 1.25 + 0.35, w1 = wd * S * (0.75 + s1 * 0.9) * (1 - s1) * 1.25 + 0.35, wm = Math.max(w0, w1), dx = x - px, dy = y - py, l2 = dx * dx + dy * dy || 0.01;
        for (let yy = Math.max(0, Math.floor(Math.min(y, py) - wm)); yy <= Math.min(h - 1, Math.ceil(Math.max(y, py) + wm)); yy++) for (let xx = Math.max(0, Math.floor(Math.min(x, px) - wm)); xx <= Math.min(w - 1, Math.ceil(Math.max(x, px) + wm)); xx++) { const ex = xx + 0.5 - px, ey = yy + 0.5 - py, f = clamp((ex * dx + ey * dy) / l2, 0, 1), rr = w0 + (w1 - w0) * f, d = Math.hypot(ex - dx * f, ey - dy * f); if (d > rr) continue; const s = s0 + (s1 - s0) * f, v = (1 - d / rr) * 0.62 + 0.3 - s * 0.34 + hot, i = yy * w + xx; if (gz[i] < -1e8) { gz[i] = z + rr * 0.5 + lift * S; gt[i] = v; } else { gz[i] = Math.max(gz[i], z + rr * 0.5 + lift * S); if (v > gt[i]) gt[i] = v; } gm[i] = m; ga[i] = 0; gx[i] = gy[i] = 0; gw[i] = 1; if (xx < B[0]) B[0] = xx; if (xx > B[2]) B[2] = xx; if (yy < B[1]) B[1] = yy; if (yy > B[3]) B[3] = yy; }
        px = x; py = y; pz = z; } } tone0 = 0; soft0 = 0; return R.off(); };
    // ---------- put the layers together ----------
    R.done = (part) => { if (G.Hy.solo) { for (const l of layers) if (!G.Hy.solo.test(l.name)) l.x1 = -1; R.post.length = 0; R.zaps = null; } const z = gx, t = gy, m = gm, I = gw; let X0 = w, Y0 = h, X1 = -1, Y1 = -1; for (const l of layers) if (l.x1 >= 0) { X0 = Math.min(X0, l.x0); X1 = Math.max(X1, l.x1); Y0 = Math.min(Y0, l.y0); Y1 = Math.max(Y1, l.y1); } const lo = Math.max(0, (Y0 - 1) * w), hi = Math.min(N, (Y1 + 2) * w); z.fill(-1e9, lo, hi); m.fill(0, lo, hi); const out = o1; out.fill(0, 0, N); const step = (v) => (v <= 0 ? 0 : v >= 1 ? 8 : (v * 9) | 0), tone = (q, v) => M[q].r[step(v)];
      const E = layers.filter((l) => l.x1 >= 0); if (part) { E.forEach((l) => { let s = 0, n = 0; for (let y = l.y0; y <= l.y1; y += 2) for (let i = y * w + l.x0, e = y * w + l.x1; i <= e; i += 2) if (l.z[i] > -1e8) { s += l.z[i]; n++; } l.dep = n ? s / n : 0; }); const O = E.slice().sort((a, b) => a.dep - b.dep), U = new Uint32Array(N); for (const l of O) { for (let y = l.y0; y <= l.y1; y++) for (let i = y * w + l.x0, e = y * w + l.x1; i <= e; i++) if (l.z[i] > -1e8) { const v = tone(l.m[i], l.t[i]); U[i] = v === U[i] ? (v ^ 0x010101) >>> 0 : v; } part(l.name, U); } part(null); }
      const ID = (R.ids = G.Hy.named ? new Uint8Array(N) : null, R.names = ['', ...layers.map((l) => l.name)], R.ids); for (const l of E) { const no = layers.indexOf(l) + 1; for (let y = l.y0; y <= l.y1; y++) for (let i = y * w + l.x0, e = y * w + l.x1; i <= e; i++) if (l.z[i] > z[i]) { z[i] = l.z[i]; t[i] = l.t[i]; m[i] = l.m[i]; I[i] = l.i[i]; if (ID) ID[i] = no; } }
      const sh = o.small ? [[1, 1], [1, 2]] : [[1, 1], [1, 2], [2, 2], [2, 3], [3, 4]], thr = o.thr || 1.6;
      for (let y = Y0; y <= Y1; y++) for (let x = X0, i = y * w + x; x <= X1; x++, i++) { const q = m[i]; if (!q) continue; const zi = z[i], Q = M[q], a = I[i];
        // the line behind whatever stands in front
        let near = 0; if (x) { const j = i - 1; if (m[j] && I[j] !== a && z[j] > zi + thr) near = j; } if (x < w - 1) { const j = i + 1; if (m[j] && I[j] !== a && z[j] > zi + thr) near = near && z[near] > z[j] ? near : j; } if (y) { const j = i - w; if (m[j] && I[j] !== a && z[j] > zi + thr) near = near && z[near] > z[j] ? near : j; } if (y < h - 1) { const j = i + w; if (m[j] && I[j] !== a && z[j] > zi + thr) near = near && z[near] > z[j] ? near : j; }
        let v = t[i]; if (near && !Q.top) { if (M[m[near]].em) { if (!Q.em) v += 0.22; } else if (I[near] & 0x8000 || M[m[near]].soft) v -= 0.2; else { out[i] = Q.em ? Q.r[0] : (a & 0x4000 ? Q.fi : Q.ri)[step(v)]; continue; } }
        if (!Q.em) for (const [ax, ay] of sh) { const xx = x - ax, yy = y - ay; if (xx < X0 || yy < Y0) break; const j = yy * w + xx; if (m[j] && !M[m[j]].em && z[j] > zi + Math.hypot(ax, ay) * 0.66 + 1.4) { v = Math.max(v - 2 / 9, Math.min(v, 1.5 / 9)); break; } }
        out[i] = (a & 0x4000 ? Q.f : Q.r)[step(v)]; }
      R.box = [X0, Y0, X1, Y1]; m0 = m; return out; };
    // the finish of js/art.js (the light on the upper rim, the shade on the lower, the outline), only over what is painted
    R.finish = () => { const [X0, Y0, X1, Y1] = R.box, a = o1, b = o2, INK = 0xff160f13, lift = (v, k, r, g, e) => (255 << 24 | (v >>> 16 & 255) * (1 - k) + e * k << 16 | (v >>> 8 & 255) * (1 - k) + g * k << 8 | (v & 255) * (1 - k) + r * k) >>> 0; for (let y = Math.max(1, Y0 - 1); y <= Math.min(h - 2, Y1 + 1); y++) for (let x = Math.max(1, X0 - 1), i = y * w + x; x <= Math.min(w - 2, X1 + 1); x++, i++) { const c = a[i]; if (!c) { b[i] = a[i - 1] || a[i + 1] || a[i - w] || a[i + w] ? INK : 0; continue; } const em = m0[i] && M[m0[i]].em; b[i] = em ? c : !a[i - w] || (!a[i - 1] && !a[i - w - 1]) ? lift(c, 0.22, 255, 240, 200) : !a[i + w] ? lift(c, 0.22, 16, 8, 22) : c; } return b; };
    return R; }
  // ---------- how they stand, walk and strike ----------
  // a hand from its shoulder in arm's lengths [ahead, to its right, up]; wd: where the weapon points; lean: the chest ahead of the hips; cr: how far it sinks;
  // tw: the shoulders turned (+: the right one drawn back); side: thrown to its right; fR, fL: the feet ahead / behind; nod: the head down; open: the jaws
  // The nine steps of a blow run ready > wound up > halfway > landed > followed through > ready, and every view has its own (e: from the side).
  const STEP = [['R', 'W', 0.5], ['R', 'W', 0.85], ['W', 'W', 0], ['W', 'W', 0], ['M', 'M', 0], ['B', 'B', 0], ['B', 'F', 0.55], ['F', 'F', 0], ['F', 'R', 0.5]], ARC = { hR: 1, hL: 1, wd: 1, wd2: 1 }; // (wd2: a second weapon, in the left hand)
  const BLOW = {
    smash: { W: { hR: [-0.3, 0.22, 0.86], wd: [-0.6, 0.05, 0.8], hL: [0.5, -0.45, -0.35], lean: -5, tw: 0.4, fR: -5, fL: 8, open: 0.6 }, M: { hR: [0.76, 0.1, 0.1], wd: [0.95, -0.02, 0.12], hL: [0.1, -0.5, -0.6], lean: 5, tw: -0.1, cr: 2, fR: 7, fL: -5, open: 1 }, B: { hR: [0.82, -0.08, -0.46], wd: [0.9, -0.1, -0.42], hL: [-0.3, -0.5, -0.7], lean: 10, tw: -0.35, cr: 5, fR: 11, fL: -9, open: 1 }, F: { hR: [0.6, -0.3, -0.72], wd: [0.62, -0.5, -0.6], hL: [-0.3, -0.45, -0.75], lean: 8, tw: -0.45, cr: 5, fR: 11, fL: -9, open: 0.4 },
      e: { W: { hR: [-0.42, 0.25, 0.8], wd: [-0.62, 0.1, 0.78], fR: -4, fL: 7 }, B: { hR: [0.9, 0.05, -0.32], wd: [0.99, -0.05, -0.12], fR: 15, fL: -12 } },
      s: { W: { hR: [-0.25, 0.12, 0.9], wd: [-0.35, -0.5, 0.8] }, M: { hR: [0.74, 0.3, -0.05], wd: [0.88, 0.05, -0.2] }, B: { hR: [0.72, -0.02, -0.5], wd: [0.5, -0.1, -0.86] }, F: { hR: [0.55, -0.3, -0.75], wd: [0.35, -0.6, -0.72] } },
      se: { W: { wd: [-0.7, 0.05, 0.72] }, M: { hR: [0.8, 0.0, 0.0], wd: [0.95, -0.12, 0.05] }, B: { hR: [0.86, 0.0, -0.42], wd: [0.92, 0.1, -0.35] } },
      ne: { W: { hR: [-0.3, 0.4, 0.8], wd: [-0.45, 0.25, 0.85] }, M: { hR: [0.6, 0.4, 0.5], wd: [0.7, 0.3, 0.65] }, B: { hR: [0.8, 0.3, -0.3], wd: [0.86, 0.2, -0.45] }, F: { hR: [0.6, 0.25, -0.65], wd: [0.7, 0.2, -0.68] } },
      n: { W: { hR: [-0.15, 0.4, 0.82], wd: [-0.3, 0.45, 0.84] }, M: { hR: [0.35, 0.6, 0.6], wd: [0.4, 0.35, 0.85] }, B: { hR: [0.55, 0.72, 0.0], wd: [0.75, 0.62, 0.05], side: 2 }, F: { hR: [0.5, 0.65, -0.4], wd: [0.75, 0.55, -0.35] } } },
    sweep: { W: { hR: [-0.65, 0.6, -0.25], wd: [-0.85, 0.5, 0.05], hL: [0.5, -0.3, -0.5], lean: -1, tw: 0.75, fR: -7, fL: 7, open: 0.4 }, M: { hR: [0.55, 0.75, -0.15], wd: [0.62, 0.78, 0.02], hL: [0.1, -0.6, -0.5], lean: 4, tw: 0.05, cr: 2, fR: 4, fL: -4, open: 1 }, B: { hR: [0.88, -0.05, -0.28], wd: [0.95, -0.22, -0.05], hL: [-0.35, -0.55, -0.6], lean: 8, tw: -0.45, cr: 4, fR: 10, fL: -9, open: 1 }, F: { hR: [0.45, -0.68, -0.3], wd: [0.15, -0.98, 0.05], hL: [-0.45, -0.5, -0.65], lean: 6, tw: -0.8, cr: 4, fR: 10, fL: -9, open: 0.4 },
      e: { W: { hR: [-0.7, 0.4, -0.3], wd: [-0.95, 0.3, -0.02], tw: 0.6 }, B: { hR: [0.92, 0.0, -0.3], wd: [0.98, -0.1, -0.16], fR: 15, fL: -12 } },
      s: { W: { hR: [-0.2, 0.92, -0.12], wd: [-0.2, 0.95, 0.2], side: 3 }, M: { hR: [0.6, 0.6, -0.35], wd: [0.7, 0.7, -0.15] }, B: { hR: [0.7, -0.2, -0.45], wd: [0.65, -0.72, -0.22], side: -3 }, F: { hR: [0.35, -0.75, -0.25], wd: [0.0, -0.98, 0.2], side: -4 } },
      n: { W: { hR: [-0.35, 0.85, -0.15], wd: [-0.3, 0.92, 0.1], side: 3 }, M: { hR: [0.35, 0.9, 0.0], wd: [0.45, 0.88, 0.15] }, B: { hR: [0.6, 0.62, 0.05], wd: [0.95, 0.2, 0.3] }, F: { hR: [0.45, -0.6, -0.1], wd: [0.1, -0.98, 0.12], side: -4 } },
      ne: { B: { hR: [0.85, 0.2, -0.18], wd: [0.98, -0.1, 0.0] }, F: { hR: [0.6, -0.55, -0.1], wd: [0.35, -0.92, 0.15] } } },
    slam: { W: { hR: [-0.1, -0.42, 0.86], hL: [-0.1, 0.42, 0.86], lean: -6, tw: 0, fR: -4, fL: 6, cr: 0, open: 0.9, nod: -0.15 }, M: { hR: [0.82, -0.38, 0.1], hL: [0.82, 0.38, 0.1], lean: 6, fR: 7, fL: -5, open: 1 }, B: { hR: [0.74, -0.4, -0.48], hL: [0.74, 0.4, -0.48], lean: 12, cr: 7, fR: 10, fL: -8, open: 1 }, F: { hR: [0.56, -0.34, -0.72], hL: [0.56, 0.34, -0.72], lean: 11, cr: 8, fR: 10, fL: -8, open: 0.5 },
      e: { W: { hR: [-0.12, -0.34, 0.88], hL: [-0.04, 0.4, 0.88], fR: -3, fL: 8 }, B: { hR: [0.8, -0.3, -0.5], hL: [0.82, 0.44, -0.48], lean: 10, cr: 6, fR: 15, fL: -12 } },
      s: { M: { hR: [0.76, -0.36, -0.1], hL: [0.76, 0.36, -0.1] }, B: { hR: [0.64, -0.38, -0.6], hL: [0.64, 0.38, -0.6] } },
      n: { W: { hR: [0.02, -0.4, 0.9], hL: [0.02, 0.4, 0.9] }, M: { hR: [0.62, -0.2, 0.62], hL: [0.62, 0.2, 0.62] }, B: { hR: [0.62, 0.5, -0.2], hL: [0.62, -0.5, -0.2] }, F: { hR: [0.5, 0.42, -0.55], hL: [0.5, -0.42, -0.55] } } },
    hook: { W: { hR: [-0.62, 0.68, 0.1], hL: [0.7, -0.25, 0.05], lean: -2, tw: 0.8, fR: -7, fL: 8, open: 0.4 }, M: { hR: [0.5, 0.82, 0.08], hL: [0.3, -0.45, -0.3], lean: 4, tw: 0, fR: 5, fL: -3, open: 1 }, B: { hR: [0.96, -0.12, -0.02], hL: [-0.3, -0.5, -0.4], lean: 8, tw: -0.6, cr: 3, fR: 11, fL: -9, open: 1 }, F: { hR: [0.62, -0.7, -0.05], hL: [-0.45, -0.5, -0.5], lean: 7, tw: -0.85, cr: 3, fR: 11, fL: -9, open: 0.4 },
      e: { W: { hR: [-0.78, 0.5, -0.05], hL: [0.6, -0.2, -0.3], tw: 0.55 }, B: { hR: [0.97, 0.05, -0.06], hL: [-0.2, -0.4, -0.7], tw: -0.35, fR: 15, fL: -12 } },
      s: { W: { hR: [-0.3, 0.9, 0.12], side: 3 }, M: { hR: [0.62, 0.7, -0.05] }, B: { hR: [0.9, -0.1, -0.3], side: -2 }, F: { hR: [0.5, -0.78, -0.2], side: -4 } },
      n: { W: { hR: [-0.45, 0.82, 0.05], side: 3 }, M: { hR: [0.3, 0.92, 0.15] }, B: { hR: [0.62, 0.7, 0.2] }, F: { hR: [0.6, -0.5, 0.35], side: -4 } }, ne: { W: { hR: [-0.45, 0.85, 0.12] }, B: { hR: [0.95, 0.15, 0.05] } } },
    hurl: { W: { hR: [-0.45, 0.3, 0.8], wd: [-0.6, 0.05, 0.8], hL: [0.6, -0.3, 0.2], lean: -5, tw: 0.5, fR: -5, fL: 7, open: 0.4 }, M: { hR: [0.7, 0.1, 0.6], wd: [0.5, 0, 0.85], hL: [0, -0.5, -0.5], lean: 5, tw: -0.2, fR: 7, fL: -5, open: 1 }, B: { hR: [0.95, 0, 0.05], hL: [-0.3, -0.5, -0.6], lean: 8, tw: -0.5, cr: 2, fR: 10, fL: -8, open: 1 }, F: { hR: [0.7, -0.3, -0.5], hL: [-0.3, -0.5, -0.6], lean: 7, tw: -0.5, cr: 2, fR: 10, fL: -8 }, n: { B: { hR: [0.6, 0.6, 0.4] } } },
  };
  // the blows that hit all around (p.aoe, js/battle.js aoe), each its own: cut: drawn back on one side and carried flat right across to the other; pound: a weapon swung up in both hands
  // and brought down on the ground before him; whirl: held out to his right while his feet turn him once round (one picture in each of the eight ways); stomp: a foot. The two fists on the ground: slam, claws: claw
  const over = (a, b) => { const o = Object.assign({}, a); for (const k in b) o[k] = o[k] && !Array.isArray(b[k]) && typeof b[k] === 'object' ? over(o[k], b[k]) : b[k]; return o; };
  BLOW.cut = over(BLOW.sweep, { W: { hR: [-0.6, 0.66, 0.02], wd: [-0.86, 0.48, 0.16], lean: -3, tw: 0.9, cr: 2.5 }, M: { hR: [0.5, 0.8, -0.1], wd: [0.55, 0.83, 0.02], cr: 4 }, B: { hR: [0.92, 0.06, -0.16], wd: [0.97, -0.14, 0.0], tw: -0.3, cr: 5 }, F: { hR: [0.36, -0.8, -0.06], wd: [-0.3, -0.94, 0.12], tw: -0.95, cr: 4.5 },
    e: { W: { hR: [-0.66, 0.5, -0.05], wd: [-0.96, 0.22, 0.14], tw: 0.7 }, M: { wd: [0.4, 0.9, -0.06] }, B: { hR: [0.94, 0.06, -0.2], wd: [0.99, -0.06, -0.06] }, F: { hR: [0.6, -0.6, 0.02], wd: [0.42, -0.86, 0.26] } }, s: { W: { hR: [-0.1, 0.94, 0.06], wd: [-0.2, 0.95, 0.2] }, B: { hR: [0.8, -0.1, -0.3], wd: [0.9, -0.36, -0.2] }, F: { hR: [0.3, -0.84, -0.06], wd: [-0.1, -0.97, 0.2] } },
    n: { W: { hR: [-0.3, 0.88, 0.05], wd: [-0.3, 0.93, 0.16] }, B: { hR: [0.7, 0.4, 0.05], wd: [0.95, 0.1, 0.2] }, F: { hR: [0.4, -0.72, 0.0], wd: [-0.05, -0.98, 0.16] } }, ne: { B: { hR: [0.86, 0.16, -0.06], wd: [0.98, -0.1, 0.1] }, F: { hR: [0.5, -0.66, 0.0], wd: [0.05, -0.98, 0.16] } } });
  BLOW.whirl = { still: 1, W: { hR: [0.62, -0.3, -0.3], wd: [0.5, -0.84, 0.16], hL: [0.3, -0.5, -0.5], lean: 1, tw: -0.6, cr: 4, fR: 7, fL: -6, open: 0.4 }, M: { hR: [0.5, 0.74, -0.1], wd: [0.36, 0.93, 0.02], hL: [0.36, -0.5, -0.2], lean: 2, tw: 0.4, cr: 4, fR: -3, fL: 6, open: 1 }, B: { hR: [0.34, 0.92, -0.08], wd: [0.12, 0.99, 0.03], hL: [0.1, -0.86, -0.1], lean: 2, tw: 0.5, cr: 4, fR: -5, fL: 7, open: 1 }, F: { hR: [0.5, 0.62, -0.36], wd: [0.5, 0.84, 0.16], hL: [0.3, -0.5, -0.5], lean: 2, tw: 0.3, cr: 3, fR: -4, fL: 5, open: 0.3 } };
  BLOW.whirlL = over(BLOW.whirl, { M: { hR: [0.6, -0.66, -0.06], wd: [0.3, -0.95, 0.03], hL: [0.2, -0.8, -0.2], tw: -0.7 }, B: { hR: [0.42, -0.86, -0.04], wd: [0.04, -0.99, 0.03], hL: [0.1, -0.8, -0.2], tw: -0.9 }, F: { hR: [0.6, -0.5, -0.3], wd: [0.4, -0.9, 0.12], tw: -0.5 } });
  BLOW.call = { W: { hR: [0.5, 0.3, -0.4], wd: [0.3, 0.1, 0.95], hL: [0.3, -0.4, -0.5], lean: -1, cr: 3, fR: -3, fL: 5, open: 0.3 }, M: { hR: [0.4, 0.3, 0.3], wd: [0.1, 0.06, 1], hL: [0.3, -0.6, 0.0], lean: -1, open: 0.7 }, B: { hR: [0.22, 0.26, 0.92], wd: [0.06, 0.05, 1], hL: [0.3, -0.72, 0.42], lean: -2, cr: 0, fR: -5, fL: 7, open: 1, nod: -0.2 }, F: { hR: [0.24, 0.27, 0.88], wd: [0.08, 0.05, 1], hL: [0.3, -0.72, 0.36], lean: -2, cr: 0, fR: -5, fL: 7, open: 0.7, nod: -0.16 } }; // (the weapon flung up at the sky)
  // the Storm Giant's trident, in both hands (user, 28 Dec: "Look at storm giant's range with his trident and attack animations to give them more love"). It runs through his left fist and is driven by the right, which has it near its end:
  // pike: from the hip, level, his whole weight behind it, at what is as big as he is; jab: the same down at the small ones, as far off as it goes; stab: up over his head with it and down on who has come nearer; spike: straight down on whoever is at his feet; high: up at what flies.
  // drawn back along its own line and held, a long step in with the left foot, driven home, wrenched out again. (how far off he stands goes by js/reach.js, 'gi_storm_giant': the points in these pictures as they land, without the
  // lightning; another pose, and that has to be measured again)
  { const both = { line: 1, l2: 1, gp: 40, slide: 34 }, W = Object.assign({ hR: [-0.34, 0.04, -0.5], wd: [0.985, -0.1, -0.04], hL: [0.6, 0.1, -0.5], lean: -4, tw: 0.9, cr: 6, fwd: -8, fR: -14, fL: 12, open: 0.3 }, both), M = Object.assign({}, both, { hR: [0.2, -0.16, -0.42], wd: [0.99, -0.06, -0.04], hL: [0.6, 0.1, -0.5], gp: 30, lean: 7, tw: 0.55, cr: 6, fwd: 5, fR: -14, fL: 25, uL: 5, open: 1 }), B = Object.assign({}, both, { hR: [0.72, -0.3, -0.34], wd: [0.99, -0.02, -0.05], hL: [0.6, 0.1, -0.5], gp: 24, slide: 36, lean: 15, tw: 0.32, cr: 10, fwd: 15, fR: -15, fL: 34, tiR: 0.45, nod: -0.12, open: 1 }), F = Object.assign({}, both, { hR: [0.0, 0.0, -0.46], wd: [0.98, -0.08, 0.05], hL: [0.6, 0.1, -0.5], gp: 34, lean: 3, tw: 0.66, cr: 5, fwd: 3, fR: -15, fL: 24, open: 0.4 });
    const when = [[0, 'R'], [0.2, 'W'], [0.4, 'W'], [0.44, 'M'], [0.494, 'B'], [0.64, 'B'], [0.79, 'F'], [1, 'R']];
    BLOW.pike = { when, W, M, B, F };
    BLOW.jab = over(BLOW.pike, { W: { hR: [-0.3, 0.06, -0.24], wd: [0.93, -0.1, -0.34] }, M: { hR: [0.2, -0.14, -0.24], wd: [0.92, -0.06, -0.38] }, B: { hR: [0.68, -0.28, -0.3], wd: [0.92, -0.02, -0.37] }, F: { hR: [0, 0, -0.36], wd: [0.95, -0.06, -0.26] } });
    BLOW.high = over(BLOW.pike, { W: { hR: [-0.26, 0.06, -0.62], wd: [0.7, -0.08, 0.71], cr: 8, lean: -5, nod: -0.2 }, M: { hR: [0.06, -0.1, -0.2], wd: [0.7, -0.05, 0.71], cr: 5, lean: 0, nod: -0.26 }, B: { hR: [0.36, -0.22, 0.24], wd: [0.7, -0.02, 0.71], gp: 20, cr: 1, lean: 4, fwd: 8, fR: -14, fL: 22, nod: -0.3 }, F: { hR: [0, 0, -0.4], wd: [0.7, -0.06, 0.71], nod: -0.1 } });
    BLOW.stab = over(BLOW.pike, { W: { hR: [-0.1, 0.12, 0.86], wd: [0.6, -0.08, -0.79], gp: 30, slide: 14, lean: -4, tw: 0.3, cr: 0, fwd: -3, fR: -8, fL: 11, open: 0.7, nod: 0.1 }, M: { hR: [0.36, 0, 0.62], wd: [0.58, -0.06, -0.81], gp: 27, slide: 14, lean: 5, tw: 0.2, cr: 4, fwd: 2, fR: -10, fL: 17, nod: 0.2 }, B: { hR: [0.6, -0.14, -0.06], wd: [0.52, -0.02, -0.85], gp: 24, slide: 14, lean: 14, tw: 0.12, cr: 10, fwd: 4, fR: -13, fL: 19, nod: 0.3 }, F: { hR: [0.34, -0.04, 0.16], wd: [0.56, -0.06, -0.8], gp: 28, slide: 14, lean: 6, tw: 0.24, cr: 5, fwd: 1, fR: -11, fL: 17, nod: 0.1 } });
    // seen from in front and from behind the points go past him to the side, or his own body would hide them
    Object.assign(BLOW.pike, { s: { W: { hR: [-0.3, 0.2, -0.42], wd: [0.9, 0.06, -0.3] }, M: { hR: [0.2, 0.06, -0.36], wd: [0.88, 0.04, -0.42] }, B: { hR: [0.62, -0.1, -0.34], wd: [0.86, 0.02, -0.46] }, F: { hR: [0, 0.14, -0.4], wd: [0.9, 0.04, -0.34] } }, n: { W: { hR: [-0.34, 0.3, -0.42], wd: [0.95, 0.16, 0.2], tw: 0.7 }, M: { hR: [0.16, 0.3, -0.3], wd: [0.95, 0.16, 0.2] }, B: { hR: [0.6, 0.24, -0.14], wd: [0.95, 0.12, 0.16], tw: 0.4, side: 3 }, F: { hR: [0, 0.3, -0.36], wd: [0.94, 0.16, 0.24] } } });
    BLOW.jab.s = { W: { hR: [-0.3, 0.2, -0.2], wd: [0.82, 0.06, -0.5] }, M: { hR: [0.2, 0.06, -0.24], wd: [0.82, 0.04, -0.54] }, B: { hR: [0.62, -0.1, -0.3], wd: [0.84, 0.02, -0.52] }, F: { hR: [0, 0.14, -0.3], wd: [0.86, 0.04, -0.44] } }; BLOW.jab.n = BLOW.pike.n;
    BLOW.stab.s = { B: { hR: [0.6, 0.14, -0.04], wd: [0.52, 0.04, -0.85] }, F: { hR: [0.34, 0.14, 0.18] } }; BLOW.stab.n = { W: { hR: [-0.1, 0.4, 0.82], wd: [0.6, 0.3, -0.74] }, M: { hR: [0.36, 0.46, 0.5], wd: [0.62, 0.34, -0.7] }, B: { hR: [0.56, 0.4, -0.02], wd: [0.62, 0.42, -0.66], side: 3 }, F: { hR: [0.34, 0.4, 0.16], wd: [0.6, 0.34, -0.7] } };
    BLOW.spike = over(BLOW.stab, { W: { hR: [-0.04, 0.12, 0.92], wd: [0.32, -0.06, -0.94], slide: 4, lean: -2 }, M: { hR: [0.26, 0.02, 0.7], wd: [0.28, -0.04, -0.96], slide: 4, lean: 4, fwd: 0, fL: 14 }, B: { hR: [0.4, -0.08, 0.12], wd: [0.24, -0.02, -0.97], slide: 4, lean: 10, cr: 9, fwd: 0, fR: -11, fL: 15 }, F: { hR: [0.26, 0, 0.3], wd: [0.3, -0.04, -0.95], slide: 4, lean: 4, fwd: 0, fL: 14 }, s: { B: { hR: [0.4, 0.14, 0.14], wd: [0.24, 0.05, -0.97] }, F: { hR: [0.26, 0.14, 0.3], wd: [0.3, 0.04, -0.95] } }, n: { W: { hR: [-0.04, 0.4, 0.88], wd: [0.3, 0.3, -0.9] }, M: { hR: [0.26, 0.44, 0.6], wd: [0.28, 0.32, -0.9] }, B: { hR: [0.4, 0.42, 0.06], wd: [0.26, 0.34, -0.9], side: 3 }, F: { hR: [0.26, 0.4, 0.26], wd: [0.3, 0.32, -0.9] } } });
    // twirl: once round with it, both hands on the shaft and the points far out; twirlL: seen in the mirror. hail: down into his knees with it, and up with it into the clouds in both fists: the sky answers
    BLOW.twirl = over(BLOW.whirl, { W: Object.assign({}, both, { hR: [0.42, -0.3, -0.42], wd: [0.42, -0.9, 0.06], hL: [0.3, -0.5, -0.5], gp: 30, slide: 26 }), M: Object.assign({}, both, { hR: [0.36, 0.42, -0.4], wd: [0.3, 0.88, -0.36], hL: [0.36, -0.5, -0.2], gp: -26, slide: 6 }), B: Object.assign({}, both, { hR: [0.3, 0.72, -0.36], wd: [0.1, 0.9, -0.42], lean: 4, cr: 7, hL: [0.3, -0.5, -0.2], gp: -30, slide: 6 }), F: Object.assign({}, both, { hR: [0.42, 0.4, -0.42], wd: [0.5, 0.84, 0.16], hL: [0.3, -0.5, -0.5], gp: -26, slide: 4 }) });
    BLOW.twirlL = over(BLOW.twirl, { M: { hR: [0.42, -0.36, -0.38], wd: [0.3, -0.88, -0.34], gp: 26, slide: 26, tw: -0.4 }, B: { hR: [0.36, -0.5, -0.34], wd: [0.06, -0.92, -0.38], gp: 30, slide: 26, tw: -0.5 }, F: { hR: [0.5, -0.3, -0.42], wd: [0.4, -0.9, 0.12], gp: 26, slide: 20, tw: -0.4 } });
    BLOW.hail = { W: { l2: 1, gp: -20, slide: 0, hR: [0.5, 0.02, -0.42], wd: [0.16, 0.0, 0.98], hL: [0.5, -0.2, -0.6], lean: 6, tw: 0, cr: 11, fR: -7, fL: 9, open: 0.2, nod: 0.3 }, M: { l2: 0.3, gp: -20, hR: [0.44, 0.2, 0.2], wd: [0.1, 0.04, 1], hL: [0.36, -0.5, -0.2], lean: 0, tw: 0, cr: 3, fR: -7, fL: 9, open: 0.8, nod: 0 }, B: { l2: 0, hR: [0.2, 0.24, 0.93], wd: [0.05, 0.04, 1], hL: [0.24, -0.8, 0.44], lean: -4, tw: 0.1, cr: -1, fR: -8, fL: 10, open: 1, nod: -0.28 }, F: { l2: 0, hR: [0.24, 0.25, 0.88], wd: [0.09, 0.04, 1], hL: [0.3, -0.78, 0.3], lean: -3, tw: 0.1, cr: 0.5, fR: -8, fL: 10, open: 0.8, nod: -0.2 },
      s: { W: { hR: [0.42, 0.26, -0.36], gp: -18 } }, n: { W: { hR: [0.42, 0.34, -0.36], gp: -18 } }, ne: { W: { hR: [0.5, 0.2, -0.4] } } }; }
  // head down and horns first, his arms and weapon trailing behind him; it lands with the horns, and up goes the head with whatever hangs on them (the Minotaur's charge: js/eight.js poseOf, u._gore; user, 26 Dec: "ensure minotaur actually uses its horns when chargin")
  // (it lands with his head still down, a step in under it, and the toss comes after: user, 26 Dec: "must make contact with weapons to fight". Thrown up already as it landed, the horns were over his neck and 10 px short)
  BLOW.gore = { more: 'D', when: [[0, 'R'], [0.2, 'W'], [0.4, 'W'], [0.436, 'M'], [0.494, 'B'], [0.53, 'B'], [0.62, 'D', 2], [0.7, 'D'], [0.82, 'F'], [1, 'R']], W: { fwd: 0, hR: [-0.62, 0.46, -0.5], wd: [-0.86, 0.26, 0.1], hL: [-0.6, -0.5, -0.5], lean: 15, tw: 0, cr: 7, fR: 9, fL: -8, open: 0.2, nod: 0.92 }, M: { fwd: 0, hR: [-0.66, 0.5, -0.4], wd: [-0.88, 0.3, 0.16], hL: [-0.64, -0.54, -0.4], lean: 21, cr: 8, fR: 14, fL: -12, open: 0.5, nod: 1.02 }, B: { fwd: 15, hR: [-0.6, 0.56, -0.42], wd: [-0.84, 0.4, 0.06], hL: [-0.6, -0.6, -0.42], lean: 22, cr: 10, fR: 29, fL: -13, open: 0.8, nod: 0.8 }, D: { fwd: 12, hR: [-0.3, 0.66, -0.55], wd: [-0.5, 0.6, -0.3], hL: [-0.3, -0.7, -0.5], lean: 9, cr: 4, fR: 29, fL: -12, open: 1, nod: -0.62 }, F: { fwd: 2, hR: [-0.1, 0.6, -0.66], wd: [0.1, 0.6, -0.3], hL: [-0.1, -0.6, -0.66], lean: 3, cr: 3, fR: 13, fL: -9, open: 0.7, nod: -0.34 },
    e: { W: { hR: [-0.7, 0.3, -0.42], wd: [-0.95, 0.1, 0.02], lean: 13 }, M: { lean: 18, fR: 16, fL: -13 }, B: { lean: 20, fR: 30, fL: -14 }, D: { lean: 7, fR: 30, fL: -13 } } };
  BLOW.stomp = { W: { hR: [-0.1, 0.72, 0.1], hL: [0.1, -0.72, 0.1], lean: -5, tw: -0.12, cr: 0, fR: 12, fL: -3, uR: 21, tiR: -0.25, open: 0.9, nod: -0.12 }, M: { hR: [0.1, 0.76, -0.2], hL: [0.1, -0.76, -0.2], lean: 3, fR: 13, fL: -4, uR: 8, tiR: -0.1, cr: 2, open: 1 }, B: { hR: [0.1, 0.62, -0.62], hL: [0.1, -0.62, -0.62], lean: 9, cr: 9, fR: 14, fL: -8, uR: 0, tiR: 0, open: 1, nod: 0.1 }, F: { hR: [0.14, 0.52, -0.74], hL: [0.14, -0.52, -0.74], lean: 7, cr: 7, fR: 13, fL: -8, uR: 0, tiR: 0, open: 0.5 } };
  // the moments of a blow, s 0..1 (js/hyart.js G.Live): drawn back in a fifth of it and held, then in within a twelfth, held there with
  // his whole weight behind it, followed through, and home without haste. K9: the old nine steps as moments
  const S1 = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, WHEN = [[0, 'R'], [0.2, 'W'], [0.4, 'W'], [0.436, 'M'], [0.494, 'B'], [0.665, 'B'], [0.82, 'F'], [1, 'R']], K9 = [0.07, 0.17, 0.28, 0.38, 0.43, 0.55, 0.7, 0.82, 0.92], WHENC = [[0, 'R'], [0.18, 'W'], [0.38, 'W'], [0.44, 'M'], [0.5, 'B'], [0.62, 'F'], [0.8, 'F'], [1, 'R']]; // (WHENC: a cut that goes right through)
  function moment(q, t, s) { const WHEN = t.when; s = clamp(s, 0, 1); let i = 0; while (i < WHEN.length - 2 && WHEN[i + 1][0] <= s) i++; const [a, x] = WHEN[i], [b, y] = WHEN[i + 1], f = (s - a) / (b - a), at = (n) => (n === 'R' ? q : Object.assign({}, q, t[n])); const z = WHEN[i + 1][2]; /* (how it gets there: 1 faster and faster, 2 evenly, 3 eased) */ return between(at(x), at(y), z ? (z === 1 ? f * f : z === 2 ? f : S1(f)) : i === 2 ? f * f : i === 3 ? f : S1(f)); }
  function strikeAt(q, t, s) { const m = moment(q, t, s), b = moment(q, t, s + 0.022), w = moment(q, t, s < 0.42 ? s - 0.03 : s + 0.01); for (const k of ['lean', 'tw', 'side', 'cr', 'nod', 'fR', 'fL']) if (b[k] != null) m[k] = b[k]; if (w.wd) m.wd = w.wd; if (w.wd2) m.wd2 = w.wd2; // (his weight goes first, the head of the weapon comes last)
    if (s > 0.2 && s < 0.4) { m.lean = (m.lean || 0) - 1.2 * S1((s - 0.2) / 0.2); m.cr = (m.cr || 0) + 1.4 * S1((s - 0.2) / 0.2); } if (s >= 0.49 && s < 0.7) { const d = 1 - (s - 0.49) / 0.21; m.cr = (m.cr || 0) + 1.6 * d; m.lean = (m.lean || 0) + 2 * d; m.shake = Math.sin(s * 90) * d; } return m; }
  // from direction a to direction b along the arc (a swing goes round, not through the body), its length eased between
  const slerp = (a, b, t) => { const la = len(a), lb = len(b), u = unit(a), v = unit(b), d = clamp(dot3(u, v), -0.98, 1), l = la + (lb - la) * t; if (d > 0.995) return mix(a, b, t); const w = Math.acos(d), s = Math.sin(w), p = Math.sin((1 - t) * w) / s, q = Math.sin(t * w) / s; return unit([u[0] * p + v[0] * q, u[1] * p + v[1] * q, u[2] * p + v[2] * q]).map((x) => x * l); };
  function between(a, b, t) { if (!t) return a; const o = {}, ln = b.line; for (const k in a) { const x = a[k], y = b[k] == null ? x : b[k]; o[k] = ARC[k] && x && y && !(ln && k !== 'wd') ? slerp(x, y, t) : Array.isArray(x) ? mix(x, y, t) : typeof x === 'number' ? x + (y - x) * t : x; } for (const k in b) if (a[k] == null) o[k] = b[k]; return o; }
  const TAB = new Map(), blowOf = (kind, n) => { const id = kind + n; let t = TAB.get(id); if (!t) { const b = BLOW[kind], v = b[n] || {}; t = {}; for (const k of 'WMBF' + (b.more || '')) t[k] = Object.assign({ cr: 0, side: 0 }, b[k], v[k]); /* (more: the names of the moments it has besides these four) */ t.when = v.when || b.when || (kind === 'cut' ? WHENC : WHEN); TAB.set(id, t); } return t; };
  const ACT = { sweep: 'cut', swipe: 'cut', slam: 'pound', spin: 'whirl', stomp: 'stomp', call: 'call' }, BARE = { sweep: 'hook', swipe: 'hook', slam: 'slam', spin: 'whirl', stomp: 'stomp', call: 'call' }; // (which blow shows which p.aoe: weapon in hand, or not; a spec's `aoe` has its own)
  // two bones from a to t in space; the joint bends toward `pole`: [joint, end]
  const ik3 = (a, t, L1, L2, pole) => { let v = [t[0] - a[0], t[1] - a[1], t[2] - a[2]], d = len(v); const mx = (L1 + L2) * 0.995; if (d > mx) { v = v.map((x) => x * mx / d); d = mx; } const u = unit(v), k = (L1 * L1 - L2 * L2 + d * d) / (2 * d || 1), h = Math.sqrt(Math.max(0, L1 * L1 - k * k)), dt = dot3(pole, u), n = unit([pole[0] - u[0] * dt, pole[1] - u[1] * dt, pole[2] - u[2] * dt]); return [[a[0] + u[0] * k + n[0] * h, a[1] + u[1] * k + n[1] * h, a[2] + u[2] * k + n[2] * h], plus(a, v)]; };
  // a frame of its own for a part: at o, turned by yaw (+: its right side back), bent ahead by pitch; at(f, z, y) -> a point; f, z, y: its axes
  const frame = (o, yaw, pitch) => { const c = Math.cos(yaw), s = Math.sin(yaw), a = Math.cos(pitch), b = Math.sin(pitch), f = [c * a, s * a, -b], z = [-s, c, 0], y = [c * b, s * b, a]; return { o, f, z, y, at: (p, q, r) => [o[0] + f[0] * p + z[0] * q + y[0] * r, o[1] + f[1] * p + z[1] * q + y[1] * r, o[2] + f[2] * p + y[2] * r], on: (p, q, r) => [f[0] * p + z[0] * q + y[0] * r, f[1] * p + z[1] * q + y[1] * r, f[2] * p + y[2] * r] }; };
  const sc = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
  const ELL = (R, F, p, r, m, t) => R.ell(F.at(p[0], p[1], p[2]), sc(F.f, r[0]), sc(F.z, r[1]), sc(F.y, r[2]), m, t); // (an ellipsoid lying along a part's own axes)
  // the skeleton. s: the giant's spec; p: { walk, idle, k, var, unarmed, throw, fly, W, st | feet from the side view's stride }
  const ofT = (v, T) => (typeof v === 'function' ? v(T) : v); // (a spec's value, or how it goes by tier)
  const ASIDE = G.Hold ? G.Hold.ASIDE : {}; // (how a weapon hangs at his side while the other hand has someone: js/props.js)
  function bones(R, s, p, T, n, S) { if (n === 'e' && s.E) s = Object.assign({}, s, s.E); // (E: what a spec has otherwise from the side)
    const b = s.build * (1 + (T - 1) * 0.035), side = n === 'e', mv = p.k == null && !p.idle && !p.fly && (p.st || p.gait), wp = !!ofT(s.weapon, T) && !p.unarmed && !p.fly, gone = wp && !!p.throw && p.k >= 4, armed = wp && !gone, sw = mv ? (p.gait ? p.gait.sw : p.st.sw) : 0, cv = R.V.c, hy = G.Live, I = p.k == null && !mv && !p.fly && hy ? hy.idle(p) : null, ph = (p.walk || 0) * PI / 2; // (I: where he is in his standing loop)
    let q = Object.assign({ hR: [0.14 - sw * 0.4, 0.28, -0.9], hL: [0.14 + sw * 0.4, -0.28, -0.9], lean: mv ? 1.5 : 0, cr: 0, tw: sw * 0.16, side: 0, fR: side ? -2 : 5, fL: side ? 4 : -6, open: 0, nod: 0 }, s.rest); // (from the side the near foot stands back and the far one ahead, so both show)
    // twoV: seen from there, where the other hand lies on the haft (at), which way that elbow goes (el), how far his shoulders come round for it in a blow (tw). carry free: standing and walking that arm hangs at his side instead, and takes hold for the blow
    // (User, 1 Jan: "Hill giants rear arm seems to disappear at a diagonal": with both hands low on the haft his own body hid all of it)
    if (armed && s.twoV && s.twoV[n]) { const v = s.twoV[n]; s = Object.assign({}, s, { two: v.at, twoP: v.el, both: 1, twoW: v.tw || 0 }); }
    if (armed && s.carry) { const c = s.carry[n]; q.hR = c.hR.slice(); q.wd = c.wd.slice(); if (c.wd2) q.wd2 = c.wd2.slice(); q.hR[0] -= sw * 0.05; if (c.hL && s.two == null) q.hL = c.hL; q.ax = c.ax || 1; if (c.gap) q.gap = c.gap; if (c.tw) q.tw += c.tw; if (c.free) { q.free = 1; q.bk = 0; q.hL = [c.free[0] + sw * 0.3, c.free[1], c.free[2] + Math.abs(sw) * 0.04]; } }
    if (p.aoe) { q = Object.assign({ uR: 0, uL: 0, tiR: 0, tiL: 0 }, q); if (armed && !s.two && p.aoe === 'slam') s = Object.assign({}, s, { two: s.wl2 || 9, both: 1 }); }
    const kind = p.fly ? null : p.throw ? 'hurl' : p.aoe ? (p.mir && ((s.aoe && s.aoe[p.aoe + 'L']) || 'whirlL')) || (s.aoe && s.aoe[p.aoe]) || (armed ? ACT : BARE)[p.aoe] || (armed ? 'cut' : 'hook') : p.unarmed && s.bare ? s.bare : (p.var && s.vars && s.vars[p.var]) || ofT(s.blow, armed ? T : 0); const sN = p.k == null ? null : p.s != null ? p.s : K9[p.k]; if (I) { // standing: breath, his weight going from foot to foot, his arms and what he holds a little late
      const am = clamp(0.62 / S, 1, 1.6); /* (a small body moves as many pixels as it can) */ q.lean += I.br * 0.8 * am; q.side += I.sw * 1.9 * am; q.cr += (0.5 - I.br * 0.5) * am; q.tw += I.late(0.1) * 0.05 * am; q.hR = plus(q.hR, [0.024 * am * I.late(0.12), 0.02 * am * I.sw, 0.022 * am * I.br]); q.hL = plus(q.hL, [0.04 * am * I.late(0.2), 0.015 * am * I.sw, 0.022 * am * I.br]); if (q.wd) q.wd = plus(q.wd, [0.05 * I.late(0.16), 0.03 * I.sw, 0.03 * I.br]); q.look = (q.look || 0) + I.look * (s.look == null ? 0.34 : s.look); q.nod = (q.nod || 0) + 0.035 * I.late(0.06); if (I.bl) q.shut = 1; }
    if (mv) { q.nod = (q.nod || 0) + Math.cos(ph * 2 + 0.6) * 0.045; q.lean += Math.cos(ph * 2) * 0.8; if (q.wd) q.wd = plus(q.wd, [0.05 * Math.cos(ph * 2 - 0.8), 0, 0.04 * Math.sin(ph * 2)]); }
    if (s.live && p.k == null && !p.fly) s.live(q, { I, p, T, n, sw, ph, armed, mv, R }); // (what is his own way)
    if (sN != null && kind) q = strikeAt(q, blowOf(kind, n), sN); if (s.guard && armed && !p.one && !p.hold) s.guard(q, { T, n, sN, kind, p, sw, I }); // (guard: where he keeps the weapon in his other hand)
    const HB = p.hold && G.Hold ? G.Hold.body(p) : null; if (HB) { q.cr += (HB.cr || 0) * 100; q.tw = HB.tw || 0; q.nod = (q.nod || 0) + (HB.nod || 0); q.open = HB.open || 0; if (!mv) { if (HB.fR != null) q.fR = HB.fR * 100; if (HB.fL != null) q.fL = HB.fL * 100; q.fwd = (HB.fwd || 0) * 100; } } // (something heavy in his hands, or he stoops for it: js/props.js G.Hold says how)
    const GB = HB && s.aside && p.hold.n === 'grab' && armed && q.wd ? p.hold : null, gw = GB ? (GB.out ? 1 - S1(GB.out) : S1(GB.q / 0.3)) : 0, gt = GB && s.two ? (GB.out ? S1((GB.out - 0.2) / 0.8) : 1 - S1(GB.q / 0.14)) : 0; if (gw > 0) { const g1 = ASIDE[n]; q.hR = slerp(q.hR, g1.hR, gw); { const m1 = [0.2, 0.96, -0.12], w0 = unit(q.wd); q.wd = n === 's' || n === 'n' ? slerp(w0, g1.wd, gw) : gw < 0.5 ? slerp(w0, m1, gw * 2) : slerp(m1, g1.wd, gw * 2 - 1); } /* (round by his side, never past his face) */ q.ax = mixn(q.ax || 1, 1, gw); } // (gw: how far the weapon is lowered; gt: how much of the left hand is on the haft)
    if (armed && s.twoV && s.twoW != null && sN != null && kind && !HB) { const on = S1(sN / 0.18) * (1 - S1((sN - 0.82) / 0.18)), own = blowOf(kind, n).W.free != null; if (!own) q.tw += s.twoW * on; if (s.carry[n].free) { q.free = own ? Math.max(q.free || 0, 1 - on) : 1 - on; q.bk = on * (1 - S1((sN - 0.42) / 0.09)) * (1 - q.free); } } // (own: a blow that says itself what his left hand does)
    if (p.fly) { const up = p.W < 0; Object.assign(q, { hR: [-0.02, 0.06, up ? 0.97 : 0.7], hL: [-0.02, -0.06, up ? 0.97 : 0.7], cr: up ? 1 : 5, lean: -1, fR: 8, fL: -9, open: up ? 0.7 : 0 }); }
    let up = [q.uR || 0, q.uL || 0], tl = [q.tiR || 0, q.tiL || 0], rise = 0; // the feet: standing, or where the stride has them (js/gait.js)
    const fz = (s.footZ || 10.5) * b; if (p.gait) { const g = p.gait, z = fz * R.V.s; G1 = s.gait; q.fR = ((G1.n == null ? 2 : G1.n) + g.n.x + z) / cv; q.fL = ((G1.f == null ? 1 : G1.f) + g.f.x - z) / cv; /* (seen a little from the front: each foot where js/gait.js has it on the screen) */ up = [-g.n.y, -g.f.y]; tl = [g.n.tilt, g.f.tilt]; rise = g.bob - (G1.mid || 2.6); } else if (p.st && !p.fly) { const [a, c] = p.st.feet; q.fR = a.x / S; q.fL = c.x / S; if (side) { const z = fz * R.V.s; G1 = s.gait || {}; q.fR = ((G1.n == null ? 2 : G1.n) + q.fR + z) / cv; q.fL = ((G1.f == null ? 1 : G1.f) + q.fL - z) / cv; } up = [a.h / S, c.h / S]; tl = [a.t, c.t]; if (mv) { rise = (p.st.bob - p.st.mid * 0.9) / S; q.side += -Math.cos(ph) * 1.9; } }
    if (p.go) q.cr *= 0.6;
    const LK = s.legL || 1, TL = 23.5 * LK, SL = 22 * LK, hipY = (s.hip || 43) + rise - q.cr, hun = s.hunch || 0, TR = s.trunk || 25, X0 = hun * 8 + q.lean, HL = HB ? HB.lean || 0 : 0, chY = hipY + (HL ? TR * Math.cos(HL) - X0 * Math.sin(HL) : TR), fw = q.fwd ? q.fwd * (p.go ? 0.35 : 1) : 0 /* (fwd: how far his hips go ahead of where he stands, into a lunge) */, cx = (HL ? X0 * Math.cos(HL) + TR * Math.sin(HL) : X0) + fw, hz = (s.hipZ || 8) * b, tw = q.tw, pit = Math.atan2(X0, 34) + hun * 0.25 + HL, br = I ? I.br : 0; if (q.shake) q.side += q.shake * 0.9;
    const P = frame([q.lean * 0.25 + fw, q.side * 0.45, hipY], q.hy == null ? tw * 0.35 : q.hy, pit * 0.35) /* (hy: his hips turned their own way) */, C = frame([cx, q.side, chY], tw, pit);
    const J = { q, b, T, s, p, n, S, kind, sw: I ? I.late(0.14) * 0.45 : sw, mv: !!mv, armed, gone, P, C, hipY, chY, cx, k: sN == null ? p.k : sN < 0.42 ? 3 : sN < 0.7 ? 5 : 7, pit, open: q.open, side, I, br, sniff: q.sniff, shut: !!q.shut, blow: sN };
    J.flow = I ? [I.late(0.16) * 1.1, I.late(0.2) * 1.2] : mv ? [-2.2 + Math.cos(ph * 2 - 0.9) * 1.2, Math.sin(ph - 0.7) * 1.8] : sN != null ? [(sN > 0.42 && sN < 0.6 ? -4 : sN >= 0.6 ? 1.6 * (1 - sN) * 2 : 1.4 * S1(sN / 0.2)), 0] : [0, 0]; // (what hangs from him comes after him: how far its hem is off, ahead and to his right)
    J.ws = ofT(s.waist, T) || [10.2, 12.5]; if (s.deep) J.ws = [J.ws[0] * s.deep, J.ws[1]]; // (how deep and how wide he is at the waist, half: flesh, or the plate over it)
    J.hpR = P.at(0, hz, -1); J.hpL = P.at(0, -hz, -1); J.ftR = [q.fR, fz, up[0]]; J.ftL = [q.fL, -fz, up[1]]; J.tR = tl[0]; J.tL = tl[1];
    const foot = (f, t) => { const h = 13 * b, e = -6 * b, c = Math.cos(t), si = Math.sin(t), px = t > 0 ? h : e, u = c, v = si; const at = (a, z, y) => { const dx = a - px; return [f[0] + px + dx * u - y * (t ? -v : 0), f[1] + z, f[2] + y * u - dx * (t ? v : 0) * 1]; }; return at; }; // (tipped about its toes, heel up, or about its heel; at(ahead of the ankle, to its right, up))
    J.fR = foot(J.ftR, tl[0]); J.fL = foot(J.ftL, tl[1]); J.anR = J.fR(-1, 0, 7.5); J.anL = J.fL(-1, 0, 7.5);
    J.knR = ik3(J.hpR, J.anR, TL, SL, [1, 0.3, 0.1])[0]; J.knL = ik3(J.hpL, J.anL, TL, SL, [1, -0.3, 0.1])[0];
    const sz = (s.shZ || 19) * b, sy = s.shY || 9; J.shR = C.at(-1, sz, sy + br * 0.8); J.shL = C.at(-1, -sz, sy + br * 0.8);
    const aL = (s.armL || 1) * (q.ax || 1), UL = 20.5 * aL, FL = 20 * aL, RE = UL + FL; if (q.at) q.hR = mix(q.hR, sc(plus(q.at, J.shR, -1), 1 / RE), q.atK); /* (at: a point his right hand stays at, whatever the rest of him does) */ const pole = (v, d) => (v[2] > 0.4 ? [-0.2, d, -0.2] : [-0.8, d * 0.6, -0.4]); const HH = HB ? G.Hold.hands(p, { R: J.shR, L: J.shL, arm: RE, H: 100, S, V: Object.assign({}, R.V0 || R.V, { c: R.V.c, s: R.V.s }), head: C.at(s.head.f * b, 0, s.head.y), hr: s.head.r, tilt: side ? 0.18 : 0.34 }) : null; J.hold = HH; [J.elR, J.hdR] = HH && HH.R ? ik3(J.shR, HH.R, UL, FL, HH.pR || [-0.6, 1, -0.4]) : ik3(J.shR, plus(J.shR, q.hR, RE), UL, FL, q.pR || pole(q.hR, 1)); J.wd = q.wd ? unit(q.wd) : null; J.UL = UL; J.FL = FL; if (gw > 0) { const wl = s.wl || 44, lo = ((s.wr || 9) - J.hdR[2]) / wl; if (J.wd[2] < lo) J.wd = unit([J.wd[0], J.wd[1], mixn(J.wd[2], Math.min(0.5, lo), gw)]); } // (not into the ground)
    // where a shaft lies in the closed fist: past the wrist, between palm and fingers (what they hold runs through here)
    const past = (e, h) => sc(unit(plus(h, e, -1)), 4.4 * b * R.K(h) * (s.hands || 1)); J.gripR = plus(J.hdR, past(J.elR, J.hdR));
    const hR0 = J.hdR;
    if (armed && (s.both || (p.aoe && s.two)) && J.wd && gw < 1) for (let i = 0; i < 6; i++) { const g = plus(J.gripR, J.wd, s.two * (q.gap || 1)), v = plus(g, J.shL, -1), l = len(v), far = l - RE * 0.985 - 4.4 * b * (s.hands || 1) * 0.8; if (far <= 0.2) break; [J.elR, J.hdR] = ik3(J.shR, plus(J.hdR, v, -far * (1 - gw) / l), UL, FL, q.pR || pole(q.hR, 1)); J.gripR = plus(J.hdR, past(J.elR, J.hdR)); } // (both: both hands are on it whatever he does: it comes as close as the left one needs)
    if (q.bk < 1) { [J.elR, J.hdR] = ik3(J.shR, mix(hR0, J.hdR, q.bk), UL, FL, q.pR || pole(q.hR, 1)); J.gripR = plus(J.hdR, past(J.elR, J.hdR)); } // (bk: how far he draws it in so that the left hand gets there: for the swing back, not for the strike)
    if (armed && s.two && J.wd && gt >= 0.98) HH.L = null; if (GB && GB.out && !s.two && HH && HH.L) HH.L = mix(HH.L, plus(J.shL, q.hL, RE), S1(GB.out)); if (armed && s.two && J.wd && gt > 0 && HH && HH.L) { const g1 = plus(J.gripR, J.wd, s.two * (q.gap || 1)), v = plus(g1, J.shL, -1); HH.L = mix(HH.L, q.free > 0 ? plus(J.shL, q.hL, RE) : plus(g1, unit(v), -4.4 * b * (s.hands || 1)), gt); if (gt > 0.6 && !(q.free > 0)) HH.gL = J.wd; }
    if (armed && s.two && J.wd && !(HH && HH.L)) { const g1 = plus(J.gripR, J.wd, s.two * (q.gap || 1)), pl = s.twoP || pole([0, 0, (g1[2] - J.shL[2]) / RE], -1); let g = g1; for (let i = 0; i < 3; i++) { [J.elL, J.hdL] = ik3(J.shL, g, UL, FL, pl); g = plus(g1, past(J.elL, J.hdL), -1); } J.two = len(plus(J.hdL, g, -1)) < 3; if (q.free > 0) { /* (this blow wants his left hand for itself, js/moves/giants.js: off the haft it goes, and back) */ [J.elL, J.hdL] = ik3(J.shL, mix(J.hdL, plus(J.shL, q.hL, RE), q.free), UL, FL, q.pL || pole(q.hL, -1)); if (q.free > 0.1) J.two = false; } } else [J.elL, J.hdL] = HH && HH.L ? ik3(J.shL, HH.L, UL, FL, HH.pL || [-0.6, -1, -0.4]) : ik3(J.shL, plus(J.shL, q.hL, RE), UL, FL, q.pL || pole(q.hL, -1));
    // (l2: how much of his left hand lies on the shaft for this blow, gp: how far on from the right one; it slides along to where the arm reaches, and if that isn't enough the right one brings the shaft nearer)
    if (armed && q.l2 > 0 && J.wd && !s.two && !HH) { const mx = RE * 0.985, fs = 4.4 * b * (s.hands || 1); let g = J.gripR; for (let i = 0; i < 5; i++) { const v = plus(J.gripR, J.shL, -1), e = dot3(v, J.wd), D = e * e - dot3(v, v) + (mx + fs * 0.7) ** 2, r = D > 0 ? Math.sqrt(D) : 0, x = clamp(q.gp, -e - r, -e + r), m = q.gp > 0 ? 13 : -40; g = plus(J.gripR, J.wd, Math.max(m, x)); const w = plus(g, J.shL, -1), far = len(w) - mx - fs * 0.8; if (far <= 0.2) break; [J.elR, J.hdR] = ik3(J.shR, plus(J.hdR, w, -far * q.l2 / len(w)), UL, FL, q.pR || pole(q.hR, 1)); J.gripR = plus(J.hdR, past(J.elR, J.hdR)); }
      const f0 = plus(J.shL, q.hL, RE), pl = q.pL || pole([0, 0, (g[2] - J.shL[2]) / RE], -1); let t9 = g; for (let i = 0; i < 3; i++) { [J.elL, J.hdL] = ik3(J.shL, t9, UL, FL, pl); t9 = plus(g, past(J.elL, J.hdL), -1); } if (q.l2 < 0.98) [J.elL, J.hdL] = ik3(J.shL, mix(f0, J.hdL, q.l2), UL, FL, pl); else J.two = 1; }
    const hd = s.head, hp = pit * 0.35 + (q.nod || 0) + (hd.pitch || 0); J.H = frame(C.at(hd.f * b, 0, hd.y), clamp(tw * 0.35, -0.3, 0.3) + (q.look || 0) + (side ? hd.turn || 0 : 0), hp); J.hr = hd.r; J.beat = I ? I.t * 4 : mv ? (p.walk || 0) : sN != null ? sN * 4 : 0; J.step = 0; J.F = (f, z, y) => J.H.at(f * hd.r, z * hd.r, y * hd.r); // (F: a point on the head in its radii)
    return J; }
  // ---------- flesh ----------
  const SIDES = [[-1, 'L', 'F'], [1, 'R', 'N']];
  function trunk(R, J, m, o = {}) { const { b, C, P } = J, bel = (o.belly || 0) + J.br * (o.belly ? 0.05 : 0), chest = (o.chest || 1) * (1 + J.br * 0.022); R.layer('torso').on(2.6);
    const wd = o.wide || 1, dp = J.s.deep || 1; ELL(R, P, [0, 0, -1], [9.6 * b * (0.5 + wd * 0.5) * dp, 12.6 * b * (0.4 + wd * 0.6), 9], m); ELL(R, frame(mix(P.o, C.o, 0.46), J.q.tw * 0.6, J.pit * 0.7), [1 + bel * 5, 0, 0], [(10 + bel * 4) * b * dp, 12.6 * b * wd, 12.5 + bel], m); ELL(R, C, [0, 0, -0.5], [12.4 * b * chest * dp, 17 * b * chest, 13.6], m);
    for (const d of [-1, 1]) { ELL(R, C, [-3.4 * b, d * 12.4 * b, -3], [8.4 * b * dp, 6.8 * b, 12], m); R.limb(C.at(-0.5 * b, d * 3 * b, 15), C.at(-1.5 * b, d * 15 * b, 9.6), 6.4 * b, 5.4 * b, m); if (R.V.s < 0.2) ELL(R, C, [-8 * b, d * 7.6 * b, 3], [5.4 * b, 6.8 * b, 8.4], m); }
    R.limb(C.at(1.5 * b, 0, 9), plus(J.H.o, J.H.y, -2), 7 * b, 6.4 * b, m); R.off();
    if (R.V.s > -0.2) { R.on(1.1, 0.02, 1); for (const d of [-1, 1]) ELL(R, C, [7.6 * b * chest * dp, d * 7.8 * b, 2.6], [6.6 * b, 8.8 * b, 7], m); if (!bel) { const M0 = frame(mix(P.o, C.o, 0.5), J.q.tw * 0.7, J.pit); for (let r = 0; r < 3; r++) for (const d of [-1, 1]) ELL(R, M0, [(8.4 - r * 0.3) * b, d * 3.3 * b, 6.6 - r * 5.6], [3.6 * b, 3.5 * b, 3], m); } R.off(); }
    if (R.V.s < 0.1) R.line([C.at(-14 * b, 0, 9), C.at(-13.6 * b, 0, -2), P.at(-12 * b, 0, 8)], 1.4, 0, -0.14, { tol: 9 }); }
  // an arm: shoulder, biceps and triceps, a forearm that swells below the elbow and narrows to the wrist
  function arm(R, J, d, m, o = {}) { const { b } = J, X = d > 0 ? 'R' : 'L', a = J['sh' + X], e = J['el' + X], h = J['hd' + X], k = (o.k || 1) * (s0(J.s.arms)), ub = unit(plus(e, a, -1)), fb = unit(plus(h, e, -1)); let bend = plus(fb, ub, -dot3(fb, ub)); if (len(bend) < 0.12) bend = plus([1, 0, 0.2], ub, -dot3([1, 0, 0.2], ub)); bend = unit(bend); const sd = unit(cross(ub, bend)), ka = R.K(a), ke = R.K(e), kh = R.K(h), n = (o.fore || 1);
    R.layer(d > 0 ? 'armN' : 'armF').on(1.8); const out = plus(a, [0, d, 0.1], 1.2 * b); R.ell(plus(out, ub, 3), sc(ub, 10.2 * b * ka), sc(sd, 8 * b * ka * k), sc(bend, 8.2 * b * ka * k), m, 0.02); R.limb(a, e, 6.6 * b * k * ka, 5.2 * b * k * ke, m); R.ell(plus(plus(a, ub, J.UL * 0.56), bend, 2.1 * b * k), sc(ub, 7.6 * b), sc(sd, 5 * b * k), sc(bend, 5 * b * k), m); R.ell(plus(plus(a, ub, J.UL * 0.6), bend, -2.4 * b * k), sc(ub, 7.8 * b), sc(sd, 4.8 * b * k), sc(bend, 4.4 * b * k), m);
    R.limb(e, plus(e, fb, J.FL * 0.94), 5.4 * b * k * ke, 4.1 * b * k * n * kh, m); R.ell(plus(plus(e, fb, J.FL * 0.33), bend, 0.6 * b), sc(fb, 8.6 * b), sc(sd, 6.4 * b * k * n * ke), sc(bend, 6.2 * b * k * n * ke), m); R.off(); return { a, e, h, ub, fb, bend, sd, ka, ke, kh, k: k * n * b, X, d }; }
  const s0 = (v) => v || 1;
  // a hand: one solid block, modelled once in space, so that turning round neither swells it nor changes it: the palm goes on from the wrist, the four fingers are one mass bent round before it, the thumb lies on the inner side, and
  // two short creases are all that tells the fingers apart. Closed round a shaft (o.g: which way that runs, o.on: where it lies, on from the wrist; it goes right through the fist), shut for a blow, hanging loose, or open against what it lifts
  // at(a: on, where the fingers are, z: to the thumb's side, y: out through its back) from its middle; D: the way its back looks: outward, a little ahead and up, so a thumb is always ahead and inward
  const FIST = [[-1.5, 1.2], [-1.3, -1.4], [1.8, 1.1], [1.6, -1.7]], LOOSE = [[-1.4, 1.2], [-1.2, -1.3], [1.9, 1], [3.5, -1.5]], OPEN = [[-1, 0.3], [2.4, 0.4], [5.8, -0.3]]; // (its bars across, each [on, out]: together the block)
  function hand(R, J, Q, m, o = {}) { const { b } = J, { h, fb, d } = Q, X = d > 0 ? 'R' : 'L', k = b * Q.kh * (o.k || J.s.hands || 1), HO = J.hold && J.hold[X] ? J.hold['g' + X] || 'open' : null, g0 = HO ? (HO === 'open' ? null : HO) : o.g, off = (v, w) => plus(v, w, -dot3(v, w)), back = [0.5, d * 0.8, 0.4]; let g, D, a = fb;
    if (g0) { g = unit(g0); D = off(back, g); D = len(D) < 0.2 ? unit(off([0, 0, 1], g)) : unit(D); const a1 = off(fb, g), w = S1((len(a1) - 0.25) / 0.35), a0 = sc(cross(D, g), d); a = unit(mix(a0, unit(a1), w)); if (len(plus(sc(a0, 1 - w), unit(a1), w)) < 0.2) a = a0; D = sc(cross(g, a), d); }
    else { D = HO ? plus(h, plus(mix(J.hdR, J.hdL || J.hdR, 0.5), [0, 0, 7]), -1) : back; D = off(unit(D), fb); if (len(D) < 0.15) D = off([-0.5, 0, 0.4], fb); D = unit(D); g = sc(cross(fb, D), d); }
    const cr = k * R.S / Q.kh > 0.9 ? 0.2 : k * R.S / Q.kh > 0.62 ? 0.12 : 0, /* (how dark the creases: the smaller he is on the screen, the fainter, and none on the smallest) */ kind = HO === 'open' ? 'open' : g0 ? 'grip' : !o.loose && (J.blow != null || fb[2] > -0.35) ? 'fist' : 'rest', c = plus(h, fb, (g0 ? (HO ? 2.2 : o.on == null ? 4.4 : o.on) : 2.6) * k), at = (q, z, y) => plus(plus(plus(c, a, q * k), g, z * k), D, y * k), B = kind === 'rest' ? LOOSE : kind === 'open' ? OPEN : FIST, tip = B[B.length - 1];
    R.layer(o.layer || (d > 0 ? 'armN' : 'armF')).on(1.6, 0.01, 1); R.lift = o.lift || 0; if (g0) R.limb(h, at(-1.4, 0, 0), 4 * k, 3.4 * k, m); B.forEach(([q, y], i) => { const r = (B === OPEN && i ? 2.3 : g0 ? 2.9 : 2.65) * k; R.limb(at(q, -2.8, y), at(q, 2.8, y), r, r, m, i === 2 && B !== OPEN && !cr ? 0.08 : 0); }); if (kind === 'rest') R.limb(at(-0.8, 3.8, -1.2), at(3, 4.1, -2.4), 1.9 * k, 1.6 * k, m); R.off();
    if (cr) for (const z of [-1.7, 1.7]) R.line((B === FIST ? [[2.6, 3.7], [4.5, 1.6], [4.4, -1.8], [3, -4.2]] : B === OPEN ? [[4.4, 2.4], [7.4, 1.4], [8.2, -0.4]] : [[2.8, 3.5], [4.8, 1.8], [6.2, -0.6]]).map(([q, y]) => at(q, z, y)), 1, 0, -cr, { tol: 2.4 * k });
    if (kind !== 'rest') { const T = kind === 'open' ? [[-1, 3.6, -0.6], [3, 6.2, -1.2]] : [[-1.8, 3.4, -3], [2.6, 1.4, -4.4]]; R.on(0.6, 0.02, kind === 'open' ? 1 : 0); R.limb(at(...T[0]), at(...T[1]), 1.9 * k, 1.6 * k, m); R.off(); }
    (J.fist || (J.fist = {}))[X] = [plus(h, fb, 2.2 * k), 5.6 * k]; R.lift = 0; return { c, at, a, g, D, k, kind, tip }; }
  // a leg and its bare foot
  function leg(R, J, d, m, o = {}) { const { b } = J, X = d > 0 ? 'R' : 'L', a = J['hp' + X], e = J['kn' + X], h = J['an' + X], F = J['f' + X], k = s0(J.s.legs), ub = unit(plus(e, a, -1)), fb = unit(plus(h, e, -1)), fw = [1, d * 0.25, 0], bend = unit(plus(fw, ub, -dot3(fw, ub))), sd = unit(cross(ub, bend)), fx = unit(plus(fw, fb, -dot3(fw, fb)));
    R.layer(d > 0 ? 'legN' : 'legF').on(1.9); R.limb(a, e, 9.4 * b * k, 6 * b * k, m); R.ell(plus(plus(a, ub, 10), bend, 2 * b), sc(ub, 10), sc(sd, 7.4 * b * k), sc(bend, 7 * b * k), m); R.ell(plus(plus(a, ub, 12), bend, -2.4 * b), sc(ub, 9), sc(sd, 6.4 * b * k), sc(bend, 5.4 * b * k), m); R.ell(plus(e, bend, 1.8 * b), sc(ub, 4.4 * b), sc(sd, 4.4 * b * k), sc(bend, 4.4 * b * k), m, 0.03);
    R.limb(e, h, 5.6 * b * k, 4 * b * k, m); R.ell(plus(plus(e, fb, 7.4), fx, -2 * b), sc(fb, 7.6), sc(sd, 5.4 * b * k), sc(fx, 5 * b * k), m); R.off();
    if (!o.boot) { R.on(1.4, 0, 1); R.limb(F(-1.6 * b, 0, 6.6), F(6.4 * b, d * 0.6 * b, 3.6), 4.2 * b, 3.6 * b, m); R.ell(F(-3 * b, 0, 3.6), [4 * b, 0, 0], [0, 4 * b, 0], [0, 0, 3.6], m); R.ell(F(5 * b, d * 0.8 * b, 2.5), [5.6 * b, 0, 0], [0, 5.6 * b, 0], [0, 0, 2.6], m); R.off();
      for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 2.9 * b + d * 0.6 * b, f = (11 - Math.abs(i - (d > 0 ? 1.1 : 1.9)) * 0.9) * b, r = i === (d > 0 ? 0 : 3) ? 2.3 : 1.8; R.on(0.6, 0.03); R.limb(F(f - 3.4 * b, z, 2.4), F(f, z, 1.7), r * b, r * b * 0.94, m); R.off(); if (!o.stone) R.px(F(f + r * 0.9 * b, z, 2.4), 0, 0, 1, 1, BONE, 0.62, 3); } }
    else o.boot(F); return { a, e, h, F, ub, fb, bend, sd, fx, k, d }; }
  // a cuff, bracer or greave round part of a limb: from t0 to t1 of the bone a..e, r0, r1 its half widths
  const cuff = (R, a, e, t0, t1, r0, r1, m, t = 0) => { R.on(0.6, t); R.lift = 1.4; R.limb(mix(a, e, t0), mix(a, e, t1), r0, r1, m); R.off(); R.lift = 0; return R; };
  // a round of the trunk: phi 0 ahead, + to its right; y up from the hips (0) to the chest (1); rf, rz its half depth and width
  const girth = (J, phi, t, rf, rz) => { const F = frame(mix(J.P.o, J.C.o, t), J.q.hy == null ? J.q.tw * mixn(0.35, 1, clamp(t, 0, 1)) : mixn(J.q.hy, J.q.tw, clamp(t, 0, 1)), J.pit * mixn(0.35, 1, clamp(t, 0, 1))); return F.at(Math.cos(phi) * rf, Math.sin(phi) * rz, 0); };
  // ---------- gear ----------
  const EYEW = mat(['#4a2e30', '#8e6a62', '#ccb09c', '#efe2cc', '#fdf8ea', '#ffffff', '#ffffff']), PUPIL = mat(['#0a0608', '#0a0608', '#140c0c', '#1e1210', '#2a1a16', '#2a1a16', '#2a1a16'], { em: 1 }), AMBER = mat(['#5a2408', '#8e4408', '#c8720c', '#f0a01c', '#ffc83c', '#ffe67c', '#fffbd0'], { em: 1 });
  const cord = (R, pts, r, m, t = 0, kk = 0.5) => { R.on(kk, t); for (let i = 0; i < pts.length - 1; i++) R.limb(pts[i], pts[i + 1], r, r, m); return R.off(); };
  const jag = (i, k = 7) => ((Math.imul(i * 2 + k, 374761393) >>> 9) & 255) / 255; // (a steady "random" 0..1)
  // the belt, on his waist (up: higher, in lengths of the trunk); w its half thickness
  const belt = (R, J, w, m, tone = 0, up = 0) => { const pts = []; for (let i = 0; i <= 22; i++) pts.push(waist(J, i / 22 * PI * 2, 0.3 * J.b, up)); R.on(0.5, tone); R.lift = 3; for (let i = 0; i < 22; i++) R.limb(pts[i], pts[i + 1], w * J.b, w * J.b, m); R.off(); R.lift = 0; return R; };
  // a skirt of cloth, hide or strips hung from the belt. o: { m, len, rag: how torn the hem, folds, flare, top }
  // his waist: the ring where a belt sits, x out from the body there; it leans and turns with him
  const WT = 0.34, waist = (J, a, x = 0, up = 0) => girth(J, a, (J.s.wt || WT) + up, J.ws[0] * J.b + x, J.ws[1] * J.b + x);
  // where cloth hung from the waist lies at angle a (0 ahead, + to his right) and height y over the hips: over the hips and thighs, so it moves with them (a thigh that slants is longer across)
  function hang(J, a, y, fl = 0) { const { P, C, b } = J, o = y > 0 ? mix(P.o, C.o, clamp(y / (J.chY - J.hipY), 0, 1)) : P.o, ca = Math.cos(a) * J.ws[0] * b, sa = Math.sin(a) * J.ws[1] * b, l = Math.hypot(ca, sa) || 1, uf = ca / l, uz = sa / l; let k = l * (1 + fl); for (const X of ['R', 'L']) { const h = J['hp' + X], q = J['kn' + X], up = P.o[2] + y - h[2], t = clamp(-up / (h[2] - q[2] || 1), 0, 1.25), cf = h[0] + (q[0] - h[0]) * t - o[0], cz = h[1] + (q[1] - h[1]) * t - o[1], lf = q[0] - h[0], lz = q[1] - h[1], lh = Math.hypot(lf, lz) || 1, sl = Math.min(1.75, Math.hypot(lh, h[2] - q[2]) / Math.max(1, h[2] - q[2])), al = (uf * lf + uz * lz) / lh, r = (10.2 + 1.4 * clamp(-y / 8, 0, 1)) * b * (1 - 0.3 * Math.min(1, t)) * (1 + (sl - 1) * al * al), w2 = r * r - (up > 0 ? up * up : 0), bb = uf * cf + uz * cz, D = bb * bb - cf * cf - cz * cz + w2; if (w2 > 0 && D > 0) k = Math.max(k, Math.min(27 * b, bb + Math.sqrt(D)) + 0.6 * b); } return { k, uf, uz, at: (x) => [o[0] + uf * (k + x), o[1] + uz * (k + x), P.o[2] + y] }; }
  // a point v of the way from the belt down to the height y0, x out from the cloth there
  const drop = (J, a, v, y0, fl, x = 0) => { const w = waist(J, a, 0.3 * J.b + x); if (v <= 0) return w; const y = mixn(w[2] - J.P.o[2], y0, v), p = hang(J, a, y, fl).at(x), k = Math.min(1, v * 2.6); const g = J.flow, e = v * v; return [mixn(w[0], p[0], k) + g[0] * e, mixn(w[1], p[1], k) + g[1] * e, p[2]]; };
  function skirt(R, J, o) { const { b } = J, n = o.n || 32, rows = 5, g = [];
    for (let r = 0; r <= rows; r++) { const v = r / rows, row = []; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, L = o.len * (1 - (o.rag ? o.rag * (i % 2 ? jag(i % n, 3) * 0.6 + 0.4 : jag(i % n, 5) * 0.25) : 0) + (o.front ? o.front * Math.max(0, Math.cos(a)) ** 6 : 0)); row.push(drop(J, a, v, 6 - L, Math.sqrt(v) * (o.flare || 0.16), o.folds ? Math.cos(a * o.folds) * (o.fold || 1) * v * b : 0)); } g.push(row); }
    R.layer('torso').on(0, o.t || 0); R.lift = 2.6; R.cloth(g, o.m); R.off(); J.hem = g[rows]; return g; }
  // strips of leather, bronze or iron over it: o: { at: angles, m, tip, stud, w, len, y }
  function strips(R, J, o) { const { b } = J; R.layer('torso'); R.lift = 3; for (const a of o.at) { const w = (o.w || 3) * b, q = [0, 0.5, 1].map((v) => drop(J, a, v, 5 - (o.len || 15), 0.08 + v * 0.14, 0.7 * b)), h0 = hang(J, a, 0), z = [-h0.uz, h0.uf, 0], out = [h0.uf, h0.uz, 0]; R.on(0, o.t || 0.02); for (let i = 0; i < 2; i++) R.quad(plus(q[i], z, -w), plus(q[i], z, w), plus(q[i + 1], z, w), plus(q[i + 1], z, -w), o.m, i ? 0 : 0.03); if (o.tip) R.tri(plus(q[2], z, -w), plus(q[2], z, w), plus(q[2], [0, 0, -3.6]), o.tip, 0.1); if (o.stud) for (const v of o.studs || [0.5]) R.ball(plus(mix(q[0], q[2], v), out, 0.8), 1.4 * b, o.stud, M[o.stud].em ? 0.76 : 0.08); R.off(); } }
  // plate over the trunk, moulded to it; o: { m, rim, abs, chest, t }
  function cuirass(R, J, o) { const { b, C, P } = J, m = o.m, c = (o.chest || 1) * (1 + J.br * 0.018); R.layer('torso').on(1.8, o.t || 0); const dp = J.s.deep || 1; ELL(R, C, [0, 0, -1], [13.6 * b * c * dp, 18.2 * b * c, 13.6], m); ELL(R, frame(mix(P.o, C.o, 0.46), J.q.tw * 0.6, J.pit * 0.7), [1, 0, 0], [11.4 * b * dp, 13.8 * b, 12], m); for (const d of [-1, 1]) ELL(R, C, [-3.4 * b, d * 12.6 * b, -3], [9.2 * b * dp, 7.4 * b, 12], m); R.off();
    if (R.V.s > -0.2) { R.on(0.9, 0.02 + (o.t || 0), 1); for (const d of [-1, 1]) ELL(R, C, [8.4 * b * c * dp, d * 7.8 * b, 2.6], [6.9 * b, 9 * b, 7.2], m); if (o.abs) { const M0 = frame(mix(P.o, C.o, 0.5), J.q.tw * 0.7, J.pit); for (let r = 0; r < 2; r++) for (const d of [-1, 1]) ELL(R, M0, [9.6 * b, d * 3.7 * b, 5.4 - r * 6.4], [3.4 * b, 4 * b, 3.5], m); } R.off(); } else { R.on(0.9, 0.02, 1); for (const d of [-1, 1]) ELL(R, C, [-8.8 * b, d * 7.4 * b, 3], [5.6 * b, 7.4 * b, 8.6], m); R.off(); R.line([C.at(-15 * b, 0, 11), C.at(-15 * b, 0, -8), P.at(-13 * b, 0, 9)], 1.2, 0, -0.2, { tol: 9 }); }
    if (o.rim) { const nk = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI * 2; nk.push(C.at(Math.cos(a) * 9.6 * b + 0.6, Math.sin(a) * 11.6 * b, 12.6 - Math.cos(a) * 3.2)); } cord(R, nk, 1.7 * b, o.rim, 0.04); } }
  // a cloak from the shoulders down his back. o: { m, len: how far down it hangs, wide, folds, back, trim, fur }
  function cloak(R, J, o) { const { b, C } = J, n = 18, rows = 6, g = [], w0 = (o.w0 || 17) * b, w1 = (o.wide || 23) * b, yb = o.y == null ? 12 : o.y, sw = J.sw * 2.6, k = J.blow == null ? 0 : J.blow < 0.42 ? -1.5 * S1(J.blow / 0.3) : 7 * (1 - S1((J.blow - 0.6) / 0.4)); for (let r = 0; r <= rows; r++) { const v = r / rows, row = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, wa = J.beat * PI / 2 * (J.I && o.gust ? 2 : 1), gu = (o.gust || 1) * b, wv = Math.sin(wa - v * 3 + u * 1.2) * v * 1.5 * gu, wz = Math.sin(wa - v * 2.4 + 0.8) * v * 1.2 * gu, T = C.at(-(o.off || 9.5) * b - (1 - u * u) * 2.4 * b, u * w0, 12.5 - Math.abs(u) * 2.5), fd = Math.cos(u * PI * (o.folds || 3)) * (o.deep || 1.7) * b * Math.sqrt(v), rg = r === rows && o.rag ? (i % 2 ? o.rag * jag(i, 31) : 0) : 0; const cf = T[0] - (4.4 + Math.sqrt(v) * (o.back || 11) + v * v * ((J.mv ? 4 : 0) + k + (o.wind || 0))) * b + fd - Math.max(0, wv * 1.3) - wv * 0.4; row.push([v > 0.3 ? Math.min(cf, J.P.o[0] - ((o.clear || 24) - 8 * u * u) * b + fd) : cf, T[1] + (u * (w1 - w0) + sw * v) * Math.pow(v, 0.7) + wz, T[2] + (yb + rg - T[2]) * v]); } g.push(row); }
    const fo = o.folds || 3, mf = (u, v) => { const q = typeof o.m === 'function' ? o.m(u, v) : o.m; if (!q) return q; const w2 = Math.cos((u * 2 - 1) * PI * fo + 0.5 * Math.sin(v * 3 - wa0)), e = v < 0.1 ? 0 : w2 < -0.55 ? -0.29 : w2 < -0.1 ? -0.15 : w2 > 0.86 && v > 0.2 ? 0.14 : 0; return q.length ? [q[0], q[1] + e] : [q, e]; }, wa0 = J.beat * PI / 2;
    R.layer('cape').on(0, o.t || 0); R.cloth(g, mf); R.off(); const hem = g[rows]; if (o.trim) { cord(R, hem.map((p) => plus(p, [0, 0, 0.8])), 1.2 * b, o.trim, 0.04); } if (o.fur) { const pts = []; for (let i = 0; i <= n; i++) pts.push(hem[i]); fur(R, pts.map((p) => plus(p, [0.5, 0, 2])), (i) => [-0.6, 0, -4.4 - jag(i, 7) * 2.6], 2.2 * b, o.fur, 0); } return g; }
  // a mantle of fur round the shoulders, in ranks of tufts
  function mantle(R, J, m, o = {}) { const { b, C } = J, k = o.k || 1; R.layer('mantle'); const put = (n, rf, rz, y, l, off, dn) => { const pts = [], D = []; for (let i = 0; i < n; i++) { const a = (i + off) / n * PI * 2, c = Math.cos(a), s = Math.sin(a), p = C.at(c * rf * b - 1, s * rz * b * k, y - Math.max(0, c) * dn); if (R.see(c, s) < -0.55) continue; pts.push(p); D.push(C.on(c * l * 0.6, s * l * 0.75, -l * 0.82)); } fur(R, pts, (i) => D[i], 3.7 * b, m, o.t || 0, 0.9); }; put(20, 11, 17.4, 10.4, 11.5, 0.5, 3.4); put(18, 8.6, 13, 14, 10, 0, 4); put(12, 6, 8, 16.4, 8, 0.5, 4); }
  // a shard of ice from a to its point b, cut in three planes: one in the light, one toward you, one in shadow
  function shard(R, a, b, r, m, t = 0) { const d = R.dir(plus(b, a, -1)), s = -0.5 * d[1] + 0.66 * d[0] > 0 ? 1 : -1, c = mix(a, b, 0.36), f = (q, u) => (u * s > 0.3 ? [m, 0.3] : u * s > -0.25 ? [m, 0.06] : [m, -0.16]); R.limb(a, c, r * 0.72, r, f, t); R.limb(c, b, r, 0.1, (q, u) => (q > 0.72 ? [m, 0.42] : f(q, u)), t); return R; }
  // the plane a blade shows itself in: n, across the shaft wd, the way it cuts; always turned broadside to you
  // (edge: 1 for an axe in its right hand, -1 in its left: its edge leads the blow, js/eight.js edgeSide)
  const broad = (R, wd, fw = [1, 0, -0.7], edge = 0) => { const e = unit([R.V.s, R.V.c, 0.2]), q = unit(plus(e, wd, -dot3(e, wd))); let n = unit(cross(wd, q)); if (edge) { const { c, s } = R.V, at = (v) => [v[0] * c - v[1] * s, (v[0] * s + v[1] * c) * G.Eight.TILT - v[2]], a = at(wd), b = at(n); return { n: (a[0] * b[1] - a[1] * b[0]) * G.Eight.edgeSide(wd, R.V, edge) < 0 ? sc(n, -1) : n, q }; } const d = dot3(n, fw); if (Math.abs(d) > 0.12 ? d < 0 : R.dir(n)[0] < 0) n = sc(n, -1); return { n, q }; };
  // tufts of fur: along pts, hanging by dir (a point's index -> a vector); two ranks
  const fur = (R, pts, dir, r, m, t = 0, kk = 0.7) => { R.on(kk, t); pts.forEach((p, i) => { const d = dir(i, p); R.cone(p, plus(p, d), r * (0.85 + jag(i) * 0.4), m, (jag(i, 11) - 0.5) * 0.16); }); return R.off(); };
  // a cap of plate over a joint: a dome cut off below `cut` with a rim
  const dome = (R, F, p, r, m, rim, cut = -0.2, t = 0) => { R.on(0, t); R.lift = 2.6; ELL(R, F, p, r, (x, z, y) => (y < cut ? 0 : y < cut + 0.24 ? [rim || m, 0.05] : m)); R.off(); R.lift = 0; return R; };
  const thorn = (R, a, b, r, m, t = 0) => { R.on(0, t); R.cone(a, b, r, m); return R.off(); };
  const stud = (R, p, r, m, t = 0) => { R.on(0, t); R.ball(p, r, m); return R.off(); };
  // the frame of a shoulder: ahead, out to its side, up; leaning with the arm
  const shoulderF = (J, d) => { const s = d > 0 ? J.shR : J.shL, e = d > 0 ? J.elR : J.elL, ub = unit(plus(e, s, -1)), up = unit(plus(sc(ub, -0.45), J.C.y, 0.8)), z = unit(plus(sc(J.C.z, d), up, -dot3(sc(J.C.z, d), up))), f = cross(z, up), k = dot3(f, J.C.f) < 0 ? -1 : 1, F = { o: s, f: sc(f, k), z, y: up }; F.at = (a, c, e2) => [0, 1, 2].map((i) => s[i] + F.f[i] * a + z[i] * c + up[i] * e2); return F; };

  // a strap over the right shoulder to the left hip, front and back, lying on the body
  function strap(R, J, m, w = 3.4, o = {}) { const { b } = J, half = (a0, a1) => { const L = [], D = []; for (let i = 0; i <= 10; i++) { const t = i / 10, a = a0 + (a1 - a0) * t, h = 1.46 - 1.18 * t; L.push(girth(J, a, h, 13.4 * b, 17 * b)); D.push(girth(J, a, h - 0.075, 13.4 * b, 17 * b)); } R.line(L, w * R.S / 0.62, m, 0.04, { tol: 8 }); R.line(D, 1, 0, -0.24, { tol: 8 }); return L; }; R.layer('torso'); const F = half(0.62, -1.15), K = half(PI - 0.62, PI + 1.15); if (o.stud) for (const L of [F, K]) for (const i of [2, 4, 6, 8]) R.px(L[i], -0.5, -0.5, 1, 1, o.stud, 0.85, 8); }
  // the skull of something it ate, hung on a belt: at p, facing out by a
  const trophy = (R, p, a, k = 1) => { const F = frame(p, a, 0.1); R.on(0.7, 0.05); R.lift = 3.4; ELL(R, F, [0, 0, 1.2 * k], [3 * k, 4 * k, 3.8 * k], BONE); ELL(R, F, [0.6 * k, 0, -2.6 * k], [2.4 * k, 2.7 * k, 2.2 * k], BONE); R.off(); R.lift = 0; for (const d of [-1, 1]) R.px(F.at(2.6 * k, d * 1.7 * k, 0.9 * k), k > 1.2 ? -1 : -0.5, -0.5, k > 1.2 ? 2 : 1, k > 1.2 ? 2 : 1, BONE, 0.02, 7); };
  const F2 = (R, F, p, r, b, m, t) => R.ell(F.at(p[0] * b, p[1] * b, p[2] * b), sc(F.f, r[0] * b), sc(F.z, r[1] * b), sc(F.y, r[2] * b), m, t);
  const ringOf = (n, at) => { const o = []; for (let i = 0; i <= n; i++) o.push(at(i / n * PI * 2)); return o; };

  // ---------- the Cyclops: a hunched mountain of muscle; hide and rope, then bone, then bronze ----------
  function cyclopsHead(R, J) { const { H: h, hr: r, F, T, open } = J, m = TAN, e = (p, q, mm, t) => ELL(R, h, sc(p, r), sc(q, r), mm, t); R.layer('head');
    for (const d of [-1, 1]) { R.on(0.8, d < 0 ? -0.05 : 0); R.limb(F(-0.12, d * 0.8, 0.02), F(-0.5, d * 1.36, 0.4), 0.3 * r, 0.05 * r, (t, u) => (u * d > 0.05 ? m : [m, -0.12])); R.off(); if (T >= 2) stud(R, F(-0.2, d * 1.04, -0.14), 0.17 * r, T >= 3 ? BRONZE : BONE, 0.05); }
    R.on(2); e([-0.18, 0, 0.2], [0.94, 0.88, 0.84], m); e([0.28, 0, -0.5], [0.7, 0.76, 0.44], m); for (const d of [-1, 1]) e([0.42, d * 0.54, -0.26], [0.42, 0.34, 0.32], m); R.off();
    R.on(0.9, 0.01, 1); e([0.7, 0, -0.76 - 0.12 * open], [0.36, 0.62, 0.26], m); R.off(); // the heavy jaw, thrust out
    if (open > 0.3) { R.on(0, 0, 1); e([0.76, 0, -0.48], [0.28, 0.48, 0.06 + 0.13 * open], MAW, -0.08); R.off(); } else R.line([F(0.66, -0.6, -0.54), F(1.0, -0.32, -0.52), F(1.08, 0, -0.5), F(1.0, 0.32, -0.52), F(0.66, 0.6, -0.54)], 1, m, 0.02, { set: 1 });
    { const c = J.I ? [0.04 + 0.2 * J.I.look, -0.06 - 0.05 * J.I.late(0.3)] : [0.04, -0.06], lid = J.shut ? 1 : J.I && Math.abs(J.I.t - 0.58) < 0.07 ? 0.1 : 9; R.on(0, 0.12); R.ell(F(0.54, 0, 0.1), sc(h.f, 0.56 * r), sc(h.z, 0.56 * r), sc(h.y, 0.46 * r), (a, z, y) => { if (y > (lid === 1 ? -0.5 : lid) ) return [m, y < (lid === 1 ? -0.3 : 0.3) ? -0.42 : -0.12]; const dz = z - c[0], dy = y - c[1], q = a > 0 ? dz * dz + dy * dy * 0.8 : 9; return q < 0.29 ? [AMBER, q < 0.12 ? 0.74 : q < 0.2 ? 0.56 : 0.36] : y < -0.6 ? [RED, 0.3] : EYEW; }); R.off(); if (!J.shut) { // (the pupil and the light in it: one stamp of whole pixels; cut from the ball itself it was a dot, a slit or an L, another in every picture)
      const a = Math.sqrt(Math.max(0.1, 1 - c[0] * c[0] - c[1] * c[1])), q = F(0.54 + 0.56 * a, 0.56 * c[0], 0.1 + 0.46 * c[1]), g = R.pt(q), w = R.V.n === 's' ? 3 : 2, hi = lid < 1 ? 1 : 0, y = Math.floor(g[1] - 0.5) - g[1] + 0.01; let x = Math.floor(g[0] - (w - 1) / 2) - g[0] + 0.01; for (let n = 0; n < 3 && !R.holds(q, x + w - 1, y); n++) x--; R.px(q, x, y + hi, w, 3 - hi, PUPIL, 0.2, 14); if (!hi) R.px(q, x, y, 1, 1, EYEW, 1, 14); } } // one great wet eye
    R.on(1.4, 0.02); e([0.64, 0, 0.56], [0.46, 0.74, 0.2], m); for (const d of [-1, 1]) e([0.46, d * 0.56, 0.44], [0.44, 0.36, 0.26], m, d > 0 ? 0 : 0); R.off(); R.line([F(1.06, -0.1, 0.62), F(1.04, 0.06, 0.8)], 1, 0, -0.16, { tol: 7 }); // the brow
    R.on(1, 0.03); e([0.98, 0, -0.3], [0.28, 0.27, 0.17], m); R.off(); for (const d of [-1, 1]) R.px(F(1.22, d * 0.14, -0.38), -0.5, 0, 1, 1, m, 0.05, 6);
    for (const d of [-1, 1]) { R.on(0, 0.06); R.limb(F(0.9, d * 0.44, -0.72 - 0.1 * open), F(1.0, d * 0.54, -0.2 - 0.1 * open), 0.14 * r, 0.04 * r, BONE); R.off(); }
    R.layer('mane').on(0.8); for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.4, w = Math.sin(J.beat * PI / 2 + i) * 0.06; R.limb(F(-0.64, a * 0.16, 1.14), F(-1.12 - jag(i) * 0.2, a * 0.8 + w, 0.62 - jag(i, 3) * 0.7), 0.16 * r, 0.05 * r, HAIRK, jag(i, 9) * 0.18); } R.limb(F(-0.42, 0, 0.92), F(-0.64, 0, 1.24), 0.22 * r, 0.18 * r, HAIRK); R.off(); R.on(0); R.limb(F(-0.44, 0, 0.98), F(-0.56, 0, 1.12), 0.25 * r, 0.24 * r, T >= 3 ? BRONZE : T === 2 ? BONE : ROPE); R.off(); R.layer('head'); // a knot of black hair
    if (T >= 2) for (const d of [-1, 1]) { R.line([F(0.66, d * 0.66, -0.2), F(0.42, d * 0.86, -0.46)], 2, RED, 0.04); R.line([F(0.4, d * 0.78, 0.66), F(-0.1, d * 0.86, 0.6)], 2, RED, 0.04); }
    if (T >= 3) { const at = (a, k, y) => F(-0.16 + Math.cos(a) * 0.95 * k, Math.sin(a) * 0.9 * k, y); R.layer('hat').on(0); const pts = ringOf(18, (a) => at(a, 1, 0.72)); for (let i = 0; i < 18; i++) R.limb(pts[i], pts[i + 1], 0.13 * r, 0.13 * r, BRONZE); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; R.limb(at(a, 1, 0.76), at(a, 1.2, i ? 1.2 : 1.42), 0.17 * r, 0.03 * r, BRONZE, 0.06); } R.off(); R.on(0, 0, 1); R.ball(at(0, 1.12, 0.74), 0.13 * r, RED, 0.2); R.off(); R.layer('head'); } }
  function cyclopsGear(R, J, Q) { const { b, T, C } = J, met = T >= 3;
    if (T >= 2) strap(R, J, met ? DARKL : LEATHER, 3.6, { stud: met ? BRONZE : BONE });
    skirt(R, J, { m: OCHRE, len: 21, rag: 0.34, folds: 9, front: 0.3 }); fur(R, J.hem.map((p) => plus(p, [0, 0, 1.6])), (i) => [0, 0, -3.4 - jag(i) * 2], 1.5 * b, met ? RUST : OCHRE, -0.12);
    if (met) strips(R, J, { at: [-1.0, -0.36, 0.36, 1.0, 1.9, 2.75, 3.5, 4.35], m: LEATHER, tip: BRONZE, stud: BRONZE }); // bronze-shod strips over the hide
    belt(R, J, 2, T >= 2 ? LEATHER : ROPE); if (T === 1) { belt(R, J, 1.5, ROPE, -0.04, 0.1); const k = waist(J, 0.5, 2.6 * b); cord(R, [k, plus(k, [2.4, 0.6, -5]), plus(k, [3.4, 1.6, -12])], 1.4 * b, ROPE, 0.02); cord(R, [k, plus(k, [2, 2.4, -4]), plus(k, [3, 4, -9])], 1.3 * b, ROPE, -0.04); }
    const bk = waist(J, 0, 2.6 * b); if (T === 2) trophy(R, bk, 0, 1.25 * b); if (met) { R.on(0, 0.02); R.lift = 4; ELL(R, frame(bk, 0, 0), [0, 0, 0], [2.6, 6.4, 6.4], (x, z, y) => (z * z + y * y > 0.56 ? [BRONZE, 0.1] : [BRONZE, -0.14])); R.ball(plus(bk, [2.2, 0, 0]), 2.4, RED, 0.16); R.off(); R.lift = 0; for (const a of [0.8, -0.8]) trophy(R, drop(J, a, 0.34, -14, 0.1, 2.4 * b), a, 1.05 * b); }
    if (T >= 2) { const nk = []; for (let i = 0; i <= 8; i++) { const a = (i / 8 - 0.5) * 2.3; nk.push(C.at(Math.cos(a) * 14 * b, Math.sin(a) * 13 * b, 12.5 - Math.cos(a) * 8)); } R.layer('torso').on(0, 0.03); for (let i = 1; i < 8; i++) R.cone(nk[i], plus(plus(nk[i], C.y, -6 - (i % 2) * 2.4), C.f, 1), 2 * b, BONE); R.off(); } // a necklace of teeth
    for (const q of Q) { const { e, h, d, k } = q; R.layer(d > 0 ? 'armN' : 'armF');
      if (T === 1) { for (let i = 0; i < 3; i++) cuff(R, e, h, 0.58 + i * 0.13, 0.65 + i * 0.13, 5.7 * k, 5.4 * k, ROPE, -0.02 * i); continue; }
      cuff(R, e, h, 0.42, 0.9, 7.1 * k, 5.6 * k, met ? (t) => (t < 0.16 || t > 0.84 ? [BRONZE, 0.1] : [BRONZE, -0.03]) : (t) => (((t * 6) | 0) % 2 ? LEATHER : [LEATHER, -0.12]));
      if (!met) { R.on(0, 0.05); for (let i = 0; i < 3; i++) { const o = unit(plus([0.3, d, 0.3], q.fb, -dot3([0.3, d, 0.3], q.fb))), p = plus(mix(e, h, 0.48 + i * 0.17), o, 5.4 * k); R.cone(p, plus(p, o, 4.6 * b), 1.7 * b, BONE); } R.off(); } }
    if (T === 2) { const F = shoulderF(J, 1); R.layer('armN').on(1, 0.02); F2(R, F, [-0.6, 1.4, 3.6], [9.4, 7.6, 7], b, BONE); F2(R, F, [7.6, 2.4, 0.4], [5.6, 4.8, 4.2], b, BONE); R.off(); for (const [f, z] of [[4, 8], [7.4, 6.6]]) R.px(F.at(f * b, z * b, 3 * b), -1, -1, 2, 2, BONE, 0.02, 9); R.px(F.at(12 * b, 5 * b, 1 * b), 0, 0, 1, 1, BONE, 0.05, 9); R.on(0.5, 0.02); for (const f of [-4.4, 2.6]) { R.limb(F.at(f * b, 4.4 * b, 8 * b), F.at((f - 2) * b, 9.6 * b, 12.4 * b), 2.6 * b, 2.1 * b, BONE, -0.06); R.cone(F.at((f - 2) * b, 9.6 * b, 12.4 * b), F.at((f - 1) * b, 10.4 * b, 19.6 * b), 2.1 * b, BONE); } R.off(); } // the horned skull of a beast on his shoulder
    if (met) for (const d of [-1, 1]) { const F = shoulderF(J, d); R.layer(d > 0 ? 'armN' : 'armF'); dome(R, F, [0, 2 * b, -1.6 * b], [10.4 * b, 9 * b, 7.6 * b], BRONZE, BRONZE, 0.04, -0.08); dome(R, F, [0, 1.2 * b, 2.6 * b], [10.4 * b, 9.2 * b, 7.4 * b], BRONZE, BRONZE, 0.02); R.on(0, 0.03); for (const f of d > 0 ? [-6, 0, 6] : [-4, 4]) R.cone(F.at(f * b, 4.4 * b, 7.6 * b), F.at(f * 1.5 * b, 9.6 * b, 16 * b), 2.5 * b, BONE); R.off(); } }
  function cyclopsShin(R, J, L) { const { b, T } = J; if (T === 1) return; const m = T === 2 ? LEATHER : BRONZE; cuff(R, L.e, L.h, T === 2 ? 0.4 : 0.16, 0.95, T === 2 ? 7 * b : 7.4 * b, 5.6 * b, T === 2 ? (t) => (((t * 5) | 0) % 2 ? m : [m, -0.12]) : (t) => (t < 0.1 || t > 0.88 ? [m, 0.1] : [m, -0.02])); if (T >= 3) { R.on(0, 0.04); R.ell(plus(L.e, L.bend, 3.4 * b), sc(L.bend, 3.4 * b), sc(L.sd, 5 * b), sc(L.ub, 5.2 * b), BRONZE); R.off(); } }
  // what he has on his knuckles: two bone spikes, then a bronze gauntlet under them
  function knuckles(R, J, q, G) { const { T } = J, { k, at } = G; if (T === 1) return; R.layer(q.d > 0 ? 'armN' : 'armF'); if (T >= 3) { R.on(1.2, 0.02); for (const a of [-1.6, 1]) R.limb(at(a, -2.4, 1.6), at(a, 2.4, 1.6), 3 * k, 3 * k, BRONZE); R.off(); } R.on(0, 0.04); for (const z of [-2.6, 2.6]) R.cone(at(2.4, z, 2.2), at(5, z * 1.1, 4.6), 1.6 * k, BONE, 0.06); R.off(); } // (two short ones: a row of them looked like teeth)

  const GLOWI = mat(['#0a5a9a', '#1890d0', '#48c8f4', '#7ce8ff', '#b4f8ff', '#e8ffff', '#ffffff'], { em: 1, top: 1 });
  const RIME = mat(['#0e1628', '#1a2844', '#294066', '#3e5e8a', '#5f84ae', '#97bcd8', '#ecfaff'], { metal: 1 });
  // loose sparks, breath, flakes: single pixels over the finished picture. list: [point, colour, how strong]
  const motes = (R, list) => { for (const [p, col, k] of list) { const q = R.pt(p); R.post.push([Math.floor(q[0]), Math.floor(q[1]), col, k, k]); } };
  // ---------- the Frost Giant: a jarl of the ice, braided and bearded; fur, then rimed iron, then ice itself ----------
  // eyes in a face: a dark hollow each side of the nose with the light of the eye in it, in whole pixels. o: { f, z, y, m, hot, w }
  const EYEP = mat(['#8aa8c8', '#b8d0e4', '#dcecf6', '#f4fafe', '#ffffff', '#ffffff', '#ffffff'], { em: 1, top: 1 }), EYEF = mat(['#c0300c', '#ee5a14', '#ff8a22', '#ffb63c', '#ffd860', '#fff0a0', '#fffbe0'], { em: 1, top: 1 }), SHUT = mat(['#0a0608', '#0c080c', '#140c10', '#1c1216', '#241a1e', '#241a1e', '#241a1e'], { em: 1, top: 1 });
  // The eye: [light .. light, pupil], the pupil toward the nose, under a dark lid. Both parts hang on ONE rounded pixel and the eye is laid down last of all, over brow and nose (they used to be rounded each for itself and the brow, drawn after
  // them, cut in: from picture to picture the pupil stood before the eye, behind it, or was gone. User, 1 Jan: "Ensure all unit's pupils don't disappear during animations ... I'm seeing it on the goblin king now")
  // o.far: how far round the other eye has to look at us to be drawn, then whole; o.sock: a dark pixel behind it too
  function eyes(R, J, o) { const S = R.S * J.hr, front = R.V.n === 's', w = o.w || (S > 7 ? 3 : 2); J.EY = []; for (const d of [-1, 1]) { const vf = J.H.f, vz = J.H.z, see = R.see(vf[0] * o.f + vz[0] * d * o.z, vf[1] * o.f + vz[1] * d * o.z), far = !front && d < 0; if (see < (far ? (o.far == null ? 0.34 : o.far) : 0.04)) continue;
    const p = J.F(o.f, d * o.z, o.y), q = R.pt(p), left = front && d < 0, x = Math.floor(q[0] - (left ? 0.5 : 1)) - q[0], y = Math.floor(q[1]) - q[1] + 0.01, x0 = left ? x - 1 : x; const sk = o.sock && !front ? 1 : 0; if (!far) R.px(p, x0 + 0.01 - sk, y - 1, w + sk, 2, SHUT, 0.3, 7); J.EY.push({ sk, p, x0: x0 + 0.01, x: x + 0.01, y, w, m: o.m, hot: o.hot || 0.8, see, far }); } }
  function eyesLast(R, J) { R.layer('head'); for (const e of J.EY) { const t = e.far ? 12 : e.see > 0.3 ? 40 : 7; if (e.far) { let n = 0; while (n < 3 && !R.holds(e.p, e.x0 + e.w - 1, e.y)) { e.x0--; e.x--; n++; } if (n > 2) continue; /* (past the edge of his face: a little in, or not at all) */ R.px(e.p, e.x0, e.y - 1, e.w, 1, SHUT, 0.3, 7); } R.px(e.p, e.x0 - e.sk, e.y, e.w + e.sk, 1, SHUT, 0.3, t); if (!J.shut) R.px(e.p, e.x, e.y, e.w - 1, 1, e.m, e.hot, t); } }
  function frostHead(R, J) { const { H: h, hr: r, F, T, open } = J, m = BLUE, e = (p, q, mm, t) => ELL(R, h, sc(p, r), sc(q, r), mm, t), B = FROSTH, wv = Math.sin(J.beat * PI / 2) * 0.05; R.layer('head');
    R.on(0.8, -0.03); e([-0.42, 0, -0.35], [0.7, 0.86, 1.1], B); for (let i = 0; i < 7; i++) { const z = (i - 3) * 0.27; R.limb(F(-0.7, z, -0.5), F(-0.86 - (i % 2) * 0.1, z * 1.25 + wv, -1.6 - (i % 3) * 0.14), 0.22 * r, 0.1 * r, B, (i % 2) * -0.14); } R.off(); // hair down his neck
    R.on(1.6); e([-0.04, 0, 0.14], [0.88, 0.8, 0.86], m); e([0.36, 0, -0.42], [0.58, 0.64, 0.46], m); for (const d of [-1, 1]) e([0.5, d * 0.46, -0.08], [0.32, 0.26, 0.22], m, 0.02); R.off(); for (const d of [-1, 1]) { R.on(0.5, -0.02); R.limb(F(0.02, d * 0.8, 0.06), F(-0.14, d * 1.02, 0.26), 0.2 * r, 0.1 * r, m); R.off(); }
    R.on(0.9, 0.04, 1); R.limb(F(0.78, 0, 0.24), F(1.08, 0, -0.16), 0.13 * r, 0.21 * r, m); R.off();
    R.on(0.6, 0.04); for (const d of [-1, 1]) R.limb(F(0.9, d * 0.12, 0.26), F(0.72, d * 0.68, 0.4), 0.13 * r, 0.11 * r, B); R.off(); eyes(R, J, { f: 0.86, z: 0.37, y: 0.06, m: T >= 3 ? GLOWI : EYEP, hot: 0.9 }); // brows of rime, and the light of his eyes under them
    // the beard: a great wedge, a moustache over it, and braids weighed with beads of ice
    R.layer('beard').on(1.1, 0.1); e([0.56, 0, -0.8], [0.56, 0.78, 0.52], B); for (let i = 0; i < 5; i++) { const z = (i - 2) * 0.3; R.limb(F(0.86 - Math.abs(z) * 0.5, z, -0.72), F(0.96 - Math.abs(z) * 0.4, z * 0.66 + wv, -1.86 - (2 - Math.abs(i - 2)) * 0.2), 0.25 * r, 0.09 * r, B, i % 2 ? -0.13 : 0.04); } R.off();
    if (open > 0.3) { R.on(0, 0); e([1.0, 0, -0.56], [0.14, 0.26, 0.05 + 0.14 * open], MAW, -0.1); R.off(); } R.on(0.5, 0.16); for (const d of [-1, 1]) { R.limb(F(1.1, d * 0.05, -0.34), F(0.88, d * 0.62, -0.62), 0.18 * r, 0.14 * r, B); R.limb(F(0.88, d * 0.62, -0.62), F(0.8, d * 0.78, -1.06), 0.14 * r, 0.04 * r, B); } R.off();
    const braid = (a, b2, n, w) => { R.on(0.2, 0.12); for (let i = 0; i < n; i++) { const p = mix(a, b2, i / (n - 1)); R.ell(plus(p, h.z, (i % 2 ? 0.05 : -0.05) * r), sc(h.f, w * r), sc(h.z, w * 1.15 * r), sc(h.y, w * 0.95 * r), B, i % 2 ? -0.1 : 0.03); } R.off(); R.on(0); const q = mix(a, b2, 0.62); R.ball(q, w * 1.3 * r, T === 1 ? LEATHER : T === 2 ? STEEL : ICE, 0.05); R.off(); R.on(0); shard(R, b2, plus(b2, h.y, -0.5 * r), w * 0.8 * r, ICE, 0.1); R.off(); };
    braid(F(1.16, 0, -1.3), F(1.66 + wv, wv, -2.75), 7, 0.2); for (const d of [-1, 1]) braid(F(0.36, d * 0.86, -0.5), F(0.66 + wv, d * 1.06, -2.0), 6, 0.15);
    // T1 a brow band and a wolf's fur cap; T2 a horned helm; T3 the horns and a crown of ice
    if (T === 1) { R.layer('hat').on(0.9, 0.1); e([-0.16, 0, 0.42], [0.86, 0.88, 0.66], (x, z, y) => (y > -0.5 && x < 0.6 + y * 0.3 ? B : 0)); for (const d of [-1, 1]) for (let i = 0; i < 3; i++) R.limb(F(0.36 - i * 0.3, d * 0.3, 0.96), F(0.1 - i * 0.32, d * 0.92, 0.3), 0.2 * r, 0.14 * r, B, i % 2 ? -0.1 : 0.04); R.off(); cord(R, ringOf(16, (a) => F(-0.06 + Math.cos(a) * 0.94, Math.sin(a) * 0.92, 0.46)), 0.1 * r, LEATHER, 0.04); stud(R, F(0.92, 0, 0.5), 0.17 * r, ICE, 0.1); }
    else { R.layer('hat').on(0); e([-0.08, 0, 0.36], [0.98, 0.92, 0.84], (x, z, y) => (y < 0.12 ? 0 : y < 0.3 ? [STEEL, 0.08] : Math.abs(z) < 0.12 ? [STEEL, 0.08] : STEEL)); R.off(); if (R.V.s > -0.2 && T === 2) { R.on(0, 0.04); R.limb(F(0.9, 0, 0.5), F(1.12, 0, -0.08), 0.1 * r, 0.12 * r, STEEL); R.off(); } for (const a of [-1.3, -0.65, 0.65, 1.3, 2.2, 4.1]) R.px(F(-0.08 + Math.cos(a) * 0.97, Math.sin(a) * 0.91, 0.46), -0.5, -0.5, 1, 1, STEEL, 0.95, 4);
      for (const d of [-1, 1]) { R.on(0.6, d < 0 ? -0.04 : 0); const q = [[-0.05, 0.8, 0.62], [-0.05, 1.32, 0.74], [0.02, 1.66, 1.12], [0.12, 1.72, 1.66], [0.22, 1.56, 2.14]], w = [0.27, 0.25, 0.2, 0.13, 0.03]; for (let i = 0; i < 4; i++) R.limb(F(q[i][0], d * q[i][1], q[i][2]), F(q[i + 1][0], d * q[i + 1][1], q[i + 1][2]), w[i] * r, w[i + 1] * r, BONE, i * 0.03 - 0.06); R.off(); R.on(0); R.limb(F(-0.05, d * 0.86, 0.62), F(-0.05, d * 1.02, 0.66), 0.31 * r, 0.3 * r, STEEL); R.off(); }
      if (T >= 3) { R.on(0); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.72, c = Math.cos(a), s = Math.sin(a), l = [0.5, 0.86, 1.3, 0.86, 0.5][i]; shard(R, F(-0.12 + c * 0.6, s * 0.66, 0.9), F(-0.16 + c * 0.7, s * 0.96, 1.06 + l), 0.25 * r, ICE, 0.04); } R.off(); } }
    if (R.see(1, 0) > -0.3) { const L = [], t = (J.beat / 2) % 1; for (let i = 0; i < 5 + T; i++) { const u = (i / 7 + t) % 1, a = jag(i, 45) * 6.28, w = 0.1 + u * 0.34; L.push([F(1.25 + u * 1.1, Math.cos(a) * w, -0.5 + u * 0.3 + Math.sin(a) * w), [226, 242, 255], 0.62 * (1 - u) + 0.1]); } motes(R, L); } // his breath smokes in the cold
    R.layer('head'); }
  function frostAxe(R, J) { const { T, b } = J, h = J.gripR, d = J.wd, k = 1.28 * R.K(plus(h, d, 34)), L = T >= 3 ? 40 : T === 2 ? 38 : 36, at = (l, w, q0 = 0) => plus(plus(plus(h, d, l), B.n, w * k), B.q, q0), B = broad(R, d, null, 1), wood = T === 1; R.layer('weaponN'); cuff(R, plus(h, d, -20), plus(h, d, L + 3), 0, 1, 2 * b, 2 * b, wood ? LEATHER : (t) => (t < 0.36 && ((t * 26) | 0) % 2 ? DARKL : t > 0.36 && t < 0.4 ? [STEEL, 0.1] : IRON)); stud(R, plus(h, d, -20), 2.6 * b, wood ? BONE : STEEL);
    const F0 = [0, 0, 1], blade = (s, z) => { const P = (l, w) => at(L + l * z, w * s), X = [P(-5, 1), P(-9, 8), P(-13.6, 12.4), P(-6.4, 16.6), P(1.4, 17.4), P(8.6, 14.6), P(6.4, 7), P(4, 1)], Y = [P(-3, 2), P(-6, 8.4), P(-8, 11), P(-4.6, 12.8), P(0.6, 13.4), P(5, 11.6), P(3.6, 7), P(2, 2)], c = P(-1.6, 7.6); R.on(0, 0); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; if (i < 7) R.quad(X[i], X[j], Y[j], Y[i], ICE, i < 2 ? 0.02 : i < 5 ? 0.42 : 0.24, F0); R.tri(Y[i], Y[j], c, ICE, i < 2 ? -0.24 : i < 4 ? -0.1 : 0.06, F0); } R.off(); };
    blade(1, 1); if (T >= 3) blade(-1, 1); else { R.on(0); shard(R, at(L - 1, -1), at(L - 3, T === 2 ? -10 : -6), 3 * k, ICE); R.off(); }
    if (wood) cuff(R, plus(h, d, L - 6), plus(h, d, L + 3), 0, 1, 3 * b, 3 * b, (t) => (((t * 5) | 0) % 2 ? ROPE : [ROPE, -0.16])); else { cuff(R, plus(h, d, L - 6), plus(h, d, L + 4), 0, 1, 3.3 * b, 3.3 * b, (t) => (t < 0.2 || t > 0.8 ? [STEEL, 0.12] : STEEL)); R.on(0); shard(R, plus(h, d, L + 4), plus(h, d, L + (T >= 3 ? 16 : 11)), 2.8 * k, ICE, 0.05); R.off(); if (T >= 3) stud(R, plus(plus(h, d, L - 1), B.q, 3 * b), 2.2 * b, ICE, 0.2); } }
  function frostGear(R, J, Q) { const { b, T, C } = J, ice = T >= 3, ST = ice ? RIME : STEEL, H1 = T === 1 ? FURB : T === 2 ? FURG : FURW;
    if (T >= 2) cloak(R, J, { m: H1, y: 11, wide: 22, folds: 2.5, fur: H1, t: -0.06 });
    if (ice) { cuirass(R, J, { m: ST, abs: 1, rim: ICE }); const p = C.at(15 * b, 0, 1.5); R.on(0); shard(R, plus(p, C.y, -5), plus(p, C.y, 6), 3.2, ICE, 0.12); R.off(); } else strap(R, J, LEATHER, 3.6, { stud: T === 2 ? ST : BONE });
    skirt(R, J, { m: T === 1 ? DARKL : LEATHER, len: 20, rag: 0.12, folds: 8, front: 0.12 }); fur(R, J.hem.map((p) => plus(p, [0, 0, 2])), (i) => [0, 0, -4.6 - jag(i) * 2], 1.9 * b, H1, 0);
    if (T >= 2) strips(R, J, { at: T === 2 ? [0, 0.75, -0.75, 1.5, -1.5] : [0, 0.55, -0.55, 1.15, -1.15, 1.75, -1.75], m: T === 2 ? DARKL : ST, tip: ST, stud: ST, studs: ice ? [0.2] : [0.3, 0.7], w: 3.1, len: 13 });
    belt(R, J, 2, T === 1 ? ROPE : LEATHER); const bk = waist(J, 0, 2.6 * b); if (T === 1) trophy(R, bk, 0, 1.05 * b); else { R.on(0, 0.02); R.lift = 4; ELL(R, frame(bk, 0, 0), [0, 0, 0], [2.4, 5.6, 5], (x, z, y) => (z * z + y * y > 0.5 ? [ST, 0.12] : ice ? [ICE, 0.05] : [ST, -0.12])); R.off(); R.lift = 0; }
    mantle(R, J, H1, { t: T === 1 ? 0.02 : ice ? -0.16 : 0 });
    for (const q of Q) { const { e, h, d, k } = q; R.layer(d > 0 ? 'armN' : 'armF'); if (T === 1) { cuff(R, e, h, 0.5, 0.9, 6.4 * k, 5.4 * k, LEATHER); fur(R, ringOf(9, (a) => plus(plus(mix(e, h, 0.5), q.sd, Math.cos(a) * 5.4 * k), q.bend, Math.sin(a) * 5.4 * k)).slice(0, 9), () => sc(q.fb, 5), 2 * k, FURB, 0.05); } else { cuff(R, e, h, 0.4, 0.92, 7 * k, 5.6 * k, (t) => (t < 0.16 || t > 0.86 ? [ST, 0.12] : ST)); if (ice) { const o = unit(plus([-0.2, d, 0.5], q.fb, -dot3([-0.2, d, 0.5], q.fb))); R.on(0); for (let i = 0; i < 2; i++) { const p = plus(mix(e, h, 0.46 + i * 0.24), o, 5.4 * k); shard(R, p, plus(plus(p, o, 6 * b), q.fb, -3 * b), 1.8 * b, ICE); } R.off(); } } }
    for (const d of T === 1 ? [] : ice ? [-1, 1] : [1]) { const F = shoulderF(J, d); R.layer(d > 0 ? 'armN' : 'armF'); dome(R, F, [0, 2.4 * b, -2.4 * b], [10 * b, 8.8 * b, 7.4 * b], ST, ST, 0.04, -0.06); dome(R, F, [0, 1.6 * b, 1.6 * b], [10.2 * b, 9.2 * b, 7.6 * b], ST, ST, 0.04); if (ice) { R.on(0); for (const [f, z, l, w] of [[-4, 3, 13, 3], [1, 5, 18, 3.6], [5.4, 3.4, 11, 2.8]]) shard(R, F.at(f * b, z * b, 6 * b), F.at(f * 1.5 * b, (z + 5) * b, (6 + l) * b), w * b, ICE, 0.02); R.off(); } else { R.on(0, 0.02); for (const f of [-4.6, 4.6]) R.cone(F.at(f * b, 5 * b, 6 * b), F.at(f * 1.5 * b, 11 * b, 12 * b), 2.2 * b, ST); R.off(); } } }
  function frostShin(R, J, L) { const { b, T } = J, ST = T >= 3 ? RIME : STEEL, H1 = T === 1 ? FURB : T === 2 ? FURG : FURW; if (T >= 2) { cuff(R, L.e, L.h, 0.12, 0.8, 7.2 * b, 6 * b, (t) => (t < 0.12 ? [ST, 0.12] : ST)); R.on(0, 0.04); R.ell(plus(L.e, L.bend, 3.2 * b), sc(L.bend, 3.4 * b), sc(L.sd, 4.8 * b), sc(L.ub, 5 * b), ST); R.off(); } else cuff(R, L.e, L.h, 0.36, 0.9, 6.4 * b, 5.4 * b, (t) => (((t * 4) | 0) % 2 ? LEATHER : [LEATHER, -0.12]));
    fur(R, ringOf(10, (a) => plus(plus(mix(L.e, L.h, T === 1 ? 0.4 : 0.74), L.sd, Math.cos(a) * 5.4 * b), L.fx, Math.sin(a) * 5.4 * b)).slice(0, 10), () => sc(L.fb, 5.4), 2.2 * b, H1, 0.02); }

  // ---------- the Fire Giant: a smith of the deep, coal-dark with the fire showing through; an apron, then forge iron, then iron edged in gold ----------
  const FORGE = mat(['#0c0c12', '#191b22', '#292c36', '#3e4350', '#585f6e', '#8c96a6', '#e4ebf2'], { metal: 1 }), HOTSK = mat(['#2a0c0a', '#461410', '#641e14', '#842a16', '#a63c1a', '#c85a24', '#e88a3c']);
  const flick = (J, i) => Math.sin(i * 2.4 + J.beat * PI * (J.I ? 2 : 1)) * 0.55 + Math.sin(i * 1.3 + J.beat * PI / 2 * (J.I ? 3 : 1)) * 0.45; // (living flame: its tongues never stand still)
  // a crack in the skin with the fire showing through it: pts on the body
  const crack = (R, pts, o = {}) => { R.line(pts, o.w || 2.6, HOTSK, -0.02, { tol: o.tol || 6 }); R.line(pts, 1, EMBER, o.t || 0.62, { set: 1, tol: o.tol || 6 }); };
  function cracks(R, J, Q, LG) { const { b, T } = J; R.layer('torso'); const n = 5 + T * 2; for (let i = 0; i < n; i++) { let a = i * 2.39996 + 0.35, t = 0.62 + jag(i, 41) * 0.75; const pts = []; for (let k = 0; k < 5; k++) { pts.push(girth(J, a, t, 14 * b, 17.4 * b)); a += (jag(i * 7 + k, 13) - 0.5) * 0.36; t -= 0.05 + jag(i * 5 + k, 17) * 0.13; } crack(R, pts, { t: 0.5 + jag(i, 3) * 0.24 }); }
    for (const q of Q) { R.layer(q.d > 0 ? 'armN' : 'armF'); for (let i = 0; i < 3; i++) { const up = i < 2, o = up ? q.a : q.e, u = up ? q.ub : q.fb, L = up ? J.UL : J.FL, pts = []; let w = i * 2.2 + 0.6; for (let k = 0; k < 4; k++) { const s = 0.18 + i * 0.1 + k * 0.16, p = plus(o, u, L * s), r = 7 * q.k; pts.push(plus(plus(p, q.sd, Math.cos(w) * r), q.bend, Math.sin(w) * r)); w += (jag(i * 3 + k, 29) - 0.5) * 1.1; } crack(R, pts, { t: 0.5 + jag(i, 5) * 0.2 }); } }
    for (const l of LG) { R.layer(l.d > 0 ? 'legN' : 'legF'); for (let i = 0; i < 2; i++) { const pts = []; let w = 0.4 + i * 1.5; for (let k = 0; k < 4; k++) { const p = plus(l.e, l.fb, 3 + k * 3.6), r = 6 * b; pts.push(plus(plus(p, l.sd, Math.cos(w) * r), l.fx, Math.sin(w) * r)); w += (jag(i * 3 + k, 37) - 0.5) * 0.9; } crack(R, pts, { t: 0.52 }); } } }
  function fireHead(R, J) { const { H: h, hr: r, F, T, open } = J, m = COAL, e = (p, q, mm, t) => ELL(R, h, sc(p, r), sc(q, r), mm, t); const fl = (i) => flick(J, i);
    R.layer('mane'); { const L = [], n = 13, hi = T >= 3 ? 1.1 : T === 2 ? 1 : 0.92; for (let i = 0; i < n; i++) { const s = i / (n - 1), z = ((i * 5) % 7 - 3) / 3 * 0.74, f = 0.42 - s * 1.2, y = 0.82 - Math.max(0, s - 0.4) * 1.4 - Math.abs(z) * 0.22, len = (0.62 + jag(i, 8) * 0.62) * hi; L.push([F(f, z, y - 0.25), F(f - 0.24 - s * 0.35, z * 1.4 + fl(i) * 0.12, y + len * 0.5), F(f - 0.66 - s * 0.6 + fl(i + 3) * 0.16, z * 1.75 + fl(i) * 0.24, y + len * (1.16 - s * 0.4) + fl(i + 5) * 0.12), 0.27 * r]); } for (let i = 0; i < 5; i++) { const z = (i - 2) * 0.38; L.push([F(-0.72, z, 0.25), F(-1.15, z * 1.2 + fl(i) * 0.1, -0.2), F(-1.45, z * 1.5 + fl(i + 2) * 0.2, -0.7 - jag(i) * 0.5), 0.27 * r]); } R.fire(L, EMBER, -0.1, R.back ? 3 : 0); }
    R.layer('head').on(1.7); e([-0.06, 0, 0.16], [0.88, 0.84, 0.84], m); e([0.34, 0, -0.44], [0.62, 0.74, 0.46], m); for (const d of [-1, 1]) e([0.52, d * 0.48, -0.1], [0.32, 0.26, 0.2], m, 0.03); R.off(); for (const d of [-1, 1]) { R.on(0.5, -0.02); R.limb(F(0.0, d * 0.82, 0.04), F(-0.2, d * 1.04, 0.2), 0.2 * r, 0.1 * r, m); R.off(); }
    R.on(0.9, 0.05, 1); R.limb(F(0.82, 0, 0.2), F(1.06, 0, -0.16), 0.16 * r, 0.25 * r, m); R.off(); R.on(0.8, 0.02, 1); for (const d of [-1, 1]) R.limb(F(0.92, d * 0.14, 0.24), F(0.7, d * 0.7, 0.4), 0.18 * r, 0.14 * r, m); R.off();
    eyes(R, J, { f: 0.88, z: 0.37, y: 0.07, m: EYEF, hot: 0.95 }); if (T < 2) { crack(R, [F(0.3, 0.55, 0.9), F(0.62, 0.42, 0.66), F(0.8, 0.5, 0.42)], { w: 1.4 }); crack(R, [F(0.72, -0.62, -0.02), F(0.6, -0.7, -0.24)], { w: 1.2 }); }
    // the beard: fire that pours off his jaw and licks up again at the ends
    { R.layer('beard'); const L = []; for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.8, c = Math.cos(a), s = Math.sin(a), l = 0.95 + jag(i, 15) * 0.55 + c * 0.5, o = fl(i + 7) * 0.16; L.push([F(0.4 + c * 0.42, s * 0.7, -0.36 - c * 0.12), F(0.6 + c * 0.46, s * 0.92 + o * 0.5, -0.5 - l * 0.8), F(0.56 + c * 0.66, s * 1.24 + o, -0.36 - l), 0.27 * r]); } for (const d of [-1, 1]) L.push([F(1.04, d * 0.06, -0.32), F(0.98, d * 0.5, -0.46), F(0.74, d * 1.06, -0.2 + fl(d + 2) * 0.1), 0.17 * r]); R.fire(L, EMBER, -0.07); if (open > 0.3) { R.on(0, 0); e([1.04, 0, -0.58], [0.14, 0.26, 0.06 + 0.14 * open], MAW, -0.05); R.off(); } }
    if (T >= 2) { const G2 = T >= 3 ? GOLD : FORGE; R.layer('hat').on(0); e([-0.06, 0, 0.32], [1.0, 0.96, 0.84], (x, z, y) => (y < 0.14 ? 0 : y < 0.34 ? [G2, 0.08] : Math.abs(z) < 0.13 ? [G2, 0.06] : FORGE)); R.off(); // an open iron helm, cheek plates, a burning crest
      for (const d of [-1, 1]) { R.on(0, d < 0 ? -0.03 : 0.02); const q = [F(0.3, d * 0.92, 0.42), F(0.78, d * 0.74, 0.34), F(0.8, d * 0.72, -0.32), F(0.5, d * 0.9, -0.62), F(0.18, d * 0.94, -0.2)]; R.quad(q[0], q[1], q[2], q[3], FORGE, 0.04); R.tri(q[0], q[3], q[4], FORGE); R.off(); if (T >= 3) R.line([q[1], q[2], q[3]], 1, GOLD, 0.1, { tol: 5 }); }
      if (T >= 3) { R.on(0, 0.03); for (const d of [-1, 1]) { const q = [[0.0, 0.92, 0.56], [0.16, 1.36, 0.62], [0.62, 1.52, 0.86], [1.08, 1.34, 1.24]], w = [0.27, 0.23, 0.15, 0.03]; for (let i = 0; i < 3; i++) R.limb(F(q[i][0], d * q[i][1], q[i][2]), F(q[i + 1][0], d * q[i + 1][1], q[i + 1][2]), w[i] * r, w[i + 1] * r, i === 0 ? GOLD : i === 2 ? [GOLD, 0.06][0] : FORGE); } R.off(); R.on(0, 0.06); R.limb(F(0.78, 0, 0.62), F(0.9, 0, 1.3), 0.2 * r, 0.04 * r, GOLD); R.off(); } } R.layer('head'); }
  function fireSword(R, J) { const { T, b } = J, h = J.gripR, d = J.wd, k = 1.16 * R.K(plus(h, d, 30)), B = broad(R, d, [1, 0, -0.5]), L = T >= 3 ? 58 : T === 2 ? 53 : 48, W0 = (T >= 3 ? 6 : 5.2) * k, at = (l, w) => plus(plus(h, d, l), B.n, w), F0 = [0, 0, 1], M1 = T >= 3 ? GOLD : FORGE; R.layer('weaponN');
    cuff(R, plus(h, d, -17), plus(h, d, 5), 0, 1, 1.9 * b, 1.9 * b, (t) => (((t * 9) | 0) % 2 ? LEATHER : DARKL)); stud(R, plus(h, d, -18), 2.9 * b, M1, 0.04); if (T >= 3) stud(R, plus(plus(h, d, -18), B.q, 2.4 * b), 1.6 * b, RED, 0.24);
    const T0 = [at(6, 0), at(6, W0), at(L * 0.72, W0 * 1.12), at(L, W0 * 0.1), at(L * 0.86, -W0 * 1.05), at(L * 0.4, -W0 * 0.86), at(6, -W0)]; R.on(0); // the blade: black iron with a white-hot edge, clipped like a cleaver
    const mid = [at(6, 0), at(L * 0.93, W0 * 0.05)]; R.quad(mid[0], T0[1], T0[2], mid[1], FORGE, 0.0, F0); R.tri(T0[2], T0[3], mid[1], FORGE, 0.06, F0); R.quad(mid[0], mid[1], T0[5], T0[6], FORGE, -0.2, F0); R.quad(mid[1], T0[3], T0[4], T0[5], FORGE, -0.26, F0); R.off();
    R.on(0, 0, 1); const e = (a, c, w) => { const u = unit(plus(c, a, -1)); let n = plus(sc(B.n, 1), u, -dot3(B.n, u)); n = unit(n); if (dot3(plus(a, h, -1), n) < 0) n = sc(n, -1); const i = sc(n, -w * k); a = plus(a, B.q, 0.7); c = plus(c, B.q, 0.7); R.quad(a, c, plus(c, i), plus(a, i), EMBER, 0.66); R.quad(plus(a, i), plus(c, i), plus(c, sc(i, 1.9)), plus(a, sc(i, 1.9)), EMBER, 0.32); }; e(T0[1], T0[2], 1.4); e(T0[2], T0[3], 1.3); e(T0[3], T0[4], 1.2); if (T >= 2) { e(T0[6], T0[5], 1.2); e(T0[5], T0[4], 1.2); } R.off();
    if (T >= 2) { const g = (l, w) => plus(at(l, w * k), B.q, 1.4), o2 = { set: 1, tol: 9 }; R.line([g(12, 0), g(L * 0.84, 0)], 1, EMBER, 0.72, o2); if (T >= 3) for (let i = 0; i < 4; i++) R.line([g(18 + i * 8, -2), g(20 + i * 8, 2)], 1, EMBER, 0.95, o2); }
    R.on(0.4, 0.04); R.limb(at(5.4, -W0 - 5 * b), at(5.4, W0 + 5 * b), 2 * b, 2 * b, M1); for (const s of [-1, 1]) R.limb(at(5.4, s * (W0 + 5 * b)), at(9.4, s * (W0 + 7 * b)), 2.2 * b, 1 * b, M1); R.off();
    if (T >= 2) { const L2 = [], n = T >= 3 ? 15 : 10; for (let i = 0; i < n; i++) { const l = 9 + i * (L - 12) / (n - 1), s = i % 2 ? 1 : -1, g = flick(J, i), z = (T >= 3 ? 11 : 7.4) * (0.6 + jag(i, 19) * 0.7) * (0.7 + 0.5 * i / n), p = plus(at(l, s * W0 * 0.95), B.q, -6); L2.push([p, plus(plus(plus(p, B.n, s * 3.4 * k), d, z * 0.35), [0, 0, 1], z * 0.35), plus(plus(plus(p, B.n, s * (3 + g * 2) * k), d, z * 0.7), [0, 0, 1], z * 0.75 + g * 1.6), 2.5 * k]); } L2.push([plus(at(L * 0.86, 0), B.q, -6), plus(at(L * 1.03, 1.4 * k), B.q, -6), plus(plus(at(L * (T >= 3 ? 1.24 : 1.14), 0), [0, 0, 1], 3), B.q, -6), 3.6 * k]); R.layer('flames'); R.fire(L2, EMBER, -0.04, -9); const E = []; for (let i = 0; i < (T >= 3 ? 7 : 4); i++) { const u = (jag(i, 51) + J.beat * 0.25 + J.step * 0.12) % 1; E.push([plus(at(16 + jag(i, 53) * (L - 14), (jag(i, 57) - 0.5) * 8 + Math.sin(u * 5 + i) * 1.6), [0, 0, 1], 7 + u * 15), u < 0.45 ? [255, 214, 96] : [255, 122, 30], 0.95 - u * 0.4]); } motes(R, E); } }
  // an apron of thick hide from his chest to his shins
  function apron(R, J, m, from) { const { b, C } = J, rows = 8, n = 8, g = []; for (let r = 0; r <= rows; r++) { const v = r / rows, row = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, y = v < 0.5 ? mixn(from, WT * (J.chY - J.hipY), v * 2) : mixn(WT * (J.chY - J.hipY), -27, v * 2 - 1), a = u * (y > 6 ? 0.6 + (from - y) * 0.008 : 0.74); if (y > 6) { const t = y / (J.chY - J.hipY); const k = clamp((t - WT) / 0.4, 0, 1), e = k * k * (3 - 2 * k); row.push(girth(J, a, t, mixn(J.ws[0] + 0.6, 15.6, e) * b, mixn(J.ws[1] + 0.6, 16, e) * b)); } else row.push(hang(J, a, y + (r === rows ? Math.abs(u) * 3 : 0), 0.08).at(1.6 * b)); } g.push(row); } R.layer('torso').on(0, 0); R.cloth(g, (u, v) => (v > 0.94 || u < 0.08 || u > 0.92 ? [m, -0.12] : m)); R.off(); for (const d of [-1, 1]) cord(R, [g[0][d > 0 ? n : 0], C.at(11 * b, d * 11 * b, 12), C.at(2 * b, d * 10.6 * b, 17), C.at(-9 * b, d * 7 * b, 13)], 1.3 * b, m, 0.05); return g; }
  function fireGear(R, J, Q, LG) { const { b, T, C } = J, gold = T >= 3, rim = gold ? GOLD : FORGE; if (T === 1) { cracks(R, J, Q, LG); skirt(R, J, { m: RUST, len: 18, rag: 0.2, folds: 8 }); apron(R, J, LEATHER, 23); } else { cracks(R, J, Q, LG); skirt(R, J, { m: DARKL, len: 21, rag: 0.12, folds: 8 }); cuirass(R, J, { m: FORGE, abs: 1, rim: gold ? GOLD : FORGE, chest: 1.02 }); }
    if (T >= 2) { R.layer('torso'); const H0 = frame(C.at(15.6 * b, 0, -0.5), J.q.tw, J.pit), n = 5.6 * (gold ? 1.12 : 1); if (R.see(1, J.q.tw) > -0.3) { R.on(0, 0.03); ELL(R, H0, [-1, 0, 0], [2.6, n * 1.16 * b, n * 1.16 * b], (x, z, y) => (z * z + y * y > 0.52 ? [rim, 0.08] : Math.abs(((y * 3.4 + 40) % 1) - 0.5) > 0.27 ? [EMBER, 0.86 - (z * z + y * y) * 0.5] : [FORGE, -0.2])); R.off(); } // the furnace in his chest, behind a grate
      strips(R, J, { at: gold ? [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6, 3.14] : [0.6, -0.6, 1.3, -1.3, 2.3, -2.3, 3.14], m: FORGE, tip: rim, stud: gold ? GOLD : EMBER, studs: [0.72], w: 3.6, len: 13 }); for (const a of [-1.5, 1.5, 2.6, -2.6]) R.px(girth(J, a, 0.95, 15 * b, 19 * b), -0.5, -0.5, 1, 1, EMBER, 0.8, 8); }
    belt(R, J, 2.1, T === 1 ? DARKL : LEATHER, 0.03); const bk = waist(J, 0, 2.7 * b); R.on(0, 0.03); R.lift = 4; ELL(R, frame(bk, 0, 0), [0, 0, 0], [2.4, 5.6, 4.8], (x, z, y) => (Math.max(Math.abs(z), Math.abs(y)) > 0.62 ? [rim, 0.1] : [gold ? RED : FORGE, gold ? 0.1 : -0.14])); R.off(); R.lift = 0;
    { const p = waist(J, -1.25, 3 * b), z = [0.1, -0.3, -1]; R.on(0, 0.02); R.limb(p, plus(p, z, 14), 1.2 * b, 1.2 * b, LEATHER); R.limb(plus(plus(p, z, 14), [1, 0, 0], -4.6), plus(plus(p, z, 14), [1, 0, 0], 4.6), 2.9 * b, 2.9 * b, FORGE); R.off(); } // the smith's hammer on his left hip
    for (const q of Q) { const { e, h, d, k } = q; R.layer(d > 0 ? 'armN' : 'armF'); if (T === 1) cuff(R, e, h, 0.46, 0.94, 6.8 * k, 5.8 * k, (t) => (t < 0.14 ? [LEATHER, 0.1] : [DARKL, 0.04])); else { cuff(R, e, h, 0.4, 0.93, 7.1 * k, 5.8 * k, (t) => (t < 0.16 || t > 0.86 ? [rim, 0.1] : Math.abs(t - 0.5) < 0.05 ? [EMBER, 0.6] : FORGE)); } }
    for (const d of T === 1 ? [] : gold ? [-1, 1] : [1]) { const F = shoulderF(J, d); R.layer(d > 0 ? 'armN' : 'armF'); dome(R, F, [0, 2.2 * b, -3 * b], [10.8 * b, 9.4 * b, 7.6 * b], FORGE, rim, 0.02, -0.06); dome(R, F, [0, 1.4 * b, 1.6 * b], [11 * b, 9.8 * b, 8.2 * b], FORGE, rim, 0.02); const o = F.at(0, 1.4 * b, 1.6 * b); for (const f of [-5, 0, 5]) R.line([F.at(f * b, 9.6 * b, 5.6 * b), F.at(f * 0.9 * b, 7 * b, 8.6 * b)], 1.6, EMBER, 0.72, { set: 1, tol: 6 }); R.on(0, 0.04); if (gold) for (const f of [-5.4, 0.4, 6]) R.cone(F.at(f * b, 1 * b, 8.4 * b), F.at(f * 1.35 * b, 3 * b, 16 * b), 2.6 * b, GOLD); else R.cone(F.at(0, 3 * b, 8.4 * b), F.at(0, 7 * b, 15 * b), 2.8 * b, FORGE); R.off(); } }
  function fireShin(R, J, L) { const { b, T } = J, rim = T >= 3 ? GOLD : FORGE; if (T === 1) return; cuff(R, L.e, L.h, 0.12, 0.96, 7.4 * b, 5.8 * b, (t) => (t < 0.1 || t > 0.88 ? [rim, 0.1] : FORGE)); R.on(0, 0.04); R.ell(plus(L.e, L.bend, 3.2 * b), sc(L.bend, 3.6 * b), sc(L.sd, 5.2 * b), sc(L.ub, 5.4 * b), (x, z, y) => (z * z + y * y > 0.6 ? [rim, 0.08] : FORGE)); R.off(); if (T >= 3) R.line([plus(plus(L.e, L.fb, 7), L.fx, 8), plus(plus(L.e, L.fb, 16), L.fx, 7)], 1.2, EMBER, 0.7, { set: 1, tol: 8 }); }

  // ---------- the Storm Giant: a king of the high air; his hair and beard stream in a wind of his own, the lightning is his ----------
  const ELEC = mat(['#2a2030', '#54432e', '#8a6e38', '#bd9a46', '#e2c66c', '#f8eaa8', '#ffffff'], { metal: 1 }), GLOWS = mat(['#3a6ae0', '#6aa0ff', '#a0d0ff', '#d0ecff', '#f0faff', '#ffffff', '#ffffff'], { em: 1, top: 1 }), WHITEL = mat(['#4a4a68', '#6e7090', '#989cb8', '#c0c4d8', '#dee2ee', '#f4f6fb', '#ffffff']);
  // a fork of lightning from a to b, w: how wild; it is drawn over the finished picture where nothing stands in front of it
  function zap(R, J, a, b, seed, o = {}) { const A0 = R.pt(a), B0 = R.pt(b), sd = seed + Math.round(J.beat * 2) * 7 + J.step * 5, l = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]), n = Math.max(3, Math.round(l / 4.4)), pts = [A0]; for (let i = 1; i < n; i++) { const t = i / n, w = (o.w || 0.5) * 4.4, q = mix(A0, B0, t); pts.push([q[0] + (jag(sd + i, 3) - 0.5) * 2 * w, q[1] + (jag(sd + i, 9) - 0.5) * 2 * w, q[2]]); } pts.push(B0); (R.zaps || (R.zaps = [])).push({ pts, k: o.k || 1, free: o.free }); if (o.fork && n > 3) { const p = pts[n >> 1], e = [p[0] + (jag(sd, 4) - 0.3) * 9, p[1] + (jag(sd, 6) - 0.2) * 9, p[2]]; R.zaps.push({ pts: [p, mix(p, e, 0.5).map((v, i) => v + (i < 2 ? (jag(sd, 7 + i) - 0.5) * 4 : 0)), e], k: 0.8, free: o.free }); } }
  function cloudlet(R, c, w, seed, t = 0) { R.on(1.1, t); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + seed, rr = (i % 2 ? 0.62 : 0.86) * w, q = plus(c, [Math.sin(a) * rr * 0.5, Math.cos(a) * rr, (i % 3) * 0.12 * w - 0.1 * w]); R.ell(q, [w * 0.5, 0, 0], [0, w * (0.4 + jag(i, seed * 10 | 0) * 0.16), 0], [0, 0, w * 0.4], CLOUD, -0.1); } R.ell(plus(c, [0, 0, 0.3 * w]), [w * 0.6, 0, 0], [0, w * 0.62, 0], [0, 0, w * 0.56], CLOUD, 0.06); R.ell(plus(c, [0, -0.44 * w, 0.24 * w]), [w * 0.5, 0, 0], [0, w * 0.42, 0], [0, 0, w * 0.42], CLOUD, 0.06); return R.off(); }
  function stormHead(R, J) { const { H: h, hr: r, F, T, open } = J, m = SKY, B = CLOUDH, e = (p, q, mm, t) => ELL(R, h, sc(p, r), sc(q, r), mm, t), ph = J.beat * PI / 2 * (J.I ? 2 : 1), wv = (i) => Math.sin(i * 1.7 - ph) * 0.2, dn = Math.max(0, R.V.s) * 0.42; // (dn: seen from the front it would stand up over his head)
    // long hair, streaming back from him
    R.layer('mane'); const lock = (p, w0, t) => { R.on(0.3, t); for (let i = 0; i < p.length - 1; i++) R.limb(p[i], p[i + 1], w0 * r * (1 - i / p.length * 0.45), w0 * r * (i === p.length - 2 ? 0.12 : 1 - (i + 1) / p.length * 0.45), B); R.off(); }; const L = T >= 3 ? 1.18 : 1;
    for (let i = 0; i < 9; i++) { const z = (i - 4) / 4, y = 0.5 - Math.abs(z) * 0.5 + (i % 2) * 0.12, s = (0.8 + jag(i, 23) * 0.4) * L; const zz = z * (1 + dn * 1.3); lock([F(-0.3, z * 0.72, y - dn * 0.4), F(-1.0, zz, y + 0.02 + wv(i) * 0.3 - dn), F(-1.7 * s, zz * 1.3 + wv(i) * 0.5, y - 0.2 + wv(i + 1) - dn * 1.8), F(-2.4 * s, zz * 1.44 + wv(i + 2) * 0.8, y - 0.36 + wv(i + 2) * 1.5 - dn * 2.7), F(-3.05 * s, zz * 1.4 + wv(i + 3), y - 0.3 + wv(i + 3) * 2 - dn * 3.6)], 0.28, i % 2 ? -0.1 : 0.03); }
    R.layer('head').on(0.9, 0.05); e([-0.16, 0, 0.36], [0.86, 0.86, 0.7], (x, z, y) => (x < 0.62 - Math.abs(z) * 0.3 ? B : 0)); R.off();
    R.on(1.6); e([-0.02, 0, 0.12], [0.86, 0.78, 0.86], m); e([0.36, 0, -0.42], [0.56, 0.6, 0.46], m); for (const d of [-1, 1]) e([0.5, d * 0.44, -0.08], [0.3, 0.24, 0.2], m, 0.03); R.off(); for (const d of [-1, 1]) { R.on(0.5, -0.02); R.limb(F(0.0, d * 0.76, 0.02), F(-0.16, d * 0.98, 0.24), 0.18 * r, 0.1 * r, m); R.off(); }
    R.on(0.9, 0.05, 1); R.limb(F(0.78, 0, 0.26), F(1.08, 0, -0.18), 0.12 * r, 0.18 * r, m); R.off(); R.on(0.6, 0.1); for (const d of [-1, 1]) { R.limb(F(0.92, d * 0.12, 0.24), F(0.74, d * 0.62, 0.38), 0.12 * r, 0.12 * r, B); R.limb(F(0.74, d * 0.62, 0.38), F(0.5, d * 0.92, 0.5), 0.11 * r, 0.03 * r, B); } R.off();
    eyes(R, J, { f: 0.84, z: 0.35, y: 0.06, m: GLOWS, hot: 0.95 });
    // the beard, blown to one side across his chest
    R.layer('beard').on(0.8, 0.08); e([0.52, 0, -0.72], [0.54, 0.66, 0.44], B); R.off(); for (let i = 0; i < 7; i++) { const z = (i - 3) / 3, c = 1 - Math.abs(z) * 0.4, s = 1 + jag(i, 27) * 0.24 + c * 0.3; lock([F(0.74 * c + 0.1, z * 0.56, -0.62), F(1.2 * c + 0.12, z * 0.58 - 0.05, -1.1), F(1.5 * c + 0.16, z * 0.5 - 0.24 + wv(i) * 0.4, -1.62 * s), F(1.5 * c + 0.1, z * 0.42 - 0.66 + wv(i + 1) * 0.7, -2.05 * s), F(1.24 * c + 0.1, z * 0.36 - 1.16 + wv(i + 2), -2.24 * s)], 0.25, i % 2 ? -0.05 : 0.1); }
    if (open > 0.3) { R.on(0, 0); e([1.02, 0, -0.56], [0.13, 0.24, 0.05 + 0.13 * open], MAW, -0.1); R.off(); } R.on(0.5, 0.16); for (const d of [-1, 1]) { R.limb(F(1.08, d * 0.05, -0.36), F(0.86, d * 0.52, -0.58), 0.16 * r, 0.13 * r, B); R.limb(F(0.86, d * 0.52, -0.58), F(0.62, d * 0.86, -0.72 + wv(d + 2) * 0.4), 0.12 * r, 0.03 * r, B); } R.off();
    // T1 a circlet; T2 wings on it; T3 a high crown with the lightning in it
    const G2 = T >= 3 ? GOLD : ELEC, UP = [-0.3, -0.42, 0.85]; R.layer('hat').on(0, 0.04); const at = (a, k, y) => F(-0.06 + Math.cos(a) * 0.93 * k, Math.sin(a) * 0.88 * k, y); const p = ringOf(18, (a) => at(a, 1, 0.52)); for (let i = 0; i < 18; i++) R.limb(p[i], p[i + 1], (T >= 3 ? 0.14 : 0.1) * r, (T >= 3 ? 0.14 : 0.1) * r, G2); if (T >= 3) for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, y = i === 0 ? 1.62 : i % 2 ? 1.02 : 1.24; if (R.see(Math.cos(a), Math.sin(a)) < -0.4) continue; R.limb(at(a, 1, 0.56), at(a, 1.1, y), 0.19 * r, 0.03 * r, G2, 0.05); } R.off(); stud(R, at(0, 1.08, 0.56), (T >= 3 ? 0.2 : 0.17) * r, SAPH, 0.1);
    if (T >= 2) for (const d of [-1, 1]) { R.on(0, d < 0 ? -0.04 : 0.03); for (let i = 0; i < 4; i++) { const y = 0.5 - i * 0.12, l = 1 - i * 0.17, a = F(0.12 - i * 0.14, d * 0.92, y - 0.12), a2 = F(0.02 - i * 0.14, d * 0.96, y + 0.2), t = F(-0.55 - i * 0.24, d * (1.42 + 0.06 * i), y + 0.95 * l), q = F(-0.5 - i * 0.12, d * 1.2, y + 0.3 * l); R.tri(a, a2, t, G2, 0.12 - i * 0.05, UP); R.tri(a, t, q, G2, -0.14 - i * 0.03, UP); } R.off(); stud(R, F(0.06, d * 1.0, 0.44), 0.15 * r, SAPH, 0.08); }
    R.layer('head'); if (T >= 3) { zap(R, J, at(0, 1.1, 1.6), at(PI * 0.6, 1.3, 2.3), 61, { w: 0.8, free: 1 }); zap(R, J, at(2.2, 1, 1.0), at(0.5, 1.1, 1.5), 67, { w: 0.6, free: 1 }); } }
  function trident(R, J) { const { T, b } = J, h = J.gripR, d = J.wd, k = 1.2 * R.K(plus(h, d, 40)) * (T >= 3 ? 1.12 : 1), B = broad(R, d, [0.2, 1, 0]), sl = J.q.slide || 0, L = 42 + sl, U = (J.q.butt || 42) - sl, at = (l, w) => plus(plus(h, d, l), B.n, w * k), G2 = T >= 3 ? GOLD : ELEC; R.layer('weaponN'); cuff(R, plus(h, d, -U), at(L + 2, 0), 0, 1, 1.9 * b, 1.9 * b, (t) => (t > 0.42 && t < 0.58 && ((t * 60) | 0) % 2 ? [KILT, 0.1] : t > 0.9 ? [G2, 0.1] : G2)); R.on(0); shard(R, plus(h, d, -U + 3), plus(h, d, -U - 7), 2.8 * b, G2); R.off();
    R.on(0.5, 0.03); R.limb(at(L, -5.6), at(L, 5.6), 1.9 * k, 1.9 * k, G2); for (const s of [-1, 1]) { R.limb(at(L, s * 5.6), at(L + 5, s * 7.4), 1.9 * k, 1.8 * k, G2); R.limb(at(L + 5, s * 7.4), at(L + 11, s * 7), 1.7 * k, 1.6 * k, G2); } R.off(); R.on(0, 0.03); for (const s of [-1, 1]) { shard(R, at(L + 9, s * 7.2), at(L + 21, s * 6), 2.3 * k, G2); } shard(R, at(L, 0), at(L + 28, 0), 3 * k, G2); R.off(); stud(R, plus(at(L, 0), B.q, 1.4 * b), 2.6 * b, SAPH, 0.12);
    if (T >= 3) { R.on(0, 0.03); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) R.tri(at(L - 2 - i * 4, s * 1), at(L + 2 - i * 4, s * 1.4), at(L + 3 - i * 6, s * (11 - i * 3)), G2, 0.06 - i * 0.14, [-0.3, -0.42, 0.85]); R.off(); }
    if (T >= 2) { zap(R, J, at(L + 20, -6), at(L + 24, 0), 11, { w: 0.7, free: 1 }); zap(R, J, at(L + 24, 0), at(L + 20, 6), 17, { w: 0.7, free: 1 }); } if (T >= 3) { zap(R, J, at(L + 18, 6.6), at(L - 6, 9), 23, { w: 0.9, fork: 1, free: 1 }); zap(R, J, at(L + 4, -7), at(6, -1), 29, { w: 1, free: 1 }); } J.tip = at(L + 26, 0); stormOn(R, J, at, L); }
  // the lightning on it: it gathers while he draws back, from point to point and creeping up the shaft, and goes off at the points as they strike home
  function stormOn(R, J, at, L) { const { T, blow: s } = J; if (s == null || J.p.throw) return; const up = J.kind === 'hail', c = s < 0.46 ? S1((s - 0.08) / 0.24) : 1 - S1((s - (up ? 0.8 : 0.66)) / 0.16), n = Math.round(s * 13);
    if (c > 0.25) { zap(R, J, at(L + 20, -6), at(L + 27, 0), 41 + n, { w: 0.8, free: 1 }); zap(R, J, at(L + 27, 0), at(L + 20, 6), 47 + n, { w: 0.8, free: 1 }); if ((s < 0.46 && T < 3) || up) { const a = 8 + (n % 4) * 9; zap(R, J, at(a - 9, n % 2 ? 4 : -4), at(a + 12, n % 2 ? -5 : 5), 53 + n, { w: 1.1, fork: T >= 2, free: 1 }); if (c > 0.8 && T === 2) zap(R, J, at(L - 6, n % 2 ? -8 : 8), at(L + 19, n % 2 ? 9 : -9), 59 + n, { w: 1.2, free: 1 }); } }
    if (s > 0.47 && s < 0.72 && J.kind !== 'twirl' && J.kind !== 'twirlL' && J.kind !== 'st_heel' && J.kind !== 'st_boot') { const k = up ? 1.15 : 1 - (s - 0.47) * 2, m = T >= 2 ? 5 : 4; for (let i = 0; i < m; i++) { const a = (i / (m - 1) - 0.5) * 2.5 + (jag(n + i, 5) - 0.5) * 0.4, r = (13 + 9 * jag(n * 3 + i, 9) + T * 1.5) * k; zap(R, J, at(L + 25, 0), at(L + 25 + Math.cos(a) * r, Math.sin(a) * r), 61 + i * 7 + n, { w: 1, fork: i % 2 === 0, free: 1 }); }
      const q = R.pt(at(L + 25, 0)), r = 4.4 * k; if (s < 0.62) for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, y); if (d <= r) R.post.push([Math.floor(q[0]) + x, Math.floor(q[1]) + y, d < r * 0.5 ? [255, 255, 255] : [170, 214, 255], d < r * 0.5 ? 0.9 : 0.5, d < r * 0.5 ? 0.9 : 0.4]); } } }
  function stormGear(R, J, Q) { const { b, T, C } = J, G2 = T >= 3 ? GOLD : ELEC, rim = T >= 2 ? GOLD : ELEC; if (T >= 2) { const V2 = T >= 3 ? CAPEV : CAPEB; cloak(R, J, { m: (u, v) => (v > 0.93 ? [GOLD, 0.02] : T >= 3 && v > 0.42 && ((((u * 18) | 0) * 5 + ((v * 6) | 0) * 7) % 11 === 0) ? [V2, 0.16] : V2), y: 9, wide: 23, folds: 3.5, deep: R.V.s > 0 ? 1 : 2.8, wind: 6, back: 12, gust: 2, trim: GOLD }); }
    const sk = skirt(R, J, { m: (u, v) => (v > 0.9 && T >= 2 ? [GOLD, 0.02] : KILT), len: 21, n: 40, folds: 14, fold: 1.3, flare: 0.2 }); if (T === 1) cord(R, sk[4], 0.9 * b, ELEC, 0.02); cuirass(R, J, { m: G2, abs: 1, rim, chest: 1 });
    if (T >= 2) strips(R, J, { at: T >= 3 ? [0, 0.52, -0.52, 1.05, -1.05, 1.6, -1.6] : [0, 0.7, -0.7, 1.4, -1.4], m: WHITEL, tip: GOLD, stud: GOLD, studs: [0.3, 0.72], w: 2.9, len: 11 });
    belt(R, J, 1.9, T === 1 ? LEATHER : GOLD); const bk = waist(J, 0, 2.5 * b); R.on(0, 0.03); R.lift = 4; ELL(R, frame(bk, 0, 0), [0, 0, 0], [2.4, 5, 4.6], (x, z, y) => (z * z + y * y > 0.45 ? [G2, 0.1] : [T >= 2 ? SAPH : G2, 0])); R.off(); R.lift = 0;
    { const g = C.at(13.6 * b, 0, 6), G0 = frame(g, J.q.tw, J.pit); if (T >= 2) { R.on(0, 0.04); ELL(R, G0, [0, 0, 0], [2.4, 5.4, 5.4], (x, z, y) => (z * z + y * y > 0.42 ? [GOLD, 0.12] : [SAPH, 0.1])); R.off(); } } // a sapphire on his breast
    for (const q of Q) { const { e, h, d, k } = q; R.layer(d > 0 ? 'armN' : 'armF'); cuff(R, e, h, 0.4, 0.92, 7 * k, 5.6 * k, (t) => (t < 0.16 || t > 0.86 ? [rim, 0.1] : T >= 3 && Math.abs(t - 0.5) < 0.06 ? [SAPH, 0.1] : G2)); 
      if (T >= 2) { zap(R, J, plus(e, q.bend, 6 * k), plus(plus(h, q.fb, 4), q.sd, 5 * k), 41 + d * 3, { w: 0.9, fork: T >= 3 }); if (T >= 3) zap(R, J, plus(q.a, q.sd, 7 * k), plus(e, q.sd, -5 * k), 53 + d * 3, { w: 0.9 }); } }
    for (const d of [-1, 1]) { const F = shoulderF(J, d); R.layer(d > 0 ? 'armN' : 'armF'); dome(R, F, [0, 2.4 * b, -3.4 * b], [10.2 * b, 9 * b, 7.6 * b], G2, rim, 0.02, -0.06); dome(R, F, [0, 1.6 * b, 0.6 * b], [10.4 * b, 9.6 * b, 8 * b], G2, rim, 0.02); if (T >= 2) { stud(R, F.at(1 * b, 9.6 * b, 5 * b), 2.6 * b, SAPH, 0.12); } if (T >= 3) { R.on(0, 0.04); for (let i = 0; i < 3; i++) R.tri(F.at((-5 + i * 4) * b, 5 * b, 8 * b), F.at((-1 + i * 4) * b, 5 * b, 8 * b), F.at((-9 + i * 4) * b, 11 * b, 16 * b), GOLD, 0.1 - i * 0.06, [-0.3, -0.42, 0.85]); R.off(); } }
    if (T >= 3) for (const d of [-1, 1]) { const w = Math.sin(J.beat * PI / 2 + d) * 0.7, c = C.at(-13 * b, d * 23.5 * b, 21 + w); R.layer('cloud'); cloudlet(R, c, 10.5, 1.7 + d, 0); zap(R, J, plus(c, [3, d * 3, -5]), C.at(3 * b, d * 23 * b, 8), 71 + d * 5, { w: 0.8, fork: 1, free: 1 }); } }
  function stormShin(R, J, L) { const { b, T } = J, G2 = T >= 3 ? GOLD : ELEC, rim = T >= 2 ? GOLD : ELEC; cuff(R, L.e, L.h, 0.12, 0.95, 7.2 * b, 5.6 * b, (t, u) => (t < 0.1 || t > 0.88 ? [rim, 0.1] : G2)); R.on(0, 0.04); R.ell(plus(L.e, L.bend, 3.2 * b), sc(L.bend, 3.4 * b), sc(L.sd, 4.9 * b), sc(L.ub, 5.2 * b), rim); R.off(); }

  // ---------- every giant's spec ----------
  // how a weapon is carried, in each view: one hand, or two on the shaft
  const CARRY = { two: { e: { hR: [0.48, 0.02, -0.7], wd: [0.88, 0.04, 0.48] }, s: { hR: [0.62, 0.14, -0.5], wd: [0.1, 0.72, 0.72] }, se: { hR: [0.62, -0.14, -0.62], wd: [0.66, -0.66, 0.34] }, ne: { hR: [0.62, 0.16, -0.42], wd: [0.56, 0.42, 0.74] }, n: { hR: [0.48, 0.44, -0.42], wd: [0.2, 0.62, 0.78] } },
    staff: { e: { hR: [0.84, 0.02, -0.46], wd: [0.28, -0.08, 0.96], hL: [0.3, -0.36, -0.8] }, s: { hR: [0.42, 0.46, -0.62], wd: [0.02, 0.12, 1], hL: [0.16, -0.36, -0.88] }, se: { hR: [0.78, -0.42, -0.42], wd: [0.24, -0.26, 0.94], hL: [0.2, -0.4, -0.86] }, ne: { hR: [0.56, 0.34, -0.58], wd: [0.12, 0.06, 1], hL: [0.24, -0.4, -0.84] }, n: { hR: [0.34, 0.52, -0.6], wd: [0.02, 0.12, 1], hL: [0.16, -0.36, -0.88] } } };
  CARRY.twoF = Object.assign({}, CARRY.two, { se: Object.assign({ free: [0.3, -0.42, -0.78], tw: 0.35 }, CARRY.two.se), ne: Object.assign({ free: [0.08, -0.42, -0.78], tw: -0.2 }, CARRY.two.ne) }); // (at a diagonal the left arm hangs free until he strikes, or nothing would be seen of it)
  const GREAT = {
    cyclops: { h: 63, build: 1.36, arms: 1.12, hands: 1.22, armL: 1.18, legs: 1, legL: 0.94, hip: 41, trunk: 25, hunch: 0.62, shZ: 18.6, shY: 8, footZ: 10.4, head: { r: 14.6, f: 12, y: 18, pitch: -0.12, turn: 0.3 }, seed: 57, skin: TAN, w0: 1.7, w: 2.1, up: 1.6, up0: 1.35, blow: 'slam', vars: { sweep: 'hook' }, bare: 'hook', rest: { hR: [0.08, 0.36, -0.88], hL: [0.34, -0.34, -0.8] }, gait: { L: 19 * 1.45, fc: 2.9 * 1.45 },
      paint(R, J) { trunk(R, J, TAN, { chest: 1.04 }); R.on(0.8, 0, 1); for (let i = 0; i < 5; i++) { const t = i / 4, p = plus(mix(J.C.at(-10 * J.b, 0, 14), J.P.at(-10 * J.b, 0, 8), t), J.C.f, -2.6 * Math.sin(t * PI) * J.b); if (R.V.s < 0.5) R.ell(p, sc(J.C.f, 3), sc(J.C.z, 2.6), sc(J.C.y, 2.6), TAN, 0.04); } R.off();
        for (const [d] of [[-1], [1]]) { const L = leg(R, J, d, TAN); cyclopsShin(R, J, L); } cyclopsHead(R, J); const Q = [-1, 1].map((d) => arm(R, J, d, TAN, { fore: 1.12 })); cyclopsGear(R, J, Q); for (const q of Q) knuckles(R, J, q, hand(R, J, q, TAN)); } },
    gi_frost_giant: { h: 64, waist: (T) => (T >= 3 ? [11.2, 13.5] : [10.2, 12.5]), build: 1.2, arms: 1.06, hands: 1.1, legs: 1, hip: 43.5, trunk: 25.5, hunch: 0.16, shZ: 18.4, shY: 9, footZ: 10, head: { r: 11.6, f: 5.4, y: 21.5, pitch: 0.02, turn: 0.3 }, seed: 69, skin: BLUE, w0: 2.6, w: 3.1, up0: 1.6, up: 2.05, blow: 'smash', vars: { sweep: 'sweep' }, bare: 'hook', weapon: 1, two: -14, twoV: { se: { at: -14, el: [0.2, -1, -0.5], tw: 0.6 }, ne: { at: -14, el: [-0.3, -1, -0.2], tw: -0.4 } }, aside: 1, wr: 12, dnE: 0.24, carry: CARRY.twoF, gait: { L: 19 * 1.3, fc: 2.9 * 1.3 },
      paint(R, J) { trunk(R, J, BLUE); for (const d of [-1, 1]) frostShin(R, J, leg(R, J, d, BLUE)); frostHead(R, J); const Q = [-1, 1].map((d) => arm(R, J, d, BLUE)); frostGear(R, J, Q); if (J.armed) frostAxe(R, J); for (const q of Q) hand(R, J, q, BLUE, J.armed && (q.d > 0 || J.two) ? { g: J.wd } : {}); } },
    gi_fire_giant: { h: 65, waist: (T) => (T >= 2 ? [11.6, 13.6] : [11.4, 12.6]), build: 1.3, arms: 1.08, hands: 1.1, legs: 1, hip: 42.5, trunk: 25.5, hunch: 0.1, shZ: 18.2, shY: 9, footZ: 10, head: { r: 12, f: 5, y: 21, pitch: 0.02, turn: 0.3 }, seed: 81, skin: COAL, w0: 2.7, w: 3.2, up0: 1.75, up: 2.1, blow: 'smash', vars: { sweep: 'sweep' }, bare: 'hook', weapon: 1, two: -11, twoV: { se: { at: -11, el: [0.2, -1, -0.5], tw: 0.6 }, ne: { at: -11, el: [-0.3, -1, -0.2], tw: -0.4 } }, aside: 1, wl: 50, dnE: 0.24, carry: CARRY.twoF, gait: { L: 19 * 1.35, fc: 2.9 * 1.35 },
      paint(R, J) { trunk(R, J, COAL, { belly: 0.25 }); const LG = [-1, 1].map((d) => leg(R, J, d, COAL)); fireHead(R, J); const Q = [-1, 1].map((d) => arm(R, J, d, COAL)); fireGear(R, J, Q, LG); for (const l of LG) { R.layer(l.d > 0 ? 'legN' : 'legF'); fireShin(R, J, l); } if (J.armed) fireSword(R, J); for (const q of Q) hand(R, J, q, COAL, J.armed && (q.d > 0 || J.two) ? { g: J.wd } : {}); } },
    gi_storm_giant: { h: 77, waist: [11.2, 13.5], build: 1.16, arms: 1.04, hands: 1.08, legs: 1, hip: 44, trunk: 25.5, hunch: 0, shZ: 18.6, shY: 9.6, footZ: 9.8, head: { r: 11.4, f: 3.6, y: 22.5, pitch: 0, turn: 0.28 }, seed: 93, skin: SKY, w0: 2.3, w: 3.6, up0: 1.6, up: 2.35, blow: 'pike', vars: { sweep: 'sweep', jab: 'jab', stab: 'stab', spike: 'spike', high: 'high' }, aoe: { spin: 'twirl', spinL: 'twirlL', call: 'hail', slam: 'stab' }, wl2: 26, rest: { l2: 0, gp: 24, slide: 0, fwd: 0, uR: 0, uL: 0, tiR: 0, tiL: 0, line: 0 }, bare: 'hook', more: (R, J, o, cv, rl) => { if (!J.tip) return; const q = rl(J.tip); o.cast = [q[0], q[1]]; if (J.side && J.blow != null) o.simTip = Math.round(q[0]) + 1; } /* (his light leaves its points; simTip: how far ahead they go, without the lightning on them) */, weapon: 1, aside: 1, wl: 40, dnE: 0.2, carry: CARRY.staff, gait: { L: 19 * 1.22, fc: 2.9 * 1.22 },
      paint(R, J) { trunk(R, J, SKY); for (const d of [-1, 1]) stormShin(R, J, leg(R, J, d, SKY)); stormHead(R, J); const Q = [-1, 1].map((d) => arm(R, J, d, SKY)); stormGear(R, J, Q); if (J.armed) trident(R, J); for (const q of Q) hand(R, J, q, SKY, J.armed && (q.d > 0 || J.two) ? { g: J.wd } : {}); } },
  };
  // a rock torn out of the ground, moss and earth still on it
  const STONE = mat(['#332a26', '#504238', '#6e5e4c', '#8e7c64', '#ae9a7c', '#ccba98', '#ecdfc2']), MOSS = mat(['#26301a', '#364624', '#4a5e2e', '#617a3a', '#7e984a', '#a0b866', '#c6d890']);

  // ---------- a frame ----------
  const EV = { n: 'e', c: Math.cos(0.4), s: Math.sin(0.4) };
  const sizeOf = (key, T) => { const s = GREAT[key]; return s.size ? s.size(T) * G.artScale(key, T) : Math.round(s.h * (1 + (T - 1) * 0.05) * G.artScale(key, T)); }; // (how tall a body of 100 is drawn, px)
  function paint(key, V0, p, T) { const s = GREAT[key], side = V0.n === 'e', V = side ? EV : V0, H = sizeOf(key, T), S = H / 100, calm = !side && p.k == null && !p.fly && !p.hold, w = Math.ceil(H * (calm ? s.w0 || 2.2 : s.w || 2.9)) + 10, up = Math.ceil(H * (calm ? s.up0 || 1.4 : s.up || 1.95)) + 4, dn = Math.ceil(H * (side ? s.dnE || 0.14 : s.dn || 0.46)) + 4, ox = Math.round(w * (side ? 0.46 : 0.5)), b = s.build * (1 + (T - 1) * 0.035), tilt = side ? 0.18 : 0.34, oy = up - (side ? Math.round((s.footZ || 10.5) * b * V.c * tilt * S * 0.5) : 0);
    const R = raster(V, S, w, up + dn, ox, oy, { tilt, feet: up }); R.V0 = V0; const J = (s.bones || bones)(R, s, p, T, V0.n, S); s.paint(R, J, T); if (J.EY) eyesLast(R, J);
    R.done(null); const bx = R.box; if (R.zaps) strike(R); const D0 = R.finish(); for (const q of R.post) { bx[0] = Math.min(bx[0], q[0]); bx[1] = Math.min(bx[1], q[1]); bx[2] = Math.max(bx[2], q[0]); bx[3] = Math.max(bx[3], q[1]); } shine(D0, w, up + dn, R.post); const x0 = Math.max(0, bx[0] - 1), y0 = Math.max(0, bx[1] - 1), W2 = Math.min(w, bx[2] + 2) - x0, H2 = Math.min(up + dn, bx[3] + 2) - y0, [c, g] = A.canvas(W2, H2), im = g.createImageData(W2, H2), D = new Uint32Array(im.data.buffer), pd = c._pad || [0, 0]; for (let y = 0; y < H2; y++) D.set(D0.subarray((y + y0) * w + x0, (y + y0) * w + x0 + W2), y * W2); D0.fill(0, y0 * w, (y0 + H2) * w); g.putImageData(im, pd[0], pd[1]); G.Hy.keep(c, { c: V.c, s: V.s, T: tilt }, gx, w, x0, y0, W2, H2, ox, up, R.forms, R.ids && [R.names, (j) => R.ids[j]]);
    const cv = (q) => { const a = R.pt(q); return [a[0] - x0, a[1] - y0]; }, rl = (q) => { const a = R.pt(q); return [a[0] - ox, a[1] - up]; }, f = cv(J.H.o), r = J.hr * S;
    const o = { c, ax: ox - x0, ay: up - y0, h: side && s.tall ? H * s.tall : H, face: { x: Math.round(f[0] + (side ? r * 0.25 : 0)), y: Math.round(f[1]), r: side && s.faceR ? s.faceR * S : Math.round(r * 1.3) }, hand: J.hdR && cv(J.hdR), elbow: J.elR && cv(J.elR), handF: J.hdL && cv(J.hdL) }; if (J.hdR) { const fi = J.fist || {}, gp = (q) => { const a = R.pt(q); return [a[0] - ox, a[1] - up, (q[0] * V.s + q[1] * V.c) * S]; }; if (!s.noHands) o.grip = { R: gp(fi.R ? fi.R[0] : J.hdR), L: gp(fi.L ? fi.L[0] : J.hdL), eR: gp(J.elR), eL: gp(J.elL), r: (fi.R ? fi.R[1] : 6 * b) * S, w: 5.2 * b * S * (s.arms || 1) }; } // (grip: where his fists are, for what js/props.js lays in them)
    if (s.more) s.more(R, J, o, cv, rl); if (side && !s.bones) o.joints = { neck: rl(mix(J.H.o, J.C.at(2 * b, 0, 11), 0.62)), pelvis: rl(J.P.o), head: rl(J.H.o), hr: r * 1.1, tw: (s.thick ? s.thick[0] : 15 * b) * S, aw: (s.thick ? s.thick[1] : 3.3 * b) * S, lw: (s.thick ? s.thick[2] : 5.5 * b) * S, shF: rl(J.shR), elF: rl(J.elR), haF: rl(J.hdR), shB: rl(J.shL), elB: rl(J.elL), haB: rl(J.hdL), hipF: rl(J.hpR), knF: rl(J.knR), ftF: rl(J.fR(0, 0, 3)), hipB: rl(J.hpL), knB: rl(J.knL), ftB: rl(J.fL(0, 0, 3)) }; if (side && J.grip) { const a = rl(J.grip[0]), e = rl(J.grip[1]); o.joints.wpn = [a[0], a[1], e[0], e[1], J.grip[2] * S]; }
    return o; }
  // the forks of lightning as pixels: a white core with a blue glow round it, hidden where something stands in front of it
  function strike(R) { const { W: w, H: h, post } = R, z = gx, on = new Map(), core = [238, 248, 255], halo = [96, 150, 255]; for (const q of R.zaps) for (let i = 0; i < q.pts.length - 1; i++) { const a = q.pts[i], b = q.pts[i + 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])))); for (let s = 0; s <= n; s++) { const p = mix(a, b, s / n), x = Math.floor(p[0]), y = Math.floor(p[1]); if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue; const j = y * w + x; if (gm[j] && z[j] > p[2] + (q.free ? 4 : 9) * R.S) continue; on.set(j, 2); for (const d of [-1, 1, -w, w]) if (!on.has(j + d)) on.set(j + d, 1); } } for (const [j, v] of on) post.push(v === 2 ? [j % w, (j / w) | 0, core, 1, 1] : [j % w, (j / w) | 0, halo, 0.55, 0.62]); }
  // what shines by itself, over the finished picture: post: [x, y, colour, how much (0..1), glow: also where nothing is painted]
  function shine(D, w, h, list) { for (const [x, y, q, k, glow] of list) { if (x < 0 || y < 0 || x >= w || y >= h) continue; const i = y * w + x, c = D[i]; if (c >>> 24 < 40) { if (glow) D[i] = (Math.round(255 * glow) << 24 | q[2] << 16 | q[1] << 8 | q[0]) >>> 0; continue; } const r = c & 255, g = c >>> 8 & 255, b = c >>> 16 & 255; D[i] = ((k >= 1 ? 255 : c >>> 24) << 24 | (b + (q[2] - b) * k) << 16 | (g + (q[1] - g) * k) << 8 | (r + (q[0] - r) * k)) >>> 0; } }
  // the side view: a pose of the game (walk / atk 1, 2 / wing 1, 2 ..) as one of theirs
  function sideFrame(key, pose, T) { const s = GREAT[key], p = { unarmed: !!pose.unarmed }, b0 = s.build; if (pose.atk && !pose.wing) { p.k = pose.atk === 1 ? 3 : 5; if (pose.atkVar) p.var = pose.atkVar; } else if (pose.throw) { p.throw = 1; p.k = pose.throw === 1 ? 3 : 5; } else { const S = sizeOf(key, T) / 100, g = G.Gait && G.Gait.two(pose, Object.assign({ k: S, A: 17, up: 8, leg: 40, cad: 0.68, bob: 3.4, n: 2, f: 1, z: 8, kind: 'bare' }, s.gait)); if (g) { p.gait = g; p.walk = pose.walk; } else if (pose.walk % 2) { const q = pose.walk === 1 ? 1 : -1; p.gait = { n: { x: 11 * q, y: 0, tilt: q > 0 ? -0.15 : 0.35 }, f: { x: -11 * q, y: 0, tilt: q > 0 ? 0.35 : -0.15 }, bob: 1, sw: q }; p.walk = pose.walk; } else p.idle = 1; }
    if (pose.atk && pose.gait) { /* (a blow over walking legs: the feet of the stride) */ const S = sizeOf(key, T) / 100, g = G.Gait.two(pose, Object.assign({ k: S, A: 17, up: 8, leg: 40, cad: 0.68, bob: 3.4, n: 2, f: 1, z: 8, kind: 'bare' }, s.gait)); p.gait = g; p.go = 1; } return paint(key, { n: 'e' }, p, T); }

  // ---------- the Colossus: a hero's statue come to life. Weathered stone; then bronze bands and runes; then gold, a crimson crest and a great maul ----------
  const STATUE = [0, mat(['#282729', '#434144', '#615e5d', '#827e78', '#a29d94', '#c0bbb0', '#dedad0'], { cut: 1.7 }), mat(['#2c2826', '#484340', '#69625a', '#8c8476', '#aea593', '#ccc4b2', '#e8e2d4'], { cut: 1.7 }), mat(['#3a322c', '#5e5348', '#857a6a', '#aca190', '#cec5b3', '#e8e1d2', '#fffaf0'], { cut: 1.7 })];
  const VOID = mat(['#0c090d', '#0c090d', '#120e14', '#18131a', '#1e1820', '#1e1820', '#1e1820'], { em: 1 }), CRIM = mat(['#36080e', '#600c16', '#901420', '#c0222c', '#dd3e3c', '#f26c58', '#ffb49c']), PALE = mat(['#8a8470', '#b4ac90', '#d8d0b0', '#ece6cc', '#f8f4e2', '#ffffff', '#ffffff'], { em: 1, top: 1 }), TEAL = mat(['#0e4a56', '#187484', '#26a0ae', '#40c8d0', '#78e8e8', '#c4fbf6', '#ffffff'], { em: 1, top: 1 }), CYAN = mat(['#0c5a86', '#1690c0', '#2cc0ea', '#5ae4ff', '#9cf6ff', '#dcffff', '#ffffff'], { em: 1, top: 1 });
  const BANDC = [0, 0, BRONZE, GOLD], LIGHT = [0, PALE, TEAL, CYAN];
  // a rune cut into the stone with the light in it: at(u, v) -> a point of the surface, u to the right, v up
  const GLYPH = [[[[0, 4], [0, -4]], [[0, 3.4], [2.8, 1.4]], [[0, 0.4], [2.8, -1.6]]], [[[-2, 4], [2, 1], [-2, -1], [2, -4]]], [[[0, 4], [0, -4]], [[-2.6, -1], [0, 1.6], [2.6, -1]]], [[[-2.2, -4], [-2.2, 4], [2.2, -1], [2.2, 4]]]];
  let PULSE = 0; const rune = (R, T, i, at, k = 1, tol = 7) => { for (const s of GLYPH[i]) R.line(s.map(([u, v]) => { const p = at(u * k, v * k); return [p[0], p[1], p[2] + 1.3]; }), 1, 0, -0.3, { tol }); for (const s of GLYPH[i]) R.line(s.map(([u, v]) => at(u * k, v * k)), 1, LIGHT[T], (T >= 3 ? 0.62 : 0.5) + PULSE * 0.14, { set: 1, tol }); };
  // a crack: a dark line with its lower edge catching the light; in the gilded statue it has been mended with gold
  const split = (R, T, pts, tol = 8) => { R.line(pts.map((p) => plus(p, [0, 0, -1.3])), 1, 0, 0.13, { tol }); if (T >= 3) R.line(pts, 1, GOLD, 0.7, { set: 1, tol }); else R.line(pts, 1, 0, -0.42, { tol }); };
  const mossy = (R, list) => { R.on(0.7, 0.0); R.lift = 1.4; for (const [p, w, n] of list) for (let i = 0; i < 6; i++) { const a = i * 1.1 + n, q = plus(p, [Math.cos(a) * w * 0.7, Math.sin(a) * w * 0.8, -jag(i, n) * w * 0.5]); R.ell(q, [w * 0.5, 0, 0], [0, w * 0.52, 0], [0, 0, w * 0.34], MOSS, (jag(i, n) - 0.5) * 0.24); if (i % 2) R.cone(q, plus(q, [0, 0, -w * (0.7 + jag(i, n + 3) * 0.7)]), w * 0.24, MOSS, -0.12); } R.off(); R.lift = 0; };
  function statueHead(R, J) { const { H: h, hr: r, F, T } = J, m = STATUE[T], bd = BANDC[T], e = (p, q, mm, t) => ELL(R, h, sc(p, r), sc(q, r), mm, t); R.layer('head');
    R.on(1.1); e([-0.18, 0, 0.2], [0.9, 0.9, 0.86], m); e([-0.5, 0, -0.78], [0.52, 0.84, 0.36], m); // the crown of the helm and the flare over his neck
    e([0.08, 0, -0.14], [1.0, 0.9, 1.14], (a, z, y) => (a > 0.15 && ((y > 0.06 && y < 0.31 && Math.abs(z) < 0.8) || (y <= 0.06 && Math.abs(z) < 0.2)) ? VOID : m)); for (const d of [-1, 1]) R.limb(F(0.5, d * 0.62, -0.62), F(0.84, d * 0.42, -1.16), 0.3 * r, 0.16 * r, m); R.off(); // the face plate, its T cut out of it, and the cheek guards
    R.on(0.4, 0.1, 1); R.limb(F(1.04, 0, 0.32), F(1.2, 0, -0.3), 0.13 * r, 0.11 * r, m); R.off(); // the nose guard
    R.on(0, 0.08); { const p = [[0.5, 0.86, 0.24], [0.86, 0.6, 0.34], [1.1, 0, 0.32], [0.86, -0.6, 0.34], [0.5, -0.86, 0.24]].map((q) => F(...q)); for (let i = 0; i < 4; i++) R.limb(p[i], p[i + 1], 0.1 * r, 0.1 * r, bd || m); } R.off();
    for (const d of [-1, 1]) { const w = 2, p = F(0.98, d * 0.44, 0.09), o = R.V.n === 's' ? (d > 0 ? -1.4 : -0.6) : -1, dim = J.q.out || 0; if (dim > 0.8) continue; R.px(p, o, -0.6, w, 1, LIGHT[T], 0.8 - dim * 0.7, 9); if (T >= 2 && dim < 0.4) R.px(p, o, 0.4, w, 1, LIGHT[T], 0.42, 9); }
    const at = (a, k, y) => F(-0.05 + Math.cos(a) * 1.0 * k, Math.sin(a) * 0.94 * k, y); if (T === 2) cord(R, ringOf(18, (a) => at(a, 1, 0.5)), 0.12 * r, BRONZE, 0.04);
    if (T >= 3) { R.on(0, 0.06); for (const d of [-1, 1]) for (let i = 0; i < 9; i++) { const a = d * (3.0 - i * 0.32), y = 0.46 + (i % 2) * 0.1; R.limb(at(a, 1.0, y), at(a - d * 0.34, 1.13, y + (i % 2 ? 0.26 : -0.12)), 0.13 * r, 0.04 * r, GOLD, i % 2 ? 0.1 : -0.06); } R.off(); stud(R, at(0, 1.1, 0.54), 0.17 * r, SAPH, 0.12); } // the laurel
    // the crest, from his brow to his nape; the old one is broken
    R.layer('crest'); const n = 14, th = (i) => 0.92 + i / (n - 1) * 2.8, P = (t, k) => F(-0.05 + Math.cos(t) * k, 0, 0.12 + Math.sin(t) * k * 1.03); R.on(0, -0.02); for (let i = 0; i < n - 1; i++) R.limb(P(th(i), 1.0), P(th(i + 1), 1.0), 0.18 * r, 0.18 * r, bd || m); R.off();
    R.on(0.3, T >= 3 ? 0 : -0.07); for (let i = 0; i < n; i++) { const l = 1.44 + Math.sin(i / (n - 1) * PI) * 0.1 - (T === 1 && (i === 5 || i === 6) ? 0.3 - (i - 5) * 0.12 : 0), b = Math.sin(J.beat * PI / 2 - i * 0.3) * 0.03 * (T >= 3 ? 1 : 0); R.limb(P(th(i), 1.08), P(th(i) + 0.14 + b, l), 0.18 * r, 0.24 * r, T >= 3 ? CRIM : m, i % 2 ? -0.13 : 0.05); } R.off(); R.layer('head');
    if (T < 3) split(R, T, [F(0.1, 0.8, 0.62), F(0.3, 0.84, 0.36), F(0.12, 0.92, 0.1), F(0.26, 0.9, -0.2)], 6); if (T === 1) mossy(R, [[F(-0.5, -0.5, 0.78), 3, 4]]); }
  function statueBody(R, J) { const { b, T, C, P } = J, m = STATUE[T], bd = BANDC[T]; trunk(R, J, m, { chest: 1.02 }); cuirass(R, J, { m, abs: 1, rim: bd || m, t: 0.05 });
    R.on(1.6, 0.02, 1); R.lift = 1; for (const d of [-1, 1]) { const F = shoulderF(J, d); R.limb(C.at(0.4 * b, d * 6 * b, 12.4), F.at(0, -2 * b, 2.4 * b), 5.4 * b, 6 * b, m); } R.off(); R.lift = 0; // the shoulders grow out of the neck
    const g = (a, t) => girth(J, a, t, 14.4 * b, 18 * b), cr = (...l) => split(R, T, l.map(([a, t]) => g(a, t))); cr([0.86, 1.3], [0.66, 1.12], [0.84, 0.96], [0.62, 0.8], [0.74, 0.62]); cr([PI - 0.5, 1.3], [PI - 0.3, 1.08], [PI - 0.56, 0.9], [PI - 0.36, 0.7]); if (T < 3) cr([-0.95, 1.0], [-0.72, 0.84], [-0.86, 0.66], [-0.62, 0.48]); if (T === 1) { cr([-0.72, 0.84], [-0.44, 0.78]); cr([PI + 0.9, 1.1], [PI + 0.6, 0.9], [PI + 0.76, 0.7]); }
    if (J.q.crk > 0) { const k = J.q.crk, more = (...l) => { const n = (l.length - 1) * k, P2 = l.slice(0, Math.floor(n) + 1), i = P2.length - 1, f = n - i; if (l[i + 1] && f > 0.1) P2.push([mixn(l[i][0], l[i + 1][0], f), mixn(l[i][1], l[i + 1][1], f)]); if (P2.length > 1) R.line(P2.map(([a, t]) => g(a, t)), k > 0.6 ? 1.8 : 1, 0, -0.5, { tol: 9 }); }; more([0.1, 1.24], [0.26, 1.1], [0.02, 0.96], [0.2, 0.8], [-0.04, 0.62], [0.1, 0.44]); more([1.3, 1.16], [1.12, 1.0], [1.36, 0.84], [1.16, 0.66], [1.3, 0.5]); more([-0.6, 1.26], [-0.42, 1.06], [-0.66, 0.92], [-0.4, 0.74], [-0.56, 0.56]); more([PI + 0.1, 1.24], [PI - 0.1, 1.04], [PI + 0.14, 0.86], [PI - 0.06, 0.66]); } // (he breaks)
    if (T >= 2) { for (const [d, i] of [[-1, 0], [1, 1]]) rune(R, T, i, (u, v) => C.at(15.6 * b, d * 8.4 * b + u, 3 + v)); rune(R, T, 2, (u, v) => C.at(-15 * b, -u, 1 + v), 1.5, 9); for (const d of [-1, 1]) rune(R, T, 3, (u, v) => C.at(-13 * b, d * 10 * b - u, 4 + v), 0.8, 9); }
    skirt(R, J, { m, t: -0.16, len: 16, folds: 12, fold: 0.6, flare: 0.16 }); strips(R, J, { at: [0, 0.5, -0.5, 1.0, -1.0, 1.5, -1.5, 2.05, -2.05, 2.6, -2.6, PI], m, tip: bd || m, stud: bd || m, studs: [0.78], w: 3.7, len: 13, t: 0.0 });
    belt(R, J, 2.1, bd || m, bd ? 0 : 0.06); const bk = waist(J, 0, 2.6 * b); R.on(0, 0.04); R.lift = 4; ELL(R, frame(bk, 0, 0), [0, 0, 0], [2.4, 5.4, 5], (x, z, y) => (z * z + y * y > 0.46 ? [bd || m, 0.1] : T >= 2 ? [LIGHT[T], 0.4 + 0.5 * x * (1 - z * 0.4 + y * 0.3) - 0.2] : [m, -0.14])); R.off(); R.lift = 0;
    if (T >= 3) { const G0 = frame(C.at(15.4 * b, 0, 8.4), J.q.tw, J.pit); R.on(0, 0.04); ELL(R, G0, [0, 0, 0], [2.4, 4.8, 4.8], (x, z, y) => (z * z + y * y > 0.4 ? [GOLD, 0.12] : [SAPH, 0.12])); R.off(); }
    if (T === 1) mossy(R, [[waist(J, -0.7, 2 * b), 3.2, 8], [C.at(-11 * b, 6 * b, 11), 4, 12]]); }
  function statueLimbs(R, J, Q, LG) { const { b, T } = J, m = STATUE[T], bd = BANDC[T];
    for (const l of LG) { R.layer(l.d > 0 ? 'legN' : 'legF'); cuff(R, l.e, l.h, 0.12, 0.94, 7.2 * b, 5.8 * b, (t) => (t < 0.1 || t > 0.86 ? [bd || m, 0.1] : m)); R.on(0, 0.05); R.lift = 1.4; R.ell(plus(l.e, l.bend, 3 * b), sc(l.bend, 3.6 * b), sc(l.sd, 5.2 * b), sc(l.ub, 5.4 * b), bd ? (x, z, y) => (z * z + y * y < 0.24 ? [bd, 0.1] : m) : m); R.off(); R.lift = 0; if (T >= 3) rune(R, T, l.d > 0 ? 1 : 0, (u, v) => plus(plus(mix(l.e, l.h, 0.56), l.fx, 6.6 * b), l.sd, u).map((x, i) => x - l.fb[i] * v), 0.8); if (T === 1 && l.d > 0) mossy(R, [[l.F(3 * b, 0, 6.4), 2.8, 3]]); if (T < 3) split(R, T, [plus(plus(l.e, l.ub, -8), l.bend, 6.4 * b), plus(plus(plus(l.e, l.ub, -12), l.bend, 7 * b), l.sd, 2), plus(plus(l.e, l.ub, -15), l.bend, 7 * b)], 7); }
    for (const q of Q) { const { e, h, d, k } = q, F = shoulderF(J, d); R.layer(d > 0 ? 'armN' : 'armF'); cuff(R, e, h, 0.38, 0.88, 7 * k, 5.9 * k, (t) => (t < 0.16 || t > 0.84 ? [bd || m, 0.1] : m)); if (T >= 2) { const o = unit(plus([0.35, d, 0.3], q.fb, -dot3([0.35, d, 0.3], q.fb))), s = cross(o, q.fb); rune(R, T, d > 0 ? 2 : 3, (u, v) => plus(plus(plus(mix(e, h, 0.62), o, 6.2 * k), s, u), q.fb, -v), 0.7); }
      dome(R, F, [0, 1.6 * b, -4 * b], [9.4 * b, 7.8 * b, 7 * b], m, bd || m, 0, -0.06); dome(R, F, [0, 0.2 * b, -0.4 * b], [9.9 * b, 8.8 * b, 7.6 * b], m, bd || m, 0.03); if (T >= 2) rune(R, T, d > 0 ? 0 : 1, (u, v) => F.at(u * d * -1, 8.8 * b, 3.4 * b + v), 0.86, 7); if (T < 3) split(R, T, [F.at(-5 * b, 4 * b, 8 * b), F.at(-3 * b, 7 * b, 6 * b), F.at(-5 * b, 9 * b, 3.4 * b)], 6); if (T === 1) mossy(R, [[F.at(d > 0 ? 1 * b : -3 * b, 1 * b, 8.4 * b), d > 0 ? 4.6 : 3.6, 6 + d]]); } }
  // the maul: a block of the same stone on a dark haft, bound in gold
  const slabOf = (R, c, x, y, z, m, t = 0) => { const A3 = [x, y, z], p = (e) => [0, 1, 2].map((q) => c[q] + x[q] * e[0] + y[q] * e[1] + z[q] * e[2]); for (let a = 0; a < 3; a++) { const n = R.dir(A3[a]), v = n[2] / (len(n) || 1); if (Math.abs(v) < 0.09) continue; const g = v > 0 ? 1 : -1, u = (a + 1) % 3, w = (a + 2) % 3, f = (i, k) => { const e = [0, 0, 0]; e[a] = g; e[u] = i; e[w] = k; return p(e); }; R.quad(f(-1, -1), f(1, -1), f(1, 1), f(-1, 1), m, t); } }; // (only the sides turned to you)
  // (one long haft for two hands and a head like an anvil: weathered and lashed with rope; then bound in bronze; then in gold, his light in it)
  const HAFT = mat(['#160f0e', '#281a15', '#3e2a1f', '#573c2b', '#70503a', '#8d6a4e', '#b4906c']);
  function statueMaul(R, J) { const { b, T } = J, h = J.gripR, d = J.wd, s1 = J.q.slide || 0, sl = (J.q.gap || 1) < 0 ? 9 : 0, L = 47 + sl * 0.6 + s1, U = -33 + sl + s1, k = 1.02 * R.K(plus(h, d, L)), ro = J.q.roll || 0, B0 = broad(R, d, [1, 0, -0.6]), B = ro ? { n: plus(sc(B0.n, Math.cos(ro)), B0.q, Math.sin(ro)), q: plus(sc(B0.q, Math.cos(ro)), B0.n, -Math.sin(ro)) } : B0 /* (slide: how far the haft has gone on through his fists; roll: the head turned about it, to show the face it strikes with) */, m = STATUE[T], M2 = T >= 3 ? GOLD : T === 2 ? BRONZE : IRON, at = (l, n = 0, q = 0) => plus(plus(plus(h, d, l), B.n, n * k), B.q, q * k), box = (l, n, hn, hd, hq, mm, t) => slabOf(R, at(l, n), sc(B.n, hn * k), sc(d, hd * k), sc(B.q, hq * k), mm, t); R.layer('weaponN');
    const wrap = (l) => ((l -= s1), sl ? l > -9 && l < 25 : l > -21 && l < 9); cuff(R, at(U), at(L), 0, 1, 2.6 * b, 2.6 * b, (t) => { const l = U + t * (L - U); return wrap(l) ? (((l + 40) / 2.7 | 0) % 2 ? DARKL : [LEATHER, -0.02]) : l > L - 20 && l < L - 16 ? [M2, 0.06] : HAFT; }); stud(R, at(U), 4 * b, T === 1 ? m : M2, 0.03);
    R.on(0); box(L, 0, 15, 9, 9, m); for (const s of [-1, 1]) box(L, s * 16, 1.8, 7.2, 7.2, m, 0.06); R.off();
    if (T === 1) { R.on(0, -0.02, 1); for (const s of [-1, 1]) for (const o of [-1.5, 1.5]) box(L, s * 5.4 + o, 1.1, 9.7, 9.7, ROPE, o > 0 ? -0.12 : -0.26); R.off(); split(R, T, [at(L + 8, 11, 9.2), at(L + 3, 9, 9.4), at(L - 1, 12, 9.4), at(L - 6, 10, 9.2)], 7); split(R, T, [at(L - 8, -13, 9.2), at(L - 3, -10.4, 9.4), at(L + 1, -13, 9.4)], 7); mossy(R, [[at(L + 8, -9, 3), 3.6, 5]]); }
    else { R.on(0, 0.04, 1); for (const s of [-1, 1]) box(L, s * 9.6, 2.1, 9.9, 9.9, M2); R.off(); R.on(0, 0.04, 1); box(L + 9.8, 0, 4.4, 1.9, 4.4, M2); R.off(); const G0 = at(L, 0, 9.2), r = T >= 3 ? 5.4 : 4.6; R.on(0, 0.04); R.ell(G0, sc(B.n, r * k), sc(d, r * k), sc(B.q, 2.4 * k), (x, y) => (x * x + y * y > 0.42 ? [M2, 0.1] : [LIGHT[T], 0.5 - y * 0.3 + x * -0.3])); R.off(); }
    J.grip = [at(U), at(L + 8), 3.4]; }
  // his blow with it: both hands on the haft, up over the helm and down
  BLOW.maul = { W: { hR: [-0.2, -0.32, 0.82], wd: [-0.66, 0.1, 0.72], hL: [0.3, 0.3, 0.6], lean: -6, tw: 0.12, fR: -4, fL: 8 }, M: { hR: [0.7, -0.36, 0.34], wd: [0.6, 0.05, 0.76], hL: [0.6, 0.3, 0.1], lean: 4, tw: 0, cr: 2, fR: 7, fL: -5 }, B: { hR: [0.5, -0.3, -0.74], wd: [0.98, 0, -0.18], hL: [0.5, 0.3, -0.6], lean: 10, tw: -0.12, cr: 6, fR: 12, fL: -10 }, F: { hR: [0.44, -0.32, -0.78], wd: [0.92, -0.06, -0.38], hL: [0.4, 0.3, -0.7], lean: 9, tw: -0.12, cr: 7, fR: 12, fL: -10 },
    e: { W: { hR: [-0.3, -0.24, 0.8], wd: [-0.8, 0.05, 0.6] }, B: { hR: [0.48, 0.14, -0.78], wd: [0.99, 0.04, 0.0], fR: 15, fL: -12 } },
    s: { W: { hR: [-0.1, -0.3, 0.86], wd: [-0.3, 0.74, 0.6] }, M: { hR: [0.66, -0.1, 0.02], wd: [0.4, 0.72, 0.56] }, B: { hR: [0.62, -0.3, -0.5], wd: [0.6, 0.34, -0.72] }, F: { hR: [0.5, -0.36, -0.66], wd: [0.56, 0.2, -0.8] } },
    se: { W: { wd: [-0.7, 0.34, 0.62] }, B: { hR: [0.46, -0.26, -0.76], wd: [0.9, -0.42, 0.0] }, F: { hR: [0.42, -0.3, -0.8], wd: [0.86, -0.42, -0.26] } },
    ne: { W: { hR: [-0.2, -0.1, 0.86], wd: [-0.05, 0.62, 0.78] }, M: { hR: [0.6, 0.3, 0.45], wd: [0.6, 0.36, 0.72] }, B: { hR: [0.42, 0.44, -0.74], wd: [0.86, 0.5, 0.02] }, F: { hR: [0.36, 0.4, -0.8], wd: [0.84, 0.5, -0.14] } },
    n: { W: { hR: [-0.1, 0.0, 0.9], wd: [-0.2, 0.68, 0.7] }, M: { hR: [0.35, 0.6, 0.6], wd: [0.4, 0.45, 0.8] }, B: { hR: [0.24, 0.6, -0.64], wd: [0.6, 0.78, 0.14], side: 2 }, F: { hR: [0.2, 0.54, -0.74], wd: [0.6, 0.78, -0.02] } } };
  // the same into the ground right before him, for a shorter weapon: its head goes all the way down
  BLOW.pound = over(BLOW.maul, { W: { hR: [-0.16, -0.3, 0.86], wd: [-0.6, 0.1, 0.78] }, B: { hR: [0.62, -0.28, -0.56], wd: [0.86, 0, -0.5], lean: 13, cr: 9 }, F: { hR: [0.56, -0.3, -0.62], wd: [0.8, -0.04, -0.58], lean: 12, cr: 9 }, e: { B: { hR: [0.62, 0.1, -0.56], wd: [0.88, 0.04, -0.46] }, F: { hR: [0.56, 0.06, -0.62], wd: [0.82, 0, -0.56] } }, s: { B: { hR: [0.68, -0.3, -0.4] }, F: { hR: [0.6, -0.34, -0.52] } }, se: { B: { hR: [0.62, -0.26, -0.56], wd: [0.82, -0.3, -0.46] }, F: { hR: [0.56, -0.3, -0.62], wd: [0.78, -0.3, -0.54] } }, ne: { B: { hR: [0.56, 0.4, -0.56], wd: [0.78, 0.4, -0.46] }, F: { hR: [0.5, 0.36, -0.62], wd: [0.74, 0.4, -0.52] } }, n: { B: { hR: [0.34, 0.74, -0.42], wd: [0.52, 0.84, -0.14], side: 3 }, F: { hR: [0.28, 0.7, -0.52], wd: [0.5, 0.84, -0.22], side: 3 } } });
  BLOW.quake = over(BLOW.maul, { B: { wd: [0.86, 0, -0.5], lean: 14, cr: 13 }, F: { wd: [0.84, -0.06, -0.54], lean: 13, cr: 13 }, e: { B: { hR: [0.46, 0.14, -0.8], wd: [0.86, 0.04, -0.5] }, F: { hR: [0.44, 0.1, -0.82], wd: [0.84, 0, -0.54] } }, se: { B: { wd: [0.8, -0.4, -0.44] }, F: { wd: [0.78, -0.4, -0.5] } }, ne: { B: { wd: [0.76, 0.46, -0.42] }, F: { wd: [0.74, 0.46, -0.48] } }, n: { B: { wd: [0.54, 0.78, -0.32] }, F: { wd: [0.54, 0.76, -0.38] } } }); // (the Colossus: its block of stone right on the ground)
  // The Colossus and his greathammer (user, 28 Dec: "Give some love to the animations of the colossus"): tons of stone behind every blow. He gathers himself, the head of the hammer lags behind his body, it comes in fast, and it takes him
  // a while to get it back. crush: up over the helm and down into the ground, at the hammer's length; hew: flat from his right round to the front, his hips first; heft: along the ground and up into whoever is as big as he is; drive: straight down like a
  // ram on who stands at his feet; butt: the end of the haft into the belly of a big one who has come too close; loft: up at what flies. (how far off he stands goes by js/reach.js, 'colossus': the hammer in these pictures as it lands;
  // another pose, and that has to be measured again). Which one it is: js/eight/brutes.js HAMMER
  { const WC = [[0, 'R'], [0.13, 'A', 3], [0.29, 'W', 3], [0.37, 'C', 3], [0.43, 'M', 1], [0.494, 'B', 2], [0.57, 'D', 3], [0.68, 'D', 3], [0.84, 'F', 3], [1, 'R', 3]]; // (A: gathered, W: drawn back, C: as far back as it goes, M: on its way, B: it lands, D: it has settled, F: on the way home)
    BLOW.crush = { more: 'ACD', when: WC, A: { hR: [0.5, -0.24, -0.62], wd: [0.88, 0.04, 0.44], lean: 7, tw: -0.1, hy: -0.04, cr: 7, fR: -3, fL: 5, nod: 0.12 }, W: { hR: [-0.06, -0.26, 0.92], wd: [-0.62, 0.06, 0.78], lean: -7, tw: 0.16, hy: 0.06, cr: 1, fR: -9, fL: 10, uL: 6, tiL: -0.2, slide: 6, nod: -0.16 }, C: { hR: [-0.2, -0.28, 0.86], wd: [-0.97, 0.04, 0.22], lean: -11, tw: 0.2, hy: 0.1, cr: 3, fR: -10, fL: 14, uL: 10, tiL: -0.24, slide: 8, nod: -0.22 },
      M: { hR: [0.5, -0.3, 0.72], wd: [0.42, 0.02, 0.91], lean: 4, tw: 0, hy: 0, cr: 3, fR: -10, fL: 21, uL: 2, slide: 8, nod: 0 }, B: { hR: [0.66, -0.28, -0.44], wd: [0.89, 0, -0.45], lean: 17, tw: -0.14, hy: -0.1, cr: 12, fR: -12, fL: 23, tiR: 0.42, slide: 8, nod: 0.26 }, D: { hR: [0.62, -0.28, -0.46], wd: [0.9, 0, -0.43], lean: 16, tw: -0.12, hy: -0.08, cr: 14, fR: -12, fL: 23, tiR: 0.36, slide: 8, nod: 0.3 }, F: { hR: [0.42, -0.28, -0.62], wd: [0.92, 0, -0.38], lean: 9, tw: -0.04, hy: 0, cr: 8, fR: -8, fL: 15, slide: 4, nod: 0.14 },
      e: { B: { hR: [0.66, 0.1, -0.44] }, D: { hR: [0.62, 0.1, -0.46] }, F: { hR: [0.42, 0, -0.62] } },
      s: { A: { hR: [0.5, -0.1, -0.5], wd: [0.3, 0.7, 0.5] }, W: { hR: [-0.06, -0.24, 0.9], wd: [-0.3, 0.7, 0.62] }, C: { hR: [-0.16, -0.26, 0.86], wd: [-0.6, 0.66, 0.3] }, M: { hR: [0.6, -0.16, 0.3], wd: [0.4, 0.6, 0.68] }, B: { hR: [0.66, -0.26, -0.4], wd: [0.72, 0.3, -0.62] }, D: { hR: [0.62, -0.28, -0.44], wd: [0.7, 0.3, -0.64] }, F: { hR: [0.5, -0.26, -0.56], wd: [0.5, 0.56, -0.3] } },
      se: { A: { wd: [0.84, -0.3, 0.42] }, W: { wd: [-0.62, 0.3, 0.74] }, C: { wd: [-0.86, 0.34, 0.3] }, B: { hR: [0.6, -0.24, -0.46], wd: [0.84, -0.34, -0.42] }, D: { hR: [0.56, -0.24, -0.5], wd: [0.84, -0.36, -0.4] }, F: { hR: [0.44, -0.26, -0.64], wd: [0.84, -0.42, -0.3] } },
      ne: { A: { hR: [0.5, 0.2, -0.5], wd: [0.74, 0.46, 0.42] }, W: { hR: [-0.1, 0, 0.9], wd: [-0.2, 0.62, 0.76] }, C: { hR: [-0.2, 0, 0.88], wd: [-0.5, 0.66, 0.5] }, M: { hR: [0.5, 0.26, 0.6], wd: [0.56, 0.4, 0.72] }, B: { hR: [0.56, 0.4, -0.42], wd: [0.8, 0.42, -0.4] }, D: { hR: [0.54, 0.4, -0.46], wd: [0.8, 0.42, -0.38] }, F: { hR: [0.4, 0.3, -0.6], wd: [0.8, 0.5, -0.24] } },
      n: { A: { hR: [0.4, 0.4, -0.5], wd: [0.4, 0.74, 0.4] }, W: { hR: [-0.06, 0.04, 0.92], wd: [-0.2, 0.7, 0.68] }, C: { hR: [-0.14, 0.04, 0.9], wd: [-0.4, 0.8, 0.44] }, M: { hR: [0.36, 0.5, 0.6], wd: [0.4, 0.5, 0.76] }, B: { hR: [0.46, 0.6, -0.34], wd: [0.82, 0.52, -0.24], side: 3 }, D: { hR: [0.44, 0.6, -0.38], wd: [0.82, 0.54, -0.2], side: 3 }, F: { hR: [0.3, 0.56, -0.5], wd: [0.5, 0.84, 0.06], side: 1 } } };
    BLOW.hew = { more: 'ACD', when: [[0, 'R'], [0.13, 'A', 3], [0.29, 'W', 3], [0.37, 'C', 3], [0.43, 'M', 1], [0.494, 'B', 2], [0.6, 'D', 2], [0.76, 'F', 3], [0.8, 'F', 3], [1, 'R', 3]], A: { hR: [0.4, 0.2, -0.6], wd: [0.6, 0.6, 0.4], lean: 4, tw: 0.24, hy: 0.1, cr: 6, fR: -6, fL: 8 }, W: { hR: [-0.3, 0.5, -0.2], wd: [-0.7, 0.62, 0.3], lean: -1, tw: 0.86, hy: 0.34, cr: 6, fR: -11, fL: 12, roll: 0.3, slide: 6, look: -0.5 }, C: { hR: [-0.4, 0.44, -0.14], wd: [-0.94, 0.28, 0.2], lean: -4, tw: 1.08, hy: 0.44, cr: 8, fR: -12, fL: 14, roll: 0.4, slide: 8, look: -0.66 },
      M: { hR: [0.4, 0.62, -0.3], wd: [0.3, 0.94, -0.02], lean: 4, tw: 0.24, hy: -0.16, cr: 8, fR: -10, fL: 18, roll: 0.5, slide: 9, look: 0 }, B: { hR: [0.76, 0.06, -0.3], wd: [0.99, 0.06, -0.06], lean: 11, tw: -0.24, hy: -0.4, cr: 9, fR: -10, fL: 19, tiR: 0.36, roll: 0.5, slide: 9, look: 0.1 }, D: { hR: [0.58, -0.44, -0.24], wd: [0.52, -0.84, 0.06], lean: 9, tw: -0.8, hy: -0.46, cr: 8, fR: -9, fL: 19, tiR: 0.4, roll: 0.4, slide: 9, look: 0.5 }, F: { hR: [0.42, -0.6, -0.14], wd: [0.08, -0.96, 0.24], lean: 6, tw: -0.98, hy: -0.4, cr: 7, fR: -8, fL: 17, tiR: 0.3, roll: 0.2, slide: 6, look: 0.7 },
      s: { W: { hR: [-0.1, 0.72, -0.1], wd: [-0.3, 0.9, 0.3], side: 3 }, C: { hR: [-0.2, 0.7, -0.06], wd: [-0.46, 0.84, 0.26], side: 4 }, M: { hR: [0.56, 0.5, -0.3], wd: [0.6, 0.8, -0.1] }, B: { hR: [0.72, 0.02, -0.34], wd: [0.9, 0.24, -0.34], side: -1 }, D: { hR: [0.5, -0.5, -0.26], wd: [0.5, -0.84, -0.1], side: -3 }, F: { hR: [0.36, -0.66, -0.1], wd: [0.1, -0.97, 0.2], side: -3 } },
      se: { B: { hR: [0.74, 0.02, -0.32], wd: [0.98, 0, -0.14] } },
      ne: { B: { hR: [0.7, 0.24, -0.24], wd: [0.95, 0.26, 0.04] }, D: { hR: [0.6, -0.2, -0.14], wd: [0.72, -0.62, 0.2] }, F: { hR: [0.5, -0.5, 0.06], wd: [0.3, -0.88, 0.36] } },
      n: { W: { hR: [-0.3, 0.7, -0.1], wd: [-0.4, 0.86, 0.3], side: 3 }, C: { hR: [-0.36, 0.7, -0.06], wd: [-0.6, 0.76, 0.24], side: 4 }, M: { hR: [0.3, 0.8, -0.1], wd: [0.3, 0.94, 0.06] }, B: { hR: [0.56, 0.5, -0.08], wd: [0.86, 0.46, 0.14] }, D: { hR: [0.56, -0.3, 0.02], wd: [0.6, -0.72, 0.3], side: -2 }, F: { hR: [0.4, -0.6, 0.1], wd: [0.2, -0.94, 0.3], side: -3 } } };
    BLOW.heft = { more: 'ACD', when: [[0, 'R'], [0.13, 'A', 3], [0.29, 'W', 3], [0.37, 'C', 3], [0.43, 'M', 1], [0.494, 'B', 2], [0.6, 'D', 2], [0.76, 'F', 3], [0.8, 'F', 3], [1, 'R', 3]], A: { hR: [0.44, 0.1, -0.7], wd: [0.7, 0.3, 0.2], lean: 6, tw: 0.2, hy: 0.06, cr: 9, fR: -6, fL: 8, nod: 0.1 }, W: { hR: [-0.3, 0.36, -0.46], wd: [-0.84, 0.3, -0.4], lean: 7, tw: 0.8, hy: 0.3, cr: 12, fR: -12, fL: 13, slide: 4, look: -0.4, nod: 0.12 }, C: { hR: [-0.42, 0.34, -0.36], wd: [-0.96, 0.2, -0.2], lean: 5, tw: 1, hy: 0.38, cr: 14, fR: -13, fL: 15, slide: 5, look: -0.6, nod: 0.12 },
      M: { hR: [0.26, 0.3, -0.36], wd: [0.24, 0.3, -0.92], lean: 9, tw: 0.24, hy: -0.1, cr: 10, fR: -12, fL: 19, slide: 0, look: 0, nod: 0.2 }, B: { hR: [0.72, 0.0, -0.36], wd: [0.98, 0, 0.12], lean: 8, tw: -0.14, hy: -0.3, cr: 5, fR: -12, fL: 20, tiR: 0.4, slide: 7, nod: -0.06 }, D: { hR: [0.6, -0.12, 0.42], wd: [0.5, -0.1, 0.86], lean: -1, tw: -0.3, hy: -0.34, cr: -1, fR: -12, fL: 20, tiR: 0.5, slide: 7, nod: -0.24 }, F: { hR: [0.36, -0.2, 0.7], wd: [-0.1, -0.16, 0.98], lean: -5, tw: -0.34, hy: -0.3, cr: 0, fR: -11, fL: 18, tiR: 0.3, slide: 5, nod: -0.24 },
      s: { W: { hR: [-0.1, 0.62, -0.4], wd: [-0.3, 0.9, -0.24], side: 3 }, C: { hR: [-0.16, 0.66, -0.34], wd: [-0.44, 0.88, -0.1], side: 4 }, M: { hR: [0.3, 0.36, -0.36], wd: [0.4, 0.5, -0.76] }, B: { hR: [0.7, 0.04, -0.3], wd: [0.86, 0.36, -0.3] }, D: { hR: [0.56, -0.14, 0.36], wd: [0.44, 0.5, 0.74] }, F: { hR: [0.36, -0.2, 0.66], wd: [0.0, 0.56, 0.83] } },
      se: { B: { hR: [0.7, 0.0, -0.36], wd: [0.98, -0.14, 0.04] }, D: { wd: [0.5, -0.24, 0.83] }, F: { wd: [-0.1, -0.1, 0.98] } },
      ne: { W: { hR: [-0.2, 0.6, -0.4], wd: [-0.7, 0.6, -0.34] }, C: { hR: [-0.3, 0.6, -0.34], wd: [-0.84, 0.5, -0.16] }, M: { hR: [0.2, 0.5, -0.36], wd: [0.2, 0.5, -0.84] }, B: { hR: [0.6, 0.36, -0.3], wd: [0.88, 0.42, 0.2] }, D: { hR: [0.5, 0.3, 0.4], wd: [0.5, 0.36, 0.78] }, F: { hR: [0.3, 0.16, 0.7], wd: [0.0, 0.3, 0.95] } },
      n: { W: { hR: [-0.2, 0.72, -0.4], wd: [-0.4, 0.86, -0.3], side: 3 }, C: { hR: [-0.26, 0.74, -0.34], wd: [-0.54, 0.82, -0.14], side: 4 }, M: { hR: [0.1, 0.76, -0.3], wd: [0.1, 0.8, -0.6], side: 3 }, B: { hR: [0.4, 0.66, -0.2], wd: [0.66, 0.72, 0.24], side: 2 }, D: { hR: [0.36, 0.56, 0.4], wd: [0.4, 0.5, 0.78] }, F: { hR: [0.2, 0.3, 0.72], wd: [0, 0.5, 0.88] } } };
    BLOW.loft = over(BLOW.heft, { B: { hR: [0.5, 0, 0.4], wd: [0.66, 0, 0.76], lean: 3, cr: -1, slide: 9, nod: -0.3 }, D: { hR: [0.34, -0.14, 0.8], wd: [0.16, -0.1, 0.98], lean: -4 }, s: { B: { hR: [0.5, 0, 0.36], wd: [0.5, 0.4, 0.7] }, D: { hR: [0.36, -0.14, 0.7], wd: [0.1, 0.56, 0.82] } }, se: { B: { hR: [0.5, -0.04, 0.4], wd: [0.66, -0.2, 0.74] }, D: { wd: [0.16, -0.2, 0.96] } }, ne: { B: { hR: [0.46, 0.26, 0.4], wd: [0.6, 0.36, 0.72] }, D: { hR: [0.3, 0.2, 0.76], wd: [0.16, 0.36, 0.92] } }, n: { B: { hR: [0.36, 0.56, 0.4], wd: [0.44, 0.6, 0.7] }, D: { hR: [0.24, 0.4, 0.72], wd: [0.1, 0.56, 0.84] } } });
    BLOW.drive = over(BLOW.crush, { A: { hR: [0.46, -0.2, -0.4], wd: [0.74, 0, 0.3] }, W: { hR: [0.32, -0.16, 0.74], wd: [0.34, 0, -0.94], lean: -4, uL: 0, tiL: 0, fL: 9, slide: -4, cr: 0, nod: 0.1 }, C: { hR: [0.26, -0.16, 0.9], wd: [0.24, 0, -0.97], lean: -6, uL: 0, tiL: 0, fL: 9, slide: -4, cr: -2, tiR: 0.2, nod: 0.16 }, M: { hR: [0.44, -0.16, 0.6], wd: [0.2, 0, -0.98], lean: 3, uL: 0, fL: 11, slide: -4, cr: 3, nod: 0.24 }, B: { hR: [0.6, -0.16, -0.02], wd: [0.16, 0, -0.985], lean: 12, fR: -9, fL: 13, slide: -4, cr: 12, nod: 0.36 }, D: { hR: [0.58, -0.16, -0.06], wd: [0.16, 0, -0.985], lean: 13, fR: -9, fL: 13, slide: -4, cr: 13, nod: 0.4 }, F: { hR: [0.48, -0.2, -0.1], wd: [0.5, 0, -0.86], lean: 6, slide: -2, cr: 5 },
      e: { B: { hR: [0.6, -0.1, -0.02] }, D: { hR: [0.58, -0.1, -0.06] }, F: { hR: [0.48, -0.1, -0.1] } }, s: { A: { hR: [0.5, 0, -0.4], wd: [0.4, 0.5, 0.3] }, W: { hR: [0.32, 0, 0.7], wd: [0.3, 0.12, -0.94] }, C: { hR: [0.26, 0, 0.86], wd: [0.2, 0.1, -0.97] }, M: { hR: [0.44, 0, 0.56], wd: [0.2, 0.1, -0.97] }, B: { hR: [0.62, 0, -0.02], wd: [0.2, 0.08, -0.97] }, D: { hR: [0.6, 0, -0.06], wd: [0.2, 0.08, -0.97] }, F: { hR: [0.5, 0, -0.1], wd: [0.4, 0.3, -0.84] } }, se: { A: { wd: [0.74, -0.2, 0.3] }, W: { wd: [0.34, 0, -0.94] }, C: { wd: [0.24, 0, -0.97] }, B: { hR: [0.6, -0.12, -0.02], wd: [0.16, 0, -0.985] }, D: { hR: [0.58, -0.12, -0.06], wd: [0.16, 0, -0.985] }, F: { hR: [0.48, -0.16, -0.1], wd: [0.5, -0.1, -0.84] } },
      ne: { A: { hR: [0.5, 0.2, -0.4], wd: [0.6, 0.4, 0.3] }, W: { hR: [0.32, 0.3, 0.7], wd: [0.34, 0.2, -0.9] }, C: { hR: [0.28, 0.3, 0.86], wd: [0.26, 0.2, -0.94] }, M: { hR: [0.44, 0.36, 0.5], wd: [0.24, 0.24, -0.94] }, B: { hR: [0.54, 0.4, -0.02], wd: [0.22, 0.24, -0.94] }, D: { hR: [0.52, 0.4, -0.06], wd: [0.22, 0.24, -0.94] }, F: { hR: [0.46, 0.36, -0.1], wd: [0.5, 0.4, -0.74] } }, n: { A: { hR: [0.4, 0.4, -0.4], wd: [0.4, 0.66, 0.3] }, W: { hR: [0.2, 0.5, 0.66], wd: [0.2, 0.4, -0.88] }, C: { hR: [0.16, 0.5, 0.8], wd: [0.16, 0.36, -0.9] }, M: { hR: [0.3, 0.6, 0.46], wd: [0.2, 0.4, -0.88] }, B: { hR: [0.4, 0.7, 0], wd: [0.24, 0.42, -0.86], side: 3 }, D: { hR: [0.38, 0.7, -0.04], wd: [0.24, 0.42, -0.86], side: 3 }, F: { hR: [0.36, 0.6, -0.1], wd: [0.4, 0.66, -0.6], side: 2 } } });
    BLOW.butt = { more: 'ACD', when: WC, A: { hR: [0.4, 0.1, -0.5], wd: [0.2, 0.3, 0.9], lean: 2, tw: 0.2, hy: 0.06, cr: 5, fR: -4, fL: 8 }, W: { hR: [-0.02, 0.24, -0.24], wd: [-0.84, 0.24, 0.48], lean: -4, tw: 0.56, hy: 0.2, cr: 6, fR: -10, fL: 11, uL: 4, slide: 3 }, C: { hR: [-0.14, 0.24, -0.2], wd: [-0.9, 0.2, 0.36], lean: -7, tw: 0.7, hy: 0.28, cr: 8, fR: -12, fL: 15, uL: 7, slide: 3 }, M: { hR: [0.34, 0.12, -0.16], wd: [-0.94, 0.12, 0.3], lean: 3, tw: 0.2, hy: 0, cr: 7, fR: -12, fL: 21, uL: 1, slide: 0 }, B: { hR: [0.82, 0, -0.1], wd: [-0.97, 0.04, 0.22], lean: 14, tw: -0.3, hy: -0.2, cr: 9, fR: -13, fL: 24, tiR: 0.5, slide: -3 }, D: { hR: [0.78, 0, -0.12], wd: [-0.97, 0.06, 0.24], lean: 13, tw: -0.26, hy: -0.18, cr: 10, fR: -13, fL: 24, tiR: 0.46, slide: -3 }, F: { hR: [0.4, 0.06, -0.24], wd: [-0.7, 0.2, 0.68], lean: 6, tw: 0.1, hy: 0, cr: 6, fR: -9, fL: 16, slide: 0 } };
    // doom: the Titan Slam: down onto his knees with the hammer to gather himself, up on his toes with it as high as he can reach, hanging there a moment, and down with all of him; doom2: the second shock (Tier 3): out of where he crouches, not so high,
    // and down again. quake: the quick one, when they are all round him. fall: his death: it goes through him, the light in him goes out, he comes down on a knee over his hammer; then he breaks up (js/deaths.js)
    const T0 = { A: { hR: [0.5, -0.24, -0.72], wd: [0.9, 0.02, 0.1], lean: 13, tw: 0, hy: 0, cr: 16, fR: -8, fL: 10, nod: 0.3 }, W: { hR: [0.22, -0.26, 0.8], wd: [0.16, 0, 0.98], lean: -1, tw: 0, hy: 0, cr: 1, fR: -9, fL: 11, slide: 6, nod: -0.14 }, C: { hR: [0.02, -0.26, 0.97], wd: [-0.36, 0, 0.93], lean: -8, tw: 0.04, hy: 0, cr: -4, fR: -9, fL: 12, tiR: 0.5, tiL: 0.4, slide: 10, nod: -0.3 }, M: { hR: [0.56, -0.28, 0.62], wd: [0.64, 0, 0.77], lean: 9, tw: 0, hy: 0, cr: 4, fR: -11, fL: 18, tiR: 0.4, slide: 9, nod: 0.1 },
      B: { hR: [0.56, -0.28, -0.5], wd: [0.88, 0, -0.47], lean: 24, tw: 0, hy: 0, cr: 21, fR: -15, fL: 22, tiR: 0.7, slide: 8, nod: 0.3 }, D: { hR: [0.54, -0.28, -0.52], wd: [0.89, 0, -0.46], lean: 23, tw: 0, hy: 0, cr: 22, fR: -15, fL: 22, tiR: 0.66, slide: 8, nod: 0.36 }, F: { hR: [0.46, -0.28, -0.64], wd: [0.9, 0, -0.42], lean: 13, tw: 0, hy: 0, cr: 12, fR: -10, fL: 15, tiR: 0.2, slide: 4, nod: 0.2 } };
    const by = { e: { B: { hR: [0.56, 0.1, -0.36], wd: [0.92, 0, -0.38] }, D: { hR: [0.54, 0.1, -0.37], wd: [0.92, 0, -0.37] }, F: { hR: [0.46, 0, -0.6] } }, s: { A: { hR: [0.56, -0.1, -0.56], wd: [0.6, 0.6, -0.2] }, W: { hR: [0.22, -0.22, 0.76], wd: [0.06, 0.5, 0.86] }, C: { hR: [0.02, -0.24, 0.95], wd: [-0.3, 0.42, 0.86] }, M: { hR: [0.6, -0.2, 0.3], wd: [0.5, 0.4, 0.77] }, B: { hR: [0.62, -0.26, -0.4], wd: [0.78, 0.2, -0.6] }, D: { hR: [0.6, -0.26, -0.44], wd: [0.78, 0.2, -0.6] }, F: { hR: [0.5, -0.26, -0.56], wd: [0.6, 0.46, -0.4] } },
      se: { A: { wd: [0.84, -0.4, 0.06] }, C: { wd: [-0.36, 0.2, 0.9] }, B: { hR: [0.54, -0.26, -0.4], wd: [0.86, -0.3, -0.41] }, D: { hR: [0.52, -0.26, -0.41], wd: [0.86, -0.3, -0.4] }, F: { wd: [0.84, -0.36, -0.36] } }, ne: { A: { hR: [0.5, 0.3, -0.6], wd: [0.76, 0.5, 0.1] }, W: { hR: [0.2, 0.1, 0.8], wd: [0.2, 0.3, 0.93] }, C: { hR: [0.02, 0, 0.96], wd: [-0.1, 0.36, 0.93] }, M: { hR: [0.5, 0.26, 0.6], wd: [0.6, 0.36, 0.72] }, B: { hR: [0.54, 0.4, -0.44], wd: [0.82, 0.4, -0.42] }, D: { hR: [0.52, 0.4, -0.48], wd: [0.82, 0.4, -0.4] }, F: { hR: [0.42, 0.34, -0.6], wd: [0.8, 0.5, -0.3] } },
      n: { A: { hR: [0.4, 0.5, -0.56], wd: [0.5, 0.8, 0.06] }, W: { hR: [0.14, 0.2, 0.8], wd: [0.1, 0.44, 0.89] }, C: { hR: [0.02, 0.06, 0.95], wd: [-0.06, 0.4, 0.92] }, M: { hR: [0.36, 0.5, 0.56], wd: [0.44, 0.5, 0.74] }, B: { hR: [0.44, 0.62, -0.36], wd: [0.78, 0.56, -0.28], side: 3 }, D: { hR: [0.42, 0.62, -0.4], wd: [0.78, 0.58, -0.24], side: 3 }, F: { hR: [0.34, 0.56, -0.5], wd: [0.6, 0.76, -0.06], side: 1 } } };
    BLOW.doom = Object.assign({ more: 'ACD', when: [[0, 'R'], [0.13, 'A', 3], [0.16, 'A', 3], [0.26, 'W', 3], [0.32, 'C', 3], [0.38, 'C', 3], [0.428, 'M', 1], [0.494, 'B', 2], [0.57, 'D', 3], [0.8, 'D', 3], [0.92, 'F', 3], [1, 'R', 3]] }, T0, by);
    BLOW.doom2 = over(Object.assign({ more: 'ACD', when: [[0, 'D'], [0.08, 'D', 3], [0.26, 'W', 3], [0.36, 'C', 3], [0.43, 'M', 1], [0.494, 'B', 2], [0.57, 'D', 3], [0.76, 'D', 3], [0.9, 'F', 3], [1, 'R', 3]] }, T0, by), { W: { lean: 8, cr: 12, fL: 18, fR: -12, tiR: 0.4 }, C: { hR: [0.24, -0.26, 0.86], lean: 1, cr: 8, fL: 19, fR: -13, tiR: 0.5, tiL: 0 }, M: { cr: 8, lean: 12, fL: 20, fR: -14 } });
    BLOW.quake = over(BLOW.crush, { B: { lean: 18, cr: 16, slide: 2 }, D: { lean: 17, cr: 17, slide: 2 } });
    const K1 = { hR: [0.7, -0.1, 0.2], wd: [0.12, 0, -0.99] }; BLOW.fall = { more: 'ACD', when: [[0, 'R'], [0.13, 'W', 3], [0.32, 'A', 3], [0.42, 'A', 3], [0.62, 'M', 1], [0.74, 'B', 3], [0.88, 'D', 3], [1, 'F', 3]], W: { hR: [0.36, -0.2, -0.34], wd: [0.6, 0.1, 0.5], lean: -8, tw: 0.2, hy: 0.06, cr: 3, fR: -10, fL: 6, nod: -0.3, crk: 0.3, out: 0 }, A: { hR: [0.62, -0.16, -0.1], wd: [0.42, 0, -0.9], lean: 8, tw: 0.1, hy: 0, cr: 7, fR: -10, fL: 13, nod: 0.3, crk: 0.5, out: 0.2, slide: 2 }, C: K1, M: Object.assign({}, K1, { lean: 8, tw: 0.06, hy: 0.1, cr: 20, fR: -17, fL: 14, tiR: 0.9, nod: 0.2, crk: 0.7, out: 0.3, slide: 2 }),
      B: Object.assign({}, K1, { hR: [0.66, -0.1, 0.27], lean: 13, tw: 0.04, hy: 0.1, cr: 23, fR: -17, fL: 14, tiR: 1, nod: 0.5, crk: 0.85, out: 0.5, slide: 2 }), D: Object.assign({}, K1, { hR: [0.64, -0.1, 0.29], lean: 14, tw: 0.02, hy: 0.1, cr: 23.5, fR: -17, fL: 14, tiR: 1, nod: 0.34, crk: 1, out: 0.7, slide: 2 }), F: Object.assign({}, K1, { hR: [0.6, -0.1, 0.35], lean: 19, tw: 0, hy: 0.1, cr: 25, fR: -17, fL: 14, tiR: 1, nod: 0.85, crk: 1, out: 1, slide: 2 }),
      s: { W: { hR: [0.36, 0, -0.34], wd: [0.4, 0.5, 0.5] }, A: { hR: [0.62, 0, -0.1] } }, n: { W: { hR: [0.36, 0.3, -0.34], wd: [0.4, 0.6, 0.5] } }, ne: { W: { hR: [0.36, 0.2, -0.34], wd: [0.5, 0.4, 0.5] } } };
  }
  // his own way of standing and walking. Standing, the hammer weighs on him: its head sinks little by little and draws him after it, till he hoists it up again, and dust comes out of his joints. Walking he drops into every step, his hips go with the leg and his
  // shoulders against them, and the head of the hammer nods after it. Before the battle (p.rest, js/eight.js) he is a statue still, on guard over his hammer, which he takes up as it begins
  function statueDust(R, J, t) { const { b } = J, L = [], n = t > 0 ? 9 : 14; for (let i = 0; i < n; i++) { const u = t > 0 ? (t - 0.6 - jag(i, 61) * 0.1) / 0.28 : (J.blow * 2.6 + jag(i, 61)) % 1; if (u <= 0 || u >= 1) continue; const d = i % 2 ? 1 : -1, F = i % 3 === 2 ? mix(J.elR, J.elL, i & 1) : shoulderF(J, d).at((jag(i, 63) - 0.3) * 12 * b, (4 + jag(i, 67) * 6) * b, 4 * b); L.push([[F[0] + u * 2, F[1] + d * u * 2.4, Math.max(1, F[2] - 6 * u - 46 * u * u)], jag(i, 69) < 0.5 ? [206, 198, 182] : [160, 150, 136], 0.95 - u * 0.5]); } motes(R, L); } // (grit out of his joints)
  const GUARD = (n) => { const e = n === 'e' || n === 'se'; return { hR: [0.64, 0, 0], wd: [0.1, 0, -0.995], slide: e ? 10 : 2, at: e ? [26, 1, 72.6] : [26, 1, 59.4], lean: 2, tw: 0, hy: 0, cr: 0.5, side: 0, fR: n === 'e' ? -4 : 1, fL: n === 'e' ? 5 : 0, nod: 0.14 }; };
  function statueLive(q, { I, p, n, sw, ph, mv }) { if (p.hold) { q.hy = null; return; }
    if (mv) { const fall = (d) => Math.max(0, Math.cos(ph * 2 - d)) ** 1.5, k = fall(3.93), k2 = fall(5), k3 = Math.cos(ph * 2 - 5.6); q.cr += 1.2 + 3.2 * k; q.lean += 2 + 2.6 * k; q.tw = sw * 0.24; q.hy = -sw * 0.2; q.side -= Math.cos(ph) * 1.8; q.nod += 0.1 * k2; if (q.wd) q.wd = plus(q.wd, [0.07 * k3, -0.1 * sw, -0.13 * k3]); q.hR = plus(q.hR, [0, -0.05 * sw, -0.05 * k3]); }
    if (I) { const t = I.t, w = p.rest ? 0 : 1, sag = w * (t < 0.56 ? S1(t / 0.56) : t < 0.68 ? 1 - 1.22 * S1((t - 0.56) / 0.12) : t < 0.8 ? -0.22 * (1 - S1((t - 0.68) / 0.12)) : 0), thud = w * Math.max(0, 1 - Math.abs(t - 0.8) / 0.07); if (q.wd) q.wd = plus(q.wd, [0.16 * sag, 0, -0.34 * sag]); q.hR = plus(q.hR, [0.03 * sag, 0, -0.09 * sag]); q.lean += 3 * sag; q.cr += 1.8 * Math.max(0, sag) + 1.6 * thud; q.nod += 0.1 * sag; q.side += I.sw * 1.6 * (w || 0.3); q.hy = I.sw * 0.05 * w; q.look = (q.look || 0) * (w || 0.6); }
    if (p.rest && q.wd) { const g = S1(p.rest), a = GUARD(n), l = I ? (I.look - 0.1) * 0.12 : 0; a.nod -= l; Object.assign(q, between(q, a, g)); q.at = a.at; q.atK = g; } }
  GREAT.colossus = { size: (T) => [0, 79, 83, 87][T], tall: 0.994, faceR: 9, thick: [16, 5.4, 6.4], build: 1.16, arms: 1.04, hands: 1.16, legs: 1, legL: 0.84, hip: 42.5, trunk: 24.4, hunch: 0, waist: [11.2, 13.5], shZ: 18, shY: 6.4, footZ: 10.2, head: { r: 12, f: 3.4, y: 20.2, pitch: 0, turn: 0.26 }, seed: 91, w0: 2.4, w: 3, up0: 1.5, up: 2.1, blow: (T) => (T ? 'crush' : 'smash'), vars: { hew: 'hew', heft: 'heft', drive: 'drive', butt: 'butt', loft: 'loft' }, aoe: { slam: 'quake', doom: 'doom', doom2: 'doom2', die: 'fall' }, live: statueLive, weapon: 1, two: -15, both: 1, aside: 1, wl: 47, wr: 17, dnE: 0.24, dn: 0.62,
    rest: { hR: [0.12, 0.34, -0.9], hL: [0.24, -0.34, -0.85], hy: 0, uR: 0, uL: 0, tiR: 0, tiL: 0, slide: 0, roll: 0, look: 0 }, carry: { e: { hR: [0.44, -0.3, -0.56], wd: [0.6, 0.02, 0.8], gap: -1.1 }, s: { hR: [0.52, -0.16, -0.5], wd: [-0.1, 0.72, 0.69] }, se: { hR: [0.42, -0.28, -0.6], wd: [0.56, -0.4, 0.73], gap: -1.1 }, ne: { hR: [0.56, -0.06, -0.42], wd: [0.52, 0.42, 0.74] }, n: { hR: [0.46, 0.14, -0.44], wd: [0.12, 0.62, 0.78] } }, gait: { A: 14, up: 7, leg: 36, cad: 0.8, bob: 2.8, n: 2, f: 0, L: 18.6, fc: 2.2, z: 8, kind: 'slab', mid: 2.2 },
    paint(R, J) { const m = STATUE[J.T], hs = J.I && !J.p.rest ? J.I.t : -1; PULSE = (J.I ? J.I.late(0.1) + (hs > 0.56 && hs < 0.9 ? 1.6 * Math.sin((hs - 0.56) / 0.34 * PI) : 0) - (J.p.rest || 0) : J.blow != null ? 1.6 * (S1(J.blow / 0.42) - S1((J.blow - 0.6) / 0.4)) : 0) - 3.4 * (J.q.out || 0); statueBody(R, J); const LG = [-1, 1].map((d) => leg(R, J, d, m, { stone: 1 })); statueHead(R, J); const Q = [-1, 1].map((d) => arm(R, J, d, m)); statueLimbs(R, J, Q, LG); if (J.armed) statueMaul(R, J); for (const q of Q) hand(R, J, q, m, J.armed && (q.d > 0 || J.two) ? { g: J.wd } : {}); if (hs > 0.6 || (J.q.crk > 0 && J.blow > 0.1)) statueDust(R, J, hs); } };
  // (its tools, for the other big folk of js/eight/brutes.js)
  G._GREAT = { paint, side: sideFrame, keys: Object.keys(GREAT), GREAT, kit: { mat, M, raster, bones, paint, frame, ELL, trunk, arm, hand, leg, cuff, girth, waist, hang, drop, skirt, strips, belt, strap, cord, fur, dome, thorn, stud, shoulderF, trophy, mantle, cloak, cuirass, broad, shard, eyes, motes, zap, plus3: plus, crack, slabOf, ringOf, jag, F2, cloudlet, BLOW, CARRY, unit, plus, mix, mixn, sc, len, inkOf, sizeOf, K9, cross, dot3, clamp, ik3, S1, SIDES,
    TAN, LEATHER, DARKL, OCHRE, RUST, BONE, BRONZE, GOLD, IRON, STEEL, ROPE, HAIRK, BLUE, FROSTH, FURW, FURB, FURG, ICE, COAL, EMBER, FORGE, RIME, SKY, RED, MAW, SAPH, EYEW, PUPIL, AMBER, EYEP, EYEF, SHUT, GLOWI, GLOWS, STONE, MOSS, CRIM, DARK: SHUT } };
  // (for his card each sits turned most of the way toward you)
  const SIT = { n: 's', c: 0.42, s: 0.907 }; for (const k in GREAT) A.register(k, (pose, tier) => sideFrame(k, pose, tier), Object.assign(GREAT[k].vars ? { atkVars: ['sweep'] } : {}, { portrait: (tier) => paint(k, SIT, { idle: 1 }, tier) }));
})();
// <<< the four great giants
