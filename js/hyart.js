// ===== WARCAMP — G.Hy: the hydra's way of painting, for every unit =====
// Nothing here is a canvas shape. Every part is a form with a height toward the viewer and a direction its surface faces, laid
// into plain arrays pixel by pixel; what belongs together melts together, the nearest skin wins, and at the end the whole
// figure is lit as one from the top left in nine clean tones of each colour. A dark line is drawn only where one part really
// passes in front of another, and one line round the outside; there is no grain, no soft edge and no in-between colour.
//   const S = G.Hy.sheet({ w, h, x, y, small })     w x h pixels, the feet at (x, y). small: a figure under ~34 px tall (thinner lines, shorter shadows)
//   S.save() restore() translate(x, y) rotate(a) scale(x, y)     as on a canvas; everything below is in those units
//   S.part(name, { z, far, kin })    what follows is one part: z how near you it is (px; parts under TH = 3.2 px apart melt or lie flush),
//                                    far: the far side (cooler, darker), kin: [names] it grows out of (melts into, no line between)
//   colours: '#rrggbb', or S.mat('#rrggbb', { tex, spec, far, bias, u, v }) for a surface:
//     tex: scale | belly | fur | hide | cloth | leather | mail | metal | bone | horn | wood | stone | leaf | feather | plate | glow
//   S.tube(pts, col, o)      a tapering limb, tail, neck, shaft: pts [x, y, r, z?], a smooth curve through them (o.raw: straight pieces).
//                            o.mk: how softly it melts into its own part (px, default 3; 0 not at all), o.belly: [col, v0] another colour on
//                            the underside beyond v0 (-1 back .. 1 belly), o.clip [cos, sin, x, y, from, lim, side] as the hydra's lips, o.on (below)
//   S.ball(x, y, rx, ry, rot, col, o)      a rounded mass;  S.tri(...) = S.poly
//   S.poly(pts, col, o)      a flat piece with bevelled edges (blade, plate, hoof): o.n [nx, ny] the way it faces, o.bevel 0..2 px, o.round: rounded across x
//   S.cloth(l0, r0, l1, r1, col, o)      hanging cloth, folds from the edge l0-r0 to the hem l1-r1: o.folds, o.sway (px at the hem), o.rag, o.deep
//   S.line(x0, y0, x1, y1, w, col, o)      under 1.45 px a row of whole pixels, else a thin tube;  S.path(pts, w, col, o)
//   S.dot(x, y, col, o)      one pixel in just that colour (an eye, a stud, a tooth): never shaded;  S.rect(x, y, w, h, col, o)
//   S.tint(fn(x, y), col) / S.ball(.., { paint: 1 })      a marking: recolours what is there and keeps its form and light (paint)
//   o.on: 1                  lies on whatever is there (a belt, a pad, a buckle), whatever its height; o.ink: 1 with a line round it; o.z lifts it
//   S.glow(x, y, r, col, a)  light laid over the finished picture;  S.spark(x, y, col)  a loose pixel over it, no outline
//   S.at(x, y) -> the sheet's own pixels;  S.done({ line, crop }) -> { c, ax, ay } the finished picture, cut to what is painted
//   G.Hy.stage3(V, k, o)   the same for the 8 ways (js/eight.js): S.p3(f, z, y) -> [x, y, depth]; S.tube3(pts [f, z, y, r], col, o), S.ball3([f, z, y], r | [rf, rz, ry], col, o), S.dot3
//   G.Hy.pen(S)            the old pens' calls (e r p l px er cap seg mus poly curve cloth) laid down this way, to bring an old painter over
//   G.Hy.ramp(col, far)    its nine tones;  G.Hy.mix, shade
//   G.Live                   how the hydra moves, for every unit: see the end of this file
(() => {
  const A = G.Art, SH = A.plain, PI = Math.PI, TAU = PI * 2, memo = new Map();
  const M = (k, fn) => { let v = memo.get(k); if (v === undefined) memo.set(k, v = fn()); return v; };
  const mix = (a, b, t) => M('m' + a + b + t, () => { const p = A.hex(a), q = A.hex(b); return '#' + p.map((v, i) => Math.max(0, Math.min(255, Math.round(v + (q[i] - v) * t))).toString(16).padStart(2, '0')).join(''); });
  const CI = (c) => M('#' + c, () => { const [r, g, b] = c[0] === '#' ? A.hex(c) : c.match(/[\d.]+/g).map(Number); return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; });
  // nine half tones of a colour: 0 deep shadow, 2 dark, 4 itself, 6 lit, 8 the brightest; shadows sink toward violet, lights warm toward cream (far: cooler and darker)
  const ramp = (c, far, hot) => M('R' + c + (far ? 1 : 0) + (hot ? 'h' : ''), () => { if (far) c = mix(SH(c, -0.2), '#1a2440', 0.16);
    const t = hot ? [mix(c, '#7a2004', 0.62), mix(c, '#c4540c', 0.34), c, mix(c, '#fffdf0', 0.45)] : [mix(SH(c, -0.5), '#1a0c2c', 0.24), mix(SH(c, -0.22), '#2a1846', 0.12), c, mix(SH(c, 0.24), '#fff0c0', 0.14)];
    const q = [...t, mix(t[3], '#fff6d0', 0.35)], o = new Uint32Array(9); for (let i = 0; i < 9; i++) o[i] = CI(i % 2 ? mix(q[i >> 1], q[(i >> 1) + 1], 0.5) : q[i >> 1]); return o; });
  const TEX = { scale: 1, belly: 2, fur: 3, hide: 4, cloth: 5, leather: 6, mail: 7, metal: 8, bone: 9, horn: 10, wood: 11, stone: 12, leaf: 13, feather: 14, plate: 15, glow: 16 };
  const TH = 3.2, EMPTY = -1e9;
  // the arrays a figure is laid into, used again from one to the next
  const F32 = ['H', 'X', 'Y', 'U', 'V', 'h', 'x', 'y', 'u', 'v'], pool = [];
  function take(n) { let b = null; for (let i = 0; i < pool.length; i++) if (pool[i].n >= n) { b = pool.splice(i, 1)[0]; break; } if (!b) { const m = Math.max(n, 4096); b = { n: m }; for (const k of F32) b[k] = new Float32Array(m); b.G = new Uint16Array(m); b.M = new Uint16Array(m); b.I = new Uint8Array(m); b.C = new Uint32Array(m); }
    b.H.fill(EMPTY, 0, n); b.G.fill(0, 0, n); b.I.fill(0, 0, n); return b; }
  const give = (b) => { if (pool.length < 6) pool.push(b); };
  const FLAT = 65535; // (a pixel in a colour of its own)

  function sheet(o) {
    const W = Math.max(3, Math.ceil(o.w)), Hh = Math.max(3, Math.ceil(o.h)), N = W * Hh, B = take(N), { H, X, Y, U, V, G: GR, M: MT, C, I, h: th, x: tx, y: ty, u: tu, v: tv } = B, small = !!o.small;
    const mats = [null], matI = new Map(), parts = [{ z: 0, far: 0, id: 0 }], names = {}, kin = [], glows = [], sparks = [], st = [], root = [];
    let m = [1, 0, 0, 1, o.x || 0, o.y || 0], P = parts[0], K = 1, ANG = 0, used = 0;
    const setK = () => { K = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1; ANG = Math.atan2(m[1], m[0]); };
    const px = (x, y) => m[0] * x + m[2] * y + m[4], py = (x, y) => m[1] * x + m[3] * y + m[5];
    const S = { w: W, h: Hh, small, save() { st.push(m.slice()); }, restore() { m = st.pop() || m; setK(); }, translate(x, y) { m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; }, scale(x, y = x) { m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; setK(); },
      rotate(a) { const c = Math.cos(a), s = Math.sin(a), [a0, b0, c0, d0] = m; m[0] = a0 * c + c0 * s; m[1] = b0 * c + d0 * s; m[2] = c0 * c - a0 * s; m[3] = d0 * c - b0 * s; setK(); }, at: (x, y) => [px(x, y), py(x, y)], get k() { return K; } };
    // ---------- surfaces and parts ----------
    S.mat = (c, q) => (q ? { c, q } : c);
    const matOf = (col) => { const q = col && col.q, c = q ? col.c : col, far = P.far || (q && q.far) ? 1 : 0, key = c + (far ? '~' : '') + (q ? (q.tex || '') + '|' + (q.spec || 0) + '|' + (q.bias || 0) + '|' + (q.u || 0) + '|' + (q.v || 0) + (q.hot ? 'h' : '') : ''); let i = matI.get(key); if (i === undefined) { i = mats.length; matI.set(key, i); mats.push({ c, r: ramp(c, far, q && q.hot), t: (q && TEX[q.tex]) || 0, spec: (q && q.spec) || 0, bias: (q && q.bias) || 0, u: (q && q.u) || 1, v: (q && q.v) || 1 }); } return i; };
    S.part = (name, q = {}) => { let i = names[name]; if (i === undefined) { i = parts.length; names[name] = i; parts.push({ id: i, kin: 0, z: 0, far: 0 }); root[i] = i; } P = parts[i]; if (q.z != null) P.z = q.z; if (q.far != null) P.far = q.far ? 1 : 0; if (q.kin) for (const n of [].concat(q.kin)) if (names[n] !== undefined) kin.push([i, names[n]]); return S; };
    root[0] = 0; const KIN = new Map(), same = (a, b) => { if (a === b) return true; const k = a < b ? a * 65536 + b : b * 65536 + a; let v = KIN.get(k); if (v === undefined) { v = false; const pa = parts[a], pb = parts[b]; for (const [p, q] of kin) if ((p === (pa.of || a) && q === (pb.of || b)) || (q === (pa.of || a) && p === (pb.of || b))) v = true; if (!pa.ink && !pb.ink && (pa.of || a) === (pb.of || b)) v = true; KIN.set(k, v); } return v; };
    const sub = () => { const i = parts.length; parts.push({ id: i, of: P.of || P.id, z: P.z, far: P.far, ink: 1 }); return i; }; // (a piece of a part with a line of its own round it)
    // ---------- laying a form down: th.. holds it, over the box x0..x1, y0..y1 ----------
    let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
    const box = (a, b, c, d) => { x0 = Math.max(1, Math.floor(a)); y0 = Math.max(1, Math.floor(b)); x1 = Math.min(W - 2, Math.ceil(c)); y1 = Math.min(Hh - 2, Math.ceil(d)); if (x1 < x0 || y1 < y0) return false; for (let y = y0; y <= y1; y++) th.fill(EMPTY, y * W + x0, y * W + x1 + 1); return true; };
    function lay(mi, q) { const g = q.ink ? sub() : P.id, pz = P.z + (q.z || 0), mk = q.mk == null ? (small ? 1.2 : 3) : q.mk, on = q.on || q.ink, lift = q.ink ? TH + 0.6 : 0.02, b2 = q.belly ? matOf(q.belly[0]) : 0, bv = q.belly ? q.belly[1] : 9, bd = q.bd, cp = q.clip;
      for (let y = y0; y <= y1; y++) for (let x = x0, j = y * W + x0; x <= x1; x++, j++) { let h = th[j]; if (h < -1e8) continue; if (cp) { const a = x + 0.5 - cp[2], b = y + 0.5 - cp[3]; if (a * cp[0] + b * cp[1] > cp[4] && (b * cp[0] - a * cp[1] - cp[5]) * cp[6] > 0) continue; }
        const h0 = H[j], there = h0 > -1e8; if (q.paint) { if (there && (q.paint === 2 || same(GR[j], g)) && MT[j] !== FLAT) MT[j] = mi; continue; }
        h += pz; let nx = tx[j], ny = ty[j], mm = mi; if (b2) { const v = bd ? nx * bd[0] + ny * bd[1] + Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * bd[2] : tv[j]; if (v > bv) mm = b2; }
        if (on) { if (there && !(q.own && !same(GR[j], P.id))) { if (q.under && h0 > h + q.under) continue; h = Math.max(h, h0 + lift); if (q.hug) { nx = nx * (1 - q.hug) + X[j] * q.hug; ny = ny * (1 - q.hug) + Y[j] * q.hug; } } else if (there || q.own) continue; }
        else if (there && mk > 0 && MT[j] !== FLAT && same(GR[j], g)) { const d = h - h0; if (d <= -mk) continue; if (d < mk) { const w = 0.5 + 0.5 * d / mk; H[j] = h0 + d * w + mk * w * (1 - w) * 0.6; X[j] += (nx - X[j]) * w; Y[j] += (ny - Y[j]) * w; if (w >= 0.5) { GR[j] = g; MT[j] = mm; U[j] = tu[j]; V[j] = tv[j]; } continue; } }
        else if (there && h <= h0) continue;
        H[j] = h; X[j] = nx; Y[j] = ny; U[j] = tu[j]; V[j] = tv[j]; GR[j] = g; MT[j] = mm; }
      used = 1; }
    // one straight tapering piece between two samples [x, y, r, z, L], round across
    function piece(a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, l = Math.sqrt(l2) || 1e-6, ux = dx / l, uy = dy / l, R = Math.max(a[2], b[2]), xa = Math.max(x0, Math.floor(Math.min(a[0], b[0]) - R - 0.5)), xb = Math.min(x1, Math.ceil(Math.max(a[0], b[0]) + R)), ya = Math.max(y0, Math.floor(Math.min(a[1], b[1]) - R - 0.5)), yb = Math.min(y1, Math.ceil(Math.max(a[1], b[1]) + R));
      for (let y = ya; y <= yb; y++) for (let x = xa, j = y * W + xa; x <= xb; x++, j++) { const ex0 = x + 0.5 - a[0], ey0 = y + 0.5 - a[1]; let t = l2 > 1e-9 ? (ex0 * dx + ey0 * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const r = a[2] + (b[2] - a[2]) * t, ex = ex0 - dx * t, ey = ey0 - dy * t, d2 = ex * ex + ey * ey, r2 = r * r; if (d2 >= r2) continue; const h = a[3] + (b[3] - a[3]) * t + Math.sqrt(r2 - d2); if (h <= th[j]) continue; th[j] = h; tx[j] = ex / r; ty[j] = ey / r; tv[j] = (ey * ux - ex * uy) / r; tu[j] = a[4] + l * t; } }
    // a smooth row of samples through points, on the sheet
    function samples(pts, raw) { const n = pts.length, q = [], Q = pts.map((p) => [px(p[0], p[1]), py(p[0], p[1]), Math.max(0.5, p[2] * K), (p[3] || 0) * K]); let L = 0; const put = (p) => { const e = q[q.length - 1]; if (e) L += Math.hypot(p[0] - e[0], p[1] - e[1]); p[4] = L; q.push(p); };
      if (raw || n < 3) { for (const p of Q) put(p.slice(0, 4)); return q; }
      for (let i = 0; i < n - 1; i++) { const p0 = Q[Math.max(0, i - 1)], p1 = Q[i], p2 = Q[i + 1], p3 = Q[Math.min(n - 1, i + 2)], d = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), c = Math.max(1, Math.min(14, Math.ceil(d / Math.max(1.4, Math.min(p1[2], p2[2]) * 0.6))));
        for (let j = i ? 1 : 0; j <= c; j++) { const t = j / c, t2 = t * t, t3 = t2 * t, f = (a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3); put([f(0), f(1), p1[2] + (p2[2] - p1[2]) * t, p1[3] + (p2[3] - p1[3]) * t]); } }
      return q; }
    S.tube = (pts, col, q = {}) => { const s = samples(pts, q.raw), mi = matOf(col); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of s) { a = Math.min(a, p[0] - p[2]); b = Math.min(b, p[1] - p[2]); c = Math.max(c, p[0] + p[2]); d = Math.max(d, p[1] + p[2]); } if (!box(a - 1, b - 1, c + 1, d + 1)) return s; if (s.length === 1) piece(s[0], s[0]); for (let i = 1; i < s.length; i++) piece(s[i - 1], s[i]); lay(mi, q); return s; }; // -> its samples [x, y, r, z, length] on the sheet (for spines, S.spines)
    S.ball = (x, y, rx, ry, rot, col, q = {}) => { const cx = px(x, y), cy = py(x, y), a = Math.max(0.5, rx * K), b = Math.max(0.5, ry * K), t = (rot || 0) + ANG, c = Math.cos(t), s = Math.sin(t), ex = Math.hypot(a * c, b * s), ey = Math.hypot(a * s, b * c), zr = (q.deep || 1) * Math.min(a, b); if (!box(cx - ex - 1, cy - ey - 1, cx + ex + 1, cy + ey + 1)) return;
      for (let yy = y0; yy <= y1; yy++) for (let xx = x0, j = yy * W + x0; xx <= x1; xx++, j++) { const dx = xx + 0.5 - cx, dy = yy + 0.5 - cy, p = (dx * c + dy * s) / a, r = (-dx * s + dy * c) / b, e = p * p + r * r; if (e >= 1) continue; const nz = Math.sqrt(1 - e); th[j] = nz * zr; const gx = p * c / a - r * s / b, gy = p * s / a + r * c / b, gz = nz / zr, l = Math.hypot(gx, gy, gz) || 1; tx[j] = gx / l; ty[j] = gy / l; tu[j] = p * a + 40; tv[j] = r; }
      lay(matOf(col), q); };
    const inside = (Q) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of Q) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } if (!box(a - 1, b - 1, c + 1, d + 1)) return null; return [a, b, c, d]; };
    function fill(Q, f) { const xs = []; let any = 0; for (let yy = y0; yy <= y1; yy++) { const yc = yy + 0.5; xs.length = 0; for (let i = 0, n = Q.length; i < n; i++) { const p = Q[i], r = Q[(i + 1) % n]; if ((p[1] <= yc) !== (r[1] <= yc)) xs.push(p[0] + (yc - p[1]) / (r[1] - p[1]) * (r[0] - p[0])); } xs.sort((p, r) => p - r);
        for (let i = 0; i + 1 < xs.length; i += 2) { let a = Math.max(x0, Math.ceil(xs[i] - 0.5)), b = Math.min(x1, Math.floor(xs[i + 1] - 0.5)); if (b < a) { if (xs[i + 1] - xs[i] < 0.35) continue; a = b = Math.max(x0, Math.min(x1, Math.floor((xs[i] + xs[i + 1]) / 2))); } for (let x = a; x <= b; x++) { f(yy * W + x, x, yy, xs[i], xs[i + 1]); any = 1; } } } return any; }
    S.poly = (pts, col, q = {}) => { const Q = pts.map((p) => [px(p[0], p[1]), py(p[0], p[1])]), b = inside(Q); if (!b) return; const n0 = q.n || [0, 0], bv = q.bevel == null ? 1 : q.bevel, z = q.h == null ? 1 : q.h * K, wx = Math.max(1, (b[2] - b[0]) / 2), mx = (b[0] + b[2]) / 2;
      const any = fill(Q, (j, x, y, l, r) => { th[j] = z; if (q.round) { const t = ((x + 0.5 - l) / Math.max(1, r - l) - 0.5) * 2 * q.round; tx[j] = Math.max(-0.95, Math.min(0.95, t + n0[0])); th[j] = z * Math.sqrt(Math.max(0.05, 1 - t * t)); } else tx[j] = n0[0]; ty[j] = n0[1]; tu[j] = y - b[1]; tv[j] = (x + 0.5 - mx) / wx; });
      if (!any) { const x = Math.floor((b[0] + b[2]) / 2), y = Math.floor((b[1] + b[3]) / 2); if (x >= x0 && x <= x1 && y >= y0 && y <= y1) { const j = y * W + x; th[j] = z; tx[j] = n0[0]; ty[j] = n0[1]; tu[j] = 0; tv[j] = 0; } }
      if (bv > 0) for (let y = y0; y <= y1; y++) for (let x = x0, j = y * W + x0; x <= x1; x++, j++) { if (th[j] < -1e8) continue; const up = th[j - W] < -1e8 || (bv > 1 && th[j - 2 * W] < -1e8), lf = th[j - 1] < -1e8, dn = th[j + W] < -1e8 || (bv > 1 && y < Hh - 2 && th[j + 2 * W] < -1e8), rt = th[j + 1] < -1e8; if (up || lf) { if (!(dn && rt)) { tx[j] = n0[0] - (lf ? 0.55 : 0.2); ty[j] = n0[1] - (up ? 0.62 : 0.25); } } else if (dn || rt) { tx[j] = n0[0] + (rt ? 0.6 : 0.2); ty[j] = n0[1] + (dn ? 0.62 : 0.25); } const l = Math.hypot(tx[j], ty[j]); if (l > 0.96) { tx[j] *= 0.96 / l; ty[j] *= 0.96 / l; } }
      lay(matOf(col), q); };
    S.tri = S.poly;
    S.rect = (x, y, w, h, col, q) => S.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], col, q);
    S.cloth = (l0, r0, l1, r1, col, q = {}) => { const f = q.folds || 3, sw = q.sway || 0, rag = q.rag == null ? 0.8 : q.rag, deep = q.deep == null ? 0.5 : q.deep, ph = q.phase || 0, L = [], R = [], n = 8; for (let i = 0; i <= n; i++) { const t = i / n, s = sw * t * t; L.push([l0[0] + (l1[0] - l0[0]) * t + s, l0[1] + (l1[1] - l0[1]) * t]); R.push([r0[0] + (r1[0] - r0[0]) * t + s, r0[1] + (r1[1] - r0[1]) * t]); }
      const A2 = L.map((p) => [px(p[0], p[1]), py(p[0], p[1])]), B2 = R.map((p) => [px(p[0], p[1]), py(p[0], p[1])]), Q = [...A2, ...B2.slice().reverse()], b = inside(Q); if (!b) return; const hem = [0.2, 1, 0.1, 0.8, 0.5, 0, 0.9, 0.3], T0 = (A2[0][1] + B2[0][1]) / 2, T1 = (A2[n][1] + B2[n][1]) / 2, X0 = (A2[0][0] + B2[0][0]) / 2, X1 = (A2[n][0] + B2[n][0]) / 2, len2 = (T1 - T0) ** 2 + (X1 - X0) ** 2 || 1, len = Math.sqrt(len2);
      fill(Q, (j, x, y) => { const t = Math.max(0, Math.min(1, ((y + 0.5 - T0) * (T1 - T0) + (x + 0.5 - X0) * (X1 - X0)) / len2)), i = Math.min(n - 1, (t * n) | 0), g = t * n - i, ax = A2[i][0] + (A2[i + 1][0] - A2[i][0]) * g, ay = A2[i][1] + (A2[i + 1][1] - A2[i][1]) * g, bx = B2[i][0] + (B2[i + 1][0] - B2[i][0]) * g, by = B2[i][1] + (B2[i + 1][1] - B2[i][1]) * g, ww = (bx - ax) ** 2 + (by - ay) ** 2 || 1, s = Math.max(0, Math.min(1, ((x + 0.5 - ax) * (bx - ax) + (y + 0.5 - ay) * (by - ay)) / ww));
        if (rag && t > 1 - (hem[(((x - Math.round(X0)) / 2 | 0) % 8 + 8) % 8] * rag * K) / len) return; const w = Math.sin((s * f + ph + 0.12 * Math.sin(t * 4)) * TAU) * deep * Math.sqrt(t + 0.05), nn = (s - 0.5) * 0.9 + w; tx[j] = Math.max(-0.92, Math.min(0.92, nn * ((bx - ax) / Math.sqrt(ww)))); ty[j] = Math.max(-0.35, Math.min(0.35, -0.2 + 0.35 * t)); th[j] = (1 - (s * 2 - 1) ** 2) * (q.bulge == null ? 2 : q.bulge) * K + w; tu[j] = t * len; tv[j] = s * 2 - 1; });
      lay(matOf(Object.assign({}, typeof col === 'string' ? { c: col, q: { tex: 'cloth' } } : col)), q); };
    // ---------- single pixels ----------
    const setFlat = (x, y, c, q) => { if (x < 1 || y < 1 || x > W - 2 || y > Hh - 2) return; const j = y * W + x, there = H[j] > -1e8; if (q && q.own && !(there && same(GR[j], P.id))) return; if (q && q.behind && there) return; let z = P.z + ((q && q.z) || 0) + 1; if (q && q.deep && there && H[j] > z) return; if (there) z = Math.max(z, H[j]); H[j] = z; if (!there) { X[j] = Y[j] = 0; } GR[j] = P.id; MT[j] = FLAT; C[j] = c; used = 1; };
    const flat = (col, tone) => { if (typeof col === 'number') return col; const mm = mats[matOf(col)]; return tone == null ? (P.far ? mm.r[4] : CI(mm.c)) : mm.r[tone]; };
    S.dot = (x, y, col, q) => setFlat(Math.floor(px(x, y) + 1e-4), Math.floor(py(x, y) + 1e-4), flat(col, q && q.tone), q);
    // a line of whole pixels, each once
    S.trace = (pts, f) => { let lx = 1e9, ly = 1e9; for (let i = 0; i < pts.length - 1; i++) { const ax = px(pts[i][0], pts[i][1]), ay = py(pts[i][0], pts[i][1]), bx = px(pts[i + 1][0], pts[i + 1][1]), by = py(pts[i + 1][0], pts[i + 1][1]), n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)))); for (let j = 0; j <= n; j++) { const x = Math.floor(ax + (bx - ax) * j / n), y = Math.floor(ay + (by - ay) * j / n); if (x === lx && y === ly) continue; lx = x; ly = y; f(x, y); } } };
    S.path = (pts, w, col, q = {}) => { if (w * K < 1.45) { if (q.paint) { const mi = matOf(col); S.trace(pts, (x, y) => { if (x < 1 || y < 1 || x > W - 2 || y > Hh - 2) return; const j = y * W + x; if (H[j] > -1e8 && MT[j] !== FLAT) MT[j] = mi; }); return; } const c = flat(col, q.tone); S.trace(pts, (x, y) => setFlat(x, y, c, q)); } else S.tube(pts.map((p) => [p[0], p[1], w / 2, p[2] || 0]), col, Object.assign({ on: 1, raw: 1 }, q)); };
    S.line = (ax, ay, bx, by, w, col, q) => S.path([[ax, ay], [bx, by]], w, col, q);
    // a row of small spines standing on the back of a tube (its samples s, from S.tube), from a to b (0..1 along it): one every st px, hh(t) px high; side: -1 the other side
    S.spines = (s, a, b, st0, hh, col, q = {}) => { const mi = matOf(col), r = mats[mi].r, L = s[s.length - 1][4], sd = q.side || 1; for (let d = a * L + st0 * 0.6; d < b * L; d += st0) { let i = 1; while (i < s.length - 1 && s[i][4] < d) i++; const p = s[i - 1], e = s[i], l = e[4] - p[4] || 1, t = (d - p[4]) / l, x = p[0] + (e[0] - p[0]) * t, y = p[1] + (e[1] - p[1]) * t, rr = p[2] + (e[2] - p[2]) * t, tx1 = (e[0] - p[0]) / l, ty1 = (e[1] - p[1]) / l, ux = ty1 * sd, uy = -tx1 * sd, hj = Math.max(1, hh((d - a * L) / ((b - a) * L || 1)));
        for (let h = 0; h < hj; h++) for (let w = 0; w < hj + 1 - h; w++) setFlat(Math.floor(x + ux * (rr + 0.2 + h) - tx1 * (w - 0.2 + h * 0.9)), Math.floor(y + uy * (rr + 0.2 + h) - ty1 * (w - 0.2 + h * 0.9)), r[h ? 6 : w ? 3 : 5], { behind: !q.over, z: p[3] }); } };
    S.tint = (fn, col, q = {}) => { const mi = matOf(col); for (let y = 1, j = W + 1; y < Hh - 1; y++, j += 2) for (let x = 1; x < W - 1; x++, j++) if (H[j] > -1e8 && MT[j] !== FLAT && (q.all || same(GR[j], P.id)) && fn(x + 0.5 - (o.x || 0), y + 0.5 - (o.y || 0), U[j], V[j])) MT[j] = mi; };
    S.glow = (x, y, r, col, a = 0.35) => { glows.push([px(x, y), py(x, y), r * K, col, a]); }; S.spark = (x, y, col, a = 1) => { sparks.push([Math.floor(px(x, y)), Math.floor(py(x, y)), col, a]); };
    S.solid = (x, y) => { const X2 = Math.floor(px(x, y)), Y2 = Math.floor(py(x, y)); return X2 >= 0 && Y2 >= 0 && X2 < W && Y2 < Hh && H[Y2 * W + X2] > -1e8; };
    S.pivot = () => m.slice();
    // another finished picture laid in as it is (a rider drawn on a sheet of its own): z: how near, line: keep its outline
    S.stamp = (f, x, y, q = {}) => { const g = f.c.getContext('2d'), w = f.c.width, h = f.c.height, d = new Uint32Array(g.getImageData(0, 0, w, h).data.buffer), ox = Math.round(px(x, y) - f.ax), oy = Math.round(py(x, y) - f.ay); for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { const v = d[yy * w + xx]; if (!(v >>> 24)) continue; const X2 = xx + ox, Y2 = yy + oy; if (X2 < 1 || Y2 < 1 || X2 > W - 2 || Y2 > Hh - 2) continue; const j = Y2 * W + X2, z = P.z + (q.z || 0) + 1; if (H[j] > z && !q.over) continue; H[j] = Math.max(z, H[j]); GR[j] = P.id; MT[j] = FLAT; C[j] = v; } used = 1; };
    // ---------- light, shadow, ink ----------
    const tone = (j) => { const mt = mats[MT[j]], nx = X[j], ny = Y[j], nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), lum = -0.42 * nx - 0.72 * ny + 0.55 * nz, u = U[j] / mt.u, v = V[j], k = mt.t; if (k === 16) return Math.max(3, Math.min(8, 4 + Math.round((nz - 0.45) * 7))); // (its own light: hottest in the middle)
      let t = lum < -0.42 ? 0 : lum < -0.14 ? 1 : lum < 0.1 ? 2 : lum < 0.3 ? 3 : lum < 0.8 ? 4 : lum < 0.92 ? 5 : 6;
      switch (k) {
        case 1: { const a = v * (1 + 0.25 * v * v) * (small ? 3.4 : 9 * mt.v) / 2.4 + 40, row = a | 0, c = (u + (row & 1) * 1.8) % 3.6, d = a - row; if (c < 1 && d > 0.45 && t > 1) t--; else if (c >= 2 && c < 3 && d < 0.45 && t > 3) t++; break; } // scales
        case 2: t = Math.max(0, t - (u % 3.4 < 1 ? 2 : 0) + (lum > -0.2 ? 1 : 0)); if (t > 6) t = 6; break; // belly plates
        case 3: { const row = (v * 4.5 * mt.v + 40) | 0, c = (u + row * 2.3) % 5.2; if (c < 1.6 && t > 1) t--; else if (c > 3 && c < 4.2 && t > 2 && t < 6) t++; break; } // fur: short strokes lying along the body
        case 5: if (lum > 0.72 && t < 5) t = 5; if (lum < 0 && t > 1) t--; break; // cloth: deeper folds
        case 6: if (lum > 0.86) t = 6; break; // leather: a dull shine
        case 7: { const X2 = j % W, Y2 = (j / W) | 0; t = Math.max(0, t + ((X2 + Y2) % 2 ? 1 : -1)); break; } // mail: rings
        case 8: t = lum < -0.5 ? 2 : lum < -0.2 ? 0 : lum < 0.16 ? 1 : lum < 0.4 ? 3 : lum < 0.7 ? 4 : lum < 0.86 ? 6 : 8; break; // polished metal: a hard shine, a dark band, light thrown back from below
        case 9: t = Math.min(8, t + (lum > 0.5 ? 1 : 0)); break; // bone, horn, claw
        case 10: t = Math.max(0, Math.min(8, t + (lum > 0.5 ? 1 : 0) - (u % 3.4 < 1 ? 1 : 0))); break; // ringed horn
        case 11: { const row = (v * 3 + 40) | 0; if ((row & 1) && t > 1 && (u + row * 5) % 9 < 7) t--; break; } // wood: grain along it
        case 12: { const X2 = j % W, Y2 = (j / W) | 0, f = Math.imul((X2 / 4) | 0, 73) ^ Math.imul(((Y2 + (((X2 / 4) | 0) & 1) * 2) / 4) | 0, 151); t = Math.max(0, Math.min(7, t + ((f >>> 2) % 5 === 0 ? 1 : (f >>> 3) % 4 === 0 ? -1 : 0))); break; } // stone: chipped facets
        case 13: if (Math.abs(v) < 0.14 && t > 1) t--; else if (((u + Math.abs(v) * 4) % 4) < 0.9 && t > 1) t--; break; // leaf: a rib and veins
        case 14: { const a = (u % 5) - Math.abs(v * 2.2 % 1 - 0.5) * 2; if (a > 0 && a < 1 && t > 1) t -= 1; break; } // feathers: rows of rounded tips
        case 15: t = Math.max(0, t + (lum > 0.62 ? 1 : 0) + (lum > 0.88 ? 1 : 0)); break; // painted or dull plate
        default: }
      return Math.max(0, Math.min(8, t + mt.bias + (mt.spec && lum > 0.9 ? mt.spec : 0))); };
    S.done = (q = {}) => { if (S._done) return S._done; const O = new Uint32Array(N), sh = small ? [-W - 1] : [-W - 1, -2 * W - 1, -2 * W - 2, -2 * W, -3 * W - 2], from = small ? W + 1 : 3 * W + 2, inkK = small ? 0.42 : 0.24;
      for (let j = from; j < N; j++) { const h = H[j]; if (h < -1e8) continue; const g = GR[j]; for (const s of sh) { const i = j + s; if (H[i] - h > TH && !same(g, GR[i])) { I[j] = 1; break; } } } // a part close behind another lies in its shadow
      for (let j = 0; j < N; j++) if (H[j] > -1e8) { if (MT[j] === FLAT) O[j] = C[j]; else { const t = tone(j); O[j] = mats[MT[j]].r[I[j] && mats[MT[j]].t !== 16 && t > 1 ? t - (small ? 1 : 2) : t]; } }
      // ink: the deeper of two parts takes a dark line of its own colour along the edge of the nearer
      const ink = []; for (let y = 1; y < Hh - 1; y++) for (let x = 1, j = y * W + 1; x < W - 1; x++, j++) { if (H[j] < -1e8 || MT[j] === FLAT) continue; const h = H[j] + TH, g = GR[j]; if ((H[j - 1] > h && !same(g, GR[j - 1])) || (H[j + 1] > h && !same(g, GR[j + 1])) || (H[j - W] > h && !same(g, GR[j - W])) || (H[j + W] > h && !same(g, GR[j + W]))) ink.push(j); }
      for (const j of ink) { const v = O[j]; O[j] = ((255 << 24) | ((((v >>> 16) & 255) * inkK + 9) << 16) | ((((v >>> 8) & 255) * (inkK - 0.02) + 3) << 8) | ((v & 255) * inkK + 6)) >>> 0; }
      // the outside: a warm rim along the top, a darker foot, one dark line all round
      const line = CI(q.line || o.line || '#130f16'), src = O.slice(), rim = q.rim == null ? 1 : q.rim, lift = (v, k, a, b, c) => ((255 << 24) | ((((v >>> 16) & 255) * (1 - k) + c * k) << 16) | ((((v >>> 8) & 255) * (1 - k) + b * k) << 8) | ((v & 255) * (1 - k) + a * k)) >>> 0;
      let bx0 = W, bx1 = 0, by0 = Hh, by1 = 0;
      for (let y = 0, i = 0; y < Hh; y++) for (let x = 0; x < W; x++, i++) { const u = y > 0 ? src[i - W] : 0, d = y < Hh - 1 ? src[i + W] : 0, l = x > 0 ? src[i - 1] : 0, r = x < W - 1 ? src[i + 1] : 0; if (src[i]) { if (rim && MT[i] !== FLAT) { if (!u || (!l && !(y > 0 && x > 0 && src[i - W - 1]))) O[i] = lift(src[i], 0.24 * rim, 255, 240, 200); else if (!d) O[i] = lift(src[i], 0.22 * rim, 16, 8, 22); } } else if (u || d || l || r) O[i] = line; else continue; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
      for (const [x, y, r] of glows) { bx0 = Math.min(bx0, Math.max(0, Math.floor(x - r))); bx1 = Math.max(bx1, Math.min(W - 1, Math.ceil(x + r))); by0 = Math.min(by0, Math.max(0, Math.floor(y - r))); by1 = Math.max(by1, Math.min(Hh - 1, Math.ceil(y + r))); } for (const [x, y] of sparks) if (x >= 0 && y >= 0 && x < W && y < Hh) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
      if (bx1 < bx0) { bx0 = by0 = 0; bx1 = by1 = 1; } if (q.crop === false) { bx0 = by0 = 0; bx1 = W - 1; by1 = Hh - 1; }
      const cw = bx1 - bx0 + 1, ch = by1 - by0 + 1, c = document.createElement('canvas'); c.width = cw; c.height = ch; const g2 = c.getContext('2d', { willReadFrequently: true }), im = g2.createImageData(cw, ch), I2 = new Uint32Array(im.data.buffer); for (let y = by0; y <= by1; y++) I2.set(O.subarray(y * W + bx0, y * W + bx1 + 1), (y - by0) * cw);
      // light in stepped rings of whole pixels (no soft fade)
      for (const [x, y, r, col, a] of glows) { const [cr, cg, cb] = A.hex(col), X0 = Math.max(0, Math.floor(x - r - bx0)), X1 = Math.min(cw - 1, Math.ceil(x + r - bx0)), Y0 = Math.max(0, Math.floor(y - r - by0)), Y1 = Math.min(ch - 1, Math.ceil(y + r - by0)); for (let yy = Y0; yy <= Y1; yy++) for (let xx = X0; xx <= X1; xx++) { const e = Math.hypot(xx + 0.5 + bx0 - x, yy + 0.5 + by0 - y) / r; if (e >= 1) continue; const k = a * (e < 0.34 ? 1 : e < 0.67 ? 0.6 : 0.3), i = yy * cw + xx, v = I2[i]; if (!(v >>> 24)) { I2[i] = ((Math.round(k * 200) << 24) | (cb << 16) | (cg << 8) | cr) >>> 0; continue; } if ((v >>> 24) < 255) { const al = Math.min(255, (v >>> 24) + Math.round(k * 120)); I2[i] = ((al << 24) | (v & 0xffffff)) >>> 0; continue; } I2[i] = ((255 << 24) | (Math.min(255, ((v >>> 16) & 255) + (cb - ((v >>> 16) & 255) * 0.35) * k) << 16) | (Math.min(255, ((v >>> 8) & 255) + (cg - ((v >>> 8) & 255) * 0.35) * k) << 8) | Math.min(255, (v & 255) + (cr - (v & 255) * 0.35) * k)) >>> 0; } }
      for (const [x, y, col, a] of sparks) { const X2 = x - bx0, Y2 = y - by0; if (X2 >= 0 && Y2 >= 0 && X2 < cw && Y2 < ch) I2[Y2 * cw + X2] = ((Math.round(a * 255) << 24) | (CI(col) & 0xffffff)) >>> 0; }
      g2.putImageData(im, 0, 0); give(B); S.off = [bx0, by0]; return (S._done = { c, ax: (o.x || 0) - bx0, ay: (o.y || 0) - by0 }); };
    // a point drawn at (x, y) in the finished picture's own pixels (faces, hands, ropes): after done()
    S.on = (x, y) => [x + (o.x || 0) - S.off[0], y + (o.y || 0) - S.off[1]];
    S.empty = () => !used; S.raw = { W, H: Hh, B, mats, FLAT, same };
    return S;
  }

  // ---------- the 8 ways ----------
  // V: the view (js/eight.js); k: art pixels to a design unit; o: { l, r, up, dn } room round the feet in design units
  const TILT = 0.34, dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm3 = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  function stage3(V, k, o) { const S = sheet({ w: (o.l + o.r) * k + 6, h: (o.up + o.dn) * k + 6, x: Math.round(o.l * k) + 3, y: Math.round(o.up * k) + 3, small: o.small, line: o.line }), c = V.c, s = V.s, n = norm3([s, c, TILT]); S.V = V; S.K = k;
    S.p3 = (f, z, y) => [(f * c - z * s) * k, (-y + (f * s + z * c) * TILT) * k, (f * n[0] + z * n[1] + y * n[2]) * k]; // (x, y on the picture; how near you, along the line of sight)
    S.dir = (f, z, y) => [f * c - z * s, -y * 0.94 + (f * s + z * c) * TILT, f * n[0] + z * n[1] + y * n[2]]; // (a direction, as seen: x, y, toward you)
    S.tube3 = (pts, col, q = {}) => { let bd = null; if (q.belly) { const m = pts.length, a = pts[Math.max(0, (m >> 1) - 1)], b = pts[Math.min(m - 1, (m >> 1) + 1)], t = norm3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), d = norm3([t[2], 0, -t[0] - 0.12]); bd = S.dir(d[0] * (t[0] < 0 ? -1 : 1), d[1], d[2] * (t[0] < 0 ? 1 : 1) > 0 && Math.abs(t[2]) < 0.8 ? -Math.abs(d[2]) : d[2]); } return S.tube(pts.map((p) => { const a = S.p3(p[0], p[1], p[2]); return [a[0], a[1], p[3] * k, a[2]]; }), col, bd ? Object.assign({ bd }, q) : q); };
    S.ball3 = (p, r, col, q = {}) => { const a = S.p3(p[0], p[1], p[2]), R = typeof r === 'number' ? [r, r, r] : r; S.ball(a[0], a[1], Math.hypot(R[0] * c, R[1] * s) * k, Math.hypot(R[2] * 0.94, R[0] * s * TILT, R[1] * c * TILT) * k, q.rot || 0, col, Object.assign({}, q, { z: a[2] + (q.z || 0), deep: q.deep || Math.hypot(R[0] * n[0], R[1] * n[1], R[2] * n[2]) / Math.min(Math.hypot(R[0] * c, R[1] * s), Math.hypot(R[2] * 0.94, R[0] * s * TILT, R[1] * c * TILT)) })); };
    S.dot3 = (p, col, q = {}) => { const a = S.p3(p[0], p[1], p[2]); S.dot(a[0] + (q.ox || 0), a[1] + (q.oy || 0), col, Object.assign({ deep: 1 }, q, { z: a[2] + (q.z == null ? 2 : q.z) })); };
    S.poly3 = (pts, col, q = {}) => { const Q = pts.map((p) => S.p3(p[0], p[1], p[2])), z = Q.reduce((a, p) => a + p[2], 0) / Q.length; let nn = q.n; if (!nn && pts.length > 2) { const e = pts.map((p) => S.dir(p[0], p[1], p[2])), a = [e[1][0] - e[0][0], e[1][1] - e[0][1], e[1][2] - e[0][2]], b = [e[2][0] - e[0][0], e[2][1] - e[0][1], e[2][2] - e[0][2]]; let v = norm3([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]); if (v[2] < 0) v = v.map((x) => -x); nn = [v[0] * 0.9, v[1] * 0.9]; } S.poly(Q, col, Object.assign({}, q, { z: z + (q.z || 0), n: nn })); };
    return S; }

  // ---------- the old pens, laid down this way ----------
  // Order counts there: what is drawn later lies on top. seg / mus / poly / cap with a contour (q > 0) become pieces with a line of their own;
  // without one they lie flush on what is under them. A bare e / p / r / l in one colour is a marking when it lies on a body and a shallow
  // form of its own where there is nothing yet. A painter brought over should drop its hand-made shadows and highlights: the light does them.
  function pen(S, o = {}) { const P = {}, ON = (q) => (q > 0 ? { ink: 1 } : { on: 1, hug: 0.35 }), tiny = (r) => r * S.k < 0.9;
    P.S = S; P.e = (x, y, rx, ry, c) => { if (tiny(Math.max(rx, ry))) S.dot(x, y, c); else S.ball(x, y, rx, ry, 0, c, { on: 1, hug: 0.6, deep: 0.5 }); };
    P.er = (x, y, rx, ry, rot, c) => (tiny(Math.max(rx, ry)) ? S.dot(x, y, c) : S.ball(x, y, rx, ry, rot, c, { on: 1, hug: 0.6, deep: 0.5 })); P.r = (x, y, w, h, c) => { const X = Math.round(x), Y = Math.round(y), w1 = Math.max(1, Math.round(w)), h1 = Math.max(1, Math.round(h)); if (w1 < 2 || h1 < 2) { for (let j = 0; j < h1; j++) for (let i = 0; i < w1; i++) S.dot(X + i, Y + j, c); } else S.rect(X, Y, w1, h1, c, { on: 1, hug: 0.6 }); };
    P.p = (pts, c) => S.poly(pts, c, { on: 1, hug: 0.3 }); P.l = (a, b, x, y, w, c) => S.line(a, b, x, y, w, c); P.px = (x, y, c) => S.dot(Math.round(x), Math.round(y), c);
    P.cap = (x1, y1, x2, y2, r1, r2, c) => S.tube([[x1, y1, r1], [x2, y2, r2]], c, { on: 1, hug: 0.2 }); P.seg = (a, b, r1, r2, c, q = 0) => S.tube([[a[0], a[1], r1], [b[0], b[1], r2]], c, ON(q));
    P.mus = (x, y, rx, ry, rot, c, q = 0) => S.ball(x, y, rx, ry, rot, c, ON(q)); P.poly = (pts, c, q = 0) => S.poly(pts, c, ON(q));
    P.curve = (x0, y0, x1, y1, x2, y2, w, c) => { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8, u = 1 - t; pts.push([u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2]); } S.path(pts, w, c); };
    P.cloth = (l0, r0, l1, r1, c, q = {}) => S.cloth(l0, r0, l1, r1, c, { folds: Math.max(1, Math.round((q.n || 6) / 2)), rag: q.rag, sway: (q.bow || 0) * 0.5, on: 1, ink: q.q ? 1 : 0 });
    return P; }

  G.Hy = { sheet, stage3, pen, ramp, mix, shade: SH, CI, TH, TILT };

  // ---------- how the hydra moves, for every unit ----------
  // Standing: a loop of its own, never still: breath, weight going from foot to foot, a look about, a blink; what hangs follows a
  // moment late. Striking: it draws back, holds, goes in within a twelfth of a second, bites down and shakes, and takes its time home.
  //   G.Live.idle(p) -> { t, br, sw, up, look, bl, late(d), n }     p.idle: 0..n-1 (p.in = n). t 0..1; br -1..1 breath (twice a loop); sw -1..1 weight, left to right;
  //                     look -1..1 the head turning, with rests; bl: 1 on the frames of a blink; late(d) -1..1: what hangs from it, d of a loop late
  //   G.Live.blow(p) -> { s, coil, hit, hold, home, sh }     p.s: 0..1 how far the blow has gone (the damage lands at 0.5). coil 0..1 drawn back, hit 0..1 out at full reach,
  //                     home 0..1 on the way back, sh: the shake while it holds
  const S1 = (v) => { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };
  function idle(p) { const n = p.in || 24, i = p.ii != null ? p.ii : typeof p.idle === 'number' ? p.idle : 0, t = (i % n) / n, a = t * TAU, L = [[0, 0], [0.12, 0], [0.2, 0.8], [0.42, 0.8], [0.52, -0.5], [0.68, -0.5], [0.8, 0], [1, 0]]; let k = 0; while (k < L.length - 2 && L[k + 1][0] <= t) k++; const q = S1((t - L[k][0]) / (L[k + 1][0] - L[k][0]));
    return { t, a, n, br: Math.sin(a * 2), sw: Math.sin(a + 0.6), up: 0.5 + 0.5 * Math.sin(a * 2), look: L[k][1] + (L[k + 1][1] - L[k][1]) * q, bl: Math.abs(t - 0.58) < 0.75 / n ? 1 : 0, late: (d) => Math.sin(a - d * TAU) }; }
  function blow(p) { const s = p.s != null ? p.s : p.k != null ? [0.06, 0.17, 0.28, 0.39, 0.5, 0.58, 0.69, 0.81, 0.93][Math.round(p.k)] || p.k / 8.6 : 0; if (p.s == null && p.k == null) return { s: 0, coil: 0, hit: 0, hold: 0, home: 1, sh: 0 };
    const coil = s < 0.42 ? S1(s / 0.26) : 1 - S1((s - 0.42) / 0.08), hit = s < 0.42 ? 0 : s < 0.5 ? 1 - Math.pow(1 - (s - 0.42) / 0.08, 2) : s < 0.66 ? 1 : 1 - S1((s - 0.66) / 0.34), hold = s >= 0.5 && s < 0.68 ? 1 : 0; return { s, coil, hit, hold, home: s < 0.66 ? 0 : S1((s - 0.66) / 0.34), sh: hold ? Math.sin(s * 90) : 0 }; }
  G.Live = { idle, blow, ease: S1 };
})();
