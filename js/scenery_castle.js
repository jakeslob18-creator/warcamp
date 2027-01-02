// ===== WARCAMP — boss castles: one for every boss wave, and one for each final boss (js/scenery.js calls G.SceneryCastle) =====
// Seen exactly like our camp and the enemy's camps: the same top-down three-quarter view (straight up is height, up the
// screen is depth), the curtain wall running down the field's right edge on the enemy palisade's line, a column of
// merlons receding along its top like the palisade's stakes. Towers stand ON the wall, and the wall runs are cut flush
// against them. The castle faces the player's camp: the gatehouse's front looks due west, to the left, so we see it from
// the side, foreshortened (its far jamb, the road running in under the arch, the drawbridge or the open door leaf standing
// out to the left) with its long south flank flat toward us; its two towers stand on the wall's line, one up the screen
// behind it, one down the screen in front. Behind the wall, in the yard, the keep and the small buildings, turned the same
// way, cropped by the screen edge like our tents.
// The fortress of an elite battle (G.FortScenery, js/terrain.js) is built by the same hands: a plainer castle per land.
// Everything is real geometry drawn by a tiny painter's-order rasteriser (planar faces, textured per pixel), so every
// piece meets the next cleanly: each piece is finished (outline, rim light) on its own, then laid back to front. The
// stone is baked once per look and field size; only the lights, flags, smoke and wisps move.
(() => {
  const SA = () => G.SceneryArt;
  const sh = (c, f) => G.Art.shade(c, f);
  const PAL = {
    wood: { stone: '#6a4e34', dark: '#3e2c1e', light: '#8e6c48', roof: '#5a3a24', trim: '#2a1c12', win: '255,170,70' },
    moss: { stone: '#6e7268', dark: '#44483e', light: '#9a9e90', roof: '#3a4a2e', trim: '#2a3a1e', win: '200,255,140' },
    grove: { stone: '#4a3a2e', dark: '#2a2018', light: '#6e5a44', roof: '#2e4a26', trim: '#1e2e16', win: '200,255,150' },
    frost: { stone: '#7e8a96', dark: '#4e5866', light: '#b4c0cc', roof: '#34445a', trim: '#2a3440', win: '255,190,110' },
    barrow: { stone: '#6a6e70', dark: '#40444a', light: '#9aa0a2', roof: '#3a4a3a', trim: '#2a2e30', win: '120,255,170' },
    volc: { stone: '#4a403a', dark: '#2a2420', light: '#6e625a', roof: '#2a1a14', trim: '#1a100c', win: '255,120,40' },
    forge: { stone: '#3e3436', dark: '#1e1a1c', light: '#5e5256', roof: '#2a1e1e', trim: '#121012', win: '255,140,40' },
    orc: { stone: '#4a3a2a', dark: '#2a1e14', light: '#6a5438', roof: '#3a2a1a', trim: '#8a1a12', win: '255,120,50' },
    eye: { stone: '#5a3e5e', dark: '#341e38', light: '#7e5a84', roof: '#3a1e3e', trim: '#1e0e20', win: '220,120,255' },
    cave: { stone: '#5e5a6a', dark: '#3a3644', light: '#8a8698', roof: '#4a3a2a', trim: '#2a2230', win: '255,200,90' },
    web: { stone: '#4e4a56', dark: '#2e2a34', light: '#706a7a', roof: '#3a3440', trim: '#1e1a24', win: '180,255,160' },
    ice: { stone: '#8fb8d4', dark: '#5a82a0', light: '#d8f2ff', roof: '#4a7aa4', trim: '#3a6a90', win: '120,220,255' },
    death: { stone: '#4e5a68', dark: '#2a3240', light: '#768494', roof: '#1e2836', trim: '#141c26', win: '120,255,210' },
    hell: { stone: '#5e1e16', dark: '#320c08', light: '#82342a', roof: '#1e0606', trim: '#120404', win: '255,90,30' },
    bone: { stone: '#d0c4a8', dark: '#867a62', light: '#f0e8d4', roof: '#3a3428', trim: '#2a241c', win: '120,255,140' },
    gothic: { stone: '#3e3646', dark: '#221c2a', light: '#5e5468', roof: '#1a1420', trim: '#120e16', win: '255,60,60' },
    sunken: { stone: '#3e4a44', dark: '#222a26', light: '#5e6a62', roof: '#26302a', trim: '#141a16', win: '120,255,170' },
    obsid: { stone: '#26202a', dark: '#0e0a10', light: '#4e425a', roof: '#140e16', trim: '#08060a', win: '255,110,30' },
    chain: { stone: '#3e1c18', dark: '#1a0806', light: '#5e2c24', roof: '#120404', trim: '#0a0404', win: '255,70,20' },
    brood: { stone: '#38505a', dark: '#16262e', light: '#6c8c92', roof: '#1c2c34', trim: '#0e1a20', win: '110,240,210' },
  };
  PAL.capgrove = { stone: '#565b66', dark: '#2a3036', light: '#7c8592', roof: '#3a4a34', trim: '#1c2420', win: '170,255,220' };
  Object.assign(PAL, { // the fortresses, one per land
    f_lush: { stone: '#8a8a92', dark: '#56565f', light: '#b4b4bc', roof: '#7a2a24', trim: '#3a2a22', win: '255,180,80' },
    f_snow: { stone: '#9aaab8', dark: '#66788a', light: '#d8e6f0', roof: '#3a4e6a', trim: '#2a3440', win: '255,190,100' },
    f_ash: { stone: '#4a403c', dark: '#2a2220', light: '#6e625c', roof: '#3a221a', trim: '#1a100c', win: '255,140,50' },
    f_cobble: { stone: '#5e626e', dark: '#3a3e48', light: '#8a8e9a', roof: '#3a3446', trim: '#22202a', win: '255,180,90' },
    f_ice: { stone: '#8fb8d4', dark: '#5a82a0', light: '#d8f2ff', roof: '#4a7aa4', trim: '#3a6a90', win: '160,230,255' },
    f_magma: { stone: '#3a3038', dark: '#1a1620', light: '#5a4c5e', roof: '#1e151c', trim: '#0e0a0c', win: '255,120,40' },
    f_hell: { stone: '#6a2418', dark: '#3c120a', light: '#904030', roof: '#2a0a06', trim: '#140404', win: '255,120,40' },
    f_styx: { stone: '#463650', dark: '#281e30', light: '#685472', roof: '#1e1426', trim: '#120c16', win: '120,255,170' },
    f_throne: { stone: '#541a14', dark: '#2c0a08', light: '#7c3024', roof: '#160606', trim: '#0a0202', win: '255,110,40' },
  });
  const BAN = { red: ['#a01010', '#5a0606', '#1a0a0a'], gob: ['#a8281e', '#6a140e', '#d8d040'], frost: ['#3a5a9a', '#24386a', '#e8e8f0'], forge: ['#3a3434', '#1a1818', '#ff8a2a'],
    orc: ['#9a1a12', '#5a0c08', '#1a1210'], death: ['#1e3a3a', '#0e2020', '#8affd0'], night: ['#7a0a14', '#40050a', '#e8d0a0'], bone: ['#2a3a1e', '#141e0e', '#8aff8a'], chain: ['#5a0a06', '#2a0402', '#ff4a10'],
    f_lush: ['#b02a2a', '#7a1a1a', '#ffd23a'], f_snow: ['#2a4a8a', '#1a3060', '#ffd23a'], f_ash: ['#c04018', '#84280c', '#ffd23a'], f_cobble: ['#6a4ab0', '#46307c', '#ffd23a'], f_ice: ['#3a6ab0', '#264a80', '#ffd23a'], f_magma: ['#ff5a14', '#a83408', '#2a0c04'], f_hell: ['#7a0e0a', '#420604', '#e8dcc0'], f_styx: ['#2a8a5a', '#185a38', '#e8dcc0'], f_throne: ['#ff4a10', '#a82c08', '#e8dcc0'] };
  // wall: the curtain's build; tw: its two end towers; gate: the gatehouse; keep: the great building behind the gate;
  // ward: the small buildings in the yard; the rest is dressing
  // out: how far the gatehouse stands out into the field, px (it sets where bodies stop: js/battle.js)
  const LOOKS = {
    goblinfort: { pal: 'wood', out: 26, wall: 'log', tw: ['junk', 'log'], gate: 'loggate', ban: 'gob', smoke: 1, keep: 'junk', ward: ['hut', 'hut'], yard: 'earth' },
    trollbridge: { pal: 'moss', out: 40, wall: 'ruin', tw: ['ruin', 'ruin'], gate: 'bridge', bones: 1, moss: 1, keep: 'ruin', ward: ['rock'], yard: 'rock' },
    grove: { pal: 'grove', out: 29, wall: 'thorn', tw: ['tree', 'tree'], gate: 'tree', wisp: '200,255,150', keep: 'tree', ward: ['tree'], yard: 'earth' },
    // (the garden under the earth, 2-1: no tree stands in a cave (user, 31 Dec: "Trees shouldn't be in 2-x, as its a cave environment"): the same hollow holds, but they are giant mushrooms. cap: their stem, then the cap from the dark to its spots)
    capgrove: { pal: 'capgrove', out: 29, wall: 'rock', tw: ['tree', 'tree'], gate: 'tree', wisp: '150,255,220', keep: 'tree', ward: ['tree', 'rock'], yard: 'rock', moss: 1, cap: ['#a8987a', '#5e1c20', '#94302c', '#c45442', '#f4e2c8'] },
    icecrag: { pal: 'frost', out: 36, wall: 'rock', tw: ['crag', 'icespike'], gate: 'cave', snow: 1, bones: 1, keep: 'crag', ward: ['icespike', 'rock'], yard: 'rock' },
    frosthall: { pal: 'frost', out: 29, wall: 'mega', tw: ['round', 'square'], gate: 'hall', snow: 1, ban: 'frost', smoke: 1, keep: 'square', ward: ['house'], yard: 'flag', cone: 1 },
    barrow: { pal: 'barrow', out: 29, wall: 'mega', tw: ['mega', 'mega'], gate: 'barrow', wisp: '120,255,170', snow: 1, keep: 'mega', ward: ['tomb'], yard: 'earth' },
    roost: { pal: 'volc', out: 36, wall: 'rock', tw: ['crag', 'crag'], gate: 'cave', nest: 1, smoke: 1, bones: 1, hoard: 1, keep: 'crag', ward: ['rock'], yard: 'rock' },
    forge: { pal: 'forge', out: 26, wall: 'stone', tw: ['chimney', 'square'], gate: 'furnace', lava: 1, smoke: 2, ban: 'forge', keep: 'chimney', ward: ['house', 'chimney'], yard: 'flag' },
    orcfort: { pal: 'orc', out: 26, wall: 'log', tw: ['log', 'bone'], gate: 'loggate', ban: 'orc', smoke: 1, skulls: 1, braz: 1, keep: 'log', ward: ['tent'], yard: 'earth' },
    eyetower: { pal: 'eye', out: 28, wall: 'rock', tw: ['crag', 'crag'], gate: 'eye', wisp: '220,120,255', keep: 'eye', ward: ['rock'], yard: 'rock' },
    goblinhall: { pal: 'cave', out: 26, wall: 'rock', tw: ['junk', 'junk'], gate: 'loggate', ban: 'gob', smoke: 1, keep: 'junk', ward: ['hut'], yard: 'rock' },
    webcrag: { pal: 'web', out: 36, wall: 'rock', tw: ['crag', 'crag'], gate: 'web', webs: 1, bones: 1, keep: 'crag', ward: ['rock'], yard: 'rock' },
    icespire: { pal: 'ice', wood: '#5a7a92', out: 26, wall: 'ice', tw: ['icespike', 'icespike'], gate: 'port', wisp: '160,240,255', snow: 1, keep: 'icespike', ward: ['icespike'], yard: 'flag' },
    deathkeep: { pal: 'death', out: 26, wall: 'stone', tw: ['round', 'round'], gate: 'gothic', wisp: '120,255,210', snow: 1, ban: 'death', keep: 'spire', ward: ['tomb'], yard: 'flag', cone: 1 },
    kennel: { pal: 'hell', out: 26, wall: 'stone', tw: ['square', 'square'], gate: 'port', ban: 'red', spikes: 1, braz: 1, chains: 1, keep: 'bone', ward: ['house'], yard: 'flag' },
    hellgate: { pal: 'hell', out: 26, wall: 'stone', tw: ['square', 'square'], gate: 'port', ban: 'red', spikes: 1, braz: 1, lava: 1, horns: 1, keep: 'spire', ward: ['house'], yard: 'flag' },
    necropolis: { pal: 'bone', out: 27, wall: 'bone', tw: ['bone', 'bone'], gate: 'skull', wisp: '120,255,140', ban: 'bone', keep: 'spire', ward: ['tomb'], yard: 'earth' },
    gothic: { pal: 'gothic', out: 26, wall: 'stone', tw: ['spire', 'spire'], gate: 'gothic', bats: 1, ban: 'night', keep: 'spire', ward: ['house'], yard: 'flag' },
    sunken: { pal: 'sunken', out: 29, wall: 'ruin', tw: ['ruin', 'crag'], gate: 'drowned', wisp: '120,255,170', reeds: 1, moss: 1, keep: 'ruin', ward: ['rock'], yard: 'rock' },
    bonekeep: { pal: 'bone', out: 30, wall: 'bone', tw: ['bone', 'bone'], gate: 'skull', wisp: '120,255,140', braz: 'g', ban: 'bone', big: 1, keep: 'spire', ward: ['tomb'], yard: 'earth' },
    obsidian: { pal: 'obsid', out: 30, wall: 'obsidian', tw: ['obsidian', 'obsidian'], gate: 'furnace', lava: 1, smoke: 2, big: 1, keep: 'chimney', ward: ['obsidian'], yard: 'rock' },
    chainpit: { pal: 'chain', out: 30, wall: 'stone', tw: ['chain', 'chain'], gate: 'pit', pit: 1, braz: 1, spikes: 1, big: 1, ban: 'chain', keep: 'square', ward: ['chain'], yard: 'flag' },
    brood: { pal: 'brood', out: 36, wall: 'rock', tw: ['bone', 'crag'], gate: 'cave', wisp: '110,240,210', nest: 1, bones: 1, eggs: 1, big: 1, keep: 'crag', ward: ['rock', 'bone'], yard: 'rock' }, // (Omvara's: a cavern of giant bones, her clutches lying about it)
  };
  // the fortress of an elite battle, by the land's style: a plain, sturdy castle in the land's own stone (no keep, no monster's gate)
  const FORT0 = { wall: 'stone', tw: ['round', 'round'], gate: 'port', fort: 1, gh: 38, ward: ['house'], yard: 'flag' };
  const FORTS = {
    lush: { cone: 1, moss: 1 }, snow: { cone: 1, snow: 1, wood: '#5a4a3a' }, ash: { torch: 1, wood: '#4a3222' }, cobble: { cone: 1, torch: 1, moss: 1, wood: '#4a3a2a' }, ice: { cone: 1, snow: 1, wood: '#5a7a92' },
    magma: { torch: 1, lava: 1, wood: '#3a2a26' }, hell: { torch: 1, lava: 1, spikes: 1, skulls: 1, wood: '#4a2218' }, styx: { cone: 1, spikes: 1, skulls: 1, wood: '#3a2c38' }, throne: { torch: 1, lava: 1, spikes: 1, skulls: 1, wood: '#3a1a14' },
  };
  for (const k in FORTS) FORTS[k] = Object.assign({ pal: 'f_' + k, ban: 'f_' + k }, FORT0, FORTS[k]); FORTS.brimstone = FORTS.throne; // (3-3: its fortress stands out in the waste, as it always looked)
  const lookOf = (name) => (typeof name === 'object' ? name : /^fort:/.test(name) ? FORTS[name.slice(5)] || FORTS.lush : LOOKS[name] || LOOKS.hellgate);

  // ================================================================ the projection and the rasteriser
  // Ground coordinates are screen coordinates on the ground (x right, y down = toward us); z is height and goes straight
  // up the screen. Depth is foreshortened: one world unit north-south is FY screen pixels. Every vertical stays vertical.
  const FY = 0.5;
  // The castle faces the player's camp, due west. We stand south of it, out in the field, so whatever runs away from us
  // along its line drifts to the left as it goes up the screen: LEAN px left for each px up. That one lean shows every
  // west front strongly foreshortened, with its south flank lying flat toward us, on all of the castle's buildings alike.
  const LEAN = 0.75;
  const prj = (x, y, z) => [x, y - z];
  const RGB = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const sv = (rgb, f) => f > 0 ? [rgb[0] + (255 - rgb[0]) * f, rgb[1] + (255 - rgb[1]) * f, rgb[2] + (255 - rgb[2]) * f] : [rgb[0] * (1 + f), rgb[1] * (1 + f), rgb[2] * (1 + f)];
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const hsh = (a, b, s) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const vn = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hsh(xi, yi, s), b = hsh(xi + 1, yi, s), c = hsh(xi, yi + 1, s), d = hsh(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  // light comes from the upper left (as on every sprite): a face's brightness from its ground normal (world units)
  const lightOf = (nx, ny) => { const l = Math.hypot(nx, ny) || 1; return -0.15 * (nx / l) - 0.03 * (ny / l) - 0.02; };

  // a piece: a pixel buffer over a screen rectangle; faces are painted into it in order (later = nearer)
  function piece(x0, y0, x1, y1) { x0 = Math.floor(x0) - 2; y0 = Math.floor(y0) - 2; const w = Math.ceil(x1) + 2 - x0, h = Math.ceil(y1) + 2 - y0;
    return { x0, y0, w, h, d: new Uint8ClampedArray(w * h * 4), dec: [] }; }
  // a planar convex face, its corners listed so that a face turned toward us runs positive on screen (faces turned away are
  // skipped); O, U, V: the texture frame (p along U, q along V; U, V in ground coords per world unit)
  let FQ = null; // while a build step runs a builder, its faces' pixel loops queue here (fill, area, ...) to be filled over the next steps
  function face(Pc, vs, O, U, V, fn, both) {
    const sp = vs.map((v) => prj(v[0], v[1], v[2])), n = sp.length;
    let ar = 0; for (let i = 0; i < n; i++) { const a = sp[i], b = sp[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; }
    if (ar <= 0.01 && !both) return; const sg = ar < 0 ? -1 : 1;
    const A = [U[0], U[1] - U[2]], B = [V[0], V[1] - V[2]], so = prj(O[0], O[1], O[2]), det = A[0] * B[1] - A[1] * B[0];
    if (Math.abs(det) < 1e-7) return;
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; for (const s of sp) { bx0 = Math.min(bx0, s[0]); by0 = Math.min(by0, s[1]); bx1 = Math.max(bx1, s[0]); by1 = Math.max(by1, s[1]); }
    const X0 = Math.max(Pc.x0, Math.floor(bx0)), X1 = Math.min(Pc.x0 + Pc.w, Math.ceil(bx1)), Y0 = Math.max(Pc.y0, Math.floor(by0)), Y1 = Math.min(Pc.y0 + Pc.h, Math.ceil(by1)), d = Pc.d;
    const fill = () => { for (let y = Y0; y < Y1; y++) { const cy = y + 0.5;
      for (let x = X0; x < X1; x++) { const cx = x + 0.5; let ins = true;
        for (let i = 0; i < n; i++) { const a = sp[i], b = sp[(i + 1) % n]; if (sg * ((b[0] - a[0]) * (cy - a[1]) - (b[1] - a[1]) * (cx - a[0])) < 0) { ins = false; break; } }
        if (!ins) continue;
        const dx = cx - so[0], dy = cy - so[1], p = (dx * B[1] - dy * B[0]) / det, q = (A[0] * dy - A[1] * dx) / det, col = fn(p, q);
        if (!col) continue; const i = ((y - Pc.y0) * Pc.w + (x - Pc.x0)) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255; } } };
    if (FQ) FQ.push(fill, Math.max(0, X1 - X0) * Math.max(0, Y1 - Y0)); else fill(); // (a piece's faces still fill in the order drawn)
  }
  // the side walls of a prism (a footprint listed anticlockwise on screen: west side first, going south) and its top
  function prism(Pc, foot, z0, z1, side, top, o = {}) {
    const n = foot.length;
    for (let i = 0; i < n; i++) { const a = foot[i], b = foot[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy / FY); if (L < 1e-6) continue;
      const nx = -dy / FY / L, ny = dx / L; // outward normal (world)
      if (side) face(Pc, [[a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0], [a[0], a[1], z0]], [a[0], a[1], z1], [dx / L, dy / L, 0], [0, 0, -1], side(nx, ny, L, z1 - z0, i, o.u0 ? o.u0[i] : 0)); }
    if (top) face(Pc, foot.slice().reverse().map((f) => [f[0], f[1], z1]), [0, 0, z1], [1, 0, 0], [0, FY, 0], top);
  }
  // any planar convex facet of a solid: turned so its normal points away from a point inside the solid, then drawn if it
  // faces us. Texture frame: O, U, V as for face(); by default from its first corner along its first and last edges.
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const wlen = (v) => Math.hypot(v[0], v[1] / FY, v[2]) || 1;
  function facet(Pc, pts, inside, tex, O, U, V) {
    const e1 = sub(pts[1], pts[0]), e2 = sub(pts[2], pts[0]), n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], c = sub(pts[0], inside);
    if (n[0] * c[0] + n[1] * c[1] + n[2] * c[2] < 0) pts = pts.slice().reverse();
    if (!O) { O = pts[0]; const u = sub(pts[1], pts[0]), v = sub(pts[pts.length - 1], pts[0]), lu = wlen(u), lv = wlen(v); U = [u[0] / lu, u[1] / lu, u[2] / lu]; V = [v[0] / lv, v[1] / lv, v[2] / lv]; }
    face(Pc, pts, O, U, V, tex);
  }
  // the light a facet gets, from its corners' centre relative to the solid's axis (cx, cy) and its tilt
  const facetLight = (pts, cx, cy, up = 0) => { let x = 0, y = 0; for (const q of pts) { x += q[0]; y += q[1]; } x /= pts.length; y /= pts.length; return lightOf(x - cx, (y - cy) / FY) + up; };
  // footprints
  const boxFoot = (cx, cy, a, hw, hd) => { // a box whose front looks due west (a: turned on from there, radians): hw half its front, hd half its depth
    const c = Math.cos(a), s = Math.sin(a), P = (u, v) => { const X = u * s - v * c, Y = (u * c + v * s) * FY; return [cx + X + Y * LEAN, cy + Y]; };
    return [P(-hw, hd), P(hw, hd), P(hw, -hd), P(-hw, -hd)]; }; // front's north end, front's south end, back south, back north
  const ring = (cx, cy, r, n, a0 = 0, jit) => { const out = []; for (let k = 0; k < n; k++) { const a = Math.PI + (k / n) * Math.PI * 2 + a0 - Math.PI / n, rr = r * (jit ? jit(k) : 1); out.push([cx + Math.cos(a) * rr, cy - Math.sin(a) * rr * FY]); } return out; };
  // (ring: anticlockwise on screen starting at the west, going south)

  // ---------------------------------------------------------------- textures: (p, q) -> rgb, lit by the face's light f
  const T = {
    brick: (base, f, sd, cw = 7, ch = 4) => { const b = RGB(base), mort = sv(b, -0.34 + f); return (p, q) => { const row = Math.floor(q / ch), off = (row & 1) * (cw / 2), pp = p + off + 400, col = Math.floor(pp / cw);
      if (q - row * ch >= ch - 1 || pp - col * cw >= cw - 1) return mort; return sv(b, f + (hsh(col, row, sd) - 0.5) * 0.13 + (q - row * ch < 1 ? 0.07 : 0)); }; },
    block: (base, f, sd) => T.brick(base, f, sd, 12, 7),
    rough: (base, f, sd, sc = 5) => { const b = RGB(base); return (p, q) => { const v = vn(p / sc, q / sc, sd), w = vn(p / 2.2 + 9, q / 2.2, sd + 1), k = Math.round(v * 4) / 4;
      if (Math.abs(vn(p / 7 + 3, q / 9, sd + 2) - 0.5) < 0.035) return sv(b, f - 0.38); return sv(b, f + (k - 0.5) * 0.3 + (w - 0.5) * 0.06); }; },
    ice: (base, f, sd) => { const b = RGB(base); return (p, q) => { const row = Math.floor(q / 9), col = Math.floor((p + (row & 1) * 6 + 400) / 12), lq = q - row * 9, lp = p + (row & 1) * 6 + 400 - col * 12;
      if (lq >= 8.2 || lp >= 11.2) return sv(b, f - 0.22); const st = Math.abs(((p - q * 0.6) % 9 + 9) % 9 - 4) < 0.6; return sv(b, f + (hsh(col, row, sd) - 0.5) * 0.1 + (st ? 0.22 : 0) + (lq < 1 ? 0.12 : 0)); }; },
    bone: (base, f, sd) => { const b = RGB(base), dk = sv(b, -0.55 + f); return (p, q) => { const row = Math.floor(q / 3.4), off = hsh(row, 1, sd) * 9, pp = p + off + 400, seg = Math.floor(pp / 9), lp = pp - seg * 9, lq = q - row * 3.4;
      if (lp > 8 || lq > 2.6) return dk; const knob = lp < 1.4 || lp > 6.8; return sv(b, f + (knob ? 0.08 : 0) + (lq < 0.9 ? 0.1 : -0.04) + (hsh(seg, row, sd) - 0.5) * 0.12); }; },
    log: (base, f, sd, lw = 5) => { const b = RGB(base); return (p, q) => { const k = Math.floor((p + 400) / lw), lp = (p + 400) - k * lw;
      if (lp > lw - 0.8) return sv(b, -0.45); const cyl = Math.cos((lp / lw - 0.4) * 2.6); return sv(b, f + cyl * 0.14 - 0.06 + (hsh(k, Math.floor(q / 6), sd) - 0.5) * 0.08 + (Math.abs((q + k * 3) % 11 - 5) < 0.5 ? -0.2 : 0)); }; },
    plank: (base, f, sd) => { const b = RGB(base); return (p, q) => { const k = Math.floor((p + 400) / 3); if ((p + 400) - k * 3 > 2.3) return sv(b, f - 0.35); return sv(b, f + (hsh(k, 3, sd) - 0.5) * 0.16); }; },
    bark: (base, f, sd) => { const b = RGB(base); return (p, q) => { const v = vn(p / 1.6, q / 9, sd); return sv(b, f + (v - 0.5) * 0.5 + (v < 0.25 ? -0.15 : 0)); }; },
    flesh: (base, f, sd) => { const b = RGB(base), vein = RGB('#a83a5a'); return (p, q) => { const v = vn(p / 4, q / 4, sd); if (Math.abs(vn(p / 6 + 2, q / 3, sd + 4) - 0.5) < 0.03) return sv(vein, f); return sv(b, f + (v - 0.5) * 0.24); }; },
    obsid: (base, f, sd) => { const b = RGB(base), lav = RGB('#ff5a14'), lav2 = RGB('#ffb040'); return (p, q) => { const s = Math.abs(vn(p / 6, q / 10, sd) - 0.5);
      if (s < 0.022) return hsh(Math.floor(p), Math.floor(q), sd) < 0.4 ? lav2 : lav; const fac = Math.floor(vn(p / 4 + 7, q / 4, sd + 3) * 3); return sv(b, f + fac * 0.08 + (Math.abs(((p + q) % 13 + 13) % 13 - 6) < 0.4 ? 0.25 : 0)); }; },
    thorn: (base, f, sd) => { const b = RGB(base), dk = RGB('#140c08'); return (p, q) => { const w = q + Math.sin(p * 0.35 + Math.floor(q / 4) * 1.7) * 1.6, band = Math.floor(w / 4), lw = w - band * 4;
      if (lw > 3.2) return dk; if (hsh(Math.floor(p / 2), band, sd) > 0.93 && lw < 1.4) return [26, 18, 12]; return sv(b, f + (lw < 1 ? 0.12 : 0) + (hsh(band, 2, sd) - 0.5) * 0.14); }; },
    tile: (base, f, sd) => { const b = RGB(base); return (p, q) => { const row = Math.floor(q / 3), off = (row & 1) * 2, col = Math.floor((p + off + 400) / 4);
      if (q - row * 3 > 2.2) return sv(b, f - 0.36); return sv(b, f + (hsh(col, row, sd) - 0.5) * 0.12 + (q - row * 3 < 0.9 ? 0.08 : 0)); }; },
    thatch: (base, f, sd) => { const b = RGB(base); return (p, q) => sv(b, f + (hsh(Math.floor(p * 1.6), Math.floor(q / 3), sd) - 0.5) * 0.24 + (q % 3 < 0.8 ? -0.1 : 0)); },
    hide: (base, f, sd) => { const b = RGB(base); return (p, q) => { if (Math.abs(((p + 400) % 7) - 3.5) < 0.35 && Math.floor(q) % 2) return sv(b, f - 0.4); return sv(b, f + (vn(p / 5, q / 5, sd) - 0.5) * 0.2); }; },
    flat: (base, f) => { const c = sv(RGB(base), f); return () => c; },
    paving: (base, f, sd) => { const b = RGB(base); return (p, q) => { const row = Math.floor(q / 4), col = Math.floor((p + (row & 1) * 3 + 400) / 6);
      if (q - row * 4 > 3.2 || (p + (row & 1) * 3 + 400) - col * 6 > 5.3) return sv(b, f - 0.22); return sv(b, f + (hsh(col, row, sd) - 0.5) * 0.1); }; },
  };
  const WALLTEX = { stone: 'brick', ruin: 'brick', mega: 'block', rock: 'rough', ice: 'ice', bone: 'bone', log: 'log', thorn: 'thorn', obsidian: 'obsid' };
  // a side texture with edges: a dark seam on a face's right-hand corner, a lit lip along its top
  const sideTex = (kind, base, sd, extra) => (nx, ny, L, Hh) => { const f = lightOf(nx, ny), t = T[kind](base, f, sd); return (p, q) => {
    if (extra) { const e = extra(p, q, L, Hh, f); if (e !== undefined) return e; }
    if (p > L - 0.7) return sv(RGB(base), f - 0.3); if (q < 0.8) return sv(RGB(base), f + 0.16); return t(p, q); }; };
  const topTex = (kind, base, sd, f = 0.12) => T[kind](base, f, sd);

  // ---------------------------------------------------------------- 2D dressing (drawn over a piece before it is finished)
  // dressing is queued as [fn(P, ox, oy)] in ground coords; ox/oy turn ground+height into the piece's canvas
  const dec = (Pc, fn) => Pc.dec.push(fn);
  // A human skull without its lower jaw as one solid: how far a point is from its bone (f out of the wall, s along it, z up; k: its size). Its teeth hang from 29 down to 20, its crown is at 70.
  const SKULL = (k) => {
    const el = (f, s, z, a, b, c) => { const p = Math.hypot(f / a, s / b, z / c), q = Math.hypot(f / (a * a), s / (b * b), z / (c * c)); return q < 1e-6 ? -Math.min(a, b, c) : p * (p - 1) / q; }, sm = (a, b, w) => { const h = Math.max(w - Math.abs(a - b), 0) / w; return Math.min(a, b) - h * h * w * 0.25; }, cut = (a, b, w) => -sm(-a, b, w);
    const cap = (f, s, z, A, B, r) => { const x = B[0] - A[0], y = B[1] - A[1], w = B[2] - A[2], h = Math.max(0, Math.min(1, ((f - A[0]) * x + (s - A[1]) * y + (z - A[2]) * w) / (x * x + y * y + w * w))); return Math.hypot(f - A[0] - x * h, s - A[1] - y * h, z - A[2] - w * h) - r; };
    const TH0 = []; for (const [a, r, l] of [[8, 2, 10.5], [27, 2, 9.5], [47, 2.2, 13], [68, 2.1, 9], [92, 2.2, 8.5]]) { const q = a * Math.PI / 180; TH0.push([6.5 + 19 * Math.cos(q), 11 * Math.sin(q), r, l]); }
    const eye = (f, s, z) => el(f - 20.5, s - 10, z - 44.2, 7.6, 6.7, 5.9), nose = (f, s, z) => el(f - 26, s - 1.7, z - 36.8, 6.5, 3, 4.8);
    const S = (f, s, z) => { f /= k; s = Math.abs(s) / k; z /= k;
      let d = sm(el(f + 1, s, z - 54, 22.5, 18, 16), el(f - 10, s, z - 53, 13.5, 15, 12.5), 5); // the case, the forehead
      d = cut(d, el(f - 7, s - 20.5, z - 46, 9, 5, 7), 4); // the hollow of the temple
      d = sm(d, cap(f, s, z, [23.5, 2, 51.2], [16.5, 15.2, 50], 3.2), 2); // the brow
      d = sm(d, el(f - 12.5, s, z - 35, 12.5, 11, 10), 4); // the upper jaw
      d = sm(d, cap(f, s, z, [18, 10, 37.4], [11, 16, 38.8], 3.4), 3); d = sm(d, cap(f, s, z, [11, 16, 38.8], [-6, 17.4, 40], 2.2), 2); // cheekbone and its arch
            d = cut(d, eye(f, s, z), 1.2); d = sm(d, Math.min(cap(f, s, z, [20, 0, 50.5], [25.6, 0, 42.4], 2.9), cap(f, s, z, [21, 4, 41], [22.4, 5.4, 34], 1.9)), 1.5); d = cut(d, nose(f, s, z), 0.8); // the eye, the bridge of the nose and the bone beside it, the nose
      for (const T of TH0) d = Math.min(d, cap(f, s, z, [T[0], T[1], 29], [T[0], T[1], 29 - T[3] + T[2]], T[2]));
      return d * k; };
    S.hollow = (f, s, z) => { f /= k; s = Math.abs(s) / k; z /= k; return Math.min(eye(f, s, z), nose(f, s, z)) * k; }; S.k = k; return S; };
  // A solid hewn into a gatehouse's front: every pixel looks along the castle's own line of sight, so it stands in the same perspective as the walls. O: the middle of the front's foot; U: along the front (world); o: how
  // far it reaches (up, out, hw, dn), H: the roof (behind the front and under it the house hides it)
  function hewn(Pc, K, S, O, U, o) {
    const x0 = Math.floor(O[0] - o.out * U[1] - o.hw * U[0]) - 1, x1 = Math.ceil(O[0] + o.hw * U[0] + o.out * U[1]) + 1, y0 = Math.floor(O[1] - o.up - o.hw * U[1] * FY) - 14, y1 = Math.ceil(O[1] - o.dn + (o.hw * U[1] + o.out * U[0]) * FY) + 1, W = x1 - x0, Hh = y1 - y0, dep = new Float32Array(W * Hh).fill(-1e3), lit = new Float32Array(W * Hh), pit = new Float32Array(W * Hh), LL = Math.hypot(1 / FY, 1), K0 = RGB(K.stone), K1 = RGB(K.light), KD = mixc(RGB(K.dark), RGB(sh(K.trim, 0.12)), 0.45);
    const row = (j) => { for (let i = 0; i < W; i++) { const dx = x0 + i + 0.5 - O[0], sy = y0 + j + 0.5; let z = o.up + 2, hit = false, f = 0, s = 0; const at = () => { const dY = (sy + z - O[1]) / FY; s = dx * U[0] + dY * U[1]; f = -dx * U[1] + dY * U[0]; };
        for (let n = 0; n < 70 && z > o.dn - 2; n++) { at(); if (f < 0 && z < o.H) break; const d = S(f, s, z); if (d < 0.12) { hit = true; break; } z -= Math.max(0.1, d * 0.92) / LL; }
        if (!hit) continue; const e = 0.7, d0 = S(f, s, z), nf = S(f + e, s, z) - d0, ns = S(f, s + e, z) - d0, nz = S(f, s, z + e) - d0, l = Math.hypot(nf, ns, nz) || 1; // light from the upper left, a little from where we stand
        const nx = (-nf * U[1] + ns * U[0]) / l, ny = (nf * U[0] + ns * U[1]) / l, ao = Math.max(0, Math.min(1, S(f + nf / l * 5, s + ns / l * 5, z + nz / l * 5) / 5)); lit[j * W + i] = (Math.max(0, -nx * 0.52 + ny * 0.34 + nz / l * 0.78) * 0.72 + 0.22) * (0.3 + 0.7 * ao); dep[j * W + i] = z; { const ho = S.hollow(f, s, z); pit[j * W + i] = ho < 0.9 ? 1 : 0; const zz = z / S.k; if (zz < 30.5 && f > 0) pit[j * W + i] = 2; else if (f < 13 * S.k && ho > 3) { const rw = Math.floor(zz / 6.2), an = Math.atan2(s, f + 4) * 21 + (rw & 1) * 5.5 + 200, jt = zz - rw * 6.2 < 0.95 || ((an % 11) + 11) % 11 < 0.95; if (jt) lit[j * W + i] *= 1 - 0.36 * Math.min(1, (13 * S.k - f) / 15); } } /* (the stones it is built of show from the ear back, and it runs out into the wall's own courses) */ } };
    const lay = () => { for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const q = j * W + i, z = dep[q]; if (z < -999) continue; const X = x0 + i - Pc.x0, Y = y0 + j - Pc.y0; if (X < 0 || Y < 0 || X >= Pc.w || Y >= Pc.h) continue;
        const v = Math.round((lit[q] + (vn(i / 3, j / 3, 5) - 0.5) * 0.07) * 9) / 9; let c = pit[q] === 1 ? mixc([16, 14, 12], KD, Math.max(0, v - 0.2) * 0.7) : v < 0.42 ? mixc(KD, K0, Math.max(0, v - 0.08) / 0.34) : v < 0.8 ? mixc(K0, K1, (v - 0.42) / 0.38) : sv(K1, Math.min(0.5, (v - 0.8) * 1.6));
        const far = (a, b) => { const k = (j + b) * W + i + a; return i + a >= 0 && i + a < W && j + b >= 0 && j + b < Hh && dep[k] > -999 && dep[k] > z + (pit[q] === 2 ? 1.6 : 3.4); }; if (far(-1, 0) || far(1, 0) || far(0, -1) || far(0, 1)) c = mixc(c, KD, 0.75); // (a nearer part's edge)
        const m = (Y * Pc.w + X) * 4; Pc.d[m] = c[0]; Pc.d[m + 1] = c[1]; Pc.d[m + 2] = c[2]; Pc.d[m + 3] = 255; } };
    for (let j = 0; j < Hh; j += 6) { const go = () => { for (let n = j; n < Math.min(Hh, j + 6); n++) row(n); }; if (FQ) FQ.push(go, 2400); else go(); } if (FQ) FQ.push(lay, W * Hh); else lay();
  }
  function bake(Pc, fin) {
    const [c, g] = G.Art.canvas(Pc.w, Pc.h), im = g.createImageData(Pc.w, Pc.h); im.data.set(Pc.d); g.putImageData(im, 0, 0);
    if (Pc.dec.length) { const P = G.Art.pen(g), at = (x, y, z = 0) => { const s = prj(x, y, z); return [s[0] - Pc.x0, s[1] - Pc.y0]; }; for (const f of Pc.dec) f(P, at, g); }
    return G.Art.finish(c, Object.assign({ seed: 5, noise: 0.05, grad: 0.04 }, fin || {}));
  }

  // ================================================================ the builders
  // Each returns pieces { c, x, y, key, fx } (key: how near it stands: the painter's order) and pushes light effects.
  function builders(L, K, snow, fxs) {
    const { skull, bone } = SA(), mat = WALLTEX[L.wall] || 'brick', S0 = K.stone;
    const glow = (x, y, z, r, col) => fxs.push({ f: ['glow', ...prj(x, y, z), r, col], ox: 0, oy: 0, ph: y * 0.37 });
    const fxp = (kind, x, y, z, ...rest) => { const s = prj(x, y, z); fxs.push({ f: [kind, s[0], s[1], ...rest], ox: 0, oy: 0, ph: y * 0.37 }); };
    const snowTop = (p, q) => (snow ? [236, 244, 250] : null);
    const B = {};

    // ---- the curtain wall: a run between y0 and y1 (ends cut along lines y = f(x) so it sits flush against a tower or the
    // gatehouse), height h; merlons (or stakes, spikes, crags) march down its field-side edge like the palisade's stakes
    B.wall = (WX, WT, h, ya, yb, cutA, cutB, sd) => {
      const yA = (x) => (cutA ? cutA(x) : ya), yB = (x) => (cutB ? cutB(x) : yb), x1 = WX + WT;
      const Pc = piece(WX - 6, Math.min(yA(WX), yA(x1)) - h - 14, x1 + 6, Math.max(yB(WX), yB(x1)) + 4);
      const foot = [[WX, yA(WX)], [WX, yB(WX)], [x1, yB(x1)], [x1, yA(x1)]];
      const w = L.wall;
      if (w === 'log') { // a stockade: upright logs side by side, their sharpened tips in a column; a rope lashing
        prism(Pc, foot, 0, h - 4, sideTex('log', S0, sd), topTex('log', sh(S0, -0.1), sd, 0.04));
        for (let y = Math.max(yA(WX), yA(x1)) + 2; y < Math.min(yB(WX), yB(x1)) - 1; y += 4) for (const [x, r] of [[WX + 3, 2.6], [WX + 8.5, 2.4]]) {
          const tip = 4 + hsh(Math.round(y), x | 0, sd) * 3, ft = ring(x, y, r, 6);
          prism(Pc, ft, h - 6, h - 4, sideTex('log', S0, sd + 1), null);
          for (let k = 0; k < 6; k++) { const a = [ft[k][0], ft[k][1], h - 4], b = [ft[(k + 1) % 6][0], ft[(k + 1) % 6][1], h - 4]; facet(Pc, [[x, y, h - 4 + tip], b, a], [x, y, h - 4 + tip * 0.3], T.flat(sh(S0, 0.12), facetLight([a, b], x, y, 0.04))); } }
        dec(Pc, (P, at) => { for (let y = yA(WX) + 2; y < yB(WX) - 1; y += 2) { const [sx, sy] = at(WX, y, h * 0.55); P.px(sx, sy, '#5a4a30'); }
          if (L.skulls) for (let y = yA(WX) + 9; y < yB(WX) - 4; y += 26) { const [sx, sy] = at(WX + 2, y, h - 2); skull(P, sx, sy, 1); } });
        return { Pc, key: Math.max(yB(WX), yB(x1)) };
      }
      const wt = T[mat] ? mat : 'brick', topK = w === 'rock' || w === 'thorn' ? 'rough' : w === 'bone' ? 'bone' : w === 'ice' ? 'ice' : w === 'obsidian' ? 'obsid' : 'paving';
      const rough = w === 'rock' || w === 'thorn' || w === 'ruin' || w === 'obsidian';
      const zt = (x, y) => h + (rough ? (vn(x / 4, y / 6, sd) - 0.5) * (w === 'ruin' ? 6 : 8) : 0);
      // the body: a top that dips and rises for rough builds (cut into strips so it stays planar), flat otherwise
      if (!rough) prism(Pc, foot, 0, h, sideTex(wt, S0, sd), topTex(topK, sh(S0, 0.04), sd));
      else { const ys = Math.min(yA(WX), yA(x1)), ye = Math.max(yB(WX), yB(x1));
        for (let y = ys; y < ye; y += 2) { const a = Math.max(y, yA(WX)), b = Math.min(y + 2, yB(WX)); if (b <= a) continue; const z = zt(WX, y);
          const ft = [[WX, a], [WX, b], [x1, b], [x1, a]]; prism(Pc, ft, 0, z, b >= ye - 0.01 ? sideTex(wt, S0, sd) : null, topTex(topK, sh(S0, 0.04), sd)); }
        prism(Pc, [[WX, ye - 0.01], [WX, ye], [x1, ye], [x1, ye - 0.01]], 0, zt(WX, ye), sideTex(wt, S0, sd), null); }
      // the field-side crest: merlons (stone, ice, mega), rib spikes (bone), crags (rock, ruin), thorns, glass spikes
      const y0 = Math.max(yA(WX), yA(WX + 4)) + 0.5, y1 = Math.min(yB(WX), yB(WX + 4)) - 0.5;
      const mw = w === 'mega' ? 6 : 4, step = w === 'mega' ? 9 : 6, md = w === 'mega' ? 4 : 3, mh = w === 'mega' ? 6 : 6;
      for (let y = y0, k = 0; y + md <= y1 + 0.01; y += step, k++) {
        const zb = zt(WX, y);
        if (w === 'bone') { const tip = 7 + hsh(k, 4, sd) * 5; face(Pc, [[WX + 1, y + md, zb], [WX + 4, y + md, zb], [WX + 2.5, y + md / 2, zb + tip]], [WX, y, zb], [1, 0, 0], [0, 0, -1], T.flat(L.pal === 'bone' ? K.light : '#e8dcc0', 0.04)); continue; }
        if (w === 'obsidian') { const tip = 6 + hsh(k, 4, sd) * 8; face(Pc, [[WX, y + md, zb], [WX + 5, y + md, zb], [WX + 2 + hsh(k, 2, sd), y + 1, zb + tip]], [WX, y, zb], [1, 0, 0], [0, 0, -1], T.obsid(S0, 0.06, sd)); continue; }
        if (w === 'thorn') { if (k % 2) { const tip = 4 + hsh(k, 4, sd) * 4; face(Pc, [[WX + 1, y + md, zb - 1], [WX + 3, y + md, zb - 1], [WX + 1.5, y + 1, zb + tip]], [WX, y, zb], [1, 0, 0], [0, 0, -1], T.flat('#1e140e', 0)); } continue; }
        if (w === 'rock' || w === 'ruin') { if (w === 'ruin' && hsh(k, 9, sd) < 0.35) continue; const ht = w === 'rock' ? 3 + hsh(k, 3, sd) * 7 : mh;
          prism(Pc, [[WX, y], [WX, y + md], [WX + mw, y + md], [WX + mw, y]], zb, zb + ht, sideTex(w === 'rock' ? 'rough' : 'brick', S0, sd + k), topTex(w === 'rock' ? 'rough' : 'paving', sh(S0, 0.1), sd), {}); continue; }
        prism(Pc, [[WX, y], [WX, y + md], [WX + mw, y + md], [WX + mw, y]], zb, zb + mh, sideTex(wt, S0, sd + k), topTex(topK, sh(S0, 0.14), sd));
      }
      // the low inner parapet along the yard side (stone builds)
      if (!rough && w !== 'bone') prism(Pc, [[x1 - 2, y0], [x1 - 2, y1], [x1, y1], [x1, y0]], h, h + 2, sideTex(wt, S0, sd), topTex('flat', sh(S0, 0.12), sd));
      dec(Pc, (P, at) => {
        if (snow) for (let y = y0; y < y1; y += 1.5) { const [sx, sy] = at(WX + 5 + hsh(Math.round(y * 2), 1, sd) * 5, y, zt(WX, y)); if (hsh(Math.round(y * 2), 2, sd) < 0.5) P.px(sx, sy, '#eef6fc'); }
        if (L.moss) for (let k = 0; k < (y1 - y0) / 2; k++) { const y = y0 + hsh(k, 5, sd) * (y1 - y0), [sx, sy] = at(WX + hsh(k, 6, sd) * WT, y, zt(WX, y)); P.px(sx, sy, hsh(k, 7, sd) < 0.5 ? '#4a8a30' : '#3a6a26'); }
        if (L.webs) for (let y = y0 + 10; y < y1 - 6; y += 34) { const [ax, ay] = at(WX, y, h + 4), [bx, by] = at(WX + WT, y + 8, h); for (let k = 0; k < 4; k++) P.l(ax + k * 2, ay, bx, by + k * 2, 0.6, 'rgba(230,230,240,0.85)'); }
        if (L.spikes) for (let y = y0 + 3; y < y1; y += 12) { const [sx, sy] = at(WX, y, h + 3); P.p([[sx, sy], [sx - 5, sy + 1], [sx, sy + 2]], '#2a2228'); }
        if (L.chains) for (let y = y0 + 8; y < y1; y += 30) { const [sx, sy] = at(WX + 1, y, h); for (let k = 0; k < 9; k++) P.px(sx + Math.sin(k * 0.8) * 0.6, sy + k * 2, k % 2 ? '#4a4448' : '#2a2628'); }
        if (L.horns) for (let y = y0 + 6; y < y1; y += 24) { const [sx, sy] = at(WX + 2, y, h + 6); P.p([[sx - 1, sy], [sx - 5, sy - 6], [sx + 1, sy - 1]], '#d8ccb4'); }
        if (L.reeds) for (let y = y0 + 4; y < y1; y += 9) { const [sx, sy] = at(WX - 1, y, 0); P.l(sx, sy, sx - 1 + hsh(Math.round(y), 3, sd) * 2, sy - 7 - hsh(Math.round(y), 4, sd) * 5, 0.8, '#3e5a32'); }
        if (L.skulls) for (let y = y0 + 9; y < y1 - 4; y += 26) { const [sx, sy] = at(WX + 2, y, h + 1); skull(P, sx, sy, 1); }
      });
      return { Pc, key: Math.max(yB(WX), yB(x1)) };
    };

    // ---- what tops a round tower (and the gate's own two): a ring of merlons, or a cone roof; and the arrow slit in its west side
    const crenOn = (Pc, cx, cy, rr, z, kind, base, sd) => { // a rim and a ring of merlons; the floor inside shows dark
      const rim = ring(cx, cy, rr, 12); prism(Pc, rim, z, z + 3, sideTex(kind, base, sd), topTex('flat', sh(K.dark, -0.3), sd));
      for (let k = 0; k < 12; k += 2) { const a = rim[k], b = rim[(k + 1) % 12], m = [[a[0], a[1]], [b[0], b[1]], [b[0] + (cx - b[0]) * 0.25, b[1] + (cy - b[1]) * 0.25], [a[0] + (cx - a[0]) * 0.25, a[1] + (cy - a[1]) * 0.25]];
        prism(Pc, m, z + 3, z + 8, sideTex(kind, base, sd), topTex('flat', sh(base, 0.18), sd)); }
      if (snow) dec(Pc, (P, at) => { for (let k = 0; k < 12; k++) { const a = rim[k]; const [sx, sy] = at(a[0], a[1], z + 8); P.px(sx, sy, '#eef6fc'); P.px(sx + 1, sy, '#eef6fc'); } });
    };
    const coneOn = (Pc, cx, cy, rr, z, rh, base, sd) => { const rim = ring(cx, cy, rr, 12), ap = [cx, cy, z + rh];
      for (let k = 0; k < 12; k++) { const a = [rim[k][0], rim[k][1], z], b = [rim[(k + 1) % 12][0], rim[(k + 1) % 12][1], z]; facet(Pc, [ap, b, a], [cx, cy, z + rh * 0.3], T.tile(base, facetLight([a, b], cx, cy, 0.04), sd + k)); }
      if (snow) dec(Pc, (P, at) => { const [tx, ty] = at(cx, cy, z + rh); P.l(tx, ty + 2, tx - rr * 0.5, ty + rh * 0.45, 2, '#f4faff'); }); };
    const westSlit = (Pc, x, y, r, z, h = 5) => dec(Pc, (P, at) => { const [sx, sy] = at(x - r * 0.9, y + r * 0.42 * FY, z); P.r(sx, sy - h, 2, h, '#140a08'); P.r(sx + 2, sy - h, 1, h, sh(K.light, 0.05)); });
    // a long banner hung down the west side of a tower (x, y: the foot of the wall it hangs on, z its top): it hangs on a face that
    // looks to the left, so each column of it sits a step lower than the last
    const drape = (Pc, x, y, z, len = 15, w = 5) => { if (!L.ban) return; const [c0, c1, mk] = BAN[L.ban]; dec(Pc, (P, at) => { const [sx, sy] = at(x, y, z); for (let i = 0; i < w; i++) { const y0 = sy + Math.round(i / LEAN), n = len - (i === 0 || i === w - 1 ? 0 : 2); P.r(sx + i, y0, 1, n, i === 0 ? sh(c0, 0.14) : i === w - 1 ? c1 : c0); P.r(sx + i, y0 - 1, 1, 1, '#c8a040'); if (i === (w >> 1)) P.r(sx + i, y0 + 4, 1, 2, mk); } }); };
    // ---- a horned skull in profile, its jaws agape to the left: the skull gate, and (small) the head on a tower of bones.
    // Q(x, y): from its own px (x right, y down from the hinge's foot) to a ground point; s: its scale
    const sideSkull = (Pc, Q, s) => { const li = sh(K.light, 0.04), md = sh(K.stone, 0.02), dk = K.dark, dk2 = sh(K.dark, -0.35), IK = '#080604';
        dec(Pc, (P, at) => { const pp = (pts, c) => P.p(pts.map(([x, y]) => at(...Q(x, y))), c), ee = (x, y, a, b, c) => { const [X, Y] = at(...Q(x, y)); P.e(X, Y, a * s, b * s, c); }, ll = (x1, y1, x2, y2, w, c) => { const a = at(...Q(x1, y1)), b = at(...Q(x2, y2)); P.l(a[0], a[1], b[0], b[1], w * s, c); };
          // the far horn, then the skull's far side, a step up and to the left of the near one
          pp([[8, -52], [16, -54], [18, -64], [10, -73], [-4, -77], [6, -68], [8, -61]], dk);
          pp([[-15, -22], [-16, -13], [-6, -8], [16, -10], [16, -24]], dk); // far upper jaw
          for (let k = 0; k < 4; k++) pp([[-15 + k * 5, -15], [-11 + k * 5, -14], [-13.5 + k * 5, -7]], md);
          pp([[-15, -8], [-17, -1], [-10, 0], [10, 0], [10, -8]], dk2); for (let k = 0; k < 3; k++) pp([[-15 + k * 6, -7], [-11 + k * 6, -7], [-13 + k * 6, -13]], dk);
          // the way in between the jaws
          pp([[-9, -18], [-12, 0], [16, 4], [27, -4], [25, -20]], IK); pp([[-12, 0], [-6, 5], [16, 3], [22, -3], [2, -6]], '#3a3226'); pp([[4, -2], [22, -3], [16, 3], [2, 4]], '#1e1812');
          // the cranium and the face
          ee(22, -37, 20, 17.5, li); pp([[3, -44], [-1, -36], [-6, -27], [-8, -19], [-5, -15], [22, -13], [34, -20], [40, -34], [30, -52], [12, -54]], li);
          ee(26, -34, 16, 14, md); ee(20, -41, 17, 12, li); ee(16, -47, 9, 4, sh(K.light, 0.3)); // (rounded: a lit crown, a shaded hind part)
          pp([[24, -20], [36, -24], [40, -34], [41, -24], [34, -12], [24, -10]], sh(K.stone, -0.12)); // the hinge
          // the near jaw below, its teeth, then the upper teeth
          pp([[-9, -4], [-11, 3], [-6, 8], [14, 7], [28, 0], [36, -14], [28, -18], [22, -7], [12, -1]], md); pp([[-9, -4], [-11, 1], [8, 1], [16, -3], [23, -9], [22, -7], [12, -2]], li); pp([[-6, 8], [14, 7], [28, 0], [32, -7], [26, -2], [12, 4], [-8, 5]], sh(K.stone, -0.25));
          for (let k = 0; k < 5; k++) { const x = -8 + k * 5.2, y = -3 - Math.max(0, k - 2) * 1.2; pp([[x, y], [x + 4, y], [x + 1.4, y - 7 + k]], k === 0 ? sh(K.light, 0.25) : li); }
          for (let k = 0; k < 6; k++) { const x = -7 + k * 5; pp([[x, -16], [x + 4.4, -15.5], [x + 1.6, k === 0 ? -5 : -9 + k * 0.6]], k === 0 ? sh(K.light, 0.3) : li); }
          pp([[-7, -17], [22, -14.5], [22, -13], [-6, -15]], sh(K.stone, -0.3)); // the gum line
          // nose, eyes (the near one full, the far one a sliver at the brow), the cheekbone
          pp([[-5, -25], [-1, -29], [2, -24], [-1, -21], [-5, -21]], IK); ee(10, -33, 7.4, 6.8, dk); ee(9.5, -33, 6.4, 5.8, IK); pp([[1, -41], [18, -43], [20, -37], [10, -40], [2, -36]], li); pp([[-3, -35], [0, -39], [1, -33], [-1, -29.5]], IK);
          pp([[6, -23], [24, -26], [34, -24], [24, -21], [8, -20]], sh(K.light, 0.16));
          ll(27, -50, 24, -42, 0.9, dk); ll(24, -42, 28, -38, 0.9, dk); ll(33, -40, 30, -31, 0.8, dk); // cracks
          // the near horn: rooted behind the brow, sweeping up and forward over the field side
          pp([[18, -51], [28, -48], [36, -54], [38, -63], [32, -72], [20, -78], [4, -80], [16, -74], [24, -68], [26, -60], [22, -55]], li); pp([[28, -48], [36, -54], [38, -63], [32, -72], [33, -63], [30, -55], [24, -51]], md); for (const [a, b, c, d] of [[21, -54, 27, -50], [25, -58, 33, -55], [26, -63, 35, -63], [23, -68, 31, -71], [18, -72, 22, -77]]) ll(a, b, c, d, 0.9, sh(K.stone, -0.25)); }); };

    // ---- a tower standing on the wall line (or alone in the yard). cx, cy: the foot's centre; r: radius (world);
    // ht: body height. Its windows look toward the field. Returns the piece, plus its front arc for the wall cuts.
    // the cap of a giant mushroom, set on its stem at (tx, ty), R wide to either side and h high: gills under it, light from the upper left, spots
    const CP = L.cap, STEM = CP ? CP[0] : K.stone, capOn = (P, tx, ty, R, h) => { tx = Math.round(tx); ty = Math.round(ty); P.e(tx, ty + 1, R * 0.95, R * 0.27, '#5a4a36'); P.e(tx, ty + 0.4, R * 0.88, R * 0.19, sh(CP[0], -0.12)); for (let i = -6; i <= 6; i++) P.l(tx + i * R * 0.05, ty, tx + i * R * 0.142, ty + R * 0.2 - i * i * R * 0.004, 0.8, '#6e5c44'); for (let y = 0; y < h; y++) { const w = R * Math.sqrt(1 - (y / h) ** 2 * 0.98); P.r(tx - w, ty - y, w * 2, 1, y < 2 ? CP[1] : CP[2]); P.r(tx + w * 0.42, ty - y, w * 0.58, 1, CP[1]); } P.e(tx - R * 0.2, ty - h * 0.62, R * 0.46, h * 0.24, CP[3]);
      for (const [a, b, q] of [[0, 0.8, 0.13], [-0.42, 0.52, 0.13], [0.42, 0.52, 0.12], [-0.76, 0.24, 0.11], [0.76, 0.24, 0.1], [-0.2, 0.22, 0.09], [0.2, 0.22, 0.09]]) P.e(tx + a * R, ty - b * h, Math.max(1.4, R * q), Math.max(1, R * q * 0.62), a > 0.3 ? sh(CP[4], -0.2) : CP[4]); for (let x = -R * 0.9; x < R * 0.9; x += 5) if (hsh(Math.round(x + tx), 3, 7) < 0.45) P.r(tx + x, ty + 1, 1, 3 + hsh(Math.round(x), 5, 7) * 6, '#3d6832'); }; // (threads of moss from its brim)
    B.tower = (type, cx, cy, r, ht, sd, scale = 1) => {
      const Pc = piece(cx - r * 2.2 - 14, cy - ht * 1.9 - 50, cx + r * 2.2 + 14, cy + r * FY + 8);
      const side = (kind, base, ex) => sideTex(kind, base, sd, ex), sideOf = (x) => x;
      const win = (z, col) => (p, q, Lf, Hh, f) => undefined;
      const lightsFace = [];
      const crenTop = (z, rr, kind, base) => crenOn(Pc, cx, cy, rr, z, kind, base, sd);
      const cone = (z, rr, rh, base) => { coneOn(Pc, cx, cy, rr, z, rh, base, sd); fxp('flag', cx, cy, z + rh); };
      const body = (kind, base, n = 12) => { const ft = ring(cx, cy, r, n); prism(Pc, ft, 0, ht, side(kind, base, (p, q, Lf, Hh, f) => (q > Hh - 4 ? sv(RGB(base), f - 0.16) : undefined)), topTex('flat', sh(K.dark, -0.3), sd)); return ft; };
      const windows = (zs, w = 3, h = 5) => { for (const z of zs) { const wx = cx - r * 0.87, wy = cy + r * 0.5 * FY; dec(Pc, (P, at) => { const [sx, sy] = at(wx, wy, z); P.r(sx - 1, sy - h, w, h, '#140a08'); P.px(sx, sy - h - 1, '#140a08'); }); glow(wx, wy, z + h / 2, 9); } }; // (they look out to the left, over the field)
      const t = type;
      if (t === 'round' || t === 'ruin' || t === 'square' || t === 'spire' || t === 'chimney') {
        const kind = L.wall === 'mega' ? 'block' : L.wall === 'ice' ? 'ice' : 'brick', base = S0;
        if (t === 'square') { const ft = boxFoot(cx, cy, 0, r * 0.95, r * 0.8); prism(Pc, ft, 0, ht, side(kind, base), topTex('flat', sh(K.dark, -0.3), sd));
          // crenels: a merlon at each corner and between, along the visible edges
          for (let e = 0; e < 4; e++) { const a = ft[e], b = ft[(e + 1) % 4]; for (let k = 0; k < 4; k++) { if (k % 2) continue; const u0 = k / 4, u1 = (k + 1) / 4, m = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
            const p0 = m(u0), p1 = m(u1), inx = (cx - (p0[0] + p1[0]) / 2) * 0.22, iny = (cy - (p0[1] + p1[1]) / 2) * 0.22;
            prism(Pc, [p0, p1, [p1[0] + inx, p1[1] + iny], [p0[0] + inx, p0[1] + iny]], ht, ht + 6, side(kind, base), topTex('flat', sh(base, 0.18), sd)); } }
          if (L.horns) dec(Pc, (P, at) => { for (const c0 of [ft[0], ft[3]]) { const [sx, sy] = at(c0[0], c0[1], ht + 5); P.p([[sx - 1, sy], [sx - 6, sy - 9], [sx + 2, sy - 1]], '#d8ccb4'); } });
          for (const z of [ht * 0.4, ht * 0.75]) { const a = ft[0], b = ft[1], wx = (a[0] + b[0]) / 2, wy = (a[1] + b[1]) / 2; dec(Pc, (P, at) => { const [sx, sy] = at(wx, wy, z); P.r(sx - 1, sy - 5, 2, 6, '#140a08'); P.r(sx + 1, sy - 4, 1, 6, sh(K.light, 0.05)); }); glow(wx, wy, z + 2, 9); }
          if (scale === 1) drape(Pc, (ft[0][0] * 0.62 + ft[1][0] * 0.38) - 2, ft[0][1] * 0.62 + ft[1][1] * 0.38, ht - 4, 16);
          fxp('flag', cx, cy, ht + 6, 0, 5); }
        else if (t === 'chimney') { const ft = boxFoot(cx, cy, 0, r * 0.75, r * 0.6); prism(Pc, ft, 0, ht, side('brick', base, (p, q, Lf, Hh, f) => (Math.abs(q - Hh * 0.3) < 1 || Math.abs(q - Hh * 0.62) < 1 ? sv(RGB('#2a2628'), f) : undefined)), topTex('flat', '#0e0808', sd));
          const fr = boxFoot(cx, cy, 0, r * 0.87, r * 0.7); prism(Pc, fr, ht - 4, ht, side('brick', sh(base, 0.08)), topTex('flat', '#120a08', sd));
          const a = ft[0], b = ft[1], vx = (a[0] + b[0]) / 2, vy = (a[1] + b[1]) / 2; dec(Pc, (P, at) => { const [sx, sy] = at(vx, vy, ht * 0.45); P.p([[sx - 2, sy - 8], [sx + 2, sy - 4], [sx + 2, sy + 3], [sx - 2, sy - 1]], '#1a0806'); P.p([[sx - 1, sy - 5], [sx + 1.6, sy - 2], [sx + 1.6, sy + 2], [sx - 1, sy - 1]], '#ff8a2a'); P.px(sx, sy - 2, '#ffe080'); });
          glow(vx, vy, ht * 0.45 + 3, 12, '255,140,40'); fxp('smoke', cx, cy, ht + 1, 2); }
        else { const ft = body(kind, base);
          if (t === 'ruin') { // a broken top: the rim bitten away, moss in the cracks
            for (let k = 0; k < 12; k++) { const a = ft[k], b = ft[(k + 1) % 12], hh = 3 + hsh(k, 7, sd) * 9; if (hsh(k, 8, sd) < 0.45) continue; prism(Pc, [a, b, [b[0] + (cx - b[0]) * 0.22, b[1] + (cy - b[1]) * 0.22], [a[0] + (cx - a[0]) * 0.22, a[1] + (cy - a[1]) * 0.22]], ht, ht + hh, side(kind, base), topTex('flat', sh(base, 0.16), sd)); }
            dec(Pc, (P, at) => { for (let k = 0; k < 16; k++) { const a = (k / 16) * 3.1 + 1.6, [sx, sy] = at(cx + Math.cos(a) * r, cy + Math.sin(a) * r * FY, ht * hsh(k, 2, sd)); P.px(sx, sy, hsh(k, 3, sd) < 0.5 ? '#4a8a30' : '#3a6a26'); } }); }
          else if (t === 'spire') { const band = ring(cx, cy, r + 1.5, 12); prism(Pc, band, ht - 5, ht, side(kind, sh(base, 0.06)), null); cone(ht, r + 2.5, r * 3.4 * scale, K.roof);
            dec(Pc, (P, at) => { for (const d of [-1, 1]) { const [sx, sy] = at(cx + d * (r + 1), cy + r * 0.3 * FY, ht); P.p([[sx - 2, sy], [sx + 2, sy], [sx, sy - 10]], sh(K.roof, 0.1)); } }); if (L.bats) fxp('bats', cx, cy, ht + r * 3.4 + 6); }
          else if (t === 'round' && L.cone) { const band = ring(cx, cy, r + 1.5, 12); prism(Pc, band, ht - 5, ht, side(kind, sh(base, 0.06)), null); cone(ht, r + 3, r * 2, K.roof); }
          else { const band = ring(cx, cy, r + 1.5, 12); prism(Pc, band, ht - 5, ht, side(kind, sh(base, 0.06)), null); crenTop(ht, r + 1.5, kind, base); fxp('flag', cx, cy, ht + 8, 0, 5); }
          const hung = scale === 1 && L.ban && (t === 'round' || t === 'spire'); windows(hung ? [ht * 0.34] : [ht * 0.42, ht * 0.75]); if (hung) drape(Pc, cx - r * 0.86, cy + r * 0.2 * FY, ht - 7, 15); }
        if (L.smoke && t !== 'chimney' && t !== 'spire' && !L.cone) fxp('smoke', cx, cy, ht + 6, L.smoke);
      }
      else if (t === 'mega') { // a trilithon: two standing stones and a lintel, its doorway toward the field; runes
        const hs = ht * 0.82, s1 = boxFoot(cx - 4, cy - 6, 0, 4, 4), s2 = boxFoot(cx + 4, cy + 5, 0, 4, 4);
        prism(Pc, s1, 0, hs, side('rough', S0), topTex('rough', sh(S0, 0.1), sd)); prism(Pc, s2, 0, hs - 2, side('rough', S0), topTex('rough', sh(S0, 0.1), sd));
        const li = boxFoot(cx, cy - 0.5, 0, r * 1.45, 5); prism(Pc, li, hs - 1, hs + 6, side('rough', sh(S0, 0.04)), topTex('rough', sh(S0, 0.16), sd));
        for (const [x, y, z] of [[cx - 7, cy - 5, hs * 0.55], [cx + 1, cy + 6, hs * 0.45], [cx - 7, cy - 5, hs * 0.3]]) fxp('rune', x, y, z);
        if (snow) dec(Pc, (P, at) => { for (let k = 0; k < li.length; k++) { const a = li[k], b = li[(k + 1) % 4]; for (let u = 0; u < 1; u += 0.12) { const [sx, sy] = at(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, hs + 6); P.px(sx, sy, '#eef6fc'); } } }); }
      else if (t === 'crag' || t === 'rock') { // a rock pinnacle: a lumpy cone of facets
        const n = 9, ft = ring(cx, cy, r * 1.1, n, 0.3, (k) => 0.75 + hsh(k, 1, sd) * 0.5), ap = [cx + 2, cy - 1, ht * 1.1];
        const mid = ft.map(([x, y], k) => [x + (ap[0] - x) * 0.45 + (hsh(k, 4, sd) - 0.5) * 3, y + (ap[1] - y) * 0.45, ht * (0.4 + hsh(k, 2, sd) * 0.2)]);
        const inC = [cx, cy, ht * 0.3];
        for (let k = 0; k < n; k++) { const a = [ft[k][0], ft[k][1], 0], b = [ft[(k + 1) % n][0], ft[(k + 1) % n][1], 0], c = mid[(k + 1) % n], d = mid[k], f = facetLight([a, b], cx, cy);
          facet(Pc, [d, c, b, a], inC, T.rough(S0, f, sd + k)); facet(Pc, [ap, c, d], inC, T.rough(S0, f + 0.07, sd + k + 9)); }
        if (snow) dec(Pc, (P, at) => { const [sx, sy] = at(ap[0], ap[1], ap[2]); P.p([[sx - 5, sy + 6], [sx, sy], [sx + 4, sy + 5], [sx, sy + 3]], '#eef6fc'); });
        if (L.nest) { dec(Pc, (P, at) => { const [sx, sy] = at(ap[0], ap[1], ap[2] - 1); P.e(sx, sy, 8, 3, '#5a4028'); for (let k = 0; k < 9; k++) P.l(sx - 8 + k * 2, sy + 1, sx - 6 + k * 2, sy - 2, 0.8, '#7a5a38'); P.e(sx - 2, sy - 1, 1.6, 1.3, '#d8d0b8'); P.e(sx + 2, sy - 1.5, 1.5, 1.2, '#c8c0a8'); }); }
        if (L.webs) dec(Pc, (P, at) => { const [sx, sy] = at(cx - r * 0.6, cy + 2, ht * 0.7); for (let k = 0; k < 6; k++) P.l(sx - 6 + k * 3, sy - 6, sx + 2, sy + 10, 0.6, 'rgba(230,230,240,0.85)'); for (let rr = 4; rr < 14; rr += 4) P.l(sx - rr, sy - 3 + rr * 0.5, sx + rr, sy - 2 + rr * 0.5, 0.6, 'rgba(230,230,240,0.85)'); P.e(sx + 3, sy + 12, 2.2, 2.8, '#e8e4d8'); });
        if (L.lava) glow(cx, cy, ht * 0.5, 8, '255,110,30');
        if (L.reeds) dec(Pc, (P, at) => { for (let k = 0; k < 5; k++) { const [sx, sy] = at(cx - r + k * 3, cy + r * FY * 0.8, 0); P.l(sx, sy, sx + (hsh(k, 6, sd) - 0.5) * 3, sy - 8 - hsh(k, 7, sd) * 5, 0.8, '#3e5a32'); } }); }
      else if (t === 'icespike' || t === 'obsidian') { // a cluster of faceted crystals / a jagged spike of black glass
        const crys = t === 'icespike' ? [[-5, -1, 0.62, 4], [5, 2, 0.72, 4.4], [0, 0, 1, 5.4]] : [[-3, 1, 0.55, 5], [0, 0, 1, 7.5]];
        for (const [dx, dy, hh, rr] of crys) { const x = cx + dx, y = cy + dy, H = ht * 1.05 * hh, ft = ring(x, y, rr, 6, 0.4), ap = [x + (t === 'obsidian' ? 1.5 : 0), y, H + rr * 1.6];
          const tex = (f, s) => (t === 'icespike' ? T.ice(S0, f, s) : T.obsid(S0, f, s));
          prism(Pc, ft, 0, H, (nx, ny, Ln, Hh, i) => { const f = lightOf(nx, ny), tt = tex(f, sd + i); return (p, q) => (p > Ln - 0.7 ? sv(RGB(S0), f - 0.25) : p < 0.8 ? sv(RGB(K.light), f) : tt(p, q)); }, null);
          for (let k = 0; k < 6; k++) { const a = [ft[k][0], ft[k][1], H], b = [ft[(k + 1) % 6][0], ft[(k + 1) % 6][1], H]; facet(Pc, [ap, b, a], [x, y, H], tex(facetLight([a, b], x, y, 0.1), sd + 20 + k)); } }
        if (t === 'icespike') glow(cx, cy, ht * 0.45, 12, '140,230,255'); else { glow(cx, cy, ht * 1.3, 12, '255,120,30'); fxp('ember', cx, cy, ht * 1.3); } }
      else if (t === 'bone') { // a spine of vertebrae, ribs flaring out, a great horned skull on top, its sockets burning
        for (let k = 0, z = 0; z < ht - 6; k++, z += 6) { const rr = r * (0.9 - k * 0.03), ft = ring(cx, cy, rr, 10); prism(Pc, ft, z, z + 4.5, sideTex('bone', K.stone, sd + k), topTex('flat', K.light, sd));
          const ft2 = ring(cx, cy, rr * 0.55, 8); prism(Pc, ft2, z + 4.5, z + 6, sideTex('flat', K.dark, sd), null);
          if (k % 2 === 0) dec(Pc, (P, at) => { const [ax, ay] = at(cx - rr, cy, z + 3), [bx, by] = at(cx + rr, cy, z + 3); P.l(ax, ay, ax - 6, ay - 8, 1.4, K.stone); P.l(bx, by, bx + 6, by - 8, 1.4, sh(K.stone, -0.15)); }); }
        if (L.gate === 'skull' && scale === 1) { // beside a skull gate the wall towers wear a crown of ribs, so the gate's skull stays the one face
          dec(Pc, (P, at) => { for (let k = 0; k < 7; k++) { const aa = Math.PI + (k / 7) * Math.PI * 2, [bx, by] = at(cx + Math.cos(aa) * r * 0.8, cy + Math.sin(aa) * r * 0.8, ht - 2), lean = Math.cos(aa) * 3;
            P.l(bx, by, bx + lean, by - 9 - (k % 2) * 3, 1.6, k % 3 ? K.light : K.stone); } const [sx, sy] = at(cx, cy, ht); P.e(sx, sy, 3, 1.6, '#0a0806'); });
          const s = prj(cx, cy, ht + 1); fxs.push({ f: ['glow', s[0], s[1], 9, L.wisp], ox: 0, oy: 0, ph: cy }); }
        else { const s = r * 0.042, Q = (x, y) => [cx - 2 - 8 * s + x * s, cy + (y + 14) * s, ht]; sideSkull(Pc, Q, s); // the great skull on top stares out to the left
          { const a = prj(...Q(-0.5, -34)), b = prj(...Q(9, -33)); fxs.push({ f: ['eyes', a[0], a[1], b[0], b[1]], ox: 0, oy: 0, ph: cy }); } } }
      else if (t === 'chain') { // a thin black iron spire, hooked arms and swinging chains, a fire in its cage
        const ft = ring(cx, cy, 5, 6), ap = [cx, cy, ht * 1.2]; for (let k = 0; k < 6; k++) { const a = [ft[k][0], ft[k][1], 0], b = [ft[(k + 1) % 6][0], ft[(k + 1) % 6][1], 0]; facet(Pc, [ap, b, a], [cx, cy, ht * 0.3], T.flat(S0, facetLight([a, b], cx, cy, 0.04))); }
        dec(Pc, (P, at) => { for (const [z, d] of [[ht * 0.4, -1], [ht * 0.6, 1], [ht * 0.8, -1]]) { const [sx, sy] = at(cx, cy, z), ax = sx + d * 12; P.l(sx, sy, ax, sy - 4, 1.6, K.stone); P.p([[ax - 1, sy - 7], [ax + 1, sy - 7], [ax, sy - 11]], K.stone);
          for (let k = 0; k < 9; k++) P.px(ax + Math.sin(k * 0.5) * 1.2, sy - 3 + k * 2, k % 2 ? '#6a6266' : '#3a3438'); }
          const [cx2, cy2] = at(cx, cy, ht * 0.86); P.r(cx2 - 4, cy2 - 2, 8, 4, '#2a0a08'); });
        glow(cx, cy, ht * 0.86, 12, '255,70,20'); }
      else if (t === 'log') { // a stilted watchtower: braced legs, a plank hut on top under a hide roof, turned toward the field
        const hy = ht * 0.66, legs = boxFoot(cx, cy, 0, r * 0.9, r * 0.75);
        for (const lg of [legs[3], legs[2], legs[0], legs[1]]) prism(Pc, ring(lg[0], lg[1], 1.6, 6), 0, hy, sideTex('log', S0, sd, null), null);
        dec(Pc, (P, at) => { const a = at(legs[0][0], legs[0][1], 2), b = at(legs[1][0], legs[1][1], hy - 4), c = at(legs[1][0], legs[1][1], 2), d = at(legs[0][0], legs[0][1], hy - 4); P.l(a[0], a[1], b[0], b[1], 1.2, K.dark); P.l(c[0], c[1], d[0], d[1], 1.2, K.dark); });
        const hut = boxFoot(cx, cy, 0, r * 1.1, r * 0.92); prism(Pc, hut, hy, hy + 13, sideTex('plank', S0, sd, (p, q, Ln, Hh, f) => (q > Hh - 2 ? sv(RGB(K.dark), f) : undefined)), topTex('flat', K.dark, sd));
        B.roof(Pc, cx, cy, 0, r * 1.4, r * 1.15, hy + 13, 11, 'gable', T.hide, '#7e6c40', sd);
        const a = hut[0], b = hut[1], wx = (a[0] + b[0]) / 2, wy = (a[1] + b[1]) / 2; dec(Pc, (P, at) => { const [sx, sy] = at(wx, wy, hy + 9); P.p([[sx - 2, sy - 5], [sx + 2, sy], [sx + 2, sy + 4], [sx - 2, sy - 1]], '#140a08'); if (L.skulls) skull(P, sx - 2, sy + 7, 1); }); glow(wx, wy, hy + 8, 10);
        fxp('flag', cx, cy, hy + 22); }
      else if (t === 'junk') { // a goblin junk tower: crates stacked crooked, a patched roof, a crane arm
        let z = 0, k = 0; const cols = ['#7a5634', '#6a4a2c', '#8a6238', '#5e4228'];
        for (; z < ht - 8; k++) { const s = r * (1 - k * 0.07), hh = 9 + (k % 2) * 3, a = k % 2 ? 0.16 : -0.1, ox = (k % 2 ? 1.2 : -0.8) * k * 0.4, ck = cols[k % 4]; // (ck: this crate's colour, fixed now for its faces' fill)
          prism(Pc, boxFoot(cx + ox, cy, a, s, s * 0.9), z, z + hh, sideTex('plank', cols[k % 4], sd + k, (p, q, Ln, Hh, f) => (Math.abs(p - q * Ln / Hh) < 0.6 ? sv(RGB(ck), f - 0.3) : undefined)), topTex('plank', sh(cols[k % 4], 0.1), sd)); z += hh; }
        B.roof(Pc, cx + 1, cy, 0.06, r * 1.15, r * 0.95, z, 11, 'gable', T.thatch, '#8a3a2a', sd);
        dec(Pc, (P, at) => { const [sx, sy] = at(cx, cy, z + 6); P.l(sx, sy, sx + 16, sy - 6, 1.2, '#5a3a22'); P.l(sx + 16, sy - 6, sx + 16, sy + 6, 0.8, '#3a2a1a'); });
        { const ft = boxFoot(cx, cy, 0, r, r * 0.9), wx = (ft[0][0] + ft[1][0]) / 2, wy = (ft[0][1] + ft[1][1]) / 2; dec(Pc, (P, at) => { for (const z2 of [0.5, 0.24]) { const [sx, sy] = at(wx, wy, ht * z2); P.p([[sx - 2, sy - 6], [sx + 2, sy - 1], [sx + 2, sy + 4], [sx - 2, sy - 1]], '#160c08'); } }); glow(wx, wy, ht * 0.5, 9); drape(Pc, wx - 3, wy - 2, z - 2, 11); } fxp('flag', cx, cy, z + 10); }
      else if (t === 'tree') { // a gnarled hold-tree: a twisted trunk, a lantern in its hollow, a dark canopy
        for (let z = 0, k = 0; z < ht * 0.75; z += 4, k++) { const rr = r * (0.72 - (z / ht) * 0.25), ox = Math.sin(k * 0.7 + sd) * 1.6; prism(Pc, ring(cx + ox, cy, rr, 10, 0, (j) => 0.85 + hsh(j, k, sd) * 0.3), z, z + 4.2, sideTex('bark', CP ? STEM : S0, sd + k), z + 4 >= ht * 0.75 ? topTex('bark', CP ? STEM : S0, sd) : null); }
        dec(Pc, (P, at) => { if (CP) { const [tx, ty] = at(cx, cy, ht * 0.74); capOn(P, tx, ty, r * 1.75, r * 1.25); } else { for (let k = 0; k < 5; k++) { const d = k % 2 ? 1 : -1, [sx, sy] = at(cx, cy, ht * (0.55 + k * 0.06)); P.l(sx, sy, sx + d * (12 + k * 2), sy - 10, 2, K.stone); P.l(sx + d * (12 + k * 2), sy - 10, sx + d * (16 + k * 2), sy - 18, 1, K.stone); }
          const [tx, ty] = at(cx, cy, ht * 0.95); for (let k = 0; k < 16; k++) P.l(tx + (k % 5 - 2) * 1.5, ty + 7, tx + (hsh(k, 1, sd) - 0.5) * r * 3.4, ty + (hsh(k, 2, sd) - 0.5) * 18 + 1, 1.2, K.stone); for (let k = 0; k < 16; k++) P.e(tx + (hsh(k, 1, sd) - 0.5) * r * 3.4, ty + (hsh(k, 2, sd) - 0.5) * 18, 4 + hsh(k, 3, sd) * 2, 2.6, hsh(k, 4, sd) < 0.5 ? K.roof : sh(K.roof, -0.2)); }
          const [hx, hy] = at(cx - r * 0.66, cy + 1, ht * 0.3); P.e(hx + 0.6, hy, 3.2, 5.6, sh(STEM, 0.2)); P.e(hx, hy, 2.2, 4.6, '#100a06'); for (let k = 0; k < 4; k++) { const [rx, ry] = at(cx - r * 0.3 + k * 3, cy + r * FY * 0.6, 0); P.l(rx, ry, rx - 4 + k * 2, ry + 2, 2, CP ? '#3d6832' : K.stone); } });
        glow(cx - r * 0.66, cy + 1, ht * 0.3, 11); }
      else if (t === 'eye') { // a fleshy stalk, veined; a great lidded eye on top glaring toward the field
        for (let z = 0, k = 0; z < ht * 0.8; z += 3, k++) { const rr = r * (0.55 - z / ht * 0.15) + Math.sin(z * 0.3) * 0.6, ox = Math.sin(z * 0.12 + sd) * 1.5; prism(Pc, ring(cx + ox, cy, rr, 10), z, z + 3.2, sideTex('flesh', K.stone, sd + k), null); }
        const ez = ht * 0.8 + r * 0.6; dec(Pc, (P, at) => { const [sx, sy] = at(cx, cy, ez), er = r * 1.05; P.e(sx + 1, sy, er + 2, er * 0.88 + 1, K.stone); P.e(sx - 1.5, sy, er * 0.92, er * 0.78, '#f0e8e0'); P.e(sx + er * 0.3, sy + er * 0.1, er * 0.7, er * 0.7, sh('#f0e8e0', -0.12)); P.e(sx - er * 0.56, sy, er * 0.36, er * 0.52, '#c8302a'); P.e(sx - er * 0.68, sy, er * 0.15, er * 0.38, '#0a0406'); P.px(sx - er * 0.4, sy - 3, '#ffffff');
          P.p([[sx - er - 2, sy - 3], [sx - er * 0.3, sy - er - 2], [sx + er * 0.7, sy - er * 0.9], [sx + er + 3, sy + 2], [sx + er * 0.6, sy - er * 0.35], [sx - er * 0.2, sy - er * 0.62]], K.stone); });
        { const s = prj(cx - r * 1.05 * 0.68, cy, ez); fxs.push({ f: ['iris', s[0], s[1]], ox: 0, oy: 0, ph: cy }); } }
      return { Pc, key: cy + r * FY };
    };

    // ---- roofs on a box: 'gable' (ridge running front to back, so its gable end faces the field: we see one long slope, and the
    // gable at its left end, foreshortened) or 'pyr'
    B.roof = (Pc, cx, cy, a, hw, hd, z, rh, kind, tex, base, sd) => {
      const ft = boxFoot(cx, cy, a, hw, hd), ap = [cx, cy, z + rh];
      const inR = [cx, cy, z + rh * 0.2];
      if (kind === 'pyr') { for (let k = 0; k < 4; k++) { const p0 = [ft[k][0], ft[k][1], z], p1 = [ft[(k + 1) % 4][0], ft[(k + 1) % 4][1], z], e = sub(p1, p0), le = wlen(e), m = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, z], s2 = sub(ap, m), ls = wlen(s2);
          facet(Pc, [ap, p1, p0], inR, tex(base, facetLight([p0, p1], cx, cy, 0.06), sd + k), ap, [e[0] / le, e[1] / le, 0], [-s2[0] / ls, -s2[1] / ls, -s2[2] / ls]); } return; }
      // gable: the ridge from the front middle to the back middle; slopes north-ish (hidden mostly) and south-ish; the gable end on the front
      const mf = [(ft[0][0] + ft[1][0]) / 2, (ft[0][1] + ft[1][1]) / 2], mb = [(ft[2][0] + ft[3][0]) / 2, (ft[2][1] + ft[3][1]) / 2];
      const R0 = [mf[0], mf[1], z + rh], R1 = [mb[0], mb[1], z + rh];
      const F = (q) => [q[0], q[1], z], f0 = F(ft[0]), f1 = F(ft[1]), f2 = F(ft[2]), f3 = F(ft[3]), along = sub(f2, f1), la = wlen(along), U = [along[0] / la, along[1] / la, 0];
      const dn = (top, bot) => { const v = sub(bot, top), l = wlen(v); return [v[0] / l, v[1] / l, v[2] / l]; };
      facet(Pc, [R0, R1, f2, f1], inR, tex(base, -0.04, sd), R0, U, dn(R0, f1)); // the slope turned toward us
      facet(Pc, [R1, R0, f0, f3], inR, tex(base, 0.12, sd + 1), R1, [-U[0], -U[1], 0], dn(R1, f3)); // the far slope (shows if turned enough)
      const ge = sub(f1, f0), lg = wlen(ge); facet(Pc, [R0, f1, f0], inR, T.plank(sh(K.stone, 0.06), lightOf(-Math.cos(a), Math.sin(a)), sd), [f0[0], f0[1], z + rh], [ge[0] / lg, ge[1] / lg, 0], [0, 0, -1]); // the gable end
    };

    // ---- a small building in the yard, turned toward the field: a house, a hut, a tent, a tomb (or a little tower)
    B.ward = (kind, cx, cy, sd) => {
      const Pc = piece(cx - 30, cy - 50, cx + 30, cy + 10), a = 0; // (their fronts to the left, like the gate)
      if (kind === 'house') { const ft = boxFoot(cx, cy, a, 9, 7); prism(Pc, ft, 0, 11, sideTex(L.wall === 'log' ? 'plank' : 'brick', sh(K.stone, 0.1), sd), null); B.roof(Pc, cx, cy, a, 10.5, 8.5, 11, 9, 'gable', T.tile, K.roof, sd);
        const wx = (ft[0][0] * 0.35 + ft[1][0] * 0.65), wy = (ft[0][1] * 0.35 + ft[1][1] * 0.65); dec(Pc, (P, at) => { const [sx, sy] = at(wx, wy, 0); P.p([[sx - 2, sy - 8], [sx + 1, sy - 5], [sx + 1, sy + 1], [sx - 2, sy - 2]], '#140c10'); }); glow(wx, wy, 4, 8);
        if (L.smoke) fxp('smoke', ft[2][0], ft[2][1], 22, 1); if (snow) dec(Pc, (P, at) => { const [sx, sy] = at(cx, cy, 20); P.e(sx, sy, 7, 2, '#f4faff'); }); }
      else if (kind === 'hut') { const ft = ring(cx, cy, 8, 8); prism(Pc, ft, 0, 8, sideTex('plank', '#7a5634', sd), null); const ap = [cx, cy, 20];
        for (let k = 0; k < 8; k++) { const p0 = [ft[k][0], ft[k][1], 8], p1 = [ft[(k + 1) % 8][0], ft[(k + 1) % 8][1], 8]; facet(Pc, [ap, p1, p0], [cx, cy, 10], T.thatch(k % 3 ? '#8a6a34' : '#5a6a3a', facetLight([p0, p1], cx, cy), sd + k)); }
        glow(cx - 7, cy + 1, 4, 7); }
      else if (kind === 'tent') { const ft = ring(cx, cy, 9, 8), ap = [cx, cy, 18];
        for (let k = 0; k < 8; k++) { const p0 = [ft[k][0], ft[k][1], 0], p1 = [ft[(k + 1) % 8][0], ft[(k + 1) % 8][1], 0]; facet(Pc, [ap, p1, p0], [cx, cy, 4], T.hide('#6a4a2e', facetLight([p0, p1], cx, cy), sd + k)); }
        dec(Pc, (P, at) => { const [sx, sy] = at(cx, cy, 18); P.l(sx, sy, sx - 3, sy - 4, 1, '#3a2a1a'); P.l(sx, sy, sx + 3, sy - 4, 1, '#3a2a1a'); const [dx, dy] = at(cx - 8, cy + 2, 0); P.p([[dx, dy], [dx + 3, dy - 9], [dx + 6, dy]], '#1a100a'); skull(P, sx, sy + 6, 0.8); }); }
      else if (kind === 'tomb') { const ft = boxFoot(cx, cy, a, 8, 6); prism(Pc, ft, 0, 10, sideTex('brick', K.stone, sd), null); B.roof(Pc, cx, cy, a, 9, 7, 10, 6, 'gable', T.brick, sh(K.stone, 0.06), sd);
        const wx = (ft[0][0] + ft[1][0]) / 2, wy = (ft[0][1] + ft[1][1]) / 2; dec(Pc, (P, at) => { const [sx, sy] = at(wx, wy, 0); P.p([[sx - 2, sy - 9], [sx + 2, sy - 4], [sx + 2, sy + 3], [sx - 2, sy - 2]], '#0a0c0a'); }); glow(wx, wy, 3, 9, L.wisp || K.win);
        if (snow) dec(Pc, (P, at) => { const [sx, sy] = at(cx, cy, 16); P.e(sx, sy, 6, 1.6, '#eef6fc'); }); }
      else { const t = B.tower(kind === 'rock' ? 'crag' : kind, cx, cy, 7, 26, sd + 30, 0.6); return t; }
      return { Pc, key: cy };
    };

    // ---- the gatehouse. Its front looks due west, at the player's camp: seen from where we stand (south of it, a little
    // above) that front is strongly foreshortened, running from its far north corner FN (up and to the left) down to its near
    // south corner FS, and what lies flat toward us is its long south flank. Every gate is built on that one front plane: the
    // way in (portal) shows its far jamb and the road running in to the right; whatever sticks out of it (a drawbridge, an
    // open door leaf, a hood, a banner) sticks out to the left. Returns the piece, the lines its two sides cut across the wall
    // (the wall runs meet them flush), the middle of its threshold (door) and its northernmost depth (yN, for the units' order)
    B.gate = (GCy, WX, WT) => {
      const t = L.gate, big = L.big ? 1.1 : 1, H = Math.round(40 * big), RY = Math.round(24 * big), stone = t === 'port' || t === 'gothic' || t === 'furnace' || t === 'pit' || t === 'skull', RX = Math.round(RY * (stone ? 0.92 : LEAN)), LN = RX / RY, D = Math.round((stone ? 28 : 30) * big);
      const FS = [WX + (stone ? 4 : 1), GCy + 8], FN = [FS[0] - RX, FS[1] - RY], ft = [FN, FS, [FS[0] + D, FS[1]], [FN[0] + D, FN[1]]];
      const N = Math.hypot(RX, RY / FY), C = N / 2, kx = RX / N, ky = RY / N, gx = (FN[0] + ft[2][0]) / 2, gy = (FN[1] + FS[1]) / 2, hw = RY / 2 / FY, hd = D / 2;
      const Pc = piece(WX - 52, FN[1] - H * 1.9 - 26, WX + 50, FS[1] + 14);
      const fp = (u, z = 0, o = 0) => [FN[0] + kx * u - o, FN[1] + ky * u, z]; // a point of the front: u along it from its north corner (world units, 0..N), height z, o px out to the left
      const poly = (P, at, pts, c) => P.p(pts.map((q) => at(...fp(q[0], q[1], q[2] || 0))), c), line = (P, at, a, b, w, c) => { const p = at(...fp(...a)), q = at(...fp(...b)); P.l(p[0], p[1], q[0], q[1], w, c); };
      const kind = L.wall === 'mega' ? 'block' : L.wall === 'ice' ? 'ice' : L.wall === 'bone' ? 'bone' : L.wall === 'log' || t === 'loggate' ? 'log' : (L.wall === 'rock' || L.wall === 'ruin') && t !== 'port' && t !== 'gothic' ? 'rough' : L.wall === 'obsidian' ? 'obsid' : 'brick';
      const DARK = [12, 8, 6], LIT = 0.12, SHD = -0.12; // the front catches the light from the left, the flank stands in shade
      const front = (f, sd) => (kind === 'brick' ? T.brick(K.stone, f, sd, 13, 5) : kind === 'block' ? T.brick(K.stone, f, sd, 18, 8) : kind === 'log' ? T.log(K.stone, f, sd, 8.6) : T[kind](K.stone, f, sd));
      const out = { Pc, key: FS[1], yN: FN[1], door: fp(C), cutS: () => FS[1], cutN: () => FN[1], H };
      // the shape of an opening: du from its middle, height z
      const arch = (du, z, w, h, s) => { const r = w / 2, a = Math.abs(du); if (a > r || z > h || z < 0) return false; if (s === 'flat') return true; const rise = s === 'point' ? r * 1.3 : r, dz = z - (h - rise); if (dz <= 0) return true;
        return s === 'point' ? a <= r * (1 - Math.pow(dz / rise, 1.6)) : a * a + dz * dz <= r * r; };
      // the way in, seen from the side: its rim, the far jamb (a lit strip on the left), the floor running in to the right
      // and falling into the dark, and whatever fills it (a portcullis, fire, ghost light)
      const portal = (o) => { const w = o.w, h = o.h, p0 = C - w / 2, J = o.jamb == null ? 3 : o.jamb, fl = RGB(o.floor || sh(K.stone, 0.05)), jc = RGB(o.jc || K.stone), tr = RGB(o.trim || K.light), tw = o.tw == null ? 4 : o.tw, z0 = o.z0 || 0;
        return (p, zr) => { const z = zr - z0, du = p - C, wob = o.wob ? (vn(p / 4, z / 4, 31) - 0.5) * o.wob : 0;
          if (!arch(du, z + wob, w, h, o.shape)) { if (!tw || !arch(du, z + wob, w + tw * 2, h + tw * 0.8, o.shape)) return undefined;
            const k = z > h - w / 2 ? Math.atan2(z - (h - w / 2), du) * 3.2 : z / 5, fr = k - Math.floor(k); return sv(tr, fr < 0.2 ? -0.35 : du < 0 ? 0.1 : -0.04); }
          if (o.teeth) { const r = w / 2, topz = h - r + Math.sqrt(Math.max(0, r * r - du * du)), k = ((p / 8.6) % 1 + 1) % 1, tl = (o.tl || 7) * (1 - Math.abs(k - 0.5) * 2) + 1; if (topz - z < tl) return sv(RGB(o.teeth), k < 0.5 ? 0.1 : -0.12); }
          const q = p - p0, zz = z - q * ky, dj = q * kx;
          if (zz < 0) { const dp = z * LN, k = Math.min(1, dp / (o.deep || 13)); if (o.fire) return mixc(o.fire[1], o.fire[2], hsh(p, z, 3) * 0.8); return mixc(sv(fl, (Math.floor(dp) % 4 === 3 ? -0.22 : 0.02) + (hsh(p / 3, z, 4) - 0.5) * 0.1), DARK, k * 0.95); } // the floor
          if (dj < J) { const row = Math.floor(zz / 4); const c = sv(jc, (zz - row * 4 < 0.9 ? -0.3 : 0.06) - (dj / J) * 0.24); return o.fire ? mixc(c, o.fire[0], 0.5) : o.glowc ? mixc(c, o.glowc, 0.4) : c; } // the far jamb
          if (o.bars) { const zb = z - J / LN; if (zb > o.bars) { const c = Math.floor(dj) % 3; if (c === 1 || Math.floor(zb) % 5 === 0) return c === 1 ? [104, 92, 90] : [74, 64, 62]; } else if (zb > o.bars - 3 && Math.floor(dj) % 3 === 1) return [150, 138, 132]; }
          if (o.fire) { const k = zz / h + hsh(p / 2.8, 0, 5) * 0.25; return k < 0.24 ? o.fire[2] : k < 0.52 ? o.fire[1] : k < 0.82 ? o.fire[0] : mixc(o.fire[0], DARK, 0.6); }
          if (o.glowc) return mixc(DARK, o.glowc, Math.max(0, 0.5 - zz / h * 0.6));
          return DARK; }; };
      // a plain house on the gate's ground plan: the front (with its opening) lit, the south flank in shade
      const house = (H2, fn, top, o = {}) => { if (o.cut) prism(Pc, ft, H2 - 8, H2 - 7, null, topTex('paving', sh(K.stone, -0.18), 7)); prism(Pc, ft, o.z0 || 0, H2, (nx, ny, Ln, Hh, i) => { const f = i === 0 ? LIT : SHD, tx = i === 0 ? front(f, 3) : kind === 'log' ? T.log(K.stone, f, 4) : T[kind](K.stone, f, 4), b = RGB(K.stone); return (p, q) => { const z = Hh - q;
        if (i === 0 && fn) { const c = fn(p, z); if (c) return c; } if (o.cut) { const e = o.cut(i, p, z, Ln, Hh); if (e === null) return null; if (e) return e; }
        if (i === 0 ? p > Ln - 2.9 : p < 1) return sv(b, i === 0 ? f + 0.14 : f + 0.02); // the near corner, a clean edge
        if (q < 1) return sv(b, f + 0.16); if (z < 5 && kind !== 'log' && kind !== 'rough') return sv(b, f - 0.12 + (z > 4 ? 0.14 : 0)); return tx(p, q); }; }, o.cut ? null : top === undefined ? topTex(kind === 'log' ? 'plank' : 'paving', sh(K.stone, 0.05), 7) : top); };
      // battlements round a roof, the far edges first; o.e: which edges (0 front, 1 south, 2 east, 3 north); o.x: how far the front's stand out
      const INS = [[3, 0], [-1.6, -2.2], [-3, 0], [1.6, 2.2]];
      const battle = (z, o = {}) => { for (const e of o.e || [3, 2, 0, 1]) { const x = e === 0 ? o.x || 0 : 0, A = ft[e], Bp = ft[(e + 1) % 4], n = e % 2 ? 7 : 7, mh = o.h || 6;
        for (let k = o.k || 0; k < n; k += 2) { const m = (u) => [A[0] - x + (Bp[0] - A[0]) * u, A[1] + (Bp[1] - A[1]) * u], p0 = m(k / n), p1 = m((k + 1) / n), I = INS[e];
          prism(Pc, [p0, p1, [p1[0] + I[0], p1[1] + I[1]], [p0[0] + I[0], p0[1] + I[1]]], z - (e > 1 ? 1 : 0), z + mh, (nx, ny, Ln, Hh, i) => { const f = i === 0 && e === 0 ? LIT + 0.06 : i === 0 && e === 1 ? SHD + 0.06 : lightOf(nx, ny); const c = sv(RGB(K.stone), f), c2 = sv(RGB(K.light), 0.1); return (p, q) => (q < 1 ? c2 : c); }, topTex('flat', snow ? '#f4faff' : sh(K.stone, 0.24), 3)); } } };
      // the far walls of a roofless ruin, bitten down along their tops, seen from inside over the near ones
      const ruinBack = () => { for (const e of [3, 2]) { const A = ft[e], Bp = ft[(e + 1) % 4]; for (let k = 0; k < 6; k++) { const m = (u) => [A[0] + (Bp[0] - A[0]) * u, A[1] + (Bp[1] - A[1]) * u], p0 = m(k / 6), p1 = m((k + 1) / 6), I = INS[e]; prism(Pc, [p0, p1, [p1[0] + I[0], p1[1] + I[1]], [p0[0] + I[0], p0[1] + I[1]]], H - 9, H - 2 + (hsh(k, e, 9) - 0.6) * 9, sideTex('flat', sh(K.stone, -0.08), 3), topTex('flat', sh(K.stone, 0.18), 3)); } } };
      // the fighting gallery: a parapet thrown out over the gate on corbels, to the left, from height z to z2
      const gallery = (z, z2, x = 4, tex) => prism(Pc, [[FN[0] - x, FN[1]], [FS[0] - x, FS[1]], FS, FN], z, z2, (nx, ny, Ln, Hh, i) => { const f = i === 0 ? LIT + 0.06 : SHD + 0.06, b = RGB(tex === 'plank' ? sh(K.stone, 0.14) : K.stone), tp = tex ? T[tex](sh(K.stone, 0.14), f, 6) : null; return (p, q) => { const lo = Hh - q; if (q < 1) return sv(RGB(K.light), f);
        if (i === 0 && lo < 3) return Math.floor(p / 5.7) % 2 ? sv(b, -0.62) : sv(b, f - 0.1); return tp ? tp(p, q) : sv(b, f - 0.02); }; }, topTex('flat', sh(K.stone, 0.1), 3));
      // a gate tower: one stands north of the way in (behind the gatehouse, up the screen), one south of it (in front, down the screen)
      const TN = [FN[0] + 7, FN[1] - 3], TS = [FS[0] + (stone ? 4 : 6), FS[1]], TR = 7;
      const turret = (c, ht, sd, o = {}) => { const [x, y] = c, kd = kind === 'rough' || t === 'skull' ? 'brick' : kind;
        // (no dark lines down its two sides: they were drawn over all that stood before it, and cut through the gatehouse. User, 28 Dec: "Get rid of the lines that cu through castles from the gates". The one in front throws a soft shadow on the wall beside it instead)
        if (o.cast) { const f = () => { const d = Pc.d, X = Math.round(x + TR) - Pc.x0, y1 = Math.round(y) - Pc.y0; for (let yy = Math.max(0, Math.round(y - ht + 4) - Pc.y0); yy < Math.min(Pc.h, y1); yy++) for (let k = 0; k < 4; k++) { const i = (yy * Pc.w + X + k) * 4, m = [0.7, 0.76, 0.84, 0.92][k]; if (X + k < Pc.w && d[i + 3]) { d[i] *= m; d[i + 1] *= m; d[i + 2] *= m; } } }; if (FQ) FQ.push(f, 4 * ht); else f(); }
        prism(Pc, ring(x, y, TR, 12), 0, ht, sideTex(kd, sh(K.stone, 0.06), sd, (p, q, Lf, Hh, f) => (q > Hh - 5 ? sv(RGB(K.stone), f - 0.16) : undefined)), topTex('flat', sh(K.dark, -0.3), sd));
        prism(Pc, ring(x, y, TR + 1.4, 12), ht - 5, ht, sideTex(kd === 'brick' ? 'flat' : kd, sh(K.stone, 0.08), sd), null);
        if (o.cone) coneOn(Pc, x, y, TR + 2.6, ht, o.cone, K.roof, sd); else crenOn(Pc, x, y, TR + 1.4, ht, kd === 'brick' ? 'flat' : kd, sh(K.stone, 0.06), sd);
        westSlit(Pc, x, y, TR, ht * 0.62, 5); if (o.lit) glow(x - TR + 1, y + 1, ht * 0.62 + 2, 9); };
      const cutRound = (c) => (x) => Math.max(FS[1], c[1] + TR * FY * Math.sqrt(Math.max(0, 1 - ((x - c[0]) / TR) ** 2)) * 0.96);
      // the drawbridge, let down to the left on its chains
      const drawbridge = (w, len, col, z = 30) => { const a = fp(C - w / 2), b = fp(C + w / 2), foot = [[a[0] - len, a[1]], [b[0] - len, b[1]], [b[0] + 1, b[1]], [a[0] + 1, a[1]]], bc = RGB(col);
        prism(Pc, foot, 0, 2, (nx, ny, Ln, Hh, i) => () => sv(bc, i === 0 ? -0.1 : -0.42), (p, q) => { const k = Math.floor((p - q * LN * FY + 4000) / 3), r = (p - q * LN * FY + 4000) - k * 3; const e = (q * FY - a[1]) / (b[1] - a[1]); if (e < 0.1 || e > 0.88) return sv(bc, -0.5); return sv(bc, r > 2.1 ? -0.4 : (hsh(k, 2, 9) - 0.5) * 0.22 + 0.08); });
        dec(Pc, (P, at) => { for (const c of [a]) { const [x0, y0] = at(c[0], c[1], z), [x1, y1] = at(c[0] - len + 1, c[1], 2), n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 1.5); for (let k = 0; k <= n; k++) { const u = k / n; P.px(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * 2, k % 2 ? '#8a8288' : '#3a3438'); } } }); };
      // a door leaf thrown open on the far jamb: it stands out to the left, its planks flat to us (h0: its height at the hinge, h1 at its free edge)
      const leaf = (w, lw, h0, h1, col, iron = '#2a2428') => { const j = fp(C - w / 2); dec(Pc, (P, at) => { const [x, y] = at(j[0], j[1], 0), n = Math.round(lw);
        for (let i = 0; i < n; i++) { const hh = Math.round(h0 + (h1 - h0) * Math.sin(Math.min(1, i / (n - 1)) * Math.PI / 2)), xx = Math.round(x) - 1 - i, yy = Math.round(y + i * 0.2); P.r(xx, yy - hh, 1, hh, sh(col, i % 3 === 2 ? -0.3 : i === n - 1 ? 0.2 : (i % 2) * 0.06)); for (const z of [0.22, 0.7]) P.r(xx, yy - Math.round(h0 * z) - 1, 1, 2, iron); }
        P.px(x - n + 2, y - h0 * 0.45, '#c8a040'); }); };
      const skullAt = (u, z, s, eye) => dec(Pc, (P, at) => { const [x, y] = at(...fp(u, z, 1)); skull(P, x, y, s, eye); });
      const torches = (us, z, col) => { for (const u of us) { const q = fp(u, z, 3); dec(Pc, (P, at) => { const [x, y] = at(...q); P.l(x + 3, y + 3, x, y + 1, 1, '#2a1a10'); P.r(x - 1, y - 1, 3, 2, '#4a3a30'); }); fxp('torch', q[0], q[1], z + 1, col); } };

      if (t === 'skull') { // a gatehouse like any other, its front hewn into a great human skull: the road runs in under its teeth (user, 28 Dec: "Ensure that skull gate blends well with the wall and looks like a fortress wall ... The skull looks cool but that doesn't mean the perspective works"; "like using a different styled skull (human) if that works better")
        const HS = Math.round(46 * big), th = HS + 3, S = SKULL(big), dw = 32 * big, dh = 25 * big, way = portal({ w: dw, h: dh, shape: 'flat', tw: 3, trim: sh(K.stone, 0.12), jc: sh(K.stone, -0.1), floor: sh(K.stone, -0.2), glowc: K.win.split(',').map(Number) }), wt = front(LIT, 3), sd = RGB(sh(K.dark, -0.5));
        house(HS, (p, z) => { const c = way(p, z); if (c) return c; const d = S(0, p - C, z); return d < 9 ? mixc(wt(p, HS - z), sd, 0.62 * (1 - Math.max(0, d) / 9)) : null; }); gallery(HS - 8, HS, 4); battle(HS, { x: 4, e: [3, 2, 0] });
        hewn(Pc, K, S, fp(C), [kx, ky / FY], { up: 74 * big, out: 32 * big, hw: 22 * big, dn: 17 * big, H: HS });
        battle(HS, { x: 4, e: [0], k: 6 }); battle(HS, { e: [1] }); prism(Pc, ring(TS[0], TS[1], TR + 2.6, 12), 0, th + 6, () => () => RGB(sh(K.trim, 0.06)), null); prism(Pc, ring(TS[0], TS[1], TR + 1.8, 12), 0, th - 6, sideTex('flat', sh(K.dark, -0.45), 2), null); turret(TS, th, 42, { lit: 1, cast: 1 }); // (dark round its own tower, so it stands off from the pale skull behind)
        out.cutS = cutRound(TS); out.key = FS[1] + TR * FY; out.yN = FN[1] - 6; out.H = HS;
        const at = (f, s2, z) => { const q = fp(C + s2 * big, z * big); return [q[0] - f * big * ky / FY, q[1] + f * big * kx * FY - q[2]]; }, e = at(16, 11, 44); fxs.push({ f: ['eyes', e[0], e[1], e[0] - 1, e[1], 3.5], ox: 0, oy: 0, ph: gy }); glow(...fp(C, 8, 8), 17); { const q = fp(C); out.door = [q[0] - 13 * big, q[1] + 3, 0]; } // (the fires stand clear of its chin)
      }
      else if (stone) {
        const pointed = t === 'gothic', fire = [[255, 96, 20], [255, 170, 60], [255, 226, 130]], dw = 34, dh = t === 'gothic' ? 32 : 29;
        const way = portal({ w: dw, h: dh, shape: pointed ? 'point' : 'round', bars: t === 'port' ? 12 : 0, fire: t === 'furnace' ? fire : null, trim: t === 'furnace' ? sh(K.stone, 0.3) : K.light, floor: t === 'pit' ? '#6a2414' : L.wall === 'ice' ? K.light : sh(K.stone, 0.1), glowc: t === 'pit' ? [200, 50, 14] : pointed ? K.win.split(',').map(Number) : null });
        const th = t === 'gothic' ? H + 10 : H + 7;
        if (t !== 'furnace') turret(TN, th, 41, { cone: t === 'gothic' ? 30 : L.cone && !L.horns ? 17 : 0, lit: 1 });
        house(H, way); gallery(H - 8, H, 4);
        if (t === 'port') drawbridge(dw - 4, 12, L.wood || (L.fort ? '#6a4626' : '#4a3a34'));
        if (t === 'pit') drawbridge(dw - 4, 14, '#4a2a22', 32);
        battle(H, { x: 4 });
        if (t === 'furnace') { // the forge's mouth: a hood over it, a stack behind that carries off its smoke, the coals' light on the ground outside
          for (const c of [[FN[0] + 2, FN[1] - 1], [FS[0] + 5, FS[1]]]) { if (c[1] < GCy) continue; const fo = boxFoot(c[0] + 1, c[1] - 1, 0, 7, 6); prism(Pc, fo, 0, H + 8, sideTex(kind === 'obsid' ? 'obsid' : 'brick', K.stone, 21), topTex('flat', '#120a08', 3)); const fc = boxFoot(c[0] + 1, c[1] - 1, 0, 8.6, 7); prism(Pc, fc, H + 4, H + 9, sideTex('flat', sh(K.stone, 0.12), 22), topTex('flat', '#160c0a', 3)); }
          fxp('smoke', FS[0] + 6, FS[1] - 2, H + 10, 2);
          dec(Pc, (P, at) => { for (const [u, z] of [[8, 34], [22, 36], [36, 34], [6, 14], [45, 12]]) { const [x, y] = at(...fp(u, z)); P.px(x, y, '#8a7a72'); } for (let k = 0; k < 9; k++) { const a = at(FS[0] + 13 + k * 2, FS[1], 6 + (k % 3)); P.px(a[0], a[1], '#6a5a54'); } });
          const s = prj(...fp(C, 7, 2)); fxs.push({ f: ['glow', s[0], s[1], 30, '255,120,30'], ox: 0, oy: 0, ph: gy }, { f: ['flicker', s[0] - 6, s[1] + 4], ox: 0, oy: 0, ph: gy }); }
        else turret(TS, th, 42, { cast: 1, cone: t === 'gothic' ? 30 : L.cone && !L.horns ? 17 : 0, lit: 1 });
        if (t !== 'furnace') { out.cutS = cutRound(TS); out.key = FS[1] + TR * FY; out.yN = FN[1] - 6; }
        if (t === 'gothic') { // a rose window over the arch, turned with the front
          dec(Pc, (P, at) => { for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; line(P, at, [C, H - 13], [C + Math.cos(a) * 8, H - 13 + Math.sin(a) * 4.6], 1, k % 2 ? sh(K.light, 0.1) : '#120608'); } });
          const s = prj(...fp(C, H - 13)); fxs.push({ f: ['rose', s[0], s[1]], ox: 0, oy: 0, ph: gy }); glow(...fp(C, 5), 15); }
        if (t === 'port') { glow(...fp(C + 2, 5), 15); if (L.horns) skullAt(C, dh + 4, 1.3, '#ff4a10'); }
        if (t === 'pit') { const s = prj(...fp(C, 4)); fxs.push({ f: ['glow', s[0], s[1], 28, '255,70,20'], ox: 0, oy: 0, ph: gy }, { f: ['flicker', s[0], s[1]], ox: 0, oy: 0, ph: gy }); }
        if (L.horns) dec(Pc, (P, at) => { for (const c of [TN, TS]) { const [x, y] = at(c[0] - TR, c[1], th + 4); P.p([[x + 1, y + 3], [x - 4, y - 1], [x - 6, y - 7], [x - 5, y - 13], [x - 2, y - 6], [x + 3, y - 1]], '#d8ccb4'); } });
        if (L.torch) torches([5, N - 7], 22);
      }
      else if (t === 'hall') { // the jarl's longhouse, end on to the field: its ridge runs back from the gable over the gate, its doors stand open to the left
        const wh = H * 0.56, rh = H * 0.86;
        house(wh, portal({ w: 31, h: 22, shape: 'flat', trim: '#5a3a24', tw: 4, glowc: [255, 150, 60], jc: '#6a4a30', floor: '#7a5638' }), null);
        B.roof(Pc, gx - 2, gy, 0, hw + 3, hd + 4, wh, rh, 'gable', T.tile, K.roof, 4);
        leaf(31, 9, 21, 21, '#6a4428', '#3a3a40');
        dec(Pc, (P, at) => { const e = 3.4, a0 = at(...fp(-3, wh, 6)), a1 = at(...fp(N + 3, wh, 6)), ap = at(...fp(C, wh + rh, 6)); // barge boards along the gable, crossing at its peak in two carved beasts' heads that look out over the field
          P.l(a0[0], a0[1], ap[0], ap[1], 2, '#8a6a44'); P.l(a1[0], a1[1], ap[0], ap[1], 2, '#a8885a'); void e;
          for (const [x, y, s] of [[ap[0], ap[1], 1]]) { P.p([[x + 1, y + 2], [x - 2 * s, y - 6 * s], [x - 5 * s, y - 9 * s], [x - 10 * s, y - 7 * s], [x - 9 * s, y - 5 * s], [x - 6 * s, y - 5 * s], [x - 3 * s, y + 1]], '#c8b48a'); P.px(x - 5 * s, y - 7 * s, '#1a100a'); P.l(x - 4 * s, y - 9 * s, x - 1 * s, y - 11 * s, 1, '#a08a60'); }
          if (snow) { const R1 = at(...fp(C, wh + rh, 6)), x1 = R1[0] + D + 7; for (let x = R1[0] + 2; x < x1; x++) { const d = 2 + Math.round(vn(x / 3, 1, 9) * 5); P.r(x, R1[1] - 1, 1, d, '#f4faff'); } } });
        for (const u of [4]) dec(Pc, (P, at) => { const [x, y] = at(...fp(u, 28, 1)); P.e(x, y, 1.8, 3.4, u < C ? '#3a5a9a' : '#a83a2a'); P.px(x, y, '#e8e0c8'); }); // shields hung on the front
        torches([2, N - 2], 21); glow(...fp(C, 6), 17); if (L.smoke) fxp('smoke', gx + 8, gy, wh + rh, L.smoke); }
      else if (t === 'loggate') { // a stockade gatehouse: a log front, its doors thrown open to the left, a roofed fighting deck hung out over them, stakes at its foot
        const h1 = Math.round(H * 0.74), wood = L.wall === 'log' ? K.stone : '#5e4630';
        house(h1, portal({ w: 32, h: 24, shape: 'flat', trim: sh(wood, 0.24), jc: wood, floor: '#6a4a2e', glowc: [150, 84, 30] }));
        prism(Pc, [[FN[0] - 5, FN[1]], [FS[0] - 5, FS[1]], [FS[0] + 9, FS[1]], [FN[0] + 9, FN[1]]], h1, h1 + 8, (nx, ny, Ln, Hh, i) => { const f = i === 0 ? LIT : SHD, tx = T.plank(sh(wood, 0.12), f, 5); return (p, q) => (Hh - q < 1.2 ? sv(RGB(K.dark), 0) : i === 0 && q > 2 && q < 5 && Math.floor(p / 2.85) % 4 === 1 ? [16, 10, 8] : tx(p, q)); }, topTex('plank', sh(wood, -0.3), 5));
        dec(Pc, (P, at) => { for (const q of [fp(1, h1 + 8, 4), fp(N - 1, h1 + 8, 4), fp(N - 1, h1 + 8, -8)]) { const [x, y] = at(...q); P.r(x, y - 7, 1, 8, K.dark); } });
        B.roof(Pc, FN[0] + RX / 2 + 2, gy, 0, hw + 3, 10, h1 + 14, 10, 'gable', T.hide, L.ban === 'orc' ? '#6a4228' : '#8a7844', 6);
        leaf(32, 10, 23, 23, sh(wood, 0.1), '#2a2428');
        dec(Pc, (P, at) => { for (const [u, z, l] of [[2, 1, 9], [6, 0, 7], [N - 5, 0, 7], [N - 1, 1, 9]]) { const [x, y] = at(...fp(u, z, 0)); P.p([[x + 2, y + 1], [x - l, y - l * 0.72], [x + 2, y - 2]], sh(wood, 0.16)); P.px(x - l + 1, y - l * 0.72 + 1, sh(wood, 0.4)); } });
        skullAt(C, 26, 1.2); 
        if (!L.braz) torches([4, N - 4], 18); glow(...fp(C, 6), 15); fxp('flag', ft[1][0] + 8, gy, h1 + 24); }
      else if (t === 'cave' || t === 'web') { // a crag thrust out of the wall, a cave mouth gaping to the left under its brow, the rock falling away behind
        const Z = [0.34, 0.74, 0.95, 1, 0.9, 0.78, 0.5, 0.26].map((v, k) => v * (H + 4) + (hsh(k, 3, 5) - 0.5) * 4), n = Z.length - 1, zt = (u) => { const q = Math.max(0, Math.min(n - 0.001, u / N * n)), i = q | 0; return Z[i] + (Z[i + 1] - Z[i]) * (q - i); };
        const back = 30, F = [], Bk = []; for (let k = 0; k <= n; k++) { const u = k / n * N, a = fp(u, Z[k]), u2 = C + (u - C) * 0.5; F.push(a); Bk.push(fp(u2 - 4, Z[k] * (1.12 - k * 0.09) + (hsh(k, 7, 5) - 0.5) * 8, -back)); }
        const ins = [gx, gy, 2]; for (let k = 0; k < n; k++) { const up = (F[k + 1][1] - F[k][1]) / FY, dz = F[k + 1][2] - F[k][2], l = Math.hypot(up, dz), f = (up / l) * 0.13 + (dz / l) * 0.12 - 0.02; // rock strips from the front's edge back to the peak behind
          const m = [(F[k][0] + Bk[k][0]) / 2 + 2, (F[k][1] + Bk[k][1]) / 2, (F[k][2] + Bk[k][2]) / 2 + 3], m2 = [(F[k + 1][0] + Bk[k + 1][0]) / 2 + 2, (F[k + 1][1] + Bk[k + 1][1]) / 2, (F[k + 1][2] + Bk[k + 1][2]) / 2 + 3 * (k + 1 < n ? 1 : 0)];
          facet(Pc, [Bk[k], Bk[k + 1], m2, m], ins, T.rough(K.stone, f - 0.05, 9 + k)); facet(Pc, [m, m2, F[k + 1], F[k]], ins, T.rough(K.stone, f, 5 + k)); }
        { const e = n, a = F[e], b = Bk[e]; face(Pc, [a, b, [b[0], b[1], 0], [a[0], a[1], 0]], a, [1, 0, 0], [0, 0, -1], T.rough(K.stone, SHD, 8), true); }
        const way = portal({ w: 37, h: 30, shape: 'round', wob: 5, jamb: 2, trim: sh(K.stone, -0.34), tw: 3, jc: sh(K.stone, -0.25), floor: sh(K.stone, -0.12), deep: 9, teeth: snow ? '#d8f2ff' : t === 'web' ? null : K.light, tl: snow ? 9 : 6 }), rk = T.rough(K.stone, LIT, 6, 6);
        face(Pc, [fp(0, H + 8), fp(N, H + 8), fp(N, 0), fp(0, 0)], fp(0, H + 8), [kx, ky, 0], [0, 0, -1], (p, q) => { const z = H + 8 - q, zz = zt(p); if (z > zz) return null; const c = way(p, z); if (c) return c; if (zz - z < 2) return snow ? [240, 247, 252] : sv(RGB(K.stone), 0.24); return rk(p, q); });
        dec(Pc, (P, at) => { poly(P, at, [[C - 22, 22, 0], [C - 16, 29, 5], [C, 36, 6], [C + 13, 31, 5], [C + 21, 21, 0], [C + 15, 34, 0], [C, 41, 0], [C - 15, 36, 0]], sh(K.stone, 0.14)); poly(P, at, [[C - 16, 29, 5], [C, 36, 6], [C + 13, 31, 5], [C, 33, 3]], sh(K.stone, -0.4)); // the brow hangs out over the mouth
          if (snow) poly(P, at, [[C - 15, 36, 1], [C, 41, 2], [C + 13, 35, 1], [C, 37, 5]], '#eef6fc');
          for (const [u, r] of [[-3, 3], [3, 2], [N - 2, 3], [N + 2, 2]]) { const [x, y] = at(...fp(u, 1, 2)); P.e(x, y, r, r * 0.7, sh(K.stone, 0.08)); }
          if (snow) { const [x, y] = at(Bk[3][0], Bk[3][1], Bk[3][2]); P.p([[x - 9, y + 6], [x - 1, y - 1], [x + 7, y + 7], [x, y + 4]], '#eef6fc'); }
          if (L.bones) { const [x, y] = at(...fp(N - 6, 0, 9)); skull(P, x - 2, y + 3, 1.1); bone(P, x - 13, y + 2, x - 7, y + 4); const [x2, y2] = at(...fp(6, 0, 7)); bone(P, x2 - 5, y2 + 1, x2, y2 - 1); }
          if (L.eggs) for (const [d, o, r] of [[13, 3, 4.4], [-6, 5, 4], [7, 7, 5], [0, 9, 4.4], [11, 11, 4]]) { const [x, y] = at(...fp(C + d, 0, o)); P.e(x, y + 1, r + 2, 2, '#0e1a20'); P.e(x, y - r * 0.9, r, r * 1.4, '#235c6a'); P.e(x - r * 0.2, y - r * 1.15, r * 0.66, r * 0.9, '#3f8c94'); P.e(x - r * 0.35, y - r * 1.5, r * 0.3, r * 0.36, '#a4dcd0'); P.px(x + 1, y - r * 0.6, '#b8f0dc'); P.px(x + r * 0.5, y - r * 1.2, '#b8f0dc'); P.px(x - r * 0.5, y - r * 0.5, '#b8f0dc'); }
          if (L.hoard) { const [x, y] = at(...fp(C + 5, 0, 1)); P.e(x, y, 7, 2.4, '#c89a20'); P.e(x + 1, y - 1.4, 5, 1.6, '#ffd040'); P.px(x - 3, y - 1, '#fff6c0'); P.px(x + 3, y - 2, '#e84a3a'); }
          if (t === 'web') { const hub = [C + 9, 23], W1 = 'rgba(226,226,236,0.62)', ends2 = [[C - 18, 9], [C - 18, 19], [C - 12, 27], [C - 2, 30], [C + 9, 31], [C + 18, 24], [C + 18, 12]];
            for (const e of ends2) line(P, at, hub, e, 0.7, W1); for (const r of [0.38, 0.74]) for (let k = 0; k < ends2.length - 1; k++) { const m = (e) => [hub[0] + (e[0] - hub[0]) * r, hub[1] + (e[1] - hub[1]) * r]; line(P, at, m(ends2[k]), m(ends2[k + 1]), 0.7, W1); }
            for (const [u, z, o2] of [[8, 34, 6], [30, 40, 7], [44, 26, 5]]) { const [x, y] = at(...fp(u, z, o2)); P.l(x, y - 5, x + o2, y - 9, 0.7, '#e8e4d8'); P.e(x, y, 2.3, 3.6, '#e8e4d8'); P.e(x - 0.8, y - 1, 1, 1.4, '#ffffff'); P.l(x - 1.6, y + 1, x + 1.6, y, 0.6, '#b8b2a4'); } } });
        { const s = prj(...fp(C + 5, 13)); fxs.push({ f: ['eyes', s[0] - 2, s[1], s[0] + 2, s[1] + 2, 1], ox: 0, oy: 0, ph: gy }); if (L.hoard) { const g0 = prj(...fp(C + 5, 2, 1)); fxs.push({ f: ['glint', g0[0], g0[1]], ox: 0, oy: 0, ph: gy }); } }
        out.cutS = (x) => FS[1] - 2 - Math.max(0, x - FS[0]) * 0.18; }
      else if (t === 'tree') { // a great hollow trunk: its roots part round a doorway that looks out to the left, runes glowing round it
        const cx = WX + 9, cy = GCy - 2, r0 = 19;
        for (let z = 0, k = 0; z < H * 1.12; z += 4, k++) { const rr = r0 * (0.98 - z / H * 0.34), ox = Math.sin(k * 0.6) * 1.2; prism(Pc, ring(cx + ox, cy, rr, 12, 0, (j) => 0.88 + hsh(j, k, 4) * 0.24), z, z + 4.2, sideTex('bark', STEM, 4 + k), z + 4 >= H * 1.12 ? topTex('bark', STEM, 4) : null); }
        const zt = (u) => 37 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs((u - C) / (N * 0.52)), 1.9)), 0.8), n = 9, F = [], Bk = [];
        for (let k = 0; k <= n; k++) { const u = k / n * N; F.push(fp(u, zt(u))); Bk.push(fp(C + (u - C) * 0.75, zt(u) * 1.12, -15)); }
        for (let k = 0; k < n; k++) { const up = (F[k + 1][1] - F[k][1]) / FY, dz = F[k + 1][2] - F[k][2], l = Math.hypot(up, dz); facet(Pc, [Bk[k], Bk[k + 1], F[k + 1], F[k]], [cx, cy, 0], T.bark(STEM, (up / l) * 0.12 + (dz / l) * 0.12, 6 + k)); }
        const way = portal({ w: 32, h: 29, shape: 'round', wob: 3, jamb: 2, trim: sh(STEM, 0.34), tw: 4, jc: sh(STEM, -0.2), floor: sh(STEM, -0.05), deep: 9 }), bk = T.bark(STEM, LIT, 8);
        face(Pc, [fp(0, 40), fp(N, 40), fp(N, 0), fp(0, 0)], fp(0, 40), [kx, ky, 0], [0, 0, -1], (p, q) => { const z = 40 - q; if (z > zt(p)) return null; const c = way(p, z); return c || (zt(p) - z < 1.6 ? sv(RGB(STEM), 0.3) : bk(p, q)); });
        dec(Pc, (P, at) => { for (const [u, dx, dy, w] of [[1, -9, 1, 2.6], [5, -7, 3, 2], [N - 5, -9, 1, 2.2], [N, -8, 4, 2.8], [N + 3, 4, 4, 2.4]]) { const [x, y] = at(...fp(u, 2)); P.l(x + 1, y - 2, x + dx * 0.5, y + dy * 0.4, w, STEM); P.l(x + dx * 0.5, y + dy * 0.4, x + dx, y + dy, w * 0.6, sh(STEM, 0.1)); }
          const [tx2, ty] = at(cx - 2, cy, H * 1.12); if (CP) capOn(P, tx2, ty + 3, r0 * 1.55, r0 * 1.05); else { P.e(tx2, ty + 1, r0 * 0.95, 6, sh(K.roof, -0.2)); for (let k = 0; k < 18; k++) P.l(tx2 + (k % 5 - 2) * 2, ty + 7, tx2 + (hsh(k, 1, 4) - 0.5) * r0 * 3, ty + (hsh(k, 2, 4) - 0.5) * 20 + 1, 1.3, STEM); // (every clump of leaves on its own bough)
          for (let k = 0; k < 18; k++) P.e(tx2 + (hsh(k, 1, 4) - 0.5) * r0 * 3, ty + (hsh(k, 2, 4) - 0.5) * 20, 4.5, 2.8, hsh(k, 3, 4) < 0.5 ? K.roof : sh(K.roof, -0.2)); }
          for (const [u, z] of [[6, 30], [N - 9, 31]]) { const [x, y] = at(...fp(u, z, 5)); P.l(x + 5, y - 3, x, y - 2, 1, STEM); P.r(x - 1, y - 1, 3, 4, '#2a2018'); P.r(x, y, 1, 2, '#e8ffb0'); } }); // lanterns hung out on twigs
        for (let k = 0; k < 7; k++) { const a = Math.PI - k / 6 * Math.PI, s = prj(...fp(C + Math.cos(a) * 19.5, 14 + Math.sin(a) * 18 + (k % 6 ? 0 : -6), 1)); fxs.push({ f: ['rune', s[0], s[1]], ox: 0, oy: 0, ph: gy }); }
        { const s = prj(...fp(C + 9, 12)); fxs.push({ f: ['eyes', s[0] - 1, s[1], s[0] + 2, s[1] + 2, 1], ox: 0, oy: 0, ph: gy }); } for (const [u, z] of [[6, 29], [N - 9, 30]]) { const s = prj(...fp(u, z, 5)); fxs.push({ f: ['glow', s[0], s[1], 13, undefined], ox: 0, oy: 0, ph: gy }); }
        out.cutS = (x) => cy + r0 * FY * Math.sqrt(Math.max(0, 1 - ((x - cx) / r0) ** 2)) * 0.86; out.cutN = () => cy - r0 * FY * 0.86; }
      else if (t === 'eye') { // a living mound with its maw agape to the left, a lidded eye above it staring out over the field
        const cx = WX + 10, cy = GCy - 2, r0 = 20;
        for (let z = 0, k = 0; z < H * 0.95; z += 3, k++) { const rr = r0 * Math.sqrt(Math.max(0.05, 1 - (z / (H * 1.02)) ** 2)) * 1.02; prism(Pc, ring(cx, cy, rr, 14), z, z + 3.2, sideTex('flesh', K.stone, 4 + k), z + 3.2 >= H * 0.95 ? topTex('flesh', K.stone, 4) : null); }
        const zt = (u) => 31 * Math.sqrt(Math.max(0, 1 - ((u - C) / (N * 0.5)) ** 2)), n = 9, F = [], Bk = []; for (let k = 0; k <= n; k++) { const u = k / n * N; F.push(fp(u, zt(u), 2)); Bk.push(fp(C + (u - C) * 0.8, zt(u) * 1.1, -14)); }
        for (let k = 0; k < n; k++) { const up = (F[k + 1][1] - F[k][1]) / FY, dz = F[k + 1][2] - F[k][2], l = Math.hypot(up, dz); facet(Pc, [Bk[k], Bk[k + 1], F[k + 1], F[k]], [cx, cy, 0], T.flesh(K.stone, (up / l) * 0.14 + (dz / l) * 0.12, 6 + k)); }
        const way = portal({ w: 33, h: 25, shape: 'round', trim: '#a83a5a', tw: 4, jc: '#6a1a34', floor: '#8a2a48', teeth: '#f0e8e0', tl: 9, glowc: [90, 14, 50] }), fl = T.flesh(K.stone, LIT, 8);
        face(Pc, [fp(0, 32, 2), fp(N, 32, 2), fp(N, 0, 2), fp(0, 0, 2)], fp(0, 32, 2), [kx, ky, 0], [0, 0, -1], (p, q) => { const z = 32 - q; if (z > zt(p)) return null; return way(p, z) || fl(p, q); });
        dec(Pc, (P, at) => { for (let k = 0; k < 4; k++) poly(P, at, [[C - 14 + k * 8, 0, 3], [C - 9 + k * 8, 0, 3], [C - 11 + k * 8, 7, 5]], k % 2 ? '#d8ccc4' : '#f0e8e0'); // lower teeth, leaning out
          { const [x, y] = at(...fp(C + 4, 2, 5)); P.p([[x + 5, y - 3], [x - 7, y + 1], [x - 12, y + 5], [x - 6, y + 5], [x + 6, y + 2]], '#c84a6a'); P.l(x - 8, y + 4, x + 3, y, 0.8, '#8a2a48'); } // the tongue lolls out onto the road
          const [ex, ey] = at(...fp(C + 5, 38, 0)); P.e(ex + 2, ey, 8, 6.6, sh(K.stone, 0.12)); P.e(ex, ey + 0.4, 6, 5, '#f0e8e0'); P.e(ex - 3, ey + 0.6, 2.8, 3.8, '#c8302a'); P.e(ex - 4, ey + 0.6, 1.1, 2.8, '#0a0406'); P.px(ex - 2, ey - 2, '#ffffff'); P.p([[ex - 7, ey - 2], [ex - 2, ey - 8], [ex + 9, ey - 6], [ex + 10, ey + 1], [ex + 5, ey - 3], [ex - 1, ey - 4]], sh(K.stone, 0.02)); // the eye looks left
          for (const [u, z] of [[2, 34], [C - 6, 44]]) { const [x, y] = at(...fp(u, z, -5)); P.l(x + 4, y + 9, x, y + 2, 1.6, K.stone); P.e(x, y, 2.4, 2.4, '#f0e8e0'); P.px(x - 2, y, '#8a1a2a'); P.px(x - 1, y, '#0a0406'); } });
        { const s = prj(...fp(C, 9)); fxs.push({ f: ['glow', s[0], s[1], 13, '200,60,120'], ox: 0, oy: 0, ph: gy }); }
        out.cutS = (x) => cy + r0 * FY * Math.sqrt(Math.max(0, 1 - ((x - cx) / r0) ** 2)) * 0.88; out.cutN = () => cy - r0 * FY * 0.88; }
      else if (t === 'barrow') { // a long burial mound, end on to the field: a dolmen doorway in its end looks out to the left, ghost light inside
        const Hm = 39, zt = (u) => Hm * Math.pow(Math.max(0, 1 - Math.abs((u - C) / (N * 0.56)) ** 2.4), 0.62), n = 11, F = [], M = [], Bk = [];
        const grass = snow ? [226, 236, 245] : RGB(K.roof), turf = (f, k) => (p, q) => sv(grass, f + (vn(p / 3, q / 3, 3 + k) - 0.5) * (snow ? 0.07 : 0.24) - (vn(p / 7, q / 5, 40) > 0.72 ? 0.12 : 0));
        for (let k = 0; k <= n; k++) { const u = -3 + k / n * (N + 6); F.push(fp(u, zt(u))); M.push(fp(C + (u - C) * 0.98, zt(u) * 1.08, -18)); Bk.push(fp(C + (u - C) * 0.55, zt(u) * 0.55, -40)); }
        for (const [A, Bq] of [[Bk, M], [M, F]]) for (let k = 0; k < n; k++) { const up = (A[k + 1][1] - A[k][1]) / FY, dz = A[k + 1][2] - A[k][2], l = Math.hypot(up, dz) || 1, f = snow ? (up / l) * 0.05 + (dz / l) * 0.3 : (up / l) * 0.14 + (dz / l) * 0.16; facet(Pc, [A[k], A[k + 1], Bq[k + 1], Bq[k]], [gx, gy, 0], turf(f, k)); }
        const g0 = [120, 255, 170], way = portal({ w: 32, h: 25, shape: 'flat', tw: 0, jamb: 2, jc: sh(K.stone, -0.2), floor: sh(K.stone, -0.1), glowc: g0.map((v) => v * 0.7), deep: 12 }), tf = turf(snow ? -0.1 : 0.1, 20), rs = T.rough(K.stone, 0.06, 6);
        face(Pc, [fp(-3, 42), fp(N + 3, 42), fp(N + 3, 0), fp(-3, 0)], fp(0, 42), [kx, ky, 0], [0, 0, -1], (p, q) => { const z = 42 - q; if (z > zt(p)) return null; const c = way(p, z); if (c) return c; if (Math.abs(p - C) < 20 && z < 27) return rs(p, q); return tf(p, q); });
        const up = (u, w, h, o2, sd) => { const a = fp(u - w / 2, 0, o2), b = fp(u + w / 2, 0, o2); prism(Pc, [[a[0], a[1]], [b[0], b[1]], [b[0] + 4, b[1]], [a[0] + 4, a[1]]], 0, h, sideTex('rough', K.stone, sd), topTex('rough', K.light, sd)); };
        up(C - 19, 6, 24, 3, 3); up(C + 19, 6, 24, 3, 4); { const a = fp(C - 25, 0, 4), b = fp(C + 25, 0, 4); prism(Pc, [[a[0], a[1]], [b[0], b[1]], [b[0] + 6, b[1]], [a[0] + 6, a[1]]], 24, 29, sideTex('rough', sh(K.light, -0.05), 5), snow ? topTex('flat', '#f4faff', 1) : topTex('rough', sh(K.light, 0.12), 3)); } // two uprights and the great capstone, standing out of the mound
        glow(...fp(C + 2, 7), 18, '120,255,170'); for (const u of [C - 19, C + 19]) for (const z of [7, 14]) fxp('rune', ...fp(u, z, 3));
        out.cutS = (x) => FS[1] + 1 - Math.max(0, x - FS[0]) * 0.16; out.key = FS[1] + 5; out.yN = FN[1] - 4; }
      else if (t === 'bridge') { // the troll's bridge: the road crosses black water on a mossy arch, straight out to the left from the ruined gate tower
        const dw = 26, zb = 8, ruinTop = (i, p, z, Ln, Hh) => { const e = 5 * hsh(Math.floor((i === 0 ? p / 2.4 : p) / 4), i, 7) + (i === 1 ? Math.max(0, p - Ln * 0.55) * 0.7 : 0); if (z > Hh - e) return null; return undefined; };
        ruinBack(); house(H, portal({ w: dw, h: 25, z0: zb, shape: 'round', jc: K.stone, floor: sh(K.stone, 0.12) }), undefined, { cut: ruinTop });
        const a = fp(C - dw / 2 - 2), b = fp(C + dw / 2 + 2), L1 = 13, L2 = 27, br = (z, f) => T.brick(K.stone, f, 5), side = [[b[0], zb], [b[0] - L1, zb + 1], [b[0] - L2, 1]], top = (x0, z0, x1, z1) => facet(Pc, [[a[0] - x0, a[1], z0], [b[0] - x0, b[1], z0], [b[0] - x1, b[1], z1], [a[0] - x1, a[1], z1]], [a[0] - 8, a[1] + 5, -30], T.paving(sh(K.stone, 0.12), 0.05, 3)); void side;
        // the far parapet, the deck, then the near side with its arch over the water, and the near parapet
        const para = (c, sd) => { for (let k = 0; k < 6; k++) { const x = c[0] - 3 - k * 4.4, z = k < 3 ? zb + k * 0.3 : zb + 1 - (k - 2.6) * 1.9; if (k === 4 && sd === 9) continue; prism(Pc, [[x - 3, c[1] - 1.5], [x - 3, c[1] + 0.5], [x + 0.6, c[1] + 0.5], [x + 0.6, c[1] - 1.5]], z - 1, z + 4 + (hsh(k, sd, 2) - 0.5) * 1.5, sideTex('flat', K.stone, sd + k), topTex('flat', sh(K.stone, 0.22), 3)); } };
        para(a, 9); top(0, zb, L1, zb + 1); top(L1, zb + 1, L2, 0.5);
        face(Pc, [[b[0] - L2, b[1], 10], [b[0] + 1, b[1], 10], [b[0] + 1, b[1], 0], [b[0] - L2, b[1], 0]], [b[0] - L2, b[1], 10], [1, 0, 0], [0, 0, -1], (() => { const tx = T.brick(K.stone, SHD + 0.02, 5, 6, 4); return (p, q) => { const z = 10 - q, x = L2 - p, zt = x < L1 ? zb + x / L1 : zb + 1 - (x - L1) / (L2 - L1) * (zb + 0.5); if (z > zt) return null; const du = (x - 10) / 8.2, dz = z / 6.6; if (du * du + dz * dz < 1) return z < 1.4 ? [22, 44, 48] : [8, 10, 10]; const d2 = (x - 10) / 10, e2 = z / 8.4; if (d2 * d2 + e2 * e2 < 1) return sv(RGB(K.light), Math.floor(Math.atan2(z, x - 10) * 4) % 2 ? -0.12 : 0.02); return tx(p, q); }; })());
        para(b, 12);
        dec(Pc, (P, at) => { for (let k = 0; k < 46; k++) { const x = b[0] - hsh(k, 1, 7) * 26, [sx, sy] = at(x, b[1], hsh(k, 2, 7) * (x > b[0] - L1 ? 8 : 4)); P.px(sx, sy, hsh(k, 3, 7) < 0.5 ? '#4a8a30' : '#3a6a26'); }
          for (let k = 0; k < 40; k++) { const [sx, sy] = at(FS[0] + 1 + hsh(k, 4, 7) * (D - 2), FS[1], hsh(k, 5, 7) ** 2 * H * 0.8); P.px(sx, sy, hsh(k, 6, 7) < 0.5 ? '#4a8a30' : '#3a6a26'); }
          const [x, y] = at(b[0] - L2 - 2, b[1] + 3, 0); skull(P, x + 1, y + 2, 1.1); bone(P, x + 6, y + 3, x + 12, y + 2); });
        { const s = prj(b[0] - 10, b[1], 3.6); fxs.push({ f: ['eyes', s[0] - 2, s[1], s[0] + 3, s[1], 1], ox: 0, oy: 0, ph: gy }); } // something lives under it
        out.door = [a[0] / 2 + b[0] / 2 - L2, (a[1] + b[1]) / 2, 0]; out.water = [{ x: b[0] - 11, y: b[1] + 1, rx: 24, ry: 8 }, { x: a[0] - 9, y: a[1] - 2, rx: 18, ry: 7 }]; out.key = FS[1] + 1; out.yN = FN[1]; }
      else { // a drowned temple: two broken columns stand before the arch, their lintel fallen across them, a black pool lapping at the steps
        const dw = 30; ruinBack(); house(H, portal({ w: dw, h: 26, shape: 'round', jc: K.stone, floor: '#1a3a34', glowc: [36, 96, 66], deep: 10 }), undefined, { cut: (i, p, z, Ln, Hh) => { const e = 6 * hsh(Math.floor((i === 0 ? p / 2.4 : p) / 4), i, 3) + (i === 1 ? Math.max(0, p - Ln * 0.6) * 0.9 : 0); return z > Hh - e ? null : undefined; } });
        const st = (o2, z) => { const a = fp(2, 0, o2), b = fp(N - 2, 0, o2); prism(Pc, [[a[0], a[1]], [b[0], b[1]], [b[0] + o2, b[1]], [a[0] + o2, a[1]]], 0, z, sideTex('flat', K.stone, 3), topTex('paving', sh(K.stone, 0.14), 3)); }; st(11, 1.5); st(6, 3);
        const c1 = fp(C - 21, 0, 9), c2 = fp(C + 21, 0, 9), lt = sh(K.stone, 0.24), col = (c, h, sd) => { prism(Pc, ring(c[0], c[1], 3.8, 8), 1, 4, sideTex('flat', sh(K.stone, 0.14), sd), topTex('flat', K.light, 3)); prism(Pc, ring(c[0], c[1], 2.7, 8), 4, h, sideTex('brick', lt, sd), topTex('flat', sh(K.light, 0.1), 3)); };
        col(c1, 34, 3); prism(Pc, ring(c1[0], c1[1], 4.2, 8), 34, 37, sideTex('flat', lt, 3), topTex('flat', K.light, 3));
        prism(Pc, [[c1[0] - 4, c1[1] - 3], [c1[0] - 2, c1[1] + 1], [c1[0] + 11, c1[1] + 1], [c1[0] + 9, c1[1] - 3]], 37, 41, sideTex('brick', sh(K.stone, 0.12), 6), topTex('flat', sh(K.stone, 0.3), 3)); // the stub of its lintel still ties it to the front
        col(c2, 9, 4);
        dec(Pc, (P, at) => { for (const [x, y, w] of [[c2[0] - 11, c2[1] - 5, 7], [c2[0] - 17, c2[1] - 11, 5]]) { const [sx, sy] = at(x, y, 0); P.e(sx + w, sy - 2, 2.6, 2.8, sh(K.stone, -0.1)); P.r(sx, sy - 5, w, 6, lt); P.r(sx, sy - 5, w, 1, sh(K.light, 0.1)); P.r(sx, sy, w, 1, sh(K.stone, -0.3)); P.e(sx, sy - 2, 2.4, 3, sh(K.light, 0.05)); P.e(sx, sy - 2, 1.2, 1.6, sh(K.stone, -0.1)); } // fallen drums
          for (let k = 0; k < 34; k++) { const [sx, sy] = at(FS[0] + 1 + hsh(k, 1, 5) * (D - 2), FS[1], hsh(k, 3, 5) * 34); P.px(sx, sy, hsh(k, 4, 5) < 0.5 ? '#2e5a3a' : '#4a7a4a'); }
          for (let k = 0; k < 5; k++) { const [sx, sy] = at(...fp(C - 13 + k * 6.5, 28 - Math.abs(k - 2) * 2, 1)); P.l(sx, sy, sx + (hsh(k, 2, 3) - 0.5) * 2, sy + 3 + hsh(k, 1, 3) * 5, 0.9, k % 2 ? '#2e5a3a' : '#3e6e42'); } }); // weed hanging in the arch
        glow(...fp(C + 2, 8), 18, '120,255,170'); { const s = prj(...fp(C + 4, 12)); fxs.push({ f: ['eyes', s[0] - 2, s[1], s[0] + 2, s[1] + 2, 1], ox: 0, oy: 0, ph: gy }); }
        out.water = [{ x: fp(C)[0] - 14, y: fp(C)[1] + 3, rx: 24, ry: 11 }]; out.key = FS[1] + 2; }
      return out;
    };
    return B;
  }

  // ================================================================ assembling a castle
  const TH = { round: 64, ruin: 58, square: 62, spire: 58, bone: 66, obsidian: 52, chain: 60, log: 52, junk: 56, tree: 66, mega: 40, crag: 58, eye: 60, icespike: 56, chimney: 70 };
  const WH = { stone: 26, ruin: 24, mega: 24, rock: 24, ice: 26, bone: 22, log: 24, thorn: 20, obsidian: 24 };
  // The stone is built as a run of steps (one per wall run, tower, gatehouse, keep, yard building: each a rasterise + bake),
  // so it can be pre-built a step at a time in idle moments while you are on the map / in a shop of a stage whose boss is
  // ahead (castlePrewarm below), and the boss fight then opens on a finished picture. Whatever is still unbuilt when the
  // fight starts is finished on the spot, from where the prewarm stopped: the same steps, in the same order, same pixels.
  const castleDims = (lookName, W, H) => { const L = lookOf(lookName), DY = H - 272, WX = W - 52, WT = L.fort ? 14 : 12;
    return { L, K: (typeof L.pal === 'object' ? L.pal : PAL[L.pal]) || PAL.hell, snow: !!L.snow, DY, WX, WT, WCX: WX + WT / 2, GC: Math.round((L.fort ? 152 : 148) + DY / 2), wallH: WH[L.wall] || 24, X0: WX - 70, Y0: -150, CWd: W + 8 - (WX - 70), CHt: H + 30 + 150 }; };
  // a builder's shapes and dressing are laid out in one step (its faces queued, not filled), then the faces are filled a
  // few thousand pixels per step (piece(): the queue, fill(): the steps); a piece is baked once all its faces are in
  const queued = (f) => { FQ = []; try { const r = f(); return { r, q: FQ }; } finally { FQ = null; } };
  function* fillQ(q) { let a = 0; for (let i = 0; i < q.length; i += 2) { q[i](); a += q[i + 1]; if (a >= 2400 && i + 2 < q.length) { a = 0; yield; } } }
  function* castleSteps(lookName, W, H) {
    const { L, K, snow, WX, WT, WCX, GC, wallH, X0, Y0, CWd, CHt, DY } = castleDims(lookName, W, H);
    {
      const [cv, g] = G.Art.canvas(CWd, CHt), fxs = [], B = builders(L, K, snow, fxs), pieces = [];
      yield; // (setting up is a step of its own: on a fresh page it also pays for compiling the builders)
      const add = (r, back, fx) => { if (!r) return; const c = bake(r.Pc, { seed: Math.round(r.key) + 3 }); const p = { c, x: r.Pc.x0, y: r.Pc.y0, key: r.key, yN: r.yN, back: !!back, fx: fxs.slice(fx[0], fx[1]) }; pieces.push(p); return p; };
      const make = (f) => { const n0 = fxs.length, q = queued(f); q.fx = [n0, fxs.length]; return q; }; // (fx: the lights this piece brought)
      // the gatehouse straddles the wall line, its front standing out toward the field: the curtain runs into its two sides
      // (or into its south tower), never across its door
      const G0 = make(() => B.gate(GC, WX, WT)), gate = G0.r; yield; yield* fillQ(G0.q); yield;
      // the towers: one up the wall, one down it (a third further up on a tall field), standing on the wall line
      const tr = L.big ? 13 : 12, tys = [Math.round(GC - 64 - DY * 0.2), Math.round(GC + 74 + DY * 0.3)];
      if (tys[0] - 70 > 30) tys.unshift(tys[0] - 84);
      const towers = tys.map((ty, i) => ({ ty, type: L.tw[(i + (tys.length > 2 ? 1 : 0)) % 2] || L.tw[0] }));
      // the wall runs between them, each end cut flush against what it meets
      const arcS = (cy, r) => (x) => cy + r * FY * Math.sqrt(Math.max(0, 1 - ((x - WCX) / r) ** 2)) * 0.98;
      const arcN = (cy, r) => (x) => cy - r * FY * Math.sqrt(Math.max(0, 1 - ((x - WCX) / r) ** 2)) * 0.98;
      const ends = [];
      for (const tw of towers) if (tw.ty < GC) ends.push({ n: arcN(tw.ty, tr), s: arcS(tw.ty, tr), y: tw.ty });
      ends.push({ n: gate.cutN, s: gate.cutS, y: GC });
      for (const tw of towers) if (tw.ty > GC) ends.push({ n: arcN(tw.ty, tr), s: arcS(tw.ty, tr), y: tw.ty });
      let prevCut = null, prevY = -40;
      // (each piece is a step to rasterise and a step to bake: an idle slice is one or the other)
      for (let i = 0; i < ends.length; i++) { const en = ends[i], Q = make(() => B.wall(WX, WT, wallH, prevY, en.y, prevCut, en.n, 10 + i)); yield; yield* fillQ(Q.q); yield; add(Q.r, false, Q.fx); prevCut = en.s; prevY = en.y; yield; }
      { const Q = make(() => B.wall(WX, WT, wallH, prevY, H + 30, prevCut, null, 20)); yield; yield* fillQ(Q.q); yield; add(Q.r, false, Q.fx); yield; }
      const fronts = []; // what stands out from the wall into the field: the towers and the gatehouse
      for (let i = 0; i < towers.length; i++) { const tw = towers[i], Q = make(() => B.tower(tw.type, WCX, tw.ty, tr, Math.round((TH[tw.type] || 60) * (L.big ? 0.84 : 0.76)), 1 + i)); yield; yield* fillQ(Q.q); yield; Q.r.yN = tw.ty - tr * FY; fronts.push(add(Q.r, false, Q.fx)); yield; }
      { const p = add(gate, false, G0.fx); p.gate = true; fronts.push(p); } yield;
      // the yard behind: the keep (behind the gate, a little north) and the small buildings, turned toward the field too
      const kt = L.keep, kx = W - 22, ky = GC - 30;
      if (kt) { const Q = make(() => B.tower(kt, kx, ky, L.big ? 17 : 15, Math.round((TH[kt] || 60) * (L.big ? 1.2 : 1.05)), 11, 1.3)); yield; yield* fillQ(Q.q); yield; add(Q.r, true, Q.fx); yield; }
      const wardT = L.ward || [];
      if (wardT.length) for (let y = 40, k = 0; y < H + 20; y += 58 + ((k * 17) % 14), k++) { if (kt ? Math.abs(y - ky) < 46 : Math.abs(y - GC) < 14) continue; const Q = make(() => B.ward(wardT[k % wardT.length], W - (L.fort ? 16 : 20) + (k % 2) * 6, y, 3 + k)); yield; yield* fillQ(Q.q); yield; add(Q.r, true, Q.fx); yield; }
      // paint back to front by the nearest point of each footprint (the yard buildings stand east of the wall line, so
      // they only ever meet a tower's or the gatehouse's edge, and then the nearer one is in front)
      pieces.sort((a, b) => a.key - b.key).forEach((p) => g.drawImage(p.c, p.x - X0, p.y - Y0)); yield;
      // The whole picture lies behind every body. The towers and the gatehouse, though, stand out into the field: whoever
      // is further up the field than one of them is behind it. So each also comes as a cut-out of its own (just what shows
      // of it in the finished picture), drawn again in the bodies' back-to-front order at its northernmost depth.
      const over = fronts.map((p) => { const [c, q] = G.Art.canvas(p.c.width, p.c.height); q.drawImage(p.c, 0, 0); q.globalCompositeOperation = 'destination-out'; for (let k = pieces.indexOf(p) + 1; k < pieces.length; k++) { const o = pieces[k]; if (o.x < p.x + p.c.width && o.x + o.c.width > p.x && o.y < p.y + p.c.height && o.y + o.c.height > p.y) q.drawImage(o.c, o.x - p.x, o.y - p.y); }
        return { c, x: p.x, y: p.y, yN: p.yN, gate: !!p.gate, fx: p.fx }; });
      const own = new Set(over.flatMap((o) => o.fx));
      // a flag stands behind its own roof (user, 31 Dec: "Ensure enemy red flags that come out of the tower peaks on castle bases go down far enough instead of being cut off at the base, slightly floating. Also ensure they fall behind the roof and don't clip through"):
      // it is drawn first, its pole reaching well down, and its tower over it. One on a building of the yard, which is part of the one great picture, gets a piece of that picture to lie over it: its own roof and whatever is nearer (q.veil)
      for (const p of pieces) if (!fronts.includes(p)) for (const q of p.fx) if (q.f[0] === 'flag') { const vx = Math.round(q.f[1]) - 30, vy = Math.round(q.f[2]) - 40, [c, v] = G.Art.canvas(62, 62); for (let k = pieces.indexOf(p); k < pieces.length; k++) { const o = pieces[k]; if (o.x < vx + 62 && o.x + o.c.width > vx && o.y < vy + 62 && o.y + o.c.height > vy) v.drawImage(o.c, o.x - vx, o.y - vy); } q.veil = { c, x: vx, y: vy }; }
      return { c: cv, fx: fxs.filter((f) => !own.has(f)), over, door: gate.door, water: gate.water };
    }
  }
  // the build in progress per key (a prewarm may have started it); run(): finish it now
  const BUILDS = new Map(), ckey = (lookName, STYLE, W, H) => `csc5:${lookName}:${STYLE}:${W}x${H}`;
  const buildOf = (lookName, W, H, k) => { let b = BUILDS.get(k); if (!b) { b = { it: castleSteps(lookName, W, H), res: null }; BUILDS.set(k, b); } return b; };
  // the last few finished pictures (castle and yard) by key, kept here as well: the shared picture cache empties itself
  // when it fills up, which a few fights between the prewarm and the boss could make it do
  const DONE = new Map(), FAILED = new Set();
  const keep = (k, v) => { DONE.delete(k); DONE.set(k, v); while (DONE.size > 6) DONE.delete(DONE.keys().next().value); return v; };
  const finishBuild = (lookName, W, H, k) => { const d = DONE.get(k); if (d) return d; const b = buildOf(lookName, W, H, k); while (!b.res) { const n = b.it.next(); if (n.done) b.res = n.value; } BUILDS.delete(k); return keep(k, b.res); };
  // the yard picture behind the wall (built with the castle in the prewarm too)
  const ykey = (lookName, STYLE, W, H) => `csy4:${lookName}:${STYLE}:${W}x${H}`;
  const buildYard = (lookName, W, H) => { const { L, K, snow, WX, WT } = castleDims(lookName, W, H);
    { const x0 = WX + WT - 2, [c, g2] = G.Art.canvas(Math.max(8, W - x0), H), P = G.Art.pen(g2), w = c.width, R2 = G.Art.rng(41), base = sh(K.dark, -0.12);
      P.r(0, 0, w, H, base);
      if (L.yard === 'flag') for (let y = 0; y < H; y += 6) for (let x = (y / 6) % 2 ? -4 : 0; x < w; x += 9) P.r(x + 1, y + 1, 7, 4, sh(base, (R2() - 0.5) * 0.16 + 0.08));
      else if (L.yard === 'rock') for (let k = 0; k < w * H / 40; k++) { const x = R2() * w, y = R2() * H; P.e(x, y, 2 + R2() * 3, 1 + R2() * 2, sh(base, (R2() - 0.4) * 0.3)); }
      else for (let k = 0; k < w * H / 14; k++) P.px(R2() * w, R2() * H, sh(base, (R2() - 0.5) * 0.3));
      if (snow) for (let k = 0; k < w * H / 26; k++) P.px(R2() * w, R2() * H, '#e8f2fa');
      if (L.lava) for (let k = 0; k < 6; k++) { let px = 6 + R2() * (w - 8), py = R2() * H; for (let s2 = 0; s2 < 10; s2++) { P.px(px, py, '#c8401a'); px += (R2() - 0.5) * 3; py += 1.5; } }
      const gr = g2.createLinearGradient(0, 0, Math.min(w, 22), 0); gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, w, H);
      return c; } };
  const castleScene = (T0, E, lookName) => {
    const { W, H, STYLE } = E, { memo, smoke, flameC } = SA();
    const { L, K, snow, WX, WT, WCX, GC, wallH, X0, Y0, DY } = castleDims(lookName, W, H);
    const built = memo(ckey(lookName, STYLE, W, H), () => finishBuild(lookName, W, H, ckey(lookName, STYLE, W, H)));
    const dS = prj(...built.door), brz = L.gate === 'skull' && L.braz ? [[dS[0] - 26, dS[1] - 21], [dS[0], dS[1] + 17]] : L.braz ? [[dS[0] - 15, dS[1] - 12], [dS[0] + 1, dS[1] + 18]] : []; // the fires stand either side of the road, up the field and down it
    const POLE = 12; // (how far a flag's pole goes down behind the top of its roof)
    const fxDraw = (ctx, f, ox, oy, time, ph) => {
      const kind = f[0];
      if (kind === 'glow') { const a = 0.26 + Math.sin(time * 3 + ph + f[1]) * 0.06 + (Math.sin(time * 17 + ph) > 0.92 ? -0.08 : 0); E.glow(ctx, ox + f[1], oy + f[2], f[3], a, f[4] || K.win);
        ctx.fillStyle = `rgba(${f[4] || K.win},0.85)`; if (f[3] <= 12) ctx.fillRect((ox + f[1] - 1) | 0, (oy + f[2] - 2) | 0, 2, 3); return; }
      if (kind === 'torch') { E.glow(ctx, ox + f[1], oy + f[2] - 3, 15, 0.3 + Math.sin(time * 7 + f[1]) * 0.04, f[4] || '255,150,60'); flameC(ctx, E, ox + f[1], oy + f[2], 0.55, time, f[2], null); return; }
      if (kind === 'flag') { const dn = POLE + (f[3] || 0), up = f[4] || 0; if (L.big && G.Story) { G.CampFlag(ctx, 0, (ox + f[1]) | 0, ((oy + f[2]) | 0) + dn, 13 + dn + up, T0, time, true, 4); return; } /* (the emperor's: what is left of flags like ours, js/story.js) */ if (!L.ban) return; G.CampFlag(ctx, 1, (ox + f[1]) | 0, ((oy + f[2]) | 0) + dn, 20 + dn + up, T0, time); return; } // (the very flag of the rival camps and of the title, not a small one with a spark on it: user, 28 Dec)
      if (kind === 'smoke') { smoke(ctx, ox + f[1], oy + f[2], time, f[3] === 2 ? 8 : 5, L.braz === 'g' ? '#1e241e' : f[3] === 2 ? '#2a2424' : '#3a3434', f[3] === 2 ? 0.42 : 0.3, f[3] === 2 ? 70 : 46, ph); return; }
      if (kind === 'eyes') { const a = 0.55 + Math.sin(time * 2.2 + ph) * 0.25, col = L.wisp || K.win; E.glow(ctx, ox + f[1], oy + f[2], f[5] || 6, a * 0.6, col); E.glow(ctx, ox + f[3], oy + f[4], f[5] || 6, a * 0.6, col);
        ctx.fillStyle = `rgba(${col},${a})`; const s = f[5] && f[5] > 3 ? 2 : 1; ctx.fillRect((ox + f[1] - s / 2) | 0, (oy + f[2]) | 0, s, s); ctx.fillRect((ox + f[3] - s / 2) | 0, (oy + f[4]) | 0, s, s); return; }
      if (kind === 'rune') { const a = 0.35 + Math.sin(time * 1.6 + f[1] * 0.7 + f[2]) * 0.3; ctx.fillStyle = `rgba(${L.wisp || K.win},${Math.max(0, a)})`; ctx.fillRect((ox + f[1]) | 0, (oy + f[2] - 2) | 0, 1, 4); ctx.fillRect((ox + f[1] - 1) | 0, (oy + f[2] - 1) | 0, 3, 1); return; }
      if (kind === 'iris') { const lx = Math.sin(time * 0.7 + ph) * 1.5; ctx.fillStyle = '#0a0406'; ctx.fillRect((ox + f[1] + lx - 1) | 0, (oy + f[2] - 2) | 0, 2, 4); return; }
      if (kind === 'ember') { for (let k = 0; k < 4; k++) { const q = (time * 0.6 + k / 4) % 1; ctx.fillStyle = q < 0.5 ? '#ffb040' : '#ff5a14'; ctx.globalAlpha = 1 - q; ctx.fillRect((ox + f[1] + Math.sin(k * 3 + time) * 3) | 0, (oy + f[2] - q * 20) | 0, 1, 1); } ctx.globalAlpha = 1; return; }
      if (kind === 'flicker') { const a = 0.18 + Math.sin(time * 11 + ph) * 0.06; E.glow(ctx, ox + f[1], oy + f[2], 22, a, '255,170,60'); return; }
      if (kind === 'rose') { E.glow(ctx, ox + f[1], oy + f[2], 9, 0.35 + Math.sin(time * 1.3) * 0.08, L.pal === 'gothic' ? '255,40,60' : K.win); return; }
      if (kind === 'glint') { if (((time * 2.5) % 2) < 0.2) { ctx.fillStyle = '#ffffff'; ctx.fillRect((ox + f[1]) | 0, (oy + f[2]) | 0, 1, 1); } return; }
      if (kind === 'bats') { for (let k = 0; k < 4; k++) { const a = time * (0.9 + k * 0.17) + k * 1.7, x = ox + f[1] + Math.cos(a) * (10 + k * 3), y = oy + f[2] + Math.sin(a * 1.3) * 5 - k * 2, fl = Math.sin(time * 18 + k) > 0;
          ctx.fillStyle = '#0e0a10'; ctx.fillRect((x - 1) | 0, y | 0, 3, 1); ctx.fillRect((x - (fl ? 2 : 1)) | 0, (y - (fl ? 1 : -1)) | 0, 1, 1); ctx.fillRect((x + (fl ? 2 : 1)) | 0, (y - (fl ? 1 : -1)) | 0, 1, 1); } }
    };
    const brazier = (ctx, bx, by, time) => { ctx.fillStyle = '#2a2228'; ctx.fillRect(bx - 4, by - 10, 8, 3); ctx.fillRect(bx - 1, by - 7, 2, 7); ctx.fillRect(bx - 3, by - 1, 6, 1);
      const green = L.braz === 'g'; E.glow(ctx, bx, by - 12, 22, 0.32, green ? '80,240,150' : '255,150,60'); flameC(ctx, E, bx, by - 10, 0.85, time, by, green ? ['#3ac478', '#8affc0', '#e0fff0'] : null); };
    const isFlag = (q) => q.f[0] === 'flag', draw = (ctx, time) => { ctx.drawImage(built.c, X0, Y0); for (const q of built.fx) { fxDraw(ctx, q.f, q.ox, q.oy, time, q.ph); if (q.veil) ctx.drawImage(q.veil.c, q.veil.x, q.veil.y); } };
    const drawOver = (o) => (ctx, time) => { for (const q of o.fx) if (isFlag(q)) fxDraw(ctx, q.f, q.ox, q.oy, time, q.ph); ctx.drawImage(o.c, o.x, o.y); for (const q of o.fx) if (!isFlag(q)) fxDraw(ctx, q.f, q.ox, q.oy, time, q.ph); if (o.gate) for (const [bx, by] of brz) brazier(ctx, Math.round(bx), Math.round(by), time); };
    // the yard behind the wall (paving, rough rock or trodden earth, in the castle's colours), the wall's shadow on the
    // field, the road out of the gate, running left over the field, and per look: water, lava, the Chain Queen's fire pit, wisps
    const yk = ykey(lookName, STYLE, W, H), yard = memo(yk, () => DONE.get(yk) || keep(yk, buildYard(lookName, W, H)));
    const TW = 118, track = memo(`csp4:${lookName}:${STYLE}:${W}x${H}`, () => { const TK = 44, [c, g2] = G.Art.canvas(TW + 12, TK), im = g2.createImageData(TW + 12, TK), d = im.data, dirt = RGB(E.dirt || '#6a4a2e'), base = snow ? mixc(dirt, [120, 136, 156], 0.55) : dirt;
      for (let y = 0; y < TK; y++) { const x1 = TW + (y - 20) * LEAN; for (let x = 0; x < x1; x++) { const t = (x1 - x) / TW, mid = 20 + t * 7 + Math.sin(t * 4.2) * 3, hh = 9.5 - t * 5 + (vn(x / 5, y > mid ? 1 : 7, 3) - 0.5) * 4, e = Math.abs(y - mid) / Math.max(1, hh); if (e > 1 || (e > 0.72 && hsh(x, y, 4) < (e - 0.72) * 3)) continue;
        const a = 0.8 * Math.pow(Math.max(0, 1 - t), 0.7), v = hsh(x >> 1, y, 5), rut = Math.abs(e - 0.42) < 0.14 ? -0.2 : 0, c0 = sv(base, rut + (v > 0.93 ? 0.24 : v < 0.1 ? -0.16 : (hsh(x, y, 6) - 0.5) * 0.08)), i = (y * (TW + 12) + x) * 4; d[i] = c0[0]; d[i + 1] = c0[1]; d[i + 2] = c0[2]; d[i + 3] = a * 255; } }
      g2.putImageData(im, 0, 0); return c; });
    const back = (ctx, time) => {
      ctx.drawImage(yard, WX + WT - 2, 0);
      { const gr = ctx.createLinearGradient(WX - 12, 0, WX + 2, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.24)'); ctx.fillStyle = gr; ctx.fillRect(WX - 12, 0, 14, H); } // the wall's foot in its own shade
      ctx.drawImage(track, Math.round(dS[0]) - TW, Math.round(dS[1]) - 20);
      for (const w2 of built.water || []) { ctx.fillStyle = '#0e1a1c'; ctx.beginPath(); ctx.ellipse(w2.x, w2.y, w2.rx, w2.ry, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#16302e'; ctx.beginPath(); ctx.ellipse(w2.x - 2, w2.y - 1, w2.rx - 5, w2.ry - 2, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#2e5a5e'; const n = Math.round(w2.rx / 4); for (let k = 0; k < n; k++) { const x = w2.x - w2.rx + 6 + ((k * 13) % (w2.rx * 2 - 14)) + Math.sin(time * 1.2 + k) * 1.5, yy = w2.y + (((k * 7) % 5) / 4 - 0.5) * w2.ry * 1.1; ctx.fillRect(x | 0, yy | 0, 4, 1); } }
      if (L.lava) { ctx.globalAlpha = 0.14 + Math.sin(time * 2) * 0.05; ctx.fillStyle = '#ff5a1a'; ctx.fillRect(WX + WT, 0, 2, H); ctx.globalAlpha = 1; }
      if (L.pit) { const px = dS[0] - 12, py = dS[1] + 2, a = 0.5 + Math.sin(time * 5) * 0.1; // the fire pit before the Chain Queen's gate, under its drawbridge
        ctx.fillStyle = '#120404'; ctx.beginPath(); ctx.ellipse(px, py, 22, 13, 0, 0, 7); ctx.fill(); ctx.fillStyle = `rgba(255,${(90 + Math.sin(time * 9) * 30) | 0},20,${a})`; ctx.beginPath(); ctx.ellipse(px, py + 1, 18, 10.4, 0, 0, 7); ctx.fill();
        E.glow(ctx, px, py - 2, 38, 0.3, '255,80,20'); for (let k = 0; k < 7; k++) { const q = (time * 0.8 + k / 7) % 1; ctx.fillStyle = q < 0.4 ? '#ffe080' : '#ff6a14'; ctx.globalAlpha = 1 - q; ctx.fillRect((px - 18 + k * 5 + Math.sin(time * 3 + k) * 2) | 0, (py + 6 - q * 26) | 0, 1, 2); } ctx.globalAlpha = 1; }
      if (L.wisp) for (let k = 0; k < 5; k++) { const ph = time * 0.4 + k * 1.3, x = WX - 30 + Math.sin(ph * 0.7 + k) * 14, y = 60 + ((k * 53 + time * 6) % (H - 100)); ctx.globalAlpha = 0.25 + Math.sin(ph * 3) * 0.15; ctx.fillStyle = `rgb(${L.wisp})`; ctx.fillRect(x | 0, y | 0, 2, 2); ctx.globalAlpha = 0.12; ctx.fillRect((x - 1) | 0, (y - 1) | 0, 4, 4); }
      ctx.globalAlpha = 1;
    };
    // before the emperor's castle stand the standards of those who came to slay the last one: battered flags like ours, one pole snapped, and what they left (user, 27 Dec: js/story.js)
    const ours = L.big && G.Story ? [[-21, -62, 38, -0.09, 0], [-17, 58, 34, 0.12, 1], [-19, 96, 0, 0, 0]].filter(([, y]) => GC + y < H - 8).map(([dx, dy, h, lean, k]) => { const x = Math.round(WX - L.out * 0.2 + dx), y = Math.round(GC + dy), im = G.Story.relic(k); return { y: y - 4, draw: (ctx, time) => {
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(x - 5, y, 15, 3.4, 0, 0, 7); ctx.fill(); if (h) { ctx.save(); ctx.translate(x, y); ctx.transform(1, 0, -lean, 1, 0, 0); G.CampFlag(ctx, 0, 0, 0, h, T0, time, false, 4); ctx.restore(); } else { ctx.fillStyle = '#120a10'; ctx.fillRect(x - 1, y - 14, 4, 14); ctx.fillStyle = '#7a6250'; ctx.fillRect(x, y - 14, 1, 14); ctx.fillStyle = '#4a3a3a'; ctx.fillRect(x + 1, y - 12, 1, 12); } ctx.drawImage(im, x - 19, y - 14); } }; }) : [];
    return { pieces: [{ y: GC - 100000, draw }].concat(built.over.map((o) => ({ y: o.yN, env: [o.x, o.x + o.c.width, o.y], draw: drawOver(o) })), ours), back, WX, GC, L, H };
  };
  // the boss's castle (js/scenery.js calls it, and moves every piece behind the bodies: the towers and the gatehouse ask for their own depth back)
  G.SceneryCastle = (T0, E, lookName) => { const { pieces, back, WX, GC, L, H } = castleScene(T0, E, lookName);
    return { pieces: pieces.map((p) => ({ y: p.y + 100000, env: p.env, draw: p.draw })), back, wallX: WX, baseAt: (T) => T.frontOf(WX, WX - L.out, GC - 26, GC + 8),
      solids: [{ x0: WX, x1: WX + 24, h: 400, side: -1, y0: -99, y1: H + 99, gap: [GC - 12, GC + 12] }], clear: { x0: WX - 44, y0: 0, y1: H, trees: WX - 34 } }; };
  // the fortress of an elite battle (js/terrain.js): the wall's line, where bodies stop and what they fall against stay as js/terrain.js sets them
  G.FortScenery = (T0, E) => { const { pieces, back } = castleScene(T0, E, 'fort:' + E.STYLE), at = T0.baseAt; return { pieces, back, baseAt: () => at }; };
  // ---------------------------------------------------------------- prewarm
  // While a run is out of battle (map, shop, events), the current stage's fortress and its boss's castle are built a step at a
  // time in idle moments, so those fights open with their castle ready instead of stalling to build it. Small steps (each piece
  // is rasterised in one and baked in the next), taken only while the browser reports enough idle time; nothing runs
  // during a fight. Same steps, same order: same pixels.
  const STYLES = ['lush', 'snow', 'ash', 'cobble', 'ice', 'magma', 'hell', 'styx', 'throne'];
  const rIC = (typeof requestIdleCallback === 'function') ? (f) => requestIdleCallback(f, { timeout: 700 }) : (f) => setTimeout(() => f({ timeRemaining: () => 12, didTimeout: false }), 40);
  const upcoming = (all) => { const RN = G.Run, s = RN && RN.s; if (!s || !s.started || s.inBattle || (G.scene && G.scene.dbg) || !G.sceneFor) return null;
    const st = s.stage | 0, sc = G.sceneFor('boss', null, st), style = STYLES[G.landOf(st)] || 'lush', open = style === 'throne' ? 'brimstone' : style; // (open: the land its fortress stands in: js/terrain.js)
    const W = Math.max(640, Math.round(Math.max(640, Math.ceil(G.W)) / 4) * 4), H = Math.max(272, Math.round(Math.max(272, G.FIELD_H || 272) / 4) * 4);
    const job = (look, style) => ({ look, W, H, k: ckey(look, style, W, H), yk: ykey(look, style, W, H) }), boss = sc && sc.kind === 'castle' && LOOKS[sc.look] ? job(sc.look, style) : null;
    return all ? [job('fort:' + open, open)].concat(boss || []) : boss; }; // (the stage's fortress first: it is met before the boss)
  let warming = false;
  const warmStep = (dl) => { warming = false; let u = null; const has = (k) => DONE.has(k) || FAILED.has(k); try { u = (upcoming(true) || []).find((q) => !(has(q.k) && has(q.yk))) || null; } catch (e) { u = null; }
    if (!u) { setTimeout(kick, 1500); return; }
    if (dl && !dl.didTimeout && dl.timeRemaining() < 8) { warming = true; rIC(warmStep); return; } // (not idle enough: wait for a quieter moment)
    if (has(u.k)) { try { keep(u.yk, buildYard(u.look, u.W, u.H)); } catch (e) { FAILED.add(u.yk); console.warn('castle prewarm', e); } setTimeout(kick, 1500); return; } // (then the yard behind it, in a slice of its own)
    try { const b = buildOf(u.look, u.W, u.H, u.k), t0 = performance.now(), forced = !dl || dl.didTimeout; // (steps while the slice lasts, ~10 ms at most so a tap is never kept waiting; a forced slice, after a busy spell with no idle time, takes ~3 ms)
      do { const n = b.it.next(); if (n.done) { b.res = n.value; BUILDS.delete(u.k); keep(u.k, b.res); break; } } while (forced ? performance.now() - t0 < 3 : dl.timeRemaining() >= 8 && performance.now() - t0 < 10); }
    catch (e) { BUILDS.delete(u.k); FAILED.add(u.k); console.warn('castle prewarm', e); } // (on any trouble, leave it to the fight)
    warming = true; rIC(warmStep); };
  const kick = () => { if (!warming) { warming = true; rIC(warmStep); } };
  G.castlePrewarm = { kick, ready: (k) => DONE.has(k), upcoming, steps: castleSteps, done: DONE, forts: Object.keys(FORTS).map((k) => 'fort:' + k) }; // (tests)
  setTimeout(kick, 2500);
  G.CASTLE_LOOKS = Object.keys(LOOKS); // (tests)
})();
