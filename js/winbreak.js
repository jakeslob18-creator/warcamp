// ===== ROGUEWAR — the win screen as a real thing: a board of dark planks in a wooden frame with brass caps, that can be dented, eaten, burnt and torn =====
// The false victory of a final boss (js/finalboss.js) ends with the boss tearing the win screen down; what happens in it is told in js/winscenes.js,
// one scene for each boss. Here is what they share. Everything is painted ahead, at one pixel to a unit as the board itself is, and only moved about
// while the scene runs: no picture is made and nothing is read back in the middle of it.
//   const W = G.WinBreak.board()          the board of one fight: the controller keeps it (ctl.W)
//   W.job(fn) / W.work(ms)                 fn: a small piece of painting, done in its turn while the win screen stands there (work: so many ms of it a frame); it gives true back if there is more of it to do; W.finish(): all of it now
//   W.fit(o)                               o: what is on the win screen (js/scenes.js drawResult): { x, y, w, h, title: [text, x, y, size], btns: [[label, x, y, w, h, colour, size]..], coins }
//   W.take(c, o)                           the button was pressed: the board as it is on the canvas goes into W.pic, which is what is drawn, stamped on and torn from then on
//   W.x, W.y, W.w, W.h                     where it is, its dark outline included;  W.draw(c, dx, dy) the whole of it
//   W.stamp(im, x, y)  W.cut(im, x, y)     a picture laid on the board (cracks, dents, stains) / a hole in its shape: once, not every frame
//   W.letters                              the title's letters, each a thing of its own ({ im, x, y (its middle), w, h, ... }) once W.loosen() has taken them off the board;  W.btns the buttons, by W.unhook(i)
//   W.split(n, id(x, y), rim)              jobs that cut the board into n pieces along torn edges: id gives the piece at a spot (0..1 across and down are x / W.w, y / W.h); rim: the colours of the broken wood (RIM)
//   W.piece(i)                             that piece, cut out of W.pic as it is now -> { im, x, y (its middle), w, h, rim } (one a frame, just before the board comes apart)
//   W.stages(n, when(x, y), stain, on, m)  jobs for n steps (the first m of them painted) of holes that grow (when: 0..1, when a spot goes; over 1: never) and of the stains that run ahead of them: W.step(k) makes the board so
(() => {
  const A = G.Art, K = (G.WinBreak = {});
  const hash = (K.hash = (a, b, c = 0) => { let h = (Math.imul(a + 17, 374761393) + Math.imul(b + 5, 668265263) + Math.imul(c + 3, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; });
  const noise = (K.noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; });
  const lin = (K.lin = (t, a, b) => { const q = (t - a) / (b - a); return q < 0 ? 0 : q > 1 ? 1 : q; }), ez = (K.ez = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t))), rr = (K.rr = (a, b) => a + Math.random() * (b - a));
  K.back = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; const q = 1 - t; return 1 - q * q * (2.6 * q - 1.6); }; // (goes a little too far and comes back: something that lands)
  const mk = (K.mk = (w, h) => { const [c, g] = A.canvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); g.imageSmoothingEnabled = false; return [c, g]; });
  const hexs = new Map(), hex = (K.hex = (c) => { let v = hexs.get(c); if (!v) hexs.set(c, (v = A.hex(c))); return v; });
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16), bay = (K.bay = (x, y) => BAY[(x & 3) + ((y & 3) << 2)]);
  // a picture from a rule: fn(x, y) -> '#rrggbb', [colour, alpha] or null
  const paint = (K.paint = (w, h, fn) => { const [c, g] = mk(w, h), im = g.createImageData(c.width, c.height), D = im.data; for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i += 4) { const v = fn(x, y); if (!v) continue; const s = typeof v === 'string', q = hex(s ? v : v[0]); D[i] = q[0]; D[i + 1] = q[1]; D[i + 2] = q[2]; D[i + 3] = s ? 255 : v[1] * 255; } g.putImageData(im, 0, 0); return c; });
  // the same as a job (W.job), some rows at a time; done(picture)
  const slow = (K.slow = (w, h, fn, done) => { let y = 0, c, g, im; return () => { if (!im) { [c, g] = mk(w, h); w = c.width; h = c.height; im = g.createImageData(w, h); } const D = im.data, e = Math.min(h, y + Math.max(8, Math.ceil(9000 / w))); for (let i = y * w * 4; y < e; y++) for (let x = 0; x < w; x++, i += 4) { const v = fn(x, y); if (!v) continue; const s = typeof v === 'string', q = hex(s ? v : v[0]); D[i] = q[0]; D[i + 1] = q[1]; D[i + 2] = q[2]; D[i + 3] = s ? 255 : v[1] * 255; } if (y < h) return true; g.putImageData(im, 0, 0); done(c); }; });
  // light in flat steps, one melting into the next in a grid of pixels: a round one, and one that stands on the lower edge of the screen
  K.halo = (r, cols, a = 0.6) => paint(r * 2, r * 2, (x, y) => { const d = Math.hypot(x - r + 0.5, y - r + 0.5) / r; if (d >= 1) return null; const v = (1 - d) * cols.length + bay(x, y) - 0.5, i = Math.floor(v); return i < 0 ? null : [cols[Math.min(cols.length - 1, i)], a * Math.min(1, 0.35 + i * 0.3)]; });
  K.eye = (r, col, core) => paint(r * 2 + 1, r * 2 + 1, (x, y) => { const d = Math.hypot(x - r, y - r); return d > r + 0.3 ? null : d > r - 0.8 ? col : d > r * 0.45 ? G.Hy.mix(col, core, 0.55) : core; });
  K.band = (w, h, cols, a = 0.6) => paint(w, h, (x, y) => { const v = ((y + 1) / h) * cols.length + bay(x, y) - 0.7 + (noise(x * 0.03, 1, 7) - 0.5) * 0.9, i = Math.floor(v); return i < 0 ? null : [cols[Math.min(cols.length - 1, i)], a * Math.min(1, 0.4 + i * 0.25)]; });
  // a picture in one colour, or laid under a veil of it (k: how thick)
  K.veil = (im, col, k = 1) => { const [c, g] = mk(im.width, im.height); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = k; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; };
  // cracks running out from a spot over a board w x h: n arms, len long; they would rather follow the grain (it runs across). A dark line, and light on the edge below it. o.to(picture): a job instead
  K.cracks = (w, h, x0, y0, n, len, seed, o = {}) => { const M = new Uint8Array(w * h), put = (x, y) => { x |= 0; y |= 0; if (x > 0 && y > 0 && x < w - 1 && y < h - 1) M[y * w + x] = 1; };
    const run = (x, y, a, L, wide, s) => { for (let i = 0; i < L; i++) { if (i % 5 === 0) { a += (hash(i, s, seed) - 0.5) * 1.5; if (hash(i, s, seed + 4) < 0.5) a = Math.cos(a) < 0 ? Math.PI + (a - Math.PI) * 0.8 : a * 0.8; } x += Math.cos(a); y += Math.sin(a) * 0.9; put(x, y); if (i < L * wide) put(x, y + 1); if (i > 8 && s < 90 && hash(i, s, seed + 9) < 0.022 && L - i > 14) run(x, y, a + (hash(i, s, 3) < 0.5 ? -0.9 : 0.9), (L - i) * 0.5, 0, 90 + s * 7 + i); } };
    for (let i = 0; i < n; i++) run(x0, y0, ((i + (hash(i, 1, seed) - 0.5) * 0.7) / n) * Math.PI * 2 + (o.turn || 0), len * (0.6 + 0.6 * hash(i, 2, seed)), 0.35, i + 1);
    const dk = o.dark || '#0a0508', lt = o.lit || '#8a6a4c', hot = o.hot, fn = (x, y) => (M[y * w + x] ? (hot && hash(x, y, seed) < 0.75 ? hot : dk) : y && M[(y - 1) * w + x] ? [lt, 0.55] : null); return o.to ? slow(w, h, fn, o.to) : paint(w, h, fn); };
  // where something hard has pressed into the wood: a dark hollow under its upper edge, light on the lower one
  K.dent = (rx, ry, o = {}) => paint(rx * 2 + 4, ry * 2 + 4, (x, y) => { const u = (x + 0.5 - rx - 2) / rx, v = (y + 0.5 - ry - 2) / ry, d = Math.hypot(u, v); if (d > 1.12) return null; if (d > 0.92) return v > 0.25 || u > 0.7 ? [o.lit || '#7a5c44', 0.6] : [o.dark || '#080408', 0.75]; const s = 0.62 - v * 0.45 - u * 0.12 + bay(x, y) * 0.24; return s > 0.62 ? [o.dark || '#080408', 0.62] : s > 0.38 ? [o.dark || '#080408', 0.34] : null; });
  // splinters, nails and curls of brass: what flies about when it breaks
  let CHIPS = null; const WOODS = ['#e6bd84', '#c08a50', '#8c5c34', '#543420'];
  K.chips = () => CHIPS || (CHIPS = (() => { const L = []; for (let i = 0; i < 9; i++) { const l = 5 + Math.floor(hash(i, 1) * 13), h = 2 + (i % 3); L.push(paint(l + 2, h + 2, (x, y) => { const u = (x - 1) / l, top = 1 + Math.round(u * u * (h - 1) * 0.7), bot = h + 1 - Math.round((1 - u) * (hash(x, i, 5) < 0.4 ? 2 : 0)); const inn = (a, b) => { const q = (a - 1) / l; return a > 0 && a <= l && b >= 1 + Math.round(q * q * (h - 1) * 0.7) && b < h + 1 - Math.round((1 - q) * (hash(a, i, 5) < 0.4 ? 1 : 0)); }; return inn(x, y) ? (inn(x, y - 1) ? (inn(x, y + 1) ? (i % 4 === 3 ? '#33243a' : WOODS[1]) : WOODS[2]) : WOODS[0]) : inn(x, y - 1) || inn(x - 1, y) || inn(x + 1, y) || inn(x, y + 1) ? '#120a08' : null; })); void 0; }
    for (let i = 0; i < 3; i++) { const S = G.Hy.sheet({ w: 26, h: 20, x: 3, y: 12, small: true }), br = S.mat('#d09a34', { tex: 'metal' }); S.tube([[0, 0, 1.6], [6 + i, -4, 1.6], [9 + i, 2, 1.5], [15, 0, 1.3], [17, -5 + i * 2, 0.9]].slice(0, 5 - (i % 2)), br, { raw: 1 }); L.push(S.done({ line: '#1c1006' }).c); }
    L.push(paint(5, 5, (x, y) => (x && y && x < 4 && y < 4 ? (x === 1 && y === 1 ? '#fff0b0' : x + y < 5 ? '#d8b050' : '#7a5214') : (x % 4 || y % 4 ? '#1c1006' : null)))); return L; })());

  // ---------- the broken wood along a tear: [lit, body, deep, the line round it]; b: the same for edges that look down or right ----------
  K.RIM = { wood: { a: ['#f0cc96', '#c08c54', '#80552e'], b: ['#9a6a3c', '#6c4424', '#3e2614'], line: '#0c0608' }, rot: { a: ['#d6dc9a', '#96a048', '#55642a'], b: ['#7c8838', '#4c5820', '#262e12'], line: '#0a0c06' },
    fire: { a: ['#fff6d8', '#ffb040', '#e8641a'], b: ['#ffe08a', '#f0701a', '#a8300a'], line: '#5a1404' }, pale: { a: ['#e8f0dc', '#a8b8a0', '#5c7068'], b: ['#8c9c88', '#54665e', '#2a3a3a'], line: '#050d12' } };
  // how a crack wanders: over the grain (down the board) it leaves long splinters, along it only chips
  K.over = (y, s, k = 1) => { const b = Math.floor(y / 3 + hash(Math.floor(y / 8), s) * 2); return ((hash(b, s, 1) - 0.5) * 17 + (hash(y, s, 2) - 0.5) * 3 + (noise(y * 0.03, 0, s) - 0.5) * 30) * k; };
  K.along = (x, s, k = 1) => ((noise(x * 0.06, 0, s + 40) - 0.5) * 16 + (hash(Math.floor(x / 5), s, 3) - 0.5) * 4) * k;

  K.board = () => {
    const J = [], W = { ready: false, letters: [], btns: [], pic: null, S: 0, jobs: J };
    W.job = (f) => { J.push(f); return W; };
    W.work = (ms) => { const t0 = performance.now(); while (J.length && performance.now() - t0 < ms) if (J[0]() !== true) J.shift(); return !J.length; };
    W.finish = () => { while (J.length) if (J[0]() !== true) J.shift(); };
    // ---------- the board as it will be when the button is pressed ----------
    W.fit = (o) => { const S = G.S || 1, w = o.w + 2, h = o.h + 2; if (W.w === w && W.h === h && W.S === S) { W.x = o.x - 1; W.y = o.y - 1; return false; }
      J.length = 0; W.ready = true; W.x = o.x - 1; W.y = o.y - 1; W.w = w; W.h = h; W.S = S; W.cx = w / 2; W.cy = h / 2; const [pc, pg] = mk(w * S, h * S); W.pic = pc; W.g = pg; W.px = 0; W.letters = []; W.btns = []; W.o = o;
      W.job(() => { const [c, g] = mk(w, h); G.panel(g, 1, 1, o.w, o.h, '#211826', '#140c10', '#ffd23a'); W.bare = c; });
      W.job(() => letters(o)); W.job(() => buttons(o)); W.job(() => { K.chips(); }); return true; };
    // the title's letters, cut apart where there is a gap between them
    const letters = (o) => { if (!o.title) return; const [s, x, y, z] = o.title, S = W.S; G.ctx.font = `700 ${z}px ${G.FONT_H}`; const tw = G.ctx.measureText(s).width + 12, th = z * 1.7, c = document.createElement('canvas'); c.width = Math.ceil(tw * S); c.height = Math.ceil(th * S); const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.setTransform(S, 0, 0, S, 0, 0); G.txt(g, s, tw / 2, th / 2, '#ffd23a', z, 'center', true, true);
      const D = g.getImageData(0, 0, c.width, c.height).data, on = new Uint8Array(c.width); for (let i = 0; i < c.width; i++) for (let j = 0; j < c.height; j++) { const q = (j * c.width + i) * 4; if (D[q + 3] > 40 && D[q] > 120) { on[i] = 1; break; } } // (the gold of a letter, not the dark line round it)
      const L = []; let a = -1; for (let i = 0; i <= c.width; i++) { if (i < c.width && on[i]) { if (a < 0) a = i; } else if (a >= 0) { L.push([a, i]); a = -1; } }
      const e = Math.max(1, Math.round(S)); for (const [p, q] of L) { const x0 = Math.max(0, p - e), x1 = Math.min(c.width, q + e), [lc, lg] = mk(x1 - x0, c.height); lg.drawImage(c, -x0, 0); W.letters.push({ im: lc, x: x - o.x + 1 - tw / 2 + (x0 + x1) / 2 / S, y: y - o.y + 1, w: (x1 - x0) / S, h: th, vx: 0, vy: 0, a: 0, va: 0, off: 0 }); } W.band = [x - o.x + 1 - tw / 2, y - o.y + 1 - th / 2, tw, th]; };
    const buttons = (o) => { const S = W.S; for (const [s, x, y, w, h, col, z] of o.btns || []) { const [c, g] = mk((w + 2) * S, (h + 4) * S); g.setTransform(S, 0, 0, S, (9001) * S, S); G.button(g, s, -9000, 0, w, h, col, null, { size: z }); W.btns.push({ im: c, x: x - o.x + 1 + w / 2, y: y - o.y + 1 + h / 2 + 1, w: w + 2, h: h + 4, vx: 0, vy: 0, a: 0, va: 0, off: 0 }); } };
    // it is over: let the pictures go
    W.free = () => { J.length = 0; W.w = 0; W.pic = W.g = W.bare = W.map = W.cutt = W.holes = W.stains = W.glow = null; W.letters = []; W.btns = []; };
    // ---------- the button is pressed ----------
    W.take = (c, o) => { W.fit(o); const g = W.g, P = W.pic; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, P.width, P.height); g.drawImage(c.canvas, Math.round(W.x * W.S + (G.OX || 0)), Math.round(W.y * W.S + (G.OY || 0)), P.width, P.height, 0, 0, P.width, P.height); W.k = P.width / W.w; W.kj = P.height / W.h; };
    W.draw = (c, dx = 0, dy = 0) => c.drawImage(W.pic, W.x + dx, W.y + dy, W.w, W.h);
    const lay = (im, x, y, op) => { const g = W.g; g.setTransform(W.k, 0, 0, W.kj, 0, 0); g.globalCompositeOperation = op; g.drawImage(im, Math.round(x), Math.round(y)); g.globalCompositeOperation = 'source-over'; };
    W.stamp = (im, x = 0, y = 0) => lay(im, x, y, 'source-atop'); W.cut = (im, x = 0, y = 0) => lay(im, x, y, 'destination-out');
    // bare wood where something hung
    W.wipe = (x, y, w, h) => { if (!W.bare) return; x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); const g = W.g; g.setTransform(W.k, 0, 0, W.kj, 0, 0); g.globalCompositeOperation = 'source-atop'; g.drawImage(W.bare, x, y, w, h, x, y, w, h); g.globalCompositeOperation = 'source-over'; };
    W.loosen = () => { if (W.loose || !W.letters.length) return; W.loose = true; W.wipe(...W.band); };
    W.unhook = (i) => { const b = W.btns[i]; if (!b || b.free) return b; b.free = true; W.wipe(b.x - b.w / 2 - 1, b.y - b.h / 2 - 1, b.w + 2, b.h + 2); return b; };
    // ---------- torn apart ----------
    W.split = (n, id, rim = K.RIM.wood) => { const w = W.w, h = W.h, M = new Uint8Array(w * h).fill(255), N = Array.from({ length: n }, () => ({ x0: 1e9, y0: 1e9, x1: -1, y1: -1 })); W.map = M; W.cutt = N; const ROWS = 24;
      for (let r = 0; r < h; r += ROWS) W.job(() => { for (let y = r; y < Math.min(h, r + ROWS); y++) for (let x = 0, j = y * w; x < w; x++, j++) { const i = id(x, y); if (i < 0 || i >= n) continue; M[j] = i; const q = N[i]; if (x < q.x0) q.x0 = x; if (x > q.x1) q.x1 = x; if (y < q.y0) q.y0 = y; if (y > q.y1) q.y1 = y; } });
      for (let i = 0; i < n; i++) W.job(edge(i, rim)); return W; };
    const edge = (i, R) => { let run = null; return () => { if (!run) run = edge1(i, R) || (() => {}); return run(); }; };
    const edge1 = (i, R) => { const q = W.cutt[i], w = W.w, h = W.h, M = W.map; if (q.x1 < 0) return null; const x0 = q.x0 - 1, y0 = q.y0 - 1, bw = q.x1 - q.x0 + 3, bh = q.y1 - q.y0 + 3, at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? i : M[y * w + x]) === i, own = (x, y) => x >= 0 && y >= 0 && x < w && y < h && M[y * w + x] === i, [mc, mg] = mk(bw, bh), im = mg.createImageData(bw, bh), D = im.data; q.mask = mc;
      return slow(bw, bh, (a, b) => { const x = x0 + a, y = y0 + b; if (!own(x, y)) { if (!(x >= 0 && y >= 0 && x < w && y < h && (own(x - 1, y) || own(x + 1, y) || own(x, y - 1) || own(x, y + 1)))) return null; D[(b * bw + a) * 4 + 3] = 255; return R.line; } D[(b * bw + a) * 4 + 3] = 255;
        for (let d = 1; d < 4; d++) { const l = !at(x - d, y), t = !at(x, y - d), r = !at(x + d, y), u = !at(x, y + d); if (l || t || r || u) return d === 3 && hash(x, y, 3) < 0.45 ? null : (l || t ? R.a : R.b)[d - 1]; } return null; }, (rim) => { q.rim = rim; mg.putImageData(im, 0, 0); q.x = x0; q.y = y0; q.w = bw; q.h = bh; const [pc, pg] = mk(bw * W.S, bh * W.S); q.pc = pc; q.pg = pg; }); };
    W.piece = (i) => { const q = W.cutt && W.cutt[i]; if (!q || !q.pc) return null; const g = q.pg, k = q.pc.width / q.w, kj = q.pc.height / q.h; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, q.pc.width, q.pc.height); g.setTransform(k, 0, 0, kj, 0, 0); g.drawImage(W.pic, -q.x, -q.y, W.w, W.h); g.globalCompositeOperation = 'destination-in'; g.drawImage(q.mask, 0, 0, q.w, q.h); g.globalCompositeOperation = 'source-atop'; g.drawImage(q.rim, 0, 0, q.w, q.h); g.globalCompositeOperation = 'source-over';
      return { im: q.pc, rim: q.rim, x: q.x + q.w / 2, y: q.y + q.h / 2, w: q.w, h: q.h, vx: 0, vy: 0, a: 0, va: 0 }; };
    // ---------- holes that grow, and what runs ahead of them ----------
    // stain(d, x, y) -> [colour, alpha] | null for a spot d steps ahead of the hole (0 .. 1: next to go); on: the same for a glow drawn over it while this step lasts (W.glow[k])
    W.stages = (n, when, stain, on, m = n) => { const w = W.w, h = W.h, V = new Float32Array(w * h); W.holes = []; W.stains = []; W.glow = []; const ROWS = 24; for (let r = 0; r < h; r += ROWS) W.job(() => { for (let y = r; y < Math.min(h, r + ROWS); y++) for (let x = 0, j = y * w; x < w; x++, j++) V[j] = when(x, y) * n; });
      for (let k = 0; k < m; k++) { W.job(slow(w, h, (x, y) => { const v = V[y * w + x]; return v >= k && v < k + 1 ? '#000000' : null; }, (c) => { W.holes[k] = c; })); W.job(slow(w, h, (x, y) => { const d = V[y * w + x] - k - 1; return d >= 0 && d < 4 ? stain(d, x, y) : null; }, (c) => { W.stains[k] = c; })); if (on) W.job(slow(w, h, (x, y) => { const d = V[y * w + x] - k - 1; return d >= -0.35 && d < 1.2 ? on(d, x, y) : null; }, (c) => { W.glow[k] = c; })); } W.at = -1; };
    W.step = (k) => { if (!W.holes) return; while (W.at < k && W.at + 1 < W.holes.length) { W.at++; if (W.holes[W.at]) W.cut(W.holes[W.at]); if (W.stains[W.at]) W.stamp(W.stains[W.at]); } };
    return W;
  };

  // ---------- things in the air: { im, x, y, w, h, a (its turn), vx, vy, va, g } ----------
  K.fly = (p, dt) => { p.vy += (p.g == null ? 900 : p.g) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; };
  K.put = (c, p, dx = 0, dy = 0) => { if (!p) return; if (!p.a && !p.s) { c.drawImage(p.im, p.x - p.w / 2 + dx, p.y - p.h / 2 + dy, p.w, p.h); return; } c.save(); c.translate(p.x + dx, p.y + dy); c.rotate(p.a); if (p.s) c.scale(p.s, p.s); c.drawImage(p.im, -p.w / 2, -p.h / 2, p.w, p.h); c.restore(); };
  // crumbs, sparks and chips, a kept lot of them: bits(max).add(x, y, vx, vy, life, colours [young .. old] | a picture, size, gravity)
  K.bits = (max) => { const L = [], B = { L, add(x, y, vx, vy, life, col, s = 2, g = 520, va = 0) { const n = G.LOW ? max >> 1 : max; if (L.length < n) L.push({ x, y, vx, vy, life, all: life, col, s, g, a: va ? rr(0, 6) : 0, va }); },
    step(dt) { let n = 0; for (let i = 0; i < L.length; i++) { const p = L[i]; p.life -= dt; if (p.life <= 0 || p.y > G.H + 24) continue; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; L[n++] = p; } L.length = n; },
    draw(c) { for (const p of L) { if (Array.isArray(p.col)) { const q = 1 - p.life / p.all; c.fillStyle = p.col[Math.min(p.col.length - 1, Math.floor(q * p.col.length))]; const s = q > 0.7 && p.s > 1 ? p.s - 1 : p.s; c.fillRect(Math.round(p.x), Math.round(p.y), s, s); } else { const w = p.col.width, h = p.col.height; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.drawImage(p.col, -w / 2, -h / 2); c.restore(); } } } }; return B; };
  // a boss as a giant: his own picture from the front, painted large (k: how large). Kept as long as the fight wants it
  K.giant = (key, k, pose = {}) => { const E = G.Eight, as = G.artScale; if (!E || !E.has(key)) return null; G.artScale = (q, t) => as(q, t) * (q === key ? k : 1); let f = null; try { f = E.frame(key, 1, 's', Object.assign({ idle: 1, ii: 0, in: 24, var: 'giant' + k }, pose)); } catch (e) { f = null; } finally { G.artScale = as; } return f; };
})();
