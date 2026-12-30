// ===== WARCAMP — the Spider Queen (legendary, Beasts): a huge hybrid queen spider and her brood =====
// From afar she spits webs that slow what they catch; once a foe closes in she rears and drives her venom-wet fangs into
// it (a poisoning bite). Every few seconds she lays a spiderling (up to a cap), and her Brood Burst splits an egg sac
// into a swarm of them (T2: venomous; T3: plus a web net that roots everything round her target).
// Art: side view, facing right. A bulbous abdomen (a crimson hourglass on top of it),
// a crested carapace with chitin brow spikes (T1–T2; at T3 she drops them for gold-traced grooves, long pale leg spines and
// a blaze of glowing eyes), a cluster of glowing eyes, heavy chelicerae with hooked fangs,
// eight jointed legs that arch high above the body in a tetrapod gait.
(() => {
  const A = G.Art, K = G.SCALE, sh = A.shade, PI = Math.PI;
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});
  const frame = (c, ax, ay, h, fx, fy, fr) => ({ c, ax, ay, h, face: { x: fx, y: fy, r: fr } });
  const fin = (c, seed, noise = 0.1, grad = 0.1) => A.finish(c, { seed, noise, grad });
  const er = (g, x, y, rx, ry, rot, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, 7); g.fill(); };
  const cap = (P, x1, y1, x2, y2, r1, r2, col) => { const d = Math.hypot(x2 - x1, y2 - y1) || 0.01, nx = -(y2 - y1) / d, ny = (x2 - x1) / d;
    P.e(x1, y1, r1, r1, col); P.e(x2, y2, r2, r2, col); P.p([[x1 + nx * r1, y1 + ny * r1], [x2 + nx * r2, y2 + ny * r2], [x2 - nx * r2, y2 - ny * r2], [x1 - nx * r1, y1 - ny * r1]], col); };
  // a shaded limb segment: shadow → base → lit ridge along the top (light from the upper left)
  const seg = (P, a, b, r1, r2, col, near) => { cap(P, a[0], a[1], b[0], b[1], r1, r2, sh(col, -0.35)); cap(P, a[0] - 0.4, a[1] - 0.35, b[0] - 0.4, b[1] - 0.35, r1 - 0.55, r2 - 0.45, col);
    if (near && r1 > 1) cap(P, a[0] - r1 * 0.45, a[1] - 0.6, b[0] - r2 * 0.45, b[1] - 0.6, 0.45, 0.35, sh(col, 0.22)); };
  const lerp = (a, b, t) => a + (b - a) * t;

  // per tier: chitin, markings, eyes, crown
  const PAL = [
    { body: '#2e2434', mark: '#b81e2a', mark2: '#6e0e16', eye: '#ff3a3a', crown: '#d8ccb0', crownD: '#8a7a62', gem: null, band: null, hair: '#4a3c50', venom: '#9aff6a' },
    { body: '#251d2e', mark: '#cc1e2e', mark2: '#760e18', eye: '#ff6a2a', crown: '#8a3a4a', crownD: '#2a1018', gem: '#ff2a3a', band: '#a01a26', hair: '#463a54', venom: '#9aff6a', spots: '#e8dcc4' },
    { body: '#1c1428', mark: '#e4283c', mark2: '#7a0a1a', eye: '#ff7aff', crown: '#f2c44a', crownD: '#9a6a1a', gem: '#ff5ae8', band: '#e8b84a', hair: '#3e3052', venom: '#b8ff7a', spots: '#f0e2c8', edge: '#e8b84a', glow: true, spine: '#e8d8b8' },
  ];

  // ================================================================ THE QUEEN
  function queen(pose, T) {
    const s = 1 + (T - 1) * 0.08, k = K * s * G.artScale('beast_spiderqueen', T), CW = 116, CH = 86;
    const [c, g] = A.canvas(Math.ceil(CW * k), Math.ceil(CH * k)), P = A.pen(g); g.scale(k, k);
    const R = A.rng(733 + T * 11), pal = PAL[T - 1];
    const walk = pose.walk || 0, ph = walk * PI / 2, atk = pose.atk || 0, shoot = !!pose.shoot, rear = atk === 1, bite = atk === 2;
    const gy = 66, bob = walking(pose) ? Math.abs(Math.sin(ph)) * 0.7 : 0;
    const lx = bite ? 4 : rear ? -1.5 : shoot ? -2 : 0; // lunge / rock back
    // the pedicel (the waist): everything pivots on it. pitch > 0 raises the front
    const PX = 56 + lx, PY = 38 - bob - (shoot ? 2 : rear ? 1 : 0) + (bite ? 1.5 : 0), pitch = rear ? 0.24 : shoot ? -0.06 : bite ? -0.14 : 0;
    const rot = (x, y, a, ox = PX, oy = PY) => { const ca = Math.cos(-a), sa = Math.sin(-a), dx = x - ox, dy = y - oy; return [ox + dx * ca - dy * sa, oy + dx * sa + dy * ca]; };
    const F = (x, y) => rot(PX + x, PY + y, pitch); // a point on the front half (carapace / head), local to the pedicel
    // the abdomen: hangs off the pedicel, tilted so its rear rides high; it sags when she rears, tucks under to spin
    const abA = shoot ? -0.62 : rear ? 0.14 : bite ? -0.08 : 0; // its own pitch (positive swings it down and under)
    const AB_ = (x, y) => rot(PX + x, PY + y, abA);
    const [ax, ay] = AB_(-18, -5.5), aRot = 0.2 - abA, arx = 17.5, ary = 13.6;
    const body = pal.body, dk = sh(body, -0.4), lt = sh(body, 0.3), lt2 = sh(body, 0.5), legN = sh(body, 0.16), legF = sh(body, -0.22);

    // ---- legs: four pairs, sockets along the carapace's lower flank. Like the regular spider's, every knee arches high above
    // the body; the front pairs come down in front of the face, the back pairs pass over the abdomen and down behind it.
    // No joint or segment cuts through the body: only a femur's root lies on the carapace (its socket); the near legs are
    // drawn in front of the body (after the fangs), the far legs behind it. A tetrapod gait.
    const [cx, cy] = F(8, -1.5), cRot = -pitch, [hx, hy] = F(18.5, -2.4); // the carapace and the head bulge
    const spread = rear ? 1 : bite ? 0.4 : shoot ? 0.2 : 0, strike = bite ? 1 : 0;
    const crownH = 1.6; // (her bare brow)
    const ABD = [ax, ay, arx + 0.9, ary + 0.9, aRot], CAR = [cx, cy, 12.8, 9, cRot], HEAD = [hx, hy, 7.6, 6.6, cRot];
    const CROWN = [...F(13.75, -8.8 - crownH * 0.42), 8.4, crownH * 0.55 + 1.2, cRot], JAW = [...F(24.8 + strike * 1.5, 7.8 + strike), 5.6, 7.4, cRot], EYES = [...F(21, -4.6), 5.4, 3.8, cRot];
    const ALL = [ABD, CAR, HEAD, CROWN, JAW];
    // how deep a point of radius r sits inside an ellipse [x, y, rx, ry, rot] (0 when clear)
    const sink = (e, x, y, r) => { const ca = Math.cos(-e[4]), sa = Math.sin(-e[4]), dx = x - e[0], dy = y - e[1], u = dx * ca - dy * sa, v = dx * sa + dy * ca, rx = e[2] + r, ry = e[3] + r, q = (u * u) / (rx * rx) + (v * v) / (ry * ry);
      return q < 1 ? (1 - Math.sqrt(q)) * Math.min(rx, ry) : 0; };
    const depth = (list, a, b, r1, r2, from = 0) => { let d = 0; for (let j = 0; j <= 12; j++) { const t = from + (1 - from) * j / 12, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), r = lerp(r1, r2, t) + 0.7; for (const e of list) d = Math.max(d, sink(e, x, y, r)); } return d; };
    // joint targets, local to the pedicel (they turn with the carapace): the femurs fan out like the regular spider's (the
    // front pair leaning forward over the brow, the back pair leaning back over the abdomen's shoulder), the knees arch a
    // little above the body, then the front legs come down in front of the face and the back legs over the abdomen and
    // down behind it. The solver below only nudges them where a pose would put a joint or segment into the body.
    // (the feet stand out at the front and back, clear of the middle columns that a corpse folds as hanging legs, js/ragdoll.js)
    const HIP = [[11, 5.2], [8.6, 6.2], [6.1, 6.4], [3.6, 5.9]], FOOT = [45, 30, -29, -46], FZ = [21, 42, 44, 25], TL = 0.34; // (FZ: how far to her side each foot stands; TL: how much of that shows, seen from a little above: the near feet come down lower on the screen, the far ones higher, as in her other views)
    const KNEE = [[19, -21], [12, -26], [-4, -25.5], [-11, -26.5]], AXO = [8, -1.5, -1.5, 2], AYO = [0.26, 0.4, 0.22, 0.3];
    // spinning (the abdomen tipped up over her back), the back pair crouch under it instead, feet drawn in beneath
    const KNEE_SH = [[-7, 4], [-14, 4.5]], FOOT_SH = [-24, -34];
    const LEGS = []; // the legs' joints (art units), kept on the frame for the overlap check
    const GA = G.Gait && G.Gait.eight(pose, { k, ax: 52, A: 8, up: 6, leg: 26, cad: 1.2, xs: FOOT.map((v) => 56 + v), L: 3.4, z: FZ });
    const plan = (i, near) => {
      const p = ph + (i % 2) * PI + (near ? 0 : PI), moving = walking(pose), front = i < 2, dir = front ? 1 : -1, zy = (near ? 1 : -1) * FZ[i] * TL * (shoot && !front ? 0.5 : 1);
      const Fg = GA && GA.of(i, near), stroke = Fg ? Fg.x : moving ? Math.sin(p) * 4.5 : 0, up = Fg ? -Fg.y : moving ? Math.max(0, Math.cos(p)) * 3.6 : 0;
      const hip = F(HIP[i][0] + (near ? 0 : 0.6), HIP[i][1] - (near ? 0 : 2.4));
      const tuck = shoot && !front; // (the back legs under the raised abdomen)
      let fx = PX + (tuck ? FOOT_SH[i - 2] : FOOT[i]) + stroke, fy = gy - 0.5 + zy - up;
      if (rear && i === 0) { fx = PX + 41 * (near ? 1 : 0.93); fy = PY - 12 + zy * 0.5; } // the front legs raised high, threatening
      else if (rear && i === 1) { fx = PX + 37 * (near ? 1 : 0.93); fy = gy - 10 + zy; }
      else if (bite && i === 0) { fx += 3; } else if (bite && i === 1) { fx += 2; }
      else if (shoot && i === 0) { fx = PX + 43 * (near ? 1 : 0.93); fy = gy - 1.5 + zy; }
      const w = near ? 1 : 0.85, R = [2.25 * w, 1.85 * w, 1.75 * w, 1.3 * w, 1.2 * w, 0.6 * w];
      // the far legs' knees sit a touch higher and further out, so they peek past the near ones
      const KN = tuck ? KNEE_SH[i - 2] : KNEE[i];
      let [kx, ky] = F(KN[0] + (near ? 0 : dir * 2.2) + stroke * 0.25, KN[1] + (near ? 0.18 : 0.3) * zy - (rear && front ? 4 : 0) + (moving ? up * 0.4 : 0));
      let anx = fx - dir * AXO[i], any = lerp(ky, fy, AYO[i]);
      const FEM = near ? [JAW, EYES] : [JAW];
      for (let it = 0; it < 14; it++) {
        // knee: clear of everything; femur: clear of the jaws (and the eyes, in front), and of the abdomen past its root
        const dk = depth(ALL, [kx, ky], [kx, ky], R[1], R[1]), df = Math.max(depth(FEM, hip, [kx, ky], R[0], R[1], 0.12), depth([ABD], hip, [kx, ky], R[0], R[1], 0.45));
        if (tuck) ky += dk * 0.8 + df * 0.5; // (under the abdomen: ease down, not up)
        else { ky -= dk * 0.8 + df * 0.3; kx += df * 0.6 * (front ? -1 : 1); }
        // tibia and metatarsus: clear of the whole body; the ankle eases outward and up
        const da = depth(ALL, [anx, any], [anx, any], R[3], R[3]), dt = depth(ALL, [kx, ky], [anx, any], R[2], R[3]), dm = depth(ALL, [anx, any], [fx, fy], R[4], R[5]);
        if (!tuck) ky -= dt * 0.4; any -= dt * 0.35 + da * 0.4; anx += dir * (dt * 0.25 + dm * 0.8 + da * 0.6);
        ky = Math.max(R[1] + 2, ky); anx = Math.max(2, Math.min(CW - 2, anx)); any = Math.min(any, fy - 6);
        if (front) anx = Math.max(anx, kx + 4); else anx = Math.min(anx, kx - 4);
      }
      LEGS.push({ i, near, pts: [hip, [kx, ky], [anx, any], [fx, fy]], r: R });
    };
    const drawLeg = (L) => {
      const { i, near, pts: [hip, [kx, ky], [anx, any], [fx, fy]], r: R } = L, col = near ? legN : legF;
      A.part(g, near ? 'wingN' : 'wingF', { root: hip, z: near ? 0.35 : -0.35, out: i === 1 || i === 2 ? 0.88 : 0.64, t: 1.5 * k }); // (each leg a layer of its own for the turned views: it spreads out sideways from its socket)
      seg(P, hip, [kx, ky], R[0], R[1], col, near); // femur, rising from its socket
      seg(P, [kx, ky], [anx, any], R[2], R[3], col, near); // patella + tibia, reaching out over the body
      seg(P, [anx, any], [fx, fy], R[4], R[5], col, near); // metatarsus + tarsus down to the claw
      if (near) {
        P.e(kx - 0.3, ky - 0.2, 1.5, 1.4, pal.band || lt); P.e(kx - 0.7, ky - 0.8, 0.6, 0.5, sh(pal.band || lt, 0.4)); // the knee
        P.e(anx, any, 1.1, 1, pal.band || sh(col, 0.2));
        // bristles along the femur and tibia
        const sm = pal.spine ? 1.5 : 1, sw = pal.spine ? 0.6 : 0.5, sc = pal.spine || pal.hair; // (T3: long pale spines)
        for (let j = 1; j < 4; j++) { const t = j / 4, x = lerp(hip[0], kx, t), y = lerp(hip[1], ky, t); P.l(x, y, x + (i < 2 ? -1.4 : 1.4) * sm, y - 1 * sm, sw, sc); }
        for (let j = 1; j < 4; j++) { const t = j / 4, x = lerp(kx, anx, t), y = lerp(ky, any, t); P.l(x, y, x + (i < 2 ? 1.5 : -1.5) * sm, y - 0.9 * sm, sw, sc); }
        if (pal.spine) for (let j = 1; j < 3; j++) { const t = j / 3, x = lerp(anx, fx, t), y = lerp(any, fy, t); P.l(x, y, x + (i < 2 ? 1.3 : -1.3), y - 0.5, 0.5, sc); } // and down the metatarsus
        P.l(fx, fy, fx + (i < 2 ? 1 : -1), fy + 0.4, 0.6, dk); // the claw
      }
    };
    for (const i of [2, 1, 3, 0]) plan(i, false); // (the furthest first)
    for (const i of [3, 0, 2, 1]) plan(i, true);
    for (const L of LEGS) if (!L.near) drawLeg(L);

    // ---- abdomen ----
    A.part(g, 'body', { zs: 1 }); er(g, ax, ay, arx + 0.9, ary + 0.9, aRot, sh(body, -0.55));
    er(g, ax, ay, arx, ary, aRot, body);
    er(g, ax + 1.5, ay + 4.5, arx * 0.85, ary * 0.55, aRot, dk); // the shadowed belly
    er(g, ax - 2, ay - 6, arx * 0.72, ary * 0.36, aRot, lt); // the lit back
    er(g, ax - 4, ay - 8.5, arx * 0.4, ary * 0.14, aRot, lt2);
    const A2 = (x, y) => { const ca = Math.cos(aRot), sa = Math.sin(aRot); return [ax + x * ca - y * sa, ay + x * sa + y * ca]; }; // abdomen-local
    // hairs round the rim
    for (let i = 0; i < 26; i++) { const a = -PI * 0.95 + i * 0.12, [x, y] = A2(Math.cos(a) * arx, Math.sin(a) * ary); P.l(x, y, x - 1 + Math.cos(a) * 1.6, y + Math.sin(a) * 1.6 - 0.4, 0.55, i % 3 ? pal.hair : lt); }
    A.topGlass(P, A2, arx, ary, { x0: -1.5, L: 11, w0: 0.1, w1: 0.85, col: pal.mark, dark: pal.mark2, edge: pal.edge }); // the hourglass on top of her back: from the side it lies squeezed along the crest
    if (pal.spots) for (const [u0, v0] of [[13, -4], [6, -8], [-6, -9], [-14, -5], [16, 3], [-17, 2]]) { const [x, y] = A2(u0, v0); P.e(x, y, 0.9, 0.7, pal.spots); }
    // the spinnerets at the tail end (aimed forward when she tucks under to spin)
    { const [sx, sy] = A2(-arx + 0.6, 2.4), [sx2, sy2] = A2(-arx - 3.4, 3.8), [sx3, sy3] = A2(-arx - 2.6, 1.2);
      seg(P, [sx, sy], [sx2, sy2], 1.3, 0.7, sh(body, 0.1), true); seg(P, [sx, sy - 0.6], [sx3, sy3], 1.1, 0.6, body, true);
      if (shoot) { P.e(sx2 - 0.6, sy2, 1.2, 1.2, '#f4f0e8'); P.px(sx2 - 1, sy2 - 0.6, '#ffffff'); } }

    // ---- carapace (cephalothorax) and head ----
    A.part(g, 'body', { zs: 1.05 }); er(g, cx, cy, 12.8, 9, cRot, sh(body, -0.55)); er(g, cx, cy - 0.2, 12, 8.3, cRot, body);
    er(g, cx - 1.5, cy - 3.6, 9, 3.6, cRot, lt); er(g, cx - 2.8, cy - 5.6, 5.2, 1.3, cRot, lt2);
    er(g, cx + 1, cy + 4.6, 10, 2.8, cRot, dk);
    { const [fvx, fvy] = F(6.5, -5); for (let i = 0; i < 6; i++) { const a = -PI * 0.15 + i * 0.5; P.l(fvx, fvy, fvx + Math.cos(a) * 6, fvy + Math.sin(a) * 3.4 + 2, 0.5, sh(body, -0.2)); } P.e(fvx, fvy, 1, 0.6, dk);
      if (T >= 3) { for (let i = 0; i < 6; i++) { const a = -PI * 0.15 + i * 0.5, ex = Math.cos(a) * 6, ey = Math.sin(a) * 3.4 + 2; P.l(fvx + ex * 0.35, fvy + ey * 0.35, fvx + ex * 0.92, fvy + ey * 0.92, 0.35, pal.edge); } P.e(fvx, fvy, 0.9, 0.55, pal.mark); P.px(fvx - 0.3, fvy - 0.3, '#ffb0c0'); } } // radial grooves (gold-traced at T3)
    // the head, a bulge at the front of the carapace
    A.part(g, 'head', { zs: 1 }); er(g, hx, hy, 7.6, 6.6, cRot, sh(body, -0.5)); er(g, hx - 0.2, hy - 0.2, 7, 6, cRot, sh(body, 0.05)); er(g, hx - 1.4, hy - 3, 4.4, 1.8, cRot, lt);

    // ---- chelicerae (the fangs' heavy bases) and the hooked fangs ----
    const chel = (dx, col, fcol, open) => {
      const b0 = F(22 + dx, 1.5), b1 = F(24.5 + dx + strike * 1.5, 7 + strike * 1.2);
      seg(P, b0, b1, 2.8, 2.3, col, true);
      const fa = 0.95 + open * 0.9 - strike * 0.2 - pitch, fl = 5.2;
      const t0 = [b1[0] + 0.4, b1[1] + 1.6], t1 = [t0[0] + Math.cos(fa) * fl * 0.55, t0[1] + Math.sin(fa) * fl * 0.55], t2 = [t1[0] - Math.cos(fa + 0.9) * 2.6, t1[1] + Math.sin(fa + 0.6) * 2.4];
      P.l(t0[0], t0[1], t1[0], t1[1], 1.5, sh(fcol, -0.45)); P.l(t0[0] - 0.2, t0[1] - 0.2, t1[0] - 0.2, t1[1] - 0.2, 1, fcol); P.l(t1[0], t1[1], t2[0], t2[1], 0.9, fcol);
      P.px(t1[0] - 0.4, t1[1] - 0.6, sh(fcol, 0.5));
      return t2;
    };
    A.part(g, 'head'); if (bite || rear) { const m = F(26, 6.5 + strike); P.e(m[0], m[1], 2.4, 1.8, '#5a0a18'); P.e(m[0] - 0.4, m[1] - 0.3, 1.4, 0.9, '#9a1a30'); } // the maw between them
    A.part(g, 'legF', { z: 0, zp: -2.7 * k }); chel(-2.6, sh(body, -0.18), sh('#e8dcc4', -0.3), -spread * 0.7);
    // pedipalps: short feelers in front of the fangs
    A.part(g, 'legF', { z: 0, zp: -4.4 * k }); { const p0 = F(23, 2.2), p1 = F(30 + strike * 2, 1 - spread * 3), p2 = F(31.5 + strike * 2, 6 - spread * 2); seg(P, p0, p1, 1.3, 1, legF, false); seg(P, p1, p2, 1, 0.8, legF, false); }
    A.part(g, 'legN', { z: 0, zp: 2.7 * k }); const tip = chel(0, sh(body, 0.06), T >= 3 ? '#f2ead8' : '#e8dcc4', spread);
    A.part(g, 'legN', { z: 0, zp: 4.4 * k }); { const p0 = F(23.5, 3), p1 = F(31 + strike * 2, 2.5 - spread * 3), p2 = F(33 + strike * 2, 7.5 - spread * 2); seg(P, p0, p1, 1.4, 1.1, legN, true); seg(P, p1, p2, 1.1, 0.9, legN, true); P.e(p2[0], p2[1], 1, 0.9, sh(legN, 0.25)); }
    if (bite) { P.px(tip[0], tip[1] + 1.4, pal.venom); P.px(tip[0], tip[1] + 2.6, pal.venom); P.px(tip[0] - 0.6, tip[1] + 3.6, sh(pal.venom, -0.2)); }


    for (const L of LEGS) if (L.near) drawLeg(L); // the near legs, in front of the body

    // ---- eyes: two great front eyes, a pair beside them, four small ones in a row on the brow ----
    A.part(g, 'eyes', { mirror: true, zs: 9, t: 0.7 * k, root: F(26.5, -3), out: 0.8 }); const eyes = [];
    { const big = [[22.6, -3.4, 1.55], [24.3, -1.4, 1.45]], mid = [[20.8, -5, 0.95], [23.8, -4.6, 0.9]], sm = [[17.2, -6.4], [18.6, -6.9], [20.1, -7.1], [21.6, -6.9]];
      for (const [x, y, r] of big) { const [ex, ey] = F(x, y); P.e(ex, ey, r + 0.6, r + 0.6, '#120810'); P.e(ex, ey, r, r, sh(pal.eye, -0.25)); P.e(ex - 0.2, ey - 0.2, r * 0.6, r * 0.6, pal.eye); P.px(ex - r * 0.5, ey - r * 0.6, '#ffffff'); eyes.push([ex, ey]); }
      for (const [x, y, r] of mid) { const [ex, ey] = F(x, y); P.e(ex, ey, r + 0.4, r + 0.4, '#120810'); P.e(ex, ey, r, r, pal.eye); eyes.push([ex, ey]); }
      for (const [x, y] of sm) { const [ex, ey] = F(x, y); P.px(ex, ey, '#120810'); P.px(ex + 0.5, ey - 0.3, pal.eye); eyes.push([ex, ey]); } }

    g.setTransform(1, 0, 0, 1, 0, 0);
    fin(c, 733 + T * 5 + walk + atk * 7 + (shoot ? 3 : 0), 0.09, 0.1);
    // crisp glow after the shading pass: the eyes (at T3 all eight burn)
    { const g2 = c.getContext('2d'), px = (x, y, col) => { g2.fillStyle = col; g2.fillRect(Math.round(x * k), Math.round(y * k), Math.max(1, Math.round(k * 0.8)), Math.max(1, Math.round(k * 0.8))); };
      for (let i = 0; i < 2; i++) { const [ex, ey] = eyes[i]; px(ex - 0.3, ey - 0.2, sh(pal.eye, 0.35)); px(ex - 0.9, ey - 0.9, '#ffffff'); }
      if (pal.glow) { g2.globalAlpha = 0.55; for (let i = 0; i < 2; i++) { const [ex, ey] = eyes[i]; px(ex + 1.4, ey - 1.2, pal.eye); px(ex - 1.6, ey + 0.8, pal.eye); } g2.globalAlpha = 1;
        for (let i = 2; i < eyes.length; i++) { const [ex, ey] = eyes[i]; px(ex - 0.1, ey - 0.2, sh(pal.eye, 0.45)); } } }
    const top = Math.min(F(13, -9.2)[1], ay - ary, ...LEGS.map((L) => L.pts[1][1] - L.r[1]));
    const [fx, fy] = F(21, -2);
    const out = frame(c, (PX - 4) * k, gy * k, (gy - top) * k, fx * k, fy * k, 6.5 * k);
    out.spin = { x: (A2(-arx - 3.4, 3.8)[0] - (PX - 4)) * k, y: (A2(-arx - 3.4, 3.8)[1] - gy) * k }; // the spinnerets (canvas px from the feet anchor)
    out.mouth = { x: (tip[0] - (PX - 4)) * k, y: (tip[1] - gy) * k };
    out.sqGeo = { k, legs: LEGS, abd: ABD, car: CAR, head: HEAD, crown: CROWN, jaw: JAW, eyes: EYES }; // (art units: the leg/body overlap check, work/spiderqueen2)
    return out;
  }
  const walking = (pose) => pose.walk != null && !pose.atk && !pose.shoot;
  A.register('beast_spiderqueen', (p, t) => queen(p, t), { shoot: true });

  // ================================================================ SPIDERLINGS
  // small and quick: a round abdomen with the queen's mark (green-striped and venomous at T2, crimson and gold at T3)
  function spiderling(pose, T) {
    const k = K * 1.04, [c, g] = A.canvas(Math.ceil(26 * k), Math.ceil(20 * k)), P = A.pen(g), B = A.beastKit(P, g); g.scale(k, k);
    const ph = (pose.walk || 0) * PI / 2, atk = pose.atk || 0, gy = 15.4, by = 10.2 - (atk === 1 ? 1 : 0) - Math.abs(Math.sin(ph)) * 0.4, lx = atk === 2 ? 1.6 : 0;
    const body = T === 1 ? '#40324a' : T === 2 ? '#34443a' : '#3a2840', dk = sh(body, -0.45), out = sh(body, -0.72), legN = sh(body, 0.3), legF = sh(body, -0.3);
    const mark = T === 1 ? '#d42c38' : T === 2 ? '#8aff4a' : '#f0304a', eye = T === 2 ? '#c8ff6a' : '#ff5a4a';
    const bx = 13 + lx, FZ = [5, 8.4, 8.8, 6.2], FOOT = [9.2, 5.2, -4.6, -9.4], KN = [5, 3, -2.8, -5.2], GA = G.Gait && G.Gait.eight(pose, { k, ax: 13 + 1 / k, A: 3, up: 1.9, leg: 4, xs: FOOT.map((v) => 13 + v), xf: FOOT.map((v) => 13 + v * 0.84), L: 1.2, z: FZ });
    const leg = (i, near) => { const p = ph + (i % 2) * PI + (near ? 0 : PI), st = GA ? GA.of(i, near).x : Math.sin(p) * 1.4, up = GA ? -GA.of(i, near).y : Math.max(0, Math.cos(p)) * 1.2, raise = atk === 1 && i === 0 ? 3.4 : 0, f = near ? 1 : 0.84, col = near ? legN : legF, zy = (near ? 1 : -1) * FZ[i] * 0.34;
      const h0 = [bx + 1.2 - i * 0.7, by - 0.2], kn = [bx + KN[i] * f + st * 0.3 + (near ? 0 : 0.8), by - 5 + zy * (near ? 0.2 : 0.3) - raise * 0.6 - up * 0.35], ft = [bx + FOOT[i] * f + st, gy - 0.5 + zy - up - raise];
      A.part(g, near ? 'wingN' : 'wingF', { root: h0, z: near ? 0.35 : -0.35, out: i === 1 || i === 2 ? 1.05 : 0.7, t: 0.6 }); if (near) { B.cap(h0, kn, 0.95, 0.9, out); B.cap(kn, ft, 0.9, 0.6, out); } B.cap(h0, kn, near ? 0.55 : 0.5, 0.5, col); B.cap(kn, ft, near ? 0.5 : 0.45, 0.3, sh(col, -0.15)); if (near) P.px(kn[0], kn[1] - 0.3, T === 2 ? mark : sh(col, 0.4)); };
    for (let i = 0; i < 4; i++) leg(i, false);
    // the abdomen: a fat glossy bead with the queen's mark
    A.part(g, 'body', { zs: 1 }); const ax = bx - 5, ay = by - 1.2; P.e(ax, ay, 4.7, 4, out); B.vol(ax, ay, 4.2, 3.5, -0.12, body, { lo: -0.42, hi: 0.26 });
    A.topGlass(P, (x, y) => [ax + x + y * 0.12, ay - x * 0.12 + y], 4.2, 3.5, { x0: -0.2, L: 2.9, w0: 0.14, w1: 1, col: mark, dark: sh(mark, -0.4) }); if (T === 3) P.px(ax - 0.4, ay - 3, '#ffd86a'); // the queen's mark on top
    B.tufts([[ax - 3.4, ay - 1.6, -2.7, 1.1], [ax - 2, ay - 2.9, -2.2, 1.1], [ax + 0.4, ay - 3.3, -1.7, 1]], dk, 0.4);
    leg(3, true); leg(2, true); leg(1, true);
    // a big-eyed head on the hard shield, little fangs under it (drawn before the front leg only)
    A.part(g, 'head', { zs: 1 }); P.e(bx + 1.4, by - 0.4, 3.1, 2.6, out); B.vol(bx + 1.3, by - 0.5, 2.7, 2.2, 0.05, sh(body, 0.08), { lo: -0.4, hi: 0.26 });
    const fo = atk === 1 ? 0.9 : 0; for (const q of [2, 3.3]) { P.l(bx + q, by + 1, bx + q + 0.4 + fo * 0.5, by + 2.7 + fo * 0.3, 0.95, '#efe4cc'); }
    leg(0, true);
    g.setTransform(1, 0, 0, 1, 0, 0);
    fin(c, 911 + T + (pose.walk || 0) + atk * 3, 0.06, 0.08);
    { const E = (x, y, w, col) => { g.fillStyle = col; g.fillRect(Math.round((bx + x) * k), Math.round((by + y) * k), w, w); }; E(2.2, -1.1, 2, '#120a10'); E(0.9, -1.2, 2, '#120a10'); E(2.7, -1.1, 1, eye); E(1.4, -1.2, 1, eye); E(1.9, -2.2, 1, eye); }
    return frame(c, bx * k - 1, gy * k, (gy - by + 5) * k, (bx + 1.6) * k, (by - 0.8) * k, 3 * k);
  }
  A.register('beast_spiderling', (p, t) => spiderling(p, t));

  // ================================================================ UNIT DATA
  const U = {
    spider_queen: { name: 'Spider Queen', tierNames: ['Spider Queen', 'Brood Empress', 'Eternal Weaver'], race: 'Beasts', cls: 'summoner', rarity: 'legendary', count: 1, hp: 340, atk: 24, armor: 25,
      range: 110, speed: 30, aspd: 1.25, cost: 6, tierMul: [0.68, 1.75, 3.6], sprite: 'beast_spiderqueen', ranged: true, proj: 'web', weapon: 'bite', rad: 17, big: true, poise: 90, body: 'spider', foot: [6, 'claw'],
      // hybrid: webs from afar, the venomous bite once a foe on the ground gets close (ground: flyers overhead don't make her switch;
      // her webs drag them down to her instead). v0.9.15 round robin vs every legendary: T1 48% · T3 57% (8 seeds), T2 58% (4 seeds)
      hybrid: { range: 20, on: 48, off: 80, shot: 0.95, melee: 1.1, ground: true, weigh: false }, passive: 'spider_queen', _mgk: 0, /* (nothing of hers counts as magic in the tally of a fight) */ tameable: true, resist: { poison: 1 }, biomes: ['caves', 'forest', 'styx'],
      ability: { id: 'brood_burst', mana: 70, name: 'Brood Burst', desc: 'Bursts an egg sac, unleashing 2 spiderlings that skitter for the enemy\'s backline. From afar she spits webs that burst over a foe and those beside it, slow them and drag flyers out of the sky; up close she bites with venom. She lays a new spiderling every few seconds (up to 2 at once).',
        up: ['T2: 4 venomous spiderlings, and her brood grows to 4.', 'T3: 5 spiderlings, venom-soaked webs, and a web net that roots the thickest knot of enemies for 2.5s.'] } },
    spiderling: { name: 'Spiderling', race: 'Beasts', cls: 'brawler', rarity: 'common', hidden: true, count: 1, hp: 16, atk: 3.6, armor: 0, range: 9, speed: 54, aspd: 0.75, cost: 1, tierMul: [1, 1.8, 3.2],
      sprite: 'beast_spiderling', weapon: 'bite', rad: 4, body: 'spider', foot: [1, 'claw'], passive: 'spiderling', resist: { poison: 1 }, onHit: { status: 'poison', dur: 2, power: 0.6, chance: 0.3 },
      ability: { id: 'scurry', mana: 45, name: 'Plague Scurry', desc: 'Darts at the most wounded enemy nearby and bites, poisoning it.' } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });

  // ================================================================ BEHAVIOUR
  const SQ = { every: [7, 5.5, 4.8], cap: [2, 4, 5], burst: [2, 4, 5], first: 2.5, webSlow: 0.55, webDur: 2.4, burstR: 30, burstN: [2, 3, 3], burstD: 0.6, netR: 48, netDur: 2.5, venom: 0.18, webVenom: 0.15, ground: [1.5, 1.8, 2.1] };
  // (user, 28 Dec: "Look into spider queen legendary balance, team fight and 1v1": 74-81% of her duels, 45-57% in teams. Less venom in her bite, flyers down for less long; and her webs burst: burstN others within burstR are caught in it as well, for burstD of the damage)
  G.SPIDER_QUEEN = SQ; // (tunable)
  const AP = (u) => u.atk * (u.ap || 1);
  const brood = (api, u) => api.units.filter((v) => v.alive && !v.gone && v.owner === u && v.def.id === 'spiderling');
  const sortList = (api) => (api.B.sortFx = api.B.sortFx || []);
  const ground = (api) => (api.B.groundFx = api.B.groundFx || []);

  // The outline of a body as it is drawn, row by row (4 px a row, from its feet up): [left, right] of its trunk, px from its feet; wings and long tails only as far as
  // a thread would go round them. Read once from its picture for each way it faces, then kept
  const OUTL = new Map();
  function outline(v) {
    const e = v._e8 || (v.spr.walk && v.spr.walk[0]); if (!e || !e.c) return null; const key = v.def.sprite + v.tier + (v._e8 ? v._e8n : ''); let o = OUTL.get(key); if (o !== undefined) return o;
    o = null; try { const w = e.c.width, h = e.c.height, d = e.c.getContext('2d').getImageData(0, 0, w, h).data, ax = Math.round(e.ax), ay = Math.round(e.ay), tall = Math.max(8, G.barH(v)), lim = Math.max(v.rad * 1.6, tall * 0.27), R = [];
      for (let q = 0; q * 4 < tall; q++) { let l = 1e9, r = -1e9; for (let y = ay - q * 4 - 4; y < ay - q * 4; y++) if (y >= 0 && y < h) for (let x = Math.max(0, Math.ceil(ax - lim)); x < Math.min(w, ax + lim); x++) if (d[(y * w + x) * 4 + 3] > 120) { if (x - ax < l) l = x - ax; if (x - ax + 1 > r) r = x - ax + 1; } R.push(r > l ? [l, r] : null); }
      while (R.length && !R[R.length - 1]) R.pop(); for (let q = 0; q < R.length; q++) if (!R[q]) { let k = q + 1; while (k < R.length && !R[k]) k++; R[q] = (q ? R[q - 1] : R[k]).slice(); } if (R.length > 1) o = R.map((_, q) => [0, 1].map((k) => { let s = 0, n = 0; for (let j = q - 2; j <= q + 2; j++) if (R[j]) { s += R[j][k]; n++; } return s / n; })); } catch (er) { o = null; }
    OUTL.set(key, o); return o;
  }
  // silk wound round a caught unit (drawn just over it, while the web holds): from edge to edge of its own outline, feet to shoulders, more turns of it the taller it is.
  // (It was measured by its footprint, so a giant had it round the shins. User, 26 Dec: "Ensure when creatures are webbed, it fits the size of their model. Right now the balor is getting his legs webbed")
  function webOn(api, v, dur, heavy) {
    const B = api.B; v._sqWeb = Math.max(v._sqWeb || 0, B.time + dur); if (v._sqWebFx) { v._sqWebFx.heavy = v._sqWebFx.heavy || heavy; return; }
    const seed = Math.abs((v.x * 13 + v.y * 7) | 0), rnd = (i, k) => { const q = Math.sin(seed * 0.37 + i * 12.9898 + k * 78.233) * 43758.5453; return q - Math.floor(q); }, fx = { heavy, get y() { return v.y + 0.05; },
      done: (bt) => !v.alive || v.gone || bt > v._sqWeb,
      draw: (ctx, bt) => { const left = v._sqWeb - bt, al = Math.max(0, Math.min(1, left / 0.4)) * 0.85, O = outline(v), ek = v.elderK || 1, sg = v._e8 ? Math.sign(v._e8s || 1) || 1 : v.face < 0 ? -1 : 1, x0 = v.x, y0 = v.y - (v.alt || 0) - (v.z || 0) + (v._bdy || 0) + (v._pic ? v._pic.dn : 0);
        const h = (O ? O.length * 4 : v.spr.h * 0.9) * ek, at = (f) => { const q = O ? O[Math.max(0, Math.min(O.length - 1, Math.floor(f * O.length)))] : [-v.rad * 1.3, v.rad * 1.3]; return sg > 0 ? [q[0] * ek, q[1] * ek] : [-q[1] * ek, -q[0] * ek]; }, X = (f, side) => x0 + at(f)[side], Y = (f) => y0 - h * f, big = h > 44;
        ctx.save(); ctx.lineCap = 'round';
        if (fx.heavy) { ctx.fillStyle = '#f4f0e8'; ctx.globalAlpha = al * 0.3; ctx.beginPath(); const N = 12, top = 0.8; for (let i = 0; i <= N; i++) { const f = 0.04 + top * i / N; i ? ctx.lineTo(X(f, 0), Y(f)) : ctx.moveTo(X(f, 0), Y(f)); } for (let i = N; i >= 0; i--) { const f = 0.04 + top * i / N; ctx.lineTo(X(f, 1), Y(f)); } ctx.closePath(); ctx.fill(); } // wrapped up: a pale cocoon in its own shape
        const n = Math.round(Math.max(4, Math.min(15, 2.5 + h / 7.5)) * (fx.heavy ? 1.5 : 1)); ctx.strokeStyle = '#f2eee6';
        for (let i = 0; i < n; i++) { const f = 0.08 + 0.78 * (i + 0.15 + rnd(i, 1) * 0.7) / n, g = Math.max(0.05, Math.min(0.9, f + (rnd(i, 2) * 0.24 + 0.05) * (i % 2 ? 1 : -1))), xa = X(f, 0), xb = X(g, 1), sag = (xb - xa) * 0.13; // each thread goes round the front of it and hangs a little
          ctx.globalAlpha = al * (0.7 + 0.3 * rnd(i, 3)); ctx.lineWidth = big && i % 3 === 0 ? 1.6 : 1; ctx.beginPath(); ctx.moveTo(xa, Y(f)); ctx.quadraticCurveTo((xa + xb) / 2, (Y(f) + Y(g)) / 2 + sag, xb, Y(g)); ctx.stroke(); }
        ctx.globalAlpha = al; ctx.fillStyle = '#fbf8f2'; for (let i = 0, k = 3 + Math.round(h / 22); i < k; i++) { const f = 0.14 + 0.66 * rnd(i, 4), q = at(f), s = big ? 3 : 2; ctx.fillRect(Math.round(x0 + q[0] + (q[1] - q[0]) * (0.2 + 0.6 * rnd(i, 5))), Math.round(Y(f)), s, s - 1); } // clots of silk
        ctx.globalAlpha = al * 0.75; ctx.lineWidth = big ? 1.4 : 1; for (const s of [0, 1]) for (const f of big ? [0.22, 0.46] : [0.36]) { const xe = X(f, s), d = (s ? 1 : -1) * (4 + h * f * 0.42); ctx.beginPath(); ctx.moveTo(xe, Y(f)); ctx.lineTo(xe + d, y0 + 1); ctx.stroke(); } // anchor lines to the ground
        ctx.restore(); } };
    v._sqWebFx = fx; sortList(api).push(fx);
    const clear = () => { if (v._sqWebFx === fx) v._sqWebFx = null; }; fx.done = ((d) => (bt) => { const r = d(bt); if (r) clear(); return r; })(fx.done);
  }
  // silk fouls the wings: dragged down out of the sky for a moment (g seconds; and then no web drags it down again for `rest` seconds) -> true: it was. (Hers, and the Giant Spiders': js/units/beasts.js)
  function webDown(api, t, g, rest) {
    const B = api.B; if (!api.flying(t) || t.held || t.swallowed || t._sqDownCD > B.time) return false;
    t._sqDownCD = B.time + g + rest; t.grounded = Math.max(t.grounded || 0, g); t.z = Math.max(t.z || 0, t.alt); t.alt = 0; t.vz = Math.min(t.vz || 0, -30); t.channel = null;
    api.text(t.x, t.y - t.z - t.spr.h - 10, 'WEBBED DOWN', '#f4f0e8', 0.9); webOn(api, t, g, true); return true;
  }
  // a web net on the ground (T3 Brood Burst): spokes and rings under everyone, fading
  function webNet(api, x, y, r, dur) {
    const B = api.B, t0 = B.time;
    ground(api).push({ draw: (ctx, bt) => { const age = bt - t0; if (age > dur) return false; const al = Math.min(1, age * 6) * Math.min(1, (dur - age) / 0.5) * 0.6;
      ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = '#eeeae2'; ctx.lineWidth = 1;
      for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; ctx.beginPath(); ctx.moveTo(Math.round(x), Math.round(y)); ctx.lineTo(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.5)); ctx.stroke(); }
      for (const q of [0.3, 0.55, 0.8, 1]) { ctx.beginPath(); for (let i = 0; i <= 10; i++) { const a = i / 10 * PI * 2, rr = r * q * (0.92 + ((i * 7) % 3) * 0.04); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.5; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); }
      ctx.restore(); } });
  }
  function hatch(api, u, n, venom) {
    const out = [], T = u.tier || 1;
    for (let i = 0; i < n; i++) {
      const a = PI * (0.55 + 0.9 * (i + 0.5) / Math.max(1, n)) + (api.R() - 0.5) * 0.3, d = u.rad * 0.9 + api.R() * 6;
      const x = u.x - u.face * (u.rad * 0.7) + Math.cos(a) * d * 0.5 * -u.face, y = u.y + Math.sin(a) * d * 0.55 * (i % 2 ? 1 : -1);
      const m = api.summon(u, 'spiderling', T, x, y, {}); if (!m) break;
      m.venom = !!venom; m.face = u.face; m.z = 2; m.vz = 40; m.vx = -u.face * 20 + (api.R() - 0.5) * 30;
      api.FX.sparkle(x, y - 3, '#f0ead8', 4); out.push(m);
    }
    if (out.length) { api.FX.dust(u.x - u.face * u.rad * 0.6, u.y, 6); if (api.S) api.S.play('splat'); }
    return out;
  }

  PS.spider_queen = {
    onStart: (api, u) => { u._broodT = SQ.first; },
    onTick: (api, u, dt) => {
      // webs leave from the spinnerets (tucked forward under her) rather than her middle
      for (const p of api.B.proj) if (p.src === u && p.kind === 'web' && !p._sq && !p.hold /* (drawn: it swells on them, wherever the picture has them, and leaves as she flicks it: js/castfx.js) */) { p._sq = true; const f = u.spr.shoot && (!G.Eight || G.Eight.have(u.spr.shoot)) ? u.spr.shoot : u.spr.walk[0], sp = f.spin || { x: 20, y: -18 };
        p.sx = u.x + u.face * sp.x; p.sz = (u.alt || 0) + (u.z || 0) - sp.y; p.x = p.sx; p.z = p.sz; }
      if (u.stun > 0 || u.held || u.swallowed || u.gone) return;
      if ((u._broodT -= dt) > 0) return;
      const T = Math.min(3, u.tier || 1); u._broodT = SQ.every[T - 1];
      if (brood(api, u).length >= SQ.cap[T - 1]) return;
      hatch(api, u, 1, T >= 2);
    },
    onHit: (api, u, t) => {
      if (!t || !t.alive) return;
      if (u.meleeMode) { api.status(t, 'poison', 4, AP(u) * SQ.venom, u); return; } // the venomous bite
      api.buff(t, 'spd', SQ.webSlow, SQ.webDur, 'sq_web'); webOn(api, t, SQ.webDur, false); // a web shot: slowed, wrapped in silk
      const T = Math.min(3, u.tier || 1), B = api.B;
      { const L = api.enemies(u).filter((v) => v !== t && v.alive && !v.gone && !(v.invis > 0) && api.dist(v, t) < SQ.burstR + v.rad).sort((a, b) => api.dist(a, t) - api.dist(b, t)).slice(0, SQ.burstN[T - 1]); // the web bursts over those beside it
        for (const v of L) { api.damage(u, v, u.atk * u.def.hybrid.shot * SQ.burstD, { knock: 0 }); if (!v.alive) continue; api.buff(v, 'spd', SQ.webSlow, SQ.webDur, 'sq_web'); webOn(api, v, SQ.webDur, false); } }
      if (T >= 3) api.status(t, 'poison', 3, AP(u) * SQ.webVenom, u); // venom-soaked silk
      webDown(api, t, SQ.ground[T - 1], 4);
    },
  };
  // spiderlings skitter past the front line for the archers and casters behind it
  PS.spiderling = {
    onHit: (api, u, t) => { if (u.venom && t && t.alive) api.status(t, 'poison', 3, AP(u) * 0.4, u); },
    onTick: (api, u, dt) => {
      if ((u._lt = (u._lt || 0) - dt) > 0) return; u._lt = 0.4;
      if (u.tgt && u.tgt.alive && u.tgt.def.ranged && !api.flying(u.tgt)) { u.retarget = Math.max(u.retarget || 0, 0.5); return; }
      let best = null, bd = 220;
      for (const v of api.enemies(u)) if (v.alive && !v.gone && v.def.ranged && !api.flying(v) && !(v.invis > 0)) { const d = api.dist(u, v); if (d < bd) { bd = d; best = v; } }
      if (best) { u.tgt = best; u.retarget = 0.6; }
    },
  };

  AB.brood_burst = (api, u, t, T) => {
    T = Math.min(3, T || 1); u.swing = 0.5; u.swingKind = 'melee'; if (G.Moves) G.Moves.act(u, 'sq_brood', 0.95, { hit: 0.14 }); // (js/moves/beasts.js)
    const room = Math.max(0, SQ.cap[T - 1] + 2 - brood(api, u).length), n = Math.min(SQ.burst[T - 1], room);
    api.FX.ring(u.x - u.face * u.rad * 0.5, u.y, 22, '#f0ead8'); api.FX.smoke(u.x - u.face * u.rad * 0.6, u.y - 10);
    for (let i = 0; i < 10; i++) api.FX.sparkle(u.x - u.face * u.rad * 0.6 + (api.R() - 0.5) * 14, u.y - 8 - api.R() * 10, i % 2 ? '#f0ead8' : '#d8ccb0', 2);
    hatch(api, u, n, T >= 2);
    if (T >= 3) { // the web net: everything round her target is caught fast
      const foes = api.enemies(u).filter((v) => v.alive && !v.gone && !api.flying(v));
      let c = null, cn = 0; for (const v of foes) { let n = 0; for (const w of foes) if (Math.hypot(w.x - v.x, (w.y - v.y) * 1.6) < SQ.netR) n++; if (n > cn || (n === cn && t === v)) { cn = n; c = v; } } // the thickest knot of foes
      if (!c) return;
      const x = c.x, y = c.y; webNet(api, x, y, SQ.netR, SQ.netDur); api.text(x, y - 18, 'WEB NET', '#f4f0e8', 1);
      for (const v of foes) if (Math.hypot(v.x - x, (v.y - y) * 1.6) < SQ.netR + v.rad) { api.buff(v, 'spd', 0.06, SQ.netDur, 'sq_net'); webOn(api, v, SQ.netDur, true); }
    }
  };

  // the web shot in flight: a wad of silk trailing a fine strand back toward her
  G.SpiderQueen = { webOn, webDown, // (the Giant Spiders spin the same silk: js/units/beasts.js)
    drawWeb(ctx, p, x, y) {
      const sx = p.sx, sy = p.sy - p.sz, a = Math.atan2(y - sy, x - sx), tl = Math.min(18, Math.hypot(x - sx, y - sy));
      ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = '#eeeae2'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(Math.round(x), Math.round(y)); ctx.lineTo(Math.round(x - Math.cos(a) * tl), Math.round(y - Math.sin(a) * tl + 1)); ctx.stroke();
      ctx.globalAlpha = 1; const r = (p.size || (p.src && p.src.def.webR) || 2.4) * (p.crit ? 1.25 : 1) * (p.hold && p.t < p.hold ? 0.3 + 0.7 * p.t / p.hold : 1) /* (webR: the smaller ones of the Giant Spiders; still on their spinnerets it swells) */, sp = (p.t || 0) * 9;
      ctx.fillStyle = '#b8b0a4'; ctx.beginPath(); ctx.arc(x, y, r + 0.6, 0, 7); ctx.fill(); ctx.fillStyle = '#f4f0e8'; ctx.beginPath(); ctx.arc(x - 0.3, y - 0.3, r, 0, 7); ctx.fill();
      ctx.strokeStyle = '#ffffff'; for (let i = 0; i < 3; i++) { const b = sp + i * 2.1; ctx.beginPath(); ctx.moveTo(Math.round(x), Math.round(y)); ctx.lineTo(Math.round(x + Math.cos(b) * (r + 2.4)), Math.round(y + Math.sin(b) * (r + 2.4))); ctx.stroke(); }
      ctx.restore();
    },
  };
})();
