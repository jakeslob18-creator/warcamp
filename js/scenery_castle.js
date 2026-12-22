// ===== WARCAMP — boss castles: one for every boss wave, and one for each final boss (js/scenery.js calls G.SceneryCastle) =====
// Seen exactly like our camp and the enemy's camps: the same top-down three-quarter view (straight up is height, up the
// screen is depth), the curtain wall running down the field's right edge on the enemy palisade's line, a column of
// merlons receding along its top like the palisade's stakes. Towers stand ON the wall, and the wall runs are cut flush
// against them. The gatehouse is turned to face the field (its door looks west-south-west, toward the middle of the
// screen), the wall runs joining its sides, a worn track leading out of the door. Behind the wall, in the yard, the keep
// and the small buildings, turned the same way, cropped by the screen edge like our tents.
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
  };
  const BAN = { red: ['#a01010', '#5a0606', '#1a0a0a'], gob: ['#a8281e', '#6a140e', '#d8d040'], frost: ['#3a5a9a', '#24386a', '#e8e8f0'], forge: ['#3a3434', '#1a1818', '#ff8a2a'],
    orc: ['#9a1a12', '#5a0c08', '#1a1210'], death: ['#1e3a3a', '#0e2020', '#8affd0'], night: ['#7a0a14', '#40050a', '#e8d0a0'], bone: ['#2a3a1e', '#141e0e', '#8aff8a'], chain: ['#5a0a06', '#2a0402', '#ff4a10'] };
  // wall: the curtain's build; tw: its two end towers; gate: the gatehouse; keep: the great building behind the gate;
  // ward: the small buildings in the yard; the rest is dressing
  const LOOKS = {
    goblinfort: { pal: 'wood', wall: 'log', tw: ['junk', 'log'], gate: 'loggate', ban: 'gob', smoke: 1, keep: 'junk', ward: ['hut', 'hut'], yard: 'earth' },
    trollbridge: { pal: 'moss', wall: 'ruin', tw: ['ruin', 'ruin'], gate: 'bridge', bones: 1, moss: 1, keep: 'ruin', ward: ['rock'], yard: 'rock' },
    grove: { pal: 'grove', wall: 'thorn', tw: ['tree', 'tree'], gate: 'tree', wisp: '200,255,150', keep: 'tree', ward: ['tree'], yard: 'earth' },
    icecrag: { pal: 'frost', wall: 'rock', tw: ['crag', 'icespike'], gate: 'cave', snow: 1, bones: 1, keep: 'crag', ward: ['icespike', 'rock'], yard: 'rock' },
    frosthall: { pal: 'frost', wall: 'mega', tw: ['round', 'square'], gate: 'hall', snow: 1, ban: 'frost', smoke: 1, keep: 'square', ward: ['house'], yard: 'flag', cone: 1 },
    barrow: { pal: 'barrow', wall: 'mega', tw: ['mega', 'mega'], gate: 'barrow', wisp: '120,255,170', snow: 1, keep: 'mega', ward: ['tomb'], yard: 'earth' },
    roost: { pal: 'volc', wall: 'rock', tw: ['crag', 'crag'], gate: 'cave', nest: 1, smoke: 1, bones: 1, hoard: 1, keep: 'crag', ward: ['rock'], yard: 'rock' },
    forge: { pal: 'forge', wall: 'stone', tw: ['chimney', 'square'], gate: 'furnace', lava: 1, smoke: 2, ban: 'forge', keep: 'chimney', ward: ['house', 'chimney'], yard: 'flag' },
    orcfort: { pal: 'orc', wall: 'log', tw: ['log', 'bone'], gate: 'loggate', ban: 'orc', smoke: 1, skulls: 1, braz: 1, keep: 'log', ward: ['tent'], yard: 'earth' },
    eyetower: { pal: 'eye', wall: 'rock', tw: ['crag', 'crag'], gate: 'eye', wisp: '220,120,255', keep: 'eye', ward: ['rock'], yard: 'rock' },
    goblinhall: { pal: 'cave', wall: 'rock', tw: ['junk', 'junk'], gate: 'loggate', ban: 'gob', smoke: 1, keep: 'junk', ward: ['hut'], yard: 'rock' },
    webcrag: { pal: 'web', wall: 'rock', tw: ['crag', 'crag'], gate: 'web', webs: 1, bones: 1, keep: 'crag', ward: ['rock'], yard: 'rock' },
    icespire: { pal: 'ice', wall: 'ice', tw: ['icespike', 'icespike'], gate: 'port', wisp: '160,240,255', snow: 1, keep: 'icespike', ward: ['icespike'], yard: 'flag' },
    deathkeep: { pal: 'death', wall: 'stone', tw: ['round', 'round'], gate: 'gothic', wisp: '120,255,210', snow: 1, ban: 'death', keep: 'spire', ward: ['tomb'], yard: 'flag', cone: 1 },
    kennel: { pal: 'hell', wall: 'stone', tw: ['square', 'square'], gate: 'port', ban: 'red', spikes: 1, braz: 1, chains: 1, keep: 'bone', ward: ['house'], yard: 'flag' },
    hellgate: { pal: 'hell', wall: 'stone', tw: ['square', 'square'], gate: 'port', ban: 'red', spikes: 1, braz: 1, lava: 1, horns: 1, keep: 'spire', ward: ['house'], yard: 'flag' },
    necropolis: { pal: 'bone', wall: 'bone', tw: ['bone', 'bone'], gate: 'skull', wisp: '120,255,140', ban: 'bone', keep: 'spire', ward: ['tomb'], yard: 'earth' },
    gothic: { pal: 'gothic', wall: 'stone', tw: ['spire', 'spire'], gate: 'gothic', bats: 1, ban: 'night', keep: 'spire', ward: ['house'], yard: 'flag' },
    sunken: { pal: 'sunken', wall: 'ruin', tw: ['ruin', 'crag'], gate: 'drowned', wisp: '120,255,170', reeds: 1, moss: 1, keep: 'ruin', ward: ['rock'], yard: 'rock' },
    bonekeep: { pal: 'bone', wall: 'bone', tw: ['bone', 'bone'], gate: 'skull', wisp: '120,255,140', braz: 'g', ban: 'bone', big: 1, keep: 'spire', ward: ['tomb'], yard: 'earth' },
    obsidian: { pal: 'obsid', wall: 'obsidian', tw: ['obsidian', 'obsidian'], gate: 'furnace', lava: 1, smoke: 2, big: 1, keep: 'chimney', ward: ['obsidian'], yard: 'rock' },
    chainpit: { pal: 'chain', wall: 'stone', tw: ['chain', 'chain'], gate: 'pit', pit: 1, braz: 1, spikes: 1, big: 1, ban: 'chain', keep: 'square', ward: ['chain'], yard: 'flag' },
  };

  // ================================================================ the projection and the rasteriser
  // Ground coordinates are screen coordinates on the ground (x right, y down = toward us); z is height and goes straight
  // up the screen. Depth is foreshortened: one world unit north-south is FY screen pixels. Every vertical stays vertical.
  const FY = 0.5;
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
  const boxFoot = (cx, cy, a, hw, hd) => { // a box turned so its front looks west, rotated a radians toward the south
    const nx = -Math.cos(a), ny = Math.sin(a), ex = ny, ey = -nx, P = (u, v) => [cx + nx * v + ex * u, cy + (ny * v + ey * u) * FY];
    return [P(-hw, hd), P(hw, hd), P(hw, -hd), P(-hw, -hd)]; }; // front-left (north end of the front), front-right, back-right, back-left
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

    // ---- a tower standing on the wall line (or alone in the yard). cx, cy: the foot's centre; r: radius (world);
    // ht: body height. Its windows look toward the field. Returns the piece, plus its front arc for the wall cuts.
    B.tower = (type, cx, cy, r, ht, sd, scale = 1) => {
      const Pc = piece(cx - r * 2.2 - 14, cy - ht * 1.9 - 50, cx + r * 2.2 + 14, cy + r * FY + 8);
      const side = (kind, base, ex) => sideTex(kind, base, sd, ex), sideOf = (x) => x;
      const win = (z, col) => (p, q, Lf, Hh, f) => undefined;
      const lightsFace = [];
      const crenTop = (z, rr, kind, base) => { // a rim and a ring of merlons; the floor inside shows dark
        const rim = ring(cx, cy, rr, 12); prism(Pc, rim, z, z + 3, side(kind, base), topTex('flat', sh(K.dark, -0.3), sd));
        for (let k = 0; k < 12; k += 2) { const a = rim[k], b = rim[(k + 1) % 12], m = [[a[0], a[1]], [b[0], b[1]], [b[0] + (cx - b[0]) * 0.25, b[1] + (cy - b[1]) * 0.25], [a[0] + (cx - a[0]) * 0.25, a[1] + (cy - a[1]) * 0.25]];
          prism(Pc, m, z + 3, z + 8, side(kind, base), topTex('flat', sh(base, 0.18), sd)); }
        if (snow) dec(Pc, (P, at) => { for (let k = 0; k < 12; k++) { const a = rim[k]; const [sx, sy] = at(a[0], a[1], z + 8); P.px(sx, sy, '#eef6fc'); P.px(sx + 1, sy, '#eef6fc'); } });
      };
      const cone = (z, rr, rh, base) => { const rim = ring(cx, cy, rr, 12), ap = [cx, cy, z + rh];
        for (let k = 0; k < 12; k++) { const a = [rim[k][0], rim[k][1], z], b = [rim[(k + 1) % 12][0], rim[(k + 1) % 12][1], z]; facet(Pc, [ap, b, a], [cx, cy, z + rh * 0.3], T.tile(base, facetLight([a, b], cx, cy, 0.04), sd + k)); }
        if (snow) dec(Pc, (P, at) => { const [tx, ty] = at(cx, cy, z + rh); P.l(tx, ty + 2, tx - rr * 0.5, ty + rh * 0.45, 2, '#f4faff'); });
        fxp('flag', cx, cy, z + rh); };
      const body = (kind, base, n = 12) => { const ft = ring(cx, cy, r, n); prism(Pc, ft, 0, ht, side(kind, base, (p, q, Lf, Hh, f) => (q > Hh - 4 ? sv(RGB(base), f - 0.16) : undefined)), topTex('flat', sh(K.dark, -0.3), sd)); return ft; };
      const windows = (zs, w = 3, h = 5) => { for (const z of zs) { const wx = cx - r * 0.87, wy = cy + r * 0.5 * FY; dec(Pc, (P, at) => { const [sx, sy] = at(wx, wy, z); P.r(sx - 1, sy - h, w, h, '#140a08'); P.px(sx, sy - h - 1, '#140a08'); }); glow(wx, wy, z + h / 2, 9); } };
      const t = type;
      if (t === 'round' || t === 'ruin' || t === 'square' || t === 'spire' || t === 'chimney') {
        const kind = L.wall === 'mega' ? 'block' : L.wall === 'ice' ? 'ice' : 'brick', base = S0;
        if (t === 'square') { const ft = boxFoot(cx, cy, 0.52, r * 0.85, r * 0.85); prism(Pc, ft, 0, ht, side(kind, base), topTex('flat', sh(K.dark, -0.3), sd));
          // crenels: a merlon at each corner and between, along the visible edges
          for (let e = 0; e < 4; e++) { const a = ft[e], b = ft[(e + 1) % 4]; for (let k = 0; k < 4; k++) { if (k % 2) continue; const u0 = k / 4, u1 = (k + 1) / 4, m = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
            const p0 = m(u0), p1 = m(u1), inx = (cx - (p0[0] + p1[0]) / 2) * 0.22, iny = (cy - (p0[1] + p1[1]) / 2) * 0.22;
            prism(Pc, [p0, p1, [p1[0] + inx, p1[1] + iny], [p0[0] + inx, p0[1] + iny]], ht, ht + 6, side(kind, base), topTex('flat', sh(base, 0.18), sd)); } }
          if (L.horns) dec(Pc, (P, at) => { for (const c0 of [ft[0], ft[3]]) { const [sx, sy] = at(c0[0], c0[1], ht + 5); P.p([[sx - 1, sy], [sx - 6, sy - 9], [sx + 2, sy - 1]], '#d8ccb4'); } });
          for (const z of [ht * 0.4, ht * 0.75]) { const a = ft[0], b = ft[1], wx = (a[0] + b[0]) / 2, wy = (a[1] + b[1]) / 2; dec(Pc, (P, at) => { const [sx, sy] = at(wx, wy, z); P.r(sx - 1, sy - 5, 3, 6, '#140a08'); }); glow(wx, wy, z + 2, 9); }
          fxp('flag', cx, cy, ht + 6); }
        else if (t === 'chimney') { const ft = boxFoot(cx, cy, 0.52, r * 0.62, r * 0.62); prism(Pc, ft, 0, ht, side('brick', base, (p, q, Lf, Hh, f) => (Math.abs(q - Hh * 0.3) < 1 || Math.abs(q - Hh * 0.62) < 1 ? sv(RGB('#2a2628'), f) : undefined)), topTex('flat', '#0e0808', sd));
          const fr = boxFoot(cx, cy, 0.52, r * 0.74, r * 0.74); prism(Pc, fr, ht - 4, ht, side('brick', sh(base, 0.08)), topTex('flat', '#120a08', sd));
          const a = ft[0], b = ft[1], vx = (a[0] + b[0]) / 2, vy = (a[1] + b[1]) / 2; dec(Pc, (P, at) => { const [sx, sy] = at(vx, vy, ht * 0.45); P.r(sx - 3, sy - 6, 6, 6, '#1a0806'); P.r(sx - 2, sy - 5, 4, 4, '#ff8a2a'); P.px(sx - 1, sy - 4, '#ffe080'); });
          glow(vx, vy, ht * 0.45 + 3, 12, '255,140,40'); fxp('smoke', cx, cy, ht + 1, 2); }
        else { const ft = body(kind, base);
          if (t === 'ruin') { // a broken top: the rim bitten away, moss in the cracks
            for (let k = 0; k < 12; k++) { const a = ft[k], b = ft[(k + 1) % 12], hh = 3 + hsh(k, 7, sd) * 9; if (hsh(k, 8, sd) < 0.45) continue; prism(Pc, [a, b, [b[0] + (cx - b[0]) * 0.22, b[1] + (cy - b[1]) * 0.22], [a[0] + (cx - a[0]) * 0.22, a[1] + (cy - a[1]) * 0.22]], ht, ht + hh, side(kind, base), topTex('flat', sh(base, 0.16), sd)); }
            dec(Pc, (P, at) => { for (let k = 0; k < 16; k++) { const a = (k / 16) * 3.1 + 1.6, [sx, sy] = at(cx + Math.cos(a) * r, cy + Math.sin(a) * r * FY, ht * hsh(k, 2, sd)); P.px(sx, sy, hsh(k, 3, sd) < 0.5 ? '#4a8a30' : '#3a6a26'); } }); }
          else if (t === 'spire') { const band = ring(cx, cy, r + 1.5, 12); prism(Pc, band, ht - 5, ht, side(kind, sh(base, 0.06)), null); cone(ht, r + 2.5, r * 3.4 * scale, K.roof);
            dec(Pc, (P, at) => { for (const d of [-1, 1]) { const [sx, sy] = at(cx + d * (r + 1), cy + r * 0.3 * FY, ht); P.p([[sx - 2, sy], [sx + 2, sy], [sx, sy - 10]], sh(K.roof, 0.1)); } }); if (L.bats) fxp('bats', cx, cy, ht + r * 3.4 + 6); }
          else if (t === 'round' && L.cone) { const band = ring(cx, cy, r + 1.5, 12); prism(Pc, band, ht - 5, ht, side(kind, sh(base, 0.06)), null); cone(ht, r + 3, r * 2, K.roof); }
          else { const band = ring(cx, cy, r + 1.5, 12); prism(Pc, band, ht - 5, ht, side(kind, sh(base, 0.06)), null); crenTop(ht, r + 1.5, kind, base); fxp('flag', cx, cy, ht + 8); }
          windows([ht * 0.42, ht * 0.75]); }
        if (L.smoke && t !== 'chimney' && t !== 'spire' && !L.cone) fxp('smoke', cx, cy, ht + 6, L.smoke);
      }
      else if (t === 'mega') { // a trilithon: two standing stones and a lintel, its doorway toward the field; runes
        const hs = ht * 0.82, s1 = boxFoot(cx, cy - 5, 0.52, 4, 4), s2 = boxFoot(cx + 2, cy + 6, 0.52, 4, 4);
        prism(Pc, s1, 0, hs, side('rough', S0), topTex('rough', sh(S0, 0.1), sd)); prism(Pc, s2, 0, hs - 2, side('rough', S0), topTex('rough', sh(S0, 0.1), sd));
        const li = boxFoot(cx + 1, cy + 0.5, 0.52 + 1.57, r * 1.05, 4.2); prism(Pc, li, hs - 1, hs + 6, side('rough', sh(S0, 0.04)), topTex('rough', sh(S0, 0.16), sd));
        for (const [x, y, z] of [[cx - 3, cy - 2, hs * 0.5], [cx - 1, cy + 9, hs * 0.4], [cx - 3, cy - 2, hs * 0.25]]) fxp('rune', x, y, z);
        if (snow) dec(Pc, (P, at) => { const [sx, sy] = at(cx - r, cy, hs + 6); P.r(sx, sy, r * 2, 2, '#eef6fc'); }); }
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
        else { dec(Pc, (P, at) => { const [sx, sy] = at(cx, cy, ht + 4), bw = r * 2.1; P.e(sx, sy, bw / 2 + 2, bw / 2.4, K.light); P.r(sx - bw / 3, sy + 3, bw * 0.66, 6, K.stone); P.e(sx - bw / 5 - 1, sy, 3.2, 3.2, '#0a0806'); P.e(sx + bw / 5 - 1, sy, 3.2, 3.2, '#0a0806');
          for (let x = sx - bw / 3 + 1; x < sx + bw / 3; x += 3) P.r(x, sy + 6, 2, 3, K.light); P.p([[sx - bw / 2, sy - 2], [sx - bw / 2 - 8, sy - 14], [sx - bw / 2 + 2, sy - 6]], K.light); P.p([[sx + bw / 2, sy - 2], [sx + bw / 2 + 8, sy - 14], [sx + bw / 2 - 2, sy - 6]], K.stone); });
        { const s = prj(cx, cy, ht + 4); fxs.push({ f: ['eyes', s[0] - r * 2.1 / 5 - 1, s[1], s[0] + r * 2.1 / 5 - 1, s[1]], ox: 0, oy: 0, ph: cy }); } } }
      else if (t === 'chain') { // a thin black iron spire, hooked arms and swinging chains, a fire in its cage
        const ft = ring(cx, cy, 5, 6), ap = [cx, cy, ht * 1.2]; for (let k = 0; k < 6; k++) { const a = [ft[k][0], ft[k][1], 0], b = [ft[(k + 1) % 6][0], ft[(k + 1) % 6][1], 0]; facet(Pc, [ap, b, a], [cx, cy, ht * 0.3], T.flat(S0, facetLight([a, b], cx, cy, 0.04))); }
        dec(Pc, (P, at) => { for (const [z, d] of [[ht * 0.4, -1], [ht * 0.6, 1], [ht * 0.8, -1]]) { const [sx, sy] = at(cx, cy, z), ax = sx + d * 12; P.l(sx, sy, ax, sy - 4, 1.6, K.stone); P.p([[ax - 1, sy - 7], [ax + 1, sy - 7], [ax, sy - 11]], K.stone);
          for (let k = 0; k < 9; k++) P.px(ax + Math.sin(k * 0.5) * 1.2, sy - 3 + k * 2, k % 2 ? '#6a6266' : '#3a3438'); }
          const [cx2, cy2] = at(cx, cy, ht * 0.86); P.r(cx2 - 4, cy2 - 2, 8, 4, '#2a0a08'); });
        glow(cx, cy, ht * 0.86, 12, '255,70,20'); }
      else if (t === 'log') { // a stilted watchtower: braced legs, a plank hut on top under a hide roof, turned toward the field
        const hy = ht * 0.66, legs = boxFoot(cx, cy, 0.52, r * 0.8, r * 0.8);
        for (const lg of [legs[3], legs[2], legs[0], legs[1]]) prism(Pc, ring(lg[0], lg[1], 1.6, 6), 0, hy, sideTex('log', S0, sd, null), null);
        dec(Pc, (P, at) => { const a = at(legs[0][0], legs[0][1], 2), b = at(legs[1][0], legs[1][1], hy - 4), c = at(legs[1][0], legs[1][1], 2), d = at(legs[0][0], legs[0][1], hy - 4); P.l(a[0], a[1], b[0], b[1], 1.2, K.dark); P.l(c[0], c[1], d[0], d[1], 1.2, K.dark); });
        const hut = boxFoot(cx, cy, 0.52, r * 1.0, r * 1.0); prism(Pc, hut, hy, hy + 13, sideTex('plank', S0, sd, (p, q, Ln, Hh, f) => (q > Hh - 2 ? sv(RGB(K.dark), f) : undefined)), topTex('flat', K.dark, sd));
        B.roof(Pc, cx, cy, 0.52, r * 1.25, r * 1.25, hy + 13, 9, 'pyr', T.hide, '#7e6c40', sd);
        const a = hut[0], b = hut[1], wx = (a[0] + b[0]) / 2, wy = (a[1] + b[1]) / 2; dec(Pc, (P, at) => { const [sx, sy] = at(wx, wy, hy + 9); P.r(sx - 3, sy - 3, 5, 4, '#140a08'); if (L.skulls) skull(P, sx, sy + 7, 1); }); glow(wx, wy, hy + 8, 10);
        fxp('flag', cx, cy, hy + 22); }
      else if (t === 'junk') { // a goblin junk tower: crates stacked crooked, a patched roof, a crane arm
        let z = 0, k = 0; const cols = ['#7a5634', '#6a4a2c', '#8a6238', '#5e4228'];
        for (; z < ht - 8; k++) { const s = r * (1 - k * 0.07), hh = 9 + (k % 2) * 3, a = 0.52 + (k % 2 ? 0.25 : -0.15), ox = (k % 2 ? 1.2 : -0.8) * k * 0.4, ck = cols[k % 4]; // (ck: this crate's colour, fixed now for its faces' fill)
          prism(Pc, boxFoot(cx + ox, cy, a, s, s * 0.9), z, z + hh, sideTex('plank', cols[k % 4], sd + k, (p, q, Ln, Hh, f) => (Math.abs(p - q * Ln / Hh) < 0.6 ? sv(RGB(ck), f - 0.3) : undefined)), topTex('plank', sh(cols[k % 4], 0.1), sd)); z += hh; }
        B.roof(Pc, cx + 1, cy, 0.7, r * 1.05, r * 0.95, z, 10, 'pyr', T.thatch, '#8a3a2a', sd);
        dec(Pc, (P, at) => { const [sx, sy] = at(cx, cy, z + 6); P.l(sx, sy, sx + 16, sy - 6, 1.2, '#5a3a22'); P.l(sx + 16, sy - 6, sx + 16, sy + 6, 0.8, '#3a2a1a'); });
        { const ft = boxFoot(cx, cy, 0.52, r, r * 0.9); glow((ft[0][0] + ft[1][0]) / 2, (ft[0][1] + ft[1][1]) / 2, ht * 0.5, 9); } fxp('flag', cx, cy, z + 10); }
      else if (t === 'tree') { // a gnarled hold-tree: a twisted trunk, a lantern in its hollow, a dark canopy
        for (let z = 0, k = 0; z < ht * 0.75; z += 4, k++) { const rr = r * (0.72 - (z / ht) * 0.25), ox = Math.sin(k * 0.7 + sd) * 1.6; prism(Pc, ring(cx + ox, cy, rr, 10, 0, (j) => 0.85 + hsh(j, k, sd) * 0.3), z, z + 4.2, sideTex('bark', S0, sd + k), z + 4 >= ht * 0.75 ? topTex('bark', S0, sd) : null); }
        dec(Pc, (P, at) => { for (let k = 0; k < 5; k++) { const d = k % 2 ? 1 : -1, [sx, sy] = at(cx, cy, ht * (0.55 + k * 0.06)); P.l(sx, sy, sx + d * (12 + k * 2), sy - 10, 2, K.stone); P.l(sx + d * (12 + k * 2), sy - 10, sx + d * (16 + k * 2), sy - 18, 1, K.stone); }
          const [tx, ty] = at(cx, cy, ht * 0.95); for (let k = 0; k < 16; k++) P.l(tx + (k % 5 - 2) * 1.5, ty + 7, tx + (hsh(k, 1, sd) - 0.5) * r * 3.4, ty + (hsh(k, 2, sd) - 0.5) * 18 + 1, 1.2, K.stone); for (let k = 0; k < 16; k++) P.e(tx + (hsh(k, 1, sd) - 0.5) * r * 3.4, ty + (hsh(k, 2, sd) - 0.5) * 18, 4 + hsh(k, 3, sd) * 2, 2.6, hsh(k, 4, sd) < 0.5 ? K.roof : sh(K.roof, -0.2));
          const [hx, hy] = at(cx - r * 0.6, cy + 1, ht * 0.3); P.e(hx, hy, 3, 5, '#100a06'); for (let k = 0; k < 4; k++) { const [rx, ry] = at(cx - r * 0.3 + k * 3, cy + r * FY * 0.6, 0); P.l(rx, ry, rx - 4 + k * 2, ry + 2, 2, K.stone); } });
        glow(cx - r * 0.6, cy + 1, ht * 0.3, 11); }
      else if (t === 'eye') { // a fleshy stalk, veined; a great lidded eye on top glaring toward the field
        for (let z = 0, k = 0; z < ht * 0.8; z += 3, k++) { const rr = r * (0.55 - z / ht * 0.15) + Math.sin(z * 0.3) * 0.6, ox = Math.sin(z * 0.12 + sd) * 1.5; prism(Pc, ring(cx + ox, cy, rr, 10), z, z + 3.2, sideTex('flesh', K.stone, sd + k), null); }
        const ez = ht * 0.8 + r * 0.6; dec(Pc, (P, at) => { const [sx, sy] = at(cx, cy, ez), er = r * 1.05; P.e(sx, sy, er + 2, er * 0.85 + 1, K.stone); P.e(sx - 1, sy, er, er * 0.8, '#f0e8e0'); P.e(sx - 3, sy, er * 0.5, er * 0.5, '#c8302a'); P.e(sx - 3, sy, er * 0.2, er * 0.38, '#0a0406'); P.px(sx - 5, sy - 2, '#ffffff');
          P.p([[sx - er - 3, sy - 2], [sx, sy - er - 3], [sx + er + 3, sy - 2], [sx, sy - er * 0.5]], K.stone); });
        { const s = prj(cx - 3, cy, ez); fxs.push({ f: ['iris', s[0], s[1]], ox: 0, oy: 0, ph: cy }); } }
      return { Pc, key: cy + r * FY };
    };

    // ---- roofs on a turned box: 'gable' (ridge running front to back, so its gable end faces the field) or 'pyr'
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
      const Pc = piece(cx - 30, cy - 50, cx + 30, cy + 10), a = 0.52;
      if (kind === 'house') { const ft = boxFoot(cx, cy, a, 9, 7); prism(Pc, ft, 0, 11, sideTex(L.wall === 'log' ? 'plank' : 'brick', sh(K.stone, 0.1), sd), null); B.roof(Pc, cx, cy, a, 10.5, 8.5, 11, 9, 'gable', T.tile, K.roof, sd);
        const wx = (ft[0][0] * 0.35 + ft[1][0] * 0.65), wy = (ft[0][1] * 0.35 + ft[1][1] * 0.65); dec(Pc, (P, at) => { const [sx, sy] = at(wx, wy, 6); P.r(sx - 1, sy - 4, 3, 4, '#140c10'); }); glow(wx, wy, 4, 8);
        if (L.smoke) fxp('smoke', ft[2][0], ft[2][1], 22, 1); if (snow) dec(Pc, (P, at) => { const [sx, sy] = at(cx, cy, 20); P.e(sx, sy, 7, 2, '#f4faff'); }); }
      else if (kind === 'hut') { const ft = ring(cx, cy, 8, 8); prism(Pc, ft, 0, 8, sideTex('plank', '#7a5634', sd), null); const ap = [cx, cy, 20];
        for (let k = 0; k < 8; k++) { const p0 = [ft[k][0], ft[k][1], 8], p1 = [ft[(k + 1) % 8][0], ft[(k + 1) % 8][1], 8]; facet(Pc, [ap, p1, p0], [cx, cy, 10], T.thatch(k % 3 ? '#8a6a34' : '#5a6a3a', facetLight([p0, p1], cx, cy), sd + k)); }
        glow(cx - 7, cy + 1, 4, 7); }
      else if (kind === 'tent') { const ft = ring(cx, cy, 9, 8), ap = [cx, cy, 18];
        for (let k = 0; k < 8; k++) { const p0 = [ft[k][0], ft[k][1], 0], p1 = [ft[(k + 1) % 8][0], ft[(k + 1) % 8][1], 0]; facet(Pc, [ap, p1, p0], [cx, cy, 4], T.hide('#6a4a2e', facetLight([p0, p1], cx, cy), sd + k)); }
        dec(Pc, (P, at) => { const [sx, sy] = at(cx, cy, 18); P.l(sx, sy, sx - 3, sy - 4, 1, '#3a2a1a'); P.l(sx, sy, sx + 3, sy - 4, 1, '#3a2a1a'); const [dx, dy] = at(cx - 8, cy + 2, 0); P.p([[dx, dy], [dx + 3, dy - 9], [dx + 6, dy]], '#1a100a'); skull(P, sx, sy + 6, 0.8); }); }
      else if (kind === 'tomb') { const ft = boxFoot(cx, cy, a, 8, 6); prism(Pc, ft, 0, 10, sideTex('brick', K.stone, sd), null); B.roof(Pc, cx, cy, a, 9, 7, 10, 6, 'gable', T.brick, sh(K.stone, 0.06), sd);
        const wx = (ft[0][0] + ft[1][0]) / 2, wy = (ft[0][1] + ft[1][1]) / 2; dec(Pc, (P, at) => { const [sx, sy] = at(wx, wy, 0); P.r(sx - 2, sy - 7, 4, 7, '#0a0c0a'); }); glow(wx, wy, 3, 9, L.wisp || K.win);
        if (snow) dec(Pc, (P, at) => { const [sx, sy] = at(cx, cy, 16); P.e(sx, sy, 6, 1.6, '#eef6fc'); }); }
      else { const t = B.tower(kind === 'rock' ? 'crag' : kind, cx, cy, 7, 26, sd + 30, 0.6); return t; }
      return { Pc, key: cy };
    };

    // ---- the gatehouse, turned so its door looks out over the field (west-south-west). Returns the piece and the lines
    // its south and north sides cut across the wall line (where the wall runs meet it flush)
    B.gate = (gx, gy, WX, WT) => {
      const t = L.gate, a = 0.8, big = L.big ? 1.12 : 1, hw = 17 * big, hd = 13 * big, H = Math.round(42 * big);
      const ft = boxFoot(gx, gy, a, hw, hd), Pc = piece(gx - 40, gy - H * 1.7 - 30, gx + 40, gy + 22);
      const front = (fn) => { // dressing on the front face: fn(P, F) with F(u, z) -> canvas point (u: 0..2hw along the front, from its north end)
        const p0 = ft[0], p1 = ft[1]; dec(Pc, (P, at) => fn(P, (u, z) => at(p0[0] + (p1[0] - p0[0]) * u / (2 * hw), p0[1] + (p1[1] - p0[1]) * u / (2 * hw), z))); };
      const fpt = (u, z) => { const p0 = ft[0], p1 = ft[1]; return [p0[0] + (p1[0] - p0[0]) * u / (2 * hw), p0[1] + (p1[1] - p0[1]) * u / (2 * hw), z]; };
      // the door: a shape on the front face (u, z: across from its north end, height) -> null outside, the colour inside
      const dw = 14 * big, dh = 22 * big, du0 = hw - dw / 2;
      const inArch = (p, z, w = dw, h = dh, pointed) => { const u = p - (hw - w / 2); if (u < 0 || u > w || z > h) return false; const rr = w / 2, top = h - rr; if (z <= top) return true;
        const du = u - rr, dz = z - top; return pointed ? (Math.abs(du) + dz * 0.9 < rr) : du * du + dz * dz <= rr * rr; };
      const kind = L.wall === 'mega' ? 'block' : L.wall === 'ice' ? 'ice' : L.wall === 'bone' ? 'bone' : L.wall === 'rock' || L.wall === 'ruin' ? (t === 'port' || t === 'gothic' ? 'brick' : 'rough') : L.wall === 'obsidian' ? 'obsid' : 'brick';
      const cut = (A, Bp) => (x) => { const t2 = (x - A[0]) / (Bp[0] - A[0]); return A[1] + (Bp[1] - A[1]) * t2; };
      const out = { Pc, key: Math.max(ft[1][1], ft[2][1]), cutS: cut(ft[1], ft[2]), cutN: cut(ft[3], ft[2]), door: fpt(hw, 0), H };
      const stoneHouse = (doorFn, crown = true) => {
        prism(Pc, ft, 0, H, (nx, ny, Ln, Hh, i) => { const base = sideTex(kind, K.stone, 3 + i)(nx, ny, Ln, Hh); if (i !== 0) return base; return (p, q) => { const z = Hh - q, d = doorFn(p, z); return d !== undefined ? d : base(p, q); }; }, topTex('paving', sh(K.stone, 0.04), 7));
        // the battlements all round, the far edges first: every merlon a solid block standing on the roof (its inner face shows at the back)
        if (crown) for (const e of [2, 3, 0, 1]) { const A = ft[e], Bp = ft[(e + 1) % 4], n = 7; for (let k = 0; k < n; k += 2) { const m = (u) => [A[0] + (Bp[0] - A[0]) * u, A[1] + (Bp[1] - A[1]) * u], p0 = m(k / n), p1 = m((k + 1) / n), ix = (gx - (p0[0] + p1[0]) / 2) * 0.16, iy = (gy - (p0[1] + p1[1]) / 2) * 0.16;
          prism(Pc, [p0, p1, [p1[0] + ix, p1[1] + iy], [p0[0] + ix, p0[1] + iy]], H - (e > 1 ? 1 : 0), H + 6, sideTex(kind, K.stone, 11 + k), topTex('flat', sh(K.stone, 0.18), 3)); } }
        if (snow && crown) dec(Pc, (P, at) => { for (let e = 0; e < 2; e++) { const A = ft[e], Bp = ft[e + 1]; for (let k = 0; k < 14; k++) { const u = k / 14, [sx, sy] = at(A[0] + (Bp[0] - A[0]) * u, A[1] + (Bp[1] - A[1]) * u, H + 6); if (k % 4 < 2) P.px(sx, sy, '#eef6fc'); } } });
      };
      const dark = [12, 8, 6];
      if (t === 'port' || t === 'gothic' || t === 'furnace' || t === 'pit') {
        const pointed = t === 'gothic', fire = t === 'furnace' ? [[255, 106, 20], [255, 176, 64], [255, 224, 128]] : null;
        stoneHouse((p, z) => { if (!inArch(p, z, dw, dh, pointed)) return inArch(p, z, dw + 3, dh + 2, pointed) ? sv(RGB(K.light), 0.06) : undefined;
          if (fire) { const u = Math.abs(p - hw) / (dw / 2), k = z / dh; return u + k < 0.5 ? fire[2] : u + k < 0.95 ? fire[1] : fire[0]; }
          if (t === 'pit') return z < 4 ? [255, 90 + ((p * 7) % 40), 20] : [26, 6, 4];
          if (t === 'port' && z > 6 && (Math.abs(((p - du0) % 3 + 3) % 3 - 1.5) < 0.5 || Math.abs((z % 4) - 2) < 0.45)) return [90, 74, 70];
          return dark; });
        if (t === 'port') { front((P, F) => { if (!L.horns) { const [sx, sy] = F(hw, dh + 10); const c0 = L.ban ? BAN[L.ban][0] : K.trim; P.r(sx - 4, sy - 2, 8, 8, c0); P.p([[sx - 4, sy + 6], [sx + 4, sy + 6], [sx, sy + 9]], c0); } else { const [sx, sy] = F(hw, dh + 8); skull(P, sx, sy, 1.4, '#ff4a10'); } }); glow(...fpt(hw, 5), 16); }
        if (t === 'gothic') { front((P, F) => { const [sx, sy] = F(hw, dh + 9); P.e(sx, sy, 5, 5, L.pal === 'gothic' ? '#2a0a10' : '#0a1a1e'); for (let k = 0; k < 8; k++) { const aa = k / 8 * 6.283; P.l(sx, sy, sx + Math.cos(aa) * 4.5, sy + Math.sin(aa) * 4.5, 0.8, '#120608'); } });
          const s = prj(...fpt(hw, dh + 9)); fxs.push({ f: ['rose', s[0], s[1] - 0], ox: 0, oy: 0, ph: gy }, { f: ['glow', s[0], s[1], 12, undefined], ox: 0, oy: 0, ph: gy }); }
        if (t === 'furnace') { const s = prj(...fpt(hw, 6)); fxs.push({ f: ['glow', s[0], s[1], 30, '255,120,30'], ox: 0, oy: 0, ph: gy }, { f: ['flicker', s[0], s[1]], ox: 0, oy: 0, ph: gy }); }
        if (t === 'pit') { front((P, F) => { for (const uu of [hw - dw / 2 + 2, hw + dw / 2 - 2]) for (let z = 4; z < dh - 2; z += 2) { const [sx, sy] = F(uu, z); P.px(sx, sy, z % 4 ? '#6a6266' : '#3a3438'); } }); const s = prj(...fpt(hw, 3)); fxs.push({ f: ['glow', s[0], s[1], 30, '255,70,20'], ox: 0, oy: 0, ph: gy }, { f: ['flicker', s[0], s[1]], ox: 0, oy: 0, ph: gy }); }
        if (L.horns) dec(Pc, (P, at) => { for (const c0 of [ft[0], ft[1]]) { const [sx, sy] = at(c0[0], c0[1], H + 5); P.p([[sx - 1, sy], [sx - 7, sy - 12], [sx + 2, sy - 2]], '#d8ccb4'); } });
        if (L.chains) front((P, F) => { for (const uu of [3, 2 * hw - 3]) for (let z = H - 6; z > H - 26; z -= 2) { const [sx, sy] = F(uu, z); P.px(sx, sy, '#4a4448'); } });
        for (const uu of [4, 2 * hw - 4]) { const pt = fpt(uu, H * 0.62); front((P, F) => { const [sx, sy] = F(uu, H * 0.62); P.r(sx - 1, sy - 4, 3, 5, '#140a08'); }); glow(...pt, 8); }
      }
      else if (t === 'hall') { // the jarl's longhouse end: a steep gable to the field, great timber doors, carved beast heads
        prism(Pc, ft, 0, H * 0.62, (nx, ny, Ln, Hh, i) => { const base = sideTex('block', K.stone, 3 + i)(nx, ny, Ln, Hh); if (i !== 0) return base; return (p, q) => { const z = Hh - q; if (Math.abs(p - hw) < dw * 0.6 && z < dh * 0.9) { const lp = p - (hw - dw * 0.6); return Math.abs(p - hw) < 0.5 ? [20, 10, 6] : (Math.floor(lp) % 4 === 0) ? [42, 26, 16] : Math.abs(z - 6) < 0.8 || Math.abs(z - 14) < 0.8 ? [58, 58, 64] : [74, 48, 32]; } return base(p, q); }; }, null);
        B.roof(Pc, gx, gy, a, hw + 2, hd + 2, H * 0.62, H * 0.75, 'gable', T.tile, K.roof, 4);
        dec(Pc, (P, at) => { const R = prj(...fpt(hw, H * 0.62 + H * 0.75)); const p0 = at(...fpt(-1, H * 0.62)), p1 = at(...fpt(2 * hw + 1, H * 0.62)); void R;
          P.p([[p0[0], p0[1]], [p0[0] - 4, p0[1] - 9], [p0[0] + 3, p0[1] - 3]], '#c8b48a'); P.p([[p1[0], p1[1]], [p1[0] - 2, p1[1] - 10], [p1[0] + 4, p1[1] - 2]], '#c8b48a');
          if (snow) { const t0 = at(...fpt(hw, H * 0.62 + H * 0.75)); P.l(p0[0] + 2, p0[1] - 2, t0[0], t0[1] + 1, 2, '#f4faff'); } });
        glow(...fpt(hw, 6), 14); if (L.smoke) fxp('smoke', gx + 4, gy - 2, H * 1.3, L.smoke); }
      else if (t === 'loggate') { // a stockade gatehouse: a log front with double doors, a fighting platform, skulls
        prism(Pc, ft, 0, H * 0.78, (nx, ny, Ln, Hh, i) => { const base = sideTex('log', K.stone, 3 + i, (p, q, L2, H2, f) => (q < 3 && (p % 5) > 1.5 && (p % 5) < 3.5 ? null : undefined))(nx, ny, Ln, Hh); if (i !== 0) return base; return (p, q) => { const z = Hh - q;
          if (Math.abs(p - hw) < dw * 0.55 && z < dh) { return Math.abs(p - hw) < 0.5 ? [20, 10, 6] : Math.abs(z - 8) < 1 ? [58, 42, 26] : Math.floor(p) % 3 === 0 ? [60, 40, 24] : (p < hw ? [90, 60, 36] : [78, 52, 32]); } return base(p, q); }; }, topTex('plank', sh(K.stone, 0.06), 2));
        // the platform's roof posts and a hide roof over the fighting deck
        B.roof(Pc, gx + 2, gy, a, hw * 0.85, hd * 0.85, H * 0.78 + 7, 8, 'pyr', T.hide, L.ban === 'orc' ? '#5a3a24' : '#7e6c40', 6);
        dec(Pc, (P, at) => { for (const c0 of [ft[0], ft[1]]) { const [sx, sy] = at(c0[0] + 2, c0[1], H * 0.78), [tx, ty] = at(c0[0] + 2, c0[1], H * 0.78 + 7); P.l(sx, sy, tx, ty, 1.4, K.dark); }
          const [sx, sy] = at(...fpt(hw, dh + 6)); skull(P, sx, sy, 1.3); if (L.ban === 'orc') { const [ax, ay] = at(...fpt(1, H * 0.5)), [bx, by] = at(...fpt(2 * hw - 1, H * 0.5)); P.l(ax, ay, bx, by, 2, '#8a1a12'); } });
        glow(...fpt(hw, 8), 12); fxp('flag', ...ft[1], H * 0.78 + 14); }
      else if (t === 'skull') { // a giant skull for a gate, turned to the field: the way in is its jaws, its sockets burning
        prism(Pc, ft, 0, H * 0.45, sideTex('bone', K.stone, 3), topTex('bone', K.light, 3));
        front((P, F) => { const [sx, sy] = F(hw, H * 0.66), sw = 2 * hw * 0.95; P.e(sx + 4, sy + 2, sw / 2, sw / 2.2, K.light); P.e(sx, sy - 3, sw / 3, sw / 4, sh(K.light, 0.08)); P.r(sx - sw / 3 + 3, sy + 8, sw * 0.66, 16, K.stone);
          P.e(sx - sw / 5.5, sy, 6, 5, '#080604'); P.e(sx + sw / 5.5 + 2, sy + 2, 6, 5, '#080604'); P.p([[sx + 1, sy + 7], [sx - 2, sy + 12], [sx + 4, sy + 12]], '#080604');
          const [jx, jy] = F(hw, 0); P.r(jx - 8, jy - 16, 16, 16, '#060404'); for (let x = jx - 8; x < jx + 8; x += 3.5) { P.p([[x, jy - 16], [x + 3, jy - 16], [x + 1.5, jy - 11]], K.light); P.p([[x, jy], [x + 3, jy], [x + 1.5, jy - 5]], K.stone); }
          P.p([[sx - sw / 2 + 5, sy - 3], [sx - sw / 2 - 8, sy - 25], [sx - sw / 2 + 14, sy - 11]], K.light); /* (rooted in the skull) */ P.p([[sx + sw / 2 + 2, sy - 6], [sx + sw / 2 + 12, sy - 24], [sx + sw / 2 - 4, sy - 12]], K.stone);
          const s0 = [sx - sw / 5.5, sy], s1 = [sx + sw / 5.5 + 2, sy + 2]; out.eyes = [s0, s1]; });
        { const pa = prj(...fpt(hw, H * 0.66)), sw = 2 * hw * 0.95; fxs.push({ f: ['eyes', pa[0] - sw / 5.5 + 0 - Pc.x0 * 0 , pa[1], pa[0] + sw / 5.5 + 2, pa[1] + 2, 6], ox: 0, oy: 0, ph: gy }); glow(...fpt(hw, 5), 18); } }
      else if (t === 'cave' || t === 'web') { // a rock outcrop thrust out from the wall, a cave mouth in its face toward the field
        const n = 9, rr = hw * 1.05, rf = ring(gx, gy, rr, n, 0.2, (k) => 0.82 + hsh(k, 2, 5) * 0.36), ap = [gx + 4, gy - 2, H * 1.1];
        const mid = rf.map(([x, y], k) => [x + (ap[0] - x) * 0.4, y + (ap[1] - y) * 0.4, H * (0.55 + hsh(k, 3, 5) * 0.2)]);
        const inG = [gx, gy, H * 0.3];
        for (let k = 0; k < n; k++) { const A = [rf[k][0], rf[k][1], 0], Bp = [rf[(k + 1) % n][0], rf[(k + 1) % n][1], 0], c = mid[(k + 1) % n], d = mid[k], f = facetLight([A, Bp], gx, gy);
          facet(Pc, [d, c, Bp, A], inG, T.rough(K.stone, f, 5 + k)); facet(Pc, [ap, c, d], inG, T.rough(K.stone, f + 0.08, 9 + k)); }
        // the mouth: a dark hole on the outcrop's field side, its rim ragged, falling away into black
        const mo = [gx - rr * 0.78, gy + rr * 0.32 * FY];
        dec(Pc, (P, at) => { const [mx, my] = at(mo[0], mo[1], 0); P.p([[mx - 9, my], [mx - 10, my - 11], [mx - 5, my - 18], [mx + 2, my - 20], [mx + 8, my - 14], [mx + 10, my - 4], [mx + 9, my + 1]], '#140c0a'); P.p([[mx - 6, my], [mx - 6, my - 10], [mx - 2, my - 15], [mx + 3, my - 15], [mx + 6, my - 10], [mx + 6, my]], '#050303');
          for (let k = 0; k < 5; k++) { const x = mx - 7 + k * 3.4; P.p([[x - 1.2, my - 16 + Math.abs(k - 2) * 1.5], [x + 1.2, my - 16 + Math.abs(k - 2) * 1.5], [x, my - 12 + Math.abs(k - 2)]], snow ? '#d8f2ff' : K.light); }
          if (snow) { const [tx, ty] = at(ap[0], ap[1], ap[2]); P.p([[tx - 8, ty + 9], [tx, ty], [tx + 6, ty + 7], [tx, ty + 4]], '#eef6fc'); }
          if (L.bones) { skull(P, mx - 14, my + 2, 1.1); bone(P, mx + 11, my + 2, mx + 18, my); }
          if (L.hoard) { P.e(mx + 2, my - 1, 7, 2, '#c89a20'); P.e(mx + 1, my - 2, 4, 1.2, '#ffd040'); }
          if (t === 'web') { for (let k = 0; k < 6; k++) P.l(mx - 9 + k * 3.4, my - 17, mx - 1 + k * 0.6, my, 0.6, 'rgba(235,235,240,0.9)'); for (let r2 = 3; r2 < 17; r2 += 4.5) P.l(mx - 9, my - 15 + r2, mx + 9, my - 14 + r2, 0.6, 'rgba(235,235,240,0.8)');
            for (const [x, y] of [[mx - 4, my - 24], [mx + 13, my - 26], [mx + 16, my - 14]]) { P.l(x, y - 7, x, y - 3, 0.6, '#e8e4d8'); P.e(x, y, 2.6, 3.4, '#e8e4d8'); P.e(x - 0.8, y - 1, 1, 1.3, '#ffffff'); } } });
        { const s = prj(mo[0], mo[1], 0); fxs.push({ f: ['eyes', s[0] - 3, s[1] - 9, s[0] + 3, s[1] - 9, 1], ox: 0, oy: 0, ph: gy }); if (L.hoard) fxs.push({ f: ['glint', s[0] + 2, s[1] - 3], ox: 0, oy: 0, ph: gy }); }
        out.door = [mo[0], mo[1], 0]; out.cutS = (x) => gy + (rr * FY) * Math.sqrt(Math.max(0, 1 - ((x - gx) / rr) ** 2)) * 0.9; out.cutN = (x) => gy - (rr * FY) * Math.sqrt(Math.max(0, 1 - ((x - gx) / rr) ** 2)) * 0.9; out.key = gy + rr * FY; }
      else if (t === 'tree') { // a great hollow trunk, the hollow toward the field, runes glowing round it
        for (let z = 0, k = 0; z < H * 1.1; z += 4, k++) { const rr = hw * (0.95 - z / H * 0.28), ox = Math.sin(k * 0.6) * 1.2; prism(Pc, ring(gx + ox, gy, rr, 12, 0, (j) => 0.88 + hsh(j, k, 4) * 0.24), z, z + 4.2, (nx, ny, Ln, Hh, i) => { const b = sideTex('bark', K.stone, 4 + k)(nx, ny, Ln, Hh); return b; }, z + 4 >= H * 1.1 ? topTex('bark', K.stone, 4) : null); }
        const mo = [gx - hw * 0.82, gy + hw * 0.5 * FY];
        dec(Pc, (P, at) => { const [mx, my] = at(mo[0], mo[1], 0); P.e(mx, my - 10, 7, 10, '#0a0806'); P.r(mx - 7, my - 10, 14, 10, '#0a0806');
          const [tx, ty] = at(gx, gy, H * 1.1); P.e(tx, ty + 1, hw * 0.95, 6, sh(K.roof, -0.2)); for (let k = 0; k < 18; k++) P.l(tx + (k % 5 - 2) * 2, ty + 7, tx + (hsh(k, 1, 4) - 0.5) * hw * 3.2, ty + (hsh(k, 2, 4) - 0.5) * 20 + 1, 1.3, K.stone); // (every clump of leaves on its own bough)
          for (let k = 0; k < 18; k++) P.e(tx + (hsh(k, 1, 4) - 0.5) * hw * 3.2, ty + (hsh(k, 2, 4) - 0.5) * 20, 4.5, 2.8, hsh(k, 3, 4) < 0.5 ? K.roof : sh(K.roof, -0.2));
          for (let k = 0; k < 5; k++) { const [rx, ry] = at(gx - hw + k * 6, gy + hw * 0.6 * FY, 0); P.l(rx, ry, rx - 6 + k * 3, ry + 3, 2.4, K.stone); } });
        for (let k = 0; k < 7; k++) { const aa = Math.PI + k / 6 * Math.PI, s = prj(mo[0], mo[1], 0); fxs.push({ f: ['rune', s[0] + Math.cos(aa) * 10, s[1] - 10 + Math.sin(aa) * 13], ox: 0, oy: 0, ph: gy }); }
        out.door = [mo[0], mo[1], 0]; out.cutS = (x) => gy + hw * FY * 0.86; out.cutN = (x) => gy - hw * FY * 0.86; out.key = gy + hw * FY; }
      else if (t === 'eye') { // a fleshy mound for a gate: a toothed maw toward the field, an eye above it
        for (let z = 0, k = 0; z < H * 0.8; z += 3, k++) { const rr = hw * Math.sqrt(Math.max(0.05, 1 - (z / (H * 0.85)) ** 2)) * 1.05; prism(Pc, ring(gx, gy, rr, 12), z, z + 3.2, sideTex('flesh', K.stone, 4 + k), z + 3.2 >= H * 0.8 ? topTex('flesh', K.stone, 4) : null); }
        const mo = [gx - hw * 0.85, gy + hw * 0.45 * FY];
        dec(Pc, (P, at) => { const [mx, my] = at(mo[0], mo[1], 0); P.e(mx, my - 9, 9, 9, '#1a0610'); P.r(mx - 9, my - 9, 18, 9, '#1a0610'); for (let k = 0; k < 7; k++) { const aa = Math.PI + (k + 0.5) / 7 * Math.PI, x = mx + Math.cos(aa) * 9, y = my - 9 + Math.sin(aa) * 9; P.p([[x - 1.4, y], [x + 1.4, y], [mx + Math.cos(aa) * 5, my - 9 + Math.sin(aa) * 5]], '#f0e8e0'); }
          const [ex, ey] = at(mo[0] + 4, mo[1] - 2, H * 0.62); P.e(ex, ey, 7, 5, '#f0e8e0'); P.e(ex - 1, ey, 3.5, 3.5, '#c8302a'); P.e(ex - 1, ey, 1.5, 3, '#0a0406'); P.px(ex - 3, ey - 2, '#ffffff'); P.p([[ex - 9, ey - 1], [ex, ey - 8], [ex + 9, ey - 1], [ex, ey - 4]], K.stone); });
        { const s = prj(mo[0] + 4, mo[1] - 2, H * 0.62); fxs.push({ f: ['iris', s[0] - 1, s[1]], ox: 0, oy: 0, ph: gy }); }
        out.door = [mo[0], mo[1], 0]; out.cutS = (x) => gy + hw * FY * 0.9; out.cutN = (x) => gy - hw * FY * 0.9; out.key = gy + hw * FY; }
      else if (t === 'barrow') { // a burial mound against the wall, a dolmen doorway in its side toward the field, ghost-light inside
        for (let z = 0, k = 0; z < H * 0.62; z += 2.5, k++) { const rr = hw * 1.15 * Math.sqrt(Math.max(0.04, 1 - (z / (H * 0.66)) ** 2)); prism(Pc, ring(gx + 2, gy, rr, 14), z, z + 2.7, (nx, ny, Ln, Hh) => { const f = lightOf(nx, ny), c = snow ? sv([228, 238, 246], f) : sv(RGB(K.roof), f + (hsh(k, 1, 3) - 0.5) * 0.08); return () => c; }, z + 2.7 >= H * 0.62 ? topTex('flat', snow ? '#f4faff' : sh(K.roof, 0.1), 4) : null); }
        const mo = [gx - hw * 0.95, gy + hw * 0.4 * FY];
        { const s1 = boxFoot(mo[0] - 1, mo[1] - 4.5, 0.52, 2.4, 2.4), s2 = boxFoot(mo[0] + 3, mo[1] + 4, 0.52, 2.4, 2.4); prism(Pc, s1, 0, 18, sideTex('rough', K.stone, 3), topTex('rough', K.light, 3)); prism(Pc, s2, 0, 17, sideTex('rough', K.stone, 4), topTex('rough', K.light, 3));
          prism(Pc, boxFoot(mo[0] + 1, mo[1], 0.52 + 1.57, 9, 3), 17, 22, sideTex('rough', K.light, 5), topTex('rough', sh(K.light, 0.1), 3)); }
        dec(Pc, (P, at) => { const a1 = at(mo[0] - 0.5, mo[1] - 2.5, 0), a2 = at(mo[0] + 2.5, mo[1] + 2, 0); P.p([[a1[0], a1[1]], [a1[0], a1[1] - 16], [a2[0], a2[1] - 15], [a2[0], a2[1]]], '#060a08'); });
        glow(mo[0], mo[1], 8, 18, '120,255,170'); for (const dd of [-14, 14]) fxp('rune', mo[0] + 6, mo[1] + dd, 10);
        out.door = [mo[0], mo[1], 0]; out.cutS = (x) => gy + hw * 1.15 * FY * 0.9; out.cutN = (x) => gy - hw * 1.15 * FY * 0.9; out.key = gy + hw * 1.15 * FY; }
      else if (t === 'bridge' || t === 'drowned') {
        if (t === 'bridge') { // the troll's bridge: a mossy stone arch leaving the wall toward the field over black water
          const bf = boxFoot(gx - 10, gy, a, 9, 26); prism(Pc, bf, 0, 7, (nx, ny, Ln, Hh, i) => { const base = sideTex('brick', K.stone, 3 + i)(nx, ny, Ln, Hh); if (i !== 1) return base; return (p, q) => { const z = Hh - q, du = p - Ln / 2, rr = Ln * 0.34; if (z < 5.5 && du * du / (rr * rr) + (z * z) / 30 < 1) return z < 1.5 ? [20, 38, 42] : [10, 12, 10]; if (z < 6.5 && du * du / ((rr + 2) * (rr + 2)) + (z * z) / 42 < 1) return sv(RGB(K.light), -0.05); return base(p, q); }; }, topTex('paving', sh(K.stone, 0.06), 3));
          for (const side2 of [0, 2]) { const A = bf[side2], Bp = bf[side2 + 1]; for (let k = 0; k < 9; k += 2) { const m = (u) => [A[0] + (Bp[0] - A[0]) * u, A[1] + (Bp[1] - A[1]) * u], p0 = m(k / 9), p1 = m((k + 1) / 9), cx2 = gx - 10, ix = (cx2 - (p0[0] + p1[0]) / 2) * 0.12, iy = (gy - (p0[1] + p1[1]) / 2) * 0.12;
            prism(Pc, side2 === 0 ? [p0, p1, [p1[0] + ix, p1[1] + iy], [p0[0] + ix, p0[1] + iy]] : [[p0[0] + ix, p0[1] + iy], [p1[0] + ix, p1[1] + iy], p1, p0].reverse(), 7, 10, sideTex('brick', K.stone, 9 + k), topTex('flat', sh(K.stone, 0.16), 3)); } }
          // the ruined gate tower the bridge runs into, its dark arch where the bridge meets it
          stoneHouse((p, z) => (inArch(p, z, dw, dh + 4, false) ? (z < 8 ? [14, 16, 12] : [8, 10, 8]) : inArch(p, z, dw + 3, dh + 6, false) ? sv(RGB(K.light), -0.02) : undefined), false);
          dec(Pc, (P, at) => { for (let k = 0; k < 40; k++) { const u = hsh(k, 1, 7), x = bf[1][0] + (bf[2][0] - bf[1][0]) * u, y = bf[1][1] + (bf[2][1] - bf[1][1]) * u, [sx, sy] = at(x, y, 1 + hsh(k, 2, 7) * 7); P.px(sx, sy, hsh(k, 3, 7) < 0.5 ? '#4a8a30' : '#3a6a26'); }
            const [ex, ey] = at((bf[1][0] + bf[2][0]) / 2, (bf[1][1] + bf[2][1]) / 2, 2); out.troll = [ex, ey]; skull(P, ex - 20, ey + 6, 1.1); });
          { const m = [(bf[1][0] + bf[2][0]) / 2, (bf[1][1] + bf[2][1]) / 2], s = prj(m[0], m[1], 2); fxs.push({ f: ['eyes', s[0] - 4, s[1], s[0] + 3, s[1], 1], ox: 0, oy: 0, ph: gy }); }
          out.door = [bf[0][0], (bf[0][1] + bf[1][1]) / 2, 0]; out.water = { x: (bf[1][0] + bf[2][0]) / 2, y: (bf[1][1] + bf[2][1]) / 2 + 3, rx: 30, ry: 7 }; out.key = Math.max(ft[1][1], ft[2][1], bf[1][1], bf[2][1]); }
        else { // a drowned temple arch: two broken columns before the gate, a cracked lintel tipped across, a black pool
          stoneHouse((p, z) => (inArch(p, z, dw, dh, false) ? [8, 20, 16] : undefined), false);
          const c1 = fpt(hw - dw / 2 - 2, 0), c2 = fpt(hw + dw / 2 + 2, 0), off = [-4, 2];
          prism(Pc, ring(c1[0] + off[0], c1[1] + off[1] * 0.3, 2.8, 8), 0, 30, sideTex('brick', K.stone, 3), topTex('flat', K.light, 3)); prism(Pc, ring(c2[0] + off[0], c2[1] + off[1], 2.8, 8), 0, 22, sideTex('brick', K.stone, 4), topTex('flat', K.light, 3));
          dec(Pc, (P, at) => { const a1 = at(c1[0] + off[0], c1[1], 31), a2 = at(c2[0] + off[0], c2[1] + off[1], 24); P.l(a1[0] - 2, a1[1], a2[0] + 6, a2[1] - 3, 4, sh(K.stone, 0.04)); P.l(a1[0] - 2, a1[1] - 1.5, a2[0] + 6, a2[1] - 4.5, 1, K.light);
            for (let k = 0; k < 30; k++) { const [sx, sy] = at(gx - hw + hsh(k, 1, 5) * hw * 2, gy + (hsh(k, 2, 5) - 0.5) * 18, hsh(k, 3, 5) * 30); P.px(sx, sy, hsh(k, 4, 5) < 0.5 ? '#2e5a3a' : '#4a7a4a'); } });
          glow(...fpt(hw, 8), 18, '120,255,170'); { const s = prj(...fpt(hw, 6)); fxs.push({ f: ['eyes', s[0] - 3, s[1], s[0] + 4, s[1], 1], ox: 0, oy: 0, ph: gy }); }
          out.water = { x: fpt(hw, 0)[0] - 10, y: fpt(hw, 0)[1] + 2, rx: 26, ry: 6 }; }
      }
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
  const castleDims = (lookName, W, H) => { const L = LOOKS[lookName] || LOOKS.hellgate, DY = H - 272, WX = W - 52, WT = 12;
    return { L, K: PAL[L.pal] || PAL.hell, snow: !!L.snow, DY, WX, WT, WCX: WX + WT / 2, GC: Math.round(148 + DY / 2), wallH: WH[L.wall] || 24, X0: WX - 70, Y0: -150, CWd: W + 8 - (WX - 70), CHt: H + 30 + 150 }; };
  // a builder's shapes and dressing are laid out in one step (its faces queued, not filled), then the faces are filled a
  // few thousand pixels per step (piece(): the queue, fill(): the steps); a piece is baked once all its faces are in
  const queued = (f) => { FQ = []; try { const r = f(); return { r, q: FQ }; } finally { FQ = null; } };
  function* fillQ(q) { let a = 0; for (let i = 0; i < q.length; i += 2) { q[i](); a += q[i + 1]; if (a >= 2400 && i + 2 < q.length) { a = 0; yield; } } }
  function* castleSteps(lookName, W, H) {
    const { L, K, snow, WX, WT, WCX, GC, wallH, X0, Y0, CWd, CHt, DY } = castleDims(lookName, W, H);
    {
      const [cv, g] = G.Art.canvas(CWd, CHt), fxs = [], B = builders(L, K, snow, fxs), pieces = [];
      yield; // (setting up is a step of its own: on a fresh page it also pays for compiling the builders)
      const add = (r, back) => { if (!r) return; const c = bake(r.Pc, { seed: Math.round(r.key) + 3 }); pieces.push({ c, x: r.Pc.x0, y: r.Pc.y0, key: r.key, back: !!back }); };
      // the gatehouse straddles the wall line, pushed out toward the field just far enough that its whole front stands
      // clear of the wall: the curtain then runs into its side faces (south: seen, north: behind it), never across its door
      const G0 = queued(() => B.gate(WX - (L.big ? 5 : 4), GC, WX, WT)), gate = G0.r; yield; yield* fillQ(G0.q); yield;
      // the towers: one up the wall, one down it (a third further up on a tall field), standing on the wall line
      const tr = L.big ? 13 : 12, tys = [Math.round(GC - 64 - DY * 0.2), Math.round(GC + 74 + DY * 0.3)];
      if (tys[0] - 70 > 30) tys.unshift(tys[0] - 84);
      const towers = tys.map((ty, i) => ({ ty, type: L.tw[(i + (tys.length > 2 ? 1 : 0)) % 2] || L.tw[0] }));
      // the wall runs between them, each end cut flush against what it meets
      const arcS = (cy, r) => (x) => cy + r * FY * Math.sqrt(Math.max(0, 1 - ((x - WCX) / r) ** 2)) * 0.98;
      const arcN = (cy, r) => (x) => cy - r * FY * Math.sqrt(Math.max(0, 1 - ((x - WCX) / r) ** 2)) * 0.98;
      const stops = [{ cut: null, y: -40 }]; const ends = [];
      for (const tw of towers) if (tw.ty < GC) ends.push({ n: arcN(tw.ty, tr), s: arcS(tw.ty, tr), y: tw.ty });
      ends.push({ n: gate.cutN, s: gate.cutS, y: GC });
      for (const tw of towers) if (tw.ty > GC) ends.push({ n: arcN(tw.ty, tr), s: arcS(tw.ty, tr), y: tw.ty });
      let prevCut = null, prevY = -40;
      // (each piece is a step to rasterise and a step to bake: an idle slice is one or the other)
      for (let i = 0; i < ends.length; i++) { const en = ends[i], Q = queued(() => B.wall(WX, WT, wallH, prevY, en.y, prevCut, en.n, 10 + i)); yield; yield* fillQ(Q.q); yield; add(Q.r); prevCut = en.s; prevY = en.y; yield; }
      { const Q = queued(() => B.wall(WX, WT, wallH, prevY, H + 30, prevCut, null, 20)); yield; yield* fillQ(Q.q); yield; add(Q.r); yield; }
      for (let i = 0; i < towers.length; i++) { const tw = towers[i], Q = queued(() => B.tower(tw.type, WCX, tw.ty, tr, Math.round((TH[tw.type] || 60) * (L.big ? 0.84 : 0.76)), 1 + i)); yield; yield* fillQ(Q.q); yield; add(Q.r); yield; }
      add(gate); yield;
      // the yard behind: the keep (behind the gate, a little north) and the small buildings, turned toward the field too
      const kt = L.keep, kx = W - 22, ky = GC - 30;
      if (kt) { const Q = queued(() => B.tower(kt, kx, ky, L.big ? 17 : 15, Math.round((TH[kt] || 60) * (L.big ? 1.2 : 1.05)), 11, 1.3)); yield; yield* fillQ(Q.q); yield; add(Q.r, true); yield; }
      const wardT = L.ward || [];
      if (wardT.length) for (let y = 40, k = 0; y < H + 20; y += 58 + ((k * 17) % 14), k++) { if (Math.abs(y - ky) < 46) continue; const Q = queued(() => B.ward(wardT[k % wardT.length], W - 20 + (k % 2) * 6, y, 3 + k)); yield; yield* fillQ(Q.q); yield; add(Q.r, true); yield; }
      // paint back to front by the nearest point of each footprint (the yard buildings stand east of the wall line, so
      // they only ever meet a tower's or the gatehouse's edge, and then the nearer one is in front)
      pieces.sort((a, b) => a.key - b.key).forEach((p) => g.drawImage(p.c, p.x - X0, p.y - Y0));
      return { c: cv, fx: fxs, door: gate.door, water: gate.water };
    }
  }
  // the build in progress per key (a prewarm may have started it); run(): finish it now
  const BUILDS = new Map(), ckey = (lookName, STYLE, W, H) => `csc3:${lookName}:${STYLE}:${W}x${H}`;
  const buildOf = (lookName, W, H, k) => { let b = BUILDS.get(k); if (!b) { b = { it: castleSteps(lookName, W, H), res: null }; BUILDS.set(k, b); } return b; };
  // the last few finished pictures (castle and yard) by key, kept here as well: the shared picture cache empties itself
  // when it fills up, which a few fights between the prewarm and the boss could make it do
  const DONE = new Map(), FAILED = new Set();
  const keep = (k, v) => { DONE.delete(k); DONE.set(k, v); while (DONE.size > 4) DONE.delete(DONE.keys().next().value); return v; };
  const finishBuild = (lookName, W, H, k) => { const d = DONE.get(k); if (d) return d; const b = buildOf(lookName, W, H, k); while (!b.res) { const n = b.it.next(); if (n.done) b.res = n.value; } BUILDS.delete(k); return keep(k, b.res); };
  // the yard picture behind the wall (built with the castle in the prewarm too)
  const ykey = (lookName, STYLE, W, H) => `csy3:${lookName}:${STYLE}:${W}x${H}`;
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
  G.SceneryCastle = (T0, E, lookName) => {
    const { W, H, STYLE } = E, { memo, bannerCloth, smoke, flameC } = SA();
    const { L, K, snow, WX, WT, WCX, GC, wallH, X0, Y0, DY } = castleDims(lookName, W, H);
    const built = memo(ckey(lookName, STYLE, W, H), () => finishBuild(lookName, W, H, ckey(lookName, STYLE, W, H)));
    const doorS = prj(...built.door), brz = L.braz ? [[doorS[0] - 10, doorS[1] - 16], [doorS[0] - 4, doorS[1] + 10]] : [];
    const fxDraw = (ctx, f, ox, oy, time, ph) => {
      const kind = f[0];
      if (kind === 'glow') { const a = 0.26 + Math.sin(time * 3 + ph + f[1]) * 0.06 + (Math.sin(time * 17 + ph) > 0.92 ? -0.08 : 0); E.glow(ctx, ox + f[1], oy + f[2], f[3], a, f[4] || K.win);
        ctx.fillStyle = `rgba(${f[4] || K.win},0.85)`; if (f[3] <= 12) ctx.fillRect((ox + f[1] - 1) | 0, (oy + f[2] - 2) | 0, 2, 3); return; }
      if (kind === 'flag') { if (!L.ban) return; const [c0, c1, mk2] = BAN[L.ban]; ctx.fillStyle = '#1a1210'; ctx.fillRect((ox + f[1]) | 0, (oy + f[2] - 12) | 0, 1, 12); bannerCloth(ctx, T0, (ox + f[1]) | 0, (oy + f[2] - 12) | 0, time, c0, c1, mk2, 9, 7); return; }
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
    const draw = (ctx, time) => {
      ctx.drawImage(built.c, X0, Y0);
      for (const q of built.fx) fxDraw(ctx, q.f, q.ox, q.oy, time, q.ph);
      for (const [bx, by] of brz) { ctx.fillStyle = '#2a2228'; ctx.fillRect(bx - 4, by - 10, 8, 3); ctx.fillRect(bx - 1, by - 7, 2, 7); ctx.fillRect(bx - 3, by - 1, 6, 1);
        const green = L.braz === 'g'; E.glow(ctx, bx, by - 12, 22, 0.32, green ? '80,240,150' : '255,150,60'); flameC(ctx, E, bx, by - 10, 0.85, time, by, green ? ['#3ac478', '#8affc0', '#e0fff0'] : null); }
    };
    // the yard behind the wall (paving, rough rock or trodden earth, in the castle's colours), the wall's shadow on the
    // field, the worn track out of the gate toward the field, and per look: water, lava, the Chain Queen's fire pit, wisps
    const yk = ykey(lookName, STYLE, W, H), yard = memo(yk, () => DONE.get(yk) || keep(yk, buildYard(lookName, W, H)));
    const track = memo(`csp3:${lookName}:${STYLE}:${W}x${H}`, () => { const BW = 120, [c, g2] = G.Art.canvas(BW, 36), P = G.Art.pen(g2), dirt = E.dirt || '#6a4a2e';
      g2.globalAlpha = 0.34; for (let s2 = 0; s2 < 28; s2++) { const t = s2 / 27, x = BW - 4 - t * (BW - 12), y = 18 + t * 6 + Math.sin(t * 3.4) * 3; P.e(x, y, 8 - t * 4, 3.4 - t * 1.4, dirt); }
      g2.globalAlpha = 1; return c; });
    const dS = prj(...built.door);
    const back = (ctx, time) => {
      ctx.drawImage(yard, WX + WT - 2, 0);
      ctx.drawImage(track, dS[0] - 116, dS[1] - 20);
      if (built.water) { const w2 = built.water; ctx.fillStyle = '#0e1a1c'; ctx.beginPath(); ctx.ellipse(w2.x, w2.y, w2.rx, w2.ry, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#16302e'; ctx.beginPath(); ctx.ellipse(w2.x - 2, w2.y - 1, w2.rx - 5, w2.ry - 2, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#2e5a5e'; for (let k = 0; k < 6; k++) { const x = w2.x - w2.rx + 8 + k * 8 + Math.sin(time * 1.2 + k) * 1.5; ctx.fillRect(x | 0, (w2.y - 1 + (k % 2)) | 0, 4, 1); } }
      if (L.lava) { ctx.globalAlpha = 0.14 + Math.sin(time * 2) * 0.05; ctx.fillStyle = '#ff5a1a'; ctx.fillRect(WX + WT, 0, 2, H); ctx.globalAlpha = 1; }
      if (L.pit) { const px = dS[0] - 24, py = dS[1] + 14, a = 0.5 + Math.sin(time * 5) * 0.1; // the fire pit before the Chain Queen's gate
        ctx.fillStyle = '#120404'; ctx.beginPath(); ctx.ellipse(px, py, 18, 6, 0, 0, 7); ctx.fill(); ctx.fillStyle = `rgba(255,${(90 + Math.sin(time * 9) * 30) | 0},20,${a})`; ctx.beginPath(); ctx.ellipse(px, py, 14, 4.4, 0, 0, 7); ctx.fill();
        E.glow(ctx, px, py - 4, 36, 0.3, '255,80,20'); for (let k = 0; k < 7; k++) { const q = (time * 0.8 + k / 7) % 1; ctx.fillStyle = q < 0.4 ? '#ffe080' : '#ff6a14'; ctx.globalAlpha = 1 - q; ctx.fillRect((px - 12 + k * 4 + Math.sin(time * 3 + k) * 2) | 0, (py - 2 - q * 24) | 0, 1, 2); } ctx.globalAlpha = 1; }
      if (L.wisp) for (let k = 0; k < 5; k++) { const ph = time * 0.4 + k * 1.3, x = WX - 30 + Math.sin(ph * 0.7 + k) * 14, y = 60 + ((k * 53 + time * 6) % (H - 100)); ctx.globalAlpha = 0.25 + Math.sin(ph * 3) * 0.15; ctx.fillStyle = `rgb(${L.wisp})`; ctx.fillRect(x | 0, y | 0, 2, 2); ctx.globalAlpha = 0.12; ctx.fillRect((x - 1) | 0, (y - 1) | 0, 4, 4); }
      ctx.globalAlpha = 1;
    };
    const gap0 = GC - 12, gap1 = GC + 12;
    if (built.gx == null) { built.gx = WX - 24; try { // how far the gatehouse stands out, read off the picture: its leftmost point near the ground
      const y0 = GC - 30 - Y0, w = WX - X0, h = 40, d = built.c.getContext('2d').getImageData(0, y0, w, h).data; let gx = w;
      for (let y = 0; y < h; y++) for (let x = 0; x < gx; x++) if (d[(y * w + x) * 4 + 3] > 200) { gx = x; break; }
      built.gx = Math.max(WX - 40, X0 + gx); } catch (e) { /* no pixels to read */ } }
    return { pieces: [{ y: GC, draw }], back, wallX: WX, baseAt: (T) => T.frontOf(WX, built.gx, GC - 26, GC + 8),
      solids: [{ x0: WX, x1: WX + 24, h: 400, side: -1, y0: -99, y1: H + 99, gap: [gap0, gap1] }], clear: { x0: WX - 44, y0: 0, y1: H, trees: WX - 34 } };
  };
  // ---------------------------------------------------------------- prewarm
  // While a run is out of battle (map, shop, events), the castle of the current stage's boss is built a step at a time in
  // idle moments, so the boss fight opens with its castle ready instead of stalling to build it. Small steps (each piece
  // is rasterised in one and baked in the next), taken only while the browser reports enough idle time; nothing runs
  // during a fight. Same steps, same order: same pixels.
  const STYLES = ['lush', 'snow', 'ash', 'cobble', 'ice', 'magma', 'hell', 'styx', 'throne'];
  const rIC = (typeof requestIdleCallback === 'function') ? (f) => requestIdleCallback(f, { timeout: 700 }) : (f) => setTimeout(() => f({ timeRemaining: () => 12, didTimeout: false }), 40);
  const upcoming = () => { const RN = G.Run, s = RN && RN.s; if (!s || !s.started || s.inBattle || (G.scene && G.scene.dbg) || !G.sceneFor) return null;
    const st = s.stage | 0, sc = G.sceneFor('boss', null, st); if (!sc || sc.kind !== 'castle' || !LOOKS[sc.look]) return null;
    const W = Math.max(640, Math.round(Math.max(640, Math.ceil(G.W)) / 4) * 4), H = Math.max(272, Math.round(Math.max(272, G.FIELD_H || 272) / 4) * 4);
    return { look: sc.look, W, H, k: ckey(sc.look, STYLES[st] || 'lush', W, H), yk: ykey(sc.look, STYLES[st] || 'lush', W, H) }; };
  let warming = false;
  const warmStep = (dl) => { warming = false; let u = null; try { u = upcoming(); } catch (e) { u = null; }
    const has = (k) => DONE.has(k) || FAILED.has(k);
    if (!u || (has(u.k) && has(u.yk))) { setTimeout(kick, 1500); return; }
    if (dl && !dl.didTimeout && dl.timeRemaining() < 8) { warming = true; rIC(warmStep); return; } // (not idle enough: wait for a quieter moment)
    if (has(u.k)) { try { keep(u.yk, buildYard(u.look, u.W, u.H)); } catch (e) { FAILED.add(u.yk); console.warn('castle prewarm', e); } setTimeout(kick, 1500); return; } // (then the yard behind it, in a slice of its own)
    try { const b = buildOf(u.look, u.W, u.H, u.k), t0 = performance.now(), forced = !dl || dl.didTimeout; // (steps while the slice lasts, ~10 ms at most so a tap is never kept waiting; a forced slice, after a busy spell with no idle time, takes ~3 ms)
      do { const n = b.it.next(); if (n.done) { b.res = n.value; BUILDS.delete(u.k); keep(u.k, b.res); break; } } while (forced ? performance.now() - t0 < 3 : dl.timeRemaining() >= 8 && performance.now() - t0 < 10); }
    catch (e) { BUILDS.delete(u.k); FAILED.add(u.k); console.warn('castle prewarm', e); } // (on any trouble, leave it to the fight)
    warming = true; rIC(warmStep); };
  const kick = () => { if (!warming) { warming = true; rIC(warmStep); } };
  G.castlePrewarm = { kick, ready: (k) => DONE.has(k), upcoming, steps: castleSteps, done: DONE }; // (tests)
  setTimeout(kick, 2500);
  G.CASTLE_LOOKS = Object.keys(LOOKS); // (tests)
})();
