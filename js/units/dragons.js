// ===== WARCAMP — Dragonkind family: unit data, sprites and abilities (see CONTRACT.md) =====
// Kobolds, Dragonfolk, Drake Riders, Wyvern, Hydra and the five chromatic dragons (wyrmling → young → adult).
(() => {
  const A = G.Art, SH = A.shade, RNG = A.rng;

  // ---------------------------------------------------------------------------------------------
  // drawing helpers (design space is scaled by k; finish() adds hard alpha, rim light and outline)
  // ---------------------------------------------------------------------------------------------
  // Volumetric fill: dark everywhere inside the path, then base and light layers offset toward the
  // top-left light, all clipped to the shape. Gives rounded 3–4 tone pixel shading.
  // ol (optional): an outline colour stroked round the shape first (1 canvas px outside it, whatever the transform), so a
  // part drawn over another keeps a dark contour where they overlap, like a hand-drawn sprite's interior lines
  function vol(g, path, cols, off = 1.6, ol, noHi) {
    if (ol) { const m = g.getTransform(), sc = Math.hypot(m.a, m.b) || 1; g.save(); g.beginPath(); path(g); g.lineWidth = 2.2 / sc; g.lineJoin = 'round'; g.strokeStyle = ol; g.stroke(); g.restore(); }
    g.save(); g.beginPath(); path(g); g.clip();
    if (TONES && cols.length === 4) { // dragons: deep and dark bands under the bottom-right, the base tone over most of the form, and
      // the light tone only as a rim along the top-left: the part of the shape that leaves it when nudged down-right. (Painted
      // light first, then everything else clipped to the nudged copy, so overlapping sub-shapes union cleanly)
      if (!noHi) { g.fillStyle = cols[3]; g.fillRect(-2000, -2000, 4000, 4000); g.save(); g.translate(off * 0.75, off * 0.95); g.beginPath(); path(g); g.restore(); g.clip(); }
      g.fillStyle = cols[0]; g.fillRect(-2000, -2000, 4000, 4000);
      for (let i = 1; i < 3; i++) { g.save(); g.translate(-off * i * 0.8, -off * i * 1); g.beginPath(); path(g); g.fillStyle = cols[i]; g.fill(); g.restore(); }
      g.restore(); return;
    }
    g.fillStyle = cols[0]; g.fillRect(-2000, -2000, 4000, 4000);
    for (let i = 1; i < cols.length; i++) { g.save(); g.translate(-off * i * 0.9, -off * i * 1.1); g.beginPath(); path(g); g.fillStyle = cols[i]; g.fill(); g.restore(); }
    g.restore();
  }
  const ell = (x, y, rx, ry, rot = 0) => (g) => g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, Math.PI * 2);
  const poly = (pts) => (g) => { pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  // ---- the dragons' pixel pipeline (drawDragon only; other Dragonkind art keeps the plain look) ----
  const MEMO_C = new Map(), memoC = (key, fn) => { let v = MEMO_C.get(key); if (v === undefined) { v = fn(); MEMO_C.set(key, v); } return v; };
  const mixC = (a, b, t) => memoC(a + b + t, () => mixC0(a, b, t));
  const mixC0 = (a, b, t) => { const p = A.hex(a), q = A.hex(b); return '#' + p.map((v, i) => Math.max(0, Math.min(255, Math.round(v + (q[i] - v) * t))).toString(16).padStart(2, '0')).join(''); };
  // hue-shifted ramp: shadows sink toward a cool violet and lights warm toward cream, the way a pixel artist ramps colour
  const tonesHS = (c) => memoC('T' + c, () => tonesHS0(c));
  const tonesHS0 = (c) => [mixC(SH(c, -0.5), '#1a0c2c', 0.24), mixC(SH(c, -0.22), '#2a1846', 0.12), c, mixC(SH(c, 0.24), '#fff0c0', 0.14)];
  const olOf = (c) => memoC('O' + c, () => mixC(SH(c, -0.7), '#10060f', 0.4)); // a part's own contour colour: a very dark shade of it, not black
  let TONES = null;
  const tones = (c) => (TONES ? TONES(c) : [SH(c, -0.42), SH(c, -0.18), c, SH(c, 0.22)]);
  // tapered tube along points (neck, tail, limbs): circles with shrinking radius, shaded
  function tube(g, pts, r0, r1, col, off = 1.2, ol) {
    // resample the polyline densely so segments never gap, then stamp shaded discs back-to-front
    let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    const step = Math.max(0.6, Math.min(r0, r1) * 0.45), n = Math.max(2, Math.ceil(L / step)), T = tones(col);
    const at = (dist) => { for (let i = 0; i < seg.length; i++) { if (dist <= seg[i] || i === seg.length - 1) { const f = seg[i] ? Math.min(1, dist / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; } dist -= seg[i]; } return pts[pts.length - 1]; };
    if (!TONES) { for (let i = 0; i <= n; i++) { const t = i / n, r = r0 + (r1 - r0) * t, p = at(t * L); vol(g, ell(p[0], p[1], r, r * 0.92), T, off * Math.max(0.35, r / Math.max(r0, r1, 1)) * 0.9); } return at; }
    // dragons: the whole tube is one shape shaded as a cylinder (stamping a shaded disc per step left a ribbed stack of
    // dark crescents down every neck and leg)
    const ts = []; for (let d = 0; ; ) { ts.push(Math.min(1, d / (L || 1))); if (d >= L) break; d += Math.max(0.6, (r0 + (r1 - r0) * d / (L || 1)) * 0.42); } // spacing follows the local radius
    const discs = (gg, grow) => { for (const t of ts) { const r = r0 + (r1 - r0) * t + grow, p = at(t * L); gg.moveTo(p[0] + r, p[1]); gg.ellipse(p[0], p[1], r, r * 0.92, 0, 0, 7); } };
    if (ol) { const m = g.getTransform(), o1 = 1.1 / (Math.hypot(m.a, m.b) || 1); g.beginPath(); discs(g, o1); g.fillStyle = ol; g.fill(); }
    const T2 = [T[0], T[1], T[2], mixC(T[2], T[3], 0.7)]; // (a lit rim along the top edge, not a glossy streak)
    vol(g, (gg) => discs(gg, 0), T2, off * Math.max(0.6, (r0 + r1) / 2 / 4));
    return { at, L, shape: (gg) => discs(gg, 0), box: (() => { let a = 1e9, b = 1e9, c2 = -1e9, d = -1e9, R = Math.max(r0, r1); for (const [x, y] of pts) { a = Math.min(a, x - R); b = Math.min(b, y - R); c2 = Math.max(c2, x + R); d = Math.max(d, y + R); } return [a, b, c2, d]; })() };
  }
  // records every solid colour a sprite is painted with, so the finished pixels can be snapped back onto that palette
  function trackColours(g, used = new Set()) {
    const P2 = CanvasRenderingContext2D.prototype;
    for (const prop of ['fillStyle', 'strokeStyle']) { const d = Object.getOwnPropertyDescriptor(P2, prop);
      Object.defineProperty(g, prop, { configurable: true, get() { return d.get.call(g); }, set(v) { if (typeof v === 'string') used.add(v); d.set.call(g, v); } }); }
    return used;
  }
  // a solid colour a sprite was painted with (translucent overlays only tint what's under them: they're no palette entry)
  const parseC = (s) => { if (s[0] === '#') return s.length === 4 ? [1, 2, 3].map((i) => parseInt(s[i] + s[i], 16)) : A.hex(s); const m = s.match(/[\d.]+/g); return m && m.length >= 3 && (m.length < 4 || +m[3] >= 0.99) ? [+m[0], +m[1], +m[2]] : null; };
  // the dragons' finish: hard alpha, every pixel snapped onto the colours actually used (antialiased blends between two
  // tones become one tone or the other: clean bands instead of mush), a warm rim light along the top edges, a darker
  // bottom edge, and a selective outline (each edge pixel takes a very dark shade of the part it borders, not flat black)
  const SNAP = new Int16Array(32768);
  function dfinish(c, used, extra) {
    const g = c.getContext('2d'), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data;
    const seen = new Set(), pr = [], pg = [], pb = []; const addP = (v) => { if (!v) return; const key = (v[0] << 16) | (v[1] << 8) | v[2]; if (seen.has(key)) return; seen.add(key); pr.push(v[0]); pg.push(v[1]); pb.push(v[2]); };
    for (const s2 of used) addP(parseC(s2)); for (const s2 of extra || []) addP(A.hex(s2));
    const np = pr.length; SNAP.fill(-1); const Aa = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) { const j = i * 4; if (d[j + 3] <= 110) { d[j + 3] = 0; continue; } Aa[i] = 1; d[j + 3] = 255; if (!np) continue;
      const key = ((d[j] >> 3) << 10) | ((d[j + 1] >> 3) << 5) | (d[j + 2] >> 3); let q = SNAP[key];
      if (q < 0) { let best = 1e9; const r0 = (d[j] & 248) + 4, g0 = (d[j + 1] & 248) + 4, b0 = (d[j + 2] & 248) + 4; for (let k2 = 0; k2 < np; k2++) { const dr = pr[k2] - r0, dg = pg[k2] - g0, db = pb[k2] - b0, e = dr * dr * 2 + dg * dg * 4 + db * db * 3; if (e < best) { best = e; q = k2; } } SNAP[key] = q; }
      d[j] = pr[q]; d[j + 1] = pg[q]; d[j + 2] = pb[q]; }
    const out = new Uint8ClampedArray(d);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, j = i * 4;
      const up = y > 0 && Aa[i - w], dn = y < h - 1 && Aa[i + w], lf = x > 0 && Aa[i - 1], rt = x < w - 1 && Aa[i + 1];
      if (Aa[i]) { if (!up || (!lf && !(y > 0 && x > 0 && Aa[i - w - 1]))) { out[j] = d[j] + (255 - d[j]) * 0.3; out[j + 1] = d[j + 1] + (240 - d[j + 1]) * 0.3; out[j + 2] = d[j + 2] + (200 - d[j + 2]) * 0.3; }
        else if (!dn) { out[j] = d[j] * 0.78 + 3.5; out[j + 1] = d[j + 1] * 0.78 + 1.8; out[j + 2] = d[j + 2] * 0.78 + 5; } continue; }
      let n = 0, r = 0, gg = 0, b = 0;
      if (rt) { r += d[j + 4]; gg += d[j + 5]; b += d[j + 6]; n++; } if (lf) { r += d[j - 4]; gg += d[j - 3]; b += d[j - 2]; n++; }
      if (dn) { const q2 = j + w * 4; r += d[q2]; gg += d[q2 + 1]; b += d[q2 + 2]; n++; } if (up) { const q2 = j - w * 4; r += d[q2]; gg += d[q2 + 1]; b += d[q2 + 2]; n++; }
      if (!n) continue; r /= n; gg /= n; b /= n; // ~80% darker, pulled toward a deep violet
      out[j] = r * 0.18 + 6.4; out[j + 1] = gg * 0.18 + 3.2; out[j + 2] = b * 0.18 + 8.8; out[j + 3] = 255; }
    im.data.set(out); g.putImageData(im, 0, 0); return c;
  }
  // tapered curved horn with a highlight ridge
  function hornC(g, P, p0, p1, p2, w0, col) {
    const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), pts = curve(p0, p1, p2, Math.max(8, Math.ceil(L / 0.7)));
    for (let i = 0; i < pts.length; i++) { const t = i / (pts.length - 1), r = Math.max(0.75, w0 * (1 - t * 0.85)); vol(g, ell(pts[i][0], pts[i][1], r, r), tones(col), 0.35); }
    for (let i = 1; i < pts.length - 2; i++) P.px(pts[i][0] - 0.4, pts[i][1] - w0 * (1 - i / pts.length) * 0.6, SH(col, 0.35));
  }
  // a horn that follows any path (curls, ram spirals), tapering from w0 to a point; ridges = darker growth rings
  function hornP(g, P, pts, w0, col, ridges, fromIdx, taper = 0.82) { // taper < 0.82 keeps it thick longer, still coming to a point // fromIdx: draw only from that vertex on (same taper), e.g. the part of a curl in front of the skull
    let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    let d0 = 0; if (fromIdx) for (let i = 0; i < fromIdx; i++) d0 += seg[i];
    const n = Math.max(8, Math.ceil(L / 0.6)), at = (dd) => { for (let i = 0; i < seg.length; i++) { if (dd <= seg[i] || i === seg.length - 1) { const f = seg[i] ? Math.min(1, dd / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; } dd -= seg[i]; } return pts[pts.length - 1]; };
    for (let i = 0; i <= n; i++) { const t = i / n; if (t * L < d0 - 0.01) continue; const r = Math.max(0.7, w0 * (1 - t * taper) * Math.min(1, 0.2 + (1 - t) / 0.16)), p = at(t * L); vol(g, ell(p[0], p[1], r, r), tones(ridges && i % 5 === 0 && t < 0.85 ? SH(col, -0.28) : col), 0.35); }
    for (let i = 2; i < n - 3; i += 2) { const t = i / n; if (t * L < d0) continue; const p = at(t * L); P.px(p[0] - 0.3, p[1] - w0 * (1 - t * taper) * 0.55, SH(col, 0.35)); }
  }
  // branching glowing cracks (ancient dragons), drawn on opaque pixels after finish()
  function glowCracks(c, color, seed, n, region) {
    const g = c.getContext('2d'), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data, R = RNG(seed);
    const [r1, g1, b1] = A.hex(color), [r2, g2, b2] = A.hex(SH(color, 0.6));
    const put = (x, y, core) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; if (!d[i + 3] || d[i] + d[i + 1] + d[i + 2] > 560) return; d[i] = core ? r2 : r1; d[i + 1] = core ? g2 : g1; d[i + 2] = core ? b2 : b1; };
    const walk = (x, y, a, len, depth) => { for (let s = 0; s < len; s++) { put(x, y, s % 4 === 1); x += Math.cos(a); y += Math.sin(a); a += (R() - 0.5) * 0.9; if (depth < 1 && R() < 0.1) walk(x, y, a + (R() < 0.5 ? 1 : -1) * 0.8, len * 0.5, depth + 1); } };
    for (let k = 0; k < n; k++) walk(region[0] + R() * region[2], region[1] + R() * region[3], R() * 6.28, 8 + R() * 10, 0);
    g.putImageData(im, 0, 0);
  }
  // sample a smooth curve between control points
  function curve3(p0, p1, p2, p3, n) { const out = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; out.push([a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]); } return out; }
  function curve(p0, p1, p2, n) { const out = []; for (let i = 0; i <= n; i++) { const t = i / n, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t; out.push([a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]]); } return out; }
  // little scale texture (dark arcs) clipped to a shape
  function scales(g, path, col, x0, y0, x1, y1, step) {
    g.save(); g.beginPath(); path(g); g.clip(); g.strokeStyle = col; g.lineWidth = Math.max(0.6, step * 0.22);
    for (let y = y0, row = 0; y < y1; y += step * 0.8, row++) for (let x = x0 + (row % 2) * step * 0.5; x < x1; x += step) { g.beginPath(); g.arc(x, y, step * 0.45, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    g.restore();
  }
  function frame(c, ax, ay, h, face) { return { c, ax, ay, h, face }; }
  // for the turned views only (js/turn.js): fn(g2, P2) paints marks on a canvas of its own, the same size and under the same
  // transform as g's, and only its layers are handed over: the sprite itself never changes
  const noting = () => { let on = false; A.partsFrom({ get canvas() { on = true; return { width: 1, height: 1 }; } }, null); return on; };
  const note = (g, fn) => { if (!noting()) return; const c = g.canvas, p = c._pad, [c2, g2] = A.canvas(p ? p[2] : c.width, p ? p[3] : c.height); g2.setTransform(g.getTransform()); fn(g2, A.pen(g2)); A.partsFrom(g, c2); };
  // a pair of eyes on the front of a face, either side of the snout (x, y, z in the current drawing's units; z: half the space between them)
  const frontEyes = (g, x, y, z, col, sz = 1, cheek) => note(g, (g2, P2) => { const m = g2.getTransform(), k = Math.hypot(m.a, m.b), X = Math.round(m.a * x + m.c * y + m.e), Y = Math.round(m.b * x + m.d * y + m.f), zp = Math.max(1.4, z * k); g2.setTransform(1, 0, 0, 1, 0, 0);
    if (cheek) { A.part(g2, 'cheek', { zp: cheek[2], mirror: true, t: 0.65 }); P2.r(cheek[0], Y - 1, 1, 3, cheek[1]); } // (cheek: [x, colour, how far out]: hides the eye on the side of the face once the pair in front shows)
    A.part(g2, 'eyes', { zp, mirror: true, t: 0.3 * sz }); P2.r(X, Y, 1, sz, '#140808'); A.part(g2, 'eyes', { zp: zp + sz, mirror: true, t: 0.3 * sz }); P2.r(X, Y, 1, sz, col); });
  // the same for a dragon's long skull, each eye given its own spot [x, y, z: that far out from the middle]. The near one sits just
  // ahead of the eye painted on the side, so from any heading the two read as one; the far one is walled in by hide on the inner
  // side and behind, so it only shows from well round the front, and neither shows from the back
  const skullEyes = (g, near, far, col, skin, sz = 1) => note(g, (g2, P2) => { const m = g2.getTransform(), k = Math.hypot(m.a, m.b), at = ([x, y, z]) => [Math.round(m.a * x + m.c * y + m.e), Math.round(m.b * x + m.d * y + m.f), z * k + 1.5], [X, Y, Z] = at(near), [U, V, Q] = at(far); g2.setTransform(1, 0, 0, 1, 0, 0);
    A.part(g2, 'pupilN', { zp: Z - 0.6, t: 0.5 }); P2.r(X, Y, 1, sz, '#140808'); A.part(g2, 'eyeNear', { zp: Z + 0.7, t: 0.8 }); P2.r(X, Y, 1, sz, col);
    A.part(g2, 'lidF', { z: -1e-9, zp: Q - 1.2, t: 0.9 }); P2.r(U - 3, V - 2, 6, sz + 2, skin); A.part(g2, 'lidB', { z: -1e-9, zp: Q + 0.6, t: 1.3 }); P2.r(U - 3, V - 1, 3, sz + 1, SH(skin, -0.08)); // (a layer is what changed: its own shade, or it would not count)
   
    A.part(g2, 'pupilF', { z: -1e-9, zp: Q - 0.6, t: 0.5 }); P2.r(U, V, 1, sz, '#140808'); A.part(g2, 'eyeFar', { z: -1e-9, zp: Q + 0.7, t: 0.8 }); P2.r(U, V, 1, sz, col); });
  // a clean front for a chest: each row of it takes the colour the trunk mostly has there (draw(g2, P2) draws the trunk alone); t: half its width
  const frontRows = (g, t, draw) => note(g, (g3) => { const c = g.canvas, p = c._pad, [c2, g2] = A.canvas(p ? p[2] : c.width, p ? p[3] : c.height); g2.setTransform(g.getTransform()); draw(g2, A.pen(g2)); const w = c2.width, h = c2.height, [pl, pt] = c2._pad || [0, 0], d = new Uint32Array(g2.getImageData(0, 0, w, h).data.buffer);
    g3.save(); g3.setTransform(1, 0, 0, 1, 0, 0); A.part(g3, 'front', { zs: 30, t });
    for (let y = 0; y < h; y++) { let a = -1, b = -1; for (let x = 0; x < w; x++) if ((d[y * w + x] >>> 24) > 110) { if (a < 0) a = x; b = x; } if (a < 0) continue; let r = 0, gg = 0, bl = 0, n = 0;
      const x0 = Math.floor(a + (b - a) * 0.5), x1 = Math.ceil(a + (b - a) * 0.85); for (let x = x0; x <= x1; x++) { const v = d[y * w + x]; if ((v >>> 24) < 200) continue; r += v & 255; gg += (v >>> 8) & 255; bl += (v >>> 16) & 255; n++; }
      if (n) { g3.fillStyle = `rgb(${Math.min(255, r / n * 1.12) | 0},${Math.min(255, gg / n * 1.12) | 0},${Math.min(255, bl / n * 1.12) | 0})`; g3.fillRect(b + 1 - pl, y - pt, 1, 1); } }
    A.part(g3, 'coat', { t: 0 }); g3.globalCompositeOperation = 'source-atop'; g3.fillStyle = 'rgba(0,0,0,0.12)'; g3.fillRect(-99, -99, w + 199, h + 199); g3.restore(); }); // (the second coat lies behind the first: where it falls on the sprite's own outline it keeps its own colour)
  const memo = new Map();
  const cached = (key, fn) => { if (A.recording()) return fn(); if (memo.has(key)) return memo.get(key); const v = fn(); memo.set(key, v); return v; };

  // a tapering mass along a polyline as one path (a thigh flowing into the knee, a shoulder into the elbow)
  function capsule(pts, r0, r1) {
    let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    const n = Math.max(2, Math.ceil(L / Math.max(0.6, Math.min(r0, r1) * 0.4))), at = (dd) => { for (let i = 0; i < seg.length; i++) { if (dd <= seg[i] || i === seg.length - 1) { const f = seg[i] ? Math.min(1, dd / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; } dd -= seg[i]; } return pts[pts.length - 1]; };
    return (gg) => { for (let i = 0; i <= n; i++) { const t = i / n, r = r0 + (r1 - r0) * t, p = at(t * L); gg.moveTo(p[0] + r, p[1]); gg.ellipse(p[0], p[1], r, r * 0.95, 0, 0, 7); } };
  }
  // reusable layer canvases (making a canvas per wing per frame cost more than drawing the wing)
  const SCR = {};
  function scratch(w, h, slot) { let e = SCR[slot]; if (!e || e[0].width < w || e[0].height < h) { e = SCR[slot] = A.canvas(Math.max(w, e ? e[0].width : 0), Math.max(h, e ? e[0].height : 0)); }
    const [cc, gg] = e; gg.setTransform(1, 0, 0, 1, 0, 0); gg.globalCompositeOperation = 'source-over'; gg.clearRect(0, 0, cc.width, cc.height); return e; }
  // the canvas-pixel box round some design-space points under a transform (plus a margin), clamped to w×h
  function boxOf(m, pts, pad, w, h) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { const X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f; x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y); }
    x0 = Math.max(0, Math.floor(x0 - pad)); y0 = Math.max(0, Math.floor(y0 - pad)); return [x0, y0, Math.max(1, Math.min(w, Math.ceil(x1 + pad)) - x0), Math.max(1, Math.min(h, Math.ceil(y1 + pad)) - y0)]; }
  // texture overlays (dragons): translucent darks and lights laid over the shaded forms. The finish snaps every pixel back
  // onto the palette, so a dark stroke over a lit area lands on the shadow tone and over a shadow on the deep tone: the
  // texture follows the lighting by itself
  const DK_A = (a) => `rgba(20,8,32,${a})`, LT_A = (a) => `rgba(255,242,208,${a})`;
  // rounded scales: each one a dark arc under it and a lit fleck on its top, in staggered rows (step in design units)
  function bumps(g, shape, x0, y0, x1, y1, step, px, dk = 0.42, lt = 0.22) { if (px > 2) { dk *= 0.6; lt *= 0.6; }
    g.save(); g.beginPath(); shape(g); g.clip(); g.lineWidth = px; // (all the arcs in one stroke, all the flecks in one fill)
    const r = step * 0.5, a0 = 0.12 * Math.PI, a1 = 0.88 * Math.PI; g.beginPath();
    for (let y = y0, row = 0; y < y1; y += step * 0.7, row++) for (let x = x0 + (row % 2) * step * 0.5; x < x1; x += step) { g.moveTo(x + r * Math.cos(a0), y + r * Math.sin(a0)); g.arc(x, y, r, a0, a1); }
    g.strokeStyle = DK_A(dk); g.stroke(); g.beginPath();
    for (let y = y0, row = 0; y < y1; y += step * 0.7, row++) for (let x = x0 + (row % 2) * step * 0.5; x < x1; x += step) g.rect(x - step * 0.22, y - step * 0.2, px, px);
    g.fillStyle = LT_A(lt); g.fill(); g.restore();
  }

  // ---------------------------------------------------------------------------------------------
  // FLESH: a whole animal painted as ONE body (dragons, drakes, wyverns). Tail, trunk and neck are one tube with a changing
  // radius; haunches, shoulders and the back of the skull are tubes melted into it (a smooth union, so the outline fillets where
  // they meet). One height field over all of it is lit once, one scale pattern runs across it, and no contour is drawn between
  // the masses. The painter then stamps it part by part (js/turn.js layers), every part taking its pixels from the same picture.
  //   const F = flesh(g, used, k); F.tube('body', [[x, y, r], ...]); F.limb('legN', [[x, y, r], ...], { z, melt: [s0, s1], k })
  //   F.shade({ col, belly, vb(s) }); F.stamp((i) => bool, layerBits) ...
  // ---------------------------------------------------------------------------------------------
  const CPR = CanvasRenderingContext2D.prototype; let FSC = null; // (the canvas stamps go through)
  const sstep = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a || 1))); return t * t * (3 - 2 * t); };
  // a smooth curve through [x, y, r] points
  const spline3 = (P, n = 4) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
    for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; o.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); } } o.push(P[P.length - 1].slice()); return o; };
  function flesh(g, used, k) {
    const c = g.canvas, m = CPR.getTransform.call(g), W = c.width, H = c.height, G0 = [], pad = Math.ceil(3.2 * k) + 3; let X0 = 1e9, Y0 = 1e9, X1 = -1, Y1 = -1, w = 0, h = 0, D, HH, OW, col, tone, base;
    // a tube through design points, as fields: signed distance (px), height, how far along it (design units), side (+1 its underside)
    const tube0 = (name, pts, o = {}) => { const P = (o.raw ? pts : spline3(pts, o.n || 4)).map(([x, y, r]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, Math.max(0.55, r * k + 0.45)]);
      let a = 1e9, b = 1e9, c2 = -1e9, d = -1e9; for (const [x, y, r] of P) { a = Math.min(a, x - r); b = Math.min(b, y - r); c2 = Math.max(c2, x + r); d = Math.max(d, y + r); }
      a = Math.max(0, Math.floor(a) - pad); b = Math.max(0, Math.floor(b) - pad); c2 = Math.min(W, Math.ceil(c2) + pad); d = Math.min(H, Math.ceil(d) + pad); const gw = Math.max(1, c2 - a), gh = Math.max(1, d - b), n = gw * gh;
      const sd = new Float32Array(n).fill(1e3), R = new Float32Array(n), S = new Float32Array(n), V = new Float32Array(n); let L = 0; const at = [0];
      for (let i = 0; i < P.length - 1; i++) { const [x1, y1, r1] = P[i], [x2, y2, r2] = P[i + 1], dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy, l = Math.sqrt(l2); if (l < 1e-4) { at.push(L / k); continue; } const rm = Math.max(r1, r2) + pad, fl = o.flip ? -1 : 1;
        const xa = Math.max(a, Math.floor(Math.min(x1, x2) - rm)), xb = Math.min(c2 - 1, Math.ceil(Math.max(x1, x2) + rm)), ya = Math.max(b, Math.floor(Math.min(y1, y2) - rm)), yb = Math.min(d - 1, Math.ceil(Math.max(y1, y2) + rm));
        for (let y = ya; y <= yb; y++) for (let x = xa, j = (y - b) * gw + xa - a; x <= xb; x++, j++) { const ex = x + 0.5 - x1, ey = y + 0.5 - y1, t0 = (ex * dx + ey * dy) / l2, t = t0 < 0 ? 0 : t0 > 1 ? 1 : t0, qx = ex - dx * t, qy = ey - dy * t, r = r1 + (r2 - r1) * t, q = Math.sqrt(qx * qx + qy * qy) - r;
          if (q < sd[j]) { sd[j] = q; R[j] = r; S[j] = (L + l * t) / k; V[j] = (dx * ey - dy * ex) / l / r * fl; } }
        L += l; at.push(L / k); }
      X0 = Math.min(X0, a); Y0 = Math.min(Y0, b); X1 = Math.max(X1, c2); Y1 = Math.max(Y1, d);
      const q = { name, o, x: a, y: b, w: gw, h: gh, sd, R, S, V, L: L / k, at, pts: P, near: (dx, dy) => { const i = Math.round(dx) - a, j = Math.round(dy) - b; return i < 0 || j < 0 || i >= gw || j >= gh ? -1 : j * gw + i; } }; G0.push(q); return q; };
    const hgt = (q, j, e) => { const r = q.R[j], s = q.sd[j]; if (s >= 0) return -s * 1.1; const u = (r + s) / r; return r * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, u), e)), 0.5); };
    const F = { tube: tube0, groups: G0,
      // merge the fields. Limbs with melt: [s0, s1] flow into the body up to s0 along them, and are on their own past s1
      build() { w = X1 - X0; h = Y1 - Y0; const n = w * h; D = new Float32Array(n).fill(1e3); HH = new Float32Array(n).fill(-1e3); OW = new Int8Array(n).fill(-1); F.w = w; F.h = h; F.x = X0; F.y = Y0;
        G0.forEach((q, gi) => { const o = q.o, z = (o.z || 0) * k, kf = (o.k == null ? 3 : o.k) * k, kh = (o.kh || 2.4) * k, e = o.e || 2.2, fl = o.flat || 1, ml = o.melt;
          for (let y = 0, j = 0; y < q.h; y++) for (let x = 0, i = (y + q.y - Y0) * w + q.x - X0; x < q.w; x++, i++, j++) { const s = q.sd[j]; if (s > pad) continue; const hq = hgt(q, j, e) * fl + z;
            if (OW[i] < 0 && D[i] > 900) { D[i] = s; HH[i] = hq; if (s < 0) OW[i] = gi; continue; }
            const u = ml ? 1 - sstep(ml[0], ml[1], q.S[j]) : 1, h0 = HH[i], kk = kf * u;
            if (kk > 0.3) { const a = Math.max(0, kk - Math.abs(D[i] - s)) / kk; D[i] = Math.min(D[i], s) - a * a * kk * 0.25; } else D[i] = Math.min(D[i], s);
            const mx = Math.max(h0, hq), sm = mx + kh * Math.log(1 + Math.exp(-Math.min(30, Math.abs(h0 - hq) / kh))); // (smooth max)
            if (s < 0) { HH[i] = hq + (sm - kh * 0.35 - hq) * u; OW[i] = gi; } else HH[i] = h0 + (sm - kh * 0.35 - h0) * u; } });
        return F; },
      idx: (q, i) => { const x = i % w + X0 - q.x, y = ((i / w) | 0) + Y0 - q.y; return x < 0 || y < 0 || x >= q.w || y >= q.h ? -1 : y * q.w + x; },
      inside: (q, i) => { const j = F.idx(q, i); return j >= 0 && q.sd[j] < 0; },
      // light it: tones 0 deep .. 4 light. opt: { col, belly, vb(s): how far round the underside the plates begin, seam: their length, rings(s): how strongly the plates' seams run on over the back, tex, amb(x,y) }
      light(o) { const n = w * h, T = tones(o.col), B = tones(o.belly || o.col), mid = (a) => [mixC(a[0], a[1], 0.3), a[1], mixC(a[1], a[2], 0.5), a[2], mixC(a[2], a[3], 0.62)], R = [mid(T), mid(B)].map((r) => r.map((cc) => { used.add(cc); const p = A.hex(cc); return (0xff000000 | (p[2] << 16) | (p[1] << 8) | p[0]) >>> 0; }));
        F.ramp = R; tone = new Float32Array(n); base = new Uint8Array(n); col = new Uint32Array(n); const tr = G0[0], px = 1 / k, keep = o.keep || 11, tex = o.tex == null ? 1 : o.tex, stp = Math.max(3.4, (o.step || 5.2) * k), rowH = Math.max(2, Math.round(stp * 0.7)), cw = Math.max(3, Math.round(stp)), bx = o.at ? Math.round(m.a * o.at[0] + m.c * o.at[1] + m.e) : 0, by = o.at ? Math.round(m.b * o.at[0] + m.d * o.at[1] + m.f) : 0;
        for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { if (D[i] >= 0) continue; const own = OW[i], H0 = HH[i];
          const nb = (j, ok) => (ok && D[j] < 1.2 && (OW[j] === own || OW[j] < 0 || own < 0 || !G0[Math.max(own, OW[j])].o.melt || Math.abs(HH[j] - H0) < 3 * k) ? HH[j] : null);
          const l0 = nb(i - 1, x > 0), r0 = nb(i + 1, x < w - 1), u0 = nb(i - w, y > 0), d0 = nb(i + w, y < h - 1);
          const gx = l0 != null && r0 != null ? (r0 - l0) / 2 : r0 != null ? r0 - H0 : l0 != null ? H0 - l0 : 0, gy = u0 != null && d0 != null ? (d0 - u0) / 2 : d0 != null ? d0 - H0 : u0 != null ? H0 - u0 : 0;
          const f = o.relief || 0.8, nx = -gx * f, ny = -gy * f, L = Math.hypot(nx, ny, 1); let li = (nx * -0.4 + ny * -0.62 + 0.67) / L;
          let b = 0; if (o.belly && tr && own <= 0) { const j = F.idx(tr, i); if (j >= 0) { const s = tr.S[j], v = tr.V[j], vb = o.vb(s); if (v > vb && tr.sd[j] < 1) { b = 1; li = li * 0.8 + 0.24; if (v < vb + 1.1 / tr.R[j]) li -= 0.2; }
              const rg = o.seam === 0 ? 0 : b ? 1 : o.rings ? o.rings(s) : 0; if (rg > 0.05 && tr.sd[j] < 1) { const sl = Math.max(3.4 * px, o.seam || 5.4), q = tr.R[j] / k, vv = Math.max(-1, Math.min(1, v)), s2 = s - (b ? 0 : q * 0.35 * (1 - vv * vv)), fr = ((s2 / sl) % 1 + 1) % 1 * sl * k; if (fr < 1) li -= (b ? o.cut || 0.5 : 0.42) * rg; else if (fr < 2 && !b) li += 0.2 * rg; } } }
          if (!b && tex) { const X = x + X0 - bx + 4096, Y = y + Y0 - by + 4096, rw = (Y / rowH) | 0, X2 = X + (rw & 1) * (cw >> 1), cx = X2 % cw, cy = Y % rowH, id = (X2 / cw) | 0, tf = tex * (1 - sstep(0.74, 0.88, li)) * ((((id * 73 + rw * 151) ^ (id * rw * 7)) & 15) < keep ? 1 : 0); // rounded scales, in staggered rows, over the whole body (one here and there left out, and none where the light lies)
            if (cy === rowH - 1 ? cx > 0 && cx < cw - 1 : cy === rowH - 2 && rowH > 2 ? cx === 0 : false) li -= 0.26 * tf; else if (cy === 0 && cx === (cw >> 1)) li += 0.12 * tf; }
          base[i] = b; tone[i] = li; }
        const th = o.th || [-0.1, 0.18, 0.44, 0.93]; for (let i = 0; i < n; i++) if (D[i] < 0) { const l = tone[i], t = l < th[0] ? 0 : l < th[1] ? 1 : l < th[2] ? 2 : l < th[3] ? 3 : 4; col[i] = R[base[i]][t]; }
        F.col = col; F.base = base; F.D = D; F.OW = OW; return F; },
      // glowing veins and scars: lines over the hide (never the plates), the same picture under every part
      line(pts, colr, wide) { used.add(colr); const p = A.hex(colr), v = (0xff000000 | (p[2] << 16) | (p[1] << 8) | p[0]) >>> 0, put = (x, y) => { x = Math.floor(x) - X0; y = Math.floor(y) - Y0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = y * w + x; if (D[i] < -0.6 && !base[i]) col[i] = v; };
        for (let i = 0; i < pts.length - 1; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], ax = m.a * x1 + m.c * y1 + m.e, ay = m.b * x1 + m.d * y1 + m.f, bx = m.a * x2 + m.c * y2 + m.e, by = m.b * x2 + m.d * y2 + m.f, n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay))); for (let j = 0; j < n; j++) { const x = ax + (bx - ax) * j / n, y = ay + (by - ay) * j / n; put(x, y); if (wide) { put(x + 1, y); put(x, y + 1); put(x - 1, y); put(x, y - 1); } } } },
      // put the pixels fn picks on the canvas (bits: the layer's own hair's breadth of blue, so js/turn.js can tell one layer's hide from the next; the finish snaps it off)
      stamp(fn, bits = 0, over) { if (!FSC || FSC[0].width < w || FSC[0].height < h) { const cv = document.createElement('canvas'); cv.width = Math.max(w, FSC ? FSC[0].width : 0); cv.height = Math.max(h, FSC ? FSC[0].height : 0); FSC = [cv, cv.getContext('2d', { willReadFrequently: true })]; }
        const im = new ImageData(w, h), d = new Uint32Array(im.data.buffer), n = w * h; let any = 0; for (let i = 0; i < n; i++) { const v = fn(i); if (v) { d[i] = ((v === true ? col[i] : v) ^ (bits << 16)) >>> 0; any = 1; } } if (!any) return;
        FSC[1].putImageData(im, 0, 0); g.save(); CPR.setTransform.call(g, 1, 0, 0, 1, 0, 0); if (over) g.globalCompositeOperation = over; CPR.drawImage.call(g, FSC[0], 0, 0, w, h, X0, Y0, w, h); g.restore(); } };
    return F;
  }

  // ---------------------------------------------------------------------------------------------
  // CHROMATIC DRAGONS
  // ---------------------------------------------------------------------------------------------
  const DPAL = {
    // (after the reference paintings: the red's wings torn at the edges, the blue's ribbed and speckled sand-yellow, the
    // black's tattered with a yellow belly, the white's pale blue-grey membrane with a few holes)
    red:   { body: '#b02a1c', belly: '#e8a85a', mem: '#86201a', memL: '#cc4a2c', horn: '#eadcb8', eye: '#ffd23a', glow: '#ff8a1a', claw: '#f0e6cc', type: 'fire', tear: 0.55 },
    white: { body: '#d8e0e6', belly: '#b4c6d4', mem: '#9fb4c6', memL: '#dbe4e4', horn: '#9ec4e2', eye: '#38c8ff', glow: '#9ae8ff', claw: '#e8f4ff', type: 'frost', bone: '#c6d2da', tear: 0.35 },
    green: { body: '#3c8238', belly: '#c6cc6a', mem: '#47782a', memL: '#9cbc52', horn: '#bdb47a', eye: '#ffe23a', glow: '#a6ff3c', claw: '#d8d0a0', type: 'poison', bone: '#3a7434' },
    blue:  { body: '#2c5cb8', belly: '#d6cc8a', mem: '#9a9058', memL: '#d0c688', horn: '#eceaf2', eye: '#fff06a', glow: '#7ad8ff', claw: '#eceaf2', type: 'lightning', bone: '#2e58a8', spots: '#6a5e34', tear: 0.15 },
    black: { body: '#2c3034', belly: '#bea450', mem: '#34403c', memL: '#5a6c62', horn: '#cfc4a4', eye: '#a6ff3a', glow: '#8cff2a', claw: '#d8cfb0', type: 'acid', bone: '#34383c', tear: 0.9 },
  };
  // design-space scale per tier (wyrmling ≈ horse, young ≈ elephant, adult = old Elder Stormscale size)
  const DK = [0.31, 0.56, 1.0];

  // o (optional): { pal, k, wings, frontLegs, neckL, head, chub, wingS, spikes, horns, veins, stinger, extra(g, P, at) }
  function drawDragon(color, pose, tier, o = {}) { const t0 = TONES; TONES = tonesHS; try { return drawDragon0(color, pose, tier, o); } finally { TONES = t0; } }
  function drawDragon0(color, pose, tier, o = {}) {
    const pal = o.pal || DPAL[color], T = tier, k = (o.k || DK[T - 1]) * G.SCALE * (o.shrink || 1); // shrink: G.artScale (the biggest are drawn a notch smaller)
    const wing = pose.wing || 0, flying = wing > 0, hasWings = o.wings !== false, wingS = (o.wingS || [0.62, 0.86, 1.08][T - 1]) * 1.2; // (the span: about a quarter more than the body's own size asks for)
    // room over the back, and under the feet, for the beating wings (a flyer's canvas only; the anchor moves with it)
    const OY = flying && hasWings ? Math.max(26, Math.ceil(70 * wingS - 34)) : 26, UY = flying && hasWings ? Math.max(0, Math.ceil(54 * wingS - 54)) : 0;
    const W = Math.ceil(170 * k), H = Math.ceil((112 + OY + UY) * k);
    const [c, g] = A.canvas(W, H), used = trackColours(g), P = A.pen(g); g.scale(k, k); g.translate(0, OY);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), sw2 = Math.cos(ph * Math.PI / 2);
    // attack variant (ground): 'claw' = the near foreleg rears up then rakes down (a tail smack turns the whole body instead: js/battle.js tailTurn)
    const av = pose.atk && pose.atkVar && !flying ? pose.atkVar : null;
    const open = av ? 0.12 : pose.atk === 2 || (flying && pose.atk) ? 1 : pose.atk === 1 ? 0.35 : 0;
    // proportions by tier: wyrmlings are chubby with big heads, adults are long, spiky and ancient
    // build by colour: the red is royal and sleek (slim body, long neck), the blue stocky (deep body, short thick neck)
    const BD = { red: { chub: 0.9, neck: 1.1, head: 0.95 }, blue: { chub: 1.07, neck: 0.88, head: 1.05 } }[DPAL[color] ? color : ''] || {};
    const head = (o.head || [1.35, 1.12, 1][T - 1]) * (BD.head || 1), neckL = (o.neckL || [0.62, 0.88, 1][T - 1]) * (BD.neck || 1), chub = (o.chub || [1.06, 1.02, 1][T - 1]) * (BD.chub || 1) * 0.84; // (0.84: a lean, deep-chested body, narrow at the waist)
    const frontLegs = o.frontLegs !== false, veinsOn = o.veins !== false && T >= 2;
    const body = pal.body, bodyT = tones(body), dark = SH(body, -0.42), belly = pal.belly;
    const gy = flying ? 88 : 98; // feet line (design px); flyers tuck legs
    const bx = 70, by = (flying ? 58 : 64) + (flying ? (wing === 1 ? -2 : 2) : Math.abs(sw2) * 0.8);
    const tilt = flying ? -0.12 : av === 'claw' ? (pose.atk === 1 ? -0.12 : 0.07) : 0;
    const bodyRX = 27, bodyRY = 15.5 * chub;
    // ---- wings: arm bone + 3 finger bones, scalloped membrane with lighter veins ----
    const wingPts = (side) => { // side -1 far, +1 near
      const sx = bx + 4 + side * 2, sy = by - 10;
      let elbow, wrist, tips;
      if (!flying) { // folded along the back
        elbow = [sx - 15, sy - 12]; wrist = [sx - 2, sy - 29]; tips = [[sx - 41, sy - 10], [sx - 31, sy], [sx - 16, sy + 4]];
      } else if (wing === 1) { // up stroke: wrist high, four fingers fanning back
        elbow = [sx - 8, sy - 24]; wrist = [sx + 6, sy - 50]; tips = [[sx - 25, sy - 66], [sx - 49, sy - 45], [sx - 48, sy - 17], [sx - 25, sy + 1]];
      } else { // down stroke: wings sweep below the body
        elbow = [sx - 10, sy + 9]; wrist = [sx + 2, sy + 31]; tips = [[sx - 25, sy + 49], [sx - 47, sy + 41], [sx - 51, sy + 21], [sx - 27, sy + 5]];
      }
      const sc = (p) => [sx + (p[0] - sx) * wingS, sy + (p[1] - sy) * wingS];
      return { s: [sx, sy], e: sc(elbow), w: sc(wrist), t: tips.map(sc) };
    };
    function drawWing(side) {
      const wp = wingPts(side), far = side < 0; A.part(g, far ? 'wingF' : 'wingN', { root: wp.s, out: flying ? 0.95 : 0.3, z: far ? -0.55 : 0.55 });
      const dim = (cc) => (far ? mixC(SH(cc, -0.34), '#1a0c2c', 0.16) : cc), px = 1 / k;
      const mem = dim(pal.mem), memL = dim(pal.memL), memD = mixC(SH(mem, -0.38), '#1a0c2c', 0.22), bone = dim(pal.bone || SH(body, 0.1)), claw = dim(pal.claw);
      const W0 = wp.w, tips = wp.t, root = [wp.s[0] - 6, wp.s[1] + 10], sag = flying ? 0.34 : 0.2;
      const sagP = (a, b, f) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; return [mx + (W0[0] - mx) * f, my + (W0[1] - my) * f]; };
      const edge = [...tips, root], qpt = (a, cc, b, t) => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * cc[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * cc[1] + t * t * b[1]];
      const trail = (gg) => { for (let i = 0; i < edge.length - 1; i++) { const c1 = sagP(edge[i], edge[i + 1], sag); gg.quadraticCurveTo(c1[0], c1[1], edge[i + 1][0], edge[i + 1][1]); } };
      const path = (gg) => { gg.moveTo(wp.s[0], wp.s[1]); gg.lineTo(wp.e[0], wp.e[1]); gg.lineTo(W0[0], W0[1]); gg.lineTo(tips[0][0], tips[0][1]); trail(gg); gg.closePath(); };
      // the wing is painted on its own layer, so tears can be punched through the membrane without cutting the body behind it
      const [lc, lg] = scratch(c.width, c.height, side); trackColours(lg, used); lg.setTransform(g.getTransform()); const LP = A.pen(lg);
      vol(lg, path, [memD, SH(mem, -0.12), mem], 2.4, olOf(mem));
      lg.save(); lg.beginPath(); path(lg); lg.clip();
      // each panel is lit along its leading finger and falls into shadow toward the next one (the membrane sags between bones)
      for (let i = 0; i < tips.length; i++) { const a = tips[i], b = edge[i + 1], m1 = [a[0] + (b[0] - a[0]) * 0.42, a[1] + (b[1] - a[1]) * 0.42];
        LP.p([[W0[0], W0[1]], a, m1], memL); LP.p([[W0[0], W0[1]], a, [a[0] + (b[0] - a[0]) * 0.2, a[1] + (b[1] - a[1]) * 0.2]], mixC(memL, '#fff0c0', 0.18)); }
      // the shadowed trailing edge, and ripples fanning out of the wrist toward each scallop
      lg.beginPath(); lg.moveTo(tips[0][0], tips[0][1]); trail(lg); lg.lineWidth = 3.2; lg.strokeStyle = memD; lg.stroke();
      for (let i = 0; i < edge.length - 1; i++) { const sp = qpt(edge[i], sagP(edge[i], edge[i + 1], sag), edge[i + 1], 0.5); LP.l(W0[0] + (sp[0] - W0[0]) * 0.3, W0[1] + (sp[1] - W0[1]) * 0.3, sp[0], sp[1], 0.9 * px, memD);
        const s2 = qpt(edge[i], sagP(edge[i], edge[i + 1], sag), edge[i + 1], 0.25); LP.l(W0[0] + (s2[0] - W0[0]) * 0.5, W0[1] + (s2[1] - W0[1]) * 0.5, s2[0], s2[1], 0.8 * px, SH(mem, -0.2)); }
      if (pal.spots) { const R = RNG(311 + side); lg.fillStyle = dim(pal.spots); // the blue's speckled membrane
        for (let n = 0; n < 34; n++) { const i = (R() * tips.length) | 0, a = tips[i], b = edge[i + 1], u = R(), v = R() * (1 - u), x = W0[0] + (a[0] - W0[0]) * u + (b[0] - W0[0]) * v, y = W0[1] + (a[1] - W0[1]) * u + (b[1] - W0[1]) * v, r = (0.5 + R() * 0.9) * Math.max(1, px * 0.8);
          lg.beginPath(); lg.ellipse(x, y, r * 1.3, r, 0.5, 0, 7); lg.fill(); } }
      lg.restore();
      // bones: the arm, then long thin finger bones with a lit top edge, knuckles and claws
      const fr0 = Math.max(1.25, 1.1 * px), fr1 = Math.max(0.55, 0.55 * px);
      tube(lg, [wp.s, [(wp.s[0] + wp.e[0]) / 2, (wp.s[1] + wp.e[1]) / 2 - 0.5], wp.e], 2.6, 2, bone, 0.8, olOf(bone));
      tube(lg, [wp.e, [(wp.e[0] + W0[0]) / 2 + 0.6, (W0[1] + wp.e[1]) / 2], W0], 2.1, 1.6, bone, 0.7, olOf(bone));
      for (const tp of tips) { const mid = [W0[0] + (tp[0] - W0[0]) * 0.5 + (tp[1] - W0[1]) * 0.03, W0[1] + (tp[1] - W0[1]) * 0.5 - (tp[0] - W0[0]) * 0.03]; tube(lg, [W0, mid, tp], fr0, fr1, bone, 0.5, olOf(bone));
        LP.l(W0[0] + (tp[0] - W0[0]) * 0.12, W0[1] + (tp[1] - W0[1]) * 0.12 - fr0 * 0.4, W0[0] + (tp[0] - W0[0]) * 0.8, W0[1] + (tp[1] - W0[1]) * 0.8 - fr1 * 0.4, 0.8 * px, SH(bone, 0.32)); }
      vol(lg, ell(wp.e[0], wp.e[1], 2.2, 2), tones(bone), 0.6, olOf(bone)); vol(lg, ell(W0[0], W0[1], 1.8, 1.7), tones(bone), 0.5, olOf(bone));
      { const d = Math.atan2(W0[1] - wp.e[1], W0[0] - wp.e[0]), c1 = Math.cos(d), s1 = Math.sin(d), L1 = 3.4 + T * 0.4; // the wrist's thumb claw, hooked forward
        vol(lg, poly([[W0[0] - s1 * 1.1, W0[1] + c1 * 1.1], [W0[0] + c1 * L1 - s1 * 0.6, W0[1] + s1 * L1 + c1 * 0.6], [W0[0] + c1 * L1 * 0.8 + s1 * 1.6, W0[1] + s1 * L1 * 0.8 - c1 * 1.6], [W0[0] + s1 * 1, W0[1] - c1 * 1]]), tones(claw), 0.35, olOf(claw)); }
      if (T >= 2) for (const tp of tips.slice(0, flying ? 3 : 1)) { const d = Math.atan2(tp[1] - W0[1], tp[0] - W0[0]); LP.p([[tp[0], tp[1]], [tp[0] + Math.cos(d + 0.6) * 2.6, tp[1] + Math.sin(d + 0.6) * 2.6], [tp[0] + Math.cos(d) * 1.2, tp[1] + Math.sin(d) * 1.2]], claw); }
      // tears: notches bitten out of the trailing edge and holes through the membrane, fixed per wing so they don't crawl
      const tear = pal.tear != null ? pal.tear : 0, nt = Math.round(tear * (T === 3 ? 1 : T === 2 ? 0.6 : 0.25) * 10);
      if (nt > 0) { const R = RNG(977 + side * 13 + T); lg.globalCompositeOperation = 'destination-out';
        for (let n = 0; n < nt; n++) { const i = (R() * (edge.length - 1)) | 0, cc = sagP(edge[i], edge[i + 1], sag), t = 0.15 + R() * 0.7, p = qpt(edge[i], cc, edge[i + 1], t), toW = Math.atan2(W0[1] - p[1], W0[0] - p[0]), d = (1.2 + R() * 2.4) * Math.max(1, px * 0.7);
          if (R() < 0.6) LP.p([[p[0] + Math.cos(toW + 1.4) * d * 0.7, p[1] + Math.sin(toW + 1.4) * d * 0.7], [p[0] + Math.cos(toW) * d * 1.6, p[1] + Math.sin(toW) * d * 1.6], [p[0] + Math.cos(toW - 1.3) * d * 0.7, p[1] + Math.sin(toW - 1.3) * d * 0.7], [p[0] - Math.cos(toW) * 2, p[1] - Math.sin(toW) * 2]], '#000');
          else { const q = [p[0] + Math.cos(toW) * d * 2.2, p[1] + Math.sin(toW) * d * 2.2]; LP.p([[q[0] - d * 0.6, q[1]], [q[0], q[1] - d * 0.45], [q[0] + d * 0.7, q[1] + d * 0.1], [q[0] - d * 0.1, q[1] + d * 0.5]], '#000'); } }
        lg.globalCompositeOperation = 'source-over'; }
      { const bb = boxOf(g.getTransform(), [wp.s, wp.e, W0, ...tips, root], 8 * k + 3, c.width, c.height); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(lc, bb[0], bb[1], bb[2], bb[3], bb[0], bb[1], bb[2], bb[3]); g.restore(); }
    }
    // a webbed sail of spines along a path (ordered toward the head, so the dorsal side is up), hFn(s) = height at s in 0..1
    function fin(path, hFn, col) {
      if (path.length < 3) return; const tips = [];
      for (let i = 0; i < path.length; i++) { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1, h = hFn(i / (path.length - 1)) * (i % 2 ? 0.62 : 1);
        tips.push([path[i][0] + (ty / L) * h - (tx / L) * h * 0.25, path[i][1] - (tx / L) * h - (ty / L) * h * 0.25]); }
      vol(g, poly(path.concat(tips.slice().reverse())), tones(col), 0.6, olOf(col));
      for (let i = 0; i < path.length; i += 2) P.l(path[i][0], path[i][1], tips[i][0], tips[i][1], Math.max(0.75, 1 / k), SH(col, -0.42));
      for (let i = 0; i < path.length; i += 2) P.l(path[i][0] - 0.5 / k, path[i][1], (path[i][0] + tips[i][0]) / 2 - 0.5 / k, (path[i][1] + tips[i][1]) / 2, 0.6 / k, SH(col, 0.3));
      for (let i = 0; i < path.length; i += 2) P.px(tips[i][0], tips[i][1], SH(col, 0.35));
    }
    // a ridge of ice shards along a path (the white's answer to the green's fin): a serrated crest rooted along the path,
    // each shard faceted pale and ice-blue with a bright leading edge
    function iceRidge(path, hFn) {
      if (path.length < 3) return; const tips = [];
      for (let i = 0; i < path.length; i++) { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1, h = hFn(i / (path.length - 1)) * (i % 2 ? 0.22 : (i % 4 ? 0.72 : 1));
        tips.push([path[i][0] + (ty / L) * h - (tx / L) * h * 0.3, path[i][1] - (tx / L) * h - (ty / L) * h * 0.3]); }
      vol(g, poly(path.concat(tips.slice().reverse())), ['#4f92cc', '#92cdf2', '#dcf4ff'], 0.6, olOf('#4f92cc'));
      for (let i = 0; i < path.length; i += 2) { const a = tips[Math.max(0, i - 1)], t = tips[i], c = tips[Math.min(path.length - 1, i + 1)];
        P.l(path[i][0], path[i][1], t[0], t[1], 0.7, '#5fa6dc'); // the facet line up the shard's middle
        P.l(a[0], a[1], t[0], t[1], 0.6, '#f6fdff'); void c; // a bright leading edge
        P.px(t[0], t[1], '#ffffff'); }
    }
    // ---- tail ----
    // about 30% longer than it was (so the body, neck and tail read in a dragon's proportions), and every kind ends it its
    // own way: the red a barbed ember spade, the white a burst of ice shards, the green a finned leaf, the blue a forked
    // lightning bolt, the black a spiked mace, the drake a thagomizer of paired spikes, the wyvern a scorpion's stinger
    const TN = 20, tailPts = (() => {
      const sway = flying ? 4 : sw * 3, lift = flying ? 0 : Math.min(0, tilt), R0 = [bx - 22, by + 0.5], N = TN;
      return o.stinger ? curve3(R0, [bx - 44, by + 10 + sway * 0.5], [bx - 74, by + 28 + sway + lift * 60], [bx - 82, by + 4 - sway * 0.6 + lift * 100], N) // the wyvern holds its sting up, a scorpion's curl
        : flying ? curve3(R0, [bx - 42, by + 5], [bx - 60, by + 22 + sway * 0.5], [bx - 80, by + 4 - sway * 0.3], N) // streaming out behind, the tip lifting
        : color === 'drake' ? curve3(R0, [bx - 40, by + 4 + sway * 0.5], [bx - 62, by + 12 + sway + lift * 60], [bx - 84, by + 6 - sway * 0.4 + lift * 100], N) // held out straight behind, a little lifted at the end, so the thagomizer stands up off it
        : curve3(R0, [bx - 42, by + 6 + sway * 0.5], [bx - 60, by + 34 + sway + lift * 60], [bx - 82, by + 14 - sway * 0.6 + lift * 100], N); // sweeping down behind, the tip curling up off the ground (rearing, tilt < 0, lifts it)
    })();
    const tailBack = (i) => { const pts = tailPts, a = pts[Math.min(pts.length - 1, i + 1)], b = pts[Math.max(0, i - 1)], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1; return [tx / L, ty / L, ty / L, -tx / L]; }; // toward the body, and the dorsal normal
    // the dorsal spikes down the tail (or the green's fin, the white's ice): set on its own back, its outer side wherever it curls,
    // and drawn before the hide, so they grow out of it
    function tailCrest() { const px = 1 / k, pts = tailPts, back = tailBack, N = TN;
      const ridge = (f) => { const path = []; for (let i = Math.round(N * f); i >= 1; i--) { const [, , nx, ny] = back(i), r = (9 - 7.4 * i / N) * chub * 0.75; path.push([pts[i][0] + nx * r, pts[i][1] + ny * r]); } return path; };
      if (color === 'green') fin(ridge(0.84), (q) => (2 + T * 1.6) * (0.35 + 0.65 * q), SH(pal.memL, 0.32));
      else if (color === 'white') iceRidge(ridge(0.84), (q) => (1.8 + T * 1.3) * (0.4 + 0.6 * q));
      else { const n = [4, 6, 9][T - 1], f = color === 'drake' ? 0.66 : 0.8; // (the drake's last stretch carries its thagomizer)
        for (let i = 0; i < n; i++) { const j = Math.round(2 + i * (N * f - 2) / n), p = pts[j], r = (9 - 7 * j / N) * chub * 0.7, [tx, ty, nx, ny] = back(j), len = 2.5 + (T - 1) + px * 0.8, bx2 = p[0] + nx * r, by2 = p[1] + ny * r;
          P.p([[bx2 - tx * 1.8, by2 - ty * 1.8], [bx2 + nx * len - tx * len * 0.3, by2 + ny * len - ty * len * 0.3], [bx2 + tx * 1.6, by2 + ty * 1.6]], SH(pal.horn, -0.1)); } }
    }
    // the tail's end piece, drawn in the tail's own frame at its tip: Q(a, b) = a along the tail (outward), b toward its belly
    // (so b < 0 is its back, whichever way it curls). Lit from the top-left like the rest (the points move, not the light);
    // drawn a size up on the small (a wyrmling's spade would otherwise be a pixel or two)
    function tailEnd(pts, back) {
      const N = pts.length - 1, tip = pts[N], pre = pts[N - 2], ul = Math.hypot(tip[0] - pre[0], tip[1] - pre[1]) || 1, ux = (tip[0] - pre[0]) / ul, uy = (tip[1] - pre[1]) / ul;
      const s = Math.max(1, Math.pow(0.95 / k, 0.6)), px = 1 / k, lw = (w) => Math.max(w * s, px);
      const Q = (a, b) => [tip[0] + (ux * a + uy * b) * s, tip[1] + (uy * a - ux * b) * s];
      const PL = (l) => poly(l.map(([a, b]) => Q(a, b))), line = (a0, b0, a1, b1, w, col) => { const p = Q(a0, b0), q = Q(a1, b1); P.l(p[0], p[1], q[0], q[1], lw(w), col); };
      const dot = (a, b, col) => { const p = Q(a, b); P.px(p[0], p[1], col); };
      // a thick polyline (centre points [a, b], half widths) as one outline polygon: bolts, barbs and hooks
      const strand = (cl, hw) => { const L = [], R = []; for (let i = 0; i < cl.length; i++) { const p = cl[Math.max(0, i - 1)], q = cl[Math.min(cl.length - 1, i + 1)], da = q[0] - p[0], db = q[1] - p[1], dl = Math.hypot(da, db) || 1, na = -db / dl, nb = da / dl;
        L.push([cl[i][0] + na * hw[i], cl[i][1] + nb * hw[i]]); R.push([cl[i][0] - na * hw[i], cl[i][1] - nb * hw[i]]); } return L.concat(R.reverse()); };
      const horn = pal.horn, hornD = SH(horn, -0.22);
      if (o.stinger) { // WYVERN: a scorpion's sting. A swollen, ringed venom bulb, then a long hooked barb rising off it and curling over
        // toward its back, pale bone going venom-green to the point (a bead of venom on it, T2+; serrations up the hook, T3)
        const venom = pal.venom || '#b6ff3a', st = o.stinger, bulb = []; for (let i = 0; i < 20; i++) { const t = i / 20 * Math.PI * 2; bulb.push([3 + Math.cos(t) * 4.4, Math.sin(t) * 3.2 + (Math.sin(t) > 0 ? 0.6 : 0)]); }
        const barb = [[6.2, -0.4], [9.6, -1.4], [12, -3.8], [12.4, -7.2], [10.6, -10]], bw = [2, 1.6, 1.15, 0.7, 0];
        vol(g, PL(strand(barb, bw)), tones(st), 0.4, olOf(body));
        P.p(strand(barb.slice(2), bw.slice(2)).map(([a, b]) => Q(a, b)), mixC(st, venom, 0.6)); // the venom-stained end of the barb
        line(12.2, -5.4, 10.8, -9.6, 0.5, venom); line(7, -1.6, 11, -3.2, 0.4, SH(st, 0.3)); // its edge, lit
        if (T >= 3) for (const [a, b] of [[12.6, -4.6], [12.4, -7.6]]) P.p([Q(a, b), Q(a + 1.8, b - 0.6), Q(a - 0.2, b - 1.3)], SH(st, -0.1)); // serrations up the hook
        vol(g, PL(bulb), tones(mixC(body, st, 0.55)), 0.6, olOf(body));
        for (const a of [0.4, 3.2, 5.8]) line(a, -2.9, a + 0.4, 3.3, 0.5, SH(body, -0.3)); // the bulb's rings
        P.p([Q(1.2, 0.4), Q(3.6, -1.8), Q(6.2, -0.4), Q(4, 1.6)], mixC(st, venom, 0.4)); // the gland glowing through
        if (T >= 2) { const q = Q(10.6, -10); P.e(q[0], q[1] + 1.3 * s, 0.8 * s, 1.1 * s, venom); } // a bead of venom at the point
      } else if (color === 'red') { // a barbed spade of membrane on a bony rib, its rear lobes swept back into hooks; embers glow along it (T2+)
        const sp = [[-1.5, -1.6], [-4.8, -6.4], [0.4, -4.9], [5.2, -3.7], [11.5, 0], [5.2, 3.7], [0.4, 4.9], [-4.8, 6.4], [-1.5, 1.6]];
        if (T >= 3) for (const sg of [-1, 1]) vol(g, PL([[-6.5, sg * 1.2], [-10.4, sg * 5.4], [-4.6, sg * 1.6]]), tones(hornD), 0.3, olOf(horn)); // two more barbs up the tail
        vol(g, PL(sp), tones(pal.mem), 0.5, olOf(pal.mem));
        P.p([Q(-0.6, -0.5), Q(0.4, -4.3), Q(5, -3.1), Q(10.4, -0.2)], pal.memL); // the lit upper half
        for (const sg of [-1, 1]) line(0, 0, -3.8, sg * 5.4, 0.45, SH(pal.mem, -0.35)); // the hooks' ribs
        line(-1.5, 0, 10.2, 0, 0.6, SH(horn, -0.15)); line(-1.2, -0.5, 8.5, -0.5, 0.35, SH(horn, 0.2)); // the central rib, lit on top
        if (T >= 2) { const em = T >= 3 ? SH(pal.glow, 0.2) : pal.glow; line(5.2, -3.7, 11.5, 0, 0.45, em); line(11.5, 0, 5.2, 3.7, 0.45, SH(pal.glow, -0.15)); dot(11.6, 0, '#fff2b0'); // ember edges
          if (T >= 3) { line(0.4, -4.9, 5.2, -3.7, 0.4, em); line(0.4, 4.9, 5.2, 3.7, 0.4, SH(pal.glow, -0.15)); dot(-4.8, -6.4, em); dot(-4.8, 6.4, em); } }
      } else if (color === 'white') { // a burst of ice shards, faceted, the long one straight on, more and longer with age
        const SHD = [[0, 14, 2.5], [-0.55, 10.5, 2.1], [0.5, 8.2, 1.9], [-1.05, 7, 1.6], [1.0, 5.8, 1.4]].slice(0, T + 2).reverse();
        for (const [th, L, w] of SHD) { const c1 = Math.cos(th), s1 = Math.sin(th), at = (d, e) => [-1.2 + c1 * d - s1 * e, s1 * d + c1 * e];
          const b1 = at(0, -w * 0.8), m1 = at(L * 0.6, -w), t1 = at(L, 0), m2 = at(L * 0.6, w), b2 = at(0, w * 0.8);
          vol(g, PL([b1, m1, t1, m2, b2]), ['#4f92cc', '#92cdf2', '#dcf4ff'], 0.5, olOf('#4f92cc'));
          P.p([Q(...at(0.5, 0)), Q(...m1), Q(...t1)], '#dcf4ff'); // the lit facet
          line(...at(L * 0.12, 0), ...t1, 0.4, '#5fa6dc'); line(...m1, ...t1, 0.35, '#f6fdff'); dot(...t1, '#ffffff'); }
      } else if (color === 'green') { // a broad finned leaf, ribbed like the dorsal fin it carries on from; poison beads at its point (T3)
        const col = SH(pal.memL, 0.32), lf = [[-8.5, -1.8], [-5.5, -6.2], [0, -8.6], [6, -7.4], [10.5, -3.6], [13.5, 0], [9.5, 3], [4, 4.8], [-1.5, 4.2], [-6, 1.6]];
        vol(g, PL(lf), tones(col), 0.6, olOf(col));
        P.p([Q(-5, -0.8), Q(-4.4, -5.2), Q(0, -7.2), Q(5.5, -6.2), Q(8, -2)], SH(col, 0.18)); // the lit upper vane
        for (const [a, b] of lf.slice(1, -1)) { line(-4.5, 0, a * 0.92, b * 0.92, 0.42, SH(col, -0.42)); dot(a, b, SH(col, 0.35)); } // ribs fanning from the root
        line(-6, 0.2, 12.6, 0.1, 0.5, SH(pal.memL, -0.25)); // the midrib
        if (T >= 3) { const q = Q(14, 1.4); P.e(q[0], q[1], 0.9 * s, 1.2 * s, pal.glow); dot(3, -6.4, pal.glow); dot(8.4, -4.2, pal.glow); }
      } else if (color === 'blue') { // a forked bolt: zigzag prongs of pale horn, lit with lightning down their cores (T2+); a third prong at T3
        const PR = [[-0.44, 13], [0.46, 11]].concat(T >= 3 ? [[0, 8]] : []);
        for (const [th, L] of PR) { const c1 = Math.cos(th), s1 = Math.sin(th), j = th < 0 ? -1 : 1, at = ([d, e]) => [-1 + c1 * d - s1 * e, s1 * d + c1 * e];
          const cl = [[0, 0], [L * 0.46, -j * L * 0.13], [L * 0.4, j * L * 0.11], [L, 0]].map(at), hw = [1.9, 1.45, 1.3, 0];
          vol(g, PL(strand(cl, hw)), tones(horn), 0.4, olOf(pal.body));
          if (T >= 2) { for (let i = 0; i < cl.length - 1; i++) line(...cl[i], ...cl[i + 1], 0.35, pal.glow); dot(...cl[3], '#ffffff'); } }
        if (T >= 2) { line(3, -2.6, 5.2, 0.4, 0.3, SH(pal.glow, 0.3)); line(5.2, 0.4, 3.8, 2.8, 0.3, SH(pal.glow, 0.3)); } // a spark arcing between the prongs
      } else if (color === 'black') { // a spiked mace of black bone: a knob studded with horn spikes, dripping acid
        const c0 = [3.4, 0], rK = 3.3 + T * 0.35, n = [5, 6, 8][T - 1];
        for (let i = 0; i < n; i++) { const t = -2.2 + 4.4 * i / (n - 1), ca = Math.cos(t), sa = Math.sin(t), L = rK + 2.6 + T * 0.5 + (i % 2 ? -0.6 : 0.3), pa = -sa, pb = ca;
          vol(g, PL([[c0[0] + ca * (rK - 0.6) + pa * 1.3, c0[1] + sa * (rK - 0.6) + pb * 1.3], [c0[0] + ca * L, c0[1] + sa * L], [c0[0] + ca * (rK - 0.6) - pa * 1.3, c0[1] + sa * (rK - 0.6) - pb * 1.3]]), tones(horn), 0.3, olOf(horn)); }
        const kn = []; for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2; kn.push([c0[0] + Math.cos(t) * rK, c0[1] + Math.sin(t) * rK * 0.9]); }
        vol(g, PL(kn), tones(SH(pal.horn, -0.55)), 0.7, olOf(pal.body));
        line(c0[0] - rK * 0.9, -rK * 0.5, c0[0] - rK * 0.9, rK * 0.5, 0.6, SH(body, -0.2)); // the collar where the tail grows into it
        dot(c0[0] - 0.8, -rK * 0.45, SH(pal.horn, 0.1));
        if (T >= 2) { const q = Q(c0[0] + 0.6, 0), r0 = rK * 0.85 * s; P.l(q[0], q[1] + r0, q[0], q[1] + r0 + 2 * s, lw(0.6), pal.glow); P.e(q[0], q[1] + r0 + 2.6 * s, 0.7 * s, 0.95 * s, pal.glow); } // acid dripping off it
        if (T >= 3) { dot(c0[0] + 1, 1, pal.glow); dot(c0[0] - 1, -1.4, pal.glow); dot(c0[0] + 2, -0.6, SH(pal.glow, 0.3)); }
      } else if (color === 'drake') { // a thagomizer: pairs of long bony spikes splayed up and back off the last stretch, then a blunt bone cap
        const m = T; // pairs, well apart along the tail: one splayed up and back, its partner (on the far side) laid further back
        for (let i = 0; i < m; i++) { const j = Math.round(N * (m === 1 ? 0.86 : 0.64 + 0.26 * i / (m - 1))), p = pts[j], [tx, ty, nx, ny] = back(j), r = (9 - 7.4 * j / N) * chub * 0.75, L = (7.5 + T * 0.8 - i * 0.5) * s;
          for (const [th, col] of [[1.02, SH(horn, -0.38)], [0.5, horn]]) { const bx2 = p[0] + nx * r * 0.7, by2 = p[1] + ny * r * 0.7, dx = nx * Math.cos(th) - tx * Math.sin(th), dy = ny * Math.cos(th) - ty * Math.sin(th), wb = 1.25 * s;
            vol(g, poly([[bx2 + tx * wb, by2 + ty * wb], [bx2 + dx * L, by2 + dy * L], [bx2 - tx * wb, by2 - ty * wb]]), tones(col), 0.3, olOf(pal.body));
            if (th < 1) P.l(bx2 + tx * wb * 0.3, by2 + ty * wb * 0.3, bx2 + dx * L * 0.75, by2 + dy * L * 0.75, lw(0.35), SH(horn, 0.25)); } } // (the near one lit along its edge)
        vol(g, PL([[-1.2, -2.2], [2.6, -1.6], [3.8, 0], [2.6, 1.6], [-1.2, 2.2]]), tones(hornD), 0.3, olOf(pal.body));
      }
    }
    // ---- legs ----
    // each leg is one tapering limb, haunch or shoulder to toes ([x, y, r]), melted into the body down to melt[0] along it and on its
    // own past melt[1]; paws(): its claws, painted after
    function legOf(x, y, phase, front, raking) {
      const len = (front ? 22 : 24) * (T === 1 ? 0.82 : 1);
      if (flying) return front ? { pts: [[x - 1, y - 5, 6.2], [x + 0.6, y + 2, 5.8], [x + 5, y + 9, 4.2], [x + 9, y + 14, 2.8]], melt: [7, 15], claws: 'hang' } // tucked under the belly, claws dangling
        : { pts: [[x - 1, y - 3, 8], [x + 1.6, y + 3, 7.4], [x - 0.4, y + 9, 4.9], [x + 1.8, y + 12, 3.7], [x + 4.4, y + 15, 2.7]], melt: [7, 15], claws: 'hang' };
      const q = T === 1 ? 0.8 : 1, q2 = T === 1 ? 0.45 : 1; // (a wyrmling's arm is shorter, its chin nearer)
      if (raking) return pose.atk === 1 ? { pts: [[x - 1, y + 1, 6.6], [x + 5.5 * q, y + 1.6, 6], [x + 12 * q, y - 0.4, 4.9], [x + 18.4 * q, y - 7 * q2, 4.1], [x + 24.4 * q, y - 13.4 * q2, 3.5], [x + 30 * q, y - 16.4 * q2, 3]], melt: [6, 12], claws: 'rake' } // raised high with the claws forward, then swept down and out
        : { pts: [[x - 1, y + 1, 6.6], [x + 5, y + 2.6, 5.9], [x + 12, y + 6.6, 4.9], [x + 19, y + 14, 4], [x + 26, y + 20.4, 3.1]], melt: [6, 12], claws: 'rake' };
      const fx = x + phase * 8 + (front ? 3 : 2);
      if (front) { const el = [x - 3 + phase * 3, y + len * 0.5], wr = [fx - 1.5, gy - 6]; // shoulder, upper arm, forearm down to a thick wrist
        return { pts: [[x + 1.4, y - 6, 6.4], [x + 0.4, y + 1, 6.5], [(x + el[0]) / 2 + 0.4, y + len * 0.3, 5.7], [el[0] + 0.4, el[1], 4.7], [(el[0] + wr[0]) / 2 + 0.8, (el[1] + wr[1]) / 2, 4], [wr[0], wr[1], 3.4], [fx + 0.6, gy - 3.6, 2.9], [fx + 4.2, gy - 2.3, 2.2], [fx + 7.2, gy - 1.5, 1.5]], melt: [10, 19], claws: 'foot', fx }; }
      const kn = [x + 7 + phase * 3, y + len * 0.42], hk = [x - 3 + phase * 5, y + len * 0.8]; // a big haunch, the shin to a hock that bends back, then the long metatarsal down to the foot
      return { pts: [[x - 1.4, y - 5, 8.2], [x + 1.2, y + 2, 8.3], [kn[0] - 0.8, kn[1] - 1, 5.7], [(kn[0] + hk[0]) / 2 + 0.8, (kn[1] + hk[1]) / 2, 4.5], [hk[0] + 0.5, hk[1], 3.7], [(hk[0] + fx) / 2 - 0.4, (hk[1] + gy - 2) / 2, 3.1], [fx - 0.6, gy - 3.7, 2.9], [fx + 3.4, gy - 2.3, 2.3], [fx + 6.6, gy - 1.5, 1.5]], melt: [10, 21], claws: 'foot', fx };
    }
    function paws(l, far) { const cl = far ? SH(pal.claw, -0.3) : pal.claw, ct = tones(cl), px = 1 / k, toe = far ? SH(farC, -0.4) : SH(body, -0.42), N = l.pts.length - 1;
      if (l.claws === 'hang') { const [x, y] = l.pts[N]; for (let i = 0; i < 3; i++) vol(g, poly([[x - 1 + i * 1.7, y], [x + 1.6 + i * 1.9, y + 4.6], [x + 0.6 + i * 1.7, y + 0.6]]), ct, 0.3); return; }
      if (l.claws === 'rake') { const [x, y] = l.pts[N], [qx, qy] = l.pts[N - 1], d = Math.atan2(y - qy, x - qx), up = pose.atk === 1;
        for (let i = -1; i <= 1; i++) { const a2 = d + i * 0.55; vol(g, poly([[x + Math.cos(a2 - 0.7) * 2, y + Math.sin(a2 - 0.7) * 2], [x + Math.cos(a2 - 0.2) * (8.4 + px), y + Math.sin(a2 - 0.2) * (8.4 + px)], [x + Math.cos(a2 + 0.7) * 2, y + Math.sin(a2 + 0.7) * 2]]), ct, 0.3); }
        if (!up) for (let i = 0; i < 3; i++) P.l(x + 8 + i * 2, y - 8 + i * 4, x + 14 + i * 2, y - 3 + i * 4, 0.8, 'rgba(255,255,255,0.55)'); // the rake's swish
        return; }
      const fx = l.fx; // a splayed foot: toes parted by a crease, hooked claws, and a dewclaw behind
      
      if (px < 1.7) P.p([[fx - 3.2, gy - 2.8], [fx - 5.8, gy - 0.4], [fx - 2.4, gy - 1]], SH(cl, -0.2));
      const m = CPR.getTransform.call(g), X = (x, y) => Math.round(m.a * x + m.c * y + m.e), Y = (x, y) => Math.round(m.b * x + m.d * y + m.f), st = Math.max(2, Math.round(2.6 * k)), cw = Math.max(1, Math.round(1.7 * k)), x0 = X(fx + 7.4, gy) - st * 2, yb = Y(fx + 6, gy - 0.4);
      g.save(); CPR.setTransform.call(g, 1, 0, 0, 1, 0, 0); // (set pixel by pixel: at this size a claw is two or three of them, and they must stay apart)
      for (let i = 0; i < 3; i++) { const x = x0 + i * st; g.fillStyle = toe; g.fillRect(x - 1, yb - cw - (i < 2 ? 1 : 0), 1, cw + 1); g.fillStyle = ct[2]; g.fillRect(x, yb - 1, cw, 1); if (cw > 1) { g.fillStyle = ct[3]; g.fillRect(x, yb - 2, cw - 1, 1); g.fillStyle = ct[1]; g.fillRect(x + 1, yb, cw, 1); } else { g.fillStyle = ct[1]; g.fillRect(x, yb, 1, 1); } }
      g.restore();
    }
    const farC = mixC(SH(body, -0.3), '#1a0c2c', 0.12);
    // ---- head (facing right) ----
    function drawHead(hx, hy, s) {
      g.save(); g.translate(hx, hy); g.scale(s, s); g.rotate(open ? -0.12 * open : 0);
      const jawDrop = open * 9, hT = tones(body);
      if (color === 'wyvern') { skullEyes(g, [9.4, -3.3, 4.2], [11.4, -5, 3], pal.eye, SH(body, -0.2), T >= 3 ? 2 : 1); A.part(g, 'head'); drawCobraHead(g, P, { pal, T, open, jawDrop, hood: o.hood }); g.restore(); return; } // wyverns: a cobra's head (drawCobraHead)
      skullEyes(g, [9.6, -4.1, 5.5], [11, -5.4, 4.4], pal.eye, SH(body, -0.2), T >= 3 ? 2 : 1); // (before the skull: a mark painted over it would take the skull's colour)
      // horns behind the skull
      A.part(g, 'horn', { z: 0.4 });
      const hc = pal.horn, hw = [1.5, 2.2, 2.8][T - 1];
      const horn = (pts) => { vol(g, poly(pts), tones(hc), 0.7); };
      if (color === 'red') { // regal horns: swept straight back along the skull, the tips curling up
        hornP(g, P, [[-4, -6], [-13, -9], [-21 - T * 2, -8 - T], [-26 - T * 3, -12 - T * 2], [-27 - T * 3, -17 - T * 2]], hw, hc);
        if (T >= 2) hornP(g, P, [[-3, -1], [-11, -2], [-17 - T * 2, -1], [-21 - T * 2, -5]], hw * 0.65, hc); }
      // ram horns (black): up and back from the crown, curling down behind the jaw and then FORWARD along the cheek, tip showing.
      // The curl sits on the side of the head, so its lower, forward-reaching part is drawn again over the skull below
      const ramQ = 1 + (T - 1) * 0.14, ram = [[-1, -7], [-7, -12.5], [-14, -12], [-17.5, -6], [-16, 0], [-11.5, 3.2], [-6, 3.6], [-2, 2], [0.8, -0.6]].map(([x, y]) => [-1 + (x + 1) * ramQ, -7 + (y + 7) * ramQ]);
      if (color === 'black') hornP(g, P, ram, hw * 1.3, hc, true, 0, 0.6);
      // the green's horns are gone: its spinal fin carries on up over the back of the skull (behind it, so it grows out of the head)
      const crest = (f) => { const out = []; for (let i = 0; i <= 6; i++) { const a = Math.PI * (0.98 + 0.44 * i / 6); out.push([9 * f * Math.cos(a), -1 + 7.5 * f * Math.sin(a)]); } return out; };
      if (color === 'green') fin(crest(0.86), (q) => (2.4 + T * 1.5) * (0.75 + 0.25 * Math.sin(Math.PI * q)), SH(pal.memL, 0.32));
      if (color === 'white') iceRidge(crest(0.86), (q) => (3 + T * 1.2) * (0.7 + 0.3 * Math.sin(Math.PI * q)));
      if (!DPAL[color]) { hornC(g, P, [-4, -6], [-12, -9], [-17 - T * 2, -6 - T], hw * 0.8, hc); if (T >= 2) hornC(g, P, [-3, -2], [-9, -2], [-13 - T, 1], hw * 0.6, hc); }
      A.part(g, 'head');
      // the white dragon has no horns: a smooth, sleek skull with a slightly hooked, beak-like snout
      const hp = 1 / (k * s), oc = olOf(body), jd = jawDrop, cl = pal.claw;
      const hdT = [hT[0], hT[1], hT[2], mixC(hT[2], hT[3], 0.6)];
      // lower jaw: a strong hinge at the back tapering to the chin, lower fangs along its top edge
      // (the back of the skull and the hinge of the jaw are one with the neck: the body's own hide, painted first. From behind the
      // eye on, the face goes over it, with no contour where the two meet)
      const face = (fn) => { g.save(); g.beginPath(); poly([[1.6, -60], [1.6, -7], [4.2, -3], [4.6, 2], [6.4, 6], [6.4, 60], [160, 60], [160, -60]])(g); g.clip(); fn(); g.restore(); };
      const line = (path) => { g.save(); g.globalCompositeOperation = 'source-atop'; g.beginPath(); path(g); g.lineWidth = 2.2 * hp; g.lineJoin = 'round'; g.strokeStyle = oc; g.stroke(); g.restore(); }; // (its contour, only over what is already painted)
      stampSkull();
      const jaw = poly([[-7, 1], [6, 3.4], [22.5, 4.2 + jd * 0.6], [24.6, 5.4 + jd * 0.75], [22.6, 8.2 + jd * 0.95], [9, 9.2 + jd * 0.55], [-2.5, 9.4], [-6.5, 6.5]]);
      face(() => { line(jaw); vol(g, jaw, tones(SH(body, -0.06)), 0.8); });
      if (open > 0.3) { // mouth interior, tongue, glow of the breath
        P.p([[4, 4], [22, 4], [20, 6 + jd * 0.9], [7, 5.6 + jd * 0.42]], '#5a1018');
        P.p([[6.4, 5 + jd * 0.36], [16, 5 + jd * 0.6], [12, 6.8 + jd * 0.7]], '#c8404a');
        if (open >= 1) P.e(18, 5 + jd * 0.5, 3, 2, pal.glow);
      }
      for (let i = 0; i < 5; i++) { const x = 7 + i * 3.4, y = 4 + jd * (0.25 + i * 0.075); vol(g, poly([[x - 0.9, y + 0.8], [x + 0.2, y - (i === 4 ? 2.6 : 1.7)], [x + 0.9, y + 0.8]]), tones(cl), 0.3); } // lower teeth
      // the jaw's underside plates
      g.save(); g.beginPath(); jaw(g); g.clip(); g.lineWidth = hp; for (let i = 1; i < 6; i++) { const x = -3 + i * 4; g.strokeStyle = DK_A(0.5); g.beginPath(); g.moveTo(x, 7.6 + jd * 0.5); g.lineTo(x + 1.2, 10 + jd * 0.6); g.stroke(); } g.restore();
      // skull + snout: a domed cranium, a brow over the eye, the snout sloping down to a raised nostril, a scalloped upper lip
      const snout = poly(color === 'white' ? [[1, -7.4], [12, -6.2], [22, -4.2], [26, -1.8], [27.6, 1.2], [25.6, 4.4], [24, 3], [18, 3.3], [12, 3.7], [6, 3.6], [0, 4.4]] // the upper jaw hooks down over the lower one, like a beak
        : color === 'black' ? [[1, -7.4], [12, -6.6], [23, -4.4], [26, -1.4], [24.6, 2.6], [18, 3.2], [12, 3.6], [6, 3.5], [0, 4.2]]
        : [[1, -7.4], [11, -6.6], [15, -5.2], [21, -3.9], [24, -3.7], [26.4, -1.7], [26.8, 0.7], [25.2, 2.7], [19, 3.1], [12, 3.7], [6, 3.4], [0, 4.4]]); // the snout dips past the brow and tapers to a raised nose
      const skull = (gg) => { gg.ellipse(0, -1, 9.4, 7.6, 0, 0, Math.PI * 2); gg.moveTo(1, -7.4); snout(gg); };
      face(() => { line(skull); vol(g, skull, hdT, 1); bumps(g, skull, -9, -9, 25, 4, Math.max(3, 5 * hp), hp, hp > 1.2 ? 0.1 : 0.16, 0.12); });
      g.save(); g.beginPath(); skull(g); g.clip(); g.lineWidth = hp; g.lineCap = 'round';
      g.strokeStyle = DK_A(0.6); g.beginPath(); g.moveTo(3, -0.4); g.quadraticCurveTo(9, -0.6, 14, -2.4); g.stroke(); // the cheekbone's shadow below the eye
      g.strokeStyle = LT_A(0.35); g.beginPath(); g.moveTo(10, -6.2); g.lineTo(22, -3.9); g.stroke(); // the lit bridge of the snout
      g.restore();
      // brow: an overhanging ridge, lit on top, shadowing the eye socket
      { const bm = tones(SH(body, 0.06)); vol(g, poly([[1.5, -8], [6, -8.4], [12.4, -6.6], [11.6, -4.9], [5, -5.6]]), [bm[1], bm[2], bm[2], bm[3]], 0.5); P.p([[3.2, -7], [6, -6.7], [12.8, -4.9], [12.4, -3.9], [6, -5.2], [3, -5.6]], mixC(oc, SH(body, -0.5), 0.35)); P.l(3.6, -7.4, 11.8, -6, hp, SH(body, 0.2)); }
      // upper teeth hanging below the lip, the front fang longest
      for (let i = 0; i < (color === 'white' ? 3 : 5); i++) { const x = 6.2 + i * 3.5, ln = i === 4 ? 3 : i % 2 ? 1.8 : 2.4; vol(g, poly([[x - 0.9, 3.2], [x + 0.9, 3.2], [x + 0.25, 3.4 + ln]]), tones(cl), 0.3); }
      if (open <= 0.3) P.l(4.6, 4.5, 22, 4.4, hp, olOf(body)); // the closed mouth's line
      if (color === 'black') { // a skeletal head in its own dark scales: a jutting brow ridge and snout plate, a deep sunken socket,
        // a sharp cheekbone over a gaunt hollow, a hollow nasal notch, bared lower teeth. The SHAPE of a skull, not the colour of bone
        const ridge = SH(body, 0.32), hollow = SH(body, -0.55);
        P.p([[-6, -8], [4, -8.5], [12, -6.5], [11, -4.8], [1, -6.2], [-5, -5.6]], ridge);
        P.p([[12, -5.6], [23, -3.4], [24.5, -1.6], [22, -2.2], [12, -4.2]], ridge); // (no pale highlight lines across the face)
        P.p([[15.5, -3.6], [19, -2.6], [17, -1.4]], hollow); // the hollow down the snout, like a skull's nasal cavity
        P.e(7.2, -3.4, 4, 3, SH(body, -0.62));
        P.p([[-3, -0.6], [10, -0.8], [16, 0.8], [9, 1.2], [-2, 1.2]], hollow); // the gaunt hollow under the cheekbone
        P.p([[-3, 1], [10, 0.8], [16, 2.2], [9, 2.4], [-2, 2.6]], SH(body, 0.07)); // the cheekbone: shaped, not striped (no pale line across the face)
        for (let i = 0; i < 4; i++) P.p([[8 + i * 3.6, 7.5 + jd], [9 + i * 3.6, 4.6 + jd * 0.8], [10 + i * 3.6, 7.5 + jd]], cl);
        for (let i = 0; i < 6; i++) P.px(-4 + i * 3.4, -3 + (i % 2) * 2.6, '#5cff3a'); // green flecks in the scales
        hornP(g, P, ram, hw * 1.3, hc, true, 5, 0.6); // the near side of the ram curl, sweeping forward along the cheek
      }
      // nostril: a dark slit under a raised, lit rim
      P.e(23.2, -1.6, 1.5, 0.8, SH(body, -0.6)); P.l(21.8, -2.8, 24.6, -2.9, hp, mixC(hT[3], '#ffffff', 0.15));
      if (color === 'blue') { // small ear-like fins on the side of the head (where the old rear horns were): a fan of spines webbed in blue
        const e = 0.82 + (T - 1) * 0.08, b0 = [-2, -5], b1 = [-3.8, 0], sp = [[-10 * e, -9.5 * e], [-12 * e, -4.6 * e], [-9 * e, -0.6 * e]].map(([x, y]) => [x - 1.5, y - 0.8]);
        const mid = (a, b, f) => [a[0] + (b[0] - a[0]) * 0.5 + f, a[1] + (b[1] - a[1]) * 0.5 + f * 0.6];
        vol(g, poly([b0, sp[0], mid(sp[0], sp[1], 1.6), sp[1], mid(sp[1], sp[2], 1.4), sp[2], b1]), tones(SH(body, 0.1)), 0.7, oc);
        for (const [i, t] of sp.entries()) { const bb = [b0[0] + (b1[0] - b0[0]) * (i / 2), b0[1] + (b1[1] - b0[1]) * (i / 2)]; P.l(bb[0], bb[1], t[0], t[1], hp * 1.2, SH(body, -0.35)); P.px(t[0], t[1], SH(body, 0.65)); }
      }
      // eye: a sunken socket, a glowing iris with a slit pupil, a hot glint
      const ex = 7, ey = -3.6;
      P.e(ex, ey + 0.2, 3.2, 2.3, mixC(SH(body, -0.62), '#10060f', 0.3)); P.e(ex + 0.3, ey, 2.3, 1.55, SH(pal.eye, -0.25)); P.e(ex + 0.6, ey - 0.3, 1.6, 1.05, pal.eye);
      P.r(ex + 0.15, ey - 1.4, Math.max(0.8, hp), 2.8, '#140808'); P.px(ex + 1.4, ey - 1.1, '#ffffff');
      // jaw frills / spikes per colour
      if (color === 'green') for (let i = 3 + T - 1; i >= 0; i--) { const x = -5.5 + i * 3.1, y = 7.8 + jd * (0.3 + i * 0.05), L2 = 4 + T * 0.8 + (i < 2 ? 1 : 0); vol(g, poly([[x - 1.2, y - 0.4], [x - 2.6 - L2 * 0.45, y + L2], [x + 1.1, y + 0.2]]), tones(SH(body, 0.12)), 0.3, oc); } // a frill of spines swept back under the jaw
      if (color === 'blue') { // a thick, jagged rhino horn on the nose
        const hh = 8 + T * 3, Y = (f) => -5 - hh * f, hcol = SH(pal.horn, -0.14);
        vol(g, poly([[13, -4.6], [17.5, Y(0.18)], [16.6, Y(0.27)], [19.6, Y(0.44)], [18.7, Y(0.54)], [21.1, Y(0.7)], [20.2, Y(0.8)], [22.2, Y(1)], // jagged back edge up to the tip
          [24.2, Y(0.66)], [25, Y(0.32)], [24.2, -3]]), tones(hcol), 0.8, olOf(hcol)); // smooth curved front edge
        P.l(23.4, Y(0.3), 22.6, Y(0.9), 0.7, SH(hcol, 0.4)); P.l(16, -5, 22, -4, 0.6, SH(hcol, -0.35)); // a highlight up the front, a shadow at the base
        for (let i = 0; i < 4; i++) P.l(16 + i * 1.6, Y(0.1 + i * 0.2), 19.6 + i * 1.4, Y(0.12 + i * 0.2), hp, SH(hcol, -0.3)); // growth ridges
        for (let i = 0; i < 3; i++) vol(g, poly([[-6, 2 + i * 3], [-11 - T, 3 + i * 3], [-6, 4 + i * 3]]), tones(SH(body, 0.15)), 0.3, oc); }
      if (color === 'black') { P.p([[20, 8 + jawDrop], [21, 12 + jawDrop + T], [22, 8 + jawDrop]], pal.glow); } // acid drool
      if (color === 'red' && T >= 2) for (let i = 0; i < 3; i++) P.p([[-7, -2 + i * 3], [-12 - T, -1 + i * 3], [-7, i * 3]], SH(pal.horn, -0.1));
      g.restore();
    }

    // ---------- compose: far wing, tail, far legs, body, neck, head, near legs, near wing ----------
    g.save(); g.translate(bx, by); g.rotate(tilt); g.translate(-bx, -by);
    if (hasWings) drawWing(-1);
    // ---- the body, one mass from the tip of the tail to the back of the skull (flesh(), above) ----
    const nx0 = bx + 20, ny0 = by - 6, hx = bx + 20 + 30 * neckL, hy = by - 6 - 34 * neckL + (open ? 3 : 0) + (flying ? 2 : 0), hs = head * 1.05;
    const neck = curve([nx0, ny0], o.neckCtl ? [nx0 + o.neckCtl[0] * neckL, ny0 + o.neckCtl[1] * neckL] : [nx0 + 18 * neckL, ny0 - 4], [hx - 4, hy + 4], 9); // (o.neckCtl: wyverns arch theirs like a raised cobra)
    const TK = []; for (let i = TN; i >= 0; i -= 2) TK.push([tailPts[i][0], tailPts[i][1], (9 - 7.4 * i / TN) * chub]); // tail
    const iHip = TK.length; TK.push([bx - 15, by - 1, bodyRY * 0.7], [bx - 8, by - 1.7, bodyRY * 0.77], [bx + 1, by - 1.3, bodyRY * 0.93], [bx + 9, by - 0.8, bodyRY * 1.07], [bx + 15, by - 1.9, bodyRY * 1.02]); // loins, waist, a deep chest
    const iNeck = TK.length; for (let i = 1; i <= 9; i++) TK.push([neck[i][0], neck[i][1], (9.5 * chub + (6.2 - 9.5 * chub) * i / 9) * (i < 4 ? 1 + 0.07 * (4 - i) : 1)]); // neck
    const F = flesh(g, used, k), trunk = F.tube('trunk', TK, { n: 3 }), sAt = (i) => trunk.at[i * 3], sHip = sAt(iHip), sNeck = sAt(iNeck), sEnd = trunk.L;
    const hdA = open ? -0.12 * open : 0, hdP = (x, y, r) => [hx + (x * Math.cos(hdA) - y * Math.sin(hdA)) * hs, hy + (x * Math.sin(hdA) + y * Math.cos(hdA)) * hs, r * hs];
    const cobra = color === 'wyvern', jd0 = open * 9, skull = cobra ? null : F.tube('skull', [hdP(-3.4, 0.2, 6.4), hdP(0.4, -0.9, 7.5), hdP(6, -1.4, 5.7)], { k: 4 }), hinge = cobra ? null : F.tube('hinge', [hdP(-3.4, 4.2, 4.6), hdP(1.2, 4.9 + jd0 * 0.18, 4.3), hdP(6.4, 5.7 + jd0 * 0.42, 3.4)], { k: 4 });
    const LN = [legOf(bx - 13, by + 8, sw, false)]; if (frontLegs) LN.push(legOf(bx + 18, by + 8, -sw, true, av === 'claw'));
    for (const l of LN) l.f = F.tube('leg', l.pts, { z: 2.4, melt: l.melt, k: 4 });
    let wingRoot = null; if (hasWings) { const wp = wingPts(1), q = (f) => [wp.s[0] + (wp.e[0] - wp.s[0]) * f, wp.s[1] + (wp.e[1] - wp.s[1]) * f]; // the near wing grows out of a shoulder of its own
      wingRoot = F.tube('wing', [[wp.s[0] - 1, wp.s[1] + 7, flying ? 4.4 : 5.6], [...q(0), flying ? 3.5 : 4.3], [...q(0.35), 2.9], [...q(0.75), 2.5], [...q(1), 2.1]], { z: -1.2, flat: 0.8, kh: 0.8, melt: [9, 18], k: 4 }); }
    F.build();
    const px = 1 / k, vb = (s) => (s < sHip ? 0.2 + 0.2 * sstep(sHip - 26, sHip, s) : s < sNeck ? 0.4 + 0.06 * sstep(sHip, sHip + 14, s) - 0.02 : 0.44 - 0.22 * sstep(sNeck, sNeck + 16, s));
    F.light({ col: body, belly, vb, seam: 5.6, rings: (s) => 0.9 * (1 - sstep(sHip - 34, sHip - 8, s)), tex: px > 1.9 ? 0.45 : px > 1.2 ? 0.7 : 1.3, keep: px > 1.2 ? 11 : 14, at: [bx, by] }); // (the tail's rings fade out as it swells into the hips)
    // glowing veins (T2+), like the reference's lightning-veined dragon: branching lines of the dragon's element over the hide, each
    // with a dim halo and a hot core, running on over every join
    { const lines = [], vein = (box, seed, n) => { const R = RNG(seed), walk = (x, y, a, len, depth) => { const pl = [[x, y]]; for (let st = 0; st < len; st++) { x += Math.cos(a) * px * 1.6; y += Math.sin(a) * px * 1.6; a += (R() - 0.5) * (T === 3 ? 1.2 : 1.7); pl.push([x, y]); if (depth < 1 && R() < 0.14) walk(x, y, a + (R() < 0.5 ? 1 : -1) * 0.9, len * 0.5, depth + 1); } lines.push(pl); };
        for (let i = 0; i < n; i++) walk(box[0] + R() * (box[2] - box[0]), box[1] + R() * (box[3] - box[1]), R() * 6.28, T === 3 ? 6 + R() * 7 : 4 + R() * 5, 0); };
      if (veinsOn) { const t3 = T === 3; vein([bx - 4, by - 9, bx + 26, by + 6], 78 + T, t3 ? (px > 1 ? 2 : 4) : 2); vein([bx - 20, by - 4, bx - 4, by + 18], 53 + T, t3 ? (px > 1 ? 2 : 3) : 1); vein([nx0, hy + 8, hx - 2, by], 91 + T, t3 ? 4 : 2); vein([bx - 56, by + 2, bx - 22, by + 14], 33 + T, t3 ? (px > 1 ? 2 : 4) : 2);
        const halo = mixC(SH(pal.glow, -0.45), body, 0.35), core = mixC(pal.glow, '#ffffff', 0.55); for (const l of lines) F.line(l, halo, true); for (const l of lines) F.line(l, pal.glow); for (const l of lines) for (let i = 2; i < l.length; i += 4) F.line([l[i], l[i]], core); }
      if (T >= 3 && o.scars !== false) { const R = RNG(5 + color.length), sc = mixC(body, '#ffebdc', 0.55); for (let i = 0; i < 4; i++) { let x = bx - 16 + R() * 34, y = by - 6 + R() * 14; const l = []; for (let st = 0; st < 6; st++) { l.push([x, y]); x += px; y += R() < 0.5 ? px : 0; } F.line(l, sc); } } } // pale battle scars
    // which part of the body a pixel is: by how far along the trunk it lies (parts overlap a little, so each is round to its own end)
    const along = (a, b) => (i) => { if (F.D[i] >= 0) return false; const j = F.idx(trunk, i); return j >= 0 && trunk.sd[j] < 4 * k && trunk.S[j] >= a && trunk.S[j] <= b && !(wingRoot && trunk.sd[j] > 1 && F.inside(wingRoot, i)); }; // (the wing's own root goes with the wing)
    const inLeg = (l) => (i) => F.inside(l.f, i), ringOf = (l, colr) => (i) => { const j = F.idx(l.f, i); return j >= 0 && l.f.sd[j] >= 0 && l.f.sd[j] < 1.2 && l.f.S[j] > l.melt[1] - 2 ? colr : false; };
    const c32 = (cc) => { const p = A.hex(cc); return (0xff000000 | (p[2] << 16) | (p[1] << 8) | p[0]) >>> 0; };
    const stampSkull = () => F.stamp((i) => { if (F.D[i] >= 0) return false; const a = F.idx(skull, i), b = F.idx(hinge, i); return (a >= 0 && skull.sd[a] < 1.5) || (b >= 0 && hinge.sd[b] < 1.5); }, 3);
    // the spine: over the hips, back and withers, up the top of the neck to the skull. Dorsal spikes (or the green's webbed fin) are
    // set on it, so they stay on the body in every pose: walking, flying, rearing, biting. Drawn before the hide: they grow out of it
    A.part(g, 'spine'); tailCrest();
    { const D3 = spline3(TK, 3), spine = []; let last = -9; for (let i = (iHip - 1) * 3; i < D3.length - 3; i++) { const s = trunk.at[i]; if (s - last < 2.8) continue; last = s; const a = D3[i - 1], b = D3[i + 1], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1, r = D3[i][2] - 1.8; spine.push([D3[i][0] + (ty / L) * r, D3[i][1] - (tx / L) * r]); }
      if (color === 'green') fin(spine, (q) => (3.6 + T * 2.2) * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, q * 1.15))), SH(pal.memL, 0.32));
      else if (color === 'white') iceRidge(spine, (q) => (3.2 + T * 2) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, q * 1.1))));
      else if (color === 'black') fin(spine, (q) => (3.2 + T * 2.4) * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, q * 1.1))), pal.memL); // a tattered dorsal sail
      else { const nSp = o.spikes || [4, 7, 10][T - 1];
        for (let i = 0; i < nSp; i++) {
          const t = nSp > 1 ? i / (nSp - 1) : 0.5, j = Math.max(1, Math.min(spine.length - 2, Math.round(t * (spine.length - 1)))), p = spine[j], a = spine[j - 1], b = spine[j + 1];
          const tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1, ux = tx / L, uy = ty / L, nx = uy, ny = -ux, len = (4.2 + T * 1.7 + px * 0.9) * (1 - Math.abs(t - 0.4) * 0.6);
          vol(g, poly([[p[0] - ux * 2.4, p[1] - uy * 2.4], [p[0] + nx * len - ux * len * 0.3, p[1] + ny * len - uy * len * 0.3], [p[0] + ux * 2.4, p[1] + uy * 2.4]]), tones(SH(pal.horn, -0.12)), 0.5);
        } } }
    const LZ = { z: T === 3 ? 0.76 : 0.84, zs: 0.8 }; // (a lean trunk: the legs stand a little wider on it, so they stay apart from the front)
    A.part(g, 'legF', { z: -LZ.z, zs: LZ.zs });
    { const LF = [legOf(bx - 16, by + 6, -sw, false)]; if (frontLegs) LF.push(legOf(bx + 15, by + 6, sw, true)); const FF = flesh(g, used, k); for (const l of LF) l.f = FF.tube('leg', l.pts); FF.build().light({ col: farC, tex: px > 1.2 ? 0.4 : 0.8, at: [bx, by] }); FF.stamp((i) => FF.D[i] < 0); for (const l of LF) paws(l, true); }
    A.part(g, 'tail'); F.stamp(along(-1, sHip + 7)); tailEnd(tailPts, tailBack);
    A.part(g, 'body', { zs: 0.76 }); F.stamp(along(sHip - 6, sNeck + 6), 1);
    A.part(g, 'neck'); F.stamp(along(sNeck - 3, sEnd + 1), 2);
    drawHead(hx, hy, hs);
    A.part(g, 'legN', LZ); for (const l of LN) { F.stamp(ringOf(l, c32(olOf(body))), 0, 'source-atop'); F.stamp(inLeg(l), 3); paws(l, false); } // (a dark line only where a leg passes in front of something it isn't part of)
    if (o.extra) { A.part(g, 'saddle'); o.extra(g, P, { bx, by, hx, hy, bodyRX, bodyRY, flying, sw, T, head, open }); }
    if (hasWings) { drawWing(1); if (wingRoot) F.stamp((i) => { const j = F.idx(wingRoot, i); return j >= 0 && wingRoot.sd[j] < 0 && wingRoot.S[j] > 4 && wingRoot.S[j] < 7 + wingRoot.L * 0.45; }, 1); }
    g.restore();
    g.setTransform(1, 0, 0, 1, 0, 0);
    A.part(g, null); dfinish(c, used);
    if (o.postFinish) o.postFinish(c, k, OY);
    // face anchor for card close-ups (head centre in canvas px)
    const fxp = (hx + 8 * head) * k, fyp = (hy - 1 + OY) * k;
    return frame(c, bx * k, (gy + OY) * k, (gy - 14) * k, { x: fxp, y: fyp, r: 14 * head * k });
  }
  for (const col of Object.keys(DPAL)) {
    A.register('dragon_' + col, (pose, tier) => cached(`d|${col}|${tier}|${pose.walk || 0}|${pose.atk || 0}|${pose.wing || 0}|${pose.atkVar || ''}`, () => drawDragon(col, pose, tier, { shrink: G.artScale('dragon_' + col, tier) })), { fly: true, atkVars: ['claw'] });
  }
  // alias: packs, icons and old references keep working (adult red dragon art)
  G.Turn.set(['dragon', ...Object.keys(DPAL).map((c) => 'dragon_' + c)], { max: 82 }); // (every layer marked: seen well from all round)
  A.register('dragon', (pose) => cached(`d|red|3|${pose.walk || 0}|${pose.atk || 0}|${pose.wing || 0}`, () => drawDragon('red', pose, 3, { shrink: G.artScale('dragon_red', 3) })), { fly: true });

  // ---------------------------------------------------------------------------------------------
  // WYVERN (epic): two legs, wings for arms, long poison-barbed tail
  // ---------------------------------------------------------------------------------------------
  const WPAL = { body: '#6e6a3a', belly: '#cbbd84', mem: '#4e3e24', memL: '#7a6234', horn: '#d8cca0', eye: '#ffb02a', glow: '#b6ff3a', claw: '#e6dcc0', bone: '#8a7a4a' };
  // the wyvern's head is a cobra's (drawn in drawHead's space: facing right, origin at the back of the skull). A ribbed hood
  // flares behind a sleek, flat-topped snake skull; a heavy brow shades a slit eye; long fangs show even with the mouth shut,
  // and a forked tongue flicks out when it strikes. No horns. The hood spreads wider as it bites.
  function drawCobraHead(g, P, q) {
    const { pal, T, open, jawDrop } = q, body = pal.body, belly = pal.belly, hT = tones(body), mem = SH(pal.memL, -0.04);
    const m0 = g.getTransform(), px = 1 / (Math.hypot(m0.a, m0.b) || 1); // one canvas pixel in head units: nothing thinner (it turns to noise)
    const olc = (c) => SH(c, -0.7), L = (x1, y1, x2, y2, w, c) => P.l(x1, y1, x2, y2, Math.max(w, px), c);
    // ---- hood: a cobra's, spread from the neck: widest up behind the crown, narrowing down into the throat. Ribs fan from
    // low on the neck up and back to a pale, translucent rim; the skin is darkest at the root, in the skull's shadow
    const F = [0.94, 0.99, 1.05][T - 1] * (1 + 0.26 * open) * (q.hood || 1), H = [-2.5, 5], E = [-8.6, 0.4], B = [-4.2, 10.4];
    const hp = ([x, y]) => [H[0] + (x - H[0]) * F, H[1] + (y - H[1]) * F];
    const nR = 4 + T, rx = 9.6, ry = 13.2, tips = [], mids = [], bP = hp(B), cE = hp(E);
    for (let i = 0; i < nR; i++) { const a = (-66 - 166 * i / (nR - 1)) * Math.PI / 180; tips.push(hp([E[0] + Math.cos(a) * rx, E[1] + Math.sin(a) * ry])); }
    for (let i = 1; i < nR; i++) { const pv = tips[i - 1], t = tips[i], m = [(pv[0] + t[0]) / 2, (pv[1] + t[1]) / 2]; mids.push([m[0] + (cE[0] - m[0]) * 0.12, m[1] + (cE[1] - m[1]) * 0.12]); }
    const f0 = hp([1.4, -5.6]), fb = hp([-5.4, 15.2]), fl = hp([-1.8, 12]), fj = hp([0.8, 6.2]);
    const toward = (p, f) => [bP[0] + (p[0] - bP[0]) * f, bP[1] + (p[1] - bP[1]) * f];
    const rimPts = [f0, ...tips.flatMap((t, i) => (i ? [mids[i - 1], t] : [t])), fb], hood = poly([...rimPts, fl, fj]);
    const rim = q.rim || SH(belly, -0.22);
    g.save(); g.beginPath(); g.rect(-60, -60, 120, 62); g.clip(); g.beginPath(); hood(g); g.lineWidth = 2.2 * px; g.lineJoin = 'round'; g.strokeStyle = olc(mem); g.stroke(); g.restore(); // (its contour stops where it grows out of the neck)
    vol(g, hood, tones(mem), 1.0);
    g.save(); g.beginPath(); hood(g); g.clip();
    P.p([bP, ...rimPts.map((p) => toward(p, 0.55))], SH(mem, -0.4)); // the deep root of the hood
    g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = rim; g.lineWidth = 2.6 * px; g.beginPath(); rimPts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); // translucent rim
    g.strokeStyle = SH(mem, -0.25); g.lineWidth = px; g.beginPath(); rimPts.forEach((p, i) => { const [x, y] = toward(p, 0.9); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
    P.e(1.2, 0.2, 6.8, 7.4, SH(mem, -0.5)); // the skull's shadow on the hood
    if (T >= 2) { const sx = cE[0] - 1.4 * F, sy = cE[1] - 4.4 * F; P.e(sx, sy, 2.5 * F, 2 * F, rim); P.e(sx + 0.3, sy + 0.2, 1.3 * F, 1.05 * F, SH(pal.mem, -0.5)); } // the spectacle mark
    g.restore();
    // ribs: lit on the top of the hood, a shadow line beside each; old wyverns' ribs end in a small bony point
    tips.forEach((t, i) => {
      const b = toward(t, 0.3), e = toward(t, 0.93), top = i < nR * 0.55, dx = t[0] - b[0], dy = t[1] - b[1], Ln = Math.hypot(dx, dy) || 1, ux = dx / Ln, uy = dy / Ln;
      L(b[0] + px * 0.9, b[1] + px * 0.9, e[0] + px * 0.9, e[1] + px * 0.9, px, olc(mem));
      L(b[0], b[1], e[0], e[1], px * 1.1, SH(body, top ? 0.32 : 0.05));
      if (T >= 3 && top) P.p([[t[0] - uy * 0.9, t[1] + ux * 0.9], [t[0] + ux * 2, t[1] + uy * 2], [t[0] + uy * 0.9, t[1] - ux * 0.9]], SH(pal.horn, -0.05));
    });
    vol(g, poly([bP, fb, fl, fj, hp([-1, 1])]), tones(body), 0.6); // the neck skin the hood grows from
    // ---- lower jaw (behind the skull), the open mouth, a forked tongue on the strike
    vol(g, poly([[-3, 2.4], [17.6, 3 + jawDrop * 0.62], [16.4, 5.6 + jawDrop], [4, 6.6 + jawDrop * 0.25], [-2.5, 5.6]]), tones(SH(body, -0.12)), 0.7, olc(body));
    P.p([[3, 5.2 + jawDrop * 0.2], [16.2, 4.4 + jawDrop * 0.95], [16, 5.6 + jawDrop], [4, 6.6 + jawDrop * 0.25]], SH(belly, -0.12)); // pale chin scales
    if (open > 0.25) {
      P.p([[-1, 2.8], [18.4, 2.6], [16.4, 4.4 + jawDrop * 0.9], [0, 5.6]], '#4a0e16');
      P.p([[1, 3.6], [16, 3.4], [13.5, 4.6 + jawDrop * 0.6], [2, 4.8]], '#7a1a26');
      for (let i = 0; i < 3; i++) { const y = jawDrop * (0.45 + i * 0.13); P.p([[7 + i * 3, 4.8 + y], [8 + i * 3, 3 + y], [9 + i * 3, 4.8 + y]], pal.claw); }
      if (open > 0.6) { const ty = 4 + jawDrop * 0.45, tx = 24 + 4 * open; // forked tongue
        L(5, 4 + jawDrop * 0.4, tx, ty, 1.2, '#c8384e'); L(tx, ty, tx + 3, ty - 2, 0.9, '#c8384e'); L(tx, ty, tx + 3, ty + 1.8, 0.9, '#c8384e'); }
    }
    // ---- skull: a rounded back, a sleek tapering snout ending in a rounded nose (a snake's, not a dragon's box)
    const skull = (gg) => { gg.ellipse(0, -1.2, 7.4, 5.4, 0, 0, Math.PI * 2); poly([[-1, -6.3], [6, -6.9], [12, -6], [16.4, -4.5], [19.5, -2.5], [20.8, -0.3], [20.2, 1.8], [18, 2.9], [10, 3.4], [0, 3.7]])(gg); };
    vol(g, skull, hT, 0.95, olc(body));
    vol(g, ell(-0.6, 1.3, 3.6, 2.6), [SH(body, -0.1), body, SH(body, 0.1)], 0.6); // the venom-gland bulge of the cheek
    // head shields: big plates over the crown split by dark seams; a lit edge along the top of the snout
    L(-1.2, -6, 17, -4.3, 0.9, SH(body, 0.32));
    for (const [x0, y0, x1, y1] of [[2.6, -6.6, 3.2, -4.6], [9, -6.5, 9.4, -4.5], [14, -5.3, 14.4, -3.6]]) L(x0, y0, x1, y1, 0.6, olc(body));
    // lips: a dark mouth line over pale labial scales (with the mouth shut)
    if (open < 0.3) { L(4.5, 1.9, 18.8, 1.3, 0.75, olc(body)); L(5, 2.9, 18, 2.4, 0.7, SH(belly, -0.05)); }
    // a heavy, overhanging brow over the eye: menacing
    vol(g, poly([[1.8, -7.6], [10.6, -7.3], [12.8, -4.7], [10.2, -4], [3, -4.5]]), tones(SH(body, 0.04)), 0.5, olc(body));
    const ex = 7.8, ey = -2.4; // slit eye, half-lidded under the brow
    P.e(ex, ey, 2.6, 1.5, '#120708'); P.e(ex + 0.2, ey + 0.15, 2, 1.05, pal.eye); P.p([[ex - 2.2, ey - 1.1], [ex + 2.6, ey - 1.3], [ex + 2.2, ey - 0.3], [ex - 1.8, ey - 0.25]], SH(body, -0.5));
    P.r(ex, ey - 0.7, Math.max(0.75, px), 1.8, '#120708'); P.px(ex + 1.2, ey - 0.2, SH(pal.eye, 0.55));
    P.e(19.1, -1.2, Math.max(0.95, px * 0.6), 0.65, olc(body)); // nostril
    // fangs: the long front pair hang past the lip even when it is shut, and drip venom on the strike
    const fang = (x, len, col) => { P.p([[x - 1, 2.2], [x + 0.95, 2.1], [x + 0.4, 2.2 + len * 0.7], [x - 0.15, 2.2 + len]], col); };
    const fln = 3.6 + T * 0.55 + open * 2.4;
    fang(14.2, fln * 0.6, SH(pal.claw, -0.15)); fang(16.8, fln, pal.claw);
    if (open >= 0.9) P.e(16.7, 2.8 + fln + 0.8, 0.8, 1.1, pal.glow);
  }
  function drawWyvern(pose, tier) {
    return drawDragon('wyvern', pose, tier, {
      pal: WPAL, k: [0.5, 0.56, 0.63][tier - 1], shrink: G.artScale('wyvern', tier), wings: true, frontLegs: false, neckL: 0.78, neckCtl: [9, -28], head: 1.08, chub: 0.95, wingS: [0.95, 1.05, 1.15][tier - 1],
      spikes: [3, 6, 9][tier - 1], stinger: tier >= 3 ? '#e8e0b0' : '#cfc390', veins: tier >= 3,
    });
  }
  if (G.Turn) G.Turn.set(['wyvern', 'drake_rider', 'drake_mount'], { max: 82 });
  A.register('wyvern', (pose, tier) => cached(`w|${tier}|${pose.walk || 0}|${pose.atk || 0}|${pose.wing || 0}|${pose.atkVar || ''}`, () => drawWyvern(pose, tier)), { fly: true });

  // ---------------------------------------------------------------------------------------------
  // DRAKE RIDERS (rare): dragonfolk lancer on a wingless drake; gear and barding grow per tier
  // ---------------------------------------------------------------------------------------------
  const KPAL = { body: '#8c5a2c', belly: '#d8b878', mem: '#5a3a1c', memL: '#8a5a2a', horn: '#e2d4ac', eye: '#ffd84a', glow: '#ff9a2a', claw: '#efe4c8' };
  function drawRiderOn(g, P, at, tier, pose) {
    const T = tier, { bx, by, bodyRY, hx, hy } = at, sx = bx - 1, sy = by - bodyRY + 1;
    const steel = '#a8b0bc', leather = '#7a4e2a', red = '#a8242a', gold = '#e0b040', scale = '#9a4a2a';
    const k0 = Math.abs(g.getTransform().a), mk = (n, o) => A.part(g, n, o); mk('saddle', { zs: 30, t: bodyRY * 1.12 * k0 });
    if (T >= 2) { // caparison: leather (T2) / steel barding (T3), chest strap, chamfron on T3
      vol(g, poly([[bx - 20, by - bodyRY + 6], [bx + 20, by - bodyRY + 4], [bx + 22, by + 4], [bx - 18, by + 6]]), tones(T >= 3 ? steel : '#6a3a22'), 0.8);
      g.strokeStyle = T >= 3 ? gold : '#c8a060'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(bx - 18, by + 5); g.lineTo(bx + 21, by + 3); g.stroke();
      if (T >= 3) { for (let i = 0; i < 5; i++) P.e(bx - 14 + i * 8, by - 2, 1.2, 1.2, gold); mk('head', { zs: 30, t: 9.4 * k0 }); vol(g, poly([[hx - 2, hy - 8], [hx + 16, hy - 6], [hx + 20, hy - 2], [hx - 2, hy + 1]]), tones(steel), 0.5); P.l(hx + 2, hy - 7, hx + 14, hy - 5, 0.8, gold); }
    }
    mk('saddle', { zs: 1.8 }); vol(g, ell(sx, sy + 1, 9, 4), tones(T >= 3 ? '#4a2a18' : leather), 0.6); // saddle
    if (pose.noRider) return; // the drake alone (its rider has been thrown)
    g.save(); g.translate(sx, sy); g.scale(1.35, 1.35); g.translate(-sx, -sy);
    const lean = pose.atk === 2 ? 3 : pose.atk === 1 ? -2 : 0, tx = sx + 1 + lean, ty = sy - 12;
    mk('cape', { zs: 3, t: 6.5 * 1.35 * k0 }); if (T >= 2) vol(g, poly([[tx - 7, ty - 4], [tx + 1, ty - 6], [tx - 2, sy + 4], [tx - 12, sy + 6]]), tones(red), 0.6); // cloak
    mk('legN', { z: 0.95, mirror: true }); P.l(sx - 2, sy + 3, sx - 3, sy + 14, 1, '#3a2414'); P.e(sx - 3, sy + 15, 1.6, 1, '#888');
    { const lc = T >= 3 ? steel : T >= 2 ? '#5a5e66' : '#5e3a22'; tube(g, [[sx - 1, sy - 1], [sx + 5, sy + 5], [sx + 2, sy + 13]], 3.4, 2.6, lc, 0.5, olOf(lc)); } // (his leg and coat stand off the drake's smooth hide)
    mk('torso'); vol(g, ell(tx, ty + 2, 6.5, 9), tones(T >= 3 ? steel : T >= 2 ? '#8a8e96' : '#5e3a22'), 1);
    if (T === 2) { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) P.px(tx - 3 + j * 3, ty - 2 + i * 3, '#5a5e66'); vol(g, poly([[tx - 3, ty - 2], [tx + 4, ty - 2], [tx + 3, ty + 9], [tx - 2, ty + 9]]), tones(red), 0.4); }
    if (T >= 3) { P.l(tx - 4, ty - 3, tx + 4, ty - 3, 1.2, gold); P.e(tx + 1, ty + 3, 2, 2, gold); vol(g, ell(tx - 3, ty - 5, 4, 3), tones(steel), 0.5); }
    const hdx = tx + 2, hdy = ty - 11; // dragonfolk head, helmet by tier
    frontEyes(g, hdx + 5.6, hdy - 2.6, 1.9, '#ffd84a'); mk('head'); vol(g, ell(hdx, hdy, 4.6, 4.2), tones(scale), 0.6); vol(g, poly([[hdx + 1, hdy - 3], [hdx + 9, hdy - 1], [hdx + 9, hdy + 2], [hdx + 1, hdy + 3]]), tones(scale), 0.5);
    P.r(hdx + 3, hdy - 1.6, 1.2, 1.2, '#ffd84a'); P.l(hdx - 3, hdy - 3, hdx - 8, hdy - 6, 1.2, '#e2d4ac');
    if (T >= 2) vol(g, (gg) => gg.ellipse(hdx - 0.5, hdy - 2, 5.2, 3.6, 0, Math.PI, Math.PI * 2), tones(steel), 0.5);
    if (T >= 3) { vol(g, poly([[hdx - 2, hdy - 5], [hdx + 1, hdy - 13], [hdx + 3, hdy - 5]]), tones(red), 0.4); P.l(hdx + 2, hdy - 1, hdx + 7, hdy - 1, 1, gold); }
    const la = pose.atk === 2 ? -0.08 : pose.atk === 1 ? -0.9 : -0.55, ll = [30, 38, 44][T - 1], hxl = tx + 5, hyl = ty + 1;
    const ex = hxl + Math.cos(la) * ll, ey = hyl + Math.sin(la) * ll;
    mk('weaponN', { z: 0.62 }); P.l(hxl - Math.cos(la) * 8, hyl - Math.sin(la) * 8, ex, ey, T >= 2 ? 1.8 : 1.4, T >= 2 ? '#c8a060' : '#7a5230');
    if (T === 1) P.p([[ex, ey - 1.4], [ex + Math.cos(la) * 5, ey + Math.sin(la) * 5], [ex, ey + 1.4]], '#cfd4dc');
    else { P.p([[ex - Math.sin(la) * 2, ey + Math.cos(la) * 2], [ex + Math.cos(la) * 8, ey + Math.sin(la) * 8], [ex + Math.sin(la) * 2, ey - Math.cos(la) * 2]], '#e4e8ee');
      const px = hxl + Math.cos(la) * ll * 0.7, py = hyl + Math.sin(la) * ll * 0.7;
      P.p([[px, py], [px - 8, py + (T >= 3 ? 9 : 4)], [px - 2, py + 2], [px - 9, py + (T >= 3 ? 1 : -1)]], T >= 3 ? red : '#e8d8a0'); if (T >= 3) P.e(px - 5, py + 3, 1.2, 1.2, gold); }
    mk('armN', { z: 0.62 }); vol(g, ell(hxl, hyl, 2.4, 2.4), tones(T >= 3 ? steel : scale), 0.4);
    if (T >= 2) { mk('shieldN', { z: 0.72, t: 1.4 }); vol(g, poly([[tx - 9, ty - 2], [tx - 3, ty - 2], [tx - 4, ty + 9], [tx - 6.5, ty + 12], [tx - 9, ty + 9]]), tones(T >= 3 ? red : '#7a4a2a'), 0.6); P.e(tx - 6, ty + 3, 1.4, 1.4, T >= 3 ? gold : '#c8c8c8'); }
    g.restore();
  }
  function drawDrakeRider(pose, tier) {
    const f = drawDragon('drake', pose, tier, { pal: KPAL, k: [0.37, 0.4, 0.43][tier - 1], shrink: G.artScale('drake_rider', tier), wings: false, neckL: 0.52, head: 1.25, chub: 1.02, spikes: [3, 4, 6][tier - 1], veins: false, scars: false,
      extra: (g, P, at) => drawRiderOn(g, P, at, tier, pose) });
    const kk = [0.37, 0.4, 0.43][tier - 1] * G.SCALE * G.artScale('drake_rider', tier);
    f.face = { x: f.face.x - 14 * kk, y: f.face.y - 8 * kk, r: f.face.r * 1.5 };
    return f;
  }
  A.register('drake_rider', (pose, tier) => cached(`r|${tier}|${pose.walk || 0}|${pose.atk || 0}`, () => drawDrakeRider(pose, tier)));
  // the drake with its empty saddle: the mount that crashes down when its kobold is thrown
  A.register('drake_mount', (pose, tier) => cached(`rm|${tier}|${pose.walk || 0}|${pose.atk || 0}`, () => drawDragon('drake', pose, tier, { pal: KPAL, k: [0.37, 0.4, 0.43][tier - 1], shrink: G.artScale('drake_rider', tier), wings: false, neckL: 0.52, head: 1.25, chub: 1.02, spikes: [3, 4, 6][tier - 1], veins: false, scars: false,
    extra: (g, P, at) => drawRiderOn(g, P, at, tier, Object.assign({}, pose, { noRider: true })) })));

  // ---------------------------------------------------------------------------------------------
  // HYDRA (epic): heavy body, n serpent heads (a sprite per head count), horns and spines per tier
  // ---------------------------------------------------------------------------------------------
  // Painted pixel by pixel instead of with canvas shapes: tail, trunk, legs, necks and skulls are tapering tubes with a height
  // toward the viewer, melted into each other where they meet, then lit as one skin, so nothing is cut off from the body it
  // grows from. A dark line goes in only where one part really passes in front of another, along the lips, and round the outside.
  const HPAL = { body: '#2f7c6a', belly: '#cfc78e', horn: '#ddd2a8', gold: '#e8c45a', eye: '#ffcf3a', claw: '#ece2c4', mouth: '#7a1626', tongue: '#e0566a' };
  const HY = { NI: 24, IT: 0.125, NW: 16, NA: 13, AT: 0.05, n: 0 }; // idle frames and seconds each · walk frames per 4 steps · attack frames and seconds each
  // the necks, in the order they grow (the last goes first): z: which side it is on (+ near you, - behind), r: root at the
  // shoulders, h: the head at rest, a, b: how the neck leaves the root and comes into the skull, g: the skull's tilt, c: head drawn
  // back to strike, s: struck out, sg: its tilt then, y: how far it fans sideways seen from the front.
  // (with more heads the fan opens wider)
  // 0 the middle one, highest · 1 near, low in front · 2 far: behind the middle one and under it · 3 near, held back · 4 far, low · 5, 6 regrown extras
  const HYN = [
    { z: 0, r: [83, 57], h: [119, 9], a: [10, -26], b: [-24, -5], g: 0, c: [97, 2], s: [146, 48], sg: 0.55, y: 0.03 },
    { z: 15, r: [87, 64], h: [131, 64], a: [16, 14], b: [-17, 5], g: -0.05, c: [109, 49], s: [158, 84], sg: 0.14, y: 0.42 },
    { z: -15, r: [84, 59], h: [135, 36], a: [16, -9], b: [-24, -2], g: 0.03, c: [115, 27], s: [161, 54], sg: 0.34, y: 0.4 },
    { z: 9, r: [86, 61], h: [111, 45], a: [17, -2], b: [-14, 6], g: 0, c: [97, 29], s: [149, 68], sg: 0.32, y: 0.24 },
    { z: -21, r: [88, 64], h: [145, 54], a: [18, 3], b: [-23, 5], g: 0.02, c: [124, 45], s: [167, 69], sg: 0.22, y: 0.52 },
    { z: 21, r: [84, 69], h: [110, 74], a: [12, 12], b: [-11, 4], g: 0.08, c: [99, 62], s: [146, 88], sg: 0.1, y: 0.6 },
    { z: -10, r: [82, 57], h: [143, 11], a: [12, -22], b: [-26, -4], g: 0, c: [127, 15], s: [156, 40], sg: 0.45, y: 0.22 },
  ];
  const hyBuf = (n) => { if (HY.n < n) { HY.n = n; for (const k of ['H', 'X', 'Y', 'U', 'V', 'h', 'x', 'y', 'u', 'v']) HY[k] = new Float32Array(n); for (const k of ['G', 'M', 'g', 'I']) HY[k] = new Uint8Array(n); HY.C = new Uint32Array(n); }
    HY.H.fill(-1e9, 0, n); HY.G.fill(0, 0, n); HY.I.fill(0, 0, n); };
  const hyRGB = (c) => { const [r, g, b] = A.hex(c); return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0; };
  // nine half tones of a colour: 0 deep shadow, 2 dark, 4 itself, 6 lit, 8 the brightest
  const hyRamp = (c, far) => memoC('HY' + c + (far ? 1 : 0), () => { if (far) c = mixC(SH(c, -0.2), '#1a2440', 0.16); const t = tonesHS(c), q = [t[0], t[1], t[2], t[3], mixC(t[3], '#fff6d0', 0.35)], o = []; for (let i = 0; i < 9; i++) o.push(hyRGB(i % 2 ? mixC(q[i >> 1], q[(i >> 1) + 1], 0.5) : q[i >> 1])); return o; });

  // ---- how it stands: everything that moves, worked out from the pose ----
  // pose: { walk } the stride (0..4; two steps of each leg) · { idle: 0..NI-1 } standing · { coil: 0..1 } heads drawn back ·
  // { hit: 0..NA-1, atkVar } the bites: one head after another; 'odd': the outer two, the rest rear and hiss; 'even': the middle
  // ones; 'all': every head at once (Many Maws) · { grip: 0 | 1 } shaking what it has caught ·
  // { limp: true } the life gone out of it: the frame its body falls from. { atk: 1 | 2 } stand for a coil and the first bite (still pictures of it)
  const hyKey = (p) => (p.limp ? 'd' : p.grip != null ? 'g' + p.grip : p.hit != null ? 's' + p.hit + (p.atkVar || '') : p.coil != null ? 'c' + p.coil : p.atk === 2 ? 's2' + (p.atkVar || '') : p.atk === 1 ? 'c1' : p.idle != null ? 'i' + p.idle : p.gait || p.walk ? 'w' + (p.walk || 0) : 'i0');
  const hyCl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), hyS = (v) => { v = hyCl(v); return v * v * (3 - 2 * v); };
  function hyPose(p, n) {
    const TAU = Math.PI * 2, key = hyKey(p), m = key[0], S = { m, gait: m === 'w', necks: [] }, w = p.walk || 0;
    const ph = m === 'w' ? w / 4 : m === 'i' ? (p.idle || 0) / HY.NI : 0, a = ph * TAU, leg = m === 'w' ? w / 2 : 0;
    const hit = m === 's' ? (p.hit != null ? p.hit : 2) : -1, tm = hit * HY.AT, coil = m === 'c' ? (p.coil != null ? p.coil : 1) : 0, va = p.atkVar || '';
    // the trunk: shoulders and hips sink in turn as each foot takes the weight; standing, it only breathes and shifts its weight
    S.sh = S.gait ? 1.5 * Math.cos(2 * TAU * leg) + 0.7 * Math.sin(TAU * leg) : 0.7 * Math.sin(a + 0.6); S.hp = S.gait ? 1.5 * Math.cos(2 * TAU * (leg - 0.25)) - 0.7 * Math.sin(TAU * leg) : -0.5 * Math.sin(a + 0.6);
    S.fw = 0; S.br = S.gait ? 0 : 0.7 * Math.sin(a * 2); S.leg = leg; S.a = a;
    // the attack: when each head goes (seconds), and what it is doing
    const T0 = []; let ord = 0; for (let i = 0; i < n; i++) { const on = !va || va === 'all' || n < 2 || (va === 'odd') === (i % 3 !== 0); T0.push(!on ? null : va === 'all' ? 0.04 + 0.008 * i : 0.02 + ord++ * (n > 3 ? 0.06 : 0.085)); }
    let ex0 = 0, cl0 = coil;
    for (let i = 0; i < n; i++) { const N = HYN[i], fan = n < 4 ? 0 : n === 4 ? 0.5 : 1, q = [0, 2.5, 4.7, 4.1, 1.9, 0.7, 5.5][i]; let cl = coil, ex = 0, op = 0, tg = 0, bl = 0, shk = 0;
      if (m === 'c') op = 0.15 + 0.4 * coil;
      else if (m === 's') { const t0 = T0[i];
        if (t0 == null) { cl = (i === 1 ? 0.25 : 0.75) * (tm < 0.1 ? 1 : 1 - hyS((tm - 0.32) / 0.28)); op = 0.75 * hyS(tm / 0.1) * (1 - hyS((tm - 0.38) / 0.2)); tg = tm > 0.08 && tm < 0.4 ? 1 + (hit % 2) : 0; }
        else { const t = tm - t0; if (t < 0) { cl = 1; op = 0.5 + 0.4 * hyCl(1 + t / 0.05); } else if (t < 0.085) { const e = 1 - Math.pow(1 - t / 0.085, 2); ex = e; cl = 1 - e; op = 1; } else { const e = hyS((t - 0.17) / 0.2); ex = 1 - e; op = t < 0.1 ? 0.55 : t < 0.2 ? 0 : 0.3 * (1 - hyS((t - 0.2) / 0.16)); shk = t < 0.2 ? Math.sin(t * 60) : 0; cl = 0.16 * Math.sin(Math.PI * e); } }
      } else { // at rest: now and then a head opens its jaws and hisses, or blinks
        const N0 = S.gait ? HY.NW : HY.NI, f = Math.round(S.gait ? w * 4 : p.idle || 0), at = [4, 15, 10, 0, 19, 13, 7][i] % N0, d = ((f - at) % N0 + N0) % N0;
        if (S.gait ? i < 3 && d < 4 : d < 6) { op = (S.gait ? [0.3, 0.6, 0.5, 0.2] : [0.25, 0.6, 0.8, 0.7, 0.5, 0.2])[d]; tg = d > 0 && d < (S.gait ? 3 : 5) ? 1 + (d % 2) : 0; } bl = d === (N0 >> 1) + 1 ? 1 : 0;
      }
      if (ex > ex0) ex0 = ex; cl0 = Math.max(cl0, cl);
      const rest = (1 - 0.85 * ex) * (1 - 0.4 * cl), sx = (S.gait ? 3.6 : 4.4) * Math.sin(a - q) * rest, sy = ((S.gait ? 3 : 3.6) * Math.sin(a - q + 1.9) + 1.1 * Math.sin(2 * a - q)) * rest + (S.gait ? 1.3 * Math.cos(2 * TAU * (leg - 0.09)) : 0);
      let hx = N.h[0] + (N.c[0] - N.h[0]) * cl + (N.s[0] - N.h[0]) * ex + sx + shk * 1.2, hy = N.h[1] + fan * ([-3, 4, -5, -2, -2, 2, -3][i] * (1 - ex) + [-8, 4, -7, 2, -2, 3, -9][i] * ex) + (N.c[1] - N.h[1]) * cl + (N.s[1] - N.h[1]) * ex + sy + (n === 1 ? 10 * (1 - ex) : 0) + shk * 0.8;
      if (m === 'd') { [hx, hy] = [[126, 42], [126, 82], [139, 59], [113, 62], [146, 73], [108, 82], [135, 48]][i]; op = 0.3; tg = i % 2 ? 0 : 2; bl = 1; }
      if (m === 'g' && !i) { hx = 79 + (p.grip ? 2.5 : -1.5); hy = 20 + (p.grip ? 1.5 : -1); cl = 1; op = 0.45; tg = bl = 0; } // (the middle one has something in its jaws, and shakes it)
      S.necks.push({ i, N, hx, hy, cl, ex, op, tg, bl, q, g: N.g * (1 - ex) + N.sg * ex - 0.3 * cl + rest * (0.13 * Math.sin(a - q + 0.9) + 0.07 * Math.sin(2 * a + q)) - op * 0.05 + (m === 'd' ? 0.45 : 0) });
    }
    S.fw = m === 'c' ? -3.5 * coil : m === 's' ? -3.5 * hyCl(1 - tm / 0.08) + 5 * hyS(tm / 0.1) * (1 - hyS((tm - 0.3) / 0.3)) : 0; S.up = m === 'c' ? -2.5 * coil : m === 's' ? -2.5 * hyCl(1 - tm / 0.08) + 2 * ex0 : 0;
    S.tw = m === 'c' ? 0.5 * coil : m === 's' ? 0.5 + 1.6 * hyS(tm / 0.15) * (1 - hyS((tm - 0.35) / 0.25)) : 0; S.tm = Math.max(0, tm);
    return S;
  }

  // lay (the frame's cut): paint every part on a sheet of its own instead and hand those back (whole, hidden halves too: for js/turn.js)
  function drawHydra(pose, tier, n, lay) {
    const T = tier, k = [0.464, 0.517, 0.563][T - 1] * G.SCALE * G.artScale('hydra', T), OX = 19, OY = 27, W = Math.ceil((OX + 193) * k), Hh = Math.ceil((OY + 104) * k), N = W * Hh;
    const S = hyPose(pose, n), gy = 98, bx = 62, TAU = Math.PI * 2, PO = lay ? hyOrder(n) : null; hyBuf(PO ? N * PO.n : N);
    const { H, X, Y, U, V, G: GR, M, C, h: th, x: tx, y: ty, u: tu, v: tv, g: tg, I } = HY;
    const BODY = 1, TAIL = 2, LHF = 3, LFF = 4, LHN = 5, LFN = 6, SPN = 7, NK = 10; // groups (a neck: NK + 3i, its skull + 1, its jaw + 2)
    // ---- a tube through points [x, y, radius, z, group?] (design units), melted (mk px) into what it overlaps at the same height ----
    // mat: 0 skin with a pale belly beyond v = bv, 1 plain (ramp pal), clip [cos, sin, x, y, from, lim, side]: pixels past the lips left out
    const tube2 = (P, g, o = {}) => {
      const q = []; const m = P.length; let L = 0; // sampled along a smooth curve through the points
      for (let i = 0; i < m - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(m - 1, i + 2)], d = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * k, c = Math.max(1, Math.ceil(d / Math.max(0.7, Math.min(p1[2], p2[2]) * k * 0.11)));
        for (let j = i ? 1 : 0; j <= c; j++) { const t = j / c, t2 = t * t, t3 = t2 * t, f = (a) => (o.raw ? p1[a] + (p2[a] - p1[a]) * t : 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3)); q.push([(f(0) + OX) * k, (f(1) + OY) * k, Math.max(0.55, (p1[2] + (p2[2] - p1[2]) * t) * k), (p1[3] + (p2[3] - p1[3]) * t) * k, p1[4] || g]); } }
      const o0 = PO ? PO.at[g] * N : 0;
      let x0 = W, x1 = 0, y0 = Hh, y1 = 0; for (const s of q) { x0 = Math.min(x0, s[0] - s[2]); x1 = Math.max(x1, s[0] + s[2]); y0 = Math.min(y0, s[1] - s[2]); y1 = Math.max(y1, s[1] + s[2]); }
      x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W - 1, Math.ceil(x1)); y1 = Math.min(Hh - 1, Math.ceil(y1));
      for (let y = y0; y <= y1; y++) th.fill(-1e9, y * W + x0, y * W + x1 + 1);
      for (let i = 0; i < q.length; i++) { const [cx, cy, r, z, gg] = q[i], a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; if (i) L += Math.hypot(cx - a[0], cy - a[1]);
        const r2 = r * r, ya = Math.max(y0, Math.ceil(cy - r - 0.5)), yb = Math.min(y1, Math.floor(cy + r - 0.5));
        for (let y = ya; y <= yb; y++) { const ey = y + 0.5 - cy, hw = Math.sqrt(Math.max(0, r2 - ey * ey)), xa = Math.max(x0, Math.ceil(cx - hw - 0.5)), xb = Math.min(x1, Math.floor(cx + hw - 0.5));
          for (let x = xa, j = y * W + xa; x <= xb; x++, j++) { const ex = x + 0.5 - cx, h = z + Math.sqrt(Math.max(0, r2 - ex * ex - ey * ey)); if (h <= th[j]) continue; th[j] = h; tx[j] = ex / r; ty[j] = ey / r; tv[j] = (ey * dx - ex * dy) / r; tu[j] = L; tg[j] = gg; } } }
      const mk = o.mk == null ? 3 : o.mk, mt = o.mat || 0, bv = o.bv == null ? 9 : o.bv, cp = o.clip;
      for (let y = y0; y <= y1; y++) for (let x = x0, j = y * W + x0; x <= x1; x++, j++) { const h = th[j]; if (h < -1e8) continue; if (cp) { const a = x + 0.5 - cp[2], b = y + 0.5 - cp[3]; if (a * cp[0] + b * cp[1] > cp[4] && (b * cp[0] - a * cp[1] - cp[5]) * cp[6] > 0) continue; } const w0 = j + o0, h0 = H[w0], mm = mt || (tv[j] > bv ? 1 : 0);
        if (h0 > -1e8 && mk > 0 && M[w0] < 2) { const d = h - h0; if (d <= -mk) continue; if (d < mk) { const w = 0.5 + 0.5 * d / mk; H[w0] = h0 + d * w + mk * w * (1 - w) * 0.6; X[w0] += (tx[j] - X[w0]) * w; Y[w0] += (ty[j] - Y[w0]) * w; if (w >= 0.5) { GR[w0] = tg[j]; M[w0] = mm; U[w0] = tu[j]; V[w0] = tv[j]; } continue; } }
        else if (h <= h0) continue;
        H[w0] = h; X[w0] = tx[j]; Y[w0] = ty[j]; U[w0] = tu[j]; V[w0] = tv[j]; GR[w0] = tg[j]; M[w0] = mm; }
      return q;
    };
    // one painted pixel (an eye, a fang, a claw): on its own part, or in front of whatever lies deeper (own -1: only where nothing is)
    const dot = (x, y, z, col, g, own) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= W || y >= Hh) return; const j = y * W + x + (PO ? PO.at[g] * N : 0); if (H[j] > -1e8 && (own === -1 || !(own && GR[j] >= own && GR[j] <= own + 2) && z <= H[j])) return; if (H[j] < z) H[j] = z; GR[j] = g; M[j] = 9; C[j] = col; };
    // a row of small spines standing on the back of a tube (its samples q), from one to another: every st px, up to hh px high
    const spines = (q, n0, n1, st, hh, ramp, g, z) => { let run = st * 0.6; for (let j = Math.max(1, n0); j < n1; j++) { const a = q[j], b = q[j - 1], dx = a[0] - b[0], dy = a[1] - b[1], l = Math.hypot(dx, dy) || 1; run += l; if (run < st) continue; run = 0; const tx1 = dx / l, ty1 = dy / l, ux = ty1, uy = -tx1, hj = hh((j - n0) / (n1 - n0));
      for (let h = 0; h < hj; h++) for (let w = 0; w < hj + 1 - h; w++) dot(a[0] + ux * (a[2] + 0.2 + h) - tx1 * (w - 0.2 + h * 0.9), a[1] + uy * (a[2] + 0.2 + h) - ty1 * (w - 0.2 + h * 0.9), a[3] + z, ramp[h ? 6 : w ? 3 : 5], g, -1); } };
    const px2 = (x, y) => [(x + OX) * k, (y + OY) * k];
    // ---- tail, trunk and chest: one long tapering body ----
    const wav = (s) => (S.gait ? 5.5 : 4.2) * s * Math.sin(S.a * 1 - 2.6 * s - 0.5) + (S.gait ? 1.5 * s * Math.sin(2 * TAU * S.leg - 2.2 * s) : 0) - 9 * S.tw * s * s * Math.sin(1.2 + S.tm * 9 - s * 1.5);
    const HX = 40 + S.fw * 0.4, SX = 82 + S.fw, hipY = 65 + S.hp, shY = 63 + S.sh + S.up, TL = [];
    for (let i = 0; i <= 6; i++) { const s = 1 - i / 6; TL.push([HX - 6 - 43 * s - 2.5 * s * Math.sin(S.a - 2 * s), hipY + 3.5 + 28 * Math.pow(s, 1.25) * (1 - 0.16 * s) + wav(s), 1.5 + 12.2 * Math.pow(1 - s, 1.35), -2 * (1 - s), TAIL]); }
    const spine = tube2([...TL, [HX + 5, hipY, 15.6, 0, BODY], [61 + S.fw * 0.7, (hipY + shY) / 2 + 2.2, 15.6 + S.br, 0, BODY], [SX - 6, shY + 0.8, 16.6 + S.br * 0.7, 0, BODY], [SX + 5, shY + 0.5, 13.8, 0, BODY], [SX + 10, shY + 2, 9.5, -1, BODY]], BODY, { bv: 0.5 });
    // ---- legs ----
    const legs = [[LHF, HX + 11, 0.25, -13, 0], [LFF, SX + 6, 0, -13, 1], [LHN, HX + 2, 0.75, 5, 0], [LFN, SX - 3, 0.5, 5, 1]];
    for (const [g, hxx, off, z, fore] of legs) { const p = (((S.leg + off) % 1) + 1) % 1, near = z > 0, D = 0.66; let fx, lift = 0;
      if (S.gait) { if (p < D) fx = 11 - 22 * p / D; else { const u = (p - D) / (1 - D); fx = -11 + 22 * u * u * (3 - 2 * u); lift = 7.5 * Math.sin(Math.PI * u); } } else fx = fore ? 2 : near ? -1 : -3;
      const top = fore ? shY + 4 : hipY + 4, x0 = hxx, gyy = near ? gy : gy - 2.4, F = [x0 + fx + (fore ? 1 : 0) - S.fw * 0.15, gyy - 3.4 - lift], A1 = [F[0] - 2.4 + (lift ? -1.5 : 0), F[1] - 5.6], K1 = [(x0 + A1[0]) / 2 + (fore ? -2.4 : 3.6) + fx * 0.08, (top + A1[1]) / 2 + 3 - lift * 0.35];
      const s1 = fore ? 0.94 : 1;
      tube2([[x0 - (fore ? 1 : 2), top - 3, 12.4 * s1, z - 2.6], [K1[0], K1[1], 8 * s1, z], [A1[0], A1[1], 5.2, z + 1], [F[0] - 0.5, F[1], 4.4, z + 1.5]], g, { mk: near ? 4 : 2 });
      tube2([[F[0] - 1.5, F[1] + 0.6, 3.6, z + 1.5], [F[0] + 4.6, F[1] + 0.9 + (lift ? 1.2 : 0), 3, z + 2]], g, { mk: 2 });
      for (let i = 0; i < 3; i++) { const [cx, cy] = px2(F[0] + 4.4 + i * 2.1, F[1] + 2 + (lift ? 1.4 : 0) - i * 0.2); dot(cx, cy, (z + 6) * k, hyRamp(HPAL.claw, !near)[i === 2 ? 5 : 3], g, g); dot(cx + 1, cy + 0.4, (z + 6) * k, hyRamp(HPAL.claw, !near)[5], g, g); } }
    // ---- necks and heads ----
    const nS = n < 4 ? 1.06 : n === 4 ? 1 : n === 5 ? 0.95 : 0.88, hs = (n < 4 ? 1.22 : n === 4 ? 1.16 : n === 5 ? 1.12 : 1.05), HD = [];
    for (const e of S.necks) { const NN = e.N, g = NK + 3 * e.i, R = [NN.r[0] + S.fw, NN.r[1] + S.sh + S.up], zz = NN.z, ex = e.ex, far = zz < -2;
      const dx = e.hx - R[0], dy = e.hy - R[1], mx = (a, b, t) => a + (b - a) * t; // struck out the neck runs nearly straight; drawn back it folds into a tight S
      const pA = [R[0] + mx(NN.a[0] * (1 + 0.5 * e.cl), dx * 0.34, ex), R[1] + mx(NN.a[1] * (1 + 0.1 * e.cl), dy * 0.2 - 7, ex)], cg = Math.cos(e.g), sg = Math.sin(e.g), bl = Math.hypot(NN.b[0], NN.b[1]) * (1 + 0.45 * e.cl), bx1 = mx(NN.b[0] * (1 + 0.45 * e.cl), -cg * 22, ex), by1 = mx(NN.b[1] - 5 * e.cl - (S.m === 'd' ? 9 : 0), -sg * 22 - 4, ex), pB = [e.hx + bx1, e.hy + by1];
      const pts = [], m = 13; for (let j = 0; j <= m; j++) { const t = j / m, u = 1 - t, c0 = u * u * u, c1 = 3 * u * u * t, c2 = 3 * u * t * t, c3 = t * t * t, wv = (S.gait ? 2.4 : 3) * (1 - 0.8 * ex) * Math.sin(Math.PI * Math.pow(t, 0.8)) * Math.sin(TAU * 0.95 * t - S.a + e.q); // a wave running up the neck
        const x = c0 * R[0] + c1 * pA[0] + c2 * pB[0] + c3 * e.hx, y = c0 * R[1] + c1 * pA[1] + c2 * pB[1] + c3 * e.hy, tx1 = u * u * (pA[0] - R[0]) + 2 * u * t * (pB[0] - pA[0]) + t * t * (e.hx - pB[0]), ty1 = u * u * (pA[1] - R[1]) + 2 * u * t * (pB[1] - pA[1]) + t * t * (e.hy - pB[1]), l = Math.hypot(tx1, ty1) || 1;
        pts.push([x - ty1 / l * wv, y + tx1 / l * wv, (4.7 + 3.4 * Math.pow(u, 1.4)) * nS + 4.6 * Math.pow(Math.max(0, 1 - t / 0.24), 2), zz * hyS(t / 0.55) + (far ? -4 : 0)]); }
      const nk = tube2(pts, g, { bv: 0.28 });
      // small spines down the back of the neck
      if (!far) spines(nk, Math.round(nk.length * 0.16), nk.length - 6, 6.5, () => (T > 2 && !e.i ? 2 : 1), hyRamp(T > 1 ? HPAL.horn : body0), g, -0.5);
      // the skull: one tapering form from the neck to the snout, cut flat along the lips; the jaw hinges under it
      const z = zz + (far ? -4 : 0) + 1, op = e.op, up = e.g - op * 0.24, dn = e.g + op * 0.5, cu = Math.cos(up), su = Math.sin(up), cd = Math.cos(dn), sd = Math.sin(dn), hg = [1, 2.4]; // (hg: the hinge)
      const at = (x, y, c = cu, s = su) => { const a = (x - hg[0]) * hs, b = (y - hg[1]) * hs; return [e.hx + hg[0] * hs + a * c - b * s, e.hy + hg[1] * hs + a * s + b * c]; }, jw = (x, y) => at(x, y, cd, sd);
      const hpx = (e.hx + hg[0] * hs + OX) * k, hpy = (e.hy + hg[1] * hs + OY) * k, kh = hs * k; // (the hinge on the canvas)
      const tb = (l, f, dz = 0) => l.map(([x, y, r, q]) => [...f(x, y), r * hs, z + dz + (q || 0)]);
      if (op > 0.12) { const gp = op * 0.74; tube2([[...at(4, 2.6), 1.2 * hs, z - 2], [...at(8, 2.6 + gp * 3.2), (0.8 + gp * 2.6) * hs, z - 2], [...at(12.4, 2.6 + gp * 5), (0.6 + gp * 3) * hs, z - 2]], g + 2, { mat: 5, mk: 0 }); }
      tube2(tb([[0, 2.2, 3.9], [5, 3.2, 2.9], [10, 3.4, 2.3], [14.6, 3.2, 1.7]], jw, -0.5), g + 2, { bv: 0.35, mk: 2, clip: [cd, sd, hpx, hpy, 2 * kh, -0.1 * kh, -1] });
      tube2(tb([[-2, 0.4, 5.1], [2.5, -0.6, 5.7], [6.5, -0.9, 4.9], [11, 0.2, 3.5], [15, 0.8, 2.8], [17.4, 1.2, 2.2]], at), g + 1, { mk: 2, clip: [cu, su, hpx, hpy, 2.4 * kh, 0.1 * kh, 1] });
      tube2(tb([[3.4, -4.5, 1.7, 3], [6.5, -4.4, 1.7, 3.4], [9.6, -3, 1.2, 3]], at), g + 1, { mk: 1.5 }); // the brow
      // horns swept back: two nubs, then longer, then gold
      const hc = T > 2 ? 3 : 2, hn = (l, dz) => tube2(tb(l, at, dz), g + 1, { mat: hc, mk: 0 });
      if (T === 1) hn([[0.5, -3.6, 1.9], [-3.4, -5.8, 1.5], [-7, -6.4, 0.6]], 4);
      else { const L1 = T > 2 ? 1.25 : 1; hn([[2.4, -4.8, 1.6], [-2.6 * L1, -8.6, 1.3], [-7.6 * L1, -9.6 * L1, 0.5]], -3.5); hn([[0.6, -3.4, 2.3], [-4.6 * L1, -6.4, 1.8], [-11 * L1, -6.6 * L1, 0.6]], 4); if (T > 2) hn([[-1.4, 1, 1.7], [-5, 0.8, 1.3], [-8.4, 2, 0.5]], 4.6); }
      const ep = px2(...at(7.6, -1.9)); HD.push({ e, g, z, far, at, jw, op, up, root: px2(...R), eye: [Math.floor(ep[0]), Math.floor(ep[1])], len: Math.hypot(dx, dy) * k });
    }
    for (const { e, g, z, far, at, jw, op } of HD) { const pt = (f, x, y, c, zz2 = 7, ox = 0, oy = 0) => { const [a, b] = px2(...f(x, y)); dot(a + ox, b + oy, (z + zz2) * k, c, g + 1, g); }, dk = hyRGB(far ? '#0a0e18' : '#120a12'), cl = hyRamp(HPAL.claw, far), eye = hyRGB(far ? mixC(T > 2 ? '#ffe066' : HPAL.eye, '#1a2440', 0.22) : T > 2 ? '#ffe066' : HPAL.eye), sk = hyRamp(HPAL.body, far);
      // lips (shut), nostril, eye under its brow
      if (op < 0.12) for (let x = 4.5; x < 17.4; x += 0.45 / (hs * k)) pt(at, x, 2.35 - (x > 14 ? (x - 14) * 0.2 : 0) + (x < 6 ? -0.4 : 0), sk[0]);
      pt(at, 16.2, -0.9, dk); const ey = [7.6, -1.9];
      if (e.bl) { pt(at, ...ey, sk[1]); pt(at, ...ey, sk[1], 7, 1); } else { pt(at, ...ey, dk, 7, -1); pt(at, ...ey, dk, 7, 0, 1); pt(at, ...ey, dk, 7, 2); pt(at, ...ey, eye, 7); pt(at, ...ey, T > 2 ? hyRGB(far ? '#d8d0a0' : '#fff6c0') : eye, 7, 1); }
      pt(at, ...ey, sk[1], 7, -1, -1); pt(at, ...ey, sk[1], 7, 0, -1); pt(at, ...ey, sk[2], 7, 1, -1);
      // fangs: the long front pair show even with the mouth shut
      const fg = (f, x, y, d) => { pt(f, x, y, cl[6]); if (d) pt(f, x, y, cl[4], 7, 0, d); };
      fg(at, 15.4, 3, 1); if (op >= 0.12) { fg(at, 12, 3, 0); fg(at, 8.8, 3, 0); fg(jw, 13.6, 1.9, op > 0.5 ? -1 : 0); fg(jw, 10, 2, 0); } else pt(at, 11.4, 3, cl[5]);
      if (e.tg && op > 0.2) { const tc = hyRGB(far ? mixC(HPAL.tongue, '#1a2440', 0.25) : HPAL.tongue), y0 = 2.6 + op * 2.6, b = e.tg === 1 ? -1.6 : 1.8, L1 = 24; for (let x = 9; x < L1; x += 0.5) { const s = (x - 9) / (L1 - 9); pt(at, x, y0 + b * s * s, tc, 8); } for (const f of [-1, 1]) for (let q = 0; q < 2.8; q += 0.5) pt(at, L1 + q, y0 + b + f * q * 0.8, tc, 8); }
    }
    // spines along the back, from the tail to the shoulders
    spines(spine, Math.round(spine.length * 0.1), Math.round(spine.length * 0.84), T > 2 ? 7.5 : 6.5, (f) => (T === 1 ? 1 : T === 2 ? (f > 0.35 ? 2 : 1) : f > 0.55 ? 3 : f > 0.2 ? 2 : 1), hyRamp(T > 1 ? HPAL.horn : body0), SPN, -1);
    // ---- light and ink ----
    const farG = new Uint8Array(NK + 3 * 8); farG[LHF] = farG[LFF] = 1; for (const { g, far } of HD) if (far) farG[g] = farG[g + 1] = farG[g + 2] = 1;
    const RP = [0, 1].map((f) => [hyRamp(HPAL.body, f), hyRamp(HPAL.belly, f), hyRamp(HPAL.horn, f), hyRamp(HPAL.gold, f), null, hyRamp(HPAL.mouth, f)]);
    const same = (a, b) => a === b || (a <= TAIL && b <= TAIL) || a === SPN || b === SPN || (a >= NK && b >= NK && ((a - NK) / 3 | 0) === ((b - NK) / 3 | 0)), TH = 3.2;
    const shade = (j) => { const m = M[j]; if (m === 9) return C[j]; const nx = X[j], ny = Y[j], nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), lum = -0.42 * nx - 0.72 * ny + 0.55 * nz, u = U[j], v = V[j];
      let t = lum < -0.42 ? 0 : lum < -0.14 ? 1 : lum < 0.1 ? 2 : lum < 0.3 ? 3 : lum < 0.8 ? 4 : lum < 0.92 ? 5 : 6;
      if (m === 0) { const a = v * (1 + 0.25 * v * v) * (GR[j] < NK ? 9 : 5) / 2.4 + 40, row = a | 0, c = (u + (row & 1) * 1.8) % 3.6, d = a - row; if (c < 1 && d > 0.45 && t > 1) t--; else if (c >= 2 && c < 3 && d < 0.45 && t > 3) t++; } // scales
      else if (m === 1) { t = Math.max(0, t - (u % 3.4 < 1 ? 2 : 0) + (lum > -0.2 ? 1 : 0)); if (t > 6) t = 6; } // belly plates
      else if (m === 2 || m === 3) t = Math.min(8, t + (lum > 0.5 ? 1 : 0));
      else if (m === 5) t = nz > 0.7 ? 4 : 2;
      return RP[farG[GR[j]]][m][I[j] && t > 1 ? t - 2 : t]; };
    const SHO = [-W - 1, -2 * W - 1, -2 * W - 2, -2 * W, -3 * W - 2]; // a part lying close behind another is in its shadow
    for (let j = 3 * W + 2; j < N; j++) { const h = H[j]; if (h < -1e8) continue; const g = GR[j]; for (let i = 0; i < 5; i++) { const q = j + SHO[i]; if (H[q] - h > TH && !same(g, GR[q])) { I[j] = 1; break; } } }
    if (PO) return hyLayers(PO, N, W, HD, k, shade, lay);
    const O = new Uint32Array(N);
    for (let j = 0; j < N; j++) if (H[j] > -1e8) O[j] = shade(j);
    // (ink: the deeper of two parts takes a dark line of its own colour along the edge of the nearer)
    const inkOf = (v) => (0xff000000 | (((v >>> 16) & 255) * 0.24 + 9 << 16) | (((v >>> 8) & 255) * 0.22 + 3 << 8) | ((v & 255) * 0.24 + 6)) >>> 0, ink = [];
    for (let y = 1; y < Hh - 1; y++) for (let x = 1, j = y * W + 1; x < W - 1; x++, j++) { if (H[j] < -1e8 || M[j] === 9) continue; const h = H[j] + TH, g = GR[j]; if ((H[j - 1] > h && !same(g, GR[j - 1])) || (H[j + 1] > h && !same(g, GR[j + 1])) || (H[j - W] > h && !same(g, GR[j - W])) || (H[j + W] > h && !same(g, GR[j + W]))) ink.push(j); }
    for (const j of ink) O[j] = inkOf(O[j]);
    hyEdge(O, W, Hh);
    // cut down to what is painted: every later step (depth, wounds, tints) goes over each pixel of the picture
    let bx0 = W, bx1 = 0, by0 = Hh, by1 = 0; for (let y = 0, j = 0; y < Hh; y++) for (let x = 0; x < W; x++, j++) if (O[j]) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; by1 = y; }
    const cut = [bx0 - 1, by0 - 1, bx1 - bx0 + 3, by1 - by0 + 3], [cx0, cy0, cw, ch] = cut, c = document.createElement('canvas'); c.width = cw; c.height = ch; const g2 = c.getContext('2d', { willReadFrequently: true }), im = g2.createImageData(cw, ch), I2 = new Uint32Array(im.data.buffer);
    for (let y = by0; y <= by1; y++) I2.set(O.subarray(y * W + bx0, y * W + bx1 + 1), (y - cy0) * cw + 1);
    if (A.recording()) { const L = new ImageData(cw, ch), q = new Uint32Array(L.data.buffer); for (const l of drawHydra(pose, tier, n, cut)) { A.part(g2, l.name, l.o); for (let i = 0; i < l.i.length; i++) q[l.i[i]] = l.v[i] === q[l.i[i]] ? (l.v[i] ^ 0x010000) >>> 0 : l.v[i]; g2.putImageData(L, 0, 0); } A.part(g2, null); } // (asked for again part by part)
    g2.putImageData(im, 0, 0);
    const top = S.necks[0], f = frame(c, (bx + OX) * k - cx0, (gy + OY) * k - cy0, (gy - 20) * k, { x: (top.hx + 7 + OX) * k - cx0, y: (top.hy + 5 + OY) * k - cy0, r: 16 * k }); f._cut = cut; f.ragNeck = (94 + OX) * k - cx0; // (its necks and heads fall together)
    return f;
  }
  const body0 = '#2a6656';
  // the dragons' edges: a warm rim along the top, a darker foot; and one dark outline all round (one colour, so js/turn.js can tell it from the skin, in the gaps between the heads too)
  function hyEdge(O, w, h) { const src = O.slice(), lift = (v, k, a, b, c) => (0xff000000 | ((((v >>> 16) & 255) * (1 - k) + c * k) << 16) | ((((v >>> 8) & 255) * (1 - k) + b * k) << 8) | ((v & 255) * (1 - k) + a * k)) >>> 0;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const u = y > 0 ? src[i - w] : 0, d = y < h - 1 ? src[i + w] : 0, l = x > 0 ? src[i - 1] : 0, r = x < w - 1 ? src[i + 1] : 0;
      if (src[i]) { if (!u || (!l && !(y > 0 && x > 0 && src[i - w - 1]))) O[i] = lift(src[i], 0.24, 255, 240, 200); else if (!d) O[i] = lift(src[i], 0.22, 16, 8, 22); continue; }
      if (u || d || l || r) O[i] = 0xff1a180e; } }
  // its parts for the turning system (js/turn.js), from the farthest to the nearest: seen from the front the necks fan out to
  // either side, the middle one straight ahead. hyOrder: which sheet each group is painted on, and how many there are
  const hyOrder = (n) => memoC('HYO' + n, () => { const Z = HYN.slice(0, n).map((N, i) => [N.z, i]).sort((a, b) => a[0] - b[0]), L = [], at = new Uint8Array(40), nk = (i) => { at[10 + 3 * i] = L.length; L.push(['neck', i]); at[11 + 3 * i] = at[12 + 3 * i] = L.length; L.push(['head', i]); }, put = (name, ...g) => { for (const q of g) at[q] = L.length; L.push([name, -1]); };
    for (const [z, i] of Z) if (z < -2) nk(i); put('legF', 3, 4); put('body', 1, 2); put('spine', 7); for (const [z, i] of Z) if (Math.abs(z) <= 2) nk(i); put('legN', 5, 6); for (const [z, i] of Z) if (z > 2) nk(i); return { L, at, n: L.length }; });
  function hyLayers(PO, N, W, HD, k, shade, [cx, cy, cw]) { const out = [], H = HY.H;
    PO.L.forEach(([name, i], q) => { let o; if (i >= 0) { const d = HD[i], z = d.e.N.z, sd = z < -2 ? -0.2 : z > 2 ? 0.2 : 0.02, zp = d.e.N.y * d.len; o = name === 'neck' ? { z: sd, out: d.e.N.y, root: [d.root[0] - cx, d.root[1] - cy] } : { z: sd, zp };
        if (name === 'head' && i < 2) for (const e of [-1, 1]) out.push({ name: 'eyes', o: { z: sd, zp: zp + e * Math.max(1.6, 3 * k), t: 0.5 }, i: Uint32Array.of((d.eye[1] - cy) * cw + d.eye[0] - cx), v: Uint32Array.of(hyRGB(HPAL.eye)) }); }
      const I = [], V = [], o0 = q * N; for (let j = 0; j < N; j++) if (H[o0 + j] > -1e8) { I.push(((j / W | 0) - cy) * cw + j % W - cx); V.push(shade(o0 + j)); } out.push({ name, o: o || {}, i: Uint32Array.from(I), v: Uint32Array.from(V) }); });
    return out; }
  const HYDRA_HEADS = [3, 4, 5], HYDRA_KEYS = ['hydra', 'hydra_h1', 'hydra_h2', 'hydra_h3', 'hydra_h4', 'hydra_h5', 'hydra_h6', 'hydra_h7'];
  if (G.Turn) G.Turn.set(HYDRA_KEYS, { max: 80 });
  const hydraFrame = (pose, tier, n) => cached(`h|${n}|${tier}|${hyKey(pose)}`, () => { const f = drawHydra(pose, tier, n); Object.defineProperty(f, '_src', { value: { key: 'hydra_h' + n, tier, pose: Object.assign({ tier }, pose) }, enumerable: false, writable: true });
    let L, skip = noting() && !A.recording(); Object.defineProperty(f, '_lay', { enumerable: false, configurable: true, set: (v) => { L = v; }, get: () => { if (skip) { skip = false; return null; } return L === undefined ? (L = drawHydra(pose, tier, n, f._cut)) : L; } }); return f; }); // (its layers are made only if it is ever seen turned)
  // ---- alive: which frame it shows at this moment (G.unitFrame asks, js/fx.js) ----
  // Standing, its necks weave and its heads hiss, blink and look about on a loop of their own; walking, the stride has sixteen
  // steps; before a blow lands the heads draw back, then they go in one after another and take their time coming home. Seen
  // turned (js/turn.js makes each of those pictures from the side view) it moves in half as many steps.
  function hydraLive(u, time, S) {
    const s = S.walk[0]._src, n = s.key === 'hydra' ? HYDRA_HEADS[s.tier - 1] : +s.key.slice(7), m = u._mo;
    hydraWarm(n, s.tier);
    const now = u._hyC != null ? u._hyC : time || 0, e = u._hy || (u._hy = { t: now, sw: 0, hit: -1, i0: now - (((u.x * 0.37 + u.y * 0.61) % 3) + 3), all: 0 }), dt = now - e.t; e.t = now; if (dt < 0 || dt > 1) e.i0 += dt; // (another clock)
    const sw = u.swing || 0, half = m && m.spr === S && G.Turn && (!G.turnMode || G.turnMode() === 'solid') && G.Motion.headOf(u, null)[1] ? 2 : 1;
    // turned, a frame is shown once its depth has been worked out (some milliseconds, done in an idle moment); till then a plain one stands in
    const get = (p, by) => { const f = hydraFrame(p, s.tier, n); if (half < 2 || f._sol || !by || f === by || typeof requestIdleCallback !== 'function') return f; if (!f._ask) { f._ask = 1; hyQ.unshift(() => hySolid(f)); hydraPump(); } return by; };
    if (u.tailWhip > 0 || (m && (m.spinOn || m.twOn || m.rollOn))) { e.hit = -1; e.sw = sw; return S.walk[0]; } // (spun round: the body turns, the pose holds)
    if (u.grab && !u.grab.carry && u.grab.ph !== 'slam' && u.grab.ph !== 'throw') { e.hit = -1; e.sw = sw; return get({ grip: (now * 9 | 0) % 2 }, S.atk[0]); }
    if (sw > e.sw + 0.02) { e.hit = 0; e.all = u._hyAll || 0; u._hyAll = 0; } else if (e.hit >= 0) e.hit += Math.max(0, Math.min(0.1, dt)); e.sw = sw;
    const mv = u.walkVis != null ? u.walkVis : u.moving;
    if (e.hit >= 0) { const q = Math.floor(e.hit / HY.AT); if (q >= HY.NA || (mv && q > 7 && !(sw > 0))) { e.hit = -1; e.i0 = now; } else return get({ hit: half > 1 && q > 6 ? q - (q & 1) : q, atkVar: e.all ? 'all' : u.atkVar === 'odd' || u.atkVar === 'even' ? u.atkVar : undefined }, q < 2 ? S.atk[0] : q < 6 ? S.atk[1] : S.walk[0]); }
    const an = m && m.spr === S ? m.ant : 0; if (an > 0.12) return get({ coil: an > 0.8 ? 1 : an > 0.45 ? 0.7 : 0.35 }, S.atk[0]);
    if (mv) { const w = ((u.anim % 4) + 4) % 4; return get({ walk: half > 1 ? Math.floor(w * 2) / 2 : Math.floor(w * 4) / 4, gait: 1 }, S.walk[w | 0]); }
    const j = ((Math.floor((now - e.i0) / HY.IT) % HY.NI) + HY.NI) % HY.NI; return get({ idle: j - j % half }, S.walk[0]);
  }
  const hydraLimp = (S) => { const s = S.walk[0]._src; return hydraFrame({ limp: true }, s.tier, s.key === 'hydra' ? HYDRA_HEADS[s.tier - 1] : +s.key.slice(7)); };
  // its frames are painted ahead in idle moments (from when it is first seen), a few ms at a time, so a fight finds them ready
  const HYW = new Set(), hyQ = []; let hyOn = false;
  const hySolid = (f) => { if (!f._sol) { f._sol = 1; if (G.Turn && (!G.turnMode || G.turnMode() === 'solid')) G.Turn.solid(f); } };
  function hydraPump() { if (hyOn || !hyQ.length) return; hyOn = true;
    requestIdleCallback((dl) => { hyOn = false; const t1 = performance.now() + Math.min(7, dl.timeRemaining ? dl.timeRemaining() : 4) - 2; do { const q = hyQ.shift(); if (typeof q === 'function') q(); else if (q) hydraFrame(...q); } while (hyQ.length && performance.now() < t1); hydraPump(); }, { timeout: 300 }); }
  function hydraWarm(n, tier) { const id = n + '|' + tier; if (HYW.has(id) || typeof requestIdleCallback !== 'function') return; HYW.add(id); if (n !== HYDRA_HEADS[tier - 1]) return; // (other head counts as they come)
    const P = [], R = []; for (let i = 0; i < HY.NI; i++) (i % 2 ? R : P).push({ idle: i }); for (let i = 0; i < 4; i += 0.25) (i * 2 % 1 ? R : P).push({ walk: i, gait: 1 }); for (const c of [0.35, 0.7, 1]) P.push({ coil: c });
    for (const v of [undefined, 'odd', 'even']) for (let i = 0; i < HY.NA; i++) (v || (i > 6 && i % 2) ? R : P).push({ hit: i, atkVar: v });
    for (const p of P) hyQ.push([p, tier, n]); for (const p of R) hyQ.push([p, tier, n]); for (const p of P) hyQ.push(() => hySolid(hydraFrame(p, tier, n))); hydraPump(); }
  for (let n = 1; n <= 7; n++) A.register('hydra_h' + n, (pose, tier) => hydraFrame(pose, tier, n), { atkVars: ['odd', 'even'], live: hydraLive, limp: hydraLimp });
  A.register('hydra', (pose, tier) => hydraFrame(pose, tier, HYDRA_HEADS[tier - 1]), { atkVars: ['odd', 'even'], live: hydraLive, limp: hydraLimp });

  // ---------------------------------------------------------------------------------------------
  // REPTILIAN BIPEDS: kobolds and dragonfolk (digitigrade legs, tail, snout, gear by tier)
  // ---------------------------------------------------------------------------------------------
  const STEEL = '#aab2be', IRON = '#7a808a', LEATHER = '#7a4c28', DLEATHER = '#5a3820', GOLD = '#e2b444', CLOTH_R = '#9a2a26';
  // drawn with the dragons' hue-shifted ramps and part contours, so limbs, jaw and gear read as separate shaded forms
  function biped(sp, pose, tier) { const keep = TONES; TONES = tonesHS; try { return biped0(sp, pose, tier); } finally { TONES = keep; } }
  function biped0(sp, pose, tier) {
    const T = tier, h = Math.round(sp.h * 1.15 * G.SCALE), u = h / 16, b = sp.build || 1;
    const W = Math.ceil(h * 2.8), H = Math.ceil(h * 2.05), [c, g] = A.canvas(W, H), P = A.pen(g);
    const cx = W * 0.46, fy = Math.round(h * 1.86);
    const thr = pose.throw || 0, ph = pose.walk || 0, sw = thr ? (thr === 2 ? 0.95 : 0.7) : Math.sin(ph * Math.PI / 2), bob = thr ? 0 : Math.abs(Math.cos(ph * Math.PI / 2)) * 0.6 * u; // thr: a throw (battle.js throwAct)
    const skin = sp.skin, sk = tones(skin), skD = SH(skin, -0.3), OLK = olOf(skin), LF = sw * 1.7 * u + 1.15 * u, LB = -LF; // LF, LB: the near and far foot's stride, braced apart at rest
    const hipY = fy - 6 * u - bob, tTop = hipY - 6.2 * u, tW = 4.8 * u * b;
    const lean = thr ? (thr === 1 ? -0.6 * u : 1.3 * u) : pose.atk === 2 ? 1.2 * u : pose.atk === 1 ? -0.8 * u : 0;
    const trunk = (g, P) => {
    const tor = (gg) => gg.ellipse(cx + lean * 0.6, tTop + 3.2 * u, tW * 0.62, 3.8 * u, 0.12, 0, Math.PI * 2);
    vol(g, tor, sk, 0.7 * u, OLK);
    g.save(); g.beginPath(); tor(g); g.clip(); vol(g, ell(cx + tW * 0.35 + lean * 0.6, tTop + 3.8 * u, tW * 0.32, 3.4 * u), tones(sp.belly), 0.3 * u);
    g.strokeStyle = SH(sp.belly, -0.3); g.lineWidth = Math.max(0.6, 0.3 * u); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(cx + tW * 0.1 + lean, tTop + (1.6 + i * 1.5) * u); g.lineTo(cx + tW * 0.6 + lean, tTop + (1.8 + i * 1.5) * u); g.stroke(); } g.restore();
    if (sp.armor) sp.armor(T, g, P, { cx: cx + lean * 0.6, tTop, tW, hipY, u });
    };
    frontRows(g, tW * 0.56, trunk);
    const mk = (nm, o) => A.part(g, nm, o);
    const leg = (o, far) => {
      const col = far ? SH(skin, -0.22) : skin, hx0 = cx + o * 0.4, knee = [hx0 + 1.4 * u + o * 0.5, hipY + 2.6 * u], hock = [hx0 - 0.6 * u + o * 0.8, fy - 1.6 * u], foot = [hx0 + 1.2 * u + o, fy - 0.4 * u];
      tube(g, [[hx0, hipY], knee, hock, foot], 1.75 * u * b, 0.95 * u, col, 0.45 * u, far ? null : SH(skin, -0.6)); if (!far) vol(g, ell(hx0 + 0.5 * u, hipY + 0.9 * u, 1.9 * u * b, 2 * u, 0.5), tones(col), 0.5 * u); // the haunch
      for (let i = 0; i < 3; i++) P.l(foot[0] + i * 0.7 * u, foot[1], foot[0] + (0.8 + i * 0.7) * u, fy, Math.max(1, 0.5 * u), '#e8dcc0');
      if (sp.greaves && T >= 3) vol(g, ell(hock[0] + 0.4 * u, hock[1] - 0.8 * u, 1.1 * u, 1.6 * u), tones(STEEL), 0.3 * u);
      else if (sp.greaves && T >= 2) P.l(hock[0], hock[1] - 1.8 * u, hock[0] + 0.4 * u, hock[1], Math.max(1, 1.2 * u), DLEATHER);
    };
    // front to back: the far arm and its shield, the far leg, the tail and cape, the near leg, the trunk, the head, the near arm
    const shd = sp.shield && !thr && sp.shield(T), shY = tTop + 1.2 * u, armL = 4.6 * u; mk('armF', { out: 0.35, root: [cx - tW * 0.35 + lean, shY] });
    { const bx = cx - tW * 0.35 + lean, pts = thr === 1 ? [[bx, shY], [bx + armL * 0.5, shY - 0.2 * u], [bx + armL * 0.95, shY - 1.3 * u]] : thr === 2 ? [[bx, shY], [bx - armL * 0.35, shY + armL * 0.45], [bx - armL * 0.6, shY + armL * 0.82]] // (a throw: the free arm points the way, then swings back)
        : shd ? [[bx, shY], [bx + armL * 0.45, shY + armL * 0.4], [bx + armL * 1.1, shY + armL * 0.58]] // (held out ahead, behind its shield)
        : [[bx, shY], [bx - sw * 1.2 * u, shY + armL * 0.55], [cx - tW * 0.3 + lean - sw * 2 * u, shY + armL]];
      tube(g, pts, 1.3 * u * b, 0.9 * u, skD, 0.3 * u); }
    const drawShield = () => { if (!shd) return; mk('shieldF', { z: -0.8, t: 1.3 }); const sx = cx + tW * 0.74 + lean, sy = shY + armL * 0.6; vol(g, ell(sx, sy, shd.r * u * 0.8, shd.r * u), tones(shd.col), 0.4 * u); P.e(sx, sy, shd.r * u * 0.35, shd.r * u * 0.42, shd.boss || IRON);
      if (shd.rim) { g.strokeStyle = shd.rim; g.lineWidth = Math.max(1, 0.5 * u); g.beginPath(); g.ellipse(sx, sy, shd.r * u * 0.8, shd.r * u, 0, 0, 7); g.stroke(); } };
    drawShield(); mk('legF'); leg(LB, true);
    mk('tail');
    tube(g, curve([cx - 1.5 * u, hipY - u], [cx - 6 * u, hipY + 2 * u + sw * u], [cx - 9.5 * u, fy - 0.6 * u], 10), 1.9 * u * b, 0.5 * u, SH(skin, -0.12), 0.5 * u); // tail
    for (let i = 0; i < 4; i++) { const t = 0.12 + i * 0.2, q = 1 - t, tx = q * q * (cx - 1.5 * u) + 2 * q * t * (cx - 6 * u) + t * t * (cx - 9.5 * u), ty = q * q * (hipY - u) + 2 * q * t * (hipY + 2 * u + sw * u) + t * t * (fy - 0.6 * u); P.p([[tx - 0.3 * u, ty - 1.2 * u * (1 - t * 0.5)], [tx - 1.5 * u, ty - 2.6 * u * (1 - t * 0.5)], [tx + 1 * u, ty - 1.5 * u * (1 - t * 0.5)]], SH(skin, -0.38)); } // ridge spines down the tail
    mk('cape', { zs: 3, t: tW * 0.6 }); if (T >= 3 && sp.cape) vol(g, poly([[cx - tW * 0.4 + lean, tTop + u], [cx + tW * 0.2 + lean, tTop + u], [cx - tW * 0.4, fy - 0.6 * u], [cx - tW - 2 * u + sw * u, fy - 1.4 * u]]), tones(sp.cape), 0.6 * u);
    mk('legN'); leg(LF, false); mk('torso');
    trunk(g, P);
    const a = pose.atk === 1 ? -2.3 : pose.atk === 2 ? 0.45 : -0.85 + sw * 0.2;
    const up = thr === 1 || (!thr && pose.atk === 1), aa = up ? -2.0 : thr === 2 ? 0.2 : a + 1.2, // (up: the near arm raised beside the head, which goes on after it)
      fsx = cx + tW * 0.14 + lean, handX = fsx + Math.cos(aa) * armL * 0.95, handY = shY + Math.sin(aa) * armL * 0.95; // (a throw: hand up behind the head, then whipped through)
    const drawFront = () => { const dN = 0.35 * Math.hypot(handX - fsx, handY - shY); mk('armN', up ? { z: 0.25 } : { out: 0.35, root: [fsx, shY] });
    tube(g, [[fsx, shY], [(fsx + handX) / 2 + 0.4 * u, (shY + handY) / 2 + 0.6 * u], [handX, handY]], 1.35 * u * b, 1 * u, skin, 0.4 * u, SH(skin, -0.6)); vol(g, ell(fsx, shY + 0.2 * u, 1.65 * u * b, 1.5 * u * b), tones(skin), 0.4 * u); // the shoulder over the arm
    if (sp.bracer && T >= 2) vol(g, ell((fsx + handX * 2) / 3, (shY + handY * 2) / 3, 1.1 * u, 1.1 * u), tones(T >= 3 ? STEEL : LEATHER), 0.2 * u);
    mk('weaponN', up ? { z: 0.25 } : { zp: dN }); if (!pose.unarmed && thr !== 2 && sp.weapon) sp.weapon(T, g, P, { x: handX, y: handY, a: thr === 1 ? (sp.weapon === W8.spear ? -0.18 : -2.75) : a, u, pose }); };

    if (up) drawFront(); // (cocked back: the arm behind the head)
    const hr = 2.3 * u * (sp.head || 1), hx = cx + 1.4 * u + lean, hy = tTop - hr * 0.86, open = pose.atk === 2 ? 1 : 0, sn = sp.snout || 1;
    frontEyes(g, hx + hr * 1.12, hy - hr * 0.52, hr * 0.38, sp.eye, 1, [Math.round(hx + hr * 0.45) + 2, skin, hr * 0.95 + 0.8]);
    if (sp.horn) { mk('horn', { z: 0.001, zp: hr * 0.42, out: 0.45, root: [hx - hr * 0.5, hy - hr * 0.6] }); hornC(g, P, [hx - hr * 0.5, hy - hr * 0.6], [hx - hr * 1.3, hy - hr * 1.1], [hx - hr * (1.9 + T * 0.25), hy - hr * (0.7 + T * 0.15)], Math.max(0.8, 0.55 * u), sp.horn);
      if (T >= 2) hornC(g, P, [hx - hr * 0.4, hy - hr * 0.1], [hx - hr * 1.1, hy], [hx - hr * 1.6, hy + hr * 0.4], Math.max(0.7, 0.4 * u), sp.horn); }
    mk('head', { zs: 1.3 }); vol(g, poly([[hx, hy + hr * 0.3], [hx + hr * 2 * sn, hy + hr * 0.5 + open * hr * 0.5], [hx + hr * 1.8 * sn, hy + hr * 0.9 + open * hr * 0.7], [hx, hy + hr * 0.9]]), [SH(skin, -0.45), SH(skin, -0.25)], 0.2 * u);
    mk('neck'); tube(g, [[cx + lean * 0.6, tTop + 1.2 * u], [hx - hr * 0.2, hy + hr * 0.4]], 1.7 * u * b, 1.4 * u * b, SH(skin, -0.1), 0.4 * u);
    mk('head'); vol(g, ell(hx, hy, hr, hr * 0.9), sk, 0.45 * u, SH(skin, -0.6));
    vol(g, poly([[hx + hr * 0.2, hy - hr * 0.7], [hx + hr * 2.1 * sn, hy - hr * 0.1], [hx + hr * 2.2 * sn, hy + hr * 0.4], [hx + hr * 0.2, hy + hr * 0.6]]), sk, 0.35 * u); vol(g, ell(hx + hr * 0.1, hy, hr * 0.8, hr * 0.68), sk, 0.4 * u); // (the cheek runs into the snout)
    P.l(hx + hr * 0.35, hy - hr * 0.62, hx + hr * 1.1, hy - hr * 0.6, 1, SH(skin, -0.4)); // the brow ridge
    P.l(hx + hr * 0.5, hy + hr * 0.5, hx + hr * 2 * sn, hy + hr * 0.42, 1, SH(skin, -0.5)); // the long mouth
    P.px(hx + hr * 2 * sn, hy - hr * 0.05, SH(skin, -0.6));
    for (let i = 0; i < 3; i++) P.px(hx + hr * (0.9 + i * 0.4) * sn, hy + hr * 0.6, '#f4ecd8');
    { const X = Math.round(hx + hr * 0.45), Y = Math.round(hy - hr * 0.3); P.px(X, Y, sp.eye); P.px(X + 1, Y, '#140808'); } // yellow behind, pupil in front
    if (sp.helm) sp.helm(T, g, P, { hx, hy, hr, u });
    if (!up) drawFront();
    g.setTransform(1, 0, 0, 1, 0, 0);
    A.finish(c, { seed: h * 13 + T * 5 + (pose.walk || 0), noise: 0.05, grad: 0.08 });
    const fr = frame(c, cx, fy, h, { x: hx + hr * 0.8, y: hy, r: hr * 1.9 }); fr.hand = [handX - cx, handY - fy];
    { // where the body bends, for the ragdoll (js/ragdoll.js): relative to the feet anchor (digitigrade: the hock rides with the shin)
      const rl = (x, y) => [x - cx, y - fy], legJ = (o) => { const hx0 = cx + o * 0.4; return [rl(hx0, hipY), rl(hx0 + 1.4 * u + o * 0.5, hipY + 2.6 * u), rl(hx0 + 1.2 * u + o, fy - 0.6 * u)]; };
      const [jhB, jkB, jfB] = legJ(LB), [jhF, jkF, jfF] = legJ(LF), bx = cx - tW * 0.35 + lean;
      fr.joints = { neck: rl(cx + lean * 0.6 + 0.6 * u, tTop + 0.4 * u), pelvis: rl(cx + lean * 0.3, hipY), head: rl(hx + hr * 0.3, hy), hr: hr * 1.15, tw: tW * 0.6, aw: 0.7 * u * b, lw: 0.85 * u * b,
        shF: rl(fsx, shY), elF: rl((fsx + handX) / 2 + 0.4 * u, (shY + handY) / 2 + 0.6 * u), haF: rl(handX, handY),
        shB: rl(bx, shY), elB: rl(bx - sw * 1.2 * u, shY + armL * 0.55), haB: rl(cx - tW * 0.3 + lean - sw * 2 * u, shY + armL),
        hipF: jhF, knF: jkF, ftF: jfF, hipB: jhB, knB: jkB, ftB: jfB };
      if (!pose.unarmed && thr !== 2 && sp.weapon && sp.weapon !== W8.sling) { const wa = thr === 1 ? (sp.weapon === W8.spear ? -0.18 : -2.75) : a; fr.joints.wpn = { at: rl(handX, handY), dir: [Math.cos(wa), Math.sin(wa)], w: 0.6 * u }; } }
    return fr;
  }
  const W8 = {
    spear: (T, g, P, w) => { const { x, y, a, u } = w, dx = Math.cos(a), dy = Math.sin(a), L = [10, 11, 12][T - 1] * u;
      P.l(x - dx * 3 * u, y - dy * 3 * u, x + dx * L, y + dy * L, Math.max(1, 0.7 * u), T >= 3 ? '#5a4030' : '#8a6238');
      const tx = x + dx * L, ty = y + dy * L;
      if (T === 1) { // a knapped flint head lashed on with cord: grey stone, a pale chipped edge, a dark facet
        const at = (f, s) => [tx + dx * f * u - dy * s * u, ty + dy * f * u + dx * s * u];
        P.p([at(-1.2, -1.1), at(-0.2, -1.3), at(3.2, 0), at(-0.2, 1.3), at(-1.2, 1.1)], '#6e6a72'); // the blade
        P.p([at(-0.6, -0.9), at(2.6, 0), at(-0.4, -0.1)], '#a8a4ae'); P.l(...at(-0.6, -1.1), ...at(2.9, -0.1), Math.max(0.6, 0.45 * u), '#d4d0d8'); // lit facet + chipped edge
        P.l(...at(-1.5, -0.9), ...at(-1.5, 0.9), Math.max(1, 0.7 * u), '#c0a066'); } // the binding
      else if (T === 2) { P.p([[tx - dy * u, ty + dx * u], [tx + dx * 3 * u, ty + dy * 3 * u], [tx + dy * u, ty - dx * u]], '#e8dcc0'); P.l(tx - dx * 1.5 * u, ty - dy * 1.5 * u, tx - dx * 1.5 * u + dy * 1.8 * u, ty - dy * 1.5 * u - dx * 1.8 * u, Math.max(1, 0.5 * u), '#c0402a'); }
      else { P.p([[tx - dy * 1.2 * u, ty + dx * 1.2 * u], [tx + dx * 3.6 * u, ty + dy * 3.6 * u], [tx + dy * 1.2 * u, ty - dx * 1.2 * u]], '#e4e8ee'); vol(g, ell(tx - dx * 0.6 * u + dy * 1.6 * u, ty - dy * 0.6 * u - dx * 1.6 * u, 1.4 * u, 1.9 * u, a), tones(STEEL), 0.2 * u); } },
    sling: (T, g, P, w) => { const { x, y, u, pose } = w, sx = x + (pose.atk === 1 ? -2 * u : 2 * u), sy = y + 2.4 * u;
      P.l(x, y, sx, sy, Math.max(1, 0.4 * u), T >= 2 ? '#6a4020' : '#a08050'); vol(g, ell(sx, sy, 0.9 * u, 0.9 * u), tones(T >= 3 ? '#ff8a2a' : '#8a8a90'), 0.1 * u);
      if (T >= 3) P.l(x, y, sx - 1.6 * u, sy + 0.4 * u, Math.max(1, 0.4 * u), '#6a4020'); },
    sword: (T, g, P, w) => { const { x, y, a, u } = w, dx = Math.cos(a), dy = Math.sin(a), L = [5.5, 7, 10][T - 1] * u, wd = [0.9, 1, 1.5][T - 1] * u;
      P.l(x - dx * u, y - dy * u, x + dx * L, y + dy * L, Math.max(1, wd), T >= 3 ? '#dfe6f0' : '#cfd4dc');
      if (T >= 3) P.l(x + dx * 2 * u, y + dy * 2 * u, x + dx * (L - u), y + dy * (L - u), 1, '#ff9a3a');
      P.l(x - dy * 1.6 * u, y + dx * 1.6 * u, x + dy * 1.6 * u, y - dx * 1.6 * u, Math.max(1, 0.7 * u), T >= 3 ? GOLD : '#8a6a30'); },
  };
  const KOBOLD = { h: 12, skin: '#c8683a', belly: '#e6b07a', eye: '#ffe04a', horn: '#e6dcc0', head: 1.15, snout: 1.05, build: 0.95, greaves: true, bracer: true,
    armor: (T, g, P, o) => { const { cx, tTop, tW, hipY, u } = o;
      if (T === 1) { vol(g, poly([[cx - tW * 0.5, hipY - u], [cx + tW * 0.5, hipY - u], [cx + tW * 0.3, hipY + 2 * u], [cx - tW * 0.5, hipY + 2.2 * u]]), tones('#6a4a2a'), 0.2 * u); for (let i = 0; i < 3; i++) P.px(cx - u + i * u, tTop + 1.2 * u, '#efe6d0'); }
      if (T === 2) { g.strokeStyle = DLEATHER; g.lineWidth = Math.max(1, 0.9 * u); g.beginPath(); g.moveTo(cx - tW * 0.5, tTop + 0.6 * u); g.lineTo(cx + tW * 0.5, hipY - u); g.moveTo(cx + tW * 0.4, tTop + 0.6 * u); g.lineTo(cx - tW * 0.5, hipY - u); g.stroke();
        for (let i = 0; i < 4; i++) P.px(cx - tW * 0.3 + i * tW * 0.2, tTop + (1 + i * 1.2) * u, '#d8d8d8'); vol(g, poly([[cx - tW * 0.5, hipY - u], [cx + tW * 0.5, hipY - u], [cx + tW * 0.4, hipY + 2 * u], [cx - tW * 0.5, hipY + 2 * u]]), tones(LEATHER), 0.2 * u); }
      if (T === 3) { g.save(); g.beginPath(); g.ellipse(cx, tTop + 3.2 * u, tW * 0.64, 3.9 * u, 0.12, 0, 7); g.clip(); vol(g, (gg) => gg.rect(cx - 9 * u, tTop - u, 18 * u, 9 * u), tones(IRON), 0.4 * u);
        g.strokeStyle = SH(IRON, -0.4); g.lineWidth = Math.max(0.6, 0.3 * u); for (let r = 0; r < 5; r++) for (let q = 0; q < 5; q++) { g.beginPath(); g.arc(cx - tW * 0.6 + q * 1.4 * u + (r % 2) * 0.7 * u, tTop + (0.8 + r * 1.3) * u, 0.7 * u, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke(); } g.restore();
        vol(g, poly([[cx - tW * 0.55, hipY - 0.6 * u], [cx + tW * 0.55, hipY - 0.6 * u], [cx + tW * 0.5, hipY + 2.4 * u], [cx - tW * 0.55, hipY + 2.4 * u]]), tones(CLOTH_R), 0.2 * u); } },
    helm: (T, g, P, o) => { const { hx, hy, hr, u } = o; if (T >= 3) { vol(g, (gg) => gg.ellipse(hx - hr * 0.1, hy - hr * 0.35, hr * 1.1, hr * 0.8, 0, Math.PI, Math.PI * 2), tones(STEEL), 0.3 * u); hornC(g, P, [hx + hr * 0.2, hy - hr * 0.9], [hx + hr * 0.6, hy - hr * 1.8], [hx + hr * 1.3, hy - hr * 2.1], Math.max(0.8, 0.5 * u), '#efe6d0'); } },
    shield: (T) => (T === 2 ? { r: 2.2, col: '#8a6a40', boss: '#c8b890' } : null),
  };
  if (G.Turn) G.Turn.set(['kobold', 'kobold_lancer', 'kobold_sling', 'dragonfolk'], { max: 80, legN: { z: 0.85 }, legF: { z: -0.85 } });
  A.register('kobold', (pose, tier) => biped(Object.assign({}, KOBOLD, { weapon: W8.spear }), pose, tier), { throwPose: true });
  A.register('kobold_lancer', (pose, tier) => biped(Object.assign({}, KOBOLD, { h: 13.5, weapon: W8.spear, shield: () => null }), pose, tier), { throwPose: true }); // the drake rider on foot: a bigger, bolder kobold
  const KSLING = Object.assign({}, KOBOLD, { skin: '#b85a34', shield: null,
    armor: (T, g, P, o) => { const { cx, tTop, tW, hipY, u } = o;
      vol(g, poly([[cx - tW * 0.5, hipY - u], [cx + tW * 0.5, hipY - u], [cx + tW * 0.3, hipY + 2 * u], [cx - tW * 0.5, hipY + 2.2 * u]]), tones(T >= 2 ? LEATHER : '#7a6a4a'), 0.2 * u);
      if (T >= 2) { vol(g, ell(cx, tTop + 3 * u, tW * 0.55, 2.8 * u), tones(LEATHER), 0.3 * u); for (let i = 0; i < 5; i++) P.px(cx - tW * 0.35 + i * tW * 0.18, tTop + 2.4 * u + (i % 2) * u, '#d8d8d8'); vol(g, ell(cx - tW * 0.5, hipY, 1.4 * u, 1.6 * u), tones(DLEATHER), 0.2 * u); }
      if (T >= 3) { vol(g, ell(cx - tW * 0.2, tTop + 0.8 * u, 2.4 * u, 1.6 * u), tones(STEEL), 0.3 * u); g.strokeStyle = '#4a2a14'; g.lineWidth = Math.max(1, 0.8 * u); g.beginPath(); g.moveTo(cx - tW * 0.5, tTop + 0.5 * u); g.lineTo(cx + tW * 0.5, hipY - u); g.stroke(); for (let i = 0; i < 3; i++) P.e(cx - tW * 0.2 + i * 1.6 * u, tTop + (1.6 + i * 1.4) * u, 0.6 * u, 0.6 * u, '#ff9a2a'); } },
    helm: (T, g, P, o) => { const { hx, hy, hr, u } = o; if (T >= 2) vol(g, (gg) => gg.ellipse(hx - hr * 0.1, hy - hr * 0.4, hr * 1.05, hr * 0.7, 0, Math.PI, Math.PI * 2), tones(LEATHER), 0.3 * u);
      if (T >= 3) { P.e(hx + hr * 0.5, hy - hr * 0.45, hr * 0.42, hr * 0.38, '#c89a3a'); P.e(hx + hr * 0.5, hy - hr * 0.45, hr * 0.26, hr * 0.24, '#8ad8ff'); } },
    weapon: W8.sling });
  A.register('kobold_sling', (pose, tier) => biped(KSLING, pose, tier));
  const DFOLK = { h: 16.5, skin: '#a24a2a', belly: '#e0a868', eye: '#ffd23a', horn: '#e8dcc0', head: 1.08, snout: 0.95, build: 1.15, greaves: true, bracer: true, cape: CLOTH_R,
    armor: (T, g, P, o) => { const { cx, tTop, tW, hipY, u } = o, plate = T >= 3 ? STEEL : T >= 2 ? '#6a4224' : '#b08a5a';
      vol(g, (gg) => gg.ellipse(cx, tTop + 3.1 * u, tW * 0.6, 3.6 * u, 0.12, 0, 7), tones(plate), 0.5 * u);
      if (T === 2) for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) P.px(cx - tW * 0.3 + q * tW * 0.3, tTop + (1.4 + r * 1.8) * u, '#e0e0e0');
      if (T >= 3) { P.l(cx - tW * 0.5, tTop + 2 * u, cx + tW * 0.5, tTop + 2.4 * u, Math.max(1, 0.4 * u), GOLD); vol(g, ell(cx + 0.4 * u, tTop + 3.6 * u, 1.5 * u, 1.5 * u), tones(GOLD), 0.2 * u); P.px(cx + 0.4 * u, tTop + 3.6 * u, '#c0302a'); }
      vol(g, ell(cx - tW * 0.42, tTop + 0.6 * u, 2.2 * u * (T >= 3 ? 1.25 : 1), 1.6 * u), tones(T >= 3 ? STEEL : T >= 2 ? DLEATHER : plate), 0.3 * u);
      vol(g, poly([[cx - tW * 0.55, hipY - u], [cx + tW * 0.55, hipY - u], [cx + tW * 0.45, hipY + 2.6 * u], [cx - tW * 0.55, hipY + 2.6 * u]]), tones(T >= 3 ? IRON : DLEATHER), 0.2 * u);
      P.l(cx - tW * 0.55, hipY - 0.6 * u, cx + tW * 0.55, hipY - 0.6 * u, Math.max(1, 0.6 * u), T >= 3 ? GOLD : '#3a2414'); },
    helm: (T, g, P, o) => { const { hx, hy, hr, u } = o; if (T >= 3) { vol(g, (gg) => gg.ellipse(hx, hy - hr * 0.3, hr * 1.1, hr * 0.85, 0, Math.PI * 0.95, Math.PI * 2.05), tones(STEEL), 0.3 * u); P.l(hx - hr * 0.6, hy - hr * 1.1, hx + hr * 0.4, hy - hr * 1.2, Math.max(1, 0.6 * u), GOLD); } },
    shield: (T) => (T === 2 ? { r: 3, col: '#7a4a2a', boss: '#b8bcc4', rim: '#4a4e56' } : null),
    weapon: W8.sword };
  A.register('dragonfolk', (pose, tier) => biped(DFOLK, pose, tier), { throwPose: true });

  // =============================================================================================
  // UNIT DATA
  // =============================================================================================
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});
  // the old placeholder dragonkind (sprite key 'dragon' stays registered above as the adult red art)
  delete G.UNITS.elder_dragon; delete G.UNITS.young_drake; delete G.UNITS.ashen_wyrm;
  if (G.CLASS_OF) { delete G.CLASS_OF.elder_dragon; delete G.CLASS_OF.young_drake; delete G.CLASS_OF.ashen_wyrm; }
  if (Array.isArray(G.TAMEABLE)) G.TAMEABLE = G.TAMEABLE.filter((k) => k !== 'young_drake');

  const DTM = [0.45, 1.5, 2.95], DRAD = [12, 20, 34];
  // per colour: stats, class, element, biomes, breath name and its per-tier texts
  const CHROMA = {
    red:   { n: 'Red', cls: 'brawler', hp: 470, atk: 34, armor: 50, el: 'fire', biomes: ['volcano', 'magma', 'throne'], ab: 'Fire Breath',
      desc: 'Takes wing and breathes a roaring cone of fire, setting everything in it ablaze.',
      up: ['T2 Young: a longer, hotter cone and longer burns.', 'T3 Adult: a vast inferno that leaves the ground burning.'] },
    white: { n: 'White', cls: 'tank', hp: 540, atk: 30, armor: 56, el: 'frost', biomes: ['tundra', 'grotto'], ab: 'Frost Breath',
      desc: 'Takes wing and exhales a freezing gale. Enemies chilled three times are frozen solid.',
      up: ['T2 Young: a wider gale that freezes faster.', 'T3 Adult: leaves fields of rime that chill and freeze whoever stands in them.'] },
    green: { n: 'Green', cls: 'mage', hp: 480, atk: 31, armor: 48, el: 'poison', biomes: ['forest', 'caves'], ab: 'Poison Breath',
      desc: 'Takes wing and breathes a cloud of choking gas. Poison stacks up to 3 times.',
      up: ['T2 Young: a bigger cloud with stronger poison.', 'T3 Adult: the gas lingers on the field as toxic clouds.'] },
    blue:  { n: 'Blue', cls: 'mage', hp: 480, atk: 33, armor: 50, el: 'lightning', biomes: ['caves', 'throne'], ab: 'Lightning Breath',
      desc: 'Takes wing and spits a storm of lightning: bolts stun and arc to nearby enemies.',
      up: ['T2 Young: more bolts and a longer storm.', 'T3 Adult: every bolt forks to another foe, and storm fields keep striking.'] },
    black: { n: 'Black', cls: 'assassin', hp: 470, atk: 33, armor: 48, el: 'acid', biomes: ['hell', 'styx'], ab: 'Acid Breath',
      desc: 'Takes wing and sprays caustic acid that melts armour (-15) and eats away at flesh.',
      up: ['T2 Young: a wider spray and stronger acid.', 'T3 Adult: leaves pools of acid that keep dissolving anyone in them.'] },
  };
  const U = {
    kobolds: { name: 'Kobold Spearmen', race: 'Dragonkind', cls: 'tank', rarity: 'common', count: 3, hp: 7, atk: 2, armor: 15,
      range: 14, speed: 33, aspd: 0.9, cost: 1, sprite: 'kobold', weapon: 'spear', foot: [2, 'claw'], resist: { fire: 0.25 }, biomes: ['caves', 'volcano'],
      ability: { id: 'firepot', mana: 50, name: 'Fire Pot', desc: 'Lobs a pot of oil that sets the ground ablaze.',
        up: ['T2: Bigger splash, double damage.', 'T3: A huge blaze that scorches a wide area.'] } },
    kobold_slingers: { name: 'Kobold Slingers', race: 'Dragonkind', cls: 'ranger', rarity: 'common', count: 3, hp: 5, atk: 1.8, armor: 5,
      range: 85, speed: 33, aspd: 1.2, cost: 1, sprite: 'kobold_sling', weapon: 'sling', ranged: true, kite: true, proj: 'rock', foot: [2, 'claw'], resist: { fire: 0.25 }, biomes: ['caves', 'volcano', 'magma'],
      ability: { id: 'kobold_pebbles', mana: 50, name: 'Pebble Storm', desc: 'Whirls its sling and looses a spray of 3 stones at nearby enemies.',
        up: ['T2: Looses 5 stones.', 'T3: Firestones: every stone sets its target burning.'] } },
    dragonfolk: { name: 'Dragonfolk', race: 'Dragonkind', cls: 'brawler', rarity: 'uncommon', count: 2, hp: 20, atk: 4.6, armor: 18,
      range: 10, speed: 30, aspd: 1.0, cost: 2, sprite: 'dragonfolk', weapon: 'sword', foot: [3, 'claw'], resist: { fire: 0.5 }, biomes: ['volcano', 'throne', 'magma'],
      ability: { id: 'dragonfolk_breath', mana: 55, name: 'Ember Breath', desc: 'Breathes a short cone of fire in front of it, burning everything caught.',
        up: ['T2: Raises its shield while breathing (+20 armour for 3s).', 'T3: Hotter flames scorch the ground, then it fights in a fury (+40% attack speed for 4s).'] } },
    drake_rider: { name: 'Drake Rider', race: 'Dragonkind', cls: 'brawler', rarity: 'rare', count: 1, hp: 80, atk: 9.5, armor: 30,
      range: 18, speed: 42, aspd: 1.1, cost: 3, sprite: 'drake_rider', weapon: 'spear', rad: [12, 12.5, 13.5], foot: [4, 'claw'], resist: { fire: 0.5 }, biomes: ['volcano', 'magma', 'tundra'],
      transform: { at: 0, into: 'drake_rider_foot', heal: 1 },
      ability: { id: 'drake_charge', mana: 60, name: 'Lance Charge', desc: 'Lowers its lance and charges, skewering its target for heavy damage and knocking it down. When the drake falls, its kobold leaps clear and fights on with the lance.',
        up: ['T2: The drake follows up with a gout of fire.', 'T3: Tramples everything in its path on the way in.'] } },
    drake_rider_foot: { name: 'Unhorsed Kobold', tierNames: ['Unhorsed Kobold', 'Unhorsed Lancer', 'Drakeless Knight'], race: 'Dragonkind', cls: 'brawler', rarity: 'rare', hidden: true, count: 1,
      hp: 22, atk: 6.2, armor: 25, range: 16, speed: 32, aspd: 1.05, cost: 3, sprite: 'kobold_lancer', weapon: 'spear', foot: [2, 'claw'], resist: { fire: 0.5 }, passive: 'dismounted',
      fromMount: { sprite: 'drake_mount', race: 'Dragonkind', body: 'quad', rad: 12, off: 8 } },
    wyvern: { name: 'Wyvern', race: 'Dragonkind', cls: 'brawler', rarity: 'epic', count: 1, hp: 130, atk: 12.5, armor: 18,
      range: 20, speed: 42, aspd: 1.1, cost: 4, sprite: 'wyvern', weapon: 'bite', fly: true, hover: true, poise: 60, rad: [14, 15, 16], foot: [5, 'claw'],
      onHit: { status: 'poison', dur: 3, chance: 0.6 }, resist: { poison: 1 }, biomes: ['forest', 'tundra', 'caves'],
      ability: { id: 'wyvern_sting', mana: 55, name: 'Tail Sting', desc: 'Always airborne. Drives its stinger into its target for heavy damage and a deadly dose of venom.',
        up: ['T2: The venom splashes onto 2 nearby enemies.', 'T3: Paralysing venom: the target is stunned for 1.5s.'] } },
    hydra: { name: 'Hydra', race: 'Dragonkind', cls: 'brawler', rarity: 'epic', count: 1, hp: 210, atk: 12, armor: 22,
      range: 18, speed: 24, aspd: 1.25, cost: 5, sprite: 'hydra', weapon: 'bite', heavy: true, rad: [15, 16, 17.5], foot: [6, 'claw'], passive: 'hydra',
      resist: { poison: 0.5 }, biomes: ['styx', 'forest', 'grotto'],
      ability: { id: 'hydra_frenzy', mana: 60, name: 'Many Maws', desc: 'Every head lunges at once. Heads (3/4/5) bite with each attack; a severed head grows back as two and heals it, unless burned, acid-seared or killed fast.',
        up: ['T2: Venomous bites poison every victim.', 'T3: Instantly regrows a head and heals 12%.'] } },
  };
  for (const col in CHROMA) {
    const C = CHROMA[col];
    U[col + '_dragon'] = { name: C.n + ' Dragon', tierNames: [C.n + ' Dragon Wyrmling', 'Young ' + C.n + ' Dragon', 'Adult ' + C.n + ' Dragon'],
      race: 'Dragonkind', cls: null, /* no class: a great dragon is a class of its own */ rarity: 'legendary', count: 1, hp: C.hp, atk: C.atk, armor: C.armor, tierMul: DTM,
      range: 30, speed: 26, aspd: 1.5, cost: 6, sprite: 'dragon_' + col, weapon: 'bite', fly: true, big: true, poise: 130, rad: DRAD, foot: [7, 'claw'],
      element: C.el, resist: { [C.el]: 1 }, passive: 'chromatic', biomes: C.biomes,
      ability: { id: 'breath_' + C.el, mana: 70, name: C.ab, desc: C.desc, up: C.up } };
  }
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });

  // =============================================================================================
  // ABILITIES & PASSIVES
  // =============================================================================================
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const part = (api, o) => { const B = api.B; if (B && B.parts && B.parts.length < 1400) B.parts.push(Object.assign({ k: 'p', z: 4, vx: 0, vy: 0, vz: 0, life: 0.3, s: 2, g: 0, fade: 1 }, o)); };
  const headY = (u) => u.y - (u.alt || 0) - (u.z || 0) - u.spr.h * 0.6;
  const stat = (api, t, type, dur, pw, src) => { if (t && t.alive && !t.gone) api.status(t, type, dur, pw, src); };
  const pick = (api, a) => a[(api.R() * a.length) | 0];
  // enemies inside a ground-plane cone from (ox, oy)
  const inCone = (api, u, ox, oy, ang, len, half) => api.enemies(u).filter((v) => {
    const dx = v.x - ox, dy = v.y - oy, d = Math.hypot(dx, dy);
    return d <= len + v.rad && Math.abs(wrapA(Math.atan2(dy, dx) - ang)) < half + Math.atan2(v.rad, Math.max(4, d));
  });
  // mouth position of the current frame (fly frame while breathing): x on the ground plane + height
  const mouth = (u, fr) => { fr = fr || (u.spr.fly && u.spr.fly[2]) || u.spr.walk[0]; const f = fr.face || { x: fr.c.width, y: 0 }; return { x: u.x + u.face * (f.x - fr.ax), z: Math.max(3, (u.alt || 0) + fr.ay - f.y) }; };
  const throttle = (m, v, t, gap) => { const l = m.get(v); if (l != null && t - l < gap) return false; m.set(v, t); return true; };

  // ---------------------------------------------------------------------------------------------
  // lingering fields left by adult breaths (rime, gas, storm, acid). Ticked once per frame by
  // whichever chromatic dragon is alive.
  // ---------------------------------------------------------------------------------------------
  function addZone(api, o) { const B = api.B, Z = B._dkz || (B._dkz = []); if (Z.length < 36) { Z.push(Object.assign({ t: 4.5, tick: 0.2 }, o)); api.FX.ring(o.x, o.y, o.r, ELEM[o.el].col[1]); } }
  function runZones(api, dt) {
    const B = api.B, Z = B._dkz; if (!Z || !Z.length || B._dkzT === B.time) return; B._dkzT = B.time;
    for (const z of Z) {
      z.t -= dt; z.tick -= dt;
      const E = ELEM[z.el], n = z.el === 'lightning' ? 0.3 : 1.2;
      for (let k = 0; k < 3; k++) if (api.R() < dt * 12 * n) { const a = api.R() * 6.28, r = Math.sqrt(api.R()) * z.r, flat = z.el === 'acid' || z.el === 'frost';
        part(api, { x: z.x + Math.cos(a) * r, y: z.y + Math.sin(a) * r * 0.55, z: flat ? 0.5 : 1 + api.R() * 4, vz: flat ? 1 : 8 + api.R() * 6, life: 0.8 + api.R() * 0.6, c: pick(api, E.col), s: z.el === 'poison' ? 3 : 2, grow: z.el === 'poison' ? 1 : 0 }); }
      if (z.tick > 0) continue; z.tick = z.el === 'lightning' ? 0.7 : 0.5;
      const src = z.src && z.src.alive ? z.src : null, foes = B.units.filter((v) => v.alive && !v.gone && v.team !== z.team && (v.alt || 0) < 8 && Math.hypot(v.x - z.x, (v.y - z.y) * 1.6) < z.r + v.rad);
      if (z.el === 'lightning') { const v = foes[(api.R() * foes.length) | 0]; if (v) { api.FX.bolt(v.x + (api.R() - 0.5) * 10, v.y - 90, v.x, v.y - v.spr.h * 0.5, '#bfe4ff'); api.damage(src, v, z.pw * 1.6, { type: 'lightning' }); stat(api, v, 'lightning', 0.4, z.pw, src); api.S.play('zap'); } continue; }
      for (const v of foes) {
        api.damage(src, v, z.pw * 0.5, { type: z.el });
        if (z.el === 'frost') stat(api, v, 'frost', 2, 0, src);
        else if (z.el === 'poison') stat(api, v, 'poison', 3, z.pw * 0.25, src);
        else if (z.el === 'acid') stat(api, v, 'acid', 3, z.pw * 0.35, src);
      }
    }
    B._dkz = Z.filter((z) => z.t > 0);
  }

  // ---------------------------------------------------------------------------------------------
  // CHROMATIC BREATH: climb → breathe a cone → land. Each element paints its own breath.
  // ---------------------------------------------------------------------------------------------
  const ELEM = {
    fire: { col: ['#ffd060', '#ff7a1a', '#fff0a0'],
      fx(api, u, m, ang, len, half, T) { for (let i = 0; i < 2 + T; i++) api.FX.flame(m.x, u.y, m.z, ang + (api.R() - 0.5) * half * 1.8, len); },
      hit(api, u, v, T, ms, now) { if (throttle(ms, v, now, 0.3)) stat(api, v, 'burn', [3, 3.5, 4.5][T - 1], u.atk * u.ap * 0.06, u); },
      ground(api, u, m, ang, len, T) { for (let s = 0.4; s <= 1; s += 0.2) { const x = m.x + Math.cos(ang) * len * s, y = u.y + Math.sin(ang) * len * s; api.T.ignite(x, y, 6 + T * 3 + s * 6, T >= 3 ? 1 : 0.7); if (T >= 3 && api.R() < 0.25) api.T.scorch(x, y, 6); } } },
    frost: { col: ['#f4fbff', '#bfe8ff', '#7ad0ff'],
      fx(api, u, m, ang, len, half, T) { for (let i = 0; i < 3 + T; i++) { const a = ang + (api.R() - 0.5) * half * 1.8, sp = 140 + api.R() * 50, life = len / sp; part(api, { x: m.x, y: u.y, z: m.z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, vz: -m.z / life, life, c: pick(api, this.col), s: 2, grow: 1 }); } },
      hit(api, u, v, T, ms, now) { if (throttle(ms, v, now, T >= 2 ? 0.38 : 0.5)) stat(api, v, 'frost', 2.5, 0, u); } },
    poison: { col: ['#a6ff5a', '#5ac83a', '#2e7a22', '#d0ff8a'],
      fx(api, u, m, ang, len, half, T) { for (let i = 0; i < 2 + T; i++) { const a = ang + (api.R() - 0.5) * half * 1.8, sp = 100 + api.R() * 40, life = len / sp; part(api, { x: m.x, y: u.y, z: m.z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, vz: -m.z / life, life: life * 1.15, c: pick(api, this.col), s: 3, grow: 1 }); } },
      hit(api, u, v, T, ms, now) { if (throttle(ms, v, now, 0.3)) stat(api, v, 'poison', 4, u.atk * u.ap * [0.04, 0.05, 0.055][T - 1], u); } },
    lightning: { col: ['#eaf4ff', '#9ad8ff', '#fff4a0'],
      fx(api, u, m, ang, len, half, T) {
        if (api.R() < 0.55) { const a = ang + (api.R() - 0.5) * half * 1.6, d = len * (0.5 + api.R() * 0.5); api.FX.bolt(m.x, u.y - m.z, m.x + Math.cos(a) * d, u.y + Math.sin(a) * d * 0.6, '#cfe8ff'); }
        for (let i = 0; i < 2; i++) { const a = ang + (api.R() - 0.5) * half * 1.6, sp = 200, life = len / sp * api.R(); part(api, { x: m.x, y: u.y, z: m.z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, vz: -m.z / Math.max(0.1, life), life, c: pick(api, this.col), s: 1 }); } },
      hit(api, u, v, T, ms, now, m) {
        if (!throttle(ms, v, now, T >= 2 ? 0.45 : 0.6)) return;
        api.FX.bolt(m.x, u.y - m.z, v.x, v.y - (v.alt || 0) - v.spr.h * 0.5, '#e8f4ff'); stat(api, v, 'lightning', 0.4, u.atk * u.ap * 0.12, u);
        if (T >= 3) { const o = api.nearest(v, api.enemies(u).filter((w) => w !== v && api.dist(w, v) < 60)); if (o) { api.FX.bolt(v.x, v.y - v.spr.h * 0.5, o.x, o.y - (o.alt || 0) - o.spr.h * 0.5, '#bfe4ff'); api.damage(u, o, u.atk * u.ap * 0.35, { type: 'lightning' }); stat(api, o, 'lightning', 0.3, 0, u); } }
        if (api.R() < 0.5) api.S.play('zap'); } },
    acid: { col: ['#e8ff6a', '#a6f02a', '#6ab81a'],
      fx(api, u, m, ang, len, half, T) { for (let i = 0; i < 2 + T; i++) { const a = ang + (api.R() - 0.5) * half * 1.8, sp = 130 + api.R() * 50, life = len / sp; part(api, { x: m.x, y: u.y, z: m.z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, vz: 40 - m.z / life, g: 80 / life, life, c: pick(api, this.col), s: 2 }); } },
      hit(api, u, v, T, ms, now) { if (throttle(ms, v, now, 0.3)) stat(api, v, 'acid', 4, u.atk * u.ap * [0.05, 0.06, 0.07][T - 1], u); } },
  };
  // per-tier damage factor for the strafing breath (DRAGON-FLIGHT, provisional: keeps damage per breath about where it was
  // against a crowd now that the cone really sweeps through it; BALANCE-LEAD owns the final numbers, see BALANCE_NOTES.md)
  const PASS_K = [1, 0.52, 1];
  function breath(api, u, tier, el) {
    const T = Math.max(1, Math.min(3, tier || 1)), E = ELEM[el];
    const rise = 0.55, blow = [1.8, 2.3, 2.9][T - 1], land = 0.45, len = [85, 130, 180][T - 1], half = [0.36, 0.46, 0.58][T - 1], per = [0.2, 0.23, 0.26][T - 1] * PASS_K[T - 1];
    const seen = new Map(), sway = api.R() * 6; let tick = 0, lastAng = 0, m0 = null, dropped = false;
    api.S.play('roar'); api.S.play('whoosh');
    let lost = 0; // time spent banking round (no flame): the breath runs that much longer, so a turn costs no fire
    api.channel(u, rise + blow + land, (api, u, dt, t0) => {
      const c = u.channel, t = t0 - lost;
      u.alt = Math.min(u.alt || 0, [30, 30, 22][T - 1]); // adults are huge: hover low enough to stay on screen
      if (t >= rise + blow) { // glide back down, still flying the run
        if (c) c.id = 'custom';
        { const tg = u.tgt && u.tgt.alive ? u.tgt : api.nearest(u, api.enemies(u)); if (tg && api.breathPass && u._bp && u._bp.c === c) api.breathPass(u, tg, dt * 0.6, { len, mouth: Math.abs(mouth(u).x - u.x), spd: 1.7, turn: 0.55 }); }
        if (!dropped) { dropped = true;
          if (T >= 3 && el !== 'fire' && m0) for (let i = 0; i < 3; i++) { const s = 0.45 + i * 0.25; addZone(api, { el, team: u.team, src: u, pw: u.atk * u.ap * 0.2, r: 16 + i * 4, x: m0.x + Math.cos(lastAng) * len * s, y: u.y + Math.sin(lastAng) * len * s }); }
        }
        return;
      }
      const tgt = u.tgt && u.tgt.alive ? u.tgt : api.nearest(u, api.enemies(u)); if (!tgt) return;
      // a strafing run (battle.js breathPass): it flies across the enemy line facing the way it flies and breathes ahead
      // and down, banking round for another pass once the foes are behind its jaws. It flies the run from take-off.
      const mo = Math.abs(mouth(u).x - u.x), P = api.breathPass ? api.breathPass(u, tgt, dt, { len, mouth: mo, spd: 1.7, turn: 0.55 }) : null;
      if (t < rise) { if (api.R() < 0.4) api.FX.dust(u.x, u.y, 2); return; } // climbing, wings beating
      if (!P) u.face = Math.sign(tgt.x - u.x) || u.face;
      if (P && !P.on) { u.swing = Math.min(u.swing || 0, 0.06); if (t >= rise && lost < (api.BP_WAIT || 2.2)) lost += dt; return; } // banking round, closing in or flying clear: no flame, jaws shut, and the breath waits
      u.swing = 0.2; // jaws open only while the flame pours out
      const m = mouth(u); m0 = m;
      const ang = (P ? P.ang : Math.atan2(tgt.y - u.y, tgt.x - m.x)) + Math.sin(api.B.time * 2.6 + sway) * half * 0.3; lastAng = ang;
      E.fx(api, u, m, ang, len, half, T);
      tick -= dt; if (tick > 0) return; tick = 0.15;
      const fk = G.breathFocus ? G.breathFocus(u, T) : 1; // the foe it is after takes the heart of the flame (DRAGON-BREATH, balance.js)
      for (const v of inCone(api, u, P ? P.ox : m.x, P ? P.oy : u.y, ang, len + (P ? P.back : 0), half)) {
        api.damage(u, v, u.atk * u.ap * per * (v === tgt ? fk : 1), { type: el, fire: el === 'fire', pierce: true });
        if (v.alive) E.hit(api, u, v, T, seen, t, m);
      }
      if (E.ground) E.ground(api, u, m, ang, len, T);
    });
    if (u.channel) u.channel.id = 'breath'; // Systems: altitude + open-mouth fly frame while breathing
  }
  for (const el in ELEM) AB['breath_' + el] = (api, u, t, tier) => breath(api, u, tier, el);

  // chromatic dragons: size per tier (wyrmlings aren't 'big'), take wing against flyers, tick the fields
  PS.chromatic = {
    onStart(api, u) {
      const T = u.tier; u.big = T >= 2; u.heavy = T >= 2;
      u.foot = [[4, 'claw'], [6, 'claw'], [9, 'claw']][T - 1];
    },
    onTick(api, u, dt) {
      if (!u.channel) u.hover = !!(u.tgt && u.tgt.alive && api.flying(u.tgt));
      runZones(api, dt);
    },
    // bites stay physical (an immune foe still feels the teeth); the element rides along as a status
    onHit(api, u, t) {
      if (!t || !t.alive) return; const el = u.def.element, a = u.atk * u.ap;
      if (el === 'fire') stat(api, t, 'burn', 2.5, a * 0.04, u);
      else if (el === 'frost') stat(api, t, 'frost', 2.5, 0, u);
      else if (el === 'poison') stat(api, t, 'poison', 3, a * 0.05, u);
      else if (el === 'lightning') stat(api, t, 'lightning', 0.4, a * 0.1, u);
      else if (el === 'acid') stat(api, t, 'acid', 3, a * 0.05, u);
    },
  };

  // ---------------------------------------------------------------------------------------------
  // HYDRA: heads bite every attack; severed heads regrow as two (and heal) unless seared
  // ---------------------------------------------------------------------------------------------
  const HYDRA_HEADS0 = [3, 4, 5];
  const hydraSpr = (u) => { const n = Math.max(1, Math.min(7, u._heads | 0)); if (u._sprN === n) return; u._sprN = n; try { u.spr = G.Art.sprite('hydra_h' + n, u.tier); } catch (e) { /* keep the old frames */ } };
  const growHead = (api, u, n, txt) => {
    const g = Math.min(n, u._hmax - u._heads); if (g <= 0) return 0;
    u._heads += g; hydraSpr(u); if (txt) api.text(u.x, headY(u) - 14, txt, '#8aff8a', 1.1);
    api.FX.sparkle(u.x + u.face * u.rad * 0.6, headY(u), '#8aff8a', 6); return g;
  };
  PS.hydra = {
    onStart(api, u) { u._heads = HYDRA_HEADS0[u.tier - 1]; u._hmax = u._heads + 2; u._cut = 0; u._regrow = []; u._sprN = 0; hydraSpr(u); },
    onDamaged(api, u, src, dmg) {
      if (!u.alive || u._heads == null) return;
      u._cut += dmg; const per = u.maxhp * 0.15;
      while (u._cut >= per && u._heads > 1) {
        u._cut -= per; u._heads--; hydraSpr(u); u._regrow.push(2.6);
        api.text(u.x, headY(u) - 10, 'HEAD SEVERED', '#ff7a6a', 1);
        api.FX.blood(u.x + u.face * u.rad * 0.7, u.y, u.spr.h * 0.8, 14, u.face, u); api.S.play('splat');
      }
      if (u._heads <= 1) u._cut = Math.min(u._cut, per);
    },
    onTick(api, u, dt) {
      if (!(u.status && u.status.frozen > 0)) u._hyC = (u._hyC != null ? u._hyC : u._hy ? u._hy.t : 0) + dt; // (the clock its necks move by: hydraLive)
      if (u._heads == null) return;
      const seared = u.burn > 0 || !!(u.status && u.status.acid);
      for (let i = u._regrow.length - 1; i >= 0; i--) {
        if (seared) { u._regrow.splice(i, 1); api.text(u.x, headY(u) - 10, 'CAUTERIZED', '#ffb04a', 1); continue; } // a seared stump never regrows
        if ((u._regrow[i] -= dt) > 0) continue;
        u._regrow.splice(i, 1);
        if (growHead(api, u, 2, 'TWO GROW BACK')) api.heal(u, u.maxhp * 0.05);
      }
      if (!seared && u.hp < u.maxhp) u.hp = Math.min(u.maxhp, u.hp + u.maxhp * 0.006 * dt);
    },
    onHit(api, u, t) { // the other heads bite too, spreading over enemies in reach
      const extra = (u._heads || 1) - 1; if (extra <= 0) return;
      const foes = api.enemies(u).filter((v) => !api.flying(v) && api.dist(u, v) < u.range + u.rad + v.rad + 16);
      for (let i = 0; i < extra; i++) {
        const v = foes.length > 1 && i % 2 ? foes[(i + 1) % foes.length] : t && t.alive ? t : foes[0]; if (!v || !v.alive) continue;
        api.damage(u, v, u.atk * 0.38, {});
        if (u.tier >= 2 && v.alive && api.R() < 0.3) stat(api, v, 'poison', 3, u.atk * 0.1, u);
      }
    },
  };
  AB.hydra_frenzy = (api, u, t, tier) => {
    const n = Math.max(1, u._heads || HYDRA_HEADS0[tier - 1]); u._hyAll = 1; u.swing = 0.25; // (every head at once: hydraLive)
    const foes = api.enemies(u).filter((v) => !api.flying(v) && api.dist(u, v) < u.range + u.rad + v.rad + 40).sort((a, b) => api.dist(u, a) - api.dist(u, b));
    if (!foes.length && t && t.alive) foes.push(t);
    for (let i = 0; i < n && foes.length; i++) {
      const v = foes[i % foes.length]; if (!v.alive) continue;
      api.damage(u, v, u.atk * u.ap * 1.1, { knock: 20 });
      if (v.alive && tier >= 2) stat(api, v, 'poison', 4, u.atk * u.ap * 0.15, u);
      api.FX.blood(v.x, v.y, v.spr.h * 0.5, 6, u.face, v);
    }
    api.FX.ring(u.x + u.face * u.rad, u.y, 30, '#7ad8a0'); api.S.play('crit'); api.B.shake = Math.max(api.B.shake || 0, 3);
    if (tier >= 3) { growHead(api, u, 1, 'REGROWS'); api.heal(u, u.maxhp * 0.12); }
  };

  // ---------------------------------------------------------------------------------------------
  // WYVERN, DRAKE RIDER, DRAGONFOLK, KOBOLDS
  // ---------------------------------------------------------------------------------------------
  AB.wyvern_sting = (api, u, t, tier) => {
    if (!t || !t.alive) return;
    const dmg = u.atk * u.ap * [2.2, 2.5, 2.8][tier - 1];
    api.damage(u, t, dmg, { pierce: true }); stat(api, t, 'poison', 5, u.atk * u.ap * 0.3, u);
    api.FX.sparkle(t.x, headY(t), '#8aff5a', 8); api.FX.ring(t.x, t.y, 12, '#8aff5a'); u.swing = 0.3;
    if (tier >= 2) for (const o of api.enemies(u).filter((v) => v !== t && api.dist(v, t) < 44).slice(0, 2)) { stat(api, o, 'poison', 4, u.atk * u.ap * 0.2, u); api.FX.sparkle(o.x, headY(o), '#8aff5a', 4); }
    if (tier >= 3 && t.alive) { api.stun(t, 1.5); api.text(t.x, headY(t) - 8, 'PARALYSED', '#b8ff6a', 1); }
    api.S.play('slash');
  };

  AB.drake_charge = (api, u, t, tier) => {
    const tgt = t && t.alive && !api.flying(t) ? t : api.nearest(u, api.enemies(u).filter((v) => !api.flying(v))); if (!tgt) return;
    const trampled = new Set(); let hit = false;
    api.S.play('roar');
    api.channel(u, 1.1, (api, u, dt, el) => {
      if (hit || !tgt.alive) { if (u.channel && !hit) u.channel.t = 0; return; }
      const dx = tgt.x - u.x, dy = tgt.y - u.y, d = Math.hypot(dx, dy) || 1, sp = 230;
      u.face = Math.sign(dx) || u.face; u.moving = true; u.anim = (u.anim || 0) + dt * 14;
      u.x += (dx / d) * sp * dt; u.y += (dy / d) * sp * dt * 0.8;
      if (api.R() < 0.6) api.FX.dust(u.x - u.face * 8, u.y, 2);
      if (tier >= 3) for (const v of api.enemies(u)) if (v !== tgt && !trampled.has(v) && !api.flying(v) && api.dist(u, v) < u.rad + v.rad + 2) { trampled.add(v); api.damage(u, v, u.atk * u.ap, { knock: 50 }); if (v.alive && !v.big && !v.stunImm) { v.vx += (v.y < u.y ? -1 : 1) * 10; v.vy += (v.y < u.y ? -60 : 60); } }
      if (d < u.rad + tgt.rad + 6) {
        hit = true; u.swing = 0.3;
        api.damage(u, tgt, u.atk * u.ap * [2.4, 2.8, 3.2][tier - 1], { knock: 60, crit: 1 });
        if (tgt.alive && !tgt.big) api.stun(tgt, 0.7);
        api.B.shake = Math.max(api.B.shake || 0, 4); api.S.play('crit'); api.FX.dust(tgt.x, tgt.y, 8);
        if (tier >= 2) { // the drake follows up with a gout of fire
          let tk = 0;
          api.channel(u, 0.8, (api, u, dt2) => {
            u.swing = 0.2; const a = Math.atan2(tgt.y - u.y, tgt.x - u.x), mx = u.x + u.face * u.rad * 1.1;
            for (let i = 0; i < 2; i++) api.FX.flame(mx, u.y, 10, a + (api.R() - 0.5) * 0.6, 50);
            if ((tk -= dt2) > 0) return; tk = 0.15;
            for (const v of inCone(api, u, mx, u.y, a, 50, 0.45)) { api.damage(u, v, u.atk * u.ap * 0.3, { fire: true, type: 'fire' }); if (v.alive) stat(api, v, 'burn', 2.5, u.atk * 0.1, u); }
          });
        } else if (u.channel) u.channel.t = 0;
      }
    });
  };

  AB.dragonfolk_breath = (api, u, t, tier) => {
    let tk = 0; const len = [44, 52, 62][tier - 1];
    api.S.play('whoosh');
    if (tier >= 2) api.buff(u, 'armor', 20, 3);
    api.channel(u, 1.2, (api, u, dt, el) => {
      const tgt = u.tgt && u.tgt.alive ? u.tgt : api.nearest(u, api.enemies(u)); if (!tgt) return;
      u.face = Math.sign(tgt.x - u.x) || u.face; u.swing = 0.2;
      const m = mouth(u, u.spr.atk[1]), a = api.fwdAng ? api.fwdAng(u, m.x, u.y, tgt.x, tgt.y, 1.0) : Math.atan2(tgt.y - u.y, tgt.x - m.x); // (never back over its shoulder at a foe pressed against it)
      for (let i = 0; i < 2; i++) api.FX.flame(m.x, u.y, m.z, a + (api.R() - 0.5) * 0.7, len);
      if ((tk -= dt) > 0) return; tk = 0.15;
      for (const v of inCone(api, u, m.x - Math.cos(a) * 10, u.y - Math.sin(a) * 10, a, len + 10, 0.42)) { api.damage(u, v, u.atk * u.ap * 0.35, { fire: true, type: 'fire' }); if (v.alive) stat(api, v, 'burn', 2.5, u.atk * 0.1, u); }
      if (tier >= 3) api.T.ignite(m.x + Math.cos(a) * len * 0.7, u.y + Math.sin(a) * len * 0.7, 6, 0.8);
      if (tier >= 3 && el > 1.05 && !u._fury) { u._fury = 1; api.buff(u, 'aspd', 1.4, 4); api.label(u, 'Fury'); }
    });
    u._fury = 0;
  };

  AB.kobold_pebbles = (api, u, t, tier) => {
    const n = tier >= 2 ? 5 : 3, foes = api.enemies(u).filter((v) => api.dist(u, v) < u.range + 30 && !(v.invis > 0));
    if (!foes.length && t) foes.push(t);
    for (let i = 0; i < n && foes.length; i++) {
      const v = i === 0 && t && t.alive ? t : pick(api, foes);
      api.shoot(u, v, { kind: 'rock', dmg: u.atk * u.ap * 1.1, speed: 190 + i * 15, arc: 10 + i * 3,
        onHit: tier >= 3 ? (api, h) => stat(api, h, 'burn', 2, u.atk * 0.3, u) : null });
    }
  };

  G.DRAGON_ART = { drawDragon, flesh, dfinish, tonesHS, vol, ell, poly, tones, tube, curve, scales, cached, frame };
})();
