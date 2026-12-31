// ===== WARCAMP — hideouts out of the wild (js/lairs.js: the kit, the registry): the phoenix's nest in its scorched hollow, the Brood Empress' cleft; both built with js/lairs_den.js' engine =====
(() => {
  if (!G.Lairs) return;
  const { LOOSE, HOLE, WALL, clamp, rng, RGB, mixc, hsh, vn, mat, at, lay } = G.Lairs.kit, TAU = Math.PI * 2, fr = (v) => v - Math.floor(v);
  // a column of basalt: smooth faces, a joint across it here and there, darker at its edges
  const COLUMN = (v, q) => { if (q.n[2] > 0.7) return v + (hsh(q.wx, q.y, 8) < 0.06 ? -0.8 : 0); const s = Math.floor(q.u / 7) * 5, j = (q.z + hsh(s, 1, 4) * 17) / (13 + hsh(s, 2, 4) * 9), f = j - Math.floor(j); return v + (f < 0.07 ? -1.5 : f < 0.14 ? 0.6 : 0) + (hsh(Math.floor(j), s, 6) - 0.5) * 0.8 + (hsh(q.wx, q.y, 8) < 0.05 ? -0.7 : 0); };
  // an egg in its skin of silk: soft, a little of the light goes through it
  const EGGY = (v, q) => { const e = q.n[1] * 0.62 + q.n[2] * 0.78; return 2 + v * 0.62 + (e < 0.34 ? -2.6 : e < 0.55 ? -0.9 : 0) + (vn(q.x / 1.8 + q.z * 0.5, q.z / 2.6, 12) - 0.5) * 1.3; };
  // red rock worn by wind: soft bands of darker and lighter stone run across it
  const WORN = (v, q) => { const b = (q.z + vn(q.x / 14, q.Y / 14, 5) * 9 + q.x * 0.12) / 9, f = b - Math.floor(b), s = hsh(Math.floor(b), 3, 7); return v + (q.n[2] > 0.72 ? 0 : (f < 0.12 ? -1 : f < 0.24 ? 0.5 : 0) + (s - 0.5) * 0.9) + (hsh(q.wx, q.y, 8) < 0.06 ? -0.7 : 0); };
  // coals: dark lumps, bright between them; the shell of its egg: freckled, warm from below
  const GLOW = (v, q) => { const u = vn(q.x / 2.6, q.Y / 4.4, 23); return u > 0.62 ? 1 : u > 0.5 ? 3.4 : u > 0.36 ? 5.2 : 6.6; }, SHELL = (v, q) => v + 0.6 + (hsh(q.wx, q.y, 15) < 0.12 && q.n[2] < 0.8 ? -1.6 : 0) + (q.n[2] < -0.1 ? 0.6 : 0);
  const FIRE = ['#3a0f10', '#7a1c12', '#c83a16', '#ff7420', '#ffb23a', '#ffe27a', '#fffbd8'].map(RGB);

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

  // ================================================================ THE PHOENIX: its nest in a scorched hollow of red rock (user, 30 Dec: the dens in the caves' new perspective)
  // Crags worn to tongues like standing flames; under them a shallow hollow, black with soot at its brow and warm within. Before it on a flat stone the nest: charred boughs laid in a ring, coals in it, the egg on the coals.
  G.Lairs.register('phoenix', {
    calm: { flat: 0.12, sat: 0.92, land: 0.05 },
    solid(K) {
      const { W, H, by, STYLE } = K, CHAR = mat('#54403c', { dk: '#140a0c', lt: '#c8a890', kl: 0.7 }), BARK = mat('#7a5440', { dk: '#1e1010', lt: '#e2bc94', kl: 0.7 }), EGG = mat('#e0a45c', { dk: '#7a3020', lt: '#fff0c4', kd: 0.7, kl: 0.8 }), COAL = mat('#d8541c', { dk: '#38100e', lt: '#ffe88a', kd: 0.9, kl: 0.9 }), NX = -49, NY = by + 16, NZ = 9;
      const D = K.rock(K, { rock: ['#a8765a', '#3a1c22', '#ffe2bc'], dark: ['#8e4426', '#6e2f1c', '#4a1e16', '#2e1312'], mats: [CHAR, BARK, EGG, COAL], tops: STYLE === 'lush' ? [['#2c5a20', '#3f7a2a', '#5c9c38', '#7fbb4c'], 0.86, 0.3] : undefined, mouth: { x: -40, y: -6, w: 27, h: 44, ph: 1.2, len: 40 }, edge: { open: [-30, 52] },
        build(Q) { const R = K.rng(63), tongue = (x, dy, r, h, lean = 0, o) => { Q.pillar(x, by + dy, -4, r, h + 4, Object.assign({ n: 7, t: R() * 0.8, top: 0.3, tip: undefined, tone: (R() - 0.5) * 0.4, fy: lean, fx: 0.02, cut: [[0.9, 0.2, 0.8, h * 0.42], [-0.9, 0.3, 0.9, h * 0.44]], tex: WORN }, o)); };
          for (const [x, dy, r, h, l] of [[6, -92, 24, 96, 0.05], [-22, -86, 20, 74, 0.02], [-46, -74, 15, 46, 0], [2, -58, 24, 124, 0.08], [-24, -54, 20, 108, 0.05], [-48, -50, 18, 90, 0.02], [-68, -40, 13, 62, 0], [-82, -30, 9, 32, 0]]) tongue(x, dy, r, h, l);
          // the brow of the hollow and what carries it
          Q.stone(-40, by - 20, 42, 42, 20, 17, { n: 12, t: 0.16, k: 0.8, tex: WORN, tone: 0.2 }); Q.stone(-78, by - 10, 4, 13, 20, 42, { n: 9, t: 0.2, tex: WORN }); Q.stone(-4, by - 2, 4, 17, 26, 50, { n: 10, t: -0.3, tex: WORN }); Q.stone(-16, by - 34, 20, 34, 22, 52, { n: 11, tex: WORN });
          for (const [x, dy, a, c] of [[-92, 4, 6, 7], [2, 30, 14, 20], [-10, 33, 8, 9], [-86, 11, 3.4, 3], [-68, -9, 6, 21], [6, 48, 13, 13]]) Q.stone(x, by + dy, 0, a, a * 1.25, c, { n: 8, k: 0.8, keep: 1, tex: WORN });
          // the flat stone the nest is on
          Q.pillar(NX, NY, -3, 33, 8, { n: 13, t: 0.1, top: 0.94, keep: 1, tex: WORN, tone: 0.3 }); Q.pillar(NX + 1, NY - 1, 4, 28.5, 5, { n: 12, t: 0.3, top: 0.95, keep: 1, tex: WORN, tone: 0.3 });
          // coals, egg, boughs
          Q.stone(NX, NY, NZ + 0.5, 20, 20, 6.5, { n: 0, m: 4, tex: GLOW, keep: 1, lit: 1 }); Q.stone(NX, NY - 1, NZ + 11, 7.6, 7.6, 10.4, { n: 0, m: 3, tex: SHELL, keep: 1, lit: 0.5 });
          for (let k = 0; k < 4; k++) for (let i = 0, n = 11 - k; i < n; i++) { const a = (i + 0.5 * (k & 1) + (R() - 0.5) * 0.4) / n * TAU, rr = 21.5 + (k % 2) * 1.6 - k * 0.2 + (R() - 0.5) * 1.6, t = Math.atan2(Math.cos(a), -Math.sin(a)) + (R() - 0.5) * 0.5, l = 9 + R() * 4; Q.stone(NX + Math.cos(a) * rr, NY + Math.sin(a) * rr * 0.5, NZ + 1.5 + k * 2.5, l, 2, 2, { n: 0, t, m: R() < 0.62 ? 1 : 2, tex: 'bark', keep: 1, tone: (R() - 0.5) * 0.5 }); }
          return false; } });
      const { S, OX, TW, pt } = D, cx = pt(NX, NY, 0)[0], ny = pt(NX, NY, NZ + 6)[1], gx = cx + OX;
      const live = K.many(K.pulse(gx, ny - 4, 26, '255,150,70', 0.15, 0.4), fires([[gx - 12, ny + 1, 6], [gx + 11, ny + 3, 7], [gx - 4, ny + 7, 5]]), K.embers({ x: gx, y: ny - 4, w: 24, n: 4, rise: 50, cols: ['#ffc870', '#f09040', '#b85028'], seed: 3 }));
      // soot on the brow over it, and the coals' light on the inside of the hollow
      S.each((x, y, k) => { const dx = (x - cx - 6) / 34, up = (ny - 38 - y) / 26; if (k === HOLE) { const g = 1 - Math.hypot((x - cx - 4) / 30, (y - ny + 8) / 40) + (vn(x / 4, y / 4, 6) - 0.5) * 0.25; if (g > 0) S.mix(x, y, FIRE[g > 0.62 ? 3 : 2], Math.min(0.62, Math.round(g * 5) / 5 * 0.75)); return; } if (k !== WALL || up < 0 || up > 1) return; const s = (1 - up) * (1 - dx * dx) + (vn(x / 5, y / 7, 12) - 0.5) * 0.5; if (s > 0.2) S.mix(x, y, [38, 20, 22], Math.min(0.55, Math.round(s * 4) / 4 * 0.62)); });
      feather(S, pt(-80, 0, 0)[0] + 9, by + 37, 2.75, 21, 2.3, { bend: -0.4, curl: 1, seed: 9 });
      return { S, OX, TW, solid: D.solid, floor: K.rockFloor(K, D, { earth: STYLE === 'snow' || STYLE === 'ice' ? null : '#7a5644', wide: 26, claws: [[30, 10, 7]], bone: [70, 48, 44] }), live };
    },
  });

  const SILK = mat('#a9a7c0', { dk: '#1c1630', lt: '#ffffff', kl: 0.95 });
  // something wound in silk: half its width in each row; the turns cross over it
  const wrapped = (q, x, y, prof, o = {}) => { for (let j = 0; j < prof.length; j++) { const w = prof[j], mid = x + (o.lean || 0) * j; for (let X = Math.floor(mid - w); X <= mid + w; X++) { const n = (X + 0.5 - mid) / (w + 0.4); if (Math.abs(n) > 1) continue; const b1 = fr((j + n * 2.6 + vn(j / 5, 1, 3) * 2) / 4.2), b2 = fr((j - n * 3.4) / 7.3), slope = (prof[Math.min(prof.length - 1, j + 1)] - prof[Math.max(0, j - 1)]) * 0.5; let v = 4.7 - n * 2 - Math.max(0, n - 0.4) * 2.2 + slope * 0.8 - (j / prof.length) * 0.7; if (b1 < 0.26) v -= 1.7; else if (b1 < 0.5) v += 0.8; if (b2 < 0.13) v += 1.5; const c = at(SILK, v), th = o.through && o.through(X - x, j); q.put(X, y + j, th && b1 > 0.25 && b2 > 0.12 ? mixc(c, th, 0.55) : c, LOOSE); } } };
  // threads (thin, half clear, with a little shade under them so that they show on snow too), drawn on the finished picture
  const threads = (g, w, h) => { const im = g.getImageData(0, 0, w, h), d = im.data, mix = (x, y, r, gr, b, a) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const j = (y * w + x) * 4, A = d[j + 3] / 255, o = a + A * (1 - a), k = a / o; d[j] += (r - d[j]) * k; d[j + 1] += (gr - d[j + 1]) * k; d[j + 2] += (b - d[j + 2]) * k; d[j + 3] = o * 255; }, px = (x, y, a) => { mix(x, y + 1, 20, 14, 34, a * 0.34); mix(x, y, 236, 236, 250, a); }, done = () => g.putImageData(im, 0, 0);
    const th = (x0, y0, x1, y1, sag = 0, a = 0.7, sx = 0) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) + Math.abs(sag) * 0.8)); let lx = 1e9, ly = 1e9; for (let i = 0; i <= n; i++) { const t = i / n, k = 4 * t * (1 - t), X = Math.round(x0 + (x1 - x0) * t + sx * k), Y = Math.round(y0 + (y1 - y0) * t + sag * k); if (X === lx && Y === ly) continue; lx = X; ly = Y; px(X, Y, a); } };
    // a wheel: threads from its middle to where it is tied, turns between them that sag to the middle; gap(i, k): torn there
    const wheel = (cx, cy, pts, n, a = 0.7, gap) => { for (const [x, y] of pts) th(cx, cy, x, y, 0, a); const f0 = 0.12; for (let k = 1; k <= n; k++) { const f = f0 + (1 - f0) * k / (n + 0.6); for (let i = 0; i < pts.length; i++) { const A = pts[i], B = pts[(i + 1) % pts.length]; if (gap && gap(i, k)) continue; const x0 = cx + (A[0] - cx) * f, y0 = cy + (A[1] - cy) * f, x1 = cx + (B[0] - cx) * f, y1 = cy + (B[1] - cy) * f, mx = (x0 + x1) / 2, my = (y0 + y1) / 2; th(x0, y0, x1, y1, (cy - my) * 0.16, a * (0.55 + 0.3 * (k % 2)), (cx - mx) * 0.16); } } };
    return { mix, th, wheel, done }; };

  const QUEEN = { flat: 0.55, sat: 0.8, land: 0.17 };
  // ================================================================ THE BROOD EMPRESS: a cleft in a crag of black basalt, spun shut to a funnel (user, 30 Dec: "Similarly to how we turned the old cave art into a nice, more perspective fitting design, lets do that for all beast dens, such as brood empress for example")
  // Six-sided columns stand in the hill like organ pipes; where they are broken away one looks into the dark. Silk is stretched from brow to ground in torn sheets, her eggs lie in the corner of it, something wrapped hangs in the way in.
  G.Lairs.register('spider_queen', {
    calm: { flat: 0.12, sat: 0.9, land: 0.08 },
    solid(K) {
      const { W, H, by, STYLE } = K, SILK = mat('#b4b0c6', { dk: '#2a2440', lt: '#ffffff', kl: 0.9 }), EGG = mat('#cbb994', { dk: '#3c2a34', lt: '#fffbe6', kl: 0.9 }), MX = -44;
      const D = K.rock(K, { rock: ['#5a5570', '#130f1e', '#d6d0ea'], dark: ['#2c2740', '#201c31', '#151222', '#0c0a15'], mats: [SILK, EGG], tops: STYLE === 'lush' ? [['#2c5a20', '#3f7a2a', '#5c9c38', '#7fbb4c'], 0.8, 0.3] : undefined, mouth: { x: MX, y: 2, w: 23, h: 42, ph: 1.14, len: 74 },
        build(Q) { const R = K.rng(41), col = (x, dy, r, h, o) => Q.pillar(x, by + dy, -4, r, h + 4, Object.assign({ n: 6, t: 0.5 + (R() - 0.5) * 0.24, tone: (R() - 0.5) * 0.5, fy: (x + 40) * -0.0016 + (R() - 0.5) * 0.03, fx: -0.03, cut: [[(R() - 0.5) * 0.5, 0.2 + R() * 0.2, 1, (h + 4) * 0.5 - 1.5 - R() * 2]], tex: COLUMN, top: 1 }, o));
          // the crag behind, stepping up and back
          for (const [x, dy, r, h, keep] of [[10, -96, 15, 112], [-8, -92, 13, 98], [-26, -90, 12, 80], [-42, -84, 11, 60], [-56, -76, 10, 40], [-68, -66, 9, 24], [8, -62, 14, 112], [-12, -62, 13, 106], [-30, -60, 12, 96], [-47, -55, 11, 82], [-62, -48, 10, 62], [-75, -40, 9, 42], [-86, -31, 7, 22],
            // the row over the way in: one tall face of columns, broken off where the cleft is
            [4, -30, 12, 100], [-10, -28, 9, 96], [-23, -29, 8.5, 99], [-35, -27, 8, 92], [-47, -26, 8.5, 90], [-59, -23, 8, 80], [-70, -18, 7.5, 66], [-80, -12, 6.5, 46],
            // lower ones to both sides of it
            [-87, -3, 6, 30], [-75, -4, 6, 50], [-79, 6, 5, 21], [-90, 5, 4.4, 12], [-69, 5, 4.2, 19, 1], [2, -2, 12, 76], [-13, -5, 8, 70], [-9, 13, 8.5, 48], [6, 20, 11, 56], [-14, 27, 6.5, 26], [0, 38, 9, 34], [-10, 42, 6, 15], [9, 52, 9, 20]]) col(x, dy, r, h, { keep });
          // broken pieces at its foot
          for (const [x, dy, r, l, t, o] of [[-82, 16, 5, 17, 0.5, 0], [-22, 34, 5, 15, -0.7, 1]]) Q.hull(x, by + dy, r * 0.85, Array.from({ length: 6 }, (_, i) => [0, Math.cos(i * Math.PI / 3 + 0.5), Math.sin(i * Math.PI / 3 + 0.5), r * 0.9]).concat([[1, 0.2, 0.1, l / 2], [-1, 0, 0.2, l / 2]]), l * 0.72, { t, tex: COLUMN, keep: 1, top: 1 }); void 0;
          // her eggs, heaped against the side of the way in
          for (const [x, dy, z, r] of [[-20, 6, 6, 6.4], [-31, 10, 6, 6.2], [-19, 19, 5.4, 5.8], [-25, 8, 17, 5.6], [-41, 12, 4, 4.4], [-30, 23, 4.4, 4.8], [-38, 22, 2.8, 3.2]]) Q.stone(x, by + dy, z, r, r * 1.1, r * 1.22, { n: 0, m: 2, tex: EGGY, keep: 1, pass: 1, tone: (R() - 0.5) * 0.5 });
          return false; } });
      const { S, OX, TW, pt } = D, [over, og] = G.Art.canvas(TW, H), T = threads(og, TW, H), P2 = (q) => (q.length > 2 ? pt(...q) : q), line = (A, B, sag, a) => { const p = P2(A), q = P2(B); T.th(p[0], p[1], q[0], q[1], sag, a); };
      // ---- her web: one great wheel hung in the way in, torn open low down, where she goes in and out
      const hole = new Uint8Array(TW * H); let l = 1e9, r = 0, t = 1e9, lo = 0; for (let y = 0; y < H; y++) for (let x = 0; x < TW; x++) if (S.is(x, y) === HOLE) { hole[y * TW + x] = 1; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); lo = Math.max(lo, y); }
      const gx = Math.round((l + r) / 2 + 3), gy = Math.round(t + (lo - t) * 0.42), NS = 13, pts = []; for (let i = 0; i < NS; i++) { const a = i / NS * TAU + 0.18; let q = 4; while (q < 60) { const x = Math.round(gx + Math.cos(a) * q), y = Math.round(gy + Math.sin(a) * q); if (x < 0 || x >= TW || y >= H || !hole[y * TW + x]) break; q += 0.5; } q += 2 + hsh(i, 7, 3) * (Math.sin(a) < 0.2 ? 9 : 1); pts.push([gx + Math.cos(a) * q, gy + Math.sin(a) * q]); }
      T.wheel(gx, gy, pts, 7, 0.62, (i, k) => (Math.sin((i + 0.5) / NS * TAU + 0.18) > 0.55 && k > 2) || hsh(i, k, 12) < 0.07);
      // ---- threads from the brow over the columns and down to the ground
      line([-66, by - 2, 44], [-93, by + 18, 0], 4, 0.6); line([-66, by - 2, 36], [-80, by + 30, 0], 3, 0.5); line([-60, by - 2, 47], [-70, by + 35, 0], 3, 0.42); line([-16, by + 2, 52], [-48, by + 40, 0], 6, 0.5); line([-14, by + 4, 44], [-30, by + 42, 0], 3, 0.42);
      line([-78, by - 8, 44], [-36, by - 6, 66], 9, 0.6); line([-78, by - 8, 40], [-22, by - 4, 56], 14, 0.45); line([-36, by - 6, 66], [0, by + 2, 66], 7, 0.6); line([-40, by - 6, 58], [-4, by + 20, 46], 10, 0.42); line([-8, by + 4, 60], [6, by + 30, 48], 6, 0.5);
      T.done();
      // ---- what it caught, wrapped and hung from the brow; one that fell; bones
      const prof = (n, w) => Array.from({ length: n }, (_, j) => Math.max(0.7, w * Math.pow(Math.sin(Math.PI * Math.pow((j + 0.6) / (n + 0.4), 0.7)), 0.8))), hang = (x, y, n, w) => { S.on(x - w - 3, y - 2, w * 2 + 7, n + 5, (q) => wrapped(q, w + 3, 2, prof(n, w))); };
      { const [x, y] = pt(-57, by + 3, 30); for (let q = 0; q < 14; q++) S.put(Math.round(x), Math.round(y) - q, [206, 204, 222], LOOSE); hang(Math.round(x), Math.round(y), 15, 4); }
      K.bone(S, pt(-74, 0, 0)[0], by + 34, pt(-66, 0, 0)[0], by + 31); K.skull(S, pt(-54, 0, 0)[0], by + 27, 0);
      const gl = pt(-27, by + 9, 8), live = K.pulse(gl[0] + OX, gl[1], 13, '255,214,150', 0.09, 0.45);
      return { S, OX, TW, over, solid: D.solid, floor: K.rockFloor(K, D, { earth: STYLE === 'snow' || STYLE === 'ice' ? null : '#5a5058', wide: 24, claws: [[26, -9, 7], [40, 8, 8]] }), live };
    },
  });
})();
