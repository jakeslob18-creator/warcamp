// ===== WARCAMP — option B (js/eight.js): the SKULL HERMITS (id intellect_devourer, sprite cel_devourer), a squad of small Aberrations =====
// Little hermit crabs that move into whatever is empty. T1 a cracked plain skull, an orange crab · T2 a horned one, red · T3 a crowned one with a glint of thought in it, violet.
// The crab's own eyes look out of the sockets on short stalks. One painter for all eight ways, in the kit of js/eight/oddities.js (E.OddKit).
//   p.aoe 'leap': tucks in, flies like a cannonball, unfolds · 'sip': on the victim's head, the blue drops going up into the skull · 'hide': only the skull sits there, a claw tip looking out
//   'born': one more of them comes out of a victim (T3) · 'die': the crab flops out, the empty skull rolls away and stays (js/deaths.js limp)
// G.SkullHermits: where a leaping or riding one is drawn. Only pictures: it rolls no dice and changes nothing about the fight (js/units/celestial.js devour_mind)
(() => {
  const E = G.Eight, A = G.Art, Hy = G.Hy, Q = E && E.OddKit; if (!Q) return;
  const { stand, clock, stepAt, riseAt, wet, FLAT0, spline, add, sub, mix3, dot, len, norm, cross, perp, turnY, clamp, lerp, mod, S1 } = Q;
  const KEY = 'cel_devourer', PI = Math.PI, TAU = PI * 2, S0 = Math.sin, C0 = Math.cos, UP = [0, 0, 1], sg = [1, -1], sh = A.plain;
  const hsh = (i, j = 0) => { const x = S0(i * 127.1 + j * 311.7 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const win = (t, a, b, c, d) => S1((t - a) / (b - a)) * (1 - S1((t - c) / (d - c)));
  const spin = (v, x, w) => { const c = C0(w), s = S0(w), r = cross(x, v), d = dot(x, v) * (1 - c); return [v[0] * c + r[0] * s + x[0] * d, v[1] * c + r[1] * s + x[1] * d, v[2] * c + r[2] * s + x[2] * d]; };
  // a sheet of points [f, z, y] with light on it
  const web = (K, G0, col, q = {}) => { const P = G0.map((r) => r.map((p) => { const a = K.at(p); K.grow(a[0], a[1], 1); return a; })), ni = P.length, nj = P[0].length; K.call((S) => { const O = []; for (let i = 0; i < ni; i++) { const r = []; for (let j = 0; j < nj; j++) { const a = P[Math.max(0, i - 1)][j], b = P[Math.min(ni - 1, i + 1)][j], c = P[i][Math.max(0, j - 1)], d = P[i][Math.min(nj - 1, j + 1)]; let n = cross(sub(b, a), sub(d, c)); const l = len(n) || 1, g = (n[2] < 0 ? -1 : 1) * 0.9 / l, p = P[i][j], at = S.at(p[0], p[1]); r.push([at[0], at[1], p[2], n[0] * g, n[1] * g, j / (nj - 1), i / (ni - 1)]); } O.push(r); } S.mesh(O, col, Object.assign({ mk: 0 }, q)); }); };
  const SH = [null,
    { k: 0.94, crab: '#d8683c', tip: '#ffd8a8', bone: '#d8ccae', bd: '#8a7458', in: '#241420', lite: null },
    { k: 1.02, crab: '#a83c5c', tip: '#ffc8c0', bone: '#cfc4b0', bd: '#7c6a5c', in: '#24102a', horn: '#5c4a48', lite: '#c890ff' },
    { k: 1.14, crab: '#5a48b0', tip: '#c8c0ff', bone: '#efe6cc', bd: '#8c7a6a', in: '#1a1040', lite: '#7ad8ff', crown: 1 }];

  // what flies off when it is hit: the colours of its shell and its skull. (By tier: how many dice that takes, js/fx.js palette, by the mask of an earlier picture: so its fights go on as they did)
  const CHIPS = [null, [25, 19, 'AAAAAP4PgP//gP//g///j///H///P///f/7///j///H//+H//wH//wH+vwP4AQd4AR7AAAzgAXgAAAAA'], [28, 22, 'AAAAAAAEAAD/HwD+/w/w///B//8//P//5///f/7//+f//3/+///n//9//v//w///H/j//wD//wfgDnAAbgAH8ADwAAwAA/AA8AAAAAA='], [32, 26, 'AOAHAAD8PwAAHmAAAOEfAAD+/wHA//8H8P//H/j//z/8//8//P//P/7//3/+//9//v//f/7//z/+//8//P//H/z//x/4//8H8P//A+D/3wPAH8ADwN/fA/Djvw+A8Y8B8AGADwAAAAA=']].map((m, T) => m && m.concat([SH[T].crab, SH[T].bone, sh(SH[T].crab, -0.25), SH[T].tip, SH[T].crab, sh(SH[T].bone, -0.2)]));

  // ---------- what it does with itself ----------
  // R, L: its claws: elbow, wrist [ahead, outward, up], the way the claw points (the same three), how far it is open (R: the big one)
  // b: the body moved [ahead, right, up]; yw: turned to its right; s: the skull moved against it; sp sr: the skull's brow lifted, tipped to its right; e: the eyes out [right, left]; q: how far it is tucked in; ft: the feet drawn in; fy: hanging down
  const REST = { R: [8.6, 7.4, 5, 11.4, 5.6, 5.4, 4.3, -1.8, 1.15, 0.25], L: [8.6, 7.4, 5, 11.4, 5.6, 4.4, 4.3, -1.8, 1.15, 0.25], b: [0, 0, 0], yw: [0], s: [0, 0, 0], sp: [0.16], sr: [0], e: [1, 1], q: [0], ft: [0], fy: [0] };
  const P0 = (o) => Object.assign({}, REST, o), mixP = (a, b, t) => { const o = {}; for (const k in REST) o[k] = a[k].map((v, i) => lerp(v, b[k][i], t)); return o; };
  const track = (L, s) => { let i = 0; while (i < L.length - 2 && L[i + 1][0] <= s) i++; const [a, P] = L[i], [b, R] = L[i + 1]; return mixP(P, R, clamp((s - a) / (b - a), 0, 1)); };
  const upR = [7, 8.8, 6, 9, 9.2, 9.4, 1.5, -0.6, 1.4, 0.7], upL = [7.4, 8.2, 5.6, 9.6, 8.4, 8.4, 1.5, -0.6, 1.4, 0.6], TUCK = [4.6, 4, 2.6, 6, 3.4, 1.8, 1, -0.4, 0, 0];
  const WALK = P0({ R: upR, L: upL, yw: [0.2] }), COIL = P0({ R: [3.6, 9.4, 7.6, 4.2, 10.4, 11.4, 1, -0.3, 0.7, 1], L: [9.4, 6.6, 5.6, 11.8, 4.6, 6.8, 4, -1.8, 1.6, 0.5], b: [-1.6, 0, -1.1], yw: [0.3], s: [-0.4, 0, -0.3], sp: [0.3], sr: [0.08] });
  const REACH = P0({ R: [11, 5.8, 7, 15.4, 2.8, 7.4, 1, -0.2, 0.05, 1], L: [6, 8.4, 5, 7, 9.4, 7.2, 0.8, 0.4, 0.9, 0.7], b: [2.4, 0, 0.5], yw: [-0.16], s: [-0.8, 0, 0.6], sp: [0.02] }), SNIP = P0(Object.assign({}, REACH, { R: [11.6, 5, 6.8, 16.8, 1.8, 6.8, 1, -0.12, -0.05, 0], b: [3, 0, 0], s: [0.8, 0, -0.2], sp: [-0.06] })), TUG = P0(Object.assign({}, SNIP, { R: [10.4, 6.4, 7, 14.4, 4, 7.8, 1, -0.2, 0.2, 0], b: [1.4, 0, 0.2], yw: [0.06], sp: [0.18] }));
  const BLOW = [[0, REST], [0.12, mixP(REST, COIL, 0.55)], [0.26, COIL], [0.42, P0(Object.assign({}, COIL, { b: [-2, 0, -1.4], sp: [0.34] }))], [0.46, REACH], [0.5, SNIP], [0.58, SNIP], [0.66, TUG], [0.74, mixP(TUG, SNIP, 0.3)], [0.86, mixP(TUG, REST, 0.6)], [1, REST]];
  const TUCKED = P0({ R: TUCK, L: TUCK, s: [0.6, 0, -4.2], sp: [0.05], e: [0, 0], q: [1], ft: [1] });
  const OPEN = P0({ R: [6, 10, 6, 7.4, 11.4, 9.6, 1.4, 0.2, 1.2, 1], L: [6, 10, 6, 7.4, 11.4, 9.6, 1.4, 0.2, 1.2, 1], b: [0, 0, 1], sp: [0.34], fy: [0.7] });
  const SIP = P0({ R: [5, 9, 4.6, 4, 10.2, 3, 0.5, -0.3, -1, 0.4], L: [8.4, 6.8, 5, 10.4, 5.2, 3.4, 0.6, -0.5, -1, 0.3], b: [0, 0, -1.4], sp: [-0.14], ft: [0.42], fy: [1] });
  const CLEAN = [6.4, 7.8, 8.4, 5, 7.6, 13.4, -0.15, -1, 0.5, 0.2];
  const NLEAP = 14, NSIP = 8, NHIDE = 12, NBORN = 10, HIT = 0.32, TURN = 0.4, BORN = 0.65, RIDE = 1.15; // (pictures of each; how far the leap's own clock has run when it strikes (js/units/celestial.js); seconds: one turn over in the air, how long it takes to come out of a victim, how long it stays on a head)

  const paint = (V, p, T, key) => {
    const D = SH[T], H = clock(p), a = H.a, n = V.n, mv = H.mv, idl = H.L ? 1 : 0, act = p.aoe || '', s = p.s != null ? p.s : H.B.s || 0, dead = act === 'die', born = act === 'born'; let k = D.k, P = REST, roll = 0, peek = 0, wig = 0, sip = null;
    if (act === 'leap') { const i = Math.floor(s * NLEAP); P = i < 2 ? mixP(REST, TUCKED, i ? 0.9 : 0.5) : i < 10 ? TUCKED : i < 12 ? mixP(TUCKED, OPEN, i === 10 ? 0.6 : 1) : mixP(OPEN, SIP, i === 12 ? 0.45 : 0.85); roll = i > 1 && i < 10 ? TAU * (i - 2) / 8 + 0.001 : 0; } // (two pictures to tuck in, eight of the skull turning over, four to unfold)
    else if (act === 'sip') { sip = s; const w = S0(s * TAU); P = mixP(SIP, P0(Object.assign({}, SIP, { sp: [-0.32], s: [0.5, 0, -0.9] })), 0.5 + 0.5 * w); P.sr = [0.09 * S0(s * TAU + 1)]; P.e = [1, s > 0.55 && s < 0.7 ? 0 : 1]; }
    else if (act === 'hide') { const i = Math.floor(s * NHIDE); if (i < 5) P = mixP(REST, TUCKED, (i + 1) / 5); else { P = Object.assign({}, TUCKED); peek = [0, 0.15, 0.6, 1, 0.85, 1, 0.3][i - 5]; wig = i & 1; P.sr = [[0, 0, 0.05, 0.08, 0.08, 0.08, 0.02][i - 5]]; } }
    else if (born) { k *= 0.5 + 0.5 * S1(s / 0.42); const w = S0(s * 40) * 0.16 * (1 - S1((s - 0.3) / 0.2)); P = s < 0.42 ? P0(Object.assign({}, TUCKED, { sr: [w], sp: [0.05 + 0.5 * (1 - S1(s / 0.4))] })) : s < 0.66 ? mixP(TUCKED, OPEN, S1((s - 0.42) / 0.2)) : mixP(OPEN, REST, S1((s - 0.74) / 0.24)); P.fy = [0]; }
    else if (dead) P = REST;
    else if (p.k != null) P = track(BLOW, s);
    else if (mv) P = WALK;
    const ws = n === 'e' ? 0 : 0.2, st = mv ? H.ph * PI / 2 : 0, t = idl ? H.L.t : 0, br = idl ? 0.3 * S0(a * 2) : 0;
    if (mv && P === WALK) P = Object.assign({}, WALK, { sr: [0.15 * S0(st - 0.8)], sp: [0.13 + 0.07 * S0(st * 2 - 0.5)], s: [0, 0.8 * S0(st - 0.8), 0.45 * Math.abs(S0(st - 0.4))], yw: [ws + 0.07 * S0(st)], R: upR.map((v, i) => v + (i === 5 ? 0.6 * S0(st * 2 + 1) : i === 4 ? 0.5 * S0(st) : 0)), L: upL.map((v, i) => v + (i === 5 ? 0.6 * S0(st * 2 + 2.4) : i === 4 ? -0.5 * S0(st) : 0)) });
    if (idl && !act) { const c = win(t, 0.72, 0.79, 0.93, 0.99), rub = S0((t - 0.72) * TAU * 7), d1 = win(t, 0.28, 0.315, 0.37, 0.42), d2 = win(t, 0.5, 0.535, 0.59, 0.64), ck = Math.max(0, S0((t - 0.06) * TAU * 7)) * win(t, 0.05, 0.08, 0.22, 0.25); P = P0({ L: REST.L.map((v, i) => lerp(v, CLEAN[i] + (i === 3 ? 1.5 * rub : i === 4 ? -0.8 * rub : 0), c)), R: REST.R.map((v, i) => v + (i === 9 ? 0.65 * ck : i === 5 ? 0.5 * S0(a + 1) : 0)), sr: [-0.09 * c + 0.03 * S0(a)], sp: [0.16 + 0.04 * S0(a * 2 + 0.6) + 0.05 * d1], e: [1 - d1, 1 - d2] }); }
    if (V.back && p.k != null && !act) { const w = clamp(P.R[3] - 11, 0, 5) / 5; P = Object.assign({}, P, { R: P.R.map((v, i) => v + [0, 1.5, 2.5, 0, 4.5, 4.5, 0, 0, 0, 0][i] * w) }); } // (going away from you, the claw strikes out past its own skull, where you see it)

    const K = stand(V, k, { small: 1, line: '#1c0e14' }), yw0 = n === 'e' ? 0.4 : n === 'se' ? 0.12 : n === 'ne' ? -0.1 : 0, yw = yw0 + P.yw[0], VD = [V.s, V.c, 0], F = turnY([1, 0, 0], yw), R = turnY([0, 1, 0], yw), q = P.q[0], ft = P.ft[0], fy = P.fy[0];
    const bb = add(P.b, UP, mv ? clamp(riseAt(p, k, Math.abs(S0(st)) * 0.6), -1, 1.4) : 0), B = (f, z, y) => add(turnY([f, z, 0], yw), [bb[0], bb[1], bb[2] + y]), GR = (f, z, y) => add(turnY([f, z, 0], yw0 + (mv ? ws : 0)), [bb[0] * 0.2, 0, y]);
    const SHL = wet(D.crab, '#fff0e0', { id: 'shc' }), TIP = wet(D.tip, '#ffffff', { id: 'sht' }), BO = wet(D.bone, '#ffffff', { id: 'shb' }), DK = K.mat(D.in, FLAT0), JT = wet(sh(D.crab, -0.2), '#ffe0d0', { id: 'shj' });
    const tube3 = (id, hp, kn, fo) => { K.part('leg' + id, { kin: [] }); K.tube([[...hp, 1.35], [...kn, 1.2]], SHL, { raw: 1, mk: 0.6 }); K.part('shin' + id, { kin: [] }); K.tube([[...kn, 1.15], [...mix3(kn, fo, 0.5), 0.95]], JT, { raw: 1, mk: 0.4 }); K.tube([[...mix3(kn, fo, 0.5), 0.9], [...fo, 0.4]], TIP, { raw: 1, mk: 0.4 }); };
    // a claw at the end of its arm: from the shoulder over the elbow to the wrist w, pointing along d, open o
    const claw = (s1, m, sho, el, w, d0, o, up0) => { const d = norm(d0), u = norm(perp(up0 || norm(add(UP, F, -0.35)), d)), pt = (l, y) => add(add(w, d, l * m), u, y * m); if (sho) { K.part('arm' + s1, { kin: [] }); K.tube([[...sho, 1.4], [...el, 1.35], [...w, 1.3]], JT, { raw: 1, mk: 0.5 }); }
      K.part('claw' + s1, { kin: [] }); K.egg(pt(2, 0.2), [2.9 * m, 1.7 * m, 2.1 * m], SHL, { ax: [d, norm(cross(u, d)), u], mk: 0.8 }); K.part('thumb' + s1, { kin: 'claw' + s1 }); K.tube([[...pt(3.4, 1.1), 1.2 * m], [...pt(lerp(5.7, 5.1, o), lerp(1.8, 3.4, o)), 0.95 * m], [...pt(lerp(7.3, 6.6, o), lerp(0.2, 3.9, o)), 0.4]], SHL, { mk: 0.6 }); K.part('fing' + s1, { kin: 'claw' + s1 }); K.tube([[...pt(3.2, -1.1), 1.05 * m], [...pt(5.4, lerp(-1.5, -2.4, o)), 0.8 * m], [...pt(7, lerp(-0.1, -1.7, o)), 0.4]], TIP, { mk: 0.6 }); };

    // ---- dead: the crab lies on its back beside the skull that was its house ----
    let c0, ax; const X = [V.c, -V.s, 0], dq = dead ? s : 0;
    if (dead) { const go = S1((dq - 0.08) / 0.5), hop = 4 * S0(PI * clamp((dq - 0.05) / 0.3, 0, 1)), rk = 0.16 * S0((dq - 0.55) * 26) * clamp((0.95 - dq) * 2.5, 0, 1) * (dq > 0.55 ? 1 : 0), dist = 12.5 * go, an = 1.75 * go + rk, B2 = norm([V.s, V.c, 0]); // (rolls away to the left of the picture, over and over as far as its cheek)
      const base = [norm(add(F, UP, 0.16)), R, norm(add(UP, F, -0.16))]; ax = base.map((v) => spin(v, B2, -an)); c0 = add(add(B(-1.2, 0, 0), X, -dist), UP, lerp(11.6, T === 3 ? 7.4 : 6.6, S1(dq / 0.35)) + hop);
      // the crab itself: flung out, over on its back, its soft curled tail bare; its legs fold up, twitch once more and are still
      const fl = S1((dq - 0.04) / 0.36), hp0 = 5.5 * S0(PI * clamp((dq - 0.04) / 0.36, 0, 1)), cc = add(add([0, 0, 0], X, 6 * fl), UP, lerp(4.6, 2.9, fl) + hp0), up = [0, 0, lerp(1, -1, fl)], cu = clamp((dq - 0.36) / 0.3, 0, 1), tw = dq > 0.62 && dq < 0.86 ? S0(dq * 70) : 0, L = X, W = B2, at = (f, z, y) => add(add(add(cc, L, f), W, z), UP, y);
      const SOFT = wet('#e8a8a0', '#fff4f0', { id: 'shs' }); K.part('tail', { kin: [] }); K.tube(spline([at(-2.6, 0, 0.2), at(-5.2, 0.4, 0.6), at(-7, 0.8, 0.2), at(-7.6, 1.4, -1)].map((v, i) => [...v, [2.3, 2, 1.5, 0.8][i]]), 3), SOFT, { mk: 0.8 });
      K.part('belly', { kin: [] }); K.egg(cc, [4.6, 3.9, 2.7], SHL, { ax: [L, W, UP], mk: 0.8, look: (q0, q1, q2) => (q2 > 0.25 && Math.abs(mod(q0 * 2.6, 1) - 0.5) < 0.12 ? K.mi(JT) : null) });
      for (const s1 of sg) for (let i = 0; i < 3; i++) { const fr = [2.6, 0.2, -2.2][i], u = up[2], j = i * 1.7 + s1, wv = tw * 0.8 * (i === 1 ? 1 : 0.4); tube3(s1 + '' + i, at(fr, s1 * 2.6, 0.8 * -u), at(fr * 1.7 + 0.6 * S0(j), s1 * lerp(8, 5.4, cu), lerp(3, 4.8, fl) + wv), at(fr * 1.5 + 0.8, s1 * lerp(10, 2.4 + 0.7 * i, cu), lerp(0.6, 5.8 + (i === 1 ? 1 : 0), fl) - wv)); }
      for (const s1 of sg) { const m = s1 > 0 ? 1.45 : 0.95, w = at(lerp(6, 6.6, fl), s1 * 5.4, lerp(5, -0.4, S1((dq - 0.3) / 0.2)) + (tw > 0.5 && s1 > 0 ? 0.6 : 0)); claw(s1, m, at(3.2, s1 * 2.6, 0.6), at(5.4, s1 * 5.4, lerp(3, 0.9, fl)), w, add(L, W, s1 * 0.7), 0.6 * (1 - cu) + 0.25, UP); }
      for (const s1 of sg) { const e0 = at(4, s1 * 1.2, 0.8), e1 = at(6.6 + 0.6 * S0(dq * 9) * (1 - cu), s1 * 1.7, lerp(4, 1.7 - 0.8 * cu, fl)); K.part('stk' + s1, { kin: [] }); K.tube([[...e0, 0.9], [...e1, 0.8]], SHL, { raw: 1, mk: 0 }); K.part('ey' + s1, { kin: [] }); K.egg(e1, [1.5, 1.5, 1.5], wet('#fff8ea', '#ffffff', { id: 'she' }), { mk: 0 }); K.dot(add(e1, VD, 1.5), dq > 0.5 ? '#8a7a80' : '#140814', { w: dq > 0.5 ? 2 : 1, h: dq > 0.5 ? 1 : 2, b: 1.5 }); }
    } else {
      const pt = P.sp[0], rl = P.sr[0]; let f = [C0(pt) * F[0], C0(pt) * F[1], S0(pt)], u = [-S0(pt) * F[0], -S0(pt) * F[1], C0(pt)], r = R; if (rl) { const u2 = add(u.map((v) => v * C0(rl)), r, S0(rl)); r = add(r.map((v) => v * C0(rl)), u, -S0(rl)); u = u2; } if (roll) { f = spin(f, R, roll); u = spin(u, R, roll); r = spin(r, R, roll); } ax = [f, r, u]; c0 = B(-1.2 + P.s[0], P.s[1], 11.6 + br * 0.5 + P.s[2]);
      // ---- legs: three a side, jointed, out from under the skull; two times three of them step by turns, straight along its way however it is turned ----
      if (q < 0.85) { K.part('belly', { kin: [] }); K.egg(B(0.8, 0, 5 - q), [4.4, 3.9, 2.5], SHL, { ax: [F, R, UP], mk: 0.8 });
        for (const s1 of sg) for (let i = 0; i < 3; i++) { const fr = [4.4, 0.6, -3.4][i], g = (i + (s1 > 0 ? 0 : 1)) % 2, F4 = mv ? stepAt(p, g, k) : null, w = st + (g ? PI : 0), dx = F4 ? F4.x : mv ? S0(w) * 2.6 : 0, up = F4 ? F4.h * 1.25 : mv ? Math.max(0, C0(w)) * 1.8 : 0, tap = idl && i === 0 && s1 > 0 ? 1.6 * win(t, 0.44, 0.46, 0.47, 0.49) : 0;
          const hp = B(fr * 0.7 + 0.8, s1 * 3.6, 3.6), f0 = GR(fr * 1.9 + 0.8, s1 * 11.2, 0.3), fo = add(add(mix3(f0, B(fr * 0.8 + 0.6, s1 * 4.6, 0.6 - bb[2]), ft), [1, 0, 0], dx), UP, up + tap - 2.6 * fy), kn = mix3(add(B(fr * 1.35 + 0.6, s1 * 8.6, 5.8 + (i === 1 ? 0.6 : 0) + br), [0.45, 0, 0], dx), B(fr * 0.9 + 0.6, s1 * 6, 3.6), ft); kn[2] += 0.4 * (up + tap); tube3(s1 + '' + i, hp, kn, fo); } }
    }
    const S = (f, z, y) => add(add(add(c0, ax[0], f), ax[1], z), ax[2], y);
    // ---- the skull it wears, brow up, teeth resting on its back ----
    K.part('jaw', { kin: 'skull' }); K.egg(S(3.6, 0, -4.4), [4, 4.3, 3.2], BO, { ax, mk: 1.2, look: (q0, q1, q2) => (q2 < -0.12 && q0 > 0 ? K.ink(mod(q1 * 4.3 / 1.5 + 0.5, 1) < 0.24 ? D.bd : q2 < -0.62 ? D.bd : '#f6eeda') : q2 < -0.72 ? K.mi(DK) : null) });
    const crk = (b, c) => Math.abs(b - 0.3 - 0.22 * S0(c * 8 + 1)) < 0.055 && c > 0.42; K.part('skull', { kin: [] });
    K.egg(c0, [7.6, 6.8, 6.4], BO, { ax, mk: 1.2, look: (q0, q1, q2) => { if (T < 3 && crk(q1, q2)) return K.ink(D.in); if (T === 1 && Math.hypot(q1 + 0.45, q2 - 0.75, q0 - 0.2) < 0.26) return K.ink(D.in); if (q0 < -0.25 && Math.abs(q2 - 0.3 + 0.62 * Math.abs(q1)) < 0.075 && Math.abs(q1) < 0.8) return K.ink(D.bd); if (q2 < -0.86) return K.mi(DK); return null; } }); // (behind: the seam its bones have grown together in)
    K.part('cheek', { kin: ['skull', 'jaw'] }); for (const s1 of sg) K.tube([[...S(5.4, s1 * 3.8, -3.2), 1.3], [...S(2, s1 * 6, -2.4), 1.1], [...S(-1, s1 * 6.2, -1), 0.9]], BO, { mk: 1 }); K.tube([[...S(6.1, -4.4, 1.7), 1.0], [...S(7.3, -1.8, 1.5), 1.1], [...S(7.3, 0, 0.8), 1.0], [...S(7.3, 1.8, 1.5), 1.1], [...S(6.1, 4.4, 1.7), 1.0]], BO, { mk: 1 });
    const so = (s1) => S(6.0, s1 * 2.75, -0.9), faceOn = dot(ax[0], VD) > -0.15; for (const s1 of sg) { K.part('sock' + s1, { kin: [] }); K.egg(so(s1), [1.6, 2.35, 2.3], DK, { ax, mk: 0, up: faceOn ? 0.9 : 0 }); } if (faceOn) K.dot(S(8, 0, -3), D.in, { w: 2, h: 2, b: 1.5 });
    // its eyes, on stalks, out through the sockets; drawn in, only a glint of them is left in the dark
    if (!dead) for (const [i, s1] of [[0, 1], [1, -1]]) { const x = P.e[i], q0 = so(s1), sw = idl ? 0.55 * S0(a + i * 2.2) : sip != null ? 0.4 * S0(sip * TAU + i) : 0, lk = V.back ? F : norm(add(VD, F, 0.6)), g = norm(add(turnY(lk, sw), R, s1 * 0.12)); if (sip != null) g[2] -= 0.5;
      if (x > 0.3) { const q1 = add(add(add(q0, mix3(F, ax[0], 0.5), 2.6 * x), ax[2], (1.4 + 0.3 * S0(a + s1)) * x), ax[1], s1 * 0.8 * x), rr = lerp(0.8, 1, x); K.part('stk' + s1, { kin: [] }); K.tube([[...q0, 0.9], [...q1, 0.85]], SHL, { raw: 1, mk: 0 }); K.part('ey' + s1, { kin: [] }); K.egg(add(q1, g, 0.6), [1.5 * rr, 1.55 * rr, 1.6 * rr], wet('#fff8ea', '#ffffff', { id: 'she' }), { mk: 0 }); if (!V.back) K.dot(add(q1, g, 2.2), '#140814', { w: 1, h: 2, b: 1.5 }); }
      else if (faceOn && !roll) K.dot(add(q0, ax[0], 1.6), '#fff8ea', { w: 1, h: 1, b: 1.6, ox: wig ? 1 : 0 }); if (D.lite && faceOn) K.glow(q0, 3.4, D.lite, 0.3 + (sip != null ? 0.15 + 0.15 * S0(sip * TAU) : 0)); }
    if (D.horn) for (const s1 of sg) { K.part('horn' + s1, { kin: [] }); K.tube(spline([S(0.6, s1 * 5.4, 2.6), S(-1.2, s1 * 9.2, 5.2), S(-4, s1 * 12.4, 3.8), S(-3, s1 * 13.4, -0.4), S(0.6, s1 * 12.4, -2)].map((v, i) => [...v, [2.1, 1.95, 1.6, 1.15, 0.4][i]]), 3), K.mat(D.horn, { tex: 'horn', u: 0.9 }), { raw: 1, mk: 0 }); }
    // the crown: its wall on this side of the head, its inner side beyond, eight points
    if (D.crown) { const GO = wet('#ecb83a', '#fffbe0', { id: 'shg' }), GD = wet('#a06a1c', '#ffe0a0', { id: 'shh' }), ring = (w, y, m) => add(add(add(c0, ax[0], C0(w) * 5.6 * m - 0.3), ax[1], S0(w) * 5.3 * m), ax[2], y), tc = Math.atan2(dot(VD, ax[1]), dot(VD, ax[0])), N = 32, band = (w0, w1, id, col) => { const g = [[], []]; for (let i = 0; i <= N; i++) { const w = lerp(w0, w1, i / N); g[0].push(ring(w, 4.4, 1)); g[1].push(ring(w, 6.4, 1.08)); } K.part(id, { kin: [] }); web(K, g, col); };
      band(tc + PI * 0.5, tc + PI * 1.5, 'crownB', GD); band(tc - PI * 0.53, tc + PI * 0.53, 'crown0', GO);
      for (let i = 0; i < 8; i++) { const w = i * TAU / 8, far = dot(add(ax[0].map((v) => v * C0(w)), ax[1], S0(w)), VD) < -0.2, h = i ? 0 : 1; K.part('point' + i, { kin: far ? 'crownB' : 'crown0' }); K.tube([[...ring(w, 6, 1.08), 1.55], [...ring(w, 8.4, 1.16), 1], [...ring(w, 11.4 + h, 1.24), 0.35]], far ? GD : GO, { raw: 1, mk: 0.4 }); if (!far) K.dot(ring(w, 11.6 + h, 1.26), '#fffbe0', { b: 1 }); }
      K.part('gem', { kin: [] }); K.egg(ring(0, 6.6, 1.1), [1, 1.3, 1.4], wet('#e83a5a', '#ffffff', { id: 'shr' }), { mk: 0 }); for (const s1 of sg) if (dot(add(ax[0].map((v) => v * C0(0.9)), ax[1], s1 * S0(0.9)), VD) > -0.1) K.dot(ring(s1 * 0.9, 6.4, 1.12), '#7ad8ff', { w: 2, h: 1, b: 1.4 }); }
    if (T > 1 && !dead && !roll) for (let i = 0; i < 4; i++) { const w = idl ? mod(H.L.t * 2 + hsh(i, 5), 1) : hsh(i, 5); if (idl && w > 0.8) continue; K.spark(S(1 + i, (hsh(i) - 0.5) * 8, 8 + 5 * hsh(i, 3) + 3 * w), i & 1 ? '#ffffff' : D.lite); }
    if (!dead) {
      // ---- the claws: the right one far too big for it ----
      const cov = (n === 'e' ? 1 : n === 'se' ? 0.9 : 0) * (p.k == null || act ? 1 : 0); // (seen from its side, the big claw is held up before its face, not over it)
      for (const s1 of sg) { let c = s1 > 0 ? P.R : P.L; const m = s1 > 0 ? 1.45 : 0.95; if (s1 > 0 && cov && c[5] > 5.5) { const w = cov * clamp((c[5] - 5.5) / 2.5, 0, 1), o = [3, -1.2, -0.6, 6, -3, -2.6]; c = c.map((v, i) => (i < 6 ? v + o[i] * w : v)); } if (q > 0.85) { if (s1 > 0 && peek > 0) claw(1, 1.15, null, null, B(1.6 + 3 * peek, 4.4 + 1 * peek, 1.7 - bb[2]), add(F, R, 0.55), 0.2 + 0.5 * wig * peek); continue; }
        claw(s1, m, B(5, s1 * 3.4, 3.6), B(c[0], s1 * c[1], c[2]), B(c[3], s1 * c[4], c[5]), turnY([c[6], s1 * c[7], c[8]], yw), c[9]); }
      if (q < 0.4) for (const s1 of sg) { const w = idl ? S0(a * 2 + s1) * 0.6 : mv ? S0(st * 2 + s1) * 0.7 : 0; K.part('feel' + s1, { kin: [] }); K.tube([[...B(6.5, s1, 4.6), 0.5], [...B(10.5, s1 * 2.4, 7.6 + w * 0.5), 0.45], [...B(14, s1 * 4.8, 7.4 + w), 0.45]], TIP, { mk: 0 }); }
      // what it sips: thoughts, blue, drop by drop up into the skull
      if (sip != null) for (let i = 0; i < 4; i++) { const w = mod(sip + i / 4, 1), z = [1.2, -1.6, 0.2, -0.4][i], o = B(lerp(9.5, 5.6, w * w), z, lerp(-1.5, 9.4, w)); K.spark(o, w > 0.75 ? '#e8fbff' : '#5ac0ff'); if (w < 0.85) K.spark(add(o, UP, 1 / k), '#a8e8ff'); if (w > 0.15) K.spark(add(o, UP, -1 / k), '#2f7ad8'); }
    }
    const f = K.done({ rim: 1 }); if (!f) return null; const e = K.pt(c0), F0 = A.measure(key, T).walk[0]; f.h = F0.h; f.face = { x: e[0], y: e[1], r: 7 * k }; f.skin = CHIPS[T]; f.box = [[13, 11, 19], [14, 13, 22], [16, 15, 24]][T - 1]; f.reach = [[20, 9.386164911973786], [23, 10.700227999650114], [26, 12.014291087326448]][T - 1]; f._bc = { cx: -1, cy: [-9, -10, -11][T - 1], r: [12, 13.6, 16][T - 1] }; return f; }; // (js/battle.js, js/fx.js: how much room it takes on the field, how far off it snips, where shots are aimed at: crown and claws don't change that)

  // ---------- which of these pictures a crab shows at a moment ----------
  const pic = (a, i, N) => { const s = (clamp(i, 0, N - 1) + 0.5) / N; return { unarmed: false, aoe: a, s, k: Math.floor(s * 9), shot: false }; }, all = (a, N) => Array.from({ length: N }, (_, i) => pic(a, i, N));
  const moment = (u, p, time, B) => { if (!B || p.hold || p.throw || p.live) return p; const t = B.time, H = u._hop;
    if (H && X.at(u, B)) { if (H.tl == null) { if (H.off == null) { const e = t - H.t0; return pic('leap', e < 0.08 ? Math.floor(e / 0.04) : 2 + Math.floor(mod((e - 0.08) / TURN, 1) * 8), NLEAP); } } else { const e = t - H.tl; if (e < 0.16 && p.k == null) return pic('leap', 10 + Math.floor(e / 0.04), NLEAP); if (H.on && p.k == null) { const i = Math.floor(mod(e / 0.72, 1) * NSIP); return pic('sip', G.LOW ? i - i % 2 : i, NSIP); } } }
    if (u._bornT != null) { const q = (t - u._bornT) / BORN; if (q >= 1 || q < 0) u._bornT = null; else if (p.k == null) return pic('born', Math.floor(q * NBORN), NBORN); }
    // frightened, stunned, in somebody's fist or flung through the air: it is not at home
    const st = u.status || {}, gone = u.stun > 0 || u.held || u.fall || u.z > 3 || !!(u.charm && u.charm.idle), dt = clamp(t - (u._hqT == null ? t : u._hqT), 0, 0.1); u._hqT = t; const q = u._hq = clamp((u._hq || 0) + (gone ? dt / 0.13 : -dt / 0.24), 0, 1);
    if (q > 0 && (gone || p.k == null)) return pic('hide', q < 1 ? Math.floor(q * 5) : 5 + Math.floor(mod(t / 0.24 + (u._i0 || 0) * 7, 7)), NHIDE);
    return p; };
  E.reg(KEY, paint, { live: { idle: 24, loop: 3.2, atk: 13, pose: moment, warm: (fl) => (fl ? all('leap', NLEAP).concat(all('sip', NSIP), all('hide', NHIDE)) : []) } });

  // ---------- where it is drawn while it flies at somebody's head and rides there ----------
  // the crown of v's head, from its feet: [to the right, up], in the picture it shows
  const crownOf = (v) => { const f = v._e8 || (v.spr && v.spr.walk && v.spr.walk[0]), e = v.elderK || 1, h = v.spr ? v.spr.h : 20; if (!f || !f.face) return [0, h * e]; const F = f.face, s = (v._e8 ? v._e8s : v.face) < 0 ? -1 : 1; return [(F.x - f.ax) * s * e, Math.max(4, f.ay - F.y + (F.r || 5) * 0.75) * e]; };
  // The leap goes by the channel's clock (ch.el), which stands still while a unit is off the ground (u.z): so the unit stays on it, and the arc is the picture's own. (Until v0.9.130 the ability lifted the unit as well, and the leap took ten times as long.)
  // (Should that clock ever run without a stop, slow is false and it flies there in one arc of its own.)
  const X = (G.SkullHermits = {
    hop(B, u, v) { if (B.FX && B.FX.hush) return; u._hop = { t0: B.time, v, ch: u.channel, at: null, on: false, tl: null, off: null, gx: u.x, gy: u.y, q: 0, x: 0, up: 0, y: u.y }; E.ahead(u, all('leap', NLEAP).concat(all('sip', NSIP))); },
    born(B, u) { if (u) u._bornT = B.time; },
    // -> { x, up, y }: how far beside and above its own place on the field it is drawn, and at what depth. null: just there
    at(u, B) { const H = u._hop, t = B.time; if (!H) return null; if (H.at === t) return H; const dt = clamp(t - (H.at == null ? t : H.at), 0, 0.1), v = H.v, there = v && v.alive && !v.gone && !v.swallowed; H.at = t; if (t < H.t0 || !u.alive || u.held || u.gone) { u._hop = null; return null; }
      if (there) { const c = crownOf(v); H.X = v.x + c[0]; H.Y = v.y - (v.alt || 0) - (v.z || 0) - c[1]; H.D = v.y; } if (H.X == null) { u._hop = null; return null; }
      const ez = 1 - Math.exp(-dt * 13), hurt = u.stun > 0 || !!(u.status && u.status.frozen > 0); H.gx += (u.x - H.gx) * ez; H.gy += (u.y - H.gy) * ez;
      if (H.off == null) { const flying = u.channel === H.ch && H.ch && H.ch.el < HIT;
        if (H.tl == null && flying && !hurt) { H.q += (H.ch.el / HIT - H.q) * ez; const slow = t - H.t0 > 0.1 && H.ch.el < (t - H.t0) * 0.6, e = slow ? S1((H.ch.el / HIT - 0.84) / 0.12) : S1(H.q), k = slow ? 13 : 60; H.e = (H.e || 0) + (e - (H.e || 0)) * (1 - Math.exp(-dt * k)); H.x = H.gx - u.x + (H.X - H.gx) * H.e; H.up = u.y - H.gy + (H.gy - H.Y) * H.e + (slow ? 0.5 * (u.z || 0) : Math.max(0, 16 * S0(PI * H.q) - (u.z || 0))); H.y = H.e > 0.4 ? Math.max(u.y, H.D + 0.4) : u.y; return H; }
        if (H.tl == null && !flying && !hurt && H.ch && H.ch.el >= HIT) { H.tl = t; H.x0 = H.x; H.up0 = H.up; }
        if (H.tl != null && there && t - H.tl < RIDE && !hurt && Math.hypot(v.x - u.x, v.y - u.y) < 46 + v.rad) { const w = S1((t - H.tl) / 0.1); H.on = true; H.x = lerp(H.x0, H.X - u.x, w); H.up = lerp(H.up0, u.y - H.Y, w); H.y = Math.max(u.y, H.D + 0.4); return H; }
        H.off = t; H.on = false; H.x1 = H.x; H.up1 = H.up; }
      const q = (t - H.off) / 0.24; if (q >= 1) { u._hop = null; return null; } H.x = H.x1 * (1 - q); H.up = H.up1 * (1 - q * q) + 5 * S0(PI * q); H.y = u.y; return H; } }); // (off again: down it hops)
})();
