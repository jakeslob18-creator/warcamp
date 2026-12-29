// ===== WARCAMP — option B (js/eight.js): the FACETAKER (js/units/facetaker.js), a legend among the Aberrations =====
// Tall, thin, its limbs too long, its skin like wet unfired clay. Where a face should be there is a shallow hollow, and over it the features of
// others drift and are gone again. It wears what it took: a ragged dark mantle hung with the faces of its victims, like masks. Its hands are all it
// needs: four long fingers each, three joints to a finger, never still.
//   T1 a mantle of rags and three masks · T2 five, and a collar of stiffened fingers · T3 six, a crown of small faces round the hollow head, and a
//   second pair of arms, no thicker than reeds, that hold a white mask before the hollow, lower it, and lift it again
// One painter for all eight ways, in the kit of js/eight/oddities.js (E.OddKit), lit as the hydra is.
//   p.var 'low': the other hand, from below and across · p.aoe 'take': it reaches out for a face, holds the open hand there, and draws it in (G.FaceFx, js/units/facetaker.js)
(() => {
  const E = G.Eight, A = G.Art, Q = E && E.OddKit; if (!Q) return;
  const { stand, clock, wet, own, FLAT0, spline, joint3, add, sub, mix3, len, norm, cross, perp, clamp, lerp, mod, S1 } = Q;
  const PI = Math.PI, TAU = PI * 2, S0 = Math.sin, C0 = Math.cos, UP = [0, 0, 1], sg = [1, -1], sh = A.plain;
  const HIGH = [48, 51, 54]; // (px, to the top of its head)

  // ---------- what it does with itself, in shares of its height: from pose to pose along a blow ----------
  // ln: the back bent on ahead; tw: the shoulders turned (+ the right one back); py: down into the knees; R L: its hands from the middle of the chest [ahead, its right, up];
  // sp: the fingers spread; cl: curled; nod: the head; fR fL: the feet ahead of where they stand; st: how much longer the striking arm grows (it is clay); mk: the white mask lowered (T3)
  const REST = { ln: 0.2, tw: 0, py: 0, R: [0.09, 0.17, -0.4], L: [0.07, -0.18, -0.41], sp: 0.35, cl: 0.4, spL: 0.35, clL: 0.4, nod: 0, fR: 0.015, fL: -0.02, st: 0, stL: 0, mk: 0 };
  const P0 = (o) => Object.assign({}, REST, o), mixP = (a, b, t) => { const o = {}; for (const k in REST) o[k] = Array.isArray(REST[k]) ? REST[k].map((_, i) => lerp(a[k][i], b[k][i], t)) : lerp(a[k], b[k], t); return o; };
  const track = (L, s) => { let i = 0; while (i < L.length - 2 && L[i + 1][0] <= s) i++; const [a, P] = L[i], [b, R] = L[i + 1]; return mixP(P, R, clamp((s - a) / (b - a), 0, 1)); };
  const RAKE = (() => { const back = P0({ ln: 0.04, tw: 0.75, py: 0.01, R: [-0.17, 0.25, 0.24], L: [0.2, -0.16, -0.16], sp: 1, cl: 0.75, spL: 0.6, nod: -0.12, fR: -0.06, fL: 0.05, mk: 0.6 }), hit = P0({ ln: 0.44, tw: -0.45, py: 0.04, R: [0.68, 0.03, 0.03], L: [-0.1, -0.24, -0.26], sp: 0.9, cl: 0.1, nod: 0.1, fR: 0.12, fL: -0.08, st: 0.32, mk: 1 }), thru = P0({ ln: 0.46, tw: -0.72, py: 0.05, R: [0.47, -0.17, -0.42], L: [-0.14, -0.24, -0.22], sp: 0.6, cl: 0.5, nod: 0.14, fR: 0.12, fL: -0.08, st: 0.16, mk: 1 });
    return [[0, P0({})], [0.12, Object.assign(mixP(P0({}), back, 0.6), { R: [-0.12, 0.34, -0.14] })], [0.25, back], [0.4, Object.assign({}, back, { tw: 0.85, ln: 0, R: [-0.2, 0.26, 0.27] })], [0.46, P0(Object.assign({}, hit, { R: [0.36, 0.14, 0.42], tw: 0.1, ln: 0.26 }))], [0.5, hit], [0.58, mixP(hit, thru, 0.55)], [0.66, thru], [0.78, thru], [0.9, mixP(thru, P0({}), 0.7)], [1, P0({})]]; })();
  const LOW = (() => { const back = P0({ ln: 0.24, tw: -0.8, py: 0.05, L: [-0.24, -0.28, -0.26], R: [0.2, 0.17, -0.12], spL: 1, clL: 0.7, sp: 0.6, nod: 0.06, fR: 0.06, fL: -0.07, mk: 0.6 }), hit = P0({ ln: 0.34, tw: 0.4, py: 0.02, L: [0.66, -0.08, -0.1], R: [-0.08, 0.26, -0.3], spL: 0.9, clL: 0.1, nod: -0.04, fR: -0.08, fL: 0.12, stL: 0.32, mk: 1 }), thru = P0({ ln: 0.18, tw: 0.75, py: -0.01, L: [0.44, 0.16, 0.26], R: [-0.14, 0.25, -0.28], spL: 0.7, clL: 0.45, nod: -0.12, fR: -0.08, fL: 0.12, stL: 0.18, mk: 1 });
    return [[0, P0({})], [0.12, mixP(P0({}), back, 0.6)], [0.25, back], [0.4, Object.assign({}, back, { tw: -0.9, py: 0.06 })], [0.46, P0(Object.assign({}, hit, { L: [0.24, -0.24, -0.34], tw: -0.1 }))], [0.5, hit], [0.58, mixP(hit, thru, 0.55)], [0.66, thru], [0.78, thru], [0.9, mixP(thru, P0({}), 0.7)], [1, P0({})]]; })();
  const TAKE = (() => { const lift = P0({ ln: 0.1, tw: 0.3, R: [0.12, 0.2, 0.06], sp: 0.5, cl: 0.6, nod: -0.1, mk: 1 }), out = P0({ ln: 0.36, tw: -0.4, R: [0.62, 0.05, 0.12], L: [-0.06, -0.24, -0.3], sp: 1, cl: -0.05, nod: 0.02, fR: 0.1, fL: -0.05, st: 0.2, mk: 1 }), pull = P0({ ln: 0.16, tw: 0.1, R: [0.24, 0.06, 0.13], L: [0.2, -0.08, 0.08], sp: 0.5, cl: 0.95, spL: 0.6, clL: 0.7, nod: -0.16, mk: 1 });
    return [[0, P0({})], [0.2, lift], [0.4, out], [0.5, Object.assign({}, out, { sp: 1.1 })], [0.66, Object.assign({}, out, { cl: 0.75, sp: 0.8 })], [0.86, pull], [1, pull]]; })();
  const OWN = (E.FaceMoves = { P0, mixP, REST, m: {} }).m; // (blows of its own by p.var: js/moves/aberrations.js; hand: which one leads, 'L' or 'R'; soft: 1: it lays hold, and tears nothing)
  const THROW = (() => { const back = P0({ ln: 0, tw: 0.8, R: [-0.16, 0.22, 0.26], L: [0.28, -0.12, -0.02], sp: 0.3, cl: 0.9, nod: -0.1, fR: -0.06, fL: 0.05 }), go = P0({ ln: 0.4, tw: -0.5, R: [0.46, 0.02, 0.06], L: [-0.1, -0.24, -0.26], sp: 0.7, cl: 0.1, fR: 0.12, fL: -0.08, st: 0.1 }); return [[0, P0({})], [0.25, back], [0.42, back], [0.5, go], [0.7, go], [1, P0({})]]; })();

  // ---------- what it wears: the faces ----------
  const LEA = '#5a3c2c', BONE = '#ded2b4';
  // a mask: n the way it looks, w and h half its width and height. b runs across it (-1 .. 1, to its own left as you see it), c up
  const FACES = {
    goblin: { c: '#7c9c46', ear: 1.15, f: (b, c, K) => (Math.abs(Math.abs(b) - 0.42) < 0.26 && Math.abs(c - 0.12 - Math.abs(b) * 0.3) < 0.2 ? '#160f1a' : c < -0.38 && c > -0.66 && Math.abs(b) < 0.6 ? (mod(b * 4, 1) < 0.5 && c > -0.5 ? '#e8e0b8' : '#2a1420') : null) },
    skull: { c: '#e2d8bc', f: (b, c) => (Math.hypot((Math.abs(b) - 0.47) / 0.29, (c - 0.16) / 0.27) < 1 ? '#1a1220' : Math.abs(b) < 0.15 && c < -0.2 && c > -0.4 ? '#6a5650' : c < -0.52 && c > -0.8 && mod(b * 2.4 + 0.25, 1) < 0.4 ? '#6a5650' : null) },
    visor: { c: '#8e98ac', tex: 'metal', f: (b, c) => (Math.abs(c - 0.16) < 0.13 && Math.abs(b) > 0.1 && Math.abs(b) < 0.86 ? '#10101a' : Math.abs(b) < 0.1 && c < 0.5 ? '#dfe6f2' : c < -0.3 && Math.abs(b) > 0.3 && mod(c * 5, 1) < 0.4 ? '#3c4458' : c > 0.62 ? '#5e6880' : null) },
    orc: { c: '#76805a', tusk: 1, f: (b, c) => (Math.abs(Math.abs(b) - 0.4) < 0.24 && Math.abs(c - 0.1) < 0.15 ? '#1c0f14' : c > 0.22 && c < 0.42 && Math.abs(b) < 0.8 ? '#4c5638' : c < -0.4 && c > -0.6 && Math.abs(b) < 0.62 ? '#2c1a1c' : null) },
    elf: { c: '#ecc9a4', ear: 0.8, up: 0.7, f: (b, c) => (c > 0.6 ? '#e4b648' : Math.abs(Math.abs(b) - 0.42) < 0.24 && Math.abs(c - 0.12) < 0.13 ? '#2c1a2a' : Math.abs(b) < 0.26 && Math.abs(c + 0.5) < 0.12 ? '#9a4a44' : null) },
    demon: { c: '#b0453a', horn: 1, f: (b, c) => (Math.abs(Math.abs(b) - 0.42) < 0.26 && Math.abs(c - 0.05 - Math.abs(b) * 0.35) < 0.17 ? '#ffd060' : c < -0.42 && c > -0.68 && Math.abs(b) < 0.6 ? '#2a0c12' : null) },
    small: { c: '#f2ece4', f: (b, c) => (Math.abs(Math.abs(b) - 0.46) < 0.3 && Math.abs(c - 0.08) < 0.17 ? '#1c1422' : Math.abs(b) < 0.25 && Math.abs(c + 0.55) < 0.12 ? '#4a2e34' : null) },
    pale: { c: '#f2ece4', f: (b, c) => (Math.abs(Math.abs(b) - 0.44) < 0.27 && Math.abs(c - 0.12) < 0.13 ? '#1c1422' : Math.abs(b) < 0.22 && Math.abs(c + 0.52) < 0.13 ? '#a83c44' : null) },
  };
  function mask(K, id, kind, at, n, w, h, o = {}) { const F = FACES[kind], N = norm(n), u = perp(UP, N), u1 = o.roll ? add(u.map((v) => v * C0(o.roll)), cross(N, u), S0(o.roll)) : u, r = cross(u1, N), P = (a, b, c) => add(add(add(at, N, a), r, b * w), u1, c * h), M = F.tex ? K.mat(F.c, { tex: F.tex }) : wet(o.c || F.c, '#ffffff');
    const see = N[0] * K.V.s + N[1] * K.V.c > -0.25; K.part(id, { kin: o.kin || [], z: o.z });
    if (F.ear) for (const s of sg) K.tube([[...P(-0.2, s * 0.7, 0.05), 0.24 * w], [...P(-0.3, s * (0.9 + F.ear * 0.5), 0.2 + (F.up || 0) * 0.5), 0.22 * w], [...P(-0.4, s * (1 + F.ear), 0.4 + (F.up || 0)), 0.3]], M, { mk: 0.6 });
    if (F.horn) for (const s of sg) K.tube([[...P(-0.1, s * 0.6, 0.7), 0.24 * w], [...P(0.1, s * 1.05, 1.15), 0.18 * w], [...P(0.2, s * 0.9, 1.65), 0.3]], K.mat('#4a3034', { tex: 'horn' }), { mk: 0.4 });
    K.egg(at, [0.42 * w + 0.4, w, h], M, { ax: [N, r, u1], mk: 0, up: o.up || 0, look: (a, b, c) => { if (a < 0.05) return K.mi(o.back || LEA); const q = F.f(b, c); return q ? K.ink(q) : null; } });
    if (F.tusk && see) for (const s of sg) { K.dot(P(0.5, s * 0.5, -0.38), '#f4ecd0', { b: 1.2, w: 1, h: 2 }); }
    return P; }

  // ---------- the figure ----------
  const paint = (V, p, T, key) => {
    const h = HIGH[T - 1], t2 = T > 1, t3 = T > 2, H = clock(p), { mv, a, B: BL } = H, n = V.n, idl = H.L ? 1 : 0, bs = (d) => S0(a - d), s = p.s != null ? p.s : BL.s || 0;
    let P = p.throw ? track(THROW, s) : p.k != null || p.aoe ? track(p.aoe === 'take' ? TAKE : (p.var && OWN[p.var]) || (p.var === 'low' ? LOW : RAKE), s) : REST; const shk = (BL.sh || 0) * 0.008 * h;
    if (V.back && P !== REST) { const w = n === 'n' ? 1 : 0.5, l = p.var === 'low' || (OWN[p.var] || 0).hand === 'L', q = l ? 'L' : 'R', v = P[q], k = S1((v[0] - 0.1) / 0.3) * w; P = Object.assign({}, P, { [q]: [v[0], v[1] + (l ? -0.22 : 0.22) * k - (l ? -1 : 1) * Math.min(0, v[1] * (l ? -1 : 1)) * k, v[2] + 0.1 * k] }); } // (going away from you, it strikes out past its own back, where you see it)
    const K = stand(V, 1, { line: '#120c18', tl: n === 'e' ? 0.14 : undefined });
    const SKIN = wet('#cabdb2', '#ffffff'), SKD = wet('#a8988f', '#f4ecec'), CLO = wet(t3 ? '#352a4c' : t2 ? '#40324c' : '#4b3b42', t3 ? '#b8a0e8' : '#c8a8b8', { id: 'mt' }), CLO2 = wet(t3 ? '#43366076'.slice(0, 7) : t2 ? '#4e3e58' : '#5a4850', t3 ? '#c4b0f0' : '#d0b4c0', { id: 'cp' }), INN = K.mat(t3 ? '#191228' : '#1e161e', {}), WRAP = wet(t3 ? '#4a3a58' : '#55444a', '#d0b8c0', { id: 'wr' }), TRM = K.mat(t3 ? '#d8b45a' : t2 ? '#9a7448' : '#6a5040', {});
    // ---- where everything is ----
    const bob = mv ? Q.riseAt(p, 1, 0) * 0.5 : idl * 0.3 * H.br, sway = idl * 0.7 * H.L?.sw || 0, ln = P.ln + (mv ? 0.05 : 0) + idl * 0.012 * H.br, hipY = (0.455 - P.py) * h + bob, hips = [0, sway * 0.4, hipY], bk = 0.25 * h, chest = [S0(ln) * bk, sway * 0.8, hipY + C0(ln) * bk], tw = P.tw + (mv ? H.sw * 0.1 : idl * 0.05 * bs(0.7)), ct = C0(tw), st = S0(tw), out = (f, z, y) => [chest[0] + (f * ct - z * st) * h, chest[1] + (f * st + z * ct) * h, chest[2] + y * h];
    const look = idl * 0.4 * H.look + (mv ? 0 : 0), nod = P.nod + idl * 0.05 * bs(1.2), hd = [chest[0] + (0.072 + 0.05 * S0(ln)) * h, chest[1] + sway * 0.4 - st * 0.02 * h, chest[2] + 0.168 * h - 0.05 * h * S0(ln) + idl * 0.2 * bs(0.6)], tilt = idl * 0.16 * S0(a - 0.4) + (P.tw ? P.tw * 0.12 : 0), rh = 0.092 * h;
    const AX = (() => { const cp = C0(nod), sp = S0(nod), cy = C0(look), sy = S0(look); let f = [cp * cy, cp * sy, -sp], r = [-sy, cy, 0], u = cross(f, r); const c = C0(tilt), q = S0(tilt); return [f, add(r.map((v) => v * c), u, q), add(u.map((v) => v * c), r, -q)]; })(), hq = (f, z, y) => add(add(add(hd, AX[0], f * rh), AX[1], z * rh), AX[2], y * rh);
    const feet = [0, 1].map((i) => { const F = p.st && p.st.feet[i], z = (i ? -1 : 1) * 0.062 * h; return F ? [F.x, z, F.h, F.tilt || 0] : [(i ? P.fL : P.fR) * h, z, 0, 0]; });

    // ---- legs, long and thin, rags wound round the shins, bare narrow feet ----
    feet.forEach((f, i) => { const s1 = i ? -1 : 1, far = V.c > 0.1 && s1 < 0, hp = add(hips, [0, s1 * 0.045 * h, 0]), tl = clamp(f[3], -0.5, 1), an = [f[0] - 0.02 * h * C0(tl), f[1], f[2] + 0.045 * h + Math.max(0, S0(tl)) * 0.05 * h], kn = joint3(hp, an, 0.226 * h, 0.206 * h, [1, s1 * 0.12, 0.1]);
      K.part('leg' + i, { far }); K.tube([[...hp, 0.048 * h], [...mix3(hp, kn, 0.55), 0.036 * h], [...kn, 0.033 * h]], SKIN, { mk: 1.5 }); K.egg(add(kn, [0.008 * h, 0, 0]), [0.034 * h, 0.034 * h, 0.038 * h], SKIN, { mk: 1 }); K.tube([[...kn, 0.03 * h], [...mix3(kn, an, 0.4), 0.032 * h], [...an, 0.02 * h]], WRAP, { mk: 0.8, pick: null });
      K.part('boot' + i, { kin: 'leg' + i, far }); const toe = [f[0] + 0.095 * h * C0(tl), f[1] + s1 * 0.012 * h, f[2] + 0.014 * h - Math.min(0, S0(tl)) * 0.06 * h]; K.tube([[...an, 0.024 * h], [...mix3(an, toe, 0.55), 0.023 * h], [...toe, 0.013 * h]], SKIN, { mk: 1 }); });

    // ---- the narrow trunk, its ribs, a long cloth from the hips ----
    const up3 = norm(sub(chest, hips)), fw3 = norm([ct * up3[2], st, -up3[0] * ct]);
    K.part('body', { kin: ['leg0', 'leg1'] }); K.tube([[...hips, 0.056 * h], [...add(hips, up3, 0.1 * h), 0.043 * h], [...add(hips, up3, 0.17 * h), 0.06 * h], [...chest, 0.075 * h]], SKIN, { mk: 2 });
    K.egg(add(chest, up3, -0.03 * h), [0.072 * h, 0.1 * h, 0.1 * h], SKIN, { ax: [perp(FWD(ct, st), up3), [-st, ct, 0], up3], mk: 2, look: (q0, q1, q2) => (q0 > 0.1 && Math.abs(q1) > 0.16 && q2 < 0.5 && mod(q2 * 2.6 + Math.abs(q1) * 0.7, 1) < 0.34 ? K.mi(SKD) : null) });
    const skY = 0.2 * h, wvS = (y, d) => (1 - y / hipY) * (mv ? -0.03 * h + S0(a * 2 - d) * 0.025 * h : idl * 0.012 * h * bs(d) + 0.03 * h * H.late(0.05).coil - 0.04 * h * H.late(0.05).hit), mid = (feet[0][0] + feet[1][0]) / 2, spr = Math.abs(feet[0][0] - feet[1][0]) / 2;
    K.part('skirt', { kin: [] }); K.robe({ y0: skY, y1: hipY + 0.035 * h, at: (y) => { const t = clamp((hipY + 0.03 * h - y) / (0.25 * h), 0, 1); return [mid * 0.55 * t + wvS(y, 1), hips[1], lerp(0.062, 0.088, t) * h, Math.max(lerp(0.064, 0.128, S1(t * 1.6)) * h, t * (spr * 0.7 + 0.075 * h))]; }, hem: (th) => Math.max(0, S0(th * 5 + 0.8)) * 0.045 * h + Math.abs(S0(th)) * 0.1 * h, folds: 7, deep: () => 0.7, ph: mv ? S0(a * 2) * 0.5 : idl * 0.4 * bs(0.8) }, WRAP, { look: (th, y) => (y > hipY + 0.005 * h ? K.mi(TRM) : null) });

    // ---- the mantle: from the shoulders to the shins behind, open before, its hem in tatters; what hangs follows late ----
    const wv = (y, d, m) => (1 - y / (0.8 * h)) * (mv ? (-0.07 * h + S0(a * 2 - d) * 0.03 * h) * m : (idl * 0.02 * h * bs(d) + 0.06 * h * H.late(0.02).coil - 0.09 * h * H.late(0.07).hit) * m), shY = chest[2] + 0.055 * h, y0 = 0.13 * h;
    const prof = (y) => { const t = clamp((shY - y) / (shY - y0), 0, 1), top = S1((y - shY + 0.035 * h) / (0.075 * h)); return [lerp(chest[0] - 0.018 * h, -0.045 * h, Math.pow(t, 0.8)) + wv(y, 1.4, 1.2) * Math.pow(t, 0.7), lerp(chest[1], hips[1] * 0.4, t) + idl * 0.012 * h * bs(2) * t, (lerp(0.142, 0.19, Math.pow(t, 0.8)) - 0.085 * top) * h, (lerp(0.092, 0.135, t) - 0.03 * top) * h]; };
    const open = (th, y) => { const t = clamp((shY + 0.03 * h - y) / (shY - y0), 0, 1), w = tw * (1 - t); return Math.abs(mod(th - w + PI, TAU) - PI) < lerp(0.42, 1.25, Math.pow(t, 0.6)); };
    const hem = (th) => { const f = C0(th); return (f > 0 ? 0.13 * f : 0) * h + Math.max(0, S0(th * 6 + 0.6)) * 0.085 * h + (S0(th * 13 + 2) > 0.5 ? 0.03 * h : 0); }, y1 = shY + 0.045 * h;
    K.part('cloak', { kin: [] }); K.robe({ y0, y1, at: prof, hem, open, folds: 9, deep: (y) => 0.85 * clamp(1.15 - y / shY, 0.18, 1), ph: mv ? S0(a * 2 - 1) * 0.6 : idl * 0.6 * bs(1.6) }, CLO, { look: (th, y, inn) => (inn ? K.mi(INN) : t2 && Math.abs(Math.abs(mod(th - tw * clamp((y - y0) / (shY - y0), 0, 1) + PI, TAU) - PI) - lerp(0.42, 1.25, Math.pow(clamp((shY + 0.03 * h - y) / (shY - y0), 0, 1), 0.6))) < 0.11 ? K.mi(TRM) : null) });
    const onM = (th, y, o = 0) => { const q = prof(y), w = th + tw * clamp((y - y0) / (shY - y0), 0, 1); return [[q[0] + C0(w) * (q[3] + o), q[1] + S0(w) * (q[2] + o), y], norm([C0(w) / q[3], S0(w) / q[2], 0.0])]; };

    // (a short cape of rags over the shoulders: the arms come out from under it)
    const cpY = shY - 0.105 * h, cape = (y) => { const t = clamp((y1 + 0.02 * h - y) / (0.17 * h), 0, 1), q = Math.sqrt(t); return [chest[0] - 0.012 * h + wv(y, 0.8, 0.5) * t, chest[1], lerp(0.055, 0.186, q) * h, lerp(0.055, 0.128, q) * h]; };
    K.part('cape', { kin: 'cloak' }); K.robe({ y0: cpY, y1: y1 + 0.02 * h, at: cape, hem: (th) => Math.max(0, S0(th * 7 + 1.4)) * 0.045 * h + (S0(th * 15) > 0.6 ? 0.02 * h : 0), open: (th, y) => Math.abs(mod(th - tw + PI, TAU) - PI) < 0.3, folds: 11, deep: () => 0.45, lean: 0.12, ph: idl * 0.3 * bs(1) }, CLO2, { look: (th, y, inn) => (inn ? K.mi(INN) : t2 && y > y1 - 0.004 * h ? K.mi(TRM) : null) });

    // ---- the faces it took ----
    const HUNG = [['skull', 0.98, 0.575, 1.05], ['goblin', -0.95, 0.6, 1], ['visor', 2.75, 0.56, 1.1]].concat(t2 ? [['orc', 1.72, 0.4, 1], ['elf', -2.3, 0.44, 0.95]] : [], t3 ? [['demon', -1.75, 0.35, 0.95]] : []);
    HUNG.forEach(([kind, th, y, z], i) => { const sw = mv ? 0.03 * S0(a * 2 - i) : idl * 0.03 * bs(i * 1.3 + 1), [q, N] = onM(th + sw, y * h, 0.02 * h), [q2] = onM(th, Math.min(shY, y * h + 0.14 * h), 0.004 * h); K.part('cord' + i, { kin: 'cloak' }); K.tube([[...q, 0.5], [...q2, 0.5]], K.mat(TRM.c, {}), { raw: 1, mk: 0 }); mask(K, 'token' + i, kind, q, add(N, UP, 0.12), 0.073 * z * h, 0.092 * z * h, { kin: 'cord' + i, roll: sw * 3 + (i % 2 ? 0.1 : -0.1) }); });

    // ---- arms that reach to the shins; the fingers ----
    const L1 = 0.255 * h, L2 = 0.275 * h, tipAt = {};
    const arm = (s1) => { const i = s1 > 0 ? 0 : 1, far = V.c > 0.1 && s1 < 0, S = out(0.0, s1 * 0.125, 0.035), q = i ? P.L : P.R, g = 1 + (i ? P.stL : P.st), fl = idl || (P === REST ? 1 : 0);
      let hn = P === REST ? add(chest, [q[0] * h + (mv ? -0.05 * h - s1 * H.sw * 0.075 * h : idl * 0.018 * h * S0(a + i * 2.2)), q[1] * h + idl * 0.012 * h * bs(i * 2), q[2] * h + (mv ? 0.02 * h : 0) + idl * 0.014 * h * S0(a * 2 + i * 2)]) : add(chest, [q[0] * h, q[1] * h, q[2] * h + shk]);
      if (p.hold && G.Hold) { const z0 = (k) => out(0, k * 0.125, 0.035), g0 = G.Hold.hands(p, { R: z0(1), L: z0(-1), arm: L1 + L2, H: h, S: 1, V, head: hd, hr: rh }) || {}, w = s1 > 0 ? g0.R : g0.L; if (w) hn = w; }
      const d = sub(hn, S), l = len(d), M = (L1 + L2) * g * 0.995; if (l > M) hn = add(S, d, M / l); const el = joint3(S, hn, L1 * g, L2 * g, [-0.7, s1 * 0.5, -0.25]), dir = norm(sub(hn, el));
      K.part('arm' + i, { far, kin: [] }); K.tube([[...S, 0.042 * h], [...mix3(S, el, 0.5), 0.03 * h], [...el, 0.026 * h]], SKIN, { mk: 1.2 }); K.egg(el, [0.03 * h, 0.03 * h, 0.03 * h], SKIN, { mk: 1 }); K.tube([[...el, 0.027 * h], [...mix3(el, hn, 0.35), 0.029 * h], [...hn, 0.019 * h]], SKIN, { mk: 1.2 });
      if (t2) { K.part('arm' + i + 'b', { kin: 'arm' + i, far }); K.tube([[...mix3(el, hn, 0.62), 0.034 * h], [...mix3(el, hn, 0.86), 0.03 * h]], t3 ? TRM : WRAP, { raw: 1, mk: 0 }); }
      // the palm, and four fingers of three joints
      const sd = (() => { const a0 = perp(Math.abs(dir[2]) > 0.8 ? [0.9, s1 * 0.45, 0] : [0, 1, 0.35 * s1], dir), w = cross([V.s, V.c, 0.2], dir), l = len(w); if (l < 0.25) return a0; const b0 = w.map((v) => v / l * (w[0] * a0[0] + w[1] * a0[1] + w[2] * a0[2] < 0 ? -1 : 1)); return perp(add(b0.map((v) => v * 0.7), a0, 0.3), dir); })() /* (the hand is held so that you see its fingers apart) */, pn = cross(dir, sd), dn = pn[2] > 0 || (Math.abs(dir[2]) > 0.8 && pn[0] > 0) ? pn.map((v) => -v) : pn, spd = i ? P.spL : P.sp, cl = i ? P.clL : P.cl, fist = p.throw && !i && s < 0.45 ? 1 : 0; K.part('hand' + i, { kin: 'arm' + i, far }); K.egg(add(hn, dir, 0.012 * h), [0.034 * h, 0.036 * h, 0.022 * h], SKIN, { ax: [dir, sd, pn], mk: 1 });
      const TP = [], LF = [0.062, 0.072, 0.064]; for (let j = 0; j < 3; j++) { const o = j - 1, w = P === REST ? 0.24 * S0(a * (mv ? 2 : 1) + j * 1.5 + i * 1.7) + 0.13 * S0(a * 2 + j * 2.3 + i) : 0.07 * S0(s * 50 + j * 2), c1 = fist ? 1.2 : cl * 0.5 + w * 0.6, len1 = LF[j] * h; let q0 = add(add(hn, dir, 0.03 * h), sd, o * 0.031 * h), v = norm(add(add(dir, sd, o * (0.22 + 0.34 * spd)), dn, c1 * 0.3)); const pts = [[...q0, 0.75]]; for (let m = 0; m < 3; m++) { q0 = add(q0, v, len1 * (m === 2 ? 0.8 : 1)); pts.push([...q0, [0.68, 0.6, 0.45][m]]); v = norm(add(add(v, dn, c1 * (m ? 1.1 : 0.8) + (m ? w * 0.4 : 0)), sd, -o * 0.1)); } K.part('hand' + i + 'f' + j, { kin: 'hand' + i, far }); K.tube(pts, SKIN, { raw: 1, mk: 0 }); TP.push(q0); }
      { const v = norm(add(add(dir, sd, -s1 * (0.8 + 0.4 * spd)), dn, 0.35)), q0 = add(hn, sd, -s1 * 0.024 * h); K.part('hand' + i + 't', { kin: 'hand' + i, far }); K.tube([[...q0, 0.75], [...add(q0, v, 0.045 * h), 0.65], [...add(add(q0, v, 0.07 * h), dir, 0.03 * h), 0.45]], SKIN, { raw: 1, mk: 0 }); }
      // clay runs down it and hangs in strings
      for (const [u, l0, ph] of [[0.3, 0.05, 0], [0.62, 0.036, 2]]) { const q0 = mix3(el, hn, u), l = (l0 + (idl ? 0.02 * (0.5 + 0.5 * bs(ph + i)) : 0)) * h; if (Math.abs(dir[2]) < 0.8) K.tube([[...add(q0, UP, -0.02 * h), 0.8], [...add(q0, UP, -0.02 * h - l), 0.45]], SKIN, { raw: 1, mk: 1 }); }
      tipAt[i] = TP; return { S, el, hn, far }; };
    const AR = arm(1), AL = arm(-1);

    // ---- T2: a collar of stiffened fingers stands round the nape ----
    const nk = add(chest, [0.012 * h, 0, 0.055 * h]), CB = wet(t3 ? '#e6dcc4' : '#c9baa0', '#ffffff'); if (t2) { const N = t3 ? 7 : 5, st0 = t3 ? 0.5 : 0.62, R = t3 ? 1.25 : 1; for (let j = 0; j < N; j++) { const o = j - (N - 1) / 2, th = PI + o * st0 + tw * 0.8, c = C0(th), z = S0(th), hi = (t3 ? 0.27 : 0.2) * h * (1 - 0.055 * o * o * (t3 ? 0.6 : 1)) + (idl ? 0.006 * h * bs(j * 0.7) : 0), at = (r0, y) => add(nk, [c * r0 * h * 0.8 * R, z * r0 * h * R, y]), dx = -(c * V.s + z * V.c); K.part('crest' + j, { kin: 'cape', far: dx > 0.5 }); K.tube([[...at(0.1, -0.02 * h), 0.022 * h], [...at(0.165, hi * 0.36), 0.021 * h], [...at(0.2, hi * 0.72), 0.016 * h], [...at(0.185, hi * 1.04), 0.45]], CB, { raw: 1, mk: 0.4 }); K.dot(at(0.165, hi * 0.36), t3 ? '#d8b45a' : '#8a7860', { b: 1.4 }); } }

    // ---- the head: smooth, and where the face should be a hollow ----
    K.part('neck', { kin: ['body', 'cloak'] }); K.tube([[...add(chest, up3, 0.03 * h), 0.045 * h], [...mix3(nk, hd, 0.5), 0.033 * h], [...hq(-0.25, 0, -0.6), 0.034 * h]], SKIN, { mk: 1.2 });
    const side = n === 'e', HOL = K.mat('#4a3a4c', FLAT0), HOD = K.mat('#2a1e30', FLAT0), RIM = K.mat('#8d7d80', FLAT0), ryH = 1.3;
    K.part('head', { kin: 'neck' }); const hol = (q0, q1, q2) => Math.hypot(q1 / 0.66, (q2 + 0.12) / 0.7);
    K.egg(hd, [rh * 0.98, rh * 0.94, rh * ryH], SKIN, { ax: AX, mk: 1.4, look: (q0, q1, q2) => { if (q0 <= 0.05) return null; const r = hol(q0, q1, q2); if (side) { if (q0 > 0.9 && q2 < 0.4 && q2 > -0.6) return -1; return q0 > 0.56 && q2 < 0.52 && q2 > -0.72 ? K.mi(q2 < -0.5 ? RIM : q2 > 0.1 ? HOD : HOL) : null; } if (r > 1) return null; if (r > 0.78 && q2 < -0.4) return K.mi(RIM); return K.mi(q2 > 0.06 - 0.25 * Math.abs(q1) ? HOD : HOL); } });
    { const W0 = (x, d, y) => [hd[0] + (V.c * x + V.s * d) * rh, hd[1] + (-V.s * x + V.c * d) * rh, hd[2] + y * rh]; K.dot(W0(-0.4, 0.45, 0.92), '#ffffff', { w: 2, h: 1, b: 1 }); K.dot(W0(-0.62, 0.45, 0.66), '#ffffff', { b: 1 }); } // (wet: the light stands on it)
    // features of others drift over it: a brow and eyes, a mouth, gone again. Three of them in a loop
    if (!V.back) { const t = idl ? (H.i || 0) / (p.in || 24) : mv ? mod(a / TAU, 1) : BL.hit > 0.3 ? 0.17 : 0.04, W = [[0.03, 0.3, 0], [0.37, 0.62, 1], [0.7, 0.95, 2]], w = p.card ? W[0] : W.find((q) => t >= q[0] && t < q[1]); if (w) { const u = p.card ? 0.5 : (t - w[0]) / (w[1] - w[0]), on = p.card ? 1 : S0(PI * u), dr = p.card ? 0 : (u - 0.5) * 0.3 * (w[2] % 2 ? -1 : 1), c1 = on > 0.62 ? '#fff8ee' : on > 0.3 ? '#bcaeb4' : '#7a6a78', c2 = on > 0.62 ? '#d8c8c8' : on > 0.3 ? '#94848e' : '#655568', z = side ? [0.42] : [0.34, -0.34], k = w[2], f0 = side ? 0.62 : 0.86, F = (b, c, col, o) => K.dot(hq(f0 - Math.abs(c) * 0.25, b + (side ? 0 : dr), c), col, Object.assign({ b: 1.2 }, o));
        for (const b of z) { if (k === 0) F(b, 0.12, c1); else if (k === 1) { F(b, 0.16, c1, { w: side ? 1 : 1, h: 2 }); } else { F(b, 0.05, c1); F(b * 1.35, 0.3, c2); } }
        if (k === 0) F(side ? 0.3 : 0, -0.42, c2, { w: side ? 1 : 3 }); else if (k === 1) F(side ? 0.3 : 0, -0.4, c2, { w: 1, h: 2 }); else F(side ? 0.3 : 0, -0.46, c2, { w: 2 }); } }

    // ---- T3: the crown of small faces, and the reed-thin arms with the white mask ----
    if (t3) { const N = 6, GO = K.mat('#d8b45a', {}), kinds = ['pale', 'small', 'small', 'pale', 'small', 'small'], cols = ['#f2ece4', '#e0b850', '#e8e0d0', '#e0b850', '#e8e0d0', '#e0b850']; K.part('crownb', { kin: 'head' }); const ring = []; for (let j = 0; j <= 12; j++) { const t = j / 12 * TAU; ring.push([...hq(C0(t) * 0.95 - 0.08, S0(t) * 0.94, 0.84), 0.9]); } K.tube(ring, GO, { raw: 1, mk: 0 });
      for (let j = 0; j < N; j++) { const t = j / N * TAU + (V.back ? PI : 0), big = j === 0 ? 1.3 : 1, c = C0(t), z = S0(t), b = hq(c * 1.18 - 0.08, z * 1.24, 0.84 + 0.74 * big), N3 = norm(add(add(AX[0].map((v) => v * c), AX[1], z), AX[2], 0.12)); mask(K, 'crown' + j, kinds[j], b, N3, 0.5 * rh * big, 0.74 * rh * big, { kin: 'crownb', c: cols[j], z: 0 }); }
      const lift = p.card ? 0.3 : p.k != null || p.aoe ? 1 - P.mk : mv ? 0.35 : 0.5 + 0.5 * C0(a), MP = add(hq(1.75, 0.05, lerp(-2.3, -0.05, lift)), [lerp(0.02, 0.03, lift) * h, 0, 0]), MN = norm([1, 0.0, lerp(0.35, 0.02, lift)]), back = V.back;
      for (const s1 of sg) { const S = out(0.045, s1 * 0.055, -0.045), hn = add(MP, [-0.01 * h, s1 * 0.052 * h, -0.035 * h]), el = joint3(S, hn, 0.13 * h, 0.14 * h, [0.1, s1 * 0.6, -0.9]); K.part('reed' + s1, { kin: 'body', far: V.c > 0.1 && s1 < 0 }); K.tube([[...S, 0.024 * h], [...el, 0.017 * h], [...hn, 0.014 * h]], SKIN, { raw: 1, mk: 0.6 }); for (const m of [-1, 0, 1]) K.tube([[...hn, 0.65], [...add(hn, [0.01 * h, s1 * (0.004 - Math.abs(m) * 0.004) * h, 0.028 * h + m * 0.014 * h]), 0.42]], SKIN, { raw: 1, mk: 0.4 }); }
      mask(K, 'white', 'pale', MP, MN, 0.07 * h, 0.092 * h, { back: '#8a7a78' }); }

    const f = K.done(); if (!f) return null; const J = (v) => { const w = K.at(v); return [w[0], w[1]]; }, fc = K.pt(hd);
    f.h = 0.985 * h; f.face = { x: fc[0], y: fc[1], r: 0.15 * h }; f.cast = J(AR.hn);
    if (p.hold) f.grip = { R: [...K.at(AR.hn).slice(0, 3)], L: [...K.at(AL.hn).slice(0, 3)], r: 3, w: 3 };
    const hit = p.k != null && !p.aoe && !p.throw && s > 0.44 && s < 0.68 && !(OWN[p.var] || 0).soft; if (hit) { const i = p.var === 'low' || (OWN[p.var] || 0).hand === 'L' ? 1 : 0, A1 = i ? AL : AR; f.rake = { tips: tipAt[i].map(J), root: J(A1.hn) }; }
    f.joints = { neck: J(nk), pelvis: J(hips), head: J(hd), hr: 0.11 * h, hb: t2 ? 0.13 * h : 0, tw: 0.13 * h, aw: 0.032 * h, lw: 0.04 * h, shF: J(AR.S), elF: J(AR.el), haF: J(AR.hn), shB: J(AL.S), elB: J(AL.el), haB: J(AL.hn) };
    feet.forEach((q, i) => { const s1 = i ? 'B' : 'F', hp = add(hips, [0, (i ? -1 : 1) * 0.045 * h, 0]), an = [q[0], q[1], q[2] + 0.04 * h]; f.joints['hip' + s1] = J(hp); f.joints['kn' + s1] = J(joint3(hp, an, 0.226 * h, 0.206 * h, [1, 0, 0.1])); f.joints['ft' + s1] = J(an); });
    return f; };
  const FWD = (c, s) => [c, s, 0];

  const first = {}; A.register('facetaker', (pose, T) => { const h = HIGH[T - 1]; if (G.Gait) G.Gait.two(pose, { k: 1, A: 0.2 * h, up: 0.05 * h, leg: 0.45 * h, cad: 0.86, bob: 0.02 * h, n: 0, f: 0, L: 0.13 * h, fc: 0.035 * h, z: 0.062 * h, kind: 'bare' });
    const f = first[T] || (first[T] = E.frame('facetaker', T, 'e', { idle: 1, ii: 0, in: 24 }) || { c: A.canvas(2, 2)[0], ax: 1, ay: 1, h, face: { x: 1, y: 1, r: 1 } }); return Object.assign({}, f); }, { throwPose: true, portrait: (T) => { const f = E.frame('facetaker', T, 'se', { idle: 1, ii: 0, in: 24, card: 1 }); return f && Object.assign({}, f, { face: Object.assign({}, f.face) }); } });
  E.reg('facetaker', paint, { live: { idle: 24, loop: 4, atk: 13 } });
})();
