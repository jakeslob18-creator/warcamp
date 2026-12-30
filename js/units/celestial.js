// ===== WARCAMP — celestial & aberration family: Angels (Deva, Planetar, Solar), the Phoenix,
// and the Aberrations (Gibbering Mouther, Skull Hermits, Gibbet Squid → Gallows Squid → Hanging Judge, Mindspinner, Brood Wyrm).
// Unit data, sprite generators and ability / passive code. See CONTRACT.md.
(() => {
  const A = G.Art, sh = A.shade; let K = G.SCALE; // (let: shrunk() draws a big one at a smaller scale)
  const shrunk = (key, tier, fn) => { const k0 = K; K = k0 * G.artScale(key, tier); try { return fn(); } finally { K = k0; } };
  const PI = Math.PI;
  const GOLD = '#f2c44a', GOLD_D = '#a87a1c', WHITE = '#fffaf0', RADIANT = '#fff2a8';

  // ---------- drawing toolkit (base units, scaled by G.SCALE) ----------
  function cv(w, h) { const [c, g] = A.canvas(Math.ceil(w * K), Math.ceil(h * K)); g.scale(K, K); return [c, g, A.pen(g)]; }
  // 3-tone ball: shadow base, mid body, top-left highlight
  function ball(P, x, y, rx, ry, col, hl = 0.3) {
    P.e(x, y, rx, ry, sh(col, -0.3));
    P.e(x - rx * 0.1, y - ry * 0.12, rx * 0.86, ry * 0.84, col);
    P.e(x - rx * 0.36, y - ry * 0.4, rx * 0.36, ry * 0.3, sh(col, hl));
  }
  function limb(P, x1, y1, x2, y2, w, col) { P.l(x1, y1, x2, y2, w, sh(col, -0.3)); P.l(x1 - w * 0.12, y1 - w * 0.14, x2 - w * 0.12, y2 - w * 0.14, w * 0.62, col); }
  // post-finish glow: stepped soft discs (pixel friendly), additive
  function glow(c, x, y, r, col, a = 0.5) {
    const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.fillStyle = col;
    for (let i = 3; i >= 1; i--) { g.globalAlpha = a * (0.16 + (3 - i) * 0.17); g.beginPath(); g.arc(Math.round(x * K), Math.round(y * K), Math.max(1, r * K * i / 3), 0, 7); g.fill(); }
    g.restore();
  }
  function px(c, x, y, col, w = 1, h = 1) { const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = col; g.fillRect(Math.round(x * K), Math.round(y * K), Math.max(1, Math.round(w * K)), Math.max(1, Math.round(h * K))); g.restore(); }
  // ---------- wings of feather with a body to them (G.Plumage): the angels' here and in every view of js/eight/winged.js, the great birds' too ----------
  // A wing is worked out in space: upper arm, forearm and hand (thick with muscle, thinning to the fingers), flight feathers that
  // bend along their length, and three rows of coverts lying over their roots like roof tiles. Each piece is rounded and lit from
  // the top left, what lies under another is in its shade, and the wing is turned a little about its own length wherever it would
  // be seen edge on, so from no side and at no moment of the beat does it thin to a sheet of paper.
  //   Plumage.wing(o, V) -> { x0, y0, w, h, d (its pixels), tips, segs, root, at(t): the arm on the canvas }, canvas px from the feet; V: a view of js/eight.js
  //   o: side 1 right (near, from the side) / -1 left, root [ahead, right, up] px, len: shoulder to the longest tip, W, D: the beat
  //   (+1 raised .. -1 lowered; +1 going down, -1 up, 0 held), sweep: how far it is swept back, pitch: how flat it lies (0 upright, as an angel's; 1.4 level, as a bird's),
  //   hi, mid, lo: its heights (radians), fold: standing, the wings put away; far: the one turned from you; C: its colours (Plumage.colours)
  const Plumage = (() => {
    const TL = 0.34, rgb = (hx) => { const [r, g, b] = A.hex(hx); return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0; }, mix = (a, b, t) => { const p = A.hex(a), q = A.hex(b); return '#' + p.map((v, i) => Math.max(0, Math.min(255, Math.round(v + (q[i] - v) * t))).toString(16).padStart(2, '0')).join(''); };
    const lp = (a, b, t) => a + (b - a) * t, cl = (v, a, b) => Math.max(a, Math.min(b, v)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
    const tab = (T, t) => { for (let i = 1; i < T.length; i++) if (t <= T[i][0]) return lp(T[i - 1][1], T[i][1], (t - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; };
    // eight tones of a colour, deep shade to full light; o.lite, o.deep: what its lights and its shades lean to
    const tones = (c, o = {}) => { const L = o.lite || '#ffffff', D = o.deep || '#1c1420'; return [mix(c, D, 0.8), mix(c, D, 0.58), mix(c, D, 0.38), mix(c, D, 0.18), c, mix(c, L, 0.4), mix(c, L, 0.72), L]; };
    const COL = new Map(), dimOf = (T, k, c) => T.map((v) => mix(v, c, k));
    // o: feather, tip (the ends of the primaries), cov, arm: colours or ready tones; band: a ring at the wrist; bars: across the greater coverts; line: its outline
    function colours(id, o) { let q = COL.get(id); if (q) return q; const T = (v, d) => (v ? (Array.isArray(v) ? v : tones(v, o)) : d), f = T(o.feather), set = [f, T(o.tip, f), T(o.cov, f), T(o.arm, T(o.cov, f)), T(o.band, null), T(o.bars, null), T(o.end, T(o.tip, f))], line = o.line || '#2e2822', sh0 = o.shade || '#5a5068';
      const face = (far, under) => set.map((R) => (R ? dimOf(far ? dimOf(R, 0.24, sh0) : R, under ? 0.07 : 0, sh0).map(rgb) : null)); q = { near: [face(0, 0), face(0, 1)], far: [face(1, 0), face(1, 1)], line: rgb(line) }; COL.set(id, q); return q; }
    let N0 = 0, TN, LY, KD, DR; const room = (n) => { if (N0 < n) { N0 = n * 1.5 | 0; TN = new Float32Array(N0); LY = new Uint8Array(N0); KD = new Uint8Array(N0); DR = new Uint8Array(N0); } LY.fill(0, 0, n); }; // (tone, which layer, which colour, which way its feather runs)
    function wing(o, V) {
      const sd = o.side, L = o.len, vw = unit([V.s * 0.94, V.c * 0.94, TL]), ex = [V.c, -V.s, 0], ey = [V.s * TL, V.c * TL, -1], pr = (p) => [dot(p, ex), dot(p, ey)], S0 = o.root, D = o.D || 0, W = cl(o.W || 0, -1, 1), up = [0, 0, 1];
      // the beat: every part of the wing follows the one before it a little late (b: how late); drawn in on the way up, spread wide on the way down
      const q0 = Math.asin(W), ph = D > 0 ? PI - q0 : q0, run = D || Math.abs(W) > 0.9, beat = (b) => (run ? Math.sin(ph - b * (o.lag == null ? 1 : o.lag)) : W), hi = o.hi == null ? 1.02 : o.hi, mid = o.mid == null ? 0.08 : o.mid, lo = o.lo == null ? -0.7 : o.lo, elev = (w) => (w > 0 ? mid + (hi - mid) * w : mid + (mid - lo) * w), x = o.flex != null ? o.flex : run ? cl(0.14 + 0.62 * Math.cos(ph), 0, 0.72) : 0.12;
      const th = o.sweep || 0, P = [-Math.sin(th), sd * Math.cos(th), 0], cp = Math.cos(o.pitch || 0), sp = Math.sin(o.pitch || 0); let tw = 0;
      const frame = (e) => { const c = Math.cos(e), s = Math.sin(e), a = [P[0] * c, P[1] * c, s], b0 = add([-1, 0, 0], a, a[0]), bl = Math.hypot(...b0), b = bl > 0.15 ? unit(b0) : [0, 0, 0]; let q = [(P[0] * s) * cp + b[0] * sp, (P[1] * s) * cp + b[1] * sp, -c * cp + b[2] * sp]; q = unit(add(q, a, -dot(q, a))); if (tw) { const r = cross(a, q); q = add([q[0] * Math.cos(tw), q[1] * Math.cos(tw), q[2] * Math.cos(tw)], r, Math.sin(tw)); } let n = cross(a, q); if (sd < 0) n = [-n[0], -n[1], -n[2]]; return { a, q, n }; }; // (a: out along it, q: toward its trailing edge, n: out of its back)
      const fold = !!o.fold; let base, curve, armAt, armR, rows, NF, wide, under = false;
      if (!fold) {
        { const F = frame(elev(W)), a2 = pr(F.a), l = Math.hypot(...a2) || 1, br = (v) => { const p = pr(v); return (a2[0] * p[1] - a2[1] * p[0]) / l; }, m = (o.broad == null ? 0.62 : o.broad) * Math.min(1, l * 1.6), A1 = br(F.q), B1 = br(cross(F.a, F.q)), R = Math.hypot(A1, B1), f0 = Math.atan2(B1, A1); // never edge on: turned about its length just as far as it takes
          if (Math.abs(A1) < m && R > 0.01) { const k = Math.acos(Math.min(1, m / R)), T = []; for (const j of [0, PI, -PI]) for (const s of [-1, 1]) T.push(f0 + j + s * k); tw = T.map((t) => Math.atan2(Math.sin(t), Math.cos(t))).filter((t) => !o.face || Math.sign(R * Math.cos(t - f0)) === o.face).sort((a, b) => Math.abs(a) - Math.abs(b))[0] || 0; } }
        const fr = new Map(), F = (b) => { const k = Math.round(b * 40); let f = fr.get(k); if (!f) fr.set(k, (f = frame(elev(beat(k / 40))))); return f; }, dir = (f, a) => [0, 1, 2].map((i) => f.a[i] * Math.cos(a) + f.q[i] * Math.sin(a)); under = dot(F(0.1).n, vw) < 0;
        const g = o.grip || 1, a0 = lp(0.38, 0.72, x), a1 = lp(-0.2, -0.72, x), a2 = lp(0.1, 0.56, x), pS = S0, pE = add(pS, dir(F(-0.3), a0), 0.17 * L), pW = add(pE, dir(F(-0.05), a1), 0.22 * L), pH = add(pW, dir(F(0.25), a2), 0.115 * L);
        const K = [pS, pE, pW, pH], cr = (u) => { u = cl(u, 0, 2.999); const i = u | 0, t = u - i, p = [K[Math.max(0, i - 1)], K[i], K[i + 1], K[Math.min(3, i + 2)]], t2 = t * t, t3 = t2 * t; return [0, 1, 2].map((j) => 0.5 * (2 * p[1][j] + (p[2][j] - p[0][j]) * t + (2 * p[0][j] - 5 * p[1][j] + 4 * p[2][j] - p[3][j]) * t2 + (3 * p[1][j] - p[0][j] - 3 * p[2][j] + p[3][j]) * t3)); };
        // t: 0 the tip of the hand .. 0.4 the wrist .. 0.78 the elbow .. 1 the shoulder
        armAt = (t) => cr(t < 0.4 ? 3 - t / 0.4 : t < 0.78 ? 2 - (t - 0.4) / 0.38 : 1 - (t - 0.78) / 0.22); armR = (t) => L * g * tab([[0, 0.022], [0.2, 0.04], [0.38, 0.058], [0.5, 0.05], [0.66, 0.056], [0.8, 0.054], [0.92, 0.066], [1, 0.062]], t);
        const an = (t) => tab([[0, a2 - 0.06], [0.4, lp(1.16, 0.98, x) + (D > 0 ? 0.08 : 0)], [0.78, lp(1.56, 1.5, x)], [1, 1.95]], t), ln = (t) => L * tab([[0, 0.56], [0.08, 0.64], [0.18, 0.63], [0.3, 0.55], [0.42, 0.46], [0.6, 0.41], [0.78, 0.37], [1, 0.25]], t) * (o.deep || 1), late = (t) => 0.3 - 0.6 * t;
        curve = (t) => { const p0 = armAt(t), a = an(t), l = ln(t), f0 = F(late(t)), f1 = F(late(t) + 0.55), p1 = add(add(p0, dir(f0, a), l * 0.52), f0.n, l * 0.05), p2 = add(add(p1, dir(f1, a + 0.1 * (1 - t)), l * 0.48), f1.n, -l * (0.13 + (o.camber || 0))); return [p0, p1, p2, l]; };
        NF = o.n || cl(Math.round(L * 0.5), 12, 17); wide = L * 0.098 * (o.fw || 1) * 17 / NF; rows = L < 30 ? [[0.2, 11, 0], [0.11, 11, 0.5]] : [[0.215, 11, 0], [0.145, 11, 0.5], [0.088, 10, 0]];
      } else { // put away: the wrist up over the shoulder, the hand down behind it, the feathers falling in a deep rounded bundle to the heels
        const at3 = (f, z, y) => [S0[0] + f * L, S0[1] + sd * z * L, S0[2] + y * L], lift = o.lift || 0, K = [at3(0, 0, 0), at3(-0.03, 0.15, 0.17 + lift * 0.6), at3(-0.13, 0.27, 0.27 + lift), at3(-0.25, 0.345, 0.15 + lift * 0.8), at3(-0.315, 0.37, -0.03 + lift * 0.5)], n = K.length - 1;
        armAt = (t) => { const u = cl((1 - t) * n, 0, n - 0.001), i = u | 0, k = u - i, p = [K[Math.max(0, i - 1)], K[i], K[i + 1], K[Math.min(n, i + 2)]], k2 = k * k, k3 = k2 * k; return [0, 1, 2].map((j) => 0.5 * (2 * p[1][j] + (p[2][j] - p[0][j]) * k + (2 * p[0][j] - 5 * p[1][j] + 4 * p[2][j] - p[3][j]) * k2 + (3 * p[1][j] - p[0][j] - 3 * p[2][j] + p[3][j]) * k3)); };
        armR = (t) => L * tab([[0, 0.034], [0.25, 0.058], [0.5, 0.072], [0.75, 0.068], [1, 0.05]], t);
        curve = (t) => { const p0 = armAt(t), p2 = at3(lp(-0.31, -0.03, t), lp(0.21, 0.07, t), tab([[0, -0.6], [0.2, -0.67], [0.45, -0.62], [0.7, -0.52], [1, -0.36]], t) + (o.drop || 0)), p1 = [0, 1, 2].map((j) => (p0[j] + p2[j]) / 2); p1[0] -= L * lp(0.075, 0.03, t); p1[1] += sd * L * lp(0.1, 0.05, t); return [p0, p1, p2, Math.hypot(p0[0] - p2[0], p0[1] - p2[1], p0[2] - p2[2])]; };
        NF = o.n || cl(Math.round(L * 0.19), 5, 8); wide = L * 0.62 / NF; rows = [[0.33, 8, 0], [0.22, 8, 0.5], [0.13, 7, 0]]; under = false;
      }
      // everything as strips on the canvas: [points, half width, kind, layer]; kind 0 a flight feather, 1 a primary (coloured end), 2 a covert
      const strips = [], put = (pts, hw, kind, ly, ref) => strips.push({ q: pts.map(pr), hw, kind, ly, ref }), bez = ([a, b, c], s0, s1, n) => { const b2 = b.map((v, j) => 2 * v - (a[j] + c[j]) / 2), r = []; for (let i = 0; i <= n; i++) { const t = lp(s0, s1, i / n), u = 1 - t; r.push([0, 1, 2].map((j) => u * u * a[j] + 2 * u * t * b2[j] + t * t * c[j])); } return r; };
      const tips = [], segs = [], flight = []; for (let i = 0; i < NF; i++) { const t = (i + 0.15) / (NF - 0.7), c = curve(Math.min(1, t)), prim = t < (fold ? 0.5 : 0.42), hw = wide / 2 * (prim ? 1 : 1.1); flight.push([bez(c, 0.04, 1, 7), hw, prim ? 1 : 0, 1, t]); if (i < 4) tips.push(pr(c[2])); if (i % 2 === 0) { const a = pr(c[0]), b = pr(c[2]); segs.push([a[0], a[1], b[0], b[1], L * 0.08]); } }
      const toward = !fold && dot(add(armAt(0), armAt(1), -1), vw) > 0.3 * L; if (toward) flight.reverse(); for (const f of flight) put(...f); // (a wing reaching out toward you: its hand lies over its arm)
      rows.forEach(([r, n0, sh], k) => { const T = [], n = Math.max(5, Math.min(n0, Math.round(L * (fold ? 0.6 : 0.62) / 3.6))); for (let i = 0; i < n; i++) { const t = (i + 0.35 + sh) / (n + 0.1); if (t > 1) continue; const c = curve(t), l = c[3], reach = Math.min(0.72, r * L * (fold ? lp(1.05, 0.9, t) : tab([[0, 0.72], [0.3, 1], [0.8, 1.05], [1, 0.9]], t)) / l); T.push([bez(c, 0, reach, 4), L * n0 / n * (fold ? 0.062 : tab([[0, 0.045], [0.35, 0.055], [1, 0.06]], t)), 2, (rows.length < 3 ? 3 : 2) + k, t]); } if (toward) T.reverse(); for (const f of T) put(...f); });
      const arm = []; { const n = Math.max(12, Math.ceil(L * 0.9)); for (let i = 0; i <= n; i++) { const t = i / n, p = pr(armAt(t)); arm.push([p[0], p[1], Math.max(0.9, armR(t)), t]); } }
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const s of strips) for (const [a, b] of s.q) { x0 = Math.min(x0, a - s.hw); x1 = Math.max(x1, a + s.hw); y0 = Math.min(y0, b - s.hw); y1 = Math.max(y1, b + s.hw); } for (const [a, b, r] of arm) { x0 = Math.min(x0, a - r); x1 = Math.max(x1, a + r); y0 = Math.min(y0, b - r); y1 = Math.max(y1, b + r); }
      x0 = Math.floor(x0) - 2; y0 = Math.floor(y0) - 2; const w = Math.ceil(x1) + 3 - x0, h = Math.ceil(y1) + 3 - y0, n = w * h; room(n);
      const set = (X, Y, tone, kind, ly, dr) => { const i = (Math.floor(Y) - y0) * w + Math.floor(X) - x0; TN[i] = tone; KD[i] = kind; LY[i] = ly; DR[i] = dr; }, fine = L < 34 ? 0.72 : 1, tipAt = o.tipAt || 0.64, LX = -0.5, LYy = -0.866;
      for (const s of strips) { const q = s.q, m = q.length - 1; let len = 0; const cu = [0]; for (let i = 0; i < m; i++) cu.push(len += Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1])); if (len < 0.8) continue; const cov = s.kind === 2, dl = 0.66 / len; let i = 0;
        for (let t = 0; t <= 1; t += dl) { const d = t * len; while (i < m - 1 && cu[i + 1] < d) i++; const k = (d - cu[i]) / (cu[i + 1] - cu[i] || 1), cx = lp(q[i][0], q[i + 1][0], k), cy = lp(q[i][1], q[i + 1][1], k), a = q[Math.max(0, i - (k < 0.5 ? 1 : 0))], b = q[Math.min(m, i + 1 + (k > 0.5 ? 1 : 0))]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const nx = -ty, ny = tx, dr = (Math.round(Math.atan2(ty, tx) / (PI / 4)) + 8) & 7, fc = nx * LX + ny * LYy, sg = (fc < 0 ? -1 : 1) * Math.max(0.8, Math.abs(fc));
          const e = cov ? (t > 0.6 ? Math.sqrt(Math.max(0, 1 - ((t - 0.6) / 0.4) ** 2)) : 1) : s.kind === 1 ? (t < 0.42 ? 1 : 1 - 0.52 * ((t - 0.42) / 0.58) ** 1.1 - (t > 0.9 ? 0.4 * (t - 0.9) / 0.1 : 0)) : t > 0.82 ? 1 - 0.55 * ((t - 0.82) / 0.18) ** 1.5 : 1, hw = s.hw * e, u1 = Math.max(0.45, hw), du = 2 * u1 / Math.ceil(2 * u1 / 0.68);
          for (let u = -u1; u <= u1 + 0.01; u += du) { const v = u / Math.max(0.8, s.hw), lit = v * sg; let tone; if (cov) { tone = 5 + (lit > 0.35 ? 0.6 : lit < -0.6 ? -1.1 * fine : 0) + (t > 0.7 && lit > -0.5 ? 0.7 : 0) + (s.ly - 3) * 0.25; } else tone = 4.5 + (lit > 0.34 ? 1.3 : lit < -0.34 ? -2.2 * fine : 0) - (t < 0.45 ? 0.6 : 0) - (s.ref > 0.8 && !fold ? 0.5 : 0);
            set(cx + nx * u, cy + ny * u, tone, cov ? (s.ly === 2 && o.bars && t > 0.5 && t < 0.8 ? 5 : 2) : s.kind === 1 && t > tipAt ? 1 : s.kind === 0 && t > 0.84 ? 6 : 0, s.ly, dr); } } }
      // the arm over their roots: a tapering limb, round in every light
      { let lx = 1e9, ly = 1e9; const m = arm.length - 1; for (let k = 0; k <= m; k++) { const [cx, cy, r] = arm[toward ? m - k : k]; if (k && k < m && Math.hypot(cx - lx, cy - ly) < r * 0.3) continue; lx = cx; ly = cy; const r2 = r * r, ya = Math.ceil(cy - r - 0.5), yb = Math.floor(cy + r - 0.5);
        for (let Y = ya; Y <= yb; Y++) { const v = Y + 0.5 - cy, hw = Math.sqrt(Math.max(0, r2 - v * v)), xb = Math.floor(cx + hw - 0.5); for (let X = Math.ceil(cx - hw - 0.5), i2 = (Y - y0) * w + X - x0; X <= xb; X++, i2++) { const u = X + 0.5 - cx, q = u * u + v * v, l = (u * LX * 0.8 + v * LYy + Math.sqrt(Math.max(0, r2 - q)) * 0.45) / r, tone = l > 0.78 ? 7 : l > 0.35 ? 6 : l > -0.12 ? 5 : l > -0.5 ? 3.8 : 2.8; if (LY[i2] === 5 && TN[i2] > tone && q >= r2 * 0.2 && l < 0) continue; TN[i2] = tone; KD[i2] = 3; LY[i2] = 5; } } } }
      if (o.band) { const [ax, ay, r, t] = arm[Math.round((arm.length - 1) * (fold ? 0.62 : 0.4))], q = pr(armAt(Math.min(1, t + 0.05))); let bx = q[0] - ax, by = q[1] - ay; const l = Math.hypot(bx, by) || 1; bx /= l; by /= l; const wd = Math.max(0.7, L * 0.022); for (let a = -wd; a <= wd; a += 0.5) for (let u = -r; u <= r; u += 0.45) { const i = (Math.floor(ay + by * a + bx * u) - y0) * w + Math.floor(ax + bx * a - by * u) - x0, s = (-by * LX + bx * LYy) * u / r; if (LY[i]) { TN[i] = s > 0.35 ? 7 : s > -0.3 ? 5 : 3; KD[i] = 4; LY[i] = 5; } } } // (a gilded band round the wrist)
      // what lies under something else is in its shade; then the tones become colours, and a dark line goes round it
      const d = new Uint32Array(n), C = (o.far ? o.C.far : o.C.near)[under ? 1 : 0], ol = o.C.line, dn = (under ? -0.25 : 0) - (o.dim || 0), BX = [1, 1, 0, -1, -1, -1, 0, 1], BY = [0, 1, 1, 1, 0, -1, -1, -1];
      for (let y = 2; y < h - 1; y++) for (let xx = 2, i = y * w + 2; xx < w - 1; xx++, i++) { const a = LY[i]; if (!a) continue; let t = TN[i] + dn; if (a < 5) { const b = -BY[DR[i]] * w - BX[DR[i]]; if (LY[i + b] > a) t -= 2.3; else if (LY[i + 2 * b] > a) t -= 0.9 * fine; } const R = C[KD[i]] || C[2]; d[i] = R[cl(Math.round(t), 0, 7)]; }
      if (o.line !== false) for (let y = 1; y < h - 1; y++) for (let xx = 1, i = y * w + 1; xx < w - 1; xx++, i++) if (!LY[i] && (LY[i - 1] || LY[i + 1] || LY[i - w] || LY[i + w])) d[i] = ol;
      segs.unshift([...pr(armAt(1)), ...pr(armAt(0.6)), L * 0.1], [...pr(armAt(0.6)), ...pr(armAt(0)), L * 0.09]);
      return { x0, y0, w, h, d, ly: LY.slice(0, n), tips, segs, root: pr(S0), at: (t) => pr(armAt(t)) };
    }
    // lay a painted wing on a canvas whose feet are at x, y
    const stamp = (g, w, x, y, line) => { const X = Math.round(x) + w.x0, Y = Math.round(y) + w.y0, lay = (f, op) => { const c = A.canvas(w.w, w.h)[0], q = c.getContext('2d'), im = q.createImageData(w.w, w.h), d = new Uint32Array(im.data.buffer); for (let i = 0; i < d.length; i++) if (f(w.ly[i])) d[i] = w.d[i]; q.putImageData(im, 0, 0); g.globalCompositeOperation = op; g.drawImage(c, X, Y); };
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; if (line === 'atop') lay((v) => !v, 'source-atop'); lay((v) => v || line === 'all', 'source-over'); g.restore(); }; // (line: 'all' its dark outline too, 'atop' only where it crosses something already there, else none: whoever finishes the picture draws it)
    // an angel's: white, its flight feathers ending in brown-grey, silver or gold by tier; a gilded band round the wrist
    const WH = ['#5c544c', '#80766a', '#a39a8c', '#c6beb0', '#e2dbcf', '#f1ece3', '#faf7f1', '#ffffff'], TIP = { 1: ['#3e362e', '#5a5046', '#766b5e', '#8f8475', '#a69b8b', '#bdb3a4', '#d6cec1', '#efeae1'], 2: ['#4c4a50', '#6c6a70', '#8c8a8e', '#a8a6a8', '#c0bebc', '#d6d4d0', '#e8e6e2', '#ffffff'], 3: ['#5a3608', '#7e5010', '#a4701e', '#c48e2c', '#dcaa42', '#ecc364', '#f8de96', '#fff6cc'] }, GB = ['#4a2c06', '#7a4a10', '#a06a18', '#c89028', '#e8b440', '#f6cc62', '#ffe89a', '#fff8d8'];
    const angel = (T, gilt = T > 1) => colours('angel' + T + (gilt ? 'g' : ''), { feather: WH, tip: TIP[T], end: T > 2 ? ['#6a4a18', '#92702e', '#b8944c', '#d4b46e', '#e8cf92', '#f2e0b2', '#faf0d2', '#ffffff'] : ['#564e46', '#786e62', '#988e80', '#b8afa1', '#d2cabd', '#e4ddd2', '#f2eee6', '#ffffff'], band: gilt ? GB : null, line: '#2e2822' });
    // an angel's wings seen from the side, in the order they are painted: { far, near }: [the lesser pair, the great pair]. o: f, y: between its shoulder blades (px from the feet),
    // len, C, pairs, h: its height, beat: [W, D] on the wing, open: standing with them raised (how high, how far drawn in), lift: how the folded ones stir
    const SIDE = { c: 1, s: 0 }, pairs = (o) => { const one = (sd, low) => { const [W, D] = o.beat || o.open || [0, 0], w = low ? -W * 0.8 : W, far = sd < 0, q = { side: sd, len: o.len * (low ? 0.64 : 1), C: o.C, far, band: !low, root: [o.f + (low ? 0.01 : 0) * o.h, sd * 0.045 * o.h, o.y - (low ? 0.1 * o.h : 0)] };
      if (o.beat || o.open) Object.assign(q, { W: w, D: o.beat ? (low ? -D : D) : 0, sweep: 0.7 + 0.16 * Math.abs(w) + (far ? 0.06 : 0), pitch: 0.42 }, low ? { hi: 0.25, mid: -0.35, lo: -0.85 } : { hi: far ? 1.2 : 1.1, mid: far ? 0.2 : 0.1, lo: -0.72 }, o.open ? { flex: D } : null);
      else { q.len = Math.min(o.len, o.y * 1.42) * (low ? 0.86 : 1); q.fold = 1; q.lift = (low ? -0.06 : 0.03) + (o.lift || 0); q.drop = low ? -0.02 : o.pairs > 1 ? 0.11 : 0; if (low) q.root[0] -= 0.03 * o.h; }
      return wing(q, SIDE); }, set2 = (sd) => (o.pairs > 1 ? [one(sd, true), one(sd, false)] : [one(sd, false)]); return { far: set2(-1), near: set2(1) }; };
    return { wing, colours, tones, stamp, angel, pairs };
  })();
  G.Plumage = Plumage;

  // ---------- the angels' heads, drawn pixel by pixel (G.AngelArt): one picture for every way they face (e: from the side, se, s, ne, n),
  // the same in every pose. Used here and in js/eight/winged.js ----------
  const AngelArt = (() => {
    // the angels are faceless: a smooth blank face in the shade of hair or helm, and in it only THE EYES: two sharp slits of plain glowing white, high at the outer
    // corner and slanting down to the middle. No line is drawn round a picture here: head() lays '#' round it
    // # its line (x: the feathers') · skin: a in the shade, b, c, d, e light · W the eyes · hair: 1 deep .. 5 light · gold: g dark, G, Y light · s dark, S, w light silver · J, j a jewel · F, f feathers · o the dark under a rim
    const METALS = { g: '#8a5a16', G: '#dca232', Y: '#ffe48c', s: '#5a6478', S: '#a4b0c4', w: '#f0f4fa', J: '#3aa4e8', j: '#c4f2ff', F: '#ffffff', f: '#cfc4ae', x: '#94846a', o: '#4a2c0a', W: '#fffffe' };
    const PAL = {
      deva: { '#': '#181a2a', a: '#2c4a70', b: '#54789a', c: '#7ca2c2', d: '#a2c6e0', e: '#cde4f4', 1: '#5a5e80', 2: '#8f95b6', 3: '#bec4dc', 4: '#e2e6f4', 5: '#ffffff' },
      planetar: { '#': '#0c1a14', a: '#124028', b: '#26704a', c: '#38945c', d: '#50b474', e: '#92e0a8' },
      solar: { '#': '#1e0c0a', a: '#6e3a10', b: '#a86c28', c: '#d09a48', d: '#efc474', e: '#ffe8ac', 1: '#3e160a', 2: '#702c14', 3: '#a24620', 4: '#cc6a36', 5: '#f0a46a' },
      lightwarden: { '#': '#2a1c14', a: '#5c5270', b: '#8c8298', c: '#b8adba', d: '#ddd3da', e: '#fffaf4', 1: '#6e5826', 2: '#a68c4a', 3: '#d2b86c', 4: '#f0de9c', 5: '#fffae0' },
    };
    // [the head's middle on the picture x, y, rows, the row a circlet lies on]
    const HEAD = {
      deva: {
        s: [3.5, 3.5, ['.45543.', '3543254', '3aaaaa2', '2WaaaW1', '3aWaWa1', '2cddcb1', '1.dcb.1'], 1],
        se: [3.5, 3.5, ['.45543.', '3554324', '354aaaa', '343WaaW', '244aWWa', '133cdcb', '.2.dcb.'], 1],
        e: [3.5, 3.5, ['.45543.', '3554332', '354aaaa', '343Waaa', '244aWWa', '133cddb', '.2.ccb.'], 1],
      },
      planetar: {
        s: [3.5, 3.5, ['.eeddc.', 'eeddddc', 'dcbbbcb', 'WaaaaaW', 'bWWaWWb', 'cddddcb', '.cdcb..'].map((r, i) => (i === 6 ? '.cdcbb.' : r)), 1],
        se: [3.5, 3.5, ['.eeddc.', 'eeddddc', 'ddcbbbb', 'ccWaaaW', 'bcaWWaa', 'bccddcb', '.bcdcb.'], 1],
        e: [3.5, 3.5, ['.eeddd.', 'eeddddd', 'ddccbbb', 'cccWaaa', 'bccaWWa', 'bbccddc', '.bbccb.'], 1],
        ne: [3.5, 3.5, ['.eeddc.', 'eeddddc', 'edddddc', 'ddddddc', 'cddddcb', 'bcdddcb', '.bcccb.'], 1],
        n: [3.5, 3.5, ['.eeddc.', 'eeddddc', 'edddddc', 'ddddddc', 'cddddcb', 'bcdddcb', '.bcccb.'], 1],
      },
      solar: {
        s: [3.5, 3.5, ['.34543.', '3454243', '3aaaaa2', '2WaaaW1', '3aWaWa1', '2cddcb1', '2.dcb.1'], 1],
        se: [3.5, 3.5, ['.34543.', '2454334', '345aaaa', '242WaaW', '353aWWa', '233cdcb', '12.dcb.'], 1],
        e: [3.5, 3.5, ['.34543.', '2454333', '345aaaa', '242Waaa', '353aWWa', '233cddb', '12.ccb.'], 1],
      },
      lightwarden: {
        s: [3.5, 3, ['.45543.', '4aaaaa3', '3WaaaW2', '3aWaWa1', '3bccbb1', '2.dcb.1'], 0],
        se: [3.5, 3, ['.45543.', '354aaaa', '343WaaW', '244aWWa', '234bccb', '12.dcb.'], 0],
        e: [3.5, 3, ['.45543.', '354aaaa', '343Waaa', '244aWWa', '234bccb', '12.dcb.'], 0],
      },
    };
    // what they wear: a circlet; a diadem (the row of theirs that lies on the head's own, rows); a helm with a dove's wings, the face under it (the head's middle x, y, rows)
    const WEAR = {
      circlet: { s: [0, ['GYYjYYg']], se: [0, ['GYYYYjY']], e: [0, ['GYYYYYj']], ne: [0, ['GYYYYGg']], n: [0, ['GYYYYGg']] },
      silver: { s: [0, ['SwwjwwS']], se: [0, ['SwwwwjS']], e: [0, ['SwwwwwJ']], ne: [0, ['SwwwwSs']], n: [0, ['SwwwwSs']] },
      diadem: { s: [2, ['...Y...', '.Y.j.Y.', 'GYYJYYg']], se: [2, ['....Y..', '.Y..j.Y', 'GYYYJYG']], e: [2, ['.....Y.', '..Y..j.', 'GYYYYJY']], ne: [1, ['.Y..Y..', 'GYYYYGg']], n: [1, ['.Y.Y.Y.', 'GYYYYGg']] },
      helm: {
        s: [7.5, 5.5, ['F.............F', 'FF...YYGGg...FF', 'fFF.YYGYGGg.FFf', '.fFFYYYjYYGFFf.', '..ffgoaJaogff..', '....gWaaaWg....', '....gaWaWag....', '....gcddcbg....', '.....ddcb......'].map((r, i) => (i === 8 ? '.....ddcbb.....' : r))],
        se: [7.5, 5.5, ['F..............', 'FF...YYGGg.....', 'fFF.YYGGYGg.F..', '.fFFYYYYYjYFF..', '..ffGgobaJa.f..', '....GgaWaaW....', '....GgaaWWa....', '....gg.cdcb....', '.......dcb.....']],
        e: [7.5, 5.5, ['.F.............', '.FFF.YYGGg.....', '..FFFFYGGGg....', '..fFFFfYYYYj...', '...ffFfgobaJ...', '....GGgWaaa....', '....GGgaWWa....', '....gggcddb....', '.......ccb.....']],
        ne: [7.5, 5.5, ['..............F', '..F..YYGGg...FF', '..FFYYGYGGg.FFf', '...fYYYYYYGFFf.', '....GGGGGGgff..', '....GGGGGgg....', '....gGGGggg....']],
        n: [7.5, 5.5, ['F.............F', 'FF...YYGGg...FF', 'fFF.YYGYGGg.FFf', '.fFFYYYYYYGFFf.', '..ffGGGYGGgff..', '....GGGYGgg....', '....gGGGggg....']],
      },
    };
    // what lies on the breast, the middle of the body on the middle column; clipped to the trunk it is laid on
    // plate or cloth: A light, B, C, D, K its deepest lines · trim: T light, t, u dark · sash: S light, s, z dark · skin b c d e · J, j a jewel
    const CLOTH = { linen: { A: '#ffffff', B: '#f3efe4', C: '#cfc6b6', D: '#988d82', K: '#6c625c' }, silver: { A: '#f4f8fe', B: '#bccadc', C: '#8494ac', D: '#55627c', K: '#343e56' }, bone: { A: '#faf4e2', B: '#dacfb4', C: '#ab9d81', D: '#776a50', K: '#4a4032' }, robe: { A: '#ffffff', B: '#efedf9', C: '#c8c4de', D: '#9490b6', K: '#625e86' } };
    const TRIM = { blue: { T: '#a4d2f8', t: '#4d8fd6', u: '#2a568f' }, green: { T: '#3a9258', t: '#24703f', u: '#124a2a' }, gold: { T: '#ffe48c', t: '#dca232', u: '#8a5a16' }, silver: { T: '#f0f4fa', t: '#a4b0c4', u: '#5a6478' }, pale: { T: '#c4e2f6', t: '#6a9ac4', u: '#3a5f86' }, deep: { T: '#8ab4ec', t: '#4472b4', u: '#233f74' } };
    const SASH = { S: '#9ccdf8', s: '#4d8fd6', z: '#2a568f' };
    const BREAST = {
      deva1: ['BSsBbccbBBC', 'ASszbcbBBBC', 'AASszbCBBCC', 'AABSYzBBBCD', 'BAABSszBCCD', 'CBAABSszBCD', 'CBBACBSszCD', 'DCCBBDBSszD'],
      deva2: ['TStbbccbtTt', 'tSszTTTTtuC', 'ASszuJutBBC', 'BASszKABBCD', 'BAASszBBBCD', 'DCCCSszCCDD', 'CABBKSszBCD', 'DCCCKCSszDD'],
      deva3: ['TTtbbccbtTt', 'AuTTTTTTTuC', 'ABuutJtuuBC', 'TTBBtjtBBTt', 'uTTTtTtTTtu', 'DuuCtTtCuuD', 'CABBKuKBBCD', 'DCCCDKDCCDD'],
      planetar1: ['tTTTTtu...utTTTTu', 'AutTTTTtttTTTTtuC', 'AABuuttTTTttuuBBC', 'AAABBBBuuuBBBBBCD', 'AAAABBBBKABBBBBCD', 'BAABBBBCKAABBBCCD', 'CBBBBBCCKBBBBCCDD', 'DCCCCCDKKDCCCCDDD', 'DDKKKKBCKBBKKKKDD', '.CABBBBCKABBBBCD.', '.CBBBBCCKBBBBCCD.', '.DCCCCDKKDCCCDDD.', '.CABBBBCKABBBCCD.'],
      planetar3: ['tTTTTtu...utTTTTu', 'AutTTTTtttTTTTtuC', 'TTBuuttTJTttuuBTt', 'uTTTtBButuBBtTTTu', 'BuTTTTtBjBtTTTtuD', 'BAuuTTTtttTTTuuCD', 'CBBBuuTTtTTuuCCDD', 'DCCCCCuutuuCCCDDD', 'DDKKKKBCuBBKKKKDD', '.CABBBBCKABBBBCD.', '.CBBBBCCKBBBBCCD.', '.DCCCCDKKDCCCDDD.', '.CABBBBCKABBBCCD.'],
      solar: ['BBAtcdeddctBBBC', 'ABBBDcdeddDBBBC', 'AABBADcdddDBBCC', 'AAABBBDbddDBBCC', 'BAABBBADuDBBBCD', 'BAAABBBTYTBBCCD', 'BBAABCBDuBBCBCD', 'CBAABCBBuBBCBCD', 'CBBABCBBDBBCCDD', 'CCBABBCBDBCCBDD'],
      lightwarden1: ['CStbeubSC', 'AStTbutSC', 'ASttBtuSC', 'BSttBtuCD', 'BSttCtuCD', 'BSttCtuCD', 'CSttCtuDD'],
      lightwarden2: ['CtTbeubTC', 'AtTJbutTC', 'AttTBTtuC', 'BttTBTtuD', 'BttTCTtuD', 'BttTCTtuD', 'CttTCTtuD'],
      lightwarden3: ['TTTtutTTu', 'uTTtJtTTu', 'AutTjTtuC', 'BtTuBuTtD', 'BtTuCuTtD', 'BtTuCuTtD', 'CtTuCuTtD'],
    };
    const PICS = {}, BPAL = {}, wear = { deva: [null, 'circlet', 'helm'], planetar: [null, 'circlet', 'helm'], solar: ['circlet', 'circlet', 'circlet'], lightwarden: [null, 'silver', 'diadem'] };
    // a head's picture: { L: [[x, y, colour], ..] from its middle, top: how far up it goes }; put together once. The skin beside and under an eye takes a little of its light, what is over it stays dark
    function pic(who, view, tier, what) { const id = who + view + tier + (what || ''); if (PICS[id]) return PICS[id]; const Q = Object.assign({}, METALS, PAL[who]), M = new Map(), at = (x, y) => M.get(x + ',' + y), w = wear[who][tier - 1], back = view === 'n' || view === 'ne', H = HEAD[who][view] || (back ? HEAD.planetar[view] : null), h0 = HEAD[who].s;
      const lay = (rows, x0, y0) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') M.set(x0 + i + ',' + (y0 + j), r[i]); });
      if (w === 'helm') { const N = WEAR.helm[view]; if (back && what !== 'wear') lay(H[2], -Math.floor(H[0]), -Math.floor(H[1])); lay(N[2], -Math.floor(N[0]), -Math.floor(N[1])); }
      else { if (what !== 'wear') lay(H[2], -Math.floor(H[0]), -Math.floor(H[1])); if (w) { const N = WEAR[w][view]; lay(N[1], -3, -Math.floor(h0[1]) + h0[3] - N[0]); } }
      const L = []; let top = 0; for (const [k, c] of M) { const [x, y] = k.split(',').map(Number); let q = Q[c]; if (y < top && Math.abs(x) < 3) top = y; if (/[a-e]/.test(c)) q = sh(q, at(x, y - 1) === 'W' ? 0.14 : at(x - 1, y) === 'W' || at(x + 1, y) === 'W' ? 0.08 : 0); L.push([x, y, q]); }
      const ln = new Set(); for (const k of M.keys()) { const [x, y] = k.split(',').map(Number); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!M.has((x + u) + ',' + (y + v))) ln.add((x + u) + ',' + (y + v)); } for (const k of ln) { const [x, y] = k.split(',').map(Number), f = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([u, v]) => /^[Ff]$/.test(at(x + u, y + v) || 'F')); L.unshift([x, y, Q[f ? 'x' : '#']]); }
      return (PICS[id] = { L, top: -top }); }
    // the pixels of a head: put(X, Y, colour) for each, its middle at (x, y); view, tier; what: 'wear' only what is on its brow. topOf: how many px it goes up from its middle
    function head(who, view, tier, x, y, put, what) { const X = Math.round(x - 0.5), Y = Math.round(y - 0.5); for (const [i, j, q] of pic(who, view, tier, what).L) put(X + i, Y + j, q); }
    const topOf = (who, view, tier) => pic(who, view, tier).top, RING = { deva: 4.4, planetar: 5, solar: 5.2, lightwarden: 4.2 };
    // where its halo hangs: [middle y, rx], px, for a head whose middle is at y
    const ring = (who, view, tier, y) => { const rx = RING[who] * (tier > 2 && who !== 'solar' ? 1.12 : 1); return [y - topOf(who, view, tier) - (rx < 4.9 ? 3.4 : 4.4), rx]; };
    // the pixels of a breast: its middle line runs from (x, y) down to x1, `far` px lower (the body may lean); from: the first column to paint
    const WORN = { deva: [['deva1', 'linen', 'blue'], ['deva2', 'silver', 'gold'], ['deva3', 'silver', 'gold']], planetar: [['planetar1', 'bone', 'green'], ['planetar1', 'bone', 'gold'], ['planetar3', 'bone', 'gold']], solar: [['solar', 'linen', 'gold']], lightwarden: [['lightwarden1', 'robe', 'pale'], ['lightwarden2', 'robe', 'deep'], ['lightwarden3', 'robe', 'gold']] };
    function breast(who, tier, x, y, x1, far, put, from = 0) { const [b, cl, tr] = WORN[who][Math.min(tier, WORN[who].length) - 1], Q = BPAL[who + b + tr] || (BPAL[who + b + tr] = Object.assign({}, METALS, PAL[who], CLOTH[cl], SASH, TRIM[tr], { Y: METALS.Y })), R = BREAST[b], w = (R[0].length - 1) / 2; for (let j = 0; j < R.length; j++) { const X = Math.round(x + (x1 - x) * Math.min(1, j / Math.max(1, far)) - 0.5) - w, r = R[j]; for (let i = from; i < r.length; i++) if (r[i] !== '.') put(X + i, Math.round(y) + j, Q[r[i]]); } }
    // a halo, whole pixels: a thin ring, darker where it passes behind; a second, fainter line of light and four small rays for the mightiest. put(X, Y, colour)
    function halo(x, y, rx, tier, put, col = '#ffe680') { const ry = (rx < 4.9 ? 1 : Math.round(rx * 0.32)) + 0.45, N = Math.ceil(rx * 8), X0 = Math.round(x), Y0 = Math.round(y), B = sh(col, -0.34), F = sh(col, 0.45), seen = new Set(), dot = (X, Y, c, over) => { const k = X * 1000 + Y; if (!over && seen.has(k)) return; seen.add(k); put(X0 + X, Y0 + Y, c); };
      for (let i = 0; i < N; i++) { const t = i / N * PI * 2, s = Math.sin(t), X = Math.round(Math.cos(t) * rx), Y = Math.round(s * ry); dot(X, Y, s < -0.35 ? (tier > 2 ? col : B) : s > 0.5 ? (tier > 1 ? '#ffffff' : F) : col, s > 0.5); }
      if (tier > 1) for (let i = 0; i < N; i++) { const t = i / N * PI * 2, s = Math.sin(t); if (s < 0.3) continue; dot(Math.round(Math.cos(t) * rx), Math.round(s * ry) + 1, B); } /* (a rim with some thickness to it) */ }
    return { PAL, HEAD, WEAR, wear, head, topOf, ring, breast, halo };
  })();
  G.AngelArt = AngelArt;

  // =====================================================================
  //  ANGELS — winged warriors, sculpted like the big beasts (G.Sculpt, undead.js): a posed body in rounded, shaded masses under
  //  great feathered wings (Plumage, above). Tier adds gear and light.
  //  deva:     T1 linen tunic, blue sash, a bronze-headed mace · T2 silver breastplate, circlet, flanged mace, gilded wrists
  //            T3 gold-edged plate, winged helm, a blazing morningstar, a second pair of wings
  //  planetar: T1 ivory cuirass, plain greatsword · T2 gold trim, circlet, a broad blade · T3 gilded plate and tabard, crown-helm, a radiant blade
  // =====================================================================
  const ANGEL = {
    deva:     { h: 30, w: 64, ch: 54, skin: '#a6c6dd', hair: '#eef0ff', robe: '#f3efe4', trim: '#4d8fd6', armor: '#b6c4d6', haloC: '#ffe680', weapon: 'mace', build: 1.08, wing: 12.5 },
    planetar: { h: 40, w: 88, ch: 74, skin: '#4cab69', hair: null, robe: '#efe9dc', trim: '#2f8a52', armor: '#d9cdb1', haloC: '#fff0a0', weapon: 'greatsword', build: 1.35, wing: 17 },
    solar:    { h: 31, w: 100, ch: 84, skin: '#dca24a', hair: '#fff2c0', robe: '#fff6dc', trim: '#e8a81a', armor: '#ffd978', wing: '#fffdf5', haloC: '#fff6c0', weapon: 'flamesword', build: 1.28, wings2: true }, // (measures for solar(), below)
  };
  function angel(key, pose, tier) {
    const s = ANGEL[key], t2 = tier >= 2, t3 = tier >= 3, KT = G.Sculpt, PX = G.Eight.PX, { vol, poly, chain, ell, join, olOf } = PX, [c, g] = cv(s.w, s.ch), h = s.h, b = s.build, fly = !!pose.wing, mode = pose.wing || 0, big = key === 'planetar';
    const cx = Math.round(s.w * 0.55 * K), fy = Math.round((s.ch - 3) * K), m = KT.posed(pose, h, { build: b, headR: big ? 0.0875 : 0.107, aw: 0.045, lw: 0.05 }), bobF = fly ? (mode === 1 ? -0.05 : 0.03) * h : 0;
    if (fly) { // legs trailing, toes pointed
      m.footN = [m.hipN[0] - 0.1 * h, -0.03 * h]; m.footF = [m.hipF[0] - 0.17 * h, -0.07 * h]; m.knN = KT.ik2(m.hipN, m.footN, 0.232 * h, 0.215 * h, 1); m.knF = KT.ik2(m.hipF, m.footF, 0.232 * h, 0.215 * h, 1);
      Object.assign(m.joints, { knF: m.knN, knB: m.knF, ftF: m.footN, ftB: m.footF }); }
    const { hr } = m, U = (v) => [v[0], v[1] + bobF], ch = U(m.chest), hp = U(m.hipC), hd = U(m.head), hdN = U(m.hdN), [x, y] = hd, full = t3 ? '#e6b23e' : s.armor, plate = big || t2, dark = (q) => sh(q, -0.28), trim = t2 ? GOLD : s.trim;
    // wings behind the body: on the wing they beat, standing they are folded, half raised for a blow (bare: without them, for the views that paint their own: js/eight/winged.js)
    const wy = -(m.chest[1] - 0.07 * h) - bobF, wroot = [m.chest[0] - 0.08 * h, wy], wlen = (big ? 37 : 27.5) * (1 + (tier - 1) * 0.08); let tips = [];
    if (!pose.bare) { const W2 = Plumage.pairs({ f: wroot[0], y: wy, h, len: wlen, C: Plumage.angel(tier), pairs: t3 ? 2 : 1, beat: fly ? (mode === 1 ? [0.85, 0] : [-0.25, 1]) : null, open: !fly && pose.atk ? (pose.atk === 1 ? [0.7, 0.5] : [0.25, 0.4]) : null, lift: m.sw * 0.012 });
      g.setTransform(1, 0, 0, 1, cx, fy); A.part(g, 'wingF', { root: [wroot[0] + 1, -wy], out: fly ? 0.95 : 0.5 }); for (const w of W2.far) Plumage.stamp(g, w, cx, fy, 'atop'); A.part(g, 'wingN', { root: [wroot[0], -wy], out: fly ? 0.95 : 0.5 }); for (const w of W2.near) Plumage.stamp(g, w, cx, fy, 'atop'); tips = W2.near[W2.near.length - 1].tips; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    // the body in whole pixels, with the pens of the other views (js/eight/winged.js): rounded forms in four tones, then its gear over them
    const im = g.getImageData(0, 0, c.width, c.height), R = PX.sheet(im, cx, fy), part = (name, o) => { g.putImageData(im, 0, 0); A.part(g, name, o); }, soft = PX.soft(!big), mix2 = KT.mix2;
    const lim = (pts, col, off) => vol(R, chain(pts.map(([v, r]) => [v[0], v[1], r])), col, off || 0.8, olOf(col)), across = (a, z, t, r, col) => { const p = mix2(a, z, t), l = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1, nx = -(z[1] - a[1]) / l * r, ny = (z[0] - a[0]) / l * r; R.l(p[0] - nx, p[1] - ny, p[0] + nx, p[1] + ny, 1, col); }; // (a band round a limb)
    const arm = (s0, e0, h0, r, near) => { const tn = (q) => (near ? q : dark(q)), sk = tn(s.skin); lim([[s0, r], [e0, r * 0.86]], sk); lim([[e0, r * 0.9], [h0, r * 0.72]], sk); const cu = tn(plate ? full : '#b28649'); lim([[mix2(e0, h0, 0.3), r * 0.98], [mix2(e0, h0, 0.8), r * 0.86]], cu, 0.7); across(e0, h0, 0.26, r * 0.9, tn(plate ? (t2 ? '#ffe48c' : '#f6efdc') : '#e0b878')); across(e0, h0, 0.82, r * 0.8, tn(plate ? (t2 ? '#c08a28' : '#8c7e64') : '#7c5226')); if (big) R.px(...mix2(e0, h0, 0.54), tn(t3 ? '#9fe6ff' : t2 ? '#ffe48c' : '#2f8a52')); vol(R, ell(h0[0], h0[1], r * 0.95, r * 0.9), sk, 0.6, olOf(s.skin)); };
    const pad = (v, r, near) => { const tn = (q) => (near ? q : dark(q)); if (!plate) { const q = [v[0], v[1] + 0.02 * h]; vol(R, ell(q[0], q[1], r * 1.35, r * 1.3), tn('#f3efe4'), 0.8, olOf('#f3efe4')); R.l(q[0] - r, q[1] + r * 1.1, q[0] + r, q[1] + r * 1.1, 1, tn(s.trim)); return; }
      vol(R, ell(v[0], v[1] + 0.036 * h, r * 1.3, r * 0.95), tn(sh(full, -0.16)), 0.7, olOf(full)); vol(R, ell(v[0], v[1], r * 1.5, r * 1.15), tn(full), 0.9, olOf(full)); R.l(v[0] - r * 1.25, v[1] + r * 0.62, v[0] + r * 1.25, v[1] + r * 0.62, 1, tn(t3 ? '#fff0b0' : t2 ? GOLD : '#8c7e64')); R.px(v[0] - r * 0.55, v[1] - r * 0.6, tn('#ffffff')); if (t3) { R.px(v[0], v[1] - r * 0.1, tn('#3aa4e8')); R.px(v[0] - 1, v[1] - r * 0.1, tn('#c4f2ff')); } };
    const ra = (big ? 0.047 : 0.05) * h * b, bt = plate ? full : '#b28649';
    part('armF'); arm(U(m.shF), U(m.elF), U(m.hdF), ra * 0.94, false); if (plate) pad([m.shF[0] + 0.01 * h, m.shF[1] + bobF], ra * 0.9, false);
    const leg = (hip0, kn0, ft0, near) => { const tn = (q) => (near ? q : dark(q)), hip = U(hip0), kn = U(kn0), ft = U(ft0), an = ft0.an ? U(ft0.an) : [ft[0], ft[1] - (fly ? 0 : 0.045 * h)], r = 0.056 * h * b; lim([[hip, r], [kn, r * 0.8]], tn(s.skin)); lim([[kn, r * 0.8], [an, r * 0.56]], tn(s.skin)); lim([[mix2(kn, an, 0.24), r * 0.9], [an, r * 0.72]], tn(bt));
      if (plate) { const p = mix2(kn, an, 0.34), q = mix2(kn, an, 0.9); R.l(p[0] + r * 0.35, p[1], q[0] + r * 0.3, q[1], 1, tn(t3 ? '#fff0b0' : sh(bt, 0.4))); across(kn, an, 0.3, r * 0.8, tn(t2 ? '#c08a28' : '#8c7e64')); vol(R, ell(kn[0] + r * 0.2, kn[1], r * 0.85, r * 0.8), tn(sh(bt, 0.1)), 0.6, olOf(bt)); R.px(kn[0] + r * 0.1, kn[1] - r * 0.2, tn('#ffffff')); } // greaves with a ridge down the shin, a cap on the knee
      else for (const t of [0.3, 0.55, 0.8]) { const p = mix2(kn, an, t); R.l(p[0] - r * 0.7, p[1] - 0.5, p[0] + r * 0.75, p[1] + 0.8, 1, tn('#e6c08a')); } // laced to the knee
      const F = ft0.F, toe = ft0.toe, tip = (px, py) => { const v = F ? G.Gait.ankle(F, px, py, toe, ft0.heel, ft0[1]) : [px, py]; return [v[0], v[1] + bobF]; }; if (fly) lim([[ft, r * 0.62], [[ft[0] - r * 1.1, ft[1] + r * 0.9], r * 0.34]], tn(bt)); else { const fx = ft0[0], gy = ft0[1]; vol(R, poly([[-0.75, -1.15], [0.45, -1.15], [1.5, -0.55], [2, -0.2], [1.9, 0], [-0.8, 0]].map(([u, v]) => tip(fx + u * r, gy + v * r))), tn(bt), 0.6, olOf(bt)); const s0 = tip(fx - r * 0.6, gy - 0.6), s1 = tip(fx + r * 1.7, gy - 0.6); R.l(s0[0], s0[1], s1[0], s1[1], 1, tn(sh(bt, -0.42))); } };
    part('legF'); leg(m.hipF, m.knF, m.footF, false); part('legN'); leg(m.hipN, m.knN, m.footN, true);
    // skirt of folded linen, streaming back in flight; over it leather straps or gilded tassets, and the long tabard of the mightiest
    const fl = fly ? -0.12 * h : -m.sw * 0.02 * h, y0 = hp[1] - 0.05 * h, y1 = hp[1] + (big ? 0.17 : 0.2) * h, x0 = hp[0] - 0.105 * h * b, x1 = hp[0] + 0.11 * h * b, x2 = hp[0] - 0.17 * h * b + fl, x3 = hp[0] + 0.13 * h * b + fl * 0.6; part('torso', { zs: 1.25 });
    PX.drape(R, [x0, y0], [x1, y0], [x2, y1], [x3, y1 - 0.02 * h], '#f3efe4', { n: 6, rag: 1.2, trim, dots: t2 && big ? '#fff0b0' : null });
    if (plate) { const n = big ? 5 : 4, L = big ? 0.085 : 0.075; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = [x0 + (x1 - x0) * t, y0 + 1], z = [a[0] + (x2 - x0 + (x3 - x1 - x2 + x0) * t) * 0.55, y0 + (L + (i % 2 ? 0 : 0.012)) * h + 1]; if (big && !t2) { R.l(a[0], a[1], z[0], z[1], 2, '#776a50'); R.l(a[0], a[1], z[0] - 0.5, z[1], 1, '#dacfb4'); } else { R.l(a[0], a[1], z[0], z[1], 2, t3 && big ? '#8a5a16' : big ? '#776a50' : '#5e6c86'); R.l(a[0], a[1], z[0], z[1], 1, t3 && big ? '#e6b23e' : big ? '#dacfb4' : '#d8e2ee'); R.px(z[0], z[1], big || t3 ? '#ffe48c' : '#ffffff'); } } }
    if (big || t3) { const T0 = s.trim, q = [[hp[0] - 0.005 * h, y0], [hp[0] + 0.08 * h, y0], [hp[0] + 0.075 * h + fl * 0.6, hp[1] + 0.19 * h], [hp[0] + 0.035 * h + fl * 0.7, hp[1] + 0.23 * h], [hp[0] - 0.01 * h + fl * 0.7, hp[1] + 0.19 * h]], ed = t2 ? '#ffe48c' : sh(T0, 0.42); vol(R, poly(q), T0, 0.9, olOf(T0)); R.l(q[0][0] + 0.5, q[0][1], q[4][0] + 0.5, q[4][1], 1, ed); R.l(q[4][0], q[4][1], q[3][0], q[3][1], 1, ed); R.l(q[3][0], q[3][1], q[2][0], q[2][1], 1, ed); if (t2) { const e = [hp[0] + 0.035 * h + fl * 0.45, hp[1] + 0.1 * h]; R.r(e[0] - 1, e[1], 3, 1, '#ffe48c'); R.r(e[0], e[1] - 1, 1, 3, '#ffe48c'); R.px(e[0], e[1], '#ffffff'); } } // (a small star on it)
    // torso: a broad chest over a narrow waist, what lies on it drawn by hand (AngelArt)
    const tc = plate ? s.armor : '#f3efe4', tr = join(ell((ch[0] + hp[0]) / 2, hp[1] - 0.075 * h, 0.098 * h * b, 0.088 * h), ell(ch[0], ch[1] - 0.005 * h, 0.138 * h * b, 0.12 * h, 0)); vol(R, tr, tc, Math.max(1, 0.03 * h), olOf(tc)); R.clip(tr); const top = ch[1] - 0.12 * h, bot = hp[1] - 0.05 * h; AngelArt.breast(key, tier, ch[0] + 0.05 * h, top, hp[0] + 0.05 * h, bot - top, R.px, big ? 4 : 2); R.clip(null);
    R.l(x0, y0 + 1, x1, y0 + 1, 1, sh(trim, -0.45)); R.l(x0, y0, x1, y0, 1, trim); { const bx = Math.round(hp[0] + 0.035 * h), by = Math.round(y0); R.r(bx - 1, by - 1, 3, 3, '#8a5a16'); R.r(bx - 1, by - 1, 2, 2, '#ffe48c'); R.px(bx, by, t3 ? '#3aa4e8' : '#ffffff'); } // belt and buckle
    // head: a calm, strong profile, white eyes; hair to the shoulders (deva), a bare noble brow (planetar)
    part('head'); lim([[[ch[0] + 0.02 * h, ch[1] - 0.09 * h], 0.042 * h], [[x - hr * 0.1, y + hr * 0.6], 0.04 * h]], sh(s.skin, -0.24)); if (s.hair) PX.tress(R, { a: [x - hr * 0.45, y - hr * 0.6], m: [x - hr * (fly ? 1.05 : 0.9), y + hr * 0.8], b: [x - hr * (fly ? 2.1 : 1.05), y + hr * (fly ? 2.0 : 2.4)], w: [hr * 0.6, hr * 0.62, hr * 0.45], n: 3, pal: 'deva', seed: 1 }); const ln = AngelArt.PAL[key]['#']; AngelArt.head(key, 'e', tier, x, y, (X, Y, q) => { if (q !== ln || R.d[(Y + fy) * R.w + X + cx]) R.px(X, Y, q); });
    // the weapon, then the near arm over its grip
    const gl = [], dn = m.atk === 2 && !fly, wa = fly && !m.atk ? -1.1 : dn && big ? 0.3 : m.wa, dx = Math.cos(wa), dy = Math.sin(wa);
    if (!pose.unarmed) { part('weaponN'); (big ? PX.WPN.greatsword : PX.WPN.mace)(R, { P: (l) => [hdN[0] + dx * l * h, hdN[1] + dy * l * h], T: tier, h, glows: gl, k: null }); }
    part('armN'); arm(U(m.shN), U(m.elN), hdN, ra, true); pad([m.shN[0] - 0.005 * h, m.shN[1] - 0.01 * h + bobF], ra * 1.06, true);
    g.putImageData(im, 0, 0); PX.soft(soft);
    A.finish(c, { seed: h * 7 + (pose.walk || 0) + tier * 13 + mode * 3 + (pose.atk || 0) * 5, noise: 0.04, grad: 0.08 });
    // light: halo, eyes, weapon, gilded primaries
    const dot = (X, Y, q) => { g.fillStyle = q; g.fillRect(X + cx, Y + fy, 1, 1); }, hx = x - hr * 0.2, [hy, rx] = AngelArt.ring(key, 'e', tier, y); A.part(g, 'halo', { slide: true, bill: true, t: 0.5 }); AngelArt.halo(hx, hy, rx, tier, dot, s.haloC); A.part(g, null); glow(c, (hx + cx) / K, (hy + fy) / K, rx * (t3 ? 2 : 1.5) / K, s.haloC, 0.155);
    KT.eyeM(g, hr); AngelArt.head(key, 'e', tier, x, y, (X, Y, q) => { const i = ((Y + fy) * c.width + X + cx) * 4; if (q === '#fffffe' && im.data[i] === 255 && im.data[i + 2] === 254) dot(X, Y, '#ffffff'); }); A.part(g, null);
    for (const [a1, b1, r, col, al] of gl) glow(c, (a1 + cx) / K, (b1 + fy) / K, r / K, col, al || 0.35); if (t3) for (const [a1, b1] of tips) glow(c, (a1 + cx) / K, (b1 + fy) / K, 2, '#ffe8a0', 0.24);
    const J2 = {}; for (const k in m.joints) J2[k] = Array.isArray(m.joints[k]) ? U(m.joints[k]) : m.joints[k];
    return { c, ax: cx, ay: fy, h: h + 2, face: { x: x + hr * 0.3 + cx, y: y + fy, r: big ? 6.5 : 5.44 }, joints: J2, wroot };
  }

  // =====================================================================
  //  SOLAR — hand-shaded rework: an auburn-haired angel in a white open-collared tunic and long robe, blue-grey sash,
  //  gilded pauldron, gold-and-leather bracers and boots, four great feathered wings (two pairs) and a holy-fire longsword.
  //  Same canvas, anchors and face as the shared angel(), so its footprint in battle is unchanged.
  //  Each part is drawn as a flat mask on its own layer, then shaded per pixel from a top-left light (a lit rim, light,
  //  mid tone, shadow and a core shadow, stepped with a dither), with hand-placed detail painted over it at the same depth.
  //  The silhouette gets a dark selective outline and a front part a crisp line where it crosses a part behind it.
  // =====================================================================
  const SOL = {
    skin: ['#5a3010', '#96601f', '#cb9340', '#edbf6c', '#ffe4a4'],
    hair: ['#2a1008', '#561f0e', '#8a3618', '#b8582a', '#e08a4e'],
    cloth: ['#5a544c', '#928a7e', '#cfc8ba', '#ebe6da', '#ffffff'],
    robe: ['#52505a', '#878490', '#c6c0b8', '#e4dfd4', '#faf7ef'],
    sash: ['#1c2432', '#384a62', '#5a7694', '#829ebc', '#b2c6dc'],
    gold: ['#3c2206', '#7a4a10', '#bc8424', '#eebc48', '#fff2a6'],
    leather: ['#1e120a', '#3c2414', '#603e1e', '#875c30', '#b0824e'],
    steel: ['#20242c', '#454c5a', '#7c8696', '#b6c0ce', '#f4f8ff'],
  };
  const solRGB = (hx) => [parseInt(hx.slice(1, 3), 16), parseInt(hx.slice(3, 5), 16), parseInt(hx.slice(5, 7), 16)];
  // flatten the layers into one hard-pixel sprite (see the note above)
  function solCompose(c, layers) {
    const w = c.width, h = c.height, out = new Uint8ClampedArray(w * h * 4), own = new Int16Array(w * h).fill(-1), R = A.rng(911);
    const cg = c.getContext('2d'); let was = null; // (each layer goes down on the canvas as it is made, and is noted there for the turning views)
    layers.forEach((Ly, li) => {
      if (Ly.pt !== was) { was = Ly.pt; A.part(cg, ...(Ly.pt || ['body'])); }
      const d = Ly.g.getImageData(0, 0, w, h).data, M = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) M[i] = d[i * 4 + 3] > 110 ? 1 : 0;
      const inM = (x, y) => x >= 0 && y >= 0 && x < w && y < h && M[y * w + x] === 1;
      const ramp = Ly.ramp ? Ly.ramp.map(solRGB) : null; Ly._ramp = ramp;
      if (Ly.pic) for (const [X, Y, r, q, b, ln] of Ly.pic) { if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const o = (Y * w + X) * 4; if (ln && !out[o + 3]) continue; out[o] = r; out[o + 1] = q; out[o + 2] = b; out[o + 3] = 255; own[Y * w + X] = li; } // (a hand-drawn picture: its own line only where it crosses something)
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; if (!M[i]) continue; let col;
        if (!ramp) col = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]; // explicit colours: wings, flames
        else { // how far to the edge toward the light (up-left), and away from it: lit rim → light → mid → shadow → core
          let dl = 1, ds = 1;
          while (dl < 8 && inM(Math.round(x - dl * 0.55), Math.round(y - dl * 0.85))) dl++;
          while (ds < 8 && inM(Math.round(x + ds * 0.55), Math.round(y + ds * 0.85))) ds++;
          let lv = 3.7 - (dl / (dl + ds)) * 3.5 + (Ly.bias || 0);
          if (dl === 1 && Ly.rim !== false) lv = Math.max(lv, 3.75 + Math.min(0, Ly.bias || 0) * 0.5);
          if (Ly.noise) lv += (R() - 0.5) * Ly.noise;
          const f = lv - Math.floor(lv); let k = Math.floor(lv) + (f > 0.66 || (f > 0.36 && ((x + y) & 1)) ? 1 : 0); // dithered step
          col = ramp[Math.max(0, Math.min(4, k))];
        }
        const o = i * 4; out[o] = col[0]; out[o + 1] = col[1]; out[o + 2] = col[2]; out[o + 3] = 255; own[i] = li;
      }
      if (Ly.dc) { const dd = Ly.dg.getImageData(0, 0, w, h).data; // hand-placed detail, at this part's depth
        for (let i = 0; i < w * h; i++) if (dd[i * 4 + 3] > 110) { const o = i * 4; out[o] = dd[o]; out[o + 1] = dd[o + 1]; out[o + 2] = dd[o + 2]; out[o + 3] = 255; own[i] = li; } }
      cg.putImageData(new ImageData(out.slice(), w, h), 0, 0);
    });
    A.part(cg, null);
    const darkOf = (li) => { const Ly = layers[li]; return Ly._ramp ? Ly._ramp[0] : solRGB(Ly.line || '#2a2420'); };
    const res = new Uint8ClampedArray(out), N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, o = i * 4, me = own[i];
      if (me < 0) { // outside: a dark outline tinted by the part it wraps
        let nb = -1; for (const [ax, ay] of N4) { const xx = x + ax, yy = y + ay; if (xx >= 0 && yy >= 0 && xx < w && yy < h && own[yy * w + xx] >= 0) { nb = own[yy * w + xx]; break; } }
        if (nb >= 0) { const dk = darkOf(nb); res[o] = dk[0] * 0.45 + 18 * 0.55; res[o + 1] = dk[1] * 0.45 + 10 * 0.55; res[o + 2] = dk[2] * 0.45 + 14 * 0.55; res[o + 3] = 255; }
        continue;
      }
      if (layers[me].edge === false) continue;
      for (const [ax, ay] of N4) { const xx = x + ax, yy = y + ay; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const nb = own[yy * w + xx];
        if (nb >= 0 && nb < me && layers[nb].under !== me) { const dk = darkOf(me); res[o] = dk[0]; res[o + 1] = dk[1]; res[o + 2] = dk[2]; break; } } // in front of something: a crisp line
    }
    const g = c.getContext('2d'), im = g.createImageData(w, h); im.data.set(res); g.putImageData(im, 0, 0); return own; // (which layer shows at each pixel)
  }
  // a layer of whole pixels: draw(pen) with a pen that knows px (a colour) and set (a packed one); canvas pixels
  const picture = (layer, who, draw) => { const ln = solRGB(AngelArt.PAL[who]['#']), pic = [], add = (X, Y, r, q, b) => pic.push([X, Y, r, q, b, r === ln[0] && q === ln[1] && b === ln[2]]); draw({ set: (X, Y, v) => add(X, Y, v & 255, v >>> 8 & 255, v >>> 16 & 255), px: (X, Y, q) => add(Math.round(X), Math.round(Y), ...solRGB(q)) }); return layer(null, { line: AngelArt.PAL[who]['#'], edge: false, pic }); };
  const ringOn = (c, x, y, rx, tier, col, a) => { const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); A.part(g, 'halo', { slide: true, bill: true, t: 0.5 }); AngelArt.halo(x * K, y * K, rx * K, tier, (X, Y, q) => { g.fillStyle = q; g.fillRect(X, Y, 1, 1); }, col); A.part(g, null); g.restore(); glow(c, x, y, rx * (tier > 2 ? 2 : 1.5), col, a); }; // (faint enough that the light doesn't turn solid when its bearer falls: js/ragdoll.js keeps what is over 40 of 255)
  function solar(pose) {
    const s = ANGEL.solar, u = s.h / 16, b = s.build, fly = !!pose.wing, mode = fly ? pose.wing : 0, cast = !!pose.shoot;
    const [c] = cv(s.w, s.ch), layers = [];
    const cx = s.w * 0.58, fy = s.ch - 3, ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2);
    const bob = fly ? (pose.wing === 1 ? -0.8 * u : 0.5 * u) : Math.abs(Math.cos(ph * Math.PI / 2)) * 0.45 * u;
    const legL = 5.3 * u, hipY = fy - legL - bob + (fly ? 1.0 * u : 0);
    const tH = 5.4 * u, tW = 4.6 * u * b, tTop = hipY - tH;
    const hr = 1.55 * u, hx = cx + 0.7 * u, hy = tTop - 1.9 * u, shY = tTop + 1.1 * u, [ringY, ringR] = AngelArt.ring('solar', 'e', 3, hy * K).map((v) => v / K);
    let pt = null; const layer = (ramp, o = {}) => { const [lc, lg, lP] = cv(s.w, s.ch), Ly = Object.assign({ ramp, c: lc, g: lg, P: lP, pt }, o);
      Ly.D = () => { if (!Ly.dc) { const [dc, dg, dP] = cv(s.w, s.ch); Ly.dc = dc; Ly.dg = dg; Ly.dP = dP; } return Ly.dP; }; layers.push(Ly); return Ly; };
    const S = SOL, flut = fly ? (mode === 1 ? 1 : -0.6) : sw * 0.4;
    // ---- four wings, two pairs, all behind the body: the great upper pair and a smaller lower pair beating out of phase ----
    // Standing, the great pair is folded over the lesser one in a deep bundle down its back, and half raised when it strikes or casts
    const wroot = [-tW * 0.3 * K, (fy - shY + 0.3 * u) * K], W4 = pose.bare ? { far: [], near: [] } : Plumage.pairs({ f: wroot[0], y: wroot[1], h: s.h * K, len: 46 * K / G.SCALE, C: Plumage.angel(1, true), pairs: 2, beat: fly ? (mode === 1 ? [0.85, 0] : [-0.25, 1]) : null, open: !fly && (cast || pose.atk) ? (cast ? [0.75, 0.3] : pose.atk === 1 ? [0.7, 0.5] : [0.25, 0.4]) : null, lift: sw * 0.012 });
    const wingTips = W4.near.length ? W4.near[1].tips.map(([x, y]) => [cx + x / K, fy + y / K]) : [], wl = [], lay = (w, name, o) => { wl.push(layers.length); Plumage.stamp(layer(null, { line: '#3a342e', pt: [name, Object.assign({ root: [cx + wroot[0] / K, fy - wroot[1] / K], out: fly ? 0.95 : 0.5 }, o)] }).g, w, cx * K, fy * K); };
    for (const w of W4.far) lay(w, 'wingF'); W4.near.forEach((w, i) => lay(w, 'wingN', i || !fly ? null : { pair: 'low' })); // (in flight the near lower wing is a sheet of its own)
    // ---- the far arm hangs at the front edge of the chest, fist clenched (thrust forward instead when casting) ----
    pt = ['armF']; if (!cast) {
      const back = fly ? 0.6 : 0.4 + sw * 0.4, bsx = cx + tW * 0.36, ex = bsx + Math.sin(back) * 2.6 * u, ey = shY + Math.cos(back) * 2.6 * u, hx2 = bsx + Math.sin(back) * 4.9 * u, hy2 = shY + Math.cos(back) * 4.9 * u;
      layer(S.cloth, { bias: -0.8 }).P.l(bsx, shY, ex, ey, 2 * u * b, '#fff');
      const br = layer(S.leather, { bias: -0.5 }); br.P.l(ex, ey, hx2, hy2, 1.75 * u * b, '#fff');
      br.D().l(ex + (hx2 - ex) * 0.15, ey + (hy2 - ey) * 0.15, ex + (hx2 - ex) * 0.62, ey + (hy2 - ey) * 0.62, 1.05 * u, '#a87420'); // gilded plate on the bracer
      layer(S.skin, { bias: -0.6 }).P.e(hx2 + 0.1 * u, hy2 + 0.4 * u, 1.1 * u, 1.15 * u, '#fff');
    }
    // ---- …or thrust forward from behind the chest, palm open and blazing with holy light ----
    let castPt = null;
    if (cast) {
      const csx = cx + tW * 0.34, csy = shY + 0.3 * u, chx = cx + tW * 0.62 + 4.4 * u, chy = shY - 0.5 * u, ex = (csx + chx) / 2, ey = (csy + chy) / 2 + 0.7 * u;
      layer(S.cloth).P.l(csx, csy, ex, ey, 1.95 * u * b, '#fff');
      const cb = layer(S.leather); cb.P.l(ex, ey, chx - 0.6 * u, chy, 1.7 * u * b, '#fff'); cb.D().l(ex + 0.4 * u, ey - 0.1 * u, chx - 1.4 * u, chy - 0.1 * u, 1.05 * u, '#d8a43a');
      const ch = layer(S.skin); ch.P.e(chx, chy, 1.05 * u, 1.15 * u, '#fff'); ch.P.r(chx + 0.6 * u, chy - 1.4 * u, 0.7 * u, 1.1 * u, '#fff'); ch.P.r(chx + 0.9 * u, chy - 0.2 * u, 0.9 * u, 0.6 * u, '#fff'); // fingers spread
      castPt = [chx + 1.3 * u, chy - 0.3 * u];
    }
    // ---- long auburn hair falling down the back (streaming behind in flight) ----
    pt = ['mane', { zs: 1.2 }]; const hs = fly ? 1.4 : 0.6 + sw * 0.2, k4 = (x, y) => [x * K, y * K];
    picture(layer, 'solar', (R) => G.Eight.PX.tress(R, { a: k4(hx - hr * 0.45, hy - hr * 0.6), m: k4(hx - hr * 1.0 - hs * 0.5 * u, hy + hr * 1.3), b: k4(hx - hr * 1.05 - hs * 1.5 * u, hy + hr * 3.4), w: [hr * 0.6 * K, hr * 0.78 * K, hr * 0.62 * K], n: 3, pal: 'solar', seed: 1 }));
    // ---- legs: wrapped leather boots below the robe (striding on the ground, trailing together in flight) ----
    const GA = !fly && G.Gait && G.Gait.two(pose, { k: K, A: legL * 0.62, up: 1.9 * u, leg: legL, bob: 0, n: 0, f: 0.4 * u, L: 3.2 * u, fc: 0.6 * u, kind: 'boot' }); // (walking, js/gait.js)
    const leg = (ox, lean, near) => {
      const Fg = GA && (near ? GA.n : GA.f), fx2 = Fg ? cx + Fg.X : cx + ox + lean, fyy = Fg ? fy + Fg.y : fy - bob * 0.2 - (fly ? 0.8 * u : 0), [kx, ky] = Fg ? G.Gait.knee(cx + ox * 0.5, hipY, fx2, fyy, legL * 0.54, legL * 0.5, 1) : [cx + ox + lean * 0.45, hipY + legL * 0.52];
      pt = [near ? 'legN' : 'legF']; const L = layer(S.leather, { bias: near ? 0 : -0.7 }); L.P.l(cx + ox, hipY, kx, ky, 1.9 * u * b, '#fff'); L.P.l(kx, ky, fx2, fyy, 1.75 * u * b, '#fff');
      if (fly) L.P.p([[fx2 - 1 * u, fyy - 1.4 * u], [fx2 + 1.5 * u, fyy + 0.4 * u], [fx2 - 0.8 * u, fyy + 0.6 * u]], '#fff');
      else L.P.p([[fx2 - 1.1 * u, fy - 1.9 * u], [fx2 + 1.1 * u, fy - 1.9 * u], [fx2 + 2 * u, fy - 0.4 * u], [fx2 + 1.8 * u, fy], [fx2 - 1.1 * u, fy]], '#fff');
      const D = L.D(), gc = near ? '#d8a43a' : '#8a6420'; // criss-crossed gold straps up the shin
      for (let k = 0; k < 3; k++) { const t = 0.25 + k * 0.22, x = kx + (fx2 - kx) * t, y = ky + (fyy - ky) * t; D.l(x - 0.8 * u, y - 0.5 * u, x + 0.8 * u, y + 0.4 * u, 0.8, gc); }
    };
    if (fly) { leg(-0.7 * u, -1.8 * u, false); leg(0.5 * u, -1.1 * u, true); }
    else { leg(-sw * 1.5 * u - 0.5 * u, -sw * 1.2 * u, false); leg(sw * 1.5 * u + 0.5 * u, sw * 1.2 * u, true); }
    // ---- the long white robe: flared to the shins, swept back and rippling in flight ----
    pt = ['robe', { zs: 1.15 }]; const rb = layer(S.robe, { noise: 0.35 }), hem = fly ? fy - 3.2 * u : fy - 2.1 * u;
    const robe = fly
      ? [[cx - tW * 0.47, hipY - 0.6 * u], [cx + tW * 0.48, hipY - 0.6 * u], [cx + tW * 0.6, hipY + 2.4 * u], [cx + tW * 0.25, hem], [cx - tW * 0.35, hem + 0.6 * u + flut * 0.6 * u], [cx - tW * 1.0, hem - 0.4 * u - flut * 0.5 * u], [cx - tW * 1.3 - flut * 0.6 * u, hem - 1.6 * u], [cx - tW * 0.72, hipY + 1.4 * u]]
      : [[cx - tW * 0.47, hipY - 0.6 * u], [cx + tW * 0.48, hipY - 0.6 * u], [cx + tW * 0.66, hipY + 2.6 * u], [cx + tW * 0.86 + sw * 0.7 * u, hem], [cx + tW * 0.3, hem + 0.5 * u], [cx - tW * 0.3, hem + 0.3 * u], [cx - tW * 0.9 - sw * 0.6 * u, hem - 0.2 * u], [cx - tW * 0.74, hipY + 2.4 * u]];
    rb.P.p(robe, '#fff');
    const rd = rb.D(); // folds hanging from the sash: shadowed creases with a lit ridge beside each
    for (let k = 0; k < 4; k++) { const t = (k + 0.5) / 4, x0 = cx - tW * 0.45 + t * tW * 0.95, x1 = x0 + (fly ? -tW * 0.3 - k * 0.8 * u : (k - 1.5) * 0.9 * u + sw * 0.4 * u);
      rd.l(x0, hipY + 0.6 * u, x1, hem - 0.6 * u, 0.85, k % 2 ? '#8e8a92' : '#a29e9e'); rd.l(x0 + 1, hipY + 1.2 * u, x1 + 1, hem - 1.2 * u, 0.8, '#f2eee6'); }
    rd.l(robe[3][0], robe[3][1] - 0.5, robe[4][0], robe[4][1] - 0.5, 0.9, '#dca232'); rd.l(robe[4][0], robe[4][1] - 0.5, robe[5][0], robe[5][1] - 0.5, 0.9, '#dca232'); for (let k = 0; k < 6; k++) { const t = (k + 0.5) / 6; rd.px(robe[3][0] + (robe[5][0] - robe[3][0]) * t, robe[3][1] + (robe[5][1] - robe[3][1]) * t - 2.6, '#e8b84c'); } // the hem, worked in gold thread
    // ---- torso: the open-collared tunic (chest showing), the wide blue-grey sash with a hanging end ----
    const to = layer(S.cloth, { noise: 0.3 });
    to.P.p([[cx - tW * 0.4, tTop], [cx + tW * 0.42, tTop], [cx + tW * 0.66, tTop + 0.9 * u], [cx + tW * 0.64, tTop + tH * 0.42], [cx + tW * 0.46, hipY - 0.4 * u], [cx - tW * 0.42, hipY - 0.4 * u], [cx - tW * 0.56, tTop + tH * 0.45], [cx - tW * 0.62, tTop + 0.9 * u]], '#fff'); // broad shoulders tapering to the waist
    const td = to.D();
    td.p([[cx + tW * 0.18, tTop + 0.1 * u], [cx + tW * 0.62, tTop + 0.1 * u], [cx + tW * 0.58, tTop + tH * 0.28], [cx + tW * 0.42, tTop + tH * 0.52]], '#b8743e'); // the open collar: chest
    td.l(cx + tW * 0.5, tTop + tH * 0.12, cx + tW * 0.56, tTop + tH * 0.3, 0.9, '#e2a06a');
    td.l(cx + tW * 0.16, tTop + 0.2 * u, cx + tW * 0.4, tTop + tH * 0.52, 0.9, '#dca232'); td.l(cx + tW * 0.3, tTop + tH * 0.28, cx + tW * 0.5, tTop + tH * 0.3, 0.8, '#8a4c2c'); // the collar's gilded edge, the breast's line
    td.l(cx - tW * 0.05, tTop + 0.4 * u, cx + tW * 0.4, tTop + tH * 0.5, 0.8, '#6a3a1a'); // a cord round the neck…
    td.r(cx + tW * 0.36, tTop + tH * 0.46, 1, 1.6 * u, '#eebc48'); td.r(cx + tW * 0.3, tTop + tH * 0.52, 2, 0.75, '#eebc48'); // …with a small gold cross
    for (let k = 0; k < 2; k++) td.l(cx - tW * (0.35 - k * 0.3), tTop + tH * 0.35, cx - tW * (0.25 - k * 0.3), hipY - 1.6 * u, 0.8, '#a89f92'); // tunic creases
    const sa = layer(S.sash, { noise: 0.25 });
    sa.P.p([[cx - tW * 0.48, hipY - 2.1 * u], [cx + tW * 0.5, hipY - 2.0 * u], [cx + tW * 0.52, hipY - 0.2 * u], [cx - tW * 0.5, hipY - 0.3 * u]], '#fff'); // round the narrow waist
    sa.P.p([[cx - tW * 0.5, hipY - 1.0 * u], [cx - tW * 0.3, hipY - 0.6 * u], [cx - tW * 0.55 - flut * 0.8 * u - (fly ? 1.4 * u : 0), hipY + 3.4 * u], [cx - tW * 0.8 - flut * 0.8 * u - (fly ? 1.6 * u : 0), hipY + 3.0 * u]], '#fff'); // the knotted end
    const sd = sa.D(); for (let k = 0; k < 2; k++) sd.l(cx - tW * 0.5, hipY - (1.55 - k * 0.7) * u, cx + tW * 0.55, hipY - (1.45 - k * 0.7) * u, 0.8, k ? '#3a4c64' : '#a8bed6'); // its folds
    { const ex0 = cx - tW * 0.68 - flut * 0.8 * u - (fly ? 1.5 * u : 0), ey0 = hipY + 3.0 * u, bx = cx + tW * 0.3, by = hipY - 1.15 * u; sd.l(cx - tW * 0.42, hipY - 0.5 * u, ex0 + 0.3 * u, ey0 - 0.6 * u, 0.8, '#b2c6dc'); sd.l(ex0 - 0.7 * u, ey0 - 0.3 * u, ex0 + 0.7 * u, ey0 + 0.2 * u, 0.9, '#eebc48'); sd.r(bx - 1.2, by - 1.2, 2.4, 2.4, '#dca232'); sd.r(bx - 1.2, by - 1.2, 1.6, 0.8, '#fff2a6'); sd.px(bx, by, '#3aa4e8'); } // its fringe, and a clasp with a blue stone
    // ---- neck and head: a strong profile facing right, auburn hair swept back, a heavy brow ----
    const headL = () => {
    pt = ['head']; const nk = layer(S.skin, { edge: false }); nk.P.r(hx - hr * 0.7, hy + hr * 0.4, hr * 1.1, tTop - hy - hr * 0.2, '#fff');
    picture(layer, 'solar', (R) => AngelArt.head('solar', 'e', 3, hx * K, hy * K, R.px)); // (the head and the hair over it: AngelArt)
    };
    headL();
    // ---- the gilded pauldron on the near shoulder, back on the trunk (seen a little from the front) ----
    pt = ['armN']; const pa = layer(S.gold), px0 = cx - tW * 0.24, py0 = shY - 0.2 * u;
    pa.P.e(px0, py0, 2.1 * u * b * 0.82, 1.55 * u, '#fff'); pa.P.p([[px0 - 1.7 * u, py0 + 0.6 * u], [px0 + 1.8 * u, py0 + 0.5 * u], [px0 + 1.2 * u, py0 + 1.8 * u], [px0 - 1.1 * u, py0 + 1.9 * u]], '#fff');
    const pd = pa.D(); pd.l(px0 - 1.5 * u, py0 + 0.55 * u, px0 + 1.6 * u, py0 + 0.45 * u, 0.8, '#7a4a10'); pd.l(px0 - 1.2 * u, py0 + 1.25 * u, px0 + 1.3 * u, py0 + 1.15 * u, 0.8, '#7a4a10'); // plate ridges
    pd.l(px0 - 1.1 * u, py0 - 0.7 * u, px0 + 0.9 * u, py0 - 0.8 * u, 0.8, '#fff2a6'); pd.e(px0 - 0.1 * u, py0 - 0.05 * u, 0.6 * u, 0.55 * u, '#3a78e0'); pd.px(px0 - 0.4 * u, py0 - 0.4 * u, '#dff2ff'); // engraved boss, catching the light
    // ---- the sword arm and the longsword: steel blade wreathed in holy fire, gilded guard, blue pommel stone ----
    let a = cast ? 2.95 : pose.atk === 1 ? -2.45 : pose.atk === 2 ? 0.55 : fly ? -1.15 + (pose.wing === 1 ? -0.12 : 0.1) : -0.95 + sw * 0.2;
    if (pose.atk === 2 && !fly && !cast) { const hy0 = shY + Math.sin(0.72) * 6.4 * u, room = fy - 1.5 * u - hy0; a = Math.min(a, Math.asin(Math.max(-1, Math.min(1, room / (19 * u))))); } // the downstroke ends at the ground, not through it
    const up = pose.atk === 1 && !cast, ad = cast ? 2.0 : up ? -1.98 : pose.atk === 2 ? 0.72 : a + 1.35, armL = (cast ? 5.4 : 6.4) * u, fsx = cx - tW * 0.18, hX = fsx + Math.cos(ad) * armL, hY = shY + Math.sin(ad) * armL, bend = (up ? -1.3 : cast ? 0.5 : 1.1) * u, ex2 = (fsx + hX) / 2 - Math.sin(ad) * bend, ey2 = (shY + hY) / 2 + Math.cos(ad) * bend;
    const dx = Math.cos(a), dy = Math.sin(a), Lb = 16.5, bw = 1.7 * u, at = (l, q = 0) => [hX + dx * l * u - dy * q, hY + dy * l * u + dx * q];
    pt = ['weaponN']; const bl = layer(S.steel, { rim: true }); // the blade: a long tapering point
    bl.P.p([at(1.6, bw * 0.5), at(Lb - 2.4, bw * 0.42), at(Lb), at(Lb - 2.4, -bw * 0.42), at(1.6, -bw * 0.5)], '#fff');
    const bd = bl.D(); bd.l(...at(2.4), ...at(Lb - 3), 0.85, '#5a6474'); bd.l(...at(2.2, -bw * 0.3), ...at(Lb - 1.2, -bw * 0.08), 0.8, '#ffffff'); // the fuller, a bright edge
    const gu = layer(S.gold); // the guard, its quillons curling toward the blade, and the grip
    gu.P.l(...at(1.2, -2.9 * u), ...at(1.2, 2.9 * u), 1.15 * u, '#fff'); gu.P.l(...at(1.2, 2.8 * u), ...at(2.4, 3.3 * u), 0.9 * u, '#fff'); gu.P.l(...at(1.2, -2.8 * u), ...at(2.4, -3.3 * u), 0.9 * u, '#fff');
    gu.P.e(...at(1.3), 0.95 * u, 0.95 * u, '#fff');
    const gp = layer(S.leather); gp.P.l(...at(1.0), ...at(-2.6), 1.15 * u, '#fff'); const gpd = gp.D(); for (let k = 0; k < 3; k++) gpd.l(...at(-0.4 - k * 0.8, -0.5 * u), ...at(-0.8 - k * 0.8, 0.5 * u), 0.8, '#b0824e');
    const pm = layer(S.gold); pm.P.e(...at(-3.1), 0.95 * u, 0.95 * u, '#fff'); const pmd = pm.D(); pmd.e(...at(-3.1), 0.55 * u, 0.55 * u, '#3a78e0'); pmd.px(at(-3.1)[0] - 0.4, at(-3.1)[1] - 0.6, '#cfe6ff'); // the blue pommel stone
    pt = ['armN']; layer(S.cloth).P.l(fsx, shY, ex2, ey2, 2 * u * b, '#fff'); // the sleeve
    const fb = layer(S.leather); fb.P.l(ex2, ey2, hX, hY, 1.8 * u * b, '#fff'); fb.D().l(ex2 + (hX - ex2) * 0.12, ey2 + (hY - ey2) * 0.12, ex2 + (hX - ex2) * 0.66, ey2 + (hY - ey2) * 0.66, 1.1 * u, '#d8a43a'); // the bracer's gilded plate
    layer(S.skin).P.e(hX, hY, 1.05 * u, 1.05 * u, '#fff'); // the fist round the grip
    // holy fire licking up along the blade (always rising, whatever the blade's angle)
    pt = ['weaponN']; const FL = layer(null, { line: '#6a1e06', edge: false }), glowPts = [];
    for (let k2 = 3; k2 <= Lb - 1; k2 += 2.1) { const [bx, by] = at(k2, 0), hgt = (1.6 + ((k2 * 7 + ph * 3 + (pose.atk || 0)) % 3) * 0.45) * u, sway = Math.sin(k2 * 1.7 + ph * 2) * 0.5 * u;
      FL.P.p([[bx - 0.9 * u, by + 0.3 * u], [bx + sway, by - hgt], [bx + 0.9 * u, by + 0.3 * u]], k2 % 4.2 < 2.1 ? '#ff8a1e' : '#ffb636');
      FL.P.p([[bx - 0.45 * u, by + 0.2 * u], [bx + sway * 0.6, by - hgt * 0.6], [bx + 0.45 * u, by + 0.2 * u]], '#fff0a0');
      glowPts.push([bx, by - hgt * 0.3, 2.4 * u, '#ff9a2a']); }
    const own = Uint8Array.from(solCompose(c, layers), (v) => v + 1), cxp = Math.round(cx * K), fyp = Math.round(fy * K);
    // ---- light: halo, the eye's glow, the holy fire, radiant primaries, a faint aura and the casting palm ----
    ringOn(c, hx - 0.3 * u, ringY, ringR, 3, s.haloC, 0.155);
    for (const [x, y, r, col] of glowPts) glow(c, x, y, r, col, 0.3);
    for (const [x, y] of wingTips) glow(c, x, y, 2.2 * u, '#fff6c0', 0.2);
    glow(c, cx, tTop + tH * 0.5, 10 * u, s.haloC, 0.08);
    if (castPt) { glow(c, castPt[0], castPt[1], 6 * u, '#fff2a0', 0.55); glow(c, castPt[0], castPt[1], 2.8 * u, '#ffffff', 0.85); px(c, castPt[0], castPt[1], '#ffffff', 2, 2); }
    // where the body bends, for the ragdoll (js/ragdoll.js): canvas pixels from the feet anchor. The long robe folds as a robe does
    // (at the hip and the knee, legs and all); both arms bend at the elbow (the far one is the casting arm when it casts); the
    // longsword goes with the sword hand, pommel to point; the wings ride the body
    const rl = (x, y) => [(x - cx) * K, (y - fy) * K];
    const back = fly ? 0.6 : 0.4 + sw * 0.4, bsx = cx + tW * 0.36, bex = bsx + Math.sin(back) * 2.6 * u, bey = shY + Math.cos(back) * 2.6 * u, bhx = bsx + Math.sin(back) * 4.9 * u, bhy = shY + Math.cos(back) * 4.9 * u;
    const csx = cx + tW * 0.34, csy = shY + 0.3 * u, chx = cx + tW * 0.62 + 4.4 * u, chy = shY - 0.5 * u;
    const wp0 = rl(...at(-3.1)), wp1 = rl(...at(Lb));
    const joints = { neck: rl(hx - 0.2 * u, tTop + 0.2 * u), pelvis: rl(cx, hipY), head: rl(hx, hy), hr: hr * 1.15 * K, tw: tW * 0.55 * K, aw: 0.95 * u * b * K, lw: 0.95 * u * b * K, robe: true,
      shF: rl(fsx, shY), elF: rl(ex2, ey2), haF: rl(hX, hY), shB: cast ? rl(csx, csy) : rl(bsx, shY), elB: cast ? rl((csx + chx) / 2, (csy + chy) / 2 + 0.7 * u) : rl(bex, bey), haB: cast ? rl(chx, chy) : rl(bhx, bhy),
      wpn: [wp0[0], wp0[1], wp1[0], wp1[1], bw * 0.6 * K],
      headX: [[...rl(hx - 0.3 * u - ringR * 0.65, ringY), ...rl(hx - 0.3 * u + ringR * 0.65, ringY), ringR * 0.5 * K]], // (the halo goes with the head, not with the wing it touches)
      wings: W4.far.concat(W4.near).map((r, i) => ({ at: r.root, near: false, over: i, segs: r.segs, has: (x, y) => { const X = Math.floor(x + cx * K + 1e-6), Y = Math.floor(y + fy * K + 1e-6), u = X - cxp - r.x0, v = Y - fyp - r.y0; return !(u >= 0 && v >= 0 && u < r.w && v < r.h && r.ly[v * r.w + u]) ? 0 : own[Y * c.width + X] === wl[i] + 1 ? 2 : 1; } })) }; // (all four wings sit behind the body, each hinged at its root)
    return { c, ax: cx * K, ay: fy * K, h: (fy - tTop + 7.203 * u) * K, face: { x: (hx + 0.2 * u) * K, y: hy * K, r: 2.94 * u * K }, joints, wroot };
  }

  // =====================================================================
  //  LIGHTWARDEN — a slender rare angel healer, hand-shaded like the Solar (solCompose): long pale-gold hair, a flowing
  //  white robe with a stole, ONE pair of feathered wings, a halo, and a lantern staff whose light heals.
  //  T1 Lightwarden: plain robe, pale blue stole, wooden staff, small brass lantern, a modest halo.
  //  T2 Dawnwarden: gold-trimmed robe and stole, silver staff, an ornate lantern, a circlet, broader wings, brighter halo.
  //  T3 Seraph of Mercy: white-and-gold robes with a gilded collar, a gold staff with a star-lantern, great gold-tipped
  //  wings and a blazing halo. Frames carry .tip (the lantern, canvas px from the anchor) for the healing beam.
  // =====================================================================
  const LWR = {
    skin: ['#64505a', '#a08894', '#d2c0c4', '#efe2de', '#fffaf4'],
    hair: ['#4a3a1c', '#86703c', '#c8b06a', '#ead89c', '#fff6d6'],
    robe: ['#6e6c84', '#a4a2b8', '#d9d8e4', '#f3f2fa', '#ffffff'],
    stole: { 1: ['#2c4a6c', '#4a78a4', '#74a8d4', '#a4ccee', '#dcf0fc'], 2: ['#1c3260', '#30569c', '#4c80cc', '#84aee8', '#c4dcf8'], 3: ['#6a4410', '#9c6c1e', '#cc982e', '#ecc45a', '#fff2b0'] },
    wood: ['#24160a', '#4a2e16', '#74502a', '#a07a46', '#c8a26a'],
    brass: ['#2e1e08', '#5e4214', '#97702a', '#c8a048', '#f0d88a'],
  };
  function lightwarden(pose, tier) {
    const T = Math.max(1, Math.min(3, tier || 1)), t2 = T >= 2, t3 = T >= 3, S = SOL;
    const W0 = 66, CH = 58, u = 18 / 16, b = 0.86;
    const fly = !!pose.wing, mode = fly ? pose.wing : 0, cast = !!pose.shoot, heal = pose.atkVar === 'heal' ? (pose.atk || 1) : 0, atk = heal || cast ? 0 : pose.atk || 0;
    const [c] = cv(W0, CH), layers = [];
    const cx = W0 * 0.56, fy = CH - 3, ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2);
    const bob = fly ? (mode === 1 ? -0.8 * u : 0.5 * u) : Math.abs(Math.cos(ph * Math.PI / 2)) * 0.4 * u;
    const legL = 5.4 * u, hipY = fy - legL - bob + (fly ? 1.0 * u : 0);
    const tH = 5.3 * u, tW = 4.3 * u * b, tTop = hipY - tH;
    const hr = 2.0 * u, hx = cx + 0.55 * u, hy = tTop - 2.3 * u, shY = tTop + 1.0 * u, [ringY, ringR] = AngelArt.ring('lightwarden', 'e', T, hy * K).map((v) => v / K);
    let pt = null; const layer = (ramp, o = {}) => { const [lc, lg, lP] = cv(W0, CH), Ly = Object.assign({ ramp, c: lc, g: lg, P: lP, pt }, o);
      Ly.D = () => { if (!Ly.dc) { const [dc, dg, dP] = cv(W0, CH); Ly.dc = dc; Ly.dg = dg; Ly.dP = dP; } return Ly.dP; }; layers.push(Ly); return Ly; };
    const flut = fly ? (mode === 1 ? 1 : -0.6) : sw * 0.4, trim = t2 ? '#e8b440' : null;
    const metal = t3 ? S.gold : t2 ? S.steel : LWR.wood, stole = LWR.stole[T];
    // ---- one pair of feathered wings behind the body: folded on the ground, beating in flight ----
    const wroot = [-tW * 0.3 * K, (fy - shY + 0.3 * u) * K], W2 = pose.bare ? { far: [], near: [] } : Plumage.pairs({ f: wroot[0], y: wroot[1], h: 18 * K, len: [26, 29, 32.5][T - 1], C: Plumage.angel(T), pairs: 1, beat: fly ? (mode === 1 ? [0.85, 0] : [-0.25, 1]) : null, lift: sw * 0.012,
      open: fly ? null : heal === 2 ? [1, 0.05] : heal || cast ? [0.75, 0.35] : atk ? (atk === 1 ? [0.7, 0.5] : [0.25, 0.4]) : null }); // (flung wide and high as the light pours down)
    const wingTips = W2.near.length ? W2.near[0].tips.map(([x, y]) => [cx + x / K, fy + y / K]) : [];
    for (const [L, name] of [[W2.far, 'wingF'], [W2.near, 'wingN']]) for (const w of L) Plumage.stamp(layer(null, { line: '#3a342e', pt: [name, { root: [cx + wroot[0] / K, fy - wroot[1] / K], out: fly ? 0.95 : 0.5 }] }).g, w, cx * K, fy * K);
    // ---- long pale-gold hair down the back (streaming in flight) ----
    pt = ['mane', { zs: 1.2 }]; const hs = fly ? 1.5 : 0.7 + sw * 0.2, k4 = (x, y) => [x * K, y * K];
    picture(layer, 'lightwarden', (R) => G.Eight.PX.tress(R, { a: k4(hx - hr * 0.45, hy - hr * 0.5), m: k4(hx - hr * 0.95 - hs * 0.5 * u, hy + hr * 1.3), b: k4(hx - hr * 0.9 - hs * 1.5 * u, hy + hr * 3.3), w: [hr * 0.6 * K, hr * 0.64 * K, hr * 0.42 * K], n: 3, pal: 'lightwarden', seed: 1 }));
    // ---- the far arm: hangs at the side; raised forward, palm up, as the light falls; trails back while casting ----
    { const bsx = cx + tW * 0.32;
      let ex, ey, hx2, hy2;
      if (heal) { const k = heal === 2 ? 1 : 0.6; ex = bsx + 2 * u * k; ey = shY + 2.4 * u; hx2 = bsx + 4.4 * u * k + 0.8 * u; hy2 = shY + 2.2 * u - 1.2 * u * k; }
      else { const back = cast ? 0.15 : fly ? 0.6 : 0.3 + sw * 0.4; ex = bsx + Math.sin(back) * 2.6 * u; ey = shY + Math.cos(back) * 2.6 * u; hx2 = bsx + Math.sin(back) * 4.8 * u; hy2 = shY + Math.cos(back) * 4.8 * u; }
      pt = ['armF']; layer(LWR.robe, { bias: -0.9 }).P.l(bsx, shY, ex, ey, 1.75 * u * b, '#fff'); // the wide sleeve
      const sl = layer(LWR.robe, { bias: -0.7 }); sl.P.l(ex, ey, hx2, hy2, 1.5 * u * b, '#fff'); if (trim) sl.D().l(hx2 - (hx2 - ex) * 0.2, hy2 - (hy2 - ey) * 0.2, hx2 - (hx2 - ex) * 0.05, hy2 - (hy2 - ey) * 0.05, 1.3 * u, '#a87c22');
      layer(LWR.skin, { bias: -0.5 }).P.e(hx2 + 0.2 * u, hy2 + (heal ? -0.2 : 0.4) * u, 0.95 * u, 1.0 * u, '#fff'); }
    // ---- feet below the hem: bare, with gold sandal straps (pointed and trailing in flight) ----
    const GA = !fly && G.Gait && G.Gait.two(pose, { k: K, A: legL * 0.5, up: 1.5 * u, leg: legL, bob: 0, n: 0, f: 0.4 * u, L: 2.8 * u, fc: 0.5 * u, kind: 'bare' }); // (walking, js/gait.js)
    const foot = (ox, lean, near) => {
      pt = [near ? 'legN' : 'legF']; const Fg = GA && (near ? GA.n : GA.f), fx2 = Fg ? cx + Fg.X : cx + ox + lean, fyy = Fg ? fy + Fg.y : fy - bob * 0.2 - (fly ? 0.8 * u : 0), L = layer(LWR.skin, { bias: near ? 0 : -0.7 });
      L.P.l(cx + ox + lean * 0.5, hipY + legL * 0.55, fx2, fyy - 0.6 * u, 1.3 * u * b, '#fff');
      if (fly) L.P.p([[fx2 - 0.8 * u, fyy - 1.2 * u], [fx2 + 1.4 * u, fyy + 0.5 * u], [fx2 - 0.6 * u, fyy + 0.4 * u]], '#fff');
      else L.P.p([[fx2 - 0.9 * u, fy - 1.3 * u], [fx2 + 0.9 * u, fy - 1.4 * u], [fx2 + 1.9 * u, fy - 0.3 * u], [fx2 + 1.7 * u, fy], [fx2 - 0.9 * u, fy]], '#fff');
      L.D().l(fx2 - 0.6 * u, fyy - 1.1 * u, fx2 + 0.8 * u, fyy - 0.5 * u, 0.7, near ? '#e0b048' : '#8a6420');
    };
    if (fly) { foot(-0.6 * u, -1.8 * u, false); foot(0.4 * u, -1.0 * u, true); }
    else { foot(-sw * 1.3 * u - 0.4 * u, -sw * 1.0 * u, false); foot(sw * 1.3 * u + 0.4 * u, sw * 1.0 * u, true); }
    // ---- the long robe: to the ankles, swept back and rippling in flight ----
    pt = ['robe', { zs: 1.15 }]; const rb = layer(LWR.robe, { noise: 0.3 }), hem = fly ? fy - 2.8 * u : fy - 1.7 * u;
    const robe = fly
      ? [[cx - tW * 0.45, hipY - 0.6 * u], [cx + tW * 0.46, hipY - 0.6 * u], [cx + tW * 0.62, hipY + 2.6 * u], [cx + tW * 0.3, hem], [cx - tW * 0.3, hem + 0.6 * u + flut * 0.6 * u], [cx - tW * 1.05, hem - 0.3 * u - flut * 0.5 * u], [cx - tW * 1.4 - flut * 0.6 * u, hem - 1.5 * u], [cx - tW * 0.72, hipY + 1.4 * u]]
      : [[cx - tW * 0.45, hipY - 0.6 * u], [cx + tW * 0.46, hipY - 0.6 * u], [cx + tW * 0.68, hipY + 2.6 * u], [cx + tW * 0.92 + sw * 0.6 * u, hem], [cx + tW * 0.3, hem + 0.5 * u], [cx - tW * 0.3, hem + 0.3 * u], [cx - tW * 0.95 - sw * 0.6 * u, hem - 0.2 * u], [cx - tW * 0.76, hipY + 2.4 * u]];
    rb.P.p(robe, '#fff');
    const rd = rb.D();
    for (let k = 0; k < 4; k++) { const t = (k + 0.5) / 4, x0 = cx - tW * 0.42 + t * tW * 0.9, x1 = x0 + (fly ? -tW * 0.3 - k * 0.8 * u : (k - 1.5) * 0.9 * u + sw * 0.4 * u);
      rd.l(x0, hipY + 0.6 * u, x1, hem - 0.6 * u, 0.8, k % 2 ? '#9896aa' : '#aeacbc'); rd.l(x0 + 1, hipY + 1.2 * u, x1 + 1, hem - 1.2 * u, 0.75, '#f6f4fc'); }
    if (trim) { rd.l(robe[3][0], robe[3][1] - 0.5, robe[4][0], robe[4][1] - 0.5, 1.0 * u, t3 ? '#f0c450' : '#d8a43a'); rd.l(robe[4][0], robe[4][1] - 0.5, robe[5][0], robe[5][1] - 0.5, 1.0 * u, t3 ? '#f0c450' : '#d8a43a'); rd.l(robe[5][0], robe[5][1] - 0.5, robe[6][0], robe[6][1] - 0.5, 1.0 * u, t3 ? '#c89430' : '#a87c22'); }
    else rd.l(robe[3][0], robe[3][1] - 0.4, robe[5][0], robe[5][1] - 0.4, 0.85, '#b4b2c2');
    // ---- the bodice: slender, high-collared ----
    const to = layer(LWR.robe, { noise: 0.2, bias: 0.6 });
    to.P.p([[cx - tW * 0.4, tTop], [cx + tW * 0.4, tTop], [cx + tW * 0.6, tTop + 0.9 * u], [cx + tW * 0.56, tTop + tH * 0.45], [cx + tW * 0.42, hipY - 0.4 * u], [cx - tW * 0.4, hipY - 0.4 * u], [cx - tW * 0.5, tTop + tH * 0.45], [cx - tW * 0.56, tTop + 0.9 * u]], '#fff');
    const tdl = to.D(); tdl.l(cx - tW * 0.1, tTop + tH * 0.3, cx - tW * 0.05, hipY - 1.4 * u, 0.75, '#a6a4b6');
    // ---- the stole: over the near shoulder and down the front, its end hanging past the belt ----
    const st = layer(stole, { noise: 0.15, bias: 0.8 });
    st.P.p([[cx + tW * 0.05, tTop - 0.2 * u], [cx + tW * 0.55, tTop + 0.4 * u], [cx + tW * 0.5, hipY + 2.6 * u + flut * 0.3 * u], [cx + tW * 0.12, hipY + 2.9 * u + flut * 0.4 * u], [cx + tW * 0.08, tTop + tH * 0.4]], '#fff');
    const sd = st.D();
    if (trim) { sd.l(cx + tW * 0.08, tTop + tH * 0.35, cx + tW * 0.12, hipY + 2.7 * u, 0.8, t3 ? '#fff6d0' : '#e8b440'); sd.l(cx + tW * 0.5, tTop + tH * 0.3, cx + tW * 0.48, hipY + 2.4 * u, 0.8, t3 ? '#fff6d0' : '#e8b440'); }
    sd.l(cx + tW * 0.12, hipY + 2.6 * u, cx + tW * 0.5, hipY + 2.3 * u, 0.9, t3 ? '#7a4a10' : '#1c2a3e'); // its fringed end
    if (t2) { const my = tTop + tH * 0.55; sd.e(cx + tW * 0.3, my, 0.8 * u, 0.8 * u, t3 ? '#ffffff' : '#e8b440'); sd.px(cx + tW * 0.27, my - 0.4 * u, '#ffffff'); } // a sun badge
    // ---- the cord belt (rope → gold) ----
    const bl = layer(t2 ? S.gold : LWR.wood, { bias: t2 ? 0.2 : 0.4 });
    bl.P.p([[cx - tW * 0.46, hipY - 1.3 * u], [cx + tW * 0.46, hipY - 1.2 * u], [cx + tW * 0.46, hipY - 0.5 * u], [cx - tW * 0.46, hipY - 0.6 * u]], '#fff');
    bl.P.l(cx - tW * 0.3, hipY - 0.7 * u, cx - tW * 0.5 - flut * 0.5 * u, hipY + 2.2 * u, 0.7 * u, '#fff'); // a tasselled end
    // ---- T3: a gilded collar over the shoulders ----
    if (t3) { const gc = layer(S.gold, { bias: 0.3 }); gc.P.p([[cx - tW * 0.42, tTop - 0.3 * u], [cx + tW * 0.5, tTop - 0.3 * u], [cx + tW * 0.58, tTop + 1.1 * u], [cx + tW * 0.1, tTop + 1.9 * u], [cx - tW * 0.5, tTop + 1.1 * u]], '#fff');
      const gd = gc.D(); gd.e(cx + tW * 0.1, tTop + 1.2 * u, 0.55 * u, 0.55 * u, '#7ad8ff'); gd.px(cx + tW * 0.06, tTop + 0.95 * u, '#ffffff'); }
    // ---- neck and head: a gentle profile facing right ----
    const headL = () => {
    pt = ['head']; const nk = layer(LWR.skin, { edge: false }); nk.P.r(hx - hr * 0.6, hy + hr * 0.4, hr * 0.95, tTop - hy - hr * 0.2, '#fff');
    picture(layer, 'lightwarden', (R) => AngelArt.head('lightwarden', 'e', T, hx * K, hy * K, R.px)); // (the head, its hair and what it wears: AngelArt)
    };
    headL();
    // ---- the near arm and the lantern staff, over everything ----
    // a = the staff's angle (up the shaft toward the lantern); hand = where the near hand grips it
    let a, hX, hY;
    const fsx = cx - tW * 0.2; // (the near shoulder, back on the trunk: seen a little from the front)
    if (heal) { a = -Math.PI / 2 + (heal === 2 ? 0.32 : 0.42); hX = cx + (heal === 2 ? 4.8 : 4.4) * u; hY = heal === 2 ? tTop - 0.9 * u : tTop + 1.3 * u; } // raised high and forward, the lantern held up ahead of the face
    else if (cast) { a = -0.32; hX = cx + tW * 0.6 + 3.1 * u; hY = shY - 0.2 * u; } // thrust forward, the lantern blazing ahead
    else if (atk === 1) { a = -2.2; hX = cx - 2.8 * u; hY = shY - 4 * u; } // cocked back over the shoulder
    else if (atk === 2) { a = 0.25; hX = cx + tW * 0.6 + 2.8 * u; hY = shY + 1.6 * u; } // swung down and forward
    else { a = -Math.PI / 2 + 0.18 + (fly ? 0.12 : sw * 0.05); hX = cx + tW * 0.6 + 1.4 * u; hY = shY + 3.6 * u + (fly ? -0.4 * u : 0); } // carried upright at the side
    const bend = (atk === 1 ? -1 : heal ? 1.7 : 0.9) * u, sl2 = Math.hypot(hX - fsx, hY - shY), ex2 = (fsx + hX) / 2 - (hY - shY) / (sl2 || 1) * bend, ey2 = (shY + hY) / 2 + (hX - fsx) / (sl2 || 1) * bend;
    const dx = Math.cos(a), dy = Math.sin(a), up = 10.5 * u, down = (atk === 1 ? 2.4 : 4.2) * u, at = (l, q = 0) => [hX + dx * l - dy * q, hY + dy * l + dx * q];
    pt = ['weaponN']; const sf = layer(metal, { rim: true, bias: t2 ? 0.2 : 0 });
    sf.P.l(...at(-down), ...at(up - 1.6 * u), 0.95 * u, '#fff'); // the shaft
    const sfd = sf.D(); if (t2) for (let k = 0; k < 3; k++) { const q = at(-down + (k + 0.6) * 3.2 * u); sfd.l(q[0] - dy * 0.5 * u, q[1] + dx * 0.5 * u, q[0] + dy * 0.5 * u, q[1] - dx * 0.5 * u, 0.8, t3 ? '#fff2a6' : '#e8b440'); } // bands
    else sfd.l(...at(-down + 1 * u), ...at(up - 3 * u), 0.6, '#3a2410'); // grain
    // the lantern: a cap and hook, a cage round a glowing glass, a finial
    const [lx, ly] = at(up + 0.6 * u), lw = (t3 ? 1.9 : t2 ? 1.7 : 1.5) * u, lh = (t3 ? 2.5 : t2 ? 2.3 : 2.0) * u;
    const ln = layer(t2 ? metal : LWR.brass, { bias: 0.3 });
    ln.P.p([[lx - lw, ly - lh * 0.55], [lx + lw, ly - lh * 0.55], [lx + lw * 0.7, ly + lh * 0.6], [lx - lw * 0.7, ly + lh * 0.6]], '#fff'); // the body (the cage, filled; the glass is painted over it)
    ln.P.p([[lx - lw * 1.15, ly - lh * 0.55], [lx, ly - lh * 1.15], [lx + lw * 1.15, ly - lh * 0.55]], '#fff'); // the cap
    ln.P.r(lx - lw * 0.8, ly + lh * 0.55, lw * 1.6, 0.6 * u, '#fff'); // the base
    if (t3) { ln.P.p([[lx - 0.5 * u, ly - lh * 1.1], [lx, ly - lh * 1.1 - 1.6 * u], [lx + 0.5 * u, ly - lh * 1.1]], '#fff'); ln.P.l(lx - 1.1 * u, ly - lh * 1.1 - 0.7 * u, lx + 1.1 * u, ly - lh * 1.1 - 0.7 * u, 0.5 * u, '#fff'); } // a star finial
    const lnd = ln.D(), lit = heal || cast;
    lnd.p([[lx - lw * 0.72, ly - lh * 0.4], [lx + lw * 0.72, ly - lh * 0.4], [lx + lw * 0.5, ly + lh * 0.45], [lx - lw * 0.5, ly + lh * 0.45]], lit ? '#fff8d8' : '#ffe28a'); // the glass, alight
    lnd.p([[lx - lw * 0.32, ly - lh * 0.28], [lx + lw * 0.32, ly - lh * 0.28], [lx + lw * 0.22, ly + lh * 0.3], [lx - lw * 0.22, ly + lh * 0.3]], '#ffffff'); // the flame's heart
    lnd.l(lx, ly - lh * 0.42, lx, ly + lh * 0.46, 0.6, t3 ? '#a87c22' : t2 ? '#5a6474' : '#5e4214'); // the cage's bars
    // the sleeve, the forearm and the hand round the staff
    pt = ['armN']; layer(LWR.robe, { bias: -0.15 }).P.l(fsx, shY, ex2, ey2, 1.8 * u * b, '#fff');
    const fa = layer(LWR.robe); fa.P.l(ex2, ey2, hX, hY, 1.5 * u * b, '#fff'); if (trim) fa.D().l(hX - (hX - ex2) * 0.28, hY - (hY - ey2) * 0.28, hX - (hX - ex2) * 0.1, hY - (hY - ey2) * 0.1, 1.3 * u, t3 ? '#f0c450' : '#d8a43a');
    layer(LWR.skin).P.e(hX, hY, 0.95 * u, 0.95 * u, '#fff');
    solCompose(c, layers);
    // ---- light: halo, the lantern, radiant primaries ----
    ringOn(c, hx - 0.45 * u, ringY, ringR, T, t3 ? '#fff6c0' : '#ffe890', 0.155);
    glow(c, lx, ly, (lit ? 5 : 2.6) * u * (t3 ? 1.15 : 1), '#fff2a0', lit ? 0.55 : 0.3); if (lit) glow(c, lx, ly, 2.0 * u, '#ffffff', 0.75);
    if (t3) for (const [x, y] of wingTips) glow(c, x, y, 2 * u, '#ffe8a0', 0.22);
    if (heal === 2) glow(c, cx, tTop + tH * 0.4, 9 * u, '#fff6c0', 0.12);
    return { c, ax: cx * K, ay: fy * K, h: (fy - tTop + 7.55 * u) * K, face: { x: (hx + 0.2 * u) * K, y: hy * K, r: 3 * u * K }, tip: [(lx - cx) * K, (ly - fy) * K], wroot };
  }

  // =====================================================================
  //  PHOENIX — a great eagle of fire: a flat-browed raptor's head with a hooked beak, a pale hackled neck over a deep breast,
  //  long broad wings with parted primaries ("fingers"), feathered thighs and heavy talons, and a phoenix's streaming tail.
  //  T1 ember red under a golden head · T2 brighter, longer plumes, a swept flame crest · T3 white-gold, blue-white flame
  //  at every tip, the broadest wings and the longest tail.
  // =====================================================================
  const PHOENIX = [
    { head: '#ffc238', hs: '#ff8c1c', sock: '#9a2a06', neck: '#ff9c26', body: '#e8641c', breast: '#ff9030', wing: '#c8400f', cov: '#e8601a', tip: '#ff9a2c', edge: '#7a1c08', lite: '#ffcf70', flame: ['#ffd23a', '#ff7a1a'], tail: 3, tl: 17, span: 21, crest: 4 },
    { head: '#ffe262', hs: '#ffae2c', sock: '#a83408', neck: '#ffbe34', body: '#f28420', breast: '#ffb03a', wing: '#d84e12', cov: '#f47a1e', tip: '#ffc040', edge: '#8a240a', lite: '#ffe9a0', flame: ['#fff0a0', '#ffa02a'], tail: 4, tl: 23, span: 25, crest: 5 },
    { head: '#fffbe8', hs: '#ffdc8a', sock: '#b0561a', neck: '#ffe88e', body: '#ffc23a', breast: '#ffe07a', wing: '#f08a1c', cov: '#ffc040', tip: '#fff4c8', edge: '#a8480c', lite: '#fffdf0', flame: ['#fffbe0', '#ffd45a'], tail: 5, tl: 28, span: 29, crest: 6 },
  ];
  function phoenix(pose, tier) {
    const T = tier, C = PHOENIX[T - 1], t2 = T >= 2, t3 = T >= 3, k = [1.2, 1.38, 1.56][T - 1];
    const W = 88 * k, H = 72 * k, [c, g, P] = cv(W, H), V = A.beastKit(P, g), cx = W * 0.6, fy = H - 16 * k; // room below the anchor for the down-stroke
    const fly = !!pose.wing, mode = fly ? pose.wing : 0, atk = pose.atk || 0, ph = pose.walk || 0, sw = Math.sin(ph * PI / 2);
    g.save(); g.translate(cx, fy); g.scale(k, k); // from here on: units of the bird, the feet anchor at 0,0
    const lerp = (a, b, t) => a + (b - a) * t, dir = (a, L) => [Math.cos(a) * L, Math.sin(a) * L];
    // the body's line: upright on its perch, level and stretched out on the wing
    const by = fly ? -17 + (mode === 1 ? 1 : -1) : -11.2 - Math.abs(sw) * 0.4, lean = fly ? -0.16 : -0.54;
    const ca = Math.cos(lean), sa = Math.sin(lean), B = (x, y) => [x * ca - y * sa, by + x * sa + y * ca]; // body space: +x toward the breast, -y the back
    const strike = atk === 2 ? 1 : atk === 1 ? -0.6 : 0, hd = fly ? [13.2 + strike, by - 3.6] : [8 + strike, by - 11.4 - Math.abs(sw) * 0.2], sho = fly ? B(4, -2.8) : B(4.4, -3.4);

    // a long flame feather along a curve: dark edge, burning vane, a bright quill, licks of flame at its end
    const plume = (p0, p1, p2, p3, w, col, i) => {
      const at = (t) => { const q = 1 - t; return [0, 1].map((j) => q * q * q * p0[j] + 3 * q * q * t * p1[j] + 3 * q * t * t * p2[j] + t * t * t * p3[j]); };
      const strip = (w0, t1, cl) => { const L = [], R = []; for (let n = 0; n <= 12; n++) { const t = (n / 12) * t1, a = at(t), b = at(Math.min(1, t + 0.02)), d = Math.atan2(b[1] - a[1], b[0] - a[0]), hw = w0 * (0.42 + 0.85 * Math.sin(Math.min(1, t / 0.8) * PI * 0.62)) * (t > 0.8 ? 1 - (t - 0.8) / 0.2 * 0.92 : 1);
        L.push([a[0] - Math.sin(d) * hw, a[1] + Math.cos(d) * hw]); R.unshift([a[0] + Math.sin(d) * hw, a[1] - Math.cos(d) * hw]); } P.p(L.concat(R), cl); };
      strip(w, 1, sh(col, -0.3)); strip(w * 0.72, 0.97, col); strip(w * 0.3, 0.9, i % 2 ? C.lite : C.tip);
      const e = at(0.86), z = at(1), d = Math.atan2(z[1] - e[1], z[0] - e[0]);
      for (const [s, L, cl] of [[0.5, 3.4, C.flame[1]], [-0.5, 3.8, C.flame[1]], [0.05, 5.2, C.flame[0]]]) { const u = dir(d + s, L * w), n = dir(d + PI / 2, w * 0.62); P.p([[e[0] + n[0], e[1] + n[1]], [e[0] + u[0], e[1] + u[1]], [e[0] - n[0], e[1] - n[1]]], cl); }
    };
    // a flight feather: broad at the root, stepped in to a narrow finger, its outer third brighter, flame at the tip
    const quill = (r, a, L, fw, col, finger, far, plain) => {
      const u = dir(a, 1), n = [-u[1], u[0]], pt = (f, s) => [r[0] + u[0] * L * f + n[0] * fw * s, r[1] + u[1] * L * f + n[1] * fw * s], nw = finger ? 0.3 : 0.5, q0 = finger ? 0.46 : 0.6, tip = plain ? sh(col, 0.16) : far ? sh(C.tip, -0.22) : C.tip;
      P.p([pt(0, 0.5), pt(q0 - 0.1, 0.56), pt(q0, nw), pt(0.9, nw * 0.9), pt(1, 0.05), pt(0.93, -nw * 0.75), pt(q0 - 0.02, -nw), pt(q0 - 0.12, -0.5), pt(0, -0.5)], col);
      P.p([pt(0.66, nw), pt(0.9, nw * 0.9), pt(1, 0.05), pt(0.93, -nw * 0.75), pt(0.66, -nw)], tip);
      if (finger) P.p([pt(0.86, nw * 0.9), pt(1.07, 0), pt(0.88, -nw * 0.8)], far ? sh(C.flame[0], -0.2) : C.flame[t3 && far ? 1 : 0]);
      P.l(...pt(0.05, -0.46), ...pt(0.6, -0.44), 0.55, sh(col, -0.42)); // the shadow between it and the next
      P.l(...pt(0.1, 0.05), ...pt(0.84, 0.05), 0.35, sh(col, 0.3)); // its shaft
      return pt(1, 0);
    };
    // an open wing: shoulder -> elbow -> wrist; seven parted primaries off the hand, secondaries along the arm, two rows of coverts, the arm
    const wingOpen = (S, up, sp, far, tilt = 0) => {
      const q = far ? -0.24 : 0, cl = (h) => (q ? sh(h, q) : h), a1 = (up ? -2.1 : 2.86) + tilt, a2 = (up ? -1.5 : 2.3) + tilt, E = [S[0] + Math.cos(a1) * sp * 0.27, S[1] + Math.sin(a1) * sp * 0.27], w = [E[0] + Math.cos(a2) * sp * 0.36, E[1] + Math.sin(a2) * sp * 0.36];
      const arm = (t) => (t < 0.42 ? [lerp(S[0], E[0], t / 0.42), lerp(S[1], E[1], t / 0.42)] : [lerp(E[0], w[0], (t - 0.42) / 0.58), lerp(E[1], w[1], (t - 0.42) / 0.58)]);
      const pa = (up ? [-1.22, -2.74] : [1.42, 2.72]).map((v) => v + tilt), sa2 = (up ? [-2.8, -3.5] : [2.74, 3.25]).map((v) => v + tilt); let tip = w;
      for (let i = 0; i < 7; i++) { const t = i / 6, L = sp * (0.64 + 0.12 * Math.sin((t + 0.1) * PI) - 0.14 * t), r = arm(1 - t * 0.12), z = quill(r, lerp(pa[0], pa[1], t), L, sp * 0.105, cl(i % 2 ? C.wing : sh(C.wing, 0.07)), true, far); if (i === 1) tip = z; }
      for (let j = 0; j < 9; j++) { const t = j / 8; quill(arm(0.9 - t * 0.84), lerp(sa2[0], sa2[1], t), sp * lerp(0.42, 0.36, t), sp * 0.12, cl(j % 2 ? C.wing : sh(C.wing, 0.07)), false, far); }
      for (const [row, off, col] of [[0, 0.2, sh(C.cov, -0.1)], [1, 0.115, C.cov], [2, 0.045, sh(C.cov, 0.14)]]) for (let i = 0; i < 9; i++) { // coverts: overlapping scales, brighter toward the arm
        const t = 0.05 + i / 8 * 0.9, d = lerp(sa2[1], (sa2[0] + pa[1]) / 2, t), p = arm(t), x = p[0] + Math.cos(d) * sp * off, y = p[1] + Math.sin(d) * sp * off, rr = sp * (0.072 - row * 0.009);
        V.er(x, y, rr * 1.15, rr * 0.8, d, cl(sh(col, -0.3))); V.er(x - Math.cos(d) * rr * 0.28, y - Math.sin(d) * rr * 0.28, rr, rr * 0.74, d, cl(col)); }
      P.l(S[0], S[1], E[0], E[1], sp * 0.1, cl(sh(C.cov, 0.14))); P.l(E[0], E[1], w[0], w[1], sp * 0.085, cl(sh(C.cov, 0.14))); // the arm, its leading edge lit
      const o = up ? [sp * 0.03, 0] : [0, -sp * 0.035]; P.l(S[0] + o[0], S[1] + o[1], E[0] + o[0], E[1] + o[1], 0.7, cl(C.lite)); P.l(E[0] + o[0], E[1] + o[1], w[0] + o[0], w[1] + o[1], 0.7, cl(C.lite));
      return tip;
    };
    // a folded wing: a long blade laid along the flank, primaries crossed over the tail
    const wingShut = (S, far) => { const q = far ? -0.24 : 0, cl = (h) => (q ? sh(h, q) : h), ang = PI - 0.56, D = (a, L, x = 0, y = 0) => [S[0] + x + Math.cos(ang + a) * L, S[1] + y + Math.sin(ang + a) * L]; let tip = S;
      for (let i = 0; i < 6; i++) { const z = quill(D(0.02 - i * 0.05, 7 - i * 0.3), ang - 0.02 + i * 0.045, 17.5 - i * 1.3, 2.9, cl(i % 2 ? C.wing : sh(C.wing, 0.07)), true, far); if (!i) tip = z; } // primaries, their tips fanned a little over the tail
      for (let j = 0; j < 8; j++) quill(D(0.12 - j * 0.12, 2.6 + j * 0.25, 0, 0.4), ang - 0.02 - j * 0.045, 11.4 - j * 0.75, 2.6, cl(j % 2 ? C.wing : sh(C.wing, 0.07)), false, far, true); // secondaries, stepping down the flank
      for (const [n, L, col] of [[6, 8.4, sh(C.cov, -0.12)], [6, 6.2, C.cov], [5, 4, sh(C.cov, 0.08)], [4, 2, sh(C.cov, 0.16)]]) for (let i = 0; i < n; i++) { const [x, y] = D((0.5 - i / (n - 1)) * 1.15 - 0.28, L, 0.6, 0.6); V.er(x, y, 1.7, 1.15, ang, cl(sh(col, -0.32))); V.er(x + 0.45, y - 0.3, 1.45, 1, ang, cl(col)); } // coverts, scale over scale
      V.er(S[0] + 0.5, S[1] + 0.8, 2.7, 2.2, ang, cl(sh(C.cov, 0.16))); P.l(S[0] + 1.8, S[1] - 0.9, S[0] - 6.4, S[1] + 2.6, 0.75, cl(C.lite)); // the bend of the wing, its edge lit
      return tip; };
    // a leg: a feathered thigh, a thick scaled shank, four big hooked talons. grab: spread to strike
    const leg = (h, f, near, tuck, grab) => {
      const sk = near ? '#ffb01e' : '#c06a0c', th = near ? C.body : sh(C.body, -0.24), kn = tuck ? [h[0] - 1.2, h[1] + 3] : grab ? [h[0] + 2.6, h[1] + 2.8] : [h[0] + 1.3, h[1] + 4.1];
      V.seg(kn, f, 1.05, 0.95, sk, near); V.seg(h, kn, 3.1, 1.6, th, near); V.tufts([[kn[0] - 0.9, kn[1] - 0.4, 1.9, 2], [kn[0] + 0.3, kn[1], 1.5, 2.1], [kn[0] + 1.1, kn[1] - 0.6, 1.1, 1.7]], sh(th, -0.12), 0.8);
      const toes = grab ? [[2.7, -1.7], [3.3, 0], [2.5, 1.7]] : tuck ? [[-2.5, 0.4], [-2.3, 1.3], [-1.5, 1.9]] : [[3.1, 0.1], [2.5, 0.55], [1.5, 0.75]], cw = near ? '#3a1408' : '#2a0e06';
      for (const [dx, dy] of toes) { const e = [f[0] + dx, f[1] + dy], a = Math.atan2(dy, dx); P.l(f[0], f[1], e[0], e[1], 1.05, sk); const hk = dir(a + (tuck ? -0.7 : 0.75), 1.7); P.p([[e[0] - 0.1, e[1] - 0.65], [e[0] + hk[0] * 0.75, e[1] + hk[1] * 0.35 - 0.35], [e[0] + hk[0], e[1] + hk[1]], [e[0] - 0.3, e[1] + 0.55]], cw); }
      const bk = tuck ? [1.2, 1] : [-1.5, 0.35]; P.l(f[0], f[1], f[0] + bk[0], f[1] + bk[1], 1, sk); P.p([[f[0] + bk[0], f[1] + bk[1] - 0.6], [f[0] + bk[0] * 1.95, f[1] + bk[1] + 0.75], [f[0] + bk[0], f[1] + bk[1] + 0.5]], cw);
    };

    // PART: tail
    A.part(g, 'tail'); { const r = B(-7.4, 0.4), n = C.tail;
      for (let i = n - 1; i >= 0; i--) { const s = n > 1 ? i / (n - 1) - 0.5 : 0, wv = Math.sin(ph * 1.6 + i * 1.3) * 0.9 + (mode === 1 ? 1.2 : mode === 2 ? -1.2 : 0), L = C.tl * (1 - Math.abs(s) * 0.34), a = fly ? s * 0.62 : 0.2 + s * 0.42;
        const e = [r[0] - Math.cos(a) * L, r[1] + Math.sin(a) * L * (fly ? 1 : 0.55) + wv]; if (!fly) e[1] = Math.min(-2.6 + s * 2.2, e[1]); // perched, the plumes trail low but never into the ground
        plume(r, [r[0] - L * 0.32, r[1] + (fly ? s * 3 - wv * 0.5 : 2.2 + s * 3)], [r[0] - L * 0.66, e[1] + (fly ? wv * 1.4 : 0.8 - s * 2)], [e[0], e[1] - (fly ? wv * 0.8 : 1.6)], t3 ? 1.75 : 1.65, i % 2 ? C.body : C.wing, i); }
      for (const s of [-0.5, 0, 0.5]) quill(B(-5, s * 2.4), PI + lean * (fly ? 1 : 0.75) + s * 0.34, 8.6, 2.5, s ? C.wing : C.body, false, false); } // the short true tail feathers over their roots
    // PART: wingF
    A.part(g, 'wingF', fly ? { root: [sho[0] + 1.8, sho[1] + 0.2], out: 0.95 } : { root: [sho[0] + 1.3, sho[1] - 0.7], out: 0.1, z: -0.8, t: 1 }); if (fly) wingOpen([sho[0] + 1.8, sho[1] + 0.2], mode === 1, C.span * 0.9, true, mode === 1 ? 0.34 : -0.3); else wingShut([sho[0] + 1.3, sho[1] - 0.7], true);
    // PART: legF
    A.part(g, 'legF'); if (atk && fly) leg(B(0.4, 3), [6.6, by + 7.4], false, false, true); else if (fly) leg(B(-3.6, 2.4), [-9.4, by + 5.6], false, true); else leg(B(-1, 3.2), [2.6 - sw * 1.6, -0.9 - Math.max(0, sw) * 1], false, false);
    // PART: body
    A.part(g, 'body', { zs: 0.95 }); { const [x0, y0] = B(-2.6, 0), [x1, y1] = B(3.2, 0.9); V.vol(...B(-6, 0.2), 4.4, 2.9, lean, sh(C.body, -0.06), { hi: 0.1 }); V.vol(x0, y0, 7, 4.5, lean, C.body, { lo: -0.34, hi: 0.12 }); // rump, back
      V.vol(x1, y1, 5.6, 5.1, lean + 0.2, C.breast, { lo: -0.34, hi: 0.16 }); // the deep keel of the breast
      for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) { const [x, y] = B(0.4 + i * 2.1 + (r % 2) * 1, -0.6 + r * 1.35), col = sh(C.breast, -0.24); P.l(x - 0.75, y - 0.1, x, y + 0.6, 0.5, col); P.l(x, y + 0.6, x + 0.75, y - 0.1, 0.5, col); } // scalloped breast
      // the neck: thick, hackled, paler than the body
      A.part(g, 'neck'); const n0 = B(4.6, -1.4), n1 = [hd[0] - 1, hd[1] + 1.2]; V.seg(n0, n1, 4.1, 2.75, C.neck, true);
      const m = [(n0[0] + n1[0]) / 2, (n0[1] + n1[1]) / 2], dn = Math.atan2(n0[1] - n1[1], n0[0] - n1[0]);
      for (const [f, o, L] of [[0, -3, 3], [0, -1.2, 3.8], [0, 0.8, 3.6], [0, 2.7, 2.9], [0.55, -2.1, 2.6], [0.55, 0, 3.2], [0.55, 1.9, 2.5]]) { const p = [lerp(n0[0], m[0], f) + Math.cos(dn + PI / 2) * o, lerp(n0[1], m[1], f) + Math.sin(dn + PI / 2) * o]; V.tufts([[p[0], p[1], dn + o * -0.07, L]], f ? sh(C.neck, 0.12) : C.neck, 1); P.l(p[0], p[1], p[0] + Math.cos(dn) * L * 0.7, p[1] + Math.sin(dn) * L * 0.7, 0.4, C.body); } } // lance-shaped hackles falling over the breast
    // PART: legN
    A.part(g, 'legN'); if (atk && fly) leg(B(2, 3.4), [8.8, by + 6.2], true, false, true); else if (fly) leg(B(-2.4, 3), [-8, by + 7], true, true); else leg(B(0.8, 3.8), [3.4 + sw * 1.6, -0.9 - Math.max(0, -sw) * 1], true, false);
    // PART: head
    { const [x, y] = hd, op = atk ? 1 : 0;
      A.part(g, 'mane', { zs: 0.8 }); for (let i = C.crest - 1; i >= 0; i--) { // a crest of flame laid flat back along the neck: long tongues curling up at their tips, never a comb
        const a = PI + (fly ? 0.06 : 0.02) - i * 0.17, L = (7.2 + T * 1.1) * (1 - i * 0.075), s0 = [x - 0.4 - i * 0.12, y - 1.7 + i * 0.62], u = dir(a, L), n = dir(a + PI / 2, 1.05), up = Math.sin(ph * 1.6 + i) * 0.3 - 1.1, m = [s0[0] + u[0] * 0.55 - n[0] * 0.5, s0[1] + u[1] * 0.55 + 0.5], e = [s0[0] + u[0], s0[1] + u[1] + up], cl = [C.flame[1], C.wing, C.body][i % 3];
        P.p([[s0[0] - n[0], s0[1] - n[1]], [m[0] - n[0] * 0.8, m[1] - n[1] * 0.8], e, [m[0] + n[0] * 0.7, m[1] + n[1] * 0.7], [s0[0] + n[0], s0[1] + n[1]]], sh(cl, i % 2 ? -0.06 : 0)); P.l(s0[0], s0[1], lerp(m[0], e[0], 0.45), lerp(m[1], e[1], 0.45), 0.6, C.flame[0]); }
      A.part(g, 'head'); V.er(x, y, 3.5, 2.75, 0.08, C.hs); V.vol(x + 0.1, y - 0.3, 3.3, 2.3, 0.08, C.head, { lo: 0, hi: 0.2 }); P.p([[x - 2.6, y - 1.9], [x + 2.7, y - 2.35], [x + 3.3, y - 1.2], [x - 2.8, y - 0.6]], C.head); // a long flat skull
      V.er(x + 0.5, y + 1.2, 2.3, 1.45, 0.1, C.hs); V.er(x + 0.5, y + 0.85, 2.1, 1.15, 0.1, C.head); // cheek
      // the beak: deep, hooked well past the lower mandible
      const BK = '#ff9a14', bx = x + 2.6, yy = y - 0.5;
      P.p([[bx - 0.2, yy + 1.3 + op * 0.5], [bx + 2.6, yy + 1.7 + op * 1.6], [bx + 2.2, yy + 2.5 + op * 1.5], [bx - 0.4, yy + 2.3 + op * 0.4]], '#b85a08'); // lower mandible
      if (op) P.p([[bx, yy + 1.2], [bx + 2.6, yy + 1.4], [bx + 2.3, yy + 3], [bx - 0.1, yy + 1.8]], '#7a1808');
      P.p([[bx - 0.3, yy - 1.5], [bx + 2, yy - 1.5], [bx + 4, yy - 0.5], [bx + 4.8, yy + 1.2], [bx + 4.5, yy + 3.2], [bx + 3.5, yy + 1.7], [bx + 1.6, yy + 1.45], [bx - 0.3, yy + 1.5]], BK);
      P.p([[bx + 3.9, yy + 0.4], [bx + 4.8, yy + 1.2], [bx + 4.5, yy + 3.2], [bx + 3.6, yy + 1.7]], '#5a2008'); // its dark hook
      P.l(bx + 0.3, yy - 1.1, bx + 3.2, yy - 0.6, 0.6, '#ffd878'); P.e(bx + 0.3, yy, 1.15, 1.4, '#ffd23a'); P.l(bx - 0.4, yy + 1.5, bx + 2.9, yy + 1.6, 0.5, '#7a3206'); // ridge, cere, gape
      P.p([[x - 0.6, y - 1.5], [x + 3, y - 0.95], [x + 2.7, y + 0.25], [x + 0.5, y + 0.3]], C.sock); // the socket
      P.p([[x - 1.6, y - 2], [x + 2.6, y - 1.75], [x + 3.5, y - 0.7], [x + 2.8, y - 0.75], [x - 0.8, y - 1.35]], C.hs); P.l(x - 1.3, y - 1.95, x + 2.7, y - 1.6, 0.55, C.head); } // the heavy brow ridge, scowling over the eye
    // PART: wingN
    A.part(g, 'wingN', fly ? { root: [sho[0], sho[1] + 0.6], out: 0.95 } : { root: sho, out: 0.1, z: 0.8, t: 1 }); const tip = fly ? wingOpen([sho[0], sho[1] + 0.6], mode === 1, C.span, false) : wingShut(sho, false);
    g.restore();

    A.finish(c, { seed: 77 + ph + T * 5 + mode * 3, noise: 0.05, grad: 0.06, outline: '#3a0a04' });
    // fire glow
    const X = (x) => cx + x * k, Y = (y) => fy + y * k;
    glow(c, X(0), Y(by), 11 * k, '#ff7a1a', t3 ? 0.16 : 0.22); glow(c, X(tip[0]), Y(tip[1]), 5 * k, C.flame[0], 0.28); if (t3) glow(c, X(hd[0]), Y(hd[1]), 5 * k, '#ffe08a', 0.12);
    { const e = [X(hd[0] + 1.35), Y(hd[1] - 0.75)]; px(c, e[0], e[1], t3 ? '#ffffff' : '#fff6a0'); px(c, e[0] + 1 / K, e[1], '#2a0804'); } // a burning eye under the brow
    return { c, ax: cx * K, ay: fy * K, h: 28.5 * k * K, face: { x: X(hd[0] + 0.6) * K, y: Y(hd[1]) * K, r: 4.3 * k * K }, mouth: [(hd[0] + 7) * k * K, (hd[1] + 0.8) * k * K] };
  }

  // =====================================================================
  //  ABERRATIONS
  // =====================================================================
  // The Gallows Squid line (id beholder). It is painted by js/eight/gallowsquid.js and js/watcher.js; this old rig only says how high it stands (measure())
  function beholder(pose, tier) {
    const T = tier, ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), atk = pose.atk || 0;
    const R = [7.5, 10, 13.5][T - 1], W = R * 4.6 + 8, H = R * 3.9 + 8, [c, g, P] = cv(W, H);
    const cx = W * 0.5, fy = H - 2, cy = fy - R * 1.12 - 1 - Math.sin(ph * Math.PI / 2) * 1.1; // bobs gently (battle hover lifts it)
    const hide = T === 1 ? '#c8703a' : T === 2 ? '#7a5a8c' : '#8c4a5e', iris = T === 1 ? '#3aa0ff' : T === 2 ? '#ffb43a' : '#ff3a3a';
    // feeding tentacles (gazer)
    A.part(g, 'flat', { t: 1 }); if (T === 2) for (let i = 0; i < 4; i++) { const x0 = cx - R * 0.5 + i * R * 0.33; for (let s2 = 0; s2 < 6; s2++) P.e(x0 + Math.sin(s2 * 0.8 + ph + i) * 1.2, cy + R * 0.7 + s2 * 1.6, 1.1 - s2 * 0.12, 1.1, sh(hide, -0.15)); }
    // body sphere with 4-tone shading and chitin plates
    A.part(g, 'body', { zs: 1 }); P.e(cx, cy, R, R, sh(hide, -0.35)); P.e(cx - R * 0.08, cy - R * 0.1, R * 0.9, R * 0.88, hide); P.e(cx - R * 0.28, cy - R * 0.32, R * 0.55, R * 0.48, sh(hide, 0.14)); P.e(cx - R * 0.45, cy - R * 0.5, R * 0.22, R * 0.18, sh(hide, 0.32));
    if (T === 3) for (let i = 0; i < 5; i++) { const a = -2.6 + i * 0.5; P.l(cx + Math.cos(a) * R * 0.55, cy + Math.sin(a) * R * 0.55, cx + Math.cos(a) * R * 0.95, cy + Math.sin(a) * R * 0.95, 0.8, sh(hide, -0.4)); }
    if (T >= 2) for (let i = 0; i < 7; i++) P.px(cx - R * 0.6 + ((i * 53) % 10) / 10 * R * 1.2, cy - R * 0.2 + ((i * 29) % 10) / 10 * R * 0.8, sh(hide, -0.3));
    // maw: grin full of teeth (opens on attack)
    const mo = atk === 2 ? 1.6 : atk === 1 ? 0.9 : 0.5 + sw * 0.15;
    const mx = cx + R * 0.35, my = cy + R * 0.45;
    A.part(g, 'eye1'); P.e(mx, my, R * 0.55, R * 0.22 * mo, '#2a0808'); P.e(mx, my + R * 0.05 * mo, R * 0.45, R * 0.12 * mo, '#7a1a1a');
    const nT = 5 + T * 2; for (let i = 0; i < nT; i++) { const tx = mx - R * 0.46 + i * (R * 0.86 / nT); const tw2 = R * 0.86 / nT; P.p([[tx, my - R * 0.2 * mo], [tx + tw2 * 0.5, my - R * 0.02], [tx + tw2, my - R * 0.2 * mo]], '#f0e8d0'); P.p([[tx + tw2 * 0.3, my + R * 0.2 * mo], [tx + tw2 * 0.8, my + R * 0.02], [tx + tw2 * 1.3, my + R * 0.2 * mo]], '#e8dcc0'); }
    // central eye with heavy lid
    const ex = cx + R * 0.32, ey = cy - R * 0.12, er = R * (T === 1 ? 0.48 : 0.42);
    P.e(ex, ey, er * 1.25, er * 1.05, sh(hide, -0.25));
    P.e(ex, ey, er, er * 0.82, '#f8f0dc'); P.e(ex + er * 0.25, ey, er * 0.62, er * 0.62, iris); P.e(ex + er * 0.3, ey, er * 0.22, er * 0.52, '#0c0606');
    P.p([[ex - er * 1.25, ey - er * 0.4], [ex + er * 1.25, ey - er * 0.6], [ex + er * 1.2, ey - er * 1.05], [ex - er * 1.2, ey - er * 1.0]], sh(hide, -0.05)); // brow lid
    A.finish(c, { seed: 300 + T * 11 + ph + atk * 7, noise: 0.1, outline: '#1a0a10' });
    glow(c, ex + er * 0.3, ey, er * (atk ? 2.6 : 1.6), T === 3 ? '#ff5a5a' : iris, atk ? 0.45 : 0.25);
    const f = { c, ax: cx * K, ay: fy * K, h: (fy - cy + R * 1.9) * K, face: { x: ex * K, y: ey * K, r: er * 1.6 * K } };
    return f;
  }

  // Mind flayer: tall robed humanoid, octopoid head with blank white eyes and four face-tentacles over the chest.
  // T1 ragged thrall-garb → T2 high-collared violet robe, gold trim and a brain-jewel → T3 black-violet regalia, psionic crown and staff
  function mindflayer(pose, tier) {
    const t2 = tier >= 2, t3 = tier >= 3, KT = G.Sculpt, h = t3 ? 37 : 35, { c, g, cx, fy, P } = KT.stage(h, 2.6, 1.75), m = KT.posed(pose, h, { hunch: 0.45, headR: 0.125, robe: true }), { chest: ch, hipC: hp, head: hd, hr, shN, shF, hdN, hdF, elN, elF } = m, q = 0.6, x = hd[0], y = hd[1] - 0.02 * h; if (!m.atk) { hdN[0] += 0.02 * h; hdN[1] += 0.07 * h; const e = KT.ik2(shN, hdN, 0.18 * h, 0.18 * h, -1); elN[0] = e[0]; elN[1] = e[1]; }
    const skin = '#b080bc', far = sh(skin, -0.3), robe = t3 ? '#3a2052' : t2 ? '#573080' : '#5e525c', trim = t3 ? '#c890ff' : t2 ? '#e0b048' : '#8a7668', gl = [];
    const staff = t3 ? [ch[0] + 0.32 * h, ch[1] + 0.1 * h] : null; if (staff) { const e = KT.ik2(shF, staff, 0.176 * h, 0.17 * h, -1); elF[0] = e[0]; elF[1] = e[1]; hdF[0] = staff[0]; hdF[1] = staff[1];
      A.part(g, 'weaponF'); P.l(staff[0] + 0.5, -1, staff[0], ch[1] - 0.42 * h, 2, '#3a2630'); P.l(staff[0], -2, staff[0] - 0.5, ch[1] - 0.4 * h, 0.8, '#8a6470'); const ty = ch[1] - 0.45 * h; for (const s of [-1, 1]) P.curve(staff[0], ty + 2, staff[0] + s * 4, ty, staff[0] + s * 2.6, ty - 5, 1.3, '#6a4658'); P.poly([[staff[0], ty - 7], [staff[0] + 2.2, ty - 3], [staff[0], ty + 0.5], [staff[0] - 2.2, ty - 3]], '#c088f4', 0.4); P.p([[staff[0], ty - 7], [staff[0], ty + 0.5], [staff[0] - 2.2, ty - 3]], '#f0dcff'); gl.push([staff[0], ty - 3, 5, '#d8a8ff', 0.45]); }
    A.part(g, 'armF'); KT.sleeve(P, shF, elF, hdF, 0.045 * h, t2 ? sh(robe, -0.28) : far, far, 0, h, t2 ? 0.1 : 0);
    const [l, r] = KT.robed(P, m, h, robe, { cloak: sh(robe, -0.36), rag: t2 ? 1 : 3.5, mark: g });
    if (t2) { P.l(l + 0.02 * h, -0.075 * h, r - 0.01 * h, -0.07 * h, 1.4, trim); P.curve(ch[0] + 0.045 * h, ch[1] - 0.1 * h, ch[0] + 0.02 * h, ch[1] + 0.05 * h, hp[0] + 0.03 * h, -0.08 * h, 1.2, sh(trim, -0.15)); } if (t3) for (let k = 0; k < 4; k++) gl.push([l + (r - l) * (0.2 + k * 0.2), -0.13 * h, 0, '#e8c8ff']);
    P.l(hp[0] - 0.115 * h, hp[1] - 0.045 * h, hp[0] + 0.12 * h, hp[1] - 0.045 * h, 1.8, t2 ? sh(trim, -0.25) : '#33262c'); if (t2) { P.mus(hp[0] + 0.03 * h, hp[1] - 0.045 * h, 1.8, 1.6, 0, t3 ? '#e8c0ff' : '#e08aa0', 0.4, 0.5); }
    A.part(g, 'cape', { zs: 1 }); if (t2) { const k = t3 ? 1.35 : 1; P.poly([[ch[0] - 0.13 * h, ch[1] - 0.05 * h], [x - hr * 2.3 * k, y - hr * 0.7 * k], [x - hr * 1.3, y + hr * 0.4], [x - hr * 0.3, y + hr * 1.6], [ch[0] + 0.04 * h, ch[1] - 0.04 * h]], sh(robe, -0.12), 0.5); P.l(ch[0] - 0.13 * h, ch[1] - 0.06 * h, x - hr * 2.25 * k, y - hr * 0.65 * k, 1.1, trim); }
    // the near arm, long fingers spread
    const nearArm = () => {
    A.part(g, 'armN'); KT.sleeve(P, shN, elN, hdN, 0.05 * h, t2 ? robe : skin, skin, q, h, t2 ? 0.12 : 0); if (!t2) { P.cloth([shN[0] - 0.06 * h, shN[1] - 0.04 * h], [shN[0] + 0.055 * h, shN[1] - 0.03 * h], [shN[0] - 0.06 * h, shN[1] + 0.09 * h], [shN[0] + 0.06 * h, shN[1] + 0.08 * h], robe, { n: 3, rag: 2.5 }); } else P.mus(shN[0], shN[1], 0.072 * h, 0.05 * h, 0.05, sh(robe, 0.1), 0.5, 0.25);
    { const a = m.atk === 1 ? -1.9 : m.atk === 2 ? 0.1 : -0.35; for (let k = -1; k <= 1; k++) { const f1 = [hdN[0] + Math.cos(a + k * 0.42) * 0.06 * h, hdN[1] + Math.sin(a + k * 0.42) * 0.06 * h]; P.l(hdN[0], hdN[1], ...f1, 1.2, skin); P.l(...f1, f1[0] + Math.cos(a + k * 0.42 + 0.35) * 0.05 * h, f1[1] + Math.sin(a + k * 0.42 + 0.35) * 0.05 * h, 1, sh(skin, 0.2)); } }
    };
    // the head: a great swept-back cranium, ridged, over a narrow face; four long tentacles for a mouth
    A.part(g, 'head'); P.mus(x - hr * 0.75, y - hr * 0.55, hr * 1.35, hr * 1.02, -0.32, skin, q, 0.32); P.mus(x + hr * 0.12, y - hr * 0.1, hr * 0.98, hr * 0.95, 0, skin, 0, 0.18); P.p([[x - hr * 0.5, y + hr * 0.3], [x + hr * 1.05, y], [x + hr * 0.95, y + hr * 0.8], [x + hr * 0.1, y + hr * 0.95]], sh(skin, -0.12));
    for (let k = 0; k < 3; k++) P.curve(x - hr * (1.75 - k * 0.55), y - hr * (0.75 + k * 0.2), x - hr * (1.2 - k * 0.5), y - hr * (0.5 + k * 0.1), x - hr * (1.05 - k * 0.45), y + hr * (0.1 - k * 0.1), 0.95, sh(skin, -0.34)); for (const [a, b] of [[-1.4, -0.95], [-0.8, -1.2]]) P.e(x + hr * a, y + hr * b, 0.9, 0.7, sh(skin, 0.45));
    KT.eyeN(g, hr); P.er(x + hr * 0.42, y + hr * 0.02, hr * 0.38, hr * 0.28, 0.15, '#321038'); KT.eyeF(g, hr); P.er(x + hr * 0.98, y, hr * 0.16, hr * 0.24, 0, '#321038'); A.part(g, 'head'); P.l(x - hr * 0.1, y - hr * 0.42, x + hr * 0.7, y - hr * 0.2, 1.5, sh(skin, -0.42)); P.l(x - hr * 0.1, y - hr * 0.62, x + hr * 0.7, y - hr * 0.4, 0.8, sh(skin, 0.25));
    const tent = (ox, len, col, p, curl) => { let tx = x + hr * ox, ty = y + hr * 0.72, a = 1.45 - ox * 0.3; const pts = [[tx, ty]], n = 9; for (let k = 0; k < n; k++) { a += Math.sin(m.ph + p + k * 0.7) * 0.13 + (k > 5 ? curl : 0) - (m.atk === 2 ? 0.1 : 0); tx += Math.cos(a) * hr * len / n; ty += Math.sin(a) * hr * len / n; pts.push([tx, ty]); }
      const w = (k) => hr * 0.21 * (1 - k / n * 0.6); for (let k = 0; k <= n; k++) P.e(...pts[k], w(k) + 0.7, w(k) + 0.7, '#2a1030'); for (let k = 0; k <= n; k++) P.e(...pts[k], w(k), w(k), sh(col, -0.2)); for (let k = 0; k <= n; k++) P.e(pts[k][0] - 0.35, pts[k][1] - 0.2, w(k) * 0.6, w(k) * 0.6, k % 2 ? col : sh(col, 0.16)); };
    A.part(g, 'hat'); if (t2 && !t3) { P.curve(x - hr * 1.9, y - hr * 0.5, x - hr * 0.6, y - hr * 1.0, x + hr * 0.95, y - hr * 0.62, 1.5, trim); P.mus(x + hr * 0.45, y - hr * 0.78, 1.3, 1.3, 0, '#c070ff', 0.4, 0.6); }
    if (t3) { P.curve(x - hr * 1.9, y - hr * 0.7, x - hr * 0.6, y - hr * 1.2, x + hr * 0.95, y - hr * 0.68, 2, '#8a5ab0'); for (let k = 0; k < 4; k++) { const b = x + hr * (-1.35 + k * 0.62), yy = y - hr * (0.98 - Math.abs(k - 2) * 0.05); P.poly([[b - 1.4, yy + 1], [b - 0.4, yy - hr * (k % 2 ? 0.8 : 1.3)], [b + 1.5, yy + 0.8]], k % 2 ? '#c890ff' : '#ecd4ff', 0.3); } }
    A.part(g, 'eye1'); tent(-0.2, 1.75, sh(skin, -0.24), 1.3, 0.25); tent(1.05, 1.7, sh(skin, -0.2), 2.6, -0.5); tent(0.2, 2.2, sh(skin, 0.1), 0.2, 0.4); tent(0.68, 2.05, sh(skin, 0.16), 3.4, -0.45);
    nearArm(); // (over everything)
    A.finish(c, { seed: 410 + (pose.walk || 0) + tier * 9, noise: 0.05, outline: '#14081a' });
    g.setTransform(1, 0, 0, 1, 0, 0); const dot2 = (a, b, col, w = 1) => { g.fillStyle = col; g.fillRect(Math.round(a + cx), Math.round(b + fy), w, 1); }, GL = (a, b, r2, col, al) => glow(c, (a + cx) / K, (b + fy) / K, r2, col, al);
    KT.eyeN(g, hr); dot2(x + hr * 0.3, y, '#ffffff', 2); KT.eyeF(g, hr); dot2(x + hr * 0.95, y, '#e8dcff'); A.part(g, null); GL(x + hr * 0.45, y, 2.2, '#f0d8ff', t3 ? 0.5 : 0.32); for (const [a, b, r2, col, al] of gl) { if (r2) GL(a, b, r2, col, al); else dot2(a, b, col); }
    if (m.atk) GL(hdN[0] + 0.06 * h, hdN[1], m.atk === 2 ? 6 : 3.5, '#c070ff', 0.5);
    return { c, ax: cx, ay: fy, h: h + 2, face: { x: cx + x + hr * 0.2, y: fy + y + hr * 0.3, r: hr * 1.7 }, joints: m.joints };
  }

  // Brain Crawler (id intellect_devourer): an actual brain seen from the side (frontal lobe forward, cerebellum
  // tucked under the back, a short stem), its folds traced as wet gyri, crawling on four little clawed legs
  function devourer(pose, tier) {
    const T = tier, ph = pose.walk || 0, atk = pose.atk || 0, k = [1, 1.14, 1.28][T - 1];
    const W = 34 * k, H = 25 * k, [c, g, P] = cv(W, H), R = A.rng(523 + T * 7);
    const cx = W * 0.45, fy = H - 2, step = ph * Math.PI / 2;
    const lift = atk === 2 ? 3.4 * k : atk === 1 ? -1.1 * k : Math.abs(Math.sin(step)) * 0.5 * k;
    const bx = cx + (atk === 2 ? 2.6 * k : atk === 1 ? -0.8 * k : 0), by = fy - 7.4 * k - lift, lean = atk === 2 ? 0.2 : atk === 1 ? -0.1 : Math.sin(step) * 0.03;
    const pink = T === 3 ? '#e58cab' : '#e9a3ab', pinkD = sh(pink, -0.3), pinkL = sh(pink, 0.24), groove = sh(pink, -0.58), legC = T >= 2 ? '#7a4a5c' : '#9a6672', claw = '#f0e6d0';
    // legs: [hip x offset, forward?, gait phase]; far ones darker and drawn behind the brain
    const GA = G.Gait && G.Gait.four(pose, { k: K, A: 3.4 * k, up: 2 * k, leg: 4.6 * k, bob: 0, gait: 'trot', hn: -5.8 * k, hf: -4.8 * k, fn: 5 * k, ff: 6 * k, L: 1.8 * k, z: k, kind: 'point' }); // (js/gait.js)
    const LEGS = [[-3.4, -1, 0], [2.6, 1, Math.PI], [-2.4, -1, Math.PI], [3.6, 1, 0]];
    const leg = ([ox, dir, lp], near) => {
      const col = near ? legC : sh(legC, -0.28), hx = bx + ox * k, hy = by + 2.6 * k;
      const Fg = GA && (dir < 0 ? (near ? GA.hn : GA.hf) : near ? GA.fn : GA.ff); let st = Fg ? Fg.x : Math.sin(step + lp) * 1.9 * k, up = Fg ? -Fg.y : Math.max(0, Math.cos(step + lp)) * 1.1 * k;
      if (atk === 2) { st = dir > 0 ? 3.2 * k : -2.2 * k; up = dir > 0 ? 2.6 * k : 0; } else if (atk === 1) { st = dir * 0.6 * k; up = 0; }
      const fx = hx + dir * 2.4 * k + st, fyy = fy - up, kx = hx + dir * 1.2 * k + st * 0.45, ky = Math.min(hy + 1.6 * k, fyy - 1.4 * k) - (atk === 1 ? 0.6 * k : 0);
      P.l(hx, hy, kx, ky - 0.6 * k, 1.25 * k, sh(col, -0.15)); P.l(kx, ky - 0.6 * k, fx, fyy, 1.0 * k, col);
      if (T >= 2) P.l(kx, ky - 0.6 * k, kx - dir * 0.9 * k, ky - 1.8 * k, 0.55, claw); // bony knee spur
      P.l(fx, fyy, fx + dir * 1.3 * k, fyy + 0.15, 0.6, claw); P.l(fx, fyy, fx + dir * 1.1 * k, fyy - 0.7 * k, 0.6, claw); // two hooked claws
    };
    A.part(g, 'legF'); leg(LEGS[2], false); leg(LEGS[3], false);
    g.save(); g.translate(bx, by); g.rotate(lean);
    const lobes = [[0, -0.3, 7.3, 4.4], [3.7, -0.2, 3.9, 3.9], [-4.3, 0.1, 3.4, 3.6], [1.2, 2.1, 4.4, 2.0]];
    A.part(g, 'body', { zs: 0.95 }); P.l(-1.6 * k, 3.0 * k, -2.5 * k, 5.2 * k, 1.5 * k, sh(pink, -0.22)); // the stem
    for (const [x, y, rx, ry] of lobes) P.e((x + 0.3) * k, (y + 0.7) * k, (rx + 0.3) * k, (ry + 0.3) * k, pinkD); // shadowed underside
    for (const [x, y, rx, ry] of lobes) P.e(x * k, y * k, rx * k, ry * k, pink);
    for (let i = 0; i < 9; i++) { const a = Math.PI * (1.02 + i * 0.12), x = Math.cos(a) * 7.4, y = -0.3 + Math.sin(a) * 4.5; P.e((x + (i > 6 ? 0.8 : 0)) * k, y * k, 1.5 * k, 1.1 * k, pink); } // the folds bulge the outline
    P.e(-3.9 * k, 3.0 * k, 2.6 * k, 1.5 * k, sh(pink, -0.14)); // cerebellum, tucked under the back
    for (let i = 0; i < 3; i++) P.l(-6.1 * k, (2.4 + i * 0.6) * k, -1.6 * k, (2.5 + i * 0.6) * k, 0.45, groove); // its fine horizontal folds
    // the folds: clipped to the cerebrum, dark grooves with a lit ridge beside each one
    g.save(); g.beginPath(); for (const [x, y, rx, ry] of lobes) { g.moveTo(x * k + rx * k, y * k); g.ellipse(x * k, y * k, rx * k, ry * k, 0, 0, Math.PI * 2); } g.clip();
    P.e(-0.8 * k, -3.2 * k, 5.0 * k, 1.3 * k, pinkL); P.e(3.6 * k, -2.7 * k, 2.2 * k, 1.0 * k, pinkL); // wet sheen along the top
    const fold = (pts, w) => { for (let i = 0; i + 1 < pts.length; i++) P.l(pts[i][0] * k - 0.35, pts[i][1] * k - 0.45, pts[i + 1][0] * k - 0.35, pts[i + 1][1] * k - 0.45, w * 0.7, pinkL);
      for (let i = 0; i + 1 < pts.length; i++) P.l(pts[i][0] * k, pts[i][1] * k, pts[i + 1][0] * k, pts[i + 1][1] * k, w, groove); };
    // gyri: a packed crowd of little rounded folds (dark grooves showing where they don't meet), each lit on top.
    // Seeded per tier so the pattern holds still between frames
    const GY = []; for (let row = 0; row < 6; row++) for (let col = 0; col < 9; col++) {
      const x = -10 + col * 2.5 + (row % 2) * 1.25 + (R() - 0.5) * 0.9, y = -4.6 + row * 1.75 + (R() - 0.5) * 0.6;
      GY.push([x, y, 1.15 + R() * 0.5, 0.7 + R() * 0.25, (R() - 0.5) * 1.4]); }
    const ell = (x, y, rx, ry, rot, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x * k, y * k, rx * k, ry * k, rot, 0, Math.PI * 2); g.fill(); };
    g.fillStyle = groove; g.fillRect(-12 * k, -6 * k, 24 * k, 12 * k); // the grooves between them
    for (const [x, y, rx, ry, rot] of GY) ell(x, y, rx, ry, rot, y > 1.6 ? sh(pink, -0.1) : pink);
    for (const [x, y, rx, ry, rot] of GY) ell(x - 0.25, y - ry * 0.35, rx * 0.6, ry * 0.36, rot, y > 1.6 ? pink : pinkL); // each fold's lit crest
    fold([[0.9, -4.8], [0.4, -2.6], [0.9, -1.0], [0.2, 0.6]], 0.9); // central sulcus
    fold([[6.2, 1.4], [4.2, 0.6], [2.2, 1.0], [0, 0.8], [-2.4, 1.4]], 1.1); // lateral fissure: the temporal lobe below it
    if (T >= 2) for (let s2 = 0; s2 < 4; s2++) { let x = -5 + s2 * 3.2, y = -1 + (s2 % 2); const pts = [[x, y]]; for (let j = 0; j < 3; j++) { x += 1.2; y += (R() - 0.5) * 1.6; pts.push([x, y]); }
      for (let i = 0; i + 1 < pts.length; i++) P.l(pts[i][0] * k, pts[i][1] * k, pts[i + 1][0] * k, pts[i + 1][1] * k, 0.45, T === 3 ? '#b04ad0' : '#8a3a5a'); } // veins
    g.restore(); g.restore();
    A.part(g, 'legN'); leg(LEGS[0], true); leg(LEGS[1], true);
    A.finish(c, { seed: 520 + T * 3, noise: 0.03, outline: '#2a0a16' });
    if (T === 3) { glow(c, bx, by, 6.5 * k, '#ff7ad8', 0.2); for (let i = 0; i < 5; i++) px(c, bx - 4 * k + i * 2 * k, by - 1.5 * k + (i % 2) * 1.6 * k, '#ffc0f4', 0.6, 0.6); }
    px(c, bx - 1 * k, by - 3.4 * k, '#fff4f6', 0.8, 0.6); px(c, bx + 3.6 * k, by - 2.8 * k, '#fff4f6', 0.6, 0.6); // wet glints
    return { c, ax: cx * K, ay: fy * K, h: (fy - by + 5 * k) * K, face: { x: (bx + 4.2 * k) * K, y: by * K, r: 4.8 * k * K } };
  }

  // Gibbering mouther: one heaving blob of flesh that oozes along, studded with toothy mouths that babble open and shut
  // and a crowd of mismatched eyes rolling every which way
  function mouther(pose, tier) {
    const T = tier, ph = pose.walk || 0, atk = pose.atk || 0, k = [1.3, 1.5, 1.72][T - 1];
    const W = 38 * k, H = 31 * k, [c, g, P] = cv(W, H), R = A.rng(611 + T * 5);
    const cx = W * 0.5, fy = H - 2.5, step = ph * Math.PI / 2, ooze = Math.sin(step);
    const lean = atk === 2 ? 2.2 * k : atk === 1 ? -1.2 * k : ooze * 0.6 * k, squash = atk === 2 ? 0.9 : atk === 1 ? 1.06 : 1 + Math.cos(step) * 0.035;
    const flesh = T === 3 ? '#a85866' : '#b8786a', fleshD = sh(flesh, -0.32), vein = sh(flesh, -0.5);
    // the puddle it drags along, with pseudopods reaching out
    A.part(g, 'robe', { zs: 5, t: 12 * k }); P.e(cx + lean * 0.3, fy - 1.1 * k, 14.5 * k, 2.4 * k, fleshD);
    for (const [ox, s] of [[-13, 1], [12.5, 1.2], [-6, 0.8], [7, 0.9]]) P.e(cx + ox * k + lean * 0.2 + Math.sin(step + ox) * 0.7 * k, fy - 0.8 * k, 2.4 * k * s, 1.2 * k, sh(flesh, -0.18));
    // the heap: lumps from back to front (y up is negative), each squashed/leaned with the ooze
    const LUMPS = [[-7.5, -5, 5.2], [7.5, -4.2, 4.8], [-4.5, -11.5, 4.6], [3.5, -12.5, 5.0], [-1, -16.5, 3.8], [0, -6.5, 8.2], [-2, -9.5, 6], [4.5, -8, 5.4]];
    const pos = LUMPS.map(([x, y, r], i) => [cx + x * k + lean * (-y / 16), fy + y * k * squash + Math.sin(step + i * 1.7) * 0.45 * k, r * k]);
    A.part(g, 'body', { zs: 1 }); pos.forEach(([x, y, r], i) => ball(P, x, y, r, r * 0.86 * squash, sh(flesh, (R() - 0.5) * 0.14), 0.22));
    g.save(); g.beginPath(); for (const [x, y, r] of pos) { g.moveTo(x + r, y); g.ellipse(x, y, r * 0.95, r * 0.82 * squash, 0, 0, Math.PI * 2); } g.clip(); // veins stay on the flesh
    for (let i = 0; i < 5; i++) { let x = cx + (-8 + R() * 16) * k, y = fy - (4 + R() * 12) * k, a = R() * 6.28; for (let j = 0; j < 4; j++) { a += (R() - 0.5) * 1.4; const nx = x + Math.cos(a) * 2 * k, ny = y + Math.sin(a) * 1.4 * k; P.l(x, y, nx, ny, 0.5, vein); x = nx; y = ny; } }
    g.restore();
    // mouths: a dark maw, red gums, a row of fangs above and below; babbling open and shut, gaping on the attack
    A.part(g, 'faces', { slide: true, bill: true, t: 0.6 }); const MOUTH = [[6.5, -6.2, 1.25], [-4.5, -8.2, 1.0], [2.6, -12.2, 0.9], [-7.6, -3.8, 0.8], [8.2, -10, 0.75]].slice(0, 2 + T);
    MOUTH.forEach(([mx, my, s], i) => {
      const x = cx + mx * k + lean * 0.5, y = fy + my * k * squash, w = 2.6 * k * s, o = atk === 2 ? 1.6 : atk === 1 ? 1.1 : 0.45 + Math.abs(Math.sin(step + i * 1.3)) * 0.75, hgt = 1.1 * k * s * o;
      P.e(x, y, w + 0.6, hgt + 0.7, sh(flesh, -0.38)); P.e(x, y, w, hgt, '#2a0404'); P.e(x, y + hgt * 0.45, w * 0.7, hgt * 0.4, '#8a1c22');
      const n = Math.max(3, Math.round(w * 1.3)); for (let t = 0; t < n; t++) { const tx = x - w * 0.82 + (t + 0.5) * (w * 1.64 / n);
        P.p([[tx - 0.55, y - hgt], [tx + 0.55, y - hgt], [tx, y - hgt + Math.min(1.5, hgt * 0.8)]], '#f4ecd8');
        if (o > 0.5) P.p([[tx - 0.5, y + hgt], [tx + 0.5, y + hgt], [tx + 0.2, y + hgt - Math.min(1.3, hgt * 0.7)]], '#e4d8c0'); }
    });
    // eyes: mismatched sizes and colours, each looking its own way; a few half-lidded, some blinking on different frames
    const EYES = [[1.5, -14.8, 1.4], [-3.4, -13.6, 1.1], [5.6, -14.2, 1.0], [-6.8, -9.6, 1.2], [9.4, -6.6, 0.9], [-1.4, -4.6, 1.3], [3.6, -9.4, 1.6], [-9.2, -5.4, 0.8], [6.6, -2.6, 0.9], [-4.2, -16.8, 0.8], [0.6, -9.8, 0.9]].slice(0, 5 + T * 2);
    const IRIS = ['#5aa0ff', '#ffb43a', '#7ad05a', '#e05a5a', '#c880ff'], glints = [];
    EYES.forEach(([ex, ey, s], i) => {
      const x = cx + ex * k + lean * (-ey / 16), y = fy + ey * k * squash + Math.sin(step + i * 1.7) * 0.4 * k, r = 1.25 * k * s, look = (i * 2.4 + ph * 0.9) % 6.28;
      const blink = (i + ph) % 5 === 0 && !atk, lid = i % 3 === 0;
      P.e(x, y, r + 0.5, r * 0.9 + 0.5, sh(flesh, -0.36));
      if (blink) { P.l(x - r, y, x + r, y, 0.7, sh(flesh, -0.45)); return; }
      P.e(x, y, r, r * 0.88, '#f4ecdc'); const ix = x + Math.cos(look) * r * 0.32, iy = y + Math.sin(look) * r * 0.22;
      P.e(ix, iy, r * 0.56, r * 0.56, IRIS[i % IRIS.length]); P.e(ix, iy, r * 0.26, r * 0.26, '#0a0606');
      if (lid) P.e(x, y - r * 0.62, r * 1.05, r * 0.45, sh(flesh, 0.02)); // heavy lid drooping over it
      glints.push([ix - r * 0.25, iy - r * 0.3]);
    });
    A.part(g, 'stalks', { bill: true, t: 1.2 }); if (T === 3) for (let i = 0; i < 3; i++) { // eye stalks
      let x = cx + (i - 1) * 6 * k, y = fy - 16 * k * squash, a = -1.6 + (i - 1) * 0.6;
      for (let s2 = 0; s2 < 4; s2++) { a += Math.sin(step + i + s2) * 0.3; const nx = x + Math.cos(a) * 1.6 * k, ny = y + Math.sin(a) * 1.6 * k; P.l(x, y, nx, ny, 1.2 * k, flesh); x = nx; y = ny; }
      P.e(x, y, 1.3 * k, 1.3 * k, '#f4ecdc'); P.e(x + 0.3, y, 0.6 * k, 0.6 * k, IRIS[i]); glints.push([x - 0.3, y - 0.5]); }
    A.finish(c, { seed: 640 + ph + T + atk, noise: 0.12, outline: '#2a0a10' });
    for (const [x, y] of glints) px(c, x, y, '#ffffff', 0.5, 0.5);
    return { c, ax: cx * K, ay: fy * K, h: (17.5 * k * squash + 2) * K, face: { x: (cx + 2 * k) * K, y: (fy - 9 * k) * K, r: 8 * k * K } };
  }

  A.register('cel_deva', (p, t) => angel('deva', p, t), { fly: true });
  A.register('cel_planetar', (p, t) => angel('planetar', p, t), { fly: true });
  A.register('cel_solar', (p) => shrunk('cel_solar', 3, () => solar(p)), { fly: true, shoot: true }); // its own hand-shaded art (solar() above)
  A.register('cel_lightwarden', (p, t) => lightwarden(p, t), { fly: true, shoot: true, atkVars: ['heal'] }); // the rare healer: staff raised (pose.atkVar 'heal'), holy blasts (shoot)
  A.register('cel_phoenix', (p, t) => shrunk('cel_phoenix', t, () => phoenix(p, t)), { fly: true });
  A.register('cel_beholder', beholder, { portrait: (T) => { const f = G.Eight.frame('cel_beholder', T, 'se', { idle: 1, ii: 0, in: 24, card: 1 }); return f && Object.assign({}, f, { face: Object.assign({}, f.face) }); } }); // (its card: turned toward you, the great eye over the mouth)
  A.register('cel_mindflayer', mindflayer);
  A.register('cel_devourer', devourer);
  A.register('cel_mouther', mouther);
  // (the Brood Wyrm: js/eight/broodwyrm.js)

  // =====================================================================
  //  UNIT DATA
  // =====================================================================
  const U = {
    gibbering_mouther: { name: 'Gibbering Mouther', race: 'Aberrations', cls: 'tank', rarity: 'uncommon', count: 1, hp: 47, atk: 4.6, armor: 10,
      range: 12, speed: 18, aspd: 1.2, cost: 2, sprite: 'cel_mouther', weapon: 'bite', tierMul: [1, 1.5, 2.15], rad: [9, 10, 11], poise: 14, biomes: ['caves', 'styx'],
      ability: { id: 'gibber', mana: 50, name: 'Gibbering', desc: 'Babbles madness: nearby enemies are stunned briefly.', up: ['T2: Longer stun and a wider babble.', 'T3: Also spits acid that poisons everyone it babbles at.'] } },
    intellect_devourer: { name: 'Skull Hermits', tierNames: ['Skull Hermits', 'Horned Hermits', 'Crowned Hermits'], race: 'Aberrations', cls: 'assassin', rarity: 'common', count: 3, hp: 12, atk: 3.2, armor: 10,
      range: 10, speed: 44, aspd: 0.8, cost: 1, sprite: 'cel_devourer', weapon: 'bite', tierMul: [1, 1.42, 2.0], biomes: ['caves'],
      ability: { id: 'devour_mind', mana: 60, name: 'Penny for Your Thoughts', desc: 'Tucks in and flies skull first at the enemy with the most mana, lands on its head and sips up all its mana.', up: ['T2: The skull hits so hard that the victim is stunned for 1s.', 'T3: The sip heals it for 30% of its health. If the hit kills, one more Skull Hermit crawls out.'] } },
    beholder: { name: 'Gallows Squid', tierNames: ['Gibbet Squid', 'Gallows Squid', 'Hanging Judge'], race: 'Aberrations', cls: 'mage', rarity: 'epic', count: 1, hp: 72, atk: 10, armor: 15,
      range: 115, speed: 18, aspd: 1.35, cost: 4, sprite: 'cel_beholder', ranged: true, proj: 'arcane', projColor: '#b8ff8a', hover: true, poise: 22, tierMul: [1, 1.75, 3.1], rad: [8, 10, 13], passive: 'beholder', biomes: ['caves', 'grotto'],
      ability: { id: 'eye_rays', mana: 72, name: 'Eye Rays', desc: 'One eye fires a disintegration beam at its target that cuts through half of any armor, another a ray of frost, sleep or poison at someone else. Its great eye drains enemy mana in a cone, from each for 3s at most until it has cast.', up: ['T2 (Gallows Squid): the beam and 2 rays, adds Charm, stronger mana drain.', 'T3 (Hanging Judge): a deadlier beam and 3 rays, and its draining cone also slows spellcasting.'] } },
    brood_wyrm: { name: 'Brood Wyrm', race: 'Aberrations', cls: 'brawler', rarity: 'epic', count: 1, hp: 250, atk: 19, armor: 20,
      range: 20, speed: 26, aspd: 1.4, cost: 5, sprite: 'cel_broodwyrm', weapon: 'bite', tierMul: [1, 1.4, 1.82], body: 'serpent', rad: [12, 13, 15], poise: 40, resist: { acid: 1 }, passive: 'broodwyrm', biomes: ['caves', 'grotto'],
keenAcid: true, sweep: 'swipe', softFlash: true, // (keenAcid: its acid eats a set amount of armor, WA.melt, not a share of it; sweep: mobbed by small ones its head scythes across those before it)
      ability: { id: 'wyrm_acid', mana: 55, name: 'Acid Spew', desc: 'Spews a cone of acid that burns for 4s and eats away 10 armor for 5s.', up: ['T2: A longer, wider cone. Eats away 15 armor.', 'T3: Eats away 20 armor, and leaves pools of acid for 5s that burn and eat the armor of anyone standing in them.'] } },
    mind_flayer: { name: 'Mindspinner', tierNames: ['Mindspinner', 'Stringmaster', 'Grand Stringmaster'], race: 'Aberrations', cls: 'mage', rarity: 'epic', count: 1, hp: 82, atk: 12, armor: 10,
      range: 95, speed: 26, aspd: 1.4, cost: 4, sprite: 'cel_mindflayer', ranged: true, kite: true, proj: 'arcane', projColor: '#c070ff', passive: 'mindflayer', biomes: ['caves'],
      ability: { id: 'mind_blast', mana: 55, name: 'Pulled Strings', desc: 'Throws out a fan of threads: whoever it catches is hurt, loses half its mana and hangs stunned for 1.2s. The strongest one below half health becomes a puppet instead and fights for you for 2.5s (big and Legendary units half as long, bosses and Mythic units never). An enemy with less than 25% health has its strings cut if it is close by, or when its time as a puppet is up: it drops dead, and its light heals the Mindspinner for 30% of its health.', up: ['T2: A puppet fights for you for 3.5s.', 'T3: Two puppets at once, for 4.5s. Longer stuns (1.5s) and longer threads, and strings are cut below 35% health.'] } },
    deva: { name: 'Deva', race: 'Angels', cls: 'support', rarity: 'epic', count: 1, hp: 130, atk: 13, armor: 25,
      range: 14, speed: 32, aspd: 1.1, cost: 4, sprite: 'cel_deva', weapon: 'club', fly: true, hover: true, poise: 26, passive: 'angel',
      ability: { id: 'radiant_mend', mana: 55, name: 'Radiant Mend', desc: 'Heals the most wounded ally for 30% of its health (itself for half as much) and smites a nearby foe with radiant light.', up: ['T2: Heals the two most wounded allies for 28%.', 'T3: Heals every ally nearby for 22% and burns away their ailments.'] } },
    planetar: { name: 'Planetar', race: 'Angels', cls: 'brawler', rarity: 'legendary', count: 1, hp: 360, atk: 33, armor: 35,
      range: 18, speed: 28, aspd: 1.3, cost: 6, sprite: 'cel_planetar', weapon: 'sword', fly: true, hover: true, poise: 70, rad: 10, passive: 'angel', sweep: 'slash', sweepAs: { min: 2, dmg: 0.75, slow: 1.15, any: true }, // (two foes before it, of any size: the greatsword goes through both, js/battle.js sweepTry)
      ability: { id: 'radiant_smite', mana: 60, name: 'Radiant Smite', desc: 'Calls a pillar of holy light onto its target, blasting enemies around it and healing nearby allies a little. Its greatsword cuts through all foes before it when there are two or more.', up: ['T2: The smite also stuns for 1s.', 'T3: Smites three targets at once and heals more.'] } },
    solar: { name: 'Solar', race: 'Angels', cls: 'brawler', rarity: 'mythic', count: 1, hp: 1150, atk: 80, armor: 45,
      range: 140, speed: 30, aspd: 1.2, cost: 9, sprite: 'cel_solar', ranged: true, proj: 'radiant', projColor: '#fff2a0', fly: true, hover: true, poise: 110, rad: 11, passive: 'angel',
      // hybrid: holy blasts from its open hand; it draws the flaming greatsword when one gets close, and flies in with it of its own accord where the blade does more: at a crowd it can cut through, or a big one (js/battle.js hyWeigh)
      hybrid: { range: 24, on: 34, off: 64, shot: 0.8, melee: 1.25, weigh: true }, sweep: 'slash', sweepAs: { min: 2, dmg: 0.75, slow: 1.15, any: true },
      ability: { id: 'solar_wrath', mana: 58, name: 'Solar Wrath', desc: 'Hurls holy blasts from its hand, and flies in with its flaming greatsword where that does more: it cleaves through everyone in front of it. Its wrath: a Sunblade cleave that burns everything around it, or at range a Slaying Ray that executes enemies below 30% health.', up: ['Mythic: always fights at full strength.', 'Mythic: cannot evolve.'] } },
    lightwarden: { name: 'Lightwarden', tierNames: ['Lightwarden', 'Dawnwarden', 'Seraph of Mercy'], race: 'Angels', cls: 'support', rarity: 'rare', count: 1, hp: 40, atk: 7.5, armor: 15,
      range: 105, speed: 32, aspd: 1.3, cost: 3, sprite: 'cel_lightwarden', ranged: true, proj: 'radiant', projColor: '#fff2a0', fly: true, hover: true, poise: 18, passive: 'lightwarden',
      tierMul: [1, 1.5, 1.72], // its mending scales with attack and Sanctuary scales by tier on its own (rare round robin: T1 53%, T3 51%)
      // heals first: its basic action mends the most wounded ally (PAS.lightwarden.onAct); it shoots holy blasts only when no one needs healing
      ability: { id: 'lw_sanctuary', mana: 75, name: 'Sanctuary', desc: 'Heals before it fights: flies to the most wounded ally and mends it with lantern light, and shoots holy blasts only when no one is hurt. Sanctuary: a pillar of light that heals every nearby ally for 11% of their health.', up: ['T2: Heals 12% in a wider circle and blesses them with +10 armor for 4s.', 'T3: Heals 13%, cleanses burn, poison, frost and acid, and the blessing grows to +16 armor.'] } },
    phoenix: { name: 'Phoenix', race: 'Humans', cls: 'mage', rarity: 'legendary', count: 1, hp: 280, atk: 30, armor: 20,
      range: 95, speed: 36, aspd: 1.2, cost: 6, sprite: 'cel_phoenix', weapon: 'claw', ranged: true, hybrid: { range: 14, on: 24, off: 44, shot: 1, melee: 1.3, keen: 0.6 }, shotLook: (u) => G.PhoenixWave.look(u), proj: 'firebolt', fly: true, hover: true, poise: 60, rad: 12,
      dmgType: 'fire', resist: { fire: 1 }, revive: [0.75, 0.25], passive: 'phoenix',
      ability: { id: 'phoenix_flare', mana: 60, name: 'Firestorm Dive', desc: 'Dives through the enemy line in a streak of flame, burning everything in its path. Rises from its ashes twice (75%, then 25%).', up: ['T2: Wider, hotter dive.', 'T3: Leaves a long burning trail and heals 10% as it dives.'] } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });

  // =====================================================================
  //  ABILITIES & PASSIVES (guarded so they work before the Systems pass lands)
  // =====================================================================
  const C = {
    stun(api, t, d) { if (!t || !t.alive) return; if (api.stun) return api.stun(t, d); if (!t.stunImm) t.stun = Math.max(t.stun || 0, d); },
    status(api, t, type, dur, pow, src) { if (t && t.alive && api.status) api.status(t, type, dur, pow, src); },
    charm(api, t, dur, src) { if (!t || !t.alive) return; if (api.charm) api.charm(t, dur, src); else C.stun(api, t, Math.min(3, dur)); },
    // coloured beam made of short-lived particles (works with the existing renderer)
    beam(api, x1, y1, z1, x2, y2, z2, col, thick = 2, from = null) { // (from: the caster it stays with while it glows)
      if (api.FX && api.FX.beam) { if (from && api.castBeam) api.castBeam(from, x2, y2 - z2, col, thick); else api.FX.beam(x1, y1 - z1, x2, y2 - z2, col, thick); } // crisp core line (screen space)
      const Pp = api.B.parts, n = Math.max(4, Math.ceil(Math.hypot(x2 - x1, y2 - y1 + (z1 - z2)) / 3));
      for (let i = 0; i <= n && Pp.length < 1400; i++) { const s = i / n; Pp.push({ k: 'p', x: x1 + (x2 - x1) * s, y: y1 + (y2 - y1) * s, z: z1 + (z2 - z1) * s, vx: 0, vy: 0, vz: (Math.random() - 0.5) * 6, life: 0.2 + Math.random() * 0.14, c: i % 3 ? col : '#ffffff', s: i % 4 ? thick : thick + 1, g: 0, fade: 1 }); }
    },
    burst(api, x, y, z, col, n = 10, sp = 40) { const Pp = api.B.parts; for (let i = 0; i < n && Pp.length < 1400; i++) { const a = Math.random() * 6.283, v = sp * (0.4 + Math.random()); Pp.push({ k: 'p', x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5, vz: 10 + Math.random() * 30, life: 0.35 + Math.random() * 0.3, c: col, s: 2, g: 0, fade: 1 }); } },
    eyeZ: (u) => (u.alt || 0) + (u.z || 0) + u.spr.h * 0.62,
    inCone(u, v, range, half, dirx) { const dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy); if (d > range + v.rad) return false; const a = Math.atan2(dy, dx), base = dirx != null ? dirx : (u.face > 0 ? 0 : Math.PI); let diff = Math.abs(a - base) % 6.283; if (diff > Math.PI) diff = 6.283 - diff; return diff <= half; },
    heal(api, u, amt) { if (u && u.alive) api.heal(u, amt); },
    ap: (u) => u.atk * (u.ap || 1),
  };
  const ABI = G.ABILITIES, PAS = G.PASSIVES;

  // --- Gibbering Mouther ---
  ABI.gibber = (api, u, t, tier) => {
    const r = [36, 44, 54][tier - 1], d = [0.7, 1.0, 1.3][tier - 1];
    if (G.Moves) G.Moves.act(u, 'mo_gibber', 0.9, { loop: [0.46, 0.74, 0.34], hit: 0.12, out: 0.35 }); // (all its mouths at once: js/moves/aberrations.js)
    api.FX.ring(u.x, u.y, r, '#d880a0'); api.text(u.x, u.y - 22, '!?#@', '#ff9ad8', 0.9); api.S.play('roar');
    for (const v of api.enemies(u)) if (api.gap(u, v) < r + v.rad && !api.flying(v)) { C.stun(api, v, d); if (tier >= 3) C.status(api, v, 'poison', 4, C.ap(u) * 0.3, u); }
  };
  // --- Brood Wyrm: Acid Spew. A swelling of acid climbs its throat, it rears, throws its head forward and pours it out over the ground before it, from one side to the other (painted in
  // js/eight/broodwyrm.js, p.aoe 'spew'; the acid itself: G.BroodWyrm.spew there). Whoever it runs over is burnt, and it eats their armor. (A set amount, instead of the share any other acid takes: def.keenAcid, js/battle.js applyStatus) ---
  // T: seconds from the first swelling to the end; it pours between the shares a and b of that; sweep: how far to either side its head turns, wide: half the width of the gush itself (radians); far: how far it runs, by tier;
  // run, roll: seconds from the maw to the ground, and out to its end; yk: how much a step up or down the field counts (as js/motion.js turns it); per: of its attack, every `tick` seconds in the acid while it pours;
  // burn: [seconds, of its attack a second]; melt: armor eaten, for `hold` seconds; pool: what Tier 3 leaves lying [seconds, of its attack every half second to whoever stands in it, however many of them]
  const WA = (G.BROODWYRM = { T: 1.8, a: 0.29, b: 0.85, sweep: [0.24, 0.28, 0.32], wide: [0.34, 0.38, 0.42], far: [106, 128, 150], run: 0.28, roll: 0.3, yk: 1.5, tick: 0.15, per: [0.6, 0.45, 0.37], burn: [4, 0.06], melt: [10, 15, 20], hold: 5, pool: [5, 0.06] });
  const waSee = (v) => v && v.alive && !v.gone && !v.held && !v.swallowed && !(v.invis > 0), waAt = (u, v) => [(v.x - u.x), (v.y - u.y) * WA.yk], waWrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // it eats armor: one hold on each victim, renewed and never piled up, by however many Wyrms; never more than there is -> how much
  const waMelt = (api, v, amt, t) => { if (api.resist(v, 'acid') >= 1) return 0; const L = v.buffs, o = L.find((b) => b.src === 'wyrm_acid' && b.k === 'armor'); let have = v.armor; for (const b of L) if (b.k === 'armor' && b !== o) have += b.v; amt = Math.min(amt, Math.max(0, have)); if (amt < 0.5) return 0; if (o) { o.v = Math.min(o.v, -amt); o.t = Math.max(o.t, t); } else L.push({ k: 'armor', v: -amt, t, src: 'wyrm_acid' }); return amt; };
  // where it does the most: at one of them, with as many of the others as can be -> the way, or null: nobody it could reach
  const waAim = (api, u, i, t) => { const far = WA.far[i], half = WA.sweep[i] + WA.wide[i], all = api.enemies(u).filter((v) => waSee(v) && !(api.flying(v) && (v.alt || 0) > 30)); let dir = null, best = 0; for (const v of all) { const [dx, dy] = waAt(u, v), l = Math.hypot(dx, dy) - v.rad; if (l > far) continue; const a = Math.atan2(dy, dx); let w = (v === t ? 0.6 : 0) - Math.max(0, l / far - 0.6); for (const o of all) { const [ex, ey] = waAt(u, o), d = Math.hypot(ex, ey); if (d < far + o.rad && Math.abs(waWrap(Math.atan2(ey, ex) - a)) < half) w += 1; } if (w > best) { best = w; dir = a; } } return dir; };
  ABI.wyrm_acid = (api, u, t, tier) => {
    const B = api.B, i = tier - 1, far = WA.far[i], half = WA.sweep[i] + WA.wide[i], d0 = waAim(api, u, i, t); if (d0 == null) { u.mana = u.manaMax * 0.85; return; } // (it waits a moment)
    const seen = new Set(), said = new Set(), P = (u._spew = { T: WA.T, el: 0, dir: d0, sg: 1, tier, far, on: 0, t0: 0, seg: [], wet: new Map() }); // (sg: drawn mirrored its head goes from the other side across; seg: when it was pouring, [from, to] by the battle's clock)
    const face = (d) => { P.dir = d; P.sg = Math.cos(d) < -0.1 ? -1 : 1; u._look = { x: u.x + Math.cos(d) * 60, y: u.y + Math.sin(d) * 60 / WA.yk }; api.faceTo(u, u.x + (Math.abs(Math.cos(d)) < 0.1 ? u.face : Math.cos(d)) * 30); if (u._ao) u._ao = Object.assign({}, u._ao); }; // (a new _ao: js/motion.js holds the way it faced as that began)
    P.yaw = (el) => (-1 + 2 * Math.max(0, Math.min(1, (el / WA.T - WA.a) / (WA.b - WA.a)))) * WA.sweep[i] * P.sg;
    u.pend = null; api.aoe(u, 'spew', WA.T + 0.2, 0.05); face(d0); api.S.play('hiss', { pitch: -7, vol: 0.5 });
    P.end = () => { if (u._spew !== P) return; u._spew = null; u._look = null; P.on = 2; if (u.aoe === 'spew' && !(u.status && u.status.frozen > 0)) { u.aoe = null; u.swing = 0; } }; let tick = 0, tick2 = 0, turn = 0.1;
    api.channel(u, WA.T, (api, u, dt, el) => { P.el = el; const q = el / WA.T; if (q < WA.a) { if (q < WA.a - 0.05 && (turn -= dt) <= 0) { turn = 0.1; const d = waAim(api, u, i, u.tgt); if (d != null && Math.abs(waWrap(d - P.dir)) > 0.08) face(d); } return; } // (while it gathers itself it still follows them)
      if (q > WA.b) { P.on = 2; if (q >= 0.985) P.end(); return; }
      if (!P.on) { P.on = 1; P.t0 = B.time; if (G.BroodWyrm && G.BroodWyrm.spew) G.BroodWyrm.spew(api, u, P); api.S.play('splat', { pitch: -5 }); api.S.play('whoosh', { pitch: -4 }); } const s = P.seg[P.seg.length - 1]; if (s && B.time - s[1] < 0.06) s[1] = B.time; else P.seg.push([B.time, B.time]);
      if ((tick2 -= dt) <= 0) { tick2 = 0.32; api.S.play('sizzle'); } if ((tick -= dt) > 0) return; tick = WA.tick;
      const out = far * Math.min(1, (el - WA.a * WA.T) / (WA.run + WA.roll)), to = P.yaw(el) * P.sg + WA.wide[i]; // (it has to get there first; where it has been the acid still runs over the ground)
      for (const v of api.enemies(u)) { if (!waSee(v) || (api.flying(v) && (v.alt || 0) > 30)) continue; const [dx, dy] = waAt(u, v), d = Math.hypot(dx, dy) - v.rad, b = waWrap(Math.atan2(dy, dx) - P.dir) * P.sg, m = d < u.rad + 10 ? 0.8 : Math.atan2(v.rad * 0.8, Math.max(10, d)); if (d > out || b > to + m || b < -half - m) continue;
        api.damage(u, v, C.ap(u) * WA.per[i], { type: 'acid', pierce: true, again: seen.has(v) }); P.wet.set(v, B.time); const first = !seen.has(v); seen.add(v); if (!v.alive) continue;
        C.status(api, v, 'acid', WA.burn[0], C.ap(u) * WA.burn[1], u); const got = waMelt(api, v, WA.melt[i], WA.hold), id = (v.card && v.card.uid) || v; if (first && got && !said.has(id)) { said.add(id); api.text(v.x, v.y - (v.alt || 0) - (v.z || 0) - v.spr.h - 12, '-' + Math.round(got) + ' ARMOR', '#d8ff5a', 0.9); } } // (once for a squad)
      if (tier >= 3 && !P.pooled && q > 0.7) { P.pooled = 1; const L = u._pools || (u._pools = []); for (const s2 of [0.38, 0.64, 0.88]) { const pl = { x: u.x + Math.cos(P.dir) * far * s2, y: u.y + Math.sin(P.dir) * far * s2 / WA.yk, r: 14 + s2 * 6, t: WA.pool[0] }; L.push(pl); if (G.BroodWyrm && G.BroodWyrm.pool) G.BroodWyrm.pool(api, pl.x, pl.y, pl.r, pl.t); } }
    });
    if (u.channel) { u.channel.foot = true; u.channel.aoe = 'spew'; P.ch = u.channel; }
  };
  PAS.broodwyrm = {
    onStart(api, u) { u.big = (u.tier || 1) >= 2; u.heavy = true; u.grabCD = 1e9; u._own = 1; }, // (it has nothing to seize anybody with; its pictures carry all of a blow: js/motion.js)
    onDamaged(api, u, src, eff) { if (eff > u.maxhp * 0.06 && !(api.B.time - u._bwH < 1)) u._bwH = api.B.time; }, // (it jerks back: js/eight/broodwyrm.js)
    onTick(api, u, dt) {
      const P = u._spew; if (P && u.channel !== P.ch) P.end(); // (stopped in the middle of it)
      if (!P && u.manaMax && u.mana > u.manaMax * 0.7 && !u._bwA) { u._bwA = 1; if (G.BroodWyrm && G.BroodWyrm.soon) G.BroodWyrm.soon(u); } else if (P) u._bwA = 0;
      const pools = u._pools; if (!pools || !pools.length) return; u._poolT = (u._poolT || 0) - dt; for (const pl of pools) pl.t -= dt;
      if (u._poolT <= 0) { u._poolT = 0.5; for (const v of api.enemies(u)) if (waSee(v) && !api.flying(v) && pools.some((pl) => pl.t > 0 && Math.hypot(v.x - pl.x, (v.y - pl.y) * WA.yk) < pl.r + v.rad * 0.7)) { api.damage(u, v, C.ap(u) * WA.pool[1], { type: 'acid', pierce: true, again: true }); if (!v.alive) continue; C.status(api, v, 'acid', 1.5, C.ap(u) * WA.burn[1] * 0.6, u); waMelt(api, v, WA.melt[2], 2); } } // (where two of them meet it burns no worse than in one)
      u._pools = pools.filter((pl) => pl.t > 0);
    },
  };
  // --- Skull Hermits (id intellect_devourer) --- (how the leap and the ride on the victim's head look: js/eight/skullhermits.js)
  ABI.devour_mind = (api, u, t, tier) => {
    const es = api.enemies(u).filter((v) => !api.flying(v) && !(v.invis > 0));
    const v = es.filter((e) => api.dist(u, e) < 170).sort((a, b) => (b.manaMax ? b.mana + 20 : 0) - (a.manaMax ? a.mana + 20 : 0))[0] || t; if (!v) return;
    const sx = u.x, sy = u.y, SK = G.SkullHermits; let done = false;
    api.channel(u, 0.42, (api, u, dt, el) => {
      const s = Math.min(1, el / 0.32); u.x = sx + (v.x - 6 * Math.sign(v.x - sx || 1) - sx) * s; u.y = sy + (v.y - sy) * s; // (no u.z: off the ground a channel's clock stands still, and the leap took 4 to 5 s; the arc is the picture's own, js/eight/skullhermits.js)
      if (!done && el >= 0.32) { done = true; if (!v.alive) return;
        const before = v.alive; api.damage(u, v, C.ap(u) * 1.8, { crit: 1 }); if (v.manaMax) api.sapMana(u, v, v.manaMax); C.burst(api, v.x, v.y, v.spr.h * 0.7, '#7ad8ff', 8);
        if (tier >= 2) C.stun(api, v, 1); if (tier >= 3) C.heal(api, u, u.maxhp * 0.3);
        if (tier >= 3 && before && !v.alive && api.summon) { const w = api.summon(u, 'intellect_devourer', 1, v.x, v.y, {}); if (SK && w) SK.born(api.B, w); }
        api.S.play('splat'); }
    }); if (SK && api.B) SK.hop(api.B, u, v);
  };
  // --- the Gallows Squid (id beholder): Gibbet Squid → Gallows Squid → Hanging Judge ---
  const RAYS = { wither: '#7dff5a', frost: '#9ae8ff', sleep: '#c8b0ff', poison: '#a8d040', charm: '#ff7ad8' };
  function fireRay(api, u, v, kind, tier) {
    if (!v || !v.alive) return;
    const a = [u.x + u.face * u.rad * 0.6, u.y, C.eyeZ(u)], b = [v.x, v.y, (v.alt || 0) + (v.z || 0) + v.spr.h * 0.5], w = kind === 'wither' ? 5 : 2;
    if (!G.StalkEyes || !G.StalkEyes.ray(api, u, a, b, RAYS[kind], w)) C.beam(api, ...a, ...b, RAYS[kind], w); // (seen, it leaves the very pupil of the arm whose turn it is: js/watcher.js)
    const P = C.ap(u);
    if (kind === 'wither') { api.damage(u, v, P * [4, 4.2, 4.8][tier - 1], { pierce: true, explode: true, type: 'acid', dust: RAYS.wither }); if (!v.alive) api.text(v.x, v.y - 18, 'DISINTEGRATED', '#9aff7a', 1.1); }
    else if (kind === 'frost') { api.damage(u, v, P * 0.7, { type: 'frost' }); C.status(api, v, 'frost', 3, 1, u); C.status(api, v, 'frost', 3, 1, u); }
    else if (kind === 'sleep') { C.stun(api, v, [2.1, 1.8, 1.5][tier - 1]); api.text(v.x, v.y - 16, 'Zzz', '#d8c8ff', 0.9); }
    else if (kind === 'poison') { api.damage(u, v, P * 0.4, { type: 'poison' }); C.status(api, v, 'poison', 5, P * 0.3, u); }
    else if (kind === 'charm') { C.charm(api, v, tier >= 3 ? 2.3 : 2.6, u); api.text(v.x, v.y - 16, 'CHARMED', '#ff9ad8', 1); }
  }
  ABI.eye_rays = (api, u, t, tier) => {
    const n = [2, 3, 4][tier - 1], kinds = tier >= 2 ? ['frost', 'sleep', 'poison', 'charm'] : ['frost', 'sleep', 'poison']; // (the beam always comes, on the one it is fighting: user, 26 Dec, "should have access to disintegration beam")
    const es = api.enemies(u).filter((v) => !(v.invis > 0)).sort((a, b) => api.dist(u, a) - api.dist(u, b)).slice(0, Math.max(n + 2, 4));
    if (!es.length) return;
    const mark = t && t.alive && es.includes(t) ? t : es[0], rest = es.filter((v) => v !== mark), shots = [[mark, 'wither']]; for (let i = 1; i < n; i++) shots.push([rest.length ? rest[(i - 1) % rest.length] : mark, kinds[(Math.random() * kinds.length) | 0]]);
    let fired = 0; api.S.play('zap'); if (G.StalkEyes) G.StalkEyes.cast(u, shots);
    api.channel(u, 0.14 * n + 0.1, (api, u, dt, el) => { while (fired < n && el >= fired * 0.14) { const [v, k] = shots[fired++]; fireRay(api, u, v, k, tier); } });
  };
  PAS.beholder = {
    onTick(api, u, dt) {
      if (u.stun > 0) return;
      const tier = u.tier || 1, drain = [4, 7, 9][tier - 1], r = [80, 95, 105][tier - 1];
      u._cone = (u._cone || 0) - dt; let sip = false;
      for (const v of api.enemies(u)) if (v.manaMax && C.inCone(u, v, r, 0.55)) { const was = v.mana; if (api.sapMana(u, v, drain * dt) && was > 0) sip = true; if (tier >= 3) v.atkT = Math.max(v.atkT || 0, (v.atkT || 0) + dt * 0.25); }
      if (sip && G.StalkEyes) G.StalkEyes.drain(u, r); // (now and then that is seen: js/watcher.js)
      if (u._cone <= 0) { u._cone = 0.18; const a = (u.face > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.0, d = 20 + Math.random() * r;
        api.B.parts.length < 1400 && api.B.parts.push({ k: 'p', x: u.x + Math.cos(a) * d, y: u.y + Math.sin(a) * d * 0.6, z: C.eyeZ(u) * (1 - d / r * 0.7), vx: 0, vy: 0, vz: 0, life: 0.4, c: tier >= 3 ? '#ffb0b0' : '#e8e0ff', s: 1, g: 0, fade: 1 }); }
    },
    onHit(api, u, t) { if (t && t.alive && Math.random() < 0.25) { const ks = ['frost', 'poison', 'sleep']; const k = ks[(Math.random() * 3) | 0]; if (k === 'sleep') C.stun(api, t, 0.6); else C.status(api, t, k, 2.5, C.ap(u) * 0.2, u); } },
  };
  // --- Mindspinner (id mind_flayer; its look and its threads: js/eight/mindspinner.js, G.SpinFx. Seen: threads; a fight nobody looks at runs as it always did) ---
  const spun = (u) => (G.SpinFx && u._cp ? G.SpinFx : null);
  function cutStrings(api, u, v, tier) {
    const X = spun(u); let done = false; api.text(u.x, u.y - 26, 'Cut Strings', '#e0b0ff', 1); C.stun(api, v, 1.2); if (X) X.act(api.B, u, 'cut', 0.85 / G.SpinPoses.CUT);
    api.channel(u, 1.0, (api, u, dt, el) => {
      if (v.alive) { v.x += (u.x + u.face * (u.rad + v.rad) - v.x) * Math.min(1, dt * 8); v.y += (u.y - v.y) * Math.min(1, dt * 8); if (Math.random() < 0.4) C.burst(api, v.x, v.y, v.spr.h * 0.8, '#c070ff', X ? 1 : 2, 10); }
      if (!done && el >= 0.85) { done = true; if (!v.alive) return; if (M) M.snip();
        api.damage(u, v, v.hp * 20 + 9999, X ? { pierce: true, drop: true } : { pierce: true }); if (!X) api.FX.blood(v.x, v.y, v.spr.h * 0.8, 14, u.face, v);
        C.heal(api, u, u.maxhp * SP.heal); api.text(v.x, v.y - 20, 'STRINGS CUT', '#e0a0ff', 1.15); api.S.play(X ? 'thwip' : 'splat'); }
    });
    const M = X && X.cut(api.B, u, v, 0.85);
    u._exCd = 7;
  }
  // HIS PUPPETS (user, 26 Dec: "Make it so the mindspinner can take control / puppet the enemy with his ability ... it can only puppeteer units that are below half health"): the strongest of those his threads catch, once it is
  // below half its health, fights for him until its time is up (js/battle.js charm). If it is nearly dead by then its strings are cut and it drops. Alone against him it only hangs there, and its time runs out sooner
  const SP = G.SPIN = { below: 0.5, time: [2.5, 3.5, 4.5], max: [1, 1, 2], half: 0.5, reach: 160, rest: 5, cut: [0.25, 0.25, 0.35], alone: 1.4, heal: 0.3 }; // (half: Legendary ones, and big ones by charm() itself; reach: how far off a weak one may be for him to turn his threads on it; rest: seconds of peace once it is free again)
  const puppets = (u) => (u._pups = (u._pups || []).filter((K) => K.v.alive && K.v.charm === K));
  const tieable = (api, v) => v.alive && !v.gone && !v.held && !v.swallowed && !v.pin && !v.charm && v.def.rarity !== 'mythic' && !(v.card && v.card.boss) && !(api.finalOne && api.finalOne(v.def.id)) && !/^mimic|^kraken_tentacle/.test(v.def.id) && !(v._unstr > api.B.time);
  const worth = (v) => v.atk / Math.max(0.3, v.aspd || 1) * Math.sqrt(Math.max(1, v.hp)) * (v.big || v.def.rarity === 'legendary' ? 0.6 : 1), dearest = (L) => L.sort((a, b) => worth(b) - worth(a));
  function tie(api, u, v, tier) {
    v.stun = Math.max(Math.min(v.stun || 0, 0.3), v.stunImm ? 0 : 0.3); v.flinch = 0.15; // (a tug, and it is up again)
    api.charm(v, SP.time[tier - 1] * (v.def.rarity === 'legendary' && !v.big ? SP.half : 1), u, { own: u, fast: SP.alone, off: untie, say: 'ON STRINGS', col: '#d8a0ff' });
    const K = v.charm; if (!K) return false; K.v = v; puppets(u).push(K); const X = spun(u); if (X) X.own(api.B, u, v); return true;
  }
  function untie(api, v, K) {
    const u = K.own; v._unstr = api.B.time + SP.rest; if (!u || !u.alive || u.gone || u.charm || v.gone || v.big || !(v.hp < v.maxhp * SP.cut[(u.tier || 1) - 1])) return;
    const X = spun(u); if (X) X.cut(api.B, u, v, 0, 1); api.damage(u, v, v.hp * 20 + 9999, X ? { pierce: true, drop: true } : { pierce: true }); if (v.alive) return;
    C.heal(api, u, u.maxhp * SP.heal); api.text(v.x, v.y - 20, 'STRINGS CUT', '#e0a0ff', 1.15); api.S.play(X ? 'thwip' : 'splat');
  }
  function cutTarget(api, u, tier) {
    const lim = SP.cut[tier - 1];
    return api.enemies(u).filter((v) => !v.charm && !api.flying(v) && !v.big && v.hp < v.maxhp * lim && api.gap(u, v) < u.rad + v.rad + 26).sort((a, b) => a.hp - b.hp)[0];
  }
  ABI.mind_blast = (api, u, t, tier) => {
    let n = SP.max[tier - 1] - puppets(u).length; const low = cutTarget(api, u, tier); if (low && (n <= 0 || !tieable(api, low) || api.enemies(u).length < 2)) return cutStrings(api, u, low, tier); // (worth more to him dancing than dead)
    const tgt = t && t.alive ? t : api.nearest(u, api.enemies(u)); if (!tgt) return;
    let dir = Math.atan2(tgt.y - u.y, tgt.x - u.x), far = null; const r = tier >= 3 ? 98 : 85, d = [1.2, 1.3, 1.5][tier - 1], hurt = C.ap(u) * 1.1;
    if (n > 0) { const L = api.enemies(u).filter((v) => tieable(api, v) && !(v.invis > 0) && v.hp - hurt * 0.8 < v.maxhp * SP.below && api.dist(u, v) < SP.reach); if (L.length && !L.some((v) => C.inCone(u, v, r, 0.6, dir))) { far = dearest(L)[0]; dir = Math.atan2(far.y - u.y, far.x - u.x); } } // (nobody weak enough before him: he turns to one who is, and one long thread gets there)
    const X = spun(u), hung = [], weak = []; if (X) X.act(api.B, u, 'fan', 0.95);
    const cp = api.castPt(u); if (!X) api.castFlash(u, '#c070ff', 10); for (let i = X ? 16 : 0; i < 26 && api.B.parts.length < 1400; i++) { const a = dir + (Math.random() - 0.5) * 1.1, v = 140 + Math.random() * 60; api.B.parts.push({ k: 'p', x: cp.x, y: cp.y, z: cp.z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: 0, life: r / v, c: i % 3 ? '#b070ff' : '#f0d0ff', s: 2, g: 0, fade: 1 }); }
    api.S.play('zap');
    for (const v of api.enemies(u)) if (v === far || C.inCone(u, v, r, 0.6, dir)) { api.damage(u, v, hurt, {}); if (v.manaMax) api.sapMana(u, v, v.mana * 0.5); if (!v.alive) continue; if (n > 0 && v.hp < v.maxhp * SP.below && tieable(api, v)) weak.push(v); hung.push([v, d]); }
    const P = dearest(weak).slice(0, n); for (const [v] of hung) if (!P.includes(v)) C.stun(api, v, d); for (const v of P) tie(api, u, v, tier);
    if (X) X.fan(api.B, u, hung.filter((q) => !P.includes(q[0])), r, dir);
  };
  PAS.mindflayer = {
    onDeath(api, u) { const X = spun(u); if (X) X.fell(api.B, u); },
    onTick(api, u, dt) {
      if (u._cp && u._spW !== api.B && G.SpinFx) G.SpinFx.shots(api.B, u);
      u._exCd = (u._exCd || 2) - dt;
      if (u._exCd > 0 || u.channel || u.stun > 0) return;
      const v = cutTarget(api, u, u.tier || 1); if (v) cutStrings(api, u, v, u.tier || 1); else u._exCd = 0.4;
    },
  };
  // --- Angels ---
  function radiantTrail(api, u, dt, col) {
    u._trail = (u._trail || 0) - dt; if (u._trail > 0 || !u.moving && !(u.alt > 6)) return; u._trail = 0.09;
    const Pp = api.B.parts; if (Pp.length < 1300) Pp.push({ k: 'p', x: u.x - u.face * u.rad * 0.6 + (Math.random() - 0.5) * 4, y: u.y, z: (u.alt || 0) + u.spr.h * (0.3 + Math.random() * 0.4), vx: -u.face * 6, vy: 0, vz: -4, life: 0.5, c: Math.random() < 0.5 ? col : '#ffffff', s: 1, g: 0, fade: 1 });
  }
  PAS.angel = {
    onStart(api, u) { u.hover = true; if (!u.alt) u.alt = 22; },
    onTick(api, u, dt) { if (u.grounded <= 0 && !u.hover) u.hover = true; radiantTrail(api, u, dt, '#fff2a0'); },
  };
  // --- Lightwarden: heals before it fights; Sanctuary ---
  // LW.heal: each mend = atk × heal (× ability power); LW.hurt: an ally below this share of its health needs mending
  // (or one missing at least a full mend); LW.near: how far it looks for patients (it flies to them)
  const LW = G.LIGHTWARDEN = G.LIGHTWARDEN || { heal: 0.55, hurt: 0.9, near: 260, sanct: [0.11, 0.12, 0.13], bless: [0, 10, 16], blessT: [0, 4, 4] };
  const lwChest = (v) => (v.alt || 0) + (v.z || 0) + v.spr.h * 0.6;
  const lwTip = (u) => { const f = G.unitFrame ? G.unitFrame(u, u.anim || 0) : null, tp = f && f.tip; // the lantern, in the world
    return tp ? [u.x + tp[0] * (u.face || 1), u.y, (u.alt || 0) + (u.z || 0) - tp[1]] : [u.x + (u.face || 1) * 6, u.y, (u.alt || 0) + u.spr.h * 0.9]; };
  function lwPatient(api, u) {
    const amt = C.ap(u) * LW.heal; let best = null, bk = 1e9;
    for (const v of api.allies(u)) {
      if (v === u || v.swallowed || v.held || !(v.maxhp > 0)) continue;
      const miss = v.maxhp - v.hp; if (miss <= 0.5 || (v.hp > v.maxhp * LW.hurt && miss < amt)) continue;
      const d = api.dist(u, v); if (d > LW.near) continue;
      const k = v.hp / v.maxhp + d / 900; if (k < bk) { bk = k; best = v; }
    }
    return best;
  }
  function lwMend(api, u, v) {
    const cp = api.castPt(u), [lx, ly, lz] = cp.drawn ? [cp.x, cp.y, cp.z] : lwTip(u), amt = C.ap(u) * LW.heal, h0 = v.hp; // (her lantern, as it is drawn)
    C.beam(api, lx, ly, lz, v.x, v.y, lwChest(v), '#fff2a0', 2, u);
    api.heal(v, amt);
    const got = Math.round(v.hp - Math.max(0, h0));
    if (got > 0) api.text(v.x, v.y - lwChest(v) - 10, '+' + got, '#9aff8a', 0.95);
    const Pp = api.B.parts; for (let i = 0; i < 7 && Pp.length < 1400; i++) // motes of light drifting down onto it
      Pp.push({ k: 'p', x: v.x + (Math.random() - 0.5) * v.rad * 2.2, y: v.y, z: lwChest(v) + 10 + Math.random() * 14, vx: 0, vy: 0, vz: -16 - Math.random() * 10, life: 0.6 + Math.random() * 0.3, c: i % 3 ? '#ffe680' : '#ffffff', s: 1 + (i % 2), g: 0, fade: 1 });
    api.S.play('heal');
  }
  PAS.lightwarden = {
    onStart(api, u) { u.hover = true; if (!u.alt) u.alt = 22; u.atkVar = 'heal'; },
    onTick(api, u, dt) { if (u.grounded <= 0 && !u.hover) u.hover = true; radiantTrail(api, u, dt, '#fff2a0'); },
    // the turn: mend the most wounded ally if anyone needs it (true: handled); otherwise fight on as a ranged unit (false)
    onAct(api, u, dt) {
      const v = lwPatient(api, u); if (!v) return false;
      const aspd = u.aspd / (u.buffs.reduce((m, b) => (b.k === 'aspd' ? m * b.v : m), 1) * (u.aspdMul || 1) * G.statusSlow(u));
      u.atkT -= dt;
      const reach = u.range + v.rad, d = api.dist(u, v), back = u.team ? 1 : -1;
      if (d > reach * 0.85) api.moveTo(u, v.x + back * 24, v.y + (u.y < v.y ? -6 : 6), 1, dt); // fly in behind the patient
      else if (d < 20) api.moveTo(u, u.x + back * 20, u.y, 0.5, dt); // not on top of it
      if (Math.abs(v.x - u.x) > 2) u.face = Math.sign(v.x - u.x);
      if (d <= reach && u.atkT <= 0) {
        u.atkT = aspd; u.swing = 0.3; u.swingKind = 'heal'; u.atkVar = 'heal';
        if (u.manaMax) api.manaHit(u);
        lwMend(api, u, v);
      }
      return true;
    },
  };
  ABI.lw_sanctuary = (api, u, t, tier) => {
    // centred on the most wounded ally nearby (or on itself): a pillar of light, healing and (T2+) blessing everyone in it
    const v = lwPatient(api, u), cx = v ? v.x : u.x, cy = v ? v.y : u.y, r = [70, 82, 95][tier - 1], pct = LW.sanct[tier - 1];
    api.castTo(u, cx, cy - 130, '#fff2a0', { r: 10, lift: 8 }); C.beam(api, cx, cy, 160, cx, cy, 0, '#fff6c0', 5); api.FX.ring(cx, cy, r, '#ffe680'); C.burst(api, cx, cy, 6, '#fff2a0', 18, 70);
    api.text(cx, cy - 40, 'Sanctuary', '#fff2a0', 1.0); api.S.play('heal');
    for (const a of api.allies(u)) if (Math.hypot(a.x - cx, a.y - cy) < r + a.rad) {
      const h0 = a.hp; if (a.alive) api.mend(u, a, pct * (u.ap || 1)); const got = Math.round(a.hp - Math.max(0, h0)); if (got > 0) api.text(a.x, a.y - lwChest(a) - 10, '+' + got, '#9aff8a', 0.95);
      if (tier >= 2) api.buff(a, 'armor', LW.bless[tier - 1], LW.blessT[tier - 1], 'lw_sanctuary');
      if (tier >= 3) { a.burn = 0; a.burnDps = 0; const st = a.status; if (st) { st.poison = null; st.acid = null; st.frost = null; if (st.frozen > 0) { st.frozen = 0; a.stun = 0; } } }
      api.FX.sparkle(a.x, a.y - lwChest(a), '#ffe680', 6);
    }
  };
  ABI.radiant_mend = (api, u, t, tier) => {
    const al = api.allies(u).filter((a) => a.hp < a.maxhp).sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp);
    const list = tier >= 3 ? api.allies(u).filter((a) => api.dist(u, a) < 90) : al.slice(0, tier >= 2 ? 2 : 1);
    const cp = api.castPt(u); api.castFlash(u, '#fff2a0', 8); for (const a of list) { if (a !== u) C.beam(api, cp.x, cp.y, cp.z, a.x, a.y, a.spr.h * 0.6, '#fff2a0', 2, u); C.heal(api, a, a.maxhp * [0.3, 0.28, 0.22][tier - 1] * (a === u ? 0.5 : 1) * (u.ap || 1)); // (half as much on itself: a healer is there for the others)
      if (tier >= 3) { a.burn = 0; if (a.status) for (const k in a.status) if (k !== 'buff') a.status[k] = 0; } }
    const foe = api.nearest(u, api.enemies(u).filter((v) => api.dist(u, v) < 90));
    if (foe) { C.beam(api, foe.x, foe.y, 90, foe.x, foe.y, 0, '#fff6c0', 3); api.damage(u, foe, C.ap(u) * 1.2, { type: 'radiant', dust: '#ffe680', sky: 1 }); }
    api.FX.ring(u.x, u.y, tier >= 3 ? 90 : 20, '#fff2a0'); api.S.play('heal');
  };
  const PLA = G.PLANETAR = G.PLANETAR || { smite: 1.8, heal: [0.07, 0.07, 0.11], self: 0.5 }; // (tunable: the smite's share of its attack, what it mends of an ally's health, how much of that on itself)
  ABI.radiant_smite = (api, u, t, tier) => {
    const first = t && t.alive ? t : api.nearest(u, api.enemies(u)); if (!first) return;
    const tg = [first]; if (tier >= 3) tg.push(...api.enemies(u).filter((v) => v !== first).sort((a, b) => api.dist(first, a) - api.dist(first, b)).slice(0, 2));
    for (const v of tg) {
      C.beam(api, v.x, v.y, 150, v.x, v.y, 0, '#fff6c0', 4); api.FX.ring(v.x, v.y, 28, '#ffe680'); C.burst(api, v.x, v.y, 4, '#fff2a0', 14, 60);
      for (const e of api.enemies(u)) if (api.dist(v, e) < 28 + e.rad) { api.damage(u, e, C.ap(u) * PLA.smite, { type: 'radiant', knock: 30, dust: '#ffe680', sky: 1 }); if (tier >= 2) C.stun(api, e, 1); }
    }
    for (const a of api.allies(u)) if (api.dist(u, a) < 60) C.heal(api, a, a.maxhp * PLA.heal[tier - 1] * (a === u ? PLA.self : 1));
    api.S.play('boom');
  };
  ABI.solar_wrath = (api, u, t, tier) => {
    const near = api.enemies(u).filter((v) => api.gap(u, v) < 46 + v.rad);
    if (near.length) { // flaming greatsword cleave
      u.swingKind = 'melee'; api.FX.ring(u.x, u.y, 50, '#ff9a2a'); for (let i = 0; i < 18; i++) api.FX.fireBit(u.x + (Math.random() - 0.5) * 80, u.y + (Math.random() - 0.5) * 40, 6, 2);
      for (const v of api.enemies(u)) if (api.gap(u, v) < 50 + v.rad) { api.damage(u, v, C.ap(u) * 2.2, { type: 'fire', knock: 40 }); if (v.alive) { v.burn = Math.max(v.burn || 0, 3); C.status(api, v, 'burn', 3, C.ap(u) * 0.15, u); } }
      api.T.ignite(u.x, u.y, 30, 0.6); api.S.play('whoosh'); api.text(u.x, u.y - 34, 'Sunblade', '#ffcf6a', 1);
      return;
    }
    const v = api.enemies(u).filter((e) => !(e.invis > 0)).sort((a, b) => b.maxhp - a.maxhp)[0]; if (!v) return; // Slaying Ray from the open hand at the greatest threat
    u.swingKind = 'shot'; u.swing = Math.max(u.swing || 0, 0.3);
    { const q = api.castPt(u); api.castFlash(u, '#fff2a0', 11); C.beam(api, q.x, q.y, q.z, v.x, v.y, v.spr.h * 0.5, '#fff6c0', 3, u); } api.FX.ring(v.x, v.y, 14, '#fff2a0'); api.S.play('zap');
    api.damage(u, v, C.ap(u) * 2.8, { pierce: true, crit: 1, dust: '#ffe680' }); /* (3.5 until v0.9.213: user, 29 Dec "Look at solar balance") */
    if (v.alive && v.hp < v.maxhp * 0.3) { api.damage(u, v, v.hp * 20 + 9999, { pierce: true, explode: true, dust: '#ffe680' }); api.text(v.x, v.y - 22, 'SLAIN', '#ffe680', 1.3); }
  };
  // --- Phoenix ---
  ABI.phoenix_flare = (api, u, t, tier) => {
    const tgt = t && t.alive ? t : api.nearest(u, api.enemies(u)); if (!tgt) return;
    const sx = u.x, sy = u.y, ang = Math.atan2(tgt.y - sy, tgt.x - sx), len = Math.min(170, api.dist(u, tgt) + 60);
    const ex = Math.max(20, Math.min(620, sx + Math.cos(ang) * len)), ey = Math.max(40, Math.min(255, sy + Math.sin(ang) * len));
    const r = tier >= 2 ? 24 : 18, hit = new Set(); let tick = 0;
    if (tier >= 3) C.heal(api, u, u.maxhp * 0.1);
    api.S.play('whoosh'); api.text(u.x, u.y - 30, 'Firestorm Dive', '#ffb04a', 1);
    // it rears up on its wings, stoops to the ground, skims it through their line with its talons out, and pulls up on the far side
    const a0 = u.alt || 0, UP = 0.2, LOW = 0.42, RISE = 0.76, END = 1, FLOOR = 3, sm = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }; let down = false;
    api.channel(u, END, (api, u, dt, el) => {
      const s = el < UP ? 0 : el < LOW ? 0.3 * ((el - UP) / (LOW - UP)) ** 1.5 : el < RISE ? 0.3 + 0.55 * (el - LOW) / (RISE - LOW) : 0.85 + 0.15 * sm((el - RISE) / (END - RISE)); u.moving = true;
      u.alt = el < UP ? a0 + 13 * sm(el / UP) : el < LOW ? a0 + 13 + (FLOOR - a0 - 13) * ((el - UP) / (LOW - UP)) ** 1.6 : el < RISE ? FLOOR + Math.sin(el * 30) * 0.6 : FLOOR + (Math.max(20, a0) - FLOOR) * sm((el - RISE) / (END - RISE));
      u.x = sx + (ex - sx) * s; u.y = sy + (ey - sy) * s; u.face = Math.sign(ex - sx) || u.face;
      for (let i = 0; i < 4; i++) api.FX.fireBit(u.x + (Math.random() - 0.5) * r, u.y + (Math.random() - 0.5) * r * 0.5, (u.alt || 0) * Math.random(), 2);
      if (el < UP) return; if (el >= LOW && el < RISE) { u.swingKind = 'melee'; u.swing = Math.max(u.swing || 0, 0.2); }
      if (!down && el >= LOW) { down = true; api.FX.ring(u.x, u.y, r + 12, '#ffb04a'); api.FX.dust(u.x, u.y, 12); api.S.play('fire'); api.B.shake = Math.max(api.B.shake || 0, 3); } // (the ground flares where it comes down)
      if (el > RISE + 0.1) return;
      tick -= dt; if (tick <= 0) { tick = 0.08; api.T.ignite(u.x, u.y, tier >= 3 ? 12 : 7, 0.8);
        for (const v of api.enemies(u)) if (!hit.has(v) && api.gap(u, v) < r + v.rad) { hit.add(v); api.damage(u, v, C.ap(u) * (tier >= 2 ? 1.8 : 1.4), { type: 'fire' }); if (v.alive) { v.burn = Math.max(v.burn || 0, tier >= 3 ? 4 : 3); C.status(api, v, 'burn', 3, C.ap(u) * 0.2, u); } } }
    });
  };
  // Rises from its ashes (75%, then 25%). The revive itself is unchanged (same lives, same instant revive, targetable,
  // 90% damage reduction for 1.4s, the same rebirth shockwave); what you SEE is a sequence over those 1.4s (ASH):
  //   burst: it flashes white-hot and bursts into embers where it flies
  //   pile:  a small glowing heap of ash on the ground under it, embers flickering in it
  //   rise:  the ash swirls up into a silhouette of flame that climbs back to the air
  //   flare: a white flash, rings of fire, the shockwave, and the bird is back
  // While it is ash it holds still (no moving, shooting or casting); its full flare waits for the flare.
  const ASH = { burst: 0.18, pile: 0.8, rise: 1.22, end: 1.4 };
  function phxDraw(c, u, f, x, y, vf, time) { // drawUnit hook (fx.js): true = it drew the unit itself
    const A = u._ash; if (!A) return false; const k = A.t, X = Math.round(u.x), Y = Math.round(u.y);
    if (k < ASH.burst) { // white-hot, swelling and coming apart where it flew
      const q = k / ASH.burst, yy = Math.round(u.y - A.z0); c.save(); c.translate(X, yy); if (vf < 0) c.scale(-1, 1); const sc = 1 + q * 0.35; c.scale(sc, sc);
      c.globalAlpha = 1 - q; c.drawImage(G.whiteOf(f.c), -Math.round(f.ax), -Math.round(f.ay)); c.restore(); c.globalAlpha = 1;
    }
    // the heap of ash: forms during the burst, sits through the pile, drains away as it rises. Pale grey ash over a dark
    // base, embers glowing and winking in it, a warm glow underneath
    const grow = Math.min(1, k / ASH.burst), drain = k < ASH.pile ? 0 : Math.min(1, (k - ASH.pile) / (ASH.rise - ASH.pile)), amt = grow * (1 - drain);
    if (amt > 0.02) {
      const rows = [[28, '#2e2826'], [26, '#3e3834'], [24, '#5a524c'], [22, '#6e665e'], [19, '#857c74'], [16, '#9c948a'], [12, '#b2aa9e'], [8, '#c4bcb0'], [4, '#d6cec2']], H = Math.max(1, Math.round(rows.length * amt));
      c.globalAlpha = 0.35 * amt; c.fillStyle = '#ff7a2a'; c.fillRect(X - 16, Y - 1, 32, 2); c.globalAlpha = 1; // the glow on the ground round it
      for (let r = 0; r < H; r++) { const w = Math.max(1, Math.round(rows[r][0] * (0.55 + 0.45 * amt))); c.fillStyle = rows[r][1]; c.fillRect(X - (w >> 1), Y - r, w, 1); }
      const seed = Math.floor(time * 12); // embers in it: lit pixels that wink and move about
      for (let i = 0; i < 12; i++) { const h1 = Math.abs((Math.sin((seed + i * 13.7) * 12.9898) * 43758.5453) % 1), h2 = Math.abs((Math.sin((seed * 3 + i * 7.1) * 78.233) * 12543.17) % 1);
        const r = Math.floor(h1 * H * 0.85), w = Math.max(1, Math.round(rows[Math.min(r, rows.length - 1)][0] * (0.55 + 0.45 * amt)));
        c.globalAlpha = 0.7 + 0.3 * Math.abs(Math.sin(time * 9 + i)); c.fillStyle = i % 3 === 0 ? '#ffe680' : i % 3 === 1 ? '#ffb040' : '#ff6a1a'; c.fillRect(X - (w >> 1) + Math.floor(h2 * w), Y - r, 1, 1); }
      c.globalAlpha = 0.55 + 0.35 * Math.sin(time * 6); c.fillStyle = '#ff8a2a'; c.fillRect(X - 3, Y - 2, 6, 2); c.fillStyle = '#ffd860'; c.fillRect(X - 1, Y - 2, 2, 1); c.globalAlpha = 1; // the heart of it, still burning
    }
    if (k >= ASH.pile && k < ASH.end) { // a bird of flame climbing out of the ash: a fiery silhouette that fills in as the bird itself
      const e = Math.min(1, (k - ASH.pile) / (ASH.rise - ASH.pile)), sy = 0.35 + 0.65 * e, fl = 0.85 + 0.15 * Math.sin(time * 40);
      c.save(); c.translate(x, y); if (vf < 0) c.scale(-1, 1); c.scale(1, sy);
      const dx = -Math.round(f.ax), dy = -Math.round(f.ay);
      c.globalAlpha = (0.35 + 0.65 * e) * fl; c.drawImage(G.tintOf(f.c, '#ff5a14'), dx, dy); // the flame body
      c.globalAlpha = e * e * 0.9; c.drawImage(f.c, dx, dy); // the bird itself coming through
      c.globalAlpha = 0.45 * e * fl; c.drawImage(G.tintOf(f.c, '#ffd23a'), dx, dy - 1); // a hotter top edge
      if (k >= ASH.rise) { c.globalAlpha = 0.8 * (1 - (k - ASH.rise) / (ASH.end - ASH.rise)); c.drawImage(G.whiteOf(f.c), dx, dy); }
      c.restore(); c.globalAlpha = 1;
      return k < ASH.rise; // from the flare on the bird itself draws again (under the fading white)
    }
    return true;
  }
  PAS.phoenix = {
    onStart(api, u) { u.hover = true; if (!u.alt) u.alt = 24; },
    onTick(api, u, dt) {
      if (u.grounded <= 0 && !u.hover && !u._ash) u.hover = true;
      const A = u._ash, Pp = api.B.parts;
      if (A) { const was = A.t; A.t += dt; const k = A.t; if (k < ASH.rise) { u.mana = 0; u.swing = 0; u.channel = null; } // (its flare comes back with the flare)
        if (k < ASH.pile) { u.hover = false; u.alt = Math.max(0, (u.alt || 0) - dt * 260); } // (it is the heap on the ground now)
        if (k < ASH.burst) { // embers and ash raining down from where it burst
          for (let i = 0; i < 5 && Pp.length < 1400; i++) Pp.push({ k: 'p', x: u.x + (Math.random() - 0.5) * 22, y: u.y + (Math.random() - 0.5) * 4, z: A.z0 + 4 + Math.random() * 14, vx: (Math.random() - 0.5) * 50, vy: 0, vz: -20 - Math.random() * 50, life: 0.5 + Math.random() * 0.3, c: i % 2 ? '#5a5250' : PHX[2 + (i % 3)], s: 2, g: 120, fade: 1, flame: i % 2 ? 0 : 1 });
        } else if (k < ASH.pile) { // the heap smoulders: a lazy ember now and then
          if (Math.random() < dt * 10 && Pp.length < 1400) Pp.push({ k: 'p', x: u.x + (Math.random() - 0.5) * 10, y: u.y, z: 2, vx: (Math.random() - 0.5) * 6, vy: 0, vz: 14 + Math.random() * 16, life: 0.6 + Math.random() * 0.4, c: PHX[2 + ((Math.random() * 3) | 0)], s: 1, g: 0, fade: 1, flame: 1 });
        } else if (k < ASH.rise) { u.hover = true; // the ash swirls up in a spiral, climbing with the silhouette
          const e = (k - ASH.pile) / (ASH.rise - ASH.pile);
          for (let i = 0; i < 4 && Pp.length < 1400; i++) { const a = api.B.time * 10 + i * 1.57, r = 18 * (1 - e) + 4; Pp.push({ k: 'p', x: u.x + Math.cos(a) * r, y: u.y + Math.sin(a) * r * 0.45, z: 2 + (u.alt || 0) * Math.random(), vx: -Math.sin(a) * 26, vy: 0, vz: 40 + Math.random() * 40, life: 0.4, c: i % 2 ? '#6a625a' : PHX[(i + (api.B.time * 20 | 0)) % PHX.length], s: 2, g: 0, fade: 1, flame: i % 2 ? 0 : 1 }); }
        }
        if (was < ASH.rise && k >= ASH.rise) phxFlare(api, u, A); // the flare: back in a blaze
        if (k >= ASH.end) { u._ash = null; u.drawHook = null; u.hover = true; }
      }
      u._em = (u._em || 0) - dt; if (!A && u._em <= 0 && !G.still(u)) { u._em = 0.07; api.FX.fireBit(u.x - u.face * 6 + (Math.random() - 0.5) * 8, u.y, (u.alt || 0) + u.spr.h * (0.2 + Math.random() * 0.5), 1); }
      if (u._reborn > 0) { u._reborn -= dt; if (u._reborn <= 0) { u.dmgRed = u._dr0 || 0; u._dr0 = null; } } // the near-invulnerable 1.4s of the rebirth
    },
    onAct(api, u) { if (u._ash) return true; }, // ash doesn't fly or fight
    onHit(api, u, t) { if (u.swingKind === 'melee') C.status(api, t, 'burn', 1.5, 0, u); phxStrike(api, u, t); }, // (its talons burn as its blades of fire do)
    onDeath(api, u) {
      const lives = u.revives || (u._lives = u._lives || (u.def.revive || []).slice());
      const B = api.B, Pp = B.parts, z0 = u.alt || 0;
      if (!lives.length) { // final death: the flame gutters into a cloud of ash and a heap that stays (no body)
        api.FX.explosion(u.x, u.y - z0 * 0.3, 26); for (let i = 0; i < 10; i++) api.FX.smoke(u.x + (Math.random() - 0.5) * 24, u.y);
        for (let i = 0; i < 30 && Pp.length < 1400; i++) Pp.push({ k: 'p', x: u.x + (Math.random() - 0.5) * 24, y: u.y + (Math.random() - 0.5) * 8, z: z0 + Math.random() * 20, vx: (Math.random() - 0.5) * 30, vy: 0, vz: -10 - Math.random() * 20, life: 0.9 + Math.random() * 0.6, c: Math.random() < 0.5 ? '#6a625a' : '#3e3834', s: 2, g: 60, fade: 1 });
        api.T.scorch(u.x, u.y, 18); api.text(u.x, u.y - 30, 'Ashes...', '#b0a8a0', 1.1);
        return 'vanish';
      }
      const share = lives.shift(), n = (u.def.revive || [0, 0]).length - lives.length;
      u.status = {}; u.burn = 0; u.burnDps = 0; u.stun = 0; u.channel = null; u.pend = null;
      u.hp = Math.max(1, u.maxhp * share); u._reborn = ASH.end; u.grounded = 0; u.mana = 0; // (its full flare comes with the flare)
      if (u._dr0 == null) u._dr0 = u.dmgRed || 0; u.dmgRed = 0.9;
      u._ash = { t: 0, z0, n, share }; u.drawHook = phxDraw;
      // it bursts: a white-hot pop and a spray of embers and ash where it flew
      api.FX.ring(u.x, u.y, 34, '#ffd23a'); B.shake = Math.max(B.shake || 0, 4);
      for (let i = 0; i < 22 && Pp.length < 1400; i++) { const a = Math.random() * 6.283, v = 30 + Math.random() * 60; Pp.push({ k: 'p', x: u.x, y: u.y, z: z0 + 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5, vz: -5 + Math.random() * 30, life: 0.7, c: i % 3 ? PHX[i % PHX.length] : '#5a5250', s: 2, g: 90, fade: 1, flame: i % 3 ? 1 : 0 }); }
      api.S.play('whoosh');
      return true;
    },
  };
  function phxFlare(api, u, A) { // the rebirth proper: a column of fire, wings of flame, the shockwave
    const B = api.B, Pp = B.parts, z0 = u.alt || 0; u.flash = 0.25; u.mana = u.manaMax; B.shake = Math.max(B.shake || 0, 8);
    api.FX.explosion(u.x, u.y, 40); api.FX.ring(u.x, u.y, 70, '#ffd23a'); api.FX.ring(u.x, u.y, 40, '#ffffff');
    for (let i = 0; i < 40 && Pp.length < 1400; i++) Pp.push({ k: 'p', x: u.x + (Math.random() - 0.5) * 14, y: u.y + (Math.random() - 0.5) * 5, z: Math.random() * 6, vx: (Math.random() - 0.5) * 8, vy: 0, vz: 70 + Math.random() * 110, life: 0.5 + Math.random() * 0.5, c: PHX[i % PHX.length], s: 2, g: 0, fade: 1, flame: 1 });
    for (const side of [-1, 1]) for (let i = 0; i < 14 && Pp.length < 1400; i++) { const a = -0.2 + i * 0.09, v = 60 + i * 5;
      Pp.push({ k: 'p', x: u.x, y: u.y, z: z0 + 10, vx: side * Math.cos(a) * v, vy: 0, vz: Math.sin(a) * v + 20, life: 0.55 + i * 0.02, c: PHX[(i + 1) % PHX.length], s: 2, g: 0, fade: 1, flame: 1 }); }
    api.T.scorch(u.x, u.y, 24); api.T.ignite(u.x, u.y, 30, 0.9);
    // the shockwave of rebirth burns and hurls back nearby foes
    for (const v of api.enemies(u)) if (api.gap(u, v) < 52 + v.rad) { api.damage(u, v, C.ap(u) * 1.5, { type: 'fire', knock: 60 }); if (v.alive) { v.burn = Math.max(v.burn || 0, 3); C.status(api, v, 'burn', 3, C.ap(u) * 0.2, u); } }
    api.text(u.x, u.y - 38, 'REBIRTH!', '#ffe680', 1.7); api.text(u.x, u.y - 26, (A.n === 1 ? 'I' : 'II') + ' · ' + Math.round(A.share * 100) + '%', '#ffb04a', 1);
    api.S.play('boom'); api.S.play('roar');
  }
  const PHX = ['#ffffff', '#fff2a0', '#ffd23a', '#ff9a2a', '#ff5a1a'];
  // Its shot (user, 26 Dec: "Give the phoenix a cooler base attack animation. He should be a hybrid fighter as well"): both wings swept down and forward throw a blade of fire as wide as the wings that threw it.
  // Tier 1 a crescent; tier 2 wider, its horns drawn out; tier 3 a bird of fire itself, neck and tail and all. Painted once for each of sixteen ways and six licks of the flames, kept, and only laid down after that
  const WAVE = new Map(), WN = 6, WC = ['#8c1606', '#d63c0c', '#ff7a14', '#ffc02e', '#fff2a4', '#ffffff']; if (G.Mem && G.Mem.addGone) G.Mem.addGone(() => WAVE.clear());
  function wave(T, way, k) { const key = T * 1000 + way * 10 + k; let im = WAVE.get(key); if (im) return im;
    const H = [10, 12.5, 15][T - 1], S = Math.ceil(H * 2.1) * 2 + 1, c = S >> 1, a = way / 16 * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), ph = k / WN * Math.PI * 2, sn = Math.sin; im = document.createElement('canvas'); im.width = im.height = S; const g = im.getContext('2d'), D = new Int8Array(S * S).fill(-1);
    const front = (t) => H * (0.62 * (1 - t * t) + (T > 1 ? 0.1 * (1 - Math.abs(t)) : 0) + (T > 2 ? 0.42 * Math.exp(-((t / 0.13) ** 2)) : 0)), // (its edge, from horn to horn; at tier 3 the head runs out before it)
      thick = (t) => H * (0.5 * Math.pow(Math.max(0, 1 - t * t), 0.62) + (T > 2 ? 0.3 * Math.exp(-((t / 0.16) ** 2)) : 0)), lick = (t) => H * (0.26 + 0.24 * sn(t * 9.5 + ph) + 0.16 * sn(t * 17 - ph * 2 + 1)) * Math.pow(Math.max(0, 1 - t * t), 0.4) + (T > 1 ? H * (T > 2 ? 0.95 : 0.5) * Math.exp(-(((t - 0.05 * sn(ph)) / 0.17) ** 2)) : 0);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x - c, Y = y - c, u = X * ca + Y * sa + H * 0.1, t = (-X * sa + Y * ca) / H; if (Math.abs(t) >= 1) continue; const d = front(t) - u; if (d < 0) continue; const th = thick(t), l = Math.max(0, lick(t)); if (d > th + l) continue;
      const q = d < th ? d / th * 0.62 : 0.62 + 0.38 * (d - th) / l, w = 1 - Math.abs(t) * 0.45; D[y * S + x] = Math.max(0, Math.min(5, Math.round((1 - q) * 5.6 * w + T * 0.22 - 0.2))); }
    for (let i = 0; i < D.length; i++) if (D[i] >= 0) { g.fillStyle = WC[D[i]]; g.fillRect(i % S, (i / S) | 0, 1, 1); } WAVE.set(key, im); return im; }
  const waveLook = (T) => (c, p, x, y, time) => { if (p.hold && p.t < p.hold) return; const f = (p.t - (p.hold || 0)) / Math.max(0.01, p.T - (p.hold || 0)), dx = p.tx - p.sx, dy = (p.ty - p.tz) - (p.sy - p.sz), a = Math.atan2(dy, dx), way = ((Math.round(a / (Math.PI / 8)) % 16) + 16) % 16, k = Math.floor(time * 20) % WN, im = wave(T, way, k), s = Math.min(1, 0.45 + f * 4), w = Math.round(im.width * s), g0 = c.globalAlpha, sm = c.imageSmoothingEnabled, r = [10, 12.5, 15][T - 1];
    c.imageSmoothingEnabled = false; c.globalAlpha = g0 * 0.16; c.fillStyle = '#ff8a2a'; c.beginPath(); c.arc(x, y, r * 1.25 * s, 0, 7); c.fill(); c.globalAlpha = g0;
    const ux = Math.cos(a), uy = Math.sin(a); for (let i = 0; i < 6 + T * 3; i++) { const h = Math.abs(Math.sin(i * 12.98 + Math.floor(time * 14 + i * 0.37) * 78.2) * 43758.5) % 1, q = (time * 3.2 + i * 0.41) % 1, b = r * (0.5 + 2.1 * q), l = (((i * 7) % 11) / 5.5 - 1) * r * (0.95 - 0.35 * q); if (b > r + Math.hypot(x - p.sx, y - (p.sy - p.sz))) continue; c.globalAlpha = g0 * (q < 0.6 ? 1 : 0.6); c.fillStyle = q < 0.3 ? '#ffd860' : q < 0.62 ? '#ff8a1e' : '#c83a0c'; c.fillRect(Math.round(x - ux * b - uy * l), Math.round(y - uy * b + ux * l - q * 3 - h * 2), q < 0.35 && T > 1 ? 2 : 1, q < 0.35 ? 2 : 1); } // (what it leaves behind: sparks blown back)
    c.globalAlpha = g0; c.drawImage(im, Math.round(x - w / 2), Math.round(y - w / 2), w, w); c.imageSmoothingEnabled = sm; c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(Math.round(p.x - r * 0.6), Math.round(p.y), Math.round(r * 1.2), 1); };
  const LOOK = [1, 2, 3].map(waveLook); G.PhoenixWave = { look: (u) => LOOK[Math.max(1, Math.min(3, u.tier || 1)) - 1], wave, cache: WAVE };
  // where it strikes: the blade breaks over them and its flames run on; talons only throw sparks
  function phxStrike(api, u, t) { const Pp = api.B.parts; if (!Pp) return; const melee = u.swingKind === 'melee', T = u.tier || 1, z = (t.alt || 0) + (t.z || 0) + t.spr.h * 0.5, d = Math.sign(t.x - u.x) || 1, a0 = Math.atan2((t.y - u.y) * 0.6, t.x - u.x), n = melee ? 9 : 10 + T * 4;
    for (let i = 0; i < n && Pp.length < 1300; i++) { const a = a0 + (i / (n - 1) - 0.5) * (melee ? 1.6 : 2.5), v = (melee ? 34 : 56) + ((i * 37) % 30); Pp.push({ k: 'p', x: t.x - d * 2, y: t.y + 1, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.45, vz: 6 + ((i * 23) % 34), life: 0.26 + ((i * 13) % 20) / 90, c: PHX[i % 5], s: i % 3 ? 1 : 2, g: 40, fade: 1, flame: 1 }); }
    if (!melee && T > 1) api.FX.ring(t.x, t.y, 10 + T * 3, '#ffb040'); if (melee) talons(api.B, t, d, z, T); }
  // three burning strokes where its talons went through: drawn down across the one it struck, then eaten away from where they began
  function talons(B, t, d, z, T) { const t0 = B.time, x0 = t.x, y0 = t.y, L = 15 + T * 3, gap = 4 + T * 0.5, wd = T > 1 ? 3 : 2; (B.airFx || (B.airFx = [])).push({ draw(c, time) { const q = (time - t0) / 0.32; if (q < 0) return true; if (q >= 1) return false; const e = Math.min(1, q / 0.22), s = Math.max(0, (q - 0.4) / 0.6);
    for (let j = -1; j <= 1; j++) { const l = L * (j ? 0.8 : 1), ox = j * gap * d * 0.8, oy = -Math.abs(j) - j * gap * 0.55; for (let i = Math.floor(l * s); i <= l * e; i++) { const v = i / l, w = Math.max(1, Math.round(wd * Math.sin(Math.PI * Math.min(1, 0.16 + v * 0.8)) * (1 - 0.5 * s))), X = Math.round(x0 + ox + d * (v - 0.5) * l * 0.85), Y = Math.round(y0 - z + oy + (v - 0.5) * l - Math.sin(v * Math.PI) * 2.5);
      c.fillStyle = '#b32a08'; c.fillRect(X - 1, Y, w + 2, 1); c.fillStyle = q < 0.3 ? '#fff6d0' : q < 0.55 ? '#ffd050' : '#ff8a1e'; c.fillRect(X, Y, w, 1); } } return true; } }); }
})();
