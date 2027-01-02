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
  const tonesHS0 = (c) => [mixC(A.plain(c, -0.5), '#1a0c2c', 0.24), mixC(A.plain(c, -0.22), '#2a1846', 0.12), c, mixC(A.plain(c, 0.24), '#fff0c0', 0.14)];
  const olOf = (c) => memoC('O' + c, () => mixC(A.plain(c, -0.7), '#10060f', 0.4)); // a part's own contour colour: a very dark shade of it, not black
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
    const keep = used.keep; // (colours set in whole pixels: kept as they are, and out of the palette the rest is snapped to)
    for (let i = 0; i < w * h; i++) { const j = i * 4; if (d[j + 3] <= 110) { d[j + 3] = 0; continue; } Aa[i] = 1; d[j + 3] = 255; if (!np) continue;
      if (keep) { const e = keep.get((d[j] << 16) | (d[j + 1] << 8) | (d[j + 2] & 252)); if (e) { d[j] = e[0]; d[j + 1] = e[1]; d[j + 2] = e[2]; continue; } }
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
  // for the turned views only: fn(g2, P2) paints marks on a canvas of its own, the same size and under the same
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
  const memo = new Map(); if (G.Mem) G.Mem.addGone(() => memo.clear());
  const cached = (key, fn) => { if (A.recording()) return fn(); if (memo.has(key)) return memo.get(key); const v = fn(); memo.set(key, v); return v; };

  // a tapering mass along a polyline as one path (a thigh flowing into the knee, a shoulder into the elbow)
  function capsule(pts, r0, r1) {
    let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    const n = Math.max(2, Math.ceil(L / Math.max(0.6, Math.min(r0, r1) * 0.4))), at = (dd) => { for (let i = 0; i < seg.length; i++) { if (dd <= seg[i] || i === seg.length - 1) { const f = seg[i] ? Math.min(1, dd / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; } dd -= seg[i]; } return pts[pts.length - 1]; };
    return (gg) => { for (let i = 0; i <= n; i++) { const t = i / n, r = r0 + (r1 - r0) * t, p = at(t * L); gg.moveTo(p[0] + r, p[1]); gg.ellipse(p[0], p[1], r, r * 0.95, 0, 0, 7); } };
  }
  // reusable layer canvases (making a canvas per wing per frame cost more than drawing the wing)
  const SCR = {};
  function scratch(w, h, slot) { let e = SCR[slot]; if (!e || e[0].width < w || e[0].height < h) { const cv = document.createElement('canvas'); cv.width = Math.max(w, e ? e[0].width : 0); cv.height = Math.max(h, e ? e[0].height : 0); e = SCR[slot] = [cv, cv.getContext('2d')]; }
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
  // the masses. The painter then stamps it part by part layers, every part taking its pixels from the same picture.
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
      // a colour as its five tones (as light() lays them), and repaint(fn): fn(i, x, y, light) gives such a ramp, one ready colour, or nothing where the hide stays (markings, tack laid close on the body)
      five(c) { const t = tones(c); return [mixC(t[0], t[1], 0.3), t[1], mixC(t[1], t[2], 0.5), t[2], mixC(t[2], t[3], 0.62)].map((cc) => { used.add(cc); const p = A.hex(cc); return (0xff000000 | (p[2] << 16) | (p[1] << 8) | p[0]) >>> 0; }); },
      repaint(fn) { for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { if (D[i] >= 0) continue; const l = tone[i], q = fn(i, x + X0, y + Y0, l); if (q) col[i] = typeof q === 'number' ? q : q[l < -0.1 ? 0 : l < 0.18 ? 1 : l < 0.44 ? 2 : l < 0.93 ? 3 : 4]; } },
      // glowing veins and scars: lines over the hide (never the plates), the same picture under every part
      line(pts, colr, wide) { used.add(colr); const p = A.hex(colr), v = (0xff000000 | (p[2] << 16) | (p[1] << 8) | p[0]) >>> 0, put = (x, y) => { x = Math.floor(x) - X0; y = Math.floor(y) - Y0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = y * w + x; if (D[i] < -0.6 && !base[i]) col[i] = v; };
        for (let i = 0; i < pts.length - 1; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], ax = m.a * x1 + m.c * y1 + m.e, ay = m.b * x1 + m.d * y1 + m.f, bx = m.a * x2 + m.c * y2 + m.e, by = m.b * x2 + m.d * y2 + m.f, n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay))); for (let j = 0; j < n; j++) { const x = ax + (bx - ax) * j / n, y = ay + (by - ay) * j / n; put(x, y); if (wide) { put(x + 1, y); put(x, y + 1); put(x - 1, y); put(x, y - 1); } } } },
      // put the pixels fn picks on the canvas (bits: the layer's own hair's breadth of blue, so one layer's hide can be told from the next; the finish snaps it off)
      stamp(fn, bits = 0, over) { if (!FSC || FSC[0].width < w || FSC[0].height < h) { const cv = document.createElement('canvas'); cv.width = Math.max(w, FSC ? FSC[0].width : 0); cv.height = Math.max(h, FSC ? FSC[0].height : 0); FSC = [cv, cv.getContext('2d', { willReadFrequently: true })]; }
        const im = new ImageData(w, h), d = new Uint32Array(im.data.buffer), n = w * h; let any = 0; for (let i = 0; i < n; i++) { const v = fn(i); if (v) { d[i] = ((v === true ? col[i] : v) ^ (bits << 16)) >>> 0; any = 1; } } if (!any) return;
        FSC[1].putImageData(im, 0, 0); g.save(); CPR.setTransform.call(g, 1, 0, 0, 1, 0, 0); if (over) g.globalCompositeOperation = over; CPR.drawImage.call(g, FSC[0], 0, 0, w, h, X0, Y0, w, h); g.restore(); } };
    return F;
  }

  // ---------------------------------------------------------------------------------------------
  // SKIN WINGS, what every kind shares (the chimera's too): the colours of a wing's back, and a wing shut at the flank
  // ---------------------------------------------------------------------------------------------
  const dimFar = (cc, far) => (far ? mixC(SH(cc, -0.34), '#1a0c2c', 0.16) : cc);
  // the outside of a wing is hide: no bones showing, only shades of one colour (C.edge: the soft line round it)
  const wingBack = (hide, claw, far) => { const dim = (cc) => dimFar(cc, far); return { dim, mem: dim(SH(hide, -0.09)), memL: dim(SH(hide, 0.08)), lit: dim(mixC(SH(hide, 0.2), '#fff0c0', 0.08)), low: dim(mixC(SH(hide, -0.24), '#1a0c2c', 0.06)), memD: dim(mixC(SH(hide, -0.38), '#1a0c2c', 0.16)), edge: dim(mixC(SH(hide, -0.52), '#1a0c2c', 0.26)), bone: dim(SH(hide, 0.03)), claw: dim(claw) }; };
  // a wing painted on a layer of its own, stamped on (k: canvas pixels a drawing unit)
  const roomy = (g) => { const m = g.getTransform(), pd = g.canvas._pad; return pd ? new DOMMatrix([m.a, m.b, m.c, m.d, m.e + pd[0], m.f + pd[1]]) : m; }; // (counted from the canvas' own corner, margin and all)
  const onto = (gg, lc, k, pts) => { const pd = gg.canvas._pad || [0, 0], bb = boxOf(roomy(gg), pts, 8 * k + 3, gg.canvas.width, gg.canvas.height); gg.save(); gg.setTransform(1, 0, 0, 1, -pd[0], -pd[1]); gg.drawImage(lc, bb[0], bb[1], bb[2], bb[3], bb[0], bb[1], bb[2], bb[3]); gg.restore(); };
  // shut like an umbrella, seen from outside: painted back to front in clean pleats, each finger a soft ridge with the next fold of
  // hide in its shade. wp: { s shoulder, e elbow, w wrist, t the finger tips (the top one first), r where the skin meets the flank }, m: its size
  function foldWing(g, used, wp, C, { m, T, k, slot }) { const c = g.canvas, px = 1 / k, { s: S0, e: E0, w: W0, t: tips, r: R0 } = wp;
    const [lc, lg] = scratch(c.width, c.height, slot); trackColours(lg, used); lg.setTransform(roomy(g)); const LP = A.pen(lg);
    const mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], bow = (b, h) => { const dx = b[0] - W0[0], dy = b[1] - W0[1], L = Math.hypot(dx, dy) || 1; return curve(W0, [(W0[0] + b[0]) / 2 - dy / L * h, (W0[1] + b[1]) / 2 + dx / L * h], b, 12); };
    const F = tips.map((t, i) => bow(t, (3.4 - i * 0.9) * m)); F.push(bow(R0, 0)); // the fingers, then where the skin meets the flank
    const last = F.length - 1, trail = []; for (let i = 0; i < last; i++) { const a = F[i][12], b = F[i + 1][12], q = mix(mix(a, b, 0.5), W0, i === last - 1 ? 0.1 : 0.13); trail.push(...curve(a, q, b, 6)); }
    const front = curve(W0, [2 * E0[0] - (W0[0] + S0[0]) / 2, 2 * E0[1] - (W0[1] + S0[1]) / 2], S0, 8), whole = poly([...F[0], ...trail, S0, ...front.slice().reverse()]); // (the web of skin between wrist and shoulder)
    vol(lg, whole, [C.low, C.mem, C.mem], 1.2, C.edge); lg.save(); lg.beginPath(); whole(lg); lg.clip();
    const strip = (i, f0, f1, t0, t1, col) => { const a = [], b = []; for (let q = t0; q <= t1; q++) { a.push(mix(F[i][q], F[i + 1][q], f0)); b.push(mix(F[i][q], F[i + 1][q], f1)); } LP.p(a.concat(b.reverse()), col); };
    for (let i = last - 1; i >= 0; i--) { strip(i, 0, 1, 0, 12, i === last - 1 ? C.low : C.mem); if (px < 1.9) strip(i, 0.12, 0.5, 2, 12, i === last - 1 ? C.mem : C.memL); strip(i, 0.72, 1, 3, 12, C.low); }
    lg.beginPath(); trail.forEach(([x, y], i) => (i ? lg.lineTo(x, y) : lg.moveTo(x, y))); lg.lineWidth = Math.max(1.6, 1.3 * px); lg.strokeStyle = C.low; lg.stroke();
    LP.p([...front, E0], C.low); // the web in front of the arm, in shade
    const ridge = (pts, dx, dy, w, col) => { lg.beginPath(); pts.forEach(([x, y], i) => (i ? lg.lineTo(x + dx, y + dy) : lg.moveTo(x + dx, y + dy))); lg.lineWidth = w; lg.lineCap = 'round'; lg.lineJoin = 'round'; lg.strokeStyle = col; lg.stroke(); };
    for (let i = last - 1; i >= 0; i--) { const f = F[i].slice(px < 1.9 ? 2 : 3); if (i || px < 1.9) ridge(f, px * 0.35, px, px, C.memD); ridge(f, 0, 0, Math.max(px, 1.3 * (1 - i * 0.12)), i ? C.memL : C.bone); if (px < 1.9) ridge(f.slice(0, 9), 0, -px * 0.4, px * 0.8, C.lit); } // finger ridges, the fold under each in shade
    { const aw = Math.max(1.8 * px, 3.4 * m); ridge(front.map(([x, y]) => [x - aw * 0.55, y + aw * 0.2]), 0, 0, aw * 0.7, C.low); ridge(front, 0, 0, aw, C.bone); if (px < 1.9) ridge(front.slice(0, 8).map(([x, y]) => [x - aw * 0.12, y]), 0, 0, px, C.lit); } // the arm, shoulder to elbow to wrist: a rounded swell under the hide along the leading edge
    lg.restore();
    { const q = Math.min(1, m * 0.85), l = (2.6 + T * 0.5) * q; vol(lg, poly([[W0[0] - 1.3 * q, W0[1] - 0.6 * q], [W0[0] + 0.6 * q, W0[1] - 1.6 * q], [W0[0] + l * 0.9, W0[1] - l * 0.5], [W0[0] + l * 1.1, W0[1] + l * 0.35], [W0[0] + 1.4 * q, W0[1] + 1.2 * q]]), tones(C.claw), 0.4); // the thumb's hook on the wrist
      if (T >= 2) { const t = tips[0]; LP.p([[t[0] + 0.8 * q, t[1] - 0.8 * q], [t[0] - 2.8 * q, t[1] + 1.6 * q], [t[0] + 0.8 * q, t[1] + 0.9 * q]], C.claw); } }
    onto(g, lc, k, [S0, E0, W0, ...tips, R0, [W0[0] - 20 * m, W0[1]]]);
  }

  // ---------------------------------------------------------------------------------------------
  // CHROMATIC DRAGONS
  // ---------------------------------------------------------------------------------------------
  const DPAL = {
    // (after the reference paintings: the red's wings torn at the edges, the blue's ribbed and speckled sand-yellow, the
    // black's tattered with a yellow belly, the white's pale blue-grey membrane with a few holes)
    red:   { body: '#b02a1c', belly: '#e8a85a', mem: '#86201a', memL: '#cc4a2c', horn: '#eadcb8', eye: '#ffd23a', glow: '#ff8a1a', claw: '#f0e6cc', type: 'fire', boneIn: '#cf9a66', tear: 0.55 },
    white: { body: '#d8e0e6', belly: '#b4c6d4', mem: '#9fb4c6', memL: '#dbe4e4', horn: '#9ec4e2', eye: '#38c8ff', glow: '#9ae8ff', claw: '#e8f4ff', type: 'frost', boneIn: '#d0c6aa', bone: '#c6d2da', tear: 0.35 },
    green: { body: '#3c8238', belly: '#c6cc6a', mem: '#47782a', memL: '#9cbc52', horn: '#bdb47a', eye: '#ffe23a', glow: '#a6ff3c', claw: '#d8d0a0', type: 'poison', boneIn: '#c8b67c', bone: '#3a7434' },
    blue:  { body: '#2c5cb8', belly: '#d6cc8a', mem: '#9a9058', memL: '#d0c688', horn: '#eceaf2', eye: '#fff06a', glow: '#7ad8ff', claw: '#eceaf2', type: 'lightning', boneIn: '#e6dcae', bone: '#2e58a8', spots: '#6a5e34', tear: 0.15 },
    black: { body: '#2c3034', belly: '#bea450', mem: '#34403c', memL: '#5a6c62', horn: '#cfc4a4', eye: '#a6ff3a', glow: '#8cff2a', claw: '#d8cfb0', type: 'acid', boneIn: '#94845f', bone: '#34383c', tear: 0.9 },
  };
  const BONE = ['#45483a', '#83846a', '#bdb693', '#e6e0c2']; // the black's bones: aged ivory, grey-green in the shade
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
    const [c, g] = A.canvas(W, H), used = trackColours(g), P = A.pen(g); g.scale(k, k); g.translate(0, OY); let rake = null; const M0 = CPR.getTransform.call(g);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), sw2 = Math.cos(ph * Math.PI / 2), MV = o.move ? o.move(pose, tier) : null, GA = !flying && G.Gait && G.Gait[o.frontLegs === false ? 'two' : 'four'](pose, { k, A: MV ? 11 : 10, up: 6.5, leg: 26, cad: MV ? 1.1 : 0.9, dMax: 0.62, bob: MV ? 3 : 2.4, n: -11, f: -14, hn: -11, hf: -14, fn: 21, ff: 18, L: [16, 18, 20][T - 1], fc: 3, z: 6, kind: 'talon' }); // (GA: walking, js/gait.js)
    if (GA && MV) { MV.legs = [GA.hn, GA.fn, GA.hf, GA.ff].map((F) => F.x / 8); MV.lift = [GA.hn, GA.fn, GA.hf, GA.ff].map((F) => -F.y); MV.by = 1.2 - GA.bob; if (GA.run) MV.pitch = -0.05 * GA.pitch; } // (o.move: a mount's own way of going: { by, hx, hy, pitch, tail, legs, lift })
    // attack variant (ground): 'claw' = the near foreleg rears up then rakes down (a tail smack turns the whole body instead: js/battle.js tailTurn)
    const av = pose.atk && pose.atkVar && !flying ? pose.atkVar : null;
    const open = MV && MV.open != null ? MV.open : av ? 0.12 : pose.atk === 2 || (flying && pose.atk) ? 1 : pose.atk === 1 ? 0.35 : 0;
    // proportions by tier: wyrmlings are chubby with big heads, adults are long, spiky and ancient
    // build by colour: the red is royal and sleek (slim body, long neck), the blue stocky (deep body, short thick neck)
    const BD = { red: { chub: 0.9, neck: 1.1, head: 0.95 }, blue: { chub: 1.07, neck: 0.88, head: 1.05 } }[DPAL[color] ? color : ''] || {};
    const head = (o.head || [1.35, 1.12, 1][T - 1]) * (BD.head || 1), neckL = (o.neckL || [0.62, 0.88, 1][T - 1]) * (BD.neck || 1), chub = (o.chub || [1.06, 1.02, 1][T - 1]) * (BD.chub || 1) * 0.84; // (0.84: a lean, deep-chested body, narrow at the waist)
    const frontLegs = o.frontLegs !== false, veinsOn = o.veins !== false && T >= 2;
    const body = pal.body, bodyT = tones(body), dark = SH(body, -0.42), belly = pal.belly;
    const gy0 = flying ? 88 : 98, gy = gy0; // feet line (design px); flyers tuck legs
    const bx = 70, by = (flying ? 58 : 64) + (flying ? (wing === 1 ? -2 : 2) : GA ? (MV ? 0 : 1.2 - GA.bob) : Math.abs(sw2) * 0.8) + (MV ? MV.by : 0);
    const tilt = flying ? -0.12 : av === 'claw' ? (pose.atk === 1 ? -0.12 : 0.07) : 0;
    const bodyRX = 27, bodyRY = 15.5 * chub;
    // ---- wings: arm bone + 3 or 4 finger bones and the skin between them. Two faces: the INSIDE (its underside) a paler skin with
    // the tan arm and fingers showing over it; the OUTSIDE (its back) the dragon's own hide, the bones under it only gentle ridges ----
    const wingPts = (side) => { // side -1 far, +1 near
      const sx = bx + 4 + side * 2, sy = by - 10, far = side < 0;
      if (!flying) { // at rest: shut like an umbrella but still large: the arm rises along the leading edge to a wrist over the shoulder, the fingers sweep back over the hips toward the tail
        const x0 = far ? sx + 3 : sx, y0 = far ? sy - 4 : sy, q = ([x, y]) => [x0 + x * wingS, y0 + y * wingS];
        return { s: [x0, y0], e: q([-1.5, -10]), w: q([-4, -22.5]), t: (T === 1 ? [[-55, -23], [-50, -11], [-35, -2]] : [[-62, -27], [-60, -16], [-51, -7], [-35, 0]]).map(q), r: q([-13, 8.6]) }; }
      let elbow, wrist, tips;
      if (wing === 1) { // up stroke: wrist high, four fingers fanning back
        elbow = [sx - 8, sy - 24]; wrist = [sx + 6, sy - 50]; tips = [[sx - 25, sy - 66], [sx - 49, sy - 45], [sx - 48, sy - 17], [sx - 25, sy + 1]];
      } else { // down stroke: wings sweep below the body
        elbow = [sx - 10, sy + 9]; wrist = [sx + 2, sy + 31]; tips = [[sx - 25, sy + 49], [sx - 47, sy + 41], [sx - 51, sy + 21], [sx - 27, sy + 5]];
      }
      const sc = (p) => [sx + (p[0] - sx) * wingS, sy + (p[1] - sy) * wingS];
      return { s: [sx, sy], e: sc(elbow), w: sc(wrist), t: tips.map(sc), r: [sx - 6, sy + 10] };
    };
    // the colours of one face; ol: the line round a part of it
    const wingSkin = (outer, far) => { if (outer) return wingBack(pal.wingBack || body, pal.claw, far); const dim = (cc) => dimFar(cc, far);
      const mem = dim(pal.mem), bone = dim(pal.boneIn || mixC(pal.bone || SH(body, 0.1), '#d8b888', 0.5)); return { dim, mem, memL: dim(pal.memL), lit: mixC(dim(pal.memL), '#fff0c0', 0.18), low: SH(mem, -0.12), memD: mixC(SH(mem, -0.38), '#1a0c2c', 0.22), edge: olOf(mem), bone, claw: dim(pal.claw) }; };
    function drawWing(side) { const wp = wingPts(side), far = side < 0;
      if (!flying) { A.part(g, far ? 'wingF' : 'wingN', { root: wp.s, out: 0.14, z: far ? -0.62 : 0.8, t: 1.6 * k }); foldWing(g, used, wp, wingSkin(true, far), { m: wingS, T, k, slot: side }); return; }
      A.part(g, far ? 'wingF' : 'wingN', { root: wp.s, out: 0.95, z: far ? -0.55 : 0.55 });
      spreadWing(g, wp, side, far === (wing === 1)); // raised, the near wing shows its inside and the far one its back; swept down, the other way round
      if (!far && wing === 1) note(g, (g2) => { A.part(g2, 'wingTop', { root: wp.s, out: 0.95, z: 0.55 }); spreadWing(g2, wp, side, true); }); // (its other face)
    }
    // spread for the beat. outer: which face of it we see
    function spreadWing(gg, wp, side, outer) { const far = side < 0, px = 1 / k, C = wingSkin(outer, far), { mem, memL, memD, bone, claw, dim } = C, bol = outer ? C.low : olOf(bone);
      const W0 = wp.w, tips = wp.t, root = wp.r, sag = 0.34;
      const sagP = (a, b, f) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; return [mx + (W0[0] - mx) * f, my + (W0[1] - my) * f]; };
      const edge = [...tips, root], qpt = (a, cc, b, t) => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * cc[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * cc[1] + t * t * b[1]];
      const trail = (gg) => { for (let i = 0; i < edge.length - 1; i++) { const c1 = sagP(edge[i], edge[i + 1], sag); gg.quadraticCurveTo(c1[0], c1[1], edge[i + 1][0], edge[i + 1][1]); } };
      const path = (gg) => { gg.moveTo(wp.s[0], wp.s[1]); gg.lineTo(wp.e[0], wp.e[1]); gg.lineTo(W0[0], W0[1]); gg.lineTo(tips[0][0], tips[0][1]); trail(gg); gg.closePath(); };
      // the wing is painted on its own layer, so tears can be punched through the membrane without cutting the body behind it
      const [lc, lg] = scratch(c.width, c.height, side); trackColours(lg, gg === g ? used : new Set()); lg.setTransform(roomy(g)); const LP = A.pen(lg);
      vol(lg, path, [memD, C.low, mem], 2.4, C.edge);
      lg.save(); lg.beginPath(); path(lg); lg.clip();
      // each panel is lit along its leading finger and falls into shadow toward the next one (the membrane sags between bones)
      for (let i = 0; i < tips.length; i++) { const a = tips[i], b = edge[i + 1], m1 = [a[0] + (b[0] - a[0]) * 0.42, a[1] + (b[1] - a[1]) * 0.42];
        LP.p([[W0[0], W0[1]], a, m1], memL); LP.p([[W0[0], W0[1]], a, [a[0] + (b[0] - a[0]) * 0.2, a[1] + (b[1] - a[1]) * 0.2]], C.lit); }
      // the shadowed trailing edge, and ripples fanning out of the wrist toward each scallop
      lg.beginPath(); lg.moveTo(tips[0][0], tips[0][1]); trail(lg); lg.lineWidth = 3.2; lg.strokeStyle = memD; lg.stroke();
      for (let i = 0; i < edge.length - 1; i++) { const sp = qpt(edge[i], sagP(edge[i], edge[i + 1], sag), edge[i + 1], 0.5); LP.l(W0[0] + (sp[0] - W0[0]) * 0.3, W0[1] + (sp[1] - W0[1]) * 0.3, sp[0], sp[1], 0.9 * px, outer ? C.low : memD);
        const s2 = qpt(edge[i], sagP(edge[i], edge[i + 1], sag), edge[i + 1], 0.25); LP.l(W0[0] + (s2[0] - W0[0]) * 0.5, W0[1] + (s2[1] - W0[1]) * 0.5, s2[0], s2[1], 0.8 * px, outer ? C.low : SH(mem, -0.2)); }
      if (pal.spots && !outer) { const R = RNG(311 + side); lg.fillStyle = dim(pal.spots); // the blue's speckled membrane
        for (let n = 0; n < 34; n++) { const i = (R() * tips.length) | 0, a = tips[i], b = edge[i + 1], u = R(), v = R() * (1 - u), x = W0[0] + (a[0] - W0[0]) * u + (b[0] - W0[0]) * v, y = W0[1] + (a[1] - W0[1]) * u + (b[1] - W0[1]) * v, r = (0.5 + R() * 0.9) * Math.max(1, px * 0.8);
          lg.beginPath(); lg.ellipse(x, y, r * 1.3, r, 0.5, 0, 7); lg.fill(); } }
      lg.restore();
      // bones: the arm, then long thin finger bones with a lit top edge, knuckles and claws
      const fr0 = Math.max(1.25, 1.1 * px), fr1 = Math.max(0.55, 0.55 * px);
      const soft = (pts, w0, w1) => { for (const [dx, dy, q, col] of [[0.4, 0.7, 1, C.low], [0, 0, 0.92, C.mem], [-0.2, -0.45, 0.42, memL]]) for (let i = 0; i < pts.length - 1; i++) { const a = i / (pts.length - 1), w = (w0 + (w1 - w0) * a) * 2 * q; LP.l(pts[i][0] + dx * w0 * 0.6, pts[i][1] + dy * w0 * 0.6, pts[i + 1][0] + dx * w0 * 0.6, pts[i + 1][1] + dy * w0 * 0.6, Math.max(px, w), col); } };
      if (outer) soft([wp.s, wp.e, W0], 2.4, 1.4); else { const hd = dim(pal.wingBack || body), h = [(wp.s[0] + wp.e[0]) / 2, (wp.s[1] + wp.e[1]) / 2 - 0.5]; tube(lg, [h, [(h[0] + wp.e[0]) / 2, (h[1] + wp.e[1]) / 2], wp.e], 2.6, 2.1, hd, 0.8, olOf(hd)); tube(lg, [wp.s, h, [h[0] * 0.4 + wp.e[0] * 0.6, h[1] * 0.4 + wp.e[1] * 0.6]], 3, 2.4, hd, 0.8, null); }
      if (!outer) tube(lg, [wp.e, [(wp.e[0] + W0[0]) / 2 + 0.6, (W0[1] + wp.e[1]) / 2], W0], 2.1, 1.6, bone, 0.7, bol);
      for (const tp of tips) { const mid = [W0[0] + (tp[0] - W0[0]) * 0.5 + (tp[1] - W0[1]) * 0.03, W0[1] + (tp[1] - W0[1]) * 0.5 - (tp[0] - W0[0]) * 0.03]; if (outer) { LP.l(W0[0], W0[1] + px, mid[0], mid[1] + px, px, C.low); LP.l(mid[0], mid[1] + px, tp[0], tp[1] + px, px, C.low); LP.l(W0[0], W0[1], mid[0], mid[1], 1.2 * px, memL); LP.l(mid[0], mid[1], tp[0], tp[1], px, memL); continue; } tube(lg, [W0, mid, tp], fr0, fr1, bone, 0.5, bol);
        LP.l(W0[0] + (tp[0] - W0[0]) * 0.12, W0[1] + (tp[1] - W0[1]) * 0.12 - fr0 * 0.4, W0[0] + (tp[0] - W0[0]) * 0.8, W0[1] + (tp[1] - W0[1]) * 0.8 - fr1 * 0.4, 0.8 * px, outer ? C.lit : SH(bone, 0.32)); }
      if (!outer) vol(lg, ell(W0[0], W0[1], 1.8, 1.7), tones(bone), 0.5, bol);
      { const d = Math.atan2(W0[1] - wp.e[1], W0[0] - wp.e[0]), c1 = Math.cos(d), s1 = Math.sin(d), L1 = 3.4 + T * 0.4; // the wrist's thumb claw, hooked forward
        vol(lg, poly([[W0[0] - s1 * 1.1, W0[1] + c1 * 1.1], [W0[0] + c1 * L1 - s1 * 0.6, W0[1] + s1 * L1 + c1 * 0.6], [W0[0] + c1 * L1 * 0.8 + s1 * 1.6, W0[1] + s1 * L1 * 0.8 - c1 * 1.6], [W0[0] + s1 * 1, W0[1] - c1 * 1]]), tones(claw), 0.35, olOf(claw)); }
      if (T >= 2) for (const tp of tips.slice(0, 3)) { const d = Math.atan2(tp[1] - W0[1], tp[0] - W0[0]); LP.p([[tp[0], tp[1]], [tp[0] + Math.cos(d + 0.6) * 2.6, tp[1] + Math.sin(d + 0.6) * 2.6], [tp[0] + Math.cos(d) * 1.2, tp[1] + Math.sin(d) * 1.2]], claw); }
      // tears: notches bitten out of the trailing edge and holes through the membrane, fixed per wing so they don't crawl
      const tear = pal.tear != null ? pal.tear : 0, nt = Math.round(tear * (T === 3 ? 1 : T === 2 ? 0.6 : 0.25) * 10);
      if (nt > 0) { const R = RNG(977 + side * 13 + T); lg.globalCompositeOperation = 'destination-out';
        for (let n = 0; n < nt; n++) { const i = (R() * (edge.length - 1)) | 0, cc = sagP(edge[i], edge[i + 1], sag), t = 0.15 + R() * 0.7, p = qpt(edge[i], cc, edge[i + 1], t), toW = Math.atan2(W0[1] - p[1], W0[0] - p[0]), d = (1.2 + R() * 2.4) * Math.max(1, px * 0.7);
          if (R() < 0.6) LP.p([[p[0] + Math.cos(toW + 1.4) * d * 0.7, p[1] + Math.sin(toW + 1.4) * d * 0.7], [p[0] + Math.cos(toW) * d * 1.6, p[1] + Math.sin(toW) * d * 1.6], [p[0] + Math.cos(toW - 1.3) * d * 0.7, p[1] + Math.sin(toW - 1.3) * d * 0.7], [p[0] - Math.cos(toW) * 2, p[1] - Math.sin(toW) * 2]], '#000');
          else { const q = [p[0] + Math.cos(toW) * d * 2.2, p[1] + Math.sin(toW) * d * 2.2]; LP.p([[q[0] - d * 0.6, q[1]], [q[0], q[1] - d * 0.45], [q[0] + d * 0.7, q[1] + d * 0.1], [q[0] - d * 0.1, q[1] + d * 0.5]], '#000'); } }
        lg.globalCompositeOperation = 'source-over'; }
      onto(gg, lc, k, [wp.s, wp.e, W0, ...tips, root]);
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
        : MV ? curve3(R0, [bx - 40, by + MV.tail[0]], [bx - 62, by + MV.tail[1]], [bx - 84, by + MV.tail[2]], N)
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
      else { const n = [4, 6, 9][T - 1], f = color === 'drake' ? 0.66 : 0.8; // (their last stretch carries the thagomizer)
        for (let i = 0; i < n; i++) { const j = Math.round(2 + i * (N * f - 2) / n), p = pts[j], r = (9 - 7 * j / N) * chub * 0.7, [tx, ty, nx, ny] = back(j), len = 2.5 + (T - 1) + px * 0.8, bx2 = p[0] + nx * r, by2 = p[1] + ny * r;
          P.p([[bx2 - tx * 1.8, by2 - ty * 1.8], [bx2 + nx * len - tx * len * 0.3, by2 + ny * len - ty * len * 0.3], [bx2 + tx * 1.6, by2 + ty * 1.6]], SH(pal.horn, -0.1)); } }
    }
    // the tail's end piece, drawn in the tail's own frame at its tip: Q(a, b) = a along the tail (outward), b toward its belly
    // (so b < 0 is its back, whichever way it curls). Lit from the top-left like the rest (the points move, not the light);
    // drawn a size up on the small (a wyrmling's spade would otherwise be a pixel or two)
    function tailEnd(pts, back, far) {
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
      } else if (color === 'black') { // the end of a stegosaurus' tail: pairs of long, strong spikes standing out to either side and up, swept back a little, bone with dark roots
        if (!far) vol(g, PL([[-3, -1.9], [2, -1.3], [6, -0.9], [10, -0.2], [6, 0.7], [2, 1.3], [-3, 1.9]]), tones(pal.body), 0.4, olOf(pal.body)); // the tail's own thin end runs on past them
        const m0 = pts[Math.round(N * 0.45)], m1 = pts[Math.round(N * 0.9)], ml = Math.hypot(m1[0] - m0[0], m1[1] - m0[1]) || 1, ax = (m1[0] - m0[0]) / ml, ay = (m1[1] - m0[1]) / ml, sd0 = back(Math.round(N * 0.6)), hv = -ay * sd0[2] + ax * sd0[3] > 0 ? 1 : -1, ox = -ay * hv, oy = ax * hv; // (the way the whole end of the tail lies, and its upper side: the spikes stay apart however it curls)
        [[[0.72, 9], [0.92, 9.5]], [[0.68, 14], [0.86, 14.5]], [[0.66, 20.5], [0.83, 21.5]]][T - 1].forEach(([f, L0], i) => { const j = Math.min(N - 1, Math.round(N * f)), p = pts[j], [, , nx, ny] = back(j), rr = (9 - 7.4 * j / N) * chub * 0.75, L = Math.max(L0 * s, 7 * px) * (far ? 0.94 : 1), e = Math.max([1.25, 1.55, 1.9][T - 1], 0.95 * px), hb = far ? SH(pal.horn, -0.36) : pal.horn, th = (far ? 0.3 : 0.74) + i * 0.1, up = far ? 0.75 : 0.1;
          const dx = ox * Math.cos(th) + ax * Math.sin(th), dy = oy * Math.cos(th) + ay * Math.sin(th), q = [p[0] + nx * rr * up + dx * 0.6, p[1] + ny * rr * up + dy * 0.6], bend = Math.sign(dx * ay - dy * ax) || 1; // (the near one springs from the flank and lies further back, its partner stands up behind the tail)
          claw({ p: [[q[0], q[1], e]], a: Math.atan2(dy, dx), h: bend * 0.2, L, pow: 0.9, dark: 0.2, root: tones(SH(hb, -0.52)) }, tones(hb), mixC(olOf(pal.body), '#05060a', 0.4)); });
        if (T >= 2 && !far) { const q = Q(4.2, 0.6); P.l(q[0], q[1], q[0], q[1] + 2 * s, lw(0.6), pal.glow); P.e(q[0], q[1] + 2.6 * s, 0.7 * s, 0.95 * s, pal.glow); } // acid dripping off the tip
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
    function legOf(x, y, phase, front, raking, up = 0) { const gy = gy0 - up;
      const len = (front ? 22 : 24) * (T === 1 ? 0.82 : 1);
      if (flying) return front ? { pts: [[x - 1, y - 5, 6.2], [x + 0.6, y + 2, 5.8], [x + 5, y + 9, 4.2], [x + 9, y + 14, 2.8]], melt: [7, 15], claws: 'hang' } // tucked under the belly, claws dangling
        : { pts: [[x - 1, y - 3, 8], [x + 1.6, y + 3, 7.4], [x - 0.4, y + 9, 4.9], [x + 1.8, y + 12, 3.7], [x + 4.4, y + 15, 2.7]], melt: [7, 15], claws: 'hang' };
      const q = T === 1 ? 0.8 : 1, q2 = T === 1 ? 0.45 : 1; // (a wyrmling's arm is shorter, its chin nearer)
      if (raking) return pose.atk === 1 ? { pts: [[x - 1, y + 1, 6.6], [x + 5.5 * q, y + 1.6, 6], [x + 12 * q, y - 0.4, 4.9], [x + 18.4 * q, y - 7 * q2, 4.1], [x + 24.4 * q, y - 13.4 * q2, 3.5], [x + 30 * q, y - 16.4 * q2, 3]], melt: [6, 12], claws: 'rake' } // raised high with the claws forward, then swept down and out
        : { pts: [[x - 1, y + 1, 6.6], [x + 5, y + 2.6, 5.9], [x + 12, y + 6.6, 4.9], [x + 19, y + 14, 4], [x + 26, y + 20.4, 3.1]], melt: [6, 12], claws: 'rake' };
      const fx = x + phase * 8 + (front ? 3 : 2);
      if (front) { const el = [x - 3 + phase * 3, y + len * 0.5], wr = [fx - 1.5, gy - 6]; // shoulder, upper arm, forearm down to a thick wrist
        return { pts: [[x + 1.4, y - 6, 6.4], [x + 0.4, y + 1, 6.5], [(x + el[0]) / 2 + 0.4, y + len * 0.3, 5.7], [el[0] + 0.4, el[1], 4.7], [(el[0] + wr[0]) / 2 + 0.8, (el[1] + wr[1]) / 2, 4], [wr[0], wr[1], 3.4], [fx + 0.6, gy - 3.6, 2.9], [fx + 4.2, gy - 2.3, 2.2], [fx + 7.2, gy - 1.5, 1.5]], melt: [10, 19], claws: 'foot', fx, up }; }
      const kn = [x + 7 + phase * 3, y + len * 0.42], hk = [x - 3 + phase * 5, y + len * 0.8]; // a big haunch, the shin to a hock that bends back, then the long metatarsal down to the foot
      return { pts: [[x - 1.4, y - 5, 8.2], [x + 1.2, y + 2, 8.3], [kn[0] - 0.8, kn[1] - 1, 5.7], [(kn[0] + hk[0]) / 2 + 0.8, (kn[1] + hk[1]) / 2, 4.5], [hk[0] + 0.5, hk[1], 3.7], [(hk[0] + fx) / 2 - 0.4, (hk[1] + gy - 2) / 2, 3.1], [fx - 0.6, gy - 3.7, 2.9], [fx + 3.4, gy - 2.3, 2.3], [fx + 6.6, gy - 1.5, 1.5]], melt: [10, 21], claws: 'foot', fx, up };
    }
    // the feet: three toes fanned out on the ground (far, middle, near), a fourth back from the heel, each an arched knuckle with a hooked
    // claw that grows with the dragon: neat on a wyrmling, great talons on the old. In the air they hang loose and curl; striking, they spread.
    // Each: { z: which side of the foot, p: [x, y, r]…, a: which way its claw points, h: how it hooks (+ down / inward), L: its length }
    function toesOf(l) { const px = 1 / k, gy = gy0 - (l.up || 0), N = l.pts.length - 1, L = Math.max([3.6, 5.6, 7.4][T - 1], [2, 3.6, 5][T - 1] * px), r = Math.max(1, 0.62 * px), lift = Math.min(1, (l.up || 0) / 4), hit = pose.atk === 2 ? 1.18 : 1;
      if (l.claws === 'foot') { if (px > 1.7) return []; const f = l.fx, sx = px > 1.1 ? 1.14 : 1, R = (p) => p.map(([x, y, q]) => [f + x * (x > 5 ? sx : 1), gy + y + (x > 0 ? x * 0.12 * lift : 0), q * r]), floor = gy0 + 0.2;
        return [{ z: -1, p: R([[1.6, -4.6, 2.2], [6.6 * hit, -7 * hit, 1.75], [10.2 * hit, -5.4 * hit, 1.5]]), a: 0.2, h: 1.35, L, floor }, { z: 1.4, p: R([[-1.6, -4, 1.9], [-4.6, -4.4, 1.5], [-6.4, -3, 1.3]]), a: Math.PI - 0.42, h: -1.25, L: L * 0.7, floor },
          { z: 0, p: R([[1.4, -3.6, 2.4], [5.4 * hit, -5, 2], [8.4 * hit, -2.9, 1.7]]), a: 0.24, h: 1.3, L: L * (px > 1.1 ? 0.92 : 1.02), floor }, { z: 1, p: R([[0.2, -3, 2.3], [1.6 * hit, -3, 2.05], [3 * hit, -1.2, 1.75]]), a: 0.24, h: 0.95, L: L * (px > 1.1 ? 0.8 : 0.92), floor }]; }
      const [x, y, e] = l.pts[N], [qx, qy] = l.pts[N - 1], d = Math.atan2(y - qy, x - qx), rake = l.claws === 'rake', fan = rake ? [-0.75, -0.15, 0.42, 1.35] : [-0.42, 0.02, 0.42, 1.5], s = rake ? 1.15 : 1;
      return fan.map((q, i) => { const a = d + q, b = a + (rake ? 0.16 : 0.62) * (i === 3 ? -0.4 : 1), m = Math.max(1, px * 0.75) * s * (i === 3 ? 0.8 : 1); return { z: i - 1, p: [[x, y, e * 0.72], [x + Math.cos(a) * 2.8 * m, y + Math.sin(a) * 2.8 * m, 1.55 * r], [x + Math.cos(a) * 2.8 * m + Math.cos(b) * 2.1 * m, y + Math.sin(a) * 2.8 * m + Math.sin(b) * 2.1 * m, 1.2 * r]], a: b + (rake ? 0 : 0.2), h: (rake ? 0.35 : 0.95) * (i === 3 ? -0.5 : 1), L: L * (rake ? 1.08 : 0.86) * (i === 3 ? 0.7 : 1) }; }); }
    // a leg as flesh: the limb down to the ball of the foot, then its toes
    const footed = (F0, l, o2) => { l.toes = toesOf(l); l.f = F0.tube('leg', l.toes.length && l.claws === 'foot' ? l.pts.slice(0, -1) : l.pts, o2); for (const t of l.toes) t.f = F0.tube('toe', t.p, { k: 0.8, kh: 0.9, z: (o2 ? 2.4 : 0) + 0.6, n: 3 }); };
    // a hooked claw, set in whole pixels so it stays crisp at any size: it springs up off the knuckle, then bends over to its point
    const claw = (t, ct, ring) => { const m = CPR.getTransform.call(g), [x, y, e] = t.p[t.p.length - 1], n = 14, C = [], w = Math.max(e * 0.92 * k, 0.95), L = t.L * k, tr = Math.atan2(m.b, m.a), up = Math.abs(Math.cos(t.a)) > 0.75 ? e * 0.2 * k : 0; let cx = m.a * (x - Math.cos(t.a) * e * 0.2) + m.c * (y - Math.sin(t.a) * e * 0.2) + m.e, cy = m.b * x + m.d * y + m.f - up;
      for (let i = 0; i <= n; i++) { const q = i / n, a = t.a + tr - t.h * 0.5 + t.h * 1.1 * q; C.push([cx, cy, w * Math.pow(1 - q, t.pow || 0.6), a]); cx += Math.cos(a) * L / n; cy += Math.sin(a) * L / n; } t.tip = C[n];
      const xs = C.map((q) => q[0]), ys = C.map((q) => q[1]), x0 = Math.floor(Math.min(...xs) - w - 2), x1 = Math.ceil(Math.max(...xs) + w + 2), y0 = Math.floor(Math.min(...ys) - w - 2), y1 = Math.ceil(Math.max(...ys) + w + 2), put = [], rim = [], Yg = t.floor == null ? 1e9 : Math.round(m.b * x + m.d * t.floor + m.f);
      for (let Y = y0; Y <= Math.min(y1, Yg - 1); Y++) for (let X = x0; X <= x1; X++) { let b = 9, v = 0, q0 = 0; for (let i = 0; i <= n; i++) { const q = C[i], dx = X + 0.5 - q[0], dy = Y + 0.5 - q[1], d = Math.hypot(dx, dy) - Math.max(0.52, q[2]); if (d < b) { b = d; v = (-Math.sin(q[3]) * dx + Math.cos(q[3]) * dy) / Math.max(0.6, q[2]); q0 = i / n; } } if (b <= 0) put.push([X, Y, (t.root && q0 < (t.dark || 0.26) ? t.root : ct)[v * (Math.cos(t.a) < 0 ? -1 : 1) < -0.35 ? 3 : v * (Math.cos(t.a) < 0 ? -1 : 1) > 0.45 && q0 < 0.85 ? 1 : 2]]); else if (b < 1) rim.push([X, Y]); }
      g.save(); CPR.setTransform.call(g, 1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = ring; for (const [X, Y] of rim) g.fillRect(X, Y, 1, 1); g.globalCompositeOperation = 'source-over'; for (const [X, Y, c] of put) { g.fillStyle = c; g.fillRect(X, Y, 1, 1); } g.restore(); };
    // the toes are put on from the far one to the near one, each with a soft crease round it where it lies over the next
    function paws(l, far, F0, bits, LY) { const c0 = color === 'white' ? '#8ba4ba' : pal.claw, cl = far ? SH(c0, -0.4) : c0, ct = tones(cl), px = 1 / k, col = far ? farC : body, crease = c32(tones(col)[px > 1.1 ? 1 : 0]), ring = px > 1.1 ? tones(col)[0] : mixC(olOf(cl), tones(col)[0], 0.45);
      if (l.toes.length) { for (const t of l.toes) { if (LY) A.part(g, LY[0], Object.assign({}, LY[1], { zp: t.z * 2.4 * k })); const at = (i) => F0.idx(t.f, i); F0.stamp((i) => { const j = at(i); return j >= 0 && t.f.sd[j] >= 0 && t.f.sd[j] < 1.1 && t.f.S[j] > 3 ? crease : false; }, 0, 'source-atop'); F0.stamp((i) => { const j = at(i); return j >= 0 && t.f.sd[j] < 0 && t.f.S[j] > 1; }, bits); claw(t, ct, ring); }
        if (l.claws === 'rake') { const m = CPR.getTransform.call(g), [x, y] = l.pts[0], X0 = Math.round(M0.a * bx + M0.e), Y0 = Math.round(M0.d * gy0 + M0.f); rake = { k: pose.atk === 1 ? 3 : 5, root: [m.a * x + m.c * y + m.e - X0, m.b * x + m.d * y + m.f - Y0], tips: l.toes.slice(0, 3).map((t) => [t.tip[0] - X0, t.tip[1] - Y0]), w: T }; } // where its three front claws end, px from the feet: js/fx.js drawRake draws their strokes
        return; }
      // a wyrmling's foot is set pixel by pixel: at this size a claw is one or two of them, and they must stay apart
      const gy = gy0 - (l.up || 0), fx = l.fx, toe = SH(col, -0.42), m = CPR.getTransform.call(g), X = (x, y) => Math.round(m.a * x + m.c * y + m.e), Y = (x, y) => Math.round(m.b * x + m.d * y + m.f), st = Math.max(2, Math.round(2.6 * k)) + (T > 1 ? 1 : 0), cw = Math.max(1, Math.round(1.7 * k)) + (T > 1 ? 1 : 0), x0 = X(fx + 7.4, gy) - st * 2 + (T > 1 ? 1 : 0), yb = Y(fx + 6, gy - 0.4), put = (x, y, w, c) => { g.fillStyle = c; g.fillRect(x, y, w, 1); };
      g.save(); CPR.setTransform.call(g, 1, 0, 0, 1, 0, 0);
      for (let i = 0; i < 3; i++) { const x = x0 + i * st; g.fillStyle = toe; g.fillRect(x - 1, yb - cw - (i < 2 ? 1 : 0), 1, cw + 1); if (cw > 1) { put(x, yb - 1, cw, ct[2]); put(x, yb - 2, cw - 1, ct[3]); put(x + 1, yb, cw, ct[1]); } else { put(x, yb - 1, 1, ct[2]); put(x, yb, 1, ct[1]); } }
      { const x = X(fx - 4.4, gy); put(x, yb - 1, 1, ct[2]); put(x - 1, yb, 1, ct[1]); } // the back toe's claw
      g.restore(); }
    const c32 = (cc) => { const p = A.hex(cc); return (0xff000000 | (p[2] << 16) | (p[1] << 8) | p[0]) >>> 0; };
    const farC = mixC(SH(body, -0.3), '#1a0c2c', 0.12);
    // ---- head (facing right) ----
    function drawHead(hx, hy, s) { if (o.headFn) { o.headFn(g, P, hctx); return; }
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
      // the white's horns: a carnotaurus' pair, short, thick and blunt, right over the eyes: out, up and bending forward; heavier with age
      const brow = (dx, dy, m, cc) => { const u = k * s, L = Math.max([7.6, 9.4, 11.6][T - 1], [4.8, 8, 0][T - 1] / u), e = Math.max([2.5, 2.8, 3.2][T - 1], 1.35 / u); claw({ p: [[5.6 + dx, [-8.8, -6.8, -5][T - 1] + dy, e * s]], a: -0.98, h: 1.75, L: L * s * m }, tones(cc), mixC(SH(cc, -0.62), '#10060f', 0.3)); }, hW = ['#6f8aa2', '#7d97ae', '#8ba4ba'][T - 1];
      if (color === 'white') { A.part(g, 'horn', { z: -0.42, zp: 0, mirror: false }); brow(Math.max(6.2, 3.4 / (k * s)), -0.4, 0.86, SH(hW, -0.32)); } // (the far one, past the brow)
      A.part(g, 'head');
      // the white dragon's skull: a smooth, sleek skull with a slightly hooked, beak-like snout
      const hp = 1 / (k * s), oc = olOf(body), jd = jawDrop, cl = pal.claw;
      const hdT = [hT[0], hT[1], hT[2], mixC(hT[2], hT[3], 0.6)];
      // lower jaw: a strong hinge at the back tapering to the chin, lower fangs along its top edge
      // (the back of the skull and the hinge of the jaw are one with the neck: the body's own hide, painted first. From behind the
      // eye on, the face goes over it, with no contour where the two meet)
      const face = (fn) => { g.save(); g.beginPath(); poly([[1.6, -60], [1.6, -7], [4.2, -3], [4.6, 2], [6.4, 6], [6.4, 60], [160, 60], [160, -60]])(g); g.clip(); fn(); g.restore(); };
      const line = (path) => { g.save(); g.globalCompositeOperation = 'source-atop'; g.beginPath(); path(g); g.lineWidth = 2.2 * hp; g.lineJoin = 'round'; g.strokeStyle = oc; g.stroke(); g.restore(); }; // (its contour, only over what is already painted)
      stampSkull();
      const yj = (x) => 4.2 + (x - 6) / 16 * (0.8 + jd * 0.88), jaw = poly([[-7, 1], ...(open > 0.3 ? [[4.4, 3.6], [12, yj(12)], [22.3, yj(22.3)]] : [[6, 3.4], [22.5, 4.2 + jd * 0.6]]), [24.6, 5.4 + jd * 0.75], [22.6, 8.2 + jd * 0.95], [9, 9.2 + jd * 0.55], [-2.5, 9.4], [-6.5, 6.5]]);
      face(() => { line(jaw); vol(g, jaw, tones(SH(body, -0.06)), 0.8); });
      if (open > 0.3) { // mouth interior, tongue, glow of the breath
        // the corner of the mouth sits back under the eye, a short taut web of skin at the hinge; ahead of it you see out between the jaws
        P.l(11, yj(11) - 0.3, 21.6, yj(21.6) - 0.3, 2 * hp, SH(body, -0.5)); // the far side's rim
        P.p([[3, 2], [11.4, 3.2], [9.4, (3.4 + yj(9.4)) / 2], [12, yj(12) + 0.8], [4.6, 5.4]], '#5a1018');
        P.p([[7, yj(7) - 0.2], [12.4, yj(12.4) - 1.5], [16.6, yj(16.6) - 1.9], [18.6, yj(18.6) - 2.6], [18, yj(18) - 0.3], [12, yj(12) + 0.9]], '#c8404a');
        if (open >= 1) P.e(9.6, (3.6 + yj(9.6)) / 2 + 0.2, 1.9, 1.5, pal.glow); // its breath, kindling in the throat
      }
      for (let i = 0; i < 5; i++) { const x = 7 + i * 3.4, y = open > 0.3 ? yj(x) : 4 + jd * (0.25 + i * 0.075); if (open > 0.3 && i < 1) continue; vol(g, poly([[x - 0.9, y + 0.8], [x + 0.2, y - (i === 4 ? 2.6 : 1.7)], [x + 0.9, y + 0.8]]), tones(cl), 0.3); } // lower teeth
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
      if (color === 'black') { // its horns swell where they settle into the skull: three heavy rings stepping down into the horn, held in a lip of small scales (put on before the brow and the eye, so they never hide them)
        const w = hw * 1.3, d = Math.hypot(ram[1][0] - ram[0][0], ram[1][1] - ram[0][1]), ux = (ram[1][0] - ram[0][0]) / d, uy = (ram[1][1] - ram[0][1]) / d, t0 = w * 0.5, st = w * 0.8, rr = [1.34, 1.2, 1.08].map((q) => q * w), gr = tones(SH(hc, -0.28)), at = (t, e = 0) => [ram[0][0] + ux * t - uy * e, ram[0][1] + uy * t + ux * e];
        const swell = (gg) => { for (let i = 0; i < 3; i++) for (let j = 0; j <= 4; j++) { const [x, y] = at(t0 + st * (i + j / 5)); for (let q = 0; q < 12; q++) { const a = (q + 0.5) * Math.PI / 6, X = x + Math.cos(a) * rr[i] * 1.02, Y = y + Math.sin(a) * rr[i] * 1.02; if (q) gg.lineTo(X, Y); else gg.moveTo(X, Y); } gg.closePath(); } }, ring = (i, dt, cc) => { const p = [-1, -0.5, 0, 0.5, 1].map((e) => at(t0 + st * i + dt + rr[i] * Math.sqrt(1 - e * e * 0.9), e * rr[i])); g.beginPath(); p.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = cc; g.lineWidth = 1.15 * hp; g.stroke(); };
        A.part(g, 'horn', { z: 0.4 }); { const e = t0 + st * 2.6, a = at(e, -60), b = at(e, 60), b2 = at(e - 60, 60), a2 = at(e - 60, -60); g.save(); g.beginPath(); poly([a, b, b2, a2])(g); g.clip(); g.beginPath(); swell(g); g.lineWidth = 2.2 * hp; g.strokeStyle = gr[0]; g.stroke(); g.restore(); } /* (its line stops where it runs on into the horn) */ vol(g, swell, tones(hc), 0.8, null, true);
        g.save(); g.beginPath(); swell(g); g.clip(); for (let i = 0; i < 3; i++) { if (T < 3 && i === 1) continue; ring(i, -w * 0.62, gr[1]); if (T > 2) ring(i, -w * 0.62 + 1.1 * hp, SH(hc, 0.35)); } g.restore(); A.part(g, 'head');
        for (const [a, e] of [[-1.05, 0.44], [-0.45, 0.5], [0.15, 0.5], [0.75, 0.46]]) { const b = Math.atan2(-uy, -ux) + a, [x, y] = at(t0); vol(g, ell(x + Math.cos(b) * rr[0] * 0.98, y + Math.sin(b) * rr[0] * 0.98, Math.max(e * w, 0.9 * hp), Math.max(e * w, 0.9 * hp) * 0.86), tones(SH(body, 0.06)), 0.5, oc); } }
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
      if (color === 'white') { A.part(g, 'horn', { z: 0.42, zp: 0, mirror: false }); brow(0, 0, 1, hW); if (T > 2) P.p([[2.4, -4.9], [5.6, -4.2], [9.4, -4.8], [9.2, -6.2], [5.6, -5.9], [2.8, -6.6]], SH(body, 0.02)); A.part(g, 'head'); } // the near one, its root set in the brow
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
      if (color === 'white' && T === 1) { const m = CPR.getTransform.call(g), X = Math.floor(m.a * (ex + 0.4) + m.c * ey + m.e), Y = Math.floor(m.b * (ex + 0.4) + m.d * ey + m.f); g.save(); CPR.setTransform.call(g, 1, 0, 0, 1, 0, 0); g.fillStyle = pal.eye; g.fillRect(X, Y, 1, 1); g.fillStyle = mixC(SH(body, -0.62), '#10060f', 0.3); g.fillRect(X + 1, Y, 1, 1); g.restore(); } // (whole pixels, or the wyrmling's eye is lost under its horn)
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

    // ---- the black's bones, grown out through the hide: a row of vertebrae from the nape to the spikes of the tail, each a chunky block
    // with a spine on it (tallest over the shoulders), and ribs curving down from them over the flanks, thinning away into the scales
    // before the belly. Set in whole pixels in a picture of their own (B): what lies on the hide is put into the hide's picture, so every
    // part that is stamped from it carries its own share; the rest, standing clear of the back, is returned as a function that paints it
    function boneBack(F, trunk, s0, sHip, sNeck, sEnd) {
      const W1 = c.width, H1 = c.height, B = new Uint32Array(W1 * H1), col = (cc) => { const p = A.hex(cc); (used.keep = used.keep || new Map()).set((p[0] << 16) | (p[1] << 8) | (p[2] & 252), p); return c32(cc); }, BT = BONE.map(col), RIM = col(mixC(olOf(body), '#05060a', 0.4)), sink = [mixC(BONE[1], body, 0.35), mixC(BONE[1], body, 0.7)].map(col);
      const hideAt = (x, y) => { const X = x - F.x, Y = y - F.y; if (X < 0 || Y < 0 || X >= F.w || Y >= F.h) return -1; const i = Y * F.w + X; return F.D[i] < 0 ? i : -1; };
      // the trunk's line at s (design units from the tip of the tail): x, y, radius (canvas pixels), toward the head, the way out of the back
      const pt = trunk.pts, sAtI = trunk.at, at = (s) => { let i = 1; while (i < sAtI.length - 1 && sAtI[i] < s) i++; const a = pt[i - 1], b = pt[i], f = Math.max(0, Math.min(1, (s - sAtI[i - 1]) / (sAtI[i] - sAtI[i - 1] || 1))), a2 = pt[Math.max(0, i - 3)], b2 = pt[Math.min(pt.length - 1, i + 2)], tx = b2[0] - a2[0], ty = b2[1] - a2[1], L = Math.hypot(tx, ty) || 1; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, tx / L, ty / L, ty / L, -tx / L]; };
      // one bone: every pixel ok(x, y) picks inside a box, lit from the top left, a dark line round it where it lies over hide or another bone
      const bone = (ok, x0, y0, x1, y1, tone, rim = true) => { x0 = Math.max(1, Math.floor(x0) - 1); y0 = Math.max(1, Math.floor(y0) - 1); x1 = Math.min(W1 - 2, Math.ceil(x1) + 1); y1 = Math.min(H1 - 2, Math.ceil(y1) + 1); const w = x1 - x0 + 1, h = y1 - y0 + 1; if (w < 1 || h < 1) return; const M = new Uint8Array(w * h), m = (x, y) => x >= 0 && y >= 0 && x < w && y < h && M[y * w + x];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (ok(x + x0 + 0.5, y + y0 + 0.5)) M[y * w + x] = 1;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = (y + y0) * W1 + x + x0; if (!m(x, y)) { if (rim && (m(x - 1, y) || m(x + 1, y) || m(x, y - 1) || m(x, y + 1)) && (B[j] || hideAt(x + x0, y + y0) >= 0)) B[j] = RIM; continue; }
          const l = !m(x - 1, y) || !m(x, y - 1), d = !m(x + 1, y) || !m(x, y + 1); B[j] = tone(l && !d ? 3 : d && !l ? 1 : 2, x + x0, y + y0); } };
      const area = (pg, tone, rim) => { const xs = pg.map((q) => q[0]), ys = pg.map((q) => q[1]); bone((x, y) => { let r = false; for (let i = 0, j = pg.length - 1; i < pg.length; j = i++) { const [a, b] = pg[i], [e, d] = pg[j]; if ((b > y) !== (d > y) && x < (e - a) * (y - b) / (d - b) + a) r = !r; } return r; }, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), tone, rim); };
      const plain = (t) => BT[t];
      // ribs first (the vertebrae sit on their roots): f where on the trunk, then down and back round the flank
      const nR = [3, 4, 6][T - 1], gap = [10.5, 9.8, 7.6][T - 1], w0 = [1.6, 3.2, 4][T - 1], w1 = [1, 1.6, 1.7][T - 1], sR = sNeck + [2, 5, 7][T - 1];
      for (let r = nR - 1; r >= 0; r--) { const s = sR - r * gap, len = [0.84, 0.98, 1.06, 1.06, 1, 0.9][r], C = [], n = 26; for (let i = 0; i <= n; i++) { const q = i / n, a = 0.3 + (1.86 * len - 0.3) * q, p = at(s - 5 * Math.sin(q * 2) - 2.5 * q), u = Math.cos(a) * p[2]; C.push([p[0] + p[5] * u, p[1] + p[6] * u, (w0 + (w1 - w0) * Math.pow(q, 0.8)) / 2, q]); }
        let v = 0; const near = (x, y) => { let b = 1e9; for (let i = 0; i <= n; i++) { const q = C[i], dx = x - q[0], dy = y - q[1], d = Math.sqrt(dx * dx + dy * dy) - q[2]; if (d < b) { b = d; v = q[3]; } } return b; }, xs = C.map((q) => q[0]), ys = C.map((q) => q[1]);
        bone((x, y) => near(x, y) <= 0, Math.min(...xs) - 2, Math.min(...ys) - 2, Math.max(...xs) + 2, Math.max(...ys) + 2, (t, x, y) => { near(x + 0.5, y + 0.5); const q = v; return q > 0.94 ? sink[1] : q > 0.85 ? sink[t > 1 ? 0 : 1] : q > 0.68 ? BT[t > 2 ? 2 : 1] : BT[t]; }, true); }
      // the vertebrae, tail to nape
      const top = [3.2, 7.6, 13][T - 1], sp = [10, 7.4, 6.4][T - 1], sW = sNeck + 1, s1 = sEnd - 6; let e = 0;
      for (let s = s0; s < s1; e++) { const f = s < sHip ? 0.2 + 0.28 * (s - s0) / (sHip - s0) : s < sW ? 0.48 + 0.52 * sstep(sHip, sW, s) : 1 - 0.68 * Math.pow((s - sW) / (s1 - sW), 0.8), size = 0.62 + 0.38 * Math.min(1, f * 1.5), [x, y, r, tx, ty, nx, ny] = at(s), ex = x + nx * (r - 0.6), ey = y + ny * (r - 0.6), hw = sp * k * 0.36 * size, h = top * f * (T === 3 ? (e % 2 ? 0.8 : 1.06) : 1), X = Math.round(ex), Y = Math.round(ey), Q = (u, v) => [X + tx * u + nx * v, Y + ty * u + ny * v];
        if (T === 1) { area([Q(-1, -1.1), Q(1, -1.1), Q(1, 1), Q(-1, 1)], plain); if (h > 1.6) area([Q(-1, 0.6), Q(0.2, 0.6), Q(-0.6, h)], plain, false); }
        else { const b = T === 3 ? 2.6 : 1.8, up = T === 3 ? 1.6 : 1.2; if (h > 2) area([Q(hw * 0.75, up - 1), Q(hw * 0.4 - h * 0.08, h * 0.5), Q(-h * 0.3, h + up), Q(-hw * 0.55 - h * 0.12, h * 0.45), Q(-hw * 0.7, up - 1)], plain); // the spine, laid back
          area([Q(-hw, -b * 0.7), Q(-hw * 0.6, -b), Q(hw * 0.6, -b), Q(hw, -b * 0.7), Q(hw, up * 0.6), Q(hw * 0.6, up), Q(-hw * 0.6, up), Q(-hw, up * 0.6)], plain); }
        s += sp * (0.72 + 0.28 * Math.min(1, f * 1.5)); }
      // on the hide: never over the belly's plates, a leg past its shoulder, or the root of the wing
      F.repaint((i, x, y) => { const v = B[y * W1 + x]; if (!v || F.base[i]) return 0; const q = F.groups[F.OW[i]]; if (q && q.name !== 'trunk') { const j = F.idx(q, i); if (q.name === 'toe' || (j >= 0 && q.S[j] > (q.name === 'wing' ? 3.5 : 10))) return 0; } return v; });
      return () => { const [bc, bg] = scratch(W1, H1, 'bone'); bg.putImageData(new ImageData(new Uint8ClampedArray(B.buffer), W1, H1), 0, 0); g.save(); CPR.setTransform.call(g, 1, 0, 0, 1, 0, 0); CPR.drawImage.call(g, bc, 0, 0, W1, H1, 0, 0, W1, H1); g.restore(); };
    }

    // ---------- compose: far wing, tail, far legs, body, neck, head, near legs, near wing ----------
    g.save(); g.translate(bx, by); g.rotate(tilt); g.translate(-bx, -by);
    if (hasWings) drawWing(-1);
    // ---- the body, one mass from the tip of the tail to the back of the skull (flesh(), above) ----
    const nx0 = bx + 20, ny0 = by - 6, hx = bx + 20 + 30 * neckL + (MV ? MV.hx : 0), hy = by - 6 - 34 * neckL + (MV ? MV.hy : open ? 3 : 0) + (flying ? 2 : 0), hs = head * 1.05;
    const neck = curve([nx0, ny0], o.neckCtl ? [nx0 + o.neckCtl[0] * neckL, ny0 + o.neckCtl[1] * neckL] : [nx0 + 18 * neckL, ny0 - 4], [hx - 4, hy + 4], 9); // (o.neckCtl: wyverns arch theirs like a raised cobra)
    const TK = []; for (let i = TN; i >= 0; i -= 2) TK.push([tailPts[i][0], tailPts[i][1], (9 - 7.4 * i / TN) * chub]); // tail
    const iHip = TK.length; TK.push([bx - 15, by - 1, bodyRY * 0.7], [bx - 8, by - 1.7, bodyRY * 0.77], [bx + 1, by - 1.3, bodyRY * 0.93], [bx + 9, by - 0.8, bodyRY * 1.07], [bx + 15, by - 1.9, bodyRY * 1.02]); // loins, waist, a deep chest
    const iNeck = TK.length; for (let i = 1; i <= 9; i++) TK.push([neck[i][0], neck[i][1], (9.5 * chub + (6.2 - 9.5 * chub) * i / 9) * (i < 4 ? 1 + 0.07 * (4 - i) : 1)]); // neck
    const F = flesh(g, used, k), trunk = F.tube('trunk', TK, { n: 3 }), sAt = (i) => trunk.at[i * 3], sHip = sAt(iHip), sNeck = sAt(iNeck), sEnd = trunk.L;
    const hdA = MV ? MV.pitch : open ? -0.12 * open : 0, hdP = (x, y, r) => [hx + (x * Math.cos(hdA) - y * Math.sin(hdA)) * hs, hy + (x * Math.sin(hdA) + y * Math.cos(hdA)) * hs, r * hs];
    const cobra = color === 'wyvern', jd0 = open * 9, skull = cobra ? null : F.tube('skull', [hdP(-3.4, 0.2, 6.4), hdP(0.4, -0.9, 7.5), hdP(6, -1.4, 5.7)], { k: 4 }), hinge = cobra || o.flesh ? null : F.tube('hinge', [hdP(-3.4, 4.2, 4.6), hdP(1.2, 4.9 + jd0 * 0.18, 4.3), hdP(6.4, 5.7 + jd0 * 0.42, 3.4)], { k: 4 });
    const own = o.flesh ? o.flesh(F, hdP, open) : null; // (a head of its own, melted into the same flesh)
    const FW = GA && (frontLegs ? [GA.hn, GA.fn, GA.hf, GA.ff] : [GA.n, GA.n, GA.f, GA.f]), LG = MV ? MV.legs : FW ? FW.map((F) => F.x / 8) : [sw, -sw, -sw, sw], UP = MV ? MV.lift : FW ? FW.map((F) => -F.y) : [0, 0, 0, 0]; // near hind, near fore, far hind, far fore: how far forward (-1..1), how far off the ground
    const LN = [legOf(bx - 13, by + 8, LG[0], false, false, UP[0])]; if (frontLegs) LN.push(legOf(bx + 18, by + 8, LG[1], true, av === 'claw', UP[1]));
    for (const l of LN) footed(F, l, { z: 2.4, melt: l.melt, k: 4 });
    let wingRoot = null; if (hasWings) { const wp = wingPts(1), q = (f) => [wp.s[0] + (wp.e[0] - wp.s[0]) * f, wp.s[1] + (wp.e[1] - wp.s[1]) * f]; // the near wing grows out of a shoulder of its own
      wingRoot = F.tube('wing', [[wp.s[0] - 1, wp.s[1] + 7, flying ? 4.4 : 5.4], [...q(0), flying ? 3.5 : 3.8], [...q(0.35), 2.9], [...q(0.75), 2.5], [...q(1), 2.1]], { z: -1.2, flat: 0.8, kh: 0.8, melt: [9, 18], k: flying ? 4 : 2.4 }); }
    F.build();
    const px = 1 / k, vb = (s) => (s < sHip ? 0.2 + 0.2 * sstep(sHip - 26, sHip, s) : s < sNeck ? 0.4 + 0.06 * sstep(sHip, sHip + 14, s) - 0.02 : 0.44 - 0.22 * sstep(sNeck, sNeck + 16, s));
    F.light({ col: body, belly, vb, seam: 5.6, rings: (s) => 0.9 * (1 - sstep(sHip - 34, sHip - 8, s)), tex: MV ? 0.34 : px > 1.9 ? 0.45 : px > 1.2 ? 0.7 : 1.3, keep: px > 1.2 ? 11 : 14, at: [bx, by] }); // (the tail's rings fade out as it swells into the hips)
    const hctx = { F, T, k, px, bx, by, gy, hx, hy, hs, hdA, hdP, open, trunk, skull, own, LN, sHip, sNeck, sEnd, used, pal, pose, tailPts, tailBack, chub, body, TK, iHip }; if (o.hide) o.hide(g, hctx);
    // glowing veins (T2+), like the reference's lightning-veined dragon: branching lines of the dragon's element over the hide, each
    // with a dim halo and a hot core, running on over every join
    { const lines = [], vein = (box, seed, n) => { const R = RNG(seed), walk = (x, y, a, len, depth) => { const pl = [[x, y]]; for (let st = 0; st < len; st++) { x += Math.cos(a) * px * 1.6; y += Math.sin(a) * px * 1.6; a += (R() - 0.5) * (T === 3 ? 1.2 : 1.7); pl.push([x, y]); if (depth < 1 && R() < 0.14) walk(x, y, a + (R() < 0.5 ? 1 : -1) * 0.9, len * 0.5, depth + 1); } lines.push(pl); };
        for (let i = 0; i < n; i++) walk(box[0] + R() * (box[2] - box[0]), box[1] + R() * (box[3] - box[1]), R() * 6.28, T === 3 ? 6 + R() * 7 : 4 + R() * 5, 0); };
      if (veinsOn) { const t3 = T === 3; vein([bx - 4, by - 9, bx + 26, by + 6], 78 + T, t3 ? (px > 1 ? 2 : 4) : 2); vein([bx - 20, by - 4, bx - 4, by + 18], 53 + T, t3 ? (px > 1 ? 2 : 3) : 1); vein([nx0, hy + 8, hx - 2, by], 91 + T, t3 ? 4 : 2); vein([bx - 56, by + 2, bx - 22, by + 14], 33 + T, t3 ? (px > 1 ? 2 : 4) : 2);
        const halo = mixC(SH(pal.glow, -0.45), body, 0.35), core = mixC(pal.glow, '#ffffff', 0.55); for (const l of lines) F.line(l, halo, true); for (const l of lines) F.line(l, pal.glow); for (const l of lines) for (let i = 2; i < l.length; i += 4) F.line([l[i], l[i]], core); }
      if (T >= 3 && o.scars !== false) { const R = RNG(5 + color.length), sc = mixC(body, '#ffebdc', 0.55); for (let i = 0; i < 4; i++) { let x = bx - 16 + R() * 34, y = by - 6 + R() * 14; const l = []; for (let st = 0; st < 6; st++) { l.push([x, y]); x += px; y += R() < 0.5 ? px : 0; } F.line(l, sc); } } } // pale battle scars
    const bones = color === 'black' && !o.spine ? boneBack(F, trunk, sAt((TN - Math.round(TN * 0.6)) / 2), sHip, sNeck, sEnd) : null; // (before the parts are stamped: they lie in the hide's own picture)
    // which part of the body a pixel is: by how far along the trunk it lies (parts overlap a little, so each is round to its own end)
    const along = (a, b) => (i) => { if (F.D[i] >= 0) return false; const j = F.idx(trunk, i); return j >= 0 && trunk.sd[j] < 4 * k && trunk.S[j] >= a && trunk.S[j] <= b && !(wingRoot && trunk.sd[j] > 1 && F.inside(wingRoot, i)); }; // (the wing's own root goes with the wing)
    const inLeg = (l) => (i) => F.inside(l.f, i), ringOf = (l, colr) => (i) => { const j = F.idx(l.f, i); return j >= 0 && l.f.sd[j] >= 0 && l.f.sd[j] < 1.2 && l.f.S[j] > l.melt[1] - 2 ? colr : false; };
    const stampSkull = () => F.stamp((i) => { if (F.D[i] >= 0) return false; const a = F.idx(skull, i), b = F.idx(hinge, i); return (a >= 0 && skull.sd[a] < 1.5) || (b >= 0 && hinge.sd[b] < 1.5); }, 3);
    // the spine: over the hips, back and withers, up the top of the neck to the skull. Dorsal spikes (or the green's webbed fin) are
    // set on it, so they stay on the body in every pose: walking, flying, rearing, biting. Drawn before the hide: they grow out of it
    A.part(g, 'spine'); if (o.spine) o.spine(g, P, hctx); else if (bones) bones(); else { tailCrest();
    { const D3 = spline3(TK, 3), spine = []; let last = -9; for (let i = (iHip - 1) * 3; i < D3.length - 3; i++) { const s = trunk.at[i]; if (s - last < 2.8) continue; last = s; const a = D3[i - 1], b = D3[i + 1], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1, r = D3[i][2] - 1.8; spine.push([D3[i][0] + (ty / L) * r, D3[i][1] - (tx / L) * r]); }
      if (color === 'green') fin(spine, (q) => (3.6 + T * 2.2) * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, q * 1.15))), SH(pal.memL, 0.32));
      else if (color === 'white') iceRidge(spine, (q) => (3.2 + T * 2) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, q * 1.1))));
      else { const nSp = o.spikes || [4, 7, 10][T - 1];
        for (let i = 0; i < nSp; i++) {
          const t = nSp > 1 ? i / (nSp - 1) : 0.5, j = Math.max(1, Math.min(spine.length - 2, Math.round(t * (spine.length - 1)))), p = spine[j], a = spine[j - 1], b = spine[j + 1];
          const tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1, ux = tx / L, uy = ty / L, nx = uy, ny = -ux, len = (4.2 + T * 1.7 + px * 0.9) * (1 - Math.abs(t - 0.4) * 0.6);
          vol(g, poly([[p[0] - ux * 2.4, p[1] - uy * 2.4], [p[0] + nx * len - ux * len * 0.3, p[1] + ny * len - uy * len * 0.3], [p[0] + ux * 2.4, p[1] + uy * 2.4]]), tones(SH(pal.horn, -0.12)), 0.5);
        } } } }
    const LZ = { z: T === 3 ? 0.76 : 0.84, zs: 0.8 }; // (a lean trunk: the legs stand a little wider on it, so they stay apart from the front)
    A.part(g, 'legF', { z: -LZ.z, zs: LZ.zs });
    { const LF = [legOf(bx - 16, by + 6, LG[2], false, false, UP[2])]; if (frontLegs) LF.push(legOf(bx + 15, by + 6, LG[3], true, false, UP[3])); const FF = flesh(g, used, k); for (const l of LF) footed(FF, l); FF.build().light({ col: farC, tex: px > 1.2 ? 0.4 : 0.8, at: [bx, by] }); FF.stamp((i) => FF.D[i] < 0); for (const l of LF) paws(l, true, FF, 0, ['legF', { z: -LZ.z, zs: LZ.zs }]); }
    A.part(g, 'tail'); if (color === 'black') tailEnd(tailPts, tailBack, true); F.stamp(along(-1, sHip + 7)); if (o.tailEnd) o.tailEnd(g, P, hctx); else tailEnd(tailPts, tailBack);
    A.part(g, 'body', { zs: 0.76 }); F.stamp(along(sHip - 6, sNeck + 6), 1);
    A.part(g, 'neck'); F.stamp(along(sNeck - 3, sEnd + 1), 2);
    drawHead(hx, hy, hs);
    A.part(g, 'legN', LZ); for (const l of LN) { F.stamp(ringOf(l, c32(olOf(body))), 0, 'source-atop'); F.stamp(inLeg(l), 3); paws(l, false, F, 2, ['legN', LZ]); if (l !== LN[LN.length - 1]) A.part(g, 'legN', LZ); } // (a dark line only where a leg passes in front of something it isn't part of)
    if (o.extra) { A.part(g, 'saddle'); o.extra(g, P, Object.assign({ bodyRX, bodyRY, flying, sw, head }, hctx)); }
    if (hasWings) { drawWing(1); if (wingRoot) F.stamp((i) => { const j = F.idx(wingRoot, i); return j >= 0 && wingRoot.sd[j] < 0 && wingRoot.S[j] > 4 && wingRoot.S[j] < 7 + wingRoot.L * 0.45; }, 1); }
    g.restore();
    g.setTransform(1, 0, 0, 1, 0, 0);
    A.part(g, null); dfinish(c, used);
    if (o.postFinish) o.postFinish(c, k, OY);
    // face anchor for card close-ups (head centre in canvas px)
    const fxp = (hx + 8 * head) * k, fyp = (hy - 1 + OY) * k;
    const fr = frame(c, bx * k, (gy + OY) * k, (gy - 14) * k, { x: fxp, y: fyp, r: 14 * head * k }); if (rake) fr.rake = rake; return fr;
  }
  for (const col of Object.keys(DPAL)) {
    A.register('dragon_' + col, (pose, tier) => cached(`d|${col}|${tier}|${pose.walk || 0}|${pose.atk || 0}|${pose.wing || 0}|${pose.atkVar || ''}`, () => drawDragon(col, pose, tier, { shrink: G.artScale('dragon_' + col, tier) })), { fly: true, atkVars: ['claw'] });
  }
  // alias: packs, icons and old references keep working (adult red dragon art)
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
    const yj = (x) => 3.4 + (x - 4) / 13.6 * jawDrop * 0.85; vol(g, poly([[-3, 2.4], ...(open > 0.25 ? [[3.6, 3.2], [17.4, yj(17.4)]] : [[17.6, 3 + jawDrop * 0.62]]), [16.4, 5.6 + jawDrop], [4, 6.6 + jawDrop * 0.25], [-2.5, 5.6]]), tones(SH(body, -0.12)), 0.7, olc(body));
    P.p([[3, 5.2 + jawDrop * 0.2], [16.2, 4.4 + jawDrop * 0.95], [16, 5.6 + jawDrop], [4, 6.6 + jawDrop * 0.25]], SH(belly, -0.12)); // pale chin scales
    if (open > 0.25) {
      // the corner of the mouth sits back under the eye, a short web of skin at the hinge; ahead of it you see out between the jaws
      P.p([[0, 2.6], [8.6, 3], [6.8, (3.2 + yj(6.8)) / 2], [9.2, yj(9.2) + 0.7], [0, 4.8]], '#4a0e16'); P.p([[1, 3], [6.6, 3.2], [5.6, yj(5.6) + 0.2], [2, 4.2]], '#7a1a26');
      for (let i = 0; i < 2; i++) { const x = 11 + i * 3.4, y = yj(x); P.p([[x - 1, y + 0.7], [x, y - 1.4], [x + 1, y + 0.7]], pal.claw); }
      if (open > 0.6) { const ty = 4 + jawDrop * 0.45, tx = 24 + 4 * open; // forked tongue
        L(6, yj(6) - 0.4, 12, yj(12) - 1.1, 1.2, '#c8384e'); L(12, yj(12) - 1.1, tx, ty, 1.2, '#c8384e'); L(tx, ty, tx + 3, ty - 2, 0.9, '#c8384e'); L(tx, ty, tx + 3, ty + 1.8, 0.9, '#c8384e'); }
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
  A.register('wyvern', (pose, tier) => cached(`w|${tier}|${pose.walk || 0}|${pose.atk || 0}|${pose.wing || 0}|${pose.atkVar || ''}`, () => drawWyvern(pose, tier)), { fly: true });

  // ---------------------------------------------------------------------------------------------
  // DRAKE RIDERS (rare): a kobold lancer on a wingless drake; its tack, his armour and the drake's own horns and spikes grow per tier.
  // The drake is one flesh from nose to tail (flesh()): its markings and everything that lies close on it (saddle blanket, girth, breast
  // strap, barding, chanfron) are painted into that hide, so they follow its curve. What stands off it is set pixel by pixel.
  // ---------------------------------------------------------------------------------------------
  const KPAL = { body: '#a0662e', back: '#5c3320', belly: '#e2c184', mem: '#5a3a1c', memL: '#8a5a2a', horn: '#e8dab0', eye: '#ffd23a', glow: '#ff9a2a', claw: '#f0e6cc' };
  // ---- whole pixels: shapes are worked out as maps of pixels (key: x + y * 4096) and laid down with a dark line round them, only over what is there already ----
  const raw = (g, fn) => { g.save(); CPR.setTransform.call(g, 1, 0, 0, 1, 0, 0); fn(); g.restore(); };
  const lay = (g, px, ol) => raw(g, () => { if (ol) { const e = new Set(); for (const q of px.keys()) for (const d of [1, -1, 4096, -4096]) if (!px.has(q + d)) e.add(q + d); g.globalCompositeOperation = 'source-atop'; g.fillStyle = ol; for (const q of e) g.fillRect(q % 4096, Math.floor(q / 4096), 1, 1); g.globalCompositeOperation = 'source-over'; }
    let last = null; for (const [q, c] of px) { if (c !== last) g.fillStyle = last = c; g.fillRect(q % 4096, Math.floor(q / 4096), 1, 1); } });
  // four tones of a colour, hue-shifted like the hide's: [deep, shade, itself, lit]
  const four = (c) => memoC('4' + c, () => { const t = tonesHS(c); return [t[0], t[1], c, mixC(SH(c, 0.3), '#fff0c8', 0.18)]; }), darkOf = (c) => olOf(c);
  // a rounded limb through [x, y, r] (canvas pixels), lit from the top left; o: { bands: [every, width, ramp], into: a map to go on with }
  function limbPx(pts, R4, o = {}) { const out = o.into || new Map(), th = o.th || [0.42, -0.3, -0.68]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y, r] of pts) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); }
    const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) { let b = 1e9, nx = 0, ny = 0, sa = 0; const X = x + 0.5, Y = y + 0.5;
      for (let i = 0; i < Math.max(1, pts.length - 1); i++) { const p = pts[i], q = pts[i + 1] || p, dx = q[0] - p[0], dy = q[1] - p[1], l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((X - p[0]) * dx + (Y - p[1]) * dy) / l2)), r = p[2] + (q[2] - p[2]) * t, ex = X - p[0] - dx * t, ey = Y - p[1] - dy * t, d = Math.hypot(ex, ey) - r; if (d < b) { b = d; nx = ex / r; ny = ey / r; sa = at[i] + Math.sqrt(l2) * t; } }
      if (b >= 0) continue; const l = -nx * 0.55 - ny * 0.8, R = o.bands && sa % o.bands[0] < o.bands[1] && sa > (o.bands[3] || 1) ? o.bands[2] : R4; out.set(x + y * 4096, R[l > th[0] ? 3 : l > th[1] ? 2 : l > th[2] ? 1 : 0]); }
    return out; }
  // a drawing in letters; shear: how far its top leans over its foot (px)
  function stencil(rows, x0, y0, pal, shear = 0, into) { const out = into || new Map(), n = rows.length; rows.forEach((r, y) => { const dx = Math.round(shear * (n - 1 - y) / Math.max(1, n - 1)); for (let x = 0; x < r.length; x++) { const c = pal[r[x]]; if (c) out.set(x0 + x + dx + (y0 + y) * 4096, c); } }); return out; }
  // a sheet of cloth: at(u, v) gives its place (u across, v down), tone(u, v) its colour
  function sheetPx(at, tone, nu, nv) { const out = new Map(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, [x, y] = at(u, v), c = tone(u, v); if (c) out.set(Math.floor(x) + Math.floor(y) * 4096, c); } return out; }
  // a straight shaft from a to b, w pixels thick, one colour per side (lit side first); marks: [[from, to, colours]…] along it in px
  function shaftPx(a, b, cols, w, marks = [], into) { const out = into || new Map(), L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L, steep = Math.abs(dy) > Math.abs(dx), n = Math.ceil(L * 2);
    for (let i = 0; i <= n; i++) { const d = i / n * L, x = a[0] + dx * d, y = a[1] + dy * d, mk = marks.find((q) => d >= q[0] && d < q[1]), C = mk ? mk[2] : cols, W = mk && mk[3] ? mk[3] : w; for (let k = 0; k < W; k++) out.set(steep ? Math.floor(x - (W - 1) / 2 + 0.001) + k + Math.floor(y) * 4096 : Math.floor(x) + (Math.floor(y - (W - 1) / 2 + 0.001) + k) * 4096, C[Math.min(k, C.length - 1)]); } return out; }
  // a blade: from p along (dx, dy), L long, half width w(t); lit on its upper side, a bright ridge down the middle
  function bladePx(p, dx, dy, L, w, cols, into) { const out = into || new Map(), up = dx >= 0 ? 1 : -1; for (let y = Math.floor(p[1] - L - 4); y <= p[1] + L + 4; y++) for (let x = Math.floor(p[0] - L - 4); x <= p[0] + L + 4; x++) { const ex = x + 0.5 - p[0], ey = y + 0.5 - p[1], a = ex * dx + ey * dy, b = (ey * dx - ex * dy) * up; if (a < 0 || a > L) continue; const h = w(a / L); if (Math.abs(b) > h) continue; out.set(x + y * 4096, Math.abs(b) < 0.5 && h > 1.2 ? cols[2] : b < 0 ? cols[1] : cols[0]); } return out; }

  // ---- how it goes: the stride with a nod of the head and a tail that follows late; wound up to strike (sunk on its haunches, neck drawn back); the lunge ----
  function drakeMove(pose) { const a = (pose.walk || 0) * Math.PI / 2, s = Math.sin(a), c = Math.cos(a), up = (v) => 2.6 * Math.pow(Math.max(0, v), 2);
    if (pose.atk === 1) return { by: 2, hx: -6, hy: 0.5, pitch: -0.13, tail: [7, 24, -16], legs: [0.35, 0.5, 0.05, 0.15], lift: [0, 0, 0, 0] };
    if (pose.atk === 2) return { by: 0.6, hx: 8, hy: 11, pitch: 0.1, tail: [1, 2, -8], legs: [-0.9, 0.95, -0.5, 0.45], lift: [0, 0, 0, 0] };
    if (pose.limp) return { by: 5, hx: 4, hy: 17, pitch: 0.24, open: 0.3, tail: [9, 26, 15], legs: [0.25, 0.55, -0.35, 0.1], lift: [0, 0, 0, 0] }; // (the life gone out of it: the frame its body falls from)
    return { by: 0, hx: 2 + 1.2 * c, hy: 0.9 * Math.cos(2 * a) + 0.7 * s, pitch: 0.035 * Math.sin(a + 0.6), tail: [6 + 2 * Math.sin(a - 0.5), 21 + 4.5 * Math.sin(a - 1.3), -4 + 6.5 * Math.sin(a - 2.2)], legs: [s, -s, -s, s], lift: a ? [up(c), up(-c), up(-c), up(c)] : [0, 0, 0, 0] }; } // (standing, all four are down)
  // its head: snout and lower jaw as two more tubes of the same flesh (head units: x along the snout, y down, from the back of the skull)
  const JAW0 = [-1.5, 3.6], jawAt = (open) => { const a = open * 0.52, c = Math.cos(a), s = Math.sin(a); return (x, y) => [JAW0[0] + (x - JAW0[0]) * c - (y - JAW0[1]) * s, JAW0[1] + (x - JAW0[0]) * s + (y - JAW0[1]) * c]; };
  function drakeFlesh(F, hdP, open) { const J = jawAt(open), q = (x, y, r) => { const p = J(x, y); return hdP(p[0], p[1], r); };
    const jaw = F.tube('jaw', [hdP(-3.8, 2.6, 5), q(0.6, 4.3, 4.9), q(6, 5.9, 3.5), q(13, 6.6, 2.7), q(20.6, 6.1, 2.2)], { z: -1.2, k: 2 }), snout = F.tube('snout', [hdP(3, -1.9, 6.4), hdP(9, -1.7, 5), hdP(14.6, -1.2, 4.2), hdP(20.4, -1.3, 4.2), hdP(23.4, -0.7, 3.3)], { k: 3 }); return { jaw, snout, J }; }

  // ---- its markings and tack, painted into the hide. s: along the body (tail to head), v: round it (-1 the back, 1 the belly) ----
  function drakeHide(g, q) { const { F, T, trunk, LN, sHip, sNeck, sEnd, bx, by, hx, hy, hs, hdA, pal, k } = q, m = CPR.getTransform.call(g), cA = Math.cos(hdA), sA = Math.sin(hdA), px = 1 / k;
    const back = F.five(pal.back), stripe = F.five(mixC(pal.back, pal.body, 0.12)), jawC = F.five(mixC(pal.body, pal.belly, 0.42)), lip = F.five(mixC(pal.body, pal.belly, 0.25)), strap = F.five('#5c341e'), brass = F.five('#ecba40'), steel = F.five('#aeb8c6'), seam = F.five('#66707f');
    const cloth = F.five(['#8f7a56', '#2f6b76', '#2b4470'][T - 1]), hem = F.five(['#d8c49a', '#ecd9a4', '#ecba40'][T - 1]), hem2 = F.five(['#6a5638', '#1f4a54', '#1c2c4c'][T - 1]);
    const s0 = sHip - 0.5, s1 = sHip + 27.5, gir = sHip + 16.5, near = (d) => Math.abs(d) < px * 0.52; // (near: a line one pixel wide)
    const names = F.groups.map((z) => z.name), scl = F.five(mixC(pal.body, pal.back, 0.34)), lit = F.five(mixC(pal.body, '#ffd890', 0.2)), X0 = Math.round(m.a * bx + m.e), Y0 = Math.round(m.d * by + m.f), HX = Math.round(m.a * hx + m.e), HY = Math.round(m.d * hy + m.f);
    // rows of rounded scales, each a dark lower edge under a lit crown; they move with the part they sit on
    const scale = (x, y, li) => { if (li < 0.44 || li > 0.93) return 0; y += 400; const rw = (y / 3) | 0, cx = (x + 400 + (rw & 1) * 2) % 4, cy = y % 3; return cy === 2 && cx < 2 ? scl : cy === 0 && cx === 3 ? lit : 0; };
    F.repaint((i, X, Y, li) => { const o = F.OW[i], nm = names[o], j = F.idx(trunk, i), s = j < 0 ? -99 : trunk.S[j], v = j < 0 ? 9 : trunk.V[j], R = j < 0 ? 9 : trunk.R[j] / k; // (R: the body's radius there, in design units)
      if (nm === 'skull' || nm === 'snout' || nm === 'jaw') { const dx = (X + 0.5 - m.e) / m.a - hx, dy = (Y + 0.5 - m.f) / m.d - hy, a = (dx * cA + dy * sA) / hs, b = (-dx * sA + dy * cA) / hs; // (head units)
        if (T >= 3) { const e = Math.hypot((a + 1.4) / 4.6, (b - 0.4) / 4.4), up = px / hs; if (e < 1 && a < 3) return e > 1 - up / 4.4 ? brass : steel; // the chanfron: a cheek plate behind the eye, and one down the brow and nose
          if (a > 1 && a < 19.6) { const lo = a < 12 ? -4.6 : -1.5 - Math.max(0, a - 15) * 0.3; if (b < lo) return b > lo - up * 1.02 && a > 11 ? brass : steel; } }
        if (nm === 'jaw') return a > 2 ? jawC : scale(X - HX, Y - HY, li);
        if (b < -4.9 + Math.max(0, a - 8) * 0.13) return back; if (nm === 'snout' && b > 1.1 && a > 5) return lip; return a < 2 ? scale(X - HX, Y - HY, li) : 0; }
      if (s < -50) return 0; let leg = false; for (const l of LN) if (F.inside(l.f, i) && l.f.S[F.idx(l.f, i)] > 8) leg = true;
      // the saddle blanket, hanging down both flanks with a banded hem
      if (s > s0 && s < s1) { const e = Math.min(s - s0, s1 - s), hang = 0.52 - (e < 4 ? (4 - e) * (4 - e) * 0.012 : 0), d = (hang - v) * R; if (d > 0) { const ed = Math.min(d, e); return ed < px * 1.05 ? hem : ed < px * 2.1 ? hem2 : cloth; } }
      if (T >= 3) { // barding: plates over the hips, the shoulders and up the neck, each edged in gold
        const lame = (t, st) => ((t % st) + st) % st < px * 1.02 ? seam : steel;
        if (s <= s0 && s > sHip - 19) { const lo = 0.12 - Math.pow((sHip - s) / 19, 2) * 0.55, d = (lo - v) * R; if (d > 0) return d < px * 1.05 || s < sHip - 19 + px ? brass : lame(s - s0 + v * 1.5, 6.2); }
        if (s >= s1 && s < sNeck + 10) { const t = (s - s1) / (sNeck + 10 - s1), lo = 0.34 + 0.42 * t, hi = -0.62 + 0.55 * t, d = (lo - v) * R, e = (v - hi) * R; if (d > 0 && e > 0) return d < px * 1.05 || e < px * 0.6 ? brass : lame(s - s1 - v * 2, 7); }
        if (s >= sNeck + 2 && s < sEnd - 5) { const d = (-0.06 - v) * R; if (d > 0) return d < px * 1.05 ? brass : lame(s - sNeck, 5); } }
      else { // straps: over the hips to the tail, and round the breast
        if (T === 2 && s < s0 && s > sHip - 15 && near((v + 0.22 + (sHip - s) * 0.016) * R)) return strap;
        const vs = -0.02 + 0.66 * Math.pow(Math.max(0, (s - s1 + 1) / (sNeck + 9 - s1)), 1.2); if (s >= s1 - 1 && s < sNeck + 12 && Math.abs(v - vs) * R < px * 0.9) { const t = s - s1; return T === 2 && t > 4 && t < 4 + px * 2.05 ? brass : strap; } }
      if (!leg && Math.abs(s - gir) < px * 0.95 && v > 0) return strap;
      if (v < 0.62 && !F.base[i]) { if (v < -0.55 + 0.05 * Math.sin(s * 0.9)) return back; const st = s < sHip - 6 ? 9.6 : 8.4, f = ((s + v * 3.4 + 42) % st) / st - 0.5, w = 0.23 * (1 - (v + 0.55) / (s > sHip - 14 && s < s0 ? 1.1 : 0.85)); if (Math.abs(f) < w) return stripe; }
      if (leg) for (const l of LN) { const jj = F.idx(l.f, i); if (jj < 0 || l.f.sd[jj] >= 0) continue; const sl = l.f.S[jj], f = ((sl - 11) % 6.6) / 6.6; if (sl > 11 && sl < 27 && f < 0.36 && l.f.V[jj] > -0.05 + f * 1.6) return stripe; } // (short bars across the back of each leg)
      return F.base[i] ? 0 : scale(X - X0, Y - Y0, li); }); }

  // ---- the row of spikes down its back (none under the saddle): broad-based, their front edges lit ----
  const spikeSet = (g, pts, col, ol) => { const R = four(col); for (const [x, y, nx, ny, tx, ty, h, w] of pts) { const out = new Map(); for (let Y = Math.floor(y - h - w - 1); Y <= y + h + w + 1; Y++) for (let X = Math.floor(x - h - w - 1); X <= x + h + w + 1; X++) { const ex = X + 0.5 - x, ey = Y + 0.5 - y, a = ex * nx + ey * ny, b = ex * tx + ey * ty + a * 0.35; if (a < -1.6 || a > h) continue; const hw = w * (1 - Math.max(0, a) / h); if (Math.abs(b) > Math.max(0.5, hw)) continue; out.set(X + Y * 4096, b > 0.1 * hw ? R[3] : a < 0.4 ? R[1] : R[2]); } lay(g, out, ol); } };
  function drakeSpine(g, P, q) { const { T, trunk, sHip, sNeck, sEnd, pal, k } = q, m = CPR.getTransform.call(g), st = [8.4, 7.4, 7][T - 1], s00 = [16, 32, 44][T - 1], L = []; void m;
    for (let s = s00; s < sEnd - 1; s += st) { if (s > sHip - 3 && s < sHip + 32) continue; let i = 1; while (i < trunk.at.length - 1 && trunk.at[i] < s) i++; const a = trunk.pts[i - 1], b = trunk.pts[i], t = (s - trunk.at[i - 1]) / Math.max(0.01, trunk.at[i] - trunk.at[i - 1]), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, tx = dx / l, ty = dy / l, nx = ty, ny = -tx, r = a[2] + (b[2] - a[2]) * t, f = s < sHip ? 0.55 + 0.45 * s / sHip : 0.85 + 0.15 * Math.sin((s - sNeck) / 26 * Math.PI), h = [2.3, 3, 3.9][T - 1] * f;
      L.push([a[0] + dx * t + nx * (r - 0.8), a[1] + dy * t + ny * (r - 0.8), nx, ny, tx, ty, h + 0.8, 1.3 + h * 0.18]); }
    spikeSet(g, L, SH(pal.horn, -0.08), olOf(pal.back)); }
  // ---- the end of its tail: pairs of long curved spikes well apart, and a last one straight on ----
  function drakeTail(g, P, q) { const { T, tailPts, tailBack, pal, k, chub } = q, m = CPR.getTransform.call(g), at = (x, y) => [m.a * x + m.e, m.d * y + m.f], N = tailPts.length - 1, B = four(pal.horn), len = [9, 11.5, 13.5][T - 1], ol = olOf(pal.back);
    const spike = (j, th, L, R, w) => { const j0 = Math.floor(j), a0 = tailPts[j0], b0 = tailPts[Math.min(N, j0 + 1)], p = [a0[0] + (b0[0] - a0[0]) * (j - j0), a0[1] + (b0[1] - a0[1]) * (j - j0)], [tx, ty, nx, ny] = tailBack(Math.round(j)), r = (9 - 7.4 * j / N) * chub * 0.6, d = (t, e) => [p[0] + nx * r + (nx * Math.cos(t) - tx * Math.sin(t)) * e, p[1] + ny * r + (ny * Math.cos(t) - ty * Math.sin(t)) * e], a = at(...d(th, 0)), b = at(...d(th, L * 0.55)), c = at(...d(th + 0.22, L)); return limbPx([[...a, w], [...b, w * 0.8], [...c, 0.55]], R); };
    A.part(g, 'spine', { t: 1.4 }); const js = T === 1 ? [16] : T === 2 ? [12.6, 17] : [10.4, 14, 17.6]; for (const j of js) lay(g, spike(j, 0.42, len, B, 1.35), ol);
    const t = tailPts[N], [tx, ty] = tailBack(N), e = (l) => at(t[0] - tx * l, t[1] - ty * l); lay(g, limbPx([[...e(-1), 1.4], [...e(3.4), 1.1], [...e(7), 0.5]], B), ol); }

  // ---- its face, over the flesh of skull, snout and jaw ----
  function drakeHead(g, P, q) { const { F, T, hx, hy, hs, hdA, hdP, open, skull, own, pal, body, pose } = q, m = CPR.getTransform.call(g), { jaw, snout, J } = own, u = hs * m.a; // u: one head unit in px
    const H = (x, y) => { const p = hdP(x, y, 0); return [m.a * p[0] + m.e, m.d * p[1] + m.f]; }, HJ = (x, y) => H(...J(x, y)), I = ([x, y]) => [Math.floor(x), Math.floor(y)], bone = four(pal.horn), ol = olOf(body), deep = mixC(SH(pal.back, -0.5), '#10060f', 0.35);
    g.save(); g.translate(hx, hy); g.scale(hs, hs); g.rotate(hdA); skullEyes(g, [9.6, -3.6, 5.5], [11, -4.6, 4.4], pal.eye, SH(body, -0.2), T >= 3 ? 2 : 1); g.restore();
    A.part(g, 'head');
    // a beard of short spines under its jaw, swept back
    { const n = [2, 3, 4][T - 1]; for (let i = 0; i < n; i++) { const a = HJ(3 + i * 3.6, 8.6 - i * 0.12), L = ([3.4, 4.2, 4.8][T - 1] - i * 0.5) * u, th = 2.02 + i * 0.06; lay(g, limbPx([[...a, 1.5], [a[0] + Math.cos(th) * L * 0.6, a[1] + Math.sin(th) * L * 0.6, 1.05], [a[0] + Math.cos(th + 0.2) * L, a[1] + Math.sin(th + 0.2) * L, 0.5]], four(SH(pal.horn, -0.12))), olOf(pal.back)); } }
    // the open mouth: gullet, tongue and the glow of its fire
    if (open > 0.2) { const poly2 = (pts, c) => { const M = new Map(), x0 = Math.floor(Math.min(...pts.map((p) => p[0]))), x1 = Math.max(...pts.map((p) => p[0])), y0 = Math.floor(Math.min(...pts.map((p) => p[1]))), y1 = Math.max(...pts.map((p) => p[1])); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const A1 = pts[i], B1 = pts[j]; if ((A1[1] > y + 0.5) !== (B1[1] > y + 0.5) && x + 0.5 < (B1[0] - A1[0]) * (y + 0.5 - A1[1]) / (B1[1] - A1[1]) + A1[0]) ins = !ins; } if (ins) M.set(x + y * 4096, c); } return M; };
      const wb = [H(9.4, 3.4), HJ(9.4, 3)]; lay(g, poly2([H(2, 1), H(12, 2), [(wb[0][0] + wb[1][0]) / 2, (wb[0][1] + wb[1][1]) / 2], HJ(12.4, 5), HJ(8, 5), HJ(2, 4)], '#4a0c18')); lay(g, poly2([H(3, 2), H(7, 2), HJ(7, 4.6), HJ(4, 4.6)], '#7a1822')); // (a short web at the hinge: ahead of it you see out between the jaws)
     
      if (open >= 1) { lay(g, limbPx([[...H(5.5, 5.4), 1.9]], ['#ff7a1a', '#ff9a2a', '#ffc23a', '#ffe88a'])); } }
    F.stamp((i) => { const a = F.idx(jaw, i); return F.D[i] < 0 && a >= 0 && jaw.sd[a] < 0.8; }, 3);
    if (open > 0.2) { const a = HJ(6, 3.6), b = HJ(13, 2.6), c = HJ(18, 3.4 - open * 2.2); lay(g, limbPx([[...a, 1.2], [...b, 1.05], [...c, 0.6]], ['#9a2434', '#c23a48', '#d8525c', '#f08a84'])); }
    F.stamp((i) => { if (F.D[i] >= 0) return false; const a = F.idx(skull, i), b = F.idx(snout, i); return (a >= 0 && skull.sd[a] < 1.2) || (b >= 0 && snout.sd[b] < 0.6); }, 3);
    const D = new Map(), put = (x, y, c) => D.set(Math.floor(x) + Math.floor(y) * 4096, c), run = (pts, c) => { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])))); for (let j = 0; j <= n; j++) put(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n, c); } };
    // the lip: a long line that turns up at the corner, teeth over it
    const lipY = (x) => 3.1 + 0.6 * Math.sin((x - 4) * 0.33) * (x > 6 ? 1 : 0); run([H(1, 1.6), H(3, 3.4), H(6, 3.7), H(11, lipY(11)), H(16, lipY(16)), H(21, lipY(21)), H(24.4, 1.6)], ol);
    const cl = four(pal.claw), tooth = (p, n, dn) => { const [x, y] = I(p); for (let i = 0; i < n; i++) put(x, y + i * dn, i === n - 1 ? cl[2] : cl[3]); };
    { const e = Math.floor(H(22.6, 0)[0]), nt = open > 0.2 ? 5 : 4; for (let i = 0; i < nt; i++) { const x = e - i * 3, hu = 22.6 - i * 3 / u; tooth([x, H(hu, lipY(hu) + 0.8)[1]], i === 0 ? 3 : 2, 1); } }
    if (open > 0.2) for (let i = 0; i < 4; i++) { const hu = 19.6 - i * 3.2 / u, p = HJ(hu, 4.2); tooth([p[0], p[1]], i === 0 ? 3 : 2, -1); }
    // nostril, brow and eye
    { const [x, y] = I(H(22.6, -2.6)); put(x, y, deep); put(x - 1, y, deep); put(x, y - 1, four(body)[3]); put(x - 1, y - 1, four(body)[3]); }
    { const [x, y] = I(H(7.4, -3.2)), br = T >= 3 ? four('#aeb8c6') : four(mixC(pal.back, body, 0.4)); for (const [a, b] of [[-2, 0], [-1, -1], [0, -1], [1, -1], [2, 0], [-1, 1], [0, 1], [1, 1], [-1, 0]]) put(x + a, y + b, deep); if (pose.limp) put(x + 1, y + 1, SH(body, 0.2)); else { put(x, y, SH(pal.eye, 0.25)); put(x + 1, y, pal.eye); } if (T >= 2 && !pose.limp) put(x + 1, y + 1, SH(pal.eye, -0.3));
      for (const [a, b] of [[-3, -2], [-2, -2], [-1, -2], [0, -2], [1, -2], [2, -1], [3, -1]]) put(x + a, y + b, br[3]); for (const [a, b] of [[-3, -1], [-2, -1], [3, 0]]) put(x + a, y + b, br[1]); }
    lay(g, D);
    { const S = new Map(), sc = T === 1 ? '#d2bc88' : '#a02630', ln = (a, b) => { const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))); for (let i = 0; i <= n; i++) S.set(Math.floor(a[0] + (b[0] - a[0]) * i / n) + Math.floor(a[1] + (b[1] - a[1]) * i / n) * 4096, sc); }; // the bridle: a cheek strap from the horn to the bit, a band round the nose
      ln(H(0.6, -4), H(2.2, 4)); ln(H(15.4, -5), H(14.6, 2.4)); lay(g, S); const [x, y] = I(H(2.4, 4.6)), c = T === 1 ? four('#cfc4a4') : four('#ecba40'); lay(g, new Map([[x + y * 4096, c[3]], [x + 1 + y * 4096, c[2]], [x + (y + 1) * 4096, c[2]], [x + 1 + (y + 1) * 4096, c[1]]]), ol); }
    // horns: they rise off the back of the skull and hook upward
    A.part(g, 'horn'); { const e = [0.72, 0.95, 1.12][T - 1], h = [[-1.5, -5], [-6 * e, -4.6 - 4 * e], [-7.6 * e, -4 - 9 * e], [-5.6 * e, -3.5 - 14.5 * e]], w = [1.6, 2, 2.35][T - 1], pts = h.map(([x, y], i) => [...H(x, y), Math.max(0.5, w * [1, 0.84, 0.6, 0.2][i])]); lay(g, limbPx(pts, bone, T >= 2 ? { bands: [3, 1, four(SH(pal.horn, -0.28)), 2] } : {}), olOf(pal.back));
      if (T >= 2) { const b = H(20, -4.8), L = (2.6 + T) * u; lay(g, limbPx([[b[0], b[1], 1.4], [b[0] + L * 0.1, b[1] - L * 0.6, 1], [b[0] + L * 0.35, b[1] - L * 1.2, 0.5]], bone), olOf(pal.back)); } }
  }
  // ---- the rider and everything that stands off the drake. S: the seat, in canvas pixels; all of it is placed from there ----
  const RD = { skin: '#cc6c3c', horn: '#eadfc0', red: ['#560e1c', '#861a26', '#b5232d', '#dc5044'], redwood: ['#34100f', '#5a1e1c', '#82302a', '#b8583e'] };
  // letters: s S t his skin (shade, itself, lit) d (deep), E e the eye, k dark, w tooth; H h n horn; 1-4 steel; g G Y gold; r R q red; l j L K leather; a b c m mail; f F U fur
  const RHEADS = [
    ['.Hh...........',
     '.nHh.tttt.....',
     '..nHhSSSSt....',
     '...nSSSSSSt...',
     '..dSSSdddSStt.',
     '..dSSSkEeSSSkt',
     '..dsSSSSSSSSSS',
     '...dsSkkkkkkks',
     '...ddsSwSSwSs.',
     '.....ddssss...'],
    ['.Hh...........',
     '.nHh.3443.....',
     '..nH344433....',
     '..2344443332..',
     '..22222222221.',
     '..23SSkEeS2Skt',
     '..232SSSSS2SSS',
     '..123Skkkkkkks',
     '...12sSwSSwSs.',
     '.....ddssss...'],
    ['..............',
     '.....3444.....',
     '...23444443...',
     '..23444443332.',
     '..gGGYYYGGGGGg',
     '..233kkEeS3Skt',
     '..2332SSSS2SSS',
     '..1232kkkkkkks',
     '...123sSwSwSs.',
     '....12233ss...'],
  ], RTORSO = [
    ['..FUUUFRR.',
     '.fFFfFRRR.',
     '.jLLjLrRq.',
     'jLLKLLLrR.',
     'jLLKLLwLw.',
     'jjLLLLLLj.',
     '.jLLLLLjj.',
     '.lllllgll.',
     '.jLLLLLj..',
     '.jjLLLLj..'],
    ['..12332...',
     '.bcmmcRq..',
     '.bcmcmRRq.',
     'bcmcmcRYq.',
     'bbcmcrRYR.',
     'abcbcrRRr.',
     '.abcbrRRr.',
     '.llLLLgLl.',
     '.abcbrRRr.',
     '.bcbcrRRr.'],
    ['..2GGGG...',
     '.234443G..',
     '.23444432.',
     '2344GY432.',
     '2334GG432.',
     '1233443321',
     '.12233321.',
     '.llLLLYGl.',
     '.1234332..',
     '.gGGGGGg..'],
  ], RLEG = [
    ['..ffff......',
     '.fFFFFff....',
     '.fFUUFFFf...',
     '..fFFUUFFf..',
     '...ffFFFFFf.',
     '.....ffFFFf.',
     '......lSSl..',
     '......tSs...',
     '.....tSSs...',
     '.....tSs....',
     '....tSSs....',
     '....tSs.....',
     '....tSSSSs..',
     '....sSwSwSw.',
     '...KKKKKKK..'],
    ['..abbb......',
     '.abccccb....',
     '.bcmmcccb...',
     '..bcmmmccb..',
     '...bbccmccb.',
     '.....bbccb..',
     '.....KKKKLj.',
     '......KLLj..',
     '.....KLLj...',
     '.....KLLj...',
     '....KLLj....',
     '....KLLj....',
     '....KLLLLj..',
     '....jLLLLLj.',
     '...2333332..'],
    ['..2333......',
     '.2344332....',
     '.23444332...',
     '..2344433G..',
     '...223344GY.',
     '.....223GGg.',
     '......4332..',
     '......4332..',
     '.....4332...',
     '.....4332...',
     '....4332....',
     '....4332....',
     '....434332..',
     '....2233332.',
     '...gGGGGGg..'],
  ], RSHO = [
    ['.fFUFf.',
     'fFUFFFf',
     'fFFfFFf',
     '.f.fF.f'],
    ['.343..',
     '34433.',
     '344332',
     '233321',
     '.1211.'],
    ['.34443..',
     '3444433.',
     '34443332',
     'gGYYGGGg',
     '.3443321',
     '..12321.'],
  ];
  function drawRiderOn(g, P, at, T, pose) {
    const { bx, by, bodyRY, hdP, k } = at, m = CPR.getTransform.call(g), Sx = Math.round(m.a * (bx - 1) + m.e), Sy = Math.round(m.d * (by - bodyRY + 1) + m.f), a = (pose.walk || 0) * Math.PI / 2, wind = pose.atk === 1, hit = pose.atk === 2, still = !pose.atk;
    const k0 = Math.abs(m.a), mk = (n, o) => A.part(g, n, o), ink = '#1c0f0c', sk = four(RD.skin), leather = four('#7a4c2a'), steel = four('#b4bdca'), gold = four('#ecba40'), H4 = four(RD.horn), red = RD.red, mail = four(T === 2 ? '#8d96a4' : '#7c8492'), fur = four('#b0966a'), p = (x, y) => [Sx + x, Sy + y], L3 = (pts) => pts.map(([x, y, r]) => [Sx + x, Sy + y, r]), one = (list) => new Map(list.map(([x, y, c]) => [Math.floor(Sx + x) + Math.floor(Sy + y) * 4096, c]));
    const pants = T === 2 ? four('#59606f') : null, LT = { d: sk[0], s: sk[1], S: sk[2], t: sk[3], E: '#ffe860', e: '#e8a020', k: '#1c0c0c', w: '#f8f0dc', h: H4[2], H: H4[3], n: H4[1], 1: steel[0], 2: steel[1], 3: steel[2], 4: steel[3], g: gold[1], G: gold[2], Y: gold[3], r: red[1], R: red[2], q: red[3], l: leather[0], j: leather[1], L: leather[2], K: leather[3], a: mail[0], b: mail[1], c: mail[2], m: mail[3], f: fur[1], F: fur[2], U: fur[3] };
    // ---- the saddle: a hide pad, then a war saddle with a high cantle; what is strapped on behind it ----
    mk('saddle', { zs: 1.8 });
    const seat = four(['#8a5c34', '#7a4826', '#6a2430'][T - 1]), rim = T >= 2 ? gold : four('#c8b080');
    { const M = limbPx(L3([[-6.4, 0.4, 1.6], [0, 1, 1.6], [6.2, 0.4, 1.6]]), seat); limbPx(L3([[-6.6, 0, 1.3], [-7.6, -2 - T * 0.6, 1.1]]), seat, { into: M }); limbPx(L3([[6.6, 0, 1.2], [7.4, -2 - T * 0.4, 0.9]]), seat, { into: M }); lay(g, M, seat[0]); lay(g, one([[-9, -4 - T * 0.6, rim[3]], [-8, -4 - T * 0.6, rim[2]], [-7, -4 - T * 0.6, rim[2]], [7, -3.4 - T * 0.4, rim[3]], [8, -3.4 - T * 0.4, rim[2]]])); }
    { const M = sheetPx((u, v) => p(-0.6 + u * 4.4 + v * 0.8, 2 + v * 4.2), (u, v) => (v > 0.8 ? seat[1] : u < 0.2 ? seat[3] : u < 0.7 ? seat[2] : seat[1]), 14, 12); lay(g, M, seat[0]); } // its flap
    if (T <= 2) { const R = T === 1 ? four('#a08c60') : four('#a89468'), x = -12.4, y = 0.6; lay(g, limbPx(L3([[x, y, 2.7]]), R), ink); lay(g, one([[x, y, R[0]], [x - 1, y, R[1]], [x, y + 1, R[1]], [x + 1, y - 2, leather[1]], [x + 1, y - 1, leather[1]], [x + 1, y + 1, leather[1]]])); } // a bedroll
    if (T === 2) { const M = sheetPx((u, v) => p(-14 + u * 5.4, 4 + v * 5.4), (u, v) => (v < 0.45 ? (u < 0.25 ? leather[3] : leather[2]) : v < 0.6 ? leather[0] : u < 0.8 ? leather[2] : leather[1]), 14, 14); lay(g, M, ink); lay(g, one([[-11.6, 7, gold[2]], [-11.6, 8, gold[1]]])); } // a saddlebag, buckled
    if (pose.noRider) return; // the drake alone (its rider has been thrown)
    // ---- how he sits: he leans back to strike and into the blow; a step late in the stride he drops a pixel ----
    const lean = hit ? 4 : wind ? -2 : 0, dip = still && Math.abs(Math.sin(a)) > 0.9 ? 1 : 0, topY = -10 + dip - (hit ? 1 : 0), hipX = hit ? 1 : 0, flut = still ? Math.sin(a - 0.7) : wind ? -0.6 : 1.4;
    // the cloak, hanging over the cantle and blowing back
    mk('cape', { zs: 3, t: 6.5 * 1.35 * k0 });
    if (T >= 2) { const R = red, n = T >= 3 ? 17 : 13, bk = hit ? 11 : wind ? 3 : 5 + flut * 1.4, wd = T >= 3 ? 9 : 6.5;
      const f = (u, v) => { const b = v * v; return p(lean + hipX - 4.6 + u * 6 - bk * (0.35 * v + 0.65 * b) - (1 - u) * wd * 0.62 * v + Math.sin(v * 4.2 - a + u * 1.5) * 1.1 * v, topY + 0.6 + u * 0.4 + n * v * (hit ? 0.66 : 1) - (1 - u) * (hit ? 5.5 : 2.4 + flut) * b + Math.sin(u * 9 + 1) * 0.6 * b); };
      lay(g, sheetPx(f, (u, v) => { if (T >= 3 && v > 0.93) return gold[u < 0.5 ? 3 : 2]; const w = Math.sin(u * 10.5 + v * 1.4 + 0.6); return u < 0.1 ? R[3] : w > 0.62 ? R[3] : w > -0.35 ? R[2] : R[1]; }, 40, 50), ink); }
    // ---- the far arm, and the reins from its hand to the ring at the bit ----
    const dark = (R) => [R[0], R[0], R[1], R[1]], shF = [lean + 3, topY + 3], hdF = hit ? [9.6, -4] : wind ? [5, -4.6] : [7.6, -4 + dip * 0.5];
    { const bit = hdP(2.4, 5.2, 0), b = [m.a * bit[0] + m.e, m.d * bit[1] + m.f], s0 = p(hdF[0] + 0.5, hdF[1] + 0.5), mid = [(s0[0] + b[0]) / 2, Math.max(s0[1], b[1]) + (hit ? 1 : 4)], M = new Map(); for (let i = 0; i <= 60; i++) { const t = i / 60, u = 1 - t, x = u * u * s0[0] + 2 * u * t * mid[0] + t * t * b[0], y = u * u * s0[1] + 2 * u * t * mid[1] + t * t * b[1]; M.set(Math.floor(x) + Math.floor(y) * 4096, T === 1 ? '#cdb684' : '#a02630'); } lay(g, M); }
    mk('armF', { z: -0.62 }); { const M = limbPx(L3([[...shF, 1.6], [(shF[0] + hdF[0]) / 2 + 0.4, (shF[1] + hdF[1]) / 2 + 1.6, 1.4], [hdF[0], hdF[1], 1.2]]), dark(T === 1 ? sk : T === 2 ? mail : steel)); lay(g, M, ink); lay(g, one([[hdF[0], hdF[1] - 1, T >= 3 ? steel[2] : sk[2]], [hdF[0] + 1, hdF[1] - 1, T >= 3 ? steel[1] : sk[1]], [hdF[0], hdF[1], T >= 3 ? steel[1] : sk[1]], [hdF[0] + 1, hdF[1], T >= 3 ? steel[1] : sk[1]]])); }
    // ---- the trunk, and the skirt of his coat over the saddle ----
    mk('torso'); { const R = T === 1 ? leather : red, S = sheetPx((u, v) => p(hipX - 4 + u * 7 - v * (2.2 - u * 1.6), -1 + v * 3.6), (u, v) => (T === 1 && v > 0.75 ? fur[2] : Math.sin(u * 12) > 0.2 ? R[2] : R[1]), 24, 14); lay(g, S, R[0]); }
    lay(g, stencil(RTORSO[T - 1], Sx - 5 + hipX, Sy + topY, LT, lean), ink);
    // ---- the head ----
    { const hx0 = Sx + Math.round(lean * 1.1) + hipX - 6, hy0 = Sy + topY - 9 + (hit ? 1 : 0); frontEyes(g, (hx0 + 10 - m.e) / m.a, (hy0 + 5.5 - m.f) / m.d, 1.9, '#ffe04a');
      if (T >= 3) { mk('hat', { t: 1.2 }); const w = (v) => Math.sin(v * 5 - a + 0.5) * 0.8 * v; lay(g, sheetPx((u, v) => [hx0 + 9.5 - v * 11.5 - (hit ? v * 3 : flut * v * 0.8) + u * 0.6, hy0 + 1.4 - Math.sin(v * 2.6) * 5 + v * 5 + u * (1.4 + 3 * Math.sin(v * 2.5)) + w(v)], (u) => (u < 0.3 ? red[3] : u < 0.72 ? red[2] : red[1]), 10, 40), ink); }
      mk('head'); lay(g, stencil(RHEADS[T - 1], hx0, hy0, LT), ink); }
    // ---- the near leg, its foot in the stirrup ----
    mk('legN', { z: 0.95, mirror: true }); { const S = pants ? Object.assign({}, LT, { a: pants[0], b: pants[1], c: pants[2], m: pants[3] }) : LT; lay(g, stencil(RLEG[T - 1], Sx - 2, Sy - 2, S), ink); }
    // ---- the lance ----
    const ang = hit ? 0.02 : wind ? -0.72 : -1.3 + 0.03 * Math.sin(a), dx = Math.cos(ang), dy = Math.sin(ang), hN = hit ? [13, -8] : wind ? [0.5, -3.6] : [9.5, -5 + dip], Ln = [23, 27, 30][T - 1], tail = hit ? -10 : wind ? -9 : -6, sh = [hipX + lean - 1.8, topY + 2.6], q = (d, e = 0) => p(hN[0] + dx * d - dy * e, hN[1] + dy * d + dx * e);
    mk('weaponN', { z: 0.62 });
    { const wood = T >= 3 ? RD.redwood : four(T === 1 ? '#8a6238' : '#a87440'), L = Ln - tail, sp = []; if (T >= 3) for (let d = 14; d < L - 9; d += 6) sp.push([d, d + 1.6, [gold[3], gold[2]]]); sp.push([L - 2.4, L + 1, T === 1 ? ['#e0c890'] : T === 2 ? [red[3], red[1]] : [gold[3], gold[1]], T === 1 ? 2 : 3]);
      // the pennant under its blade, streaming back
      if (T >= 2) { const cream = four('#f0e2b4'), len = T >= 3 ? 13 : 10, hh = T >= 3 ? (hit ? 5 : 6) : 5, ph0 = still ? a : wind ? 1.2 : 2.6, cut = (u, v) => u > 0.7 && Math.abs(v - 0.5) < (u - 0.7) * 1.7;
        const f = (u, v) => { const wv = Math.sin(u * 5 - ph0) * 1.3 * u; if (hit) { const b = q(Ln - 3); return [b[0] - u * (len + 2) - (1 - v) * 1.5, b[1] - 1.6 - (1 - v) * hh * 0.8 * (1 - u * 0.35) + Math.sin(u * 6.4 - 1.2) * 1.5 * u - u * 1.6]; } const b = q(Ln - 3 - v * hh); return [b[0] - u * len, b[1] + wv + u * (wind ? -2.6 : 1.6) - v * u * hh * (wind ? 0.5 : 0.25)]; };
        lay(g, sheetPx(f, (u, v) => { if (cut(u, v)) return null; const R = T === 2 && v > 0.5 ? cream : red, w = Math.sin(u * 5 - ph0 + 1); return T >= 3 && (v < 0.17 || v > 0.86) ? gold[2] : w > 0.3 ? R[3] : w > -0.6 ? R[2] : R[1]; }, 40, 24), ink); }
      lay(g, shaftPx(q(tail), q(Ln), T === 1 ? [wood[2]] : [wood[3], wood[1]], T === 1 ? 1 : 2, sp), ink);
      const wd = T === 1 ? (t) => 1.9 * Math.min(1, 0.6 + t * 2) * (1 - t) + 0.4 : T === 2 ? (t) => 2 * Math.min(1, 0.45 + t * 3) * Math.pow(1 - t, 0.75) + 0.35 : (t) => 2.7 * Math.min(1, 0.35 + t * 3.2) * Math.pow(1 - t, 0.8) + 0.35;
      lay(g, bladePx(q(Ln), dx, dy, [6, 8, 10][T - 1], wd, T === 1 ? ['#6e6a76', '#c4c0cc', '#9a96a2'] : ['#8d98a8', '#eef3f8', '#ffffff']), ink);
      if (T >= 3) lay(g, limbPx([[...q(2.4), 2.4], [...q(4.8), 1.3]], gold), ink); } // (the guard before his hand)
    // ---- the near arm over it all, and the shoulder ----
    mk('armN', { z: 0.62 });
    { const R = T === 1 ? sk : T === 2 ? mail : steel, d = Math.hypot(hN[0] - sh[0], hN[1] - sh[1]) || 1, bow = Math.sqrt(Math.max(0, 34 - d * d / 4)) * 0.75, el = wind ? [sh[0] - 3.4, sh[1] + 4.4] : [(sh[0] + hN[0]) / 2 - (hN[1] - sh[1]) / d * bow, (sh[1] + hN[1]) / 2 + (hN[0] - sh[0]) / d * bow];
      const M = limbPx(L3([[...sh, 1.7], [...el, 1.55]]), R); limbPx(L3([[...el, 1.55], [...hN, 1.3]]), T === 3 ? steel : leather, { into: M }); lay(g, M, T === 1 ? sk[0] : mail[0]); if (T >= 3) lay(g, one([[el[0] - 1, el[1], gold[2]], [el[0], el[1], gold[3]], [el[0], el[1] + 1, gold[1]]]));
      const h = T >= 3 ? steel : sk; lay(g, limbPx(L3([[hN[0], hN[1], 1.6]]), h), ink);
      const S = RSHO[T - 1]; lay(g, stencil(S, Sx + Math.round(sh[0]) - (S[0].length >> 1), Sy + Math.round(sh[1]) - 3, LT), T === 1 ? fur[0] : steel[0]); }
  }
  const drakeOpts = (tier) => ({ pal: KPAL, k: [0.37, 0.4, 0.43][tier - 1], shrink: G.artScale('drake_rider', tier), wings: false, neckL: 0.52, head: 1.25, chub: 1.02, veins: false, scars: false, move: drakeMove, flesh: drakeFlesh, hide: drakeHide, spine: drakeSpine, tailEnd: drakeTail, headFn: drakeHead });
  // where the ragdoll cuts its neck, and its own head (js/ragdoll.js): the horns go with the skull
  const drakeNeck = (f, tier) => { const kk = [0.37, 0.4, 0.43][tier - 1] * G.SCALE * G.artScale('drake_rider', tier); f.mount = { x: f.face.x, y: f.face.y, r: 11.5 * kk }; f.ragNeck = f.face.x - 23 * kk; return f; };
  function drawDrakeRider(pose, tier) {
    const f = drakeNeck(drawDragon('drake', pose, tier, Object.assign(drakeOpts(tier), { extra: (g, P, at) => drawRiderOn(g, P, at, tier, pose) })), tier);
    const kk = [0.37, 0.4, 0.43][tier - 1] * G.SCALE * G.artScale('drake_rider', tier);
    f.face = { x: f.face.x - 14 * kk, y: f.face.y - 8 * kk, r: f.face.r * 1.5 };
    return f;
  }
  A.register('drake_rider', (pose, tier) => cached(`r|${tier}|${pose.walk || 0}|${pose.atk || 0}`, () => drawDrakeRider(pose, tier)));
  // the drake with its empty saddle: the mount that crashes down when its kobold is thrown (its first frame, the one a body falls from, is already sinking: head low, legs giving way)
  A.register('drake_mount', (pose, tier) => cached(`rm|${tier}|${pose.walk || 0}|${pose.atk || 0}`, () => { const p2 = Object.assign({ limp: !pose.atk && !pose.walk }, pose, { noRider: true }); return drakeNeck(drawDragon('drake', p2, tier, Object.assign(drakeOpts(tier), { extra: (g, P, at) => drawRiderOn(g, P, at, tier, p2) })), tier); }));

  // ---------------------------------------------------------------------------------------------
  // HYDRA (epic): heavy body, n serpent heads (a sprite per head count), horns and spines per tier
  // ---------------------------------------------------------------------------------------------
  // Painted pixel by pixel instead of with canvas shapes: tail, trunk, legs, necks and skulls are tapering tubes with a height
  // toward the viewer, melted into each other where they meet, then lit as one skin, so nothing is cut off from the body it
  // grows from. A dark line goes in only where one part really passes in front of another, along the lips, and round the outside.
  const HPAL = { body: '#2f7c6a', belly: '#cfc78e', horn: '#ddd2a8', gold: '#e8c45a', eye: '#ffcf3a', claw: '#ece2c4', mouth: '#7a1626', tongue: '#e0566a' };
  const HY = { NI: 24, IT: 0.125, NA: 13, AT: 0.05, n: 0 }; // idle frames and seconds each · attack frames and seconds each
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
  const hyRamp = (c, far) => memoC('HY' + c + (far ? 1 : 0), () => { if (far) c = mixC(A.plain(c, -0.2), '#1a2440', 0.16); const t = tonesHS(c), q = [t[0], t[1], t[2], t[3], mixC(t[3], '#fff6d0', 0.35)], o = []; for (let i = 0; i < 9; i++) o.push(hyRGB(i % 2 ? mixC(q[i >> 1], q[(i >> 1) + 1], 0.5) : q[i >> 1])); return o; });

  // ---- how it walks (both painters go by it, this one and js/eight/winged.js): two strides to a loop of N pictures, all of it in curves that run on without a break ----
  // l: strides gone (0..2), a: where in the loop it is, as an angle. Units: the painters'. A: how far ahead a foot lands, D: the share of a stride it stands, UP: how high it is lifted
  //   foot(l, off) -> { x ahead of its leg, up, u 0..1 lifted, t: how it tips (+ heel up) }: it stands where it came down while the body goes over it (js/gait.js footAt), is lifted heel first, carried and set down softly
  //   sh(l), hp(l): shoulders and hips sink as the weight comes on a foot and rise over it, each in its own time; sway(l): over to the foot that stands; nod(i, l): how a head follows the shoulders, a little late, one after another
  //   tail(s, l, a): s 0 root .. 1 tip, always a moment behind the hips; hiss(i, a): { op, tg, tl (how far the tongue is out), bl }
  const HW = G.HydraWalk = (() => { const TAU = Math.PI * 2, A = 13.5, D = 0.62, UP = 7.5, AT = [4, 15, 10, 0, 19, 13, 7], m1 = (v) => ((v % 1) + 1) % 1;
    return { N: 40, cost: 4, last: 0, A, D, UP, steps: () => (G.LOW ? 20 : 40),
      foot(l, off) { const p = m1(l + off), F = G.Gait.footAt(p, D, false); if (F.down) return { x: A * F.x, up: 0, u: 0, t: F.tilt * 0.62 }; const u = Math.pow(Math.sin(Math.PI * Math.pow(F.s, 0.9)), 1.15); return { x: A * F.x, up: UP * u, u, t: F.tilt * 0.62 }; },
      sh: (l) => 1.6 * Math.cos(2 * TAU * (l - 0.05)) + 0.7 * Math.sin(TAU * l), hp: (l) => 1.6 * Math.cos(2 * TAU * (l - 0.3)) - 0.7 * Math.sin(TAU * l), sway: (l) => 1.9 * Math.sin(TAU * (l - 0.03)),
      nod: (i, l) => 1.5 * Math.cos(2 * TAU * (l - 0.15 - 0.025 * i)), tail: (s, l, a) => s * (4.6 * Math.sin(TAU * l - 2.6 * s - 0.9) + 2 * Math.sin(a - 1.9 * s - 0.5) + 1.2 * Math.sin(2 * TAU * l - 2.4 * s)),
      hiss(i, a) { const d = m1(a / TAU - AT[i] / 16) * 16, k = i < 3 && d < 4.6 ? Math.pow(Math.sin(Math.PI * d / 4.6), 2) : 0; return { op: 0.62 * k, tg: k > 0.3 ? 1 + (Math.floor(d * 2) % 2) : 0, tl: Math.min(1, 0.35 + k * 0.75), bl: d >= 9 && d < 10 ? 1 : 0 }; } }; })();
  // ---- a head cut off, and the two that grow back ----
  // pose.nk says what stands on each of its necks' places, in the order of HYN, with dots between (none: every head is there and alive):
  //   L a living one · f1, f2 the stump in the first moments after the cut, flung back · r a raw stump, hanging, bleeding · b one burnt shut, black ·
  //   gK the stump growing a new head, step K of GN · nK_j a second new head at a place of its own that splits off from the stump at place j (j its own place: out of the shoulder)
  // Both painters go by it. grow(K): bulge of the stump, len how far the neck is out (0..1), th its thickness, hd the head's size, pale how much of its new pink skin shows, skin how far up the neck the scales have come, eye open, rear: drawn up for its first hiss, op, tg
  const HH = G.HydraHeads = (() => { const seen = new Map(), steps = [], S1 = (v) => { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }, GN = 26;
    const at7 = (L, n) => { const i = Math.max(1, Math.min(7, Math.floor(n))), a = L[i - 1], b = L[Math.min(6, i)]; return a + (b - a) * (n - i); };
    return { GN, GT: 1.55, PRE: 0.3, SL: 25,
      parse(s) { if (!s) return null; let r = seen.get(s); if (!r) { r = s.split('.').map((q) => ({ c: q[0], k: parseInt(q.slice(1), 10) || 0, j: q.includes('_') ? +q.split('_')[1] : -1 })); let nf = r.length; for (const q of r) if (q.c === 'n') nf -= 1 - S1((q.k / GN - 0.16) / 0.6); r.nf = nf; r.live = r.filter((q) => q.c === 'L').length; if (seen.size > 600) seen.clear(); seen.set(s, r); } return r; },
      grow(K) { let r = steps[K]; if (!r) { const g = K / GN; r = steps[K] = { g, bulge: S1(g / 0.2), split: S1((g - 0.19) / 0.24), len: 0.4 + 0.6 * S1((g - 0.2) / 0.5), th: 0.56 + 0.44 * S1((g - 0.34) / 0.5), hd: 0.3 + 0.7 * S1((g - 0.26) / 0.52), pale: 0.92 * (1 - S1((g - 0.78) / 0.16)), skin: 9 + 80 * S1((g - 0.5) / 0.42), horn: S1((g - 0.6) / 0.34), eye: g > 0.72 ? 1 : 0, rear: S1((g - 0.6) / 0.16) * (1 - S1((g - 0.88) / 0.12)) }; r.op = 0.95 * S1((g - 0.7) / 0.08) * (1 - S1((g - 0.9) / 0.09)); r.tg = r.op > 0.5 ? 1 + (K % 2) : 0; } return r; },
      // which heads go in when it strikes: those it has; if none of the ones this blow belongs to is left, all it has
      strikes: (SL, n, on) => { if (!SL) return on; const a = SL.map((q, i) => q.c === 'L' && on[i]); return a.some((v) => v) ? a : SL.map((q) => q.c === 'L'); },
      // sizes for so many heads (a neck, a skull), also between two numbers while one more comes in
      nS: (n) => at7([1.06, 1.06, 1.06, 1, 0.95, 0.88, 0.88], n), hs: (n) => at7([1.22, 1.22, 1.22, 1.16, 1.12, 1.05, 1.05], n), fan: (n) => at7([0, 0, 0, 0.5, 1, 1, 1], n), wide: (n) => at7([0.8, 0.8, 1, 1.06, 1.06, 1.06, 1.06], n), mid: (n) => at7([0, 0, 0, 0, 0, 9, 9], n),
      // how a stump is held, as an angle from the way its neck leaves the body (+ hanging down; a low neck's is held up a little, clear of the legs): it hangs, sways after the living necks, twitches now and then, is thrown back by the cut and jerked about by the blows of the others
      hang(q, c, K, m, a, coil, ex) { const t = Math.sin(a - q), tw = Math.sin(a * 5 + q * 3) > 0.93 ? 0.3 : Math.sin(a * 3 + q) > 0.97 ? -0.22 : 0; return (c === 'f' ? (K === 1 ? -0.75 : -0.35) : 0.1) + 0.13 * t + (c === 'b' ? 0 : tw) - 0.3 * coil + 0.35 * ex; },
      // the cut face, pixel by pixel: b -1..1 across the neck, a -1..1 the short way over it -> a colour, or 0. c: 'b' burnt
      face(a, b, c, pale) { const r = a * a + b * b; if (r > 1) return 0; if (c === 'b') return r > 0.66 ? '#0d0a0a' : (a + b * 0.7) < -0.35 ? '#4a3c36' : Math.abs(a) < 0.3 && Math.abs(b) < 0.25 ? '#5e544c' : '#241c1a'; if (pale > 0.5) return r > 0.6 ? '#c07a78' : '#e8b8ac'; if (r > 0.7) return '#5c0c16'; if (Math.abs(a) < 0.42 && b > -0.34 && b < 0.1) return a < 0 && b < -0.1 ? '#fff4dc' : '#dcc9a4'; if (Math.abs(a) < 0.4 && b > 0.32 && b < 0.68) return '#2c0408'; return a + b * 0.6 < -0.3 ? '#e2505a' : '#b01e2c'; },
      PALE: { body: '#d49c94', belly: '#ecc8b8' }, CHAR: '#1a1414', BLOOD: ['#c01c28', '#8a0e18'] }; })();
  // ---- how it stands: everything that moves, worked out from the pose ----
  // pose: { walk } the stride (0..4; two steps of each leg) · { idle: 0..NI-1 } standing · { coil: 0..1 } heads drawn back ·
  // { hit: 0..NA-1, atkVar } the bites: one head after another; 'odd': the outer two, the rest rear and hiss; 'even': the middle
  // ones; 'all': every head at once (Many Maws) · { grip: 0 | 1 } shaking what it has caught ·
  // { limp: true } the life gone out of it: the frame its body falls from. { atk: 1 | 2 } stand for a coil and the first bite (still pictures of it)
  // · { quake: 0..QN-1 } the great stamp (u.aoe 'dr_quake', js/moves/dragons.js): down on its haunches, up on its hind legs with every head roaring, and all its weight down on its forefeet. (user, 31 Dec: "Hydras replace their tail swipe aoe with the same slam")
  // Key poses by how far the stamp is (half: it lands). a: the trunk raised about the hips (rad), ox, up: moved ahead and up; pw: how much the forefeet are off the ground, px, py, pd: where they are held from the shoulder and how far tipped up, ff: set down so far ahead;
  // cl, ex, op: necks drawn back, struck out, jaws open. Shared with the other views (js/eight/winged.js), which reckon up as up: turn() is told which it is dealing with
  const HQ = G.HydraQuake = (() => { const Z0 = { a: 0, ox: 0, up: 0, pw: 0, px: 12, py: -19, pd: -0.6, ff: 0, cl: 0, ex: 0, op: 0.05, tw: 0 }, KEY = [[0, {}], [0.09, { ox: -3, up: -4.5, cl: 0.45, op: 0.2, tw: 0.2 }], [0.2, { a: 0.3, ox: -4, up: -0.5, pw: 0.85, px: 12, py: -18, pd: -0.6, cl: 0.6, op: 0.4 }], [0.32, { a: 0.64, ox: -6, up: 2, pw: 1, px: 16, py: -13, pd: 0.05, cl: 0.4, op: 0.85, tw: 0.4 }], [0.42, { a: 0.73, ox: -7, up: 3, px: 18, py: -10, pd: 0.4, cl: 0.3, op: 1 }],
      [0.465, { a: 0.3, ox: 2, up: 1, pw: 0.9, px: 20, py: -15, pd: 0.3, cl: 0.1, ex: 0.2 }], [0.5, { a: -0.1, ox: 9, up: -7, pw: 0, ff: 7, cl: 0, ex: 0.62, op: 1, tw: 1.4 }], [0.57, { a: -0.09, ox: 10, up: -8, ex: 0.68, op: 0.85, tw: 1.1 }], [0.68, { a: -0.02, ox: 7, up: -4, ex: 0.3, op: 0.35, tw: 0.5 }], [0.8, { a: -0.02, ox: 4, up: -3, ff: 4, ex: 0.05, op: 0.1, tw: 0.2 }], [0.91, { a: 0, ox: 1, up: -0.6, ff: 1, ex: 0, op: 0.05, tw: 0 }], [1, { ox: 0, up: 0, ff: 0 }]];
    let P = Z0; const T = KEY.map(([t, o]) => [t, (P = Object.assign({}, P, o))]), N = 19;
    return { N, at: (i) => { const s = (i + 0.5) / N; let j = 0; while (j < T.length - 2 && T[j + 1][0] < s) j++; const A = T[j], C = T[j + 1], t = hyS((s - A[0]) / (C[0] - A[0])), q = { s }; for (const k in Z0) q[k] = A[1][k] + (C[1][k] - A[1][k]) * t; return q; },
      // the trunk's own turn: a point of it [ahead of the middle, up from the ground] as it stands now
      turn: (S, x, y) => { const a = S.q.a, c = Math.cos(a), s = Math.sin(a), px = -20 + S.fw * 0.4, py = 33 - S.hp, u = x - px, v = y - py; return [px + u * c - v * s, py + u * s + v * c]; },
      // its necks go with it: roots, the way they leave the shoulder, and half as much the heads
      necks: (S, L, side) => { const q = S.q, b = q.a * 0.5, cb = Math.cos(b), sb = Math.sin(b), ca = Math.cos(q.a), sa = Math.sin(q.a), up = side ? -S.up : S.up, X = (v) => (side ? v - 62 : v), Y = (v) => (side ? 98 - v : v), f = side ? -1 : 1, rt = (v, c, s) => [v[0] * c - v[1] * f * s, (v[0] * s + v[1] * f * c) * f];
        S.HN = L.map((N) => { const R = HQ.turn(S, X(N.r[0]) + S.fw, Y(N.r[1]) - S.sh + up), x = R[0] - S.fw, y = R[1] + S.sh - up; return Object.assign({}, N, { r: side ? [x + 62, 98 - y] : [x, y], a: rt(N.a, ca, sa), b: rt(N.b, cb, sb), R }); });
        for (const e of S.necks) { const N = L[e.i], M = (e.N = S.HN[e.i]); if (e.st) continue; const k = side ? 'hx' : 'hf', v = [X(e[k]) - X(N.r[0]), Y(e.hy) - Y(N.r[1])], x = M.R[0] + v[0] * cb - v[1] * sb, y = M.R[1] + v[0] * sb + v[1] * cb; e[k] = side ? x + 62 : x; e.hy = side ? 98 - y : y; e.g -= b * 0.8; } } }; })();
  const hyKey = (p) => (p.quake != null ? 'q' + p.quake : p.limp ? 'd' : p.grip != null ? 'g' + p.grip : p.hit != null ? 's' + p.hit + (p.atkVar || '') : p.coil != null ? 'c' + p.coil : p.atk === 2 ? 's2' + (p.atkVar || '') : p.atk === 1 ? 'c1' : p.idle != null ? 'i' + p.idle : p.gait || p.walk ? 'w' + (p.walk || 0) : 'i0'), hyKey2 = (p) => hyKey(p) + (p.nk ? '~' + p.nk : '') + (p.pc ? '^' + p.pc : '');
  const hyCl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), hyS = (v) => { v = hyCl(v); return v * v * (3 - 2 * v); };
  function hyPose(p, n) {
    const TAU = Math.PI * 2, key = hyKey(p), m = key[0], S = { m, gait: m === 'w', necks: [] }, w = p.walk || 0;
    const ph = m === 'w' ? w / 4 : m === 'i' ? (p.idle || 0) / HY.NI : 0, a = ph * TAU, leg = m === 'w' ? w / 2 : 0;
    const hit = m === 's' ? (p.hit != null ? p.hit : 2) : -1, tm = hit * HY.AT, coil = m === 'c' ? (p.coil != null ? p.coil : 1) : 0, va = p.atkVar || '';
    // the trunk: shoulders and hips sink in turn as each foot takes the weight; standing, it only breathes and shifts its weight
    S.sh = S.gait ? HW.sh(leg) : 0.7 * Math.sin(a + 0.6); S.hp = S.gait ? HW.hp(leg) : -0.5 * Math.sin(a + 0.6);
    S.fw = 0; S.br = S.gait ? 0 : 0.7 * Math.sin(a * 2); S.leg = leg; S.a = a;
    // the attack: when each head goes (seconds), and what it is doing
    const SL = HH.parse(p.nk), nf = SL ? SL.nf : n, ON = HH.strikes(SL, n, Array.from({ length: n }, (_, i) => !va || va === 'all' || n < 2 || (va === 'odd') === (i % 3 !== 0)));
    const T0 = []; let ord = 0; for (let i = 0; i < n; i++) T0.push(!ON[i] ? null : va === 'all' ? 0.04 + 0.008 * i : 0.02 + ord++ * (n > 3 ? 0.06 : 0.085));
    let ex0 = 0, cl0 = coil; S.nf = nf; const K9 = (S.q = m === 'q' ? HQ.at(p.quake) : null);
    if (p.pc) { S.piece = 1; S.up = S.tw = S.tm = 0; const [i, th, bd, op, , air] = p.pc.split(',').map(Number); S.necks.push({ i, N: HYN[i], pc: 1, bd, air: air !== 0 ? 1 : 0.1, hx: 95, hy: 52, cl: 0, ex: 0, op, tg: 3, tl: 0.62, bl: 1, q: 0, g: th }); return S; } // (the head that fell: only itself)
    for (let i = 0; i < n; i++) { const N = HYN[i], fan = HH.fan(nf), q = [0, 2.5, 4.7, 4.1, 1.9, 0.7, 5.5][i], sl = SL && SL[i].c !== 'L' ? SL[i] : null, gr = sl && (sl.c === 'g' || sl.c === 'n') ? HH.grow(sl.k) : null;
      if (sl && !(gr && gr.split > 0)) { S.necks.push({ i, N, q, st: sl.c, sk: sl.k, gr, cl: 0, ex: 0, op: 0, hang: 0 }); continue; } // (a stump: how it hangs is worked out below, when it is known what the others do)
      let cl = coil, ex = 0, op = 0, tg = 0, tl = 1, bl = 0, shk = 0;
      if (gr) { cl = 0.4 * coil; op = gr.op; tg = gr.tg; tl = gr.op; bl = gr.eye ? 0 : 1; } // (still growing: it takes no part in a blow)
      else if (m === 'c') op = 0.15 + 0.4 * coil;
      else if (K9) { cl = K9.cl; ex = K9.ex * (i % 2 ? 0.8 : 1); op = K9.op * (i % 3 === 1 ? 0.8 : 1); tg = op > 0.5 ? 1 + (p.quake + i) % 2 : 0; shk = op > 0.7 ? Math.sin(p.quake * 2.1 + i) : 0; }
      else if (m === 's') { const t0 = T0[i];
        if (t0 == null) { cl = (i === 1 ? 0.25 : 0.75) * (tm < 0.1 ? 1 : 1 - hyS((tm - 0.32) / 0.28)); op = 0.75 * hyS(tm / 0.1) * (1 - hyS((tm - 0.38) / 0.2)); tg = tm > 0.08 && tm < 0.4 ? 1 + (hit % 2) : 0; }
        else { const t = tm - t0; if (t < 0) { cl = 1; op = 0.5 + 0.4 * hyCl(1 + t / 0.05); } else if (t < 0.085) { const e = 1 - Math.pow(1 - t / 0.085, 2); ex = e; cl = 1 - e; op = 1; } else { const e = hyS((t - 0.17) / 0.2); ex = 1 - e; op = t < 0.1 ? 0.55 : t < 0.2 ? 0 : 0.3 * (1 - hyS((t - 0.2) / 0.16)); shk = t < 0.2 ? Math.sin(t * 60) : 0; cl = 0.16 * Math.sin(Math.PI * e); } }
      } else { // at rest: now and then a head opens its jaws and hisses, or blinks
        const N0 = HY.NI, f = Math.round(p.idle || 0), at = [4, 15, 10, 0, 19, 13, 7][i] % N0, d = ((f - at) % N0 + N0) % N0;
        if (S.gait) ({ op, tg, tl, bl } = HW.hiss(i, a)); else { if (d < 6) { op = [0.25, 0.6, 0.8, 0.7, 0.5, 0.2][d]; tg = d > 0 && d < 5 ? 1 + (d % 2) : 0; } bl = d === (N0 >> 1) + 1 ? 1 : 0; }
      }
      if (ex > ex0) ex0 = ex; cl0 = Math.max(cl0, cl);
      const rest = (1 - 0.85 * ex) * (1 - 0.4 * cl), sx = (S.gait ? 3.6 : 4.4) * Math.sin(a - q) * rest, sy = ((S.gait ? 3 : 3.6) * Math.sin(a - q + 1.9) + 1.1 * Math.sin(2 * a - q)) * rest + (S.gait ? HW.nod(i, leg) : 0);
      let hx = N.h[0] + (N.c[0] - N.h[0]) * cl + (N.s[0] - N.h[0]) * ex + sx + shk * 1.2, hy = N.h[1] + fan * ([-3, 4, -5, -2, -2, 2, -3][i] * (1 - ex) + [-8, 4, -7, 2, -2, 3, -9][i] * ex) + (N.c[1] - N.h[1]) * cl + (N.s[1] - N.h[1]) * ex + sy + (n === 1 ? 10 * (1 - ex) : 0) + shk * 0.8;
      if (m === 'd') { [hx, hy] = [[126, 42], [126, 82], [139, 59], [113, 62], [146, 73], [108, 82], [135, 48]][i]; op = 0.3; tg = i % 2 ? 0 : 2; bl = 1; }
      if (m === 'g' && !i) { hx = 79 + (p.grip ? 2.5 : -1.5); hy = 20 + (p.grip ? 1.5 : -1); cl = 1; op = 0.45; tg = bl = 0; } // (the middle one has something in its jaws, and shakes it)
      S.necks.push({ i, N, hx, hy, cl, ex, op, tg, tl, bl, q, gr, sl, g: N.g * (1 - ex) + N.sg * ex - 0.3 * cl + rest * (0.13 * Math.sin(a - q + 0.9) + 0.07 * Math.sin(2 * a + q)) - op * 0.05 + (m === 'd' ? 0.45 : 0) });
    }
    S.fw = m === 'c' ? -3.5 * coil : m === 's' ? -3.5 * hyCl(1 - tm / 0.08) + 5 * hyS(tm / 0.1) * (1 - hyS((tm - 0.3) / 0.3)) : 0; S.up = m === 'c' ? -2.5 * coil : m === 's' ? -2.5 * hyCl(1 - tm / 0.08) + 2 * ex0 : 0;
    S.tw = m === 'c' ? 0.5 * coil : m === 's' ? 0.5 + 1.6 * hyS(tm / 0.15) * (1 - hyS((tm - 0.35) / 0.25)) : 0; S.tm = Math.max(0, tm);
    if (K9) { S.fw = K9.ox; S.hp -= K9.up; S.sh -= K9.up; S.up = 0; S.tw = K9.tw; S.tm = K9.s * 0.6; HQ.necks(S, HYN, true); }
    if (SL) for (const e of S.necks) if (e.st) e.hang = HH.hang(e.q, e.st, e.sk, m, a, coil, ex0) + (m === 'd' ? 0.5 : 0);
    return S;
  }

  // lay (the frame's cut): paint every part on a sheet of its own instead and hand those back (whole, hidden halves too)
  // (raw: { fw, up, sh, hp, br, tw, tm }: the trunk, legs and tail alone, standing so, as plain numbers: js/eight/winged.js paints the necks that are wound round something onto it)
  function drawHydra(pose, tier, n, lay, raw) {
    const T = tier, k = [0.464, 0.517, 0.563][T - 1] * G.SCALE * G.artScale('hydra', T), OX = 19, OY = pose.quake != null ? 66 : 27 /* (up on its hind legs it needs the room) */, W = Math.ceil((OX + 193) * k), Hh = Math.ceil((OY + 104) * k), N = W * Hh;
    const S = hyPose(pose, n), K9 = S.q, QT = (x, y) => { if (!K9) return [x, y]; const r = HQ.turn(S, x - 62, 98 - y); return [r[0] + 62, 98 - r[1]]; }, gy = 98, bx = 62, TAU = Math.PI * 2, PO = lay ? hyOrder(n) : null; hyBuf(PO ? N * PO.n : N); if (raw) Object.assign(S, raw);
    const { H, X, Y, U, V, G: GR, M, C, h: th, x: tx, y: ty, u: tu, v: tv, g: tg, I } = HY, FORMS = []; // (FORMS: what it is made of, for js/hyart.js GEO; its legs by the numbers of the other views)
    const BODY = 1, TAIL = 2, LHF = 3, LFF = 4, LHN = 5, LFN = 6, SPN = 7, NK = 10; // groups (a neck: NK + 3i, its skull + 1, its jaw + 2)
    // ---- a tube through points [x, y, radius, z, group?] (design units), melted (mk px) into what it overlaps at the same height ----
    // mat: 0 skin with a pale belly beyond v = bv, 1 plain (ramp pal), clip [cos, sin, x, y, from, lim, side]: pixels past the lips left out
    const tube2 = (P, g, o = {}) => {
      const q = []; const m = P.length; let L = 0; // sampled along a smooth curve through the points
      for (let i = 0; i < m - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(m - 1, i + 2)], d = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * k, c = Math.max(1, Math.ceil(d / Math.max(0.7, Math.min(p1[2], p2[2]) * k * 0.11)));
        for (let j = i ? 1 : 0; j <= c; j++) { const t = j / c, t2 = t * t, t3 = t2 * t, f = (a) => (o.raw ? p1[a] + (p2[a] - p1[a]) * t : 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3)); q.push([(f(0) + OX) * k, (f(1) + OY) * k, Math.max(0.55, (p1[2] + (p2[2] - p1[2]) * t) * k), (p1[3] + (p2[3] - p1[3]) * t) * k, p1[4] || g]); } }
      const o0 = PO ? PO.at[g] * N : 0;
      if (!PO) { const n = q.length, c = Math.min(n, 13), a = new Float32Array(c * 4); for (let i = 0; i < c; i++) { const s = q[c > 1 ? Math.round(i * (n - 1) / (c - 1)) : 0]; a[i * 4] = s[0] - (bx + OX) * k; a[i * 4 + 1] = s[1] - (gy + OY) * k; a[i * 4 + 2] = s[2]; a[i * 4 + 3] = s[3]; } FORMS.push({ name: 'g' + (g > 2 && g < 7 ? [5, 6, 3, 4][g - 3] : g), kind: 't', on: o.mat ? 1 : 0, q: a }); }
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
    const wav = (s) => (S.gait ? HW.tail(s, S.leg, S.a) : 4.2 * s * Math.sin(S.a * 1 - 2.6 * s - 0.5)) - 9 * S.tw * s * s * Math.sin(1.2 + S.tm * 9 - s * 1.5);
    const HX = 40 + S.fw * 0.4, SX = 82 + S.fw, hipY = 65 + S.hp, shY = 63 + S.sh + S.up, TL = [];
    for (let i = 0; i <= 6; i++) { const s = 1 - i / 6; TL.push([HX - 6 - 43 * s - 2.5 * s * Math.sin(S.a - 2 * s), hipY + 3.5 + 28 * Math.pow(s, 1.25) * (1 - 0.16 * s) + wav(s), 1.5 + 12.2 * Math.pow(1 - s, 1.35), -2 * (1 - s), TAIL]); }
    const spine = S.piece ? null : tube2([...TL, [HX + 5, hipY, 15.6, 0, BODY], [...QT(61 + S.fw * 0.7, (hipY + shY) / 2 + 2.2), 15.6 + S.br, 0, BODY], [...QT(SX - 6, shY + 0.8), 16.6 + S.br * 0.7, 0, BODY], [...QT(SX + 5, shY + 0.5), 13.8, 0, BODY], [...QT(SX + 10, shY + 2), 9.5, -1, BODY]], BODY, { bv: 0.5 });
    // (the pale belly thins out toward the front leg and ends at it, as it does at the hind leg: no stripe across the shoulder)
    if (spine) { const o0 = PO ? PO.at[BODY] * N : 0, xa = (QT(SX, shY)[0] - 21 + OX) * k, xb = xa + 8 * k; for (let y = 0, j = 0; y < Hh; y++) for (let x = 0; x < W; x++, j++) if (x > xa && M[j + o0] === 1 && H[j + o0] > -1e8 && V[j + o0] < 0.5 + 0.55 * (x - xa) / (xb - xa)) M[j + o0] = 0; }
    // ---- legs ----
    const legs = [[LHF, HX + 11, 0.25, -13, 0], [LFF, SX + 6, 0, -13, 1], [LHN, HX + 2, 0.75, 5, 0], [LFN, SX - 3, 0.5, 5, 1]];
    if (spine) for (const [g, hxx, off, z, fore] of legs) { const near = z > 0, q = S.gait ? HW.foot(S.leg, off) : null, u = q ? q.u : 0, fx = q ? q.x : fore ? 2 : near ? -1 : -3; // (q: its step)
      let x0 = hxx + (q ? q.x * 0.08 : 0), top = (fore ? shY + 4 : hipY + 4) + (q ? 0.8 * u : 0); const gyy = near ? gy : gy - 2.4; let X0 = hxx + fx + (fore ? 1 : 0) - S.fw * 0.15, by = gyy - (q ? q.up : 0), pt = 0; if (K9 && fore) { [x0, top] = QT(x0, top); const w = K9.pw; X0 += K9.ff - S.fw * 0.85; X0 += (x0 + K9.px - (near ? 0 : 3) - X0) * w; by += (top - K9.py - (near ? 0 : 3) - by) * w; pt = K9.pd * w; } else if (K9) X0 -= S.fw * 0.25; // (its forefeet off the ground)
      const tip = (x, y) => (pt ? [X0 + x * Math.cos(pt) + y * Math.sin(pt), by - x * Math.sin(pt) + y * Math.cos(pt)] : q && q.t ? G.Gait.ankle({ tilt: q.t }, X0 + x, by + y, X0 + 7.5, X0 - 3, by) : [X0 + x, by + y]); // (tip: a point of the foot, x ahead of its middle and y down from the sole, tipped as it is in its step)
      const F = tip(0, -3.4), A1 = tip(-2.4, -9), K1 = [(x0 + A1[0]) / 2 + (fore ? -2.4 - 1.2 * u : 3.6 + 2 * u) + fx * 0.08, (top + A1[1]) / 2 + 3 - 2.6 * u];
      const s1 = fore ? 0.94 : 1, F1 = tip(-1.5, -2.8), F2 = tip(4.6, -2.5);
      tube2([[x0 - (fore ? 1 : 2), top - (fore && near ? 5 : 3), fore && near ? 12.6 : 12.4 * s1, z - (fore && near ? 0.8 : 2.6)], [K1[0], K1[1], fore && near ? 8.6 : 8 * s1, z], [A1[0], A1[1], 5.2, z + 1], [F[0] - 0.5, F[1], 4.4, z + 1.5]], g, { mk: near ? (fore ? 6 : 4) : 2 });
      tube2([[F1[0], F1[1], 3.6, z + 1.5], [F2[0], F2[1], 3, z + 2]], g, { mk: 2 });
      for (let i = 0; i < 3; i++) { const [cx, cy] = px2(...tip(4.4 + i * 2.1, -1.4 - i * 0.2)); dot(cx, cy, (z + 6) * k, hyRamp(HPAL.claw, !near)[i === 2 ? 5 : 3], g, g); dot(cx + 1, cy + 0.4, (z + 6) * k, hyRamp(HPAL.claw, !near)[5], g, g); } }
    if (raw) { spines(spine, Math.round(spine.length * 0.1), Math.round(spine.length * 0.84), T > 2 ? 7.5 : 6.5, (f) => (T === 1 ? 1 : T === 2 ? (f > 0.35 ? 2 : 1) : f > 0.55 ? 3 : f > 0.2 ? 2 : 1), hyRamp(T > 1 ? HPAL.horn : body0), SPN, -1); return { W, h: Hh, ax: Math.round((bx + OX) * k), ay: Math.round((gy + OY) * k), H, X, Y, U, V, G: GR, M, C }; }
    // ---- necks and heads ----
    const nS = HH.nS(S.nf), hs0 = HH.hs(S.nf), HD = [], PF = new Float32Array(NK + 24), PU = new Float32Array(NK + 24), DROP = []; // (PF: how much of a neck is new, pale skin, or (under 0) charred; PU: how far from its root that begins)
    const rootOf = (NN) => [NN.r[0] + S.fw, NN.r[1] + S.sh + S.up];
    // where a cut neck ends and the way it points; and the stump itself: what is left of the neck, cut off square, the raw face of it toward you
    const stumpAt = (e, R) => { const NN = e.N, t0 = Math.atan2(NN.a[1], NN.a[0]), th = t0 > 0 ? t0 * 0.3 : t0, h = th + e.hang * 0.45, d = th + e.hang * 1.25 + 0.12, L = HH.SL * (e.gr ? 1 + 0.12 * e.gr.bulge : 1); return { p1: [R[0] + Math.cos(h) * L * 0.58, R[1] + Math.sin(h) * L * 0.58], e: [R[0] + Math.cos(h) * L * 0.58 + Math.cos(d) * L * 0.42, R[1] + Math.sin(h) * L * 0.58 + Math.sin(d) * L * 0.42], d }; };
    const cutFace = (x, y, d, re, z, g, c, pale, sq = 0.44) => { const cd = Math.cos(d), sd = Math.sin(d), rr = re * k, cx = (x + OX) * k, cy = (y + OY) * k, m = Math.ceil(rr) + 1; for (let yy = Math.floor(cy) - m; yy <= cy + m; yy++) for (let xx = Math.floor(cx) - m; xx <= cx + m; xx++) { const a = xx + 0.5 - cx, b = yy + 0.5 - cy, q = HH.face((a * cd + b * sd) / Math.max(1.1, rr * sq), (b * cd - a * sd) / (rr * 0.96), c, pale); if (q) dot(xx, yy, z * k + 3, hyRGB(q), g, g); } };
    const stump = (e, R, zz, far, g) => { const s = stumpAt(e, R), bu = e.gr ? e.gr.bulge : 0, re = 6.5 * nS * (1 + 0.34 * bu), z1 = zz * 0.55 + (far ? -4 : 0), cd = Math.cos(s.d), sd = Math.sin(s.d);
      tube2([[R[0], R[1], 8.1 * nS + 4.6, far ? -4 : 0], [(R[0] + s.p1[0]) / 2, (R[1] + s.p1[1]) / 2, 7.9 * nS + 1, zz * 0.2 + (far ? -4 : 0)], [...s.p1, 6.7 * nS * (1 + 0.16 * bu), z1], [...s.e, re, z1 + 1]], g, { bv: 0.28, clip: [cd, sd, (s.e[0] + OX) * k, (s.e[1] + OY) * k, re * k * (0.12 + bu), -1e9, 1] });
      if (e.st === 'b') PF[g] = -1; else if (bu) { PF[g] = 0.92; PU[g] = 36 - 25 * bu; } if (bu < 0.5) cutFace(s.e[0] + cd * re * (0.12 + bu), s.e[1] + sd * re * (0.12 + bu), s.d, re, z1 + re + 2, g, e.st === 'b' ? 'b' : 'r', bu);
      if (e.st !== 'b' && bu < 0.5) for (const [o, w] of [[0, 1], [0.5, 0.6]]) { const f = ((S.a / TAU * 3 + e.q * 0.37 + o) % 1 + 1) % 1; DROP.push([s.e[0] + cd * re * 0.3 + (o ? 1.6 : -0.6), s.e[1] + sd * re * 0.3 + re * 0.8 + 22 * f * f, f < 0.8 ? w : 0]); } // (blood runs from it)
      HD.push({ e, g, z: z1, far, stump: 1, root: px2(...R), eye: [0, 0], len: HH.SL * k, end: s.e }); };
    for (const e of S.necks) { const NN = e.N, g = NK + 3 * e.i, gr = e.gr, sp = gr && gr.split; let R = rootOf(NN), zz = NN.z; const ex = e.ex, far = zz < -2 && !e.pc, lay0 = far ? -4 : 0;
      if (e.st) { if (e.st === 'n') { HD.push({ e, g, z: zz, far, stump: 1, root: px2(...R), eye: [0, 0], len: 1, end: R }); continue; } stump(e, R, zz, far, g); continue; }
      if (gr) { // it grows out of the stump: first the stump's own end, then further and further along the way to where a head is held; the second one leaves the same stump and moves over to a root of its own
        const J = e.sl.c === 'n' ? (S.HN || HYN)[e.sl.j] : NN, own = J === NN, sR = rootOf(J), t = hyS((gr.g - 0.3) / 0.45); if (!own) { R = [sR[0] + (R[0] - sR[0]) * t, sR[1] + (R[1] - sR[1]) * t]; zz = J.z + (NN.z - J.z) * t + (1 - t) * 1.5; }
        const s = stumpAt({ N: J, hang: 0.3, gr: { bulge: 1 } }, sR), sd2 = e.sl.c === 'n' ? 3.4 : -3.4, c = [s.e[0] - Math.sin(s.d) * sd2, s.e[1] + Math.cos(s.d) * sd2], T1 = [R[0] + (e.hx - R[0]) * gr.len, R[1] + (e.hy - R[1]) * gr.len - 9 * gr.rear]; e.hx = c[0] + (T1[0] - c[0]) * sp - 5 * gr.rear; e.hy = c[1] + (T1[1] - c[1]) * sp; e.g += (s.d * 0.7 - e.g) * (1 - sp) - 0.35 * gr.rear; PF[g] = 0.92; PU[g] = gr.skin; PF[g + 1] = PF[g + 2] = gr.pale; }
      const LN = gr ? gr.len : 1, hs = gr ? hs0 * gr.hd : hs0, rf = gr ? gr.th : 1;
      const dx = e.hx - R[0], dy = e.hy - R[1], mx = (a, b, t) => a + (b - a) * t; // struck out the neck runs nearly straight; drawn back it folds into a tight S
      const pA = [R[0] + mx(NN.a[0] * (1 + 0.5 * e.cl) * LN, dx * 0.34, ex), R[1] + mx(NN.a[1] * (1 + 0.1 * e.cl) * LN, dy * 0.2 - 7, ex)], cg = Math.cos(e.g), sg = Math.sin(e.g), bl = Math.hypot(NN.b[0], NN.b[1]) * (1 + 0.45 * e.cl), bx1 = mx(NN.b[0] * (1 + 0.45 * e.cl), -cg * 22, ex) * LN, by1 = mx(NN.b[1] - 5 * e.cl - (S.m === 'd' ? 9 : 0), -sg * 22 - 4, ex) * LN, pB = [e.hx + bx1, e.hy + by1];
      const pts = [], m = 13; for (let j = 0; j <= m; j++) { const t = j / m, u = 1 - t, c0 = u * u * u, c1 = 3 * u * u * t, c2 = 3 * u * t * t, c3 = t * t * t, wv = (S.gait ? 2.4 : 3) * (1 - 0.8 * ex) * Math.sin(Math.PI * Math.pow(t, 0.8)) * Math.sin(TAU * 0.95 * t - S.a + e.q); // a wave running up the neck
        const x = c0 * R[0] + c1 * pA[0] + c2 * pB[0] + c3 * e.hx, y = c0 * R[1] + c1 * pA[1] + c2 * pB[1] + c3 * e.hy, tx1 = u * u * (pA[0] - R[0]) + 2 * u * t * (pB[0] - pA[0]) + t * t * (e.hx - pB[0]), ty1 = u * u * (pA[1] - R[1]) + 2 * u * t * (pB[1] - pA[1]) + t * t * (e.hy - pB[1]), l = Math.hypot(tx1, ty1) || 1;
        const r0 = (4.7 + 3.4 * Math.pow(u, 1.4)) * nS; pts.push([x - ty1 / l * wv * LN, y + tx1 / l * wv * LN, (gr ? r0 * (rf + (1 - rf) * u * u * u) : r0) + 4.6 * Math.pow(Math.max(0, 1 - t / 0.24), 2), zz * hyS(t / 0.55) + lay0]); }
      let clp; if (e.pc) { // the head that fell: a stretch of neck behind the skull, limp, cut off square at its other end
        pts.length = 0; const L0 = 27; let x = e.hx, y = e.hy, a = e.g; for (let j = 0; j <= 9; j++) { const t = j / 9; pts.unshift([x, y, (4.7 + 3.4 * Math.pow(t * 0.62, 1.4)) * nS, lay0]); a += e.bd * (0.3 + t); x -= Math.cos(a) * L0 / 9; y -= Math.sin(a) * L0 / 9; } const [b, c] = pts, d = Math.atan2(b[1] - c[1], b[0] - c[0]); e.cut = [b[0], b[1], d, b[2]]; clp = [Math.cos(d), Math.sin(d), (b[0] + OX) * k, (b[1] + OY) * k, b[2] * k * 0.12, -1e9, 1]; }
      const nk = tube2(pts, g, clp ? { bv: 0.28, clip: clp } : { bv: 0.28 }); if (e.pc) cutFace(e.cut[0] + Math.cos(e.cut[2]) * e.cut[3] * 0.12, e.cut[1] + Math.sin(e.cut[2]) * e.cut[3] * 0.12, e.cut[2], e.cut[3], lay0 + e.cut[3] + 2, g, 'r', 0);
      if (!e.pc && zz > 2 && NN.r[1] > 62) { const o0 = PO ? PO.at[g] * N : 0, u1 = 13 * k; for (let j = o0; j < o0 + N; j++) if (GR[j] === g && M[j] === 1 && H[j] > -1e8 && U[j] < u1 && V[j] < 1.1 - 0.82 * hyS(U[j] / u1)) M[j] = 0; } // (a low neck's pale throat begins past the shoulder, not across the leg)
      // small spines down the back of the neck
      if (!far && !(gr && gr.g < 0.86)) spines(nk, Math.round(nk.length * 0.16), nk.length - 6, 6.5, () => (T > 2 && !e.i ? 2 : 1), hyRamp(T > 1 ? HPAL.horn : body0), g, -0.5);
      // the skull: one tapering form from the neck to the snout, cut flat along the lips; the jaw hinges under it
      const z = zz + (far ? -4 : 0) + 1, op = e.op, up = e.g - op * 0.24, dn = e.g + op * 0.5, cu = Math.cos(up), su = Math.sin(up), cd = Math.cos(dn), sd = Math.sin(dn), hg = [1, 2.4]; // (hg: the hinge)
      const at = (x, y, c = cu, s = su) => { const a = (x - hg[0]) * hs, b = (y - hg[1]) * hs; return [e.hx + hg[0] * hs + a * c - b * s, e.hy + hg[1] * hs + a * s + b * c]; }, jw = (x, y) => at(x, y, cd, sd);
      const hpx = (e.hx + hg[0] * hs + OX) * k, hpy = (e.hy + hg[1] * hs + OY) * k, kh = hs * k; // (the hinge on the canvas)
      const tb = (l, f, dz = 0) => l.map(([x, y, r, q]) => [...f(x, y), r * hs, z + dz + (q || 0)]);
      if (op > 0.12) { const gp = op * 0.74; tube2([[...at(3.4, 2.6), 1.2 * hs, z - 2], [...at(5.4, 2.6 + gp * 2.2), (0.8 + gp * 1.8) * hs, z - 2], [...at(7.4, 2.6 + gp * 3), (0.4 + gp * 1.7) * hs, z - 2]], g + 2, { mat: 5, mk: 0 }); // (the web at the hinge: ahead of it you see out between the jaws)
        }
      tube2(tb([[0, 2.2, 3.9], [5, 3.2, 2.9], [10, 3.4, 2.3], [14.6, 3.2, 1.7]], jw, -0.5), g + 2, { bv: 0.35, mk: 2, clip: [cd, sd, hpx, hpy, 2 * kh, -0.1 * kh, -1] });
      tube2(tb([[-2, 0.4, 5.1], [2.5, -0.6, 5.7], [6.5, -0.9, 4.9], [11, 0.2, 3.5], [15, 0.8, 2.8], [17.4, 1.2, 2.2]], at), g + 1, { mk: 2, clip: [cu, su, hpx, hpy, 2.4 * kh, 0.1 * kh, 1] });
      tube2(tb([[3.4, -4.5, 1.7, 3], [6.5, -4.4, 1.7, 3.4], [9.6, -3, 1.2, 3]], at), g + 1, { mk: 1.5 }); // the brow
      // horns swept back: two nubs, then longer, then gold
      const hc = T > 2 ? 3 : 2, hk = gr ? gr.horn : 1, hn = (l, dz) => tube2(tb(hk < 1 ? l.map(([x, y, r]) => [l[0][0] + (x - l[0][0]) * hk, l[0][1] + (y - l[0][1]) * hk, r * (0.4 + 0.6 * hk)]) : l, at, dz), g + 1, { mat: hc, mk: 0 });
      if (!hk) { /* (no horns yet) */ } else if (T === 1) hn([[0.5, -3.6, 1.9], [-3.4, -5.8, 1.5], [-7, -6.4, 0.6]], 4);
      else { const L1 = T > 2 ? 1.25 : 1; hn([[2.4, -4.8, 1.6], [-2.6 * L1, -8.6, 1.3], [-7.6 * L1, -9.6 * L1, 0.5]], -3.5); hn([[0.6, -3.4, 2.3], [-4.6 * L1, -6.4, 1.8], [-11 * L1, -6.6 * L1, 0.6]], 4); if (T > 2) hn([[-1.4, 1, 1.7], [-5, 0.8, 1.3], [-8.4, 2, 0.5]], 4.6); }
      const ep = px2(...at(7.6, -1.9)); HD.push({ e, g, z, far, at, jw, op, up, root: px2(...R), eye: [Math.floor(ep[0]), Math.floor(ep[1])], len: Math.hypot(dx, dy) * k });
    }
    for (const { e, g, z, far, at, jw, op, stump: cut0 } of HD) { if (cut0) continue; const hs = e.gr ? hs0 * e.gr.hd : hs0, pt = (f, x, y, c, zz2 = 7, ox = 0, oy = 0) => { const [a, b] = px2(...f(x, y)); dot(a + ox, b + oy, (z + zz2) * k, c, g + 1, g); }, dk = hyRGB(far ? '#0a0e18' : '#120a12'), cl = hyRamp(HPAL.claw, far), eye = hyRGB(far ? mixC(T > 2 ? '#ffe066' : HPAL.eye, '#1a2440', 0.22) : T > 2 ? '#ffe066' : HPAL.eye), sk = hyRamp(HPAL.body, far);
      if (e.gr && e.gr.hd < 0.8) { if (e.gr.hd > 0.45) for (const o of [-1, 0, 1]) pt(at, 7.6, -1.6, hyRGB('#9a5a5c'), 7, o, 0); continue; } // (a small blind head: the seam of a lid, no more)
      // lips (shut), nostril, eye under its brow
      if (op < 0.12) for (let x = 4.5; x < 17.4; x += 0.45 / (hs * k)) pt(at, x, 2.35 - (x > 14 ? (x - 14) * 0.2 : 0) + (x < 6 ? -0.4 : 0), sk[0]);
      pt(at, 16.2, -0.9, dk); const ey = [7.6, -1.9];
      if (e.bl) { pt(at, ...ey, sk[1]); pt(at, ...ey, sk[1], 7, 1); } else { pt(at, ...ey, dk, 7, -1); pt(at, ...ey, dk, 7, 0, 1); pt(at, ...ey, dk, 7, 2); pt(at, ...ey, eye, 7); pt(at, ...ey, T > 2 ? hyRGB(far ? '#d8d0a0' : '#fff6c0') : eye, 7, 1); }
      pt(at, ...ey, sk[1], 7, -1, -1); pt(at, ...ey, sk[1], 7, 0, -1); pt(at, ...ey, sk[2], 7, 1, -1);
      // fangs: the long front pair show even with the mouth shut
      const fg = (f, x, y, d) => { pt(f, x, y, cl[6]); if (d) pt(f, x, y, cl[4], 7, 0, d); };
      fg(at, 15.4, 3, 1); if (op >= 0.12) { fg(at, 12, 3, 0); fg(at, 8.8, 3, 0); fg(jw, 13.6, 1.9, op > 0.5 ? -1 : 0); fg(jw, 10, 2, 0); } else pt(at, 11.4, 3, cl[5]);
      if (e.tg === 3) { const tc = hyRGB(HPAL.tongue), tk = hyRGB('#a83848'); for (let q = 0; q < 9; q += 0.4) { const [a, b] = px2(...jw(11 + q * 0.55, 2)), dn = q * q * 0.16 * k * e.air; dot(a, b + dn, (z + 8) * k, q > 6 ? tk : tc, g + 1, g); dot(a, b + dn + 1, (z + 8) * k, tk, g + 1, g); } } // (lolling out of dead jaws)
      else if (e.tg && op > 0.2) { const tc = hyRGB(far ? mixC(HPAL.tongue, '#1a2440', 0.25) : HPAL.tongue), y0 = 2.6 + op * 2.6, b = e.tg === 1 ? -1.6 : 1.8, L1 = 9 + 15 * (e.tl == null ? 1 : e.tl); for (let x = 9; x < L1; x += 0.5) { const s = (x - 9) / (L1 - 9); pt(at, x, y0 + b * s * s, tc, 8); } for (const f of [-1, 1]) for (let q = 0; q < 2.8; q += 0.5) pt(at, L1 + q, y0 + b + f * q * 0.8, tc, 8); }
    }
    // spines along the back, from the tail to the shoulders
    if (spine) spines(spine, Math.round(spine.length * 0.1), Math.round(spine.length * 0.84), T > 2 ? 7.5 : 6.5, (f) => (T === 1 ? 1 : T === 2 ? (f > 0.35 ? 2 : 1) : f > 0.55 ? 3 : f > 0.2 ? 2 : 1), hyRamp(T > 1 ? HPAL.horn : body0), SPN, -1);
    // ---- light and ink ----
    const farG = new Uint8Array(NK + 3 * 8); farG[LHF] = farG[LFF] = 1; for (const { g, far } of HD) if (far) farG[g] = farG[g + 1] = farG[g + 2] = 1;
    const RP = [0, 1].map((f) => [hyRamp(HPAL.body, f), hyRamp(HPAL.belly, f), hyRamp(HPAL.horn, f), hyRamp(HPAL.gold, f), null, hyRamp(HPAL.mouth, f)]);
    const RPL = [0, 1].map((f) => [hyRamp(HH.PALE.body, f), hyRamp(HH.PALE.belly, f)]), CHR = hyRGB(HH.CHAR), mixU = (a, b, t) => (0xff000000 | (Math.round((a >>> 16 & 255) + ((b >>> 16 & 255) - (a >>> 16 & 255)) * t) << 16) | (Math.round((a >>> 8 & 255) + ((b >>> 8 & 255) - (a >>> 8 & 255)) * t) << 8) | Math.round((a & 255) + ((b & 255) - (a & 255)) * t)) >>> 0;
    const same = (a, b) => a === b || (a <= TAIL && b <= TAIL) || a === SPN || b === SPN || (a >= NK && b >= NK && ((a - NK) / 3 | 0) === ((b - NK) / 3 | 0)), TH = 3.2;
    const shade = (j) => { const m = M[j]; if (m === 9) return C[j]; const nx = X[j], ny = Y[j], nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), lum = -0.42 * nx - 0.72 * ny + 0.55 * nz, u = U[j], v = V[j];
      let t = lum < -0.42 ? 0 : lum < -0.14 ? 1 : lum < 0.1 ? 2 : lum < 0.3 ? 3 : lum < 0.8 ? 4 : lum < 0.92 ? 5 : 6;
      if (m === 0) { const a = v * (1 + 0.25 * v * v) * (GR[j] < NK ? 9 : 5) / 2.4 + 40, row = a | 0, c = (u + (row & 1) * 1.8) % 3.6, d = a - row; if (c < 1 && d > 0.45 && t > 1) t--; else if (c >= 2 && c < 3 && d < 0.45 && t > 3) t++; } // scales
      else if (m === 1) { t = Math.max(0, t - (u % 3.4 < 1 ? 2 : 0) + (lum > -0.2 ? 1 : 0)); if (t > 6) t = 6; } // belly plates
      else if (m === 2 || m === 3) t = Math.min(8, t + (lum > 0.5 ? 1 : 0));
      else if (m === 5) t = nz > 0.7 ? 4 : 2;
      const pf = PF[GR[j]]; if (pf && m < 2) { const u0 = (GR[j] - NK) % 3 ? 1 : hyCl((u / k - (pf < 0 ? 17 : PU[GR[j]])) / 8), fg = farG[GR[j]]; if (pf < 0) return mixU(RP[fg][m][I[j] && t > 1 ? t - 2 : t], CHR, 0.82 * u0); return mixU(RP[fg][m][I[j] && t > 1 ? t - 2 : t], RPL[fg][m][I[j] && t > 1 ? t - 2 : t], pf * u0); }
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
    for (const [x, y, w] of DROP) { const a = Math.floor((x + OX) * k), b = Math.floor((y + OY) * k); if (w && a > 0 && a < W && b > 1 && b < Hh - 1 && b < (gy + OY) * k) { O[b * W + a] = hyRGB(HH.BLOOD[0]); if (w > 0.8) O[(b - 1) * W + a] = hyRGB(HH.BLOOD[1]); } }
    // cut down to what is painted: every later step (depth, wounds, tints) goes over each pixel of the picture
    let bx0 = W, bx1 = 0, by0 = Hh, by1 = 0; for (let y = 0, j = 0; y < Hh; y++) for (let x = 0; x < W; x++, j++) if (O[j]) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; by1 = y; }
    const cut = [bx0 - 1, by0 - 1, bx1 - bx0 + 3, by1 - by0 + 3], [cx0, cy0, cw, ch] = cut, c = document.createElement('canvas'); c.width = cw; c.height = ch; const g2 = c.getContext('2d', { willReadFrequently: true }), im = g2.createImageData(cw, ch), I2 = new Uint32Array(im.data.buffer);
    for (let y = by0; y <= by1; y++) I2.set(O.subarray(y * W + bx0, y * W + bx1 + 1), (y - cy0) * cw + 1);
    if (A.recording()) { const L = new ImageData(cw, ch), q = new Uint32Array(L.data.buffer); for (const l of drawHydra(pose, tier, n, cut)) { A.part(g2, l.name, l.o); for (let i = 0; i < l.i.length; i++) q[l.i[i]] = l.v[i] === q[l.i[i]] ? (l.v[i] ^ 0x010000) >>> 0 : l.v[i]; g2.putImageData(L, 0, 0); } A.part(g2, null); } // (asked for again part by part)
    g2.putImageData(im, 0, 0); if (G.Hy) G.Hy.keep(c, { c: 1, s: 0, T: 0 }, H, W, cx0, cy0, cw, ch, (bx + OX) * k, (gy + OY) * k, FORMS);
    if (S.piece) { const e = S.necks[0]; return { c, ax: (e.hx + OX) * k - cx0, ay: (e.hy + OY) * k - cy0, h: ch, end: [(e.cut[0] - e.hx) * k, (e.cut[1] - e.hy) * k] }; }
    const top = S.necks[0], f = frame(c, (bx + OX) * k - cx0, (gy + OY) * k - cy0, (gy - 20) * k, { x: (top.hx + 7 + OX) * k - cx0, y: (top.hy + 5 + OY) * k - cy0, r: 16 * k }); f._cut = cut; f.ragNeck = (94 + OX) * k - cx0; // (its necks and heads fall together)
    f.hd = HD.map((h) => (h.stump ? [(h.end[0] - bx) * k, (h.end[1] - gy) * k, 0] : [(h.e.hx - bx) * k, (h.e.hy - gy) * k, h.e.g])); // (where each head is, or the end of its stump: px from the feet, and how it is tilted)
    return f;
  }
  const body0 = '#2a6656';
  G.HydraSide = { body: (tier, n, raw) => drawHydra({ idle: 0 }, tier, n, null, raw), edge: (O, w, h) => hyEdge(O, w, h) };
  // the dragons' edges: a warm rim along the top, a darker foot; and one dark outline all round (one colour, so it can be told from the skin, in the gaps between the heads too)
  function hyEdge(O, w, h) { const src = O.slice(), lift = (v, k, a, b, c) => (0xff000000 | ((((v >>> 16) & 255) * (1 - k) + c * k) << 16) | ((((v >>> 8) & 255) * (1 - k) + b * k) << 8) | ((v & 255) * (1 - k) + a * k)) >>> 0;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const u = y > 0 ? src[i - w] : 0, d = y < h - 1 ? src[i + w] : 0, l = x > 0 ? src[i - 1] : 0, r = x < w - 1 ? src[i + 1] : 0;
      if (src[i]) { if (!u || (!l && !(y > 0 && x > 0 && src[i - w - 1]))) O[i] = lift(src[i], 0.24, 255, 240, 200); else if (!d) O[i] = lift(src[i], 0.22, 16, 8, 22); continue; }
      if (u || d || l || r) O[i] = 0xff1a180e; } }
  // its parts for the turning system, from the farthest to the nearest: seen from the front the necks fan out to
  // either side, the middle one straight ahead. hyOrder: which sheet each group is painted on, and how many there are
  const hyOrder = (n) => memoC('HYO' + n, () => { const Z = HYN.slice(0, n).map((N, i) => [N.z, i]).sort((a, b) => a[0] - b[0]), L = [], at = new Uint8Array(40), nk = (i) => { at[10 + 3 * i] = L.length; L.push(['neck', i]); at[11 + 3 * i] = at[12 + 3 * i] = L.length; L.push(['head', i]); }, put = (name, ...g) => { for (const q of g) at[q] = L.length; L.push([name, -1]); };
    for (const [z, i] of Z) if (z < -2) nk(i); put('legF', 3, 4); put('body', 1, 2); put('spine', 7); for (const [z, i] of Z) if (Math.abs(z) <= 2) nk(i); put('legN', 5, 6); for (const [z, i] of Z) if (z > 2) nk(i); return { L, at, n: L.length }; });
  function hyLayers(PO, N, W, HD, k, shade, [cx, cy, cw]) { const out = [], H = HY.H;
    PO.L.forEach(([name, i], q) => { let o; if (i >= 0) { const d = HD[i], z = d.e.N.z, sd = z < -2 ? -0.2 : z > 2 ? 0.2 : 0.02, zp = d.e.N.y * d.len; o = name === 'neck' ? { z: sd, out: d.e.N.y, root: [d.root[0] - cx, d.root[1] - cy] } : { z: sd, zp };
        if (name === 'head' && i < 2 && !d.stump) for (const e of [-1, 1]) out.push({ name: 'eyes', o: { z: sd, zp: zp + e * Math.max(1.6, 3 * k), t: 0.5 }, i: Uint32Array.of((d.eye[1] - cy) * cw + d.eye[0] - cx), v: Uint32Array.of(hyRGB(HPAL.eye)) }); }
      const I = [], V = [], o0 = q * N; for (let j = 0; j < N; j++) if (H[o0 + j] > -1e8) { I.push(((j / W | 0) - cy) * cw + j % W - cx); V.push(shade(o0 + j)); } out.push({ name, o: o || {}, i: Uint32Array.from(I), v: Uint32Array.from(V) }); });
    return out; }
  const HYDRA_HEADS = [3, 4, 5], HYDRA_KEYS = ['hydra', 'hydra_h1', 'hydra_h2', 'hydra_h3', 'hydra_h4', 'hydra_h5', 'hydra_h6', 'hydra_h7'];
  // how far its walk carries it (js/gait.js): each foot goes back 2 A while it is down (D of a stride), two strides to a loop of its pictures (HW above). Its feet: hind and fore, far and near:
  // where a sole's middle lies on the ground as it comes down (the side painter sets the far feet some way ahead of the near ones, the other views don't: a place between the two; ze: from the side, where the painter sets the far feet a little higher), and how long a foot is with its claws
  // rule: the stride the battle reckons with (its dust and the grass under it are part of the battle's own dice): it stays what it always was, however its legs are drawn
  if (G.Gait) G.Gait.tune(HYDRA_KEYS, { live: (T) => { const k = [0.464, 0.517, 0.563][T - 1] * G.SCALE * G.artScale('hydra', T), feet = [], old = []; for (const [x, off, z, xs, zw, ze] of [[51, 0.25, -6, 49, 14.5, -2.6], [88, 0, -6, 86.6, 13.5, -2.6], [42, 0.75, 6, 43, 14.5, -0.2], [80, 0.5, 6, 80.8, 13.5, -0.2]]) for (const h of [0, 0.5]) { const c = (((1 - off) % 1) / 2 + h) % 1; old.push({ c, x: (x + 11 + 3 - 62) * k, z: z * k, L: 17 * k, kind: 'talon', flat: 0.7 }); feet.push({ c, x: (xs + HW.A + 0.5 - 62) * k, A: HW.A * k, z: Math.sign(z) * zw * k, ze: ze * k, L: 17 * k, kind: 'talon', flat: 0.7 }); }
    return { cyc: 2 * 2 * HW.A / HW.D * k, d: HW.D / 2, N: HW.N, feet, rule: { cyc: 2 * 22 / 0.66 * k, d: 0.33, N: 16, feet: old } }; } });
  // (a hydra with all its heads: kept for good, as ever; stumps, new heads and fallen ones: only as much as there is room for)
  const HYC = G.Mem.cache(40), hyId = (pose, tier, n) => `h|${n}|${tier}|${hyKey2(pose)}`, hyHas = (pose, tier, n) => (pose.nk || pose.pc ? HYC.get(hyId(pose, tier, n)) : memo.get(hyId(pose, tier, n))), hyKeep = (pose, key, fn) => { if (!pose.nk && !pose.pc) return cached(key, fn); if (A.recording()) return fn(); return HYC.get(key) || HYC.set(key, fn()); };
  const hydraFrame = (pose, tier, n) => hyKeep(pose, hyId(pose, tier, n), () => { const t0 = performance.now(), f = drawHydra(pose, tier, n); HW.cost += (Math.min(60, performance.now() - t0) - HW.cost) * 0.15; if (G.Slow) G.Slow.made(() => `hydra_h${n} T${tier} from the side`, t0); return hyDress(f, pose, tier, n); });
  const hyBare = new WeakSet(), hySet = (pose, tier, n) => { const f = hydraFrame(pose, tier, n); if (f && noting() && !A.recording()) hyBare.add(f); return f; }; // (for a set of pictures, js/art.js sprite(), which only asks whether there are layers: one that was there already was painted a second time for that, all its layers, 50 to 100 ms as a head fell)
  const hyDress = (f, pose, tier, n) => { Object.defineProperty(f, '_src', { value: { key: 'hydra_h' + n, tier, pose: Object.assign({ tier }, pose) }, enumerable: false, writable: true });
    let L; if (noting() && !A.recording()) hyBare.add(f); Object.defineProperty(f, '_lay', { enumerable: false, configurable: true, set: (v) => { L = v; }, get: () => { if (hyBare.delete(f)) return null; return L === undefined ? (L = drawHydra(pose, tier, n, f._cut)) : L; } }); return f; }; // (its layers are made only if it is ever seen turned)
  // the same picture out of a painter's thread (js/easel.js): asked for with G.Eight.want(['hy', pose, tier, heads])
  G.HydraPic = { id: (pose, tier, n) => 'hy:' + hyId(pose, tier, n), has: (pose, tier, n) => !!hyHas(pose, tier, n), make: (pose, tier, n) => hydraFrame(pose, tier, n), put: (pose, tier, n, f) => { if (f && !hyHas(pose, tier, n)) hyKeep(pose, hyId(pose, tier, n), () => hyDress(f, pose, tier, n)); } };
  const away = () => !!(G.Easel && G.Easel.on && G.Eight && G.Eight.want);
  // ---- alive: which frame it shows at this moment (G.unitFrame asks, js/fx.js) ----
  // Standing, its necks weave and its heads hiss, blink and look about on a loop of their own; walking, it goes
  // through two strides of twenty pictures (HW); before a blow lands the heads draw back, then they go in one after another and take their time coming home.
  function hydraLive(u, time, S) {
    const s = S.walk[0]._src, q = hyNecks(u), n = q ? q.n : s.key === 'hydra' ? HYDRA_HEADS[s.tier - 1] : +s.key.slice(7), nk = q && q.nk, m = u._mo;
    hydraWarm(n, s.tier); if (q) hydraAhead(u, q);
    const now = u._hyC != null ? u._hyC : time || 0, e = u._hy || (u._hy = { t: now, sw: 0, hit: -1, i0: now - (((u.x * 0.37 + u.y * 0.61) % 3) + 3), all: 0 }), dt = now - e.t; e.t = now; if (dt < 0 || dt > 1) e.i0 += dt; // (another clock)
    const sw = u.swing || 0;
    // (turned another way it is painted by js/eight.js: the side picture is only made if someone asks for it)
    // A picture that isn't ready is painted at once, but never so often that painting takes more than about a sixth of the time: until then the last one stands (HW.cost: ms for one, on this machine)
    const get = (p, now) => { if (nk) p.nk = nk; if (away()) now = 0; const w8 = u._e8 && u._e8n, o = u._hyS; if (!now && o && o.f && o.p !== p) { const r = performance.now(); if (!(w8 ? G.Eight.ready('hydra_h' + n, s.tier, w8, Object.assign({ live: 1, unarmed: false }, p)) : hyHas(p, s.tier, n))) { if ((!w8 || w8 === 'e') && o.w === 'e' && away()) { const id = hyId(p, s.tier, n); if (o.ask !== id) { o.ask = id; o.askT = r; o.b = o.a; o.a = p; G.Eight.want([['hy', p, s.tier, n, 1]], true); } if (o.b && hyHas(o.b, s.tier, n)) { o.f = hydraFrame(o.b, s.tier, n); o.b = null; } /* (the one asked for before this one has come: a step late, but it moves) */ if (r - o.askT < 4000) return o.f; } if (r - HW.last < Math.max(24, Math.min(140, HW.cost * 6)) && o.w === (w8 || 'e')) return o.f; HW.last = r; } } const f = get1(p, now); u._hyS.f = f; return f; };
    const get1 = (p, now) => { u._hyS = { p, n, w: u._e8 ? u._e8n || 'e' : 'e', sx: u._e8 ? u._e8s || 1 : 0 }; return !now && u._e8 && !hyHas(p, s.tier, n) ? hydraLazy(p, s.tier, n, u) : hydraFrame(p, s.tier, n); };
    if (u.aoe === 'dr_quake' && u._ao && u.swing > 0) { const A = u._ao, t = A.t < A.hit ? 0.5 * A.t / Math.max(0.01, A.hit) : 0.5 + 0.5 * (A.t - A.hit) / Math.max(0.01, A.end - A.hit), i = Math.max(0, Math.min(HQ.N - 1, Math.floor(t * HQ.N))); if (u._hyQ !== A) { u._hyQ = A; if (away()) { const w = u._e8 ? u._e8n || 'e' : 'e', L = Array.from({ length: HQ.N }, (_, j) => (nk ? { quake: j, nk } : { quake: j })); G.Eight.want(L.map((p) => (w === 'e' ? ['hy', p, s.tier, n, 1] : ['hydra_h' + n, s.tier, w, Object.assign({ live: 1, unarmed: false }, p)])), true); } } /* (all of it is asked for as it begins: the pictures with the stumps it has just now) */ e.hit = -1; e.sw = sw; e.i0 = now; e.at = 'i'; return get({ quake: i }); }
    if (u._cw) { const q = G.HydraCoil.live(u, nk); if (q) { e.hit = -1; e.sw = sw; e.mv = false; e.at = 'i'; e.i0 = now; return q.wr ? hydraWound(u, S) : get({ coil: q.coil }, 1); } } // (it winds its necks round something: js/units/hydracoil.js)
    if (u.tailWhip > 0 || (m && (m.spinOn || m.twOn || m.rollOn))) { e.hit = -1; e.sw = sw; return nk ? get({ idle: 0 }) : S.walk[0]; } // (spun round: the body turns, the pose holds)
    if (u.grab && !u.grab.carry && u.grab.ph !== 'slam' && u.grab.ph !== 'throw') { e.hit = -1; e.sw = sw; if (u.grab.air && u.grab.ph === 'lift' && u.grab.t < G.PLUCK.up0 + 0.1) return get({ hit: 3 + Math.min(2, Math.floor(u.grab.t / 0.05)) }, 1); /* (up at a flyer first, then back with it) */ return get({ grip: (now * 9 | 0) % 2 }, 1); }
    if (sw > e.sw + 0.02) { e.hit = 0; e.all = u._hyAll || 0; u._hyAll = 0; } else if (e.hit >= 0) e.hit += Math.max(0, Math.min(0.1, dt)); e.sw = sw;
    const mv = u.walkVis != null ? u.walkVis : u.moving; if (mv !== e.mv) { // (setting off and stopping, its necks go on swaying from where they are)
      const w = ((u.anim % 4) + 4) % 4; if (mv && e.mv === false && e.at === 'i' && u.anim != null) u.anim += (((Math.floor((now - e.i0) / HY.IT) % HY.NI) + HY.NI) % HY.NI) / HY.NI * 4 - w; else if (!mv && e.at === 'w') e.i0 = now - w / 4 * HY.NI * HY.IT; e.mv = mv; }
    if (e.hit >= 0) { const q = Math.floor(e.hit / HY.AT); if (q >= HY.NA || (mv && q > 7 && !(sw > 0))) { e.hit = -1; e.i0 = now; } else return get({ hit: q, atkVar: e.all ? 'all' : u.atkVar === 'odd' || u.atkVar === 'even' ? u.atkVar : undefined }); }
    const an = m && m.spr === S ? m.ant : 0; if (an > 0.12) return get({ coil: an > 0.8 ? 1 : an > 0.45 ? 0.7 : 0.35 });
    if (mv) { const w = ((u.anim % 4) + 4) % 4, N = HW.steps(); e.at = 'w'; return get({ walk: Math.floor(w * N / 4 + 1e-6) % N * 4 / N, gait: 1 }); } e.at = 'i';
    const j = ((Math.floor((now - e.i0) / HY.IT) % HY.NI) + HY.NI) % HY.NI; return get({ idle: j });
  }
  hydraLive.ahead = (S) => { const s = S.walk[0]._src, k = 'hydra_h' + (s.key === 'hydra' ? HYDRA_HEADS[s.tier - 1] : +s.key.slice(7)), L = [], N = HW.steps(); for (let i = 0; i < N; i++) L.push([k, { walk: i * 4 / N, gait: 1 }]); for (let i = 0; i < HY.NI; i++) L.push([k, { idle: i }]); for (const c of [0.35, 0.7, 1]) L.push([k, { coil: c }]); for (let i = 0; i < HY.NA; i++) L.push([k, { hit: i }]); for (let i = 0; i < HQ.N; i++) L.push([k, { quake: i }, 1]); return L; }; // (js/eight.js prewarm: its pictures from the other sides; 1: the slanted one only)
  // the picture js/units/hydracoil.js has chosen (painted by js/eight/winged.js, from the side as well)
  const hydraWound = (u, S) => { const { p, f, n, T, dir } = u._cw.pic, o = {}; u._hyS = { p, n, w: dir, sx: u._cw.sx, f: o }; for (const k of ['c', 'ax', 'h', 'face', 'hd', 'wrap', 'prey']) Object.defineProperty(o, k, { enumerable: true, get: () => f[k] }); Object.defineProperty(o, 'ay', { enumerable: true, get: () => S.walk[0].ay }); Object.defineProperty(o, '_src', { value: { key: 'hydra_h' + n, tier: T, pose: Object.assign({ tier: T }, p) }, enumerable: false, writable: true }); return o; };
  const hyFallId = (nk, T, n) => `x:hy${n}|${T}|${nk || ''}|quad`;
  const hydraLimp = (S, u) => { const s = S.walk[0]._src, q = u && hyNecks(u); if (q) { const f = hydraFrame({ limp: true, nk: q.nk || undefined }, s.tier, q.n); f._gid = hyFallId(q.nk, s.tier, q.n); return f; } return hydraFrame({ limp: true }, s.tier, s.key === 'hydra' ? HYDRA_HEADS[s.tier - 1] : +s.key.slice(7)); }; // (with its stumps, if it has any)
  // (js/ragdoll.js soon: the picture it falls from, with the necks it has just now, and how that comes apart)
  hydraLimp.soon = (S, u, body) => { const s = S.walk[0]._src, q = u && hyNecks(u), T = s.tier, n = q ? q.n : s.key === 'hydra' ? HYDRA_HEADS[T - 1] : +s.key.slice(7), nk = (q && q.nk) || undefined, p = { limp: true, nk }; if (!q) return null;
    const here = () => hyHas(p, T, n) && G.Ragdoll.has(hydraLimp(S, u), body); if (!away() || here()) return null; if (!hyHas(p, T, n)) G.Eight.want([['hy', p, T, n, 1]], true); return G.Easel.rise(hyFallId(nk, T, n), 'hydra_h' + n, T, 'e', null, true, { hy: [p, n], body }) ? here : null; };
  const hydraLazy = (p, tier, n, u) => { const o = {}; let r = null; const R = () => r || (r = hydraFrame(p, tier, n)); for (const k of ['c', 'ax', 'h', 'face', 'hd', 'ragNeck']) Object.defineProperty(o, k, { enumerable: true, get: () => R()[k] }); Object.defineProperty(o, 'ay', { enumerable: true, get: () => (r || G.Art.sprite('hydra_h' + n, tier).walk[0]).ay }); // (how tall it stands, for its health bar: as in its first picture, until this one is really there)
    // (js/eight.js of: it has just turned its side to you and this picture isn't there yet, with stumps for instance: true: it is being painted, stay as you were a moment more; else the picture to show, this one or the one asked for as it turned. It used to be painted here at once, in the middle of a frame)
    Object.defineProperty(o, '_wait', { value: () => { const t = performance.now(), W = u && u._hyW, show = (q) => { const f = hydraFrame(q, tier, n); u._hyW = null; u._hyS = { p: q, n, w: 'e', sx: 0, f }; return f; }; if (!u || r) return R(); if (hyHas(p, tier, n) || !away()) return show(p); if (!W || W.n !== n || t - W.l > 300) { u._hyW = { p, n, t, l: t }; G.Eight.want([['hy', p, tier, n, 1]], true); return true; } W.l = t; return hyHas(W.p, tier, n) ? show(W.p) : t - W.t < 1500 ? true : show(p); } });
    Object.defineProperty(o, '_src', { value: { key: 'hydra_h' + n, tier, pose: Object.assign({ tier }, p) }, enumerable: false, writable: true }); return o; };
  // ---- what has become of each of a unit's necks, to look at. The rules count heads and nothing else (PS.hydra, below, which tells this what happens); nothing here ever rolls the battle's dice ----
  // u._hs: { sl: a neck each, { c: 'L' alive, 'r' cut, 'b' burnt shut, 'g' growing back, 'n' growing at a new place, t0: since when, due: when it will grow back, j: the stump it splits off from }, cuts }, by the clock u._hyT (seconds of battle)
  // A cut takes the side heads first and never the middle one, which holds what it has caught (the last head is never cut: the rules).
  const hySlots = (u) => u._hs && u._hs.sl, hyT = (u) => u._hyT || 0, hyNext = (H) => { const L = []; H.sl.forEach((s, i) => { if (i && s.c === 'L') L.push(i); }); if (!L.length) H.sl.forEach((s, i) => { if (i && (s.c === 'g' || s.c === 'n')) L.push(i); }); return L.length ? L[(H.cuts * 2) % L.length] : -1; };
  function hyNecks(u) { // -> { n: places, nk: what stands on them (pose.nk), or null when all of them are heads } or null: not in a battle
    const H = u._hs; if (!H) return null; const t = hyT(u), GN = HH.GN, low = G.LOW ? 1 : 0; let all = true, out = ''; H.sl.forEach((s, i) => { let c = 'L';
      if (s.c === 'g' || s.c === 'n') { let k = Math.floor((t - s.t0) / HH.GT * GN); if (k >= GN) s.c = 'L'; else { k = Math.max(0, low ? k - k % 2 : k); c = s.c + k + (s.c === 'n' ? '_' + s.j : ''); } }
      else if (s.c === 'r') { const a = t - s.t0, k = s.due != null ? Math.floor((HH.PRE - (s.due - t)) / HH.GT * GN) : 0; c = a < 0.07 ? 'f1' : a < 0.17 ? 'f2' : k > 0 ? 'g' + (low ? k - k % 2 : Math.min(k, 5)) : 'r'; } // (just before the rules give the heads back the stump begins to swell)
      else if (s.c === 'b') c = 'b';
      if (c !== 'L') all = false; out += (i ? '.' : '') + c; });
    return { n: H.sl.length, nk: all ? null : out }; }
  G.HydraNecks = (u) => { const q = hyNecks(u); return q && q.nk; };
  const HV = {
    start(u, n) { u._hyT = 0; u._hs = { sl: Array.from({ length: n }, () => ({ c: 'L' })), cuts: 0 }; },
    cut(api, u) { const H = u._hs; if (!H) return; const i = hyNext(H); if (i < 0) return; const s = H.sl[i], grown = s.c === 'L' || hyT(u) - s.t0 > HH.GT * 0.6; H.cuts++; if (grown && u._hy && u._hyS) { try { hyFall(api.B, u, i); } catch (e) { /* (only a picture) */ } } H.sl[i] = { c: 'r', t0: hyT(u), due: hyT(u) + 2.6 }; },
    sear(u) { for (const s of hySlots(u) || []) if (s.c === 'r' && s.due != null) { s.c = 'b'; s.t0 = hyT(u); } },
    // g heads come back: the stump that has waited longest grows the first; the second splits off from it to a place of its own, as long as there is one (seven necks at most), else another stump grows it. call: the heads are called up out of turn (Many Maws): a new place first
    grow(u, g, call) { const H = u._hs; if (!H) return; const t = hyT(u), sl = H.sl, stumps = () => sl.map((s, i) => [s, i]).filter(([s]) => s.c === 'r' || s.c === 'b').sort((a, b) => (a[0].c === 'b') - (b[0].c === 'b') || a[0].t0 - b[0].t0), up = (j, t0) => { if (sl.length < 7) sl.push({ c: 'n', t0, j: j < 0 ? sl.length : j }); else { const q = stumps()[0]; if (q) { q[0].c = 'g'; q[0].t0 = t0; } } };
      if (call) { const raw = stumps(); if (sl.length < Math.min(7, u._hmax || 7)) up(-1, t); else if (raw[0]) { raw[0][0].c = 'g'; raw[0][0].t0 = t; } return; }
      const q = stumps()[0]; let t0 = t, j = -1; if (q) { const [s, i] = q; t0 = t - (s.c === 'r' ? HH.PRE : 0); s.c = 'g'; s.t0 = t0; j = i; } else up(-1, t0); for (let i = 1; i < g; i++) up(j, t0); },
  };
  // ---- the head that was cut off: the very one, painted by the same hand as the beast it was on, tumbles down, bounces once and lies there, jaws slack and eyes shut, in its blood; after a while it fades ----
  // dice of its own; drawn among the units (B.sortFx), before or behind the body as it was
  const hyRnd = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const hyDead = (w, T, n, a, M) => { const pc = a.join(); if (M && away()) { const q = w === 'e' ? ['hy', { pc }, T, n, 1] : ['hydra_h' + n, T, 'e', { live: 1, unarmed: false, pc }, 1]; if (!(w === 'e' ? hyHas({ pc }, T, n) : G.Eight.ready(q[0], T, 'e', q[3]))) { if (M.askd !== pc) { M.askd = pc; G.Eight.want([q], true); } if (M.last) return M.last; const t = performance.now(); if (t - (M.none || (M.none = t)) < 400) return null; /* (by the clock: nine frames are a fifteenth of a second at 120 a second) */ } } const f = hyDead0(w, T, n, pc); if (M) M.last = f; return f; };
  const hyDead0 = (w, T, n, pc) => { return w === 'e' ? hydraFrame({ pc }, T, n) : G.Eight.frame('hydra_h' + n, T, 'e', { live: 1, unarmed: false, pc }); };
  function hyFall(B, u, i) { const E0 = u._e8, L = u._hyS, T = u.tier > 3 ? 3 : u.spr.walk[0]._src.tier, t0 = B.time, x0 = u.x, y0 = u.y, up0 = (u.alt || 0) + (u.z || 0), sd = Math.floor(x0 * 7 + t0 * 60) + i * 31, R = (k) => hyRnd(sd, k), V = G.Eight.views[L.w] || G.Eight.views.e, N = HYN[i], LIE = 12, OUT = 2.2, BL = HH.BLOOD; let M = null, s0 = L.sx < 0 ? -1 : 1, sx = s0;
    const plan = () => { let f = null; if (!L.sx) s0 = sx = (G.Motion && u._mo ? G.Motion.faceOf(u) : u.face) < 0 ? -1 : 1; // (asked here, not while the battle is reckoned: it settles which way the unit is seen)
      try { f = away() && !(L.w === 'e' && !L.p.wr ? hyHas(L.p, T, L.n) : G.Eight.ready('hydra_h' + L.n, T, L.w, Object.assign({ live: 1, unarmed: false }, L.p))) ? (E0 && E0.hd ? E0 : null) /* (not painted yet: the heads are where the picture last seen had them) */ : L.w === 'e' && !L.p.wr ? hydraFrame(L.p, T, L.n) : G.Eight.frame('hydra_h' + L.n, T, L.w, Object.assign({ live: 1, unarmed: false }, L.p)); } catch (e) { f = null; } const h = (f && f.hd && f.hd[i]) || [24, -20, 0, 0], side = L.w === 'e';
      const gy = Math.round(y0 + (side ? N.z * 0.28 : V.s * 9 + N.z * V.c * 0.28)), hh = Math.max(4, gy - (y0 - up0 + h[1])), v0 = 58 + 18 * R(1), t1 = (v0 + Math.sqrt(v0 * v0 + 860 * Math.max(0, hh - 6))) / 430, v1 = Math.min(66, (v0 + 430 * (t1 - v0 / 430)) * 0.27), t2 = 2 * v1 / 430, out = 26 + 16 * R(2);
      const g0 = Math.round((h[2] || 0) * 5) / 5, wide = Math.abs(V.c) < 0.1; if (wide) sx = h[0] * s0 < 0 ? -1 : 1; const yaw = side ? 0 : Math.round((V.a + (h[3] || 0) * sx * s0) * 4) / 4; // (yaw: which way it looked, on the ground. From the front or behind it falls out to its own side)
      M = { x: x0 + h[0] * s0, vx: (wide ? 0.8 : V.c) * out * sx, gy, hh, v0, t1, t2, v1, g0, yaw, th: Math.PI * 2 + 0.05, neck: [x0 + h[0] * s0 * 0.6, gy - hh * 0.9] }; M.water = !!(B.T && B.T.isWater && B.T.isWater(M.x + M.vx * (t1 + t2 * 0.45), gy));
      M.drops = Array.from({ length: G.LOW ? 9 : 18 }, (_, k) => ({ t: k < 7 ? k * 0.012 : 0.03 + (k - 7) * 0.045, s: k < 7 ? 0 : 1, vx: (R(k + 10) - 0.35) * 46 * sx, vz: 26 + R(k + 40) * (k < 7 ? 70 : 34), dy: (R(k + 70) - 0.5) * 5, w: R(k + 90) < 0.35 ? 2 : 1 })); };
    const at = (t) => { const { t1, t2, v0, v1, hh, vx } = M, fl = Math.min(t, t1), b = Math.max(0, Math.min(t2, t - t1)); return { x: M.x + vx * fl + vx * 0.45 * b, z: t < t1 ? hh + v0 * t - 215 * t * t : t < t1 + t2 ? v1 * b - 215 * b * b : 0, p: t < t1 ? 0.84 * t / t1 : 0.84 + 0.16 * (1 - Math.pow(1 - Math.min(1, b / t2), 2)) }; };
    const pcAt = (t) => { const fps = G.LOW || HW.cost > 9 ? 13 : 24, T9 = M.t1 + M.t2, tq = t >= T9 + 0.12 ? T9 + 0.12 : Math.floor(t * fps) / fps, a = at(tq), rest = tq >= T9, lm = rest ? 0 : 1; return [1, (M.g0 + (M.th - M.g0) * a.p).toFixed(2), (rest ? 0.02 : 0.05 * Math.sin(tq * 11 + 0.6) * Math.exp(-1.6 * tq)).toFixed(3), rest ? 0.36 : 0.52, (M.yaw * (1 - Math.min(1, a.p * 1.1))).toFixed(2), lm]; };
    const pic = (t) => { if (!M.all) { M.all = 1; if (away()) { const S = new Set(); for (let q = 0; q < M.t1 + M.t2 + 0.2; q += 0.02) S.add(pcAt(q).join()); G.Eight.want([...S].map((pc) => (L.w === 'e' ? ['hy', { pc }, T, L.n, 1] : ['hydra_h' + L.n, T, 'e', { live: 1, unarmed: false, pc }, 1])), true); } } return hyDead(L.w, T, L.n, pcAt(t), M); }; // (the whole of its fall is asked for at once)
    (B.sortFx || (B.sortFx = [])).push({ get y() { return M ? M.gy + 0.2 : y0 + (N.z < -2 ? -2 : 2); }, done: (now) => now - t0 > LIE + OUT || (M && M.water && now - t0 > M.t1 + 0.5), draw(c, now) { if (!M) plan(); const t = Math.max(0, now - t0), T9 = M.t1 + M.t2, f = pic(t); if (!f) return; const a = at(t), sink = M.water && t > M.t1 ? (t - M.t1) * 34 : 0, fade = t > LIE ? Math.max(0, 1 - (t - LIE) / OUT) : 1, X = Math.round(a.x), hgt = f.c.height - Math.round(f.ay); let Y = Math.round(M.gy - a.z); if (Y + hgt > M.gy + 2) Y = M.gy + 2 - hgt; c.save(); c.globalAlpha *= fade;
      const px = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); }, end = [X + f.end[0] * sx, Y + f.end[1]];
      if (!M.water) { const r = Math.max(3, 9 - a.z * 0.12); c.globalAlpha = fade * 0.24; for (const [dy, w] of [[-1, 0.7], [0, 1], [1, 0.7]]) px(X - (4 * sx) - r * w, M.gy + dy, Math.round(r * 2 * w), 1, '#000'); c.globalAlpha = fade; // its shadow
        if (t > M.t1) { const q = Math.min(1, (t - M.t1) / 1.6), rx = (3 + 8 * q) * (T > 1 ? 1.15 : 1), ex = at(T9).x + f.end[0] * sx; for (let j = -2; j <= 2; j++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / 2.7) ** 2)) * (0.82 + 0.3 * R(200 + j))); px(ex - w + Math.round((R(210 + j) - 0.5) * 3), M.gy + j, w * 2, 1, j < 0 ? '#5a0a12' : '#7a0e18'); } if (q > 0.5) px(ex - rx * 0.4, M.gy - 1, 3, 1, '#b83040'); } } // the blood that runs out of it
      for (const d of M.drops) { const s = t - d.t; if (s < 0) continue; let q = d.q; if (!q) { if (d.s) { const g = at(d.t); q = d.q = [g.x + f.end[0] * sx, Math.max(0, g.z - f.end[1])]; } else q = d.q = [M.neck[0], M.gy - M.neck[1]]; } const z = q[1] + d.vz * s - 190 * s * s, tl = (d.vz + Math.sqrt(d.vz * d.vz + 760 * q[1])) / 380; if (s < tl) px(q[0] + d.vx * s, M.gy + d.dy - z, d.w, s < 0.12 && d.w > 1 ? 2 : 1, BL[d.w > 1 ? 0 : 1]); else if (!M.water) px(q[0] + d.vx * tl - (d.w > 1 ? 1 : 0), M.gy + d.dy, d.w + 1, 1, '#6a0c16'); }
      if (sink) { c.beginPath(); c.rect(X - 60, M.gy - 90, 120, 91); c.clip(); if (!M.ring && B.rings) { M.ring = 1; B.rings.push({ x: X, y: M.gy, r: 3, R: 16, t: 0.5, c: '#cfe8f4' }); } Y += Math.round(sink); }
      c.translate(X, Y); if (sx < 0) c.scale(-1, 1); c.drawImage(f.c, -Math.round(f.ax), -Math.round(f.ay)); c.restore(); } }); }
  // its frames are painted ahead in idle moments (from when it is first seen), a few ms at a time, so a fight finds them ready
  const HYW = new Set(), hyQ = []; let hyOn = false, hyOnce = false; // (hyOnce: in the middle of a fight, one picture at a time with a pause after it)
  function hydraPump() { if (hyOn || !hyQ.length) return; if (away()) { const L = hyQ.filter(Array.isArray), F = hyQ.filter((q) => typeof q === 'function'); hyQ.length = 0; hyQ.push(...F); G.Eight.want(L.map(([p, t, n]) => ['hy', p, t, n])); if (!F.length) return; } /* (the painter's thread has come meanwhile) */ hyOn = true;
    requestIdleCallback((dl) => { hyOn = false; const t1 = performance.now() + Math.min(7, dl.timeRemaining ? dl.timeRemaining() : 4) - 2; do { const q = hyQ.shift(); if (typeof q === 'function') q(); else if (q) hydraFrame(...q); } while (hyQ.length && performance.now() < t1 && !hyOnce); if (hyOnce && hyQ.length) { hyOn = true; setTimeout(() => { hyOn = false; hydraPump(); }, Math.max(16, HW.cost * 3)); } else hydraPump(); }, { timeout: 300 }); }
  // the head it will lose next is painted off before it goes: when half the hurt that costs a head is done, the pictures with that stump (the ones it needs first, in the way it is drawn just now); and while a stump waits, the full set it will have
  function hydraAhead(u, q) { const H = u._hs, T = u.spr.walk[0]._src.tier; if (u.hp < u.maxhp * 0.45 && away() && !(q.nk && /[fgn]/.test(q.nk))) { const id = hyFallId(q.nk, T, q.n); if (H.fall !== id) { H.fall = id; const p = { limp: true, nk: q.nk || undefined }; G.Eight.want([['hy', p, T, q.n, 1]], true); G.Easel.rise(id, 'hydra_h' + q.n, T, 'e', null, true, { hy: [p, q.n], body: 'quad' }); } } /* (it won't be long now: how it falls with the necks it has left) */ const w = u._e8 ? u._e8n || 'e' : 'e', near = u.maxhp && u._cut > u.maxhp * 0.06 && u._heads > 1, want = (n, nk) => { const id = n + nk + T + w; if (H.ahead === id || typeof requestIdleCallback !== 'function') return; H.ahead = id; hyOnce = true; const L = [], cp = nk ? { nk } : {}; for (let i = 0; i < HY.NA; i += 1) L.push({ hit: i }); for (let i = 0; i < HY.NI; i += 1) L.push({ idle: i }); { const N = HW.steps(); for (let i = 0; i < N; i++) L.push({ walk: i * 4 / N, gait: 1 }); } for (const c of [0.35, 0.7, 1]) L.push({ coil: c });
      if (away()) { G.Eight.want(L.map((p) => (w === 'e' ? ['hy', Object.assign(p, cp), T, n] : ['hydra_h' + n, T, w, Object.assign({ live: 1, unarmed: false }, p, cp)])), true); return; } // (in a painter's thread: here each of them took a few hundredths of a second between two frames, sixty of them one after the other)
      if (w === 'e') hyQ.unshift(...L.map((p) => [Object.assign(p, cp), T, n])); else for (const p of L) hyQ.push(((p2) => () => G.Eight.frame('hydra_h' + n, T, w, p2))(Object.assign({ live: 1, unarmed: false }, p, cp))); hydraPump(); };
    const sl = H.sl; if (near && !sl.some((s) => s.c === 'g' || s.c === 'n')) { const i = hyNext(H); if (i > 0 && sl[i].c === 'L') want(q.n, sl.map((s, j) => (j === i || s.c === 'r' ? 'r' : s.c)).join('.')); } }
  function hydraWarm(n, tier) { const id = n + '|' + tier; if (HYW.has(id) || typeof requestIdleCallback !== 'function') return; HYW.add(id); if (n !== HYDRA_HEADS[tier - 1]) return; // (other head counts as they come)
    const P = [], R = [], N = HW.steps(); for (let i = 0; i < N; i++) P.push({ walk: i * 4 / N, gait: 1 }); for (let i = 0; i < HY.NI; i++) (i % 2 ? R : P).push({ idle: i }); for (const c of [0.35, 0.7, 1]) P.push({ coil: c });
    for (const v of [undefined, 'odd', 'even']) for (let i = 0; i < HY.NA; i++) (v || (i > 6 && i % 2) ? R : P).push({ hit: i, atkVar: v }); for (let i = 0; i < HQ.N; i++) R.push({ quake: i });
    if (away()) { G.Eight.want([1, 2].flatMap((a) => [undefined, 'odd', 'even'].map((v) => ['hy', { atk: a, atkVar: v, tier }, tier, n, 1])), true); /* (how far it reaches is measured on these as the fight begins: js/battle.js tipOf) */ G.Eight.want([n + 1, n + 2, n - 1, n - 2, n - 3, n - 4].filter((m) => m > 0 && m < 8).map((m) => ['hy', { walk: 0, tier }, tier, m, 1]), true); /* (the first picture of its set with any other number of heads: two may fall at one blow) */ G.Eight.want([...P, ...R].map((p) => ['hy', p, tier, n])); return; }
    for (const m of [n + 1, n + 2, n - 1]) if (m > 0 && m < 8) hyQ.push([{ walk: 0, tier }, tier, m]); /* (its set with a head more, two more, one less: made in the middle of a fight, it held the screen up as the head grew) */
    for (const p of P) hyQ.push([p, tier, n]);
    for (const p of R) hyQ.push([p, tier, n]);     hydraPump(); }
  for (let n = 1; n <= 7; n++) A.register('hydra_h' + n, (pose, tier) => hySet(pose, tier, n), { atkVars: ['odd', 'even'], live: hydraLive, limp: hydraLimp });
  A.register('hydra', (pose, tier) => hySet(pose, tier, HYDRA_HEADS[tier - 1]), { atkVars: ['odd', 'even'], live: hydraLive, limp: hydraLimp });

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
    const skin = sp.skin, sk = tones(skin), skD = SH(skin, -0.3), OLK = olOf(skin), LF = sw * 1.7 * u + 1.15 * u, LB = -LF, GA = G.Gait && G.Gait.two(pose, { A: 3.7 * u, up: 1.9 * u, leg: 5.4 * u, bob: 0.8 * u, n: 0, f: 0.4 * u, L: 3.6 * u, fc: 0.7 * u, kind: 'claw' }); // (GA: walking, js/gait.js) LF, LB: the near and far foot's stride, braced apart at rest
    const hipY = fy - 6 * u - (GA ? GA.bob - 0.3 * u : bob), tTop = hipY - 6.2 * u, tW = 4.8 * u * b;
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
      const F = GA && (far ? GA.f : GA.n), T1 = F && { tilt: Math.max(-0.1, F.tilt * 1.15) }, gy = F ? fy + F.y : fy, col = far ? SH(skin, -0.22) : skin, hx0 = F ? cx + (far ? 0.4 : -0.1) * u : cx + o * 0.4, foot = [F ? hx0 + 0.6 * u + F.x : hx0 + 1.2 * u + o, gy - 0.4 * u], toe = foot[0] + 1.7 * u, hock = F ? G.Gait.ankle(T1, foot[0] - 1.8 * u, gy - 1.6 * u, toe, foot[0] - 0.5 * u, gy) : [hx0 - 0.6 * u + o * 0.8, fy - 1.6 * u], knee = F ? G.Gait.knee(hx0, hipY, hock[0], hock[1], 3.1 * u, 2.8 * u, 1) : [hx0 + 1.4 * u + o * 0.5, hipY + 2.6 * u]; if (F) [foot[0], foot[1]] = G.Gait.ankle(T1, foot[0], foot[1], toe, foot[0] - 0.5 * u, gy);
      tube(g, [[hx0, hipY], knee, hock, foot], 1.75 * u * b, 0.95 * u, col, 0.45 * u, far ? null : SH(skin, -0.6)); if (!far) vol(g, ell(hx0 + 0.5 * u, hipY + 0.9 * u, 1.9 * u * b, 2 * u, 0.5), tones(col), 0.5 * u); // the haunch
      for (let i = 0; i < 3; i++) P.l(foot[0] + i * 0.7 * u, foot[1], foot[0] + (0.8 + i * 0.7) * u, gy, Math.max(1, 0.5 * u), '#e8dcc0');
      if (sp.greaves && T >= 3) vol(g, ell(hock[0] + 0.4 * u, hock[1] - 0.8 * u, 1.1 * u, 1.6 * u), tones(STEEL), 0.3 * u);
      else if (sp.greaves && T >= 2) P.l(hock[0], hock[1] - 1.8 * u, hock[0] + 0.4 * u, hock[1], Math.max(1, 1.2 * u), DLEATHER);
    };
    // back to front: the far arm and its shield, the far leg, the tail and cape, the near leg, the trunk, the head, the near arm
    const shd = sp.shield && !thr && sp.shield(T), shY = tTop + 1.2 * u, armL = 5.4 * u, bx = cx + tW * 0.3 + lean; mk('armF', { out: 0.35, root: [bx, shY] }); // (seen a little from the front: the far shoulder at the chest's front edge, behind it; the near one back on the trunk)
    const ptsF = thr === 1 ? [[bx, shY], [bx + armL * 0.5, shY - 0.2 * u], [bx + armL * 0.95, shY - 1.3 * u]] : thr === 2 ? [[bx, shY], [bx + 0.3 * u, shY + armL * 0.45], [bx + 0.9 * u, shY + armL * 0.86]] // (a throw: the free arm points the way, then drops)
        : shd ? [[bx, shY], [bx + armL * 0.3, shY + armL * 0.42], [bx + armL * 0.66, shY + armL * 0.55]] // (held out ahead, behind its shield)
        : pose.atk === 1 ? [[bx, shY], [bx + 1.4 * u, shY + armL * 0.4], [bx + 3.2 * u, shY + armL * 0.55]]
        : [[bx, shY], [bx + (0.5 + sw * 0.9) * u, shY + armL * 0.5], [bx + (1.6 + sw * 1.7) * u, shY + armL * 0.88]];
    tube(g, ptsF, 1.3 * u * b, 0.9 * u, skD, 0.3 * u);
    const drawShield = () => { if (!shd) return; mk('shieldF', { z: -0.8, t: 1.3 }); const sx = cx + tW * 0.95 + lean, sy = shY + armL * 0.58; vol(g, ell(sx, sy, shd.r * u * 0.8, shd.r * u), tones(shd.col), 0.4 * u); P.e(sx, sy, shd.r * u * 0.35, shd.r * u * 0.42, shd.boss || IRON);
      if (shd.rim) { g.strokeStyle = shd.rim; g.lineWidth = Math.max(1, 0.5 * u); g.beginPath(); g.ellipse(sx, sy, shd.r * u * 0.8, shd.r * u, 0, 0, 7); g.stroke(); } };
    drawShield(); mk('legF'); leg(LB, true);
    mk('tail');
    tube(g, curve([cx - 1.5 * u, hipY - u], [cx - 6 * u, hipY + 2 * u + sw * u], [cx - 9.5 * u, fy - 0.6 * u], 10), 1.9 * u * b, 0.5 * u, SH(skin, -0.12), 0.5 * u); // tail
    for (let i = 0; i < 4; i++) { const t = 0.12 + i * 0.2, q = 1 - t, tx = q * q * (cx - 1.5 * u) + 2 * q * t * (cx - 6 * u) + t * t * (cx - 9.5 * u), ty = q * q * (hipY - u) + 2 * q * t * (hipY + 2 * u + sw * u) + t * t * (fy - 0.6 * u); P.p([[tx - 0.3 * u, ty - 1.2 * u * (1 - t * 0.5)], [tx - 1.5 * u, ty - 2.6 * u * (1 - t * 0.5)], [tx + 1 * u, ty - 1.5 * u * (1 - t * 0.5)]], SH(skin, -0.38)); } // ridge spines down the tail
    mk('cape', { zs: 3, t: tW * 0.6 }); if (T >= 3 && sp.cape) vol(g, poly([[cx - tW * 0.4 + lean, tTop + u], [cx + tW * 0.2 + lean, tTop + u], [cx - tW * 0.4, fy - 0.6 * u], [cx - tW - 2 * u + sw * u, fy - 1.4 * u]]), tones(sp.cape), 0.6 * u);
    mk('legN'); leg(LF, false); mk('torso');
    trunk(g, P);
    const a = pose.atk === 1 ? -2.3 : pose.atk === 2 ? 0.45 : (sp.weapon === W8.sword ? -0.62 : -0.85) + sw * 0.2;
    const pole = thr === 1 && sp.weapon === W8.spear, up = thr === 1 || (!thr && pose.atk === 1), aa = pole ? -1.85 : up ? -2.05 : thr === 2 ? 0.1 : pose.atk === 2 ? 0.7 : a + 1.35, // (up: the near arm raised past the back of the head)
      fsx = cx - tW * 0.2 + lean, aR = armL * (pole ? 1.2 : 0.97), handX = fsx + Math.cos(aa) * aR, handY = shY + Math.sin(aa) * aR, elX = (fsx + handX) / 2 + (up ? -1.1 : -0.1) * u, elY = (shY + handY) / 2 + (up ? 0.2 : 0.9) * u; // (a throw: hand up behind the head, then whipped through; a spear is held over the crown)
    const drawFront = () => { const dN = 0.35 * Math.hypot(handX - fsx, handY - shY); mk('armN', up ? {} : { out: 0.35, root: [fsx, shY] });
    tube(g, [[fsx, shY], [elX, elY], [handX, handY]], 1.35 * u * b, 1 * u, skin, 0.4 * u, SH(skin, -0.6)); vol(g, ell(fsx, shY + 0.2 * u, 1.65 * u * b, 1.5 * u * b), tones(skin), 0.4 * u); // the shoulder over the arm
    if (sp.bracer && T >= 2) vol(g, ell((fsx + handX * 2) / 3, (shY + handY * 2) / 3, 1.1 * u, 1.1 * u), tones(T >= 3 ? STEEL : LEATHER), 0.2 * u);
    mk('weaponN', up ? {} : { zp: dN }); if (!pose.unarmed && thr !== 2 && sp.weapon) sp.weapon(T, g, P, { x: handX, y: handY, a: thr === 1 ? (sp.weapon === W8.spear ? -0.18 : -2.75) : a, u, pose }); };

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
    drawFront(); // (the near arm over everything)
    g.setTransform(1, 0, 0, 1, 0, 0);
    A.finish(c, { seed: h * 13 + T * 5 + (pose.walk || 0), noise: 0.05, grad: 0.08 });
    const fr = frame(c, cx, fy, h, { x: hx + hr * 0.8, y: hy, r: hr * 1.9 }); fr.hand = [handX - cx, handY - fy];
    { // where the body bends, for the ragdoll (js/ragdoll.js): relative to the feet anchor (digitigrade: the hock rides with the shin)
      const rl = (x, y) => [x - cx, y - fy], legJ = (o) => { const hx0 = cx + o * 0.4; return [rl(hx0, hipY), rl(hx0 + 1.4 * u + o * 0.5, hipY + 2.6 * u), rl(hx0 + 1.2 * u + o, fy - 0.6 * u)]; };
      const [jhB, jkB, jfB] = legJ(LB), [jhF, jkF, jfF] = legJ(LF);
      fr.joints = { neck: rl(cx + lean * 0.6 + 0.6 * u, tTop + 0.4 * u), pelvis: rl(cx + lean * 0.3, hipY), head: rl(hx + hr * 0.3, hy), hr: hr * 1.15, tw: tW * 0.6, aw: 0.7 * u * b, lw: 0.85 * u * b,
        shF: rl(fsx, shY), elF: rl(elX, elY), haF: rl(handX, handY),
        shB: rl(bx, shY), elB: rl(...ptsF[1]), haB: rl(...ptsF[2]),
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
      desc: 'Takes wing and sprays caustic acid that eats half of its victims\' armor and burns their flesh.',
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
      ability: { id: 'drake_charge', mana: 60, name: 'Lance Charge', desc: 'Charges, skewering its target for heavy damage and knocking it down. When the drake falls, its kobold fights on.',
        up: ['T2: The drake follows up with a gout of fire.', 'T3: Tramples everything in its path on the way in.'] } },
    drake_rider_foot: { name: 'Unhorsed Kobold', tierNames: ['Unhorsed Kobold', 'Unhorsed Lancer', 'Drakeless Knight'], race: 'Dragonkind', cls: 'brawler', rarity: 'rare', hidden: true, count: 1,
      hp: 22, atk: 6.2, armor: 25, range: 16, speed: 32, aspd: 1.05, cost: 3, sprite: 'kobold_lancer', weapon: 'spear', foot: [2, 'claw'], resist: { fire: 0.5 }, passive: 'dismounted',
      fromMount: { sprite: 'drake_mount', race: 'Dragonkind', body: 'quad', rad: 12, off: 8 } },
    wyvern: { name: 'Wyvern', race: 'Dragonkind', cls: 'brawler', rarity: 'epic', count: 1, hp: 130, atk: 12.5, armor: 20,
      range: 20, speed: 42, aspd: 1.1, cost: 4, sprite: 'wyvern', weapon: 'bite', fly: true, hover: true, poise: 60, rad: [14, 15, 16], foot: [5, 'claw'],
      onHit: { status: 'poison', dur: 3, chance: 0.6 }, resist: { poison: 1 }, biomes: ['forest', 'tundra', 'caves'],
      ability: { id: 'wyvern_sting', mana: 55, name: 'Tail Sting', desc: 'Always airborne. Drives its stinger into its target for heavy damage and a deadly dose of venom.',
        up: ['T2: The venom splashes onto 2 nearby enemies.', 'T3: Paralysing venom: the target is stunned for 1.5s.'] } },
    hydra: { name: 'Hydra', race: 'Dragonkind', cls: 'brawler', rarity: 'epic', count: 1, hp: 210, atk: 12, armor: 22,
      range: 18, speed: 24, aspd: 1.25, cost: 5, sprite: 'hydra', weapon: 'bite', noSweep: true, /* (no lash of the tail: it rears up and stamps, js/moves/dragons.js G.Blows.hydra. User, 31 Dec) */ swats: 0.9, grabCd: 3, /* (what flies it snatches with a mouth, and bites at in between, its necks are long enough: it never stops to throw boulders. User, 25 Dec) */ heavy: true, rad: [15, 16, 17.5], foot: [6, 'claw'], passive: 'hydra',
      resist: { poison: 0.5 }, biomes: ['styx', 'forest', 'grotto'],
      ability: { id: 'hydra_frenzy', mana: 60, name: 'Many Maws', desc: 'Every head (3/4/5) lunges at once. A severed head grows back as two and heals it, unless burned, acid-seared or killed fast.',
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
        const at = v._dkz || (v._dkz = {}); if (at[z.el] > B.time - 0.45) continue; at[z.el] = B.time; // (where two pools of one kind lie over each other it is still standing in one)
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
    const bk = G.breathPower ? G.breathPower(u, T) : 1; // how hard this colour breathes for its bite (DRAGON-MELEE, balance.js)
    api.S.play('roar'); api.S.play('whoosh');
    let lost = 0; // time spent banking round (no flame): the breath runs that much longer, so a turn costs no fire
    api.channel(u, rise + blow + land, (api, u, dt, t0) => {
      const c = u.channel, t = t0 - lost;
      u.alt = Math.min(u.alt || 0, [30, 30, 22][T - 1]); // adults are huge: hover low enough to stay on screen
      if (t >= rise + blow) { // glide back down, still flying the run
        if (c) { c.id = 'custom'; c.spent = 1; }
        { const tg = u.tgt && u.tgt.alive ? u.tgt : api.nearest(u, api.enemies(u)); if (tg && api.breathPass && u._bp && u._bp.c === c) api.breathPass(u, tg, dt * 0.6, { len, mouth: Math.abs(mouth(u).x - u.x), spd: 1.7, turn: 0.55 }); }
        if (!dropped) { dropped = true;
          if (T >= 3 && el !== 'fire' && m0) for (let i = 0; i < 3; i++) { const s = 0.45 + i * 0.25; addZone(api, { el, team: u.team, src: u, pw: u.atk * u.ap * bk * 0.2, r: 16 + i * 4, x: m0.x + Math.cos(lastAng) * len * s, y: u.y + Math.sin(lastAng) * len * s }); }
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
      const vm = (G.mouthOf && G.mouthOf(u, api.B, 0, ang)) || m; // (what you see leaves its mouth as it is drawn; whom it burns goes by the run it flies)
      E.fx(api, u, vm, ang, len, half, T);
      tick -= dt; if (tick > 0) return; tick = 0.15;
      const fk = G.breathFocus ? G.breathFocus(u, T) : 1; // the foe it is after takes the heart of the flame (DRAGON-BREATH, balance.js)
      const ap0 = u.ap; u.ap = ap0 * bk; // (the statuses the breath leaves scale with it too)
      for (const v of inCone(api, u, P ? P.ox : m.x, P ? P.oy : u.y, ang, len + (P ? P.back : 0), half)) {
        api.damage(u, v, u.atk * u.ap * per * (v === tgt ? fk : 1), { type: el, fire: el === 'fire', pierce: true });
        if (v.alive) E.hit(api, u, v, T, seen, t, vm);
      }
      u.ap = ap0;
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
      if (el === 'fire') { u._fbN = (u._fbN || 0) + 1; if (u._fbN % 5 === 1) stat(api, t, 'burn', 1.2, a * 0.04, u); } // (one bite in five sets alight: burning takes a share of max health, and on every bite it made the red's jaws worth twice their attack)
      else if (el === 'frost') stat(api, t, 'frost', 2.5, 0, u);
      else if (el === 'poison') stat(api, t, 'poison', 3, a * 0.035, u);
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
    u._heads += g; hydraSpr(u); HV.grow(u, g, n === 1); if (txt) api.text(u.x, headY(u) - 14, txt, '#8aff8a', 1.1);
    api.FX.sparkle(u.x + u.face * u.rad * 0.6, headY(u), '#8aff8a', 6); return g;
  };
  PS.hydra = {
    onStart(api, u) { u._heads = HYDRA_HEADS0[u.tier - 1]; u._hmax = u._heads + 2; u._cut = 0; u._regrow = []; u._sprN = 0; hydraSpr(u); HV.start(u, u._heads); },
    onDamaged(api, u, src, dmg) {
      if (!u.alive || u._heads == null) return;
      u._cut += dmg; const per = u.maxhp * 0.15;
      while (u._cut >= per && u._heads > 1) {
        u._cut -= per; u._heads--; HV.cut(api, u); hydraSpr(u); u._regrow.push(2.6);
        api.text(u.x, headY(u) - 10, 'HEAD SEVERED', '#ff7a6a', 1);
        api.FX.blood(u.x + u.face * u.rad * 0.7, u.y, u.spr.h * 0.8, 14, u.face, u); api.S.play('splat');
      }
      if (u._heads <= 1) u._cut = Math.min(u._cut, per);
    },
    onTick(api, u, dt) {
      if (!(u.status && u.status.frozen > 0)) u._hyC = (u._hyC != null ? u._hyC : u._hy ? u._hy.t : 0) + dt; // (the clock its necks move by: hydraLive)
      if (u._heads == null) return; u._hyT = (u._hyT || 0) + dt;
      const seared = u.burn > 0 || !!(u.status && u.status.acid);
      for (let i = u._regrow.length - 1; i >= 0; i--) {
        if (seared) { HV.sear(u); u._regrow.splice(i, 1); api.text(u.x, headY(u) - 10, 'CAUTERIZED', '#ffb04a', 1); continue; } // a seared stump never regrows
        if (G.still(u) || (u._regrow[i] -= dt) > 0) continue; // (none grows out of ice or stone)
        u._regrow.splice(i, 1);
        if (growHead(api, u, 2, 'TWO GROW BACK')) api.heal(u, u.maxhp * 0.05);
      }
      if (!seared && u.hp < u.maxhp) { const h0 = u.hp; u.hp = Math.min(u.maxhp, u.hp + u.maxhp * 0.006 * dt); if (api.healed) api.healed(u, h0); }
    },
    onAct: (api, u, dt) => G.HydraCoil.think(api, u, dt), // (instead of a bite it may wind its necks round a larger one)
    onHit(api, u, t) { // the other heads bite too, spreading over enemies in reach
      const extra = (u._heads || 1) - 1; if (extra <= 0) return;
      const foes = api.enemies(u).filter((v) => !api.flying(v) && api.gap(u, v) < u.range + u.rad + v.rad + 16);
      for (let i = 0; i < extra; i++) {
        const v = foes.length > 1 && i % 2 ? foes[(i + 1) % foes.length] : t && t.alive ? t : foes[0]; if (!v || !v.alive) continue;
        api.damage(u, v, u.atk * 0.38, {});
        if (u.tier >= 2 && v.alive && api.R() < 0.3) stat(api, v, 'poison', 3, u.atk * 0.1, u);
      }
    },
  };
  AB.hydra_frenzy = (api, u, t, tier) => {
    const n = Math.max(1, u._heads || HYDRA_HEADS0[tier - 1]); u._hyAll = 1; u.swing = 0.25; // (every head at once: hydraLive)
    const foes = api.enemies(u).filter((v) => !api.flying(v) && api.gap(u, v) < u.range + u.rad + v.rad + 40).sort((a, b) => api.dist(u, a) - api.dist(u, b));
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
  // (user, 29 Dec: "Ensure wyvern attacks with its tail when it uses its tail attack ability": it hangs in the air before its prey, a sting's length away, the tail goes up over its back, and the harm is done when the sting goes in)
  AB.wyvern_sting = (api, u, t, tier) => {
    if (!t || !t.alive) return; const HIT = 0.3, open = (v) => v && v.alive && !v.gone && !v.swallowed; let done = false, low = u.alt || 0; u.pend = null; u.swing = 0; if (G.Moves) G.Moves.act(u, 'wy_venom', 0.8, { hit: HIT });
    const sting = () => { done = true; if (!open(t)) t = api.enemies(u).filter((v) => open(v) && api.dist(u, v) < 60 + v.rad).sort((a, b) => api.dist(u, a) - api.dist(u, b))[0]; if (!t) return;
      api.S.play('slash'); api.damage(u, t, u.atk * u.ap * [2.5, 2.85, 3.2][tier - 1], { pierce: true }); stat(api, t, 'poison', 5, u.atk * u.ap * 0.3, u);
      api.FX.sparkle(t.x, headY(t), '#8aff5a', 8); api.FX.ring(t.x, t.y, 12, '#8aff5a');
      if (tier >= 2) for (const o of api.enemies(u).filter((v) => v !== t && api.dist(v, t) < 44).slice(0, 2)) { stat(api, o, 'poison', 4, u.atk * u.ap * 0.2, u); api.FX.sparkle(o.x, headY(o), '#8aff5a', 4); }
      if (tier >= 3 && t.alive) { api.stun(t, 1.5); api.text(t.x, headY(t) - 8, 'PARALYSED', '#b8ff6a', 1); } };
    api.channel(u, 0.66, (api, u, dt, el) => {
      if (open(t)) { const f = Math.sign(t.x - u.x) || u.face; u.face = f; if (el < 0.5) { const dx = t.x - f * (24 + u.rad) - u.x, dy = t.y - u.y, d = Math.hypot(dx, dy); if (d > 1) { const k = Math.min(d, (el < HIT ? 150 : 60) * dt) / d; u.x += dx * k; u.y += dy * k; u.moving = true; } } }
      if (open(t) && el < 0.5) { const aim = Math.max(api.flying(t) ? 7 : 2, (t.alt || 0) + (t.z || 0) + t.spr.h * 0.5 - u.spr.h * 0.62); low += Math.max(-90 * dt, Math.min(90 * dt, aim - low)); u.alt = low; } /* (so low, or so high, that the sting meets the middle of it) */
      if (!done && el >= HIT) sting(); });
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
      if (tier >= 3) for (const v of api.enemies(u)) if (v !== tgt && !trampled.has(v) && !api.flying(v) && api.gap(u, v) < u.rad + v.rad + 2) { trampled.add(v); api.damage(u, v, u.atk * u.ap, { knock: 50 }); if (v.alive && !v.big && !v.stunImm) { v.vx += (v.y < u.y ? -1 : 1) * 10; v.vy += (v.y < u.y ? -60 : 60); } }
      if (api.gap(u, tgt) < u.rad + tgt.rad + 6) { // (gap: a big body is met at its flank; measured to its middle the charge never landed)
        hit = true; u.swing = 0.3; if (G.Moves && tier < 2) G.Moves.act(u, 'dk_skewer', 0.6, { hit: 0.05 });
        api.damage(u, tgt, u.atk * u.ap * [2.4, 2.8, 3.2][tier - 1], { knock: 60, crit: 1 });
        if (tgt.alive && !tgt.big) api.stun(tgt, 0.7);
        api.B.shake = Math.max(api.B.shake || 0, 4); api.S.play('crit'); api.FX.dust(tgt.x, tgt.y, 8);
        if (tier >= 2) { // the drake follows up with a gout of fire
          let tk = 0;
          api.channel(u, 0.8, (api, u, dt2) => {
            u.swing = 0.2; const a = Math.atan2(tgt.y - u.y, tgt.x - u.x), mx = u.x + u.face * u.rad * 1.1;
            for (let i = 0; i < 2; i++) api.FX.flame(mx, u.y, 10, a + (api.R() - 0.5) * 0.6, 50);
            if ((tk -= dt2) > 0) return; tk = 0.15;
            for (const v of inCone(api, u, mx, u.y, a, 50, 0.45)) { api.damage(u, v, u.atk * u.ap * 0.3, { fire: true, type: 'fire' }); if (v.alive) stat(api, v, 'burn', 2.5, u.atk * u.ap * 0.1, u); }
          }); if (G.Moves) G.Moves.act(u, 'dk_fire', 0.8, { loop: [0.5, 0.65, 0.28], hit: 0.05, out: 0.3 });
        } else if (u.channel) u.channel.t = 0;
      }
    }); if (G.Moves) G.Moves.act(u, 'dk_charge', 1.1, { loop: [0.35, 0.35, 0.5], hit: 0.16, out: 0.3 });
  };

  AB.dragonfolk_breath = (api, u, t, tier) => {
    let tk = 0; const len = [44, 52, 62][tier - 1]; if (G.Moves) G.Moves.act(u, tier === 2 ? 'df_breath2' : 'df_breath', 1.2, { hit: 0.12, loop: [0.5, 0.64, 0.4], out: 0.3 });
    api.S.play('whoosh');
    if (tier >= 2) api.buff(u, 'armor', 20, 3);
    api.channel(u, 1.2, (api, u, dt, el) => {
      const tgt = u.tgt && u.tgt.alive ? u.tgt : api.nearest(u, api.enemies(u)); if (!tgt) return;
      u.face = Math.sign(tgt.x - u.x) || u.face; u.swing = 0.2;
      const m = mouth(u, u.spr.atk[1]), a = api.fwdAng ? api.fwdAng(u, m.x, u.y, tgt.x, tgt.y, 1.0) : Math.atan2(tgt.y - u.y, tgt.x - m.x); // (never back over its shoulder at a foe pressed against it)
      const vm = (G.mouthOf && G.mouthOf(u, api.B, 0, a)) || m; for (let i = 0; i < 2; i++) api.FX.flame(vm.x, u.y, vm.z, a + (api.R() - 0.5) * 0.7, len);
      if ((tk -= dt) > 0) return; tk = 0.15;
      for (const v of inCone(api, u, m.x - Math.cos(a) * 10, u.y - Math.sin(a) * 10, a, len + 10, 0.42)) { api.damage(u, v, u.atk * u.ap * 0.35, { fire: true, type: 'fire' }); if (v.alive) stat(api, v, 'burn', 2.5, u.atk * u.ap * 0.1, u); }
      if (tier >= 3) api.T.ignite(m.x + Math.cos(a) * len * 0.7, u.y + Math.sin(a) * len * 0.7, 6, 0.8);
      if (tier >= 3 && el > 1.05 && !u._fury) { u._fury = 1; api.buff(u, 'aspd', 1.4, 4); api.label(u, 'Fury'); }
    });
    u._fury = 0;
  };

  AB.kobold_pebbles = (api, u, t, tier) => {
    const n = tier >= 2 ? 5 : 3, foes = api.enemies(u).filter((v) => api.dist(u, v) < u.range + 30 && !(v.invis > 0));
    if (!foes.length && t) foes.push(t); if (G.Moves) G.Moves.act(u, 'sl_storm', 0.66, { hit: 0.09 });
    for (let i = 0; i < n && foes.length; i++) {
      const v = i === 0 && t && t.alive ? t : pick(api, foes);
      api.shoot(u, v, { kind: 'rock', dmg: u.atk * u.ap * 1.1, speed: 190 + i * 15, arc: 10 + i * 3,
        onHit: tier >= 3 ? (api, h) => stat(api, h, 'burn', 2, u.atk * u.ap * 0.3, u) : null });
    }
  };

  G.DRAGON_ART = { drawDragon, foldWing, wingBack, note, flesh, dfinish, tonesHS, vol, ell, poly, tones, tube, curve, scales, cached, frame };
})();
