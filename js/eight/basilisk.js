// ===== WARCAMP — option B (js/eight.js): the BASILISK (js/units/basilisk.js), a legend among the Beasts =====
// A giant snake. Standing, its long body lies heaped in a coil and the front of it rises out of the middle; under way it goes as snakes go: every part of it follows the
// very path the part before it took, so the bends stay where they are on the ground while the body pours through them. A broad plated head with a crown of horns, a frill of skin and
// spines behind it, a stone crust and moss along the back of the old ones.
//   T1 a young one: green, two short horns, a small frill · T2 grown: bronze and dark, a crest of five horns, ridges of bone, a rattle · T3 the crowned king: slate and gold, a crown of seven, a jewel in its brow
// One painter for all eight ways, in the kit of js/eight/oddities.js (E.OddKit), lit as the hydra is.
//   the blow: it draws back, strikes and bites. p.var 'side': from the other side, across. p.aoe 'gaze': it rears up, spreads its frill and lets its look pass from one side to the other (js/units/basilisk.js)
//   p.aoe 'die': how it falls, 0..1 (js/fx.js: G.Basilisk.fall)
(() => {
  const E = G.Eight, A = G.Art, Q = E && E.OddKit; if (!Q) return;
  const { stand, clock, wet, own, FLAT0, add, sub, mix3, len, norm, cross, perp, clamp, lerp, mod, S1 } = Q;
  const PI = Math.PI, TAU = PI * 2, S0 = Math.sin, C0 = Math.cos, UP = [0, 0, 1], sg = [1, -1], sh = A.plain, Hy = G.Hy;
  const SIZE = [0.82, 0.98, 1.16], LEN = [152, 168, 182]; // (px to one of its units; how much of it lies on the ground)
  const HT = new Float32Array(1024), rn = A.rng(4211); for (let i = 0; i < 1024; i++) HT[i] = rn(); const hs = (a, b, c = 0) => HT[(Math.imul(a, 7393) ^ Math.imul(b, 1934) ^ Math.imul(c, 8349)) & 1023];

  // ---------- what it is made of ----------
  const COL = [
    { skin: '#5f8a45', dark: '#2f5232', rim: '#b9c665', belly: '#dfd3a0', plate: '#7ea257', horn: '#d9caa0', web: '#b4783c', webB: '#6d7a3c', spine: '#d8c27a', eye: '#ffd84a', mouth: '#9c3444' },
    { skin: '#6f6a34', dark: '#2f2c1e', rim: '#d2a94c', belly: '#e2c998', plate: '#8a7f45', horn: '#e6d6b0', web: '#b04a2c', webB: '#5a4a2a', spine: '#e4c884', eye: '#ffe25a', mouth: '#98283a', stone: '#8c887c', moss: '#6f8c3a' },
    { skin: '#3f5a58', dark: '#17262e', rim: '#d9b45a', belly: '#d8cfae', plate: '#58736e', horn: '#f0e0b4', web: '#8c2f5a', webB: '#35424c', spine: '#f0d080', eye: '#fff27a', mouth: '#8c1f3c', stone: '#97958c', moss: '#74963c', gold: '#e2b23c' }];
  // rows of scales round it, each scale overlapping the next (v: 0 the underside .. +-PI the back)
  const scaly = (t, u, v) => { const a = Math.abs(v) / 0.3, r = Math.floor(a), d = a - r, c = mod(u + (r & 1) * 1.9, 3.8); if (c < 1 && d > 0.4 && t > 1) return t - 1; if (c >= 2 && c < 3 && d < 0.5 && t > 3) return t + 1; return t; };
  const scutes = (t, u) => { const c = mod(u, 4.6); return c < 1 ? Math.max(0, t - 3) : c < 2 && t > 2 ? Math.min(8, t + 1) : t; };

  // ---------- how its body lies on the ground ----------
  // under way: a meander whose heading swings by TH to either side once in WL units of its own length; how far that carries it: GO of them
  const TH = 1.4, WL = 88, N0 = 96, MX = [], MZ = []; { let x = 0, z = 0; for (let i = 0; i <= N0; i++) { MX.push(x); MZ.push(z); const a = TH * S0((i + 0.5) / N0 * TAU); x += C0(a) * WL / N0; z += S0(a) * WL / N0; } }
  const GO = MX[N0] / WL, ZM = MZ.reduce((a, b) => a + b, 0) / (N0 + 1), CYC = MX[N0];
  const path = (s) => { const w = Math.floor(s / WL), q = (s / WL - w) * N0, i = Math.min(N0 - 1, Math.floor(q)), f = q - i; return [w * CYC + MX[i] + (MX[i + 1] - MX[i]) * f, MZ[i] + (MZ[i + 1] - MZ[i]) * f - ZM]; };
  const headAt = (s) => TH * S0(s / WL * TAU);
  // standing: a coil. s: how far back from where the neck leaves the ground. how sharp it turns there, how high it lies (the innermost turn on top of the others)
  const RO = 21.5, turnAt = (s, L) => 1 / (s < 46 ? 10.5 : s < 70 ? lerp(10.5, RO, (s - 46) / 24) : s > L - 26 ? RO + (s - L + 26) * 1.1 : RO);
  // -> points [f, z, y, r] from the neck's root back to the tip of the tail, and the way it heads at its root. q: 0 stretched out .. 1 coiled; w: where in its stride; sl: how far it has slid along itself
  const thick = (s, L) => { const t = s / L; return t < 0.3 ? lerp(8.8, 10.4, S1(t / 0.3)) : t < 0.6 ? lerp(10.4, 9.4, (t - 0.3) / 0.3) : lerp(9.4, 1.7, Math.pow((t - 0.6) / 0.4, 0.95)); };
  function lie(q, w, L, sl, o = {}) { const ds = 4.2, n = Math.ceil(L / ds), s0 = w * WL, O = path(s0), P = [], base = [O[0] - s0 * GO, O[1]], H0 = headAt(s0); let th = lerp(H0, o.h0 == null ? 0.35 : o.h0, q), x = lerp(base[0], 0, q), z = lerp(base[1], 0, q), ac = o.h0 == null ? 0.35 : o.h0;
    for (let i = 0; i <= n; i++) { const s = i * ds, r = thick(s, L); P.push([x, z, r, r, s]); ac -= ds * turnAt(s, L); const a = q <= 0 ? headAt(s0 - s - ds / 2) : lerp(headAt(s0 - s - ds / 2), ac, q); x -= C0(a) * ds; z -= S0(a) * ds; }
    if (q > 0) { let cx = 0, cz = 0, m = 0; for (const p of P) if (p[4] > 70) { cx += p[0]; cz += p[1]; m++; } cx /= m || 1; cz /= m || 1; for (const p of P) { p[0] -= cx * q; p[1] -= cz * q; p[2] += 10 * q * (1 - S1((p[4] - 30) / 40)); } } // (the coil's middle under it; the first turn lies on the next)
    return { P, th: lerp(H0, o.h0 == null ? 0.35 : o.h0, q) }; }

  // ---------- what it does with itself: from pose to pose along a blow ----------
  // H: where the skull sits on the neck [ahead, its right, up]; pt: nose up; yw: turned to its right; jw: jaws open; fr: the frill spread; q: coiled; bx: the whole of it ahead; ey: its eyes' light; tn: the tongue out; ro: rolled over
  const REST = { H: [15, 0, 60], pt: -0.08, yw: 0, ro: 0, jw: 0.04, fr: 0.3, q: 1, bx: 0, ey: 0.35, tn: 0 };
  const P0 = (o) => Object.assign({}, REST, o), mixP = (a, b, t) => { const o = {}; for (const k in REST) o[k] = Array.isArray(REST[k]) ? REST[k].map((_, i) => lerp(a[k][i], b[k][i], t)) : lerp(a[k], b[k], t); return o; };
  const track = (L, s) => { let i = 0; while (i < L.length - 2 && L[i + 1][0] <= s) i++; const [a, P] = L[i], [b, R] = L[i + 1]; return mixP(P, R, clamp((s - a) / (b - a), 0, 1)); };
  const strike = (z) => { const back = P0({ H: [-3, z * 9, 61], pt: 0.16, yw: -z * 0.22, jw: 0.5, fr: 0.75, ey: 0.7 }), hold = Object.assign({}, back, { H: [-7, z * 10, 59], jw: 0.75, fr: 0.85 }), out = P0({ H: [55, z * 3, 32], pt: -0.2, yw: z * 0.06, jw: 1.15, fr: 0.35, q: 0.9, bx: 9, ey: 1 }), bite = Object.assign({}, out, { H: [62, -z * 4, 24], pt: -0.34, jw: 0.14, fr: 0.25 });
    return [[0, P0({})], [0.12, mixP(P0({}), back, 0.6)], [0.26, back], [0.41, hold], [0.46, out], [0.5, Object.assign({}, out, { H: [63, 0, 25], pt: -0.3, jw: 0.95 })], [0.545, bite], [0.68, Object.assign({}, bite, { H: [59, -z * 6, 23], pt: -0.4 })], [0.82, P0({ H: [34, -z * 3, 48], pt: -0.05, jw: 0.2, q: 0.95, bx: 4, tn: 0.3 })], [1, P0({})]]; };
  const BITE = strike(0.35), SIDE = strike(-1.5);
  const HIGH = (() => { const L = strike(0.35), out = (o) => Object.assign({}, o, { H: [40, 0, 82], pt: 0.42, q: 1, bx: 4 }); return L.map(([s, P]) => [s, s > 0.42 && s < 0.7 ? out(P) : P]); })(); // (at something in the air)
  const GAZE = (() => { const up = P0({ H: [4, 0, 74], pt: 0.22, jw: 0.3, fr: 0.8, ey: 0.8 }), a = P0({ H: [15, -11, 71], pt: -0.2, yw: -0.62, jw: 0.42, fr: 1, ey: 1 }), b = Object.assign({}, a, { H: [15, 11, 71], yw: 0.62 }); return [[0, P0({})], [0.16, up], [0.27, a], [0.8, b], [0.88, Object.assign({}, b, { fr: 0.8, ey: 0.7 })], [1, P0({})]]; })();
  const DIE = [[0, P0({ ey: 0.4 })], [0.14, P0({ H: [2, -6, 66], pt: 0.55, yw: -0.3, jw: 0.8, fr: 0.9, ey: 0.6, q: 0.95 })], [0.34, P0({ H: [18, 4, 58], pt: 0.1, yw: 0.2, jw: 0.7, fr: 0.5, ey: 0.2, q: 0.86, ro: 0.2 })], [0.62, P0({ H: [46, 14, 17], pt: -0.5, yw: 0.35, jw: 0.45, fr: 0.2, ey: 0, q: 0.72, ro: 0.55 })], [0.72, P0({ H: [49, 16, 6.5], pt: 0, yw: 0.42, jw: 0.5, fr: 0.1, ey: 0, q: 0.68, ro: 0.7, tn: 0.7 })], [0.8, P0({ H: [49, 16, 8.5], pt: 0.05, yw: 0.44, jw: 0.42, fr: 0.12, ey: 0, q: 0.67, ro: 0.75, tn: 0.7 })], [1, P0({ H: [50, 16, 6.4], pt: 0, yw: 0.45, jw: 0.4, fr: 0.08, ey: 0, q: 0.66, ro: 0.8, tn: 0.7 })]];
  const GO_P = { H: [41, 0, 43], pt: -0.06, yw: 0, ro: 0, jw: 0.03, fr: 0.16, q: 0, bx: 0, ey: 0.4, tn: 0 };

  const paint = (V, p, T, key) => {
    const k = SIZE[T - 1] * G.artScale(key, T), H = clock(p), { mv, a, B: BL } = H, n = V.n, C = COL[T - 1], t2 = T > 1, t3 = T > 2, idl = H.L ? 1 : 0, L = LEN[T - 1], dead = p.aoe === 'die', blow = p.k != null || p.aoe, s = p.s != null ? p.s : BL.s || 0, bs = (d) => S0(a - d);
    const go = mv && !blow || p.go, P = dead ? track(DIE, s) : p.aoe === 'gaze' ? track(GAZE, s) : blow ? track(p.var === 'side' ? SIDE : p.var === 'up' ? HIGH : BITE, s) : go ? (p.rest ? mixP(GO_P, REST, p.rest) : GO_P) : REST, U = go && blow ? Object.assign({}, P, { q: 0 }) : P;
    const K = stand(V, k, { line: '#0c1210', tl: n === 'e' ? 0.27 : undefined, persp: n === 's' ? 0.0035 : n === 'se' ? 0.002 : 0, hz: 30 });
    const MX = new Map(), mi = (c) => { let v = MX.get(c); if (v === undefined) MX.set(c, v = K.mi(c)); return v; }, ink = (c) => { let v = MX.get(c); if (v === undefined) MX.set(c, v = K.mi({ c, q: FLAT0 })); return v; }; // (asked for every pixel: looked up once a colour)
    // ---- the body on the ground ----
    const w = go ? (p.walk || 0) / 4 : 0, sl = idl ? 2.2 * bs(0) : 0, G0 = lie(U.q, w, L, 0), P1 = G0.P, bx = U.bx + (BL.hold && blow ? BL.sh * 0.8 : 0); for (const q of P1) { q[0] += bx - 4 * U.q + 10 * (1 - U.q); q[3] *= 1 + idl * 0.045 * S0(a * 2 - q[4] * 0.05); if (idl && q[4] > 20) q[2] += 0.5 * S0(a * 2 - q[4] * 0.05); }
    // the tip of the tail, up and quivering while it stands or threatens
    if (!dead) { const up = U.q * (idl ? 1 : 1.2); for (const q of P1) { const t = clamp((q[4] - (L - 30)) / 30, 0, 1); if (t > 0) { q[2] += up * 15 * t * t; q[1] += up * t * t * (idl ? 1.3 * S0(a * 6) : 1.5 * S0(s * 60)); } } }
    // ---- the neck and where the head is ----
    const rt = P1[0], hd = [U.H[0] + bx * 0.5, U.H[1], U.H[2]]; const th = G0.th, hv = [C0(th), S0(th), 0];
    let pt = U.pt, yw = U.yw, ro = U.ro;
    if (idl) { hd[0] += 1.6 * bs(0.4); hd[1] += 4.2 * bs(1.1); hd[2] += 1.5 * S0(a * 2 + 0.3); yw += 0.13 * bs(2.2) + 0.16 * H.look; pt += 0.05 * S0(a * 2 - 0.6); }
    if (go) { const o = S0(w * TAU); hd[1] += rt[1] * 0.42; hd[0] += (rt[0] - 10) * 0.3; hd[2] += 1.4 * C0(w * TAU * 2); yw -= 0.1 * o; }
    if (blow && BL.hold && !p.aoe) { hd[1] += BL.sh * 1.6; yw += BL.sh * 0.1; }
    if (V.back && !dead && p.aoe !== 'gaze' && blow) hd[1] += (n === 'n' ? 13 : 5) * S1((U.H[0] - 20) / 40); // (going away from you it strikes past its own neck, where you see it)
    const cp = C0(pt), sp = S0(pt), cy = C0(yw), sy = S0(yw); let dv = [cp * cy, cp * sy, sp], zz = [-sy, cy, 0], up = cross(dv, zz); if (ro) { const c = C0(ro * PI * 0.5), q = S0(ro * PI * 0.5), z0 = zz; zz = add(z0.map((v) => v * c), up, q); up = add(up.map((v) => v * c), z0, -q); }
    const hsz = [1.14, 1.1, 1.1][T - 1], hq = (f, z, y) => add(add(add(hd, dv, f * hsz), zz, z * hsz), up, y * hsz);
    const j0 = hq(-10, 0, -1.5), low = clamp((40 - hd[2]) / 34, 0, 1), c1 = add(add(rt, hv, lerp(17, 14, low)), UP, lerp(9, 3, low)), c2 = add(add(j0, dv, lerp(-5, -22, low)), UP, lerp(-25, 2, low)), NK = 15, NP = [];
    for (let i = 1; i <= NK; i++) { const t = i / NK, u = 1 - t, q = [0, 1, 2].map((j) => u * u * u * rt[j] + 3 * u * u * t * c1[j] + 3 * u * t * t * c2[j] + t * t * t * j0[j]), r = lerp(8.4, 6.7, S1(t * 1.15)) * (1 + idl * 0.035 * S0(a * 2 + t * 3)); q[2] = Math.max(q[2], r * 0.92); NP.push([...q, r]); }
    // all of it in one line, from the tail's tip to the skull; which way its underside looks
    const BD = P1.slice().reverse().map((q) => q.slice(0, 4)).concat(NP), M = BD.length, i0 = P1.length - 1, AN = []; { for (let i = 0; i < M; i++) { const u = norm(sub(BD[Math.min(M - 1, i + 1)], BD[Math.max(0, i - 1)])); const t = clamp((i - i0) / NK, 0, 1), g = 1 - S1(t * 3.2); AN.push(perp(add(add([0, 0, -g], hv, (1 - t) * (1 - g)), add(up.map((v) => -v * 0.6), dv), t * 1.6), u)); } if (ro) for (let i = i0 - 12; i < M; i++) { const t = S1((i - i0 + 12) / 20) * ro * 1.3, u = norm(sub(BD[Math.min(M - 1, i + 1)], BD[Math.max(0, i - 1)])), b = cross(u, AN[i]); AN[i] = add(AN[i].map((v) => v * C0(t)), b, S0(t)); } }
    const LS = [0]; for (let i = 1; i < M; i++) LS.push(LS[i - 1] + len(sub(BD[i], BD[i - 1])) * k); const LT = LS[M - 1];
    // ---- its skin: a chain of dark lozenges down the back, edged with light, small ones on the flanks between, a pale plated underside ----
    const SKIN = K.mat(C.skin, own('bk' + T, scaly)), DARK = K.mat(C.dark, own('bd' + T, scaly)), RIM = K.mat(C.rim, own('br' + T, scaly)), BEL = K.mat(C.belly, own('bb' + T, scutes)), LIP = K.mat(Hy.mix(C.skin, C.belly, 0.45), own('bl' + T, scaly)), STO = t2 && K.mat(C.stone, own('bs' + T, (t, u, v) => { const q = hs(Math.floor(u / 3.4) + 90, Math.floor(Math.abs(v) / 0.33) + 7, 3); return clamp(t + (q > 0.72 ? 1 : q < 0.3 ? -1 : 0), 0, 8); })), MOS = t2 && K.mat(C.moss, own('bm' + T, (t, u, v) => clamp(t + (hs(Math.floor(u / 1.6) + 40, Math.floor(v * 4) + 40, 5) > 0.55 ? 1 : 0), 1, 7))), SCAR = K.mat(Hy.mix(C.belly, '#c88a80', 0.4), own('sc', (t) => clamp(t + 1, 2, 7)));
    const PD = 27 * k, slp = sl * k, scars = t3 ? [[0.4, 2.1, 1.1], [0.72, -1.7, -1.2], [0.83, 1.9, 0.9]] : t2 ? [[0.5, 1.9, 1.1], [0.8, -1.9, -1]] : [];
    const look = (u0, v) => { const u = u0 + slp, w0 = Math.abs(v), b = PI - w0; if (w0 < 0.66) return mi(BEL); if (w0 < 0.95) return mi(LIP);
      for (const [c, a0, l] of scars) { const d = (u - LT * c) / k; if (d > -5 && d < 5 && Math.abs(v - a0 - d * 0.11 * l) < 0.09) return mi(SCAR); }
      const f = mod(u, PD) / PD, d = Math.abs(f - 0.5) * 2, e = b / 1.32 + d; // (a lozenge: its middle at f = 0.5)
      if (STO) { const G1 = 13 * k, gu = Math.floor(u / G1), sd = v > 0 ? 1 : 0; for (let i = -1; i <= 1; i++) { const h = hs(gu + i, sd, 11); if (h > (t3 ? 0.62 : 0.4)) continue; const cu = (gu + i + 0.2 + 0.6 * hs(gu + i, sd, 12)) * G1, cb = 0.15 + 1.1 * hs(gu + i, sd, 13), rr = (0.55 + 0.45 * hs(gu + i, sd, 14)) * 5.2 * k, du = u - cu, dq = (b - cb) * 9 * k, e2 = du * du + dq * dq + (hs(Math.floor(u / 2), Math.floor(v * 6) + 50, 15) - 0.5) * 9; if (e2 < rr * rr) return mi(h < (t3 ? 0.2 : 0.16) || e2 > rr * rr * 0.72 && h < 0.4 ? MOS : STO); } }
      if (e < 0.74) return mi(e < 0.26 && t3 ? RIM : DARK); if (e < 0.98) return mi(RIM); if (Math.abs(mod(f + 0.5, 1) - 0.5) / 0.25 + Math.abs(b - 1.66) / 0.5 < 1) return mi(DARK); return null; };
    const SEG = 8; let sN = 0; for (let i = 0; i < M - 1; i += SEG) { const e = Math.min(M - 1, i + SEG), id = 'b' + sN; K.part(id, { kin: ['b' + (sN - 1)], role: 'body' }); K.limb(BD.slice(i, e + 1), SKIN, { mk: 0, u0: LS[i], A: (j) => AN[i + j], look }); sN++; if (e === M - 1) break; }
    // ---- ridge: keeled plates down the back, tallest on the neck ----
    const HORN = K.mat(C.horn, { tex: 'horn' }), PLT = K.mat(t3 ? C.stone : C.plate, { tex: t3 ? 'stone' : 'plate' });
    { const st = t3 ? 2 : t2 ? 2 : 3; for (let i = 8; i < M - 1; i += st) { const nk = i > i0 - 4, h = (nk ? [2.4, 3.6, 4.6] : [1.3, 2.1, 2.8])[T - 1] * Math.min(1, BD[i][3] / 7), u = norm(sub(BD[Math.min(M - 1, i + 1)], BD[i - 1])), o = AN[i].map((v) => -v), b0 = add(BD[i], o, BD[i][3] * 0.9); K.part('r' + (i & 3), { kin: ['b' + Math.floor(i / SEG), 'b' + (Math.floor(i / SEG) - 1)] }); K.tube([[...add(b0, u, 0.9), 1.5 * Math.min(1, BD[i][3] / 7)], [...add(add(b0, o, h * 0.6), u, -0.4), 1], [...add(add(b0, o, h), u, -1.7), 0.35]], nk || t3 ? HORN : PLT, { raw: 1, mk: 0 }); } }
    // ---- the rattle ----
    if (t2) { const e = BD[0], u = norm(sub(BD[0], BD[2])); K.part('rat', { kin: 'b0' }); const m = t3 ? 6 : 4; for (let i = 0; i < m; i++) { const q = add(e, u, 0.6 + i * 1.9); K.egg(q, [1.5, 2.3 - i * 0.12, 2.3 - i * 0.12], K.mat(i & 1 ? C.horn : Hy.mix(C.horn, '#8a6a3a', 0.35), { tex: 'bone' }), { ax: [u, perp([0.1, 1, 0], u), cross(u, perp([0.1, 1, 0], u))], mk: 0 }); } }

    // ---- the frill: skin on spines, folded back along the neck or thrown wide open; two false eyes on it ----
    const fr = clamp(U.fr + (idl ? 0.05 * bs(1.7) : 0) + (t3 && !go && !dead ? 0.12 : 0), 0, 1), NS = t2 ? 6 : 5, FL = [15, 21, 25][T - 1], WEB = K.mat(C.web, own('wb' + T, (t, u) => t)), WEB2 = K.mat(C.webB, {}), SPN = K.mat(C.spine, { tex: 'bone' }), nose0 = V.s * dv[0] + V.c * dv[1], side0 = (V.s * zz[0] + V.c * zz[1]) * lerp(0.9, 0.42, fr); // (nose: > 0: of that half of the frill you see the inside. It leans back, so of the half toward you that is so even from the side)
    const tips = {}; for (const z of sg) { const nose = nose0 + z * side0, R0 = [], R1 = []; for (let i = 0; i < NS; i++) { const q = i / (NS - 1), al = lerp(1.1, -0.75, q), l = FL * (0.62 + 0.38 * S0((q * 0.8 + 0.2) * PI)) * (0.62 + 0.38 * fr), op = 0.2 + 0.8 * fr, o = norm(add(add(add([0, 0, 0], zz, z * C0(al) * op), up, (S0(al) * op + (1 - op) * (al > 0 ? 0.25 : -0.35))), dv, -lerp(1.05, 0.28, fr))); const nj = NP[Math.max(0, NK - 1 - Math.round(q * 6))], r0 = i ? add(nj, zz, z * nj[3] * 0.62).slice(0, 3) : hq(-8, z * 4.4, 2.5); R0.push(r0); R1.push(add(r0, o, l)); }
      const far = n === 'e' && z < 0; tips[z] = R1; K.part('fr' + z, { far });
      for (let i = 0; i + 1 < NS; i++) { const mid = mix3(R1[i], R1[i + 1], 0.5), dip = add(mid, mix3(R0[i], R0[i + 1], 0.5).map((v, j) => v - mid[j]), 0.2), nn = nose > 0 ? add(dv, zz, z * 0.25) : add(dv.map((v) => -v), zz, z * 0.25); K.poly([R0[i], R1[i], dip, R1[i + 1], R0[i + 1]], nose > 0 ? K.mat(C.web, { bias: i & 1 ? -1 : 0 }) : K.mat(C.webB, { bias: i & 1 ? -1 : 0 }), { n: nn, bevel: 0 }); }
      if (t2 && fr > 0.5) { const e = mix3(mix3(R0[2], R1[2], 0.62), mix3(R0[3], R1[3], 0.62), 0.5); K.part('fe' + z, { kin: 'fr' + z, far }); K.egg(add(e, dv, nose > 0 ? 0.6 : -0.6), [0.8, FL * 0.15, FL * 0.15], K.mat(nose > 0 ? C.rim : C.dark, {}), { ax: [dv, zz, up], mk: 0, look: (q0, q1, q2) => { const d = Math.hypot(q1, q2); return d < 0.32 ? ink(nose > 0 ? '#1c1018' : C.rim) : d < 0.62 ? ink(nose > 0 ? C.eye : C.dark) : null; } }); }
      K.part('fs' + z, { kin: 'fr' + z, far }); for (let i = 0; i < NS; i++) K.tube([[...R0[i], 1.15], [...mix3(R0[i], R1[i], 0.6), 0.8], [...add(R1[i], norm(sub(R1[i], R0[i])), 1.8), 0.35]], SPN, { raw: 1, mk: 0, up: 0.6 }); }

    // ---- the head ----
    const AX = [dv, zz, up], ax2 = (z, y) => { const u = norm(add(add(dv, zz, z), up, y)), r = perp(zz, u); return [u, r, cross(u, r)]; }, HS = K.mat(C.skin, own('hs' + T, (t) => t)), HP = K.mat(C.plate, { tex: 'plate' }), HD = K.mat(C.dark, {}), SEAM = K.mat(C.dark, own('sm', (t) => Math.max(0, t - 1))), JAW = K.mat(Hy.mix(C.skin, C.belly, 0.3), {}), CHIN = K.mat(C.belly, {}), MOUTH = K.mat(C.mouth, {}), h0 = hsz;
    const jw = U.jw + (idl ? 0.03 + 0.03 * S0(a * 2) : 0), jp = (f, z, y) => { const x = f + 5, b = y + 2, c = C0(jw), q = S0(jw); return hq(x * c + b * q - 5, z, -x * q + b * c - 2); }, jd = norm(sub(jp(10, 0, -4), jp(0, 0, -4))), ju = norm(cross(jd, zz));
    K.part('head', { kin: ['b' + (sN - 1), 'b' + (sN - 2)] });
    // the plates of its skull: seams between them, a paler brow, scales at the back
    const plates = (q0, q1, q2) => { if (q2 < 0.15) return q2 < -0.45 ? mi(CHIN) : null; const b = Math.abs(q1); if (Math.abs(b - 0.42 - q0 * 0.12) < 0.05 && q0 > -0.6) return mi(SEAM); if (Math.abs(q0 + 0.12 - b * 0.35) < 0.05 && b < 0.42) return mi(SEAM); if (Math.abs(q0 - 0.52 + b * 0.2) < 0.045 && b < 0.42) return mi(SEAM); if (b < 0.42) return mi(HP); return null; };
    K.egg(hq(-1.5, 0, 0.4), [10.5 * h0, 9.8 * h0, 6.6 * h0], HS, { ax: AX, look: plates });
    for (const z of sg) K.egg(hq(-4.4, z * 8, -1.8), [7.4 * h0, 5 * h0, 4.8 * h0], HS, { ax: AX, look: (q0, q1, q2) => (q2 < -0.55 ? mi(CHIN) : null) }); // (the cheeks, where the venom is)
    K.egg(hq(6.6, 0, -0.9), [9.4 * h0, 7.6 * h0, 4.6 * h0], HS, { ax: ax2(0, -0.12), look: (q0, q1, q2) => { if (q2 < -0.35) return mi(CHIN); const b = Math.abs(q1); return q2 > 0.2 && (Math.abs(b - 0.36) < 0.06 || (b < 0.36 && Math.abs(mod(q0 * 2.4 + 0.2, 1) - 0.5) > 0.42)) ? mi(SEAM) : q2 > 0.3 && b < 0.36 ? mi(HP) : null; } });
    // the upper lip: a row of plates; the fangs
    const TE = '#fff6dc';
    // the jaw and what is in it
    K.part('gape', { kin: 'head' }); if (jw > 0.22) { K.egg(mix3(hq(6, 0, -4), jp(6, 0, -3), 0.5), [8.6 * h0, 5 * h0, (1.6 + jw * 4.2) * h0], K.mat(C.mouth, own('gp', (t) => clamp(t - 2, 0, 5))), { ax: [norm(add(dv, jd)), zz, cross(norm(add(dv, jd)), zz)], mk: 0 }); }
    K.part('jaw', { kin: 'head' }); K.egg(jp(3.4, 0, -4.4), [12 * h0, 7.6 * h0, 2.9 * h0], JAW, { ax: [jd, zz, ju], look: (q0, q1, q2) => (q2 > 0.35 && jw > 0.22 ? mi(MOUTH) : q2 < -0.2 ? mi(CHIN) : null) });
    if (jw > 0.25) { K.part('fang', { kin: 'head' }); const fl = 6.6 + T * 0.5; for (const z of sg) { K.tube([[...hq(13, z * 3.6, -3), 1.25], [...hq(12.8, z * 3.7, -3 - fl * 0.55), 0.95], [...hq(11.2, z * 3.6, -3 - fl), 0.35]], K.mat('#f6ecd0', { tex: 'bone' }), { raw: 1, mk: 0, up: 0.6 }); K.tube([[...jp(12.8, z * 4, -2.6), 0.95], [...jp(12.2, z * 4.1, 1.2), 0.35]], K.mat('#f6ecd0', { tex: 'bone' }), { raw: 1, mk: 0, up: 0.6 }); for (const f of [4, 7.6, 11]) { K.dot(hq(f, z * (6.6 - f * 0.18), -4.4), TE, { b: 1.4, h: 2 }); K.dot(jp(f, z * (6.4 - f * 0.18), -1.6), TE, { b: 1.4 }); } } }
    else { K.part('fang', { kin: 'head' }); for (const z of sg) K.tube([[...hq(11.8, z * 5.2, -3.4), 0.9], [...hq(11.2, z * 5.4, -7.2), 0.35]], K.mat('#f6ecd0', { tex: 'bone' }), { raw: 1, mk: 0, up: 0.8 }); }
    // the tongue
    const L1 = H.L, tn = Math.max(U.tn, L1 ? Math.max(S1((L1.t - 0.06) / 0.05) * (1 - S1((L1.t - 0.22) / 0.05)), S1((L1.t - 0.62) / 0.05) * (1 - S1((L1.t - 0.78) / 0.05))) : go ? (w % 1 > 0.35 && w % 1 < 0.7 ? 1 : 0) : 0); if (tn > 0.1) { const wv = L1 ? S0(L1.t * 90) * 1.6 : S0(w * 60) * 1.4, g = dead ? -0.55 : 0, q0 = jp(12, 0, -2.4), q1 = add(jp(13 + 6 * tn, wv * 0.4, -2 + wv * 0.3 + g * 3), UP, g), q2 = add(jp(13 + 9.5 * tn, wv, -2.6 + wv * 0.5 + g * 6), UP, g); K.part('tongue'); K.tube([[...q0, 0.7], [...q1, 0.6], [...q2, 0.5]], '#c8284a', { mk: 0, raw: 1 }); for (const z of sg) K.tube([[...q2, 0.5], [...add(add(q2, dv, 4 * tn), zz, z * 2.3), 0.35]], '#c8284a', { mk: 0, raw: 1 }); }
    // brows, nostrils, eyes
    K.part('brow', { kin: 'head' }); for (const z of sg) K.tube([[...hq(9.6, z * 4.3, 2.8), 1.1], [...hq(4, z * 6.3, 5), 2.1], [...hq(-3, z * 7.8, 6.2), 2.2], [...hq(-8, z * 9.2, 7.6), 0.8]], t3 ? K.mat(C.stone, { tex: 'stone' }) : HP, { mk: 1 });
    const ey = U.ey; for (const z of sg) { K.dot(hq(15.2, z * 2.6, 0.6), '#140c10', { b: 1.6 }); const e = hq(4.6, z * 6.9, 2), of = K.dir(add(zz.map((v) => v * z), dv, 0.75))[2]; if (of > 0.05) { if (ey > 0.02) { K.dot(e, C.eye, { b: 2.4, w: ey > 0.65 ? 4 : 3, h: ey > 0.65 ? 3 : 2 }); if (!(L1 && L1.bl)) K.dot(e, ey > 0.65 ? '#fffef0' : '#1a1408', { b: 2.7, w: 1, h: ey > 0.65 ? 3 : 2 }); if (ey > 0.3) K.glow(e, 2.2 + ey * 5.5, C.eye, 0.12 + 0.3 * ey * ey); } else K.dot(e, '#2a2420', { b: 2.4, w: 3, h: 1 }); } }
    // ---- the crown ----
    const HR = K.mat(C.horn, { tex: 'horn' }), HR2 = t3 ? K.mat(C.gold, { tex: 'metal', bias: 1 }) : HR, horn = (id, b, d, l, r, m, far) => { const q1 = add(b, d, l * 0.5), q2 = add(add(b, d, l), UP, l * 0.22); K.part(id, { kin: 'head', far }); K.tube([[...b, r], [...add(q1, dv, -l * 0.08), r * 0.72], [...q2, 0.35]], m, { mk: 0 }); };
    const HN = T === 1 ? [[6, 9, 2]] : t2 && !t3 ? [[7.4, 13, 2.4], [3.8, 9, 1.8]] : [[8, 16, 2.6], [5.2, 14, 2.2], [2.6, 11, 1.9]]; HN.forEach(([z0, l, r], i) => { for (const z of sg) horn('h' + i + z, hq(-7.4 + i * 1.5, z * z0, 5 - Math.abs(z0) * 0.12), norm(add(add(dv.map((v) => -v * (0.95 - i * 0.16)), zz, z * (0.62 - i * 0.14)), up, 0.55 + i * 0.28)), l, r, HR, n === 'e' && z < 0); });
    if (t2) horn('hm', hq(-3.6, 0, 6.2), norm(add(dv.map((v) => -v * 0.45), up, 1)), t3 ? 15 : 9, t3 ? 2.4 : 2, HR);
    if (t3) { K.part('band', { kin: 'head' }); K.tube([[...hq(-5.6, -8.2, 3.6), 1.1], [...hq(-2.4, -5, 6.6), 1.3], [...hq(-0.6, 0, 7.6), 1.5], [...hq(-2.4, 5, 6.6), 1.3], [...hq(-5.6, 8.2, 3.6), 1.1]], HR2, { mk: 0 }); const g = hq(1.4, 0, 7.6); K.part('gem', { kin: 'band' }); K.egg(g, [2, 1.7, 1.8], K.mat(ey > 0.6 ? '#fff4a0' : '#d8e05a', { tex: 'glow' }), { mk: 0 }); K.glow(g, 3 + ey * 5, C.eye, 0.14 + 0.22 * ey); }
    const f = K.done(); if (!f) return null; const J = (q) => K.pt(q), e = J(hq(3, 0, 0)); f.h = Math.round(74 * k); f.face = { x: e[0], y: e[1], r: 15 * k }; { const q = J(hq(5, 0, 2.4)); f.eye0 = [q[0] - f.ax, q[1] - f.ay]; } // (from its feet: where its look comes from)
    f.spine = BD.map((q) => { const z = J(q); return [z[0] - f.ax, z[1] - f.ay, q[3] * k]; }); return f; };

  const first = {}; A.register('basilisk', (pose, T) => { const k = SIZE[T - 1] * G.artScale('basilisk', T); const f = Object.assign({}, first[T] || (first[T] = E.frame('basilisk', T, 'e', { idle: 1, ii: 0, in: 24 }) || { c: A.canvas(2, 2)[0], ax: 1, ay: 1, h: 74 * k, face: { x: 1, y: 1, r: 1 } }));
    if (pose.gait) { const cyc = CYC * k, NF = 18, feet = []; for (let i = 0; i < NF; i++) { const s = -LEN[T - 1] * 0.72 / WL, c = i / NF, q = path((c + s) * WL); feet.push({ c, x: (q[0] - c * CYC + 10) * k, z: q[1] * k, L: 8 * k, kind: 'peg' }); } /* (its tail draws a furrow: eighteen marks to a bend, one over the other) */ Object.defineProperty(f, '_gait', { value: { cyc, d: 0.5, N: 24, run: false, feet, bob: 0, A: cyc / 4, go: null, rule: { cyc, d: 0.5, N: 24, feet: [] } }, enumerable: false }); }
    return f; }, { throwPose: true, atkVars: ['side'], portrait: (T) => { const f = E.frame('basilisk', T, 'se', { idle: 1, ii: 0, in: 24, card: 1 }); return f && Object.assign({}, f, { face: Object.assign({}, f.face) }); } });
  // From lying in a coil to being on its way and back it goes through two pictures in between (p.rest: how far coiled up it is); its look passes over them in finer steps than a blow has; at something in the air it strikes upward
  const moment = (u, p, time, B) => { const t = B && B.time != null ? B.time : time, dt = Math.max(0, Math.min(0.1, t - (u._bkT == null ? t : u._bkT))); u._bkT = t; if (p.hold || p.throw || p.live) return p; const going = p.walk != null && p.k == null, busy = p.k != null; let q = u._bkQ == null ? (going ? 0 : 1) : u._bkQ; q = busy && !p.go ? 1 : q + (going || p.go ? -1 : 1) * dt / 0.36; u._bkQ = q = clamp(q, 0, 1);
    if (busy) { if (p.aoe === 'gaze' && u._ao) { const a = u._ao, v = a.t < a.hit ? 0.5 * a.t / Math.max(0.01, a.hit) : Math.min(0.999, 0.5 + 0.5 * (a.t - a.hit) / Math.max(0.01, a.end - a.hit)); p.s = (Math.floor(v * 26) + 0.5) / 26; p.k = Math.floor(p.s * 9); } else if (!p.aoe && !p.go && u.tgt && (u.tgt.alt || 0) + (u.tgt.z || 0) > 12) p.var = 'up'; return p; }
    if (q > 0.08 && q < 0.92) { const r = q < 0.5 ? 0.34 : 0.68, w = going ? p.walk : u._bkW || 0; u._bkW = w; const o = Object.assign({}, p, { walk: Math.round(w * 2) / 2 % 4, rest: r }); delete o.idle; delete o.ii; delete o.in; return o; } if (going) u._bkW = p.walk; return p; };
  E.reg('basilisk', paint, { live: { idle: 24, loop: 4, atk: 13, pose: moment } });
  G.Basilisk = Object.assign(G.Basilisk || {}, { SIZE, CYC });
})();
