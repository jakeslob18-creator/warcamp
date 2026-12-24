// ===== WARCAMP — the hideout of the FOURFIST (kit and how a painter works: js/lairs.js) =====
// Between two broken pillars of an old mountain temple stands its throne, piled of raw boulders with two pairs of arm rests; the villagers
// below leave it a little fruit. It has heaved a few more boulders into a low ring before it.
(() => {
  const K0 = G.Lairs && G.Lairs.kit; if (!K0) return;
  const { WALL, LOOSE, RGB, mixc, mat, at, hsh, vn, rng, clamp, surf, lay } = K0, S0 = Math.sin, C0 = Math.cos;
  const LT = [-0.58, -0.81]; // toward the light

  // ---------------------------------------------------------------- what the kit has not
  // fitted stone: many-sided blocks ground to fit one another without mortar, each a little pillowed. whole stones: in(x, y) asks for a block's middle
  function fitted(S, o) {
    const { seed = 1, sx = 17, sy = 12, mats, light } = o, [X0, Y0, X1, Y1] = o.box, nx = Math.ceil((X1 - X0) / sx) + 4, ny = Math.ceil((Y1 - Y0) / sy) + 4, P = [], R = rng(seed * 13 + 5);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let r = R(), m = mats[0][0]; for (const [M, s] of mats) { if (r < s) { m = M; break; } r -= s; } const x = X0 + (i - 1.5 + (j & 1) * 0.5 + (R() - 0.5) * 0.62) * sx, y = Y0 + (j - 1.5 + (R() - 0.5) * 0.5) * sy; P.push({ x, y, m, j: (R() - 0.5) * 1.5, in: !o.in || o.in(x, y) }); }
    const N = new Float64Array(24), I = new Int32Array(24);
    for (let y = Math.max(0, Y0); y < Math.min(S.h, Y1); y++) for (let x = Math.max(0, X0); x < Math.min(S.w, X1); x++) {
      if (o.clip && !o.clip(x, y)) continue; const j0 = Math.round((y - Y0) / sy + 1.5); let a = null, ai = -1, da = 1e9, n = 0;
      for (let j = Math.max(0, j0 - 1); j <= Math.min(ny - 1, j0 + 1); j++) for (let i0 = Math.round((x - X0) / sx + 1.5 - (j & 1) * 0.5), i = Math.max(0, i0 - 1); i <= Math.min(nx - 1, i0 + 1); i++) { const q = P[j * nx + i], dx = x - q.x, dy = (y - q.y) * 1.25, d = dx * dx + dy * dy; I[n] = j * nx + i; N[n++] = d; if (d < da) { da = d; a = q; ai = j * nx + i; } }
      if (!a || !a.in) continue; let e = 1e9, nxx = 0, nyy = 0; for (let k = 0; k < n; k++) { if (I[k] === ai) continue; const b = P[I[k]], ex = b.x - a.x, ey = (b.y - a.y) * 1.25, l = Math.sqrt(ex * ex + ey * ey), t = (N[k] - da) / (2 * l); if (t < e) { e = t; nxx = ex / l; nyy = ey / l; } }
      let v = 4 + a.j + (vn(x / 14, y / 11, seed + 3) - 0.5) * 2; const f = nxx * LT[0] + nyy * LT[1], g = hsh(x, y, seed);
      if (e < 0.62) v -= 3.2; else if (e < 1.7) v += f > 0.1 ? 1.7 : f < -0.35 ? -1.3 : 0.2; else if (e < 2.8) v += f > 0.3 ? 0.6 : f < -0.3 ? -0.6 : 0; v += g < 0.06 ? -1 : g > 0.95 ? 0.8 : 0;
      if (light) v += light(x, y); S.put(x, y, at(a.m, v), o.k || WALL); }
  }
  // the print of one great fist: cracks running out, a pale ring where the stone burst off, a round pit, and deep in it four fingers and the thumb across under them. tilt: how the fist was turned
  function fist(S, cx, cy, s, M, o = {}) {
    const sd = o.seed || 1, F = o.flip ? -1 : 1, w = s, h = s * 0.92, kw = w / 4, PALE = mixc(M[7], [255, 248, 226], 0.3), r = Math.ceil(s) + 2, tl = o.tilt === undefined ? 0.34 * F : o.tilt, ct = C0(tl), st = S0(tl), top = [0.14, 0, 0.02, 0.18], len = [0.5, 0.6, 0.58, 0.46], nC = o.cracks === undefined ? 6 : o.cracks;
    const print = (x, y) => { const a = x + 0.5 - cx, b = y + 0.5 - cy, X = (a * ct + b * st) * F + w / 2, Y = -a * st + b * ct + h / 2, ty = (Y - h * 0.84) / (h * 0.14), tx = (X - w * 0.33) / (w * 0.4); if (tx * tx * tx * tx + ty * ty < 1) return 9; if (X < 0 || X >= w) return 0; const i = Math.min(3, Math.floor(X / kw)), c = (X - (i + 0.5) * kw) / (kw / 2 - 0.35), d = (Y - (top[i] + len[i] / 2) * h) / (len[i] * h / 2); return c * c + Math.pow(Math.abs(d), 3.2) < 1 ? i + 1 : 0; };
    const rad = (x, y, k, n) => { const X = x + 0.5 - cx, Y = (y + 0.5 - cy) * 1.05, a = Math.atan2(Y, X); return Math.hypot(X, Y) < s * (k + (vn(a * 2.4 + 9, sd + 2, sd) - 0.5) * n + (hsh(Math.floor((a + 3.2) * 3), 2, sd) - 0.5) * n); }, X0 = Math.floor(cx) - r - 1, Y0 = Math.floor(cy) - r - 1, n = r * 2 + 5, Z = new Uint8Array(n * n); // (which pixels lie in the ring: 1, in the pit too: 3)
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = X0 + i, y = Y0 + j; if (S.is(x, y) && rad(x, y, 0.81, 0.22)) Z[j * n + i] = rad(x, y, 0.68, 0.06) ? 3 : 1; } const pit = (x, y) => Z[(y - Y0) * n + x - X0] & 2, ring = (x, y) => Z[(y - Y0) * n + x - X0] & 1;
    for (let i = 0; i < nC; i++) { const a = (i + hsh(i, 1, sd) * 0.7) / nC * 6.283; K0.crack(S, cx + C0(a) * s * 0.7, cy + S0(a) * s * 0.64, s * (0.55 + hsh(i, 2, sd) * 0.9) * (o.reach || 1), { a, seed: sd * 7 + i }); }
    for (let y = Math.floor(cy) - r; y <= cy + r; y++) for (let x = Math.floor(cx) - r; x <= cx + r; x++) { const k = S.is(x, y); if (!k) continue; const g = hsh(x >> 1, y >> 1, sd);
      if (pit(x, y)) { const q = print(x, y), Y = (y + 0.5 - cy) / s; let v = 2.7 + ((x + 0.5 - cx) / s * 0.58 + Y * 0.81) * 3.4 + (g - 0.5) * 0.7; if (!pit(x - 1, y) || !pit(x, y - 1)) v = 0; else if (!pit(x, y - 2)) v = 0.9; else if (!pit(x + 1, y) || !pit(x, y + 1)) v = 6;
        if (q) v = print(x, y - 1) !== q || print(x - 1, y) !== q ? -1 : print(x, y + 1) !== q ? 2.4 : 0.7 + Y * 1.2; else if (print(x, y - 1) || print(x - 1, y)) v += 2; else if (print(x + 1, y)) v += 0.6; S.put(x, y, at(M, v), k); }
      else if (ring(x, y)) { let v = 6 + (g - 0.5) * 2; if (!ring(x - 1, y) || !ring(x, y - 1)) v = 2; else if (pit(x - 1, y) || pit(x, y - 1)) v = 8; S.put(x, y, v > 5 ? mixc(at(M, v), PALE, 0.4) : at(M, v), k); }
      else if (ring(x + 1, y + 1)) S.tone(x, y, 0.2); }
  }
  // a pillar of stacked drums, fluted; brk: snapped off (its broken top shows), cap / base: how much wider its head and foot are
  function pillar(S, o) {
    const { cx, r, y0, y1, mat: M, seed = 1, brk = 0, base = 0, cap = 0, dh = 13, paint } = o, bw = (x) => { const n = clamp((x + 0.5 - cx) / r, -1, 1); return Math.sqrt(1 - n * n) * r * 0.17; };
    for (let y = Math.floor(y0 - 3); y <= y1 + 3; y++) for (let x = Math.floor(cx - r - 4); x <= cx + r + 4; x++) { let rr = r; const Y = y - bw(x), low = y1 - 3 - Y; let ring = 0;
      if (base && low < 7) { rr = r + (low < 3.4 ? base : base * 0.55); ring = low < 0 ? 1 : low < 3.4 ? 2 : low < 4.4 ? 3 : 1; } if (cap && Y - y0 < 9) { const u = (Y - y0) / 9; rr = r + cap * (u < 0.42 ? 1 : 1 - (u - 0.42) * 1.6); ring = u < 0.12 ? 2 : u < 0.36 ? 1 : u < 0.46 ? 3 : 1; }
      const n = (x + 0.5 - cx) / rr; if (n <= -1 || n >= 1 || Y > y1 - 2 || Y < y0) continue; const jag = brk ? y0 + brk * (vn(x / 5, 2, seed) * 1.2 + hsh(x >> 1, 4, seed) * 0.15) : y0; if (Y < jag) continue;
      const a = Math.asin(n), u = (a + 1.571) * 2.35 / 0.785, fl = u - Math.floor(u), dn = Math.floor((y1 - Y) / dh), dj = (y1 - Y) - dn * dh; let v = 4.1 + (-n * 0.62 + Math.sqrt(1 - n * n) * 0.5 - 0.36) * 4.8 + (n > 0.88 ? 1.1 : 0) + (hsh(dn, 1, seed) - 0.5) * 1.1, m = M;
      if (!ring) { v += fl < 0.24 ? -1.5 : fl < 0.5 ? 0.9 : 0; if (dj < 1) v -= 2.4; else if (dj > dh - 1.4) v += 1.1; if (paint) { const q = paint(y1 - Y, a); if (q) { m = q; v += 0.2; } } } else v += ring === 3 ? -2 : ring === 2 ? 1 : 0;
      v += 0.4; if (brk && Y < jag + 1.6) v += 2.2; const g = hsh(x, y, seed); v += (vn(x / 5, y / 7, seed + 2) - 0.5) * 1.7 + (g < 0.07 ? -1 : g > 0.95 ? 0.8 : 0); S.put(x, y, at(m, v), o.k || WALL); }
    if (brk) for (let x = Math.floor(cx - r); x < cx + r; x++) for (let y = Math.floor(y0 - 3); y < y1; y++) if (S.is(x, y)) { const d = bw(x) * 1.8 * (1 - 0.3 * hsh(x >> 1, 9, seed)); for (let t = 1; t <= d; t++) S.put(x, y - t, at(M, 6.4 - t * 0.35 + (hsh(x >> 1, t, seed) - 0.5) * 2.4 - (x > cx + r * 0.4 ? 1 : 0)), S.is(x, y)); break; } // its broken face, seen a little from above
  }
  // a drum of a pillar lying on its side, one end toward us: (x, y) the middle of that end, its axis runs off at angle a
  function drum(S, x, y, r, len, a, M, seed = 1, land) {
    const c = C0(a), s = S0(a), pad = Math.ceil(len + r * 2) + 4; S.on(x - pad, y - pad, pad * 2, pad * 2, (q) => { for (let j = 0; j < pad * 2; j++) for (let i = 0; i < pad * 2; i++) { const X = i - pad + 0.5, Y = j - pad + 0.5, u = X * c + Y * s, v = -X * s + Y * c, k = 1 - (v / r) * (v / r); if (k <= 0) continue; const ex = Math.sqrt(k) * r * 0.55, end = u > -ex && u < ex; if (u < -ex || u > len + ex * (0.6 + hsh(Math.floor(v / 2), 1, seed) * 0.5)) continue; let t; const g = hsh(i, j, seed);
      if (end) { const d = Math.hypot(u / 0.55, v) / r; t = 5.4 + (d > 0.86 ? 1.3 : d > 0.74 ? -1.4 : d < 0.2 ? -4 : d < 0.32 ? 0.9 : 0) - v / r * 0.7 + (u > ex - 1.3 ? -3.4 : 0) + (vn(i / 3, j / 3, seed) - 0.5) * 2; } else { const an = Math.asin(clamp(v / r, -1, 1)), f = (an + 1.571) * 2.55 % 1; t = 4.1 - v / r * 2.4 + (f < 0.3 ? -1.9 : f < 0.58 ? 1 : 0) + (u > len - 1 ? 1 : 0); }
      q.put(i, j, at(M, t + (g < 0.07 ? -1 : g > 0.95 ? 0.8 : 0)), LOOSE); } if (land) K0.landTops(q, land, { seed: seed + 3 }); }, { cast: 3 }); }
  // a raw boulder: a many-cornered lump in broad flat faces, each lit by the way it looks
  function boulder(S, cx, cy, rx, ry, M, seed, o = {}) {
    const R = rng(seed * 91 + 7), n = 7 + (seed % 3), pts = [], F = []; for (let i = 0; i < n; i++) { const a = (i + R() * 0.7) / n * 6.283, k = (0.9 + R() * 0.14) / Math.pow(Math.pow(Math.abs(C0(a)), 3) + Math.pow(Math.abs(S0(a)), 3), 0.3333); pts.push([cx + C0(a) * rx * k, cy + S0(a) * ry * k * (S0(a) > 0 ? 0.94 : 1)]); }
    const nf = o.faces || 7; for (let i = 0; i < nf; i++) { const a = i / nf * 6.283 + R() * 0.7, d = i === 0 ? 0.1 : 0.42 + R() * 0.38, X = C0(a) * d, Y = S0(a) * d; F.push([cx + X * rx, cy + Y * ry, 3.9 + (X * LT[0] + Y * LT[1]) * 5 + (R() - 0.5) * 1.6]); }
    const ox = Math.floor(cx - rx * 1.3 - 2), oy = Math.floor(cy - ry * 1.3 - 2); S.on(ox, oy, Math.ceil(rx * 2.6 + 5), Math.ceil(ry * 2.6 + 5), (q) => { q.poly(pts.map(([x, y]) => [x - ox, y - oy]), (X, y) => { const x = X + ox, Y = y + oy, wx = x + (vn(x / 4, Y / 4, seed) - 0.5) * 3, wy = Y + (vn(x / 4 + 30, Y / 4, seed) - 0.5) * 3; let a = 0, da = 1e9, b = 0, db = 1e9; for (let i = 0; i < nf; i++) { const d = Math.pow((wx - F[i][0]) / rx, 2) + Math.pow((wy - F[i][1]) / ry, 2); if (d < da) { db = da; b = a; da = d; a = i; } else if (d < db) { db = d; b = i; } }
      const g = hsh(x, Y, seed); let v = F[a][2] + (g < 0.08 ? -1 : g > 0.94 ? 0.9 : 0) + (vn(x / 3, Y / 2.2, seed + 4) - 0.5) * 1.1; if (Math.sqrt(db) - Math.sqrt(da) < 0.09) v += F[a][2] > F[b][2] ? 1.1 : -0.9; if (o.light) v += o.light(x, Y); return at(M, v); }, o.k || LOOSE); q.rim(0.26, 0.3); if (o.land) K0.landTops(q, o.land, { seed: seed + 3 }); }, { cast: o.cast === undefined ? 3 : o.cast });
  }
  // ---------------------------------------------------------------- what grows on it: by land green, frosted, or parched
  const LEAF = { green: ['#0f2412', '#1f4a1c', '#33752a', '#58a03a', '#95cc58'], frost: ['#10262a', '#1f4642', '#3a6e5e', '#8ab4ac', '#eef8fc'], dry: ['#1e120c', '#43280f', '#6e4a1c', '#9c7430', '#cfa750'] }; for (const k in LEAF) LEAF[k] = LEAF[k].map(RGB);
  const leafOf = (ST) => LEAF[ST === 'snow' || ST === 'ice' ? 'frost' : ST === 'lush' || ST === 'cobble' || ST === 'styx' ? 'green' : 'dry'];
  const LV = [['.43', '432', '.21'], ['34.', '243', '12.'], ['.4.', '343', '121'], ['43', '32'], ['44.', '332', '.21']];
  const leaf = (S, x, y, C, i, dk = 0) => { const L = LV[i % 5]; for (let b = 0; b < L.length; b++) for (let a = 0; a < L[b].length; a++) { const c = L[b][a]; if (c !== '.') S.put(x + a - 1, y + b - 1, C[clamp(+c - dk, 0, 4)], S.is(Math.round(x + a - 1), Math.round(y + b - 1)) || LOOSE); } };
  // a hanging vine: from (x, y) down `len`, swaying; its leaves throw a shadow on what is behind
  function vine(S, x, y, len, C, seed, o = {}) { const R = rng(seed * 17 + 3), P = [], b = o.bend || 0; for (let t = 0; t < len; t++) P.push([x + S0(t / 9 + seed) * 1.6 + b * t, y + t]); for (const [a, c] of P) for (let k = 0; k < 2; k++) if (S.is(Math.round(a) + 2 + k, Math.round(c) + 2) === WALL) S.tone(Math.round(a) + 2 + k, Math.round(c) + 2, -0.3); for (const [a, c] of P) S.put(a, c, C[1], S.is(Math.round(a), Math.round(c)) || LOOSE);
    for (let t = 1; t < len; t += 2 + R() * 2.4) { const u = t / len, [a, c] = P[t | 0], s = (t | 0) % 2 ? 1 : -1; leaf(S, Math.round(a + s * (1.4 - u * 0.5)), Math.round(c), C, u > 0.8 ? 3 : (R() * 5) | 0, R() < 0.25 ? 1 : 0); if (o.fl && R() < o.fl) { const X = Math.round(a - s), Y = Math.round(c), F = o.flc; S.put(X, Y, F[0], LOOSE); S.put(X + 1, Y, F[1], LOOSE); S.put(X, Y + 1, F[1], LOOSE); S.put(X + 1, Y + 1, F[2], LOOSE); } } }
  // a mat of leaves over an edge
  function mat0(S, x, y, rx, ry, C, seed) { const R = rng(seed * 29 + 1), L = []; for (let i = 0; i < rx * ry * 0.55; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * (0.8 + vn(a * 2, 1, seed) * 0.4); L.push([x + C0(a) * d * rx, y + S0(a) * d * ry]); } L.sort((a, b) => a[1] - b[1]); for (const [a, b] of L) { const X = Math.round(a), Y = Math.round(b); if (S.is(X + 2, Y + 3)) S.tone(X + 2, Y + 3, -0.4); } for (const [a, b] of L) leaf(S, Math.round(a), Math.round(b), C, (R() * 5) | 0, (a - x) / rx + (b - y) / ry > 0.5 ? 1 : 0); }

  // ---------------------------------------------------------------- the offerings: small pictures
  const Q = { k: '#1a0e10', y: '#c88a1a', Y: '#f6cf3e', W: '#fff0a0', o: '#a85a14', n: '#6a3a1c', m: '#3c2014', p: '#a8683a', P: '#d69a5c', r: '#8a1420', R: '#d8303a', q: '#ff8a7c', a: '#b8480f', A: '#f08020', B: '#ffbe58', g: '#1c4a20', G: '#3f8a34', H: '#8cc850', w: '#f2ead0', u: '#3a1a50', U: '#7a3a94', V: '#c08ad8', j: '#1d5a52', J: '#3f9a86', K: '#8ad4bc', t: '#7a3018', T: '#b8552c', S: '#e08a52', c: '#d8c8a4', C: '#fffaea', d: '#8a7a68', e: '#ff3a2a', f: '#93a0b2', F: '#4c5468' }; for (const k in Q) Q[k] = RGB(Q[k]);
  const PIC = {
    banana: ['.......nm.', '....yYYnYy', '..yYWYyYYo', '.YWYyoYWyo', 'YWyoYWYoyo', 'Yyo.Yyo.yo', 'yo..yo..o.', 'm...m.....'],
    pine: ['.g..G..H.', '..gGHgG..', '.GgGGHgG.', '...gGg...', '..yBYAo..', '.YByYAyo.', '.yYAyYoa.', '.YAyYAyo.', '.yYoyAoa.', '..yoAoa..'],
    melon: ['...HHGG...', '.HGHGGgGG.', 'HGGHGgGGgG', 'HGHGGgGGgg', 'GGHGgGGgGg', 'GgHGgGgGgg', '.gGgGggGg.', '...gggg...'],
    apple: ['..n..', '.qRR.', 'qRRRr', 'RRRrr', '.Rrr.'],
    orange: ['.BAA.', 'BBAAa', 'BAAAa', 'AAAaa', '.aaa.'],
    basket: ['.qR.BA.YYy..HG..', 'RRRBAAaWYyoHGGg.', 'SPPSPPSPPSPPSPPn', 'nmnnmnnmnnmnnmnm', '.PpPnPpPnPpPnPm.', '.pnPpPnPpPnPpnm.', '.PpnnPpnnPpnnpm.', '..nPpnnPpnnPpm..', '..PpPnPpPnPpnm..', '...mmmmmmmmmm...'],
  };
  const pic = (S, n, x, y, o = {}) => { const m = PIC[n]; let w = 0; for (const r of m) w = Math.max(w, r.length); const pal = o.dim ? Object.fromEntries(Object.entries(Q).map(([k, c]) => [k, mixc(c, [20, 12, 26], o.dim)])) : Q; S.on(Math.round(x - w / 2) - 1, Math.round(y) - m.length, w + 2, m.length + 2, (q) => q.map(m, 1, 1, pal, o.flip, LOOSE), { cast: o.cast === undefined ? 2 : o.cast, line: o.line || [30, 14, 14] }); };
  // its stones: the temple's pale ones, the court wall's grey ones, jade, faded red, raw mountain rock
  let TN = null; const tints = () => { if (TN) return TN; const o = { dk: '#1b1730', lt: '#fff4d2' }, A = mat('#b0a282', o), B = mat('#9e967e', o), D = mat('#c2ae84', o), E = mat('#8a867c', o); return (TN = { A, B, D, E, W1: mat('#85827c', o), W2: mat('#74727a', o), J: mat('#4a9a86', { dk: '#0e2430', lt: '#dcfff0' }), J2: mat('#3aa88e', { dk: '#0e2430', lt: '#dcfff0' }), V: mat('#a4523e', o), ROCK: mat('#667690', { dk: '#110f20', lt: '#e4eef6' }), ROC2: mat('#737088', { dk: '#14101e', lt: '#ece6ee' }), mats: [[A, 0.5], [B, 0.26], [D, 0.14], [E, 0.1]] }); };

  G.Lairs.register('fourarm', {
    calm: { flat: 0.58, sat: 0.78, land: 0.17 },
    spr(K) {
      const { H, CW, STYLE, by } = K, S = surf(CW, H), C = leafOf(STYLE), { A, B, D, E, ROCK, ROC2 } = tints(), L = { land: STYLE }, cx = 106;
      // ---- what is left of the temple's back wall, the prints of its fists in it
      const w = surf(CW, H), top = (x) => by - 46 + Math.max(0, 78 - x) * 1.2 + (x > 132 ? 8 : 0) + (vn(x / 9, 1, 5) - 0.5) * 6; fitted(w, { box: [56, by - 60, CW, by + 3], in: (x, y) => y > top(x) - 3, mats: [[B, 0.6], [E, 0.4]], seed: 7, sx: 21, sy: 13, light: (x) => -0.7 - (x > 140 ? 0.4 : 0) });
      fist(w, 139, by - 24, 10, B, { seed: 31, cracks: 3, reach: 0.6 }); K.landTops(w, STYLE); lay(S, w, { cast: 3 });
      // ---- two pillars, both snapped
      const pl = surf(CW, H); pillar(pl, { cx: 65, r: 8, y0: by - 57, y1: by + 4, mat: A, seed: 3, base: 3, brk: 7 }); pillar(pl, { cx: 150, r: 8, y0: by - 33, y1: by + 4, mat: A, seed: 6, base: 3, brk: 7 }); K.landTops(pl, STYLE); lay(S, pl, { cast: 4 });
      // ---- the throne: its back, two pairs of arms, the seat
      boulder(S, cx, by - 33, 15, 19, ROC2, 9, Object.assign({ faces: 5 }, L)); boulder(S, 87, by - 24, 8, 7, ROCK, 4, L); boulder(S, 125, by - 25, 8, 7, ROC2, 5, L);
      boulder(S, cx, by - 7, 15, 9, ROCK, 7, { faces: 5 }); S.on(cx - 16, by - 20, 32, 10, (q) => q.ell(16, 5, 14, 3.8, (x, y) => at(ROCK, 6 - (y > 5 ? 0.9 : 0) - (x > 23 ? 0.6 : 0)), LOOSE)); boulder(S, 83, by - 8, 11, 10, ROC2, 2, L); boulder(S, 129, by - 8, 11, 10, ROCK, 8, L);
      // ---- a little green, a little fruit
      mat0(S, 66, by - 52, 6, 3, C, 3); vine(S, 60, by - 50, 20, C, 5); mat0(S, 146, by - 41, 6, 3, C, 7); vine(S, 144, by - 39, 14, C, 6);
      pic(S, 'basket', 101, by + 9); pic(S, 'melon', 119, by + 10); pic(S, 'orange', 112, by + 12); K.landFoot(S, STYLE, { x0: 54, x1: 146, y: () => by + 9, n: 4, seed: 5 }); return S;
    },
    // the border: boulders it has heaved into a low ring, the stump of a pillar at each side of the way out
    yard(K) {
      const { YW, STYLE, by } = K, S = surf(YW, K.H), { A, ROCK, ROC2 } = tints(), c = (K.data.c = K.court(K)), R = rng(12), P = [], stump = (p, h, sd) => [p.y + 2, () => S.on(p.x - 12, p.y + 2 - h - 8, 24, h + 14, (q) => { pillar(q, { cx: 12, r: 6.5, y0: 8, y1: h + 9, mat: A, seed: sd, brk: 2, dh: 7 }); K.landTops(q, STYLE, { seed: sd }); }, { cast: 2 })];
      for (const run of [c.far, c.near]) for (let i = run === c.near ? 26 : 4, n = 0; i < run.length - (run === c.far ? 18 : 0); n++) { const rx = 6 + R() * 3, ry = rx * 0.68, q = run[i]; P.push([q.y + 2, () => boulder(S, q.x, q.y + 2 - ry, rx, ry, n % 2 ? ROCK : ROC2, 2 + n * 3, { land: STYLE, faces: 5, cast: 2 })]); i += Math.round(rx * 3.9); }
      P.push(stump(c.A, 12, 5), stump(c.B, 11, 8)); P.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
      S.each((x, y) => { S.m[y * YW + x] = LOOSE; }); for (const run of [c.far, c.near]) for (const q of run) for (let t = -5; t < 2; t++) for (let i = -4; i <= 4; i++) { const x = Math.round(q.x) + i, y = Math.round(q.y) + t; if (S.is(x, y)) S.m[y * YW + x] = WALL; } // (only where a stone stands does it stop a body)
      K.landFoot(S, STYLE, { x0: 68, x1: 180, y: (x) => c.foot(x) + 4, n: 5, seed: 9 }); return S;
    },
    back(K) { const c = K.data.c, F = mat('#8e8876', { dk: '#2e2834', lt: '#ece2cc', kd: 0.7, kl: 0.4 }); return K.ground(K, (P, x0, g) => { K.floor(K, g, c, (x, y) => at(F, 3.4 + (vn(x / 10, y / 3, 8) - 0.5) * 1.8 + (hsh(x, y, 6) < 0.05 ? 0.9 : 0))); K.footShade(g, c.near, K.YX0 - x0); }); },
  });
})();
