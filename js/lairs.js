// ===== WARCAMP — the hideouts of the legendary beasts (their tame fights), on the field's right edge like the cave den =====
// A painter paints its hideout from the front, as told below; build() then turns the finished pixels to look at the field from its right edge, as a castle's gatehouse does, and sets them in a wall that runs up and down that edge (THE LAIR STANDS IN A WALL, below).
// G.Lairs = { has(id), build(T, E, id) -> what G.EnemyScenery hands on (js/scenery.js), register(id, painter), kit }
//
// A PAINTER: G.Lairs.register('red_dragon', { spr(K), back(K), live(K), cw })            (one per beast, see the end of this file)
//   spr(K)  -> the surface (or canvas) of all that stands still, K.CW x K.H, its right edge on the field's right edge. Painted once.
//   back(K) -> optional: a canvas drawn on the ground under everyone, its right edge on the field's (default: K.ground(K)).
//   live(K) -> optional: returns (ctx, time) => {}, called every frame, in FIELD coordinates (K.X0 + sprite x). Make all lists in live(K), none per frame.
//              (K.T and K.E are only there while it is built: in the returned function use the kit's own live helpers.)
//   yard(K) -> the border of its forecourt: a surface K.YW x K.H whose RIGHT edge is the field's right edge (field x = K.YX0 + x), drawn before the hideout. What stands is WALL: bodies stop at it.
//   set     -> how far the whole hideout is set back off the field, px (default 10: that much of its right side is out of sight)
//   calm    -> how far the finished picture is quieted (quiet() below; default { flat: 0.45, sat: 0.84, land: 0.12 }). A hideout is the background of a fight: ONE idea, low (its top not over about y 85 of 272),
//              no wall up the whole edge, a short plain border, few props, next to nothing moving. The beast before it is what the eye should go to (measured 24 Dec: about a sixth of the last 200 px).
//   mx      -> the middle of its mouth in the sprite (default 105): there it keeps its height when it is turned. wall(K) -> the wall it stands in: G.Lairs.stone('#base', '#dark', '#light', { wall: 'ruin' | 'rock' .., moss, webs, reeds }); the legends' own: WALLS
//   S.over  -> optional: a canvas (K.CW x K.H) of half clear threads and such, laid over the finished sprite. In live(K) every point goes through K.turn(field x, y) -> [x, y], where it has gone.
//   cw      -> the sprite's width (default 160). K.data is yours: put there in spr what live needs (glint points...).
// K = the kit below plus { W, H, STYLE, SNOWY, E, T, CW, X0 (= W - CW + set), YW, YX0 (= W - YW), by (the opening's sill), WX (sprite x of the plain wall's edge, W - 52), id, data, S (after spr) }.
//
// COLOURS  RGB('#hex') -> [r, g, b]; mixc(a, b, t); mat(base, { dk, lt, kd, kl }) -> 9 tones, 0 darkest, 4 the base, 8 lightest (hue-shifted);
//          METAL.gold / pale / tarnish / copper / silver: 8 tones; at(M, v) -> the tone nearest v. All light is counted in tones ("steps").
// NOISE    hsh(a, b, seed) 0..1, vn(x, y, seed) smooth 0..1, rng(seed).
// SURFACE  S = surf(w, h): pixels S.d, kinds S.m (0 nothing, WALL 1 stops bodies, LOOSE 2 does not, HOLE 3 dark inside).
//          S.put(x, y, rgb, kind) S.get S.is(x, y) S.tone(x, y, f -1..1) S.mix(x, y, rgb, t) S.poly(pts, rgb | (x, y) => rgb | null, kind) S.ell(cx, cy, rx, ry, c, kind)
//          S.line(x0, y0, x1, y1, c, w, kind) S.map(rows, x, y, pal, flip, kind) (a picture in text) S.each(fn(x, y, kind)) S.rim(up, down) lit / dark edge pixels
//          S.on(x, y, w, h, (s) => {...}, o) a small surface laid on S; S.stamp(S2, dx, dy, { line: rgb | false, cast: px of shadow thrown right-down })
//          S.soft((s) => {...}) a layer over everything that gets no outline (grass, snow, webs). S.bake(opts) -> canvas with the game's dark outline (null: none). Big parts: one surface each, painted back to front, S.stamp: the outlines between them come by themselves.
// LAYOUT   rockEdge({ H, wall, out, top, bot, seed }) -> edge x per row of a natural wall with a buttress `out` px out between top and bot. For masonry use whole stones (below).
// STONE    rockFace(S, { edge(y) | array, x1, y0, y1, mat, seed, light(x, y), clip(x, y) }) natural cliff: tilted slabs, bedding, ledges, fissures.
//          masonry(S, { in(p, q), whole, box [x0, y0, x1, y1], mat | mats [[mat, share]...], ch [lo, hi] course height, bw [lo, hi] block width, light(x, y), chip, miss, proud, patch, seed, map, clip, k })
//            whole: keep a stone if its middle is inside, so an edge breaks along the joints (true or (p, q) => bool). map(x, y) -> [p, q, light] bends it (see tower).
//          tower(S, { cx, r, foot, brk(p) top line (y), whole, back(p) far rim, backLight(x, y), flare, bow, ...masonry }) a round tower, hollow where it is broken. returns { map, at(p, y) -> [x, y] on its face }
//          archShape({ cx, sill, hw, spring, pt }) -> { d(x, y) px outside the opening (< 0 inside), crown } (pt 0 round, > 0 pointed); arch(S, { shape, t, n, gone [[side, i]], mat, seed, jambs }) voussoirs + jamb stones
//          band(S, x0, x1, y | y(x), h, mat, light(x)) a moulding; merlons(S, { x0, x1, y, w, gap, h, mat, gone }); buttress(S, { x, w, top, bot, mat }); slit(S, x, y, h, glow [rgb..]);
//          crack(S, x, y, len, { a, seed, col, lit }); block(S, x, y, w, h, angle, mat, seed) a fallen cut stone; rubble(S, { x0, x1, y(x), n, size [lo, hi], mat, seed }); scree(...) small stones, same options
// INSIDE   hole(S, { in(x, y), box, cols [rim .. deep], mat, reveal, step, glow(x, y) }) a deep opening: dark inside, its far (right) wall's thickness lit (mat, reveal px), the brow's underside dark; cut into rock already painted it lights the rim
// WOOD etc beam(S, x0, y0, x1, y1, w, { char, seed }), banner(S, x, y, w, h, { col, trim, mark, burnt, seed }), bone(S, x0, y0, x1, y1), skull(S, x, y, big)
// HOARD    hoard(S, { x0, x1, top(x), foot(x), clip(x, y), light(x, y), metal, mess 0..1, items [[name, x, y, { flip, dim }]], spill { n, x0, x1, y0, y1 }, veil(x, y, rgb) -> rgb, seed })
//            a heap laid coin by coin, back to front; each item sinks in where its foot stands. returns { glints }. veil recolours it all: ice(...) and murk(...) make one (frozen, drowned):
//            ice({ keep: how much of the gold shows through 0..1, cols }), murk({ y0: the water line, depth, col, lit })
//          spill(S, { n, x0, x1, to (thickest there), y0, y1 (numbers or f(x)), metal, clip }) loose coins, small stacks, gems; coin(S, x, y, tone, kind of coin, metal); stack(S, x, y, n, tone, metal) n coins piled up; stacks(S, { x0, x1, y, rows, hi(x), metal, seed }) neat rows of them; ingots(S, x, y, rows, n, metal)
//          item(S, name, x, y, { flip, dim, metal }) (x, y = the middle of its foot); names: Object.keys(ITEMS): crown, circlet, goblet, goblet2 (tipped), ewer, sword, blade, axe, shield, kite, helm, plate,
//            idol, candle, sceptre, pearls, ring, sack, ruby, sapphire, emerald, amethyst, diamond, ruby2, sapphire2 (small), chest, chestopen, coffer
// LAND     landTops(S, STYLE, { amt }) snow / ash / moss on everything's upper edges (call it on each part before stamping); landFoot(S, STYLE, { x0, x1, y(x), n, seed }) tufts, drifts, shards at the foot
//          ground(K, (P, x0, g, R) => {}) the default ground layer: the wall's shade, a worn path; then your own marks
// QUIET    quiet(S, STYLE, { flat, sat, land }) flattens small contrasts, dulls the colours, draws them toward the land's; lay(S, q, o) = S.stamp of a big surface with little on it, much quicker
//          court(K, { cx, rx, ry, ... }) the line of a small forecourt's border: { far, near (points { x, y, u, nx, ny }), A, B (the gateposts' feet), inside(x, y) > 0 in it }; footShade(g, run, dx) its shade on the ground;
//          floor(K, g, C, fn) its floor: fn(x, y, d) -> rgb | null, d 0 at the border .. 1 in the middle, ragged at its rim
// LIVE     each makes a (ctx, time) => {}: glints(pts, { every, col }), embers({ x, y, w, n, rise, cols, seed }), smoke({ x, y, n, rise, w, col, a, seed }), flames([[x, y, size], ...], pal),
//          drips([[x, y, fall], ...], col), arc([[x0, y0, x1, y1], ...], { col, every }), pulse(x, y, r, 'r,g,b', a, speed) a stepped glow; many(...fns) runs them all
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

  // ---------------------------------------------------------------- layout: a natural wall's edge, and a buttress swelling out of it
  function rockEdge(o) {
    const { H, wall, out = 0, top = 0, bot = 0, seed = 4517 } = o, R = rng(seed), p1 = R() * 6, p2 = R() * 6, e = new Float32Array(H + 1), lobes = [], sh = o.shoulder || 16;
    for (let y = -20 + R() * 20; y < H + 40; y += 26 + R() * 34) lobes.push([y, 5 + R() * 14, 2 + R() * 7]);
    let blk = 0, run = 0; for (let y = 0; y <= H; y++) {
      if (run-- <= 0) { run = 1 + ((R() * 7) | 0); blk = clamp(blk + ((R() * 5) | 0) - 2, -3, 3); if (R() < 0.12) blk += 3 + ((R() * 3) | 0); }
      let v = wall + Math.sin(y * 0.083 + p1) * 2.4 + Math.sin(y * 0.21 + p2) * 1.2 + blk; for (const [ly, lh, la] of lobes) { const t = (y - ly) / lh; if (t > -1 && t < 1) v -= la * (1 + Math.cos(t * Math.PI)) / 2; }
      if (out && y >= top - sh && y <= bot) { const s = y < top ? (1 - Math.cos(((y - (top - sh)) / sh) * Math.PI)) / 2 : 1; v = Math.min(v, wall - out * s + blk * 0.5); }
      e[y] = Math.round(v); }
    return e;
  }

  // ---------------------------------------------------------------- natural rock: tilted slabs, beds, ledges, fissures (the cave den's rock, in clean tones)
  function rockFace(S, o) {
    const { edge, mat: M, seed = 7 } = o, x1 = o.x1 || S.w, y0 = o.y0 || 0, y1 = o.y1 || S.h, k = o.k || WALL, R = rng(seed * 77 + 5), E = typeof edge === 'function' ? edge : (y) => edge[clamp(y | 0, 0, edge.length - 1)], light = o.light, clip = o.clip;
    const SX = o.sx || 24, SY = o.sy || 14, tilt = o.tilt || 0.08, nx = Math.ceil(S.w / SX) + 3, ny = Math.ceil(S.h / SY) + 3, sp = [], V = new Float32Array(S.w * S.h), mk = new Uint8Array(S.w * S.h);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const l = R(); sp.push({ x: (i - 0.85 + R() * 0.7) * SX, y: (j - 0.85 + R() * 0.7) * SY + (i - 1) * SX * tilt, f: l < 0.2 ? 1.4 : l < 0.5 ? 0.5 : l < 0.8 ? -0.5 : -1.5, gx: (R() - 0.5) * 0.1, gy: (R() - 0.4) * 0.14 }); }
    for (let y = y0; y < y1; y++) { const ex = Math.max(0, E(y)), sl = E(y) - E(y - 3); for (let x = ex; x < x1; x++) { if (clip && !clip(x, y)) continue;
      const i0 = Math.floor(x / SX) + 1, j0 = Math.floor((y - (i0 - 1) * SX * tilt) / SY) + 1, wx = x + (vn(x / 6, y / 6, seed) - 0.5) * 5, wy = y + (vn(x / 6 + 40, y / 6, seed) - 0.5) * 4; let a = null, b = null, da = 1e9, db = 1e9;
      for (let j = Math.max(0, j0 - 2); j <= Math.min(ny - 1, j0 + 2); j++) for (let i = Math.max(0, i0 - 2); i <= Math.min(nx - 1, i0 + 2); i++) { const q = sp[j * nx + i], dx = (wx - q.x) * 0.62, dy = wy - q.y, dd = dx * dx + dy * dy; if (dd < da) { db = da; b = a; da = dd; a = q; } else if (dd < db) { db = dd; b = q; } }
      const gap = Math.sqrt(db) - Math.sqrt(da), dd = x - ex; let v = 4 + a.f + (x - a.x) * a.gx + (y - a.y) * a.gy + (vn(x / 9, y / 9, seed + 3) - 0.5) * 1.2 + (hsh(x, y, seed) < 0.06 ? -1 : 0);
      if (gap < 1.2 && b) v += a.f < b.f ? -1.8 : a.f > b.f ? 0.9 : -0.6; // where a slab drops behind its neighbour; the higher one's lit lip
      if (sl > 0 && dd < 7) v -= 1.8 * (1 - dd / 7); else if (sl < 0 && dd < 4) v += 1; else if (dd < 2) v += 1.2;
      if (light) v += light(x, y); V[y * S.w + x] = v; S.put(x, y, at(M, v), k); mk[y * S.w + x] = 1; } }
    const add = (x, y, f) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= S.w || y >= S.h) return; const i = y * S.w + x; if (!mk[i]) return; V[i] += f; S.put(x, y, at(M, V[i]), k); };
    const area = (y1 - y0) * (x1 - Math.max(0, E((y0 + y1) >> 1))) / 7000;
    for (let n = 0; n < 34 * area; n++) { const Y = y0 + R() * (y1 - y0), X = E(Y) + R() * (x1 - E(Y)) - 6, len = 10 + R() * 44, t2 = tilt + (R() - 0.5) * 0.08, A = 0.4 + R() * 1.8, fr = 0.06 + R() * 0.12, ph = R() * 6, th = R() < 0.25 ? 2 : 1; // wavy bedding planes
      for (let s = 0; s <= len; s++) { const pin = Math.sin(s / len * Math.PI); if (R() > 0.25 + pin * 1.2) continue; const x = X + s, y = Y + s * t2 + Math.sin(x * fr + ph) * A; for (let t = 0; t < (pin > 0.5 ? th : 1); t++) add(x, y + t, -1.8 * (0.5 + pin / 2)); if (pin > 0.3) add(x, y + (pin > 0.5 ? th : 1), 1); } }
    for (let n = 0; n < 14 * area; n++) { const Y = y0 + R() * (y1 - y0), X = E(Y) + 1 + R() * (x1 - E(Y) - 12), len = 5 + R() * 14, t2 = tilt + (R() - 0.5) * 0.1; for (let s = 0; s <= len; s++) { const x = X + s, y = Y + s * t2; add(x, y, 1.8); add(x, y + 1, -2.4); add(x, y + 2, -1.2); } } // ledges
    for (let n = 0; n < 5 * area; n++) { let x = E((y0 + y1) >> 1) + R() * (x1 - E((y0 + y1) >> 1)), y = y0 + R() * (y1 - y0) * 0.8; for (let s = 0, l = 16 + R() * 40; s < l; s++) { add(x, y, -3); if (s > 2 && s < l - 3) add(x - 1, y, -1.4); add(x + 1, y, 0.9); y++; if (R() < 0.35) x += R() < 0.55 ? -1 : 1; } } // fissures
    return { V, add };
  }

  // ---------------------------------------------------------------- laid stone: courses of cut blocks, each with a lit upper and left edge, mortar, chips, holes
  function masonry(S, o) {
    const sd = o.seed || 1, [c0, c1] = o.ch || [5, 7], [w0, w1] = o.bw || [8, 15], k = o.k || WALL, map = o.map, In = o.in, clip = o.clip, light = o.light, box = o.box || [0, 0, S.w, S.h], R = rng(sd * 31 + 7);
    const mats = o.mats || [[o.mat, 1]], chip = o.chip === undefined ? 0.3 : o.chip, miss = o.miss || 0, proud = o.proud === undefined ? 0.05 : o.proud, patch = o.patch === undefined ? 1.3 : o.patch, mort = o.mort === undefined ? 2.7 : o.mort;
    const [Q0, Q1] = (o.q || [box[1] - 24, box[3] + 24]).map(Math.floor), [P0, P1] = (o.p || [box[0] - 24, box[2] + 24]).map(Math.floor), np = Math.ceil(P1 - P0), rows = [], qm = new Int16Array(Math.ceil(Q1 - Q0) + 1);
    const pick = () => { let r = R(); for (const [M, s] of mats) { if (r < s) return M; r -= s; } return mats[0][0]; };
    for (let q = Q0; q < Q1;) { const h = c0 + ((R() * (c1 - c0 + 1)) | 0), prev = rows.length ? rows[rows.length - 1] : null, st = [], id = new Int16Array(np); let p = P0 - R() * w1;
      while (p < P1) { let w = w0 + ((R() * (w1 - w0 + 1)) | 0); p = Math.round(p); if (prev) for (let t = 0; t < 4 && prev.j.has(p + w); t++) w += 2; const r = R(), s = { l: p, w, m: pick(), j: R() < 0.2 ? -0.9 : R() < 0.3 ? 0.8 : 0, c: R() < chip ? 1 + ((R() * 4) | 0) : 0, cz: 1 + ((R() * 2.4) | 0), t: r < miss ? 1 : r < miss + proud ? 2 : 0 };
        const cp = p + w / 2, cq = q + h / 2; s.in = !In || In(cp, cq); for (let x = Math.max(0, p - P0); x < Math.min(np, p + w - P0); x++) id[x] = st.length; st.push(s); p += w; }
      const j = new Set(); for (const s of st) { j.add(s.l); j.add(s.l + 1); j.add(s.l - 1); } for (let y = Math.max(0, Math.floor(q - Q0)); y < Math.min(qm.length, q - Q0 + h); y++) qm[y] = rows.length; rows.push({ q, h, st, id, j }); q += h; }
    const wh = typeof o.whole === 'function' ? o.whole : null, W1 = o.whole === true;
    for (let y = Math.max(0, box[1]); y < Math.min(S.h, box[3]); y++) for (let x = Math.max(0, box[0]); x < Math.min(S.w, box[2]); x++) {
      if (clip && !clip(x, y)) continue; let p = x, q = y, f = 0; if (map) { const v = map(x, y); if (!v) continue; p = v[0]; q = v[1]; f = v[2]; }
      const qi = Math.floor(q - Q0), pi = Math.floor(p - P0); if (qi < 0 || qi >= qm.length || pi < 0 || pi >= np) continue; const ri = qm[qi], r = rows[ri], s = r.st[r.id[pi]];
      if (W1 || (wh && wh(p, q)) ? !s.in : In && !In(p, q)) continue;
      const lq = Math.floor(q) - r.q, lp = Math.floor(p) - s.l, hh = r.h, ww = s.w; if (light) f += light(x, y);
      let v = 4 + s.j + f + (patch ? (vn(p / 13, q / 10, sd + 9) - 0.5) * 2 * patch : 0); const sq = Math.floor(vn(p / 13, q / 10, sd + 9) * 0);
      if (lq >= hh - 1 || lp >= ww - 1) v = v - s.j - mort + sq; // mortar
      else if (s.t === 1) v += lq === 0 ? -4 : lp >= ww - 3 ? -1.2 : lq >= hh - 2 ? -1 : -3.4; // a stone gone: a dark socket, its right cheek and its bed lit
      else {
        if (lq === 0) v += 1.3; else if (lq === hh - 2) v -= 0.8; if (lp === 0) v += 0.7; else if (lp === ww - 2) v -= 0.7;
        if (s.t === 2) v += 0.6; const gr = hsh(x, y, sd + 4); v += gr < 0.07 ? -1 : gr > 0.95 ? 0.8 : 0;
        if (s.c) { const a = s.c === 1 || s.c === 3 ? lp : ww - 2 - lp, b = s.c < 3 ? lq : hh - 2 - lq, t = a + b; if (t < s.cz) v -= mort; else if (t === s.cz) v += s.c < 3 ? 0.9 : -0.9; } // a corner knocked off
      }
      if (lq < 2 && ri > 0) { const a = rows[ri - 1], u = a.st[a.id[pi]]; if (u.t === 2 && u.in) v -= lq ? 1 : 1.8; } // the shadow under a proud stone
      S.put(x, y, at(s.m, v), k);
    }
    return { rows };
  }

  // a crooked crack, dark with a lit edge on its right; a: its heading (radians, PI / 2 = down)
  function crack(S, x, y, len, o = {}) { const R = rng(o.seed || 3), col = o.col, a0 = o.a === undefined ? Math.PI / 2 : o.a; let a = a0; for (let s = 0; s < len; s++) { if (col) S.mix(x, y, col, 0.9); else S.tone(x, y, -0.62); if (s > len * 0.15 && s < len * 0.6 && o.w !== 1) { if (col) S.mix(x - 1, y, o.lit || col, 0.6); else S.tone(x - 1, y, -0.4); } if (!col) S.tone(x + 1, y, 0.16); x += Math.cos(a); y += Math.sin(a); if (R() < 0.45) a = a0 + (R() - 0.5) * 1.7; if (R() < 0.09 && len > 7) crack(S, x, y, len * (0.25 + R() * 0.3), Object.assign({}, o, { a: a0 + (R() < 0.5 ? -0.9 : 0.9), seed: (R() * 1e6) | 0, w: 1 })); } }

  // ---------------------------------------------------------------- arches
  const archShape = (o) => { const { cx, sill, hw, spring, pt = 0 } = o, R = hw + pt, am = Math.acos(pt / R), rise = Math.sqrt(R * R - pt * pt); return Object.assign({}, o, { pt, am, crown: spring - rise, d: (x, y) => { const dx = Math.abs(x + 0.5 - cx), dy = spring - (y + 0.5); return dy <= 0 ? dx - hw : Math.hypot(dx + pt, dy) - R; }, ang: (x, y) => Math.atan2(spring - (y + 0.5), Math.abs(x + 0.5 - cx) + pt) }); };
  function arch(S, o) { // wedge stones round the opening, a keystone, long-and-short stones down the jambs
    const A = o.shape, { t = 7, n = 5, mat: M, seed = 1, jambs = true, light } = o, k = o.k || WALL, gone = new Set((o.gone || []).map(([s, i]) => s + ':' + i)), jh = o.jh || 7, seg = A.am / (n + 0.5);
    for (let y = Math.max(0, Math.floor(A.crown - t - 2)); y <= Math.min(S.h - 1, A.sill); y++) for (let x = Math.max(0, Math.floor(A.cx - A.hw - t - 5)); x < Math.min(S.w, A.cx + A.hw + t + 5); x++) {
      const d = A.d(x, y), side = x + 0.5 < A.cx ? -1 : 1; if (d < 0) continue; let v = 4.6 + (light ? light(x, y) : 0), cell, u, L;
      if (y + 0.5 < A.spring) { if (d >= t) continue; const a = A.ang(x, y) / seg; cell = Math.min(n, Math.floor(a)); const key = cell === n; if (gone.has((key ? 0 : side) + ':' + cell)) continue;
        L = seg * (A.hw + A.pt + d); u = (a - cell) * L; if (key) u = L; if (u < 1 || (d >= t - 1)) v -= 3; else { if (d >= t - 2) v += side < 0 || cell > n * 0.45 ? 1.2 : -0.4; if (u < 2) v += side < 0 ? -0.6 : 0.6; if (d < 1) v += side < 0 ? -1.6 : 1.3; if (key) v += 0.7; } }
      else { if (!jambs) continue; cell = 100 + Math.floor((A.sill - y) / jh); const lw = t + (cell % 2 ? 3 : -1), lq = (A.sill - y) % jh; if (gone.has(side + ':' + cell) || d >= lw) continue; if (lq === 0 || d >= lw - 1) v -= 3; else { if (lq === jh - 1) v += 1.2; if (lq === 1) v -= 0.7; if (d < 1) v += side < 0 ? -1.6 : 1.3; if (side < 0 && d >= lw - 2) v += 0.7; } }
      v += (hsh(cell, side, seed) - 0.5) * 1.5 + (hsh(x, y, seed) < 0.06 ? -1 : 0); S.put(x, y, at(M, v), k); } }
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

  // ---------------------------------------------------------------- towers, mouldings, merlons
  function tower(S, o) {
    const { cx, r, foot, brk } = o, bow = o.bow === undefined ? 0.17 : o.bow, fl = o.flare || 0, fh = o.fh || 14, rad = (y) => r + (fl ? fl * Math.pow(clamp(1 - (foot - y) / fh, 0, 1), 1.6) : 0), lt = (n) => { const l = -n * 0.62 + Math.sqrt(Math.max(0, 1 - n * n)) * 0.5; return (l - 0.42) * 3.7 + (n > 0.9 ? 1.1 : 0); }; // lit from the upper left, a little light thrown back on its dark side
    const map = (x, y) => { const rr = rad(y), n = (x + 0.5 - cx) / rr; if (n <= -1 || n >= 1) return null; return [Math.asin(n) * r, y - bow * r * Math.sqrt(1 - n * n), lt(n)]; };
    const box = [Math.floor(cx - r - fl - 1), 0, Math.ceil(cx + r + fl + 1), Math.ceil(foot + bow * r + 1)], clip = (x, y) => { const n = (x + 0.5 - cx) / rad(y); return n > -1 && n < 1 && y - bow * r * Math.sqrt(1 - n * n) <= foot; }, P = [-r * 1.6 - 14, r * 1.6 + 14];
    if (o.back) masonry(S, Object.assign({}, o, { map: (x, y) => { const n = (x + 0.5 - cx) / (r - 1.5); if (n <= -1 || n >= 1) return null; return [Math.asin(n) * r + 7, y + bow * r * Math.sqrt(1 - n * n), n < -0.86 ? 0.6 : -1.9 + n * 1.3]; }, in: (p, q) => q > o.back(p - 7), whole: true, clip, box, p: P, k: HOLE, seed: (o.seed || 1) + 50, miss: 0.02, chip: 0.1, light: o.backLight })); // the far wall's inside, seen over the broken rim: its right side takes the light
    if (o.back) for (let x = box[0]; x < box[2]; x++) for (let y = 1; y < box[3]; y++) if (S.is(x, y)) { for (let t = 0; t < 2; t++) if (S.is(x, y + t)) S.put(x, y + t, at((o.mats ? o.mats[0][0] : o.mat), 5.4 - t * 1.6 + (hsh(x >> 1, 2, 5) - 0.5) * 1.6), HOLE); break; } // (and its top edge)
    masonry(S, Object.assign({}, o, { map, in: (p, q) => q > brk(p), clip, box, p: P }));
    if (o.back) for (let x = box[0]; x < box[2]; x++) for (let y = 1; y < box[3]; y++) if (S.is(x, y) === (o.k || WALL)) { if (S.is(x, y - 1) === HOLE) for (let t = 1; t <= 3; t++) if (S.is(x, y - t) === HOLE) S.put(x, y - t, at((o.mats ? o.mats[0][0] : o.mat), 6.6 - t * 0.6 + (hsh(x >> 1, y, 5) - 0.5) * 2), o.k || WALL); break; } // the wall's broken thickness
    return { map, at: (p, y) => { const n = Math.sin(clamp(p / r, -1.57, 1.57)); return [cx + n * r, y + bow * r * Math.sqrt(1 - n * n)]; } };
  }
  const band = (S, x0, x1, yy, h, M, light) => { const Y = typeof yy === 'function' ? yy : () => yy; for (let x = Math.round(x0); x < x1; x++) { const y = Math.round(Y(x)), l = light ? light(x) : 0; for (let t = 0; t < h; t++) if (S.is(x, y + t)) S.put(x, y + t, at(M, (t === 0 ? 6 : t === h - 1 ? 3 : 4.8) + l + (hsh(x >> 1, t, 6) < 0.12 ? -1 : 0) - (hsh(Math.floor(x / 9), y, 7) * 9 > 8 && x % 9 === 0 ? 2 : 0)), S.is(x, y + t)); S.tone(x, y + h, -0.5); S.tone(x, y + h + 1, -0.28); } };
  function merlons(S, o) { const { x0, x1, y, w = 8, gap = 5, h = 9, mat: M, seed = 3 } = o, gone = new Set(o.gone || []); for (let x = x0, i = 0; x + w <= x1; x += w + gap, i++) { if (gone.has(i)) continue; masonry(S, { box: [x, y - h, x + w, y + 1], mat: M, mats: o.mats, ch: [4, 5], bw: [w - 1, w + 2], seed: seed + i, light: (X, Y) => (Y === y - h ? 1 : 0) + (X === x + w - 1 ? -1.4 : 0) + (o.light ? o.light(X, Y) : 0), q: [y - h, y + 12], p: [x, x + w + 2], patch: 0.4 }); } }
  function buttress(S, o) { const { x, w, top, bot, mat: M, seed = 5 } = o, cap = o.cap || 9; S.on(x - 1, top - 1, w + 2, bot - top + 2, (q) => { masonry(q, { box: [1, cap, w + 1, bot - top + 2], mat: M, mats: o.mats, seed, ch: [6, 8], bw: [w - 2, w + 6], light: (X, Y) => (X === 1 ? 1.2 : X >= w - 1 ? -1.3 : 0.4) + (o.light ? o.light(X + x - 1, Y + top - 1) : 0) }); for (let y = 1; y < cap; y++) for (let X = 1; X <= w; X++) if (X >= 1 + (1 - y / cap) * w * 0.4) q.put(X, y, at(M, 6 - (y > cap - 2 ? 3 : 0) + (hsh(X, y, 3) < 0.1 ? -1 : 0))); }, { cast: o.cast === undefined ? 4 : o.cast }); }
  // an arrow slit: a dark cut with a lit right cheek; glow: colours from its foot upward (fire within)
  const slit = (S, x, y, h, glow) => { x = Math.round(x); y = Math.round(y); for (let t = -1; t <= h; t++) { S.tone(x - 1, y + t, -0.35); S.tone(x + 2, y + t, 0.34); } for (let t = 0; t < h; t++) for (let i = 0; i < 2; i++) { const g = glow && glow[Math.floor((h - 1 - t) / h * glow.length * 1.5)]; S.put(x + i, y + t, g || [16, 8, 10], HOLE); } for (let i = -2; i < 4; i++) { S.tone(x + i, y - 2, 0.3); S.tone(x + i, y - 1, -0.55); S.tone(x + i, y + h, 0.4); } };

  // ---------------------------------------------------------------- what has fallen: cut blocks, small stones
  function block(S, x, y, w, h, a, M, sd = 1, o = {}) { // (x, y): the middle of its foot; its top shows as a lit strip
    const c = Math.cos(a), s = Math.sin(a), pad = Math.ceil(Math.hypot(w, h)) + 5, ox = pad, oy = pad + 2, dp = o.dp || clamp(h * 0.4, 1.6, 4), pt = (u, v) => [ox + u * c - v * s, oy + u * s + v * c], A = pt(-w / 2, -h), B = pt(w / 2, -h), C = pt(w / 2, 0), D = pt(-w / 2, 0), df = o.df || 0;
    S.on(x - ox, y - oy, pad * 2, pad + 8, (q) => { q.poly([[A[0] + dp * 0.7, A[1] - dp], [B[0] + dp * 0.7, B[1] - dp], B, A], (X, Y) => at(M, 6.3 + df + (hsh(X, Y, sd) < 0.12 ? -1.2 : 0)), LOOSE); q.poly([[B[0] + dp * 0.7, B[1] - dp], [C[0] + dp * 0.7, C[1] - dp], C, B], at(M, 1.6 + df), LOOSE);
      q.poly([A, B, C, D], (X, Y) => { const g = hsh(X, Y, sd + 1); return at(M, 4 + df + (g < 0.12 ? -1.2 : g > 0.93 ? 1 : 0) - (Y - A[1]) / h * 0.9); }, LOOSE); q.line(A[0], A[1], D[0], D[1] - 1, at(M, 5.3 + df), 1, LOOSE); }, { cast: o.cast === undefined ? 3 : o.cast, line: o.line }); }
  function rubble(S, o) { const R = rng(o.seed || 9), [s0, s1] = o.size || [4, 9], L = []; for (let i = 0; i < o.n; i++) { const x = o.x0 + R() * (o.x1 - o.x0); L.push([x, o.y(x) + (R() - 0.35) * (o.dy || 6), s0 + R() * (s1 - s0), R(), R(), R()]); } L.sort((a, b) => a[1] - b[1]); L.forEach(([x, y, s, p, q, r], i) => block(S, x, y, s, s * (0.5 + p * 0.35), (q - 0.5) * 1.1, o.mats ? o.mats[(r * o.mats.length) | 0] : o.mat, i + 3, { cast: 2, df: (p - 0.5) })); }
  function scree(S, o) { const R = rng(o.seed || 19), M = o.mat; for (let i = 0; i < o.n; i++) { const x = o.x0 + R() * (o.x1 - o.x0), y = o.y(x) + (R() - 0.4) * (o.dy || 6), s = (o.size ? o.size[0] : 1) + R() * (o.size ? o.size[1] - o.size[0] : 1.4), j = (R() - 0.5) * 1.6; S.on(x - 4, y - 4, 9, 8, (q) => { q.ell(4, 4, s + 0.6, s * 0.75 + 0.2, (X, Y) => at(M, 4 + j + (Y <= 3 && X <= 4 ? 1.6 : Y >= 5 ? -1.6 : 0)), LOOSE); }, { cast: 1 }); } }

  // ---------------------------------------------------------------- timber, cloth, bones
  function beam(S, x0, y0, x1, y1, w, o = {}) { // a squared timber; char: burnt black, cracked into scales, embers in the cracks
    const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = uy, ny = -ux, sgn = ny < 0 || (ny === 0 && nx < 0) ? 1 : -1, sd = o.seed || 4, M = o.mat || mat(o.char ? '#3a2824' : '#7a5232', { dk: '#0c0608', lt: o.char ? '#c8a898' : '#f0d0a0' }), bx = Math.min(x0, x1) - w - 2, by = Math.min(y0, y1) - w - 2, W = Math.abs(x1 - x0) + w * 2 + 4, H = Math.abs(y1 - y0) + w * 2 + 4;
    S.on(bx, by, Math.ceil(W), Math.ceil(H), (q) => { const RX = Math.round(bx), RY = Math.round(by); for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) { const X = x + RX + 0.5 - x0, Y = y + RY + 0.5 - y0, u = X * ux + Y * uy, v = (X * nx + Y * ny) * sgn, e0 = o.stub ? hsh(Math.floor(v), 1, sd) * 4 : 0, e1 = hsh(Math.floor(v), 2, sd) * 4; if (u < e0 || u > L - e1 || Math.abs(v) > w / 2) continue; // v > 0: the upper side
      let t = v > w / 2 - 1 ? 6 : v < -w / 2 + 1 ? 2 : 4; const sc = Math.floor(u / 4 + hsh(Math.floor(v), 0, sd) * 0.6); if (o.char) { if (Math.abs((u + Math.floor(v) * 1.7) % 5) < 0.9) t -= 2; } else if (hsh(sc, Math.floor(v), sd) < 0.2) t -= 1; const hot = o.char && hsh(Math.floor(u / 2), Math.floor(v), sd + 7) < (o.hot === undefined ? 0.05 : o.hot);
      q.put(x, y, hot ? (hsh(x, y, 2) < 0.5 ? [255, 122, 30] : [255, 190, 80]) : at(M, t), o.k || LOOSE); } }, { cast: o.cast === undefined ? 2 : o.cast, line: o.line }); }
  function banner(S, x, y, w, h, o = {}) { // a long cloth on a rod, square to us; burnt: its foot eaten away, holes, a glowing hem
    const M = mat(o.col || '#a01c18', { dk: '#1a0410', lt: '#ffb060' }), Tr = METAL[o.metal || 'gold'], sd = o.seed || 5, b = o.burnt || 0, len = []; for (let i = 0; i < w; i++) len.push(h - (b ? Math.round((vn(i / 3.2, 1, sd) * 1.3 + hsh(i, 2, sd) * 0.18) * h * b) : Math.round(Math.abs(i - (w - 1) / 2) * -0.6 + w * 0.3) * -1 - Math.round(w * 0.3)));
    S.on(x - 3, y - 3, w + 6, h + 14, (q) => { const mk = o.mark, X0 = 3, Y0 = 3; for (let i = 0; i < w; i++) { const fold = Math.sin(i / w * 9 + 0.8) * 1.1 - i / w * 0.9; for (let j = 0; j < len[i]; j++) { const left = len[i] - j; if (b && vn(i / 2.4 + 9, j / 3.4, sd + 3) > 0.84 && j > h * 0.3) continue; let c = at(M, 4.3 + fold + (j < 2 ? -1.5 : 0) + Math.sin(j * 0.25 + i * 0.5) * 0.35); if (i === 1 || i === w - 2) c = at(Tr, 3 + fold); if (b && left <= 3) c = left === 1 ? (hsh(i, 5, sd) < 0.45 ? [255, 138, 40] : [30, 14, 12]) : [44, 18, 16]; q.put(X0 + i, Y0 + j, c, LOOSE); } }
      if (mk) for (let j = 0; j < mk.length; j++) for (let i = 0; i < mk[j].length; i++) if (mk[j][i] === '#') { const X = X0 + ((w - mk[j].length) >> 1) + i, Y = Y0 + 6 + j; if (q.is(X, Y)) q.put(X, Y, at(Tr, 4.6 - i / mk[j].length * 1.6), LOOSE); }
      for (let i = -2; i < w + 2; i++) { q.put(X0 + i, Y0 - 1, [96, 72, 64], LOOSE); q.put(X0 + i, Y0, [52, 34, 34], LOOSE); } q.put(X0 - 2, Y0 - 1, at(Tr, 6), LOOSE); q.put(X0 + w + 1, Y0 - 1, at(Tr, 5), LOOSE); }, { cast: 3, line: o.line }); }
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
  function stacks(S, o) { const R = rng(o.seed || 5), M = METAL[o.metal || 'gold'], hh = 60, x0 = Math.round(o.x0); for (let r = 0; r < o.rows; r++) S.on(x0 - 4, Math.round(o.y) + r * 4 - hh, Math.ceil(o.x1 - x0) + 12, hh + 2, (q) => { for (let x = x0 + (r % 2) * 3, i = 0; x <= o.x1; x += 7, i++) { const n = Math.round(o.hi(x, r) + (R() - 0.5) * (o.mess || 0.6) * 2); if (n > 0) stack(q, x - x0 + 4, hh, n, 3.1 + r / Math.max(1, o.rows - 1) * 1.2 - (x - x0) / Math.max(1, o.x1 - x0) * 0.8 + (o.light ? o.light(x, o.y + r * 4) : 0), M, LOOSE, i + r * 9); } }, { line: M[0] }); }
  function ingots(S, x, y, rows, n, metal = 'gold') { const M = METAL[metal]; for (let r = 0; r < rows; r++) for (let i = 0; i < n - r; i++) { const X = Math.round(x + (i - (n - r) / 2) * 8 + 4), Y = Math.round(y - r * 4); S.on(X - 5, Y - 5, 11, 7, (q) => q.map(['..66777.', '.5666654', '34444432', '23333321'], 1, 1, Object.fromEntries(M.map((c, t) => [t, c])), false, LOOSE), { line: M[0] }); } }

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
  const murk = (o = {}) => { const c = RGB(o.col || '#0e2418'), y0 = o.y0 || 0, d = o.depth || 16, l = RGB(o.lit || '#7aa04a'); return (x, y, q) => (y < y0 ? q : y === y0 ? mixc(q, l, 0.7) : mixc(q, c, clamp(0.35 + (y - y0) / d * 0.55, 0, 0.9))); };

  // ---------------------------------------------------------------- the land lies on it
  function landTops(S, STYLE, o = {}) { const amt = o.amt === undefined ? 1 : o.amt, sd = o.seed || 11, src = S.m.slice(), up = (x, y) => y < 1 || (src[y * S.w + x] && !src[(y - 1) * S.w + x]); // (what is open to the sky)
    const snow = STYLE === 'snow' || STYLE === 'ice', c = snow ? ['#ffffff', '#e6f1fa', '#bcd2e6'] : STYLE === 'lush' ? ['#86b84c', '#569a36', '#33682a'] : STYLE === 'ash' ? ['#a09488', '#7c7068', '#5a504a'] : STYLE === 'cobble' ? ['#6a9a74', '#46705a', '#30503e'] : STYLE === 'styx' ? ['#6a9a58', '#486e42', '#304c30'] : null; if (!c) return; const C = c.map(RGB), dens = (snow ? 0.92 : STYLE === 'ash' ? 0.5 : 0.42) * amt;
    for (let x = 0; x < S.w; x++) for (let y = 1; y < S.h; y++) { if (!up(x, y) || S.is(x, y) === HOLE) continue; if (vn(x / 5, y / 5, sd) > dens + 0.12) continue; const n = 1 + ((hsh(x >> 1, y, sd) * (snow ? 3 : 2.4)) | 0); for (let t = 0; t < n; t++) if (S.is(x, y + t)) S.put(x, y + t, C[t === 0 ? 0 : t === n - 1 ? 2 : 1], S.is(x, y + t)); if (snow && S.m[(y - 1) * S.w + x] === 0) S.put(x, y - 1, C[0], S.is(x, y)); if (!snow && STYLE !== 'ash' && hsh(x, y, sd + 2) < 0.12) for (let t = n; t < n + 2 + hsh(x, y, sd + 3) * 7; t++) if (S.is(x, y + t)) S.put(x, y + t, C[t % 3 === 0 ? 1 : 2], S.is(x, y + t)); } }
  function landFoot(S, STYLE, o) { S.soft((Z) => { const R = rng(o.seed || 23), snow = STYLE === 'snow' || STYLE === 'ice', C = ({ lush: ['#1f5a1c', '#378a2c', '#5fb03c', '#93d058'], styx: ['#22361f', '#36502c', '#4e6e3a', '#78965a'], cobble: ['#26403a', '#365a4c', '#52806a', '#7cae90'] }[STYLE] || []).map(RGB);
    for (let i = 0; i < o.n; i++) { const x = o.x0 + R() * (o.x1 - o.x0), y = o.y(x) + (R() - 0.3) * 4, s = 0.7 + R() * 0.6; if (o.clip && !o.clip(x, y)) continue;
      if (C.length) for (let j = 0; j < 9; j++) { const a = (j - 4) * 1.15 * s, h = (3.5 + R() * 4.5 - Math.abs(j - 4) * 0.45) * s; Z.line(x + a * 0.55, y, x + a, y - h, C[j % 3], 1, LOOSE); Z.put(x + a, y - h, C[2 + (j & 1)], LOOSE); }
      else if (snow) for (let j = 0; j < 3; j++) { const X0 = x + (j - 1) * 4 * s + R() * 2, Y0 = y + (j === 1 ? -0.8 : 0.4), ry = (j === 1 ? 2.6 : 1.8) * s; Z.ell(X0, Y0, (3 + R() * 1.6) * s, ry, (X, Y) => (Y + 0.5 < Y0 - ry * 0.2 ? [252, 254, 255] : Y + 0.5 < Y0 + ry * 0.45 ? [226, 238, 248] : [180, 202, 224]), LOOSE); }
      else { const h = R() < 0.4; Z.ell(x, y, 1.8 * s + 0.6, 1.5 * s + 0.4, (X, Y) => (Y < y - 0.5 ? [104, 82, 74] : [44, 30, 32]), LOOSE); if (h) Z.put(x, y, STYLE === 'ash' || STYLE === 'magma' || STYLE === 'hell' || STYLE === 'throne' ? [255, 128, 40] : [150, 130, 120], LOOSE); } } }); }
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
  const flames = (L, pal) => { const C = pal || ['#c8301a', '#ff7a1e', '#ffc23a', '#fff4b0']; return (ctx, t) => { for (let i = 0; i < L.length; i++) { const [x, y, s] = L[i], w = Math.max(1, Math.round(s * 0.55)); for (let c = -w; c <= w; c++) { const u = 1 - Math.abs(c) / (w + 0.7), h = s * u * (0.8 + 0.22 * Math.sin(t * 9 + c * 0.9 + i * 3) + 0.18 * Math.sin(t * 15 + c * 2.3 + i)); if (h < 0.7) continue; const X = (x + c + (h > s * 0.6 ? Math.sin(t * 7 + i) * 0.8 : 0)) | 0; for (let k = 0; k < 4; k++) { const q = Math.round(h * (1 - k * 0.27) - k * 0.4); if (q > 0) { ctx.fillStyle = C[k]; ctx.fillRect(X, (y - q) | 0, 1, q); } } } } }; };
  const drips = (L, col = '#a8e0ff', ev = 2.6) => (ctx, t) => { ctx.fillStyle = col; for (let i = 0; i < L.length; i++) { const [x, y, f] = L[i], h = (t / ev + hsh(i, 1, 5)) % 1; if (h < 0.55) ctx.fillRect(x, y, 1, h < 0.3 ? 1 : 2); else { const u = (h - 0.55) / 0.25; if (u < 1) ctx.fillRect(x, (y + 1 + u * u * f) | 0, 1, 2); else if (u < 1.35) { ctx.fillRect(x - 2, y + f, 1, 1); ctx.fillRect(x + 2, y + f, 1, 1); } } } };
  const arc = (L, o = {}) => { const ev = o.every || 1.7, c = o.col || '#bfe8ff', c2 = o.col2 || '#ffffff'; return (ctx, t) => { for (let i = 0; i < L.length; i++) { const q = t / ev + hsh(i, 1, 9), n = Math.floor(q), h = q - n; if (h > 0.12) continue; const [x0, y0, x1, y1] = L[i], fr = Math.floor(t * 24), N = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 4)); let px = x0, py = y0; for (let s = 1; s <= N; s++) { const u = s / N, j = s < N ? 5 : 0, X = x0 + (x1 - x0) * u + (hsh(s, fr, i) - 0.5) * j, Y = y0 + (y1 - y0) * u + (hsh(s, fr, i + 9) - 0.5) * j, m = Math.max(1, Math.ceil(Math.max(Math.abs(X - px), Math.abs(Y - py)))); ctx.fillStyle = s % 2 ? c2 : c; for (let k = 0; k < m; k++) ctx.fillRect((px + (X - px) * k / m) | 0, (py + (Y - py) * k / m) | 0, 1, 1); px = X; py = Y; } } }; };
  const pulse = (x, y, r, col, a = 0.3, sp = 2) => { const im = once('g' + r + col, () => { const [c, g] = G.Art.canvas(r * 2, r * 2), im2 = g.createImageData(r * 2, r * 2), q = col.split(',').map(Number); for (let Y = 0; Y < r * 2; Y++) for (let X = 0; X < r * 2; X++) { const d = Math.hypot(X + 0.5 - r, Y + 0.5 - r) / r, v = d < 0.28 ? 1 : d < 0.52 ? 0.62 : d < 0.76 ? 0.33 : d < 1 ? 0.13 : 0, j = (Y * r * 2 + X) * 4; im2.data[j] = q[0]; im2.data[j + 1] = q[1]; im2.data[j + 2] = q[2]; im2.data[j + 3] = v * 255; } g.putImageData(im2, 0, 0); return c; });
    return (ctx, t) => { const op = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * (0.86 + 0.14 * Math.sin(t * sp * 3 + x)); ctx.drawImage(im, (x - r) | 0, (y - r) | 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = op; }; };

  // ---------------------------------------------------------------- quiet: what stands behind a fight must not shout
  const LANDC = { lush: '#53743e', snow: '#b2c2d2', ash: '#5c4e44', cobble: '#4e5656', ice: '#80a6be', magma: '#50342c', hell: '#663228', styx: '#443850', throne: '#4c2a2a' };
  function quiet(S, STYLE, o = {}) { const { w, h, d, m } = S, flat = o.flat === undefined ? 0.45 : o.flat, sat = o.sat === undefined ? 0.84 : o.sat, ld = o.land === undefined ? 0.12 : o.land, L = RGB(LANDC[STYLE] || '#5a5650'), src = d.slice(), lu = new Float32Array(w * h); for (let i = 0; i < lu.length; i++) if (m[i]) lu[i] = src[i * 4] * 0.3 + src[i * 4 + 1] * 0.59 + src[i * 4 + 2] * 0.11;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { if (!m[i]) continue; const l = lu[i], y1 = Math.min(h - 1, y + 2), x1 = Math.min(w - 1, x + 2); let r = 0, g = 0, b = 0, n = 0; for (let Y = Math.max(0, y - 2); Y <= y1; Y++) for (let X = Math.max(0, x - 2), j = Y * w + X; X <= x1; X++, j++) if (m[j] && lu[j] - l < 44 && l - lu[j] < 44) { r += src[j * 4]; g += src[j * 4 + 1]; b += src[j * 4 + 2]; n++; } // (only toward pixels like it: edges stay crisp)
      const k = i * 4; r = src[k] + (r / n - src[k]) * flat; g = src[k + 1] + (g / n - src[k + 1]) * flat; b = src[k + 2] + (b / n - src[k + 2]) * flat; const v = r * 0.3 + g * 0.59 + b * 0.11; d[k] = (v + (r - v) * sat) * (1 - ld) + L[0] * ld; d[k + 1] = (v + (g - v) * sat) * (1 - ld) + L[1] * ld; d[k + 2] = (v + (b - v) * sat) * (1 - ld) + L[2] * ld; }
    if (S.sf) quiet(S.sf, STYLE, Object.assign({}, o, { flat: 0 })); return S; }
  const lay = (S, q, o) => { const w = q.w, m = q.m; let x0 = w, y0 = q.h, x1 = -1, y1 = -1; for (let y = 0, i = 0; y < q.h; y++) for (let x = 0; x < w; x++, i++) if (m[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } if (x1 < 0) return; const c = surf(x1 - x0 + 1, y1 - y0 + 1); for (let y = 0; y < c.h; y++) { const i = (y + y0) * w + x0; c.m.set(m.subarray(i, i + c.w), y * c.w); c.d.set(q.d.subarray(i * 4, (i + c.w) * 4), y * c.w * 4); } c.sf = null; S.stamp(c, x0, y0, o); if (q.sf) S.soft((z) => z.stamp(q.sf, 0, 0, { line: false })); };
  // the border of a small forecourt (in yard coordinates, field x - K.YX0): an even oval from the set piece's left foot out round the way in and off the field's edge; open at its left end, where the beast comes and goes
  function court(K, o = {}) { const { by } = K, cx = o.cx || 136, cy = by + (o.cy || 13), rx = o.rx || 74, ry = o.ry || 23, a0 = o.a0 === undefined ? -0.92 : o.a0, a1 = o.a1 || 2.5, g0 = by + 1, g1 = by + 22, far = [], near = []; let u = 0, px = 0, py = 0;
    for (let i = 0; i <= 420; i++) { const a = a0 + (a1 - a0) * i / 420, x = cx - rx * Math.cos(a), y = cy + ry * Math.sin(a); if (i) u += Math.hypot(x - px, y - py); px = x; py = y; const l = Math.hypot(Math.cos(a) / rx, Math.sin(a) / ry), p = { x, y, u, nx: -Math.cos(a) / rx / l, ny: Math.sin(a) / ry / l }; if (y < g0 && a < 0) far.push(p); else if (y > g1 || a > 1) near.push(p); }
    return { far, near, A: far[far.length - 1], B: near[0], cx, cy, rx, ry, len: u, inside: (x, y) => 1 - Math.hypot((x - cx) / rx, (y - cy) / ry), foot: (x) => cy + ry * Math.sqrt(Math.max(0, 1 - Math.pow((x - cx) / rx, 2))) }; }
  const footShade = (g, run, dx) => { g.fillStyle = '#000000'; for (const [dy, a] of [[1, 0.26], [2, 0.16], [3, 0.09]]) { g.globalAlpha = a; let lx = -999; for (const p of run) { const X = Math.round(p.x + 1); if (X === lx) continue; lx = X; g.fillRect(X + dx, Math.round(p.y) + dy + 1, 1, 1); } } g.globalAlpha = 1; };
  const floor = (K, g, C, fn, rag = 0.36) => { const ox = 240 - K.YW, L = RGB(LANDC[K.STYLE] || '#5a5650'); for (let y = Math.floor(C.cy - C.ry - 4); y < Math.min(K.H, C.cy + C.ry + 5); y++) for (let x = Math.floor(C.cx - C.rx - 26); x < K.YW; x++) { const way = x < C.cx - C.rx + 26 ? 0.46 * Math.exp(-Math.pow(Math.max(0, C.cx - C.rx + 12 - x) / 15, 2) - Math.pow((y - K.by - 11) / 7.5, 4)) : 0, b = Math.max(C.inside(x, y), way), d = b + (vn(x / 6, y / 3, 26) - 0.5) * Math.min(rag, 0.1 + b), h = hsh(x, y, 4); if (b < 0.02 || d < 0.05 || (d < 0.14 && h > 0.35)) continue; const c = fn(x, y, d); if (!c) continue; const q = mixc(c, L, 0.2); g.fillStyle = `rgb(${q[0] | 0},${q[1] | 0},${q[2] | 0})`; g.fillRect(x + ox, y, 1, 1); } };

  const kit = { quiet, lay, court, footShade, floor, WALL, LOOSE, HOLE, INK, clamp, rng, RGB, mixc, hsh, vn, mat, at, METAL, surf, rockEdge, rockFace, masonry, crack, archShape, arch, hole, tower, band, merlons, buttress, slit, block, rubble, scree, beam, banner, bone, skull, BONE, COINS, coin, stack, stacks, ingots, ITEMS, IPAL, item, hoard, spill, ice, murk, landTops, landFoot, ground, once, many, glints, embers, smoke, flames, drips, arc, pulse };

  // ================================================================ the registry
  const REG = {}, DONE = new Map();
  const register = (id, p) => { REG[id] = p; }, has = (id) => !!REG[id];
  // the ground painted before a hideout (kept from one battle to the next) without what would lie on this field's water or lava
  function dry(bk, W, T) { if (!T.isWater) return bk; const w = bk.width, h = bk.height, x0 = W - w, L = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (T.isWater(x + x0, y)) L.push(x, y); if (!L.length) return bk; const [c, g] = G.Art.canvas(w, h); g.drawImage(bk, 0, 0); for (let i = 0; i < L.length; i += 2) g.clearRect(L[i], L[i + 1], 1, 1); return c; }
  // THE LAIR STANDS IN A WALL (user, 28 Dec: "Ensure that the bases of tame battles dont get in the way of fights. Units cannot kite if there is a large cave in the way, so move the art into something similar to the bases and fortresses").
  // The painters below still paint a hideout seen from the front, some 130 px of it with its forecourt. It is turned to look at the field from the field's right edge, as a castle's gatehouse does: narrower the way a front is seen from the side, its
  // near end lower on the screen than its far one; and a wall of its own kind runs up and down the edge from it (js/scenery_castle.js CastleCurtain), so there is nothing in the open and no pocket behind it to be caught in.
  const FRONT = 84, LEAN = 0.3, WALLX = 52; // FRONT: how far it stands out from the field's right edge, px (a castle's gatehouse about as far); LEAN: px down for each px to the right
  // the wall each stands in: its stones' colours (base, dark, light) and its kind (js/scenery_castle.js)
  const hx = (c) => '#' + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const stone = (r, d, l, o) => { const b = RGB(r), dk = mixc(b, RGB(d), 0.62); return Object.assign({ wall: 'ruin', pal: { stone: r, dark: hx(dk), light: hx(mixc(b, RGB(l), 0.4)), roof: hx(mixc(b, RGB(d), 0.5)), trim: d, win: '255,190,110' } }, o); };
  const WALLS = { red_dragon: ['#7e4636', '#1a0812', '#ffd9a6'], basilisk: ['#6f6d62', '#26222a', '#e4dfc8', { moss: 1 }], black_dragon: ['#5a5f55', '#14181a', '#ccd2b4', { moss: 1, reeds: 1 }], green_dragon: ['#7d7a62', '#1c2418', '#ece4b8', { moss: 1 }], fourarm: ['#877f6d', '#241c2a', '#ece2cc'],
    white_dragon: ['#74879f', '#1a2238', '#f4faff'], blue_dragon: ['#9a8562', '#2a2230', '#ffeec4'], phoenix: ['#94735b', '#2c1a22', '#f4e0c0'], spider_queen: ['#57536a', '#17131f', '#d0ccdc', { wall: 'rock', webs: 1 }] };
  // where a point of the field, as it was painted, has gone: f0 the leftmost stone of it, fm the middle of its mouth; k: how much narrower
  const turnOf = (W, f0, fm, right) => { const L0 = W - FRONT, k = Math.min(1, (W - L0 + 6) / Math.max(1, right - f0)), sk = (fx) => Math.round((fx - fm) * k * LEAN); return { L0, f0, k, sk, to: (fx, y) => [L0 + (fx - f0) * k, y + sk(fx)], from: (X) => f0 + (X - L0) / k }; };
  // a painted surface whose left edge lay at field x a0, turned: a surface TW wide against the field's right edge. Of the columns that fall on one, the one with the darker line in it is kept row by row, so joints and outlines are not lost
  function turned(S, a0, t, W, H, TW) { const U = surf(TW, H), { w, d, m } = S, ox = W - TW; for (let X = 0; X < TW; X++) { const fa = t.from(X + ox) - a0, x0 = Math.floor(fa + 0.5), x1 = Math.max(x0 + 1, Math.floor(fa + 1 / t.k + 0.5)), dy = t.sk(t.from(X + ox + 0.5)); if (x1 <= 0 || x0 >= w) continue;
      for (let y = 0; y < H; y++) { const sy = y - dy; if (sy < 0 || sy >= S.h) continue; let b = -1, bl = 1e9; for (let x = Math.max(0, x0); x < Math.min(w, x1); x++) { const i = sy * w + x; if (!m[i]) continue; const j = i * 4, l = d[j] * 0.3 + d[j + 1] * 0.59 + d[j + 2] * 0.11; if (b < 0 || l < bl - 26) { b = i; bl = l; } } if (b < 0) continue; const j = b * 4, i = y * TW + X; U.d[i * 4] = d[j]; U.d[i * 4 + 1] = d[j + 1]; U.d[i * 4 + 2] = d[j + 2]; U.d[i * 4 + 3] = d[j + 3]; U.m[i] = m[b]; } }
    if (S.sf) U.sf = turned(S.sf, a0, t, W, H, TW); return U; }
  function build(T, E, id) {
    const p = REG[id], { W, H, STYLE } = E, key = `${id}:${STYLE}:${W}x${H}`; let D = DONE.get(key);
    if (!D && p.solid) { // (a lair that is built as a solid thing on the ground, in the castles' own perspective, wall and all: js/lairs_den.js)
      const K = Object.assign(Object.create(kit), { W, H, STYLE, SNOWY: STYLE === 'snow' || STYLE === 'ice', E, T, id, by: Math.round(146 * H / 272) + 30, data: {} }), q = p.solid(K), { S, OX, TW } = q; quiet(S, STYLE, p.calm || {});
      const e = []; for (let y = 0; y <= H; y++) { let x = OX - 6; while (x < W - 24 && !q.solid(x + 0.5, y)) x++; e.push(x); } const base = e.map((_, y) => { let m = W - 24; for (let r = Math.max(0, y - 34); r <= Math.min(H, y + 34); r++) m = Math.min(m, e[r] + Math.max(0, Math.abs(r - y) - 3)); return m; }), at1 = (y) => e[clamp(Math.round(y), 0, H)];
      const face = S.bake(); if (q.over) face.getContext('2d').drawImage(q.over, 0, 0); /* (threads and such, half clear: TW x H) */ D = { c: face, x: OX, bk: q.floor(at1), live: q.live, top: H, low: 0, base, yard: null }; if (DONE.size > 5) DONE.delete(DONE.keys().next().value); DONE.set(key, D); }
    if (!D) { // painted once per beast, land and field size (the last few are kept)
      const CW = p.cw || 160, set = p.set == null ? 10 : p.set, YW = 190, TW = FRONT + 14, K = Object.assign(Object.create(kit), { W, H, STYLE, SNOWY: STYLE === 'snow' || STYLE === 'ice', E, T, id, CW, YW, YX0: W - YW, X0: W - CW + set, WX: CW - 52, by: Math.round(146 * H / 272) + 30, data: {} });
      const calm = p.calm || {}, s = p.spr(K), first = (S, w) => { const e = new Int16Array(H + 1).fill(w); for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) if (S.m[y * w + x] === WALL) { e[y] = x; break; } e[H] = e[H - 1]; return e; };
      K.S = s; quiet(s, STYLE, calm); const e0 = (K.edge = first(s, CW)); let q = null, f0 = W; for (const x of e0) if (x < CW) f0 = Math.min(f0, K.X0 + x);
      if (p.yard) { q = p.yard(K); quiet(q, STYLE, calm); for (const x of first(q, YW)) if (x < YW) f0 = Math.min(f0, K.YX0 + x); }
      const t = turnOf(W, f0, K.X0 + (p.mx || 105), W + set), us = turned(s, K.X0, t, W, H, TW), uq = q ? turned(q, K.YX0, t, W, H, TW) : null, OX = W - TW; K.turn = t.to;
      const narrow = (cv, a0, w) => { const [c, g] = G.Art.canvas(w, H), b0 = W - w; g.imageSmoothingEnabled = false; for (let X = 0; X < w; X++) { const fx = t.from(X + b0 + 0.5), sx = Math.floor(fx - a0); if (sx >= 0 && sx < cv.width) g.drawImage(cv, sx, 0, 1, H, X, t.sk(fx), 1, H); } return c; };
      let bk = p.back ? p.back(K) : ground(K); bk = narrow(bk, W - bk.width, bk.width); // (its floor, its shade and the path out of it, turned with it)
      const live = p.live ? p.live(K) : null; let top = H, low = 0; for (const S of [us, uq]) if (S) for (let y = 0; y < H; y++) for (let x = 0; x < TW; x++) if (S.m[y * TW + x]) { top = Math.min(top, y); low = Math.max(low, y); break; }
      // the wall it stands in: behind it down to the far end of its front, before it from the near end on
      let foot = K.by; for (const S of [us, uq]) if (S) for (let X = W - WALLX - OX; X < W - WALLX - OX + 12; X++) for (let y = H - 1; y > foot; y--) if (S.m[y * TW + X] && S.m[y * TW + X] !== LOOSE) { foot = y; break; } foot = Math.min(H + 20, foot + (uq ? 21 : 31)); // (its crest begins where the front's foot ends)
      const cur = G.CastleCurtain ? G.CastleCurtain(Object.assign({ wall: 'ruin', ward: ['rock'], yard: 'rock', snow: K.SNOWY ? 1 : 0 }, p.wall ? p.wall(K) : stone(...(WALLS[id] || WALLS.basilisk))), W, H, K.by - 24, foot) : null;
      const [c, g] = G.Art.canvas(W + 4 - (OX - 4), H), X1 = OX - 4; if (cur) g.drawImage(cur.far, cur.x0 - X1, 0); g.drawImage(us.bake(), OX - X1, 0); if (s.over) g.drawImage(narrow(s.over, K.X0, TW), OX - X1, 0); if (uq) g.drawImage(uq.bake(), OX - X1, 0); if (cur) g.drawImage(cur.near, cur.x0 - X1, 0);
      // where the living stop, at every depth: the wall, and the lair's front standing out from it, sloping back to the wall on either side (its gate is shut to them: the beast is out)
      const a = first(us, TW), b = uq ? first(uq, TW) : null, e = []; let y0 = -1, y1 = -1; for (let y = 0; y <= H; y++) { const v = Math.min(a[y], b ? b[y] : TW); e.push(OX + v); if (v < TW) { if (y0 < 0) y0 = y; y1 = y; } } for (let y = y0, l = y0; y0 >= 0 && y <= y1; y++) if (e[y] < W) { for (let r = l + 1; r < y; r++) e[r] = e[l] + (e[y] - e[l]) * (r - l) / (y - l); l = y; }
      const base = e.map((_, y) => { let m = W - WALLX; for (let r = Math.max(0, y - 34); r <= Math.min(H, y + 34); r++) m = Math.min(m, e[r] + Math.max(0, Math.abs(r - y) - 3)); return m; });
      K.T = K.E = K.S = null; D = { c, x: X1, bk, live, top, low, base, yard: cur && cur.yard };
      if (DONE.size > 5) DONE.delete(DONE.keys().next().value); DONE.set(key, D); }
    const { c, x, bk, live, top, low, base, yard } = D, at0 = (y) => base[clamp(Math.round(y), 0, H)];
    // nothing grows inside the stone or before it
    const off = (o, pad, tall) => o.x + pad >= at0(o.y) || o.x + pad >= at0(o.y - 6) || (o.x > W - FRONT - 6 - pad && o.y > top - 2 && o.y < low + tall);
    T.decor = T.decor.filter((o) => !off(o, 12, 20)); T.trees = T.trees.filter((o) => !off(o, 20, 48));
    const solids = []; for (let y = 0; y < H; y += 8) { let x0 = W; for (let q = y; q < y + 8; q += 2) x0 = Math.min(x0, at0(q)); solids.push({ x0, x1: W + 40, h: 400, side: -1, y0: y, y1: y + 8 }); }
    const pieces = [{ y: 0, draw: (ctx) => ctx.drawImage(c, x, 0) }]; if (live) pieces.push({ y: 1, draw: (ctx, time) => live(ctx, time) });
    const WX = W - WALLX, bw = Math.max(bk.width, W - WX + 14), [gr, g] = G.Art.canvas(bw, H), x1 = W - bw; if (yard) { g.drawImage(yard, WX + 10 - x1, 0); const q = g.createLinearGradient(WX - 12 - x1, 0, WX + 2 - x1, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,0.24)'); g.fillStyle = q; g.fillRect(WX - 12 - x1, 0, 14, H); } g.drawImage(dry(bk, W, T), bw - bk.width, 0); // (the ground behind the wall, the wall's foot in its own shade, the lair's floor: one picture)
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
