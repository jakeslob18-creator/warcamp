// ===== WARCAMP — backdrops: a small pixel painter (G.Pix) and the land behind Snik's stall (G.ShopBack) =====
// G.Pix paints straight into a buffer of colours, one entry per art pixel: hard pixels only, shading by ordered (4x4)
// dither between the tones of a ramp, light from the top left. js/mapart.js (the war map and its table) uses it too.
// G.ShopBack.draw(c, L, stage, elite, t): the scenery of each of the nine stages, by day for Snik's stall and at dusk, with a
// grand caravan, for the elite one. Sky and land are painted once per size (in slices, while the scene fades in: prep())
// and kept; each frame puts them together with the few things that live (clouds, smoke, water, flags, grass, the mule)
// on one small canvas at 1 px per art pixel, which is then blown up in a single crisp blit.
G.Pix = (() => {
  const rgb = (r, g, b) => -16777216 | (b << 16) | (g << 8) | r; // (signed on purpose: an opaque colour is then a small integer, and the painting makes no garbage)
  const CC = new Map();
  const C = (h) => { if (typeof h !== 'string') return h; let v = CC.get(h); if (v === undefined) { const [r, g, b] = G.Art.hex(h); v = rgb(r, g, b); CC.set(h, v); } return v; };
  const mix = (a, b, t) => { a = C(a); b = C(b); const f = (s) => { const p = (a >>> s) & 255, q = (b >>> s) & 255; return Math.max(0, Math.min(255, Math.round(p + (q - p) * t))); }; return rgb(f(0), f(8), f(16)); };
  const ramp = (...cols) => cols.flat().map(C);
  const mixR = (R, col, t) => R.map((v) => mix(v, col, t));
  const B4 = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (v) => (v + 0.5) / 16);
  const bay = (x, y) => B4[((y & 3) << 2) | (x & 3)];
  // a tone of ramp R for value v (0..1): solid bands with a dithered seam between two of them (k: how wide the seams are)
  const dith = (R, v, x, y, k = 1.7) => { const n = R.length - 1; let f = v * n; if (f <= 0) return R[0]; if (f >= n) return R[n]; const i = f | 0; f = (f - i - 0.5) * k + 0.5; return R[f > B4[((y & 3) << 2) | (x & 3)] ? i + 1 : i]; };
  const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (seed) => { const R = G.Art.rng(seed), T = new Float32Array(4096); for (let i = 0; i < 4096; i++) T[i] = R();
    return (x, y) => { const ix = Math.floor(x), iy = Math.floor(y); let tx = x - ix, ty = y - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const r0 = (iy & 63) << 6, r1 = ((iy + 1) & 63) << 6, c0 = ix & 63, c1 = (ix + 1) & 63, a = T[r0 | c0] + (T[r0 | c1] - T[r0 | c0]) * tx, b = T[r1 | c0] + (T[r1 | c1] - T[r1 | c0]) * tx; return a + (b - a) * ty; }; };
  // one row of slowly changing noise, sampled every st pixels and joined up in between (far cheaper than asking for every pixel)
  const rowOf = (nz, fx, fy, w, st, out) => { let a = nz(0, fy); for (let x = 0; x < w; x += st) { const b = nz((x + st) * fx, fy), k = (b - a) / st; for (let i = 0; i < st && x + i < w; i++) out[x + i] = a + k * i; a = b; } return out; };
  const fnOf = (f) => (typeof f === 'function' ? f : (f = C(f), () => f));

  class Pix {
    constructor(w, h) { this.w = Math.max(1, Math.round(w)); this.h = Math.max(1, Math.round(h)); this.d = new Int32Array(this.w * this.h); }
    set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = C(c); }
    get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
    rect(x, y, w, h, c) { x = Math.round(x); y = Math.round(y); const x1 = Math.min(this.w, x + Math.round(w)), y1 = Math.min(this.h, y + Math.round(h)); c = C(c); for (let j = Math.max(0, y); j < y1; j++) this.d.fill(c, j * this.w + Math.max(0, x), j * this.w + Math.max(Math.max(0, x), x1)); }
    line(x0, y0, x1, y1, c, w = 1) { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); c = C(c); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
      for (;;) { if (w > 1) this.rect(x0 - ((w - 1) >> 1), y0 - ((w - 1) >> 1), w, w, c); else this.set(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } }
    // rows of a polygon: cb(y, xa, xb) for every span
    spans(pts, cb) { let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(this.h - 1, Math.ceil(y1));
      for (let y = y0; y <= y1; y++) { const yc = y + 0.5, xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
        xs.sort((p, q) => p - q); for (let i = 0; i + 1 < xs.length; i += 2) { const xa = Math.max(0, Math.round(xs[i])), xb = Math.min(this.w, Math.round(xs[i + 1])); if (xb > xa) cb(y, xa, xb); } } }
    poly(pts, f) { f = fnOf(f); this.spans(pts, (y, xa, xb) => { for (let x = xa; x < xb; x++) this.d[y * this.w + x] = f(x, y); }); }
    // a polygon shaded as a rounded thing: 'v' from its top to its underside, 'h' from its left to its right side
    vol(pts, R, mode = 'v', o = {}) { const lo = o.lo == null ? 0.05 : o.lo, hi = o.hi == null ? 0.95 : o.hi;
      if (mode === 'h') return this.spans(pts, (y, xa, xb) => { for (let x = xa; x < xb; x++) { const u = (x - xa + 0.5) / (xb - xa); this.d[y * this.w + x] = dith(R, hi - (hi - lo) * Math.max(0, Math.abs(u - 0.3) * 1.45 - 0.05), x, y, 1.2); } });
      const top = new Map(), bot = new Map(); this.spans(pts, (y, xa, xb) => { for (let x = xa; x < xb; x++) { if (!top.has(x)) top.set(x, y); bot.set(x, y); } });
      for (const [x, a] of top) { const b = bot.get(x); for (let y = a; y <= b; y++) { const u = (y - a + 0.5) / (b - a + 1); this.d[y * this.w + x] = dith(R, hi - (hi - lo) * Math.max(0, Math.abs(u - 0.24) * 1.35 - 0.04), x, y, 1.2); } } }
    ell(cx, cy, rx, ry, f) { f = fnOf(f); for (let y = Math.max(0, Math.ceil(cy - ry)); y <= Math.min(this.h - 1, Math.floor(cy + ry)); y++) { const q = 1 - ((y - cy) / ry) ** 2, w = rx * Math.sqrt(Math.max(0, q)); for (let x = Math.max(0, Math.ceil(cx - w)); x <= Math.min(this.w - 1, Math.floor(cx + w)); x++) this.d[y * this.w + x] = f(x, y); } }
    // a ball lit from the top left; o.y1: cut it off below this row, o.nz: [noise fn, scale, strength]
    ball(cx, cy, rx, ry, R, o = {}) { const y1 = Math.min(this.h - 1, Math.floor(cy + ry), o.y1 == null ? 1e9 : o.y1), k = o.k || 1.2;
      for (let y = Math.max(0, Math.ceil(cy - ry)); y <= y1; y++) for (let x = Math.max(0, Math.ceil(cx - rx)); x <= Math.min(this.w - 1, Math.floor(cx + rx)); x++) { const u = (x - cx) / rx, v = (y - cy) / ry, q = u * u + v * v; if (q > 1) continue;
        let s = 0.5 + 0.5 * (-0.5 * u - 0.68 * v + 0.42 * Math.sqrt(1 - q)); s = (s - 0.12) * 1.18; if (o.nz) s += (o.nz[0](x * o.nz[1], y * o.nz[1]) - 0.5) * o.nz[2]; this.d[y * this.w + x] = dith(R, s, x, y, k); } }
    // a dark line round everything painted so far (on the empty pixels beside it); lit: a softer one on the lit side
    outline(col, lit) { col = C(col); lit = lit == null ? col : C(lit); const { w, h, d } = this, add = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (d[i]) continue; const l = x > 0 && d[i - 1], r = x < w - 1 && d[i + 1], u = y > 0 && d[i - w], b = y < h - 1 && d[i + w]; if (l || r || u || b) add.push(i, (r || b) && !l && !u ? lit : col); } for (let k = 0; k < add.length; k += 2) d[add[k]] = add[k + 1]; return this; }
    blit(p, x, y, flip) { x = Math.round(x); y = Math.round(y); const W = this.w, H = this.h, w = p.w, h = p.h, a = Math.max(0, -x), b = Math.min(w, W - x); for (let j = Math.max(0, -y); j < h && y + j < H; j++) for (let i = a, o = (y + j) * W + x + a; i < b; i++, o++) { const v = p.d[j * w + (flip ? w - 1 - i : i)]; if (v) this.d[o] = v; } }
    map(f) { const { w, h, d } = this; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (d[i]) d[i] = f(d[i], x, y); return this; }
    canvas() { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(this.d.buffer), this.w, this.h), 0, 0); return c; }
  }
  return { Pix, rgb, C, mix, ramp, mixR, bay, dith, hash, noise, rowOf };
})();

// ---------- G.ShopBack: the land behind the stall ----------
G.ShopBack = (() => {
  const { Pix, C, mix, ramp, mixR, bay, dith, hash, noise, rowOf } = G.Pix, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

  // ================= sprites (each on a small buffer of its own; bx, by: the point that stands on the ground) =================
  const WOOD = ramp('#24140c', '#43281a', '#6b4428', '#92633a', '#bb8a54'), IRON = ramp('#17171d', '#33343e', '#565a68', '#8a90a0', '#c6ccd8'), GOLD = ramp('#4a2c0c', '#8a5a18', '#c8922c', '#f0c850', '#fff2b0');

  function oak(rnd, r, R, TR) {
    const w = Math.ceil(r * 2.7) + 4, h = Math.ceil(r * 2.95) + 4, p = new Pix(w, h), cx = w / 2, by = h - 2, th = r * 0.95, nz = noise((rnd() * 1e6) | 0), tw = Math.max(1.2, r * 0.17), cy = by - th - r * 0.72;
    p.vol([[cx - tw * 0.7, cy], [cx + tw * 0.7, cy], [cx + tw, by - r * 0.25], [cx + tw * 1.9, by], [cx - tw * 1.9, by], [cx - tw, by - r * 0.25]], TR, 'h');
    if (r > 9) { p.line(cx, by - th * 0.8, cx - r * 0.5, cy + r * 0.3, TR[1], 2); p.line(cx, by - th * 0.7, cx + r * 0.55, cy + r * 0.35, TR[1], 2); }
    const B = [[cx, cy, r * 0.8]], n = r > 9 ? 9 : 6; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + rnd() * 0.5, q = r * (0.66 + rnd() * 0.14); B.push([cx + Math.cos(a) * q * 1.08, cy + Math.sin(a) * q * 0.82, r * (0.36 + rnd() * 0.16)]); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let bz = -1, b = null; for (const q of B) { const dx = x - q[0], dy = y - q[1], z = q[2] * q[2] - dx * dx - dy * dy; if (z > 0) { const zz = Math.sqrt(z) + q[2] * 0.3 - (q[1] - cy) * 0.18; if (zz > bz) { bz = zz; b = q; } } } if (!b) continue;
      const u = (x - b[0]) / b[2], v = (y - b[1]) / b[2]; let s = 0.44 - 0.27 * u - 0.36 * v - ((x - cx) * 0.12 + (y - cy) * 0.22) / r; s += (nz(x * 0.62, y * 0.62) - 0.5) * 0.5; p.d[y * w + x] = dith(R, s, x, y, 2.6); }
    p.outline(R[0]); return { p, bx: cx, by };
  }
  function pine(rnd, h, R, TR, snow) {
    const hw = h * 0.3, w = Math.ceil(hw * 2) + 6, p = new Pix(w, h + 4), cx = w / 2, by = h + 2, n = Math.max(3, Math.round(h / 9)), nz = noise((rnd() * 1e6) | 0);
    p.rect(cx - Math.max(1, h * 0.03), by - h * 0.14, Math.max(2, h * 0.06), h * 0.14, TR[1]); p.rect(cx - Math.max(1, h * 0.03), by - h * 0.14, 1, h * 0.14, TR[2]);
    const H = h * 0.9; for (let y = 0; y < H; y++) { const k = y / H, tier = k * n, u = tier - Math.floor(tier), half = Math.max(0.5, hw * (0.08 + 0.92 * k) * (0.52 + 0.5 * u)), jl = (nz(7, y * 0.9) - 0.5) * 2.4 * k, jr = (nz(3, y * 0.9 + 9) - 0.5) * 2.4 * k;
      for (let x = Math.round(cx - half + jl); x <= Math.round(cx + half + jr); x++) { const q = (x - cx) / (half + 0.5); let s = 0.58 - q * 0.34 - (u > 0.8 ? 0.26 : 0) + (u < 0.3 ? 0.12 : 0) + (nz(x * 0.7, y * 0.5) - 0.5) * 0.4, c = dith(R, s, x, y, 2.4);
        if (snow && u > 0.42 + Math.abs(q) * 0.1 && u < 0.86 && nz(x * 0.45 + 30, y * 0.32) > 0.42 + Math.max(0, q) * 0.22) c = q < 0.12 ? snow[3] : q < 0.45 ? snow[2] : snow[1]; p.set(x, y + 1, c); } }
    p.outline(R[0]); return { p, bx: cx, by };
  }
  function dead(rnd, h, R, moss) {
    const w = Math.ceil(h * 1.1) + 6, p = new Pix(w, h + 6), by = h + 4, cx = w / 2, tips = [];
    const br = (x, y, a, len, wd) => { const n = Math.max(2, Math.ceil(len / 3)); let px = x, py = y; for (let i = 0; i < n; i++) { a += (rnd() - 0.5) * 0.5; const nx = px + Math.cos(a) * (len / n), ny = py + Math.sin(a) * (len / n); p.line(px, py, nx, ny, R[2], Math.max(1, Math.round(wd * (1 - (i / n) * 0.4)))); px = nx; py = ny; } tips.push([px, py]);
      if (wd > 1 && len > 5) { const m = len > h * 0.25 ? 3 : 2; for (let k = 0; k < m; k++) br(px, py, a + (k - (m - 1) / 2) * 0.85 + (rnd() - 0.5) * 0.4, len * (0.56 + rnd() * 0.2), wd * 0.55); } };
    const tw = Math.max(2, h * 0.085); br(cx, by, -1.57 + (rnd() - 0.5) * 0.25, h * 0.42, tw); p.poly([[cx - tw * 1.1, by + 1], [cx - tw * 0.4, by - h * 0.12], [cx + tw * 0.5, by - h * 0.12], [cx + tw * 1.2, by + 1]], R[2]);
    const s = p.d.slice(), W = p.w; for (let y = 0; y < p.h; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!s[i]) continue; const l = x > 0 && s[i - 1], r = x < W - 1 && s[i + 1], u = y > 0 && s[i - W]; if (!l || (!u && r)) p.d[i] = R[3]; else if (!r) p.d[i] = R[1]; }
    if (moss) for (const [tx, ty] of tips) if (rnd() < 0.7) { const n = 3 + rnd() * h * 0.16; for (let k = 0; k < n; k++) { p.set(tx + ((k >> 2) & 1), ty + k, moss[k % 3 === 0 ? 1 : 0]); if (k < n * 0.6) p.set(tx + 1, ty + k + 1, moss[0]); } }
    p.outline(R[0]); return { p, bx: cx, by };
  }
  function shroom(rnd, h, CR, SR, spot, glow) { // a mushroom as tall as a tree
    const rx = h * 0.46, ry = h * 0.36, w = Math.ceil(rx * 2) + 8, p = new Pix(w, h + 5), cx = w / 2, by = h + 3, cy = by - h * 0.62, sw = Math.max(1.5, h * 0.09), nz = noise((rnd() * 1e6) | 0);
    p.vol([[cx - sw, cy], [cx + sw * 0.8, cy], [cx + sw * 1.2, by - 2], [cx + sw * 1.9, by], [cx - sw * 1.7, by], [cx - sw * 0.9, by - h * 0.2]], SR, 'h');
    for (let y = Math.floor(cy); y < cy + h * 0.1; y++) { const k = (y - cy) / (h * 0.1), half = rx * (0.94 - k * k * 0.75); for (let x = Math.round(cx - half); x <= cx + half; x++) p.set(x, y, ((x - Math.round(cx)) & 1) ? CR[0] : mix(CR[1], glow, 0.35)); }
    for (let y = Math.floor(cy - ry); y <= cy; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x - cx) / rx, v = (y - cy) / ry, q = u * u + v * v; if (q > 1) continue; let s = 0.42 - 0.34 * u - 0.5 * v - 0.16 + (nz(x * 0.4, y * 0.4) - 0.5) * 0.2; p.d[y * w + x] = dith(CR, s, x, y, 1.6); }
    for (let k = 0; k < 6; k++) { const a = (k / 6) * 2.7 + 0.25, q = 0.3 + ((k * 7) % 5) * 0.12, sx = cx - Math.cos(a) * rx * q * 1.1, sy = cy - Math.sin(a) * ry * (0.35 + q * 0.6), sr = Math.max(0.8, h * 0.045 * (1 + (k % 3) * 0.35)); p.ell(sx, sy, sr * 1.3, sr, spot); p.set(sx - sr * 0.6, sy - sr * 0.4, mix(spot, '#ffffff', 0.55)); }
    p.outline(CR[0]); return { p, bx: cx, by, glow: [[cx, cy + 2, h * 0.5]] };
  }
  function crystal(rnd, h, R, n = 5) {
    const w = Math.ceil(h * 1.25) + 6, p = new Pix(w, h + 5), cx = w / 2, by = h + 3, L = [];
    for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.36 + (rnd() - 0.5) * 0.14, len = h * (0.98 - Math.abs(a) * 0.55) * (0.72 + rnd() * 0.28); L.push([a, len, Math.max(2, h * (0.12 + rnd() * 0.05))]); }
    L.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])).forEach(([a, len, wd]) => { const dx = Math.sin(a), dy = -Math.cos(a), nx = -dy, ny = dx, x0 = cx + dx * -2 + a * h * 0.24, y0 = by, s = len - wd * 1.3, P = (u, v) => [x0 + dx * u + nx * v, y0 + dy * u + ny * v];
      p.poly([P(0, -wd / 2), P(s, -wd / 2), P(len, 0), P(s, wd / 2), P(0, wd / 2)], R[1]); p.poly([P(0, -wd / 2), P(s, -wd / 2), P(len, 0), P(s * 0.94, wd * 0.05), P(0, wd * 0.05)], (x, y) => dith(R, 0.62 + ((by - y) / h) * 0.3, x, y)); p.poly([P(s, -wd / 2), P(len, 0), P(s * 0.94, wd * 0.05)], R[R.length - 1]);
      const e0 = P(1, wd * 0.05), e1 = P(s * 0.94, wd * 0.05); p.line(e0[0], e0[1], e1[0], e1[1], R[R.length - 1]); });
    p.rect(0, by + 1, w, 4, 0); p.outline(mix(R[0], '#000000', 0.35)); return { p, bx: cx, by, glow: [[cx, by - h * 0.4, h * 0.6]] };
  }

  function rock(rnd, w, h, R, top) {
    const p = new Pix(w + 4, h + 4), nz = noise((rnd() * 1e6) | 0), by = h + 2, cx = p.w / 2; for (let x = 0; x < w; x++) { const u = (x + 0.5) / w * 2 - 1, t = h * Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.4), 0.6) * (0.78 + nz(x * 0.2, 2) * 0.4); for (let k = 0; k < t; k++) { const y = by - k; let s = 0.5 - u * 0.28 + (k / h) * 0.42 - 0.12; s += (nz((x + k * 0.6) * 0.24, (y - x * 0.3) * 0.24) - 0.5) * 0.7; p.set(x + 2, y, top && k > t - 2.5 ? top[u < 0.2 ? 1 : 0] : dith(R, s, x, y, 2.6)); } }
    p.outline(R[0]); return { p, bx: cx, by };
  }

  // ---- buildings ----
  function house(rnd, o) {
    const { g = 8, s = 11, wh = 6, rh = 7, wall, roof, beam, snow, chim } = o, w = g + s + 8, h = wh + rh + 9, p = new Pix(w, h), x0 = 3, by = h - 2, ex = by - wh, ax = x0 + g / 2, win = [], smoke = [];
    if (chim) { const hx = Math.round(ax + s * 0.72); p.rect(hx, ex - rh - 3, 3, 7, WOOD[1]); p.rect(hx, ex - rh - 3, 1, 7, IRON[3]); p.rect(hx + 1, ex - rh - 3, 1, 7, IRON[2]); smoke.push([hx + 1, ex - rh - 5]); }
    p.rect(x0 + g, ex, s, wh + 1, wall[0]); p.rect(x0 + g, ex + 1, s, 1, mix(wall[0], '#000000', 0.35)); for (let k = 0; k <= s; k += 4) p.rect(x0 + g + k - (k ? 1 : 0), ex, 1, wh + 1, beam);
    p.rect(x0, ex, g, wh + 1, wall[2]); for (let r = 0; r < rh; r++) { const half = ((r + 0.5) / rh) * g / 2; p.rect(ax - half, ex - rh + r, half * 2, 1, wall[2]); }
    p.rect(x0, ex, g, 1, beam); p.rect(x0, ex, 1, wh + 1, beam); p.rect(x0 + g - 1, ex, 1, wh + 1, beam); p.rect(Math.round(ax), ex - rh + 2, 1, rh - 2, beam);
    for (let r = 0; r <= rh + 1; r++) { const xl = Math.round(ax + (r / rh) * (g / 2)), y = ex - rh + r - 1; for (let x = 0; x <= s + 1; x++) { let v = 0.7 - (r / rh) * 0.35 + (hash(xl + x, r, 3) - 0.5) * 0.22; if ((r & 1) && (x + (r >> 1)) % 3 === 0) v -= 0.25; p.set(xl + x, y, r === 0 ? roof[3] : dith(roof, v, x, y, 2)); } p.set(Math.round(ax - (r / rh) * (g / 2)) - 1, y, roof[2]); p.set(Math.round(ax - (r / rh) * (g / 2)), y, roof[3]); }
    if (snow) for (let r = rh - 1; r <= rh + 1; r++) for (let x = 0; x <= s + 1; x++) if (hash(x, r, 9) < 0.5) p.set(Math.round(ax + (r / rh) * (g / 2)) + x, ex - rh + r - 1, roof[1]);
    const dx = x0 + Math.max(1, Math.round(g * 0.3)); p.rect(dx, by - 3, 3, 4, WOOD[1]); p.rect(dx, by - 3, 1, 4, WOOD[2]); win.push([Math.round(ax) - 1 + (g > 8 ? 1 : 0), ex - Math.round(rh * 0.38), 1, 2]);
    for (let k = 2; k < s - 2; k += 4) if (rnd() < 0.85) win.push([x0 + g + k - 1, ex + 2, 2, 2]);
    p.outline(mix(beam, '#000000', 0.4)); return { p, bx: x0 + (g + s) / 2, by, win, smoke };
  }
  function tower(rnd, o) {
    const { w = 9, h = 22, stone, top = 'cren', roof, flag, wins = 2 } = o, rh = top === 'cone' ? Math.round(w * 1.15) : top === 'spike' ? Math.round(w * 1.9) : top === 'dome' ? Math.round(w * 0.7) : 3, ph = flag ? 9 : 2, p = new Pix(w + 8, h + rh + ph + 4), x0 = 4, by = p.h - 2, ty = by - h, win = [], flags = [], cx = x0 + w / 2;
    for (let y = ty; y <= by; y++) for (let x = 0; x < w; x++) { const u = (x + 0.5) / w; let v = 0.96 - Math.abs(u - 0.26) * 1.25; if (y % 3 === 0 && hash(x >> 1, y, 5) < 0.42) v -= 0.26; else v += (hash(x >> 1, (y / 3) | 0, 8) - 0.5) * 0.2; p.set(x0 + x, y, dith(stone, v, x, y, 1.4)); }
    p.rect(x0 - 1, ty, w + 2, 2, stone[2]); p.rect(x0 - 1, ty, (w + 2) * 0.55, 1, stone[3]); p.rect(x0, ty + 2, w, 1, stone[0]);
    if (top === 'cren') for (let x = -1; x < w + 1; x += 3) { p.rect(x0 + x, ty - 2, 2, 2, x < w * 0.5 ? stone[3] : stone[1]); }
    else if (top === 'dome') p.ball(cx, ty, w / 2 + 1, rh, roof, { y1: ty });
    else for (let r = 0; r < rh; r++) { const half = ((r + 1) / rh) * (w / 2 + 1.5) * (top === 'spike' ? Math.pow((r + 1) / rh, 0.35) : 1); for (let x = Math.round(cx - half); x < Math.round(cx + half); x++) { const u = (x - cx) / Math.max(1, half); p.set(x, ty - rh + r, dith(roof, 0.66 - u * 0.5 - (r % 3 === 2 ? 0.14 : 0), x, r, 1.4)); } }
    if (flag) { const fy = ty - rh - ph + 2; p.rect(cx, fy, 1, ph, WOOD[3]); flags.push([Math.round(cx) + 1, fy, flag, 7]); }
    for (let k = 0; k < wins; k++) win.push([Math.round(x0 + w * 0.42) - 0, ty + 5 + k * Math.max(5, Math.round((h - 8) / Math.max(1, wins))), w > 10 ? 2 : 1, 3]);
    p.outline(mix(stone[0], '#000000', 0.45)); return { p, bx: cx, by, win, flags };
  }
  function tent(rnd, w, h, R, o = {}) { // a striped bell tent (R: light cloth ramp, o.alt: the second colour's ramp)
    const p = new Pix(w + 6, h + 14), cx = p.w / 2, by = p.h - 2, ty = by - h, flags = [], win = [], A = o.alt || R; for (let y = ty; y <= by; y++) { const k = (y - ty) / h, skirt = k > 0.62, half = skirt ? w / 2 * (0.9 + (k - 0.62) * 0.26) : (w / 2) * (0.04 + 1.02 * Math.pow(k / 0.62, 1.15)) * 0.98;
      for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) { const u = (x - cx) / Math.max(1, half), st = Math.floor((u + 1) * 3.5) & 1; let v = 0.72 - u * 0.4 - (Math.abs(k - 0.63) < 0.03 ? 0.35 : 0) - (skirt ? 0.06 : 0); p.set(x, y, dith(st ? A : R, v, x, y, 1.6)); } }
    const dw = w * 0.13; p.poly([[cx - dw, by + 1], [cx - 0.5, by - h * 0.42], [cx + dw, by + 1]], '#1c100c'); win.push([Math.round(cx - dw * 0.4), by - Math.round(h * 0.16), Math.max(1, Math.round(dw * 0.8)), Math.round(h * 0.16)]);
    p.rect(cx, ty - 8, 1, 9, WOOD[3]); if (o.flag) flags.push([Math.round(cx) + 1, ty - 8, o.flag, 6]); p.outline(mix(R[0], '#000000', 0.45)); return { p, bx: cx, by, flags, win };
  }
  function wall(w, h, stone, gate) { const p = new Pix(w + 2, h + 5), by = p.h - 2; for (let y = 3; y <= by; y++) for (let x = 1; x <= w; x++) { let v = 0.62 - ((y - 3) / h) * 0.25 + (hash(x >> 1, (y / 3) | 0, 4) - 0.5) * 0.24; if (y % 3 === 0 && hash(x >> 1, y, 7) < 0.4) v -= 0.24; p.set(x, y, dith(stone, v, x, y, 1.4)); }
    for (let x = 1; x < w; x += 4) p.rect(x, 1, 2, 2, stone[3]); p.rect(1, 3, w, 1, stone[3]); p.rect(1, 4, w, 1, stone[1]);
    if (gate) { const gx = Math.round(w / 2) + 1; p.ell(gx, by - gate * 0.55, gate * 0.5, gate * 0.45, stone[0]); p.rect(gx - gate / 2, by - gate * 0.55, gate + 1, gate, '#180e0c'); p.ell(gx, by - gate * 0.55, gate * 0.5 - 1, gate * 0.45 - 1, '#180e0c'); }
    p.outline(mix(stone[0], '#000000', 0.45)); return { p, bx: w / 2 + 1, by }; }
  function palisade(rnd, w, h, R, tip) { const p = new Pix(w + 4, h + 6), by = p.h - 2; for (let x = 1; x < w; x += 3) { const t = Math.round(h * (0.84 + rnd() * 0.2)); p.rect(x, by - t, 1, t + 1, R[3]); p.rect(x + 1, by - t, 1, t + 1, R[2]); p.rect(x + 2, by - t + 1, 1, t, R[0]); p.set(x, by - t - 1, tip || R[3]); if (tip) p.rect(x, by - t, 2, 1, tip); } p.rect(1, by - Math.round(h * 0.45), w, 1, R[1]); return { p, bx: w / 2, by }; }

  // ---- the stall's own things ----
  function wheel(p, cx, cy, r, R, hub) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy), l = (-dx - dy) / Math.max(1, d); if (d > r + 0.2) continue; if (d > r - 1) p.set(x, y, R[0]); else if (d > r - 3) p.set(x, y, l > 0.4 ? R[4] : l < -0.5 ? R[1] : R[3]); else if (d < r * 0.24) p.set(x, y, l > 0 ? hub[3] : hub[1]);
      else for (let k = 0; k < 8; k++) { const a = k * 0.7854 + 0.2; if (dx * Math.cos(a) + dy * Math.sin(a) > 0 && Math.abs(dx * Math.sin(a) - dy * Math.cos(a)) < 0.72) { p.set(x, y, R[2]); break; } } } }
  function crate(w, h, R = WOOD) { const p = new Pix(w + 2, h + 2); p.rect(1, 1, w, h, R[2]); for (let y = 1; y <= h; y++) for (let x = 1; x <= w; x++) if (hash(x >> 2, y, 3) < 0.3) p.set(x, y, R[3]); for (let y = 4; y < h; y += 4) p.rect(1, y, w, 1, R[1]); p.rect(1, 1, w, 2, R[4]); p.rect(1, 1, 2, h, R[3]); p.rect(w - 1, 1, 2, h, R[1]); p.rect(1, h - 1, w, 2, R[1]); p.line(3, h - 2, w - 2, 3, R[3]); p.line(3, h - 1, w - 1, 3, R[1]); for (const [a, b] of [[2, 2], [w - 1, 2], [2, h - 1], [w - 1, h - 1]]) p.set(a, b, IRON[3]); p.outline('#150b08'); return { p, bx: p.w / 2, by: h + 1 }; }
  function barrel(w, h, R = WOOD) { const p = new Pix(w + 4, h + 4), cx = p.w / 2, by = h + 1; for (let y = 1; y <= h; y++) { const k = (y - 1) / (h - 1) * 2 - 1, half = (w / 2) * (1 - k * k * 0.16); for (let x = Math.round(cx - half); x < Math.round(cx + half); x++) { const u = (x + 0.5 - cx) / half; let v = 0.86 - Math.abs(u + 0.4) * 0.72; if ((x - Math.round(cx)) % 3 === 0) v -= 0.16; const hoop = y === 3 || y === 4 || y === h - 3 || y === h - 2; p.set(x, y, hoop ? dith(IRON, v + 0.02, x, y) : dith(R, v, x, y, 1.4)); } } p.ell(cx - 0.5, 2, w * 0.36, 1.2, R[1]); p.outline('#150b08'); return { p, bx: cx, by }; }
  function sack(w, h, R, fill) { const p = new Pix(w + 4, h + 5), cx = p.w / 2, by = h + 3, nz = noise(w * 31 + h); p.ball(cx, by - h * 0.42, w / 2, h * 0.5, R, { y1: by, nz: [nz, 0.4, 0.3] }); p.rect(cx - w * 0.4, by - 1, w * 0.8, 2, R[1]); if (fill) { p.ell(cx, by - h * 0.86, w * 0.34, 2.2, fill[1]); for (let k = 0; k < 5; k++) p.ell(cx - w * 0.24 + k * w * 0.12, by - h * 0.9 - (k & 1), 1.5, 1.3, fill[k % 2 ? 2 : 3] || fill[2]); } else { p.rect(cx - 1.5, by - h * 0.98, 3, 3, R[3]); p.rect(cx - 2, by - h * 0.86, 4, 1, WOOD[1]); } p.outline('#150b08'); return { p, bx: cx, by }; }
  function urn(h, R) { const w = Math.round(h * 0.8), p = new Pix(w + 4, h + 4), cx = p.w / 2, by = h + 2; p.ball(cx, by - h * 0.42, w / 2, h * 0.42, R); p.rect(cx - w * 0.2, by - h * 0.95, w * 0.4, h * 0.2, R[2]); p.rect(cx - w * 0.3, by - h, w * 0.6, 2, R[4]); p.rect(cx - w * 0.26, by - 1, w * 0.52, 2, R[1]); for (let x = -3; x <= 3; x++) p.set(cx + x * w * 0.14, by - h * 0.44 + (x & 1), GOLD[3]); p.outline('#150b08'); return { p, bx: cx, by }; }
  function chest(w, h) { const p = new Pix(w + 4, h + 4), by = h + 2, R = WOOD; p.rect(2, by - h * 0.55, w, h * 0.55 + 1, R[2]); p.rect(2, by - h * 0.55, w, 1, R[1]); for (let y = 0; y < h * 0.45; y++) { const q = Math.round((1 - y / (h * 0.45)) ** 2 * 2); p.rect(2 + q, by - h + y, w - q * 2, 1, y < 2 ? R[4] : R[3]); }
    for (const x of [3, w * 0.5, w - 2]) { p.rect(2 + x - 1, by - h, 2, h + 1, GOLD[2]); p.rect(2 + x - 1, by - h, 1, h, GOLD[3]); } p.rect(2, by - h * 0.55, w, 1, GOLD[3]); p.rect(2 + w / 2 - 2, by - h * 0.55, 4, 4, GOLD[3]); p.set(2 + w / 2, by - h * 0.55 + 2, '#1a0e08'); p.outline('#150b08'); return { p, bx: p.w / 2, by }; }
  function signpost(h) { const p = new Pix(30, h + 4), by = h + 2; p.rect(13, 2, 3, h, WOOD[2]); p.rect(13, 2, 1, h, WOOD[4]); const arm = (y, d) => { const x0 = d > 0 ? 10 : 3, x1 = x0 + 16; for (let k = 0; k < 6; k++) { const n = k < 3 ? k : 5 - k; p.rect(d > 0 ? x0 : x0 - n + 1, y + k, 16 + n - 1, 1, k === 0 ? WOOD[4] : k === 5 ? WOOD[1] : WOOD[3]); } for (let x = x0 + 3; x < x1 - 2; x += 2) if (hash(x, y) < 0.7) p.set(x, y + 2 + ((x >> 1) & 1), WOOD[0]); }; arm(4, 1); arm(12, -1); p.outline('#150b08'); return { p, bx: 14.5, by }; }

  // Snik's mule, facing left, tied to a post. pose: ear 0/1, tail 0/1, nod 0/1; fancy: a purple caparison with gold tassels;
  // q: 0 head up .. 1 its muzzle in the grass (jaw 0/1: it chews); mood: 0 at ease, 1 uneasy (ears back, the white of its eye
  // showing), 2 frightened (ears flat, teeth bared, tail clamped, knees knocking: shk 0/1); look: 1 it glances back over its shoulder
  function mule(o = {}) {
    const p = new Pix(60, 56), md = o.mood || 0, q = o.q || 0, nd = md > 1 ? 0 : (o.nod ? 3 : 2) - (md ? 1 : 0), R = o.R || ramp('#231a1c', '#453637', '#6e5a55', '#978077', '#bfa99b'), PL = ramp('#4a3f3e', '#7d6f69', '#b5a79c', '#ddd2c6', '#f4ece2'), by = 53, F = o.fancy, D = mixR(R, '#0c0810', 0.38), sk = md > 1 && o.shk ? 1 : 0;
    const leg = (x, top, knee, RR, back, k = 0) => { p.vol([[x, top], [x + 5, top], [x + 4 + (back ? 1 : 0) + k, knee], [x + 3.6, by - 3], [x + 0.6, by - 3], [x + 0.6 + (back ? 1 : 0) + k, knee]], RR, 'h'); p.rect(x, by - 3, 4, 4, '#171013'); p.rect(x, by - 3, 1, 3, '#3a2e30'); p.set(x + 3, by - 4, RR[2]); };
    const kn = md > 1 ? (sk ? 1.6 : -1) : 0; leg(15, 36, 44, D, false, -kn); leg(38, 38, 45, D, true, kn); // the far legs
    if (md > 1) { p.line(48, 27, 50, 33, R[1], 2); p.vol([[48, 32], [51, 32], [48 + sk, 42], [44, 46], [44, 41]], ramp('#120c0e', '#241a1c', '#3a2c2c', '#54423e'), 'h'); } // (its tail clamped between its legs)
    else { const s = o.tail ? 2 : 0; p.line(48, 27, 52 + s, 31, R[1], 2); p.line(52 + s, 31, 53 + s * 1.5, 38, R[1], 2); p.vol([[51 + s, 36], [54 + s * 1.5, 36], [56 + s * 2, 45], [53 + s * 2, 47], [51 + s, 44]], ramp('#120c0e', '#241a1c', '#3a2c2c', '#54423e'), 'h'); }
    p.ball(32, 31, 17, 9.5, R); p.vol([[16, 24], [47, 24], [49, 30], [46, 38], [18, 38], [15, 31]], R, 'v', { lo: 0.1 }); // barrel
    for (let y = 35; y < 41; y++) for (let x = 20; x < 44; x++) if (p.get(x, y) && y > 34 + Math.abs(x - 32) * 0.12 + 1) p.set(x, y, dith(PL, 0.55 - (y - 35) * 0.12, x, y)); // the pale belly
    leg(21, 36, 43, R, false, kn); leg(44, 33, 44, R, true, -kn);
    // the neck, from the shoulder to where the head hangs: up, or stretched down to the grass
    const L2 = (a, b) => a.map((v, i) => [v[0] + (b[i][0] - v[0]) * q, v[1] + (b[i][1] - v[1]) * q]);
    p.vol(L2([[24, 23], [15, 13 + nd], [10, 17 + nd], [15, 32], [22, 35]], [[24, 23], [10, 27], [4, 33], [11, 39], [21, 37]]), R, 'h', { lo: 0.2 });
    for (let k = 0; k < 11; k++) { const u = k / 10, x = Math.round(14 + k + (4 + u * 19 - 14 - k) * q), y = Math.round(11 + nd + k * 1.05 + (29.5 - u * 6.5 - 11 - nd - k * 1.05) * q); p.rect(x, y, 2, 2 + (k & 1), '#1d1416'); p.set(x, y, '#46363a'); } // the bristly mane
    // the head, drawn as it is held up and turned about the poll as it goes down: brow, a long nose, a pale muzzle
    const an = -0.46 * q + (md > 1 ? 0.1 : 0), ca = Math.cos(an), sa = Math.sin(an), PX = 13, PY = 12 + nd, tx = -6 * q, ty = (33 - 14) * q, H1 = (x, y) => { const a = x - PX, b = y - PY; return [PX + tx + a * ca - b * sa, PY + ty + a * sa + b * ca]; }, HP = (l) => l.map(([x, y]) => H1(x, y)), at = (x, y, c) => { const v = H1(x, y); p.set(Math.round(v[0]), Math.round(v[1]), c); }, jw = o.jaw ? 1 : 0;
    p.vol(HP([[15, 11 + nd], [10, 9 + nd], [6, 14 + nd], [1, 23 + nd], [2, 27 + nd], [6, 28 + nd + jw], [11, 22 + nd], [16, 18 + nd]]), R, 'h', { hi: 1, lo: 0.25 }); p.vol(HP([[3, 20 + nd], [1, 24 + nd], [2, 27 + nd], [6, 28 + nd + jw], [8, 25 + nd], [7, 21 + nd]]), PL, 'v'); at(3, 24 + nd, '#1a1012'); at(2, 24 + nd, '#5a4a48');
    if (md > 1) { for (let i = 0; i < 4; i++) { at(2.6 + i, 26 + nd - i * 0.4, i % 2 ? '#fff8e8' : '#d8c8b0'); at(2.8 + i, 27 + nd - i * 0.4, i % 2 ? '#b8a68e' : '#f0e4d0'); } at(6.6, 25 + nd, '#2a1a1c'); } else for (let i = 0; i < 3; i++) at(3 + i, 27 + nd, '#6a5a56'); // (bared teeth, or a mouth)
    if (md > 1) { p.rect(...H1(7, 13 + nd).map(Math.round), 5, 4, '#f6f0e8'); const e = H1(o.look ? 10 : 8, 15 + nd); p.rect(Math.round(e[0]), Math.round(e[1]), 1, 2, '#140c10'); for (let i = 0; i < 5; i++) at(7 + i, 12 + nd - (i > 1 ? 1 : 0), R[0]); at(7, 17 + nd, R[0]); at(11, 17 + nd, R[1]); } // (its eye rolling, all white)
    else if (md) { p.rect(...H1(8, 13 + nd).map(Math.round), 4, 4, '#ece4da'); const e = H1(o.look ? 10 : 8, 14 + nd); p.rect(Math.round(e[0]), Math.round(e[1]), 2, 2, '#140c10'); at(8, 12 + nd, R[0]); at(9, 12 + nd, R[0]); at(10, 11 + nd, R[0]); at(11, 11 + nd, R[0]); }
    else if (q > 0.6) { at(8, 15 + nd, R[0]); at(9, 15 + nd, R[0]); at(10, 14 + nd, PL[3]); at(8, 14 + nd, PL[3]); at(9, 14 + nd, PL[3]); } // (half shut, content)
    else { p.rect(...H1(8, 14 + nd).map(Math.round), 3, 3, PL[3]); p.rect(...H1(8, 15 + nd).map(Math.round), 2, 2, '#140c10'); at(8, 15 + nd, '#ffffff'); for (let i = 0; i < 4; i++) at(8 + i, 13 + nd, R[0]); }
    const ear = (pts, RR) => { p.vol(HP(pts), RR, 'h', { lo: 0.3 }); }, e = o.ear ? 1 : 0;
    if (md > 1) { ear([[13, 11 + nd], [16, 10 + nd], [25, 8 + nd + e], [26, 10 + nd + e], [16, 14 + nd]], D); ear([[11, 10 + nd], [14, 9 + nd], [22, 10 + nd + e], [23, 12 + nd + e], [14, 14 + nd]], R); const a = H1(14, 11.5 + nd), b = H1(20, 11.5 + nd + e); p.line(a[0], a[1], b[0], b[1], '#c49a90'); } // laid flat along the neck
    else if (md) { ear([[13, 11 + nd], [16, 10 + nd], [23 + e, 3 + nd + e * 2], [21 + e, 2 + nd + e * 2], [14, 5 + nd]], D); ear([[10, 10 + nd], [13.5, 10 + nd], [18 - e * 3, 1 + nd + e], [16 - e * 3, 0 + nd + e], [9.6, 5 + nd]], R); const a = H1(11.5, 8 + nd), b = H1(15.5 - e * 3, 3 + nd); p.line(a[0], a[1], b[0], b[1], '#c49a90'); } // turned back, listening
    else { ear([[13, 11 + nd], [16, 10 + nd], [21 + e * 2, 1 + nd + e * 3], [19 + e * 2, 0 + nd + e * 3], [14, 5 + nd]], D); ear([[10, 10 + nd], [13.5, 10 + nd], [13 - e, 0 + nd + e], [11 - e, -1 + nd + e], [8.6 - e, 5 + nd]], R); const a = H1(11, 8 + nd), b = H1(11 - e, 3 + nd); p.line(a[0], a[1], b[0], b[1], '#c49a90'); }
    // halter, blanket and packs
    const cloth = F ? ramp('#24103c', '#43206a', '#6a3a9c', '#9a68cc') : ramp('#3e1512', '#73271f', '#a8402e', '#d06a48');
    { const a = H1(5, 18 + nd), b = H1(11, 21 + nd), c = H1(15, 12 + nd); p.line(a[0], a[1], b[0], b[1], F ? GOLD[3] : WOOD[2]); p.line(b[0], b[1], c[0], c[1], F ? GOLD[2] : WOOD[1]); }
    if (F) { p.vol([[17, 22], [48, 23], [50, 42], [45, 44], [18, 43]], cloth, 'v', { lo: 0.25 }); for (let x = 18; x < 50; x++) { const y = 42 + (x % 4 < 2 ? 0 : 1); p.set(x, y, GOLD[3]); p.set(x, y + 1, GOLD[2]); if (x % 4 === 0) { p.rect(x, y + 2, 1, 2, GOLD[2]); } } for (let k = 0; k < 6; k++) { const x = 22 + k * 5, y = 35 + (k & 1) * 2; p.set(x, y - 1, GOLD[3]); p.set(x - 1, y, GOLD[3]); p.set(x + 1, y, GOLD[3]); p.set(x, y + 1, GOLD[2]); } p.poly(HP([[8, 9 + nd], [11, 8 + nd], [10, 12 + nd]]), GOLD[3]); at(9, 10 + nd, '#ff5a7a'); }
    else { p.vol([[23, 22], [42, 22], [43, 35], [22, 35]], cloth, 'v', { lo: 0.25 }); p.rect(22, 33, 21, 1, GOLD[3]); for (let x = 22; x < 43; x += 2) p.set(x, 35, GOLD[2]); }
    const PK = ramp('#2c1a10', '#54361e', '#80562f', '#ab7c48', '#d0a56a'); p.vol([[25, 25], [36, 25], [37, 34], [24, 34]], PK, 'v'); p.rect(25, 28, 12, 1, PK[0]); p.rect(28, 27, 2, 4, GOLD[3]); p.rect(33, 27, 2, 4, GOLD[3]); // the saddlebag
    const RL = F ? ramp('#5a3a10', '#a87a24', '#e0b448', '#fff0b0') : ramp('#2c3a42', '#48626a', '#6f9098', '#a4c2c4'); p.ball(30, 19.5, 9.5, 3.8, RL); p.rect(25, 16, 1, 7, WOOD[1]); p.rect(34, 16, 1, 7, WOOD[1]); p.ball(38.5, 18.5, 3, 3.6, IRON); p.rect(38, 14, 2, 1, IRON[3]); // a bedroll and a dented pot on top
    p.outline('#150d10'); return { p, bx: 30, by, rope: H1(8, 23 + nd) };
  }

  // ================= the lands: palettes (dark to light; skies from the top down to the horizon) =================
  const LANDS = [
    { sky: ['#4a86c0', '#649ccf', '#83b4dc', '#a6cce6', '#cbe2ec', '#efeeda'], cloud: ['#8ea9c6', '#b6cadd', '#dce7ee', '#fbfcfa'], sun: '#fff8dc', far: ['#5d7898', '#7690ac', '#92a9c0', '#adc0d1'], snow: ['#a9bfd6', '#c9d9e6', '#e9f0f4', '#ffffff'], haze: '#b4cfdd',
      hillF: ['#4f7f6c', '#649579', '#7daa86', '#9abf94'], hillN: ['#2f5f35', '#44783d', '#5c9146', '#79a852', '#98bf62'], gnd: ['#2f5a2a', '#3f7232', '#538a3a', '#6ba246', '#88b857'], road: ['#69492a', '#866237', '#a47c4a', '#bf9863', '#d5b47e'],
      leaf: ['#1d3c20', '#2a5427', '#3c6f2f', '#558e3a', '#76ac4a', '#a0c862'], water: ['#24566e', '#357a92', '#54a0b4', '#86c6d0', '#d2f0ee'], kind: 'open', flowers: ['#e8504a', '#f4e066', '#ffffff', '#b07ae0'] },
    { sky: ['#6c8fb8', '#89a9cb', '#a9c2da', '#c7d7e5', '#e2e3e6', '#f7dccb'], cloud: ['#98aec6', '#bccbdb', '#dde5ec', '#fdfdfd'], sun: '#fffdf2', far: ['#56708e', '#7089a6', '#8da4bd', '#adc0d3'], snow: ['#93add0', '#b9cde2', '#e0eaf3', '#ffffff'], haze: '#c6d5e3',
      hillF: ['#8fa9c4', '#a8bfd4', '#c1d3e2', '#d9e5ee'], hillN: ['#7f9cba', '#9cb6ce', '#bbcfdf', '#d8e5ee', '#f1f6f9'], gnd: ['#86a2bf', '#a5bdd3', '#c4d6e4', '#dfe9f1', '#f8fbfd'], road: ['#66758a', '#8190a2', '#9dabba', '#b9c5d0', '#d3dce3'],
      leaf: ['#122c38', '#1d444a', '#2c5c57', '#437768', '#68987f'], water: ['#3a6b92', '#5a8fb4', '#86b4d0', '#b4d6e6', '#ecf8fc'], kind: 'open', flowers: null },
    { sky: ['#3a1a24', '#5e2529', '#8c3a2c', '#bc5a33', '#de8644', '#f5bd6a'], cloud: ['#2a1a20', '#4a2a2e', '#74403a', '#b4664a'], sun: '#ffe0a0', far: ['#3c2428', '#553434', '#70463e', '#90604e'], snow: null, haze: '#b9674a',
      hillF: ['#4c2f2e', '#633d37', '#7c4e41', '#98654f'], hillN: ['#2c1e1d', '#3f2c28', '#544036', '#6c5546', '#877058'], gnd: ['#2b2220', '#3e322d', '#53443a', '#6b594a', '#87735d'], road: ['#241a18', '#382a26', '#4d3c34', '#655146', '#7f695a'],
      leaf: ['#1a1110', '#2e1f1a', '#4a342a', '#6b4e3c'], water: ['#8a1c08', '#d23c14', '#ff7418', '#ffae34', '#ffee9a'], kind: 'open', hot: 1, flowers: null },
    { sky: ['#0e1222', '#161c30', '#202a46', '#2f3e64', '#465a88', '#6c86b0'], far: ['#1c2338', '#28324c', '#374464', '#4a5a80'], haze: '#43567e', hillF: ['#232b42', '#303a56', '#3f4c6c', '#526286'], hillN: ['#1d2132', '#2a3044', '#3a4158', '#4d566e', '#667088'],
      gnd: ['#1f2230', '#2d3140', '#3e4354', '#525869', '#6a7182'], road: ['#2a2628', '#3e383a', '#544c4c', '#6c625e', '#867a72'], leaf: ['#1a3560', '#27568e', '#3b7ec0', '#62acE6', '#a2daff'], leaf2: ['#3c1a52', '#66307e', '#9450aa', '#c480d4'], stem: ['#45455f', '#71718e', '#a2a2b8', '#d2d2de'],
      water: ['#142c4a', '#1d466c', '#2d6892', '#52a0c6', '#a8ecf8'], gem: ['#38286a', '#5842a0', '#866cd2', '#b69cf2', '#f0e8ff'], glow: '120,200,255', kind: 'cave', flowers: null },
    { sky: ['#14304a', '#1d4866', '#2d668a', '#4a8aae', '#7ab4d0', '#c2e6f0'], far: ['#2c5a7e', '#417696', '#5c94b0', '#80b2c8'], haze: '#7fb4cc', hillF: ['#4a80a0', '#649ab6', '#84b4ca', '#a8cedd'], hillN: ['#3e6e92', '#5a8cac', '#7daac4', '#a4c8da', '#cde4ee'],
      gnd: ['#5784a4', '#76a1bd', '#9bc0d4', '#c0dae6', '#e8f5f9'], road: ['#4a6078', '#62798f', '#7e94a6', '#9cb0be', '#bccbd4'], leaf: ['#22587c', '#3c82a6', '#68b0cc', '#a4dcec', '#f0ffff'], leaf2: ['#4a4a94', '#7272c0', '#a4a4e2', '#e0e0ff'], stem: ['#5a7a94', '#86a6bc', '#b4d0de', '#e2f2f6'],
      water: ['#1d5a80', '#3484a8', '#5eb0ca', '#9adce8', '#f0ffff'], gem: ['#22587c', '#3c82a6', '#68b0cc', '#a4dcec', '#f4ffff'], glow: '170,235,255', kind: 'cave', ice: 1, flowers: null },
    { sky: ['#160908', '#2a100c', '#48190f', '#742812', '#ac4618', '#e88634'], far: ['#281210', '#3c1b15', '#54281d', '#703a28'], haze: '#7a3418', hillF: ['#301714', '#44221b', '#5a3024', '#744232'], hillN: ['#1a0f0f', '#2a1a19', '#3e2925', '#553a33', '#6e4e43'],
      gnd: ['#1c1312', '#2c1f1d', '#402e2a', '#564039', '#70564b'], road: ['#120c0c', '#221817', '#352725', '#4a3834', '#624c45'], leaf: ['#140c0c', '#261817', '#3c2925', '#563d35'], water: ['#8a1c08', '#d83c10', '#ff7c1c', '#ffb83c', '#fff2a8'], gem: ['#5a1408', '#a02c0c', '#e8621a', '#ffa83c', '#fff0b0'], glow: '255,130,40', kind: 'cave', hot: 1, flowers: null },
    { sky: ['#260609', '#480d0c', '#761a10', '#a83418', '#d45e26', '#f4a044'], cloud: ['#1c080c', '#3a1012', '#641e18', '#a03a20'], sun: '#ffd27a', far: ['#341010', '#4c1a16', '#68281e', '#8a3c2a'], snow: null, haze: '#a8452a',
      hillF: ['#431713', '#5a231b', '#743226', '#904634'], hillN: ['#280d0c', '#3d1814', '#56251d', '#713629', '#8f4b38'], gnd: ['#331210', '#4a1e18', '#652c22', '#823e2e', '#a1553e'], road: ['#1e0c0b', '#341713', '#4c241d', '#67352a', '#844a3a'],
      leaf: ['#150808', '#2a1210', '#431f1a', '#613228'], water: ['#8a1408', '#d2340e', '#ff6a18', '#ffa834', '#ffee9a'], kind: 'open', hot: 1, hell: 1, flowers: null },
    { sky: ['#170d24', '#261637', '#3a244c', '#523663', '#6d4f76', '#93808e'], cloud: ['#20142e', '#362446', '#523b60', '#755c80'], sun: '#cfffdc', far: ['#261a34', '#362748', '#4a385e', '#624e74'], snow: null, haze: '#5f4b70',
      hillF: ['#2e2040', '#403054', '#544268', '#6c5a7e'], hillN: ['#1e1428', '#2d2039', '#3f304c', '#544362', '#6c5a78'], gnd: ['#21182b', '#302440', '#423352', '#584868', '#706080'], road: ['#1c1420', '#302532', '#463947', '#5d4f5c', '#776874'],
      leaf: ['#110a16', '#20142a', '#352442', '#50395e'], moss: ['#3c6a4c', '#6cae76'], water: ['#123020', '#1c4c32', '#2e7450', '#54a878', '#a8f0bc'], kind: 'open', styx: 1, hell: 1, flowers: null },
    { sky: ['#120304', '#2a0708', '#500d0a', '#841f0e', '#bc4214', '#f28230'], cloud: ['#0f0506', '#260b0b', '#4a1510', '#862c16'], sun: null, far: ['#210a0a', '#331210', '#4a1e18', '#662e22'], snow: null, haze: '#7a2a18',
      hillF: ['#2a0e0d', '#3c1814', '#52241c', '#6c3426'], hillN: ['#170808', '#28100f', '#3c1c18', '#542b23', '#6e3e32'], gnd: ['#210f0e', '#331b18', '#482a24', '#603c33', '#7c5244'], road: ['#120808', '#251413', '#3a2320', '#52352f', '#6c4a41'],
      leaf: ['#0e0606', '#1e0e0d', '#341b18', '#502e27'], water: ['#8a1408', '#d2340e', '#ff6a18', '#ffa834', '#ffee9a'], kind: 'open', hot: 1, hell: 1, citadel: 1, flowers: null },
  ];
  // the elite stall comes out at dusk: its skies, stage by stage
  const DUSK = [
    ['#1b143c', '#352260', '#5f337a', '#99507e', '#d67a68', '#ffc46e'], ['#111a3c', '#1f3060', '#3d4a84', '#70649e', '#ac88a8', '#ecbca0'], ['#1c0c2a', '#3c163e', '#6e2448', '#aa3e48', '#e07440', '#ffc464'],
    ['#150d28', '#241742', '#3b2662', '#5a3a88', '#8456b0', '#c490e0'], ['#181a3c', '#2a2c60', '#484e8c', '#707cb4', '#a4aed6', '#e2def6'], ['#170716', '#300f24', '#58182e', '#8e2e2c', '#cc5e2a', '#faa644'],
    ['#1a071a', '#390c2a', '#681836', '#a02e38', '#dc5e36', '#ffb04e'], ['#120a24', '#22133e', '#3e2459', '#623e7a', '#8e6494', '#cda6b8'], ['#140412', '#2e0a24', '#581434', '#902836', '#d05632', '#ffa848'],
  ];
  // dusk falls on a painted land: every tone moves toward a violet-to-gold scale, the darks most
  function dusk(d, hot, keep, dim = 4.6) { const S = hot ? ramp('#120616', '#341232', '#6a2448', '#a84a50', '#e08c58', '#ffe0a0') : ramp('#120a26', '#281a50', '#48307c', '#7a4f9a', '#c07e9e', '#ffdcb0'), K = new Int32Array(8192), V = new Int32Array(8192);
    for (let j = 0; j < d.length; j++) { const v = d[j]; if (!v) continue; const h = (v ^ (v >>> 7) ^ (v >>> 13)) & 8191; if (K[h] !== v) { let q = v; if (!keep.has(v)) { const r = v & 255, g = (v >> 8) & 255, b = (v >> 16) & 255, l = (r * 0.32 + g * 0.55 + b * 0.13) / 255 * dim, i = Math.min(4, l | 0); q = mix(v, mix(S[i], S[i + 1], l - i), 0.78); } K[h] = v; V[h] = q; } d[j] = V[h]; } }
  const LIT = C('#ffd479'), LITC = C('#fdd47a'); // a lit window (kept out of the dusk), and one that flickers

  function cloudSpr(rnd, w, h, R) {
    const p = new Pix(w, h), B = [], n = Math.max(4, Math.round(w / 9)), nz = noise((rnd() * 1e6) | 0), base = h - 2; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, e = Math.sin(u * Math.PI), r = h * (0.2 + 0.3 * e * (0.7 + rnd() * 0.5)); B.push([w * (0.08 + u * 0.84), base - r * 0.55 - e * h * 0.16 * rnd(), r]); }
    for (let y = 0; y < base; y++) for (let x = 0; x < w; x++) { let bz = -1, b = null; for (const q of B) { const dx = (x - q[0]) * 0.86, dy = y - q[1], z = q[2] * q[2] - dx * dx - dy * dy; if (z > bz) { bz = z; b = q; } } if (bz <= 0 || !b) continue; if (y > base - 2 - nz(x * 0.2, 5) * 2) continue;
      const u = (x - b[0]) / b[2], v = (y - b[1]) / b[2]; let s = 0.62 - u * 0.2 - v * 0.42 - (y / h) * 0.34 + 0.12 + (nz(x * 0.22, y * 0.22) - 0.5) * 0.28; p.d[y * w + x] = dith(R, s, x, y, 1.8); }
    return p;
  }
  // one mountain: a wandering ridge splits its lit side from its shaded one, creases run down both, snow lies on top, haze climbs its foot
  function peak(P, ax, ay, by, wl, wr, K, rnd, nz) {
    ax = Math.round(ax); ay = Math.round(ay); const H = Math.round(by) - ay, sd = rnd() * 60, RK = K.rk, SN = K.sn, hs = K.hs, sl = (K.snow || 0) * H, W = P.w;
    for (let y = 0; y <= H; y++) { const k = y / H, e = Math.min(1, k * 5), jl = (nz(sd, y * 0.17) - 0.5) * 7 * e, jr = (nz(sd + 9, y * 0.17) - 0.5) * 7 * e, xl = Math.max(0, Math.round(ax - wl * (k * 0.8 + 0.2 * k * k) + jl)), xr = Math.min(W - 1, Math.round(ax + wr * (k * 0.8 + 0.2 * k * k) + jr)), rg = ax + (nz(sd + 20, y * 0.1) - 0.5) * wr * 0.62 * e * k + wr * 0.1 * k, Y = ay + y; if (Y < 0 || Y >= P.h) continue;
      const hv = k * k * K.haze * 3.99; for (let x = xl; x <= xr; x++) { const left = x < rg, f = nz((left ? x + y * 0.6 : x - y * 0.6) * 0.12 + sd, y * 0.06 + sd); let v = (left ? 0.74 : 0.24) + (f - 0.5) * 0.7; if (left && rg - x < 2) v += 0.16;
        const hz = Math.min(3, (hv + bay(x, Y)) | 0), snowy = sl && y < sl * (0.62 + 0.76 * nz(x * 0.24 + sd, 3.3)) && !(f < 0.34 && y > sl * 0.42); P.d[Y * W + x] = snowy ? dith(SN[hz], left ? 0.86 + (f - 0.5) * 0.5 : 0.2 + (f - 0.5) * 0.6, x, Y) : dith(RK[hz], v, x, Y); } } }
  const hazed = (R, col) => (R ? [0, 0.26, 0.5, 0.74].map((t) => mixR(R, col, t)) : null);
  // a rolling hill under a profile; o.fields: patchwork fields laid over it
  function hill(P, prof, bot, R, nz, o = {}) { const W = P.w, T = new Float32Array(W + 5); for (let x = 0; x < W + 5; x++) T[x] = prof(x - 2);
    let y0 = bot; for (let x = 0; x < W; x++) y0 = Math.min(y0, Math.round(T[x + 2])); const N1 = new Float32Array(W), N2 = new Float32Array(W); for (let y = Math.max(0, y0); y < Math.min(P.h, bot); y++) { rowOf(nz, 0.07, y * 0.16, W, 4, N1); rowOf(nz, 0.4, y * 0.6, W, 1, N2); for (let x = 0; x < W; x++) { const top = Math.round(T[x + 2]); if (y < top) continue; const sl = T[x + 4] - T[x]; let v = 0.5 - Math.max(-0.3, Math.min(0.3, sl * 0.1)) - (y - top) * 0.004 + (N1[x] - 0.5) * 0.34 + (N2[x] - 0.5) * 0.24; if (y - top < 1) v += 0.2; let RR = R;
        if (o.fields && y - top > 2) { const u = x + (y - top) * 1.4, cx = Math.floor(u / 25), cy = Math.floor((y - top + nz(x * 0.03, 8) * 6) / 9), q = hash(cx, cy, 11), eu = u - cx * 25, ev = (y - top + nz(x * 0.03, 8) * 6) - cy * 9; if (eu < 1.2 || ev < 1) v = 0.12 + nz(x * 0.5, y) * 0.2; else if (q < 0.26) { RR = o.fields[0]; v = 0.55 + ((x + y) % 3 === 0 ? -0.2 : 0.1); } else if (q < 0.42) { RR = o.fields[1]; v = 0.5 + ((y & 1) ? -0.2 : 0.14); } }
        P.d[y * W + x] = dith(RR, v, x, y); } } }
  // a tooth of rock (dir 1: hanging, -1: standing)
  function fang(P, x, y, len, w, R, dir, nz, glow) { const sd = x * 0.37 + y; for (let k = 0; k < len; k++) { const u = k / len, half = Math.max(0.5, (w / 2) * Math.pow(1 - u, 1.15) * (0.9 + 0.22 * nz(sd, k * 0.24))), cx = x + (nz(sd + 4, k * 0.09) - 0.5) * w * 0.3, yy = Math.round(y + k * dir); for (let q = Math.round(cx - half); q <= Math.round(cx + half); q++) { const e = (q - cx) / (half + 0.5); let v = 0.62 - e * 0.46 + (nz(q * 0.34, yy * 0.2) - 0.5) * 0.4; if (glow) v += u * 0.2; P.set(q, yy, dith(R, v, q, yy)); } } }

  const spline = (K, y) => { let i = 0; while (i < K.length - 2 && y > K[i + 1][0]) i++; const a = K[i], b = K[i + 1]; let u = clamp((y - a[0]) / (b[0] - a[0])); const s = u * u * (3 - 2 * u); return [a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * u]; };

  // ================= a land put together: a generator, so the work can be spread over a few frames =================
  function* paint(g, bi, el) {
    const D = LANDS[bi], rnd = G.Art.rng(4241 + bi * 977 + (el ? 31 : 0)), nz = noise(bi * 131 + 7), nz2 = noise(bi * 57 + 91), { W, H, X0, X1, HY, VB, FX, GX, sb, y1 } = g, cave = D.kind === 'cave', R = {}; for (const k of ['far', 'snow', 'hillF', 'hillN', 'gnd', 'road', 'leaf', 'leaf2', 'stem', 'gem', 'water', 'moss']) R[k] = D[k] ? ramp(D[k]) : null;
    const skyR = ramp(el ? DUSK[bi] : D.sky), haze = C(D.haze), S = { W, H, el, bi, clouds: [], win: [], smoke: [], flags: [], glow: [], shim: [], tufts: [], stars: [], parts: null, twk: [], X0, X1, HY, VB }, big = VB - sb, sc = Math.min(1.35, Math.max(0.8, big / 108));
    // ---- the sky (or the cavern's far dark), with the sun or the moon ----
    const sky = new Pix(W, H), SX = el ? GX[2] + (g.cols > 3 ? 12 : 0) : GX[0] + 1, SY = y1 + (el ? 16 : 20) + Math.round((HY - y1) * 0.06), sunC = el && !D.styx ? C('#fff0d0') : D.sun ? C(D.sun) : null, hasSun = !cave && sunC;
    { const SH = Math.min(H, HY + 4), N1 = new Float32Array(W), N2 = new Float32Array(W), hot = D.citadel || D.hot, d = sky.d; sky.rect(0, SH, W, H - SH, skyR[2]);
      for (let y = 0; y < SH; y++) { if (y === (SH >> 1)) yield; const o = y * W;
        if (cave) { rowOf(nz, 0.035, y * 0.05, W, 6, N1); rowOf(nz, 0.12, y * 0.14, W, 3, N2); const dy = (y - (HY - 12)) / (HY * 0.74), kx = 1 / (W * 0.44), s0 = FX + 56 - (HY - y) * 0.34; for (let x = 0; x < W; x++) { const dx = (x - FX) * kx; let v = 0.98 - Math.sqrt(dx * dx + dy * dy) * 0.86 + (N1[x] - 0.5) * 0.3 + (N2[x] - 0.5) * 0.1; if (!D.hot) { const sh = Math.abs(x - s0); if (sh < 15) v += 0.1 * (1 - sh / 15); } d[o + x] = dith(skyR, v, x, y, 3.2); } }
        else { rowOf(nz, 0.012, y * 0.11, W, 12, N1); const v0 = Math.pow(clamp(y / (HY - 2)), 1.12), sr = el ? 44 : 62, sy = (y - SY) * 1.08, hy = (y - HY + 20) * 1.3; for (let x = 0; x < W; x++) { let v = v0 + (N1[x] - 0.5) * 0.09; if (hasSun && x > SX - sr && x < SX + sr && sy > -sr && sy < sr) { const q = Math.sqrt((x - SX) * (x - SX) + sy * sy); if (q < sr) v += (el ? 0.16 : 0.24) * (1 - q / sr); } if (hot && hy > -110) { const q = Math.sqrt((x - FX) * (x - FX) + hy * hy); if (q < 110) v += 0.12 * (1 - q / 110); } d[o + x] = dith(skyR, v, x, y, 3.2); } } } }
    yield;
    if (!cave) { // stars at dusk, high thin cloud, the sun or the moon
      if (el || D.styx) for (let i = 0; i < 90; i++) { const x = (rnd() * W) | 0, y = 24 + ((rnd() ** 1.5 * (HY - 60)) | 0), c = mix(sky.get(x, y), '#fff6e0', 0.45 + rnd() * 0.5); sky.set(x, y, c); if (i % 11 === 0) { S.stars.push([x, y]); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) sky.set(x + a, y + b, mix(sky.get(x + a, y + b), '#fff6e0', 0.28)); } }
      if (bi === 1 && el) { const A1 = ramp('#1d4a5a', '#2f8a7e', '#6ad8a4', '#c8ffd8'); for (let b = 0; b < 3; b++) for (let x = 0; x < W; x++) { const y0 = y1 + 40 - b * 13 + Math.sin(x * 0.021 + b * 1.9) * 13 + Math.sin(x * 0.05 + b) * 5, tall = 22 + nz(x * 0.09, b * 7) * 26, st = 0.45 + nz(x * 0.33, b * 9 + 3) * 0.55; for (let k = 0; k < tall; k++) { const u = k / tall, a = (1 - u) * st * (u < 0.06 ? 0.6 : 1); if (a * 0.95 > bay(x, k + b)) { const y = Math.round(y0 - k), c = u > 0.55 ? C('#7a5ac0') : A1[Math.min(3, ((1 - u) * 3.4) | 0)]; if (y > 0) sky.set(x, y, mix(sky.get(x, y), c, 0.5)); } } } }
      if (hasSun) { const r = el ? 8 : 9; for (let y = -r - 3; y <= r + 3; y++) for (let x = -r - 3; x <= r + 3; x++) { const d = Math.hypot(x, y); if (d > r + 0.4) { if (d < r + 3 && bay(x + 40, y + 40) < 0.5) sky.set(SX + x, SY + y, mix(sky.get(SX + x, SY + y), sunC, 0.5)); continue; } let c = sunC; if (el || D.styx) { const cr = Math.hypot(x - 4, y - 2.5) < r - 0.5 && el; if (cr) { c = mix(sky.get(SX + x, SY + y), sunC, 0.1); } else { const m = nz(x * 0.4 + 30, y * 0.4 + 30); c = m < 0.4 ? mix(sunC, skyR[3], 0.32) : m < 0.55 ? mix(sunC, skyR[3], 0.14) : sunC; } } else if (x + y > r * 0.7) c = mix(sunC, skyR[5], 0.45); sky.set(SX + x, SY + y, c); } }
      const CR = el ? mixR(ramp(skyR[2], skyR[3], skyR[4], skyR[5]), skyR[1], 0.12) : ramp(D.cloud); const n = 4; for (let i = 0; i < n; i++) { const w = Math.round((44 + rnd() * 56) * (i < 2 ? 1.2 : 0.85)), h = Math.round(w * (0.27 + rnd() * 0.08)), p = cloudSpr(rnd, w, h, i > 3 ? mixR(CR, skyR[3], 0.4) : CR); S.clouds.push({ c: p.canvas(), w, x: (i / n) * (W + 160) + rnd() * 40, y: Math.round(y1 - 6 + (HY - y1) * (0.02 + (i % 3) * 0.17 + rnd() * 0.08)), v: 1.1 + (i % 3) * 0.7 }); }
      if (D.hot && !el) for (const c of S.clouds) c.v *= 1.6;
    }
    S.sky = sky.canvas(); yield;

    // ---- the land ----
    const P = new Pix(W, H); S.P = P; const FL = [], fl = (n, h2, x2, y2) => FL.push([n, h2, x2, y2]);
    const place = (s, x, y, flip) => { const ox = Math.round(x - (flip ? s.p.w - s.bx : s.bx)), oy = Math.round(y - s.by); P.blit(s.p, ox, oy, flip); const fx = (q, w) => ox + (flip ? s.p.w - q - w : q); for (const q of s.win || []) { const c = rnd() < 0.3 ? LITC : LIT; P.rect(fx(q[0], q[2]), oy + q[1], q[2], q[3], c); if (c === LITC) S.win.push([fx(q[0], q[2]), oy + q[1], q[2], q[3]]); }
      for (const q of s.smoke || []) S.smoke.push([fx(q[0], 1), oy + q[1]]); for (const q of s.flags || []) { const px = fx(q[0], 1) + (flip ? 1 : -1); S.flags.push([fx(q[0], 1) + (flip ? 1 : 0), oy + q[1], q[2], q[3], px, P.get(px, oy + q[1] + 1)]); } for (const q of s.glow || []) S.glow.push([fx(q[0], 1), oy + q[1], q[2]]); };
    const HZ = { rk: hazed(R.far, haze), sn: hazed(R.snow, haze), snow: R.snow ? 0.44 : 0, haze: 0.8 };
    if (!cave) { // the far range: its high peaks stand where the cards leave gaps
      const near = Math.max(0, (HY - y1 - 100) * 0.35), top = y1 + 18 + near, pk = [[X0 + 6, top + 26, 62, 58], [GX[2] + 26, top + 22, 60, 66], [X1 + 16, top + 30, 70, 50], [GX[0] - 4, top + 34, 46, 52], [(GX[1] + GX[2]) / 2, top + 40, 44, 50]];
      if (D.citadel) for (const q of pk) q[1] += 34; for (const [x, y, a, b] of pk) { peak(P, x, y + rnd() * 6, HY + 4, a * sc, b * sc, Object.assign({}, HZ, { haze: 0.95 }), rnd, nz); yield; }
      if (bi === 2 || bi === 6) { // the fire mountain
        const vx = GX[1] + 2, vy = top + 4; peak(P, vx, vy - 6, HY + 4, 92 * sc, 96 * sc, Object.assign({}, HZ, { snow: 0, haze: 0.7 }), rnd, nz); for (let y = -8; y < 5; y++) for (let x = -11; x < 12; x++) { const k = (y + 8) / 12; if (Math.abs(x) < 4 + k * 7 && y < 1 - Math.abs(x) * 0.2 + nz(x * 0.4, 2) * 2) P.set(vx + x, vy + y, 0); } for (let x = -7; x <= 7; x++) { P.set(vx + x, vy + 1 - (Math.abs(x) > 5 ? 1 : 0), R.water[3]); P.set(vx + x, vy + 2, R.water[Math.abs(x) < 5 ? 2 : 1]); }
        const run = (x, y, n, a, w) => { for (let k = 0; k < n; k++) { x += (nz(k * 0.16 + a * 9, 4) - 0.5) * 2.2 + a; const yy = y + k, q = 1 - k / n; for (let j = -w; j <= w; j++) P.set(x + j, yy, Math.abs(j) === w && w ? R.water[0] : q > 0.6 ? R.water[3] : q > 0.25 ? R.water[2] : R.water[1]); if (k % 5 === 0) S.shim.push([Math.round(x), Math.round(yy), 1, 3, rnd() * 6]); if (n > 26 && k === (n * 0.45 | 0)) run(x, yy, n * 0.45 | 0, a > 0 ? -0.5 : 0.6, 0); } }; run(vx - 3, vy + 2, 54 * sc, -0.36, 1); run(vx + 4, vy + 2, 40 * sc, 0.42, 1); run(vx + 1, vy + 2, 26 * sc, 0.05, 0); S.glow.push([vx, vy, 34, D.glow || '255,120,40']); S.plume = [vx, vy - 1];
      }
      hill(P, (x) => HY - 13 * sc - Math.sin(x * 0.021 + bi) * 7 * sc - Math.sin(x * 0.053 + bi * 2) * 3.5 - nz(x * 0.06, 1) * 5, HY + 6, mixR(R.hillF, haze, 0.26), nz); yield;
      if (bi < 2) { const TL = []; for (let i = 0; i < 6; i++) TL.push(bi === 0 ? oak(rnd, 3.4 + (i % 3) * 0.8, mixR(R.leaf, haze, 0.4), mixR(WOOD, haze, 0.4)) : pine(rnd, 9 + (i % 3) * 2, mixR(R.leaf, haze, 0.42), mixR(WOOD, haze, 0.4), R.snow)); for (let x = -4; x < W + 6; x += 5 + rnd() * 5) if (nz(x * 0.05, 40) > 0.58) place(TL[(rnd() * 6) | 0], x, HY - 7 * sc - Math.sin(x * 0.03 + 1) * 4 + rnd() * 3); }
    } else { // a cavern: far pillars in the haze, then nearer ones, teeth above and below
      for (let layer = 0; layer < 3; layer++) { const t = [0.62, 0.34, 0.08][layer], RR = mixR(R.far, skyR[4], t), n = [7, 5, 3][layer]; for (let i = 0; i < n; i++) { const x = (i + 0.2 + rnd() * 0.7) * W / n; if (Math.abs(x - FX) < 52 - layer * 4) continue; const w = (13 + rnd() * 14) * (1 + layer * 0.3), dn = (HY - 14) * (0.42 + rnd() * 0.4), up = (HY - 14) * (0.16 + rnd() * 0.34); fang(P, x, -2, dn + 12, w, RR, 1, nz); fang(P, x + rnd() * 6, HY + 5, up, w * 1.1, RR, -1, nz); if (rnd() < 0.42) { P.vol([[x - w * 0.26, 0], [x + w * 0.24, 0], [x + w * 0.16, HY * 0.5], [x + w * 0.4, HY + 5], [x - w * 0.42, HY + 5], [x - w * 0.18, HY * 0.5]], RR, 'h', { lo: 0.1 }); } } if (layer === 1) yield; }
      hill(P, (x) => HY - 9 * sc - Math.abs(Math.sin(x * 0.034 + bi)) * 9 * sc - nz(x * 0.1, 1) * 7, HY + 6, mixR(R.hillF, haze, 0.2), nz); for (let x = 0; x < W; x += 20 + rnd() * 26) { fang(P, x, 20, 16 + rnd() * 30, 7 + rnd() * 6, R.hillN, 1, nz); } yield;
    }
    // the near rise behind the town
    const rise = (x) => HY + 1 - 5 * sc * Math.exp(-(((x - FX) / 66) ** 2)) - nz(x * 0.045, 6) * 9 * sc - (x < FX - 60 ? 4 : 0);
    hill(P, rise, HY + 8, bi === 0 ? mixR(R.hillN, haze, 0.12) : R.hillN, nz2, bi === 0 ? { fields: [ramp('#9c8a3e', '#c2ae54', '#dcca74'), ramp('#6e5a34', '#8c7444', '#a48c58')] } : {});
    // ---- the ground, in perspective ----
    { const y0 = HY + 5, sp = Math.max(1, H - y0), T = new Float32Array(W), N1 = new Float32Array(W), N2 = new Float32Array(W), N3 = new Float32Array(W); for (let x = 0; x < W; x++) T[x] = Math.round(y0 - nz(x * 0.06, 12) * 3);
      for (let y = y0 - 3; y < H; y++) { const d = clamp((y - y0) / sp), sx = 1 / (5 + d * 34), sy = 1 / (1.8 + d * 10); if (y === ((y0 + H) >> 1)) yield; rowOf(nz, sx, y * sy, W, Math.max(1, (1 / sx / 4) | 0), N1); rowOf(nz2, sx * 3.3, y * sy * 3.3, W, Math.max(1, (1 / sx / 11) | 0), N2); if (D.hot) rowOf(nz2, sx * 1.25, y * sy * 1.25 + 5.4, W, Math.max(1, (1 / sx / 5) | 0), N3);
        for (let x = 0; x < W; x++) { if (y < T[x]) continue; let v = 0.6 - d * 0.14 + (N1[x] - 0.5) * 0.4 + (N2[x] - 0.5) * 0.1; if (y === T[x]) v += 0.2; let c = dith(R.gnd, v, x, y); if (D.hot) { const cr = Math.abs(N3[x] - 0.5); if (cr < 0.017 + d * 0.006 && nz(x * 0.03, y * 0.05) > 0.6) c = cr < 0.008 ? R.water[3] : R.water[1]; } P.d[y * W + x] = c; } } }
    yield;
    // ---- water: a stream (or a lava run) from the hills to the lower left; the Styx fills the whole valley ----
    const stream = [[HY + 3, FX - 66 * sc, 2.5], [HY + big * 0.16, FX - 82 * sc, 5], [HY + big * 0.32, FX - 62 * sc, 9], [VB + 6, FX - 104 * sc, 24]], road = [[HY + 2, FX, 2.6], [HY + big * 0.12, FX + 15 * sc, 5], [HY + big * 0.27, FX - 17 * sc, 11], [HY + big * 0.42, FX - 6 * sc, 20], [VB + 8, FX - 16 * sc, 40]], WR = R.water;
    const wide = D.styx ? [HY + 9, HY + 9 + Math.round(big * 0.24)] : null;
    if (wide) { for (let y = wide[0] - 3; y < wide[1] + 4; y++) for (let x = 0; x < W; x++) { const a = wide[0] + (nz(x * 0.05, 3) - 0.5) * 5, b = wide[1] + (nz(x * 0.045, 9) - 0.5) * 7; if (y < a || y > b) continue; const u = (y - a) / (b - a); let v = 0.36 + (nz(x * 0.05, y * 0.6) - 0.5) * 0.8 + 0.2 * Math.max(0, 1 - Math.abs(x - SX) / 60); if (y - a < 1) v = 0.05; if (b - y < 1.5) v = 0.8; P.set(x, y, dith(WR, v + (u < 0.3 ? -0.1 : 0), x, y)); } for (let i = 0; i < 14; i++) S.shim.push([(rnd() * W) | 0, Math.round(wide[0] + 3 + rnd() * (wide[1] - wide[0] - 6)), 2 + ((rnd() * 5) | 0), 1, rnd() * 6]); }
    else for (let y = HY + 3; y < H; y++) { const [cx, w] = spline(stream, y), cx2 = cx + (nz(y * 0.16, 21) - 0.5) * 5, wv = D.hot ? 0.3 : 0; for (let x = Math.round(cx2 - w / 2) - 2; x <= Math.round(cx2 + w / 2) + 2; x++) { const u = (x - cx2) / (w / 2 + 0.01); if (Math.abs(u) > 1) { if (Math.abs(x - cx2) < w / 2 + 1.6) P.set(x, y, u < 0 ? R.gnd[0] : R.gnd[1]); continue; } let v = 0.42 + wv + (nz((x + y * 0.4) * 0.16, y * 0.4) - 0.5) * 0.6 - (u < -0.72 ? 0.35 : 0) + (D.hot ? 0.25 * (1 - Math.abs(u)) : 0); P.set(x, y, dith(WR, v, x, y)); } if (y % 6 === 0) S.shim.push([Math.round(cx2 + (rnd() - 0.5) * w * 0.7), y, 1 + Math.round(w * 0.12), 1, rnd() * 6]); }
    // ---- the road, rutted, winding up to the gate ----
    for (let y = HY + 2; y < H; y++) { if (wide && y > wide[0] - 1 && y < wide[1] + 1) continue; const [cx, w] = spline(road, y), d = clamp((y - HY) / (H - HY)); for (let x = Math.round(cx - w / 2 - 1); x <= Math.round(cx + w / 2 + 1); x++) { const u = (x - cx) / (w / 2), e = Math.abs(u) + (nz2(x * 0.3, y * 0.4) - 0.5) * 0.3; if (e > 1.04) continue; let v = 0.62 + (nz(x * 0.2, y * 0.34) - 0.5) * 0.3 - u * 0.08; if (e > 0.86) v -= 0.28; if (w > 6 && Math.abs(Math.abs(u) - 0.46) < 0.1 + 0.4 / w) v -= 0.2; P.set(x, y, dith(R.road, v, x, y)); } }
    if (!D.styx) { const by = Math.round(HY + big * 0.2), [sx] = spline(stream, by), [rx] = spline(road, by); if (Math.abs(rx - sx) < 26) { P.rect(sx - 8, by - 2, 16, 4, WOOD[3]); } }
    yield;
    if (bi === 5) for (const [gx, w] of [[GX[2] - 5, 10]]) { const by = HY + 6; for (let y = 0; y < by; y++) for (let x = -1; x <= w; x++) { const ox = Math.round((nz(y * 0.05, gx) - 0.5) * 5), u = nz(x * 0.9 + gx, y * 0.07); P.set(gx + x + ox, y, x < 0 || x === w ? R.water[0] : x === 0 || x === w - 1 ? R.water[1] : u > 0.62 ? R.water[4] : u > 0.4 ? R.water[3] : R.water[2]); if (x === 2 && y % 7 === 0) S.shim.push([gx + ox + 1 + ((rnd() * (w - 2)) | 0), y, 1, 5, 6.28 - (y * 0.11) % 6.28]); }
      for (let y = -3; y <= 4; y++) for (let x = -17; x <= 17; x++) if (x * x / 289 + y * y / 14 < 1) P.set(gx + w / 2 + x, by + y, x * x / 160 + y * y / 6 < 1 ? R.water[3] : R.water[1]); S.glow.push([Math.round(gx + w / 2), by - 4, 34, '255,130,40'], [Math.round(gx + w / 2), 70, 30, '255,110,30']); }
    // ---- the town at the road's end ----
    town(place, rnd, { D, bi, el, x: FX, y: HY + 5, sc, P, S, wide, R }); yield;
    // ---- trees: a far line, then bigger ones that frame the view ----
    const stock = new Map(), some = (kind, s, make) => { const q = Math.round(s / 1.6) * 1.6, k = kind + q + (rnd() < 0.5 ? 'a' : 'b'); let v = stock.get(k); if (!v) stock.set(k, (v = make(q))); return v; }, put = (v, x, y) => place(v, x, y);
    const treeAt = (x, y, s) => { if (bi === 0) put(some('o', s, (q) => oak(rnd, q, R.leaf, WOOD)), x, y); else if (bi === 1) put(some('p', s, (q) => pine(rnd, q * 2.5, R.leaf, WOOD, R.snow)), x, y); else if (bi === 3) { const L2 = rnd() < 0.7; put(some(L2 ? 's' : 't', s, (q) => shroom(rnd, q * 2.3, L2 ? R.leaf : R.leaf2, R.stem, '#d8f4ff', '#7ad8ff')), x, y); } else if (bi === 4) { if (rnd() < 0.5) place(crystal(rnd, s * 2, rnd() < 0.7 ? R.gem : R.leaf2), x, y); else fang(P, x, y, s * 2.6, s * 0.8, R.leaf, -1, nz, 1); } else if (bi === 5) { if (rnd() < 0.55) fang(P, x, y, s * 2.4, s * 0.95, R.hillN, -1, nz); else place(crystal(rnd, s * 1.6, R.gem, 4), x, y); } else if (rnd() < 0.72) put(some('d', s, (q) => dead(rnd, q * 2.3, R.leaf, R.moss)), x, y); else fang(P, x, y, s * 2.7, s * 0.9, R.hillN, -1, nz); };
    { const L2 = []; for (let i = 0; i < 10; i++) { const x = rnd() * W, d = rnd(), y = HY + 7 + d * big * 0.16; if (Math.abs(x - FX) < 62 * sc - d * 16 || (wide && y > wide[0] - 2)) continue; const [sx, sw] = spline(stream, y); if (!wide && Math.abs(x - sx) < sw + 4) continue; L2.push([y, x, (5 + d * 5) * sc]); } L2.sort((a, b) => a[0] - b[0]).forEach(([y, x, s]) => treeAt(x, y, s)); }
    yield;
    if (wide) { const w2 = R.leaf; void w2; S.boat = [el ? X1 - 34 : GX[1] + 18, Math.round((wide[0] + wide[1]) / 2) + 4]; }
    { const F2 = [[X0 + 10, VB - 10, 17], [X1 - 14, VB - 14, 18]]; for (const [x, y, s] of F2) if (!wide || y > wide[1] + 2 || y < wide[0]) { treeAt(x, y, s * Math.min(1.25, sc)); yield; } }
    yield;
    // ---- tufts, stones and flowers over the meadow ----
    for (let i = 0; i < 48 * (W / 500); i++) { const d = Math.pow(rnd(), 0.7), y = HY + 10 + d * (H - HY - 10), x = rnd() * W, u = P.get(x | 0, y | 0); if (R.gnd.indexOf(u) < 0) continue; const s = 1 + d * 2.4; if (bi === 0 && i % 3 === 0) { const f = C(D.flowers[(rnd() * 4) | 0]); for (let k = 0; k < 3; k++) { const a = x + (rnd() - 0.5) * 9 * d, b = y + (rnd() - 0.5) * 4 * d; if (R.gnd.indexOf(P.get(a | 0, b | 0)) < 0) continue; P.set(a, b, f); if (d > 0.45) { P.set(a + 1, b, mix(f, R.gnd[0], 0.3)); P.set(a, b + 1, R.gnd[0]); } } } else if (i % 4 === 1 && d > 0.2) { P.rect(x, y, s + 1, s * 0.7, R.road[2]); P.rect(x, y, s, 1, R.road[4]); P.rect(x, y + s * 0.7, s + 1, 1, R.gnd[0]); } else for (let k = 0; k < 3; k++) { P.rect(x + k * 1.5, y - s + (k & 1), 1, s, k === 1 ? R.gnd[4] : R.gnd[k ? 1 : 3]); } }
    // ---- Snik's camp: the goods unloaded beside the road ----
    const fy = VB - 3;
    if (!el) { place(crate(17, 15), GX[0] - 5, fy - 1); place(sack(13, 12, ramp('#5a4426', '#8a6c40', '#b8975e', '#dcc08a')), GX[0] + 9, fy + 1); }
    else place(chest(20, 15), GX[0] - 2, fy);
    if (bi === 1) for (let x = 0; x < W; x++) { const t = VB + 1 - nz(x * 0.06, 33) * 7; for (let y = Math.round(t); y < H; y++) P.set(x, y, y - t < 1.5 ? R.snow[3] : R.snow[2]); } // a drift along the front
    yield;
    // ---- dusk ----
    if (el) dusk(P.d, D.hot, new Set([LIT, LITC, ...(D.hot || D.styx ? WR.slice(1) : [])]), bi === 1 || bi === 4 ? 3.9 : 4.6);
    if (el) {
      const poles = [X0 + 7, GX[1] + 11, X1 - 6], ty = sb + 13; for (const x of poles) { P.rect(x, ty, 2, VB - 6 - ty, '#2a1636'); P.rect(x, ty, 1, VB - 6 - ty, '#6a4a7a'); P.rect(x - 1, ty - 2, 4, 2, GOLD[3]); } for (let i = 0; i < poles.length - 1; i++) { const a = poles[i], b = poles[i + 1], n = b - a, sag = Math.min(13, n * 0.13); for (let x = 0; x <= n; x++) { const u = x / n, y = ty + 1 + Math.sin(u * Math.PI) * sag; P.set(a + x, y, '#1c0e26'); if (x % 16 === 8) { P.rect(a + x - 1, y + 1, 3, 3, '#ffd86a'); P.set(a + x, y + 1, '#ffffff'); S.twk.push([a + x, Math.round(y) + 2, '255,200,100']); } } } }
    { const mx = el ? GX[1] + 17 : FX + 29 * Math.min(1.2, sc); S.mule = [mx, VB - 3]; S.mood = bi / 3 | 0; S.graze = bi === 0; const px = Math.round(mx - 34); P.rect(px, VB - 23, 3, 21, WOOD[2]); P.rect(px, VB - 23, 1, 21, WOOD[4]); P.rect(px + 2, VB - 23, 1, 21, WOOD[1]); P.rect(px - 1, VB - 24, 5, 2, WOOD[3]); S.rope = [px + 3, VB - 18, mx - 25, VB - 31]; }
    // ---- grass along the table's edge (it sways: drawn live) ----
    { const gc = el ? mixR(R.gnd, '#2a1440', 0.42) : R.gnd, tip = bi === 1 ? ramp('#8a8a6a', '#b4ae86', '#d8d0a8') : D.hot || cave || D.hell ? mixR(gc, D.styx ? '#6cae76' : R.gnd[4], 0.35) : gc, n = Math.round((X1 - X0) / 14); if (!(bi === 4 || bi === 5 || bi === 8)) for (let i = 0; i < n; i++) { const x = X0 + (i + rnd()) * 14; for (let k = 0; k < 3; k++) S.tufts.push([Math.round(x + k * 1.6), VB + 2 - ((rnd() * 2) | 0), 3 + ((rnd() * 6) | 0), tip[Math.min(tip.length - 1, 1 + ((rnd() * (tip.length - 1)) | 0))], rnd() * 6]); } }
    S.win = S.win.filter((q) => P.get(q[0], q[1]) === LITC); S.flags = S.flags.filter((q) => { const v = P.get(q[4], q[1] + 1); return v && (el || v === q[5]); }); S.tufts = S.tufts.map((q) => [q[0], q[1], q[2], css(q[3]), q[4]]);
    S.parts = el && !D.hot && !cave ? 'gold' : ['leaf', 'snow', 'ember', 'spore', 'glint', 'ember', 'ember', 'wisp', 'ember'][bi]; S.p = Array.from({ length: 11 }, () => [rnd(), rnd(), 0.6 + rnd() * 0.8, rnd() * 6.28]); S.fliers = cave || D.hell ? 'bat' : 'bird'; S.wr = WR.map(css); S.smokeC = D.hot ? '70,48,46' : el ? '120,96,140' : '226,226,230'; S.glowC = el ? '255,196,120' : D.glow || '255,196,110';
    veil(P, HY, VB, el ? mix(haze, '#4a3468', 0.7) : haze); S.land = P.canvas(); S.P = null; S.done = true;
    // the stage everything is put together on, one canvas pixel per art pixel
    S.cv = document.createElement('canvas'); S.cv.width = W; S.cv.height = H; S.g = S.cv.getContext('2d'); S.g.imageSmoothingEnabled = false; S.at = -9;
    return S;
  }
  // the air in between: the land loses strength toward the horizon, in steps, so the cards and the mule stand out before it
  function veil(P, HY, VB, col) { const d = P.d, W = P.w; for (let y = 0; y < P.h; y++) { const k = Math.round((y < HY ? 0.42 : 0.42 - 0.26 * clamp((y - HY) / (VB - HY))) * 16) / 16, M = veil.m[k] || (veil.m[k] = new Map()); for (let i = y * W, e = i + W; i < e; i++) { const v = d[i]; if (!v) continue; const q = v + ':' + col; let c = M.get(q); if (c === undefined) M.set(q, (c = mix(v, col, k))); d[i] = c; } } veil.m = {}; }
  veil.m = {};
  const css = (v) => `rgb(${v & 255},${(v >> 8) & 255},${(v >> 16) & 255})`;
  // ================= the town, fort or citadel at the end of each land's road =================
  function town(place, rnd, o) {
    const { D, bi, x: X, y: Y, sc, P, S, wide, R } = o, k = (v) => v * sc, hs = Math.min(1.25, Math.max(0.9, sc)), n = (v) => Math.round(v * hs); let houses = 0; // (every other house: a town, not a crowd)
    const WL = [['#9c8462', '#c4ac82', '#ead8b2'], ['#7c5c40', '#9c7852', '#bc9668'], ['#4a3832', '#64493c', '#86624c'], ['#5a5068', '#7a6e86', '#a294a8'], ['#7aa2bc', '#a4c8da', '#d4ecf4'], ['#34262a', '#4a363a', '#684c4c'], ['#4a241e', '#68342a', '#8a4a38'], ['#40344a', '#5a4a62', '#7c6a80'], ['#2c1614', '#40201c', '#5c3028']].map((a) => ramp(a))[bi];
    const RF = [['#5e211a', '#8c3626', '#b24e32', '#d87c50'], ['#93add0', '#b9cde2', '#e0eaf3', '#ffffff'], ['#1e1617', '#362423', '#54342c', '#7c4c38'], ['#3c1a52', '#66307e', '#9450aa', '#c480d4'], ['#4a84a8', '#7ab4ce', '#b4dcea', '#f4ffff'], ['#1c1418', '#30232a', '#4c363c', '#705058'], ['#1e0a0a', '#3a1210', '#5e1e16', '#8a3220'], ['#1c1426', '#30243c', '#4a3a56', '#6e5c78'], ['#120606', '#240c0a', '#3e1612', '#62281c']].map((a) => ramp(a))[bi];
    const ST = [['#3e4350', '#626878', '#8c93a2', '#bcc2cc'], ['#465670', '#6a7d98', '#98aac0', '#d0dce8'], ['#1c1619', '#322629', '#4e3a3a', '#74564e'], ['#282b3c', '#434860', '#666c88', '#969cb4'], ['#3a7096', '#649cbc', '#9ccade', '#e4f8fc'], ['#1a1418', '#2e2329', '#4a383e', '#6e5456'], ['#1e0c0c', '#381814', '#5a2a20', '#844234'], ['#201828', '#382c42', '#584a62', '#807088'], ['#100606', '#220e0c', '#3a1a16', '#5a2e26']].map((a) => ramp(a))[bi];
    const beam = ['#5a3820', '#3c2618', '#1e1412', '#33283e', '#48728e', '#1a1214', '#220c0a', '#221a2a', '#140807'][bi], BL = ramp('#1c2c4a', '#2c4a78', '#4470a8', '#74a0d0'), flag = S.el ? '#ffd86a' : ['#3d6bff', '#4a7ac8', '#e0502a', '#c480ff', '#6ad0ff', '#ff9a3a', '#d8281a', '#8ae0a8', '#d8281a'][bi];
    const H2 = (x, y, q = {}) => houses++ % 2 === 0 && place(house(rnd, Object.assign({ g: n(7), s: n(10), wh: n(5), rh: n(6), wall: q.flip ? WL.slice().reverse() : WL, roof: RF, beam, snow: bi === 1, chim: rnd() < 0.6 }, q)), X + k(x), Y + k(y), q.flip), T = (x, y, w, h, top, q = {}) => place(tower(rnd, Object.assign({ w: n(w), h: n(h), stone: ST, top, roof: RF }, q)), X + k(x), Y + k(y)), W2 = (x, y, w, h, gate) => place(wall(Math.round(k(w)), n(h), ST, gate ? n(gate) : 0), X + k(x), Y + k(y));
    if (bi === 0) {
      T(20, -12, 8, 15, 'cone', { roof: BL }); T(44, -11, 7, 13, 'cone', { roof: BL }); W2(32, -11, 24, 8); T(32, -13, 10, 21, 'cren', { flag, wins: 3 });
      H2(-37, -4); H2(-20, -6, { roof: BL }); H2(52, -2); T(-4, -5, 6, 19, 'spike', { wins: 1, roof: BL }); H2(5, -4, { g: n(9), s: n(12), wh: n(7), rh: n(8) }); H2(24, -3); H2(38, -2, { flip: true });
      W2(0, 2, 92, 6, 7); T(-46, 2, 7, 10, 'cone', { wins: 1 }); T(46, 2, 7, 10, 'cone', { wins: 1 }); T(-9, 3, 6, 11, 'cone', { flag, wins: 1 }); T(9, 3, 6, 11, 'cone', { flag, wins: 1 });
      H2(66, 6, { flip: true }); H2(-62, 5);
      { const mx = Math.round(X - k(80)), my = Math.round(Y - k(9)), p = new Pix(16, 24); p.vol([[4, 8], [11, 8], [14, 22], [1, 22]], ramp('#8a7a60', '#b8a684', '#e0d0aa', '#f8ecd0'), 'h'); p.vol([[3, 8], [7.5, 2], [12, 8]], RF, 'h'); p.rect(6, 17, 3, 6, WOOD[1]); p.outline('#3a2418'); place({ p, bx: 7.5, by: 22, win: [[7, 11, 2, 2]] }, mx, my); S.sails = [mx, my - 15, 12]; }
    } else if (bi === 1) {
      T(-24, -8, 8, 17, 'spike', { wins: 2 }); H2(14, -9, { g: n(11), s: n(20), wh: n(6), rh: n(10), chim: true }); H2(-42, -3); H2(-14, -3, { g: n(8), s: n(13), chim: true }); H2(36, -3, { flip: true }); T(52, -4, 8, 16, 'cren', { stone: ramp('#2e1e16', '#4c3222', '#6e4a30', '#94683f'), flag, wins: 1 }); H2(16, 0, { chim: true });
      const PA = ramp('#2a1a12', '#46301f', '#6c4a2e', '#946a42'); place(palisade(rnd, Math.round(k(40)), n(9), PA, '#ffffff'), X - k(28), Y + k(3)); place(palisade(rnd, Math.round(k(40)), n(9), PA, '#ffffff'), X + k(28), Y + k(3)); T(-8, 3, 6, 13, 'cone', { stone: PA, flag, wins: 1 }); T(8, 3, 6, 13, 'cone', { stone: PA, flag, wins: 1 });
      const FU = ramp('#4a3424', '#7c5a3e', '#aa8258', '#d4ae80'); place(tent(rnd, n(17), n(13), FU, { alt: ramp('#5c4230', '#8e6a4a', '#bc946a', '#e4c498') }), X - k(64), Y + k(7)); place(tent(rnd, n(14), n(11), FU, {}), X + k(64), Y + k(6));
    } else if (bi === 2) {
      T(-30, -8, 9, 18, 'cren', { wins: 2 }); T(28, -9, 9, 20, 'cren', { flag, wins: 2 }); W2(0, -7, 54, 11); T(0, -9, 13, 26, 'cren', { flag, wins: 3 }); for (const x of [-14, 13]) { T(x, -7, 3, 20, 'cren', { wins: 0 }); S.smoke.push([Math.round(X + k(x)), Math.round(Y - k(7) - n(24)), 1]); }
      W2(0, 2, 84, 8, 9); T(-42, 2, 8, 12, 'cren', { wins: 1 }); T(42, 2, 8, 12, 'cren', { wins: 1 }); T(-10, 3, 7, 13, 'spike', { flag, wins: 1 }); T(10, 3, 7, 13, 'spike', { flag, wins: 1 }); S.glow.push([Math.round(X), Math.round(Y - 2), 16, '255,130,50']);
      const CA = ramp('#3a1c14', '#6e3420', '#a4542e', '#d07e48'), CB = ramp('#4a3a2c', '#7a6246', '#a88a62', '#d0b48a'); place(tent(rnd, n(20), n(16), CB, { alt: CA, flag }), X - k(66), Y + k(8)); place(tent(rnd, n(16), n(13), CB, { alt: CA }), X + k(60), Y + k(7)); place(tent(rnd, n(14), n(11), CB, { alt: CA }), X - k(50), Y + k(10));
    } else if (bi === 3) {
      const SH = (x, y, h, C2) => { const m = shroom(rnd, h, C2, R.stem, '#ffe6b0', '#ffc070'); m.win = [[Math.round(m.bx) - 1, Math.round(m.by - h * 0.42), 2, 3]]; m.smoke = null; place(m, X + k(x), Y + k(y)); const dx = Math.round(X + k(x)), dy = Math.round(Y + k(y)); P.rect(dx - 1, dy - 5, 3, 5, '#2a1a20'); }, OR = ramp('#5a1e1a', '#93382a', '#c8603a', '#ec9a62');
      T(-22, -6, 8, 18, 'dome', { wins: 2 }); T(30, -7, 9, 21, 'dome', { flag, wins: 3 }); SH(-42, -2, n(28), OR); SH(8, -5, n(36), R.leaf2); SH(48, -2, n(24), OR); H2(-12, -2); H2(26, -1, { flip: true }); SH(-28, 2, n(20), R.leaf2); W2(0, 3, 58, 6, 7); T(-10, 4, 6, 10, 'dome', { wins: 1, flag }); T(10, 4, 6, 10, 'dome', { wins: 1, flag }); H2(-52, 5); H2(46, 6);
      { const mx = Math.round(X + k(70)), my = Math.round(Y + k(5)); P.line(mx - 7, my, mx - 1, my - 24, WOOD[2], 2); P.line(mx + 7, my, mx + 1, my - 24, WOOD[1], 2); P.line(mx - 5, my - 8, mx + 5, my - 8, WOOD[3]); P.line(mx - 3, my - 16, mx + 3, my - 16, WOOD[3]); P.ell(mx, my - 25, 4, 4, IRON[1]); P.ell(mx, my - 25, 2.6, 2.6, IRON[3]); P.set(mx, my - 25, IRON[0]); P.line(mx, my - 21, mx, my - 5, IRON[2]); P.rect(mx - 3, my - 5, 6, 5, WOOD[3]); P.rect(mx - 3, my - 5, 6, 1, R.gem[3]); }
    } else if (bi === 4) {
      T(-20, -8, 7, 20, 'spike', { wins: 2 }); T(20, -9, 7, 22, 'spike', { wins: 2 }); T(0, -10, 11, 30, 'spike', { flag, wins: 3 }); T(-34, -5, 6, 13, 'spike', { wins: 1 }); T(36, -5, 6, 14, 'spike', { wins: 1 }); W2(0, -4, 60, 8); for (const [x, y, w] of [[-46, 3, 17], [-26, 4, 14], [28, 4, 15], [50, 4, 18]]) T(x, y, w, 4, 'dome', { wins: 1 }); W2(0, 4, 38, 7, 8); T(-10, 5, 6, 12, 'spike', { flag, wins: 1 }); T(10, 5, 6, 12, 'spike', { flag, wins: 1 });
    } else if (bi === 5) {
      T(-32, -7, 12, 20, 'cren', { wins: 3 }); T(32, -7, 12, 22, 'cren', { wins: 3, flag }); T(0, -8, 20, 24, 'dome', { wins: 3 }); for (const [x, h] of [[-19, 32], [-13, 28], [18, 34]]) { T(x, -6, 4, h, 'cren', { wins: 0 }); S.smoke.push([Math.round(X + k(x)), Math.round(Y - k(6) - n(h) - 4), 1]); } W2(0, 1, 92, 11, 11); S.glow.push([Math.round(X), Math.round(Y - 3), 22, '255,140,50']); H2(-54, 3); H2(56, 3, { flip: true }); T(-13, 3, 7, 15, 'cren', { wins: 1, flag }); T(13, 3, 7, 15, 'cren', { wins: 1, flag });
    } else if (bi === 6) {
      T(-36, -7, 8, 20, 'spike', { wins: 2 }); T(36, -7, 8, 20, 'spike', { wins: 2 }); T(-14, -9, 8, 28, 'spike', { wins: 2, flag }); T(16, -9, 8, 26, 'spike', { wins: 2 }); T(1, -10, 12, 30, 'spike', { wins: 3, flag }); W2(0, 2, 88, 10, 11); for (const x of [-44, -26, 26, 44]) T(x, 2, 6, 14, 'spike', { wins: 1 }); S.glow.push([Math.round(X), Math.round(Y - 3), 20, '255,110,40']); T(-11, 3, 7, 16, 'spike', { wins: 1, flag }); T(11, 3, 7, 16, 'spike', { wins: 1, flag });
      const sp = ramp('#2a1612', '#5a3424', '#8e5a3c', '#c48a5c'); for (const x of [-70, -62, -55, 58, 65, 73]) { const px = Math.round(X + k(x)), py = Math.round(Y + k(8)); P.rect(px, py - 15, 2, 15, sp[1]); P.rect(px, py - 15, 1, 15, sp[2]); P.ell(px + 0.5, py - 16, 2.2, 2, '#e4d4b0'); P.set(px, py - 16, '#1a0c0a'); P.set(px + 1.6, py - 16, '#1a0c0a'); }
    } else if (bi === 7) {
      T(-30, -4, 7, 20, 'spike', { wins: 2 }); T(30, -5, 8, 24, 'spike', { wins: 3, flag }); H2(-48, -1); H2(-12, -3, { g: n(9), s: n(14), rh: n(9) }); H2(12, -2, { flip: true }); T(2, -6, 6, 24, 'spike', { wins: 2 }); H2(50, 0, { flip: true }); H2(-30, 1); H2(28, 1, { flip: true });
      const y1 = wide ? wide[1] : Y + 20, y0 = wide ? wide[0] : Y, wd = ramp('#1a1216', '#352830', '#55434a', '#7a6466'); for (const [x0, w, ya, yb] of [[X - 5, 10, Y - 2, y0 + 9], [X - 22, 16, y1 - 9, y1 + 4]]) { for (let y = Math.round(ya); y < yb; y++) { P.rect(x0, y, w, 1, y % 3 === 0 ? wd[1] : y % 3 === 1 ? wd[3] : wd[2]); } for (const px of [x0 - 1, x0 + w - 1]) { P.rect(px, yb - 6, 2, 10, wd[1]); P.rect(px, yb - 6, 1, 10, wd[3]); } }
      for (const [lx, ly] of [[X - 24, y1 - 2], [X + 7, y0 + 6]]) { P.rect(lx, ly - 17, 1, 17, wd[2]); P.rect(lx - 1, ly - 18, 4, 1, wd[1]); P.rect(lx + 1, ly - 16, 3, 4, '#b8ffcc'); P.rect(lx + 1, ly - 12, 3, 1, wd[0]); S.glow.push([Math.round(lx + 2), Math.round(ly - 14), 16, '150,255,190']); }
    } else {
      const c = [[0, -4, 15, 58], [-15, -4, 9, 42], [15, -4, 9, 44], [-28, -3, 9, 30], [28, -3, 9, 32], [-41, -2, 8, 20], [41, -2, 8, 21], [-54, -1, 7, 12], [54, -1, 7, 13]]; for (const q of [7, 8, 5, 6, 3, 4, 1, 2, 0]) { const [x, y, w, h] = c[q]; T(x, y, w, h, 'spike', { wins: Math.max(1, Math.round(h / 12)), flag: q < 3 ? flag : null }); }
      W2(0, 3, 124, 11, 12); for (const x of [-61, -40, -20, 20, 40, 61]) T(x, 3, 6, 15, 'spike', { wins: 1 }); S.glow.push([Math.round(X), Math.round(Y - 2), 24, '255,100,40'], [Math.round(X), Math.round(Y - 56 * sc), 46, '255,80,30']);
    }
  }

  // ================= putting it on the screen =================
  // where the stall leaves the view open (L: layout() of G.ShopScene): between the posts, from the awning down to the table
  function geo(L) {
    const sb = L.y1 + L.ch + 7, VB = L.TS - 8, HY = sb + Math.round((VB - sb) * 0.47), gx = (i) => Math.round(L.col(i) + L.cw + L.gap / 2);
    return { X0: L.RX + 4, X1: L.MX - 3, W: L.MX, H: VB + 3, y1: L.y1, sb, VB, HY, cols: L.n, FX: Math.round(L.col(1) + L.cw / 2), GX: [gx(0), gx(1), gx(2)] };
  }
  // ================= the goods hung from a rail in the open top of Snik's bookcase (w x h; el: the elite stall's finery) =================
  function hang(w, h, el, stage) {
    const p = new Pix(w, h), rnd = G.Art.rng(77 + stage * 19 + (el ? 5 : 0) + w), O = '#140c10', CU = ramp('#4a1e10', '#8a3e1e', '#c46a34', '#f0a868'), GR = ramp('#1e2e14', '#3a5424', '#5c7c34', '#8aa850'), CR = ramp('#8a7a5a', '#c0ae88', '#ece0c0', '#ffffff'), PU = ramp('#2a1040', '#552a7c', '#8a50b8', '#c496e4');
    p.rect(1, 1, w - 2, 1, GOLD[3]); p.rect(1, 2, w - 2, 1, GOLD[1]); p.rect(0, 0, 2, 4, GOLD[2]); p.rect(w - 2, 0, 2, 4, GOLD[2]);
    const hook = (x, n) => { p.rect(x, 2, 1, n, IRON[3]); return 2 + n; }, own = (f, W2, H2, x, y) => { const q = new Pix(W2 + 2, H2 + 2); f(q); q.outline(O); p.blit(q, Math.round(x - W2 / 2 - 1), y); };
    const N = { // [width, painter(centre x, room below the rail)]
      garlic: [9, (x) => { const y = hook(x, 2); own((q) => { for (let k = 0; k < 4; k++) { q.ball(k & 1 ? 6 : 3.5, 4 + k * 4.4, 2.6, 2.6, CR); q.rect(k & 1 ? 5 : 3, 1 + k * 4, 1, 2, WOOD[4]); } }, 8, 20, x, y); }],
      herbs: [10, (x) => { const y = hook(x, 1); own((q) => { q.rect(4, 1, 2, 4, WOOD[4]); q.rect(3, 4, 4, 1, '#c8503a'); for (let k = 0; k < 13; k++) { const u = k / 13, ww = 2 + Math.sin(u * 3) * 3; for (let j = -ww; j <= ww; j++) if (rnd() < 0.8) q.set(4.5 + j, 5 + k, GR[(1 + rnd() * 3) | 0]); } if (stage % 2) for (let k = 0; k < 4; k++) q.set(2 + rnd() * 5, 9 + rnd() * 7, '#c090e0'); }, 9, 18, x, y); }],
      pan: [13, (x) => { const y = hook(x, 1); own((q) => { q.rect(6, 1, 2, 9, IRON[2]); q.rect(6, 1, 1, 9, IRON[3]); q.ell(6.5, 14, 5.6, 5.6, CU[1]); q.ball(6.5, 14, 5.4, 5.4, CU); q.ell(6.5, 14, 3.4, 3.4, CU[1]); q.ell(7, 14.5, 2.8, 2.8, CU[2]); q.rect(4, 12, 2, 1, CU[3]); }, 12, 19, x, y); }],
      sausage: [10, (x) => { const y = hook(x, 1); own((q) => { const R2 = ramp('#4a1614', '#8a3026', '#b8543c', '#e08a66'); for (const [a, b] of [[2.6, 5], [6.6, 7], [2.8, 12], [6.6, 14]]) q.ball(a, b, 1.8, 3.4, R2); q.rect(4, 1, 1, 3, WOOD[4]); }, 9, 17, x, y); }],
      rope: [12, (x) => { const y = hook(x, 1); own((q) => { for (let k = 0; k < 60; k++) { const a = k / 60 * 6.28, c = Math.cos(a), s = Math.sin(a); for (const rr of [4.6, 3.6, 2.7]) q.set(5.5 + c * rr, 8 + s * rr * 1.35, (k + rr * 2 | 0) % 3 ? '#c8a468' : '#8a6a3a'); } q.rect(4, 1, 3, 2, '#a88450'); }, 11, 16, x, y); }],
      shoe: [9, (x) => { const y = hook(x, 2); own((q) => { for (let k = 0; k <= 30; k++) { const a = 3.5 + k / 30 * 5.5; q.rect(4 + Math.cos(a) * 3, 5 + Math.sin(a) * 3.6, 2, 2, k < 18 ? IRON[3] : IRON[2]); } for (const [a, b] of [[1, 4], [7, 4], [4, 1]]) q.set(a, b, IRON[0]); }, 9, 11, x, y); }],
      lamp: [9, (x) => { const y = hook(x, 3); own((q) => { q.rect(2, 1, 5, 2, GOLD[2]); q.rect(2, 3, 5, 7, '#ffd98a'); q.rect(4, 5, 1, 4, '#ffffff'); q.rect(2, 3, 1, 7, GOLD[1]); q.rect(6, 3, 1, 7, GOLD[1]); q.rect(1, 10, 7, 2, GOLD[2]); }, 8, 12, x, y); }],
      flag: [13, (x) => { own((q) => { for (let j = 1; j < 18; j++) for (let k = 1; k < 13; k++) if (j < 13 || Math.abs(k - 6.5) < (18 - j) * 1.2) q.set(k, j, dith(((k / 4) | 0) & 1 ? ramp('#5a1c18', '#96332a', '#c85040') : ramp('#8a7a5a', '#c8b48a', '#f0e4c4'), 0.9 - k * 0.05, k, j)); }, 13, 18, x, 2); }],
      cage: [14, (x) => { const y = hook(x, 1); own((q) => { q.ell(6.5, 7, 5.6, 5.4, '#2a1636'); q.rect(1, 7, 12, 8, '#2a1636'); for (let k = 1; k <= 12; k += 2) { const t = 7 - Math.round(5 * Math.sqrt(Math.max(0, 1 - ((k - 6.5) / 6) ** 2))); q.rect(k, t, 1, 16 - t, GOLD[k < 6 ? 3 : 2]); } q.rect(0, 15, 14, 2, GOLD[3]); q.rect(1, 8, 12, 1, GOLD[2]); q.rect(5, 0, 3, 2, GOLD[3]); q.ell(6, 11.5, 2.4, 2, '#4ac0d8'); q.set(4, 10, '#eafcff'); q.set(3, 11, '#ffb040'); q.rect(8, 12, 2, 3, '#2a80a8'); }, 14, 18, x, y); }],
      amulet: [9, (x) => { own((q) => { for (let k = 0; k < 9; k++) { q.set(4 - Math.max(0, 3 - Math.abs(k - 4)) * 0.8 - 0.4, 1 + k, GOLD[3]); q.set(4 + Math.max(0, 3 - Math.abs(k - 4)) * 0.8 + 0.4, 1 + k, GOLD[2]); } q.ell(4, 12, 3, 3, GOLD[2]); q.ell(4, 12, 2, 2, ['#5ad0ff', '#ff5a8a', '#8aff9a'][(rnd() * 3) | 0]); q.set(3, 11, '#ffffff'); }, 8, 16, x, 2); }],
      silk: [16, (x) => { own((q) => { for (let k = 1; k < 16; k++) { const n = 12 + Math.sin(k * 0.8) * 3 + (k > 8 ? 4 : 0); for (let j = 1; j < n; j++) q.set(k, j, j > n - 2.5 ? GOLD[3] : dith(PU, 0.62 + Math.sin(k * 1.25) * 0.36, k, j)); } }, 16, 21, x, 2); }],
      prism: [11, (x) => { for (const [d, n, c] of [[-4, 3, '#8ae0ff'], [0, 8, '#ff9ad0'], [4, 5, '#ffe08a']]) { const y = hook(x + d, n); own((q) => { q.poly([[2, 0.5], [4, 3.5], [2, 9], [0, 3.5]].map(([a, b]) => [a + 0.6, b + 0.5]), c); q.rect(1, 3, 1, 3, '#ffffff'); }, 4, 9, x + d, y); } }],
      mask: [12, (x) => { const y = hook(x, 2); own((q) => { q.ell(5.5, 5.5, 5, 5, GOLD[3]); q.rect(1, 6, 10, 4, GOLD[3]); q.ell(5.5, 10, 3.6, 3, GOLD[3]); q.rect(2, 5, 3, 2, O); q.rect(7, 5, 3, 2, O); q.rect(5, 6, 1, 3, GOLD[1]); q.rect(4, 10, 4, 1, O); q.rect(2, 2, 3, 1, GOLD[4]); for (const k of [1, 3, 5, 7, 9]) q.rect(k, 0, 1, 2, k % 4 === 1 ? '#5ad0c8' : '#c8509a'); }, 11, 13, x, y); }],
      fan: [15, (x) => { const y = hook(x, 1); own((q) => { for (let k = 0; k < 7; k++) { const a = -2.62 + k * 0.35, ex = 7 + Math.cos(a) * 9, ey = 13 + Math.sin(a) * 10; q.line(7, 14, ex, ey, k & 1 ? '#2a7a8a' : '#3aa098', 2); q.ell(ex, ey, 1.5, 1.5, '#5ad0c8'); q.set(ex, ey, '#1a3a8a'); } q.rect(6, 13, 3, 4, GOLD[3]); }, 15, 17, x, y); }],
    };
    const bag = (el ? ['amulet', 'cage', 'silk', 'prism', 'mask', 'lamp', 'fan', 'amulet', 'cage', 'silk', 'mask'] : ['garlic', 'pan', 'herbs', 'sausage', 'lamp', 'rope', 'flag', 'shoe', 'herbs', 'garlic', 'pan', 'sausage', 'rope']); for (let i = 0; i < stage % 4; i++) bag.push(bag.shift());
    const L5 = bag.slice(0, Math.max(3, Math.min(5, Math.floor(w / 28)))), gap = (w - L5.reduce((a, k) => a + N[k][0], 0)) / (L5.length + 1); let x = gap; for (const k of L5) { const [iw, f] = N[k]; f(Math.round(x + iw / 2)); x += iw + gap; } return p.canvas(); // (a few, well apart)
  }
  const kept = new Map(), jobs = new Map(); let ms = 0;
  const keyOf = (g, bi, el) => [bi, el ? 1 : 0, g.W, g.H, g.HY, g.FX].join(':');
  const step = (key, budget) => { const j = jobs.get(key); if (!j) return; const t0 = performance.now(); let r; do r = (j.sl = j.sl || [], j.t1 = performance.now(), r = j.it.next(), j.sl.push(+(performance.now() - j.t1).toFixed(1)), r); while (!r.done && performance.now() - t0 < budget); j.ms += performance.now() - t0; if (r.done) { jobs.delete(key); r.value.ms = j.ms; r.value.sl = j.sl; while (kept.size > 2) kept.delete(kept.keys().next().value); kept.set(key, r.value); } };
  const start = (g, bi, el) => { const key = keyOf(g, bi, el); if (!kept.has(key) && !jobs.has(key)) jobs.set(key, { it: paint(g, bi, el), ms: 0 }); return key; };
  // paint ahead, a slice at a time, while the scene before this one still fades out
  function prep(L, bi, el) { const key = start(geo(L), bi, el), go = () => { if (jobs.has(key)) { step(key, 9); setTimeout(go, 6); } }; setTimeout(go, 0); }
  const glows = new Map(), glowOf = (rgb, r) => { const k = rgb + r; let c = glows.get(k); if (!c) { c = document.createElement('canvas'); c.width = c.height = r * 2; const g = c.getContext('2d'), gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, `rgba(${rgb},0.55)`); gr.addColorStop(0.35, `rgba(${rgb},0.2)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); glows.set(k, c); } return c; };
  const mules = {}, muleOf = (ear, tail, nod, fancy, q, jaw, mood, look, shk) => { const k = [ear, tail, nod, fancy, Math.round(q * 3), jaw, mood, look, shk].join(''); let v = mules[k]; if (!v) { const m = mule({ ear, tail, nod, fancy, q, jaw, mood, look, shk }); v = mules[k] = { c: m.p.canvas(), rope: m.rope }; } return v; };
  let sailCv = null; const sails = () => { if (sailCv) return sailCv; sailCv = []; for (let f = 0; f < 6; f++) { const p = new Pix(29, 29); for (let i = 0; i < 4; i++) { const a = f / 6 * 1.5708 + i * 1.5708, c = Math.cos(a), s = Math.sin(a); for (let k = 4; k < 13; k++) for (let j = 1; j < 4; j++) p.set(14 + c * k - s * j, 14 + s * k + c * j, (k + j) & 1 ? '#fff4dc' : '#d8c49c'); p.line(14, 14, 14 + c * 13, 14 + s * 13, '#5a3a22'); } p.rect(13, 13, 3, 3, '#3a2418'); sailCv.push(p.canvas()); } return sailCv; };
  let boatCv = null; const boat = () => { if (boatCv) return boatCv; const p = new Pix(48, 38), W2 = ramp('#140e14', '#2c2028', '#4a3840', '#6e565a'); p.vol([[3, 25], [43, 25], [47, 20], [40, 32], [9, 32], [0, 21]], W2, 'v'); p.rect(4, 25, 38, 1, W2[3]); p.poly([[25, 26], [23, 14], [26, 9], [30, 9], [33, 14], [32, 26]], (x, y) => (x < 27 ? C('#3e3452') : x < 30 ? C('#2a2238') : C('#1a1426'))); p.rect(26, 11, 4, 4, '#0c0812'); p.set(27, 12, '#b8ffcc'); p.set(29, 12, '#b8ffcc'); p.line(36, 3, 33, 34, W2[3]); p.line(8, 12, 8, 26, W2[2]); p.line(8, 12, 12, 12, W2[2]); p.rect(11, 14, 4, 5, '#c8ffd8'); p.rect(11, 13, 4, 1, W2[1]); p.rect(11, 19, 4, 1, W2[1]); p.outline('#0c0810'); return (boatCv = p.canvas()); };

  function live(S, t) {
    const g = S.g, { W, H, el } = S, r = (x, y, w, h) => g.fillRect(x | 0, y | 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.drawImage(S.sky, 0, 0); for (const c of S.clouds) g.drawImage(c.c, Math.round(((c.x + t * c.v) % (W + 200)) - 110), c.y);
    if (S.stars.length) { g.fillStyle = '#fffbe8'; for (let i = 0; i < S.stars.length; i++) { const k = Math.sin(t * 1.7 + i * 2.3); if (k > 0.3) { g.globalAlpha = (k - 0.3) * 1.2 > 1 ? 1 : (k - 0.3) * 1.2; r(S.stars[i][0], S.stars[i][1], 1, 1); } } g.globalAlpha = 1; }
    if (S.fliers) { const per = 17, u = ((t + 6) % per) / 8; if (u < 1) { const n = ((t + 6) / per) | 0, d = n & 1 ? -1 : 1, x0 = d > 0 ? -20 + u * (W + 60) : W + 20 - u * (W + 60), y0 = S.HY * (0.42 + 0.12 * (n % 3)) + Math.sin(u * 6) * 6; g.fillStyle = S.fliers === 'bat' ? '#120a14' : el ? '#2a1838' : '#3c4a5c'; for (let i = 0; i < 5; i++) { const x = x0 - d * i * 8 - (i & 1) * 3, y = y0 + (i & 1 ? -1 : 1) * i * 2.2, up = ((t * (S.fliers === 'bat' ? 11 : 6) + i * 1.7) | 0) & 1; r(x, y, 2, 1); r(x - 2, y - 1 + up * 2, 2, 1); r(x + 2, y - 1 + up * 2, 2, 1); r(x - 3, y - (up ? -2 : 2), 1, 1); r(x + 4, y - (up ? -2 : 2), 1, 1); } } }
    if (S.plume) { const [x, y] = S.plume; for (let i = 0; i < 9; i++) { const p = (t * 0.07 + i / 9) % 1, s = 5 + p * 22, px = x + p * 26 + Math.sin(p * 5 + i) * 4, py = y - p * 44; g.globalAlpha = (p < 0.1 ? p * 10 : 1 - p) * 0.75; g.fillStyle = i & 1 ? '#3a2428' : '#4c2e2e'; r(px - s / 2, py - s * 0.35, s, s * 0.7); r(px - s * 0.35, py - s / 2, s * 0.7, s); g.fillStyle = p < 0.25 ? '#c8562a' : '#6a4440'; r(px - s * 0.35, py - s * 0.3, s * 0.4, s * 0.25); } g.globalAlpha = 1; }
    g.drawImage(S.land, 0, 0);
    // light on the water, windows, smoke, flags, the mill
    g.fillStyle = S.wr[4]; for (const [x, y, w, h, ph] of S.shim) { const k = Math.sin(t * 1.9 + ph); if (k > 0.25) { g.globalAlpha = Math.min(1, (k - 0.25) * 1.3); r(x, y, w, h); } } g.globalAlpha = 1;
    g.fillStyle = '#a8652c'; for (let i = 0; i < S.win.length; i++) { const q = S.win[i]; if (Math.sin(t * 0.7 + i * 5.1) > 0.86 || Math.sin(t * 9 + i * 3.3) > 0.93) r(q[0], q[1], q[2], q[3]); }
    for (const [x, y, dark] of S.smoke) { g.fillStyle = `rgb(${dark ? '58,44,46' : S.smokeC})`; for (let i = 0; i < 5; i++) { const p = (t * 0.13 + i / 5 + x * 0.017) % 1, s = 1 + ((p * (dark ? 6 : 4)) | 0); g.globalAlpha = (1 - p) * 0.62; r(x + p * p * 13 + Math.sin(p * 7 + x) * 1.4 - s / 2, y - p * 20 - s / 2, s, s); } } g.globalAlpha = 1;
    for (const [x, y, col, n] of S.flags) { const dk = shadeOf(col); for (let i = 0; i < n; i++) { const w = Math.sin(t * 5.2 - i * 0.95 + x), o = Math.round(w * Math.min(1, i * 0.32)); g.fillStyle = w > 0.25 || i === 0 ? col : dk; const h = Math.max(1, 4 - ((i * 4 / n) | 0)); r(x + i, y + o + ((4 - h) >> 1), 1, h); } }
    if (S.sails) { const f = sails()[((t * 5) | 0) % 6]; g.drawImage(f, S.sails[0] - 14, S.sails[1] - 14); }
    if (S.boat) { const [bx, by] = S.boat, x = Math.round(bx - 24 + Math.sin(t * 0.21) * 14), y = Math.round(by - 30 + Math.sin(t * 1.1) * 1); g.globalAlpha = 0.35; g.fillStyle = '#0a140e'; r(x + 4, y + 32, 40, 2); g.globalAlpha = 1; g.drawImage(boat(), x, y); g.globalCompositeOperation = 'lighter'; g.drawImage(glowOf('150,255,190', 15), x - 2, y + 1); g.globalCompositeOperation = 'source-over'; }
    // Snik's mule, the one that pulled the cart you stand in: an ear flicks, the tail swishes, it nods; on a meadow it grazes; the
    // deeper the road leads, the less it likes it: uneasy in the second world, scared out of its wits in the third
    { const M = S.mule, md = S.mood, F = el ? 1 : 0, e = t % (md ? 2.3 : 5.3), ear = e < 0.14 || (e > 0.3 && e < 0.42) || (md === 1 && e > 1.2 && e < 1.7) ? 1 : 0, w = t % (md ? 1.9 : 3.7), tail = (w < 0.35 || (w > 0.7 && w < 1)) ? 1 : 0, nod = Math.sin(t * (md ? 1.7 : 0.9)) > 0.35 ? 1 : 0;
      let q = 0, jaw = 0, look = 0, shk = 0, dx = 0, dy = 0;
      if (S.graze) { const c = t % 15, u = c < 4 ? 0 : c < 4.9 ? (c - 4) / 0.9 : c < 12.6 ? 1 : c < 13.5 ? 1 - (c - 12.6) / 0.9 : 0; q = Math.round(u * 3) / 3; jaw = q === 1 ? ((c * 3.4) | 0) & 1 : c > 13.5 || c < 2.6 ? ((c * 2.6) | 0) & 1 : 0; } // (it tears at the grass, then chews with its head up)
      if (md === 1) { look = t % 4.4 > 3 ? 1 : 0; const c = t % 6.1; if (c < 0.45) dx = ((t * 22) | 0) & 1 ? 1 : 0; } // (now and then a shudder runs through it)
      else if (md > 1) { look = t % 1.5 > 0.8 ? 1 : 0; const c = t % 2.6; shk = ((t * 15) | 0) & 1; dx = 2 + (c < 1.5 ? shk : 0); if (t % 7.3 < 0.22) dy = -1; } // (its knees knock; it leans away on the rope)
      const v = muleOf(ear, q ? tail : tail, q ? 0 : nod, F, q, jaw, md, look, shk), x = Math.round(M[0] - 30) + dx, y = Math.round(M[1] - 53) + dy; g.fillStyle = '#000'; g.globalAlpha = 0.28; r(x + 12, y + 52 - dy, 40, 2); g.globalAlpha = 1;
      g.fillStyle = '#c8a870'; const x0 = S.rope[0], y0 = S.rope[1], x1 = x + v.rope[0], y1 = y + v.rope[1], sag = md > 1 ? 0.6 : 4 - q * 2; for (let i = 0; i <= 12; i++) { const u = i / 12; r(Math.round(x0 + (x1 - x0) * u), Math.round(y0 + (y1 - y0) * u + Math.sin(u * 3.14) * sag), 1, 1); } g.drawImage(v.c, x, y);
      if (S.graze) { g.fillStyle = S.tufts.length ? S.tufts[0][3] : '#6ba246'; for (let i = 0; i < 9; i++) r(x - 3 + i * 2 + (i & 1), y + 50 - (i % 3), 1, 4 + (i % 3)); if (q === 1 && jaw) { r(x + 6, y + 47, 1, 2); r(x + 9, y + 48, 2, 1); } } // (the grass at its nose, a blade or two between its lips)
      if (md) { const n = md > 1 ? 3 : 1; for (let i = 0; i < n; i++) { const per = md > 1 ? 1.1 : 3.2, c = (t + i * per / n) % per / Math.min(per, 0.8); if (c < 1) { const sx = x + 14 + i * 3 + c * 3, sy = y + 8 + i * 2 + c * c * 9 - c * 3; g.fillStyle = '#bfe6ff'; r(sx, sy, 1, 2); g.fillStyle = '#ffffff'; r(sx, sy, 1, 1); } } } } // (cold sweat)
    // the grass bends with the wind
    const wd = G.wind ? G.wind(t) : 1; for (const [x, y, h, col, ph] of S.tufts) { g.fillStyle = col; const b = Math.round((Math.sin(t * 1.8 + ph * 0.4 + x * 0.05) * 0.9 + (wd < 0 ? -0.4 : 0.4)) * (h > 5 ? 1.5 : 0.9)), h2 = h >> 1; r(x, y - h2, 1, h2); r(x + (b > 0 ? 1 : b < 0 ? -1 : 0) * (h2 > 2 ? 1 : 0), y - h2 - ((h - h2) >> 1), 1, (h - h2 + 1) >> 1); r(x + b, y - h, 1, (h - h2) >> 1 || 1); }
    // what drifts in the air
    const K = S.parts, Pn = S.p; for (let i = 0; i < Pn.length; i++) { const [a, b, sp, ph] = Pn[i];
      if (K === 'snow') { g.fillStyle = '#ffffff'; r((a * W + t * 7 * sp + Math.sin(t + ph) * 5) % W, (b * H + t * 13 * sp) % H, sp > 1 ? 2 : 1, sp > 1 ? 2 : 1); }
      else if (K === 'ember') { g.fillStyle = i & 1 ? '#ff9a3a' : '#ffd070'; g.globalAlpha = 0.45 + 0.5 * Math.sin(t * 5 + ph); if (g.globalAlpha > 0.1) r((a * W + Math.sin(t * 0.9 + ph) * 12 + t * 6) % W, H - ((b * H + t * 11 * sp) % H), 1, 1); g.globalAlpha = 1; }
      else if (K === 'leaf') { if (i < 12) { g.fillStyle = i % 3 ? '#a4cc62' : '#f0d060'; r((a * W + t * 11 * sp) % W, S.HY * 0.6 + ((b * H + t * 6 * sp + Math.sin(t * 2 + ph) * 4) % (H - S.HY * 0.6)), 2, 1); } else if (i < 15) { const x = (a * W + Math.sin(t * 0.5 + ph) * 26 + W) % W, y = S.VB - 12 - b * 30 + Math.sin(t * 1.3 + ph) * 7, f = ((t * 8 + i) | 0) & 1; g.fillStyle = ['#ffffff', '#ffd23a', '#8ac8ff'][i % 3]; r(x - (f ? 2 : 1), y, f ? 2 : 1, 2); r(x + 1, y, f ? 2 : 1, 2); g.fillStyle = '#2a1a10'; r(x, y, 1, 2); } }
      else if (K === 'wisp') { if (i < 8) { const x = (a * W + Math.sin(t * 0.4 + ph) * 30 + W) % W, y = S.HY + b * (S.VB - S.HY) + Math.sin(t * 0.8 + ph) * 8; g.globalAlpha = 0.5 + 0.4 * Math.sin(t * 1.7 + ph); g.fillStyle = '#c8ffd8'; r(x, y, 2, 2); g.globalAlpha *= 0.45; r(x - 1, y - 1, 4, 4); g.globalAlpha = 1; } }
      else { const al = 0.5 + 0.5 * Math.sin(t * 1.6 + ph); if (al < 0.12) continue; g.globalAlpha = al; g.fillStyle = K === 'gold' ? '#ffe28a' : K === 'glint' ? '#ffffff' : '#a8ecff'; const x = (a * W + Math.sin(t * 0.5 + ph) * 16 + W) % W, y = K === 'gold' ? S.HY - 10 + b * (S.VB - S.HY + 8) + Math.sin(t + ph) * 5 : H - ((b * H + t * 3.4 * sp) % H); r(x, y, 1, 1); if (al > 0.7 && K !== 'spore') { g.globalAlpha = 0.35; r(x - 1, y, 3, 1); r(x, y - 1, 1, 3); } g.globalAlpha = 1; } }
    // lamps, furnaces and the lights strung over the camp
    g.globalCompositeOperation = 'lighter'; for (let i = 0; i < S.glow.length; i++) { const [x, y, q, rgb] = S.glow[i], R0 = Math.round(q), f = 0.62 + 0.14 * Math.sin(t * 6.1 + i * 2.1) + 0.1 * Math.sin(t * 11.7 + i); g.globalAlpha = f; g.drawImage(glowOf(rgb || S.glowC, R0), x - R0, y - R0); }
    for (let i = 0; i < S.twk.length; i++) { const [x, y, rgb] = S.twk[i]; g.globalAlpha = 0.5 + 0.35 * Math.sin(t * 2.2 + i * 1.9); g.drawImage(glowOf(rgb, 9), x - 9, y - 9); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  const shCache = {}, shadeOf = (c) => shCache[c] || (shCache[c] = G.Art.shade(c, -0.28));
  // the whole view; it is put together anew 24 times a second at most, and drawn from the finished picture in between
  function draw(c, L, stage, el, t) {
    const bi = Math.max(0, Math.min(LANDS.length - 1, stage | 0)), g = geo(L), key = start(g, bi, el); if (jobs.has(key)) step(key, 1e9); const S = kept.get(key); if (!S) return;
    const now = performance.now(); if (Math.abs(t - S.at) > 1 / 24 || t < S.at) { S.at = t; live(S, t); ms = ms * 0.95 + (performance.now() - now) * 0.05; }
    c.fillStyle = css(mix(LANDS[bi].gnd[0], '#0c0810', 0.45)); c.fillRect(0, S.H - 1, G.W, G.H - S.H + 1); c.fillRect(S.W - 1, 0, G.W - S.W + 1, S.H);
    const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(S.cv, 0, 0); c.imageSmoothingEnabled = sm;
  }
  const stats = () => ({ live: +ms.toFixed(3), builds: [...kept].map(([k, v]) => k + ' ' + Math.round(v.ms) + 'ms ' + v.sl.join('/')) });
  return { draw, prep, stats, hang, peak, fang, css, LANDS, oak, pine, dead, shroom, crystal, rock, house, tower, tent, wall, palisade, wheel, crate, barrel, sack, urn, chest, signpost, mule, WOOD, IRON, GOLD };
})();
