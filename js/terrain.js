// ===== WARCAMP — destructible terrain =====
// Simulation: grid of 4x4 px cells (grass fuel, fire, blood, type).
// Look: every pixel is composed from baked layers (detailed grass/floor, dirt, water, footprints),
// so trampling, burning, craters, blood and footprints all repaint per pixel with soft edges.
G.Terrain = function (biomeIdx, seed) {
  const B = G.BIOMES[biomeIdx] || G.BIOMES[0], A = G.Art, R = A.rng(seed || 1);
  const W = 640, H = 272, CS = 4, CW = W / CS, CH = H / CS, N = CW * CH, NP = W * H;
  const GRASS = 0, DIRT = 1, BURNT = 2, WATER = 3, CRATER = 4;
  const type = new Uint8Array(N), fuel = new Float32Array(N), fire = new Float32Array(N), blood = new Float32Array(N), natural = new Uint8Array(N);
  const [cv, g] = A.canvas(W, H);
  const burning = new Set();
  const T = { W, H, CS, cv, trees: [], decor: [], biome: B, onSpawn: null };
  const STYLE = ['lush', 'snow', 'ash', 'cobble', 'ice', 'magma', 'hell', 'styx', 'throne'][biomeIdx] || 'lush';
  const SNOWY = STYLE === 'snow' || STYLE === 'ice';
  const hx = A.hex, sh = (c, f) => hx(A.shade(c, f));
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const clampP = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

  // ---------- palettes per biome style ----------
  // grass/floor layer indices
  const BASE = 0, DARK = 1, LIGHT = 2, TUFT_D = 3, TUFT_L = 4, FL_A = 5, FL_B = 6, FL_C = 7, FL_MID = 8, CLOVER = 9, CLOVER_L = 10,
    CRACK = 11, GLOW = 12, HOT = 13, MORTAR = 14, MOSS = 15, SPARK = 16, LEAF = 17;
  const gc = B.grass.map(hx);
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
  }[STYLE];
  const gp = [gc[0], gc[1], gc[2], hx(PAL.tuftD), hx(PAL.tuftL), hx(PAL.fl[0]), hx(PAL.fl[1]), hx(PAL.fl[2]), hx(PAL.mid), hx(PAL.clover), hx(PAL.cloverL),
    hx(PAL.crack), hx(PAL.glow), hx(PAL.hot), hx(PAL.mortar), hx(PAL.moss), hx(PAL.spark), hx(PAL.leaf)];
  const dcol = hx(B.dirt), bcol = hx(B.burnt), wcol = hx(B.water);
  const dp = [dcol, mix(dcol, [0, 0, 0], 0.22), mix(dcol, [255, 240, 210], 0.28), mix(dcol, [0, 0, 0], 0.42), mix(dcol, [20, 10, 0], 0.33)];
  const WTYPE = { lush: 'pond', snow: 'ice', ash: 'lava', cobble: 'pond', ice: 'ice', magma: 'lava', hell: 'lava', styx: 'pond', throne: 'lava' }[STYLE];
  const wp = WTYPE === 'pond'
    ? [wcol, sh(B.water, -0.3), sh(B.water, 0.4), sh(B.water, -0.5), hx('#3a8a3a'), hx('#62b04c'), hx('#f0a8c8'), sh(B.water, -0.15), sh(B.water, 0.2), hx('#e8fff8'), sh(B.water, -0.4)]
    : WTYPE === 'ice'
      ? [hx('#a8d4ea'), hx('#8cc0dc'), hx('#e4f6ff'), hx('#6a9ab8'), hx('#c8e8f8'), hx('#ffffff'), hx('#ffffff'), hx('#9cc8e0'), hx('#bfe4f6'), hx('#ffffff'), hx('#5a88a8')]
      : [wcol, sh(B.water, -0.25), sh(B.water, 0.45), hx('#3a1408'), hx('#2a140c'), hx('#5a2410'), hx('#ffe070'), hx('#2e1610'), hx('#8a2a10'), hx('#fff0a0'), hx('#1a0a06')];
  const W_BASE = 0, W_DEEP = 1, W_LIGHT = 2, W_EDGE = 3, W_LILY = 4, W_LILYL = 5, W_FLOWER = 6, W_CRUST = 7, W_CRUSTE = 8, W_HOT = 9, W_CRACK = 10;
  const shoreCol = WTYPE === 'pond' ? (STYLE === 'lush' ? hx('#4a3a22') : hx('#25272e')) : WTYPE === 'ice' ? hx('#f2f8fc') : hx('#241410');

  // ---------- per-pixel baked layers (cached per biome+seed: rebuilding the same field is nearly free) ----------
  const KEY = biomeIdx + ':' + (seed || 1), CACHE = G._tcache || (G._tcache = new Map()), HIT = CACHE.get(KEY);
  let wn, gi, gv, di, soil, wm, wi, shore, glowPts, waterPts;
  const pm = new Uint8Array(NP), pd = new Uint8Array(NP); // footprints: flatten amount, heavy imprint (1 inner, 2 rim)
  const clone = (o) => Object.assign({}, o, { img: null });
  if (HIT) {
    ({ wn, gi, gv, di, soil, wm, wi, shore, glowPts, waterPts } = HIT);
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
  glowPts = []; waterPts = [];
  const set = (x, y, v) => { x |= 0; y |= 0; if (clampP(x, y)) gi[y * W + x] = v; };

  // base texture + low-frequency variation
  for (let p = 0; p < NP; p++) {
    const n = wn[p], l = low[p];
    gv[p] = Math.round((l - 0.5) * 46 + (n2[p] - 0.5) * 14);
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

  if (STYLE === 'lush') {
    // grass tufts: little clusters of blades with dark roots and bright tips
    for (let k = 0; k < 1500; k++) {
      const x = R() * W, y = R() * H, nb = 2 + ((R() * 3) | 0);
      for (let b = 0; b < nb; b++) { const bx = x + (R() - 0.5) * 4, h = 2 + ((R() * 2) | 0), lean = R() < 0.5 ? -1 : 1;
        for (let s = 0; s < h; s++) set(bx + (s === h - 1 && R() < 0.5 ? lean : 0), y - s, s === 0 ? TUFT_D : s === h - 1 ? TUFT_L : DARK); }
    }
    for (let k = 0; k < 45; k++) { const x = R() * W, y = R() * H; for (let j = 0; j < 14; j++) { const a = R() * 6.28, r = R() * 5; set(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, R() < 0.3 ? CLOVER_L : CLOVER); } }
    for (let k = 0; k < 85; k++) {
      const x = R() * W, y = R() * H, col = [FL_A, FL_A, FL_B, FL_C][(R() * 4) | 0], n = 2 + ((R() * 5) | 0);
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

  // ---------- natural dirt patches (soft, dithered edges) ----------
  const patch = (cx, cy, rx, ry) => {
    for (let y = Math.max(0, cy - ry * 1.4) | 0; y < Math.min(H, cy + ry * 1.4); y++) for (let x = Math.max(0, cx - rx * 1.4) | 0; x < Math.min(W, cx + rx * 1.4); x++) {
      const p = y * W + x, d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (n2[p] - 0.5) * 0.9;
      if (d < 1 || (d < 1.3 && wn[p] < (1.3 - d) / 0.3)) soil[p] = 1;
    }
  };
  const nPatch = STYLE === 'lush' ? 5 : STYLE === 'snow' ? 3 : STYLE === 'ash' ? 3 : 0;
  for (let k = 0; k < nPatch; k++) patch(20 + R() * 600, 24 + R() * 224, 14 + R() * 26, 8 + R() * 12);
  if (STYLE === 'lush') for (let k = 0; k < 2; k++) { let x = R() * W, y = 40 + R() * 190, a = (R() - 0.5) * 0.6; for (let s = 0; s < 40; s++) { patch(x, y, 5, 3); x += Math.cos(a) * 6; y += Math.sin(a) * 4; a += (R() - 0.5) * 0.5; } }

  // ---------- water bodies: pond / frozen lake / lava pools ----------
  const pool = (cx, cy, rx, ry) => {
    for (let y = Math.max(0, cy - ry * 1.5) | 0; y < Math.min(H, cy + ry * 1.5); y++) for (let x = Math.max(0, cx - rx * 1.5) | 0; x < Math.min(W, cx + rx * 1.5); x++) {
      const p = y * W + x, d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (n1[p] - 0.5) * 0.7 + (n2[p] - 0.5) * 0.35;
      if (d < 1) { wm[p] = 1; soil[p] = 0; }
    }
  };
  const pools = STYLE === 'lush' || STYLE === 'snow' ? [[1, 30, 18]] : STYLE === 'cobble' ? [[3, 12, 7]] : STYLE === 'ice' ? [[2, 20, 12]] : STYLE === 'styx' ? [[1, 40, 20]] : [[2, 18, 11]];
  for (const [n, rx, ry] of pools) for (let k = 0; k < n; k++) {
    const side = R() < 0.5, cx = side ? 30 + R() * 140 : 470 + R() * 140, cy = R() < 0.5 ? 30 + R() * 40 : 200 + R() * 44;
    pool(cx, cy, rx * (0.8 + R() * 0.4), ry * (0.8 + R() * 0.4));
  }
  // water detail + shoreline
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x; if (!wm[p]) continue;
    let edge = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (clampP(xx, yy) && !wm[yy * W + xx]) edge = true; }
    let v = edge ? W_EDGE : n2[p] < 0.38 ? W_DEEP : W_BASE;
    if (WTYPE === 'lava') { if (low[p] > 0.6 && !edge) v = n2[p] > 0.55 ? W_CRUST : W_CRUSTE; else if (wn[p] < 0.05) v = W_HOT; if (edge) v = W_CRUSTE; }
    if (WTYPE === 'pond' && !edge && wn[p] < 0.025) v = W_LIGHT;
    wi[p] = v;
    if (R() < 0.05 && waterPts.length < 500) waterPts.push(x, y);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy; if (!clampP(xx, yy)) continue; const q = yy * W + xx;
      if (!wm[q]) { const r = Math.max(Math.abs(dx), Math.abs(dy)); shore[q] = Math.max(shore[q], r <= 1 ? 2 : 1); } }
  }
  if (WTYPE === 'ice') for (let k = 0; k < 24; k++) { let x = R() * W, y = R() * H, a = R() * 6.28; if (!wm[(y | 0) * W + (x | 0)]) continue; for (let s = 0; s < 20; s++) { const xi = x | 0, yi = y | 0; if (!clampP(xi, yi) || !wm[yi * W + xi]) break; wi[yi * W + xi] = W_CRACK; x += Math.cos(a); y += Math.sin(a); a += (R() - 0.5) * 0.9; } }
  if (STYLE === 'lush') for (let k = 0; k < 7; k++) { // lily pads with a notch and the odd pink flower
    const x = R() * W, y = R() * H; if (!wm[(y | 0) * W + (x | 0)]) { k -= 0.6; continue; }
    const r = 2 + R() * 1.6;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -4; dx <= 4; dx++) { const xx = (x + dx) | 0, yy = (y + dy) | 0; if (!clampP(xx, yy)) continue; const q = yy * W + xx;
      if (wm[q] && (dx * dx) / (r * r) + (dy * dy) / (r * r * 0.55) < 1 && !(dx > 0 && Math.abs(dy) < 0.6)) wi[q] = dy < 0 ? W_LILYL : W_LILY; }
    if (R() < 0.5 && clampP(x | 0, y | 0)) wi[(y | 0) * W + (x | 0)] = W_FLOWER;
  }

  // ---------- cell types from the pixel layers ----------
  for (let i = 0; i < N; i++) {
    const cx = (i % CW) * CS, cy = ((i / CW) | 0) * CS; let s = 0, w = 0;
    for (let p = 0; p < 16; p++) { const q = (cy + (p >> 2)) * W + cx + (p & 3); s += soil[q]; w += wm[q]; }
    fuel[i] = 0.75 + R() * 0.25;
    if (w >= 8) { type[i] = WATER; fuel[i] = 0; }
    else if (s >= 8) { type[i] = DIRT; natural[i] = 1; fuel[i] = 0; }
  }

  // ---------- trees, props ----------
  const place = (x, y) => T.trees.push({ x, y, seed: (R() * 1e6) | 0, hp: 60, burning: 0, burnt: false, fallen: false, img: null });
  for (let x = -10; x < W + 10; x += 34 + R() * 30) { place(x + R() * 10, 8 + R() * 16); if (R() < 0.85) place(x + R() * 14, H - 2 - R() * 10); }
  // leaf litter and shade under the canopy edges (forest)
  if (STYLE === 'lush') for (const t of T.trees) for (let k = 0; k < 40; k++) { const a = R() * 6.28, r = R() * 18, x = (t.x + Math.cos(a) * r) | 0, y = (t.y - 4 + Math.sin(a) * r * 0.6) | 0;
    if (clampP(x, y)) { const p = y * W + x; gv[p] = Math.max(-100, gv[p] - 14); if (R() < 0.25) gi[p] = LEAF; } }
  const PROPS = {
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
  const BURNABLE = { bush: 1, fern: 1, log: 1, shrooms: 1, snowshrub: 1 };
  for (const [kind, n] of PROPS) for (let k = 0; k < n; k++) {
    for (let tries = 0; tries < 8; tries++) {
      const edgeBand = R() < 0.55, x = 8 + R() * (W - 16), y = edgeBand ? (R() < 0.5 ? 30 + R() * 34 : 206 + R() * 46) : 64 + R() * 142;
      if (wm[(y | 0) * W + (x | 0)]) continue;
      T.decor.push({ x, y, kind, seed: (R() * 1e6) | 0, burnable: !!BURNABLE[kind], burnt: false, img: null }); break;
    }
  }

  })();

  // ---------- painting ----------
  const img = g.createImageData(W, H), D = img.data; let dirty = true;
  // composes one cell's 16 pixels from the baked layers (scalar math, no allocations: this runs a lot)
  const SC0 = SNOWY ? 138 : 0, SC1 = SNOWY ? 160 : 0, SC2 = SNOWY ? 196 : 0, SHR = shoreCol[0], SHG = shoreCol[1], SHB = shoreCol[2];
  function paintCell(i) {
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
        let dirt = (t === DIRT && (!nat || soil[p])) || (t === GRASS && soil[p] === 1);
        if (!dirt && f < 0.5 && n < (0.5 - f) * 2.4) dirt = true; // erosion as grass is worn away
        if (dirt) {
          c = dp[di[p]]; r = c[0]; gg = c[1]; b = c[2];
          const m = pd[p] === 1 ? 0.72 : pd[p] === 2 ? 0.86 : pm[p] ? 1 - 0.0011 * pm[p] : 1; r *= m; gg *= m; b *= m;
        } else {
          let id = gi[p];
          if (id >= TUFT_D && id <= CLOVER_L && (f < 0.62 || pm[p] || pd[p] || t !== GRASS)) id = id === TUFT_D || id === TUFT_L ? DARK : BASE; // flattened
          c = gp[id];
          if (id === GLOW || id === HOT || id === SPARK) { r = c[0]; gg = c[1]; b = c[2]; }
          else { const v = 1 + gv[p] / 255; r = c[0] * v; gg = c[1] * v; b = c[2] * v; }
          if (pd[p] === 1) { if (SNOWY) { r = 122; gg = 142; b = 178; } else if (STYLE === 'lush') { r = dcol[0] * 0.8; gg = dcol[1] * 0.78; b = dcol[2] * 0.74; } else { r *= 0.6; gg *= 0.6; b *= 0.6; } }
          else if (pd[p] === 2) { if (SNOWY) { r = 246; gg = 250; b = 255; } else { r *= 0.72; gg *= 0.72; b *= 0.66; } }
          else if (pm[p]) {
            const m = pm[p] / 255;
            if (SNOWY) { const q = 0.62 * m; r += (SC0 - r) * q; gg += (SC1 - gg) * q; b += (SC2 - b) * q; }
            else if (STYLE === 'lush') { r -= r * 0.55 * m; gg -= gg * 0.42 * m; b -= b * 0.7 * m; }
            else { const q = 1 - 0.36 * m; r *= q; gg *= q; b *= q; }
          }
        }
        if (shore[p]) { const q = shore[p] === 2 ? 0.62 : 0.3; r += (SHR - r) * q; gg += (SHG - gg) * q; b += (SHB - b) * q; }
      }
      if (bl > 0 && n < bl) { const dk = SNOWY ? 1.15 : 1; r = (110 + n * 50) * dk; gg = 10; b = 14; }
      const o = p * 4; D[o] = r; D[o + 1] = gg; D[o + 2] = b; D[o + 3] = 255;
    }
  }
  if (HIT) D.set(HIT.img);
  else {
    for (let i = 0; i < N; i++) paintCell(i);
    CACHE.set(KEY, { wn, gi, gv, di, soil, wm, wi, shore, glowPts, waterPts, img: D.slice(), type: type.slice(), fuel: fuel.slice(), natural: natural.slice(), trees: T.trees.map(clone), decor: T.decor.map(clone) });
    while (CACHE.size > 4) CACHE.delete(CACHE.keys().next().value);
  }

  const idx = (x, y) => { const cx = (x / CS) | 0, cy = (y / CS) | 0; return cx < 0 || cy < 0 || cx >= CW || cy >= CH ? -1 : cy * CW + cx; };
  const each = (x, y, r, fn) => { const r2 = r * r; for (let yy = y - r; yy <= y + r; yy += CS) for (let xx = x - r; xx <= x + r; xx += CS) { const dx = xx - x, dy = yy - y; if (dx * dx + dy * dy <= r2) { const i = idx(xx, yy); if (i >= 0) fn(i, Math.sqrt(dx * dx + dy * dy) / Math.max(1, r)); } } };

  // ---------- interactions ----------
  T.trample = (x, y, r, amt) => each(x, y, r, (i) => { if (type[i] === GRASS) { fuel[i] -= amt; if (fuel[i] <= 0.05) { type[i] = DIRT; fuel[i] = 0; } paintCell(i); } });
  T.bleed = (x, y, amt) => { const i = idx(x, y); if (i < 0) return; blood[i] = Math.min(0.9, blood[i] + amt); paintCell(i); };
  T.ignite = (x, y, r, chance = 1) => each(x, y, r, (i) => { if (type[i] === GRASS && fuel[i] > 0.1 && R() < chance * Math.max(0.15, B.flam)) { if (!fire[i]) burning.add(i); fire[i] = 2.5 + R() * 2.5; } });
  T.crater = (x, y, r) => {
    each(x, y, r, (i, d) => { if (type[i] === WATER) return; type[i] = d < 0.75 ? CRATER : BURNT; fuel[i] = 0; if (fire[i]) { fire[i] = 0; burning.delete(i); } paintCell(i); });
    T.decor = T.decor.filter((o) => Math.hypot(o.x - x, o.y - y) > r);
    for (const t of T.trees) if (!t.fallen && Math.hypot(t.x - x, t.y - y) < r + 6) knockTree(t);
  };
  T.scorch = (x, y, r) => each(x, y, r, (i, d) => { if (d < 0.8 && type[i] !== WATER) { type[i] = BURNT; fuel[i] = 0; paintCell(i); } });
  T.fireAt = (x, y) => { const i = idx(x, y); return i >= 0 && fire[i] > 0; };
  T.isWater = (x, y) => { const i = idx(x, y); return i >= 0 && type[i] === WATER; };
  function knockTree(t) { t.fallen = true; t.burning = 0; if (T.onSpawn) T.onSpawn('splinters', t.x, t.y - 10); }
  T.knockTreesNear = (x, y, r) => { for (const t of T.trees) if (!t.fallen && Math.hypot(t.x - x, t.y - y) < r) knockTree(t); };
  T.burningCount = () => burning.size;

  // Footprints. ang = facing (radians), size = foot length px, kind = boot | bare | claw | paw.
  // Light feet flatten the grass in the foot's shape; heavy feet (size >= 6) stamp a dirt imprint with a crushed rim.
  const seg = (u, v, u1, v1, u2, v2) => { const du = u2 - u1, dv = v2 - v1, t = Math.max(0, Math.min(1, ((u - u1) * du + (v - v1) * dv) / (du * du + dv * dv))); return Math.hypot(u - u1 - du * t, v - v1 - dv * t); };
  const ell = (u, v, cu, cv, ru, rv) => ((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2 <= 1;
  function inFoot(u, v, kind, s) {
    const tr = Math.max(0.07, 0.55 / s); // keep toes/claws at least ~1px wide
    switch (kind) {
      case 'bare': if (ell(u, v, 0.1, 0, 0.3, 0.2) || ell(u, v, -0.33, 0, 0.17, 0.15)) return true;
        for (const tv of [-0.16, -0.05, 0.05, 0.15]) if (Math.hypot(u - (0.46 - Math.abs(tv) * 0.4), v - tv) <= tr * 1.15) return true; return false;
      case 'claw': if (ell(u, v, -0.12, 0, 0.22, 0.2)) return true;
        for (const tv of [-0.13, 0, 0.13]) if (seg(u, v, 0.06, tv * 0.6, 0.52, tv * 2) <= tr * 0.8) return true;
        return seg(u, v, -0.3, 0, -0.5, 0) <= tr * 0.7;
      case 'paw': if (ell(u, v, -0.06, 0, 0.2, 0.22)) return true;
        for (const [tu, tv] of [[0.3, -0.09], [0.3, 0.09], [0.22, -0.24], [0.22, 0.24]]) if (Math.hypot(u - tu, v - tv) <= Math.max(0.09, tr)) return true; return false;
      default: return ell(u, v, 0.12, 0, 0.36, 0.2) || ell(u, v, -0.36, 0, 0.14, 0.17); // boot: sole + heel
    }
  }
  T.footstep = (x, y, ang, size, kind = 'boot') => {
    if (!clampP(x | 0, y | 0) || wm[(y | 0) * W + (x | 0)]) return;
    const s = Math.max(1.6, size), heavy = s >= 6, ca = Math.cos(ang), sa = Math.sin(ang), rr = Math.ceil(s * 0.7) + 2, cells = new Set();
    for (let py = (y - rr) | 0; py <= y + rr; py++) for (let px = (x - rr) | 0; px <= x + rr; px++) {
      if (!clampP(px, py)) continue; const p = py * W + px; if (wm[p]) continue;
      const dx = px + 0.5 - x, dy = py + 0.5 - y, u = (dx * ca + dy * sa) / s, v = (-dx * sa + dy * ca) / s;
      let m = inFoot(u, v, kind, s) ? 1 : heavy && inFoot(u / 1.2, v / 1.2, kind, s) ? 2 : 0;
      if (!m && Math.abs(dx) < 0.6 && Math.abs(dy) < 0.6) m = 1; // never vanish entirely
      if (!m) continue;
      if (heavy) pd[p] = pd[p] === 1 ? 1 : m; else pm[p] = Math.min(255, pm[p] + (s < 3 ? 190 : 210));
      const i = idx(px, py); if (i >= 0) cells.add(i);
    }
    for (const i of cells) { if (heavy && type[i] === GRASS) { fuel[i] = Math.max(0.3, fuel[i] - 0.25); } paintCell(i); }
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
        if (t.fallen || t.burnt) continue;
        if (!t.burning) { for (let k = 0; k < 3; k++) if (T.fireAt(t.x - 6 + k * 6, t.y - 2)) t.burning = 0.01; }
        if (t.burning) { t.burning += 0.1; if (R() < 0.3) T.ignite(t.x, t.y, 10, 0.5); if (t.burning > 6) { t.burnt = true; t.burning = 0; t.img = null; } }
      }
      if (burning.size) for (const o of T.decor) if (o.burnable && !o.burnt && T.fireAt(o.x, o.y - 1)) { o.burnt = true; o.img = null; if (T.onSpawn) T.onSpawn('smoke', o.x, o.y - 4); }
    }
  };

  // ---------- prop sprites (shaded + outlined like the units) ----------
  function prop(kind, sd, burnt) {
    const Rr = A.rng(sd), mk = (w, h) => A.canvas(w, h), fin = (c, o) => A.finish(c, Object.assign({ seed: sd }, o));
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
      case 'shrooms': { const [c, gg] = mk(14, 10), P = A.pen(gg);
        for (let k = 0; k < 3; k++) { const x = 3 + k * 4 + Rr() * 2, h = 2 + Rr() * 3; P.r(x - 0.5, 9 - h, 1.5, h, burnt ? '#2a2018' : '#efe6d2'); P.e(x, 9 - h, 2.6 - k * 0.3, 1.8, burnt ? '#1a1410' : '#d8342a'); if (!burnt) P.px(x - 1, 8 - h, '#fff'); }
        return fin(c, { noise: 0 }); }
      case 'log': { const [c, gg] = mk(26, 10), P = A.pen(gg), bark = burnt ? '#1e1612' : '#5a3a22';
        P.r(2, 2, 20, 6, bark); P.r(2, 2, 20, 1, A.shade(bark, 0.2)); P.e(22, 5, 2.6, 3.4, burnt ? '#2a1e16' : '#c8a070'); P.e(22, 5, 1.2, 1.6, burnt ? '#3a2a1e' : '#8a6238');
        if (!burnt) for (let k = 0; k < 3; k++) P.e(5 + Rr() * 12, 2.5, 2, 1, '#4a8a30');
        return fin(c, { noise: 0.1 }); }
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

  const IMG = G._timg || (G._timg = new Map());
  const cached = (k, make) => { let im = IMG.get(k); if (!im) { if (IMG.size > 700) IMG.clear(); im = make(); IMG.set(k, im); } return im; };
  const treeImg = (t) => t.img || (t.img = cached(`t${B.tree}:${t.seed}:${t.burnt ? 1 : 0}`, () => A.tree(B.tree, t.seed, t.burnt)));
  const logImg = (t) => t.logImg || (t.logImg = cached(`l${STYLE}:${t.seed}:${t.burnt ? 1 : 0}`, () => prop('log', t.seed, t.burnt)));
  const propImg = (o) => o.img || (o.img = cached(`p${STYLE}:${o.kind}:${o.seed}:${o.burnt ? 1 : 0}`, () => prop(o.kind, o.seed, o.burnt)));
  // draw ground + animated layers (glowing cracks, water shimmer, flames)
  T.drawGround = (ctx, time) => {
    if (dirty) { g.putImageData(img, 0, 0); dirty = false; }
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
      ctx.fillStyle = WTYPE === 'lava' ? '#ffe080' : '#ffffff';
      for (let k = 0; k < waterPts.length; k += 2) {
        const ph = (time * (WTYPE === 'lava' ? 0.5 : 0.35) + k * 0.6180339) % 1;
        if (ph < 0.1) { ctx.globalAlpha = 1 - ph * 10; ctx.fillRect(waterPts[k], waterPts[k + 1], WTYPE === 'ice' ? 1 : 2, 1); }
      }
      ctx.globalAlpha = 1;
    }
    // soft shadows give props and trees some depth (light from top-left)
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    for (const t of T.trees) if (!t.fallen) { ctx.beginPath(); ctx.ellipse(t.x + 5, t.y - 1, t.burnt ? 7 : 15, t.burnt ? 2.5 : 5, 0, 0, 7); ctx.fill(); }
    for (const o of T.decor) {
      propImg(o);
      const w = o.img.width; ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(o.x + 2, o.y - 0.5, w * 0.42, 2, 0, 0, 7); ctx.fill();
      ctx.drawImage(o.img, (o.x - w / 2) | 0, (o.y - o.img.height) | 0);
    }
    for (const i of burning) {
      const x = (i % CW) * CS, y = ((i / CW) | 0) * CS, f = Math.min(1, fire[i]), k = (time * 12 + i * 7.3) % 3 | 0;
      ctx.fillStyle = '#ff5a14'; ctx.fillRect(x, y + 1 - k, CS, 3 + k * f);
      ctx.fillStyle = '#ffb02a'; ctx.fillRect(x + 1, y + 1 - k, 2, 2 + k);
      if ((i + k) % 3 === 0) { ctx.fillStyle = '#fff0a0'; ctx.fillRect(x + 1, y - k, 1, 1); }
    }
  };
  // trees are y-sorted with units, so return drawables
  T.drawables = (time) => T.trees.map((t) => ({
    y: t.y, draw: (ctx) => {
      if (t.fallen) { const im = logImg(t); ctx.drawImage(im, (t.x - im.width / 2) | 0, (t.y - im.height + 2) | 0); return; }
      const im = treeImg(t); ctx.drawImage(im, (t.x - im.width / 2) | 0, (t.y - im.height) | 0);
      if (t.burning) for (let k = 0; k < 6; k++) { const fx = t.x - 12 + ((k * 37 + time * 40) % 24), fy = t.y - 20 - ((k * 13 + time * 30) % 26);
        ctx.fillStyle = k % 2 ? '#ff6a1a' : '#ffc040'; ctx.fillRect(fx | 0, fy | 0, 3, 4); }
    },
  }));
  return T;
};
