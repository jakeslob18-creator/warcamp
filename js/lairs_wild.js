// ===== WARCAMP — hideouts out of the wild (js/lairs.js: the kit, the registry): the phoenix's nest on its old altar, the spider queen's hollow =====
(() => {
  if (!G.Lairs) return;
  const { LOOSE, HOLE, WALL, clamp, rng, RGB, mixc, hsh, vn, mat, at, surf, lay } = G.Lairs.kit, TAU = Math.PI * 2, fr = (v) => v - Math.floor(v), c01 = (v) => clamp(v, 0, 1);
  const FIRE = ['#3a0f10', '#7a1c12', '#c83a16', '#ff7420', '#ffb23a', '#ffe27a', '#fffbd8'].map(RGB);

  // carved stone: h(x, y) -> [height, tones, extra tone] or null (nothing there): lit where it rises toward the lower right
  function relief(S, box, h, o = {}) { const [x0, y0, x1, y1] = box, w = x1 - x0 + 2, n = (y1 - y0 + 2) * w, Z = new Float32Array(n).fill(-9), C = new Array(n);
    for (let y = y0 - 1, i = 0; y <= y1; y++) for (let x = x0 - 1; x <= x1; x++, i++) { const v = h(x, y); if (v) { Z[i] = v[0]; C[i] = v; } }
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y - y0 + 1) * w + x - x0 + 1, c = C[i]; if (!c) continue; const a = Z[i - w - 1] < -8 ? Z[i] - 1.6 : Z[i - w - 1], b = Z[i + w + 1] < -8 ? Z[i] - 1.6 : Z[i + w + 1]; // (its outer edge falls away)
      S.put(x, y, at(c[1], 4 + clamp((Z[i] - a) * 1.1 + (b - Z[i]) * 1.1, -3, 3) + (c[2] || 0) + (hsh(x, y, 5) < 0.06 ? -0.8 : 0)), o.k || WALL); } }

  // a crooked branch, thick at its foot; char: burnt, with embers in its cracks (hot 0..1) and at its tip
  function bough(S, x0, y0, x1, y1, w, o = {}) { const sd = o.seed || 1, M = o.mat, pad = Math.ceil(w + 3 + (o.twigs ? Math.hypot(x1 - x0, y1 - y0) * 0.28 : 0)), bx = Math.round(Math.min(x0, x1)) - pad, by = Math.round(Math.min(y0, y1)) - pad;
    S.on(bx, by, Math.ceil(Math.abs(x1 - x0)) + pad * 2, Math.ceil(Math.abs(y1 - y0)) + pad * 2, (q) => { const R = rng(sd * 131 + 9);
      const go = (ax, ay, cx, cy, wd, lvl) => { const L = Math.hypot(cx - ax, cy - ay) || 1, ux = (cx - ax) / L, uy = (cy - ay) / L, s = ux < 0 ? 1 : -1, nx = -uy * s * -1, ny = ux * s, up = ny < 0 ? 1 : -1, bend = (R() - 0.5) * L * 0.22, sb = (R() * 1e5) | 0, P = [];
        for (let u = 0; u <= L; u += 0.5) { const t = u / L, k = bend * Math.sin(t * Math.PI) + (vn(u / 5, 1, sb) - 0.5) * 2.4 * (wd > 2 ? 1 : 0.6), r = Math.max(0.5, wd / 2 * (1 - t * 0.6) + (hsh(Math.floor(u / 4), 3, sb) < 0.2 ? 0.5 : 0)), X = ax + ux * u + nx * k, Y = ay + uy * u + ny * k; P.push([X, Y]);
          for (let v = -r; v <= r; v += 0.5) { const z = r < 0.8 ? 0.3 : v * up / r, ring = fr((u + v * 0.8) / 4.3 + hsh(1, 2, sb)) < 0.2, hot = o.hot && hsh(Math.floor(u / 1.7), Math.round(v), sb) < o.hot, tip = o.tip && lvl === 0 && L - u < 4; let c = at(M, 3.7 + z * 2.3 - (ring ? 1.3 : 0) + (o.df || 0)); if (hot || (tip && hsh(u | 0, Math.round(v), sb) < 0.75)) c = FIRE[tip && L - u < 1.6 ? 5 : hot && z > 0.4 ? 4 : 3]; q.put(X + nx * v, Y + ny * v, c, LOOSE); } }
        if (lvl < 2) for (let i = 0, n = o.twigs ? (lvl ? 1 : o.twigs) : 0; i < n; i++) { const t = 0.35 + R() * 0.5, p = P[Math.floor(t * (P.length - 1))], a = Math.atan2(uy, ux) + (R() < 0.5 ? -1 : 1) * (0.45 + R() * 0.5), l = L * (0.2 + R() * 0.2); go(p[0], p[1], p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l, Math.max(1, wd * 0.5), lvl + 1); } };
      go(x0 - bx, y0 - by, x1 - bx, y1 - by, w, 0); }, { cast: o.cast === undefined ? 2 : o.cast, line: o.line }); }

  // a moulted plume: quill at (x, y), heading a, curling by bend; down at its foot, gold, going to fire at the end, its vane split in places
  const PLUME = ['#fff3c0', '#ffd95a', '#f9b02c', '#ee7a20', '#cf3a1c', '#8c1a22'].map(RGB);
  function feather(S, x, y, a, len, wd, o = {}) { const sd = o.seed || 1, cuts = [0.3 + hsh(sd, 1, 2) * 0.12, 0.52 + hsh(sd, 2, 2) * 0.1, 0.74 + hsh(sd, 3, 2) * 0.08], Q = []; let X = x, Y = y, ax = x, ay = y, zx = x, zy = y;
    for (let u = 0; u < len; u += 0.5) { const t = u / len, A = a + (o.bend || 0) * (t * t * (1.6 + (o.curl || 0) * t * t) - 0.2); Q.push([X, Y, t, A]); ax = Math.min(ax, X); ay = Math.min(ay, Y); zx = Math.max(zx, X); zy = Math.max(zy, Y); X += Math.cos(A) * 0.5; Y += Math.sin(A) * 0.5; }
    const pad = Math.ceil(wd) + 2, bx = Math.floor(ax) - pad, by = Math.floor(ay) - pad;
    S.on(bx, by, Math.ceil(zx - ax) + pad * 2 + 2, Math.ceil(zy - ay) + pad * 2 + 2, (q) => { for (const [X1, Y1, t, A] of Q) { const dx = Math.cos(A), dy = Math.sin(A), s = -dx < 0 ? -1 : 1, nx = -dy * s, ny = dx * s, w = t < 0.18 ? 0 : wd * Math.min(1, (t - 0.18) * 4) * (t < 0.6 ? 0.7 + t * 0.5 : Math.pow(1 - (t - 0.6) / 0.4, 0.6));
        for (let v = -w; v <= w; v += 0.5) { const av = Math.abs(v), up = v * ny < 0, tb = t - av / len * 1.1; if (av > 0.8 && Math.min(Math.abs(tb - cuts[up ? 0 : 1]), Math.abs(tb - cuts[2] - (up ? 0.03 : 0))) * len < 0.75) continue; // (the barbs slant to the tip)
          const k = clamp((tb - 0.15) * 5.4 + (up ? -0.5 : 0.7) + (fr(tb * len / 2.2) < 0.35 ? 0.5 : 0), 0, 5); q.put(X1 - bx + nx * v, Y1 - by + ny * v, PLUME[Math.round(k)], LOOSE); } }
      for (const [X1, Y1, t] of Q) if (t < 0.8) q.put(X1 - bx, Y1 - by, t < 0.2 ? [255, 246, 214] : t < 0.55 ? PLUME[0] : PLUME[1], LOOSE); }, { line: [74, 16, 16], cast: o.cast === undefined ? 1 : o.cast }); }

  // small flames, a dozen pictures each, made once and played round (js/lairs.js draws them bar by bar: too dear for so many)
  const FN = 14, flameSheet = (s) => G.Lairs.kit.once('wf' + s, () => { const w = Math.max(1, Math.round(s * 0.55)), cw = w * 2 + 5, h = Math.ceil(s * 1.35) + 2, [c, g] = G.Art.canvas(cw * FN, h), C = ['#c8301a', '#ff7a1e', '#ffc23a', '#fff4b0'];
    for (let f = 0; f < FN; f++) { const p = f / FN * TAU; for (let i = -w; i <= w; i++) { const u = 1 - Math.abs(i) / (w + 0.7), b = s * u * (0.86 + 0.24 * Math.sin(p + i * 0.62) + 0.16 * Math.sin(p * 2 - i * 1.15)); if (b < 0.7) continue; const X = f * cw + w + 2 + Math.round(i + (b > s * 0.6 ? Math.sin(p) * 0.9 : 0)); for (let k = 0; k < 4; k++) { const q = Math.round(b * (1 - k * 0.27) - k * 0.4); if (q > 0) { g.fillStyle = C[k]; g.fillRect(X, h - q, 1, q); } } } } return { c, cw, h, w }; });
  const fires = (L) => { const P = L.map(([x, y, s], i) => { const q = flameSheet(s); return [q, (x - q.w - 2) | 0, (y - q.h) | 0, hsh(i, 2, 8) * FN, 15 + hsh(i, 3, 8) * 5]; }); return (ctx, t) => { for (let i = 0; i < P.length; i++) { const [q, x, y, a, v] = P[i]; ctx.drawImage(q.c, (((t * v + a) | 0) % FN) * q.cw, 0, q.cw, q.h, x, y, q.cw, q.h); } }; };

  // n points evenly along a border's run; and only its line stops bodies, not what rises from it
  const along = (run, n) => Array.from({ length: n }, (_, i) => run[Math.round(i * (run.length - 1) / (n - 1))]);
  const guard = (S, runs) => { S.each((x, y) => { S.m[y * S.w + x] = LOOSE; }); for (const run of runs) for (const q of run) for (let t = -3; t <= 0; t++) for (let i = -1; i <= 1; i++) { const x = Math.round(q.x) + i, y = Math.round(q.y) + t; if (S.is(x, y)) S.m[y * S.w + x] = WALL; } };

  // ================================================================ THE PHOENIX: a sun altar
  // two worn round steps, and on them its nest of charred boughs over living coals, the egg in it; behind, half sunk, a plain old sun-stone
  G.Lairs.register('phoenix', {
    calm: { flat: 0.55, sat: 0.76, land: 0.15 },
    spr(K) {
      const { H, CW, STYLE, by } = K, S = surf(CW, H), o = { dk: '#3a2028', lt: '#fff2d4', kd: 0.76, kl: 0.46 }, CUT = mat('#b98f66', o), PALE = mat('#c6a27a', o), ROCK = mat('#a57c5c', o), CHAR = mat('#46383a', { dk: '#140c10', lt: '#c4aca4' }), BARK = mat('#6a4a3a', { dk: '#1a0e0e', lt: '#dcb898' }), cx = 108;
      // ---- the sun-stone: a ring, a boss, blunt rays, all in the one stone
      const sy = by - 33, sun = surf(CW, H); relief(sun, [cx - 32, sy - 32, cx + 32, sy + 14], (x, y) => { const dx = x + 0.5 - cx, dy = y + 0.5 - sy, r = Math.hypot(dx, dy), a = (Math.atan2(dy, dx) + Math.PI) / TAU * 16, g = -(dx + dy) / 60; if (r < 8) return [3 + Math.sqrt(1 - r * r / 64) * 2, CUT, g]; if (r < 14) return [2, ROCK, g - 0.5]; if (r < 20) return [3.6 - Math.abs(r - 17) * 0.2, CUT, g]; const u = (r - 20) / 8.5, f = Math.abs(fr(a) - 0.5) * 2; return u < 1 && f < 0.86 - u * 0.5 && Math.floor(a) !== 5 ? [3 - f, PALE, g] : null; });
      K.landTops(sun, STYLE, { amt: 0.7 }); lay(S, sun, { cast: 3 });
      // ---- two round steps
      const step = (r, foot, h) => { const bow = 0.15, oy = foot - h - 12, f = foot - oy, d = surf(CW, f + 14), T = K.tower(d, { cx, r, foot: f, bow, brk: () => f - h, mats: [[CUT, 0.7], [ROCK, 0.3]], ch: [h, h], q: [f - h, f + h], bw: [14, 22], seed: r, chip: 0.25, proud: 0, patch: 0.7, mort: 2.1, light: () => 0.4 });
        d.ell(cx, f - h, r, bow * r, (x, y) => at(PALE, 4.7 + (vn(x / 11, y / 4, r) - 0.5) * 1.2 - c01((x - cx) / r) * 1.1), WALL); for (let x = Math.ceil(cx - r); x < cx + r; x++) { const y = T.at(Math.asin(clamp((x + 0.5 - cx) / r, -1, 1)) * r, f - h)[1], n = Math.max(0, (x - cx) / r); d.put(x, y, at(PALE, 6 - n * 2.4)); d.put(x, y + 1, at(PALE, 4.8 - n * 2.2)); d.tone(x, y + 2, -0.3); } K.landTops(d, STYLE, { amt: 0.5 }); S.stamp(d, 0, oy, { cast: 3 }); };
      step(47, by + 5, 9); step(35, by - 4, 8);
      // ---- the nest: boughs behind, coals, the egg, boughs woven before it
      const ny = by - 21, rx = 26, ry = 7, ell = (x, y) => Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - ny) / ry), R = rng(31), pick = () => (R() < 0.65 ? CHAR : BARK);
      for (const [a, l] of [[-2.8, 15], [-2.35, 17], [-0.75, 17], [-0.3, 15]]) { const X = cx + Math.cos(a) * rx * 0.72, Y = ny + Math.sin(a) * ry * 0.7 + 3; bough(S, X, Y, X + Math.cos(a) * l, Y + Math.sin(a) * l * 0.8 - 2, 4, { mat: pick(), seed: (R() * 999) | 0, twigs: 1, df: -0.3 }); }
      const nest = surf(CW, H); for (let y = ny - 8; y < ny + 17; y++) for (let x = cx - 28; x < cx + 28; x++) { const n = (x + 0.5 - cx) / rx, d = ell(x, y); if (d < 1) { const u = Math.floor((x + (Math.floor(y / 3) % 2) * 2.5) / 5), v = Math.floor(y / 3); nest.put(x, y, FIRE[clamp(Math.round(2.5 + (hsh(u, v, 8) - 0.5) * 1.8 - d * 1.5), 1, 3)], HOLE); } else if (n > -1 && n < 1 && y > ny && y < ny + 14 - Math.abs(n) * 4) nest.put(x, y, hsh(x >> 1, y >> 1, 6) < 0.25 ? FIRE[2] : CHAR[1], WALL); }
      lay(S, nest);
      const ex = cx, ey = ny - 3, EGG = ['#6a2c24', '#94482e', '#b8683a', '#d08a4c', '#e0aa6a', '#ecca92', '#f6e6be'].map(RGB), eg = surf(CW, H); for (let y = ey - 11; y <= ey + 8; y++) for (let x = ex - 8; x <= ex + 8; x++) { const b = (y + 0.5 - ey) / (y < ey ? 11 : 8), w = 7.2 * Math.sqrt(Math.max(0, 1 - b * b)) * (1 + Math.min(0, b) * 0.1), a = (x + 0.5 - ex) / (w || 1); if (Math.abs(a) > 1 || Math.abs(b) > 1) continue; eg.put(x, y, EGG[clamp(Math.round(4 - a * 1.5 - b * 1.3 + (vn(x / 2.4, y / 2.4, 4) > 0.72 ? -1 : 0)), 0, 6)], LOOSE); }
      lay(S, eg, { line: [74, 32, 26] });
      const L = []; for (let r = 0; r < 3; r++) for (let i = 0, n = 7 - r; i < n; i++) L.push([(i + 0.5 + (R() - 0.5) * 0.7) / n * 2 - 1, r / 2]); L.sort((a, b) => b[1] - a[1]);
      L.forEach(([q, u], i) => { const sq = Math.sqrt(Math.max(0.05, 1 - q * q)), x = cx + q * rx * (1 - u * 0.12), y = ny + 1 + ry * sq * (1 - u * 0.4) + u * 9, sl = clamp(-ry / rx * q / sq, -0.6, 0.6) + (i % 2 ? 1 : -1) * (0.12 + R() * 0.3), l = 7 + R() * 5, c = Math.cos(sl), z = Math.sin(sl); bough(S, x - c * l, y - z * l, x + c * l, y + z * l, 3.4, { mat: hsh(i, 3, 5) < 0.6 ? CHAR : BARK, seed: i * 7 + 3, cast: 0, df: 0.7 - u - Math.max(0, q) * 0.6, line: [28, 16, 18] }); });
      feather(S, cx - 21, by - 2, 2.7, 20, 2.3, { bend: -0.5, curl: 1, seed: 9 }); // one moulted plume on the step
      K.landFoot(S, STYLE, { x0: 58, x1: 148, y: (x) => by + 6 + 7 * Math.sqrt(Math.max(0, 1 - Math.pow((x - cx) / 50, 2))), n: 4, seed: 12 }); K.data.cx = cx; K.data.ny = ny; return S;
    },
    // the border: a low plain kerb, a rounded stone at each side of the way in
    yard(K) { const { by, STYLE } = K, S = surf(K.YW, K.H), c = (K.data.c = K.court(K)), o = { dk: '#3a2028', lt: '#fff2d4', kd: 0.76, kl: 0.46 }, CUT = mat('#b98f66', o), PALE = mat('#c6a27a', o);
      const kerb = (run) => { const q = surf(K.YW, K.H), hh = 5; for (let z = 0; z <= hh; z++) for (const p of run) { const b = Math.floor(p.u / 15), f = fr(p.u / 15), t = (hsh(b, 2, 6) - 0.5) * 1 - (f < 0.07 ? 2 : 0); for (let v = -2.2; v <= 2.2; v += 0.5) { const back = v * p.ny < 0; q.put(p.x + p.nx * v, p.y + p.ny * v * 0.62 - z, z === hh ? at(PALE, 5 + t + (back ? 0.7 : -0.2)) : at(CUT, 3.8 + t * 0.8 - p.nx * 0.7 * (v < 0 ? -1 : 1) - (z === 0 ? 1.2 : 0)), WALL); } } K.landTops(q, STYLE, { amt: 0.6, seed: 31 }); return q; };
      const stone = (P, h) => { const x = Math.round(P.x), y = Math.round(P.y) + 3, q = surf(K.YW, K.H); for (let z = 0; z < h; z++) { const w = z > h - 5 ? 5 * Math.sqrt(Math.max(0, 1 - Math.pow((z - h + 5) / 5.4, 2))) : 5; for (let i = Math.round(-w); i <= w; i++) q.put(x + i, y - z, at(CUT, 4.3 - i / 5 * 1.6 + (z > h - 4 ? 0.7 : z < 2 ? -0.8 : 0)), WALL); } K.landTops(q, STYLE, { amt: 0.7 }); lay(S, q, { cast: 2 }); };
      lay(S, kerb(c.far)); stone(c.A, 13); lay(S, kerb(c.near), { cast: 2 }); stone(c.B, 12); K.landFoot(S, STYLE, { x0: 68, x1: 180, y: (x) => c.foot(x) + 4, n: 5, seed: 14 }); return S; },
    back(K) { const c = K.data.c, F = mat('#a8866a', { dk: '#3a2430', lt: '#f4e0c0', kd: 0.7, kl: 0.4 }); return K.ground(K, (P, x0, g) => { K.floor(K, g, c, (x, y) => at(F, 3.6 + (vn(x / 10, y / 3, 8) - 0.5) * 1.8 + (hsh(x, y, 6) < 0.05 ? 0.9 : 0))); K.footShade(g, c.near, K.YX0 - x0); K.footShade(g, c.far, K.YX0 - x0); }); },
    live(K) { const { X0, data: { cx, ny: n0 } } = K, [x, ny] = K.turn(X0 + cx, n0); return K.many(K.pulse(x, ny - 2, 24, '255,150,70', 0.13, 0.4), fires([[x - 11, ny - 3, 6], [x + 10, ny + 4, 7]]), K.embers({ x, y: ny - 4, w: 22, n: 3, rise: 44, cols: ['#ffc870', '#f09040', '#b85028'], seed: 3 })); },
  });

  // ================================================================ THE SPIDER QUEEN: a web-choked hollow
  // a low fan of dark basalt columns; in the cleft between them the funnel of her web, a few eggs in the corner, one thing wound in silk that still moves

  // six-sided columns: map(x, y) -> [p across, q down]; cols [[p0, w, top, tone]...] side by side; each shows its lit left, its front, its dark right face, its joints, its top
  function basalt(S, o) { const { map, cols, mat: M, light, clip, seed = 1 } = o, k = o.k || WALL, [x0, y0, x1, y1] = o.box || [0, 0, S.w, S.h], P0 = cols[0][0], N = Math.ceil(cols[cols.length - 1][0] + cols[cols.length - 1][1] - P0), id = new Int16Array(N * 4), Q0 = Math.min(...cols.map((c) => c[2])) - 8, QN = 420, J = cols.map((c, i) => { const R = rng(seed * 91 + i * 17), d = new Int8Array(QN), sg = new Float32Array(QN); let q = Math.round(c[2] - Q0 + 5 + R() * 16), v = 0; for (let t = 0; t < QN; t++) { if (t === q) { d[t] = 1; if (t + 1 < QN) d[t + 1] = 2; v = (R() - 0.5) * 1.3; q += 9 + Math.round(R() * 24); } sg[t] = v; } return [d, sg]; });
    cols.forEach((c, i) => { for (let t = Math.round((c[0] - P0) * 4); t < (c[0] + c[1] - P0) * 4 && t < id.length; t++) id[t] = i; });
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { if (clip && !clip(x, y)) continue; const [p, q] = map(x, y), t = Math.floor((p - P0) * 4); if (t < 0 || t >= id.length) continue; const n = id[t], c = cols[n], i = p - c[0], w = c[1], u = i / w, ch = u < 0.34 ? (0.34 - u) * 7 : u > 0.76 ? (u - 0.76) * 10 : 0, a = q - c[2] + ch; if (q < c[2] - 5.6 + ch * 1.15) continue;
      let v; if (a < 0) v = 7.9 - u * 1.6 + (hsh(x, y, seed) < 0.14 ? -1 : 0) + c[3] * 0.5; // its top
      else { const z = Math.min(QN - 1, Math.max(0, Math.floor(q + ch - Q0))), d = J[n][0][z]; v = (u < 0.34 ? 5.1 : u < 0.76 ? 3.8 : 2.2) + c[3] + J[n][1][z] * (u < 0.76 ? 1 : 0.5) + (vn(p * 0.8, q / 15, seed) - 0.5) * 1.7 + (hsh(x, y, seed + 2) < 0.06 ? -1 : 0);
        if (i < 1) v += 1.1; else if (i > w - 1.05) v = 0.5; else if (u >= 0.34 && u < 0.34 + 1 / w) v += 0.7; if (a < 1) v += 0.4; else if (a < 2.2) v -= 1.1; if (d === 1) v -= 2; else if (d === 2) v += 1.1; if (d && hsh(n, z >> 1, seed + 5) < 0.3 && (u < 0.2 || u > 0.7)) v -= 1.6; }
      S.put(x, y, at(M, v + (light ? light(x, y) : 0)), k); } }

  const SILK = mat('#a9a7c0', { dk: '#1c1630', lt: '#ffffff', kl: 0.95 }), SACK = ['#3a2c3c', '#7c6a62', '#bca684', '#e6d8a6', '#f8f2cc', '#ffffff'].map(RGB);
  // something wound in silk: half its width in each row; the turns cross over it
  const wrapped = (q, x, y, prof, o = {}) => { for (let j = 0; j < prof.length; j++) { const w = prof[j], mid = x + (o.lean || 0) * j; for (let X = Math.floor(mid - w); X <= mid + w; X++) { const n = (X + 0.5 - mid) / (w + 0.4); if (Math.abs(n) > 1) continue; const b1 = fr((j + n * 2.6 + vn(j / 5, 1, 3) * 2) / 4.2), b2 = fr((j - n * 3.4) / 7.3), slope = (prof[Math.min(prof.length - 1, j + 1)] - prof[Math.max(0, j - 1)]) * 0.5; let v = 4.7 - n * 2 - Math.max(0, n - 0.4) * 2.2 + slope * 0.8 - (j / prof.length) * 0.7; if (b1 < 0.26) v -= 1.7; else if (b1 < 0.5) v += 0.8; if (b2 < 0.13) v += 1.5; const c = at(SILK, v), th = o.through && o.through(X - x, j); q.put(X, y + j, th && b1 > 0.25 && b2 > 0.12 ? mixc(c, th, 0.55) : c, LOOSE); } } };
  // threads (thin, half clear, with a little shade under them so that they show on snow too), drawn on the finished picture
  const threads = (g, w, h) => { const im = g.getImageData(0, 0, w, h), d = im.data, mix = (x, y, r, gr, b, a) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const j = (y * w + x) * 4, A = d[j + 3] / 255, o = a + A * (1 - a), k = a / o; d[j] += (r - d[j]) * k; d[j + 1] += (gr - d[j + 1]) * k; d[j + 2] += (b - d[j + 2]) * k; d[j + 3] = o * 255; }, px = (x, y, a) => { mix(x, y + 1, 20, 14, 34, a * 0.34); mix(x, y, 236, 236, 250, a); }, done = () => g.putImageData(im, 0, 0);
    const th = (x0, y0, x1, y1, sag = 0, a = 0.7, sx = 0) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) + Math.abs(sag) * 0.8)); let lx = 1e9, ly = 1e9; for (let i = 0; i <= n; i++) { const t = i / n, k = 4 * t * (1 - t), X = Math.round(x0 + (x1 - x0) * t + sx * k), Y = Math.round(y0 + (y1 - y0) * t + sag * k); if (X === lx && Y === ly) continue; lx = X; ly = Y; px(X, Y, a); } };
    // a wheel: threads from its middle to where it is tied, turns between them that sag to the middle; gap(i, k): torn there
    const wheel = (cx, cy, pts, n, a = 0.7, gap) => { for (const [x, y] of pts) th(cx, cy, x, y, 0, a); const f0 = 0.12; for (let k = 1; k <= n; k++) { const f = f0 + (1 - f0) * k / (n + 0.6); for (let i = 0; i < pts.length; i++) { const A = pts[i], B = pts[(i + 1) % pts.length]; if (gap && gap(i, k)) continue; const x0 = cx + (A[0] - cx) * f, y0 = cy + (A[1] - cy) * f, x1 = cx + (B[0] - cx) * f, y1 = cy + (B[1] - cy) * f, mx = (x0 + x1) / 2, my = (y0 + y1) / 2; th(x0, y0, x1, y1, (cy - my) * 0.16, a * (0.55 + 0.3 * (k % 2)), (cx - mx) * 0.16); } } };
    return { mix, th, wheel, done }; };

  const QUEEN = { flat: 0.55, sat: 0.8, land: 0.17 };
  G.Lairs.register('spider_queen', {
    calm: QUEEN,
    spr(K) {
      const { H, CW, STYLE, by } = K, S = surf(CW, H), ROCK = mat('#625c74', { dk: '#1a1624', lt: '#dcd4e6', kd: 0.8, kl: 0.46 }), R = rng(77), PQ = [0, 0], cols = [];
      // ---- the fan: columns that lean out from a point deep below, lower toward its sides
      const FX = 108, FY = by + 138, RR = 200, fan = (x, y) => { const dx = x + 0.5 - FX, dy = FY - y; PQ[0] = Math.atan2(dx, dy) * RR; PQ[1] = -Math.hypot(dx, dy); return PQ; }, jag = [0, -6, 4, -3, 6, -4, 2, -7, 3, -2, 5];
      for (let p0 = -58, i = 0; p0 < 66; i++) { const w = 9 + R() * 3.4, m = p0 + w / 2; cols.push([p0, w, -(207 - Math.pow(Math.abs(m + 2) / 58, 2) * 50) + jag[i % jag.length], (R() - 0.5) * 0.6]); p0 += w; }
      const brow = cols.map(([p, w]) => { const m = Math.abs(p + w / 2) / 26; return m > 1 ? 1e9 : -(138 + 52 * Math.pow(1 - Math.pow(m, 2.1), 0.8)) + (R() - 0.5) * 5; }), colAt = (p) => cols.findIndex(([a, w]) => p >= a && p < a + w), rock = surf(CW, H);
      const In = (x, y) => { if (y > by + 3) return false; const [p, q] = fan(x, y), i = colAt(p); if (i < 0) return false; const u = (p - cols[i][0]) / cols[i][1], c = u < 0.34 ? (0.34 - u) * 6 : u > 0.76 ? (u - 0.76) * 8 : 0; return q > brow[i] - c; };
      basalt(rock, { map: fan, cols, mat: ROCK, seed: 11, box: [44, by - 86, CW, by + 3], clip: (x, y) => y <= by + 2, light: (x) => 0.1 - (x > 142 ? 0.4 : 0) });
      const box = [78, by - 62, 138, by + 4], TX = 108, TY = by - 21; K.hole(rock, { box, in: In, cols: [[52, 46, 66], [42, 36, 56], [34, 28, 47], [27, 22, 39]], mat: ROCK, reveal: 0, step: 3 });
      // ---- her web: a horn of silk from the cleft's edges down to the throat
      const NA = 180, NS = 18, RB = new Float32Array(NA); for (let i = 0; i < NA; i++) { const a = i / NA * TAU; let r = 5; while (r < 60 && In(Math.round(TX + Math.cos(a) * r - 0.5), Math.round(TY + Math.sin(a) * r - 0.5))) r += 0.5; RB[i] = r; }
      const rb = (a) => { let m = 0; const c = a / TAU * NA; for (let j = -5; j <= 5; j++) m += RB[((Math.round(c + j) % NA) + NA) % NA]; return m / 11 + 1; }, WEB = ['#1c1726', '#292336', '#3a334b', '#514a64', '#6f6984', '#8f8aa4', '#b2aec4', '#d2d0de'].map(RGB);
      for (let y = box[1]; y < box[3]; y++) for (let x = box[0]; x < box[2]; x++) { if (rock.is(x, y) !== HOLE) continue; const dx = x + 0.5 - TX, dy = y + 0.5 - TY, r = Math.hypot(dx, dy), a = (Math.atan2(dy, dx) + TAU) % TAU, rho = r / rb(a), q = a / TAU * NS + (1 - rho) * 1.2, f = q - Math.floor(q); if (rho < 0.24) { rock.put(x, y, WEB[rho > 0.2 ? 1 : 0], HOLE); continue; }
        const ln = fr(Math.pow(rho, 0.8) * 5.4 + Math.sin(f * Math.PI) * 0.4), wd = 5.4 / Math.max(8, rb(a)); let v = 0.8 + Math.pow(rho - 0.2, 1.1) * 3.6 + Math.cos(a - 0.9) * 0.5; if (Math.min(f, 1 - f) * TAU / NS * r < 0.5) v += 1.7; else if (ln < wd * 1.1) v += 1.2; rock.put(x, y, at(WEB, Math.min(v, 5.6)), HOLE); }
      K.landTops(rock, STYLE); lay(S, rock, { cast: 4 });
      // ---- two broken columns, her eggs in the corner
      const stub = (x, w, top, bot) => { const ox = x - 2, oy = top - 9, q = surf(w + 4, bot - oy); basalt(q, { map: (X, Y) => { PQ[0] = X + ox + 0.5; PQ[1] = Y + oy; return PQ; }, cols: [[x, w, top, 0]], mat: ROCK, seed: 20 + x, clip: (X, Y) => { const u = (X - 1.5) / w; return Y + oy < bot - (u < 0.34 ? (0.34 - u) * 6 : u > 0.76 ? (u - 0.76) * 8 : 0); } }); K.landTops(q, STYLE, { amt: 1.1, seed: 11 + x }); S.stamp(q, ox, oy, { cast: 3 }); }; stub(58, 10, by - 13, by + 5); stub(68, 9, by - 5, by + 7);
      const sac = (x, y, r) => S.on(x - r - 2, y - r * 2 - 3, r * 2 + 5, r * 2 + 6, (q) => { const c = r + 2, m = r * 1.1 + 2; q.ell(c, m, r, r * 1.12, (X, Y) => { const a = (X + 0.5 - c) / r, b = (Y + 0.5 - m) / r; return at(SACK, 2.6 - a * 0.9 - b * 0.9); }, LOOSE); q.put(c - r * 0.4, m - r * 0.55, SACK[4], LOOSE); }, { cast: 1, line: [44, 36, 48] }); sac(137, by + 1, 5); sac(146, by + 5, 6); sac(129, by + 6, 4);
      K.landFoot(S, STYLE, { x0: 54, x1: 100, y: () => by + 9, n: 3, seed: 6 });
      // ---- a few threads over it (half clear, on the finished picture)
      const [c, g] = G.Art.canvas(CW, H), T = threads(g, CW, H), top = (x) => { for (let y = 0; y < H; y++) if (S.is(x, y)) return y; return by; }; S.over = c;
      for (let i = 0; i < NS; i++) { const a = i / NS * TAU, r = rb(a); if (Math.sin(a) > 0.4) continue; const l = 5 + hsh(i, 7, 3) * 9; T.th(TX + Math.cos(a) * (r - 1), TY + Math.sin(a) * (r - 1), TX + Math.cos(a) * (r + l), TY + Math.sin(a) * (r + l), 0, 0.4); }
      for (const [x, x1, y1] of [[63, 50, by + 11], [73, 57, by + 14]]) T.th(x, top(x) + 1, x1, y1, 2, 0.4); for (let i = 0; i < 6; i++) T.th(TX - 8 + i * 4, by + 2, TX - 26 + i * 10, by + 12 - Math.abs(i - 2.5), 0, 0.34); T.done(); return S;
    },
    // the border: a few stakes and long bones driven into the ground, slung together with silk
    yard(K) { const { by, STYLE, BONE } = K, S = surf(K.YW, K.H), c = (K.data.c = K.court(K)), WOOD = mat('#6a564c', { dk: '#1c1216', lt: '#dcc8b4' }), INK = [40, 32, 48];
      const femur = (x, y, h, lean) => S.on(x - 9, y - h - 4, 19, h + 7, (q) => { for (let j = 0; j <= h; j++) { const t = j / h, X = 9 + lean * t, w = t > 0.84 ? 2.9 : t > 0.7 ? 1.9 : 1.5; for (let i = Math.round(X - w); i <= X + w; i++) { if (t > 0.94 && Math.abs(i - X) < 0.8) continue; q.put(i, h + 3 - j, at(BONE, 4.4 - (i - X) / w * 1.5 - (t < 0.1 ? 1 : 0)), LOOSE); } } }, { cast: 2, line: INK });
      const rope = (A, B2, w, sag) => { const n = Math.ceil(Math.hypot(B2[0] - A[0], B2[1] - A[1]) * 1.4), x0 = Math.round(Math.min(A[0], B2[0])) - 3, y0 = Math.round(Math.min(A[1], B2[1])) - 3; S.on(x0, y0, Math.ceil(Math.abs(A[0] - B2[0])) + 8, Math.ceil(Math.abs(A[1] - B2[1]) + sag) + 9 + w, (q) => { for (let i = 0; i <= n; i++) { const t = i / n, X = Math.round(A[0] + (B2[0] - A[0]) * t) - x0, Y = Math.round(A[1] + (B2[1] - A[1]) * t + sag * 4 * t * (1 - t)) - y0; for (let j = 0; j < w; j++) q.put(X, Y + j, at(SILK, (j ? 4 : 5.4) - (fr((X + j * 1.5) / 4.2) < 0.28 ? 0.9 : 0)), LOOSE); } }, { line: INK }); };
      [c.far, c.near].forEach((run, k) => { const L = along(run, k ? 6 : 2).map((q, i) => { const gate = k ? i === 0 : i === 1; return { x: Math.round(q.x), y: Math.round(q.y) + 1, h: gate ? 14 : 9 + Math.round(hsh(i, k, 5) * 3), lean: gate ? 1 : (hsh(i, k, 7) - 0.5) * 5, gate }; });
        for (let i = 1; i < L.length; i++) { const A = L[i - 1], B2 = L[i]; rope([A.x, A.y - 2], [B2.x, B2.y - 2], 2, 0.5); rope([A.x + A.lean * 0.6, A.y - A.h * 0.6], [B2.x + B2.lean * 0.6, B2.y - B2.h * 0.6], 2, 2); } L.forEach(({ x, y, h, lean, gate }, i) => { if (gate || i % 2) femur(x, y, h, lean); else bough(S, x, y, x + lean, y - h, 4, { mat: WOOD, seed: i * 5 + 4 + k, cast: 2, line: INK }); }); });
      K.landTops(S, STYLE, { amt: K.SNOWY ? 0.75 : 0.3, seed: 9 }); guard(S, [c.far, c.near]); K.landFoot(S, STYLE, { x0: 70, x1: 180, y: (x) => c.foot(x) + 4, n: 4, seed: 21 }); return S; },
    back(K) { const c = K.data.c, E = mat('#5c5460', { dk: '#201a28', lt: '#d8d0dc', kd: 0.7, kl: 0.4 }); return K.ground(K, (P, x0, g) => { K.floor(K, g, c, (x, y) => at(E, 3.2 + (vn(x / 9, y / 3, 6) - 0.5) * 1.8 + (hsh(x, y, 8) < 0.05 ? 0.9 : 0))); K.footShade(g, c.near, K.YX0 - x0); }); },
    // what hangs in the cleft gives one short kick now and then
    live(K) { const { X0, by } = K, q = surf(13, 17); wrapped(q, 6, 1, Array.from({ length: 14 }, (_, j) => Math.max(0.7, 4 * Math.pow(Math.sin(Math.PI * Math.pow((j + 0.6) / 14.4, 0.7)), 0.8)))); K.quiet(q, K.STYLE, QUEEN); const im = q.bake(), [x, y] = K.turn(X0 + 119, by - 33).map(Math.round); return (ctx, t) => { const h = t % 9, k = h < 0.7 ? Math.round(Math.sin(h * 22) * 1.4 * (1 - h / 0.7)) : 0; ctx.fillStyle = '#8f8aa4'; ctx.fillRect(x, y - 9, 1, 10); ctx.drawImage(im, 0, 0, im.width, 8, x - 6, y, im.width, 8); ctx.drawImage(im, 0, 8, im.width, im.height - 8, x - 6 + k, y + 8, im.width, im.height - 8); }; },
  });
})();
