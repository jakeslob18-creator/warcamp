// ===== WARCAMP — the campfire emblem: a sword and a battle-axe crossed behind a log campfire =====
// Used for the app icon, the booster packs, the card back crest and the "A" of the title logo.
// Drawn per pixel at a native 84x84 grid (hard pixels, like every other sprite), then scaled with nearest-neighbour.
//   G.Emblem.draw(c, cx, cy, size, t, { spell, glow, ring })  - size = drawn width/height in the caller's units
//   G.Emblem.canvas(t, { spell })                              - the raw 84x84 frame (transparent background)
G.Emblem = (() => {
  const N = 84, CX = 42, FIRE_Y = 61, FRAMES = 24, FPS = 12;
  const A = () => G.Art;
  const hexA = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const lit = (c, f) => (f >= 0 ? mix(c, [255, 255, 255], Math.min(1, f)) : mix(c, [0, 0, 0], Math.min(1, -f)));
  const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const sm = (v) => v * v * (3 - 2 * v);
  function vnoise(x, y, py = 1e9, s = 0) { // value noise, periodic in y with period py (so the fire loops seamlessly)
    const xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), v = sm(y - yi), W = (k) => ((k % py) + py) % py;
    const a = hash(xi, W(yi), s), b = hash(xi + 1, W(yi), s), c = hash(xi, W(yi + 1), s), d = hash(xi + 1, W(yi + 1), s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const canvasN = () => { const c = document.createElement('canvas'); c.width = N; c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; return [c, g]; };

  // write helper on an ImageData buffer
  function buf() { const [c, g] = canvasN(); const im = g.createImageData(N, N); return { c, g, im, d: im.data,
    set(x, y, col, a = 255) { if (x < 0 || y < 0 || x >= N || y >= N) return; const i = (y * N + x) * 4; im.data[i] = col[0]; im.data[i + 1] = col[1]; im.data[i + 2] = col[2]; im.data[i + 3] = a; },
    get(x, y) { if (x < 0 || y < 0 || x >= N || y >= N) return 0; return im.data[(y * N + x) * 4 + 3]; },
    put() { g.putImageData(im, 0, 0); return c; } }; }
  function outline(b, col = [20, 12, 16]) { // 1px dark outline around opaque pixels
    const add = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!b.get(x, y) && (b.get(x - 1, y) || b.get(x + 1, y) || b.get(x, y - 1) || b.get(x, y + 1))) add.push([x, y]);
    for (const [x, y] of add) b.set(x, y, col);
  }
  // project pixel centre onto a segment: s = distance along (0 at p0), d = signed perpendicular distance
  const frameOf = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L; return { L, at: (x, y) => { const px = x + 0.5 - x0, py = y + 0.5 - y0; return [px * ux + py * uy, -px * uy + py * ux]; } }; };

  // ---------------- back layer: crossed sword and battle-axe ----------------
  const HILT = 17.5; // how far up the sword its guard sits (clear of the logs)
  const LEG = [32, 71, 10, 3]; // each weapon's foot (px out from the middle, row) and top (px past the middle, row)
  function backLayer() {
    const b = buf();
    const STEEL = hexA('#c4ccd8'), STEEL_D = hexA('#7a8494'), STEEL_L = hexA('#f2f6fc'), FULLER = hexA('#8e98a8');
    const GOLD = hexA('#e2b450'), GOLD_L = hexA('#fff0a8'), GOLD_D = hexA('#9a6a20');
    const LEATH1 = hexA('#5a3018'), LEATH2 = hexA('#7e4826'), HAFT = hexA('#8a5a30'), RUBY = hexA('#d8283a');
    // the two lean together like the legs of an 'A' (mirror images of each other), crossing just under the axe head
    // sword: pommel bottom-left, point top-right
    const sw = frameOf(CX - LEG[0], LEG[1], CX + LEG[2], LEG[3]);
    // axe: haft butt bottom-right, head top-left, its blade turned outward
    const ax = frameOf(CX + LEG[0], LEG[1], CX - LEG[2], LEG[3]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      // ---- axe (drawn first: the sword crosses in front of it) ----
      {
        const [s, d0] = ax.at(x, y), d = -d0; let col = null; // (d > 0: the outer side)
        if (s >= 0 && s <= ax.L - 1 && Math.abs(d) <= 1.7) { // haft
          const grain = vnoise(s * 0.35, d * 2.2, 1e9, 3) > 0.62 ? -0.18 : 0;
          col = lit(HAFT, (d < -0.6 ? 0.22 : d > 0.7 ? -0.3 : 0) + grain);
          if (s < 3) col = lit(hexA('#5a5a64'), d < 0 ? 0.3 : -0.1); // iron butt cap
          else if (s > 6 && s < HILT + 11) col = ((Math.floor((s + d * 0.9) / 1.7) & 1) ? LEATH1 : LEATH2); // leather wrap
          if (s >= HILT + 11 && s < HILT + 12.2) col = lit(hexA('#4a2c16'), 0);
        }
        // axe head around s=51..61 on the d>0 side (blade) with a back spike on d<0
        const hs = ax.L - 9;
        const ds = s - hs;
        if (d > 1.2) { // blade: narrow cheek widening into a curved bit
          const t = (d - 1.2) / 12;
          if (t <= 1.02) {
            const span = 2.6 + 6.2 * Math.pow(Math.max(0, t), 1.6), edge = 1.2 + 12 * (1 - 0.18 * Math.pow(ds / 8.5, 2));
            if (Math.abs(ds) < span && d <= edge) {
              const toEdge = edge - d;
              col = toEdge < 1.6 ? STEEL_L : toEdge < 3 ? lit(STEEL, 0.15) : lit(STEEL, ds < -1 ? 0.08 : ds > 2 ? -0.22 : -0.05);
              if (Math.abs(ds) > span - 1.1 && toEdge >= 1.6) col = STEEL_D;
              if (d < 3.2 && Math.abs(ds) < 1.6) col = hexA('#3a3a44'); // rivet
            }
          }
        } else if (d < -1.2) { // back spike
          const t = (-d - 1.2) / 5.5;
          if (t <= 1 && Math.abs(ds) < 2.4 * (1 - t)) col = lit(STEEL, ds < 0 ? 0.1 : -0.25);
        }
        if (Math.abs(d) <= 1.7 && ds > -3.5 && ds < 3.5 && s <= ax.L) col = lit(STEEL_D, d < 0 ? 0.25 : -0.05); // socket around the haft
        if (s > ax.L - 1 && s < ax.L + 1.6 && Math.abs(d) < 1.2) col = lit(STEEL, 0.1); // top spike
        if (col) b.set(x, y, col);
      }
      // ---- sword ----
      {
        const [s, d] = sw.at(x, y), ad = Math.abs(d); let col = null;
        if (s >= 0 && s < 4.6 && Math.hypot(s - 2.3, d) < 2.6) col = Math.hypot(s - 1.6, d + 0.9) < 1.1 ? GOLD_L : lit(GOLD, d < 0 ? 0.1 : -0.2); // pommel
        else if (s >= 4.2 && s < HILT && ad <= 1.3) col = ((Math.floor((s - d * 0.9) / 1.6) & 1) ? LEATH1 : LEATH2); // grip
        else if (s >= HILT && s < HILT + 3.5 && ad <= 5.6) { col = lit(GOLD, s < HILT + 1 ? 0.25 : s > HILT + 2.6 ? -0.3 : 0); if (ad > 4.4) col = lit(GOLD_D, 0.1); if (ad < 1.2 && s > HILT + 0.6 && s < HILT + 2.8) col = RUBY; } // crossguard
        else if (s >= HILT + 3.5 && s <= sw.L) { // blade, tapering to the point over the last 9px
          const half = 2.8 * Math.min(1, (sw.L - s) / 9);
          if (ad <= half + 0.05) {
            col = d < -half + 0.9 ? STEEL_L : d > half - 0.9 ? STEEL_D : ad < 0.55 && s < sw.L - 7 ? FULLER : lit(STEEL, d < 0 ? 0.05 : -0.08);
            col = lit(col, -0.12 * ((s - 18) / (sw.L - 18))); // a little darker toward the tip, into the fire
          }
        }
        if (col) b.set(x, y, col);
      }
    }
    outline(b);
    return b.put();
  }

  // ---------------- front layer: ash bed, two crossed logs with cut ends, kindling, stones ----------------
  const embersLog = []; // charred crack pixels that pulse with the fire: [x, y, seed]
  function frontLayer() {
    const b = buf();
    const BARK = [hexA('#93613a'), hexA('#6e4526'), hexA('#4c2d17'), hexA('#2f1b0d')], CHAR = hexA('#2a1c16'), WOOD = hexA('#dcae6e'), RING = hexA('#ad7840'), PITH = hexA('#7e5026');
    const FIRE_LIGHT = hexA('#ff9a4a');
    embersLog.length = 0;
    // the fire bed under the logs: a mound of charcoal chunks split by glowing cracks, live coals toward the flames and
    // pale grey ash drifting out toward the stones (it shows in the V under the crossed logs and between the stones)
    const ASH = [hexA('#4e4844'), hexA('#6a645e'), hexA('#8a837b'), hexA('#a59d93')], COAL = [hexA('#1a1210'), hexA('#2a1d18'), hexA('#3e2c24')];
    for (let y = 58; y < 80; y++) for (let x = 16; x < 69; x++) {
      const ex = (x + 0.5 - CX) / 24, ey = (y + 0.5 - 70) / 8.6, e = ex * ex + ey * ey + (vnoise(x * 0.5, y * 0.5, 1e9, 61) - 0.5) * 0.22; if (e > 1) continue;
      const ringTop = 75.5 + 4.3 * Math.max(0, 1 - ((x + 0.5 - 42.5) / 25) ** 2) - 3.4; if (y + 0.5 > ringTop) continue; // the bed stays inside the stone ring, behind the stones' tops
      const heat = Math.max(0, 1 - Math.hypot(ex * 1.3, (y + 0.5 - 64) / 14)); // hottest under the flames
      // charcoal chunks: cells of a coarse noise; where two cells meet, a crack
      const n0 = vnoise(x * 0.27, y * 0.42, 1e9, 62), nU = vnoise(x * 0.27, (y - 1) * 0.42, 1e9, 62), crack = Math.abs(n0 - 0.5) < 0.036;
      const ashy = (ey > 0.3 || e > 0.62) && vnoise(x * 0.3, y * 0.45, 1e9, 63) > 0.62 - ey * 0.6 - (e - 0.5) * 0.6; // ash drifts toward the front rim
      let col;
      if (ashy && heat < 0.55) { const a = vnoise(x * 0.8, y * 0.8, 1e9, 64); col = ASH[a > 0.72 ? 3 : a > 0.45 ? 2 : a > 0.2 ? 1 : 0]; if (hash(x, y, 65) > 0.93) col = ASH[0]; }
      else if (crack) { col = heat > 0.4 ? hexA('#ff8a2a') : heat > 0.2 ? hexA('#d8561c') : hexA('#7a2412'); if (heat > 0.2) embersLog.push([x, y, hash(x, y, 66), 1]); }
      else { col = COAL[n0 > 0.62 ? 2 : n0 > 0.36 ? 1 : 0]; if ((n0 - 0.5) * (nU - 0.5) < 0 || hash(x, y, 67) > 0.9) col = lit(col, 0.22); // the lit top edge of a chunk
        if (heat > 0.5 && hash(x, y, 68) > 0.86) { col = hexA('#ffb040'); embersLog.push([x, y, hash(x, y, 69), 1]); } // live coals glowing through
        else if (hash(x, y, 70) > 0.985) { col = hexA('#ff6a1a'); embersLog.push([x, y, hash(x, y, 71), 1]); } } // a stray ember
      b.set(x, y, col);
    }
    // kindling sticks leaning into the fire (charred, glowing edges) — drawn under the logs
    const sticks = [];
    for (const [x0, y0, x1, y1] of sticks) { const f = frameOf(x0, y0, x1, y1);
      for (let y = 40; y < 70; y++) for (let x = 24; x < 62; x++) { const [s, d] = f.at(x, y); if (s < 0 || s > f.L || Math.abs(d) > 1.25) continue;
        const k = s / f.L; b.set(x, y, d < -0.5 && k > 0.35 ? hexA('#d8561c') : lit(CHAR, d < 0 ? 0.12 : -0.12)); } }
    const cover = new Set(); // pixels the logs and stones paint over the bed
    // ring of stones in front of the fire bed (only the logs lie over them)
    // (an arc around the front of the bed; the lowest stone's bottom sits at row 81 so its outline at 82 stays inside
    // the frame and the ring reads round, not sliced flat)
    const stones = [[17.5, 75.5, 3.4], [25.5, 78.2, 3.5], [34, 79.4, 3.6], [42.5, 79.8, 3.5], [51, 79.4, 3.6], [59.5, 78.2, 3.5], [67, 75.5, 3.4]];
    for (const [sx, sy, r] of stones) for (let y = Math.floor(sy - r - 1); y <= Math.ceil(sy + r); y++) for (let x = Math.floor(sx - r * 1.12 - 1); x <= sx + r * 1.12 + 1; x++) {
      const dx = (x + 0.5 - sx) / (r * 1.12), dy = (y + 0.5 - sy) / r, e = dx * dx + dy * dy + (hash(x, y, 21) - 0.5) * 0.12; if (e > 1) continue;
      let col = lit(hexA('#6d6a70'), -dy * 0.32 - dx * 0.12 + (hash(x, y, 22) - 0.5) * 0.12);
      if (dy < -0.45 && dx < 0.3) col = mix(col, hexA('#c08a5a'), 0.22); // firelit top (warm, so it doesn't read as ash)
      if (e > 0.78 && dy < 0.1) col = hexA('#241a1e'); // a dark rim on the upper edge: each stone stands clear in front of the bed
      if (dy > 0.55) col = lit(col, -0.18); // shadowed underside
      if (hash(x, y, 23) > 0.94) col = lit(col, -0.2); // pits in the stone
      b.set(x, y, col); cover.add(y * N + x);
    }
    // the two logs: [frontX, frontY, backX, backY, radius, seed]
    const BURN = 0.4; // how far up each log (0 its cut end, 1 its end in the fire) the burn marks start
    const logs = [[76, 68, 27, 52, 5.8, 2], [8, 68, 57, 52, 5.8, 1]]; // second one is in front (front ends kept clear of the bottom edge)
    for (const [x0, y0, x1, y1, R, seed] of logs) {
      const f = frameOf(x0, y0, x1, y1), up = Math.sign(-(y1 - y0)) || 1; // which side of d is "top"
      const knots = [[f.L * (0.26 + 0.04 * seed), -0.15], [f.L * (0.5 - 0.03 * seed), 0.4]];
      for (let y = 44; y < N; y++) for (let x = 0; x < N; x++) {
        const [s, d0] = f.at(x, y), d = d0 * (x1 > x0 ? 1 : -1); // d < 0 = upper side for both logs
        const v = d / R;
        // cut end face (front end) — an ellipse across the axis
        const fe = (s / (R * 0.52)) ** 2 + (d / R) ** 2;
        if (fe <= 1 && s <= R * 0.52) {
          const rho = Math.sqrt((s / 0.52) ** 2 + d * d) / R;
          let col;
          if (rho > 0.84) col = lit(BARK[2], v < -0.3 ? 0.15 : -0.1);
          else { const ringN = rho * 4.2 + vnoise(x * 0.5, y * 0.5, 1e9, seed) * 0.35; col = (ringN % 1) < 0.2 ? RING : WOOD;
            if (rho < 0.13) col = PITH;
            if (Math.abs(Math.atan2(d, s) - 2.2 - seed * 0.3) < 0.07 && rho > 0.2) col = lit(RING, -0.25); // a radial check crack
            col = lit(col, (-d / R) * 0.12 + (s < 0 ? 0.06 : -0.04)); }
          b.set(x, y, col); cover.add(y * N + x); continue;
        }
        if (s > 0 && s < f.L && d < -R && d > -R - 1.1 && b.get(x, y) && cover.has(y * N + x)) { b.set(x, y, [20, 12, 14]); for (let i = embersLog.length - 1; i >= 0; i--) if (embersLog[i][0] === x && embersLog[i][1] === y) embersLog.splice(i, 1); continue; } // a dark seam where one log lies over the other
        if (s < 0 || s > f.L || Math.abs(d) > R) continue;
        // bark body: cylinder shading + grain + plates + knots
        let shadeK = -v * 0.45;                    // light from above
        const grainN = vnoise(s * 0.09, v * 0.6, 1e9, seed * 7);
        const grain = ((v * 2.3 + grainN * 1.1 + 10) % 1) < 0.2;
        const plate = vnoise(s * 0.32, v * 1.2, 1e9, seed * 13) > 0.78;
        let idx = v < -0.55 ? 0 : v < 0.25 ? 1 : v < 0.75 ? 2 : 3;
        if (grain) idx = Math.min(3, idx + 1);
        if (plate) idx = Math.min(3, idx + 1);
        let col = lit(BARK[idx], shadeK * 0.35);
        for (const [ks, kv] of knots) { const kd = Math.hypot((s - ks) / 3.1, (v - kv) * R / 2.2);
          if (kd < 1) col = kd < 0.3 ? hexA('#1e1008') : kd < 0.55 ? hexA('#5a3418') : kd < 0.78 ? hexA('#b07a42') : hexA('#2e1a0c'); // knot: dark heart, rings, pale lip, dark rim
          else if (kd < 1.9 && ((kd * 2.2) % 1) < 0.3) col = lit(BARK[2], -0.15); } // grain swirling around the knot
        // charred and glowing where it meets the fire (inner, upper part of the log)
        const inner = s / f.L, toFire = Math.hypot(x + 0.5 - CX, (y + 0.5 - FIRE_Y) * 1.4);
        if (inner > 0.2) { const ch = (inner - BURN) / 0.22 + (0.1 - v) * 0.22 + 0.5 + (vnoise(x * 0.34, y * 0.34, 1e9, seed + 40) - 0.5) * 0.9; // the burn climbs the log from low down: ragged at its edge, scorched brown, then char
          if (ch > 0.3 && ch <= 0.55) col = mix(col, CHAR, 0.55);
          if (ch > 0.55) { col = lit(CHAR, hash(x, y, 4) * 0.12 - 0.04 - (v > 0 ? 0.1 : 0) + (plate ? 0.1 : 0)); if (v < -0.78) col = lit(hexA('#5e3520'), hash(x, y, 6) * 0.2 - 0.05); // the firelit upper edge keeps the round of the log
            if (grain && ch > 1.05 && v < 0.5 && v > -0.78 && vnoise(s * 0.22, v * 1.3, 1e9, seed + 50) > 0.56) { col = hexA('#e8641c'); embersLog.push([x, y, (s * 0.07) % 1]); } } }
        // firelight on the top surfaces
        if (v < 0.2 && toFire < 30) col = mix(col, FIRE_LIGHT, Math.max(0, (1 - toFire / 30)) * 0.32 * (0.2 - v));
        b.set(x, y, col); cover.add(y * N + x);
      }
    }
    for (let i = embersLog.length - 1; i >= 0; i--) if (embersLog[i][3] && cover.has(embersLog[i][1] * N + embersLog[i][0])) embersLog.splice(i, 1); // a bed ember under a log or stone stays hidden
    outline(b);
    return b.put();
  }

  // ---------------- fire (animated, loops every FRAMES/FPS seconds) ----------------
  const PAL = {
    fire: ['#5a1206', '#9a1e0c', '#d43a10', '#f86a16', '#ffa124', '#ffd24c', '#fff2ae', '#ffffff'],
    spell: ['#14104e', '#2a1e96', '#3e44e0', '#4a86ff', '#56c4ff', '#a2ecff', '#e4fbff', '#ffffff'],
  };
  const STEPS = [0.04, 0.14, 0.27, 0.41, 0.55, 0.69, 0.84, 0.95];
  // how hot it is at (x, y) of the grid (whole numbers or not) at the moment ph (0..1) of its loop: a step of the palette, or -1 (no flame)
  function heat(x, y, ph) { const H = 50, base = FIRE_Y + 2, P = 6;
      const h = (base - (y + 0.5)) / H; if (h < -0.06 || h > 1.15) return -1;
      const sway = (vnoise(y * 0.09, ph * P, P, 2) - 0.5) * 7 * h + Math.sin(h * 5 + ph * Math.PI * 4) * 1.2 * h;
      const w = 19 * Math.pow(Math.max(0, 1 - h), 0.85) * (0.72 + 0.28 * Math.min(1, (h + 0.06) * 5)) + 0.6;
      const nx = Math.abs(x + 0.5 - CX - sway);
      const n1 = vnoise(x * 0.16, (y * 0.11 + ph * P), P, 7), n2 = vnoise(x * 0.33, (y * 0.24 + ph * P * 2), P * 2, 8);
      let I = 1 - nx / w - h * 0.48 + (n1 - 0.5) * 0.95 + (n2 - 0.5) * 0.45;
      if (h < 0.08) I += (0.08 - h) * 2; // dense at the base
      if (I < STEPS[0]) return -1;
      let k = 0; while (k < 7 && I > STEPS[k + 1]) k++;
      return k;
  }
  // sparks drifting up: fn(x, y, palette step, a long one?)
  function sparks(ph, fn) { const base = FIRE_Y + 2;
    for (let i = 0; i < 12; i++) {
      const r1 = hash(i, 1, 31), r2 = hash(i, 2, 31), r3 = hash(i, 3, 31), life = (ph * (1 + Math.floor(r2 * 2)) + r1) % 1;
      if (life > 0.92) continue;
      fn(Math.round(CX + (r3 - 0.5) * 26 + Math.sin(life * 7 + r1 * 6) * 3), Math.round(base - 14 - life * 54), life < 0.3 ? 6 : life < 0.6 ? 5 : 3, r2 > 0.7 && life < 0.4);
    }
  }
  function fireLayer(fi, spell) {
    const b = buf(), pal = (spell ? PAL.spell : PAL.fire).map(hexA), ph = fi / FRAMES;
    for (let y = 6; y < FIRE_Y + 4; y++) for (let x = 14; x < 70; x++) { const k = heat(x, y, ph); if (k >= 0) b.set(x, y, pal[k]); }
    sparks(ph, (x, y, k, long) => { if (!b.get(x, y)) { b.set(x, y, pal[k]); if (long) b.set(x + 1, y, pal[4]); } });
    return b.put();
  }

  // ---------------- composition + cache ----------------
  let BACK = null, FRONT = null; const FR = {};
  function canvas(t = 0, o = {}) {
    if (!BACK) { BACK = backLayer(); FRONT = frontLayer(); }
    const fi = Math.floor(((t * FPS) % FRAMES + FRAMES) % FRAMES), key = (o.spell ? 's' : 'f') + fi;
    if (FR[key]) return FR[key];
    const [c, g] = canvasN();
    g.drawImage(BACK, 0, 0); g.drawImage(fireLayer(fi, !!o.spell), 0, 0); g.drawImage(FRONT, 0, 0);
    // pulse the glowing cracks in the charred logs and coals
    const pal = o.spell ? ['#3e60e0', '#7ab8ff', '#241a70'] : ['#e0601c', '#ff9a30', '#8a2410'];
    for (const [x, y, s] of embersLog) { const k = (Math.sin((fi / FRAMES) * Math.PI * 2 * 2 + s * 20) + 1) / 2; g.fillStyle = k > 0.75 ? pal[1] : k > 0.3 ? pal[0] : pal[2]; g.fillRect(x, y, 1, 1); }
    return (FR[key] = c);
  }
  function draw(c, cx, cy, size, t = 0, o = {}) {
    const fr = canvas(t, o);
    if (o.glow !== false) { // warm firelight behind the emblem, flickering
      const fl = 0.85 + Math.sin(t * 9.1) * 0.06 + Math.sin(t * 13.7) * 0.05, gy = cy - size * 0.05;
      const gl = c.createRadialGradient(cx, gy, size * 0.04, cx, gy, size * 0.62);
      gl.addColorStop(0, o.spell ? `rgba(110,170,255,${0.5 * fl})` : `rgba(255,150,60,${0.5 * fl})`); gl.addColorStop(0.5, o.spell ? `rgba(70,90,255,${0.18 * fl})` : `rgba(255,90,30,${0.18 * fl})`); gl.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gl; c.fillRect(cx - size * 0.7, gy - size * 0.7, size * 1.4, size * 1.4);
    }
    const sm0 = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
    c.drawImage(fr, Math.round(cx - size / 2), Math.round(cy - size / 2), Math.round(size), Math.round(size));
    c.imageSmoothingEnabled = sm0;
  }
  return { N, canvas, draw, FPS, FRAMES, heat, sparks, noise: vnoise, FIRE: PAL.fire.map(hexA) }; // (heat .. FIRE: for the title's name, whose A is this emblem built of the letters' own wood and steel: js/title.js)
})();
