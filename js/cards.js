// ===== WARCAMP — card rendering =====
// Art-forward cards: the art fills the card inside a rarity frame (wood / stone / copper / silver / gold / platinum,
// each with a rarity-coloured gem). Stats sit inside emblems: number over a sword (ATK), inside a shield (ARMOR)
// and inside a heart (HP); every number on a card shares one size.
G.uid = () => Math.random().toString(36).slice(2, 9);
G.cardDef = (card) => (card.kind === 'spell' ? G.SPELLS[card.id] : G.UNITS[card.id]);
G.cardPrice = (card) => G.RAR[G.cardDef(card).rarity].price;
G.sellPrice = (card) => Math.max(1, Math.floor(G.cardPrice(card) / 2) * (card.tier || 1));
G.fmtNum = (v) => { v = Math.round(v); return v >= 10000 ? Math.round(v / 1000) + 'k' : v >= 1000 ? (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(v); };

(() => {
  const SPELL_BG = { heal: '#2f8a4a', lightning: '#3a5ad8', drums: '#a8402a', fireball: '#d0561a', meteor: '#8a3a1a' };
  const sh = (c, f) => G.Art.shade(c, f);
  const fit = (c, s, size, maxW, min = 6, head = false) => { // shrink text until it fits (names / labels only)
    while (size > min) { c.font = `700 ${size}px ${head ? G.FONT_H : G.FONT}`; if (c.measureText(s).width <= maxW) break; size -= 0.5; }
    return size;
  };

  // ---------- carved frames, increasingly lavish by rarity ----------
  // Every frame has a real profile, lit from the top-left: a half-round bead on the outside, a small cove, a flat field
  // that carries the carving, a raised fillet, then a chamfer stepping down into the recessed art window (which takes
  // the frame's cast shadow). Each rarity keeps its material:
  // wood, chip-carved (common) → stone blocks with moss in the joints (uncommon) → hammered copper, rope twist and
  // verdigris (rare) → silver with engraved scrollwork (epic) → gold with a relief laurel and a crown (legendary)
  // → platinum with a ruby inlay, filigree and jewels (mythic). Spells carry engraved runes along the top and bottom.
  // How much carving a frame gets follows the device pixels its field has (LV 0 / 1 / 2), so small cards stay clean.
  // Frames are cached per (rarity, kind, size, screen scale) at the screen's own resolution and blitted 1:1.
  const MAT = {
    common:    { name: 'wood',     stops: ['#c08a52', '#8a5a30', '#6a4220', '#3a2210'], lite: '#f0c08a', dark: '#2a1408', face: '#9a6638', shine: 0.6 },
    uncommon:  { name: 'stone',    stops: ['#c6cad2', '#9a9ea8', '#7c8088', '#4a4c54'], lite: '#f2f4f8', dark: '#2a2c32', face: '#a8acb4', acc: '#4e7e30', acc2: '#8cc050', shine: 0.7 },
    rare:      { name: 'copper',   stops: ['#ffd2a8', '#e08a52', '#a8521e', '#5a2408'], lite: '#fff0dc', dark: '#3a1404', face: '#e49058', acc: '#2e8a78', acc2: '#7cd4bc', shine: 0.9 },
    epic:      { name: 'silver',   stops: ['#ffffff', '#d4dce8', '#9aa6b8', '#58627a'], lite: '#ffffff', dark: '#262c40', face: '#d0d8e4', shine: 1 },
    legendary: { name: 'gold',     stops: ['#fff6b8', '#f2c444', '#c08a14', '#6a4404'], lite: '#fffbe6', dark: '#3e2402', face: '#f6cc4c', shine: 1 },
    mythic:    { name: 'platinum', stops: ['#ffffff', '#e6ecfa', '#b8c2d8', '#7a86a2'], lite: '#ffffff', dark: '#323c56', face: '#e4eaf6', acc: '#d81c3a', acc2: '#ff9aac', shine: 1 },
  };
  const frameThick = (w) => (w < 54 ? 3 : w < 70 ? 4 : Math.round(w * 0.08)); // small cards keep their room for the stats
  G.frameThick = frameThick;
  const PAD = 6; // room round the frame so crests, gems and glows can overhang the edge
  const frameK = () => Math.max(1, Math.min(8, Math.round((G.S || 3) * 100) / 100)); // device pixels per logical pixel
  const frameCache = new Map(); let cacheK = 0;
  const rrPath = (c, x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const hexA = (hx, a) => { const n = parseInt(hx.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a)).toFixed(3)})`; };

  function gem(c, cx, cy, r, col, set) { // a diamond-cut gem (a lozenge, taller than wide) in a diamond-shaped bezel; r = half its height
    const rw = r * 0.78, D = (k, kw = k) => [[cx, cy - r * k], [cx + rw * kw, cy], [cx, cy + r * k], [cx - rw * kw, cy]];
    const poly = (pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
    if (set) {
      const sk = 1.34, sw = 1.5, o = 0.6;
      c.fillStyle = '#0c0709'; poly([[cx, cy - r * sk - o], [cx + rw * sw + o, cy], [cx, cy + r * sk + o], [cx - rw * sw - o, cy]]); c.fill();
      const sg = c.createLinearGradient(cx - rw * sw, cy - r * sk, cx + rw * sw, cy + r * sk); sg.addColorStop(0, set.lite); sg.addColorStop(0.5, set.mid || set.lite); sg.addColorStop(1, set.dark);
      c.fillStyle = sg; poly(D(sk, sw)); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = Math.max(0.3, r * 0.09); c.beginPath(); c.moveTo(cx - rw * sw * 0.92, cy); c.lineTo(cx, cy - r * sk * 0.92); c.stroke(); // the bezel's lit edge
      c.fillStyle = set.dark; for (const [x, y] of D(1.08)) { c.beginPath(); c.arc(x, y, Math.max(0.3, r * 0.13), 0, 7); c.fill(); } // claws at the four points
    }
    c.fillStyle = '#0c0709'; poly(D(1 + 0.6 / r)); c.fill();
    const O = D(1), I = D(0.42);
    // four crown facets between the girdle and the table, lit from the top-left
    const lit = [0.42, -0.05, -0.38, 0.1]; // top-right, bottom-right, bottom-left, top-left edges
    for (let k = 0; k < 4; k++) { const a = O[k], b2 = O[(k + 1) % 4], ia = I[k], ib = I[(k + 1) % 4];
      c.fillStyle = sh(col, lit[k] - 0.1); poly([a, b2, ib, ia]); c.fill(); }
    // facet ridges from the table's corners out to the points
    c.strokeStyle = sh(col, -0.45); c.lineWidth = Math.max(0.25, r * 0.06); for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(I[k][0], I[k][1]); c.lineTo(O[k][0], O[k][1]); c.stroke(); }
    c.fillStyle = sh(col, 0.3); poly(I); c.fill(); // the table
    c.fillStyle = sh(col, 0.62); poly([I[3], I[0], [cx, cy]]); c.fill(); // light caught on its upper-left half
    c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.ellipse(cx - rw * 0.34, cy - r * 0.36, Math.max(0.4, rw * 0.2), Math.max(0.28, r * 0.09), -0.95, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(cx + rw * 0.22, cy + r * 0.24, Math.max(0.3, r * 0.1), Math.max(0.3, r * 0.1));
  }
  function rivet(c, x, y, r, m) { c.fillStyle = '#0c0709'; c.beginPath(); c.arc(x, y, r + 0.45, 0, 7); c.fill(); const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, 0.1, x, y, r); g.addColorStop(0, m.lite); g.addColorStop(1, m.dark); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  // run fn once per corner with the context mirrored, so corner ornaments are exactly symmetric
  const corners4 = (c, w, h, fn) => { for (const [x, y, sx, sy] of [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]]) { c.save(); c.translate(x, y); c.scale(sx, sy); fn(); c.restore(); } };
  // runes for spell frames: strokes in a box 0..0.6 wide, -1..1 tall
  const RUNES = [
    [[0, -1, 0, 1], [0, -0.6, 0.5, -1], [0, -0.1, 0.5, -0.5]], [[0, 1, 0, -1], [0, -1, 0.5, -0.4], [0.5, -0.4, 0.5, 1]],
    [[0, -1, 0, 1], [0, -0.5, 0.45, 0], [0.45, 0, 0, 0.5]], [[0.45, -1, 0, 0], [0, 0, 0.45, 1]], [[0, -1, 0.6, 1], [0.6, -1, 0, 1]],
    [[0.3, -1, 0.3, 1], [0.3, -0.2, 0, -0.8], [0.3, -0.2, 0.6, -0.8]], [[0.3, -1, 0.3, 1], [0.3, -1, 0, -0.45], [0.3, -1, 0.6, -0.45]],
    [[0, -1, 0, 1], [0, -1, 0.45, -0.5], [0.45, -0.5, 0, 0], [0, 0, 0.45, 0.5], [0.45, 0.5, 0, 1]], [[0, -1, 0, 1], [0.6, -1, 0.6, 1], [0, -1, 0.6, 0], [0.6, -1, 0, 0]],
    [[0.3, -1, 0.6, -0.2], [0.6, -0.2, 0.3, 0.6], [0.3, 0.6, 0, -0.2], [0, -0.2, 0.3, -1], [0.3, 0.6, 0, 1], [0.3, 0.6, 0.6, 1]],
  ];

  function buildFrame(rarity, w, h, kind = 'unit', opt = {}) {
    const K = frameK(); if (K !== cacheK) { frameCache.clear(); cacheK = K; }
    const key = rarity + '|' + kind + '|' + w + '|' + h + '|' + (opt.gem === undefined ? '' : opt.gem) + (opt.plain ? 'p' : '');
    if (frameCache.has(key)) return frameCache.get(key);
    const m = MAT[rarity] || MAT.common, RR = G.RAR[rarity] || G.RAR.common, idx = RR.idx, col = opt.gem || RR.color, b = frameThick(w), u = 1 / K;
    const R = Math.max(2.5, Math.min(w, h) * 0.07), ri = Math.max(1.2, R - b * 0.6);
    const pad = Math.max(PAD, Math.ceil(b * 2.6));
    const cv = document.createElement('canvas'); cv.width = Math.ceil((w + pad * 2) * K); cv.height = Math.ceil((h + pad * 2) * K);
    const c = cv.getContext('2d'); c.scale(K, K); c.translate(pad, pad); c.lineJoin = 'round'; c.lineCap = 'round';
    const Rn = G.Art.rng(idx * 97 + w * 13 + h + (kind === 'spell' ? 7 : kind === 'item' ? 3 : 0));
    const stone = m.name === 'stone', metal = idx >= 2;
    // the profile across the band, as fractions of its width: where the carving field sits, and each part's slope
    const Z = stone ? { f0: 0.15, f1: 0.8 } : { f0: 0.25, f1: 0.8 };
    const slope = stone
      ? (x) => (x < 0.15 ? 0.8 : x < 0.8 ? 0 : -0.8)
      : (x) => (x < 0.2 ? Math.cos((Math.PI * x) / 0.2) : x < 0.25 ? -0.55 + (1.1 * (x - 0.2)) / 0.05 : x < 0.8 ? 0 : x < 0.88 ? 0.75 * Math.cos((Math.PI * (x - 0.8)) / 0.08) : -0.85);
    const fm = b * (Z.f0 + Z.f1) / 2, fh = b * (Z.f1 - Z.f0) / 2, fieldPx = fh * 2 * K;
    const LV = fieldPx < 4 ? 0 : fieldPx < 6 ? 1 : 2; // how much carving the field can hold
    const at = (d) => R - (d / b) * (R - ri); // the corner radius at inset d
    const ring = (d0, d1) => { c.beginPath(); rrPath(c, d0, d0, w - d0 * 2, h - d0 * 2, at(d0)); rrPath(c, d1, d1, w - d1 * 2, h - d1 * 2, at(d1)); };
    const gems = [], set = { lite: m.lite, mid: m.stops[1], dark: m.dark }, gemsOn = opt.gem !== false;
    const gemR = Math.max(2.6, b * [0.82, 0.92, 1.02, 1.08, 1.18, 1.3][idx]), gemB = b * [0, 0, 0.64, 0.68, 0.75, 0.82][idx], gemS = b * [0, 0, 0, 0.68, 0.72, 0.8][idx]; // half-heights of diamond gems
    const cs = b * 1.35; // the corner pieces cover this much of each end
    // the four sides, each run as two mirrored halves from its centre (so every ornament is symmetric): a local frame
    // with x along the side from the centre (0 .. L, past the gap g left for a gem) and y across it, inward, 0 on the field
    const SIDES = [
      { cx: w / 2, cy: fm, ax: 1, ay: 0, nx: 0, ny: 1, L: w / 2 - cs, g: gemsOn ? gemR * 1.2 : 0, k: 'top' },
      { cx: w / 2, cy: h - fm, ax: 1, ay: 0, nx: 0, ny: -1, L: w / 2 - cs, g: gemsOn && idx >= 2 ? gemB * 1.2 : 0, k: 'bottom' },
      { cx: fm, cy: h / 2, ax: 0, ay: 1, nx: 1, ny: 0, L: h / 2 - cs, g: gemsOn && idx >= 3 ? gemS * 1.5 : 0, k: 'left' },
      { cx: w - fm, cy: h / 2, ax: 0, ay: 1, nx: -1, ny: 0, L: h / 2 - cs, g: gemsOn && idx >= 3 ? gemS * 1.5 : 0, k: 'right' },
    ];
    // the local frame's rotation / mirroring and offset, kept here so the shading needn't ask the canvas, and so faceted
    // shapes can be batched: they are collected in frame coordinates per fill colour and filled in one go per pass
    let M = [1, 0, 0, 1], TX = 0, TY = 0; const FB = new Map(), SB = new Map();
    const P = (x, y) => [M[0] * x + M[2] * y + TX, M[1] * x + M[3] * y + TY];
    const bat = (map, key) => { let a = map.get(key); if (!a) map.set(key, (a = [])); return a; };
    const flush = () => {
      for (const [st, a] of FB) { c.fillStyle = st; c.beginPath(); for (const cmd of a) { if (cmd[0] === 0) c.moveTo(cmd[1], cmd[2]); else if (cmd[0] === 1) c.lineTo(cmd[1], cmd[2]); else if (cmd[0] === 2) c.quadraticCurveTo(cmd[1], cmd[2], cmd[3], cmd[4]); else c.closePath(); } c.fill(); }
      for (const [key, a] of SB) { const [st, lw] = key.split('@'); c.strokeStyle = st; c.lineWidth = +lw; c.beginPath(); for (const cmd of a) { if (cmd[0] === 0) c.moveTo(cmd[1], cmd[2]); else if (cmd[0] === 1) c.lineTo(cmd[1], cmd[2]); else if (cmd[0] === 2) c.quadraticCurveTo(cmd[1], cmd[2], cmd[3], cmd[4]); else c.closePath(); } c.stroke(); }
      FB.clear(); SB.clear(); };
    const onHalves = (ox, oy, draw, only) => { for (const s of SIDES) { if (only && !only(s)) continue; for (const sg of [1, -1]) { c.save(); c.translate(s.cx + ox, s.cy + oy); c.transform(s.ax * sg, s.ay * sg, s.nx, s.ny, 0, 0); M = [s.ax * sg, s.ay * sg, s.nx, s.ny]; TX = s.cx + ox; TY = s.cy + oy; draw(s, sg); c.restore(); } } M = [1, 0, 0, 1]; TX = TY = 0; flush(); };
    const onCorners = (ox, oy, draw) => { for (const [x, y, sx, sy] of [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]]) { c.save(); c.translate(x + ox, y + oy); c.scale(sx, sy); M = [sx, 0, 0, sy]; TX = x + ox; TY = y + oy; draw(sx, sy); c.restore(); } M = [1, 0, 0, 1]; TX = TY = 0; flush(); };
    // carving: an incised cut is a dark groove with a lit lower-right lip; a relief is a raised face with a lit
    // upper-left edge and a shadow to the lower-right. Light always comes from the top-left, whatever the mirroring.
    const passes = (o) => (o.raise
      ? [[u * 1.1, u * 1.1, o.shadow || hexA(m.dark, 0.8)], [-u * 0.9, -u * 0.9, hexA(m.lite, 0.55 + 0.4 * m.shine)], [0, 0, o.face || m.face]]
      : [[u * 0.9, u * 0.9, hexA(m.lite, 0.25 + 0.4 * m.shine)], [0, 0, o.deep || hexA(m.dark, 0.82)]]);
    const paint = (st, o) => { if (o.lw) { c.lineWidth = o.lw; c.strokeStyle = st; c.stroke(); } else { c.fillStyle = st; c.fill(); } };
    const carve = (path, o = {}) => { for (const [ox, oy, st] of passes(o)) onHalves(ox, oy, (s, sg) => { c.beginPath(); if (path(s, sg) !== false) paint(st, o); }, o.only); };
    const carveCorners = (path, o = {}) => { for (const [ox, oy, st] of passes(o)) onCorners(ox, oy, () => { c.beginPath(); if (path() !== false) paint(st, o); }); };
    const runeSides = kind === 'spell' && LV >= 1 ? (s) => s.k === 'top' || s.k === 'bottom' : null; // spells: runes along the top and bottom
    const ornSides = runeSides ? (s) => !runeSides(s) : null;
    // faceted carving: every facet takes its tone from the way it faces the light (in screen space, whatever the
    // mirroring), which is what makes chip-carving, studs and leaves read as cut / raised even a few pixels across
    const LX = Math.cos(-2.1), LY = Math.sin(-2.1);
    const dirG = (dx, dy) => { const gx = M[0] * dx + M[2] * dy, gy = M[1] * dx + M[3] * dy, L = Math.hypot(gx, gy) || 1; return (gx * LX + gy * LY) / L; };
    const loc = (ox, oy) => { const [a, b2, c2, d] = M, det = a * d - b2 * c2 || 1; return [(d * ox - c2 * oy) / det, (-b2 * ox + a * oy) / det]; }; // a screen offset in local terms
    const TC = new Map(), tone = (base, k) => { const q = Math.round(k * 40), key = base + q; let v = TC.get(key); if (!v) { k = q / 40; v = sh(base, k > 0 ? k * 0.62 * (0.6 + 0.4 * m.shine) : k * 0.6); TC.set(key, v); } return v; };
    const tri = (x1, y1, x2, y2, x3, y3, st) => { // batched, nudged out a hair so neighbouring facets leave no seam
      const cx = (x1 + x2 + x3) / 3, cy = (y1 + y2 + y3) / 3, a = bat(FB, st), e = u * 0.4;
      [[x1, y1], [x2, y2], [x3, y3]].forEach(([x, y], i) => { const dx = x - cx, dy = y - cy, L = Math.hypot(dx, dy) || 1; a.push([i ? 1 : 0, ...P(x + (dx / L) * e, y + (dy / L) * e)]); }); a.push([3]); };
    const facets = (pts, cut, base = m.face) => { // a pocket cut into the surface, or a pyramid standing out of it
      let ax = 0, ay = 0; for (const [x, y] of pts) { ax += x / pts.length; ay += y / pts.length; }
      for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length], mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        tri(x1, y1, x2, y2, ax, ay, tone(base, dirG(cut ? ax - mx : mx - ax, cut ? ay - my : my - ay) * (cut ? 0.9 : 1))); }
      if (cut) { const a = bat(SB, hexA(m.dark, 0.35) + '@' + u * 0.8); pts.forEach(([x, y], i) => a.push([i ? 1 : 0, ...P(x, y)])); a.push([3]); }
    };
    const leaf = (x, y, a, L, wd, cut, base = m.face) => { // a two-faceted leaf from (x, y) along angle a, split by its midrib (batched)
      const tx = x + Math.cos(a) * L, ty = y + Math.sin(a) * L, mx = (x + tx) / 2, my = (y + ty) / 2, px = -Math.sin(a) * wd, py = Math.cos(a) * wd;
      if (!cut) { const [ox, oy] = loc(u, u), sh2 = bat(FB, hexA(m.dark, 0.7)); sh2.push([0, ...P(x + ox, y + oy)], [2, ...P(mx + px * 2 + ox, my + py * 2 + oy), ...P(tx + ox, ty + oy)], [2, ...P(mx - px * 2 + ox, my - py * 2 + oy), ...P(x + ox, y + oy)], [3]); }
      for (const sd of [1, -1]) { const k = dirG(cut ? -px * sd : px * sd, cut ? -py * sd : py * sd); bat(FB, tone(base, k)).push([0, ...P(x, y)], [2, ...P(mx + px * 2 * sd, my + py * 2 * sd), ...P(tx, ty)], [3]); }
      bat(SB, hexA(m.dark, cut ? 0.4 : 0.55) + '@' + u * 0.7).push([0, ...P(x, y)], [2, ...P(mx + px * 2, my + py * 2), ...P(tx, ty)], [2, ...P(mx - px * 2, my - py * 2), ...P(x, y)]);
    };
    const dome = (x, y, r, base = m.face, rim = true) => { // a domed boss / pearl / rivet head
      if (rim) { const [ox, oy] = loc(u * 0.8, u * 0.8); c.fillStyle = hexA(m.dark, 0.75); c.beginPath(); c.arc(x + ox, y + oy, r + u * 0.6, 0, 7); c.fill(); }
      const [hx, hy] = loc(LX * r * 0.45, LY * r * 0.45); // keep the highlight toward the light on screen
      const g = c.createRadialGradient(x + hx, y + hy, r * 0.05, x, y, r); g.addColorStop(0, sh(base, 0.6)); g.addColorStop(0.55, base); g.addColorStop(1, sh(base, -0.45));
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    };

    // ---- glow (gold / platinum) ----
    if (idx >= 4 && !opt.plain) { c.save(); c.shadowColor = idx >= 5 ? 'rgba(200,190,255,0.95)' : 'rgba(255,205,80,0.9)'; c.shadowBlur = (idx >= 5 ? 5 : 4) * K; c.strokeStyle = idx >= 5 ? 'rgba(230,225,255,0.9)' : 'rgba(255,220,120,0.9)'; c.lineWidth = 1; c.beginPath(); rrPath(c, -0.5, -0.5, w + 1, h + 1, R + 0.5); c.stroke(); c.restore(); }
    // ---- drop shadow and outline ----
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); rrPath(c, -1, 0, w + 2, h + 1.8, R + 1); rrPath(c, b, b, w - b * 2, h - b * 2, ri); c.fill('evenodd');
    c.fillStyle = '#0c0709'; c.beginPath(); rrPath(c, -1, -1, w + 2, h + 2, R + 1); rrPath(c, b, b, w - b * 2, h - b * 2, ri); c.fill('evenodd');

    // ---- the material ----
    c.save(); ring(0, b); c.clip('evenodd');
    if (m.name === 'wood') { // four boards mitred at the corners, the grain running along each, each a slightly different tone
      const boards = [[[0, 0], [w, 0], [w - b, b], [b, b]], [[0, h], [w, h], [w - b, h - b], [b, h - b]], [[0, 0], [b, b], [b, h - b], [0, h]], [[w, 0], [w - b, b], [w - b, h - b], [w, h]]];
      boards.forEach((pts, i) => {
        c.save(); c.beginPath(); const mx = (pts[0][0] + pts[2][0]) / 2, my = (pts[0][1] + pts[2][1]) / 2;
        pts.forEach(([x, y], j) => { const ex = x + Math.sign(x - mx) * 0.4, ey = y + Math.sign(y - my) * 0.4; j ? c.lineTo(ex, ey) : c.moveTo(ex, ey); }); c.clip();
        c.fillStyle = sh(m.stops[1], (Rn() - 0.5) * 0.14 + (i === 0 ? 0.05 : i === 1 ? -0.05 : 0)); c.fillRect(-1, -1, w + 2, h + 2);
        const hz = i < 2, len = hz ? w : h, n = Math.max(5, Math.round(b * K * 0.9));
        for (let k = 0; k < n; k++) { const o = (b * (k + Rn() * 0.8)) / n, ph = Rn() * 9, fq = 0.05 + Rn() * 0.12, amp = 0.1 + Rn() * 0.3 * Math.min(1, b / 6);
          c.strokeStyle = Rn() < 0.72 ? hexA(m.dark, 0.16 + Rn() * 0.24) : hexA(m.lite, 0.1 + Rn() * 0.12); c.lineWidth = u * (0.7 + Rn() * 0.7);
          c.beginPath(); for (let p = -1; p <= len + 3; p += 3) { const q = (i === 1 ? h - o : i === 3 ? w - o : o) + Math.sin(p * fq + ph) * amp; hz ? c.lineTo(p, q) : c.lineTo(q, p); } c.stroke(); }
        if (LV >= 1 && Rn() < 0.6) { const p = len * (0.25 + Rn() * 0.5), q = b * (0.35 + Rn() * 0.3), kx = hz ? p : i === 3 ? w - q : q, ky = hz ? (i === 1 ? h - q : q) : p; // a knot
          for (let r = 3; r >= 1; r--) { c.strokeStyle = hexA(m.dark, 0.18 + (3 - r) * 0.12); c.lineWidth = u; c.beginPath(); c.ellipse(kx, ky, (hz ? 1.6 : 0.7) * r * b * 0.09, (hz ? 0.7 : 1.6) * r * b * 0.09, 0, 0, 7); c.stroke(); } }
        c.restore(); });
    } else if (stone) { // dressed stone blocks: each its own tone, bevelled joints, chisel speckle, moss in a few joints
      c.fillStyle = m.stops[1]; c.fillRect(-1, -1, w + 2, h + 2);
      onHalves(0, 0, (s) => { const n = Math.max(1, Math.round(s.L / (b * 2.2))), bl = s.L / n;
        for (let k = 0; k < n; k++) { const t = (Rn() - 0.5) * 0.22; c.fillStyle = t > 0 ? `rgba(255,255,255,${t})` : `rgba(0,0,0,${-t})`; c.fillRect(k * bl, -fm - 1, bl, b + 2); } });
      for (const st of ['rgba(0,0,0,0.16)', 'rgba(255,255,255,0.18)']) { c.fillStyle = st; c.beginPath(); for (let i = 0; i < (w + h) * b * 0.3; i++) { const r = u * (0.6 + Rn() * 0.9), x = Rn() * w, y = Rn() * h; if (x > b * 1.2 && x < w - b * 1.2 && y > b * 1.2 && y < h - b * 1.2) continue; c.rect(x, y, r, r); } c.fill(); }
    } else { // metals: a polished diagonal sweep of light
      const gr = c.createLinearGradient(0, 0, w * 0.6, h);
      gr.addColorStop(0, m.stops[0]); gr.addColorStop(0.32, m.stops[1]); gr.addColorStop(0.72, m.stops[2]); gr.addColorStop(1, m.stops[3]);
      c.fillStyle = gr; c.fillRect(-1, -1, w + 2, h + 2);
      if (m.name === 'copper') { // hammered: little dents, each lit on its lower-right inside
        const rr0 = b * 0.12; if (rr0 * K >= 0.9) for (let i = 0; i < (w + h) * 2 * b / (rr0 * rr0 * 30); i++) {
          const x = Rn() * w, y = Rn() * h, r = rr0 * (0.7 + Rn() * 0.7);
          c.fillStyle = 'rgba(70,20,0,0.32)'; c.beginPath(); c.arc(x - r * 0.25, y - r * 0.25, r, 0, 7); c.fill();
          c.fillStyle = 'rgba(255,225,190,0.4)'; c.beginPath(); c.arc(x + r * 0.3, y + r * 0.3, r * 0.65, 0, 7); c.fill(); } }
      else { // silver / gold / platinum: brushed grain along each side, polish streaks
        c.lineWidth = u * 0.8; for (let i = 0; i < b * K * 0.7; i++) { const o = Rn() * b; c.strokeStyle = Rn() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)';
          c.beginPath(); c.moveTo(0, o); c.lineTo(w, o); c.moveTo(0, h - o); c.lineTo(w, h - o); c.moveTo(o, 0); c.lineTo(o, h); c.moveTo(w - o, 0); c.lineTo(w - o, h); c.stroke(); }
        c.fillStyle = 'rgba(255,255,255,0.28)'; for (let i = 0; i < 3; i++) { const x = w * (0.18 + i * 0.32); c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 2.2, 0); c.lineTo(x - 2.2, h); c.lineTo(x - 4.4, h); c.fill(); }
        if (idx >= 5) for (let i = 0; i < 5; i++) { c.fillStyle = ['rgba(255,170,220,0.12)', 'rgba(170,220,255,0.14)', 'rgba(200,255,220,0.1)'][i % 3]; c.fillRect(0, (h / 5) * i, w, h / 10); }
      }
    }
    // ---- the profile: each sliver of the band shaded by its slope and which way its side faces the light ----
    {
      const LA = -2.1, Lx = Math.cos(LA), Ly = Math.sin(LA), hw = w / 2, hh = h / 2, rc = Math.max(R, b);
      const light = (phi) => { const cx = Math.cos(phi), cy = Math.sin(phi), t = Math.min(hw / Math.max(1e-6, Math.abs(cx)), hh / Math.max(1e-6, Math.abs(cy)));
        const px = cx * t, py = cy * t, qx = Math.max(-(hw - rc), Math.min(hw - rc, px)), qy = Math.max(-(hh - rc), Math.min(hh - rc, py));
        let nx = px - qx, ny = py - qy; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L; return nx * Lx + ny * Ly; };
      const N = 72, LT = []; for (let i = 0; i <= N; i++) LT.push(light((i / N) * Math.PI * 2));
      const conic = !!c.createConicGradient, n = Math.max(4, Math.ceil(b * K));
      const kW = 0.62 * m.shine + 0.12, kB = 0.62;
      for (let i = 0; i < n; i++) {
        const d0 = (i * b) / n, d1 = ((i + 1) * b) / n, sl = slope((i + 0.5) / n); if (Math.abs(sl) < 0.02) continue;
        for (const white of [true, false]) {
          let g; if (conic) { g = c.createConicGradient(0, hw, hh); for (let j = 0; j <= N; j++) { const I = sl * LT[j], a = white ? Math.max(0, I) * kW : Math.max(0, -I) * kB; g.addColorStop(j / N, white ? `rgba(255,255,255,${a.toFixed(3)})` : `rgba(0,0,0,${a.toFixed(3)})`); } }
          else { g = c.createLinearGradient(0, 0, w, h); const a0 = white ? Math.max(0, sl) * kW : Math.max(0, -sl) * kB, a1 = white ? Math.max(0, -sl) * kW : Math.max(0, sl) * kB; g.addColorStop(0, white ? `rgba(255,255,255,${a0})` : `rgba(0,0,0,${a0})`); g.addColorStop(0.5, 'rgba(128,128,128,0)'); g.addColorStop(1, white ? `rgba(255,255,255,${a1})` : `rgba(0,0,0,${a1})`); }
          c.fillStyle = g; ring(d0, d1); c.fill('evenodd');
        }
      }
    }
    // ---- stone: the joints, cut through the blocks, and moss growing in some of them ----
    if (stone) {
      const seams = (s) => { const n = Math.max(1, Math.round(s.L / (b * 2.2))), bl = s.L / n; for (let k = 0; k < n; k++) { c.moveTo(k * bl, -fm - 1); c.lineTo(k * bl, b - fm + 1); } c.moveTo(s.L, -fm - 1); c.lineTo(s.L, b - fm + 1); };
      carve(seams, { lw: Math.max(u * 1.1, b * 0.07) });
      onHalves(0, 0, (s) => { const n = Math.max(1, Math.round(s.L / (b * 2.2))), bl = s.L / n;
        for (let k = 1; k <= n; k++) { if (Rn() > 0.32) continue; const x = k * bl, y0 = -fm + b * (0.05 + Rn() * 0.2);
          for (let j = 0; j < 4 + Rn() * 5; j++) { const r = Math.max(u, b * (0.05 + Rn() * 0.06)); c.fillStyle = Rn() < 0.6 ? m.acc : m.acc2; c.beginPath(); c.arc(x + (Rn() - 0.5) * b * 0.45, y0 + Rn() * b * 0.35, r, 0, 7); c.fill(); } } });
    }
    c.restore();

    // ---- the carving on the field ----
    c.save(); ring(b * Z.f0, b * Z.f1); c.clip('evenodd');
    if (LV >= 1) {
      const lw = Math.max(u * 1.2, fh * 0.22), full = LV >= 2;
      if (m.name === 'wood') {
        if (full) { const p = fh * 1.9, e = fh * 0.88, r0 = u * 0.6; // chip-carving: a row of triangular pockets, alternately up and down, three facets each
          onHalves(0, 0, (s) => { for (let x = s.g + p * 0.1, i = 0; x + p / 2 <= s.L; x += p / 2, i++) { const dn = i % 2 === 0;
            facets(dn ? [[x + r0, -e], [x + p - r0, -e], [x + p / 2, e - r0]] : [[x + r0, e], [x + p - r0, e], [x + p / 2, -e + r0]], true, sh(m.stops[1], 0.06)); } }, ornSides); }
        else { carve((s) => { c.moveTo(s.g, 0); c.lineTo(s.L, 0); }, { lw, only: ornSides }); // a groove with notches cut across it
          onHalves(0, 0, (s) => { for (let x = s.g + fh * 1.2; x < s.L - fh * 0.5; x += fh * 2.4) facets([[x - fh * 0.5, 0], [x, -fh * 0.75], [x + fh * 0.5, 0], [x, fh * 0.75]], true, sh(m.stops[1], 0.06)); }, ornSides); }
      } else if (stone) { // a stud in the middle of each block, cut as a four-sided pyramid; ringed by a groove at full size
        onHalves(0, 0, (s) => { const n = Math.max(1, Math.round(s.L / (b * 2.2))), bl = s.L / n, r = fh * (full ? 0.62 : 0.5);
          for (let k = 0; k < n; k++) { const x = (k + 0.5) * bl; if (x < s.g + r * 0.5) continue; facets([[x, -r], [x + r, 0], [x, r], [x - r, 0]], false, sh(m.face, 0.04)); } }, ornSides);
        if (full) carve((s) => { const n = Math.max(1, Math.round(s.L / (b * 2.2))), bl = s.L / n, r = fh * 0.9; for (let k = 0; k < n; k++) { const x = (k + 0.5) * bl; if (x < s.g + r * 0.4) continue; c.moveTo(x, -r); c.lineTo(x + r, 0); c.lineTo(x, r); c.lineTo(x - r, 0); c.closePath(); } }, { lw: Math.max(u, fh * 0.1), only: ornSides });
      } else if (m.name === 'copper') {
        if (full) { const st = fh * 0.78; // a twisted rope in relief: slanted strands, each lit on one flank
          onHalves(0, 0, (s) => { for (let x = s.g + st * 0.4; x < s.L - st * 0.2; x += st) leaf(x - fh * 0.55, fh * 0.62, -0.9, fh * 1.6, fh * 0.2, false, sh(m.face, 0.02)); }, ornSides); }
        else onHalves(0, 0, (s) => { for (let x = s.g + fh * 1.1; x < s.L - fh * 0.4; x += fh * 2.2) dome(x, 0, fh * 0.5); }, ornSides); // domed rivets
      } else if (m.name === 'silver') {
        if (full) { const st = fh * 2.2; // bright-cut engraving: faceted lozenges and punched dots between two engraved lines
          carve((s) => { c.moveTo(s.g, -fh * 0.8); c.lineTo(s.L, -fh * 0.8); c.moveTo(s.g, fh * 0.8); c.lineTo(s.L, fh * 0.8); }, { lw: Math.max(u, fh * 0.1), only: ornSides });
          onHalves(0, 0, (s) => { for (let x = s.g + st * 0.5; x < s.L - fh * 0.6; x += st) { facets([[x - fh * 0.82, 0], [x, -fh * 0.52], [x + fh * 0.82, 0], [x, fh * 0.52]], true);
            if (x + st * 0.5 < s.L - fh * 0.3) { c.fillStyle = hexA(m.dark, 0.8); c.beginPath(); c.arc(x + st * 0.5, 0, fh * 0.15, 0, 7); c.fill(); } } }, ornSides); }
        else { carve((s) => { c.moveTo(s.g, -fh * 0.55); c.lineTo(s.L, -fh * 0.55); c.moveTo(s.g, fh * 0.55); c.lineTo(s.L, fh * 0.55); }, { lw: Math.max(u, fh * 0.14), only: ornSides });
          onHalves(0, 0, (s) => { for (let x = s.g + fh; x < s.L - fh * 0.3; x += fh * 2) facets([[x - fh * 0.32, 0], [x, -fh * 0.32], [x + fh * 0.32, 0], [x, fh * 0.32]], true); }, ornSides); }
      } else if (m.name === 'gold') {
        if (full) { const st = fh * 1.3; // a relief laurel: a stem with leaves in pairs, pointing out toward the corners
          carve((s) => { c.moveTo(s.g, 0); c.lineTo(s.L, 0); }, { raise: true, lw: Math.max(u, fh * 0.14), only: ornSides });
          onHalves(0, 0, (s) => { for (let x = s.g + st * 0.2; x < s.L - st * 0.75; x += st) { leaf(x, 0, -0.55, fh * 1.4, fh * 0.4, false); leaf(x, 0, 0.55, fh * 1.4, fh * 0.4, false); } }, ornSides); }
        else onHalves(0, 0, (s) => { for (let x = s.g + fh * 0.9; x < s.L - fh * 0.3; x += fh * 1.8) dome(x, 0, fh * 0.45); }, ornSides); // a string of pearls
      } else { // platinum: ruby cabochons set along the field, with raised filigree scrolls between them at full size
        const ruby = (x, r) => { c.fillStyle = '#0c0709'; c.beginPath(); c.arc(x, 0, r + u * 0.8, 0, 7); c.fill(); dome(x, 0, r, m.acc, false); };
        if (full) { const st = fh * 3.0;
          onHalves(0, 0, (s) => { for (let x = s.g + st * 0.5; x < s.L - fh * 0.6; x += st) { for (const d of [-1, 1]) { const cx = x + d * st * 0.25;
              c.lineWidth = Math.max(u * 1.2, fh * 0.2); for (const [ox, oy, st2] of [[...loc(u, u), hexA(m.dark, 0.8)], [...loc(-u * 0.8, -u * 0.8), m.lite], [0, 0, m.face]]) { c.strokeStyle = st2; c.beginPath(); c.arc(cx + ox, -fh * 0.3 * d + oy, fh * 0.48, d > 0 ? Math.PI * 0.1 : Math.PI * 1.1, d > 0 ? Math.PI * 1.25 : Math.PI * 2.25); c.stroke(); } }
            ruby(x, fh * 0.42); } }, ornSides); }
        else onHalves(0, 0, (s) => { for (let x = s.g + fh * 1.1; x < s.L - fh * 0.4; x += fh * 2.2) ruby(x, fh * 0.42); }, ornSides);
      }
      if (runeSides) { // engraved runes for spells
        carve((s) => { const gw = fh * 0.95, step = fh * 1.3, gh = fh * 0.78; let i = s.k === 'top' ? 0 : 5;
          for (let x = s.g + fh * 0.4; x + gw * 0.6 < s.L; x += step, i++) for (const [x1, y1, x2, y2] of RUNES[(i * 7 + (s.k === 'top' ? 3 : 1)) % RUNES.length]) { c.moveTo(x + x1 * gw, y1 * gh); c.lineTo(x + x2 * gw, y2 * gh); } }, { lw: Math.max(u * 1.05, fh * 0.15), only: runeSides });
      }
    }
    c.restore();
    if (m.name === 'copper' && LV >= 1) { // verdigris gathered in the cove between the bead and the field, thickest toward the corners
      c.save(); ring(b * 0.16, b * 0.3); c.clip('evenodd');
      onHalves(0, 0, (s) => { for (let x = s.g; x < s.L + cs; x += Math.max(u, fh * 0.3)) { const k = Math.max(0, (x - s.L * 0.45) / (s.L * 0.55 + cs)); if (Rn() > 0.25 + k * 0.6) continue;
        c.fillStyle = hexA(Rn() < 0.6 ? m.acc : m.acc2, 0.45 + Rn() * 0.35); c.beginPath(); c.arc(x, -fh - b * (0.01 + Rn() * 0.06), Math.max(u * 0.8, b * (0.025 + Rn() * 0.04)), 0, 7); c.fill(); } });
      c.restore(); }

    // ---- the inner lip and the cast shadow onto the art ----
    c.fillStyle = '#0c0709'; c.beginPath(); rrPath(c, b - u * 0.6, b - u * 0.6, w - b * 2 + u * 1.2, h - b * 2 + u * 1.2, ri + u * 0.6); rrPath(c, b + u, b + u, w - b * 2 - u * 2, h - b * 2 - u * 2, Math.max(0, ri - u)); c.fill('evenodd');
    c.save(); c.beginPath(); rrPath(c, b, b, w - b * 2, h - b * 2, ri); c.clip();
    const sd = Math.max(2, b * 1.15);
    let g2 = c.createLinearGradient(0, b, 0, b + sd); g2.addColorStop(0, 'rgba(0,0,0,0.55)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(b, b, w - b * 2, sd);
    g2 = c.createLinearGradient(b, 0, b + sd, 0); g2.addColorStop(0, 'rgba(0,0,0,0.42)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(b, b, sd, h - b * 2);
    g2 = c.createLinearGradient(w - b, 0, w - b - sd * 0.7, 0); g2.addColorStop(0, 'rgba(0,0,0,0.22)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(w - b - sd, b, sd, h - b * 2);
    c.restore();

    // ---- corner pieces (kept on the band, never over the art) ----
    c.save(); ring(-1, b); c.clip('evenodd');
    if (m.name === 'wood') {
      carveCorners(() => { c.moveTo(R * 0.3, R * 0.3); c.lineTo(b, b); }, { lw: Math.max(u, b * 0.06) }); // the mitre joint
      if (b >= 4) { const p = b * 0.5, r = Math.max(u * 1.3, b * 0.15); // a square peg pinning it
        onCorners(0, 0, () => facets([[p - r, p - r], [p + r, p - r], [p + r, p + r], [p - r, p + r]], false, sh(m.stops[1], -0.1))); }
    } else if (stone) { // corner caps: a raised block with a stud cut as a pyramid
      const q = cs * 0.92;
      carveCorners(() => { c.rect(0, 0, q, q); }, { raise: true, face: sh(m.face, 0.06) });
      onCorners(0, 0, () => { const g = c.createLinearGradient(0, 0, q, q); g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0.12)'); c.fillStyle = g; c.fillRect(0, 0, q, q);
        const r = q * 0.3; facets([[q / 2, q / 2 - r], [q / 2 + r, q / 2], [q / 2, q / 2 + r], [q / 2 - r, q / 2]], false, sh(m.face, 0.1)); });
      if (LV >= 1) onCorners(0, 0, () => { if (Rn() < 0.5) for (let j = 0; j < 5; j++) { c.fillStyle = Rn() < 0.6 ? m.acc : m.acc2; c.beginPath(); c.arc(q * (0.75 + Rn() * 0.3), q * (0.02 + Rn() * 0.15), Math.max(u, b * 0.07), 0, 7); c.fill(); } });
    } else {
      const s2 = b * (1.45 + (idx - 2) * 0.15);
      const plate = () => { c.moveTo(0, 0); c.lineTo(s2 * 1.45, 0); c.quadraticCurveTo(s2 * 1.2, s2 * 0.35, s2 * 0.95, s2 * 0.42); c.quadraticCurveTo(s2 * 0.55, s2 * 0.55, s2 * 0.42, s2 * 0.95); c.quadraticCurveTo(s2 * 0.35, s2 * 1.2, 0, s2 * 1.45); c.closePath(); };
      carveCorners(plate, { raise: true, face: m.face }); // a cast corner bracket with a scalloped edge
      onCorners(0, 0, () => { const g = c.createLinearGradient(0, 0, s2, s2); g.addColorStop(0, hexA(m.lite, 0.45)); g.addColorStop(1, 'rgba(0,0,0,0.25)'); c.fillStyle = g; c.beginPath(); plate(); c.fill(); });
      if (LV >= 1) {
        if (m.name === 'gold') onCorners(0, 0, () => { leaf(s2 * 0.3, s2 * 0.3, 0.12, s2 * 1.0, s2 * 0.1, false); leaf(s2 * 0.3, s2 * 0.3, Math.PI / 2 - 0.12, s2 * 1.0, s2 * 0.1, false); }); // acanthus along both arms
        else if (m.name === 'silver') onCorners(0, 0, () => { leaf(s2 * 0.32, s2 * 0.32, 0.1, s2 * 0.95, s2 * 0.09, true); leaf(s2 * 0.32, s2 * 0.32, Math.PI / 2 - 0.1, s2 * 0.95, s2 * 0.09, true); });
        else carveCorners(() => { c.moveTo(s2 * 0.86, s2 * 0.3); c.arc(s2 * 0.64, s2 * 0.3, s2 * 0.22, 0, Math.PI * 1.5, true); c.moveTo(s2 * 0.3, s2 * 0.86); c.arc(s2 * 0.3, s2 * 0.64, s2 * 0.22, Math.PI / 2, Math.PI * 2, false); }, { lw: Math.max(u, b * 0.08) }); // engraved curls
      }
      if (idx < 5) onCorners(0, 0, () => dome(s2 * 0.32, s2 * 0.32, Math.max(0.55, b * 0.17)));
    }
    c.restore();
    // ---- crest (gold: crown, platinum: winged crown) and rays ----
    if (idx >= 4 && !opt.plain) {
      const cx = w / 2, cy = b * 0.45 - b * 0.5, cr = b * (idx >= 5 ? 2.45 : 2.15);
      if (idx >= 5) { c.fillStyle = '#0c0709'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * cr * 0.6, cy); c.quadraticCurveTo(cx + s * cr * 1.35, cy - cr * 0.8, cx + s * cr * 1.75, cy + cr * 0.1); c.quadraticCurveTo(cx + s * cr * 1.15, cy + cr * 0.05, cx + s * cr * 0.6, cy + cr * 0.45); c.fill(); }
        for (const s of [-1, 1]) { const wg = c.createLinearGradient(cx, cy - cr, cx + s * cr * 1.6, cy); wg.addColorStop(0, m.lite); wg.addColorStop(1, m.stops[2]); c.fillStyle = wg; c.beginPath(); c.moveTo(cx + s * cr * 0.6, cy + 0.3); c.quadraticCurveTo(cx + s * cr * 1.28, cy - cr * 0.65, cx + s * cr * 1.6, cy + cr * 0.06); c.quadraticCurveTo(cx + s * cr * 1.1, cy + cr * 0.02, cx + s * cr * 0.6, cy + cr * 0.32); c.fill();
          c.strokeStyle = hexA(m.dark, 0.55); c.lineWidth = Math.max(u, b * 0.05); for (let f = 0; f < 3; f++) { const k2 = 0.75 + f * 0.28; c.beginPath(); c.moveTo(cx + s * cr * (0.62 + f * 0.05), cy + cr * 0.2); c.quadraticCurveTo(cx + s * cr * k2, cy - cr * 0.25, cx + s * cr * (k2 + 0.3), cy + cr * 0.02); c.stroke(); } } } // feathers
      c.fillStyle = '#0c0709'; c.beginPath(); c.moveTo(cx - cr - 0.6, cy + cr * 0.55); c.lineTo(cx - cr - 0.6, cy - cr * 0.55); c.lineTo(cx - cr * 0.5, cy - cr * 0.15); c.lineTo(cx, cy - cr * 1.05); c.lineTo(cx + cr * 0.5, cy - cr * 0.15); c.lineTo(cx + cr + 0.6, cy - cr * 0.55); c.lineTo(cx + cr + 0.6, cy + cr * 0.55); c.fill();
      const kg = c.createLinearGradient(cx, cy - cr, cx, cy + cr * 0.5); kg.addColorStop(0, m.lite); kg.addColorStop(0.5, m.stops[1]); kg.addColorStop(1, m.dark);
      c.fillStyle = kg; c.beginPath(); c.moveTo(cx - cr, cy + cr * 0.45); c.lineTo(cx - cr, cy - cr * 0.4); c.lineTo(cx - cr * 0.5, cy - cr * 0.02); c.lineTo(cx, cy - cr * 0.9); c.lineTo(cx + cr * 0.5, cy - cr * 0.02); c.lineTo(cx + cr, cy - cr * 0.4); c.lineTo(cx + cr, cy + cr * 0.45); c.fill();
      c.strokeStyle = hexA(m.lite, 0.8); c.lineWidth = Math.max(u, b * 0.06); c.beginPath(); c.moveTo(cx - cr + 0.4, cy - cr * 0.32); c.lineTo(cx - cr * 0.5, cy + cr * 0.06); c.lineTo(cx, cy - cr * 0.8); c.stroke(); // its lit edge
      c.fillStyle = hexA(m.dark, 0.5); c.fillRect(cx - cr, cy + cr * 0.18, cr * 2, Math.max(u, cr * 0.1)); // the band of the crown
      for (const s of [-1, 0, 1]) { c.fillStyle = s ? col : '#fff'; c.beginPath(); c.arc(cx + s * cr, cy - cr * (s ? 0.42 : 0.92), Math.max(0.45, b * 0.18), 0, 7); c.fill(); }
    }
    if (idx >= 5 && !opt.plain) {
      c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 0.35;
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * b * 1.6, b * 0.45 + Math.sin(a) * b * 1.6); c.lineTo(w / 2 + Math.cos(a) * b * 2.6, b * 0.45 + Math.sin(a) * b * 2.6); c.stroke(); }
    }
    // ---- gems: bigger and more numerous with rarity ----
    if (gemsOn) {
      const add = (x, y, r) => { gem(c, x, y, r, col, set); gems.push({ x, y, r }); };
      add(w / 2, b * 0.45, gemR);
      if (idx >= 2) add(w / 2, h - b * 0.5, gemB);
      if (idx >= 3) { add(b * 0.5, h / 2, gemS); add(w - b * 0.5, h / 2, gemS); }
      if (idx >= 5) [[b * 0.62, b * 0.62], [w - b * 0.62, b * 0.62], [b * 0.62, h - b * 0.62], [w - b * 0.62, h - b * 0.62]].forEach(([x, y]) => add(x, y, b * 0.62));
    }
    const out = { cv, b, R, ri, gems, pad, K }; frameCache.set(key, out); return out;
  }
  // draw a cached frame with its top-left at (x, y): copied 1:1 onto whole device pixels when the context isn't tilted or
  // scaled (crisp), otherwise resampled smoothly (a lifted, tilting card)
  function blitFrame(c, fr, x, y) {
    const t = c.getTransform ? c.getTransform() : null;
    if (t && Math.abs(t.b) < 1e-4 && Math.abs(t.c) < 1e-4 && Math.abs(t.a - fr.K) < fr.K * 0.004 && Math.abs(t.d - fr.K) < fr.K * 0.004) {
      const dx = Math.round(t.a * (x - fr.pad) + t.e), dy = Math.round(t.d * (y - fr.pad) + t.f);
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(fr.cv, dx, dy); c.restore();
    } else { const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = true; c.drawImage(fr.cv, x - fr.pad, y - fr.pad, fr.cv.width / fr.K, fr.cv.height / fr.K); c.imageSmoothingEnabled = sm; }
  }
  // a frame round any box (item tiles, relics): rarity material, optional gem colour (false: none), plain: no crest or glow
  G.drawFrame = (c, rarity, x, y, w, h, o = {}) => { w = Math.round(w); h = Math.round(h); const fr = buildFrame(rarity, w, h, 'item', o); blitFrame(c, fr, Math.round(x), Math.round(y)); return fr; };

  // ---------- stat emblems: hand-made pixel art (native res, scaled by whole numbers) ----------
  // G.CARD_STAT_STYLE: 'A' = number over sword / inside shield / inside heart along the bottom (default)
  //                    'B' = compact row, small icon beside each number
  //                    'C' = corner emblems: sword bottom-left, heart bottom-right, shield under the cost coin
  G.CARD_STAT_STYLE = G.CARD_STAT_STYLE || 'A';
  const PIX = {};
  function pixSprite(kind) {
    if (PIX[kind]) return PIX[kind];
    const pal = { L: '#f2f6fa', S: '#9aa8ba', Y: '#ffe27a', G: '#e0a428', O: '#a0661a', B: '#7a4422', b: '#4a2814',
      r: '#d42a44', l: '#ff6e80', h: '#ffd2da', d: '#8a1022' };
    let w, hgt, cells = [];
    if (kind === 'sword') { // an upright silver broadsword: wide blade with a fuller (the number sits on it), steel crossguard, leather grip, pommel
      const rows = [
        '.......e.......', '......elm......', '.....elLmd.....', '....elLfmmd....', '....elLfmmd....', '....elLfmmd....', '....elLfmmd....', '....elLfmmd....',
        '....elLfmmd....', '....elLfmmd....', '....elLfmmd....', '.hhhhhhhhhhhhh.', 'gssssssssssssss', 'g.............g', '......tTt......', '......TtT......', '.....pPPpp.....', '......ppp......'];
      const SW = { e: '#f4f7fb', l: '#d6dee8', L: '#bcc7d4', f: '#7f8ca0', m: '#a6b2c2', d: '#717e92', h: '#e4eaf2', s: '#7c899c', g: '#56627a',
        t: '#5a3820', T: '#7a5232', p: '#b8c3d0', P: '#eef2f7' };
      w = 17; hgt = 20; rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') cells.push([x + 1, y + 1, SW[ch]]); }));
    } else if (kind === 'heart') {
      const rows = ['..lll.....rrr..', '.lhhll...rrrrr.', 'lhhhlll.rrrrrrr', 'lhhllllrrrrrrrr', 'lhlllrrrrrrrrrd', 'llrrrrrrrrrrrrd', '.rrrrrrrrrrrrd.',
        '..rrrrrrrrrrd..', '...rrrrrrrrd...', '....rrrrrrd....', '.....rrrrd.....', '......rrd......', '.......d.......'];
      w = 17; hgt = 15; rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') cells.push([x + 1, y + 1, ch]); }));
    } else { // heater shield with a light and a dark half, rim and highlight
      const hw = [5, 6, 6, 6, 6, 6, 6, 6, 5, 5, 4, 3, 2, 1], C = 6; w = 15; hgt = 16;
      const inside = (x, y) => y >= 0 && y < hw.length && Math.abs(x - C) <= hw[y];
      for (let y = 0; y < hw.length; y++) for (let x = C - hw[y]; x <= C + hw[y]; x++) {
        const rim = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
        const leftTop = x <= C && y <= 7;
        cells.push([x + 1, y + 1, rim ? (leftTop ? '#cfe0fa' : '#2a3f78') : x < C ? '#4f6fbe' : x === C ? '#6d8ad0' : '#3d58a2']);
      }
      cells.push([3, 3, '#e8f0ff'], [4, 2, '#e8f0ff'], [3, 4, '#c8d8f4']);
    }
    const [cv, g] = G.Art.canvas(w, hgt);
    for (const [x, y, k] of cells) { g.fillStyle = pal[k] || k; g.fillRect(x, y, 1, 1); }
    G.Art.finish(cv, { seed: 7, noise: 0, grad: 0.06, outline: '#140c10' });
    return (PIX[kind] = cv);
  }
  G.statSprite = pixSprite; // the card stat emblems (sword / shield / heart), also used by the details panel
  const blit = (c, kind, cx, cy, k) => { const cv = pixSprite(kind); c.imageSmoothingEnabled = false; c.drawImage(cv, Math.round(cx - (cv.width * k) / 2), Math.round(cy - (cv.height * k) / 2), cv.width * k, cv.height * k); return cv; };
  // one number size per card width (smaller than before); every number on a card uses it
  const statLayout = (c, w) => ({ NUM: Math.max(9, Math.min(12.5, Math.round(w * 0.25) / 2)), k: w >= 104 ? 2 : 1 });
  function drawStats(c, st, def, w, h, ax, ay, aw, ah, NUM, k, style) {
    const atk = G.fmtNum(st.atk), arm = String(st.armor), hp = G.fmtNum(st.hp);
    if (style === 'B') { // compact row: icon beside number
      const ki = 1, iy = ay + ah - Math.round(NUM * 0.8) - 1;
      c.font = `700 ${NUM}px ${G.FONT}`;
      const groups = [['sword', atk, '#fff3d6'], ['shield', arm, '#e8f0ff'], ['heart', hp, '#ffe0e4']];
      const slot = aw / 3;
      groups.forEach(([kind, v, col], i) => { const gx = ax + slot * i + 1, cv = pixSprite(kind);
        blit(c, kind, gx + (cv.width * ki) / 2, iy, ki);
        G.txt(c, v, gx + cv.width * ki + 1, iy + 0.5, col, NUM, 'left', true); });
      return iy - 8;
    }
    if (style === 'C') { // corners
      const by = ay + ah - (8 * k) - 1;
      blit(c, 'sword', ax + 8 * k, by + 0.5 * k, k); G.txt(c, atk, ax + 8 * k + 0.5, by - 1 * k, '#ffffff', NUM, 'center', true);
      blit(c, 'heart', ax + aw - 7 * k, by, k); G.txt(c, hp, ax + aw - 7 * k, by - k * 0.5, '#ffffff', NUM, 'center', true);
      const cr = Math.max(6, Math.round(NUM * 0.72)), sy2 = ay + cr * 2 + 4 + 7 * k;
      blit(c, 'shield', ax + aw - cr - 1, sy2, k); G.txt(c, arm, ax + aw - cr - 1, sy2 - k * 0.5, '#ffffff', NUM, 'center', true);
      return by - 8 * k;
    }
    // A (default): sword / shield / heart evenly along the bottom, numbers on top
    // the three numbers share one size that always fits a third of the card (outline included): wide fonts, small screens
    // or three-digit stats shrink the numbers a little instead of running them into each other
    c.font = `700 ${NUM}px ${G.FONT}`;
    const slot = aw / 3 - 1, wMax = Math.max(c.measureText(atk).width, c.measureText(arm).width, c.measureText(hp).width);
    if (wMax + Math.max(2, NUM / 3.5) > slot) { let n2 = NUM; while (n2 > 6 && wMax * n2 / NUM + Math.max(2, n2 / 3.5) > slot) n2 -= 0.25; NUM = n2; }
    const cy = ay + ah - Math.round(8.5 * k) - 1, s1 = ax + aw / 6, s2 = ax + aw / 2, s3 = ax + aw * 5 / 6;
    blit(c, 'sword', s1, cy + 0.5 * k, k); G.txt(c, atk, s1, cy - k, '#ffffff', NUM, 'center', true); // the number sits on the blade, guard and grip below it
    blit(c, 'shield', s2, cy, k); G.txt(c, arm, s2, cy - k * 0.5, '#ffffff', NUM, 'center', true);
    blit(c, 'heart', s3, cy - k * 0.5, k); G.txt(c, hp, s3, cy - k, '#ffffff', NUM, 'center', true);
    return cy - 8 * k;
  }

  function drawArt(c, card, def, ax, ay, aw, ah, t, big, aw0 = aw) { // aw0: the window the art is sized for (a thicker frame doesn't shrink it)
    const tier = card.tier || 1;
    const base = G.RACES[def.race] || '#555';
    const gr = c.createLinearGradient(0, ay, 0, ay + ah);
    gr.addColorStop(0, sh(base, -0.05)); gr.addColorStop(0.55, sh(base, -0.5)); gr.addColorStop(1, sh(base, -0.78));
    c.fillStyle = gr; c.fillRect(ax, ay, aw, ah);
    let set = null; try { set = G.Art.sprite(def.sprite, tier); } catch (e) { set = null; }
    const f = set && set.walk && set.walk[0]; if (!f || !f.c) return;
    const face = f.face && f.face.r ? f.face : { x: f.ax, y: f.ay * 0.3, r: Math.max(3, (f.h || f.c.height) * 0.15) };
    const beast = f.c.width > f.c.height * 1.25; // wide creatures (dragons, wolves, wurms): face sits off-centre
    const fx = ax + aw * (beast ? 0.42 : 0.5), fy = ay + ah * (beast ? 0.36 : 0.32);
    const glow = c.createRadialGradient(fx, fy, 1, fx, fy, aw * 0.6), rar = G.RAR[def.rarity];
    glow.addColorStop(0, rar.idx >= 3 ? sh(rar.color, 0.1) + '88' : 'rgba(255,240,200,0.35)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = glow; c.fillRect(ax, ay, aw, ah);
    c.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 3; i++) { const rx = ax + aw * (0.15 + i * 0.32); c.beginPath(); c.moveTo(rx, ay); c.lineTo(rx + aw * 0.12, ay); c.lineTo(rx - aw * 0.1, ay + ah); c.lineTo(rx - aw * 0.22, ay + ah); c.fill(); }
    let z = (aw0 * (big ? 0.3 : 0.34)) / (2 * face.r);
    z = z >= 1 ? Math.max(1, Math.round(z + (beast ? 0.4 : 0))) : 1;
    const sx = Math.round(fx - face.x * z), sy = Math.round(fy - face.y * z);
    c.imageSmoothingEnabled = false;
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(fx, sy + f.ay * z, f.c.width * z * 0.25, 3 * z, 0, 0, 7); c.fill();
    c.drawImage(f.c, sx, sy, f.c.width * z, f.c.height * z);
    const vg = c.createRadialGradient(ax + aw / 2, ay + ah * 0.45, aw * 0.35, ax + aw / 2, ay + ah * 0.5, aw * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)'); c.fillStyle = vg; c.fillRect(ax, ay, aw, ah);
  }

  function drawSpellArt(c, card, def, ax, ay, aw, ah, t, aw0 = aw) {
    const col = def.bg || SPELL_BG[card.id] || '#5a3a8a';
    const gr = c.createRadialGradient(ax + aw / 2, ay + ah * 0.4, 2, ax + aw / 2, ay + ah * 0.45, aw * 0.9);
    gr.addColorStop(0, sh(col, 0.25)); gr.addColorStop(0.5, sh(col, -0.45)); gr.addColorStop(1, '#120a16');
    c.fillStyle = gr; c.fillRect(ax, ay, aw, ah);
    for (let i = 0; i < 10; i++) { const a = t * 0.8 + i * 0.63, r = aw * (0.22 + (i % 3) * 0.08);
      c.fillStyle = i % 2 ? 'rgba(255,255,255,0.55)' : sh(col, 0.5); c.fillRect(Math.round(ax + aw / 2 + Math.cos(a) * r), Math.round(ay + ah * 0.4 + Math.sin(a) * r * 0.8), aw > 80 ? 2 : 1, aw > 80 ? 2 : 1); }
    const ic = G.icons && G.icons[G.SPELL_ICON[card.id]];
    if (ic) { const s = Math.max(1, Math.floor((aw0 * 0.66) / 16)); c.imageSmoothingEnabled = false;
      c.drawImage(ic, Math.round(ax + aw / 2 - 8 * s), Math.round(ay + ah * 0.4 - 8 * s + Math.sin(t * 2) * Math.max(1, s * 0.4)), 16 * s, 16 * s); }
  }

  G.drawCard = (c, card, x, y, w, h, o = {}) => {
    const def = G.cardDef(card), rar = G.RAR[def.rarity], spell = card.kind === 'spell', t = o.time || 0, tier = card.tier || 1;
    w = Math.round(w); h = Math.round(h);
    const big = w >= 90, fr = buildFrame(def.rarity, w, h, spell ? 'spell' : 'unit'), b = fr.b;
    c.save(); c.translate(Math.round(x), Math.round(y));
    const ax = b, ay = b, aw = w - b * 2, ah = h - b * 2;
    c.save(); c.beginPath(); c.rect(ax, ay, aw, ah); c.clip();
    const aw0 = w - Math.max(3, Math.round(w * 0.06)) * 2; // the art keeps the size it had before the frames grew thicker
    if (spell) drawSpellArt(c, card, def, ax, ay, aw, ah, t, aw0); else drawArt(c, card, def, ax, ay, aw, ah, t, big, aw0);
    if (rar.idx >= 4) { const gx = ax - aw + ((t * 0.6) % 2) * aw * 1.6; c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.moveTo(gx, ay + ah); c.lineTo(gx + aw * 0.25, ay + ah); c.lineTo(gx + aw * 0.75, ay); c.lineTo(gx + aw * 0.5, ay); c.fill(); }
    const { NUM, k } = statLayout(c, w);
    let style = G.CARD_STAT_STYLE || 'A'; if (style === 'B' && w < 96) style = 'A'; // B needs room for icon + number side by side
    // a spell's headline: one line, or a few (def.cardLbl) when the whole effect needs them; the strip grows to hold them
    const spLines = spell ? String(def.cardLbl && G.spellTier ? def.cardLbl(G.spellTier(def, tier)) : G.spellLabel ? G.spellLabel(def, tier) : def.kind === 'heal' ? `HEAL ${def.power}` : def.kind === 'buff' ? `+${Math.round(def.power * 100)}% ATK` : `DMG ${def.power}`).split('\n') : null;
    const lnH = spLines && spLines.length > 1 ? Math.max(7, Math.round(NUM * 0.95)) : 0;
    const shh = spell ? Math.max(14, Math.round(NUM * 1.75)) + lnH * (spLines.length - 1) : style === 'B' ? Math.round(NUM * 1.6) : 17 * k + 2, sy = ay + ah - shh;
    const nh = Math.max(10, Math.round(h * 0.115)), ny = sy - nh;
    const fg = c.createLinearGradient(0, ny - nh, 0, ay + ah);
    fg.addColorStop(0, 'rgba(10,6,12,0)'); fg.addColorStop(0.4, 'rgba(10,6,12,0.5)'); fg.addColorStop(1, 'rgba(10,6,12,0.85)');
    c.fillStyle = fg; c.fillRect(ax, ny - nh, aw, ay + ah - (ny - nh));
    const fullName = !spell && G.unitName ? G.unitName(def, tier) : def.name;
    let name = fullName, ns = fit(c, name, Math.min(big ? 13 : 9, Math.max(8, w * 0.16)), aw - 4, 7.5);
    c.font = `700 ${ns}px ${G.FONT}`;
    if (c.measureText(name).width > aw - 4) { name = fullName.split(' ').slice(-1)[0]; ns = fit(c, name, Math.min(big ? 13 : 9, Math.max(8, w * 0.16)), aw - 4, 7); }
    G.txt(c, name, w / 2, ny + nh / 2, '#fff', ns, 'center', true);
    const cy = sy + shh / 2;
    if (spell) {
      // the headline follows the spell's tier (js/spells.js); spells show tier pips like units
      const col = G.spellColor ? G.spellColor(def) : def.kind === 'heal' ? '#8affa0' : def.kind === 'buff' ? '#ffb07a' : '#ffd27a';
      if (spLines.length === 1) { const lbl = spLines[0]; c.font = `700 ${NUM}px ${G.FONT}`; G.txt(c, lbl, w / 2, cy, col, c.measureText(lbl).width <= aw - 6 ? NUM : fit(c, lbl, NUM, aw - 6, 7), 'center', true); }
      else { // every line at one shared size: the largest that fits the widest
        let fs = Math.min(NUM, lnH + 1); for (const ln of spLines) { c.font = `700 ${fs}px ${G.FONT}`; if (c.measureText(ln).width > aw - 6) fs = fit(c, ln, fs, aw - 6, 6); }
        spLines.forEach((ln, i) => G.txt(c, ln, w / 2, cy + (i - (spLines.length - 1) / 2) * lnH, i === spLines.length - 1 ? '#e8dcc0' : col, i === spLines.length - 1 ? Math.max(6, fs - 1) : fs, 'center', true)); }
      const ps = Math.max(6, Math.round(w * 0.09));
      for (let i = 0; i < 3; i++) { const qx = ax + 3.5 + i * Math.round(ps * 0.82), qy = ay + 3.5, on = i < tier;
        c.fillStyle = '#140c10'; c.beginPath(); c.moveTo(qx + ps / 2, qy - 0.5); c.lineTo(qx + ps + 0.5, qy + ps / 2); c.lineTo(qx + ps / 2, qy + ps + 0.5); c.lineTo(qx - 0.5, qy + ps / 2); c.fill();
        c.fillStyle = on ? '#ffd23a' : 'rgba(255,255,255,0.18)'; c.beginPath(); c.moveTo(qx + ps / 2, qy + 1); c.lineTo(qx + ps - 1, qy + ps / 2); c.lineTo(qx + ps / 2, qy + ps - 1); c.lineTo(qx + 1, qy + ps / 2); c.fill();
        if (on) { c.fillStyle = '#fff6c0'; c.fillRect(Math.round(qx + ps / 2 - 1), Math.round(qy + ps / 2 - 1), 1, 1); } }
    } else {
      const st = G.tierStats(def, tier);
      drawStats(c, st, def, w, h, ax, ay, aw, ah, NUM, k, style);
      if (def.rarity !== 'mythic') {
        const ps = Math.max(6, Math.round(w * 0.09)); // tier diamonds: squeezed together and set in from the border so none touches it
        for (let i = 0; i < 3; i++) { const qx = ax + 3.5 + i * Math.round(ps * 0.82), qy = ay + 3.5, on = i < tier;
          c.fillStyle = '#140c10'; c.beginPath(); c.moveTo(qx + ps / 2, qy - 0.5); c.lineTo(qx + ps + 0.5, qy + ps / 2); c.lineTo(qx + ps / 2, qy + ps + 0.5); c.lineTo(qx - 0.5, qy + ps / 2); c.fill();
          c.fillStyle = on ? '#ffd23a' : 'rgba(255,255,255,0.18)'; c.beginPath(); c.moveTo(qx + ps / 2, qy + 1); c.lineTo(qx + ps - 1, qy + ps / 2); c.lineTo(qx + ps / 2, qy + ps - 1); c.lineTo(qx + 1, qy + ps / 2); c.fill();
          if (on) { c.fillStyle = '#fff6c0'; c.fillRect(Math.round(qx + ps / 2 - 1), Math.round(qy + ps / 2 - 1), 1, 1); } }
      }
      // a mythic has no tiers: a single red star sits where the tier diamonds go
      else { const ps = Math.max(6, Math.round(w * 0.1)), R1 = ps * 0.95, R2 = R1 * 0.45, sx0 = ax + 3.5 + R1, sy0 = ay + 3.5 + R1 * 0.95;
        const star = (r1, r2) => { c.beginPath(); for (let k2 = 0; k2 < 10; k2++) { const a2 = -Math.PI / 2 + k2 * Math.PI / 5, rr = k2 % 2 ? r2 : r1; c.lineTo(sx0 + Math.cos(a2) * rr, sy0 + Math.sin(a2) * rr); } c.closePath(); };
        c.fillStyle = '#140c10'; star(R1 + 1.2, R2 + 0.9); c.fill(); c.fillStyle = '#e8243e'; star(R1, R2); c.fill();
        c.fillStyle = '#ff8a9a'; star(R1 * 0.5, R2 * 0.5); c.fill(); c.fillStyle = '#fff0f2'; c.fillRect(Math.round(sx0 - 1), Math.round(sy0 - R1 * 0.45), 1, 1); }
      // the team-size dot (a touch smaller than before)
      const cr = Math.max(5, Math.round(NUM * 0.64)), ccx = ax + aw - cr - 1, ccy = ay + cr + 1;
      c.fillStyle = '#140c10'; c.beginPath(); c.arc(ccx, ccy, cr + 1, 0, 7); c.fill();
      c.fillStyle = '#2f62e0'; c.beginPath(); c.arc(ccx, ccy, cr, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.arc(ccx - cr * 0.25, ccy - cr * 0.3, cr * 0.45, 0, 7); c.fill();
      { const fs = Math.min(NUM, cr * 1.55), str = String(def.cost); c.font = `700 ${fs}px ${G.FONT}`; c.textBaseline = 'middle'; const m = c.measureText(str);
        const dy = m.actualBoundingBoxAscent != null ? (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2 : -fs * 0.08; // centre the digits' ink, not the font's em box
        G.txt(c, str, ccx, ccy - dy, '#fff', fs, 'center', false); }
      if (st.count > 1) G.txt(c, '×' + st.count, ax + 3, ay + Math.max(6, Math.round(w * 0.1)) + 3 + NUM / 2 + 1, '#fff', NUM, 'left', true);
    }
    c.restore();
    // the selected card's white outline goes down first: the frame's gems and crest sit over it, not under it
    if (o.sel) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); rrPath(c, -2, -2, w + 4, h + 4, fr.R + 2); c.stroke(); }
    // cached frame on top; the art shows through its window
    blitFrame(c, fr, 0, 0);
    fr.gems.forEach((g, i) => { // twinkle on the gems
      const ph = (t * 0.85 + i * 0.41 + rar.idx * 0.13) % 1.8; if (ph > 0.45) return;
      const a = Math.sin((ph / 0.45) * Math.PI), L = g.r * (1.3 + rar.idx * 0.12) * a;
      c.fillStyle = `rgba(255,255,255,${0.9 * a})`; const x = g.x - g.r * 0.35, y = g.y - g.r * 0.4;
      c.beginPath(); c.moveTo(x, y - L); c.lineTo(x + L * 0.18, y - L * 0.18); c.lineTo(x + L, y); c.lineTo(x + L * 0.18, y + L * 0.18); c.lineTo(x, y + L); c.lineTo(x - L * 0.18, y + L * 0.18); c.lineTo(x - L, y); c.lineTo(x - L * 0.18, y - L * 0.18); c.fill(); });
    if (rar.idx === 4) { const sx = ((t * 28) % (w + h * 2)) - h; c.save(); c.beginPath(); rrPath(c, 0, 0, w, h, fr.R); rrPath(c, b, b, w - b * 2, h - b * 2, fr.ri); c.clip('evenodd'); c.fillStyle = 'rgba(255,250,210,0.35)'; c.beginPath(); c.moveTo(sx, h); c.lineTo(sx + 6, h); c.lineTo(sx + 6 + h, 0); c.lineTo(sx + h, 0); c.fill(); c.restore(); }
    if (rar.idx >= 5) { const sx = ((t * 40) % (w + h)) - h; c.save(); c.beginPath(); rrPath(c, 0, 0, w, h, fr.R); rrPath(c, b, b, w - b * 2, h - b * 2, fr.ri); c.clip('evenodd'); c.fillStyle = 'rgba(210,180,255,0.4)'; c.beginPath(); c.moveTo(sx, h); c.lineTo(sx + 8, h); c.lineTo(sx + 8 + h, 0); c.lineTo(sx + h, 0); c.fill(); c.restore(); }
    if (o.dim) { c.fillStyle = 'rgba(10,6,12,0.58)'; c.beginPath(); rrPath(c, -1, -1, w + 2, h + 2, fr.R + 1); c.fill(); }
    c.restore();
  };

  // ---------- card back: ornate, MTG-style, with the WARCAMP title ----------
  function crest(c, cx, cy, r, gold) { // crossed swords over a campfire inside a ring
    c.save();
    c.strokeStyle = '#140c10'; c.lineWidth = Math.max(1.5, r * 0.18); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
    c.strokeStyle = gold; c.lineWidth = Math.max(1, r * 0.11); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
    c.lineWidth = Math.max(0.5, r * 0.04); c.beginPath(); c.arc(cx, cy, r * 0.8, 0, 7); c.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.fillStyle = gold; c.beginPath(); c.arc(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9, Math.max(0.5, r * 0.04), 0, 7); c.fill(); }
    const fl = (s, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(cx, cy - r * 0.55 * s); c.quadraticCurveTo(cx + r * 0.32 * s, cy - r * 0.05 * s, cx + r * 0.2 * s, cy + r * 0.3 * s); c.lineTo(cx - r * 0.2 * s, cy + r * 0.3 * s); c.quadraticCurveTo(cx - r * 0.32 * s, cy - r * 0.05 * s, cx, cy - r * 0.55 * s); c.fill(); };
    if (!G.Emblem) for (const d of [-1, 1]) { c.save(); c.translate(cx, cy); c.rotate(d * Math.PI / 4); c.fillStyle = '#140c10'; c.fillRect(-r * 0.07 - 0.5, -r * 0.72 - 0.5, r * 0.14 + 1, r * 1.2 + 1);
      c.fillStyle = '#dfe6ee'; c.fillRect(-r * 0.07, -r * 0.72, r * 0.14, r * 1.0); c.fillStyle = gold; c.fillRect(-r * 0.24, r * 0.26, r * 0.48, r * 0.09); c.fillStyle = '#6a3a1a'; c.fillRect(-r * 0.05, r * 0.33, r * 0.1, r * 0.17); c.restore(); }
    if (G.Emblem) { c.restore(); c.save(); c.beginPath(); c.arc(cx, cy, r * 0.78, 0, 7); c.clip(); const gl = c.createRadialGradient(cx, cy, 1, cx, cy, r * 0.8); gl.addColorStop(0, 'rgba(255,150,60,0.45)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gl; c.fillRect(cx - r, cy - r, r * 2, r * 2); c.restore(); c.save(); G.Emblem.draw(c, cx, cy - r * 0.04, r * 1.4, 0.4, { glow: false }); }
    else { fl(1, '#ff6a1a'); fl(0.62, '#ffc040'); fl(0.3, '#fff2a0');
    c.fillStyle = '#5a3418'; c.fillRect(cx - r * 0.34, cy + r * 0.3, r * 0.68, Math.max(1, r * 0.1)); }
    c.restore();
  }
  G.drawCardBack = (c, x, y, w, h, col = '#b04dff', label = '') => {
    w = Math.round(w); h = Math.round(h);
    c.save(); c.translate(Math.round(x), Math.round(y));
    const gold = '#e2b450', b = frameThick(w), fr = buildFrame('legendary', w, h, 'back', { gem: false, plain: true });
    const bg = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, Math.max(w, h) * 0.7);
    bg.addColorStop(0, sh(col, -0.1)); bg.addColorStop(0.6, sh(col, -0.55)); bg.addColorStop(1, sh(col, -0.82));
    c.fillStyle = bg; c.beginPath(); rrPath(c, 0, 0, w, h, fr.R); c.fill();
    c.save(); c.beginPath(); c.rect(b, b, w - b * 2, h - b * 2); c.clip();
    c.strokeStyle = 'rgba(255,255,255,0.06)'; c.lineWidth = 0.6;
    for (let i = -h; i < w + h; i += 6) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); c.beginPath(); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke(); }
    c.fillStyle = 'rgba(255,220,150,0.07)';
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; c.beginPath(); c.moveTo(w / 2, h * 0.4); c.lineTo(w / 2 + Math.cos(a) * w, h * 0.4 + Math.sin(a) * w); c.lineTo(w / 2 + Math.cos(a + 0.12) * w, h * 0.4 + Math.sin(a + 0.12) * w); c.fill(); }
    c.restore();
    blitFrame(c, fr, 0, 0); // the carved gold frame (the same work as a legendary card's, without its gems and crown)
    c.strokeStyle = gold; c.lineWidth = Math.max(0.5, b * 0.14); c.strokeRect(b * 1.25, b * 1.25, w - b * 2.5, h - b * 2.5);
    for (const [cx, cy] of [[b * 1.25, b * 1.25], [w - b * 1.25, b * 1.25], [b * 1.25, h - b * 1.25], [w - b * 1.25, h - b * 1.25]]) {
      const r = Math.max(2, b * 0.9); c.fillStyle = '#140c10'; c.beginPath(); c.moveTo(cx, cy - r - 1); c.lineTo(cx + r + 1, cy); c.lineTo(cx, cy + r + 1); c.lineTo(cx - r - 1, cy); c.fill();
      c.fillStyle = gold; c.beginPath(); c.moveTo(cx, cy - r); c.lineTo(cx + r, cy); c.lineTo(cx, cy + r); c.lineTo(cx - r, cy); c.fill();
      c.fillStyle = sh(col, 0.2); c.beginPath(); c.moveTo(cx, cy - r * 0.45); c.lineTo(cx + r * 0.45, cy); c.lineTo(cx, cy + r * 0.45); c.lineTo(cx - r * 0.45, cy); c.fill();
    }
    const r = Math.min(w * 0.3, h * 0.2);
    crest(c, w / 2, h * 0.4, r, gold);
    const ry = h * 0.4 + r + Math.max(5, h * 0.08), rh = Math.max(8, h * 0.11), rw = w * 0.86;
    c.fillStyle = '#140c10'; c.beginPath(); c.moveTo(w / 2 - rw / 2 - 2, ry - rh / 2 - 1); c.lineTo(w / 2 + rw / 2 + 2, ry - rh / 2 - 1); c.lineTo(w / 2 + rw / 2 - 2, ry); c.lineTo(w / 2 + rw / 2 + 2, ry + rh / 2 + 1); c.lineTo(w / 2 - rw / 2 - 2, ry + rh / 2 + 1); c.lineTo(w / 2 - rw / 2 + 2, ry); c.fill();
    c.fillStyle = '#8a1c1c'; c.beginPath(); c.moveTo(w / 2 - rw / 2, ry - rh / 2); c.lineTo(w / 2 + rw / 2, ry - rh / 2); c.lineTo(w / 2 + rw / 2 - 3, ry); c.lineTo(w / 2 + rw / 2, ry + rh / 2); c.lineTo(w / 2 - rw / 2, ry + rh / 2); c.lineTo(w / 2 - rw / 2 + 3, ry); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(w / 2 - rw / 2 + 3, ry - rh / 2, rw - 6, Math.max(1, rh * 0.18));
    const ts = fit(c, 'WARCAMP', Math.min(18, rh * 0.95), rw - 8, 5, true);
    G.txt(c, 'WARCAMP', w / 2, ry + 0.5, gold, ts, 'center', true, true);
    if (label) { const ls = fit(c, label, Math.max(7, Math.min(11, w * 0.11)), w - b * 3, 5); G.txt(c, label, w / 2, Math.min(h - b * 2 - ls / 2, ry + rh / 2 + ls * 0.9 + 1), '#f0e0c0', ls, 'center', true); }
    c.restore();
  };

  // ---------- booster pack: foil pouch with crimped seals ----------
  // G.drawPack(c, kind 'unit'|'spell', x, y, w, h, t, { tear: 0..1, hover })
  G.drawPack = (c, kind, x, y, w, h, t = 0, o = {}) => {
    const spell = kind === 'spell', el = !!o.elite, base = el ? (spell ? '#5a2aa8' : '#7a2290') : spell ? '#2c47b4' : '#b02c26', trim = el ? (spell ? '#e8d0ff' : '#ffd86a') : spell ? '#bfe4ff' : '#f2c450', deep = sh(base, -0.6); // elite: royal purple
    const tear = Math.max(0, Math.min(1, o.tear || 0));
    c.save(); c.translate(Math.round(x), Math.round(y));
    const hs = Math.max(5, Math.round(h * 0.09)), by0 = hs, by1 = h - hs, bow = Math.max(1, w * 0.035);
    if (o.hover) { c.fillStyle = el ? 'rgba(200,120,255,0.3)' : spell ? 'rgba(120,180,255,0.25)' : 'rgba(255,190,90,0.25)'; c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.7, h * 0.62, 0, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(w / 2 + 2, h + 2, w * 0.45, Math.max(2, h * 0.03), 0, 0, 7); c.fill();
    const body = () => { c.beginPath(); c.moveTo(1, by0); c.lineTo(w - 1, by0); c.quadraticCurveTo(w + bow, h / 2, w - 1, by1); c.lineTo(1, by1); c.quadraticCurveTo(-bow, h / 2, 1, by0); c.closePath(); };
    body(); c.lineWidth = 2; c.strokeStyle = '#100a0e'; c.stroke();
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, deep); g.addColorStop(0.25, sh(base, 0.12)); g.addColorStop(0.5, base); g.addColorStop(0.78, sh(base, -0.25)); g.addColorStop(1, deep);
    c.fillStyle = g; c.fill();
    c.save(); body(); c.clip();
    const cx = w / 2, cy = h * 0.48, r = Math.min(w * 0.36, h * 0.24);
    const glow = c.createRadialGradient(cx, cy, 1, cx, cy, r * 1.6); glow.addColorStop(0, el ? 'rgba(220,150,255,0.6)' : spell ? 'rgba(150,220,255,0.55)' : 'rgba(255,170,80,0.5)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = glow; c.fillRect(0, 0, w, h);
    if (spell) { // glowing rune circle
      c.strokeStyle = trim; c.lineWidth = Math.max(0.8, r * 0.06);
      c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); c.beginPath(); c.arc(cx, cy, r * 0.72, 0, 7); c.stroke();
      for (const off of [0, Math.PI / 4]) { c.beginPath(); for (let i = 0; i <= 4; i++) { const a = off + i * Math.PI / 2 + t * 0.3; const px = cx + Math.cos(a) * r * 0.72, py = cy + Math.sin(a) * r * 0.72; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); } // eight-point arcane star
      c.beginPath(); c.arc(cx, cy, r * 0.36, 0, 7); c.stroke();
      for (let i = 0; i < 10; i++) { const a = i * 0.628 - t * 0.5; c.fillStyle = trim; c.fillRect(cx + Math.cos(a) * r * 0.86 - 0.7, cy + Math.sin(a) * r * 0.86 - 0.7, 1.4, Math.max(1.4, r * 0.1)); }
      if (G.Emblem) G.Emblem.draw(c, cx, cy + r * 0.04, r * 1.45, t, { spell: true, glow: false });
      else { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(cx, cy, Math.max(1, r * 0.12), 0, 7); c.fill(); }
    } else if (G.Emblem) { // the Warcamp campfire emblem
      G.Emblem.draw(c, cx, cy + r * 0.05, r * 2.35, t, { glow: false });
    }
    { // foil sheen: a soft diagonal band of light sweeping across
      const sx = ((t * 0.5) % 1.6) * w * 1.6 - w * 0.6, mx = sx + w * 0.3, my = h / 2, L = Math.hypot(h, w * 0.42), nx = h / L, ny = w * 0.42 / L, bw = w * 0.16;
      const sg = c.createLinearGradient(mx - nx * bw, my - ny * bw, mx + nx * bw, my + ny * bw);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.2)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = sg; c.beginPath(); c.moveTo(sx - w * 0.2, h); c.lineTo(sx + w * 0.38, h); c.lineTo(sx + w * 0.8, 0); c.lineTo(sx + w * 0.22, 0); c.fill(); }
    for (let i = 0; i < 6; i++) { const a = (t * 1.7 + i * 1.3) % 1; if (a < 0.5) { c.fillStyle = `rgba(255,255,255,${0.9 - a * 1.8})`; const px = (((i * 37) % 100) / 100) * w, py = by0 + (((i * 61) % 100) / 100) * (by1 - by0); c.fillRect(px - 1.5, py, 3, 0.7); c.fillRect(px, py - 1.5, 0.7, 3); } }
    c.restore();
    const ts = fit(c, 'WARCAMP', Math.min(20, w * 0.2), w * 0.84, 5, true);
    G.txt(c, 'WARCAMP', w / 2, by0 + ts * 0.95, trim, ts, 'center', true, true);
    const eh = Math.max(7, h * 0.085), ey = by1 - eh * 1.15;
    c.fillStyle = 'rgba(10,6,12,0.65)'; c.fillRect(3, ey - eh / 2, w - 6, eh);
    c.fillStyle = trim; c.fillRect(3, ey - eh / 2, w - 6, 0.8); c.fillRect(3, ey + eh / 2 - 0.8, w - 6, 0.8);
    const ed = el ? (spell ? 'ELITE MAGIC' : 'ELITE CREATURE') : spell ? 'MAGIC EDITION' : 'CREATURE EDITION';
    G.txt(c, ed, w / 2, ey + 0.5, '#fff', fit(c, ed, Math.min(11, eh * 0.8), w - 12, 4.5), 'center', true);
    const seal = (y0, top) => { // crimped strip with a serrated outer edge
      const sg = c.createLinearGradient(0, y0, 0, y0 + hs); sg.addColorStop(0, sh(trim, top ? 0.2 : -0.25)); sg.addColorStop(1, sh(trim, top ? -0.3 : 0.15));
      const teeth = Math.max(6, Math.round(w / 5)), edge = top ? y0 : y0 + hs, inner = top ? y0 + hs : y0, d = top ? 1.6 : -1.6;
      c.beginPath(); c.moveTo(0, inner); for (let i = 0; i <= teeth; i++) c.lineTo((i / teeth) * w, edge + (i % 2 ? d : 0)); c.lineTo(w, inner); c.closePath();
      c.lineWidth = 1.5; c.strokeStyle = '#100a0e'; c.stroke(); c.fillStyle = sg; c.fill();
      c.fillStyle = 'rgba(0,0,0,0.28)'; for (let xx = 2; xx < w - 1; xx += 2.5) c.fillRect(xx, y0 + 1.5, 0.6, hs - 3);
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, top ? y0 + hs - 1 : y0, w, 0.7);
    };
    seal(by1, false);
    if (tear < 1) { // the torn strip peels off to the right along a smooth arc, fading as it goes
      const e = tear * tear * (3 - 2 * tear), a0 = c.globalAlpha;
      c.save(); c.globalAlpha = a0 * (1 - tear * tear);
      c.translate(w * 0.5 + e * w * 0.6, by0 - e * h * 0.3 + e * e * h * 0.12); c.rotate(-e * 0.55); c.translate(-w * 0.5, -by0);
      seal(0, true); c.restore(); }
    if (tear > 0) { // ragged opening with a soft glow welling up from inside
      c.fillStyle = '#100a0e'; c.beginPath(); c.moveTo(1, by0); for (let i = 0; i <= 12; i++) c.lineTo(1 + (i / 12) * (w - 2), by0 + (i % 2 ? 2 : 0)); c.lineTo(w - 1, by0 + 3); c.lineTo(1, by0 + 3); c.fill();
      const lc = spell ? '190,230,255' : '255,236,180', gr = c.createRadialGradient(w / 2, by0, 1, w / 2, by0, w * 0.7);
      gr.addColorStop(0, `rgba(${lc},${0.75 * tear})`); gr.addColorStop(0.35, `rgba(${lc},${0.3 * tear})`); gr.addColorStop(1, `rgba(${lc},0)`);
      c.save(); c.translate(w / 2, by0); c.scale(1, 0.55); c.translate(-w / 2, -by0); c.fillStyle = gr; c.beginPath(); c.arc(w / 2, by0, w * 0.7, 0, 7); c.fill(); c.restore();
    }
    c.restore();
  };
})();
