// ===== WARCAMP — turning: any unit seen from any heading, made from its own side-view art =====
// Every unit is drawn once, side on. This gives that drawing depth and looks at it from another heading, so a dragon
// flying down the field faces down it, and a turn swings through every angle in between instead of flipping.
//   G.Turn.view(f, q, src)   frame f from heading step q (-9..9, 10 degrees each: + toward you / down the field, - away / up it);
//                            src: a repainted copy of f.c (wounds), same size. -> { c, ax, ay } (cropped, cached)
//   G.Turn.maxOf(key)        how far (radians) a sprite may hold its heading off the side view
//   G.Turn.K                 how much a pixel of ground depth shows as screen height
// Depth comes from the layers a generator marks as it draws: G.Art.part(g, name, opts) (js/art.js) says "what I draw on
// this canvas from here on is <name>". Names and what they mean are in SPEC below. A generator that marks nothing still
// turns, as one rounded body, but not as far round.
(() => {
  const K = 0.5, STEP = Math.PI / 18, QMAX = 9;
  // z: which side it sits on, in body half-widths (+ near you, - the far side, 0 centred) · zp: plus so many px
  // zs: how round it is (1: as deep as it is tall) · t: most px deep either way · mirror: one drawing stands for both sides
  // out: a sheet that spreads sideways from its root (wings): px out per px along · slide: comes round to the middle of the
  // front as the body turns, keeping its width, just proud of what it rides on (a single eye, a chest emblem, a belt buckle)
  // pair: one of two eyes: it comes round to its own side of the face (r: the head's radius, px); with mirror, the one eye of a
  // profile stands for both · bill: looks the same from every side (a halo, a beholder's stalks); with slide, on the surface
  // Sparks and halos ('glow', 'halo') get no outline. The dark outline and contours drawn round a part are ink: they come off
  // or stay behind as it turns, and fresh ones go in where the turned parts end or overlap.
  const SPEC = {
    body: { zs: 0.85 }, torso: { zs: 1.15 }, robe: { zs: 1.05 }, neck: { zs: 0.9 }, head: { zs: 0.95 }, tail: { zs: 0.8 }, mane: { zs: 1.05 }, hat: { zs: 1 },
    legN: { z: 0.62, zs: 0.9 }, legF: { z: -0.62, zs: 0.9 }, armN: { z: 0.95, zs: 0.9 }, armF: { z: -0.95, zs: 0.9 },
    wingN: { z: 0.5, out: 0.8, t: 0.6 }, wingF: { z: -0.5, out: 0.8, t: 0.6 },
    horn: { zp: 2, z: 0.25, zs: 0.8, mirror: true }, ear: { zp: 2, z: 0.25, t: 1, mirror: true }, spine: { t: 1 }, cape: { zs: 1.1, t: 7 },
    weaponN: { z: 0.95, t: 0.8 }, weaponF: { z: -0.95, t: 0.8 }, shieldN: { z: 1.2, t: 0.8 }, shieldF: { z: -1.2, t: 0.8 }, flat: { t: 0.8 },
    eye1: { slide: true, t: 0.6 }, eyeN: { pair: 0.42, t: 0.6 }, eyeF: { pair: -0.42, t: 0.6 }, glow: { t: 2 }, saddle: { zs: 1.1 }, rider: { zs: 1.1 },
  };
  const OUT = (r, g, b) => r < 27 && g < 20 && b < 25;

  // distance to the edge of a mask, and at each pixel the radius of the biggest disc that covers it
  function radii(B0, w0, h0) { // (worked out inside the mask's own box: most layers are a small part of the picture)
    let x0 = w0, x1 = -1, y0 = h0, y1 = -1; for (let y = 0, i = 0; y < h0; y++) for (let x = 0; x < w0; x++, i++) if (B0[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const O = new Float32Array(w0 * h0), P = new Float32Array(w0 * h0); if (x1 < 0) return [O, P]; const w = x1 - x0 + 1, h = y1 - y0 + 1, B = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) B[y * w + x] = B0[(y + y0) * w0 + x + x0];
    const [D, R] = radii0(B, w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = (y + y0) * w0 + x + x0; O[j] = D[y * w + x]; P[j] = R[y * w + x]; } return [O, P];
  }
  function radii0(B, w, h) {
    const n = w * h, D = new Float32Array(n);
    for (let i = 0; i < n; i++) D[i] = B[i] ? 1e6 : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let v = D[i]; if (!v) continue;
      const l = x ? D[i - 1] + 1 : 1, u = y ? D[i - w] + 1 : 1, a = x && y ? D[i - w - 1] + 1.41 : 1.41, b = y && x < w - 1 ? D[i - w + 1] + 1.41 : 1.41; if (l < v) v = l; if (u < v) v = u; if (a < v) v = a; if (b < v) v = b; D[i] = v; }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; let v = D[i]; if (!v) continue; const e = x < w - 1, s = y < h - 1;
      const l = e ? D[i + 1] + 1 : 1, u = s ? D[i + w] + 1 : 1, a = e && s ? D[i + w + 1] + 1.41 : 1.41, b = s && x ? D[i + w - 1] + 1.41 : 1.41; if (l < v) v = l; if (u < v) v = u; if (a < v) v = a; if (b < v) v = b; D[i] = v; }
    const R = D.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, v = D[i]; if (v < 1.5) continue;
      if (x && y && x < w - 1 && y < h - 1 && (D[i - 1] >= v + 0.99 || D[i + 1] >= v + 0.99 || D[i - w] >= v + 0.99 || D[i + w] >= v + 0.99)) continue; // (its disc lies inside a neighbour's)
      const q = Math.ceil(v) - 1, v2 = v * v; for (let yy = Math.max(0, y - q); yy <= Math.min(h - 1, y + q); yy++) { const dy = yy - y, m = Math.floor(Math.sqrt(Math.max(0, v2 - dy * dy)) - 0.001), j0 = yy * w; for (let xx = Math.max(0, x - m); xx <= Math.min(w - 1, x + m); xx++) if (R[j0 + xx] < v) R[j0 + xx] = v; } }
    return [D, R];
  }

  // ---------- a frame as a solid: one row per painted pixel (its place, its depth, where its colour comes from) ----------
  const solids = new WeakMap();
  function solid(f) {
    let S = solids.get(f.c); if (S) return S;
    const c = f.c, w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, n = w * h;
    let OLC = 0xff100c14; const A = new Uint8Array(n), B = new Uint8Array(n); for (let i = 0; i < n; i++) A[i] = B[i] = d[i * 4 + 3] > 60 ? 1 : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!A[i] || !OUT(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])) continue; // the outline comes off; it goes back on after turning
      if (!x || !y || x === w - 1 || y === h - 1 || !A[i - 1] || !A[i + 1] || !A[i - w] || !A[i + w]) B[i] = 0; }
    const opt = (f._src && TUNE[f._src.key]) || {};
    let rec = null; try { rec = G.Art.record ? G.Art.record(f) : null; } catch (e) { rec = null; }
    // which layer shows at each pixel, topmost last; loose pixels go to a neighbour's layer
    const top = new Int16Array(n).fill(-1), L = rec && rec.length ? rec : [{ name: 'body', o: {}, px: null }];
    if (rec && rec.length) {
      L.forEach((l, k) => { for (let i = 0; i < n; i++) if ((l.px[i] >>> 24) > 110) top[i] = k; });
      // whatever colour finish() was given for the outline (dark, on the edge, painted by no part): it comes off, and goes back on in that colour after turning
      { const px = new Uint32Array(d.buffer), E = [], cn = new Map(); let best = 0, bc = 0;
        for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { if (!A[i] || top[i] >= 0 || (x && y && x < w - 1 && y < h - 1 && A[i - 1] && A[i + 1] && A[i - w] && A[i + w])) continue; E.push(i); const c = (cn.get(px[i]) || 0) + 1; cn.set(px[i], c); if (c > best) { best = c; bc = px[i]; } }
        if (best > E.length * 0.4 && best > 8) { OLC = bc; for (let i = 0; i < n; i++) if (top[i] < 0 && px[i] === bc) B[i] = 0; }
        for (const i of E) if (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2] < 150) B[i] = 0; }
      for (let pass = 0; pass < 4; pass++) { let left = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!B[i] || top[i] >= 0) continue; const v = x && top[i - 1] >= 0 ? top[i - 1] : x < w - 1 && top[i + 1] >= 0 ? top[i + 1] : y && top[i - w] >= 0 ? top[i - w] : y < h - 1 && top[i + w] >= 0 ? top[i + w] : -1; if (v >= 0) top[i] = v; else left++; } if (!left) break; }
      for (let i = 0; i < n; i++) if (B[i] && top[i] < 0) top[i] = 0;
    } else for (let i = 0; i < n; i++) if (B[i]) top[i] = 0;
    const NB = [1, -1, w, -w];
    // each layer's own mask (the parts of it hidden under later layers too) and its roundness
    const M = L.map((l, k) => { const m = new Uint8Array(n); for (let i = 0; i < n; i++) m[i] = top[i] === k || (l.px && (l.px[i] >>> 24) > 110 && (B[i] || top[i] >= 0)) ? 1 : 0; return m; });
    const sp = L.map((l) => Object.assign({}, SPEC[l.name] || SPEC.body, opt[l.name], l.o));
    const T = new Float32Array(n); let W = 0; const lay = [], cd32 = new Uint32Array(d.buffer), lum = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
    // parts of one name on one side are one mass (a belt drawn after the tome is still on the robe): they are as round as all of
    // it together, and of two that share a pixel only the last painted is kept
    const G1 = {}; L.forEach((l, k) => { const q = l.name + '|' + (sp[k].z || 0); (G1[q] = G1[q] || []).push(k); });
    const DR = [], LA = []; for (const ks of Object.values(G1)) { let u = M[ks[0]], la = null; if (ks.length > 1) { u = u.slice(); la = new Int16Array(n).fill(-1); for (const j of ks) { const m = M[j]; for (let i = 0; i < n; i++) if (m[i]) { u[i] = 1; la[i] = j; } } } const q = radii(u, w, h); for (const j of ks) { DR[j] = q; LA[j] = la; } }
    L.forEach((l, k) => { const s = sp[k], [D, R] = DR[k], Z = new Float32Array(n), cap = s.t != null ? s.t : 99, zs = (s.zs != null ? s.zs : 0.85) * (opt.zs || 1);
      for (let i = 0; i < n; i++) if (M[k][i]) { const r = R[i], q = D[i]; Z[i] = Math.min(cap, Math.max(0.5, zs * Math.sqrt(Math.max(0.2, q * (2 * r - q))))); if ((l.name === 'body' || l.name === 'torso' || l.name === 'robe') && Z[i] > W) W = Z[i]; }
      lay.push(Z); });
    if (opt.w) W *= opt.w; if (!W) W = 3; W = Math.max(1.2, W);
    // rows: X (from the anchor), H (screen y from the anchor), zc, t, colour pixel, raw colour (hidden pixels), slide
    let cnt = 0; L.forEach((l, k) => { let q = 0; for (let i = 0; i < n; i++) q += M[k][i]; cnt += q * (sp[k].mirror ? 2 : 1); });
    const X = new Float32Array(cnt), Y = new Float32Array(cnt), ZC = new Float32Array(cnt), TT = new Float32Array(cnt), PX = new Int32Array(cnt), RAW = new Uint32Array(cnt), SL = new Uint8Array(cnt), WG = new Int8Array(cnt), WL = [], SK = new Float32Array(cnt), P2 = new Int32Array(cnt), R2 = new Uint32Array(cnt), AI = new Uint8Array(cnt), OF = new Float32Array(cnt), BX = new Float32Array(cnt), BA = new Float32Array(cnt), DX = new Float32Array(cnt), DA = new Float32Array(cnt), ul = new Int16Array(n).fill(-1), MD = {}, mid = (k) => { const nm = L[k].name; if (MD[nm] != null) return MD[nm]; let a = 1e9, b = -1, c = 1e9, e = -1; L.forEach((o, j) => { if (o.name === nm) for (let i = 0; i < n; i++) if (M[j][i]) { const x = i % w; if (x < a) a = x; if (x > b) b = x; const y = (i / w) | 0; if (y < c) c = y; if (y > e) e = y; } }); MD[nm + '|y'] = (c + e) >> 1; return (MD[nm] = (a + b) / 2 + 0.5 - f.ax); }; // WG: which wing sheet a row belongs to (WL: its side, root height, root depth) · SK: how deep its skin goes (a pixel deep inside the body only ever shows its outer faces)
    let m = 0; const zt = new Float32Array(n); // zt: the surface below (what a sliding eye rides on)
    L.forEach((l, k) => { const s = sp[k], Z = lay[k], base = (s.z || 0) * W + (s.zp || 0) * Math.sign(s.z || 1); let rx = 0, ry = 0;
      if (s.out) { if (s.root) { rx = s.root[0]; ry = s.root[1]; } else { let by = -1; for (let i = 0; i < n; i++) if (M[k][i] && ((i / w) | 0) > by) by = (i / w) | 0; let sx = 0, q = 0; for (let x = 0; x < w; x++) if (M[k][by * w + x]) { sx += x; q++; } rx = sx / Math.max(1, q); ry = by; } WL.push([Math.sign(s.z || 1), ry - f.ay, base]); }
      const la = LA[k], mk = M[k], D0 = DR[k][0], ink = l.px && !s.pair && !s.slide && !s.bill && l.name !== 'glow', loose = l.name === 'glow' || l.name === 'halo', rides = s.pair || s.slide || s.bill;
      for (let i = 0; i < n; i++) { if (!mk[i] || (la && la[i] !== k)) continue; const x = i % w, y = (i / w) | 0; let zc = base, t = Z[i];
        if (s.out) zc += Math.sign(s.z || 1) * s.out * Math.max(0, Math.hypot(x - rx, y - ry) - (s.free || 0));
        const seen = top[i] === k && B[i];
        for (let mi = 0; mi < (s.mirror ? 2 : 1); mi++) { let mn = t; if (t > 1.2 && x && y && x < w - 1 && y < h - 1) { let v = mk[i - 1] ? Z[i - 1] : 0; if (v < mn) mn = v; v = mk[i + 1] ? Z[i + 1] : 0; if (v < mn) mn = v; v = mk[i - w] ? Z[i - w] : 0; if (v < mn) mn = v; v = mk[i + w] ? Z[i + w] : 0; if (v < mn) mn = v; } SK[m] = t - mn + 1.1; X[m] = x + 0.5 - f.ax; Y[m] = y - f.ay; ZC[m] = mi ? -zc : zc; if (s.out) WG[m] = WL.length; TT[m] = t; PX[m] = i; RAW[m] = seen ? 0 : l.px ? (l.px[i] | 0xff000000) >>> 0 : 0; P2[m] = i; R2[m] = RAW[m];
          if (ink && D0[i] < 2) { // (the dark contour round a part is ink, not skin: from well round, its edge takes the colour just inside it)
             const c0 = lum(seen ? cd32[i] : l.px[i]); if (c0 < 200) { let bj = -1, bl = c0 * 1.35 + 12; for (let q = 0; q < 4; q++) { const j = i + NB[q]; if (j < 0 || j >= n || !mk[j] || D0[j] <= D0[i]) continue; const v = lum(top[j] === k && B[j] ? cd32[j] : l.px[j]); if (v > bl) { bl = v; bj = j; } } if (bj >= 0) { P2[m] = bj; R2[m] = top[bj] === k && B[bj] ? 0 : (l.px[bj] | 0xff000000) >>> 0; } } }
          if (loose) AI[m] = 1; if (rides) { SL[m] = s.pair ? 2 : s.bill ? (s.slide ? 4 : 3) : 1; SK[m] = s.pair ? s.pair * (s.r || 3) * (mi ? -1 : 1) : 0; ZC[m] = SL[m] === 3 ? 0 : Math.max(1, zt[i]); R2[m] = 0; OF[m] = X[m] - mid(k); X[m] -= OF[m]; const u = ul[i]; if (u >= 0) { const D0 = DR[u][0]; let a = x, b = x; while (a > 0 && D0[y * w + a - 1]) a--; while (b < w - 1 && D0[y * w + b + 1]) b++; BX[m] = (a + b + 1) / 2 - f.ax; BA[m] = (b - a + 1) / 2; const q = mid(k), my = MD[l.name + '|y']; if (my !== y) { a = b = Math.max(0, Math.min(w - 1, Math.round(q + f.ax - 0.5))); if (!D0[my * w + a]) a = b = x; while (a > 0 && D0[my * w + a - 1]) a--; while (b < w - 1 && D0[my * w + b + 1]) b++; } DX[m] = (a + b + 1) / 2 - f.ax; DA[m] = (b - a + 1) / 2; } } m++; } }
      for (let i = 0; i < n; i++) if (M[k][i] && !s.slide && !s.pair && !s.bill) { zt[i] = Math.max(zt[i], base + Z[i]); ul[i] = k; }
    });
    S = { w, h, n: m, X, Y, ZC, TT, SK, PX, RAW, SL, P2, R2, AI, OF, BX, BA, DX, DA, OLC, WG, WL, elev: elevOf(m, Y, ZC, WG, WL), W, col: new Uint32Array(d.buffer.slice(0)), layers: L.length, named: !!(rec && rec.length) }; solids.set(f.c, S); if (f._lay) f._lay = null; return S;
  }

  // how high the wings stand in a frame: the angle of the near wing's middle above its shoulder
  function elevOf(n, Y, ZC, WG, WL) { let h = 0, z = 0, q = 0; for (let i = 0; i < n; i++) { const l = WG[i] && WL[WG[i] - 1]; if (!l || l[0] < 0) continue; h += l[1] - Y[i]; z += Math.abs(ZC[i] - l[2]); q++; } return q ? Math.atan2(h / q, z / q + 0.01) : null; }

  // ---------- the solid seen from a heading ----------
  const cols = new WeakMap(); let zb = new Float32Array(0), cb = new Uint32Array(0);
  function render(f, psi, src, fold) { // fold: the wings swung this much further round their shoulders (radians, + up): the beats between the drawn ones
    const S = solid(f), cs = Math.cos(psi), sn = Math.sin(psi), a = Math.abs(sn), ka = 1 - a, { X, TT, SK, SL, AI, OF, BX, BA, DX, DA } = S, PX = a > 0.6 ? S.P2 : S.PX, RAW = a > 0.6 ? S.R2 : S.RAW; let { Y, ZC } = S;
    if (fold && S.WL.length) { const cf = Math.cos(fold), sf = Math.sin(fold); Y = Y.slice(); ZC = ZC.slice(); for (let i = 0; i < S.n; i++) { const l = S.WG[i] && S.WL[S.WG[i] - 1]; if (!l) continue; const dh = l[1] - Y[i], dz = (ZC[i] - l[2]) * l[0]; Y[i] = l[1] - (dh * cf + dz * sf); ZC[i] = l[2] + (dz * cf - dh * sf) * l[0]; } }
    let col = S.col; if (src && src !== f.c) { col = cols.get(src); if (!col) cols.set(src, (col = new Uint32Array(src.getContext('2d').getImageData(0, 0, S.w, S.h).data.buffer))); }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < S.n; i++) { const z = Math.abs(ZC[i]) + TT[i], sx = X[i] * cs, ex = z * a + Math.abs(OF[i]), sy = Y[i] + K * (X[i] * sn), ey = K * z * (cs + ka) + (SL[i] ? K * BA[i] : 0); if (sx - ex < x0) x0 = sx - ex; if (sx + ex > x1) x1 = sx + ex; if (sy - ey < y0) y0 = sy - ey; if (sy + ey > y1) y1 = sy + ey; }
    const ox = 3 - Math.floor(x0), oy = 3 - Math.floor(y0), w = Math.ceil(x1) + ox + 4, h = Math.ceil(y1) + oy + 4, n = w * h;
    if (zb.length < n) { zb = new Float32Array(n * 1.5 | 0); cb = new Uint32Array(zb.length); }
    zb.fill(-1e9, 0, n); cb.fill(0, 0, n);
    const sg = Math.sign(sn) || 1, st = a > 0.6 ? 0.5 : a > 0.3 ? 0.8 : 1;
    for (let i = 0; i < S.n; i++) {
      let c = col[PX[i]]; if ((c >>> 24) < 60) { if (!RAW[i]) continue; } // (a hole knocked out of a wounded copy)
      if (RAW[i]) c = RAW[i]; const soft = (c >>> 24) < 200; // (soft light: only where nothing solid is)
      const t = TT[i]; let zc = ZC[i], xx = X[i], bias = 0; let off = 0, down = 0; if (SL[i] === 3) off = OF[i]; else if (SL[i]) { off = OF[i] * (SL[i] === 4 ? 1 : sn > 0 ? cs + (1 - cs) * 0.85 : cs); if (sn > 0 || SL[i] === 4) { const zs = zc; zc = zc * ka + SK[i] * a; bias = BX[i] * sn + Math.hypot(BA[i] * sn, zs * cs) + 1 + 1.5 * a - (xx * sn + zc * cs); down = ((DX[i] + DA[i] * sg) - xx) * a * sn; } else { zc += 0.4; bias = OF[i] * sn; } }
      const hy = Y[i], c2 = dark(c, 0.86), r = RAW[i] ? 0.9 : 1, cF = r < 1 ? dark(c, r) : c;
      const sk = SL[i] === 2 ? 9 : SK[i], in0 = -t + sk, in1 = t - sk, ax = xx * cs + ox + off, ad = xx * sn, lim = -t * 0.35, cD = r < 1 ? dark(c2, r) : c2, cA = AI[i] ? ((cF & 0xffffff) | 0xfe000000) >>> 0 : 0, kz = K * (cs - ka), y0 = hy + K * (ad + down) + oy + 0.5, kk = -hy * 0.03 + bias + ad;
      for (let z = -t; ; z += st) { if (z > in0 && z < in1) z = in1; if (z > t) z = t; const zz = zc + z, px = (ax - zz * sn) | 0, dep = kk + zz * cs, j = ((y0 + kz * zz) | 0) * w + px;
        if (soft) { if (!cb[j]) cb[j] = cF; } else if (dep > zb[j]) { zb[j] = dep; cb[j] = cA || (z * sg < lim && t > 1 ? cD : cF); }
        if (z >= t) break; }
    }
    // pinholes, then the outline
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const j = y * w + x; if (cb[j]) continue; const l = cb[j - 1], q = cb[j + 1], u = cb[j - w], b = cb[j + w]; if ((l && q && (l >>> 24) > 254 && (q >>> 24) > 254) || (u && b && (u >>> 24) > 254 && (b >>> 24) > 254)) { const v = l && q ? l : u; zb[j] = -2e9; cb[j] = v; } }
    // seen well round, most of the drawn contours are out of sight: specks where a steep side shows what is behind it are
    // closed, and a crease goes in where one part stands in front of another
    if (a > 0.3) { const kc = 1 - 0.5 * a, th = Math.max(3, S.W * 0.6), cr = [];
      for (let y = 1; y < h - 1; y++) for (let x = 1, j = y * w + 1; x < w - 1; x++, j++) { const z = zb[j]; if (z < -1e8) continue; const l = zb[j - 1], q = zb[j + 1], u = zb[j - w], b = zb[j + w], z2 = z + 2.2;
        if (l > z2 && q > z2) { cb[j] = cb[j - 1]; zb[j] = l; } else if (u > z2 && b > z2) { cb[j] = cb[j - w]; zb[j] = u; } else if ((l > z + th || q > z + th || u > z + th) && (cb[j] >>> 24) > 254) cr.push(j); }
      for (const j of cr) cb[j] = dark(cb[j], kc) | 0xff000000; }
    let bx0 = w, bx1 = 0, by0 = h, by1 = 0; const out = new Uint32Array(cb.subarray(0, n)), OL = S.OLC;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const j = y * w + x; if (!cb[j] || (cb[j] >>> 24) < 200) { if (!((cb[j - 1] >>> 24) > 254 || (cb[j + 1] >>> 24) > 254 || (cb[j - w] >>> 24) > 254 || (cb[j + w] >>> 24) > 254)) { if (!cb[j]) continue; } else out[j] = OL; } if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
    const cw = Math.max(1, bx1 - bx0 + 1), ch = Math.max(1, by1 - by0 + 1), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d', { willReadFrequently: true }), im = new ImageData(cw, ch), e = new Uint32Array(im.data.buffer);
    for (let y = 0; y < ch; y++) e.set(out.subarray((y + by0) * w + bx0, (y + by0) * w + bx0 + cw), y * cw);
    g.putImageData(im, 0, 0); return { c: cv, ax: ox - bx0, ay: oy - by0, px: cw * ch };
  }
  const dark = (c, k) => (c & 0xff000000) | (((c >>> 16) & 255) * k << 16) | (((c >>> 8) & 255) * k & 0xff) << 8 | ((c & 255) * k & 0xff);

  // ---------- cache: views are made the first time they are seen, a few milliseconds' worth a frame; the oldest go first ----------
  const views = new Map(); let ids = new WeakMap(), nid = 0, area = 0, spent = 0, tick = -1; const AREA = 14e6; // (px kept: about 55 MB at the very most)
  const idOf = (c) => { let i = ids.get(c); if (!i) ids.set(c, (i = ++nid)); return i; };
  const BUDGET = 3; // ms of new views in one drawn frame (past that a unit shows its nearest view for a moment)
  function view(f, q, src, fl, fold) { // fl: 0, or which in-between wingbeat (1, 2), fold: its angle
    q = Math.max(-QMAX, Math.min(QMAX, q | 0)); fl = fl | 0; if ((!q && !fl) || !f || !f.c) return null;
    const base = idOf(src || f.c) * 1024 + 10 + fl * 20, k = base + q; let v = views.get(k);
    if (v) { views.delete(k); views.set(k, v); return v; }
    if (tick !== G.time) { tick = G.time; spent = 0; }
    if (spent > BUDGET) { for (let d = 1; d <= 3; d++) for (const s of [Math.sign(-q) * d, Math.sign(q) * d]) { const o = q + s; if ((o === 0 && !fl) || Math.abs(o) > QMAX) continue; const n = views.get(base + o); if (n) return n; }
      if (src && src !== f.c) { const n = views.get(idOf(f.c) * 1024 + 10 + fl * 20 + q); if (n) return n; } } // (a fresh wound can wait a frame)
    if (!solids.has(f.c) && spent > 2) { if (jobs.length < 60) jobs.push([f, q]); return q ? LEAN : null; } // (its solid isn't made yet and this frame has done enough: a quick slant of the side view stands in for a moment)
    const t0 = performance.now(); v = keep(k, render(f, q * STEP, src, fold)); spent += performance.now() - t0; return v;
  }
  // the wing swing from one drawn beat to the other, a quarter of it (radians), or 0 if its wings aren't marked or not ready
  const folds = new WeakMap();
  function foldOf(S) { let v = folds.get(S); if (v != null) return v; if (!S.fly || !solids.has(S.fly[0].c) || !solids.has(S.fly[1].c)) return 0; const a = solid(S.fly[0]).elev, b = solid(S.fly[1]).elev; v = a == null || b == null ? 0 : Math.max(0, Math.min(0.75, (a - b) / 4)); folds.set(S, v); return v; }
  // where the wings stand (W: +1 as drawn up, -1 as drawn down, a little past either for a deep beat) as a drawn frame (0 up,
  // 1 down) and how far its wings are swung from there. Bigger wings are cut into finer steps, so a long slow beat is as
  // smooth as a quick one. fl names the step for the cache
  const wingO = { i: 0, fl: 0, fold: 0 };
  function wing(S, W) { const fd = foldOf(S); wingO.i = W >= 0 ? 0 : 1; wingO.fl = 0; wingO.fold = 0; if (!fd) return wingO;
    const L = S.fly[0].c.width, dw = L > 120 ? 2 / 11 : L > 70 ? 2 / 9 : L > 40 ? 2 / 7 : 0.4, k = Math.floor(W / dw), w = (k + 0.5) * dw, d = w - (wingO.i ? -1 : 1);
    if (Math.abs(d) > 0.01) { wingO.fold = d * 2 * fd; wingO.fl = 1 + ((k + 20) % 40); } return wingO; }
  const LEAN = { lean: true };
  function keep(k, v) { views.set(k, v); area += v.px; for (const [ok, ov] of views) { if (area < AREA) break; views.delete(ok); area -= ov.px; } return v; }
  // ---------- getting ready: while you place your units (and in any idle moment of the fight) the solids and commonest views
  // of everyone on the field are made in small slices, so nothing is made for the first time in the thick of it ----------
  let jobs = [], seen = new Set(), run = 0;
  const QS = [2, -2, 4, -4, 1, -1, 3, -3, 5, -5, 6, -6, 7, -7, 8, -8];
  function prewarm(sprs) {
    for (const [S, key] of sprs) { if (!S || seen.has(S)) continue; seen.add(S); const fr = [...(S.walk || []), ...(S.fly ? S.fly.slice(0, 2) : []), ...(S.atk || []), ...(S.shoot ? [S.shoot] : []), ...(S.fly ? S.fly.slice(2) : []), ...(S.flyShoot || []), ...(S.throw || []), ...Object.values(S.atkV || {}).flat(), ...Object.values(S.flyAtkV || {}), ...(S.block ? S.block.flat() : [])];
      const lim = Math.round(maxOf(key) / STEP); for (const f of fr) jobs.push([f, 0]); jobs.push({ 2: 1.5, tw: S, lim }); for (const q of QS) if (Math.abs(q) <= lim) for (const f of (S.fly ? S.fly.slice(0, 2) : []).concat(S.walk)) jobs.push([f, q, 1]); }
    for (const [S, key] of sprs) if (S && S.fly && !S._flapQ) { Object.defineProperty(S, '_flapQ', { value: 1 }); const lim = Math.round(maxOf(key) / STEP); for (const q of [0, 1, -1, 2, -2, 3, -3, 4, -4]) if (Math.abs(q) <= lim) for (let W = -1.3; W < 1.31; W += 0.09) jobs.push([S.fly[W >= 0 ? 0 : 1], q, 2, W, S]); } // the in-between wingbeats
    jobs.sort((a, b) => (a[2] || 0) - (b[2] || 0)); pump();
  }
  function work(until) { while (jobs.length && performance.now() < until) { const j = jobs.shift(); if (j.tw) { G.Art.makeTween(j.tw); const w = G.Art.tween(j.tw); if (w && j.lim) for (const q of QS) if (Math.abs(q) <= j.lim) for (let i = 1; i < 8; i += 2) jobs.push([w[i], q, 3]); continue; } let [f, q] = j, fl = 0, fd = 0; if (!f || !f.c) continue; if (!q && !j[4]) { solid(f); continue; }
    if (j[4]) { if (!foldOf(j[4])) continue; const o = wing(j[4], j[3]); if (!o.fl && !q) continue; f = j[4].fly[o.i]; fl = o.fl; fd = o.fold; } // (a step of the wingbeat)
    const k = idOf(f.c) * 1024 + 10 + fl * 20 + q; if (!views.has(k) && area < AREA * 0.8) keep(k, render(f, q * STEP, null, fd)); } }
  function pump() { if (run || !jobs.length) return; run = 1; const go = (dl) => { run = 0; const b = dl && dl.timeRemaining ? Math.min(8, dl.timeRemaining()) : 4; if (b > 1.5) work(performance.now() + b - 1); pump(); };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 400 }); else setTimeout(go, 30); }
  // per sprite: G.Turn.set('key' or [keys], { max, zs, w, <layer>: {...} }). max: degrees off the side view it may hold (52
  // for a sprite with no marked layers; 80 suits one whose limbs, wings and head are marked); zs: rounder or flatter all
  // over; w: how far out its limbs and gear sit; a layer name: that layer's settings for this sprite
  const TUNE = {};
  const set = (keys, o) => { for (const k of [].concat(keys)) TUNE[k] = Object.assign(TUNE[k] || {}, o); };
  const maxOf = (key) => ((TUNE[key] && TUNE[key].max) || 52) * Math.PI / 180;
  G.Turn = { set, foldOf, wing, view, render, solid, maxOf, prewarm, K, STEP, SPEC, flush: () => { views.clear(); area = 0; seen = new Set(); jobs = []; }, stats: () => ({ views: views.size, area, jobs: jobs.length }) };
})();
