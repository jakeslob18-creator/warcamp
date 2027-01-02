// ===== WARCAMP — treasure on the road: Treasure Troves and Treasure Chests (map nodes) =====
// A Treasure Chest is one chest: usually a modest prize, but about 3 in 20 are a single, stronger mimic. A Treasure Trove is
// a heap of three chests: usually three prizes, but about 1 in 5 is a nest: all three are mimics, and spring at you together.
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
    if (!ENV || ENV.k !== k) { let T = null; try { T = G.Terrain(st, 7919 + ((RN.s && RN.s.seed) | 0) * 13 + String(key || '').length * 101 + G.landOf(st) * 17, { w: G.W, h: G.H, noCamp: true, open: true }); } catch (e) { T = null; } ENV = { k, T }; }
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
    { r: ['#150d10', '#33252a', '#5c4a4f'], f: ['#170e11', '#35262a', '#54424a'], L: [255, 104, 44], trim: '#ff4a20', mason: 0, dress: ['stalactites', 'lava', 'chains', 'bones', 'embers', 'weapons'] }, // (a hollow in the black rock of the last waste: no masonry out here, js/lands/brimstone.js)
  ];
  const hsh = (x, y, s) => { let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1013904223)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const vnz = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hsh(xi, yi, s), b = hsh(xi + 1, yi, s), c = hsh(xi, yi + 1, s), d = hsh(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const vor = (x, y, cs, s) => { const gx = Math.floor(x / cs), gy = Math.floor(y / cs); let d1 = 1e9, d2 = 1e9, id = 0, px = 0, py = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = gx + i, Y = gy + j, qx = (X + 0.15 + hsh(X, Y, s) * 0.7) * cs, qy = (Y + 0.15 + hsh(X, Y, s + 1) * 0.7) * cs, d = (qx - x) * (qx - x) + (qy - y) * (qy - y);
      if (d < d1) { d2 = d1; d1 = d; id = hsh(X, Y, s + 2); px = qx; py = qy; } else if (d < d2) d2 = d; }
    return { e: Math.sqrt(d2) - Math.sqrt(d1), id, dx: x - px, dy: y - py }; };
  const ramp = (P, v) => { v = Math.max(0, Math.min(1, v)); const a = v < 0.5 ? P[0] : P[1], b = v < 0.5 ? P[1] : P[2], k = v < 0.5 ? v * 2 : v * 2 - 1; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  const BGC = {}, DN = 56; // (DN: how far down its 360-tall block the chests stand, and the wall and floor behind them with them: js/ui.js G.sceneDrop)
  const buildBG = (kind, st) => {
    const W = G.W, H = G.H, w = Math.ceil(W / 2) + 1, h = Math.ceil(H / 2) + 1, oy = (Math.max(0, Math.round((H - 360) / 2)) + DN) / 2; // (half-res; oy: the 360-tall layout's top, and DN)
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
      const hx = cx + Math.min(w / 2 - 14, 112) - 4, hy = hzAt(hx) + 4; g.fillStyle = '#5a3a20'; g.beginPath(); g.arc(hx, hy, 6, 0, 7); g.fill(); g.strokeStyle = '#8a8e98'; g.lineWidth = 1; g.stroke(); px(hx - 1, hy - 1, 2, 2, '#c8ccd4'); } // (no board's seam across it: user, 31 Dec)
    return { cv, oy: oy * 2, torches: trove ? [[cx - pil, oy + 30], [cx + pil, oy + 30]].map(([x, y]) => [x * 2, y * 2]) : [], shaft: trove ? null : [cx * 2, (oy + 78) * 2],
      sparks: has('embers') || has('lava'), light: LC };
  };
  G.treasureBackdrop = (c, tm, kind, up = 0) => { // (up: how far it has slid up with its chest, px)
    const st = G.landOf(Math.min(G.BIOMES.length - 1, (RN.s && RN.s.stage) | 0)), k = `${kind}:${st}:${G.W}x${G.H}`;
    let B = BGC[k]; if (!B) { for (const kk in BGC) delete BGC[kk]; try { B = BGC[k] = buildBG(kind, st); } catch (e) { B = null; } }
    if (!B) { G.envBackdrop(c, tm, 'treasure'); return; }
    c.save(); c.translate(0, -up); c.imageSmoothingEnabled = false; c.drawImage(B.cv, 0, 0, B.cv.width * 2, B.cv.height * 2);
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
  G.placeTreasure = (nodes, edges, least = 0) => { // (least: at least so many)
    const R = rngFor('treasure-map'), x = R(); let n = 0; { let a = 0; for (const [k, p] of T.perMap) { a += p; if (x < a) { n = k; break; } } } n = Math.max(n, least);
    const near = (a, b) => edges.some(([p, q]) => (p === a.id && q === b.id) || (p === b.id && q === a.id));
    let cand = nodes.filter((nd) => nd.col >= T.cols[0] && nd.col <= T.cols[1] && !nd.fixed && (nd.type === 'battle' || nd.type === 'event'));
    const put = [];
    for (let i = 0; i < n && cand.length; i++) {
      const ok = cand.filter((nd) => !put.some((o) => o.col === nd.col || near(o, nd))); if (!ok.length) break;
      const nd = ok[Math.floor(R() * ok.length)]; nd.type = 'chest'; put.push(nd); // (one 'treasure' node; trove or lone chest is only found out on arrival) cand = cand.filter((o) => o !== nd);
    }
  };

  // ---------- what a node holds: rolled once per node ----------
  const rollRar = (R, mode) => { const w = RN.rarityOdds(mode), tot = w.reduce((a, b) => a + b, 0); let y = R() * tot; for (let i = 0; i < w.length; i++) { if (y < w[i]) return G.RARITIES[i].id; y -= w[i]; } return 'common'; };
  const rollUnits = (R, n, mode) => { const out = []; let g = 0;
    while (out.length < n && g++ < 60) { const cd = RN.foundUnit(R, { mode }); if (!out.some((o) => o.id === cd.id)) out.push(cd); }
    return out; };
  const rollSpells = (R, n) => { const out = []; let g = 0; while (out.length < n && g++ < 60) { const r = rollRar(R, 'special'), pool = Object.values(G.SPELLS).filter((d) => d.rarity === r), d = pool[Math.floor(R() * pool.length)]; if (d && !out.some((o) => o.id === d.id)) out.push({ id: d.id, kind: 'spell', tier: 1 }); } return out; };
  function roll(node) {
    const s = RN.s, R = rngFor('treasure:' + node.id), kind = node.type === 'trove' ? 'trove' : R() < T.trove ? 'trove' : 'chest', w = world(), st = s.stage | 0, map = RN.has('treasuremap'); // (older saves may hold a 'trove' node)
    const t = { node: node.id, stage: st, kind, trap: R() < (RN.luck ? RN.luck(T.trap[kind], false) : T.trap[kind]), phase: 'closed', open: [], prizes: [], taken: false, paid: false };
    if (kind === 'chest') { // one modest prize
      const x = R();
      if (x < 0.48) t.prizes.push({ type: 'gold', amount: 8 + Math.floor(R() * 6) + 2 * w + (map ? 6 : 0) });
      else if (x < 0.48 + G.GEMS.chest) t.prizes.push({ type: 'gem', rarity: G.rollGem('found', R), extra: map ? 4 : 0 });
      else t.prizes.push({ type: 'cards', cards: rollUnits(R, 2), extra: map ? 4 : 0 });
    } else { // a trove: three chests, three prizes
      t.prizes.push({ type: 'gold', amount: 14 + Math.floor(R() * 9) + 3 * w + (map ? 6 : 0) });
      if (R() < G.GEMS.trove) t.prizes.push({ type: 'gem', rarity: G.rollGem('trove', R) }); else t.prizes.push({ type: 'cards', cards: G.chal('spells') ? rollUnits(R, 3) : rollSpells(R, 3) }); // (a gem, or more often old scrolls: a spell to learn)
      t.prizes.push({ type: 'cards', cards: rollUnits(R, 3, 'special') });
      for (let i = 2; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [t.prizes[i], t.prizes[j]] = [t.prizes[j], t.prizes[i]]; } // which chest holds what
    }
    // the hoard, if it bites: a lone mimic's holds about the gold of a trove's chest (above), a swarm's some two thirds more, plus a gem and a 4th card (v0.9.80: both about 30% less than before)
    const swarm = kind === 'trove', rid = RN.pickRelic([], R), relics = rid ? [rid] : [], gemR = () => G.rollGem('hoard', R);
    t.hoard = { gold: (swarm ? 28 + Math.floor(R() * 9) + 3 * st : 14 + Math.floor(R() * 9) + 2 * st) + (map ? 8 : 0), // a swarm's purse never comes up short of a lone mimic's relic: relics.length ? relics[Math.floor(R() * relics.length)] : null,
      gems: swarm ? [gemR(), gemR()] : [gemR()], cards: rollUnits(R, swarm ? 4 : 3, 'special') }; // (the first gem stands in for the relic once you own them all)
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
    // shared chest art for other chest screens (e.g. the fortress strongbox): drawChest(c, look 0 wood | 1 iron | 2 red-gold, centre x, bottom y, scale (its width / 24), lid open 0..1, x jitter)
    drawChest: (c, gi, cx, by, S, open, jx, gem, cards) => drawChest(c, gi, cx, by, S, open, jx, gem, cards),
    roll, // (tests)
  };

  // ---------- art: map icons, and the chests on the treasure screen ----------
  { const mk0 = G.makeIcons; G.makeIcons = () => { mk0(); const A = G.Art;
      // every chest icon is the chest of the treasure screens itself (paintChest, below) on a patch of shade: the chest fished up from the sea (js/sea.js)
      const pic = () => { const [c, g] = A.canvas(38, 38), q = chestArt(0, 1.5), y = 33 - q.body.height; g.fillStyle = 'rgba(14,8,6,0.5)'; g.fillRect(3, 32, 34, 3); g.fillRect(6, 35, 27, 1); g.drawImage(q.body, 1, y); g.drawImage(q.lid, 1, y - q.LY); return c; };
      G.lazy(G.icons, 'chest', pic); G.lazy(G.icons, 'lonechest', () => A.icon('lonechest')); // (each made on first use: G.lazy. The map's own is a plain one, 16 x 16 like the other marks there: js/art.js icon)
    }; }
  // the chests on the treasure screens
  const ART = [], INK = '#1a0c08';
  const mix2 = (a, b, t) => { const A = hexRGB(a), B = hexRGB(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  // g: the grain. 2: 48 x 38 px shut (every chest on a screen, and the lone mimic); 1.5: 36 x 29 (the trove's mimics on the field:
  // js/mimic.js); 1: 24 x 19 (the mimiclings)
  const chestArt = (gi, g = 1) => {
    const id = gi + '|' + g; if (ART[id]) return ART[id];
    return (ART[id] = typeof gi === 'string' ? G.EvRoads.chest(gi, g, paintChest) : paintChest(gi, g)); // (a name: the chest of a land, js/eventart_cache.js)
  };
  // the chests of the treasure, supply-cache, strongbox and mimic screens, and the mimics on the field: drawn once each, by one hand
  // at three sizes (LAY), lit from the upper left. Everything has its place on a 24 x 19 grid, so the bands, the lock and the
  // stones sit alike at every size (the smallest does without rings, knots and nails)
  const RAMP = [ // wood: deep .. lit; metal: deep .. lit; the lock's; lining: dark, mid, lit; the wood's tarnish
    { w: ['#2a160a', '#442810', '#5e3a18', '#744a20', '#8a5a2a', '#a06c36', '#b98448', '#d2a266'], m: ['#23252c', '#41444d', '#5c606a', '#7c818c', '#a2a7b2', '#cdd2da', '#f2f5f8'], k: ['#4a2e0a', '#805a18', '#b08428', '#e0b040', '#f4d474', '#fff2b8'], l: ['#241a12', '#3e2e1e', '#5a4530'], rust: '#7a4a2a' },
    { w: ['#15131a', '#25222c', '#36323e', '#443f4e', '#544e60', '#676074', '#807890', '#a099ae'], m: ['#2c3038', '#4e535e', '#737985', '#98a0ab', '#bdc4ce', '#dfe4ea', '#ffffff'], k: ['#33363e', '#5e636e', '#8c929e', '#bcc2cc', '#dde2e8', '#ffffff'], l: ['#121a30', '#1e2c4e', '#30447a'], rust: '#5a5058' },
    { w: ['#260a08', '#40140e', '#5a2016', '#722c20', '#8a3a2a', '#a34c38', '#bf684e', '#da8c6c'], m: ['#4a2a06', '#7e5412', '#b07c20', '#d8a436', '#f0c654', '#ffe48a', '#fff8d0'], k: ['#5a3608', '#946016', '#cc9026', '#ffc832', '#ffe27a', '#fff8cc'], l: ['#2a0a26', '#4a1240', '#722060'], rust: '#a06a1a', gems: ['#ff3d5e', '#3d8bff', '#3cc05a'] } ];
  const LAY = { 2: { BW: 48, BH: 24, LH: 16, LY: 14, band: [6, 38], bw: 4, lk: 20, lw: 8, lh: 11, seam: [8, 16], base: 20, st: [14, 34], sy: 13, sr: 3, lseam: [6, 10], lip: 12, dome: [6, 4, 2, 1, 1, 0], joint: [33, -9, 26], ring: [15, 32], g: 2 },
    1.5: { BW: 36, BH: 18, LH: 12, LY: 11, band: [5, 28], bw: 3, lk: 15, lw: 6, lh: 8, seam: [6, 12], base: 15, st: [10, 26], sy: 9.5, sr: 2, lseam: [5, 8], lip: 9, dome: [4, 2, 1, 1, 0], joint: [26, -9, 19], ring: [11, 24], g: 1.5 },
    1: { BW: 24, BH: 12, LH: 8, LY: 7, band: [3, 19], bw: 2, lk: 10, lw: 4, lh: 4, seam: [4, 8], base: 10, st: [7, 17], sy: 7, sr: 1, lseam: [3, 5], lip: 6, dome: [2, 1, 0], joint: [17, -9, 13], ring: [], g: 1 } };
  const paintChest = (gi, g, own) => { // (own: other wood and metal than the three there are)
    const Z = LAY[g], C = own || RAMP[gi], big = g === 2, tiny = g === 1, { BW, BH, LH } = Z, S0 = 41 + gi * 17, last = (r) => r.length - 1;
    const sheet = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d', { willReadFrequently: true }); fn((x, y, col, ww = 1, hh = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), ww, hh); }); return cv; };
    const R = (r, v) => r[Math.max(0, Math.min(last(r), Math.round(v)))], side = (x) => 0.55 - 1.1 * x / BW; // (light falls off to the right)
    // timber: long uneven grain, a knot here and there; t: how far down its board (0 .. 1), v: how lit the board is
    const timber = (x, y, v, s) => { const wob = (vnz(x / 11, s * 3.7, S0) - 0.5) * 1.6, n = vnz(x / (7 * g) + s * 9, (y + wob) * 0.85 + s * 5, S0 + 1), f = vnz(x / (2.4 * g), y * 1.7 + s * 7, S0 + 2); let q = v + (n > 0.66 ? 0.75 : n < 0.3 ? -0.8 : 0) + (f > 0.8 ? 0.45 : f < 0.16 ? -0.5 : 0) + side(x);
      return q; };
    const knot = (p, x, y, v) => { const r = big ? 2 : 1.4; for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) { const d = Math.hypot(i / 1.5, j) / r; if (d < 0.45) p(x + i, y + j, R(C.w, v - 2.4)); else if (d < 0.8) p(x + i, y + j, R(C.w, v - 0.2)); else if (d < 1.12) p(x + i, y + j, R(C.w, v - 1.4)); } };
    // an iron strap: a lit left lip, a dark right one, hammered and scuffed, its shadow on the wood beside it
    const strap = (p, x0, y0, y1, lit) => { const w = Z.bw; for (let y = y0; y < y1; y++) { const v = lit(y); for (let i = 0; i < w; i++) { const n = hsh(x0 + i, y, S0 + 5), e = i === 0 ? 1.5 : i === w - 1 ? -1.7 : i === 1 ? 0.7 : -0.1; let q = v + e + (n > 0.88 ? 0.45 : n < 0.12 ? -0.5 : 0); p(x0 + i, y, n > 0.965 && i > 0 && i < w - 1 ? C.rust : R(C.m, q)); } } };
    const rivet = (p, x, y, v) => { if (tiny) { p(x, y, R(C.m, 0.6)); return; } if (big) { p(x, y + 2, R(C.m, 0), 3, 1); p(x + 2, y + 1, R(C.m, 0)); p(x, y, R(C.m, v + 1.4), 2, 2); p(x + 1, y + 1, R(C.m, v - 0.4)); p(x, y, R(C.m, 6)); } else { p(x, y + 1, R(C.m, 0), 2, 1); p(x, y, R(C.m, 5.6)); p(x + 1, y, R(C.m, v)); } };
    // a cut stone in its setting
    const stone = (p, cx, cy, r, col) => { if (tiny) { p(cx - 1, cy - 1, col, 2, 2); p(cx - 1, cy - 1, '#ffffff'); p(cx, cy, G.Art.shade(col, -0.4)); return; } const lt = mix2(col, '#ffffff', 0.55), dk = G.Art.shade(col, -0.45), md = G.Art.shade(col, -0.15), rr = r + 1; for (let j = -rr - 1; j <= rr; j++) for (let i = -rr - 1; i <= rr; i++) { const a = i + 0.5, b = j + 0.5, d = Math.abs(a) + Math.abs(b), m = Math.max(Math.abs(a), Math.abs(b)); if (d > rr * 1.62 || m > rr) continue; const rim = d > r * 1.62 || m > r;
        p(cx + i, cy + j, rim ? R(C.m, a + b < -1 ? 6 : a + b > 1.4 ? 0.6 : 3) : a + b < -r * 0.7 ? lt : a + b > r * 0.8 ? dk : Math.abs(a - b) < 1.1 && a + b < 0 ? mix2(col, '#ffffff', 0.25) : a - b > r * 0.6 ? md : col); } p(cx - Math.round(r * 0.5) - 1 + (big ? 0 : 1), cy - Math.round(r * 0.5) - 1 + (big ? 0 : 1), '#ffffff'); };
    // a drop ring on its staple
    const ring = (p, cx, cy) => { const r = big ? 3 : 2.1, o = big ? 1 : 0.5; p(cx - 1, cy - r - 1, R(C.m, 0.4), 3, big ? 3 : 2); p(cx - 1, cy - r - 1, R(C.m, 5), 2, 1); for (let j = -4; j <= 5; j++) for (let i = -4; i <= 4; i++) { const d = Math.hypot(i, j - o); if (d > r + 0.45 || d < r - 0.62) { if (d >= r + 0.45 && d < r + 1.1 && i + j > 1) p(cx + i, cy + j, R(C.w, 0.8)); continue; } p(cx + i, cy + j, R(C.m, i + j < -1 ? 5.4 : i + j > 2 ? 1.6 : 3.6)); } };

    // ---- the box ----
    const box = (p, bare) => {
      const tops = [0, Z.seam[0], Z.seam[1], Z.base], vOf = [4.3, 3.9, 3.5, 3];
      for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { if (x === 0 || x === BW - 1 || y === BH - 1) { p(x, y, INK); continue; } let b = 3; while (b && y < tops[b]) b--; const y0 = tops[b], y1 = b < 3 ? tops[b + 1] : BH - 1, k = y - y0, e = y1 - 1 - y; let q = timber(x, y, vOf[b], b + 1);
        if (b < 3 && x === Z.joint[b]) q = 0.8; else if (b < 3 && x === Z.joint[b] + 1) q += 0.9; // (where two lengths of board meet)
        if (k === 0) q = b === 0 ? 5.6 + side(x) : q + 1.3; if (e === 0) q = b === 3 ? q - 1.6 : 0.8 + side(x) * 0.6; else if (e === 1 && big) q -= 0.8;
        if (y > 0 && y <= (big ? 4 : 3)) q -= (big ? [0, 1.9, 1.4, 0.9, 0.4] : [0, 1.7, 1, 0.5])[y]; // (the lid's lip throws a soft shadow)
        if (x === 1) q += 0.7; if (x >= BW - 3) q -= x === BW - 2 ? 1.3 : 0.6; p(x, y, R(C.w, q)); }
      if (!tiny) knot(p, big ? 31 : 23, big ? 19 - 1 : 14 - 1, 3.4);
      if (bare) return;
      if (big) for (const [x, y] of [[31, 4], [36, 4], [24, 18], [29, 18]]) p(x, y, R(C.w, 0.6)); // nails by the joints
      // feet: the base board is cut away between them
      { const f = Math.round(3.5 * g), y = BH - (big ? 3 : 2); for (let x = f; x < BW - f; x++) { p(x, y, R(C.w, 0.9)); p(x, y + 1, INK, 1, BH - y - 1); } p(f, y + 1, R(C.w, 0.4)); }
      for (const [i, x0] of Z.band.entries()) { const v = i ? 2.7 : 3.5; for (let y = 1; y < BH - 1; y++) p(x0 + Z.bw, y, R(C.w, 1 + (hsh(x0, y, 3) > 0.5 ? 0.4 : 0))); strap(p, x0, 0, BH - 1, (y) => v - (y < (big ? 4 : 3) && y > 0 ? 1.2 - y * 0.3 : 0) - y / BH * 0.7); p(x0, 0, R(C.m, 6), Z.bw - 1, 1); for (const y of big ? [5, 12, 18] : tiny ? [3, 8] : [4, 12]) rivet(p, x0 + 1, y, v); }
      // corner irons, low down
      for (const s of [0, 1]) { const L = Math.round(3 * g), t = big ? 2 : 1, X = (i) => (s ? BW - 2 - i : 1 + i), y1 = BH - 2; for (let i = 0; i < L - (big ? 1 : 1); i++) for (let j = 0; j < L; j++) { if (i >= t + (big ? 1 : 1) && j >= t + 1) continue; if (i + j > L + (big ? 1 : 0)) continue; const edge = j === L - 1 || (i >= t + 1 && j === t) || (i === t && j > t); p(X(i), y1 - j, R(C.m, edge ? (s ? 4 : 5) : (s ? 1.8 : 2.6) + (hsh(i, j, S0 + s) - 0.5) * 1.4)); } p(X(big ? 1 : 0), y1 - (big ? 1 : 0), R(C.m, 6)); }
      if (C.gems) { for (let x = 3; x < BW - 3; x += 4) if (!Z.band.some((b) => x >= b - 2 && x <= b + Z.bw + 1)) { p(x, Z.base + (big ? 1 : 0), R(C.m, 5)); if (big) p(x + 1, Z.base + 1, R(C.m, 1.4)); } Z.st.forEach((x, i) => stone(p, x, Z.sy, Z.sr, C.gems[i])); }
      else for (const x of Z.ring) ring(p, x, Math.floor(Z.sy));
      // the lock: a shield-shaped plate, bevelled, a keyhole worn bright round its edge
      if (tiny) { const x = Z.lk; for (let y = 0; y < 4; y++) for (let i = 0; i < 4; i++) p(x + i, y, R(C.k, i === 0 || y === 1 ? 4.2 : i === 3 || y === 3 ? 1.4 : 3)); p(x + 1, 2, INK, 2, 1); p(x, 4, R(C.w, 0.8), 5, 1); }
      else { const x0 = Z.lk, w = Z.lw, h = Z.lh; for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const c0 = y >= h - 2 ? h - y : 9; if (i < 3 - c0 || i > w - 4 + c0) continue; const l = i === 0 || y === 0, d = i === w - 1 || y === h - 1 || (c0 < 9 && (i === 3 - c0 || i === w - 4 + c0)); p(x0 + i, y, R(C.k, y < 2 ? 2.4 : l ? 4.4 : d ? 1 : 3 - (i + y) / (w + h) * 0.9 + (hsh(i, y, S0 + 9) > 0.85 ? 0.7 : 0))); } for (let y = 1; y < h - 1; y++) p(x0 + w, y, R(C.w, 0.8)); p(x0 + 1, h, R(C.w, 0.8), w - 1, 1);
        if (big) { p(x0 + 2, 4, R(C.k, 1), 4, 5); p(x0 + 3, 4, INK, 2, 5); p(x0 + 2, 5, INK, 4, 1); p(x0 + 2, 9 - 1, R(C.k, 4.4)); p(x0 + 5, 8, R(C.k, 4.4)); for (const i of [1, 6]) p(x0 + i, 2, R(C.k, 0.4)); } else { p(x0 + 1, 3, R(C.k, 1), 4, 3); p(x0 + 2, 3, INK, 2, 3); } } };

    // ---- the lid, shut: a low barrel of boards, curved off at its ends ----
    const top = (p, bare) => {
      const lip = Z.lip, inset = (y) => (y < Z.dome.length ? Z.dome[y] : 0), crest = (x) => { const e = Math.min(x, BW - 1 - x); let y = 0; while (y < Z.dome.length && e < inset(y)) y++; return y; };
      const curve = (y) => { const t = y / lip; return 5.6 - Math.abs(t - 0.2) * 1.2 - Math.pow(Math.max(0, t - 0.2), 1.5) * 4.2; }; // (how the light runs over the barrel)
      for (let x = 0; x < BW; x++) { const y0 = crest(x), e = Math.min(x, BW - 1 - x); for (let y = y0; y < LH; y++) { if (y === y0 || e === 0 || y === LH - 1) { p(x, y, INK); continue; } let q;
          if (y >= lip) { const j = y - lip; q = (j === 0 ? 5.2 : j === 1 ? 3.6 : 2) + side(x) + (hsh(x, y, S0) - 0.5) * 0.7; } // the lip: a stout rail
          else { const b = y < Z.lseam[0] ? 0 : y < Z.lseam[1] ? 1 : 2; q = timber(x, y, curve(y), b + 6); if (Z.lseam.includes(y) || y === lip - 1) q = Math.min(q, 1.4 + (y < 7 ? 0.6 : 0)); if (y === y0 + 1) q += 0.9; if (y === y0 + 2 && big) q += 0.3; }
          const ends = big ? 6 : 4; if (e < ends) q -= (1 - e / ends) * (x < BW / 2 ? 0.9 : 1.9); p(x, y, R(C.w, q)); } }
      if (bare) return; const lit = (v) => (y) => v + (y < lip ? curve(y) - 4.2 : y === lip ? 1 : -0.4);
      for (const [i, x0] of Z.band.entries()) { for (let y = crest(x0) + 1; y < LH - 1; y++) p(x0 + Z.bw, y, R(C.w, 1.2)); strap(p, x0, 0, LH - 1, lit(i ? 2.9 : 3.6)); p(x0, 0, R(C.m, 5), Z.bw - 1, 1); for (const y of big ? [3, 9] : [3]) rivet(p, x0 + 1, y, i ? 3 : 3.6); }
      if (C.gems) stone(p, BW / 2, big ? 6 : tiny ? 3 : 4, Z.sr, C.gems[2]); else { const x = big ? 17 : 13; for (let y = 2; y < Z.lseam[0]; y++) p(x, y, R(C.w, 1.6)); }
      // the hasp: hinged on the lid, down over the lock plate
      if (tiny) { p(Z.lk - 1, 5, R(C.w, 0.8), 6, 2); for (let i = 0; i < 4; i++) for (let y = 5; y < LH; y++) p(Z.lk + i, y, R(C.k, y === 5 ? 4.6 : i === 0 ? 4 : i === 3 ? 1.6 : 3)); }
      else { const x0 = Z.lk + (big ? 1 : 1), w = Z.lw - 2, y0 = Z.lip - (big ? 3 : 2); p(x0 - 1, y0, INK, w + 2, LH - y0); for (let y = y0; y < LH; y++) for (let i = 0; i < w; i++) p(x0 + i, y, R(C.k, y === y0 ? 4.8 : i === 0 ? 4.4 : i === w - 1 ? 1.4 : y === LH - 1 ? 1.6 : 3.1 - (y - y0) * 0.12)); p(x0, y0 + 1, R(C.k, 1), w, 1); if (big) { p(x0 + 2, LH - 3, R(C.k, 0.6), 2, 2); p(x0 + 2, LH - 3, R(C.k, 5)); } else p(x0 + 1, LH - 2, R(C.k, 0.8), 2, 1); }
    };

    // ---- the lid thrown back: its hollow underside, boards and ribs in shadow, hung on two hinges ----
    const lidIn = sheet(BW, LH, (p) => { const h = LH, rim = big ? 2 : 1; for (let x = 0; x < BW; x++) { const e = Math.min(x, BW - 1 - x), y0 = e < 1 ? 3 : e < 2 ? 2 : e < 4 ? 1 : 0; for (let y = y0; y < h; y++) { if (y === y0 || e === 0) { p(x, y, INK); continue; } if (y <= y0 + rim || e <= rim) { p(x, y, R(C.w, (y <= y0 + rim ? 5.4 : 2.2 + x / BW * 2.4) + side(x) - (y === y0 + rim ? 0.9 : 0))); continue; } // its edge, catching the light
          const t = (y - rim) / (h - rim); let q = 0.4 + t * 1.5 + x / BW * 0.7; if (y === y0 + rim + 1 || e === rim + 1) q = 0; else if ((y - 2) % (big ? 5 : 4) === 0) q -= 0.8; p(x, y, R(C.w, q + (vnz(x / 9, y, S0 + 8) - 0.5) * 0.9)); } }
      for (const x0 of Z.band) { for (let y = 1; y < h; y++) for (let i = 0; i < Z.bw; i++) p(x0 + i, y, R(C.m, y <= rim ? 5 - i : (i === 0 ? 2.4 : 1.2) + (y > h - (big ? 5 : 4) ? 1.6 : 0))); p(x0 - 1, h - (big ? 3 : 2), R(C.m, 0.6), Z.bw + 2, big ? 3 : 2); p(x0, h - (big ? 3 : 2), R(C.m, 4.6), Z.bw, 1); } });

    // ---- inside: a lined back wall and the heap of coin that fills it ----
    const hollow = (bare) => sheet(BW - 4, Math.round(8 * g), (p) => { const w = BW - 4, h = Math.round(8 * g), wall = Math.round(2.4 * g); for (let y = wall; y < h; y++) for (let x = 0; x < w; x++) { const fold = Math.sin(x / (1.35 * g) + Math.sin(x * 0.31) * 1.2); p(x, y, x === 0 || x === w - 1 ? INK : y === wall ? R(C.w, 4.6) : C.l[fold > 0.55 ? 2 : fold < -0.4 ? 0 : 1]); }
      if (bare) { for (let x = 1; x < w - 1; x++) for (let j = 0; j < 3 * g; j++) if (j < g || (x + j) & 1) p(x, h - 1 - j, C.l[0]); return; } // (no coin: what lies in it comes out by itself, drawChest. It darkens toward its floor)
      const GC = ['#5a3608', '#8a5a10', '#b8801a', '#dca428', '#ffd23a', '#ffe88a', '#fff9d8'], tp = (x) => { const u = (x - w / 2) / (w / 2); return h - Math.round((4.9 * (1 - Math.pow(Math.abs(u), 2.4)) + 0.7 * Math.sin(x * 0.55) + 0.5 * Math.sin(x * 1.3 + 2)) * g) - 1; };
      for (let y = 0; y < h; y++) for (let x = 1; x < w - 1; x++) { const t = tp(x); if (y >= t) p(x, y, y === t ? '#3e2604' : R(GC, 2 + (y - t < 2 ? 1 : 0) + side(x))); }
      const rn = G.Art.rng(S0 + 77), coin = (x, y, v) => { const cw = big ? 5 : 4; p(x, y + 1, GC[0], cw, big ? 2 : 1); p(x, y, R(GC, v - 1), cw, big ? 2 : 1); p(x + 1, y - 1, R(GC, v + 1), cw - 2, 1); p(x + 1, y, R(GC, v), cw - 2, 1); p(x + 1, y - 1, R(GC, v + 2)); };
      for (let y = Math.round(2.6 * g); y < h + 2; y += big ? 2 : 2) for (let x = 1 + ((y >> 1) % 2) * 2; x < w - 6; x += big ? 4 : 3) { const xx = Math.round(x + (rn() - 0.5) * 2); if (y > tp(xx + 2) + 1 && rn() < 0.9) coin(xx, y, 3 + (rn() < 0.3 ? 1 : 0) + side(xx) * 1.4 - (rn() < 0.2 ? 1 : 0)); }
      for (const [fx, d] of [[0.3, 0], [0.64, 1]]) { const x = Math.round(w * fx), y = tp(x), r = big ? 2.4 : 1.7; for (let j = -3; j <= 3; j++) for (let i = -2; i <= 2; i++) { const m = Math.hypot(i * (d ? 1.25 : 1.5), j) / r; if (m <= 1.02) p(x + i, y - (big ? 1 : 0) + j, m > 0.72 ? R(GC, i + j < 0 ? 5 : 2) : R(GC, i + j < 0 ? 4 : 3)); } } // two stood on edge // (no stones among the coin: a gem lies in there only when there is one to be had, drawChest)
    }), inside = hollow(0), lined = hollow(1);
    return { body: sheet(BW, BH, box), lid: sheet(BW, LH, top), wood: sheet(BW, BH, (p) => box(p, 1)), woodL: sheet(BW, LH, (p) => top(p, 1)), lidIn, inside, lined, LY: Z.LY }; // (wood, woodL: the bare boards, for its back and its ends: js/eight/bosses.js)
  };
  G.chestArt = chestArt; // (js/mimic.js: a mimic is one of these with teeth)
  // the light out of an opened chest: a warm haze welling up from its mouth, soft beams fanning up and swaying, glints
  // drifting up out of it (all 'lighter'; strength follows the lid, settling to a calm glow)
  const GLOW = [['255,226,150', '255,176,70'], ['226,236,255', '160,190,255'], ['255,214,120', '255,140,60']]; // wood / iron / red-gold
  const openGlow = (c, cx, y, S, open, gi) => {
    const tm = performance.now() / 1000, [hot, warm] = GLOW[gi] || GLOW[0], a = Math.min(1, open) * (0.9 + Math.sin(tm * 2.3) * 0.1), my = y - S; // (my: the mouth)
    c.save(); c.globalCompositeOperation = 'lighter';
    // the haze: a soft radial glow, taller than wide, sitting on the mouth
    const hz = c.createRadialGradient(cx, my, S, cx, my - 4 * S, 18 * S); hz.addColorStop(0, `rgba(${hot},${0.24 * a})`); hz.addColorStop(0.45, `rgba(${warm},${0.13 * a})`); hz.addColorStop(1, `rgba(${warm},0)`);
    c.fillStyle = hz; c.beginPath(); c.ellipse(cx, my - 4 * S, 18 * S, 15 * S, 0, 0, 7); c.fill();
    // the beams: five soft shafts fanning up from the mouth, each fading out as it rises, swaying a little
    for (let i = 0; i < 5; i++) { const ang = (i - 2) * 0.24 + Math.sin(tm * 0.9 + i * 1.7) * 0.05, len = (14 + ((i * 7) % 5)) * S, w0 = 2.2 * S, w1 = (4.4 + (i % 2) * 1.6) * S;
      const bx = cx + (i - 2) * 3.6 * S, tx = bx + Math.sin(ang) * len, ty = my - Math.cos(ang) * len, k = (0.55 + 0.45 * Math.sin(tm * 1.6 + i * 2.1)) * a;
      const g = c.createLinearGradient(bx, my, tx, ty); g.addColorStop(0, `rgba(${hot},${0.3 * k})`); g.addColorStop(0.6, `rgba(${warm},${0.14 * k})`); g.addColorStop(1, `rgba(${warm},0)`);
      c.fillStyle = g; c.beginPath(); c.moveTo(bx - w0 / 2, my); c.lineTo(tx - w1 / 2, ty); c.lineTo(tx + w1 / 2, ty); c.lineTo(bx + w0 / 2, my); c.closePath(); c.fill(); }
    // glints drifting up out of it, each a little cross that fades as it climbs
    for (let i = 0; i < 7; i++) { const ph = (tm * (0.35 + (i % 3) * 0.08) + i * 0.137) % 1, gx = Math.round(cx + ((i * 53) % 19 - 9) * S + Math.sin(tm * 2 + i) * S), gy = Math.round(my - 2 * S - ph * 16 * S), al = Math.sin(ph * Math.PI) * a;
      c.fillStyle = `rgba(255,248,210,${0.85 * al})`; const p = Math.max(1, Math.round(S / 2)); c.fillRect(gx, gy, p, p);
      if (i % 2 === 0) { c.fillStyle = `rgba(${hot},${0.5 * al})`; c.fillRect(gx - p, gy, p, p); c.fillRect(gx + p, gy, p, p); c.fillRect(gx, gy - p, p, p); c.fillRect(gx, gy + p, p, p); } }
    c.restore(); };
  // where a chest's picture lies: q, one of its pixels (S / 2), as near as whole screen pixels allow; x, y: its left edge and its foot. It rattles by jx round the very spot where it rests, as many screen pixels to the left as to the right
  // (user, 27 Dec: "ensure the chests that shake before you own them don't shift slightly further to the right than they do the left. center it")
  const chestFit = (c, cx, by, S, jx) => { const m = c.getTransform ? c.getTransform() : { a: 1, d: 1, e: 0, f: 0 }, k = m.a || 1, d = Math.max(1, Math.round(S / 2 * k)) / k, q = Math.abs(d / (S / 2) - 1) < 0.1 ? d : S / 2, on = (v, o) => (Math.round(v * k + o) - o) / k; return { q, x: on(cx - 24 * q, m.e) + Math.sign(jx || 0) * Math.round(Math.abs(jx || 0) * k) / k, y: on(by, m.f) }; };
  G.chestFit = chestFit;
  // x, bottom y, scale (S: a 24th of its width), how far the lid has swung back (0..1), jitter
  // gem: the rarity of the gemstone that is really in it (nothing given: gold, cards or scrolls, and no stone to be seen)
  // cards: { L: what cards lie in it ('unit' | 'spell' each; none: it is empty now), gem: the rarity of the one stone in it, t: seconds since it was opened }. Then there is no coin in it: the cards come up out of it, small, their backs to you, red for a unit, blue for a spell. (user, 31 Dec: "ensure there's no gold in the chest,
  // but rather a small card coming out that looks like a mini version of the back of the respective card (red for unit and blue for spell)")
  // (and a gem by itself: no coin either, it comes up and hangs over the box, turning in its own light. User, 31 Dec: "Remove the gold from the chests that only contain gems as well, and just have the respective gem floating out")
  const floatGem = (c, K, cx, y, S) => { const u = Math.max(0, Math.min(1, (K.t - 0.2) / 0.7)), v = u - 1, e = 1 + 2.1 * v * v * v + 1.1 * v * v, z = 8.6 * S, m = c.getTransform ? c.getTransform() : { a: 1, d: 1, e: 0, f: 0 }, kx = m.a || 1, ky = m.d || 1, gy = y + z * 0.4 - e * (z * 0.4 + 7 * S) + Math.sin(K.t * 2.1) * 0.35 * S * u; if (u <= 0) return; if (K.gem === 'prismatic' && G.rays) G.rays(c, cx, gy, 15 * S * u, K.t, '220,170,255');
    const [r, g, b] = hexRGB(G.gemInfo(K.gem).color), h = c.createRadialGradient(cx, gy, 1, cx, gy, z * 1.25), a = u * (0.42 + 0.08 * Math.sin(K.t * 3.1)); h.addColorStop(0, `rgba(${r},${g},${b},${a})`); h.addColorStop(1, `rgba(${r},${g},${b},0)`); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = h; c.fillRect(cx - z * 1.3, gy - z * 1.3, z * 2.6, z * 2.6); c.restore();
    G.drawGem(c, K.gem, (Math.round((cx - z / 2) * kx + m.e) - m.e) / kx, (Math.round((gy - z / 2) * ky + m.f) - m.f) / ky, z, K.t); G.hit(cx - z * 0.6, gy - z * 0.6, z * 1.2, z * 1.2, { info: { item: { type: 'gem', rarity: K.gem } } }); }; // (it is the only one on the screen: under the box there is just its name)
  const deal = (c, K, cx, y, S) => { if (K.gem) floatGem(c, K, cx, y, S); const n = K.L.length, w = Math.round(6.5 * S), h = Math.round(9.1 * S), gap = w + Math.round(0.45 * S), /* (as many as there are to choose from, side by side, none hiding another: user, 31 Dec: "Cards coming out of a chest can be slightly smaller, and also accurate to the amount they get to choose from") */ m = c.getTransform ? c.getTransform() : { a: 1, d: 1, e: 0, f: 0 }, kx = m.a || 1, ky = m.d || 1, order = K.L.map((_, i) => i).sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
    for (const i of order) { const off = i - (n - 1) / 2, u = Math.max(0, Math.min(1, (K.t - 0.2 - Math.abs(off) * 0.12) / 0.55)), v = u - 1, e = 1 + 2.1 * v * v * v + 1.1 * v * v, im = G.backPic(K.L[i], w, h); if (u <= 0) continue; // (up it comes, a little too far, and settles)
      const X = cx + off * gap - w / 2 - 4, Y = y + 0.09 * h + (1 - e) * 0.95 * h - h + Math.abs(off) * 0.09 * h - 4 + Math.sin(K.t * 1.7 + i * 1.3) * 0.6 * u; c.drawImage(im, (Math.round(X * kx + m.e) - m.e) / kx, (Math.round(Y * ky + m.f) - m.f) / ky, im.width / kx, im.height / ky); } };
  const drawChest = (c, gi, cx, by, S, open, jx, gem, cards) => {
    const A = chestArt(gi, 2), { q, x, y: yb } = chestFit(c, cx, by, S, jx), y = yb - 24 * q, put = (im, dx, dy, h) => c.drawImage(im, x + dx * q, y + dy * q, im.width * q, (h || im.height) * q),
      hold = () => { if (cards) { put(A.lined, 2, -14); openGlow(c, cx, y, S, open, gi); deal(c, cards, cx, y, S); return; } put(A.inside, 2, -14); if (gem) { G.drawGem(c, gem, x + 25 * q, y - 14 * q, 12 * q); c.save(); c.beginPath(); c.rect(x + 25 * q, y - 5 * q, 12 * q, 7 * q); c.clip(); put(A.inside, 2, -14); c.restore(); } }; // (its foot sunk in the coin)
    c.save(); c.imageSmoothingEnabled = false;
    for (const [k, a] of [[14.6, 0.16], [13.2, 0.26]]) { c.fillStyle = `rgba(0,0,0,${a})`; c.beginPath(); c.ellipse(cx, by + S * 0.4, k * S, k * 0.17 * S, 0, 0, 7); c.fill(); }
    if (open > 0) { // the lid swings up and back on its hinge: it rises and shows less and less of its face, then its hollow underside, standing open behind the heap of coin
      if (open < 0.5) { const t = open * 2; hold(); put(A.body, 0, 0); put(A.lid, 0, -9 * t - 16 * (1 - 0.72 * t) + 2, 16 * (1 - 0.72 * t)); }
      else { const k = (open - 0.5) * 2, h = 4.5 + 11.5 * k; put(A.lidIn, 0, -7 + 3 * k - h, h); hold(); put(A.body, 0, 0); }
      if (!cards) openGlow(c, cx, y, S, open, gi); }
    else { put(A.body, 0, 0); put(A.lid, 0, -A.LY); }
    c.restore(); };
  G.drawTreasureChest = drawChest; // (the supply cache in ui.js, the strongbox in js/fortchest.js and the mimics' screens open the same chests)
  // the supply cache's stores, left lying about its chest: crates, sacks, a barrel standing and one rolled over with its
  // apples spilt, a coil of rope. Painted once at the chest's own grain, 200 x 62 px, the chest's foot at (100, 50)
  // (another land has its own stores, O: what they are made of and how they lie, js/eventart_cache.js; its picture is 280 x 92, the chest's foot at (140, 80))
  const STORES = new Map();
  const storesArt = (land) => {
    const had = STORES.get(land); if (had) return had; const O = land && G.EvRoads.stores[land], cv = document.createElement('canvas'); cv.width = O ? 280 : 200; cv.height = O ? 92 : 62; cv.ox = O ? 140 : 100; cv.oy = O ? 80 : 50; const g = cv.getContext('2d', { willReadFrequently: !!O }), S0 = 611; if (O) g.translate(40, 30);
    const p = (x, y, col, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h); }, R = (r, v) => r[Math.max(0, Math.min(r.length - 1, Math.round(v)))];
    const W = (O && O.W) || ['#20140c', '#38261a', '#503828', '#6a4e38', '#826448', '#9c7c5a', '#b89a74', '#d0b690'], M = (O && O.M) || ['#1e2026', '#363940', '#50545d', '#6e737d', '#90959f', '#b8bdc6'], B = (O && O.B) || ['#33261a', '#54402a', '#78603f', '#967b52', '#b0946a', '#c8ae84', '#dcc8a0'], K = '#140c08';
    const shadow = (x, y, rx, ry) => { for (const [k, a] of [[1.15, 0.16], [1, 0.2], [0.8, 0.2]]) { g.fillStyle = `rgba(8,5,4,${a})`; g.beginPath(); g.ellipse(x, y, rx * k, ry * k, 0, 0, 7); g.fill(); } };
    // a slatted crate: a stout frame, boards set back inside it, a brace across, nail heads
    const crate = (x, y, w, h, sd, brace) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const e = Math.min(i, w - 1 - i), f = Math.min(j, h - 1 - j); if (!e || !f) { p(x + i, y + j, K); continue; } const gr = (vnz((e < 4 ? j : i) / 6 + sd, (e < 4 ? i : j) * 0.9, S0 + sd) - 0.5) * 2.2, side = 0.5 - i / w * 1.3; let q;
          const dg = brace ? Math.abs((brace > 0 ? i / w : 1 - i / w) - j / h) * h : 99;
          if (f < 5 && (e >= 0)) q = (j < h / 2 ? 5 : 3.6) + (f === 1 ? 1 : f === 4 ? -2.4 : 0); else if (e < 5) q = (i < w / 2 ? 4.6 : 3.6) + (e === 1 ? 0.8 : e === 4 ? -2 : 0); else if (dg < 2.4) q = 4.4 + (dg > 1.5 ? -1.6 : 0); else { const s = (i - 5) % 5; q = 2.4 + (s === 0 ? -1.8 : s === 1 ? 0.6 : 0) - (f === 5 ? 1 : 0); }
          p(x + i, y + j, R(W, q + gr * 0.6 + side)); }
      for (const [i, j] of [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]]) { p(x + i, y + j, M[4]); p(x + i + 1, y + j + 1, W[0]); } };
    // a barrel on its end: staves bulging at the middle, two pairs of hoops, its head a little sunk
    const cask = (cx, by, w, h) => { const hw = (j) => (w / 2) * (0.84 + 0.16 * Math.sin(Math.PI * Math.min(1, Math.max(0, j / h)))); for (let j = 0; j < h; j++) { const r = hw(j), x0 = Math.round(cx - r), x1 = Math.round(cx + r); for (let x = x0; x < x1; x++) { const u = (x + 0.5 - cx) / r, nz = Math.sqrt(Math.max(0, 1 - u * u)), th = Math.asin(Math.max(-1, Math.min(1, u))), st = ((th * 4.2 + 50) % 1); let q = 1 + 4.6 * Math.max(0, -u * 0.55 + nz * 0.75) + (st < 0.16 ? -1.5 : st < 0.34 ? 0.5 : 0) + (vnz(x * 0.8, j / 5, S0 + 4) - 0.5) * 1.6; const hoop = (j >= 3 && j <= 5) || (j >= h - 6 && j <= h - 4) || (j === Math.round(h * 0.36)) || (j === Math.round(h * 0.64));
            p(x, by - h + j, x === x0 || x === x1 - 1 || j === h - 1 ? K : hoop ? R(M, 0.4 + 4 * Math.max(0, -u * 0.6 + nz * 0.7) + (j === 3 || j === h - 6 ? 0.8 : 0)) : R(W, q)); } }
      const r = hw(2) - 0.5; for (let j = -3; j <= 3; j++) for (let i = -Math.ceil(r); i <= r; i++) { const d = Math.hypot((i + 0.5) / r, (j + 0.2) / 3.2); if (d > 1.05) continue; p(cx + i, by - h + j, d > 0.9 ? K : d > 0.66 ? R(W, 5.4 - i / r) : R(W, ((i + 60) % 5 === 0 ? 1 : 2.4) + (j > 0 ? 0.8 : 0))); } };
    // one rolled on its side: its head toward you, the staves running back
    const rolled = (cx, by, r, L) => { const cy = by - r; for (let i = L; i >= 0; i--) { const k = r * (0.86 + 0.14 * Math.sin(Math.PI * (1 - i / L) * 0.9 + 0.2)); for (let j = -r - 1; j <= r + 1; j++) { if (Math.abs(j + 0.5) > k) continue; const v = (j + 0.5) / k, st = ((Math.asin(v) * 4 + 50) % 1), hoop = i === L - 2 || i === L - 3 || i === Math.round(L * 0.45) || i === Math.round(L * 0.45) - 1, ed = Math.abs(j + 0.5) > k - 1; p(cx + i, cy + j, ed || i === L ? K : hoop ? R(M, 3.2 - v * 2.4) : R(W, 3.6 - v * 2.4 + (st < 0.18 ? -1.4 : 0) + (vnz(i / 5, j * 0.9, S0 + 6) - 0.5) * 1.6)); } }
      for (let j = -r - 1; j <= r; j++) for (let i = -Math.ceil(r * 0.62); i <= r * 0.62; i++) { const d = Math.hypot((i + 0.5) / (r * 0.62), (j + 0.5) / (r * 0.9)); if (d > 1.04) continue; p(cx + i, cy + j, d > 0.93 ? K : d > 0.76 ? R(M, 3.4 - (i + j) * 0.12) : d > 0.68 ? K : j > r * 0.05 ? '#140a06' : R(W, ((i + 60) % 4 === 0 ? 0.6 : 2.2))); } }; // (its head stove in)
    // a sack, sagging, tied off at the neck
    const sack = (cx, by, w, h, sd, lean = 0) => { const px0 = []; for (let j = 0; j < h; j++) { const t = j / (h - 1), neck = 0.24, r = t < neck ? w * (0.17 + 0.1 * Math.abs(t - 0.13) / 0.13) : w * 0.5 * Math.pow(Math.sin(Math.PI * Math.min(0.93, 0.16 + (t - neck) / (1 - neck) * 0.72)), 0.55), mx = cx + lean * (1 - t) * 6; for (let x = Math.round(mx - r); x <= Math.round(mx + r); x++) { const u = (x - mx) / (r + 0.5), nz = Math.sqrt(Math.max(0, 1 - u * u)), fold = Math.sin(x * 0.75 + t * 4 + sd) * (t < 0.55 ? 0.9 : 0.35); let q = 1.2 + 4.2 * Math.max(0, -u * 0.5 + nz * 0.6 + (0.5 - t) * 0.5) + fold + ((x + j) % 2 ? 0.25 : -0.2); const e = Math.abs(x - mx) > r - 1 || j === h - 1 || j === 0; px0.push([x, by - h + j, e ? K : Math.abs(t - neck + 0.04) < 0.045 ? '#6a2a1a' : R(B, q)]); } } for (const [x, y, c] of px0) p(x, y, c); };
    const apple = (x, y, c0) => { p(x - 1, y - 2, K, 4, 5); p(x - 2, y - 1, K, 6, 3); p(x - 1, y - 1, c0, 4, 3); p(x, y - 2, c0, 2, 1); p(x - 1, y - 1, mix2(c0, '#ffffff', 0.45)); p(x + 1, y + 1, G.Art.shade(c0, -0.35), 2, 1); p(x + 1, y - 3, '#3a2412'); };
    const coil = (cx, by) => { for (let k = 0; k < 4; k++) { const y = by - 2 - k * 2, rx = 9 - (k === 3 ? 1 : 0); for (let i = -rx; i <= rx; i++) { const up = Math.round(2.2 * Math.sqrt(1 - (i / rx) * (i / rx))); p(cx + i, y + up - 1, K, 1, 3); p(cx + i, y + up - 1, R(B, ((i + k * 2 + 60) % 3 === 0 ? 1.4 : 4.4) - i / rx)); p(cx + i, y + up, R(B, ((i + k * 2 + 60) % 3 === 0 ? 1 : 3) - i / rx)); } } for (let i = -7; i <= 7; i++) { const u = Math.round(1.7 * Math.sqrt(1 - (i / 8) * (i / 8))); p(cx + i, by - 9 - u, R(B, (i + 60) % 3 === 0 ? 1.6 : 4.8)); p(cx + i, by - 8 - u, K, 1, u * 2); } };
    if (O) { O.set(g, { p, R, W, M, B, K, shadow, crate, cask, rolled, sack, apple, coil }); STORES.set(land, cv); return cv; }
    // set out, back to front
    shadow(38, 47, 30, 5); shadow(158, 47, 32, 5); crate(22, 20, 28, 27, 1, 1); crate(8, 32, 20, 17, 2, 0); crate(26, 3, 20, 18, 3, -1); cask(140, 47, 20.6, 28); shadow(60, 51, 13, 3); sack(56, 51, 19, 20, 1, 0.3); shadow(44, 55, 12, 3); sack(41, 55, 17, 14, 4, -0.5); shadow(172, 52, 22, 4); rolled(166, 52, 10, 21); shadow(147, 56, 11, 2.5); coil(143, 56);
    for (const [x, y, c0] of [[156, 54, '#b8322a'], [163, 57, '#a02a22'], [152, 59, '#c04a2a'], [171, 56, '#8a9a30']]) { shadow(x + 1, y + 3, 4, 1.4); apple(x, y, c0); }
    for (let i = 0; i < 26; i++) { const x = 64 + hsh(i, 1, S0) * 72, y = 53 + hsh(i, 2, S0) * 6; p(x, y, R(B, 3 + hsh(i, 3, S0) * 3), hsh(i, 4, S0) > 0.6 ? 3 : 2, 1); } // straw about its foot
    STORES.set(land, cv); return cv;
  };
  G.drawSupplies = (c, cx, by, S, open) => { const F = chestFit(c, cx, by, S), land = G.EvRoads && G.EvRoads.cacheLand ? G.EvRoads.cacheLand() : null, A = storesArt(land); c.save(); c.imageSmoothingEnabled = false; c.drawImage(A, F.x + (24 - A.ox) * F.q, F.y - A.oy * F.q, A.width * F.q, A.height * F.q); if (land) G.EvRoads.cacheLife(c, F, land, G.time, open); c.restore(); }; // (and who lives there now)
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
    // things poking out of it: a goblet, a crown (no gems: those there are lie in the chests)
    for (let i = 0; i < 5; i++) rr(4, 9); // (the dice the stones once took: the heap lies as it always has)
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
    const trove = t.kind === 'trove', n = trove ? 3 : 1, ot = [], sel = {}; let spring = null, left = false, D = 0; const drop = G.sceneDrop(DN);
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
      band: () => !spring, rests: 6, update(dt) { for (let i = 0; i < n; i++) ot[i] += dt; if (spring) spring.t += dt; },
      draw(c, tm) {
        const picking = !spring && t.prizes.some((P, i) => t.open[i] && full(P)); D = drop(picking, trove ? 280 : !picking && !spring && t.open[0] && t.prizes[0].type === 'cards' && !t.prizes[0].taken ? 302 : 270); // (302: Take stands clear of Leave.) a full hand: the strip is up, to sell a card and make room
        G.treasureBackdrop(c, tm, t.kind, DN - D); // (its own nook / hoard chamber, dressed for the land)
        const gr = c.createRadialGradient(G.W / 2, G.H / 2 - 20, 5, G.W / 2, G.H / 2 - 20, 300); gr.addColorStop(0, `rgba(255,205,110,${trove ? 0.16 : 0.1})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
        G.midBlock(c, () => this.body(c, tm));
        if (picking) G.drawHandStrip(c, tm, G.H - 78, { noGems: true });
      },
      body(c, tm) {
        const cx = G.W / 2;
        if (spring) return springBody(c, tm, cx);
        const ty = G.dropTitle(D); G.txt(c, NAME[t.kind], cx, 24 + ty, '#ffd23a', 20, 'center', true, true);
        G.txt(c, trove ? 'A heap of chests, half-buried in coin. Open them one by one.' : 'A chest, tucked away in a hidden hollow.', cx, 44 + ty, '#e8d8b8', G.bodyPx(), 'center');
        G.shiftBlock(c, D, () => {
        if (trove) drawHoard(c, cx, 152, tm); // the trove's heap of coin
        for (let i = 0; i < n; i++) {
          const [dx, by] = spots[i], x = cx + dx, S = trove ? 3 : 4, im = trove ? i : 0;
          const o = t.open[i], twitch = !o && t.trap && Math.sin(tm * 1.3 + i * 2.1) > 0.985 ? -3 : 0; // the only tell: now and then a lid twitches
          drawChest(c, im, x, by + twitch, S, o ? Math.min(1, ot[i] * 3) : 0, !o ? Math.sin(tm * 8 + i) * 0.8 : 0, t.prizes[i].type === 'gem' ? t.prizes[i].rarity : null, t.prizes[i].type === 'gem' && !t.prizes[i].extra ? { L: [], gem: t.prizes[i].rarity, t: ot[i] } : t.prizes[i].type === 'cards' ? { L: t.prizes[i].taken ? [] : t.prizes[i].cards.map((q) => (q.kind === 'spell' ? 'spell' : 'unit')), t: ot[i] } : null);
          if (trove && i === n - 1) drawHoard(c, cx, 152, tm, true); // (after the last chest: the loose coins lie over their feet)
          if (!o) { G.hit(x - 13 * S, by - 20 * S, 26 * S, 21 * S, { label: trove ? 'Open chest ' + (i + 1) : 'Open chest', click: () => open(i) }); continue; }
        }
        // the prizes go on top of everything: every chest and the coins spilled over their feet (cards were left under the gold)
        for (let i = 0; i < n; i++) { if (!t.open[i]) continue; const [dx, by] = spots[i], two = t.prizes.filter((P) => P.type === 'cards').length > 1 && t.prizes[i].type === 'cards'; prizeBody(c, tm, i, cx + (two ? Math.sign(dx) * 200 : dx), by + 16); } // (two picks of cards at once: further apart, so neither lies over the other)
        if (!t.open.some(Boolean)) G.txt(c, trove ? 'Tap a chest to open it' : 'Tap to open', cx, trove ? 188 : 172, '#ffd23a', 13, 'center');
        });
        const picking = t.prizes.some((P, i) => t.open[i] && full(P)); // (the hand strip is up: Leave moves to the top corner, out of everyone's way)
        if (picking) G.button(c, allDone() ? 'Onward' : 'Leave', G.W - 118, 8, 106, 26, allDone() ? '#3d8b4a' : '#7a4a3a', leave, { size: 13 });
        else G.button(c, allDone() ? 'Onward' : 'Leave', cx - 55, 326, 110, 26, allDone() ? '#3d8b4a' : '#7a4a3a', leave, { size: 13 }); // (well clear of a prize's Take button)
      },
    };
    function prizeBody(c, tm, i, x, y) {
      const P = t.prizes[i], age = ot[i];
      if (age < 1.1) for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k - 4.5) * 0.22, d = age * 60 * (0.6 + (k % 3) * 0.2); c.globalAlpha = Math.max(0, 1 - age / 1.1); c.fillStyle = k % 2 ? '#ffd23a' : '#fff4dc'; c.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y - 70 + Math.sin(a) * d), 2, 2); c.globalAlpha = 1; }
      if (P.type === 'gold') { c.drawImage(G.icons.coin, x - 34, y - 2, 20, 20); G.txt(c, `+$${P.amount}`, x - 10, y + 8, '#ffd23a', 16, 'left', true, true); return; }
      if (P.type === 'gem' && !P.extra) { const gi = G.gemInfo(P.rarity); G.txt(c, `${gi.name} Gemstone`, x, y + 6, gi.color, 13, 'center', true, true); return; }
      if (P.type === 'gem') { const gi = G.gemInfo(P.rarity); G.drawGem(c, P.rarity, x - 13, y - 4, 26, tm); G.hit(x - 14, y - 5, 28, 28, { info: { item: { type: 'gem', rarity: P.rarity } } });
        G.txt(c, gi.name, x, y + 30, gi.color, 11, 'center', true, true); if (P.extra) G.txt(c, `+$${P.extra}`, x, y + 44, '#ffd23a', 10, 'center'); return; }
      // cards: pick one (or leave them)
      if (P.taken) { G.txt(c, P.cards[0] && P.cards[0].kind === 'spell' ? 'Learned!' : 'Recruited!', x, y + 8, '#7dff8a', 12, 'center', true, true); return; }
      // The Take button lies right under its own cards, always; with your hand up at the foot of the screen the row moves up as far as that takes. (It used to go
      // beside the cards, where the picks of the next chest lay over it. User, 26 Dec: "Look into this UI as well. Overlapping seems to bug")
      const cw = 58, chh = 80, gap = 6, x0 = x - (P.cards.length * (cw + gap) - gap) / 2, up = t.prizes.some((Q, q) => t.open[q] && full(Q));
      if (up) y = Math.min(y, G.handTop() - 4 - Math.max(0, Math.round((G.H - 360) / 2)) - D - chh - 31);
      P.cards.forEach((cd, k) => { const cx = x0 + k * (cw + gap), cy = y - 6; G.drawOffer(c, cd, cx, cy, cw, chh, { time: tm, sel: sel[i] === k });
        G.hit(cx, cy, cw, chh, { info: cd, click: () => { const was = sel[i] === k; for (let j = 0; j < n; j++) sel[j] = null; if (!was) sel[i] = k; /* (one card in hand at a time, whichever chest it lay in: so one Take on the screen) */ G.Sfx.play('cardSelect'); } }); });
      if (sel[i] != null) G.button(c, 'Take', x - 42, y + chh + 3, 84, 28, '#3d8b4a', () => { const cd = P.cards[sel[i]], r = RN.addCard(cd); if (!r.ok) { G.toast(r.msg + ' — sell a card below to make room', '#ff7a7a'); G.Sfx.play('deny'); return; }
        P.taken = true; G.Sfx.play(r.merged ? 'tierup' : 'buy'); if (r.merged) G.toast(`${G.cardDef(r.merged).name} evolved to Tier ${r.merged.tier}!`, '#ffd23a'); RN.save(); }, { size: 16 });
      else if (P.extra) G.txt(c, `+$${P.extra}`, x, y + chh + 8, '#ffd23a', 10, 'center');
    }
    // it was a trap: the chests shudder... and spring to life
    function springBody(c, tm, cx) {
      const r = spring.t, swarm = trove, S = trove ? 3 : 4;
      if (r < 0.45) G.txt(c, NAME[t.kind], cx, 24 + G.dropTitle(D), '#fff', 20, 'center', true, true);
      G.shiftBlock(c, D, () => {
      // each springs where it stood, as the chest it was (js/mimic.js drawJaws): the one you touched first, its fellows on its heels
      if (trove) drawHoard(c, cx, 152, tm);
      for (let i = 0; i < n; i++) { const [dx, by] = spots[i], q = r - 0.45 - (i === spring.from ? 0 : 0.12 + 0.07 * i), J = G.Mimic.springAt(q, tm + i * 0.7), sh = q < 0 ? 1 : 0, jx = Math.sin(tm * 70 + i) * 3 * sh, y = by + Math.cos(tm * 55 + i) * 1.5 * sh;
        if (J) G.Mimic.drawJaws(c, trove ? i : 0, cx + dx, y, S, J, jx); else drawChest(c, trove ? i : 0, cx + dx, y, S, 0, jx); }
      if (trove) drawHoard(c, cx, 152, tm, true);
      if (r < 0.45) { // shudder
        if (!spring.growl) { spring.growl = true; G.Sfx.play('thud'); }
        G.txt(c, '...', cx, 206, '#ffd23a', 16, 'center', true, true); return;
      }
      if (!spring.snap) { spring.snap = true; G.Sfx.play('roar'); G.Sfx.play('splat'); }
      for (let i = 0; i < (swarm ? 24 : 14); i++) { const a = i * 0.45 + 0.3, d = (r - 0.45) * 160; if (d > 24 && d < 140) { c.fillStyle = i % 3 ? '#ffd23a' : '#c89a3a'; c.fillRect(cx + Math.cos(a) * d - 2, 120 - Math.sin(a) * d * 0.7 + d * d * 0.004, 4, 4); } } // coins scatter
      const sc = 1 + Math.max(0, 0.2 - (r - 0.45)) * 3;
      c.save(); c.translate(cx, 238); c.scale(sc, sc); G.txt(c, swarm ? 'MIMIC SWARM!' : "IT'S A MIMIC!", 0, 0, '#ff4a4a', 26, 'center', true, true); c.restore();
      G.txt(c, swarm ? 'All three chests were mimics. Beat them all to claim the hoard' : 'A big one. Defeat it to claim its hoard', cx, 262, '#ffd8a0', G.bodyPx('body', 12), 'center');
      if (r > 1.75 && !spring.went) { spring.went = true; G.go(G.fight('mimic', node.col)); }
      });
    }
  };

  // a prize's name and what it is, beside its picture in a 50-tall panel (its top: by): a long name takes two lines
  G.prizeName = (c, name, kind, x, by, w, col, size) => { c.font = `700 ${size}px ${G.FONT}`; const two = c.measureText(name).width > w; if (two) G.wrap(c, name, x, by + 12, w, size, col, 1.1); else G.txt(c, name, x, by + 19, col, size, 'left', true); G.txt(c, kind, x, by + (two ? 39 : 36), '#cfc6d8', 9, 'left'); };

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
      band: true, rests: 6, draw(c, tm) {
        G.treasureBackdrop(c, tm, t.kind); // (the same place the chests stood in)
        const gr = c.createRadialGradient(G.W / 2, G.H / 2 - 40, 5, G.W / 2, G.H / 2 - 40, 300); gr.addColorStop(0, 'rgba(255,200,90,0.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
        G.midBlock(c, () => this.body(c, tm));
        if (!t.taken && H.cards.every((cd) => !['ok', 'merge'].includes(RN.canAdd(cd)))) G.drawHandStrip(c, tm, G.H - 78, { noGems: true });
      },
      body(c, tm) {
        const cx = G.W / 2;
        G.txt(c, swarm ? "The Swarm's Hoard" : "The Mimic's Hoard", cx, 24, '#ffd23a', 20, 'center', true, true);
        G.txt(c, swarm ? 'Three mimics, and everything they ever swallowed' : 'Far richer than any supply cache', cx, 44, '#e8d8b8', G.bodyPx(), 'center');
        const items = [['gold']].concat(relic ? [['relic', relic]] : []).concat(gems.map((g) => ['gem', g])), bw = 132, gap = 8, x0 = cx - (items.length * (bw + gap) - gap) / 2, strip = !t.taken && H.cards.every((cd) => !['ok', 'merge'].includes(RN.canAdd(cd))), by = strip ? 53 : 58; // (strip: your hand is up at the foot: all a little higher, so that Take stands between the cards and the box; Onward goes beside the cards)
        items.forEach(([k, v], i) => { const x = x0 + i * (bw + gap); G.panel(c, x, by, bw, 50, '#1a1220');
          if (k === 'gold') { c.drawImage(G.icons.coin, x + 8, by + 9, 32, 32); G.txt(c, `+$${H.gold}`, x + 48, by + 19, '#ffd23a', 17, 'left', true, true); G.txt(c, 'gold', x + 48, by + 37, '#cfc6d8', 9, 'left'); }
          else if (k === 'relic') { const R = G.RELICS[v]; c.drawImage(G.icons[R.icon], x + 8, by + 9, 32, 32); G.prizeName(c, R.name, 'Relic', x + 46, by, bw - 54, '#ffc531', 11); G.hit(x, by, bw, 50, { info: { relic: v } }); }
          else { const gi = G.gemInfo(v); G.drawGem(c, v, x + 10, by + 11, 28, tm); G.txt(c, gi.name, x + 46, by + 19, gi.color, 11, 'left', true); G.txt(c, 'Gemstone', x + 46, by + 36, '#cfc6d8', 9, 'left'); G.hit(x, by, bw, 50, { info: { item: { type: 'gem', rarity: v } } }); } });
        if (!t.taken) {
          G.txt(c, 'Something still squirms in its belly: take one', cx, strip ? 109.5 : 119, '#e0d8ea', G.bodyPx('body', 12), 'center');
          const cw = 72, k = H.cards.length, gx = cx - (k * 84) / 2;
          H.cards.forEach((cd, i) => { const x = gx + i * 84 + 6, y = strip ? 130 : 139; /* (a picked card's lift and crest stay clear of the line) */ G.drawOffer(c, cd, x, y, cw, 100, { time: tm, sel: pick === cd, halo: G.RAR[G.cardDef(cd).rarity].idx >= 3 ? G.RAR[G.cardDef(cd).rarity].color : null });
            G.hit(x, y, cw, 100, { info: cd, click: () => { pick = pick === cd ? null : cd; G.Sfx.play('cardSelect'); } });
            if (pick === cd) G.button(c, 'Take', x - 4, y + (strip ? 100 : 109), 80, strip ? 24 : 27, '#3d8b4a', () => { const r = RN.addCard(cd); if (!r.ok) { G.toast(r.msg + ' — sell a card below to make room', '#ff7a7a'); G.Sfx.play('deny'); return; }
              t.taken = true; G.Sfx.play(r.merged ? 'tierup' : 'buy'); RN.save(); back(); }, { size: 16 }); });
        }
        if (strip) G.button(c, 'Onward', cx + (H.cards.length * 84) / 2 + 12, 176, 92, 24, '#7a4a3a', back, { size: 12 }); else G.button(c, 'Onward', cx - 50, 294, 100, 26, '#7a4a3a', back, { size: 12 }); // (well below the Take button)
      },
    };
  }

  // a treasure fight reads as one: coins and a few gems spilled across the mimics' side of the field
  { const Battle0 = G.Battle; G.Battle = (cfg) => { const B = Battle0(cfg), m = !(cfg && cfg.ship) && G.Treasure.fightMode(); if (!m) return B;
      let r = ((cfg && cfg.seed) | 0) * 9301 + 49297; const R = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; };
      const W = (cfg && cfg.w) || 640, H = (cfg && cfg.h) || 272, bits = [];
      const h0 = (here() || {}).hoard, stones = h0 && h0.gems ? h0.gems.slice(h0.relic && !(RN.s.relics || []).includes(h0.relic) ? 1 : 0).map((g) => G.gemInfo(g).color) : []; // (the stones that lie about are the ones they hoard)
      for (let i = 0; i < (m === 'swarm' ? 34 : 20); i++) bits.push({ x: W * (0.6 + R() * 0.32), y: H * (0.14 + R() * 0.74), g: stones[i] || null, ph: R() * 6 });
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
