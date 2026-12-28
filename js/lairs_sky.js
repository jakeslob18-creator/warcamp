// ===== WARCAMP — two hideouts of the legendary dragons (kit and registry: js/lairs.js) =====
// white_dragon: what is left of an ice-bound castle: one arch under snow, and swelling out of it a block of clear ice with the hoard frozen inside
// blue_dragon:  an old gate half drowned in sand, a few neat stacks in its shade, one thin scar where lightning came down
(() => {
  const { WALL, LOOSE, HOLE, RGB, mixc, hsh, vn, mat, at, rng, clamp, surf, lay } = G.Lairs.kit;

  // ================================================================ ICE AND SNOW
  const ICE = ['#0a1740', '#122c6c', '#1c4c9c', '#2f78c6', '#56a6e4', '#8ccdf4', '#bbe6fb', '#e2f6ff', '#ffffff'].map(RGB), SNOW = ['#ffffff', '#eaf4fd', '#c6dbf0', '#94b4da', '#6486ba'].map(RGB);
  const it = (v) => at(ICE, v), keep = (S, x, y, k) => S.is(x, y) || k;
  function icicle(S, x, y, n, w = 2) { for (let t = 0; t < n; t++) { const q = Math.max(1, Math.round(w * (1 - t / n) + 0.25)); for (let i = 0; i < q; i++) { const X = x + i - (q >> 1); S.put(X, y + t, it((i === 0 ? 7.6 : i === q - 1 ? 3.6 : 5.6) - t / n * (q === 1 ? 1.6 : 0.8)), keep(S, X, y + t, LOOSE)); } } }
  // snow heaped on all that is open to the sky: a mound on each level run, hanging over a little, blue underneath
  function snowcap(S, o = {}) { const src = S.m.slice(), w = S.w, h = o.h || 4, sd = o.seed || 5, up = (x, y) => src[y * w + x] && src[y * w + x] !== HOLE && !src[(y - 1) * w + x];
    for (let y = 2; y < S.h; y++) for (let x = 0; x < w;) { if (!up(x, y)) { x++; continue; } let e = x; while (e < w && up(e, y)) e++; const L = e - x; if (!(o.clip && !o.clip(x, y)))
      for (let i = 0; i < L; i++) { const X = x + i, u = Math.sin((i + 0.5) / L * Math.PI), hh = L < 2 ? 0 : Math.round(Math.min(h, 0.8 + L / 4) * Math.pow(u, 0.28) + (vn(X / 3, y, sd) - 0.5) * 1.2), dn = 1 + Math.round(vn(X / 2.2, y / 3, sd + 1) * Math.min(3.4, 1 + L / 4));
        for (let t = -hh; t < dn; t++) S.put(X, y + t, SNOW[t === -hh ? 0 : t === dn - 1 ? 3 : t > 0 || i > L * 0.72 ? 2 : 1], keep(S, X, y + t, src[y * w + X])); }
      x = e; } }
  const rime = (S, f, sd = 3) => S.each((x, y, k) => { if (k !== WALL) return; const a = f(x, y); if (a <= 0) return; const n = vn(x / 5, y / 3.5, sd) * 0.88 + hsh(x, y, sd) * 0.12; if (n < a) S.mix(x, y, [232, 246, 255], n < a - 0.22 ? 0.62 : 0.34); }); // hoarfrost
  // a six-sided spike of ice, leaning at angle a (0 = up)
  function shard(S, x, y, n, w, a, o = {}) { const c = Math.cos(a), s = Math.sin(a), z = Math.ceil(n + w) + 2, ox = Math.round(x) - z, oy = Math.round(y) - z, p = (u, v) => [x - ox + u * c + v * s, y - oy + u * s - v * c], r = o.ridge === undefined ? -0.1 : o.ridge, h = w / 2, b = n - w * 1.1, q = surf(z * 2, z + Math.ceil(w) + 4), dm = o.dim || 0, g = (v) => (X, Y) => it(v - dm + (hsh(X, Y, 5) < 0.08 ? 1 : 0) + Math.min(1.4, (y - oy - Y) / n * 1.8) - 0.6);
    q.poly([p(-h, 0), p(-h, b), p(r * w, n), p(r * w, 0)], g(6.4), LOOSE); q.poly([p(r * w, 0), p(r * w, n), p(h, b), p(h, 0)], g(3.4), LOOSE); const A = p(r * w, 1), B = p(r * w, n - 2); q.line(A[0], A[1], B[0], B[1], it(7.6 - dm), 1, LOOSE); S.stamp(q, ox, oy, { line: o.line === undefined ? [14, 26, 62] : o.line, cast: o.cast === undefined ? 2 : o.cast }); }
  // a low wall along it, `t` thick: every upright of it from the farthest to the nearest, so that what is nearer hides what is behind: its face(p, z up, height), its top(p, across)
  function lowWall(q, L, o) { const C = [], t = o.t || 5; for (const p of L) for (let v = -t / 2; v <= t / 2 + 0.01; v += 0.72) C.push([p.x + p.nx * v, p.y + p.ny * v * 0.62, p, v]); C.sort((a, b) => a[1] - b[1]); let lx = -1, ly = -1;
    for (const [x, y, p, v] of C) { const X = Math.round(x), Y = Math.round(y), h = Math.round(o.h(p)); if (X === lx && Y === ly) continue; lx = X; ly = Y; for (let z = 0; z < h; z++) { const c = o.face(p, z, h, X, Y - z); if (c) q.put(X, Y - z, c); } q.put(X, Y - h, o.top(p, v, X, Y - h)); } }
  G.Lairs.register('white_dragon', {
    calm: { flat: 0.58, sat: 0.78, land: 0.17 },
    spr(K) {
      const { H, CW, STYLE, by } = K, S = surf(CW, H), o = { dk: '#1c2644', lt: '#f2f8ff', kd: 0.78, kl: 0.5 }, A = mat('#75849e', o), B = mat('#697996', o), C = mat('#8796ae', o), cx = 106;
      // ---- the arch, in a stump of wall under snow
      const q = surf(CW, H), arc = K.archShape({ cx, sill: by + 3, hw: 22, spring: by - 26, pt: 9 }), top = (x) => by - 70 + Math.max(0, 88 - x) * 1.15 + (x > 134 ? 14 : 0) + (x > 148 ? 10 : 0) + (vn(x / 9, 1, 25) - 0.5) * 6;
      K.hole(q, { box: [82, by - 60, 130, by + 4], in: (x, y) => arc.d(x, y) < 1, cols: [[62, 88, 128], [52, 74, 112], [43, 62, 98], [36, 52, 86]], mat: B, reveal: 4, step: 5 });
      K.masonry(q, { box: [52, by - 80, CW, by + 4], in: (p, z) => z > top(p), whole: true, clip: (x, y) => arc.d(x, y) >= 0, mats: [[A, 0.6], [B, 0.4]], ch: [8, 9], bw: [13, 20], seed: 5, chip: 0.2, proud: 0, patch: 0.8, mort: 2.1, light: (x) => (x > 134 ? -0.4 : 0.1) });
      K.arch(q, { shape: arc, t: 7, n: 5, mat: C, seed: 9, jh: 9 }); rime(q, (x, y) => 0.2 + (y > by - 12 ? 0.16 : 0), 14);
      for (const [x, n] of [[93, 8], [101, 5], [112, 9], [121, 5]]) { let y = by - 60; while (y < by && q.is(x, y) !== HOLE) y++; icicle(q, x, y, n, 3); }
      snowcap(q, { h: 3 }); lay(S, q);
      // ---- the ice, one clear block: a bevel round it, a few flat facets, the gold in it
      const pts = [[73, 9], [76, -7], [87, -14], [95, -29], [107, -34], [117, -25], [128, -20], [139, -5], [142, 9], [124, 14], [92, 14]].map(([x, y]) => [x, y + by]), ice = surf(CW, H); ice.poly(pts, ICE[3], LOOSE);
      const E = pts.map((a, i) => { const b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0], a[1], b[0], b[1], L, clamp(-(b[1] - a[1]) / L * 0.5 + (b[0] - a[0]) / L * 0.7, -1, 1)]; }), near = (x, y) => { let d = 1e9, l = 0; for (const [ax, ay, bx, b2, L, lt] of E) { const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (b2 - ay)) / (L * L), 0, 1), r = Math.hypot(x - ax - (bx - ax) * t, y - ay - (b2 - ay) * t); if (r < d) { d = r; l = lt; } } return [d, l]; };
      const au = surf(CW, H), hg = K.hoard(au, { x0: 82, x1: 134, top: (x) => by + 3 - 25 * Math.exp(-Math.pow((x - 107) / 12, 2)) + Math.sin(x * 0.6) * 0.8, foot: () => by + 11, clip: (x, y) => ice.is(x, y) && near(x, y)[0] > 4, seed: 12, mess: 0.45, light: () => 0.6, items: [['chest', 107, by - 4]] });
      const F = [[82, 2, 0.5], [94, -14, -0.4], [108, -24, 0.3], [104, 4, 0], [122, -12, -0.5], [128, 6, 0.25]].map(([x, y, t]) => [x, y + by, t]), cell = (x, y) => { let a = 0, b = 0, da = 1e9, db = 1e9; for (let i = 0; i < F.length; i++) { const dx = x - F[i][0], dy = (y - F[i][1]) * 0.7 + dx * 0.3, d = dx * dx + dy * dy; if (d < da) { db = da; b = a; da = d; a = i; } else if (d < db) { db = d; b = i; } } return [F[a][2], F[b][2], Math.sqrt(db) - Math.sqrt(da)]; };
      ice.each((x, y) => { const [d, l] = near(x + 0.5, y + 0.5), [t, t2, gp] = cell(x, y); let v = 3.7 + t * 0.7 + (vn(x / 10, y / 9, 3) - 0.5) * 0.9, c; if (d < 4) v = 4.8 + l * 1.2 + (d < 1.3 ? 1.4 : 0); else if (gp < 0.7) v = t > t2 ? 5.8 : 4.9; if (y > by + 6) v = Math.max(v, 4.6 + (y - by - 6) * 0.3); c = it(v);
        if (d >= 4 && au.is(x, y)) { const m = au.get(x, y), L = (m[0] * 0.4 + m[1] * 0.45 + m[2] * 0.15) / 255; c = mixc(L < 0.3 ? mixc(ICE[1], ICE[3], L / 0.3) : m, c, 0.32); } ice.put(x, y, c, LOOSE); }); // (gold seen through ice: its shadows blue, its lights still warm)
      snowcap(ice, { h: 2, seed: 9 }); lay(S, ice, { cast: 3, line: [26, 44, 84] }); for (const [x, y, n, w, a] of [[69, 11, 15, 6, -0.6], [63, 13, 9, 5, -0.95], [144, 12, 13, 6, 0.4]]) shard(S, x, by + y, n, w, a);
      K.landFoot(S, 'snow', { x0: 54, x1: 148, y: () => by + 14, n: 6, seed: 15 }); K.data.gl = hg.glints.filter(([x, y]) => ice.is(x, y) && au.is(x, y)); return S;
    },
    // the border: a low bank of ice blocks under snow, a taller one at each side of the way out
    yard(K) { const { by, STYLE } = K, Y = surf(K.YW, K.H), c = (K.data.c = K.court(K)), R = rng(77), bl = []; for (let u = -2; u < c.len + 30;) { const w = 11 + R() * 9; bl.push([u, w, 5.4 + R() * 2.4, (R() - 0.5) * 1.2]); u += w; } const bk = (u) => { let i = 0; while (i < bl.length - 1 && bl[i + 1][0] <= u) i++; return bl[i]; };
      const wall = (L) => { const q = surf(K.YW, K.H); lowWall(q, L, { t: 5, h: (p) => bk(p.u)[2] + (vn(p.u / 3, 3, 6) - 0.5), face: (p, z, h) => { const [u, w, , t] = bk(p.u), f = p.u - u; return z >= h - 1.4 - vn(p.u / 3, 9, 4) * 1.6 ? SNOW[z >= h - 1 ? 1 : 2] : it(4.4 + t * 0.6 - p.nx * 0.6 + (z / h - 0.4) * 1.2 + (f < 1 ? 1.4 : w - f < 1.1 ? -1.6 : 0)); }, top: (p, v) => SNOW[v > 1.4 ? 1 : 0] }); return q; };
      const block = (P, n) => { const x = Math.round(P.x), y = Math.round(P.y) + 3, q = surf(K.YW, K.H); q.poly([[x - 6, y], [x - 5, y - n + 3], [x - 1, y - n], [x + 4, y - n + 2], [x + 6, y]], (X, Z) => it(4.6 + (X < x - 2 ? 1.6 : X > x + 2 ? -0.9 : 0.3) + (vn(X / 4, Z / 5, 5) - 0.5)), WALL); snowcap(q, { h: 2 }); lay(Y, q, { cast: 2 }); };
      lay(Y, wall(c.far)); block(c.A, 13); lay(Y, wall(c.near), { cast: 2 }); block(c.B, 12); K.landFoot(Y, 'snow', { x0: 70, x1: 184, y: (x) => c.foot(x) + 3, n: 7, seed: 31 }); K.landFoot(Y, STYLE, { x0: 66, x1: 180, y: (x) => c.foot(x) + 5, n: 4, seed: 12 }); return Y; },
    back(K) { const c = K.data.c; return K.ground(K, (P, x0, g) => { K.floor(K, g, c, (x, y, d) => (vn(x / 9, y / 2.6, 9) > 0.62 ? [190, 208, 228] : d < 0.16 ? [212, 226, 240] : [228, 238, 247])); K.footShade(g, c.near, K.YX0 - x0); K.footShade(g, c.far, K.YX0 - x0); }); },
    live(K) { return K.glints(K.data.gl.map(([x, y]) => K.turn(x + K.X0, y)), { every: 9, max: 2 }); },
  });

  // ================================================================ THE BLUE DRAGON: an old gate in the sand
  // a plain arch in a worn sandstone wall, half drowned in its own sand; in its shade the hoard, a few neat stacks. Lightning came down here once:
  // one thin scar of glass runs down the stone and out into the sand, the only blue there is
  const GLASS = ['#2c4a60', '#47748c', '#6f9fb0', '#a4c8cc', '#d4e8e4'].map(RGB), SANDY = { dk: '#4a2e34', lt: '#fff0cc', kd: 0.72, kl: 0.42 }, SAND = mat('#c39a68', SANDY);
  const scar = (put, P) => { for (let i = 0; i + 1 < P.length; i++) { const [ax, ay] = P[i], [bx, by, w] = P[i + 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)))); for (let k = 0; k < n; k++) { const x = Math.round(ax + (bx - ax) * k / n), y = Math.round(ay + (by - ay) * k / n), up = Math.abs(by - ay) >= Math.abs(bx - ax); put(x, y, GLASS[w > 1 ? 4 : 3]); if (w > 1) put(up ? x + 1 : x, up ? y : y + 1, GLASS[2]); put(up ? x + w : x, up ? y : y + w, GLASS[0]); } } };
  // sand blown up against something: its upper line y(x), lit where it faces the light, a soft edge of ripples
  const dune = (S, x0, x1, y, foot, sd) => { const q = surf(S.w, S.h); for (let x = x0; x < x1; x++) { const t = Math.round(y(x)), sl = y(x + 3) - y(x - 3); for (let Y = t; Y <= foot(x); Y++) q.put(x, Y, at(SAND, 4.5 - clamp(sl * 0.22, -1, 1.2) + (Y === t ? 0.9 : 0) + (vn(x / 13, (Y + x * 0.12) / 2.6, sd) > 0.62 ? -0.8 : 0) - (Y - t) * 0.02), LOOSE); } lay(S, q, { line: at(SAND, 1.6) }); };

  G.Lairs.register('blue_dragon', {
    calm: { flat: 0.5, sat: 0.82, land: 0.14 },
    spr(K) {
      const { H, CW, STYLE, by } = K, S = surf(CW, H), A = mat('#b3875f', SANDY), B = mat('#a67a56', SANDY), C = mat('#c09670', SANDY), cx = 106, arc = K.archShape({ cx, sill: by + 3, hw: 18, spring: by - 20 });
      const top = (x) => by - 53 + Math.max(0, 80 - x) * 1.25 + (x > 132 ? 13 : 0) + (x > 146 ? 12 : 0) + (vn(x / 9, 1, 7) - 0.5) * 5, q = surf(CW, H);
      K.hole(q, { box: [84, by - 42, 128, by + 4], in: (x, y) => arc.d(x, y) < 1, cols: [[74, 54, 56], [60, 43, 50], [49, 35, 44], [40, 29, 39]], mat: B, reveal: 4, step: 4 });
      K.masonry(q, { box: [50, by - 62, CW, by + 6], in: (p, z) => z > top(p), whole: true, clip: (x, y) => arc.d(x, y) >= 0, mats: [[A, 0.6], [B, 0.4]], ch: [9, 10], bw: [16, 24], seed: 6, chip: 0.22, proud: 0, patch: 0.8, mort: 2.1, light: (x, y) => 0.2 - (x > 126 ? 0.5 : 0) });
      K.arch(q, { shape: arc, t: 8, n: 4, mat: C, seed: 9, jh: 11 }); K.landTops(q, STYLE, { amt: 0.6 });
      scar((x, y, c) => { if (q.is(x, y) === WALL) q.put(x, y, c); }, [[79, by - 60], [77, by - 47, 2], [81, by - 39, 2], [73, by - 27, 2], [75, by - 18, 2], [66, by - 4, 1]]);
      lay(S, q);
      K.stacks(S, { x0: 95, x1: 117, y: by - 3, rows: 2, hi: (x, r) => 6.4 - Math.abs(x - cx) * 0.26 - r * 2.4, mess: 0.2, seed: 3, light: () => -0.5 });
      dune(S, 44, CW, (x) => by + 3 - 16 * Math.exp(-Math.pow((x - 62) / 14, 2)) - 17 * (x > 118 ? 1 - Math.exp(-Math.pow((x - 118) / 20, 2)) : 0) + Math.max(0, 52 - x) * 0.6, (x) => by + 10 - Math.max(0, 60 - x) * 0.3, 5);
      K.landFoot(S, STYLE, { x0: 48, x1: 146, y: () => by + 11, n: 4, seed: 7 }); K.data.gl = [[cx - 1, by - 15]]; return S;
    },
    // the border: what is left of a low wall, a few worn blocks standing in the sand
    yard(K) { const { by, STYLE } = K, Y = surf(K.YW, K.H), c = (K.data.c = K.court(K)), A = mat('#b3875f', SANDY), B = mat('#a67a56', SANDY), near = (x) => c.foot(x) + 2;
      for (const [x, y, w, h, a, M] of [[c.A.x + 3, c.A.y + 2, 13, 9, 0.03, A], [c.B.x + 2, c.B.y + 2, 13, 9, -0.04, A], [82, near(82), 14, 6, 0.1, B], [101, near(101), 15, 7, 0.02, A], [122, near(122), 12, 5, -0.07, B], [142, near(142), 15, 7, 0.02, A], [163, near(163), 14, 6, -0.03, B], [181, near(181), 13, 7, 0.02, A]]) K.block(Y, x, y, w, h, a, M, x | 0, { cast: 2 });
      K.landTops(Y, STYLE, { amt: 0.6 }); Y.each((x, y) => { Y.m[y * K.YW + x] = WALL; }); K.landFoot(Y, STYLE, { x0: 66, x1: 180, y: (x) => near(x) + 1, n: 5, seed: 21 }); return Y; },
    back(K) { const c = K.data.c; return K.ground(K, (P, x0, g) => { const ox = K.YX0 - x0; K.floor(K, g, c, (x, y, d) => at(SAND, 4.2 + (vn(x / 14, (y + x * 0.1) / 2.6, 5) > 0.62 ? -0.8 : 0) + (hsh(x, y, 6) < 0.05 ? 0.9 : 0) - (d < 0.12 ? 0.7 : 0))); scar((x, y, q) => { g.fillStyle = `rgb(${q.join()})`; g.fillRect(x + ox, y, 1, 1); }, [[103, K.by + 10], [97, K.by + 14, 2], [100, K.by + 18, 1], [89, K.by + 24, 1]]); K.footShade(g, c.near, ox); }); },
    live(K) { return K.glints(K.data.gl.map(([x, y]) => K.turn(x + K.X0, y)), { every: 9, max: 1 }); },
  });
})();
