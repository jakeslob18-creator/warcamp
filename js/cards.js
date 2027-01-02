// ===== WARCAMP — card rendering =====
// Art-forward cards: the art fills the card inside a rarity frame (wood / stone / copper / silver / gold / platinum,
// each with a rarity-coloured gem). Stats sit inside emblems: number over a sword (ATK), inside a shield (ARMOR)
// and inside a heart (HP); every number on a card shares one size.
G.uid = () => Math.random().toString(36).slice(2, 9);
G.cardDef = (card) => (card.kind === 'spell' ? G.SPELLS[card.id] : G.UNITS[card.id]);
G.cardPrice = (card) => G.RAR[G.cardDef(card).rarity].price;
G.sellPrice = (card) => Math.max(1, Math.floor(G.cardPrice(card) / 2) * (card.tier || 1));
G.fmtNum = (v) => { v = Math.round(v); return v >= 10000 ? Math.round(v / 1000) + 'k' : v >= 1000 ? (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(v); };

// the star of the top tier, cut from the gemstone of the card's rarity (a mythic, which has no tiers, always wears its red one): centre, radius
G.tierStar = (c, x, y, r, rarity) => { const R2 = r * 0.46, col = G.CBC ? (G.RAR[rarity] || G.RAR.common).color : rarity === 'mythic' ? '#e8243e' : rarity === 'legendary' ? '#f0b41c' : (G.RAR[rarity] || G.RAR.common).color, mx = (q, t) => G.Hy.mix(col, q, t);
  const at = (k, q) => { const a = -Math.PI / 2 + k * Math.PI / 5; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }, star = (r1, r2) => { c.beginPath(); for (let k = 0; k < 10; k++) c.lineTo(...at(k, k % 2 ? r2 : r1)); c.closePath(); };
  c.fillStyle = '#140c10'; star(r + 1.2, R2 + 0.9); c.fill(); c.fillStyle = col; star(r, R2); c.fill();
  c.fillStyle = mx('#1a0c2c', 0.3); for (const k of [1, 3, 5, 7]) { c.beginPath(); c.moveTo(x, y); c.lineTo(...at(k === 7 ? 6 : k + 1, r)); c.lineTo(...at(k, R2)); c.closePath(); c.fill(); } // (the facets turned from the light)
  c.fillStyle = mx('#ffffff', 0.5); star(r * 0.46, R2 * 0.5); c.fill(); c.fillStyle = mx('#ffffff', 0.88); c.fillRect(Math.round(x - 1), Math.round(y - r * 0.45), 1, 1); };
(() => {
  const SPELL_BG = { heal: '#2f8a4a', lightning: '#3a5ad8', drums: '#a8402a', fireball: '#d0561a', meteor: '#8a3a1a' };
  const sh = (c, f) => G.Art.shade(c, f);
  // a line of card text kept inside its box (maxW × maxH): the outline counts, the largest size that fits (down to min) is
  // used, the ink (not the em box) is centred on cy, and a line still too wide at min is squeezed sideways rather than
  // allowed over the frame. Returns false when even that would need a squeeze past 70% (the caller may shorten it).
  const fitLine = (c, s, cx, cy, maxW, maxH, size, min, col, head = false, test = false) => {
    let fs = size, m, ow, wd, ih; c.textBaseline = 'middle';
    for (;;) { c.font = `700 ${fs}px ${head ? G.FONT_H : G.FONT}`; m = c.measureText(s); ow = Math.max(2, fs / 3.5); wd = m.width + ow;
      ih = (m.actualBoundingBoxAscent != null ? m.actualBoundingBoxAscent + m.actualBoundingBoxDescent : fs * 0.9) + ow;
      if ((wd <= maxW && ih <= maxH) || fs <= min) break; fs = Math.max(min, fs - 0.5); }
    const sx = wd > maxW ? maxW / wd : 1; if (test) return sx >= 0.7;
    const dy = m.actualBoundingBoxAscent != null ? (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 : 0;
    if (sx < 1) { c.save(); c.translate(cx, cy + dy); c.scale(sx, 1); G.txt(c, s, 0, 0, col, fs, 'center', true, head); c.restore(); }
    else G.txt(c, s, cx, cy + dy, col, fs, 'center', true, head);
    return true;
  };
  const fit = (c, s, size, maxW, min = 6, head = false) => { // shrink text until it fits (names / labels only)
    while (size > min) { c.font = `700 ${size}px ${head ? G.FONT_H : G.FONT}`; if (c.measureText(s).width <= maxW) break; size -= 0.5; }
    return size;
  };

  // ---------- carved frames, shaped and increasingly lavish by rarity ----------
  // Every frame has its own silhouette rather than a box: the four corners swell into round lobes a little past the
  // card's box, each edge swoops gently inward between them, a cartouche rises under the top gem and a tab hangs below
  // the bottom centre (it carries the bottom gem from rare up). The art window has small inward notches at its top
  // corners and a keystone under the top gem. On cards, the name and stats sit in their own recessed panel inside a raised
  // plate that is set into the frame (its pointed ends run into the side bands) and the window's lower corners swoop
  // down onto it.
  // The frame is shaded from a height field at the screen's resolution: a half-round bead on the outside, a cove, a flat
  // field carrying the carving, a fillet and a chamfer down into each opening, the plate standing proud of the band, and
  // the carving itself as raised (relief) or cut (incised) masks. The normals of that field, lit from the top-left, give
  // every bevel, cut and relief its light and shade, whatever the shape. Each rarity keeps its material and carries one
  // long, continuous motif along each side (mirrored from the side's centre, curling into the corners):
  // wood with an incised vine (common) → stone with a long carved channel ending in volutes, moss in it (uncommon) →
  // copper with a raised tendril vine and verdigris (rare) → silver with an engraved interlace (epic) → gold with a relief
  // acanthus scroll and a crown (legendary) → platinum with filigree double scrolls set with rubies (mythic). Spells carry
  // an engraved inscription of runes along the top. Small frames keep the silhouette and shading but carve less
  // (LV 0 / 1 / 2 by the device pixels the field has). Frames are cached per (rarity, kind, size, plate, screen scale) at
  // the screen's own resolution and blitted 1:1.
  const MAT = {
    common:    { name: 'wood',     stops: ['#c08a52', '#8a5a30', '#6a4220', '#3a2210'], lite: '#f0c08a', dark: '#2a1408', face: '#9a6638', shine: 0.6 },
    uncommon:  { name: 'stone',    stops: ['#c6cad2', '#9a9ea8', '#7c8088', '#4a4c54'], lite: '#f2f4f8', dark: '#2a2c32', face: '#a8acb4', acc: '#4e7e30', acc2: '#8cc050', shine: 0.7 },
    rare:      { name: 'copper',   stops: ['#ffc2a0', '#ee7443', '#bb3f1b', '#621a0a'], lite: '#ffe8da', dark: '#3e0e06', face: '#f07c4c', acc: '#2e8a78', acc2: '#7cd4bc', shine: 0.9 },
    epic:      { name: 'silver',   stops: ['#ffffff', '#d4dce8', '#9aa6b8', '#58627a'], lite: '#ffffff', dark: '#262c40', face: '#d0d8e4', shine: 1 },
    legendary: { name: 'gold',     stops: ['#fff6b8', '#f2c444', '#c08a14', '#6a4404'], lite: '#fffbe6', dark: '#3e2402', face: '#f6cc4c', shine: 1 },
    mythic:    { name: 'platinum', stops: ['#ffffff', '#e6ecfa', '#b8c2d8', '#7a86a2'], lite: '#ffffff', dark: '#323c56', face: '#e4eaf6', acc: '#d81c3a', acc2: '#ff9aac', shine: 1 },
  };
  // frames that are no card's rarity. greater: the greater relics' red gold, hot as a forge, with a crown and ember stones
  MAT.greater = { name: 'gold', stops: ['#ffd9a0', '#ff8a3c', '#c23a1c', '#5e0f12'], lite: '#fff3d0', dark: '#33060a', face: '#e2582a', acc: '#ffb03a', acc2: '#ffe08a', shine: 1 };
  const XRAR = { greater: { idx: 4, color: '#ff5a2a' } };
  // how each material takes the light: ambient, diffuse, specular strength, shininess, the tint of its highlights,
  // how dark its cuts are (grime / niello) and how strongly hollows darken, and how far the sunk ground behind relief work darkens
  const LIT = {
    wood:     { amb: 0.5, dif: 0.66, ks: 0.1, sh: 6, spc: [255, 226, 180], cut: 0.6, ao: 0.45, gd: 0 },
    stone:    { amb: 0.5, dif: 0.66, ks: 0.05, sh: 5, spc: [255, 255, 255], cut: 0.5, ao: 0.45, gd: 0 },
    copper:   { amb: 0.32, dif: 0.86, ks: 0.42, sh: 14, spc: [255, 230, 200], cut: 0.4, ao: 0.5, gd: 0.5 },
    silver:   { amb: 0.3, dif: 0.86, ks: 0.6, sh: 20, spc: [255, 255, 255], cut: 0.86, ao: 0.45, gd: 0 },
    gold:     { amb: 0.32, dif: 0.84, ks: 0.55, sh: 16, spc: [255, 250, 220], cut: 0.45, ao: 0.5, gd: 0.5 },
    platinum: { amb: 0.32, dif: 0.84, ks: 0.62, sh: 22, spc: [255, 255, 255], cut: 0.5, ao: 0.45, gd: 0.55 },
  };
  const frameThick = (w) => (G.CARD_FRAME === 'pixel' ? (w < 54 ? 2 : w < 70 ? 3 : Math.max(4, Math.round(w * 0.062))) : w < 54 ? 3 : w < 70 ? 4 : Math.round(w * 0.08)); // small cards keep their room for the stats
  G.frameThick = frameThick;
  const PAD = 6; // room round the frame so crests, gems and glows can overhang the edge
  const frameK = () => Math.max(1, Math.min(8, Math.round((G.S || 3) * 100) / 100)); // device pixels per logical pixel
  const frameCache = G.Mem.cache(200, 200), pathCache = new Map(); let cacheK = 0;
  const rrPath = (c, x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const hexA = (hx, a) => { const n = parseInt(hx.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a)).toFixed(3)})`; };
  const rgbOf = (hx) => { const n = parseInt(hx.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const clampN = (v, a, z) => Math.max(a, Math.min(z, v));
  // 1 within `flat` of the centre, easing to 0 at hw (a plateau bump)
  const pl8 = (d, hw, flat) => { const p = Math.abs(d) / hw; return p <= flat ? 1 : p >= 1 ? 0 : (1 + Math.cos((Math.PI * (p - flat)) / (1 - flat))) / 2; };

  // ---- the shape: everything in logical px, the card's box being 0..w × 0..h ----
  // plates (cards only): { y0: top of the plate (the window's bottom), y1: top of the name panel }
  function shapeOf(idx, w, h, kind, gemsOn, plates) {
    const b = frameThick(w), card = kind === 'unit' || kind === 'spell';
    const S = { b, w, h, idx, kind, gemsOn, plates };
    S.gemR = Math.max(2.6, b * [0.82, 0.92, 1.02, 1.08, 1.18, 1.3][idx]); S.gemS = b * [0, 0, 0, 0.68, 0.72, 0.8][idx];
    S.ec = clampN(b * 0.32, 1, 3); S.rL = Math.max(S.ec + 1.2, b * 0.92); S.q = S.rL - S.ec; // corner lobes: reach past the box, radius, centre inset
    S.sag = Math.min(1.7, b * 0.17); // …less where each edge swoops inward between its lobes and its centre
    S.et = clampN(b * 0.3, 0.9, 2.6); S.cw = gemsOn ? S.gemR * 1.05 + b * 0.35 : b * 1.1; // the top cartouche
    S.e0 = clampN(b * 0.18, 0.6, 2); // the whole frame stands this far proud of the card's box…
    S.tabG = gemsOn && idx >= 2; S.eb = clampN(b * 0.36, 1, 2.8); // the bottom tab
    const half = (b + S.eb + S.e0) / 2 - 0.35; S.gemB = S.tabG ? Math.max(b * 0.4, Math.min(b * [0, 0, 0.64, 0.68, 0.75, 0.82][idx], (half - 0.6) / 1.34)) : 0;
    S.tw = S.tabG ? S.gemB * 1.15 + b * 0.35 : b * 0.8;
    S.sideG = gemsOn && idx >= 3; S.es = S.sideG ? clampN(b * 0.24, 0.8, 2.2) : 0; S.sw = S.sideG ? S.gemS * 1.2 + b * 0.25 : 0;
    S.sideY = card ? Math.round(h * 0.38) : h / 2; // side gems ride above the plate on cards
    S.rn = clampN(b * 0.42, 1.1, 4); S.kd = gemsOn ? clampN(b * 0.26, 0.7, 2.6) : 0; S.kw = S.gemR * 1.05 + 0.5; // window notches, keystone
    if (plates) { S.pe = clampN(b * 0.5, 1, 5); S.pb = clampN(b * 0.3, 0.8, 3.2); S.rf = Math.min(clampN(b * 0.9, 2, 9), (plates.y0 - b) * 0.3, (w - 2 * b) * 0.3); }
    S.ext = Math.ceil(Math.max(S.ec, S.et + S.e0, S.eb + S.e0, S.es + S.e0) + 2); // how far the processed box reaches past the card's box
    S.gemY = (b + S.kd * 0.6 - S.et - S.e0) / 2; S.gemBY = h + (S.eb + S.e0 - b) / 2;
    // the band's profile across its width (fractions of b): bead, cove, field, fillet and chamfer
    S.bw = 0.2 * b; S.iw = 0.14 * b; S.fh0 = (b - S.bw - S.iw) / 2;
    return S;
  }
  // outward offset of an edge of length len at t (from its start corner): the corner lobes' shoulders, the inward
  // swoop, and a bump of height eh and half-width hw centred at tc (cartouche / tab / side mount)
  function offAt(S, t, len, tc, hw, eh, flat) {
    const { ec, q, rL, sag } = S, lf = (x) => { const f = (x - q) / (rL * 1.5); return f <= 0 ? 1 : f >= 1 ? 0 : (1 + Math.cos(Math.PI * f)) / 2; };
    let o = S.e0 + (ec - S.e0) * (lf(t) + lf(len - t));
    if (hw > 0) { const z0 = tc - hw, z1 = tc + hw;
      if (t < z0 && z0 > q) { const u = (t - q) / (z0 - q); if (u > 0) o -= sag * Math.sin(Math.PI * Math.pow(u, 0.8)); }
      else if (t > z1 && len - q > z1) { const u = (len - q - t) / (len - q - z1); if (u > 0) o -= sag * Math.sin(Math.PI * Math.pow(u, 0.8)); }
      o += eh * pl8(t - tc, hw, flat);
    } else { const u = (t - q) / (len - 2 * q); if (u > 0 && u < 1) o -= sag * Math.sin(Math.PI * u); }
    return o;
  }
  const offTop = (S, t) => offAt(S, t, S.w, S.w / 2, S.cw, S.et, 0.42);
  const offBot = (S, t) => { let o = offAt(S, t, S.w, S.w / 2, S.tw, S.eb, 0.6); if (!S.tabG && S.b >= 5) o -= S.eb * 0.38 * pl8(t - S.w / 2, S.tw * 0.24, 0); return o; };
  const offSide = (S, t) => offAt(S, t, S.h, S.sideY, S.sw, S.es, 0.35);
  const ST = 0.6, SA = 0.35; // sampling steps along outlines: edges and arcs (logical px)
  function silPts(S) {
    const { w, h, q, rL, b } = S, P = [];
    const lobe = (cx, cy, a0) => { const n = Math.max(10, Math.ceil((rL * Math.PI) / 2 / SA)); for (let i = 0; i <= n; i++) { const a = a0 + ((i / n) * Math.PI) / 2, r = rL * (1 - (b >= 5 ? 0.13 * pl8(i / n - 0.5, 0.2, 0) : 0)); P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
    const run = (len, f) => { const n = Math.max(2, Math.ceil((len - 2 * q) / ST)), out = []; for (let i = 1; i < n; i++) { const t = q + ((len - 2 * q) * i) / n; out.push([t, f(t)]); } return out; };
    lobe(q, q, Math.PI);
    for (const [t, o] of run(w, (t) => offTop(S, t))) P.push([t, -o]);
    lobe(w - q, q, -Math.PI / 2);
    for (const [t, o] of run(h, (t) => offSide(S, t))) P.push([w + o, t]);
    lobe(w - q, h - q, 0);
    for (const [t, o] of run(w, (t) => offBot(S, w - t))) P.push([w - t, h + o]);
    lobe(q, h - q, Math.PI / 2);
    for (const [t, o] of run(h, (t) => offSide(S, h - t))) P.push([-o, h - t]);
    return P;
  }
  function winPts(S) {
    const { b, w, h, rn, kd, kw, plates } = S, x0 = b, x1 = w - b, y0 = b, y1 = plates ? plates.y0 : h - b, P = [];
    const arc = (cx, cy, r, a0, a1) => { const n = Math.max(6, Math.ceil((Math.abs(a1 - a0) * r) / SA)); for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
    arc(x0, y0, rn, Math.PI / 2, 0);
    for (let x = x0 + rn + ST; x < x1 - rn; x += ST) P.push([x, y0 + kd * pl8(x - w / 2, kw, 0.25)]);
    arc(x1, y0, rn, Math.PI, Math.PI / 2);
    if (plates) { const rf = S.rf; arc(x1 - rf, y1 - rf, rf, 0, Math.PI / 2); arc(x0 + rf, y1 - rf, rf, Math.PI / 2, Math.PI); }
    else { arc(x1, y1, rn, -Math.PI / 2, -Math.PI); const kb = S.tabG ? clampN(b * 0.2, 0.5, 2) : 0;
      for (let x = x1 - rn - ST; x > x0 + rn; x -= ST) P.push([x, y1 - kb * pl8(x - w / 2, S.tw * 0.9, 0.25)]);
      arc(x0, y1, rn, 0, -Math.PI / 2); }
    return P;
  }
  const pathFrom = (P) => { const p = new Path2D(); P.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
  function platePath(S) { // the raised plate: pointed ends running into the side bands
    const { b, w, h, pe, pb, plates } = S, y0 = plates.y0, y1 = h - b + pb, ym = (y0 + y1) / 2, xl = b - pe, xr = w - b + pe, p = new Path2D();
    p.moveTo(xl + pe * 0.45, y0); p.lineTo(xr - pe * 0.45, y0); p.quadraticCurveTo(xr, y0 + (ym - y0) * 0.15, xr, ym); p.quadraticCurveTo(xr, y1 - (y1 - ym) * 0.15, xr - pe * 0.45, y1);
    p.lineTo(xl + pe * 0.45, y1); p.quadraticCurveTo(xl, y1 - (y1 - ym) * 0.15, xl, ym); p.quadraticCurveTo(xl, y0 + (ym - y0) * 0.15, xl + pe * 0.45, y0); p.closePath(); return p;
  }
  function insetPath(S) { const { b, w, h, plates } = S, p = new Path2D(); rrPath(p, b, plates.y1, w - 2 * b, h - b - plates.y1, Math.min(1.6, b * 0.25)); return p; }
  // the silhouette of a card (for highlights that follow it: selection, halos, hover shadows)
  G.cardPath = (rarity, w, h, kind = 'unit') => {
    w = Math.round(w); h = Math.round(h); const key = rarity + '|' + kind + '|' + w + '|' + h; let p = pathCache.get(key);
    if (!p) { if (pathCache.size > 400) pathCache.clear(); p = pathFrom(silPts(shapeOf((G.RAR[rarity] || G.RAR.common).idx, w, h, kind, true, null))); pathCache.set(key, p); }
    return p;
  };

  // ---- the shading pass's pixel work: small standalone loops (so the engine optimises them), row-major throughout ----
  // chamfer distance (device px between pixel centres) to the nearest feature pixel: two raster passes with a 5×5 mask
  // (steps 1, √2, √5), within a couple of percent of the true distance
  const C1 = 1, C2 = Math.SQRT2, C3 = Math.sqrt(5);
  function cdt(feat, W, H, Lb, D) { // Lb (optional): each pixel takes the label of its nearest feature pixel (feat holds the labels); D: the output
    D = D || new Float32Array(W * H); const BIG = 1e6;
    for (let i = 0; i < W * H; i++) D[i] = feat[i] ? 0 : BIG;
    if (Lb) return cdtL(D, feat, W, H, Lb);
    for (let y = 0; y < H; y++) { const o = y * W; for (let x = 0; x < W; x++) { const i = o + x; let d = D[i]; if (d === 0) continue; let v;
      if (x > 0 && (v = D[i - 1] + C1) < d) d = v;
      if (y > 0) { const u = i - W; if ((v = D[u] + C1) < d) d = v; if (x > 0 && (v = D[u - 1] + C2) < d) d = v; if (x < W - 1 && (v = D[u + 1] + C2) < d) d = v;
        if (x > 1 && (v = D[u - 2] + C3) < d) d = v; if (x < W - 2 && (v = D[u + 2] + C3) < d) d = v;
        if (y > 1) { const u2 = u - W; if (x > 0 && (v = D[u2 - 1] + C3) < d) d = v; if (x < W - 1 && (v = D[u2 + 1] + C3) < d) d = v; } }
      D[i] = d; } }
    for (let y = H - 1; y >= 0; y--) { const o = y * W; for (let x = W - 1; x >= 0; x--) { const i = o + x; let d = D[i]; if (d === 0) continue; let v;
      if (x < W - 1 && (v = D[i + 1] + C1) < d) d = v;
      if (y < H - 1) { const u = i + W; if ((v = D[u] + C1) < d) d = v; if (x < W - 1 && (v = D[u + 1] + C2) < d) d = v; if (x > 0 && (v = D[u - 1] + C2) < d) d = v;
        if (x < W - 2 && (v = D[u + 2] + C3) < d) d = v; if (x > 1 && (v = D[u - 2] + C3) < d) d = v;
        if (y < H - 2) { const u2 = u + W; if (x < W - 1 && (v = D[u2 + 1] + C3) < d) d = v; if (x > 0 && (v = D[u2 - 1] + C3) < d) d = v; } }
      D[i] = d; } }
    return D;
  }
  function cdtL(D, Lb0, W, H, Lb) { // the chamfer passes again, carrying the nearest feature's label along with its distance
    Lb.set(Lb0);
    const st = (i, j, c) => { const v = D[j] + c; if (v < D[i]) { D[i] = v; Lb[i] = Lb[j]; } };
    for (let y = 0; y < H; y++) { const o = y * W; for (let x = 0; x < W; x++) { const i = o + x; if (D[i] === 0) continue;
      if (x > 0) st(i, i - 1, C1);
      if (y > 0) { const u = i - W; st(i, u, C1); if (x > 0) st(i, u - 1, C2); if (x < W - 1) st(i, u + 1, C2); if (x > 1) st(i, u - 2, C3); if (x < W - 2) st(i, u + 2, C3);
        if (y > 1) { if (x > 0) st(i, u - W - 1, C3); if (x < W - 1) st(i, u - W + 1, C3); } } } }
    for (let y = H - 1; y >= 0; y--) { const o = y * W; for (let x = W - 1; x >= 0; x--) { const i = o + x; if (D[i] === 0) continue;
      if (x < W - 1) st(i, i + 1, C1);
      if (y < H - 1) { const u = i + W; st(i, u, C1); if (x < W - 1) st(i, u + 1, C2); if (x > 0) st(i, u - 1, C2); if (x < W - 2) st(i, u + 2, C3); if (x > 1) st(i, u - 2, C3);
        if (y < H - 2) { if (x < W - 1) st(i, u + W + 1, C3); if (x > 0) st(i, u + W - 1, C3); } } } }
    return D;
  }
  function boxBlur(a, W, H, r, tmp) { // separable box blur in place; the vertical pass keeps a running sum per column, row by row
    if (r < 1) return a; const iw = 1 / (2 * r + 1);
    for (let y = 0; y < H; y++) { const o = y * W; let acc = a[o] * (r + 1); for (let x = 1; x <= r; x++) acc += a[o + Math.min(W - 1, x)];
      for (let x = 0; x < W; x++) { tmp[o + x] = acc * iw; acc += a[o + Math.min(W - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
    const acc = new Float32Array(W); for (let x = 0; x < W; x++) acc[x] = tmp[x] * (r + 1); for (let y = 1; y <= r; y++) { const o = Math.min(H - 1, y) * W; for (let x = 0; x < W; x++) acc[x] += tmp[o + x]; }
    for (let y = 0; y < H; y++) { const o = y * W, oa = Math.min(H - 1, y + r + 1) * W, os = Math.max(0, y - r) * W; for (let x = 0; x < W; x++) { a[o + x] = acc[x] * iw; acc[x] += tmp[oa + x] - tmp[os + x]; } }
    return a;
  }
  // masks → coverage, feature maps and the carving channels (kept off the openings and the plate)
  function unpack(md, kd, N, pl, B) {
    const { cov, lab, npl, RV, IV, AV } = B;
    for (let i = 0, j = 0; i < N; i++, j += 4) {
      const r = md[j] * (1 / 255), g = md[j + 1] * (1 / 255), c0 = r * (1 - g); cov[i] = c0; lab[i] = r < 0.5 ? 1 : g >= 0.5 ? 2 : 0;
      let keep = c0; if (pl) { const pv = md[j + 2] * (1 / 255); npl[i] = pv < 0.5 ? 1 : 0; keep *= 1 - pv; }
      if (keep > 0) { const k = keep * (1 / 255); RV[i] = kd[j] * k; IV[i] = kd[j + 1] * k; AV[i] = kd[j + 2] * k; }
    }
  }
  // heights: the band's profile from two look-up tables (by quarter device pixel of distance), the plate, the carving
  function heights(N, B, foL, fiL, hf, P) {
    const { cov, dd, nl, dp, npl, RV, IV, AV, Hh, FD } = B, nfo = foL.length - 1, nfi = fiL.length - 1, { hpl, pK, hr, hi, ha } = P;
    for (let i = 0; i < N; i++) { if (cov[i] <= 0.001) continue; // (only the nearest edge shapes the profile: the band is always wider than bead + chamfer)
      const q = (dd[i] * 4) | 0, near = nl[i]; let ia = near === 1 ? q : nfo, ie = near === 2 ? q : nfi; if (ia > nfo) ia = nfo; if (ie > nfi) ie = nfi;
      const fe = fiL[ie]; let z = foL[ia] + fe - hf; if (z < 0) z = 0; FD[i] = ia === nfo && ie === nfi ? 1 : 0;
      if (dp && npl[i] === 0) { FD[i] = 0; let t = (dp[i] - 0.5) * pK; if (t > 1) t = 1; else if (t < 0) t = 0; let pz = hf + hpl * t; if (pz > fe + hpl) pz = fe + hpl; if (pz > z) z = pz; }
      Hh[i] = z + hr * RV[i] - hi * IV[i] + ha * AV[i]; }
  }
  // light: normals of the height field, a light from the top-left, a highlight, hollows darkened, cuts filled with grime
  const NOISE = (() => { const a = new Float32Array(4096); let s = 12345; for (let i = 0; i < 4096; i++) { s = (s * 16807) % 2147483647; a[i] = s / 2147483647; } return a; })();
  function lightUp(BW, BH, K, B, ad, od, L) {
    const { cov, Hh, Hs, IV, AV, RV, FD } = B, { amb, dif, flat, lx, ly, lz, hx, hy, hz, specL, spc, cut, ao, cavK, A1, A2, verd, gd } = L, sN = specL.length - 1, iflat = 1 / flat;
    for (let y = 0; y < BH; y++) { const yu = y > 0 ? -BW : 0, yd = y < BH - 1 ? BW : 0, ny0 = (y & 63) << 6;
      for (let x = 0; x < BW; x++) { const i = y * BW + x, c0 = cov[i]; if (c0 <= 0.002) continue;
        const gx = (Hh[x < BW - 1 ? i + 1 : i] - Hh[x > 0 ? i - 1 : i]) * K * 0.5, gy = (Hh[i + yd] - Hh[i + yu]) * K * 0.5;
        const nl = 1 / Math.sqrt(gx * gx + gy * gy + 1), nx = -gx * nl, ny = -gy * nl;
        const ndl = nx * lx + ny * ly + nl * lz, df = (amb + dif * (ndl > 0 ? ndl : 0)) * iflat, ndh = nx * hx + ny * hy + nl * hz, sp = ndh > 0 ? specL[(ndh * sN) | 0] : 0;
        let cv = (Hs[i] - Hh[i]) * cavK; if (cv < 0) cv = 0; else if (cv > 1) cv = 1;
        let k2 = df * (1 - ao * cv) * (1 - cut * IV[i]), sp2 = sp; if (gd && FD[i]) { const g0 = gd * (1 - RV[i]); k2 *= 1 - g0 * (0.85 + 0.3 * NOISE[ny0 | (x & 63)]); sp2 = sp * (1 - g0 * 1.6 > 0 ? 1 - g0 * 1.6 : 0); } const j = i * 4; let r = ad[j], g = ad[j + 1], bl = ad[j + 2];
        if (A1) { const nz = NOISE[ny0 | (x & 63)]; let a = AV[i]; if (verd) { const v = cv * 1.5 - 0.3; if (v > 0) a += v * (0.35 + 0.65 * nz); }
          if (a > 0.01) { if (a > 0.85) a = 0.85; r += (A1[0] + (A2[0] - A1[0]) * nz - r) * a; g += (A1[1] + (A2[1] - A1[1]) * nz - g) * a; bl += (A1[2] + (A2[2] - A1[2]) * nz - bl) * a; } }
        od[j] = r * k2 + sp2 * spc[0]; od[j + 1] = g * k2 + sp2 * spc[1]; od[j + 2] = bl * k2 + sp2 * spc[2]; od[j + 3] = c0 * 255; } }
  }
  function remap(a, lo, hi) { const k = 1 / (hi - lo); for (let i = 0; i < a.length; i++) { const v = a[i]; if (v <= lo) a[i] = 0; else if (v >= hi) a[i] = 1; else { const t = (v - lo) * k; a[i] = t * t * (3 - 2 * t); } } }
  const POOL = {}; const pooled = (name, Ctor, N) => { let a = POOL[name]; if (!a || a.length < N) a = POOL[name] = new Ctor(Math.ceil(N * 1.25)); const v = a.subarray(0, N); v.fill(0); return v; };
  let OUTD = null; const outData = (W, H) => { if (!OUTD || OUTD.width !== W || OUTD.height !== H) OUTD = new ImageData(W, H); else OUTD.data.fill(0); return OUTD; };
  // scratch canvases, reused from one build to the next
  const SCR = []; const scratch = (i, W, H) => { let s = SCR[i]; if (!s) { const cv = document.createElement('canvas'); s = SCR[i] = { cv, x: cv.getContext('2d', { willReadFrequently: true }) }; }
    if (s.cv.width !== W || s.cv.height !== H) { s.cv.width = W; s.cv.height = H; } else { s.x.setTransform(1, 0, 0, 1, 0, 0); s.x.globalCompositeOperation = 'source-over'; s.x.clearRect(0, 0, W, H); }
    s.x.setTransform(1, 0, 0, 1, 0, 0); s.x.globalCompositeOperation = 'source-over'; s.x.globalAlpha = 1; return s.x; };

  function gem(c, cx, cy, r, col, set, idx) { // a diamond-cut gem (a lozenge, taller than wide) in a diamond-shaped bezel; r = half its height
    if (G.CBC && G.CBC.shaped && idx != null) { G.CBC.gem(c, cx, cy, r * 1.12, col, idx); return; } // (colorblind modes: a shape for each rarity, js/colorsafe.js)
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
  // runes for spell frames: strokes in a box 0..0.6 wide, -1..1 tall
  const RUNES = [
    [[0, -1, 0, 1], [0, -0.6, 0.5, -1], [0, -0.1, 0.5, -0.5]], [[0, 1, 0, -1], [0, -1, 0.5, -0.4], [0.5, -0.4, 0.5, 1]],
    [[0, -1, 0, 1], [0, -0.5, 0.45, 0], [0.45, 0, 0, 0.5]], [[0.45, -1, 0, 0], [0, 0, 0.45, 1]], [[0, -1, 0.6, 1], [0.6, -1, 0, 1]],
    [[0.3, -1, 0.3, 1], [0.3, -0.2, 0, -0.8], [0.3, -0.2, 0.6, -0.8]], [[0.3, -1, 0.3, 1], [0.3, -1, 0, -0.45], [0.3, -1, 0.6, -0.45]],
    [[0, -1, 0, 1], [0, -1, 0.45, -0.5], [0.45, -0.5, 0, 0], [0, 0, 0.45, 0.5], [0.45, 0.5, 0, 1]], [[0, -1, 0, 1], [0.6, -1, 0.6, 1], [0, -1, 0.6, 0], [0.6, -1, 0, 0]],
    [[0.3, -1, 0.6, -0.2], [0.6, -0.2, 0.3, 0.6], [0.3, 0.6, 0, -0.2], [0, -0.2, 0.3, -1], [0.3, 0.6, 0, 1], [0.3, 0.6, 0.6, 1]],
  ];

  // ---- the long motifs ----
  // Drawn into the carving masks (R relief / G incised / B accent) with a pen working in a run's local frame: s runs
  // along the side from the run's centre (one call per mirrored half), y across the field (logical px, + toward the
  // opening, ±fh at the field's edges). The pen maps through the side's own swoop, so a motif follows the frame's curves.
  const CH = { R: '#ff0000', I: '#00ff00', A: '#0000ff' };
  function makePen(x, map) {
    const mp = (pts) => pts.map(([s, y]) => map(s, y));
    return {
      line(pts, w0, w1, ch) { const P = mp(pts), n = P.length; if (n < 2) return; x.strokeStyle = CH[ch]; x.lineCap = 'round'; x.lineJoin = 'round';
        if (Math.abs(w1 - w0) < 0.03) { x.lineWidth = w0; x.beginPath(); P.forEach(([a, b2], i) => (i ? x.lineTo(a, b2) : x.moveTo(a, b2))); x.stroke(); return; }
        const segs = Math.min(4, n - 1), per = (n - 1) / segs; // a tapering line: short runs, each a little thinner
        for (let k = 0; k < segs; k++) { const a = Math.floor(k * per), z = Math.min(n - 1, Math.ceil((k + 1) * per)); x.lineWidth = w0 + (w1 - w0) * ((k + 0.5) / segs);
          x.beginPath(); for (let i = a; i <= z; i++) (i === a ? x.moveTo(P[i][0], P[i][1]) : x.lineTo(P[i][0], P[i][1])); x.stroke(); } },
      poly(pts, ch) { const P = mp(pts); x.fillStyle = CH[ch]; x.beginPath(); P.forEach(([a, b2], i) => (i ? x.lineTo(a, b2) : x.moveTo(a, b2))); x.closePath(); x.fill(); },
      dot(s, y, r, ch) { const [a, b2] = map(s, y); x.fillStyle = CH[ch]; x.beginPath(); x.arc(a, b2, r, 0, 7); x.fill(); },
      ring(s, y, r, lw, ch) { const [a, b2] = map(s, y); x.strokeStyle = CH[ch]; x.lineWidth = lw; x.beginPath(); x.arc(a, b2, r, 0, 7); x.stroke(); },
      leaf(s, y, ang, L, wd, ch) { // an almond leaf from (s, y) along ang
        const ca = Math.cos(ang), sa = Math.sin(ang), A = [], B = [];
        for (let i = 0; i <= 10; i++) { const t = i / 10, ww = wd * Math.pow(Math.sin(Math.PI * t), 0.85) * (1 - 0.25 * t), px = s + ca * L * t, py = y + sa * L * t; A.push([px - sa * ww, py + ca * ww]); B.push([px + sa * ww, py - ca * ww]); }
        this.poly(A.concat(B.reverse()), ch); },
      at: map,
    };
  }
  const wave = (s0, s1, A, nw, st = 0.3) => { const P = [], lam = (s1 - s0) / nw; for (let s = s0; s < s1; s += st) P.push([s, A * Math.sin((Math.PI * (s - s0)) / lam)]); P.push([s1, A * Math.sin(Math.PI * nw)]); return P; };
  const spiral = (cx, cy, r0, r1, a0, turns, dir) => { const P = [], n = Math.max(12, Math.ceil(turns * 28)); for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + dir * t * turns * Math.PI * 2, r = r0 + (r1 - r0) * t; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return P; };
  // a curl continuing a line that ends at (ex, ey) heading along (tx, ty): it bends to one side (+1 / -1) and winds in
  const curl = (ex, ey, tx, ty, r, turns, side) => { const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const nx = -ty * side, ny = tx * side, cx = ex + nx * r, cy = ey + ny * r, a0 = Math.atan2(ey - cy, ex - cx);
    const dir = -Math.sin(a0) * tx + Math.cos(a0) * ty > 0 ? 1 : -1; return spiral(cx, cy, r, r * 0.2, a0, turns, dir); };
  // a spiral sitting in the hollow beyond a wave's crest, fed by a short stalk from the crest
  const tendril = (sc, sgn, A, lam, fh, r) => { const C = [sc + lam * 0.05, -sgn * fh * 0.36]; return [[sc - lam * 0.07, sgn * A * 0.96]].concat(spiral(C[0], C[1], r, r * 0.18, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 1.15, -sgn)); };
  const endSlope = (A, lam, nw) => ((A * Math.PI) / lam) * Math.cos(Math.PI * nw);

  // one half of a side's run: from the gap g (left for a gem or mount) out to L (the corner)
  const MOTIF = {
    wood(p, L, g, fh, LV) { // a long sinuous vine, incised, with a long leaf cut from each crest and a curl into the corner
      const s0 = g + fh * 0.4, se = L - fh * 1.15, cw = LV >= 2 ? fh * 0.44 : fh * 0.62;
      if (se - s0 < fh * 2) { p.line([[s0, 0], [L - fh * 0.3, 0]], cw, cw * 0.7, 'I'); return; }
      const nw = Math.max(1, Math.round((se - s0) / (fh * 6))), A = fh * 0.5, lam = (se - s0) / nw, sl = endSlope(A, lam, nw);
      p.line(wave(s0, se, A, nw).concat(curl(se, 0, 1, sl, fh * 0.52, 1.15, sl > 0 ? -1 : 1).slice(1)), cw, cw * 0.62, 'I');
      if (LV >= 2) for (let i = 0; i < nw; i++) { const sc = s0 + lam * (i + 0.5), up = i % 2 === 0; p.leaf(sc - lam * 0.06, (up ? A : -A) * 0.92, up ? -0.62 : 0.62, fh * 1.75, fh * 0.34, 'I'); p.leaf(sc - lam * 0.2, (up ? A : -A) * 0.8, up ? 2.5 : -2.5, fh * 0.9, fh * 0.22, 'I'); }
      if (g < fh * 0.5) p.dot(0, 0, cw * 0.75, 'I'); // where the two halves meet
    },
    stone(p, L, g, fh, LV, Rn) { // one long channel cut along the stone, ending in volutes; moss has settled in it
      const s0 = g + fh * 0.45, se = L - fh * 1.25, cw = LV >= 2 ? fh * 0.64 : fh * 0.82;
      if (se - s0 < fh) { p.line([[s0, 0], [L - fh * 0.4, 0]], cw, cw, 'I'); return; }
      const A = fh * 0.2, sl = endSlope(A, se - s0, 1);
      p.line(wave(s0, se, A, 1).concat(curl(se, 0, 1, sl, fh * 0.78, 0.92, sl > 0 ? -1 : 1).slice(1)), cw, cw * 0.55, 'I');
      if (g > fh * 0.6 && LV >= 2) p.line([[s0 + fh * 0.4, 0]].concat(curl(s0, 0, -1, 0, fh * 0.62, 0.85, -1)), cw * 0.8, cw * 0.5, 'I'); // a smaller volute beside the gem
      if (LV >= 1) for (let s = s0; s < se; s += fh * 0.55) if (Rn() < 0.4) for (let j = 0; j < 3; j++) p.dot(s + (Rn() - 0.5) * fh * 0.9, (Rn() - 0.5) * cw * 0.6, fh * (0.13 + Rn() * 0.13), 'A');
    },
    copper(p, L, g, fh, LV, Rn) { // a raised vine winding the length of the side, tendrils curling into its hollows
      const s0 = g + fh * 0.4, se = L - fh * 1.2;
      if (se - s0 < fh * 2) { p.line([[s0, 0], [L - fh * 0.4, 0]], fh * 0.56, fh * 0.4, 'R'); return; }
      const nw = Math.max(1, Math.round((se - s0) / (fh * 6))), A = fh * 0.42, lam = (se - s0) / nw, sl = endSlope(A, lam, nw);
      p.line(wave(s0, se, A, nw).concat(curl(se, 0, 1, sl, fh * 0.54, 1.2, sl > 0 ? -1 : 1).slice(1)), fh * 0.52, fh * 0.32, 'R');
      if (LV >= 2) for (let i = 0; i < nw; i++) { const sgn = i % 2 === 0 ? 1 : -1, sc = s0 + lam * (i + 0.5); p.line(tendril(sc, sgn, A, lam, fh, fh * 0.4), fh * 0.28, fh * 0.16, 'R'); }
      // verdigris gathering in the cove along the outside, heavier toward the corners
      if (LV >= 1) for (let s = g; s < L; s += fh * 0.3) { const k = Math.max(0, (s - L * 0.4) / (L * 0.6)); if (Rn() > 0.2 + k * 0.6) continue; p.dot(s, -fh * (1.05 + Rn() * 0.2), fh * (0.1 + Rn() * 0.14), 'A'); }
    },
    silver(p, L, g, fh, LV) { // an engraved interlace: two lines crossing and recrossing, a punched dot in each loop, a pair of volutes at the end
      const s0 = g + fh * 0.3, se = L - fh * 0.95, lw = LV >= 2 ? fh * 0.22 : fh * 0.32;
      if (se - s0 < fh * 2) { p.line([[s0, 0], [L - fh * 0.3, 0]], lw * 1.4, lw * 1.4, 'I'); return; }
      const nw = Math.max(1, Math.round((se - s0) / (fh * 4.6))), A = fh * 0.56, lam = (se - s0) / nw;
      for (const sg of [1, -1]) { const sl = endSlope(A * sg, lam, nw); p.line(wave(s0, se, A * sg, nw).concat(curl(se, 0, 1, sl, fh * 0.42, 1.05, sl > 0 ? -1 : 1).slice(1)), lw, lw * 0.75, 'I'); }
      if (LV >= 2) { for (let i = 0; i < nw; i++) p.dot(s0 + lam * (i + 0.5), 0, fh * 0.2, 'I');
        for (const y of [-0.93, 0.93]) p.line([[g + fh * 0.1, fh * y], [L - fh * 0.15, fh * y]], fh * 0.1, fh * 0.1, 'I'); } // a fine engraved border either side
    },
    gold(p, L, g, fh, LV) { // a relief acanthus scroll: a winding stem, a spiral branch into each hollow ending in a leaf, a big curl into the corner
      const s0 = g + fh * 0.35, se = L - fh * 1.3;
      if (se - s0 < fh * 2) { p.line([[s0, 0], [L - fh * 0.4, 0]], fh * 0.54, fh * 0.38, 'R'); return; }
      const nw = Math.max(1, Math.round((se - s0) / (fh * 5.5))), A = fh * 0.4, lam = (se - s0) / nw, sl = endSlope(A, lam, nw);
      p.line(wave(s0, se, A, nw).concat(curl(se, 0, 1, sl, fh * 0.56, 1.25, sl > 0 ? -1 : 1).slice(1)), fh * 0.5, fh * 0.28, 'R');
      for (let i = 0; i < nw; i++) { const sgn = i % 2 === 0 ? 1 : -1, sc = s0 + lam * (i + 0.5);
        if (i % 2 === 0 || LV < 2) p.line(tendril(sc, sgn, A, lam, fh, fh * 0.48), fh * 0.34, fh * 0.18, 'R'); // a spiral branch curling into the hollow
        else { const a = sgn > 0 ? -0.62 : 0.62, x0 = sc - lam * 0.08, y0 = sgn * A * 0.92; p.leaf(x0, y0, a, fh * 1.7, fh * 0.42, 'R'); // a long acanthus leaf sweeping across, its midrib cut
          p.line([[x0, y0], [x0 + Math.cos(a) * fh * 1.35, y0 + Math.sin(a) * fh * 1.35]], fh * 0.09, fh * 0.05, 'I'); } }
      if (LV >= 2) p.leaf(se - fh * 0.2, 0, 0, fh * 1.0, fh * 0.26, 'R'); // a leaf unfurling out of the corner curl
    },
    platinum(p, L, g, fh, LV, Rn, rubies) { // filigree: two fine raised wires in a double scroll, rubies set in its loops and at its end
      const s0 = g + fh * 0.3, se = L - fh * 1.05, lw = LV >= 2 ? fh * 0.28 : fh * 0.38;
      if (se - s0 < fh * 2) { p.line([[s0, 0], [L - fh * 0.3, 0]], lw * 1.3, lw, 'R'); return; }
      const nw = Math.max(1, Math.round((se - s0) / (fh * 5))), A = fh * 0.58, lam = (se - s0) / nw;
      for (const sg of [1, -1]) { const sl = endSlope(A * sg, lam, nw); p.line(wave(s0, se, A * sg, nw).concat(curl(se, 0, 1, sl, fh * 0.44, 1.2, sl > 0 ? -1 : 1).slice(1)), lw, lw * 0.8, 'R'); }
      if (LV >= 2) for (const y of [-0.92, 0.92]) p.line([[g + fh * 0.1, fh * y], [L - fh * 0.15, fh * y]], fh * 0.12, fh * 0.12, 'R');
      if (LV >= 1) { const i = Math.floor(nw / 2), [x, y] = p.at(s0 + lam * (i + 0.5), 0); rubies.push([x, y, Math.min(fh * 0.5, lam * 0.2)]); }
    },
  };
  function runes(p, L, g, fh, LV, k) { // an inscription of engraved runes between two engraved rules
    const gw = fh * 0.95, step = fh * 1.3, gh = fh * 0.72; let i = k;
    for (let s = g + fh * 0.4; s + gw * 0.6 < L - fh * 0.3; s += step, i++) for (const [x1, y1, x2, y2] of RUNES[(i * 7 + 3) % RUNES.length]) p.line([[s + x1 * gw, y1 * gh], [s + x2 * gw, y2 * gh]], fh * 0.17, fh * 0.17, 'I');
    if (LV >= 2) for (const y of [-0.95, 0.95]) p.line([[g + fh * 0.1, fh * y], [L - fh * 0.15, fh * y]], fh * 0.1, fh * 0.1, 'I');
  }
  // the runs along the sides: corner o, along A, inward N, the side's offset function, extent t0..t1, centre tc, gap g
  function runsOf(S, kind) {
    const { w, h, q, rL, b, plates } = S, e = q + rL * 0.5, R = [];
    R.push({ k: 'top', o: [0, 0], A: [1, 0], N: [0, 1], off: (t) => offTop(S, t), t0: e, t1: w - e, tc: w / 2, g: S.cw * 0.92 });
    if (!plates) R.push({ k: 'bottom', o: [0, h], A: [1, 0], N: [0, -1], off: (t) => offBot(S, t), t0: e, t1: w - e, tc: w / 2, g: S.tabG ? S.tw * 0.92 : b >= 5 ? S.tw * 0.5 : 0 });
    const s1 = plates ? plates.y0 - b * 0.1 : h - e, sc = Math.max(e + 1, Math.min(s1 - 1, S.sideY)), sg = S.sideG ? S.sw * 0.92 : 0;
    R.push({ k: 'left', o: [0, 0], A: [0, 1], N: [1, 0], off: (t) => offSide(S, t), t0: e, t1: s1, tc: sc, g: sg });
    R.push({ k: 'right', o: [w, 0], A: [0, 1], N: [-1, 0], off: (t) => offSide(S, t), t0: e, t1: s1, tc: sc, g: sg });
    return R;
  }
  function carveAll(x, S, m, kind, LV, Rn, rubies) {
    const { b, fh0, bw, iw } = S;
    if (LV >= 1) for (const r of runsOf(S, kind)) for (const sg of [-1, 1]) {
      const L = sg > 0 ? r.t1 - r.tc : r.tc - r.t0; if (L < r.g + fh0 * 1.5) continue;
      const map = (s, y) => { const t = r.tc + sg * s, o = r.off(t), dc = (-o + bw + b - iw) / 2, fh = (b - iw + o - bw) / 2, d = dc + (y * fh) / fh0; return [r.o[0] + r.A[0] * t + r.N[0] * d, r.o[1] + r.A[1] * t + r.N[1] * d]; };
      const p = makePen(x, map);
      if (kind === 'spell' && r.k === 'top') runes(p, L, r.g, fh0, LV, sg > 0 ? 0 : 5);
      else MOTIF[m.name](p, L, r.g, fh0, LV, Rn, rubies);
    }
    // the corner lobes: each carries an ornament where the runs curl in
    const { q, w, h, rL } = S, ro = rL * 0.62;
    for (const [cx, cy, sx, sy] of [[q, q, 1, 1], [w - q, q, -1, 1], [q, h - q, 1, -1], [w - q, h - q, -1, -1]]) {
      const p = makePen(x, (u, v) => [cx + sx * u, cy + sy * v]);
      if (m.name === 'wood') { if (LV >= 1) p.ring(0, 0, ro * 0.7, ro * 0.24, 'I'); p.dot(0, 0, ro * 0.24, 'I'); }
      else if (m.name === 'stone') { p.dot(0, 0, ro * 0.62, 'R'); if (LV >= 1 && Rn() < 0.6) for (let j = 0; j < 4; j++) p.dot((Rn() - 0.2) * ro, (Rn() - 0.9) * ro * 0.5, ro * (0.1 + Rn() * 0.1), 'A'); }
      else if (m.name === 'copper') { p.dot(0, 0, ro * 0.4, 'R'); if (LV >= 1) p.ring(0, 0, ro * 0.84, ro * 0.18, 'R'); }
      else if (m.name === 'silver') { if (LV >= 1) p.line(spiral(0, 0, ro * 0.86, ro * 0.12, -Math.PI * 0.75, 1.5, 1), ro * 0.17, ro * 0.13, 'I'); else p.dot(0, 0, ro * 0.3, 'I'); }
      else if (m.name === 'gold') { p.dot(0, 0, ro * 0.42, 'R'); if (LV >= 2) for (const a of [-0.6, 0, 0.6]) p.leaf(0, 0, -Math.PI * 0.75 + a, ro * 1.1, ro * 0.26, 'R'); }
      else if (LV >= 1) p.ring(0, 0, ro * 0.98, ro * 0.16, 'R'); // platinum: a raised bezel round the corner jewel
    }
    // the plate's ends carry a rivet; a mount with no gem carries a boss
    const P0 = makePen(x, (s, y) => [s, y]);
    if (S.plates && b >= 5) { const ym = (S.plates.y0 + S.h - b + S.pb) / 2, r = Math.min(S.pe * 0.3, b * 0.16); for (const xx of [b - S.pe * 0.52, S.w - b + S.pe * 0.52]) P0.dot(xx, ym, r, 'R'); }
    if (!S.gemsOn) P0.dot(S.w / 2, S.gemY + 0.3, Math.max(0.6, b * 0.26), 'R');
    if (!S.tabG) P0.dot(S.w / 2, S.h - (b - S.eb) / 2 - (S.plates ? 0 : b * 0.12), Math.max(0.5, Math.min(b * 0.22, S.tw * 0.3)), 'R');
  }

  // ---- the material's own colour and grain, painted over the whole box (the masks cut it to shape) ----
  function paintAlbedo(c, S, m, Rn, u, LV) {
    const { w, h, b, ext, plates } = S, X0 = -ext - 1, Y0 = -ext - 1, X1 = w + ext + 1, Y1 = h + ext + 1;
    const clipPoly = (pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.clip(); };
    const ic = b + Math.max(S.rn * 2, S.rf || 0) + 1, boards = [[[X0, Y0], [X1, Y0], [w - ic, ic], [ic, ic]], [[X0, Y1], [X1, Y1], [w - ic, h - ic], [ic, h - ic]], [[X0, Y0], [ic, ic], [ic, h - ic], [X0, Y1]], [[X1, Y0], [w - ic, ic], [w - ic, h - ic], [X1, Y1]]]; // mitred boards, reaching in past the window's notches
    if (m.name === 'wood') { // four boards mitred at the corners, grain running along each; the plate a board of its own
      const grain = (hz, a0, a1, len0, len1, tone) => { c.fillStyle = tone; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
        const n = Math.max(6, Math.round((a1 - a0) / u / 1.6));
        for (let k = 0; k < n; k++) { const o = a0 + ((a1 - a0) * (k + Rn() * 0.8)) / n, ph = Rn() * 9, fq = 0.04 + Rn() * 0.1, amp = 0.1 + Rn() * 0.3 * Math.min(1, b / 6);
          c.strokeStyle = Rn() < 0.72 ? hexA(m.dark, 0.14 + Rn() * 0.22) : hexA(m.lite, 0.1 + Rn() * 0.12); c.lineWidth = u * (0.7 + Rn() * 0.7);
          c.beginPath(); for (let p2 = len0; p2 <= len1 + 3; p2 += 3) { const qq = o + Math.sin(p2 * fq + ph) * amp; hz ? c.lineTo(p2, qq) : c.lineTo(qq, p2); } c.stroke(); } };
      boards.forEach((pts, i) => { c.save(); clipPoly(pts); const hz = i < 2;
        grain(hz, hz ? (i === 0 ? Y0 : h - ic) : i === 2 ? X0 : w - ic, hz ? (i === 0 ? ic : Y1) : i === 2 ? ic : X1, hz ? X0 : Y0, hz ? X1 : Y1, sh(m.stops[1], (Rn() - 0.5) * 0.14 + (i === 0 ? 0.05 : i === 1 ? -0.05 : 0)));
        if (LV >= 1 && Rn() < 0.55) { const len = hz ? w : h, pp = len * (0.22 + Rn() * 0.56), qd = b * (0.3 + Rn() * 0.3), kx = hz ? pp : i === 3 ? w - qd : qd, ky = hz ? (i === 1 ? h - qd : qd) : pp; // a knot
          for (let r = 3; r >= 1; r--) { c.strokeStyle = hexA(m.dark, 0.16 + (3 - r) * 0.1); c.lineWidth = u; c.beginPath(); c.ellipse(kx, ky, (hz ? 1.6 : 0.7) * r * b * 0.09, (hz ? 0.7 : 1.6) * r * b * 0.09, 0, 0, 7); c.stroke(); } }
        c.restore(); });
      if (plates) { c.save(); c.clip(platePath(S)); grain(true, plates.y0, h, X0, X1, sh(m.stops[1], 0.1)); c.restore(); }
    } else if (m.name === 'stone') { // long dressed stones, one to each half side, a lintel for the plate; chisel speckle
      c.fillStyle = m.stops[1]; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
      boards.forEach((pts, i) => { for (const half of [0, 1]) { c.save(); clipPoly(pts); const t = (Rn() - 0.5) * 0.2; c.fillStyle = t > 0 ? `rgba(255,255,255,${t})` : `rgba(0,0,0,${-t})`;
        if (i < 2) c.fillRect(half ? w / 2 : X0, Y0, half ? X1 - w / 2 : w / 2 - X0, Y1 - Y0); else c.fillRect(X0, half ? h / 2 : Y0, X1 - X0, half ? Y1 - h / 2 : h / 2 - Y0); c.restore(); } });
      if (plates) { c.save(); c.clip(platePath(S)); c.fillStyle = 'rgba(255,255,255,0.1)'; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0); c.restore(); }
      for (const st of ['rgba(0,0,0,0.16)', 'rgba(255,255,255,0.2)']) { c.fillStyle = st; c.beginPath(); for (let i = 0; i < (w + h) * b * 0.35; i++) { const r = u * (0.6 + Rn() * 0.9), x = X0 + Rn() * (X1 - X0), y = Y0 + Rn() * (Y1 - Y0); if (x > b * 1.3 && x < w - b * 1.3 && y > b * 1.3 && y < (plates ? plates.y0 : h - b * 1.3)) continue; c.rect(x, y, r, r); } c.fill(); }
    } else { // metals: a soft diagonal sweep of light (the shading does the rest)
      const gr = c.createLinearGradient(0, 0, w * 0.6, h);
      gr.addColorStop(0, m.stops[0]); gr.addColorStop(0.3, m.stops[1]); gr.addColorStop(0.75, sh(m.stops[1], -0.1)); gr.addColorStop(1, m.stops[2]);
      c.fillStyle = gr; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
      if (m.name === 'copper') { // hammered: little dents, each lit on its lower-right inside
        const rr0 = b * 0.12; if (rr0 / u >= 0.9) for (let i = 0; i < ((w + h) * 2 * b) / (rr0 * rr0 * 30); i++) { const x = X0 + Rn() * (X1 - X0), y = Y0 + Rn() * (Y1 - Y0), r = rr0 * (0.7 + Rn() * 0.7);
          c.fillStyle = 'rgba(70,20,0,0.26)'; c.beginPath(); c.arc(x - r * 0.25, y - r * 0.25, r, 0, 7); c.fill(); c.fillStyle = 'rgba(255,225,190,0.32)'; c.beginPath(); c.arc(x + r * 0.3, y + r * 0.3, r * 0.65, 0, 7); c.fill(); } }
      else { // brushed grain along each side
        c.lineWidth = u * 0.8; for (let i = 0; i < (b + ext) / u * 0.7; i++) { const o = -ext + Rn() * (b + ext); c.strokeStyle = Rn() < 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.07)';
          c.beginPath(); c.moveTo(X0, o); c.lineTo(X1, o); c.moveTo(X0, h - o); c.lineTo(X1, h - o); c.moveTo(o, Y0); c.lineTo(o, Y1); c.moveTo(w - o, Y0); c.lineTo(w - o, Y1); c.stroke(); }
        if (m.name === 'platinum') for (let i = 0; i < 5; i++) { c.fillStyle = ['rgba(255,170,220,0.12)', 'rgba(170,220,255,0.14)', 'rgba(200,255,220,0.1)'][i % 3]; c.fillRect(X0, (h / 5) * i, X1 - X0, h / 10); }
      }
    }
  }

  let buildMs = 0, builds = 0; // (for perf checks: G.frameStats())
  // ---- a warm cache: the frames this device built are remembered, and rebuilt in idle moments on the next visit (or after
  // the screen's scale changes), so a shop or the codex doesn't wait on its first frames ----
  const WARM = 'warcamp_frames', warmList = new Map(); let warming = false, warmQ = null, warmSave = 0;
  try { for (const a of JSON.parse(localStorage.getItem(WARM) || '[]')) if (Array.isArray(a) && a.length === 7) warmList.set(a.join('|'), a); } catch (e) { /* none yet */ }
  const noteBuilt = (key, a) => { warmList.delete(key); warmList.set(key, a); if (warmList.size > 60) warmList.delete(warmList.keys().next().value);
    if (!warmSave) warmSave = setTimeout(() => { warmSave = 0; try { localStorage.setItem(WARM, JSON.stringify([...warmList.values()])); } catch (e) { /* storage full or off */ } }, 4000); };
  const idle = (fn) => G.quietly(fn, 2500); // (js/core.js: never in a battle; one of them takes longer than a frame)
  G.prewarmFrames = (now) => { const first = !warmQ; warmQ = now || [...starter(), ...[...warmList.values()].reverse(), ...codexFrames()]; if (!first) return; const step = (dl) => {
      if (!warmQ || !warmQ.length) { warmQ = null; return; }
      if (G.Easel && G.Easel.on) { const L = warmQ; warmQ = null; G.Easel.frames(L); return; } // (the second painter makes them: js/easel.js)
      if (dl.timeRemaining() > 5 && G.S) { const [r, w, h, kind, gem, plain, pl] = warmQ.shift(); warming = true; try { buildFrame(r, w, h, kind, Object.assign(gem === null ? {} : { gem }, plain ? { plain } : {}, pl ? { plates: pl } : {})); } catch (e) { warmQ = null; } warming = false; }
      idle(step); };
    idle(step); };
  // on the title screen the frames a new run opens with come first: the card back and the common to epic borders, as large as the free pack shows them
  const starter = () => { try { if (!G.scene || !G.scene.isTitle || !G.packCards) return []; const { cw, ch, bw, bh } = G.packDims('unit', 4), pl = layoutOf({ kind: 'unit' }, {}, cw, ch, 1).plates; return [['legendary', bw, bh, 'back', false, true, null], ...['common', 'uncommon', 'rare', 'epic'].map((r) => [r, cw, ch, 'unit', null, false, pl])]; } catch (e) { return []; } };
  const codexFrames = () => { try { const out = []; for (const [w, h] of [[58, 80], [100, 139]]) for (const kind of ['unit', 'spell']) { const pl = layoutOf({ kind }, kind === 'spell' ? Object.values(G.SPELLS)[0] : {}, w, h, 1).plates; for (const r of ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic']) out.push([r, w, h, kind, null, false, pl]); } return out; } catch (e) { return []; } }; // (last of all, the borders of the encyclopedia's lists and pages)
  setTimeout(() => G.prewarmFrames(), 1500);
  // A FRAME MADE ELSEWHERE (js/easel.js): what it is told by ([rarity, w, h, kind, gem, plain, plates]); G.frameHere(a): it is there; G.frameMake(S, style, a): in the other thread, the frame as plain data;
  // G.frameTake(S, style, a, fr): back on the page, its paths drawn again from their numbers. G.warmFrames(list): these are about to be wanted, before all others
  const frameArgs = (r, w, h, kind, o) => [r, w, h, kind, o.gem === undefined ? null : o.gem, !!o.plain, o.plates || null], frameOpt = ([, , , , gem, plain, pl]) => Object.assign(gem === null ? {} : { gem }, plain ? { plain } : {}, pl ? { plates: pl } : {}), frameKey = (r, w, h, kind, o) => r + '|' + kind + '|' + w + '|' + h + '|' + (o.gem === undefined ? '' : o.gem) + (o.plain ? 'p' : '') + (o.plates ? '|' + o.plates.y0 + ',' + o.plates.y1 : '');
  G.frameId = (a) => frameKey(a[0], a[1], a[2], a[3], frameOpt(a)) + '|' + frameK() + G.CARD_FRAME; G.frameHere = (a) => cacheK === frameK() && !!frameCache.get(frameKey(a[0], a[1], a[2], a[3], frameOpt(a)));
  G.frameMake = (S, style, a) => { G.S = S; G.CARD_FRAME = style; warming = true; const fr = Object.assign({}, buildFrame(a[0], a[1], a[2], a[3], frameOpt(a))); frameCache.clear(); warming = false; delete fr.sil; delete fr.mat; delete fr.holes; return fr; };
  G.frameTake = (S, style, a, fr) => { if (S !== G.S || style !== G.CARD_FRAME || G.frameHere(a)) return; const K = frameK(); if (K !== cacheK) { if (cacheK) return; cacheK = K; } Object.assign(fr, fr.geo ? G.pixPaths(fr.geo) : framePaths(fr.S)); frameCache.set(frameKey(a[0], a[1], a[2], a[3], frameOpt(a)), fr); builds++; };
  const framePaths = (S) => { const sil = pathFrom(silPts(S)), holes = [pathFrom(winPts(S))], mat = new Path2D(); if (S.plates) holes.push(insetPath(S)); mat.addPath(sil); holes.forEach((hp) => mat.addPath(hp)); return { sil, holes, mat }; };
  G.warmFrames = (L) => { L = L.filter((a) => a.velvet || !G.frameHere(a)); if (!L.length) return; if (G.Easel && G.Easel.on) { G.Easel.frames(L, true); return; } if (warmQ) warmQ = L.concat(warmQ); else G.prewarmFrames(L); };
  // the frames of cards of these rarities at a size, as drawCard asks for them
  G.cardFrames = (kind, w, h, rars) => { w = Math.round(w); h = Math.round(h); const pl = layoutOf({ kind }, kind === 'spell' ? Object.values(G.SPELLS)[0] : {}, w, h, 1).plates; return rars.map((r) => [r, w, h, kind, null, false, pl]); };
  G.frameStats = () => ({ builds, ms: Math.round(buildMs), cached: frameCache.size });
  function buildFrame(rarity, w, h, kind = 'unit', opt = {}) {
    const K = frameK(); if (K !== cacheK) { const had = cacheK; frameCache.clear(); cacheK = K; if (had) G.prewarmFrames(); }
    const pl = opt.plates || null, key = frameKey(rarity, w, h, kind, opt);
    const hit = frameCache.get(key); if (hit) return hit;
    const T0 = performance.now();
    if (G.CARD_FRAME === 'pixel') { const fr = G.pixFrame(MAT[rarity] ? rarity : 'common', G.RAR[rarity] || XRAR[rarity] || G.RAR.common, w, h, kind, opt, K, frameThick(w)); frameCache.set(key, fr); buildMs += performance.now() - T0; builds++; if (!warming) noteBuilt(key, frameArgs(rarity, w, h, kind, opt)); return fr; } // (pixel borders: js/pixframe.js)
    const m = MAT[rarity] || MAT.common, lit = LIT[m.name], RR = G.RAR[rarity] || XRAR[rarity] || G.RAR.common, idx = RR.idx, col = opt.gem || RR.color, gemsOn = opt.gem !== false;
    const S = shapeOf(idx, w, h, kind, gemsOn, pl), b = S.b, u = 1 / K;
    const pad = Math.max(PAD, Math.ceil(b * 2.6), S.ext + 2);
    const cv = document.createElement('canvas'); cv.width = Math.ceil((w + pad * 2) * K); cv.height = Math.ceil((h + pad * 2) * K);
    const c = cv.getContext('2d'); c.setTransform(K, 0, 0, K, pad * K, pad * K); c.lineJoin = 'round'; c.lineCap = 'round';
    const Rn = G.Art.rng(idx * 97 + w * 13 + h + (kind === 'spell' ? 7 : kind === 'item' ? 3 : kind === 'back' ? 5 : 0));
    const { sil, holes, mat } = framePaths(S);
    const plate = pl ? platePath(S) : null;
    const LV = S.fh0 * 2 * K < 3.2 ? 0 : S.fh0 * 2 * K < 6.5 ? 1 : 2; // how much carving the field can hold

    // ---- the box the shading works in: on the output's own device pixels (or, past 3× screens, at 3× and scaled up) ----
    const KP = Math.min(K, 3), same = KP === K;
    const bx = same ? Math.floor((pad - S.ext) * K) : 0, by = bx, BW = Math.ceil((w + S.ext * 2) * KP) + 2, BH = Math.ceil((h + S.ext * 2) * KP) + 2, ox = same ? pad * K - bx : S.ext * KP, oy = ox;
    const mk = (i, fill) => { const x = scratch(i, BW, BH); if (fill) { x.fillStyle = '#000'; x.fillRect(0, 0, BW, BH); x.globalCompositeOperation = 'lighter'; } x.setTransform(KP, 0, 0, KP, ox, oy); x.lineJoin = 'round'; x.lineCap = 'round'; return x; };
    const mx = mk(0, true); mx.fillStyle = '#ff0000'; mx.fill(sil); mx.fillStyle = '#00ff00'; holes.forEach((hp) => mx.fill(hp)); if (plate) { mx.fillStyle = '#0000ff'; mx.fill(plate); }
    const rubies = [], kx = mk(1, true); carveAll(kx, S, m, kind, LV, Rn, rubies);
    const ax = mk(2, false); paintAlbedo(ax, S, m, Rn, 1 / KP, LV);
    const md = mx.getImageData(0, 0, BW, BH).data, kd = kx.getImageData(0, 0, BW, BH).data, ad = ax.getImageData(0, 0, BW, BH).data;
    const N = BW * BH, F = (k) => pooled(k, Float32Array, N), U = (k) => pooled(k, Uint8Array, N), tmp = F('tmp');
    const B = { cov: F('cov'), lab: U('lab'), nl: U('nl'), npl: pl ? U('npl') : null, RV: F('RV'), IV: F('IV'), AV: F('AV'), Hh: F('Hh'), FD: U('FD') };
    unpack(md, kd, N, pl, B);
    B.dd = cdt(B.lab, BW, BH, B.nl, F('dd')); B.dp = pl ? cdt(B.npl, BW, BH, null, F('dp')) : null;
    const rb = clampN(Math.round(KP * S.fh0 * 0.16), 1, 3); boxBlur(B.RV, BW, BH, rb, tmp); remap(B.RV, 0.18, 0.72); boxBlur(B.IV, BW, BH, rb, tmp); remap(B.IV, 0.15, 0.7); if (m.acc) boxBlur(B.AV, BW, BH, 1, tmp);
    // ---- the height field: the band's profile, the plate standing proud, the carving raised or cut into the field ----
    const hf = 0.17 * b, hw = 0.07 * b, hbt = 0.28 * b, wb = 0.16 * b, wc = S.bw - wb, wch = 0.1 * b, wfl = S.iw - wch, fl = 0.05 * b, h0 = 0.03 * b;
    const fo = (d) => (d <= 0 ? hw : d < wb ? hw + (hbt - hw) * Math.sqrt(Math.max(0, 1 - (2 * d / wb - 1) ** 2)) : d < S.bw ? hw + ((hf - hw) * (1 - Math.cos((Math.PI * (d - wb)) / wc))) / 2 : hf);
    const fi = (d) => (d <= 0 ? h0 : d < wch ? h0 + (hf + fl - h0) * Math.pow(d / wch, 0.85) : d < S.iw ? hf + (fl * (1 + Math.cos((Math.PI * (d - wch)) / wfl))) / 2 : hf);
    const lut = (f, span) => { const n = Math.ceil((span * KP + 2) * 4) + 1, a = new Float32Array(n); for (let k = 0; k < n; k++) a[k] = f((k / 4 - 0.5) / KP); return a; }; // by quarter device pixel
    heights(N, B, lut(fo, S.bw), lut(fi, S.iw), hf, { hpl: 0.1 * b, pK: 1 / (0.1 * b * KP), hr: 0.2 * b, hi: 0.16 * b, ha: m.name === 'stone' ? 0.06 * b : 0 });
    if (KP >= 1.6) boxBlur(B.Hh, BW, BH, 1, tmp);
    B.Hs = F('Hs'); B.Hs.set(B.Hh); boxBlur(B.Hs, BW, BH, clampN(Math.round(KP * b * 0.2), 1, 8), tmp);
    // ---- light it ----
    const ln = Math.hypot(-0.5, -0.62, 0.6), lx = -0.5 / ln, ly = -0.62 / ln, lz = 0.6 / ln, hn = Math.hypot(lx, ly, lz + 1), specL = new Float32Array(513);
    for (let k = 0; k <= 512; k++) specL[k] = lit.ks * Math.pow(k / 512, lit.sh);
    const out = outData(BW, BH);
    lightUp(BW, BH, KP, B, ad, out.data, { amb: lit.amb, dif: lit.dif, flat: lit.amb + lit.dif * lz, lx, ly, lz, hx: lx / hn, hy: ly / hn, hz: (lz + 1) / hn, specL, spc: lit.spc, cut: lit.cut, ao: lit.ao, gd: lit.gd, cavK: 1 / (0.1 * b), A1: m.acc ? rgbOf(m.acc) : null, A2: m.acc2 ? rgbOf(m.acc2) : null, verd: m.name === 'copper' });
    const lx3 = scratch(3, BW, BH); lx3.putImageData(out, 0, 0); const lay = SCR[3].cv;

    // ---- under the material: glow (gold / platinum), drop shadow, dark outline, the frame's shadow cast into each opening ----
    if (idx >= 4 && !opt.plain) { c.save(); const hot = rarity === 'greater'; c.shadowColor = idx >= 5 ? 'rgba(200,190,255,0.95)' : hot ? 'rgba(255,96,40,1)' : 'rgba(255,205,80,0.9)'; c.shadowBlur = (idx >= 5 ? 5 : hot ? 6 : 4) * K; c.strokeStyle = idx >= 5 ? 'rgba(230,225,255,0.9)' : hot ? 'rgba(255,140,70,1)' : 'rgba(255,220,120,0.9)'; c.lineWidth = 1.2; c.stroke(sil); c.restore(); }
    c.save(); c.translate(0.35, 1); c.fillStyle = 'rgba(0,0,0,0.34)'; c.fill(mat, 'evenodd'); c.restore();
    c.strokeStyle = '#0c0709'; c.lineWidth = 1.5; c.stroke(sil); c.fillStyle = '#0c0709'; c.fill(mat, 'evenodd');
    for (const hp of holes) { c.save(); c.clip(hp); const big = new Path2D(); big.rect(-pad, -pad, w + pad * 2, h + pad * 2); big.addPath(hp);
      c.shadowColor = 'rgba(0,0,0,0.62)'; c.shadowBlur = Math.max(1.2, b * 0.4) * K; c.shadowOffsetX = 0.5 * K; c.shadowOffsetY = 0.9 * K; c.fillStyle = '#000'; c.fill(big, 'evenodd'); c.restore();
      c.strokeStyle = 'rgba(12,7,9,0.9)'; c.lineWidth = 1.1; c.stroke(hp); }
    if (same) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(lay, bx, by); c.restore(); }
    else { const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = true; c.drawImage(lay, -S.ext, -S.ext, BW / KP, BH / KP); c.imageSmoothingEnabled = sm; }

    // ---- crest (gold: a low crown, platinum: a low crown with filigree curls) and rays ----
    // one solid crown sits behind the cartouche's gem: five points (sharp tips, scalloped hollows between them, a bead on
    // each tip) on a curved circlet, the middle point only just clearing the gem and the others lower down its shoulders,
    // so it reads as a crown without standing tall. The platinum one is a little wider, with rubies and a small curl at each
    // end. Drawn before the gem, which sits over its middle.
    const gems = [], set = { lite: m.lite, mid: m.stops[1], dark: m.dark }, gx0 = w / 2, gy0 = S.gemY;
    if (idx >= 4 && !opt.plain) {
      const my = idx >= 5, cx = gx0, cy = gy0, R = gemsOn ? S.gemR : b * 1.05, ol = Math.max(u * 1.4, b * 0.12);
      const W = R + b * (my ? 1.05 : 0.85), yb = cy + R * 0.3, lift = my ? 0.08 : 0;
      // the tips (x, y) and the hollow between each pair (how far the scallop dips toward the gem)
      const T = [[-W + b * 0.1, cy - R * 0.45 - b * lift], [-R * 0.66, cy - R - b * (0.08 + lift)], [0, cy - R - b * (0.3 + lift)], [R * 0.66, cy - R - b * (0.08 + lift)], [W - b * 0.1, cy - R * 0.45 - b * lift]];
      const kg = c.createLinearGradient(cx - W, cy - R - b * 0.4, cx + W * 0.5, yb); kg.addColorStop(0, m.lite); kg.addColorStop(0.35, m.stops[1]); kg.addColorStop(1, m.stops[2]);
      const cr = new Path2D(); cr.moveTo(cx - W - b * 0.55, yb); cr.quadraticCurveTo(cx - W + b * 0.08, yb - b * 0.12, cx + T[0][0], T[0][1]); // (its ends sweep out into the frame)
      for (let k = 0; k < 4; k++) { const [x0, y0] = T[k], [x1, y1] = T[k + 1], mx = (x0 + x1) / 2, dip = Math.max(y0, y1) + b * 0.34; // a scalloped hollow down to the next tip
        cr.quadraticCurveTo(cx + mx, dip, cx + x1, y1); }
      cr.quadraticCurveTo(cx + W - b * 0.08, yb - b * 0.12, cx + W + b * 0.55, yb); cr.closePath();
      c.strokeStyle = '#0c0709'; c.lineWidth = ol * 2; c.stroke(cr); c.fillStyle = kg; c.fill(cr);
      // the circlet: a darker groove and a lit rim running round its foot
      c.save(); c.clip(cr); c.strokeStyle = hexA(m.dark, 0.55); c.lineWidth = Math.max(u, b * 0.09); c.beginPath(); c.moveTo(cx - W, yb - b * 0.42); c.quadraticCurveTo(cx, yb - b * 0.95, cx + W, yb - b * 0.42); c.stroke();
      c.strokeStyle = hexA(m.lite, 0.55); c.lineWidth = Math.max(u, b * 0.06); c.beginPath(); c.moveTo(cx - W, yb - b * 0.55); c.quadraticCurveTo(cx, yb - b * 1.08, cx + W, yb - b * 0.55); c.stroke(); c.restore();
      // the lit upper-left edges of the points
      c.strokeStyle = hexA(m.lite, 0.8); c.lineWidth = Math.max(u, b * 0.07); c.beginPath(); c.moveTo(cx + T[0][0] + b * 0.08, T[0][1] + b * 0.2); c.lineTo(cx + T[0][0] + b * 0.02, T[0][1] + b * 0.05);
      for (let k = 1; k < 3; k++) { c.moveTo(cx + T[k][0] - b * 0.28, T[k][1] + b * 0.36); c.lineTo(cx + T[k][0], T[k][1] + b * 0.04); } c.stroke();
      if (my) for (const s of [-1, 1]) { // a small filigree curl at each end, turning down and out
        const q = new Path2D(), x0 = cx + s * (W - b * 0.1), y0 = yb - b * 0.25; q.moveTo(x0, y0); q.bezierCurveTo(x0 + s * b * 0.55, y0 - b * 0.35, x0 + s * b * 0.95, y0 + b * 0.05, x0 + s * b * 0.62, y0 + b * 0.32);
        q.bezierCurveTo(x0 + s * b * 0.4, y0 + b * 0.48, x0 + s * b * 0.3, y0 + b * 0.2, x0 + s * b * 0.48, y0 + b * 0.12);
        c.strokeStyle = '#0c0709'; c.lineWidth = b * 0.22 + ol * 2; c.stroke(q); c.strokeStyle = kg; c.lineWidth = b * 0.22; c.stroke(q); }
      T.forEach(([x, y], k) => { const mid = k === 2, r = Math.max(0.45, b * (mid ? 0.17 : k % 2 ? 0.15 : 0.12)), X = cx + x, Y = y - r * 0.5; // a bead on each tip: a pearl up top, gems (rubies on platinum) below
        c.fillStyle = '#0c0709'; c.beginPath(); c.arc(X, Y, r + ol * 0.8, 0, 7); c.fill();
        c.fillStyle = mid ? '#fff' : my ? m.acc : k % 2 ? col : m.stops[1]; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(X - r * 0.3, Y - r * 0.35, Math.max(u * 0.6, r * 0.32), 0, 7); c.fill(); });
    }
    if (idx >= 5 && !opt.plain) { c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 0.35; const R0 = (gemsOn ? S.gemR : b) + b * 0.25; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + Math.PI / 12; if (Math.sin(a) < -0.5) continue; c.beginPath(); c.moveTo(gx0 + Math.cos(a) * R0, gy0 + Math.sin(a) * R0); c.lineTo(gx0 + Math.cos(a) * (R0 + b * 0.55), gy0 + Math.sin(a) * (R0 + b * 0.55)); c.stroke(); } } // a few short rays, none straight up
    // rubies set in the platinum filigree: cabochons in dark settings
    for (const [x, y, r] of rubies) { const rr = Math.max(0.6, r); c.fillStyle = '#0c0709'; c.beginPath(); c.arc(x, y, rr + Math.max(u, 0.45), 0, 7); c.fill();
      const g2 = c.createRadialGradient(x - rr * 0.35, y - rr * 0.4, rr * 0.05, x, y, rr); g2.addColorStop(0, m.acc2); g2.addColorStop(0.45, m.acc); g2.addColorStop(1, sh(m.acc, -0.55)); c.fillStyle = g2; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.arc(x - rr * 0.35, y - rr * 0.38, Math.max(u * 0.6, rr * 0.2), 0, 7); c.fill(); }
    // ---- gems: bigger and more numerous with rarity, on the cartouche, the tab, the side mounts, the corner lobes ----
    if (gemsOn) {
      const add = (x, y, r) => { gem(c, x, y, r, col, set, idx); gems.push({ x, y, r }); };
      add(gx0, gy0, S.gemR);
      if (S.tabG) add(w / 2, S.gemBY, S.gemB);
      if (S.sideG) { const sy = Math.max(S.q + S.rL, Math.min(pl ? pl.y0 - S.gemS * 1.4 : h, S.sideY)); add((b - S.es) / 2, sy, S.gemS); add(w - (b - S.es) / 2, sy, S.gemS); }
      if (idx >= 5) { const r = Math.min(b * 0.62, S.rL * 0.62); [[S.q, S.q], [w - S.q, S.q], [S.q, h - S.q], [w - S.q, h - S.q]].forEach(([x, y]) => add(x, y, r)); }
    }
    const fr = { cv, b, R: S.rL, gems, pad, K, sil, mat, holes, S, dim: null };
    if (G.FRAME_DEBUG) { const cp = (cv0) => { const d = document.createElement('canvas'); d.width = cv0.width; d.height = cv0.height; d.getContext('2d').drawImage(cv0, 0, 0); return d; }; fr.dbg = { mask: cp(mx.canvas), carve: cp(kx.canvas), alb: cp(ax.canvas), lay: cp(lay), LV }; }
    frameCache.set(key, fr); buildMs += performance.now() - T0; builds++; if (!warming) noteBuilt(key, frameArgs(rarity, w, h, kind, opt)); return fr;
  }
  const dimOf = (fr) => { if (!fr.dim) { const d = document.createElement('canvas'); d.width = fr.cv.width; d.height = fr.cv.height; const x = d.getContext('2d'); x.drawImage(fr.cv, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(10,6,12,0.58)'; x.fillRect(0, 0, d.width, d.height); fr.dim = { cv: d, pad: fr.pad, K: fr.K }; } return fr.dim; };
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
  G._buildFrame = buildFrame; G._clearFrames = () => frameCache.clear(); // (for the frame checks in the test sheets)
  // how far the lowest frame (mythic: its bottom tab and gem) hangs below a w-wide card's box at the bottom centre, in
  // logical px, outline included (the shop's price-tag pins hang just under it)
  // how far a card's frame reaches above its box at the top middle (the cartouche gem, and on legendary / mythic the low
  // crown and the pearl on its middle point), in logical px, outline included: for laying out lines just above cards
  G.frameAbove = (w, rarity = 'mythic') => { if (G.CARD_FRAME === 'pixel') return buildFrame(rarity, Math.round(w), 100).above + 0.3; const idx = (G.RAR[rarity] || G.RAR.common).idx, S = shapeOf(idx, Math.round(w), 100, 'unit', true, null), b = S.b;
    const gem = S.gemR - S.gemY, crown = idx >= 4 ? S.gemR + b * (0.3 + (idx >= 5 ? 0.08 : 0)) + Math.max(0.45, b * 0.17) * 1.5 + b * 0.12 - S.gemY : 0;
    return Math.max(gem, crown, S.et + S.e0) + 0.75; };
  G.frameBelow = (w) => { if (G.CARD_FRAME === 'pixel') return buildFrame('mythic', Math.round(w), 100).below + 0.3; const S = shapeOf(5, Math.round(w), 100, 'unit', true, null); return Math.max(S.eb + S.e0, S.tabG ? (S.eb + S.e0 - S.b) / 2 + S.gemB : 0) + 0.75; };
  // (sel: the white edge of a chosen one, all round the frame's own outline as a chosen card has it; user, 28 Dec: "Ensure the highlighting of cards on packs and relics look as good as it currently does with the cards")
  G.drawFrame = (c, rarity, x, y, w, h, o = {}, sel) => { w = Math.round(w); h = Math.round(h); const fr = buildFrame(rarity, w, h, 'item', o); x = Math.round(x); y = Math.round(y); if (sel && fr.sil) { c.save(); c.translate(x, y); c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke(fr.sil); c.restore(); } blitFrame(c, fr, x, y); return fr; };
  G.framePath = (rarity, w, h, o = {}) => { const fr = buildFrame(rarity, Math.round(w), Math.round(h), 'item', o); return fr && fr.sil; };

  // ---------- stat emblems: hand-made pixel art (native res, scaled by whole numbers) ----------
  // G.CARD_STAT_STYLE: 'A' = number over sword / inside shield / inside heart along the bottom (default)
  //                    'B' = compact row, small icon beside each number
  //                    'C' = corner emblems: sword bottom-left, heart bottom-right, shield under the cost coin
  G.CARD_STAT_STYLE = G.CARD_STAT_STYLE || 'A';
  const PIX = {};
  G.Mem.addGone(() => { for (const k in PIX) delete PIX[k]; });
  function pixSprite(kind) {
    if (PIX[kind]) return PIX[kind];
    const pal = { L: '#f2f6fa', S: '#9aa8ba', Y: '#ffe27a', G: '#e0a428', O: '#a0661a', B: '#7a4422', b: '#4a2814',
      r: '#d42a44', l: '#ff6e80', h: '#ffd2da', d: '#8a1022' };
    let w, hgt, cells = [];
    if (kind === 'sword') { // an upright silver broadsword: a wide blade with a fuller (the number sits on it, and it shows a little on both sides), steel crossguard, leather grip, pommel
      const rows = [
        '......e......', '.....elm.....', '....elLmd....', '...elLfmmd...', '...elLfmmd...', '...elLfmmd...', '...elLfmmd...', '...elLfmmd...', '...elLfmmd...',
        '...elLfmmd...', '...elLfmmd...', '.hhhhhhhhhhh.', 'gsssssssssssg', 'g....tTt....g', '....pPPpp....', '.....ppp.....'];
      const SW = { e: '#f4f7fb', l: '#d6dee8', L: '#bcc7d4', f: '#7f8ca0', m: '#a6b2c2', d: '#717e92', h: '#e4eaf2', s: '#7c899c', g: '#56627a',
        t: '#5a3820', T: '#7a5232', p: '#b8c3d0', P: '#eef2f7' };
      w = 15; hgt = 18; rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') cells.push([x + 1, y + 1, SW[ch]]); }));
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
  const blit = (c, kind, cx, cy, k) => { const cv = pixSprite(kind), q = k % 1 ? G.S || 1 : 1; c.imageSmoothingEnabled = false; c.drawImage(cv, Math.round((cx - (cv.width * k) / 2) * q) / q, Math.round((cy - (cv.height * k) / 2) * q) / q, cv.width * k, cv.height * k); return cv; }; // (on whole pixels of the screen)
  // one number size per card width (smaller than before); every number on a card uses it
  // how large the three emblems stand (k: logical px to one of their own pixels): 1 on small cards; on large ones (a pack's, the encyclopedia's page) as large as goes into a third of the card with a little air to the
  // next one, in whole pixels of the screen where that costs little, never more than 2. (It was 1 up to a card 103 wide and 2 from 104 on: a pack's cards are just that wide, so that the emblems doubled when the
  // game went full screen, and touched. User, 25 Dec)
  const emblemK = (w) => { if (w <= 62) return 1; const S = G.S || 1, fit = Math.max(1, Math.min(2, ((w - frameThick(w) * 2) / 3 - 1) / 16)), k = w >= 78 ? fit : 1 + (fit - 1) * (w - 62) / 16, u = Math.floor(k * S + 0.15); return u / (k * S) >= 0.86 ? Math.max(1, u / S) : k; };
  const statLayout = (c, w) => ({ NUM: Math.max(9, Math.min(12.5, Math.round(w * 0.25) / 2)), k: emblemK(w) });
  const nameSize = (w) => Math.min(w >= 90 ? 13 : 9, Math.max(8, w * 0.16)), typeOf = (c, w, aw, NUM) => G.cardType(c, w, aw / 3 - 0.5, aw - 2, NUM, nameSize(w));
  G.cardNamePx = (c, w) => typeOf(c, w, w - frameThick(w) * 2, statLayout(null, w).NUM).name; // (the size names have on cards this wide: relics use it, too)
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
    const K = Object.assign({ room: aw / 3 - 0.5 }, typeOf(c, w, aw, NUM)), C = st.col || [], Q = (i) => (C[i] ? Object.assign({ col: C[i] }, K) : K); // (one size and cut for every number on every card of this width: js/pixfont.js G.cardType)
    const cy = ay + ah - Math.round(8.5 * k) - 1, s1 = ax + aw / 6, s2 = ax + aw / 2, s3 = ax + aw * 5 / 6;
    blit(c, 'sword', s1, cy + k * 0.4, k); G.pixFig(c, atk, s1, cy - k * 0.5, Q(0)); // the number sits on the blade, guard and grip below it
    blit(c, 'shield', s2, cy, k); G.pixFig(c, arm, s2, cy - k * 0.5, Q(1));
    blit(c, 'heart', s3, cy - k * 0.5, k); G.pixFig(c, hp, s3, cy - k * 0.5, Q(2));
    return cy - 8 * k;
  }

  // art the close-up rule doesn't suit (z: zoom on an 84-wide card; x, y: sprite px the focus moves off the face)
  const CARD_ZOOM = {
    elf_horserider: { z: 1.3, x: 7, y: 5 },
    // (whoever rides: the rider and the face of what he rides, both. User, 25 Dec)
    elf_roc: { z: [1.65, 1.6, 1.45], x: [-3, -2, -2], y: [2, 1, 1] },
    drake_rider: { z: [1.4, 1.36, 1.3], x: [8, 9, 11], y: [6, 7, 7] },
    wyvern_rider: { z: [1.5, 1.5, 1.3], x: [7, 10, 11], y: [8, 7, 6] },
    worg_rider: { z: [1.5, 1.5, 1.4], x: [3, 8, 10], y: [6, 6, 6] },
    boar_rider: { z: 1.5, x: [3, 3, 5], y: [5, 6, 9] },
    dm_rider: { z: 1.6, x: 8, y: [10, 9, 8] },
    beast_wurm: { z: 1.5, x: 7 },
    mimic_wood: { z: 1.5 },
    mimic_iron: { z: 1.5 },
    mimic_gold: { z: 1.5 },
    mimic_big: { z: 1.15 },
    cel_mouther: { z: 1.5 },
    cel_broodwyrm: { z: [1.5, 1.42, 1.34], x: 1, y: [4, 4, 3] }, // (head, feelers and the bow of its neck)
    basilisk: { z: [1.55, 1.4, 1.22], x: [0, 0, 1], y: [3, 1, -2] }, // (the whole of its head, with crown and frill)
    bone_colossus: { z: [1.2, 1.2, 1.12], x: 0, y: [2, 2, 1] }, // (the crown of teeth, the horns, those on its shoulders)
    moonstag: { z: 0.95, x: -4, y: -17 }, // (its head and all of its antlers, the moon between them)
    dragon_red: { x: [0, 0, 4], y: [0, 0, 3] }, dragon_blue: { x: [0, 0, 4], y: [0, 0, 0] }, dragon_green: { x: [0, 0, 4], y: [0, 0, 3] }, dragon_black: { x: [0, 0, 4], y: [0, 0, 3] }, dragon_white: { x: [0, 0, 4], y: [0, 0, 2] }, // (the grown ones: the whole of the snout, to the raised nose, and the teeth; v0.9.156)
    dragon_turtle: { z: [2, 1.95, 1.9], x: [5, 6, 8], y: [3, 3, 3] }, // (the whole of its head, frill, horns and beak, and all of its fangs)
    thorn_mother: { z: [1.4, 1.22, 1.06], x: [2, 2, 1], y: [3, 2, 1] }, // (crown, face, arms and the first of her bells)
    dm_glabrezu: { z: [1.62, 1.55, 1.36], x: 0, y: [3, 3, 0] }, // (the anvil whole, horn and fire, and the tongs beside it)
    facetaker: { z: [1.75, 1.65, 1.5], x: 1, y: [6, 6, 5] }, // (head, shoulders and the first of its masks)
    soulmonger: { z: [1.6, 1.5, 1.4], x: 0, y: [2, 2, 1] }, // (the lock, the lamps and the hand held out)
    cel_beholder: { z: [1.9, 1.5, 1.35], x: [0, 0, 0], y: [2, 3, 5] }, // (hood, great eye and mouth, the first of its arms)
    elf_hawkrider_foot: { z: 3 },
    elf_eagleknight_foot: { z: 3 },
    elf_rocrider_foot: { z: 3 },
    wyvern_rider_orc: { z: 2.5 },
    kraken_tentacle: { x: -6, y: -8 },
    miasmar: { z: 1.5, x: 9, y: 0 }, miasmar2: { z: 1.4, x: 5, y: 2 }, // (the whole beak; the maw with the crown of thorns)
    wyrmfiend: { z: [2.3, 2.15, 2.05], x: -3, y: [3.5, 4, 4] }, // (head and shoulders before its open wings)
    hermit_dk: { z: 1.6 }, // (head, horns, beard and beads)
    orc_warlock: { z: [0, 1.8, 1.7], x: [0, 1, 1], y: [0, -3, -7] }, // (the burning hand, and the whole of the horns)
    dragon_dawn: { z: 1.35, x: -8, y: -1 }, // (all the rays of its horns, and the sunrise in its wings)
    pl_gorge: { z: 1.25, y: 6 },
    pl_mound: { z: 1.75, y: -2 },
    beast_chimera: { z: 1.6, x: [-13, -13, -14], y: [-9, -10, -10] }, // (all three heads)
  };
  G.CARD_ZOOM = CARD_ZOOM; // (the wanted posters show the same close-up: js/bounty.js)
  function drawArt(c, card, def, ax, ay, aw, ah, t, big, aw0 = aw, soft) { // aw0: the window the art is sized for (a thicker frame doesn't shrink it)
    const tier = card.tier || 1;
    const base = G.RACES[def.race] || '#555';
    const gr = c.createLinearGradient(0, ay, 0, ay + ah);
    gr.addColorStop(0, sh(base, -0.05)); gr.addColorStop(0.55, sh(base, -0.5)); gr.addColorStop(1, sh(base, -0.78));
    c.fillStyle = gr; c.fillRect(ax, ay, aw, ah);
    if (soft && !faceReady(def, tier)) return; // (o.soft: a list flying by doesn't wait for a portrait: the card stands there without its figure for a frame or two)
    let f = null; try { f = G.Art.portrait ? G.Art.portrait(def.sprite, tier) : G.Art.sprite(def.sprite, tier).walk[0]; } catch (e) { f = null; } // (just the one frame it shows)
    if (!f || !f.c) return;
    const face = f.face && f.face.r ? f.face : { x: f.ax, y: f.ay * 0.3, r: Math.max(3, (f.h || f.c.height) * 0.15) };
    const beast = f.c.width > f.c.height * 1.25; // wide creatures (dragons, wolves, wurms): face sits off-centre
    const fx = ax + aw * (beast ? 0.42 : 0.5), fy = ay + ah * (beast ? 0.36 : 0.32);
    const glow = c.createRadialGradient(fx, fy, 1, fx, fy, aw * 0.6), rar = G.RAR[def.rarity];
    glow.addColorStop(0, rar.idx >= 3 ? sh(rar.color, 0.1) + '88' : 'rgba(255,240,200,0.35)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = glow; c.fillRect(ax, ay, aw, ah);
    c.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 3; i++) { const rx = ax + aw * (0.15 + i * 0.32); c.beginPath(); c.moveTo(rx, ay); c.lineTo(rx + aw * 0.12, ay); c.lineTo(rx - aw * 0.1, ay + ah); c.lineTo(rx - aw * 0.22, ay + ah); c.fill(); }
    // one close-up for every card, whatever the unit's size: head and shoulders, 2 to 3 card px per sprite px on an 84-wide
    // card and the same share of the window on every other size (so a giant isn't a small figure next to a big-headed imp)
    const q = aw0 / 74, ov0 = CARD_ZOOM[def.sprite], ofT = (v) => (Array.isArray(v) ? v[tier - 1] : v), ov = ov0 && { z: ofT(ov0.z), x: ofT(ov0.x), y: ofT(ov0.y) }, S0 = Math.max(1, G.S || 2);
    let z = ov && ov.z ? ov.z : Math.max(2, Math.min(3, 12.6 / face.r + (beast ? 0.4 : 0)));
    z = Math.max(1, Math.round(z * q * S0)) / S0; // (a whole number of screen pixels per sprite pixel: every pixel the same size)
    const sx = Math.round(fx - (face.x + (ov && ov.x || 0)) * z), sy = Math.round(fy - (face.y + (ov && ov.y || 0)) * z);
    c.imageSmoothingEnabled = false;
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(fx, sy + f.ay * z, (f.c._pad ? f.c._pad[2] : f.c.width) * z * 0.25, 3 * z, 0, 0, 7); c.fill(); // (sized by the art's own width, not its clip padding)
    c.drawImage(f.c, sx, sy, f.c.width * z, f.c.height * z);
    const vg = c.createRadialGradient(ax + aw / 2, ay + ah * 0.45, aw * 0.35, ax + aw / 2, ay + ah * 0.5, aw * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)'); c.fillStyle = vg; c.fillRect(ax, ay, aw, ah);
  }

  // foot: where its window ends (the name's plate). The picture stands whole over it, however it bobs (user, 28 Dec: "move all spell art up a frame or two so its not clipped by the bottom as much or at all")
  function drawSpellArt(c, card, def, ax, ay, aw, ah, t, aw0 = aw, foot = ay + ah) {
    const col = def.bg || SPELL_BG[card.id] || '#5a3a8a';
    const s = Math.max(aw0 >= 43 ? 2 : 1 /* (as large in the hand) */, Math.floor((aw0 * 0.66) / 16)), bob = Math.max(1, s * 0.4), mid = Math.max(ay + 8 * s + bob + 0.5, Math.min(ay + ah * 0.4, foot - 8 * s - bob - Math.max(1, s * 0.5)));
    const gr = c.createRadialGradient(ax + aw / 2, mid, 2, ax + aw / 2, mid + ah * 0.05, aw * 0.9);
    gr.addColorStop(0, sh(col, 0.25)); gr.addColorStop(0.5, sh(col, -0.45)); gr.addColorStop(1, '#120a16');
    c.fillStyle = gr; c.fillRect(ax, ay, aw, ah);
    for (let i = 0; i < 10; i++) { const a = t * 0.8 + i * 0.63, r = aw * (0.22 + (i % 3) * 0.08);
      c.fillStyle = i % 2 ? 'rgba(255,255,255,0.55)' : sh(col, 0.5); c.fillRect(Math.round(ax + aw / 2 + Math.cos(a) * r), Math.round(mid + Math.sin(a) * r * 0.8), aw > 80 ? 2 : 1, aw > 80 ? 2 : 1); }
    const ic = G.icons && G.icons[G.SPELL_ICON[card.id]];
    if (ic) { c.imageSmoothingEnabled = false;
      c.drawImage(ic, Math.round(ax + aw / 2 - 8 * s), Math.round(mid - 8 * s + Math.sin(t * 2) * bob), 16 * s, 16 * s); }
  }

  // a card's layout: the frame's band, the art window, the name and stats panel (which decides where the plate sits)
  function layoutOf(card, def, w, h, tier) {
    const spell = card.kind === 'spell', b = frameThick(w), ax = b, ay = b, aw = w - b * 2, ah = h - b * 2, { NUM, k } = statLayout(null, w);
    let style = G.CARD_STAT_STYLE || 'A'; if (style === 'B' && w < 96) style = 'A'; // B needs room for icon + number side by side
    // a spell's headline: one short line (def.card when the full stat line, def.lbl, would crowd the card: the description
    // and tooltips spell out the whole effect); def.cardLbl still allows a few lines; the strip grows to hold them
    const spLines = spell ? String(def.cardLbl && G.spellTier ? def.cardLbl(G.spellTier(def, tier)) : def.card && G.spellTier ? def.card(G.spellTier(def, tier)) : G.spellLabel ? G.spellLabel(def, tier) : def.kind === 'heal' ? `HEAL ${def.power}` : def.kind === 'buff' ? `+${Math.round(def.power * 100)}% ATK` : `DMG ${def.power}`).split('\n') : null;
    const lnH = spLines && spLines.length > 1 ? Math.max(7, Math.round(NUM * 0.95)) : 0;
    const shh = spell ? Math.max(14, Math.round(NUM * 1.75)) + lnH * (spLines.length - 1) : style === 'B' ? Math.round(NUM * 1.6) : Math.round(17 * k) + 2, sy = ay + ah - shh;
    const nh = Math.max(10, Math.round(h * 0.115)), ny = sy - nh, py0 = ny - clampN(Math.round(b * 0.3), 1, 3);
    const plates = w >= 40 && py0 - ay >= ah * 0.38 ? { y0: py0, y1: ny } : null; // too small a card keeps one window
    return { b, ax, ay, aw, ah, NUM, k, style, spLines, lnH, shh, sy, nh, ny, py0, plates };
  }
  // where a card's art window ends (the plate's top): labels laid over a card (EVOLVES, a shop note) sit just above it,
  // inside the card, clear of the border
  G.cardArtBottom = (card, w, h) => { w = Math.round(w); h = Math.round(h); const L = layoutOf(card, G.cardDef(card), w, h, card.tier || 1); return L.plates ? L.py0 : L.ny; };
  // the numbers of a card whose unit has more (green) or less (red) than its own
  G.faceNums = (a, b) => { const r = Math.round, up = (x, y) => (r(y) > r(x) ? '#8dff8a' : r(y) < r(x) ? '#ff8a78' : null); return { atk: r(b.atk) === r(a.atk) ? a.atk : r(b.atk), armor: r(b.armor), hp: r(b.maxhp) === r(a.hp) ? a.hp : r(b.maxhp), col: [up(a.atk, b.atk), up(a.armor, b.armor), up(a.hp, b.maxhp)] }; };
  const faceReady = (def, tier) => !def.sprite || !G.Easel || G.Easel.face(def.sprite, tier);
  // ---------- the still part of a card's face, kept as a picture ----------
  // A face is some forty things drawn one over the other (gradients, the figure, the name, three numbers with their emblems, diamonds, a banner), sixty times a second
  // for every card in sight. All but the sweeping light, a spell's motes and the gems' twinkle stays the same: it is drawn once at the screen's own pixels and laid down
  // whole. While a card moves its picture moves with it by whole screen pixels; where it comes to rest it is drawn afresh for that very place (at most a few a frame).
  // Not for a card that is tilted, enlarged or half see-through just now: that one is drawn as ever. Pictures no longer needed are painted over, not thrown away
  const FACES = new Map(); let facePx = 0, faceAt = -1, faceN = 0; const FACE_MB = 56, spare = []; G.Mem.add(() => { FACES.clear(); spare.length = 0; facePx = 0; });
  const faceCv = (W, H) => { let q = null; for (let i = 0; i < spare.length; i++) if (spare[i].cv.width === W && spare[i].cv.height === H) { q = spare.splice(i, 1)[0]; break; } if (!q) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; q = { cv, x: cv.getContext('2d') }; } else { q.x.setTransform(1, 0, 0, 1, 0, 0); q.x.clearRect(0, 0, W, H); } q.x.imageSmoothingEnabled = false; return q; };
  function face(c, card, def, o, w, h, tier, ax, ay, aw, ah, spell, two, art, sweep, over) {
    if (w < 24 || c !== G.ctx || c.globalAlpha !== 1 || G.FACES_OFF) return false; const m = c.getTransform(), S = G.S; if (Math.abs(m.b) > 1e-5 || Math.abs(m.c) > 1e-5 || Math.abs(m.a - S) > S * 3e-4 || Math.abs(m.d - S) > S * 3e-4) return false;
    if (!spell && o.soft && !faceReady(def, tier)) return false;
    const st = spell ? null : G.tierStats(def, tier), q = st && o.st ? G.faceNums(st, o.st) : null, key = card.id + '|' + tier + '|' + w + 'x' + h + (spell ? 's' : '') + '|' + S + '|' + G.CB + G.CARD_FRAME + G.CARD_STAT_STYLE + G.TXTQ + '|' + (st ? [st.atk, st.armor, st.hp, st.count, G.costAt(def, tier)] : '') + (q ? [q.atk, q.armor, q.hp, q.col] : '') + '|' + (o.count == null ? '' : 'c' + o.count) + (o.noCount ? 'n' : '') + (o.dim ? 'd' : '') + (o.label ? o.label + (o.labelCol || '') + (o.labelBg || '') : '');
    const X = m.e, Y = m.f; let F = FACES.get(key), i = 0; if (faceAt !== G.frameNo) { faceAt = G.frameNo; faceN = 0; }
    if (F) { // the same card may lie on the screen twice: each keeps its own place
      const near = F.find((f) => f.at === G.frameNo ? false : Math.abs(f.X - X) < 0.01 && Math.abs(f.Y - Y) < 0.01) || F.find((f) => f.at !== G.frameNo) || (F.length < 3 ? null : F[0]); i = near ? F.indexOf(near) : F.length; }
    else FACES.set(key, (F = [])); let f = F[i]; const fx = X - Math.floor(X), fy = Y - Math.floor(Y), exact = f && Math.abs(f.fx - fx) < 0.004 && Math.abs(f.fy - fy) < 0.004, still = f && Math.abs(f.X - X) < 0.01 && Math.abs(f.Y - Y) < 0.01;
    if (!f && !o.soft && faceN > 1) { if (!F.length) FACES.delete(key); return false; } // (five new cards at once, a reroll: two kept a frame, the others are drawn as ever meanwhile)
    if (!f || (!exact && still && faceN < 4)) { faceN++; const x0 = Math.floor(ax * S + fx) - 1, y0 = Math.floor(ay * S + fy) - 1, W = Math.ceil((ax + aw) * S + fx) + 1 - x0, H = Math.ceil((ay + ah) * S + fy) + 1 - y0; if (!f) { f = F[i] = { L: [] }; facePx += W * H * (two ? 2 : 1); } else for (const l of f.L) spare.push(l);
      const lay = (fns) => { const l = faceCv(W, H), g = l.x; g.save(); g.setTransform(S, 0, 0, S, fx - x0, fy - y0); g.beginPath(); g.rect(ax, ay, aw, ah); g.clip(); for (const fn of fns) fn(g); g.restore(); return l; };
      f.L = spell ? [lay([over])] : two ? [lay([art]), lay([over])] : [lay([art, over])]; f.fx = fx; f.fy = fy; f.x0 = x0; f.y0 = y0; }
    f.X = X; f.Y = Y; f.at = G.frameNo; const px = Math.round(X - f.fx) + f.x0, py = Math.round(Y - f.fy) + f.y0, put = (l) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(l.cv, px, py); c.restore(); };
    if (spell) { art(c); sweep(); put(f.L[0]); } else { put(f.L[0]); if (two) { sweep(); put(f.L[1]); } }
    FACES.delete(key); FACES.set(key, F); // (the ones longest out of sight make room)
    const lim = FACE_MB * 262144 * G.Mem.k; if (facePx > lim) for (const [k, V] of FACES) { if (facePx <= lim * 0.9 || k === key) break; FACES.delete(k); for (const v of V) for (const l of v.L) { facePx -= l.cv.width * l.cv.height; if (spare.length < 40) spare.push(l); } }
    return true; }
  const bannerAt = (ax, ay, aw, w, NUM, S) => { const bw = Math.min(24, Math.max(9, NUM * 1.55, (w - 60) * 0.545)), dd = Math.max(0, S.rn * 0.6); return [ax + aw - bw / 2 - 0.9 - dd * 0.35, ay + 2 + dd * 0.6, bw]; };
  // where the team size banner of a unit card drawn at x, y lies: [x, y, w, h] (js/guide.js points at it)
  G.cardBanner = (card, x, y, w, h) => { w = Math.round(w); h = Math.round(h); const def = G.cardDef(card), L = layoutOf(card, def, w, h, card.tier || 1), S = buildFrame(def.rarity, w, h, 'unit', L.plates ? { plates: L.plates } : {}).S, r = G.bannerBox(...bannerAt(L.ax, L.ay, L.aw, w, L.NUM, S)); return [Math.round(x) + r[0], Math.round(y) + r[1], r[2], r[3]]; };
  const haloOf = (fr, col, w, h) => { const S = G.S || 1, k = col + '|' + S; if (fr.halo && fr.halo.k === k) return fr.halo; const m = Math.ceil(20 + 8 / S), cv = document.createElement('canvas'); cv.width = Math.ceil((w + m * 2) * S); cv.height = Math.ceil((h + m * 2) * S); const x = cv.getContext('2d'); x.setTransform(S, 0, 0, S, m * S, m * S);
    x.shadowColor = x.strokeStyle = col; x.shadowBlur = 6 * S; x.lineWidth = 5; x.lineJoin = 'round'; x.stroke(fr.sil); return (fr.halo = { k, cv, m, w: cv.width / S, h: cv.height / S }); };
  G.drawCard = (c, card, x, y, w, h, o = {}) => {
    const def = G.cardDef(card), rar = G.RAR[def.rarity], spell = card.kind === 'spell', t = o.time || 0, tier = card.tier || 1;
    w = Math.round(w); h = Math.round(h);
    const big = w >= 90, { b, ax, ay, aw, ah, NUM, k, style, spLines, lnH, shh, sy, nh, ny, py0, plates } = layoutOf(card, def, w, h, tier);
    const mini = w < 34; // a thumbnail (sea loot, crew rows): just the art and the cost; a held tip shows the rest, so no text piles up
    const fr = buildFrame(def.rarity, w, h, spell ? 'spell' : 'unit', plates ? { plates } : {}), S = fr.S;
    c.save(); c.translate(Math.round(x), Math.round(y));
    c.save(); c.beginPath(); c.rect(ax, ay, aw, ah); c.clip();
    const aw0 = w - Math.max(3, Math.round(w * 0.06)) * 2; // the art keeps the size it had before the frames grew thicker
    // the still parts of a face are kept as pictures (face(), below): the art, and what is written over it; between them goes the light that sweeps over the finest cards
    const art = (c) => { if (spell) drawSpellArt(c, card, def, ax, ay, aw, ah, t, aw0, mini ? ay + ah : plates ? py0 : ny); else drawArt(c, card, def, ax, ay, aw, ah, t, big, aw0, o.soft); };
    const sweep = () => { if (rar.idx >= 4) { const gx = ax - aw + ((t * 0.6) % 2) * aw * 1.6, yb = plates ? py0 : ay + ah; if (gx > ax + aw) return; c.fillStyle = 'rgba(255,255,255,0.035)'; for (let i = 0; i < 4; i++) { const d = aw * (0.2 - i * 0.06), x0 = gx + aw * 0.125; c.beginPath(); c.moveTo(x0 - d, yb); c.lineTo(x0 + d, yb); c.lineTo(x0 + aw * 0.5 + d, ay); c.lineTo(x0 + aw * 0.5 - d, ay); c.fill(); } } }; // (soft at both its edges: a hard bar of light that ran over the picture looked like a flicker)
    const over = (c) => {
    if (plates) { // the recessed panel under the plate: dark, with the art showing dimly through it
      const pg = c.createLinearGradient(0, ny, 0, ay + ah); pg.addColorStop(0, 'rgba(16,9,18,0.62)'); pg.addColorStop(1, 'rgba(10,6,12,0.76)');
      c.fillStyle = pg; c.fillRect(ax, ny, aw, ay + ah - ny);
      c.fillStyle = 'rgba(255,236,200,0.1)'; c.fillRect(ax + 3, sy - 0.5, aw - 6, 0.6); // a faint rule between the name and the stats
    } else if (!mini) { const fg = c.createLinearGradient(0, ny - nh, 0, ay + ah);
      fg.addColorStop(0, 'rgba(10,6,12,0)'); fg.addColorStop(0.4, 'rgba(10,6,12,0.42)'); fg.addColorStop(1, 'rgba(10,6,12,0.73)');
      c.fillStyle = fg; c.fillRect(ax, ny - nh, aw, ay + ah - (ny - nh)); }
    const fullName = !spell && G.cardName ? G.cardName(def, tier) : def.name;
    if (!mini) { const n0 = nameSize(w), nW = aw - 3, nH = nh - 1, TY = typeOf(c, w, aw, NUM), one = (s) => !!s && G.pixLine(c, s, w / 2, ny + nh / 2, '#fff', TY.name, aw - 0.9); // the name, inside its panel, at the size every name has on cards this wide
      if (G.langOn) { const all = G.tr(fullName), short = (G.LANGS[G.LANG].short || {})[fullName], W = all.split(' '), at = (s, px) => !!s && px > 0 && G.pixLine(c, G.langLine(s), w / 2, ny + nh / 2, '#fff', px, aw - 0.9), P = TY.name, Q = P > 2 ? P - 1 : 0; /* (js/lang.js: which word of a name may go is another question in every language. Its own short form; the whole of it a step smaller; its first words; at last whatever goes in) */
        if (!G.pixFits(fullName)) fitLine(c, short && !G.pixFits(short) ? G.langLine(short) : fullName, w / 2, ny + nh / 2, nW, nH + 2.5, n0 + 0.5, 6.5, '#fff'); else if (!at(all, P) && !at(short, P) && !at(all, Q) && !at(short, Q) && !(W.length > 2 && at(W.slice(0, 2).join(' '), Q || P)) && !at(W[0], P) && !at(W[0], Q)) for (let k = all.length - 1; k > 2 && !at(all.slice(0, k).trim() + '.', Q || P); k--); }
      else if (!one(fullName) && !one(G.CARD_SHORT[fullName]) && !one(fullName.split(' ').slice(1).join(' ')) && !one(fullName.split(' ').slice(-1)[0])) {
      let name = fullName; if (!fitLine(c, name, w / 2, ny + nh / 2, nW, nH, n0, 6.5, '#fff', false, true)) name = fullName.split(' ').slice(-1)[0];
      fitLine(c, name, w / 2, ny + nh / 2, nW, nH, n0, 6, '#fff'); } }
    const cy = sy + shh / 2;
    const pips = (ps) => { for (let i = 0; i < 3; i++) { const qx = ax + 3 + i * (ps + (w >= 90 ? 2 : 1)), qy = ay + 3.5, on = i < tier; // tier diamonds: side by side with a little air between them, clear of the window's corner
      c.fillStyle = '#140c10'; c.beginPath(); c.moveTo(qx + ps / 2, qy - 0.5); c.lineTo(qx + ps + 0.5, qy + ps / 2); c.lineTo(qx + ps / 2, qy + ps + 0.5); c.lineTo(qx - 0.5, qy + ps / 2); c.fill();
      c.fillStyle = on ? '#ffd23a' : 'rgba(255,255,255,0.18)'; c.beginPath(); c.moveTo(qx + ps / 2, qy + 1); c.lineTo(qx + ps - 1, qy + ps / 2); c.lineTo(qx + ps / 2, qy + ps - 1); c.lineTo(qx + 1, qy + ps / 2); c.fill();
      if (on) { c.fillStyle = '#fff6c0'; c.fillRect(Math.round(qx + ps / 2 - 1), Math.round(qy + ps / 2 - 1), 1, 1); } } };
    const starMark = () => { const ps = Math.max(6, Math.round(w * 0.1)); G.tierStar(c, ax + 3.5 + ps * 0.92, ay + 3.5 + ps * 0.9, ps * 0.87, def.rarity); }; // in place of the tier diamonds
    if (mini) {
      if (!spell) { const bw = Math.max(7, w * 0.4); G.drawTeamBanner(c, ax + aw - bw / 2 - 1.5, ay + 1.5, bw, G.costAt(def, tier)); } // the cost alone, hung in the corner
    } else if (spell) {
      // the headline follows the spell's tier (js/spells.js); spells show tier pips like units
      const col = G.spellColor ? G.spellColor(def) : def.kind === 'heal' ? '#8affa0' : def.kind === 'buff' ? '#ffb07a' : '#ffd27a';
      if (spLines.length === 1) { const TY = typeOf(c, w, aw, NUM); if (!G.pixLine(c, spLines[0], w / 2, cy, col, Math.max(TY.name, TY.fig[0]), aw - 2) && !G.pixLine(c, spLines[0], w / 2, cy, col, TY.name, aw - 1)) fitLine(c, spLines[0], w / 2, cy, aw - 5, shh - 2, NUM, 5.5, col); }
      else { // every line at one shared size: the largest that fits the widest
        let fs = Math.min(NUM, lnH + 1); const wide = (f) => spLines.some((ln) => { c.font = `700 ${f}px ${G.FONT}`; return c.measureText(ln).width + Math.max(2, f / 3.5) > aw - 5; });
        while (fs > 5.5 && wide(fs)) fs -= 0.5;
        spLines.forEach((ln, i) => { const last = i === spLines.length - 1, f = last ? Math.max(5.5, fs - 1) : fs; fitLine(c, ln, w / 2, cy + (i - (spLines.length - 1) / 2) * lnH, aw - 5, lnH + 3, f, f, last ? '#e8dcc0' : col); }); }
      if (tier >= 3) starMark(); else pips(Math.max(6, Math.round(w * 0.09)));
    } else {
      const st0 = G.tierStats(def, tier), st = o.st ? Object.assign({}, st0, G.faceNums(st0, o.st)) : st0; // (o.st: what it has with its team's bonuses, G.liveStats)
      drawStats(c, st, def, w, h, ax, ay, aw, ah, NUM, k, style);
      if (def.rarity !== 'mythic' && tier < 3) pips(Math.max(6, Math.round(w * 0.09)));
      else starMark(); // at its top tier every unit earns the star of its gemstone; a mythic has no tiers and always wears its red one
      // how much of the team it takes: a small war banner hung in the art window's top right corner (js/teamsize.js), clear of its notch
      { const [bx, by, bw] = bannerAt(ax, ay, aw, w, NUM, S); G.drawTeamBanner(c, bx, by, bw, G.costAt(def, tier)); }
      if (st.count > 1 && (o.count != null ? o.count > 0 : !o.noCount)) G.txt(c, '×' + (o.count != null ? o.count : st.count), ax + 3, ay + Math.max(6, Math.round(w * 0.1)) + 3 + NUM / 2 + 1, o.count != null ? '#7dff8a' : '#fff', NUM, 'left', true); // (o.count: how many still stand, in a fight)
    }
    if (o.label) { // a note laid on the card (EVOLVES, why it can't be taken): a dark tab at the foot of the art, fitted inside the opening
      const ls = String(o.label).toUpperCase(), fs = fit(c, ls, 8, aw - 8, 5, true); c.font = `700 ${fs}px ${G.FONT_H}`;
      const tw = Math.min(aw - 2, Math.ceil(c.measureText(ls).width) + 6), th = Math.max(8, Math.round(fs + 3)), ty = (plates ? py0 : ny) - th - 1;
      if (o.labelBg) { c.fillStyle = '#140c10'; c.fillRect(Math.round(w / 2 - tw / 2) - 1, ty - 1, tw + 2, th + 2); } c.fillStyle = o.labelBg || 'rgba(14,8,16,0.92)'; c.fillRect(Math.round(w / 2 - tw / 2), ty, tw, th);
      const sx = Math.min(1, (tw - 2) / Math.max(1, c.measureText(ls).width)), my = ty + th / 2; c.save(); c.translate(w / 2, my); c.scale(sx, 1); G.txt(c, ls, 0, 0, o.labelCol || '#7dff8a', fs, 'center', false, true); c.restore(); }
    if (o.dim) { c.fillStyle = 'rgba(10,6,12,0.58)'; c.fillRect(ax, ay, aw, ah); } // dimmed: the art and its panel darken; the frame has its own darker copy
    };
    if (!face(c, card, def, o, w, h, tier, ax, ay, aw, ah, spell, rar.idx >= 4, art, sweep, over)) { art(c); sweep(); over(c); }
    c.restore();
    // highlights go down before the frame and follow its silhouette: the frame covers their inner half, so none ever
    // crosses the border (a pulsing rarity halo, a coloured ring, the selected card's white outline)
    // (the light of its rarity round a card: one soft picture, painted once, that hardly breathes; o.haloA 0..1: how much of it. User, 28 Dec: "Ensure cards background lighting doesnt flicker weirdly in packs": it was blurred afresh every frame and swung
    // between next to nothing and its full strength in little more than half a second)
    if (o.halo && (o.haloA == null || o.haloA > 0.01)) { const q = haloOf(fr, o.halo, w, h); c.save(); c.globalAlpha *= (o.haloA == null ? 1 : Math.min(1, o.haloA)) * (0.6 + Math.sin(G.time * 1.7) * 0.05); c.imageSmoothingEnabled = true; c.drawImage(q.cv, -q.m, -q.m, q.w, q.h); c.restore(); }
    // a card that says EVOLVE(S) glows green all round: a soft wide band and a bright one inside it, breathing slowly
    if (o.evolve || (o.label && /^evolve/i.test(o.label))) { const a = 0.5 + 0.5 * Math.sin(G.time * 3.6), k = o.sel ? 4 : 0; c.save(); c.lineJoin = 'round'; c.strokeStyle = G.sg('#35e65c'); const A = c.globalAlpha; c.globalAlpha = A * (0.22 + 0.2 * a); c.lineWidth = 12 + k; c.stroke(fr.sil); c.globalAlpha = A * (0.82 + 0.18 * a); c.strokeStyle = G.sg('#5dff7c'); c.lineWidth = 6.5 + k; c.stroke(fr.sil); c.restore(); }
    else if (o.ring) { c.save(); c.globalAlpha *= o.ringA == null ? 1 : Math.max(0, Math.min(1, o.ringA)); c.strokeStyle = o.ring; c.lineWidth = o.sel ? 10 : 6.5; c.lineJoin = 'round'; c.stroke(fr.sil); c.restore(); }
    if (o.sel) { c.save(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke(fr.sil); c.restore(); }
    // the cached frame on top; the art shows through its openings
    blitFrame(c, o.dim ? dimOf(fr) : fr, 0, 0);
    if (!o.dim) {
      fr.gems.forEach((g, i) => { // twinkle on the gems
        const ph = (t * 0.85 + i * 0.41 + rar.idx * 0.13) % 1.8; if (ph > 0.45) return;
        const a = Math.sin((ph / 0.45) * Math.PI), L = g.r * (1.3 + rar.idx * 0.12) * a;
        c.fillStyle = `rgba(255,255,255,${0.9 * a})`; const x2 = g.x - g.r * 0.35, y2 = g.y - g.r * 0.4;
        c.beginPath(); c.moveTo(x2, y2 - L); c.lineTo(x2 + L * 0.18, y2 - L * 0.18); c.lineTo(x2 + L, y2); c.lineTo(x2 + L * 0.18, y2 + L * 0.18); c.lineTo(x2, y2 + L); c.lineTo(x2 - L * 0.18, y2 + L * 0.18); c.lineTo(x2 - L, y2); c.lineTo(x2 - L * 0.18, y2 - L * 0.18); c.fill(); });
      // a sheen of light sweeping along the gold / platinum, kept to the metal
      if (rar.idx >= 4) { const sp2 = rar.idx >= 5, sx = ((t * (sp2 ? 40 : 28)) % (w + h * (sp2 ? 1 : 2))) - h, bw2 = sp2 ? 8 : 6; c.save(); c.clip(fr.mat, 'evenodd'); c.fillStyle = sp2 ? 'rgba(210,180,255,0.4)' : 'rgba(255,250,210,0.35)'; c.beginPath(); c.moveTo(sx, h + 4); c.lineTo(sx + bw2, h + 4); c.lineTo(sx + bw2 + h + 8, -4); c.lineTo(sx + h + 8, -4); c.fill(); c.restore(); }
    }
    c.restore();
  };

  // ---------- card back: ornate, with the game's name ----------
  function crest(c, cx, cy, r, gold, part = 0, q = 0) { // crossed swords over a campfire inside a ring (part 1: the ring alone, no line of it thinner than q; 2: what is in it)
    if (part === 2) { c.save(); G.Emblem.draw(c, cx, cy - r * 0.04, r * 1.4, 0.4, { glow: false }); c.restore(); return; }
    c.save();
    c.strokeStyle = '#140c10'; c.lineWidth = Math.max(1.5, r * 0.18); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
    c.strokeStyle = gold; c.lineWidth = Math.max(1, r * 0.11); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
    c.lineWidth = Math.max(0.5, r * 0.04, q * 1.05); c.beginPath(); c.arc(cx, cy, r * 0.8, 0, 7); c.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.fillStyle = gold; c.beginPath(); c.arc(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9, Math.max(0.5, r * 0.04, q * 0.75), 0, 7); c.fill(); }
    const fl = (s, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(cx, cy - r * 0.55 * s); c.quadraticCurveTo(cx + r * 0.32 * s, cy - r * 0.05 * s, cx + r * 0.2 * s, cy + r * 0.3 * s); c.lineTo(cx - r * 0.2 * s, cy + r * 0.3 * s); c.quadraticCurveTo(cx - r * 0.32 * s, cy - r * 0.05 * s, cx, cy - r * 0.55 * s); c.fill(); };
    if (!G.Emblem) for (const d of [-1, 1]) { c.save(); c.translate(cx, cy); c.rotate(d * Math.PI / 4); c.fillStyle = '#140c10'; c.fillRect(-r * 0.07 - 0.5, -r * 0.72 - 0.5, r * 0.14 + 1, r * 1.2 + 1);
      c.fillStyle = '#dfe6ee'; c.fillRect(-r * 0.07, -r * 0.72, r * 0.14, r * 1.0); c.fillStyle = gold; c.fillRect(-r * 0.24, r * 0.26, r * 0.48, r * 0.09); c.fillStyle = '#6a3a1a'; c.fillRect(-r * 0.05, r * 0.33, r * 0.1, r * 0.17); c.restore(); }
    if (G.Emblem) { c.restore(); c.save(); c.beginPath(); c.arc(cx, cy, r * 0.78, 0, 7); c.clip(); const gl = c.createRadialGradient(cx, cy, 1, cx, cy, r * 0.8); gl.addColorStop(0, 'rgba(255,150,60,0.45)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gl; c.fillRect(cx - r, cy - r, r * 2, r * 2); c.restore(); c.save(); if (!part) G.Emblem.draw(c, cx, cy - r * 0.04, r * 1.4, 0.4, { glow: false }); }
    else { fl(1, '#ff6a1a'); fl(0.62, '#ffc040'); fl(0.3, '#fff2a0');
    c.fillStyle = '#5a3418'; c.fillRect(cx - r * 0.34, cy + r * 0.3, r * 0.68, Math.max(1, r * 0.1)); }
    c.restore();
  }
  // everything on the back but its frame, the picture in the ring and the words, painted on c: a glowing ground with a fine lattice and
  // rays, a gold rule with a diamond at each corner, the ring, the ribbon
  function backFace(c, w, h, col, b, rn, G0, part) {
    const { gold, r, ry, rh, rw } = G0;
    if (part !== 2) {
      const bg = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, Math.max(w, h) * 0.7);
      bg.addColorStop(0, sh(col, -0.1)); bg.addColorStop(0.6, sh(col, -0.55)); bg.addColorStop(1, sh(col, -0.82));
      c.fillStyle = bg; c.fillRect(b - 1, b - 1, w - b * 2 + 2, h - b * 2 + 2); // (only behind the window: the frame's swooping edge stays clean)
      c.save(); c.beginPath(); c.rect(b, b, w - b * 2, h - b * 2); c.clip();
      c.strokeStyle = 'rgba(255,255,255,0.06)'; c.lineWidth = 0.6;
      if (!G0.cell) for (let i = -h; i < w + h; i += 6) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); c.beginPath(); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke(); }
      c.fillStyle = `rgba(255,220,150,${G0.cell ? 0.13 : 0.07})`;
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; c.beginPath(); c.moveTo(w / 2, h * G0.at); c.lineTo(w / 2 + Math.cos(a) * w, h * G0.at + Math.sin(a) * w); c.lineTo(w / 2 + Math.cos(a + 0.12) * w, h * G0.at + Math.sin(a + 0.12) * w); c.fill(); }
      c.restore();
    }
    if (part === 1) return;
    const q = G0.cell, dr = q ? (Math.max(2, Math.round(w * 0.026 / q)) + 0.4) * q : Math.max(1.4, b * 0.45), ins0 = b + rn * 0.8 + dr + 0.4, k = Math.round(ins0 / q), ins = q ? (k + 0.5) * q : ins0, x1 = q ? (Math.round(w / q) - k - 0.5) * q : w - ins, y1 = q ? (Math.round(h / q) - k - 0.5) * q : h - ins; // an inner gold rule with a diamond at each corner, clear of the frame's notches
    // (neither on the mini cards of a chest. User, 1 Jan: "You can remove the small dots on the back of the mini cards that come out of chests"; 2 Jan: "Also remove the rectangle on the back of the mini cards in a chest that is clipping through the center art piece")
    if (!G0.bare) { c.strokeStyle = gold; c.lineWidth = q || Math.max(0.5, b * 0.14); c.strokeRect(ins, ins, x1 - ins, y1 - ins); }
    if (!G0.bare) for (const [cx, cy] of [[ins, ins], [x1, ins], [ins, y1], [x1, y1]]) {
      c.fillStyle = '#140c10'; c.beginPath(); c.moveTo(cx, cy - dr - 1); c.lineTo(cx + dr + 1, cy); c.lineTo(cx, cy + dr + 1); c.lineTo(cx - dr - 1, cy); c.fill();
      c.fillStyle = gold; c.beginPath(); c.moveTo(cx, cy - dr); c.lineTo(cx + dr, cy); c.lineTo(cx, cy + dr); c.lineTo(cx - dr, cy); c.fill();
      c.fillStyle = sh(col, 0.2); c.beginPath(); c.moveTo(cx, cy - dr * 0.45); c.lineTo(cx + dr * 0.45, cy); c.lineTo(cx, cy + dr * 0.45); c.lineTo(cx - dr * 0.45, cy); c.fill();
    }
    crest(c, w / 2, h * G0.at, r, gold, q ? 1 : 0, q); if (G0.bare) return;
    c.fillStyle = '#140c10'; c.beginPath(); c.moveTo(w / 2 - rw / 2 - 2, ry - rh / 2 - 1); c.lineTo(w / 2 + rw / 2 + 2, ry - rh / 2 - 1); c.lineTo(w / 2 + rw / 2 - 2, ry); c.lineTo(w / 2 + rw / 2 + 2, ry + rh / 2 + 1); c.lineTo(w / 2 - rw / 2 - 2, ry + rh / 2 + 1); c.lineTo(w / 2 - rw / 2 + 2, ry); c.fill();
    c.fillStyle = '#8a1c1c'; c.beginPath(); c.moveTo(w / 2 - rw / 2, ry - rh / 2); c.lineTo(w / 2 + rw / 2, ry - rh / 2); c.lineTo(w / 2 + rw / 2 - 3, ry); c.lineTo(w / 2 + rw / 2, ry + rh / 2); c.lineTo(w / 2 - rw / 2, ry + rh / 2); c.lineTo(w / 2 - rw / 2 + 3, ry); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(w / 2 - rw / 2 + 3, ry - rh / 2, rw - 6, Math.max(1, rh * 0.18));
  }
  const hexOf = (v) => { if (v[0] === '#') return v; const m = v.match(/[\d.]+/g).map(Number); return '#' + m.slice(0, 3).map((q) => Math.round(q).toString(16).padStart(2, '0')).join(''); };
  const backs = new Map(); // (the pixel ones, painted once: per size, colour and screen scale)
  G.drawCardBack = (c, x, y, w, h, col = '#b04dff', label = '') => {
    w = Math.round(w); h = Math.round(h);
    c.save(); c.translate(Math.round(x), Math.round(y));
    const gold = '#e2b450', b = frameThick(w), fr = buildFrame('legendary', w, h, 'back', { gem: false, plain: true }), pix = G.CARD_FRAME === 'pixel';
    // (on a very small one, the tiny cards in a chest, the name has no room on the ribbon: then there is none, and the seal stands larger in the middle. User, 31 Dec: "Ensure the mini cards in the chests don't have that weird hourglass at the bottom of the card", which was the bare ribbon)
    const rh = Math.max(8, h * 0.11), rw = Math.min(w * 0.86, w - b * 2 - 6), bare = G.logoFit(c, rw - 8, rh * 0.92).w > rw + 1, at = bare ? 0.5 : 0.4, r = bare ? Math.min(w * 0.33, h * 0.24) : Math.min(w * 0.3, h * 0.2), ry = h * 0.4 + r + Math.max(5, h * 0.08), G0 = { gold, r, ry, rh, rw, at, bare, cell: pix ? fr.cell : 0 }; // (the ribbon stays inside the frame's opening, its dark edge included)
    if (pix) { // the same back in pixels as large as its frame's: painted small, brought down to flat colours
      const key = `${w}|${h}|${col}|${fr.K}`; let f = backs.get(key); if (!f) { const q = fr.cell, W = Math.ceil(w / q), H = Math.ceil(h / q), mk = (part) => { const d = document.createElement('canvas'); d.width = W; d.height = H; const g = d.getContext('2d'); g.setTransform(1 / q, 0, 0, 1 / q, 0, 0); backFace(g, w, h, col, b, fr.S.rn, G0, part); return d; };
        const ground = G.pixSnap(mk(1), [-0.82, -0.7, -0.58, -0.46, -0.34, -0.22, -0.1].map((k) => G.Art.shade(col, k)), 3), top = G.pixSnap(mk(2), ['#140c10', '#5a1212', '#8a1c1c', '#b03a34', '#8a5a16', gold, '#fff0b0', hexOf(sh(col, 0.2)), '#a0441a', '#5a2410'], 0); f = document.createElement('canvas'); f.width = W; f.height = H; const g = f.getContext('2d'); g.drawImage(ground, 0, 0); g.fillStyle = 'rgba(255,255,255,0.055)'; { const n = Math.max(6, Math.round(6 / q)); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if ((i + j) % n === 0 || (i - j + 999 * n) % n === 0) g.fillRect(i, j, 1, 1); } /* a fine lattice, cell by cell */ g.drawImage(top, 0, 0); if (backs.size > 24) backs.clear(); backs.set(key, f); }
      const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.save(); c.beginPath(); c.rect(b - fr.cell * 0.6, b - fr.cell * 0.6, w - b * 2 + fr.cell * 1.2, h - b * 2 + fr.cell * 1.2); c.clip(); c.drawImage(f, 0, 0, f.width * fr.cell, f.height * fr.cell); c.restore(); blitFrame(c, fr, 0, 0); crest(c, w / 2, h * at, r, gold, 2); c.imageSmoothingEnabled = sm;
    } else { backFace(c, w, h, col, b, fr.S.rn, G0, 1); blitFrame(c, fr, 0, 0); backFace(c, w, h, col, b, fr.S.rn, G0, 2); } // the carved gold frame (the same work as a legendary card's, without its gems and crown)
    if (!bare) G.drawLogo(c, w / 2, ry + 0.5, { w: rw - 8, h: rh * 0.92, cols: ['#f6ead0', '#f2c450'], t: 0.4 });
    if (label) { const ls = fit(c, label, Math.max(7, Math.min(11, w * 0.11)), w - b * 3, 5); G.txt(c, label, w / 2, Math.min(h - b * 2 - ls / 2, ry + rh / 2 + ls * 0.9 + 1), '#f0e0c0', ls, 'center', true); }
    c.restore();
  };

  // ---------- booster pack: foil pouch with crimped seals ----------
  // G.drawPack(c, kind 'unit'|'spell', x, y, w, h, t, { tear: 0..1, hover })
  // the front lip of an open pack drawn w by h (its own corner at 0, 0), left to right: what is still inside shows only above it
  G.packLip = (w, h) => { const hs = Math.max(5, Math.round(h * 0.09)), dip = w * 0.046, pts = []; for (let k = 0; k <= 24; k++) { const u = k / 24, s = Math.sin(Math.PI * u); pts.push([1 + (w - 2) * u, hs + 1 + dip * Math.pow(Math.max(0, s), 0.62) + (Math.sin(u * 9.4 + 4.1) * 0.5 + Math.sin(u * 21 + 4.1 * 2.3) * 0.3) * s]); } return pts; };
  G.packSlice = (k, n) => { const st = Math.min(0.14, 0.5 / Math.max(1, n - 1)); return 0.77 - (n - 1 - k) * st; }; // how far down the open mouth (0 its back edge, 1 its front lip) the top of card k of n shows, the hindmost first
  const POP_T = 1.05; G.PACK_POP_T = POP_T; // how long the cut strip flies (s): the pack scene runs o.pop over it
  // a closed pack's outline from its own corner (its shadow on a table, and the white edge of a chosen one: o.sel, like a chosen card's)
  G.packPath = (w, h) => { const hs = Math.max(5, Math.round(h * 0.09)), bow = Math.max(1, w * 0.035), p = new Path2D(); p.moveTo(0, 0); p.lineTo(w, 0); p.lineTo(w, hs); p.quadraticCurveTo(w + bow, h / 2, w, h - hs); p.lineTo(w, h); p.lineTo(0, h); p.lineTo(0, h - hs); p.quadraticCurveTo(-bow, h / 2, 0, hs); p.closePath(); return p; };
  // the name on a pack (js/title.js G.drawLogo) keeps its size on the screen when the pack is lifted or chosen (drawn up to a tenth larger then): chosen once,
  // for the pack at rest, as large as it goes in whole screen pixels, its outline clear of the foil's edges
  const PACK_TXT = 0.25; // (how much of a pack's height its two lines may have)
  const packName = (c, w, h, up, grow) => G.logoFit(c, w * 0.94, h * 0.2, up, grow);
  // the picture on a magic pack, d wide round (cx, cy): two rings with runes turning slowly between them, a five-pointed star, and a fireball
  // bursting up out of it (on the elite ones Skybreaker, the bolt that splits the sky). Pixel art of whole screen pixels at every size: it is painted for the size it is shown at (some 45 to 80 pixels
  // across), a picture at a time and only when first shown; the circle (24 pictures to a rune's step) and the fire (12 to a loop) by themselves
  const seals = new Map(), FIRE = ['#5a1010', '#a82414', '#e2501a', '#ff8a24', '#ffc23c', '#ffee9a', '#ffffff'], SEALRUNE = [[[0, -1], [0, 0], [0, 1], [1, 0]], [[-1, -1], [0, 0], [1, 1], [-1, 1]], [[-1, 0], [0, -1], [1, 0], [0, 1]], [[-1, -1], [0, -1], [1, -1], [0, 0], [0, 1]]];
  G.Mem.addGone(() => { seals.clear(); backs.clear(); });
  const sealOf = (key, f) => { let v = seals.get(key); if (!v) { if (seals.size > 160) seals.clear(); seals.set(key, (v = f())); } return v; };
  const sealRing = (N, f, el) => { const p = new G.Pix.Pix(N, N), C = N / 2, r = N / 2 - 1, TAU = Math.PI * 2, col = el ? '#f0dcff' : '#d8f0ff', dim = el ? '#a878f4' : '#6aa8f4', put = (a, q, c) => p.set(C + Math.cos(a) * q - 0.5, C + Math.sin(a) * q - 0.5, c), n = N * 7;
    for (let i = 0; i < n; i++) { const a = i / n * TAU; put(a, r, col); put(a, r - 1, i % 2 ? col : dim); put(a, r * 0.77, dim); }
    for (let i = 0; i < 12; i++) { const a = (i + f / 24 * 4) / 12 * TAU, x = C + Math.cos(a) * r * 0.885, y = C + Math.sin(a) * r * 0.885; for (const [dx, dy] of SEALRUNE[i % 4]) p.set(x + dx - 0.5, y + dy - 0.5, col); }
    const P = [0, 1, 2, 3, 4].map((i) => { const a = -Math.PI / 2 + i / 5 * TAU; return [C + Math.cos(a) * r * 0.76 - 0.5, C + Math.sin(a) * r * 0.76 - 0.5]; }); for (let i = 0; i < 5; i++) p.line(...P[i], ...P[(i + 2) % 5], dim);
    return p.canvas(); };
  const sealFire = (N, f) => { const p = new G.Pix.Pix(N, N), k = 60 / N, w0 = f / 12 * Math.PI * 2, ca = Math.cos(-0.72), sa = Math.sin(-0.72), L = FIRE.map(G.Pix.C), top = (v) => L[Math.round(v < 1 ? 1 : v > 6 ? 6 : v)];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x * k - 25, Y = y * k - 35, u = X * ca + Y * sa, v = -X * sa + Y * ca, r = 12.5, q = Math.hypot(X, Y) / r; let val = -1; // (measured on a 60-wide sheet)
      if (q <= 1) val = 1.6 + (1 - q) * 5.2 + 0.7 * Math.sin(Math.atan2(Y, X) * 3 + q * 5 - w0); // the ball, its fire swirling
      if (u > 0) { const n = 34 + 3 * Math.sin(v * 0.9 + w0), t = u / n, w = r * (1 - t) * (0.98 - 0.14 * Math.sin(u * 0.55 - w0 * 2)) + 1.5 * Math.sin(u * 0.8 + v - w0) * t; if (t < 1 && Math.abs(v) < w) val = Math.max(val, 1 + (1 - t) * 3.2 * (1 - Math.abs(v) / (w + 0.5)) + 0.6); } // its tail, streaming away
      if (val >= 0) p.set(x, y, top(val)); }
    p.outline('#3a0a10'); for (let i = 0; i < 7; i++) { const q = (f / 12 + i / 7) % 1; p.set((32 + i * 3 + q * 8) / k, (28 - i * 2.4 - q * 10 + (i % 3) * 5) / k, q < 0.5 ? '#ffee9a' : '#ff8a24'); } return p.canvas(); };
  // the elite ones' picture, on the same 60-wide sheet: Skybreaker. Clouds wheel about a bright hole in the sky, and the great bolt falls through it, forked, never twice quite alike
  const CLOUDS = ['#150a34', '#271858', '#3f2a80', '#6044ac', '#8a6cd4', '#c4a8f6', '#fbeeff'], BOLT = [[30, 12], [23.5, 25], [32.5, 27.5], [26, 39], [34, 41.5], [28.5, 55]], FORKS = [[[23.5, 25], [15, 30.5], [18, 34.5], [10.5, 42]], [[32.5, 27.5], [42.5, 33], [39.5, 37.5], [48.5, 45]], [[34, 41.5], [41, 47], [39.5, 50], [44, 54]]];
  const sealBolt = (N, f) => { const p = new G.Pix.Pix(N, N), k = 60 / N, C = CLOUDS.map(G.Pix.C), hs = G.Pix.hash, a0 = f / 12 * Math.PI * 2, v = Math.floor(f / 3), pulse = 0.5 + 0.5 * Math.cos(f / 3 * Math.PI * 2), J = (P, s) => P.map(([x, y], i) => (i ? [x + (hs(i, v, s) - 0.5) * 2.4, y + (hs(i, v, s + 1) - 0.5) * 1.4] : [x, y])), near = (P, x, y) => { let e = 1e9; const n = P.length - 1; for (let i = 0; i < n; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1], dx = bx - ax, dy = by - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))), q = Math.hypot(x - ax - dx * u, y - ay - dy * u) - (1 - (i + u) / n * 0.62) * P.w; if (q < e) e = q; } return e; };
    const M = J(BOLT, 5); M.w = 3.1 + pulse * 0.5; const L = [M, ...FORKS.filter((_, i) => (i + v) % 4 !== 0).map((q, i) => { const r = J(q, 9 + i); r.w = 1.7; return r; })], puffs = []; for (let i = 0; i < 11; i++) { const a = (i + f / 12) / 11 * Math.PI * 2; puffs.push([30 + Math.cos(a) * 19, 12.5 + Math.sin(a) * 6.6, 5.6 + 1.2 * Math.sin(a * 2 + 0.6), Math.sin(a)]); } puffs.sort((q, r) => q[3] - r[3]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = (x + 0.5) * k, Y = (y + 0.5) * k; let c = 0; for (const [px, py, r] of puffs) { const dx = (X - px) / r, dy = (Y - py) / (r * 0.82), q = dx * dx + dy * dy; if (q > 1) continue; const hx = X - 30, hy = (Y - 13) * 2, hr = Math.hypot(hx, hy), s = 0.3 - dy * 0.3 - dx * 0.14 + 0.85 * Math.pow(Math.max(0, 1 - hr / 22), 1.3) + 0.12 * Math.sin(Math.atan2(hy, hx) * 3 + hr * 0.45 - a0) + pulse * 0.06; c = G.Pix.dith(C, s, x, y, 3); }
      const h = Math.hypot((X - 30) / 9.5, (Y - 13) / 3.9); if (h < 1) c = G.Pix.C(h < 0.62 + pulse * 0.12 ? '#ffffff' : h < 0.86 ? '#fff2b0' : '#ffd05a'); // (the hole the light comes through)
      const e = Math.min(...L.map((q) => near(q, X, Y))); if (e < -1.35) c = G.Pix.C('#ffffff'); else if (e < -0.45) c = G.Pix.C('#fff0a4'); else if (e < 0.35) c = G.Pix.C('#ffc83c'); else if (e < 1.5 && Y > 14) c = G.Pix.C(e < 0.95 ? '#b476ff' : '#7a3ce0');
      const g = Math.hypot((X - M[5][0]) / 1.9, Y - M[5][1]); if (g < 2.2 + pulse) c = G.Pix.C(g < 1.5 ? '#ffffff' : '#ffe27a'); if (c) p.set(x, y, c); }
    p.outline('#160830'); for (let i = 0; i < 8; i++) { const q = (f / 12 + i / 8) % 1, a = i * 2.4; p.set((M[5][0] + Math.cos(a) * (5 + q * 11)) / k, (M[5][1] - 2 - Math.abs(Math.sin(a)) * q * 14 + q * q * 6) / k, q < 0.5 ? '#fff2b0' : '#c090ff'); } return p.canvas(); };
  // the relic pack's: the ring of runes every relic has round it on its card, turning, and the Dragon Eye afloat in it, just as there; as large round as the magic pack's outer circle (user, 31 Dec: "Relic edition packs should have the same outline as relics ...
  // around the dragon eye, and it should move just like relic's do. Ensure size of the circle is similar to magic pack's outer ring"; it was a still gilt ring with ticks, like a clock's)
  G.relicSeal = (c, cx, cy, d, t) => { const S = (G.S || 1) * (G.TXTQ || 1), dev = d * S, px = Math.max(1, Math.floor(dev / 60 + 0.3)), q = px / S, R0 = Math.max(12, Math.min(36, Math.round(dev * 0.905 / px / 2 - 2))), ic = G.icons && G.icons.sr_dragoneye, sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; G.runeRing(c, cx, cy, q, 'relic', t || 0, R0);
    if (ic) { const s = Math.max(1, Math.floor(px * (R0 - 4) * 1.92 / 16 + 0.02)) / S, io = G.iconOff('sr_dragoneye'); c.drawImage(ic, cx - (8 + io[0]) * s, cy - (8 + io[1]) * s + Math.sin((t || 0) * 2) * q * 0.7, 16 * s, 16 * s); } c.imageSmoothingEnabled = sm; };
  G.magicSeal = (c, cx, cy, d, t, el) => { const S = G.S || 1, dev = d * S, px = Math.max(1, Math.floor(dev / 60 + 0.3)), N = Math.max(24, Math.round(dev / px)), q = N * px / S, f = ((Math.floor(t * 10) % 12) + 12) % 12, g = ((Math.floor(t * 5) % 24) + 24) % 24, sm = c.imageSmoothingEnabled;
    c.imageSmoothingEnabled = false; c.drawImage(sealOf(`r${N}|${g}|${el ? 1 : 0}`, () => sealRing(N, g, el)), cx - q / 2, cy - q / 2, q, q); { const n = el ? Math.round(N * 0.76) : N, w = n * px / S; c.drawImage(sealOf(`${el ? 'b' : 'f'}${n}|${f}`, () => (el ? sealBolt : sealFire)(n, f)), cx - w / 2, cy - w / 2, w, w); } // (the bolt fills its sheet from top to bottom, the fireball two thirds of it: so both are as large in their circle)
    c.imageSmoothingEnabled = sm; };
  // LIGHT GRAPHICS SHOW THE PACKS AS FULL ONES DO (user, 27 Dec: "Ensure that the pack art and font looks the same as it does in 'full' graphics when you go into 'light'. the 'full' looks perfect"). The game's own canvas has fewer pixels there, so a pack
  // is drawn a second time, in all the screen's pixels, on a small canvas that lies UNDER the game's, and the game's has a hole where the pack is: whatever is drawn over the pack later stays over it. Only as large as the packs that are there; gone with them
  const FINE = { q: [], cv: null, box: null, on: false };
  G.fineGone = () => { if (FINE.cv && FINE.on) FINE.cv.width = FINE.cv.height = 1; }; // (made anew with the game's own: js/core.js G.renew)
  // the hole: the pack's own outline, its crimps' teeth and, once it is cut open, the back edge of its mouth
  const packHole = (w, h, tear, popped) => { const hs = Math.max(5, Math.round(h * 0.09)), bow = Math.max(1, w * 0.035), n = Math.max(6, Math.round(w / 5)), p = new Path2D(), op = Math.min(1, tear * 1.25), cut = (x) => hs + 1.8 - 1.6 * (x / w), lip = (x) => cut(x) + (hs + 1 - cut(x)) * op; let yR = hs;
    if (popped) { const rise = w * 0.066 * op, yB = (u) => { const s = Math.sin(Math.PI * u); return lip(u * w) - rise * Math.pow(Math.max(0, s), 0.62) + (Math.sin(u * 9.4 + 1.7) * 0.5 + Math.sin(u * 21 + 1.7 * 2.3) * 0.3) * op * s * 0.8; }; for (let k = 0; k <= 24; k++) p.lineTo(1 + (w - 2) * k / 24, yB(k / 24)); yR = lip(w); }
    else for (let i = 0; i <= n; i++) p.lineTo(i / n * w, i % 2 ? 1.6 : 0);
    if (!popped) p.lineTo(w, hs); p.quadraticCurveTo(w + bow, h / 2, w, h - hs); for (let i = n; i >= 0; i--) p.lineTo(i / n * w, h - (i % 2 ? 1.6 : 0)); p.lineTo(0, h - hs); p.quadraticCurveTo(-bow, h / 2, 0, popped ? yR : hs); p.closePath(); return p; };
  // G.fine(c, path, box, draw): the same for anything else drawn onto the game's canvas: draw(c) paints it, path (a Path2D) is what it fills to the last corner, box [x, y, w, h] all it touches. True: it is taken care of
  const fineOn = (c) => !!G.LOW && c === G.ctx && (G.TXTQ || 1) > 1.05 && !(G.fade && G.fade.next && G.fade.t <= 0);
  G.fine = (c, path, box, draw) => { if (!fineOn(c)) return false; FINE.q.push([c.getTransform(), box, draw]); c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.fill(path); c.restore(); return true; };
  G.drawPack = (c, kind, x, y, w, h, t = 0, o = {}) => {
    const a = c.globalAlpha, tear = Math.max(0, Math.min(1, o.tear || 0)); if (!fineOn(c) || o.stripOnly || a < 0.02) return drawPack(c, kind, x, y, w, h, t, o);
    const shut = !(tear > 0) && o.pop == null && !(o.slash > 0), hole = packHole(w, h, tear, tear > 0 || o.pop != null); drawPack(c, kind, x, y, w, h, t, shut ? Object.assign({}, o, { under: true }) : o); // (a closed one: here only its glow and its shadow, and its dark outline, which goes a little beyond the hole)
    c.save(); c.translate(Math.round(x), Math.round(y)); if (shut) { c.strokeStyle = '#100a0e'; c.lineWidth = 2; c.lineJoin = 'miter'; c.stroke(hole); } G.fine(c, hole, [-7, -7, w + 14, h + 14], (g) => { drawPack(g, kind, 0, 0, w, h, t, o); }); c.restore(); };
  // at the end of every picture (js/ui.js): the packs of this one, on the canvas beneath
  G.finePacks = () => { const L = FINE.q; if (!L.length) { if (FINE.on) { FINE.on = false; FINE.box = null; FINE.cv.style.display = 'none'; FINE.cv.width = FINE.cv.height = 1; } return; } FINE.q = [];
    const q = G.TXTQ, S = G.S, dpr = G.dpr * q, sw = Math.round(window.innerWidth * dpr), sh = Math.round(window.innerHeight * dpr), OX = Math.max(0, Math.round((sw - G.W * S * q) / 2)), OY = Math.max(0, Math.round((sh - G.H * S * q) / 2)), ox = G.OX || 0, oy = G.OY || 0; let b = FINE.box && FINE.q0 === q + '|' + S ? FINE.box : null;
    for (const [m, [x, y, w, h]] of L) for (const [u, v] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { const X = (m.a * u + m.c * v + m.e - ox) * q + OX, Y = (m.b * u + m.d * v + m.f - oy) * q + OY; b = b ? [Math.min(b[0], X), Math.min(b[1], Y), Math.max(b[2], X), Math.max(b[3], Y)] : [X, Y, X, Y]; }
    b = [Math.max(0, Math.floor(b[0])), Math.max(0, Math.floor(b[1])), Math.min(sw, Math.ceil(b[2])), Math.min(sh, Math.ceil(b[3]))];
    // A pack that comes in, opens and sinks away reaches a little further with every picture. The canvas used to be made anew each time, some thirty times for one pack, 30 MB of a weak phone's room for pictures in a second: enough for it to take the
    // game's own canvas away (a black screen after buying cards: a friend of the user's, 31 Dec). On the side where it has to grow it now gets a good piece more than is asked for
    { const B0 = FINE.on && FINE.q0 === q + '|' + S ? FINE.box : null, m = Math.round(sh * 0.3), g = 24; if (B0 && b.join() !== B0.join()) b = [b[0] < B0[0] ? Math.max(0, b[0] - m) : b[0], b[1] < B0[1] ? Math.max(0, b[1] - m) : b[1], b[2] > B0[2] ? Math.min(sw, b[2] + m) : b[2], b[3] > B0[3] ? Math.min(sh, b[3] + m) : b[3]]; else if (!B0) b = [Math.max(0, b[0] - g), Math.max(0, b[1] - g), Math.min(sw, b[2] + g), Math.min(sh, b[3] + g)]; }
    const W = b[2] - b[0], H = b[3] - b[1]; if (W < 2 || H < 2) return;
    if (!FINE.cv) { FINE.cv = document.createElement('canvas'); FINE.cv.id = 'fine'; FINE.cv.style.pointerEvents = 'none'; G.cv.parentNode.insertBefore(FINE.cv, G.cv); FINE.c = FINE.cv.getContext('2d'); }
    const cv = FINE.cv, c = FINE.c; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } if (!FINE.box || FINE.box.join() !== b.join() || !FINE.on) { const z = dpr, st = cv.style; st.left = b[0] / z + 'px'; st.top = b[1] / z + 'px'; st.width = W / z + 'px'; st.height = H / z + 'px'; st.filter = G.cv.style.filter; st.display = 'block'; }
    FINE.box = b; FINE.on = true; FINE.q0 = q + '|' + S; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H); const low = G.LOW; G.S = S * q; G.TXTQ = 1; G.LOW = 0;
    try { for (const [m, , draw] of L) { c.setTransform(m.a * q, m.b * q, m.c * q, m.d * q, (m.e - ox) * q + OX - b[0], (m.f - oy) * q + OY - b[1]); c.imageSmoothingEnabled = false; draw(c); } } finally { G.S = S; G.TXTQ = q; G.LOW = low; } };
  const drawPack = (c, kind, x, y, w, h, t = 0, o = {}) => {
    if (o.sel) { c.save(); c.translate(Math.round(x), Math.round(y)); c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke(G.packPath(w, h)); c.restore(); }
    const rel = kind === 'relic', spell = kind === 'spell', el = !!o.elite, LK = G.PackArt.look(kind, el), trim = LK.trim; // (elite: royal purple. The colours and the printed face: js/packart.js)
    const tear = Math.max(0, Math.min(1, o.tear || 0));
    c.save(); c.translate(Math.round(x), Math.round(y));
    const hs = Math.max(5, Math.round(h * 0.09)), by0 = hs, by1 = h - hs, bow = Math.max(1, w * 0.035);
    const cutAt = (xx) => by0 + 1.8 - 1.6 * (xx / w); // the cut line, rising a touch to the right (the blade's path)
    const lipK = Math.min(1, tear * 1.25), lipAt = (xx) => cutAt(xx) + (by0 + 1 - cutAt(xx)) * lipK; // the mouth's corners settle level as it opens: both sides alike
    if (!o.stripOnly) { // (stripOnly: just the flying cut strip, for the pack scene once the pack itself has gone)
    if (o.hover) { const hc = rel ? '255,226,110' : el ? '200,120,255' : spell ? '120,180,255' : '255,190,90'; c.save(); c.translate(w / 2, h / 2); c.scale(w / h, 1); const hg = c.createRadialGradient(0, 0, h * 0.3, 0, 0, h * 0.8); hg.addColorStop(0, `rgba(${hc},0.42)`); hg.addColorStop(0.6, `rgba(${hc},0.16)`); hg.addColorStop(1, `rgba(${hc},0)`); c.fillStyle = hg; c.fillRect(-h * 0.8, -h * 0.8, h * 1.6, h * 1.6); c.restore(); } // a soft glow round it
    if (!o.sel) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(w / 2 + 2, h + 2, w * 0.45, Math.max(2, h * 0.03), 0, 0, 7); c.fill(); } /* (a chosen one is lifted off the table: its white edge stays white) */ if (o.under) { c.restore(); return; }
    const tL = tear > 0 ? lipAt(0) : by0, tR = tear > 0 ? lipAt(w) : by0; // cut open: the sides end exactly at the lip's corners, nothing of the old edge above them
    const body = () => { c.beginPath(); c.moveTo(1, tL); c.lineTo(w - 1, tR); c.quadraticCurveTo(w + bow, h / 2, w - 1, by1); c.lineTo(1, by1); c.quadraticCurveTo(-bow, h / 2, 1, tL); c.closePath(); };
    body(); c.lineWidth = 2; c.strokeStyle = '#100a0e'; c.lineJoin = tear > 0 ? 'round' : 'miter'; c.stroke(); c.lineJoin = 'miter';
    c.fillStyle = LK.deep; c.fill();
    c.save(); body(); c.clip();
    // what is inside, in a box across the foot: two lines one under the other, in the letters the names on the cards have, so that they can be read as easily
    const words = rel ? ['RELIC', 'EDITION'] : [el ? 'ELITE' : 'STANDARD', spell ? 'MAGIC' : 'CREATURE'];
    const ea = G.pixScale(c), eq = o.at ? ea / o.at : G.pixCalm(ea, c), pr = G.pixStack(c, [[words[0], '#ffffff'], [words[1], LK.name[1]]], 'STANDARD', w * 0.86, h * PACK_TXT, ea / eq, !!o.at), /* (o.at: it is drawn that much larger than at rest just now, growing into its place: all that is printed on it is chosen once, for the size it will have, and grows with it) */ eh = pr.h + Math.max(4.6, h * 0.058), ey = by1 - 1.4 - eh / 2;
    const F = packName(c, w, h, ea / eq, !!o.at), nameY = by0 + F.h * 0.93 + h * 0.018, top0 = nameY + F.h * 0.62, bot0 = ey - eh / 2; // (the campfire in it stands a little over the word)
    const cx = w / 2, cy = (top0 + bot0) / 2, r = Math.min(w * 0.4, ((bot0 - top0) / 2 - 1.2) / 0.84); // (the picture stands midway between the name and the box, its rim going behind both: it shows through the box)
    { const fc = G.PackArt.face(kind, el, w, h, eq, { top: by0, bot: by1, y0: top0, y1: bot0 }), sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; if (fc) c.drawImage(fc.cv, w / 2 - fc.w / 2, 0, fc.w, h); else { c.fillStyle = LK.base; c.fillRect(w * 0.12, 0, w * 0.6, h); } c.imageSmoothingEnabled = sm; }
    if (spell) { // a magic circle, and a great fireball bursting out of it
      G.magicSeal(c, cx, cy, r * 2.26, t, el);
    } else if (rel) G.relicSeal(c, cx, cy, r * 2.26, t);
    { // foil sheen: a soft diagonal band of light sweeping across
      const sx = ((t * 0.5) % 1.6) * w * 1.6 - w * 0.6, mx = sx + w * 0.3, my = h / 2, L = Math.hypot(h, w * 0.42), nx = h / L, ny = w * 0.42 / L, bw = w * 0.16;
      const sg = c.createLinearGradient(mx - nx * bw, my - ny * bw, mx + nx * bw, my + ny * bw);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.2)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = sg; c.beginPath(); c.moveTo(sx - w * 0.2, h); c.lineTo(sx + w * 0.38, h); c.lineTo(sx + w * 0.8, 0); c.lineTo(sx + w * 0.22, 0); c.fill(); }
    for (let i = 0; i < 6; i++) { const a = (t * 1.7 + i * 1.3) % 1; if (a < 0.5) { c.fillStyle = `rgba(255,255,255,${0.9 - a * 1.8})`; const px = (((i * 37) % 100) / 100) * w, py = by0 + (((i * 61) % 100) / 100) * (by1 - by0); c.fillRect(px - 1.5, py, 3, 0.7); c.fillRect(px, py - 1.5, 0.7, 3); } }
    c.restore();
    G.drawLogo(c, w / 2, nameY, { fit: F, cols: LK.name, t });
    c.fillStyle = 'rgba(10,6,12,0.42)'; c.fillRect(3, ey - eh / 2, w - 6, eh); // (see-through: the letters have a dark edge of their own)
    pr.put(w / 2, ey);
    c.fillStyle = trim; c.fillRect(3, ey - eh / 2, w - 6, 0.8); c.fillRect(3, ey + eh / 2 - 0.8, w - 6, 0.8);
    }
    const seal = (y0, top) => { // crimped strip with a serrated outer edge
      const sg = c.createLinearGradient(0, y0, 0, y0 + hs); sg.addColorStop(0, sh(trim, top ? 0.2 : -0.25)); sg.addColorStop(1, sh(trim, top ? -0.3 : 0.15));
      const teeth = Math.max(6, Math.round(w / 5)), edge = top ? y0 : y0 + hs, inner = top ? y0 + hs : y0, d = top ? 1.6 : -1.6;
      c.beginPath(); c.moveTo(0, inner); for (let i = 0; i <= teeth; i++) c.lineTo((i / teeth) * w, edge + (i % 2 ? d : 0)); c.lineTo(w, inner); c.closePath();
      c.lineWidth = 1.5; c.strokeStyle = '#100a0e'; c.stroke(); c.fillStyle = sg; c.fill();
      c.fillStyle = 'rgba(0,0,0,0.28)'; for (let xx = 2; xx < w - 1; xx += 2.5) c.fillRect(xx, y0 + 1.5, 0.6, hs - 3);
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, top ? y0 + hs - 1 : y0, w, 0.7);
    };
    if (!o.stripOnly) seal(by1, false);
    // Opening is a SLICE: a blade streaks across just under the top crimp (o.slash 0..1), leaving a clean, slightly
    // rising cut; then the cut-off strip pops off (o.pop 0..1, linear time; o.tear when not given) and flies as a real body:
    // a light upward kick and a push to the right from the blade, gravity, air drag and a tumble that slows, so it arcs up a
    // little, turns over and drops away past the pack's right side, fading as it falls.
    const slash = Math.max(0, Math.min(1, o.slash == null ? (tear > 0 ? 1 : 0) : o.slash)), lc = el ? '235,200,255' : spell ? '190,230,255' : '255,236,180', li = o.light || lc, lk = o.light ? 1.45 : 1; // (o.light 'r,g,b': the light that wells up out of it, when something special lies inside)
    if (tear > 0 && !o.stripOnly) { // the cut pouch: its two foil walls part. The back wall stands behind, showing its plain
      // silver lining, the tops of the cards sit in the dark between, and the printed front wall sags open in a soft lip
      const op = lipK, rise = w * 0.066 * op, dip = w * 0.046 * op, N = 24, X = (k) => 1 + (w - 2) * (k / N);
      const wav = (u, sd) => (Math.sin(u * 9.4 + sd) * 0.5 + Math.sin(u * 21 + sd * 2.3) * 0.3) * op * Math.sin(Math.PI * u); // foil never hangs perfectly even
      const arc = (u) => Math.pow(Math.sin(Math.PI * u), 0.62);
      const yB = (u) => lipAt(u * w) - rise * arc(u) + wav(u, 1.7) * 0.8, yF = (u) => lipAt(u * w) + dip * arc(u) + wav(u, 4.1);
      const run = (f, d = 0, rev) => { for (let k = 0; k <= N; k++) { const q = rev ? N - k : k; c.lineTo(X(q), f(q / N) + d); } };
      const edge = (f, d, col, lw) => { c.beginPath(); run(f, d); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); };
      c.save(); c.lineJoin = 'round';
      c.beginPath(); run(yB); run(yF, 0, true); c.closePath(); c.strokeStyle = '#100a0e'; c.lineWidth = 2; c.stroke();
      const top = cutAt(w / 2) - rise, bot = cutAt(w / 2) + dip, lin = c.createLinearGradient(0, top, 0, bot + 1); // the lining: bright at the cut, dark down inside
      lin.addColorStop(0, '#dfe3ea'); lin.addColorStop(0.3, '#9aa0ae'); lin.addColorStop(0.65, '#4a4c5a'); lin.addColorStop(1, '#17141e'); c.fillStyle = lin; c.fill();
      c.save(); c.clip();
      for (let k = 0; k < 9; k++) { const u = 0.07 + k * 0.108; c.fillStyle = k % 2 ? 'rgba(255,255,255,0.22)' : 'rgba(20,18,30,0.2)'; c.beginPath(); c.moveTo(u * w - 1.6, top - 2); c.lineTo(u * w + 1.6, top - 2); c.lineTo(w / 2 + (u * w - w / 2) * 0.9, bot + 2); c.fill(); } // creases in the lining
      const deck = rel ? '#a87414' : el ? '#5a2aa8' : spell ? '#2c47b4' : '#8a2420', dw = o.deckW ? (1 - o.deckW) / 2 : 0.115; // the stack of cards, back to front, each a gold-edged card back, all of them well inside the pouch
      // (o.n: how many the pack holds; o.left: how many are still in there. Every one has a place of its own, the front one leaves first and the others stay put; an emptied pack shows its bare lining)
      const nAll = o.n || o.left || 4, inPack = o.left == null ? nAll : o.left; if (inPack < 1) { const dk = c.createLinearGradient(0, top, 0, bot + 1); dk.addColorStop(0, 'rgba(12,8,18,0.1)'); dk.addColorStop(0.55, 'rgba(12,8,18,0.7)'); dk.addColorStop(1, 'rgba(12,8,18,0.92)'); c.fillStyle = dk; c.fillRect(0, top - 2, w, bot - top + 5); }
      const pitch = nAll > 1 ? (bot - top) * (G.packSlice(1, nAll) - G.packSlice(0, nAll)) : 9; // (many cards: thinner edges, so that each can still be told from the next)
      for (let k = 0; k < inPack; k++) { const ix = w * (dw + (nAll - 1 - k) * Math.min(0.012, 0.04 / nAll)), cy0 = top + (bot - top) * G.packSlice(k, nAll); ln = Math.min(1, pitch * 0.56), dk = Math.min(0.6, pitch * 0.4); c.fillStyle = '#100a0e'; c.fillRect(ix - 0.6, cy0 - dk, w - ix * 2 + 1.2, h * 0.2); c.fillStyle = k % 2 ? '#c89a3c' : '#e8c468'; c.fillRect(ix, cy0, w - ix * 2, ln); c.fillStyle = sh(deck, -0.45 + (nAll - inPack + k + 1) / nAll * 0.36); c.fillRect(ix, cy0 + ln, w - ix * 2, h * 0.2); }
      const shd = c.createLinearGradient(0, bot - 4, 0, bot + 1); shd.addColorStop(0, 'rgba(8,5,12,0)'); shd.addColorStop(1, 'rgba(8,5,12,0.6)'); c.fillStyle = shd; c.fillRect(0, bot - 4, w, 6);
      const gl = c.createRadialGradient(w / 2, bot, 1, w / 2, bot, w * 0.5); gl.addColorStop(0, `rgba(${li},${0.38 * op * lk})`); gl.addColorStop(1, `rgba(${li},0)`); c.fillStyle = gl; c.fillRect(0, top - 3, w, bot - top + 6);
      c.restore();
      edge(yB, 0.35, '#ffffff', 0.7); // the back wall's cut edge catches the light
      // the front wall: soft folds running down from the sagging lip and in from the pinched corners
      c.save(); c.beginPath(); run(yF); c.lineTo(w - 1, by1); c.lineTo(1, by1); c.closePath(); c.clip();
      const fold = (x0, y0, x1, y1, ww, a) => { for (const [d, col] of [[0, `rgba(0,0,0,${a * op})`], [ww, `rgba(255,255,255,${a * 0.8 * op})`]]) { c.fillStyle = col; c.beginPath(); c.moveTo(x0 + d, y0); c.lineTo(x0 + d + ww, y0); c.lineTo(x1 + d * 0.4, y1); c.fill(); } };
      fold(2, lipAt(0), w * 0.08, h * 0.35, 1.6, 0.26); c.save(); c.translate(w, 0); c.scale(-1, 1); fold(2, lipAt(w), w * 0.08, h * 0.35, 1.6, 0.26); c.restore(); // (the two pinched corners mirror each other)
      for (const [u, L, q] of [[0.2, 0.045, 1.5], [0.36, 0.035, 1.2], [0.63, 0.035, 1.2], [0.8, 0.045, 1.5]]) fold(u * w, yF(u), (u + (0.5 - u) * -0.12) * w, yF(u) + h * L, q, 0.22);
      c.restore();
      edge(yF, 1.5, 'rgba(0,0,0,0.35)', 1); edge(yF, 0.5, '#f4f6fa', 1.1); edge(yF, -0.3, '#100a0e', 0.5); // the front lip: a sliver of bare silver where the blade went through, its thickness shadowed below
      c.restore();
      const gr = c.createRadialGradient(w / 2, top, 1, w / 2, top, w * 0.44); gr.addColorStop(0, `rgba(${li},${0.34 * op * lk})`); gr.addColorStop(1, `rgba(${li},0)`); // light welling up out of it
      c.save(); c.beginPath(); run(yB); c.lineTo(w, top - w); c.lineTo(0, top - w); c.closePath(); c.clip(); c.fillStyle = gr; c.fillRect(0, top - w, w, w + rise + 4); c.restore();
    }
    const pp = Math.max(0, Math.min(1, o.pop == null ? tear : o.pop));
    if (pp < 1 && (tear < 1 || o.pop != null)) {
      const a0 = c.globalAlpha, fo = Math.max(0, Math.min(1, (pp - 0.72) / 0.28));
      // its flight, in seconds since the pop (o.pop runs over POP_T s): x with drag, y ballistic, spin decaying
      const ts = pp * POP_T, VX = 3.0 * w, KX = 0.7, VY = 1.3 * h, GR = 4.2 * h, W0 = 1.4, KW = 0.9; // (a snappy kick; tuned so it is clear of the pack's right side before any of it drops below the cut, so it never passes over the pack, and it stays on screen)
      const dx = (VX / KX) * (1 - Math.exp(-KX * ts)), up = VY * ts - 0.5 * GR * ts * ts, spin = (W0 / KW) * (1 - Math.exp(-KW * ts));
      const kick = ts < 0.06 ? Math.sin((ts / 0.06) * Math.PI) : 0; // (the snap of the pop: a quick squash as it leaves the cut)
      c.save(); c.globalAlpha = a0 * (1 - fo * fo);
      c.translate(w * 0.5 + dx, hs * 0.5 - up); c.rotate(spin); c.scale(1 + kick * 0.05, 1 - kick * 0.12); c.translate(-w * 0.5, -hs * 0.5);
      seal(0, true);
      if (slash >= 1) { c.fillStyle = sh(trim, -0.5); c.beginPath(); c.moveTo(0, by0 - 0.4); c.lineTo(w, by0 - 0.4); c.lineTo(w, cutAt(w) + 0.6); c.lineTo(0, cutAt(0) + 0.6); c.fill();
        c.strokeStyle = '#f4f6fa'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0.5, cutAt(0) + 0.6); c.lineTo(w - 0.5, cutAt(w) + 0.6); c.stroke(); } // its clean cut edge, bare silver like the pack's
      c.restore(); }
    if (slash > 0 && tear < 0.7 && !o.stripOnly) { // the blade: a white-hot streak racing across, a swoosh trailing it, a glint at its tip
      const fade = 1 - Math.min(1, tear / 0.7), L = slash * (w + 14) - 7, x0 = -7;
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      c.strokeStyle = `rgba(${lc},${0.5 * fade})`; c.lineWidth = 3.2; c.beginPath(); c.moveTo(x0, cutAt(x0)); c.lineTo(L, cutAt(L)); c.stroke();
      c.strokeStyle = `rgba(255,255,255,${fade})`; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x0, cutAt(x0)); c.lineTo(L, cutAt(L)); c.stroke();
      if (slash < 1) {
        const tl = Math.min(w * 0.7, L - x0), ty = cutAt(L); // the swoosh: a thin crescent arcing over the cut, widest at the blade
        c.fillStyle = `rgba(255,255,255,0.7)`; c.beginPath(); c.moveTo(L - tl, cutAt(L - tl)); c.quadraticCurveTo(L - tl * 0.45, ty - 10, L + 1, ty - 1.2); c.quadraticCurveTo(L - tl * 0.45, ty - 4.5, L - tl, cutAt(L - tl)); c.fill();
        c.fillStyle = '#ffffff'; c.fillRect(L - 4, ty - 0.6, 8, 1.2); c.fillRect(L - 0.6, ty - 4, 1.2, 8); // the glint
        c.fillStyle = `rgba(${lc},0.8)`; c.beginPath(); c.arc(L, ty, 2.2, 0, 7); c.fill();
      }
      c.restore();
    }
    c.restore();
  };
})();
