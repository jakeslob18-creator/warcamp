// ===== WARCAMP — illustrations for the '?' events (js/events.js draws the scenes; the characters live here) =====
// Each scene is a 100 x 64 low-res pixel picture (with 16 rows of sky headroom above, y -16..0) shown 3x. The figures
// are painted once per pose into their own small canvases (lit from the top left, with real shading) and stamped into
// the scene, so a frame costs a handful of drawImage calls.
(() => {
  const cache = new Map();
  // a pose sprite: painted once, reused every frame (key it by everything that changes the picture)
  const spr = (key, w, h, paint) => { let c = cache.get(key); if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')); cache.set(key, c); } return c; };
  // ---- pixel primitives (crisp: whole pixels, no antialiasing) ----
  const R = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const P = (g, x, y, col) => R(g, x, y, 1, 1, col);
  const E = (g, cx, cy, rx, ry, col) => { g.fillStyle = col; const r2 = ry * ry + 0.0001; for (let y = -Math.ceil(ry); y <= Math.ceil(ry); y++) { const q = 1 - (y * y) / r2; if (q < 0) continue; const w = rx * Math.sqrt(q); g.fillRect(Math.round(cx - w), Math.round(cy + y), Math.max(1, Math.round(cx + w) - Math.round(cx - w) + 1), 1); } };
  const L = (g, x0, y0, x1, y1, col) => { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; g.fillStyle = col;
    for (let i = 0; i < 400; i++) { g.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } };
  const Q = (g, pts, col) => { let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } g.fillStyle = col;
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) { const yc = y + 0.5, xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
      xs.sort((p, q) => p - q); for (let i = 0; i + 1 < xs.length; i += 2) { const xa = Math.round(xs[i]), xb = Math.round(xs[i + 1]); if (xb > xa) g.fillRect(xa, y, xb - xa, 1); } } };
  // a tapered, rounded limb from (x0,y0) radius r0 to (x1,y1) radius r1, shaded as a cylinder lit from the top left
  const limb = (g, x0, y0, r0, x1, y1, r1, C) => {
    const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
    const pass = (col, dr, ox, oy) => { for (let i = 0; i <= n; i++) { const k = i / n, r = r0 + (r1 - r0) * k + dr; if (r <= 0.2) continue; E(g, x0 + (x1 - x0) * k + ox, y0 + (y1 - y0) * k + oy, r, r, col); } };
    pass(C[3] || C[2], 0.6, 0.3, 0.4); pass(C[2], 0, 0.2, 0.2); pass(C[0], -0.9, -0.4, -0.4); pass(C[1], -Math.max(r0, r1) * 0.62, -Math.max(r0, r1) * 0.38, -Math.max(r0, r1) * 0.38);
  };
  // a rounded muscle (a ball of flesh) with a hot highlight and a shadowed underside
  const bulge = (g, cx, cy, rx, ry, C) => { E(g, cx + 0.5, cy + 0.6, rx + 0.5, ry + 0.5, C[3] || C[2]); E(g, cx, cy, rx, ry, C[2]); E(g, cx - rx * 0.12, cy - ry * 0.14, rx * 0.82, ry * 0.78, C[0]); E(g, cx - rx * 0.34, cy - ry * 0.36, rx * 0.4, ry * 0.32, C[1]); };
  const outline = (g, w, h, col) => { // a 1px dark outline around everything painted so far (keeps figures crisp against busy scenes)
    const d = g.getImageData(0, 0, w, h), a = d.data, o = new Uint8ClampedArray(a); const [r, gg, b] = [parseInt(col.slice(1, 3), 16), parseInt(col.slice(3, 5), 16), parseInt(col.slice(5, 7), 16)];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (a[i + 3]) continue; let n = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h && a[(Y * w + X) * 4 + 3] > 200) n++; } if (n) { o[i] = r; o[i + 1] = gg; o[i + 2] = b; o[i + 3] = 255; } }
    d.data.set(o); g.putImageData(d, 0, 0); };

  // palettes: [base, highlight, shadow, deep shadow]
  const SKIN = { ruddy: ['#d8946a', '#f0b88c', '#b06a48', '#7e4430'], fair: ['#eec8a6', '#fde2c8', '#cc9e7e', '#9a6e56'], tan: ['#c08458', '#dca478', '#94603c', '#6a4028'], olive: ['#7a8a5a', '#98aa72', '#5a6a40', '#3e4a2c'] };

  // =================================================================================================================
  //  THE DRUNK DWARF — Borin Ironbelly, a barrel of a dwarf, arm-wrestling across a tavern table.
  //  pose: sway (-3..3: + leans the hands toward the dwarf's side), out: null | 'win' (dwarf wins) | 'lose' | 'idle'
  // =================================================================================================================
  const BEARD = ['#c8501e', '#ec7c3c', '#943412', '#62200a'], IRON = ['#6c6c76', '#a2a2ae', '#46464e', '#2c2c32'], TUNIC = ['#5a3a7c', '#7c5aa2', '#3c2456', '#26163a'];
  const LEATH = ['#7a4a24', '#a06a3a', '#56321a', '#3a200e'], SLEEVE = ['#36569a', '#5a7cc4', '#22386a', '#142246'], STEEL = ['#8c8e9a', '#c8cad4', '#5e606c', '#3a3c46'];
  const dwarfFig = (sway, out) => spr(`dwarf:${sway}:${out}`, 100, 80, (g) => {
    g.translate(0, 16); // paint in scene coordinates (y -16..64)
    const S = SKIN.ruddy, grim = out === 'lose' || (!out && Math.abs(sway) >= 2); // straining (or being beaten): teeth gritted
    // ---- the dwarf himself, behind the table: a barrel chest, shoulders like a yoke, a head set straight on them ----
    const bx = 68; // his centre line
    Q(g, [[bx - 15, 47], [bx - 15, 31], [bx - 10, 25], [bx + 10, 25], [bx + 15, 31], [bx + 15, 47]], TUNIC[2]); // the tunic's bulk
    Q(g, [[bx - 14, 46], [bx - 14, 31], [bx - 9, 26], [bx + 6, 26], [bx + 4, 46]], TUNIC[0]); Q(g, [[bx - 13, 40], [bx - 13, 31], [bx - 9, 27], [bx - 4, 27], [bx - 7, 40]], TUNIC[1]); // lit side
    R(g, bx - 15, 41, 30, 3, LEATH[2]); R(g, bx - 15, 41, 30, 1, LEATH[1]); R(g, bx - 3, 40, 6, 5, '#c8a040'); R(g, bx - 2, 41, 4, 3, LEATH[3]); P(g, bx - 3, 40, '#f0d070'); // the belt and its great buckle
    L(g, bx - 12, 27, bx + 2, 41, LEATH[0]); L(g, bx - 11, 27, bx + 3, 41, LEATH[2]); // a baldric across the chest
    // the neck: thick as a tree stump, straight into the shoulders (the beard covers its front)
    R(g, bx - 5, 20, 10, 7, S[2]); R(g, bx - 5, 20, 4, 6, S[0]);
    // traps and deltoids: round, heavy, lit on top
    bulge(g, bx - 11, 28, 5.5, 4.2, S); bulge(g, bx + 11, 28, 5.5, 4.2, S); E(g, bx - 7, 25, 4, 2, S[0]); E(g, bx + 7, 25, 4, 2, S[2]);
    // ---- the head: a broad face under an iron cap, a nose like a potato, brows like hedges ----
    const hy = 15, look = -1; // he glares across at his opponent (to the left)
    E(g, bx, hy + 1, 6.5, 6, S[2]); E(g, bx - 0.5, hy, 6, 5.5, S[0]); E(g, bx - 2.5, hy - 2, 3, 2.5, S[1]); // face
    E(g, bx - 7, hy + 1, 1.5, 2.2, S[2]); P(g, bx - 7, hy + 1, S[3]); E(g, bx + 6.5, hy + 1, 1.5, 2.2, S[2]); // ears
    // the iron cap: a riveted dome with a brow band and a nose guard
    E(g, bx, hy - 5, 7.2, 4.5, IRON[2]); E(g, bx - 0.4, hy - 5.4, 6.6, 4, IRON[0]); E(g, bx - 3, hy - 7, 3, 1.6, IRON[1]); R(g, bx - 7, hy - 3, 14, 2, IRON[2]); R(g, bx - 7, hy - 3, 14, 1, IRON[1]);
    for (const rx of [-5, -1, 3]) P(g, bx + rx, hy - 2, '#d8d8e0');
    R(g, bx - 1 + look, hy - 2, 2, 4, IRON[2]); P(g, bx - 1 + look, hy - 2, IRON[1]);
    // brows, eyes, nose, cheeks
    R(g, bx - 5, hy - 1, 4, 1, BEARD[3]); R(g, bx + 1, hy - 1, 4, 1, BEARD[3]); if (grim) { P(g, bx - 2, hy, BEARD[3]); P(g, bx + 1, hy, BEARD[3]); }
    if (out === 'win') { R(g, bx - 4, hy + 1, 2, 1, '#2a1410'); R(g, bx + 2, hy + 1, 2, 1, '#2a1410'); } // eyes squeezed shut with laughter
    else { P(g, bx - 4 + look, hy + 1, '#fff6e8'); P(g, bx - 3 + look, hy + 1, '#1a1010'); P(g, bx + 2 + look, hy + 1, '#fff6e8'); P(g, bx + 3 + look, hy + 1, '#1a1010'); }
    E(g, bx + look * 0.5, hy + 3, 2, 1.6, S[2]); E(g, bx - 0.5 + look * 0.5, hy + 2.6, 1.5, 1.2, '#e8907a'); P(g, bx - 1 + look, hy + 2, '#ffd0b0'); // the nose, red with drink
    E(g, bx - 4, hy + 3, 1.2, 0.8, '#e8806a'); E(g, bx + 4, hy + 3, 1.2, 0.8, '#d0705a'); // flushed cheeks
    // ---- the beard: a great red mass parted into two braids bound with brass rings ----
    Q(g, [[bx - 6, hy + 3], [bx + 6, hy + 3], [bx + 7, hy + 9], [bx + 4, hy + 14], [bx - 4, hy + 14], [bx - 7, hy + 9]], BEARD[2]);
    Q(g, [[bx - 6, hy + 3], [bx + 4, hy + 3], [bx + 5, hy + 9], [bx + 2, hy + 13], [bx - 4, hy + 13], [bx - 6, hy + 9]], BEARD[0]);
    for (let i = 0; i < 5; i++) L(g, bx - 4 + i * 2, hy + 5, bx - 4 + i * 2 + (i < 2 ? -1 : 1), hy + 12, i % 2 ? BEARD[1] : BEARD[2]); // strands
    if (out === 'win') { R(g, bx - 3, hy + 5, 6, 2, '#3a1010'); R(g, bx - 2, hy + 5, 4, 1, '#f4ece0'); } // a roaring laugh
    else if (grim) { R(g, bx - 3, hy + 5, 6, 2, '#f4ece0'); L(g, bx - 3, hy + 6, bx + 2, hy + 6, '#8a6a5a'); } // gritted teeth
    else { R(g, bx - 2, hy + 5, 5, 1, '#5a2010'); } // a sly grin under the moustache
    Q(g, [[bx - 6, hy + 3], [bx - 1, hy + 4], [bx - 8, hy + 7]], BEARD[1]); Q(g, [[bx + 6, hy + 3], [bx + 1, hy + 4], [bx + 8, hy + 7]], BEARD[0]); // moustache wings
    for (const [ox, dir] of [[-3, -1], [3, 1]]) { // two braids
      for (let k = 0; k < 4; k++) { const yy = hy + 14 + k * 3, xx = bx + ox + dir * (k * 0.4); E(g, xx, yy, 1.8, 1.6, k % 2 ? BEARD[2] : BEARD[0]); P(g, xx - 1, yy - 1, BEARD[1]); }
      R(g, bx + ox - 2 + dir * 1.5, hy + 25, 4, 2, '#c8a040'); P(g, bx + ox - 2 + dir * 1.5, hy + 25, '#f8e090'); P(g, bx + ox + dir * 1.6, hy + 28, BEARD[2]); }
    // ---- his left arm (our right): resting on the table round his tankard ----
    limb(g, bx + 14, 30, 4.6, bx + 17, 44, 4.0, S); bulge(g, bx + 13.5, 35, 3.6, 4.8, S); // upper arm with its bicep
    limb(g, bx + 17, 45, 3.8, bx + 24, 47, 3.2, S); R(g, bx + 18, 43, 5, 5, LEATH[0]); R(g, bx + 18, 43, 5, 1, LEATH[1]); P(g, bx + 19, 45, '#d8c070'); P(g, bx + 21, 45, '#d8c070'); // bracer
    // the tankard: a pewter-banded oak mug, foam spilling
    const tx = bx + 22; R(g, tx, 34, 7, 11, LEATH[2]); R(g, tx, 34, 3, 11, LEATH[0]); R(g, tx, 36, 7, 1, IRON[1]); R(g, tx, 42, 7, 1, IRON[1]); R(g, tx + 7, 37, 2, 1, LEATH[2]); R(g, tx + 8, 37, 1, 5, LEATH[2]); R(g, tx + 7, 41, 2, 1, LEATH[2]);
    E(g, tx + 3.5, 33.5, 4, 1.6, '#f4f0e8'); P(g, tx + 1, 32, '#ffffff'); P(g, tx + 6, 35, '#f4f0e8'); P(g, tx + 6, 36, '#e8e0d0');
    E(g, bx + 25, 46, 3, 2.3, S[0]); E(g, bx + 24.4, 45.4, 1.6, 1.2, S[1]); // his fist round the mug
    // ---- the tavern table (in front of the bodies, under the wrestling arms) ----
    E(g, 53, 51, 42, 6.5, '#3a2414'); E(g, 53, 50, 41, 6, '#7a5030'); E(g, 50, 49, 34, 4.2, '#8a5e38'); E(g, 42, 48, 18, 2.2, '#9e7044'); // the top, lit at the back left
    for (const [x0, x1, yy] of [[18, 44, 50], [56, 86, 51], [26, 60, 52], [64, 88, 49]]) L(g, x0, yy, x1, yy, '#6a4428'); // grain
    Q(g, [[13, 52], [93, 52], [91, 64], [15, 64]], '#4a2e18'); R(g, 13, 52, 80, 1, '#2a180c'); for (const xx of [26, 53, 80]) R(g, xx, 53, 1, 11, '#3a2212'); // the apron
    E(g, 74, 52, 1.6, 0.8, '#5a3a20'); E(g, 26, 50, 2.6, 1, '#6a4428'); // a knot, a spilled-ale stain
    // ---- the wrestling arms: elbows planted on the table, forearms locked, hands clenched together ----
    const cx = 39 + sway, cy = out === 'win' ? 47 : out === 'lose' ? 47 : 28 + Math.abs(sway) * 0.35; // the clasp, high over the table
    const dEl = [42, 48], oEl = [27, 48]; // elbows: his out to the left of his shoulder (the arm opens in a V), the champion's across from it
    let dHand = [cx + 1, cy], oHand = [cx - 2, cy];
    if (out === 'win') { dHand = [22, 46]; oHand = [20, 46]; } // the dwarf slams the champion's hand to the table (on the champion's side)
    if (out === 'lose') { dHand = [58, 46]; oHand = [56, 46]; }
    // the champion's arm, in from the left: a blue sleeve, a steel vambrace, a bare fist
    limb(g, -4, 36, 6, 10, 43, 5.2, SLEEVE); limb(g, 10, 43, 5.2, oEl[0], oEl[1], 4.4, SLEEVE); E(g, oEl[0], oEl[1] + 0.5, 4.2, 2.4, SLEEVE[2]); // upper arm onto the table
    limb(g, oEl[0], oEl[1] - 1, 4.0, oHand[0] - 1, oHand[1] + 4, 3.4, STEEL); for (let k = 1; k < 4; k++) { const fx = oEl[0] + (oHand[0] - 1 - oEl[0]) * k / 4, fy = oEl[1] - 1 + (oHand[1] + 4 - oEl[1] + 1) * k / 4; P(g, fx - 2, fy, STEEL[1]); }
    // the dwarf's wrestling arm: a deltoid like a cannonball, a bicep swollen with the strain, a studded bracer
    const sh = [bx - 13, 29]; // his right shoulder (our left)
    limb(g, sh[0], sh[1], 5.6, dEl[0] + 1, dEl[1] - 2, 4.4, S); // upper arm, slanting down to the elbow on the table
    bulge(g, sh[0] + 0.5, sh[1] + 0.5, 5.4, 4.8, S); // the deltoid, round as a cannonball
    { const q = 0.48, bxp = sh[0] + (dEl[0] + 1 - sh[0]) * q - 1.6, byp = sh[1] + (dEl[1] - 2 - sh[1]) * q - 1.2, bul = out === 'lose' ? 3.8 : 4.8 + Math.abs(sway) * 0.22;
      bulge(g, bxp, byp, bul + 0.6, bul, S); // the bicep, swollen with the strain (it faces up into the crook of the arm)
      if (out !== 'lose') { L(g, bxp - 2, byp - 2, bxp + 2, byp + 2, S[3]); P(g, bxp - 3, byp - 1, S[3]); } } // a vein standing out
    // a tattooed band round the upper arm: blue knotwork
    { const tx = sh[0] + (dEl[0] + 1 - sh[0]) * 0.72, ty = sh[1] + (dEl[1] - 2 - sh[1]) * 0.72; L(g, tx - 3, ty - 2, tx + 1, ty + 2, '#2e4a8a'); L(g, tx - 2, ty - 3, tx + 2, ty + 1, '#2e4a8a'); P(g, tx - 1, ty, '#5a7ac8'); }
    E(g, dEl[0], dEl[1] + 0.5, 4.4, 2.4, S[3]); // the elbow ground into the wood
    limb(g, dEl[0], dEl[1] - 1, 4.4, dHand[0] + 1, dHand[1] + 4, 3.6, S); // forearm, thick as a ham
    { const a0 = 0.5, a1 = 0.82, f = (q) => [dEl[0] + (dHand[0] + 1 - dEl[0]) * q, dEl[1] - 1 + (dHand[1] + 4 - dEl[1] + 1) * q], [x0, y0] = f(a0), [x1, y1] = f(a1);
      limb(g, x0, y0, 4.0, x1, y1, 3.8, LEATH); const [mx, my] = f((a0 + a1) / 2); P(g, mx - 2, my, '#f0d070'); P(g, mx + 1, my - 1, '#f0d070'); const [sx2, sy2] = f(a0 + 0.04); L(g, sx2 - 3, sy2, sx2 + 3, sy2, LEATH[3]); } // the bracer: studded leather at the wrist
    // the hands, locked: two fists in one knot, knuckles white
    E(g, (dHand[0] + oHand[0]) / 2 + 0.5, dHand[1] + 1, 5, 4, S[3]); E(g, dHand[0] + 1, dHand[1], 3.6, 3.4, S[0]); E(g, oHand[0] - 1, oHand[1] + 0.5, 3.4, 3.2, SKIN.fair[0]);
    E(g, oHand[0] - 2, oHand[1] - 1, 1.6, 1.2, SKIN.fair[1]); E(g, dHand[0], dHand[1] - 1.5, 1.8, 1.2, S[1]);
    for (let k = 0; k < 3; k++) P(g, dHand[0] - 1 + k * 1.3, dHand[1] - 2.6, out ? S[1] : '#fff0e0'); // knuckles
    L(g, oHand[0] + 1, oHand[1] - 2, oHand[0] + 1, oHand[1] + 2, SKIN.fair[2]);
    outline(g, 100, 80, '#1a0e0a');
  });

  // the whole dwarf scene (the wall and lighting stay in js/events.js): t animates the strain; res: the outcome
  const dwarf = (g, t, x, res) => {
    let sway = 0, out = null;
    if (res) out = res.good ? 'lose' : res.bad ? 'win' : 'idle'; // (res.good: the player's champion won, so the dwarf lost)
    else { const s = Math.sin(t * 1.25) * 2.2 + Math.sin(t * 3.1) * 0.8; sway = Math.max(-3, Math.min(3, Math.round(s))); }
    if (out === 'idle') sway = 0;
    g.drawImage(dwarfFig(sway, out === 'idle' ? null : out), 0, -16);
    if (!res) { // sweat flies off his brow when the strain peaks
      const ph = (t * 1.6) % 1; if (Math.abs(sway) >= 2 && ph < 0.6) { P(g, 72 + ph * 6, 10 + ph * 8, '#bfe8ff'); P(g, 55 - ph * 5, 11 + ph * 7, '#bfe8ff'); }
      if (Math.abs(sway) >= 2) for (let k = 0; k < 3; k++) P(g, 44 + sway + (k - 1) * 4, 25 - k % 2, '#fff6c0'); } // strain marks over the fists
  };

  // =================================================================================================================
  //  STANDING ROBED FIGURE — the base for the healer, the trader, the plague doctor (each adds their own gear on top)
  //  sprite 32 x 44, feet at (16, 43). o: { skin[4], robe[4], trim, hem }
  // =================================================================================================================
  const robeBody = (g, o) => { const cx = 16, R0 = o.robe;
    Q(g, [[cx - 6, 17], [cx + 6, 17], [cx + 10, 42], [cx - 10, 42]], R0[3]); Q(g, [[cx - 6, 17], [cx + 5, 17], [cx + 9, 41], [cx - 9, 41]], R0[2]);
    Q(g, [[cx - 6, 17], [cx + 2, 17], [cx + 3, 41], [cx - 9, 41]], R0[0]); Q(g, [[cx - 5, 18], [cx - 2, 18], [cx - 4, 41], [cx - 8, 41]], R0[1]); // lit left
    for (const [x0, x1] of [[cx - 3, cx - 5], [cx + 1, cx + 2], [cx + 5, cx + 7]]) L(g, x0, 24, x1, 40, R0[2]); // folds
    if (o.hem) { R(g, cx - 10, 40, 20, 2, o.hem); for (let x = cx - 9; x < cx + 9; x += 3) P(g, x, 40, o.trim || '#ffd23a'); }
    R(g, cx - 4, 42, 3, 1, '#2a1e16'); R(g, cx + 2, 42, 3, 1, '#2a1e16'); }; // shoes peeking out
  const face = (g, cx, cy, S, o = {}) => { // a small face (8 x 9): S skin palette; o: { look, smile, beard, brow, eyes }
    E(g, cx + 0.3, cy + 0.5, 3.6, 4.2, S[2]); E(g, cx, cy, 3.4, 4, S[0]); E(g, cx - 1.4, cy - 1.6, 1.6, 1.4, S[1]);
    const lk = o.look || 0; P(g, cx - 2 + lk, cy - 0.5, o.eyes || '#1a1014'); P(g, cx + 1 + lk, cy - 0.5, o.eyes || '#1a1014');
    if (o.brow) { R(g, cx - 3 + lk, cy - 2, 2, 1, o.brow); R(g, cx + 1 + lk, cy - 2, 2, 1, o.brow); }
    P(g, cx + lk * 0.5, cy + 1, S[2]); // nose
    if (o.smile) { P(g, cx - 1, cy + 2.4, S[3]); P(g, cx + 1, cy + 2.4, S[3]); P(g, cx, cy + 2.8, S[3]); } else P(g, cx, cy + 2.6, S[3]);
    if (o.cheeks) { P(g, cx - 2.6, cy + 1.2, o.cheeks); P(g, cx + 2.4, cy + 1.2, o.cheeks); } };

  // ---- Sister Maren, the wandering healer: white robes, a green hood and scapular, a lantern-staff, a satchel of herbs ----
  const GREEN = ['#2e7a46', '#4aa062', '#1e5430', '#123a20'], WHITE = ['#e8e4d8', '#fbf8f0', '#c8c0aa', '#9a927e'];
  const healerFig = () => spr('healer', 32, 44, (g) => { const cx = 16, S = SKIN.fair;
    robeBody(g, { robe: WHITE });
    Q(g, [[cx - 2, 17], [cx + 2, 17], [cx + 3, 41], [cx - 3, 41]], GREEN[0]); L(g, cx - 2, 18, cx - 3, 40, GREEN[1]); R(g, cx - 1, 29, 2, 3, '#d8c070'); P(g, cx, 30, '#fff6c0'); // the scapular with a brass leaf clasp
    R(g, cx - 7, 25, 14, 2, '#b08850'); R(g, cx - 7, 25, 14, 1, '#d0aa70'); L(g, cx - 4, 27, cx - 5, 33, '#b08850'); // rope belt and its tail
    // satchel on her left hip, its strap across the chest
    L(g, cx + 5, 17, cx - 6, 27, '#6a4a2a'); R(g, cx - 11, 27, 7, 6, '#7a5232'); R(g, cx - 11, 27, 7, 1, '#9a7048'); R(g, cx - 11, 29, 7, 1, '#5a3a22'); P(g, cx - 8, 30, '#d8c070');
    P(g, cx - 10, 26, '#4a9a4a'); P(g, cx - 9, 25, '#4a9a4a'); P(g, cx - 7, 26, '#c84a6a'); // herbs poking out
    // the lantern-staff in her right hand (our right)
    R(g, cx + 9, 6, 2, 37, '#6a4a2a'); R(g, cx + 9, 6, 1, 37, '#8a6a42'); for (const yy of [14, 22, 33]) P(g, cx + 10, yy, '#4a2e18'); // gnarled wood
    R(g, cx + 6, 4, 7, 1, '#4a3a2a'); R(g, cx + 7, 0, 5, 4, '#3a3a42'); R(g, cx + 8, 1, 3, 3, '#ffd86a'); P(g, cx + 9, 1, '#fff6c0'); R(g, cx + 7, 0, 5, 1, '#5a5a62'); // the lantern
    // sleeves and hands: one on the staff, one resting on the satchel
    limb(g, cx + 5, 18, 2.6, cx + 8, 26, 2.2, WHITE); E(g, cx + 9, 26, 1.8, 1.6, S[0]); P(g, cx + 8, 25, S[1]);
    limb(g, cx - 5, 18, 2.6, cx - 7, 25, 2.2, WHITE); E(g, cx - 7.5, 26, 1.6, 1.4, S[0]);
    // the hood: deep green, framing a kind face and a wisp of auburn hair
    E(g, cx, 9, 6.4, 7.6, GREEN[3]); E(g, cx - 0.4, 8.6, 6, 7.2, GREEN[0]); E(g, cx - 2.4, 5.6, 2.6, 2.6, GREEN[1]); Q(g, [[cx - 6, 12], [cx + 6, 12], [cx + 7, 19], [cx - 7, 19]], GREEN[0]); L(g, cx - 6, 13, cx - 7, 18, GREEN[1]); L(g, cx + 6, 13, cx + 7, 19, GREEN[2]);
    E(g, cx, 10, 4.2, 5, '#24301e'); // the hood's shadowed opening
    face(g, cx, 10.5, S, { smile: true, cheeks: '#e8a08a', eyes: '#2a4a2a' }); L(g, cx - 3, 7, cx - 4, 12, '#a0502a'); P(g, cx + 3, 8, '#a0502a'); // auburn hair
    outline(g, 32, 44, '#140e10'); });
  const healer = (g, t) => { E(g, 66, 58.5, 9, 1.6, 'rgba(0,0,0,0.3)'); g.drawImage(healerFig(), 66 - 16, 58 - 43); };
  healer.lantern = [75, 16]; // (scene coords of the lantern, for the glow and the motes)

  // ---- the deserter: a worn-out soldier slumped on a rock, helm off, arm bandaged, sword planted in the dirt ----
  const MAIL = ['#7a7c86', '#a4a6b0', '#565862', '#383a42'], TABARD = ['#8a3a2e', '#aa5a44', '#62261e', '#421810'];
  const deserterFig = () => spr('deserter', 36, 34, (g) => { const S = SKIN.tan;
    // the rock under him
    E(g, 15, 30, 10, 4, '#4a4a52'); E(g, 14, 29, 9, 3.4, '#6a6a72'); E(g, 11, 28, 5, 1.6, '#84848c'); P(g, 19, 31, '#3a3a42');
    // legs: the near thigh forward to the knee, the shin down to a scuffed boot
    limb(g, 13, 25, 3.4, 21, 24, 3.0, ['#5a4a3a', '#7a6a52', '#3e3226', '#2a2018']); limb(g, 21, 24, 2.8, 22, 31, 2.4, ['#5a4a3a', '#7a6a52', '#3e3226', '#2a2018']);
    R(g, 20, 30, 6, 3, '#3a2a1e'); R(g, 20, 30, 5, 1, '#5a4434'); P(g, 25, 32, '#2a1e14'); // boot
    limb(g, 11, 25, 3.0, 16, 26, 2.6, ['#4e4034', '#6a5a46', '#362a20', '#241a12']); R(g, 15, 28, 4, 3, '#30241a'); // the far leg, tucked
    // the torso, hunched forward: mail shirt under a torn, faded tabard
    Q(g, [[9, 26], [17, 26], [19, 12], [11, 11]], MAIL[2]); Q(g, [[10, 26], [16, 26], [18, 13], [11, 12]], MAIL[0]); for (let y = 13; y < 26; y += 2) L(g, 11, y, 17, y - 1, MAIL[2]); // mail rings
    Q(g, [[11, 13], [17, 14], [16, 27], [12, 27]], TABARD[0]); Q(g, [[11, 13], [13, 13], [13, 27], [12, 27]], TABARD[1]); Q(g, [[12, 24], [14, 27], [16, 24], [16, 27], [12, 27]], '#3a3a42'); // tabard, the hem torn
    P(g, 14, 18, '#d8c070'); P(g, 15, 19, '#d8c070'); P(g, 13, 19, '#9a8a50'); // what's left of a stitched badge
    R(g, 10, 24, 8, 2, '#4a3220'); P(g, 13, 24, '#a08a50'); // belt
    // the head, bowed: tousled hair, a stubbled jaw, a bruise
    const hx = 19, hy = 8; E(g, hx, hy + 0.5, 3.8, 4, S[2]); E(g, hx - 0.2, hy, 3.5, 3.6, S[0]); E(g, hx - 1, hy - 1.5, 1.4, 1.2, S[1]);
    Q(g, [[hx - 4, hy - 1], [hx - 3, hy - 4], [hx + 1, hy - 5], [hx + 4, hy - 3], [hx + 3, hy - 1], [hx, hy - 2]], '#4a3020'); P(g, hx - 4, hy, '#4a3020'); P(g, hx + 2, hy - 4, '#6a4a30'); // hair
    P(g, hx + 1, hy + 0.5, '#1a1014'); P(g, hx + 2.6, hy + 0.5, '#1a1014'); R(g, hx + 1, hy - 0.5, 2, 1, '#3a2a1e'); // eyes downcast under a heavy brow
    for (const [dx, dy] of [[0, 3], [1, 3], [2, 2], [-1, 2], [3, 3]]) P(g, hx + dx, hy + dy, '#5a4a3a'); // stubble
    P(g, hx - 2, hy, '#7a5a6a'); P(g, hx - 2, hy + 1, '#8a6a7a'); // a bruise
    // the arms: elbows on the knee, a bandaged forearm, hands hanging
    limb(g, 17, 13, 2.6, 20, 21, 2.3, MAIL); limb(g, 20, 21, 2.2, 24, 20, 2.0, S); for (const xx of [21, 23]) { R(g, xx, 19, 1, 3, '#e8e4d8'); } P(g, 22, 20, '#e8e4d8'); P(g, 22, 19, '#b03a2a'); // bandage, a blood spot
    E(g, 25, 20.5, 1.6, 1.4, S[0]);
    outline(g, 36, 34, '#140e0a'); });
  const deserter = (g, t) => { g.drawImage(deserterFig(), 50 - 15, 58 - 31);
    // his sword, planted point-first beside him; his dented helm in the dust
    R(g, 63, 44, 1, 14, '#c8cad4'); R(g, 64, 44, 1, 14, '#8a8c96'); P(g, 63, 50, '#5a5c66'); R(g, 61, 43, 5, 1, '#7a5a3a'); R(g, 63, 40, 1, 3, '#5a3a22'); P(g, 63, 39, '#d8c070');
    E(g, 41, 59, 3, 1.5, '#5a5c66'); E(g, 41, 58, 2.6, 1.6, '#8a8c96'); P(g, 40, 57, '#c8cad4'); P(g, 43, 59, '#3a3c46'); };

  // ---- Mirza the collector: a turbaned gem merchant in a gold-trimmed coat, holding up a stone to the light ----
  const COAT = ['#2e4e8a', '#4a6eb0', '#1e3462', '#122042'];
  const traderFig = () => spr('trader', 32, 44, (g) => { const cx = 16, S = SKIN.tan;
    robeBody(g, { robe: COAT, hem: '#b08830', trim: '#f0d070' });
    L(g, cx, 18, cx, 40, '#b08830'); for (let y = 20; y < 40; y += 4) P(g, cx + 1, y, '#f0d070'); // the coat's gold placket
    R(g, cx - 7, 25, 14, 3, '#a8302a'); R(g, cx - 7, 25, 14, 1, '#c84a3a'); L(g, cx + 3, 28, cx + 5, 33, '#a8302a'); // a red sash
    // left hand on his hip (our left), right hand raised holding up a gem
    limb(g, cx - 5, 18, 2.6, cx - 9, 23, 2.3, COAT); limb(g, cx - 9, 23, 2.2, cx - 6, 26, 2.0, COAT); E(g, cx - 6, 26, 1.6, 1.4, S[0]);
    limb(g, cx + 5, 18, 2.6, cx + 9, 14, 2.3, COAT); limb(g, cx + 9, 14, 2.2, cx + 10, 7, 2.0, COAT); E(g, cx + 10, 6, 1.8, 1.6, S[0]); P(g, cx + 9, 6, '#ffd23a'); // the raised hand, a gold ring
    // the head: a cream turban with a ruby, a dark, sharp beard, shrewd eyes
    face(g, cx, 10, S, { smile: true, brow: '#1a1210', look: 1 });
    Q(g, [[cx - 3, 12], [cx + 3, 12], [cx + 2, 17], [cx, 19], [cx - 2, 17]], '#2a1e16'); P(g, cx, 18, '#4a3a2a'); R(g, cx - 2, 12, 4, 1, '#3a2a1e'); // beard and moustache
    E(g, cx, 5, 5.6, 3.8, '#c8b48e'); E(g, cx - 0.4, 4.6, 5.2, 3.4, '#e8d8b0'); for (let k = -4; k <= 4; k += 2) L(g, cx + k, 2, cx + k + 2, 7, '#c8b48e'); E(g, cx - 2, 3, 2, 1, '#fff4dc'); // the turban's folds
    E(g, cx, 4, 1.3, 1.3, '#b0202a'); P(g, cx - 1, 3, '#ff8a8a'); R(g, cx, 0, 1, 2, '#e8d8b0'); P(g, cx, 0, '#f0f0ff'); // a ruby and a plume tip
    outline(g, 32, 44, '#120c0a'); });
  const trader = (g, t) => { E(g, 80, 56.5, 8, 1.4, 'rgba(0,0,0,0.3)'); g.drawImage(traderFig(), 80 - 16, 56 - 43);
    const gx = 90, gy = 18, gc = ['#4cc05a', '#3d8bff', '#b04dff', '#ffc531'][((t * 0.5) | 0) % 4]; Q(g, [[gx, gy - 2], [gx + 2, gy], [gx, gy + 2], [gx - 2, gy]], gc); P(g, gx - 1, gy - 1, '#ffffff'); // the stone he holds up, catching the light
    if (Math.sin(t * 4) > 0.5) { P(g, gx, gy - 4, '#fff6c0'); P(g, gx + 3, gy - 1, '#fff6c0'); P(g, gx - 3, gy + 1, '#fff6c0'); } };

  // ---- the ferryman far below: a hooded figure with a pole, a lantern on his raft ----
  const ferryFig = () => spr('ferry', 22, 20, (g) => {
    R(g, 2, 15, 18, 3, '#5a3a22'); R(g, 2, 15, 18, 1, '#8a6038'); for (const xx of [6, 11, 16]) R(g, xx, 15, 1, 3, '#3a2414'); // the raft's logs
    Q(g, [[7, 15], [8, 7], [12, 6], [13, 15]], '#3a3a46'); Q(g, [[7, 15], [8, 7], [10, 6], [9, 15]], '#54546a'); // cloak
    E(g, 10, 5, 2.4, 2.6, '#2a2a36'); E(g, 10.6, 5.4, 1.3, 1.5, '#0e0e14'); P(g, 11, 5, '#ffd86a'); // hood, a glint of an eye
    L(g, 16, 2, 13, 19, '#8a6a42'); L(g, 17, 2, 14, 19, '#6a4a2a'); E(g, 13, 10, 1.2, 1, '#c8a080'); // the pole in his hands
    R(g, 3, 12, 3, 3, '#3a3a42'); P(g, 4, 13, '#ffd86a'); // a lantern on the raft
    outline(g, 22, 20, '#0e1420'); });
  const ferry = (g, t) => { const bob = Math.sin(t * 2) > 0 ? 0 : 1; g.drawImage(ferryFig(), 39, 42 + bob); };

  // ---- the plague doctor: beaked mask, wide hat, waxed coat, a lantern of green fire ----
  const BLACK = ['#2a2630', '#44404e', '#1a1620', '#0e0c12'];
  const doctorFig = () => spr('doctor', 32, 46, (g) => { const cx = 16;
    Q(g, [[cx - 6, 18], [cx + 6, 18], [cx + 11, 45], [cx - 11, 45]], BLACK[3]); Q(g, [[cx - 6, 18], [cx + 5, 18], [cx + 10, 44], [cx - 10, 44]], BLACK[0]); Q(g, [[cx - 5, 19], [cx - 1, 19], [cx - 4, 44], [cx - 9, 44]], BLACK[1]); // the waxed coat
    for (const [x0, x1] of [[cx + 1, cx + 3], [cx + 5, cx + 8]]) L(g, x0, 24, x1, 43, BLACK[2]); R(g, cx - 6, 28, 12, 2, '#4a3220'); P(g, cx - 1, 28, '#a08a50'); // folds, belt
    R(g, cx - 4, 44, 3, 2, '#1a1410'); R(g, cx + 2, 44, 3, 2, '#1a1410');
    // the cane and the lantern
    L(g, cx - 10, 22, cx - 12, 45, '#5a3a22'); E(g, cx - 10, 21, 1.2, 1, '#c8a040');
    limb(g, cx - 5, 19, 2.6, cx - 9, 23, 2.2, BLACK); E(g, cx - 9.5, 23, 1.6, 1.4, '#3a3226'); // gloved hand on the cane
    limb(g, cx + 5, 19, 2.6, cx + 10, 26, 2.2, BLACK); E(g, cx + 10.5, 27, 1.6, 1.4, '#3a3226'); L(g, cx + 11, 27, cx + 11, 30, '#3a3a42');
    R(g, cx + 9, 30, 5, 6, '#2a2a32'); R(g, cx + 10, 31, 3, 4, '#8aff6a'); P(g, cx + 11, 32, '#e8ffd8'); R(g, cx + 9, 30, 5, 1, '#5a5a62'); // the green-fire lantern
    // the head: a pale leather beak mask with glass eyes, under a wide-brimmed hat
    E(g, cx, 11, 4.2, 4.4, '#d8cdb4'); E(g, cx - 0.6, 10.4, 3.4, 3.4, '#ece4d0'); Q(g, [[cx + 2, 10], [cx + 13, 15], [cx + 2, 14]], '#c8bc9e'); Q(g, [[cx + 2, 10], [cx + 13, 15], [cx + 3, 12]], '#e0d6bc'); L(g, cx + 3, 14, cx + 12, 15, '#9a8e74'); // the beak
    E(g, cx + 1, 9.5, 1.6, 1.4, '#1a1a1e'); P(g, cx + 0.6, 9, '#a8e0c8'); E(g, cx - 2.4, 9.5, 1.2, 1.2, '#1a1a1e'); P(g, cx - 2.6, 9, '#a8e0c8'); // round glass eyes
    E(g, cx, 7, 9, 1.6, BLACK[3]); E(g, cx - 0.6, 6.6, 8.4, 1.2, BLACK[1]); Q(g, [[cx - 4, 7], [cx - 3, 0], [cx + 4, 0], [cx + 5, 7]], BLACK[0]); Q(g, [[cx - 4, 7], [cx - 3, 0], [cx - 1, 0], [cx - 1, 7]], BLACK[1]); R(g, cx - 4, 5, 9, 1, '#5a3a22'); // the hat
    Q(g, [[cx - 6, 15], [cx + 6, 15], [cx + 7, 20], [cx - 7, 20]], BLACK[2]); // the hood's cape over the shoulders
    outline(g, 32, 46, '#060508'); });
  const doctor = (g, t) => { E(g, 84, 60.5, 9, 1.4, 'rgba(0,0,0,0.35)'); g.drawImage(doctorFig(), 84 - 16, 60 - 45); };
  doctor.lamp = [96, 32];

  // ---- the shrine's mourning statue: a hooded stone figure weeping over the altar, cracked, mossy ----
  const STONE = ['#6a6676', '#8e8a9c', '#4a4656', '#302c3a'];
  const statueFig = () => spr('statue', 30, 40, (g) => { const cx = 15;
    Q(g, [[cx - 9, 39], [cx - 7, 14], [cx + 7, 14], [cx + 9, 39]], STONE[2]); Q(g, [[cx - 8, 38], [cx - 6, 14], [cx + 5, 14], [cx + 5, 38]], STONE[0]); Q(g, [[cx - 8, 38], [cx - 6, 15], [cx - 3, 15], [cx - 4, 38]], STONE[1]); // robe
    for (const [x0, x1] of [[cx - 1, cx - 2], [cx + 3, cx + 5]]) L(g, x0, 18, x1, 38, STONE[2]);
    E(g, cx, 9, 6.4, 7, STONE[3]); E(g, cx - 0.4, 8.6, 6, 6.6, STONE[0]); E(g, cx - 2.6, 5.6, 2.4, 2.4, STONE[1]); E(g, cx + 0.5, 10.5, 3.6, 4, '#1a1622'); // the hood, its face lost in shadow
    // hands over where the face would be: weeping
    E(g, cx - 1, 11, 2, 1.6, STONE[1]); E(g, cx + 2, 11.5, 2, 1.6, STONE[0]); limb(g, cx - 6, 16, 2.2, cx - 2, 12, 1.8, STONE); limb(g, cx + 6, 16, 2.2, cx + 3, 12, 1.8, STONE);
    P(g, cx - 1, 13, '#b070ff'); P(g, cx - 1, 15, '#8a50d8'); P(g, cx + 2, 14, '#b070ff'); // tears of violet light
    L(g, cx + 4, 20, cx + 1, 27, STONE[3]); L(g, cx + 1, 27, cx + 3, 31, STONE[3]); L(g, cx - 5, 4, cx - 3, 8, STONE[3]); // cracks
    for (const [mx, my] of [[cx - 7, 36], [cx - 6, 30], [cx + 6, 37], [cx - 4, 3]]) { P(g, mx, my, '#3a6a3a'); P(g, mx + 1, my, '#4a7a3a'); } // moss
    outline(g, 30, 40, '#0a0810'); });
  const statue = (g, t) => g.drawImage(statueFig(), 50 - 15, 41 - 39);

  // ---- the fountain's maiden: a stone woman tipping an urn, water pouring into the basin ----
  const MARBLE = ['#cfcac2', '#f2eee8', '#9e98a0', '#6e6874'];
  const maidenFig = () => spr('maiden2', 26, 32, (g) => { const cx = 11, ST = MARBLE;
    Q(g, [[cx - 6, 31], [cx - 4, 12], [cx + 4, 12], [cx + 7, 31]], ST[2]); Q(g, [[cx - 6, 31], [cx - 4, 12], [cx + 3, 12], [cx + 4, 31]], ST[0]); Q(g, [[cx - 5, 30], [cx - 4, 13], [cx - 1, 13], [cx - 2, 30]], ST[1]); // the gown, lit left
    for (const [x0, x1] of [[cx + 1, cx + 3], [cx - 3, cx - 4]]) L(g, x0, 16, x1, 30, ST[2]); R(g, cx - 4, 18, 8, 1, ST[2]); // folds, a girdle
    E(g, cx, 8, 3.2, 3.6, ST[2]); E(g, cx - 0.4, 7.6, 2.8, 3.2, ST[0]); E(g, cx - 1.2, 6.6, 1.2, 1.2, ST[1]); // head, bowed to the urn
    Q(g, [[cx - 4, 7], [cx - 1, 3], [cx + 3, 4], [cx + 4, 10], [cx + 2, 12], [cx + 2, 7]], ST[2]); L(g, cx - 3, 6, cx - 1, 4, ST[1]); // hair, gathered
    P(g, cx + 1, 8, ST[3]); P(g, cx - 1, 8, ST[3]); P(g, cx, 10, ST[2]); E(g, cx - 2.6, 9.6, 0.8, 0.6, '#e8d8d0'); // closed eyes, a serene mouth
    // her arms lift the urn onto her right shoulder and tip it forward
    limb(g, cx + 3, 13, 2, cx + 7, 10, 1.7, ST); limb(g, cx - 3, 14, 2, cx + 5, 12, 1.6, ST); // (the near arm cradles the urn from below, clear of her face)
    E(g, cx + 9, 8, 4, 3.4, ST[3]); E(g, cx + 8.6, 7.6, 3.6, 3, ST[0]); E(g, cx + 7.6, 6.6, 1.6, 1.2, ST[1]); R(g, cx + 12, 9, 2, 2, ST[2]); E(g, cx + 13, 10, 1.4, 1.4, '#2a5a8a'); // the urn and its mouth
    for (const [ix, iy] of [[cx - 6, 27], [cx - 5, 30], [cx + 5, 29], [cx + 6, 25]]) { P(g, ix, iy, '#3a7a3a'); P(g, ix + 1, iy - 1, '#5aa04a'); P(g, ix, iy - 2, '#3a7a3a'); } // ivy creeping up her hem
    outline(g, 26, 32, '#3a3842'); });
  const maiden = (g, t) => { const ox = 50 - 11, oy = 37 - 31; g.drawImage(maidenFig(), ox, oy);
    const mx = ox + 24, my = oy + 10; // the urn's mouth: a stream arcing down into the basin
    for (let k = 0; k <= 26; k++) { const q = k / 26, x = mx + q * 3, y = my + q * q * 38; P(g, x, y, '#9fd4f4'); if (q < 0.35) P(g, x - 1, y, '#bfe8ff'); if (k % 4 === ((t * 14) | 0) % 4) P(g, x, y, '#ffffff'); } // a steady stream, glinting
    for (let i = 0; i < 5; i++) { const ph = (t * 1.6 + i / 5) % 1; P(g, mx + 4 + Math.cos(i * 1.7) * 4 * ph, my + 38 - Math.sin(ph * Math.PI) * 3, '#d8f0ff'); } }; // splashes where it lands

  G.EventArt = { spr, R, P, E, L, Q, limb, bulge, outline, SKIN, dwarf, healer, deserter, trader, ferry, doctor, statue, maiden };
})();
