// ===== WARCAMP — destructible terrain =====
// Simulation: grid of 4x4 px cells (grass fuel, fire, blood, type).
// Look: every pixel is composed from baked layers (detailed grass/floor, dirt, water, footprints),
// so trampling, burning, craters, blood and footprints all repaint per pixel with soft edges.
G.Terrain = function (biomeIdx, seed, opts = {}) {
  if (opts.ship && G.ShipTerrain) return G.ShipTerrain(biomeIdx, seed, opts); // a ship's deck at sea (js/sea.js)
  const B = G.BIOMES[biomeIdx] || G.BIOMES[0], A = G.Art, R = A.rng(seed || 1); biomeIdx = G.landOf(biomeIdx); // (from here on the land's own number)
  // size adapts to the screen (wider phones get a wider field); everything right of centre is laid out from DX
  const W = Math.max(640, Math.round((opts.w || 640) / 4) * 4), H = Math.max(272, Math.round((opts.h || 272) / 4) * 4), DX = W - 640, DY = H - 272, CS = 4, CW = W / CS, CH = H / CS, N = CW * CH, NP = W * H;
  const GRASS = 0, DIRT = 1, BURNT = 2, WATER = 3, CRATER = 4;
  const type = new Uint8Array(N), fuel = new Float32Array(N), fire = new Float32Array(N), blood = new Float32Array(N), natural = new Uint8Array(N);
  const bk = new Uint8Array(N), SPAL = [null], SKEY = new Map(); // each cell's stain colour (0 = ordinary red blood; else SPAL[k] = [r,g,b,mix]: ichor, sap, oil, grit, bone dust...)
  const [cv, g] = A.canvas(W, H);
  const burning = new Set();
  const T = { W, H, CS, cv, trees: [], decor: [], biome: B, onSpawn: null };
  const FORT = !!opts.fortress;
  T.campX = opts.open ? 0 : 50;     // our camp occupies x 0..campX (palisade line); opts.open: we have none here (an ambush on the road, a beast's lair)
  if (opts.open) T.camp = false;
  T.wallX = FORT ? 588 + DX : null;      // fortress: front face of the enemy castle wall
  // what a falling body can't pass through at depth y (world x range and height): our palisade (open at its gate) and the
  // castle's curtain wall. Corpses knocked into them slide down their faces; ones landing on top slide off
  T.solidsAt = (y) => { const out = [];
    if (T.camp !== false && y >= 54 && y <= 232 + DY && !(y > 131 + DY / 2 && y < 165 + DY / 2)) out.push({ x0: T.campX - 6, x1: T.campX, h: 24, side: 1 }); // a little above the stakes' tips: nothing tumbles in over them
    if (T.wallX != null) out.push({ x0: T.baseAt ? Math.min(T.wallX, T.baseAt(y)) : T.wallX, x1: T.wallX + 24, h: 400, side: -1 }); // the castle stands to the field's edge: nothing goes over it, nor into the gatehouse that stands out before its wall (user, 26 Dec: "glitch into the castle after her phase 2 death")
    if (T.sceneSolids) for (const q of T.sceneSolids) if (y >= q.y0 && y <= q.y1 && !(q.gap && y > q.gap[0] && y < q.gap[1])) out.push(q); // the enemy's palisade / den rock / boss castle (js/scenery.js)
    return out; };
  // the front of the enemy's base at depth y: the wall, with its gatehouse standing out from it (x gx between depths g0 and
  // g1, sloping back to the wall on either side so nobody is jerked along it). js/battle.js keeps every body on this side of it
  T.frontOf = (wx, gx, g0, g1) => (y) => { const d = y < g0 ? g0 - y : y > g1 ? y - g1 : 0, r = 18; return d >= r ? wx : gx + (wx - gx) * (d / r); };
  T.baseAt = FORT ? T.frontOf(588 + DX, 573 + DX, 144 + DY / 2, 164 + DY / 2) : null;
  const STYLE = biomeIdx === 8 && !opts.throne ? 'brimstone' : ['lush', 'snow', 'ash', 'cobble', 'ice', 'magma', 'hell', 'styx', 'throne'][biomeIdx] || 'lush'; // (opts.throne: the final boss's own hall, js/lands/throne.js. User, 1 Jan: "the environment in 3-3 should be a hellscape, only having the battered red carpet and castle appearance when you actually are fighting the final boss": everything else there is fought out in the waste before it, js/lands/brimstone.js)
  const SNOWY = STYLE === 'snow' || STYLE === 'ice';
  const LAND = (G.Lands && G.Lands[STYLE]) || {}; // (what this land has of its own: js/lands.js says what can be in it)
  const hx = A.hex, sh = (c, f) => hx(A.shade(c, f));
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const clampP = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

  // ---------- palettes per biome style ----------
  // grass/floor layer indices
  const BASE = 0, DARK = 1, LIGHT = 2, TUFT_D = 3, TUFT_L = 4, FL_A = 5, FL_B = 6, FL_C = 7, FL_MID = 8, CLOVER = 9, CLOVER_L = 10,
    CRACK = 11, GLOW = 12, HOT = 13, MORTAR = 14, MOSS = 15, SPARK = 16, LEAF = 17;
  const gc = B.grass.map(hx);
  if (STYLE === 'lush') for (let k = 0; k < 3; k++) gc[k] = [gc[k][0] * 0.86, Math.min(255, gc[k][1] * 1.08), gc[k][2] * 0.66]; // richer, more saturated greens
  const PAL = {
    lush:   { tuftD: '#3e7a26', tuftL: '#8ed05a', fl: ['#f6f2e4', '#f4d23a', '#e0608e'], mid: '#e8a828', clover: '#4a9e36', cloverL: '#7ccc58', crack: '#3a5a24', glow: '#3a5a24', hot: '#3a5a24', mortar: '#3a5a24', moss: '#4a8a30', spark: '#ffffff', leaf: '#9a7a34' },
    snow:   { tuftD: '#7a6a44', tuftL: '#c8b078', fl: ['#f6faff', '#f6faff', '#f6faff'], mid: '#f6faff', clover: '#c8d8e6', cloverL: '#ffffff', crack: '#a8bccf', glow: '#a8bccf', hot: '#ffffff', mortar: '#9ab0c4', moss: '#a8bccf', spark: '#ffffff', leaf: '#8a7a5a' },
    ash:    { tuftD: '#5a4a34', tuftL: '#9a8866', fl: ['#8a7a64', '#8a7a64', '#8a7a64'], mid: '#ff8a2a', clover: '#4a3e34', cloverL: '#8a7a64', crack: '#241a14', glow: '#b83a14', hot: '#ffa838', mortar: '#2e241c', moss: '#4a3e34', spark: '#ff7a2a', leaf: '#3a3028' },
    cobble: { tuftD: '#34502c', tuftL: '#5a8a46', fl: ['#9ab8e8', '#9ab8e8', '#b8a0f0'], mid: '#d8e8ff', clover: '#3a5a34', cloverL: '#5a7a4a', crack: '#26282e', glow: '#8a6ad8', hot: '#d8c8ff', mortar: '#25272e', moss: '#3e5e36', spark: '#b8c8ff', leaf: '#3a3a40' },
    ice:    { tuftD: '#6a8aa4', tuftL: '#d4ecfa', fl: ['#e8f8ff', '#e8f8ff', '#e8f8ff'], mid: '#ffffff', clover: '#9ac0d8', cloverL: '#d8f0ff', crack: '#5a7a94', glow: '#bfe8ff', hot: '#ffffff', mortar: '#6a8aa6', moss: '#9ac0d8', spark: '#ffffff', leaf: '#7898b0' },
    magma:  { tuftD: '#2a1e1c', tuftL: '#4a3634', fl: ['#4a3634', '#4a3634', '#4a3634'], mid: '#ff8a2a', clover: '#2a1e1c', cloverL: '#4a3634', crack: '#140c0a', glow: '#c8401a', hot: '#ffb040', mortar: '#160d0b', moss: '#2a1e1c', spark: '#ff8a3a', leaf: '#2a1e1c' },
    hell:   { tuftD: '#4a1c12', tuftL: '#8a4a30', fl: ['#e8dcc0', '#e8dcc0', '#e8dcc0'], mid: '#ff6a1a', clover: '#5a2418', cloverL: '#8a4030', crack: '#2a0c08', glow: '#e0401a', hot: '#ffd060', mortar: '#2a0c08', moss: '#5a2418', spark: '#ff8a3a', leaf: '#3a1610' },
    styx:   { tuftD: '#2a1c30', tuftL: '#6a5070', fl: ['#d8e8d0', '#d8e8d0', '#d8e8d0'], mid: '#6af0a0', clover: '#3a2a40', cloverL: '#5a4a60', crack: '#1a0f1e', glow: '#3ac478', hot: '#c0ffd8', mortar: '#1a0f1e', moss: '#2f4a3a', spark: '#8affc0', leaf: '#2a1c30' },
    throne: { tuftD: '#3a120e', tuftL: '#6a2a20', fl: ['#e8dcc0', '#e8dcc0', '#e8dcc0'], mid: '#ff6a1a', clover: '#481c18', cloverL: '#6a2a20', crack: '#1a0605', glow: '#ff4a10', hot: '#ffe070', mortar: '#1a0605', moss: '#481c18', spark: '#ffa040', leaf: '#2a0c0a' },
    brimstone: { tuftD: '#1f1518', tuftL: '#8a4a36', fl: ['#c9b68d', '#c9b68d', '#c9b68d'], mid: '#ff8a2a', clover: '#2e2024', cloverL: '#5c4448', crack: '#1b1115', glow: '#c22418', hot: '#ff8434', mortar: '#1b1115', moss: '#4f2a26', spark: '#ff9a40', leaf: '#2a1518' },
  }[STYLE];
  if (LAND.pal) Object.assign(PAL, LAND.pal); const INK0 = 18, PLANT1 = INK0 + ((LAND.plants || []).length), TROD = LAND.trod;
  const gp = [gc[0], gc[1], gc[2], hx(PAL.tuftD), hx(PAL.tuftL), hx(PAL.fl[0]), hx(PAL.fl[1]), hx(PAL.fl[2]), hx(PAL.mid), hx(PAL.clover), hx(PAL.cloverL),
    hx(PAL.crack), hx(PAL.glow), hx(PAL.hot), hx(PAL.mortar), hx(PAL.moss), hx(PAL.spark), hx(PAL.leaf), ...(LAND.plants || []).map(hx), ...(LAND.inks || []).map(hx)];
  const BED = !!LAND.bed; // (our camp and the gate's track stand on the land's own floor, only trodden: js/lands.js)
  const dcol = hx(LAND.earth || B.dirt), bcol = hx(B.burnt), wcol = hx(B.water);
  const dp = [dcol, mix(dcol, [0, 0, 0], 0.22), mix(dcol, [255, 240, 210], 0.28), mix(dcol, [0, 0, 0], 0.42), mix(dcol, [20, 10, 0], 0.33)];
  const WTYPE = { lush: 'pond', snow: 'ice', ash: 'lava', cobble: 'pond', ice: 'ice', magma: 'lava', hell: 'lava', styx: 'pond', throne: 'lava', brimstone: 'lava' }[STYLE];
  // in the River Styx about half the maps' ponds are soul ectoplasm (chosen by seed): pale glowing slime with a froth rim,
  // bone reeds, floating candles and faces rising out of it (it slows and blocks exactly like water: only the look changes)
  const ECTO = STYLE === 'styx' && A.rng((seed || 1) + 6161)() < 0.5;
  const OWNW = LAND.water && LAND.water[ECTO ? 'ecto' : WTYPE] || LAND.wpal; // (a land's own water: eleven colours or more, js/lands.js)
  const wp = OWNW ? OWNW.map(hx) : ECTO ? [hx('#26a07c'), hx('#146a52'), hx('#a8ffdc'), hx('#b4f4d4'), hx('#3a8a3a'), hx('#62b04c'), hx('#f0a8c8'), hx('#1c8a6a'), hx('#3ac496'), hx('#e8fff4'), hx('#0e4a3a')]
    : WTYPE === 'pond'
    ? [wcol, sh(B.water, -0.3), sh(B.water, 0.4), sh(B.water, -0.5), hx('#3a8a3a'), hx('#62b04c'), hx('#f0a8c8'), sh(B.water, -0.15), sh(B.water, 0.2), hx('#e8fff8'), sh(B.water, -0.4)]
    : WTYPE === 'ice'
      ? [hx('#a8d4ea'), hx('#8cc0dc'), hx('#e4f6ff'), hx('#6a9ab8'), hx('#c8e8f8'), hx('#ffffff'), hx('#ffffff'), hx('#9cc8e0'), hx('#bfe4f6'), hx('#ffffff'), hx('#5a88a8')]
      : [wcol, sh(B.water, -0.25), sh(B.water, 0.45), hx('#3a1408'), hx('#2a140c'), hx('#5a2410'), hx('#ffe070'), hx('#2e1610'), hx('#8a2a10'), hx('#fff0a0'), hx('#1a0a06')];
  const W_BASE = 0, W_DEEP = 1, W_LIGHT = 2, W_EDGE = 3, W_LILY = 4, W_LILYL = 5, W_FLOWER = 6, W_CRUST = 7, W_CRUSTE = 8, W_HOT = 9, W_CRACK = 10;
  const shoreCol = LAND.water && LAND.water.shore ? hx(LAND.water.shore) : ECTO ? hx('#1a2e28') : WTYPE === 'pond' ? (STYLE === 'lush' ? hx('#4a3a22') : hx('#25272e')) : WTYPE === 'ice' ? hx('#f2f8fc') : hx('#241410');

  // ---------- per-pixel baked layers (cached per biome+seed: rebuilding the same field is nearly free) ----------
  const KEY = biomeIdx + ':' + (opts.throne ? 't' : '') + (seed || 1) + (FORT ? ':f' : '') + (opts.open ? ':o' : '') + ':' + W + 'x' + H, CACHE = G._tcache || (G._tcache = new Map(), G.Mem.add(() => G._tcache.clear()), G._tcache), HIT = CACHE.get(KEY);
  let wn, gi, gv, di, soil, wm, wi, shore, glowPts, waterPts, wf;
  const pm = new Uint8Array(NP), pd = new Uint8Array(NP); // footprints: flatten amount, heavy imprint (1 inner, 2 rim)
  const pc = new Uint8Array(NP); // craters, per pixel so they stay round: 1 scorched ring, 2 bowl, 3 thrown-up lip
  const clone = (o) => Object.assign({}, o, { img: null });
  if (HIT) {
    ({ wn, gi, gv, di, soil, wm, wi, shore, glowPts, waterPts, wf } = HIT);
    type.set(HIT.type); fuel.set(HIT.fuel); natural.set(HIT.natural);
    T.trees = HIT.trees.map(clone); T.decor = HIT.decor.map(clone);
  } else (function generate() {
  // ---------- noise ----------
  wn = new Float32Array(NP); for (let i = 0; i < NP; i++) wn[i] = R();
  function vnoise(scale) {
    const gw = Math.ceil(W / scale) + 2, gh = Math.ceil(H / scale) + 2, grid = new Float32Array(gw * gh), out = new Float32Array(NP);
    for (let i = 0; i < grid.length; i++) grid[i] = R();
    for (let y = 0; y < H; y++) {
      const fy = y / scale, iy = fy | 0, ty = fy - iy, sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < W; x++) {
        const fx = x / scale, ix = fx | 0, tx = fx - ix, sx = tx * tx * (3 - 2 * tx), k = iy * gw + ix;
        const top = grid[k] + (grid[k + 1] - grid[k]) * sx, bot = grid[k + gw] + (grid[k + gw + 1] - grid[k + gw]) * sx;
        out[y * W + x] = top + (bot - top) * sy;
      }
    }
    return out;
  }
  const n1 = vnoise(44), n2 = vnoise(13), low = new Float32Array(NP);
  for (let i = 0; i < NP; i++) low[i] = n1[i] * 0.65 + n2[i] * 0.35;

  gi = new Uint8Array(NP); gv = new Int8Array(NP); di = new Uint8Array(NP); soil = new Uint8Array(NP); wm = new Uint8Array(NP); wi = new Uint8Array(NP); shore = new Uint8Array(NP);
  glowPts = []; waterPts = []; wf = { pools: [], pads: [], reeds: [], stones: [], floes: [] };
  const set = (x, y, v) => { x |= 0; y |= 0; if (clampP(x, y)) gi[y * W + x] = v; };

  // base texture + low-frequency variation
  for (let p = 0; p < NP; p++) {
    const n = wn[p], l = low[p];
    gv[p] = Math.round((l - 0.5) * 46 + (n2[p] - 0.5) * 14 + (STYLE === 'lush' || STYLE === 'snow' ? (n1[(p + 40123) % NP] - 0.5) * 50 : (n1[(p + 40123) % NP] - 0.5) * 18)); // sun dapples / shade
    gi[p] = n < 0.09 ? LIGHT : n > 0.86 - (l > 0.6 ? 0.12 : 0) ? DARK : BASE;
    di[p] = n < 0.16 ? 1 : n > 0.985 ? 2 : BASE;
  }
  // pebbles / roots in dirt
  for (let k = 0; k < 140; k++) { const x = (R() * W) | 0, y = (R() * H) | 0; for (const [dx, dy, v] of [[0, 0, 2], [1, 0, 2], [0, 1, 3], [1, 1, 3]]) if (clampP(x + dx, y + dy)) di[(y + dy) * W + x + dx] = v; }
  if (STYLE === 'lush') for (let k = 0; k < 30; k++) { let x = R() * W, y = R() * H, a = R() * 6.28; for (let s = 0; s < 6 + R() * 8; s++) { if (clampP(x | 0, y | 0)) di[(y | 0) * W + (x | 0)] = 4; x += Math.cos(a); y += Math.sin(a) * 0.6; a += (R() - 0.5) * 0.8; } }

  const walkCrack = (x, y, len, glowP, branch) => {
    let a = R() * 6.28;
    for (let s = 0; s < len; s++) {
      const xi = x | 0, yi = y | 0; if (!clampP(xi, yi)) return;
      const p = yi * W + xi, gl = R() < glowP;
      gi[p] = gl ? GLOW : CRACK; if (gl && glowPts.length < 700) glowPts.push(xi, yi);
      if (R() < 0.3 && clampP(xi + 1, yi)) gi[p + 1] = CRACK;
      x += Math.cos(a); y += Math.sin(a) * 0.8; a += (R() - 0.5) * 0.9;
      if (branch && R() < 0.04) walkCrack(x, y, len * 0.4, glowP, false);
    }
  };
  const voronoi = (cell, edge, onEdge, onStone) => {
    // jittered-grid Voronoi; grid padded by one cell on every side so the 3x3 search needs no bounds checks
    const gw = Math.ceil(W / cell) + 3, gh = Math.ceil(H / cell) + 3, n = gw * gh, px = new Float32Array(n), py = new Float32Array(n), hv = new Float32Array(n);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const k = j * gw + i; px[k] = (i - 1 + 0.15 + R() * 0.7) * cell; py[k] = (j - 1 + 0.15 + R() * 0.7) * cell; hv[k] = R(); }
    const inv = 1 / cell;
    for (let y = 0; y < H; y++) {
      const cj = ((y * inv) | 0) + 1;
      for (let x = 0; x < W; x++) {
        const ci = ((x * inv) | 0) + 1; let d1 = 1e9, d2 = 1e9, best = 0;
        for (let j = cj - 1; j <= cj + 1; j++) { const row = j * gw; for (let i = ci - 1; i <= ci + 1; i++) {
          const k = row + i, dx = px[k] - x, dy = py[k] - y, d = dx * dx + dy * dy;
          if (d < d1) { d2 = d1; d1 = d; best = k; } else if (d < d2) d2 = d; } }
        const r1 = Math.sqrt(d1), e = Math.sqrt(d2) - r1, p = y * W + x;
        if (e < edge) onEdge(p, e, x, y); else onStone(p, hv[best], x - px[best], y - py[best], e);
      }
    }
  };

  if (LAND.own) { /* its own floor(E) paints all of the ground */ } else if (STYLE === 'lush') {
    // grass tufts: little clusters of blades with dark roots and bright tips
    for (let k = 0; k < 1500; k++) {
      const x = R() * W, y = R() * H, nb = 2 + ((R() * 3) | 0);
      for (let b = 0; b < nb; b++) { const bx = x + (R() - 0.5) * 4, h = 2 + ((R() * 2) | 0), lean = R() < 0.5 ? -1 : 1;
        for (let s = 0; s < h; s++) set(bx + (s === h - 1 && R() < 0.5 ? lean : 0), y - s, s === 0 ? TUFT_D : s === h - 1 ? TUFT_L : DARK); }
    }
    for (let k = 0; k < 260; k++) { // tall grass clumps
      const x = R() * W, y = R() * H, nb = 3 + ((R() * 4) | 0);
      for (let b = 0; b < nb; b++) { const bx = x + (R() - 0.5) * 6, h = 4 + ((R() * 3) | 0), lean = (R() - 0.5) * 0.6;
        for (let s = 0; s < h; s++) set(bx + lean * s, y - s, s === 0 ? TUFT_D : s >= h - 2 ? TUFT_L : s % 2 ? DARK : TUFT_D); }
    }
    for (let k = 0; k < 70; k++) { const x = R() * W, y = R() * H; for (let j = 0; j < 14; j++) { const a = R() * 6.28, r = R() * 5; set(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, R() < 0.3 ? CLOVER_L : CLOVER); } }
    for (let k = 0; k < 170; k++) {
      const x = R() * W, y = R() * H, col = [FL_A, FL_A, FL_B, FL_C][(R() * 4) | 0], n = 2 + ((R() * 6) | 0);
      for (let j = 0; j < n; j++) { const fx = x + (R() - 0.5) * 12, fy = y + (R() - 0.5) * 7; set(fx, fy, FL_MID); set(fx - 1, fy, col); set(fx + 1, fy, col); set(fx, fy - 1, col); set(fx, fy + 1, col); }
    }
  } else if (STYLE === 'snow') {
    // wind-carved drifts: contour of low noise gets a blue shadow with a bright lip above it
    for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) { const p = y * W + x, a = low[p] - 0.52, b = low[p - W] - 0.52;
      if ((a > 0) !== (b > 0) || Math.abs(a) < 0.006) { gi[p] = CRACK; gi[p - W] = SPARK; } }
    for (let k = 0; k < 240; k++) { const x = R() * W, y = R() * H; for (let b = 0; b < 3; b++) { const bx = x + (R() - 0.5) * 4, h = 2 + ((R() * 2) | 0); for (let s = 0; s < h; s++) set(bx, y - s, s === h - 1 ? TUFT_L : TUFT_D); } }
    for (let k = 0; k < 260; k++) set(R() * W, R() * H, SPARK);
  } else if (STYLE === 'ash') {
    for (let k = 0; k < 26; k++) walkCrack(R() * W, R() * H, 18 + R() * 50, 0.4, true);
    for (let k = 0; k < 160; k++) { const x = R() * W, y = R() * H; for (let s = 0; s < 2; s++) set(x, y - s, s ? TUFT_L : TUFT_D); }
    for (let k = 0; k < 90; k++) { const x = (R() * W) | 0, y = (R() * H) | 0; set(x, y, HOT); if (glowPts.length < 700) glowPts.push(x, y); }
  } else if (STYLE === 'cobble' || STYLE === 'ice' || STYLE === 'magma') {
    const cell = STYLE === 'ice' ? 26 : STYLE === 'magma' ? 18 : 12;
    voronoi(cell, STYLE === 'ice' ? 0.9 : 1.3, (p, e, x, y) => {
      if (STYLE === 'magma' && low[p] > 0.47) { gi[p] = e < 0.6 ? HOT : GLOW; if (glowPts.length < 700 && R() < 0.35) glowPts.push(x, y); }
      else gi[p] = MORTAR;
    }, (p, h, dx, dy, e) => {
      gv[p] = Math.round(gv[p] * 0.5 + (h - 0.5) * 40);
      if (e < 3) gi[p] = dy + dx * 0.5 < 0 ? LIGHT : DARK; // bevel: lit top-left edge, shaded bottom-right
      if (STYLE === 'cobble' && low[p] > 0.64 && wn[p] < 0.75) gi[p] = R() < 0.25 ? TUFT_L : MOSS;
    });
    if (STYLE === 'ice') { for (let k = 0; k < 14; k++) walkCrack(R() * W, R() * H, 20 + R() * 40, 0, true); for (let k = 0; k < 300; k++) set(R() * W, R() * H, SPARK); }
    if (STYLE === 'cobble') for (let k = 0; k < 120; k++) { const x = R() * W, y = R() * H; set(x, y, LIGHT); set(x + 1, y, DARK); }
  } else { // hell, styx, throne: cracked crust with glowing veins
    voronoi(STYLE === 'throne' ? 16 : 22, 1.1, (p, e, x, y) => {
      const hot = (STYLE === 'styx' ? low[p] > 0.58 : low[p] > (STYLE === 'throne' ? 0.4 : 0.5));
      gi[p] = hot ? (e < 0.5 ? HOT : GLOW) : CRACK; if (hot && glowPts.length < 700 && R() < 0.3) glowPts.push(x, y);
    }, (p, h, dx, dy, e) => { gv[p] = Math.round(gv[p] * 0.6 + (h - 0.5) * 34); if (e < 2.5) gi[p] = dy + dx * 0.5 < 0 ? LIGHT : DARK; });
    for (let k = 0; k < 140; k++) { const x = R() * W, y = R() * H; for (let s = 0; s < 2; s++) set(x, y - s, s ? TUFT_L : TUFT_D); }
  }

  const EARTH = { R, W, H, DX, DY, seed, FORT, gi, gv, di, soil, wm, wi, shore, wn, n1, n2, low, glowPts, wf, set, walkCrack, clampP, L: { BASE, DARK, LIGHT, TUFT_D, TUFT_L, FL_A, FL_B, FL_C, FL_MID, CLOVER, CLOVER_L, CRACK, GLOW, HOT, MORTAR, MOSS, SPARK, LEAF, INK: INK0, STONE: PLANT1 } }; if (LAND.floor) LAND.floor(EARTH);

  // ---------- natural dirt patches (soft, dithered edges) ----------
  const patch = (cx, cy, rx, ry) => {
    for (let y = Math.max(0, cy - ry * 1.4) | 0; y < Math.min(H, cy + ry * 1.4); y++) for (let x = Math.max(0, cx - rx * 1.4) | 0; x < Math.min(W, cx + rx * 1.4); x++) {
      const p = y * W + x, d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (n2[p] - 0.5) * 0.9;
      if (d < 1 || (d < 1.3 && wn[p] < (1.3 - d) / 0.3)) soil[p] = BED ? 2 : 1;
    }
  };
  EARTH.patch = patch; const nPatch = LAND.patches != null ? LAND.patches : STYLE === 'lush' ? 5 : STYLE === 'snow' ? 3 : STYLE === 'ash' ? 3 : 0;
  for (let k = 0; k < nPatch; k++) patch(90 + R() * ((FORT ? 440 : 510) + DX), 60 + R() * (150 + DY), 14 + R() * 26, 8 + R() * 12);
  // our camp: trodden ground behind the palisade, and a worn track leading out of its gate
  if (!opts.open) for (let y = 0; y < H; y++) for (let x = 0; x < 60; x++) { const p = y * W + x, d = x - 46 + (n2[p] - 0.5) * 12; if (d < 0 || (d < 6 && wn[p] < (6 - d) / 6)) soil[p] = BED ? 2 : 1; }
  if (!opts.open) { let x = 56, y = 148; for (let s = 0; s < 9; s++) { patch(x, y, 5, 3); x += 6; y += (R() - 0.5) * 3; } }
  if (FORT) for (let y = 0; y < H; y++) for (let x = 560 + DX; x < W; x++) { const p = y * W + x, d = 582 + DX - x + (n2[p] - 0.5) * 10; if (d < 0 || (d < 8 && wn[p] < (8 - d) / 8)) soil[p] = BED ? 2 : 1; }
  if (STYLE === 'lush') for (let k = 0; k < 2; k++) { let x = R() * W, y = 40 + R() * 190, a = (R() - 0.5) * 0.6; for (let s = 0; s < 40; s++) { patch(x, y, 5, 3); x += Math.cos(a) * 6; y += Math.sin(a) * 4; a += (R() - 0.5) * 0.5; } }

  // ---------- water bodies: pond / frozen lake / lava pools ----------
  const pool = (cx, cy, rx, ry) => {
    for (let y = Math.max(0, cy - ry * 1.5) | 0; y < Math.min(H, cy + ry * 1.5); y++) for (let x = Math.max(0, cx - rx * 1.5) | 0; x < Math.min(W, cx + rx * 1.5); x++) {
      const p = y * W + x, d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (n1[p] - 0.5) * 0.7 + (n2[p] - 0.5) * 0.35;
      if (d < 1) { wm[p] = 1; soil[p] = 0; }
    }
  };
  const pools = LAND.pools ? LAND.pools : STYLE === 'lush' ? [[1, 58, 30]] : STYLE === 'snow' ? [[1, 52, 26]] : STYLE === 'cobble' ? [[3, 17, 9]] : STYLE === 'ice' ? [[2, 27, 15]] : STYLE === 'styx' ? [[1, 56, 26]] : [[2, 24, 14]];
  for (const [n, rx, ry] of pools) for (let k = 0; k < n; k++) {
    let cx; const side = n > 1 ? k % 2 === 0 : R() < 0.5; cx = side ? 112 + R() * (96 + DX * 0.3) : 418 + DX * 0.6 + R() * ((FORT ? 70 : 130) + DX * 0.3); const cy = (n > 1 ? k % 2 === 0 : R() < 0.5) ? 92 + R() * 10 : 176 + DY + R() * 10;
    const prx = rx * (0.88 + R() * 0.24), pry = ry * (0.88 + R() * 0.24);
    if (opts.scene && opts.scene.kind === 'lair') cx = Math.min(cx, W - 182 - prx * 1.25); // (no pool in the yard of a beast's hideout: js/lairs.js)
    pool(cx, cy, prx, pry); wf.pools.push([cx, cy, prx, pry]);
  }
  // water detail + shoreline
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x; if (!wm[p]) continue;
    let edge = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (clampP(xx, yy) && !wm[yy * W + xx]) edge = true; }
    let v = edge ? W_EDGE : n2[p] < 0.38 ? W_DEEP : W_BASE;
    if (WTYPE === 'lava') v = edge ? W_CRUSTE : W_BASE; // one even molten colour inside its crust rim (no dark crust islands, deep patches or streaks; the bubbles and shimmer still move on it)
    if (WTYPE === 'pond' && !edge && wn[p] < 0.025) v = W_LIGHT;
    wi[p] = v;
    if (R() < 0.05 && waterPts.length < 500) waterPts.push(x, y);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy; if (!clampP(xx, yy)) continue; const q = yy * W + xx;
      if (!wm[q]) { const r = Math.max(Math.abs(dx), Math.abs(dy)); shore[q] = Math.max(shore[q], r <= 1 ? 2 : 1); } }
  }
  if (WTYPE === 'ice') for (let k = 0; k < 24; k++) { let x = R() * W, y = R() * H, a = R() * 6.28; if (!wm[(y | 0) * W + (x | 0)]) continue; for (let s = 0; s < 20; s++) { const xi = x | 0, yi = y | 0; if (!clampP(xi, yi) || !wm[yi * W + xi]) break; wi[yi * W + xi] = W_CRACK; x += Math.cos(a); y += Math.sin(a); a += (R() - 0.5) * 0.9; } }
  if (STYLE === 'lush') for (let k = 0, tries = 0; k < 24 && tries < 600 && wf.pools.length; tries++) { // lily pads: notched, veined
    const pl = wf.pools[(R() * wf.pools.length) | 0], a = R() * 6.283, rr = Math.sqrt(R()) * 0.78, x = pl[0] + Math.cos(a) * pl[2] * rr, y = pl[1] + Math.sin(a) * pl[3] * rr;
    if (!clampP(x | 0, y | 0) || !wm[(y | 0) * W + (x | 0)] || wf.pads.some((q) => Math.hypot(q[0] - x, (q[1] - y) * 1.6) < 8)) continue;
    const r = 2.8 + R() * 2.4, notch = R() * 6.283;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -6; dx <= 6; dx++) { const xx = (x + dx) | 0, yy = (y + dy) | 0; if (!clampP(xx, yy)) continue; const q = yy * W + xx;
      if (!wm[q] || (dx * dx) / (r * r) + (dy * dy) / (r * r * 0.4) >= 1) continue;
      const ang = Math.atan2(dy / 0.63, dx), dd = Math.abs(((ang - notch + 9.4248) % 6.2832) - 3.1416); if (dd < 0.34) continue;
      const vein = Math.abs(((ang - notch - 3.1416 + 9.4248) % 6.2832) - 3.1416) < 0.22;
      wi[q] = vein ? W_LILY : dy < 0 || (dy === 0 && dx < 0) ? W_LILYL : W_LILY; }
    wf.pads.push([x, y, r, R() < 0.45 ? (R() < 0.6 ? 1 : 2) : 0]); k++;
  }
  if (WTYPE === 'pond') { // reeds / cattails and pebbles around the shoreline
    const cand = []; for (let p = 0; p < NP; p += 2) if (shore[p] === 1 && !wm[p]) cand.push(p);
    const nR = STYLE === 'lush' ? 54 : STYLE === 'styx' ? 34 : 20, nS = STYLE === 'lush' ? 18 : 10;
    for (let k = 0; k < nR && cand.length; k++) { const p = cand[(R() * cand.length) | 0]; wf.reeds.push([p % W, (p / W) | 0, 5 + R() * 8, R() < 0.45 ? 1 : 0, R() * 6.28]); }
    for (let k = 0; k < nS && cand.length; k++) { const p = cand[(R() * cand.length) | 0]; wf.stones.push([p % W + (R() - 0.5) * 2, (p / W) | 0, 1.2 + R() * 1.7]); }
  }
  if (WTYPE === 'ice') for (const pl of wf.pools) for (let k = 0; k < 5; k++) { const a = R() * 6.283, rr = Math.sqrt(R()) * 0.7; wf.floes.push([pl[0] + Math.cos(a) * pl[2] * rr, pl[1] + Math.sin(a) * pl[3] * rr, 3 + R() * 5, 2 + R() * 2.4, R()]); }

  if (LAND.shore) LAND.shore(EARTH); // (once the water lies: what grows and lies round it)
  // ---------- cell types from the pixel layers ----------
  for (let i = 0; i < N; i++) {
    const cx = (i % CW) * CS, cy = ((i / CW) | 0) * CS; let s = 0, w = 0;
    for (let p = 0; p < 16; p++) { const q = (cy + (p >> 2)) * W + cx + (p & 3); s += soil[q] ? 1 : 0; w += wm[q]; }
    fuel[i] = 0.75 + R() * 0.25;
    if (w >= 8) { type[i] = WATER; fuel[i] = 0; }
    else if (s >= 8) { type[i] = DIRT; natural[i] = 1; fuel[i] = 0; }
    if (LAND.wet && !w && LAND.wet(cx, cy)) { type[i] = WATER; fuel[i] = 1; } // (water a land has painted into its ground itself: nothing burns, digs or treads it. Full of fuel, unlike a pool: so T.isWater knows it)
  }

  // ---------- trees, props ----------
  const SPECIES = LAND.species ? LAND.species : { lush: [['oak', 3], ['birch', 2], ['fir', 2], ['maple', 1.3], ['willow', 1]], snow: [['snowfir', 4], ['frostbirch', 2]], ash: [['charred', 3], ['embertree', 2]],
    cobble: [['shroomA', 2], ['shroomB', 2], ['shroomC', 1.6], ['crystaltree', 1]], ice: [['icespire', 3], ['frozentree', 2], ['crystaltree', 1]], magma: [['obsidian', 3], ['charred', 1], ['embertree', 2]],
    hell: [['thorn', 4], ['bonetree', 1.1]], styx: [['weeper', 4], ['bonetree', 0.7], ['thorn', 1.2]], throne: [['thorn', 4], ['bonetree', 1]] }[STYLE];
  const pickSp = (S = SPECIES) => { let x = R() * S.reduce((a, q) => a + q[1], 0); for (const [sp, w] of S) { x -= w; if (x <= 0) return sp; } return S[0][0]; };
  const nearWater = (x, y) => { for (let dy = -8; dy <= 2; dy += 2) for (let dx = -10; dx <= 10; dx += 4) { const xx = (x + dx) | 0, yy = (y + dy) | 0; if (clampP(xx, yy) && wm[yy * W + xx]) return true; } return false; };
  const wet = LAND.dry ? nearWater : (x, y) => wm[(y | 0) * W + (x | 0)]; let lastSp = '';
  // (sizes vary a lot more now: saplings to old giants. Big units can tear a tree up to fight with or throw (js/props.js),
  // and how big a tree is decides who can lift it)
  const place = (x, y, maxH, sz, S) => { if (nearWater(x, y) || (LAND.bare && LAND.bare(x, y, EARTH))) return; let sp = pickSp(S); if (sp === lastSp && R() < 0.6) sp = pickSp(S); lastSp = sp;
    const size = sz != null ? sz : R() < 0.22 ? 0.66 + R() * 0.16 : R() < 0.25 ? 1.12 + R() * 0.18 : 0.84 + R() * 0.28;
    T.trees.push({ x, y, sp, maxH, size, flip: R() < 0.5, tint: (R() * 3) | 0, seed: 1 + ((R() * 12) | 0), hp: 60, burning: 0, burnt: false, fallen: false, img: null }); };
  // a dense tree line along the top and bottom edges; top trees sit low enough that their crowns are never cropped
  const TH = { oak: 52, pine: 46, dead: 52, shroom: 40, icicle: 46 }[B.tree] || 50, xMax = FORT ? 566 + DX : W + 8;
  // (the forest goes on behind it, back to the dark grass at the top edge: smaller the farther off, and one here and there stands back out of the line; user, 28 Dec: "make the random trees go back further so there isnt such a large gap with the trees and grass background in the forest")
  if (STYLE === 'lush' || LAND.far) for (const [y0, dy, st] of LAND.far || [[21, 7, 15], [33, 8, 17]]) for (let x = (y0 % 9) - 2; x < xMax; x += st + R() * 13) { const y = y0 + R() * dy; place(x + R() * 6, y, y - 1, 0.7 + R() * 0.5, LAND.farSpecies); const t = T.trees[T.trees.length - 1]; if (t && t.y === y) t.far = 1; } // (far: painted all on one strip, farStrip below)
  const ROW = LAND.row || [19, 15]; for (let x = 6; x < xMax; x += ROW[0] + R() * ROW[1]) { const y = TH + 2 + R() * 5 - ((STYLE === 'lush' || LAND.far) && R() < 0.3 ? 3 + R() * 6 : 0); place(x + R() * 6, y, y - 1); }
  for (let x = -4; x < xMax; x += 21 + R() * 17) place(x + R() * 8, H - 1 - R() * 4, 96, undefined, LAND.near);
  // a few young trees and saplings standing out in the field, in the quiet bands along the edges (never in the middle lane)
  { const fx1 = FORT ? 540 + DX : W - 70, nT = 3 + ((R() * 3) | 0);
    for (let k = 0, tries = 0; k < nT && tries < 30; tries++) {
      const top = R() < 0.55, x = 96 + R() * (fx1 - 96), y = top ? 66 + R() * 10 : 204 + DY + R() * 12;
      if (T.trees.some((t) => Math.abs(t.x - x) < 26 && Math.abs(t.y - y) < 14)) continue;
      const n0 = T.trees.length; place(x, y, top ? y - 22 : 99, R() < 0.6 ? 0.42 + R() * 0.2 : 0.64 + R() * 0.16, LAND.lone); if (T.trees.length > n0) k++; } }
  // leaf litter and shade under the canopy edges (forest)
  if (STYLE === 'lush') for (const t of T.trees) for (let k = 0; k < 40; k++) { const a = R() * 6.28, r = R() * 18, x = (t.x + Math.cos(a) * r) | 0, y = (t.y - 4 + Math.sin(a) * r * 0.6) | 0;
    if (clampP(x, y)) { const p = y * W + x; gv[p] = Math.max(-100, gv[p] - 14); if (R() < 0.25) gi[p] = LEAF; } }
  const PROPS = LAND.props || {
    lush: [['bush', 11], ['mossrock', 6], ['log', 2], ['shrooms', 7], ['fern', 9]],
    snow: [['snowrock', 8], ['snowshrub', 9], ['icerock', 4]],
    ash: [['stump', 6], ['lavarock', 9], ['ember', 6]],
    cobble: [['stalagmite', 7], ['crystals', 6], ['mossrock', 4], ['rock', 5]],
    ice: [['icecrystal', 10], ['crystals', 3], ['snowrock', 4]],
    magma: [['lavarock', 11], ['stalagmite', 5], ['stump', 3]],
    hell: [['skull', 6], ['ribs', 4], ['spikes', 7], ['lavarock', 5]],
    styx: [['skull', 7], ['ribs', 5], ['spikes', 5], ['stump', 4]],
    throne: [['spikes', 9], ['skull', 6], ['ribs', 4], ['lavarock', 6]],
  }[STYLE];
  const BURNABLE = Object.assign({ bush: 1, fern: 1, log: 1, shrooms: 1, snowshrub: 1 }, LAND.burns);
  const UNDER = LAND.under || { lush: ['bush', 'fern', 'bush', 'shrooms'], snow: ['snowshrub', 'snowrock'], ash: ['lavarock', 'stump'], cobble: ['stalagmite', 'crystals', 'rock'], ice: ['icecrystal', 'snowrock'],
    magma: ['lavarock', 'stalagmite'], hell: ['spikes', 'skull', 'lavarock'], styx: ['spikes', 'skull', 'ribs'], throne: ['spikes', 'skull'] }[STYLE];
  for (let x = 62; x < (FORT ? 560 + DX : W - 4); x += 14 + R() * 16) for (const y of [TH + 4 + R() * 12, H - 46 - R() * 14]) {
    if (R() < 0.45 || wet(x, y)) continue; const kind = UNDER[(R() * UNDER.length) | 0];
    T.decor.push({ x: x + R() * 6, y, kind, seed: 1 + ((R() * 6) | 0), burnable: !!BURNABLE[kind], burnt: false, img: null }); }
  for (const [kind, n] of PROPS) for (let k = 0; k < n; k++) {
    for (let tries = 0; tries < 8; tries++) {
      const edgeBand = R() < 0.55, x = 66 + R() * ((FORT ? 562 + DX : W - 8) - 66), y = edgeBand ? (R() < 0.5 ? 60 + R() * 16 : 200 + DY + R() * 18) : 76 + R() * (120 + DY);
      if (wet(x, y)) continue;
      T.decor.push({ x, y, kind, seed: 1 + ((R() * 6) | 0), burnable: !!BURNABLE[kind], burnt: false, img: null }); break;
    }
  }
  // heavy things a giant can tear up and hurl (js/props.js): boulders, logs and great spires of rock. They keep to the edge
  // bands (and the odd one out in no man's land), clear of our camp and of each other, so the field still reads at a glance
  const HEAVY = LAND.heavy || { lush: [['boulder', 3], ['log', 2]], snow: [['boulder', 3], ['log', 2]], ash: [['boulder', 3], ['log', 2]], cobble: [['boulder', 3], ['spire', 3]],
    ice: [['boulder', 2], ['spire', 2]], magma: [['boulder', 3], ['spire', 2]], hell: [['boulder', 3], ['spire', 1]], styx: [['boulder', 2], ['log', 1]], throne: [['boulder', 3], ['spire', 1]] }[STYLE] || [];
  for (const [kind, n] of HEAVY) for (let k = 0; k < n; k++) for (let tries = 0; tries < 12; tries++) {
    const mid = R() < 0.15, x = mid ? 300 + R() * Math.max(40, (FORT ? 540 + DX : W - 100) - 300) : 90 + R() * ((FORT ? 556 + DX : W - 24) - 90);
    const y = mid ? 100 + R() * (80 + DY) : R() < 0.5 ? 62 + R() * 14 : 202 + DY + R() * 16;
    if (wet(x, y) || T.decor.some((o) => (o.kind === 'boulder' || o.kind === 'spire' || o.kind === 'log') && Math.abs(o.x - x) < 30 && Math.abs(o.y - y) < 12)) continue;
    T.decor.push({ x, y, kind, seed: 1 + ((R() * 6) | 0), burnable: kind === 'log', burnt: false, img: null }); break;
  }

  })();

  // ---------- painting ----------
  const img = g.createImageData(W, H), D = img.data; let dirty = true;
  // composes one cell's 16 pixels from the baked layers (scalar math, no allocations: this runs a lot)
  const PRINT = LAND.print || [[122, 142, 178], [246, 250, 255], [138, 160, 196]], SC0 = SNOWY ? PRINT[2][0] : 0, SC1 = SNOWY ? PRINT[2][1] : 0, SC2 = SNOWY ? PRINT[2][2] : 0, SHR = shoreCol[0], SHG = shoreCol[1], SHB = shoreCol[2];
  // slime left on the ground (T.slime), laid over whatever is there: 1 the film, 2 its raised edge, 3 where it catches the light. Made with the first who leaves any
  let sl = null; const SLM = [null, [104, 34, 66, 0.36], [222, 158, 176, 0.46], [255, 232, 236, 0.74], [196, 122, 144, 0.4]]; // (4: a paler streak in the film)
  let onPaint = null; // (the tape of the fight wants to know what was there before: js/replay.js)
  function paintCell(i) { if (onPaint !== null) onPaint(i);
    const cx = (i % CW) * CS, cy = ((i / CW) | 0) * CS, t = type[i], f = fuel[i], nat = natural[i], bl = blood[i]; dirty = true;
    for (let k = 0; k < 16; k++) {
      const px = cx + (k & 3), py = cy + (k >> 2), p = py * W + px, n = wn[p];
      let r, gg, b, c;
      if (t === WATER && wm[p]) { c = wp[wi[p]]; r = c[0]; gg = c[1]; b = c[2]; }
      else if (t === CRATER) { const m = n < 0.5 ? 0.5 : 0.66; r = dcol[0] * m; gg = dcol[1] * (m - 0.04); b = dcol[2] * (m - 0.06); if (n > 0.96) { r = bcol[0] * 0.8; gg = bcol[1] * 0.8; b = bcol[2] * 0.8; } }
      else if (t === BURNT) {
        if (n < 0.05) { r = 216; gg = 86; b = 28; }
        else { const m = n < 0.3 ? 0.7 : 1; r = bcol[0] * m; gg = bcol[1] * m; b = bcol[2] * m; if (n > 0.93) { r = r * 1.5 + 20; gg = gg * 1.5 + 18; b = b * 1.5 + 16; } }
        if (pm[p] || pd[p]) { r *= 0.75; gg *= 0.75; b *= 0.75; }
      } else {
        const bed = BED && nat === 1 && t === DIRT; let dirt = !bed && ((t === DIRT && (!nat || soil[p])) || (t === GRASS && soil[p] === 1));
        if (!dirt && !bed && f < 0.5 && n < (0.5 - f) * 2.4) dirt = true; // erosion as grass is worn away
        if (dirt) {
          c = dp[di[p]]; r = c[0]; gg = c[1]; b = c[2];
          const m = pd[p] === 1 ? 0.72 : pd[p] === 2 ? 0.86 : pm[p] ? 1 - 0.0011 * pm[p] : 1; r *= m; gg *= m; b *= m;
        } else {
          let id = gi[p];
          if (((id >= TUFT_D && id <= CLOVER_L) || (id >= INK0 && id < PLANT1)) && (f < 0.62 || pm[p] || pd[p] || t !== GRASS)) id = TROD != null ? TROD : id === TUFT_D || id === TUFT_L ? DARK : BASE; // flattened
          c = gp[id];
          if (id === GLOW || id === HOT || id === SPARK) { r = c[0]; gg = c[1]; b = c[2]; }
          else { const v = (1 + gv[p] / 255) * (bed ? 0.84 : 1); r = c[0] * v; gg = c[1] * v; b = c[2] * v; }
          if (pd[p] === 1) { if (SNOWY) { c = PRINT[0]; r = c[0]; gg = c[1]; b = c[2]; } else if (STYLE === 'lush') { r = dcol[0] * 0.8; gg = dcol[1] * 0.78; b = dcol[2] * 0.74; } else { r *= 0.6; gg *= 0.6; b *= 0.6; } }
          else if (pd[p] === 2) { if (SNOWY) { c = PRINT[1]; r = c[0]; gg = c[1]; b = c[2]; } else { r *= 0.72; gg *= 0.72; b *= 0.66; } }
          else if (pm[p]) {
            const m = pm[p] / 255;
            if (SNOWY) { const q = 0.62 * m; r += (SC0 - r) * q; gg += (SC1 - gg) * q; b += (SC2 - b) * q; }
            else if (STYLE === 'lush') { r -= r * 0.55 * m; gg -= gg * 0.42 * m; b -= b * 0.7 * m; }
            else { const q = 1 - 0.36 * m; r *= q; gg *= q; b *= q; }
          }
        }
        if (shore[p]) { const q = shore[p] === 2 ? 0.62 : 0.3; r += (SHR - r) * q; gg += (SHG - gg) * q; b += (SHB - b) * q; }
      }
      const q = pc[p]; if (q && !(t === WATER && wm[p])) { // a crater mark painted over whatever the cell is
        if (q === 2) { const m = n < 0.5 ? 0.5 : 0.66; r = dcol[0] * m; gg = dcol[1] * (m - 0.04); b = dcol[2] * (m - 0.06); if (n > 0.96) { r = bcol[0] * 0.8; gg = bcol[1] * 0.8; b = bcol[2] * 0.8; } }
        else if (q === 3) { r = dcol[0] * 0.84; gg = dcol[1] * 0.8; b = dcol[2] * 0.76; }
        else { const m = n < 0.3 ? 0.7 : 1; r = bcol[0] * m; gg = bcol[1] * m; b = bcol[2] * m; } }
      if (bl > 0 && n < bl) { const k = bk[i];
        if (!k) { const dk = SNOWY ? 1.15 : 1; r = (110 + n * 50) * dk; gg = 10; b = 14; }
        else { const sc = SPAL[k], mx = sc[3], v = 0.8 + n * 0.45; r = r * (1 - mx) + sc[0] * v * mx; gg = gg * (1 - mx) + sc[1] * v * mx; b = b * (1 - mx) + sc[2] * v * mx; } } // a pool of its own colour, or a dusting (mix < 1)
      if (sl !== null && sl[p] && !wm[p]) { c = SLM[sl[p]]; const k = c[3], d = SNOWY ? 0.9 : 1; r += (c[0] * d - r) * k; gg += (c[1] * d - gg) * k; b += (c[2] * d - b) * k; }
      const o = p * 4; D[o] = r; D[o + 1] = gg; D[o + 2] = b; D[o + 3] = 255;
    }
  }
  if (HIT) D.set(HIT.img);
  else {
    for (let i = 0; i < N; i++) paintCell(i);
    CACHE.set(KEY, { wn, gi, gv, di, soil, wm, wi, shore, glowPts, waterPts, wf, img: D.slice(), type: type.slice(), fuel: fuel.slice(), natural: natural.slice(), trees: T.trees.map(clone), decor: T.decor.map(clone) });
    while (CACHE.size > (G.Mem.k < 0.5 ? 1 : 4)) CACHE.delete(CACHE.keys().next().value);
  }

  // what lies there, for the eye only (js/dragmarks.js: what something heavy does to the ground it is dragged over): the place in the land's list of colours that shows, + 1000 worn down to the earth, 2000 burnt, 3000 a crater, 5000 earth from the start; 4000 a pool
  T.inkAt = (x, y) => { x |= 0; y |= 0; if (!clampP(x, y)) return 3000; const p = y * W + x, i = ((y >> 2) * CW) + (x >> 2), t = type[i], f = fuel[i]; if (t === WATER && wm[p]) return 4000 + wi[p]; if (t === CRATER || pc[p] === 2) return 3000 + gi[p]; if (t === BURNT || pc[p]) return 2000 + gi[p]; if (soil[p] === 1 && (t === DIRT || t === GRASS)) return 5000 + gi[p]; return (t === DIRT && !natural[i]) || (f < 0.5 && wn[p] < (0.5 - f) * 2.4) ? 1000 + gi[p] : gi[p]; };
  T.ink0 = PLANT1; T.pool = ECTO ? 'ecto' : WTYPE;
  T.tapeOf = () => ({ D32: new Uint32Array(D.buffer, D.byteOffset, NP), CW, CS, W, N, burning, fire, touch() { dirty = true; }, hook(fn) { onPaint = fn; } });
  const idx = (x, y) => { const cx = (x / CS) | 0, cy = (y / CS) | 0; return cx < 0 || cy < 0 || cx >= CW || cy >= CH ? -1 : cy * CW + cx; };
  const each = (x, y, r, fn) => { const r2 = r * r; for (let yy = y - r; yy <= y + r; yy += CS) for (let xx = x - r; xx <= x + r; xx += CS) { const dx = xx - x, dy = yy - y; if (dx * dx + dy * dy <= r2) { const i = idx(xx, yy); if (i >= 0) fn(i, Math.sqrt(dx * dx + dy * dy) / Math.max(1, r)); } } };

  // ---------- interactions ----------
  T.trample = (x, y, r, amt, unseen) => each(x, y, r, (i) => { if (type[i] === GRASS) { fuel[i] -= amt; if (fuel[i] <= 0.05) { type[i] = DIRT; fuel[i] = 0; } if (!unseen) paintCell(i); } }); // (unseen: reckoned only, js/fx.js quiet)
  // a stain: col undefined / 'red' = blood; [r,g,b,mix] = a body's own (ichor, sap, oil, meltwater, grit, bone dust, ash)
  T.bleed = (x, y, amt, col) => { const i = idx(x, y); if (i < 0) return; let k = 0;
    if (col && col !== 'red') { const key = col.join(','); k = SKEY.get(key); if (k == null) { k = SPAL.length < 250 ? SPAL.length : 1; if (k === SPAL.length) { SPAL.push(col); SKEY.set(key, k); } } }
    bk[i] = k; blood[i] = Math.min(0.9, blood[i] + amt); paintCell(i); };
  T.ignite = (x, y, r, chance = 1) => each(x, y, r, (i) => { if (type[i] === GRASS && fuel[i] > 0.1 && R() < chance * Math.max(0.15, B.flam)) { if (!fire[i]) burning.add(i); fire[i] = 2.5 + R() * 2.5; } });
  // Craters (blasts, boulders, slams, a wurm's burrow and the hole it leaves) are stamped per pixel as a round pit on
  // the ground plane (the same squash as the blast rings), so they read as circles, not 4px blocks. A ring of scorch
  // and a lip of thrown-up soil surround the bowl. Cells are only retyped where the mark covers them completely.
  const CRATER_Y = 0.6, RANK = [0, 1, 3, 2];
  // char: only a black mark, burnt into the ground with a ragged edge (where lightning has struck): no bowl, no soil thrown up, nothing uprooted
  T.crater = (x, y, r, char) => {
    const ry = r * CRATER_Y, x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(W - 1, Math.ceil(x + r)), y0 = Math.max(0, Math.floor(y - ry)), y1 = Math.min(H - 1, Math.ceil(y + ry)), hit = new Set();
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const dx = (px + 0.5 - x) / r, dy = (py + 0.5 - y) / ry, d = Math.sqrt(dx * dx + dy * dy); if (d > (char ? 0.72 + 0.28 * Math.abs(Math.sin(Math.atan2(dy, dx) * 3.5 + x * 1.7) * Math.cos(Math.atan2(dy, dx) * 2 + y)) : 1)) continue;
      const i = idx(px, py); if (i < 0 || type[i] === WATER) continue;
      const p = py * W + px, v = char ? 1 : d < 0.7 ? 2 : d < 0.82 ? 3 : 1; if (RANK[v] > RANK[pc[p]]) pc[p] = v; hit.add(i);
    }
    for (const i of hit) {
      if (fire[i]) { fire[i] = 0; burning.delete(i); }
      const cx = (i % CW) * CS, cy = ((i / CW) | 0) * CS; let all = true, bowl = true;
      for (let k = 0; k < 16 && all; k++) { const q = pc[(cy + (k >> 2)) * W + cx + (k & 3)]; if (!q) all = false; else if (q !== 2) bowl = false; }
      if (all) { type[i] = bowl ? CRATER : BURNT; fuel[i] = 0; } // fully inside: the cell itself is spent ground
      paintCell(i);
    }
    if (char) return; T.decor = T.decor.filter((o) => Math.hypot(o.x - x, o.y - y) > r);
    for (const t of T.trees) if (!t.fallen && Math.hypot(t.x - x, t.y - y) < r + 6) knockTree(t);
  };
  T.scorch = (x, y, r) => each(x, y, r, (i, d) => { if (d < 0.8 && type[i] !== WATER) { type[i] = BURNT; fuel[i] = 0; paintCell(i); } });
  T.fireAt = (x, y) => { const i = idx(x, y); return i >= 0 && fire[i] > 0; };
  T.isWater = (x, y) => { const i = idx(x, y); return i >= 0 && type[i] === WATER && !(LAND.wet && fuel[i]); }; // (what LAND.wet names is only spared by fire: it slows nobody)
  T.lava = WTYPE === 'lava' && wf.pools.length > 0; T.isLava = T.lava ? T.isWater : () => false; // (the molten pools of the fire lands: js/battle.js 'fire')
  function knockTree(t) { t.fallen = true; t.burning = 0; if (T.onSpawn) T.onSpawn('splinters', t.x, t.y - 10); }
  T.knockTreesNear = (x, y, r) => { for (const t of T.trees) if (!t.fallen && Math.hypot(t.x - x, t.y - y) < r) knockTree(t); };
  T.burningCount = () => burning.size;
  T.dirtCol = () => dcol.slice(0, 3); // the biome's bare-earth colour (burrows, tunnel ridges)
  T.groundRGB = (x, y) => { const xi = Math.max(0, Math.min(W - 1, Math.round(x))), yi = Math.max(0, Math.min(H - 1, Math.round(y))), i = (yi * W + xi) * 4; return [D[i], D[i + 1], D[i + 2]]; }; // the ground's own colour at a point (the wurm's tunnel ridge)
  T.snowy = SNOWY;

  // Footprints. ang = facing (radians), size = foot length px, kind = boot | bare | claw | paw.
  // Light feet flatten the grass in the foot's shape; the feet of heavy ones (an ogre's size and up, prints of 6 px or more) stamp a dirt imprint with a crushed rim.
  // (asked for every pixel of every print, thousands of times a second: nothing is made anew in here. A quarter of all the garbage of a fight came out of these lines)
  const hyp = (a, b) => Math.sqrt(a * a + b * b), FT = [[-0.16, -0.05, 0.05, 0.15], [-0.13, 0, 0.13], [[0.37, -0.12], [0.37, 0.12], [0.2, -0.31], [0.2, 0.31]], [[-0.3, 0.3], [0, 0.4], [0.3, 0.3]], [-0.3, 0, 0.3], [-0.14, 0, 0.14], [-0.26, 0, 0.26], [-0.27, -0.09, 0.09, 0.27], [[0.5, -0.2], [0.46, 0.14], [0.2, 0.32], [-0.5, 0.1], [-0.3, -0.26]]];
  const seg = (u, v, u1, v1, u2, v2) => { const du = u2 - u1, dv = v2 - v1, t = Math.max(0, Math.min(1, ((u - u1) * du + (v - v1) * dv) / (du * du + dv * dv))); return hyp(u - u1 - du * t, v - v1 - dv * t); };
  const ell = (u, v, cu, cv, ru, rv) => ((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2 <= 1;
  function inFoot(u, v, kind, s) {
    const tr = Math.max(0.07, 0.55 / s); // keep toes/claws at least ~1px wide
    switch (kind) {
      case 'bare': if (ell(u, v, 0.1, 0, 0.3, 0.2) || ell(u, v, -0.33, 0, 0.17, 0.15)) return true;
        for (const tv of FT[0]) if (hyp(u - (0.46 - Math.abs(tv) * 0.4), v - tv) <= tr * 1.15) return true; return false;
      case 'claw': if (ell(u, v, -0.12, 0, 0.22, 0.2)) return true;
        for (const tv of FT[1]) if (seg(u, v, 0.06, tv * 0.6, 0.52, tv * 2) <= tr * 0.8) return true;
        return seg(u, v, -0.3, 0, -0.5, 0) <= tr * 0.7;
      case 'paw': if (ell(u, v, -0.17, 0, 0.32, 0.28)) return true; // (as long as the paw that made it, like every other print)
        for (const [tu, tv] of FT[2]) if (hyp(u - tu, v - tv) <= Math.max(0.12, tr)) return true; return false;
      // cloven: two halves side by side; hoof: a horse's round shoe; talon: a dragon's broad pad, spread toes, a claw's point ahead of each and one behind;
      // bird: thin toes from one joint; bone: a skeleton's; pad: an elephant's drum of a foot; fist: knuckles; slab: a golem's or a machine's; web, root, heel, peg, point
      case 'cloven': return (ell(u, v, -0.04, 0.15, 0.46, 0.13) || ell(u, v, -0.04, -0.15, 0.46, 0.13)) && Math.abs(v) > Math.min(0.05, 0.2 / s);
      case 'hoof': return ell(u, v, 0, 0, 0.5, 0.42) && !(ell(u, v, -0.2, 0, 0.42, 0.2) && s > 5);
      case 'talon': if (ell(u, v, -0.1, 0, 0.2, 0.19)) return true; for (const [tv, l] of FT[3]) { if (seg(u, v, 0, tv * 0.4, l * 0.72, tv) <= Math.max(tr * 0.8, 0.075)) return true; if (seg(u, v, l * 0.98, tv * 1.16, l * 1.22, tv * 1.3) <= tr * 0.6) return true; } return seg(u, v, -0.36, 0, -0.5, 0) <= tr * 0.7;
      case 'bird': for (const tv of FT[4]) if (seg(u, v, -0.12, 0, 0.5 - Math.abs(tv) * 0.4, tv) <= tr * 0.7) return true; return seg(u, v, -0.12, 0, -0.5, 0) <= tr * 0.6;
      case 'bone': for (const tv of FT[5]) if (seg(u, v, -0.05, tv * 0.4, 0.48, tv * 1.3) <= tr * 0.55) return true; return ell(u, v, -0.36, 0, 0.13, 0.13);
      case 'pad': if (ell(u, v, -0.04, 0, 0.45, 0.44)) return true; for (const tv of FT[6]) if (hyp(u - 0.46 + Math.abs(tv) * 0.4, v - tv) <= 0.1) return true; return false;
      case 'fist': if (ell(u, v, -0.1, 0, 0.3, 0.34)) return true; for (const tv of FT[7]) if (hyp(u - 0.3, v - tv) <= Math.max(0.1, tr * 0.8)) return true; return false;
      // mech: the goblins' walking machine, the very outline of its foot (js/eight/constructs.js: a plate 19 long and 14 wide, three claws standing 4.6 out of its front)
      case 'mech': { const a = Math.abs(v); if (u >= -0.5 && u <= 0.305 && a <= 0.297) return true; const w = Math.min(a, Math.abs(a - 0.186)); return u > 0.3 && u <= 0.5 && w <= Math.max(0.045, 0.08 * (1 - (u - 0.3) / 0.24)); }
      case 'slab': return Math.abs(u) <= 0.5 && Math.abs(v) <= 0.27 && !(Math.abs(u) > 0.42 && Math.abs(v) > 0.2);
      case 'web': return u > -0.4 && u < 0.5 - Math.abs(v) * 0.5 && Math.abs(v) <= 0.1 + (u + 0.4) * 0.36;
      case 'root': if (ell(u, v, -0.05, 0, 0.18, 0.16)) return true; for (const [a, b] of FT[8]) if (seg(u, v, 0, 0, a, b) <= tr * 0.8) return true; return false;
      case 'heel': return ell(u, v, 0.16, 0, 0.32, 0.15) || hyp(u + 0.44, v) <= Math.max(0.05, tr * 0.6);
      case 'peg': return hyp(u, v) <= 0.5;
      case 'point': return hyp(u, v) <= 0.34;
      case 'smear': return ell(u, v, 0, 0, 0.5, 0.3);
      case 'box': return Math.abs(u) <= 0.5 && Math.abs(v) <= 0.22 && !(Math.abs(u) > 0.42 && Math.abs(v) > 0.15); // a chest's base board (a hopping mimic), corners worn round
      default: return ell(u, v, 0.12, 0, 0.36, 0.2) || ell(u, v, -0.36, 0, 0.14, 0.17); // boot: sole + heel
    }
  }
  G.footShape = inFoot; // (js/sea.js stamps the same shapes on a deck)
  // flat: how much of its length a foot pointing up or down the field shows (the ground is seen from a little above); then ang is the way it points on the ground itself
  // drawn: only the picture of it (js/gait.js: what a heavy foot does to the grass is T.tread's)
  T.footstep = (x, y, ang, size, kind = 'boot', flat = 1, drawn = false, weighs = true) => { // (weighs: whoever made it is heavy enough to press through to the earth: G.heavyTread, js/gait.js)
    if (!clampP(x | 0, y | 0) || wm[(y | 0) * W + (x | 0)]) return;
    const s = Math.max(1.6, size), heavy = weighs && s >= 6, ca = Math.cos(ang), sa = Math.sin(ang), rr = Math.ceil(s * 0.7) + 2, rim = kind === 'mech' ? 1 + 2 / s : 1.2, cells = new Set();
    for (let py = (y - rr) | 0; py <= y + rr; py++) for (let px = (x - rr) | 0; px <= x + rr; px++) {
      if (!clampP(px, py)) continue; const p = py * W + px; if (wm[p]) continue;
      const dx = px + 0.5 - x, dy0 = py + 0.5 - y, dy = dy0 / flat, u = (dx * ca + dy * sa) / s, v = (-dx * sa + dy * ca) / s;
      let m = u > 1.2 || u < -1.2 || v > 1 || v < -1 ? 0 /* (no foot reaches out there) */ : inFoot(u, v, kind, s) ? 1 : heavy && inFoot(u / rim, v / rim, kind, s) ? 2 : 0;
      if (!m && Math.abs(dx) < 0.6 && Math.abs(dy0) < 0.6) m = 1; // never vanish entirely
      if (!m) continue;
      if (heavy) pd[p] = pd[p] === 1 ? 1 : m; else pm[p] = Math.min(255, pm[p] + (s < 3 ? 190 : 210));
      const i = idx(px, py); if (i >= 0) cells.add(i);
    }
    for (const i of cells) { if (heavy && !drawn && type[i] === GRASS) { fuel[i] = Math.max(0.3, fuel[i] - 0.25); } paintCell(i); }
  };
  // THE TRAIL OF SOMETHING THAT CRAWLS ON ITS OWN SLIME (user, 31 Dec: "Ensure lemurs trail looks kinda snail-like and fits their size"; it was a thin row of dark dashes): one glossy band, unbroken, a little narrower than the puddle it is, with a raised edge and
  // streaks of light along it. x, y: where it is, dx, dy: what it has moved since the last piece, w: half as wide as the band; run: how far it has come (its edge wavers, the light on it breaks). Laid out on the ground, so that a trail up or down the field is as
  // wide as it should be. A piece ends under whoever makes it, so none is seen to appear. Only looks: nothing in a fight goes by it, and it asks for no dice
  // the light on it: here and there a short streak, one pixel high, never two alike, and now and then a single bright point; under them long paler streaks where the film is thick
  const glint = (s, t, h, hs) => { const k = Math.floor(s / 11), a = s - k * 11, r = hs(k), c = (hs(k + 37) - 0.62) * 1.1; if (r < 0.6 && a < 1.5 + r * 7 && Math.abs(t - c) < 0.55 / h) return 3; const j = Math.floor(s / 17), e = (hs(j + 91) - 0.5) * 1.2; return hs(j + 13) < 0.7 && s - j * 17 < 12 && Math.abs(t - e) < 0.55 / h ? 4 : 1; };
  T.slime = (x, y, dx, dy, w, run, first) => { const FL = 0.42, gy = dy / FL, len = Math.hypot(dx, gy) || 1, ca = dx / len, sa = gy / len, W2 = w * 1.2, cells = new Set(), hs = (k) => { const v = Math.sin(k * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); }; if (!sl) sl = new Uint8Array(NP);
    const back = len + 1.5, rx = Math.ceil(back + W2) + 1, ry = Math.ceil((back + W2) * FL) + 1; for (let py = Math.floor(y - ry); py <= y + ry; py++) for (let px = Math.floor(x - rx); px <= x + rx; px++) { if (!clampP(px, py)) continue; const p = py * W + px; if (wm[p]) continue;
      const a = px + 0.5 - x, b = (py + 0.5 - y) / FL, u = a * ca + b * sa, v = -a * sa + b * ca; if (u > 1 || (u < -back && !first)) continue; const s = run + u, wv = w * (1 + 0.07 * Math.sin(s * 0.19 + w) + 0.05 * Math.sin(s * 0.47)), e = (u < -len ? Math.hypot(u + len, v) : Math.abs(v)) / wv; if (e > 1) continue;
      const thin = FL * Math.abs(ca) + Math.abs(sa), rim = e > 1 - 1.15 / (wv * thin) /* (one pixel wide, whichever way it goes) */, o = sl[p], t = v / wv, q = rim ? 2 : glint(s, t, wv * thin, hs); if (o && !(o === 2 && !rim)) continue; sl[p] = q; const i = idx(px, py); if (i >= 0) cells.add(i); }
    for (const i of cells) paintCell(i); };
  // the grass under a heavy foot, worn down (it burns the worse for it): the cells such a print covers
  T.tread = (x, y, ang, size, kind = 'boot', flat = 1) => {
    if (!clampP(x | 0, y | 0) || wm[(y | 0) * W + (x | 0)] || size < 6) return; const s = size, ca = Math.cos(ang), sa = Math.sin(ang), rr = Math.ceil(s * 0.7) + 2, rim = kind === 'mech' ? 1 + 2 / s : 1.2, cells = new Set();
    for (let py = (y - rr) | 0; py <= y + rr; py++) for (let px = (x - rr) | 0; px <= x + rr; px++) { if (!clampP(px, py) || wm[py * W + px]) continue; const dx = px + 0.5 - x, dy0 = py + 0.5 - y, dy = dy0 / flat, u = (dx * ca + dy * sa) / s, v = (-dx * sa + dy * ca) / s;
      if ((u < 1.2 && u > -1.2 && v < 1 && v > -1 && (inFoot(u, v, kind, s) || inFoot(u / rim, v / rim, kind, s))) || (Math.abs(dx) < 0.6 && Math.abs(dy0) < 0.6)) { const i = idx(px, py); if (i >= 0) cells.add(i); } }
    for (const i of cells) if (type[i] === GRASS) { fuel[i] = Math.max(0.3, fuel[i] - 0.25); paintCell(i); }
  };

  let acc = 0;
  T.update = (dt) => {
    acc += dt;
    while (acc > 0.1) {
      acc -= 0.1;
      for (const i of [...burning]) {
        fire[i] -= 0.1;
        const x = i % CW, y = (i / CW) | 0;
        if (R() < 0.09 * B.flam * 2) {
          const n = [[1, 0], [-1, 0], [0, 1], [0, -1]][(R() * 4) | 0], j = (y + n[1]) * CW + x + n[0];
          if (x + n[0] >= 0 && x + n[0] < CW && y + n[1] >= 0 && y + n[1] < CH && type[j] === GRASS && !fire[j] && fuel[j] > 0.2) { fire[j] = 2 + R() * 3; burning.add(j); }
        }
        if (fire[i] <= 0) { fire[i] = 0; burning.delete(i); type[i] = BURNT; fuel[i] = 0; paintCell(i); if (T.onSpawn && R() < 0.3) T.onSpawn('smoke', x * CS + 2, y * CS); }
      }
      for (const t of T.trees) {
        if (t.fallen || t.burnt || NOBURN[t.sp]) continue;
        if (!t.burning) { for (let k = 0; k < 3; k++) if (T.fireAt(t.x - 6 + k * 6, t.y - 2)) t.burning = 0.01; }
        if (t.burning) { t.burning += 0.1; if (R() < 0.3) T.ignite(t.x, t.y, 10, 0.5); if (t.burning > 6) { t.burnt = true; t.burning = 0; t.img = null; } }
      }
      if (burning.size) for (const o of T.decor) if (o.burnable && !o.burnt && T.fireAt(o.x, o.y - 1)) { o.burnt = true; o.img = null; if (T.onSpawn) T.onSpawn('smoke', o.x, o.y - 4); }
    }
  };

  // ---------- prop sprites (shaded + outlined like the units) ----------
  function prop(kind, sd, burnt) {
    const Rr = A.rng(sd), mk = (w, h) => A.canvas(w, h), fin = (c, o) => A.finish(c, Object.assign({ seed: sd }, o)); if (LAND.prop && LAND.prop[kind]) return LAND.prop[kind]({ A, mk, fin, Rr, sd, burnt, STYLE });
    switch (kind) {
      case 'bush': { const [c, gg] = mk(18, 13), P = A.pen(gg);
        if (burnt) { for (let k = 0; k < 6; k++) P.l(9, 12, 3 + Rr() * 12, 3 + Rr() * 5, 1, '#1e1612'); return fin(c, { noise: 0.05 }); }
        const greens = ['#2f6a26', '#3c7e2e', '#4c9236'];
        for (let k = 0; k < 7; k++) P.e(4 + Rr() * 10, 5 + Rr() * 5, 3 + Rr() * 2.5, 3 + Rr() * 1.5, greens[k % 3]);
        for (let k = 0; k < 4; k++) P.e(5 + Rr() * 8, 3 + Rr() * 3, 1.6, 1.2, '#66ad48');
        if (Rr() < 0.5) for (let k = 0; k < 4; k++) P.px(4 + Rr() * 10, 4 + Rr() * 6, '#d8342a');
        return fin(c, { noise: 0.16 }); }
      case 'fern': { const [c, gg] = mk(14, 10), P = A.pen(gg), col = burnt ? '#241a14' : '#3f8a30';
        for (let k = 0; k < 5; k++) { const a = -2.6 + k * 0.55; P.l(7, 9, 7 + Math.cos(a) * 6, 9 + Math.sin(a) * 7, 1.2, col); }
        return fin(c, { noise: 0.08 }); }
      case 'shrooms': { // a little cluster of toadstools, each one pixel-exact and mirror-symmetric about its stem
        // (drawn straight into whole pixels and outlined by hand: the shared finish pass lights the top-left edges and
        // darkens the bottom-right ones, which made every cap lopsided; overlapping caps also melted into one blob)
        const [c, gg] = mk(22, 13), px = (x, y, w, h, col) => { gg.fillStyle = col; gg.fillRect(x, y, w, h); };
        const INK = '#140c10', RED = burnt ? '#1e1612' : '#d8342a', LIT = burnt ? '#2a2018' : '#f25a48', UND = burnt ? '#120c0a' : '#9a1e18', SPOT = burnt ? '#2e241c' : '#fff6ea', STEM = burnt ? '#2a2018' : '#efe6d2', STEMD = burnt ? '#1a140f' : '#cfc4ae';
        const n = 2 + (Rr() < 0.75 ? 1 : 0), slots = n === 3 ? [5, 11, 17] : [7, 14], big = (Rr() * n) | 0, sh = [];
        for (let k = 0; k < n; k++) sh.push({ cx: slots[k] + (k === 0 ? 0 : k === n - 1 ? 0 : (Rr() < 0.5 ? -1 : 0)), w: k === big ? 6 : Rr() < 0.5 ? 6 : 4, h: k === big ? 5 + ((Rr() * 2) | 0) : 2 + ((Rr() * 3) | 0) });
        sh.sort((p, q) => q.h - p.h); // tallest first, so the shorter ones stand in front of it
        for (const m of sh) { const { cx, w, h } = m, hw = w / 2, base = 12, capY = base - h - (w === 6 ? 3 : 2); // cap rows above the stem
          const rows = w === 6 ? [4, 6, 6] : [2, 4]; // widths, top to bottom (the last row is the darker underside)
          // its own outline first: the cap and stem grown by a pixel, so an overlapping neighbour stays a separate toadstool
          rows.forEach((rw, i) => px(cx - rw / 2 - 1, capY + i - (i === 0 ? 1 : 0), rw + 2, i === 0 ? 2 : 1, INK));
          px(cx - hw - 1, capY + rows.length - 1, w + 2, 2, INK); px(cx - 2, capY + rows.length, 4, h + 1, INK);
          px(cx - 1, capY + rows.length, 2, h, STEM); px(cx - 1, capY + rows.length, 2, 1, STEMD); // stem, shadowed under the cap
          rows.forEach((rw, i) => px(cx - rw / 2, capY + i, rw, 1, i === rows.length - 1 ? UND : RED));
          px(cx - rows[0] / 2, capY, rows[0], 1, LIT); // light along the top of the dome
          if (w === 6) { px(cx - 2, capY + 1, 1, 1, SPOT); px(cx + 1, capY + 1, 1, 1, SPOT); px(cx - 1, capY, 2, 1, burnt ? LIT : '#ff8a78'); } // a mirrored pair of spots, bright crown
          else px(cx - 1, capY, 2, 1, burnt ? LIT : '#ff8a78'); }
        return c; }
      case 'log': { const [c, gg] = mk(26, 10), P = A.pen(gg), dark = STYLE === 'ash' || STYLE === 'magma' || STYLE === 'hell' || STYLE === 'throne', bark = burnt ? '#1e1612' : dark ? '#33261e' : STYLE === 'styx' ? '#3a3428' : '#5a3a22';
        P.r(2, 2, 20, 6, bark); P.r(2, 2, 20, 1, A.shade(bark, 0.2)); P.e(22, 5, 2.6, 3.4, burnt ? '#2a1e16' : dark ? '#6a4a34' : '#c8a070'); P.e(22, 5, 1.2, 1.6, burnt ? '#3a2a1e' : dark ? '#3a281c' : '#8a6238');
        for (let k = 0; k < 2; k++) P.l(5 + k * 8 + Rr() * 3, 4, 9 + k * 8 + Rr() * 3, 4.5, 0.7, A.shade(bark, -0.35)); // bark grain
        if (!burnt && SNOWY) P.r(3, 1, 18, 1.6, '#eef4f8');
        else if (!burnt && dark) { P.px(8 + Rr() * 8, 6, '#ff6a1a'); }
        else if (!burnt) for (let k = 0; k < 3; k++) P.e(5 + Rr() * 12, 2.5, 2, 1, '#4a8a30');
        return fin(c, { noise: 0.1 }); }
      case 'boulder': { // a great weathered rock, big enough that only a giant could lift it
        const [c, gg] = mk(26, 19), P = A.pen(gg), dark = STYLE === 'ash' || STYLE === 'magma' || STYLE === 'hell' || STYLE === 'throne';
        const base = dark ? '#3a302c' : STYLE === 'styx' ? '#3e3c48' : SNOWY ? '#767e8a' : STYLE === 'cobble' ? '#6a6a72' : '#7a7a80', w = 10 + Rr() * 1.5, h = 7 + Rr();
        P.e(13, 18 - h - 0.5, w, h, base); P.e(20 + Rr() * 2, 15.5, 3.6, 2.6, A.shade(base, -0.08)); // the main mass and a chunk at its foot
        P.e(10, 18 - h * 1.35, w * 0.55, h * 0.5, A.shade(base, 0.2)); P.e(17, 18 - h * 0.55, w * 0.5, h * 0.38, A.shade(base, -0.2)); // lit crown, shadowed flank
        P.l(9 + Rr() * 3, 18 - h * 1.2, 12 + Rr() * 3, 18 - h * 0.55, 0.8, A.shade(base, -0.45)); P.l(16, 18 - h * 1.1, 18.5, 18 - h * 0.8, 0.7, A.shade(base, -0.4)); // cracks
        if (SNOWY) { P.e(12, 18 - h * 1.62, w * 0.66, 2.2, '#f0f6fa'); P.px(19, 18 - h * 1.25, '#ffffff'); }
        else if (STYLE === 'lush' || STYLE === 'cobble') { P.e(8 + Rr() * 3, 18 - h * 1.55, 3.6, 1.5, '#4a8a30'); P.px(11, 18 - h * 1.7, '#6aaa44'); }
        else if (STYLE === 'magma' || STYLE === 'hell' || STYLE === 'throne') { P.l(7, 18 - h * 0.9, 11, 18 - h * 0.6, 1, '#ff7a1a'); P.l(11, 18 - h * 0.6, 14, 18 - h * 0.75, 1, '#ffb040'); }
        return fin(c, { noise: 0.12 }); }
      case 'spire': { // a great spike of rock (or ice) jutting out of the ground: a cave giant's javelin
        const [c, gg] = mk(16, 28), P = A.pen(gg), ice = STYLE === 'ice' || STYLE === 'snow', col = ice ? '#a8d4ec' : STYLE === 'magma' || STYLE === 'hell' || STYLE === 'throne' ? '#3a2e2c' : '#5e6270', lean = (Rr() - 0.5) * 2;
        P.p([[8 + lean, 1], [14, 27], [2, 27]], col); P.p([[8 + lean, 1], [10.5, 27], [8, 27]], A.shade(col, -0.22)); P.p([[8 + lean, 1], [5, 27], [2, 27]], A.shade(col, 0.16));
        for (let k = 0; k < 4; k++) P.r(4 + k * 0.6, 9 + k * 4.5, 6 - k * 0.4, 1, A.shade(col, ice ? 0.3 : 0.12)); // growth bands
        P.p([[3, 27], [1, 22], [5, 27]], A.shade(col, -0.1)); P.p([[13, 27], [15, 23], [11, 27]], A.shade(col, -0.15)); // stubby side spikes at its root
        if (!ice && STYLE !== 'cobble') P.px(8 + lean * 0.7, 4, '#ff7a1a'); else if (ice) P.l(7 + lean * 0.6, 5, 7, 22, 0.7, '#e8faff');
        return fin(c, { noise: ice ? 0.04 : 0.1 }); }
      case 'mossrock': case 'snowrock': case 'rock': case 'lavarock': { const [c, gg] = mk(16, 11), P = A.pen(gg), base = kind === 'lavarock' ? '#2e2624' : '#7a7a82';
        P.e(8, 6.5, 6.5, 4, base); P.e(6.5, 5, 3.5, 2.2, A.shade(base, 0.18));
        if (kind === 'mossrock') { P.e(6, 3.6, 3.6, 1.6, '#4a8a30'); P.px(9, 3, '#6aaa44'); }
        if (kind === 'snowrock') P.e(7.5, 3.4, 5, 1.8, '#f0f6fa');
        if (kind === 'lavarock') { P.l(5, 6, 9, 8, 1, '#ff7a1a'); P.l(9, 8, 12, 6, 1, '#ffb040'); }
        return fin(c, { noise: 0.12 }); }
      case 'snowshrub': { const [c, gg] = mk(16, 12), P = A.pen(gg);
        for (let k = 0; k < 5; k++) P.e(4 + Rr() * 8, 6 + Rr() * 3, 3, 2.6, burnt ? '#1e1a18' : '#3a5048');
        if (!burnt) for (let k = 0; k < 4; k++) P.e(4 + Rr() * 8, 4 + Rr() * 2, 2.4, 1.1, '#f0f6fa');
        return fin(c, { noise: 0.1 }); }
      case 'icecrystal': case 'crystals': { const [c, gg] = mk(14, 16), P = A.pen(gg), col = kind === 'crystals' ? (STYLE === 'cobble' ? '#8a6ad8' : '#7ab8f0') : '#bfe6f8';
        P.p([[7, 1], [10, 15], [4, 15]], col); P.p([[3, 6], [5, 15], [1, 15]], A.shade(col, -0.2)); P.p([[11, 5], [13, 15], [9, 15]], A.shade(col, 0.15)); P.l(7, 3, 7, 13, 1, A.shade(col, 0.5));
        return fin(c, { noise: 0.04 }); }
      case 'stalagmite': { const [c, gg] = mk(12, 18), P = A.pen(gg), col = STYLE === 'magma' ? '#3a2e2c' : '#5a5e6a';
        P.p([[6, 1], [10, 17], [2, 17]], col); P.p([[6, 1], [8, 17], [6, 17]], A.shade(col, -0.2)); for (let k = 0; k < 3; k++) P.r(4 + k, 6 + k * 3, 3, 1, A.shade(col, 0.15));
        return fin(c, { noise: 0.1 }); }
      case 'stump': { const [c, gg] = mk(12, 10), P = A.pen(gg); P.r(3, 3, 6, 6, '#241c18'); P.e(6, 3, 3, 1.4, '#3a2e26'); P.px(5, 6, '#ff6a1a'); P.px(7, 4, '#ffa030'); return fin(c, { noise: 0.1 }); }
      case 'skull': { const [c, gg] = mk(10, 9), P = A.pen(gg); P.e(5, 4, 4, 3.6, '#e8dcc0'); P.r(3, 6, 4, 2, '#e8dcc0'); P.r(3, 3, 1.6, 1.6, '#1a1010'); P.r(6, 3, 1.6, 1.6, '#1a1010'); return fin(c, { noise: 0.05 }); }
      case 'ribs': { const [c, gg] = mk(16, 9), P = A.pen(gg); P.l(2, 6, 14, 6, 1.2, '#e0d4b8'); for (let k = 0; k < 4; k++) P.l(4 + k * 3, 6, 3 + k * 3, 1.5, 1, '#d8ccb0'); return fin(c, { noise: 0.05 }); }
      case 'spikes': { const [c, gg] = mk(18, 16), P = A.pen(gg), col = STYLE === 'styx' ? '#2a2030' : '#2a1410';
        for (let k = 0; k < 4; k++) { const x = 3 + k * 4, h = 6 + Rr() * 8; P.p([[x - 2.5, 15], [x + 0.5, 15 - h], [x + 2.5, 15]], k % 2 ? col : A.shade(col, 0.15)); }
        P.l(5, 14, 7, 10, 1, STYLE === 'styx' ? '#3ac478' : '#d8401a');
        return fin(c, { noise: 0.1 }); }
      default: return A.decor(kind, sd);
    }
  }


  // ---------- tree species: layered, shaded canopies with holes, bark, roots, knots ----------
  const NOBURN = Object.assign({ crystaltree: 1, icespire: 1, obsidian: 1, bonetree: 1 }, LAND.noburn);
  const TSZ = Object.assign({ oak: [46, 54], birch: [34, 56], fir: [32, 58], maple: [46, 52], willow: [54, 52], snowfir: [34, 58], frostbirch: [38, 54], charred: [40, 54], embertree: [40, 54],
    shroomA: [42, 46], shroomB: [30, 54], shroomC: [44, 40], crystaltree: [36, 50], icespire: [34, 58], frozentree: [46, 52], obsidian: [32, 54], thorn: [46, 54], bonetree: [44, 54], weeper: [54, 52] }, LAND.size);
  const GLOWSP = Object.assign({ shroomB: '120,200,255', embertree: '255,120,40', crystaltree: STYLE === 'ice' ? '160,220,255' : '170,120,255', weeper: '110,255,170', icespire: '170,230,255' }, LAND.glow);
  const LEAVES = [ // dark, mid, light, highlight, hole
    ['#1f4a1a', '#2e6a24', '#3f8a2e', '#6ab84a', '#0e260c'], ['#2a4a14', '#3e6a1e', '#5a8a2a', '#8ac04a', '#142608'], ['#163e24', '#225a32', '#2f7444', '#58a46a', '#0a2214']];
  function treeSpr(sp, sd, size, tint, burnt) {
    const [bw, bh] = TSZ[sp] || [44, 52], k = size, cw = Math.ceil(bw * k) + 2, ch = Math.ceil(bh * k) + 2;
    const [c, gg] = A.canvas(cw, ch), P = A.pen(gg), Rr = A.rng(sd * 131 + sp.length * 17 + tint * 7), cx = bw / 2, yb = bh;
    gg.translate(1, 1); gg.scale(k, k);
    const shd = (col, f) => A.shade(col, f);
    const trunk = (x, y0, w0, w1, h, col, knot = true) => {
      P.p([[x - w0 / 2, y0], [x + w0 / 2, y0], [x + w1 / 2, y0 - h], [x - w1 / 2, y0 - h]], col);
      P.p([[x - w0 / 2, y0], [x - w0 / 2 + 1.4, y0], [x - w1 / 2 + 1, y0 - h], [x - w1 / 2, y0 - h]], shd(col, 0.22));
      P.p([[x + w0 / 2 - 1.6, y0], [x + w0 / 2, y0], [x + w1 / 2, y0 - h], [x + w1 / 2 - 1.1, y0 - h]], shd(col, -0.3));
      for (let i = 0; i < 4; i++) { const yy = y0 - Rr() * h, xx = x + (Rr() - 0.5) * w1; P.l(xx, yy, xx + (Rr() - 0.5), yy - 2 - Rr() * 4, 0.7, shd(col, -0.35)); }
      if (knot && h > 10) { const ky = y0 - h * (0.35 + Rr() * 0.3), kx = x + (Rr() - 0.5) * w1 * 0.4; P.e(kx, ky, 1.6, 2, shd(col, 0.2)); P.e(kx, ky + 0.3, 0.9, 1.3, '#140c08'); }
    };
    const roots = (x, y0, w, col) => { for (const d of [-1, 1]) { P.l(x + d * w * 0.3, y0 - 2, x + d * (w * 0.5 + 3 + Rr() * 2), y0, 1.6, col); P.l(x + d * w * 0.15, y0 - 1, x + d * (w * 0.2 + 1.5), y0 + 0.5, 1.2, shd(col, -0.2)); } };
    const branch = (x, y, len, ang, wd, col) => { const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len; P.l(x, y, x2, y2, wd, col); return [x2, y2]; };
    const canopy = (ccx, ccy, rx, ry, pal, n) => {
      for (let i = 0; i < n; i++) { const a = Rr() * 6.283, r = Math.sqrt(Rr()), s2 = rx * (0.26 + Rr() * 0.2); P.e(ccx + Math.cos(a) * rx * r * 0.78 + 1.2, ccy + Math.sin(a) * ry * r * 0.78 + 1.6, s2, s2 * 0.86, pal[0]); }
      for (let i = 0; i < n; i++) { const a = Rr() * 6.283, r = Math.sqrt(Rr()), s2 = rx * (0.22 + Rr() * 0.18); P.e(ccx + Math.cos(a) * rx * r * 0.72 - 0.6, ccy + Math.sin(a) * ry * r * 0.7 - 0.6, s2, s2 * 0.86, pal[1]); }
      for (let i = 0; i < n * 0.6; i++) { const a = Rr() * 6.283, r = Math.sqrt(Rr()) * 0.6, s2 = rx * (0.16 + Rr() * 0.14); P.e(ccx - rx * 0.22 + Math.cos(a) * rx * r, ccy - ry * 0.26 + Math.sin(a) * ry * r, s2, s2 * 0.8, pal[2]); }
      for (let i = 0; i < n * 0.4; i++) P.e(ccx - rx * 0.35 + Rr() * rx * 0.5, ccy - ry * 0.45 + Rr() * ry * 0.4, 1.3 + Rr(), 1 + Rr() * 0.6, pal[3]);
      for (let i = 0; i < 2 + Rr() * 3; i++) { const a = Rr() * 6.283, r = 0.25 + Rr() * 0.4; P.e(ccx + Math.cos(a) * rx * r, ccy + Math.sin(a) * ry * r, 1.2 + Rr() * 1.6, 1 + Rr() * 1.1, pal[4]); } // holes
      for (let i = 0; i < n * 2; i++) { const a = Rr() * 6.283, r = Math.sqrt(Rr()) * 0.8; P.px(ccx + Math.cos(a) * rx * r, ccy + Math.sin(a) * ry * r, Rr() < 0.5 ? pal[2] : pal[0]); }
    };
    const fir = (pal, snow) => {
      trunk(cx, yb, 5, 3, 12, '#4a3020', false);
      const tiers = 5;
      for (let i = 0; i < tiers; i++) { const t = i / (tiers - 1), yt = yb - 8 - i * (bh - 16) / tiers, w = (bw / 2 - 1) * (1 - t * 0.72), h = (bh - 12) / tiers * 1.7;
        const pts = [[cx, yt - h]]; for (let j = 0; j <= 8; j++) pts.push([cx + w - j * (2 * w / 8), yt + (j % 2 ? -2.2 : 1)]);
        P.p(pts, pal[1]); P.p([[cx, yt - h], [cx - w, yt + 1], [cx - w * 0.2, yt - 1]], pal[2]); P.p([[cx, yt - h], [cx + w, yt + 1], [cx + w * 0.45, yt]], pal[0]);
        for (let q = 0; q < 6; q++) P.px(cx + (Rr() - 0.5) * w * 1.4, yt - Rr() * h * 0.6, pal[3]);
        if (snow) { P.l(cx, yt - h + 1, cx - w * 0.85, yt - 1, 1.6, '#f2f8fc'); P.l(cx, yt - h + 1, cx + w * 0.5, yt - h * 0.45, 1.2, '#dfeaf2'); P.e(cx - w * 0.4, yt - 1, w * 0.35, 1.2, '#f8fcff'); } }
      if (snow) P.e(cx, yb - bh + 9, 2.2, 1.6, '#ffffff');
    };
    const bare = (col, tip, embers) => { // dead / charred tree: twisted trunk, jagged branches
      trunk(cx, yb, 7, 3.5, bh * 0.55, col); roots(cx, yb, 7, col);
      const grow = (x, y, ang, len, wd, d) => { if (d > 3 || len < 3) return; const [x2, y2] = branch(x, y, len, ang, wd, col); if (tip && d >= 2) P.px(x2, y2, tip); grow(x2, y2, ang - 0.4 - Rr() * 0.4, len * 0.68, wd * 0.7, d + 1); if (Rr() < 0.8) grow(x2, y2, ang + 0.35 + Rr() * 0.4, len * 0.62, wd * 0.7, d + 1); };
      grow(cx, yb - bh * 0.5, -Math.PI / 2 + (Rr() - 0.5) * 0.3, bh * 0.22, 3, 0);
      if (embers) { for (let i = 0; i < 9; i++) { const yy = yb - Rr() * bh * 0.55, xx = cx + (Rr() - 0.5) * 4; P.l(xx, yy, xx + (Rr() - 0.5) * 2, yy - 3 - Rr() * 4, 0.8, embers); } for (let i = 0; i < 6; i++) P.px(cx + (Rr() - 0.5) * 6, yb - Rr() * bh * 0.6, '#ffd060'); }
    };
    if (burnt && !NOBURN[sp] && !(LAND.chars && LAND.chars[sp])) { bare('#1c1612', null, '#ff6a1a'); gg.setTransform(1, 0, 0, 1, 0, 0); return A.finish(c, { seed: sd, noise: 0.12, grad: 0.05 }); }
    const L = LEAVES[tint % 3];
    switch (sp) {
      case 'oak': case 'maple': case 'frozentree': {
        const pal = sp === 'maple' ? [['#7a2a10', '#a8441a', '#d0651e', '#f4a040', '#3a1206'], ['#5a1210', '#8a2018', '#b83a26', '#ec7a52', '#2a0806'], ['#7a5210', '#a8801c', '#d4aa30', '#f8e07a', '#3a2806']][tint % 3]
          : sp === 'frozentree' ? ['#4a7898', '#6a9ab8', '#9cc8e2', '#eef8ff', '#2a4a66'] : L;
        const bark = sp === 'frozentree' ? '#5a6a78' : '#6a4628';
        trunk(cx, yb, 8, 4.5, bh * 0.52, bark); roots(cx, yb, 8, bark);
        branch(cx, yb - bh * 0.42, 12, -2.3, 2.2, bark); branch(cx, yb - bh * 0.46, 11, -0.8, 2, bark);
        canopy(cx, bh * 0.38, bw * 0.46, bh * 0.33, pal, 13);
        if (sp === 'frozentree') for (let i = 0; i < 8; i++) { const x = cx - bw * 0.36 + Rr() * bw * 0.72, y = bh * 0.52 + Rr() * 4; P.p([[x - 1, y], [x + 1, y], [x, y + 3 + Rr() * 4]], '#e8f6ff'); }
        if (sp === 'maple' && Rr() < 0.8) for (let i = 0; i < 6; i++) P.px(cx + (Rr() - 0.5) * bw * 0.8, yb - Rr() * 3, pal[2]);
        break; }
      case 'birch': case 'frostbirch': {
        const bark = '#e8e4d8'; trunk(cx, yb, 5, 3, bh * 0.82, bark, false);
        for (let i = 0; i < 9; i++) { const yy = yb - 3 - Rr() * bh * 0.78; P.r(cx - 2 + Rr() * 2, yy, 1.5 + Rr() * 2, 1, '#2a2a2a'); }
        if (sp === 'frostbirch') { bare('#d8d4cc', '#ffffff', null); for (let i = 0; i < 10; i++) P.px(cx + (Rr() - 0.5) * bw * 0.8, yb - bh * 0.4 - Rr() * bh * 0.5, '#bfe8ff'); break; }
        const pal = [['#4a6a1a', '#6a8a24', '#8aac34', '#c4dc6a', '#223a0a'], ['#3e6a22', '#5a8a2e', '#7aaa3e', '#b4d878', '#1a3a10'], ['#566a18', '#7a8e22', '#a0b030', '#e0e070', '#2a3608']][tint % 3];
        branch(cx, yb - bh * 0.55, 8, -2.4, 1.2, '#cfcabe'); branch(cx, yb - bh * 0.62, 8, -0.7, 1.2, '#cfcabe');
        canopy(cx - 5, bh * 0.36, bw * 0.3, bh * 0.16, pal, 7); canopy(cx + 5, bh * 0.28, bw * 0.3, bh * 0.15, pal, 7); canopy(cx, bh * 0.16, bw * 0.26, bh * 0.13, pal, 6);
        break; }
      case 'fir': fir(['#163a26', '#22543a', '#2f6e4a', '#5aa070'], false); break;
      case 'snowfir': fir(['#1a3a3a', '#24504a', '#33665c', '#6a9a8a'], true); break;
      case 'willow': {
        const bark = '#5a4028'; trunk(cx, yb, 9, 6, bh * 0.5, bark); roots(cx, yb, 9, bark);
        const pal = [['#2e5a1e', '#3f7a28', '#5a9a34', '#9ad064', '#163008'], ['#3a5a1a', '#527a24', '#709a30', '#b0d468', '#1e3008'], ['#24502a', '#336e38', '#4a8c4a', '#88c482', '#0e2a12']][tint % 3];
        canopy(cx, bh * 0.3, bw * 0.46, bh * 0.22, pal, 12);
        for (let x = -bw * 0.45; x <= bw * 0.45; x += 1.6) { const top = bh * 0.3 + bh * 0.2 * Math.sqrt(Math.max(0, 1 - (x / (bw * 0.47)) ** 2)) * 0.7, len = 10 + Rr() * 16;
          P.l(cx + x, top, cx + x + (Rr() - 0.5) * 2, top + len, 1, [pal[0], pal[1], pal[2]][(Rr() * 3) | 0]); }
        break; }
      case 'charred': bare('#241a16', '#3a2a22', Rr() < 0.6 ? '#c0461a' : null); break;
      case 'embertree': bare('#1e1414', '#ff8a2a', '#ff6a1a'); break;
      case 'shroomA': case 'shroomC': {
        const caps = [['#b8302a', '#e04a3a', '#fff4e8'], ['#8a5a34', '#b07a48', '#f4e4c8'], ['#c0601a', '#e8862a', '#fff0d0']], purp = [['#6a3aa8', '#9060d0', '#d8c0ff'], ['#2a7a7a', '#3aa0a0', '#c0fff4']];
        // each mushroom is mirror-symmetric about its stem: centred stem (shaded on both edges, lit down the middle),
        // centred gills and cap, the highlight across the crown, and its spots placed in mirrored pairs
        const one = (x, h, r, col) => { P.r(x - r * 0.22, yb - h, r * 0.44, h, '#e8dcc4'); P.r(x - r * 0.06, yb - h, r * 0.12, h, '#fff8e8');
          P.r(x - r * 0.22, yb - h, r * 0.07, h, '#c8b89c'); P.r(x + r * 0.15, yb - h, r * 0.07, h, '#c8b89c');
          P.e(x, yb - h + 1, r * 0.95, r * 0.28, '#e0c8a0'); for (let i = -3; i <= 3; i++) P.l(x, yb - h + 1, x + i * r * 0.28, yb - h + 2, 0.6, '#b8a070');
          P.e(x, yb - h - r * 0.2, r, r * 0.55, col[0]); P.e(x, yb - h - r * 0.4, r * 0.6, r * 0.28, col[1]);
          P.e(x, yb - h - r * 0.62, Math.max(1, r * 0.16), Math.max(0.8, r * 0.12), col[2]); // a spot on the crown
          for (let i = 0; i < 2 + r * 0.15; i++) { const a = 3.14 + 0.25 + Rr() * 1.2, rr = 0.35 + Rr() * 0.45, ox = Math.cos(a) * r * rr, oy = Math.sin(a) * r * 0.45 * rr, sw = 1 + Rr(), shh = 0.8 + Rr() * 0.6;
            for (const sgn of [1, -1]) P.e(x + sgn * ox, yb - h - r * 0.2 + oy, sw, shh, col[2]); } };
        if (sp === 'shroomA') one(cx, bh * 0.55, bw * 0.45, caps[tint % 3]);
        else { const pc = purp[tint % 2]; one(cx - 10, bh * 0.5, bw * 0.26, pc); one(cx + 9, bh * 0.66, bw * 0.3, pc); one(cx, bh * 0.3, bw * 0.2, caps[tint % 3]); }
        break; }
      case 'shroomB': {
        P.l(cx, yb, cx, yb - bh * 0.62, 3, '#c8d8e8'); P.l(cx, yb, cx, yb - bh * 0.62, 1, '#eef6ff'); // a straight stem under the point, lit down the middle
        const cap = [['#2a4ab0', '#4a7ae0', '#bfe8ff'], ['#1a7a8a', '#2aa8b8', '#c8fff8'], ['#4a2a9a', '#7a50d0', '#e0d0ff']][tint % 3];
        P.p([[cx - bw * 0.46, yb - bh * 0.6], [cx + bw * 0.46, yb - bh * 0.6], [cx, 3]], cap[0]); P.p([[cx - bw * 0.2, yb - bh * 0.6], [cx + bw * 0.2, yb - bh * 0.6], [cx, 3]], cap[1]); // the cone, its lit face centred under the tip
        for (let i = 0; i < 4; i++) { const ox = 1 + Rr() * bw * 0.26, oy = yb - bh * 0.62 - Rr() * bh * 0.3 * (1 - ox / (bw * 0.46)); P.px(cx - ox, oy, cap[2]); P.px(cx + ox, oy, cap[2]); } // glints, mirrored
        P.e(cx, yb - bh * 0.6, bw * 0.46, 1.4, A.shade(cap[0], -0.35));
        break; }
      case 'crystaltree': case 'icespire': case 'obsidian': {
        const col = sp === 'obsidian' ? ['#14101a', '#2a2034', '#3e3050', STYLE === 'magma' ? '#ff7a2a' : '#9a7ad8'] : sp === 'icespire' ? ['#6aa8cc', '#9fd8f0', '#e0f8ff', '#ffffff']
          : STYLE === 'ice' ? ['#5a9ac0', '#8fd0ee', '#d8f6ff', '#ffffff'] : ['#5a3aa8', '#8a6ad8', '#c8b0ff', '#f0e8ff'];
        const n = sp === 'crystaltree' ? 4 : 5;
        for (let i = 0; i < n; i++) { const x = cx + (i - (n - 1) / 2) * (bw / (n + 0.5)) + (Rr() - 0.5) * 3, h = bh * (sp === 'crystaltree' ? 0.45 + Rr() * 0.5 : 0.5 + Rr() * 0.48) * (i === (n >> 1) ? 1.15 : 1), w = 3 + Rr() * 3, lean = (Rr() - 0.5) * 6;
          P.p([[x - w, yb], [x + w, yb], [x + w * 0.7 + lean, yb - h * 0.82], [x + lean, yb - h], [x - w * 0.7 + lean, yb - h * 0.82]], col[1]);
          P.p([[x - w, yb], [x - w * 0.1, yb], [x + lean, yb - h], [x - w * 0.7 + lean, yb - h * 0.82]], col[2]);
          P.p([[x + w * 0.2, yb], [x + w, yb], [x + w * 0.7 + lean, yb - h * 0.82], [x + lean, yb - h]], col[0]);
          P.l(x - w * 0.15, yb - 2, x + lean - 0.3, yb - h + 2, 0.7, col[3]); }
        break; }
      case 'thorn': case 'weeper': {
        const col = sp === 'weeper' ? '#3a2e42' : STYLE === 'styx' ? '#4a3a50' : STYLE === 'throne' ? '#4a1612' : '#6a2418';
        let x = cx, y = yb, wd = 5; const pts = [[x, y]];
        for (let i = 0; i < 6; i++) { const nx = x + (Rr() - 0.5) * 8, ny = y - bh * 0.1; P.l(x, y, nx, ny, wd, col); P.l(x - wd * 0.3, y, nx - wd * 0.3, ny, wd * 0.3, shd(col, 0.25)); x = nx; y = ny; wd *= 0.88; pts.push([x, y]); }
        roots(cx, yb, 6, col);
        const ends = [];
        for (let i = 2; i < pts.length; i++) for (const d of [-1, 1]) { if (Rr() < 0.3) continue; let [bx, by] = pts[i]; let a = -Math.PI / 2 + d * (0.7 + Rr() * 0.6), wd2 = 2.2;
          for (let j = 0; j < 3; j++) { const [x2, y2] = branch(bx, by, 6 + Rr() * 4, a, wd2, col); if (sp === 'thorn') { const ta = a + d * 1.4; P.p([[x2, y2], [x2 + Math.cos(ta) * 3, y2 + Math.sin(ta) * 3], [x2 + Math.cos(a) * 1.5, y2 + Math.sin(a) * 1.5]], shd(col, 0.3)); } bx = x2; by = y2; a += d * (Rr() * 0.5) - 0.1; wd2 *= 0.7; }
          ends.push([bx, by]); }
        if (sp === 'weeper') for (const [ex, ey] of ends) for (let q = 0; q < 4; q++) { const sx = ex + (q - 1.5) * 1.6, len = 8 + Rr() * 14; P.l(sx, ey, sx + (Rr() - 0.5) * 2, ey + len, 1, '#4a3e56'); P.px(sx, ey + len, '#7affb0'); }
        else if (STYLE !== 'styx' && Rr() < 0.7) for (const [ex, ey] of ends.slice(0, 2)) { const len = 8 + Rr() * 10; for (let q = 0; q < len; q += 2) P.r(ex - 0.5, ey + q, 1.2, 1.2, q % 4 ? '#7a7a82' : '#5a5a62'); P.e(ex, ey + len + 1.5, 2, 1.8, Rr() < 0.5 ? '#e8dcc0' : '#6a6a72'); }
        break; }
      case 'bonetree': {
        for (let i = 0; i < 9; i++) { const y = yb - 3 - i * bh * 0.07, x = cx + Math.sin(i * 0.7) * 1.5; P.e(x, y, 3.4 - i * 0.15, 2, '#c8b898'); P.e(x + 1, y + 0.6, 2.4, 1.1, '#9a8a6c'); P.r(x - 0.5, y - 1.4, 1, 1, '#8a7a60'); }
        const top = yb - 3 - 9 * bh * 0.07;
        for (let i = 0; i < 5; i++) for (const d of [-1, 1]) { const y = yb - bh * 0.25 - i * bh * 0.09; gg.strokeStyle = '#bcae90'; gg.lineWidth = 1.3; gg.beginPath(); gg.moveTo(cx, y); gg.quadraticCurveTo(cx + d * (8 + i), y - 6, cx + d * (12 + i * 0.8), y + 2); gg.stroke(); }
        P.e(cx, top - 4, 5, 4.4, '#d8ccae'); P.r(cx - 3, top - 1, 6, 3, '#d8ccae'); P.e(cx - 2, top - 4, 1.4, 1.6, '#1a0a0a'); P.e(cx + 2, top - 4, 1.4, 1.6, '#1a0a0a'); for (let i = -2; i <= 2; i += 2) P.r(cx + i - 0.5, top + 1, 1, 1.4, '#1a0a0a');
        break; }
      default: if (LAND.tree && LAND.tree[sp]) { const own = LAND.tree[sp]({ A, c, gg, P, Rr, cx, yb, bw, bh, k, tint, sd, burnt, shd, trunk, roots, branch, canopy, fir }); if (own) return own; } else canopy(cx, bh * 0.4, bw * 0.45, bh * 0.32, L, 12);
    }
    gg.setTransform(1, 0, 0, 1, 0, 0);
    return A.finish(c, { seed: sd, noise: 0.16, grad: 0.1 });
  }
  const IMG = G._timg || (G._timg = new G.TwoGen(400), G.Mem.add(() => G._timg.clear()), G._timg);
  const cached = (k, make) => { let im = IMG.get(k); if (!im) { im = make(); IMG.set(k, im); } return im; };
  const BIG = G._tbig || (G._tbig = G.Mem.cache(28, 16)), wide = (k, make) => BIG.get(k) || BIG.set(k, make()); // (as wide as the field: only the last few fields' worth)
  const treeImg = (t) => { if (t.img) return t.img; const sp = t.sp || 'oak', [, bh] = TSZ[sp] || [44, 52], sz = Math.round(Math.min(t.size || 1, (t.maxH || 99) / (bh + 2)) * 10) / 10;
    return (t.img = cached(`t${STYLE}:${sp}:${t.seed}:${sz}:${t.tint || 0}:${t.burnt ? 1 : 0}`, () => treeSpr(sp, t.seed, sz, t.tint || 0, t.burnt))); };
  const logImg = (t) => t.logImg || (t.logImg = cached(`l${STYLE}:${(LAND.wreck && LAND.wreck[t.sp]) || ''}${t.seed}:${t.burnt ? 1 : 0}`, () => prop((LAND.wreck && LAND.wreck[t.sp]) || 'log', t.seed, t.burnt)));
  const propImg = (o) => o.img || (o.img = cached(`p${STYLE}:${o.kind}:${o.seed}:${o.burnt ? 1 : 0}`, () => prop(o.kind, o.seed, o.burnt)));
  // ---------- how a thing stands in the ground ----------
  // A rock, a spike of ice or a trunk used to end in one straight dark line, as if cut off and set down. Each is now shown with a little of
  // the ground it grows out of lying against its foot: an uneven lip of the field's own pixels (snow on snow, stone on stone, a cracked slab
  // on a cracked slab), higher at the sides than in front as round a post, and a few loose crumbs. Made once for the spot it stands on (again
  // when that spot burns or is blown up); what a giant tears out and carries is the bare thing itself. SX, SB: the room it takes at the sides and below
  const SX = 4, SB = 2, FEET = new WeakMap(), stood = new Set(), FLATS = Object.assign({ skull: 1, ember: 1, bones: 1 }, LAND.flats);
  const feetOf = (im) => { let e = FEET.get(im); if (e) return e; const w = im.width, h = im.height, n = Math.min(9, h), b = new Int16Array(w).fill(-1); // (for each column: its lowest pixel, if that is near the foot)
    try { const d = im.getContext('2d').getImageData(0, h - n, w, n).data; for (let x = 0; x < w; x++) for (let y = n - 1; y >= 0; y--) if (d[(y * w + x) * 4 + 3] > 40) { b[x] = h - n + y; break; } } catch (e2) { /* unreadable: it stands as it is */ }
    const runs = []; for (let x = 0; x < w; x++) if (b[x] >= 0) { let x1 = x; while (x1 + 1 < w && b[x1 + 1] >= 0) x1++; runs.push([x, x1]); x = x1; } e = { b, runs }; FEET.set(im, e); return e; };
  const seat = (o, im) => { const gi0 = Math.max(0, Math.min(N - 1, ((o.y / CS) | 0) * CW + ((o.x / CS) | 0))), ty = type[gi0]; if (o._seat && o._seatOf === im && o._seatTy === ty) return o._seat;
    const w = im.width, h = im.height, [c, gg] = A.canvas(w + SX * 2, h + SB); gg.drawImage(im, SX, 0); o._seat = c; o._seatOf = im; o._seatTy = ty; stood.add(o); if (h < 7 || FLATS[o.kind]) return c;
    const { b, runs } = feetOf(im), Rs = A.rng(((o.x * 31 + o.y * 977) | 0) + 5), X0 = (o.x | 0) - (w >> 1), Y0 = (o.y | 0) - h, NZ = Array.from({ length: w + 12 }, () => Rs()), tall = h > 26;
    const px = (cx, cy, k) => { const gx = Math.max(0, Math.min(W - 1, X0 + (o.flip ? w - 1 - cx : cx))), gy = Math.max(0, Math.min(H - 1, Y0 + cy)), q = (gy * W + gx) * 4; gg.fillStyle = `rgb(${Math.min(255, D[q] * k) | 0},${Math.min(255, D[q + 1] * k) | 0},${Math.min(255, D[q + 2] * k) | 0})`; gg.fillRect(cx + SX, cy, 1, 1); };
    for (const [a, z] of runs) { const L = z - a + 1, lift = Math.min(tall ? 5 : 3, L * 0.16);
      for (let x = a; x <= z; x++) { const u = L > 1 ? ((x - a) / (L - 1)) * 2 - 1 : 0, n = NZ[x >> 2] * 0.55 + NZ[(x >> 1) + 5] * 0.45, m = Math.max(1, Math.min(L < 4 ? 1 : 9, Math.round((tall ? 1.4 : 0.9) + (1 - Math.sqrt(Math.max(0, 1 - u * u))) * lift + n * (tall ? 2.6 : 1.7)))), by = b[x], top = by - m + 1;
        gg.fillStyle = 'rgba(8,4,14,0.3)'; if (by - m >= 0) gg.fillRect(x + SX, by - m, 1, 1); // (the shade where it goes in)
        for (let y = top; y <= by; y++) px(x, y, y === top ? 1.06 : 0.86); }
      for (const [d, x0] of [[-1, a], [1, z]]) for (let k = 1; k <= 3; k++) if (Rs() < 0.62 - k * 0.14 && x0 + d * k >= -SX && x0 + d * k < w + SX) { const y = b[x0] - (k === 1 && Rs() < 0.5 ? 1 : 0); px(x0 + d * k, y, 1.1); gg.fillStyle = 'rgba(8,4,14,0.28)'; gg.fillRect(x0 + d * k + SX, y + 1, 1, 1); } } // (crumbs)
    return c; };

  // ---------- pickable props: big units tear up rocks, logs, spires and whole trees to hurl or fight with (js/props.js) ----------
  // mass is in the same units as a unit's radius: nobody lifts anything bigger than itself
  const LIFTM = Object.assign({ rock: 6, mossrock: 6, snowrock: 6, lavarock: 6, stalagmite: 7, spikes: 7, log: 9, boulder: 11, spire: 10 }, LAND.lift);
  const SPIRESP = Object.assign({ crystaltree: 1, icespire: 1, obsidian: 1 }, LAND.rooted, LAND.grown); // crystal / ice / glass spire trees stay rooted (the field's own spires and stalagmites are thrown)
  const treeSz = (t) => { const [, bh] = TSZ[t.sp] || [44, 52]; return Math.round(Math.min(t.size || 1, (t.maxH || 99) / (bh + 2)) * 10) / 10; };
  T.liftOf = (o) => { // → { kind: 'rock' | 'log' | 'spire' | 'tree', mass } or null
    if (!o || o.taken) return null;
    if (o.sp) { if (o.fallen) return { kind: 'log', mass: 10 }; if (SPIRESP[o.sp]) return null; return { kind: 'tree', mass: Math.max(5, Math.round(treeSz(o) * 14)) }; }
    const m = LIFTM[o.kind]; if (!m) return null;
    return { kind: o.kind === 'log' ? 'log' : o.kind === 'stalagmite' || o.kind === 'spikes' || o.kind === 'spire' ? 'spire' : 'rock', mass: m + (o.kind === 'boulder' ? (o.seed % 3) : 0) };
  };
  // everything liftable within r of (x, y) that weighs at most maxMass (burning ones are skipped; o.claim says who is
  // already on the way to it, and js/props.js decides whether that still holds)
  T.pickables = (x, y, r, maxMass) => { const out = [];
    for (const arr of [T.decor, T.trees]) for (const o of arr) { if (o.burning || o.far) continue; const dx = o.x - x, dy = o.y - y; if (dx * dx + dy * dy > r * r) continue;
      const L = T.liftOf(o); if (L && L.mass <= maxMass) out.push({ o, x: o.x, y: o.y, kind: L.kind, mass: L.mass }); }
    return out; };
  T.imgOf = (o) => (o.sp ? (o.fallen ? logImg(o) : treeImg(o)) : propImg(o)); // (its picture, before anybody has lifted it)
  T.props = () => T.pickables(0, 0, 1e5, 99).map((p) => ({ x: p.x, y: p.y, size: p.mass, kind: p.kind, taken: false }));
  // lift it out of the field: it stops being drawn there. Returns what the lifter holds (its picture and what it is)
  T.takeProp = (o) => { const L = T.liftOf(o); if (!L) return null;
    let i = T.decor.indexOf(o); if (i >= 0) T.decor.splice(i, 1); else { i = T.trees.indexOf(o); if (i < 0) return null; T.trees.splice(i, 1); }
    o.taken = true; const img = o.sp ? (o.fallen ? logImg(o) : treeImg(o)) : propImg(o);
    return { kind: L.kind, mass: L.mass, img, sp: o.sp || null, flip: !!o.flip, burnt: !!o.burnt, seed: o.seed || 1, decor: o.sp ? null : o.kind, x: o.x, y: o.y }; };
  // something set back down in the field (a thrown log, a rock that survived its landing)
  T.dropProp = (kind, x, y, seed) => { if (x < 2 || y < 2 || x > W - 2 || y > H - 2 || T.isWater(x, y)) return null;
    const o = { x, y, kind, seed: seed || 1 + ((Math.random() * 6) | 0), burnable: kind === 'log', burnt: false, img: null }; T.decor.push(o); return o; };
  T.propPic = (kind, seed) => cached(`p${STYLE}:${kind}:${seed}:0`, () => prop(kind, seed, false)); // a prop's picture, without placing one
  T.style = STYLE;
  // ---------- depth framing: far silhouettes behind the tree line, shading in front of it ----------
  const FR = { lush: ['#123012', '#1c4418', 'rgba(8,24,8,'], snow: ['#2a3c4e', '#3e5468', 'rgba(16,26,40,'], ash: ['#161010', '#2a1e1a', 'rgba(20,8,4,'],
    cobble: ['#16181e', '#2c3038', 'rgba(6,6,10,'], ice: ['#2a4258', '#4a6e8c', 'rgba(8,18,30,'], magma: ['#0e0808', '#24181a', 'rgba(14,4,2,'],
    hell: ['#120404', '#2a0c08', 'rgba(16,2,0,'], styx: ['#0e0812', '#22162a', 'rgba(8,4,12,'], throne: ['#0c0202', '#260806', 'rgba(14,0,0,'], brimstone: ['#10080b', '#261a1f', 'rgba(18,2,4,'] }[STYLE];
  const CAVE = STYLE === 'cobble' || STYLE === 'ice' || STYLE === 'magma', SHADOW = LAND.shadow || 'rgba(0,0,0,0.22)'; if (LAND.edge) FR[2] = LAND.edge; // (a land's own colours for the shadow under things, and for the shade along its edges)
  // ---------- wind: one per battle (a direction and a strength) with gusts. Plants sway, flags stream, leaves/snow/ash drift ----------
  const WR = A.rng((seed || 1) + 4242), WDIR = WR() < 0.5 ? -1 : 1, WBASE = (0.6 + WR() * 0.6) * (CAVE ? 0.25 : 1), WP = [WR() * 6.28, WR() * 6.28, WR() * 6.28];
  T.windAt = (t) => WDIR * WBASE * (0.72 + 0.22 * Math.sin(t * 0.31 + WP[0]) + 0.16 * Math.sin(t * 0.83 + WP[1]) + 0.08 * Math.sin(t * 2.1 + WP[2])); // signed: + blows right
  T.windDrift = (t) => WDIR * WBASE * (0.72 * t - 0.22 / 0.31 * Math.cos(t * 0.31 + WP[0]) - 0.16 / 0.83 * Math.cos(t * 0.83 + WP[1]) - 0.08 / 2.1 * Math.cos(t * 2.1 + WP[2])); // how far the wind has carried things by time t
  T.windDir = WDIR; G.wind = T.windAt;
  const SWAYK = Object.assign({ bush: 0.085, fern: 0.15, snowshrub: 0.075 }, LAND.sway); // (toadstools are stiff: a shear stair-stepped their pixels and broke their symmetry) // how much each plant prop bends in the wind
  // ---------- ambush cover (js/ambush.js): the trees and standing props something can hide behind, and how they rustle ----------
  // o.rus (0..1, set by the ambush while something pushes through) shakes the real sprite in place: a plant or a tree's
  // crown thrashes about its roots (a shear, like the wind's), stiff things (giant mushrooms, spires, rocks) jolt a pixel
  // side to side. Used by the ground pass and the occluders alike, so both copies of a sprite always match.
  const STIFF = LAND.rooted ? new RegExp('^shroom|crystaltree|icespire|obsidian|^(' + Object.keys(LAND.rooted).join('|') + ')$') : /^shroom|crystaltree|icespire|obsidian/, STANDS = LAND.rooted ? new RegExp('^shroom|^(' + Object.keys(LAND.rooted).join('|') + ')$') : /^shroom/;
  const rusK = (o, time) => { const r = o.rus; if (!r) return 0; if (o.sp ? STIFF.test(o.sp) : !SWAYK[o.kind]) return 0; return r * (o.sp ? 0.1 : 0.2) * Math.sin(time * 31 + o.x * 1.7); };
  const rusX = (o, time) => { const r = o.rus; if (!r) return 0; return Math.round(Math.sin(time * 43 + o.x * 2.3) * r * (o.sp && !STIFF.test(o.sp) ? 0.8 : 1.3)); };
  const NOCOVER = { ember: 1, shrooms: 1 }; // (an ember pile or a ring of toadstools hides nobody)
  T.cover = () => { const out = [];
    for (const t of T.trees) { if (t.fallen || t.taken || t.far) continue; const im = treeImg(t); if (!im || !im.width) continue;
      out.push({ o: t, x: t.x, y: t.y, w: t.burnt ? 8 : im.width * 0.62, h: t.burnt ? im.height * 0.7 : im.height, tree: true, soft: !STIFF.test(t.sp) && t.sp !== 'bonetree' }); }
    for (const o of T.decor) { if (o.taken || NOCOVER[o.kind]) continue; const im = propImg(o); // (big enough to crouch behind: a bush, a rock, a spire, a fallen log; not a skull or a fern)
      if (!im || im.width < 9 || (im.height < 11 && !(im.height >= 10 && im.width >= 18))) continue;
      out.push({ o, x: o.x, y: o.y, w: im.width * 0.8, h: im.height, tree: false, soft: !!SWAYK[o.kind] }); }
    return out; };
  // what falls off a piece of cover when something pushes through it: its own commonest colours (leaves, needles, snow,
  // ash, crystal chips, rock grit), sampled once per sprite from the part that would shed (a tree's crown, a prop's top)
  const FLECKS = new WeakMap(), FLECK0 = { lush: ['#3d7a2e', '#5aa83a', '#86c64a'], snow: ['#e8f4ff', '#2e5a4a', '#cfe2ee'], ash: ['#4a4040', '#8a8078', '#ff8a2a'],
    cobble: ['#6a6070', '#8a7aa8', '#5a8aa0'], ice: ['#cfeaff', '#9cc8e2', '#ffffff'], magma: ['#2a2020', '#4a3a34', '#ff6a1a'], hell: ['#5a2a20', '#8a3a28', '#c0402a'],
    styx: ['#2a4a3a', '#4aa070', '#6a7a70'], throne: ['#4a2420', '#7a3a2a', '#d04a2a'], brimstone: ['#3a2c30', '#6a4a44', '#d83c1c'] }[STYLE] || ['#5a5a50', '#7a7a6a'];
  T.fleckColors = (o) => { const im = o.sp ? treeImg(o) : propImg(o); if (!im || !im.width) return FLECK0; let e = FLECKS.get(im); if (e) return e;
    try { const g = im.getContext('2d'), hh = Math.max(1, Math.ceil(im.height * (o.sp ? 0.62 : 0.8))), d = g.getImageData(0, 0, im.width, hh).data, cnt = new Map();
      for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) continue; const r = d[i], gg = d[i + 1], b = d[i + 2]; if (r * 0.3 + gg * 0.59 + b * 0.11 < 30) continue; // (not the dark outline)
        const k = ((r >> 4) << 8) | ((gg >> 4) << 4) | (b >> 4); cnt.set(k, (cnt.get(k) || 0) + 1); }
      const hx = (v) => (v * 16 + 8).toString(16).padStart(2, '0');
      const top = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k]) => k), lum = (k) => (k >> 8) * 0.3 + ((k >> 4) & 15) * 0.59 + (k & 15) * 0.11;
      const pick = top.slice(0, 3), lit = top.reduce((a, k) => (a == null || lum(k) > lum(a) ? k : a), null); if (lit != null && !pick.includes(lit)) pick[2] = lit; // (its commonest colours and its brightest: the snow on a fir, a leaf's lit side)
      e = pick.map((k) => '#' + hx(k >> 8) + hx((k >> 4) & 15) + hx(k & 15));
    } catch (err) { e = null; }
    if (!e || !e.length) e = FLECK0; FLECKS.set(im, e); return e; };
  const RIM = { ash: '#c0461a', magma: '#ff6a1a', hell: '#ff5a1a', throne: '#ff4a10', brimstone: '#ff5a1a', styx: '#3ac478', ice: '#bfe8ff', cobble: '#4a5060' }[STYLE];
  const backCv = wide(`fb${STYLE}:${seed}:${W}x${H}`, () => {
    const [c, gg] = A.canvas(W, H), Rr = A.rng((seed || 1) + 17), P = A.pen(gg);
    if (STYLE === 'lush') { /* the meadow's edge: topGrass, below */ }
    else if (LAND.back) LAND.back({ A, c, gg, P, Rr, W, H, FR, RIM });
    else if (STYLE === 'snow') for (let x = -6; x < W + 6; x += 10 + Rr() * 8) { const h = 26 + Rr() * 16, y0 = 4 + Rr() * 8; for (let k = 0; k < 3; k++) { const w = 4 + k * 3; P.p([[x, y0 + k * 7 - 6], [x + w, y0 + k * 7 + 6], [x - w, y0 + k * 7 + 6]], k % 2 ? FR[0] : FR[1]); P.e(x, y0 + k * 7 - 3, w * 0.5, 1.2, '#cfdde8'); } P.r(x - 1, y0 + 20, 2, h - 20, FR[0]); }
    else { // jagged rock ridge / cave ceiling with stalactites, and a matching ledge at the bottom
      const ridge = (top) => { const pts = top ? [[0, 0]] : [[0, H]]; for (let x = 0; x <= W; x += 6 + Rr() * 10) pts.push([x, top ? 8 + Rr() * 18 : H - 4 - Rr() * 9]); pts.push([W, top ? 0 : H]); P.p(pts, FR[0]);
        if (RIM) { gg.strokeStyle = RIM; gg.globalAlpha = CAVE && STYLE !== 'magma' ? 0.35 : 0.6; gg.lineWidth = 1; gg.beginPath(); pts.slice(1, -1).forEach(([x, y], i) => (i ? gg.lineTo(x, y + (top ? 0.5 : -0.5)) : gg.moveTo(x, y))); gg.stroke(); gg.globalAlpha = 1; } return pts; };
      const rock = ridge(true), edge = (x) => { for (let i = 2; i < rock.length - 1; i++) if (rock[i][0] >= x) { const [x0, y0] = rock[i - 1], [x1, y1] = rock[i]; return y0 + (y1 - y0) * (x - x0) / Math.max(0.01, x1 - x0); } return 0; }; if (CAVE || STYLE === 'hell' || STYLE === 'throne' || STYLE === 'styx') ridge(false);
      if (CAVE) for (let x = 4; x < W; x += 12 + Rr() * 16) { const l = 8 + Rr() * 22, y0 = Math.min(12 + Rr() * 8, edge(x - 3) - 1, edge(x + 3) - 1); P.p([[x - 3, y0], [x + 3, y0], [x, y0 + l]], FR[1]); P.p([[x - 1, y0], [x + 1, y0], [x, y0 + l * 0.7]], STYLE === 'ice' ? '#a8d8f0' : FR[1]); }
      // (stone teeth hang only in the caves, and there from the rock itself. User, 31 Dec: "Look into the random triangles at the top of 1-3 map": under the open sky of Cinderpeak and the hells they hung too, all from one height, most of them loose in the air below the ridge)
    }
    return c;
  });
  // the forest's meadow ends at the top as it does at the bottom, in a fringe of dark grass that bends with the wind (user, 28 Dec: "Use the grass borders that are on the bottom part of the map in the forest battle maps for the top portion as well,
  // instead of the green blobs": those were dark crowns behind the trees)
  const TOPG = 15; let topCv = null; const topGrass = (ctx, time) => { if (!topCv) topCv = wide(`ft${STYLE}:${W}`, () => { const [c, gg] = A.canvas(W, TOPG), Rr = A.rng(93), P = A.pen(gg); for (let x = 0; x < W; x += 2) { const h = 3 + Rr() * 10; P.l(x, -1, x + (Rr() - 0.5) * 4, h - 1, 1.4, Rr() < 0.5 ? '#163e12' : '#1e5018'); if (Rr() < 0.1) P.e(x, h - 1, 1.2, 1, '#2e6a22'); } return c; });
    const w = T.windAt(time), kg = (w * 0.9 + Math.sin(time * 1.3) * 0.15 * Math.abs(w)) * 0.12; ctx.save(); ctx.transform(1, 0, kg, 1, 0, 0); ctx.drawImage(topCv, 0, 0); ctx.restore(); };
  // the far rows of the forest, all on one strip that leans with the wind as a whole: sixty trees for the price of one. One that burns or falls is drawn by itself like any other, and the strip is painted again without it
  const FARH = 46, onStrip = (t) => !!t.far && !t.burning && !t.burnt && !t.fallen && !t.rus; let farCv = null, farN = -1;
  const farStrip = (ctx, time) => { let n = 0; for (const t of T.trees) if (onStrip(t)) n++; if (!n) return; if (n !== farN) { farN = n; const P = 12; if (!farCv) farCv = A.canvas(W + P * 2, FARH)[0]; const g = farCv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W + P * 2, FARH); g.imageSmoothingEnabled = false;
      const L = T.trees.filter(onStrip).sort((p, q) => p.y - q.y); for (const t of L) { const im = treeImg(t); if (!im || !im.width) { farN = -1; continue; } /* (not painted yet: the strip is laid again) */ g.fillStyle = SHADOW; g.beginPath(); g.ellipse(t.x + 5 + P, t.y - 1, Math.max(8, (im.width || 30) * 0.34), 4.5, 0, 0, 7); g.fill(); g.save(); g.translate((t.x | 0) + P, t.y | 0); if (t.flip) g.scale(-1, 1); g.drawImage(im, -(im.width >> 1), -im.height); g.restore(); } }
    const wv = T.windAt(time), k = (wv * (0.78 + 0.22 * Math.sin(time * 1.7)) + Math.sin(time * 1.2) * 0.5 * Math.max(0.55, Math.abs(wv))) * (LAND.farStill ? 0 : 0.045); ctx.save(); ctx.translate(-12, 41); ctx.transform(1, 0, -k, 1, 0, 0); ctx.drawImage(farCv, 0, -41); ctx.restore(); };
  const shadeCv = wide(`fs${STYLE}:${W}x${H}`, () => {
    const [c, gg] = A.canvas(W, H);
    let gr = gg.createLinearGradient(0, 0, 0, 62); gr.addColorStop(0, FR[2] + (LAND.shade ? LAND.shade[0] : CAVE ? 0.7 : 0.55) + ')'); gr.addColorStop(1, FR[2] + '0)'); gg.fillStyle = gr; gg.fillRect(0, 0, W, 62);
    gr = gg.createLinearGradient(0, H - 46, 0, H); gr.addColorStop(0, FR[2] + '0)'); gr.addColorStop(1, FR[2] + (LAND.shade ? LAND.shade[1] : CAVE ? 0.6 : 0.42) + ')'); gg.fillStyle = gr; gg.fillRect(0, H - 46, W, 46);
    return c;
  });

  // ---------- our war camp (left edge) ----------
  const CST = {
    lush:   { tent: '#d6c090', tentD: '#a48c60', flap: '#3a2a1a', trim: '#8a3a26', stake: '#7a5232', tip: '#dcbc8c', wood: '#8a6238' },
    snow:   { tent: '#8a6a48', tentD: '#6a4e34', flap: '#2a1e14', trim: '#e8e0d0', stake: '#8a9aac', tip: '#eef8ff', wood: '#6a5444', snow: 1 },
    ash:    { tent: '#5e4232', tentD: '#3e2a1e', flap: '#1a100a', trim: '#b8462a', stake: '#2e221c', tip: '#ff8a3a', wood: '#3e2e24', char: 1 },
    cobble: { tent: '#6e5e80', tentD: '#4c405c', flap: '#1a1420', trim: '#d8c070', stake: '#5e626e', tip: '#b8bcc8', wood: '#5a4a3a', torch: 1, lamp: 1 },
    ice:    { tent: '#7c9cb4', tentD: '#5a7a92', flap: '#1e2a36', trim: '#eaf8ff', stake: '#a8d8f0', tip: '#ffffff', wood: '#5a6a7a', snow: 1, torch: 1 },
    magma:  { tent: '#4e2c24', tentD: '#321a16', flap: '#140a08', trim: '#ff8a2a', stake: '#1c1620', tip: '#8a7aa8', wood: '#2e2224', torch: 1 },
    hell:   { tent: '#6e1c16', tentD: '#46100c', flap: '#140404', trim: '#e8dcc0', stake: '#e4d8bc', tip: '#fffaf0', wood: '#3a2a22', bone: 1, skull: 1, torch: 1 },
    styx:   { tent: '#2e2034', tentD: '#1c1222', flap: '#0a060c', trim: '#6af0a0', stake: '#d8ccb4', tip: '#f4ecdc', wood: '#2e2430', bone: 1, skull: 1, torch: 1 },
    throne: { tent: '#24141a', tentD: '#140a0e', flap: '#000000', trim: '#ff4a10', stake: '#e4d8bc', tip: '#fffaf0', wood: '#2a1a16', bone: 1, skull: 1, torch: 1 },
    brimstone: { tent: '#24141a', tentD: '#140a0e', flap: '#000000', trim: '#ff4a10', stake: '#e4d8bc', tip: '#fffaf0', wood: '#2a1a16', bone: 1, skull: 1, torch: 1 },
  }[STYLE];
  const FLAMES = STYLE === 'styx' ? ['#3ac478', '#8affc0', '#e0fff0'] : ['#ff5a14', '#ffb02a', '#fff0a0'];
  function campSpr(kind, sd) {
    const S = CST, Rr = A.rng(sd), fin = (c, o) => A.finish(c, Object.assign({ seed: sd, grad: 0.08 }, o));
    if (kind === 'tent') { const [c, gg] = A.canvas(34, 26), P = A.pen(gg);
      P.p([[19, 6], [12, 2], [3, 19], [10, 25]], S.tentD);
      P.p([[19, 6], [10, 25], [30, 25]], S.tent); P.p([[19, 6], [25, 25], [30, 25]], A.shade(S.tent, -0.14));
      P.p([[19, 12], [15, 25], [23, 25]], S.flap); P.p([[19, 12], [23, 25], [26, 25]], A.shade(S.tent, 0.2));
      P.r(10, 23, 20, 2, S.trim); P.l(3, 19, 10, 25, 1.2, S.trim);
      if (S.bone) { P.l(17, 7, 22, 0, 1.4, S.stake); P.l(21, 7, 16, 0, 1.4, S.stake); } else { P.l(19, 6, 19, 1, 1.2, '#5a3a22'); P.l(12, 2, 12, 0, 1, '#5a3a22'); }
      if (S.snow) { P.l(12, 2, 19, 6, 2.6, '#f4faff'); P.e(16, 5, 3.5, 1.6, '#f4faff'); P.e(7, 13, 2.6, 1.2, '#f4faff'); P.e(24, 16, 2, 1, '#f4faff'); }
      return fin(c, { noise: 0.09 }); }
    if (kind === 'stake') { const h = 11 + ((Rr() * 6) | 0), [c, gg] = A.canvas(7, h + 6), P = A.pen(gg);
      P.r(2, 4, 3, h, S.stake); P.r(2, 4, 1, h, A.shade(S.stake, 0.22)); P.p([[3.5, 0], [1.2, 4.6], [5.8, 4.6]], S.tip);
      if (S.bone) P.e(3.5, h + 3.5, 2.6, 1.6, S.stake); else P.r(2, 7 + Rr() * 4, 3, 1, S.char ? '#1a100c' : '#a08050');
      if (S.char) P.px(3.5, 2, '#ff6a1a'); if (S.snow) P.r(2, 4, 3, 1, '#f4faff');
      return fin(c, { noise: 0.1 }); }
    if (kind === 'spike') { // a sharpened stake driven into the ground in front of the fence, slanting up toward the enemy
      // base at (5, 13), tip up and to the right at about 40-48°; lit along its top edge, shaded underneath, the point
      // whittled pale, and a little heap of earth (or snow) where it goes into the ground
      const L = [14, 16, 12, 15][sd % 4], ang = [0.72, 0.8, 0.84, 0.76][sd % 4], bx = 5, by = 13, tx = bx + Math.cos(ang) * L, ty = by - Math.sin(ang) * L;
      const [c, gg] = A.canvas(Math.ceil(tx) + 4, 16), d = gg.createImageData(c.width, c.height), D = d.data, ux = (tx - bx) / L, uy = (ty - by) / L;
      const hx = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
      const base = hx(S.stake), lite = hx(A.shade(S.stake, 0.28)), dark = hx(A.shade(S.stake, -0.32)), tip = hx(S.tip), ring = hx(A.shade(S.stake, -0.18));
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
        const px = x + 0.5 - bx, py = y + 0.5 - by, s2 = px * ux + py * uy, n = px * -uy + py * ux; // along the stake / across it (n < 0: the upper side)
        if (s2 < -1 || s2 > L) continue; const taper = s2 > L - 4.5 ? (L - s2) / 4.5 : 1, half = 1.35 * taper + 0.15; if (Math.abs(n) > half) continue;
        let col = s2 > L - 4.5 ? tip : n < -half * 0.35 ? lite : n > half * 0.4 ? dark : base;
        if (s2 > L - 4.5 && n > 0.2) col = hx(A.shade(S.tip, -0.25)); // the whittled point, shaded underneath
        if (s2 > 3 && s2 < 4.2 && !(s2 > L - 4.5)) col = ring; // a lashing / growth ring
        const i = (y * c.width + x) * 4; D[i] = col[0]; D[i + 1] = col[1]; D[i + 2] = col[2]; D[i + 3] = 255; }
      gg.putImageData(d, 0, 0); const P = A.pen(gg);
      const mound = S.snow ? '#d4e0ea' : S.char ? '#3a2a22' : S.bone ? '#4a3630' : '#6a4a2e', moundL = S.snow ? '#ffffff' : A.shade(mound, 0.22), moundD = S.snow ? '#9aacbe' : A.shade(mound, -0.35);
      // the earth heaped where it was driven in: a dark lip on the ground, the mound over the stake's foot, a lit crest, clods
      P.e(bx + 0.8, by + 1.3, 4.4, 1.6, moundD); P.e(bx + 0.5, by + 0.6, 3.9, 1.8, mound); P.e(bx - 0.2, by - 0.2, 2.3, 0.9, moundL);
      P.px(bx + 4, by + 1, moundD); P.px(bx - 3, by + 1, moundD); P.px(bx + 3, by - 1, mound);
      if (S.snow) P.l(bx + ux * 5, by + uy * 5 - 0.6, bx + ux * (L - 5), by + uy * (L - 5) - 0.6, 0.9, '#f4faff'); // snow along the top
      if (S.char) P.px(tx - 1, ty + 1, '#ff6a1a');
      return fin(c, { noise: 0.06, grad: 0 }); }
    if (kind === 'chev') { const [c, gg] = A.canvas(20, 18), P = A.pen(gg);
      P.l(4, 2, 4, 16, 2.6, S.stake);
      for (const [y, dy] of [[4, -3], [9, 0], [14, 3]]) { P.l(4, y, 16, y + dy, 1.8, S.stake); P.p([[16, y + dy - 1.3], [19.5, y + dy], [16, y + dy + 1.3]], S.tip); }
      if (S.snow) P.r(3, 2, 3, 2, '#f4faff');
      return fin(c, { noise: 0.08 }); }
    if (kind === 'crates') { const [c, gg] = A.canvas(20, 17), P = A.pen(gg), w = S.wood;
      for (const [x, y, ww, hh, f] of [[1, 8, 10, 8, 0], [10, 9, 9, 7, -0.1], [4, 1, 10, 8, 0.1]]) { P.r(x, y, ww, hh, A.shade(w, f)); P.r(x, y, ww, 1, A.shade(w, 0.28)); P.l(x, y, x + ww, y + hh, 1, A.shade(w, -0.35)); }
      if (S.snow) P.r(4, 1, 10, 2, '#f4faff');
      return fin(c, { noise: 0.1 }); }
    if (kind === 'barrel') { const [c, gg] = A.canvas(11, 13), P = A.pen(gg), w = S.wood;
      P.r(1.5, 3, 8, 9, w); P.e(5.5, 3, 4, 1.8, A.shade(w, 0.25)); P.r(1.5, 5, 8, 1, '#3a3a40'); P.r(1.5, 9, 8, 1, '#3a3a40');
      return fin(c, { noise: 0.08 }); }
    if (kind === 'rack') { const [c, gg] = A.canvas(18, 20), P = A.pen(gg), w = S.bone ? S.stake : '#6b4a2e';
      P.l(2, 7, 2, 19, 1.6, w); P.l(15, 7, 15, 19, 1.6, w); P.l(1, 9, 16, 9, 1.4, w);
      for (let k = 0; k < 3; k++) { const x = 4 + k * 4; P.l(x, 19, x + 2, 3, 1, '#7a5634'); P.p([[x + 1.1, 4], [x + 2, 0], [x + 2.9, 4]], '#d0d4dc'); }
      P.e(9, 17, 3.2, 2.6, '#3d6bff'); P.e(9, 17, 1.2, 1, '#ffd23a');
      return fin(c, { noise: 0.06 }); }
    if (kind === 'firering') { const [c, gg] = A.canvas(22, 12), P = A.pen(gg);
      P.e(11, 7, 8, 3.8, '#241a14'); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; P.e(11 + Math.cos(a) * 8.5, 7 + Math.sin(a) * 4, 1.9, 1.4, S.bone ? '#e0d4b8' : '#7a7a82'); }
      P.l(5, 8, 17, 5, 2, '#5a3a22'); P.l(5, 5, 17, 8, 2, '#4a2e1a');
      return fin(c, { noise: 0.08 }); }
    if (kind === 'totem') { const [c, gg] = A.canvas(14, 30), P = A.pen(gg);
      P.r(6, 9, 2, 21, S.wood); P.e(7, 7, 4.2, 3.8, '#e8dcc0'); P.r(5, 9, 4, 2.5, '#e8dcc0'); P.r(5, 6, 1.6, 1.6, '#1a0808'); P.r(8, 6, 1.6, 1.6, '#1a0808');
      P.l(3, 5, 0, 0, 1.4, '#e8dcc0'); P.l(11, 5, 14, 0, 1.4, '#e8dcc0');
      return fin(c, { noise: 0.05 }); }
    if (kind === 'lamp') { const [c, gg] = A.canvas(10, 12), P = A.pen(gg); P.r(4, 5, 2, 7, '#c8c0b0'); P.e(5, 5, 4.5, 3, '#5ab0f0'); P.px(3, 4, '#d8f4ff'); P.px(7, 5, '#d8f4ff'); return fin(c, { noise: 0 }); }
    return null;
  }
  const cimg = (k, sd) => cached(`c${STYLE}:${k}:${sd}`, () => campSpr(k, sd));
  const camp = [];
  { const Rc = A.rng((seed || 1) + 5), cx = T.campX;
    for (let y = 58; y <= 228 + DY; y += 5) { if (y > 132 + DY / 2 && y < 164 + DY / 2) continue; camp.push({ k: 'stake', x: cx - 3 + (Rc() - 0.5) * 2, y, sd: (Rc() * 8) | 0 }); }
    // a row of sharpened stakes planted just outside the fence, slanting up and out toward the enemy (the gate stays open)
    { let k = 0; for (let y = 62; y <= 226 + DY; y += 8, k++) { if (y > 126 + DY / 2 && y < 170 + DY / 2) continue; const sd = 1 + (k * 3 + ((Rc() * 4) | 0)) % 4; // (1..4: the camp's sprite cache treats 0 as 1)
      const w = Math.ceil(5 + Math.cos([0.72, 0.8, 0.84, 0.76][sd % 4]) * [14, 16, 12, 15][sd % 4]) + 4; // the sprite's width: its base (x 5) sits right at the fence foot
      camp.push({ k: 'spike', x: cx + 3 + (k % 2) * 3 + w / 2 - 5, y: y + 2, sd }); } }
    camp.push({ k: 'tent', x: 20, y: 104, sd: 1 }, { k: 'tent', x: 22, y: 214 + DY, sd: 2 }, { k: 'fire', x: 23, y: 158 + DY / 2 }, { k: 'crates', x: 38, y: 126 + DY / 2, sd: 1 },
      { k: 'barrel', x: 7, y: 130 + DY / 2, sd: 1 }, { k: 'rack', x: 37, y: 192 + DY, sd: 1 }, { k: 'banner', x: 43, y: 86 });
    if (CST.torch) camp.push({ k: 'torch', x: cx - 1, y: 132 + DY / 2 }, { k: 'torch', x: cx - 1, y: 166 + DY / 2 });
    if (CST.lamp) camp.push({ k: 'lamp', x: 8, y: 182 + DY, sd: 1 }, { k: 'lamp', x: 36, y: 72, sd: 2 });
    if (CST.skull) camp.push({ k: 'totem', x: 8, y: 184 + DY, sd: 1 });
    if (opts.noCamp || opts.open) camp.length = 0; // (a backdrop of open country, e.g. behind the treasure screens)
  }
  const flame = (ctx, x, y, s, time, ph) => {
    for (let k = 0; k < 5; k++) { const h = (3 + Math.sin(time * 13 + k * 1.9 + ph) * 1.6 + (k === 2 ? 3 : 0)) * s, fx = x + (k - 2) * 1.6 * s;
      ctx.fillStyle = FLAMES[0]; ctx.fillRect(fx | 0, (y - h) | 0, Math.ceil(1.6 * s), Math.ceil(h));
      ctx.fillStyle = FLAMES[1]; ctx.fillRect(fx | 0, (y - h * 0.6) | 0, Math.ceil(1.6 * s), Math.ceil(h * 0.6)); }
    ctx.fillStyle = FLAMES[2]; ctx.fillRect((x - 1) | 0, (y - 2.5 * s) | 0, 2, Math.ceil(2 * s));
  };
  const glow = (ctx, x, y, r, a, col = '255,150,60') => { const gr = ctx.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
    const op = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.globalCompositeOperation = op; };
  function drawCamp(ctx, pc, time) {
    if (pc.k === 'fire') {
      const im = cimg('firering', 1); ctx.drawImage(im, (pc.x - im.width / 2) | 0, (pc.y - im.height) | 0);
      glow(ctx, pc.x, pc.y - 6, 34 + Math.sin(time * 9) * 2, 0.32, STYLE === 'styx' ? '80,240,150' : '255,150,60');
      flame(ctx, pc.x, pc.y - 5, 1.4, time, 0);
      for (let k = 0; k < 5; k++) { const ph = (time * 0.35 + k / 5) % 1; ctx.globalAlpha = (1 - ph) * 0.35; ctx.fillStyle = '#4a4444';
        const s = 2 + ph * 5; ctx.fillRect((pc.x + Math.sin(ph * 6 + k) * 3 + ph * 6 - s / 2) | 0, (pc.y - 12 - ph * 40) | 0, s | 0, s | 0); }
      ctx.globalAlpha = 1; return;
    }
    if (pc.k === 'banner') { G.CampFlag(ctx, 0, pc.x, pc.y, 36, T, time, false, G.Story ? G.Story.wear() : 0); return; } // (our flag, as on the title: js/titleart.js; the deeper the march, the worse for wear: js/story.js)
    if (pc.k === 'torch') {
      ctx.fillStyle = CST.bone ? CST.stake : '#4a3220'; ctx.fillRect(pc.x, pc.y - 14, 2, 14); ctx.fillStyle = '#2a1a10'; ctx.fillRect(pc.x - 1, pc.y - 16, 4, 3);
      glow(ctx, pc.x + 1, pc.y - 18, 18, 0.28, STYLE === 'styx' ? '80,240,150' : '255,150,60'); flame(ctx, pc.x + 1, pc.y - 15, 0.7, time, pc.y); return;
    }
    const im = cimg(pc.k, pc.sd || 1); if (!im) return;
    if (pc.k === 'spike') { const fx = (pc.x - im.width / 2 + 5) | 0, fy = pc.y - 2; // a stake's shadow runs along the ground from its foot
      const iw = im.width; G.Kept.shape(ctx, 'spike' + iw, fx, fy, [-1, -1, iw * 0.75, 3], 'rgba(0,0,0,0.2)', (g2) => { g2.moveTo(0, -1); g2.lineTo(iw * 0.75, 1.5); g2.lineTo(iw * 0.7, 3); g2.lineTo(-1, 2); g2.closePath(); }); }
    else G.Kept.oval(ctx, pc.x + 2, pc.y - 1, im.width * 0.4, 2.2, 'rgba(0,0,0,0.22)');
    ctx.drawImage(im, (pc.x - im.width / 2) | 0, (pc.y - im.height) | 0);
    if (pc.k === 'lamp') glow(ctx, pc.x, pc.y - 7, 16, 0.22 + Math.sin(time * 2 + pc.x) * 0.06, '90,170,255');
  }

  // ---------- enemy castle wall (fortress battles) ----------
  const CAS = {
    lush:   { stone: '#8a8a92', dark: '#56565f', light: '#b4b4bc', roof: '#7a2a24', banner: '#b02a2a', gate: '#6a4626', moss: 1 },
    snow:   { stone: '#9aaab8', dark: '#66788a', light: '#d8e6f0', roof: '#3a4e6a', banner: '#2a4a8a', gate: '#5a4a3a', snow: 1 },
    ash:    { stone: '#3e3634', dark: '#221c1a', light: '#5e5450', roof: '#2a1a14', banner: '#c04018', gate: '#2a1a10', lava: 1 },
    cobble: { stone: '#5e626e', dark: '#3a3e48', light: '#8a8e9a', roof: '#3a3446', banner: '#6a4ab0', gate: '#3a2e22', torch: 1, moss: 1 },
    ice:    { stone: '#8fb8d4', dark: '#5a82a0', light: '#d8f2ff', roof: '#4a7aa4', banner: '#3a6ab0', gate: '#4a6a86', crystal: 1, snow: 1 },
    magma:  { stone: '#2e262c', dark: '#16121a', light: '#4e4252', roof: '#1a1218', banner: '#ff5a14', gate: '#1a1010', lava: 1 },
    hell:   { stone: '#6a2418', dark: '#3c120a', light: '#904030', roof: '#2a0a06', banner: '#1a0a0a', gate: '#2a0c06', spikes: 1, skulls: 1, lava: 1 },
    styx:   { stone: '#3e3046', dark: '#22182a', light: '#5e4a66', roof: '#1a1020', banner: '#2a8a5a', gate: '#1a1018', spikes: 1, skulls: 1 },
    throne: { stone: '#4e1612', dark: '#2a0806', light: '#742a20', roof: '#140404', banner: '#ff4a10', gate: '#1a0604', spikes: 1, skulls: 1, lava: 1 },
    brimstone: { stone: '#4e1612', dark: '#2a0806', light: '#742a20', roof: '#140404', banner: '#ff4a10', gate: '#1a0604', spikes: 1, skulls: 1, lava: 1 },
  }[STYLE];
  // Side / three-quarter view, like our camp: the curtain wall is a column of upright wall sections receding up the
  // field (each one hides the lower part of the one behind it), with round towers and a gatehouse standing in it.
  // Every piece is a sprite that is y-sorted together with the units (see T.drawables).
  const WX = 588 + DX, GY = DY / 2, WCX = WX + 12; // WX = the wall's front face (T.wallX); WCX = the wall's centre line
  const CONE = { lush: 1, snow: 1, cobble: 1, ice: 1, styx: 1 }[STYLE] === 1;
  const castle = [];
  const csprite = (k, sd) => cached(`ks${STYLE}:${k}:${sd}`, () => castleSpr(k, sd));
  // stone face with brick courses, lit from the top-left
  function bricks(P, R2, x, y, w, h, base, o = {}) {
    P.r(x, y, w, h, base);
    for (let yy = y + 1, row = 0; yy < y + h - 1; yy += 4, row++) {
      let xx = x + (row % 2 ? -3 : 0);
      while (xx < x + w) { const bw = 5 + ((R2() * 4) | 0), x1 = Math.max(x, xx), x2 = Math.min(x + w, xx + bw);
        if (x2 - x1 >= 1) P.r(x1, yy, x2 - x1, 3, A.shade(base, (R2() - 0.5) * 0.12 + (o.left ? 0.05 * (1 - (x1 - x) / w) : 0)));
        if (xx + bw < x + w) P.r(xx + bw, yy, 1, 3, A.shade(base, -0.32));
        xx += bw + 1; }
      P.r(x, yy + 3, w, 1, A.shade(base, -0.3));
    }
  }
  function extras(P, R2, x, y, w, h, o = {}) { // biome dressing on a stone face
    const K = CAS;
    if (K.moss) for (let k = 0; k < w * h / 40; k++) { const px = x + R2() * w, py = y + h - Math.pow(R2(), 1.8) * h; P.px(px, py, R2() < 0.5 ? '#4a8a30' : '#3a6a26'); if (R2() < 0.3) P.px(px, py - 1, '#5aa03a'); }
    if (K.lava) for (let k = 0; k < Math.max(1, w / 12); k++) { let px = x + 2 + R2() * (w - 4), py = y + h - 2; for (let s = 0; s < 4 + R2() * 6; s++) { P.px(px, py, R2() < 0.35 ? '#ffb040' : '#ff5a14'); px += (R2() - 0.5) * 2.4; py -= 1 + R2(); } }
    if (K.snow && o.top != null) { P.r(x, o.top, w, 2, '#f4faff'); for (let k = 0; k < w / 4; k++) P.px(x + R2() * w, o.top + 2, '#e4f0f8'); }
  }
  function castleSpr(kind, sd) {
    const K = CAS, R2 = A.rng(sd * 31 + biomeIdx * 7 + 5), fin = (c, o) => A.finish(c, Object.assign({ seed: sd + 3, noise: 0.05, grad: 0.1 }, o));
    if (kind === 'wall') { // one thin slice of the curtain wall seen from the front: the field-side merlon (or crenel), the walkway, the inner parapet
      const tall = sd % 2 === 0, [c, gg] = A.canvas(24, 36), P = A.pen(gg), walk = A.shade(K.stone, 0.1);
      bricks(P, R2, 0, 10, 24, 26, A.shade(K.stone, -0.06), { left: true });
      P.r(5, 4, 14, 6, walk); if (sd % 2) P.r(6, 9, 13, 1, A.shade(walk, -0.16)); if (sd % 3 === 0) P.r(6 + ((sd * 5) % 10), 4, 1, 5, A.shade(walk, -0.14)); // paving
      P.r(5, 4, 1, 6, A.shade(K.dark, -0.1)); // shadow of the parapet on the walkway
      if (tall) { P.r(0, 0, 5, 10, A.shade(K.stone, 0.04)); P.r(0, 0, 5, 2, K.light); P.r(4, 2, 1, 8, A.shade(K.stone, -0.25)); }
      else { P.r(0, 5, 5, 5, A.shade(K.stone, 0.02)); P.r(0, 5, 5, 1, K.light); }
      P.r(19, 6, 5, 4, A.shade(K.stone, -0.12)); P.r(19, 6, 5, 1, A.shade(K.light, -0.12));
      extras(P, R2, 0, 10, 24, 26, {});
      if (K.moss && sd % 3 === 2) { P.px(1, 9, '#4a8a30'); P.px(2, 9, '#5aa03a'); }
      if (K.snow) { P.r(0, tall ? 0 : 5, 5, 2, '#f4faff'); P.r(5, 4, 14, 1, '#eef6fc'); P.r(19, 6, 5, 1, '#f4faff'); }
      if (K.crystal && sd === 4) P.p([[1, tall ? 1 : 6], [2.5, tall ? -6 + 6 : 0], [4, tall ? 1 : 6]], '#d4f4ff');
      if (K.lava && sd === 3) { P.px(10, 6, '#ff8a2a'); P.px(11, 7, '#ffb040'); }
      if (K.skulls && sd === 1) { P.e(2.5, 7.5, 2.2, 2, '#e8dcc0'); P.px(1.6, 7.5, '#1a0808'); P.px(3.4, 7.5, '#1a0808'); }
      return fin(c, { grad: 0.06 });
    }
    if (kind === 'tower' || kind === 'turret') { // round tower, front view: plinth, cylinder body, machicolations, crenels or a cone roof
      const big = kind === 'tower', bw = big ? 30 : 18, bh = big ? 46 : 30, rh = CONE ? (big ? 28 : 18) : (big ? 9 : 7), w = bw + 10, h = bh + rh + 8;
      const [c, gg] = A.canvas(w, h), P = A.pen(gg), x0 = 5, y0 = h - bh;
      for (let x = 0; x < bw; x++) { const t = x / (bw - 1), f = 0.26 - t * 0.6 - (t < 0.08 ? 0.08 : 0); P.r(x0 + x, y0, 1, bh, A.shade(K.stone, f)); }
      for (let y = y0 + 3, row = 0; y < h - 5; y += 5, row++) { // curved courses and joints
        for (let x = 0; x < bw; x++) { const t = (x / (bw - 1)) * 2 - 1, cy = y + Math.round(Math.sqrt(Math.max(0, 1 - t * t)) * 1.5); P.px(x0 + x, cy, A.shade(K.stone, -0.3 - (t > 0 ? t * 0.25 : 0))); }
        for (let a = -1.35 + (row % 2) * 0.22; a < 1.4; a += 0.42) { const jx = x0 + Math.round((Math.sin(a) + 1) / 2 * (bw - 1)), t = (jx - x0) / (bw - 1) * 2 - 1, cy = y + Math.round(Math.sqrt(Math.max(0, 1 - t * t)) * 1.5);
          P.r(jx, cy + 1, 1, 4, A.shade(K.stone, -0.28 - (t > 0 ? t * 0.2 : 0))); }
      }
      // plinth (battered base)
      P.p([[x0 - 3, h], [x0 + bw + 3, h], [x0 + bw + 1, h - 6], [x0 - 1, h - 6]], A.shade(K.stone, -0.18)); P.r(x0 - 1, h - 6, bw + 2, 1, A.shade(K.light, -0.15));
      // machicolation band
      P.r(x0 - 2, y0 - 5, bw + 4, 5, A.shade(K.stone, 0.06)); P.r(x0 - 2, y0 - 5, bw + 4, 1, K.light);
      for (let x = x0 - 1; x < x0 + bw + 1; x += 4) P.r(x, y0 - 1, 2, 2, '#140c10');
      if (CONE) { // conical roof with tile rows and a finial
        const ry = y0 - 5, ax = x0 + bw / 2, top = ry - rh + 4;
        P.p([[x0 - 4, ry], [x0 + bw + 4, ry], [ax, top]], K.roof);
        P.p([[ax, top], [x0 + bw + 4, ry], [ax + 1, ry]], A.shade(K.roof, -0.3));
        P.p([[ax, top], [x0 - 4, ry], [x0 + 2, ry]], A.shade(K.roof, 0.18));
        for (let yy = top + 5; yy < ry; yy += 4) { const k = (yy - top) / (ry - top), hw = (bw / 2 + 4) * k; P.r(ax - hw, yy, hw * 2, 1, A.shade(K.roof, -0.38)); }
        P.r(x0 - 4, ry, bw + 8, 2, A.shade(K.roof, -0.45));
        P.r(ax - 0.5, top - 3, 1.5, 3, '#c8a040');
        if (K.snow) { P.p([[ax, top], [ax - 5, top + 8], [ax + 4, top + 7]], '#f4faff'); P.r(x0 - 4, ry - 1, bw + 8, 1, '#eef6fc'); }
        if (K.crystal) { P.p([[ax - 4, top + 9], [ax - 2, top + 1], [ax, top + 9]], '#d4f4ff'); }
      } else { // open crenellated top: the far rim and the tower floor behind the front merlons
        const ty = y0 - 5; P.e(x0 + bw / 2, ty - 1, bw / 2 + 2, 3, A.shade(K.dark, -0.35));
        for (let x = x0 - 2; x < x0 + bw + 2; x += 6) { P.r(x, ty - rh + 2, 4, rh - 2, A.shade(K.stone, 0.1 - (x - x0) / bw * 0.4)); P.r(x, ty - rh + 2, 4, 1, K.light); }
        if (K.snow) for (let x = x0 - 2; x < x0 + bw + 2; x += 6) P.r(x, ty - rh + 2, 4, 2, '#f4faff');
      }
      // window and arrow slits
      if (big) { const wx = x0 + bw / 2 - 2, wy = y0 + 7; P.r(wx, wy + 2, 4, 6, '#140c10'); P.e(wx + 2, wy + 2, 2, 2, '#140c10'); P.r(wx + 1, wy + 4, 2, 4, '#5a3a20'); P.px(wx + 1, wy + 4, '#ffb040'); P.px(wx + 2, wy + 5, '#ff8a2a'); }
      for (const t of big ? [0.22, 0.5, 0.78] : [0.5]) { const sx = x0 + Math.round(t * (bw - 1)); P.r(sx, y0 + (big ? 24 : 10), 1, 6, '#140c10'); }
      extras(P, R2, x0, y0, bw, bh, {});
      if (K.skulls && big) for (let k = 0; k < 3; k++) { const sx = x0 + 6 + k * 9, sy = h - 10; P.e(sx, sy, 2.4, 2.1, '#e8dcc0'); P.px(sx - 1, sy, '#1a0808'); P.px(sx + 1, sy, '#1a0808'); }
      if (K.spikes) for (let y = y0 + 6; y < h - 8; y += 8) { P.p([[x0, y], [x0 - 5, y + 1], [x0, y + 2]], '#2a2228'); }
      return fin(c, { noise: 0.06, grad: 0.12 });
    }
    if (kind === 'gate') { // gatehouse front: crenellated block, arched gate with a half-raised portcullis, banner above
      const [c, gg] = A.canvas(40, 50), P = A.pen(gg);
      bricks(P, R2, 0, 10, 40, 40, A.shade(K.stone, 0.04), { left: true });
      for (let x = 0; x < 40; x += 7) { P.r(x, 3, 5, 7, A.shade(K.stone, 0.1)); P.r(x, 3, 5, 1, K.light); }
      P.r(0, 10, 40, 1, K.light);
      const ax = 20, top = 24; // arch
      P.e(ax, top + 6, 10, 10, A.shade(K.light, -0.05)); P.r(ax - 10, top + 6, 20, 20, A.shade(K.light, -0.05)); // voussoirs
      for (let k = 0; k < 9; k++) { const a = Math.PI + k / 8 * Math.PI; P.px(ax + Math.cos(a) * 9.5, top + 6 + Math.sin(a) * 9.5, A.shade(K.stone, -0.35)); }
      P.e(ax, top + 6, 8, 8, '#0c0806'); P.r(ax - 8, top + 6, 16, 20, '#0c0806');
      for (let x = ax - 7; x <= ax + 7; x += 3) P.r(x, top - 1, 1, 15, K.gate === '#2a0c06' ? '#5a2a1a' : A.shade(K.gate, 0.15)); // portcullis bars (raised half way)
      for (let y = top + 2; y < top + 14; y += 4) P.r(ax - 7, y, 15, 1, A.shade(K.gate, 0.1));
      for (let x = ax - 7; x <= ax + 7; x += 3) P.p([[x - 0.5, top + 14], [x + 1.5, top + 14], [x + 0.5, top + 17]], A.shade(K.gate, 0.25));
      // banner above the arch
      P.r(ax - 5, 12, 10, 9, K.banner); P.p([[ax - 5, 21], [ax + 5, 21], [ax, 24]], K.banner); P.r(ax - 5, 12, 10, 1, '#c8a040');
      if (K.skulls) { P.e(ax, 16, 2.6, 2.4, '#e8dcc0'); P.px(ax - 1, 16, '#1a0808'); P.px(ax + 1, 16, '#1a0808'); } else { P.r(ax - 1, 15, 3, 3, '#ffd23a'); }
      extras(P, R2, 0, 10, 40, 40, { top: 3 });
      return fin(c, { noise: 0.05 });
    }
    if (kind === 'house') { // a small house inside the walls, peeking over: plastered/stone walls and a steep roof
      const [c, gg] = A.canvas(24, 26), P = A.pen(gg), wall = A.shade(K.stone, 0.18);
      P.r(3, 12, 18, 14, wall); P.r(3, 12, 18, 1, A.shade(wall, 0.2)); P.r(15, 12, 6, 14, A.shade(wall, -0.18));
      P.r(7, 16, 3, 4, '#140c10'); P.px(8, 17, sd % 2 ? '#ffb040' : '#3a2a20'); P.r(13, 19, 4, 7, A.shade(K.gate, -0.1));
      P.p([[0, 13], [12, 1], [24, 13]], K.roof); P.p([[12, 1], [24, 13], [13, 13]], A.shade(K.roof, -0.28));
      for (let y = 5; y < 13; y += 3) P.r(12 - (y - 1), y, (y - 1) * 2, 1, A.shade(K.roof, -0.36));
      P.r(16, 2, 3, 6, A.shade(K.stone, -0.1)); // chimney
      if (K.snow) { P.p([[2, 12], [12, 2], [22, 12], [12, 5]], '#f4faff'); }
      return fin(c, { noise: 0.06 });
    }
    if (kind === 'spikes') { // iron spikes / sharpened stakes in front of the wall
      const [c, gg] = A.canvas(14, 12), P = A.pen(gg), col = '#2a2228';
      P.l(2, 11, 12, 2, 1.6, col); P.l(2, 3, 12, 11, 1.6, col); P.p([[11, 1], [14, 0], [12.5, 3]], '#8a8288'); P.p([[11, 12], [14, 12], [12.5, 9]], '#8a8288');
      return fin(c, { noise: 0.05 });
    }
    return null;
  }
  // background behind the castle: the inner ward to the right of the wall, darker toward the wall (its shadow)
  const FORTJS = FORT && !!G.FortScenery; // the fortress is built in js/scenery_castle.js, like the bosses' castles (what follows is only the fallback without it)
  const castleBack = FORT && !FORTJS ? wide(`kb${STYLE}:${W}x${H}`, () => {
    const K = CAS, R2 = A.rng(77 + biomeIdx), x0 = WX + 24, [c, gg] = A.canvas(Math.max(8, W - x0), H), P = A.pen(gg), w = c.width;
    P.r(0, 0, w, H, A.shade(K.dark, -0.1));
    for (let y = 0; y < H; y += 6) for (let x = (y / 6) % 2 ? -4 : 0; x < w; x += 9) P.r(x + 1, y + 1, 7, 4, A.shade(K.dark, (R2() - 0.5) * 0.14 + 0.06));
    const gr = gg.createLinearGradient(0, 0, Math.min(w, 26), 0); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); gg.fillStyle = gr; gg.fillRect(0, 0, w, H);
    if (K.snow) for (let k = 0; k < w * H / 30; k++) P.px(R2() * w, R2() * H, '#e8f2fa');
    if (K.lava) for (let k = 0; k < 6; k++) { let px = 6 + R2() * (w - 8), py = R2() * H; for (let s = 0; s < 10; s++) { P.px(px, py, '#c8401a'); px += (R2() - 0.5) * 3; py += 1.5; } }
    return c;
  }) : null;
  function drawCastle(ctx, time) { // background part (before units): the inner ward and the wall's shadow on the ground in front
    ctx.drawImage(castleBack, WX + 24, 0);
    const gr = ctx.createLinearGradient(WX - 16, 0, WX + 2, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.28)'); ctx.fillStyle = gr; ctx.fillRect(WX - 16, 0, 18, H);
    if (CAS.lava) { ctx.globalAlpha = 0.14 + Math.sin(time * 2) * 0.06; ctx.fillStyle = '#ff5a1a'; ctx.fillRect(WX - 3, 0, 2, H); ctx.globalAlpha = 1; }
  }
  if (FORT && !FORTJS) {
    const GB = 160 + GY, TB = [52, 246 + DY].concat(H >= 330 ? [GB - 54 - GY * 0.5, GB + 46 + GY * 0.5] : []); // base y of gatehouse and towers
    const busy = (y) => Math.abs(y - GB) < 20 || TB.some((b) => y > b - 14 && y < b + 2);
    for (let y = -2, k = 0; y < H + 34; y += 6, k++) if (!busy(y)) castle.push({ k: 'wall', x: WX, y, sd: k % 6 });
    for (const b of TB) castle.push({ k: 'tower', x: WCX, y: b, sd: 1, flag: true });
    castle.push({ k: 'gate', x: WCX + 3, y: GB, sd: 1 }, { k: 'turret', x: WCX - 16, y: GB + 1, sd: 2 }, { k: 'turret', x: WCX + 22, y: GB + 1, sd: 3, flag: true }); // (both gate towers stand in front of the gatehouse, whole)
    if (CAS.torch || CAS.lava) castle.push({ k: 'torch', x: WCX - 10, y: GB + 2 }, { k: 'torch', x: WCX + 16, y: GB + 2 });
    if (CAS.spikes) for (let y = 70; y < H - 20; y += 22) if (Math.abs(y - GB) > 30) castle.push({ k: 'spikes', x: WX - 7, y, sd: 1 });
    for (let y = 26 + ((seed || 1) % 17), k = 0; y < H + 10; y += 64 + ((k * 23) % 20), k++) castle.push({ k: 'house', x: WX + 38 + (k % 2) * 6 + Math.min(DX, 40) * ((k % 3) / 3), y, sd: k % 3 });
    if (DX >= 30) for (let y = 60, k = 0; y < H; y += 80, k++) castle.push({ k: 'house', x: WX + 62 + (k % 2) * 8, y: y + 20, sd: (k + 1) % 3 });
  }
  function drawCastlePiece(ctx, pc, time) {
    if (pc.k === 'torch') {
      ctx.fillStyle = '#2a1a10'; ctx.fillRect(pc.x, pc.y - 22, 2, 8); ctx.fillStyle = '#4a3a30'; ctx.fillRect(pc.x - 1, pc.y - 24, 4, 2);
      glow(ctx, pc.x + 1, pc.y - 27, 16, 0.3); flame(ctx, pc.x + 1, pc.y - 24, 0.6, time, pc.x); return;
    }
    const im = csprite(pc.k, pc.sd || 1); if (!im) return;
    const left = pc.k === 'wall' ? pc.x : (pc.x - im.width / 2) | 0, top = (pc.y - im.height) | 0;
    if (pc.k !== 'wall') { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(pc.x + 4, pc.y - 1, im.width * 0.5, 3, 0, 0, 7); ctx.fill(); }
    ctx.drawImage(im, left, top);
    if (pc.flag) { // pennant on the roof (or the battlements), waving
      const fx = pc.x, fy = top + (CONE ? 2 : 4);
      ctx.fillStyle = '#2a1a10'; ctx.fillRect(fx, fy - 12, 1, 12);
      const wd = T.windAt(time), dd = wd < 0 ? -1 : 1, st = Math.min(1.4, Math.abs(wd));
      for (let i = 0; i < 8; i++) { ctx.fillStyle = i < 2 ? A.shade(CAS.banner, -0.25) : CAS.banner; ctx.fillRect(dd > 0 ? fx + 1 + i : fx - 1 - i, (fy - 12 + Math.sin(time * 3 + 2.5 * T.windDir * T.windDrift(time) - i * 0.7 + pc.y) * (0.6 + st * 0.7)) | 0, 1, 4 - (i >> 1)); }
    }
  }


  // the water's own spots at least r px from any shore
  let midPts = null, glintPts = null; const inner = (r) => { const out = []; for (let k = 0; k < waterPts.length; k += 2) { const x = waterPts[k], y = waterPts[k + 1]; let ok = true; for (let j = 0; j < 12 && ok; j++) { const a = j * Math.PI / 6, xx = Math.round(x + Math.cos(a) * r), yy = Math.round(y + Math.sin(a) * r); ok = xx >= 0 && yy >= 0 && xx < W && yy < H && !!wm[yy * W + xx]; } if (ok) out.push(x, y); } return out; };
  // ---------- living water: reeds, lotus, frogs, dragonflies / floes / lava bubbles / cave fish / soul wisps ----------
  const wdecoCv = (wf.stones.length || wf.floes.length) ? wide(`w${KEY}`, () => {
    const [c, gg] = A.canvas(W, H), P = A.pen(gg);
    for (const [x, y, r] of wf.stones) { P.e(x, y, r, r * 0.72, STYLE === 'lush' ? '#7a7a72' : '#4a4c56'); P.e(x - r * 0.3, y - r * 0.3, r * 0.5, r * 0.3, STYLE === 'lush' ? '#a8a89e' : '#6a6c78'); }
    for (const [x, y, w, h, q] of wf.floes) { const pts = []; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; pts.push([x + Math.cos(a) * w * (0.75 + ((q * 97 + i * 31) % 10) / 30), y + Math.sin(a) * h * (0.75 + ((q * 53 + i * 17) % 10) / 30)]); } P.p(pts, '#eef8ff'); P.e(x - w * 0.2, y - h * 0.3, w * 0.4, h * 0.3, '#ffffff'); }
    return A.finish(c, { seed: 5, noise: 0.06, grad: 0 });
  }) : null;
  const frogs = [];
  if (STYLE === 'lush' && wf.pads.length > 1) {
    const FR2 = A.rng((seed || 1) + 404), n = Math.min(4, 1 + (wf.pads.length / 5) | 0);
    for (let i = 0; i < n; i++) { const route = [(i * 5) % wf.pads.length];
      while (route.length < 5) { const cur = wf.pads[route[route.length - 1]]; let best = -1, bd = 42;
        wf.pads.forEach((pd, j) => { if (route.includes(j)) return; const d = Math.hypot(pd[0] - cur[0], pd[1] - cur[1]); if (d < bd) { bd = d; best = j; } });
        if (best < 0) break; route.push(best); }
      frogs.push({ route, period: 3.5 + FR2() * 3.5, off: FR2() * 10, croak: FR2() * 3 }); }
  }
  const reedCol = LAND.reeds || (ECTO ? ['#a89e82', '#cfc6aa', '#ece4cc'] : STYLE === 'styx' ? ['#26302a', '#34443a', '#4a5e50'] : STYLE === 'cobble' ? ['#4a5650', '#5e6c64', '#7a8a80'] : ['#2a541c', '#3a7226', '#4e8e32']);
  function drawFrog(ctx, x, y, f, hop, croak) {
    const lift = hop >= 0 ? Math.sin(hop * Math.PI) * 8 : 0, fx = Math.round(x), fy = Math.round(y - lift);
    if (hop >= 0) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(fx - 2, Math.round(y), 5, 1); }
    ctx.fillStyle = '#245a1a'; ctx.fillRect(fx - 3, fy - 2, 6, 3);                       // body
    ctx.fillStyle = '#3f8a2e'; ctx.fillRect(fx - 2, fy - 3, 4, 1); ctx.fillRect(fx - 3, fy - 2, 5, 1);
    ctx.fillStyle = '#c8d878'; ctx.fillRect(fx - 2 + (f > 0 ? 1 : 0), fy, 3, 1);           // belly
    ctx.fillStyle = '#5aaa3a'; ctx.fillRect(fx - 3 + (f > 0 ? 2 : 0), fy - 4, 2, 1); ctx.fillRect(fx + (f > 0 ? 2 : -1), fy - 4, 2, 1); // eye bumps
    ctx.fillStyle = '#101010'; ctx.fillRect(fx + (f > 0 ? 0 : -2), fy - 4, 1, 1); ctx.fillRect(fx + (f > 0 ? 3 : 0), fy - 4, 1, 1);
    if (hop >= 0) { ctx.fillStyle = '#245a1a'; ctx.fillRect(fx - f * 4 - 1, fy, 2, 1); ctx.fillRect(fx - f * 5 - 1, fy + 1, 2, 1); }
    else { ctx.fillStyle = '#1e4a16'; ctx.fillRect(fx - 4, fy, 2, 1); ctx.fillRect(fx + 2, fy, 2, 1); }
    if (croak) { ctx.fillStyle = '#e8f0a0'; ctx.beginPath(); ctx.arc(fx + f * 2.5, fy - 0.5, 1.8, 0, 7); ctx.fill(); }
  }
  const LIVE = { W, H, DX, DY, seed, T, wf, WTYPE, waterPts, glow, flame, FORT, kept: wide, A }; // (what the land's own live painters are given)
  function drawWater(ctx, time) {
    if (wdecoCv) G.Kept.layer(ctx, wdecoCv); if (LAND.low) LAND.low(ctx, time, LIVE);
    for (const [x, y, h, cat, ph] of wf.reeds) { // swaying reeds / cattails
      if (ECTO && ph > 3.1) continue;
      const sw = Math.sin(time * 1.4 + ph) * 1.3, sq = Math.round(sw * 7) / 7, hq = Math.round(h); // (its stalks: a kept picture for each lean, a seventh of a pixel apart)
      G.Kept.pic(ctx, 'reed' + hq + 'l' + Math.round(sw * 7) + reedCol[0], x, y, [-5, -hq - 1, 5, 1], (g2) => { g2.lineWidth = 1; for (let k = 0; k < 3; k++) { g2.strokeStyle = reedCol[k]; g2.beginPath(); g2.moveTo(k - 1, 0); g2.lineTo((k - 1) * 1.6 + sq * (0.6 + k * 0.2), -hq * (0.62 + k * 0.17)); g2.stroke(); } });
      if (ECTO) { // bone reeds (half as many as rushes): knuckled stalks topped with a knob of bone
        for (let j = 3; j < h * 0.8; j += 3) { ctx.fillStyle = '#8a8068'; ctx.fillRect(Math.round(x - 1 + sw * j / h), Math.round(y - j), 3, 1); }
        if (cat) { ctx.fillStyle = '#efe8d4'; ctx.fillRect(Math.round(x + sw - 1), Math.round(y - h - 2), 3, 3); ctx.fillStyle = '#6a6250'; ctx.fillRect(Math.round(x + sw), Math.round(y - h - 1), 1, 1); }
        continue; }
      if (cat && STYLE !== 'cobble') { ctx.fillStyle = STYLE === 'styx' ? '#3a2e3e' : '#5a3a1e'; ctx.fillRect(Math.round(x + sw), Math.round(y - h - 3), 2, 4); ctx.fillStyle = STYLE === 'styx' ? '#6a5a70' : '#8a6038'; ctx.fillRect(Math.round(x + sw), Math.round(y - h - 3), 1, 1); }
    }
    if (STYLE === 'lush') {
      for (const [x, y, r, fl] of wf.pads) if (fl) { // lotus flowers bobbing on the pads
        const bx = Math.round(x + 0.5), by = Math.round(y - 1 + Math.sin(time * 1.2 + x) * 0.5), pet = fl === 1 ? '#f4a0c8' : '#f8f4f0', dk = fl === 1 ? '#d070a0' : '#d8d0c8';
        ctx.fillStyle = dk; ctx.fillRect(bx - 2, by, 5, 1); ctx.fillStyle = pet; ctx.fillRect(bx - 1, by - 1, 3, 1); ctx.fillRect(bx - 2, by - 1, 1, 1); ctx.fillRect(bx + 2, by - 1, 1, 1); ctx.fillRect(bx, by - 2, 1, 1);
        ctx.fillStyle = '#ffd23a'; ctx.fillRect(bx, by - 1, 1, 1);
      }
      frogs.forEach((fr, i) => { // frogs sit on pads, croak, and hop to a neighbouring pad
        const L = fr.route.length, cyc = time / fr.period + fr.off, ci = Math.floor(cyc), ph = cyc - ci, hf = 0.12;
        const at = (k) => { if (L < 2) return fr.route[0]; const P = 2 * L - 2, m = ((k % P) + P) % P; return fr.route[m < L ? m : P - m]; };
        const A0 = wf.pads[at(ci)], A1 = wf.pads[at(ci + 1)] || A0; if (!A0) return; const f = A1[0] >= A0[0] ? 1 : -1;
        if (ph < 1 - hf || L < 2) drawFrog(ctx, A0[0], A0[1], f, -1, ((time + fr.croak) % 3.2) < 0.35);
        else { const h = (ph - (1 - hf)) / hf; drawFrog(ctx, A0[0] + (A1[0] - A0[0]) * h, A0[1] + (A1[1] - A0[1]) * h, f, h, false); }
      });
      for (let k = 0; k < Math.min(2, wf.pools.length * 2); k++) { const pl = wf.pools[k % wf.pools.length]; // dragonflies
        const x = pl[0] + Math.sin(time * 0.9 + k * 3) * pl[2] * 0.8 + Math.sin(time * 4.1 + k) * 3, y = pl[1] - 8 + Math.sin(time * 1.3 + k * 2) * pl[3] * 0.6;
        ctx.fillStyle = '#2a6ad8'; ctx.fillRect(x | 0, y | 0, 3, 1); ctx.fillStyle = (time * 30 | 0) % 2 ? 'rgba(220,240,255,0.8)' : 'rgba(220,240,255,0.35)'; ctx.fillRect((x | 0) + 1, (y | 0) - 1, 1, 1); ctx.fillRect((x | 0) + 1, (y | 0) + 1, 1, 1); }
    }
    if (WTYPE === 'lava' && waterPts.length) { // bubbles that swell and pop (well inside the pools: nothing swells on the crust or the bank), sparks rising off the surface
      const np = waterPts.length >> 1, dp = midPts || (midPts = inner(6)), nd = dp.length >> 1;
      if (nd) for (let k = 0; k < 14; k++) { const q = ((k * 977) % nd) * 2, bx = dp[q], by = dp[q + 1], ph = (time * 0.55 + k * 0.37) % 1;
        if (ph < 0.8) { const r = 0.6 + ph / 0.8 * 1.8; ctx.fillStyle = '#ff9a2a'; ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill(); ctx.fillStyle = '#ffe080'; ctx.fillRect(bx - 1, (by - r) | 0, 1, 1); }
        else { const r = 1 + (ph - 0.8) * 14; G.Kept.oval(ctx, bx, by, r, r, '#ffe080', (1 - ph) * 5, 1); } }
      for (let k = 0; k < 18; k++) { const q = ((k * 613) % np) * 2, ph = (time * 0.4 + k * 0.29) % 1; ctx.globalAlpha = 1 - ph; ctx.fillStyle = k % 2 ? '#ffcf60' : '#ff7a2a';
        ctx.fillRect((waterPts[q] + Math.sin(time * 2 + k) * 2) | 0, (waterPts[q + 1] - ph * 28) | 0, 1, 1); }
      ctx.globalAlpha = 1;
    }
    if (STYLE === 'cobble') { // cave fish under the surface and glowing larvae on the banks
      wf.pools.forEach((pl, i) => { for (let k = 0; k < 2; k++) { const a = time * (0.5 + k * 0.2) * (i % 2 ? -1 : 1) + k * Math.PI, x = pl[0] + Math.cos(a) * pl[2] * 0.55, y = pl[1] + Math.sin(a) * pl[3] * 0.45;
        ctx.globalAlpha = 0.6; ctx.fillStyle = '#0e1a26'; ctx.beginPath(); ctx.ellipse(x, y, 2.6, 1, 0, 0, 7); ctx.fill(); ctx.fillRect((x + (Math.sin(a) > 0 ? 2 : -4)) | 0, (y - 1) | 0, 2, 2); } });
      ctx.globalAlpha = 1;
      wf.reeds.forEach(([x, y], k) => { if (k % 2) return; const a = 0.5 + 0.5 * Math.sin(time * 2 + k * 1.7); ctx.globalAlpha = a * 0.35; ctx.fillStyle = '#8af0ff'; ctx.fillRect(x - 1, y - 3, 3, 3); ctx.globalAlpha = a; ctx.fillRect(x, y - 2, 1, 1); });
      ctx.globalAlpha = 1;
    }
    if (ECTO && G.Sea && G.Sea.soulSea) wf.pools.forEach((pl, i) => { const [cx, cy, rx, ry] = pl;
      ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.8, ry * 0.74, 0, 0, 7); ctx.clip(); G.Sea.soulSea(ctx, time, cx - rx, cy - ry, cx + rx, cy + ry, 31 + i * 7, 1); ctx.restore();
      for (let k = 0; k < 5; k++) { // candles adrift on the slime, their flames guttering
        const a = k * 1.26 + i + time * 0.03, x = cx + Math.cos(a) * rx * (0.35 + 0.3 * ((k * 37) % 5) / 5), y = cy + Math.sin(a) * ry * (0.3 + 0.25 * ((k * 53) % 5) / 5) + Math.sin(time * 1.1 + k) * 0.6, X = Math.round(x), Y = Math.round(y);
        glow(ctx, X + 0.5, Y - 5, 7, 0.22 + 0.08 * Math.sin(time * 9 + k * 3), '255,220,140');
        ctx.fillStyle = 'rgba(10,40,30,0.5)'; ctx.fillRect(X - 2, Y + 1, 5, 1); ctx.fillStyle = '#d8d0b8'; ctx.fillRect(X - 1, Y - 3, 3, 4); ctx.fillStyle = '#f4eedc'; ctx.fillRect(X - 1, Y - 3, 1, 3);
        const fl = Math.sin(time * 11 + k * 2) > 0 ? 1 : 0; ctx.fillStyle = '#ffb83a'; ctx.fillRect(X, Y - 5 - fl, 1, 2); ctx.fillStyle = '#fff4b0'; ctx.fillRect(X, Y - 4, 1, 1); } });
    if (STYLE === 'styx') wf.pools.forEach((pl) => { for (let k = 0; k < 4; k++) { // drifting soul wisps
      const x = pl[0] + Math.sin(time * 0.3 + k * 1.7) * pl[2] * 0.7, y = pl[1] + Math.cos(time * 0.4 + k * 2.3) * pl[3] * 0.5 - 4;
      glow(ctx, x, y, 9, 0.18 + 0.08 * Math.sin(time * 2 + k), '110,255,170'); ctx.fillStyle = '#c8ffe0'; ctx.fillRect(x | 0, y | 0, 1, 2); } });
  }

  // ---------- ground pass ----------
  const NOFIRE = []; let putAt = -1;
  T.drawGround = (ctx, time) => { { const e = G.fields.get(T); if (e) { e[0] = performance.now(); e[1] = G.scene; } else G.fields.set(T, [performance.now(), G.scene]); } G.Kept.begin(ctx);
    if (dirty && !(time - putAt < 0.03 && time >= putAt)) { g.putImageData(img, 0, 0); dirty = false; putAt = time; } // (some thirty times a second at most: the whole of it goes to the graphics chip again each time)
    ctx.drawImage(cv, 0, 0);
    // glowing cracks breathe
    if (glowPts.length) {
      ctx.fillStyle = PAL.hot;
      for (let b = 0; b < 4; b++) {
        ctx.globalAlpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * 2.2 + b * 1.7));
        for (let k = b * 2; k < glowPts.length; k += 8) ctx.fillRect(glowPts[k], glowPts[k + 1], 1, 1);
      }
      ctx.globalAlpha = 1;
    }
    // water shimmer / lava bubbles / ice glints
    if (waterPts.length) {
      ctx.fillStyle = WTYPE === 'lava' ? '#ffe080' : ECTO ? '#c8ffe4' : '#ffffff';
      const gp = glintPts || (glintPts = inner(3));
      for (let k = 0; k < gp.length; k += 2) {
        const ph = (time * (WTYPE === 'lava' ? 0.5 : 0.35) + k * 0.6180339) % 1;
        if (ph < 0.1) { ctx.globalAlpha = 1 - ph * 10; ctx.fillRect(gp[k], gp[k + 1], WTYPE === 'ice' ? 1 : 2, 1); }
      }
      ctx.globalAlpha = 1;
    }
    drawWater(ctx, time);
    if (STYLE === 'lush') topGrass(ctx, time); else G.Kept.layer(ctx, backCv); // far silhouettes behind the tree line
    // props and tree lines together, back to front by base y, so a trunk never paints over a bush standing in front of it
    farStrip(ctx, time);
    const items = orderOf(ORDER);
    for (const o of items) {
      if (o.sp) { if (o.fallen) continue; const w = o.burnt ? 7 : Math.max(8, (treeImg(o).width || 30) * 0.34); G.Kept.oval(ctx, o.x + 5, o.y - 1, w, o.burnt ? 2.5 : 4.5, SHADOW); }
      else { propImg(o); G.Kept.oval(ctx, o.x + 2, o.y - 0.5, o.img.width * 0.42, 2, SHADOW); }
    }
    // burning ground cells are merged into the same back-to-front pass, so flames behind a tree stay behind it
    const fl = burning.size ? Array.from(burning).sort((p, q) => p - q) : NOFIRE; let fi = 0;
    const flameCell = (i) => { const x = (i % CW) * CS, y = ((i / CW) | 0) * CS, f = Math.min(1, fire[i]), k = (time * 12 + i * 7.3) % 3 | 0;
      ctx.fillStyle = '#ff5a14'; ctx.fillRect(x, y + 1 - k, CS, 3 + k * f);
      ctx.fillStyle = '#ffb02a'; ctx.fillRect(x + 1, y + 1 - k, 2, 2 + k);
      if ((i + k) % 3 === 0) { ctx.fillStyle = '#fff0a0'; ctx.fillRect(x + 1, y - k, 1, 1); } };
    const flamesTo = (yLim) => { while (fi < fl.length && ((fl[fi] / CW) | 0) * CS + CS <= yLim) flameCell(fl[fi++]); };
    const wv = T.windAt(time), aw = Math.abs(wv);
    const bend = (amp, ph) => (wv * (0.78 + 0.22 * Math.sin(time * 1.7 + ph)) + Math.sin(time * 1.2 + ph) * 0.5 * Math.max(0.55, aw)) * amp; // lean with the wind and keep swaying on top of it
    for (const o of items) {
      flamesTo(o.y);
      if (!o.sp) {
        const kk = (!o.burnt && SWAYK[o.kind] ? bend(SWAYK[o.kind], o.x * 0.21) : 0) + rusK(o, time), jx = rusX(o, time); // (rus: an ambusher pushing through it)
        if (Math.abs(kk) > 0.004) { ctx.save(); ctx.translate((o.x | 0) + jx, o.y | 0); ctx.transform(1, 0, -kk, 1, 0, 0); ctx.drawImage(seat(o, o.img), -(o.img.width >> 1) - SX, -o.img.height); ctx.restore(); }
        else ctx.drawImage(seat(o, o.img), ((o.x - o.img.width / 2) | 0) - SX + jx, (o.y - o.img.height) | 0);
        continue;
      }
      const t = o;
      if (t.fallen) { const im = logImg(t); ctx.drawImage(im, (t.x - im.width / 2) | 0, (t.y - im.height + 2) | 0); continue; }
      const im = treeImg(t), kt = (STANDS.test(t.sp) ? 0 : bend(t.burnt ? 0.03 : 0.075, t.x * 0.13)) + rusK(t, time); // crowns sway, roots stay put (giant mushrooms stand stiff and stay symmetric)
      ctx.save(); ctx.translate((t.x | 0) + rusX(t, time), t.y | 0); ctx.transform(1, 0, -kt, 1, 0, 0); if (t.flip) ctx.scale(-1, 1); ctx.drawImage(seat(t, im), -(im.width >> 1) - SX, -im.height); ctx.restore();
      if (GLOWSP[t.sp] && !t.burnt) glow(ctx, t.x, t.y - im.height * 0.62, Math.max(10, im.width * 0.5), 0.16 + 0.05 * Math.sin(time * 1.6 + t.x), GLOWSP[t.sp]);
      if (t.burning) for (let k = 0; k < 6; k++) { const fx = t.x - 12 + ((k * 37 + time * 40) % 24), fy = t.y - 20 - ((k * 13 + time * 30) % 26);
        ctx.fillStyle = k % 2 ? '#ff6a1a' : '#ffc040'; ctx.fillRect(fx | 0, fy | 0, 3, 4); }
    }
    if (LAND.on) LAND.on(ctx, time, LIVE); // (what lives on the things that stand there: flames, birds; still under everybody)
    G.Kept.layer(ctx, shadeCv); // depth: darker toward the top and bottom edges
    if (FORT && !FORTJS) drawCastle(ctx, time);
    if (SCN && SCN.back) SCN.back(ctx, time); // the enemy's side: trodden ground, a castle's yard (js/scenery.js)
    while (fi < fl.length) flameCell(fl[fi++]); // flames in front of every tree
  };
  // Trees and props are painted with the ground, under everything that moves. Anything standing BEHIND one (a unit, a
  // bunny coming in at the bottom edge) would then show on top of it; so each tree / prop that has something behind it
  // is drawn again in the y-sorted pass at its own base y, with the ground's edge shading baked in so the two copies
  // match exactly. actors: [{ x0, x1, y0, y1, y }] in field space (y = its sort y; flyers sort high and stay on top).
  const shadedTrees = new WeakMap();
  const shaded = (o, im, ox, oy) => { const e = shadedTrees.get(o); if (e && e.im === im) return e.c;
    const [c, g] = A.canvas(im.width, im.height); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; if (o.sp && GLOWSP[o.sp] && !o.burnt) { const w = im.width - 2 * SX; glow(g, im.width / 2, im.height * 0.38, Math.max(10, w * 0.5), 0.16, GLOWSP[o.sp]); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; } /* (the light it stands in) */ g.drawImage(shadeCv, Math.max(0, Math.min(W - im.width, Math.round(ox))), Math.round(oy), im.width, im.height, 0, 0, im.width, im.height); /* (kept inside the field: the shade is the same all along it, and past its end there is none to take) */
    shadedTrees.set(o, { im, c }); stood.add(o); return c; };
  // (a field that has been left: the pictures of what stands on it are emptied a few at a time, not all at once in the middle of the next battle. Should it be shown again they are made anew)
  T.rest = () => { for (const o of stood) { if (o._seat) { G.letGoSoon(o._seat); o._seat = o._seatOf = null; } const e = shadedTrees.get(o); if (e) { G.letGoSoon(e.c); shadedTrees.delete(o); } } stood.clear(); };
  // from the back to the front: the same list as long as the same things stand in the same places (it was made and sorted anew twice a picture)
  const orderOf = (C) => { let n = 0, ok = true; const S = C.s, Y = C.y, D9 = T.decor; for (let k = 0; k < 2; k++) { const L = k ? T.trees : D9; for (let i = 0; i < L.length; i++) { const o = L[i]; if (k && onStrip(o)) continue; if (S[n] !== o || Y[n] !== o.y) { S[n] = o; Y[n] = o.y; ok = false; } n++; } } if (ok && C.n === n) return C.o; C.n = S.length = Y.length = n; return (C.o = S.slice().sort((p, q) => p.y - q.y)); }, ORDER = { s: [], y: [], n: -1, o: [] };
  const occDraw = (o, im, sc, kk, jx) => (ctx) => { if (Math.abs(kk) > 0.004) { ctx.save(); ctx.translate((o.x | 0) + jx, o.y | 0); ctx.transform(1, 0, -kk, 1, 0, 0); ctx.drawImage(sc, -(im.width >> 1) - SX, -im.height); ctx.restore(); } else ctx.drawImage(sc, ((o.x - im.width / 2) | 0) - SX + jx, (o.y - im.height) | 0); },
    occLog = (im, x0, y0) => (ctx) => ctx.drawImage(im, x0, y0), occTree = (t, im, sc, kt, jx) => (ctx) => { ctx.save(); ctx.translate((t.x | 0) + jx, t.y | 0); ctx.transform(1, 0, -kt, 1, 0, 0); if (t.flip) ctx.scale(-1, 1); ctx.drawImage(sc, -(im.width >> 1) - SX, -im.height); ctx.restore(); };
  T.occluders = (time, actors) => {
    const out = []; actors = actors || [];
    // where fences, walls and buildings stand (both edges of the field), every tree and prop is sorted in with them: one growing in
    // front of a palisade or a castle's foot hides that part of it
    const zL = T.camp === false || T.campX == null ? -1e9 : T.campX + 22, zR = T.wallX != null ? T.wallX - 34 : scnPieces.length || castle.length ? W - 90 : 1e9, zone = (x0, x1) => x0 < zL || x1 > zR;
    const wv = T.windAt(time), aw = Math.abs(wv), bend = (amp, ph) => (wv * (0.78 + 0.22 * Math.sin(time * 1.7 + ph)) + Math.sin(time * 1.2 + ph) * 0.5 * Math.max(0.55, aw)) * amp;
    let CAP = 0; const behind = (x0, x1, y0, y1, by, c0, c1) => { let hid = false; CAP = by; for (let i = 0; i < actors.length; i++) { const a = actors[i]; if (a.y < by && a.x1 > x0 && a.x0 < x1 && a.y1 > y0 && a.y0 < y1) { if (!a.fore || !a.fore(x0, x1, c0, c1, by)) hid = true; else if (a.y - 0.01 < CAP) CAP = a.y - 0.01; } } return hid; }; // (fore: it stands in front all the same, its front foot being nearer than that: js/fx.js G.Fore. CAP: painted again, the thing goes behind it)
    // from the back to the front, in the order of the ground pass. One that is painted again would lie over whatever stands in FRONT of it as well: each tree and prop
    // that reaches into it from nearer is painted again too, and so on forward (tops: how far each one's picture goes, leaning as it leans at this moment)
    const again = [], covers = (x0, x1, y0, y1) => { for (let i = 0; i < again.length; i++) { const b = again[i]; if (b[1] > x0 && b[0] < x1 && b[3] > y0 && b[2] < y1) return true; } return false; };
    for (const o of orderOf(ORDER)) {
      if (!o.sp) { if (!o.img) propImg(o); const im = o.img; if (!im || im.height < 5) continue; // (flat bits on the ground never hide anyone)
        const x0 = o.x - im.width / 2, y0 = o.y - im.height, kk = (!o.burnt && SWAYK[o.kind] ? bend(SWAYK[o.kind], o.x * 0.21) : 0) + rusK(o, time), jx = rusX(o, time), tip = kk * im.height, L = x0 + jx + Math.min(0, tip) - 1, Rt = x0 + im.width + jx + Math.max(0, tip) + 1;
        if (!behind(x0, x0 + im.width, y0, o.y, o.y, x0, x0 + im.width) && !zone(x0, x0 + im.width) && !covers(L, Rt, y0, o.y)) continue; const at = CAP; again.push([L, Rt, y0, o.y]);
        const sc = shaded(o, seat(o, im), x0 - SX, y0);
        out.push({ y: at, draw: occDraw(o, im, sc, kk, jx) }); continue; }
      const t = o; if (t.fallen) { const im = logImg(t), x0 = (t.x - im.width / 2) | 0, y0 = (t.y - im.height + 2) | 0; if (covers(x0, x0 + im.width, y0, t.y + 2)) { again.push([x0, x0 + im.width, y0, t.y + 2]); out.push({ y: t.y, draw: occLog(im, x0, y0) }); } continue; }
      const im = treeImg(t); if (!im || !im.width) continue;
      const x0 = t.x - im.width / 2 - 4, y0 = t.y - im.height, kt = (STANDS.test(t.sp) ? 0 : bend(t.burnt ? 0.03 : 0.075, t.x * 0.13)) + rusK(t, time), jx = rusX(t, time), tip = kt * im.height, L = x0 + 3 + jx + Math.min(0, tip), Rt = x0 + im.width + 5 + jx + Math.max(0, tip);
      const ft = Math.max(4, im.width * 0.16); if (!behind(x0, x0 + im.width + 8, y0, t.y, t.y, t.x - ft, t.x + ft) && !zone(x0, x0 + im.width + 8) && !covers(L, Rt, y0, t.y)) continue; const at = CAP; again.push([L, Rt, y0, t.y]);
      const sc = shaded(t, seat(t, im), t.x - (im.width >> 1) - SX, y0);
      out.push({ y: at, draw: occTree(t, im, sc, kt, jx) }); }
    return out;
  };
  // camp pieces are y-sorted together with the units
  // the enemy's side of the field (their camp, a beast den, the boss's castle: js/scenery.js), y-sorted with the units like ours
  const SCE = { A, STYLE, SNOWY, W, H, DX, DY, seed, biomeIdx, glow, flame, dirt: (BED && LAND.earth) || B.dirt || '#6a4a2e', bed: BED, scene: opts.scene };
  const SCN = FORTJS ? G.FortScenery(T, SCE) : !FORT && opts.scene && G.EnemyScenery ? G.EnemyScenery(T, SCE) : null;
  if (SCN) {
    T.sceneSolids = SCN.solids || null; const cl = SCN.clear; if (SCN.wallX != null) T.wallX = SCN.wallX; T.baseAt = SCN.baseAt ? SCN.baseAt(T) : T.wallX != null ? () => T.wallX : null; // (a den's cliff bounds the field like the fortress wall)
    if (cl) { const inC = (o) => o.x > cl.x0 && o.y > cl.y0 && o.y < cl.y1; T.decor = T.decor.filter((o) => !inC(o)); T.trees = T.trees.filter((t) => !(cl.trees != null ? t.x > cl.trees : inC(t))); }
  }
  const scnPieces = SCN && SCN.pieces ? SCN.pieces : [];
  const envOf = (pc) => { if (pc.env) return pc.env; const im = pc.k === 'fire' ? cimg('firering', 1) : pc.k === 'banner' || pc.k === 'torch' ? null : cimg(pc.k, pc.sd || 1), w = im ? im.width / 2 : 2; return (pc.env = [pc.x - w, pc.x + w, pc.y - (im ? im.height : pc.k === 'torch' ? 16 : 36)]); }; // (from where to where it stands, and its top: js/fx.js G.Fore)
  T.drawables = (time) => scnPieces.map((pc) => ({ y: pc.y, env: pc.env, draw: (ctx) => pc.draw(ctx, time) })).concat(camp.map((pc) => ({ y: pc.y, env: envOf(pc), draw: (ctx) => drawCamp(ctx, pc, time) }))).concat(castle.map((pc) => ({ y: pc.y, draw: (ctx) => drawCastlePiece(ctx, pc, time) })));

  // ---------- ambience over everything: light shafts, mist, particles, foreground, vignette ----------
  const AR = A.rng((seed || 1) + 99), NPART = 64, px_ = new Float32Array(NPART), py_ = new Float32Array(NPART), ps_ = new Float32Array(NPART);
  for (let i = 0; i < NPART; i++) { px_[i] = AR(); py_[i] = AR(); ps_[i] = AR(); }
  const vigCv = wide(`v${STYLE}:${W}x${H}`, () => { const [c, gg] = A.canvas(W, H), gr = gg.createRadialGradient(W / 2, H / 2, 150 * W / 640, W / 2, H / 2, 380 * W / 640);
    if (LAND.vig) { gr.addColorStop(0, `rgba(${LAND.vig[0]},0)`); gr.addColorStop(1, `rgba(${LAND.vig[0]},${LAND.vig[1]})`); } else gr.addColorStop(0, 'rgba(0,0,0,0)'), gr.addColorStop(1, `rgba(0,0,0,${LAND.shade ? LAND.shade[2] : CAVE ? 0.55 : STYLE === 'lush' ? 0.3 : 0.42})`); gg.fillStyle = gr; gg.fillRect(0, 0, W, H); return c; });
  const fgCv = wide(`g${STYLE}:${seed}:${W}`, () => { const [c, gg] = A.canvas(W, 16), P = A.pen(gg), Rr = A.rng((seed || 1) + 3);
    if (STYLE === 'lush') for (let x = 0; x < W; x += 2) { const h = 3 + Rr() * 10; P.l(x, 16, x + (Rr() - 0.5) * 4, 16 - h, 1.4, Rr() < 0.5 ? '#163e12' : '#1e5018'); if (Rr() < 0.1) P.e(x, 16 - h, 1.2, 1, '#2e6a22'); }
    else if (LAND.fore) LAND.fore({ A, c, gg, P, Rr, W, FR });
    else if (SNOWY) { for (let x = -8; x < W + 8; x += 10 + Rr() * 10) P.e(x, 16, 12 + Rr() * 8, 5 + Rr() * 4, '#dfeaf2'); for (let x = 0; x < W; x += 3) if (Rr() < 0.3) P.px(x, 12 + Rr() * 3, '#ffffff'); }
    else for (let x = -6; x < W + 6; x += 8 + Rr() * 12) P.e(x, 17, 6 + Rr() * 7, 3 + Rr() * 5, FR[0]);
    return c; });
  T.drawAmbient = (ctx, time) => { G.Kept.begin(ctx);
    if (STYLE === 'lush') { // god rays through the canopy
      for (let k = 0; k < 3; k++) { const x0 = 110 + k * 200 + Math.sin(time * 0.15 + k * 2) * 14, w = 22 + k * 6;
        ctx.globalAlpha = 0.05 + 0.02 * Math.sin(time * 0.6 + k); G.Kept.shape(ctx, 'ray' + w + 'h' + H, x0, 0, [0, 0, w + 70, H], '#fff2b0', (g2) => { g2.moveTo(0, 0); g2.lineTo(w, 0); g2.lineTo(w + 70, H); g2.lineTo(70, H); g2.closePath(); }); }
      ctx.globalAlpha = 1;
    }
    if (STYLE === 'styx' || STYLE === 'cobble' || SNOWY) { // drifting mist banks
      for (let k = 0; k < 3; k++) { ctx.globalAlpha = STYLE === 'styx' ? 0.06 : 0.045; const x = ((time * (6 + k * 3) + k * 260) % (W + 300)) - 150;
        G.Kept.oval(ctx, x, 70 + k * 70, 150, 18, STYLE === 'styx' ? '#9affc8' : '#e8f0f8'); }
      ctx.globalAlpha = 1;
    }
    if (LAND.air) LAND.air(ctx, time, LIVE);
    const wdx = T.windDrift(time), wnow = T.windAt(time), wrap = (v) => ((v % W) + W) % W;
    if (!CAVE) { // wind streaks: faint lines blowing across, more of them in a gust, so you can read the wind
      const sc = STYLE === 'lush' ? '#ffffff' : SNOWY ? '#f4faff' : STYLE === 'ash' || STYLE === 'hell' || STYLE === 'throne' || STYLE === 'brimstone' ? '#d8c8b8' : '#e8e0ff';
      for (let k = 0; k < 7; k++) {
        const P2 = 2.6 + k * 0.45, q = (time + k * 1.37) / P2, cyc = Math.floor(q), ph = q - cyc; if (ph > 0.55) continue;
        const h = Math.sin(cyc * 12.9898 + k * 78.233) * 43758.5453, r1 = h - Math.floor(h), r2 = (r1 * 7.31) % 1, life = ph / 0.55;
        const x0 = r1 * W, y = 30 + r2 * (H - 70), len = 8 + r2 * 18, sp = 70 + 60 * Math.abs(wnow);
        const x = wrap(x0 + WDIR * life * P2 * 0.55 * sp), a = Math.sin(Math.PI * life) * Math.min(0.22, 0.06 + Math.abs(wnow) * 0.12);
        ctx.globalAlpha = a; ctx.fillStyle = sc; ctx.fillRect((WDIR > 0 ? x - len : x) | 0, y | 0, len | 0, 1);
      }
      ctx.globalAlpha = 1;
    }
    const n = STYLE === 'lush' ? 40 : SNOWY ? 64 : STYLE === 'cobble' ? 26 : 60;
    for (let i = 0; i < n; i++) {
      const rx = px_[i], ry = py_[i], rs = ps_[i];
      if (STYLE === 'lush') {
        if (i < 24) { // leaves carried on the wind, fluttering as they fall
          const x = wrap(rx * W + wdx * 34 * (0.55 + rs) + Math.sin(time * 1.4 + i) * 7), y = (ry * H + time * 11 * (0.6 + rs) + Math.sin(time * 2.2 + i * 3) * 3) % H, flip = Math.sin(time * (3 + Math.abs(wnow) * 3) + i) > 0;
          ctx.globalAlpha = 0.85; ctx.fillStyle = i % 3 ? '#c8a03a' : '#8ab040'; ctx.fillRect(x | 0, y | 0, flip ? 2 : 1, flip ? 1 : 2);
        } else { // fireflies
          const a = Math.max(0, Math.sin(time * 1.8 + i * 5.1)); if (a < 0.05) continue;
          const x = rx * W + Math.sin(time * 0.6 + i * 3) * 14, y = 50 + ry * (H - 90) + Math.cos(time * 0.8 + i) * 8;
          ctx.globalAlpha = a * 0.3; ctx.fillStyle = '#eaff8a'; ctx.fillRect((x - 1) | 0, (y - 1) | 0, 3, 3); ctx.globalAlpha = a; ctx.fillRect(x | 0, y | 0, 1, 1);
        }
      } else if (SNOWY) {
        const x = wrap(rx * W + wdx * 30 * (0.5 + rs) + Math.sin(time + i) * 5), y = (ry * H + time * (16 + rs * 22)) % H; // snow slants with the wind
        ctx.globalAlpha = 0.85; ctx.fillStyle = '#ffffff'; ctx.fillRect(x | 0, y | 0, rs > 0.75 ? 2 : 1, rs > 0.75 ? 2 : 1);
      } else if (STYLE === 'cobble') {
        if (i < 6) { const ph = (time * 0.45 + rs * 3) % 1, x = 80 + rx * (W - 160), y = 24 + ph * ph * (H - 52); ctx.globalAlpha = (1 - ph) * 0.8; ctx.fillStyle = '#9ac8ff'; ctx.fillRect(x | 0, y | 0, 1, 2); }
        else { const x = rx * W + Math.sin(time * 0.3 + i) * 10, y = ry * H + Math.cos(time * 0.25 + i * 2) * 8; ctx.globalAlpha = 0.25 + 0.2 * Math.sin(time + i); ctx.fillStyle = '#d8d0c0'; ctx.fillRect(x | 0, y | 0, 1, 1); }
      } else { // embers rise, ash flakes flow on the wind
        if (i % 2) { const x = wrap(rx * W + wdx * 8 * (0.5 + rs) + Math.sin(time * 0.8 + i) * 12), y = H - (ry * H + time * (12 + rs * 26)) % H;
          ctx.globalAlpha = 0.45 + 0.45 * Math.sin(time * 7 + i); ctx.fillStyle = STYLE === 'styx' ? (rs > 0.5 ? '#6af0a0' : '#c0ffd8') : rs > 0.5 ? '#ff8a2a' : '#ffd060'; ctx.fillRect(x | 0, y | 0, 1, 1); }
        else { const x = wrap(rx * W + wdx * 30 * (0.55 + rs) + Math.sin(time * 1.3 + i) * 5), y = (ry * H + time * (7 + rs * 8) + Math.sin(time * 2 + i) * 2) % H, big = rs > 0.6;
          ctx.globalAlpha = 0.55; ctx.fillStyle = rs > 0.8 ? '#c8c0b8' : '#8a807a'; ctx.fillRect(x | 0, y | 0, big ? 2 : 1, 1); } // grey ash flakes, some catching the light
      }
    }
    ctx.globalAlpha = 1;
    if (STYLE === 'hell' || STYLE === 'throne' || STYLE === 'brimstone' || STYLE === 'magma' || STYLE === 'ash') { ctx.fillStyle = 'rgba(255,70,20,0.045)'; ctx.fillRect(0, 0, W, H); }
    if (STYLE === 'lush') { const kg = (wnow * 0.9 + Math.sin(time * 1.3) * 0.15 * Math.abs(wnow)) * 0.12; ctx.save(); ctx.translate(0, H); ctx.transform(1, 0, -kg, 1, 0, 0); ctx.drawImage(fgCv, 0, -16); ctx.restore(); }
    else ctx.drawImage(fgCv, 0, H - 16);
    G.Kept.layer(ctx, vigCv);
  };
  return T;
};
