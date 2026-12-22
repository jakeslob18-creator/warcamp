// ===== WARCAMP — treasure on the road: Treasure Troves and Treasure Chests (map nodes) =====
// A Treasure Chest is one chest: usually a modest prize, but about 3 in 20 are a single, stronger mimic. A Treasure Trove is
// a heap of chests: usually three prizes, but about 1 in 5 is a nest, and a whole mimic SWARM bursts out of it.
// Troves always pay more than lone chests, and a beaten swarm's hoard more than a lone mimic's.
// Everything a node holds (trap or not, every prize, the hoard) is rolled once, from a seed fixed by the run, the stage
// and the node, and kept in the save (s.treasure) until you walk away: quitting to the menu or reloading neither loses
// it nor rerolls it, and each prize is paid once (the save remembers what was opened, paid and taken).
//   G.placeTreasure(nodes, edges, byId)  genMap hook (js/run.js): about one treasure node per map, never two in a row
//   G.TreasureScene(node)                the chests; springs the mimic fight (BattleScene 'mimic') when it's a trap
//   G.Treasure.fightMode()               'swarm' | 'lone' | null: G.Mimic.army() builds the fight from it (js/mimic.js)
//   G.Treasure.onFight(won)              BattleScene finish() (js/scenes.js): won -> the hoard waits; lost -> it's gone
//   G.Treasure.hoardScene()              the mimic's hoard after a win (G.MimicLootScene hands over to it)
(() => {
  const RN = G.Run;
  G.TREASURE = {
    perMap: [[0, 0.22], [1, 0.56], [2, 0.22]], // treasure nodes on a stage's map (about 1 on average)
    trove: 0.2,                                 // a treasure turns out to be a whole trove about 1 time in 5 (else a lone chest); the map shows one chest icon either way
    eventWeight: 12,                            // a '?' node can be treasure too (js/events.js registry)
    trap: { trove: 0.2, chest: 0.15 },          // ...and a trap (mimics) this often (halved 2026-12-21)
    cols: [2, 6],                               // map columns they can stand in (not the opening fight, not the boss)
  };
  const T = G.TREASURE;
  const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rngFor = (tag) => { const s = RN.s, R = G.Art.rng((((s.seed | 0) >>> 0) ^ Math.imul((s.stage | 0) + 1, 7919) ^ hash(tag)) | 0); R(); R(); return R; };
  const world = () => Math.max(0, Math.min(2, Math.floor((RN.s.stage | 0) / 3)));
  const NAME = { trove: 'Treasure Trove', chest: 'Treasure Chest' };
  // The chest screens stand in the land you are travelling through: that biome's open country (no camp), drawn once and
  // dimmed so the chests and their prizes read on top. Shared by the treasure, hoard, supply-cache and mimic screens.
  let ENV = null;
  G.envBackdrop = (c, tm, key) => {
    const st = Math.min(G.BIOMES.length - 1, (RN.s && RN.s.stage) | 0), k = `${st}:${G.W}x${G.H}:${key || ''}`;
    if (!ENV || ENV.k !== k) { let T = null; try { T = G.Terrain(st, 7919 + ((RN.s && RN.s.seed) | 0) * 13 + String(key || '').length * 101 + st * 17, { w: G.W, h: G.H, noCamp: true }); } catch (e) { T = null; } ENV = { k, T }; }
    const B = G.BIOMES[st]; c.fillStyle = B.sky; c.fillRect(0, 0, G.W, G.H);
    if (ENV.T) { try { ENV.T.drawGround(c, tm); for (const d of ENV.T.drawables(tm).sort((a, b) => a.y - b.y)) d.draw(c); } catch (e) {} }
    c.fillStyle = 'rgba(12,9,16,0.58)'; c.fillRect(0, 0, G.W, G.H); // dimmed: the scenery sits back, the treasure is the subject
    const vg = c.createRadialGradient(G.W / 2, G.H / 2, Math.min(G.W, G.H) * 0.35, G.W / 2, G.H / 2, Math.max(G.W, G.H) * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)'); c.fillStyle = vg; c.fillRect(0, 0, G.W, G.H);
  };

  // ---------- the treasure screens' own backdrop ----------
  // A lone chest sits in a hidden nook (a hollow framed by rough rock, a shaft of light falling on it); a trove lies in a
  // forgotten hoard chamber (a vaulted recess between two pillars, torches, the gold's own glow). Each land dresses it in its
  // own stone, light and clutter. Painted once per (kind, land, screen size) at a 2-px grain into one canvas: per frame only
  // the torch flames, dust in the light and rising sparks are drawn live. (The supply cache, the strongbox and the mimic cache
  // keep G.envBackdrop.)
  const hexRGB = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  //        rock: dark / mid / light      floor: dark / mid / light       light (rgb)     trim: moss, snow, ash, glow...   dressing
  const LOOKS = [
    { r: ['#211a12', '#4a3a28', '#76603f'], f: ['#241b10', '#4a3a24', '#6e5836'], L: [255, 226, 150], trim: '#5a8a30', mason: 1, dress: ['roots', 'moss', 'ferns', 'shrooms', 'bones', 'weapons'] },
    { r: ['#262f3c', '#4e5e72', '#8294aa'], f: ['#344050', '#64768a', '#b8c8d6'], L: [205, 228, 255], trim: '#eef6fc', mason: 1, dress: ['icicles', 'snow', 'bones', 'weapons'] },
    { r: ['#1a1512', '#3e3228', '#62503e'], f: ['#1e1712', '#3a2e24', '#584838'], L: [255, 170, 90], trim: '#8a8078', mason: 1, dress: ['deadroots', 'ash', 'embers', 'bones', 'weapons'] },
    { r: ['#14161c', '#30343e', '#545a6a'], f: ['#17191f', '#2e323a', '#4a4e58'], L: [205, 185, 255], trim: '#9a6aff', mason: 0, dress: ['stalactites', 'crystals', 'shrooms', 'bones'] },
    { r: ['#1a2838', '#3a5a76', '#76a2c2'], f: ['#20324a', '#46688a', '#8ab8d8'], L: [175, 232, 255], trim: '#c8f4ff', mason: 0, dress: ['icicles', 'crystals', 'snow'] },
    { r: ['#160c0a', '#34201a', '#5a3a2a'], f: ['#180e0b', '#301e16', '#4a3022'], L: [255, 135, 55], trim: '#ff7a1a', mason: 0, dress: ['stalactites', 'lava', 'embers', 'bones'] },
    { r: ['#280c06', '#5a2216', '#86422a'], f: ['#28100a', '#4c2214', '#6e3622'], L: [255, 125, 75], trim: '#c2281c', mason: 1, dress: ['chains', 'bones', 'embers', 'weapons'] },
    { r: ['#120a16', '#2e2036', '#4e3a5a'], f: ['#140c18', '#2a1e30', '#44344c'], L: [150, 255, 180], trim: '#4ccf7a', mason: 0, dress: ['slime', 'stalactites', 'bones'] },
    { r: ['#180705', '#3a1410', '#5e261e'], f: ['#1a0907', '#34140e', '#502219'], L: [255, 115, 45], trim: '#ff4a10', mason: 1, dress: ['chains', 'lava', 'bones', 'embers', 'weapons'] },
  ];
  const hsh = (x, y, s) => { let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1013904223)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const vnz = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hsh(xi, yi, s), b = hsh(xi + 1, yi, s), c = hsh(xi, yi + 1, s), d = hsh(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const vor = (x, y, cs, s) => { const gx = Math.floor(x / cs), gy = Math.floor(y / cs); let d1 = 1e9, d2 = 1e9, id = 0, px = 0, py = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = gx + i, Y = gy + j, qx = (X + 0.15 + hsh(X, Y, s) * 0.7) * cs, qy = (Y + 0.15 + hsh(X, Y, s + 1) * 0.7) * cs, d = (qx - x) * (qx - x) + (qy - y) * (qy - y);
      if (d < d1) { d2 = d1; d1 = d; id = hsh(X, Y, s + 2); px = qx; py = qy; } else if (d < d2) d2 = d; }
    return { e: Math.sqrt(d2) - Math.sqrt(d1), id, dx: x - px, dy: y - py }; };
  const ramp = (P, v) => { v = Math.max(0, Math.min(1, v)); const a = v < 0.5 ? P[0] : P[1], b = v < 0.5 ? P[1] : P[2], k = v < 0.5 ? v * 2 : v * 2 - 1; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  const BGC = {};
  const buildBG = (kind, st) => {
    const W = G.W, H = G.H, w = Math.ceil(W / 2) + 1, h = Math.ceil(H / 2) + 1, oy = Math.max(0, Math.round((H - 360) / 2)) / 2; // (half-res; oy: the 360-tall layout's top)
    const Lk = LOOKS[st] || LOOKS[0], trove = kind === 'trove', mason = trove && Lk.mason, has = (d) => Lk.dress.includes(d), S0 = 911 + st * 131 + (trove ? 7 : 0);
    const R = G.Art.rng(S0 + w * 3 + h * 7), rr = (a, b) => a + R() * (b - a);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), img = g.createImageData(w, h), D = img.data;
    const cx = w / 2, hz = oy + (trove ? 52 : 49), RK = Lk.r.map(hexRGB), FL = Lk.f.map(hexRGB), LC = Lk.L;
    const pil = Math.min(w / 2 - 20, 128), pw = 9; // the trove's pillars: half-way out to the sides, clear of the chests
    // the lights: [x, y, radius, strength] (the gold's or the shaft's pool on the floor, the torches)
    const lights = trove ? [[cx, oy + 66, 120, 1.05], [cx - pil, oy + 32, 62, 0.6], [cx + pil, oy + 32, 62, 0.6]] : [[cx, oy + 74, 84, 1.25], [cx + 8, oy + 26, 52, 0.4]];
    // the nook's rocky frame (> 0, in px): an arch overhead, its sides coming down as rock walls that open toward you
    const AX = Math.min(w * 0.4, 150), AYC = oy + 66, ARY = 84;
    const nook = (x, y) => { const dx = Math.abs(x - cx), n = (vnz(x / 9, y / 9, S0 + 5) - 0.5) * 12;
      if (y < AYC) { const ex = dx / AX, ey = (y - AYC) / ARY; return (Math.sqrt(ex * ex + ey * ey) - 1) * AX + n; }
      return dx - (AX + (y - AYC) * 0.3) + n; };
    const hzAt = (x) => hz + Math.round((vnz(x / 14, 3, S0 + 9) - 0.5) * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const hzx = hzAt(x), wall = y < hzx; let v, col, P;
      if (wall) {
        if (mason) { // dressed stone blocks, staggered, a few missing or cracked
          const rowH = 8, row = Math.floor(y / rowH), off = Math.floor(hsh(row, 0, S0) * 20), bw = 13 + Math.floor(hsh(row, 1, S0) * 7), X = x + off, bx = Math.floor(X / bw), lx = X - bx * bw, ly = y - row * rowH, id = hsh(bx, row, S0 + 3);
          v = 0.5 + (id - 0.5) * 0.34 + (ly === 1 ? 0.16 : 0) + (ly === rowH - 1 ? -0.14 : 0) + (lx === 1 ? 0.06 : 0) + (lx === bw - 1 ? -0.08 : 0);
          if (lx === 0 || ly === 0) v = 0.12; if (id > 0.94) v *= 0.45; // (mortar; a block fallen out)
        } else { // rough rock: broken faces lit from the upper left, cracked between them
          const q = vor(x, y * 1.2, 11, S0 + 11); v = 0.46 + (q.id - 0.5) * 0.3 + (-q.dx * 0.5 - q.dy * 0.8) / 11 * 0.22; if (q.e < 1.05) v = 0.1;
        }
        v += (vnz(x / 3, y / 3, S0 + 1) - 0.5) * 0.12 + (hsh(x, y, S0 + 2) - 0.5) * 0.05; P = RK;
      } else { // the floor: flagstones in a trove of dressed stone, else packed earth / rock with pebbles; calm where the prizes lie
        const t = (y - hzx) / Math.max(1, h - hzx), calm = Math.max(0, 1 - Math.pow((x - cx) / 150, 2) - Math.pow((y - (oy + 105)) / 55, 2));
        if (mason) { const k = Math.sqrt(Math.max(0, y - hzx) / 4), row = Math.floor(k), fx = (x - cx) / (0.45 + t * 1.2) + hsh(row, 7, S0) * 20, col2 = Math.floor(fx / 14), lx = fx - col2 * 14, id = hsh(col2, row, S0 + 4);
          v = 0.48 + (id - 0.5) * 0.24 * (1 - calm * 0.6); if ((k - row < 0.12 || lx < 0.9) && t > 0.02) v -= 0.22 * (1 - calm * 0.7); }
        else { v = 0.46 + (vnz(x / 7, y / 4, S0 + 6) - 0.5) * 0.3 * (1 - calm * 0.5); if (hsh(x, y, S0 + 8) > 0.985 - calm * 0.01) v += 0.22; }
        v += (hsh(x, y, S0 + 2) - 0.5) * 0.05 - (y - hzx < 2 ? 0.18 : 0); P = FL;
      }
      const nk = trove ? -1 : nook(x, y);
      if (nk > 0) { // the nook's frame: nearer rock, in shadow, its inner edge catching the light
        const q = vor(x, y, 16, S0 + 21); v = 0.3 + (q.id - 0.5) * 0.2 + (nk < 2.5 ? 0.32 : nk < 5 ? 0.12 : 0) + (-q.dx * 0.5 - q.dy * 0.8) / 16 * 0.22; if (q.e < 1.2 && nk > 3) v = 0.06; P = RK; }
      col = ramp(P, v);
      let L = 0.24; for (const [lx, ly, lr, ls] of lights) { const dx = x - lx, dy = (y - ly) * (y > hz ? 1.7 : 1), d = Math.sqrt(dx * dx + dy * dy) / lr; if (d < 1) L += ls * (1 - d) * (1 - d); }
      if (wall) L *= 0.55 + 0.45 * Math.min(1, y / hz); // the ceiling falls away into shadow
      const vx = (x - cx) / (w / 2); L *= 1 - 0.42 * vx * vx; if (nk > 2.5) L *= 0.5; if (y > h * 0.8) L *= 1 - (y - h * 0.8) / (h * 0.2) * 0.35; // (the frame, and the foreground, in shadow)
      const m = 0.3 + 0.95 * L, i4 = (y * w + x) * 4;
      D[i4] = Math.min(255, col[0] * m + LC[0] * 0.09 * L); D[i4 + 1] = Math.min(255, col[1] * m + LC[1] * 0.09 * L); D[i4 + 2] = Math.min(255, col[2] * m + LC[2] * 0.09 * L); D[i4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const px = (x, y, ww, hh, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), ww, hh); };
    const shd = (c, f) => G.Art.shade(c, f), [rD, rM, rL] = Lk.r, side = () => (R() < 0.5 ? -1 : 1);
    const edgeX = (min) => cx + side() * rr(min, w / 2 - 4); // somewhere out toward a side, clear of the middle
    // the seam where wall meets floor: a band of shade, rubble at the sides
    for (let x = 0; x < w; x++) { const y = hzAt(x); g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x, y - 1, 1, 3); }
    for (let i = 0; i < 14; i++) { const x = edgeX(trove ? 96 : 80), y = hzAt(x) + rr(-1, 3), s = Math.round(rr(2, 5)); px(x, y - s, s + 2, s, shd(rM, -0.2)); px(x, y - s, s + 1, 1, rL); px(x + s, y - s + 1, 2, s - 1, rD); }
    if (trove) {
      // the vault: a darker recess behind the hoard, ringed by wedge stones
      const ax = 92, ay = 40, base = hz;
      for (let y = Math.max(0, base - 14 - ay); y < base; y++) for (let x = Math.floor(cx - ax); x <= cx + ax; x++) { const dx = (x - cx) / ax, top = base - 14 - ay * Math.sqrt(Math.max(0, 1 - dx * dx)); if (y >= top) { g.fillStyle = `rgba(0,0,0,${0.32 + 0.18 * (1 - (y - top) / (base - top + 1))})`; g.fillRect(x, y, 1, 1); } }
      for (let a = 0; a <= 18; a++) { const th = Math.PI * (a / 18), x = cx - Math.cos(th) * (ax + 3), y = base - 14 - Math.sin(th) * (ay + 3); if (y < -4) continue; px(x - 3, y - 2, 6, 5, a % 2 ? rM : shd(rM, 0.08)); px(x - 3, y - 2, 6, 1, rL); px(x - 3, y + 2, 6, 1, rD); }
      for (const sx of [-1, 1]) { const x = cx + sx * (ax + 3); for (let y = base - 14; y < base; y += 5) { px(x - 3, y, 6, 4, rM); px(x - 3, y, 6, 1, rL); } }
      // two pillars (dressed stone, or natural columns in the caves), a torch on each
      for (const sx of [-1, 1]) { const x0 = cx + sx * pil - pw / 2, bot = hz + 6;
        if (mason) { for (let y = 0; y < bot; y += 9) { px(x0, y, pw, 9, y % 18 ? rM : shd(rM, 0.06)); px(x0, y, pw, 1, rL); px(x0, y + 8, pw, 1, rD); }
          px(x0, 0, 2, bot, rL); px(x0 + pw - 2, 0, 2, bot, rD); px(x0 - 3, bot - 5, pw + 6, 5, rM); px(x0 - 3, bot - 5, pw + 6, 1, rL); px(x0 - 3, bot - 1, pw + 6, 1, rD);
          if (sx > 0) for (let k = 0; k < 6; k++) px(x0 + 3 + (k % 2), 20 + k * 4, 1, 4, rD); } // (one of them cracked)
        else { for (let y = 0; y < bot; y++) { const ww = pw + Math.round(Math.sin(y * 0.21 + sx) * 1.5 + (y > bot - 10 ? (y - bot + 10) * 0.6 : 0) + (y < 10 ? (10 - y) * 0.5 : 0)); px(cx + sx * pil - ww / 2, y, ww, 1, ramp(RK, 0.42 + Math.sin(y * 0.4) * 0.05).map(Math.round).reduce((s, v) => s + v.toString(16).padStart(2, '0'), '#'));
          px(cx + sx * pil - ww / 2, y, 1, 1, rL); px(cx + sx * pil + ww / 2 - 1, y, 1, 1, rD); } }
        const tx = cx + sx * pil, ty = oy + 34; px(tx - 4, ty + 5, 8, 2, '#2a2622'); px(tx - 4, ty + 3, 1, 3, '#2a2622'); px(tx + 3, ty + 3, 1, 3, '#2a2622'); px(tx - 1, ty - 1, 3, 9, '#5a3a20'); px(tx - 1, ty - 1, 1, 9, '#7a5430'); px(tx - 2, ty - 3, 5, 3, '#3a3632'); }
      // cobwebs in the top corners
      for (const sx of [-1, 1]) { const ox = sx < 0 ? 0 : w - 1; g.strokeStyle = 'rgba(220,220,230,0.32)'; g.lineWidth = 0.6; g.beginPath();
        for (let k = 0; k <= 4; k++) { const a = (k / 4) * Math.PI / 2; g.moveTo(ox, 0); g.lineTo(ox - sx * Math.cos(a) * 34, Math.sin(a) * 30); }
        for (const r of [10, 18, 26]) { g.moveTo(ox - sx * r, 0); for (let k = 1; k <= 4; k++) { const a = (k / 4) * Math.PI / 2; g.lineTo(ox - sx * Math.cos(a) * r * 1.05, Math.sin(a) * r * 0.9 + 1); } } g.stroke(); }
    } else { // the nook: a shaft of light from a gap overhead onto the chest
      g.save(); g.globalCompositeOperation = 'lighter'; const sg = g.createLinearGradient(0, 0, 0, oy + 80); sg.addColorStop(0, `rgba(${LC[0]},${LC[1]},${LC[2]},0.26)`); sg.addColorStop(1, `rgba(${LC[0]},${LC[1]},${LC[2]},0.05)`);
      g.fillStyle = sg; g.beginPath(); g.moveTo(cx + 2, 0); g.lineTo(cx + 26, 0); g.lineTo(cx + 34, oy + 78); g.lineTo(cx - 34, oy + 78); g.closePath(); g.fill(); g.restore(); }
    // hanging things along the top (shorter over the title)
    const topY = (x) => (trove ? 0 : Math.abs(x - cx) >= AX ? -99 : Math.max(0, AYC - ARY * Math.sqrt(Math.max(0, 1 - Math.pow((x - cx) / AX, 2))) - 2)); // (the nook's hangings drop from its arch)
    const hangN = Math.round(w / 9);
    for (let i = 0; i < hangN; i++) { const x = Math.round(rr(2, w - 2)), near = Math.abs(x - cx) < 70, y0 = topY(x), L = Math.round(rr(4, near ? 10 : 24)); if (y0 < -50) continue;
      if (has('roots') || has('deadroots')) { if (R() < 0.6) { const c1 = has('roots') ? '#3a2614' : '#1e1a18', c2 = has('roots') ? '#5e4228' : '#3a3430'; let xx = x; for (let y = 0; y < L + 6; y++) { xx += Math.round(Math.sin((y + i) * 0.7) * 0.6); px(xx, y0 + y, 2, 1, c1); px(xx, y0 + y, 1, 1, c2); if (y % 7 === 5) px(xx + (y % 2 ? 2 : -2), y0 + y, 2, 1, c1); } } }
      if (has('icicles') && R() < 0.7) { const ww = R() < 0.3 ? 3 : 2; for (let y = 0; y < L * 0.7; y++) { const k = Math.max(1, Math.round(ww * (1 - y / (L * 0.7)))); px(x, y0 + y, k, 1, '#bfe2f4'); px(x, y0 + y, 1, 1, '#ffffff'); } }
      if (has('stalactites') && R() < 0.5) { const ww = Math.round(rr(3, 7)); for (let y = 0; y < L; y++) { const k = Math.max(1, Math.round(ww * (1 - y / L))); px(x - k / 2, y0 + y, k, 1, rM); px(x - k / 2, y0 + y, 1, 1, rL); px(x + k / 2 - 1, y0 + y, 1, 1, rD); } }
      if (has('chains') && R() < 0.28 && !near) { const LL = L + 10; for (let y = 0; y < LL; y += 3) { if ((y / 3) % 2) px(x, y0 + y, 1, 3, '#4a4652'); else { px(x - 1, y0 + y, 3, 3, '#3a3640'); px(x, y0 + y + 1, 1, 1, '#140c10'); px(x - 1, y0 + y, 1, 1, '#7a7686'); } } if (R() < 0.5) { px(x - 2, y0 + LL, 5, 2, '#3a3640'); px(x - 2, y0 + LL + 2, 1, 2, '#3a3640'); px(x + 2, y0 + LL + 2, 1, 2, '#3a3640'); } }
      if (has('slime') && R() < 0.35) { for (let y = 0; y < L * 0.8; y++) px(x, y0 + y, 1, 1, '#3b8f5a'); px(x - 1, y0 + L * 0.8, 3, 2, '#5ccf8a'); px(x, y0 + L * 0.8, 1, 1, '#c8ffd8'); }
    }
    // the floor's edges: moss, ferns, mushrooms, crystals, snow and ash drifts, bones, old weapons, lava seams
    const floorAt = (min) => { if (R() < 0.62) { const x = edgeX(min), y = hzAt(x) + rr(2, 14); return [x, y]; } // along the foot of the wall...
      const sx = R() < 0.5 ? -1 : 1, x = cx + sx * rr(w / 2 - 54, w / 2 - 4), y = rr(Math.max(hz + 20, h - 44), h - 4); return [x, y]; }; // ...or in a near corner
    if (has('roots') && !trove) for (let i = 0; i < 7; i++) { const x0 = cx + (R() < 0.5 ? -1 : 1) * rr(40, AX - 6); let x = x0; for (let y = 0; y < hz; y++) { x += Math.round(Math.sin(y * 0.23 + i) * 0.55); if (y < topY(x0)) continue; px(x, y, 2, 1, '#2e1e10'); px(x, y, 1, 1, '#4e3620'); } } // (roots down the back wall: the hollow is under a tree)
    if (has('moss')) for (let i = 0; i < 46; i++) { const x = rr(0, w), y = R() < 0.5 ? hzAt(x) - rr(0, 4) : rr(0, hz); if (Math.abs(x - cx) < 60 && y > hz - 40) continue; const s = Math.round(rr(2, 6)); px(x, y, s, 1, Lk.trim); px(x + 1, y - 1, Math.max(1, s - 2), 1, shd(Lk.trim, 0.25)); }
    // snow drifted in along the foot of the wall and banked in the near corners: soft mounds, lit on top, shaded below
    const drift = (x0, y0, rx, ry, C = ['#b8c8d6', '#e4eef6', '#ffffff']) => { for (let y = -ry; y <= 0; y++) { const k = Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))), ww = Math.round(rx * k + (vnz((x0 + y) / 4, y0, S0) - 0.5) * 3); if (ww < 1) continue;
      px(x0 - ww, y0 + y, ww * 2, 1, y > -2 ? C[0] : y < -ry + 2 ? C[2] : C[1]); } px(x0 - rx, y0 + 1, rx * 2, 1, 'rgba(10,8,8,0.35)'); };
    if (has('snow')) { for (let i = 0; i < 9; i++) { const x = edgeX(70); drift(x, hzAt(x) + 2, Math.round(rr(6, 16)), Math.round(rr(2, 4))); }
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) drift(cx + sx * (w / 2 - rr(4, 34)), h - rr(2, 30), Math.round(rr(10, 22)), Math.round(rr(3, 6))); }
    if (has('ash')) { const AC = ['#3a3532', '#55504a', '#6e6862']; for (let i = 0; i < 8; i++) { const x = edgeX(70); drift(x, hzAt(x) + 2, Math.round(rr(5, 14)), Math.round(rr(2, 3)), AC); }
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) drift(cx + sx * (w / 2 - rr(4, 34)), h - rr(2, 30), Math.round(rr(9, 20)), Math.round(rr(2, 5)), AC); }
    if (has('ferns')) for (let i = 0; i < 6; i++) { const [x, y] = floorAt(100); for (let k = -2; k <= 2; k++) { const L = 6 - Math.abs(k); for (let j = 0; j < L; j++) px(x + k * (j * 0.5) , y - j, 1, 1, j % 2 ? '#4c7a2c' : '#6a9a3a'); } }
    if (has('shrooms')) for (let i = 0; i < 4; i++) { const [x, y] = floorAt(96), cap = st === 3 ? '#7a5ad0' : '#b03a2a'; for (let k = 0; k < 3; k++) { const xx = x + k * 4 - 4, hh = 2 + ((k + i) % 3); px(xx, y - hh, 1, hh, '#d8cdb8'); px(xx - 1, y - hh - 2, 3, 2, cap); px(xx - 1, y - hh - 2, 1, 1, '#ffffff'); } }
    if (has('crystals')) for (let i = 0; i < 6; i++) { const [x, y] = floorAt(92); for (let k = 0; k < 3; k++) { const hh = Math.round(rr(4, 11)), xx = x + k * 3 - 3; for (let j = 0; j < hh; j++) { const ww = j > hh - 3 ? 1 : 2; px(xx, y - j, ww, 1, j % 3 ? Lk.trim : shd(Lk.trim, 0.4)); } px(xx, y - hh, 1, 1, '#ffffff'); }
      g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y - 5, 1, x, y - 5, 14); gr.addColorStop(0, 'rgba(' + hexRGB(Lk.trim).join(',') + ',0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - 14, y - 19, 28, 28); g.restore(); }
    if (has('lava')) { // glowing seams: down the wall at the sides, and cracks across the floor toward the corners
      const seam = (x0, y0, n, dx0, dy0) => { let x = x0, y = y0; const pts = []; for (let k = 0; k < n; k++) { pts.push([x, y]); x += dx0 + Math.round(rr(-1, 1)); y += dy0 + Math.round(rr(-0.6, 0.6)); }
        g.save(); g.globalCompositeOperation = 'lighter'; for (const [qx, qy] of pts.filter((_, k) => k % 4 === 0)) { const gr = g.createRadialGradient(qx, qy, 1, qx, qy, 12); gr.addColorStop(0, 'rgba(255,100,20,0.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(qx - 12, qy - 12, 24, 24); } g.restore();
        for (const [qx, qy] of pts) { px(qx - 1, qy, 3, 1, '#a02a0a'); px(qx, qy, 1, 1, '#ffb040'); } for (const [qx, qy] of pts.filter((_, k) => k % 3 === 1)) px(qx, qy, 1, 1, '#fff0a0'); };
      for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) { const x0 = cx + sx * rr(trove ? 100 : 80, w / 2 - 10); seam(x0, rr(4, hz - 30), Math.round(rr(14, 26)), 0, 1); }
      for (let i = 0; i < 4; i++) { const sx = i % 2 ? 1 : -1, x0 = cx + sx * rr(90, w / 2 - 20), y0 = rr(hz + 10, h - 10); seam(x0, y0, Math.round(rr(16, 30)), sx, 0.4); } }
    if (has('embers')) for (let i = 0; i < 18; i++) { const [x, y] = floorAt(80); px(x, y, 1, 1, R() < 0.5 ? '#ff7a1a' : '#ffb040'); }
    if (has('slime')) for (let i = 0; i < 5; i++) { const [x, y] = floorAt(100), rx = Math.round(rr(5, 11)), ry = Math.max(2, Math.round(rx / 3)); // glowing pools of it
      g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y, 1, x, y, rx * 2.2); gr.addColorStop(0, 'rgba(90,220,130,0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rx * 2.2, y - rx * 2.2, rx * 4.4, rx * 4.4); g.restore();
      g.fillStyle = '#1e5a34'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.fillStyle = '#3b8f5a'; g.beginPath(); g.ellipse(x, y - 0.5, rx - 1.5, ry - 1, 0, 0, 7); g.fill(); px(x - rx + 3, y - ry + 1, Math.max(1, rx - 2), 1, '#8affb0'); }
    if (has('bones')) for (let i = 0; i < (trove ? 5 : 3); i++) { const [x, y] = floorAt(96), bone = '#d8d0bc', bd = '#8a8270';
      if (R() < 0.45) { px(x, y, 4, 3, bone); px(x, y + 3, 3, 1, bd); px(x + 1, y + 1, 1, 1, '#1a1210'); px(x + 3, y + 1, 1, 1, '#1a1210'); } // a skull
      else { const L = Math.round(rr(5, 9)); px(x, y, L, 1, bone); px(x - 1, y - 1, 2, 1, bone); px(x - 1, y + 1, 2, 1, bone); px(x + L - 1, y - 1, 2, 1, bone); px(x + L - 1, y + 1, 2, 1, bone); px(x, y + 1, L, 1, bd); } }
    if (trove && has('weapons')) { // an old sword stood in the floor, a round shield leant against the wall
      const sx = cx - Math.min(w / 2 - 14, 112) + 4, sy = Math.min(h - 8, oy + 96); px(sx, sy - 12, 1, 12, '#c8ccd4'); px(sx + 1, sy - 12, 1, 12, '#7a7e88'); px(sx - 2, sy - 13, 6, 1, '#8a6a3a'); px(sx, sy - 16, 2, 3, '#5a3a20'); px(sx, sy - 17, 2, 1, '#c8a040'); px(sx - 1, sy, 4, 1, 'rgba(0,0,0,0.4)');
      const hx = cx + Math.min(w / 2 - 14, 112) - 4, hy = hzAt(hx) + 4; g.fillStyle = '#5a3a20'; g.beginPath(); g.arc(hx, hy, 6, 0, 7); g.fill(); g.strokeStyle = '#8a8e98'; g.lineWidth = 1; g.stroke(); px(hx - 1, hy - 1, 2, 2, '#c8ccd4'); px(hx - 6, hy - 1, 12, 1, '#3a2614'); }
    return { cv, oy: oy * 2, torches: trove ? [[cx - pil, oy + 30], [cx + pil, oy + 30]].map(([x, y]) => [x * 2, y * 2]) : [], shaft: trove ? null : [cx * 2, (oy + 78) * 2],
      sparks: has('embers') || has('lava'), light: LC };
  };
  G.treasureBackdrop = (c, tm, kind) => {
    const st = Math.min(G.BIOMES.length - 1, (RN.s && RN.s.stage) | 0), k = `${kind}:${st}:${G.W}x${G.H}`;
    let B = BGC[k]; if (!B) { for (const kk in BGC) delete BGC[kk]; try { B = BGC[k] = buildBG(kind, st); } catch (e) { B = null; } }
    if (!B) { G.envBackdrop(c, tm, 'treasure'); return; }
    c.save(); c.imageSmoothingEnabled = false; c.drawImage(B.cv, 0, 0, B.cv.width * 2, B.cv.height * 2);
    const [lr, lg, lb] = B.light;
    for (const [x, y] of B.torches) { const f = 0.85 + Math.sin(tm * 11 + x) * 0.08 + Math.sin(tm * 17.3 + y) * 0.06; // the torch flames, live
      c.globalCompositeOperation = 'lighter'; const gr = c.createRadialGradient(x, y, 2, x, y, 70 * f); gr.addColorStop(0, `rgba(${lr},${lg},${lb},${0.34 * f})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - 72, y - 72, 144, 144);
      c.globalCompositeOperation = 'source-over'; const j = Math.round(Math.sin(tm * 13 + x) * 1.2) * 2, hh = Math.round(16 * f / 2) * 2; // (flames on the same 2-px grain)
      for (let r = 0; r < hh; r += 2) { const k = r / hh, ww = Math.max(2, Math.round((1 - k * k) * 6 + (r < 4 ? -1 : 0)) * 2), xo = Math.round(j * k / 2) * 2; // a teardrop, leaning as it flickers
        c.fillStyle = k > 0.75 ? '#e0401a' : k > 0.45 ? '#ff7a1a' : '#ffb030'; c.fillRect(x - ww / 2 + xo, y - r - 2, ww, 2);
        if (k < 0.55 && ww > 4) { c.fillStyle = k < 0.25 ? '#fff4c0' : '#ffd060'; c.fillRect(x - ww / 2 + 2 + xo, y - r - 2, ww - 4, 2); } } }
    if (B.shaft) for (let i = 0; i < 14; i++) { const [sx, sy] = B.shaft, k = ((tm * (0.05 + (i % 4) * 0.02) + i * 0.137) % 1), x = sx - 50 + ((i * 41) % 100) + Math.sin(tm * 0.7 + i) * 6 + (k - 0.5) * 20, y = 10 + k * (sy - 10);
      c.globalAlpha = 0.5 * Math.sin(k * Math.PI); c.fillStyle = '#fff6d0'; c.fillRect(Math.round(x), Math.round(y), 2, 2); }
    if (B.sparks) for (let i = 0; i < 12; i++) { const k = (tm * (0.08 + (i % 3) * 0.03) + i * 0.23) % 1, x = ((i * 157) % G.W) + Math.sin(tm * 1.3 + i) * 8, y = G.H - k * G.H * 0.8;
      c.globalAlpha = (1 - k) * 0.8; c.fillStyle = i % 2 ? '#ffb040' : '#ff7a1a'; c.fillRect(Math.round(x), Math.round(y), 2, 2); }
    c.restore();
  };
  // ---------- the map: swap a battle or mystery node for treasure (never a fixed stop, never two treasures in a row) ----------
  G.placeTreasure = (nodes, edges) => {
    const R = rngFor('treasure-map'), x = R(); let n = 0; { let a = 0; for (const [k, p] of T.perMap) { a += p; if (x < a) { n = k; break; } } }
    const near = (a, b) => edges.some(([p, q]) => (p === a.id && q === b.id) || (p === b.id && q === a.id));
    let cand = nodes.filter((nd) => nd.col >= T.cols[0] && nd.col <= T.cols[1] && !nd.fixed && (nd.type === 'battle' || nd.type === 'event'));
    const put = [];
    for (let i = 0; i < n && cand.length; i++) {
      const ok = cand.filter((nd) => !put.some((o) => o.col === nd.col || near(o, nd))); if (!ok.length) break;
      const nd = ok[Math.floor(R() * ok.length)]; nd.type = 'chest'; put.push(nd); // (one 'treasure' node; trove or lone chest is only found out on arrival) cand = cand.filter((o) => o !== nd);
    }
  };

  // ---------- what a node holds: rolled once per node ----------
  const unitPool = (rar) => Object.values(G.UNITS).filter((d) => d.rarity === rar && !d.hidden && !d.enemyOnly);
  const rollRar = (R, mode) => { const w = RN.rarityOdds(mode), tot = w.reduce((a, b) => a + b, 0); let y = R() * tot; for (let i = 0; i < w.length; i++) { if (y < w[i]) return G.RARITIES[i].id; y -= w[i]; } return 'common'; };
  const rollUnits = (R, n, mode) => { const out = []; let g = 0;
    while (out.length < n && g++ < 60) { let r = rollRar(R, mode), k = G.RAR[r].idx, pool = unitPool(r); while (!pool.length && k > 0) pool = unitPool(G.RARITIES[--k].id);
      const d = pool[Math.floor(R() * pool.length)]; if (d && !out.some((o) => o.id === d.id)) out.push({ id: d.id, kind: 'unit', tier: 1 }); }
    return out; };
  const rollGem = (R, best, prism) => { if (R() < prism) return 'prismatic'; let r = rollRar(R); if (best) { const r2 = rollRar(R); if (G.RAR[r2].idx > G.RAR[r].idx) r = r2; } return r === 'mythic' ? 'legendary' : r; };
  function roll(node) {
    const s = RN.s, R = rngFor('treasure:' + node.id), kind = node.type === 'trove' ? 'trove' : R() < T.trove ? 'trove' : 'chest', w = world(), st = s.stage | 0, map = RN.has('treasuremap'); // (older saves may hold a 'trove' node)
    const t = { node: node.id, stage: st, kind, trap: R() < (RN.luck ? RN.luck(T.trap[kind], false) : T.trap[kind]), phase: 'closed', open: [], prizes: [], taken: false, paid: false };
    if (kind === 'chest') { // one modest prize
      const x = R();
      if (x < 0.4) t.prizes.push({ type: 'gold', amount: 8 + Math.floor(R() * 6) + 2 * w + (map ? 6 : 0) });
      else if (x < 0.72) t.prizes.push({ type: 'gem', rarity: rollGem(R, false, 0.06), extra: map ? 4 : 0 });
      else t.prizes.push({ type: 'cards', cards: rollUnits(R, 2), extra: map ? 4 : 0 });
    } else { // a trove: three chests, three prizes
      t.prizes.push({ type: 'gold', amount: 14 + Math.floor(R() * 9) + 3 * w + (map ? 6 : 0) });
      t.prizes.push({ type: 'gem', rarity: rollGem(R, true, 0.1) });
      t.prizes.push({ type: 'cards', cards: rollUnits(R, 3, 'special') });
      for (let i = 2; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [t.prizes[i], t.prizes[j]] = [t.prizes[j], t.prizes[i]]; } // which chest holds what
    }
    // the hoard, if it bites: a lone mimic's is the classic mimic hoard; a swarm's is half as much gold again, plus a gem and a 4th card
    const swarm = kind === 'trove', relics = Object.keys(G.RELICS).filter((r) => !s.relics.includes(r)), gemR = G.tameRarity ? G.tameRarity(st) : 'rare';
    t.hoard = { gold: (swarm ? 3 * (12 + Math.floor(R() * 8)) + 4 * st : 2 * (8 + Math.floor(R() * 10)) + 3 * st) + (map ? 8 : 0), // a swarm's purse never comes up short of a lone mimic's relic: relics.length ? relics[Math.floor(R() * relics.length)] : null,
      gems: swarm ? [gemR, gemR] : [gemR], cards: rollUnits(R, swarm ? 4 : 3, 'special') }; // (the first gem stands in for the relic once you own them all)
    return t;
  }
  const here = () => { const s = RN.s, t = s && s.treasure; return t && t.node === s.node && t.stage === s.stage ? t : null; };
  const nodeOf = (id) => RN.s.map && RN.s.map.nodes.find((q) => q.id === id);

  // a '?' node can turn out to be treasure: it becomes a treasure node for good (so a reload or Continue lands on the chests)
  ((G.addEvent) || ((e) => { (G.EVENTS = G.EVENTS || []).push(e); }))({ id: 'treasure', name: 'Treasure', weight: T.eventWeight, kind: 'risky',
    scene: () => { const n = nodeOf(RN.s.node); if (!n || !G.TreasureScene) return G.MapScene(); n.type = 'chest'; RN.save(); return G.TreasureScene(n); } });
  G.Treasure = {
    fightMode() { const t = here(); return t && t.trap && t.phase === 'fight' ? (t.kind === 'trove' ? 'swarm' : 'lone') : null; },
    fightTitle() { const m = G.Treasure.fightMode(); return m === 'swarm' ? 'Mimic Swarm!' : null; },
    onFight(won) { const t = here(); if (!t || t.phase !== 'fight') return; if (won) t.phase = 'loot'; else delete RN.s.treasure; }, // (saved by the caller)
    hoardWaiting() { const t = here(); return !!(t && t.phase === 'loot'); },
    hoardScene: () => hoardScene(),
    // shared chest art for other chest screens (e.g. the fortress strongbox): drawChest(c, look 0 wood | 1 iron | 2 red-gold, centre x, bottom y, whole-pixel scale, lid open 0..1, x jitter)
    drawChest: (c, gi, cx, by, S, open, jx) => drawChest(c, gi, cx, by, S, open, jx),
    roll, // (tests)
  };

  // ---------- art: map icons, and the chests on the treasure screen ----------
  { const mk0 = G.makeIcons; G.makeIcons = () => { mk0(); const A = G.Art;
      const ico = (fn, seed) => { const [c, g] = A.canvas(16, 16), P = A.pen(g); fn(P); return A.finish(c, { seed, noise: 0.05 }); };
      const box = (P, x, y, w, h, wood, band, lock) => { P.r(x, y + 2, w, h - 2, wood); P.r(x, y, w, 2.4, A.shade(wood, 0.18)); P.r(x, y + 2.4, w, 0.8, A.shade(wood, -0.35));
        P.r(x + 1, y, 1, h, band); P.r(x + w - 2, y, 1, h, band); P.r(x + w / 2 - 1, y + 2, 2, 2, lock); };
      G.lazy(G.icons, 'lonechest', () => ico((P) => { P.e(8, 14.2, 6.5, 1.4, '#2a1a10'); box(P, 2, 5, 12, 9, '#8a5a2a', '#6a6e78', '#e0b040'); P.r(4, 10, 8, 0.8, '#5e3a18'); }, 41)); // (each made on first use: G.lazy)
      // the trove's three chests on the treasure screen: plain wood, iron-bound, and a red-and-gold one with gems
      G.lazy(G.icons, 'tchest', () => [['#8a5a2a', '#6a6e78', '#e0b040'], ['#4c4856', '#b0b4be', '#c8ccd6'], ['#7a3226', '#e0b040', '#ffd23a']].map(([w, b2, l], i) => ico((P) => { box(P, 2, 5, 12, 9, w, b2, l); P.r(4, 10, 8, 0.8, A.shade(w, -0.3)); if (i === 2) { P.px(5, 11, '#ff3d5e'); P.px(8, 11, '#3d8bff'); P.px(11, 11, '#4cc05a'); } }, 44 + i)));
      G.lazy(G.icons, 'trove', () => ico((P) => { P.e(8, 14.4, 7.5, 1.4, '#2a1a10');
        for (const [x, y] of [[2, 12], [5, 11.5], [9, 12.2], [12, 11.8], [7, 12.6]]) { P.e(x, y + 1, 1.8, 1.2, '#d89a18'); P.px(x - 0.5, y + 0.4, '#fff0a0'); } // a spill of coins
        box(P, 0.5, 8, 7, 6, '#7a4a22', '#6a6e78', '#e0b040'); box(P, 8.5, 8.5, 7, 5.5, '#4c4856', '#b0b4be', '#c8ccd6'); box(P, 4, 2.5, 8, 6.5, '#7a3226', '#e0b040', '#ffd23a');
        P.px(6, 6, '#ff3d5e'); P.px(10, 6, '#3d8bff'); }, 43));
    }; }
  // the chests on the treasure screen: 24 x 18 art pixels (a body and a lid), drawn at a whole-number scale
  const GR = [ // plain wood · iron-bound · red-and-gold with gems
    { W: '#8a5a2a', L: '#a8743c', D: '#5e3a18', B: '#6a6e78', BL: '#b0b4be', K: '#e0b040', KD: '#a07020' },
    { W: '#4c4856', L: '#66627a', D: '#2e2a36', B: '#9aa0aa', BL: '#e0e4ec', K: '#c8ccd6', KD: '#7a7e88' },
    { W: '#7a3226', L: '#9a4a36', D: '#4a1a12', B: '#e0b040', BL: '#fff0a0', K: '#ffd23a', KD: '#b08020', gems: true } ];
  const ART = [], A0 = (c) => G.Art.shade(c, -0.3);
  const chestArt = (gi) => {
    if (ART[gi]) return ART[gi];
    const g0 = GR[gi], mk = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); fn((x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); }); return cv; };
    const body = mk(24, 12, (p) => {
      p(0, 0, 24, 12, '#1a0c08'); p(1, 0, 22, 11, g0.W); p(1, 0, 22, 1, g0.L); // outline, planks, a lit top edge
      for (const y of [4, 8]) p(1, y, 22, 1, g0.D); p(2, 2, 5, 1, g0.L); p(13, 6, 6, 1, g0.L); p(1, 10, 22, 1, g0.D);
      for (const x of [3, 19]) { p(x, 0, 2, 11, g0.B); p(x, 0, 1, 11, g0.BL); p(x + 1, 3, 1, 1, g0.D); p(x + 1, 8, 1, 1, g0.D); } // bands + rivets
      p(10, 0, 4, 5, g0.KD); p(10, 0, 4, 4, g0.K); p(11, 2, 2, 2, g0.KD); p(11, 3, 2, 1, '#1a0c08'); // lock plate, keyhole
      if (g0.gems) for (const [x, c] of [[6, '#ff3d5e'], [16, '#3d8bff']]) { p(x, 6, 2, 2, c); p(x, 6, 1, 1, '#ffffff'); }
    });
    const lid = mk(24, 8, (p) => {
      p(2, 0, 20, 8, '#1a0c08'); p(0, 2, 24, 6, '#1a0c08'); p(3, 1, 18, 7, g0.W); p(1, 3, 22, 5, g0.W); // a gently domed lid
      p(4, 1, 16, 1, g0.L); p(2, 3, 20, 1, g0.L); p(1, 6, 22, 1, g0.D); p(1, 7, 22, 1, '#1a0c08');
      for (const x of [3, 19]) { p(x, 0, 2, 8, g0.B); p(x, 0, 1, 8, g0.BL); }
      p(10, 6, 4, 2, g0.K); p(11, 7, 2, 1, g0.KD); // the hasp
      if (g0.gems) { p(11, 2, 2, 2, '#4cc05a'); p(11, 2, 1, 1, '#ffffff'); }
    });
    const lidIn = mk(24, 7, (p) => { // the lid swung back: its dark underside, bands running over the top edge
      p(0, 0, 24, 7, '#1a0c08'); p(1, 1, 22, 5, g0.D); p(1, 3, 22, 1, A0(g0.D)); p(2, 1, 20, 1, g0.W);
      for (const x of [3, 19]) { p(x, 0, 2, 7, A0(g0.B)); p(x, 0, 2, 1, g0.BL); } });
    const inside = mk(22, 6, (p) => { p(0, 0, 22, 6, '#1a0c06'); p(1, 1, 20, 5, '#2c160a'); p(2, 3, 18, 3, '#6a4a14'); p(4, 4, 14, 2, '#c8962a'); p(6, 4, 3, 1, '#fff0a0'); p(13, 5, 2, 1, '#fff0a0'); });
    return (ART[gi] = { body, lid, lidIn, inside });
  };
  // the light out of an opened chest: a warm haze welling up from its mouth, soft beams fanning up and swaying, a hot rim
  // along the opening and glints drifting up out of it (all 'lighter'; strength follows the lid, settling to a calm glow)
  const GLOW = [['255,226,150', '255,176,70'], ['226,236,255', '160,190,255'], ['255,214,120', '255,140,60']]; // wood / iron / red-gold
  const openGlow = (c, cx, y, S, open, gi) => {
    const tm = performance.now() / 1000, [hot, warm] = GLOW[gi] || GLOW[0], a = Math.min(1, open) * (0.9 + Math.sin(tm * 2.3) * 0.1), my = y - S; // (my: the mouth)
    c.save(); c.globalCompositeOperation = 'lighter';
    // the haze: a soft radial glow, taller than wide, sitting on the mouth
    const hz = c.createRadialGradient(cx, my, S, cx, my - 4 * S, 18 * S); hz.addColorStop(0, `rgba(${hot},${0.34 * a})`); hz.addColorStop(0.45, `rgba(${warm},${0.16 * a})`); hz.addColorStop(1, `rgba(${warm},0)`);
    c.fillStyle = hz; c.beginPath(); c.ellipse(cx, my - 4 * S, 18 * S, 15 * S, 0, 0, 7); c.fill();
    // the beams: five soft shafts fanning up from the mouth, each fading out as it rises, swaying a little
    for (let i = 0; i < 5; i++) { const ang = (i - 2) * 0.24 + Math.sin(tm * 0.9 + i * 1.7) * 0.05, len = (14 + ((i * 7) % 5)) * S, w0 = 2.2 * S, w1 = (4.4 + (i % 2) * 1.6) * S;
      const bx = cx + (i - 2) * 3.6 * S, tx = bx + Math.sin(ang) * len, ty = my - Math.cos(ang) * len, k = (0.55 + 0.45 * Math.sin(tm * 1.6 + i * 2.1)) * a;
      const g = c.createLinearGradient(bx, my, tx, ty); g.addColorStop(0, `rgba(${hot},${0.42 * k})`); g.addColorStop(0.6, `rgba(${warm},${0.14 * k})`); g.addColorStop(1, `rgba(${warm},0)`);
      c.fillStyle = g; c.beginPath(); c.moveTo(bx - w0 / 2, my); c.lineTo(tx - w1 / 2, ty); c.lineTo(tx + w1 / 2, ty); c.lineTo(bx + w0 / 2, my); c.closePath(); c.fill(); }
    // a hot rim along the opening
    c.fillStyle = `rgba(${hot},${0.55 * a})`; c.fillRect(Math.round(cx - 10 * S), Math.round(my - S), 20 * S, S); c.fillStyle = `rgba(255,255,235,${0.4 * a})`; c.fillRect(Math.round(cx - 7 * S), Math.round(my - S), 14 * S, Math.max(1, Math.round(S / 2)));
    // glints drifting up out of it, each a little cross that fades as it climbs
    for (let i = 0; i < 7; i++) { const ph = (tm * (0.35 + (i % 3) * 0.08) + i * 0.137) % 1, gx = Math.round(cx + ((i * 53) % 19 - 9) * S + Math.sin(tm * 2 + i) * S), gy = Math.round(my - 2 * S - ph * 16 * S), al = Math.sin(ph * Math.PI) * a;
      c.fillStyle = `rgba(255,248,210,${0.85 * al})`; const p = Math.max(1, Math.round(S / 2)); c.fillRect(gx, gy, p, p);
      if (i % 2 === 0) { c.fillStyle = `rgba(${hot},${0.5 * al})`; c.fillRect(gx - p, gy, p, p); c.fillRect(gx + p, gy, p, p); c.fillRect(gx, gy - p, p, p); c.fillRect(gx, gy + p, p, p); } }
    c.restore(); };
  // x, bottom y, scale (whole), how far the lid has swung back (0..1), jitter
  const drawChest = (c, gi, cx, by, S, open, jx) => {
    const A = chestArt(gi), x = Math.round(cx - 12 * S + (jx || 0)), y = Math.round(by - 12 * S);
    c.save(); c.imageSmoothingEnabled = false;
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(cx, by + S, 14 * S, 2.6 * S, 0, 0, 7); c.fill();
    if (open > 0) { c.drawImage(A.inside, x + S, y - 5 * S, 22 * S, 6 * S); // the lid swings up and back on its hinge: it rises and shows less and less of its face
      c.drawImage(A.body, x, y, 24 * S, 12 * S);
      if (open < 0.5) { const hk = 1 - open * 1.6; c.drawImage(A.lid, x, Math.round(y - 7 * S * hk), 24 * S, Math.max(S, Math.round(8 * S * hk))); } // swinging up...
      else { const k = (open - 0.5) * 2; c.drawImage(A.lidIn, x, Math.round(y - (1 + 6 * k) * S), 24 * S, Math.max(S, Math.round((1 + 6 * k) * S))); } // ...and back on its hinge: now its underside shows
      openGlow(c, cx, y, S, open, gi); }
    else { c.drawImage(A.body, x, y, 24 * S, 12 * S); c.drawImage(A.lid, x, y - 7 * S, 24 * S, 8 * S); }
    c.restore(); };
  G.drawTreasureChest = drawChest; // (the supply cache in ui.js opens the same chest)
  // the trove's heap of coins: a mound (behind the chests) and the front of its foot with the loose coins before it (front),
  // both painted once into canvases (a lumpy outline all round, a rounded foot spreading into scattered coins and little
  // stacks, a soft contact shadow, darker toward the ground; a goblet, a crown and a few gems poking out); only the glints
  // are live. Local frame: the heap's centre at (260, 70), its base line (where the side chests stand) at y 70.
  const COIN = ['#3e2604', '#5a3a08', '#7a4e0e', '#9a6414', '#b8801a', '#d49c22', '#ecb82c', '#ffd23a', '#ffe680', '#fff6c8'];
  let HOARD = null;
  const hoardArt = () => {
    if (HOARD) return HOARD;
    const mk = () => { const cv = document.createElement('canvas'); cv.width = 520; cv.height = 112; return cv; }, back = mk(), front = mk(), gb = back.getContext('2d'), gf = front.getContext('2d');
    const OX = 260, BY = 70, RX = 198, H0 = 42, R = G.Art.rng(4242), rr = (a, b) => a + R() * (b - a), glints = [];
    const lumps = [[-128, 24, 6], [-70, 18, -3], [-24, 28, 7], [36, 20, 5], [92, 26, -3], [140, 18, 5]];
    const topAt = (x) => { const u = Math.max(0, 1 - (x / RX) * (x / RX)); let hh = H0 * Math.pow(u, 0.85); for (const [m, wd, a] of lumps) hh += a * Math.exp(-((x - m) / wd) * ((x - m) / wd)) * u; return BY - hh; };
    const footAt = (x) => { const u = Math.max(0, 1 - (x / RX) * (x / RX)); return BY + 3 + 9 * Math.sqrt(u) + Math.sin(x * 0.071) * 2 + Math.sin(x * 0.19 + 1.3) * 1.4 + Math.sin(x * 0.43) * 0.8; }; // (a rounded, scalloped foot)
    const coin = (g, x, y, lv) => { lv = Math.max(0, Math.min(9, Math.round(lv))); x = Math.round(x); y = Math.round(y);
      g.fillStyle = COIN[Math.max(0, lv - 3)]; g.fillRect(x + 1, y + 1, 3, 1); g.fillStyle = COIN[lv]; g.fillRect(x, y, 5, 1); g.fillStyle = COIN[Math.min(9, lv + 1)]; g.fillRect(x + 1, y - 1, 3, 1); };
    const edgeCoin = (g, x, y, lv) => { x = Math.round(x); y = Math.round(y); g.fillStyle = COIN[Math.max(0, lv - 3)]; g.fillRect(x + 1, y - 3, 1, 4); g.fillStyle = COIN[lv]; g.fillRect(x, y - 3, 1, 4); g.fillStyle = COIN[Math.min(9, lv + 2)]; g.fillRect(x, y - 3, 1, 1); };
    // the contact shadow, soft, spreading past the foot
    for (const [rx, ry, a] of [[RX + 34, 17, 0.14], [RX + 18, 14, 0.16], [RX, 11, 0.18]]) { gb.fillStyle = `rgba(10,4,0,${a})`; gb.beginPath(); gb.ellipse(OX, BY + 8, rx, ry, 0, 0, 7); gb.fill(); }
    // the pile: staggered rows of coins, lighter up top and toward the light (upper left), darker down at the ground and out at the edges
    for (let y = Math.floor(BY - H0 - 10); y < BY + 16; y += 2) for (let x = -RX; x <= RX; x += 4) {
      const xx = x + ((y >> 1) % 2 ? 2 : 0) + (R() - 0.5) * 1.6, t = topAt(xx), f = footAt(xx) + (R() - 0.6) * 3; if (y < t + (R() < 0.5 ? 0 : 1) || y > f) continue;
      const hgt = (f - y) / Math.max(1, f - t), lv = 3.6 + hgt * 3.6 + (xx < 0 ? 0.6 : -0.2) * (1 - Math.abs(xx) / RX) - Math.pow(Math.abs(xx) / RX, 2) * 1.8 - (y > BY + 2 ? 1.2 : 0) - (y > f - 3 ? 1.3 : 0) + (R() - 0.5) * 1.6; // (and the very foot of it, in the heap's own shadow)
      coin(y > BY - 6 ? gf : gb, OX + xx - 2, y, lv); if (y > BY - 6 && y < BY - 3) coin(gb, OX + xx - 2, y, lv); // (the foot goes in front, over the chests' feet)
      if (y < t + 4 && R() < 0.08 && Math.abs(xx) < RX - 20 && !(Math.abs(Math.abs(xx) - 150) < 40) && !(Math.abs(xx) < 40)) glints.push([OX + xx, y]);
    }
    // the ragged skyline: coins standing on edge and tilted along the top
    for (let x = -RX + 10; x < RX - 10; x += rr(3, 7)) { const t = topAt(x); if (R() < 0.45) edgeCoin(gb, OX + x, t + 1, 6 + R() * 3); else coin(gb, OX + x - 2, t - 0.5, 7 + R() * 2); }
    // loose coins and little stacks spilt beyond the foot (behind or in front of the base line)
    for (let i = 0; i < 70; i++) { const sx = R() < 0.5 ? -1 : 1, x = sx * rr(RX * 0.35, RX + 36), y = Math.max(footAt(x) + rr(1, 9), BY - 2 + rr(0, 4)) + (Math.abs(x) > RX ? rr(-6, 6) : 0), g = y > BY - 4 ? gf : gb, r = R();
      if (r < 0.62) coin(g, OX + x, y, 4 + R() * 3); else if (r < 0.82) edgeCoin(g, OX + x, y, 5 + R() * 3); else { const n = 2 + ((R() * 3) | 0); for (let k = 0; k < n; k++) coin(g, OX + x, y - k * 2, 4 + k + R()); } }
    // things poking out of it: gems, a goblet, a crown
    const gem = (x, y, c) => { gb.fillStyle = '#1a0c08'; gb.fillRect(x - 1, y - 1, 5, 5); gb.fillStyle = c; gb.fillRect(x, y, 3, 3); gb.fillStyle = G.Art.shade(c, -0.35); gb.fillRect(x + 1, y + 2, 2, 1); gb.fillStyle = '#ffffff'; gb.fillRect(x, y, 1, 1); };
    for (const [x, c] of [[-150, '#ff3d5e'], [-46, '#3d8bff'], [18, '#4cc05a'], [118, '#c05aff'], [-102, '#3dd8e8']]) { const y = Math.round(topAt(x) + rr(4, 9)); gem(OX + x, y, c); }
    { const x = OX - 96, y = Math.round(topAt(-94)) - 7; gb.fillStyle = '#5a3a08'; gb.fillRect(x - 1, y - 1, 9, 2); gb.fillStyle = '#e0a826'; gb.fillRect(x, y, 7, 4); gb.fillStyle = '#ffe27a'; gb.fillRect(x + 1, y, 2, 3); gb.fillStyle = '#b8801a'; gb.fillRect(x + 2, y + 4, 3, 3); gb.fillRect(x + 1, y + 7, 5, 1); gb.fillStyle = '#ff3d5e'; gb.fillRect(x + 3, y + 1, 1, 1); } // a goblet, tipped in
    { const x = OX + 64, y = Math.round(topAt(68)) - 4; gb.fillStyle = '#7a4e0e'; gb.fillRect(x - 1, y - 1, 13, 7); gb.fillStyle = '#ecb82c'; gb.fillRect(x, y + 1, 11, 4); for (let k = 0; k < 4; k++) { gb.fillStyle = '#ffd23a'; gb.fillRect(x + k * 3, y - 2, 2, 3); } gb.fillStyle = '#fff6c8'; gb.fillRect(x + 1, y + 1, 9, 1); gb.fillStyle = '#ff3d5e'; gb.fillRect(x + 5, y + 2, 2, 2); } // a crown, askew
    return (HOARD = { back, front, glints });
  };
  const drawHoard = (c, cx, y, t, front) => {
    const A = hoardArt(); c.save(); c.imageSmoothingEnabled = false; c.drawImage(front ? A.front : A.back, Math.round(cx) - 260, Math.round(y) - 70);
    if (!front) for (let i = 0; i < A.glints.length; i++) { const p = Math.sin(t * 2.1 + i * 2.39); if (p < 0.94) continue; const [gx, gy] = A.glints[i], x = Math.round(cx) - 260 + gx, yy = Math.round(y) - 70 + gy, a = (p - 0.94) / 0.06;
      c.globalAlpha = a; c.fillStyle = '#ffffff'; c.fillRect(x, yy - 2, 1, 5); c.fillRect(x - 2, yy, 5, 1); }
    c.restore();
  };

  // ---------- the treasure screen ----------
  G.TreasureScene = (node) => {
    const s = RN.s; node = node || nodeOf(s.node);
    if (!node || (node.type !== 'trove' && node.type !== 'chest')) return G.MapScene();
    let t = here(); if (!t) { t = s.treasure = roll(node); RN.save(); }
    if (t.phase === 'fight') return G.BattleScene('mimic', node.col);
    if (t.phase === 'loot') return hoardScene();
    G.townMusic(); G.onSell = null; G.handSel = null;
    const trove = t.kind === 'trove', n = trove ? 3 : 1, ot = [], sel = {}; let spring = null, left = false;
    for (let i = 0; i < n; i++) ot[i] = t.open[i] ? 9 : 0;
    const leave = () => { if (left) return; left = true; delete s.treasure; G.handSel = null; RN.save(); G.go(G.MapScene()); };
    const pay = (i) => { // a chest's prize: gold and gems the moment it opens; cards wait to be taken
      const P = t.prizes[i]; if (!P || P.paid) return; P.paid = true;
      if (P.type === 'gold') { s.money += P.amount; G.Sfx.play('coin'); setTimeout(() => G.Sfx.play('cashTotal'), 260); }
      if (P.type === 'gem') { s.gems.push(P.rarity); setTimeout(() => G.Sfx.play('gem'), 200); }
      if (P.extra) s.money += P.extra;
    };
    const open = (i) => {
      if (spring || t.open[i]) return;
      if (t.trap) { spring = { t: 0, from: i }; t.phase = 'fight'; RN.save(); G.Sfx.play('pack'); return; } // it was never treasure (saved: Continue goes straight to the fight)
      t.open[i] = true; ot[i] = 0; G.Sfx.play('pack'); pay(i); RN.save();
    };
    const full = (P) => P && P.type === 'cards' && !P.taken && P.cards.every((cd) => !['ok', 'merge'].includes(RN.canAdd(cd)));
    const allDone = () => t.prizes.every((P, i) => t.open[i] && (P.type !== 'cards' || P.taken));
    // layout: one chest centred, or a trove of three on a heap of coins (back one up top)
    const spots = trove ? [[-150, 150], [150, 150], [0, 120]] : [[0, 140]]; // a trove: two chests on the heap, the gilded one up on top
    return {
      update(dt) { for (let i = 0; i < n; i++) ot[i] += dt; if (spring) spring.t += dt; },
      draw(c, tm) {
        G.treasureBackdrop(c, tm, t.kind); // (its own nook / hoard chamber, dressed for the land)
        const gr = c.createRadialGradient(G.W / 2, G.H / 2 - 20, 5, G.W / 2, G.H / 2 - 20, 300); gr.addColorStop(0, `rgba(255,205,110,${trove ? 0.16 : 0.1})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
        G.midBlock(c, () => this.body(c, tm));
        const picking = t.prizes.find((P, i) => t.open[i] && full(P)); if (picking && !spring) G.drawHandStrip(c, tm, G.H - 78, { noGems: true }); // a full hand can sell a card to make room
      },
      body(c, tm) {
        const cx = G.W / 2;
        if (spring) return springBody(c, tm, cx);
        G.txt(c, NAME[t.kind], cx, 24, '#ffd23a', 20, 'center', true, true);
        G.txt(c, trove ? 'A heap of chests, half-buried in coin. Open them one by one.' : 'A chest, tucked away in a hidden hollow.', cx, 44, '#e8d8b8', 11, 'center');
        if (trove) drawHoard(c, cx, 152, tm); // the trove's heap of coin
        for (let i = 0; i < n; i++) {
          const [dx, by] = spots[i], x = cx + dx, S = trove ? 3 : 4, im = trove ? i : 0;
          const o = t.open[i], twitch = !o && t.trap && Math.sin(tm * 1.3 + i * 2.1) > 0.985 ? -3 : 0; // the only tell: now and then a lid twitches
          drawChest(c, im, x, by + twitch, S, o ? Math.min(1, ot[i] * 3) : 0, !o ? Math.sin(tm * 8 + i) * 0.8 : 0);
          if (trove && i === n - 1) drawHoard(c, cx, 152, tm, true); // (after the last chest: the loose coins lie over their feet)
          if (!o) { G.hit(x - 13 * S, by - 20 * S, 26 * S, 21 * S, { label: trove ? 'Open chest ' + (i + 1) : 'Open chest', click: () => open(i) }); continue; }
        }
        // the prizes go on top of everything: every chest and the coins spilled over their feet (cards were left under the gold)
        for (let i = 0; i < n; i++) { if (!t.open[i]) continue; const [dx, by] = spots[i]; prizeBody(c, tm, i, cx + dx, by + 16); }
        if (!t.open.some(Boolean)) G.txt(c, trove ? 'Tap a chest to open it' : 'Tap to open', cx, 172, '#ffd23a', 13, 'center');
        const picking = t.prizes.some((P, i) => t.open[i] && full(P)); // (the hand strip is up: Leave moves to the top corner, out of everyone's way)
        if (picking) G.button(c, allDone() ? 'Onward' : 'Leave', G.W - 118, 8, 106, 26, allDone() ? '#3d8b4a' : '#7a4a3a', leave, { size: 13 });
        else G.button(c, allDone() ? 'Onward' : 'Leave', cx - 55, 292, 110, 26, allDone() ? '#3d8b4a' : '#7a4a3a', leave, { size: 13 }); // (well clear of a prize's Take button)
      },
    };
    function prizeBody(c, tm, i, x, y) {
      const P = t.prizes[i], age = ot[i];
      if (age < 1.1) for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k - 4.5) * 0.22, d = age * 60 * (0.6 + (k % 3) * 0.2); c.globalAlpha = Math.max(0, 1 - age / 1.1); c.fillStyle = k % 2 ? '#ffd23a' : '#fff4dc'; c.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y - 70 + Math.sin(a) * d), 2, 2); c.globalAlpha = 1; }
      if (P.type === 'gold') { c.drawImage(G.icons.coin, x - 34, y - 2, 20, 20); G.txt(c, `+$${P.amount}`, x - 10, y + 8, '#ffd23a', 16, 'left', true, true); return; }
      if (P.type === 'gem') { const gi = G.gemInfo(P.rarity); G.drawGem(c, P.rarity, x - 13, y - 4, 26, tm); G.hit(x - 14, y - 5, 28, 28, { info: { item: { type: 'gem', rarity: P.rarity } } });
        G.txt(c, gi.name, x, y + 30, gi.color, 11, 'center', true, true); if (P.extra) G.txt(c, `+$${P.extra}`, x, y + 44, '#ffd23a', 10, 'center'); return; }
      // cards: pick one (or leave them)
      if (P.taken) { G.txt(c, 'Recruited!', x, y + 8, '#7dff8a', 12, 'center', true, true); return; }
      const cw = 58, chh = 80, gap = 6, x0 = x - (P.cards.length * (cw + gap) - gap) / 2;
      P.cards.forEach((cd, k) => { const cx = x0 + k * (cw + gap), cy = y - 6; G.drawCardFx(c, cd, cx, cy, cw, chh, { time: tm, sel: sel[i] === k });
        G.hit(cx, cy, cw, chh, { info: cd, click: () => { sel[i] = sel[i] === k ? null : k; G.Sfx.play('cardSelect'); } }); });
      if (sel[i] != null) G.button(c, 'Take', x - 34, y + chh + 5, 68, 22, '#3d8b4a', () => { const cd = P.cards[sel[i]], r = RN.addCard(cd); if (!r.ok) { G.toast(r.msg + ' — sell a card below to make room', '#ff7a7a'); G.Sfx.play('deny'); return; }
        P.taken = true; G.Sfx.play(r.merged ? 'tierup' : 'buy'); if (r.merged) G.toast(`${G.cardDef(r.merged).name} evolved to Tier ${r.merged.tier}!`, '#ffd23a'); RN.save(); }, { size: 11 });
      else if (P.extra) G.txt(c, `+$${P.extra}`, x, y + chh + 8, '#ffd23a', 10, 'center');
    }
    // it was a trap: the chests shudder... and spring to life
    function springBody(c, tm, cx) {
      const r = spring.t, swarm = trove;
      G.txt(c, NAME[t.kind], cx, 24, '#fff', 20, 'center', true, true);
      if (r < 0.45) { // shudder
        if (trove) drawHoard(c, cx, 152, tm);
        for (let i = 0; i < n; i++) { const [dx, by] = spots[i], S = trove ? 3 : 4; drawChest(c, trove ? i : 0, cx + dx, by + Math.cos(tm * 55 + i) * 1.5, S, 0, Math.sin(tm * 70 + i) * 3); }
        if (trove) drawHoard(c, cx, 152, tm, true);
        if (!spring.growl) { spring.growl = true; G.Sfx.play('thud'); }
        G.txt(c, '...', cx, 206, '#ffd23a', 16, 'center', true, true); return;
      }
      if (!spring.snap) { spring.snap = true; G.Sfx.play('roar'); G.Sfx.play('splat'); }
      const st = s.stage, pop = 1 + Math.max(0, 0.25 - (r - 0.45)) * 1.6, bite = r > 0.95 && ((r - 0.95) * 3.2) % 1 > 0.7;
      const drawM = (id, tier, x, y, z) => { const S = G.Art.sprite(G.UNITS[id].sprite, tier), f = (bite ? S.atk[1] : S.atk[0]) || S.walk[0]; c.save(); c.imageSmoothingEnabled = false; c.translate(x, y); c.scale(z * pop, z * pop); c.drawImage(f.c, -f.ax, -f.ay); c.restore(); };
      const tier = G.Mimic.tier(st);
      if (swarm) { for (const [dx, by, id, z] of [[-150, 196, 'mimicling', 2.2], [150, 196, 'mimicling', 2.2], [-104, 168, G.Mimic.alphaId(st), 2], [104, 168, G.Mimic.alphaId(st), 2], [-40, 206, 'mimicling', 2.4], [40, 206, 'mimicling', 2.4], [0, 150, G.Mimic.alphaId(st), 2.3]]) drawM(id, Math.min(3, tier), cx + dx, by, z); }
      else { const S = G.Art.sprite(G.UNITS[G.Mimic.loneId(st)].sprite, tier), f = S.atk[0] || S.walk[0]; drawM(G.Mimic.loneId(st), tier, cx, 172, Math.max(1, 112 / Math.max(10, f.h))); }
      if (r < 0.78) { c.fillStyle = `rgba(255,255,255,${Math.max(0, 1 - (r - 0.45) / 0.33) * 0.85})`; c.fillRect(0, 0, G.W, G.H); }
      for (let i = 0; i < (swarm ? 24 : 14); i++) { const a = i * 0.45 + 0.3, d = (r - 0.45) * 160; if (d > 0 && d < 140) { c.fillStyle = i % 3 ? '#ffd23a' : '#c89a3a'; c.fillRect(cx + Math.cos(a) * d - 2, 120 - Math.sin(a) * d * 0.7 + d * d * 0.004, 4, 4); } } // coins scatter
      const sc = 1 + Math.max(0, 0.2 - (r - 0.45)) * 3;
      c.save(); c.translate(cx, 238); c.scale(sc, sc); G.txt(c, swarm ? 'MIMIC SWARM!' : "IT'S A MIMIC!", 0, 0, '#ff4a4a', 26, 'center', true, true); c.restore();
      G.txt(c, swarm ? 'The whole trove was a nest. Beat them all to claim the hoard' : 'A big one. Defeat it to claim its hoard', cx, 262, '#ffd8a0', 12, 'center');
      if (r > 1.75 && !spring.went) { spring.went = true; G.go(G.BattleScene('mimic', node.col)); }
    }
  };

  // ---------- the hoard after a won mimic fight ----------
  function hoardScene() {
    const s = RN.s, t = here();
    if (!t || !t.hoard) return G.MapScene();
    const H = t.hoard, swarm = t.kind === 'trove', relic = H.relic && !s.relics.includes(H.relic) ? H.relic : null, gems = relic ? H.gems.slice(1) : H.gems.slice(0);
    if (!t.paid) { t.paid = true; s.money += H.gold; if (relic) { s.relics.push(relic); if (RN.gotRelic) RN.gotRelic(relic); } for (const g of gems) s.gems.push(g); RN.save(); }
    G.townMusic(); G.handSel = null;
    let pick = null, left = false;
    const back = () => { if (left) return; left = true; delete s.treasure; RN.save(); G.go(G.MapScene()); };
    return {
      draw(c, tm) {
        G.treasureBackdrop(c, tm, t.kind); // (the same place the chests stood in)
        const gr = c.createRadialGradient(G.W / 2, G.H / 2 - 40, 5, G.W / 2, G.H / 2 - 40, 300); gr.addColorStop(0, 'rgba(255,200,90,0.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
        G.midBlock(c, () => this.body(c, tm));
        if (!t.taken && H.cards.every((cd) => !['ok', 'merge'].includes(RN.canAdd(cd)))) G.drawHandStrip(c, tm, G.H - 78, { noGems: true });
      },
      body(c, tm) {
        const cx = G.W / 2;
        G.txt(c, swarm ? "The Swarm's Hoard" : "The Mimic's Hoard", cx, 24, '#ffd23a', 20, 'center', true, true);
        G.txt(c, swarm ? 'A whole nest of mimics, and everything they ever swallowed' : 'Far richer than any supply cache', cx, 44, '#e8d8b8', 11, 'center');
        const items = [['gold']].concat(relic ? [['relic', relic]] : []).concat(gems.map((g) => ['gem', g])), bw = 132, gap = 8, x0 = cx - (items.length * (bw + gap) - gap) / 2, by = 58;
        items.forEach(([k, v], i) => { const x = x0 + i * (bw + gap); G.panel(c, x, by, bw, 50, '#1a1220');
          if (k === 'gold') { c.drawImage(G.icons.coin, x + 8, by + 9, 32, 32); G.txt(c, `+$${H.gold}`, x + 48, by + 19, '#ffd23a', 17, 'left', true, true); G.txt(c, 'gold', x + 48, by + 37, '#cfc6d8', 9, 'left'); }
          else if (k === 'relic') { const R = G.RELICS[v]; c.drawImage(G.icons[R.icon], x + 8, by + 9, 32, 32); G.txt(c, R.name, x + 46, by + 19, '#ffc531', 11, 'left', true); G.txt(c, 'Relic', x + 46, by + 36, '#cfc6d8', 9, 'left'); G.hit(x, by, bw, 50, { info: { relic: v } }); }
          else { const gi = G.gemInfo(v); G.drawGem(c, v, x + 10, by + 11, 28, tm); G.txt(c, gi.name, x + 46, by + 19, gi.color, 11, 'left', true); G.txt(c, 'Gemstone', x + 46, by + 36, '#cfc6d8', 9, 'left'); G.hit(x, by, bw, 50, { info: { item: { type: 'gem', rarity: v } } }); } });
        if (!t.taken) {
          G.txt(c, 'Something still squirms in its belly: take one', cx, 126, '#e0d8ea', 12, 'center');
          const cw = 72, k = H.cards.length, gx = cx - (k * 84) / 2;
          H.cards.forEach((cd, i) => { const x = gx + i * 84 + 6, y = 138; G.drawCardFx(c, cd, x, y, cw, 100, { time: tm, sel: pick === cd, halo: G.RAR[G.cardDef(cd).rarity].idx >= 3 ? G.RAR[G.cardDef(cd).rarity].color : null });
            G.hit(x, y, cw, 100, { info: cd, click: () => { pick = pick === cd ? null : cd; G.Sfx.play('cardSelect'); } });
            if (pick === cd) G.button(c, 'Take', x + 6, y + 106, 60, 22, '#3d8b4a', () => { const r = RN.addCard(cd); if (!r.ok) { G.toast(r.msg + ' — sell a card below to make room', '#ff7a7a'); G.Sfx.play('deny'); return; }
              t.taken = true; G.Sfx.play(r.merged ? 'tierup' : 'buy'); RN.save(); back(); }, { size: 12 }); });
        }
        const strip = !t.taken && H.cards.every((cd) => !['ok', 'merge'].includes(RN.canAdd(cd))); // (the hand strip is up: Onward goes beside the cards)
        if (strip) G.button(c, 'Onward', cx + (H.cards.length * 84) / 2 + 12, 176, 92, 24, '#7a4a3a', back, { size: 12 }); else G.button(c, 'Onward', cx - 50, 294, 100, 26, '#7a4a3a', back, { size: 12 }); // (well below the Take button)
      },
    };
  }

  // a treasure fight reads as one: coins and a few gems spilled across the mimics' side of the field
  { const Battle0 = G.Battle; G.Battle = (cfg) => { const B = Battle0(cfg), m = !(cfg && cfg.ship) && G.Treasure.fightMode(); if (!m) return B;
      let r = ((cfg && cfg.seed) | 0) * 9301 + 49297; const R = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; };
      const W = (cfg && cfg.w) || 640, H = (cfg && cfg.h) || 272, bits = [];
      for (let i = 0; i < (m === 'swarm' ? 34 : 20); i++) bits.push({ x: W * (0.6 + R() * 0.32), y: H * (0.14 + R() * 0.74), g: R() < 0.1 ? ['#ff3d5e', '#3d8bff', '#4cc05a', '#c05aff'][(R() * 4) | 0] : null, ph: R() * 6 });
      (B.groundFx = B.groundFx || []).push({ draw(c, bt) { for (const o of bits) { const x = Math.round(o.x), y = Math.round(o.y);
        if (o.g) { c.fillStyle = '#1a0c08'; c.fillRect(x - 1, y - 2, 4, 4); c.fillStyle = o.g; c.fillRect(x, y - 1, 2, 2); }
        else { c.fillStyle = '#8a5a10'; c.fillRect(x, y + 1, 4, 1); c.fillStyle = '#f0c030'; c.fillRect(x, y - 1, 4, 2); c.fillStyle = '#fff0a0'; c.fillRect(x + 1, y - 1, 1, 1); }
        if (Math.sin(bt * 2.2 + o.ph) > 0.97) { c.fillStyle = '#ffffff'; c.fillRect(x + 1, y - 3, 1, 1); } } } });
      return B; }; }

  // Continue lands back at the treasure: unopened chests, the mimic fight, or the hoard
  const resume0 = G.resume;
  G.resume = () => { const s = RN.s, t = s && !s.voyage ? here() : null, n = t && nodeOf(t.node);
    if (t && n && (n.type === 'trove' || n.type === 'chest')) { s.inBattle = null; G.go(G.TreasureScene(n)); return; }
    resume0(); };
})();
