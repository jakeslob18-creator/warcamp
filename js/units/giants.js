// ===== WARCAMP — Giants & Constructs family: unit data, sprites and abilities (see CONTRACT.md) =====
// Giants: Ogre, Forest Troll, Hill Giant, Cyclops, Frost Giant, Fire Giant, Storm Giant.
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
    iceaxe(P, j, tier) {
      const a = AW(j, -2.55, 1.7, 2.4 + j.sw * 0.06), L = tier >= 3 ? 44 : 38;
      const [hx, hy] = j.hdN, [tx, ty] = J(hx, hy, L, a), [bx, by] = J(hx, hy, 6, a + PI);
      limb(P, bx, by, tx, ty, 3.6, tier >= 2 ? '#4a4e58' : '#6b4a2e');
      const n = Math.atan2(ty - hy, tx - hx) + PI / 2, bw = tier >= 3 ? 15 : 12;
      const blade = (side) => P.p([[tx, ty], [tx + Math.cos(n) * bw * side - Math.cos(n - PI / 2) * 6, ty + Math.sin(n) * bw * side - Math.sin(n - PI / 2) * 6], [tx + Math.cos(n) * bw * 1.1 * side + Math.cos(n - PI / 2) * 7, ty + Math.sin(n) * bw * 1.1 * side + Math.sin(n - PI / 2) * 7], [tx - Math.cos(n - PI / 2) * 6, ty - Math.sin(n - PI / 2) * 6]], side > 0 ? '#bfe6fa' : '#9fd0ea');
      blade(1); if (tier >= 3) blade(-1);
      P.l(tx, ty, tx + Math.cos(n) * bw * 0.8, ty + Math.sin(n) * bw * 0.8, 0.8, '#ffffff');
      for (let i = 0; i < 3; i++) P.p([[tx - 2 + i * 2, ty + 3], [tx - 1 + i * 2, ty + 8 + i], [tx + i * 2, ty + 3]], '#e8f8ff');
    },
    flamesword(P, j, tier) {
      const a = AW(j, -2.55, 1.7, 2.45 + j.sw * 0.06), L = tier >= 3 ? 50 : 44;
      const [hx, hy] = j.hdN, [tx, ty] = J(hx, hy, L, a);
      const n = Math.atan2(ty - hy, tx - hx) + PI / 2, w = 4.5;
      P.l(hx - Math.cos(n) * 7, hy - Math.sin(n) * 7, hx + Math.cos(n) * 7, hy + Math.sin(n) * 7, 3, tier >= 3 ? '#e8c040' : '#5a5458');
      const [gx, gy] = J(hx, hy, 4, a);
      P.p([[gx + Math.cos(n) * w, gy + Math.sin(n) * w], [tx + Math.cos(n) * 1.5, ty + Math.sin(n) * 1.5], [tx + (tx - hx) / L * 5, ty + (ty - hy) / L * 5], [tx - Math.cos(n) * 1.5, ty - Math.sin(n) * 1.5], [gx - Math.cos(n) * w, gy - Math.sin(n) * w]], '#2a2224');
      P.l(gx + Math.cos(n) * (w - 1), gy + Math.sin(n) * (w - 1), tx + Math.cos(n) * 1, ty + Math.sin(n) * 1, 1.4, '#ff7a1a');
      P.l(gx, gy, tx, ty, 0.8, tier >= 2 ? '#ffd450' : '#ff9a3a');
      if (tier >= 2) for (let i = 0; i < 4; i++) { const t = 0.3 + i * 0.18; flame(P, hx + (tx - hx) * t, hy + (ty - hy) * t, 4 + tier, 30 + i + (j.pose.walk || 0)); }
      const [px, py] = J(hx, hy, 5, a + PI); ball(P, px, py, 2.6, 2.6, tier >= 3 ? '#e8c040' : '#6a6468');
    },
    trident(P, j, tier) {
      const a = AW(j, -2.6, 1.6, 2.45 + j.sw * 0.04), L = 58; // carried tilted forward, out in front of the face
      const [hx, hy] = j.hdN, [tx, ty] = J(hx, hy, L * 0.75, a), [bx, by] = J(hx, hy, L * 0.3, a + PI);
      limb(P, bx, by, tx, ty, 3.2, '#b08a3a');
      const d = [(tx - hx) / (L * 0.75), (ty - hy) / (L * 0.75)], n = [-d[1], d[0]];
      for (const s of [-1, 0, 1]) { const px = tx + n[0] * s * 5, py = ty + n[1] * s * 5, ex = px + d[0] * (s ? 10 : 14), ey = py + d[1] * (s ? 10 : 14); P.l(px, py, ex, ey, 2.2, '#e8c860'); P.p([[ex + n[0] * 2, ey + n[1] * 2], [ex + d[0] * 4, ey + d[1] * 4], [ex - n[0] * 2, ey - n[1] * 2]], '#f4e4a0'); }
      P.l(tx - n[0] * 6, ty - n[1] * 6, tx + n[0] * 6, ty + n[1] * 6, 2.4, '#c8a040');
      if (tier >= 2) bolt(P, tx + d[0] * 14, ty + d[1] * 14, tx + d[0] * 14 + n[0] * 14 - d[0] * 20, ty + d[1] * 14 + n[1] * 14 - d[1] * 20, 7 + (j.pose.walk || 0), 0.8);
      if (tier >= 3) bolt(P, tx + d[0] * 10, ty + d[1] * 10, tx - n[0] * 16 - d[0] * 14, ty - n[1] * 16 - d[1] * 14, 11 + (j.pose.walk || 0), 0.8);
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
    cyclops(P, j) { // bald brute: one great angry eye under a heavy brow, underbite with tusks, pointed ear
      const [x, y] = j.head, r = j.headR, sk = j.skin, t = j.tier, q = j.q, dk = OL(sk);
      P.p([[x - r * 0.7, y - r * 0.15], [x - r * 1.5, y - r * 0.6], [x - r * 0.8, y + r * 0.45]], dk); P.p([[x - r * 0.74, y - r * 0.08], [x - r * 1.32, y - r * 0.48], [x - r * 0.82, y + r * 0.32]], sh(sk, -0.1)); // ear
      if (t >= 2) { P.e(x - r * 1.0, y + r * 0.3, 1.6 * q, 1.6 * q, '#2a1a12'); P.e(x - r * 1.0, y + r * 0.3, 1.1 * q, 1.1 * q, '#e0d4b0'); } // bone ear ring
      oball(P, x, y, r, r * 1.02, sk, 0.32); // skull
      oball(P, x + r * 0.34, y + r * 0.66, r * 0.84, r * 0.48, sh(sk, -0.08), 0.22); // underbite jaw
      P.p([[x - r * 0.3, y - r * 0.64], [x + r * 0.95, y - r * 0.44], [x + r * 1.02, y - r * 0.2], [x + r * 0.7, y - r * 0.26], [x - r * 0.2, y - r * 0.38]], sh(sk, -0.32)); // brow ridge
      P.l(x - r * 0.25, y - r * 0.62, x + r * 0.9, y - r * 0.46, q, sh(sk, 0.22)); // lit top of the brow
      const ex = x + r * 0.44, ey = y - r * 0.02, glow = t >= 3;
      A.part(j.g, 'eye1'); P.e(ex, ey, r * 0.46, r * 0.36, '#1e120c'); // socket
      P.e(ex, ey + r * 0.03, r * 0.38, r * 0.28, glow ? '#fff4c0' : '#f0e6cc'); // white
      P.e(ex + r * 0.1, ey + r * 0.03, r * 0.24, r * 0.24, glow ? '#ffb020' : '#e8b830'); P.e(ex + r * 0.06, ey - r * 0.02, r * 0.1, r * 0.08, glow ? '#fff0a0' : '#ffe080'); // iris
      P.e(ex + r * 0.13, ey + r * 0.04, r * 0.07, r * 0.17, '#140c08'); // slit pupil
      P.p([[ex - r * 0.48, ey - r * 0.38], [ex + r * 0.48, ey - r * 0.22], [ex + r * 0.44, ey - r * 0.1], [ex - r * 0.42, ey - r * 0.2]], sh(sk, -0.18)); // heavy upper lid: a glare
      A.part(j.g, 'head'); P.e(x + r * 0.94, y + r * 0.3, r * 0.22, r * 0.17, sh(sk, -0.06)); P.e(x + r * 0.98, y + r * 0.37, r * 0.08, r * 0.06, dk); // nose
      P.l(x + r * 0.05, y + r * 0.62, x + r * 1.08, y + r * 0.53, q, '#24120a'); // mouth
      for (const [tx, tl] of [[0.36, 0.5], [0.88, 0.38]]) { P.p([[x + r * (tx - 0.1), y + r * 0.7], [x + r * tx, y + r * (0.7 - tl)], [x + r * (tx + 0.1), y + r * 0.68]], '#f2eacc'); P.l(x + r * (tx + 0.02), y + r * (0.72 - tl), x + r * (tx + 0.08), y + r * 0.68, q * 0.7, '#b8ac88'); } // tusks
      if (t >= 2) { // red war paint and a scar
        P.l(x + r * 0.2, y + r * 0.32, x + r * 0.62, y + r * 0.36, q * 1.2, '#b02a1a'); P.l(x - r * 0.55, y - r * 0.5, x - r * 0.1, y - r * 0.15, q * 1.2, '#b02a1a'); P.l(x - r * 0.7, y - r * 0.2, x - r * 0.3, y + r * 0.1, q * 1.2, '#b02a1a');
      }
      if (t >= 3) { // scar through the brow and an iron spiked circlet
        P.l(x + r * 0.25, y - r * 0.85, x + r * 0.62, y - r * 0.3, q * 0.9, '#d89a8a');
        P.l(x - r * 0.95, y - r * 0.62, x + r * 0.85, y - r * 0.8, 3.4, '#2a2c32'); P.l(x - r * 0.95, y - r * 0.66, x + r * 0.85, y - r * 0.84, 2, '#7a808a'); P.l(x - r * 0.8, y - r * 0.72, x + r * 0.6, y - r * 0.88, 0.7, '#c8ccd4');
        for (let i = 0; i < 4; i++) spike(P, x - r * 0.65 + i * r * 0.44, y - r * 0.72 - i * r * 0.05, -0.25 + i * 0.12, r * 0.6, 1.5);
      }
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
    frost(P, j) { // blue skin, a braided white beard; leather cap → horned iron helm → crown of ice
      const [x, y] = j.head, r = j.headR, sk = j.skin, beard = '#eef4f8', t = j.tier, q = j.q;
      oball(P, x, y, r * 0.92, r, sk, 0.3);
      P.e(x + r * 0.95, y + r * 0.08, r * 0.2, r * 0.16, sh(sk, -0.08)); // nose
      const bd = [[x - r * 0.05, y + r * 0.42], [x + r * 0.45, y + r * 0.3], [x + r * 1.02, y + r * 0.36], [x + r * 0.95, y + r * 1.05], [x + r * 0.6, y + r * 2.1], [x + r * 0.15, y + r * 1.35]];
      P.p(bd.map(([px, py]) => [px + 0.6, py + 1]), '#6a7e92'); P.p(bd, '#c8d6e2'); P.p(bd.map(([px, py]) => [px - 0.8, py - 0.8]), beard);
      for (const dx of [0.35, 0.72]) { P.l(x + r * dx, y + r * 1.0, x + r * (dx - 0.05), y + r * 2.0, q * 1.6, '#d4e2ec'); band(P, x + r * dx, y + r * 1.0, x + r * dx, y + r * 2.0, 0.75, 1.5, t >= 2 ? '#8a9ab0' : '#7a5a3a'); } // braids
      P.l(x + r * 0.25, y + r * 0.42, x + r * 0.95, y + r * 0.4, q * 0.9, '#5a7088'); // mouth under the moustache
      G.Sculpt.eyeM(j.g, r * j.S); P.e(x + r * 0.52, y - r * 0.06, r * 0.3, r * 0.22, '#142030'); P.e(x + r * 0.56, y - r * 0.04, r * 0.2, r * 0.15, t >= 3 ? '#8af8ff' : '#e8f4ff'); P.e(x + r * 0.62, y - r * 0.04, r * 0.08, r * 0.1, t >= 3 ? '#ffffff' : '#1a3a5a'); // eye
      A.part(j.g, 'head'); P.e(x + r * 0.3, y + r * 0.18, r * 0.2, r * 0.12, sh(sk, 0.18)); // cheek
      P.l(x + r * 0.15, y - r * 0.3, x + r * 0.9, y - r * 0.24, q * 1.6, '#e8f0f4'); // frosty brow
      if (t === 1) { oball(P, x - r * 0.05, y - r * 0.68, r * 0.95, r * 0.42, '#7a6a5a', 0.26); P.l(x - r * 0.95, y - r * 0.42, x + r * 0.9, y - r * 0.42, q * 1.4, '#5a4a3a'); for (let i = 0; i < 4; i++) P.l(x - r * 0.9 + i * r * 0.5, y - r * 0.42, x - r * 0.95 + i * r * 0.5, y - r * 0.2, q, '#d8dee4'); } // fur-trimmed leather cap
      else { for (const s of [-1, 1]) { const hx = x + s * r * 0.6; A.part(j.g, 'horn', { z: s < 0 ? 0.3 : -0.3, mirror: false }); P.p([[hx, y - r * 0.7], [hx + s * r * 0.55, y - r * 1.35], [hx + s * r * 0.35, y - r * 2.05], [hx + s * r * 0.25, y - r * 1.3], [hx - s * r * 0.15, y - r * 0.55]], '#6a5a44'); P.p([[hx, y - r * 0.68], [hx + s * r * 0.45, y - r * 1.3], [hx + s * r * 0.35, y - r * 1.95], [hx + s * r * 0.15, y - r * 1.28], [hx - s * r * 0.1, y - r * 0.6]], '#e8dcc0'); } // horns
        A.part(j.g, 'head'); oball(P, x - r * 0.05, y - r * 0.72, r * 1.0, r * 0.46, '#6a7280', 0.36); P.l(x - r * 0.98, y - r * 0.44, x + r * 0.95, y - r * 0.44, q * 1.6, '#3a4250'); P.l(x + r * 0.55, y - r * 0.44, x + r * 0.62, y + r * 0.1, q * 1.6, '#5a6270'); rivets(P, [[x - r * 0.6, y - r * 0.5], [x, y - r * 0.52], [x + r * 0.6, y - r * 0.5]], '#6a7280'); } // iron helm with nasal
      if (t >= 3) for (let i = 0; i < 5; i++) { const cx = x - r * 0.72 + i * r * 0.36, hh = r * (0.65 + (i % 2) * 0.45); P.p([[cx - r * 0.14, y - r * 1.05], [cx, y - r * 1.05 - hh], [cx + r * 0.14, y - r * 1.05]], '#7ac8ee'); P.p([[cx - r * 0.14, y - r * 1.05], [cx, y - r * 1.05 - hh], [cx, y - r * 1.05]], '#d8f6ff'); } // ice crown
    },
    fire(P, j) { // basalt skin, ember eyes, a beard and mane of living flame; iron helm and gold crest with tier
      const [x, y] = j.head, r = j.headR, sk = j.skin, f = (j.pose.walk || 0) + (j.pose.atk || 0) * 5, t = j.tier, q = j.q;
      for (let i = 0; i < 4; i++) flame(P, x - r * 0.75 + i * r * 0.4, y - r * 0.5, r * (0.75 + (i % 2) * 0.3) * (t >= 3 ? 1.3 : 1), 40 + i * 3 + f); // burning mane
      oball(P, x, y, r * 0.9, r * 0.98, sk, 0.3);
      oball(P, x + r * 0.35, y + r * 0.55, r * 0.7, r * 0.42, sh(sk, -0.08), 0.2); // jaw
      for (let i = 0; i < 3; i++) flame(P, x + r * (0.05 + i * 0.36), y + r * 1.25, r * 0.85, 60 + i + f); // flaming beard
      P.p([[x - r * 0.05, y + r * 0.3], [x + r * 1.0, y + r * 0.28], [x + r * 0.75, y + r * 1.25], [x + r * 0.2, y + r * 1.15]], '#c83a12'); P.p([[x + r * 0.1, y + r * 0.38], [x + r * 0.9, y + r * 0.36], [x + r * 0.7, y + r * 1.0], [x + r * 0.3, y + r * 0.95]], '#ff8a1e');
      P.e(x + r * 0.95, y + r * 0.1, r * 0.2, r * 0.15, sh(sk, 0.06)); // nose
      G.Sculpt.eyeM(j.g, r * j.S); P.e(x + r * 0.52, y - r * 0.08, r * 0.24, r * 0.16, '#1a0a06'); P.e(x + r * 0.55, y - r * 0.07, r * 0.17, r * 0.11, '#ffb02a'); P.px(x + r * 0.58, y - r * 0.1, '#fff4c0'); // ember eye
      A.part(j.g, 'head'); P.p([[x + r * 0.15, y - r * 0.38], [x + r * 0.95, y - r * 0.3], [x + r * 0.9, y - r * 0.18], [x + r * 0.2, y - r * 0.24]], sh(sk, -0.4)); // glowering brow
      if (t >= 2) { oball(P, x - r * 0.1, y - r * 0.68, r * 0.95, r * 0.42, '#2e2e36', 0.36); P.l(x - r * 0.98, y - r * 0.42, x + r * 0.9, y - r * 0.42, q * 1.4, t >= 3 ? '#e8c040' : '#5a5a62'); rivets(P, [[x - r * 0.5, y - r * 0.5], [x + r * 0.3, y - r * 0.52]], '#3a3a42'); }
      if (t >= 3) for (let i = 0; i < 3; i++) spike(P, x - r * 0.5 + i * r * 0.45, y - r * 1.0, -0.2 + i * 0.2, r * 0.6, r * 0.14, '#e8c040'); // gold crest
    },
    storm(P, j) {
      const [x, y] = j.head, r = j.headR, sk = j.skin, f = j.pose.walk || 0;
      A.part(j.g, 'mane'); for (let i = 0; i < 6; i++) P.l(x - r * 0.3, y - r * 0.5 + i * r * 0.25, x - r * (1.8 + (i % 3) * 0.3) - f * 0.3, y + r * (0.2 + i * 0.35), 2.4, i % 2 ? '#e8eef8' : '#f8fbff'); // long flowing hair
      A.part(j.g, 'head'); oball(P, x, y, r * 0.9, r * 0.98, sk);
      P.p([[x + r * 0.05, y + r * 0.45], [x + r * 0.95, y + r * 0.4], [x + r * 0.6, y + r * 1.15], [x + r * 0.2, y + r * 1.0]], '#f4f8ff'); // short beard
      G.Sculpt.eyeM(j.g, r * j.S); eye(P, x + r * 0.55, y - r * 0.08, r * 0.2, '#eaffff', true); A.part(j.g, 'head');
      P.l(x + r * 0.15, y - r * 0.32, x + r * 0.9, y - r * 0.3, r * 0.2, '#e8eef8');
      P.l(x - r * 0.85, y - r * 0.55, x + r * 0.85, y - r * 0.6, 1.6, '#e8c040'); // circlet
      P.e(x + r * 0.3, y - r * 0.6, 1.4, 1.4, '#4ac0ff');
      if (j.tier >= 2) for (const s of [-1, 1]) P.p([[x + s * r * 0.5, y - r * 0.65], [x + s * r * 0.9, y - r * 1.4], [x + s * r * 0.75, y - r * 0.6]], '#e8c040'); // winged crest
      if (j.tier >= 3) { P.p([[x - r * 0.2, y - r * 0.7], [x + r * 0.1, y - r * 1.8], [x + r * 0.35, y - r * 0.7]], '#f4d860'); bolt(P, x + r * 0.1, y - r * 1.8, x + r * 0.8, y - r * 2.6, 5 + f, 0.6); }
    },
  };

  // ---------- giant gear by tier: hide wraps → bone & leather → iron plates, chains, trophies ----------
  function hideLoin(P, j, col) { // ragged hide skirt with a longer front flap, folds and a rope belt
    const { cx, hipY, b } = j, q = j.q || 1.2, x0 = cx - 15 * b, x1 = cx + 17 * b, y0 = hipY - 6;
    const all = [[x0 - 1, y0], [x1 + 1, y0], [x1, hipY + 9], [x1 - 4 * b, hipY + 12], [cx + 9 * b, hipY + 19], [cx + 5 * b, hipY + 13], [cx + 1 * b, hipY + 16], [cx - 4 * b, hipY + 10], [x0 + 4 * b, hipY + 13], [x0 + 1, hipY + 7]];
    P.p(all.map(([x, y]) => [cx + (x - cx) * 1.05, y0 + (y - y0) * 1.07 + 0.6]), OL(col)); // contour
    P.p(all, sh(col, -0.3));
    P.p(all.map(([x, y]) => [cx - 1 + (x - cx) * 0.94, y0 + (y - y0) * 0.84]), col);
    P.p([[x0 + 1, y0 + 1], [cx + 2 * b, y0 + 1], [cx - 2 * b, hipY + 6], [x0 + 2, hipY + 4]], sh(col, 0.16)); // lit side
    for (let i = 0; i < 5; i++) { const x = x0 + 5 * b + i * 6 * b; P.l(x, y0 + 3, x + 1, hipY + 10 - (i % 2) * 4, q * 0.9, sh(col, -0.42)); } // folds
    for (let i = 0; i < 3; i++) P.e(x0 + 6 * b + i * 9 * b, hipY + 2 + (i % 2) * 3, 1.2 * q, 0.9 * q, sh(col, -0.2)); // hide spots
    P.l(x0 - 1, y0 + 0.5, x1 + 1, y0 + 0.5, 2.8, '#4a3220'); P.l(x0, y0, x1, y0, 1, '#8a6a44'); // rope belt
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
        const lc = opt.leather || '#6a4428', s0 = [cx + 10 * b, chestY - 12], s1 = [cx - 11 * b, hipY - 6];
        P.l(s0[0], s0[1], s1[0], s1[1], 4.4, OL(lc)); P.l(s0[0], s0[1], s1[0], s1[1], 3, lc); P.l(s0[0] - 0.6, s0[1] - 0.6, s1[0] - 0.6, s1[1] - 0.6, 0.8, sh(lc, 0.3));
        for (let i = 1; i < 5; i++) { const p = lerp(s0, s1, i / 5); P.e(p[0], p[1], 1.1, 1.1, t >= 3 ? '#c8ccd4' : '#e0d4b0'); }
        if (opt.belt !== false) { P.l(cx - 16 * b, hipY - 6, cx + 18 * b, hipY - 6, 4.2, OL(lc)); P.l(cx - 16 * b, hipY - 6, cx + 18 * b, hipY - 6, 3, sh(lc, -0.15)); if (t >= 3) ironPlate(P, cx + 4 * b, hipY - 6, 4.2, 3.4, opt.plate || '#7a808a'); else skullTrophy(P, cx + 4 * b, hipY - 6, 0.9); }
      }
      if (t >= 3) { // iron chest plate, a chain across the body and skull trophies on the belt
        ironPlate(P, cx + 6 * b, chestY - 2, 10 * b, 8, opt.plate || '#7a808a');
        chain(P, j.capeB[0] + 2, j.capeB[1] + 3, cx + 15 * b, chestY + 12, 8);
        for (let i = 0; i < 3; i++) skullTrophy(P, cx - 9 * b + i * 6 * b, hipY + 1, 0.85);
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

  function cycFist(P, j, fx, fy, a) { // cyclops fists: bare → bone-studded leather wraps → spiked iron knuckles
    const d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]], b = j.b, q = j.q;
    if (j.tier === 2) { for (const k of [-0.2, 0.25]) { const p = [fx + d[0] * k * 8 * b, fy + d[1] * k * 8 * b]; P.l(p[0] - n[0] * 6.4 * b, p[1] - n[1] * 6.4 * b, p[0] + n[0] * 6.4 * b, p[1] + n[1] * 6.4 * b, 2.2 * q, '#5a3a22'); }
      for (const k of [-1, 0, 1]) P.e(fx + d[0] * 5 * b + n[0] * k * 2.8 * b, fy + d[1] * 5 * b + n[1] * k * 2.8 * b, 1.2 * q, 1.2 * q, '#e8dcc0'); }
    if (j.tier >= 3) { mus(P, fx + d[0] * 2.4 * b, fy + d[1] * 2.4 * b, 5.4 * b, 6.6 * b, a, '#7a808a', q, 0.4);
      for (const k of [-1, 0, 1]) spike(P, fx + d[0] * 6.5 * b + n[0] * k * 3 * b, fy + d[1] * 6.5 * b + n[1] * k * 3 * b, Math.atan2(d[0], -d[1]) + k * 0.25, 5.5 * b, 1.4 * b); }
  }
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
    cyclops: Object.assign({ h: 62, skin: '#7b5c44', build: 1.45, belly: 0.75, hunch: 0.35, armL: 1.18, muscles: true, headR: 13.5, headX: 9, head: 'cyclops', seed: 57, weapon: 'fists', boulder: true, fistFn: cycFist }, tierGear('#c27a2a', { loin2: '#b06a22', loin3: '#8a4a1a' })),
    frost_giant: Object.assign({ h: 62, skin: '#8cb2d2', build: 1.3, belly: 0.9, hunch: 0.1, muscles: true, headR: 11.5, head: 'frost', seed: 69, twoHand: true, wk: 1.3,
      weaponFn: (P, j) => W8.iceaxe(P, j, j.tier),
      gearBack(P, j) { if (j.tier < 2) return; const { capeB: shF, capeF: shN, hipY, cx } = j, col = j.tier >= 3 ? '#dfe6ee' : '#a8a098'; // wolf-fur cloak → white bear cloak
        const pts = [[shF[0] - 9, shF[1] - 3], [shN[0] + 2, shN[1] - 6], [cx + 4, hipY + 26], [shF[0] - 8, hipY + 31], [shF[0] - 18, hipY + 28]];
        P.p(pts.map(([x, y]) => [x - 1, y + 1]), OL(col)); P.p(pts, sh(col, -0.22)); P.p(pts.map(([x, y]) => [x + (x - cx) * -0.08 - 1.5, y - 1.5]), col);
        for (let i = 0; i < 7; i++) P.l(shF[0] - 15 + i * 4, hipY + 20 + (i % 2) * 3, shF[0] - 16 + i * 4, hipY + 28, 1.1, sh(col, -0.3)); } },
      tierGear('#7a6a5a', { loin2: '#8a7a6a', loin3: '#5a6270', leather: '#5a4a3e', plate: '#8a96a8', torso(P, j) { furRuff(P, j, j.tier >= 3 ? '#eef4f8' : j.tier >= 2 ? '#b8b0a8' : '#9a8a78'); } })),
    fire_giant: Object.assign({ h: 64, skin: '#5e3e32', build: 1.35, belly: 0.95, muscles: true, headR: 11.5, head: 'fire', seed: 81, twoHand: true, wk: 1.25,
      weaponFn: (P, j) => W8.flamesword(P, j, j.tier),
      torsoVeins: '#ff6a14' }, // lava cracks in the skin, drawn on the torso itself
      tierGear('#5a2a1a', { loin2: '#3a2a2a', loin3: '#2a2228', leather: '#3a2a24', plate: '#34343c', wrap: false, torso(P, j) { // smiths: a forged breastplate that gets finer per tier
        const { cx, chestY, b, tier, q } = j; if (tier >= 2) { j.sculpt('#34343c'); P.e(cx + 4 * b, chestY + 2, 3.2, 3.2, '#2a1a14'); P.e(cx + 4 * b, chestY + 2, 2.2, 2.2, tier >= 3 ? '#ffd060' : '#ff8a2a'); }
        if (tier >= 3) { P.l(cx - 8 * b, chestY - 12, cx + 15 * b, chestY - 9, q * 1.4, '#e8c040'); P.l(cx - 8 * b, chestY + 20, cx + 13 * b, chestY + 19, q * 1.4, '#e8c040'); } } })),
    storm_giant: Object.assign({ h: 75, skin: '#8a9ad8', build: 1.22, belly: 0.85, muscles: true, headR: 11, head: 'storm', seed: 93, wk: 1.1,
      weaponFn: (P, j) => W8.trident(P, j, j.tier),
      gearBack(P, j) { if (j.tier < 2) return; const col = j.tier >= 3 ? '#5a2a8a' : '#2a3a7a'; const { capeB: shF, capeF: shN, hipY } = j; // royal cape behind
        P.p([[shF[0] - 6, shF[1] - 3], [shN[0], shN[1] - 6], [shF[0] + 6, hipY + 36], [shF[0] - 20, hipY + 38]], OL(col)); P.p([[shF[0] - 5, shF[1] - 2], [shN[0] - 2, shN[1] - 5], [shF[0] + 4, hipY + 34], [shF[0] - 18, hipY + 36]], col);
        P.p([[shF[0] - 3, shF[1]], [shN[0] - 6, shN[1] - 3], [shF[0] - 2, hipY + 20], [shF[0] - 12, hipY + 26]], sh(col, 0.14)); P.l(shF[0] - 18, hipY + 35, shF[0] + 4, hipY + 33, 1.6, '#e8c040'); } },
      { gearTorso(P, j) { // pleated sky-blue kilt and a moulded bronze cuirass; storm sapphire and gold trim with tier
          const { cx, chestY, b, hipY, tier, q } = j, kilt = '#3a4a9a';
          const kp = [[cx - 16 * b, hipY - 7], [cx + 18 * b, hipY - 7], [cx + 17 * b, hipY + 17], [cx - 15 * b, hipY + 16]];
          P.p(kp.map(([x, y]) => [x + 0.6, y + 1]), OL(kilt)); P.p(kp, sh(kilt, -0.2)); P.p(kp.map(([x, y]) => [x - 0.8, y - 1.2]), kilt);
          for (let i = 0; i < 7; i++) { const x = cx - 13 * b + i * 4.8 * b; P.l(x, hipY - 5, x, hipY + 15, q * 0.9, sh(kilt, -0.4)); P.l(x + 1.4, hipY - 5, x + 1.4, hipY + 14, q * 0.6, sh(kilt, 0.25)); }
          if (tier >= 2) P.l(cx - 15 * b, hipY + 15.5, cx + 17 * b, hipY + 16.5, q * 1.6, '#e8c040');
          j.sculpt(tier >= 3 ? '#d8b048' : '#b8903a');
          if (tier >= 2) { mus(P, cx + 4 * b, chestY + 2, 3.4, 3.4, 0, '#4ac0ff', q, 0.5); P.l(cx - 8 * b, chestY - 12, cx + 15 * b, chestY - 9, q * 1.2, '#f4d860'); }
        },
        gearArm(P, j) { cuff(P, j, j.elN, j.hdN, 0.5, 0.88, 4.6 * j.b, '#c8a040', j.tier >= 3 ? '#4ac0ff' : null); pauldron(P, j.shN[0] - 2, j.shN[1] - 5, 0.8 * j.b, '#c8a040', j.tier >= 3 ? 3 : 0); if (j.tier >= 3) mus(P, j.shN[0] - 2, j.shN[1] - 4, 2.4, 2.4, 0, '#4ac0ff', j.q, 0.5); },
        gearFarArm(P, j) { cuff(P, j, j.elF, j.hdF, 0.5, 0.88, 4.4 * j.b, '#9a7a30'); },
        gearLegs(P, j) { A.part(j.g, 'legN'); cuff(P, j, j.kneeN, j.footN.an || [j.footN[0], j.footN[1] - 4], 0.45, 0.95, 4.6 * j.b, '#c8a040'); A.part(j.g, 'legF'); cuff(P, j, j.kneeF, j.footF.an || [j.footF[0], j.footF[1] - 4], 0.5, 0.95, 4.3 * j.b, '#9a7a30'); } }),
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
  // the cyclops also gets 'fly' frames: the battle shows them while he channels, i.e. while he holds a torn-up boulder overhead
  for (const k in GIANTS) GIANTS[k]._art = k === 'cyclops' ? 'cyclops' : k === 'troll' ? 'troll' : 'gi_' + k; // its key in G.ART_SHRINK
  for (const k in GIANTS) A.register(GIANTS[k]._art, (pose, tier) => biped(GIANTS[k], pose, tier), { fly: !!GIANTS[k].boulder, atkVars: ['sweep'] });
  for (const k in GOLEMS) A.register('gi_' + k, (pose, tier) => golem(GOLEMS[k], pose, tier));
  A.register('gi_animated_armor', animatedArmor);
  G._GIANTS = { golem, chunk, block, band, ironPlate, R4, pen2 }; // the golem rig, for golems defined in other files (js/units/econ.js)
  for (const k in ELEM) A.register('gi_' + k, (pose, tier) => elemental(k, pose, tier));
  G.Turn.set([...Object.keys(GIANTS).map((k) => GIANTS[k]._art), ...Object.keys(GOLEMS).map((k) => 'gi_' + k), 'gi_animated_armor', ...Object.keys(ELEM).map((k) => 'gi_' + k)], { max: 80 }); // (every layer marked: js/turn.js)

  // ---------- unit data ----------
  const up = (t2, t3) => ['T2: ' + t2, 'T3: ' + t3];
  const U = {
    // Constructs: common → epic
    animated_armor: { name: 'Animated Armor', race: 'Constructs', cls: 'tank', rarity: 'common', foot: [2, 'boot'], count: 2, hp: 14, atk: 3, armor: 35,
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
    water_elemental: { name: 'Water Elemental', race: 'Constructs', cls: 'support', rarity: 'rare', passive: 'gi_float', count: 1, hp: 110, atk: 9, armor: 15,
      range: 50, speed: 26, aspd: 1.3, cost: 3, sprite: 'gi_water_elemental', weapon: 'fists', ranged: true, proj: 'arcane', projColor: '#6ab8ec', rad: 9, resist: { fire: 0.5, poison: 1 },
      ability: { id: 'gi_tidal_wave', mana: 60, name: 'Tidal Wave', desc: 'Sends a wave crashing forward: enemies are knocked back, allies in it are healed 10% and doused.', up: up('A longer wave that heals 15%.', 'An icy wave: enemies it hits are chilled.') } },
    earth_elemental: { name: 'Earth Elemental', race: 'Constructs', cls: 'tank', rarity: 'rare', foot: [6, 'bare'], count: 1, hp: 150, atk: 11, armor: 40,
      range: 15, speed: 18, aspd: 1.6, cost: 3, sprite: 'gi_earth_elemental', weapon: 'fists', heavy: true, rad: 11, resist: { lightning: 1, poison: 1 },
      ability: { id: 'gi_tremor', mana: 60, name: 'Tremor', desc: 'Shakes the earth, damaging and stunning enemies around it.', up: up('Wider tremor and a longer stun.', 'The ground splits into a crater; the stun lasts 1.4s.') } },
    air_elemental: { name: 'Air Elemental', race: 'Constructs', cls: 'brawler', rarity: 'rare', passive: 'gi_float', count: 1, hp: 70, atk: 10, armor: 0,
      range: 12, speed: 44, aspd: 0.8, cost: 3, sprite: 'gi_air_elemental', weapon: 'fists', rad: 8, hover: true, resist: { lightning: 0.5, poison: 1 },
      ability: { id: 'gi_gale', mana: 50, name: 'Cyclone Form', desc: 'Becomes a roaring tornado for 2.6s and tears through the enemy: everything it passes is battered, and small units are caught up, spun and flung to crash onto their friends.', up: up('Spins for 3.2s.', 'A bigger tornado that hits harder and lifts larger foes.') } },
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
      range: 26, speed: 20, aspd: 1.6, cost: 6, sprite: 'gi_storm_giant', weapon: 'spear', heavy: true, big: true, rad: 18, dmgType: 'lightning', resist: { lightning: 1 },
      ability: { id: 'gi_thunderstrike', mana: 70, name: 'Thunderstrike', desc: 'Calls lightning down on 3 enemies.', up: up('Lightning strikes 5 enemies.', 'Lightning strikes 8 enemies and leaves them shocked.') } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });

  // Redraws of existing giants, with their identity kept
  if (G.UNITS.forest_troll) Object.assign(G.UNITS.forest_troll, { cls: 'brawler', regen: 0.012, rad: 12, tameable: true, foot: [5, 'bare'],
    ability: Object.assign(G.UNITS.forest_troll.ability || {}, { desc: 'Knits flesh back together, healing 35%. Trolls also regenerate constantly, but burning or acid halves all their healing.' }) });
  if (G.UNITS.cyclops) Object.assign(G.UNITS.cyclops, { cls: 'brawler', rad: 17, tameable: true, foot: [8, 'bare'], passive: 'gi_cyclops_boulder',
    ability: Object.assign(G.UNITS.cyclops.ability || {}, { desc: 'Cracks the ground, launching nearby units. Between stomps it rips boulders out of the earth and hurls them.' }) });

  // ---------- abilities ----------
  const AB = G.ABILITIES;
  const stun = (t, d) => { if (t && t.alive && !t.stunImm) t.stun = Math.max(t.stun || 0, d); };
  const near = (api, u, x, y, r) => api.enemies(u).filter((v) => !api.flying(v) && Math.hypot(v.x - x, v.y - y) < r + (v.rad || 4));
  const st = (api, v, type, dur, pow, u) => { try { api.status(v, type, dur, pow, u); } catch (e) {} };
  const lift = (u, v, p) => { if (!v.alive || v.rad > 10 || v.stunImm) return; const a = Math.atan2(v.y - u.y, v.x - u.x); v.vx = Math.cos(a) * 80 * p; v.vy = Math.sin(a) * 50 * p; v.vz = 140 * p; v.z = 1; };
  const boom = (api, x, y, r, col) => { api.FX.ring(x, y, r, col); api.FX.dust(x, y, Math.round(r / 2)); if (api.B) api.B.shake = Math.max(api.B.shake || 0, r / 6); };

  AB.gi_shield_bash = (api, u, t, tier) => {
    if (!t) return; const dmg = u.atk * u.ap * (tier >= 2 ? 1.96 : 1.4);
    const hits = tier >= 3 ? near(api, u, u.x + u.face * 12, u.y, 18) : [t];
    for (const v of hits) { api.damage(u, v, dmg, { knock: 40 }); stun(v, tier >= 3 ? 1.6 : 1); }
    if (tier >= 2) api.buff(u, 'armor', 15, 4); api.S.play('clank'); api.FX.ring(t.x, t.y, 10, '#cfd4dc');
  };
  AB.gi_reform = (api, u, t, tier) => {
    api.heal(u, u.maxhp * (tier >= 3 ? 0.5 : tier >= 2 ? 0.4 : 0.3));
    if (tier >= 2) api.buff(u, 'armor', 20, 4);
    if (tier >= 3) for (const v of api.allies(u)) if (v !== u && api.dist(u, v) < 50) api.heal(v, v.maxhp * 0.15);
    api.FX.ring(u.x, u.y, 18, '#c07a4a'); api.S.play('heal');
  };
  AB.gi_stone_slam = (api, u, t, tier) => {
    if (!t) return; const dmg = u.atk * u.ap * (tier >= 2 ? 2.3 : 1.8), sd = tier >= 2 ? 1.4 : 1;
    const hits = tier >= 3 ? near(api, u, t.x, t.y, 26) : [t];
    for (const v of hits) { api.damage(u, v, dmg, { knock: 30 }); stun(v, sd); }
    api.T.crater(t.x, t.y, tier >= 3 ? 12 : 6); boom(api, t.x, t.y, tier >= 3 ? 26 : 14, '#a8a8a0'); api.S.play('thud');
  };
  AB.gi_glacial_shell = (api, u, t, tier) => {
    api.buff(u, 'armor', tier >= 2 ? 35 : 25, 4);
    const r = tier >= 3 ? 60 : 44;
    for (const v of near(api, u, u.x, u.y, r)) { st(api, v, 'frost', 3, 1, u); if (tier >= 2) st(api, v, 'frost', 3, 1, u); if (tier >= 3) { st(api, v, 'frost', 3, 1, u); api.damage(u, v, u.atk * u.ap * 1.2, { type: 'frost' }); } }
    api.FX.ring(u.x, u.y, r, '#bfeaff'); api.FX.sparkle(u.x, u.y - 20, '#e8faff', 12); api.S.play('clank');
  };
  AB.gi_piston_barrage = (api, u, t, tier) => {
    if (!t) return; const dur = tier >= 2 ? 1.5 : 1.2; let next = 0;
    api.channel(u, dur, (api, u, dt, el) => {
      const tg = u.tgt && u.tgt.alive ? u.tgt : null; if (!tg) return;
      u.swing = 0.12; u.face = Math.sign(tg.x - u.x) || u.face;
      if (el >= next && api.dist(u, tg) < u.range + u.rad + tg.rad + 10) { next += 0.15; api.damage(u, tg, u.atk * u.ap * 0.45, { knock: 0 }); api.FX.dust(tg.x, tg.y, 2); api.S.play('clank'); }
      if (el + dt >= dur) {
        if (tier >= 2) api.damage(u, tg, u.atk * u.ap * 0.8, { knock: 90 });
        if (tier >= 3) { for (const v of near(api, u, u.x, u.y, 40)) { api.damage(u, v, u.atk * u.ap, { type: 'fire' }); st(api, v, 'burn', 2, 3, u); } boom(api, u.x, u.y, 40, '#ff9a3a'); api.FX.smoke(u.x, u.y - 30); api.S.play('boom'); }
      }
    });
  };
  AB.gi_eruption = (api, u, t, tier) => {
    const r = tier >= 3 ? 62 : tier >= 2 ? 52 : 44; // (always wider than the golem's plain swarm slam)
    api.explode(u.x, u.y, r, u.atk * u.ap * 1.6, u, { ignite: 1, crater: tier >= 3, type: 'fire' });
    if (tier >= 3) for (let i = 0; i < 5; i++) { const a = i * 1.26; api.T.ignite(u.x + Math.cos(a) * r * 0.8, u.y + Math.sin(a) * r * 0.5, 10, 1); }
  };
  AB.gi_flame_burst = (api, u, t, tier) => {
    api.explode(u.x, u.y, tier >= 2 ? 36 : 28, u.atk * u.ap * 1.4, u, { ignite: 1, type: 'fire' });
    if (tier >= 3) api.buff(u, 'aspd', 1.5, 4);
  };
  AB.gi_tidal_wave = (api, u, t, tier) => {
    if (!t) return; const L = tier >= 2 ? 150 : 120, a = Math.atan2(t.y - u.y, t.x - u.x), ca = Math.cos(a), sa = Math.sin(a);
    const inLine = (v) => { const dx = v.x - u.x, dy = v.y - u.y, along = dx * ca + dy * sa, across = Math.abs(-dx * sa + dy * ca); return along > -6 && along < L && across < 20 + (v.rad || 4); };
    for (const v of api.enemies(u)) if (!api.flying(v) && inLine(v)) { api.damage(u, v, u.atk * u.ap * 1.2, { knock: 80 }); if (v.alive) { v.vx = (v.vx || 0) + ca * 90; v.vy = (v.vy || 0) + sa * 60; } if (tier >= 3) { st(api, v, 'frost', 3, 1, u); st(api, v, 'frost', 3, 1, u); } }
    for (const v of api.allies(u)) if (inLine(v) || v === u) { api.heal(v, v.maxhp * (tier >= 2 ? 0.15 : 0.1)); v.burn = 0; }
    for (let s = 0; s < L; s += 14) api.FX.sparkle(u.x + ca * s, u.y + sa * s, '#9ad8ff', 3);
    api.S.play('swish');
  };
  AB.gi_tremor = (api, u, t, tier) => {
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
    api.channel(u, D, (api, u, dt) => {
      const foes = api.enemies(u).filter((v) => v.alive && !v.gone && !api.flying(v));
      const tg = foes.length ? foes.reduce((b, v) => (api.dist(u, v) < api.dist(u, b) ? v : b)) : null;
      if (tg) { const dx = tg.x - u.x, dy = tg.y - u.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 6);
        u.x = Math.max(X0, Math.min(X1, u.x + (dx / d) * 85 * dt * k + Math.sin(api.B.time * 5) * 10 * dt)); u.y = Math.max(Y0, Math.min(Y1, u.y + (dy / d) * 68 * dt * k));
        u.face = Math.sign(dx) || u.face; u.moving = true; }
    });
  };
  AB.gi_ogre_smash = (api, u, t, tier) => {
    if (!t) return; const r = tier >= 2 ? 34 : 27, dmg = u.atk * u.ap * (tier >= 2 ? 2 : 1.6);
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
    if (tier >= 3) { const n = Math.max(2, Math.floor(api.dist(u, t) / 18)); for (let i = 1; i < n; i++) { const x = u.x + (t.x - u.x) * i / n, y = u.y + (t.y - u.y) * i / n; api.T.ignite(x, y, 8, 1); api.T.scorch(x, y, 6); for (const v of near(api, u, x, y, 10)) { api.damage(u, v, dmg * 0.4, { type: 'fire' }); st(api, v, 'burn', 3, 3, u); } api.FX.fireBit(x, y, 0, 3); } }
  };
  AB.gi_thunderstrike = (api, u, t, tier) => {
    const n = tier >= 3 ? 8 : tier >= 2 ? 5 : 3, R = api.R, es = api.enemies(u).sort(() => R() - 0.5).slice(0, n);
    for (const v of es) {
      const pts = [[v.x + (R() - 0.5) * 30, -10], [v.x + (R() - 0.5) * 16, v.y * 0.35], [v.x + (R() - 0.5) * 10, v.y * 0.7], [v.x, v.y - (v.alt || 0)]];
      if (api.B && api.B.bolts) api.B.bolts.push({ pts, t: 0.35 });
      api.damage(u, v, u.atk * u.ap * 1.8, { type: 'lightning' }); st(api, v, 'lightning', 0.4, 1, u); if (tier >= 3) st(api, v, 'lightning', 0.4, 1, u);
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
  // Cyclops passive: between stomps he tears a boulder out of the ground (leaving a crater) and hurls it
  G.PASSIVES.gi_cyclops_boulder = {
    onStart(api, u) { u._bt = 2.5 + api.R() * 2; u._landings = []; },
    onTick(api, u, dt) {
      if (u._landings && u._landings.length) for (let i = u._landings.length - 1; i >= 0; i--) { const L = u._landings[i]; L.t -= dt; if (L.t <= 0) { api.T.crater(L.x, L.y, 9); api.FX.dust(L.x, L.y, 10); if (api.B) api.B.shake = Math.max(api.B.shake || 0, 3); u._landings.splice(i, 1); } }
      if (u._bt == null) u._bt = 3; u._bt -= dt;
      if (u._bt > 0 || u.channel || (u.stun || 0) > 0 || !u.tgt || !u.tgt.alive || api.flying(u.tgt) || (u.z || 0) > 1) return;
      const d = api.dist(u, u.tgt); if (d < 55 || d > 230) { u._bt = 0.5; return; }
      u._bt = (u.tier >= 3 ? 4 : u.tier >= 2 ? 5 : 6) + api.R() * 2;
      const gx = u.x + (u.face || 1) * 10, gy = u.y + 3;
      api.T.crater(gx, gy, 9); api.T.trample(gx, gy, 12, 1); api.FX.dust(gx, gy, 14); api.S.play('thud');
      api.text(u.x, u.y - (u.spr ? u.spr.h : 50) - 8, 'Boulder!', '#e8d0a0', 0.9);
      let thrown = false;
      api.channel(u, 0.75, (api, u, dt, el) => {
        u.swing = el < 0.45 ? 0.3 : 0.1;
        if (!thrown && el >= 0.45) { thrown = true; const tg = u.tgt && u.tgt.alive && !api.flying(u.tgt) ? u.tgt : api.nearest(u, api.enemies(u).filter((v) => !api.flying(v))); if (!tg) return;
          const dmg = u.atk * u.ap * (u.tier >= 3 ? 1.8 : u.tier >= 2 ? 1.6 : 1.4), sp = 150, fl = Math.max(0.12, api.dist(u, tg) / sp);
          api.shoot(u, tg, { kind: 'boulder', size: 8, dmg, speed: sp, arc: 46, chance: 0.85, knock: 70, poise: dmg });
          const pr = api.B && api.B.proj && api.B.proj[api.B.proj.length - 1]; // land the crater exactly where the boulder comes down
          u._landings.push(pr && pr.src === u && pr.kind === 'boulder' ? { t: pr.T, x: pr.tx, y: pr.ty } : { t: fl, x: tg.x + (tg.mvx || 0) * fl, y: tg.y + (tg.mvy || 0) * fl });
          u.channel = null; u.swing = 0.12; } // release: the follow-through (strike) frame
      });
    },
  };
})();
