// ===== WARCAMP — option B (js/eight.js): the SCALEHULK, a wingless dragon built like an ape (js/units/drakebrute.js) =====
// A high hump of shoulders over short bent hind legs, enormous scaled arms, down on its knuckles; a blunt heavy dragon's head slung low, an underbite
// with tusks that stand up out of the lower jaw, horns that curl back; a ridge of plates from its brow to a stout tail; pale plates on throat and belly.
// Three tiers: bare; a taller ridge, longer horns, scars and a bronze band; bone spurs, bronze on both arms with the links of a snapped chain, a spiked tail.
// One painter for all eight ways, in the clay of js/eight/bosses.js (E.BossKit), lit as the hydra is.
//   sprite 'drakebrute' (it walks on its knuckles), 'drakebrute_run' (the same body going flat out: a bounding gallop).
//   p.aoe 'slam' both fists | 'sweep', 'swipe' a backhand | 'haymaker', 'haymakerL' (js/units/drakebrute.js): the swing from the ground up, 0..1, it lands at 0.5
(() => {
  const E = G.Eight, A = G.Art, K = E && E.BossKit; if (!K) return;
  const { clay, CI, spline, life, stepAt, joint, l3, add, sub, len, norm, cross, perp, clamp, lerp } = K;
  const PI = Math.PI, TAU = PI * 2, S0 = Math.sin, C0 = Math.cos, SC = G.SCALE, UP = [0, 0, 1], sg = [1, -1], ez = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), fr = (x) => x - Math.floor(x), bell = (t, a, b) => (t <= a || t >= b ? 0 : S0((t - a) / (b - a) * PI));
  const EYE = { side: [-1, -1, ['###', '#yg', '.##']], front: [-2, -1, ['###', '#yg', '.##']], lit: { '#': '#120c06', y: '#ffb52e', g: '#fff2b8' }, hot: { '#': '#120c06', y: '#ff7a2a', g: '#fff2b8' }, shut: { '#': '#1c2818', y: '#2a3a22', g: '#2a3a22' }, own: [2, 10, 11, 12] };
  const SIZE = [0.29, 0.306, 0.322], HX = -22, HY = 33; // (px in one of its units, by tier; its hips, behind and above the middle of its feet)
  const cut = (t) => (t < 0 ? 0 : t > 8 ? 8 : Math.round(t));

  // ---------- what it is made of ----------
  const BRONZE = ['#2a1206', '#4e250c', '#7a4014', '#a8621e', '#cf8a30', '#e8b04c', '#f7d27c', '#fdeab4', '#fffbe8'];
  const band = (Q, t) => { Q.uv(); return fr(Q.u / 5.4) < 0.28 ? cut(t - 1.7) : t; };
  const mats = (T) => [null,
    { pal: ['#0a0f0c', '#141f18', '#202f24', '#304631', '#455f3f', '#607a4d', '#849562', '#b2ba88', '#e4e6bf'], tex: 'scale', v: 1.25, u: 1.2 }, // 1 scales
    { pal: ['#4a260c', '#7a4614', '#a86a20', '#cb8d34', '#e2ae52', '#f0c974', '#f9df9c', '#fdf0c8', '#fffdf0'], ao: 0.6, bias: 0.5, fn: (Q, t) => { Q.body(); return fr(Q.h / 6.2) < 0.27 ? cut(t - 1.8) : t; } }, // 2 the plates of throat, chest and belly
    { pal: ['#241812', '#4c3928', '#7d6446', '#ad9068', '#d0b78c', '#e6d3ac', '#f3e7c9', '#fbf5e2', '#ffffff'], ao: 0.6 }, // 3 horn, tusk and claw
    { pal: ['#1c0806', '#3a120c', '#611f12', '#8c321a', '#b24a24', '#cf6a36', '#e68e54', '#f5b784', '#fde0bc'], ao: 0.7 }, // 4 the ridge
    { pal: BRONZE, ao: 0.6, spec: 1 }, // 5 bronze
    { pal: ['#1a0508', '#3a0c12', '#5e1820', '#84262c', '#a83c3c', '#c65a54', '#dc837a', '#eeb0a4', '#fbdcd2'] }, // 6 the inside of its mouth
    { pal: ['#0f0b09', '#1f1813', '#33281e', '#4a3b2b', '#64523c', '#82704f', '#a28f68', '#c4b28a', '#e6d9b4'], tex: 'hide' }, // 7 the bare thick hide of hands, feet and muzzle
    { pal: ['#0c0d12', '#1c1e28', '#33363f', '#4f535e', '#707582', '#959ba8', '#b9bfca', '#dce0e8', '#ffffff'], ao: 0.5 }, // 8 iron links
  ];
  const MAT = [null, mats(1), mats(2), mats(3)];

  // ---------- how it moves: key poses along a blow (s), eased from one to the next ----------
  // pi: the trunk raised about the hips (+ rearing); px, py: the hips moved on ahead / up; tw: shoulders turned (+ the right one back); R, L: its fists [ahead, right, up];
  // aR, aL: 0 the fist stands on its knuckles, 1 it is off the ground; fR, fL: the hind feet ahead of where they stand; hp: the nose down; hy: the head turned; jw: the jaw; tl: the tail up
  const REST = { pi: 0, px: 0, py: 0, tw: 0, R: [17, 26, 8], L: [17, -26, 8], aR: 0, aL: 0, fR: 0, fL: 0, hp: 0.1, hy: 0, jw: 0, tl: 0 };
  const VR = { e: { R: [12, 26, 8], L: [25, -26, 8] }, se: { R: [16, 26, 8], L: [20, -26, 8] }, s: {}, ne: { R: [16, 26, 8], L: [20, -26, 8] }, n: {} };
  const mixP = (a, b, t) => { const o = {}; for (const k in REST) o[k] = Array.isArray(REST[k]) ? REST[k].map((_, i) => lerp(a[k][i], b[k][i], t)) : lerp(a[k], b[k], t); return o; };
  const track = (L, s) => { let i = 0; while (i < L.length - 2 && L[i + 1][0] <= s) i++; const [a, P] = L[i], [b, Q] = L[i + 1]; return mixP(P, Q, clamp((s - a) / (b - a), 0, 1)); };
  const P0 = (o, R) => Object.assign({}, R, o), memo = {}, swap = (P) => Object.assign({}, P, { R: [P.L[0], -P.L[1], P.L[2]], L: [P.R[0], -P.R[1], P.R[2]], aR: P.aL, aL: P.aR, fR: P.fL, fL: P.fR, tw: -P.tw, hy: -P.hy });
  // its blow: up on the left fist, the right one swung high behind its head, held, and down across its body with all of the shoulder behind it
  const BLOW = (R) => { const back = { pi: 0.36, px: -5, tw: 0.85, R: [-22, 34, 104], aR: 1, L: [16, -25, 8], hp: 0.02, jw: 0.35, tl: 0.15, fR: -4, fL: 5 }, nn = R.v[0] === 'n', hit = { pi: -0.04, px: 9, py: -3, tw: -0.62, R: [66, nn ? 12 : 5, 34], aR: 1, L: [12, -26, 8], hp: 0.16, jw: 1, tl: 0.5, fR: 4, fL: 3 }, thru = { pi: -0.1, px: 10, py: -5, tw: -0.72, R: [57, nn ? 6 : -3, 11], aR: 0.7, L: [10, -26, 8], hp: 0.24, jw: 0.7, tl: 0.35, fR: 4, fL: 3 };
    return [[0, P0({}, R)], [0.1, P0({ pi: 0.1, tw: 0.35, R: [6, 34, 38], aR: 1, jw: 0.1 }, R)], [0.2, P0(Object.assign({}, back, { pi: 0.3, R: [-18, 38, 82] }), R)], [0.27, P0(back, R)], [0.41, P0(Object.assign({}, back, { pi: 0.4, px: -7, tw: 0.95, R: [-26, 32, 106], jw: 0.6 }), R)], [0.46, P0({ pi: 0.2, px: 3, tw: 0.1, R: [30, 24, 104], aR: 1, L: [14, -25, 8], hp: 0.08, jw: 0.9, tl: 0.4 }, R)], [0.5, P0(hit, R)], [0.57, P0(thru, R)], [0.68, P0(Object.assign({}, thru, { py: -4 }), R)], [0.82, P0({ pi: 0.05, px: 4, tw: -0.2, R: [32, 20, 20], aR: 0.8, hp: 0.12, jw: 0.2, tl: 0.1 }, R)], [0.93, P0({ px: 1, R: [17, 25, 9], aR: 0.2 }, R)], [1, P0({}, R)]]; };
  // both fists: reared right up, and down with everything it weighs
  const SLAM = (R) => { const up = { pi: 0.98, px: 7, py: 3, R: [-4, 13, 126], L: [0, -13, 126], aR: 1, aL: 1, hp: -0.1, jw: 0.7, tl: -0.1, fR: 3, fL: -2 }, dn = { pi: -0.12, px: 13, py: -5, R: [55, 11, 9], L: [55, -11, 9], aR: 0.4, aL: 0.4, hp: 0.12, jw: 1, tl: 0.7, fR: 3, fL: -1 };
    return [[0, P0({}, R)], [0.12, P0({ pi: 0.4, px: 3, R: [22, 24, 44], L: [24, -24, 44], aR: 1, aL: 1, jw: 0.3 }, R)], [0.24, P0(up, R)], [0.41, P0(Object.assign({}, up, { pi: 1.04, R: [-10, 12, 126], L: [-6, -12, 126], jw: 0.9 }), R)], [0.46, P0({ pi: 0.5, px: 11, R: [44, 12, 98], L: [44, -12, 98], aR: 1, aL: 1, jw: 1, tl: 0.3, fR: 3, fL: -1 }, R)], [0.5, P0(dn, R)], [0.68, P0(Object.assign({}, dn, { py: -4, jw: 0.5, tl: 0.4 }), R)], [0.86, P0({ pi: 0.02, px: 5, R: [30, 21, 12], L: [32, -21, 12], aR: 0.4, aL: 0.4, tl: 0.1 }, R)], [1, P0({}, R)]]; };
  // a backhand right across
  const SWIPE = (R) => { const a = { pi: 0.14, tw: 0.95, R: [-8, 50, 36], aR: 1, hp: 0.08, jw: 0.3, fR: -3, fL: 5 }, m = { pi: 0.04, px: 7, tw: 0.05, R: [58, 24, 34], aR: 1, jw: 1, tl: 0.3, hp: 0.12 }, z = { pi: 0, px: 8, tw: -0.95, R: [34, -30, 30], aR: 1, L: [6, -27, 8], hp: 0.16, jw: 0.6, tl: 0.3 }; return [[0, P0({}, R)], [0.2, P0(a, R)], [0.41, P0(a, R)], [0.5, P0(m, R)], [0.6, P0(z, R)], [0.76, P0(z, R)], [1, P0({}, R)]]; };
  // the haymaker: the fist dragged far back along the ground, the whole body wound up behind it, then up from under and out over its head
  const HAY = (R) => { const back = { pi: -0.1, px: -8, py: -7, tw: 1.05, R: [-42, 34, 13], aR: 0.7, L: [20, -25, 8], hp: 0.02, jw: 0.2, tl: 0.35, fR: -6, fL: 7 }, hit = { pi: 0.4, px: 10, py: 2, tw: -0.5, R: [60, 7, 66], aR: 1, L: [6, -28, 12], aL: 0.5, hp: -0.1, jw: 1, tl: 0.1, fR: 5, fL: -3 }, high = { pi: 0.86, px: 11, py: 5, tw: -0.75, R: [30, 2, 134], aR: 1, L: [-22, -34, 44], aL: 1, hp: -0.35, jw: 1, tl: -0.1, fR: 6, fL: -4 };
    return [[0, P0({}, R)], [0.13, P0({ pi: 0.02, px: -3, py: -3, tw: 0.6, R: [-16, 38, 20], aR: 0.8, fR: -3, fL: 4 }, R)], [0.25, P0(back, R)], [0.41, P0(Object.assign({}, back, { px: -11, py: -9, tw: 1.15, R: [-47, 32, 12], jw: 0.5 }), R)], [0.465, P0({ pi: 0.06, px: 2, py: -4, tw: 0.3, R: [26, 24, 20], aR: 1, L: [12, -26, 8], hp: 0, jw: 0.9, tl: 0.2, fR: 2, fL: 2 }, R)], [0.5, P0(hit, R)], [0.57, P0(high, R)], [0.7, P0(Object.assign({}, high, { R: [24, 4, 132], pi: 0.9 }), R)], [0.84, P0({ pi: 0.3, px: 7, R: [34, 20, 52], L: [22, -25, 24], aR: 1, aL: 1, jw: 0.3, hp: 0.1, fR: 3, fL: -1 }, R)], [0.93, P0({ px: 2, py: -4, R: [18, 25, 8], L: [18, -25, 8], hp: 0.18, tl: 0.2 }, R)], [1, P0({}, R)]]; };
  const KEYS = { blow: BLOW, slam: SLAM, stomp: SLAM, burst: SLAM, sweep: SWIPE, swipe: SWIPE, haymaker: HAY, haymakerL: (R) => HAY(swap(Object.assign({}, R))).map(([s, P]) => [s, swap(P)]) }; E.hulkMoves = { KEYS, P0, swap }; // (more of them: js/moves/dragons.js)
  const keysOf = (kind, n) => memo[kind + n] || (memo[kind + n] = KEYS[kind](Object.assign({ v: n }, REST, VR[n])));

  // ==================================================================================================================
  const paint = (V, p, T, key) => {
    const k = SC * SIZE[T - 1] * G.artScale('drakebrute', T), n = V.n, side = n === 'e', straight = n === 's' || n === 'n', Lf = life(p), { mv, w, br, swy, look } = Lf, I = Lf.I, t = I ? I.t : 0, C = clay(V, k, { persp: straight ? 0.0012 : 0 }), R0 = Object.assign({}, REST, VR[n]);
    const blow = Lf.blow || p.throw, kind = p.aoe && KEYS[p.aoe] ? p.aoe : p.var && KEYS[p.var] ? p.var : 'blow', s = p.throw ? (p.k < 4 ? 0.36 : 0.55) : Lf.s, P = blow ? track(keysOf(p.throw ? 'slam' : kind, n), s) : Object.assign({}, R0), st = mv && p.st ? p.st : null, gal = st && st.go === 'gallop' ? 1 : 0;
    // standing: heavy breath, its weight from one fist to the other, a fist that scrapes at the ground, a shake of the head, a look round
    const scr = I ? bell(t, 0.44, 0.7) : 0, shk = I ? bell(t, 0.76, 0.96) : 0, swx = I ? S0(w + 0.5) : 0, dr = p.limp ? 1 : 0; if (I) { P.jw = 0.12 * Math.max(0, S0(2 * w - 0.4)) + shk * 0.45; P.pi += br * 0.018; P.hp += scr * 0.14 - shk * 0.06; }
    if (p.block) { P.pi = 0.1; P.R = [27, 14, 58]; P.L = [29, -14, 56]; P.aR = P.aL = 1; P.hp = 0.3; }
    if (dr) { P.jw = 0.5; P.hp = 0.3; }
    const bob = st ? (st.bob - st.mid) / k * 0.8 : 0, pi = P.pi + (st ? st.pitch * 0.24 : 0), tw = P.tw + (mv && !gal ? Lf.sw * -0.16 : 0) + swx * 0.05 + Lf.sh * 0.03, roll = (I ? swx * 0.03 : mv && !gal ? Lf.cw * 0.05 : 0), sz = swx * 1.6;
    const HB = [HX + P.px, sz * 0.5, HY + P.py + bob * 0.7 - (I ? 0 : 0)];
    // the body's own frame: a point of it as it stands at rest -> where it is now
    const Bv = (v, q = 1) => { const a = tw * q, c = C0(a), i = S0(a), o = 20 * q; let f = (v[0] - o) * c - v[1] * i + o, z = (v[0] - o) * i + v[1] * c, y = v[2]; // (turned about the middle of its back)
      const cr = C0(roll * q), sr = S0(roll * q); [z, y] = [z * cr - y * sr, y * cr + z * sr]; const cp = C0(pi), sp = S0(pi); return [f * cp - y * sp, z, y * cp + f * sp]; };
    const B = (f, z, y) => { const q = clamp((f - HX + (y - HY) * 0.3) / 34, 0, 1), v = Bv([f - HX, z, y - HY], q); return [HB[0] + v[0], HB[1] + v[1] + sz * q, HB[2] + v[2] + bob * 0.3 * q]; };
    const Dv = (v) => sub(Bv(v), Bv([0, 0, 0])); // (a way, not a place: turned as the body is)
    const far = (z) => (V.c > 0.3 && z < 0 ? 1 : 0), g1 = 1 + (T - 1) * 0.03, bq = br * 0.5;

    // ---- hind legs: a short thick thigh, the knee thrust out, a flat clawed foot ----
    const J = {}; for (const z of sg) { const F = blow ? null : stepAt(p, z > 0 ? 0 : 1, k), x0 = side ? (z > 0 ? -3 : 3) : 0, q0 = -19 + x0 + (F ? F.x : blow ? (z > 0 ? P.fR : P.fL) : 0), h = F ? F.h : 0, tp = F ? F.t : 0, H = B(-20, 10.5 * z, 31), b = [q0, 14.5 * z, 5.4 + h + tp * 4], kn = joint(H, b, 18, 17, [1, 0.6 * z, 0.3]), d = norm([1, 0.24 * z, -0.75 * tp]), sd = norm(cross(d, UP));
      J[z] = { H, kn, b }; C.far = far(z); C.g = z > 0 ? 3 : 4; C.ell(l3(H, kn, 0.36), [11.6 * g1, 8.6 * g1, 9.4], 1, { ax: (() => { const u = norm(sub(kn, H)), a = perp([0, 1, 0], u); return [u, a, cross(u, a)]; })() }); C.cap(H, kn, 9.4 * g1, 7, 1); C.cap(kn, b, 6.6, 5, 1);
      C.g = z > 0 ? 33 : 34; C.ell(add(b, d, 3.4), [8.4, 5.6, 3.9], 7, { ax: [d, sd, norm(cross(sd, d))] }); C.g = 0; for (let i = -1; i <= 1; i++) { const a = add(add(b, d, 8.8), sd, i * 3.6); a[2] -= 1.6; C.cap(a, add(add(a, d, 4.6), UP, -0.8), 1.9, 0.5, 3); } } C.far = 0;

    // ---- the tail: stout, carried low, its end late ----
    { const N = 5, D = [], L0 = [10, 10, 9.6, 9, 8.6]; let q = B(-28, 0, 35), a = -0.62 + P.tl * 0.55 + (n === 'n' ? 0.1 : 0); for (let i = 0; i <= N; i++) { D.push(q); if (i === N) break; const yaw = (I ? S0(w - 0.6 - i * 0.6) * 0.34 + scr * 0.2 : mv ? S0(w - 0.4 - i * 0.5) * (gal ? 0.12 : 0.3) : -P.tw * 0.45) * (0.35 + i * 0.2) + (n === 'n' ? 0.95 : n === 's' ? 0.95 : n === 'ne' ? -0.2 : side ? 0 : 0.25) * (i ? 1 : 0.5), up = a + i * 0.17 + (gal ? 0.25 + st.pitch * -0.2 : 0) + pi * 0.25; q = add(q, [-C0(up) * C0(yaw), C0(up) * S0(yaw), S0(up)], L0[i]); const lim = 4.4 - i * 0.3; if (q[2] < lim) q[2] = lim; }
      const TP = spline(D, 2), M = TP.length - 1, rad = (i) => lerp(9 * g1, 3 + (T - 1) * 0.5, Math.pow(i / M, 0.75)); J.tail = TP; C.g = 1; C.chain(TP, TP.map((_, i) => rad(i)), 1); C.g = 0; const e = TP[M], u = norm(sub(e, TP[M - 1]));
      for (let i = 1; i < M; i += 2) { const v = norm(sub(TP[i + 1], TP[i])), up = perp(UP, v), h = [5, 6.4, 7.8][T - 1] * (1 - i / M * 0.45); J['p' + i] = 1; C.ell(add(add(TP[i], up, rad(i) + h * 0.25), v, 1.4), [h * 0.62, 2, h * 0.8], 4, { ax: [norm(add(v, up, 0.35)), cross(up, v), norm(add(up, v, 0.35))] }); }
      if (T > 2) for (const z of sg) for (const i of [0, 1]) { const a = TP[M - i], o = norm([u[1] * -z, u[0] * z, 0.5]); C.cap(add(a, o, 2.4), add(add(a, o, 11 - i * 2), u, 4), 2.2, 0.4, 3); } C.cap(e, add(e, u, 6), 3 + T * 0.3, 0.8, T > 1 ? 3 : 1); }

    // ---- the trunk: hips, belly, a barrel of a chest under a high hump ----
    C.g = 1; C.ell(B(-21, 0, 33.5), [12 * g1, 12.6 * g1, 11.6], 1); C.ell(B(-10, 0, 43 + bq), [14, 13.4 * g1 + bq, 13], 1); C.ell(B(6, 0, 57 + bq), [15.6, 18.4 * g1 + bq, 17], 1); C.ell(B(-6.5, 0, 56 + bq), [13, 16.4 * g1, 14], 1, { p: pi + 0.5 }); C.ell(B(1.5, 0, 70.5 + bq), [17, 20 * g1, 14.4], 1, { p: pi - 0.3 }); C.g = 0;
    C.g = 6; C.ell(B(12, 0, 51 + bq), [12.6, 13, 14], 2, { p: pi }); C.ell(B(-1, 0, 38.6 + bq * 0.6), [15, 11, 10.6], 2, { p: pi + 0.6 }); C.ell(B(19, 0, 60), [9, 9.8, 9], 2, { p: pi }); C.g = 0;

    // ---- where its fists are ----
    const SH = {}, ARM = {}, FS = {}; for (const z of sg) { SH[z] = B(11, 21 * z * g1, 64 + bq); const F = blow || p.block ? null : stepAt(p, z > 0 ? 2 : 3, k), air = z > 0 ? P.aR : P.aL; let H = (z > 0 ? P.R : P.L).slice(), a = air; if (F) { H = [H[0] + F.x, H[1] * (gal ? 0.86 : 0.96), H[2] + F.h]; a = clamp(F.up / 7, 0, 1); }
      if (I && z > 0 && scr > 0) { const q = clamp((t - 0.44) / 0.26, 0, 1), d1 = S0(q * TAU * 2); H = [H[0] + scr * (3 + 7 * d1), H[1], H[2] + scr * 1.6 * Math.max(0, C0(q * TAU * 2)) * 2]; a = scr * 0.25; }
      if (dr) { H = add(SH[z], [6, 4 * z, -46]); a = 0.6; } const D = len(sub(H, SH[z])); if (D > 58) H = add(SH[z], norm(sub(H, SH[z])), 58); FS[z] = [H, a]; }
    // ---- the arms: shoulder, upper arm, a forearm as thick as a man, a clawed fist ----
    for (const z of sg) { C.far = far(z); const S = SH[z], [H, air] = FS[z], El = joint(S, H, 28.6, 30, air > 0.6 && H[2] > S[2] ? [-0.3, 0.9 * z, -0.2] : [-0.75, 0.62 * z, 0.1]), fd = norm(sub(H, El)), ud = norm(sub(El, S)), out = perp([0, z, 0.15], fd); ARM[z] = [S, El, H]; C.g = z > 0 ? 7 : 5;
      C.ell(add(l3(S, El, 0.12), [0, 1.4 * z, 1.6]), [13.4 * g1, 12 * g1, 11.6], 1, { ax: (() => { const a = perp([0, 1, 0], ud); return [ud, a, cross(ud, a)]; })() }); C.cap(S, El, 10.2 * g1, 8.6, 1); { const bi = perp([1, 0, 0], ud); C.ell(add(l3(S, El, 0.55), bi, 2.6), [9.6, 7.2, 7.2], 1, { ax: [ud, perp([0, 1, 0], ud), cross(ud, perp([0, 1, 0], ud))] }); }
      C.g = z > 0 ? 27 : 28; const m = l3(El, H, 0.38); C.chain([El, m, add(H, fd, -3)], [8.8 * g1, 11.4 * g1, 8.2 * g1], 1);
      C.g = z > 0 ? 31 : 32; const fw = norm(l3([1, 0.06 * z, -0.28], fd, clamp(air * 1.2, 0, 1))), sdv = norm(perp([0, 1, 0], fw)), nn = norm(cross(sdv, fw)), up = nn[2] < 0 ? nn.map((v) => -v) : nn; C.ell(H, [8.8 * g1, 9 * g1, 7.8], 7, { ax: [fw, sdv, nn] }); C.cap(add(H, sdv, -z * 6), add(add(H, sdv, -z * 7.4), fw, 6), 3, 2.2, 7);
      for (let i = -1.5; i <= 1.5; i++) C.ell(add(add(add(H, fw, 6), sdv, i * 4), up, 1.2), [3.4, 2.4, 3.4], 7, { ax: [fw, sdv, nn] }); C.g = 0; for (let i = -1; i <= 1; i++) { const a = add(add(add(H, fw, 8.2), sdv, i * 4.4), up, -1.2); if (air < 0.5) a[2] = Math.max(a[2], 3); C.cap(a, add(add(a, fw, 5.2), up, -2.2), 2, 0.5, 3); }
      // scars, a band of bronze, the links of a broken chain, spurs of bone
      if (T > 2 || (T > 1 && z > 0)) { const r = 12.6 * g1; C.ring(l3(El, H, 0.63), fd, r, T > 2 ? 6 : 4.4, 5); if (T > 2) {  const q0 = add(l3(El, H, 0.64), out, r + 0.6), sw = I ? S0(w - 0.9) * 1.4 : mv ? S0(w * (gal ? 1 : 1) - 1.1) * 3 : (P.tw || 0) * 4; let q = q0; for (let i = 0; i < 4; i++) { const e = add(q, [-sw * (0.3 + i * 0.3) - 0.3, 0.5 * z, -3.4]); if (e[2] < 1.4) e[2] = 1.4; C.dot(e, i % 2 ? '#4f535e' : '#c3c8d2', i % 2 ? 1 : 2, i % 2 ? 1 : 2, { any: 1, b: 2.5 }); q = e; } } }
      if (T > 1) { const bk = perp([-1, 0.5 * z, 0.2], fd); C.cap(add(El, bk, 4), add(add(El, bk, T > 2 ? 17 : 11), fd, -3), T > 2 ? 3.6 : 2.8, 0.4, 3); if (T > 2) for (const i of [0, 1]) { const q = add(S, Dv([-5 + i * 9, 8.4 * z, 7.4])); C.cap(q, add(q, Dv([-4, 5.5 * z, 5.6 - i * 1.4])), 3, 0.5, 3); } } }
    C.far = 0;

    // ---- neck and head: slung low before the hump; a blunt snout, a jaw that juts out under it, tusks, horns curled back ----
    const hy = P.hy + look * (straight ? 0.5 : 0.42) + (I ? S0(t * TAU * 6) * shk * 0.34 : 0) - tw * (blow ? 0.12 : 0.1), pit = P.hp - pi * 0.32 + (I ? S0(w * 2 - 0.9) * 0.035 : mv ? S0(2 * w - 0.7) * (gal ? 0.04 : 0.05) + (gal ? st.pitch * -0.1 : 0) : 0), hr = I ? S0(t * TAU * 6 + 0.7) * shk * 0.22 : 0, HD = B(35.5 - Math.max(0, pi) * 6, -S0(tw) * 9, 64 + Math.max(0, pi) * 7 - scr * 3); HD[2] += I ? S0(2 * w - 0.8) * 0.6 : 0;
    const cp = C0(pit), sp = S0(pit), chy = C0(hy), shy = S0(hy), cr = C0(hr), sr = S0(hr), HS = 1.32 * (1 + (T - 1) * 0.03), Hv = (x, y, z) => { x *= HS; y *= HS; z *= HS; [y, z] = [y * cr - z * sr, z * cr + y * sr]; const f = x * cp + y * sp, u = y * cp - x * sp; return [f * chy - z * shy, f * shy + z * chy, u]; }, Hp = (x, y, z = 0) => add(HD, Hv(x, y, z)), hx = [norm(Hv(1, 0, 0)), norm(Hv(0, 0, 1)), norm(Hv(0, 1, 0))];
    C.g = 1; C.chain([B(10, 0, 72), B(22, 0, 71), Hp(-4, 0)], [14.4, 12, 9.4], 1); C.g = 6; C.chain([B(20, 0, 59), Hp(-2, -6)], [8.6, 6.4], 2); C.g = 2;
    C.ell(Hp(0, 1), [10, 9.4, 8.6], 1, { ax: hx }); C.g = 2; C.chain([Hp(4, 0.4), Hp(10, -0.4), Hp(14.4, -0.8)], [7.6, 7, 6.5], 1); C.g = 10; C.ell(Hp(15.6, 1.6), [4, 5.8, 3.4], 7, { ax: hx }); C.g = 12; for (const z of sg) C.chain([Hp(-1.5, 6.4, 6.4 * z), Hp(5, 6.6, 6 * z), Hp(9.4, 4.4, 4.4 * z)], [2.8, 3.1, 1.7], 1); C.g = 0;
    { const ja = 0.05 + P.jw * 0.5, jc = C0(ja), js = S0(ja), Jp = (x, y, z = 0) => Hp(-1 + x * jc + y * js, -4.4 + y * jc - x * js, z); C.g = 11; C.ell(Jp(9, -3), [11, 7, 4.6], 2, { ax: hx }); C.chain([Jp(0, -1.4), Jp(9, -3.2), Jp(16.4, -3)], [6.6, 5.8, 5.4], 2); C.g = 0; if (P.jw > 0.22) C.ell(Hp(9, -5.4), [8.4, 4.6, 1.8 + P.jw * 2], 6, { ax: hx });
      for (const z of sg) { C.far = far(z); C.chain([Jp(17.4, -0.6, 5.2 * z), Jp(19.6, 3.4, 6.4 * z), Jp(19.4, 7.4 + T * 1.1, 6.6 * z)], [2.5, 2.2, 0.6], 3); C.cap(Jp(10.6, 0.6, 6.4 * z), Jp(11.2, 4.4 + T * 0.4, 7.4 * z), 1.7, 0.5, 3); } C.far = 0; }
    { const HL = [0.92, 1.12, 1.32][T - 1], curl = [[-1.5, 6.6, 6.4], [-5, 13.4, 11.4], [-11.5, 16.6, 15.6], [-18.4, 13, 18.6], [-20.4, 5.4, 19.8], [-15.6, 0.4, 20.4]], nP = T > 1 ? 6 : 5; for (const z of sg) { C.far = far(z); const H1 = curl.slice(0, nP).map(([x, y, q]) => Hp(-2 + (x + 2) * HL, 7 + (y - 7) * HL, (6.4 + (q - 6.4) * (0.8 + HL * 0.3) * (straight ? 1 : 0.72)) * z)), sp1 = spline(H1, 2), Mh = sp1.length - 1; C.g = z > 0 ? 35 : 36; C.chain(sp1, sp1.map((_, i) => lerp(4.3 + T * 0.25, 0.6, Math.pow(i / Mh, 1.15))), 3); C.g = 0; if (T > 2) { C.ring(l3(sp1[2], sp1[3], 0.5), norm(sub(sp1[3], sp1[2])), 4.8, 1.5, 5); }
        if (T > 1) C.chain([Hp(-3, -4, 7.6 * z), Hp(-6.6, -7.4, 9.6 * z), Hp(-9.4, -11.6 - T * 0.6, 10 * z)], [2.5, 1.9, 0.4], 3); J['h' + z] = [H1[0], H1[2]]; } C.far = 0; if (T > 1) C.cap(Hp(16, 3.6), Hp(14.8, 8 + T * 0.9), 2.4, 0.4, 3); }
    K.eyesOn(C, V, hy, Hp, { at: [8.4, 2.6, 6.6], side: EYE.side, front: EYE.front, pal: EYE[Lf.bl ? 'shut' : T > 2 ? 'hot' : 'lit'], own: EYE.own }); // (whole pixels, always the same eye: js/eight/bosses.js eyesOn)
    for (const z of sg) C.dot(Hp(19, 2.4, 3 * z), '#0e0a06', 1, 1, { b: 1.6 });

    // ---- the ridge: from the brow, over the hump, down to the tail ----
    { const up = [1, 1.36, 1.7][T - 1] * (straight ? 0.8 : 1), q0 = Hp(-3, 8), Q = [[q0, 3.6, norm(Hv(-0.4, 1, 0))], [add(l3(Hp(-7, 7), B(20, 0, 83), 0.6), [0, 0, 0]), 5.2, norm(Dv([0.05, 0, 1]))], [B(11, 0, 84 + bq), 7.4, norm(Dv([0.05, 0, 1]))], [B(0.5, 0, 85 + bq), 8.6, norm(Dv([-0.2, 0, 1]))], [B(-10.5, 0, 78.6 + bq), 7.8, norm(Dv([-0.55, 0, 1]))], [B(-19, 0, 65), 6.6, norm(Dv([-0.9, 0, 1]))], [B(-26.5, 0, 50), 5.4, norm(Dv([-1.3, 0, 1]))]];
      Q.forEach(([q, h0, v], i) => { const h = h0 * up, fwd = perp(i ? Dv([1, 0, 0]) : Hv(1, 0, 0), v), sv = cross(v, fwd), top = add(add(q, v, h), fwd, -h * 0.42); C.g = 50 + i; C.ell(add(q, v, h * 0.26), [h * 0.68, straight ? 4 : 3.2, h * 0.62], 4, { ax: [fwd, sv, v] }); C.cap(add(q, v, h * 0.36), add(top, v, h * 0.08), Math.min(3.1, h * 0.42), 0.5, 4); C.g = 0; }); }

    // ---- scars (T2 on) ----
    if (T > 1) { const sc = (a, b) => { C.line(a, b, '#e0a98a', { b: 3 }); C.line(add(a, [-1.6, 0, -2]), add(b, [-1.6, 0, -2]), '#2c1c12', { b: 3 }); }, S = SH[1]; sc(add(S, Dv([-3, 10, 6])), add(S, Dv([6, 11, -5]))); if (T > 2) { sc(add(S, Dv([-7, 10, 1])), add(S, Dv([1, 11, -10]))); sc(B(-8, 14, 52), B(-16, 12, 40)); } }

    const f = C.hy(MAT[T], { line: '#0c0e0a', dim: -0.04, con: 1.08, ao: 0.8, shadow: 0.42, reach: 12, ink: 2.4, bounce: ['#6a6a3a', 0.8, 0.5, 0.35] }); if (!f) return null; const Jx = (q) => { const P1 = C.at(q); return [P1[0], P1[1]]; }, hp = C.pt(Hp(5, 1));
    f.h = 94 * k; f.face = { x: hp[0], y: hp[1], r: 12.5 * k };
    if (side) f.joints = { neck: Jx(B(22, 0, 71)), pelvis: Jx(B(-21, 0, 33)), head: Jx(HD), hr: 11 * k, tw: 17 * k, aw: 8.4 * k, lw: 7.4 * k, shF: Jx(SH[1]), elF: Jx(ARM[1][1]), haF: Jx(ARM[1][2]), shB: Jx(SH[-1]), elB: Jx(ARM[-1][1]), haB: Jx(ARM[-1][2]), hipF: Jx(J[1].H), knF: Jx(J[1].kn), ftF: Jx(J[1].b), hipB: Jx(J[-1].H), knB: Jx(J[-1].kn), ftB: Jx(J[-1].b), headX: [[...Jx(Hp(4, -2)), ...Jx(Hp(20, -4)), 8 * k], [...Jx(Hp(-3, 6)), ...Jx(Hp(-22, 6)), 5 * k]], wings: [{ at: Jx(J.tail[1]), near: 0, segs: [0, 3, 6].map((i) => [...Jx(J.tail[i]), ...Jx(J.tail[Math.min(J.tail.length - 1, i + 3)]), (10 - i * 0.8) * k]) }] };
    return f; };

  const first = {}, gait = (key, run) => (pose, T) => { const k = SC * SIZE[T - 1] * G.artScale('drakebrute', T); if (G.Gait) G.Gait.four(pose, Object.assign({ k, A: 19, up: 10, leg: 50, bob: 4.4, hn: -19, hf: -19, fn: 17, ff: 17, L: 14, Lf: 13, fc: 3, z: 14.5, kind: 'claw', kindF: 'fist', gait: 'walk', dMin: 0.52 }, run ? { gait: 'gallop', A: 25, up: 13, bob: 8, dMin: 0.3, dMax: 0.38, cad: 1.15 } : null));
    const id = key + T, f = first[id] || (first[id] = E.frame(key, T, 'e', { idle: 1, ii: 0, in: 24 }) || { c: A.canvas(2, 2)[0], ax: 1, ay: 1, h: 94 * k, face: { x: 1, y: 1, r: 1 } }); return Object.assign({}, f); };
  for (const [key, run] of [['drakebrute', 0], ['drakebrute_run', 1]]) { A.register(key, gait(key, run), { throwPose: true, portrait: (T) => { const f = E.frame('drakebrute', T, 'se', { idle: 1, ii: 0, in: 24, card: 1 }); return f && Object.assign({}, f, { face: Object.assign({}, f.face, { x: f.face.x - 1, y: f.face.y - 1, r: 7.7 }) }); } });
    E.reg(key, paint, { live: { idle: 24, loop: 3.4, atk: 13 } }); }
})();
