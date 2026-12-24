// ===== WARCAMP — the hideout of the FOURFIST (kit and how a painter works: js/lairs.js) =====
// The court of an old mountain temple it broke into and kept. The stepped temple front took one blow of all four fists (their prints stand
// two over two above the gate) and split right down through the great lintel; one pillar is snapped in two, its drums lie in the grass.
// Under the lintel stands its throne, piled of raw boulders round a carved slab, with two pairs of arm rests. The villagers below leave
// it fruit, jars, candles and garlands, and a little wooden Fourfist, so that it stays up here. It eats the fruit; bones and rinds lie about.
(() => {
  const K0 = G.Lairs && G.Lairs.kit; if (!K0) return;
  const { WALL, LOOSE, HOLE, RGB, mixc, mat, at, hsh, vn, rng, clamp, surf } = K0, S0 = Math.sin, C0 = Math.cos;
  const LT = [-0.58, -0.81]; // toward the light

  // ---------------------------------------------------------------- what the kit has not
  // stamps a big part that fills only a piece of its surface: that piece alone (much quicker)
  const lay = (S, q, o) => { const w = q.w, m = q.m; let x0 = w, y0 = q.h, x1 = -1, y1 = -1; for (let y = 0, i = 0; y < q.h; y++) for (let x = 0; x < w; x++, i++) if (m[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } if (x1 < 0) return; const c = surf(x1 - x0 + 1, y1 - y0 + 1); for (let y = 0; y < c.h; y++) { const i = (y + y0) * w + x0; c.m.set(m.subarray(i, i + c.w), y * c.w); c.d.set(q.d.subarray(i * 4, (i + c.w) * 4), y * c.w * 4); } S.stamp(c, x0, y0, o); };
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
  // a long slab from (x0, y0) to (x1, y1) (its upper edge), h thick; its ends jl, jr px ragged; pic(u, v) -> [material, step] | null: what is carved on it
  function slab(S, x0, y0, x1, y1, h, M, o = {}) {
    const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, sd = o.seed || 1, jl = o.jl || 0, jr = o.jr || 0;
    for (let y = Math.floor(Math.min(y0, y1)) - 2; y < Math.max(y0, y1) + h + 3; y++) for (let x = Math.floor(x0) - 5; x < x1 + 6; x++) { const X = x + 0.5 - x0, Y = y + 0.5 - y0, u = X * ux + Y * uy, v = -X * uy + Y * ux; if (v < 0 || v >= h) continue; const a = jl * (vn(v / 3, 1, sd) - 0.2 + (hsh(v >> 1, 3, sd) - 0.5) * 0.4), b = L - jr * (vn(v / 3, 5, sd) + (hsh(v >> 1, 4, sd) - 0.5) * 0.4); if (u < a || u > b) continue;
      let t = v < 1 ? 6.6 : v < 2 ? 5.4 : v >= h - 1 ? 1.8 : v >= h - 2 ? 3 : 4.3, m = M; if (jl && u < a + 1.6) t += 1.4; if (jr && u > b - 1.6) t -= 1.4; const q = v >= 2 && v < h - 2 && o.pic && o.pic(u, v); if (q) { m = q[0]; t = q[1]; } const g = hsh(x, y, sd); t += (vn(x / 9, y / 5, sd + 1) - 0.5) * 1.6 + (g < 0.06 ? -1 : g > 0.95 ? 0.8 : 0) + (o.light ? o.light(x, y) : 0); S.put(x, y, at(m, t), o.k || WALL); } }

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
    peel: ['...YYn..', '.yYwYYy.', 'yY.Yw.Yy', 'o..yo..o'],
    pine: ['.g..G..H.', '..gGHgG..', '.GgGGHgG.', '...gGg...', '..yBYAo..', '.YByYAyo.', '.yYAyYoa.', '.YAyYAyo.', '.yYoyAoa.', '..yoAoa..'],
    melon: ['...HHGG...', '.HGHGGgGG.', 'HGGHGgGGgG', 'HGHGGgGGgg', 'GGHGgGGgGg', 'GgHGgGgGgg', '.gGgGggGg.', '...gggg...'],
    slice: ['RqRRRRRqR.', 'HRkRRkRRRH', 'GwRRRkRRwG', '.GwwRRwwG.', '..gGGGGg..'],
    bitten: ['Rq.....RR', 'HRR.R.RkH', 'GwRRkRRwG', '.GwwwwwG.', '..gGGGg..'],
    apple: ['..n..', '.qRR.', 'qRRRr', 'RRRrr', '.Rrr.'], orange: ['.BAA.', 'BBAAa', 'BAAAa', 'AAAaa', '.aaa.'], fig: ['..n..', '.VUu.', 'VUUUu', 'UUUuu', '.uuu.'], pear: ['..n..', '.HG..', '.HHG.', 'HWHGG', 'HHGGg', '.Ggg.'],
    mango: ['..BAA.', '.BBAAa', 'YYBAar', 'yYAarr', '.yar..'],
    core: ['wRRr', '.cc.', '.cd.', 'wcdr', '.Rr.'], grape: ['...n..', '.GnHG.', 'VUVUUu', 'UVUVuU', '.VUUu.', '.UVuu.', '..Uu..'], coco: ['.PPp.', 'Pppnn', 'ppnkn', 'pnnnm', '.nmm.'], cococut: ['.pppp.', 'pCCCCn', 'pCwwCn', 'nCCCdn', '.nnnm.'],
    basket: ['.qR.BA.YYy..HG..', 'RRRBAAaWYyoHGGg.', 'SPPSPPSPPSPPSPPn', 'nmnnmnnmnnmnnmnm', '.PpPnPpPnPpPnPm.', '.pnPpPnPpPnPpnm.', '.PpnnPpnnPpnnpm.', '..nPpnnPpnnPpm..', '..PpPnPpPnPpnm..', '...mmmmmmmmmm...'],
    tipped: ['....ppPPpp....', '..pPPpnPpnpp..', '.PnnkpPnPpPnp.', 'PnkkkkPpnPpnpn', 'PkkRkknPpPnPpn', 'PkRRAkpnPpnPnm', 'PkRAAanPpPnpnm', '.PnAAkpnPpnPm.', '..pPnnPpnPnm..', '....nnnnmm....'],
    urn: ['..SSTTt..', '...STt...', '..SSTTt..', '.SSTTTtt.', 'SSTTTTttk', 'KJKJKJjJj', 'SJTKTJtJk', 'SSTTTTttk', '.STTTttt.', '..STTtt..', '..tTTtk..'],
    jar: ['.SKKJJj.', '..nmmm..', '.SSTTtt.', 'SSTTTttk', 'STTTTttk', 'WYWYWYyy', 'STTTTttk', '.STTttk.', '..ttkk..'],
    shards: ['..St.....', '.STt..T..', 'STtk.StKJ'],
    bowl: ['..wCwCw..', 'KKKKJJJjj', '.JJJJJjj.', '..jjjjj..'],
    doll: ['.fF...........fF.', 'ffF....PPp....ffF', '.Pp...PPppn...pn.', '.Pp..cCCCccd..pn.', '.PPp.cekCekd.ppn.', '..PPp.pwkwpn.pn..', '...PPPPpppppnnn..', '..PPPPpPppnpnnn..', '.PPp.pPSpSpn.pnn.', 'fFp..PpSSSnn..pfF', 'fF...AAABAAaa..fF', '.....PppBpnn.....', '....PPpn.ppnn....', '....Ppn...pnn....', '..jJKJKJKJKJKJj..', '..jjjjjjjjjjjjj..'],
    horned: ['.p...........p.', 'pP...........Pp', 'Pp...........pn', 'Ppp..cCCCc..ppn', '.PPppCCCCCcppn.', '..PP.CCCCCc.n..', '....CkkCkkcd...', '....CkkCkkcd...', '.....CCCCcd....', '.....cCCcd.....', '......CkC......', '......c.c......'],
  };
  const pic = (S, n, x, y, o = {}) => { const m = PIC[n]; let w = 0; for (const r of m) w = Math.max(w, r.length); const pal = o.dim ? Object.fromEntries(Object.entries(Q).map(([k, c]) => [k, mixc(c, [20, 12, 26], o.dim)])) : Q; S.on(Math.round(x - w / 2) - 1, Math.round(y) - m.length, w + 2, m.length + 2, (q) => q.map(m, 1, 1, pal, o.flip, LOOSE), { cast: o.cast === undefined ? 2 : o.cast, line: o.line || [30, 14, 14] }); };
  // a string of marigolds from (x0, y0) to (x1, y1), hanging `sag` px
  const garland = (S, x0, y0, x1, y1, sag, seed) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0, sag * 1.6) / 2.6), L = []; for (let i = 0; i <= n; i++) { const t = i / n; L.push([Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t + 4 * sag * t * (1 - t))]); } for (const [x, y] of L) for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) if (S.is(x + a, y + b)) S.put(x + a, y + b, (a + b < 6 ? [44, 16, 18] : S.get(x + a, y + b)), S.is(x + a, y + b)); L.forEach(([x, y], i) => { const g = i % 5 === 4 ? [Q.G, Q.H, Q.g] : hsh(i, 2, seed) < 0.3 ? [Q.Y, Q.W, Q.y] : [Q.A, Q.B, Q.a]; S.put(x, y, g[1], LOOSE); S.put(x + 1, y, g[0], LOOSE); S.put(x, y + 1, g[0], LOOSE); S.put(x + 1, y + 1, g[2], LOOSE); }); };
  // the mountains carved along the lintel, laid with jade; much of it is lost
  const HILL = ['.....##.....', '....####....', '...##..##...', '..##.##.##..', '.##.####.##.', '##.######.##'];

  const hills = (sd, lost = 0.76) => { const { A, B, J2, V } = tints(); return (u, v) => { const r = Math.floor(v - 4); if (r < 0 || r >= 7) return v < 4 ? [A, 3.2] : [A, 5.4]; if (r === 6) return vn(u / 7, 3, sd + 2) > 0.7 ? [A, 2.6] : [V, 4.6]; const c = HILL[r][((Math.floor(u) % 12) + 12) % 12] === '#'; return c ? (vn(u / 8, v / 9, sd) > lost ? [B, 2] : [J2, 5.4 - r * 0.4]) : [B, 2.6]; }; };
  // its stones: the temple's pale ones, the court wall's grey ones, jade, faded red, raw mountain rock
  let TN = null; const tints = () => { if (TN) return TN; const o = { dk: '#1b1730', lt: '#fff4d2' }, A = mat('#b0a282', o), B = mat('#9e967e', o), D = mat('#c2ae84', o), E = mat('#8a867c', o); return (TN = { A, B, D, E, W1: mat('#85827c', o), W2: mat('#74727a', o), J: mat('#4a9a86', { dk: '#0e2430', lt: '#dcfff0' }), J2: mat('#3aa88e', { dk: '#0e2430', lt: '#dcfff0' }), V: mat('#a4523e', o), ROCK: mat('#667690', { dk: '#110f20', lt: '#e4eef6' }), ROC2: mat('#737088', { dk: '#14101e', lt: '#ece6ee' }), mats: [[A, 0.5], [B, 0.26], [D, 0.14], [E, 0.1]] }); };

  G.Lairs.register('fourarm', {
    spr(K) {
      const { H, CW, STYLE, by } = K, S = surf(CW, H), C = leafOf(STYLE), fl = { flc: [[255, 214, 236], [232, 92, 150], [150, 40, 96]], fl: C === LEAF.dry ? 0 : 0.14 };
      const { A, B, D, E, W1, W2, J, J2, V, ROCK, ROC2, mats } = tints();
      const lichen = (q, sd, amt = 1) => q.each((x, y, k) => { if (k !== WALL) return; const n = vn(x / 6, y / 5, sd); if (n > 0.8 - amt * 0.06 && hsh(x, y, sd) < 0.55) q.mix(x, y, C === LEAF.dry ? [150, 110, 66] : [118, 132, 74], 0.42); else if (vn(x / 5, y / 8, sd + 7) > 0.84 && hsh(x, y, sd + 1) < 0.4) q.mix(x, y, [206, 170, 92], 0.4); });
      // ---- the court's outer wall, of great fitted stones, the whole height of the field; the court's flags; the nearer wall below
      const far = surf(CW, H), jag = (y) => 113 + (vn(y / 24, 1, 5) - 0.5) * 9, pt = by + 30;
      fitted(far, { box: [92, 0, CW, by - 78], in: (x, y) => x > jag(y), mats: [[W1, 0.5], [W2, 0.4], [B, 0.1]], seed: 7, light: (x, y) => -1.1 - Math.max(0, vn(x / 6, y / 24, 31) - 0.55) * 4 });
      K.masonry(far, { box: [92, by + 2, CW, pt + 1], in: (p, q) => p > jag(q) - 11, whole: true, mats: [[A, 0.5], [B, 0.5]], ch: [5, 6], bw: [13, 22], seed: 22, chip: 0.6, light: (x, y) => 0.4 + (y > pt - 5 ? -1.6 : 0) });
      [[121, -165], [142, -162], [123, -145], [143, -142]].forEach(([x, y], i) => fist(far, x, by + y, 12, W1, { seed: 3 + i, cracks: 5, flip: i & 1 }));
      lichen(far, 3); K.landTops(far, STYLE); lay(S, far);
      const near = surf(CW, H); fitted(near, { box: [92, pt, CW, H], in: (x, y) => x > jag(y) - 2, mats: [[W1, 0.55], [W2, 0.3], [B, 0.15]], seed: 9, light: (x, y) => -0.7 - Math.max(0, vn(x / 6, y / 24, 33) - 0.55) * 4 });
      [[123, 56], [143, 53], [122, 76], [143, 74]].forEach(([x, y], i) => fist(near, x, by + y, 12, W1, { seed: 13 + i, cracks: 3, reach: 0.7, flip: i & 1 }));
      lichen(near, 4);
      // ---- the temple front: steps, the dark behind the gate, two pillars, the split lintel, the stepped storeys above
      const T = surf(CW, H), top = by - 72, x0 = 56, x1 = 143;
      K.hole(T, { box: [x0, top - 4, x1, by + 1], in: () => true, cols: [[46, 42, 58], [36, 32, 50], [28, 24, 42], [21, 17, 34], [16, 12, 27]], mat: E, reveal: 4, step: 5 });
      const DIM = mat('#332e48', { dk: '#0e0b1a', lt: '#8a84a4' }); fitted(T, { box: [x0, top, x1 - 4, by + 1], in: () => true, mats: [[DIM, 1]], seed: 15, sx: 15, sy: 11, k: HOLE, light: (x, y) => -2.1 + clamp((y - by + 50) / 40, 0, 1) * 0.9 });
      K.masonry(T, { box: [x1, top - 4, CW, by + 3], mats, ch: [8, 10], bw: [14, 20], seed: 5, light: (x) => (x < x1 + 1 ? 1.2 : -0.4) });
      lay(S, T, { cast: 4 });
      throne(S);
      // light through the split roof, down across the throne
      for (const [q, c, f] of [[[[89, top - 6], [98, top - 6], [130, by + 1], [96, by + 1]], [236, 196, 120], 0.15], [[[92, top - 6], [96, top - 6], [120, by + 1], [103, by + 1]], [255, 226, 150], 0.17]]) { S.poly(q, (x, y) => { if (x > x0 && x < x1 - 3) S.mix(x, y, c, S.is(x, y) === HOLE ? f * 1.5 : f * 0.45); return null; }); }
      const paint = (z, a) => (z > 21 && z < 30 && hsh(Math.floor(a * 3), Math.floor(z / 2), 4) < 0.8 ? ((Math.floor(a * 3.2 + 9) + Math.floor(z / 4.5)) % 2 ? V : J) : z > 46 && z < 49 ? V : null);
      const pl = surf(CW, H), hb = (x) => top + 18 + (vn(x / 6, 3, 4) - 0.5) * 12 + (hsh(x >> 1, 3, 4) - 0.5) * 2; pillar(pl, { cx: 134, r: 9, y0: top - 1, y1: top + 40, mat: A, seed: 9, cap: 4 }); for (let x = 118; x < 150; x++) for (let y = Math.round(hb(x)); y < top + 46; y++) pl.clr(x, y); // the right one: its head still hangs from the lintel, its foot stands
      pillar(pl, { cx: 134, r: 9, y0: by - 30, y1: by + 3, mat: A, seed: 6, base: 3, brk: 8, paint }); pillar(pl, { cx: 47, r: 9, y0: top - 1, y1: by + 3, mat: A, seed: 3, base: 3, cap: 4, paint });
      K.crack(pl, 44, by - 52, 26, { seed: 4, a: 1.4 }); fist(pl, 49, by - 38, 10, A, { seed: 8, cracks: 3 }); K.landTops(pl, STYLE); lay(S, pl, { cast: 5 });
      // the storeys: each a course of cut stone under a jutting cornice
      const at0 = surf(CW, H), tiers = [[by - 100, by - 86, 42, 153], [by - 112, by - 99, 56, 141], [by - 125, by - 111, 70, 128]], split = (y) => 99 + S0(y / 5) * 1.6 + (hsh(y >> 1, 1, 3) - 0.5) * 2;
      const lost = (x, y) => (x > 115 && y < by - 116) || (x > 122 && y < by - 111) || (x < 63 && y < by - 105) || (x > 146 && y < by - 92), gone = (x, y) => Math.abs(x - split(y)) < 1 + Math.max(0, by - 116 - y) * 0.45;
      for (const [a, b, l, r] of tiers) K.masonry(at0, { box: [l - 6, a, r + 8, b + 1], in: (p, q) => p > l + 1 && p < r && !lost(p, q), whole: true, mats, ch: [6, 7], bw: [9, 15], q: [a, b + 8], seed: 4 + l, chip: 0.35, clip: (x, y) => x > l + 2 && x < r - 2 && !gone(x, y), light: (x, y) => 0.9 + (y < a + 6 ? -1.4 : 0) });
      for (const [a, , l, r] of tiers) for (let x = l - 1; x <= r + 1; x++) for (let t = -1; t < 5; t++) { const y = a + t, pn = t > 0 && t < 3 && vn(x / 6, a / 3, 8) < 0.62; if (gone(x, y) || lost(x, a + 2) || (hsh(Math.floor((x - l) / 13), a, 6) < 0.2 && t < 2)) continue; at0.put(x, y, at(pn ? V : D, (t < 0 ? 7.2 : t < 1 ? 6 : t < 3 ? 4.6 : 1.4) + ((x - l) % 13 === 0 ? -2.4 : 0) + (x === l - 1 ? 1 : x > r - 1 ? -1.8 : 0) + (hsh(x >> 1, y, 5) - 0.5) * 1.2), WALL); if (t === 4) { at0.tone(x, y + 1, -0.4); } }
      const F4 = [[87, by - 114], [111, by - 115], [86, by - 96], [112, by - 97]]; F4.forEach(([x, y], i) => fist(at0, x, y, 13.5, A, { seed: 31 + i, flip: i & 1, cracks: 6 }));
      for (let y = by - 125; y < by - 84; y++) { const x = Math.round(split(y)); for (let k = -1; k < 2; k++) if (at0.is(x + k, y)) at0.put(x + k, y, k === 0 ? [20, 14, 28] : k < 0 ? [44, 36, 50] : at(A, 6), WALL); }
      lichen(at0, 6); K.landTops(at0, STYLE); lay(S, at0, { cast: 4 });
      const li = surf(CW, H);
      slab(li, 34, by - 88, 98, by - 82, 15, D, { seed: 4, jr: 6, pic: hills(5) }); slab(li, 97, by - 82, CW + 3, by - 88, 15, D, { seed: 6, jl: 6, pic: hills(6) });
      K.crack(li, 70, by - 85, 13, { seed: 9 }); K.crack(li, 122, by - 84, 12, { seed: 2, a: 1.9 }); K.landTops(li, STYLE, { amt: 0.8 }); lay(S, li, { cast: 5 });
      for (let x = 86; x < 110; x++) { const y = Math.round(x < 98 ? by - 88 + 6 * (x - 34) / 64 : by - 82 - 6 * (x - 97) / 66); for (let t = -4; t < 3; t++) if (y + t > by - 86) S.put(x, y + t, t < 0 ? [24, 18, 32] : at(D, 6.4 - t * 0.8 + (hsh(x >> 1, t, 5) - 0.5)), WALL); }
      for (let y = by - 90; y < by - 67; y++) { const w = y < by - 78 ? 1 : 1 + (y - by + 78) * 0.32, m = 97.5 + S0(y / 3) * 1.2 + (hsh(y >> 1, 3, 9) - 0.5) * 1.6; for (let x = Math.round(m - w); x <= m + w; x++) if (S.is(x, y)) S.put(x, y, x > m + w - 1 && y < by - 76 ? [74, 64, 74] : [22, 16, 30], S.is(x, y)); }
      // ---- vines over all of it
      mat0(S, 50, by - 99, 11, 5, C, 3); mat0(S, 37, by - 85, 6, 4, C, 5); mat0(S, 150, by - 97, 11, 6, C, 7); mat0(S, 118, by - 126, 9, 4, C, 9);
      vine(S, 38, by - 84, 44, C, 3, fl); vine(S, 58, by - 74, 34, C, 5, fl); vine(S, 145, by - 92, 50, C, 6, fl); vine(S, 152, by - 92, 36, C, 11, fl); vine(S, 120, by - 74, 15, C, 14); vine(S, 121, by - 124, 24, C, 10, fl); vine(S, 128, by - 124, 14, C, 12, fl);
      // ---- the steps, and what lies on them and before them
      steps(S);
      K.rubble(S, { x0: 94, x1: 106, y: () => by + 66, n: 7, dy: 50, size: [5, 9], mats: [A, B], seed: 12 });
      K.band(near, 92, CW, pt, 4, D, () => 0.2); K.landTops(near, STYLE); lay(S, near, { cast: 2 }); mat0(S, 118, pt + 2, 9, 4, C, 21); vine(S, 114, pt + 3, 30, C, 22, fl); vine(S, 121, pt + 3, 17, C, 23, fl); vine(S, 156, pt + 3, 26, C, 25, fl);
      offerings(S);
      K.landFoot(S, STYLE, { x0: 8, x1: 34, y: () => by + 12, n: 3, seed: 5 }); K.landFoot(S, STYLE, { x0: 94, x1: 106, y: (x) => by + 42 + hsh(Math.round(x * 3), 1, 2) * 52, n: 6, seed: 8 });
      return S;

      function throne(S) { const cx = 91, sh = (x, y) => -0.5 - Math.max(0, (by - 40 - y) / 34) + (Math.abs(x - 101 + (by - y) * 0.16) < 9 ? 1 : 0);
        // the back: a carved slab out of the temple's holy place, set up askew: the mountains and the sun over them, laid with jade
        S.on(cx - 24, by - 68, 48, 60, (q) => { const c = C0(-0.06), s = S0(-0.06); for (let y = 0; y < 60; y++) for (let x = 0; x < 48; x++) { const X = (x - 24) * c + (y - 32) * s, Y = -(x - 24) * s + (y - 32) * c, tp = -27 + Math.max(0, Math.abs(X + 1) - 9) * 1.3 + (X > 6 ? (X - 6) * 0.9 + (hsh(x >> 1, 2, 3) * 3) : 0); if (Math.abs(X) > 16 || Y < tp || Y > 27) continue; let v = 4.7 - X / 16 * 0.8, m = D; const ed = Math.min(16 - Math.abs(X), Y - tp);
            if (ed < 1) v += X < 6 ? 2 : -1.4; else if (ed < 3) v += 0.5; else if (ed < 4) v -= 2.2; else if (Y > 8) v += Y < 9 ? 1.4 : -0.3; else { const h = Y + 11 - Math.abs(X) * 1.15, sun = Math.hypot(X, Y + 18); v -= 1; if (sun < 3.4) { m = J2; v = 5.8; } else if (h > 0 && h < 2.4) { m = J2; v = 5.6; } else if (h > 5 && h < 7.4) { m = J2; v = 4.8; } else if (h > 10 && h < 12.4) { m = J2; v = 4; } else if (h >= 2.4) v -= 0.6; }
            if (m === J2 && Y > -12 && vn(x / 4, y / 4, 6) > 0.78) { m = D; v = 2.2; } v += (vn(x / 5, y / 5, 3) - 0.5) * 1.6 + sh(x + cx - 24, y + by - 68); q.put(x, y, at(m, v), LOOSE); } K.crack(q, 35, 10, 24, { seed: 6, a: 2.3 }); }, { cast: 5 });
        const L = { light: sh }, L2 = { light: (x, y) => sh(x, y) + 0.4 };
        boulder(S, 71, by - 34, 11, 9, ROC2, 4, L); boulder(S, 113, by - 35, 11, 9, ROCK, 5, L); // the upper pair of arms
        boulder(S, cx, by - 9, 18, 11, ROCK, 7, { faces: 5, light: (x, y) => sh(x, y) + 0.2 }); // the seat, worn hollow
        S.on(cx - 19, by - 25, 38, 12, (q) => q.ell(19, 6, 17, 4.6, (x, y) => at(ROCK, 7.2 - (Math.pow((x - 19) / 17, 2) < 0.55 && y > 3 && y < 8 ? 1.3 : 0) + (y > 8 ? -1.2 : 0) + (hsh(x, y, 3) - 0.5) * 1.4 - (x > 28 ? 0.8 : 0)), LOOSE)); pelt(S, cx - 2, by - 20);
        boulder(S, 66, by - 13, 14, 13, ROCK, 2, L2); boulder(S, 117, by - 13, 14, 13, ROC2, 8, L2); // the lower pair
        boulder(S, 80, by - 2, 6, 4, ROC2, 11, L2); boulder(S, 104, by - 2, 6, 4, ROCK, 12, L2); pic(S, 'horned', 71, by - 41, { dim: 0.08 }); }
      function pelt(S, cx, y0) { // its own shed fur, matted on the seat, a few long locks of it hanging over the edge
        const F = mat('#5e3c2a', { dk: '#140a08', lt: '#c08a58' }), T1 = [[176, 98, 38], [232, 172, 88]]; S.on(cx - 14, y0 - 5, 30, 26, (q) => { q.ell(13, 5, 9, 3, (x, y) => at(F, (y < 4 ? 6 : 4) + (hsh(x >> 1, y, 2) - 0.5) * 3), LOOSE);
          for (const [x0, yy, ln, w, b] of [[13, 5, 9, 5, 0.1], [4, 5, 12, 5, -0.12], [17, 5, 8, 4, 0.22], [8, 6, 14, 5, 0.02]]) for (let j = 0; j < ln; j++) { const ww = Math.max(1, w * (1 - Math.pow(j / ln, 1.8))), X = x0 + b * j + S0(j / 3) * 0.5; for (let k = 0; k < ww; k++) q.put(X + k, yy + j, j > ln - 4 && k < 1.5 ? T1[j > ln - 3 ? 1 : 0] : at(F, k < 1 ? 6.6 : k > ww - 1.4 ? 1.4 : 4 - j * 0.1), LOOSE); q.put(X + ww, yy + j, F[0], LOOSE); } }, { cast: 2 }); }
      function steps(S) { const q = surf(CW, H); slab(q, 33, by - 1, 150, by - 1, 6, D, { seed: 12, jl: 3, k: LOOSE, light: (x) => (x % 23 === 0 ? -2.4 : x % 23 === 1 ? 0.8 : 0) }); slab(q, 27, by + 5, 156, by + 5, 6, A, { seed: 14, jl: 5, k: LOOSE, light: (x) => (x % 27 === 9 ? -2.4 : x % 27 === 10 ? 0.8 : 0) }); K.crack(q, 78, by - 1, 12, { seed: 4, a: 1.3 }); K.crack(q, 118, by, 11, { seed: 7, a: 1.9 }); lay(S, q, { cast: 3 }); }
      function offerings(S) {
        drum(S, 11, by, 11, 17, -0.2, A, 3, STYLE); mat0(S, 27, by - 10, 6, 3, C, 31); K.scree(S, { x0: 10, x1: 46, y: () => by + 24, dy: 9, n: 5, mat: A, seed: 6 });
        heap(S, { x0: 55, x1: 80, top: (x) => by + 5 - 13 * Math.exp(-Math.pow((x - 64) / 8, 2)), foot: (x) => by + 9, seed: 3 }); heap(S, { x0: 106, x1: 131, top: (x) => by + 6 - 11 * Math.exp(-Math.pow((x - 120) / 8, 2)), foot: () => by + 10, seed: 8 });
        garland(S, 104, by - 42, 121, by - 41, 6, 3); garland(S, 125, by - 24, 142, by - 23, 5, 5); garland(S, 39, by - 22, 55, by - 22, 5, 7); pic(S, 'bowl', 43, by + 5);
        heap(S, { x0: 50, x1: 90, top: (x) => by + 17 - 9 * Math.exp(-Math.pow((x - 68) / 13, 2)), foot: () => by + 18, seed: 12, warm: 1 }); heap(S, { x0: 96, x1: 134, top: (x) => by + 16 - 8 * Math.exp(-Math.pow((x - 116) / 12, 2)), foot: () => by + 17, seed: 15, warm: 1 });
        pic(S, 'basket', 65, by + 6); pic(S, 'basket', 119, by + 7, { flip: 1 }); pic(S, 'urn', 54, by + 6); pic(S, 'urn', 140, by + 6); pic(S, 'jar', 131, by + 9);
        for (const [x, y, n] of (K.data.cand = [[79, 6, 6], [83, 8, 4], [101, 8, 5], [105, 6, 7]])) candle(S, x, by + y, n); pic(S, 'doll', 92, by + 9); pic(S, 'pine', 80, by + 14); pic(S, 'banana', 70, by + 13); pic(S, 'melon', 110, by + 14); pic(S, 'tipped', 55, by + 18); pic(S, 'orange', 45, by + 20); pic(S, 'apple', 39, by + 26); pic(S, 'fig', 48, by + 26);
        pic(S, 'slice', 90, by + 17); pic(S, 'grape', 100, by + 17); pic(S, 'apple', 120, by + 16); pic(S, 'orange', 72, by + 20); pic(S, 'coco', 128, by + 18); pic(S, 'bitten', 63, by + 27); pic(S, 'core', 77, by + 25); pic(S, 'peel', 90, by + 27); pic(S, 'cococut', 107, by + 24); pic(S, 'core', 29, by + 28); pic(S, 'shards', 138, by + 14);
        K.skull(S, 142, by + 23); K.bone(S, 120, by + 26, 129, by + 23); K.bone(S, 50, by + 31, 58, by + 29); K.bone(S, 16, by + 24, 23, by + 27); }
      function candle(S, x, y, n) { S.on(x - 2, y - n - 1, 6, n + 3, (q) => { for (let j = 0; j < n; j++) { q.put(1, 1 + j, j < 2 ? [255, 232, 170] : Q.C, LOOSE); q.put(2, 1 + j, j < 2 ? [240, 190, 110] : Q.c, LOOSE); } q.put(0, n, Q.c, LOOSE); q.put(3, n, Q.d, LOOSE); }, { cast: 1 }); }
      function heap(S, h) { const R = rng(h.seed * 41 + 3), N = h.warm ? ['orange', 'banana', 'apple', 'mango', 'orange', 'banana', 'mango', 'apple', 'pine', 'fig', 'slice', 'mango'] : ['apple', 'orange', 'pear', 'fig', 'apple', 'orange', 'grape', 'coco', 'banana', 'melon', 'pine', 'orange', 'pear']; let ya = 1e9; for (let x = h.x0; x < h.x1; x++) ya = Math.min(ya, h.top(x)); for (let y = Math.floor(ya) + 4, r = 0; y <= h.foot(h.x0) + 1; y += 3.4, r++) for (let x = h.x0 + (r % 2) * 2.6; x < h.x1; x += 5.2) { const X = x + (R() - 0.5) * 2, n = N[(R() * N.length) | 0]; if (y - 3 < h.top(X)) continue; pic(S, n, X, y + (R() - 0.5) * 1.6, { cast: 1, flip: R() < 0.5 }); } }
    },
    // the border of its court: what it tore out of the temple and the mountain, heaved into a rough ring; a gap between two stumps of pillars is its way out
    yard(K) {
      const { H, YW, STYLE, by } = K, S = surf(YW, H), { A, B, D, ROCK, ROC2 } = tints(), C = leafOf(STYLE), L = STYLE, foot = [];
      const lump = (x, f, rx, ry, M, sd, o) => [f, x, rx, () => boulder(S, x, by + f - ry, rx, ry, M, sd, Object.assign({ land: L }, o))], stump = (x, f, r, h, M, sd, o) => [f, x, r, () => { S.on(x - r - 5, by + f - h - 8, r * 2 + 10, h + 14, (q) => { pillar(q, Object.assign({ cx: r + 5, r, y0: 8, y1: h + 9, mat: M, seed: sd, brk: 3, dh: 8 }, o)); K.landTops(q, L, { seed: sd }); }, { cast: 3 }); }];
      const P = [
        stump(38, 2, 7, 17, A, 5), lump(47, 1, 6, 6, ROC2, 12), // the farther post, and what closes the way to the fallen drum
        stump(30, 30, 7, 15, D, 8, { brk: 2, dh: 7 }), // the nearer post
        lump(36, 40, 8, 6.5, ROCK, 2), lump(45, 47, 9, 8, ROC2, 6), lump(62, 46, 8, 7, ROC2, 9), [50, 57, 13, () => drum(S, 51, by + 42, 8, 17, 0.05, A, 9, L)], lump(78, 51, 10, 9, ROCK, 5), lump(69, 52, 4.5, 4, B, 4),
        [51, 99, 15, () => S.on(79, by + 32, 42, 24, (q) => { slab(q, 6, 6, 35, 3, 14, D, { seed: 7, jl: 5, jr: 5, pic: hills(5, 0.8) }); K.landTops(q, L, { seed: 6 }); }, { cast: 3 })],
        lump(92, 42, 7, 5, ROCK, 11), lump(118, 52, 7.5, 8, ROC2, 3), stump(130, 51, 8, 17, A, 14, { brk: 5 }), lump(142, 50, 9, 9.5, ROCK, 7), lump(152, 52, 7, 7, ROC2, 8), lump(136, 53, 4, 3.5, D, 13)];
      P.sort((a, b) => a[0] - b[0]); for (const [f, x, r, fn] of P) { fn(); foot.push([x, by + f, r]); }
      // only where a stone stands does it stop a body, not where it rises before what is behind it
      const base = new Int16Array(YW).fill(-1), W0 = []; for (const [f, x, r] of P) for (let i = Math.round(x - r); i <= x + r; i++) W0.push([i, by + f]); S.each((x, y) => { S.m[y * YW + x] = LOOSE; }); for (const [x, y] of W0) for (let t = 0; t < 7; t++) if (S.is(x, y - t)) S.m[(y - t) * YW + x] = WALL;
      pic(S, 'horned', 38, by - 12); garland(S, 32, by - 7, 43, by - 7, 3, 2); garland(S, 24, by + 21, 35, by + 21, 3, 4); garland(S, 55, by + 36, 78, by + 37, 6, 6); garland(S, 121, by + 41, 138, by + 38, 5, 9);
      mat0(S, 110, by + 37, 5, 2.6, C, 41); mat0(S, 148, by + 37, 5, 3, C, 43); vine(S, 107, by + 38, 11, C, 44);
      K.scree(S, { x0: 24, x1: 150, y: (x) => by + (x < 40 ? 30 + (x - 24) : 52), dy: 5, n: 12, mat: B, seed: 16 });
      K.landFoot(S, L, { x0: 36, x1: 150, y: (x) => by + (x < 48 ? 47 : 53), n: 11, seed: 9, clip: (x) => x < 82 || x > 116 }); K.landFoot(S, L, { x0: 26, x1: 32, y: () => by + 33, n: 1, seed: 4 });
      K.data.foot = foot; return S;
    },
    back(K) { const { by, X0, YX0 } = K; return K.ground(K, (P, x0, g, R) => {
      for (let i = 0; i < 40; i++) { const x = YX0 + 30 + R() * 118 - x0, y = by + 8 + R() * 34, w = 5 + R() * 8, h = 3 + R() * 3; if (x + x0 < YX0 + 44 && y > by + 28) continue; g.globalAlpha = 0.34; P.r(x, y, w, h, '#8f8873'); g.globalAlpha = 0.4; P.r(x, y + h, w, 1, '#241c2a'); P.r(x + w, y, 1, h, '#241c2a'); g.globalAlpha = 0.3; P.r(x, y, w, 1, '#d8ccaa'); } // the court's flags, half sunk in the land
      for (const [x, y, r] of K.data.foot || []) { g.globalAlpha = 0.2; P.e(YX0 + x + 3 - x0, y, r + 4, 3.4, '#000000'); g.globalAlpha = 0.22; P.e(YX0 + x + 1 - x0, y, r + 1, 2.4, '#000000'); } }); },
    live(K) {
      const { X0, by, STYLE } = K, C = leafOf(STYLE).map((c) => `rgb(${c.map((v) => v | 0).join()})`), R = rng(9), V = [[62, by - 74, 27, 0], [115, by - 73, 13, 2]].map(([x, y, n, p]) => { const L = []; for (let t = 2; t < n; t += 2 + R() * 2) L.push([t | 0, (t | 0) % 2 ? 1 : -2, R() < 0.3 ? 2 : 3]); return [X0 + x, y, n, p, L]; });
      const vines = (ctx, t) => { for (const [x, y, n, p, L] of V) { const at1 = (k) => (x + S0(t * 0.9 + p + k * 0.09) * k * 0.09 + S0(k / 5 + p) * 1.2) | 0; ctx.fillStyle = C[1]; for (let k = 0; k < n; k += 2) ctx.fillRect(at1(k), y + k, 1, 2); for (const [k, s, c] of L) { const X = at1(k) + s; ctx.fillStyle = C[0]; ctx.fillRect(X, y + k + 1, 3, 1); ctx.fillStyle = C[c]; ctx.fillRect(X, y + k, 2, 1); ctx.fillStyle = C[4]; ctx.fillRect(X + (s > 0 ? 1 : 0), y + k - 1, 1, 1); } } };
      const M = []; for (let i = 0; i < 9; i++) M.push([hsh(i, 1, 4), hsh(i, 2, 4), hsh(i, 3, 4)]);
      const dust = (ctx, t) => { ctx.fillStyle = '#e8d8a8'; for (let i = 0; i < 9; i++) { const [a, b, c] = M[i], h = (t * (0.03 + b * 0.03) + a) % 1; ctx.globalAlpha = 0.55 * S0(h * 3.14); ctx.fillRect((X0 + 95 + h * 16 + (c - 0.5) * (6 + h * 18) + S0(t * 0.7 + i) * 2) | 0, (by - 70 + h * 50) | 0, 1, 1); } // motes in the light
        const q = (t / 6.5) % 1; ctx.globalAlpha = 1; if (q < 0.26) for (let i = 0; i < 7; i++) { const u = (q - M[i][0] * 0.14) / 0.12; if (u > 0 && u < 1) { ctx.fillStyle = i % 3 ? '#b8a888' : '#efe2c0'; ctx.fillRect((X0 + 96 + M[i][1] * 5) | 0, (by - 76 + u * u * 62) | 0, 1, i % 3 ? 1 : 2); } } }; // the lintel still settles: grit runs out of the split
      const flies = (ctx, t) => { ctx.fillStyle = '#1a1420'; for (let i = 0; i < 6; i++) { const c = i < 3 ? [63, 18] : [112, -8], w = t * (2.1 + M[i][0] * 1.6) + i * 2; ctx.fillRect((X0 + c[0] + S0(w) * (4 + i) + S0(w * 2.7) * 2) | 0, (by + c[1] + C0(w * 1.3) * 4 + S0(w * 3.1) * 1.5) | 0, 1, 1); } };
      const incense = (ctx, t) => { ctx.fillStyle = '#ff7a3a'; ctx.fillRect(X0 + 41, by, 1, 1); ctx.fillRect(X0 + 45, by, 1, 1); ctx.fillStyle = '#e6e2ee'; for (let k = 0; k < 26; k++) { ctx.globalAlpha = 0.42 * (1 - k / 26); ctx.fillRect((X0 + 43 + S0(k * 0.24 - t * 1.7) * (0.5 + k * 0.13) + k * 0.1) | 0, by - 2 - k * 2, k > 12 ? 2 : 1, 2); } ctx.globalAlpha = 1; };
      return K.many(K.pulse(X0 + 92, by + 2, 18, '255,170,80', 0.2, 0.9), vines, dust, incense, K.flames(K.data.cand.map(([x, y, n]) => [X0 + x, by + y - n, 3])), flies);
    },
  });
})();
