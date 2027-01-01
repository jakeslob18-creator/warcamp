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
  //  pose: sway (-3..3 in half steps: + leans the arms toward the dwarf's side), out: null | 'win' (dwarf wins) | 'lose' | 'idle'
  // =================================================================================================================
  const BEARD = ['#c8501e', '#ec7c3c', '#943412', '#62200a'], IRON = ['#6c6c76', '#a2a2ae', '#46464e', '#2c2c32'], TUNIC = ['#5a3a7c', '#7c5aa2', '#3c2456', '#26163a'];
  const LEATH = ['#7a4a24', '#a06a3a', '#56321a', '#3a200e'], SLEEVE = ['#36569a', '#5a7cc4', '#22386a', '#142246'], STEEL = ['#8c8e9a', '#c8cad4', '#5e606c', '#3a3c46'];
  // ---- the clasp (user, 29 Dec: "Clean up the hand situation in the arm wrestling event"): two right hands, palm to palm, drawn pixel by pixel.
  // The champion's hand is the nearer one: we see its back, its knuckles and four fair fingers going round the dwarf's hand; the dwarf's four thick
  // fingers come round it from behind and lie on its back; the thumbs hook over each other on top. Every layer gets its own dark line, so front
  // and back can't be mistaken. The forearms are rods on fixed elbows, joined by the hands: they lean, they never slide or stretch.
  const HAND = { a: '#eec8a6', A: '#fde2c8', b: '#cc9e7e', c: '#9a6e56', r: '#cd825e', R: '#e8a680', s: '#a65e42', S: '#74392a' };
  const INK = new Uint32Array(new Uint8Array([26, 14, 10, 255]).buffer)[0]; // #1a0e0a
  const stamp = (g, rows, x, y, lean = 0) => { const m = (rows.length - 1) / 2; for (let j = 0; j < rows.length; j++) { const dx = Math.round((m - j) * lean); for (let i = 0; i < rows[j].length; i++) { const c = HAND[rows[j][i]]; if (c) P(g, x + i + dx, y + j, c); } } }; // (a lean shears it row by row: no pixel is ever torn)
  // a band round a limb (a bracer, a cuff): square ends, shaded as a cylinder lit from the left
  const band = (g, x0, y0, r0, x1, y1, r1, C) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), R0 = Math.max(r0, r1) + 1; let nx = -dy / l, ny = dx / l; if (nx + ny > 0) { nx = -nx; ny = -ny; } // (n: to the light)
    for (let y = Math.floor(Math.min(y0, y1) - R0); y <= Math.max(y0, y1) + R0; y++) for (let x = Math.floor(Math.min(x0, x1) - R0); x <= Math.max(x0, x1) + R0; x++) { const u = ((x - x0) * dx + (y - y0) * dy) / l, v = ((x - x0) * nx + (y - y0) * ny), k = v / (r0 + (r1 - r0) * u / l); if (u < 0 || u > l || Math.abs(k) > 1) continue; P(g, x, y, k > 0.3 ? C[1] : k > -0.35 ? C[0] : k > -0.8 ? C[2] : C[3]); } };
  // one layer: painted apart, tidied (lone pixels off, one-pixel notches filled), given its dark line, laid over what is there
  let layerCv = null; const layer = (g, paint) => { if (!layerCv) { layerCv = document.createElement('canvas'); layerCv.width = 100; layerCv.height = 80; } const q = layerCv.getContext('2d', { willReadFrequently: true }); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, 100, 80); q.setTransform(1, 0, 0, 1, 0, 16); paint(q);
    const d = q.getImageData(0, 0, 100, 80), o = new Uint32Array(d.data.buffer), N = o.length; let a; const near = (i) => { const x = i % 100; return (x && a[i - 1] ? 1 : 0) + (x < 99 && a[i + 1] ? 1 : 0) + (i > 99 && a[i - 100] ? 1 : 0) + (i < N - 100 && a[i + 100] ? 1 : 0); };
    a = o.slice(); for (let i = 0; i < N; i++) { if (a[i]) { if (near(i) < 2) o[i] = 0; } else if (near(i) > 2) o[i] = a[i - 1] || a[i + 1]; }
    a = o.slice(); for (let i = 0; i < N; i++) if (!a[i] && near(i)) o[i] = INK; q.putImageData(d, 0, 0); g.drawImage(layerCv, 0, -16); };
  const CLASP = {
    back: [ // the dwarf's hand: its thumb over the top, the heel of it going down into his wrist
      '......RRRRr.........',
      '....RRRrrrrrRRr.....',
      '...RRrrrrrrrrrrrs...',
      '...Rrrrrrrrrrrrrrs..',
      '...sssss..srrrrrrrs.',
      '............rrrrrrs.',
      '............rrrrrrrs',
      '............rrrrrrrs',
      '............rrrrrrrs',
      '............rrrrrrrs',
      '............rrrrrrrs',
      '............rrrrrrrs',
      '...........rrrrrrrrs',
      '...........srrrrrrs.',
      '...........srrrrrrs.',
      '...........srrrrrrs.',
      '...........srrrrrrs.',
      '............srrrrrs.'],
    front: [ // the champion's: its thumb hooked over his, the back of the hand, knuckles, four fingers
      '...........AAa......',
      '..........AAaab.....',
      '.........AAaab......',
      '........AAaab.......',
      '.......AAaab........',
      '......AAaaab........',
      '.....AAaaaabbb......',
      '....AaaaaaAAAAab....',
      '....AaaaAaaaaaab....',
      '....Aaaaabccccc.....',
      '....AaaaaaAAAAAab...',
      '....AaaaAaaaaaaab...',
      '....Aaaaabcccccc....',
      '....AaaaaaAAAAab....',
      '....AaaaAaaaaab.....',
      '....Aaaaabcccc......',
      '...AaaaaaaAAab......',
      '...Aaaaaabbbb.......'],
    tips: [ // the dwarf's fingers, round the back of it
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '.RRRr...............',
      'RRrrrs..............',
      'SSSSS...............',
      '.RRRrr..............',
      'RRrrrrs.............',
      'SSSSSS..............',
      '.RRRrr..............',
      'RRrrrrs.............',
      'SSSSS...............',
      '.RRrr...............',
      '.srrs...............',
      '....................',
      '....................'] };
  // the same clasp gone down on its side: the beaten hand's back flat on the wood, the winner's hand on top of it
  const DOWN = {
    win: { his: [ // the dwarf's on top, his thumb down over the end of it
      '......RRRRRr......',
      '...RRRrrrrrrRRrrr.',
      '..RRrrrrrrrrrrrrrr',
      '.RRrrrrrrrrrrrrrrr',
      '.Rrrrrrrrrrrrrrrrr',
      'RRrrrrrrrrrrrrrrrr',
      'RRrrrsrrrrrrrrrrrr',
      'Rrrrsssrrrrrrrrrrs',
      'Rrrs..ssssssssssss',
      'Rrrs..............',
      'Rrrs..............',
      'Rrrs..............',
      'Rrrs..............',
      'srrs..............',
      '.ss...............'], ours: [ // the champion's under it: palm up, four fingers still round his hand
      '..................',
      '..................',
      '..................',
      '..........Aa......',
      '.......Aa.AacAa...',
      '.......AacAacAac..',
      '.A.....AacAacAac..',
      'AAa....AacAacAacAa',
      'AAaa...AacAacAacAb',
      '.Aaaa..AacAacAacAb',
      '..Aaaa.AabAabAabAb',
      '...AaaaaaaaaaaaaaA',
      '....Aaaaaaaaaaaaab',
      '....baaaaaaaaaaaab',
      '.....baaaaaaaaaabb',
      '......bbbbbbbbbbb.'] },
    lose: { his: [ // the dwarf's underneath, his thumb up round the end
      '..................',
      '..................',
      '..................',
      '..................',
      '..............RRr.',
      '.............RRrrr',
      '.............Rrrrr',
      '..............rrrr',
      '..............rrrs',
      '..............rrrs',
      '.............rrrrs',
      '.rrrrrrrrrrrrrrrrs',
      '.rrrrrrrrrrrrrrrs.',
      'Rrrrrrrrrrrrrrrrs.',
      'Rrrrrrrrrrrrrrrs..',
      'srrrrrrrrrrrrss...',
      '.ssssssssssss.....'], ours: [ // the champion's on top: its back, its knuckles, four fingers down over his
      '..................',
      '..................',
      '..................',
      '....AAAAAAa.......',
      '.AAAaaaaaaaAa.....',
      'AAaaaaaaaaaaaAa...',
      'AaaaaaaaaaaaaaAa..',
      'aaaaaaaaaaaabaaAa.',
      'AbAAbAAbAAbb.baaAa',
      'AbAacAacAac...baaa',
      'AbAacAacAac....bab',
      '.bAacAacAac.......',
      '..AabAacAab.......',
      '...b.Aab.b........',
      '......b...........'], tips: [ // his fingertips, over the top of it
      '......RrsRr.......',
      '...RrsRrsRrsRr....',
      '...RrSRrSRrSRr....',
      '...RrSRrSRrSRr....',
      '...rsSRrSRrSrs....',
      '......rs.rs.......'] } };
  const ARM = { c: [26, 47], d: [43.5, 47], len: 15.5, w: 8 }; // the champion's elbow, the dwarf's; elbow to wrist; from wrist to wrist across the clasp
  const claspAt = (sway) => { const [ax, ay] = ARM.c, [bx, by] = ARM.d, L0 = ARM.len, W = ARM.w, a0 = Math.asin((bx - ax - W) / 2 / L0), th = a0 + sway * 0.085, x1 = ax + Math.sin(th) * L0, y1 = ay - Math.cos(th) * L0;
    const dx = bx - x1, dy = by - y1, d = Math.hypot(dx, dy), q = (d * d + W * W - L0 * L0) / (2 * d), h = Math.sqrt(Math.max(0, W * W - q * q)), x2 = x1 + (dx * q + dy * h) / d, y2 = y1 + (dy * q - dx * h) / d; // (where the two rods let the other wrist be)
    const tilt = Math.atan2(y2 - y1, x2 - x1); return { w1: [x1, y1], w2: [x2, y2], tilt, x: (x1 + x2) / 2 + Math.sin(tilt) * 9, y: (y1 + y2) / 2 - Math.cos(tilt) * 9 }; };
  // himself and the table, without the wrestling arms: one picture per face ('sly' | 'grim' | 'win' | 'lose')
  const dwarfBody = (out) => spr(`dwarf:body:${out}`, 100, 80, (g) => {
    g.translate(0, 16); // paint in scene coordinates (y -16..64)
    const S = SKIN.ruddy, grim = out === 'lose' || out === 'grim'; // straining (or being beaten): teeth gritted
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
    limb(g, bx + 14, 30, 4.6, bx + 16, 43, 4.0, S); bulge(g, bx + 13.5, 35, 3.6, 4.8, S); // upper arm with its bicep
    limb(g, bx + 16, 43.5, 3.8, bx + 20, 42, 3.2, S); // the forearm, toward us
    // the tankard: a pewter-banded oak mug, foam spilling
    const tx = bx + 22; R(g, tx, 34, 7, 14, LEATH[2]); R(g, tx, 34, 3, 14, LEATH[0]); R(g, tx, 36, 7, 1, IRON[1]); R(g, tx, 46, 7, 1, IRON[1]); R(g, tx + 7, 37, 2, 1, LEATH[2]); R(g, tx + 8, 37, 1, 5, LEATH[2]); R(g, tx + 7, 41, 2, 1, LEATH[2]);
    E(g, tx + 3.5, 33.5, 4, 1.6, '#f4f0e8'); P(g, tx + 1, 32, '#ffffff'); P(g, tx + 6, 35, '#f4f0e8'); P(g, tx + 6, 36, '#e8e0d0');
    // his hand round it: a bracer, the back of the hand against the oak, four thick fingers across the front, the thumb over the rim
    R(g, tx - 6, 38, 4, 9, LEATH[0]); R(g, tx - 6, 38, 4, 1, LEATH[1]); R(g, tx - 6, 38, 1, 9, LEATH[3]); R(g, tx - 6, 45, 4, 2, LEATH[2]); P(g, tx - 4, 40, '#d8c070'); P(g, tx - 4, 43, '#d8c070');
    R(g, tx - 2, 37, 3, 9, S[0]); R(g, tx - 2, 37, 1, 8, S[1]); R(g, tx - 1, 45, 2, 1, S[2]); R(g, tx - 1, 34, 2, 3, S[0]); P(g, tx - 1, 34, S[1]); P(g, tx + 1, 34, S[2]);
    for (const [y, w] of [[37, 5], [39, 6], [41, 6], [43, 5]]) { R(g, tx + 1, y, w, 1, S[1]); P(g, tx + w, y, S[0]); R(g, tx + 1, y + 1, w, 1, S[3]); P(g, tx + 1, y, S[0]); }
    // ---- the tavern table (in front of the bodies, under the wrestling arms) ----
    E(g, 53, 51, 42, 6.5, '#3a2414'); E(g, 53, 50, 41, 6, '#7a5030'); E(g, 50, 49, 34, 4.2, '#8a5e38'); E(g, 42, 48, 18, 2.2, '#9e7044'); // the top, lit at the back left
    for (const [x0, x1, yy] of [[18, 44, 50], [56, 86, 51], [26, 60, 52], [64, 88, 49]]) L(g, x0, yy, x1, yy, '#6a4428'); // grain
    Q(g, [[13, 52], [93, 52], [91, 64], [15, 64]], '#4a2e18'); R(g, 13, 52, 80, 1, '#2a180c'); for (const xx of [26, 53, 80]) R(g, xx, 53, 1, 11, '#3a2212'); // the apron
    E(g, 74, 52, 1.6, 0.8, '#5a3a20'); E(g, 26, 50, 2.6, 1, '#6a4428'); // a knot, a spilled-ale stain
    outline(g, 100, 80, '#1a0e0a');
    // what the wrestling never moves: the elbows' shadows on the wood, the champion's upper arm in its blue sleeve, in from the left
    const cE = ARM.c, dE = ARM.d; E(g, cE[0] + 1, cE[1] + 4, 6, 1.4, '#5a3a20'); E(g, dE[0] + 1, dE[1] + 4, 6, 1.4, '#5a3a20');
    layer(g, (g) => { limb(g, -4, 36, 6, 10, 43, 5.2, SLEEVE); limb(g, 10, 43, 5.2, cE[0], cE[1] + 1, 4.4, SLEEVE); E(g, cE[0], cE[1] + 1.5, 4.2, 2.4, SLEEVE[2]); });
  });
  const dwarfFig = (sway, out) => spr(`dwarf:${sway}:${out}`, 100, 80, (g) => {
    g.drawImage(dwarfBody(out || (Math.abs(sway) >= 2 ? 'grim' : 'sly')), 0, 0); g.translate(0, 16); const S = SKIN.ruddy, bx = 68;
    // ---- the wrestling arms: elbows planted on the table, forearms leaning together, one grip between them ----
    const K = claspAt(sway), dE = ARM.d, cE = ARM.c, sh = [bx - 13, 29]; // (sh: his right shoulder, our left)
    // the dwarf's upper arm: a deltoid like a cannonball, a bicep swollen with the strain, down to the elbow
    layer(g, (g) => { limb(g, sh[0] + 1, sh[1] + 1, 5.4, dE[0] + 1, dE[1] - 1, 4.2, S); bulge(g, sh[0] + 0.5, sh[1] + 0.2, 5.6, 5.4, S);
      const bul = out === 'lose' ? 3.6 : 4.2 + Math.abs(sway) * 0.2, bxp = sh[0] - 5.2, byp = sh[1] + 9; bulge(g, bxp, byp, bul + 0.4, bul, S); if (out !== 'lose') { L(g, bxp - 1, byp - 2, bxp + 2, byp + 1, S[2]); P(g, bxp + 2, byp + 2, S[2]); } // the bicep, a vein standing out on it
      const tx = sh[0] - 7, ty = sh[1] + 13; L(g, tx, ty - 1, tx + 5, ty + 3, '#2e4a8a'); L(g, tx + 1, ty - 2, tx + 6, ty + 2, '#2e4a8a'); P(g, tx + 3, ty + 1, '#5a7ac8'); }); // a tattooed band: blue knotwork
    const at = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const dFore = (w, hand, k0 = 0.42, k1 = 0.92) => { const e = at(dE, w, 0.66); layer(g, (g) => { limb(g, dE[0], dE[1], 4.4, e[0], e[1], 3.6, S); hand(g); }); const p = at(dE, w, k0), q = at(dE, w, k1); layer(g, (g) => band(g, p[0], p[1], 5, q[0], q[1], 4.4, LEATH)); const m = at(p, q, 0.5); P(g, m[0] - 2, m[1], '#f0d070'); P(g, m[0] + 1, m[1], '#f0d070'); };
    const cFore = (w) => layer(g, (g) => { const p = at(cE, w, 0.72), q = at(cE, w, 0.8); limb(g, cE[0], cE[1], 4.0, p[0], p[1], 3.4, STEEL); band(g, p[0], p[1], 3.8, w[0], w[1], 3.6, STEEL); band(g, q[0], q[1], 4.6, w[0], w[1], 4.6, STEEL); const r = at(cE, w, 0.66); band(g, r[0], r[1], 3.9, p[0], p[1], 3.9, [STEEL[2], STEEL[0], STEEL[3], STEEL[3]]); });
    if (!out) {
      const x = Math.round(K.x - 10.5), y = Math.round(K.y - 8.5), ln = Math.tan(K.tilt);
      dFore(K.w2, (g) => stamp(g, CLASP.back, x, y, ln)); layer(g, (g) => stamp(g, CLASP.front, x, y, ln)); cFore(K.w1); layer(g, (g) => stamp(g, CLASP.tips, x, y, ln));
    } else if (out === 'win') { const H = DOWN.win, x = 7, y = 36; // (his forearm lies over ours, ours is bent back at the elbow)
      dFore([24, 41], (g) => stamp(g, H.his, x, y)); cFore([22, 48]); L(g, 27, 45, 27, 51, STEEL[3]); P(g, 29, 47, STEEL[1]); layer(g, (g) => stamp(g, H.ours, x, y));
    } else { const H = DOWN.lose, x = 47, y = 35;
      dFore([51, 46.2], (g) => stamp(g, H.his, x, y), 0.02, 0.6); layer(g, (g) => stamp(g, H.ours, x, y)); cFore([46.5, 41]); layer(g, (g) => stamp(g, H.tips, x, y - 1)); }
  });

  // the whole dwarf scene (the wall and lighting stay in js/events.js): t animates the strain; res: the outcome
  const dwarf = (g, t, x, res) => {
    let sway = 0, out = null, strain = false;
    if (res) out = res.good ? 'lose' : res.bad ? 'win' : 'idle'; // (res.good: the player's champion won, so the dwarf lost)
    else { const s = Math.sin(t * 1.25) * 2.2 + Math.sin(t * 3.1) * 0.8; sway = Math.max(-3, Math.min(3, Math.round(s * 2) / 2)); strain = Math.abs(Math.round(s)) >= 2; }
    g.drawImage(dwarfFig(sway, out === 'idle' ? null : out), 0, -16);
    if (strain) { // sweat flies off his brow when the strain peaks
      const ph = (t * 1.6) % 1; if (ph < 0.6) { P(g, 72 + ph * 6, 10 + ph * 8, '#bfe8ff'); P(g, 55 - ph * 5, 11 + ph * 7, '#bfe8ff'); }
      const K = claspAt(sway); for (let k = -1; k < 2; k++) P(g, K.x + k * 5, K.y - 12 + Math.abs(k), '#fff6c0'); } // strain marks over the fists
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

  // ---- the deserters: the very unit that is offered (its own sprite, as many of them as the card brings, three at most), battered:
  // scuffed and dusty, the leader's head bandaged, breathing hard; what is left of their gear lies in the dirt ----
  const battered = {}; const recruitFig = (id, tier, lead) => { const key = `${id}|${tier}|${lead}`; if (battered[key]) return battered[key];
    const f = G.Art.sprite(G.UNITS[id].sprite, tier).walk[0], s = f.c, [cv, g] = G.Art.canvas(s.width, s.height), R1 = G.Art.rng(7 + id.length); g.drawImage(s, 0, 0);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = lead ? 'rgba(96,66,40,0.16)' : 'rgba(44,24,30,0.34)'; g.fillRect(0, 0, s.width, s.height);
    for (let i = 0; i < 26; i++) { const w = 1 + (R1() * 3 | 0); g.fillStyle = i % 4 ? 'rgba(88,62,38,0.45)' : 'rgba(128,24,20,0.5)'; g.fillRect((R1() * s.width) | 0, (R1() * s.height) | 0, w, 1); } // mud and scratches
    if (lead && f.face && f.face.r) { const r = f.face.r, y = Math.round(f.face.y - r * 0.55), x0 = Math.round(f.face.x - r * 1.2), w = Math.round(r * 2.4), th = r > 7 ? 3 : 2; // the bandage: only where there is head under it
      g.fillStyle = '#b8b2a0'; g.fillRect(x0, y, w, th); g.fillStyle = '#f0ece0'; g.fillRect(x0, y, w, th - 1); g.fillStyle = '#c03a2c'; g.fillRect(Math.round(f.face.x + r * 0.1), y, 2, th - 1); }
    g.globalCompositeOperation = 'source-over'; const d = g.getImageData(0, 0, s.width, s.height).data; let x0 = s.width, x1 = 0, y0 = s.height; for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) if (d[(y * s.width + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); }
    return (battered[key] = { c: cv, ax: f.ax, ay: f.ay, x0, x1, y0 }); };
  const deserter = (g, t, card) => { const id = card && G.UNITS[card.id] ? card.id : 'footmen', tier = (card && card.tier) || 1, n = Math.min(3, G.tierStats(G.UNITS[id], tier).count || 1), F = recruitFig(id, tier, true);
    const h = F.ay - F.y0, w = F.x1 - F.x0 + 1, k = Math.min(1, 46 / h, (n > 1 ? 44 : 66) / w), beast = !/tank|marksman|mage|support|ranger|assassin/.test(G.UNITS[id].cls || '') && !G.UNITS[id].weapon;
    // the gear in the dust: a dented helm and a snapped sword, or for beasts a broken chain and its stake
    if (beast) { R(g, 24, 53, 2, 6, '#5a3a22'); P(g, 24, 52, '#7a5232'); for (let i = 0; i < 7; i++) E(g, 28 + i * 2.6, 58 + (i % 2), 1.3, 0.9, i % 2 ? '#8a8c96' : '#5a5c66'); }
    else { E(g, 24, 60, 3.4, 1.6, '#4a4c56'); E(g, 24, 58.6, 3, 2, '#8a8c96'); P(g, 23, 57, '#d0d2dc'); P(g, 26, 59, '#3a3c46'); L(g, 76, 60, 83, 57, '#b8bac6'); L(g, 76, 61, 83, 58, '#74767f'); R(g, 74, 59, 2, 4, '#7a5a3a'); }
    const one = (x, y, lead, ph) => { const q = recruitFig(id, tier, lead), puff = Math.sin(t * 2.4 + ph) > 0.2 ? 1 : 0, W = q.c.width, H = q.c.height, cut = Math.round(q.y0 + (q.ay - q.y0) * 0.55), px = Math.round(x - (q.ax + ((q.x0 + q.x1) / 2 - q.ax) * 0.8) * k), py = Math.round(y - q.ay * k); // (its middle over the spot, heaving breaths: the upper body sinks a pixel)
      E(g, x, y, Math.max(5, (w * k) / 2.3), 1.8, 'rgba(30,14,8,0.32)'); const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = k < 1; g.imageSmoothingQuality = 'high';
      g.drawImage(q.c, 0, cut, W, H - cut, px, py + Math.round(cut * k), Math.round(W * k), Math.round((H - cut) * k)); g.drawImage(q.c, 0, 0, W, cut, px, py + puff, Math.round(W * k), Math.round(cut * k)); g.imageSmoothingEnabled = sm; };
    const dx = Math.max(13, Math.min(24, w * k * 0.62)); if (n > 2) one(50 + dx, 54, false, 2.1); if (n > 1) one(50 - dx, 55, false, 4.0); one(n > 1 ? 51 : 50, 60, true, 0); };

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
  const doctorFig = () => spr('doctor', 34, 56, (g) => { const cx = 16; g.save(); g.translate(0, 10); // (ten rows of air above, so the whole hat fits)
    Q(g, [[cx - 6, 18], [cx + 6, 18], [cx + 11, 45], [cx - 11, 45]], BLACK[3]); Q(g, [[cx - 6, 18], [cx + 5, 18], [cx + 10, 44], [cx - 10, 44]], BLACK[0]); Q(g, [[cx - 5, 19], [cx - 1, 19], [cx - 4, 44], [cx - 9, 44]], BLACK[1]); // the waxed coat
    for (const [x0, x1] of [[cx + 1, cx + 3], [cx + 5, cx + 8]]) L(g, x0, 24, x1, 43, BLACK[2]); R(g, cx - 6, 28, 12, 2, '#4a3220'); P(g, cx - 1, 28, '#a08a50'); // folds, belt
    R(g, cx - 4, 44, 3, 2, '#1a1410'); R(g, cx + 2, 44, 3, 2, '#1a1410');
    // the cane and the lantern
    L(g, cx - 10, 22, cx - 12, 45, '#5a3a22'); E(g, cx - 10, 21, 1.2, 1, '#c8a040');
    limb(g, cx - 5, 19, 2.6, cx - 9, 23, 2.2, BLACK); E(g, cx - 9.5, 23, 1.6, 1.4, '#3a3226'); // gloved hand on the cane
    limb(g, cx + 5, 19, 2.6, cx + 10, 26, 2.2, BLACK); E(g, cx + 10.5, 27, 1.6, 1.4, '#3a3226'); L(g, cx + 11, 27, cx + 11, 30, '#3a3a42');
    R(g, cx + 9, 30, 5, 6, '#2a2a32'); R(g, cx + 10, 31, 3, 4, '#8aff6a'); P(g, cx + 11, 32, '#e8ffd8'); R(g, cx + 9, 30, 5, 1, '#5a5a62'); // the green-fire lantern
    Q(g, [[cx - 6, 15], [cx + 6, 15], [cx + 7, 20], [cx - 7, 20]], BLACK[2]); // the hood's cape over the shoulders
    // the head, turned the way the beak points: a black leather hood behind, the pale mask in front, one big glass eye beside the
    // beak looking along it and the rim of the other just showing past its bridge
    E(g, cx - 1.2, 11, 4.4, 4.8, BLACK[2]); E(g, cx - 1.8, 10.2, 3.6, 3.8, BLACK[0]); L(g, cx - 4, 9, cx - 3, 14, BLACK[1]);
    E(g, cx + 1.6, 11, 3.6, 4.2, '#c8bc9e'); E(g, cx + 1.4, 10.4, 3.2, 3.6, '#ece4d0');
    Q(g, [[cx + 3, 8], [cx + 8, 10], [cx + 13, 14], [cx + 15, 17], [cx + 10, 15.5], [cx + 3, 15]], '#c8bc9e'); Q(g, [[cx + 3, 8], [cx + 8, 10], [cx + 13, 14], [cx + 14, 15.6], [cx + 8, 12.6], [cx + 3, 12]], '#ece4d0'); L(g, cx + 4, 13, cx + 13, 16, '#9a8e74'); P(g, cx + 6, 14, '#6a5e4a'); P(g, cx + 8, 15, '#6a5e4a'); // the beak, curving down, its seam stitched
    E(g, cx + 5, 8.4, 1, 1.2, '#7a6a3a'); // (the far lens's brass rim)
    E(g, cx + 1.6, 9.6, 2.4, 2.4, '#a8843a'); E(g, cx + 1.8, 9.6, 1.6, 1.7, '#14181a'); P(g, cx + 2.6, 8.8, '#c8fff0'); P(g, cx + 3, 10, '#5aa88c'); P(g, cx + 1, 10.6, '#2a4a42'); // the near one, its glint toward the beak
    // the hat: a wide brim that dips front and back, a tall crown with a rounded, dented top
    Q(g, [[cx - 4, 6], [cx - 4, -4], [cx - 2, -7], [cx + 4, -7], [cx + 6, -4], [cx + 6, 6]], BLACK[0]); Q(g, [[cx - 4, 6], [cx - 4, -4], [cx - 2, -7], [cx - 1, -7], [cx - 1, 6]], BLACK[1]); Q(g, [[cx + 3, 6], [cx + 4, -6], [cx + 6, -4], [cx + 6, 6]], BLACK[2]);
    L(g, cx, -5, cx + 3, -5, BLACK[2]); L(g, cx + 1, -4, cx + 3, -2, BLACK[2]); L(g, cx - 2, -7, cx + 2, -7, '#5e5a6c'); // the dent, a lit edge
    R(g, cx - 4, 3, 11, 2, '#5a3a22'); R(g, cx - 4, 3, 11, 1, '#7a5232'); R(g, cx + 2, 3, 2, 2, '#c8a040'); // the band and its buckle
    E(g, cx + 1, 6.6, 10.5, 1.8, BLACK[3]); E(g, cx + 0.6, 6, 10, 1.4, BLACK[1]); R(g, cx - 10, 7, 3, 1, BLACK[0]); R(g, cx + 9, 7, 3, 1, BLACK[0]); R(g, cx - 5, 7, 12, 1, BLACK[3]);
    g.restore(); outline(g, 34, 56, '#060508'); });
  const doctor = (g, t) => { E(g, 84, 60.5, 9, 1.4, 'rgba(0,0,0,0.35)'); g.drawImage(doctorFig(), 84 - 16, 60 - 55); };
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

  G.EventArt = { spr, R, P, E, L, Q, limb, bulge, outline, SKIN, wrestle: { ARM, CLASP, DOWN, claspAt, layer, band, stamp, SLEEVE, STEEL }, dwarf, healer, deserter, trader, ferry, doctor, statue, maiden };
})();
