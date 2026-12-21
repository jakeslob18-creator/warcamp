// ===== WARCAMP — title logo: hand-built wooden lettering (owned by the title helper) =====
// G.TitleLogo.draw(c, cx, cy, t) draws "W[emblem]RCAMP": every letter is lashed together from shaded planks, logs and
// sharpened stakes, with a sword (R), a battle-axe (C) and a spear (P) built into the letterforms. The A of
// w-A-rcamp is the campfire emblem (G.Emblem.draw), whose firelight flickers over the neighbouring wood.
// The wooden letters are rasterised once, pixel by pixel, into a cached canvas at native logical resolution;
// each frame only blits the cache, draws the emblem and a cheap flicker glow.
(() => {
  const CW = 488, CH = 118;            // cache size (logical px)
  const YT = 30, YB = 92, LH = YB - YT; // cap top / baseline inside the cache: letters are 62 px tall
  const MIDY = (YT + YB) / 2;
  let cache = null, glow = null, slotA = null;

  const hx = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const ramp = (...cs) => cs.map(hx);
  const R = {
    oak: ramp('#2e1a0c', '#4a2c16', '#68401f', '#875a2e', '#a8743e', '#c89254', '#e2b274'),
    pine: ramp('#33200f', '#523519', '#734c25', '#946634', '#b38447', '#cfa262', '#e8c084'),
    grey: ramp('#2a2018', '#43362a', '#5e4e3c', '#7a6750', '#968266', '#b19c7e', '#cab698'), // weathered
    bark: ramp('#1e120a', '#33200f', '#4a3018', '#5e3e20'),
    fresh: ramp('#7a5a32', '#a37c48', '#c8a064', '#e2c088', '#f4dcaa'),
    ring: ramp('#8a6438', '#b48a52', '#d8b070', '#ecca8c'),
    steel: ramp('#1c2028', '#353c4a', '#56606f', '#808b9c', '#aab5c4', '#d4dde8', '#f6fbff'),
    iron: ramp('#18181e', '#2a2a32', '#3e3e48', '#585864', '#7c7c8a'),
    gold: ramp('#5a3c0c', '#8c6216', '#bf8c26', '#e2b450', '#ffe08a'),
    leather: ramp('#2a160c', '#432414', '#5e361e', '#7a4a2a'),
    rope: ramp('#4a3820', '#715a34', '#9a7e4c', '#c2a46a'),
  };
  const OUT = hx('#140c10');
  const L = (() => { const x = -0.55, y = -0.83, m = Math.hypot(x, y); return [x / m, y / m]; })(); // light from top-left

  // ---------- tiny raster engine over an RGBA buffer ----------
  let buf, A; // A = opaque mask (1 = letter pixel)
  const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const put = (x, y, col) => { if (x < 0 || y < 0 || x >= CW || y >= CH) return; const i = (y * CW + x) * 4; buf[i] = col[0]; buf[i + 1] = col[1]; buf[i + 2] = col[2]; buf[i + 3] = 255; A[y * CW + x] = 1; };
  const pick = (rp, b) => rp[Math.max(0, Math.min(rp.length - 1, Math.floor(b * rp.length)))];

  // A beam from (x1,y1) to (x2,y2), thickness w. o: { mat:'oak'|'pine'|'grey', round:log?, capA/capB:'flat'|'point'|'ring',
  // seed, knots, uFrom, uTo (paint only a sub-range), shade(u,v,t,len,side) -> rgb (custom material), depth }
  function beam(x1, y1, x2, y2, w, o = {}) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
    const hw = w / 2, seed = o.seed || 1, pl = o.pointLen || w * 1.35;
    const nl = nx * L[0] + ny * L[1]; // how much the +v side faces the light
    const halfAt = (u) => {
      if (u < 0 || u > len) return -1;
      if (o.capB === 'point' && u > len - pl) return hw * (len - u) / pl;
      if (o.capA === 'point' && u < pl) return hw * u / pl;
      return hw;
    };
    const knots = [];
    const nk = o.knots != null ? o.knots : (len > 26 ? 2 : len > 14 ? 1 : 0);
    for (let k = 0; k < nk; k++) knots.push([len * (0.22 + 0.56 * hash(k, seed, 3)), (hash(seed, k, 5) - 0.5) * hw * 0.9, 1.3 + hash(k, k, seed) * 1.1]);
    const minx = Math.floor(Math.min(x1, x2) - w - 2), maxx = Math.ceil(Math.max(x1, x2) + w + 2), miny = Math.floor(Math.min(y1, y2) - w - 2), maxy = Math.ceil(Math.max(y1, y2) + w + 2);
    const depth = o.depth == null ? [1, 2] : o.depth;
    // pass 0: extrusion (the beam's dark side, gives the letters thickness), pass 1: the lit front face
    for (let pass = depth ? 0 : 1; pass < 2; pass++) {
      const ox = pass ? 0 : depth[0], oy = pass ? 0 : depth[1];
      for (let py = miny; py <= maxy + 3; py++) for (let px = minx; px <= maxx + 3; px++) {
        const rx = px + 0.5 - ox - x1, ry = py + 0.5 - oy - y1, u = rx * ux + ry * uy, v = rx * nx + ry * ny;
        const ha = halfAt(u); if (ha < 0 || Math.abs(v) > ha) continue;
        if (o.uFrom != null && (u < o.uFrom || u > o.uTo)) continue;
        if (!pass) { put(px, py, o.dark || (o.shade ? R.iron[0] : R.bark[0])); continue; }
        const t = v / hw, side = t * nl;
        if (o.shade) { put(px, py, o.shade(u, v, t, len, side, px, py)); continue; }
        const tip = (o.capB === 'point' && u > len - pl) || (o.capA === 'point' && u < pl);
        if (tip) { // freshly whittled point: two facets, the lit one pale
          const f = side > 0.02 ? 0.82 : side < -0.02 ? 0.3 : 0.6; put(px, py, pick(R.fresh, f + (hash(px, py, seed) - 0.5) * 0.12)); continue;
        }
        let b;
        if (o.round) { // log: cylinder shading + bark rim
          if (Math.abs(t) > 0.8) { put(px, py, pick(R.bark, 0.35 + side * 0.6 + hash(px, py, seed) * 0.35)); continue; }
          b = 0.56 + side * 0.34 - t * t * 0.22;
        } else { // plank: flat face with bevelled edges
          b = 0.55 + (Math.abs(t) > 0.72 ? (side > 0 ? 0.24 : -0.22) : side * 0.06);
        }
        // grain: wavy dark lines along the beam, bent around knots
        let ph = v;
        for (const [ku, kv, kr] of knots) { const d = Math.hypot(u - ku, v - kv); if (d < kr * 3.2) ph += (v - kv) * (kr * 3.2 - d) / (kr * 3.2) * 1.4 * Math.sign(v - kv || 1); }
        const g = Math.sin((ph + Math.sin(u * 0.11 + seed) * 1.3) * 1.55 + seed * 2.7);
        if (g > 0.8) b -= 0.17; else if (g < -0.93) b += 0.08;
        b += (hash(px, py, seed) - 0.5) * 0.09;
        if (o.capA === 'flat' || o.capA == null) { if (u < 1.2) b -= 0.12; }
        if (o.capB === 'flat' || o.capB == null) { if (u > len - 1.2) b -= 0.12; }
        let col = pick(R[o.mat || 'oak'], b);
        for (const [ku, kv, kr] of knots) { // knots: dark heart with a ring
          const d = Math.hypot(u - ku, (v - kv) * 1.25);
          if (d < kr * 0.55) col = R.oak[0]; else if (d < kr) col = pick(R[o.mat || 'oak'], 0.16); else if (d < kr + 0.8) col = pick(R[o.mat || 'oak'], b + 0.12);
        }
        put(px, py, col);
      }
    }
    // ring ends: the cut face of a log, with growth rings and the pith
    for (const [cap, ex, ey] of [[o.capA, x1, y1], [o.capB, x2, y2]]) if (cap === 'ring') ringEnd(ex, ey, hw + 0.4, seed);
    return { x1, y1, x2, y2, w, ux, uy, nx, ny, len };
  }
  function ringEnd(cx, cy, r, seed) {
    for (let py = Math.floor(cy - r - 1); py <= cy + r + 1; py++) for (let px = Math.floor(cx - r - 1); px <= cx + r + 1; px++) {
      const dx = px + 0.5 - cx, dy = py + 0.5 - cy, d = Math.hypot(dx, dy * 1.08); if (d > r) continue;
      if (d > r - 1) { put(px, py, pick(R.bark, 0.3 + (dx < 0 ? 0.3 : 0) + (dy < 0 ? 0.2 : 0))); continue; }
      const ring = Math.sin(d * 2.3 + hash(seed, 1, 1) * 2) > 0.55;
      let b = 0.62 - d / r * 0.18 + (dx + dy < 0 ? 0.12 : -0.06) + (ring ? -0.3 : 0);
      if (d < 0.9) b = 0.05;
      put(px, py, pick(R.ring, b));
    }
  }
  // a band wrapped round a beam: rope lashing or an iron strap with rivets
  function band(bm, u0, kind, wid) {
    const n = kind === 'rope' ? 6 : 4, hw = bm.w / 2 + 1, half = (wid || n) / 2;
    // only the pixels the band can cover: a box round its centre on the beam (it used to sweep the whole cache per band)
    const bx = bm.x1 + bm.ux * u0, by = bm.y1 + bm.uy * u0, br = Math.hypot(half, hw) + 2;
    const y0 = Math.max(0, Math.floor(by - br)), y1 = Math.min(CH - 1, Math.ceil(by + br)), x0 = Math.max(0, Math.floor(bx - br)), x1 = Math.min(CW - 1, Math.ceil(bx + br));
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const rx = px + 0.5 - bm.x1, ry = py + 0.5 - bm.y1, u = rx * bm.ux + ry * bm.uy, v = rx * bm.nx + ry * bm.ny;
      if (Math.abs(u - u0) > half || Math.abs(v) > hw) continue;
      const t = v / hw, side = t * (bm.nx * L[0] + bm.ny * L[1]);
      if (kind === 'rope') { const s = ((u - u0 + v * 0.7) % 2.6 + 2.6) % 2.6; put(px, py, pick(R.rope, (s < 1.3 ? 0.75 : 0.35) + side * 0.25 - Math.abs(t) * 0.2)); }
      else {
        const top = u - u0 < -half + 1;
        let col = pick(R.iron, 0.55 + side * 0.35 + (top ? 0.3 : 0) - (u - u0 > half - 1 ? 0.3 : 0));
        if (Math.abs(Math.abs(v) - (hw - 2)) < 0.7 && Math.abs(u - u0) < 0.8) col = R.steel[5];
        put(px, py, col);
      }
    }
  }
  const nail = (x, y) => { x = Math.round(x); y = Math.round(y); put(x, y, R.steel[5]); put(x + 1, y, R.iron[2]); put(x, y + 1, R.iron[2]); put(x + 1, y + 1, R.iron[1]); };
  const stud = (x, y) => { x = Math.round(x); y = Math.round(y); put(x, y - 2, R.steel[4]); put(x, y - 1, R.steel[5]); put(x - 1, y, R.iron[3]); put(x, y, R.steel[3]); put(x + 1, y, R.iron[1]); };

  // ---------- steel materials ----------
  const blade = (u, v, t, len, side) => { // sword blade: bevelled edges, a dark fuller down the middle
    if (Math.abs(t) < 0.18 && u < len - 9) return R.steel[2];
    if (Math.abs(t) > 0.72) return side > 0 ? R.steel[6] : R.steel[3];
    return side > 0 ? R.steel[5] : R.steel[3];
  };
  const spearhead = (u, v, t, len, side) => (Math.abs(t) < 0.16 ? R.steel[2] : side > 0 ? (Math.abs(t) > 0.7 ? R.steel[6] : R.steel[5]) : R.steel[3]);
  const leather = (u, v, t, len, side) => pick(R.leather, 0.5 + side * 0.4 + ((Math.floor(u) % 3) === 0 ? -0.3 : 0));
  const gold = (u, v, t, len, side) => pick(R.gold, 0.55 + side * 0.45);
  const shaft = (u, v, t, len, side, px, py) => pick(R.pine, 0.55 + side * 0.32 - t * t * 0.2 + (Math.sin(v * 2 + u * 0.05) > 0.85 ? -0.15 : 0) + (hash(px, py, 9) - 0.5) * 0.08);

  // ---------- letters (local coords: x from the letter's left edge, y in cache space) ----------
  // each builder gets a transform p(x, y) -> [cx, cy] that adds the letter's offset and a slight tilt
  function letterW(p) {
    const a = beam(...p(5, YT - 7), ...p(19, YB), 10, { mat: 'oak', capA: 'point', round: true, seed: 11 });
    const b = beam(...p(36, YT + 12), ...p(20, YB), 8, { mat: 'grey', capA: 'point', seed: 12 });
    const c = beam(...p(35, YT + 12), ...p(51, YB), 8, { mat: 'grey', capA: 'point', seed: 13 });
    const d = beam(...p(68, YT - 7), ...p(52, YB), 10, { mat: 'oak', capA: 'point', round: true, seed: 14 });
    band(a, a.len - 7, 'iron', 4); band(d, d.len - 7, 'iron', 4);
    band(b, 9, 'rope'); nail(...p(19, YB - 6)); nail(...p(51, YB - 6));
    stud(...p(10, YT + 14)); stud(...p(63, YT + 14));
  }
  function letterR(p) {
    // the stem is a sword planted point-up: pommel, leather grip, gold crossguard, long blade
    beam(...p(9, YB - 15), ...p(9, YT - 14), 8, { capB: 'point', pointLen: 9, shade: blade, seed: 21 });
    beam(...p(9, YB + 3), ...p(9, YB - 13), 5, { shade: leather, seed: 22 });
    beam(...p(-1, YB - 14), ...p(19, YB - 14), 4, { shade: gold, seed: 23, depth: [1, 1] });
    put(...p(9, YB + 4).map(Math.round), R.gold[3]);
    beam(...p(7, YB + 3), ...p(11, YB + 3), 4, { shade: gold, seed: 24, depth: [1, 1] });
    // bowl and leg from planks, lashed to the blade
    const top = beam(...p(4, YT + 4), ...p(38, YT + 5), 9, { mat: 'pine', capA: 'ring', seed: 25 });
    const rt = beam(...p(41, YT + 1), ...p(42, YT + 33), 9, { mat: 'oak', seed: 26 });
    const mid = beam(...p(43, YT + 31), ...p(5, YT + 33), 8, { mat: 'pine', capB: 'ring', seed: 27 });
    beam(...p(22, YT + 34), ...p(46, YB), 9, { mat: 'oak', round: true, capB: 'ring', seed: 28 });
    band(top, 6, 'rope', 6); band(mid, mid.len - 6, 'rope', 6);
    nail(...p(38, YT + 3)); nail(...p(39, YT + 31)); nail(...p(26, YT + 34));
  }
  function letterC(p) {
    // the top arm is a battle-axe haft: the steel head bites downward at its end
    const lf = beam(...p(7, YT + 13), ...p(7, YB - 13), 11, { mat: 'oak', round: true, seed: 31 });
    beam(...p(22, YT + 1), ...p(5, YT + 18), 10, { mat: 'pine', seed: 32 });
    beam(...p(4, YB - 18), ...p(22, YB - 1), 10, { mat: 'pine', seed: 33 });
    const bot = beam(...p(18, YB - 5), ...p(44, YB - 8), 9, { mat: 'grey', capB: 'ring', seed: 34 });
    const haft = beam(...p(16, YT + 6), ...p(47, YT + 2), 6, { shade: shaft, seed: 35 });
    band(haft, 4, 'rope', 5);
    // axe head: a bearded crescent hanging below the haft's end
    const hx0 = p(37, YT + 3), ax = hx0[0], ay = hx0[1];
    for (let py = -6; py <= 30; py++) for (let px = -8; px <= 20; px++) { // drawn 1.5x so the head reads clearly
      const X = px / 1.5, Y = py / 1.5; let inside = false, edge = false;
      // socket around the haft
      if (X >= -3 && X <= 4 && Y >= -4 && Y <= 4) inside = true;
      // cheek + beard: widens downward into a curved cutting edge
      const wdt = 4 + Math.max(0, Y) * 0.55; if (Y > 2 && Y < 18 && X > -2 && X < wdt) inside = true;
      const cx = X - (wdt - 1), arc = Y > 2 && Y < 18 && Math.abs(cx) < 1.5;
      if (Y >= 17 && Y <= 19 && X > 0 && X < 13) inside = Math.hypot(X - 9, Y - 13) < 7;
      if (!inside) continue;
      edge = arc || (Y > 13 && Math.hypot(X - 9, Y - 13) > 5.5);
      const lit = X - Y * 0.3 < 2;
      let col = edge ? R.steel[6] : lit ? R.steel[4] : R.steel[2];
      if (X >= -3 && X <= 4 && Y >= -4 && Y <= 4) col = (Y < -3.4 || X < -2.4) ? R.iron[4] : R.iron[2];
      put(Math.round(ax + px), Math.round(ay + py), col);
    }
    nail(...p(20, YB - 5)); nail(...p(9, YT + 18)); nail(...p(9, YB - 18));
    band(lf, lf.len / 2, 'iron', 4); void bot;
  }
  function letterA(p) {
    // an A-frame of two logs whose sharpened tips cross at the top, palisade style
    const l = beam(...p(3, YB), ...p(33, YT - 9), 10, { mat: 'oak', round: true, capB: 'point', seed: 41 });
    const r = beam(...p(56, YB), ...p(24, YT - 9), 10, { mat: 'grey', round: true, capB: 'point', seed: 42 });
    const bar = beam(...p(9, YB - 21), ...p(51, YB - 21), 8, { mat: 'pine', capA: 'ring', capB: 'ring', seed: 43 });
    band(l, l.len * 0.68, 'rope', 7); band(bar, 7, 'iron', 3); band(bar, bar.len - 7, 'iron', 3);
    nail(...p(29, YB - 23));
  }
  function letterM(p) {
    const s1 = beam(...p(7, YB), ...p(7, YT - 10), 11, { mat: 'oak', round: true, capB: 'point', seed: 51 });
    const s2 = beam(...p(61, YB), ...p(61, YT - 10), 11, { mat: 'oak', round: true, capB: 'point', seed: 52 });
    beam(...p(9, YT + 3), ...p(35, YT + 40), 9, { mat: 'pine', seed: 53 });
    beam(...p(59, YT + 3), ...p(33, YT + 40), 9, { mat: 'grey', seed: 54 });
    band(s1, 8, 'iron', 4); band(s2, 8, 'iron', 4); band(s1, s1.len - 22, 'rope', 6); band(s2, s2.len - 22, 'rope', 6);
    stud(...p(7, YT + 26)); stud(...p(61, YT + 26)); nail(...p(33, YT + 37));
  }
  function letterP(p) {
    // the stem is a spear: ash shaft, leather binding and a leaf-shaped steel head as the spike
    beam(...p(9, YB + 2), ...p(9, YT + 1), 7, { shade: shaft, seed: 61 });
    beam(...p(9, YT + 2), ...p(9, YT - 16), 9, { capB: 'point', pointLen: 11, capA: 'point', shade: spearhead, seed: 62 });
    beam(...p(9, YT + 7), ...p(9, YT - 1), 5, { shade: leather, seed: 63, depth: [1, 1] });
    const top = beam(...p(5, YT + 6), ...p(37, YT + 8), 9, { mat: 'pine', seed: 64 });
    beam(...p(39, YT + 5), ...p(40, YT + 36), 9, { mat: 'oak', round: true, seed: 65 });
    const bot = beam(...p(41, YT + 35), ...p(5, YT + 37), 9, { mat: 'grey', capB: 'ring', seed: 66 });
    band(bot, bot.len - 6, 'rope', 6); band(top, 5, 'rope', 6);
    nail(...p(36, YT + 7)); nail(...p(37, YT + 35));
  }

  // word layout: [builder | 'emblem', width, tilt (rad), dy]
  const WORD = [[letterW, 72, -0.03, 0], ['emblem', 66, 0, 0], [letterR, 50, 0.025, -1], [letterC, 52, -0.02, 1], [letterA, 60, 0.02, 0], [letterM, 68, -0.025, -1], [letterP, 48, 0.03, 1]];
  const GAP = 6;

  function build() {
    const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const g = cv.getContext('2d');
    const im = g.createImageData(CW, CH); buf = im.data; A = new Uint8Array(CW * CH);
    const total = WORD.reduce((s, l) => s + l[1], 0) + GAP * (WORD.length - 1);
    let x = Math.round((CW - total) / 2);
    for (const [fn, w, tilt, dy] of WORD) {
      if (fn === 'emblem') slotA = { x: x + w / 2, y: MIDY + 1, size: w };
      else {
        const cx = x + w / 2, cs = Math.cos(tilt), sn = Math.sin(tilt);
        const p = (lx, ly) => { const X = x + lx - cx, Y = ly - MIDY; return [cx + X * cs - Y * sn, MIDY + dy + X * sn + Y * cs]; };
        fn(p);
      }
      x += w + GAP;
    }
    // outline: 1 px dark border around every letter pixel
    const out = new Uint8ClampedArray(buf), M = new Uint8Array(A);
    const at = (a, b) => a >= 0 && b >= 0 && a < CW && b < CH && A[b * CW + a];
    for (let y = 0; y < CH; y++) for (let x2 = 0; x2 < CW; x2++) {
      if (A[y * CW + x2]) continue;
      if (at(x2 - 1, y) || at(x2 + 1, y) || at(x2, y - 1) || at(x2, y + 1)) { const i = (y * CW + x2) * 4; out[i] = OUT[0]; out[i + 1] = OUT[1]; out[i + 2] = OUT[2]; out[i + 3] = 255; M[y * CW + x2] = 2; }
    }
    // drop shadow: the silhouette pushed down-right, under everything
    const final = new Uint8ClampedArray(CW * CH * 4);
    for (let y = 0; y < CH; y++) for (let x2 = 0; x2 < CW; x2++) {
      const i = (y * CW + x2) * 4;
      if (M[y * CW + x2]) { final[i] = out[i]; final[i + 1] = out[i + 1]; final[i + 2] = out[i + 2]; final[i + 3] = 255; continue; }
      const sx = x2 - 3, sy = y - 4;
      if (sx >= 0 && sy >= 0 && M[sy * CW + sx]) { final[i] = 8; final[i + 1] = 4; final[i + 2] = 10; final[i + 3] = 150; }
    }
    im.data.set(final); g.putImageData(im, 0, 0);
    // firelight: letter pixels tinted orange, fading with distance from the emblem (blitted each frame with a flicker)
    const gv = document.createElement('canvas'); gv.width = CW; gv.height = CH; const gg = gv.getContext('2d'), gi = gg.createImageData(CW, CH);
    for (let y = 0; y < CH; y++) for (let x2 = 0; x2 < CW; x2++) {
      if (M[y * CW + x2] !== 1) continue;
      const d = Math.hypot(x2 - slotA.x, (y - slotA.y) * 1.3), k = Math.max(0, 1 - d / 120);
      if (k <= 0) continue;
      // edges facing the fire catch more light
      const toward = (x2 < slotA.x ? !A[y * CW + x2 + 1] : !A[y * CW + x2 - 1]) ? 1 : 0.45;
      const i = (y * CW + x2) * 4; gi.data[i] = 255; gi.data[i + 1] = 140; gi.data[i + 2] = 40; gi.data[i + 3] = Math.round(255 * k * k * toward);
    }
    gg.putImageData(gi, 0, 0);
    cache = cv; glow = gv; buf = null; A = null;
  }

  function placeholder(c, x, y, s) { c.fillStyle = '#ff8a2a'; c.beginPath(); c.moveTo(x, y - s / 2); c.lineTo(x + s / 2.4, y + s / 2.4); c.lineTo(x - s / 2.4, y + s / 2.4); c.closePath(); c.fill(); }

  G.TitleLogo = {
    W: CW, H: LH,
    draw(c, cx, cy, t = 0) {
      if (!cache) build();
      const x0 = Math.round(cx - CW / 2), y0 = Math.round(cy - MIDY);
      c.save(); c.imageSmoothingEnabled = false;
      c.drawImage(cache, x0, y0);
      const fl = 0.5 + 0.18 * Math.sin(t * 9.1) + 0.12 * Math.sin(t * 23.7 + 1.3) + 0.08 * Math.sin(t * 3.3);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.max(0, Math.min(1, fl * 0.55)); c.drawImage(glow, x0, y0);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      const s = slotA.size + 14, ax = x0 + slotA.x, ay = y0 + YB + 3 - s / 2; // bigger, logs resting on the baseline
      // warm halo behind the emblem
      const hg = c.createRadialGradient(ax, ay, 2, ax, ay, s * 0.9); hg.addColorStop(0, `rgba(255,150,60,${0.28 * fl})`); hg.addColorStop(1, 'rgba(255,120,40,0)');
      c.fillStyle = hg; c.fillRect(ax - s, ay - s, s * 2, s * 2);
      if (G.Emblem && G.Emblem.draw) G.Emblem.draw(c, ax, ay, s, t); else placeholder(c, ax, ay, s * 0.8);
      c.restore();
    },
    rebuild() { cache = null; },
  };
})();
