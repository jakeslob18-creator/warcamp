// ===== WARCAMP — the title's picture: the camp at night, the warband round its fire =====
// It is painted in pixels of the game's own size (one to a unit, like the battlefield) for the screen it is shown on: once, a slice at a time (paint is
// a generator: behind the loading screen at the first start; later its colours stand there and the rest fades in), and kept. A frame puts the layers
// together with the few things that live on one small canvas, which is then blown up in a single blit.
//   G.TitleArt.draw(c, t)    the picture over the whole screen      G.TitleArt.ready()   painted?      G.TitleArt.now()   paint it all at once
// S: { W, H, oy (half of what the screen is higher than 360), ... its own things }; low: light graphics, fewer things that move
G.TitleArt = (() => {
  const { Pix, C, mix, ramp, mixR, bay, dith, hash, noise, rowOf } = G.Pix, B = G.ShopBack, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), R3 = (v) => [v & 255, (v >> 8) & 255, (v >> 16) & 255], rgb = G.Pix.rgb;
  const hazed = (R, col) => [0, 0.26, 0.5, 0.74].map((t) => mixR(R, col, t));
  const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
  const fromCanvas = (cv) => { const p = new Pix(cv.width, cv.height); p.d = new Int32Array(cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data.buffer.slice(0)); return p; };

  // ---------- light ----------
  // a thing painted as by day, in the light of night and fire: [how it looks without the fire, what the fire adds (drawn 'lighter', it flickers)].
  // amb: what the night leaves of [r, g, b]; I(x, y): how much firelight falls there, 0..1 and over
  const WARM = [1.06, 0.6, 0.26], LV = 7;
  function relight(p, amb, I, warm = WARM) { const { w, h } = p, a = new Pix(w, h), b = I ? new Pix(w, h) : null, M = new Map(); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const v = p.d[i]; if (!v) continue; const al = (v >>> 24) & 255; if (al < 128) continue; let u = M.get(v); if (u === undefined) { const [r, g, q] = R3(v); M.set(v, (u = rgb(Math.min(255, r * amb[0]) | 0, Math.min(255, g * amb[1]) | 0, Math.min(255, q * amb[2]) | 0))); } a.d[i] = u;
      if (!b) continue; const f = I(x, y) * LV; if (f <= 0) continue; const n = Math.min(LV + 3, (f | 0) + (f % 1 > bay(x, y) ? 1 : 0)) / LV; if (!n) continue; const [r, g, q] = R3(v); b.d[i] = rgb(Math.min(255, r * warm[0] * n) | 0, Math.min(255, g * warm[1] * n) | 0, Math.min(255, q * warm[2] * n) | 0); }
    return [a.canvas(), b && b.canvas()]; }
  // light in the air, in dithered rings: a canvas of rx by ry round its middle
  function halo(rx, ry, col, a0 = 0.5, pow = 2, steps = 9) { rx = Math.round(rx); ry = Math.round(ry); const [cv, g] = cvs(rx * 2, ry * 2), im = g.createImageData(rx * 2, ry * 2), [r, gg, b] = G.Art.hex(col); for (let y = 0; y < ry * 2; y++) for (let x = 0; x < rx * 2; x++) { const q = 1 - Math.hypot((x + 0.5 - rx) / rx, (y + 0.5 - ry) / ry); if (q <= 0) continue; const v = Math.pow(q, pow) * steps, n = (v | 0) + (v % 1 > bay(x, y) ? 1 : 0), i = (y * rx * 2 + x) * 4; im.data[i] = r; im.data[i + 1] = gg; im.data[i + 2] = b; im.data[i + 3] = Math.round(255 * a0 * n / steps); } g.putImageData(im, 0, 0); return cv; }

  // ---------- the land ----------
  function sky(P, R, y1, o = {}) { const nz = noise(o.seed || 7), W = P.w, N = new Float32Array(W); for (let y = 0; y < Math.min(P.h, y1); y++) { rowOf(nz, 0.012, y * 0.05, W, 8, N); const k = Math.pow(y / y1, o.pow || 1); for (let x = 0; x < W; x++) P.d[y * W + x] = dith(R, clamp(k + (N[x] - 0.5) * (o.rough || 0.12) + (o.add ? o.add(x, y) : 0)), x, y, 1.9); } }
  function stars(P, n, y1, seed, cols) { const R = G.Art.rng(seed); for (let i = 0; i < n; i++) { const x = (R() * P.w) | 0, y = (Math.pow(R(), 1.25) * y1) | 0, q = R(); P.set(x, y, cols[q > 0.86 ? 2 : q > 0.45 ? 1 : 0]); if (q > 0.965) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P.set(x + a, y + b, cols[0]); } }
  // land under a profile: rough grass in clumps; R: dark to light, o.tuft: blades standing up from it
  function land(P, prof, bot, R, seed, o = {}) { const W = P.w, nz = noise(seed), n2 = noise(seed + 9), T = new Float32Array(W + 4); for (let x = 0; x < W + 4; x++) T[x] = prof(x - 2); let y0 = bot; for (let x = 0; x < W; x++) y0 = Math.min(y0, Math.floor(T[x + 2])); const N = new Float32Array(W), M = new Float32Array(W), sx = o.sx || 1;
    for (let y = Math.max(0, y0); y < Math.min(P.h, bot); y++) { rowOf(nz, 0.045 / sx, y * 0.1, W, 5, N); rowOf(n2, 0.33 / sx, y * 0.72, W, 1, M); for (let x = 0; x < W; x++) { const top = Math.round(T[x + 2]); if (y < top) continue; const dy = y - top; let v = (o.v == null ? 0.46 : o.v) + (N[x] - 0.5) * 0.5 + (M[x] - 0.5) * 0.46 - Math.max(-0.2, Math.min(0.2, (T[x + 3] - T[x + 1]) * 0.12)) + (dy < 1 ? 0.18 : 0); if (o.f) v += o.f(x, y); const RR = o.alt ? o.alt(x, y, N[x], M[x]) || R : R; P.d[y * W + x] = dith(RR, clamp(v), x, y, 1.5); } } }
  function tufts(P, n, y0, y1, R, seed, ok) { const r = G.Art.rng(seed); for (let i = 0; i < n; i++) { const x = (r() * P.w) | 0, y = (y0 + r() * (y1 - y0)) | 0; if (ok && !ok(x, y)) continue; const k = 0.5 + 0.8 * (y - y0) / Math.max(1, y1 - y0); for (const d of [-2, -1, 0, 1, 2]) { const h = Math.round((2 + r() * 3.4) * k); for (let j = 0; j < h; j++) P.set(x + d + (j > h * 0.6 ? Math.sign(d) : 0), y - j, R[j > h * 0.55 ? 4 : j > 0 ? 3 : 1]); } } }
  // a stand of trees along a profile: a few kinds painted once and set down again and again, the far ones first
  function wood(P, kinds, n, x0, x1, yAt, seed) { const r = G.Art.rng(seed), L = []; for (let i = 0; i < n; i++) L.push([x0 + (x1 - x0) * (i + r()) / n, r(), r() < 0.5]); L.map((q) => [q[0], yAt(q[0], q[1]), kinds[(q[1] * 997 | 0) % kinds.length], q[2]]).sort((a, b) => a[1] - b[1]).forEach(([x, y, k, fl]) => P.blit(k.p, x - k.bx, y - k.by, fl)); }

  // ---------- things that live ----------
  // a flag flown from a pole: the cloth painted flat, then hung column by column in the wind (w0: how far it streams)
  function flag(w, h, R, mark, o = {}) { const p = new Pix(w, h), tail = o.tail == null ? 0.3 : o.tail; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = (y + 0.5) / h, u = (x + 0.5) / w, cut = 1 - tail * (o.point ? Math.abs(v - 0.5) * 2 : 1 - Math.abs(v - 0.5) * 2); if (u > cut) continue; const edge = y < 1 || y >= h - 1 || u > cut - 1.4 / w; let c = dith(R, 0.62 + Math.sin(u * 6) * 0.2 - v * 0.2, x, y); if (edge) c = R[R.length - 1]; const m = mark && mark(u, v, x, y); if (m) c = C(m); p.d[y * w + x] = c; } const q = new Pix(w + 1, h + 2); q.blit(p, 0, 1); q.outline('#120a12'); return q.canvas(); }
  // ...as a kept picture: NW steps of its wave side by side, and after them how it hangs in light graphics
  const NW = 24, waves = (cv, amp) => { const w = cv.width, h = cv.height, [c, g] = cvs(w * (NW + 1), h + 6); for (let f = 0; f <= NW; f++) for (let i = 0; i < w; i++) { const q = i / w; g.drawImage(cv, i, 0, 1, h, f * w + i, 2 + Math.round((f < NW ? Math.sin(f / NW * TAU - i * 0.42) * amp : 0) * Math.min(1, q * 1.8) + q * 1.2), 1, h); } return c; };
  const inFig = (F) => (w, h) => (u, v, x, y) => { const X = x - Math.round(w * 0.3) + (F[0].length >> 1), Y = y - Math.round(h / 2) + (F.length >> 1), q = F[Y] && F[Y][X]; return q === '#' ? '#ffd86a' : q === 'o' ? '#fff2c0' : q === '+' ? '#f08030' : null; };
  const FLAMEMARK = inFig(['....#....', '...##....', '...###...', '..##o##..', '..#ooo#..', '..#ooo#..', '#..#o#..#', '.##...##.', '...###...', '.##...##.', '#.......#']), SWORDS = inFig(['o.........o', 'oo.......oo', '.oo.....oo.', '..oo...oo..', '...oo.oo...', '....ooo....', '#..oo.oo..#', '.#oo...oo#.', '.+#.....#+.', '+..#...#..+']);
  const FLAGS = [[ramp('#121c5c', '#1c34a0', '#2a52d8', '#4a78f8', '#f0cc70'), SWORDS], [ramp('#4a1016', '#7c1c22', '#aa2c2c', '#c84838', '#e8b84a'), FLAMEMARK]], unfurl = (i, w, h, amp, mk = FLAGS[i][1]) => waves(flag(w, h, FLAGS[i][0], mk(w, h)), amp);
  // The same two flags fly over the camps in battle (user, 26 Dec: they are to match those here): i 0 the blue one with the swords, ours; 1 the red one with the flame, theirs. (x, y): the pole's left column and its
  // foot, h how high it is; they stream downwind (T: the field's wind). small: the little ones on a fortress' towers, whose cloth has room for a spark of the flame only
  const FLOWN = new Map(), SPARK = inFig(['..#.', '.##.', '#o##', '.##.']); if (G.Mem) G.Mem.add(() => FLOWN.clear());
  G.CampFlag = (g, i, x, y, h, T, time, small) => { const id = i + (small ? 's' : ''), F = FLOWN.get(id) || FLOWN.set(id, small ? unfurl(i, 14, 8, 1, SPARK) : unfurl(i, 22, 13, 1.5)).get(id), w = F.width / (NW + 1), wd = T.windAt(time), top = y - h; x = Math.round(x); y = Math.round(y); const t0 = Math.round(top);
    if (small) { g.fillStyle = '#1a1210'; g.fillRect(x, t0, 1, h); } else { g.fillStyle = '#120a10'; g.fillRect(x - 1, t0 - 3, 4, h + 3); g.fillStyle = '#e8c060'; g.fillRect(x, t0 - 2, 2, 2); g.fillStyle = '#7a6250'; g.fillRect(x + (i ? 0 : 1), t0, 1, h); g.fillStyle = '#4a3a3a'; g.fillRect(x + (i ? 1 : 0), t0, 1, h); }
    const n = Math.floor((time * 3.4 + 2.4 * T.windDir * T.windDrift(time) + x * 0.13) / TAU * NW), f = ((n % NW) + NW) % NW, a = small ? 1 : 2;
    if (wd < 0) { g.save(); g.translate(x + a - 1, 0); g.scale(-1, 1); g.drawImage(F, f * w, 0, w, F.height, 0, t0 - 1, w, F.height); g.restore(); } else g.drawImage(F, f * w, 0, w, F.height, x + a, t0 - 1, w, F.height); };
  // ---------- fire ----------
  // (the fire itself is the emblem's, grown to a bonfire: js/title.js G.Emblem.bonfire)
  const flick = (t, k = 0) => 0.78 + 0.1 * Math.sin(t * 9.1 + k) + 0.07 * Math.sin(t * 23.7 + 1.3 + k * 2) + 0.05 * Math.sin(t * 3.3 + k);
  // sparks climbing from (x, y): n of them, each on its own way
  function sparks(g, x, y, n, t, o = {}) { const hi = o.h || 90, wd = o.w || 26, dr = o.drift || 0; for (let i = 0; i < n; i++) { const life = 1.8 + hash(i, 1, 5) * 1.8, ph = t / life + hash(i, 2, 5), u = ph % 1, k = Math.floor(ph), s = hash(i, k, 6); if (u > 0.95) continue; const X = x + (s - 0.5) * wd * (0.5 + u) + Math.sin(u * 7 + i) * 4 * u + dr * u * u, Y = y - u * hi * (0.6 + 0.5 * hash(i, k, 7)); g.fillStyle = u < 0.25 ? '#fff2ae' : u < 0.55 ? '#ffa124' : u < 0.8 ? '#f86a16' : '#9a1e0c'; g.fillRect(Math.round(X), Math.round(Y), 1, 1); if (s > 0.7 && u < 0.5) g.fillRect(Math.round(X), Math.round(Y) + 1, 1, 1); } }

  // ---------- the game's own creatures ----------
  // man(key, tier, dir, flip, amb, I) -> pic(i): picture i of the N of its breathing in this light: [canvas, firelight or null, ax, ay]; those not there yet are painted one to a frame
  const NI = 12; let made = 0;
  function man(key, tier, dir, fl, amb, I, o = {}) { const L = [], n = NI, one = (i) => { let f = null; try { f = G.Eight.frame(key, tier, dir, { idle: 1, ii: i * 2, in: 24 }); if (!f && dir === 'e') f = G.Art.sprite(key, tier).walk[0]; } catch (e) { f = null; } return f ? inLight(f) : null; }, inLight = (f) => { let p = fromCanvas(f.c), ax = f.ax; if (fl) { const q = new Pix(p.w, p.h); q.blit(p, 0, 0, true); p = q; ax = p.w - ax; } const [a, b] = relight(p, amb, I ? (x, y) => I(x, y, p, ax, f.ay) : null, o.warm); return [a, b, Math.round(ax), Math.round(f.ay)]; };
    const pic = (i) => { i = ((i % n) + n) % n; if (L[i] === undefined) { if (made > 0 && L.some((q) => q)) { for (let k = 1; k < n; k++) { const q = L[(i - k + n) % n]; if (q) return q; } } made++; L[i] = one(i); } return L[i]; }; pic.first = () => { if (!L[0]) L[0] = one(0); return L[0]; }; pic.n = n; const K = new Map(); pic.of = (f) => { let q = K.get(f); if (!q) { if (K.size > 60) K.clear(); K.set(f, (q = inLight(f))); } return q; }; /* (any other picture of it, in the same light) */ return pic; }
  const put = (g, q, x, y, k = 1) => { if (!q) return; g.drawImage(q[0], Math.round(x - q[2]), Math.round(y - q[3])); if (q[1] && k > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, k); g.drawImage(q[1], Math.round(x - q[2]), Math.round(y - q[3])); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } };
  const add = (g, cv, x, y, k) => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = clamp(k); g.drawImage(cv, Math.round(x), Math.round(y)); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  const edgeOf = (p, x, y, d) => (d < 0 ? x === 0 || !p.d[y * p.w + x - 1] || !p.d[y * p.w + Math.max(0, x - 2)] : x === p.w - 1 || !p.d[y * p.w + x + 1] || !p.d[y * p.w + Math.min(p.w - 1, x + 2)]);
  // ---------- the picture ----------
  const PIC = {
    sky: ['#070a1e', '#141c48', '#2c3a78', '#1a2a38', '#0c141c'],
    * paint(S) {
      const { W, H, oy } = S, P = new Pix(W, H), rnd = G.Art.rng(41), nz = noise(12), cx = Math.round(W / 2), HY = Math.round(206 + oy * 0.9), FY = H - 28; S.cx = cx; S.FY = FY; S.HY = HY;
      const slim = W < 690, MX = W - (slim ? 37 : 62), MY = Math.round((slim ? 32 : 52) + oy * 0.4), MR = 23; S.moon = [MX, MY];
      // the sky: indigo, paler toward the hills, a river of stars across it, the moon's light round the moon
      sky(P, ramp('#060817', '#0a0e28', '#10163c', '#182052', '#222d6a', '#304084', '#44579c', '#6074b0'), HY, { pow: 1.35, add: (x, y) => { const d = Math.hypot(x - MX, y - MY); return Math.max(0, 0.42 * Math.pow(Math.max(0, 1 - d / 150), 2)); } }); yield;
      { const r = G.Art.rng(5), at = (u) => [u * W * 1.05 - 20, HY * 0.86 - u * HY * 0.98]; for (let i = 0; i < 1500; i++) { const u = r(), [x, y] = at(u), w = 26 + 12 * Math.sin(u * 9), q = (r() + r() + r() - 1.5) / 1.5, X = Math.round(x + q * w * 0.5), Y = Math.round(y + q * w), f = nz(X * 0.05, Y * 0.07); if (Y < 0 || Y >= HY || X < 0 || X >= W || f < 0.42) continue; P.d[Y * W + X] = mix(P.d[Y * W + X], r() < 0.3 ? '#a8a0e0' : '#5a60b0', 0.25 + 0.35 * (1 - Math.abs(q))); } }
      stars(P, Math.round(W * 0.34), HY - 30, 9, ['#5a68a8', '#a8b4e0', '#ffffff']); yield;
      P.ball(MX, MY, MR, MR, ramp('#8a92b8', '#b8bcd4', '#dcdce4', '#f6f2e2', '#fffdf0'), { nz: [nz, 0.16, 0.34], k: 1.6 }); for (const [a, b, r] of [[-7, -5, 5], [6, 3, 6], [-3, 10, 3.4], [9, -9, 3], [-13, 5, 2.6]]) { P.ell(MX + a, MY + b, r, r * 0.8, (x, y) => (Math.hypot(x - MX, y - MY) < MR - 1 ? mix(P.get(x, y), '#8a90b4', 0.42) : P.get(x, y))); } yield;
      S.tw = []; { const r = G.Art.rng(77); for (let i = 0; i < 46; i++) { const x = (r() * W) | 0, y = (r() * (HY - 60)) | 0; if (Math.hypot(x - MX, y - MY) > 46) S.tw.push([x, y, r() * 6, 1.4 + r() * 2.4, r() < 0.2]); } }
      // the mountains, snow on them, moonlight from the upper right
      const flipX = (f) => { const Q = new Pix(W, H); f(Q); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = Q.d[y * W + W - 1 - x]; if (v) P.d[y * W + x] = v; } }; // (they are painted lit from the left, and turned round)
      const far = { rk: hazed(ramp('#1a2250', '#26306a', '#384684', '#5064a0'), '#3a4c8c'), sn: hazed(ramp('#3c4a86', '#6272ac', '#94a4d0', '#ccd8f0'), '#3a4c8c'), haze: 0.62, snow: 0.55 }, near = { rk: hazed(ramp('#10163a', '#18204a', '#24305e', '#364678'), '#22305e'), sn: hazed(ramp('#2a3668', '#4a5a90', '#7a8cbc', '#b0c0e4'), '#22305e'), haze: 0.5, snow: 0.36 };
      flipX((Q) => { for (const [u, h, w] of [[0.02, 66, 90], [0.17, 92, 104], [0.33, 70, 90], [0.47, 98, 120], [0.63, 76, 96], [0.8, 112, 120], [0.96, 84, 100]]) B.peak(Q, u * W, HY - h, HY + 6, w, w * 1.05, far, rnd, nz); }); yield;
      flipX((Q) => { for (const [u, h, w] of [[0.09, 46, 80], [0.27, 58, 90], [0.4, 40, 74], [0.72, 50, 90], [0.9, 62, 96], [1.02, 50, 80]]) B.peak(Q, u * W, HY - h, HY + 10, w, w, near, rnd, nz); }); yield;
      // the woods round the clearing, black against the hills
      const PR = [ramp('#0a1026', '#101a34', '#182644', '#243656'), ramp('#070b1a', '#0c1424', '#142032', '#1e3044')], pines = (R, h0, n) => Array.from({ length: n }, (_, i) => B.pine(G.Art.rng(300 + i + h0), h0 * (0.75 + 0.12 * i), R, R));
      wood(P, pines(PR[0], 26, 4), Math.round(W / 7), -8, W + 8, (x, r) => HY + 4 + nz(x * 0.02, 3) * 8 + r * 5, 11); yield;
      wood(P, pines(PR[1], 44, 4), Math.round(W / 17), -10, W + 10, (x, r) => HY + 12 + Math.pow(Math.abs(x - cx) / cx, 2) * 16 + r * 7, 12); yield;
      // the clearing (painted by day, then put in the light: what the night leaves, and what the fire adds)
      const D = new Pix(W, H), GR = ramp('#18301e', '#26482a', '#386236', '#507e42', '#6e9a50', '#94b868'), DIRT = ramp('#3a2818', '#543a24', '#6e4e30', '#8a6642', '#a88458'), G0 = HY + 12;
      const bare = (x, y) => { const u = (x - cx) / 215, v = (y - FY + 2) / 42; return 1 - Math.hypot(u, v) + (nz(x * 0.06, y * 0.1) - 0.5) * 0.55 + (nz(x * 0.3, y * 0.4) - 0.5) * 0.2; };
      land(D, (x) => G0 + nz(x * 0.03, 9) * 5, H, GR, 21, { v: 0.42, alt: (x, y) => (bare(x, y) > 0.12 ? DIRT : null) }); yield;
      tufts(D, Math.round(W * 0.55), G0 + 8, H, GR, 31, (x, y) => bare(x, y) < 0.05); { const r = G.Art.rng(8); for (let i = 0; i < 34; i++) { const x = r() * W, y = G0 + 14 + r() * (H - G0 - 16); if (bare(x, y) > 0.1 && Math.abs(x - cx) > 40 && r() < 0.5) continue; const q = B.rock(r, 5 + r() * 8 | 0, 3 + r() * 4 | 0, ramp('#2a2a34', '#44444e', '#62626e', '#868690', '#a8a8ae')); D.blit(q.p, x - q.bx, y - q.by); } for (let i = 0; i < 60; i++) { const x = (r() * W) | 0, y = (G0 + 10 + r() * (H - G0 - 14)) | 0; if (bare(x, y) < 0.02) { D.set(x, y, ['#e8e0f0', '#e0b0d8', '#f0d880'][i % 3]); D.set(x, y + 1, GR[1]); } } } yield;
      // two camps, the blue one on the left and the red one on the right: tents, a stockade behind them, crates and barrels, a rack of spears.
      // (all this is painted lit from the left; what stands on the left has the fire and the moon to its right, and is set down turned round)
      const CV = ramp('#4a3424', '#7a5a3c', '#a88460', '#d0b088', '#eed8b0'), CR = ramp('#4a3020', '#7a5234', '#a87850', '#d0a478', '#eecc9c'), RD = ramp('#4a1418', '#7a2024', '#a83434', '#c85048', '#e08068'), BL = ramp('#141c44', '#22306a', '#344c94', '#5474bc', '#86a4dc'), shadow = (x, y, w, h) => D.ell(x, y, w, h, (X, Y) => (D.get(X, Y) ? mix(D.get(X, Y), '#080c14', 0.55) : 0));
      const things = [], set = (q, x, y, fl) => { shadow(x + 3, y, q.p.w * 0.42, 4); D.blit(q.p, x - q.bx, y - q.by, fl); };
      { const r = G.Art.rng(66), pal = B.palisade(r, 104, 30, ramp('#2c1c10', '#4a3018', '#6c4a28', '#92683c', '#c09058'), '#e0b878'); set(pal, 44, G0 + 22, true); set(pal, W - 46, G0 + 24); }
      // their flagpoles, between stockade and tents: painted with what lies behind the land (P) and seen through a slot in it, which the tent set down before it closes over the pole's foot
      S.poles = [[59, HY - 62, 1], [W - 60, HY - 60, 0]]; for (const [x, y0, lit] of S.poles) for (let y = y0 - 3; y < G0 + 24; y++) for (let k = -1; k < 3; k++) { P.set(x + k, y, k < 0 || k > 1 || y < y0 - 2 ? '#120a10' : y < y0 ? '#e8c060' : k === lit ? '#7a6250' : '#4a3a3a'); D.d[y * W + x + k] = 0; }
      const T1 = B.tent(rnd, 50, 38, CV, { alt: BL }), T2 = B.tent(rnd, 66, 48, CV, { alt: BL }), T3 = B.tent(rnd, 60, 44, CV, { alt: BL }), T4 = B.tent(rnd, 46, 34, CR, { alt: RD }), T5 = B.tent(rnd, 66, 48, CR, { alt: RD }), T6 = B.tent(rnd, 74, 54, CR, { alt: RD });
      S.glows = []; for (const [T, x, y] of [[T1, 122, G0 + 25], [T4, W - 116, G0 + 26], [T2, 72, G0 + 40], [T5, W - 72, G0 + 40], [T3, 18, G0 + 60], [T6, W - 22, G0 + 62]]) { set(T, x, y, x < cx); S.glows.push([x, y - 7, T.p.w]); } yield;
      { const r = G.Art.rng(3); set(B.crate(15, 12), 93, G0 + 50, true); set(B.crate(12, 10), 106, G0 + 54, true); set(B.sack(12, 11, CV, null), 83, G0 + 55, true); set(B.barrel(12, 15), W - 144, G0 + 51); set(B.barrel(11, 14), W - 156, G0 + 56); for (const [x, y] of [[140, G0 + 44], [W - 132, G0 + 44]]) { D.rect(x - 12, y - 14, 26, 2, B.WOOD[3]); D.rect(x - 11, y - 14, 2, 15, B.WOOD[2]); D.rect(x + 10, y - 14, 2, 15, B.WOOD[2]); for (let k = 0; k < 5; k++) { D.line(x - 9 + k * 4, y, x - 8 + k * 4 + (k % 2), y - 26 - (k % 3) * 2, B.WOOD[4]); D.rect(x - 9 + k * 4 + (k % 2), y - 30 - (k % 3) * 2, 2, 4, '#c8d0dc'); D.set(x - 9 + k * 4 + (k % 2), y - 31 - (k % 3) * 2, '#ffffff'); } } void r; } yield;
      // logs to sit on, a ring of stones, the logs of the fire
      const lg = (x, y, w, fl) => { const p = new Pix(w + 4, 12); p.vol([[2, 3], [w, 1], [w, 7], [2, 9]], ramp('#2a1a0e', '#4c3018', '#74502c', '#9c7242', '#c49a60'), 'v'); p.ell(4, 6, 2.6, 3.4, '#d8b078'); p.ell(4, 6, 1.4, 2, '#a87c48'); p.outline('#160d08'); D.blit(p, x - w / 2, y - 9, fl); }; shadow(cx - 92, FY + 1, 32, 4); shadow(cx + 92, FY + 2, 32, 4); lg(cx - 92, FY, 58); lg(cx + 92, FY + 1, 58, true);
      const lit0 = (x, y) => { const dx = (x - cx) / 240, dy = (y - FY + 6) / (y < FY - 6 ? 78 : 60), d = Math.hypot(dx, dy); return Math.pow(clamp(1.06 - d), 1.5) * 1.15; }, tl = S.glows;
      const [base, warm] = relight(D, [0.3, 0.36, 0.66], (x, y) => Math.max(lit0(x, y), ...tl.map(([a, b, w]) => 0.55 * Math.pow(clamp(1 - Math.hypot((x - a) / (w * 0.42), (y - b) / (w * 0.4))), 1.2)))); yield;
      const [cv, g] = cvs(W, H); g.drawImage(P.canvas(), 0, 0); g.drawImage(base, 0, 0); S.bg = cv; S.warm = warm; yield;
      S.haloBig = halo(210, 120, '#ff7a28', 0.34, 2); S.haloS = halo(58, 46, '#ffb050', 0.6, 1.7); S.moonH = halo(70, 70, '#9cb0ff', 0.3, 2); S.lamp = halo(26, 20, '#ff9a40', 0.5, 1.6); yield;
      // the bonfire they all stand round, every step of its flames
      S.fire = G.Emblem.bonfire(); yield; for (let i = 0; i < S.fire.n; i++) { S.fire.pic(i); yield; }
      // the banners
      S.flags = [unfurl(0, 30, 17, 1.8), unfurl(1, 30, 17, 1.8)]; yield;
      // the warband. Those behind the fire and beside it stand in its light; those before it are dark, their edges glowing (fr: how much before it, how much beside it)
      const AMB = [0.3, 0.34, 0.6], L = [], pets = []; S.men = L; const add1 = (key, dir, fl, x, y, o = {}) => { const tx = cx - x, ty = FY - 4 - y, d = Math.hypot(tx / 230, ty / 70), s = Math.sign(tx) || 1, fr = y > FY - 2 ? clamp(1.25 - Math.abs(tx) / 130) : 0, pw = (o.k || 1) * clamp(1.75 - d * 0.95, 0.3, 1.5); L.push({ x, y, j: L.length, pic: man(key, o.tier || 1, dir, fl, AMB, (X, Y, p, ax, ay) => { const u = clamp((X - ax) / 16, -1, 1) * s, e = edgeOf(p, X, Y, s), up = clamp((ay - Y) / Math.max(20, ay)); return pw * (fr * (e ? 1.1 : 0.06 + Math.max(0, u) * 0.18) + (1 - fr) * (0.36 + 0.46 * u + (e ? 0.55 : 0)) * (1.12 - up * 0.3)); }, { warm: [1.3, 0.84, 0.46] }) });
        if (G.Pet && G.Pet.isDog(key)) { const T = o.tier || 1, f = G.Art.sprite(key, T).walk[0]; pets.push((L[L.length - 1].pet = { key, T, way: dir, f, last: G.Eight.frame(key, T, dir, { idle: 1, ii: 0, in: 24 }) || f, w: f.c.width, h: f.ay || f.c.height, x, y, sx: fl ? -1 : 1 })); } }; // (whoever likes to be petted can be: js/pet.js)
      const y0 = FY;
      // on the left, by the blue camp, men and elves and what goes with them; those in front show under the buttons too when a run waits (their row is lower then)
      const wide = (W - 640) / 80; add1('ent', 'se', false, 36 + wide * 2, y0 - 28, { k: 1.35 }); add1('beast_owlbear', 'se', false, 116, y0 + 8, { k: 1.25 }); add1('gi_stone_golem', 'e', false, cx - 148, y0 + 14, { k: 1.1 }); add1('archmage', 'e', false, cx - 104, y0 + 1); add1('elf_ranger', 'se', false, cx - 64, y0 - 11); add1('footman', 'ne', false, cx - 90, y0 + 17, { tier: 2 }); add1('hobbit', 'ne', false, cx - 67, y0 + 20);
      // on the right, by the red camp, orcs and giants and beasts; the save tabs lie over the ground there from W - 204 on (js/ui.js), so those who stand further out stand further back
      add1('gi_hill_giant', 'se', true, W - 26 - wide * 10, y0 - 28, { k: 1.25 }); add1('beast_minotaur', 'e', true, W - 96, y0 - 21, { k: 1.2 }); add1('warchief', 'e', true, cx + 148 + wide * 12, y0 - 9, { k: 1.1 }); add1('beast_wolf', 'e', true, cx + 93 + wide * 22, y0 + 13, {}); add1('u_skeleton', 'se', true, cx + 64, y0 - 11); add1('goblin', 'ne', true, cx + 62 + wide * 4, y0 + 19);
      L.sort((a, b) => a.y - b.y); for (const m of L) { m.pic.first(); yield; } S.pets = pets;
    },
    live(g, S, t, low) {
      const { W, H, cx, FY, HY } = S, k = flick(t); g.drawImage(S.bg, 0, 0);
      add(g, S.moonH, S.moon[0] - 70, S.moon[1] - 70, 0.75 + 0.1 * Math.sin(t * 0.7));
      S.tw.forEach(([x, y, a, sp, big], i) => { if (low && i & 1) return; const v = Math.sin(t * sp + a); if (v > 0.2) { g.fillStyle = v > 0.7 ? '#ffffff' : '#b8c4f0'; g.fillRect(x, y, 1, 1); if (big && v > 0.75) { g.fillStyle = '#8c9ae0'; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1); } } });
      { const T = 11, u = (t % T) / 0.7, n = Math.floor(t / T); if (u < 1) { const x0 = 60 + hash(n, 1, 2) * (W - 260), y0 = 6 + hash(n, 2, 2) * 40; for (let i = 0; i < 16; i++) { const q = u - i * 0.012; if (q < 0) break; g.fillStyle = i < 3 ? '#ffffff' : i < 8 ? '#b8c4f0' : '#5a68b0'; g.fillRect(Math.round(x0 + q * 120), Math.round(y0 + q * 46), 1, 1); } } } // (a falling star now and then)
      add(g, S.warm, 0, 0, k); S.glows.forEach(([x, y], i) => add(g, S.lamp, x - 26, y - 20, 0.5 + 0.12 * Math.sin(t * 5 + i * 2)));
      // the camps' colours, flown from their poles
      S.poles.forEach(([x, y0], i) => { const F = S.flags[i], w = F.width / (NW + 1), f = low ? NW : Math.floor((t * (4.2 + i * 0.4) + i * 9) / TAU * NW) % NW; g.drawImage(F, f * w, 0, w, F.height, x + 2, y0 - 1, w, F.height); });
      add(g, S.haloBig, cx - 210, FY - 26 - 120, 0.55 * k); let fired = false; const fireNow = () => { fired = true; add(g, S.haloS, cx - 58, FY - 28 - 46, 0.9 * k); const F = S.fire; g.drawImage(F.pic(((Math.floor(t * G.Emblem.FPS) % F.n) + F.n) % F.n), cx - F.ax, FY - 6 - F.ay); }; // (the glow behind it, as on the emblem)
      for (const m of S.men) { if (!fired && m.y > FY - 1) fireNow(); const dk = m.y > FY - 1 ? 0.5 : 0.35, ps = m.pet && G.Pet.look(m.pet, t), q = ps ? m.pic.of(ps.e) : m.pic(Math.floor(t * 4 + m.j * 2.3)); if (!q) continue; g.fillStyle = `rgba(4,4,14,${dk})`; const w = Math.max(6, q[0].width * 0.3) | 0; for (let j = -2; j <= 2; j++) { const s = Math.round(w * Math.sqrt(1 - (j / 2.6) ** 2)); g.fillRect(Math.round(m.x) - s, Math.round(m.y) + j - 1, s * 2, 1); } put(g, q, m.x, m.y - (ps ? ps.up : 0), k); }
      if (!fired) fireNow(); sparks(g, cx, FY - 30, low ? 8 : 20, t, { h: 150, w: 30, drift: 16 });
    },
  };

  // ---------- how far it is, and the frame ----------
  let kept = null, fade = 0, lastT = 0;
  const get = () => { const W = Math.ceil(G.W), H = Math.ceil(G.H); if (!kept || kept.W !== W || kept.H !== H) { const [cv, g] = cvs(W, H); fade = 0; kept = { W, H, oy: (H - 360) / 2, cv, g, done: false }; kept.it = PIC.paint(kept); } return kept; };
  function step(S, budget) { const t0 = performance.now(); while (!S.done && performance.now() - t0 < budget) if (S.it.next().done) { S.done = true; S.it = null; } }
  function draw(c, t) { const S = get(), dt = Math.max(0, Math.min(0.1, t - lastT)), hid = !!document.getElementById('boot'); lastT = t; if (!S.done) step(S, hid ? 90 : 26); if (S.done) fade = hid ? 1 : Math.min(1, fade + dt * 2.6 + 0.02); // (hid: the loading screen still stands before it, index.html)
    const g = S.g; made = 0; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; if (S.done) PIC.live(g, S, t, G.LOW || 0);
    if (fade < 1) { g.globalAlpha = S.done ? 1 - fade : 1; const q = g.createLinearGradient(0, 0, 0, S.H); PIC.sky.forEach((k, i) => q.addColorStop(i / (PIC.sky.length - 1), k)); g.fillStyle = q; g.fillRect(0, 0, S.W, S.H); g.globalAlpha = 1; }
    const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(S.cv, 0, 0, S.W, S.H); c.imageSmoothingEnabled = sm; }
  G.Mem.add(() => { kept = null; });
  return { draw, pets: () => (kept && kept.done && kept.pets) || null, ready: () => get().done && fade >= 1, now: () => { const S = get(); step(S, 1e9); fade = 1; return S; } };
})();
