// ===== WARCAMP — sea voyages between levels =====
// After a stage's boss, 'March on' sometimes puts the army on a ship for the crossing (G.Sea.depart). On the way:
// a pirate raid (their ship comes alongside and boards), merfolk with a kraken (kill every tentacle and the kraken
// lets go; the merfolk surrender their loot), or a calm day's fishing (boots, fish, treasure, sunken gems... or a
// dragon turtle that has to be fought on deck). The pending voyage lives in RN.s.voyage, so a reload resumes it.
// The ship itself is a battlefield terrain (G.ShipTerrain) with the same interface as js/terrain.js.
(() => {
  const A = G.Art, PI = Math.PI;
  const hash = (n) => { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return (n >>> 0) / 4294967296; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const CACHE = new Map();

  // ---------------------------------------------------------------------------------------------------------
  // the ship: deck, bulwarks, masts and props, with the sea all round it
  // ---------------------------------------------------------------------------------------------------------
  const MOOD = { // sea colours per event: [deep, mid, light crest]
    pirates: { sea: ['#123a58', '#1e5878', '#7ab8d8'], chop: 1, sky: 0.15 },
    merfolk: { sea: ['#0c2a3e', '#164660', '#5a98b8'], chop: 1.3, sky: 0.3 },
    turtle: { sea: ['#145068', '#207088', '#8ad0e8'], chop: 0.7, sky: 0 },
    fishing: { sea: ['#165a74', '#227a94', '#9ad8ee'], chop: 0.45, sky: 0 },
    soul: { sea: ['#0a3a30', '#1c7a62', '#8affd0'], chop: 0.5, sky: 0.3 }, // the crossing into the last world: a sea of soul ectoplasm
  };
  const SOUL_FOAM = ['#e4fff2', '#8af0c4', '#c4ffe2']; // pale ectoplasmic froth (in place of white foam)
  // is this crossing the one into the last world? (its seas, wakes and spray are soul ectoplasm)
  const soulCrossing = () => { const s = G.Run && G.Run.s, v = s && s.voyage; return !!(v && G.BIOMES && v.to >= G.BIOMES.length - 3); };
  G.Sea = Object.assign(G.Sea || {}, { soulSea: (...a) => soulSea(...a), soulCrossing: () => soulCrossing() }); // (js/terrain.js: the last world's ectoplasm ponds)
  // the ectoplasm's life over a stretch of its surface (k: pixel scale): slow, thick swells of paler slime, a glow welling
  // up from below, motes of light, and now and then a face rising out of it, mouth agape, that thins away into a wisp
  function soulSea(ctx, time, x0, y0, x1, y1, seed, k = 1) {
    if (x1 - x0 < 2 || y1 - y0 < 2) return; const w = x1 - x0, h = y1 - y0, area = w * h / (k * k);
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
    const nS = Math.max(2, Math.round(area / 1800)); // swells: long, slow, translucent humps rolling across
    for (let i = 0; i < nS; i++) { const hy = hash(seed + i * 17), sp = (3 + hash(seed + i * 5) * 4) * k, len = (40 + hash(seed + i * 3) * 70) * k, y = y0 + hy * h, x = x0 + (((hash(seed + i * 11) * (w + len) + time * sp) % (w + len)) + w + len) % (w + len) - len;
      const th = (1.5 + hash(seed + i * 7) * 2.5) * k, a = 0.11 + 0.06 * Math.sin(time * 0.6 + i);
      ctx.fillStyle = `rgba(120,255,200,${a})`; ctx.beginPath(); ctx.ellipse(x + len / 2, y, len / 2, th, 0, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(220,255,240,${a * 1.2})`; ctx.fillRect(Math.round(x + len * 0.3), Math.round(y - th * 0.6), Math.round(len * 0.35), Math.max(1, Math.round(k))); }
    const nG = Math.max(2, Math.round(area / 3000)); // a glow welling up from below, pulsing
    for (let i = 0; i < nG; i++) { const gx = x0 + hash(seed + i * 23 + 1) * w, gy = y0 + hash(seed + i * 29 + 2) * h, r = (16 + hash(seed + i * 31) * 24) * k, a = 0.14 + 0.1 * (0.5 + 0.5 * Math.sin(time * 0.8 + i * 2.1));
      const gr = ctx.createRadialGradient(gx, gy, 0, gx, gy, r); gr.addColorStop(0, `rgba(110,255,190,${a})`); gr.addColorStop(1, 'rgba(110,255,190,0)'); ctx.fillStyle = gr; ctx.fillRect(gx - r, gy - r, r * 2, r * 2); }
    const nM = Math.max(3, Math.round(area / 700)); // motes of light drifting up off the surface
    for (let i = 0; i < nM; i++) { const P = 2.5 + hash(seed + i * 41) * 3, ph = (time / P + hash(seed + i * 43)) % 1, cyc = Math.floor(time / P + hash(seed + i * 43));
      const mx = x0 + hash(cyc * 13 + i * 7 + seed) * w + Math.sin(time * 1.3 + i) * 2 * k, my = y0 + hash(cyc * 19 + i * 3 + seed) * h - ph * 10 * k;
      ctx.globalAlpha = Math.sin(ph * PI) * 0.85; ctx.fillStyle = i % 3 ? '#9affd0' : '#e8fff4'; ctx.fillRect(Math.round(mx), Math.round(my), Math.max(1, Math.round(k)), Math.max(1, Math.round(k))); }
    ctx.globalAlpha = 1;
    const nF = Math.max(1, Math.round(area / 9000)); // faces rising out of it
    for (let i = 0; i < nF; i++) { const P = 4.5 + hash(seed + i * 53) * 3.5, t = time / P + hash(seed + i * 59), ph = t % 1, cyc = Math.floor(t);
      const fx = x0 + (0.08 + hash(cyc * 37 + i * 11 + seed) * 0.84) * w, fy = y0 + (0.15 + hash(cyc * 41 + i * 13 + seed) * 0.8) * h, rise = ph * 12 * k, a = Math.sin(Math.min(1, ph * 1.4) * PI) * 0.55;
      if (a <= 0.02) continue; const fw = 3.2 * k, fh = 4.2 * k, y = fy - rise, sw = Math.sin(time * 2 + i) * k * (0.5 + ph);
      ctx.fillStyle = `rgba(170,255,215,${a * 0.35})`; ctx.beginPath(); ctx.ellipse(fx + sw * 0.5, y + fh * 1.3, fw * 0.7, fh * 1.1, 0, 0, 7); ctx.fill(); // the wisp trailing below it
      ctx.fillStyle = `rgba(200,255,228,${a})`; ctx.beginPath(); ctx.ellipse(fx + sw, y, fw, fh, 0, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(10,40,30,${a * 1.2})`; ctx.fillRect(Math.round(fx + sw - fw * 0.55), Math.round(y - fh * 0.35), Math.max(1, Math.round(k)), Math.max(1, Math.round(1.6 * k))); ctx.fillRect(Math.round(fx + sw + fw * 0.25), Math.round(y - fh * 0.35), Math.max(1, Math.round(k)), Math.max(1, Math.round(1.6 * k)));
      ctx.fillRect(Math.round(fx + sw - k * 0.6), Math.round(y + fh * 0.25), Math.max(1, Math.round(1.4 * k)), Math.max(1, Math.round((1.4 + Math.sin(time * 3 + i) * 0.6) * k))); // eyes and an agape mouth
      ctx.fillStyle = `rgba(160,255,210,${a * 0.6})`; ctx.fillRect(Math.round(fx - fw * 1.4), Math.round(fy + 1), Math.round(fw * 2.8), Math.max(1, Math.round(k))); } // a ring where it broke the surface
    ctx.restore();
  }
  // The ship sails to the LEFT: a pointed bow under a raised forecastle at the far left, the main deck (the battlefield)
  // and a rounded stern with its taffrail at the right. E is how far the forecastle stands above the main deck. Its
  // break, the bulkhead down to the main deck, is seen leaning (as a camera over the middle of the deck sees a wall off
  // to its left): its top edge at FB, its foot on the main deck at FX. The forecastle is scenery: the fight starts at FX.
  function layout(W, H) {
    const RT = 48, DK = 66, NR = H - 22, WL = H - 5, MID = Math.round((DK + NR) / 2);
    const E = 14, SX = 12, BW = 62, FB = 64, FX = 76, BX = W - 46, TIP = W - 6;
    return { RT, DK, NR, WL, MID, E, SX, BW, FB, FX, QX: FX, BX, TIP, Y0: DK + 4, Y1: NR - 4 };
  }
  const SHEER = 6; // the forecastle's rails sweep up toward the bow
  // the outline at column x: [far rail top, deck's far edge, near rail top, waterline, deck height] (null: open water).
  // A negative height marks a column of the forecastle's break (its leaning face, -height at that column)
  function cols(L, x) {
    if (x < L.SX || x > L.TIP) return null;
    if (x >= L.FX) {
      if (x < L.BX) return [L.RT, L.DK, L.NR, L.WL, 0];
      const f = clamp((x - L.BX) / (L.TIP - L.BX), 0, 1), k = 0.42 * (1 - Math.sqrt(Math.max(0, 1 - f * f))); // the stern rounds in to its transom
      const nr = L.NR - (L.NR - L.MID) * k; return [L.RT + (L.MID - L.RT) * k, L.DK + (L.MID - L.DK) * k, nr, nr + (L.WL - L.NR), 0];
    }
    if (x >= L.FB) { const t = (x - L.FB) / (L.FX - L.FB), h = L.E * (1 - t), f0 = cols(L, L.FB - 1);
      return [mix(f0[0], L.RT, t), L.DK - h, L.NR - h, L.WL, -h]; }
    const E = L.E, s = SHEER * ((L.FB - x) / L.FB) ** 2, c = L.MID - E;
    let rt = L.RT - E - 4 - s, dk = L.DK - E, nr = L.NR - E - s * 0.6;
    if (x < L.BW) { const e = ((L.BW - x) / (L.BW - L.SX)) ** 1.25; // the bow narrows to its stem
      rt = mix(rt, c - 10 - s, e); dk = mix(dk, c - 3, e); nr = mix(nr, c + 2 - s * 0.6, e); }
    const hullH = L.WL - L.NR + E; let wl = Math.min(L.WL, nr + hullH + s * 0.6);
    if (x < L.SX + 10) wl = Math.min(wl, nr + 4 + (x - L.SX) / 10 * (hullH - 4)); // the stem rakes aft to the waterline
    return [rt, dk, nr, Math.max(nr + 4, wl), E];
  }

  // the deck and hull, baked once into a canvas (transparent where the sea shows)
  function bakeShip(W, H, seed) {
    const key = `ship2:${W}x${H}:${seed}`; if (CACHE.has(key)) return CACHE.get(key);
    const L = layout(W, H), [c, g] = A.canvas(W, H), im = g.createImageData(W, H), d = im.data;
    const put = (x, y, col, k = 1) => { const i = (y * W + x) * 4; d[i] = clamp(col[0] * k, 0, 255); d[i + 1] = clamp(col[1] * k, 0, 255); d[i + 2] = clamp(col[2] * k, 0, 255); d[i + 3] = 255; };
    const PLANK = rgb('#9a6a40'), TAR = rgb('#2a1a0e'), NAIL = rgb('#3a2c22'), RAIL = rgb('#b08458'), BULW = rgb('#6e4a2c'), STAN = rgb('#4e3220'), HULL = rgb('#4a2e1a'), WALE = rgb('#c8a050'), SLIME = rgb('#3a5a3a'), PORT = rgb('#6a2a1e');
    const PH = 8, PL = 78, s0 = (seed * 131) | 0, D0 = L.DK - L.E; // D0: the forecastle's planking is laid from its own far edge
    const plank = (x, y, ry, fc) => { // one deck pixel: planks along the ship, tarred seams, butt joints, nail rows, grain and wear
      const row = Math.floor(ry / PH) + (fc ? 50 : 0), yy = ((ry % PH) + PH) % PH, ro = Math.floor(hash(s0 + row * 7) * PL);
      const pxl = (x + ro) % PL, pid = Math.floor((x + ro) / PL) + row * 1000, h1 = hash(s0 + pid * 3), h2 = hash(s0 + pid * 5 + 1);
      let col = PLANK, k = 0.9 + h1 * 0.16;
      if (!fc) k *= 1 + 0.07 * Math.exp(-(((y - L.MID) / 46) ** 2)); // a worn, paler walkway down the middle
      if (Math.sin(x * (0.05 + h2 * 0.04) + yy * 0.8 + h2 * 20) > 0.84) k *= 0.88; // grain
      if (Math.sin(x * 0.013 + h1 * 9 + yy * 0.3) > 0.97) k *= 0.85;
      const kx = Math.floor(h2 * (PL - 12)) + 6; if (Math.abs(pxl - kx) < 3 && Math.abs(yy - 4) < 2 && (Math.abs(pxl - kx) === 2 || Math.abs(yy - 4) === 1)) k *= 0.72; // a knot
      if (yy === 0) { col = TAR; k = 1; } else if (yy === 1) k *= 1.12;
      if (pxl === 0) { col = TAR; k = 1; } else if (pxl === 1) k *= 1.1;
      if ((pxl === 3 || pxl === PL - 3) && (yy === 2 || yy === 6)) { col = NAIL; k = 1; }
      if (x % 36 === 18 && (yy === 2 || yy === 6) && pxl > 4 && pxl < PL - 4) { col = NAIL; k = 1.15; } // nail rows over the deck beams
      return [col, k]; };
    for (let x = 0; x < W; x++) {
      const o = cols(L, x); if (!o) continue;
      const [rt, dk, nr, wl, ev] = o, fc = ev > 0, brk = ev < 0, t = brk ? (x - L.FB) / (L.FX - L.FB) : 0;
      const stern = x > L.TIP - 6; // the taffrail: the stern bulwark's inner face and its cap, seen leaning
      for (let y = Math.max(0, Math.floor(rt)); y < Math.min(H, Math.ceil(wl)); y++) {
        if (stern && y < nr + 4) { const cx = x - (L.TIP - 6), cap = cx >= 5;
          if (cap) { put(x, y, RAIL, (x === L.TIP ? 0.75 : 1.2) * (0.95 + hash(s0 + (y >> 4)) * 0.1)); continue; }
          const sy = (y + 3) % 22 < 2; put(x, y, sy ? STAN : BULW, (0.62 + cx * 0.07) * (sy ? 1 : 0.95 + hash(s0 + cx * 7 + (y >> 3)) * 0.1)); continue; }
        if (y < rt + 4) { // far rail cap: light, lit along its top
          const k = y < rt + 1 ? 1.22 : y < rt + 3 ? 1 : 0.62; put(x, y, RAIL, k * (0.95 + hash(s0 + (x >> 4)) * 0.1) * (fc ? 1.04 : 1)); continue; }
        if (y < dk) { // the bulwark's inner face: strakes, stanchions, a pin rail
          const sx = (x + 7) % 40, st = sx < 3, sy = (y - rt - 4) % 3;
          let k = st ? (sx === 0 ? 1.25 : 0.8) : (sy === 0 ? 0.72 : 1) * (0.92 + hash(s0 + ((y - rt) / 3 | 0) * 17 + (x >> 5)) * 0.12);
          if (Math.abs(y - (rt + 7)) < 1 && !st) k = 0.85 + (x % 9 === 0 ? 0.7 : 0); // the pin rail, with belaying pins
          k *= 0.82 + (y - rt) / Math.max(1, dk - rt) * 0.2; put(x, y, st ? STAN : BULW, k); continue; }
        if (y < nr) {
          if (brk) { // the forecastle's break: a planked bulkhead in its own shade, a door to the space under the forecastle
            const yd = y + L.E * (1 - t), door = yd > L.MID + 20 && yd < L.MID + 34 && t > 0.12 && t < 0.95;
            let k = 0.4 + (1 - t) * 0.3 + ((x - L.FB) % 2 ? 0 : 0.07); if (x === L.FB) k = 0.95; // lit along its top edge
            if ((x - L.FB) % 2 === 1 && t < 0.9) k *= 0.82; // the planks' seams (they run athwartships, one above the next)
            if ((Math.round(yd) - L.DK) % 30 < 2) k *= 0.8; // the frames behind them
            if (door) { const edge = yd < L.MID + 22 || yd > L.MID + 32; put(x, y, edge ? STAN : rgb('#3a2414'), edge ? 1.1 : 0.85 + (Math.round(yd) % 4 === 0 ? -0.15 : 0)); continue; }
            put(x, y, BULW, k); continue; }
          let [col, k] = plank(x, y, fc ? y - D0 : y - L.DK, fc);
          if (fc) { k *= 1.12; if (x >= L.FB - 2) k *= x === L.FB - 1 ? 1.32 : 1.12; // up in the light; the deck's lit nosing at the break
            if (x < L.BW && (y < dk + 2 || y >= nr - 2)) { col = y < dk + 2 ? STAN : PLANK; k = y < dk + 2 ? 1.05 : 0.82; } } // the margin planks round the bow
          k *= y < dk + 6 ? 0.68 + (y - dk) * 0.055 : 1; // the bulwark's shadow
          if (!fc && x < L.FX + 18) k *= 0.5 + (x - L.FX) * 0.028; // the forecastle's shadow across the main deck
          put(x, y, col, k); continue; }
        if (y < nr + 4) { const k = y < nr + 1 ? 1.25 : y < nr + 3 ? 1.02 : 0.6; put(x, y, RAIL, k * (fc ? 1.04 : 1)); continue; } // near rail cap
        // the hull's outer face: strakes, an ochre wale, gunport lids, weed at the waterline
        const hy = y - nr - 4, sy = hy % 3; let col = HULL, k = (sy === 0 ? 0.7 : 1) * (0.94 + hash(s0 + (hy / 3 | 0) * 31 + (x >> 5)) * 0.1);
        if (hy >= 2 && hy < 6) { col = WALE; k = hy === 2 ? 1.15 : hy === 5 ? 0.7 : 0.95; }
        if (fc && hy >= 14 && hy < 17) { col = WALE; k = hy === 14 ? 1.05 : hy === 16 ? 0.62 : 0.85; } // a second wale round the bow
        if (!fc && !brk && x % 64 > 20 && x % 64 < 29 && hy >= 7 && hy < 13 && x > L.FX + 10 && x < L.BX) { col = PORT; k = (x % 64 === 21 || hy === 7) ? 1.25 : 0.9; }
        if (x < L.BW) k *= 0.8 + (x - L.SX) / (L.BW - L.SX) * 0.2; // the bow's flank turns from the light
        if (y >= wl - 2) { col = SLIME; k = 0.9; }
        put(x, y, col, k);
      }
    }
    g.putImageData(im, 0, 0);
    const E = L.E, C = L.MID - E; // C: the forecastle's centre line
    // the break's balustrade: turned posts along the forecastle's edge, a capping rail, a gap where the stairs come up
    const SY0 = L.MID - 10, SY1 = L.MID + 10;
    for (let yd = L.DK + 3; yd < L.NR - 2; yd += 6) { if (yd > SY0 - 3 && yd < SY0 + 9) continue; const y = yd - E;
      g.fillStyle = '#3a2414'; g.fillRect(L.FB - 3, y - 7, 3, 7); g.fillStyle = '#d0a070'; g.fillRect(L.FB - 3, y - 6, 1, 5); g.fillStyle = '#8a5c34'; g.fillRect(L.FB - 2, y - 4, 1, 2); }
    for (const [a, b] of [[L.DK + 1, SY0 - 2], [SY0 + 9, L.NR - 3]]) { g.fillStyle = '#4a2e18'; g.fillRect(L.FB - 4, a - E - 9, 4, b - a + 1); g.fillStyle = '#c89a68'; g.fillRect(L.FB - 4, a - E - 9, 1, b - a + 1); g.fillStyle = '#a07448'; g.fillRect(L.FB - 3, a - E - 9, 2, b - a + 1); }
    // the stairs: a flight against the break, climbing from the main deck toward the far side up to the gap in the
    // balustrade, each tread's riser facing us; a handrail on posts along its open side
    { const N = 5, x0 = L.FX - 1, x1 = L.FX + 11, top = SY0 + 2, dep = 6;
      for (let k = N; k >= 1; k--) { const h = k * E / N, yd = top + (N - k) * dep, ya = Math.round(yd - h), yb = Math.round(yd + dep - h);
        g.fillStyle = '#2a1a0e'; g.fillRect(x0, ya - 1, x1 - x0 + 1, yb - ya + Math.round(E / N) + 2);
        g.fillStyle = '#c8986a'; g.fillRect(x0, ya, x1 - x0, yb - ya); g.fillStyle = '#e8bc8c'; g.fillRect(x0, ya, x1 - x0, 1); g.fillStyle = '#a87a4c'; g.fillRect(x0 + 3, ya + 1, 1, yb - ya - 1); // the tread
        g.fillStyle = '#6a4424'; g.fillRect(x0, yb, x1 - x0, Math.round(E / N)); g.fillStyle = '#4a2e18'; g.fillRect(x0, yb + Math.round(E / N) - 1, x1 - x0, 1); } // its riser, facing us
      const foot = top + N * dep; g.fillStyle = '#4a2e18'; g.fillRect(x1, Math.round(top - E), 2, foot - Math.round(top - E) + 1); // the open side's stringer
      for (let k = 0; k <= N; k++) { const yd = top + (N - k) * dep + 2, h = k * E / N; g.fillStyle = '#3a2414'; g.fillRect(x1, Math.round(yd - h - 8), 2, 8); g.fillStyle = '#d0a070'; g.fillRect(x1, Math.round(yd - h - 8), 1, 7); }
      for (let i = 0; i <= 30; i++) { const u = i / 30, yd = mix(foot + 2, top + 2, u), h = u * E; g.fillStyle = i % 3 ? '#b88a5a' : '#3a2414'; g.fillRect(x1, Math.round(yd - h - 9), 3, 1); }
      g.fillStyle = 'rgba(20,12,6,0.3)'; g.fillRect(x1 + 2, Math.round(top - E + 4), 4, foot - Math.round(top - E)); } // its shadow on the deck
    // the cargo hatch: a raised coaming round an iron-bound grating, its near face standing proud of the deck
    const hx = Math.round(W * 0.33), hy = L.MID - 12, hw = 38, hh = 22;
    g.fillStyle = 'rgba(20,12,6,0.28)'; g.fillRect(hx + 3, hy + hh + 3, hw, 3); g.fillRect(hx + hw + 1, hy + 2, 3, hh + 3); // its shadow
    g.fillStyle = '#3a2412'; g.fillRect(hx - 1, hy - 1, hw + 2, hh + 6); g.fillStyle = '#8a5c34'; g.fillRect(hx, hy, hw, hh); g.fillStyle = '#b8885a'; g.fillRect(hx, hy, hw, 2);
    g.fillStyle = '#6a4424'; g.fillRect(hx, hy + hh, hw, 4); g.fillStyle = '#7a5030'; g.fillRect(hx, hy + hh, hw, 1); for (let x = hx + 6; x < hx + hw; x += 9) { g.fillStyle = '#4a2e18'; g.fillRect(x, hy + hh + 1, 1, 3); } // near face of the coaming
    g.fillStyle = '#1a1008'; g.fillRect(hx + 3, hy + 3, hw - 6, hh - 5);
    for (let x = hx + 3; x < hx + hw - 3; x += 4) { g.fillStyle = '#9a6a40'; g.fillRect(x, hy + 3, 2, hh - 5); }
    for (let y = hy + 3; y < hy + hh - 2; y += 4) { g.fillStyle = '#8a5e36'; g.fillRect(hx + 3, y, hw - 6, 1); }
    g.fillStyle = '#5a5a62'; for (const x of [hx, hx + hw - 3]) { g.fillRect(x, hy, 3, 2); g.fillRect(x, hy + hh + 1, 3, 3); }
    // coiled ropes lying on the deck
    const coil = (x, y, r) => { for (let k = r; k > 1; k -= 1.6) { g.strokeStyle = '#3a2a1a'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y, k, k * 0.55, 0, 0, 7); g.stroke(); g.strokeStyle = k % 3.2 < 1.6 ? '#c8a878' : '#a8885a'; g.lineWidth = 0.9; g.stroke(); } g.fillStyle = '#c8a878'; g.fillRect(x + r - 1, y, 4, 1); };
    coil(Math.round(W * 0.47) - 16, L.MID + 16, 6); coil(Math.round(W * 0.74) + 15, L.MID - 18, 5); coil(L.FX + 26, L.DK + 10, 5); coil(Math.round(W * 0.6), L.NR - 9, 5);
    coil(54, L.DK - E + 12, 5); coil(50, L.NR - E - 12, 4); // and up on the forecastle
    // the fife rails round each mast's foot: posts, a rail and belaying pins
    for (const mx of masts(W)) { const y0 = L.MID - 4; g.fillStyle = '#3a2414'; g.fillRect(mx - 11, y0 - 5, 22, 13); g.fillStyle = '#9a6a40'; g.fillRect(mx - 10, y0 - 4, 20, 11); g.fillStyle = '#6a4424'; g.fillRect(mx - 8, y0 - 2, 16, 7);
      g.fillStyle = '#c8a070'; g.fillRect(mx - 10, y0 - 4, 20, 1); for (let k = -8; k <= 8; k += 4) { g.fillStyle = '#e8d0a0'; g.fillRect(mx + k, y0 - 6, 1, 2); g.fillRect(mx + k, y0 + 6, 1, 2); } }
    // pitch stains and scuffs
    const R = A.rng(seed + 77);
    for (let i = 0; i < 26; i++) { const x = L.FX + 16 + R() * (L.BX - L.FX - 26), y = L.DK + 8 + R() * (L.NR - L.DK - 14); g.globalAlpha = 0.1 + R() * 0.12; g.fillStyle = R() < 0.6 ? '#2a1a0e' : '#d8c0a0'; g.beginPath(); g.ellipse(x, y, 2 + R() * 7, 1 + R() * 2, 0, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    // the forecastle's capstan: a drum with its bars shipped, on a round pawl rim; its cable runs forward to the hawse
    { const cx = 50, cy = C + 18; g.fillStyle = 'rgba(20,12,6,0.3)'; g.beginPath(); g.ellipse(cx + 4, cy + 4, 9, 4, 0, 0, 7); g.fill();
      g.fillStyle = '#2a1a0e'; g.beginPath(); g.ellipse(cx, cy + 1, 8, 4, 0, 0, 7); g.fill(); g.fillStyle = '#6a4424'; g.beginPath(); g.ellipse(cx, cy, 7, 3.4, 0, 0, 7); g.fill(); // the rim
      g.fillStyle = '#2a1a0e'; g.fillRect(cx - 5, cy - 8, 10, 8); g.fillStyle = '#8a5c34'; g.fillRect(cx - 4, cy - 8, 8, 8); for (let k = -3; k <= 3; k += 2) { g.fillStyle = '#6a4424'; g.fillRect(cx + k, cy - 7, 1, 7); } g.fillStyle = '#b8885a'; g.fillRect(cx - 4, cy - 8, 1, 8); // the drum's whelps
      g.fillStyle = '#2a1a0e'; g.beginPath(); g.ellipse(cx, cy - 8, 6, 3, 0, 0, 7); g.fill(); g.fillStyle = '#b08050'; g.beginPath(); g.ellipse(cx, cy - 8, 5, 2.2, 0, 0, 7); g.fill(); g.fillStyle = '#5a5a62'; g.fillRect(cx - 1, cy - 9, 2, 2);
      for (let k = 0; k < 4; k++) { const a = k * PI / 2 + 0.4, ex = cx + Math.cos(a) * 12, ey = cy - 8 + Math.sin(a) * 5; g.strokeStyle = '#2a1a0e'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy - 8); g.lineTo(ex, ey); g.stroke(); g.strokeStyle = '#c09058'; g.lineWidth = 1; g.stroke(); }
      for (let i = 0; i <= 14; i++) { const u = i / 14, x = mix(cx - 7, L.SX + 9, u), y = mix(cy - 2, C - 2, u) + Math.sin(u * PI) * 2; g.fillStyle = i % 2 ? '#5a5a62' : '#2a2a30'; g.fillRect(Math.round(x), Math.round(y), 2, 1); } }
    // the bow: the stem post, raked from its head down to the waterline, with a gilded scroll at its head
    { const hd = cols(L, L.SX), top = Math.round(hd[0]) - 2; for (let y = top; y < L.MID + 16; y++) { const u = (y - top) / (L.MID + 16 - top), x = Math.round(L.SX - 2 + u * 10);
        g.fillStyle = '#2a1a0e'; g.fillRect(x, y, 4, 1); g.fillStyle = y < top + 6 ? '#a07040' : '#5a3a20'; g.fillRect(x + 1, y, 2, 1); }
      g.fillStyle = '#e0b040'; g.fillRect(L.SX - 1, top + 1, 2, 1); g.fillRect(L.SX - 2, top + 2, 1, 2); g.fillRect(L.SX - 1, top + 4, 2, 1); g.fillStyle = '#8a6018'; g.fillRect(L.SX, top + 2, 1, 2); }
    // the cathead and the anchor hanging on the bow's flank, its ring in the hawse
    { const ax = 34, o = cols(L, ax), ny = Math.round(o[2]); g.fillStyle = '#2a1a0e'; g.fillRect(ax - 3, ny - 1, 7, 4); g.fillStyle = '#9a6a40'; g.fillRect(ax - 2, ny, 5, 2); // the cathead
      g.fillStyle = '#141418'; g.fillRect(ax - 1, ny + 3, 3, 16); g.fillStyle = '#5a5a66'; g.fillRect(ax, ny + 3, 1, 15); // the shank
      g.fillStyle = '#141418'; g.fillRect(ax - 6, ny + 6, 13, 3); g.fillStyle = '#7a5030'; g.fillRect(ax - 5, ny + 7, 11, 1); // the stock
      for (const sd of [-1, 1]) { for (let k = 0; k < 6; k++) { g.fillStyle = '#141418'; g.fillRect(ax + sd * k, ny + 19 - Math.round(k * k * 0.18), 2, 2); } g.fillStyle = '#3a3a44'; g.fillRect(ax + sd * 6 - (sd < 0 ? 1 : 0), ny + 13, 2, 4); } // arms and flukes
      g.fillStyle = '#5a5a66'; g.fillRect(ax, ny + 1, 1, 2); const hz = Math.round(cols(L, 22)[2]) + 8; g.fillStyle = '#0a0604'; g.fillRect(21, hz, 4, 3); g.fillStyle = '#6a6a78'; g.fillRect(20, hz - 1, 6, 1); } // the hawse hole
    const out = { c, L };
    CACHE.set(key, out); return out;
  }
  const masts = (W) => [Math.round(W * 0.47), Math.round(W * 0.74)];

  // small prop sprites (cached): barrels, crates, cannons, the wheel, lanterns
  function prop(kind, v = 0) {
    const key = 'sp:' + kind + ':' + v; if (CACHE.has(key)) return CACHE.get(key);
    let c, g, ax, ay;
    if (kind === 'barrel') { [c, g] = A.canvas(13, 16); ax = 6; ay = 15;
      g.fillStyle = '#2a1a0e'; g.beginPath(); g.ellipse(6.5, 8.5, 6, 7.5, 0, 0, 7); g.fill(); g.fillStyle = '#8a5a30'; g.beginPath(); g.ellipse(6.5, 8.5, 5, 6.5, 0, 0, 7); g.fill();
      for (let x = 2; x < 12; x += 2) { g.fillStyle = x % 4 ? '#7a4e28' : '#9a6a3a'; g.fillRect(x, 3, 1, 11); }
      g.fillStyle = '#4a4a52'; g.fillRect(1, 5, 11, 1); g.fillRect(1, 12, 11, 1); g.fillStyle = '#8a8a96'; g.fillRect(2, 5, 3, 1); g.fillRect(2, 12, 3, 1);
      g.fillStyle = '#2a1a0e'; g.beginPath(); g.ellipse(6.5, 3, 5, 2, 0, 0, 7); g.fill(); g.fillStyle = '#b08050'; g.beginPath(); g.ellipse(6.5, 3, 4, 1.4, 0, 0, 7); g.fill(); g.fillStyle = '#6a4424'; g.fillRect(4, 3, 5, 1);
      g.fillStyle = 'rgba(255,240,200,0.25)'; g.fillRect(3, 6, 1, 6); }
    else if (kind === 'crate') { [c, g] = A.canvas(15, 14); ax = 7; ay = 13;
      g.fillStyle = '#2a1a0e'; g.fillRect(0, 2, 15, 12); g.fillStyle = '#c0905a'; g.fillRect(1, 3, 13, 3); g.fillStyle = '#9a6a3a'; g.fillRect(1, 6, 13, 7);
      for (let y = 7; y < 13; y += 2) { g.fillStyle = '#7a5028'; g.fillRect(1, y, 13, 1); } g.fillStyle = '#6a4424'; g.fillRect(1, 6, 2, 7); g.fillRect(12, 6, 2, 7);
      g.strokeStyle = '#6a4424'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(3, 12); g.lineTo(12, 7); g.stroke(); g.fillStyle = '#d8b880'; g.fillRect(6, 3, 1, 10); g.fillRect(1, 4, 13, 1); }
    else if (kind === 'cannonUp' || kind === 'cannonDown') { const up = kind === 'cannonUp'; [c, g] = A.canvas(18, 20); ax = 9; ay = up ? 15 : 12;
      g.fillStyle = '#2a1a0e'; g.fillRect(2, up ? 8 : 4, 14, 9); g.fillStyle = '#7a4e28'; g.fillRect(3, up ? 9 : 5, 12, 7); g.fillStyle = '#a07040'; g.fillRect(3, up ? 9 : 5, 12, 1); // carriage
      for (const x of [1, 14]) { g.fillStyle = '#1a1008'; g.fillRect(x, up ? 12 : 6, 3, 5); g.fillStyle = '#5a3a20'; g.fillRect(x + 1, up ? 13 : 7, 1, 3); } // trucks
      if (up) { g.fillStyle = '#141418'; g.fillRect(6, 0, 6, 12); g.fillStyle = '#3a3a44'; g.fillRect(7, 0, 4, 11); g.fillStyle = '#6a6a78'; g.fillRect(7, 1, 1, 9); g.fillStyle = '#141418'; g.fillRect(8, 12, 2, 3); }
      else { g.fillStyle = '#141418'; g.fillRect(6, 7, 6, 13); g.fillStyle = '#3a3a44'; g.fillRect(7, 8, 4, 12); g.fillStyle = '#6a6a78'; g.fillRect(7, 9, 1, 9); g.fillStyle = '#0a0a0c'; g.fillRect(7, 18, 4, 2); g.fillStyle = '#141418'; g.fillRect(8, 4, 2, 3); } }
    else if (kind === 'wheel') { [c, g] = A.canvas(24, 30); ax = 12; ay = 29;
      g.fillStyle = '#2a1a0e'; g.fillRect(9, 14, 6, 15); g.fillStyle = '#8a5a30'; g.fillRect(10, 15, 4, 13); g.fillStyle = '#b08050'; g.fillRect(10, 15, 1, 13);
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + v * 0.1; g.strokeStyle = '#2a1a0e'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(12, 11); g.lineTo(12 + Math.cos(a) * 11, 11 + Math.sin(a) * 11); g.stroke(); g.strokeStyle = '#a07040'; g.lineWidth = 1; g.stroke(); }
      g.strokeStyle = '#2a1a0e'; g.lineWidth = 3; g.beginPath(); g.arc(12, 11, 7, 0, 7); g.stroke(); g.strokeStyle = '#c09058'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = '#c8a050'; g.fillRect(11, 10, 3, 3); }
    else if (kind === 'lantern') { [c, g] = A.canvas(9, 26); ax = 4; ay = 25;
      g.fillStyle = '#2a1a0e'; g.fillRect(3, 6, 3, 20); g.fillStyle = '#6a4424'; g.fillRect(4, 7, 1, 18); g.fillStyle = '#1a1414'; g.fillRect(1, 0, 7, 8); g.fillStyle = '#ffd060'; g.fillRect(2, 2, 5, 4); g.fillStyle = '#fff4c0'; g.fillRect(3, 3, 2, 2); g.fillStyle = '#3a3030'; g.fillRect(0, 0, 9, 1); }
    else if (kind === 'bucket') { [c, g] = A.canvas(14, 16); ax = 5; ay = 15;
      g.fillStyle = '#2a1a0e'; g.fillRect(1, 7, 8, 8); g.fillStyle = '#8a5a30'; g.fillRect(2, 8, 6, 6); g.fillStyle = '#5a5a62'; g.fillRect(1, 9, 8, 1); g.fillStyle = '#3a7ab0'; g.fillRect(2, 7, 6, 1);
      g.strokeStyle = '#8a6a40'; g.lineWidth = 1; g.beginPath(); g.moveTo(9, 15); g.lineTo(13, 1); g.stroke(); g.fillStyle = '#d8d0b8'; g.fillRect(11, 0, 3, 3); } // and a mop
    else if (kind === 'flag') { [c, g] = A.canvas(4, 40); ax = 2; ay = 39; g.fillStyle = '#2a1a0e'; g.fillRect(1, 0, 2, 40); g.fillStyle = '#a07040'; g.fillRect(1, 0, 1, 40); g.fillStyle = '#c8a050'; g.fillRect(0, 0, 4, 2); }
    const o = { c, ax, ay }; CACHE.set(key, o); return o;
  }
  const blit = (ctx, p, x, y, flip) => { if (flip) { ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(-1, 1); ctx.drawImage(p.c, -p.ax, -p.ay); ctx.restore(); } else ctx.drawImage(p.c, Math.round(x - p.ax), Math.round(y - p.ay)); };

  // footprint shapes (as js/terrain.js), stamped into the deck's decal canvas
  const seg = (u, v, u1, v1, u2, v2) => { const du = u2 - u1, dv = v2 - v1, t = clamp(((u - u1) * du + (v - v1) * dv) / (du * du + dv * dv), 0, 1); return Math.hypot(u - u1 - du * t, v - v1 - dv * t); };
  const ell = (u, v, cu, cv, ru, rv) => ((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2 <= 1;
  function inFoot(u, v, kind, s) {
    const tr = Math.max(0.07, 0.55 / s);
    switch (kind) {
      case 'bare': if (ell(u, v, 0.1, 0, 0.3, 0.2) || ell(u, v, -0.33, 0, 0.17, 0.15)) return true; for (const tv of [-0.16, -0.05, 0.05, 0.15]) if (Math.hypot(u - (0.46 - Math.abs(tv) * 0.4), v - tv) <= tr * 1.15) return true; return false;
      case 'claw': if (ell(u, v, -0.12, 0, 0.22, 0.2)) return true; for (const tv of [-0.13, 0, 0.13]) if (seg(u, v, 0.06, tv * 0.6, 0.52, tv * 2) <= tr * 0.8) return true; return seg(u, v, -0.3, 0, -0.5, 0) <= tr * 0.7;
      case 'paw': if (ell(u, v, -0.06, 0, 0.2, 0.22)) return true; for (const [tu, tv] of [[0.3, -0.09], [0.3, 0.09], [0.22, -0.24], [0.22, 0.24]]) if (Math.hypot(u - tu, v - tv) <= Math.max(0.09, tr)) return true; return false;
      default: return ell(u, v, 0.12, 0, 0.36, 0.2) || ell(u, v, -0.36, 0, 0.14, 0.17);
    }
  }

  G.ShipTerrain = function (biomeIdx, seed, opts = {}) {
    const W = opts.w || 640, H = opts.h || 272, kind = opts.ship || 'fishing', SOUL = opts.soul != null ? !!opts.soul : soulCrossing(), M = SOUL ? MOOD.soul : MOOD[kind] || MOOD.fishing, L = layout(W, H);
    const FOAM = SOUL ? SOUL_FOAM : ['#ffffff', '#c8e8f4', '#e8f8ff'];
    const SH = bakeShip(W, H, (seed % 997) + 1), R = A.rng((seed || 1) + 999);
    const T = { W, H, CS: 4, kind, L, trees: [], decor: [], campX: L.FX + 2, wallX: L.BX + 6, Y0: L.Y0, Y1: L.Y1, fx: [], ship: true, soul: SOUL, foam: FOAM };
    // ---- wind (one per crossing, gusting) ----
    const WR = A.rng((seed || 1) + 4242), WDIR = WR() < 0.75 ? -1 : 1, WBASE = (kind === 'fishing' ? 0.35 : 0.7) + WR() * 0.4, WP = [WR() * 6.28, WR() * 6.28, WR() * 6.28];
    T.windAt = (t) => WDIR * WBASE * (0.72 + 0.22 * Math.sin(t * 0.31 + WP[0]) + 0.16 * Math.sin(t * 0.83 + WP[1]) + 0.08 * Math.sin(t * 2.1 + WP[2]));
    T.windDrift = (t) => WDIR * WBASE * (0.72 * t - 0.22 / 0.31 * Math.cos(t * 0.31 + WP[0]) - 0.16 / 0.83 * Math.cos(t * 0.83 + WP[1]) - 0.08 / 2.1 * Math.cos(t * 2.1 + WP[2]));
    T.windDir = WDIR; G.wind = T.windAt;
    // ---- the decal layer: blood, footprints, scorch marks, splintered planks ----
    const [dc, dg] = A.canvas(W, H);
    const CB = 4, bw = Math.ceil(W / CB), bh = Math.ceil(H / CB), blood = new Float32Array(bw * bh), fire = new Float32Array(bw * bh), burnt = new Uint8Array(bw * bh);
    const cell = (x, y) => { const i = (x / CB) | 0, j = (y / CB) | 0; return i < 0 || j < 0 || i >= bw || j >= bh ? -1 : j * bw + i; };
    const onDeck = (x, y) => { if (x < L.FX || x > L.TIP - 6) return false; const o = cols(L, x); return !!o && y >= o[1] && y < o[2]; }; // the main deck only (the forecastle is scenery)
    const seamY = (y) => L.DK + Math.round((y - L.DK) / 8) * 8;
    T.bleed = (x, y, amt, col) => { if (!onDeck(x, y)) return; const red = !col || col === 'red'; const i = cell(x, y); if (i >= 0 && red) blood[i] = Math.min(1.5, blood[i] + amt); // (only real blood is tracked about by feet)
      const a = clamp(0.25 + amt * 0.5, 0, 0.75) * (red ? 1 : col[3]); dg.fillStyle = red ? `rgba(${110 + (R() * 30 | 0)},8,10,${a})` : `rgba(${col[0]},${col[1]},${col[2]},${a})`; dg.beginPath(); dg.ellipse(x + (R() - 0.5) * 2, y, 1.5 + amt * 5 + R() * 2, 0.8 + amt * 1.6, 0, 0, 7); dg.fill();
      const sy = seamY(y); if (Math.abs(sy - y) < 4 && amt > 0.2 && (red || col[3] >= 0.8)) { dg.fillStyle = red ? `rgba(90,4,6,${a * 0.8})` : `rgba(${col[0] * 0.8 | 0},${col[1] * 0.8 | 0},${col[2] * 0.8 | 0},${a * 0.8})`; dg.fillRect(Math.round(x - amt * 9), sy, Math.round(amt * 18) + 1, 1); } }; // a spill runs along the seam
    T.footstep = (x, y, ang, size, kind2 = 'boot', flat = 1) => {
      if (!onDeck(x, y)) return; const i = cell(x, y), bl = i >= 0 ? blood[i] : 0;
      const s = Math.max(1.6, size), ca = Math.cos(ang), sa = Math.sin(ang), rr = Math.ceil(s * 0.7) + 2;
      dg.fillStyle = bl > 0.05 ? `rgba(110,10,12,${clamp(0.2 + bl * 0.5, 0, 0.7)})` : `rgba(40,24,12,${s >= 6 ? 0.2 : 0.11})`; // tracked blood, or the damp print of a sea-wet foot
      for (let py = (y - rr) | 0; py <= y + rr; py++) for (let px = (x - rr) | 0; px <= x + rr; px++) { const dx = px + 0.5 - x, dy = (py + 0.5 - y) / flat, u = (dx * ca + dy * sa) / s, v = (-dx * sa + dy * ca) / s; if ((G.footShape || inFoot)(u, v, kind2, s)) dg.fillRect(px, py, 1, 1); }
      if (bl > 0.05) { // the blood is carried away on the feet: the next prints fade
        for (let k = 1; k <= 3; k++) { const j = cell(x + ca * k * 4, y + sa * k * 4); if (j >= 0) blood[j] = Math.max(blood[j], bl * (0.7 - k * 0.15)); } blood[i] *= 0.8; } };
    T.crater = (x, y, r) => { if (!onDeck(x, y)) return; r = Math.max(3, Math.min(14, r)); // splintered planks: a dark hole with torn, pale edges
      dg.fillStyle = 'rgba(20,12,6,0.85)'; dg.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, k = r * (0.6 + R() * 0.5); dg.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k * 0.55); } dg.fill();
      for (let i = 0; i < 7; i++) { const a = R() * PI * 2, k = r * (0.7 + R() * 0.4); dg.fillStyle = R() < 0.5 ? '#d8b080' : '#b08050'; dg.fillRect(Math.round(x + Math.cos(a) * k), Math.round(y + Math.sin(a) * k * 0.55), 1 + (R() * 3 | 0), 1); }
      if (T.onSpawn) T.onSpawn('splinters', x, y); };
    T.crack = (x, y) => T.crater(x, y, 5);
    T.scorch = (x, y, r) => { if (!onDeck(x, y)) return; dg.fillStyle = 'rgba(16,10,6,0.45)'; dg.beginPath(); dg.ellipse(x, y, r, r * 0.55, 0, 0, 7); dg.fill(); };
    T.trample = () => {}; T.knockTreesNear = () => {}; T.isWater = () => false;
    T.solidsAt = (y) => (y > L.DK - 6 && y < L.NR + 6 ? [{ x0: 0, x1: L.FX - 2, h: 400, side: 1 }] : []); // the forecastle (as js/terrain.js's castle): bodies thrown against its break slide down onto the main deck
    // ---- fire on the planks: catches slowly (sea-damp wood), burns, spreads a little, leaves scorch ----
    const burning = new Set();
    T.ignite = (x, y, r, chance = 1) => { for (let yy = y - r; yy <= y + r; yy += CB) for (let xx = x - r; xx <= x + r; xx += CB) { if (Math.hypot(xx - x, yy - y) > r || !onDeck(xx, yy)) continue; const i = cell(xx, yy); if (i < 0 || burnt[i] || fire[i] > 0) continue; if (R() < chance * 0.35) { fire[i] = 2 + R() * 2.5; burning.add(i); } } };
    T.fireAt = (x, y) => { const i = cell(x, y); return i >= 0 && fire[i] > 0; };
    T.burningCount = () => burning.size;
    // ---- wet patches (a wave across the deck), spray at the bow, gulls ----
    const wet = [], spray = [], gulls = [];
    T.wet = (x, y, r) => { if (wet.length < 60 && onDeck(x, y)) wet.push({ x, y, r, t: 7 }); };
    for (let i = 0; i < (kind === 'fishing' ? 5 : 3); i++) gulls.push({ x: R() * W, y: 4 + R() * 26, s: 14 + R() * 18, ph: R() * 6, dir: R() < 0.5 ? -1 : 1, hi: R() < 0.5 });
    let acc = 0;
    T.update = (dt) => {
      acc += dt;
      if (acc >= 0.1) { const st = acc; acc = 0;
        for (const i of [...burning]) { fire[i] -= st; const x = (i % bw) * CB + 2, y = ((i / bw) | 0) * CB + 2;
          if (R() < st * 0.25) { const j = i + [1, -1, bw, -bw][(R() * 4) | 0]; if (j >= 0 && j < fire.length && !burnt[j] && !fire[j] && onDeck((j % bw) * CB + 2, ((j / bw) | 0) * CB + 2)) { fire[j] = 1.5 + R() * 2; burning.add(j); } }
          if (fire[i] <= 0) { fire[i] = 0; burning.delete(i); burnt[i] = 1; dg.fillStyle = 'rgba(14,8,4,0.55)'; dg.fillRect(x - 3, y - 2, 6, 4); if (T.onSpawn && R() < 0.3) T.onSpawn('smoke', x, y); } }
        for (const w of wet) w.t -= st; for (let k = wet.length - 1; k >= 0; k--) if (wet[k].t <= 0) wet.splice(k, 1); }
      if (kind !== 'fishing' && R() < dt * 1.6) spray.push({ x: L.SX - 4 + R() * 10, y: L.MID - 4 + (R() - 0.5) * 34, z: 0, vx: 20 + R() * 30, vy: (R() - 0.5) * 30, vz: 40 + R() * 50, t: 1 });
      for (const p of spray) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 160 * dt; }
      for (let k = spray.length - 1; k >= 0; k--) if (spray[k].t <= 0 || spray[k].z < 0) spray.splice(k, 1);
      for (const q of gulls) q.x += q.dir * q.s * dt;
    };

    // ---- the sea: rows of crests flowing past toward the stern, foam along the hull ----
    const [sDeep, sMid, sLite] = M.sea, chop = M.chop;
    function sea(ctx, time, y0, y1, xa = 0, xb = W, flat) {
      if (y1 <= y0 || xb <= xa) return; const gr = ctx.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, flat ? sMid : sDeep); gr.addColorStop(1, sMid); ctx.fillStyle = gr; ctx.fillRect(xa, y0, xb - xa, y1 - y0);
      const clip = xa > 0 || xb < W; if (clip) { ctx.save(); ctx.beginPath(); ctx.rect(xa, y0, xb - xa, y1 - y0); ctx.clip(); }
      for (let r = 0, y = y0 + 2; y < y1 - 1; r++, y += 4) { const sp = (16 + r * 4) * (SOUL ? 0.4 : 1), n = Math.ceil(W / 22) + 2, off = hash(r * 13 + 5) * 200; // (ectoplasm crawls)
        for (let i = 0; i < n; i++) { const hi = hash(i * 7 + r * 101), x = ((((i * 22 + off + time * sp * (0.6 + chop * 0.4)) % (n * 22)) + n * 22) % (n * 22)) - 22, len = (3 + hi * 7) * (0.6 + chop * 0.5), dy = Math.sin(time * 1.6 + i + r) * chop;
          if (x + len < xa || x > xb) continue;
          ctx.fillStyle = hi < 0.5 ? sLite : sMid; ctx.globalAlpha = 0.35 + hi * 0.4; ctx.fillRect(Math.round(x), Math.round(y + dy), Math.round(len), 1);
          if (hi > 0.8) { ctx.fillStyle = FOAM[0]; ctx.globalAlpha = 0.6; ctx.fillRect(Math.round(x + len * 0.4), Math.round(y + dy) - 1, 2, 1); } } }
      ctx.globalAlpha = 1; if (clip) ctx.restore();
      if (SOUL) soulSea(ctx, time, xa, y0, xb, y1, ((y0 * 31 + xa * 7) | 0) + 11);
      for (let i = 0; i < 10; i++) { const k = Math.floor(time * 2 + i * 0.37), h1 = hash(k * 31 + i), x = xa + h1 * (xb - xa), y = y0 + hash(k * 17 + i) * (y1 - y0); if (((time * 2 + i * 0.37) % 1) < 0.4) { ctx.fillStyle = SOUL ? FOAM[2] : '#ffffff'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); } } // sun glints
    }
    function foamLine(ctx, time, ys, dir) { // churning foam where the hull meets the water
      for (let x = 0; x < W; x += 2) { const o = cols(L, x); if (!o || (dir < 0 && (x < L.FX || x >= L.BX))) continue; const y = dir < 0 ? o[0] : o[3], n = Math.sin(x * 0.21 + time * 4.2) + Math.sin(x * 0.07 - time * 2.3);
        if (n > -0.6) { ctx.fillStyle = n > 0.7 ? FOAM[0] : FOAM[1]; ctx.globalAlpha = 0.55 + n * 0.2; ctx.fillRect(x, Math.round(y + (dir < 0 ? -1 - (n > 0.5 ? 1 : 0) : (n > 0.5 ? 1 : 0))), 2, 1); } }
      ctx.globalAlpha = 1; }
    function bowWave(ctx, time) { // the stem cuts a white V through the water, spreading aft along both flanks
      for (let k = 0; k < 22; k++) { const t = ((time * 0.8 + k / 22) % 1), x = L.SX + 8 + t * 74, spread = 3 + t * 30, a = (1 - t) * 0.75;
        ctx.globalAlpha = a; ctx.fillStyle = k % 3 ? FOAM[2] : FOAM[0]; ctx.fillRect(Math.round(x), Math.round(L.MID - 18 - spread), 3, 1); ctx.fillRect(Math.round(x), Math.round(L.MID + 16 + spread), 3, 1);
        if (t < 0.35) { ctx.globalAlpha = a * 0.6; ctx.fillRect(Math.round(x - 2), Math.round(L.MID + 17 + spread * 0.5), 2, 1); } }
      ctx.globalAlpha = 1; }

    // ---- what lies alongside: the pirate ship, or the kraken ----
    T.kraken = kind === 'merfolk' ? { x: Math.round(W * 0.64), state: 'lurk', t: 0, blink: 2, angry: 0 } : null;
    T.pirate = kind === 'pirates' ? { x0: Math.round(W * 0.34), rail: 26, planks: [Math.round(W * 0.56), Math.round(W * 0.8)], hooks: [Math.round(W * 0.44), Math.round(W * 0.66), Math.round(W * 0.9)], masts: [Math.round(W * (0.34 + 0.66 * 0.42)), Math.round(W * (0.34 + 0.66 * 0.84))], recoil: 0 } : null;
    T.gunY = T.pirate ? T.pirate.rail + 8 : null;
    T.gunX = (ax, i) => { const P = T.pirate; if (!P) return ax - 20; const gx = Math.max(P.x0 + 10, Math.min(W - 10, ax + (i % 2 ? 14 : -14))); return Math.round(gx / 26) * 26 + 6; };
    // the pirate ship lies alongside beyond our far rail, bow to the left like ours. Farther off, it is seen at a lower angle,
    // so its whole deck is foreshortened into the strip above our rail: its far bulwark at the top edge, its deck with guns,
    // hatch and crew, masts from the centre line, then its near rail and the black hull side. Baked once; it bobs as one piece
    let PB = null;
    function bakePirate() {
      const P = T.pirate, OY = 4, Hc = L.RT + OY, [c, g] = A.canvas(W, Hc), im = g.createImageData(W, Hc), d = im.data, x0 = P.x0, ry0 = P.rail, wl = L.RT - 3;
      const FR = 1, FD = 6, YC = Math.round((FD + ry0) / 2); // its far rail's top, its deck's far edge, its centre line
      const HZ = rgb('#7a98a8'), put = (x, y, col, k = 1, hz = 0) => { const yy = y + OY; if (yy < 0 || yy >= Hc || x < 0 || x >= W) return; const i = (yy * W + x) * 4;
        for (let j = 0; j < 3; j++) d[i + j] = clamp(mix(col[j] * k, HZ[j], hz), 0, 255); d[i + 3] = 255; };
      const DECK = rgb('#9a8064'), TARP = rgb('#2a1e14'), RAILP = rgb('#6a4a30'), H1 = rgb('#2a1612'), H2 = rgb('#3a2018'), RED = rgb('#8a1a14'), WEED = rgb('#2a3a2a'), BULP = rgb('#4a3020');
      const bow = (x) => clamp((x0 + 34 - x) / 52, 0, 1) ** 1.6; // 0 amidships .. 1 at the stem
      const at = (x) => { const e = bow(x); return [mix(FR, YC - 5, e), mix(FD, YC - 2, e), mix(ry0, YC + 1, e), mix(wl, YC + 12, e)]; };
      for (let x = Math.max(0, x0 - 24); x < W; x++) { if (x < x0 + 34 && bow(x) >= 0.999) continue; const [fr, fd, ry, wy] = at(x);
        for (let y = Math.floor(fr); y < Math.min(wl + 1, Math.ceil(wy)); y++) {
          if (y < fr + 2) { put(x, y, RAILP, y < fr + 1 ? 1.3 : 0.8, 0.22); continue; } // its far rail cap
          if (y < fd) { const st = (x + 3) % 22 < 2; put(x, y, st ? H1 : BULP, (st ? 1 : 0.9 + (y - fr) * 0.05) * (0.95 + hash(x >> 4) * 0.1), 0.18); continue; } // the far bulwark's inner face
          if (y < ry) { // the deck: weathered planks (foreshortened: thin rows), hazier toward the far side; its bulwark's shade along the far edge
            const row = y - Math.floor(fd), ro = Math.floor(hash(row * 13 + 7) * 50), px = (x + ro) % 50, h1 = hash(row * 31 + Math.floor((x + ro) / 50) * 7);
            let col = DECK, k = 0.84 + h1 * 0.16; if (row % 2 === 0) k *= 0.82; if (px === 0) { col = TARP; k = 1; }
            if (Math.sin(x * 0.07 + row * 2.3) > 0.92) k *= 0.88; if (y < fd + 2) k *= 0.74;
            put(x, y, col, k, clamp((ry0 - y) / (ry0 - FD), 0, 1) * 0.22); continue; }
          if (y < ry + 3) { put(x, y, RAILP, y < ry + 1 ? 1.4 : y < ry + 2 ? 1.05 : 0.62); continue; } // its near rail cap, lit along its top
          const hy = y - ry - 3; let col = hy % 3 === 0 ? H1 : H2, k = 0.95 + hash(hy * 17 + (x >> 5)) * 0.1; // its hull: black strakes, a red wale, weed at the water
          if (hy >= 9 && hy < 12) { col = RED; k = hy === 9 ? 1.3 : hy === 11 ? 0.75 : 1; }
          if (x < x0 + 20) k *= 0.75 + (1 - bow(x)) * 0.25; // the bow's flank turns from the light
          if (y >= wy - 2) { col = WEED; k = 0.9; }
          put(x, y, col, k); } }
      g.putImageData(im, 0, 0); g.translate(0, OY);
      // its stem: a dark timber raked from the head down to the waterline
      { const sx = Math.ceil(x0 + 34 - 52 * 0.999 ** (1 / 1.6)); for (let y = YC - 6; y < YC + 13; y++) { const x = sx + Math.round((y - YC + 6) * 0.35); g.fillStyle = '#0e0806'; g.fillRect(x - 1, y, 3, 1); g.fillStyle = '#4a3020'; g.fillRect(x, y, 1, 1); } }
      // gunports, lids hauled up (the guns are run out each frame)
      const ports = []; for (let gx = Math.ceil((x0 + 14) / 26) * 26 + 2; gx < W - 6; gx += 26) { ports.push(gx); g.fillStyle = '#060404'; g.fillRect(gx, ry0 + 5, 8, 6); g.fillStyle = '#6a1410'; g.fillRect(gx, ry0 + 3, 8, 2); g.fillStyle = '#a02a1e'; g.fillRect(gx, ry0 + 3, 8, 1); }
      const avoid = (x, r) => P.planks.some((p) => Math.abs(p - x) < r + 6) || P.hooks.some((h) => Math.abs(h - x) < r + 3) || P.masts.some((m) => Math.abs(m - x) < r + 10);
      // deck guns on their trucks, run out at both rails; a hatch and a capstan on the centre line; kegs, a crate, coils
      const gun = (x, y, dn) => { g.fillStyle = 'rgba(10,6,2,0.35)'; g.fillRect(x - 2, y + 2, 7, 2); g.fillStyle = '#1a0e08'; g.fillRect(x - 3, y - 1, 7, 4); g.fillStyle = '#5a3a24'; g.fillRect(x - 2, y, 5, 2);
        g.fillStyle = '#141418'; g.fillRect(x - 1, dn ? y + 1 : y - 4, 3, 5); g.fillStyle = '#4a4a56'; g.fillRect(x, dn ? y + 1 : y - 4, 1, 4); };
      for (let x = x0 + 40; x < W - 12; x += 34) { if (!avoid(x, 4)) gun(x, ry0 - 4, true); if (!avoid(x + 17, 4)) gun(x + 17, FD + 2, false); }
      { const hx = Math.round(x0 + (W - x0) * 0.62), hy = YC - 3; g.fillStyle = 'rgba(10,6,2,0.35)'; g.fillRect(hx + 2, hy + 6, 24, 2); g.fillStyle = '#1a1008'; g.fillRect(hx - 1, hy - 1, 26, 8); g.fillStyle = '#6a5038'; g.fillRect(hx, hy, 24, 6); g.fillStyle = '#9a7a5a'; g.fillRect(hx, hy, 24, 1);
        g.fillStyle = '#0a0604'; g.fillRect(hx + 2, hy + 1, 20, 3); for (let x = hx + 2; x < hx + 22; x += 3) { g.fillStyle = '#6e5a46'; g.fillRect(x, hy + 1, 1, 3); } g.fillStyle = '#4a3424'; g.fillRect(hx, hy + 5, 24, 1); }
      { const cx = Math.round(x0 + (W - x0) * 0.18), cy = YC; g.fillStyle = 'rgba(10,6,2,0.35)'; g.fillRect(cx - 2, cy + 2, 9, 2); g.fillStyle = '#1a0e08'; g.fillRect(cx - 4, cy - 4, 8, 7); g.fillStyle = '#6a4a30'; g.fillRect(cx - 3, cy - 4, 6, 6); g.fillStyle = '#a07a56'; g.fillRect(cx - 3, cy - 4, 6, 1); g.fillStyle = '#3a2a1a'; g.fillRect(cx - 7, cy - 3, 14, 1); }
      const keg = (x, y) => { g.fillStyle = 'rgba(10,6,2,0.35)'; g.fillRect(x - 1, y + 2, 5, 1); g.fillStyle = '#1a0e08'; g.fillRect(x - 2, y - 3, 5, 6); g.fillStyle = '#7a5434'; g.fillRect(x - 1, y - 3, 3, 5); g.fillStyle = '#3a3a44'; g.fillRect(x - 2, y - 1, 5, 1); g.fillStyle = '#a07a56'; g.fillRect(x - 1, y - 3, 3, 1); };
      for (const [fx, y] of [[0.09, YC + 2], [0.11, YC + 5], [0.46, YC + 4], [0.48, YC + 1], [0.5, YC + 5], [0.96, YC + 3]]) { const x = Math.round(x0 + (W - x0) * fx); if (!avoid(x, 3)) keg(x, y); }
      for (const fx of [0.3, 0.76]) { const x = Math.round(x0 + (W - x0) * fx), y = YC + 4; g.strokeStyle = '#1a120a'; g.lineWidth = 1.2; for (let r = 4; r > 1; r -= 1.3) { g.beginPath(); g.ellipse(x, y, r, r * 0.4, 0, 0, 7); g.stroke(); } g.strokeStyle = '#a08a68'; g.lineWidth = 0.6; for (let r = 4; r > 1; r -= 1.3) { g.beginPath(); g.ellipse(x, y, r, r * 0.4, 0, 0, 7); g.stroke(); } }
      // its masts on the centre line: fife rails, iron-hooped posts rising out of view, shrouds fanning down to chainplates at both rails
      for (const mx of P.masts) {
        for (const sd of [-1, 1]) for (const [ty, rail] of [[ry0 + 1, true], [FR + 1, false]]) { const bx = mx + sd * (rail ? 20 : 12); for (let k = 0; k < 3; k++) { const ax = mx + sd * (2 + k), bx2 = bx + sd * k * 3, n = Math.ceil((ty + OY) / 1.5); for (let i = 0; i <= n; i++) { const u = i / n; g.fillStyle = i % 2 ? '#3a3026' : '#140e0a'; g.fillRect(Math.round(mix(ax, bx2, u)), Math.round(mix(-OY, ty, u)), 1, 1); } }
          if (rail) { g.fillStyle = '#141418'; g.fillRect(bx - 1, ry0 + 2, 6, 3); g.fillStyle = '#5a5a66'; g.fillRect(bx, ry0 + 2, 1, 2); } }
        g.fillStyle = 'rgba(10,6,2,0.35)'; g.fillRect(mx - 6, YC + 3, 16, 2); g.fillStyle = '#1a0e08'; g.fillRect(mx - 8, YC - 3, 16, 7); g.fillStyle = '#5a4030'; g.fillRect(mx - 7, YC - 2, 14, 5); g.fillStyle = '#8a6a4c'; g.fillRect(mx - 7, YC - 2, 14, 1); for (let k = -5; k <= 5; k += 3) { g.fillStyle = '#c8b090'; g.fillRect(mx + k, YC - 4, 1, 2); }
        g.fillStyle = '#0e0806'; g.fillRect(mx - 3, -OY, 7, YC + OY + 1); g.fillStyle = '#4a3020'; g.fillRect(mx - 2, -OY, 5, YC + OY + 1); g.fillStyle = '#6e4e34'; g.fillRect(mx - 1, -OY, 1, YC + OY + 1);
        g.fillStyle = '#2a2a30'; g.fillRect(mx - 3, 3, 7, 1); }
      return { c, OY, ports, YC };
    }
    function pirateShip(ctx, time) {
      const P = T.pirate, x0 = P.x0, ry = P.rail, bob = Math.round(Math.sin(time * 1.1) * 1.2), wl = L.RT - 3, PS = PB || (PB = bakePirate());
      ctx.drawImage(PS.c, 0, bob - PS.OY);
      for (const gx of PS.ports) { const rc = P.recoil > 0 && Math.abs(gx + 4 - (P.lastGun || 0)) < 14 ? 2 : 0; ctx.fillStyle = '#2a2a30'; ctx.fillRect(gx + 2, ry + 6 + bob + rc, 4, 6 - rc); ctx.fillStyle = '#5a5a66'; ctx.fillRect(gx + 2, ry + 11 + bob, 4, 1); }
      // its jackstaff at the bow, the Jolly Roger streaming in the wind
      const fx = x0 + 18, wnd = T.windAt(time), sg = Math.sign(wnd || 1), fb = PS.YC + 2 + bob;
      ctx.fillStyle = '#1a1008'; ctx.fillRect(fx, -4, 2, fb + 4); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(fx - 2, fb - 1, 6, 3);
      for (let i = 0; i < 22; i++) { const fl = Math.sin(time * 6 - i * 0.5) * (1 + i * 0.08), x = fx + 1 + sg * (1 + i), y0 = bob + fl, h = 12 - i * 0.12; ctx.fillStyle = '#141014'; ctx.fillRect(Math.round(x), Math.round(y0), 1, Math.round(h)); }
      const sk = fx + 1 + sg * 10, sy = 3 + bob + Math.sin(time * 6 - 4.5); ctx.fillStyle = '#f0ece0'; ctx.fillRect(Math.round(sk) - 2, Math.round(sy), 4, 3); ctx.fillRect(Math.round(sk) - 1, Math.round(sy) + 3, 2, 1);
      ctx.fillStyle = '#141014'; ctx.fillRect(Math.round(sk) - 1, Math.round(sy) + 1, 1, 1); ctx.fillRect(Math.round(sk) + 1, Math.round(sy) + 1, 1, 1);
      ctx.fillStyle = '#f0ece0'; for (let k = -3; k <= 3; k++) { ctx.fillRect(Math.round(sk) + k, Math.round(sy) + 6 + k * 0.5, 1, 1); ctx.fillRect(Math.round(sk) + k, Math.round(sy) + 6 - k * 0.5, 1, 1); }
      if (P.crew) P.crew(ctx, time, bob); // its crew, lining the deck behind the rail
      // churning water between the hulls
      for (let x = Math.max(0, x0 - 16); x < W; x += 2) { const n = Math.sin(x * 0.3 + time * 5) + Math.sin(x * 0.11 - time * 3); if (n > -0.4) { ctx.fillStyle = n > 0.8 ? FOAM[0] : FOAM[1]; ctx.globalAlpha = 0.7; ctx.fillRect(x, wl + (n > 0.6 ? 0 : 1), 2, 1); } }
      ctx.globalAlpha = 1;
    }
    function rope(ctx, x1, y1, x2, y2, sag, col = '#b8986a', dark = '#2a1e12') {
      const n = Math.max(4, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 2));
      for (let pass = 0; pass < 2; pass++) for (let i = 0; i <= n; i++) { const t = i / n, x = mix(x1, x2, t), y = mix(y1, y2, t) + Math.sin(t * PI) * sag; ctx.fillStyle = pass ? (i % 2 ? col : dark) : dark; if (pass) ctx.fillRect(Math.round(x), Math.round(y), 1, 1); else ctx.fillRect(Math.round(x) - 0, Math.round(y) + 1, 1, 1); } }
    function boardingGear(ctx, time) { // grappling lines and gangplanks over our far rail (drawn over the bulwark)
      const P = T.pirate, ry = P.rail + Math.sin(time * 1.1) * 1.2;
      for (const hx of P.hooks) { const sw = Math.sin(time * 1.3 + hx) * 1.5; rope(ctx, hx + 8, ry + 1, hx, L.RT + 1, 3 + sw);
        ctx.fillStyle = '#1a1a20'; ctx.fillRect(hx - 2, L.RT, 5, 3); ctx.fillStyle = '#8a8a96'; ctx.fillRect(hx - 2, L.RT + 2, 1, 2); ctx.fillRect(hx + 2, L.RT + 2, 1, 2); ctx.fillRect(hx, L.RT - 1, 1, 1); }
      for (const px of P.planks) { const y1 = ry + 2, y2 = L.DK + 9; // a plank laid from their rail over ours, cleats across it
        ctx.fillStyle = '#2a1a0e'; ctx.beginPath(); ctx.moveTo(px - 6, y1); ctx.lineTo(px + 6, y1); ctx.lineTo(px + 8, y2); ctx.lineTo(px - 8, y2); ctx.fill();
        ctx.fillStyle = '#a87848'; ctx.beginPath(); ctx.moveTo(px - 5, y1 + 1); ctx.lineTo(px + 5, y1 + 1); ctx.lineTo(px + 7, y2 - 1); ctx.lineTo(px - 7, y2 - 1); ctx.fill();
        ctx.fillStyle = '#c89868'; ctx.fillRect(px - 5, y1 + 1, 1, y2 - y1 - 2); for (let y = y1 + 5; y < y2 - 2; y += 5) { ctx.fillStyle = '#5a3a20'; ctx.fillRect(px - 5 - (y - y1) * 0.06, y, 11 + (y - y1) * 0.12, 1); }
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(px - 8, y2, 16, 2); }
    }
    function krakenBody(ctx, time) {
      const K = T.kraken; if (K.state === 'gone') return; const sink = K.state === 'retreat' ? Math.min(1, K.t / 1.6) : 0;
      const x = K.x, wl = L.RT + 2, rise = (1 - sink) * (1 + Math.sin(time * 0.9) * 0.08), top = wl - 46 * rise, rx = 60;
      // its arms trail through the water from its body to each arm over the far rail, joining it where it lies on the cap
      // (as thick as the arm itself there; the bulwark hides their lower half)
      const ARM = G.Sea.ARM, TC = [['#8a3050', '#e8a0b0', '#5a1a34'], ['#7a1e3a', '#e090a0', '#4a0e22'], ['#4a1e5a', '#c890d8', '#2a0e3a']];
      for (const tx of K.arms || []) { const u = tx.u, tr = clamp((u && u.card && u.card.tier) || 1, 1, 3), [cc, cu, cs] = TC[tr - 1], fc = (u && u.face) || -1;
        const w0 = ARM ? ARM.width(tr) : 12, ex = u ? u.x + fc * (ARM ? ARM.backX(tr) : -20) : tx.x, ey = u ? u.y + (ARM ? ARM.capY(tr) : -24) : wl - 4;
        const sx = x + Math.sign(ex - x) * 26, sy = L.RT + w0 * 0.3, n = Math.max(8, Math.ceil(Math.abs(ex - sx) / 2)), pts = []; // low in the water (mostly behind the bulwark) until it rises to the rail
        for (let i = 0; i <= n; i++) { const t = i / n, q = Math.max(0, (t - 0.7) / 0.3), px = mix(sx, ex, t), py = mix(sy, ey, q * q * (3 - 2 * q)) + Math.sin(time * 2.6 + i * 0.5) * (1 - q) * 1.4 - Math.sin(t * PI * 3 + time) * (1 - q) * 1.2, r = mix(w0 * 0.62 + 1.5, w0 * 0.5, t) * (1 - sink);
          if (r > 0.5) pts.push([px, py, r]); }
        for (const [px, py, r] of pts) { ctx.fillStyle = '#1a0814'; ctx.beginPath(); ctx.arc(px, py, r + 1, 0, 7); ctx.fill(); }
        for (const [px, py, r] of pts) { ctx.fillStyle = cs; ctx.beginPath(); ctx.arc(px + 0.4, py + 0.5, r, 0, 7); ctx.fill(); }
        for (const [px, py, r] of pts) { ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(px - 0.2, py - 0.3, r * 0.88, 0, 7); ctx.fill(); }
        for (const [px, py, r] of pts) { ctx.fillStyle = A.shade(cc, 0.22); ctx.fillRect(Math.round(px), Math.round(py - r * 0.62), 1, Math.max(1, Math.round(r * 0.28))); }
        pts.forEach(([px, py, r], i) => { if (i % 5 === 2) { ctx.fillStyle = A.shade(cc, -0.3); ctx.fillRect(Math.round(px), Math.round(py - r * 0.8), 1, Math.round(r * 1.1)); } }); // segment rings
        for (let i = 0; i < pts.length; i += 3) { const [px, py, r] = pts[i]; ctx.fillStyle = SOUL ? 'rgba(150,255,205,0.5)' : 'rgba(200,232,248,0.55)'; ctx.fillRect(Math.round(px - r), Math.round(py + r * 0.15 + Math.sin(time * 3 + i) * 0.6), Math.round(r * 2), 1); } } // the waterline across it
      if (rise <= 0.02) return;
      ctx.save(); ctx.beginPath(); ctx.rect(0, -10, W, wl + 10); ctx.clip();
      ctx.fillStyle = '#14060e'; ctx.beginPath(); ctx.ellipse(x, wl, rx + 2, wl - top + 2, 0, PI, 0); ctx.fill();
      const gr = ctx.createLinearGradient(x - rx, top, x + rx, wl); gr.addColorStop(0, '#8a3a5a'); gr.addColorStop(0.5, '#6a2244'); gr.addColorStop(1, '#3a1028'); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(x, wl, rx, wl - top, 0, PI, 0); ctx.fill();
      for (let i = 0; i < 26; i++) { const a = PI + hash(i * 7) * PI, r = hash(i * 11) * 0.85, px = x + Math.cos(a) * rx * r, py = wl + Math.sin(a) * (wl - top) * r; ctx.fillStyle = hash(i * 3) < 0.5 ? '#9a4a6a' : '#3a1028'; ctx.fillRect(Math.round(px), Math.round(py), 2 + (hash(i) * 3 | 0), 2); }
      ctx.fillStyle = 'rgba(255,220,240,0.25)'; ctx.beginPath(); ctx.ellipse(x - rx * 0.35, top + (wl - top) * 0.35, rx * 0.3, (wl - top) * 0.12, -0.3, 0, 7); ctx.fill();
      // the eye: huge, gold, a slit pupil that tracks the fight; it blinks
      const ex = x - 24, ey = wl - (wl - top) * 0.52, bl = K.blink < 0.12 ? 0.15 : 1, angry = K.angry > 0;
      ctx.fillStyle = '#14060e'; ctx.beginPath(); ctx.ellipse(ex, ey, 10, 7.5 * bl + 1, 0, 0, 7); ctx.fill();
      if (bl > 0.5) { ctx.fillStyle = angry ? '#ff7a2a' : '#ffd23a'; ctx.beginPath(); ctx.ellipse(ex, ey, 8.5, 6.5, 0, 0, 7); ctx.fill(); ctx.fillStyle = angry ? '#ffd0a0' : '#fff4a0'; ctx.fillRect(ex - 5, ey - 4, 3, 2);
        ctx.fillStyle = '#0a0206'; ctx.fillRect(Math.round(ex + 1 + Math.sin(time * 0.7) * 2), Math.round(ey - 5), 2, 10); }
      ctx.fillStyle = '#3a1028'; ctx.fillRect(ex - 11, ey - 9 * bl - 1, 22, 2);
      // the maw at the waterline: a ring of hooked teeth round a black throat, opening and closing
      const mo = 0.6 + Math.sin(time * 1.7) * 0.4 + (angry ? 0.3 : 0), mx = x + 22, my = wl - 6;
      ctx.fillStyle = '#14060e'; ctx.beginPath(); ctx.ellipse(mx, my, 16, 6 + mo * 4, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#4a0a18'; ctx.beginPath(); ctx.ellipse(mx, my + 1, 13, 4 + mo * 3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#0a0204'; ctx.beginPath(); ctx.ellipse(mx, my + 2, 9, 2 + mo * 2.5, 0, 0, 7); ctx.fill();
      for (let k = -4; k <= 4; k++) { const tx = mx + k * 3; ctx.fillStyle = '#f0e8d8'; ctx.fillRect(tx, Math.round(my - 4 - mo * 3 + Math.abs(k) * 0.5), 1, 3); ctx.fillRect(tx, Math.round(my + 3 + mo * 2.5 - Math.abs(k) * 0.4), 1, 2); }
      ctx.restore();
      // a swell of water round its body
      for (let i = -rx; i <= rx; i += 2) { const n = Math.sin(i * 0.3 + time * 3); ctx.fillStyle = n > 0.3 ? FOAM[0] : FOAM[1]; ctx.globalAlpha = 0.6 * (1 - sink * 0.5); ctx.fillRect(x + i, wl - 1 + (n > 0 ? 0 : 1), 2, 1); }
      ctx.globalAlpha = 1;
    }

    // ---- sails high above (only their feet show, billowing), their shadows on the deck, shrouds to the rail ----
    const MX = masts(W), BS = [L.SX + 20, L.MID - L.E - 2, L.SX - 30, L.MID - L.E - 34]; // the bowsprit: heel on the forecastle, its end out over the sea
    function rigging(ctx, time) {
      for (const mx of MX) { // shrouds from the masthead down to the far rail's chainplates, with ratlines
        for (const s of [-1, 1]) { const bx = mx + s * 26; for (let k = 0; k < 3; k++) rope(ctx, mx + s * 3 + k * s * 2, -30, bx + k * s * 4, L.RT + 1, 0, '#4a3a2a', '#1e140c');
          for (let y = 2; y < L.RT - 2; y += 5) { const t = (y + 30) / (L.RT + 31); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(Math.round(mix(mx + s * 3, bx, t)), y, Math.round(s * 8 * t) || 1, 1); } } }
      // the forestay from the foremast down to the bowsprit's end
      rope(ctx, MX[0] - 4, -10, BS[2] + 8, BS[3] + 5, 6, '#4a3a2a', '#1e140c');
    }
    function bowsprit(ctx, time) { // a tapering spar over the stem, gammoned to the head with iron bands, its jib furled along it
      const [hx, hy, ex, ey] = BS, n = Math.ceil(hx - ex);
      for (let i = 0; i <= n; i++) { const u = i / n, x = Math.round(mix(hx, ex, u)), y = mix(hy, ey, u), th = Math.round(mix(5, 3, u));
        ctx.fillStyle = '#1e140a'; ctx.fillRect(x, Math.round(y - th / 2) - 1, 1, th + 2); ctx.fillStyle = '#8a5c34'; ctx.fillRect(x, Math.round(y - th / 2), 1, th); ctx.fillStyle = '#c09058'; ctx.fillRect(x, Math.round(y - th / 2), 1, 1); }
      for (const u of [0.42, 0.5]) { const x = Math.round(mix(hx, ex, u)), y = Math.round(mix(hy, ey, u)); ctx.fillStyle = '#3a3a44'; ctx.fillRect(x - 1, y - 4, 2, 8); ctx.fillStyle = '#8a8a96'; ctx.fillRect(x - 1, y - 4, 1, 2); }
      for (let i = 0; i < 16; i++) { const u = 0.55 + i / 40, x = Math.round(mix(hx, ex, u)), y = Math.round(mix(hy, ey, u)) - 3 + Math.round(Math.sin(time * 3 + i) * 0.4); ctx.fillStyle = i % 3 ? '#e8dcc0' : '#b8ac90'; ctx.fillRect(x, y, 1, 2); } // the furled jib
      ctx.fillStyle = '#c8a050'; ctx.fillRect(Math.round(ex) + 1, Math.round(ey) - 2, 2, 3); // its cap
    }
    function sailDraw(ctx, mx, time) { // the course sail's foot and clews, bellied out by the wind, with its sheets made fast at the rails
      const w = T.windAt(time), belly = 3 + Math.abs(w) * 4 + Math.sin(time * 2.2 + mx) * 1.2, x0 = mx - 48, x1 = mx + 48, fy = 12 + Math.sin(time * 1.7 + mx) * 0.8;
      ctx.fillStyle = '#3a3226'; ctx.beginPath(); ctx.moveTo(x0 - 1, -1); ctx.lineTo(x1 + 1, -1); ctx.lineTo(x1 + w * 3, fy + 1); ctx.quadraticCurveTo(mx + w * 6, fy + belly + 3, x0 + w * 3, fy + 1); ctx.fill();
      const gr = ctx.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, '#c8bca0'); gr.addColorStop(clamp(0.45 + w * 0.15, 0.05, 0.95), '#f4ecd8'); gr.addColorStop(1, '#b0a488');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x0, -1); ctx.lineTo(x1, -1); ctx.lineTo(x1 + w * 3, fy); ctx.quadraticCurveTo(mx + w * 6, fy + belly + 2, x0 + w * 3, fy); ctx.fill();
      for (let k = -3; k <= 3; k++) { const sx = mx + k * 13; ctx.fillStyle = 'rgba(120,100,70,0.35)'; ctx.fillRect(sx + Math.round(w * 2), 0, 1, Math.round(fy + belly * (1 - Math.abs(k) / 4))); } // seams
      for (let k = -4; k <= 4; k++) { ctx.fillStyle = '#8a7a5a'; ctx.fillRect(mx + k * 10 + Math.round(w * 2), 6, 1, 2); } // reef points
      ctx.fillStyle = 'rgba(60,48,30,0.22)'; ctx.beginPath(); ctx.moveTo(x0 + w * 3, fy - 2); ctx.quadraticCurveTo(mx + w * 6, fy + belly, x1 + w * 3, fy - 2); ctx.lineTo(x1 + w * 3, fy); ctx.quadraticCurveTo(mx + w * 6, fy + belly + 2, x0 + w * 3, fy); ctx.fill(); // the belly's shade along the foot
      ctx.fillStyle = '#6a5a40'; ctx.fillRect(x0 + Math.round(w * 3), Math.round(fy), 2, 2); ctx.fillRect(x1 + Math.round(w * 3) - 2, Math.round(fy), 2, 2);
      rope(ctx, x0 + w * 3, fy + 1, mx - 66, L.RT + 1, 2); rope(ctx, x1 + w * 3, fy + 1, mx + 62, L.RT + 1, 2);
    }
    function sailShadows(ctx, time) { const w = T.windAt(time); ctx.fillStyle = 'rgba(10,6,2,0.07)';
      for (const mx of MX) { ctx.beginPath(); ctx.ellipse(mx + 20 + w * 6, L.MID + 18 + Math.sin(time * 0.9 + mx) * 3, 52, 26, 0, 0, 7); ctx.fill(); } }
    // ---- the ensign, on its staff at the taffrail ----
    function flag(ctx, time) { const w = T.windAt(time), fx = L.TIP - 4, by = L.MID - 2, fy = by - 58, sg = Math.sign(w || 1);
      ctx.fillStyle = '#1e140a'; ctx.fillRect(fx - 1, fy - 2, 3, by - fy + 2); ctx.fillStyle = '#a07040'; ctx.fillRect(fx, fy - 2, 1, by - fy + 1); ctx.fillStyle = '#c8a050'; ctx.fillRect(fx - 1, fy - 4, 3, 2); // the staff and its truck
      ctx.fillStyle = '#3a2414'; ctx.fillRect(fx - 3, by - 3, 7, 4); ctx.fillStyle = '#8a5c34'; ctx.fillRect(fx - 2, by - 3, 5, 2);
      for (let i = 0; i < 16; i++) { const fl = Math.sin(time * 7 - i * 0.6) * (0.5 + i * 0.1), x = fx + sg * (1 + i * (0.8 + Math.abs(w) * 0.3)), h = 10 - i * 0.1;
        ctx.fillStyle = i < 5 ? '#c83a2a' : '#e0b040'; ctx.fillRect(Math.round(x), Math.round(fy + fl), 1, Math.round(h * 0.5)); ctx.fillStyle = i < 5 ? '#e0b040' : '#c83a2a'; ctx.fillRect(Math.round(x), Math.round(fy + fl + h * 0.5), 1, Math.round(h * 0.5)); } }
    T.hooksGround = []; // extra ground-level painters (js/sea.js battle logic: the pirates waiting at their rail)
    T.drawGround = (ctx, time) => {
      sea(ctx, time, 0, L.RT + 2); sea(ctx, time + 7, L.WL - 1, H);
      // the open water round the bow and the stern, where the hull narrows
      sea(ctx, time + 3, L.RT + 2, L.WL - 1, 0, L.BW, true); sea(ctx, time + 5, L.RT + 2, L.WL - 1, L.BX, W, true);
      if (kind !== 'fishing') bowWave(ctx, time);
      if (T.pirate) pirateShip(ctx, time);
      if (T.kraken) krakenBody(ctx, time);
      foamLine(ctx, time, 0, -1); foamLine(ctx, time, 0, 1);
      ctx.drawImage(SH.c, 0, 0);
      ctx.drawImage(dc, 0, 0); bowsprit(ctx, time);
      if (wet.length) for (const w of wet) { ctx.fillStyle = `rgba(20,14,8,${Math.min(0.22, w.t / 7 * 0.22)})`; ctx.beginPath(); ctx.ellipse(w.x, w.y, w.r, w.r * 0.5, 0, 0, 7); ctx.fill(); }
      sailShadows(ctx, time);
      if (T.pirate) boardingGear(ctx, time);
      rigging(ctx, time); flag(ctx, time);
      for (const f of T.hooksGround) f(ctx, time);
    };
    // y-sorted props: masts, cannons, barrels, crates, the wheel, lanterns (kept to the rails and the stern)
    const props = [];
    const cY = L.DK + 3;
    for (const x of [Math.round(W * 0.2), Math.round(W * 0.42), Math.round(W * 0.64), Math.round(W * 0.86)]) if (!(T.pirate && T.pirate.planks.some((p) => Math.abs(p - x) < 18))) props.push({ x, y: cY, k: 'cannonUp' });
    for (const x of [Math.round(W * 0.31), Math.round(W * 0.58), Math.round(W * 0.82)]) props.push({ x, y: L.NR - 1, k: 'cannonDown' });
    props.push({ x: L.FX + 12, y: L.NR - 3, k: 'barrel' }, { x: L.FX + 22, y: L.NR - 2, k: 'barrel' }, { x: L.FX + 16, y: L.NR - 9, k: 'barrel' }, { x: L.FX + 30, y: L.NR - 3, k: 'crate' });
    props.push({ x: Math.round(W * 0.52), y: cY + 4, k: 'barrel' }, { x: Math.round(W * 0.53) + 10, y: cY + 5, k: 'crate' }, { x: Math.round(W * 0.37), y: L.NR - 3, k: 'bucket' });
    props.push({ x: Math.round(W * 0.74) - 18, y: L.MID + 14, k: 'crate' }, { x: Math.round(W * 0.74) - 26, y: L.MID + 17, k: 'barrel' });
    { const st = cols(L, L.TIP - 3); props.push({ x: L.TIP - 26, y: L.MID + 10, k: 'wheel' }, { x: L.TIP - 2, y: Math.round(st[0]) + 6, k: 'lantern' }, { x: L.TIP - 2, y: Math.round(st[2]) + 2, k: 'lantern' }); }
    props.push({ x: L.FB - 2, y: L.DK - L.E + 3, k: 'lantern' }, { x: L.FB - 2, y: L.NR - L.E - 1, k: 'lantern' }, { x: 56, y: L.NR - L.E - 18, k: 'barrel' }, { x: 62, y: L.NR - L.E - 14, k: 'barrel' });
    for (const p of props) p.spr = prop(p.k);
    function mastDraw(ctx, mx, time) { const by = L.MID - 4, w = T.windAt(time);
      ctx.fillStyle = '#1e140a'; ctx.fillRect(mx - 4, -10, 8, by + 10); ctx.fillStyle = '#7a5030'; ctx.fillRect(mx - 3, -10, 6, by + 10); ctx.fillStyle = '#a87848'; ctx.fillRect(mx - 2, -10, 2, by + 10);
      for (let y = 8; y < by - 6; y += 26) { ctx.fillStyle = '#3a3a44'; ctx.fillRect(mx - 4, y, 8, 2); ctx.fillStyle = '#8a8a96'; ctx.fillRect(mx - 3, y, 2, 1); } // iron hoops
      ctx.fillStyle = '#5a3a20'; ctx.fillRect(mx - 5, by - 2, 10, 3); // its partners at the deck
      const ly = by - 46; ctx.fillStyle = '#1a1414'; ctx.fillRect(mx + 3, ly, 5, 6); ctx.fillStyle = '#ffd060'; ctx.fillRect(mx + 4, ly + 1, 3, 4); // a lantern lashed to the mast
      void w; }
    T.drawables = (time) => {
      const out = props.map((p) => ({ y: p.y, draw: (c) => blit(c, p.spr, p.x, p.y, p.k === 'wheel' ? false : false) }));
      for (const mx of MX) out.push({ y: L.MID - 4, draw: (c) => mastDraw(c, mx, time) }, { y: L.MID - 3.99, draw: (c) => sailDraw(c, mx, time) }); // the sail over its mast
      T.fx = T.fx.filter((f) => !f.life || f.life());
      for (const f of T.fx) out.push({ y: typeof f.y === 'function' ? f.y() : f.y, draw: (c) => f.draw(c, time) });
      return out;
    };
    T.drawAmbient = (ctx, time) => {
      // flames and smoke over burning planks
      for (const i of burning) { const x = (i % bw) * CB + 2, y = ((i / bw) | 0) * CB + 2, f = Math.sin(time * 17 + i) * 1.5;
        ctx.fillStyle = '#ff6a1a'; ctx.fillRect(x - 2, Math.round(y - 4 + f), 4, 4); ctx.fillStyle = '#ffd060'; ctx.fillRect(x - 1, Math.round(y - 6 + f), 2, 3); }
      // spray off the bow
      for (const p of spray) { ctx.fillStyle = p.t > 0.5 ? FOAM[0] : FOAM[1]; ctx.globalAlpha = Math.min(1, p.t * 2); ctx.fillRect(Math.round(p.x), Math.round(p.y - p.z), 1, 1); }
      ctx.globalAlpha = 1;
      // gulls wheeling over the water (a few perch on the yards' feet)
      for (const q of gulls) { const x = ((q.x % (W + 60)) + W + 60) % (W + 60) - 30, y = q.y + Math.sin(time * 0.8 + q.ph) * 4, f = Math.sin(time * 9 + q.ph) > 0 ? 1 : 0;
        ctx.fillStyle = '#2a2a30'; ctx.fillRect(Math.round(x) - 3, Math.round(y) - f, 2, 1); ctx.fillRect(Math.round(x) + 2, Math.round(y) - f, 2, 1); ctx.fillStyle = '#f4f4f0'; ctx.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); ctx.fillRect(Math.round(x) - 2, Math.round(y) - 1 + f, 1, 1); ctx.fillRect(Math.round(x) + 2, Math.round(y) - 1 + f, 1, 1); }
      // hull overlays for tentacles rising from behind the rails (their bases hide behind the bulwark)
    };
    // pieces of bulwark redrawn over a tentacle's root, so it rises from behind the rail (js/sea.js battle logic)
    T.railOver = (c, x, far, w = 26) => { const x0 = Math.max(0, Math.round(x - w / 2)), ww = Math.min(W - x0, w);
      if (far) c.drawImage(SH.c, x0, L.RT, ww, L.DK - L.RT + 2, x0, L.RT, ww, L.DK - L.RT + 2);
      else c.drawImage(SH.c, x0, L.NR, ww, H - L.NR, x0, L.NR, ww, H - L.NR); };
    return T;
  };

  // ---------------------------------------------------------------------------------------------------------
  // the fights: armies scaled to a fortress assault of the destination sub-stage, and their battle logic
  // ---------------------------------------------------------------------------------------------------------
  const RN = () => G.Run;
  const ehpOf = (q, card, n) => n * q.hp * (card.boss ? 1.25 : 1) * (card.alphaHp || 1) / Math.max(0.1, 1 - (G.armorPct ? G.armorPct(q.armor) : Math.min(90, q.armor)) / 100); // the shared armor curve
  const dpsOf = (q, def, card, n) => n * q.atk * (card.boss ? 1.15 : 1) * (card.alphaAtk || 1) / Math.max(0.3, def.aspd || 1);
  function power(army) { let e = 0, d = 0; for (const a of army) { const def = G.UNITS[a.card.id]; if (!def) continue; const q = G.tierStats(def, a.card.tier || 1), n = a.card.n || q.count || 1; e += ehpOf(q, a.card, n); d += dpsOf(q, def, a.card, n); } return [e, d]; }
  // [hp, atk, growth per stage] on top of the fortress match (tuned with work/sea/sim.js: later warbands chew through crews faster than through a fortress)
  const TUNE = { pirates: [1.2, 1.15, 0.1], merfolk: [1.35, 1.3, 0.1], turtle: [2.9, 0.7, 0.1] };
  function reference() { // a fortress assault of this sub-stage, averaged over a few rolls
    let e = 0, d = 0; const n = 6; for (let i = 0; i < n; i++) { const [a, b] = power(RN().enemyArmy('elite', 1)); e += a; d += b; } return [e / n, d / n];
  }
  function scale(army, kind) { const [re, rd] = reference(), [me, md] = power(army), [th, ta, gr] = (G.Sea.TUNE || TUNE)[kind] || [1, 1, 0], k = 1 + (gr || 0) * (RN().s.stage - 1);
    const hk = clamp(re / Math.max(1, me) * th * k, 0.3, 20), ak = clamp(rd / Math.max(0.1, md) * ta * k, 0.3, 20);
    for (const a of army) { a.card.alphaHp = (a.card.alphaHp || 1) * hk; a.card.alphaAtk = (a.card.alphaAtk || 1) * ak; } return army; }
  const worldOf = (st) => Math.floor(st / 3) + 1;

  const SEA = G.Sea = Object.assign(G.Sea || {}, {
    CHANCE: 0.4, WORLD_CHANCE: 1, TURTLE: 0.1, TUNE, FAR: 0.72, // FAR: how big the pirates look across on their own deck
    EVENTS: [['pirates', 36], ['merfolk', 28], ['fishing', 36]],
    kinds: {
      pirates: { title: 'Pirate Raid!', won: 'Pirates repelled', reward: 8, lost: 'Overrun by pirates', lostSub: 'They plunder your coffers and sail off; the ship is still yours.' },
      merfolk: { title: 'Merfolk & the Kraken', won: 'Kraken driven off', reward: 8, lost: 'Driven from the rail', lostSub: 'The kraken batters the hull until it tires; gold goes overboard.' },
      turtle: { title: 'Dragon Turtle!', won: 'Dragon Turtle slain', reward: 8, lost: 'The turtle slips away', lostSub: 'It drags itself back over the side and dives. You keep your catch.' },
    },
    army(kind) {
      const st = RN().s.stage, rnd = RN().rnd, crewT = st <= 1 ? 1 : st <= 4 ? 2 : 3, out = [];
      const add = (id, tier, x, y, o) => out.push(Object.assign({ card: Object.assign({ id, kind: 'unit', tier, uid: 'sea' + out.length }, o || {}), x, y }));
      if (kind === 'pirates') {
        add('pirate_captain', Math.min(3, crewT + (st >= 3 ? 1 : 0)), 560, 140, { boss: true });
        for (let i = 0, n = st >= 5 ? 2 : 1; i < n; i++) add('pirate_bosun', crewT, 500 + i * 30, 100 + i * 90);
        for (let i = 0, n = 2 + Math.floor(st / 2); i < n; i++) add('pirate_deckhand', crewT, 400 + (i % 3) * 26 + rnd() * 10, 80 + ((i * 53) % 150));
        for (let i = 0, n = 1 + Math.floor(st / 3); i < n; i++) add('pirate_musketeer', crewT, 530 + rnd() * 30, 90 + ((i * 71) % 120));
      } else if (kind === 'merfolk') {
        const far = st >= 4 ? [0.4, 0.58, 0.76, 0.9] : [0.44, 0.64, 0.84], near = st >= 6 ? [0.5, 0.68, 0.86] : [0.54, 0.76];
        for (const f of far) add('kraken_tentacle', crewT, Math.round(640 * f), 60, { rail: 'far' });
        for (const f of near) add('kraken_tentacle', crewT, Math.round(640 * f), 240, { rail: 'near' });
        for (let i = 0, n = 1 + Math.floor(st / 3); i < n; i++) add('merfolk_warrior', crewT, 430 + (i % 2) * 30 + rnd() * 10, 100 + ((i * 61) % 100));
        for (let i = 0, n = st >= 5 ? 2 : 1; i < n; i++) add('merfolk_tidecaller', crewT, 540 + rnd() * 20, 120 + i * 50);
      } else if (kind === 'turtle') {
        add('dragon_turtle', worldOf(st), 520, 150, { boss: true });
      }
      return scale(out, kind);
    },
    // battle hooks for G.BattleScene (and the balance harness): boarding, tentacles rooted at the rails, the kraken's retreat
    setup(B, kind) {
      const T = B.T; if (!T || !T.ship) return; B.sea = { kind, t: 0 };
      if (kind === 'merfolk') {
        const tent = B.units.filter((u) => u.team === 1 && u.def.id === 'kraken_tentacle');
        for (const u of tent) { const far = u.card.rail !== 'near'; u.pin = [u.x, far ? T.Y0 - 3 : T.H - 11]; u.x = u.pin[0]; u.y = u.pin[1]; u.face = -1; u.rail = far ? 'far' : 'near';
          if (far) { try { u.spr = G.Art.sprite('kraken_tentacle_low', u.card.tier || 1); } catch (e) {} } } // over the far rail it arches forward (it would rear off the top of the screen)
        T.kraken.arms = tent.filter((u) => u.rail === 'far').map((u) => ({ x: u.x, u }));
        T.fx = T.fx.filter((f) => !f.rail);
        // a near arm climbs the outside of the hull and over the rail cap (drawn in front of both); froth where it leaves the sea.
        // A far arm lies over the far rail's cap and hangs down its inner face (its root, out in the water, is in the kraken's layer)
        for (const u of tent) if (u.rail === 'near') T.fx.push({ rail: true, y: () => u.y + 0.2, life: () => true, draw: (c, time) => { if (!u.alive) return;
          const w = (G.Sea.ARM ? G.Sea.ARM.width(u.card.tier) : 12) * 0.5 + 3, wy = T.L.WL + 1;
          for (let i = -w; i <= w; i += 1) { const n = Math.sin(i * 0.9 + time * 7), yy = wy - 1 + (n > 0 ? 0 : 1) - (Math.abs(i) < w - 2 ? 1 : 0); c.fillStyle = n > 0.2 ? T.foam[0] : T.foam[1]; c.fillRect(Math.round(u.x + i), yy, 1, 1); }
          for (let k = 0; k < 3; k++) { const a = time * 3 + k * 2.1, r = w + 1 + (k % 2); c.fillStyle = T.soul ? 'rgba(190,255,225,0.75)' : 'rgba(230,246,255,0.75)'; c.fillRect(Math.round(u.x + Math.cos(a) * r), Math.round(wy - 1 + Math.sin(a) * 0.8), 1, 1); } } });
        B.tickers = (B.tickers || []).filter((k) => !k.sea); const tk = (dt) => SEA.krakenTick(B, dt); tk.sea = true; B.tickers.push(tk);
      }
      if (kind === 'pirates') SEA.boardSetup(B);
    },
    krakenTick(B, dt) {
      const T = B.T, K = T.kraken, S = B.sea; if (!K) return false; K.t += dt; K.blink -= dt; if (K.blink < -0.1) K.blink = 2 + Math.random() * 3;
      const tent = B.units.filter((u) => u.team === 1 && u.def.id === 'kraken_tentacle');
      K.arms = tent.filter((u) => u.alive && u.rail === 'far').map((u) => ({ x: u.x, u }));
      if (K.angry > 0) K.angry -= dt; if (tent.some((u) => u.alive && u.flash > 0)) K.angry = 0.6;
      if (K.state === 'lurk' && tent.length && tent.every((u) => !u.alive)) { // every arm is cut: the kraken lets go
        K.state = 'retreat'; K.t = 0; B.shake = Math.max(B.shake || 0, 8); G.Sfx.play('roar'); G.Sfx.play('boom');
        if (G.Sea.splash) for (let i = 0; i < 4; i++) G.Sea.splash(B, K.x + (i - 1.5) * 30, T.L.RT + 2, 14, true);
        B.api.text(K.x, T.L.RT + 30, 'The Kraken retreats!', '#9ad8ff', 1.6); S.surrenderAt = 0.7;
      }
      if (K.state === 'retreat') {
        if (K.t > 1.7) K.state = 'gone';
        if (S.surrenderAt != null && K.t >= S.surrenderAt) { S.surrenderAt = null; // the merfolk throw down their tridents and dive for it
          const mer = B.units.filter((u) => u.team === 1 && u.alive && u.def.race === 'Merfolk');
          for (const u of mer) SEA.dive(B, u);
          if (mer.length) B.api.text(T.W * 0.6, T.L.MID - 20, 'The merfolk surrender!', '#ffd23a', 1.6);
        }
      }
      if (B.over && !S.held) { S.held = true; B.endT = Math.max(B.endT, K.state === 'lurk' ? 1.8 : 2.6); }
      return true;
    },
    dive(B, u) { // remove a unit from the fight and play it leaping over the nearest rail into the sea
      const T = B.T, f = u.spr.walk[0], far = u.y < T.L.MID, x0 = u.x, y0 = u.y, x1 = u.x + (Math.random() - 0.5) * 20, y1 = far ? T.L.RT - 2 : T.H - 2, d = { t: 0, T: 0.8 };
      u.alive = false; u.hp = 0; B.api.text(u.x, u.y - u.spr.h - 10, 'SURRENDERS', '#ffe08a', 1.3); B.api.FX.sparkle(u.x, u.y - 8, '#ffd23a', 4);
      T.fx.push({ y: () => mix(y0, y1, Math.min(1, d.t / d.T)), life: () => (d.t += 1 / 60) < d.T + 0.02, draw: (c) => { const k = Math.min(1, d.t / d.T), x = mix(x0, x1, k), y = mix(y0, y1, k) - Math.sin(k * PI) * 26;
        c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate((far ? -1 : 1) * k * 2.4 * (u.face || 1)); if ((u.face || 1) < 0) c.scale(-1, 1); c.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1; c.drawImage(f.c, -f.ax, -f.ay); c.restore();
        if (k >= 0.97 && !d.sp) { d.sp = true; if (G.Sea.splash) G.Sea.splash(B, x1, y1, 12, false); } } });
    },
    // pirates wait at their rail, then board over planks, on swinging lines and up the grapnels once the fight starts
    boardSetup(B) {
      const T = B.T, P = T.pirate, pir = B.units.filter((u) => u.team === 1); if (!P) return;
      const order = pir.slice().sort((a, b) => (a.card.boss ? 1 : 0) - (b.card.boss ? 1 : 0) || a.x - b.x);
      order.forEach((u, i) => { const land = [u.x, u.y], how = u.card.boss ? 'swing' : ['plank', 'swing', 'grapnel'][i % 3];
        const src = how === 'plank' ? P.planks[i % P.planks.length] : how === 'grapnel' ? P.hooks[i % P.hooks.length] : clamp(land[0] + 30, P.x0 + 20, T.W - 20);
        u.board = { how, land, src, at: 0.25 + i * 0.32 + (u.card.boss ? 0.6 : 0), t: 0, wait: P.x0 + 30 + ((i * 47) % Math.max(40, T.W - P.x0 - 60)) };
        u.gone = 'lurk'; u.x = -400; u.y = T.L.MID; });
      T.hooksGround = T.hooksGround.filter((f) => !f.crew);
      const deckY = (i) => P.rail - 1 - (i % 3) * 5; // ranks across its (foreshortened) deck
      const crew = (ctx, time, sbob) => { // the crew lines their deck behind the rail, jeering, cutlasses up, until each one's turn to board
        const ws = pir.map((u, i) => [u, i]).filter(([u]) => u.board && !(u.board.t > 0) && u.alive).sort((a, b) => deckY(a[1]) - deckY(b[1]));
        for (const [u, i] of ws) { const b = u.board, f = u.spr.walk[(Math.floor(time * 3 + b.wait) % 2) ? 1 : 0], hop = Math.max(0, Math.sin(time * 4 + b.wait)) * 1.5;
          ctx.save(); ctx.translate(Math.round(b.wait), Math.round(deckY(i) - hop + sbob)); ctx.scale(-SEA.FAR, SEA.FAR); ctx.drawImage(f.c, -f.ax, -f.ay); ctx.restore(); } };
      P.crew = crew;
      B.tickers = (B.tickers || []).filter((k) => !k.sea); const tk = (dt) => SEA.boardTick(B, dt, pir); tk.sea = true; B.tickers.push(tk);
    },
    boardTick(B, dt, pir) {
      const T = B.T, P = T.pirate; let busy = false; if (P.recoil > 0) P.recoil -= dt;
      for (const u of pir) { const b = u.board; if (!b || b.done) continue; busy = true; if (!u.alive) { b.done = true; continue; }
        if (B.time < b.at) continue;
        if (!b.t) { b.t = 1e-6; b.T = b.how === 'swing' ? 0.9 : b.how === 'plank' ? 0.85 : 0.7; const st = { u, b };
          if (b.how === 'swing') T.fx.push({ y: () => b.land[1], life: () => !b.done, draw: (c) => SEA.drawBoarder(c, T, st, true) });
          else T.fx.push({ y: () => b.land[1], life: () => !b.done, draw: (c) => SEA.drawBoarder(c, T, st, false) }); }
        b.t += dt;
        if (b.t >= b.T) { b.done = true; u.gone = null; u.x = b.land[0]; u.y = b.land[1]; u.z = 3; u.vz = 40; u.vx = -20; u.vy = 0; u.face = -1; u.stun = 0.12; u.retarget = 0;
          B.api.FX.dust(u.x, u.y, 8); B.shake = Math.max(B.shake || 0, 1.5); if (Math.random() < 0.45 || u.card.boss) { const w = u.card.boss ? 'AVAST!' : ['Arr!', 'Yarr!', 'Board!', 'Har har!'][(Math.random() * 4) | 0]; B.api.text(u.x, u.y - u.spr.h - 8, w, u.card.boss ? '#ff6a4a' : '#ffe0a0', u.card.boss ? 1.4 : 0.9);
            if (G.Voice) G.Voice.bark(/^merfolk/.test(u.def.id) ? 'merfolk' : u.card.boss ? 'pirateCaptain' : 'pirate', w); } // a shout as they land
          if (u.card.boss) G.Sfx.play('roar'); else G.Sfx.play('thud'); }
      }
      return busy;
    },
    drawBoarder(c, T, st, swing) { // a pirate in mid-boarding: swinging down a line, or running down a plank / vaulting the rail
      const { u, b } = st, k = clamp(b.t / b.T, 0, 1), P = T.pirate, [lx, ly] = b.land; let x, y, f;
      if (swing) { const px = b.src - 10, py = -60, r0 = [b.src, P.rail], a0 = Math.atan2(r0[1] - py, r0[0] - px), a1 = Math.atan2(ly - 10 - py, lx - px), rr = mix(Math.hypot(r0[0] - px, r0[1] - py), Math.hypot(lx - px, ly - 10 - py), k), a = mix(a0, a1, k);
        x = px + Math.cos(a) * rr; y = py + Math.sin(a) * rr + Math.sin(k * PI) * 8 + k * 10; f = u.spr.atk ? u.spr.atk[0] : u.spr.walk[0];
        c.fillStyle = '#2a1e12'; for (let i = 0; i <= 20; i++) { const t = i / 20; c.fillRect(Math.round(mix(px, x, t)), Math.round(mix(py, y - u.spr.h * 0.8, t)), 1, 1); } }
      else if (b.how === 'plank') { const sx = b.src, sy = P.rail + 2, ey = T.L.DK + 9, k1 = Math.min(1, k / 0.6), k2 = clamp((k - 0.6) / 0.4, 0, 1);
        x = k < 0.6 ? sx : mix(sx, lx, k2); y = k < 0.6 ? mix(sy, ey, k1) : mix(ey, ly, k2) - Math.sin(k2 * PI) * 10; f = u.spr.walk[Math.floor(b.t * 10) % 4]; }
      else { const sx = b.src, k1 = Math.min(1, k / 0.45), k2 = clamp((k - 0.45) / 0.55, 0, 1); x = k < 0.45 ? sx : mix(sx, lx, k2); y = k < 0.45 ? mix(T.L.RT + 10, T.L.RT + 2, k1) : mix(T.L.RT + 2, ly, k2) - Math.sin(k2 * PI) * 16; f = u.spr.walk[k < 0.45 ? 1 : 0]; }
      const sc = mix(SEA.FAR, 1, Math.min(1, k * 1.6)); // from their deck's distance to ours
      c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(-sc, sc); c.drawImage(f.c, -f.ax, -f.ay); c.restore();
    },

    // ---- the voyage ----
    depart() { // called by 'March on' once the run has moved to the next stage: maybe a crossing by sea
      // only when the army crosses into a new world (1-3 → 2-1, 2-3 → 3-1), and then always: two crossings a run, about as
      // many voyages as the old 38% chance at every in-world step gave
      const s = RN().s; if (!s || s.stage <= 0 || s.stage >= G.BIOMES.length || s.stage % 3 !== 0) return false;
      if (!(RN().rnd() < SEA.WORLD_CHANCE)) return false;
      let x = RN().rnd() * SEA.EVENTS.reduce((a, e) => a + e[1], 0), kind = 'fishing'; for (const [k, w] of SEA.EVENTS) { x -= w; if (x <= 0) { kind = k; break; } }
      if (SEA.forceEvent) kind = SEA.forceEvent; // (test scripts)
      s.voyage = { kind, step: 'sail', seed: (RN().rnd() * 1e9) | 0, to: s.stage }; RN().save(); G.go(G.VoyageScene()); return true;
    },
    resume() { const v = RN().s.voyage; if (!v) { G.go(G.ShopScene()); return; }
      if (v.step === 'fight') G.go(G.BattleScene(v.kind)); else if (v.step === 'turtle') G.go(G.BattleScene('turtle'));
      else if (v.step === 'fish') G.go(G.FishingScene()); else if (v.step === 'loot') G.go(G.SeaLootScene()); else G.go(G.VoyageScene()); },
    arrive() { const s = RN().s; s.voyage = null; RN().save(); G.go(G.ShopScene()); }, // on to the new level's shop, as 'March on' would have
    after(kind, won) { // the battle is over (BattleScene.cont)
      const s = RN().s, v = s.voyage || (s.voyage = { kind, seed: 1, to: s.stage });
      v.step = 'loot'; v.won = !!won; v.fought = kind; v.loot = null; RN().save(); G.go(G.SeaLootScene());
    },
    // pays out once (recorded on the voyage), so a reload on the loot screen can't pay twice
    loot() {
      const s = RN().s, v = s.voyage, st = s.stage, rnd = RN().rnd; if (v.loot) return v.loot;
      const L = v.loot = { gold: 0, lost: 0, relic: null, gem: null, cards: [], haul: v.haul || [], lines: [] };
      const kind = v.fought || v.kind;
      if (kind === 'fishing') { L.lines.push(['The day\'s catch', '']); }
      else if (!v.won) {
        if (kind === 'pirates') { L.lost = Math.floor(s.money * 0.35); L.lines.push(['The pirates plunder your coffers', `-$${L.lost}`]); }
        else if (kind === 'merfolk') { L.lost = Math.floor(s.money * 0.2); L.lines.push(['Gold lost overboard as the kraken batters the hull', `-$${L.lost}`]); }
        else L.lines.push(['The dragon turtle slides back into the deep', '']);
        s.money -= L.lost;
      } else {
        const tame = G.tameRarity ? G.tameRarity(st) : 'rare', up = (r, k) => G.RARITIES[clamp(G.RAR[r].idx + k, 0, 4)].id;
        L.gold = kind === 'pirates' ? 26 + 5 * st + ((rnd() * 11) | 0) : kind === 'merfolk' ? 22 + 5 * st + ((rnd() * 11) | 0) : 30 + 6 * st + ((rnd() * 13) | 0);
        if (RN().has('treasuremap')) L.gold += 8;
        L.relic = RN().pickRelic();
        if (!L.relic || kind === 'turtle') L.gem = kind === 'turtle' ? up(tame, 1) : tame;
        let g = 0; while (L.cards.length < 3 && g++ < 40) { const cd = RN().randomCard('unit', 'special'); if (!L.cards.some((o) => o.id === cd.id)) L.cards.push(cd); }
        s.money += L.gold; if (L.relic) { s.relics.push(L.relic); RN().gotRelic(L.relic); } if (L.gem) s.gems.push(L.gem);
        const rec = (v.haul || []).map((h) => h.card).find((cd) => cd); if (rec && !v.fishCardTaken && !L.cards.some((o) => o.id === rec.id)) { L.cards.push(rec); v.fishCardTaken = true; } // the drowned recruit joins the line-up
      }
      // the fishing haul (already paid as it came aboard)
      RN().save(); return L;
    },
  });

  // ---------------------------------------------------------------------------------------------------------
  // scenes
  // ---------------------------------------------------------------------------------------------------------
  // a side view of the army's ship crossing to the next level (low-res canvas, scaled up crisp)
  function sideShip(g, x, y, t, o) {
    const sail = o.black ? ['#2a2428', '#141014', '#3a3438'] : ['#f0e6cc', '#c8bc9c', '#fff8e8'], hull = o.black ? ['#1a0e0c', '#2a1612', '#8a1a14'] : ['#4a2e1a', '#5e3a22', '#c8a050'];
    const pitch = Math.sin(t * 1.3) * 0.03; g.save(); g.translate(x, y); g.rotate(pitch);
    // rigging behind
    g.strokeStyle = '#2a1e12'; g.lineWidth = 1; for (const mx of [-22, 18]) { for (const dx of [-26, -14, 14, 26]) { g.beginPath(); g.moveTo(mx, -66); g.lineTo(mx + dx, -6); g.stroke(); } }
    g.beginPath(); g.moveTo(-22, -66); g.lineTo(18, -60); g.stroke(); // (no jib, so no stay running from the foremast down past the bow)
    // hull: a high stern, a sweeping sheer, the bow rising to a bowsprit
    g.fillStyle = '#140a06'; g.beginPath(); g.moveTo(-64, -18); g.lineTo(-60, -26); g.lineTo(-44, -24); g.quadraticCurveTo(0, -10, 50, -14); g.lineTo(62, -20); g.lineTo(58, 2); g.quadraticCurveTo(0, 14, -58, 4); g.closePath(); g.fill();
    g.fillStyle = hull[0]; g.beginPath(); g.moveTo(-62, -18); g.lineTo(-59, -24); g.lineTo(-44, -22); g.quadraticCurveTo(0, -8, 50, -12); g.lineTo(60, -18); g.lineTo(56, 1); g.quadraticCurveTo(0, 12, -56, 3); g.closePath(); g.fill();
    for (let k = 0; k < 5; k++) { g.strokeStyle = k % 2 ? hull[1] : '#2a1a0e'; g.beginPath(); g.moveTo(-58, -12 + k * 3.4); g.quadraticCurveTo(0, -2 + k * 3, 56, -10 + k * 2.6); g.stroke(); }
    g.strokeStyle = hull[2]; g.lineWidth = 2; g.beginPath(); g.moveTo(-58, -10); g.quadraticCurveTo(0, 0, 55, -8); g.stroke(); g.lineWidth = 1;
    for (let k = -40; k <= 40; k += 13) { g.fillStyle = '#0a0604'; g.fillRect(k, -6 + Math.abs(k) * 0.02, 4, 3); } // gunports
    g.fillStyle = '#ffd060'; g.fillRect(-60, -21, 2, 2); g.fillRect(-56, -21, 2, 2); // stern windows
    g.strokeStyle = '#2a1a0e'; g.lineWidth = 2; g.beginPath(); g.moveTo(58, -16); g.lineTo(84, -30); g.stroke(); g.lineWidth = 1; // bowsprit
    g.fillStyle = '#c8a050'; g.fillRect(58, -19, 3, 4); // figurehead
    // masts and sails, bellying with the wind
    for (const [mx, top] of [[-22, -70], [18, -74]]) { g.fillStyle = '#3a2414'; g.fillRect(mx - 1, top, 3, -top - 10); g.fillStyle = '#8a5a30'; g.fillRect(mx, top, 1, -top - 10);
      for (const [sy, w2, hh] of [[top + 6, 20, 16], [top + 26, 24, 20]]) { const b = 3 + Math.sin(t * 2 + mx + sy) * 1.2; g.fillStyle = '#2a1e12'; g.fillRect(mx - w2 - 1, sy - 1, w2 * 2 + 3, 2);
        g.fillStyle = sail[1]; g.beginPath(); g.moveTo(mx - w2, sy); g.lineTo(mx + w2, sy); g.quadraticCurveTo(mx + w2 + b, sy + hh / 2, mx + w2 - 1, sy + hh); g.quadraticCurveTo(mx, sy + hh + b, mx - w2 + 1, sy + hh); g.quadraticCurveTo(mx - w2 + b, sy + hh / 2, mx - w2, sy); g.fill();
        g.fillStyle = sail[0]; g.beginPath(); g.moveTo(mx - w2 + 3, sy + 1); g.lineTo(mx + w2 - 2, sy + 1); g.quadraticCurveTo(mx + w2 + b - 2, sy + hh / 2, mx + w2 - 3, sy + hh - 2); g.quadraticCurveTo(mx + 2, sy + hh + b - 3, mx - w2 + 4, sy + hh - 2); g.fill();
        g.fillStyle = sail[2]; g.fillRect(mx + 2, sy + 3, w2 * 0.5, 2);
        if (o.black && sy > top + 10) { g.fillStyle = '#f0ece0'; g.fillRect(mx - 3, sy + 5, 6, 5); g.fillStyle = '#141014'; g.fillRect(mx - 2, sy + 7, 1, 1); g.fillRect(mx + 1, sy + 7, 1, 1); g.fillStyle = '#f0ece0'; g.fillRect(mx - 5, sy + 12, 10, 1); g.fillRect(mx - 5, sy + 14, 10, 1); } } }
    // pennant
    for (let i = 0; i < 14; i++) { g.fillStyle = o.black ? '#141014' : (i < 7 ? '#c83a2a' : '#e0b040'); g.fillRect(18 - i, -76 + Math.sin(t * 6 - i * 0.6) * (0.5 + i * 0.12), 1, o.black ? 6 : 2); }
    g.restore();
  }
  function seaBands(g, w, h, horizon, t, mood) { const fo = mood.foam || ['#ffffff'], spk = mood.soul ? 0.4 : 1;
    const sk = g.createLinearGradient(0, 0, 0, horizon); sk.addColorStop(0, mood.sky[0]); sk.addColorStop(1, mood.sky[1]); g.fillStyle = sk; g.fillRect(0, 0, w, horizon);
    for (let i = 0; i < 5; i++) { const cx = ((i * 97 - t * (4 + i)) % (w + 80) + w + 80) % (w + 80) - 40, cy = 14 + i * 9; g.fillStyle = mood.cloud; g.globalAlpha = 0.7; g.fillRect(Math.round(cx), cy, 34, 4); g.fillRect(Math.round(cx) + 6, cy - 3, 20, 3); g.globalAlpha = 1; }
    if (mood.sun) { g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(w * 0.78, horizon * 0.35, 10, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,180,0.25)'; g.beginPath(); g.arc(w * 0.78, horizon * 0.35, 18, 0, 7); g.fill(); }
    const se = g.createLinearGradient(0, horizon, 0, h); se.addColorStop(0, mood.sea[0]); se.addColorStop(1, mood.sea[1]); g.fillStyle = se; g.fillRect(0, horizon, w, h - horizon);
    for (let r = 0; r < 14; r++) { const y = horizon + 2 + r * r * 0.6 + r * 2, sp = (6 + r * 3) * spk, n = 14; if (y > h) break;
      for (let i = 0; i < n; i++) { const x = ((i * (w / n) * 1.3 + hash(r * 9 + i) * 60 - t * sp) % (w + 40) + w + 40) % (w + 40) - 20, len = 4 + r * 1.2;
        g.fillStyle = hash(i + r * 31) < 0.5 ? mood.sea[2] : fo[0]; g.globalAlpha = 0.3 + r * 0.03; g.fillRect(Math.round(x), Math.round(y + Math.sin(t * 2 + i) * mood.chop), Math.round(len), 1); } }
    g.globalAlpha = 1;
    if (mood.soul) { soulSea(g, t, 0, horizon + 1, w, h, 91, 0.7); // and a pale-green haze where the slime meets the sky
      const hz = g.createLinearGradient(0, horizon - 10, 0, horizon + 4); hz.addColorStop(0, 'rgba(90,255,180,0)'); hz.addColorStop(1, 'rgba(90,255,180,0.22)'); g.fillStyle = hz; g.fillRect(0, horizon - 10, w, 14); }
  }
  const VOY_MOOD = {
    pirates: { sky: ['#5a6a7a', '#a8b0a8'], cloud: '#d8dcd8', sea: ['#2a5a78', '#143850', '#7ab0c8'], chop: 1.2, sun: false },
    merfolk: { sky: ['#2a2a40', '#5a5a70'], cloud: '#4a4a5a', sea: ['#1a3a50', '#0a1a28', '#4a7a98'], chop: 1.8, sun: false },
    fishing: { sky: ['#5aa0e0', '#bce0f4'], cloud: '#ffffff', sea: ['#2a7aa8', '#185878', '#a8e0f8'], chop: 0.6, sun: true },
  };
  // the crossing into the last world: an ember-dark sky over a sea of glowing soul ectoplasm
  const VOY_SOUL = { sky: ['#12060e', '#40182a'], cloud: '#36182a', sea: ['#2a9a7a', '#0c3a30', '#9affd8'], sun: false, soul: true, foam: SOUL_FOAM };
  const EVTXT = {
    pirates: ['A black sail on the horizon!', 'Pirates are coming alongside: prepare to repel boarders.', 'To arms!'],
    merfolk: ['The sea boils around the hull...', 'Merfolk climb the sides, and something vast stirs below them.', 'Defend the ship!'],
    fishing: ['Calm waters', 'Not a breath of trouble. The crew breaks out the fishing rods.', 'Cast lines'],
  };
  G.VoyageScene = () => {
    const s = G.Run.s, v = s.voyage || { kind: 'fishing' }, kind = v.kind, base = VOY_MOOD[kind] || VOY_MOOD.fishing, nb = G.BIOMES[s.stage] || G.BIOMES[0];
    const mood = soulCrossing() ? Object.assign({}, base, VOY_SOUL, { chop: base.chop * 0.5 }) : base, fo = mood.foam || ['#ffffff', '#c8e8f4'];
    let t0 = 0, revealed = false; const [lc, lg] = A.canvas(360, 240);
    G.setMusic('town' + G.world());
    const go = () => { if (kind === 'fishing') { v.step = 'fish'; G.Run.save(); G.go(G.FishingScene()); } else { v.step = 'fight'; G.Run.save(); G.go(G.BattleScene(kind)); } };
    return {
      update(dt) { t0 += dt; if (t0 > 3.4 && !revealed) { revealed = true; G.Sfx.play(kind === 'fishing' ? 'coin' : 'horn'); } },
      draw(c, t) {
        const w = Math.round(G.W / 2), h = Math.round(G.H / 2); if (lc.width !== w || lc.height !== h) { lc.width = w; lc.height = h; }
        const g = lg, horizon = Math.round(h * 0.42); g.imageSmoothingEnabled = false;
        seaBands(g, w, h, horizon, t0, mood);
        const sx = w * 0.42 + Math.sin(t0 * 0.4) * 6, sy = h * 0.72 + Math.sin(t0 * 1.3) * 1.5;
        // the threat, closing in once revealed
        const rk = clamp((t0 - 2.2) / 2.5, 0, 1);
        if (kind === 'pirates') { const px = mix(w + 70, sx + 120, rk), py = mix(horizon + 8, sy - 8, rk), sc = mix(0.35, 0.8, rk); g.save(); g.translate(px, py); g.scale(sc, sc); sideShip(g, 0, 0, t0 + 1.7, { black: true }); g.restore(); }
        // wake and the ship
        for (let i = 0; i < 16; i++) { const k = ((t0 * 0.9 + i / 16) % 1), x = sx - 60 - k * 90, y = sy + 6 + k * 4; g.fillStyle = fo[0]; g.globalAlpha = (1 - k) * 0.6; g.fillRect(Math.round(x), Math.round(y), 6, 1); }
        g.globalAlpha = 1;
        sideShip(g, sx, sy, t0, {});
        g.fillStyle = mood.sea[1]; g.globalAlpha = mood.soul ? 0.62 : 0.75; for (let x = 0; x < w; x += 3) g.fillRect(x, Math.round(sy + 4 + Math.sin(x * 0.12 + t0 * (mood.soul ? 1.2 : 3)) * 1.5), 3, h); g.globalAlpha = 1;
        if (mood.soul) soulSea(g, t0 + 3, 0, Math.round(sy + 6), w, h, 57, 0.7); // water over the hull's lower part
        for (let x = sx - 60; x < sx + 62; x += 2) { const n = Math.sin(x * 0.4 + t0 * 4); if (n > 0) { g.fillStyle = n > 0.6 ? fo[0] : fo[1] || fo[0]; g.fillRect(Math.round(x), Math.round(sy + 3 + n), 2, 1); } }
        if (kind === 'merfolk' && rk > 0) { for (let i = 0; i < 5; i++) { const tx = sx - 70 + i * 36 + Math.sin(i * 3) * 8, rise = clamp(rk * 1.4 - i * 0.12, 0, 1) * (14 + (i % 2) * 8), bw2 = 3;
            for (let j = 0; j < rise; j++) { const k = j / 18, xx = tx + Math.sin(t0 * 2 + i + k * 3) * k * 6; g.fillStyle = '#1a0814'; g.fillRect(Math.round(xx - bw2), Math.round(sy + 8 - j), bw2 * 2 + 1, 1); g.fillStyle = j % 3 ? '#7a2a4a' : '#e8a0b0'; g.fillRect(Math.round(xx - bw2 + 1), Math.round(sy + 8 - j), bw2 * 2 - 1, 1); } }
          for (let i = 0; i < 4; i++) { const hx = sx + 70 + i * 18, hy = sy + 10 + Math.sin(t0 * 2 + i) * 2; g.fillStyle = '#2a5a4a'; g.fillRect(hx, hy - 3, 4, 4); g.fillStyle = '#6aa8a0'; g.fillRect(hx + 1, hy - 2, 3, 2); g.fillStyle = '#ffffff'; g.fillRect(hx + 3, hy - 2, 1, 1); } }
        for (let i = 0; i < (kind === 'fishing' ? 5 : 3); i++) { const gx = ((i * 71 + t0 * (12 + i * 4)) % (w + 40)) - 20, gy = 18 + i * 10 + Math.sin(t0 * 1.3 + i) * 4, f = Math.sin(t0 * 8 + i) > 0 ? 1 : 0; g.fillStyle = '#f4f4f0'; g.fillRect(Math.round(gx) - 2, Math.round(gy) - f, 2, 1); g.fillRect(Math.round(gx) + 1, Math.round(gy) - f, 2, 1); g.fillRect(Math.round(gx), Math.round(gy), 1, 1); }
        if (kind === 'merfolk') { g.fillStyle = 'rgba(10,10,30,0.25)'; g.fillRect(0, 0, w, h); if (Math.sin(t0 * 0.7) > 0.985) { g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(0, 0, w, h); } }
        c.save(); c.imageSmoothingEnabled = false; c.drawImage(lc, 0, 0, w, h, 0, 0, G.W, G.H); c.restore();
        G.midBlock(c, () => this.body(c, t));
      },
      body(c) {
        const cx = G.W / 2;
        G.txt(c, `Setting sail for ${nb.stage} · ${nb.name}`, cx, 26, '#fff4d0', 16, 'center', true, true);
        if (!revealed) { G.txt(c, 'The crossing takes a day and a night...', cx, 46, '#d8e8f0', G.bodyPx(), 'center'); G.hit(0, 0, G.W, G.H, { click: () => { t0 = Math.max(t0, 3.4); } }); return; }
        const [a, b2, btn] = EVTXT[kind] || EVTXT.fishing, k = clamp((t0 - 3.4) * 3, 0, 1);
        c.save(); c.globalAlpha = k; G.panel(c, cx - 210, 52, 420, 54, 'rgba(20,14,24,0.85)');
        G.txt(c, a, cx, 72, kind === 'pirates' ? '#ff8a6a' : kind === 'merfolk' ? '#9ad8ff' : '#ffe08a', 18, 'center', true, true); G.txt(c, b2, cx, 93, '#e8e0f0', G.fitPx(c, b2, 400, G.bodyPx()), 'center'); c.restore();
        if (t0 > 3.8) G.button(c, btn, cx - 70, G.H - 60, 140, 32, kind === 'fishing' ? '#3a7ab0' : '#b0402a', go, { size: 14 });
      },
    };
  };

  // ---- fishing: three casts off the far rail; each bite reels in something (rarely a dragon turtle) ----
  const CATCH = [ // [id, name, weight, what it gives]
    ['boots', 'Stinky Wet Boots', 22, 'Useless. And they smell.'],
    ['kelp', 'Tangle of Kelp', 10, 'Useless, and slimy.'],
    ['fish', 'A Fat Fish', 28, 'Sold at the next port'],
    ['chest', 'Treasure Chest', 12, 'Gold, crusted with barnacles'],
    ['gem', 'Sunken Gem', 10, 'An evolve gem from the sea floor'],
    ['bottle', 'Message in a Bottle', 12, 'A soggy note, and a few coins'],
    ['card', 'Drowned Recruit', 4, 'A soldier fished out of the sea joins up'],
  ];
  const GEMW = [['common', 40], ['uncommon', 30], ['rare', 18], ['epic', 9], ['legendary', 3]];
  function rollCatch(rnd, st, allowTurtle) {
    const forced = SEA.forceCatch && SEA.forceCatch.length ? SEA.forceCatch.shift() : null; // (test scripts: queue up what bites next)
    if (forced === 'turtle' || (!forced && allowTurtle && rnd() < SEA.TURTLE)) return { id: 'turtle', name: 'DRAGON TURTLE!' };
    // Loaded Dice: junk (boots, kelp) bites 25% less often
    const dice = RN().s && RN().s.relics.includes('dice'), wt = (e) => (dice && (e[0] === 'boots' || e[0] === 'kelp') ? e[2] * 0.75 : e[2]);
    let x = rnd() * CATCH.reduce((a, e) => a + wt(e), 0), c = CATCH[0]; for (const e of CATCH) { x -= wt(e); if (x <= 0) { c = e; break; } }
    if (forced) c = CATCH.find((e) => e[0] === forced) || c;
    const w = worldOf(st), o = { id: c[0], name: c[1], desc: c[3], gold: 0 };
    if (c[0] === 'fish') o.gold = 2 + ((rnd() * 3) | 0) + w;
    if (c[0] === 'chest') o.gold = 10 + ((rnd() * 7) | 0) + 2 * w;
    if (c[0] === 'bottle') o.gold = 5 + ((rnd() * 4) | 0);
    if (c[0] === 'gem') { let y = rnd() * 100; o.gem = 'common'; for (const [r, k] of GEMW) { y -= k; if (y <= 0) { o.gem = r; break; } } }
    if (c[0] === 'card') o.card = RN().randomCard('unit');
    return o;
  }
  SEA._rollCatch = rollCatch; // (test scripts: the catch odds)
  SEA.nextNote = () => nextNote(); SEA.readNote = (s) => readNote(s); // (and the bottles' notes)
  // tiny catch icons (16x16)
  function catchIcon(id) {
    const key = 'ci:' + id; if (CACHE.has(key)) return CACHE.get(key); const [c, g] = A.canvas(16, 16), r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    if (id === 'boots') { r(3, 2, 5, 10, '#1a120c'); r(4, 3, 3, 8, '#5a4030'); r(3, 11, 9, 3, '#1a120c'); r(4, 11, 7, 2, '#5a4030'); r(4, 4, 3, 1, '#7a5a40'); r(9, 4, 1, 1, '#7ac0e0'); r(11, 7, 1, 1, '#7ac0e0'); r(2, 0, 1, 2, '#8ab060'); r(12, 1, 1, 2, '#8ab060'); }
    else if (id === 'kelp') { for (let k = 0; k < 4; k++) { for (let y = 2; y < 15; y++) r(3 + k * 3 + Math.round(Math.sin(y * 0.6 + k) * 1.2), y, 2, 1, k % 2 ? '#3a8a3a' : '#2a6a2a'); } r(6, 6, 1, 1, '#8ad06a'); }
    else if (id === 'fish') { r(2, 6, 10, 5, '#1a2a3a'); r(3, 7, 8, 3, '#8ab0c8'); r(4, 9, 6, 1, '#d8e8f0'); r(11, 5, 4, 7, '#1a2a3a'); r(12, 6, 2, 5, '#5a8aa8'); r(4, 7, 1, 1, '#141014'); r(6, 5, 3, 1, '#5a8aa8'); }
    else if (id === 'bottle') { r(5, 1, 3, 3, '#6a4424'); r(4, 4, 5, 11, '#1a3a2a'); r(5, 5, 3, 9, '#4a9a6a'); r(5, 7, 3, 5, '#e8dcc0'); r(6, 8, 1, 3, '#a08050'); r(5, 5, 1, 4, '#a8f0c8'); }
    else if (id === 'turtle') { r(2, 6, 11, 6, '#1a2a20'); r(3, 7, 9, 4, '#3a6a4e'); r(12, 7, 3, 3, '#3a7a6a'); r(13, 7, 1, 1, '#ffd23a'); for (let k = 0; k < 3; k++) r(4 + k * 3, 5, 1, 2, '#e8dcc0'); }
    const o = c; CACHE.set(key, o); return o;
  }
  const iconOf = (it) => it.id === 'chest' ? G.icons.chest : it.id === 'gem' ? G.gemIcon[it.gem] : catchIcon(it.id);

  // ---- the anglers: how every creature holds its little rod ----
  // A creature with arms holds the rod in its near hand: the arm is lifted off its drawing (js/art.js record: the layers it is
  // painted from) and bent again at the shoulder and elbow for each moment of a cast, so the hand really carries the rod. A
  // beast has it in its jaws, an elephant in its trunk: the head (or the trunk) gives with the rod. What has neither has it
  // lashed on. The rod always runs out ahead: angler() looks for a hold and an angle that keep it off the body in every pose.
  //   HOLD[unit]: what its own drawing doesn't tell. by: 'arm' | 'jaws' | 'trunk' | 'lash' | 'crew' (a crewman's own arm, drawn
  //   here) | 'vine' (a tendril put out for it: any plant whose drawing has no arm) | 'paw' (the foremost hand of its rig, where
  //   it rests), at: [x, y] the grip from its feet or the crewman's shoulder, row: how high up its front edge (of its height),
  //   of: the layer whose end it is, armed: fish in its everyday picture, keep: its weapon is part of it,
  //   reach: how far its arm stretches (1: as drawn)
  // Most creatures are painted anew for it (js/eight.js, p.hold 'rod': js/props.js G.Hold): both hands on the rod, the body going with the cast. What
  // follows here is for those that have no hands to fish with: their jaws, a tendril, a crewman's own arm.
  const NOHAND = /^(goblin_gyrocopter|goblin_blimp|goblin_cannon)$/, TRUNK = /^war_elephant$/; // (an elephant holds it in its trunk, flung up and lashed out as in its blow)
  const CAST = { // hf, hy: the hand from its shoulder (ahead, up), in arm's lengths; an: the rod; ln: how far it leans; tw: turned, the near shoulder back
    rest: { hf: 0.66, hy: -0.42, an: -0.86, ln: 0.02, tw: 0.12 }, back: { hf: -0.04, hy: 0.52, an: -2.35, ln: -0.13, tw: 0.4 }, fwd: { hf: 0.9, hy: -0.06, an: -0.34, ln: 0.2, tw: -0.12 },
    wait: { hf: 0.64, hy: -0.38, an: -0.74, ln: 0.05, tw: 0.08 }, bite: { hf: 0.86, hy: -0.44, an: -0.42, ln: 0.15, tw: -0.02 }, reel: { hf: 0.64, hy: -0.2, an: -1.15, ln: -0.14, tw: 0.24 } };
  // where its fists are in the picture, px from the feet
  const fistsOf = (f) => { const g = f.grip, J = f.joints, rel = (p) => (p ? [p[0] - f.ax, p[1] - f.ay] : null); if (g && !Array.isArray(g) && g.R) return { R: g.R, L: g.L, r: g.r }; if (J && J.haF) return { R: J.haF, L: J.haB, r: 0 }; if (Array.isArray(g)) return { R: g, L: f.gripF, r: 0 }; if (f.handF) return { R: rel(f.hand), L: rel(f.handF), r: 0 }; return f.hand ? { R: f.hand[1] > 0 ? rel(f.hand) : f.hand, r: 0 } : null; };
  const poseHold = (R, q) => { const e = (v, n) => Math.round((v || 0) * n) / n, hf = e(q.hf, 25), hy = e(q.hy, 25), an = e(q.an, 8), ln = e(q.ln, 25), tw = e(q.tw, 16); return { n: 'rod', k: 'rod', q: 0, x: 0, w: 1, h: 1, len: 20, one: R.one ? 1 : 0, R: [hf, -0.3 - 0.12 * Math.max(0, hf), hy], an, b: { lean: ln, tw, nod: ln > 0.1 ? 0.06 : 0 }, id: ['r', hf, hy, an, ln, tw].join() }; };
  function picture(R, q, time) { const L = G.Eight.lives(R.spr), n = L ? L.idle : 24, p = { idle: 1, in: n, ii: L && time ? ((Math.floor((time + R.ph) / L.loop * n) % n) + n) % n : 0, unarmed: !R.trunk }; if (!R.trunk) p.hold = poseHold(R, q); else if (R.sw > 0.02 && R.sw < 0.98) { delete p.idle; delete p.ii; p.s = Math.round(R.sw * 26) / 26; p.k = Math.round(p.s * 8); } const f = G.Eight.frame(R.spr, R.tier, 'e', p, time ? time : undefined); if (f) R.last = f; return R.last; }
  function ownRig(def, sp) { const spr = def.sprite; if (!spr || !G.Eight || !G.Eight.has(spr) || NOHAND.test(def.id)) return null; const R = { spr, tier: sp.tier || 1, own: 1, by: 'hands', sp, ph: Math.random() * 3, trunk: TRUNK.test(def.id), sw: 0 }; let f; try { f = picture(R, CAST.rest); } catch (e) { return null; } if (!f || !(f.hold || R.trunk) || !fistsOf(f)) return null;
    R.size = (f.h || sp.h || f.ay) * (f.mount || R.trunk ? 0.6 : 1); R.len = Math.round(clamp(8 + R.size * 0.62, 13, 46)); R.fist = clamp((fistsOf(f).r || R.size * 0.045), 1.5, 5); R.K = {}; for (const k in CAST) R.K[k] = Object.assign({}, CAST[k]); return R; }
  const HOLD = {
    war_elephant: { by: 'trunk', armed: true }, hawk_riders: { by: 'arm', armed: true }, eagle_knight: { by: 'arm', armed: true },
    goblin_cannon: { by: 'crew', at: [-4, -58], l: 6 }, goblin_mech: { keep: true }, goblin_stomper: { keep: true }, // (the gunner's own arm over the rim; in the machine's own fist)
    goblin_gyrocopter: { by: 'crew', at: [6, -18], l: 5 }, goblin_blimp: { by: 'crew', at: [14, -26], l: 5, len: 20 },
    giant_spiders: { by: 'lash' }, spiderling: { by: 'lash' }, spider_queen: { by: 'lash' }, // spun to the knee of a front leg with their own silk
    intellect_devourer: { by: 'lash' }, giant_scorpion: { by: 'jaws' }, glabrezu: { by: 'jaws', at: [31, -31] },
    gibbering_mouther: { by: 'jaws', row: 0.42 },
    flytrap: { by: 'jaws' }, strangler_vine: { by: 'jaws' }, gorgebloom: { by: 'jaws', row: 0.44 }, ent: { by: 'paw' },
    plague_bearer: { reach: 1.5 }, // (out past its beak)
  };
  const PUT_BY = /^(weapon|shield)[NF]$|^unseen/; // weapons and shields are put away for the day
  const SOFT = /^(glow|halo)$/; // (light: no body of its own)
  // key poses. arm: upper arm and forearm (0 ahead, PI / 2 straight down); jaws: how far the head gives, in tenths of its
  // reach; an: the rod's angle
  const POSES = {
    rest: { a: 1.15, b: -0.25, x: 0, y: 0, an: -0.95 }, back: { a: 0.75, b: -0.8, x: -1, y: -0.7, an: -2.1 }, fwd: { a: 0.6, b: 0.02, x: 0.9, y: 0.35, an: -0.5 },
    wait: { a: 1.0, b: -0.16, x: 0.15, y: 0, an: -0.8 }, reel: { a: 1.2, b: -0.6, x: -0.7, y: -0.6, an: -1.35 },
    bite: { a: 0.82, b: 0.04, x: 0.7, y: 0.5, an: -0.66 } };
  const lum4 = (v) => (v & 255) + ((v >>> 8) & 255) + ((v >>> 16) & 255);
  // the picture without its near arm (and its weapons), and that arm on its own
  function lift(f, limb, keep) {
    const w = f.c.width, h = f.c.height, n = w * h, D = new Uint32Array(f.c.getContext('2d').getImageData(0, 0, w, h).data.buffer.slice(0));
    const L = ((A.record && A.record(f)) || []).filter((l) => !/^unseen/.test(l.name) && !SOFT.test(l.name)), put = L.map((l) => !keep && PUT_BY.test(l.name)), mine = L.map((l) => !!limb && l.name === limb);
    const on = (l, i) => (l.px[i] >>> 24) > 110, body = new Uint32Array(n), arm = new Uint32Array(n), solid = new Uint8Array(n), old = new Uint8Array(n); let ink = 0xff100c14, most = 0; const cn = new Map();
    const lone = [], near = new Uint8Array(n), Q = []; // (loose: painted by no layer. Its outline, or light)
    for (let i = 0; i < n; i++) { let top = -1, under = -1, a = -1; for (let k = 0; k < L.length; k++) if (on(L[k], i)) { top = k; if (mine[k]) a = k; else if (!put[k]) under = k; }
      if (a >= 0) arm[i] = top === a && (D[i] >>> 24) > 60 ? D[i] : L[a].px[i] | 0xff000000;
      if (!L.length) { body[i] = D[i]; solid[i] = (D[i] >>> 24) > 110 ? 1 : 0; continue; }
      if (top < 0) { if (D[i] >>> 24) lone.push(i); if ((D[i] >>> 24) > 200 && lum4(D[i]) < 150) { old[i] = 1; const c = (cn.get(D[i]) || 0) + 1; cn.set(D[i], c); if (c > most) { most = c; ink = D[i]; } } continue; }
      near[i] = under < 0 ? 2 : 1; Q.push(i); if (under < 0) continue; solid[i] = 1; body[i] = top === under && (D[i] >>> 24) > 60 ? D[i] : L[under].px[i] | 0xff000000; }
    for (let q = 0; q < Q.length; q++) { const i = Q[q], x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !near[j]) { near[j] = near[i]; Q.push(j); } }
    for (const i of lone) if (!old[i] && near[i] === 1) body[i] = D[i]; // (what burns on a blade or in the palm goes with it)
    for (let i = 0; i < n; i++) if (!solid[i] && (!(body[i] >>> 24) || old[i])) { const x = i % w; if ((x && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (i >= w && solid[i - w]) || (i < n - w && solid[i + w])) body[i] = old[i] ? D[i] : ink; }
    if (!L.length) for (let i = 0; i < n; i++) solid[i] = (body[i] >>> 24) > 110 ? 1 : 0; else for (let i = 0; i < n; i++) if (!solid[i] && (body[i] >>> 24) > 200 && lum4(body[i]) < 150) solid[i] = 1;
    const firm = solid.slice(); for (const l of L) if (l.name === 'armF') for (let i = 0; i < n; i++) if (on(l, i) && !L.some((m, k) => m !== l && !put[k] && !mine[k] && m.name !== 'armF' && on(m, i))) firm[i] = 0; // (the rod may cross the far hand: it steadies it)
    const [c, g] = A.canvas(w, h), im = g.createImageData(w, h); new Uint32Array(im.data.buffer).set(body); g.putImageData(im, 0, 0);
    return { c, solid, firm, arm, w, h, ink, L };
  }
  // where that arm bends: shoulder, elbow, hand, from the feet (its rig's own joints, or read off the drawing)
  function bends(f, arm, w) {
    const P = []; for (let i = 0; i < arm.length; i++) if (arm[i]) P.push([(i % w) - f.ax + 0.5, ((i / w) | 0) - f.ay + 0.5]); if (P.length < 7) return null;
    const near = (q) => { let b = 1e9; for (const p of P) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < b) b = d; } return b; }, avg = (Q) => [Q.reduce((s, q) => s + q[0], 0) / Q.length, Q.reduce((s, q) => s + q[1], 0) / Q.length];
    const J = f.joints; let J3 = null;
    if (J && J.shF && J.shB) { const s = ['F', 'B'].map((k) => [J['sh' + k], J['el' + k], J['ha' + k]]).filter((q) => q.every(Boolean)).map((q) => [q, near(q[0]) + near(q[1]) + near(q[2]) * 1.5]).sort((a, b) => a[1] - b[1])[0]; if (s && s[1] < 9) J3 = s[0]; }
    if (!J3 && f.handF && f.elbow) { const H = [f.hand[0] - f.ax, f.hand[1] - f.ay], E = [f.elbow[0] - f.ax, f.elbow[1] - f.ay], Q = P.slice().sort((a, b) => a[1] - b[1]); J3 = [avg(Q.slice(0, Q.length >> 2)), E, H]; }
    if (!J3) { const Q = P.slice().sort((a, b) => a[1] - b[1]), S = avg(Q.slice(0, Math.max(3, Q.length >> 2))), R = P.map((p) => [Math.hypot(p[0] - S[0], p[1] - S[1]), p]).sort((a, b) => b[0] - a[0]), m = R[0][0], H = avg(R.slice(0, Math.max(3, R.length >> 3)).map((r) => r[1])), Z = R.filter((r) => Math.abs(r[0] - m * 0.5) < m * 0.12).map((r) => r[1]); J3 = [S, Z.length ? avg(Z) : [(S[0] + H[0]) / 2, (S[1] + H[1]) / 2], H]; }
    // how thick it is at the wrist: the hand closes round the rod with it
    let k = 0; for (const p of P) if (Math.hypot(p[0] - J3[2][0], p[1] - J3[2][1]) < 6) k++; return { J: J3.map((q) => q.slice()), fist: clamp(Math.sqrt(k / PI) * 0.62, 1.5, 4.2) };
  }
  // the arm drawn along a new line of bones: every pixel is looked up where it sat along (and beside) the old ones
  function bent(R, T) {
    const S = R.J, n = S.length - 1, seg = []; for (let k = 0; k < n; k++) { const f = (P) => { const dx = P[k + 1][0] - P[k][0], dy = P[k + 1][1] - P[k][1], l = Math.hypot(dx, dy) || 0.01; return { x: P[k][0], y: P[k][1], ux: dx / l, uy: dy / l, l }; }; seg.push([f(S), f(T)]); }
    const m = R.thick + 3; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const t of T) { x0 = Math.min(x0, t[0]); y0 = Math.min(y0, t[1]); x1 = Math.max(x1, t[0]); y1 = Math.max(y1, t[1]); } x0 = Math.floor(x0 - m); y0 = Math.floor(y0 - m); const w = Math.ceil(x1 + m) - x0, h = Math.ceil(y1 + m) - y0, out = new Uint32Array(w * h), W = R.w;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const px = x + x0 + 0.5, py = y + y0 + 0.5; let bd = 1e9, bk = 0, bt = 0, bs = 0;
      for (let k = 0; k < n; k++) { const t = seg[k][1], dx = px - t.x, dy = py - t.y, al = dx * t.ux + dy * t.uy, sd = dy * t.ux - dx * t.uy; let q = al; if (q < 0 && k) q = 0; if (q > t.l && k < n - 1) q = t.l; const d = Math.hypot(al - q, sd) + (q < 0 ? -q : q > t.l ? q - t.l : 0) * 0.02; if (d < bd) { bd = d; bk = k; bt = q; bs = q === al ? sd : Math.sign(sd || 1) * d; } }
      const s = seg[bk][0], q = bk === 0 && bt < 0 ? bt : bk === n - 1 && bt > seg[bk][1].l ? s.l + bt - seg[bk][1].l : bt * s.l / seg[bk][1].l, sx = Math.floor(s.x + s.ux * q - s.uy * bs + R.ax), sy = Math.floor(s.y + s.uy * q + s.ux * bs + R.ay); if (sx >= 0 && sy >= 0 && sx < W && sy < R.h) out[y * w + x] = R.arm[sy * W + sx]; }
    // its outline, left off at the shoulder where it grows out of the body
    const ed = []; for (let i = 0; i < out.length; i++) if (!out[i]) { const x = i % w; if ((x && out[i - 1]) || (x < w - 1 && out[i + 1]) || (i >= w && out[i - w]) || (i < out.length - w && out[i + w])) { const X = x + x0, Y = ((i / w) | 0) + y0, bx = X + R.ax, by = Y + R.ay; if (Math.hypot(X - T[0][0], Y - T[0][1]) < (R.by === 'crew' || R.by === 'vine' ? 1.5 : R.thick + 1) && bx >= 0 && by >= 0 && bx < W && by < R.h && R.solid[by * W + bx]) continue; ed.push(i); } } for (const i of ed) out[i] = R.ink;
    if (!R.cv || R.cv[0].width < w || R.cv[0].height < h) R.cv = A.canvas(Math.max(w, R.cv ? R.cv[0].width : 0), Math.max(h, R.cv ? R.cv[0].height : 0)); const [c, g] = R.cv, im = g.createImageData(w, h); new Uint32Array(im.data.buffer).set(out); g.clearRect(0, 0, c.width, c.height); g.putImageData(im, 0, 0);
    return { c, x: x0, y: y0, w, h, px: out };
  }
  // a little rod: a cork grip with a brass reel slung under it, a slim cane tapering to a ringed tip that bends under load.
  // a: its angle, bow: how hard the tip is pulled down (px), hold: how far up the grip the hand reaches. Returns the tip
  const drawRod = (c, x, y, len, a, bow, hold = 1.5) => {
    const big = len > 36 ? 1 : 0, dx = Math.cos(a), dy = Math.sin(a), s = dx >= 0 ? 1 : -1, butt = -hold - 2 - big, cork = hold + 1, at = (d) => { const k = Math.max(0, d / len); return [x + dx * d, y + dy * d + bow * k * k]; }, dot = (d, w, col, o = 0) => { const [px, py] = at(d); c.fillStyle = col; c.fillRect(Math.round(px - dy * o * s - w / 2), Math.round(py + dx * o * s - w / 2), w, w); };
    const wide = (d) => (d < cork + big || (big && d < len * 0.3) ? 2 : 1);
    for (let d = butt; d <= len; d += 0.7) dot(d, wide(d) + (d < len * (big ? 0.42 : 0.55) ? 2 : 1), '#22140a'); // its outline
    for (let d = butt; d <= len; d += 0.7) dot(d, wide(d), d < butt + 1.2 ? '#6a4020' : d < cork ? '#dcb47c' : d < cork + 1.5 ? '#6a4020' : d < len * 0.6 ? '#a06a36' : '#cc9a58');
    for (const k of big ? [0.35, 0.52, 0.68, 0.84] : [0.45, 0.68, 0.86]) dot(len * k, 1, '#ffe9a8', k < 0.6 ? 1 : 0.6); dot(len, 1, '#f4f6fa'); // its rings
    { const [rx, ry] = at(cork + 0.5 + big), qx = Math.round(rx - dy * (2 + big) * s), qy = Math.round(ry + dx * (2 + big) * s), z = 2 + big; c.fillStyle = '#22140a'; c.fillRect(qx - 2, qy - 1, z + 2, z + 2); c.fillStyle = '#d8a83a'; c.fillRect(qx - 1, qy, z, z); c.fillStyle = '#ffe28a'; c.fillRect(qx - 1, qy, 1, 1); } // the reel
    return at(len);
  };
  const RIGS = new Map();
  // everything a creature needs to fish: G.SeaRod.angler(card, sprite set)
  function angler(cd, sp) {
    const def = (cd && G.UNITS[cd.id]) || {}, key = (def.id || '') + '|' + (def.sprite || '') + '|' + (sp.tier || 1); if (RIGS.has(key) && RIGS.get(key).sp === sp) return RIGS.get(key); { const own = ownRig(def, sp); if (own) { RIGS.set(key, own); return own; } }
    const O = HOLD[def.id] || {}, f = (!O.armed && sp.unarmed && sp.unarmed[0]) || sp.walk[0], size = sp.h || f.ay, ax = Math.round(f.ax), ay = Math.round(f.ay);
    const limb = O.by === 'trunk' ? 'trunk' : !O.by || O.by === 'arm' ? 'armN' : null; let R = lift(f, limb, O.keep), by = O.by, B = null;
    if (by === 'crew') { const [x, y] = O.at, l = O.l, sk = skin(R), dot = (u, v, k) => { const i = (Math.round(v) + ay) * R.w + Math.round(u) + ax; if (i >= 0 && i < R.arm.length) R.arm[i] = sk[k]; }; for (let v = -1; v <= l * 2 + 1; v++) for (let u = -1; u <= (v > l * 2 - 1.5 ? 1 : 0.5); u++) dot(x + u, y + v, u < 0 ? 0 : v > l * 2 - 1.5 ? 0 : 1); B = { J: [[x, y], [x, y + l], [x, y + l * 2]], fist: 1.5 }; }
    else if (limb) { B = bends(f, R.arm, R.w); if (B) by = by || 'arm'; else { by = def.race === 'Plants' ? 'vine' : 'jaws'; R = lift(f, null, O.keep); } }
    if (by === 'vine') { const y = Math.round(ay - size * 0.45), l = clamp(size * 0.13, 3.5, 7), g = greens(R); let x = R.w - 1; while (x > 0 && !R.solid[y * R.w + x]) x--; x -= 4; for (let v = -1; v <= l * 3 + 1.5; v++) for (let u = -1; u <= (v > l * 1.6 ? 0 : 1); u++) { const i = (y + v) * R.w + x + u; if (i >= 0 && i < R.arm.length) R.arm[i] = u < 0 ? g[0] : g[1]; }
      R.tint = g.map((v) => `rgb(${v & 255},${(v >>> 8) & 255},${(v >>> 16) & 255})`); B = { J: [0, 1, 2, 3].map((k) => [x - ax + 0.5, y - ay + k * l]), fist: 1.5 }; }
    const rider = B && by !== 'crew' && by !== 'vine' && (f.mount || /rider|knight$/.test(def.id || '')) && !/_foot$/.test(def.id || ''), len = O.len || Math.round(clamp(8 + (by === 'crew' ? 21 : rider ? size * 0.55 : size) * 0.62, 13, 46));
    Object.assign(R, { sp, f, ax, ay, by, len, size, key: '' });
    if (B) { Object.assign(R, B); R.src2 = R.J.slice(1).map((q, k) => Math.hypot(q[0] - R.J[k][0], q[1] - R.J[k][1])); R.len2 = R.src2; let t = 0; for (let i = 0; i < R.arm.length; i++) if (R.arm[i]) { const x = (i % R.w) - ax, y = ((i / R.w) | 0) - ay; let b = 1e9; for (let k = 0; k < R.J.length - 1; k++) { const a = R.J[k], q = R.J[k + 1], l = R.src2[k] * R.src2[k] || 1, s = clamp(((x - a[0]) * (q[0] - a[0]) + (y - a[1]) * (q[1] - a[1])) / l, 0, 1); b = Math.min(b, Math.hypot(x - a[0] - (q[0] - a[0]) * s, y - a[1] - (q[1] - a[1]) * s)); } if (b > t) t = b; } R.thick = t; }
    else { // the grip: given; the knee of a spider's front leg; or the front of its muzzle just under the nose
      let g = O.at; const F = f.face, r = F ? Math.min(10, F.r) : 6;
      if (O.of) { const l = R.L.filter((m) => m.name === O.of).pop(); let bx = -1, sy = 0, n = 0; if (l) { for (let i = 0; i < l.px.length; i++) if ((l.px[i] >>> 24) > 110 && i % R.w > bx) bx = i % R.w; for (let i = 0; i < l.px.length; i++) if ((l.px[i] >>> 24) > 110 && i % R.w > bx - 3) { sy += (i / R.w) | 0; n++; } if (n) g = [bx - ax - 2, Math.round(sy / n) - ay]; } }
      if (by === 'paw') { const J = f.joints || {}, H = [J.haF, J.haB].filter(Boolean).sort((a, b) => b[0] - a[0])[0]; if (H) g = [Math.round(H[0]) + 1, Math.min(-3, Math.round(H[1]))]; }
      if (O.row) { let x = R.w - 1; const y = Math.round(ay - size * O.row); while (x > 0 && !R.solid[y * R.w + x]) x--; g = [x - ax - 2, y - ay]; }
      if (!g && by === 'lash') { const legs = R.L.filter((l) => l.name === 'wingN' || l.name === 'legN'), l = legs[legs.length - 1]; if (l && /spider/.test(def.id)) { const i = l.px.findIndex((v) => (v >>> 24) > 110); g = [(i % R.w) - ax + 1, ((i / R.w) | 0) - ay + 2]; R.silk = true; } }
      if (!g) { const y0 = F ? Math.round(F.y - r * 0.4) : 0, y1 = F ? Math.round(F.y + r * 1.2) : R.h - 1; let bx = -1, yy = 0; for (let y = Math.max(0, y0); y <= Math.min(R.h - 1, y1); y++) for (let x = R.w - 1; x > bx; x--) if (R.solid[y * R.w + x]) { bx = x; yy = y; break; } g = [bx - ax - 2, yy - ay + 1 + Math.round(r * 0.12)]; }
      R.at = g; R.fist = 1.5; R.give = clamp(size * 0.07, 1.6, 3.6); R.soft = R.silk ? 6 : Math.max(8, r * 2.1); }
    // the rod clear of the body in every pose: the arm reaches out as far as it must, the rod leans as near to its best angle as it can
    const fat = new Uint8Array(R.w * R.h); for (let y = 0, i = 0; y < R.h; y++) for (let x = 0; x < R.w; x++, i++) if (R.firm[i]) for (let v = Math.max(0, y - 1); v <= Math.min(R.h - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(R.w - 1, x + 1); u++) fat[v * R.w + u] = 1;
    const hits = (x, y, an, bow = 0, M = fat) => { let n = 0; const dx = Math.cos(an), dy = Math.sin(an); for (let d = R.fist + (B ? 1.5 : 3.5); d <= R.len; d += 1) { const u = Math.round(x + dx * d) + ax, v = Math.round(y + dy * d + bow * d * d / R.len / R.len) + ay; if (u >= 0 && v >= 0 && u < R.w && v < R.h && M[v * R.w + u]) n++; } return n; };
    const F0 = f.face, fx = F0 ? F0.x - f.ax : 0, fy = F0 ? F0.y - f.ay : 0, fr = F0 && !rider ? Math.min(F0.r, size * 0.17) + R.fist : 0, veil = (t) => { if (!B || !F0) return 0; const P = reach(R, t), n = P.length; let v = 0; for (const k of [0.4, 0.7, 1]) v = Math.max(v, 1 - Math.hypot(mix(P[n - 2][0], P[n - 1][0], k) - fx, mix(P[n - 2][1], P[n - 1][1], k) - fy) / Math.max(1, fr)); return v * 3; }; // (nor the hand and forearm over its own face)
    const K = (R.K = {}); let up = 0, st = 1; const out = (q, e) => (q.a = Math.max(0.12, q.a - 0.6 * e), q.b += 0.5 * e * (q.b < -0.5 ? 0.6 : 1), q), grip = (q) => (B ? reach(R, q)[R.J.length - 1] : [R.at[0] + q.x * R.give, R.at[1] + q.y * R.give]);
    if (B) { let best = 1e9; for (const m of O.reach ? [O.reach] : [1, 1.12, 1.25]) for (const e of [0, 0.2, 0.4, 0.6, 0.8, 1]) { R.len2 = R.src2.map((v) => v * m); const [x, y] = grip(out(Object.assign({}, POSES.rest), e)); let n = 1e9; for (const an of [-0.95, -0.8, -0.65, -0.5]) n = Math.min(n, hits(x, y, an) * 4 + (an + 0.95) * 5); const c = n + e * 1.2 + (m - 1) * 5; if (c < best - 0.01) { best = c; up = e; st = m; } } R.len2 = R.src2.map((v) => v * st); }
    const lo = by === 'jaws' || by === 'paw' ? -1.35 : -2.2; // (a rod in the jaws never tips back over the muzzle)
    // ... and on its way there from the pose before, bent as it is then (a rod in the jaws or a paw is behind the body anyway)
    const FROM = B || by === 'lash' ? { back: 'rest', fwd: 'back', wait: 'fwd', bite: 'wait', reel: 'bite' } : {}, BOW = { back: (m) => 2 * m, fwd: (m) => 4 * m - 5, wait: () => 1, bite: (m) => R.len * (0.1 + 0.2 * m), reel: (m) => R.len * 0.28 * (1 - m * 0.55) };
    const way = (k, q, most) => { if (!FROM[k]) return 0; let n = 0; for (const m of [1, 0.8, 0.6, 0.4, 0.2]) { const t = blend(K[FROM[k]], q, m), [x, y] = grip(t); n += Math.max(0, hits(x, y, t.an, BOW[k](m), R.firm) - 1) + (m < 1 ? veil(t) * 0.3 : 0); if (n * 1.5 >= most) break; } return n * 1.5; };
    const still = (k, x, y) => { if (k !== 'back' || !B) return 0; const p = grip(K.rest); return Math.max(0, 3 - Math.hypot(x - p[0], y - p[1])) * 0.9; }; // (the hand is to be seen to move)
    for (const k of ['rest', 'back', 'fwd', 'wait', 'bite', 'reel']) { const hi = k === 'back' ? K.rest.an : k === 'reel' ? K.wait.an : -0.15, p = out(Object.assign({}, POSES[k]), up); let best = 1e9, q = p;
      for (const da of B ? (k === 'back' ? [0, -0.2, 0.2, -0.4, -0.6, 0.45, 0.8] : [0, -0.2, 0.2, -0.4, -0.6]) : [0]) for (const db of B ? (k === 'back' ? [0, 0.25, -0.25, 0.5, 0.75, 1.05] : [0, 0.25, -0.25, 0.5, 0.75]) : [0]) { // (short arms draw back low instead)
        const t = Object.assign({}, p, { a: Math.max(0.05, p.a + da), b: p.b + db }), [x, y] = grip(t), c0 = (Math.abs(da) + Math.abs(db)) * 0.55 + veil(t) + still(k, x, y);
        for (let s = 0; s <= 1.8 && c0 + s < best; s += 0.06) for (const m of s ? [1, -1] : [1]) { const v = p.an + s * m; if (v > hi || v < lo) continue; const h = hits(x, y, v); let c = c0 + h * 3 + s * (m > 0 ? 1 : 1.5); if (c < best) c += way(k, Object.assign({}, t, { an: v }), best - c); if (c < best) { best = c; q = t; q.an = v; q.hits = h; } } }
      K[k] = q; }
    if (B) { const p = grip(K.back), q = grip(K.fwd); R.rock = clamp(3.4 - Math.hypot(p[0] - q[0], p[1] - q[1]), 0, 1.5); } // (where its arm is too short to show the swing, the whole creature rocks back and forth with it)
    RIGS.set(key, R); return R;
  }
  // a tendril's greens: the lit and the plain one the plant has most of
  const greens = (R) => { const cn = new Map(), d = R.c.getContext('2d').getImageData(0, 0, R.w, R.h).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i + 1] > d[i] + 12 && d[i + 1] >= d[i + 2] && d[i + 1] > 60) { const k = (d[i] >> 5) + ',' + (d[i + 1] >> 5) + ',' + (d[i + 2] >> 5), e = cn.get(k) || [0, 0, 0, 0]; e[0]++; for (let j = 0; j < 3; j++) e[j + 1] += d[i + j]; cn.set(k, e); }
    const s = [...cn.values()].sort((a, b) => b[0] - a[0]).slice(0, 3).map((e) => [e[1] / e[0], e[2] / e[0], e[3] / e[0]]).sort((a, b) => b[1] - a[1]), pk = (v, k) => (0xff000000 | (Math.min(255, v[2] * k) << 16) | (Math.min(255, v[1] * k) << 8) | Math.min(255, v[0] * k)) >>> 0; return s.length ? [pk(s[0], 1.2), pk(s[0], 0.85)] : [0xff6ab87a, 0xff3e7e4a]; };
  // a crewman's skin: the lit and the plain colour his face has most of
  const skin = (R) => { const cn = new Map(); for (const l of R.L) if (l.name === 'head') for (const v of l.px) if ((v >>> 24) > 110 && lum4(v) > 150) cn.set(v, (cn.get(v) || 0) + 1); const s = [...cn].sort((a, b) => b[1] - a[1]).slice(0, 2).map((e) => (e[0] | 0xff000000) >>> 0).sort((a, b) => lum4(b) - lum4(a)); return [s[0] || 0xff4ab06a, s[1] || s[0] || 0xff3a8a4a]; };
  // shoulder, elbow and hand for a pose (arms of more than two bones share out the bend)
  function reach(R, q) { const n = R.len2.length, P = [R.J[0].slice()]; for (let k = 0; k < n; k++) { const a = n < 2 ? q.b : mix(q.a, q.b, k / (n - 1)), p = P[k]; P.push([p[0] + Math.cos(a) * R.len2[k], p[1] + Math.sin(a) * R.len2[k]]); } return P; }
  const blend = (p, q, k) => { const o = {}; for (const i of ['a', 'b', 'x', 'y', 'an', 'bow', 'hf', 'hy', 'ln', 'tw']) o[i] = mix(p[i] || 0, q[i] || 0, k); return o; };
  const gripPt = (R, q) => { if (R.own) { const g = fistsOf(picture(R, q, R.time)).R; return [g[0], g[1]]; } if (R.J) { const p = reach(R, q); return p[p.length - 1]; } return [R.at[0] + q.x * R.give, R.at[1] + q.y * R.give]; };
  const rodEnd = (R, q) => { const [x, y] = gripPt(R, q); return [x + Math.cos(q.an) * R.len, y + Math.sin(q.an) * R.len + (q.bow || 0)]; };
  // the head giving with the rod: the picture pushed over near the grip, less and less with distance
  function pushed(R, dx, dy) {
    const k = Math.round(dx * 4) + ',' + Math.round(dy * 4); if (R.key === k) return R.cv[0]; R.key = k; if (!R.cv) R.cv = A.canvas(R.w, R.h); if (!R.src) R.src = new Uint32Array(R.c.getContext('2d').getImageData(0, 0, R.w, R.h).data.buffer.slice(0));
    const [c, g] = R.cv, im = g.createImageData(R.w, R.h), o = new Uint32Array(im.data.buffer), gx = R.at[0] + R.ax, gy = R.at[1] + R.ay, s2 = R.soft * 2;
    for (let y = 0, i = 0; y < R.h; y++) for (let x = 0; x < R.w; x++, i++) { const d = Math.hypot(x - gx, y - gy); let q = d < R.soft ? 1 : d < s2 ? 1 - (d - R.soft) / R.soft : 0; q = q * q * (3 - 2 * q); const u = Math.round(x - dx * q), v = Math.round(y - dy * q); if (u >= 0 && v >= 0 && u < R.w && v < R.h) o[i] = R.src[v * R.w + u]; }
    g.putImageData(im, 0, 0); return c;
  }
  // the bands that tie it on: rope, or a spider's own thread
  const lash = (c, x, y, an, silk, vine) => { const dx = Math.cos(an), dy = Math.sin(an), px = (d, o, col) => { c.fillStyle = col; c.fillRect(Math.round(x + dx * d - dy * o - 0.5), Math.round(y + dy * d + dx * o - 0.5), 1, 1); };
    if (vine) { for (const d of [-1.7, 0.1, 1.9]) for (let o = -2; o <= 2; o += 0.7) px(d + o * 0.3, o, vine[o < 0 ? 0 : 1]); return; }
    for (const d of silk ? [-1.6, -0.6, 0.4] : [-1.6, 0.8]) for (let o = -2; o <= 2; o += 0.7) px(d, o, silk ? (Math.abs(o) > 1.5 ? '#aab0c0' : '#f4f6fa') : Math.abs(o) > 1.5 ? '#3a2614' : '#8a5a30'); for (let k = 0; k < 3; k++) px(-2.4 - k * 0.8, k * 0.8, silk ? '#c8ccd8' : '#8a5a30'); };
  // an angler with its rod, its feet at (0, 0). Returns the rod's tip
  function drawAngler(c, R, q) {
    const [x, y] = gripPt(R, q);
    if (R.own) { const f = R.last, r = R.fist, X = Math.round(-f.ax), Y = Math.round(-f.ay); c.drawImage(f.c, X, Y); const tip = drawRod(c, x, y, R.len, q.an, q.bow || 0, r);
      for (let v = Math.floor(y - r); v <= y + r; v++) { const w = Math.sqrt(Math.max(0, r * r - (v + 0.5 - y) ** 2)), u0 = Math.round(x - w), n = Math.round(x + w) - u0; if (n > 0 && u0 - X >= 0 && v - Y >= 0) c.drawImage(f.c, u0 - X, v - Y, n, 1, u0, v, n, 1); } return tip; } // (its fingers over the grip)
    if (R.J) { c.drawImage(R.c, -R.ax, -R.ay); const k = Math.round(q.a * 50) + ',' + Math.round(q.b * 50); if (R.key !== k) { R.key = k; R.pic = bent(R, reach(R, q)); } const p = R.pic; c.drawImage(p.c, 0, 0, p.w, p.h, p.x, p.y, p.w, p.h);
      const tip = drawRod(c, x, y, R.len, q.an, q.bow || 0, R.fist);
      for (let v = Math.floor(y - R.fist); v <= y + R.fist; v++) for (let u = Math.floor(x - R.fist); u <= x + R.fist; u++) if (Math.hypot(u + 0.5 - x, v + 0.5 - y) <= R.fist) { const a = u - p.x, b = v - p.y, z = a >= 0 && b >= 0 && a < p.w && b < p.h ? p.px[b * p.w + a] : 0; if (z >>> 24) { c.fillStyle = `rgb(${z & 255},${(z >>> 8) & 255},${(z >>> 16) & 255})`; c.fillRect(u, v, 1, 1); } } // (its fingers close over the grip)
      if (R.by === 'vine') lash(c, x, y, q.an, null, R.tint); return tip; }
    const under = R.by !== 'lash'; let tip; if (under) tip = drawRod(c, x, y, R.len, q.an, q.bow || 0, 2.5); c.drawImage(pushed(R, x - R.at[0], y - R.at[1]), -R.ax, -R.ay); if (!under) { tip = drawRod(c, x, y, R.len, q.an, q.bow || 0, 1.5); lash(c, x, y, q.an, R.silk); }
    return tip;
  }
  // how much room an angler takes from its feet: left, right (rod and all, in every pose), up, and how far out its tip gets
  const reachBox = (R) => { let x0 = 0, x1 = 0, top = 0, tip = 0; if (R.own) { const f = picture(R, R.K.rest); x0 = -f.ax * 0.9; x1 = (f.c.width - f.ax) * 0.8; top = f.ay; const side = x1; for (const k in R.K) { const [x, y] = rodEnd(R, R.K[k]); tip = Math.max(tip, x); top = Math.max(top, -y); } picture(R, R.K.rest); return { x0, x1: Math.max(x1, tip), side, top, tip }; } for (let y = 0, i = 0; y < R.h; y++) for (let x = 0; x < R.w; x++, i++) if (R.solid[i]) { x0 = Math.min(x0, x - R.ax); x1 = Math.max(x1, x - R.ax); top = Math.max(top, R.ay - y); } for (const k in R.K) { const [x, y] = rodEnd(R, R.K[k]); tip = Math.max(tip, x); top = Math.max(top, -y); } return { x0, x1: Math.max(x1, tip), side: x1, top, tip }; };
  G.SeaRod = { angler, drawAngler, drawRod, rodEnd, gripPt, blend, POSES, RIGS, HOLD };
  // ---- a message in a bottle: what the note says. All of them are seen before any comes round again ----
  const NOTES = [
    'THE ONE PIECE IS REALLL!',
    'You will soon read a damp note.',
    'Help! I am stranded on an island. The food is excellent. Take your time.',
    'Your lucky numbers are four, nine and goblin.',
    'A tall stranger is about to enter your life. It is an ogre. Move.',
    'This bottle used to have rum in it. I regret nothing.',
    'Beware of Tuesday. Not this one. You will know the one.',
    'Dear Mother, the new job is going well. Please ignore anything you hear about a dragon.',
    'X marks the spot. I have lost the map, but it was a lovely X.',
    'The treasure is buried where I said in the other note.',
    'Good fortune comes to those who check the other boot.',
    'A wise man lives on top of this hill. He would like you to stop visiting.',
    'Never trust a chest with good teeth.',
    'I see water in your future. A great deal of water. Are you on a boat?',
    'Today is a good day to sit down.',
    'Wanted: one sea captain. Must bring own sea.',
    'I am almost out of ink, so I will be brief. The secret of eternal life is',
    'Note to self: stop throwing notes into the sea.',
    'I have now explored the whole island. It took nine steps.',
    'The seagulls have elected a king. I came third.',
    'You will meet the love of your life near a cabbage.',
    'Do not open this bottle.',
    'Great wealth is on its way to you. It is travelling by snail.',
    'A skeleton is just a person who has stopped worrying about lunch.',
    'The answer is yes. Please send the question.',
    'Shopping list: rope, candles, more rope, a good explanation.',
    'The fish have been thinking about you too.',
    'May your socks be dry and your enemies slightly damp.',
    'One day the bards will sing your name. They will get it wrong.',
    'The kraken only wants somebody to hold hands with. And hands. And hands.',
    'My parrot wrote this note. Send crackers. Signed, the captain.',
    'Patience is a virtue. Hurry up and get some.',
    'The stars say you will be lucky. The moon says it has heard that one before.',
    'Your horse knows what you did.',
    'This was going to be a ship in a bottle. I ran out of ship.',
    'Every ending is a new beginning, except with cheese.',
    'Whoever finds this owes me one bottle.',
    'A goblin sold me this prophecy. It says: no refunds.',
    'You have a secret admirer. He is a troll. He likes your bridge.',
    'All great journeys begin with somebody forgetting the sandwiches.',
    'Weather report: wet.',
    'Rescue no longer needed. The crabs and I have opened a tavern.',
    'Fortune favours the bold. The bold have asked it to stop.',
    'Trust your gut, but feed it first.',
    'This note is good for one wish. Lamp not included. Genie on holiday.',
    'I found the lost city. It was not lost. It just did not want visitors.',
    'Sorry, wrong ocean.',
    'You will live a long life and smell faintly of herring.',
    'If you are a mermaid, hello. If you are not a mermaid, please pass this on.',
    'I asked the sea for a sign. It threw a fish at me. I am choosing to be flattered.',
    'The necromancer next door is very quiet. His guests are quieter.',
    'Behind every great wizard is a cat that did the reading.',
    'Avoid the soup.',
    'Tomorrow you will find what you are looking for. It will be in your other hand.',
  ];
  SEA.NOTES = NOTES;
  const NKEY = 'warcamp_bottles'; let seenNotes = null; // (kept on this machine from run to run; in memory only where storage is off)
  function nextNote() {
    if (!seenNotes) { let a = null; try { a = JSON.parse(localStorage.getItem(NKEY) || '[]'); } catch (e) { a = null; } seenNotes = Array.isArray(a) ? a.filter((s) => NOTES.includes(s)) : []; }
    let left = NOTES.filter((s) => !seenNotes.includes(s)); if (!left.length) { const last = seenNotes[seenNotes.length - 1]; seenNotes = []; left = NOTES.filter((s) => s !== last); }
    const s = left[Math.floor(Math.random() * left.length)]; seenNotes.push(s); try { localStorage.setItem(NKEY, JSON.stringify(seenNotes)); } catch (e) { /* no storage here */ } return s;
  }
  // the paper: torn all round, stained by the sea, creased where it was folded, its two ends still curling
  const NW = 178, NH = 96;
  function notePaper(seed) {
    const key = 'note:' + seed; if (CACHE.has(key)) return CACHE.get(key); const R = A.rng(seed * 97 + 5), [c, g] = A.canvas(NW, NH), im = g.createImageData(NW, NH), d = im.data;
    const edge = (n, base, deep) => { const e = []; let v = base; for (let i = 0; i < n; i++) { v += (R() - 0.5) * 1.7; v = clamp(v, 0.4, base + 2); e.push(v); } for (let k = 0; k < 3; k++) { const at = (R() * n) | 0, dp = deep * (0.5 + R() * 0.5), w = 2 + R() * 4; for (let i = 0; i < n; i++) { const q = Math.abs(i - at) / w; if (q < 1) e[i] += dp * (1 - q); } } return e; };
    const eL = edge(NH, 2.4, 9), eR = edge(NH, 2.4, 9), eT = edge(NW, 1.6, 4), eB = edge(NW, 1.6, 6), rings = [0, 1, 2].map(() => [R() * NW, R() * NH, 9 + R() * 17, 0.75 + R() * 0.4]), tide = 0.72 + R() * 0.1, ph = R() * 6;
    const inside = (x, y) => x >= eL[y] && x < NW - eR[y] && y >= eT[x] && y < NH - eB[x] && !(x + y < 5 + R() * 1.2) && !(NW - x + y < 13 + ((x * 7) % 3)); // (one corner long gone)
    const M = new Uint8Array(NW * NH); for (let y = 0; y < NH; y++) for (let x = 0; x < NW; x++) M[y * NW + x] = inside(x, y) ? 1 : 0;
    const at = (x, y) => x >= 0 && y >= 0 && x < NW && y < NH && M[y * NW + x];
    for (let y = 0; y < NH; y++) for (let x = 0; x < NW; x++) { const i = (y * NW + x) * 4; if (!M[y * NW + x]) continue;
      const near = !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1), near2 = !near && (!at(x - 3, y) || !at(x + 3, y) || !at(x, y - 3) || !at(x, y + 3)), line = y > NH * tide + Math.sin(x * 0.07 + ph) * 3 + Math.sin(x * 0.19 + ph * 2) * 1.5;
      let k = 1 + (R() - 0.5) * 0.05 + 0.05 * Math.sin(x * 0.05 + y * 0.11 + ph) * Math.sin(y * 0.09); if (line) k *= 0.93; if (Math.abs(y - (NH * tide + Math.sin(x * 0.07 + ph) * 3 + Math.sin(x * 0.19 + ph * 2) * 1.5)) < 0.8) k *= 0.88;
      for (const [rx, ry, r, q] of rings) { const e = Math.hypot(x - rx, (y - ry) / q) + Math.sin(Math.atan2(y - ry, x - rx) * 5 + rx) * 1.2 - r; if (Math.abs(e) < 0.9) k *= 0.86; else if (e < 0) k *= 0.965; }
      if (y === 32 || y === 64) k *= 0.88; else if (y === 33 || y === 65) k *= 1.06; if (x === 88) k *= 0.93; else if (x === 89) k *= 1.04; // folds
      if (R() < 0.006) k *= 0.8; if (near) k *= 0.42; else if (near2) k *= 0.84;
      d[i] = Math.min(255, 232 * k); d[i + 1] = Math.min(255, 212 * k); d[i + 2] = Math.min(255, 164 * k); d[i + 3] = 255; }
    g.putImageData(im, 0, 0); CACHE.set(key, c); return c;
  }
  // a rolled end of it, seen as a tube (x0..x1 wide, r rows tall), in art pixels
  const noteRoll = (g, x0, y, w, r) => { const N = r * 2 + 1; for (let j = 0; j < N; j++) { const q = (j + 0.5) / N, k = 0.62 + 0.48 * Math.sin(q * PI * 0.86 + 0.32); g.fillStyle = `rgb(${Math.min(255, 226 * k) | 0},${Math.min(255, 204 * k) | 0},${Math.min(255, 154 * k) | 0})`; g.fillRect(x0 + (j === 0 || j === N - 1 ? 1 : 0), y + j, w - (j === 0 || j === N - 1 ? 2 : 0), 1); }
    g.fillStyle = '#5a4024'; g.fillRect(x0 + 1, y - 1, w - 2, 1); g.fillRect(x0 + 1, y + N, w - 2, 1); g.fillRect(x0 - 1, y + 1, 1, N - 2); g.fillRect(x0 + w, y + 1, 1, N - 2); for (const s of [0, w - 3]) { g.fillStyle = '#a8865a'; g.fillRect(x0 + s, y + 1, 3, N - 2); g.fillStyle = '#5a4024'; g.fillRect(x0 + s + 1, y + (r >> 0), 1, 1); } };
  // the note read out: it unrolls over the dimmed screen, and a tap (or Escape) rolls it away. A layer over the scene (js/menu.js G.overlay)
  function readNote(text) {
    let t0 = null, out = null, set = null; const pid = 1 + (NOTES.indexOf(text) + 1) % 5, [cv, g] = A.canvas(NW + 8, NH + 24), fit = (c) => { // as large as it goes, clear of the tears in the paper's sides, its lines as even as they come
      const a = c.getTransform().a, W = (q) => c.measureText(q).width, lay = (m) => { const L = []; let line = ''; for (const w of text.split(' ')) { const q = line ? line + ' ' + w : w; if (line && W(q) > m) { L.push(line); line = w; } else line = q; } L.push(line); return L; };
      if (set && set.a === a) return set;
      for (let z = 28; ; z -= 1) { c.font = `700 ${z}px ${G.FONT_H}`; let L = lay(274); if (z > 12 && !(L.length * z * 1.32 <= 124 && L.every((l) => W(l) <= 276) && (z <= 15 || L.length <= 4))) continue; for (let m = 266; m > 60; m -= 8) { const q = lay(m); if (q.length > L.length) break; L = q; } return (set = { a, z, L }); } };
    const o = { note: text, back() { if (out == null) { out = G.time; G.Sfx.play('leaves'); } },
      draw(c, time) { if (t0 == null) t0 = time; const t = time - t0, shut = out == null ? 0 : clamp((time - out) / 0.22, 0, 1), k = G.ease(t / 0.55) * (1 - shut); if (shut >= 1) { G.overlay = null; return; }
        c.fillStyle = `rgba(8,12,20,${0.62 * Math.min(1, t * 4) * (1 - shut)})`; c.fillRect(-400, -400, G.W + 800, G.H + 800); G.hit(-400, -400, G.W + 800, G.H + 800, { label: 'Close the note', click: () => { if (t > 0.35) o.back(); } });
        const cx = G.W / 2, cy = G.H / 2 + 4, vh = Math.round(8 + (NH - 8) * k), oy = Math.round(cy - vh), ox = Math.round(cx - NW - 8);
        g.clearRect(0, 0, cv.width, cv.height); if (vh > 9) g.drawImage(notePaper(pid), 0, 0, NW, vh, 4, 8, NW, vh); const r = k > 0.98 ? 2 : 3; noteRoll(g, 4, 5 - r + 2, NW, r); noteRoll(g, 4, 8 + vh - r, NW, r);
        c.save(); c.globalAlpha = shut > 0.5 ? 2 - shut * 2 : 1; c.imageSmoothingEnabled = false; c.drawImage(cv, ox, oy - 16, cv.width * 2, cv.height * 2);
        if (t < 1.6) for (let i = 0; i < 5; i++) { const q = t * 1.3 - i * 0.16; if (q > 0 && q < 0.75) { c.fillStyle = i % 2 ? '#9ad8f0' : '#d8f4ff'; c.fillRect(Math.round((cx - 130 + i * 62) / 2) * 2, Math.round((oy + vh * 2 + 8 + q * q * 120) / 2) * 2, 2, 4); } } // the last of the sea runs off it
        const a = clamp((t - 0.42) / 0.3, 0, 1) * (1 - shut) * (1 - shut);
        if (a > 0) { const F = fit(c), lh = F.z * 1.32; c.globalAlpha = a; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${F.z}px ${G.FONT_H}`; F.L.forEach((l, i) => { c.save(); c.translate(cx + Math.sin(i * 2.3 + pid) * 3, cy + (i - (F.L.length - 1) / 2) * lh); c.rotate(Math.sin(i * 1.7 + pid * 2) * 0.011 - 0.006); c.fillStyle = 'rgba(255,240,200,0.5)'; c.fillText(l, 0.5, 1); c.fillStyle = '#3a2216'; c.fillText(l, 0, 0); c.restore(); }); }
        c.restore();
        if (t > 0.9 && !shut) { c.save(); c.globalAlpha = Math.min(1, (t - 0.9) * 3) * 0.9; G.txt(c, 'Tap to put it away', cx, cy + NH + 26, '#e8e0f0', G.bodyPx(), 'center'); c.restore(); }
      } };
    G.overlay = o; G.Sfx.play('leaves'); return o;
  }
  // ---- one catch in its box: icon, name and what it brought, laid out by measuring, so all of it sits inside the frame ----
  // (G.panel's frame is 4 px thick: everything keeps M px clear of it). Text too wide is set smaller, and at the last cut short
  function catchBox(c, h, x, y, w, H, time) {
    x = Math.round(x); const M = 5, F = 4, ih = H - 2 * (F + M), iw = h.card ? Math.round(ih * 0.72) : ih, ix = x + F + M; let tx = ix + ih + 6, tw = x + w - F - M - tx - 1;
    const fit = (str, z, col, yy) => { let q = str; for (;;) { c.font = `700 ${z}px ${G.FONT}`; if (c.measureText(q).width <= tw) break; if (z > 7.5) z -= 0.5; else { str = str.slice(0, -1); q = str.trimEnd() + '\u2026'; if (!str) break; } } G.txt(c, q, tx, yy, col, z, 'left', true); };
    G.panel(c, x, y, w, H, '#1a1220'); if (h.card) G.drawCardFx(c, h.card, ix + Math.round((ih - iw) / 2), y + F + M, iw, ih, { time }); else { c.imageSmoothingEnabled = false; c.drawImage(iconOf(h), ix, y + F + M, ih, ih); }
    const mid = y + H / 2; fit(h.name, 10.5, '#ffffff', mid - 6.5);
    fit(h.gold ? `+$${h.gold}` : h.gem ? `${G.RAR[h.gem].name} Gem` : h.card ? 'A recruit!' : 'Worthless', 10.5, h.gold ? '#ffd23a' : h.gem ? G.RAR[h.gem].color : h.card ? '#9ad8ff' : '#a098b0', mid + 7.5);
    if (h.gold && h.note) { const w0 = c.measureText(`+$${h.gold}`).width + 5; tx += w0; tw -= w0; fit('\u00b7 read it', 10.5, '#ffd23a', mid + 7.5); } // (the sum in the same figures as every other catch)
    G.hit(x, y, w, H, { info: h.card ? h.card : h.gem ? { item: { type: 'gem', rarity: h.gem } } : null, click: h.note ? () => readNote(h.note) : undefined });
  }
  G.FishingScene = () => {
    const RNr = RN(), s = RNr.s, v = s.voyage || (s.voyage = { kind: 'fishing', seed: 7, to: s.stage, step: 'fish' }), st = s.stage;
    v.haul = v.haul || []; v.casts = v.casts || 0;
    G.setMusic('town' + G.world());
    const FW = Math.max(640, Math.ceil(G.W)), FH = 272, T = G.ShipTerrain(st, v.seed || 7, { w: FW, h: FH, ship: 'fishing' }), L = T.L;
    // the anglers: up to three of the army's own units, rods out over the far rail, each with room for its body and its rod
    // (the tall ones a step back from the rail, so nobody fishes off the top of the screen)
    const room0 = L.FX + 8, room1 = L.TIP - 12, anglers = []; let used = 0;
    const stand = (cd) => { const def = cd ? G.UNITS[cd.id] : null, sp = G.Art.sprite(def ? def.sprite : 'footman', cd ? cd.tier || 1 : 1), g = angler(cd, sp), box = reachBox(g); return { cd, sp, g, box, q: blend(g.K.rest, g.K.rest, 0), w: box.x1 - box.x0 }; };
    for (const cd of s.hand) { if (anglers.length > 2) break; if (cd.kind === 'spell' || !G.UNITS[cd.id]) continue; const a = stand(cd); if (anglers.length && used + a.w + 8 * anglers.length > room1 - room0) continue; anglers.push(a); used += a.w; }
    if (!anglers.length) { anglers.push(stand(null)); used = anglers[0].w; }
    { const n = anglers.length, M = masts(FW), bays = [[room0, M[0] - 7], [M[0] + 7, M[1] - 7], [M[1] + 7, room1]], fits = (o) => o.every((b, i) => anglers[i].w <= bays[b][1] - bays[b][0]); // each in a bay of its own between the masts, where that leaves room
      const order = (n === 1 ? [[1], [0], [2]] : n === 2 ? [[0, 2], [0, 1], [1, 2], [2, 0], [1, 0], [2, 1]] : [[0, 1, 2], [0, 2, 1], [1, 0, 2], [2, 0, 1], [1, 2, 0], [2, 1, 0]]).find(fits);
      const pad = Math.min(70, Math.max(0, (room1 - room0 - used) / (n + 1))); let x = room0 + (room1 - room0 - used - pad * (n - 1)) / 2;
      anglers.forEach((a, i) => { const b = order && bays[order[i]]; a.x = Math.round((b ? (b[0] + b[1] - a.w) / 2 : x) - a.box.x0); x += a.w + pad; a.y = Math.min(L.Y1 - 30, Math.max(L.Y0 + 6 + (i % 2) * 4, a.box.top + 5)); }); }
    const R = A.rng((v.seed || 7) + v.casts * 31);
    let st0 = 0, cast = null, msg = null, done = v.casts >= 3 || v.turtleCaught, last = null;
    const parts = [];
    const begin = () => { if (cast || done || G.overlay) return; const a = anglers[v.casts % anglers.length], res = rollCatch(RNr.rnd, st, !v.turtleCaught);
      cast = { a, res, t: 0, phase: 'cast', bx: Math.min(FW - 14, a.x + a.box.x1 + 5 + R() * 30), by: 10 + R() * 14, wait: 1.2 + R() * 1.6 }; G.Sfx.play('swish'); };
    const land = () => { // the catch comes aboard: pay it out now (recorded on the voyage, so a reload can't pay twice)
      const r = cast.res; v.casts++;
      if (r.id === 'turtle') { v.turtleCaught = true; v.step = 'turtle'; RNr.save(); return; }
      if (r.gold) s.money += r.gold; if (r.gem) s.gems.push(r.gem);
      v.haul.push({ id: r.id, name: r.name, gold: r.gold || 0, gem: r.gem || null, card: r.card || null, note: r.id === 'bottle' ? (r.note = nextNote()) : undefined }); RNr.save();
      G.Sfx.play(r.id === 'boots' || r.id === 'kelp' ? 'thud' : r.id === 'gem' ? 'gem' : r.gold ? 'coin' : 'pickup'); last = { r, t: 0 }; if (r.note) readNote(r.note);
      if (v.casts >= 3) done = true;
    };
    const cam = () => { const z = G.W / FW; return z; };
    // how each angler holds its rod right now (POSES): swung back with the arm drawn up, then whipped forward; a bite plucks
    // hand and tip down; reeling in, the rod is heaved up, bent under the catch, the hand giving with every pull
    function want(a) { const K = a.g.K, C = cast && cast.a === a ? cast : null; a.g.sw = !C ? 0 : C.phase === 'cast' ? clamp(C.t / 0.6, 0, 1) * 0.62 : C.phase === 'wait' ? clamp(0.62 + C.t, 0, 1) : 0; const l = a.g.len, sway = Math.sin(st0 * 1.3 + a.x) * 0.04; let q;
      if (!C) { q = blend(K.rest, K.rest, 0); q.an += sway; q.bow = 1; return q; }
      if (C.phase === 'cast') { const k = clamp(C.t / 0.6, 0, 1); if (k < 0.45) { q = blend(K.rest, K.back, Math.sin(k / 0.45 * PI / 2)); q.bow = 2 * k / 0.45; } else { const e = 1 - Math.pow(1 - (k - 0.45) / 0.55, 3); q = blend(K.back, K.fwd, e); q.bow = -4 * (1 - e) - 1; } }
      else if (C.phase === 'wait') { q = blend(K.fwd, K.wait, G.ease(C.t * 1.6)); q.an += sway; q.bow = 1; }
      else if (C.phase === 'bite') { const p = Math.abs(Math.sin(C.t * 14)); q = blend(K.wait, K.bite, 0.25 + 0.75 * p); q.bow = l * (0.14 + 0.16 * p); }
      else { const k = G.ease(C.t / 0.5), p = Math.sin(C.t * 17) * (1 - k * 0.6); q = blend(K.bite, K.reel, k); q.a += p * 0.07; q.b += p * 0.1; q.y += p * 0.35; q.hy += p * 0.05; q.hf -= p * 0.03; q.bow = l * 0.28 * (1 - k * 0.55); }
      return q; }
    const bobOf = (a) => Math.round(Math.sin(st0 * 1.5 + a.x) * 0.5);
    const rockOf = (a) => Math.round(a.q.x * (a.g.rock || 0));
    function rodTip(a) { const [x, y] = rodEnd(a.g, a.q); return [a.x + rockOf(a) + x, a.y + bobOf(a) + y]; }
    return {
      update(dt) { st0 += dt; T.update(dt); for (const a of anglers) a.q = blend(a.q, want(a), 1 - Math.exp(-dt * (cast && cast.a === a ? 34 : 7))); if (last) last.t += dt;
        for (const p of parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 200 * dt; } for (let i = parts.length - 1; i >= 0; i--) if (parts[i].t <= 0) parts.splice(i, 1);
        if (!cast) return; const C = cast; C.t += dt;
        if (C.phase === 'cast' && C.t > 0.6) { C.phase = 'wait'; C.t = 0; for (let i = 0; i < 6; i++) parts.push({ x: C.bx, y: C.by, vx: (R() - 0.5) * 30, vy: -30 - R() * 30, t: 0.5, c: T.foam[i % 2] }); }
        else if (C.phase === 'wait' && C.t > C.wait) { C.phase = 'bite'; C.t = 0; G.Sfx.play('click'); }
        else if (C.phase === 'bite' && C.t > (C.res.id === 'turtle' ? 1.6 : 0.7)) { C.phase = 'reel'; C.t = 0; G.Sfx.play('whoosh'); if (C.res.id === 'turtle') { G.Sfx.play('roar'); for (let i = 0; i < 40; i++) parts.push({ x: C.bx + (R() - 0.5) * 30, y: C.by, vx: (R() - 0.5) * 120, vy: -60 - R() * 120, t: 1.2, c: R() < 0.5 ? T.foam[0] : T.soul ? '#5ae8a8' : '#9ad8f0' }); } }
        else if (C.phase === 'reel' && C.t > (C.res.id === 'turtle' ? 1.3 : 0.9)) { const turtle = C.res.id === 'turtle'; land(); if (turtle) { C.phase = 'turtle'; C.t = 0; G.Sfx.play('boom'); } else cast = null; }
      },
      draw(c, time) {
        const z = cam(), oy = 0; c.fillStyle = '#0a1a24'; c.fillRect(0, 0, G.W, G.H);
        c.save(); c.scale(z, z); c.translate(0, oy);
        T.drawGround(c, time);
        const list = T.drawables(time);
        for (const a of anglers) list.push({ y: a.y, draw: (cc) => { // each angler leans on the rail, rod up, line in the water
          const [tx, ty] = rodTip(a), C = cast && cast.a === a ? cast : null; cc.save(); cc.translate(a.x + rockOf(a), a.y + bobOf(a)); a.g.time = time || 0.001; drawAngler(cc, a.g, a.q); cc.restore();
          let bx = Math.max(tx + 8, a.x + a.box.side + 3), by = 20; if (C) { if (C.phase === 'cast') { const k = Math.min(1, C.t / 0.6); const q = clamp((k - 0.5) * 2, 0, 1); bx = mix(tx, C.bx, q); by = mix(ty + 3, C.by, q) - Math.sin(q * PI) * 20; } else if (C.phase === 'reel' || C.phase === 'turtle') { bx = tx; by = ty; } else { bx = C.bx; by = C.by + (C.phase === 'bite' ? 2 + Math.sin(C.t * 30) * 1.5 : Math.sin(time * 3) * 0.8); } }
          if (!C || C.phase !== 'turtle') { cc.strokeStyle = 'rgba(240,240,240,0.7)'; cc.lineWidth = 0.6; cc.beginPath(); cc.moveTo(tx, ty); cc.quadraticCurveTo((tx + bx) / 2, Math.max(ty, by) + (C && C.phase === 'bite' ? 0 : 6), bx, by); cc.stroke();
            if (!C || C.phase !== 'reel') { cc.fillStyle = '#e83a2a'; cc.fillRect(Math.round(bx) - 1, Math.round(by) - 2, 3, 2); cc.fillStyle = '#ffffff'; cc.fillRect(Math.round(bx) - 1, Math.round(by), 3, 1); } }
          if (C && C.phase === 'bite') { G.txt(cc, '!', C.bx, C.by - 10 - Math.abs(Math.sin(C.t * 10)) * 3, '#ffd23a', 12, 'center', true, true); for (let k = 0; k < 2; k++) { const rr = ((C.t * 1.5 + k * 0.5) % 1) * 9; cc.strokeStyle = T.soul ? `rgba(170,255,215,${1 - rr / 9})` : `rgba(255,255,255,${1 - rr / 9})`; cc.lineWidth = 1; cc.beginPath(); cc.ellipse(C.bx, C.by + 2, rr, rr * 0.4, 0, 0, 7); cc.stroke(); } }
        } });
        list.sort((a, b) => a.y - b.y).forEach((o) => o.draw(c));
        // the catch flying aboard on the line
        if (cast && (cast.phase === 'reel' || cast.phase === 'turtle')) { const C = cast, turtle = C.res.id === 'turtle', [tx, ty] = rodTip(C.a);
          if (!turtle) { const k = clamp(C.t / 0.9, 0, 1), x = mix(C.bx, C.a.x + 18, k), y = mix(C.by, C.a.y + 8, k) - Math.sin(k * PI) * 40;
            c.strokeStyle = 'rgba(240,240,240,0.7)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(tx, ty); c.lineTo(x, y - 6); c.stroke();
            c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(Math.sin(st0 * 12) * 0.4); const ic = iconOf(C.res.id === 'card' ? { id: 'bottle' } : C.res); if (C.res.id === 'card') { c.fillStyle = '#e8dcc0'; c.fillRect(-6, -8, 12, 16); c.fillStyle = '#8a5a30'; c.fillRect(-5, -7, 10, 14); c.fillStyle = '#ffd23a'; c.fillRect(-1, -2, 2, 2); } else c.drawImage(ic, -8, -8, 16, 16); c.restore(); }
          else { const k = clamp(C.t / 1.3, 0, 1), S = G.Art.sprite(G.UNITS.dragon_turtle.sprite, worldOf(st)), f = C.phase === 'turtle' ? S.atk[1] : S.atk[0], lx = FW * 0.56, ly = L.MID + 40, x = C.phase === 'turtle' ? lx : mix(C.bx, lx, k), y = C.phase === 'turtle' ? ly : mix(C.by + 20, ly, k) - Math.sin(k * PI) * 70;
            c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(-1, 1); c.drawImage(f.c, -f.ax, -f.ay); c.restore();
            if (C.phase === 'turtle' && C.t < 0.4) { c.fillStyle = `rgba(255,255,255,${0.5 - C.t})`; c.fillRect(0, 0, FW, FH); } } }
        for (const p of parts) { c.fillStyle = p.c; c.globalAlpha = Math.min(1, p.t * 2); c.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); } c.globalAlpha = 1;
        T.drawAmbient(c, time);
        c.restore();
        // the haul and the controls, below the deck
        const by = FH * z + 4, cx = G.W / 2;
        c.fillStyle = '#1a1220'; c.fillRect(0, by - 4, G.W, G.H - by + 4);
        G.txt(c, `Fishing · cast ${Math.min(3, v.casts + (cast ? 1 : 0))} of 3`, 12, by + 10, '#ffe08a', 12, 'left', true, true);
        v.haul.forEach((h, i) => catchBox(c, h, 10 + i * 154, by + 20, 148, 44, time));
        if (last && last.t < 2.2) { const a = Math.min(1, (2.2 - last.t) * 2), r = last.r; c.save(); c.globalAlpha = a; G.txt(c, r.name + '!', cx, FH * z * 0.42 - last.t * 10, r.id === 'boots' || r.id === 'kelp' ? '#c8c0b0' : '#ffe08a', 18, 'center', true, true); G.txt(c, r.desc || '', cx, FH * z * 0.42 + 19 - last.t * 10, '#e8e0f0', G.fitPx(c, r.desc || '', G.W - 24, G.bodyPx('body', 10)), 'center'); c.restore(); }
        if (cast && cast.phase === 'turtle') { const sc = 1 + Math.max(0, 0.3 - cast.t) * 2; c.save(); c.translate(cx, FH * z * 0.3); c.scale(sc, sc); G.txt(c, 'DRAGON TURTLE!', 0, 0, '#ff6a4a', 26, 'center', true, true); c.restore();
          G.txt(c, 'It hauls itself onto the deck. Fight it!', cx, FH * z * 0.3 + 24, '#ffd8a0', G.bodyPx('body', 12), 'center');
          if (cast.t > 0.8) G.button(c, 'Fight!', G.W - 150, by + 8, 130, 30, '#b0402a', () => { G.go(G.BattleScene('turtle')); }, { size: 14 }); return; }
        if (done) G.button(c, 'Make landfall', G.W - 160, by + 8, 140, 30, '#3d8b4a', () => { v.step = 'loot'; v.fought = 'fishing'; v.won = true; RNr.save(); G.go(G.SeaLootScene()); }, { size: 13 });
        else if (!cast) G.button(c, v.casts ? 'Cast again' : 'Cast a line', G.W - 160, by + 8, 140, 30, '#3a7ab0', begin, { size: 13 });
      },
    };
  };

  // ---- the spoils (or the losses) of a voyage, then landfall at the new level's shop ----
  G.SeaLootScene = () => {
    const RNr = RN(), s = RNr.s, v = s.voyage || { kind: 'fishing', won: true, fought: 'fishing', step: 'loot' }; if (!s.voyage) s.voyage = v;
    const L = SEA.loot(), kind = v.fought || v.kind, won = v.won !== false;
    let pick = null, took = !L.cards.length, t0 = 0;
    const fishCard = (v.haul || []).map((h) => h.card).find((cd) => cd) || null; let fishTook = !fishCard || v.fishCardTaken;
    G.townMusic();
    const title = kind === 'fishing' ? 'The Day\'s Catch' : !won ? (kind === 'turtle' ? 'It Got Away' : 'Driven Off') : kind === 'pirates' ? 'Plunder from the Pirates' : kind === 'merfolk' ? 'The Merfolk\'s Tribute' : 'The Dragon Turtle\'s Hoard';
    const sub = kind === 'fishing' ? 'Whatever the sea gave up' : !won ? (L.lines[0] ? L.lines[0][0] : '') : kind === 'merfolk' ? 'The kraken is gone; the merfolk hand over their treasure' : kind === 'pirates' ? 'Their captain\'s strongbox and a hold full of loot' : 'Pearls, wreck-gold and a gem from its gullet';
    return {
      band: true, update(dt) { t0 += dt; },
      draw(c, t) {
        const gr = c.createLinearGradient(0, 0, 0, G.H); gr.addColorStop(0, '#1e4a6a'); gr.addColorStop(1, '#0a1a28'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
        for (let i = 0; i < 30; i++) { const x = ((i * 53 - t * (8 + i % 5)) % (G.W + 20) + G.W + 20) % (G.W + 20) - 10, y = 40 + (i * 37) % (G.H - 60); c.fillStyle = 'rgba(160,220,255,0.18)'; c.fillRect(Math.round(x), y, 6 + i % 7, 1); }
        G.midBlock(c, () => this.body(c, t));
      },
      body(c, t) {
        const cx = G.W / 2;
        G.txt(c, title, cx, 24, won ? '#ffd23a' : '#ff9a7a', 20, 'center', true, true); G.txt(c, sub, cx, 44, '#e8d8b8', G.fitPx(c, sub, G.W - 24, G.bodyPx()), 'center');
        let y = 58;
        if (kind === 'fishing') { // the haul, item by item
          const hl = v.haul || [], tot = hl.reduce((a, h) => a + (h.gold || 0), 0);
          hl.forEach((h, i) => catchBox(c, h, cx - (hl.length * 156 - 6) / 2 + i * 156, y, 150, 46, t));
          if (!hl.length) G.txt(c, 'Not a nibble.', cx, y + 22, '#c8c0d0', 12, 'center');
          y += 56; if (tot) { const s1 = `+$${tot} in all`; c.font = `700 13px ${G.FONT_H}`; const tw = c.measureText(s1).width, x0 = Math.round(cx - (tw + 26) / 2); c.drawImage(G.icons.coin, x0, y, 20, 20); G.txt(c, s1, x0 + 26, y + 11, '#ffd23a', 13, 'left', true, true); y += 30; } // (coin and sum centred together)
          if (fishCard && !fishTook) { G.txt(c, 'The drowned recruit wants to join you:', cx, y, '#e0d8ea', G.bodyPx(), 'center'); const x = cx - 36; G.drawCardFx(c, fishCard, x, y + 12, 72, 100, { time: t });
            G.hit(x, y + 12, 72, 100, { info: fishCard }); G.button(c, 'Take', x + 6, y + 116, 60, 22, '#3d8b4a', () => { const r = RNr.addCard(fishCard); if (!r.ok) { G.toast(r.msg, '#ff7a7a'); G.Sfx.play('deny'); return; } G.Sfx.play(r.merged ? 'tierup' : 'buy'); v.fishCardTaken = true; fishTook = true; RNr.save(); }, { size: 12 }); }
        } else if (!won) {
          G.panel(c, cx - 160, y, 320, 50, '#1a1220'); c.drawImage(G.icons.skull || G.icons.coin, cx - 150, y + 9, 32, 32);
          G.txt(c, L.lost ? `-$${L.lost}` : 'Nothing lost', cx - 108, y + 19, L.lost ? '#ff7a6a' : '#c8c0d0', 18, 'left', true, true); G.txt(c, L.lines[0] ? L.lines[0][0] : '', cx - 108, y + 37, '#cfc6d8', 9, 'left');
          if ((v.haul || []).length) G.txt(c, `You keep the day's catch (${v.haul.length} item${v.haul.length > 1 ? 's' : ''}).`, cx, y + 69, '#e0d8ea', G.bodyPx(), 'center');
          if (fishCard && !fishTook) { const x = cx - 36, yy = y + 84; G.drawCardFx(c, fishCard, x, yy, 72, 100, { time: t }); G.hit(x, yy, 72, 100, { info: fishCard });
            G.button(c, 'Take', x + 6, yy + 106, 60, 22, '#3d8b4a', () => { const r = RNr.addCard(fishCard); if (!r.ok) { G.toast(r.msg, '#ff7a7a'); G.Sfx.play('deny'); return; } G.Sfx.play(r.merged ? 'tierup' : 'buy'); v.fishCardTaken = true; fishTook = true; RNr.save(); }, { size: 12 }); }
        } else {
          const bw = 150, items = []; if (L.relic) items.push({ relic: L.relic }); if (L.gem) items.push({ gem: L.gem });
          const n = items.length + 1, wd = items.map((it) => { if (!it.relic) return bw; c.font = `700 12px ${G.FONT}`; return Math.max(bw, Math.ceil(c.measureText(G.RELICS[it.relic].name).width) + 48 + 12); }); // (a box as wide as its relic's name asks for)
          const x0 = Math.round(cx - (bw + wd.reduce((a, q) => a + q + 8, 0)) / 2); // the gold and every item side by side, centred as one row
          G.panel(c, x0, y, bw, 50, '#1a1220'); c.drawImage(G.icons.coin, x0 + 8, y + 9, 32, 32); G.txt(c, `+$${L.gold}`, x0 + 50, y + 19, '#ffd23a', 18, 'left', true, true); G.txt(c, kind === 'turtle' ? 'wreck-gold' : 'plundered gold', x0 + 50, y + 37, '#cfc6d8', 9, 'left');
          items.forEach((it, i) => { const x = x0 + bw + 8 + wd.slice(0, i).reduce((a, q) => a + q + 8, 0), w = wd[i]; G.panel(c, x, y, w, 50, '#1a1220');
            if (it.relic) { const R = G.RELICS[it.relic]; c.drawImage(G.icons[R.icon], x + 8, y + 9, 32, 32); G.txt(c, R.name, x + 48, y + 19, '#ffc531', 12, 'left', true); G.txt(c, 'Relic', x + 48, y + 36, '#cfc6d8', 9, 'left'); G.hit(x, y, w, 50, { info: { relic: it.relic } }); }
            else { c.drawImage(G.gemIcon[it.gem], x + 8, y + 9, 32, 32); G.txt(c, `${G.RAR[it.gem].name} Gem`, x + 48, y + 19, G.RAR[it.gem].color, 12, 'left', true); G.txt(c, 'Evolves a card', x + 48, y + 36, '#cfc6d8', 9, 'left'); G.hit(x, y, bw, 50, { info: { item: { type: 'gem', rarity: it.gem } } }); } });
          if ((v.haul || []).length && kind === 'turtle') G.txt(c, `...on top of the day's catch (${v.haul.length} item${v.haul.length > 1 ? 's' : ''})`, cx, y + 60, '#cfe4ff', G.bodyPx('note', 10), 'center');
          if (!took) { G.txt(c, kind === 'turtle' ? 'Something else washed up in its wake: take one' : 'And a recruit from among the prisoners: take one', cx, 134, '#e0d8ea', G.bodyPx('body', 12), 'center');
            L.cards.forEach((cd, i) => { const x = cx - (L.cards.length * 84) / 2 + i * 84 + 6, yy = 150; G.drawCardFx(c, cd, x, yy, 72, 100, { time: t, sel: pick === cd, halo: G.RAR[G.cardDef(cd).rarity].idx >= 3 ? G.RAR[G.cardDef(cd).rarity].color : null });
              G.hit(x, yy, 72, 100, { info: cd, click: () => { pick = pick === cd ? null : cd; G.Sfx.play('cardSelect'); } });
              if (pick === cd) G.button(c, 'Take', x + 6, yy + 106, 60, 22, '#3d8b4a', () => { const r = RNr.addCard(cd); if (!r.ok) { G.toast(r.msg, '#ff7a7a'); G.Sfx.play('deny'); return; } G.Sfx.play(r.merged ? 'tierup' : 'buy'); took = true; L.cards = []; RNr.save(); }, { size: 12 }); }); }
        }
        G.button(c, 'Make landfall', cx - 64, 300, 128, 26, '#3d8b4a', () => SEA.arrive(), { size: 12 });
      },
    };
  };
})();
