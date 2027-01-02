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

  // <<ART
  // =========================================================================================================
  // THE PAINTED SEA (G.Sea.Art): the ships seen from the side, their sails and flags, the swell, foam, clouds, the kraken's arms and head.
  // Everything in the hydra's manner (js/hyart.js): nine clean tones, light from the top left, one dark line. What does not move is painted once by G.Hy;
  // what does (sails, flags, an arm) by the small brush below, straight into pixels: a sail set is kept as a loop, an arm is so quick that it is
  // painted anew as it moves. Pictures are kept by the size they are painted at and made one a frame while the scene opens (Art.more).
  //   Art.ship(kind) -> { hull, back, set(i), n, ...where things are }     Art.limb(pts, pal, o) -> { c, x, y } an arm from its spine     Art.swell(...)     Art.head(tier)
  // =========================================================================================================
  const ART = (() => {
    const Hy = { sheet: (o) => G.Hy.sheet(o), ramp: (c) => G.Hy.ramp(c), mix: (a, b, t) => G.Hy.mix(a, b, t) }, sh = A.plain, TAU = PI * 2, S0 = Math.sin, C0 = Math.cos, fr = (v) => v - Math.floor(v), ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
    const L0 = -0.42, L1 = -0.72, L2 = 0.55, RAMP = new Map(), ramp = (c) => { let r = RAMP.get(c); if (!r) RAMP.set(c, r = Hy.ramp(c)); return r; }, CI = (c) => ramp(c)[4];
    const KEEP = new Map(), keep = (k, f) => { let v = KEEP.get(k); if (!v) KEEP.set(k, v = f()); return v; }; if (G.Mem && G.Mem.add) G.Mem.add(() => KEEP.clear());
    // ---------- the small brush: a sheet of pixels with a depth and a piece number each ----------
    let CP = 0, PC = null, PZ = null, PI2 = null, PQ = null, PW = null, PR = null, PX = null, PY = null;
    const room = (n) => { if (n <= CP) return; CP = Math.ceil(n * 1.25); PC = new Uint32Array(CP); PZ = new Float32Array(CP); PI2 = new Uint16Array(CP); PQ = new Float32Array(CP); PW = new Float32Array(CP); PR = new Float32Array(CP); PX = new Float32Array(CP); PY = new Float32Array(CP); };
    const wipe = (n) => { room(n); PC.fill(0, 0, n); PZ.fill(-1e9, 0, n); PI2.fill(0, 0, n); };
    // the line round it all, and where a nearer piece passes in front of another; then onto a canvas (into: one to paint again)
    function finish(W, H, line, into) { const N = W * H, L = CI(line); let c = into, g; if (!c || c.width < W || c.height < H) [c, g] = A.canvas(W, H); else g = c.getContext('2d'); const im = g.createImageData(c.width, c.height), O = new Uint32Array(im.data.buffer), cw = c.width;
      for (let y = 0, j = 0; y < H; y++) for (let x = 0; x < W; x++, j++) { const v = PC[j]; if (v) { O[y * cw + x] = v; continue; } if ((x && PC[j - 1]) || (x < W - 1 && PC[j + 1]) || (y && PC[j - W]) || (y < H - 1 && PC[j + W])) O[y * cw + x] = L; }
      g.putImageData(im, 0, 0); void N; return c; }
    const tone = (l) => { const t = (4.1 + l * 4.5) | 0; return t < 0 ? 0 : t > 8 ? 8 : t; };

    // ---------- sails ----------
    const SNT = new Float32Array(4096); for (let i = 0; i < 4096; i++) SNT[i] = Math.sin(i / 4096 * TAU); const SN = (v) => SNT[(v * 651.8986 + 40960) & 4095]; // (a sine out of a table: a sail asks for a dozen at every pixel)
    const BELLY = new Float32Array(66); for (let i = 0; i < 66; i++) BELLY[i] = Math.sin(PI * Math.pow(Math.min(1, i / 64), 0.75)) * 0.9;
    // one square sail: q { x: the mast, y: its yard, w0, w1: half its width at the yard and at the foot, h, b: how far it bellies, tilt: how the yard lies, col, ph, id, rag: 0..1 torn, mark(u, v) -> a colour or null, band }
    function sail(W, H, ox, oy, q, a) { const col = ramp(q.col), dk = ramp(sh(q.col, -0.3)), b = q.b * (1 + 0.1 * S0(a + q.ph)), rg = q.rag || 0, x0 = Math.max(1, Math.floor(ox + q.x - Math.max(q.w0, q.w1) - 4)), x1 = Math.min(W - 2, Math.ceil(ox + q.x + Math.max(q.w0, q.w1) + b + 5)), y0 = Math.max(1, Math.floor(oy + q.y - 4)), y1 = Math.min(H - 2, Math.ceil(oy + q.y + q.h + 7)), arch = q.arch == null ? 5 : q.arch, ar = 0.86 + 0.14 * S0(a + q.ph + 1);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const X = x + 0.5 - ox - q.x, Y = y + 0.5 - oy - q.y - X * q.tilt; let v = Y / q.h, u = 0; for (let i = 0; i < 3; i++) { const vv = v < 0 ? 0 : v > 1 ? 1 : v, w = q.w0 + (q.w1 - q.w0) * vv; u = (X - b * BELLY[(vv * 64) | 0]) / w; const uu = u * u; v = Y / (q.h - (uu < 1 ? arch * (1 - uu) * ar : 0)); } if (v < 0 || v > 1 || u < -1 || u > 1) continue;
        // torn: a ragged foot, holes worn through it
        if (rg) { const e = 1 - rg * (0.05 + 0.13 * hash(Math.floor((u + 1) * 7) + q.id * 31) + 0.05 * hash(Math.floor((u + 1) * 19) + q.id * 17)) - (Math.abs(fr((u + 1) * 3.5) - 0.5) < 0.08 ? rg * 0.12 * hash(q.id * 7 + ((u + 1) * 3.5 | 0)) : 0); if (v > e) continue; if (q.holes) { let no = false; for (const [hu, hv, hr] of q.holes) { const du = (u - hu) * q.w0, dv = (v - hv) * q.h, d = du * du + dv * dv + 6 * S0(du * 1.3 + hu * 40) * S0(dv * 1.1); if (d < hr * hr) { no = true; break; } } if (no) continue; } }
        // how it bellies: out toward the lee, creased where it hangs from the yard, a slow ripple running down it
        const rp = SN(u * 4.2 + v * 3.4 - a + q.ph) * 0.14 + SN(u * 2 - v * 6 + a * 2) * 0.05, cr = SN(u * 13) * 0.22 * (1 - v) * (1 - v) + SN(u * 7 + 0.6) * 0.13 * v * v; let nx = 0.1 + u * 0.72 + rp + cr, ny = (v - 0.52) * 1.02 + rp * 0.5; const d = nx * nx + ny * ny; let nz = 0.2; if (d < 0.96) nz = Math.sqrt(1 - d); else { const k = 0.98 / Math.sqrt(d); nx *= k; ny *= k; }
        let t = 3.35 + (nx * L0 + ny * L1 + nz * L2) * 5.2; const w = q.w0 + (q.w1 - q.w0) * v; if (fr(u * q.w0 / 11 + 0.5) * 11 < 1) t -= 1; if (1 - Math.abs(u) < 1.6 / w || v > 1 - 1.5 / q.h) t -= 1.2; t = t < 0 ? 0 : t > 8 ? 8 : t | 0;
        if (q.reef && Math.abs(v - q.reef) * q.h < 1.2 && fr(u * q.w0 / 5.5) < 0.26) t = Math.max(0, t - 2);
        const m = q.mark && q.mark(u * q.w0, (v - 0.5) * q.h, u, v, (u * w + X - b * BELLY[32]) / 2, Y); PC[y * W + x] = m ? ramp(m)[t] : t < 1 ? dk[2] : col[t]; } }
    // the yard it hangs from: a tapered spar with its lashings
    function yard(W, H, ox, oy, q, col) { const R = ramp(col), w = q.w0 + 3; for (let x = -w; x <= w; x++) { const y = q.y + x * q.tilt, r = Math.abs(x) > w * 0.6 ? 1 : 2; for (let k = 0; k < r + 1; k++) { const X = Math.round(ox + q.x + x), Y = Math.round(oy + y - 1 + k), j = Y * W + X; if (X < 1 || Y < 1 || X > W - 2 || Y > H - 2) continue; PC[j] = R[k === 0 ? 7 : k === r ? 2 : 4]; if (k === 0 && ((x + 400) | 0) % 7 === 0) PC[j] = ramp('#d8c8a0')[5]; } } }
    // cloth streaming from a staff, a loop of n: w long, h deep, the picture on it pic(u, v) -> colour; tail: how deep its notch
    function flag(key, n, w, h, pic, o = {}) { return keep('flag' + key, () => { const out = [], W = w + 8, H = h + 16, amp = o.amp || 2.4; for (let f = 0; f < n; f++) { wipe(W * H); const a = f / n * TAU; for (let x = 0; x < w; x++) { const u = x / w, k = Math.min(1, u * 2.2), wv = S0(u * (o.wave || 6.5) - a), dy = wv * amp * k + u * (o.droop || 1.5), sl = C0(u * (o.wave || 6.5) - a) * k, hh = h * (1 - (o.taper || 0) * Math.max(0, (u - (o.from || 0)) / (1 - (o.from || 0)))); for (let y = 0; y < hh; y++) { const v = (y + 0.5) / hh; if (o.tail && u > 1 - o.tail * (1 - Math.abs(v * 2 - 1)) ) continue; if (o.rag && u > 0.93 - 0.1 * hash((v * 6 | 0) * 13 + 5)) continue; const c = pic(u, v, x, y); if (!c) continue; const t = Math.max(0, Math.min(8, Math.round(4.3 - sl * (o.fold || 2.4) - (v - 0.5) * 1.2))), Y = Math.round(6 + dy + y + (h - hh) / 2), j = Y * W + x + 3; if (Y > 0 && Y < H - 1) PC[j] = ramp(c)[t]; } } out.push(finish(W, H, o.line || '#1a1014')); } return { f: out, ax: 3, ay: 6, n }; }); }

    // ---------- an arm ----------
    // its colours by tier (as js/units/sea.js has them); pts: its spine from the root [x, y, r]; o.roll: which way its pale side looks round it (radians from you, + to the right of its way up; a number or fn(i / n)), o.cut: nothing below this y
    const ARMS = [{ c: '#94365a', u: '#dc8ea2', hi: '#ffd8e4' }, { c: '#84223e', u: '#d08496', hi: '#ffd0d8' }, { c: '#5e2876', u: '#bc8cd2', hi: '#f0d8ff', lum: '#5af0ff' }], PALE = 0.62; // (PALE: how far round its pale side reaches, radians)
    function limb(pts, tier, o = {}) { const T = ARMS[(tier || 1) - 1] || ARMS[0], n = pts.length; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of pts) { const r = p[2] * 1.3 + 2; if (p[0] - r < x0) x0 = p[0] - r; if (p[0] + r > x1) x1 = p[0] + r; if (p[1] - r < y0) y0 = p[1] - r; if (p[1] + r > y1) y1 = p[1] + r; } x0 = Math.floor(x0); y0 = Math.floor(y0); if (o.cut != null) y1 = Math.min(y1, o.cut); const W = Math.ceil(x1 - x0) + 2, H = Math.ceil(y1 - y0) + 2; if (W < 4 || H < 4 || W * H > 400000) return null; wipe(W * H);
      const C = ramp(T.c), U = ramp(T.u), HI = ramp(T.hi), SEA = ramp(o.bounce || '#3a6a86'), roll = typeof o.roll === 'function' ? o.roll : () => (o.roll == null ? 0.9 : o.roll); let w = 0; const P = [];
      for (let i = 0; i < n; i++) { const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; if (i) w += Math.hypot(p[0] - a[0], p[1] - a[1]) / Math.max(1, p[2]); P.push([p[0] - x0, p[1] - y0, p[2], w, dx / l, dy / l, i * 0.35, roll(i / (n - 1))]); }
      for (let i = 0; i < n - 1; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1e-6, R = Math.max(a[2], b[2]), xa = Math.max(1, Math.floor(Math.min(a[0], b[0]) - R)), xb = Math.min(W - 2, Math.ceil(Math.max(a[0], b[0]) + R)), ya = Math.max(1, Math.floor(Math.min(a[1], b[1]) - R)), yb = Math.min(H - 2, Math.ceil(Math.max(a[1], b[1]) + R));
        for (let y = ya; y <= yb; y++) for (let x = xa, j = y * W + xa; x <= xb; x++, j++) { const ex0 = x + 0.5 - a[0], ey0 = y + 0.5 - a[1]; let t = (ex0 * dx + ey0 * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const r = a[2] + (b[2] - a[2]) * t, ex = ex0 - dx * t, ey = ey0 - dy * t, d2 = ex * ex + ey * ey, r2 = r * r; if (d2 >= r2) continue; const z = a[6] + (b[6] - a[6]) * t + Math.sqrt(r2 - d2); if (z <= PZ[j]) continue; PZ[j] = z; { const tx = a[4] + (b[4] - a[4]) * t, ty = a[5] + (b[5] - a[5]) * t, q = (ex * -ty + ey * tx) / r, e = i > n - 4 ? (ex * tx + ey * ty) / r : 0; PQ[j] = q; PX[j] = -ty * q + tx * e; PY[j] = tx * q + ty * e; } PW[j] = a[3] + (b[3] - a[3]) * t; PR[j] = a[7] + (b[7] - a[7]) * t; PI2[j] = 1 + i; } }
      // its skin: wet leather, dappled dark along the back, a hard shine down the lit side; the pale side below with a lip along its edge, and a cold light off the water on what is turned away
      for (let j = 0, N = W * H; j < N; j++) { if (!PI2[j]) continue; const nx = PX[j], ny = PY[j], nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), lum = nx * L0 + ny * L1 + nz * L2, q = PQ[j], th = Math.asin(q > 1 ? 1 : q < -1 ? -1 : q), d = Math.abs(th - PR[j]), wv = PW[j], r = pts[PI2[j] - 1][2]; if (T.rot) { const v = T.rot(wv, th - PR[j], lum, r); if (v) { PC[j] = v; continue; } } // (the dead one of the Styx: js/sea_styx.js)
        if (d < PALE) { const t = Math.max(1, Math.min(7, (3.2 + lum * 3.6) | 0)); PC[j] = U[d > PALE - 0.13 && r > 2.6 ? Math.max(0, t - 3) : d > PALE - 0.27 && r > 4 ? Math.min(8, t + 1) : t]; continue; }
        let t = 3 + lum * 3.9; if (d < PALE + 0.2 && r > 2.6) t -= 1.4; else if (r > 2.2 && !T.rot) { const u = wv * 1.15, v = th * 1.75 + 20, iu = Math.floor(u), iv = Math.floor(v), h = hash(iu * 57 + iv * 131), a = u - iu - 0.5 + (hash(iu * 7 + iv * 31) - 0.5) * 0.4, b = v - iv - 0.5 + (hash(iu * 11 + iv * 17) - 0.5) * 0.4, s = 0.1 + h * 0.34, e = a * a + b * b; if (h > 0.3 && e < s * s) t -= e < s * s * 0.45 ? 1.5 : 0.9; else if (h < 0.12 && e < 0.03) t += 1; }
        if (lum > 0.87 && fr(wv * 0.21 + 0.15) < 0.7 && r > 1.6) { PC[j] = HI[lum > 0.95 ? 7 : 5]; continue; } if (lum < -0.46 && lum > -0.7 && r > 2) { PC[j] = SEA[1]; continue; } PC[j] = C[t < 0 ? 0 : t > 6 ? 6 : t | 0]; }
      // where it passes in front of itself
      const LN = CI('#1a0814'); for (let y = 1; y < H - 1; y++) for (let x = 1, j = y * W + 1; x < W - 1; x++, j++) { const i = PI2[j]; if (!i) continue; for (const k of [j - 1, j + 1, j - W, j + W]) { const m = PI2[k]; if (m && Math.abs(m - i) > 3 && PZ[k] > PZ[j] + 1) { PC[j] = LN; break; } } }
      // the suckers, two rows of cups on the pale side, big at the root and fine as beads at the tip: seen full on where it faces you, edge on and standing out where it turns away
      { let next = 0.3, k = 0; for (let i = 1; i < n; i++) { const a = P[i - 1], b = P[i]; while (next <= b[3]) { const t = (next - a[3]) / Math.max(1e-6, b[3] - a[3]), r = a[2] + (b[2] - a[2]) * t, two = r > 2.4, s = k++ % 2 ? 1 : -1, th = a[7] + (b[7] - a[7]) * t + s * (two ? 0.31 : 0.08); next += two ? 0.4 : 0.8; if (th > 1.72 || th < -1.72 || r < (T.rot ? 2.6 : 1)) continue;
              const sr = Math.max(0.8, r * (two ? 0.29 : 0.4)), sn = S0(th), cs = Math.max(0, C0(th)), nxx = -b[5], nyy = b[4], cx = a[0] + (b[0] - a[0]) * t + nxx * sn * r * 0.99, cy = a[1] + (b[1] - a[1]) * t + nyy * sn * r * 0.99, z = a[6] + (b[6] - a[6]) * t + r * cs, ra = sr, rb = sr * (0.42 + 0.58 * cs), off = 0.42 * sr * Math.abs(sn) * Math.sign(sn), X = cx + nxx * off, Y = cy + nyy * off;
              for (let y = Math.max(1, Math.floor(Y - sr - 1.6)); y <= Math.min(H - 2, Y + sr + 1.6); y++) for (let x = Math.max(1, Math.floor(X - sr - 1.6)); x <= Math.min(W - 2, X + sr + 1.6); x++) { const ex = x + 0.5 - X, ey = y + 0.5 - Y, da = ex * b[4] + ey * b[5], db = ex * nxx + ey * nyy, d = da * da / (ra * ra) + db * db / (rb * rb), j = y * W + x; if (PZ[j] > z + 2.5) continue;
                if (d > 1) { if (sr > 2 && PI2[j] && ex + ey > 0 && da * da / ((ra + 1) * (ra + 1)) + db * db / ((rb + 1) * (rb + 1)) < 1) PC[j] = U[1]; continue; } // (each throws a little shadow)
                const lit = (ex * L0 + ey * L1) / sr; PC[j] = d < 0.32 && cs > 0.2 && sr > 1.25 ? U[lit > 0 ? 0 : 2] : U[Math.max(3, Math.min(8, Math.round(6 + lit * 2.6)))]; if (!PI2[j]) { PI2[j] = i; PZ[j] = z; } } } } }
      if (T.lum) for (let i = 3; i < n - 2; i += 4) { const p = P[i], th = p[7] > 0 ? -0.75 : 0.75, x = Math.round(p[0] - p[5] * S0(th) * p[2]), y = Math.round(p[1] + p[4] * S0(th) * p[2]), j = y * W + x; if (x > 0 && y > 0 && x < W - 1 && y < H - 1 && PC[j]) { const on = S0((o.t || 0) * 3 - i * 0.7) > -0.2; PC[j] = CI(on ? T.lum : '#2a88a8'); if (p[2] > 4 && PC[j + 1]) PC[j + 1] = PC[j]; } }
      const c = finish(W, H, '#1a0814', o.into); return { c, x: x0, y: y0, w: W, h: H }; }

    // ---------- the ships ----------
    const line = (g, x0, y0, x1, y1, col, every = 1) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); g.fillStyle = col; for (let i = 0; i <= n; i += every) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1); };
    // our flag's sign on our mainsail (js/titleart.js G.flagMark; until 29 Dec it was a tent, the camp's old one): a blue shield hemmed in gold, the two swords crossed on it; the raiders': a shark's jaws round a harpoon.
    // (X, Y): px from where the swords cross; size 3 the large one, 2 the small
    const arms = (X, Y, size = 3) => { const x = Math.floor(X + 0.5), y = Math.floor(Y), [W, top, sq, low] = size > 2 ? [12, -11, 6, 15] : [9, -8, 4, 9], a = Math.abs(x), wide = (q) => (q < top || q > low ? -1 : q <= sq ? W : Math.round(W * Math.sqrt(Math.max(0, 1 - ((q - sq) / (low - sq + 0.6)) ** 2)))), w = Math.min(wide(y), wide(y - 1) < 0 ? W : 99); if (a > w) return null;
      const rim = (k) => a > w - k || y < top + k || a > wide(y + k); return rim(1) ? '#141c50' : rim(2) ? '#f0cc70' : (G.flagMark && G.flagMark(size, x, y)) || '#2a52d8'; };
    const jaws = (X, Y, kx = 14, ky = 11.5) => { const hy = Y + X * 0.42, hx = X - Y * 0.42; if (Math.abs(hy) < 1.1 && hx > -kx * 1.55 && hx < kx * 1.45) return '#a8262a'; if (hx >= kx * 1.2 && hx < kx * 1.75 && Math.abs(hy) < (kx * 1.75 - hx) * 0.6) return '#c8343a'; const r = Math.hypot(X / kx, Y / ky), a = Math.atan2(Y / ky, X / kx) / TAU * 11 + 20, k = 1 - Math.abs(fr(a) - 0.5) * 2; if (r > 0.84 && r < 1.1) return '#e4dcc4'; if (r <= 0.84 && r > 0.84 - 0.4 * k) return '#f4eeda'; return null; };
    const SHIP = {
      ours: { sh: (x) => -18 - 10.5 * Math.pow(Math.abs(x) / 112, 2.2) * (x < 0 ? 1.2 : 0.95), steps: [[-78, 27], [-42, 15], [54, 5], [999, 14]], L: -121, lk: 0.29, R: 112, rk: 15, wood: '#7e5230', low: '#4e4038', band: '#2f5c84', trim: '#dca63c', up: '#8a5c34', gal: 1,
        masts: [[60, -134, 2.1, 0], [7, -150, 2.5, 0], [-58, -126, 2, 0]], spar: '#8a5e36', yard: '#6e4a2a',
        sails: [{ x: 61, y: -71, w0: 25, w1: 27, h: 37, b: 7 }, { x: 61, y: -102, w0: 20, w1: 25, h: 31, b: 6 }, { x: 60, y: -124, w0: 13, w1: 19, h: 22, b: 4.5 }, { x: 8, y: -78, w0: 30, w1: 32, h: 43, b: 8.5, reef: 0.2, mark: (X, Y, u, v, px, py) => arms(px, py - 19) }, { x: 8, y: -114, w0: 24, w1: 29, h: 36, b: 7, reef: 0.24 }, { x: 8, y: -140, w0: 16, w1: 22, h: 26, b: 5 }, { x: -58, y: -88, w0: 19, w1: 21, h: 33, b: 6 }, { x: -58, y: -114, w0: 14, w1: 18, h: 26, b: 5 }], cloth: '#e8dcc0', line: '#241810' },
      pirates: { sh: (x) => -15 - 14 * Math.pow(Math.abs(x) / 100, 2.1) * (x < 0 ? 1.25 : 1.15), steps: [[-66, 21], [-36, 11], [52, 4], [999, 9]], L: -110, lk: 0.36, R: 100, rk: 20, wood: '#40343c', low: '#2c3630', band: '#5e1c20', trim: '#8a3a2c', up: '#352a34', black: 1,
        masts: [[50, -118, 2.1, -4], [-4, -134, 2.5, -6], [-60, -104, 1.9, -6]], spar: '#5a4638', yard: '#3e3028',
        sails: [{ x: 49, y: -66, w0: 24, w1: 27, h: 38, b: 8, rag: 1, holes: [[-0.5, 0.35, 3]] }, { x: 48, y: -99, w0: 18, w1: 23, h: 33, b: 6, rag: 0.7, holes: [[0.45, 0.62, 2.4]] }, { x: -5, y: -72, w0: 30, w1: 33, h: 45, b: 9, rag: 1, holes: [[0.72, 0.7, 3.2], [-0.74, 0.55, 2.6]], mark: (X, Y) => jaws(X, Y) }, { x: -7, y: -110, w0: 23, w1: 29, h: 37, b: 7, rag: 0.8, holes: [[-0.45, 0.4, 2.8]], mark: (X, Y, u, v) => (v > 0.76 && v < 0.86 ? '#7a2226' : null) }, { x: -61, y: -92, w0: 19, w1: 22, h: 40, b: 6, rag: 1, holes: [[0.3, 0.5, 2.4]] }], cloth: '#3e3746', line: '#0e0a10' },
    };
    // ---------- the hands aboard: a few small figures, set down pixel by pixel, a letter a colour ----------
    const INK = { H: '#d8dee8', h: '#a4aec0', g: '#6c7488', S: '#e8b48c', s: '#cc8c64', d: '#96583e', e: '#1a1014', a: '#4a2c20', b: '#3a2418', y: '#e8c048', w: '#a07a4a', m: '#eef2f8', n: '#98a2b4', p: '#e8dcc0', k: '#241c2a' };
    const COATS = { blue: ['#5a90c4', '#3a6a9a', '#264a72'], grey: ['#a0a8b8', '#747e90', '#4c5468'], rust: ['#b8664a', '#8e4634', '#642e28'], green: ['#6a9a58', '#48743e', '#2e502e'], plum: ['#8a4452', '#642c3c', '#421c2c'], tan: ['#a89478', '#7e6a54', '#564638'], slate: ['#647a92', '#445870', '#2c3a50'], red: ['#d8544a', '#b0343a', '#7a1e2a'], bone: ['#efe4c8', '#d0c09c', '#988668'] };
    const FIG = {
      spear: ['........m.', '..HHh...m.', '.HHhhg..n.', '.Hhhhgg.w.', '.aSsse..w.', '.aSsss..w.', '..kddk..w.', '.CCccK..w.', 'CCccccKss.', 'CccccKKSs.', 'SccccK..w.', '.CcccK..w.', '.bbybb..w.', '.CcccK..w.', '.CcccK..w.'],
      bow: ['...CC......', '..CCcc.....', '.CCcccc....', '.CaSse.....', '.CaSss...w.', '..Kddk....w', '.TTttU....n', 'TTttttUUUSn', 'TttttUtttsn', 'TttttU....n', '.bbybb....w', '.TtttU...w.', '.TtttU.....'],
      mate: ['..TTTt.....', '.TTtttU....', '.aSsse.....', '.aSsss.....', '..dddk.....', '.CCccK.....', 'CCccccCCc..', 'CccccKcccSS', 'CcccK......', 'ScccK......', '.bbybb.....', '.CcccK.....', '.CcccK.....'],
      raider: ['..TTTt.', '.TTTttU', '.UttttU', 'U.Ssse.', '.aSsss.', '.adddd.', '..aad..', '.CCccK.', 'CCccccK', 'CccccKK', 'ScccK..', '.bbybb.', '.CcccK.', '.CcccK.'],
      hat: ['..kkkkk..', '.kkgkkkk.', 'kkyyyyykk', '.aaSsse..', '.aaSsss..', '..aaaad..', '..CCccK..', '.CCccccK.', '.CccpcKK.', '.SccpcK..', '..bbybb..', '..CcccK..', '..CcccK..'],
      swing: ['...sS...', '...sS...', '..TTsS..', '.TTttUs.', '.aSsse..', '..Smmmmm', '.CCccK..', 'CCcccK..', '.CccckK.', '..bybkkk', '..kkkkkk', '..kk..kk', '..bb..bb'],
      haul0: ['.b.......S....S.', 'bb......sS...sS.', 'kkbbCCCCcs..s...', '.kkcccccKKsTTT..', '...cKKKKKSSTttU.', '..........Sse.U.'], haul1: ['...b......SS....', '..bb.....sSsS...', '.kkbCCCCcsss....', '.kkcccccKKsTTT..', '...cKKKKKSSTttU.', '..........Sse.U.'] };
    // name, its coat, its hood or kerchief; -> a picture with a dark line round it. ax, ay: its middle, its top
    const fig = (n, coat, trim, line) => keep(['fig', n, coat, trim].join(), () => { const M = FIG[n], W = Math.max(...M.map((q) => q.length)) + 2, H = M.length + 2, [c, g] = A.canvas(W, H), C = COATS[coat], T = COATS[trim] || C, P = Object.assign({ C: C[0], c: C[1], K: C[2], T: T[0], t: T[1], U: T[2] }, INK, C.ink), at = (x, y) => (M[y] && M[y][x] && M[y][x] !== '.' ? P[M[y][x]] : null); for (let y = -1; y <= M.length; y++) for (let x = -1; x < W - 1; x++) { const q = at(x, y) || (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? line || '#140c12' : null); if (q) { g.fillStyle = q; g.fillRect(x + 1, y + 1, 1, 1); } } return { c, ax: W >> 1, ay: 1 }; });
    // who stands where along the rail
    const CREW = { ours: [[-94, 'mate', 'blue', 'red'], [-72, 'spear', 'blue'], [-49, 'bow', 'green', 'tan'], [-29, 'spear', 'grey'], [-12, 'bow', 'rust', 'tan'], [22, 'spear', 'blue'], [38, 'mate', 'rust', 'blue'], [99, 'bow', 'green', 'tan']], pirates: [[-86, 'hat', 'plum'], [-71, 'raider', 'tan', 'red'], [-47, 'raider', 'slate', 'bone'], [-26, 'raider', 'plum', 'red'], [-13, 'hat', 'tan'], [14, 'raider', 'tan', 'bone'], [27, 'raider', 'slate', 'red'], [40, 'raider', 'plum', 'bone'], [88, 'hat', 'slate']] }; // (nobody stands where the foresail would hide all of him but a sliver)
    // a cutlass and the arm that shakes it, two ways: [x, y, w, h, colour] from the figure's middle and top
    const BLADE = [[[3, 5, 2, 2, 's'], [4, 3, 1, 2, 'S'], [4, 1, 2, 2, 'b'], [5, -1, 1, 2, 'm'], [6, -4, 1, 3, 'm'], [6, -1, 1, 1, 'n'], [7, -4, 1, 3, 'n'], [6, -5, 1, 1, 'm']], [[3, 6, 2, 2, 's'], [5, 4, 1, 2, 'S'], [6, 3, 2, 2, 'b'], [8, 1, 1, 2, 'm'], [9, 0, 1, 2, 'm'], [10, -1, 1, 2, 'm'], [11, -2, 1, 1, 'm'], [9, 2, 1, 1, 'n'], [10, 1, 1, 1, 'n'], [11, 0, 1, 1, 'n']]];
    const DRAKE = ['..........hh..............', '........hhGLhh............', '..........hhGLLLL.........', '...........GLLLGGLL.......', '..........gGLLeGGGGLLL....', '..........GGLGGGGGGGGGLg..', '.........gGLLGGdddGGGgdd..', '.........GGLGGd..dddd.....', '........gGLLGGd.GGGGg.....', '........GGLGGGGGggdd......', '.......gGLLGGgdd..........', '......gGGLGGgd............', '.....gGGLLGGd.............', '....gGGLLGGd..............', '...gGGLLGGd...............', '..gGGLLGGd................', '.gGGLLGGd.................', 'gGGLGGgd..................', 'GGLGGgd...................', 'GGGgdd....................', 'ggd.......................']; // her figurehead
    const BOX = { W: 330, H: 214, x: 146, y: 178 }; // the sheet a ship is painted on, and where she floats on it (amidships, at the waterline)
    function hull(kind) { return keep('hull' + kind, () => { const D = SHIP[kind], HY = 78, S = Hy.sheet({ w: BOX.W, h: HY + 17, x: BOX.x, y: HY }), step = (x) => { for (const q of D.steps) if (x < q[0]) return q[1]; return 0; }, memo = (f, k0, n) => { const a = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) a[i] = f(i / 2 + k0); return (v) => a[Math.max(0, Math.min(n * 2 - 1, Math.round((v - k0) * 2)))]; }, sheer = memo(D.sh, -170, 340), rail = memo((x) => D.sh(x) - step(x), -170, 340), stern = (y) => D.L + (y + 57) * D.lk + (y > -8 ? (y + 8) * 0.35 : 0), stem = (y) => D.R - D.rk * Math.pow(Math.max(0, (y + 44) / 44), 1.55);
      const SP = S.mat(D.spar, { tex: 'wood', u: 1.2 });
      // the bowsprit, a carved head under it
      const spr = [[stem(-30) - 20, rail(80) + 5, 2.7], [stem(-34) + 22, rail(96) - 12, 2], [stem(-34) + 52, rail(96) - 24, 1.2]]; S.part('sprit', { z: -6 }); S.tube(spr, SP, { raw: 1, mk: 0 });
      // the rudder
      S.part('rudder', { z: -4 }); S.poly([[stern(-20) - 6, -20], [stern(-20) + 6, -20], [stern(10) + 3, 13], [stern(10) - 7, 13]], S.mat(D.low, { tex: 'wood' }), { bevel: 1, mk: 0 });
      // the hull: planks that follow the sheer, wales, a painted band with the gunports; it turns away at the stem and under at the bilge
      const own = (id, c, fn) => S.mat(c, { id: kind + id, fn }), plank = (dk) => (t, u, v) => { const r = Math.floor(v / 4 + 50), f = v / 4 + 50 - r; let q = t; if (f < 0.26) q -= 2; else if (f > 0.78) q += 0.6; const L = 34, k = (u + 300 + hash(r * 13) * L) / L, e = hash(r * 7 + Math.floor(k) * 31); if (fr(k) < 0.03) q -= 2; q += (e - 0.5) * 1.3 + dk; if (D.black && e > 0.86) q += 1.6; return Math.max(0, Math.min(8, Math.round(q))); };
      const M = { wood: own('w', D.wood, plank(0)), up: own('u', D.up, plank(0.4)), low: own('l', D.low, (t, u, v) => Math.max(0, Math.min(7, Math.round(plank(-0.4)(t, u, v) - (hash(Math.floor(u / 3) + Math.floor(v / 2) * 57) < 0.16 ? -1.4 : 0))))), band: own('b', D.band, (t) => Math.max(1, Math.min(7, t))), trim: own('t', D.trim, (t, u) => Math.max(2, Math.min(8, t + (Math.floor(u) % 6 ? 0 : -1)))), cap: own('c', D.black ? D.spar : D.trim, (t) => t) }, I = {}; for (const k in M) I[k] = S.raw.mi(M[k]);
      const sternA = memo(stern, -80, 100), stemA = memo(stem, -80, 100); S.part('hull', { z: 0 }); S.form(0, 10, BOX.W, HY + 16, (x, y, o) => { const X = x - BOX.x, Y = y - HY; if (Y > 14) return false; const tp = rail(X); if (Y < tp) return false; const a = sternA(Y), b = stemA(Y); if (X < a || X > b) return false; const s = Y - sheer(X), bw = clamp((X - (b - 52)) / 52, 0, 1), sn = clamp((a + 15 - X) / 15, 0, 1); let nx = 0.92 * Math.pow(bw, 1.8) - 0.62 * sn * sn, ny; if (s < -6) ny = -0.3 + (Y - tp < 1.7 ? -0.5 : 0); else if (s < -5) ny = -0.75; else if (s < 3) ny = -0.12; else if (s < 4.2) ny = -0.75; else if (s < 7) ny = 0.02; else if (s < 8.2) ny = 0.75; else ny = Math.min(0.78, 0.16 + (s - 8) * 0.03); if (Y - tp < 1.7) ny = -0.7; const l = Math.hypot(nx, ny); if (l > 0.96) { nx *= 0.96 / l; ny *= 0.96 / l; } o[0] = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * 10 - bw * bw * 8; o[1] = nx; o[2] = ny; o[3] = X; o[4] = s; return true; }, M.wood, { mk: 0, pick: (u, s) => { const Y = s + sheer(u), tp = rail(u); if (Y - tp < 1.7) return I.cap; if (s >= 3 && s < 4.2) return I.trim; if (s >= -6 && s < -5) return I.trim; if (s >= -5 && s < 3) return I.band; if (s < -6) return I.up; if (Y > 3) return I.low; return I.wood; } });
      // posts along the open rail of the waist, the quarterdeck's panels with their pilasters
      S.part('trim', { z: 2, kin: 'hull' }); for (let x = -112; x < 104; x += 9) { const st = step(x); if (st > 9 && x > stern(rail(x)) + 3 && x < stem(rail(x)) - 4) S.rect(x, rail(x) + 2, 1.2, st - 9, M.trim, { on: 1, mk: 0 }); }
      // gunports: lids up, muzzles run out
      const ports = []; for (let x = -68; x < 78; x += 18) { const y = D.sh(x) - 3.6; ports.push([x, y]); S.rect(x - 4, y - 0.6, 8, 5.6, '#120a0c', { on: 1, mk: 0 }); S.poly([[x - 5, y - 3.6], [x + 5, y - 3.6], [x + 4, y - 0.4], [x - 4, y - 0.4]], M[D.black ? 'band' : 'trim'], { on: 1, mk: 0, n: [0, -0.7] }); S.ball(x + 0.4, y + 2.6, 2.2, 2, 0, S.mat('#50505e', { tex: 'metal' }), { on: 1, mk: 0 }); S.dot(x + 0.5, y + 2.6, '#0c0a10'); }
      // the stern gallery: lit windows between gilt frames; on the raiders' a red glow behind the bars
      { const y = rail(-96) + 8.5, wn = D.black ? D.win || ['#e0522a', '#8a1c14'] : ['#ffd46a', '#e08a2c']; for (let i = 0; i < 4; i++) { const x = -109 + i * 8; if (x < stern(y) + 3) continue; S.rect(x - 1, y - 1.5, 7, 9, M.trim, { on: 1, mk: 0 }); for (let b = 0; b < 6; b++) for (let a = 0; a < 5; a++) S.dot(x + a, y + b - 0.5, a === 2 || b === 3 ? (D.black ? '#1a0c0c' : '#7a4a1c') : wn[a + b > 5 ? 1 : 0]); } S.rect(stern(y + 9) + 2, y + 8.6, -79 - stern(y + 9) - 2, 1.4, M.trim, { on: 1, mk: 0 }); }
      // channels where the shrouds come down
      for (const [x] of D.masts) S.rect(x - 16, D.sh(x) - 7.4, 25, 2, S.mat(D.yard, { tex: 'wood' }), { on: 1, mk: 0, z: 1 });
      if (D.black) { // a ram shod with iron under the bow, horns along the rail, chains
        S.part('ram', { z: 3, kin: 'hull' }); S.tube([[stem(-12) - 20, -11, 5], [stem(-11) - 3, -11, 5.4], [stem(-10) + 9, -12, 3], [stem(-10) + 24, -15, 0.7]], S.mat('#5c5c6a', { tex: 'metal' }), { mk: 0 }); for (const d of [-14, -7, 0]) S.rect(stem(-11) + d, -16, 1.6, 10, '#2c2a34', { on: 1, mk: 0 }); for (let x = -102; x < 92; x += 11) { const y = rail(x) + 0.6; if (Math.abs(x - 7) < 5 || x < stern(y) + 3) continue; S.tube([[x, y, 1.5], [x + 1.5, y - 4, 1], [x + 4, y - 7, 0.5]], S.mat('#cfc4ac', { tex: 'bone' }), { mk: 0 }); }
      } else { // the beakhead: a knee of oak before her stem, that carries the drake (below); it lies behind her planks
        const at = (y, d) => [stem(y) + d, y]; S.part('knee', { z: -16 }); S.poly([at(-3, -3), at(-10, 2), at(-17, 3), at(-24, 7), at(-31, 9), at(-35, 6), at(-38, 1), at(-40, -5)], S.mat(D.wood, { tex: 'wood' }), { bevel: 1, mk: 0 }); }
      // the lantern on the taffrail
      const lx = D.L + 6, ly = rail(-104) - 7; S.part('lamp', { z: 4 }); S.tube([[lx, ly + 8, 1], [lx, ly + 3, 1]], D.yard, { mk: 0 }); S.rect(lx - 2.5, ly - 3, 5.4, 6, D.black ? D.fire || '#ff6a3a' : '#ffd66a', { mk: 0, spec: 0 }); S.rect(lx - 3, ly - 4.4, 6.4, 1.6, M.cap, { mk: 0 }); S.rect(lx - 3, ly + 2.4, 6.4, 1.6, M.cap, { mk: 0 }); S.glow(lx, ly, 11, D.black ? D.fire || '#ff5a30' : '#ffc860', 0.3); if (D.more) D.more(S, { rail, sheer, stern, stem, HY, BOX }); // (the wreck of the Styx: js/sea_styxship.js)
      const F = S.done({ line: D.line }), [back, b0] = A.canvas(BOX.W, BOX.H), [c, g1] = A.canvas(BOX.W, BOX.H); let g = b0; g.save(); g.translate(BOX.x, BOX.y);
      // masts stepped behind the bulwark, round and lit from the left; the tops (the crew stands between this sheet and the next)
      const css = (v) => '#' + [v & 255, (v >> 8) & 255, (v >> 16) & 255].map((n) => n.toString(16).padStart(2, '0')).join(''), RC = Array.from(ramp(D.spar), css), YC = Array.from(ramp(D.yard), css), bar = (x, y, w, h, q) => { g.fillStyle = D.line; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = q[4]; g.fillRect(x, y, w, h); g.fillStyle = q[7]; g.fillRect(x, y, w, 1); g.fillStyle = q[1]; g.fillRect(x, y + h - 1, w, 1); };
      for (const [mx, top, r, rk] of D.masts) for (let y = Math.round(top); y < -14; y++) { const k = (y + 14) / (top + 14), w = Math.max(2, Math.round((r + 0.5 - r * 0.5 * k) * 2)), x = Math.round(mx + rk * k - w / 2); g.fillStyle = D.line; g.fillRect(x - 1, y, w + 2, 1); for (let a = 0; a < w; a++) { const b = (a + 0.5) / w; g.fillStyle = RC[(b < 0.2 ? 5 : b < 0.5 ? 6 : b < 0.75 ? 4 : 2) - (y % 23 === 0 ? 2 : 0)]; g.fillRect(x + a, y, 1, 1); } if (y === Math.round(top)) { g.fillStyle = D.line; g.fillRect(x, y - 1, w, 1); } }
      for (const [mx, top, , rk] of D.masts.slice(0, 2)) { const y = Math.round(top * 0.735), X = Math.round(mx + rk * 0.66); bar(X - 5, y, 11, 3, YC); bar(X - 7, y - 3, 15, 2, RC); }
      g.restore(); g = g1; g.drawImage(F.c, BOX.x - F.ax, BOX.y - F.ay);
      // the standing rigging: shrouds with their ratlines, stays from mast to mast
      g.save(); g.translate(BOX.x, BOX.y); const rp = D.black ? '#1c1418' : '#2e2014'; D.masts.forEach(([x, top, , rk], i) => { const ty = top * 0.735, tx = x + rk * 0.66, by = D.sh(x) - 8, W = [[-15, 0], [-9, 0], [-3, 0], [3, 0], [8, 0]]; for (const [dx] of W) line(g, tx + dx * 0.12, ty, x + dx, by, rp); for (let y = by - 5; y > ty + 8; y -= 5) { const k = (y - ty) / (by - ty); line(g, tx + (x - 15 - tx) * k, y, tx + (x + 8 - tx) * k, y, rp); } line(g, x + rk, top + 3, tx - 5, ty, rp); line(g, x + rk, top + 3, tx + 5, ty, rp); if (i) { const p = D.masts[i - 1]; line(g, x + rk + 1, top + 5, p[0] + p[3], p[1] + 12, rp); line(g, tx + 2, ty + 2, p[0] + 2, D.sh(p[0]) - 14, rp); } }); const z = D.masts[2]; line(g, z[0] + z[3], z[1] + 5, D.L + 8, rail(-100) - 1, rp);
      // a gilded drake looks out ahead from the knee of her stem: under the bowsprit, clear of it, and before her planks, not on them (user, 29 Dec: "clean up the front so nothing is overlapping or clipping weird")
      if (!D.black) { const M = DRAKE, P = { h: '#c88a2c', L: '#ffe9a4', G: '#e8b448', g: '#b87c26', d: '#7c4c1a', e: '#2a1408' }, at = (x, y) => (M[y] && M[y][x] && M[y][x] !== '.' ? P[M[y][x]] : null); for (let y = -1; y <= M.length; y++) for (let x = -1; x < 27; x++) { const q = at(x, y) || (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? D.line : null); if (q) { g.fillStyle = q; g.fillRect(105 + x, -37 + y, 1, 1); } } }
      // the stays from the foremast down to the bowsprit (behind the sails, as all her stays), and the lashing that holds it to her stem
      { const [fx, ft, , fk] = D.masts[0], on = (u) => { const [a, b] = u < 0.6 ? [spr[0], spr[1]] : [spr[1], spr[2]], k = u < 0.6 ? u / 0.6 : (u - 0.6) / 0.4; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - (a[2] + (b[2] - a[2]) * k)]; }; for (const [x, y, u] of [[fx + fk + 1, ft + 5, 0.97], [fx + fk * 0.66 + 2, ft * 0.735 + 2, 0.66]]) { const [X, Y] = on(u); line(g, x, y, X, Y, rp); g.fillStyle = rp; g.fillRect(Math.round(X) - 1, Math.round(Y), 3, 2); } }
      if (D.over) D.over(g, b0, { rail, sheer, stern, stem, line }); g.restore();
      return { c, back, D, rail, stern, stem, ports, lamp: [lx, ly], jack: [D.masts[1][0] + D.masts[1][3], D.masts[1][1]], fore: [D.masts[0][0] + D.masts[0][3], D.masts[0][1]], aft: [D.L + 12, rail(-110) - 4] }; }); }
    // each sail with its yard, a loop of NS pictures
    const NS = () => (G.LOW ? 6 : 10);
    function sailPic(kind, k, i) { const n = NS(), f = ((i % n) + n) % n; return keep('sail' + kind + n + '_' + k + '_' + f, () => { const D = SHIP[kind], q = Object.assign({ tilt: -0.045, col: D.cloth, ph: 0, id: k + 1 }, D.sails[k]), wm = Math.max(q.w0, q.w1), W = Math.ceil(wm * 2 + q.b + 16), H = Math.ceil(q.h + 16), ox = Math.ceil(wm + 7) - q.x, oy = 8 - q.y; wipe(W * H); sail(W, H, ox, oy, q, f / n * TAU); yard(W, H, ox, oy, q, D.yard); return { c: finish(W, H, D.line), x: -ox, y: -oy }; }); }
    const frames = () => (G.LOW ? 12 : 24); // (the pictures of a loop on her deck)
    // what flies over us is our flag (user, 29 Dec: "Ensure our pirate ship flies our flag, not the tent flag"): its cloth from js/titleart.js, as worn as at the camp (js/story.js wear), long and narrow at the masthead; the raiders' jaws
    const wear = () => (G.Story ? G.Story.wear() : 0), colours = (key, n, w, h, size, o) => { const k = wear(); let c = null; return flag(key + k, n, w, h, (u, v, x, y) => (c || (c = G.flagCloth(w, h, size, { tail: o.tail, at: o.at, wear: k })))(x, Math.min(h - 1, Math.floor(v * h))), { fold: 1.8, taper: o.taper, from: o.from, amp: o.amp, wave: o.wave, droop: o.droop, line: '#120a12' }); };
    const FLAGS = { ours: () => colours('pen', 10, 46, 11, 1, { tail: 0.28, at: 0.2, taper: 0.4, from: 0.36, amp: 3, wave: 8 }), ens: () => colours('ens', 10, 27, 17, 2, { at: 0.37, amp: 2.2 }), deck: () => colours('ensDeck', frames(), 38, 23, 3, { at: 0.36, amp: 2.7, wave: 7.2, droop: 3 }), pirates: () => flag('jaw', 10, 30, 19, (u, v, x, y) => (jaws(x - 14, y - 9, 8, 6.4) || '#2e2834'), { rag: 1, amp: 2.8, line: '#0a080c' }) };
    const pen = (g, F, i, x, y, k = 1) => { const f = F.f[((i % F.n) + F.n) % F.n]; if (k < 0) { g.save(); g.translate(Math.round(x), 0); g.scale(-1, 1); g.drawImage(f, -F.ax, Math.round(y) - F.ay); g.restore(); } else g.drawImage(f, Math.round(x) - F.ax, Math.round(y) - F.ay); };
    // her whole picture at a moment, on one sheet kept for her: hull, sails, flags. t: seconds
    // the crew at her rail: ours lean out and look, the raiders jeer and shake their blades
    function crew(g, kind, q, f) { CREW[kind].forEach(([x, n, coat, trim], i) => { const p = fig(n, coat, trim, q.D.line), b = kind === 'ours' ? (Math.floor(f / 9 + i * 1.7) % 5 === 0 ? 1 : 0) : Math.floor(f / 2 + i * 1.3) % 2, X = BOX.x + x + (kind === 'ours' && Math.floor(f / 23 + i * 0.6) % 4 === 0 ? 1 : 0), Y = BOX.y + Math.round(q.rail(x)) - (n === 'spear' ? 12 : 11) + b; if (kind !== 'ours' && n === 'raider') { const B = BLADE[Math.floor(f / 2 + i * 1.3) % 2]; g.fillStyle = q.D.line; for (const [a, c, w, h] of B) g.fillRect(X + a - 1, Y + c - 1, w + 2, h + 2); for (const [a, c, w, h, k] of B) { g.fillStyle = INK[k]; g.fillRect(X + a, Y + c, w, h); } } g.drawImage(p.c, X - p.ax, Y - p.ay); }); }
    const SH = {}; function ship(kind, t, o = {}) { const q = hull(kind), still = !ready(kind), Q = SH[kind] || (SH[kind] = {}); if (!Q.c) [Q.c, Q.g] = A.canvas(BOX.W, BOX.H); const g = Q.g, n = NS(), f = Math.floor(t * (o.fps || 8)); if (Q.f === f && Q.lk === o.look) return Q.c; Q.f = f; Q.lk = o.look; g.clearRect(0, 0, BOX.W, BOX.H); g.drawImage(q.back, 0, 0); crew(g, kind, q, f); g.drawImage(q.c, 0, 0); q.D.sails.forEach((e, k) => { const p = sailPic(kind, k, still ? 0 : Math.floor(f * n / 16) + k * 3); g.drawImage(p.c, BOX.x + p.x, BOX.y + p.y); });
      const X = BOX.x, Y = BOX.y; if (kind === 'ours') { pen(g, FLAGS.ours(), f, X + q.jack[0], Y + q.jack[1] - 1); line(g, X + q.aft[0], Y + q.aft[1] - 24, X + q.aft[0], Y + q.aft[1] + 4, '#4a3018'); pen(g, FLAGS.ens(), f + 3, X + q.aft[0] + 1, Y + q.aft[1] - 23); } else pen(g, (FLAGS[kind] || FLAGS.pirates)(), f, X + q.jack[0] + 1, Y + q.jack[1] - 5); if (o.tint) o.tint(g, BOX.W, BOX.H); return Q.c; }
    // what must be painted before her sails move, one sail at a time: more(kinds, ms) paints for about that long, false when all is there
    const OK = {}; function ready(kind) { const n = NS(), id = kind + n; if (OK[id] && KEEP.has(OK[id])) return true; for (let k = SHIP[kind].sails.length - 1; k >= 0; k--) for (let i = n - 1; i >= 0; i--) if (!KEEP.has('sail' + kind + n + '_' + k + '_' + i)) return false; OK[id] = 'sail' + kind + n + '_0_0'; return true; }
    function more(kinds, ms = 3) { const n = NS(), t0 = performance.now(); for (const kind of kinds) { if (ready(kind)) continue; if (!KEEP.has('hull' + kind)) { hull(kind); return true; } for (let i = 0; i < n; i++) for (let k = 0; k < SHIP[kind].sails.length; k++) if (!KEEP.has('sail' + kind + n + '_' + k + '_' + i)) { sailPic(kind, k, i); if (performance.now() - t0 > ms) return true; } } return false; }

    // all of that as a list of small jobs, for a scene that opens (js/ui.js making(): they run while the screen is black)
    const jobs = (kinds) => { const L = []; for (const kind of kinds) { L.push(() => hull(kind), () => crew(A.canvas(BOX.W, BOX.H)[1], kind, hull(kind), 0), () => (kind === 'ours' ? [FLAGS.ours(), FLAGS.ens()] : (FLAGS[kind] || FLAGS.pirates)())); for (let k = 0; k < SHIP[kind].sails.length; k++) L.push(() => { for (let i = 0; i < NS(); i++) sailPic(kind, k, i); }); } return L; };

    // ---------- how she rides: drawn pitched by whole pixels (columns up and down, rows to and fro), so her lines stay clean ----------
    let TC = null, TG = null; function ride(g, c, ox, oy, x, y, p) { const W = c.width, H = c.height, m = 16; if (!TC || TC.width < W || TC.height < H + m * 2) [TC, TG] = A.canvas(W, H + m * 2); x = Math.round(x); y = Math.round(y); if (Math.abs(p) * W < 1.5) { g.drawImage(c, x - ox, y - oy); return; }
      TG.clearRect(0, 0, TC.width, TC.height); for (let a = 0; a < W;) { const d = Math.round(-(a - ox) * p); let b = a + 1; while (b < W && Math.round(-(b - ox) * p) === d) b++; TG.drawImage(c, a, 0, b - a, H, a, m + d, b - a, H); a = b; }
      const HH = H + m * 2; for (let a = 0; a < HH;) { const d = Math.round((a - m - oy) * p); let b = a + 1; while (b < HH && Math.round((b - m - oy) * p) === d) b++; g.drawImage(TC, 0, a, W, b - a, x - ox + d, y - oy - m + a, W, b - a); a = b; } }
    // The same, clean at any angle (user, 26 Dec: "weird, pulsating lines around the boat as the travel scene plays ... its got a wierd wave over the boat every now and again"): by whole pixels, the four or five places where the
    // columns step ran through her from end to end with every nod, like a wave. So she is not drawn into the small picture any more, but between two layers of it, straight onto the screen: her own pixels made large (K times), and
    // then turned as one piece, her edges smooth. wet: the line the water stands at: no more of her is drawn below it (her keel showed through and under the foam). layer: what has been painted so far goes onto the screen, and the small picture is empty again
    const HI = {}, afloat = (c, kind, t, x, y, p, w, h, wet) => { const src = ship(kind, t), f = SH[kind], m = c.getTransform ? c.getTransform() : null, K = G.LOW ? 2 : clamp(Math.ceil(m ? Math.hypot(m.a, m.b) : 3), 2, 4), H = HI[kind] && HI[kind].K === K ? HI[kind] : (HI[kind] = { K, f: null, cg: A.canvas(BOX.W * K, BOX.H * K) }), [hc, hg] = H.cg;
      if (H.f !== f.f || H.lk !== f.lk) { H.f = f.f; H.lk = f.lk; hg.imageSmoothingEnabled = false; hg.clearRect(0, 0, hc.width, hc.height); hg.drawImage(src, 0, 0, hc.width, hc.height); }
      c.save(); c.scale(G.W / w, G.H / h); if (wet != null) { c.beginPath(); c.rect(0, -20, w, wet + 20); c.clip(); } c.translate(x, y); c.rotate(-p); c.imageSmoothingEnabled = true; c.drawImage(hc, -BOX.x, -BOX.y, BOX.W, BOX.H); c.restore(); }, layer = (c, lc, g, w, h) => { c.save(); c.imageSmoothingEnabled = false; c.drawImage(lc, 0, 0, w, h, 0, 0, G.W, G.H); c.restore(); g.clearRect(0, 0, w, h); };
    if (G.Mem && G.Mem.add) G.Mem.add(() => { for (const k in HI) delete HI[k]; });
    // her likeness in the water: dark, upside down, broken into rows that slide on the swell
    function mirror(kind, col) { return keep('mir' + kind + col, () => { const q = hull(kind), h = 78, [c, g] = A.canvas(BOX.W, h); g.imageSmoothingEnabled = false; g.save(); g.scale(1, -0.48); g.drawImage(q.back, 0, -(BOX.y + 2)); g.drawImage(q.c, 0, -(BOX.y + 2)); q.D.sails.forEach((e, k) => { const p = sailPic(kind, k, 0); g.drawImage(p.c, BOX.x + p.x, p.y - 2); }); g.restore(); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, BOX.W, h); g.globalCompositeOperation = 'destination-out'; for (let y = 5; y < h; y++) for (let x = 0; x < BOX.W; x += 5) if (hash(y * 91 + (x >> 2) * 7) < (y - 4) / h * 0.8) g.fillRect(x, y, 5 + (hash(x + y) * 6 | 0), 1); return c; }); }
    const reflect = (g, kind, x, y, t, col) => { const c = mirror(kind, col); x = Math.round(x) - BOX.x; y = Math.round(y); for (let a = 0; a < c.height; a += 3) g.drawImage(c, 0, a, BOX.W, 3, x + Math.round(S0(a * 0.33 + t * 2.1) * (1 + a * 0.07)), y + a, BOX.W, 3); };

    // ---------- white water: torn sheets of it, three tones, painted a column at a time, never round ----------
    const puff = (r, cols) => keep('puff' + r + cols[0] + cols[1], () => { const n = r * 2 + 1, [c, g] = A.canvas(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = x - r, b = y - r, d = a * a + b * b; if (d > r * r + r * 0.6) continue; const l = (-a * 0.5 - b * 0.85) / (r || 1); g.fillStyle = cols[l > 0.12 ? 0 : l > -0.45 ? 1 : 2]; g.fillRect(x, y, 1, 1); } return c; });
    const foam = (g, x, y, r, cols) => { r = Math.max(0, Math.round(r)); const c = puff(r, cols); g.drawImage(c, Math.round(x) - r, Math.round(y) - r); }; // (smoke)
    // a sheet of it, x0..x1 along the water: top(x) how high it stands there, run: how fast its tears slide along; drawn from the crest down: white, then two bluer tones where it thins out
    function sheet(g, x0, x1, y, top, run, cols, seed = 0, whole) { const R = [[], [], []]; x0 = Math.round(x0); x1 = Math.round(x1); y = Math.round(y); for (let x = x0; x < x1; x++) { const h0 = top(x); if (h0 <= 0.3) continue; const u = x - run, n = hash(Math.floor(u / 3) + seed * 77) * 0.6 + hash(Math.floor(u / 7) + seed * 31 + 900) * 0.4, h = Math.max(1, Math.round(h0 * (0.62 + n * 0.62))), w = Math.max(1, Math.round(h * (0.34 + hash(Math.floor(u / 2) + 57) * 0.3))), m = Math.max(0, Math.round(h * 0.72) - w); R[0].push(x, y - h, w); if (m > 0) R[1].push(x, y - h + w, m); if (h - w - m > 0 && (whole || hash(Math.floor(u / 2) * 7 + 3) < 0.75)) R[2].push(x, y - h + w + m, h - w - m); }
      for (let k = 2; k >= 0; k--) { g.fillStyle = cols[k]; const q = R[k]; for (let i = 0; i < q.length;) { let n = 3; while (i + n < q.length && q[i + n] === q[i + n - 3] + 1 && q[i + n + 1] === q[i + 1] && q[i + n + 2] === q[i + 2]) n += 3; g.fillRect(q[i], q[i + 1], n / 3, q[i + 2]); i += n; } } }
    // drops thrown from (x, y): n of them, each on its own arc; age s
    const drop = (g, X, Y, vx, vy, big, cols, i) => { g.fillStyle = cols[i % 3 === 0 ? 1 : 0]; const l = big ? 2 : 1; g.fillRect(Math.round(X), Math.round(Y), l, l); if (big) { g.fillStyle = cols[1]; g.fillRect(Math.round(X - vx * 0.02), Math.round(Y - vy * 0.02), 1, 1); } };
    // the wave at her stem and the water torn along her side: it stands up white under the bow, curls over and runs aft. hard: how hard she strikes it (0..1.5)
    function bow(g, x, y, t, len, hard, cols, dir = 1) { hard = Math.max(0.15, hard); const H0 = 6 + hard * 9, at = (X) => { const d = (x - X) * dir; if (d < 0) { const k = 1 + d / 9; return k <= 0 ? 0 : H0 * 0.8 * k * k; } const u = d / len; if (u > 1) return 0; return H0 * Math.exp(-u * 9) + (2.2 + hard * 2.2) * Math.exp(-u * 1.5) * (0.5 + 0.5 * S0(d * 0.12 - t * 5.2)) * (1 - u * u) + (u < 0.92 ? 0.8 : 0); };
      if (dir > 0) sheet(g, x - len, x + 9, y + 3, at, -t * 46, cols, 1, 1); else sheet(g, x - 9, x + len, y + 3, at, t * 46, cols, 1, 1);
      const n = hard > 0.7 ? 16 : hard > 0.35 ? 10 : 5; for (let i = 0; i < n; i++) { const T = t * (1.15 + hash(i * 5) * 0.4) + hash(i * 17), p = fr(T), k = Math.floor(T), vx = 8 - hash(i * 19 + k) * 34, vy = -(22 + hash(i * 23 + k * 3) * 26) * (0.55 + hard * 0.55), q = p * 1.05; const Y = y - H0 * 0.6 + vy * q + 52 * q * q; if (Y < y + 2) drop(g, x + dir * (2 + vx * q), Y, dir * vx, vy + 104 * q, i % 4 === 0, cols, i); } }
    // the water churned white behind her: two lines of it drawing apart, and between them long torn streaks that are left behind
    function wake(g, x, y, t, len, cols, dir = 1) { for (let i = 0; i < 54; i++) { const T = t * 0.42 + i / 54, p = fr(T), k = Math.floor(T), e = i % 3, s = i % 2 ? 1 : -1, X = x - dir * p * len, Y = y + (e === 2 ? (hash(i * 31 + k * 7) - 0.5) * (3 + p * 12) : s * (1 + p * 9)) + 1, w = Math.max(1, Math.round((7 + hash(i * 11 + k) * 10) * (1 - p * 0.7))); if (hash(i * 5 + k * 3) < p * 0.7) continue; g.fillStyle = cols[p < 0.3 ? 0 : p < 0.62 ? 1 : 2]; g.fillRect(Math.round(X - (dir > 0 ? 0 : w)), Math.round(Y), w, p < 0.12 ? 2 : 1); if (p < 0.45) { g.fillStyle = cols[1]; g.fillRect(Math.round(X - (dir > 0 ? 0 : w)) + 2, Math.round(Y) + (p < 0.12 ? 2 : 1), w >> 1, 1); } }
      sheet(g, dir > 0 ? x - 26 : x, dir > 0 ? x + 4 : x + 26, y + 3, (X) => 5.5 * Math.pow(Math.max(0, 1 - Math.abs(x - X) / 27), 1.4), -dir * t * 40, cols, 5); }
    // water parted round something that stands in it, w: half as wide as it is: a white lip that rides up its front, broken and always moving, and a ring that spreads from it
    function froth(g, x, y, w, t, cols, k = 1) { const W = w + 5; sheet(g, x - W, x + W, y + 1, (X) => { const u = (X - x) / W, e = 1 - u * u; return e <= 0 ? 0 : (1 + 2.4 * k * (0.6 + 0.4 * S0(X * 0.5 + t * 5)) * (0.35 + Math.abs(u))) * Math.min(1, e * 3); }, Math.sin(t * 1.4) * 9, cols, 9);
      for (let j = 0; j < 2; j++) { const p = fr(t * 0.55 + j / 2), rx = W * (1 + p * 0.8), ry = 1.5 + rx * 0.16; g.fillStyle = cols[p < 0.4 ? 1 : 2]; for (let i = 0; i < 11; i++) { const a = PI * (0.06 + 0.88 * i / 10); if (hash(i * 7 + Math.floor(t * 0.55 + j / 2) * 13) < 0.25 + p * 0.5) continue; const X = x + C0(a) * rx, l = Math.round(2 + S0(a) * 5); g.fillRect(Math.round(X - l / 2), Math.round(y + S0(a) * ry + 1), l, 1); } } }
    // a splash thrown up at (x, y), age s (seconds): fingers of water that shoot up, lean out, thin and fall as drops
    function crown(g, x, y, s, size, cols) { if (s < 0 || s > 1.1) return; const n = 13; for (let i = 0; i < n; i++) { const f = (i + 0.5) / n * 2 - 1, v = size * (6.6 + hash(i * 7) * 4.6) * (1 - 0.5 * f * f), vx = f * size * (4.4 + hash(i * 5) * 2.6), G9 = size * 32, at = (q) => [x + f * size * 0.7 + vx * q, y - v * 1.6 * q + G9 * q * q * 0.5 * 1.15], L = Math.max(0, 0.15 * (1 - s * 0.6)), a = Math.max(0, s - L), m = 9, th = size * 0.36 * (1 - s / 0.85); for (let j = 0; j <= m; j++) { const q = a + (s - a) * j / m, p = at(q); if (p[1] > y + 1) continue; const w = Math.max(1, Math.round(th * (0.5 + 0.5 * j / m) * (0.7 + hash(i * 3) * 0.6))); if (th < 0.7 && j < m && (j + i) % 3) continue; g.fillStyle = cols[j > 5 ? 0 : j > 2 ? 1 : 2]; g.fillRect(Math.round(p[0] - w / 2), Math.round(p[1] - w / 2), w, w + (s < 0.35 ? 1 : 0)); }
          const p = at(s * 1.12 + 0.03); if (p[1] < y) drop(g, p[0], p[1], vx, 0, i % 3 === 0, cols, i); }
      if (s < 0.6) sheet(g, x - size * (1.2 + s * 1.6), x + size * (1.2 + s * 1.6), y + 2, (X) => { const u = (X - x) / (size * (1.2 + s * 1.6)); return size * 0.7 * (1 - s / 0.6) * Math.max(0, 1 - u * u); }, s * 20, cols, 3); }
    // drops that fall from something wet: P its spine, y0: the water. wet: how much runs off it
    function drip(g, P, t, wet, y0, cols, ox = 0, oy = 0) { for (let i = 0, n = Math.round(10 * wet); i < n; i++) { const T = t * (0.9 + hash(i * 3) * 0.5) + hash(i * 13), q = fr(T), k = Math.floor(T), p = P[Math.min(P.length - 1, 4 + Math.floor(hash(i * 29 + k * 11) * (P.length - 4)))], Y = oy + p[1] + p[2] * 0.7 + 92 * q * q; if (Y > y0) continue; g.fillStyle = cols[i % 2]; g.fillRect(Math.round(ox + p[0] + (hash(i * 7 + k) - 0.5) * p[2]), Math.round(Y), 1, q > 0.35 ? 3 : 2); } }

    // ---------- the swell: rows of waves behind one another, each a strip that repeats, painted once ----------
    const TILE = 512; function strip(i, n, base, top, dark, white, amp, h, seed) { return keep(['strip', i, n, base, top, white, amp.toFixed(1), h].join(), () => { const [c, g] = A.canvas(TILE, h), im = g.createImageData(TILE, h), O = new Uint32Array(im.data.buffer), d = i / Math.max(1, n - 1), B = CI(base), LI = CI(Hy.mix(base, top, 0.4)), L2c = CI(Hy.mix(base, top, 0.75)), DK = CI(Hy.mix(base, dark, 0.55)), F = CI(white), K = [Math.round(3 + (1 - d) * 11) + i % 2, Math.round(5 + (1 - d) * 19), Math.round(11 + (1 - d) * 28)], ph = [0, 1, 2].map((k) => hash(seed + i * 31 + k * 7) * TAU), Y = new Float32Array(TILE + 1);
      for (let x = 0; x <= TILE; x++) { const a = x / TILE * TAU, s = S0(a * K[0] + ph[0] + 0.5 * S0(a * 2 + ph[2])) * 0.55 + S0(a * K[1] + ph[1]) * 0.3 + S0(a * K[2] + ph[2]) * 0.15, q = Math.pow((s + 1) / 2, 1.9) * (0.72 + 0.28 * S0(a + ph[1]) + 0.12 * S0(a * 3 + ph[0])); Y[x] = amp * 2 * (1 - q) + 1; }
      // each face takes the light by how it leans: a bright one tapering up to the crest on the left of every wave, a dark hollow tapering down on its right, white only where one breaks
      const sl = new Float32Array(TILE); let mx = 0.05; for (let x = 0; x < TILE; x++) { sl[x] = Y[(x + TILE - 3) % TILE] - Y[(x + 3) % TILE]; mx = Math.max(mx, Math.abs(sl[x])); }
      for (let x = 0; x < TILE; x++) { const y0 = Math.round(Y[x]), k = sl[x] / mx, lit = Math.max(0, k), dim = Math.max(0, -k), a = Math.round(lit * (1.2 + amp * 1.5)), b = Math.round(dim * (1.4 + amp * 1.7)), top = Y[x] < 1 + amp * 0.62, br = top && hash(seed + i * 5 + Math.floor(x / 37)) < 0.62;
        for (let y = y0; y < h; y++) { const e = y - y0; let v = B; if (e === 0) v = br ? F : lit > 0.1 ? L2c : LI; else if (e <= a) v = e <= a * 0.45 ? L2c : LI; else if (e > 0 && e <= b) v = DK; O[y * TILE + x] = v; }
        if (br && amp > 1.4) for (let e = 1, m = 1 + Math.round(amp * 0.5 * (1 - (Y[x] - 1) / (amp * 0.62))); e <= m; e++) if (hash(x * 3 + e * 57 + i) < 0.75 - e * 0.13) O[(y0 + e) * TILE + x] = F; }
      // long slack ripples on the backs of the waves: a light one, its shadow under it, each drawn out thin at its ends
      for (let k = 0, m = Math.round(20 + 22 * (1 - d)); k < m; k++) { const x0 = hash(seed + k * 13 + i * 101) * TILE | 0, l = 5 + (hash(k * 7 + i) * (6 + d * 24) | 0), e = Math.round(amp * 1.6 + 3 + hash(k * 5 + i * 3) * (h - amp * 2)), dk = hash(k * 3 + i * 7) < 0.45; for (let j = 0; j < l; j++) { const X = (x0 + j) % TILE, u = Math.abs(j / l * 2 - 1), y = Math.round(Y[X] * 0.55) + e; if (y >= h - 1) continue; O[y * TILE + X] = dk ? DK : LI; if (d > 0.45 && u < 0.6) O[(y + 1) * TILE + X] = dk ? DK : j / l < 0.5 ? LI : DK; } }
      g.putImageData(im, 0, 0); return c; }); }
    // a sea of them for a view W x H with its horizon: -> { rows: [{ y, d, draw(g, t) }] }, far to near
    function swell(H, hz, mood, k = 1, at = 0) { const n = G.LOW ? 7 : 11, white = (mood.foam || ['#eef8fc'])[0], dark = Hy.mix(mood.sea[1], '#04101a', 0.55), rows = []; let ys = []; for (let i = 0; i <= n; i++) ys.push(hz + (H - hz) * Math.pow(i / n, 1.55)); let ft = -1; if (at) { for (let i = 1; i < n; i++) if (ft < 0 || Math.abs(ys[i] - at) < Math.abs(ys[ft] - at)) ft = i; const e = at - ys[ft]; ys = ys.map((v, i) => (i === 0 || i === n ? v : v + e * (1 - Math.min(1, Math.abs(i - ft) / 3)))); } for (let i = 0; i < n; i++) { const d = i / (n - 1), amp = (0.6 + d * 4.6) * (0.45 + mood.chop * 0.42) * k, y = ys[i], h = Math.ceil((ys[i + 1] || H) - y + amp * 4 + 12), base = Hy.mix(mood.sea[0], mood.sea[1], Math.min(1, d * 1.05)); const c = () => strip(i, n, base, mood.sea[2], dark, white, amp, h, 5);
        rows.push({ y, d, amp, base, c, draw(g, W, t, dx = 0) { const sp = (6 + d * 46) * (mood.soul ? 0.4 : 1), im = c(), bob = S0(t * 1.15 + i * 0.95) * amp * 0.55; let x = -(((t * sp + i * 97 + dx * (0.2 + d * 0.8)) % TILE) + TILE) % TILE; for (x = Math.round(x); x < W; x += TILE) g.drawImage(im, x, Math.round(y - amp + bob)); } }); } rows.at = ft; return rows; }
    // ---------- the sky: bands with a dithered edge, clouds of round puffs lit from the top left, the moon or the sun ----------
    function sky(W, hz, mood) { return keep(['sky', W, hz, mood.sky.join()].join(), () => { const [c, g] = A.canvas(W, hz + 2), im = g.createImageData(W, hz + 2), O = new Uint32Array(im.data.buffer), n = 10, cl = []; for (let i = 0; i < n; i++) cl.push(CI(Hy.mix(mood.sky[0], mood.sky[1], i / (n - 1)))); const st = mood.stars; for (let y = 0; y < hz + 2; y++) { const f = Math.pow(y / hz, 1.15) * n, b = Math.min(n - 1, f | 0), q = f - b; for (let x = 0; x < W; x++) O[y * W + x] = cl[Math.min(n - 1, q > 0.84 && (x + y) % 2 ? b + 1 : q > 0.68 && (x % 4 === 0 && y % 2 === 0) ? b + 1 : b)]; } if (st) for (let k = 0; k < 90; k++) { const x = hash(k * 7 + 3) * W | 0, y = Math.pow(hash(k * 11 + 5), 1.4) * hz * 0.8 | 0; O[y * W + x] = CI(hash(k) < 0.3 ? '#e8ecff' : '#8a90b8'); } g.putImageData(im, 0, 0); return c; }); }
    // a cloud: many puffs run together into one heaped mass, flat below, lit as one
    function cloud(s, w, col, lit) { return keep(['cloud', s, w, col, lit].join(), () => { const h = Math.round(w * 0.52), [c, g] = A.canvas(w, h), im = g.createImageData(w, h), O = new Uint32Array(im.data.buffer), P = [], R = (k) => hash(s * 131 + k * 17), n = 4 + (R(1) * 3 | 0);
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n + (R(i + 9) - 0.5) * 0.14, e = Math.pow(S0(PI * clamp(u, 0.04, 0.96)), 0.8), r = h * (0.15 + 0.17 * e * (0.5 + R(i + 20) * 0.6)); P.push([w * (0.16 + 0.68 * u), h * 0.93 - r * 0.8 - e * h * (0.08 + 0.24 * R(i + 30)), r]); }
      for (let i = 0, m = P.length; i < 26; i++) { const p = P[i < 16 ? i % m : m + (i - 16) % 12] || P[0], a = -PI * (0.02 + 0.96 * R(i + 50)), r = p[2] * (0.4 + R(i + 70) * 0.3); if (p[1] + S0(a) * p[2] * 0.85 - r < 1) continue; P.push([clamp(p[0] + C0(a) * p[2] * 0.85, r + 1, w - r - 1), p[1] + S0(a) * p[2] * 0.85, r]); } // (heads of it swelling out of heads)
      const Z = new Float32Array(w * h), q = 1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0, any = false; for (const p of P) { const dx = x - p[0], dy = y - p[1], d = p[2] * p[2] - dx * dx - dy * dy; if (d > 0) { any = true; v += Math.exp(Math.sqrt(d) / q); } } Z[y * w + x] = any && y < h * 0.93 - (hash((x >> 3) + s * 9) * 2 | 0) ? q * Math.log(v) : -1; }
      const T = [Hy.mix(col, '#1c1e3a', 0.36), Hy.mix(col, '#2a2c4e', 0.2), col, Hy.mix(col, lit, 0.5), lit].map(CI), z = (x, y, o) => { const v = x < 0 || y < 0 || x >= w || y >= h ? -1 : Z[y * w + x]; return v < 0 ? Math.max(0, o - 2) : v; };
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = Z[y * w + x]; if (o < 0) continue; const gx = (z(x - 2, y, o) - z(x + 2, y, o)) / 4, gy = (z(x, y - 2, o) - z(x, y + 2, o)) / 4, l0 = 1 / Math.sqrt(gx * gx + gy * gy + 1), l = (gx * L0 + gy * L1) * l0 + l0 * 0.34 - Math.pow(y / h, 2) * 0.95 + 0.26; O[y * w + x] = T[l > 0.76 ? 4 : l > 0.4 ? 3 : l > -0.02 ? 2 : l > -0.45 ? 1 : 0]; }
      g.putImageData(im, 0, 0); return c; }); }

    // ---------- the kraken's head: a great wrinkled bag of a mantle thrown back, one eye on its mound under a heavy brow (it is seen from the side: the other is round the far side), and the roots of its arms rolling out into the water ----------
    const HEADS = { w: 220, h: 126, x: 100, y: 116 }; function head(tier) { return keep('head' + tier, () => { const T = ARMS[tier - 1], q = HEADS; if (T.head) return T.head(q); const S = Hy.sheet({ w: q.w, h: q.h, x: q.x, y: q.y }), pal = [Hy.mix(sh(T.c, -0.55), '#160a24', 0.3), Hy.mix(sh(T.c, -0.28), '#241440', 0.14), T.c, Hy.mix(sh(T.c, 0.2), T.hi, 0.16), Hy.mix(sh(T.c, 0.36), T.hi, 0.5)];
      // its hide, dappled as its arms are: patches of darker skin, crowded toward the crown
      const dap = (t, x, y, n) => { let v = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = Math.floor(x / n) + i, b = Math.floor(y / n) + j, h = hash(a * 57 + b * 131), dx = (x / n - a - 0.5 - (hash(a * 7 + b * 31) - 0.5) * 0.7), dy = (y / n - b - 0.5 - (hash(a * 11 + b * 17) - 0.5) * 0.7), r = h > 0.34 ? 0.12 + h * 0.36 : 0; if (dx * dx + dy * dy < r * r) v = Math.max(v, dx * dx + dy * dy < r * r * 0.4 ? 2 : 1); } return t - (t > 5 ? v * 0.5 : v); };
      const skin = S.mat(T.c, { id: 'krk' + tier, pal, fn: (t, u, v, l, x, y) => Math.max(0, Math.round(dap(Math.min(t, 7), x, y, 9))) }), plain = S.mat(T.c, { id: 'krp' + tier, pal, fn: (t) => Math.min(7, t) }), dark = S.mat(T.c, { id: 'krd' + tier, pal, fn: (t) => Math.max(0, Math.min(3, t - 2)) }), pale = S.mat(T.u, { id: 'kru' + tier, fn: (t) => Math.max(1, t - 1) });
      // the arms that lie in the water about it, far ones first: rolling out from under it, their cups showing where they turn
      const root = (z, pts, near) => { S.part('root' + z, { z, far: z < 0 }); S.tube(pts, skin, { mk: 2, belly: near ? [pale, 0.42] : undefined }); if (near) for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < 4; k++) { const u = k / 4, X = mix(pts[i][0], pts[i + 1][0], u), Y = mix(pts[i][1], pts[i + 1][1], u), r = mix(pts[i][2], pts[i + 1][2], u), y = Y + r * 0.6; if (y > 3 || r < 3) continue; S.ball(X, y, r * 0.23, r * 0.2, 0, S.mat(T.u, { id: 'krc', fn: (t) => Math.min(8, t + 2) }), { on: 1, mk: 0, z: 1 }); S.rect(X - 1, y - 0.5, 2, 1.4, Hy.mix(T.u, '#2a0a20', 0.7), { on: 1, mk: 0 }); } };
      root(-14, [[52, -14, 13], [76, -26, 10], [92, -14, 8], [97, 6, 6]]); root(-12, [[-30, -10, 11], [-60, -24, 9], [-76, -14, 7], [-82, 6, 5.4]]);
      // the mantle and the head under it
      S.part('mantle', { z: 0 }); S.ball(30, -52, 50, 43, 0.5, skin); S.ball(52, -74, 33, 27, 0.75, skin, { mk: 14 }); S.ball(-4, -22, 47, 31, -0.08, skin, { mk: 12 }); S.ball(26, -8, 52, 22, 0, skin, { mk: 12 });
      // furrows that run back from the brow over the mantle: each a crease with a lit lip above it
      for (const [p0, p1, p2, r] of [[[4, -56], [24, -74], [52, -84], 1.8], [[16, -44], [42, -58], [72, -62], 2], [[30, -30], [54, -40], [77, -40], 1.8], [[40, -16], [58, -22], [74, -20], 1.5]]) { S.tube([[p0[0], p0[1], 0.5], [p1[0], p1[1], r], [p2[0], p2[1], 0.5]], dark, { on: 1, mk: 0 }); S.tube([[p0[0] - 1, p0[1] - 2.4, 0.4], [p1[0] - 1, p1[1] - 3, r * 0.8], [p2[0] - 1, p2[1] - 2.4, 0.4]], plain, { on: 1, mk: 0, z: 0.6 }); }
      if (tier > 1) for (const [x, y, r] of [[66, -44, 3], [72, -38, 2.2], [63, -36, 2], [44, -92, 2.6], [51, -90, 1.8], [58, -28, 2]]) { S.ball(x, y, r, r * 0.85, 0, S.mat('#d4ccba', { tex: 'bone' }), { on: 1, z: 1, mk: 0, ink: 1 }); S.dot(x, y, '#3a342c'); S.dot(x + 1, y, '#3a342c'); }
      // the eye: a mound that stands out of it, a deep socket, a thick lid drawn down toward the front
      S.part('mound', { z: 7, kin: 'mantle' }); S.ball(-26, -36, 22, 18, -0.2, skin, { on: 1, mk: 6, z: 3 });
      S.part('socket', { z: 9, kin: 'mound' }); S.ball(-26, -34, 16.5, 12, -0.08, dark, { on: 1, mk: 0 });
      S.part('brow', { z: 12, kin: 'mound' }); S.tube([[-50, -38, 2], [-42, -47, 4.6], [-28, -49, 5.4], [-14, -42, 5], [-5, -33, 2.4]], plain, { on: 1, mk: 2, ink: 1 });
      S.tube([[-44, -26, 1.2], [-32, -20, 2.8], [-18, -21, 2.6], [-9, -28, 1.2]], plain, { on: 1, mk: 1 }); for (const [x, y] of [[-4, -44], [-3, -50], [1, -39]]) S.tube([[x - 2, y - 3, 0.4], [x, y, 1], [x + 1, y + 4, 0.4]], dark, { on: 1, mk: 0 });
      // the breathing hole at its side
      S.part('siphon', { z: 8, kin: 'mantle' }); S.tube([[44, -22, 8], [54, -13, 7], [61, -4, 6]], skin, { on: 1, mk: 3 }); S.ball(62, -3, 4, 5, 0.3, '#1c0a18', { on: 1, mk: 0 });
      // and the near arms, over its chin
      root(16, [[-66, 9, 7], [-53, -8, 10], [-30, -14, 12], [-4, -8, 14]], 1); root(18, [[8, -6, 13], [30, -14, 12], [50, -8, 10], [64, 9, 7]], 1);
      if (T.lum) for (const [x, y] of [[-38, -50], [-26, -53], [-12, -47], [4, -48], [18, -58], [32, -64], [46, -64], [60, -56]]) { S.dot(x, y, T.lum); S.dot(x + 1, y, T.lum); S.dot(x, y + 1, '#2a9ac0'); S.glow(x, y, 4, T.lum, 0.25); }
      const F = S.done({ line: '#14060e' }); return { c: F.c, ax: F.ax, ay: F.ay, eyes: [[-26, -33, 14, 9.6]] }; }); }
    // an eye of it: gold, a level slit like a goat's, wet; open 0..1, look -1..1, angry
    function eye(rx, ry, open, look, angry) { const o = Math.round(open * 4), l = Math.round(look * 3); return keep(['eye', rx, ry, o, l, angry ? 1 : 0].join(), () => { const W = Math.ceil(rx * 2) + 4, H = Math.ceil(ry * 2) + 4, [c, g] = A.canvas(W, H), R = ramp(angry ? '#ff6a1e' : '#f0b42c'), im = g.createImageData(W, H), O = new Uint32Array(im.data.buffer), cx = W / 2, cy = H / 2, D = CI('#12060c'), px = l * rx * 0.13; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = (x + 0.5 - cx) / rx, b = (y + 0.5 - cy) / ry, d = a * a + b * b; if (d > 1) continue; const lid = -0.72 + (1 - o / 4) * 1.5 + a * 0.3; let v; if (b < lid || b > 0.86 - (1 - o / 4) * 0.3) continue; const ia = (x + 0.5 - cx - px) / (rx * 0.72), ib = (y + 0.5 - cy) / (ry * 0.9), id = ia * ia + ib * ib; if (id > 1) v = CI('#3a1a14'); else { v = R[Math.max(1, Math.min(8, Math.round(4.6 - (a * 0.4 + b * 1.4) * 1.6 + (hash(Math.round(Math.atan2(ib, ia) * 7) + 40) < 0.4 ? 1 : 0) - (id > 0.7 ? 2 : 0))))]; if (Math.abs(ib) < 0.3 - Math.abs(ia) * 0.14 && Math.abs(ia) < 0.66) v = D; } if (b < lid + 0.24) v = D; O[y * W + x] = v; } g.putImageData(im, 0, 0); if (o > 1) { g.fillStyle = '#fffbe8'; g.fillRect(Math.round(cx + px - rx * 0.36), Math.round(cy - ry * 0.42), rx > 10 ? 3 : 2, rx > 10 ? 2 : 1); } return { c, ax: W / 2, ay: H / 2 }; }); }
    function drawHead(g, x, y, tier, o) { const h = head(tier); x = Math.round(x); y = Math.round(y); const X = x + (o.flip ? 0 : 0); h.eyes.forEach(([ex, ey, rx, ry], i) => { void i; }); g.drawImage(h.c, X - h.ax, y - h.ay); for (const [ex, ey, rx, ry] of h.eyes) { const e = (h.eye || eye)(rx, ry, o.open == null ? 1 : o.open, o.look || 0, o.angry); g.drawImage(e.c, Math.round(X + ex - e.ax), Math.round(y + ey - e.ay)); } }

    // ---------- an arm alive ----------
    // the spine of an arm that stands at (x, y) in the water, L long, R thick at the root, working toward side s (-1 left, 1 right). What it does runs up it from
    // the root and reaches the tip late, so it bends, whips and settles with its own weight. Q: { up: 0..1 how far it has risen, and by weight: sway, rear, slam, grip }: a function of time
    const BEND = { sway: (u) => -0.42 + 1.05 * u + 2.7 * u * u * u, rear: (u) => -0.62 - 0.75 * u + 4.6 * Math.pow(u, 3.4), slam: (u) => 0.12 + 2.05 * ease((u - 0.2) / 0.42) + 0.25 * u * u, grip: (u) => 0.1 + 2.0 * ease((u - 0.22) / 0.42) + 2.9 * Math.pow(u, 5) };
    function spine(x, y, L, R, s, t, ph, Q, o = {}) { const N = 28, P = [], lag = o.lag || 0.5, wv = o.wave == null ? 1 : o.wave; let X = x, Y = y; for (let i = 0; i <= N; i++) { const u = i / N; if (i) { const m = (i - 0.5) / N, w = Q(t - lag * m), idle = w.sway; let a = 0; for (const k in BEND) if (w[k]) a += w[k] * BEND[k](m); a += (1 - w.up) * (2.4 * m * m + 1.2 * m); a += (S0(m * 5.2 - t * 1.9 + ph) * 0.46 * Math.pow(m, 0.6) + S0(m * 9.5 - t * 2.9 + ph * 1.7) * 0.2 * m) * (0.25 + 0.75 * idle) * wv; a += S0(t * 1.05 + ph) * 0.12; if (w.grip) a += S0(t * 6 - m * 5) * 0.09 * w.grip * m; X += S0(a) * s * L / N; Y -= C0(a) * L / N; }
        P.push([X, Y, Math.max(0.8, R * ((o.tip || 0.1) + (1 - (o.tip || 0.1)) * Math.pow(1 - u, 1.05) + 0.3 * Math.pow(1 - u, 7)))]); } return P; }
    // what an arm does when: it rises, sways, then again and again rears back, strikes, holds on and lets go; each at its own time
    function doing(t, t1, P, ph, hold = 1.3) { const up = ease((t - t1) / 1.5); const w = { up, sway: 1, rear: 0, slam: 0, grip: 0 }, q = t - t1 - 1.7 - ph; if (q < 0) return w; const c = q % P, a = ease(c / 0.55), b = ease((c - 0.72) / 0.17), d = ease((c - 0.95) / 0.3), e = ease((c - 0.95 - hold) / 0.9); w.rear = a * (1 - b); w.slam = b * (1 - d); w.grip = d * (1 - e) * (b); w.sway = 1 - a + e * a; const n = w.rear + w.slam + w.grip + w.sway; w.rear /= n; w.slam /= n; w.grip /= n; w.sway /= n; return w; }
    const struck = (t, t1, P, ph) => { const q = t - t1 - 1.7 - ph; return q < 0 ? -1 : q % P - 0.95; }; // seconds since its last blow landed (under 0: still to come)

    return { spine, doing, struck, ramp, limb, sheet, drip, fig, jobs, ship, hull, sailPic, ready, more, ride, afloat, layer, reflect, mirror, foam, bow, wake, froth, crown, strip, TILE, swell, sky, cloud, head, drawHead, flag, FLAGS, pen, line, jaws, arms, frames, BOX, SHIP, CREW, COATS, ARMS, keep, ease, fr, KEEP }; })();
  G.Sea.Art = ART;
  // ART>>

  // ---------------------------------------------------------------------------------------------------------
  // the ship: deck, bulwarks, masts and props, with the sea all round it
  // ---------------------------------------------------------------------------------------------------------
  const MOOD = { // sea colours per event: [deep, mid, light crest]
    pirates: { sea: ['#123a58', '#1e5878', '#7ab8d8'], chop: 1, sky: 0.15 },
    merfolk: { sea: ['#0c2a3e', '#164660', '#5a98b8'], chop: 1.3, sky: 0.3 },
    sirens: { sea: ['#123c40', '#1f5a5c', '#7cc0b0'], chop: 0.7, sky: 0.3 }, // (js/sirens.js)
    turtle: { sea: ['#145068', '#207088', '#8ad0e8'], chop: 0.7, sky: 0 },
    fishing: { sea: ['#165a74', '#227a94', '#9ad8ee'], chop: 0.45, sky: 0 },
    soul: { sea: ['#0a3a30', '#1c7a62', '#8affd0'], chop: 0.5, sky: 0.3 }, // the crossing into the last world: a sea of soul ectoplasm
  };
  const SOUL_FOAM = ['#e4fff2', '#8af0c4', '#c4ffe2']; // pale ectoplasmic froth (in place of white foam)
  // is this crossing the one into the last world? (its seas, wakes and spray are soul ectoplasm)
  const ofStyx = (here, there) => (soulCrossing() ? there : here); // (one thing on the living sea, another on the Styx: js/sea_styxfish.js)
  const soulCrossing = () => { const s = G.Run && G.Run.s, v = s && s.voyage; return !!(v && G.BIOMES && v.to >= G.BIOMES.length - 3); };
  G.Sea = Object.assign(G.Sea || {}, { soulSea: (...a) => soulSea(...a), soulCrossing: () => soulCrossing() }); // (js/terrain.js: the last world's ectoplasm ponds)
  // the ectoplasm's life over a stretch of its surface (k: pixel scale): slow, thick swells of paler slime, a glow welling
  // up from below, motes of light, and now and then a face rising out of it, mouth agape, that thins away into a wisp
  // (past: how far whatever floats at height y still has to drift to the left, while a ship sails up to something: js/sirens.js)
  const soulGlow = (r) => { const key = 'sgl' + r; let c = CACHE.get(key); if (!c) { let g; [c, g] = A.canvas(r * 2 + 1, r * 2 + 1); const gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, 'rgba(110,255,190,1)'); gr.addColorStop(1, 'rgba(110,255,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, r * 2 + 1, r * 2 + 1); CACHE.set(key, c); } return c; }; // (one picture for each size: it used to make some fifty gradients a frame)
  function soulSea(ctx, time, x0, y0, x1, y1, seed, k = 1, past = null) {
    if (x1 - x0 < 2 || y1 - y0 < 2) return; const w = x1 - x0, h = y1 - y0, area = w * h / (k * k), sail = (x, y, m) => { if (!past) return x; const W = w + m * 2; return x0 - m + (((x - x0 + m + past(y)) % W) + W) % W; };
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
    const nS = Math.max(2, Math.round(area / 1800)); // swells: long, slow, translucent humps rolling across
    for (let i = 0; i < nS; i++) { const hy = hash(seed + i * 17), sp = (3 + hash(seed + i * 5) * 4) * k, len = (40 + hash(seed + i * 3) * 70) * k, y = y0 + hy * h, x = x0 + (((hash(seed + i * 11) * (w + len) + time * sp + (past ? past(y) : 0)) % (w + len)) + w + len) % (w + len) - len;
      const th = (1.5 + hash(seed + i * 7) * 2.5) * k, a = 0.11 + 0.06 * Math.sin(time * 0.6 + i);
      ctx.fillStyle = `rgba(120,255,200,${a})`; ctx.beginPath(); ctx.ellipse(x + len / 2, y, len / 2, th, 0, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(220,255,240,${a * 1.2})`; ctx.fillRect(Math.round(x + len * 0.3), Math.round(y - th * 0.6), Math.round(len * 0.35), Math.max(1, Math.round(k))); }
    const nG = Math.max(2, Math.round(area / 3000)); // a glow welling up from below, pulsing
    for (let i = 0; i < nG; i++) { const gy = y0 + hash(seed + i * 29 + 2) * h, r = (16 + hash(seed + i * 31) * 24) * k, gx = sail(x0 + hash(seed + i * 23 + 1) * w, gy, r), a = 0.14 + 0.1 * (0.5 + 0.5 * Math.sin(time * 0.8 + i * 2.1));
      ctx.globalAlpha = a; ctx.drawImage(soulGlow(Math.round(r)), Math.round(gx - r), Math.round(gy - r)); } ctx.globalAlpha = 1;
    const nM = Math.max(3, Math.round(area / 700)); // motes of light drifting up off the surface
    for (let i = 0; i < nM; i++) { const P = 2.5 + hash(seed + i * 41) * 3, ph = (time / P + hash(seed + i * 43)) % 1, cyc = Math.floor(time / P + hash(seed + i * 43));
      const my = y0 + hash(cyc * 19 + i * 3 + seed) * h - ph * 10 * k, mx = sail(x0 + hash(cyc * 13 + i * 7 + seed) * w, my, 4 * k) + Math.sin(time * 1.3 + i) * 2 * k;
      ctx.globalAlpha = Math.sin(ph * PI) * 0.85; ctx.fillStyle = i % 3 ? '#9affd0' : '#e8fff4'; ctx.fillRect(Math.round(mx), Math.round(my), Math.max(1, Math.round(k)), Math.max(1, Math.round(k))); }
    ctx.globalAlpha = 1;
    const nF = Math.max(1, Math.round(area / 9000)); // faces rising out of it
    for (let i = 0; i < nF; i++) { const P = 4.5 + hash(seed + i * 53) * 3.5, t = time / P + hash(seed + i * 59), ph = t % 1, cyc = Math.floor(t);
      const fy = y0 + (0.15 + hash(cyc * 41 + i * 13 + seed) * 0.8) * h, fx = sail(x0 + (0.08 + hash(cyc * 37 + i * 11 + seed) * 0.84) * w, fy, 8 * k), rise = ph * 12 * k, a = Math.sin(Math.min(1, ph * 1.4) * PI) * 0.55;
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

  // ---- the light each kind of sea has: tint (and how far toward it), gain, sun: how hard the cast shade is, wet: how much the planks shine, lamp: the windows and the hold ----
  const DECKLIGHT = {
    pirates: { tint: [1.08, 1, 0.86], to: 0.1, gain: 1.03, sun: 1, wet: 0, lamp: '#ffc85a', lit: 0.5 },
    fishing: { tint: [1.12, 1, 0.8], to: 0.14, gain: 1.05, sun: 1, wet: 0, lamp: '#ffc85a', lit: 0.45 },
    sirens: { tint: [0.84, 1.02, 1.02], to: 0.24, gain: 0.93, sun: 0.6, wet: 0.4, lamp: '#ffc060', lit: 1, sky: [140, 196, 184] },
    turtle: { tint: [1.02, 1.01, 0.97], to: 0.13, gain: 1.07, sun: 0.9, wet: 0.1, lamp: '#ffd070', lit: 0.45 },
    merfolk: { tint: [0.86, 0.98, 1.14], to: 0.27, gain: 0.93, sun: 0.55, wet: 1, lamp: '#ffb848', lit: 1, sky: [150, 184, 204] },
    soul: { tint: [0.68, 1.05, 1.03], to: 0.34, gain: 0.91, sun: 0.7, wet: 0.35, lamp: '#7dffc0', lit: 1, sky: [130, 240, 190] },
  };
  // the deck and hull, baked once into a canvas (transparent where the sea shows). Every pixel gets a surface and a tone (0 dark .. 32 bright, 16 the
  // surface's own colour); cast shade, lamplight and wet are laid over in layers of their own, and it is all coloured at the end in the light of the kind of sea
  function bakeShip(W, H, seed, mood = 'pirates') {
    const key = `ship3:${W}x${H}:${seed}:${mood}`; if (CACHE.has(key)) return CACHE.get(key);
    const L = layout(W, H), N = W * H, TAU = PI * 2, Hy = G.Hy, Q = DECKLIGHT[mood] || DECKLIGHT.pirates, SEAC = (MOOD[mood] || MOOD.fishing).sea, s0 = (seed * 131) | 0, R = A.rng(seed + 77), E = L.E, C = L.MID - E;
    const MT = new Uint8Array(N), TN = new Float32Array(N), SD = new Float32Array(N), LT = new Float32Array(N), WT = new Float32Array(N), DK = new Uint8Array(N); // surface, tone, cast shade, lamplight, wet; DK: 1 the main deck, 2 the forecastle's
    // -- surfaces --
    const S = [null], sI = new Map(), hex = (c) => { const v = rgb(c), l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; return v.map((q, i) => mix(q, l * Q.tint[i], Q.to) * Q.gain * mix(1, Q.tint[i], 0.4)); };
    const m = (c) => { let i = sI.get(c); if (i === undefined) { i = S.length; sI.set(c, i); const r9 = Hy.ramp(c), o = []; for (let k = 0; k <= 32; k++) { const a = r9[k >> 2], b = r9[Math.min(8, (k >> 2) + 1)], f = (k & 3) / 4, h = '#' + [0, 8, 16].map((q) => Math.round(mix((a >> q) & 255, (b >> q) & 255, f)).toString(16).padStart(2, '0')).join(''); o.push(c === Q.lamp ? rgb(h) : hex(h)); } S.push(o); } return i; };
    const OAK = m('#b98346'), OAKD = m('#7e5230'), DARK = m('#54341f'), GOLD = m('#dda63a'), PAINT = m('#8c3a2c'), PAINT2 = m('#a4502f'), BAND = m('#34608f'), HUL = m('#7b4c2b'), IRON = m('#50525f'), ROPE = m('#c9a873'), CANV = m('#c6b892'), WEED = m('#49634a'), INK = m('#1c1218'), PEG = m('#e2c48c'), COPR = m('#b0724a'), LAMP = m(Q.lamp), SEA1 = m(Hy.mix(SEAC[0], SEAC[1], 0.5)), SEA2 = m(SEAC[2]);
    const WOOD = ['#b2864f', '#a87c4a', '#b98d58', '#9c7a52', '#a38560', '#957048', '#ad8252', '#c69e68'].map((c) => m(Hy.mix(c, '#8d8272', 0.1))), WALNUT = m('#8c6640'), MAPLE = m('#c29a62');
    const put = (x, y, s, t) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const j = y * W + x; MT[j] = s; TN[j] = t; SD[j] = 0; WT[j] = 0; DK[j] = 0; };
    const box = (x, y, w, h, s, t) => { x = Math.round(x); y = Math.round(y); for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) put(a, b, s, t); };
    const cast = (x, y, a) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const j = y * W + x; if (DK[j] && SD[j] < a) SD[j] = a; }; // shade falls on the planks only
    const castBox = (x, y, w, h, a) => { for (let b = 0; b < h; b++) for (let c = 0; c < w; c++) cast(x + c, y + b, a); };
    const castEll = (x, y, rx, ry, a) => { for (let b = -Math.ceil(ry); b <= ry; b++) for (let c = -Math.ceil(rx); c <= rx; c++) if ((c / rx) ** 2 + (b / ry) ** 2 <= 1) cast(x + c, y + b, a); };
    const glow = (x, y, rx, ry, a) => { for (let b = Math.max(0, Math.ceil(y - ry)); b <= Math.min(H - 1, y + ry); b++) for (let c = Math.max(0, Math.ceil(x - rx)); c <= Math.min(W - 1, x + rx); c++) { const d = Math.hypot((c - x) / rx, (b - y) / ry); if (d < 1) { const j = b * W + c; if (DK[j]) LT[j] = Math.max(LT[j], a * (d < 0.4 ? 1 : d < 0.7 ? 0.62 : 0.3)); } } }; // (in three clean steps)
    const vn = (x, y, sd) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, h = y - j, u = f * f * (3 - 2 * f), v = h * h * (3 - 2 * h), q = (a, b) => hash(sd + a * 127 + b * 311); return mix(mix(q(i, j), q(i + 1, j), u), mix(q(i, j + 1), q(i + 1, j + 1), u), v); };
    // an upright drum seen from above: its side by the light, its head flat
    const drum = (cx, cy, r, ry, h, s, side, head) => { for (let x = -Math.ceil(r); x <= r; x++) { const u = (x + 0.0) / r; if (Math.abs(u) > 1) continue; const e = Math.round(ry * Math.sqrt(1 - u * u)); for (let y = cy - h - e; y <= cy + e; y++) { if (y > cy - h + e) put(cx + x, y, s, side(u, y - (cy - h + e))); else if (head != null) put(cx + x, y, s, typeof head === 'function' ? head(u, (y - cy + h) / Math.max(1, ry)) : head); } } };
    const bar = (x0, y0, x1, y1, s, t) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), v = Math.abs(y1 - y0) > Math.abs(x1 - x0) ? 1 : 0, P = []; for (let i = 0; i <= n; i++) P.push([Math.round(mix(x0, x1, i / n)), Math.round(mix(y0, y1, i / n))]); for (const [x, y] of P) box(x - 1, y - 1, v ? 4 : 3, v ? 3 : 4, INK, 9); for (const [x, y] of P) { put(x, y, s, t); put(x + v, y + 1 - v, s, t - 9); } };
    const ink = (x, y, w, h) => box(x, y, w, h, INK, 9);
    const coil = (cx, cy, r) => { for (let y = -Math.ceil(r * 0.62) - 1; y <= r * 0.62 + 3; y++) for (let x = -r - 1; x <= r + 3; x++) if (Math.hypot(x - 1.6, (y - 1.4) / 0.62) <= r + 0.6) cast(cx + x, cy + y, 0.75); // a rope flemished down in rings
      for (let y = -Math.ceil(r * 0.64); y <= r * 0.64; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y / 0.64); if (d > r + 0.3) continue; const q = (r + 0.3 - d) % 3; put(cx + x, cy + y, ROPE, d < 1.6 ? 5 : q > 2.05 ? 7 : 19 - (x + y * 1.4) / r * 4 - (q < 0.6 ? 3 : 0)); }
      for (let k = 0; k < 7; k++) { put(cx + r + k - 1, cy + 1 + Math.round(Math.sin(k * 0.8)), ROPE, k % 3 ? 20 : 13); cast(cx + r + k, cy + 2 + Math.round(Math.sin(k * 0.8)), 0.8); }; };

    // -- how the rails run: gun ports where the guns stand, stanchions between them, bays of panels --
    const guns = [0.2, 0.42, 0.64, 0.86].map((f) => Math.round(W * f)), nguns = [0.31, 0.58, 0.82].map((f) => Math.round(W * f)), mastX = masts(W);
    const nport = (x) => { for (const q of nguns) if (Math.abs(x - q) <= 7) return x - q; return null; }, stan = [];
    const ST = new Int8Array(W).fill(-1), B0 = new Int16Array(W), B1 = new Int16Array(W), PORTX = new Int8Array(W).fill(-99);
    { const at = [L.FX + 1]; for (const x of guns) at.push(x - 10, x + 7); at.push(L.BX + 4); const all = []; for (let i = 0; i < at.length; i++) { all.push(at[i]); const a = at[i], b = at[i + 1]; if (b && !(guns.includes(a + 10))) { const n = Math.max(1, Math.round((b - a) / 27)); for (let k = 1; k < n; k++) all.push(Math.round(a + (b - a) * k / n)); } }
      for (let x = L.BX + 16; x < L.TIP - 6; x += 12) all.push(x); for (let x = L.FB - 4; x > L.SX; x -= 13) all.unshift(x);
      for (let i = 0; i < all.length; i++) { stan.push(all[i]); for (let k = 0; k < 3; k++) if (all[i] + k < W) ST[all[i] + k] = k; for (let x = Math.max(0, all[i] + 3); x < Math.min(W, all[i + 1] || W); x++) { B0[x] = all[i] + 3; B1[x] = Math.min(W, all[i + 1] || W) - 1; } }
      for (const x of guns) for (let k = -7; k <= 6; k++) PORTX[x + k] = k; }

    // -- the planks: rows a little narrower far off, each row laid in lengths of its own wood --
    const rowsOf = (h, a, b, off) => { const o = new Uint8Array(h + 60), r = new Uint8Array(h + 60), n = new Uint8Array(h + 60); let y = 0, k = 0; while (y < h + 60) { const w = Math.round(mix(a, b, Math.min(1, y / h)) + (hash(s0 + k * 3 + off) - 0.5) * 0.9); for (let i = 0; i < w && y < h + 60; i++, y++) { o[y] = i; r[y] = k; n[y] = w; } k++; } return { o, r, n, k }; };
    const MR = rowsOf(L.NR - L.DK, 5, 7.2, 0), FR = rowsOf(L.NR - L.DK, 5, 7, 900), seam = new Int16Array(H); { let last = L.DK; for (let y = 0; y < H; y++) { const v = y - L.DK; if (v >= 0 && v < MR.o.length && MR.o[v] === 0) last = y; seam[y] = last; } }
    const lay = (rows, sd) => { const P = new Uint8Array(rows.k * W), J = new Uint8Array(rows.k * W), V = new Float32Array(rows.k * W); let before = -1; for (let r = 0; r < rows.k; r++) { let x = -Math.floor(hash(sd + r * 7) * 90), k = 0; while (x < W) { const w = 74 + Math.floor(hash(sd + r * 13 + k * 5) * 74), h1 = hash(sd + r * 31 + k * 17), h2 = hash(sd + r * 41 + k * 23); let q = h1 < 0.26 ? 0 : h1 < 0.46 ? 1 : h1 < 0.6 ? 2 : h1 < 0.71 ? 3 : h1 < 0.81 ? 4 : h1 < 0.89 ? 5 : h1 < 0.97 ? 6 : 7; if (q === 7 && before === 7) q = 2; before = q;
      for (let a = Math.max(0, x); a < Math.min(W, x + w); a++) { const j = r * W + a, u = a - x; P[j] = q; J[j] = u < 5 ? u : w - u <= 4 ? 250 + (w - u) : 9; V[j] = (h2 - 0.5) * 3.2; } x += w; k++; } } return { P, J, V }; };
    const ML = lay(MR, s0 + 5), FL = lay(FR, s0 + 7777);
    const patch = { x: Math.round(W * 0.52), w: 40, r: Math.round(MR.k * 0.27) }; // where a shot came through once: three new planks and a copper tingle
    const plank = (x, y, v, rows, set, fc) => { const r = rows.r[v], o = rows.o[v], n = rows.n[v], j = r * W + x, J = set.J[j]; let s = WOOD[set.P[j]], t = 16 + set.V[j], soft = 1;
      const cy = (y - L.MID) / 92, cx = (x - L.FX) / (L.BX - L.FX);
      if (!fc) { const px = Math.exp(-(((y - L.MID - 6 * Math.sin(cx * 7)) / 25) ** 2)); soft = 1 - px * 0.45; t += px * 1.6 + 2.2 * (0.45 - cy * cy) + 1.6 - 3.2 * cx - 1.2 * cy; // where feet go it is paler and smooth; the deck is cambered, and lies in the sun from the upper left
        const dm = Math.max(1 - (y - L.DK) / 17, 1 - (L.NR - y) / 13, 0); t -= dm * 2.8;
        if (r >= patch.r && r < patch.r + 3 && x >= patch.x + (r - patch.r) * 5 % 9 && x < patch.x + patch.w - (r - patch.r) * 7 % 11) { s = WOOD[7]; t += 1.4; const u = x - patch.x - (r - patch.r) * 5 % 9, e = patch.x + patch.w - (r - patch.r) * 7 % 11 - x; if (u === 0 || e === 1) t -= 4; else if ((u === 2 || e === 3) && (o === 2 || o === n - 2)) t -= 6; } }
      else t += 2.6 + (x - L.SX) / 60;
      if (o === 0) t -= 5.4 * mix(0.6, 1, soft); else if (o === 1) t += 1.9; else if (o === n - 1) t -= 1; // the seam payed with pitch, the lit edge under it
      if (o > 0) { if (J === 0) t -= 4.6 * soft; else if (J === 1) t += 1.2; else if ((J === 3 || J === 253) && (o === 2 || o === n - 2)) t -= 4 * soft;
        const g = hash(s0 + r * 97 + o * 13 + Math.floor((x + r * 37) / (19 + (o * 7 + r) % 17)) * 7); if (o > 1 && g < 0.24) t -= 1.5 * soft; else if (o > 1 && g > 0.92) t += 1; // grain in long runs
        const kn = hash(s0 + r * 53 + Math.floor(x / 61) * 19); if (kn < 0.13) { const kx = Math.floor(x / 61) * 61 + 9 + Math.floor(kn * 320), d = Math.abs(x - kx) + Math.abs(o - (n >> 1)) * 1.4; if (d < 1) t -= 5 * soft; else if (d < 3) t -= 2.2 * soft; } }
      return [s, t]; };

    // -- column by column: rails, bulwarks, planks, hull --
    const hgt = new Int16Array(W); // (where the deck starts, for what stands there)
    for (let x = 0; x < W; x++) {
      const o = cols(L, x); if (!o) continue; const [rt, dk, nr, wl, ev] = o, fc = ev > 0, brk = ev < 0, tb = brk ? (x - L.FB) / (L.FX - L.FB) : 0, a = cols(L, x - 1) || o, b = cols(L, x + 1) || o, waist = brk || (x >= L.FX && x < L.BX), sN = waist ? 1 : Math.min(2.6, Math.hypot(1, (b[2] - a[2]) / 2)), sF = waist ? 1 : Math.min(2.6, Math.hypot(1, (b[0] - a[0]) / 2));
      const y0 = Math.max(0, Math.floor(rt)), yd = Math.ceil(dk), cap = Math.min(4 * sF, (yd - y0) * 0.5), yn = Math.ceil(nr), capN = Math.round(4 * sN), stern = x > L.TIP - 8; hgt[x] = yd; const joint = (x + 40) % 97 < 1;
      for (let y = y0; y < Math.min(H, Math.ceil(wl)); y++) {
        const j = y * W + x;
        if (y < y0 + cap) { const v = (y - y0) / sF; put(x, y, OAK, (v < 1 ? 27 : v < 2 ? 22 : v < 3 ? 17 : 8) - (joint ? 5 : 0) + (hash(s0 + (x >> 5)) - 0.5) * 1.6); continue; }
        if (stern && y < yn + 2) { const cx = x - (L.TIP - 7); // the taffrail, seen leaning: a carved frieze in the sun, its cap
          if (cx >= 6) { put(x, y, OAK, cx === 7 ? 12 : 25 - ((y + 5) % 31 < 1 ? 6 : 0)); continue; }
          const q = (y - 90) % 14, p2 = (q + 14) % 14; let s = PAINT, t = [7, 13, 16, 18, 19, 10][cx] || 12; if (cx === 5) { s = GOLD; t = p2 % 2 ? 22 : 15; } else if (p2 < 2) { s = OAK; t = p2 ? 12 : 22; } else if (cx > 0 && cx < 5) { const d = Math.abs(p2 - 8) + Math.abs(cx - 2.5) * 1.6; if (d < 2.6) { s = GOLD; t = 24 - d * 4; } } put(x, y, s, t); continue; }
        if (y < yd && !brk) { // the bulwark's inner face: a gilded bead, painted panels between stanchions, a pin rail, the waterway with its scuppers
          const h = yd - y0 - Math.round(cap), v = y - y0 - Math.round(cap), w = yd - 1 - y, st = ST[x]; if (v === 0) { put(x, y, GOLD, fc ? 17 : (x >> 1) % 3 === 0 ? 21 : 13); continue; }
          if (w < 3) { const sc = !fc && (x + 11) % 53 < 5 && PORTX[x] === -99; put(x, y, sc && w < 2 ? INK : OAKD, sc && w < 2 ? 7 : w === 2 ? 22 : w === 1 ? 15 : 9); continue; }
          if (fc) { put(x, y, PAINT, v < 2 ? 7 : w === 3 ? 18 : 13); continue; }
          const pt = PORTX[x]; if (pt > -99) { const e = pt === -7 || pt === 6; put(x, y, e ? GOLD : v < 2 ? DARK : (y + (x >> 2)) % 4 === 1 ? SEA2 : SEA1, e ? (pt < 0 ? 22 : 13) : v < 2 ? 7 : (y + (x >> 2)) % 4 === 1 ? 10 : 15); continue; } // a gun port: the sea through it
          if (st >= 0) { put(x, y, v < 3 ? GOLD : OAK, (v < 3 ? 6 : 0) + [19, 14, 8][st] - (v === 3 ? 6 : 0) + (v === 6 ? 4 : 0)); continue; }
          const l = x - B0[x], r = B1[x] - x, q = h - 4, mid = Math.abs(l - r) / 2, dv = Math.abs(v - (1 + q) / 2 - 0.4); let s = PAINT, t = 14 - v * 0.15; if (v === 1) t = 6; else if (l === 0) t = 8; else if (v >= q) t = 21; else if (r === 0) t = 18; else if (v === 2 || l === 1) t = 11; else if (B1[x] - B0[x] > 9 && mid + dv * 1.5 < 4) { s = GOLD; t = mid + dv * 1.5 < 1 ? 27 : 21 - (l > r ? 3 : 0) - dv * 2; } else s = PAINT2;
          put(x, y, s, t); continue; }
        if (y < yn) {
          if (brk) { // the forecastle's break: a beam, panels, a door and lit windows, seen leaning; it looks away from the sun
            const t = tb, yy = Math.round(y + E * (1 - t)), d = L.MID + 27, per = yy >= L.MID ? yy - L.MID + 200 : yy - L.DK + 6, q = ((per % 22) + 22) % 22; let s = OAKD, k = 15 - t * 4;
            if (x === L.FB) { s = OAK; k = 26; } else if (x === L.FB + 1) { s = GOLD; k = yy % 4 < 2 ? 21 : 14; } else if (t > 0.93) { s = OAKD; k = 6; }
            else if (yy >= d - 2 && yy < d + 13) { const e = yy < d || yy > d + 10; s = e ? GOLD : DARK; k = e ? (yy < d ? 13 : 19) : 13 + ((yy - d) % 4 === 0 ? -5 : 0) + (x === L.FB + 7 && yy === d + 8 ? 14 : 0); if (!e && t > 0.22 && t < 0.5 && yy > d + 2 && yy < d + 8) { s = LAMP; k = (yy - d) === 5 ? 9 : 18; } }
            else if (q < 3) { s = OAK; k = [16, 12, 7][q]; } else if (t < 0.26) { s = OAKD; k = 9; }
            else { const wn = Math.floor(per / 22) % 2 === 0 && !(yy > L.MID - 34 && yy < L.MID + 24); /* (none behind the stairs) */ if (wn && q > 7 && q < 18 && t > 0.3 && t < 0.72) { const e = q === 8 || q === 17 || x === L.FB + 4 || x === L.FB + 8; s = e ? OAK : LAMP; k = e ? 15 : q === 12 || q === 13 && 0 ? 6 : 17 + (x === L.FB + 5 ? 4 : 0); } else { s = PAINT; k = q === 3 ? 6 : q === 21 ? 17 : t > 0.82 ? 17 : 11; } }
            put(x, y, s, k); continue; }
          const [s, t] = plank(x, y, Math.max(0, y - (fc ? L.DK - E : L.DK)), fc ? FR : MR, fc ? FL : ML, fc); let ss = s, tt = t;
          if (fc && x < L.BW) { if (y >= yn - 3 * sN || y < yd + 2.4 * sF) { ss = WOOD[5]; tt = 14 + (y >= yn - 3 * sN ? 3 : 0) - (y === Math.ceil(yn - 3 * sN) || y === yd + Math.floor(2.4 * sF) ? 6 : 0); } } // the margin planks, bent round the bow
          if (fc && x >= L.FB - 5) { ss = OAK; tt = x === L.FB - 5 ? 9 : 21; }
          if (!fc) { const e = Math.min(y - yd, yn - 1 - y, x >= L.BX ? L.TIP - 9 - x : 99); if (e < 6) { ss = e < 3 ? OAKD : WALNUT; tt = e < 0 ? 8 : [9, 21, 15, 7, 17, 19][e] + ((x + (y > L.MID ? 0 : 31)) % 88 < 1 ? -5 : 0); if (e === 1 && (x + 23) % 53 < 5 && yn - 1 - y < 6 && x < L.BX) { ss = INK; tt = 6; } if (e === 4 && x % 22 === 9) { ss = IRON; tt = 20; } } } // the waterway and a covering board frame the deck
          if (y === yn - 1) { ss = OAKD; tt = 9; }
          put(x, y, ss, tt); DK[j] = fc ? 2 : 1; continue; }
        const np = fc || brk ? null : nport(x);
        if (y < yn + capN) { const v = (y - yn) / sN; if (np != null) { const e = Math.abs(np) >= 6; put(x, y, e ? GOLD : DARK, e ? (np < 0 ? 24 : 15) : v < 1 ? 6 : v < 2 ? 14 : 9); continue; } put(x, y, OAK, (v < 1 ? 27 : v < 2 ? 22 : v < 3 ? 17 : 8) - (joint ? 5 : 0) + (hash(s0 + 9 + (x >> 5)) - 0.5) * 1.6); continue; }
        // the hull's outer face, as on the crossing: gilt mouldings, a blue band with its ports, a wale, oak strakes, weed at the water. The forecastle's own side stands above it, red with a gilded vine
        const fr = fc || brk, vb = y - yn - (fr ? Math.round(L.NR - (L.WL - wl) - yn) : 0), low = wl - y, bowx = x < L.BW; let s = HUL, t = 16;
        if (fr && vb < 0) { const top = y - yn - capN, c = -vb - 4.2 - Math.sin(x * 0.5) * 1.7; if (top < 1) { s = GOLD; t = 20; } else { s = PAINT; t = 15 - Math.min(5, Math.max(0, 3 - top) * 2); if (vb === -1) t = 8; else if (x < L.BW - 12) { if (Math.abs(vb + 4) < 1) { s = GOLD; t = 19; } } else if (Math.abs(c) < 0.8 && top > 2) { s = GOLD; t = 23; } else if (Math.cos(x * 0.5) > 0.9 && Math.abs(c) < 2.4 && top > 2) { s = GOLD; t = 16; } } }
        else { const hi = Math.floor(fr ? vb - 4 : y - yn - capN), gp = fr ? null : nport(x); if (gp != null && hi < 9) { const e = Math.abs(gp); s = e > 5 || hi === 8 ? GOLD : INK; t = e > 5 ? (gp < 0 ? 24 : 13) : hi === 8 ? 21 : hi < 1 ? 3 : 7; if (e === 7) { s = OAKD; t = 8; } } else if (hi < 0) { s = OAK; t = [25, 20, 15, 7][vb] || 10; }
          else if (hi === 0) { s = GOLD; t = 23; } else if (hi === 1) { s = GOLD; t = 11; }
          else if (hi < 7) { s = BAND; t = [0, 0, 13, 19, 17, 15, 12][hi]; const u = ((x - L.FX) % 56 + 56) % 56, free = !fr && x < L.BX - 4 && !nguns.some((q) => Math.abs(q - (x - u + 30)) < 19);
            if (free && u >= 25 && u < 35) { const e = u === 25 || u === 34 || hi === 2 || hi === 6; s = e ? GOLD : u > 27 && u < 32 && hi > 2 ? IRON : INK; t = e ? (hi === 6 || u === 34 ? 12 : 22) : s === IRON ? (u === 28 ? 24 : 13) : 6; } else if ((!fr || x > 44) && x < L.BX && Math.abs(u - 2) + Math.abs(hi - 4) < 3) { s = GOLD; t = 22 - Math.abs(hi - 4) * 3; } }
          else if (hi === 7) { s = GOLD; t = 18; } else if (hi < 11) { s = OAKD; t = [22, 14, 7][hi - 8]; } else { const q = (hi - 11) % 3; t = q === 0 ? 20 : q === 1 ? 15 : 9; } }
        if (bowx && s !== GOLD) t += 3 * Math.sin(clamp((x - L.SX) / (L.BW - L.SX), 0, 1) * PI) - 1.5; // the bow's flank rounds: a sheen along its middle
        if (low < 2.2) { s = WEED; t = low < 1.1 ? 7 : 13; }
        put(x, y, s, t);
      }
    }
    // -- cast shade and light on the planks: the sun is high on the upper left, beyond the far rail --
    const ln = Math.round(12 * (0.7 + 0.3 * Q.sun)); for (let x = L.FX; x < L.TIP - 7; x++) { const y0 = hgt[x]; for (let d = 0; d < ln; d++) { const q = x - Math.round(d * 0.7), hole = q >= 0 && q < W && PORTX[q] > -7 && PORTX[q] < 6 && PORTX[q] !== -99 && d > 2 && d < 9; if (!hole) cast(x, y0 + d, d < 2 ? 1.3 : d === ln - 1 ? 0.45 : 0.95); } }
    for (let x = 14; x < L.FB - 4; x++) for (let d = 0; d < 9; d++) cast(x, hgt[x] + d, d < 2 ? 1.2 : 0.8);
    for (let y = L.DK; y < L.NR; y++) { const gap = y > L.MID - 12 && y < L.MID + 2, w = gap ? 13 : 21, e = Math.round(Math.sin(y * 0.9) * 0.4); for (let d = 0; d < w + e; d++) cast(L.FX + d, y, d < 5 ? 1.35 : d > w - 2 ? 0.5 : 1); if (!gap) { const q = (y - L.DK) % 7; if (q === 0) for (let d = w; d < w + 7; d++) for (const k of [0, 1, 2]) cast(L.FX + d, y + k + (d > w + 3 ? 1 : 0), 0.5); for (let d = w + 7; d < w + 10; d++) cast(L.FX + d, y, 0.75); } } // the forecastle's, and its balustrade's
    // lamplight out of the windows and the door
    { for (let yy = L.DK; yy < L.NR; yy++) { const per = yy >= L.MID ? yy - L.MID + 200 : yy - L.DK + 6; if (Math.floor(per / 22) % 2 === 0 && per % 22 === 13 && !(yy > L.MID - 16 && yy < L.MID + 44) && yy < L.NR - 8) glow(L.FX + 6, yy + 4, 13, 8, 0.24 * Q.lit); } glow(L.FX + 9, L.MID + 33, 20, 11, 0.42 * Q.lit); }

    // -- set into the deck: a compass rose in two woods between the masts, and somebody's game chalked on the planks --
    { const cx = Math.round((mastX[0] + mastX[1]) / 2), cy = L.MID + 4, rx = 27, ry = 17; for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const u = x / rx, v = y / ry, d = Math.hypot(u, v); if (d > 1) continue; const j = (cy + y) * W + cx + x; if (DK[j] !== 1) continue; const a = Math.atan2(v, u), k = a / TAU * 8 + 8, f = k - Math.floor(k), n = Math.round(k) % 8, near = f < 0.5 ? f : 1 - f, side = f < 0.5, lng = n % 2 === 0; let s = 0, t = 0;
        if (d > 0.93) { s = WALNUT; t = -3; } else if (d > 0.84 && d < 0.93) { s = MAPLE; t = Math.round(a / TAU * 32) % 4 === 0 ? -4 : 1.4; } else { const L9 = lng ? 0.83 : 0.55, w = near * TAU / 8, r9 = L9 * Math.sin(0.27) / Math.sin(0.27 + w); if (d < r9) { s = side ? WALNUT : MAPLE; t = side ? -3.4 : 2.6; } else if (d < 0.42 && d > 0.36) { s = WALNUT; t = -2.4; } } if (s) { MT[j] = s; TN[j] += t; } } }
    { const x0 = Math.round(W * 0.235), y0 = L.NR - 46, w = 29, h = 18, dot = (x, y) => { const j = Math.round(y) * W + Math.round(x); if (DK[j] === 1 && hash(j * 7) > 0.16) { MT[j] = CANV; TN[j] = mix(TN[j], 18, 0.55); } }, ring = (k) => { for (let x = k * 5; x <= w - 1 - k * 5; x++) { dot(x0 + x, y0 + k * 3); dot(x0 + x, y0 + h - 1 - k * 3); } for (let y = k * 3; y <= h - 1 - k * 3; y++) { dot(x0 + k * 5, y0 + y); dot(x0 + w - 1 - k * 5, y0 + y); } }; ring(0); ring(1); ring(2); for (let k = 0; k < 10; k++) { dot(x0 + k, y0 + 9); dot(x0 + w - 1 - k, y0 + 9); } for (let k = 0; k < 6; k++) { dot(x0 + 14, y0 + k); dot(x0 + 14, y0 + h - 1 - k); }
      for (const [a, b, s] of [[5, 3, PEG], [14, 3, INK], [24, 9, PEG], [10, 11, INK], [14, 17, PEG]]) { put(x0 + a, y0 + b, s, 15); put(x0 + a + 1, y0 + b, s, 11); DK[(y0 + b) * W + x0 + a] = 1; } }
    { const x0 = patch.x + 9, y0 = L.DK + MR.r.indexOf(patch.r + 1) + 1; for (let y = 0; y < 8; y++) for (let x = 0; x < 13; x++) { const e = x === 0 || y === 0, f = x === 12 || y === 7, n = (x === 1 || x === 11) && (y === 1 || y === 6) || (x === 6 && (y === 1 || y === 6)); put(x0 + x, y0 + y, COPR, n ? 7 : e ? 21 : f ? 9 : 15 + (x + y) % 9 * 0.35); } }

    // -- the cargo hatch: coaming, grating with the hold's lamps under it, a tarpaulin folded back over one end --
    { const hx = Math.round(W * 0.33), hy = L.MID - 12, w = 38, h = 22; glow(hx + 19, hy + 12, 40, 23, 0.2 * Q.lit); for (let k = 0; k < 5; k++) castBox(hx + 4, hy + h + 4 + k, w + k - 1, 1, k < 3 ? 1 : 0.5); for (let k = 0; k < 6; k++) castBox(hx + w + k, hy + 4 + k, 1, h - 1, k < 4 ? 1 : 0.5);
      ink(hx - 1, hy - 1, w + 2, h + 7); box(hx, hy, w, h, OAK, 18); box(hx, hy, w, 1, OAK, 27); box(hx, hy, 1, h, OAK, 25); box(hx + w - 1, hy, 1, h, OAK, 11); box(hx + 2, hy + 2, w - 4, 1, DARK, 6);
      for (let y = hy + 3; y < hy + h - 2; y++) for (let x = hx + 3; x < hx + w - 3; x++) { const a = (x - hx) % 4, b = (y - hy) % 4, d = Math.hypot((x - hx - 14) / 17, (y - hy - 11) / 9); if (a < 2) put(x, y, OAKD, (a ? 13 : 21) - (b === 3 ? 4 : 0)); else if (b === 3) put(x, y, OAKD, 19); else put(x, y, d < 1.15 ? LAMP : DARK, d < 0.5 ? 17 : d < 0.85 ? 11 : d < 1.15 ? 5 : 5); }
      box(hx, hy + h - 2, w, 2, OAK, 23); box(hx, hy + h, w, 5, OAKD, 14); box(hx, hy + h, w, 1, OAKD, 20); box(hx, hy + h + 4, w, 1, OAKD, 6); for (let x = hx + 4; x < hx + w; x += 10) { box(x, hy + h + 1, 3, 3, IRON, 12); put(x, hy + h + 1, IRON, 24); }
      for (let y = -2; y < h + 5; y++) for (let x = 26; x < w + 3; x++) { const l = 27 + Math.round(Math.sin(y * 0.8) * 1.2 + (y > h - 1 ? 1 : 0)); if (x < l) continue; const e = x === l, f = Math.sin(x * 1.05 + Math.sin(y * 0.35) * 1.6); put(hx + x, hy + y, e ? OAKD : CANV, e ? 5 : (y >= h ? 11 : 17) + f * 4 + (y === -2 ? 5 : 0) + (x === l + 1 ? 6 : 0) - (x > w ? 4 : 0) - (y === h + 4 ? 5 : 0)); } // the tarpaulin
      for (let y = -2; y < h + 5; y++) if (y % 6 === 2) put(hx + 30, hy + y, IRON, 8); }

    // -- on a tall screen a second grating, flat in the planks --
    if (L.NR - L.DK > 240) { const x0 = Math.round(W * 0.6), y0 = Math.round(mix(L.MID, L.NR, 0.56)), w = 41, h = 23; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const e = x < 2 || y < 2 || x > w - 3 || y > h - 3, a = (x - 2) % 4, b = (y - 2) % 4, j = (y0 + y) * W + x0 + x; put(x0 + x, y0 + y, e ? WALNUT : a < 2 || b === 3 ? OAKD : DARK, e ? (x === 0 || y === 0 ? 10 : 18) : a === 0 ? 21 : a === 1 || b === 3 ? 16 : 6); DK[j] = 1; } }

    // -- the helm's grating, flat under the wheel --
    { const x0 = L.TIP - 65, x1 = L.TIP - 9, y0 = L.MID - 9, y1 = L.MID + 17; castBox(x0 + 3, y1 + 3, x1 - x0 - 2, 2, 0.9); ink(x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 4); box(x0, y0, x1 - x0, y1 - y0, OAK, 17); box(x0, y0, x1 - x0, 1, OAK, 26); box(x0, y0, 1, y1 - y0, OAK, 24); box(x0, y1, x1 - x0, 2, OAKD, 13);
      for (let y = y0 + 2; y < y1 - 2; y++) for (let x = x0 + 2; x < x1 - 2; x++) { const a = (x - x0) % 3, b = (y - y0) % 3; put(x, y, OAKD, a === 0 ? 21 : b === 0 ? 18 : 7); } }

    // -- fife rails round the masts' feet: posts, a pinned rail across the front, hanks hanging, the mast's canvas coat --
    for (const mx of mastX) { const y = L.MID - 4; castEll(mx + 9, y + 9, 19, 6, 0.9); drum(mx, y + 2, 7, 4, 2, CANV, (u) => 13 - u * 5, (u) => 17 - u * 4); for (const sd of [-13, 11]) { ink(mx + sd - 1, y - 9, 5, 20); box(mx + sd, y - 8, 3, 18, OAK, 14); box(mx + sd, y - 8, 1, 18, OAK, 22); box(mx + sd, y - 9, 3, 2, GOLD, 24); }
      ink(mx - 15, y + 3, 31, 4); box(mx - 14, y + 4, 29, 2, OAK, 16); box(mx - 14, y + 3, 29, 1, OAK, 27); for (let x = mx - 11, k = 0; x <= mx + 11; x += 4, k++) { put(x, y + 2, PEG, 27); put(x, y + 1, PEG, 22); if (k % 3 !== 1) for (let v = 0; v < 5; v++) { put(x - 1, y + 4 + v, ROPE, 17); put(x, y + 4 + v, ROPE, v === 0 ? 23 : 7); put(x + 1, y + 4 + v, ROPE, v === 4 ? 7 : 13); } } }

    coil(Math.round(W * 0.47) - 25, L.MID + 17, 7); coil(Math.round(W * 0.74) + 26, L.MID - 16, 7); coil(L.FX + 21, L.DK + 21, 6); coil(Math.round(W * 0.66), L.NR - 9, 6); coil(Math.round(W * 0.93), L.DK + 20, 6);

    // -- the forecastle: its balustrade, the stairs, bitts, the capstan with its cable, cathead and anchor --
    const SY0 = L.MID - 16, runs = [[L.DK + 2, SY0 - 1], [SY0 + 12, L.NR - 3]], newel = (yy) => { const y = Math.round(yy) - E; for (let k = 0; k < 12; k++) { const x = L.FB - 3 - Math.round(k * 0.62); ink(x - 1, y - k, 6, 1); } for (let k = 0; k < 11; k++) { const x = L.FB - 3 - Math.round(k * 0.62); put(x, y - k, OAK, 26); put(x + 1, y - k, OAK, 20); put(x + 2, y - k, OAK, 15); put(x + 3, y - k, OAK, 9); } const x = L.FB - 10; ink(x - 1, y - 15, 6, 5); box(x, y - 14, 4, 3, GOLD, 18); put(x, y - 14, GOLD, 26); put(x + 1, y - 14, GOLD, 31); put(x + 3, y - 12, GOLD, 9); };
    for (const [a, b] of runs) { for (let y = a - E - 9; y < b - E - 6; y++) for (let k = 0; k < 10; k++) { const x = L.FB - 9 + k, yy = y + 7 - (k < 4 ? 3 : 0); if (yy < b - E) cast(x, yy, k < 7 ? 1.25 : 0.7); } // the balustrade leans as the wall under it does: turned posts from the deck's edge up to the capping rail
      for (let yy = a + 7; yy < b - 3; yy += 7) for (let k = 0; k < 8; k++) { const x = L.FB - 1 - Math.round(k * 0.85), y = yy - E - k, fat = k > 1 && k < 5; put(x, y + 1, INK, 10); put(x, y, GOLD, k === 0 ? 11 : fat ? 26 : 19); if (fat) put(x + 1, y, GOLD, 13); }
      for (let y = a - E - 10; y < b - E - 8; y++) { put(L.FB - 11, y, INK, 9); for (let k = 0; k < 4; k++) put(L.FB - 10 + k, y, OAK, [27, 22, 17, 10][k] - ((y + 3) % 41 === 0 ? 5 : 0)); put(L.FB - 6, y, INK, 9); } newel(a === runs[0][0] ? b : a); } // (at its other ends the lanterns' posts stand: RIG)
    { const n = 5, x0 = L.FX - 1, x1 = L.FX + 10, top = SY0 + 2, dep = 6, foot = top + n * dep, off = (h) => -Math.round(h * (L.FX - L.FB) / E); for (let y = top; y <= foot + 2; y++) for (let d = 0; d < 8; d++) cast(x1 + 1 + d, y + 1, d < 6 ? 1.3 : 0.7);
      // (each step is seen as far to the left as the wall beside it at its height: the top one meets the deck up there. Until 29 Dec they went straight up, and ended in the air a stride away from it)
      for (let k = n; k >= 1; k--) { const h = k * E / n, yy = top + (n - k) * dep, a = x0 + off(h), b = x1 + off(h), ya = Math.round(yy - h), yb = Math.round(yy + dep - h), rs = Math.round(E / n);
        for (let y = yy; y < yy + dep; y++) for (let q = 0; q <= Math.round(h); q++) { const x = x1 + off(q); if (k === n && y === yy) ink(x + 1, y - q - 1, 1, 2); put(x, y - q, PAINT, q < 1 ? 5 : 12 - q * 0.25); put(x - 1, y - q, PAINT, q < 1 ? 5 : 12 - q * 0.25); } // its side, down to the main deck
        ink(a, ya - 1, b - a + 1, yb - ya + rs + 2); for (let y = ya; y < yb; y++) for (let x = a; x < b; x++) put(x, y, WOOD[2], (y === ya ? 24 : 19) - (y === yb - 1 ? 3 : 0) - (x < a + 2 ? 4 : 0) + (x > a + 4 && x < b - 2 && y !== yb - 1 ? 2 : 0)); box(a, yb, b - a, rs, PAINT, 12); box(a, yb + rs - 1, b - a, 1, PAINT, 6); }
      const P = []; for (let k = 0; k <= n; k++) { const h = k * E / n, x = x1 - 1 + off(h), y = Math.round(top + (n - k) * dep + 1 - h); ink(x - 1, y - 9, 3, 9); box(x, y - 9, 1, 9, GOLD, k ? 19 : 22); P.push([x, y - 9]); } // the handrail on its outer side
      for (let k = 0; k < n; k++) for (let i = 0; i <= 12; i++) { const x = Math.round(mix(P[k][0], P[k + 1][0], i / 12)), y = Math.round(mix(P[k][1], P[k + 1][1], i / 12)); put(x - 2, y, INK, 8); put(x - 1, y, OAK, 27); put(x, y, OAK, 20); put(x + 1, y, OAK, 12); put(x + 2, y, INK, 8); }
      for (const [x, y, w] of [[P[0][0], P[0][1], 12], [P[n][0], P[n][1], 9]]) { ink(x - 3, y - 3, 6, w + 3); box(x - 2, y - 2, 4, w + 1, OAK, 15); box(x - 2, y - 2, 1, w + 1, OAK, 24); box(x - 2, y - 3, 4, 3, GOLD, 19); put(x - 1, y - 3, GOLD, 30); } }
    { const cx = 36, cy = C + 28; // the capstan (its bars turn clear of the balustrade)
      castEll(cx + 7, cy + 5, 13, 6, 1); drum(cx, cy, 10, 6, 1, OAKD, () => 9, (u, v) => 15 - u * 3 - v * 3); drum(cx, cy - 1, 6, 3.4, 9, OAK, (u, v) => (Math.round((u + 1) * 6) % 3 === 0 ? 8 : 18 - u * 8) - (v < 1 ? 6 : 0), 12);
      const spoke = (near) => { for (const a of near ? [0.16, PI - 0.16] : [-0.62, 0.62 - PI]) { const ca = Math.cos(a), sa = Math.sin(a) * 0.62, i1 = near ? 14 : 16; for (let i = 6; i <= i1; i++) cast(cx + ca * i + 7, cy + 4 + sa * i, 0.7); bar(cx + ca * 7, cy - 11 + sa * 7, cx + ca * i1, cy - 11 + sa * i1, OAKD, 27); } }; spoke(false);
      drum(cx, cy - 10, 8, 4.6, 3, OAK, (u, v) => (v === 0 ? 24 : Math.round((u + 1) * 8) % 4 === 0 ? 5 : 15) - u * 5, (u, v) => { const d = Math.hypot(u, v), a = Math.atan2(v, u); return d > 0.82 ? 25 - u * 4 : d < 0.62 && Math.cos(a * 5) > 0.2 ? 27 : 18 - u * 2; }); box(cx - 1, cy - 15, 3, 2, GOLD, 25);
      for (let i = 0; i <= 26; i++) { const u = i / 26, x = Math.round(mix(cx - 7, L.SX + 11, u)), y = Math.round(mix(cy - 3, C + 9, u) + Math.sin(u * PI) * 3); put(x, y, ROPE, i % 2 ? 21 : 12); put(x, y + 1, ROPE, i % 2 ? 9 : 15); cast(x + 1, y + 2, 0.8); }
      spoke(true); }
    { const x = L.SX + 21, y = C - 7; castBox(x + 3, y - 1, 6, 3, 0.9); ink(x - 1, y - 12, 6, 14); box(x, y - 11, 4, 12, OAK, 13); box(x, y - 11, 1, 12, OAK, 22); box(x, y - 11, 4, 2, GOLD, 24); box(x, y - 9, 4, 1, GOLD, 9); castBox(x + 3, C + 4, 9, 3, 0.9); coil(43, C - 21, 6); } // the bitts that hold the bowsprit's heel: the far post of them (the near one stands before it: RIG sprit)
    { const ax = 40, o = cols(L, ax), ny = Math.round(o[2]), at = mood === 'fishing'; ink(ax - 5, ny - 7, 9, 14); for (let y = 0; y < 12; y++) for (let k = 0; k < 7; k++) put(ax - 4 + k, ny - 6 + y, OAK, [23, 25, 20, 17, 15, 12, 8][k] - (y % 5 === 0 ? 3 : 0)); box(ax - 4, ny + 3, 7, 4, GOLD, 17); box(ax - 3, ny + 3, 5, 1, GOLD, 26); put(ax - 1, ny + 4, INK, 8); put(ax - 2, ny + 5, GOLD, 28); put(ax, ny + 5, GOLD, 28); // the cathead, a gilded cat's face on its end
      // the anchor hangs from it, before her side: its shade falls on the planks behind it
      if (!at) { const M = ['.......II........', '......I..i.......', '......I..i.......', '.......ii........', '..WWWWWWWWWWWWW..', '..wwwwwwwwwwwww..', '.......Ii........', '.......Ii........', '.......Ii........', '.......Ii........', '.......Ii........', '.I.....Ii.....I..', 'III....Ii....IId.', 'IIii...Ii...IIid.', 'Iiid...Ii...Iiid.', '.Iid...Ii...Iid..', '..Iid..Ii..Iid...', '...IiidIidIid....', '....iiiIiiid.....', '......diid.......', '.......dd........'], K = { I: [IRON, 25], i: [IRON, 15], d: [IRON, 8], W: [OAKD, 24], w: [OAKD, 13] }, x0 = ax - 9, y0 = ny + 7, each = (f) => M.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (K[r[x]]) f(x0 + x, y0 + y, K[r[x]]); });
        const dim = new Set(); each((x, y) => { for (const [i, k] of [[2, 2], [3, 3], [3, 2]]) { const j = (y + k) * W + x + i; if (y + k < H && MT[j] && !dim.has(j)) { dim.add(j); TN[j] -= 7; } } }); each((x, y) => ink(x - 1, y, 3, 1)); each((x, y) => ink(x, y - 1, 1, 3)); each((x, y, [q, t]) => put(x, y, q, t)); }
      const hx = 27, hz = Math.round(cols(L, hx)[2]) + 12; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.hypot(x, y); if (d < 4.4) put(hx + x, hz + y, d < 2.4 ? INK : GOLD, d < 2.4 ? 5 : 19 - (x + y) * 1.6); } }

    // -- wet: a cold sheen in long broken streaks, more by the rails --
    if (Q.wet) for (let y = L.DK - E; y < L.NR; y++) for (let x = L.SX; x < L.TIP - 7; x++) { const j = y * W + x; if (!DK[j]) continue; const v = y - L.DK + (DK[j] === 2 ? E : 0), rows = DK[j] === 2 ? FR : MR, r = rows.r[v], o = rows.o[v], ed = Math.max(0, 1 - (y - L.DK) / 40, 1 - (L.NR - y) / 34); TN[j] -= Q.wet * (ed > 0.5 ? 1.8 : 1);
        if (o > 0 && o < 4) { const n = vn(x / 38 + r * 0.31, y / 26, s0 + 300) * 0.75 + hash(s0 + r * 5 + o * 3 + ((x + r * 13) >> 4)) * 0.25 + ed * 0.1; if (n > 0.56 + o * 0.035) WT[j] = o === 1 ? 1 : 0.55; }
const p = Q.wet > 0.5 ? vn(x / 44, y / 7, s0 + 811) + ed * 0.05 : 0; if (p > 0.84) { TN[j] = Math.min(TN[j], 14) - 3.4; WT[j] = p > 0.88 && ((y + (x >> 4)) % 3 === 0) && hash((x >> 3) * 5 + y * 31) > 0.3 ? 1 : 0.22; } } // the planks darker, a sheen along the upper edge of each, a few puddles with the sky in them
    // -- the picture: tones to colours --
    const [c, g] = A.canvas(W, H), im = g.createImageData(W, H), d = im.data, lp = hex(Q.lamp), sky = Q.sky || [214, 236, 240], sh = 6.2 * Q.sun + 1.6;
    for (let j = 0, i = 0; j < N; j++, i += 4) { const s = MT[j]; if (!s) continue; const l = LT[j], w = WT[j], t = clamp(Math.round(TN[j] - SD[j] * sh * (1 - l * 0.6)), 0, 32), q = S[s][t], a = w * (0.16 + 0.2 * Q.wet) * (1 - Math.min(1, SD[j]) * 0.6); d[i] = mix(mix(q[0], sky[0], a), lp[0], l * 0.8); d[i + 1] = mix(mix(q[1], sky[1], a), lp[1], l * 0.8); d[i + 2] = mix(mix(q[2], sky[2], a), lp[2], l * 0.8); d[i + 3] = 255; }
    g.putImageData(im, 0, 0);

    // -- the bow: both rails run into a stem post that follows the hull's leading edge down to the water, a gilded scroll carved on its head (the bowsprit goes out over it) --
    { const top = Math.round(cols(L, L.SX)[0]), F = Hy.sheet({ w: 48, h: 110, x: 16, y: 10 }), au = '#dca63c', wd = '#8a5a34', ed = [[0.6, 0, 2.3], [0.2, 9, 2.4]]; for (const u of [1.5, 4, 6.5, 8.5, 10.5, 12.5]) { const o = cols(L, L.SX + u); ed.push([u + 0.6, o[3] - top - 0.6, u < 7 ? 2.4 : 2.4 - (u - 6.5) * 0.3]); } // (x 0 is SX, y 0 the rails' top)
      F.part('stem', { z: 0 }); F.tube(ed, wd, {}); F.part('scroll', { z: 4 }); F.tube([[2.4, 25, 0.9], [0.4, 21, 1.5], [-2.8, 17.5, 1.9], [-5, 13.6, 2], [-4.6, 9.8, 1.8], [-1.4, 8.6, 1.5], [0.6, 11, 1.2], [-0.8, 13.2, 1]], au, {}); F.part('cap', { z: 5 }); F.tube([[-1.8, -0.4, 1.4], [3, -0.4, 1.4]], au, {});
      const o = F.done({ line: '#1c1014' }); g.drawImage(o.c, L.SX - o.ax, top - o.ay);
      if (mood === 'fishing') { const hx = 27, hz = Math.round(cols(L, hx)[2]) + 12, dot = (x, y, w, s, t) => { g.fillStyle = `rgb(${S[s][t].map(Math.round).join()})`; g.fillRect(x, y, w, 1); }; let x = hx, y = hz; for (let k = 0; k < 40; k++) { x = hx - Math.round(k * 0.35); y = hz + k; dot(x - 1, y, 4, INK, 9); dot(x, y, 1, ROPE, k % 3 ? 20 : 11); dot(x + 1, y, 1, ROPE, k % 3 ? 12 : 7); } dot(x - 4, y + 1, 9, SEA2, 24); dot(x - 2, y + 2, 5, SEA2, 18); } } // (at anchor: her cable, out of the hawse hole and past the stem on this side of it, down into the water)
    const out = { c, L, seam, stan, light: Q }; CACHE.set(key, out); return out;
  }
  const masts = (W) => [Math.round(W * 0.47), Math.round(W * 0.74)];


  // one tongue of fire on the planks: size 1..4, three shapes, six pictures of its flicker
  function deckFlame(sz, v, fr) { sz = Math.max(1, sz); const key = `dfl:${sz}:${v}:${fr}`; if (CACHE.has(key)) return CACHE.get(key);
    const h = [0, 5, 8, 11, 14, 17][sz], w = [0, 4, 6, 7, 8, 9][sz], [c, g] = A.canvas(w + 7, h + 3), cx = (w + 6) / 2, a = fr / 6 * PI * 2 + v * 2.1, hh = h * (0.88 + 0.12 * Math.sin(a + v));
    const wide = (u) => (u < 0.28 ? 0.62 + u * 1.36 : Math.pow(1 - (u - 0.28) / 0.72, 1.12)), bend = (u) => Math.sin(a + u * 2.6) * u * u * (1.4 + h * 0.09) + (v - 1) * u * 1.6; // (a foot, a belly, a drawn-out tip that licks from side to side)
    for (const [col, kw, kh] of [['#c43a0e', 1, 1], ['#ff7420', 0.74, 0.86], ['#ffb636', 0.46, 0.62], ['#fff4b4', 0.22, 0.36]]) { g.fillStyle = col; const H1 = Math.round(hh * kh); for (let y = 0; y < H1; y++) { const u = y / H1, wd = w / 2 * kw * wide(u), mx = cx + bend(y / hh), x0 = Math.round(mx - wd), x1 = Math.max(x0 + 1, Math.round(mx + wd)); g.fillRect(x0, h + 2 - y, x1 - x0, 1); } }
    if (sz > 2 && (fr + v * 2) % 6 < 2) { g.fillStyle = '#ff9a3a'; g.fillRect(Math.round(cx + bend(1) + (v - 1)), Math.max(0, Math.round(h + 1 - hh - 1 - (fr + v * 2) % 6)), 1, 1); } // a spark off its tip
    CACHE.set(key, c); return c; }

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

  // one row of the sea round the deck: the crossing's waves, seen from higher up. q: 0 far .. 4 near, v: which of four
  const deckRow = (M, foam, q, v) => { const amp = 0.9 + M.chop * 0.75; return ART.strip(4 + v, 12, G.Hy.mix(M.sea[0], M.sea[1], q / 4), M.sea[2], G.Hy.mix(M.sea[0], '#04101a', 0.5), foam, amp, Math.ceil(9 + amp * 3 + 4), 40 + v); };
  // <<RIG
  // ---------------------------------------------------------------------------------------------------------
  // what stands, hangs and lives on her deck: masts and rigging, the feet of her sails and their shadows, guns, stores, lanterns, flags, the cat and the gulls.
  // Light from the upper left, nine clean tones and one dark line, as the crossing's ships (ART) and the hydra (js/hyart.js). Every picture is painted once and
  // kept (CACHE); a scene that opens has them made while the screen is black (T.ready: a list of small jobs), else each is made when it is first asked for.
  //   RIG.fit(T, o) -> the painters G.ShipTerrain calls: under(ctx, t) what lies under everyone, props(out, t) what is sorted among the units, ambient(ctx, t), update(dt), stir()
  // ---------------------------------------------------------------------------------------------------------
  const RIG = (() => {
    const TAU = PI * 2, S0 = Math.sin, fr = (v) => v - Math.floor(v), LINE = '#1a100a', keep = (k, f) => { k = 'rg:' + k; let v = CACHE.get(k); if (!v) CACHE.set(k, v = f()); return v; };
    const TONES = new Map(), R = (c, t) => { let r = TONES.get(c); if (!r) TONES.set(c, r = G.Hy.ramp(c)); return r[t < 0 ? 0 : t > 8 ? 8 : t | 0]; }, css = (c, t) => { const v = R(c, t); return '#' + [v & 255, (v >> 8) & 255, (v >> 16) & 255].map((n) => n.toString(16).padStart(2, '0')).join(''); };
    const OAK = '#8c5226', PALE = '#b5803e', DARK = '#5a351c', IRON = '#40404e', BRONZE = '#ae7022', GOLD = '#dca63c', ROPE = '#c2a26c', TAR = '#33261c', CLOTH = '#e8dcc0', BLUE = '#2f6496', RED = '#b03a2c';
    const frames = ART.frames; if (G.Mem && G.Mem.add) G.Mem.add(() => { for (const k of [...CACHE.keys()]) if (String(k).startsWith('rg:')) CACHE.delete(k); }); // (painted again as needed)
    // a picture pixel by pixel: f(x, y) -> a colour (R(col, tone)) or 0; (ax, ay): its foot; one dark line round it
    function pic(w, h, ax, ay, f, line = LINE) { const W = w + 2, H = h + 2, [c, g] = A.canvas(W, H), im = g.createImageData(W, H), O = new Uint32Array(im.data.buffer), P = new Uint32Array(W * H), L = R(line, 4);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) P[(y + 1) * W + x + 1] = f(x, y) || 0;
      for (let y = 0, j = 0; y < H; y++) for (let x = 0; x < W; x++, j++) O[j] = P[j] || (line && ((x && P[j - 1]) || (x < W - 1 && P[j + 1]) || (y && P[j - W]) || (y < H - 1 && P[j + W])) ? L : 0);
      g.putImageData(im, 0, 0); return { c, g, ax: ax + 1, ay: ay + 1 }; }
    // the same from rows of letters, pal: letter -> colour
    const map = (rows, pal, ax, ay, line) => pic(Math.max(...rows.map((r) => r.length)), rows.length, ax, ay, (x, y) => { const k = rows[y][x]; return k && k !== '.' && k !== ' ' ? R(pal[k][0], pal[k][1] == null ? 4 : pal[k][1]) : 0; }, line);
    // painted in the hydra's way
    const hy = (w, h, x, y, f) => { const S = G.Hy.sheet({ w, h, x, y, small: 1 }); f(S); const r = S.done({ line: LINE }); return { c: r.c, g: r.c.getContext('2d'), ax: Math.round(r.ax), ay: Math.round(r.ay) }; };
    const put = (g, p, x, y) => g.drawImage(p.c, Math.round(x) - p.ax, Math.round(y) - p.ay);
    const tint = (nx, ny) => { const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)); return 2.7 + (nx * -0.42 + ny * -0.72 + nz * 0.55) * 4.3; }; // (how light a face is)

    // ---------- the stores ----------
    // an upright cask: rx half its width, h its height; its lid on top (or open: what is in it)
    function cask(rx, h, o = {}) { const ry = rx * 0.42, bl = o.bulge == null ? 1.5 : o.bulge, w = Math.ceil((rx + bl) * 2) + 1, cx = w / 2, H = Math.ceil(h + ry * 2), wd = o.wood || OAK, hoops = o.hoops || [0.12, 0.3, 0.7, 0.88];
      return pic(w, H, Math.floor(cx), H - 2, (x, y) => { const X = x + 0.5 - cx, Y = y + 0.5 - ry, e = (X / rx) ** 2 + (Y / ry) ** 2; if (e < 1) { const e2 = (X / (rx - 1.2)) ** 2 + (Y / (ry - 0.8)) ** 2; if (e2 > 1) return R(wd, Y < 0 ? 5 : 7); if (o.fill) return o.fill(X, Y, e2); return R(wd, (Y < -ry * 0.4 ? 3 : 5) - (Math.abs(fr(X / 3.4 + 0.5) - 0.5) < 0.14 ? 2 : 0)); }
        let v = clamp(Y / h, 0, 1), s = 0; for (let i = 0; i < 2; i++) { const W = rx + bl * S0(PI * v); s = X / W; if (Math.abs(s) >= 1) return 0; v = (Y - ry * Math.sqrt(1 - s * s)) / h; } if (v < 0 || v > 1) return 0;
        const u = Math.asin(s) * rx / 3 + 20, t = tint(s * 0.95, 0.12), k = hoops.findIndex((q) => Math.abs(v - q) * h < 0.85); if (k >= 0) return R(o.iron || IRON, s < -0.3 && s > -0.62 ? 6 : t + (v < hoops[k] ? 0.6 : -0.4)); return R(wd, t + (hash((u | 0) * 13) - 0.5) * 1.3 - (fr(u) < 0.34 ? 1.5 : 0)); }); }
    // a box seen from the front and above: w, h its front, d how deep its lid looks; f(face, x, y, w, h) -> colour ('top' or 'front')
    const boxed = (w, h, d, f) => pic(w, h + d, w >> 1, h + d - 1, (x, y) => (y < d ? f('top', x, y, w, d) : f('front', x, y - d, w, h)));
    const crate = (w, h, d, o = {}) => boxed(w, h, d, (k, x, y, W, H) => { const c = o.c || '#a46a32'; if (o.rope && (Math.abs(x - (W >> 1)) < 1 || (k === 'front' && y === 5 && 1))) return R(ROPE, k === 'top' ? 7 : (x + y) % 3 ? 5 : 3); if (k === 'top') return R(c, 6 - (y % 3 === 2 ? 2 : 0) - (x === 0 || x === W - 1 ? 1 : 0) + (y === 0 ? -1 : 0) + (hash(x * 3 + y * 57) < 0.12 ? -1 : 0));
      const side = x < 3 || x > W - 4, rim = y < 2 || y > H - 3; if (side || rim) return R(c, 4 - (x === 2 || (x === W - 1) || (y === 1 && !side) || y === H - 1 ? 2 : 0) + (x === 0 || y === 0 ? 1 : 0)); const dg = Math.abs((x - 3) / (W - 7) - (H - 3 - y) / (H - 5)) * (W - 7); if (!o.mark && dg < 1.6) return R(c, dg < 0.8 ? 5 : 2);
      if (o.mark) { const m = o.mark(x - W / 2 + 0.5, y - H / 2 + 0.5); if (m) return R('#4a2c1c', 3); } return R(c, 3 - (y % 3 === 1 ? 1.6 : 0) + (hash(y * 7 + (x >> 2)) - 0.5) * 1.4); });
    const anchor = (X, Y) => (Math.abs(X) < 0.6 && Y > -3 && Y < 3) || (Math.abs(Y + 1.5) < 0.6 && Math.abs(X) < 2) || (Math.abs(Y - (3 - X * X * 0.22)) < 0.7 && Math.abs(X) < 3.4);
    const BALL = ['.mm.', 'mhmd', 'mmdd', '.dd.'], BPAL = { h: [IRON, 8], m: [IRON, 5], d: [IRON, 2] }, ball = () => keep('ball', () => map(BALL, BPAL, 2, 3, '#101016'));
    // cannonballs on their rack: rows of them, one on another
    const shot = (n, rows, left = 99) => { const w = n * 5 + 3, b = ball(), h = rows * 4 + 5, [c, g] = A.canvas(w + 2, h); g.fillStyle = LINE; g.fillRect(0, h - 5, w + 2, 5); g.fillStyle = css(OAK, 5); g.fillRect(1, h - 4, w, 1); g.fillStyle = css(OAK, 3); g.fillRect(1, h - 3, w, 2); for (let r = 0; r < rows; r++) for (let i = 0; i < n - r; i++) if (left-- > 0) put(g, b, 5 + i * 5 + r * 2.5, h - 3 - r * 4); return { c, ax: (w >> 1) + 1, ay: h - 2 }; };
    const sack = (S, x, y, r, c) => { S.part('s' + x, { z: y }); S.ball(x, y - r * 0.72, r, r * 0.8, 0, S.mat(c, { tex: 'cloth' })); S.ball(x - 0.5, y - r * 1.55, r * 0.34, r * 0.4, 0, S.mat(c, { tex: 'cloth' })); S.line(x - r * 0.4, y - r * 1.28, x + r * 0.4, y - r * 1.28, 1, '#7a4a2a', { on: 1 }); };

    // ---------- guns ----------
    const gunMat = (S) => S.mat(BRONZE, { id: 'gun', pal: ['#22140e', '#553719', '#8a5f28', '#c99a48', '#ffe9ac'], fn: (t, u, v, l) => { const m = l < -0.2 ? 2 : l < 0.02 ? 1 : l < 0.24 ? 2 : l < 0.44 ? 3 : l < 0.6 ? 4 : l < 0.67 ? 5 : 7, k = u % 7.5; return m + (k < 1 ? 2 : k < 2 ? -1.6 : k >= 6.5 ? -1 : 0); } });
    const cheek = (S) => S.mat('#7c3f28', { id: 'cheek', fn: (t, u, v, l, x, y) => t + (fr(y / 5 + 0.1) < 0.2 ? 2 : fr(y / 5 + 0.1) > 0.8 ? -1 : 0) });
    function gunUp() { const p = hy(44, 50, 22, 30, (S) => { const M = cheek(S), I = S.mat(IRON, { tex: 'metal' });
      S.part('truck', { z: 0 }); for (const s of [-1, 1]) for (const y of [-2, 9]) { S.ball(s * 9.6, y, 2.1, 3.4, 0, '#54341f'); S.dot(s * 9.6 - 0.5, y - 1, '#8a8a98'); }
      S.part('bed', { z: 1 }); S.rect(-8, -4, 16, 3, DARK, { mk: 0 }); S.rect(-8, 7.5, 16, 3, DARK, { mk: 0 }); S.rect(-5, -6, 10, 15, '#3a2416', { mk: 0 });
      S.part('cheek', { z: 5 }); for (const s of [-1, 1]) { const a = s < 0 ? -8.4 : 4.6; S.poly([[a, -9], [a + 3.8, -9], [a + 3.8, 11], [a, 11]], M, { mk: 0, bevel: 1, n: [0, -0.3] }); S.rect(a, 11, 3.8, 2.4, '#5a2c1c', { mk: 0, n: [0, 0.4] }); S.dot(a + 1.5, -4, '#a8a8b8'); S.dot(a + 1.5, 6, '#a8a8b8'); }
      S.part('gun', { z: 10 }); S.tube([[0, 8.5, 4.9], [0, 2, 4.9], [0, -6, 4.2], [0, -19, 3.4]], gunMat(S), { raw: 1, mk: 0 }); S.ball(0, 11.6, 2.1, 1.9, 0, S.mat('#8a5f28', { tex: 'metal' }), { mk: 0 }); S.dot(-0.5, 6, '#2a1608'); S.rect(-8.5, -3.5, 3.6, 2, I, { mk: 0, z: -2 }); S.rect(5, -3.5, 3.6, 2, I, { mk: 0, z: -2 }); // (its trunnions)
      S.part('tackle', { z: 14 }); for (const s of [-1, 1]) { S.path([[s * 14, -10], [s * 13.4, 2], [s * 9, 10], [s * 3, 13]], 1, ROPE, { tone: s < 0 ? 5 : 3 }); S.ball(s * 13.6, -4, 1.7, 2.2, 0, OAK, { mk: 0 }); } }); p.g.clearRect(0, 0, p.c.width, p.ay - 16); return p; } // (her muzzle is out of the port: cut off where the port's head hides it)
    function gunDown() { return hy(44, 46, 22, 24, (S) => { const M = cheek(S);
      S.part('truck', { z: 0 }); for (const s of [-1, 1]) { S.ball(s * 9.6, -8, 2.1, 3.4, 0, '#54341f'); S.dot(s * 9.6 - 0.5, -9, '#8a8a98'); }
      S.part('bed', { z: 1 }); S.rect(-8, -10, 16, 3, DARK, { mk: 0 }); S.rect(-5, -11, 10, 11, '#3a2416', { mk: 0 });
      S.part('cheek', { z: 5 }); for (const s of [-1, 1]) { const a = s < 0 ? -8.4 : 4.6; S.poly([[a, -13], [a + 3.8, -13], [a + 3.8, 0.5], [a, 0.5]], M, { mk: 0, bevel: 1, n: [0, -0.3] }); S.dot(a + 1.5, -9, '#a8a8b8'); }
      S.part('gun', { z: 10 }); S.tube([[0, -11, 4.7], [0, -4, 4.8], [0, 9, 3.9]], gunMat(S), { raw: 1, mk: 0 }); S.ball(0, -16.4, 2, 1.8, 0, S.mat('#8a5f28', { tex: 'metal' }), { mk: 0 }); S.dot(-0.5, -11, '#2a1608');
      S.part('muzzle', { z: 12 }); S.ball(0, 12, 4.4, 3.9, 0, S.mat('#8a5f28', { tex: 'metal' }), { mk: 0 }); S.ball(0, 12.4, 2.6, 2.3, 0, '#0c0806', { on: 1, mk: 0 }); S.dot(-1.6, 10.4, '#fff0c0');
      S.part('tackle', { z: 14 }); for (const s of [-1, 1]) { S.path([[s * 13.4, 0], [s * 12, -11], [s * 5, -16], [0, -17.4]], 1, ROPE, { tone: s < 0 ? 5 : 3 }); S.ball(s * 13, -4, 1.7, 2.2, 0, OAK, { mk: 0 }); } }); } // (she lies in her open port: over the rail's gap, her muzzle out beyond it)

    // ---------- lights ----------
    const FIRE = [['#fff6cc', '#ffd766', '#ee9a34', '#ffb040'], ['#f2fff8', '#8affd0', '#2fae86', '#4affb8']];
    // a ship's lantern on its iron foot: glass w wide, h high, a domed cap; g: its fire
    const lamp = (w, h, foot, gh) => { const F = FIRE[gh ? 1 : 0], W = w + 6, cx = W / 2, H = h + 11 + foot, fr0 = gh ? '#7a8a80' : GOLD; return pic(W, H, W >> 1, H - 1, (x, y) => { const X = x + 0.5 - cx, a = Math.abs(X); if (y < 3) return a < 1 ? R(fr0, y ? 5 : 8) : 0; if (y < 7) { const r = [w * 0.24, w * 0.42, w * 0.54, w * 0.6 + 0.8][y - 3]; return a < r ? R(fr0, tint(X / r * 0.9, -0.35)) : 0; } const Y = y - 7;
        if (Y < h) { const r = w / 2 - Y / h * w * 0.12; if (a > r) return 0; if (a > r - 1 || Math.abs(X) < 0.6 && w > 6) return R(fr0, X < 0 ? 5 : 2); const e = Math.hypot(X / r, (Y - h * 0.58) / (h * 0.6)); return R(e < 0.55 ? F[0] : e < 0.95 ? F[1] : F[2], 4); } if (Y < h + 2) return a < w * 0.5 ? R(fr0, Y === h ? 6 : 2) : 0; if (Y < h + 4) return a < w * 0.28 ? R(fr0, 4 - X) : 0; return a < 1.5 ? R(OAK, X < -0.6 ? 6 : X < 0.6 ? 4 : 2) : Y % 9 === 5 && a < 2.5 ? R(fr0, 4) : 0; }); };
    // the light round a lantern: three clean rings; laid on with 'lighter'
    const halo = (r, ky, gh) => keep(`halo:${r}:${ky}:${gh ? 1 : 0}`, () => { const h = Math.ceil(r * ky), [c, g] = A.canvas(r * 2 + 1, h * 2 + 1), im = g.createImageData(r * 2 + 1, h * 2 + 1), [cr, cg, cb] = rgb(gh ? '#2fae86' : '#ff9c3a'); for (let y = 0; y <= h * 2; y++) for (let x = 0; x <= r * 2; x++) { const e = Math.hypot((x - r) / (r + 0.3), (y - h) / (h + 0.3)), i = (y * (r * 2 + 1) + x) * 4; if (e > 1) continue; const q = (1 - e) * 5 + ((x + y) & 1 ? 0.25 : -0.25), k = Math.ceil(clamp(q, 0, 5)) / 5; im.data[i] = cr; im.data[i + 1] = cg; im.data[i + 2] = cb; im.data[i + 3] = 255 * k * 0.5; } g.putImageData(im, 0, 0); return { c, r, h }; });

    // ---------- the helm ----------
    function helm(i) { const a0 = (i - 2) * 0.09; return hy(48, 56, 24, 50, (S) => { const W = S.mat('#8a4f28', { tex: 'wood' }), B = S.mat(GOLD, { tex: 'metal' }), cy = -24, r = 11.5;
      S.part('foot', { z: 0 }); S.poly([[-3.4, cy + 2], [3.4, cy + 2], [5, -4], [-5, -4]], S.mat(OAK, { id: 'ft', fn: (t, u, v, l, x) => t + (x < -1.5 ? 1 : x > 2 ? -1.6 : 0) }), { mk: 0, bevel: 1 }); S.rect(-7.5, -4.5, 15, 4.5, S.mat(OAK, { tex: 'wood' }), { mk: 0, n: [0, -0.2] }); S.rect(-7.5, -5.4, 15, 1.4, B, { mk: 0, on: 1, n: [0, -0.4] }); S.line(-2, -9, 2, -9, 1, css(GOLD, 6), { on: 1 }); S.line(-1, -13, 1, -13, 1, css(GOLD, 6), { on: 1 });
      S.part('spoke', { z: 6 }); for (let k = 0; k < 8; k++) { const a = a0 + k * PI / 4 + PI / 8, c = Math.cos(a), s = S0(a); S.tube([[c * 2, cy + s * 2, 1.3], [c * 8, cy + s * 8, 1], [c * 13.4, cy + s * 13.4, 1.1], [c * 15.6, cy + s * 15.6, 1.8], [c * 18.4, cy + s * 18.4, 1.2]], S.mat(PALE, { tex: 'wood' }), { raw: 1, mk: 0 }); }
      S.part('rim', { z: 10 }); { const [X, Y] = S.at(0, cy); S.form(X - 15, Y - 15, X + 15, Y + 15, (x, y, o) => { const dx = x - X, dy = y - Y, d = Math.hypot(dx, dy), e = (d - r) / 2.5; if (Math.abs(e) >= 1) return false; o[0] = Math.sqrt(1 - e * e) * 2.4; o[1] = dx / d * e * 0.9; o[2] = dy / d * e * 0.9; o[3] = Math.atan2(dy, dx) * r; o[4] = e; return true; }, W, { mk: 0 }); for (let k = 0; k < 8; k++) { const a = a0 + k * PI / 4 + PI / 8; S.dot(Math.cos(a) * r, cy + S0(a) * r, css(GOLD, 7)); } }
      S.part('hub', { z: 14 }); S.ball(0, cy, 4, 4, 0, B, { mk: 0 }); S.ball(0, cy, 1.7, 1.7, 0, W, { on: 1, mk: 0 }); }); }
    // the compass in its lit box
    const binnacle = (gh) => { const F = FIRE[gh ? 1 : 0]; return hy(30, 40, 15, 36, (S) => { const B = S.mat(GOLD, { tex: 'metal' }); S.part('box', { z: 0 }); S.rect(-6, -15, 12, 15, S.mat(OAK, { id: 'bx', fn: (t, u, v, l, x, y) => t + (Math.abs(x) > 4.4 ? 1 : y > -3 ? -1 : 0) - (Math.abs(Math.abs(x) - 4.2) < 0.6 ? 1.6 : 0) }), { mk: 0, n: [0, 0.12] }); S.rect(-7, -1.6, 14, 2.6, DARK, { mk: 0 }); S.rect(-7, -16.6, 14, 2.4, S.mat(PALE, { tex: 'wood' }), { mk: 0, n: [0, -0.4] }); S.dot(0, -7, css(GOLD, 6)); S.dot(0, -6, css(GOLD, 3));
      S.part('hood', { z: 4 }); S.ball(0, -19.5, 5.4, 5.6, 0, B, { mk: 0 }); S.rect(-3, -21, 6, 4, F[1], { on: 1, mk: 0 }); S.rect(-2, -20, 4, 2, F[0], { on: 1, mk: 0 }); S.ball(0, -25.6, 1.3, 1.6, 0, B, { mk: 0 }); for (const s of [-1, 1]) S.ball(s * 8, -18, 2.4, 2.4, 0, S.mat(s < 0 ? RED : '#3a7a4a', {}), { mk: 0 }); }); };
    // the bell in its belfry; k: -1, 0, 1 how it swings
    function belfry(k) { return hy(30, 44, 15, 40, (S) => { const W = S.mat(OAK, { tex: 'wood' }), B = S.mat(GOLD, { tex: 'metal' }); S.part('posts', { z: 0 }); for (const s of [-1, 1]) { S.tube([[s * 6.5, 0, 1.6], [s * 6.5, -22, 1.4]], W, { raw: 1, mk: 0 }); S.rect(s * 6.5 - 2.4, -2, 4.8, 2.8, DARK, { mk: 0 }); } S.rect(-6, -4.6, 12, 1.6, W, { mk: 0 });
      S.part('roof', { z: 8 }); S.poly([[-10, -21.4], [-8, -25.4], [-3, -28.6], [3, -28.6], [8, -25.4], [10, -21.4]], S.mat(BLUE, { id: 'rf', fn: (t, u, v, l, x, y) => t + (fr((x + 30) / 4) < 0.25 ? -1.4 : 0) - x * 0.07 }), { mk: 0, n: [0, -0.35] }); S.rect(-10.5, -22.2, 21, 2, B, { mk: 0, n: [0, -0.3] }); S.ball(0, -29.8, 1.4, 1.6, 0, B, { mk: 0 });
      S.part('bell', { z: 4 }); S.save(); S.translate(0, -19.4); S.rotate(k * 0.26); S.poly([[-1.4, 0.6], [1.4, 0.6], [2.6, 2], [3, 4.6], [3.5, 6.6], [4.6, 8.2], [-4.6, 8.2], [-3.5, 6.6], [-3, 4.6], [-2.6, 2]], B, { round: 0.85, bevel: 0, mk: 0, z: 1, h: 3 }); S.rect(-4.6, 7.4, 9.2, 1.4, S.mat('#a8741c', { tex: 'metal' }), { on: 1, mk: 0 }); S.ball(0, 9.8, 1.2, 1.1, 0, '#5a4a3a', { mk: 0, z: -2 }); S.restore(); S.part('rope', { z: 6 }); S.path([[-k * 2.2, -8.4], [-k * 2.6, -6], [-k * 1.6, -2]], 1, ROPE, { tone: 6 }); }); }

    // ---------- what lives aboard ----------
    const FUR = { o: ['#d8842e', 3], O: ['#d8842e', 5], d: ['#9a4e1c', 3], x: ['#3a1c10', 3], w: ['#f2e6d0', 5], p: ['#e08a80', 4], y: ['#c8e05a', 6], t: ['#d8842e', 4], T: ['#9a4e1c', 3] };
    const CAT = [
      ['..........o..o.', '...ooooo..oOOo.', '..oOdOdOo.oOOOo', '.oOdOOdOOooxOxo', 'oOOdOOdOOOowpwo', 'oOOOOOOOOOOwwo.', 'otTtTtOOOOwww..', '.tTtTtTtww.....'],
      ['..........o..o.', '..........oOOo.', '...ooooo..oOOOo', '.ooOdOdOooxOxoo', 'oOOdOOdOOOowpwo', 'oOOOOOOOOOOwwo.', 'otTtTtOOOOwww..', '.tTtTtTtww.....'],
      ['..........o..o.', '..........oOOo.', '.........oOOOOo', '.........oyOOyo', '...oooo..oOwpwo', '..oOdOdOooowwo.', '.oOdOOdOOOwww..', 'oOOdOOdOOOwwo..', 'oOOOOOOOOOwwO..', 'otTtTtOOOOwww..', '.tTtTtTtwwww...'],
      ['.........o..o..', '.........oOOo..', '........oOOOOo.', '........oyOOyo.', '...oooo.owpwOo.', '..oOdOdOoowwo..', '.oOdOOdOOOwww..', 'oOOdOOdOOOwwo..', 'oOOOOOOOOOwwO..', 'otTtTtOOOOwww..', '.tTtTtTtwwww...']];
    const cat = (i) => map(CAT[i], FUR, 7, CAT[i].length - 1, '#2a140a');
    const GP = { w: ['#eef2f4', 5], W: ['#eef2f4', 7], g: ['#a8b4c4', 4], G: ['#a8b4c4', 6], k: ['#2c2e3a', 4], y: ['#f0b030', 5], e: ['#1a1a22', 4], o: ['#e08a2c', 4] };
    const SIT = [['......ww...', '.....wweW..', '.....wwwwyy', '..ggggww...', '.gGGGggww..', 'kkGGgggww..', '..kkwwww...', '.....o.o...', '.....o.o...'], ['.....ww....', '....Weww...', '..yywwww...', '..gggwww...', '.gGGGggww..', 'kkGGgggww..', '..kkwwww...', '.....o.o...', '.....o.o...'], ['...........', '.....ww....', '....wweW...', '..gggwwwyy.', '.gGGGggww..', 'kkGGgggww..', '..kkwwww...', '.....o.o...', '.....o.o...']];
    const gullSits = (i) => map(SIT[i], GP, 6, 8, '#2a3240');
    // a gull on the wing, seen from the side: f 0..7 of its beat, dir: which way it flies
    const gull = (f, dir) => keep(`gull:${f}:${dir}`, () => { const W = 23, H = 21, [c, g] = A.canvas(W, H), M = {}, a = f / 8 * TAU, up = Math.cos(a), set = (x, y, col, t) => { M[Math.round(x) + ',' + Math.round(y)] = R(col, t); };
      const wing = (ox, far) => { const lift = up * 0.95, tip = Math.cos(a - 0.9) * 1.1; for (let i = 0; i <= 18; i++) { const s = i / 18, X = ox - s * (far ? 1 : 3) - s * s * (3.4 - 2 * Math.abs(up)), Y = 10 - S0(lift) * 5.4 * Math.min(1, s * 2) - (s > 0.5 ? S0(tip) * (s - 0.5) * 2 * 5 : 0), th = s < 0.7 ? 3 : 1.6; for (let k = 0; k < th; k++) set(X - k * 0.9, Y + k * 0.35, s > 0.78 ? '#2c2e3a' : far ? '#a8b4c4' : '#c4ceda', s > 0.78 ? 4 : k ? 4 : far ? 3 : 7); } };
      wing(14.5, 1); const B = ['.........www..', '.ggwwwwwwWewyy', 'gwwwwwwwwwww..', '...wwwwww.....']; B.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') set(x + 4, y + 9, GP[r[x]][0], GP[r[x]][1] - (y === 3 ? 2 : 0)); }); wing(12.5, 0);
      const p = pic(W, H, 11, 11, (x, y) => M[(dir < 0 ? W - 1 - x : x) + ',' + y] || 0, '#2a3444'); void c; void g; return p; });

    // ---------- masts ----------
    // a mast from its partners up out of sight, h high: tapering, banded with iron and rope wooldings, its halyards made fast round it
    function mast(h, v) { const W = 34, cx = 17, woold = [], hoop = [14]; for (let d = 30; d < h; d += 48) { woold.push(d); hoop.push(d + 24); } const half = (d) => 4.6 - d / h * 1.1; // d: how high above the deck
      const p = pic(W, h + 5, cx, h, (x, y) => { const X = x + 0.5 - cx, d = h - y, a = Math.abs(X);
        if (d < 5) { const r = 8.5, e = (X / r) ** 2 + ((d - 1) / 3.6) ** 2; if (e < 1 && a > half(0) - 0.4 || (e < 1 && d < 1)) return R(d < -0.5 ? DARK : '#6e4628', (d > 2 ? 5 : 4) - (fr((X + 20) / 3) < 0.3 ? 2 : 0) - (X > 3 ? 1 : 0)); }
        const w = woold.find((q) => Math.abs(d - q) < 4), hp = hoop.find((q) => Math.abs(d - q) < 1.2); let r = half(d); if (w != null) r += 0.9; if (a >= r) return 0; const s = X / r, t = tint(s * 0.96, 0);
        if (w != null) { const k = d - w; if (Math.abs(k) > 2.9) return R(OAK, t + 1); return R(ROPE, t - 0.4 - (fr((k * 2 + s * 1.6 + 20) / 2.6) < 0.36 ? 2 : 0)); }
        if (hp != null) return R(IRON, s < -0.3 && s > -0.62 ? 7 : t + (d > hp ? 0.6 : -0.6)); const n = hash(Math.floor(X + 9) * 31 + Math.floor((d + Math.floor(X + 9) * 11) / 17) * 7); return R('#9a5e2a', t + (n < 0.25 ? -1 : n > 0.86 ? 0.8 : 0)); });
      const g = p.g; g.save(); g.translate(p.ax, p.ay - h + h); const q = (x, y, w, hh, c, t) => { g.fillStyle = css(c, t); g.fillRect(x, -y, w, hh); };
      // halyards down along it to the cleats, their coils hung up
      for (const [s, top] of [[-1, h], [1, h]]) { const x = s < 0 ? -8 : 7; for (let y = 30; y < top; y++) { const X = Math.round(x + (y - 30) / h * s * -1.5 + (y > 60 ? 0 : 0)); g.fillStyle = css(TAR, 1); g.fillRect(X + (s < 0 ? 0 : 0), -y, 1, 1); if (y % 3) { g.fillStyle = css(ROPE, s < 0 ? 4 : 2); g.fillRect(X, -y, 1, 1); } }
        const X = s < 0 ? -11 : 5; g.fillStyle = LINE; g.fillRect(X, -34, 7, 4); q(X + 1, 33, 5, 1, PALE, 7); q(X + 1, 32, 5, 1, PALE, 4); // the cleat
        const C = ['.rRr.', 'rRdRr', 'rR.Rr', 'rR.Rr', 'rR.Rr', 'rR.Rr', 'dR.Rd', '.dRd.'], m = map(C, { r: [ROPE, s < 0 ? 5 : 3], R: [ROPE, s < 0 ? 7 : 5], d: [ROPE, 2] }, 2, 0); g.drawImage(m.c, X, -31); }
      if (v) { q(-1, 45, 1, 1, IRON, 8); }
      g.restore(); return p; }
    // a lantern hung from an iron arm
    const hung = (gh) => { const F = FIRE[gh ? 1 : 0]; return map(['iiiii..', '....i..', '...iii.', '..iiiii', '..ifFfi', '..iFWFi', '..iFWFi', '..ifFfi', '..iiiii', '...iii.'], { i: [IRON, 5], f: [F[2], 4], F: [F[1], 4], W: [F[0], 4] }, 0, 0); };

    // ---------- the feet of her courses, high above ----------
    // k: 'full' (fair weather, the camp's sign on it) or 'reef' (storm: two reefs in, hard as a board); i of n in the loop
    const SAILS = { full: { D: 21, arch: 7, w: 63, amp: 1, lean: 5, mark: 3 }, reef: { D: 14, arch: 4.5, w: 60, amp: 1.7, lean: 8 }, light: { D: 17, arch: 6, w: 63, amp: 0.8, lean: 3, mark: 0 } };
    const sail = (k, i, dir, m = '') => keep(`sail:${k}${m}:${i}:${dir}:${frames()}`, () => { const q = SAILS[k], a = i / frames() * TAU, W = 164, H = q.D + 7, cx = W / 2, storm = k === 'reef';
      const p = pic(W, H, cx, 2, (x, y) => { const Y = y - 2 + 0.5, v = clamp(Y / q.D, 0, 1), lean = dir * (q.lean * (0.35 + 0.65 * v) + S0(a + v * 2.2) * 0.9 * q.amp), w = q.w + 4 * v - 4 * S0(PI * v), X = x + 0.5 - cx - lean, u = X / w, au = Math.abs(u); if (au > 1) return 0;
        const f0 = q.D - q.arch * (1 - u * u) + S0(a + u * 3.6 * dir) * 0.9 * q.amp * (1 - u ** 4), Yf = f0 - Y; if (Yf < 0) return 0;
        // folds run up out of the corners, a slow swelling runs across; under its belly the cloth turns away from the light
        const dx = (1 - au) * w + 1.5, dy = q.D - Y + 2, far = Math.hypot(dx, dy), fan = S0(Math.atan2(dy, dx) * 13 + 0.7) * 0.62 * Math.exp(-far / 34), rp = S0(u * 3.4 - a * dir + v * 1.6) * 0.17 * q.amp + S0(u * 9 + a + v * 3) * 0.13 * q.amp, b = Y / f0;
        const swell = S0(u * 7.4 + 0.9 + S0(a) * 0.25) * 0.3 * (0.35 + 0.65 * v), nx = u * 0.5 + 0.08 + rp + swell + fan * (u < 0 ? 1 : -1), ny = -0.36 + 1.15 * b * b + S0(u * 5 + 1) * 0.08; let t = tint(clamp(nx, -0.9, 0.9), clamp(ny, -0.7, 0.75)) + 0.2;
        const s = fr(X / 13 + 0.5) * 13; if (s < 1) t -= 1.3; else if (s < 2) t += 0.5;
        if (Yf < 1.6) return R(ROPE, 3 + ((x + i) % 3 ? 1 : -1)); if ((1 - au) * w < 1.4) return R(ROPE, u < 0 ? 5 : 2); if (dx < 7 && Yf < 5 && dx + Yf < 8) return R(CLOTH, t - 1.6); // (rope sewn round it, doubled cloth at the corners)
        const ry = storm ? 5 : 4; if (Math.abs(Y - ry) < 0.6) t -= 0.8; const rk = fr(X / 9 + 0.25) * 9; if (Y > ry && Y < ry + 4 && rk < 1) return R(ROPE, 3); if (Y > ry && Y < ry + 3.4 && rk < 2 && rk >= 1) t -= 1; // reef points
        if (storm && Y < 4.4) return R(CLOTH, tint(nx, (Y - 2) * 0.42) - (fr(X / 9 + 0.25) * 9 < 1.4 ? 2.4 : 0.2) - (hash(x >> 1) < 0.3 ? 0.6 : 0)); // (the reefed cloth, rolled up and tied)
        const px = X - 38, py = Y - 9; if (!storm && px > 0 && px < 11 && py > 0 && py < 6) { if ((px < 1 || px > 10 || py < 1 || py > 5) && (x + y) & 1) return R('#7a5c3c', 3); return R('#d0b684', t); }
        if (q.mark != null) { const m = ART.arms(X, Y - q.mark, 2); if (m) return R(m, t); } return R(CLOTH, t); }, '#2a1c12'); if (m) { p.g.globalCompositeOperation = 'source-atop'; p.g.fillStyle = DYE[m]; p.g.fillRect(0, 0, W + 2, H + 2); } return p; });
    // the shadows of masts and sails on the planks, both masts on one sheet: soft at the edge, and moved about as she rolls
    const SX = 0.5, SY = 0.3; function shade(W, L, mx, storm) { const y0 = L.MID - 4, H = L.NR - y0 + 14, w = W + 60, M = new Uint8Array(w * H), foot = storm ? 128 : 118;
      const run = (y, a, b) => { a = Math.max(0, Math.round(a)); b = Math.min(w, Math.round(b)); if (b > a) M.fill(1, y * w + a, y * w + b); };
      // each row lies at a height of its own up the mast: the mast itself, the course from its curved foot up to its yard, the topsail above
      for (let y = 0; y < H; y++) { const h = y / SY; for (const m of mx) { const X = m + h * SX, r = 4.2 - h * 0.006; run(y, X - r, X + r); const cloth = (f, k, wd, top) => { if (h < f || h > top) return; const q = 1 - (h - f) / k; if (q <= 0) run(y, X - wd, X + wd); else { const u = Math.sqrt(q) * wd; run(y, X - wd, X - u); run(y, X + u, X + wd); } }; cloth(foot, 18, 66, 208); cloth(224, 10, 60, 999); if (h >= 208 && h < 213) run(y, X - 71, X + 71); } }
      const [c, g] = A.canvas(w, H), im = g.createImageData(w, H), r = 2, S = new Int32Array((w + 1) * (H + 1)); for (let y = 0; y < H; y++) for (let x = 0, s = 0; x < w; x++) { s += M[y * w + x]; S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + s; }
      for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const a = Math.max(0, x - r), b = Math.min(w, x + r + 1), e = Math.max(0, y - r), f = Math.min(H, y + r + 1), n = (S[f * (w + 1) + b] - S[e * (w + 1) + b] - S[f * (w + 1) + a] + S[e * (w + 1) + a]) / ((b - a) * (f - e)); if (n > 0.12) { const i = (y * w + x) * 4; im.data[i] = 18; im.data[i + 1] = 8; im.data[i + 2] = 22; im.data[i + 3] = n > 0.86 ? 58 : n > 0.5 ? 40 : 20; } } g.putImageData(im, 0, 0); return { c, y0 }; }

    // ---------- the standing rigging, made fast along the far rail, and what hangs on the bulwark: two still pictures ----------
    const rp = (g, x0, y0, x1, y1, sag = 0, a = css(TAR, 5), b = css(TAR, 1)) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) { const t = i / n, x = Math.round(mix(x0, x1, t)), y = Math.round(mix(y0, y1, t) + S0(t * PI) * sag); g.fillStyle = b; g.fillRect(x + 1, y, 1, 1); g.fillStyle = a; g.fillRect(x, y, 1, 1); } };
    function stays(W, L, mx, bs) { const H = 112, [c, g] = A.canvas(W, H), HD = -116; for (const m of mx) { const F = [-21, -12, -3, 6, 15, 24, 33], at = (f, y) => m + 1 + (f - 1) * (y - HD) / (L.RT - 7 - HD);
          for (let y = L.RT - 12; y > 0; y -= 5) { const a = at(F[0], y), b = at(F[6], y); for (let i = 0, x0 = Math.round(a), n = Math.round(b - a); i <= n; i++) { const s = Math.round(Math.abs(S0(i / n * PI * 6)) * 0.9); g.fillStyle = css(TAR, 1); g.fillRect(x0 + i, y + s + 1, 1, 1); g.fillStyle = css(ROPE, 1); g.fillRect(x0 + i, y + s, 1, 1); } }
          for (const f of F) { rp(g, at(f, 0), 0, m + f, L.RT - 7, 0, css(ROPE, 2), css(TAR, 0)); const x = m + f; g.fillStyle = css(TAR, 0); g.fillRect(x - 2, L.RT - 9, 5, 5); g.fillRect(x - 2, L.RT - 2, 5, 4); g.fillStyle = css(OAK, 4); g.fillRect(x - 1, L.RT - 8, 3, 3); g.fillRect(x - 1, L.RT - 1, 3, 2); g.fillStyle = css(OAK, 7); g.fillRect(x - 1, L.RT - 8, 1, 1); g.fillRect(x - 1, L.RT - 1, 1, 1); g.fillStyle = css(ROPE, 6); g.fillRect(x - 1, L.RT - 4, 1, 2); g.fillRect(x + 1, L.RT - 4, 1, 2); g.fillStyle = css(TAR, 0); g.fillRect(x, L.RT - 7, 1, 1); } }
      // the forestay down to the bowsprit's end, far out ahead (clear of the lantern and the bell under it), the backstay to her quarter
      rp(g, mx[0] - 2, -52, -60, 36, 5, css(ROPE, 2), css(TAR, 0)); rp(g, mx[1] + 3, -60, W - 20, L.RT + 3, 4, css(ROPE, 2), css(TAR, 0)); return { c, ax: 0, ay: 0 }; }
    function wall(W, L, mx, guns, off, feet) { const [c, g] = A.canvas(W, L.NR + 2); const free = (x, r) => x > L.FX + 10 && x < L.BX - 6 && !off.some((p) => Math.abs(p - x) < r + 9), q = (x, y, w, h, col, t) => { g.fillStyle = css(col, t); g.fillRect(x, y, w, h); }, ink = (x, y, w, h) => { g.fillStyle = LINE; g.fillRect(x, y, w, h); };
      const COIL = [['.rRr.', 'rRdRr', 'rRdRr', 'rRdRr', 'rRdRr', 'rRdRr', '.dRd.'], ['.rRr.', 'rRdRr', 'rRdRr', 'rRdRr', '.dRd.']].map((C) => map(C, { r: [ROPE, 4], R: [ROPE, 6], d: [ROPE, 1] }, 2, 0));
      // where everything on the deck stands, it is a little darker: toward the lower right, in two clean steps
      { const M = new Map(); for (const [x, y, w, d] of feet) for (let j = -d - 1; j <= d + 1; j++) for (let i = -w - 1; i <= w + 4; i++) { const e = ((i - 1.5) / (w + 2)) ** 2 + (j / (d + 1)) ** 2; if (e > 1 || y + j >= L.NR) continue; const k = (y + j) * W + x + i, v = e < 0.62 ? 0.4 : 0.2; if (!(M.get(k) >= v)) M.set(k, v); } for (const [k, v] of M) { g.fillStyle = `rgba(18,8,14,${v})`; g.fillRect(k % W, (k / W) | 0, 1, 1); } }
      // pin rails under the shrouds: belaying pins, each with its rope coiled up on it
      for (const m of mx) for (let k = 0; k < 8; k++) { const x = m - 24 + k * 8; if (!free(x, 3) || guns.some((u) => Math.abs(u - x) < 13) || Math.abs(x - m) < 6) continue; ink(x - 4, 53, 9, 4); q(x - 4, 54, 9, 1, PALE, 6); q(x - 4, 55, 9, 1, PALE, 3); ink(x - 1, 50, 3, 4); q(x, 51, 1, 3, PALE, 7); if (hash(k * 7 + m) > 0.14) g.drawImage(COIL[hash(k + m * 3) > 0.45 ? 0 : 1].c, x - 3, 56); }
      // rammer, sponge and worm in their brackets beside each gun; buckets in between
      guns.forEach((u, i) => { for (const s of [1]) { const x = u - 58; if (free(x + 6, 6) && free(x + 34, 8) && !mx.some((m) => m + 36 > x && m - 28 < x + 40)) { for (const [y, a, b] of [[54, 0, 38], [58, 3, 40]]) { ink(x + a - 1, y - 1, b - a + 2, 3); q(x + a, y, b - a, 1, PALE, 6); } ink(x - 3, 52, 8, 5); q(x - 2, 53, 6, 3, '#d8d0c0', 5); q(x - 2, 53, 6, 1, '#d8d0c0', 7); q(x - 1, 55, 5, 1, '#d8d0c0', 2); ink(x + 37, 56, 6, 5); q(x + 38, 57, 4, 3, OAK, 5); q(x + 38, 57, 4, 1, OAK, 7); for (const X of [x + 10, x + 28]) { ink(X - 1, 51, 3, 10); q(X, 52, 1, 8, IRON, 6); } } } void i; });
      for (let k = 0; k < 40; k++) { const x = L.FX + 20 + k * 11 + 4; if (hash(k * 5 + 2) > 0.3 || !free(x, 5) || guns.some((u) => u - 66 < x && x < u + 34) || mx.some((m) => Math.abs(m + 6 - x) < 42)) continue; ink(x - 4, 53, 9, 9); ink(x - 1, 50, 3, 3); q(x, 51, 1, 2, IRON, 6); q(x - 3, 54, 7, 1, '#9a4a2c', 7); q(x - 3, 55, 7, 6, '#9a4a2c', 4); q(x - 2, 55, 1, 5, '#9a4a2c', 6); q(x + 2, 55, 2, 6, '#9a4a2c', 2); q(x - 3, 57, 7, 1, GOLD, 5); }
      return { c, ax: 0, ay: 0 }; }

    // ---------- the bowsprit, its jib furled along it ----------
    // it lies over her stem, lashed down there, and its heel is held between the bitts: a post behind it (baked into the deck) and one before it
    function sprit(bs) { const [hx, hy0, ex, ey] = bs, w = hx - ex + 8, h = hy0 - ey + 18, ox = 4 - ex, oy = 8 - ey, l = Math.hypot(ex - hx, ey - hy0), ux = (ex - hx) / l, uy = (ey - hy0) / l;
      const p = pic(w, h, ox, oy, (x, y) => { const X = x + 0.5 - ox - hx, Y = y + 0.5 - oy - hy0, d = X * ux + Y * uy, e = -X * uy + Y * ux, u = d / l; if (u < 0 || u > 1.02) return 0; const r = mix(4, 2.6, u), s = -e / r;
        if (u > 0.56) { const k = Math.min(1, (u - 0.56) / 0.06), b = (2.5 + 0.35 * S0(d * 0.5)) * k, f = (e - r - b * 0.45) / b; if (Math.abs(f) < 1 && u < 0.99) return fr(d / 7) < 0.2 ? R('#6a4a2c', 3 - f) : R(CLOTH, tint(0.1, -f * 0.9) + 0.6 - (fr(d / 3 + f * 0.4) < 0.3 ? 1 : 0)); }
        if (Math.abs(s) >= 1) return 0; const t = tint(0, s * 0.95); if (d < 1.6) return R('#d8a868', t); if (u > 0.4 && u < 0.52) return R(ROPE, t - (fr(d / 2) < 0.4 ? 1.8 : 0)); if (u > 0.98) return R(GOLD, t + 1); return R('#9a5e2a', t - (hash(Math.floor(e + 9) * 7 + (d >> 3)) < 0.25 ? 1 : 0)); });
      const g = p.g, X = p.ax + hx - 8, Y = p.ay + hy0 - 1, q = (x, y, a, b, c, t) => { g.fillStyle = css(c, t); g.fillRect(X + x, Y + y, a, b); }, dk = (x, y, a, b) => { g.fillStyle = LINE; g.fillRect(X + x, Y + y, a, b); };
dk(-1, -5, 6, 13); q(0, -4, 4, 11, PALE, 4); q(0, -4, 1, 11, PALE, 7); q(3, -4, 1, 11, PALE, 2); q(0, -4, 4, 2, GOLD, 6); q(0, -2, 4, 1, GOLD, 2); return p; }

    // ---------- flags ----------
    const ensign = ART.FLAGS.deck; // (ours: the great one at her stern)
    // signal flags on a halyard, six sorts, eight pictures of their flutter
    const SIG = [(x, y) => (y < 4 ? RED : '#efe6d0'), (x, y) => (Math.abs(x - 3.5) < 1.2 || Math.abs(y - 4) < 1.2 ? '#efe6d0' : BLUE), (x) => (x < 3 ? GOLD : x < 5 ? '#efe6d0' : BLUE), (x, y) => ((x < 4) === (y < 4) ? '#efe6d0' : RED), (x, y) => (Math.hypot(x - 3.5, y - 4) < 2.4 ? GOLD : BLUE), (x, y) => ((x + y) % 5 < 2.5 ? GOLD : RED)];
    const signal = (k, f) => keep(`sig:${k}:${f}`, () => { const a = f / 8 * TAU; return pic(11, 11, 4, 0, (x, y) => { const v = y / 9, X = Math.floor(x - 1.5 - S0(a + v * 2.6) * 1.5 * v), Y = y - (S0(a + X * 0.7) > 0.4 ? 1 : 0) * (y > 7 ? 1 : 0); if (X < 0 || X > 7 || Y < 0 || Y > 8) return 0; return R(SIG[k](X, Y), 4.4 - Math.cos(a + v * 2.6 + X * 0.35) * 1.7); }, '#1a1420'); });

    // ---------- all pictures by name ----------
    const PICS = {
      gunUp, gunDown, barrel: () => cask(6.4, 15), keg: () => cask(5, 11, { bulge: 1.1, hoops: [0.14, 0.86], wood: '#7a4a2a' }), butt: () => cask(7, 13, { hoops: [0.15, 0.82], fill: (X, Y, e) => R('#3a86b8', Y > 0.4 ? (hash(Math.floor(X * 1.3) + 9) < 0.3 ? 8 : 5) : 3) }),
      apples: () => { const p = cask(6.4, 11, { hoops: [0.15, 0.82], fill: () => R(DARK, 1) }); p.g.save(); p.g.translate(p.ax, p.ay - 11); for (const [x, y, c] of [[-3, -3, RED], [2, -4, '#c84a30'], [0, -1, '#a8c04a'], [4, -2, RED], [-4, 0, '#c84a30']]) { p.g.fillStyle = css('#5a1414', 2); p.g.fillRect(x - 2, y - 2, 4, 4); p.g.fillStyle = css(c, 4); p.g.fillRect(x - 1, y - 1, 2, 2); p.g.fillStyle = css(c, 7); p.g.fillRect(x - 1, y - 1, 1, 1); } p.g.restore(); return p; },
      crate: () => crate(17, 12, 6, { rope: 1 }), crateS: () => crate(14, 10, 5), crateB: () => crate(21, 14, 7, { mark: anchor, c: '#9a6432' }), shot: () => shot(4, 3), shotS: () => shot(3, 2),
      // a cask on its side in a cradle, tapped: the mug under it
      tap: () => hy(40, 34, 18, 28, (S) => { const M = S.mat(OAK, { id: 'end', fn: (t, u, v, l, x) => 4 - (fr((x + 30) / 3.4) < 0.3 ? 2 : 0) + (x < -2 ? 1 : 0) }); S.part('cradle', { z: 0 }); S.rect(-9, -3, 18, 3.4, DARK, { mk: 0 }); S.part('cask', { z: 2 }); S.tube([[0, -13, 7.6], [0, -9.5, 8]], S.mat(OAK, { tex: 'wood' }), { raw: 1, mk: 0 }); S.ball(0, -8.6, 7.8, 7.6, 0, S.mat(IRON, { tex: 'metal' }), { on: 1, mk: 0 }); S.ball(0, -8.6, 6.4, 6.2, 0, M, { on: 1, mk: 0, deep: 0.1 });
        S.part('tap', { z: 14 }); S.rect(-1, -6.4, 2, 3, S.mat(GOLD, { tex: 'metal' }), { mk: 0 }); S.rect(-2, -7.2, 4, 1.2, S.mat(GOLD, { tex: 'metal' }), { mk: 0 }); S.part('mug', { z: 16 }); S.rect(1.5, -3.4, 5, 5, '#b8b8c4', { mk: 0 }); S.rect(1.5, -4.6, 5, 1.6, '#f6eed8', { mk: 0 }); S.dot(7.4, -2, '#8a8a98'); S.dot(7.4, 0, '#8a8a98'); }),
      sacks: () => hy(44, 30, 21, 26, (S) => { sack(S, -5, -5, 6.4, '#b89a68'); sack(S, 7, -3, 6, '#c8ae7e'); sack(S, -9, 0, 5.8, '#c8ae7e'); }),
      chest: () => boxed(20, 9, 8, (k, x, y, W) => { if (Math.abs(x - 4) < 1 || Math.abs(x - 15) < 1) return R(GOLD, k === 'top' ? 7 - y * 0.5 : 4); if (k === 'top') return R('#7a4426', 7 - y * 0.55 - (y === 3 || y === 6 ? 1.4 : 0) - (x === 0 || x === W - 1 ? 1 : 0)); if (y < 2) return R(GOLD, y ? 3 : 7); if (Math.abs(x - 9.5) < 2 && y < 6) return x === 9 && y > 3 ? R('#1a1008', 2) : R(GOLD, 6 - y * 0.5); return R('#7a4426', 3 - (y === 5 ? 1.5 : 0) + (x < 2 ? 1 : 0)); }),
      fish: () => { const p = cask(8, 6, { bulge: 0.4, hoops: [0.12, 0.88], iron: ROPE, wood: '#a8804a', fill: () => R('#2a3a44', 2) }), F = map(['.sSSs..b', 'sSSSSsbb', 'SeSSSSsb', '.sssss.b'], { s: ['#8ab0c4', 4], S: ['#c4dce4', 6], b: ['#5a86a0', 3], e: ['#101820', 3] }, 4, 2, '#16222c'), g = p.g; g.save(); g.translate(p.ax, p.ay - 6); g.drawImage(F.c, -8, -9); g.save(); g.scale(-1, 1); g.drawImage(F.c, -9, -7); g.restore(); g.drawImage(F.c, -5, -4); g.restore(); return p; },
      bucket: () => { const p = cask(4.6, 8, { bulge: -0.4, hoops: [0.2, 0.8], wood: PALE, fill: (X, Y) => R('#3a86b8', Y > 0 ? 6 : 3) }), W = 18, H = 28, [c, g] = A.canvas(W, H); g.drawImage(p.c, 0, H - p.c.height); g.fillStyle = LINE; for (let i = 0; i < 22; i++) g.fillRect(6 + (i * 0.36 | 0), 21 - i, 3, 2); for (let i = 0; i < 22; i++) { g.fillStyle = css(PALE, 6); g.fillRect(7 + (i * 0.36 | 0), 21 - i, 1, 1); } g.fillStyle = LINE; g.fillRect(11, 0, 7, 6); g.fillStyle = css('#d8d0c0', 5); g.fillRect(12, 1, 5, 4); g.fillStyle = css('#d8d0c0', 7); g.fillRect(12, 1, 1, 3); g.fillRect(14, 1, 1, 2); g.fillStyle = css('#d8d0c0', 2); g.fillRect(16, 2, 1, 3); return { c, ax: 6, ay: H - 3 }; },
      coop0: () => coop(0), coop1: () => coop(1), helm0: () => helm(0), helm1: () => helm(1), helm2: () => helm(2), helm3: () => helm(3), helm4: () => helm(4), bell0: () => belfry(-1), bell1: () => belfry(0), bell2: () => belfry(1),
      cat0: () => cat(0), cat1: () => cat(1), cat2: () => cat(2), cat3: () => cat(3), sit0: () => gullSits(0), sit1: () => gullSits(1), sit2: () => gullSits(2),
      lampS: () => lamp(9, 9, 8, 0), lampP: () => lamp(7, 7, 14, 0), hung: () => hung(0), binnacle: () => binnacle(0), lampS1: () => lamp(9, 9, 8, 1), lampP1: () => lamp(7, 7, 14, 1), hung1: () => hung(1), binnacle1: () => binnacle(1),
    };
    // hens behind their slats
    function coop(f) { const HEN = map(['.r..', 'rww.', 'wewo', '.wr.', '.ww.', 'wwww'], { r: [RED, 5], w: ['#f0e6d0', 5], e: ['#1a1010', 3], o: [GOLD, 6] }, 1, 5, '#2a1a10'), W = 27, p = boxed(W, 12, 7, (k, x, y, w) => (k === 'top' ? R(PALE, 6 - (y % 3 === 2 ? 2 : 0) - (x === 0 || x === w - 1 ? 1 : 0)) : y < 2 || y > 9 || x < 2 || x > w - 3 ? R(OAK, y === 0 || x === 0 ? 6 : y === 1 || y === 11 ? 2 : 4) : R('#2a1c14', 3))), g = p.g; g.save(); g.translate(p.ax - 13, p.ay - 11);
      g.drawImage(HEN.c, f ? 4 : 5, f ? 2 : 3); g.save(); g.translate(24, 0); g.scale(-1, 1); g.drawImage(HEN.c, 1, f ? 3 : 2); g.restore(); for (let x = 4; x < W - 3; x += 4) { g.fillStyle = css(OAK, 1); g.fillRect(x + 1, 2, 1, 8); g.fillStyle = css(PALE, 5); g.fillRect(x, 2, 1, 8); } g.restore(); return p; }
    for (let i = 0; i < 9; i++) { PICS['shot_' + i] = () => shot(4, 3, i); if (i < 5) PICS['shotS_' + i] = () => shot(3, 2, i); } // (a rack somebody has helped himself from: G.KRAKEN_SHOT, js/units/sea.js)
    const get = (k) => keep(k, PICS[k]);
    // the same picture in another light (a storm's cold blue, the last world's green), kept beside it
    const DYE = { storm: 'rgba(16,40,76,0.24)', soul: 'rgba(8,70,66,0.36)' }, dyed = (k, p, m) => (m ? keep(m + ':' + k, () => { const [c, g] = A.canvas(p.c.width, p.c.height); g.drawImage(p.c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = DYE[m]; g.fillRect(0, 0, c.width, c.height); return { c, g, ax: p.ax, ay: p.ay }; }) : p);
    const FOOT = { gunUp: [13, 5, 9], gunDown: [13, 7, -7], barrel: [7, 3], keg: [5, 2], apples: [7, 3], tap: [9, 3], sacks: [13, 4], crate: [9, 3], crateS: [7, 3], crateB: [11, 3], shot: [11, 2], shotS: [8, 2], chest: [11, 3], fish: [9, 3], bucket: [5, 2], coop: [14, 3], helm: [9, 3], binnacle: [8, 3], binnacle1: [8, 3], bell: [9, 3] }; // the shadow under each: half its width, its depth, how far below its foot

    // ---------- fine rain, and where it strikes ----------
    const rain = (dir) => keep('rain' + dir, () => { const W = 256, H = 144, [c, g] = A.canvas(W, H); for (let i = 0; i < 92; i++) { const x = hash(i * 7 + 1) * W, y = hash(i * 13 + 5) * H, n = 4 + (hash(i * 3) * 5 | 0); g.fillStyle = i % 3 ? 'rgba(178,206,226,0.26)' : 'rgba(214,232,244,0.4)'; for (let k = 0; k < n; k++) g.fillRect((Math.round(x + dir * k * 0.34) + W) % W, Math.round(y + k) % H, 1, 1); } return { c, W, H }; });

    // =====================================================================================================
    function fit(T, { W, H, L, kind, soul, seed, gulls, foam }) { const MX = masts(W), BS = [L.SX + 29, L.MID - L.E + 1, L.SX - 30, L.MID - L.E - 38], storm = kind === 'merfolk', gh = soul ? '1' : '', SK = storm ? 'reef' : kind === 'pirates' ? 'full' : 'light', dir = T.windDir, MD = soul ? 'soul' : storm ? 'storm' : '', key = `${W}x${H}:${kind}`, see = (k) => dyed(k, get(k), /lamp|hung|binn/.test(k) ? '' : MD), big2 = (k) => dyed(k + key, big[k](), MD), night = storm || soul, n0 = () => frames();
      const off = T.pirate ? T.pirate.planks : [], near = (x, r) => off.some((p) => Math.abs(p - x) < r), at = (f) => Math.round(W * f), rnd = A.rng((seed || 1) + 515), P = [], add = (x, y, k, o) => P.push(Object.assign({ x, y, k }, o)), cY = L.DK + 3;
      const GUNS = [0.2, 0.42, 0.64, 0.86].map(at).filter((x) => !near(x, 18));
      for (const x of GUNS) { add(x, cY, 'gunUp'); if (!near(x + 27, 12) && x + 27 < L.BX - 34 && !MX.some((m) => Math.abs(m - x - 27) < 17)) add(x + 27, cY - 1, 'shot'); } for (const f of [0.31, 0.58, 0.82]) { add(at(f), L.NR - 1, 'gunDown'); add(at(f) + 24, L.NR - 2, 'shotS'); }
      // along the far rail; in the corner by the forecastle; at the mainmast; by the near rail; about the helm
      if (!near(at(0.5) + 6, 22)) add(at(0.5) + 12, cY + 5, 'crate'); add(at(0.5) - 3, cY + 4, 'barrel'); add(at(0.27) + 6, cY + 3, 'sacks'); add(L.BX - 12, cY + 2, 'chest');
      add(L.FX + 11, L.NR - 9, 'barrel'); add(L.FX + 23, L.NR - 8, 'apples'); add(L.FX + 13, L.NR - 1, 'tap'); const CR = { x: L.FX + 38, y: L.NR - 2 }; add(CR.x, CR.y, 'crateB');
      add(MX[1] - 17, L.MID + 13, 'crate'); add(MX[1] - 30, L.MID + 15, 'barrel'); add(MX[1] - 22, L.MID + 19, 'keg');
      add(at(0.37), L.NR - 3, 'bucket'); add(at(0.48), L.NR - 3, 'fish'); add(at(0.7), L.NR - 2, 'crateS'); add(at(0.7) + 14, L.NR - 3, 'keg'); add(L.BX - 14, L.NR - 3, 'coop', { pic: (t) => 'coop' + (fr(t * 0.23) < 0.3 ? 1 : 0) });
      const HX = L.TIP - 29, HY = L.MID + 14; add(HX, HY, 'helm', { pic: (t) => 'helm' + Math.round(2 + 2 * S0(t * 0.5) * S0(t * 0.17 + 1)) }); add(HX - 26, HY - 1, 'binnacle' + gh);
      const BL = { x: 40, y: Math.round(cols(L, 31)[1]) + 11 }; /* (on the forecastle, between the bulwark and the balustrade and clear of both) */ add(BL.x, BL.y, 'bell', { pic: (t) => 'bell' + (storm ? 1 + Math.round(S0(t * 3.1)) : 1 + Math.round(S0(t * 1.1) * 0.7)) }); if (L.NR - L.DK > 240) { const y = Math.round(cols(L, 33)[2]) - 6; add(44, y - 11, 'keg'); add(42, y, 'barrel'); } // (where there is room for them behind the balustrade)
      // lanterns: at the forecastle's corners, on her stern, on the masts; where each one's fire burns
      const st = cols(L, L.TIP - 3), LAMPS = []; for (const [x, y, k, h] of [[L.FB - 2, L.DK - L.E + 3, 'lampP', 19], [L.FB - 2, L.NR - L.E - 1, 'lampP', 19], [L.TIP - 3, Math.round(st[0]) + 7, 'lampS', 15], [L.TIP - 3, Math.round(st[2]) + 2, 'lampS', 15]]) { add(x, y, k + gh); LAMPS.push([x, y - h, x, y]); } for (const m of MX) LAMPS.push([m + 9, L.MID - 47, m + 14, L.MID + 6]); LAMPS.push([HX - 26, HY - 20, HX - 26, HY + 2]);
      for (const p of P) if (!p.pic) p.at = () => p.k; else p.at = p.pic;
      T.ball = ball().c; T.racks = P.filter((p) => p.k === 'shot' || p.k === 'shotS').map((p) => { p.full = p.left = p.k === 'shot' ? 9 : 5; p.rail = p.k === 'shot' ? 'far' : 'near'; p.at = () => (p.left >= p.full ? p.k : p.k + '_' + p.left); return p; });

      // ---------- jobs: every picture this ship will show, a few milliseconds each ----------
      const names = () => { const s = new Set(); for (const p of P) if (p.k === 'coop') s.add('coop0').add('coop1'); else if (p.k === 'helm') for (let i = 0; i < 5; i++) s.add('helm' + i); else if (p.k === 'bell') for (let i = 0; i < 3; i++) s.add('bell' + i); else s.add(p.k); for (const k of ['hung' + gh, 'cat0', 'cat1', 'cat2', 'cat3', 'sit0', 'sit1', 'sit2']) s.add(k); return [...s]; };
      const big = { stays: () => keep('stays:' + key, () => stays(W, L, MX, BS)), wall: () => keep('wall:' + key, () => wall(W, L, MX, GUNS, off, [...P.filter((p) => FOOT[p.k]).map((p) => [p.x, p.y + (FOOT[p.k][2] || 0), FOOT[p.k][0], FOOT[p.k][1]]), ...MX.map((m) => [m, L.MID - 3, 10, 4])])), mast: () => keep('mast:' + H, () => mast(L.MID + 6, 0)), shade: () => keep('shade:' + key, () => shade(W, L, MX, storm)), sprit: () => keep('sprit:' + H, () => sprit(BS)) };
      const sails = () => { const n = n0(); for (let i = 0; i < n; i++) if (!CACHE.has(`rg:sail:${SK}${MD}:${i}:${dir}:${n}`)) return i; return -1; };
      const jobs = () => [...Object.keys(big).map((k) => () => (k === 'shade' ? big.shade() : big2(k))), ...names().map((k) => () => see(k)), ensign, () => { for (let f = 0; f < 8; f++) gull(f, 1), gull(f, -1); }, () => { if (!night) for (let k = 0; k < 6; k++) for (let f = 0; f < 8; f++) signal(k, f); }, ...(storm ? [() => rain(dir)] : []), ...Array.from({ length: n0() }, (_, i) => () => sail(SK, i, dir, MD))];
      let full = false, last = null; // (without that black screen: the sails' loop is made a picture a frame, the first one standing in till then)
      const course = (i) => { const n = n0(); if (!full || full !== n) { const q = sails(); if (q < 0) full = n; else { if (last !== T.tick) { last = T.tick; sail(SK, q, dir, MD); } return sail(SK, 0, dir, MD); } } return sail(SK, ((i % n) + n) % n, dir, MD); };

      // ---------- the living ----------
      const G0 = { x: at(0.335) + 6, y: L.RT + 1, gone: 0, t: rnd() * 9, on: !storm && !soul }, C0 = { woke: 0, t: rnd() * 11 }; let busy = 0, fl = rnd() * 9;
      const flies = (time, q) => { const p = fr(time * 0.13 + q.ph) * 7; return p < 4.2 ? ((time * 11 + q.ph * 8) | 0) % 8 : 1.5 + S0(time * 2 + q.ph) * 0.4 | 0; }; // (beats its wings a while, then glides)
      const RPC = [css(ROPE, 3), css(TAR, 0)].map((q) => (soul ? G.Hy.mix(q, '#084642', 0.36) : q)), rope2 = (g, x0, y0, x1, y1, sag) => rp(g, x0, y0, x1, y1, sag, RPC[0], RPC[1]); // (on the Styx in its light, like the rest of her gear)

      T.propPic = (kind) => get(kind === 'boulder' ? 'barrel' : 'keg').c; // what a brute with nothing at hand heaves on a ship (js/props.js Hold.lump asks for a picture; there is no rock to tear up): a cask, a keg
      return { MX, BS, GUNS, jobs,
        stir() { if (!busy) busy = 0.01; },
        update(dt) { T.tick = (T.tick || 0) + 1; for (const q of gulls) q.x += q.dir * q.s * dt; G0.t += dt; C0.t += dt; fl += dt * (0.8 + Math.abs(T.windAt(G.time || 0)) * 0.5); if (busy) { busy += dt; if (busy > 0.25 && !G0.gone) G0.gone = 0.001; } if (G0.gone) G0.gone += dt; },
        wall: () => big2('wall'),
        // the light on it all, and what lies under everyone
        shadows(ctx, time) { const s = big.shade(), dx = Math.round(S0(time * 0.42) * 5 + S0(time * 0.17) * 4), dy = Math.round(S0(time * 0.42 + 1) * 2), y0 = s.y0 + 1, w = L.TIP - 5 - L.FX, h = L.NR - y0; ctx.globalAlpha = night ? 0.7 : 1; ctx.drawImage(s.c, L.FX - dx + 0, Math.max(0, 2 - dy), w, h, L.FX, y0, w, h); ctx.globalAlpha = 1;
          if (storm) { ctx.fillStyle = 'rgba(10,30,58,0.24)'; ctx.fillRect(0, 0, W, H); } else if (soul) { ctx.fillStyle = 'rgba(6,44,44,0.2)'; ctx.fillRect(0, 0, W, H); }
          if (night) { ctx.globalCompositeOperation = 'lighter'; LAMPS.forEach(([, , x, y], i) => { const q = halo(46, 0.5, soul); ctx.globalAlpha = 0.4 + 0.05 * S0(time * 7 + i * 2.1) + 0.04 * S0(time * 17 + i); ctx.drawImage(q.c, Math.round(x) - q.r, Math.round(y) - q.h); }); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; } },
        sprit(ctx) { put(ctx, big2('sprit'), 0, 0); },
        rigging(ctx, time) { put(ctx, big2('wall'), 0, 0); put(ctx, big2('stays'), 0, 0);
          if (!night) { const x0 = MX[0] - 4, y0 = -14, x1 = L.FB + 1, y1 = L.DK - L.E - 18, sag = 9 + S0(time * 0.9) * 1.2, n = Math.floor((x0 - x1) / 17); rope2(ctx, x0, y0, x1, y1, sag); for (let i = 1; i < n; i++) { const t = (i + 0.3) / n, y = mix(y0, y1, t) + S0(t * PI) * sag; if (y < -9) continue; put(ctx, signal((i * 5 + 1) % 6, ((fl * 8 + i * 2.7) | 0) % 8), mix(x0, x1, t), y + 1); } } // signal flags, dressed for a fair day
          if (G0.on && !G0.gone) { const q = G0.t % 9; put(ctx, see('sit' + (q < 4.5 ? 0 : q < 7 ? 1 : 2)), G0.x, G0.y); } },
        flags(ctx, time) { const w = T.windAt(time), s = w < 0 ? -1 : 1, fx = L.TIP - 1, by = L.MID - 4, fy = by - 60, f = (fl * 13 * n0() / 24) | 0, staff = (x, y0, y1) => { ctx.fillStyle = LINE; ctx.fillRect(x - 1, y0 - 1, 4, y1 - y0 + 2); ctx.fillStyle = css(OAK, 6); ctx.fillRect(x, y0, 1, y1 - y0); ctx.fillStyle = css(OAK, 3); ctx.fillRect(x + 1, y0, 1, y1 - y0); ctx.fillStyle = LINE; ctx.fillRect(x - 2, y0 - 4, 6, 4); ctx.fillStyle = css(GOLD, 7); ctx.fillRect(x - 1, y0 - 3, 2, 2); ctx.fillStyle = css(GOLD, 4); ctx.fillRect(x + 1, y0 - 3, 2, 2); };
          ART.pen(ctx, ensign(), f, fx + (s < 0 ? 0 : 1), fy, s); staff(fx, fy - 2, by); },
        props(out, time) { for (const p of P) { const q = see(p.at(time)), x0 = Math.round(p.x) - q.ax; out.push({ y: p.y, env: [x0, x0 + q.c.width, Math.round(p.y) - q.ay], draw: (c) => put(c, q, p.x, p.y) }); }
          out.push({ y: CR.y + 0.1, draw: (c) => { const q = (C0.t % 14), k = busy ? (fr(time * 0.21) < 0.5 ? 2 : 3) : q > 11 ? (q > 12.4 ? 3 : 2) : fr(time * 0.36) < 0.5 ? 0 : 1; put(c, see('cat' + k), CR.x - 1, CR.y - 15); } });
          MX.forEach((m, i) => out.push({ y: L.MID - 4, env: [m - 5, m + 5, 0], draw: (c) => { put(c, big2('mast'), m, L.MID - 4); put(c, get('hung' + gh), m + 4, L.MID - 54 + 0); void i; } }, { y: L.MID - 3.99, draw: (c) => { const n = n0(), at0 = Math.floor(time * (storm ? 15 : 7) * n / 24) + i * 9, p = course(at0), q = SAILS[SK], lx = dir * q.lean, a = at0 / n * TAU, sw = S0(a + 2.2) * q.amp;
            for (const s of [-1, 1]) rope2(c, m + s * (q.w + 2) + lx, q.D, m + s * (q.w + 14), L.RT + 1, storm ? 0 : 3 + sw); put(c, p, m, 0); } })); }, // the sail over its mast, its sheets down to the rail
        ambient(ctx, time) { ctx.globalCompositeOperation = 'lighter'; LAMPS.forEach(([x, y], i) => { const q = halo(night ? 17 : 11, 1, soul); ctx.globalAlpha = (night ? 0.75 : 0.42) + 0.08 * S0(time * 7 + i * 2.1); ctx.drawImage(q.c, Math.round(x) - q.r, Math.round(y) - q.h); }); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
          gulls.forEach((q, i) => { if (soul || (storm && i > 1)) return; const x = ((q.x % (W + 60)) + W + 60) % (W + 60) - 30, y = q.y + S0(time * 0.8 + q.ph) * 4; put(ctx, gull(flies(time, q), q.dir), x, y); });
          if (G0.on && G0.gone && G0.gone < 5) { const t = G0.gone; put(ctx, gull(((t * 14) | 0) % 8, 1), G0.x + 34 * t * Math.min(1, t) + t * 8, G0.y - 5 - 16 * t - 4 * t * t); }
          if (storm) { const q = rain(dir), ox = ((time * 150 * dir) % q.W + q.W) % q.W - q.W, oy = (time * 430) % q.H - q.H; for (let y = Math.round(oy); y < H; y += q.H) for (let x = Math.round(ox); x < W; x += q.W) if (x > -q.W) ctx.drawImage(q.c, x, y); // where it strikes the planks
            ctx.fillStyle = 'rgba(206,228,242,0.5)'; for (let i = 0; i < 16; i++) { const k = Math.floor(time * 5 + i * 0.31), a = fr(time * 5 + i * 0.31), x = Math.round(L.FX + hash(k * 31 + i * 7) * (L.TIP - 12 - L.FX)), y = Math.round(L.DK + hash(k * 17 + i * 3) * (L.NR - L.DK)); if (a < 0.4) ctx.fillRect(x, y - 1, 1, 1); else if (a < 0.75) { ctx.fillRect(x - 1, y - 1, 1, 1); ctx.fillRect(x + 1, y - 1, 1, 1); } } } },
      }; }
    return { fit };
  })();
  // RIG>>
  G.ShipTerrain = function (biomeIdx, seed, opts = {}) {
    const W = opts.w || 640, H = opts.h || 272, kind = opts.ship || 'fishing', SOUL = opts.soul != null ? !!opts.soul : soulCrossing(), M = SOUL ? MOOD.soul : MOOD[kind] || MOOD.fishing, L = layout(W, H);
    const FOAM = SOUL ? SOUL_FOAM : ['#ffffff', '#c8e8f4', '#e8f8ff'];
    const SH = bakeShip(W, H, (seed % 997) + 1, SOUL ? 'soul' : kind), R = A.rng((seed || 1) + 999);
    const T = { W, H, CS: 4, kind, L, trees: [], decor: [], campX: L.FX + 2, wallX: L.BX + 6, Y0: L.Y0, Y1: L.Y1, fx: [], ship: true, soul: SOUL, foam: FOAM };
    // ---- wind (one per crossing, gusting) ----
    const WR = A.rng((seed || 1) + 4242), WDIR = (WR(), -1) /* she runs before the wind: it blows toward her bow */, WBASE = (kind === 'fishing' ? 0.35 : 0.7) + WR() * 0.4, WP = [WR() * 6.28, WR() * 6.28, WR() * 6.28];
    T.windAt = (t) => WDIR * WBASE * (0.72 + 0.22 * Math.sin(t * 0.31 + WP[0]) + 0.16 * Math.sin(t * 0.83 + WP[1]) + 0.08 * Math.sin(t * 2.1 + WP[2]));
    T.windDrift = (t) => WDIR * WBASE * (0.72 * t - 0.22 / 0.31 * Math.cos(t * 0.31 + WP[0]) - 0.16 / 0.83 * Math.cos(t * 0.83 + WP[1]) - 0.08 / 2.1 * Math.cos(t * 2.1 + WP[2]));
    T.windDir = WDIR; G.wind = T.windAt;
    // ---- the decal layer: blood, footprints, scorch marks, splintered planks ----
    const [dc, dg] = A.canvas(W, H);
    const CB = 4, bw = Math.ceil(W / CB), bh = Math.ceil(H / CB), blood = new Float32Array(bw * bh), fire = new Float32Array(bw * bh), burnt = new Uint8Array(bw * bh);
    const cell = (x, y) => { const i = (x / CB) | 0, j = (y / CB) | 0; return i < 0 || j < 0 || i >= bw || j >= bh ? -1 : j * bw + i; };
    const onDeck = (x, y) => { if (x < L.FX || x > L.TIP - 6) return false; const o = cols(L, x); return !!o && y >= o[1] && y < o[2]; }; // the main deck only (the forecastle is scenery)
    const seamY = (y) => SH.seam[Math.max(0, Math.min(H - 1, Math.round(y)))]; // (the seam above it: the planks' rows are of several widths)
    T.bleed = (x, y, amt, col) => { if (!onDeck(x, y)) return; const red = !col || col === 'red'; const i = cell(x, y); if (i >= 0 && red) blood[i] = Math.min(1.5, blood[i] + amt); // (only real blood is tracked about by feet)
      const a = clamp(0.25 + amt * 0.5, 0, 0.75) * (red ? 1 : col[3]); dg.fillStyle = red ? `rgba(${110 + (R() * 30 | 0)},8,10,${a})` : `rgba(${col[0]},${col[1]},${col[2]},${a})`; dg.beginPath(); dg.ellipse(x + (R() - 0.5) * 2, y, 1.5 + amt * 5 + R() * 2, 0.8 + amt * 1.6, 0, 0, 7); dg.fill();
      const sy = seamY(y); if (Math.abs(sy - y) < 4 && amt > 0.2 && (red || col[3] >= 0.8)) { dg.fillStyle = red ? `rgba(90,4,6,${a * 0.8})` : `rgba(${col[0] * 0.8 | 0},${col[1] * 0.8 | 0},${col[2] * 0.8 | 0},${a * 0.8})`; dg.fillRect(Math.round(x - amt * 9), sy, Math.round(amt * 18) + 1, 1); } }; // a spill runs along the seam
    T.tread = null; T.footstep = (x, y, ang, size, kind2 = 'boot', flat = 1) => {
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
    T.trample = () => {}; T.knockTreesNear = () => {}; T.isWater = () => false; T.lava = false; T.isLava = () => false;
    T.solidsAt = (y) => (y > L.DK - 6 && y < L.NR + 6 ? [{ x0: 0, x1: L.FX - 2, h: 400, side: 1 }] : []); // the forecastle (as js/terrain.js's castle): bodies thrown against its break slide down onto the main deck
    // ---- fire on the planks: catches slowly (sea-damp wood), burns, spreads a little, leaves scorch ----
    const burning = new Set(), lit = new Float32Array(bw * bh), kindle = (i, s) => { fire[i] = lit[i] = s; burning.add(i); };
    T.ignite = (x, y, r, chance = 1) => { for (let yy = y - r; yy <= y + r; yy += CB) for (let xx = x - r; xx <= x + r; xx += CB) { if (Math.hypot(xx - x, yy - y) > r || !onDeck(xx, yy)) continue; const i = cell(xx, yy); if (i < 0 || burnt[i] || fire[i] > 0) continue; if (R() < chance * 0.35) kindle(i, 2 + R() * 2.5); } };
    // Its flames stand on the planks, row by row among those who fight there: whoever is in front of a flame hides it, whoever is behind it shows
    // through (user, 23 Dec: "isn't in front of everything"). Low at the edge of a fire, higher in its midst; they catch, burn and gutter out
    const inMidst = (i) => (fire[i - 1] > 0) + (fire[i + 1] > 0) + (fire[i - bw] > 0) + (fire[i + bw] > 0), life = (i) => Math.min(1, (lit[i] - fire[i]) / 0.3 + 0.15, fire[i] / 0.7);
    function flameRows(out, time) { const rows = new Map(); for (const i of burning) { const j = (i / bw) | 0; let l = rows.get(j); if (!l) rows.set(j, (l = [])); l.push(i); }
      for (const [j, l] of rows) out.push({ y: j * CB + CB - 1, draw: (c) => { for (const i of l) { const h1 = hash(i * 7 + 3), m = inMidst(i); const cx = i % bw; if (m > 1 && (cx + j * 2) % 4 !== (h1 < 0.22 ? 1 : 0)) continue; // (not a tongue on every spot: a fire, not a carpet)
        const h = (4.5 + m * 1.5 + hash(i * 13 + 5) * 3.5) * life(i); if (h < 2.5) continue; const im = deckFlame(Math.min(5, Math.round(h / 2.7)), (h1 * 30 | 0) % 3, ((time * 10 + h1 * 23) | 0) % 6);
        c.drawImage(im, Math.round(cx * CB + 2 + (hash(i * 5 + 1) - 0.5) * 5 - im.width / 2), Math.round(j * CB + CB + (hash(i * 3 + 9) - 0.5) * 3 - im.height)); } } }); }
    function embers(ctx, time) { for (const i of burning) { const k = life(i), x = (i % bw) * CB, y = ((i / bw) | 0) * CB; ctx.globalAlpha = 0.55 * k; ctx.fillStyle = '#2a0e06'; ctx.fillRect(x - 1, y - 1, CB + 2, CB + 2); }
      for (const i of burning) { const x = (i % bw) * CB, y = ((i / bw) | 0) * CB, q = 0.5 + 0.5 * Math.sin(time * 4 + i * 1.7), h2 = hash(i * 17 + 2); ctx.globalAlpha = (0.35 + 0.4 * q) * life(i); ctx.fillStyle = q > 0.6 ? '#ff9a3a' : '#e8501a'; ctx.fillRect(x + ((h2 * 3) | 0), y + ((h2 * 11) | 0) % 4, 1 + ((h2 * 7) | 0) % 2, 1); } ctx.globalAlpha = 1; } // embers in the charring wood
    T.fireAt = (x, y) => { const i = cell(x, y); return i >= 0 && fire[i] > 0; };
    T.burningCount = () => burning.size;
    // ---- wet patches (a wave across the deck), spray at the bow, gulls ----
    const wet = [], spray = [], gulls = [];
    T.wet = (x, y, r) => { if (wet.length < 60 && onDeck(x, y)) wet.push({ x, y, r, t: 7 }); };
    for (let i = 0; i < (kind === 'fishing' ? 5 : 3); i++) gulls.push({ x: R() * W, y: kind === 'fishing' ? 1 + R() * 9 : 4 + R() * 26, s: 14 + R() * 18, ph: R() * 6, dir: R() < 0.5 ? -1 : 1, hi: R() < 0.5 });
    let acc = 0;
    T.update = (dt) => {
      acc += dt;
      if (acc >= 0.1) { const st = acc; acc = 0;
        for (const i of [...burning]) { fire[i] -= st; const x = (i % bw) * CB + 2, y = ((i / bw) | 0) * CB + 2;
          if (R() < st * 0.25) { const j = i + [1, -1, bw, -bw][(R() * 4) | 0]; if (j >= 0 && j < fire.length && !burnt[j] && !fire[j] && onDeck((j % bw) * CB + 2, ((j / bw) | 0) * CB + 2)) kindle(j, 1.5 + R() * 2); }
          if (fire[i] <= 0) { fire[i] = 0; burning.delete(i); burnt[i] = 1; dg.fillStyle = 'rgba(14,8,4,0.55)'; dg.fillRect(x - 3, y - 2, 6, 4); if (T.onSpawn && R() < 0.3) T.onSpawn('smoke', x, y); } }
        for (const w of wet) w.t -= st; for (let k = wet.length - 1; k >= 0; k--) if (wet[k].t <= 0) wet.splice(k, 1); }
      if (kind !== 'fishing' && R() < dt * 1.6) spray.push({ x: L.SX - 4 + R() * 10, y: L.MID - 4 + (R() - 0.5) * 34, z: 0, vx: 20 + R() * 30, vy: (R() - 0.5) * 30, vz: 40 + R() * 50, t: 1 });
      for (const p of spray) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 160 * dt; }
      for (let k = spray.length - 1; k >= 0; k--) if (spray[k].t <= 0 || spray[k].z < 0) spray.splice(k, 1);
      RG.update(dt); // (gulls on the wing, the one on the rail, the cat)
    };

    // ---- the sea: rows of crests flowing past toward the stern, foam along the hull ----
    const [sDeep, sMid, sLite] = M.sea, chop = M.chop;
    function sea(ctx, time, y0, y1, xa = 0, xb = W, flat) {
      if (y1 <= y0 || xb <= xa) return; ctx.save(); ctx.beginPath(); ctx.rect(xa, y0, xb - xa, y1 - y0); ctx.clip();
      // the crossing's waves (ART.strip), seen from higher up: low rows close behind one another
      const A9 = ART, ST = 9, amp = 0.9 + chop * 0.75; for (let y = y0 - 3, k = 0; y < y1; y += ST, k++) { const q = flat ? 4 : Math.min(4, Math.round((y - y0) / Math.max(1, y1 - y0) * 4)), v = k % 4, im = deckRow(M, FOAM[0], q, v), sp = (18 + k % 5 * 3) * (SOUL ? 0.4 : 0.6 + chop * 0.4); let x = -((((time * sp + k * 151 + y0 * 7) % A9.TILE) + A9.TILE) % A9.TILE); const Y = Math.round(y - amp + Math.sin(time * 1.1 + k * 1.3) * amp * 0.5); for (x = Math.round(x); x < xb; x += A9.TILE) if (x + A9.TILE > xa) ctx.drawImage(im, x, Y); }
      ctx.restore();
      if (SOUL) soulSea(ctx, time, xa, y0, xb, y1, ((y0 * 31 + xa * 7) | 0) + 11);
      for (let i = 0; i < 10; i++) { const k = Math.floor(time * 2 + i * 0.37), h1 = hash(k * 31 + i), x = xa + h1 * (xb - xa), y = y0 + hash(k * 17 + i) * (y1 - y0); if (((time * 2 + i * 0.37) % 1) < 0.4) { ctx.fillStyle = SOUL ? FOAM[2] : '#ffffff'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); } } // sun glints
    }
    // ---- how the hull meets the sea: the foam along its waterline and the wave off the stem. Baked on first sight, a dozen frames that loop; a frame is a few pictures, not hundreds of strokes ----
    const FN = 12, FP = 48, calm = kind === 'fishing', fPow = calm ? 0.35 : 0.75 + chop * 0.25, fHex = FOAM.map((c) => rgb(c)), fShade = rgb(G.Hy.mix(sDeep, '#081420', 0.45)), fBody = rgb(G.Hy.mix(sLite, FOAM[1], 0.35));
    const fNoise = (s, d, f) => { const at = (cell, sp, sd) => { const n = FP / cell, x = (((s - f * sp * FP / FN) / cell) % n + n) % n, i = Math.floor(x), u = x - i, y = d / cell * 1.6, k = Math.floor(y), v = y - k, q = (a, b) => hash(sd + (a % n) * 71 + b * 193), e = u * u * (3 - 2 * u); return mix(mix(q(i, k), q(i + 1, k), e), mix(q(i, k + 1), q(i + 1, k + 1), e), v); }; return at(8, 1, 11) * 0.6 + at(4, 2, 77) * 0.4; };
    const fPix = (d, s, f, near, V) => { let e = Math.exp(-d / (near ? 1.7 * fPow : 1.1 * fPow)) * 0.98; const n = fNoise(s, d, f); if (V) { const k = Math.max(0, 1 - s / V.len), dc = 1 + s * 0.1 + s * s * 0.0011, th = 1 + s * 0.022; e = e * (0.85 + k * k * 0.55) + Math.exp(-(((d - dc) / th) ** 2)) * k * 1.02; if (d < dc) e += k * k * 0.3 * (0.4 + n); } const v = e + (n - 0.5) * 1.7 * Math.min(1, e * 2.2); return v > (calm ? 1.1 : 0.9) ? 1 : v > 0.62 ? 2 : v > 0.42 ? 3 : 0; }; // 1 white 2 pale 3 the churned water under it
    const fSet = (D, i, q) => { const c = q === 1 ? fHex[0] : q === 2 ? fHex[1] : fBody; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = q === 3 ? 150 : 255; };
    // the water round the bow and round the stern: for each pixel how far it is from the hull and how far aft; the hull's own dark reflection in it
    const fEnd = (xa, xb) => { const y0 = Math.max(0, L.RT - 46), w = xb - xa, h = H - y0, D = new Float32Array(w * h).fill(99), Z = new Float32Array(w * h), far = new Uint8Array(w * h), pts = []; for (const sd of [0, 1]) { let s = 0, px = L.SX, py = L.MID; for (let x = L.SX; x <= L.TIP; x++) { const o = cols(L, x), y = sd ? o[3] : o[0]; s += Math.hypot(x - px, y - py); if (x === L.SX) s = 0; const n = Math.max(1, Math.ceil(Math.abs(y - py) / 2)); if (x >= xa - 12 && x <= xb + 12) for (let k = 1; k <= n; k++) pts.push([x, x === L.SX ? y : mix(py, y, k / n), s, sd]); px = x; py = y; } }
      { const a = cols(L, L.SX), b = cols(L, L.TIP); if (xa <= L.SX) for (let y = a[0]; y < a[3]; y += 2) pts.push([L.SX, y, 0, y > L.MID - L.E ? 1 : 0]); if (xb >= L.TIP) for (let y = b[0]; y < b[3]; y += 2) pts.push([L.TIP, y, 400, 1]); }
      for (let y = 0; y < h; y++) { const near = pts.filter((q) => Math.abs(q[1] - y - y0) < 26); if (near.length) for (let x = 0; x < w; x++) { const X = x + xa, Y = y + y0, o = cols(L, X); if (o && Y >= o[0] + 2 && Y < o[3] - 2) continue; let b = 1e9, p = null; for (const q of near) { const a = (q[0] - X) ** 2 + (q[1] - Y) ** 2; if (a < b) { b = a; p = q; } } if (!p || b > 676) continue; const i = y * w + x; D[i] = Math.sqrt(b); Z[i] = p[2]; far[i] = p[3] ? 0 : 1; } }
      const [sc, sg] = A.canvas(w, h), im = sg.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, d = D[i], R9 = far[i] ? 5 : 17; if (d > R9) continue; const k = 1 - d / R9, a = k + (hash(((x + (y & 1) * 3) >> 3) * 7 + y * 131) - 0.5) * 0.5; if (a < 0.28) continue; im.data.set([fShade[0], fShade[1], fShade[2], a > 0.6 ? 150 : 90], i * 4); } sg.putImageData(im, 0, 0);
      return { x: xa, y: y0, w, h, D, Z, far, shade: sc, f: [] }; };
    const fKeep = (id, fn) => { const k = ['foam3', id, W, H, kind, SOUL ? 1 : 0].join(); if (!CACHE.has(k)) CACHE.set(k, fn()); return CACHE.get(k); };
    const fFrame = (E, f, V) => E.f[f] || (E.f[f] = (() => { const [c, g] = A.canvas(E.w, E.h), im = g.createImageData(E.w, E.h); for (let i = 0; i < E.w * E.h; i++) { if (E.D[i] > 40) continue; const q = fPix(E.D[i], E.Z[i], f, !E.far[i], V); if (q) fSet(im.data, i * 4, q); } g.putImageData(im, 0, 0); return c; })());
    const fTile = (near, f) => fKeep('t' + (near ? 1 : 0) + f, () => { const h = 9, [c, g] = A.canvas(FP * 4, h), im = g.createImageData(FP * 4, h); for (let y = 0; y < h; y++) for (let x = 0; x < FP * 4; x++) { const d = near ? y - 2 : h - 1 - y, q = d < 0 ? (fNoise(x, 0, f) > 0.62 - d * 0.1 * -1 ? 2 : 0) : fPix(d + (near ? 0 : 0), x, f, near); if (q) fSet(im.data, (y * FP * 4 + x) * 4, q); else if (!near && d < 3) im.data.set([fShade[0], fShade[1], fShade[2], 120], (y * FP * 4 + x) * 4); } g.putImageData(im, 0, 0); return c; });
    const fBow = () => fKeep('bow', () => fEnd(0, 104)), fStern = () => fKeep('stern', () => fEnd(L.BX - 2, W)), fIdx = (time) => ((Math.floor(time * (calm ? 4 : 9)) % FN) + FN) % FN;
    function foamLine(ctx, time, ys, dir) { // the churned water along the far side (dir -1), along the near side and round the stern (dir 1)
      const f = fIdx(time), TW = FP * 4;
      if (dir < 0) { const im = fTile(false, f); for (let x = L.FX + 26; x < L.BX; x += TW) { const w = Math.min(TW, L.BX - x); ctx.drawImage(im, 0, 0, w, 9, x, L.RT - 8, w, 9); } return; }
      if (calm) { const B = fBow(); ctx.drawImage(B.shade, B.x, B.y); ctx.drawImage(fFrame(B, f, null), B.x, B.y); }
      const im = fTile(true, f); for (let x = 104; x < L.BX - 2; x += TW) { const w = Math.min(TW, L.BX - 2 - x); ctx.drawImage(im, 0, 0, w, 9, x, L.WL - 3, w, 9); }
      const Z = fStern(); ctx.drawImage(Z.shade, Z.x, Z.y); ctx.drawImage(fFrame(Z, f, null), Z.x, Z.y); }
    function bowWave(ctx, time) { // the stem cuts a white V through the water, spreading aft along both flanks
      const B = fBow(), f = fIdx(time); ctx.drawImage(B.shade, B.x + Math.round(Math.sin(time * 1.7) * 0.8), B.y); ctx.drawImage(fFrame(B, f, { len: 105 }), B.x, B.y); }

    // ---- what lies alongside: the pirate ship, or the kraken ----
    T.kraken = kind === 'merfolk' ? { x: Math.round(W * 0.71), state: 'lurk', t: 0, blink: 2, angry: 0 } : null;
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
    // On the Styx the boards lie in the same green light as our deck and carry its grain, seams and shade (user, 26 Dec: plain orange, they glowed there). Three weathered boards on
    // cleats, from their rail (y1: it bobs with their ship) to our deck (y2), lit from the upper left; under them their shade on our rail, bulwark and deck. One picture per height of y1
    const ghost = (c) => (SOUL ? G.Hy.mix(c, '#084642', 0.36) : c), GK = [ghost('#b8986a'), ghost('#2a1e12'), ghost('#1a1a20'), ghost('#8a8a96')]; // (as RIG dyes her own gear there)
    const gangplank = (y1, y2, v) => fKeep(['gang', y1, v].join(), () => {
      const n = y2 - y1, w = 30, cx = 11, [c, g] = A.canvas(w, n + 3), im = g.createImageData(w, n + 3), d = im.data, lit = (h) => rgb(ghost(h));
      const BR = ['#a0703c', '#a87c4a', '#96683a'].map((h) => { const r = G.Hy.ramp(h); return Array.from(r, (z) => lit('#' + [0, 8, 16].map((k) => ((z >> k) & 255).toString(16).padStart(2, '0')).join(''))); }), LN = lit('#1a100a'), RT0 = L.RT - y1;
      const px = (x, y, q, al = 255) => { const i = (y * w + x) * 4; d[i] = clamp(q[0], 0, 255); d[i + 1] = clamp(q[1], 0, 255); d[i + 2] = clamp(q[2], 0, 255); d[i + 3] = al; };
      for (let y = 0; y < n + 3; y++) { const k = Math.min(1, y / (n - 1)), xa = cx - Math.round(5.8 + k * 2), xb = cx + Math.round(6.2 + k * 2 - 0.35); // (its two sides widen a few rows apart)
        if (y >= RT0) { const o = Math.round(mix(6, 1, (y - RT0) / (n - RT0))) + (y >= n ? 1 : 0); for (let x = xa + o; x < xb + o; x++) if (x < w) px(x, y, [4, 18, 20], y >= n + 1 ? 46 : x === xb + o - 1 ? 52 : 104); } // their shade on our ship
        if (y >= n) continue;
        const cl = (n - 3 - y) % 6, fy = n - y; // the cleats are counted from the foot, which stays where it is
        for (let x = xa; x < xb; x++) { const e = x - xa, m = xb - xa - 1; if (e === 0 || e === m || y === 0 || y === n - 1) { px(x, y, LN); continue; }
          const u = (e - 0.5) / (m - 1) * 3, b = Math.min(2, Math.floor(u)), f = u - b, h0 = hash(b * 31 + v * 7 + (fy >> 3) * 5), gr = hash((x - cx + 40) * 13 + (fy >> 2) * 57 + v * 11);
          let t = 4 + (b - 1) * -0.3 + (h0 - 0.5) * 0.6 + (gr < 0.2 ? -0.6 : gr > 0.88 ? 0.5 : 0); // the wood and its grain
          if (f < 0.24 && b) t -= 1.2; if (e === 1) t += 1.1; if (e === m - 1) t -= 1.2; // the seams; the lit edge and the turned one
          if (cl === 0) t = 5.5 - (e > m - 3 ? 1.2 : 0) + (e < 3 ? 0.5 : 0); else if (cl === 5) t = 1.6; // a cleat: its top, and the dark under it
          if (cl === 0 && (e === 3 || e === m - 3)) t = 3; // nailed down
          if (y > RT0 && y < RT0 + 3) t += 0.5; if (y > RT0 + 6) t -= 0.35; if (y < 3) t -= 0.8; // it catches the light where it lies on our rail, and is dimmer below it and under theirs
          t = clamp(t, 0, 7.99); const i = Math.floor(t), q = t - i < 0.5 ? BR[b][i] : BR[b][i].map((z, j) => (z + BR[b][i + 1][j]) / 2); px(x, y, q); } }
      g.putImageData(im, 0, 0); return { c, cx }; });
    function boardingGear(ctx, time) { // grappling lines and gangplanks over our far rail (drawn over the bulwark)
      const P = T.pirate, ry = P.rail + Math.sin(time * 1.1) * 1.2;
      for (const hx of P.hooks) { const sw = Math.sin(time * 1.3 + hx) * 1.5; rope(ctx, hx + 8, ry + 1, hx, L.RT + 1, 3 + sw, GK[0], GK[1]);
        ctx.fillStyle = GK[2]; ctx.fillRect(hx - 2, L.RT, 5, 3); ctx.fillStyle = GK[3]; ctx.fillRect(hx - 2, L.RT + 2, 1, 2); ctx.fillRect(hx + 2, L.RT + 2, 1, 2); ctx.fillRect(hx, L.RT - 1, 1, 1); }
      if (SOUL) { P.planks.forEach((px, i) => { const y1 = Math.round(ry + 2), q = gangplank(y1, L.DK + 9, i); ctx.drawImage(q.c, px - q.cx, y1); }); return; }
      for (const px of P.planks) { const y1 = ry + 2, y2 = L.DK + 9; // a plank laid from their rail over ours, cleats across it
        ctx.fillStyle = '#2a1a0e'; ctx.beginPath(); ctx.moveTo(px - 6, y1); ctx.lineTo(px + 6, y1); ctx.lineTo(px + 8, y2); ctx.lineTo(px - 8, y2); ctx.fill();
        ctx.fillStyle = '#a87848'; ctx.beginPath(); ctx.moveTo(px - 5, y1 + 1); ctx.lineTo(px + 5, y1 + 1); ctx.lineTo(px + 7, y2 - 1); ctx.lineTo(px - 7, y2 - 1); ctx.fill();
        ctx.fillStyle = '#c89868'; ctx.fillRect(px - 5, y1 + 1, 1, y2 - y1 - 2); for (let y = y1 + 5; y < y2 - 2; y += 5) { ctx.fillStyle = '#5a3a20'; ctx.fillRect(px - 5 - (y - y1) * 0.06, y, 11 + (y - y1) * 0.12, 1); }
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(px - 8, y2, 16, 2); }
    }
    // the kraken itself, watching over the rail (the crossing's painted head), and its far arms: each comes up out of the water by it, humps over and lies down on our rail's cap,
    // where the arm on deck goes on from (js/eight/oddities.js). Painted again a dozen times a second, one or two a frame; the bulwark hides what is below
    const FO3 = SOUL ? ['#e4fff2', '#8af0c4', '#3aa888'] : ['#ffffff', '#cfe8f2', '#86b8cc'], KSL = [];
    function krakenBody(ctx, time) {
      const K = T.kraken; if (K.state === 'gone') return; const sink = K.state === 'retreat' ? Math.min(1, K.t / 1.6) : 0, wl = L.RT + 2, R = G.Sea.Art, ARM = G.Sea.ARM;
      const u0 = (K.arms || []).map((a) => a.u).find((u) => u && u.card), tier = clamp((u0 && u0.card.tier) || K.tier || 1, 1, 3), dead = SOUL && SEA.styx ? 3 : 0; K.tier = tier;
      const x = K.x, hy = wl + 21 + sink * 96 + Math.sin(time * 0.9) * 2 * (1 - sink);
      ctx.save(); ctx.beginPath(); ctx.rect(0, -10, W, wl + 10); ctx.clip();
      if (sink < 1) R.drawHead(ctx, x, hy, tier + dead, { open: K.blink < 0.12 ? 0 : 1, look: Math.sin(time * 0.7) * 0.9 - 0.2, angry: K.angry > 0 });
      (K.arms || []).forEach((tx, i) => { const u = tx.u; if (!u || !u.card) return; const tr = clamp(u.card.tier || 1, 1, 3), fc = u.face || -1, r = ARM.width(tr) * 0.56, ex = u.x + fc * ARM.backX(tr), ey = u.y + ARM.capY(tr) + 1.2, sd = Math.abs(ex - x) < 70 ? (i % 2 ? 1 : -1) : Math.sign(ex - x), bx = ex - sd * (34 + r), S = KSL[i] || (KSL[i] = { f: -1 }), f = Math.floor(time * 12 + i * 0.37);
        if (S.f !== f || S.ex !== ex) { S.f = f; S.ex = ex; const N = 18, P = [], hump = 13 + r * 0.5 + Math.sin(time * 1.3 + i * 1.9) * 2.5, by = wl + 16; for (let j = 0; j <= N; j++) { const t = j / N, a = 1 - t, px = a * a * a * bx + 3 * a * a * t * (bx + sd * 1) + 3 * a * t * t * (ex - sd * 3) + t * t * t * ex, py = a * a * a * by + 3 * a * a * t * (ey - hump * 1.9) + 3 * a * t * t * (ey - hump * 1.25) + t * t * t * (ey + 3) + sink * 60; P.push([px, py, r * (1.12 - 0.12 * t)]); }
          S.p = R.limb(P, tr + dead, { roll: sd * 1.5, t: time, into: S.p && S.p.c, bounce: M.sea[0], cut: wl }); } // (its pale side looks down and away)
        const q = S.p; if (q) ctx.drawImage(q.c, 0, 0, q.w, q.h, q.x, q.y, q.w, q.h); R.froth(ctx, bx, wl - 2, r + 1, time + i, FO3, 0.8); });
      if (sink < 1) R.sheet(ctx, x - 74, x + 78, wl + 1, (X) => { const u = (X - x - 2) / 76; return (2 + 2 * (0.5 + 0.5 * Math.sin(X * 0.21 + time * 3.1)) + sink * 5) * Math.min(1, (1 - u * u) * 4); }, Math.sin(time * 0.9) * 14, FO3, 21);
      ctx.restore();
    }

    // ---- masts, sails, rigging, guns, stores, lanterns, flags, gulls: all painted by RIG (above); here only when each is drawn ----
    const RG = RIG.fit(T, { W, H, L, kind, soul: SOUL, seed, gulls, foam: FOAM }), bowsprit = RG.sprit, sailShadows = RG.shadows, rigging = RG.rigging, flag = RG.flags; T.ready = SOUL && SEA.styx ? (...a) => [...SEA.styx.deckJobs(), ...RG.jobs(...a)] : RG.jobs;
    { const step0 = T.footstep; T.footstep = (...a) => { RG.stir(); step0(...a); }; } // (the first feet on her planks: the gull on the rail is off, the cat looks up)
    T.hooksGround = []; // extra ground-level painters (js/sea.js battle logic: the pirates waiting at their rail)
    T.drawGround = (ctx, time) => {
      sea(ctx, time, 0, L.RT + 2); sea(ctx, time + 7, L.WL - 1, H);
      // the open water round the bow and the stern, where the hull narrows
      sea(ctx, time + 3, L.RT + 2, L.WL - 1, 0, L.BW, true); sea(ctx, time + 5, L.RT + 2, L.WL - 1, L.BX, W, true);
      if (kind !== 'fishing') bowWave(ctx, time);
      if (SOUL && SEA.styx) SEA.styx.beside(ctx, time, T); // (what drifts by beyond the far rail: js/sea_styx.js)
      if (T.pirate) (T.styxShip || pirateShip)(ctx, time);
      if (T.kraken) krakenBody(ctx, time);
      if (T.beside) T.beside(ctx, time); // (what lies beyond her far rail: js/sirens.js)
      foamLine(ctx, time, 0, -1); foamLine(ctx, time, 0, 1);
      ctx.drawImage(SH.c, 0, 0);
      ctx.drawImage(dc, 0, 0); bowsprit(ctx, time);
      if (wet.length) for (const w of wet) { const r = Math.max(3, Math.min(26, Math.round(w.r))), key = 'wet3' + r + (SOUL ? 's' : ''); let c = CACHE.get(key); if (!c) { let g; [c, g] = A.canvas(r * 2 + 3, r + 4); for (let y = 0; y < r + 4; y++) for (let x = 0; x < r * 2 + 3; x++) { const u = (x - r - 1) / r, v = (y - r / 2 - 1.5) / (r * 0.5), d = Math.hypot(u, v) + (hash((x >> 2) * 13 + (y >> 1) * 57 + r) - 0.5) * 0.3; if (d > 1) continue; const sh = v < -0.1 && v > -0.62 && Math.abs(u + 0.12) < 0.5 && y % 2 === 0 && hash((x >> 3) + y * 7) > 0.35; g.fillStyle = sh ? (SOUL ? 'rgba(170,255,215,0.6)' : 'rgba(214,236,248,0.6)') : 'rgba(24,18,20,0.75)'; g.fillRect(x, y, 1, 1); } CACHE.set(key, c); } ctx.globalAlpha = Math.min(0.42, Math.ceil(w.t / 7 * 6) / 6 * 0.42); ctx.drawImage(c, Math.round(w.x) - r - 1, Math.round(w.y - r / 2) - 1); } ctx.globalAlpha = 1; // a sea shipped over the rail: the planks dark, a sheen on them
      sailShadows(ctx, time);
      if (T.pirate) boardingGear(ctx, time);
      rigging(ctx, time); flag(ctx, time);
      for (const f of T.hooksGround) f(ctx, time);
      if (burning.size) embers(ctx, time);
    };
    T.drawables = (time) => {
      const out = []; RG.props(out, time); // guns, stores, the helm, lanterns, the masts and the feet of their sails
      if (burning.size) flameRows(out, time);
      T.fx = T.fx.filter((f) => !f.life || f.life());
      for (const f of T.fx) out.push({ y: typeof f.y === 'function' ? f.y() : f.y, draw: (c) => f.draw(c, time) });
      return out;
    };
    T.aloft = (ctx, time) => { ctx.drawImage(SH.c, 0, 0); ctx.drawImage(dc, 0, 0); rigging(ctx, time); flag(ctx, time); for (const o of T.drawables(time)) o.draw(ctx); }; // (the ship alone, no sea: where there is nothing of it, the water lies open)
    T.drawAmbient = (ctx, time) => {
      // spray off the bow
      for (const p of spray) { ctx.fillStyle = p.t > 0.5 ? FOAM[0] : FOAM[1]; ctx.globalAlpha = Math.min(1, p.t * 2); ctx.fillRect(Math.round(p.x), Math.round(p.y - p.z), 1, 1); }
      ctx.globalAlpha = 1;
      RG.ambient(ctx, time); // the lanterns' light, gulls, rain
      // hull overlays for tentacles rising from behind the rails (their bases hide behind the bulwark)
    };
    // pieces of bulwark redrawn over a tentacle's root, so it rises from behind the rail (js/sea.js battle logic)
    T.railOver = (c, x, far, w = 26) => { const x0 = Math.max(0, Math.round(x - w / 2)), ww = Math.min(W - x0, w);
      if (far) { c.drawImage(SH.c, x0, L.RT, ww, L.DK - L.RT + 2, x0, L.RT, ww, L.DK - L.RT + 2); const q = RG.wall(); c.drawImage(q.c, x0, L.RT, ww, L.DK - L.RT, x0, L.RT, ww, L.DK - L.RT); } // (and what hangs on it)
      else c.drawImage(SH.c, x0, L.NR, ww, H - L.NR, x0, L.NR, ww, H - L.NR); };
    return T;
  };

  // a fight at sea opens: its ship is painted while the screen is black (js/ui.js making())
  { const BS0 = G.BattleScene; if (BS0) G.BattleScene = (...a) => { const sc = BS0(...a), T = sc && sc.dbg && /^(pirates|merfolk|turtle)$/.test(a[0]) && sc.dbg().B.T; if (T && T.ready) { const r0 = sc.ready; sc.ready = (c) => [...((r0 && r0.call(sc, c)) || []), ...T.ready()]; } return sc; }; }

  // ---------------------------------------------------------------------------------------------------------
  // the fights: armies scaled to a fortress assault of the destination sub-stage, and their battle logic
  // ---------------------------------------------------------------------------------------------------------
  const RN = () => G.Run;
  const ehpOf = (q, card, n) => n * q.hp * (card.boss ? 1.25 : 1) * (card.alphaHp || 1) / Math.max(0.1, 1 - (G.armorPct ? G.armorPct(q.armor) : Math.min(90, q.armor)) / 100); // the shared armor curve
  const dpsOf = (q, def, card, n) => n * q.atk * (card.boss ? 1.15 : 1) * (card.alphaAtk || 1) / Math.max(0.3, def.aspd || 1);
  function power(army) { let e = 0, d = 0; for (const a of army) { const def = G.UNITS[a.card.id]; if (!def) continue; const q = G.tierStats(def, a.card.tier || 1), n = a.card.n || q.count || 1; e += ehpOf(q, a.card, n); d += dpsOf(q, def, a.card, n); } return [e, d]; }
  // [hp, atk, growth per stage] on top of the fortress match (tuned with work/sea/sim.js: later warbands chew through crews faster than through a fortress)
  const TUNE = { pirates: [1.2, 1.15, 0.1], merfolk: [1.45, 1.35, 0.1], turtle: [2.9, 0.7, 0.1] };
  function reference() { // a fortress assault of this sub-stage, averaged over a few rolls
    let e = 0, d = 0; const n = 6; for (let i = 0; i < n; i++) { const [a, b] = power(RN().enemyArmy('elite', 1, true)) /* (true: as it comes, without the fortresses' own cap, js/run.js G.fortFit) */; e += a; d += b; } return [e / n, d / n];
  }
  function scale(army, kind) { const [re, rd] = reference(), [me, md] = power(army), [th, ta, gr] = (G.Sea.TUNE || TUNE)[kind] || [1, 1, 0], k = 1 + (gr || 0) * (RN().s.stage - 1);
    const hk = clamp(re / Math.max(1, me) * th * k, 0.3, 20), ak = clamp(rd / Math.max(0.1, md) * ta * k, 0.3, 20);
    for (const a of army) { a.card.alphaHp = (a.card.alphaHp || 1) * hk; a.card.alphaAtk = (a.card.alphaAtk || 1) * ak; } return army; }
  const worldOf = (st) => Math.floor(st / 3) + 1;

  const SEA = G.Sea = Object.assign(G.Sea || {}, {
    PAY: 0.75, // what a crossing's plunder is multiplied with (not what is fished: catches below)
    // the music of each part of it (js/music.js): the crossing's own, a calm one for the fishing, and each who comes aboard has theirs. User, 28 Dec: "Combat like pirates and others obv change from the travel scene prior as well"
    tune: (k) => ({ pirates: 'raid', merfolk: 'deep', turtle: 'turtle', sirens: 'lure', fishing: 'fishing', awe: 'awe', mist: 'mist' })[k] || (soulCrossing() ? 'styx' : 'voyage'),
    CHANCE: 0.4, WORLD_CHANCE: 1, TURTLE: 0.1, TUNE, FAR: 0.72, // FAR: how big the pirates look across on their own deck
    EVENTS: [['pirates', 36], ['merfolk', 28], ['fishing', 36]],
    kinds: {
      pirates: { title: 'Pirate Raid!', won: 'Pirates repelled', reward: 6, lost: 'Overrun by pirates', lostSub: 'They plunder your coffers and sail off; the ship is still yours.' },
      merfolk: { title: 'Merfolk & the Kraken', won: 'Kraken driven off', reward: 6, lost: 'Driven from the rail', lostSub: 'The kraken batters the hull until it tires; gold goes overboard.' },
      turtle: { title: 'Dragon Turtle!', won: 'Dragon Turtle beaten', reward: 6, next: 'Go to the turtle', lost: 'The turtle slips away', get lostSub() { const s = RN().s, may = s && s.hand && s.hand.some((cd) => cd.kind !== 'spell' && RN().canTake(cd)); return may ? 'It drags one of yours into the water with it. You keep your catch.' : 'It drags itself back over the side and dives. You keep your catch.'; } },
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
      } else if (SEA.armies && SEA.armies[kind]) { SEA.armies[kind](add, st, crewT, rnd); // (the sirens: js/sirens.js)
      } else if (kind === 'turtle') {
        // before the mast, on the very planks it came down on when it was hauled aboard (landX, landY in G.FishingScene), as far as those are on its own side of the deck
        // (user, 26 Dec: "Ensure dragon turtle starts in front of that wooden pillar in combat, looking like it does when it is first fished out of the water")
        const W = Math.max(640, Math.ceil(G.W || 640)), mast = masts(W)[1], v = RN().s.voyage; add(SEA.turtleId(), worldOf(st), clamp((v && v.turtleX) || mast + 10, mast - 6, W * 0.79) - (W - 640), layout(W, 272).MID + 30, { boss: true });
      }
      return scale(out, kind);
    },
    // battle hooks for G.BattleScene (and the balance harness): boarding, tentacles rooted at the rails, the kraken's retreat
    isArm: (u) => (u.def.like || u.def.id) === 'kraken_tentacle', // (like: the dead one's living twin, js/units/styx_deep.js)
    setup(B, kind) {
      const T = B.T; if (!T || !T.ship) return; B.sea = { kind, t: 0 };
      if (kind === 'merfolk') {
        const tent = B.units.filter((u) => u.team === 1 && SEA.isArm(u));
        for (const u of tent) { const far = u.card.rail !== 'near'; u.pin = [u.x, far ? T.Y0 - 3 : T.H - 11]; u.x = u.pin[0]; u.y = u.pin[1]; u.face = -1; u.rail = far ? 'far' : 'near';
          if (far) { try { u.spr = G.Art.sprite(u.def.sprite + '_low', u.card.tier || 1); } catch (e) {} } } // over the far rail it arches forward (it would rear off the top of the screen)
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
      const tent = B.units.filter((u) => SEA.isArm(u) && u.rail); // (charmed ones too: the arm is still the kraken's)
      K.arms = tent.filter((u) => u.alive && u.rail === 'far').map((u) => ({ x: u.x, u }));
      if (K.angry > 0) K.angry -= dt; if (tent.some((u) => u.alive && u.flash > 0)) K.angry = 0.6;
      if (K.state === 'lurk' && tent.length && tent.every((u) => !u.alive)) { // every arm is cut: the kraken lets go
        K.state = 'retreat'; K.t = 0; B.shake = Math.max(B.shake || 0, 8); G.Sfx.play('roar'); G.Sfx.play('boom');
        if (G.Sea.splash) for (let i = 0; i < 4; i++) G.Sea.splash(B, K.x + (i - 1.5) * 30, T.L.RT + 2, 14, true);
        B.api.text(K.x, T.L.RT + 30, 'The Kraken retreats!', T.soul ? '#7dffc0' : '#9ad8ff', 1.6); S.surrenderAt = 0.7;
      }
      if (K.state === 'retreat') {
        if (K.t > 1.7) K.state = 'gone';
        if (S.surrenderAt != null && K.t >= S.surrenderAt) { S.surrenderAt = null; // the merfolk throw down their tridents and dive for it
          const mer = B.units.filter((u) => (u.team === 1 || (u.charm && u.charm.team === 1)) && u.alive && !u.held && !u.swallowed && /^merfolk/.test(u.def.like || u.def.id));
          for (const u of mer) SEA.dive(B, u);
          if (mer.length) B.api.text(T.W * 0.6, T.L.MID - 20, T.soul ? 'The drowned let go!' : 'The merfolk surrender!', '#ffd23a', 1.6);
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
          B.api.FX.dust(u.x, u.y, 8); B.shake = Math.max(B.shake || 0, 1.5); if (Math.random() < 0.45 || u.card.boss) { const w = u.def.shout ? u.def.shout(u.card.boss) : u.card.boss ? 'AVAST!' : ['Arr!', 'Yarr!', 'Board!', 'Har har!'][(Math.random() * 4) | 0]; B.api.text(u.x, u.y - u.spr.h - 8, w, u.card.boss ? '#ff6a4a' : '#ffe0a0', u.card.boss ? 1.4 : 0.9);
            if (G.Voice) G.Voice.bark(/^merfolk/.test(u.def.id) ? 'merfolk' : u.def.unferried ? (u.card.boss ? 'styxCaptain' : 'styxPirate') : u.card.boss ? 'pirateCaptain' : 'pirate', w); } // a shout as they land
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
    lately(kind) { // the last crossings' encounters, the newest first; with a kind: note it
      let L = SEA._lately; if (!L) { try { L = JSON.parse(localStorage.getItem('warcamp-sea')); } catch (e) {} if (!Array.isArray(L)) L = ['sirens']; }
      if (kind) { L = [kind, ...L].slice(0, 4); try { localStorage.setItem('warcamp-sea', JSON.stringify(L)); } catch (e) {} } return (SEA._lately = L); },
    depart() { // called by 'March on' once the run has moved to the next stage: maybe a crossing by sea
      // only when the army crosses into a new world (1-3 → 2-1, 2-3 → 3-1), and then always: two crossings a run, about as
      // many voyages as the old 38% chance at every in-world step gave
      const s = RN().s; if (!s || s.stage <= 0 || s.stage >= G.BIOMES.length || s.stage % 3 !== 0) return false;
      if (!(RN().rnd() < SEA.WORLD_CHANCE)) return false;
      // what befalls them: never the same as on the last crossing, and the one before that comes seldom, over all runs of this device (with only two crossings a run, plain
      // chance gave some players the sirens again and again; whoever has nothing noted yet gets one of the others)
      const last = SEA.lately(), E = SEA.EVENTS.map(([k, w]) => [k, w * (k === last[0] ? 0 : k === last[1] ? 0.35 : 1)]);
      let x = RN().rnd() * E.reduce((a, e) => a + e[1], 0), kind = E.find((e) => e[1] > 0)[0]; for (const [k, w] of E) { x -= w; if (w > 0 && x <= 0) { kind = k; break; } }
      if (SEA.forceEvent) kind = SEA.forceEvent; // (test scripts)
      SEA.lately(kind); s.voyage = { kind, step: 'sail', seed: (RN().rnd() * 1e9) | 0, to: s.stage }; RN().save(); G.go(G.VoyageScene()); return true;
    },
    resume() { const v = RN().s.voyage; if (!v) { G.go(G.ShopScene()); return; }
      if (v.step === 'fight') G.go(G.fight(v.kind)); else if (v.step === 'turtle') G.go(G.fight('turtle'));
      else if (v.step === 'fish') G.go(G.FishingScene()); else if (v.step === 'loot') G.go(G.SeaLootScene()); else G.go(G.VoyageScene()); },
    arrive() { const s = RN().s; s.voyage = null; RN().save(); G.go(G.ShopScene()); }, // on to the new level's shop, as 'March on' would have
    after(kind, won) { // the battle is over (BattleScene.cont)
      const s = RN().s, v = s.voyage || (s.voyage = { kind, seed: 1, to: s.stage });
      v.step = 'loot'; v.won = !!won; v.fought = kind; v.loot = null; v.kept = null; RN().save(); G.go(G.SeaLootScene());
    },
    // the turtle as it would come along with you: of the tier a tamed legendary beast is here (js/run.js G.tameTier)
    turtleCard: () => ({ id: SEA.turtleId(), kind: 'unit', tier: Math.min(G.topTier(), G.tameTier(RN().s.stage, 'dragon_turtle')) }),
    // pays out once (recorded on the voyage), so a reload on the loot screen can't pay twice
    loot() {
      const s = RN().s, v = s.voyage, st = s.stage, rnd = RN().rnd; if (v.loot) return v.loot;
      const L = v.loot = { gold: 0, lost: 0, relic: null, gem: null, cards: [], haul: v.haul || [], lines: [] };
      const kind = v.fought || v.kind;
      if (kind === 'fishing') { L.lines.push(['The day\'s catch', '']); }
      else if (kind === 'turtle' && v.won && v.kept === 'tame') { L.tamed = SEA.turtleCard(); const M = s.tamed || (s.tamed = []); if (!M.includes(L.tamed.id)) M.push(L.tamed.id); } // (the beast itself instead of what it had swallowed)
      else if (!v.won) {
        if (kind === 'pirates') { L.lost = Math.floor(s.money * 0.35); L.lines.push(['The pirates plunder your coffers', `-$${L.lost}`]); }
        else if (kind === 'merfolk') { L.lost = Math.floor(s.money * 0.2); L.lines.push(['Gold lost overboard as the kraken batters the hull', `-$${L.lost}`]); }
        else { // the dragon turtle does not go alone (user, 26 Dec: "Losing to the dragon turtle causes you to lose a random unit, as they were 'dragged into the water and never seen again'"): any one of the
          // warband, but never your only unit nor the last that can fight (canTake)
          const may = s.hand.filter((cd) => cd.kind !== 'spell' && RN().canTake(cd)), u = may.length ? may[(rnd() * may.length) | 0] : null;
          if (u) { s.hand.splice(s.hand.indexOf(u), 1); L.drowned = u; L.lines.push([`${G.unitName ? G.unitName(G.UNITS[u.id], u.tier) : G.UNITS[u.id].name} was dragged into the water and never seen again`, '']); }
          else L.lines.push([ofStyx('The dragon turtle slides back into the deep', 'The carrion turtle slides back to where it lay'), '']);
        }
        s.money -= L.lost;
      } else {
        L.gold = kind === 'pirates' ? 21 + 4 * st + ((rnd() * 9) | 0) : kind === 'merfolk' ? 18 + 4 * st + ((rnd() * 9) | 0) : 24 + 5 * st + ((rnd() * 10) | 0); // (v0.9.90: about a fifth less than before)
        if (RN().has('treasuremap')) L.gold += 8;
        L.gold = Math.round(L.gold * SEA.PAY); // (user, 28 Dec: "Reduce gold from non-fishing related travel events by about 25%"; the 8 for winning is 6 now, the sirens': js/sirens.js)
        L.relic = RN().pickRelic();
        if (!L.relic || kind === 'turtle') L.gem = G.rollGem('hoard', rnd, kind === 'turtle');
        let g = 0; while (L.cards.length < 3 && g++ < 40) { const cd = Object.assign(RN().foundUnit(rnd, { mode: 'special' }), { recruit: 1 }); if (!L.cards.some((o) => o.id === cd.id)) L.cards.push(cd); }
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
  // the crossing: G.Sea.Art's ships on its painted swell, on a sheet of the game's own pixels blown up crisp
  const VOY_MOOD = {
    pirates: { sky: ['#4e6680', '#c2c4b4'], cloud: '#aab4bc', lit: '#f0eee0', sea: ['#3a6c86', '#123048', '#9accdc'], chop: 1.2, sun: false },
    merfolk: { sky: ['#14142a', '#4e5474'], cloud: '#33364e', lit: '#6a7094', sea: ['#28506a', '#081624', '#6aa4b8'], chop: 1.8, sun: false, moon: true, stars: true },
    fishing: { sky: ['#4a94dc', '#cdeaf4'], cloud: '#dbe8f2', lit: '#ffffff', sea: ['#3c94bc', '#125474', '#b8ecf8'], chop: 0.6, sun: true },
  };
  // the crossing into the last world: the violet dusk of the Styx over a sea of glowing soul ectoplasm
  const VOY_SOUL = { sky: ['#0e0a1e', '#3a2658'], cloud: '#2a1e44', lit: '#5e4688', sea: ['#2a9a7a', '#0c3a30', '#9affd8'], sun: false, moon: false, stars: false, soul: true, foam: SOUL_FOAM };
  const EVTXT = {
    pirates: ['A black sail on the horizon!', 'Pirates are coming alongside: prepare to repel boarders.', 'To arms!'],
    merfolk: ['The sea boils around the hull...', 'Merfolk climb the sides, and something vast stirs below them.', 'Defend the ship!'],
    fishing: ['Calm waters', 'Not a breath of trouble. The crew breaks out the fishing rods.', 'Cast lines'],
  };
  G.VoyageScene = () => {
    const s = G.Run.s, v = s.voyage || { kind: 'fishing' }, kind = v.kind, base = VOY_MOOD[kind] || VOY_MOOD.fishing, nb = G.BIOMES[s.stage] || G.BIOMES[0];
    const mood = soulCrossing() ? Object.assign({}, base, VOY_SOUL, { chop: base.chop * 0.5 }) : base, R = ART, S0 = Math.sin, C0 = Math.cos, pir = kind === 'pirates', mer = kind === 'merfolk', RK = mood.soul && R.SHIP.styx ? 'styx' : 'pirates', rag = (n) => (RK === 'styx' ? 's_' + n : n);
    const FO = mood.soul ? ['#e4fff2', '#8af0c4', '#3aa888'] : mer ? ['#dceef6', '#9cc4d6', '#4e7e98'] : ['#ffffff', '#cfe8f2', '#86b8cc'], tier = clamp(s.stage <= 1 ? 1 : s.stage <= 4 ? 2 : 3, 1, 3), low = () => !!G.LOW, SX = mood.soul ? SEA.styx : null, kt = tier + (SX ? 3 : 0), mf = SX ? 'styx_merfolk' : 'merfolk_warrior'; // (SX: what there is to see on the Styx, kt, mf: its dead kraken and merfolk: js/sea_styx.js)
   
    let t0 = 0, revealed = false, rows = null, key = '', jolt = 0, joltAt = -9, lastHit = {}; const [lc, lg] = A.canvas(360, 240), SL = []; // SL: a canvas for each arm, painted again and again
    G.setMusic(SEA.tune());
    const go = () => { if (kind === 'fishing') { v.step = 'fish'; G.Run.save(); G.go(G.FishingScene()); } else { v.step = 'fight'; G.Run.save(); G.go(G.fight(kind)); } };
    // ---- what comes for her ----
    // the kraken's arms: [x from amidships, y from the waterline, length, thickness, which way it works, when it rises, how often it strikes, its phase, in front of the ship?, how long it holds on]
    const ARMS = [[-152, -7, 156, 14, 1, 2.35, 5.6, 1.9, 0, 1.6], [-34, -9, 176, 14, 1, 2.75, 6.8, 3.9, 0, 1.2], [120, -7, 162, 14, -1, 2.55, 6.1, 0.7, 0, 1.7], [-104, 30, 126, 16, 1, 3.05, 6.4, 0.9, 1, 1.5], [92, 27, 136, 17, -1, 3.35, 5.9, 2.6, 1, 1.4]];
    function arm(g, i, x, y, t) { const a = ARMS[i], [dx, dy, L, r, sd, t1, P, ph, , hold] = a; if (t < t1 - 0.4) return; const X = x + dx, Y = y + dy, W = (q) => R.doing(q, t1, P, ph, hold), up = W(t).up, base = Y + (1 - up) * L * 0.55 + 7;
      if (up > 0.02) { const B = SL[i] || (SL[i] = { f: -1 }), f = Math.floor(t * (low() ? 12 : 20) + i * 0.4); if (B.f !== f) { B.f = f; B.p = R.limb(B.P = R.spine(0, 0, L, r, sd, t, ph * 2.3 + i, W, {}), kt, { roll: (u) => sd * (1.08 - 0.18 * S0(u * 3.1 + t * 0.6 + i)), t, into: B.p && B.p.c, bounce: mood.sea[0], cut: L * 0.6 }); if (B.p) { /* its pixels, where they lie from its root */ } }
        const q = B.p; if (q) { const cut = Y + 3 - (base + q.y); if (cut > 1) g.drawImage(q.c, 0, 0, q.w, Math.min(q.h, cut), Math.round(X + q.x), Math.round(base + q.y), q.w, Math.min(q.h, cut)); R.drip(g, B.P, t + i * 0.3, up < 1 ? 1.4 : 0.6, Y + 2, FO, X, base); } if (B.ht != null && t - B.ht < 1) { R.crown(g, X + sd * L * 0.5, Y + 1, t - B.ht, r * 0.8, FO); R.crown(g, X + sd * L * 0.34, Y + 1, t - B.ht - 0.06, r * 0.55, FO); } }
      R.froth(g, X, Y + 2, r * (0.5 + 0.6 * up), t + i, FO, 1.1); const z = t - t1; if (z > 0 && z < 1.1) R.crown(g, X, Y, z, r * 1.05, FO); // the sea thrown up as it breaks out
      const hit = R.struck(t, t1, P, ph), n = Math.floor((t - t1 - 1.7 - ph) / P); if (hit >= 0 && hit < 0.12 && lastHit[i] !== n) { lastHit[i] = n; if (a[8] && SL[i]) SL[i].ht = t + 0.09; joltAt = t; jolt = -sd * (dx < 0 ? 1 : 1) * 0.014; } }
    // the merfolk: heads that rise and look, then one after another they leap, trident first, and dive again nearer the ship
    let MF = null; const SW = [[150, 46, 3.0, 3.4, -1], [212, 62, 3.4, 4.1, -1], [-172, 56, 3.2, 3.8, 1], [-232, 74, 3.7, 4.4, 1], [262, 40, 3.9, 3.7, -1]];
    function swimmer(g, i, x, y, t) { const [dx, dy, t1, P, d] = SW[i]; if (t < t1) return; const c = (t - t1) % P, lp = 0.95, Y = y + dy, X = x + dx; if (!MF) MF = A.sprite(mf, tier); const put = (f, px, py, cutY, rot) => { g.save(); if (cutY != null) { g.beginPath(); g.rect(px - 60, cutY - 90, 120, 90); g.clip(); } g.translate(Math.round(px), Math.round(py)); if (rot) g.rotate(rot); g.scale(d, 1); g.drawImage(f.c, -Math.round(f.ax), -Math.round(f.ay)); g.restore(); };
      if (c < P - lp - 0.25) { const k = R.ease(c / 0.5) * (1 - R.ease((c - (P - lp - 0.65)) / 0.4)), f = MF.walk[(Math.floor(t * 3 + i) % MF.walk.length)]; if (k > 0.05) { put(f, X, Y + f.ay * (1 - k * 0.62) + S0(t * 2 + i) * 1.5, Y, 0); R.froth(g, X, Y, 7, t + i, FO, 0.9); } }
      else { const k = clamp((c - (P - lp)) / lp, 0, 1), f = MF.atk ? MF.atk[k < 0.5 ? 0 : 1] : MF.walk[0]; if (c >= P - lp) { const px = X + d * 58 * k, h = 4 * k * (1 - k) * 46, a = Math.atan2(-(1 - 2 * k) * 184, 58) * 0.5; put(f, px, Y + f.ay * 0.5 - h, Y + 1, d * (a + 0.12)); } const z = c - (P - lp); R.crown(g, X, Y, z, 7, FO); R.crown(g, X + d * 58, Y, z - lp * 0.86, 9, FO); } }
    // the raiders' grapnels: thrown over in an arc, they bite and the lines draw taut. Then the first of them come across hand over hand
    function grapnels(g, px, py, x, y, t, pq, oq) { const H = R.hull(RK), O = R.hull('ours'), L = [[70, 0.0], [84, 0.35], [52, 0.75]], T = [[-112, 0], [-96, 1], [-84, 2]]; L.forEach(([fx, d], i) => { const z = t - 4.35 - d; if (z < 0) return; const k = Math.min(1, z / 0.55), ax = px + fx, ay = py + H.rail(fx) - fx * pq, tx = x + T[i][0], ty = y + O.rail(T[i][0]) - T[i][0] * oq, bx = mix(ax, tx, k), by = mix(ay, ty, k) - S0(k * PI) * 34 * (1 - i * 0.12), sag = k < 1 ? 10 * (1 - k) : 5 * Math.exp(-(z - 0.55) * 2.4) + 3 + S0(t * 2 + i) * 1; const n = 30; for (let j = 0; j <= n; j++) { const u = j / n, X = Math.round(mix(ax, bx, u)), Y = Math.round(mix(ay, by, u) + S0(u * PI) * sag); g.fillStyle = '#1c1410'; g.fillRect(X, Y, Math.ceil(Math.abs(bx - ax) / n) + 1, 1); g.fillStyle = j % 2 ? '#c8a878' : '#8a6e4a'; g.fillRect(X, Y - 1, Math.ceil(Math.abs(bx - ax) / n) + 1, 1); }
        g.fillStyle = '#14121a'; g.fillRect(Math.round(bx) - 2, Math.round(by) - 3, 6, 6); g.fillStyle = '#b8bcc8'; g.fillRect(Math.round(bx), Math.round(by) - 2, 1, 4); g.fillRect(Math.round(bx) - 1, Math.round(by) + 1, 1, 1); g.fillRect(Math.round(bx) + 2, Math.round(by) + 1, 1, 1); g.fillRect(Math.round(bx) + 1, Math.round(by) + 2, 1, 1);
        // hand over hand along the line, legs hooked round it
        if (z > 1.0) { const u = ((z - 1.0) * 0.34 + i * 0.1) % 1.3; if (u < 1) { const X = Math.round(mix(ax, tx, u)), Y = Math.round(mix(ay, ty, u) + S0(u * PI) * sag), p = R.fig('haul' + (Math.floor(t * 6 + i) % 2), rag(['tan', 'plum', 'slate'][i]), rag(i === 1 ? 'bone' : 'red')); g.drawImage(p.c, X - p.ax, Y - 2); } } }); }
    // and one after another they swing across on a line from their yard's end, a blade in their teeth, and drop behind our rail; the line swings back
    function swingers(g, px, py, x, y, t, pq, oq) { const H = R.hull(RK), O = R.hull('ours'), z = t - 5.1; if (z < 0) return; const P = 2.9, n = Math.floor(z / P), c = z % P, vx = px + 70, vy = py - 112 - 70 * pq, ax = px + 24, ay = py + H.rail(24) - 24 * pq + 2, lx = x - 97 + (n % 3) * 5, ly = y + O.rail(-96) + 96 * oq - 1, La = Math.hypot(ax - vx, ay - vy), Lb = Math.hypot(lx - vx, ly - vy) - 9, A0 = Math.atan2(ax - vx, ay - vy), A1 = Math.atan2(lx - vx, ly - vy); let a, L, on = c < 1.25;
      if (on) { const k = c / 1.25, e = 0.5 - 0.5 * C0(PI * k); a = mix(A0, A1, e); L = mix(La, Lb, k) * (1 - 0.17 * S0(PI * k)); } else { const q = c - 1.25; a = mix(A1, A0 * 0.5, 1 - Math.exp(-q * 1.7)) * 1 + S0(q * 3.4) * 0.34 * Math.exp(-q * 1.1); L = mix(Lb, La, Math.min(1, q)); if (n >= 0 && q > P - 1.7) a = mix(a, A0, R.ease((q - (P - 1.7)) / 0.4)); }
      const hx = vx + S0(a) * L, hy = vy + C0(a) * L; R.line(g, vx, vy, hx, hy + (on ? 0 : 3), '#1c1410'); R.line(g, vx + 1, vy, hx + 1, hy + (on ? 0 : 3), '#b89868', 2);
      const p = R.fig('swing', rag(['plum', 'tan', 'slate'][n % 3]), rag(n % 2 ? 'bone' : 'red')); if (on) g.drawImage(p.c, Math.round(hx) - p.ax, Math.round(hy) - 2); else if (c < 1.55) { const q = (c - 1.25) / 0.3, Y = Math.round(hy0(ly, q)); const h = Math.min(p.c.height, Math.round(ly + 2 - Y)); if (h > 0) g.drawImage(p.c, 0, 0, p.c.width, h, Math.round(lx) - p.ax, Y, p.c.width, h); } }
    const hy0 = (ly, q) => ly - 11 + q * q * 14;
    // far off, a sail: no more than a dark notch on the horizon
    const speck = (g, x, y, k) => { g.fillStyle = mood.soul ? '#2a1420' : '#3c4a58'; g.fillRect(x - 5 * k, y - 2 * k, 10 * k, 2 * k); g.fillRect(x - 4 * k, y - 3 * k, 2 * k, k); for (const [a, h, w] of [[-3, 6, 2], [0, 8, 3], [3, 6, 2]]) g.fillRect(Math.round(x + a * k - w * k / 2), y - (h + 2) * k, w * k, h * k - 1); };
    // while she sails, the sea round her deck is painted ahead of time, a row now and then, for the scene that comes next
    let tick = 0; const warm = []; { const soul = !!mood.soul, M2 = soul ? MOOD.soul : MOOD[kind] || MOOD.fishing; for (let q = 0; q < 5; q++) for (let v = 0; v < 4; v++) warm.push(() => deckRow(M2, soul ? SOUL_FOAM[0] : '#ffffff', q, v)); }
    // the clouds over her: [which, how wide, its colours], far ones first
    const CL = [0, 1, 2, 3, 4, 5, 6].map((i) => { const far = i < 3; return [i + (mer ? 20 : 3), far ? 70 + i * 26 : 120 + (i % 3) * 46, far ? G.Hy.mix(mood.cloud, mood.sky[1], 0.5) : mood.cloud, far ? G.Hy.mix(mood.lit, mood.sky[1], 0.4) : mood.lit]; });
    const sea = (w, h) => { const k9 = w + '|' + h + '|' + G.LOW; if (key !== k9) { if (key) for (const q of [...R.KEEP.keys()]) if (/^(sky|strip)/.test(q)) R.KEEP.delete(q); /* (the window was resized) */ key = k9; rows = R.swell(h, Math.round(h * 0.42), mood, 1, Math.round(h * 0.72) + 3); } return rows; };
    return {
      ready() { // everything the crossing shows, painted while the screen is still black
        const w = Math.round(G.W), h = Math.round(G.H), touch = (f) => f && f.c; const L = [() => R.sky(w, Math.round(h * 0.42), mood), ...CL.map((q) => () => R.cloud(...q)), ...sea(w, h).map((r) => () => r.c()), ...R.jobs(pir ? ['ours', RK] : ['ours']), () => R.mirror('ours', G.Hy.mix(rows[rows.at].base, '#04101a', 0.34))];
        if (SX) L.push(...SX.jobs(w, h, kind)); if (mer) L.push(() => R.head(kt), () => { MF = A.sprite(mf, tier); }, ...[0, 1, 2, 3].map((i) => () => touch(MF.walk[i])), ...[0, 1].map((i) => () => MF.atk && touch(MF.atk[i])));
        if (pir) L.push(() => { for (const [n, co, tr] of [['swing', 'plum', 'red'], ['swing', 'tan', 'bone'], ['swing', 'slate', 'red'], ['swing', 'plum', 'bone'], ['swing', 'tan', 'red'], ['swing', 'slate', 'bone'], ['haul0', 'tan', 'red'], ['haul1', 'tan', 'red'], ['haul0', 'plum', 'bone'], ['haul1', 'plum', 'bone'], ['haul0', 'slate', 'red'], ['haul1', 'slate', 'red']]) R.fig(n, rag(co), rag(tr)); });
        return L; },
      update(dt) { t0 += dt; if (t0 > 0.8 && warm.length && ++tick % 5 === 0) warm.shift()(); if (t0 > 3.4 && !revealed) { revealed = true; G.Sfx.play(kind === 'fishing' ? 'coin' : 'horn'); if (kind !== 'fishing') G.setMusic(SEA.tune(kind)); /* (they are upon us: their music, right into the fight) */ } },
      draw(c, t) {
        const w = Math.round(G.W), h = Math.round(G.H); if (lc.width !== w || lc.height !== h) { lc.width = w; lc.height = h; }
        const g = lg, hz = Math.round(h * 0.42), wl = Math.round(h * 0.72); g.imageSmoothingEnabled = false; sea(w, h);
        const T = t0, ch = Math.sqrt(mood.chop), rk = clamp((T - 2.2) / 2.5, 0, 1), re = 1 - Math.pow(1 - rk, 2.4);
        // ---- the sky ----
        g.drawImage(R.sky(w, hz, mood), 0, 0);
        if (mood.moon || mood.sun) { const sx = Math.round(w * 0.87), sy = Math.round(hz * (mood.sun ? 0.36 : 0.34)), rr = mood.sun ? 15 : 12, cc = mood.sun ? ['#fff8d8', '#ffe28a', '#ffd060'] : ['#f4f4e4', '#d4d8dc', '#a4acc0']; for (let y = -rr; y <= rr; y++) { const q = Math.round(Math.sqrt(rr * rr - y * y)); g.fillStyle = cc[y < -rr * 0.2 ? 0 : y < rr * 0.5 ? (mood.sun ? 0 : 1) : 1]; g.fillRect(sx - q, sy + y, q * 2 + 1, 1); } if (!mood.sun) { g.fillStyle = cc[2]; for (const [a, b, e, f] of [[-4, -5, 4, 3], [3, 1, 5, 4], [-7, 4, 3, 2], [1, -9, 3, 2]]) g.fillRect(sx + a, sy + b, e, f); } else for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + 0.13, l = 20 + (i % 2) * 4 + S0(T * 1.4 + i) * 1.5; R.line(g, sx + C0(a) * 19, sy + S0(a) * 19, sx + C0(a) * l, sy + S0(a) * l, cc[1]); } }
        const flash = mer && !mood.soul && S0(T * 0.7) > 0.985, bolt = flash && (S0(T * 60) > -0.3); if (bolt) { let x = w * 0.2, y = 0; g.fillStyle = '#f4f0ff'; for (let i = 0; y < hz; i++) { const nx = x + (hash(i * 7 + 3) - 0.42) * 16, ny = y + 6 + hash(i * 3) * 9; R.line(g, x, y, nx, Math.min(hz, ny), '#f4f0ff'); R.line(g, x + 1, y, nx + 1, Math.min(hz, ny), i < 9 ? '#c8c0ff' : '#f4f0ff'); if (i === 4 || i === 8) R.line(g, x, y, x + (i === 4 ? 24 : -20), y + 22, '#c8c0ff'); x = nx; y = ny; } }
        for (let i = 0; i < 7; i++) { const far = i < 3, cw = CL[i][1], sp = far ? 1.6 + i * 0.5 : 4 + i * 1.3, x = Math.round((((i * 171 + (far ? 60 : [0, 0, 0, 52, 262, 0, 116][i]) - T * sp) % (w + cw * 1.2)) + w + cw * 1.2) % (w + cw * 1.2) - cw), y = far ? hz - Math.round(cw * 0.45) + 1 : 6 + (i * 37) % Math.max(20, hz - 84); g.drawImage(R.cloud(...CL[i]), x, y); }
        if (flash) { g.fillStyle = 'rgba(214,208,255,0.3)'; g.fillRect(0, 0, w, hz); }
        if (SX) SX.back(g, w, h, hz, T, kind);
        // ---- her course: with the raiders closing from astern she lies further ahead ----
        const sx = Math.round(w * (pir ? mix(0.45, 0.68, R.ease((T - 1.6) / 3)) : mer ? 0.44 : 0.46) + S0(T * 0.4) * 5), je = Math.exp(-(T - joltAt) * 2.6), jp = T - joltAt < 3 ? jolt * je * C0((T - joltAt) * 7) : 0, heave = S0(T * 1.15) * 3.2 * ch + (T - joltAt < 3 ? Math.abs(jolt) * 260 * je * S0((T - joltAt) * 7 + 0.4) : 0), sy = wl + heave, pitch = S0(T * 1.15 - 1.1) * 0.02 * ch + S0(T * 0.67) * 0.006 + jp;
        const at = rows.at, scr = pir ? (sx - w * 0.45) * 0.8 : 0;
        for (let i = 0; i < at; i++) { rows[i].draw(g, w, T, -scr); if (SX) SX.row(g, rows, i, w, T, kind, -scr); if (i === 0 && pir && T < 2.6) { const x = Math.round(mix(sx - 120, -24, R.ease((T - 0.2) / 2.3))); speck(g, x, hz + 2 + Math.round(S0(T * 2)), T > 1.3 ? 2 : 1); }
          if (i === at - 1 && (mood.sun || mood.moon)) { const mx = w * 0.87; g.globalAlpha = 0.8; for (let j = 0; j < 34; j++) { const p = j / 34, y = hz + 2 + Math.pow(p, 1.6) * (wl - hz) * 0.95, l = (3 + p * 13) * (0.55 + 0.45 * S0(T * 2.6 + j * 2.1)); if (S0(T * 1.9 + j * 5) < -0.35) continue; g.fillStyle = mood.sun ? (j % 3 ? '#fff4c4' : '#ffe08a') : (j % 3 ? '#b8ccdc' : '#7e9cb4'); g.fillRect(Math.round(mx - l / 2 + S0(j * 7.3 + T * 0.8) * (2 + p * 12)), Math.round(y), Math.max(1, Math.round(l)), 1); } g.globalAlpha = 1; } }
        if (mood.soul) soulSea(g, T, 0, hz + 1, w, wl, 91, 1);
        // ---- behind her: the raider, or the kraken ----
        if (pir && T > 2.0) { const px = Math.round(mix(-230, sx - 246, re)), py = wl - 8 + S0(T * 1.05 + 1.3) * 3, pp = S0(T * 1.05 + 0.4) * 0.022 + (1 - rk) * 0.012; R.wake(g, px - 88, py + 2, T + 3, 120, FO); R.layer(c, lc, g, w, h); R.afloat(c, RK, T + 1.7, px, py, pp, w, h, Math.round(Math.max(py, wl - 8) + 2) + 2); R.bow(g, px + 88, Math.max(py, wl - 8) + 2, T + 0.4, 190, 0.75 + (1 - rk) * 0.5 + pp * 10, FO);
          const gz = T - 3.55; if (gz > 0 && gz < 1.7) { const gx = px + 72, gy = py - 22; if (gz < 0.09) { g.fillStyle = '#fff4b0'; g.fillRect(gx, gy - 3, 13, 7); g.fillStyle = '#ffb040'; g.fillRect(gx + 9, gy - 1, 9, 3); } for (let i = 0; i < 9; i++) { const k = gz / 1.7, r = (2 + hash(i) * 4) * (1 - k) + 1.2; if (hash(i * 3) < k * 0.9) continue; R.foam(g, gx + 6 + (10 + hash(i * 7) * 26) * Math.sqrt(k), gy - k * 12 * hash(i * 5) + (hash(i * 9) - 0.5) * 9, r, RK === 'styx' ? ['#d8fff0', '#8ad8b8', '#3f8f78'] : ['#f0ece4', '#c4c0bc', '#8a8890']); } } // a shot across her stern
          R.crown(g, sx - 142, wl + 4, T - 3.95, 10, FO); rows._px = [px, py, pp]; }
        if (mer && T > 2.4) { const up = R.ease((T - 2.7) / 2.2), hx = sx + (w - sx > 330 ? 236 : 206), hy = wl - 2 + (1 - up) * 92 + S0(T * 0.9) * 2.5, clipY = wl - 1; if (up > 0.02) { const bl = (T * 0.23 + 0.3) % 1; g.save(); g.beginPath(); g.rect(0, 0, w, clipY); g.clip(); R.drawHead(g, hx, hy, kt, { open: up < 0.55 ? 0.25 : bl < 0.03 ? 0 : 1, look: -0.8 + S0(T * 0.6) * 0.25, angry: T > 4.6 }); g.restore(); const hw = 40 + 52 * up; R.sheet(g, hx - hw, hx + hw + 4, clipY + 4, (X) => { const u = (X - hx) / hw; return (2.2 + 2.2 * (0.5 + 0.5 * S0(X * 0.21 + T * 3.1)) + (1 - up) * 5) * Math.min(1, (1 - u * u) * 4); }, S0(T * 0.9) * 14, FO, 21); if (T < 5.4) { R.crown(g, hx - 30, clipY, T - 3.05, 13, FO); R.crown(g, hx + 26, clipY, T - 3.4, 15, FO); R.crown(g, hx - 4, clipY, T - 3.85, 12, FO); } } for (let i = 0; i < 3; i++) arm(g, i, sx, wl, T); }
        // ---- herself: wake, hull, the water torn along her side ----
        R.wake(g, sx - 98, sy + 3, T, Math.min(260, sx), FO); R.layer(c, lc, g, w, h); R.afloat(c, 'ours', T, sx, sy, pitch, w, h, Math.round(Math.max(sy, wl) + 2) + 2);
        if (pir && rows._px && T > 4.3) { grapnels(g, rows._px[0], rows._px[1], sx, sy, T, rows._px[2], pitch); swingers(g, rows._px[0], rows._px[1], sx, sy, T, rows._px[2], pitch); }
        // ---- the water in front: her likeness in it, then row after row ----
        for (let i = at; i < rows.length; i++) { rows[i].draw(g, w, T, -scr * 1.2); if (SX) SX.row(g, rows, i, w, T, kind, -scr * 1.2); if (i === at) { R.reflect(g, 'ours', sx, wl + 9, T, G.Hy.mix(rows[i].base, '#04101a', 0.34)); R.bow(g, sx + 100, Math.max(sy, wl) + 2, T, 215, 0.45 + mood.chop * 0.25 - pitch * 22, FO); } if (mer && i === at) for (let j = 3; j < 5; j++) arm(g, j, sx, wl, T); if (mer && i === Math.min(rows.length - 1, at + 1)) for (let j = 0; j < SW.length; j++) swimmer(g, j, sx, wl, T); }
        if (mood.soul) soulSea(g, T + 3, 0, Math.round(wl + 14), w, h, 57, 1);
        // ---- gulls, or rain ---- (no bird flies over the Styx: user, 25 Dec)
        if (!mer && !mood.soul) for (let i = 0; i < (kind === 'fishing' ? 6 : 3); i++) { const gx = Math.round(((i * 142 + T * (24 + i * 8)) % (w + 60)) - 30), gy = Math.round(38 + i * 17 + S0(T * 1.3 + i) * 7), f = Math.floor(T * 5 + i * 1.7) % 4, a = f === 0 ? -3 : f === 2 ? 2 : 0; g.fillStyle = '#39424e'; for (const d of [-1, 1]) { R.line(g, gx, gy + 1, gx + d * 4, gy - 1 + a * 0.4 + 1, '#39424e'); R.line(g, gx + d * 4, gy + a * 0.4, gx + d * 8, gy + a + 1, '#39424e'); R.line(g, gx, gy, gx + d * 4, gy - 1 + a * 0.4, '#f6f6f2'); R.line(g, gx + d * 4, gy - 1 + a * 0.4, gx + d * 8, gy + a, '#c8d0d8'); } g.fillStyle = '#f6f6f2'; g.fillRect(gx - 1, gy, 4, 2); g.fillStyle = '#e8a030'; g.fillRect(gx + 3, gy, 1, 1); }
        else if (mer && !mood.soul) { g.fillStyle = '#8aa4bc'; for (let i = 0, n = low() ? 40 : 90; i < n; i++) { const q = R.fr(T * (1.7 + hash(i) * 0.6) + hash(i * 7)), x = hash(i * 13 + Math.floor(T * (1.7 + hash(i) * 0.6) + hash(i * 7)) * 5) * (w + 60) - 20 - q * 34, y = q * (h + 20) - 10, l = 4 + (i % 3) * 2; for (let j = 0; j < l; j += 2) g.fillRect(Math.round(x - j * 0.2), Math.round(y + j), 1, 2); } }
        R.more(pir ? ['ours', RK] : ['ours'], low() ? 2 : 4);
        R.layer(c, lc, g, w, h);
        G.midBlock(c, () => this.body(c, t));
      },
      body(c) {
        const cx = G.W / 2;
        G.txt(c, `Setting sail for ${nb.stage} · ${nb.name}`, cx, 26, '#fff4d0', 16, 'center', true, true);
        if (!revealed) { G.txt(c, SX ? SX.words.way : 'The crossing takes a day and a night...', cx, 46, '#d8e8f0', G.bodyPx(), 'center'); G.hit(0, 0, G.W, G.H, { click: () => { t0 = Math.max(t0, 3.4); } }); return; }
        const [a, b2, btn] = (mood.soul && SEA.SOULTXT && SEA.SOULTXT[kind]) || EVTXT[kind] || EVTXT.fishing, k = clamp((t0 - 3.4) * 3, 0, 1);
        c.save(); c.globalAlpha = k; G.panel(c, cx - 210, 52, 420, 54, 'rgba(20,14,24,0.85)');
        G.txt(c, a, cx, 72, kind === 'pirates' ? '#ff8a6a' : kind === 'merfolk' ? (SX ? '#8af0c4' : '#9ad8ff') : '#ffe08a', 18, 'center', true, true); G.txt(c, b2, cx, 93, '#e8e0f0', G.fitPx(c, b2, 400, G.bodyPx()), 'center'); c.restore();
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
    ['gem', 'Sunken Gem', G.GEMS.fish, 'An evolve gem from the sea floor'],
    ['bottle', 'Message in a Bottle', 12, 'A soggy note, and a few coins'],
    ['card', 'Drowned Recruit', 4, 'A soldier fished out of the sea joins up'],
  ];
  function rollCatch(rnd, st, allowTurtle) {
    const forced = SEA.forceCatch && SEA.forceCatch.length ? SEA.forceCatch.shift() : null; // (test scripts: queue up what bites next)
    if (forced === 'turtle' || (!forced && allowTurtle && !G.chal('common') && rnd() < SEA.TURTLE)) return { id: 'turtle', name: ofStyx('DRAGON TURTLE!', 'CARRION TURTLE!') };
    // Loaded Dice: junk (boots, kelp) bites 25% less often
    const dice = RN().s && RN().s.relics.includes('dice'), wt = (e) => (dice && (e[0] === 'boots' || e[0] === 'kelp') ? e[2] * 0.75 : e[2]);
    let x = rnd() * CATCH.reduce((a, e) => a + wt(e), 0), c = CATCH[0]; for (const e of CATCH) { x -= wt(e); if (x <= 0) { c = e; break; } }
    if (forced) c = CATCH.find((e) => e[0] === forced) || c;
    const w = worldOf(st), o = { id: c[0], name: c[1], desc: c[3], gold: 0 };
    if (c[0] === 'fish') o.gold = 1 + ((rnd() * 3) | 0) + w;
    if (c[0] === 'chest') o.gold = 8 + ((rnd() * 5) | 0) + 2 * w;
    if (c[0] === 'bottle') o.gold = 4 + ((rnd() * 3) | 0);
    if (c[0] === 'gem') o.gem = G.rollGem('found', rnd);
    if (c[0] === 'card') o.card = Object.assign(RN().foundUnit(rnd), { recruit: 1 });
    return soulCrossing() ? SEA.styxCatch(o, rnd) : o;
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
  const iconOf = (it) => (soulCrossing() && SEA.styxIcon(it)) || (it.id === 'chest' ? G.icons.chest : it.id === 'gem' ? G.gemIcon[it.gem] : catchIcon(it.id));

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
    war_elephant: { by: 'trunk', armed: true }, hawk_riders: { by: 'arm', armed: true }, eagle_knight: { by: 'arm', armed: true }, roc: { by: 'arm', armed: true }, elf_outrider: { by: 'arm', armed: true },
    goblin_cannon: { by: 'crew', at: [-4, -58], l: 6 }, goblin_mech: { keep: true }, goblin_stomper: { keep: true }, // (the gunner's own arm over the rim; in the machine's own fist)
    goblin_gyrocopter: { by: 'crew', at: [6, -18], l: 5 }, goblin_blimp: { by: 'crew', at: [14, -26], l: 5, len: 20 },
    giant_spiders: { by: 'lash' }, spiderling: { by: 'lash' }, spider_queen: { by: 'lash' }, // spun to the knee of a front leg with their own silk
    intellect_devourer: { by: 'lash' }, giant_scorpion: { by: 'jaws' }, glabrezu: { by: 'jaws', at: [26, -32] },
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
    const big = len > 36 ? 1 : 0, dx = Math.cos(a), dy = Math.sin(a), s = dx >= 0 ? 1 : -1, butt = -hold - 2 - big, cork = hold + 1, at = (d) => { const k = Math.max(0, d / len); return [x + dx * d, y + dy * d + bow * k * k]; }, TN = SEA.rodTint(), dot = (d, w, col, o = 0) => { const [px, py] = at(d); c.fillStyle = (TN && TN[col]) || col; c.fillRect(Math.round(px - dy * o * s - w / 2), Math.round(py + dx * o * s - w / 2), w, w); };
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
  function nextNote() { if (soulCrossing()) return SEA.styxNote();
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
      const a = c.getTransform().a, W = (q) => c.measureText(q).width, lay = (m) => { const L = []; let line = ''; for (const w of G.words(text)) { const q = line ? line + ' ' + w : w; if (line && W(q) > m) { L.push(line); line = w; } else line = q; } L.push(line); return L; };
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
    const fit = (str, z, col, yy) => { str = G.tr(str); let q = str; for (;;) { c.font = `700 ${z}px ${G.FONT}`; if (c.measureText(q).width <= tw) break; if (z > 7.5) z -= 0.5; else { str = str.slice(0, -1); q = str.trimEnd() + '\u2026'; if (!str) break; } } G.txt(c, q, tx, yy, col, z, 'left', true); };
    G.panel(c, x, y, w, H, '#1a1220'); if (h.card) G.drawCardFx(c, h.card, ix + Math.round((ih - iw) / 2), y + F + M, iw, ih, { time }); else { c.imageSmoothingEnabled = false; c.drawImage(iconOf(h), ix, y + F + M, ih, ih); }
    const mid = y + H / 2; fit(h.name, 10.5, '#ffffff', mid - 6.5);
    fit(h.gold ? `+$${h.gold}` : h.gem ? `${G.gemInfo(h.gem).name} Gem` : h.card ? 'A recruit!' : 'Worthless', 10.5, h.gold ? '#ffd23a' : h.gem ? G.gemInfo(h.gem).color : h.card ? '#9ad8ff' : '#a098b0', mid + 7.5);
    if (h.gold && h.note) { const w0 = c.measureText(`+$${h.gold}`).width + 5; tx += w0; tw -= w0; fit('\u00b7 read it', 10.5, '#ffd23a', mid + 7.5); } // (the sum in the same figures as every other catch)
    G.hit(x, y, w, H, { info: h.card ? h.card : h.gem ? { item: { type: 'gem', rarity: h.gem } } : null, click: h.note ? () => readNote(h.note) : undefined });
  }
  G.FishingScene = () => {
    const RNr = RN(), s = RNr.s, v = s.voyage || (s.voyage = { kind: 'fishing', seed: 7, to: s.stage, step: 'fish' }), st = s.stage;
    v.haul = v.haul || []; v.casts = v.casts || 0;
    G.setMusic(SEA.tune('fishing'));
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
    // where a float can lie and be seen: open water within reach of the rod, clear of the flags, the sails, every rope and everybody (and the line
    // to it crosses as little as may be). water(a, low): the good spots for angler a, the best first; low: the highest a turtle may take it
    let OPEN = null; const open = () => { if (OPEN) return OPEN; const h = L.RT + 2, [cv, g] = A.canvas(FW, h), bad = new Float32Array(FW * h).fill(99); for (const tm of [0.3, 0.9, 1.6]) { g.clearRect(0, 0, FW, h); T.aloft(g, tm); for (const a of anglers) for (const k of ['rest', 'wait']) { g.save(); g.translate(a.x, a.y); a.g.time = 0.001; drawAngler(g, a.g, blend(a.g.K[k], a.g.K[k], 0)); g.restore(); } const px = g.getImageData(0, 0, FW, h).data; for (let i = 0; i < FW * h; i++) if (px[i * 4 + 3] > 40) bad[i] = 0; }
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < FW; x++, i++) { if (!bad[i]) continue; let d = Math.min(bad[i], x + 1, FW - x, y + 3, h - y); if (y) d = Math.min(d, bad[i - FW] + 1, x ? bad[i - FW - 1] + 1.4 : 99, x < FW - 1 ? bad[i - FW + 1] + 1.4 : 99); if (x) d = Math.min(d, bad[i - 1] + 1); bad[i] = d; }
      for (let y = h - 1, i = FW * h - 1; y >= 0; y--) for (let x = FW - 1; x >= 0; x--, i--) { let d = bad[i]; if (y < h - 1) d = Math.min(d, bad[i + FW] + 1, x ? bad[i + FW - 1] + 1.4 : 99, x < FW - 1 ? bad[i + FW + 1] + 1.4 : 99); if (x < FW - 1) d = Math.min(d, bad[i + 1] + 1); bad[i] = d; }
      return (OPEN = { h, d: bad }); };
    const water = (a, low) => { const O = open(), [rx, ry] = rodEnd(a.g, a.g.K.wait), tx = a.x + rx, ty = a.y + ry, out = [], at = (x, y) => (x >= 0 && x < FW && y >= 0 && y < O.h ? O.d[Math.round(y) * FW + Math.round(x)] : 9);
      for (let y = low ? 20 : 16; y <= (low || O.h - 9); y += 2) for (let x = Math.max(12, Math.round(tx - 34)); x <= Math.min(FW - 12, tx + 78); x += 3) { const d = Math.min(at(x, y - 3), at(x, y - 7) + 1.5, at(x, y + 3) + 2); let n = 0; for (let k = 2; k < 12; k++) if (at(mix(tx, x, k / 12), mix(ty, y - 8, k / 12)) < 1.5) n++; out.push([x, y, Math.min(d, 12) * 1.5 - Math.abs(x - tx - 24) * 0.05 - n * 0.7 - Math.max(0, 24 - y) * 0.15, d]); }
      return out.sort((p, q) => q[2] - p[2]); };
    const home = (a) => a.home || (a.home = water(a)[0]);
    // the float: a red cap over a white belly and a quill on top, its waterline at (x, y); dip: px it is pulled under; free: in the air, all of it seen
    const [FLT, FC] = T.soul ? SEA.STYX_FLOAT : [['...y...', '...y...', '..kkk..', '.kpprk.', 'kprrrdk', 'krrrddk', 'kwwwssk', 'kwwsssk', '.kwssk.', '..kkk..'], { k: '#1c0e14', y: '#ffd84a', p: '#ff9a78', r: '#ea3524', d: '#a81a1c', w: '#ffffff', s: '#c2cede' }], FF = T.soul ? ['#e4fff2', '#8af0c4'] : ['#ffffff', '#bfe2ee'];
    const drawFloat = (c, x, y, dip, free, time) => { x = Math.round(x); y = Math.round(y); const wet = free ? 0 : 2, top = y - (FLT.length - wet) + Math.round(dip || 0); if (!free) { c.fillStyle = 'rgba(6,26,40,0.42)'; c.fillRect(x - 3, y, 7, 2); c.fillRect(x - 2, y + 2, 5, 1); }
      FLT.forEach((row, j) => { if (!free && top + j >= y) return; for (let i = 0; i < 7; i++) if (FC[row[i]]) { c.fillStyle = FC[row[i]]; c.fillRect(x - 3 + i, top + j, 1, 1); } });
      if (!free) { const w = Math.round(Math.sin(time * 2.4 + x)); c.fillStyle = FF[0]; c.fillRect(x - 5 - (w > 0 ? 1 : 0), y, 3, 1); c.fillRect(x + 3 + (w < 0 ? 1 : 0), y, 3, 1); c.fillStyle = FF[1]; c.fillRect(x - 3, y + 1, 7, 1); } return [x, Math.min(y, top)]; };
    const HANG = 15; // how far under the tip of a rod its float hangs while its line is in
    let st0 = 0, cast = null, msg = null, done = v.casts >= 3 || v.turtleCaught, last = null;
    const parts = [];
    const begin = () => { if (cast || done || G.overlay) return; const a = anglers[v.casts % anglers.length], res = rollCatch(RNr.rnd, st, !v.turtleCaught);
      const W = water(a, res.id === 'turtle' ? 30 : 0), good = W.filter((w) => w[2] > W[0][2] - 1.5), sp = good[Math.floor(R() * good.length)];
      cast = { a, res, t: 0, phase: 'cast', bx: sp[0], by: sp[1], wait: 1.2 + R() * 1.6 }; G.Sfx.play('swish'); };
    const land = () => { // the catch comes aboard: pay it out now (recorded on the voyage, so a reload can't pay twice)
      const r = cast.res; v.casts++;
      if (r.id === 'turtle') { v.turtleCaught = true; v.turtleX = Math.round(landX(cast)); v.step = 'turtle'; RNr.save(); return; }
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
    // the dragon turtle takes the bait: first a darkness that spreads under the float and a boil of water over it, then its shell and head break the surface beyond the rail,
    // it gets its claws over and heaves itself aboard, and the deck jumps as it comes down. -> { y: where it stands among the others, draw } and the shake of it all
    const FW3 = T.soul ? ['#e4fff2', '#8af0c4', '#3aa888'] : ['#ffffff', '#cfe8f2', '#86b8cc'], RISE = 0.5, landX = (C) => clamp(C.bx + 34, FW * 0.42, FW * 0.76), landY = L.MID + 30, POSE = [{ k: 4, s: 0.38 }, { k: 7, s: 0.5 }, { k: 9, s: 0.62 }, { k: 6, s: 0.46 }], idleAt = (i) => ({ idle: 1, in: 24, ii: i % 24 }); let lastF = null;
    const pic = (p, time) => { const f = G.Eight.frame(G.UNITS[SEA.turtleId()].sprite, worldOf(st), 'e', p, time || 1); if (f) lastF = f; return f || lastF; }; // (its pictures are painted one now and then while the float still bobs: update())
    function beast(C, time) { const w0 = 62, wl = L.RT - 1, lx = landX(C), E = ART.ease; if (C.phase === 'bite') { const k = clamp(C.t / 1.5, 0, 1); return { y: -5, draw: (c) => { c.save(); c.beginPath(); c.rect(0, 0, FW, wl); c.clip(); c.fillStyle = T.soul ? '#0a3028' : '#0e3c56'; for (const [q, a] of [[1, 0.35], [0.74, 0.4]]) { c.globalAlpha = a * k; c.beginPath(); c.ellipse(Math.round(C.bx + 6), C.by + 9, (10 + w0 * E(k)) * q, (4 + 15 * E(k)) * q, 0, 0, 7); c.fill(); } c.globalAlpha = 1; if (k > 0.35) ART.froth(c, C.bx + 6, C.by + 10, 8 + 44 * E((k - 0.35) / 0.65), time * 1.6, FW3, 1 + k); c.restore(); } }; }
      if (C.phase === 'reel') { const t = C.t, up = E(t / RISE), over = clamp((t - RISE * 0.8) / (1.3 - RISE * 0.8), 0, 1), e = over < 1 ? E(over) : 1; let x, y, h; if (over <= 0) { x = C.bx + 6; y = wl + 58 - 50 * up; h = 0; } else { x = mix(C.bx + 6, lx, e); y = mix(wl + 8, landY, Math.pow(e, 1.15)); h = Math.sin(over * PI) * 26; } const f = pic(POSE[over < 0.62 ? 0 : 1], time);
        return { y: over < 0.3 ? -4 : y, draw: (c) => { if (!f) return; c.save(); if (over < 0.3) { c.beginPath(); c.rect(0, -60, FW, wl + 60 + (over > 0.12 ? 16 : 0)); c.clip(); } else { c.fillStyle = 'rgba(10,6,2,0.3)'; c.beginPath(); c.ellipse(x, y, w0 * 0.62, 9, 0, 0, 7); c.fill(); } c.translate(Math.round(x), Math.round(y - h)); c.scale(-1, 1); c.drawImage(f.c, -Math.round(f.ax), -Math.round(f.ay)); c.restore();
          ART.drip(c, Array.from({ length: 14 }, (_, i) => [x - 50 + i * 7.6, y - h - 34 + Math.abs(i - 7) * 2, 6]), time * 1.5, 2.6, over < 0.3 ? wl : y + 4, FW3); if (over < 0.45) { c.save(); c.beginPath(); c.rect(0, -60, FW, wl + 60); c.clip(); for (const [dx, d, z] of [[-34, 0, 15], [40, 0.07, 17], [6, 0.16, 20], [-58, 0.24, 10], [66, 0.3, 11]]) ART.crown(c, C.bx + 6 + dx, wl, t - d, z, FW3); ART.froth(c, C.bx + 6, wl - 2, 56, time * 1.5, FW3, 1.8); c.restore(); } } }; }
      const t = C.t, f = pic(t < 0.16 ? POSE[2] : t < 1.1 ? POSE[3] : idleAt(Math.floor((t - 1.1) * 8)), time); // down on its belly, then it rears and roars
      return { y: landY, draw: (c) => { if (!f) return; c.fillStyle = 'rgba(20,14,8,0.26)'; c.beginPath(); c.ellipse(lx, landY + 1, 58 + 16 * Math.min(1, t * 2), 12 + 4 * Math.min(1, t * 2), 0, 0, 7); c.fill(); c.save(); c.translate(Math.round(lx), Math.round(landY + (t < 0.16 ? 2 : 0))); c.scale(-1, 1); c.drawImage(f.c, -Math.round(f.ax), -Math.round(f.ay)); c.restore(); for (const [dx, d, z] of [[-60, 0, 9], [-30, 0.02, 7], [34, 0.02, 7], [62, 0, 9]]) ART.crown(c, lx + dx, landY + 3, t - d, z, FW3); ART.drip(c, Array.from({ length: 14 }, (_, i) => [lx - 50 + i * 7.6, landY - 34 + Math.abs(i - 7) * 2, 6]), time, Math.max(0, 1.6 - t * 0.7), landY + 4, FW3); } }; }
    T.beside = (c, time) => { const b = cast && cast.res.id === 'turtle' && /^(bite|reel)$/.test(cast.phase) && beast(cast, time); if (b && b.y < 0) b.draw(c); }; // (while it is still in the water it is beyond her rail, her ropes and her masts)
    const quake = (C) => { const t = C && C.res.id === 'turtle' ? (C.phase === 'turtle' ? C.t : C.phase === 'bite' ? 9 : 9) : 9, a = t < 0.5 ? 5 * Math.pow(1 - t / 0.5, 2) : C && C.res.id === 'turtle' && C.phase === 'bite' ? 0.9 * clamp(C.t / 1.5, 0, 1) : 0; return a ? [Math.round(Math.sin(st0 * 61) * a * 0.6), Math.round(Math.cos(st0 * 47) * a)] : [0, 0]; };
    const bobOf = (a) => Math.round(Math.sin(st0 * 1.5 + a.x) * 0.5);
    const rockOf = (a) => Math.round(a.q.x * (a.g.rock || 0));
    function rodTip(a) { const [x, y] = rodEnd(a.g, a.q); return [a.x + rockOf(a) + x, a.y + bobOf(a) + y]; }
    return {
      phase: () => cast && cast.phase, floats: () => anglers.map((a) => home(a).map((q) => Math.round(q * 10) / 10)), // (test scripts)
      ready: () => T.ready(), // (her sails, stores and rigging painted while the screen is black: js/ui.js making())
      update(dt) { st0 += dt; T.update(dt); for (const a of anglers) a.q = blend(a.q, want(a), 1 - Math.exp(-dt * (cast && cast.a === a ? 34 : 7))); if (last) last.t += dt;
        for (const p of parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 200 * dt; } for (let i = parts.length - 1; i >= 0; i--) if (parts[i].t <= 0) parts.splice(i, 1);
        if (!cast) return; const C = cast; C.t += dt;
        if (C.res.id === 'turtle' && /cast|wait|bite/.test(C.phase)) { C.n = (C.n || 0) + 1; const i = C.n >> 2; if (C.n % 4 === 0 && i < 29) pic(i < 5 ? POSE[i - 1] : idleAt(i - 5), st0); }
        if (C.phase === 'cast' && C.t > 0.6) { C.phase = 'wait'; C.t = 0; for (let i = 0; i < 6; i++) parts.push({ x: C.bx, y: C.by, vx: (R() - 0.5) * 30, vy: -30 - R() * 30, t: 0.5, c: T.foam[i % 2] }); }
        else if (C.phase === 'wait' && C.t > C.wait) { C.phase = 'bite'; C.t = 0; G.Sfx.play('click'); if (C.res.id === 'turtle') G.setMusic(SEA.tune('awe')); }
        else if (C.phase === 'bite' && C.t > (C.res.id === 'turtle' ? 1.6 : 0.7)) { C.phase = 'reel'; C.t = 0; G.Sfx.play('whoosh'); if (C.res.id === 'turtle') G.Sfx.play('roar'); }
        else if (C.phase === 'reel' && C.t > (C.res.id === 'turtle' ? 1.3 : 0.9)) { const turtle = C.res.id === 'turtle'; land(); if (turtle) { C.phase = 'turtle'; C.t = 0; G.Sfx.play('boom'); G.setMusic(SEA.tune('turtle')); for (let i = 0; i < 7; i++) T.wet(landX(C) - 60 + i * 20, landY + (i % 3) * 5 - 4, 14); } else cast = null; }
      },
      draw(c, time) {
        const z = cam(), oy = 0; c.fillStyle = '#0a1a24'; c.fillRect(0, 0, G.W, G.H);
        c.save(); c.scale(z, z); { const q = quake(cast); c.translate(q[0], oy + q[1]); }
        open(); // (where a float can lie is worked out as the screen opens, not in the middle of a cast)
        T.drawGround(c, time);
        const list = T.drawables(time); const TB = cast && cast.res.id === 'turtle' && /^(bite|reel|turtle)$/.test(cast.phase) && beast(cast, time); if (TB && TB.y >= 0) list.push(TB);
        for (const a of anglers) list.push({ y: a.y, draw: (cc) => { // each angler leans on the rail, rod up; the one that casts has its line in the water
          const [tx, ty] = rodTip(a), C = cast && cast.a === a ? cast : null; cc.save(); cc.translate(a.x + rockOf(a), a.y + bobOf(a)); a.g.time = time || 0.001; drawAngler(cc, a.g, a.q); cc.restore();
          let bx = tx + Math.sin(time * 1.7 + a.x) * 0.8, by = ty + HANG, dip = 0, free = !C; /* (nobody fishes till a line is cast: the float hangs off the end of the rod. User, 26 Dec) */ if (C) { if (C.phase === 'cast') { const k = Math.min(1, C.t / 0.6), q = clamp((k - 0.5) * 2, 0, 1); bx = mix(tx, C.bx, q); by = mix(ty + HANG, C.by, q) - Math.sin(q * PI) * 16; free = q < 1; } else if (C.phase === 'reel' || C.phase === 'turtle') { bx = tx; by = ty; } else { bx = C.bx; by = C.by + (C.phase === 'bite' ? 0 : Math.sin(time * 3) * 0.7); dip = C.phase === 'bite' ? 3 + Math.sin(C.t * 26) * 3 : 0; } }
          const reel = C && C.phase === 'reel'; if (!C || C.phase !== 'turtle') { const end = reel ? [bx, by] : drawFloat(cc, bx, by, dip, free, time), pull = free || C.phase === 'bite'; cc.strokeStyle = 'rgba(244,246,250,0.85)'; cc.lineWidth = 0.7; cc.beginPath(); cc.moveTo(tx, ty); cc.quadraticCurveTo((tx + end[0]) / 2, pull ? (ty + end[1]) / 2 : Math.min(Math.max(ty, end[1]) + 5, L.RT - 1 > ty ? L.RT - 1 : ty + 3), end[0] + 0.5, end[1]); cc.stroke(); }
          if (C && C.phase === 'bite') { for (let k = 0; k < 2; k++) { const rr = ((C.t * 1.5 + k * 0.5) % 1) * 9; cc.strokeStyle = T.soul ? `rgba(170,255,215,${1 - rr / 9})` : `rgba(255,255,255,${1 - rr / 9})`; cc.lineWidth = 1; cc.beginPath(); cc.ellipse(C.bx, C.by + 1, rr + 3, (rr + 3) * 0.4, 0, 0, 7); cc.stroke(); } }
        } });
        list.sort((a, b) => a.y - b.y).forEach((o) => o.draw(c));
        if (cast && cast.phase === 'bite') G.txt(c, '!', cast.bx + 0.5, cast.by - 17 - Math.abs(Math.sin(cast.t * 10)) * 2.5, '#ffd23a', 13, 'center', true, true); // (over everything)
        // the catch flying aboard on the line
        if (cast && (cast.phase === 'reel' || cast.phase === 'turtle')) { const C = cast, turtle = C.res.id === 'turtle', [tx, ty] = rodTip(C.a);
          if (!turtle) { const k = clamp(C.t / 0.9, 0, 1), x = mix(C.bx, C.a.x + 18, k), y = mix(C.by, C.a.y + 8, k) - Math.sin(k * PI) * 40;
            c.strokeStyle = 'rgba(240,240,240,0.7)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(tx, ty); c.lineTo(x, y - 6); c.stroke();
            c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(Math.sin(st0 * 12) * 0.4); const ic = iconOf(C.res.id === 'card' && !T.soul ? { id: 'bottle' } : C.res); if (C.res.id === 'card' && !T.soul) { c.fillStyle = '#e8dcc0'; c.fillRect(-6, -8, 12, 16); c.fillStyle = '#8a5a30'; c.fillRect(-5, -7, 10, 14); c.fillStyle = '#ffd23a'; c.fillRect(-1, -2, 2, 2); } else c.drawImage(ic, -8, -8, 16, 16); c.restore(); }
        }
        for (const p of parts) { c.fillStyle = p.c; c.globalAlpha = Math.min(1, p.t * 2); c.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); } c.globalAlpha = 1;
        T.drawAmbient(c, time);
        c.restore();
        // the haul and the controls, below the deck
        const by = FH * z + 4, cx = G.W / 2;
        c.fillStyle = '#1a1220'; c.fillRect(0, by - 4, G.W, G.H - by + 4);
        G.txt(c, `Fishing · cast ${Math.min(3, v.casts + (cast ? 1 : 0))} of 3`, 12, by + 10, '#ffe08a', 12, 'left', true, true);
        v.haul.forEach((h, i) => catchBox(c, h, 10 + i * 154, by + 20, 148, 44, time));
        if (last && last.t < 2.2) { const a = Math.min(1, (2.2 - last.t) * 2), r = last.r; c.save(); c.globalAlpha = a; G.txt(c, r.name + '!', cx, FH * z * 0.42 - last.t * 10, r.id === 'boots' || r.id === 'kelp' ? '#c8c0b0' : '#ffe08a', 18, 'center', true, true); G.txt(c, r.desc || '', cx, FH * z * 0.42 + 19 - last.t * 10, '#e8e0f0', G.fitPx(c, r.desc || '', G.W - 24, G.bodyPx('body', 10)), 'center'); c.restore(); }
        if (cast && cast.phase === 'turtle') { const sc = 1 + Math.max(0, 0.3 - cast.t) * 2; c.save(); c.translate(cx, FH * z * 0.3); c.scale(sc, sc); G.txt(c, ofStyx('DRAGON TURTLE!', 'CARRION TURTLE!'), 0, 0, '#ff6a4a', 26, 'center', true, true); c.restore();
          G.txt(c, 'It hauls itself onto the deck. Fight it!', cx, FH * z * 0.3 + 24, '#ffd8a0', G.bodyPx('body', 12), 'center');
          if (cast.t > 0.8) G.button(c, 'Fight!', G.W - 150, by + 8, 130, 30, '#b0402a', () => { G.go(G.fight('turtle')); }, { size: 14 }); return; }
        if (done) G.button(c, 'Make landfall', G.W - 160, by + 8, 140, 30, '#3d8b4a', () => { v.step = 'loot'; v.fought = 'fishing'; v.won = true; RNr.save(); G.go(G.SeaLootScene()); }, { size: 13 });
        else if (!cast) G.button(c, v.casts ? 'Cast again' : 'Cast a line', G.W - 160, by + 8, 140, 30, '#3a7ab0', begin, { size: 13 });
      },
    };
  };

  // ---- the spoils (or the losses) of a voyage, then landfall at the new level's shop ----
  // the water behind the screens after a fight at sea
  const deep = (c, t, soul) => { const gr = c.createLinearGradient(0, 0, 0, G.H); gr.addColorStop(0, soul ? '#1c5a4a' : '#1e4a6a'); gr.addColorStop(1, soul ? '#0c1218' : '#0a1a28'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
    for (let i = 0; i < 30; i++) { const x = ((i * 53 - t * (8 + i % 5)) % (G.W + 20) + G.W + 20) % (G.W + 20) - 10, y = 40 + (i * 37) % (G.H - 60); c.fillStyle = soul ? 'rgba(154,255,216,0.18)' : 'rgba(160,220,255,0.18)'; c.fillRect(Math.round(x), y, 6 + i % 7, 1); } };
  // THE BEATEN DRAGON TURTLE (user, 29 Dec: "Make it so you can choose to tame the dragon turtle after the fight, or loot what it has consumed, which would give the current loot drop. Tame is always 100% chance with the turtle"): its card on the left, what
  // it has swallowed over the years on the right, as in a beast's den (js/scenes.js drawDen). v.kept: 'tame' | 'loot', saved, so a reload asks again only until you have chosen
  const TurtleScene = (v) => { const RNr = RN(), s = RNr.s, soul = soulCrossing(), card = SEA.turtleCard(), st = s.stage, gold = (x) => Math.round((24 + 5 * st + x + (RNr.has('treasuremap') ? 8 : 0)) * SEA.PAY); G.setMusic(SEA.tune(''));
    const choose = (k) => { if (v.kept) return; v.kept = k; G.Sfx.play(k === 'tame' ? 'tierup' : 'cashTotal'); const L = SEA.loot(); if (L.tamed) { const r = RNr.addCard(L.tamed); if (r.ok) { L.aboard = r.merged ? 'merged' : 'in'; L.now = (r.merged || r.card).tier || 1; } } RNr.save(); G.go(G.SeaLootScene()); };
    return { band: true, update() {}, draw(c, t) { deep(c, t, soul); G.midBlock(c, () => this.body(c, t)); },
      body(c, t) { const bz = G.bodyPx('body', 12), nz = G.bodyPx('note', 10), cx = G.W / 2, w = Math.min(G.W - 16, 440), gap = 12, pw = Math.floor((w - gap) / 2), x = Math.round(cx - w / 2), Y0 = 62, HH = 232, Rx = x + pw + gap;
        G.txt(c, ofStyx('The Dragon Turtle yields', 'The Carrion Turtle yields'), cx, 24, '#ffd23a', 20, 'center', true, true); { const s1 = ofStyx('Tame it, or cut out what it has swallowed over the years?', 'Tame it, or pick out what has caught between its ribs over the years?'); G.txt(c, s1, cx, 45, '#e8d8b8', G.fitPx(c, s1, G.W - 24, G.bodyPx()), 'center'); }
        const side = (px, col) => { c.fillStyle = '#120a14'; c.fillRect(px - 1, Y0 - 1, pw + 2, HH + 2); c.fillStyle = '#2c2032'; c.fillRect(px, Y0, pw, HH); c.strokeStyle = col; c.lineWidth = 1; c.strokeRect(px + 0.5, Y0 + 0.5, pw - 1, HH - 1); }, ln = (px, s1, col, yy, z = bz) => G.txt(c, s1, px + pw / 2, yy, col, G.fitPx(c, s1, pw - 12, z), 'center');
        { side(x, '#7dc88a'); const cw = 80, ch = 112, kx = Math.round(x + pw / 2 - cw / 2); G.drawCard(c, card, kx, Y0 + 10, cw, ch, { time: t }); G.hit(kx, Y0 + 10, cw, ch, { info: card });
          const add = RNr.canAdd(card), same = add === 'merge' && s.hand.find((q) => q.id === card.id && (q.tier || 1) < G.topTier()); ln(x, '100% chance', '#7dff8a', Y0 + 137); ln(x, same ? `Evolves yours to Tier ${RNr.mergedTier(same, card)}` : add === 'ok' ? 'It joins your army' : 'You will have to make room', '#d8d0e4', Y0 + 155); ln(x, 'and turns up in shops from now on', '#b8b0c8', Y0 + 172);
          G.button(c, 'Tame it', x + 14, Y0 + HH - 42, pw - 28, 30, '#3d8b4a', () => choose('tame'), { size: 14 }); }
        { side(Rx, '#e0b04a'); if (G.Treasure && G.Treasure.drawChest) G.Treasure.drawChest(c, 2, Math.round(Rx + pw / 2), Y0 + 80, 2.6, 1); const I = [[G.icons.coin, `$${gold(0)}-${gold(9)} of wreck-gold`], [null, 'A relic and a gem'], [null, 'One of three cards']];
          I.forEach(([, s1], i) => ln(Rx, s1, i ? '#d8d0e4' : '#ffd23a', Y0 + 110 + i * 19)); if ((v.haul || []).length) ln(Rx, 'The day\'s catch is yours either way', '#9ac4dc', Y0 + 171, nz);
          G.button(c, 'Loot its hoard', Rx + 14, Y0 + HH - 42, pw - 28, 30, '#a8761e', () => choose('loot'), { size: 14 }); } } }; };
  G.SeaLootScene = () => {
    const RNr = RN(), s = RNr.s, v = s.voyage || { kind: 'fishing', won: true, fought: 'fishing', step: 'loot' }; if (!s.voyage) s.voyage = v; if (v.fought === 'turtle' && v.won !== false && !v.loot && !v.kept) return TurtleScene(v);
    const L = SEA.loot(), kind = v.fought || v.kind, won = v.won !== false, soul = soulCrossing(); // (soul: off the shore of the Styx, its green water)
    let pick = null, took = !L.cards.length, t0 = 0;
    const fishCard = (v.haul || []).map((h) => h.card).find((cd) => cd) || null; let fishTook = !fishCard || v.fishCardTaken;
    const noRoom = (cd) => !['ok', 'merge'].includes(RNr.canAdd(cd)), full = () => (L.tamed && !L.aboard ? noRoom(L.tamed) : won && kind !== 'fishing' && !L.tamed ? !took && L.cards.length > 0 && L.cards.every(noRoom) : !fishTook && noRoom(fishCard)), MORE = ' — sell a card below to make room';
    G.setMusic(SEA.tune(kind === 'fishing' ? 'fishing' : won ? '' : 'mist')); // (sailing on; or, beaten, hardly a sound)
    const title = kind === 'fishing' ? 'The Day\'s Catch' : !won ? (kind === 'turtle' ? (L.drowned ? 'Dragged Under' : 'It Got Away') : 'Driven Off') : kind === 'pirates' ? 'Plunder from the Pirates' : kind === 'merfolk' ? 'The Merfolk\'s Tribute' : L.tamed ? ofStyx('The Dragon Turtle is Yours', 'The Carrion Turtle is Yours') : ofStyx('The Dragon Turtle\'s Hoard', 'The Carrion Turtle\'s Hoard');
    const sub = kind === 'fishing' ? ofStyx('Whatever the sea gave up', 'Whatever the Styx could spare') : !won ? (L.lines[0] ? L.lines[0][0] : '') : kind === 'merfolk' ? 'The kraken is gone; the merfolk hand over their treasure' : kind === 'pirates' ? 'Their captain\'s strongbox and a hold full of loot' : L.tamed ? ofStyx('It swims beside your ship, and climbs ashore with you', 'It walks along the bottom under your ship, and climbs ashore with you') : ofStyx('Pearls, wreck-gold and a gem from its gullet', 'Pearls, wreck-gold and a gem from between its ribs');
    const SW = (soul && SEA.soulLoot && SEA.soulLoot(kind, won, L)) || null; // (on the Styx its own words: [title, line under it]: js/sea_styxship.js)
    return {
      band: true, update(dt) { t0 += dt; },
      draw(c, t) {
        deep(c, t, soul); G.midBlock(c, () => this.body(c, t));
        if (full()) G.drawHandStrip(c, t, G.H - 78, { noGems: true }); // (no room for whoever wants to come along: your hand is up at the foot of the screen, to sell from. User, 27 Dec: "ensure the ability to sell units when selecting a unit from post ship event loot such as dragon turtle")
      },
      body(c, t) {
        const cx = G.W / 2, strip = full();
        G.txt(c, SW ? SW[0] : title, cx, 24, won ? '#ffd23a' : '#ff9a7a', 20, 'center', true, true); G.txt(c, SW ? SW[1] : sub, cx, 44, '#e8d8b8', G.fitPx(c, SW ? SW[1] : sub, G.W - 24, G.bodyPx()), 'center');
        let y = strip && won && kind !== 'fishing' ? 53 : 58;
        if (kind === 'fishing') { // the haul, item by item
          const hl = v.haul || [], tot = hl.reduce((a, h) => a + (h.gold || 0), 0);
          hl.forEach((h, i) => catchBox(c, h, cx - (hl.length * 156 - 6) / 2 + i * 156, y, 150, 46, t));
          if (!hl.length) G.txt(c, 'Not a nibble.', cx, y + 22, '#c8c0d0', 12, 'center');
          y += strip ? 48 : 56; if (tot) { const s1 = `+$${tot} in all`; c.font = `700 13px ${G.FONT_H}`; const tw = c.measureText(s1).width, x0 = Math.round(cx - (tw + 26) / 2); c.drawImage(G.icons.coin, x0, y, 20, 20); G.txt(c, s1, x0 + 26, y + 11, '#ffd23a', 13, 'left', true, true); y += strip ? 24 : 30; } // (coin and sum centred together)
          if (fishCard && !fishTook) { G.txt(c, strip ? 'Sell a card below, then take the drowned recruit along:' : 'The drowned recruit wants to join you:', cx, y, '#e0d8ea', G.bodyPx(), 'center'); const x = cx - 36; G.drawOffer(c, fishCard, x, y + 12, 72, 100, { time: t });
            G.hit(x, y + 12, 72, 100, { info: fishCard }); G.button(c, 'Take', strip ? x + 84 : x - 4, strip ? y + 48 : y + 120, 80, 27, '#3d8b4a', () => { const r = G.Run.addCard(fishCard); if (!r.ok) { G.toast(r.msg + MORE, '#ff7a7a'); G.Sfx.play('deny'); return; } G.Sfx.play(r.merged ? 'tierup' : 'buy'); v.fishCardTaken = true; fishTook = true; RNr.save(); }, { size: 16 }); }
        } else if (L.tamed) { // the turtle, tamed: its card, and what comes of it (or room to be made for it first)
          const u = L.aboard === 'merged' ? Object.assign({}, L.tamed, { tier: L.now }) : L.tamed, fx = fishCard && !fishTook && L.aboard ? 70 : 0, ch = strip ? 116 : 136, cw = Math.round(ch * 0.72), x = Math.round(cx - fx - cw / 2);
          G.drawCard(c, u, x, y + 4, cw, ch, { time: t }); G.hit(x, y + 4, cw, ch, { info: u }); const say = (s1, yy, col) => G.txt(c, s1, cx, yy, col, G.fitPx(c, s1, G.W - 24, G.bodyPx('body', 12)), 'center');
          if (!L.aboard) { G.button(c, 'Take it along', x + cw + 14, y + 44, 112, 28, '#3d8b4a', () => { const r = RNr.addCard(L.tamed); if (!r.ok) { G.toast(r.msg + MORE, '#ff7a7a'); G.Sfx.play('deny'); return; } G.Sfx.play(r.merged ? 'tierup' : 'buy'); L.aboard = r.merged ? 'merged' : 'in'; L.now = (r.merged || r.card).tier || 1; RNr.save(); }, { size: 13 }); say(strip ? 'Your army is full: sell a card below to make room for it' : 'There is room for it now', y + ch + 16, '#ffcf8a'); }
          else { say(L.aboard === 'merged' ? `Yours is Tier ${L.now} now` : 'It joins your army', y + ch + 20, '#7dff8a'); if (!strip) { say(ofStyx('From now on dragon turtles turn up in shops and boosters, for the rest of this run', 'From now on carrion turtles turn up in shops and boosters, for the rest of this run'), y + ch + 38, '#e0d8ea'); if ((v.haul || []).length) say(`You keep the day's catch (${v.haul.length} item${v.haul.length > 1 ? 's' : ''})`, y + ch + 54, '#cfe4ff'); } }
          if (fx) { const x2 = cx + 34, yy = y + 6; G.drawOffer(c, fishCard, x2, yy, 72, 100, { time: t }); G.hit(x2, yy, 72, 100, { info: fishCard });
            G.button(c, 'Take', x2 - 4, yy + 104, 80, 25, '#3d8b4a', () => { const r = G.Run.addCard(fishCard); if (!r.ok) { G.toast(r.msg + MORE, '#ff7a7a'); G.Sfx.play('deny'); return; } G.Sfx.play(r.merged ? 'tierup' : 'buy'); v.fishCardTaken = true; fishTook = true; RNr.save(); }, { size: 15 }); }
        } else if (!won && L.drowned) { // whom the turtle took: the card, sinking a little and going dark under the water line, with bubbles
          const u = L.drowned, keep = (v.haul || []).length, k = clamp(t0 / 1.6, 0, 1), ez = k * k * (3 - 2 * k), ch = Math.min(132, G.H - y - (keep ? 26 : 8) - 50), cw = Math.round(ch * 0.72), fx = fishCard && !fishTook ? 64 : 0, x = Math.round(cx - fx - cw / 2), dy = Math.round(ez * ch * 0.1), wl = Math.round(y + 6 + ch * (1 - 0.72 * ez));
          G.drawCard(c, u, x, y + 6 + dy, cw, ch, { time: t }); G.hit(x, y + 6, cw, ch, { info: u });
          c.save(); // (the sea across the whole screen, risen over the card)
          const wg = c.createLinearGradient(0, wl, 0, y + 30 + ch); wg.addColorStop(0, soul ? 'rgba(60,170,120,0.40)' : 'rgba(44,128,180,0.40)'); wg.addColorStop(1, soul ? 'rgba(6,30,24,0.86)' : 'rgba(6,24,44,0.86)');
          for (let i = -80; i < G.W + 80; i += 4) { const wy = wl + Math.round(Math.sin(t * 1.7 + i * 0.045) * 2 + Math.sin(t * 2.6 - i * 0.11)); c.fillStyle = wg; c.fillRect(i, wy, 4, G.H * 2); c.fillStyle = soul ? '#9affd8' : '#a8e0ff'; c.fillRect(i, wy, 4, 1); }
          for (let i = 0; i < 7; i++) { const f = (t * (0.32 + (i % 3) * 0.09) + i * 0.37) % 1, bx = x + ((i * 29) % cw), by = y + 8 + ch + dy - f * (y + 8 + ch + dy - wl); c.strokeStyle = `rgba(220,245,255,${(0.75 * (1 - f * 0.6)).toFixed(2)})`; c.lineWidth = 1; const r = 1.5 + (i % 3); c.strokeRect(Math.round(bx + Math.sin(t * 3 + i) * 2) + 0.5, Math.round(by) + 0.5, r, r); }
          c.restore();
          if (keep) G.txt(c, `You keep the day's catch (${v.haul.length} item${v.haul.length > 1 ? 's' : ''}).`, cx, y + ch + 24, '#e0d8ea', G.bodyPx(), 'center');
          if (fx) { const x2 = cx + 30, yy = y + 6; G.drawOffer(c, fishCard, x2, yy, 72, 100, { time: t }); G.hit(x2, yy, 72, 100, { info: fishCard });
            G.button(c, 'Take', x2 - 4, yy + 106, 80, 27, '#3d8b4a', () => { const r = G.Run.addCard(fishCard); if (!r.ok) { G.toast(r.msg + MORE, '#ff7a7a'); G.Sfx.play('deny'); return; } G.Sfx.play(r.merged ? 'tierup' : 'buy'); v.fishCardTaken = true; fishTook = true; RNr.save(); }, { size: 16 }); }
        } else if (!won) {
          G.panel(c, cx - 160, y, 320, 50, '#1a1220'); c.drawImage(G.icons.skull || G.icons.coin, cx - 150, y + 9, 32, 32);
          G.txt(c, L.lost ? `-$${L.lost}` : 'Nothing lost', cx - 108, y + 19, L.lost ? '#ff7a6a' : '#c8c0d0', 18, 'left', true, true); G.txt(c, L.lines[0] ? L.lines[0][0] : '', cx - 108, y + 37, '#cfc6d8', 9, 'left');
          if ((v.haul || []).length) G.txt(c, strip ? 'You keep the day\'s catch. Sell a card below to take the recruit along:' : `You keep the day's catch (${v.haul.length} item${v.haul.length > 1 ? 's' : ''}).`, cx, strip ? y + 61 : y + 69, '#e0d8ea', G.bodyPx(), 'center');
          if (fishCard && !fishTook) { const x = cx - 36, yy = y + (strip ? 78 : 84); G.drawOffer(c, fishCard, x, yy, 72, 100, { time: t }); G.hit(x, yy, 72, 100, { info: fishCard });
            G.button(c, 'Take', strip ? x + 84 : x - 4, strip ? yy + 36 : yy + 108, 80, 27, '#3d8b4a', () => { const r = G.Run.addCard(fishCard); if (!r.ok) { G.toast(r.msg + MORE, '#ff7a7a'); G.Sfx.play('deny'); return; } G.Sfx.play(r.merged ? 'tierup' : 'buy'); v.fishCardTaken = true; fishTook = true; RNr.save(); }, { size: 16 }); }
        } else {
          const bw = 150, items = []; if (L.relic) items.push({ relic: L.relic }); if (L.gem) items.push({ gem: L.gem });
          const n = items.length + 1, wd = items.map((it) => { c.font = `700 12px ${G.FONT}`; return Math.max(bw, Math.ceil(c.measureText(it.relic ? G.RELICS[it.relic].name : `${G.gemInfo(it.gem).name} Gem`).width) + 48 + 12); }); // (a box as wide as the name in it asks for)
          const x0 = Math.round(cx - (bw + wd.reduce((a, q) => a + q + 8, 0)) / 2); // the gold and every item side by side, centred as one row
          G.panel(c, x0, y, bw, 50, '#1a1220'); c.drawImage(G.icons.coin, x0 + 8, y + 9, 32, 32); G.txt(c, `+$${L.gold}`, x0 + 50, y + 19, '#ffd23a', 18, 'left', true, true); G.txt(c, kind === 'turtle' ? 'wreck-gold' : 'plundered gold', x0 + 50, y + 37, '#cfc6d8', 9, 'left');
          items.forEach((it, i) => { const x = x0 + bw + 8 + wd.slice(0, i).reduce((a, q) => a + q + 8, 0), w = wd[i]; G.panel(c, x, y, w, 50, '#1a1220');
            if (it.relic) { const R = G.RELICS[it.relic]; c.drawImage(G.icons[R.icon], x + 8, y + 9, 32, 32); G.txt(c, R.name, x + 48, y + 19, '#ffc531', 12, 'left', true); G.txt(c, 'Relic', x + 48, y + 36, '#cfc6d8', 9, 'left'); G.hit(x, y, w, 50, { info: { relic: it.relic } }); }
            else { G.drawGem(c, it.gem, x + 8, y + 9, 32); G.txt(c, `${G.gemInfo(it.gem).name} Gem`, x + 48, y + 19, G.gemInfo(it.gem).color, 12, 'left', true); G.txt(c, 'Evolves a card', x + 48, y + 36, '#cfc6d8', 9, 'left'); G.hit(x, y, w, 50, { info: { item: { type: 'gem', rarity: it.gem } } }); } });
          if ((v.haul || []).length && kind === 'turtle' && !strip) G.txt(c, `...on top of the day's catch (${v.haul.length} item${v.haul.length > 1 ? 's' : ''})`, cx, y + 60, '#cfe4ff', G.bodyPx('note', 10), 'center');
          if (!took) { G.txt(c, strip ? 'Your army is full: sell a card below, then take one of these' : kind === 'turtle' ? 'Something else washed up in its wake: take one' : 'And a recruit from among the prisoners: take one', cx, strip ? 109.5 : 132, '#e0d8ea', G.bodyPx('body', 12), 'center');
            L.cards.forEach((cd, i) => { const x = cx - (L.cards.length * 84) / 2 + i * 84 + 6, yy = strip ? 130 : 150; G.drawOffer(c, cd, x, yy, 72, 100, { time: t, sel: pick === cd, halo: G.RAR[G.cardDef(cd).rarity].idx >= 3 ? G.RAR[G.cardDef(cd).rarity].color : null });
              G.hit(x, yy, 72, 100, { info: cd, click: () => { pick = pick === cd ? null : cd; G.Sfx.play('cardSelect'); } });
              if (pick === cd) G.button(c, 'Take', x - 4, yy + (strip ? 100 : 109), 80, strip ? 24 : 27, '#3d8b4a', () => { const r = G.Run.addCard(cd); if (!r.ok) { G.toast(r.msg + MORE, '#ff7a7a'); G.Sfx.play('deny'); return; } G.Sfx.play(r.merged ? 'tierup' : 'buy'); took = true; L.cards = []; RNr.save(); }, { size: 16 }); }); }
        }
        if (strip) G.button(c, L.tamed && !L.aboard ? 'Leave it behind' : 'Make landfall', G.W - 132, 8, 120, 26, '#7a4a3a', () => SEA.arrive(), { size: 12 }); /* (out of the way of your hand) */ else G.button(c, 'Make landfall', cx - 64, 300, 128, 26, '#3d8b4a', () => SEA.arrive(), { size: 12 });
      },
    };
  };
})();
