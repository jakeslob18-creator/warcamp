// ===== WARCAMP — the hideouts of the beasts (their tame fights), on the field's right edge =====
// G.Lairs = { has(id), build(T, E, id) -> what G.EnemyScenery hands on (js/scenery.js), register(id, painter), spot(id, tier), kit }
//
// A PAINTER: G.Lairs.register('red_dragon', { calm, solid(K) })     (one per beast: this file's end, js/lairs_*.js; the common cave, 'den', and the engine they are all built with: js/lairs_den.js)
//   solid(K) -> { S: the surface TW x H of all that stands still, OX: its left edge on the field, TW, solid(x, y): does it stop the living there, floor(edge) -> the canvas on the ground under everyone, live, over }. Painted once.
//              const D = K.rock(K, { ... }) builds the stones; then paint on D.S; hand on { S: D.S, OX: D.OX, TW: D.TW, solid: D.solid, floor: K.rockFloor(K, D, { ... }), live, over }
//   live     -> optional: (ctx, time) => {}, called every frame, in FIELD coordinates. Make all lists before, none per frame. (K.T and K.E are only there while it is built.)
//   over     -> optional: a canvas (TW x H) of half clear threads and such, laid over the finished picture
//   calm     -> how far the finished picture is quieted (quiet() below; default { flat: 0.45, sat: 0.84, land: 0.12 }). A hideout is the background of a fight: ONE idea, few props, next to nothing moving
// K = the kit below plus { W, H, STYLE, SNOWY, E, T, by (the row of the way in), data }. js/lairs_den.js adds rock, rockFloor, stoneOf, boxOf, pillarOf, TEX (its files load later: ask K for them, not the kit at load)
//
// COLOURS  RGB('#hex') -> [r, g, b]; mixc(a, b, t); mat(base, { dk, lt, kd, kl }) -> 9 tones, 0 darkest, 4 the base, 8 lightest (hue-shifted);
//          METAL.gold / pale / tarnish / copper / silver: 8 tones; at(M, v) -> the tone nearest v. All light is counted in tones ("steps").
// NOISE    hsh(a, b, seed) 0..1, vn(x, y, seed) smooth 0..1, rng(seed).
// SURFACE  S = surf(w, h): pixels S.d, kinds S.m (0 nothing, WALL 1 stops bodies, LOOSE 2 does not, HOLE 3 dark inside).
//          S.put(x, y, rgb, kind) S.get S.is(x, y) S.tone(x, y, f -1..1) S.mix(x, y, rgb, t) S.poly(pts, rgb | (x, y) => rgb | null, kind) S.ell(cx, cy, rx, ry, c, kind)
//          S.line(x0, y0, x1, y1, c, w, kind) S.map(rows, x, y, pal, flip, kind) (a picture in text) S.each(fn(x, y, kind)) S.rim(up, down) lit / dark edge pixels
//          S.on(x, y, w, h, (s) => {...}, o) a small surface laid on S; S.stamp(S2, dx, dy, { line: rgb | false, cast: px of shadow thrown right-down })
//          S.soft((s) => {...}) a layer over everything that gets no outline (grass, snow, webs). S.bake(opts) -> canvas with the game's dark outline (null: none). Big parts: one surface each, painted back to front, S.stamp: the outlines between them come by themselves.
// THINGS   crack(S, x, y, len, { a, seed, col, lit }); hole(S, { in(x, y), box, cols [rim .. deep], mat, reveal, step, glow(x, y) }) a deep opening; bone(S, x0, y0, x1, y1), skull(S, x, y, big, flip)
//          stack(S, x, y, n, v, metal), coin(S, x, y, tone, kind of coin, metal), item(S, name, x, y, { flip, dim, metal }) (x, y = the middle of its foot; names: ITEMS below)
// HOARD    hoard(S, { x0, x1, top(x), foot(x), clip(x, y), light(x, y), metal, mess 0..1, items [[name, x, y, { flip, dim }]], spill { n, x0, x1, y0, y1 }, veil(x, y, rgb) -> rgb, seed })
//            a heap laid coin by coin, back to front; each item sinks in where its foot stands. returns { glints }. veil recolours it all: ice(...) and murk(...) make one (frozen, drowned):
//            ice({ keep: how much of the gold shows through 0..1, cols })
//          item(S, name, x, y, { flip, dim, metal }) (x, y = the middle of its foot); names: Object.keys(ITEMS): crown, circlet, goblet, goblet2 (tipped), ewer, sword, blade, axe, shield, kite, helm, plate,
//            idol, candle, sceptre, pearls, ring, sack, ruby, sapphire, emerald, amethyst, diamond, ruby2, sapphire2 (small), chest, chestopen, coffer
// LIVE     each makes a (ctx, time) => {}: glints(pts, { every, col }), embers({ x, y, w, n, rise, cols, seed }), smoke({ x, y, n, rise, w, col, a, seed }), drips([[x, y, fall], ...], col), pulse(x, y, r, 'r,g,b', a, speed) a stepped glow; many(...fns) runs them all
(() => {
  const WALL = 1, LOOSE = 2, HOLE = 3, INK = [20, 12, 16];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), rng = (s) => G.Art.rng(s);
  const RGB = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const hsh = (a, b, s) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const vn = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), a = hsh(xi, yi, s), b = hsh(xi + 1, yi, s), c = hsh(xi, yi + 1, s), d = hsh(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };

  // ---------------------------------------------------------------- colours
  const MATS = new Map();
  const mat = (base, o = {}) => { const key = base + (o.dk || '') + (o.lt || '') + (o.kd || '') + (o.kl || ''); let M = MATS.get(key); if (M) return M;
    const b = RGB(base), dk = RGB(o.dk || '#160a14'), lt = RGB(o.lt || '#ffe6bc'), kd = o.kd || 0.86, kl = o.kl || 0.6;
    M = []; for (let i = 0; i < 9; i++) M.push(i < 4 ? mixc(b, dk, kd * (4 - i) / 4) : mixc(b, lt, kl * (i - 4) / 4)); MATS.set(key, M); return M; };
  const at = (M, v) => M[v <= 0 ? 0 : v >= M.length - 1 ? M.length - 1 : Math.round(v)];
  const METAL = {
    gold: ['#2c1206', '#5c2f0a', '#92580f', '#c4861a', '#e8b02a', '#ffd546', '#ffec8c', '#fffbdc'].map(RGB),
    pale: ['#32200e', '#66461a', '#9c7430', '#cda24c', '#ecc872', '#ffe49a', '#fff3c4', '#fffdf0'].map(RGB),
    tarnish: ['#14160c', '#2c3014', '#4c4e1e', '#73702a', '#9c923a', '#c4b552', '#e0d684', '#f4f0c0'].map(RGB),
    copper: ['#240c08', '#4e1e10', '#86381c', '#b8562c', '#dc7c44', '#f4a468', '#ffcc98', '#fff0d8'].map(RGB),
    silver: ['#14141e', '#30344a', '#565e78', '#848ea6', '#b0bace', '#d4dce8', '#eef4fa', '#ffffff'].map(RGB),
  };

  // ---------------------------------------------------------------- the surface
  function surf(w, h) {
    const d = new Uint8ClampedArray(w * h * 4), m = new Uint8Array(w * h), S = { w, h, d, m };
    S.put = (x, y, c, k = WALL) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= h) return; const i = y * w + x, j = i * 4; d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255; m[i] = k; };
    S.is = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : m[y * w + x]);
    S.get = (x, y) => { const j = (y * w + x) * 4; return [d[j], d[j + 1], d[j + 2]]; };
    S.mix = (x, y, c, t) => { x = Math.round(x); y = Math.round(y); if (!S.is(x, y)) return false; const j = (y * w + x) * 4; d[j] += (c[0] - d[j]) * t; d[j + 1] += (c[1] - d[j + 1]) * t; d[j + 2] += (c[2] - d[j + 2]) * t; return true; };
    S.tone = (x, y, f) => S.mix(x, y, f > 0 ? [255, 236, 196] : [18, 8, 20], Math.abs(f));
    S.clr = (x, y) => { if (S.is(x, y)) { const i = y * w + x; m[i] = 0; d[i * 4 + 3] = 0; } };
    S.each = (fn) => { for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (m[i]) fn(x, y, m[i]); };
    S.poly = (pts, c, k) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      const f = typeof c === 'function' ? c : null, n = pts.length;
      for (let y = Math.max(0, Math.floor(y0)); y < Math.min(h, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(w, Math.ceil(x1)); x++) { const X = x + 0.5, Y = y + 0.5; let s = false;
        for (let i = 0, j = n - 1; i < n; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > Y) !== (b[1] > Y) && X < (b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1]) + a[0]) s = !s; }
        if (s) { const v = f ? f(x, y) : c; if (v) S.put(x, y, v, k); } } };
    S.ell = (cx, cy, rx, ry, c, k) => { const f = typeof c === 'function' ? c : null; for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const a = (x + 0.5 - cx) / rx, b = (y + 0.5 - cy) / ry; if (a * a + b * b <= 1) { const v = f ? f(x, y) : c; if (v) S.put(x, y, v, k); } } };
    S.line = (x0, y0, x1, y1, c, wd = 1, k) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), f = typeof c === 'function' ? c : null; for (let i = 0; i <= n; i++) { const X = x0 + (x1 - x0) * i / n, Y = y0 + (y1 - y0) * i / n; for (let a = 0; a < wd; a++) for (let b = 0; b < wd; b++) { const x = Math.round(X - (wd - 1) / 2 + a), y = Math.round(Y - (wd - 1) / 2 + b), v = f ? f(x, y) : c; if (v) S.put(x, y, v, k); } } };
    S.map = (rows, x, y, pal, flip, k) => { for (let j = 0; j < rows.length; j++) { const r = rows[j]; for (let i = 0; i < r.length; i++) { const v = pal[r[i]]; if (v) S.put(x + (flip ? r.length - 1 - i : i), y + j, v, k); } } };
    // the pixels on a part's upper / left edge catch the light, those on its lower / right edge fall into shade
    S.rim = (up = 0.2, dn = 0.25) => { const src = m.slice(); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { if (!src[i]) continue; if (y > 0 && !src[i - w] || x > 0 && !src[i - 1]) S.tone(x, y, up); else if (y < h - 1 && !src[i + w] || x < w - 1 && !src[i + 1]) S.tone(x, y, -dn); } };
    S.stamp = (q, dx = 0, dy = 0, o = {}) => { const ln = o.line === undefined ? INK : o.line, cast = o.cast || 0, qm = q.m, qw = q.w, qh = q.h, Q = (x, y) => (x < 0 || y < 0 || x >= qw || y >= qh ? 0 : qm[y * qw + x]);
      if (cast) for (let y = 0; y < qh + cast; y++) for (let x = 0; x < qw + cast; x++) { if (Q(x, y) || !S.is(x + dx, y + dy)) continue; for (let s = 1; s <= cast; s++) if (Q(x - s, y - Math.ceil(s * 0.7))) { S.tone(x + dx, y + dy, s < cast ? -0.42 : -0.26); break; } } // its shadow, thrown right and down
      if (ln) for (let y = -1; y <= qh; y++) for (let x = -1; x <= qw; x++) if (!Q(x, y) && (Q(x - 1, y) || Q(x + 1, y) || Q(x, y - 1) || Q(x, y + 1)) && S.is(x + dx, y + dy)) S.put(x + dx, y + dy, ln, S.is(x + dx, y + dy));
      for (let y = 0, i = 0; y < qh; y++) for (let x = 0; x < qw; x++, i++) if (qm[i]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = (Y * w + X) * 4; d[j] = q.d[i * 4]; d[j + 1] = q.d[i * 4 + 1]; d[j + 2] = q.d[i * 4 + 2]; d[j + 3] = 255; m[Y * w + X] = qm[i]; } if (q.sf) S.soft((z) => z.stamp(q.sf, dx, dy, { line: false })); };
    S.on = (x, y, w2, h2, fn, o) => { const q = surf(w2, h2); fn(q); S.stamp(q, Math.round(x), Math.round(y), o); return q; };
    S.soft = (fn) => { fn(S.sf || (S.sf = surf(w, h))); }; // what must have no outline (snow, grass, webs, haze): laid over everything when it is baked
    S.bake = (o) => { const [c, g] = G.Art.canvas(w, h), im = g.createImageData(w, h); im.data.set(d); g.putImageData(im, 0, 0); if (o !== null) G.Art.finish(c, Object.assign({ seed: 41, noise: 0.035, grad: 0 }, o || {})); if (S.sf) g.drawImage(S.sf.bake(null), 0, 0); return c; };
    return S;
  }

  // a crooked crack, dark with a lit edge on its right; a: its heading (radians, PI / 2 = down)
  function crack(S, x, y, len, o = {}) { const R = rng(o.seed || 3), col = o.col, a0 = o.a === undefined ? Math.PI / 2 : o.a; let a = a0; for (let s = 0; s < len; s++) { if (col) S.mix(x, y, col, 0.9); else S.tone(x, y, -0.62); if (s > len * 0.15 && s < len * 0.6 && o.w !== 1) { if (col) S.mix(x - 1, y, o.lit || col, 0.6); else S.tone(x - 1, y, -0.4); } if (!col) S.tone(x + 1, y, 0.16); x += Math.cos(a); y += Math.sin(a); if (R() < 0.45) a = a0 + (R() - 0.5) * 1.7; if (R() < 0.09 && len > 7) crack(S, x, y, len * (0.25 + R() * 0.3), Object.assign({}, o, { a: a0 + (R() < 0.5 ? -0.9 : 0.9), seed: (R() * 1e6) | 0, w: 1 })); } }
  // a deep opening: dark steps inward, the far (right) wall's thickness in the light, the brow's underside in shadow
  function hole(S, o) {
    const [X0, Y0, X1, Y1] = o.box, w = X1 - X0, h = Y1 - Y0, D = new Int16Array(w * h), cols = o.cols, rv = o.reveal === undefined ? 5 : o.reveal, M = o.mat, k = o.k || HOLE, sd = o.seed || 2, I = (x, y) => x >= 0 && y >= 0 && x < w && y < h && D[y * w + x] > 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (o.in(x + X0, y + Y0)) D[y * w + x] = 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (D[y * w + x]) D[y * w + x] = 1 + Math.min(x ? D[y * w + x - 1] : 0, y ? D[(y - 1) * w + x] : 0, 60);
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) if (D[y * w + x]) D[y * w + x] = Math.min(D[y * w + x], 1 + (x < w - 1 ? D[y * w + x + 1] : 0), y < h - 1 ? 1 + D[(y + 1) * w + x] : 99);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!I(x, y)) continue; const X = x + X0, Y = y + Y0, dd = D[y * w + x] + (hsh(X >> 1, Y, sd) - 0.5) * 2; let c = cols[clamp(Math.floor(dd / (o.step || 4)), 0, cols.length - 1)];
      if (M && rv) { let r = 1; while (r <= rv && I(x + r, y)) r++; let u = 1; while (u <= 3 && I(x, y - u)) u++; const lq = Y % 7;
        if (u <= 2 && r > 2) c = at(M, 0.6); else if (r <= rv) c = at(M, (r === 1 ? 4.6 : r === rv ? 2 : 3.2) + (lq === 0 ? -1.8 : lq === 1 ? 0.8 : 0) + (o.glow ? o.glow(X, Y) : 0)); }
      S.put(X, Y, c, k); }
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) { const X = x + X0, Y = y + Y0; if (I(x, y) || S.is(X, Y) !== WALL) continue; if (I(x, y + 1)) S.tone(X, Y, 0.26); else if (I(x - 1, y)) S.tone(X, Y, 0.3); else if (I(x + 1, y)) S.tone(X, Y, -0.34); } // its rim in rock already painted: the brow and the far side lit, the near side in shade
  }
  const BONE = mat('#d8c8a4', { dk: '#2a1a1c', lt: '#fffdf0' });
  const bone = (S, x0, y0, x1, y1) => S.on(Math.min(x0, x1) - 3, Math.min(y0, y1) - 3, Math.abs(x1 - x0) + 8, Math.abs(y1 - y0) + 8, (q) => { const ox = Math.min(x0, x1) - 3, oy = Math.min(y0, y1) - 3, a = [x0 - ox, y0 - oy], b = [x1 - ox, y1 - oy]; q.line(a[0], a[1], b[0], b[1], BONE[5], 1, LOOSE); q.line(a[0], a[1] + 1, b[0], b[1] + 1, BONE[2], 1, LOOSE); for (const [X, Y] of [a, b]) { q.put(X, Y - 1, BONE[7], LOOSE); q.put(X, Y, BONE[6], LOOSE); q.put(X, Y + 1, BONE[4], LOOSE); q.put(X + (X === a[0] ? -1 : 1), Y, BONE[5], LOOSE); } });
  const SKULL = ['..5665..', '.566665.', '56666654', '51165114', '51165113', '46645543', '.355543.', '.313131.'], SKULLB = ['...55555...', '..5666665..', '.566666654.', '56666666554', '56666666554', '51116611154', '51116611143', '51116511143', '.4665166543', '..45555543.', '..3414143..', '...212121..'];
  const skull = (S, x, y, big, flip) => { const m = big ? SKULLB : SKULL, pal = {}; for (let i = 0; i < 9; i++) pal[i] = BONE[i]; pal[1] = [34, 18, 22]; S.on(x - m[0].length / 2 - 1, y - m.length - 1, m[0].length + 2, m.length + 2, (q) => q.map(m, 1, 1, pal, flip, LOOSE), { cast: 1 }); };

  // ================================================================ the hoard
  // a coin's pixels, as steps from the tone it lies in ('.' nothing): lying flat, tipped toward us, on its face, on its edge
  const CO = { a: 2.4, b: 1.2, c: 0, d: -1.1, e: -2.4, f: -3.6 };
  const COINS = {
    flat: ['.bab.', 'baccd', '.eee.'], tip: ['.bab.', 'babcd', 'bccdd', '.eee.'], face: ['.bab.', 'babbc', 'abecd', 'bbccd', '.dde.'], small: ['.ab.', 'bacd', '.ee.'], edge: ['ab', 'bd', 'bd', 'ce'], edge2: ['.ab', 'abd', 'bd.', 'de.'], edge3: ['ab.', 'dba', '.db', '.ed'], half: ['.ba.', 'bacd', 'bcde'],
  };
  const CK = ['flat', 'flat', 'flat', 'tip', 'tip', 'face', 'small', 'edge', 'edge2', 'edge3', 'half'];
  function coin(S, x, y, v, kind = 'flat', M = METAL.gold, k = LOOSE, clip) { const c = COINS[kind]; x = Math.round(x - c[0].length / 2); y = Math.round(y - c.length + 1); for (let j = 0; j < c.length; j++) for (let i = 0; i < c[j].length; i++) { const f = CO[c[j][i]]; if (f !== undefined && (!clip || clip(x + i, y + j))) S.put(x + i, y + j, at(M, v + f), k); } }
  function stack(S, x, y, n, v = 4, M = METAL.gold, k = LOOSE, seed = 1) { x = Math.round(x); y = Math.round(y); for (let i = 0; i < n; i++) { const dx = hsh(i, x, seed) < 0.25 ? (hsh(i, y, seed) < 0.5 ? -1 : 1) : 0, Y = y - i * 2; for (let t = 0; t < 5; t++) { S.put(x - 2 + dx + t, Y, at(M, v + [0.6, 1.4, 0, -1, -2][t]), k); S.put(x - 2 + dx + t, Y - 1, at(M, v + [-1.6, -0.6, -1.8, -2.6, -3.4][t]), k); } } const Y = y - n * 2; for (let t = 0; t < 3; t++) S.put(x - 1 + t, Y, at(M, v + 2.2 - t * 0.6), k); for (let t = 0; t < 5; t++) S.put(x - 2 + t, Y + 1, at(M, v + [1.6, 2.6, 1.8, 0.8, 0][t]), k); }

  // the things in it: little pictures. 0-7 the metal, A-F steel, k ink, m-p wood, r R q ruby, b B v sapphire, g G h emerald, u U w amethyst, x X pearl, s S cloth
  const IPAL = { A: '#1c1c2a', B: '#2c6ae0', C: '#565e78', D: '#8a94ac', E: '#bcc6d6', F: '#f0f6fc', k: '#180a0c', m: '#3a1c10', n: '#6a3a1e', o: '#965a30', p: '#c48a50', r: '#7a0a1c', R: '#e02038', q: '#ff9a94', b: '#142c80', v: '#a0dcff', g: '#0c5230', G: '#20b060', h: '#a8ffc0', u: '#44147c', U: '#9a48e0', w: '#e4b8ff', x: '#a89a90', X: '#fff8ec', s: '#6a1020', S: '#a82430', z: '#8aa4c8', Z: '#eaf6ff' };
  for (const k in IPAL) IPAL[k] = RGB(IPAL[k]);
  const ITEMS = {
    crown: ['......7......', '.7...6R5...6.', '.6...565...5.', '.56.66554.54.', '.565565555443', '.655665554432', '.6rR655RR44R2', '.76666555443.', '.x5X5X4X3X2x.', '..333322221..'],
    circlet: ['....6....', '7..6b5..5', '66.565.54', '.6655544.', '.7R66R53.', '.4333221.'],
    goblet: ['.5667543.', '.4111112.', '.6675443.', '.6R54R32.', '.5664432.', '..56432..', '...542...', '....4....', '...643...', '..66543..', '.4333221.'],
    goblet2: ['..........55.', '...55666.5114', '6..5667R65113', '56666665441.3', '65..445R44113', '4...33333.432', '..........33.'],
    ewer: ['....66...', '...6554..', '....53.54', '...6532.3', '..665432.', '.66R5443.', '.7655432.', '.6554432.', '..55432..', '...432...', '..65432..', '.4333221.'],
    sword: ['...7...', '..6R4..', '...5...', '...n...', '...m...', '...n...', '6665433', '4.6R4.2', '..FED..', '..FEC..', '..FDC..', '..FED..', '..FEC..', '..FDC..', '..EDC..', '..EDC..'],
    blade: ['F......', 'FE.....', 'FED....', '.FED...', '..FED..', '...FEC.', '....EDC', '..6..45', '...6554', '....453', '...4.no', '.....5n'],
    axe: ['..FFE...', '.FFEDn..', 'FFEDDno.', 'FED6CnoD', 'FED.CnDD', '.ED.no.D', '..C.no..', '....no..', '....nm..', '....no..', '....nm..'],
    shield: ['...66655...', '..6SSSSS54.', '.6SSS6SSS54', '.6SS676SS54', '6SSS565SSs3', '6S6675543s3', '5SSS554Sss3', '5SSS543Sss2', '.5SSS3sss3.', '.4SSssss32.', '..4433322..'],
    kite: ['.66666554.', '6BBBB5zz53', '6BBBB5zz53', '6BB66553z3', '5555554443', '5zz55BBb42', '5zzz5BBb42', '.5zz5BBb3.', '.5zz5Bb32.', '..5z5Bb3..', '...4532...', '....32....'],
    helm: ['....66....', '...6SS4...', '..FESSD...', '.FFEESDC..', 'FFEEEDDCC.', 'FEEDDDDCC.', '666655443.', 'FAAAEAAAC.', 'FEEADACDC.', 'FEEADACCC.', '.EDADACC..', '..DC.CC...'],
    plate: ['...666666...', '.6655555544.', '665766665543', '657666655443', '665666655432', '.5445555443.', '...333322...'],
    idol: ['..7665..', '.666554.', '.6R65R4.', '.665543.', '..6114..', '.665543.', '66555433', '6.7654.3', '5566544.', '.665543.', '.6655432', '66555443', '43333221'],
    candle: ['.X...X...X.', '.X...X...x.', '.6...7...5.', '.65..6..54.', '..655655 4.', '...65554...', '.....6.....', '.....5.....', '....654....', '.....5.....', '....654....', '..6655433..', '..4333221..'],
    sceptre: ['.qR......', 'qRRr.....', '6RRr5....', '.65544...', '...4654..', '.....654.', '......654', '.......53'],
    pearls: ['..XxX......', '.X...x.....', 'X.....Xx...', 'x.......X..', '.X.......x.', '..xX....X..', '....xXxX...', '.....R.....'],
    ring: ['..qR..', '..Rr..', '.6554.', '6...43', '5...32', '.5432.'],
    sack: ['...55433...', '..567665...', '...pnnm....', '...pon.....', '..pooonm...', '.ppooonnm..', 'ppooooonnm.', 'pooooooonm.', 'pooooonnnm.', '.poooonnm..', '..mmmmmm...'],
    ruby: ['.qRR.', 'qqRRr', 'RRRrr', '.Rrr.', '..r..'], sapphire: ['.vBB.', 'vvBBb', 'BBBbb', '.Bbb.', '..b..'], emerald: ['.hGG.', 'hhGGg', 'hGGGg', 'GGGgg', '.ggg.'], amethyst: ['..w..', '.wUU.', 'wUUUu', '.UUu.', '..u..'], diamond: ['.ZZz.', 'ZZzZz', 'ZzZzz', '.Zzz.', '..z..'],
    ruby2: ['.R.', 'qRr', '.r.'], sapphire2: ['.v.', 'vBb', '.b.'], emerald2: ['.h.', 'hGg', '.g.'],
    chest: ['..566666666666666554..', '.5nooooo5ooooo5noooo4.', '5noooooo5ooooo5noooon4', '5pooooop6ooopo5ooooon3', '5nnnnnnn5nnnnn5nnnnnm3', '6666666666777766655543', '4mmmmmmm56kk54mmmmmmm2', '5nooooon56kk54noooonm3', '5nooooon46543onooooom3', '5nppoooo5ooooo5nooppm3', '5nooooon5noooo5noooon3', '5nnnnnnn5nnnnn5nnnnnm3', '5433333343333343333222'],
    chestopen: ['..566666666666666554..', '.5mmmmmm4mmmmm4mmmmm4.', '5mmmmmmm4mmmmm4mmmmmm3', '5mmkkkkk3kkkkk3kkkkmm3', '5kkk.5656.665.566.kkk3', '5kk566765667R5666565k3', '5555665667566567566554', '566555455556555455R543', '6666666666777766655543', '5nooooon56kk54noooonm3', '5nooooon56kk54nooooom3', '5nppoooo46543o5nooppm3', '5nooooon5noooo5noooon3', '5nnnnnnn5nnnnn5nnnnnm3', '5433333343333343333222'],
    coffer: ['..666666655..', '.65555555544.', '6b5566655b543', '6666666555443', '45555R5554432', '65R55555R5432', '6555666554432', '4333333222221'],
  };
  function item(S, name, x, y, o = {}) { const m = ITEMS[name]; if (!m) return; let w = 0; for (const r of m) w = Math.max(w, r.length); const M = METAL[o.metal || 'gold'], dim = o.dim || 0, pal = {}; for (let i = 0; i < 8; i++) pal[i] = at(M, i + dim * 1.1); for (const k in IPAL) pal[k] = dim < 0 ? mixc(IPAL[k], [18, 8, 20], Math.min(0.85, -dim * 0.2)) : IPAL[k]; pal['1'] = at(M, Math.max(0, 0.6 + dim));
    if (o.halo) { const X = Math.round(x - w / 2 - 1), Y = Math.round(y - m.length), r = o.halo, I = (i, j) => { const c = m[j] && m[j][o.flip ? w - 1 - i : i]; return c && c !== '.' && c !== ' '; }; for (let j = -r; j < m.length + 1; j++) for (let i = -r; i < w + r; i++) { let d = 9; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (I(i + a, j + b)) d = Math.min(d, Math.max(Math.abs(a), Math.abs(b))); if (d > 0 && d <= r) S.mix(X + 1 + i, Y + 1 + j, M[1], d < r ? 0.62 : 0.34); } } // (set off from what lies behind it)
    S.on(x - w / 2 - 1, y - m.length, w + 2, m.length + 2, (q) => q.map(m, 1, 1, pal, o.flip, LOOSE), { cast: o.cast === undefined ? 2 : o.cast, line: o.line || [40, 16, 8] }); return [Math.round(x - w / 2), Math.round(y - m.length + 1), w, m.length]; }

  function hoard(S0, o) {
    const { x0, x1, top, foot, clip, light, seed = 1 } = o, M = METAL[o.metal || 'gold'], mess = o.mess === undefined ? 0.6 : o.mess, R = rng(seed * 97 + 3), S = surf(S0.w, S0.h), gl = [], its = (o.items || []).slice().sort((a, b) => a[2] - b[2]);
    let ya = 1e9, yb = -1e9; for (let x = x0; x <= x1; x++) { ya = Math.min(ya, top(x)); yb = Math.max(yb, foot(x)); } const cl = (x, y) => !clip || clip(x, y);
    // the light on the heap: from the upper left on its skyline's slopes, brighter up on its shoulders, dark at the foot, in soft drifts
    const lv = (x, y) => { const t = top(x), f = foot(x), u = clamp((y - t) / Math.max(4, f - t), 0, 1), sl = clamp((top(x - 6) - top(x + 6)) / 12, -1, 1); const v = 3.2 + sl * 1.9 + (1 - u) * 0.8 - Math.pow(u, 3) * 1.7 + (vn(x / 11, y / 6, seed) - 0.5) * 3.4 * (0.4 + mess) + (light ? light(x, y) : 0); return v > 4 ? 4 + (v - 4) * 0.45 : v; };
    for (let x = Math.round(x0); x <= x1; x++) for (let y = Math.round(top(x)); y <= foot(x); y++) if (cl(x, y)) S.put(x, y, at(M, lv(x, y) - 2.6), LOOSE);
    for (let x = x0 + 2; x < x1 - 2; x += 2 + R() * 5) { const y = top(x); if (cl(Math.round(x), Math.round(y))) coin(S, x, y + 1, lv(x, y) + 0.8, ['edge', 'edge2', 'edge3', 'flat', 'half'][(R() * 5) | 0], M, LOOSE, clip); } // its ragged skyline
    const put = (n, x, y, q) => { const v = lv(x, Math.min(y, foot(x))); item(S, n, x, y, Object.assign({ metal: o.metal, halo: 3, dim: clamp(v - 3.4, -4, 0) * 0.8 }, q)); if (/crown|goblet|chest|ruby|sapph|emer|diam|sword|circlet/.test(n)) gl.push([Math.round(x - 2), Math.round(y - ITEMS[n].length + 3)]); };
    let ii = 0; for (let y = Math.floor(ya); y <= yb + 1; y += 2) { const odd = (y >> 1) % 2 ? 2 : 0; while (ii < its.length && its[ii][2] <= y) { const q = its[ii++]; put(q[0], q[1], q[2], q[3]); }
      for (let x = x0; x <= x1; x += 4) { const X = x + odd + (R() - 0.5) * (1 + mess * 2.4), t = top(X), f = foot(X), Y = y + (R() - 0.5) * mess * 1.6; if (Y < t || Y > f || R() < 0.08) continue; const kd = R() < 0.25 + (1 - mess) * 0.5 ? 'flat' : CK[(R() * CK.length) | 0], v = lv(X, Y) + (R() < 0.12 ? 1.5 : R() < 0.2 ? -1.2 : (R() - 0.5) * 0.9); coin(S, X, Y, v, kd, M, LOOSE, clip); if (v > 4.6 && R() < 0.12) gl.push([Math.round(X), Math.round(Y) - 1]); } }
    while (ii < its.length) { const q = its[ii++]; put(q[0], q[1], q[2], q[3]); }
    if (o.veil) S.each((x, y) => { const c = o.veil(x, y, S.get(x, y)); if (c) S.put(x, y, c, S.is(x, y)); });
    S0.stamp(S, 0, 0, { line: o.line === undefined ? [36, 14, 10] : o.line, cast: o.cast || 0 });
    if (o.spill) spill(S0, Object.assign({ metal: o.metal, seed: seed + 5 }, o.spill));
    return { glints: gl, light: lv };
  }
  // loose coins, a few small stacks and stones, scattered: thicker toward `to` (x)
  function spill(S, o) { const R = rng((o.seed || 1) * 53 + 1), M = METAL[o.metal || 'gold'], L = []; for (let i = 0; i < o.n; i++) { const u = Math.pow(R(), o.pow || 1), x = o.to === undefined ? o.x0 + u * (o.x1 - o.x0) : o.to + (R() < (o.to - o.x0) / (o.x1 - o.x0) ? -(o.to - o.x0) : o.x1 - o.to) * u; L.push([x, (typeof o.y0 === 'function' ? o.y0(x) : o.y0) + R() * ((typeof o.y1 === 'function' ? o.y1(x) : o.y1) - (typeof o.y0 === 'function' ? o.y0(x) : o.y0)), R(), R()]); }
    L.sort((a, b) => a[1] - b[1]); for (const [x, y, r, q] of L) { if (o.clip && !o.clip(Math.round(x), Math.round(y))) continue; S.on(x - 5, y - 9, 11, 13, (s) => { if (r < 0.1) stack(s, 5, 9, 2 + ((q * 3) | 0), 4.2, M); else if (r < 0.16) s.map(ITEMS[q < 0.35 ? 'ruby2' : q < 0.7 ? 'sapphire2' : 'emerald2'], 4, 7, IPAL, false, LOOSE); else coin(s, 5.5, 9, 4 + (q - 0.5) * 1.4, r < 0.6 ? 'flat' : r < 0.75 ? 'small' : r < 0.88 ? 'tip' : 'face', M); }, { line: [36, 14, 10], cast: 1 }); } }
  // veils for hoard(): ice: seen through clear blue ice, deeper below; murk: under dark water
  const ice = (o = {}) => { const C = (o.cols || ['#0e2350', '#1f4f92', '#3f8fca', '#8fd0f0', '#e2f8ff']).map(RGB), keep = o.keep === undefined ? 0.5 : o.keep, sd = o.seed || 3; return (x, y, q) => { // (gold and blue mixed go green: so a pixel is either ice, or metal shining through it, where the ice is clear)
    const L = (q[0] * 0.4 + q[1] * 0.45 + q[2] * 0.15) / 255 * 3.6, i = clamp(Math.floor(L), 0, 3), n = vn(x / 7, y / 6, sd), sat = Math.max(q[0], q[1], q[2]) - Math.min(q[0], q[1], q[2]), c = mixc(C[i], C[i + 1], clamp(L - i, 0, 1)), s = ((x + y * 0.7 + vn(x / 9, y / 9, sd + 1) * 7) % 27 + 27) % 27, v = sat > 90 && L > 1.9 && n < keep + (L > 2.9 ? 0.2 : 0) ? mixc(q, [255, 214, 150], 0.25) : c; return s < 1.1 ? mixc(v, C[4], 0.65) : s < 2.6 ? mixc(v, C[4], 0.25) : v; }; };
  function ground(K, fn, bw = 240) { const { W, H, E, by, X0 } = K, [c, g] = G.Art.canvas(bw, H), P = G.Art.pen(g), R = rng(17), x0 = W - bw, e = K.edge; // (the wall's foot in its own shade, a path worn out of the mouth and fading into the field)
    if (e) for (let y = 2; y < H; y++) { const ex = X0 + e[y] - x0; if (ex >= bw) continue; g.globalAlpha = 0.26; P.r(ex - 3, y, 3, 1, '#000000'); g.globalAlpha = 0.13; P.r(ex - 7, y, 4, 1, '#000000'); }
    for (let s = 0; s < 22; s++) { const t = s / 21; g.globalAlpha = 0.34 * (1 - t * 0.9); P.e(X0 + 92 - t * 120 - x0, by + 6 + Math.sin(t * 4) * 3 + (R() - 0.5) * 2, 13 - t * 7, 5 - t * 2, E.dirt); }
    g.globalAlpha = 1; if (fn) fn(P, x0, g, R); g.globalAlpha = 1; return c; }

  // ================================================================ what moves (all cheap: a few rects a frame, sprites made once)
  const SPR = new Map(), once = (k, f) => { let v = SPR.get(k); if (!v) SPR.set(k, (v = f())); return v; };
  const many = (...f) => (ctx, t) => { for (let i = 0; i < f.length; i++) f[i](ctx, t); };
  const glints = (pts, o = {}) => { const ev = o.every || 5, c = o.col || '#ffffff', c2 = o.col2 || '#fff2a8', n = Math.min(pts.length, o.max || 26), st = Math.max(1, pts.length / n), P = []; for (let i = 0; i < n; i++) { const p = pts[(i * st) | 0]; P.push([p[0], p[1], hsh(i, 3, 7), 0.8 + hsh(i, 4, 7) * 0.5]); }
    return (ctx, t) => { for (let i = 0; i < n; i++) { const p = P[i], h = ((t / ev) * p[3] + p[2]) % 1; if (h > 0.09) continue; const s = h < 0.02 || h > 0.07 ? 0 : h < 0.035 || h > 0.055 ? 1 : 2; if (s) { ctx.fillStyle = c2; ctx.fillRect(p[0] - s, p[1], s * 2 + 1, 1); ctx.fillRect(p[0], p[1] - s, 1, s * 2 + 1); } ctx.fillStyle = c; ctx.fillRect(p[0], p[1], 1, 1); if (s === 2) { ctx.fillRect(p[0] - 1, p[1], 3, 1); ctx.fillRect(p[0], p[1] - 1, 1, 3); } } }; };
  const embers = (o) => { const n = o.n || 8, C = o.cols || ['#ffd060', '#ff8a2a', '#d8401a', '#7a2418'], P = []; for (let i = 0; i < n; i++) P.push([hsh(i, 1, o.seed || 3), hsh(i, 2, o.seed || 3), 0.12 + hsh(i, 5, o.seed || 3) * 0.16]); const w = o.w || 20, rise = o.rise || 50;
    return (ctx, t) => { const wd = G.wind ? G.wind(t) : 0.5; for (let i = 0; i < n; i++) { const p = P[i], h = (t * p[2] + p[0]) % 1, x = o.x + (p[1] - 0.5) * w + Math.sin(h * 9 + i * 2) * 3 + h * h * wd * 14, y = o.y - h * rise; ctx.fillStyle = C[(h * C.length) | 0]; ctx.fillRect(x | 0, y | 0, h < 0.3 && i % 3 === 0 ? 2 : 1, 1); } }; };
  const puff = (r, col) => once('p' + r + col, () => { const n = r * 2 + 2, s = surf(n, n), C = [mixc(RGB(col), [255, 255, 255], 0.16), RGB(col), mixc(RGB(col), [0, 0, 0], 0.22)]; s.ell(n / 2, n / 2, r, r * 0.86, (x, y) => C[x + y < n - r * 0.7 ? 0 : x + y < n + r * 0.7 ? 1 : 2], LOOSE); return s.bake(null); });
  const smoke = (o) => { const n = o.n || 6, col = o.col || '#4a4044', w0 = o.w || 2, rise = o.rise || 50, a = o.a || 0.4, sp = o.speed || 0.13, sd = o.seed || 0, P = []; for (let r = w0; r < w0 + 7; r++) P.push(puff(r, col)); return (ctx, t) => { const wd = G.wind ? G.wind(t) : 0.6; for (let i = 0; i < n; i++) { const h = (t * sp + i / n + sd) % 1, im = P[Math.min(6, (h * 7) | 0)]; ctx.globalAlpha = a * (h < 0.1 ? h * 10 : 1 - Math.pow((h - 0.1) / 0.9, 1.7)); ctx.drawImage(im, (o.x + Math.sin(h * 6 + i * 2 + sd * 5) * 2.5 + h * wd * 16 - im.width / 2) | 0, (o.y - h * rise - im.height / 2) | 0); } ctx.globalAlpha = 1; }; };
  const drips = (L, col = '#a8e0ff', ev = 2.6) => (ctx, t) => { ctx.fillStyle = col; for (let i = 0; i < L.length; i++) { const [x, y, f] = L[i], h = (t / ev + hsh(i, 1, 5)) % 1; if (h < 0.55) ctx.fillRect(x, y, 1, h < 0.3 ? 1 : 2); else { const u = (h - 0.55) / 0.25; if (u < 1) ctx.fillRect(x, (y + 1 + u * u * f) | 0, 1, 2); else if (u < 1.35) { ctx.fillRect(x - 2, y + f, 1, 1); ctx.fillRect(x + 2, y + f, 1, 1); } } } };
  const pulse = (x, y, r, col, a = 0.3, sp = 2) => { const im = once('g' + r + col, () => { const [c, g] = G.Art.canvas(r * 2, r * 2), im2 = g.createImageData(r * 2, r * 2), q = col.split(',').map(Number); for (let Y = 0; Y < r * 2; Y++) for (let X = 0; X < r * 2; X++) { const d = Math.hypot(X + 0.5 - r, Y + 0.5 - r) / r, v = d < 0.28 ? 1 : d < 0.52 ? 0.62 : d < 0.76 ? 0.33 : d < 1 ? 0.13 : 0, j = (Y * r * 2 + X) * 4; im2.data[j] = q[0]; im2.data[j + 1] = q[1]; im2.data[j + 2] = q[2]; im2.data[j + 3] = v * 255; } g.putImageData(im2, 0, 0); return c; });
    return (ctx, t) => { const op = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * (0.86 + 0.14 * Math.sin(t * sp * 3 + x)); ctx.drawImage(im, (x - r) | 0, (y - r) | 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = op; }; };

  // ---------------------------------------------------------------- quiet: what stands behind a fight must not shout
  const LANDC = { lush: '#53743e', snow: '#b2c2d2', ash: '#5c4e44', cobble: '#4e5656', ice: '#80a6be', magma: '#50342c', hell: '#663228', styx: '#443850', throne: '#4c2a2a', brimstone: '#463234' };
  function quiet(S, STYLE, o = {}) { const { w, h, d, m } = S, flat = o.flat === undefined ? 0.45 : o.flat, sat = o.sat === undefined ? 0.84 : o.sat, ld = o.land === undefined ? 0.12 : o.land, L = RGB(LANDC[STYLE] || '#5a5650'), src = d.slice(), lu = new Float32Array(w * h); for (let i = 0; i < lu.length; i++) if (m[i]) lu[i] = src[i * 4] * 0.3 + src[i * 4 + 1] * 0.59 + src[i * 4 + 2] * 0.11;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { if (!m[i]) continue; const l = lu[i], y1 = Math.min(h - 1, y + 2), x1 = Math.min(w - 1, x + 2); let r = 0, g = 0, b = 0, n = 0; for (let Y = Math.max(0, y - 2); Y <= y1; Y++) for (let X = Math.max(0, x - 2), j = Y * w + X; X <= x1; X++, j++) if (m[j] && lu[j] - l < 44 && l - lu[j] < 44) { r += src[j * 4]; g += src[j * 4 + 1]; b += src[j * 4 + 2]; n++; } // (only toward pixels like it: edges stay crisp)
      const k = i * 4; r = src[k] + (r / n - src[k]) * flat; g = src[k + 1] + (g / n - src[k + 1]) * flat; b = src[k + 2] + (b / n - src[k + 2]) * flat; const v = r * 0.3 + g * 0.59 + b * 0.11; d[k] = (v + (r - v) * sat) * (1 - ld) + L[0] * ld; d[k + 1] = (v + (g - v) * sat) * (1 - ld) + L[1] * ld; d[k + 2] = (v + (b - v) * sat) * (1 - ld) + L[2] * ld; }
    if (S.sf) quiet(S.sf, STYLE, Object.assign({}, o, { flat: 0 })); return S; }
  const lay = (S, q, o) => { const w = q.w, m = q.m; let x0 = w, y0 = q.h, x1 = -1, y1 = -1; for (let y = 0, i = 0; y < q.h; y++) for (let x = 0; x < w; x++, i++) if (m[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } if (x1 < 0) return; const c = surf(x1 - x0 + 1, y1 - y0 + 1); for (let y = 0; y < c.h; y++) { const i = (y + y0) * w + x0; c.m.set(m.subarray(i, i + c.w), y * c.w); c.d.set(q.d.subarray(i * 4, (i + c.w) * 4), y * c.w * 4); } c.sf = null; S.stamp(c, x0, y0, o); if (q.sf) S.soft((z) => z.stamp(q.sf, 0, 0, { line: false })); };
  const floor = (K, g, C, fn, rag = 0.36) => { const ox = 240 - K.YW, L = RGB(LANDC[K.STYLE] || '#5a5650'); for (let y = Math.floor(C.cy - C.ry - 4); y < Math.min(K.H, C.cy + C.ry + 5); y++) for (let x = Math.floor(C.cx - C.rx - 26); x < K.YW; x++) { const way = x < C.cx - C.rx + 26 ? 0.46 * Math.exp(-Math.pow(Math.max(0, C.cx - C.rx + 12 - x) / 15, 2) - Math.pow((y - K.by - 11) / 7.5, 4)) : 0, b = Math.max(C.inside(x, y), way), d = b + (vn(x / 6, y / 3, 26) - 0.5) * Math.min(rag, 0.1 + b), h = hsh(x, y, 4); if (b < 0.02 || d < 0.05 || (d < 0.14 && h > 0.35)) continue; const c = fn(x, y, d); if (!c) continue; const q = mixc(c, L, 0.2); g.fillStyle = `rgb(${q[0] | 0},${q[1] | 0},${q[2] | 0})`; g.fillRect(x + ox, y, 1, 1); } };

  const kit = { lay, floor, WALL, LOOSE, HOLE, clamp, rng, RGB, mixc, hsh, vn, mat, at, METAL, surf, crack, hole, bone, skull, BONE, coin, item, hoard, ice, ground, once, many, glints, embers, smoke, drips, pulse };

  // ================================================================ the registry
  const REG = {}, DONE = new Map();
  const register = (id, p) => { REG[id] = p; }, has = (id) => !!REG[id];
  // the ground painted before a hideout (kept from one battle to the next) without what would lie on this field's water or lava
  function dry(bk, W, T) { if (!T.isWater) return bk; const w = bk.width, h = bk.height, x0 = W - w, L = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (T.isWater(x + x0, y)) L.push(x, y); if (!L.length) return bk; const [c, g] = G.Art.canvas(w, h); g.drawImage(bk, 0, 0); for (let i = 0; i < L.length; i += 2) g.clearRect(L[i], L[i + 1], 1, 1); return c; }
  // THE LAIR STANDS IN A WALL (user, 28 Dec: "Ensure that the bases of tame battles dont get in the way of fights. Units cannot kite if there is a large cave in the way, so move the art into something similar to the bases and fortresses").
  // So each is part of the cliff that runs up and down the field's edge (js/lairs_den.js), some 90 px deep at the way in, with nothing in the open and no pocket behind it to be caught in.
  const FRONT = 84, WALLX = 52; // FRONT: how far it stands out from the field's right edge, px
  // the wall each stands in: its stones' colours (base, dark, light) and its kind (js/scenery_castle.js)
  const hx = (c) => '#' + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const stone = (r, d, l, o) => { const b = RGB(r), dk = mixc(b, RGB(d), 0.62); return Object.assign({ wall: 'ruin', pal: { stone: r, dark: hx(dk), light: hx(mixc(b, RGB(l), 0.4)), roof: hx(mixc(b, RGB(d), 0.5)), trim: d, win: '255,190,110' } }, o); };
  // a painted surface whose left edge lay at field x a0, turned: a surface TW wide against the field's right edge. Of the columns that fall on one, the one with the darker line in it is kept row by row, so joints and outlines are not lost
  function turned(S, a0, t, W, H, TW) { const U = surf(TW, H), { w, d, m } = S, ox = W - TW; for (let X = 0; X < TW; X++) { const fa = t.from(X + ox) - a0, x0 = Math.floor(fa + 0.5), x1 = Math.max(x0 + 1, Math.floor(fa + 1 / t.k + 0.5)), dy = t.sk(t.from(X + ox + 0.5)); if (x1 <= 0 || x0 >= w) continue;
      for (let y = 0; y < H; y++) { const sy = y - dy; if (sy < 0 || sy >= S.h) continue; let b = -1, bl = 1e9; for (let x = Math.max(0, x0); x < Math.min(w, x1); x++) { const i = sy * w + x; if (!m[i]) continue; const j = i * 4, l = d[j] * 0.3 + d[j + 1] * 0.59 + d[j + 2] * 0.11; if (b < 0 || l < bl - 26) { b = i; bl = l; } } if (b < 0) continue; const j = b * 4, i = y * TW + X; U.d[i * 4] = d[j]; U.d[i * 4 + 1] = d[j + 1]; U.d[i * 4 + 2] = d[j + 2]; U.d[i * 4 + 3] = d[j + 3]; U.m[i] = m[b]; } }
    if (S.sf) U.sf = turned(S.sf, a0, t, W, H, TW); return U; }
  function build(T, E, id) {
    const p = REG[id], { W, H, STYLE } = E, key = `${id}:${STYLE}:${W}x${H}`; let D = DONE.get(key);
    if (!D) { // (a lair that is built as a solid thing on the ground, in the castles' own perspective, wall and all: js/lairs_den.js)
      const K = Object.assign(Object.create(kit), { W, H, STYLE, SNOWY: STYLE === 'snow' || STYLE === 'ice', E, T, id, by: Math.round(146 * H / 272) + 30, data: {} }), q = p.solid(K), { S, OX, TW } = q; quiet(S, STYLE, p.calm || {});
      // where the living stop (user, 30 Dec: "Ensure the dens themselves fit the hit box wall that they would make sense to"): at the stones' feet, and nowhere on the painted rock either, for all of it is drawn behind them: whoever stood there would stand on the face of the cliff.
      // The open ground before the way in is free, but for its innermost corner: no pocket to be caught in (SLOPE: so many px to the side for each row from one stone to the next)
      const e = [], feet = []; for (let y = 0; y <= H; y++) { let x = OX - 6; while (x < W - 24 && !q.solid(x + 0.5, y)) x++; feet.push(x); if (y < H) for (let i = 0; i < x - OX; i++) { const m = S.m[y * TW + i]; if (m === WALL || m === HOLE) { x = OX + i; break; } } e.push(x); } const SLOPE = 2.2, base = e.map((_, y) => { let m = W - 24; for (let r = Math.max(0, y - 34); r <= Math.min(H, y + 34); r++) m = Math.min(m, e[r] + Math.max(0, Math.abs(r - y) - 1) * SLOPE); return Math.floor(m); }), at1 = (y) => feet[clamp(Math.round(y), 0, H)];
      const face = S.bake(); if (q.over) face.getContext('2d').drawImage(q.over, 0, 0); /* (threads and such, half clear: TW x H) */ D = { c: face, x: OX, bk: q.floor(at1), live: q.live, top: H, low: 0, base }; if (DONE.size > 5) DONE.delete(DONE.keys().next().value); DONE.set(key, D); }
    const { c, x, bk, live, top, low, base } = D, at0 = (y) => base[clamp(Math.round(y), 0, H)];
    // nothing grows inside the stone or before it
    const off = (o, pad, tall) => o.x + pad >= at0(o.y) || o.x + pad >= at0(o.y - 6) || (o.x > W - FRONT - 6 - pad && o.y > top - 2 && o.y < low + tall);
    T.decor = T.decor.filter((o) => !off(o, 12, 20)); T.trees = T.trees.filter((o) => !off(o, 20, 48));
    const solids = []; for (let y = 0; y < H; y += 8) { let x0 = W; for (let q = y; q < y + 8; q += 2) x0 = Math.min(x0, at0(q)); solids.push({ x0, x1: W + 40, h: 400, side: -1, y0: y, y1: y + 8 }); }
    const pieces = [{ y: 0, draw: (ctx) => ctx.drawImage(c, x, 0) }]; if (live) pieces.push({ y: 1, draw: (ctx, time) => live(ctx, time) });
    const WX = W - WALLX, bw = Math.max(bk.width, W - WX + 14), [gr, g] = G.Art.canvas(bw, H), x1 = W - bw; g.drawImage(dry(bk, W, T), bw - bk.width, 0); // (the ground behind the wall, the wall's foot in its own shade, the lair's floor: one picture)
    return { pieces, back: (ctx) => ctx.drawImage(gr, x1, 0), solids, clear: null, wallX: WX, baseAt: () => at0 };
  }
  // where the beast waits: out in front of its hideout, tail, wings and legs clear of the stones (lairs/reach.js: how far each reaches behind itself at tier 1 / 2 / 3)
  const REACH = { red_dragon: [43, 64, 97], black_dragon: [42, 63, 96], green_dragon: [45, 67, 102], white_dragon: [43, 65, 98], blue_dragon: [43, 65, 98], phoenix: [47, 58, 68], spider_queen: [58, 61, 64], fourarm: [39, 41, 44], basilisk: [34, 40, 48] };
  const spot = (id, tier) => (REG[id] && REACH[id] ? Math.min(446, (REG[id].front || 484) - REACH[id][(tier || 1) - 1]) : 490);
  G.Lairs = { has, build, register, spot, stone, kit };

  // ================================================================ THE RED DRAGON: the great hall it took
  // (user, 30 Dec: "Similarly to how we turned the old cave art into a nice, more perspective fitting design, lets do that for all beast dens")
  // What still stands of a great hall, broken out of a black crag of splintered lava: scorched red masonry, its mighty arch burnt black round the rim, and the hoard pouring out of it over the ground.
  register('red_dragon', {
    calm: { flat: 0.12, sat: 0.9, land: 0.08 },
    solid(K) {
      const { W, H, STYLE: st, by, SNOWY: snow } = K, o = { dk: '#1c0a10', lt: '#ffd2a0' }, STONE = mat('#86493a', o), RING = mat('#4c3230', { dk: '#120810', lt: '#ffb888' }), PH = 1.1, UX = Math.sin(PH), UY = Math.cos(PH), MX = -46, MY = 2, TWH = 24, TH = 50, turn = Math.PI / 2 - PH;
      const P = (s, d) => [MX + s * UX - d * UY, by + MY + (s * UY + d * UX) * 0.5]; // (on the ground, seen from the way in: s along the hall's front, to the right, d out of it, toward the field)
      // cut stones of many lengths, chipped, a few gone, black with soot round the arch and in tongues above it
      const wall = (v, q) => { const flat = q.n[2] > 0.7, u = flat ? q.x * 1.1 : q.u, w = flat ? q.Y : q.z, c = Math.floor(w / 8), l = w - c * 8, L = 11 + hsh(c, 1, 3) * 6, a = (u + hsh(c, 2, 5) * L) / L, k = Math.floor(a), f = (a - k) * L, h = hsh(c, k, 7), dx = q.x - (W + MX), dy = q.Y - (by + MY) * 2, e = Math.hypot((dx * UX + dy * UY) / TWH, q.z / TH);
        const s = clamp(1.86 - e + (vn(q.wx / 4, q.z / 21, 21) - 0.45) * (q.z > TH * 0.7 ? 1.3 : 0.5), 0, 1) * (flat ? 0.4 : 1); v = v * 0.95 + 0.2 - s * 3.9;
        if (l < 1 || f < 1.05) return v - 1.8; if (h < 0.05 && !flat) return l > 6 || f > L - 2 ? v - 0.5 : v - 3; return v + (h - 0.5) * 1.7 + (l > 6.6 ? 0.8 : 0) + (f < 2.1 ? 0.45 : 0) + (l < 2.4 && f > L - 1.6 - h ? -1.4 : 0) + (vn(q.wx / 5, q.y / 5, 27) - 0.5) * 1.5 + (hsh(q.wx, q.y, 8) < 0.07 ? -0.9 : 0); };
      const ring = (v, q) => v * 0.95 - 0.8 + (hsh(q.wx, q.y, 8) < 0.1 ? -1 : 0) + (vn(q.wx / 3, q.y / 4, 33) - 0.5) * 2;
      // coins heaped at every slant, each with its lit rim; hollows between them
      const COIN = ['.bab.', 'baccd', '.eee.'], F = { a: 1.9, b: 0.9, c: 0.1, d: -0.9, e: -1.7 }, gold = (v, q) => { const y = q.y + Math.round((vn(q.wx / 6, q.y / 5, 51) - 0.5) * 5), r = Math.floor(y / 2), get = (r2, j) => { const x = q.wx + (r2 & 1) * 2 + Math.floor(hsh(r2, 1, 3) * 3), k = Math.floor(x / 5), t = COIN[j][x - k * 5], h = hsh(k, r2, 9); return t === '.' || h < 0.07 ? null : F[t] + (h - 0.5) * 1.5 + (h > 0.95 && t === 'a' ? 1.6 : 0); };
        let c = get(r, y & 1); if (c == null && !(y & 1)) c = get(r - 1, 2); return v * 0.86 - 1.75 + (vn(q.wx / 8, q.y / 6, 53) - 0.5) * 2 + (c == null ? -1.8 : c * 0.85); };
      // a chest: wood (tones 0-7) with bands of gold (10-17); a round lid
      const WOOD = mat('#7a4a2a', { dk: '#1a0a0c', lt: '#f0b878' }), CHEST = [...WOOD.slice(0, 8), WOOD[3], METAL.gold[1], ...METAL.gold], chest = ([x0, y0], z0) => { return (v, q) => { const u = q.x - W, a = Math.abs((u - x0) * UX + (q.Y - y0 * 2) * UY), z = q.z - z0; return a > 8.6 || Math.abs(a - 3.4) < 0.9 || Math.abs(z - 7.5) < 0.9 || (a < 1.6 && z > 4 && z < 9) ? 10 + clamp(v * 0.72, 0, 7) : clamp(v * 0.85 - (hsh(Math.floor(z / 2.5), 1, 3) < 0.4 ? 0.8 : 0), 0, 7); }; };
      const D = K.rock(K, { rock: ['#50444a', '#140a12', '#ecc0a0'], dark: ['#3c2220', '#2a1618', '#1b0e13', '#10080d'], mats: [STONE, RING, METAL.gold, CHEST], mouth: { x: MX, y: MY, w: TWH, h: TH, ph: PH }, edge: { open: [-20, 47] }, tops: st === 'lush' ? [['#2a4420', '#3e612a', '#577f36', '#749a48'], 0.8, 0.45] : undefined,
        build(Q) {
          // the crag: splinters of black lava round the hall
          Q.stone(-6, by - 40, 0, 34, 44, 58, { n: 11, k: 0.7 }); Q.stone(10, by - 8, 0, 30, 40, 56, { n: 10, tone: -0.2 }); Q.stone(-40, by - 48, 0, 26, 34, 40, { n: 10, k: 0.7 }); Q.stone(-7, by + 6, 0, 15, 20, 50, { n: 9, k: 0.74 }); Q.stone(-1, by - 20, 0, 19, 26, 64, { n: 10, k: 0.72 }); Q.stone(-62, by - 24, 0, 17, 22, 32, { n: 9, k: 0.72 }); Q.stone(-80, by - 9, 0, 7, 11, 13, { n: 7 });
          for (const [x, y, r, h, fx, fy, t, u] of [[-73, -18, 9, 40, 0, -0.52, 1, 0.1], [-63, -30, 13, 66, 0.06, -0.36, 0.4, 0.12], [-45, -38, 15, 86, 0.05, -0.2, 0.9, 0.16], [-22, -38, 19, 98, 0.03, -0.09, 0.15, 0.05], [-3, -30, 14, 82, 0, 0.08, 0.1, 0.2], [-33, -30, 9, 70, 0.1, -0.02, 0.5, 0.1]]) Q.pillar(x, by + y, 0, r, h, { n: 5, top: u, fx, fy, t, tone: -0.1 });
          for (const [x, y, r, h, fy] of [[-54, -92, 9, 30, -0.4], [-60, 84, 9, 28, -0.45], [-48, 78, 11, 40, -0.2]]) Q.pillar(x, by + y, 0, r, h, { n: 5, top: 0.12, fy });
          // the hall's front, broken down in steps
          for (const [s0, s1, h, t] of [[-43, -34, 30, 0], [-34, -25, 52, 0.1], [-25, -12, 68, 0], [-12, 3, 78, 0.15], [3, 13, 70, 0], [13, 24, 74, 0.1], [24, 34, 60, 0]]) { const [x, y] = P((s0 + s1) / 2, -9); Q.box(x, y, 0, (s1 - s0) / 2, 9, h, { t: turn, m: 1, tex: wall, top: 1, tone: t }); }
          // the arch: wedge stones round the way in, standing out from the wall; one is gone, one has slipped
          const N = 13, A = TWH + 4, B = TH + 4; for (let i = 0; i < N; i++) { const a = Math.PI * (i + 0.5) / N, ca = Math.cos(a), sa = Math.sin(a), nl = Math.hypot(ca / A, sa / B), nu = ca / A / nl, nz = sa / B / nl, w = Math.PI * Math.hypot(A * sa, B * ca) / N / 2 - 0.35, [x, y] = P(A * ca, -3); if (i === 3) continue; const F = [-UY, UX], R = [nu * UX, nu * UY, nz], T = [-nz * UX, -nz * UY, nu], key = i === 6;
            Q.hull(x, y, B * sa - (i === 8 ? 2 : 0), [[...R, key ? 8 : 5], [-R[0], -R[1], -R[2], 4.4], [...T, w], [-T[0], -T[1], -T[2], w], [F[0], F[1], 0, key ? 9 : 7], [-F[0], -F[1], 0, 7]], 15, { m: 2, tex: ring, keep: 1, tone: (hsh(i, 1, 4) - 0.5) * 0.9 }); }
          // the hoard, out of the dark and over the ground
          for (const [s, d, a, b, c] of [[4, -32, 17, 20, 24], [-9, -12, 14, 16, 12], [11, -10, 12, 15, 17], [2, 4, 20, 14, 8], [-13, 14, 14, 12, 4.5], [9, 18, 16, 12, 5]]) { const [x, y] = P(s, d); Q.stone(x, y, 0, a, b, c, { n: 0, m: 3, tex: gold, keep: 1, inn: 1, t: turn }); }
          { const c = P(-3, -8), z0 = 11, L = [[UX, UY, 0, 10], [-UX, -UY, 0, 10], [-UY, UX, 0, 6], [UY, -UX, 0, 6], [0, 0, -1, 7]]; for (const a of [0.45, 0.95, 1.45, 1.95, 2.5]) L.push([-UY * Math.cos(a), UX * Math.cos(a), Math.sin(a), 6.2 + Math.sin(a) * 1.4]); Q.hull(c[0], c[1], z0 + 7, L, 15, { m: 4, tex: chest(c, z0), keep: 1, inn: 1, tone: -0.3 }); }
          // what has fallen of it; the stump of a pillar
          for (const [s, d, a, b, c, t, f] of [[-27, 24, 5, 6, 6, 0.9, 0.12], [-41, 26, 4, 5, 4, 0.3, 0], [31, 20, 6, 7, 7, 1.1, 0]]) { const [x, y] = P(s, d); Q.box(x, y, 0, a, b, c, { t, fy: f, m: 1, tex: wall, top: 1, keep: 1 }); }
          { const [x, y] = P(-36, 13); Q.box(x, y, 0, 8, 8, 4, { t: turn, m: 1, top: 1, keep: 1, tex: ring }); Q.pillar(x, y, 4, 6, 25, { n: 9, m: 1, keep: 1, top: 0.92, cut: [[-0.5, 0.3, 0.8, 8]], tex: (v, q) => (Math.abs(q.z % 9 - 4) < 0.6 ? v - 1.6 : v + (hsh(q.wx, q.y, 8) < 0.1 ? -1 : 0)) }); }
          return false;
        } });
      const { S, OX, TW, m, hot } = D;
      for (let y = 0; y < H; y++) { let on = 0, way = y > by - 24 && y < by + 52; for (let x = TW - 40; x < TW; x++) if (S.is(x, y)) on = 1; else if ((on && !way) || x > TW - 12) S.put(x, y, at(D.M, 0.8), WALL); } // (nothing of the field behind the crag)
      { const [x, y] = P(12, 1), [a, b] = D.pt(x, y, 11); K.item(S, 'crown', a, b, { cast: 1, dim: -0.5 }); }
      if (hot || st === 'ash') { const C = ['#8a2410', '#e8641c', '#ffb648'].map(RGB), R = rng(31); for (const [x0, y0, l] of [[-58, -66, 14], [-34, -84, 15], [-14, -96, 13], [-10, -30, 15], [-22, 38, 11], [-46, 84, 13], [-40, -122, 12], [-18, 72, 14]]) { let x = W + x0 - OX, y = by + y0; for (let q = 0; q < l; q++, y++) { const X = Math.round(x), i = y >= 0 && y < H ? D.who[y * TW + X] : -1; if (i < 0 || D.Q[i].m || S.is(X, y) !== WALL) continue; S.put(X, y, C[q < 2 || q > l - 3 ? 0 : hsh(q, x0, 2) < 0.45 ? 2 : 1], WALL); if (S.is(X + 1, y) === WALL) S.mix(X + 1, y, C[0], 0.55); x += (R() - 0.5) * 2.2; } } } // (the fire below shows in the cracks, where the land is hot)
      // the ground burnt black in tongues before the way in, coins that rolled away
      const paint = (g, at) => { const R = rng(12), [mx, my] = at(MX, by + MY); for (let n = 0; n < 420; n++) { const a = 1.75 + R() * 1.75, l = 14 + R() * R() * 60, x = mx + Math.cos(a) * l * 1.1 - 4, y = my + Math.sin(a) * l * 0.55 + 6; if (vn(a * 6, 1, 3) < l / 62) continue; g.globalAlpha = 0.16 + 0.3 * (1 - l / 74); g.fillStyle = '#160a0c'; g.fillRect(Math.round(x), Math.round(y), 2 + (R() * 3 | 0), 1); }
        g.globalAlpha = 1; for (let n = 0; n < 15; n++) { const a = 1.5 + R() * 1.5, l = 24 + R() * R() * 46, x = Math.round(mx + Math.cos(a) * l * 1.05), y = Math.round(my + Math.sin(a) * l * 0.55 + 7), M = METAL.gold, f = R() < 0.3; g.globalAlpha = 0.4; g.fillStyle = '#120a0c'; g.fillRect(x - 1, y + 1, 4, 1); g.globalAlpha = 1; for (const [i, j, t] of f ? [[0, -1, 5], [1, -1, 4], [0, 0, 4], [1, 0, 2]] : [[-1, 0, 4], [0, -1, 5], [1, -1, 5], [0, 0, 4], [1, 0, 3], [2, 0, 2]]) { g.fillStyle = `rgb(${M[t].map(Math.round)})`; g.fillRect(x + i, y + j, 1, 1); } } };
      return { S, OX, TW, solid: D.solid, floor: K.rockFloor(K, D, { paint, bits: [[46, 16, 3], [70, -6, 2]] }), live: K.many(K.pulse(m[0] + 4, by - 8, 16, '255,120,40', 0.12, 0.4), K.embers({ x: m[0] - 2, y: by - 4, w: 34, n: 5, rise: 60, seed: 6 })) };
    },
  });
})();
