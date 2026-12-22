// ===== WARCAMP — turning: any unit seen from any heading, made from its own side-view art =====
// Every unit is drawn once, side on. This gives that drawing depth and looks at it from another heading, so a dragon
// flying down the field faces down it, and a turn swings through every angle in between instead of flipping.
//   G.Turn.view(f, q, src)   frame f from heading step q (-9..9, 10 degrees each: + toward you / down the field, - away / up it);
//                            src: a repainted copy of f.c (wounds), same size. -> { c, ax, ay } (cropped, cached)
//   G.Turn.wing(S, W, f, L, m)  where the wings of sprite S are in the beat, as { fl, fold } for view(f, q, src, fl, fold); m: how its
//                            legs hang (0 trailing on the wing, 1 thrown forward to strike or land, 2 dangling: climbing, hovering)
//   G.Turn.reach(S)          pictures of a flyer at the top, middle and bottom of a beat, side on (how much room it takes)
//   G.Turn.maxOf(key)        how far (radians) a sprite may hold its heading off the side view
//   G.Turn.K                 how much a pixel of ground depth shows as screen height
// Depth comes from the layers a generator marks as it draws: G.Art.part(g, name, opts) (js/art.js) says "what I draw on
// this canvas from here on is <name>". Names and what they mean are in SPEC below. A generator that marks nothing still
// turns, as one rounded body, but not as far round.
// In flight the wings are lifted off the drawing and spread out to either side of the body (FLAP and wings below).
(() => {
  const K = 0.5, STEP = Math.PI / 18, QMAX = 9;
  // z: which side it sits on, in body half-widths (+ near you, - the far side, 0 centred) · zp: plus so many px
  // zs: how round it is (1: as deep as it is tall) · t: most px deep either way · mirror: one drawing stands for both sides
  // out: a sheet that spreads sideways from its root (wings): px out per px along · slide: comes round to the middle of the
  // front as the body turns, keeping its width, just proud of what it rides on (a single eye, a chest emblem, a belt buckle)
  // pair: one of two eyes: it comes round to its own side of the face (r: the head's radius, px); with mirror, the one eye of a
  // profile stands for both · bill: looks the same from every side (a halo, a beholder's stalks); with slide, on the surface
  // under: an arm that never lies over the head, neck or face, however the body is turned (2: nor over the chest and belly)
  // lead: px a head slung low in front of a great hump stands further out ahead of it than drawn (only for what hides what)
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
  const HEADS = /^(head|neck|hat|ear|horn|eye1|eyeN|eyeF)$/, TRUNK = /^(torso|body|robe)$/; // (what an arm marked 'under' stays behind; also horns and ears drawn as small wings: mirrored ones, or marked top)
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
  let solids = new WeakMap();
  function solid(f) {
    let S = solids.get(f.c); if (S) return S;
    const c = f.c, w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, n = w * h;
    let OLC = 0xff100c14; const A = new Uint8Array(n), B = new Uint8Array(n); for (let i = 0; i < n; i++) A[i] = B[i] = d[i * 4 + 3] > 60 ? 1 : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!A[i] || !OUT(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])) continue; // the outline comes off; it goes back on after turning
      if (!x || !y || x === w - 1 || y === h - 1 || !A[i - 1] || !A[i + 1] || !A[i - w] || !A[i + w]) B[i] = 0; }
    const opt = (f._src && TUNE[f._src.key]) || {};
    let rec = null; try { rec = G.Art.record ? G.Art.record(f) : null; } catch (e) { rec = null; }
    const backs = rec ? rec.filter((l) => l.name === 'wingTop') : []; if (backs.length) rec = rec.filter((l) => l.name !== 'wingTop'); // ('wingTop': the back of the near wing, noted beside its inside: only sheets(), below, wants it)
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
    // a flying frame: its wings are not part of the solid (they are spread and beaten by wings(), below)
    const FW = flapOf(f), isW = FW ? L.map((l) => !l.o.mirror && (l.name === 'wingN' || l.name === 'wingF') && (l.o.out || 0) > 0.8) : null; if (FW && isBase(f)) sheets(f, L, isW, top, B, d, backs);
    // each layer's own mask (the parts of it hidden under later layers too) and its roundness
    const M = L.map((l, k) => { const m = new Uint8Array(n); for (let i = 0; i < n; i++) m[i] = top[i] === k || (l.px && (l.px[i] >>> 24) > 110 && (B[i] || top[i] >= 0)) ? 1 : 0; return m; });
    const sp = L.map((l) => Object.assign({}, SPEC[l.name] || SPEC.body, opt[l.name], l.o));
    const T = new Float32Array(n); let W = 0; const lay = [], cd32 = new Uint32Array(d.buffer), lum = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
    // parts of one name on one side are one mass (a belt drawn after the tome is still on the robe): they are as round as all of
    // it together, and of two that share a pixel only the last painted is kept
    const G1 = {}; L.forEach((l, k) => { const q = l.name + '|' + (sp[k].z || 0); (G1[q] = G1[q] || []).push(k); });
    const DR = [], LA = []; for (const ks of Object.values(G1)) { let u = M[ks[0]], la = null; if (ks.length > 1) { u = u.slice(); la = new Int16Array(n).fill(-1); for (const j of ks) { const m = M[j]; for (let i = 0; i < n; i++) if (m[i]) { u[i] = 1; la[i] = j; } } } const q = radii(u, w, h); for (const j of ks) { DR[j] = q; LA[j] = la; } }
    L.forEach((l, k) => { if (FW && isW[k]) M[k].fill(0); const s = sp[k], [D, R] = DR[k], Z = new Float32Array(n), cap = s.t != null ? s.t : 99, zs = (s.zs != null ? s.zs : 0.85) * (opt.zs || 1);
      for (let i = 0; i < n; i++) if (M[k][i]) { const r = R[i], q = D[i]; Z[i] = Math.min(cap, Math.max(0.5, zs * Math.sqrt(Math.max(0.2, q * (2 * r - q))))); if ((l.name === 'body' || l.name === 'torso' || l.name === 'robe') && Z[i] > W) W = Z[i]; }
      lay.push(Z); });
    if (opt.w) W *= opt.w; if (!W) W = 3; W = Math.max(1.2, W);
    // rows: X (from the anchor), H (screen y from the anchor), zc, t, colour pixel, raw colour (hidden pixels), slide
    let cnt = 0; L.forEach((l, k) => { let q = 0; for (let i = 0; i < n; i++) q += M[k][i]; cnt += q * (sp[k].mirror ? 2 : 1); });
    const X = new Float32Array(cnt), Y = new Float32Array(cnt), ZC = new Float32Array(cnt), TT = new Float32Array(cnt), PX = new Int32Array(cnt), RAW = new Uint32Array(cnt), SL = new Uint8Array(cnt), SK = new Float32Array(cnt), P2 = new Int32Array(cnt), R2 = new Uint32Array(cnt), LK = FW ? new Uint8Array(cnt) : null, LX = FW ? new Float32Array(cnt) : null, AI = new Uint8Array(cnt), OF = new Float32Array(cnt), BX = new Float32Array(cnt), BA = new Float32Array(cnt), DX = new Float32Array(cnt), DA = new Float32Array(cnt), UN = sp.some((s) => s.under) ? new Uint8Array(cnt) : null, LD = sp.some((s) => s.lead) ? new Float32Array(cnt) : null, ul = new Int16Array(n).fill(-1), MD = {}, mid = (k) => { const nm = L[k].name; if (MD[nm] != null) return MD[nm]; let a = 1e9, b = -1, c = 1e9, e = -1; L.forEach((o, j) => { if (o.name === nm) for (let i = 0; i < n; i++) if (M[j][i]) { const x = i % w; if (x < a) a = x; if (x > b) b = x; const y = (i / w) | 0; if (y < c) c = y; if (y > e) e = y; } }); MD[nm + '|y'] = (c + e) >> 1; return (MD[nm] = (a + b) / 2 + 0.5 - f.ax); }; // SK: how deep its skin goes (a pixel deep inside the body only ever shows its outer faces)
    let m = 0; const zt = new Float32Array(n); // zt: the surface below (what a sliding eye rides on)
    L.forEach((l, k) => { const s = sp[k], Z = lay[k], base = (s.z || 0) * W + (s.zp || 0) * Math.sign(s.z || 1); let rx = 0, ry = 0;
      if (s.out) { if (s.root) { rx = s.root[0]; ry = s.root[1]; } else { let by = -1; for (let i = 0; i < n; i++) if (M[k][i] && ((i / w) | 0) > by) by = (i / w) | 0; let sx = 0, q = 0; for (let x = 0; x < w; x++) if (M[k][by * w + x]) { sx += x; q++; } rx = sx / Math.max(1, q); ry = by; } }
      const la = LA[k], mk = M[k], D0 = DR[k][0], ink = l.px && !s.pair && !s.slide && !s.bill && l.name !== 'glow', loose = l.name === 'glow' || l.name === 'halo', rides = s.pair || s.slide || s.bill;
      for (let i = 0; i < n; i++) { if (!mk[i] || (la && la[i] !== k)) continue; const x = i % w, y = (i / w) | 0; let zc = base, t = Z[i];
        if (s.out) zc += Math.sign(s.z || 1) * s.out * Math.max(0, Math.hypot(x - rx, y - ry) - (s.free || 0));
        const seen = top[i] === k && B[i];
        for (let mi = 0; mi < (s.mirror ? 2 : 1); mi++) { let mn = t; if (t > 1.2 && x && y && x < w - 1 && y < h - 1) { let v = mk[i - 1] ? Z[i - 1] : 0; if (v < mn) mn = v; v = mk[i + 1] ? Z[i + 1] : 0; if (v < mn) mn = v; v = mk[i - w] ? Z[i - w] : 0; if (v < mn) mn = v; v = mk[i + w] ? Z[i + w] : 0; if (v < mn) mn = v; } SK[m] = t - mn + 1.1; if (LK) { LK[m] = k; LX[m] = x + 0.5 - f.ax; } X[m] = x + 0.5 - f.ax; Y[m] = y - f.ay; ZC[m] = mi ? -zc : zc; if (UN) UN[m] = s.under ? 2 + s.under : HEADS.test(l.name) || (/^wing/.test(l.name) && (s.mirror || s.top)) ? 2 : TRUNK.test(l.name) ? 1 : 0; if (LD) LD[m] = s.lead || 0; TT[m] = t; PX[m] = i; RAW[m] = seen ? 0 : l.px ? (l.px[i] | 0xff000000) >>> 0 : 0; P2[m] = i; R2[m] = RAW[m];
          if (ink && D0[i] < 2) { // (the dark contour round a part is ink, not skin: from well round, its edge takes the colour just inside it)
             const c0 = lum(seen ? cd32[i] : l.px[i]); if (c0 < 200) { let bj = -1, bl = c0 * 1.35 + 12; for (let q = 0; q < 4; q++) { const j = i + NB[q]; if (j < 0 || j >= n || !mk[j] || D0[j] <= D0[i]) continue; const v = lum(top[j] === k && B[j] ? cd32[j] : l.px[j]); if (v > bl) { bl = v; bj = j; } } if (bj >= 0) { P2[m] = bj; R2[m] = top[bj] === k && B[bj] ? 0 : (l.px[bj] | 0xff000000) >>> 0; } } }
          if (loose) AI[m] = 1; if (rides) { SL[m] = s.pair ? 2 : s.bill ? (s.slide ? 4 : 3) : 1; SK[m] = s.pair ? s.pair * (s.r || 3) * (mi ? -1 : 1) : 0; ZC[m] = SL[m] === 3 ? 0 : Math.max(1, zt[i]); R2[m] = 0; OF[m] = X[m] - mid(k); X[m] -= OF[m]; const u = ul[i]; if (u >= 0) { const D0 = DR[u][0]; let a = x, b = x; while (a > 0 && D0[y * w + a - 1]) a--; while (b < w - 1 && D0[y * w + b + 1]) b++; BX[m] = (a + b + 1) / 2 - f.ax; BA[m] = (b - a + 1) / 2; const q = mid(k), my = MD[l.name + '|y']; if (my !== y) { a = b = Math.max(0, Math.min(w - 1, Math.round(q + f.ax - 0.5))); if (!D0[my * w + a]) a = b = x; while (a > 0 && D0[my * w + a - 1]) a--; while (b < w - 1 && D0[my * w + b + 1]) b++; } DX[m] = (a + b + 1) / 2 - f.ax; DA[m] = (b - a + 1) / 2; } } m++; } }
      for (let i = 0; i < n; i++) if (M[k][i] && !s.slide && !s.pair && !s.bill) { zt[i] = Math.max(zt[i], base + Z[i]); ul[i] = k; }
    });
    S = { w, h, n: m, X, Y, ZC, TT, SK, PX, RAW, SL, P2, R2, AI, OF, BX, BA, DX, DA, UN, LD, OLC, flap: FW, LB: FW ? limbs(f, FW, L, M, LK, LX, Y) : null, W, col: new Uint32Array(d.buffer.slice(0)), layers: L.length, named: !!(rec && rec.length) }; solids.set(f.c, S); if (rec && G.trunkOf) G.trunkOf(f, rec); if (f._lay) f._lay = null; return S; // (its trunk is noted while the layers are at hand: weapons stuck in it, js/fx.js)
  }

  // ---------- in flight the rest of the body gives with the beat ----------
  // The trunk is what the wings lift; everything hung on it follows a little late: the neck gives so the head stays the steadier
  // end, the tail trails in a wave from root to tip, legs hang loose from the hip and again from the knee, feet last, and the
  // hems of robes and cloaks go with them. limbs() notes for every painted pixel what it hangs from (c) and how far along it is
  // (g: 0 at the root .. 1 at the tip); bent() sets them for one moment of the beat, in whole pixels so the drawing stays crisp.
  const RIDER = /^(saddle|torso|cape|pack|armN|armF|weaponN|weaponF)$/, HEADED = /^(head|neck|horn|ear|hat|halo|eye.*|mane)$/;
  function limbs(f, fw, L, M, LK, LX, Y) { const w = f.c.width, box = L.map((l, k) => { const m = M[k]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < m.length; i++) if (m[i]) { const x = i % w - f.ax, y = ((i / w) | 0) - f.ay; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < x0 ? null : [x0, x1 + 1, y0, y1 + 1]; });
    const up = !!fw.up, n = LK.length, c = new Uint8Array(n), g = new Float32Array(n), kind = new Uint8Array(L.length), uni = (re, to) => { let q = null; L.forEach((l, k) => { const b = box[k]; if (!b || k >= to || !re.test(l.name)) return; q = q ? [Math.min(q[0], b[0]), Math.max(q[1], b[1]), Math.min(q[2], b[2]), Math.max(q[3], b[3])] : b.slice(); }); return q; };
    let rd = L.length; if (!up && L.some((l) => l.name === 'torso')) { const r = L.findIndex((l) => RIDER.test(l.name)); if (r >= 0) rd = r; } // (what is painted from the saddle on is the rider: it sits on the trunk)
    const tl = uni(/^tail$/, rd), nk = uni(/^neck$/, rd), hd = uni(/^(head|horn)$/, rd), bd = uni(/^(body|torso|robe)$/, up ? 99 : rd) || [-5, 5, -10, 0], mid = (bd[0] + bd[1]) / 2, xt = tl ? tl[1] : -1e9, xn = nk ? Math.max(nk[0], mid) : hd ? Math.max(hd[0], mid) : 1e9, hx = Math.max(xn + 1, hd ? hd[1] : nk ? nk[1] : 0), hem = up ? uni(/^(robe|cape|mane)$/, 99) : null;
    // kinds: 1 along the spine (by x: behind xt the tail, ahead of xn the neck) · 2, 3 near, far leg · 4 a hem · 5 the head of upright folk · 6 their arms and what they hold · 7 their tail
    L.forEach((l, k) => { const nm = l.name; kind[k] = /^wing/.test(nm) && !l.o.mirror ? 0 : /^leg/.test(nm) && k < rd ? (nm === 'legF' ? 3 : 2) : up ? (nm === 'tail' ? 7 : /^(robe|cape)$/.test(nm) || (nm === 'mane' && hem && hem[3] - hem[2] > 9) ? 4 : HEADED.test(nm) ? 5 : /^(arm|weapon|shield)/.test(nm) ? 6 : 0) : k < rd ? 1 : nm === 'flat' ? 1 : 0; });
    const lg = {}; L.forEach((l, k) => { const b = box[k]; if (!b || (kind[k] !== 2 && kind[k] !== 3)) return; const q = lg[kind[k]]; lg[kind[k]] = q ? [Math.min(q[0], b[2]), Math.max(q[1], b[3])] : [b[2], b[3]]; });
    let leg = 0; for (const q of Object.values(lg)) leg = Math.max(leg, q[1] - q[0]);
    for (let i = 0; i < n; i++) { const t = kind[LK[i]]; if (!t) continue;
      if (t === 1 || t === 7) { const x = LX[i]; if (x < xt) { c[i] = 1; g[i] = Math.min(1, (xt - x) / Math.max(4, xt - tl[0])); } else if (t === 1 && x > xn) { c[i] = 5; g[i] = Math.min(1, (x - xn) / Math.max(4, hx - xn)) ** 1.15; } }
      else if (t === 2 || t === 3) { const q = lg[t]; c[i] = t; g[i] = Math.max(0, Math.min(1, (Y[i] - q[0]) / Math.max(3, q[1] - q[0]))); }
      else if (t === 4) { c[i] = 4; g[i] = Math.max(0, Math.min(1, (Y[i] - hem[2]) / Math.max(4, hem[3] - hem[2]))) ** 1.6; }
      else { c[i] = t; g[i] = 1; } }
    const fb = uni(/^(body|torso|robe)$/, up ? 99 : rd); let x0 = 1e9, x1 = -1e9; L.forEach((l, k) => { const b = box[k]; if (b && !/^wing/.test(l.name)) { x0 = Math.min(x0, b[0]); x1 = Math.max(x1, b[1]); } });
    return { c, g, up, leg, lg, hem: hem ? hem[3] - hem[2] : 0, tail: tl ? tl[1] - tl[0] : 0, neck: hx - xn, len: up ? Math.max(12, f.ay * 0.9) : x1 - x0, atk: !!(f._src && f._src.pose.atk), key: f._src && f._src.key, trunk: fb ? (fb[2] + fb[3]) / 2 : 0 }; }
  // one moment of the beat: w where the wings stand (+1 raised, -1 lowered), l: which way they are going (+1 down, -1 up, 0 held
  // out in a glide), m: how the legs are carried (wing() above). at(d): the beat as it was d half beats ago
  const LEGS = [[-0.38, -1.12, 0.14, 0.46, 1.24], [0.5, 0.42, 0.04, 0.1, 1.12], [0, -0.42, 0.16, 0.5, 1.3]]; // thigh, shin (slope: + ahead), how far each swings, and how far they are let down (they are painted drawn up)
  // A leg bends as one piece: row by row it slides along and down (sway(), below), and where two rows would part, or step more than
  // a pixel aside, the upper one is drawn again in between (REP: what else each row paints, [x, y, x, y ...]), so no line of what
  // lies behind ever shows through it and a slanting leg keeps its thickness
  let bx = new Float32Array(0), by = new Float32Array(0), br = new Uint16Array(0); const ONE = [0, 0]; let REP = [ONE];
  function sway(q, thigh, shin, down, lift, leg) { const n = Math.max(1, Math.round(q[1] - q[0])), X = [], Y = [], k0 = REP.length; for (let r = 0; r <= n; r++) { const g = r / n, a = Math.min(g, 0.5), b = Math.max(0, g - 0.5); X.push(Math.round(thigh * a + shin * b)); Y.push(Math.round(down * g - lift * leg * b)); }
    for (let r = 0; r <= n; r++) { const e = [0, 0]; if (r < n) { const gy = 1 + Y[r + 1] - Y[r], gx = X[r + 1] - X[r]; for (let j = 1; j < gy; j++) e.push(Math.round(gx * j / gy), j); if (gy > 0) for (let j = Math.sign(gx); Math.abs(j) < Math.abs(gx); j += Math.sign(gx)) if (gy === 1) e.push(j, 0); } REP.push(e); }
    return { X, Y, k0, n, y0: q[0] }; }
  function bent(S, w, l, m) { const B = S.LB, n = S.n, { X, Y } = S; if (bx.length < n) { bx = new Float32Array(n * 1.5 | 0); by = new Float32Array(bx.length); br = new Uint16Array(bx.length); } REP = [ONE];
    const s = Math.max(-1, Math.min(1, w / 1.25)), c = -l * Math.sqrt(Math.max(0, 1 - s * s)), at = (d) => (l ? c * Math.cos(Math.PI * d) + s * Math.sin(Math.PI * d) : 0.25 * s), amp = Math.max(1.4, Math.min(7.5, B.len * 0.045));
    const hd = amp * (B.up ? 0.3 : 0.62) * at(1.75) + (m === 1 && !B.up ? -amp * 0.35 : 0), ta = Math.max(1.5, Math.min(11, B.tail * 0.17)), td = m === 1 ? ta * 0.9 : m === 2 ? ta * 0.45 : 0, ar = amp * 0.32 * at(1.4), hm = B.hem * 0.17;
    const J = LEGS[m] || LEGS[0], lk = m === 1 && B.atk && /roc|hawk|eagle|phoenix/.test(B.key) ? 0.25 : 1, sw = B.up ? 0.75 : 1, leg = (z, d) => [(J[0] * lk + J[2] * sw * at(1.2 + d)) * z, (J[1] * lk * (B.up && m !== 1 ? 0.6 : 1) + J[3] * sw * at(1.55 + d)) * z], N = leg(B.leg, 0), F = leg(B.leg, 0.22), fN = 1 - Math.cos(N[1] / Math.max(1, B.leg)), fF = 1 - Math.cos(F[1] / Math.max(1, B.leg)), dn = B.leg * (J[4] - 1) * (lk < 1 ? 0 : B.up ? 0.3 : 1);
    const T = new Float32Array(33); for (let i = 0; i < 33; i++) { const g = i / 32; T[i] = Math.round(g ** 1.35 * (ta * at(1.2 + 0.6 * g) + td)); }
    const SN = B.lg[2] && sway(B.lg[2], N[0], N[1], dn, fN, B.leg), SF = B.lg[3] && sway(B.lg[3], F[0], F[1], dn, fF, B.leg);
    for (let i = 0; i < n; i++) { let x = X[i], y = Y[i]; br[i] = 0; const g = B.g[i]; switch (B.c[i]) {
      case 1: y += T[(g * 32) | 0]; break;
      case 5: y += Math.round(hd * g); break;
      case 6: y += Math.round(ar); break;
      case 2: case 3: { const q = B.c[i] === 2 ? SN : SF, r = Math.max(0, Math.min(q.n, Math.round(y - q.y0))); x += q.X[r]; y += q.Y[r]; br[i] = q.k0 + r; break; }
      case 4: x += Math.round(hm * g * (at(1.45) - (m === 0 ? 0.7 : 0.15))); break; }
      bx[i] = x; by[i] = y; }
  }

  // ---------- wings: spread out sideways from the shoulders, and beaten ----------
  // The art draws a wing in the picture's own plane, swept back along the body. In flight it is taken off, laid flat as a sheet
  // (s: px out along the wing from the shoulder, t: px across it, + the leading edge) and set on the body again pointing out to
  // its side, bent along its length, at whatever height the beat has it. The far wing is the near one mirrored.
  // FLAP: how each sprite carries its wings (per sprite: G.Turn.set(key, { flap: {...} })): up: the wings of upright folk, standing
  // up behind the shoulders like an angel's (else level, a bird's) · ax: which way the wing runs in the raised drawing (degrees, 0 right, 90 up;
  // default: toward its middle) · span, chord: longer, wider than drawn · hi, mid, lo: its height raised, held out in a glide and
  // lowered (degrees) · sweep: swept back · pitch: its leading edge tipped up · arch: how the inner part stands above the outer ·
  // lag: how far the tips trail the beat · z: how far out the shoulder is (body half-widths) · x, y: shoulder moved (px, + ahead, + down) ·
  // far: how much darker the far one is, side on · broad: the least of its breadth that ever shows · low: a second pair under the first, from this tier (a layer marked pair: 'low', or the same wings smaller)
  const FLAP = { up: false, ax: null, span: 1.15, chord: 1, hi: 56, mid: -4, lo: -36, sweep: 20, pitch: 6, arch: 12, lag: 22, z: 0.45, x: 0, y: 0, far: 0.1, broad: 0.32 };
  const flapOf = (f) => { const c = f && f._src; if (!c || !c.pose.wing) return null; const t = TUNE[c.key]; return (t && t.flap) || null; };
  const isBase = (f) => { const p = f._src.pose; return p.wing === 1 && !p.atk && !p.shoot && !p.atkVar && !p.unarmed; };
  const SHEETS = new Map(), sid = (f) => f._src.key + '|' + f._src.tier; // the wing sheets of a sprite: [{ c, w, h, px, ... }], the near side's
  function sheets(f, L, isW, top, B, d, backs) {
    const id = sid(f); if (SHEETS.has(id)) return; const w = f.c.width, h = f.c.height, cd = new Uint32Array(d.buffer), O = Object.assign({}, FLAP, flapOf(f)), out = [];
    L.forEach((l, k) => { if (!isW[k] || l.name !== 'wingN') return; const px = new Uint32Array(w * h), root = l.o.root; let n = 0, sx = 0, sy = 0;
      for (let i = 0; i < px.length; i++) { if ((l.px[i] >>> 24) <= 110) continue; px[i] = top[i] === k && B[i] ? (cd[i] | 0xff000000) >>> 0 : (dark(l.px[i], 0.94) | 0xff000000) >>> 0; n++; sx += i % w; sy += (i / w) | 0; }
      if (n < 6) return; const o = Object.assign({}, O, l.o.pair ? O[l.o.pair] : null, { pair: l.o.pair }), a = o.ax != null ? o.ax * Math.PI / 180 : Math.atan2(root[1] - sy / n, sx / n - root[0]), ux = Math.cos(a), uy = -Math.sin(a), nx = -uy, ny = ux; // (u: along it, n: toward its leading edge)
      let s0 = 1e9, s1 = -1e9; for (let i = 0; i < px.length; i++) if (px[i]) { const s = (i % w + 0.5 - root[0]) * ux + (((i / w) | 0) + 0.5 - root[1]) * uy; if (s < s0) s0 = s; if (s > s1) s1 = s; }
      const N = Math.max(3, Math.min(10, Math.round((s1 - s0) / 9))), ds = (s1 - s0 + 1) / N, lo = new Float32Array(N).fill(1e9), hi = new Float32Array(N).fill(-1e9), T = [];
      for (let i = 0; i < px.length; i++) if (px[i]) { const x = i % w + 0.5 - root[0], y = ((i / w) | 0) + 0.5 - root[1], s = (x * ux + y * uy - s0 + 0.5) / ds, t = x * nx + y * ny, k2 = Math.max(0, Math.min(N - 1, s | 0)); if (t < lo[k2]) lo[k2] = t; if (t > hi[k2]) hi[k2] = t; T.push(k2, s - k2, t, i); }
      for (let q = 0; q < N; q++) { lo[q] -= 1; hi[q] += 1; }
      const bk = backs && backs[out.length], back = bk ? px.map((v, i) => (!v ? 0 : (bk.px[i] >>> 24) > 110 ? (bk.px[i] | 0xff000000) >>> 0 : (dark(v, 0.8) | 0xff000000) >>> 0)) : null; // (its other face, pixel for pixel)
      out.push({ id: id + k, w, h, px, back, o, ux, uy, nx, ny, rx: root[0], ry: root[1], X: root[0] - f.ax, Y: root[1] - f.ay, s0: s0 - 0.5, ds, N, S: Math.max(1, s1), lo, hi, T: Float32Array.from(T), i: k }); });
    if (O.low && out.length && f._src.tier >= (O.low.tier || 1) && !out.some((q) => q.o.pair)) { const q = out[0], z = O.low.size || 0.68; out.push(Object.assign({}, q, { id: q.id + 'l', o: Object.assign({}, q.o, O.low, { span: q.o.span * z, chord: q.o.chord * z }) })); } // (a second, smaller pair under the first)
    SHEETS.set(id, out);
  }
  const sheetsOf = (f) => { const id = sid(f); if (!SHEETS.has(id)) { const S = G.Art.sprite(f._src.key, f._src.tier); if (S && S.fly) solid(S.fly[0]); if (!SHEETS.has(id)) SHEETS.set(id, []); } return SHEETS.get(id); };
  // the colours of a sheet, wounds and all: the raised frame bleeds the same way whichever frame is showing (src._w: js/fx.js woundOf)
  const bled = new WeakMap();
  function skinOf(sh, f, src, back) { const own = (back && sh.back) || sh.px, id = sh.id + (own === sh.back ? 'b' : ''), w = src && src !== f.c && src._w; if (!w || !G.woundOf) return own; const S = G.Art.sprite(f._src.key, f._src.tier), b = S && S.fly && S.fly[0].c; if (!b || b.width !== sh.w) return own;
    const c = G.woundOf(b, w[0], w[1], w[2]); if (c === b) return own; let m = bled.get(c); if (!m) bled.set(c, (m = {})); if (m[id]) return m[id];
    const a = new Uint32Array(b.getContext('2d').getImageData(0, 0, sh.w, sh.h).data.buffer), e = new Uint32Array(c.getContext('2d').getImageData(0, 0, sh.w, sh.h).data.buffer), px = own.slice(); for (let i = 0; i < px.length; i++) if (px[i] && e[i] !== a[i]) px[i] = (e[i] >>> 24) < 60 ? 0 : e[i]; return (m[id] = px); }
  // which face of a wing is toward you: its back (seen from above and behind) or its inside (from below and in front)
  function backOf(sh, sg, R) { if (!sh.back) return false; let t = 0; for (let i = 0; i < sh.N; i++) { const q = i * 6, r = q + 6; t += ((R[r] - R[q]) * (R[q + 4] + R[r + 4]) - (R[r + 1] - R[q + 1]) * (R[q + 3] + R[r + 3])) * (sh.hi[i] - sh.lo[i]); } return t * sg < 0; }
  // the beat: W +1.3 raised .. -1.3 lowered; how far the tips trail it, -1 (hanging, on the way up) .. +1 (bent up, driving down)
  const rad = Math.PI / 180;
  // how far the wings of upright folk are turned about their own length: about square to the way they face, but eased toward
  // whatever shows the broad of both wings best from this heading and at this height, so neither goes edge on for long
  function twist(e, sw, psi) { const cs = Math.cos(psi), sn = Math.sin(psi), se = Math.sin(e), ce = Math.cos(e), a = Math.sin(sw), b = Math.cos(sw); let A = 0, Q = 0;
    for (let d = 10; d <= 130; d += 10) { const p = d * rad, cp = Math.cos(p), sp = Math.sin(p); let m = 9;
      // (the sheet's normal, near side; the far side mirrors it)
      const D0 = -a, D1 = b * se, D2 = b * ce, q = -cp * a, c0 = cp - q * D0, c1 = sp * ce - q * D1, c2 = -sp * se - q * D2, l = Math.hypot(c0, c1, c2) || 1, n0 = (D1 * c2 - D2 * c1) / l, n1 = (D2 * c0 - D0 * c2) / l, n2 = (D0 * c1 - D1 * c0) / l;
      for (const g of [1, -1]) { const v = Math.abs(n0 * sn + g * n2 * cs + K * n1); if (v < m) m = v; }
      const w = Math.exp(-(((d - 75) / 30) ** 2)) * (m + 0.1) ** 2; A += w * d; Q += w; } return A / Q * rad; }
  function pin(sh, W, lag, psi) { // where a sheet's strips stand: for each cut across it a point [ahead, up, out] on its axis and the way its chord runs
    const o = sh.o, k = Math.max(-1, Math.min(1, W / 1.3)), e0 = k > 0 ? o.mid + (o.hi - o.mid) * k : o.mid + (o.mid - o.lo) * k, e = e0 * rad, up = Math.max(0, -lag), P = []; // (raised, held out, lowered)
    let X = 0, H = 0, O = 0; const p = (o.up ? twist(e, o.sweep * rad, psi) : o.pitch * rad) + (8 * up - 10 * Math.max(0, lag)) * rad, len = sh.S;
    for (let i = 0; i <= sh.N; i++) { const at = (q) => { const u = Math.max(0, sh.s0 + sh.ds * q) / len, b = u * u; return [e + (o.arch * (0.55 - 1.3 * u) * (0.5 + 0.5 * Math.cos(k * 1.2)) + o.lag * lag * b * 1.3) * rad, (o.sweep + (14 * up + 4 * Math.max(0, k)) * b) * rad]; };
      const [ea, sw] = at(i), cs = Math.cos(sw), sn = Math.sin(sw), ce = Math.cos(e), se = Math.sin(e), cp = Math.cos(p), sp = Math.sin(p);
      // the chord: ahead (and up, for upright folk), square to the wing
      const D = [-sn, cs * Math.sin(ea), cs * Math.cos(ea)]; let c = [cp, sp * ce, -sp * se]; const q = c[0] * D[0] + c[1] * D[1] + c[2] * D[2]; c = [c[0] - q * D[0], c[1] - q * D[1], c[2] - q * D[2]]; const l = o.chord / (Math.hypot(c[0], c[1], c[2]) || 1);
      if (!i) { X = -sn * sh.s0 * o.span; H = D[1] * sh.s0 * o.span; O = D[2] * sh.s0 * o.span; }
      P.push(X, H, O, c[0] * l, c[1] * l, c[2] * l);
      if (i < sh.N) { const [em, sm] = at(i + 0.5), g = sh.ds * o.span * (1 - 0.18 * up * Math.max(0, (i + 0.5) / sh.N - 0.3)); X -= Math.sin(sm) * g; H += Math.cos(sm) * Math.sin(em) * g; O += Math.cos(sm) * Math.cos(em) * g; } }
    return P;
  }

  // ---------- the solid seen from a heading ----------
  const cols = new WeakMap(); let zb = new Float32Array(0), cb = new Uint32Array(0), ub = new Uint8Array(0);
  function render(f, psi, src, beat) { // beat: where the wings are (wing(), below), for a flying frame
    const S = solid(f); if (S.flap) return winged(f, S, psi, src, beat); const p = paint(S, f, psi, src), v = finish(p); return v;
  }
  // the solid's pixels, with their depth, in cb / zb (w x h, the anchor at ox, oy)
  function paint(S, f, psi, src, lb) { // lb: [w, l, m], the moment of the beat its limbs are set for (bent(), above)
    if (lb && S.LB) bent(S, lb[0], lb[1], lb[2]); else lb = null;
    const cs = Math.cos(psi), sn = Math.sin(psi), a = Math.abs(sn), ka = 1 - a, { TT, SK, SL, AI, OF, BX, BA, DX, DA, ZC } = S, PX = a > 0.6 ? S.P2 : S.PX, RAW = a > 0.6 ? S.R2 : S.RAW, X = lb ? bx : S.X, Y = lb ? by : S.Y;
    let col = S.col; if (src && src !== f.c) { col = cols.get(src); if (!col) cols.set(src, (col = new Uint32Array(src.getContext('2d').getImageData(0, 0, S.w, S.h).data.buffer))); }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < S.n; i++) { const z = Math.abs(ZC[i]) + TT[i], sx = X[i] * cs, ex = z * a + Math.abs(OF[i]), sy = Y[i] + K * (X[i] * sn), ey = K * z * (cs + ka) + (SL[i] ? K * BA[i] : 0); if (sx - ex < x0) x0 = sx - ex; if (sx + ex > x1) x1 = sx + ex; if (sy - ey < y0) y0 = sy - ey; if (sy + ey > y1) y1 = sy + ey; }
    const ox = 3 - Math.floor(x0), oy = 3 - Math.floor(y0), w = Math.ceil(x1) + ox + 4, h = Math.ceil(y1) + oy + 4, n = w * h;
    if (zb.length < n) { zb = new Float32Array(n * 1.5 | 0); cb = new Uint32Array(zb.length); }
    zb.fill(-1e9, 0, n); cb.fill(0, 0, n);
    const sg = Math.sign(sn) || 1, st = a > 0.6 ? 0.5 : a > 0.3 ? 0.8 : 1;
    const UN = S.UN; let hb = null; if (UN) { if (ub.length < n) ub = new Uint8Array(zb.length); hb = ub; hb.fill(0, 0, n); } // (arms marked under go on last, and only where no head shows)
    for (let pass = UN ? 0 : 1; pass < 2; pass++) for (let i = 0; i < S.n; i++) { const un = UN ? UN[i] : 0; if (UN && (un > 2) !== (pass > 0)) continue;
      let c = col[PX[i]]; if ((c >>> 24) < 60) { if (!RAW[i]) continue; } // (a hole knocked out of a wounded copy)
      if (RAW[i]) c = RAW[i]; const soft = (c >>> 24) < 200; // (soft light: only where nothing solid is)
      const t = TT[i]; let zc = ZC[i], xx = X[i], bias = 0; let off = 0, down = 0; if (SL[i] === 3) off = OF[i]; else if (SL[i]) { off = OF[i] * (SL[i] === 4 ? 1 : sn > 0 ? cs + (1 - cs) * 0.85 : cs); if (sn > 0 || SL[i] === 4) { const zs = zc; zc = zc * ka + SK[i] * a; bias = BX[i] * sn + Math.hypot(BA[i] * sn, zs * cs) + 1 + 1.5 * a - (xx * sn + zc * cs); down = ((DX[i] + DA[i] * sg) - xx) * a * sn; } else { zc += 0.4; bias = OF[i] * sn; } }
      const hy = Y[i], c2 = dark(c, 0.86), r = RAW[i] ? 0.9 : 1, cF = r < 1 ? dark(c, r) : c;
      const rp = lb ? REP[br[i]] : ONE, sk = SL[i] === 2 ? 9 : SK[i], in0 = -t + sk, in1 = t - sk, ax = xx * cs + ox + off, ad = xx * sn, lim = -t * 0.35, cD = r < 1 ? dark(c2, r) : c2, cA = AI[i] ? ((cF & 0xffffff) | 0xfe000000) >>> 0 : 0, kz = K * (cs - ka), y0 = hy + K * (ad + down) + oy + 0.5, kk = -hy * 0.03 + bias + ad + (S.LD ? S.LD[i] * sn : 0);
      for (let e = 0; e < rp.length; e += 2) for (let z = -t; ; z += st) { if (z > in0 && z < in1) z = in1; if (z > t) z = t; const zz = zc + z, px = (ax + rp[e] - zz * sn) | 0, dep = kk + zz * cs, j = ((y0 + rp[e + 1] + kz * zz) | 0) * w + px;
        if (soft) { if (!cb[j]) cb[j] = cF; } else if (dep > zb[j] && (un < 3 || hb[j] < 5 - un)) { zb[j] = dep; if (UN && un < 3) hb[j] = un; cb[j] = cA || (z * sg < lim && t > 1 ? cD : cF); }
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
    return { w, h, ox, oy, OLC: S.OLC };
  }
  function finish({ w, h, ox, oy, OLC }) { // the outline goes on, and the picture is cut to size
    const n = w * h; let bx0 = w, bx1 = 0, by0 = h, by1 = 0; const out = new Uint32Array(cb.subarray(0, n)), OL = OLC;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const j = y * w + x; if (!cb[j] || (cb[j] >>> 24) < 200) { if (!((cb[j - 1] >>> 24) > 254 || (cb[j + 1] >>> 24) > 254 || (cb[j - w] >>> 24) > 254 || (cb[j + w] >>> 24) > 254)) { if (!cb[j]) continue; } else out[j] = OL; } if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
    const cw = Math.max(1, bx1 - bx0 + 1), ch = Math.max(1, by1 - by0 + 1), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d', { willReadFrequently: true }), im = new ImageData(cw, ch), e = new Uint32Array(im.data.buffer);
    for (let y = 0; y < ch; y++) e.set(out.subarray((y + by0) * w + bx0, (y + by0) * w + bx0 + cw), y * cw);
    g.putImageData(im, 0, 0); return { c: cv, ax: ox - bx0, ay: oy - by0, px: cw * ch };
  }
  // a flying frame: its body (kept, with its depth, so a beat of the wings costs only the wings) and the wings set on it
  const bodies = new Map(); let barea = 0; const BAREA = 2.4e6; let ib = new Uint8Array(0);
  function winged(f, S, psi, src, beat) {
    const md = beat == null ? 0 : Math.round(beat / 64); if (beat != null) beat -= md * 64; const lag = beat == null ? 0 : Math.round(beat / 8), W = beat == null ? (f._src.pose.wing === 1 ? 1 : -1) : beat - lag * 8;
    const lw = beat == null ? 0 : lag ? Math.round(W * 4) / 4 : Math.round(W * 2) / 2, key = idOf(src || f.c) + '|' + Math.round(psi * 1000) + (beat == null ? '' : '|' + lw + '|' + lag + '|' + md); let b = bodies.get(key); // (its limbs give in quarter steps of the beat)
    if (b) { bodies.delete(key); bodies.set(key, b); }
    else { const p = paint(S, f, psi, src, beat == null ? null : [lw, lag, md]), { w, h } = p; let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j++) if (cb[j]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const bw = Math.max(1, x1 - x0 + 1), bh = Math.max(1, y1 - y0 + 1); b = { w: bw, h: bh, x: x0 - p.ox, y: y0 - p.oy, c: new Uint32Array(bw * bh), z: new Float32Array(bw * bh) };
      for (let y = 0; y < bh; y++) { const j = (y + y0) * w + x0; b.c.set(cb.subarray(j, j + bw), y * bw); b.z.set(zb.subarray(j, j + bw), y * bw); }
      bodies.set(key, b); barea += bw * bh; for (const [ok, ov] of bodies) { if (barea < BAREA) break; bodies.delete(ok); barea -= ov.w * ov.h; } }
    const SH = sheetsOf(f), cs = Math.cos(psi), sn = Math.sin(psi), ka = 1 - Math.abs(sn), kz = K * (cs - ka);
    // the corners of every strip on the screen: [x, y, depth] at the leading and trailing edge of each cut
    const Q = []; let x0 = b.x, x1 = b.x + b.w, y0 = b.y, y1 = b.y + b.h;
    for (const sh of SH) { const P = pin(sh, W, lag * Math.sqrt(Math.max(0, 1 - W * W / 1.69)), psi), o = sh.o, rx = sh.X + o.x, rh = -(sh.Y + o.y), z0 = o.z * S.W;
      for (const sg of [-1, 1]) { const R = new Float32Array((sh.N + 1) * 6);
        for (let i = 0; i <= sh.N; i++) { const q = i * 6, X = rx + P[q], H = rh + P[q + 1], O = sg * P[q + 2], C = sg * P[q + 5]; // (a point on its axis, then one step along the chord)
          R[q] = X * cs - (sg * z0 + O) * sn; R[q + 1] = -H + K * X * sn + kz * sg * z0 + K * cs * O; R[q + 2] = X * sn + (sg * z0 + O) * cs + H * 0.03;
          R[q + 3] = P[q + 3] * cs - C * sn; R[q + 4] = -P[q + 4] + K * P[q + 3] * sn + K * cs * C; R[q + 5] = P[q + 3] * sn + C * cs + P[q + 4] * 0.03;
        }
        broad(R, sh.N, o.broad);
        for (let i = 0; i <= sh.N; i++) { const q = i * 6; for (const t of i ? (i < sh.N ? [Math.min(sh.lo[i - 1], sh.lo[i]), Math.max(sh.hi[i - 1], sh.hi[i])] : [sh.lo[i - 1], sh.hi[i - 1]]) : [sh.lo[0], sh.hi[0]]) { const x = R[q] + R[q + 3] * t, y = R[q + 1] + R[q + 4] * t; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
        Q.push([sh, sg, R, P]); } }
    const ox = 3 - Math.floor(x0), oy = 3 - Math.floor(y0), w = Math.ceil(x1) + ox + 4, h = Math.ceil(y1) + oy + 4, n = w * h;
    if (zb.length < n) { zb = new Float32Array(n * 1.5 | 0); cb = new Uint32Array(zb.length); } if (ib.length < n) ib = new Uint8Array(zb.length);
    zb.fill(-1e9, 0, n); cb.fill(0, 0, n); ib.fill(0, 0, n);
    for (let y = 0; y < b.h; y++) { const j = (y + b.y + oy) * w + b.x + ox; cb.set(b.c.subarray(y * b.w, (y + 1) * b.w), j); zb.set(b.z.subarray(y * b.w, (y + 1) * b.w), j); }
    let id = 0; for (const [sh, sg, R, P] of Q) spread(sh, sg, R, P, skinOf(sh, f, src, backOf(sh, sg, R)), ++id, w, h, ox, oy, cs, sn);
    // a dark line where a wing passes in front of the body or the body in front of a wing, as round any part of the drawing
    const OL = S.OLC; for (let y = 1; y < h - 1; y++) for (let x = 1, j = y * w + 1; x < w - 1; x++, j++) { const c = ib[j]; if (ib[j - 1] === c && ib[j + 1] === c && ib[j - w] === c && ib[j + w] === c) continue; if (!cb[j]) continue; const z = zb[j] + 2.4;
      if ((ib[j - 1] !== c && zb[j - 1] > z && (cb[j - 1] >>> 24) > 254) || (ib[j + 1] !== c && zb[j + 1] > z && (cb[j + 1] >>> 24) > 254) || (ib[j - w] !== c && zb[j - w] > z && (cb[j - w] >>> 24) > 254) || (ib[j + w] !== c && zb[j + w] > z && (cb[j + w] >>> 24) > 254)) LN.push(j); }
    for (const j of LN) if ((cb[j] >>> 24) > 254) cb[j] = OL; LN.length = 0;
    return finish({ w, h, ox, oy, OLC: OL });
  }
  // a wing is never drawn edge on for more than a moment: each cut across it keeps some breadth on the screen (m of its chord)
  function broad(R, N, m) { for (let i = 0; i <= N; i++) { const q = i * 6, p = i ? q - 6 : q, r = i < N ? q + 6 : q; let dx = R[r] - R[p], dy = R[r + 1] - R[p + 1]; const l = Math.hypot(dx, dy); if (l < 0.5) continue; dx /= l; dy /= l;
    const c = dx * R[q + 4] - dy * R[q + 3], w = Math.sqrt(c * c + m * m) * Math.tanh(c * 12) - c; R[q + 3] -= dy * w; R[q + 4] += dx * w; } }
  const LN = [];
  // one wing on the screen: each strip two textured triangles (every pixel looked up in the drawing, so it is crisp and has no
  // gaps); a strip seen nearly edge on is dotted in as well, two pixels thick, so it never vanishes
  function spread(sh, sg, R, P, px, id, w, h, ox, oy, cs, sn) {
    const { ux, uy, nx, ny, rx, ry, s0, ds, N, lo, hi, T, w: tw, h: th, o } = sh, thin = new Uint8Array(N), sd = new Float32Array(N); let any = 0;
    for (let i = 0; i < N; i++) { const q = i * 6, r = q + 6, ax = (R[r] - R[q]) / ds, ay = (R[r + 1] - R[q + 1]) / ds, bx = R[q + 3], by = R[q + 4], cr = ax * by - ay * bx;
      // the light: from above and a little in front; the side turned from it, and the far wing, are in shade
      const d = [P[r] - P[q], P[r + 1] - P[q + 1], (P[r + 2] - P[q + 2]) * sg], c = [P[q + 3], P[q + 4], P[q + 5] * sg]; let nX = d[1] * c[2] - d[2] * c[1], nH = d[2] * c[0] - d[0] * c[2], nZ = d[0] * c[1] - d[1] * c[0]; const l = Math.hypot(nX, nH, nZ) || 1;
      let vx = nX * cs - nZ * sn, vz = nX * sn + nZ * cs, vh = nH; if (vz + K * vh < 0) { vx = -vx; vz = -vz; vh = -vh; } const li = (vh * 0.8 + vz * 0.5 - vx * 0.1) / l; sd[i] = Math.round((0.79 + 0.26 * Math.max(0, li) - (sg < 0 ? o.far * Math.abs(cs) : 0)) * 25) / 25;
      if (Math.abs(cr) < 0.3) { thin[i] = 1; any = 1; } }
    for (let i = 0; i < N; i++) { const q = i * 6, r = q + 6, t0 = lo[i], t1 = hi[i], a = s0 + i * ds, b = a + ds, k = sd[i];
      const c = [[q, a, t0], [q, a, t1], [r, b, t1], [r, b, t0]].map(([m, s, t]) => [R[m] + R[m + 3] * t + ox, R[m + 1] + R[m + 4] * t + oy, R[m + 2] + R[m + 5] * t, rx + s * ux + t * nx, ry + s * uy + t * ny]);
      tri(c[0], c[1], c[2], px, tw, th, k, id, w); tri(c[0], c[2], c[3], px, tw, th, k, id, w); }
    if (any) for (let m = 0; m < T.length; m += 4) { const i = T[m]; if (!thin[i]) continue; const c = px[T[m + 3]]; if (!c) continue; const e = T[m + 1], t = T[m + 2], q = i * 6, r = q + 6, g = 1 - e;
      const x = (R[q] * g + R[r] * e + (R[q + 3] * g + R[r + 3] * e) * t + ox) | 0, y = (R[q + 1] * g + R[r + 1] * e + (R[q + 4] * g + R[r + 4] * e) * t + oy - 0.5) | 0, z = R[q + 2] * g + R[r + 2] * e + (R[q + 5] * g + R[r + 5] * e) * t - 0.7; let j = y * w + x;
      const v = lit(c, sd[i]); if (z > zb[j]) { zb[j] = z; cb[j] = v; ib[j] = id; } j += w; if (z - 0.5 > zb[j]) { zb[j] = z - 0.5; cb[j] = dark(v, 0.8) | 0xff000000; ib[j] = id; } }
  }
  function tri(a, b, c, px, tw, th, k, id, w) {
    const x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = c[0] - a[0], y2 = c[1] - a[1], D = x1 * y2 - x2 * y1; if (Math.abs(D) < 0.01) return;
    const gx = (m) => ((b[m] - a[m]) * y2 - (c[m] - a[m]) * y1) / D, gy = (m) => ((c[m] - a[m]) * x1 - (b[m] - a[m]) * x2) / D, zx = gx(2), zy = gy(2), Ux = gx(3), Uy = gy(3), Vx = gx(4), Vy = gy(4), E = [[a, b], [b, c], [c, a]];
    const ya = Math.ceil(Math.min(a[1], b[1], c[1]) - 0.5), yb = Math.floor(Math.max(a[1], b[1], c[1]) - 0.5);
    for (let y = ya; y <= yb; y++) { const yc = y + 0.5; let l = 1e9, r = -1e9; for (let m = 0; m < 3; m++) { const p = E[m][0], q = E[m][1], dy = q[1] - p[1]; if ((yc < p[1] && yc < q[1]) || (yc > p[1] && yc > q[1])) continue; if (Math.abs(dy) < 1e-6) { l = Math.min(l, p[0], q[0]); r = Math.max(r, p[0], q[0]); continue; } const x = p[0] + (q[0] - p[0]) * (yc - p[1]) / dy; if (x < l) l = x; if (x > r) r = x; }
      const xa = Math.ceil(l - 0.501), xb = Math.floor(r - 0.499); if (xb < xa) continue; const dx = xa + 0.5 - a[0], dy = yc - a[1]; let u = a[3] + Ux * dx + Uy * dy, v = a[4] + Vx * dx + Vy * dy, z = a[2] + zx * dx + zy * dy;
      for (let x = xa, j = y * w + xa; x <= xb; x++, j++, u += Ux, v += Vx, z += zx) { if (z <= zb[j] || u < 0 || v < 0 || u >= tw || v >= th) continue; const q = px[(v | 0) * tw + (u | 0)]; if (!q) continue; zb[j] = z; cb[j] = lit(q, k); ib[j] = id; } }
  }
  const lit = (c, k) => { if (k <= 1) return (dark(c, k) | 0xff000000) >>> 0; const r = Math.min(255, (c & 255) * k), g = Math.min(255, ((c >>> 8) & 255) * k), b = Math.min(255, ((c >>> 16) & 255) * k); return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0; };
  const dark = (c, k) => (c & 0xff000000) | (((c >>> 16) & 255) * k << 16) | (((c >>> 8) & 255) * k & 0xff) << 8 | ((c & 255) * k & 0xff);

  // ---------- cache: views are made the first time they are seen, a few milliseconds' worth a frame; the oldest go first ----------
  const views = new Map(); let ids = new WeakMap(), nid = 0, area = 0, spent = 0, tick = -1; const AREA = 14e6; // (px kept: about 55 MB at the very most)
  const idOf = (c) => { let i = ids.get(c); if (!i) ids.set(c, (i = ++nid)); return i; };
  const BUDGET = 3; // ms of new views in one drawn frame (past that a unit shows its nearest view for a moment)
  function view(f, q, src, fl, beat) { // fl: 0, or which step of the wingbeat, beat: where the wings are then (both from wing())
    q = Math.max(-QMAX, Math.min(QMAX, q | 0)); fl = fl | 0; if (!f || !f.c) return null; const fw = flapOf(f); if (!fw) fl = 0; if (!q && !fw) return null;
    const base = idOf(src || f.c) * 8192 + 10 + fl * 20, k = base + q; let v = views.get(k);
    if (v) { views.delete(k); views.set(k, v); return v; }
    if (tick !== G.time) { tick = G.time; spent = 0; }
    if (spent > BUDGET) { for (let d = 1; d <= 3; d++) for (const s of [Math.sign(-q || 1) * d, Math.sign(q || -1) * d]) { const o = q + s; if ((o === 0 && !fw) || Math.abs(o) > QMAX) continue; const n = views.get(base + o); if (n) return n; }
      if (fw) for (let d = 1; d <= 4; d++) for (const s of [d, -d]) { const n = fl + s * LAGS > 0 && views.get(base + s * LAGS * 20 + q); if (n) return n; } // (or the beat a moment before)
      if (fl > LEGN) for (let m = fl - LEGN; m > 0; m -= LEGN) { const n = views.get(idOf(src || f.c) * 8192 + 10 + m * 20 + q); if (n) return n; } // (or its legs as they hung before)
      if (src && src !== f.c) { const n = views.get(idOf(f.c) * 8192 + 10 + fl * 20 + q); if (n) return n; } } // (a fresh wound can wait a frame)
    if (!solids.has(f.c) && spent > 2) { if (jobs.length < 60) jobs.push([f, q]); const S = fw && G.Art.sprite(f._src.key, f._src.tier); if (S && S.fly) for (const g of S.fly) { const n = views.get(idOf(g.c) * 8192 + 10 + fl * 20 + q); if (n) return n; } return q ? LEAN : null; } // (its solid isn't made yet and this frame has done enough: a quick slant of the side view stands in for a moment)
    const t0 = performance.now(); v = keep(k, render(f, q * STEP, src, fw && fl ? beat : null)); spent += performance.now() - t0; return v;
  }
  // where the wings stand (W: +1 raised, -1 lowered, a little past either for a deep beat; L: whether the tips trail behind it: +
  // on the way down, - on the way up) as a step of the beat: fl names it for the cache, fold is what view() needs to draw it,
  // i: which drawn frame of the two the body shows (0 up, 1 down). Bigger wings are cut into finer steps, so a long slow beat
  // is as smooth as a quick one. f: the frame shown, if it may be any of its flying ones (null: it isn't one)
  const wingO = { i: 0, fl: 0, fold: 0 }, LAGS = 3, LEGN = 95;
  function wing(S, W, f, L, m) { wingO.i = W >= 0 ? 0 : 1; wingO.fl = 0; wingO.fold = 0; if (f && !(f._src && f._src.pose.wing)) return null; if (!S.fly || !flapOf(S.fly[0])) return wingO;
    const n = S.fly[0].c.width, dw = n > 120 ? 2 / 11 : n > 70 ? 2 / 9 : n > 40 ? 2 / 7 : 0.33, k = Math.max(0, Math.min(29, Math.floor((W + 1.4) / dw))), w = (k + 0.5) * dw - 1.4, l = !L || Math.abs(L) < 0.12 || Math.abs(w) > 1.2 ? 0 : L > 0 ? 1 : -1;
    m = m | 0; wingO.fl = 1 + k * LAGS + l + 1 + m * LEGN; wingO.fold = w + 8 * l + 64 * m; return wingO; }
  // how far a flyer reaches, wings and all, at the top, middle and bottom of a beat (pictures with their anchors: the codex frames it by them)
  const reach = (S) => (!S.fly ? [] : !flapOf(S.fly[0]) ? S.fly : owned(S) ? [1, 0, -1].map((W) => G.Eight.frame(S.fly[0]._src.key, S.fly[0]._src.tier, 'e', { fly: 1, W, D: 0, L: 0, unarmed: false })).filter(Boolean) : [1.2, 0, -1.2].map((W) => render(S.fly[0], 0, null, W)));
  const LEAN = { lean: true };
  let nmade = 0;
  function keep(k, v) { nmade++; views.set(k, v); area += v.px; for (const [ok, ov] of views) { if (area < AREA) break; views.delete(ok); area -= ov.px; } return v; }
  // ---------- getting ready: while you place your units (and in any idle moment of the fight) the solids and commonest views
  // of everyone on the field are made in small slices, so nothing is made for the first time in the thick of it ----------
  let jobs = [], seen = new Set(), run = 0;
  const QS = [2, -2, 4, -4, 1, -1, 3, -3, 5, -5, 6, -6, 7, -7, 8, -8];
  function prewarm(sprs) {
    sprs = sprs.filter(([S]) => { const q = S && S.walk && S.walk[0] && S.walk[0]._src; return !(q && G.Art.owns && G.Art.owns(q.key)); }); // (those js/eight.js paints from the side too are never turned here)
    for (const [S, key] of sprs) { if (!S || seen.has(S)) continue; seen.add(S); const fr = [...(S.walk || []), ...(S.fly ? S.fly.slice(0, 2) : []), ...(S.atk || []), ...(S.shoot ? [S.shoot] : []), ...(S.fly ? S.fly.slice(2) : []), ...(S.flyShoot || []), ...(S.throw || []), ...Object.values(S.atkV || {}).flat(), ...Object.values(S.flyAtkV || {}), ...(S.block ? S.block.flat() : [])];
      const lim = G.turnMode && G.turnMode() !== 'solid' ? 0 : Math.round(maxOf(key) / STEP); for (const f of fr) jobs.push([f, 0]); jobs.push(G.Gait ? { 2: 0.4, gt: S, lim } : { 2: 1.5, tw: S, lim }); for (const q of QS) if (Math.abs(q) <= lim) for (const f of (S.fly && !flapOf(S.fly[0]) ? S.fly.slice(0, 2) : []).concat(G.Gait ? [S.walk[0]] : S.walk)) jobs.push([f, q, S.fly ? 1.3 : 1]); }
    for (const [S, key] of sprs) if (S && S.fly && !S._flapQ && flapOf(S.fly[0])) { Object.defineProperty(S, '_flapQ', { value: 1 }); const lim = G.turnMode && G.turnMode() !== 'solid' ? 0 : Math.round(maxOf(key) / STEP); for (const q of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) if (Math.abs(q) <= lim) for (let a = 0; a < 1; a += 1 / 40) jobs.push([S.fly[0], q, Math.abs(q) < 3 ? 1.1 : 2, a, S]); } // the wingbeat, step by step
    jobs.sort((a, b) => (a[2] || 0) - (b[2] || 0)); pump();
  }
  function work(until) { while (jobs.length && performance.now() < until) { const j = jobs.shift(); if (j.gt) { if (G.Gait.prep(j.gt)) { jobs.unshift(j); continue; } const w = G.Gait.steps(j.gt); if (!w) jobs.push({ 2: 1.5, tw: j.gt, lim: j.lim }); for (const q of QS) if (Math.abs(q) <= j.lim) for (const f of w || j.gt.walk.slice(1)) jobs.push([f, q, 3]); continue; } // (the steps of its stride, js/gait.js, one at a time)
    if (j.tw) { G.Art.makeTween(j.tw); const w = G.Art.tween(j.tw); if (w && j.lim) for (const q of QS) if (Math.abs(q) <= j.lim) for (let i = 1; i < 8; i += 2) jobs.push([w[i], q, 3]); continue; } let [f, q] = j, fl = 0, fd = 0; if (!f || !f.c) continue; if (!q && !j[4]) { solid(f); continue; }
    if (j[4]) { if (!flapOf(f)) continue; const p = j[3] * Math.PI * 2, o = wing(j[4], Math.sin(p) * 1.15, null, -Math.cos(p) * 0.55); f = j[4].fly[o.i]; fl = o.fl; fd = o.fold; } // (a step of the wingbeat)
    const k = idOf(f.c) * 8192 + 10 + fl * 20 + q; if (!views.has(k) && area < AREA * 0.8) keep(k, render(f, q * STEP, null, fl ? fd : null)); } }
  function pump() { if (run || !jobs.length) return; run = 1; const go = (dl) => { run = 0; const b = dl && dl.timeRemaining ? Math.min(8, dl.timeRemaining()) : 4; if (b > 1.5) work(performance.now() + b - 1); pump(); };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 400 }); else setTimeout(go, 30); }
  // per sprite: G.Turn.set('key' or [keys], { max, zs, w, <layer>: {...} }). max: degrees off the side view it may hold (52
  // for a sprite with no marked layers; 80 suits one whose limbs, wings and head are marked); zs: rounder or flatter all
  // over; w: how far out its limbs and gear sit; a layer name: that layer's settings for this sprite
  // how each winged sprite carries its wings (FLAP, above, has the defaults and what they mean)
  const TUNE = {}, DR = ['dragon', 'dragon_red', 'dragon_white', 'dragon_green', 'dragon_blue', 'dragon_black'];
  for (const [keys, flap] of [
    [['elf_roc', 'elf_eagleknight', 'elf_hawkrider'], { sweep: 24 }], [['cel_phoenix'], {}],
    [[...DR, 'wyvern', 'wyvern_rider', 'wyvern_rider_mount'], { span: 1.4, chord: 1.1 }], [['u_skel_dragon'], { ax: 120 }], [['beast_chimera'], { ax: 118, x: -13, chord: 0.72, span: 1.25, hi: 54, sweep: 22 }],
    [['cel_deva', 'cel_planetar', 'cel_solar', 'cel_lightwarden'], { up: true, sweep: 20, broad: 0.42, hi: 52, low: { tier: 3, y: 5, hi: 2, mid: -36, lo: -66, sweep: 16, broad: 0.62 } }], [['dm_pitfiend'], { up: true, sweep: 21, broad: 0.4, hi: 50 }], [['dm_balor'], { up: true, sweep: 21, ax: 122, hi: 48 }],
    [['dm_imp'], { up: true, sweep: 28, hi: 50, span: 1.75, chord: 1.3, x: 1 }]])
    for (const k of keys) TUNE[k] = { flap };
  const set = (keys, o) => { for (const k of [].concat(keys)) TUNE[k] = Object.assign(TUNE[k] || {}, o); };
  const maxOf = (key) => ((TUNE[key] && TUNE[key].max) || 52) * Math.PI / 180;
  // how much higher the trunk is drawn in the flying frames than in the standing one (px): taking off and flying low, that much is taken off again
  // (a unit js/eight.js paints from the side too marks no layers: its frames say it themselves: tr: [top, foot] of its trunk, px from the feet; legL: how long its legs hang)
  const owned = (S) => { const f = S.fly && S.fly[0], q = f && f._src; return !!(q && G.Art.owns && G.Art.owns(q.key)); };
  function liftOf(S) { if (S._lift != null) return S._lift; let v = 0; if (owned(S)) { const p = S.walk[0].tr, q = S.fly[0].tr; if (p && q) v = Math.max(0, Math.round((p[0] + p[1] - q[0] - q[1]) / 2)); } else try { const y = (f) => { const c = f._src, L = G.Art.record ? G.Art.record(f) : null, w = f.c.width; let a = 1e9, b = -1e9; for (const l of L || []) if (/^(body|torso|robe)$/.test(l.name)) for (let i = 0; i < l.px.length; i++) if ((l.px[i] >>> 24) > 110) { const q = ((i / w) | 0) - f.ay; if (q < a) a = q; if (q > b) b = q; } return b < a ? null : [a, b, c && c.key]; }, p = y(S.walk[0]), q = y(S.fly[0]); if (p && q) v = Math.max(0, Math.round((p[0] + p[1] - q[0] - q[1]) / 2)); } catch (e) { v = 0; } Object.defineProperty(S, '_lift', { value: v, configurable: true }); return v; }
  const legOf = (S) => { if (owned(S)) return S.fly[0].legL || 0; const b = S.fly && flapOf(S.fly[0]) && solid(S.fly[0]).LB; return b ? b.leg : 0; }; // how long the legs of a flying frame are drawn (px)
  G.Turn = { set, liftOf, legOf, carriesUp: (S) => !!(S.fly && (flapOf(S.fly[0]) || {}).up), foldOf: (S) => (S.fly && flapOf(S.fly[0]) ? 1 : 0), reach, wing, view, render, solid, maxOf, prewarm, K, STEP, SPEC, flush: () => { views.clear(); area = 0; bodies.clear(); barea = 0; SHEETS.clear(); solids = new WeakMap(); seen = new Set(); jobs = []; }, stats: () => ({ made: nmade, views: views.size, area, jobs: jobs.length }) };
})();
