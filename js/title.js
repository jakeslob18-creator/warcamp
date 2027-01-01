// ===== ROGUEWAR — the name of the game: ROGUEWAR, the A of WAR its campfire =====
//   G.drawLogo(c, x, y, { w, h, t, cols })   the name centred on (x, y), as large as fits into w by h (the caller's units), always in whole
//                                             screen pixels, on every screen; the fire flickers with t. -> { w, h } as drawn
//     Large (the title) it is lettering built of things: ROGUE forged from daggers, a buckler, a sickle, a horseshoe and throwing knives, WAR of
//     stakes and a sword, and its A is the campfire emblem (js/emblem.js) built of the same wood and steel on the same pixels, its fire alive. All is painted once for its size, and kept.
//     Small (booster packs, card backs) it is set in letters drawn for each step of size (STEPS), its A the same emblem brought down to that size;
//     cols: [the colour of ROGUE, the colour of WAR]
//   G.logoFit(c, w, h)                        the size the small one takes in that room, without drawing it: { w, h, px, step }
(() => {
  const YT = 34, YB = 96, LH = YB - YT;  // cap top / baseline: letters are 62 units tall
  const UW = 500, UH = 124;               // the whole drawing, in units
  const MIDY = (YT + YB) / 2;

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
    forged: ramp('#1b1a2a', '#312f48', '#4f5270', '#7a82a2', '#a9b4d0', '#d6dff0', '#f8fbff'), // (the first half's steel, a breath of violet in it)
    iron: ramp('#18181e', '#2a2a32', '#3e3e48', '#585864', '#7c7c8a'),
    gold: ramp('#5a3c0c', '#8c6216', '#bf8c26', '#e2b450', '#ffe08a'),
    leather: ramp('#2a160c', '#432414', '#5e361e', '#7a4a2a'),
    rope: ramp('#4a3820', '#715a34', '#9a7e4c', '#c2a46a'),
  };
  const OUT = hx('#140c10');
  const L = (() => { const x = -0.55, y = -0.83, m = Math.hypot(x, y); return [x / m, y / m]; })(); // light from top-left

  // ---------- tiny raster engine over an RGBA buffer ----------
  let buf, A, CW, CH, K = 1; // A = opaque mask (1 = letter pixel); K: pixels to a unit of the drawing (letters: LH units tall)
  const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const put = (x, y, col) => { if (x < 0 || y < 0 || x >= CW || y >= CH) return; const i = (y * CW + x) * 4; buf[i] = col[0]; buf[i + 1] = col[1]; buf[i + 2] = col[2]; buf[i + 3] = 255; A[y * CW + x] = 1; };
  const pick = (rp, b) => rp[Math.max(0, Math.min(rp.length - 1, Math.floor(b * rp.length)))];

  // A beam from (x1,y1) to (x2,y2), thickness w. o: { mat:'oak'|'pine'|'grey', round:log?, capA/capB:'flat'|'point'|'ring',
  // seed, knots, uFrom, uTo (paint only a sub-range), shade(u,v,t,len,side) -> rgb (custom material), depth }
  function beam(x1, y1, x2, y2, w, o = {}) {
    w *= K; // (the ends come in pixels already: p() below)
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
    const hw = w / 2, seed = o.seed || 1, pl = o.pointLen ? o.pointLen * K : w * 1.35;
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
    return { x1, y1, x2, y2, w, ux, uy, nx, ny, len: len / K }; // (len: in units)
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
  // a band wrapped round one beam: rope or an iron strap with rivets (rope that ties two pieces: cord, lash)
  function band(bm, u0, kind, wid) {
    const n = kind === 'rope' ? 6 : 4, hw = bm.w / 2 + 1, half = (wid || n) * K / 2; u0 *= K;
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
  // a turn of rope laid from (x1, y1) to (x2, y2) over what is painted there: w thick, its strands twisted, darker where it goes round the edge, a dark line along both sides that lifts it off the wood
  function cord(x1, y1, x2, y2, w) {
    const hw = Math.max(1.05, w * K / 2), e = hw + Math.max(1, K * 0.8), tw = Math.max(2.4, 2.9 * K), len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len, nl = ux * L[1] - uy * L[0];
    for (let pass = 0; pass < 2; pass++) for (let py = Math.floor(Math.min(y1, y2) - e); py <= Math.max(y1, y2) + e; py++) for (let px = Math.floor(Math.min(x1, x2) - e); px <= Math.max(x1, x2) + e; px++) {
      const rx = px + 0.5 - x1, ry = py + 0.5 - y1, u = rx * ux + ry * uy, v = ry * ux - rx * uy; if (u < 0 || u > len || Math.abs(v) > (pass ? hw : e)) continue;
      if (!pass) { if (px >= 0 && py >= 0 && px < CW && py < CH && A[py * CW + px]) put(px, py, R.bark[0]); continue; } // (beside the wood the letter's own dark line runs)
      const s = ((u + v * 0.8) % tw + tw) % tw; put(px, py, pick(R.rope, (s < tw * 0.7 ? 0.85 : 0.4) + v / hw * nl * 0.2 - (Math.min(u, len - u) < K * 1.1 ? 0.3 : 0)));
    }
  }
  // two pieces tied where they cross, at (x, y): an X of rope, each turn from corner to corner over the one in front and on round behind the other (a, b: its reach to the sides, up and down)
  const lash = (p, x, y, a, b) => { cord(...p(x - a, y + b), ...p(x + a, y - b), 3.1); cord(...p(x - a, y - b), ...p(x + a, y + b), 3.1); };
  const nail = (x, y) => { x = Math.round(x); y = Math.round(y); put(x, y, R.steel[5]); put(x + 1, y, R.iron[2]); put(x, y + 1, R.iron[2]); put(x + 1, y + 1, R.iron[1]); };
  const stud = (x, y) => { x = Math.round(x); y = Math.round(y); put(x, y - 2, R.steel[4]); put(x, y - 1, R.steel[5]); put(x - 1, y, R.iron[3]); put(x, y, R.steel[3]); put(x + 1, y, R.iron[1]); };

  // ---------- steel materials ----------
  const blade = (u, v, t, len, side) => { // sword blade: bevelled edges, a dark fuller down the middle
    if (Math.abs(t) < 0.18 && u < len - 9 * K) return R.steel[2];
    if (Math.abs(t) > 0.72) return side > 0 ? R.steel[6] : R.steel[3];
    return side > 0 ? R.steel[5] : R.steel[3];
  };
  const spearhead = (u, v, t, len, side) => (Math.abs(t) < 0.16 ? R.steel[2] : side > 0 ? (Math.abs(t) > 0.7 ? R.steel[6] : R.steel[5]) : R.steel[3]);
  const leather = (u, v, t, len, side) => pick(R.leather, 0.5 + side * 0.4 + ((Math.floor(u) % 3) === 0 ? -0.3 : 0));
  const gold = (u, v, t, len, side) => pick(R.gold, 0.55 + side * 0.45);
  const shaft = (u, v, t, len, side, px, py) => pick(R.pine, 0.55 + side * 0.32 - t * t * 0.2 + (Math.sin(v * 2 + u * 0.05) > 0.85 ? -0.15 : 0) + (hash(px, py, 9) - 0.5) * 0.08);

  // a bent bar: part of a rounded ring round (cx, cy), from angle a0 to a1 (0: right, growing clockwise), w thick
  function bow(cx, cy, rx, ry, a0, a1, w, o = {}) {
    w *= K; rx *= K; ry *= K; const hw = w / 2, n = o.n || 2.5, TAU = Math.PI * 2, depth = o.depth == null ? [1, 2] : o.depth, R0 = (rx + ry) / 2;
    for (let pass = depth ? 0 : 1; pass < 2; pass++) { const ox = pass ? 0 : depth[0], oy = pass ? 0 : depth[1];
      for (let py = Math.floor(cy - ry - w); py <= cy + ry + w + 2; py++) for (let px = Math.floor(cx - rx - w); px <= cx + rx + w + 2; px++) {
        const X = (px + 0.5 - ox - cx), Y = (py + 0.5 - oy - cy), a = Math.atan2(Y / ry, X / rx); let q = (a - a0) % TAU; if (q < 0) q += TAU; if (q > a1 - a0 + 1e-6) continue;
        const r = Math.pow(Math.pow(Math.abs(X / rx), n) + Math.pow(Math.abs(Y / ry), n), 1 / n), loc = Math.hypot(X, Y) / Math.max(0.01, r), v = (r - 1) * loc; let ha = hw;
        if (o.tip0 && q * R0 < o.tip0 * K) ha = hw * q * R0 / (o.tip0 * K); if (o.tip1 && (a1 - a0 - q) * R0 < o.tip1 * K) ha = hw * (a1 - a0 - q) * R0 / (o.tip1 * K); if (Math.abs(v) > ha) continue;
        if (!pass) { put(px, py, o.dark || R.forged[0]); continue; }
        const nl = (X * L[0] + Y * L[1]) / Math.max(1, Math.hypot(X, Y)), t = v / hw; put(px, py, (o.shade || plate)(q * R0, v, t, (a1 - a0) * R0, t * nl, px, py)); } }
  }
  // forged iron: a flat face, lighter toward the top, its edges filed off
  const plate = (u, v, t, len, side, px, py) => { const F = R.forged; if (Math.abs(t) > 0.62) return side > 0.12 ? F[6] : side < -0.12 ? F[2] : F[4]; const h = 0.86 - 0.42 * (py - YT * K) / (LH * K) + (hash(px >> 1, py, 5) - 0.5) * 0.12 + (hash(px, py, 7) > 0.965 ? -0.25 : 0); return h > 0.72 ? F[5] : h > 0.52 ? F[4] : F[3]; };
  const knife = (u, v, t, len, side) => (Math.abs(t) < 0.14 && u < len - 8 * K ? R.forged[3] : side > 0 ? (Math.abs(t) > 0.66 ? R.forged[6] : R.forged[5]) : Math.abs(t) > 0.66 ? R.forged[2] : R.forged[4]);
  const FO = (o) => Object.assign({ shade: plate, dark: R.forged[0] }, o), dab = (x, y, w, h, col) => { x = Math.round(x); y = Math.round(y); for (let j = 0; j < Math.max(1, Math.round(h * K)); j++) for (let i = 0; i < Math.max(1, Math.round(w * K)); i++) put(x + i, y + j, col); };
  const rivet = (x, y) => { x = Math.round(x); y = Math.round(y); put(x - 1, y, R.forged[3]); put(x, y - 1, R.forged[3]); put(x, y, R.forged[6]); put(x + 1, y, R.forged[2]); put(x, y + 1, R.forged[2]); put(x + 1, y + 1, R.forged[1]); };
  const knob = (x, y, r) => { r *= K; for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) { const dx = i + 0.5 - x, dy = j + 0.5 - y; if (Math.hypot(dx, dy) <= r) put(i, j, pick(R.gold, 0.6 - (dx + dy * 1.3) / r * 0.32)); } };

  // ---------- letters (units from the letter's left edge; p(x, y) -> pixels, with the letter's place and its slight tilt) ----------
  function rogueR(p) { // its stem a dagger, point down
    beam(...p(10, YT + 1), ...p(10, YB + 3), 11, { capB: 'point', pointLen: 10, shade: blade, seed: 21 });
    beam(...p(20, YT + 34), ...p(42, YB), 11, FO({ seed: 28 }));
    beam(...p(13, YT + 6), ...p(27, YT + 6), 10, FO()); beam(...p(13, YT + 33), ...p(27, YT + 33), 9, FO());
    bow(...p(26, YT + 19.5), 15, 13.5, -Math.PI / 2 - 0.05, Math.PI / 2 + 0.05, 10, { n: 2.3 });
    beam(...p(10, YT - 13), ...p(10, YT), 6, { shade: leather, seed: 22 }); knob(...p(10, YT - 14), 3.4);
    beam(...p(-1, YT + 1), ...p(21, YT + 1), 5, { shade: gold, seed: 23, depth: [1, 1] }); rivet(...p(37, YB - 6)); rivet(...p(36, YT + 18));
  }
  function rogueO(p) { // a buckler's iron rim
    bow(...p(27, MIDY), 21, 25.5, -Math.PI, Math.PI, 11.5, { n: 2.4 });
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; rivet(...p(27 + Math.cos(a) * 21.6, MIDY + Math.sin(a) * 26)); }
  }
  function rogueG(p) { // a sickle: the blade comes round from its point, the hand holds the bar
    bow(...p(27, MIDY), 21, 25.5, 0.17, Math.PI * 2 - 0.5, 11.5, { n: 2.4, tip1: 13 }); // (one curve from the point right round and up into the handle: no upright block under it. User, 25 Dec)
    const g = beam(...p(26, MIDY + 5), ...p(54.4, MIDY + 5), 8, { shade: leather, seed: 32 }); band(g, 3, 'iron', 4); band(g, g.len - 3, 'iron', 4);
  }
  function rogueU(p) { // a horseshoe
    beam(...p(9, YT), ...p(9, YB - 24), 11.5, FO()); beam(...p(43, YT), ...p(43, YB - 24), 11.5, FO());
    bow(...p(26, YB - 25), 17, 19.5, -0.04, Math.PI + 0.04, 11.5, { n: 2.2 });
    for (const x of [9, 43]) { dab(...p(x - 6.5, YT - 1), 13, 5, R.forged[3]); dab(...p(x - 6.5, YT - 1), 13, 1.4, R.forged[6]); for (const y of [12, 23, 34]) dab(...p(x - 1, YT + y), 2.2, 3.2, R.forged[1]); }
    for (const a of [0.95, Math.PI - 0.95]) dab(...p(25 + Math.cos(a) * 17, YB - 26.5 + Math.sin(a) * 19.5), 2.4, 2.4, R.forged[1]);
  }
  function rogueE(p) { // three throwing knives in one hand
    const kn = (y, x1, s) => { beam(...p(12, y), ...p(x1, y), 11.5, { capB: 'point', pointLen: 9, shade: knife, dark: R.forged[0], seed: s }); };
    kn(YT + 5.5, 45, 41); kn(MIDY, 40, 42); kn(YB - 5.5, 46, 43);
    const st = beam(...p(8, YT), ...p(8, YB), 11.5, FO({ seed: 44 })); band(st, 17.5, 'rope', 6); band(st, LH - 17.5, 'rope', 6);
    for (const y of [YT + 5.5, MIDY, YB - 5.5]) { rivet(...p(7, y - 1)); }
  }
  function warW(p) { // four sharpened stakes; at both feet the outer one stands before the inner one, its iron band in front (user, 31 Dec: "the outside post being in front of the center posts")
    beam(...p(36, YT + 11), ...p(20, YB), 9, { mat: 'pine', capA: 'point', seed: 12 });
    beam(...p(35, YT + 11), ...p(51, YB), 9, { mat: 'pine', capA: 'point', seed: 13 });
    const a = beam(...p(5, YT - 9), ...p(19, YB), 11, { mat: 'oak', capA: 'point', round: true, seed: 11 });
    const d = beam(...p(66, YT - 9), ...p(52, YB), 11, { mat: 'oak', capA: 'point', round: true, seed: 14 });
    band(a, a.len - 8, 'iron', 5); band(d, d.len - 8, 'iron', 5);
    // the two inner ones tied at their heads: three turns round both, from the left one's outer edge to the right one's, and one drawn across them (user: "Rope in the center of the 'w' should also be holding that w together")
    const edge = (y, s) => p(35.6 + s * ((y - 11) * 16 / 51 + 5.3) + (s > 0 ? 0.6 : 0), YT + y); for (const [l, r] of [[21, 22.5], [25, 26.5], [29, 30.5], [31, 20.5]]) cord(...edge(l, -1), ...edge(r, 1), 2.8);
    stud(...p(10, YT + 14)); stud(...p(61, YT + 14));
  }
  function warR(p) { // its stem a sword, point up, the two rails tied across it (user, 31 Dec: "'x' like rope ties connecting the wooden portion to the sword behind it")
    beam(...p(9, YB - 15), ...p(9, YT - 16), 9.5, { capB: 'point', pointLen: 10, shade: blade, seed: 21 });
    beam(...p(9, YB + 3), ...p(9, YB - 13), 6, { shade: leather, seed: 22 });
    beam(...p(3, YT + 5), ...p(38, YT + 5), 10, { mat: 'pine', capA: 'ring', seed: 25 });
    beam(...p(41, YT), ...p(42, YT + 34), 10, { mat: 'oak', seed: 26 });
    beam(...p(43, YT + 32), ...p(3.8, YT + 34), 9, { mat: 'pine', capB: 'ring', seed: 27 });
    beam(...p(23, YT + 35), ...p(45, YB), 10, { mat: 'oak', round: true, capB: 'ring', seed: 28 });
    beam(...p(-1, YB - 13), ...p(19, YB - 13), 5, { shade: gold, seed: 23, depth: [1, 1] }); knob(...p(9, YB + 4), 3);
    lash(p, 9, YT + 5.5, 5.4, 7.4); lash(p, 9, YT + 34, 5.4, 7); nail(...p(38, YT + 4)); nail(...p(39, YT + 32)); nail(...p(27, YT + 36));
  }

  // ---------- the A of WAR: the campfire emblem (js/emblem.js), built of the same wood, steel and gold as the letters beside it ----------
  // p(x, y) takes places on the emblem's own grid (84 by 84), so every piece lies where it lies there. What stands behind the fire (axe, sword) is painted with
  // the letters, what lies before it (bed, stones, logs) by itself; the fire between them is the emblem's, asked dot for dot on the letters' own pixels (js/emblem.js heat)
  const COAL = ramp('#120b0c', '#1e1414', '#2e201d', '#453029', '#6a4632'), STONE = ramp('#2b272d', '#454048', '#645e68', '#87808b', '#aaa3ad', '#cdc7ce'), EMBER = hx('#e0601c'), RUBY = [hx('#8a1424'), hx('#d8283a'), hx('#ff9aa0')];
  // a piece of any form along the line from (x1, y1) to (x2, y2): fn(s, d) in units (s: along it, d: across, + to the right of the way) -> its colour or null; with the dark side that gives it thickness
  function solid(x1, y1, x2, y2, r, fn, dark, depth = [1, 2]) { const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len, R1 = r * K;
    for (let pass = 0; pass < 2; pass++) { const ox = pass ? 0 : depth[0], oy = pass ? 0 : depth[1]; for (let py = Math.floor(Math.min(y1, y2) - R1); py <= Math.max(y1, y2) + R1 + 2; py++) for (let px = Math.floor(Math.min(x1, x2) - R1); px <= Math.max(x1, x2) + R1 + 2; px++) { const rx = px + 0.5 - ox - x1, ry = py + 0.5 - oy - y1, c = fn((rx * ux + ry * uy) / K, (ry * ux - rx * uy) / K, px, py); if (c) put(px, py, pass ? c : dark); } } }
  // paint over a beam that is there already: fn(u, v, side, px, py) -> a colour, or null (as it was)
  function over(bm, fn) { const hw = bm.w / 2, L2 = bm.len * K; for (let py = Math.floor(Math.min(bm.y1, bm.y2) - hw); py <= Math.max(bm.y1, bm.y2) + hw; py++) for (let px = Math.floor(Math.min(bm.x1, bm.x2) - hw); px <= Math.max(bm.x1, bm.x2) + hw; px++) { const rx = px + 0.5 - bm.x1, ry = py + 0.5 - bm.y1, u = rx * bm.ux + ry * bm.uy, v = rx * bm.nx + ry * bm.ny; if (u < 0 || u > L2 || Math.abs(v) > hw) continue; const t = v / hw, c = fn(u / L2, t, t * (bm.nx * L[0] + bm.ny * L[1]), px, py); if (c) put(px, py, c); } }
  function campBack(p) {
    // the axe: its haft from the right foot to the top left, its blade turned outward
    const a = beam(...p(74, 71), ...p(31.4, 2), 6.4, { shade: shaft, dark: R.bark[0], seed: 51 }); void a;
    solid(...p(74, 71), ...p(31.4, 2), 19, (s, d) => { const q = s - 66, S = R.steel, o = -d; // (o: outward from the haft)
      if (o > 2.6) { const t = (o - 2.6) / 13, span = 3.6 + 7.4 * Math.pow(Math.max(0, t), 1.5), edge = 2.6 + 13 * (1 - 0.2 * (q / 11) ** 2); if (o > edge || Math.abs(q) > span) return null; const e = edge - o; return e < 1.5 ? S[6] : q > span - 1.6 ? S[6] : q < -span + 1.8 ? S[2] : e < 3.6 ? S[5] : q > 2.2 ? S[4] : q < -2.4 ? S[2] : S[3]; }
      if (o < -2.6) { const t = (-o - 2.6) / 6.5, h = 3.4 * (1 - t); return t > 1 || Math.abs(q) > h ? null : q > 0.2 ? S[5] : S[3]; }
      return Math.abs(q) < 4.6 ? (Math.abs(q) > 3.3 ? S[q > 0 ? 5 : 1] : o > 0.8 ? S[4] : o < -1.2 ? S[2] : S[3]) : null; }, R.steel[0]);
    // the sword: its point top right, in front of the axe
    const at = (s) => { const k = s / 85.6; return p(10 + 42 * k, 71 - 68 * k); };
    beam(...at(25), ...at(87), 8, { capB: 'point', pointLen: 11, shade: blade, seed: 53 }); beam(...at(5), ...at(24), 5.4, { shade: leather, seed: 54 }); knob(...at(2), 3.2);
    const g = at(24.5), [ex, ey] = p(43, 42), [e0, e1] = p(42, 42), k = (ex - e0) / 1, nx = 0.851 * k, ny = 0.525 * k; void ey; void e1;
    beam(g[0] - nx * 8.6, g[1] - ny * 8.6, g[0] + nx * 8.6, g[1] + ny * 8.6, 4.8, { shade: gold, seed: 55, depth: [1, 1] });
    dab(g[0] - 1.3 * K, g[1] - 1.3 * K, 2.8, 2.8, RUBY[1]); dab(g[0] - 1.3 * K, g[1] - 1.3 * K, 1.2, 1.2, RUBY[2]);
  }
  // the bed of coals: rx by ry (units) round (42, 70) of the emblem's grid, looked for from (x0, y0) to (x1, y1)
  function coals(x0, y0, x1, y1, rx, ry, back, glow) { const noise = G.Emblem.noise; for (let py = Math.floor(y0); py < y1; py++) for (let px = Math.floor(x0); px < x1; px++) { const [x, y] = back(px, py), ex = (x - 42) / rx, ey = (y - 70) / ry, e = ex * ex + ey * ey + (noise(x * 0.5, y * 0.5, 1e9, 61) - 0.5) * 0.18; if (e > 1) continue; const n = noise(x * 0.24, y * 0.4, 1e9, 62), up = noise(x * 0.24, (y - 1.2) * 0.4, 1e9, 62), hot = 1 - Math.hypot(ex * 1.3, (y - 64) / 15);
    put(px, py, hot > 0.12 && ((Math.abs(n - 0.5) < 0.05 && noise(x * 0.4, y * 0.6, 1e9, 63) > 0.42) || hash(px, py, 64) > 0.965) ? glow(px, py, hash(px, py, 66)) : pick(COAL, (n > 0.62 ? 0.55 : n > 0.4 ? 0.32 : 0.12) + ((n - 0.5) * (up - 0.5) < 0 ? 0.25 : 0) + Math.max(0, hot) * 0.12)); } }
  // one stone of the ring: a lump rx by ry, lit from above left like everything else here, a dark line round it; fire: [x, y] of a fire that warms the side turned to it
  function stone(cx, cy, rx, ry, i, fire) { const fd = fire ? Math.hypot(fire[0] - cx, fire[1] - cy) : 1; for (let py = Math.floor(cy - ry - 2); py <= cy + ry + 2; py++) for (let px = Math.floor(cx - rx - 2); px <= cx + rx + 2; px++) { const dx = (px + 0.5 - cx) / rx, dy = (py + 0.5 - cy) / ry, w = (hash(px >> 1, py >> 1, 70 + i) - 0.5) * 0.12, e = Math.pow(Math.abs(dx), 2.4) + Math.pow(Math.abs(dy), 2.4) + w; if (e > 1) { if (Math.hypot(dx * rx, dy * ry) < Math.max(rx, ry) + 0.9 && Math.pow(Math.abs(dx) * rx / (rx + 1), 2.4) + Math.pow(Math.abs(dy) * ry / (ry + 1), 2.4) < 1) put(px, py, OUT); continue; }
      const l = dx * L[0] + dy * L[1], q = pick(STONE, 0.5 + l * 0.42 + (hash(px, py, 71) > 0.93 ? -0.2 : 0) + (dy < -0.5 && l > 0 ? 0.08 : 0)), w2 = fire ? (dx * (fire[0] - cx) + dy * (fire[1] - cy)) / fd : 0; put(px, py, w2 > 0.35 ? mix2(q, [255, 140, 60], w2 > 0.7 ? 0.5 : 0.25) : q); } }
  // a round log from its cut foot A0 up to B0 in the fire (w thick), charred and cracked up there; back(px, py) -> [x, y] on the emblem's grid, where the fire's heart is at (42, 60); edge: a dark line round it, over the one below
  function log(A0, B0, w, seed, back, glow, edge) { const noise = G.Emblem.noise; if (edge) beam(...A0, ...B0, w + 2.8, { shade: () => OUT, dark: OUT, depth: null });
    const bm = beam(...A0, ...B0, w, { mat: 'oak', round: true, seed, knots: 1 });
    over(bm, (s, t, side, px, py) => { const [x, y] = back(px, py), up = -t * Math.sign(bm.ny || 1), ch = (s - 0.42) / 0.2 + up * 0.2 + 0.5 + (noise(x * 0.34, y * 0.34, 1e9, seed + 40) - 0.5) * 1.0; if (ch < 0.35) { const w = Math.max(0, 1 - Math.hypot(x - 42, (y - 60) * 1.4) / 32) * Math.max(0, up + 0.35) * 0.5; if (w < 0.06) return null; const j = (py * CW + px) * 4; return mix2([buf[j], buf[j + 1], buf[j + 2]], [255, 150, 70], w); } if (ch < 0.62) return pick(R.bark, 0.42 + side * 0.4 + (hash(px, py, seed) - 0.5) * 0.2);
      const vv = t * 5; if (Math.abs(t) < 0.84 && ch > 0.75 && ((Math.abs(noise(s * 9, vv * 0.8, 1e9, seed + 50) - 0.5) < 0.07 && noise(s * 13, vv * 0.5, 1e9, seed + 51) > 0.5) || hash(px, py, seed + 52) > 0.955)) return glow(px, py, s * 3 + hash(px, py, 53) * 0.3); // (short cracks along the grain, sparks between)
      return up > 0.72 ? mix2(COAL[4], EMBER, 0.35) : pick(COAL, 0.4 + side * 0.42 + (hash(px, py, seed) - 0.5) * 0.18); });
    ringEnd(...A0, w / 2 * K + 0.6, seed); }
  function campFront(p, emb) { // emb: the glowing cracks [x, y, seed], in pixels
    const q = FIRE_S / 84, back = (px, py) => { const [x0, y0] = p(0, 0); return [(px + 0.5 - x0) / (q * K), (py + 0.5 - y0) / (q * K)]; }, glow = (px, py, sd) => { emb.push([px, py, sd]); return EMBER; };
    // the bed of coals between the logs and the stones
    coals(...p(13, 57), ...p(71, 82), 25, 9.4, back, glow);
    // the ring of stones before it
    [[18.6, 77, 4], [65.4, 77, 4], [26, 78.8, 4.4], [58, 78.8, 4.4], [34, 79.8, 4.5], [50, 79.8, 4.5], [42, 80.2, 4.6]].forEach(([x, y, r], i) => stone(...p(x, y), r * 1.1 * q * K, r * 0.92 * q * K, i));
    // the two logs, the left one over the right one; charred where they meet in the fire, glowing in the cracks
    log(p(71.6, 69.4), p(28, 54.6), 10, 5, back, glow); log(p(12.4, 69.4), p(56, 54.6), 10, 3, back, glow, true);
    // (a crack that something was painted over later glows no more)
    for (let i = emb.length - 1; i >= 0; i--) { const j = (emb[i][1] * CW + emb[i][0]) * 4; if (buf[j] !== EMBER[0] || buf[j + 1] !== EMBER[1]) emb.splice(i, 1); }
  }
  // the emblem by itself (js/emblem.js): the whole campfire on a square of its own, one pixel to a unit of its grid
  let MARK = null;
  G.Mem.addGone(() => { MARK = null; });
  G.Emblem.paint = (i) => { const N = G.Emblem.N, q = FIRE_S / 84; if (!MARK) { const was = [K, CW, CH], ox = N / 2 - 42, oy = 4.5, p = (ex, ey) => [ex + ox, ey + oy], emb = []; K = 1 / q; CW = CH = N; const [D, M] = raster(() => campBack(p), 2), [D2, M2] = raster(() => campFront(p, emb), 2), [cv, g] = blank(N, N), im = g.createImageData(N, N), B = new Uint32Array(im.data.buffer), S = new Uint32Array(D.buffer), S2 = new Uint32Array(D2.buffer), top = new Uint32Array(N * N); [K, CW, CH] = was;
      for (let j = 0; j < N * N; j++) { if (M[j]) B[j] = S[j]; if (M2[j]) top[j] = S2[j]; } g.putImageData(im, 0, 0); MARK = { cv, o: { x0: 0, y0: 0, w: N, h: N, top, F: [], emb, gx: ox, gy: oy, z: 1 } }; }
    const [c, g] = blank(N, N, true); g.drawImage(MARK.cv, 0, 0); g.drawImage(flame(MARK.o, i), 0, 0); return c; };
  // the same campfire grown to a bonfire (the title's picture, js/titleart.js): lower and broader, seen a little from above, in a full ring of stones, on the scene's own pixels
  // -> { ax, ay: the middle of its ring in the picture, pic(i): step i of its loop, painted once and kept }
  G.Emblem.bonfire = () => { const was = [K, CW, CH], W = 104, H = 92, X = 52, Y = 74, RX = 43, RY = 10.5, emb = [], back = (px, py) => [px + 0.5 - X + 42, py + 0.5 - Y + 70], glow = (px, py, sd) => { emb.push([px, py, sd]); return EMBER; }; K = 1; CW = W; CH = H;
    const ring = Array.from({ length: 17 }, (_, k) => { const a = (k + 0.5) / 17 * Math.PI * 2 + Math.PI / 2, r = (4.1 + hash(k, 3, 90) * 0.8) * (1 + 0.1 * Math.sin(a)); return [X + Math.cos(a) * RX, Y + Math.sin(a) * RY, r, k]; }).sort((a, b) => a[1] - b[1]), stones = (front) => { for (const [x, y, r, k] of ring) if (y > Y - 1 === front) stone(x, y, r * 1.12, r * 0.92, k, [X, Y - 10]); };
    // behind the flames: the far stones, the bed of coals, two logs leaning in from behind
    const [D, M] = raster(() => { stones(false); coals(X - 42, Y - 12, X + 42, Y + 13, 38, 9.4, back, glow); log([X - 25, Y - 7], [X + 4, Y - 32], 7, 7, back, glow); log([X + 26, Y - 7], [X - 5, Y - 30], 7, 9, back, glow, true); });
    // before them: the two great logs crossed as on the emblem, their feet between the near stones
    const [D2, M2] = raster(() => { log([X + 32, Y - 1.5], [X - 15, Y - 13], 11, 5, back, glow); log([X - 32.5, Y - 1.5], [X + 15, Y - 13], 11, 3, back, glow, true); stones(true); });
    [K, CW, CH] = was; const S = new Uint32Array(D.buffer), S2 = new Uint32Array(D2.buffer), under = new Uint32Array(W * H), top = new Uint32Array(W * H); for (let j = 0; j < W * H; j++) { if (M[j]) under[j] = S[j]; if (M2[j]) top[j] = S2[j]; }
    // the emblem's flames: a broad one in the middle and a smaller one at each side, each at its own moment
    const FL = [[0, 1.5, 1.02, 0], [-15, 0.9, 0.7, 0.37], [16, 0.86, 0.76, 0.71]], heat = (x, y, ph) => { let k = -1; for (const [dx, zx, zy, d] of FL) { const u = (x + 0.5 - X - dx) / zx; if (Math.abs(u) < 27) k = Math.max(k, G.Emblem.heat(42 + u - 0.5, 63 + (y + 0.5 - Y + 5) / zy - 0.5, ph + d)); } return k; };
    const o = { x0: 0, y0: 0, w: W, h: H, top, under, heat, F: [], emb: emb.filter(([x, y]) => (top[y * W + x] || under[y * W + x]) === rgba(EMBER)), gx: X - 42 * 1.1, gy: Y - 63 * 1.1, z: 1.1 }; return { ax: X, ay: Y, n: G.Emblem.FRAMES, pic: (i) => flame(o, i) }; };
  const mix2 = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));

  // ---------- the word, large ----------
  // [painter (null: the campfire), width, tilt, a nudge down, the gap after it]
  const WORD = [[rogueR, 47, -0.02, 0, 5], [rogueO, 54, 0, 0, 5], [rogueG, 53, 0.012, 0, 6], [rogueU, 52, -0.015, 0, 6], [rogueE, 45, 0.015, 0, 11], [warW, 71, -0.02, 0, 6], [null, 66, 0, 0, 6], [warR, 48, 0.02, 0, 0]];
  const FIRE_S = 80, FIRE_Y = YB + 3 - FIRE_S / 2; // the emblem: how large, and its middle: a little larger than the letters, its stones on their baseline
  const blank = (w, h, read) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return [cv, cv.getContext('2d', read ? { willReadFrequently: true } : undefined)]; };
  // what fn paints, with a dark line round it: [pixels, mask (1 painted, 2 the line)]
  function raster(fn, line = 1) { buf = new Uint8ClampedArray(CW * CH * 4); A = new Uint8Array(CW * CH); fn(); const M = new Uint8Array(A), D = buf;
    for (let r = 0; r < line; r++) { const S = new Uint8Array(M), at = (a, b) => a >= 0 && b >= 0 && a < CW && b < CH && S[b * CW + a]; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { if (S[y * CW + x]) continue; if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) || (r === 0 && line > 1 && (at(x - 1, y - 1) || at(x + 1, y - 1) || at(x - 1, y + 1) || at(x + 1, y + 1)))) { const i = (y * CW + x) * 4; D[i] = OUT[0]; D[i + 1] = OUT[1]; D[i + 2] = OUT[2]; D[i + 3] = 255; M[y * CW + x] = 2; } } }
    buf = A = null; return [D, M]; }
  function build(k) { // k: pixels to a unit
    K = k; CW = Math.ceil(UW * K); CH = Math.ceil(UH * K); const total = WORD.reduce((s, l) => s + l[1] + l[4], 0); let x = (UW - total) / 2, ax = 0, camp = null; const P = [], emb = [];
    for (const [fn, w, tilt, dy, gap] of WORD) { const X0 = x, cx = x + w / 2, cs = Math.cos(tilt), sn = Math.sin(tilt); if (!fn) { ax = x + w / 2; const q = FIRE_S / 84, a0 = ax; P.push([campBack, camp = (ex, ey) => [(a0 + (ex - 42) * q) * K, (FIRE_Y + (ey - 42) * q) * K]]); } else P.push([fn, (lx, ly) => { const X = X0 + lx - cx, Y = ly - MIDY; return [(cx + X * cs - Y * sn) * K, (MIDY + dy + X * sn + Y * cs) * K]; }]); x += w + gap; }
    const line = K >= 0.7 ? 2 : 1, [D, M] = raster(() => { for (const [fn, p] of P) fn(p); }, line), [D2, M2] = raster(() => campFront(camp, emb), line), [cv, g] = blank(CW, CH), im = g.createImageData(CW, CH), F = im.data, sx = Math.max(1, Math.round(2 * K)), sy = Math.max(2, Math.round(4 * K));
    for (let y = 0; y < CH; y++) for (let x2 = 0; x2 < CW; x2++) { const i = (y * CW + x2) * 4; if (M[y * CW + x2]) { F[i] = D[i]; F[i + 1] = D[i + 1]; F[i + 2] = D[i + 2]; F[i + 3] = 255; } else if (x2 >= sx && y >= sy && (M[(y - sy) * CW + x2 - sx] || M2[(y - sy) * CW + x2 - sx])) { F[i] = 8; F[i + 1] = 4; F[i + 2] = 12; F[i + 3] = 165; } } // (its shadow, down and to the right)
    g.putImageData(im, 0, 0);
    // firelight on the letters beside it, brightest on the edges turned to the fire
    const fx = ax * K, fy = (YB - 30) * K, [gv, gg] = blank(CW, CH), gi = gg.createImageData(CW, CH), solid = (x2, y) => x2 >= 0 && x2 < CW && M[y * CW + x2] === 1;
    for (let y = 0; y < CH; y++) for (let x2 = 0; x2 < CW; x2++) { if (M[y * CW + x2] !== 1) continue; const d = Math.hypot(x2 - fx, (y - fy) * 1.15) / K, q = Math.max(0, 1 - d / 128); if (q <= 0) continue; const s = x2 < fx ? 1 : -1, edge = !solid(x2 + s, y) || !solid(x2 + 2 * s, y) ? 1 : 0.42, i = (y * CW + x2) * 4; gi.data[i] = 255; gi.data[i + 1] = 132; gi.data[i + 2] = 40; gi.data[i + 3] = Math.round(255 * Math.min(1, q * q * 1.25) * edge); }
    gg.putImageData(gi, 0, 0);
    // what lies before the fire, cut out: the room of the campfire, x0, y0 its left top
    const q = FIRE_S / 84, x0 = Math.floor((ax - 46 * q) * K), y0 = Math.max(0, Math.floor((FIRE_Y - 45 * q) * K)), w = Math.ceil(92 * q * K), h = Math.min(CH - y0, Math.ceil(91 * q * K)), top = new Uint32Array(w * h), src = new Uint32Array(D2.buffer);
    for (let y = 0; y < h; y++) for (let x2 = 0; x2 < w; x2++) if (M2[(y + y0) * CW + x2 + x0]) top[y * w + x2] = src[(y + y0) * CW + x2 + x0];
    return { k, cv, gv, ax: ax - UW / 2, total: total * k, fire: { x0, y0, w, h, top, F: [], emb: emb.map(([a, b, s2]) => [a - x0, b - y0, s2]), gx: (ax - 42 * q) * k, gy: (FIRE_Y - 42 * q) * k, z: q * k } }; }
  // the fire at step i of its loop with the logs and stones before it: painted once, kept
  const rgba = (c) => ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
  function flame(o, i) { if (o.F[i]) return o.F[i]; const E = G.Emblem, { x0, y0, w, h, top } = o, [cv, g] = blank(w, h), im = g.createImageData(w, h), B = new Uint32Array(im.data.buffer), ph = i / E.FRAMES, pal = E.FIRE.map(rgba);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = y * w + x; if (top[j]) { B[j] = top[j]; continue; } const k = o.heat ? o.heat(x, y, ph) : E.heat((x + x0 + 0.5 - o.gx) / o.z - 0.5, (y + y0 + 0.5 - o.gy) / o.z - 0.5, ph); if (k >= 0) B[j] = pal[k]; else if (o.under) B[j] = o.under[j]; }
    E.sparks(ph, (ex, ey, k, long) => { const x = Math.round((ex + 0.5) * o.z + o.gx - x0 - 0.5), y = Math.round((ey + 0.5) * o.z + o.gy - y0 - 0.5), at = (X, c) => { if (X >= 0 && X < w && y >= 0 && y < h && !B[y * w + X]) B[y * w + X] = c; }; at(x, pal[k]); if (long) at(x + 1, pal[4]); });
    const P2 = ['#e0601c', '#ff9a30', '#8a2410'].map((c) => rgba(hx(c))); for (const [x, y, sd] of o.emb) { if (o.under && !top[y * w + x] && B[y * w + x] !== o.under[y * w + x]) continue; const v = (Math.sin(ph * Math.PI * 4 + sd * 20) + 1) / 2; B[y * w + x] = v > 0.75 ? P2[1] : v > 0.3 ? P2[0] : P2[2]; }
    g.putImageData(im, 0, 0); return (o.F[i] = cv); }
  let big = null; // the large lettering for the size last asked for
  function drawBig(c, x, y, wide, t) { // wide: how broad the letters stand, in the caller's units
    const m = c.getTransform(), a = Math.hypot(m.a, m.b) || 1, total = WORD.reduce((s, l) => s + l[1] + l[4], 0), px = Math.max(1, Math.round(a)), k = Math.round(wide * a / px / total * 200) / 200; // (a letter pixel is as large as one of the picture behind it)
    if (!big || big.k !== k) big = build(k); const L = big, fl = 0.5 + 0.18 * Math.sin(t * 9.1) + 0.12 * Math.sin(t * 23.7 + 1.3) + 0.08 * Math.sin(t * 3.3);
    // every part of it stands on the same whole pixel (X, Y): the letters, the fire's light and the fire float as one
    const X = Math.round(m.a * x + m.e - UW * k * px / 2), Y = Math.round(m.d * y + m.f - MIDY * k * px), o = L.fire, E = G.Emblem, al = c.globalAlpha, at = (cv, dx = 0, dy = 0) => c.drawImage(cv, X + dx * px, Y + dy * px, cv.width * px, cv.height * px);
    const S = FIRE_S * k * px, fx = X + (UW / 2 + L.ax) * k * px, fy = Y + FIRE_Y * k * px, air = (cy, r0, r1, sz, ...st) => { const gr = c.createRadialGradient(fx, cy, r0, fx, cy, r1); st.forEach(([q, col]) => gr.addColorStop(q, col)); c.fillStyle = gr; c.fillRect(fx - sz, cy - sz, sz * 2, sz * 2); };
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false;
    { const f2 = 0.85 + Math.sin(t * 9.1) * 0.06 + Math.sin(t * 13.7) * 0.05; air(fy - S * 0.05, S * 0.04, S * 0.62, S * 0.7, [0, `rgba(255,150,60,${0.5 * f2})`], [0.5, `rgba(255,90,30,${0.18 * f2})`], [1, 'rgba(0,0,0,0)']); } // its warm light in the air
    at(L.cv); c.globalCompositeOperation = 'lighter'; c.globalAlpha = al * Math.max(0, Math.min(1, fl * 0.55)); at(L.gv); c.globalCompositeOperation = 'source-over'; c.globalAlpha = al;
    air(fy, 2, S * 0.9, S, [0, `rgba(255,150,60,${0.28 * fl})`], [1, 'rgba(255,120,40,0)']);
    at(flame(o, Math.floor(((t * E.FPS) % E.FRAMES + E.FRAMES) % E.FRAMES)), o.x0, o.y0); c.restore();
    return { w: L.total * px / a, h: LH * k * px / a }; }

  // ---------- the word, small ----------
  // One set of letters for each step of size, whole pixels only: stems s wide, letters w wide, the corners cut by c. The A is the emblem, a little
  // larger beside them than on the title, so that axe, sword, fire and logs can still be told apart.
  // [rows, letter width, E, W, the emblem's place, stem, gap, corner, the gap between ROGUE and WAR (more than the others)]
  const STEPS = [[7, 5, 4, 7, 8, 2, 1, 1, 1], [8, 5, 5, 7, 9, 2, 1, 1, 1], [9, 6, 5, 9, 10, 2, 1, 1, 1], [10, 7, 6, 9, 12, 2, 1, 1, 1], [11, 7, 6, 11, 13, 2, 1, 1, 2], [12, 8, 7, 11, 14, 3, 1, 1, 2], [13, 9, 8, 13, 15, 3, 1, 2, 2], [14, 9, 8, 13, 16, 3, 2, 2, 2], [16, 11, 9, 17, 18, 4, 2, 2, 2], [18, 12, 10, 17, 21, 4, 2, 2, 3], [20, 13, 11, 21, 23, 4, 2, 3, 3], [22, 15, 12, 23, 25, 5, 2, 3, 3], [25, 17, 14, 25, 28, 6, 2, 3, 4], [28, 19, 15, 29, 32, 6, 3, 4, 4]];
  const wideOf = (S) => S[1] * 5 + S[2] + S[3] + S[4] + S[6] * 7 + S[8]; // R O G U R, E, W, A
  // a letter as rows of 0 / 1 (h by w), drawn with a stem s and corners cut by c
  function glyph(ch, S) { const [h, w0, eW, wW, , s, , c] = S, w = ch === 'E' ? eW : ch === 'W' ? wW : w0, b = Math.max(1, s === 2 && h < 9 ? (h < 8 ? 1 : 1) : s - (s > 3 ? 1 : 0)), g = Array.from({ length: h }, () => new Uint8Array(w)), box = (x, y, W, H, v = 1) => { for (let j = Math.max(0, y); j < Math.min(h, y + H); j++) for (let i = Math.max(0, x); i < Math.min(w, x + W); i++) g[j][i] = v; };
    const cut = (x, y, dx, dy, n) => { for (let j = 0; j < n; j++) for (let i = 0; i < n - j; i++) { const X = x + dx * i, Y = y + dy * j; if (X >= 0 && X < w && Y >= 0 && Y < h) g[Y][X] = 0; } }, fill = (x, y, dx, dy, n) => { for (let j = 0; j < n; j++) for (let i = 0; i < n - j; i++) { const X = x + dx * i, Y = y + dy * j; if (X >= 0 && X < w && Y >= 0 && Y < h) g[Y][X] = 1; } }, ic = c > 1 ? c - 1 : 0;
    if (ch === 'O' || ch === 'U') { box(0, 0, w, h); box(s, ch === 'O' ? b : 0, w - 2 * s, h - (ch === 'O' ? 2 * b : b), 0); if (ch === 'O') { cut(0, 0, 1, 1, c); cut(w - 1, 0, -1, 1, c); fill(s, b, 1, 1, ic); fill(w - 1 - s, b, -1, 1, ic); } cut(0, h - 1, 1, -1, c); cut(w - 1, h - 1, -1, -1, c); fill(s, h - 1 - b, 1, -1, ic); fill(w - 1 - s, h - 1 - b, -1, -1, ic); }
    if (ch === 'G') { box(0, 0, w, h); box(s, b, w - 2 * s, h - 2 * b, 0); const m = Math.round(h * 0.5); box(w - s, b + Math.max(1, Math.round(h * 0.1)), s, m - b - Math.max(1, Math.round(h * 0.1)), 0); box(Math.ceil(w / 2), m, w - Math.ceil(w / 2), b); cut(0, 0, 1, 1, c); cut(w - 1, 0, -1, 1, c); cut(0, h - 1, 1, -1, c); cut(w - 1, h - 1, -1, -1, c); fill(s, b, 1, 1, ic); fill(s, h - 1 - b, 1, -1, ic); fill(w - 1 - s, h - 1 - b, -1, -1, ic); }
    if (ch === 'E') { box(0, 0, s, h); box(0, 0, w, b); box(0, h - b, w, b); box(0, Math.round((h - b) / 2), w - Math.max(1, Math.round(w * 0.15)), b); }
    if (ch === 'R') { const m = Math.round(h * 0.52) - (b > 1 ? Math.floor(b / 2) : 0); box(0, 0, s, h); box(0, 0, w, m + b); box(s, b, w - 2 * s, m - b, 0); cut(w - 1, 0, -1, 1, c); cut(w - 1, m + b - 1, -1, -1, c); fill(w - 1 - s, b, -1, 1, ic); fill(w - 1 - s, m - 1, -1, -1, ic); const y0 = m + b, n = h - y0; for (let j = 0; j < n; j++) { const x1 = w - Math.round((n - 1 - j) * Math.min(1, (w - 2 * s + 0.5) / Math.max(1, n - 1)) * 0.9); box(x1 - s, y0 + j, s, 1); } }
    if (ch === 'W' && w === 7) { const T = ['##...##', '##...##', '##.#.##', '##.#.##', '#######', '#######', '.##.##.']; for (let y = 0; y < h; y++) for (let x = 0; x < 7; x++) g[y][x] = T[Math.max(0, y - (h - 7))][x] === '#' ? 1 : 0; return g; } // (too few pixels for slants: set by hand)
    if (ch === 'W') { const mid = (w - 1) / 2, ns = s > 2 ? s - 1 : s, vx = Math.max((s - 1) / 2 + (w > 8 ? 1 : 0.4), mid / 2 - 0.4), top = Math.round(h * 0.34), row = (y, x, n) => { for (let i = 0; i < n; i++) { const X = Math.round(x - (n - 1) / 2) + i; if (X >= 0 && X <= mid) { g[y][X] = 1; g[y][w - 1 - X] = 1; } } }; // two points at the foot, one between them that reaches two thirds up
      for (let y = 0; y < h; y++) { const t = y / (h - 1), u = Math.max(0, (t - 0.3) / 0.7); row(y, (s - 1) / 2 + (vx - (s - 1) / 2) * u, s); if (y >= top) { const q = (y - top) / Math.max(1, h - 1 - top); row(y, mid - (mid - vx) * Math.min(1, q * 1.08) + (ns & 1 ? 0 : -0.5) * (1 - q), ns); if (y === top && w > 12) g[y][mid] = 1; } } }
    return g; }
  // the emblem n pixels high: every pixel the mean of what it covers of the great one (js/emblem.js), its lit things counting more than its dark lines,
  // brought to flat colours, with a dark line of its own round it; where it is very small the axe's haft is drawn over again, lest it be lost in the red
  const FLAT = ['#ffffff', '#dfe6f0', '#b0bac8', '#7a8494', '#4a5260', '#fff2ae', '#ffd24c', '#ffa124', '#f86a16', '#d43a10', '#9a1e0c', '#eac07e', '#c0884a', '#93613a', '#6e4526', '#4c2d17', '#2f1b0d', '#a09aa2', '#74707a', '#4a474f', '#e2b450'].map(hx), INK = '#140c10', NF = 12, BIG = 1.45, EMB = new Map();
  const near = (r, g, b) => { let q = FLAT[0], e = 1e9; for (const f of FLAT) { const dr = r - f[0], dg = g - f[1], db = b - f[2], d = dr * dr * 0.8 + dg * dg * 1.4 + db * db * 0.6; if (d < e) { e = d; q = f; } } return q; };
  function emblem(n, f) { const key = n + '|' + f; let cv = EMB.get(key); if (cv) return cv; if (EMB.size > 260) EMB.clear(); const N0 = G.Emblem.N, d = G.Emblem.canvas(f * 2 / G.Emblem.FPS).getContext('2d').getImageData(0, 0, N0, N0).data, q = N0 / n, w = n + 2, M = new Uint8Array(w * w), [c, g] = blank(w, w), im = g.createImageData(w, w), D = im.data, put1 = (x, y, r, gg, b) => { const i = y * w + x; D[i * 4] = r; D[i * 4 + 1] = gg; D[i * 4 + 2] = b; D[i * 4 + 3] = 255; };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let cov = 0, tot = 0, s = 0, r = 0, gg = 0, b = 0; for (let j = Math.floor(y * q); j < Math.min(N0, (y + 1) * q); j++) for (let i = Math.floor(x * q); i < Math.min(N0, (x + 1) * q); i++) { const a = (Math.min(i + 1, (x + 1) * q) - Math.max(i, x * q)) * (Math.min(j + 1, (y + 1) * q) - Math.max(j, y * q)); if (a <= 0) continue; tot += a; const k = (j * N0 + i) * 4; if (!d[k + 3] || (d[k] === 20 && d[k + 1] === 12)) continue; cov += a; const l = Math.max(d[k], d[k + 1], d[k + 2]) / 255, W = a * (0.3 + l * l); s += W; r += d[k] * W; gg += d[k + 1] * W; b += d[k + 2] * W; }
      if (!s || cov / tot < 0.36) continue; r = Math.min(255, r / s * 1.08); gg = Math.min(255, gg / s * 1.08); b = Math.min(255, b / s * 1.08); M[(y + 1) * w + x + 1] = 1; if (n < 50) put1(x + 1, y + 1, ...near(r, gg, b)); else put1(x + 1, y + 1, r, gg, b); }
    if (n < 34) for (let y = 0; y < n; y++) { const Y = (y + 0.5) * q - 4.5; if (Y < 17 || Y > 53) continue; const X = Math.floor((74 - (71 - Y) / 69 * 42.6 + N0 / 2 - 42) / q); if (!M[(y + 1) * w + X + 1] || D[((y + 1) * w + X + 1) * 4 + 1] < 150) { M[(y + 1) * w + X + 1] = 1; put1(X + 1, y + 1, ...FLAT[Y < 34 ? 12 : 13]); } }
    const ink = hx(INK); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { if (M[y * w + x]) continue; const at = (a, b) => a >= 0 && b >= 0 && a < w && b < w && M[b * w + a]; if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) put1(x, y, ...ink); } g.putImageData(im, 0, 0); EMB.set(key, c); return c; }
  const SMALL = new Map(), css = (c) => (typeof c === 'string' ? hx(c) : c), tint = (c, k) => c.map((v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)));
  // the whole small word at one pixel to a pixel, with its dark outline: lit from above (three tones to a letter)
  function small(si, cols) { const key = si + '|' + cols; let v = SMALL.get(key); if (v) return v; if (SMALL.size > 60) SMALL.clear(); const S = STEPS[si], ol = S[5] > 3 ? 2 : 1, W = wideOf(S) + ol * 2, H = S[0] + ol * 2 + 1, px = new Array(W * H).fill(null); let x = ol, ax = 0; const dk = hx(INK);
    const lay = (g, col, y0) => { const h = g.length, C = css(col), T = [tint(C, 0.55), tint(C, 0.12), C, tint(C, -0.24)]; g.forEach((r, j) => r.forEach((q, i) => { if (!q) return; const top = !j || !g[j - 1][i], k = j / (h - 1); px[(y0 + j) * W + x + i] = top ? T[0] : j === h - 1 || (h > 12 && j === h - 2) ? T[3] : k < 0.45 ? T[1] : T[2]; })); };
    for (const [ch, col, gap] of [['R', 0, 0], ['O', 0, 0], ['G', 0, 0], ['U', 0, 0], ['E', 0, S[8]], ['W', 1, 0], ['A', 1, 0], ['R', 1, 0]]) { if (ch === 'A') ax = x + S[4] / 2; else lay(glyph(ch, S), cols[col], ol); x += (ch === 'A' ? S[4] : ch === 'E' ? S[2] : ch === 'W' ? S[3] : S[1]) + S[6] + gap; }
    const [cv, g] = blank(W, H), im = g.createImageData(W, H); for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) { let c = px[y * W + X]; if (!c) { let near = false; for (let j = -ol - 1; j <= ol && !near; j++) for (let i = -ol; i <= ol; i++) { const a = X + i, b = y + j; if (a >= 0 && b >= 0 && a < W && b < H && px[b * W + a] && (ol < 2 || Math.abs(i) + Math.abs(j) < ol * 2)) { near = true; break; } } if (!near) continue; c = dk; } const i = (y * W + X) * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255; } g.putImageData(im, 0, 0);
    v = { cv, ol, h: S[0], w: W - 2 * ol, ax }; SMALL.set(key, v); return v; }
  // the largest step that goes into w by h (screen pixels), each letter pixel px of the screen's: as tall as can be, and of two as tall the bolder pixels
  function fit(w, h, art) { let best = null; STEPS.forEach((S, si) => { const W = wideOf(S), top = Math.min(Math.floor(w / W), Math.floor(h / S[0])); for (let px = top; px >= 1; px--) { const H = S[0] * px, sc = H - Math.abs(Math.log2(px / art)) * H * 0.16; if (!best || sc > best.sc + 1e-6) best = { px, step: si, sc, w: W * px, h: H }; } }); return best || { px: 1, step: 0, w: wideOf(STEPS[0]), h: 7 }; }
  G.logoFit = (c, w, h = 1e9, at = 1, grow = false) => { const m = c.getTransform(), a = (Math.hypot(m.a, m.b) || 1) / at, F = fit(w * a, h * a, Math.max(1, a * 0.72)); const k = grow ? a : a * at; return { w: F.w / k, h: F.h / k, px: F.px, step: F.step, a: grow ? a : 0 }; }; // (at: how much larger than at rest it is drawn just now; its letters keep the size they have at rest, or, grow, they are chosen for it once and grow with what they stand on)
  let lastN = 0; G.LOGO_STEPS = NF; G.logoStep = (f) => { if (lastN) emblem(lastN, f); }; // (every picture of the little fire at the size last drawn: a screen may have them made before it shows them)
  function drawSmall(c, x, y, F, cols, t) { const m = c.getTransform(), a1 = Math.hypot(m.a, m.b) || 1, a = F.a || a1, still = !F.a || (Math.abs(a1 / a - 1) < 0.003 && Math.abs(m.d / a - 1) < 0.003), f = ((Math.floor(t * 6) % NF) + NF) % NF, L = small(F.step, cols), px = F.px, H = L.h * px, E = Math.round(H * BIG), z = Math.max(1, Math.ceil(E / G.Emblem.N - 0.16)), n = (lastN = Math.min(G.Emblem.N, Math.round(E / z))), em = emblem(n, f), sm0 = c.imageSmoothingEnabled; c.save(); c.imageSmoothingEnabled = !still;
    const dx = -(L.w / 2 + L.ol) * px, dy = -(L.ol + L.h / 2) * px, ex = Math.round(dx + L.ax * px - (n / 2 + 1) * z), ey = Math.round(H / 2 + (L.ol + 1) * px - (n + 1) * z), w = em.width * z; // (the lowest line of its stones is the lowest line of the letters, their dark edge)
    if (still && Math.abs(m.b) < 1e-3 && Math.abs(m.c) < 1e-3 && m.a > 0) { c.setTransform(1, 0, 0, 1, 0, 0); const X = m.a * x + m.e, Y = m.d * y + m.f; c.drawImage(L.cv, Math.round(X + dx), Math.round(Y + dy), L.cv.width * px, L.cv.height * px); c.drawImage(em, Math.round(X + dx) - Math.round(dx) + ex, Math.round(Y + dy) - Math.round(dy) + ey, w, w); } else { c.drawImage(L.cv, x + dx / a, y + dy / a, L.cv.width * px / a, L.cv.height * px / a); c.drawImage(em, x + ex / a, y + ey / a, w / a, w / a); }
    c.restore(); c.imageSmoothingEnabled = sm0; }
  G.drawLogo = (c, x, y, o = {}) => { const t = o.t || 0; if (o.fit || o.cols || (o.w || 480) < 260) { const F = o.fit || G.logoFit(c, o.w || 480, o.h); drawSmall(c, x, y, F, o.cols || ['#e8ecf6', '#f2c450'], t); return F; } return drawBig(c, x, y, o.w || 480, t); };
  G.Mem.add(() => { big = null; SMALL.clear(); EMB.clear(); });
})();
