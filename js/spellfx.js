// ===== WARCAMP — what the spells look like =====
// js/spells.js decides what a spell does; this file draws it. G.SpellFx[id](api, x, y, T, more) starts the effect: each has a
// wind-up, a body and an aftermath, and none of it touches the battle (no damage, no battle dice). Everything is a function
// of its own age, so there is nothing to update or clean up: a layer ends when its time is over.
//   ground: under everyone (B.groundFx) · stand: y-sorted with the units (B.sortFx) · air: over everyone (B.airFx)
// Pictures are small pixel canvases made once per colour and size and kept (tex); per frame there are only drawImage and
// fillRect calls, no gradients and no shadows, so a phone keeps its frame rate.
(() => {
  const V = (G.SpellFx = {}), PI = Math.PI, TAU = PI * 2, SL = 0.5; // SL: the ground is seen at a slant
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, R0 = Math.round;
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, outQ = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3, inQ = (t) => clamp(t, 0, 1) ** 2;
  const span = (a, t0, t1) => clamp((a - t0) / (t1 - t0), 0, 1); // how far a is from t0 to t1
  const env = (a, i, s, o) => clamp(a / i, 0, 1) * clamp((s - a) / o, 0, 1); // fades in over i, out over the last o of s
  const hash = (n) => { let h = Math.imul((n | 0) ^ 0x5bd1e995, 0x27d4eb2d); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
  const seedOf = () => (Math.random() * 1e6) | 0; // (looks only: the battle's own dice are never used here)
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

  // ---------- pictures, made once ----------
  const TEX = new Map();
  const tex = (key, w, h, fn) => { let c = TEX.get(key); if (c) return c; c = document.createElement('canvas'); c.width = w = Math.max(1, Math.round(w)); c.height = h = Math.max(1, Math.round(h)); fn(c.getContext('2d'), w, h); TEX.set(key, c); return c; };
  // per-pixel picture: f(x, y) returns null or [r, g, b, a 0..1]
  const pix = (key, w, h, f) => tex(key, w, h, (g, W, H) => { const im = g.createImageData(W, H), d = im.data; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = f(x, y, W, H); if (!c) continue; const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3] == null ? 255 : c[3] * 255; } g.putImageData(im, 0, 0); });
  // a soft disc in a few dithered steps (rx × ry), brightest in the middle
  const glowTex = (col, rx, ry, pow = 1.4) => { rx = Math.max(2, R0(rx)); ry = Math.max(2, R0(ry)); const [r, g, b] = rgb(col); return pix(`gl|${col}|${rx}|${ry}|${pow}`, rx * 2, ry * 2, (x, y) => { const q = Math.hypot((x + 0.5 - rx) / rx, (y + 0.5 - ry) / ry); if (q >= 1) return null; const v = (1 - q) ** pow * 6, a = (Math.floor(v) + (v % 1 > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0)) / 6; return a > 0 ? [r, g, b, a] : null; }); };
  const glow = (c, x, y, col, rx, ry, a, pow) => { if (a <= 0.01) return; const t = glowTex(col, rx, ry, pow); c.globalAlpha = Math.min(1, a); c.drawImage(t, R0(x - t.width / 2), R0(y - t.height / 2)); c.globalAlpha = 1; };
  // a round puff with a lit top and a dark belly
  const sh = (col, f) => { const [r, g, b] = rgb(col), k = f < 0 ? 0 : 255, q = Math.abs(f); return [r, g, b].map((v) => R0(v + (k - v) * q)); };
  const puffTex = (col, r) => { const [hi, mid, lo] = [sh(col, 0.28), sh(col, 0), sh(col, -0.28)]; return pix(`pf|${col}|${r}`, r * 2 + 1, r * 2 + 1, (x, y) => { const dx = x - r, dy = y - r, q = Math.hypot(dx, dy); if (q > r + 0.3) return null; const l = (dx * 0.5 + dy) / Math.max(1, r); return l < -0.45 ? hi : l > 0.5 ? lo : mid; }); };
  const puff = (c, x, y, r, col, a = 1) => { r = R0(r); if (r < 1) { if (r === 0 && a > 0.2) { c.globalAlpha = a; c.fillStyle = col; c.fillRect(R0(x), R0(y), 1, 1); c.globalAlpha = 1; } return; } const t = puffTex(col, Math.min(16, r)); c.globalAlpha = a; c.drawImage(t, R0(x) - r, R0(y) - r); c.globalAlpha = 1; };
  const dot = (c, x, y, s, col, a = 1) => { c.globalAlpha = a; c.fillStyle = col; c.fillRect(R0(x - s / 2), R0(y - s / 2), s, s); };
  // a crisp 1-px (or thicker) line for pictures, and polygons / discs without soft edges
  const line = (g, x0, y0, x1, y1, col, w = 1) => { g.fillStyle = col; const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) g.fillRect(R0(lerp(x0, x1, i / n) - (w - 1) / 2), R0(lerp(y0, y1, i / n) - (w - 1) / 2), w, w); };
  const poly = (g, pts, col) => { g.fillStyle = col; let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) { const xs = [], Y = y + 0.5; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= Y) !== (b[1] <= Y)) xs.push(a[0] + (Y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((p, q) => p - q); for (let i = 0; i + 1 < xs.length; i += 2) { const L = R0(xs[i]), W = R0(xs[i + 1]) - L; if (W > 0) g.fillRect(L, y, W, 1); } } };
  const disc = (g, cx, cy, rx, ry, col) => { g.fillStyle = col; for (let y = -Math.ceil(ry); y <= ry; y++) { const q = 1 - (y / ry) ** 2; if (q <= 0) continue; const w = rx * Math.sqrt(q); g.fillRect(R0(cx - w), R0(cy + y), Math.max(1, R0(w * 2)), 1); } };
  const hoop = (g, cx, cy, r, col, w = 1, dash) => { g.fillStyle = col; const n = Math.ceil(r * 7); for (let i = 0; i < n; i++) { if (dash && Math.floor(i / n * dash) % 2) continue; const a = i / n * TAU; g.fillRect(R0(cx + Math.cos(a) * r - w / 2), R0(cy + Math.sin(a) * r - w / 2), w, w); } };

  // ---------- layers ----------
  const warned = {};
  const safe = (id, c, fn) => { c.save(); c.imageSmoothingEnabled = false; try { fn(); return true; } catch (e) { if (!warned[id]) { warned[id] = 1; try { console.warn('[warcamp] spell look:', id, (e && e.message) || e); } catch (_) {} } return false; } finally { c.restore(); } };
  const list = (B, k) => B[k] || (B[k] = []);
  const ground = (api, id, dur, fn) => { const B = api.B, t0 = B.time; list(B, 'groundFx').push({ draw(c, now) { const a = now - t0; return a <= dur && safe(id, c, () => fn(c, a)); } }); };
  const air = (api, id, dur, fn) => { const B = api.B, t0 = B.time; list(B, 'airFx').push({ draw(c, now) { const a = now - t0; return a <= dur && safe(id, c, () => fn(c, a)); } }); };
  const stand = (api, id, y, dur, fn) => { const B = api.B, t0 = B.time; let bad = false; list(B, 'sortFx').push({ y, done: (now) => bad || now - t0 > dur, draw(c, now) { if (!safe(id, c, () => fn(c, now - t0))) bad = true; } }); };
  const flat = (c, x, y, fn) => { c.save(); c.translate(R0(x), R0(y)); c.scale(1, SL); fn(); c.restore(); }; // draws a top view lying on the ground
  const lay = (c, t, x, y, rot, k = 1, a = 1) => { if (a <= 0.01) return; c.save(); c.globalAlpha = Math.min(1, a); c.translate(R0(x), R0(y)); c.scale(k, SL * k); if (rot) c.rotate(rot); c.drawImage(t, -t.width / 2, -t.height / 2); c.restore(); };
  const ring = (c, x, y, r, col, w, a) => { if (a <= 0.01 || r < 1) return; c.globalAlpha = Math.min(1, a); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(R0(x), R0(y), r, r * SL, 0, 0, 7); c.stroke(); c.globalAlpha = 1; };
  const headOf = (u) => u.y - (u.alt || 0) - (u.z || 0) - (u.spr ? u.spr.h : 20), midOf = (u) => u.y - (u.alt || 0) - (u.z || 0) - (u.spr ? u.spr.h : 20) * 0.5;
  const seen = (u) => u.alive && !u.gone;
  // sparks thrown out from a point, by age alone: n of them, o: { v speed, up, g gravity, life, cols, s size, flat }
  const sparks = (c, x, y, a, n, sd, o) => { for (let i = 0; i < n; i++) { const L = o.life * (0.55 + hash(sd + i * 7) * 0.45); if (a < 0 || a > L) continue; const an = hash(sd + i * 7 + 1) * TAU, v = o.v * (0.35 + hash(sd + i * 7 + 2) * 0.65), up = o.up * (0.4 + hash(sd + i * 7 + 3) * 0.6), z = Math.max(0, up * a - (o.g || 0) * a * a / 2);
      dot(c, x + Math.cos(an) * v * a, y + Math.sin(an) * v * a * SL - z, (o.s || 1) + (hash(sd + i * 7 + 4) < 0.25 ? 1 : 0), o.cols[(hash(sd + i * 7 + 5) * o.cols.length) | 0], clamp((L - a) / (L * 0.4), 0, 1)); } c.globalAlpha = 1; };
  // motes drifting up out of a circle
  const motes = (c, x, y, r, a, dur, n, sd, cols, rise = 26) => { for (let i = 0; i < n; i++) { const t0 = hash(sd + i * 5) * dur * 0.65, L = dur * 0.35 + hash(sd + i * 5 + 1) * dur * 0.25, q = (a - t0) / L; if (q <= 0 || q >= 1) continue; const an = hash(sd + i * 5 + 2) * TAU, d = Math.sqrt(hash(sd + i * 5 + 3)) * r;
      dot(c, x + Math.cos(an) * d + Math.sin(a * 4 + i) * 1.5, y + Math.sin(an) * d * SL - q * rise * (0.7 + hash(sd + i) * 0.6), i % 4 ? 1 : 2, cols[i % cols.length], Math.min(1, q * 5) * (1 - q)); } c.globalAlpha = 1; };
  // a burst of fire (or anything with a colour ramp from hot to smoke): n puffs that swell, cool, rise and thin out
  const FIRE = ['#fff8d8', '#ffe070', '#ffa030', '#e8521a', '#8a2a14', '#3c3232'];
  const burst = (c, x, y, R, a, sd, o = {}) => { const n = o.n || 14, dur = o.dur || 0.7, ramp = o.ramp || FIRE;
    for (let i = 0; i < n; i++) { const an = hash(sd + i * 9) * TAU, d = Math.sqrt(hash(sd + i * 9 + 1)) * R * 0.8, t0 = d / R * 0.1 + hash(sd + i * 9 + 2) * 0.08, L = dur * (0.55 + hash(sd + i * 9 + 3) * 0.45), q = (a - t0) / L; if (q <= 0 || q >= 1) continue;
      const g = Math.min(1, q * 5), r = (o.size || R * 0.34) * (0.6 + hash(sd + i * 9 + 4) * 0.5) * g * (1 - Math.max(0, q - 0.45) * 1.3), k = Math.min(ramp.length - 1, (q * 1.05 * ramp.length) | 0);
      puff(c, x + Math.cos(an) * d * (0.5 + 0.5 * g), y + Math.sin(an) * d * SL * (0.5 + 0.5 * g) - q * (o.rise == null ? 16 : o.rise) - r * 0.4, r, ramp[k], k === ramp.length - 1 ? 0.45 * (1 - q) / 0.2 : 1); } };
  // js/battle.js explode() makes its own fire: for a blast that isn't fire, give those sparks the spell's colours (their
  // motion stays), and drop its pale disc, which our own burst replaces
  V.recolor = (B, n0, cols, x, y) => { for (let i = n0; i < B.parts.length; i++) { const p = B.parts[i], col = cols[i % cols.length]; if (p.flame) Object.defineProperty(p, 'c', { get: () => col, set() {}, configurable: true, enumerable: true }); else if (p.grow) p.c = cols[cols.length - 1]; } V.noDisc(B, x, y); };
  V.noDisc = (B, x, y) => { for (let i = B.rings.length - 1; i >= 0; i--) { const r = B.rings[i]; if (r.fill && r.x === x && r.y === y) { B.rings.splice(i, 1); return; } } };

  // ==================================================================== DIVINE JUDGMENT
  // a seal of light opens on the ground and a halo in the sky; guide rays close in on the spot; then the beam slams down
  // (at 0.6 s, with the damage), burns for a second, thins to a thread and is gone, leaving glowing ground and rising motes
  const HOLY = ['#ffffff', '#fff6c0', '#ffe680', '#ffc440'];
  const sealTex = (r) => tex(`jseal|${r}`, r * 2 + 4, r * 2 + 4, (g, w) => { const m = w / 2 - 0.5; hoop(g, m, m, r, '#ffc440', 2); hoop(g, m, m, r - 1, '#fff6c0'); hoop(g, m, m, r * 0.8, '#ffe680'); hoop(g, m, m, r * 0.42, '#fff6c0');
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, L = i % 4 === 0 ? 0.1 : i % 2 ? 0.7 : 0.5, C = Math.cos(a), S = Math.sin(a); line(g, m + C * r * 0.78, m + S * r * 0.78, m + C * r * (i % 4 === 0 ? 0.42 : L), m + S * r * (i % 4 === 0 ? 0.42 : L), i % 4 === 0 ? '#fff6c0' : '#ffc440'); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU, C = Math.cos(a), S = Math.sin(a); poly(g, [[m + C * r * 0.98, m + S * r * 0.98], [m - S * r * 0.1, m + C * r * 0.1], [m + S * r * 0.1, m - C * r * 0.1]], '#fff6c0'); } // a four-pointed star
    for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * TAU, C = Math.cos(a), S = Math.sin(a), q = r * 0.9; if (i % 3) line(g, m + C * (q - 2), m + S * (q - 2), m + C * (q + 1), m + S * (q + 1), '#ffe680'); else hoop(g, m + C * q, m + S * q, 1.6, '#ffffff'); } });
  const beamTex = (hw, H) => { const W = hw * 2 + 1, white = rgb('#ffffff'), pale = rgb('#fff8d0'), yel = rgb('#ffe680'), gold = rgb('#ffc440'), amb = rgb('#e89a20'); // one tile of the beam, seamless from top to bottom
    return pix(`jbeam|${hw}`, W, H, (x, y) => { const n = Math.sin(y / H * TAU * 3) * 0.035 + Math.sin(y / H * TAU * 7 + 1) * 0.03 + (hash(y * 31 + (x > hw ? 7 : 0)) - 0.5) * 0.08, d = Math.abs(x - hw) / hw + n, b = BAYER[(y & 3) * 4 + (x & 3)];
      if (d < 0.3) return white; if (d < 0.42) return pale; if (d < 0.54) return d < 0.48 || b < 0.5 ? yel : pale; if (d < 0.66) return gold; if (d < 0.76) return b < 0.62 ? gold : amb; if (d < 0.86) return b < 0.5 ? [...amb, 0.75] : null; return d < 1 && b < 0.28 ? [...gold, 0.5] : null; }); };
  const bandTex = (hw, H) => pix(`jband|${hw}`, hw * 2 + 1, H, (x, y) => { const d = (x - hw) / hw, q = Math.abs(d); if (q > 0.62) return null; const s = (y + q * q * 16) % (H / 2); return s < 2 ? [255, 255, 255, 1] : s < 4 ? [255, 214, 90, 0.85] : s < 5 && q > 0.3 ? [255, 180, 50, 0.6] : null; }); // bright chevrons, run down the beam
  const raysTex = (r) => tex(`jrays|${r}`, r * 2 + 2, r * 2 + 2, (g, w) => { const m = w / 2; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + (i % 2 ? 0.1 : 0), L = r * (i % 2 ? 0.72 : 1), C = Math.cos(a), S = Math.sin(a), b = r * 0.055; poly(g, [[m + C * L, m + S * L], [m - S * b, m + C * b], [m + S * b, m - C * b]], i % 2 ? '#ffd860' : '#fff2b0'); } });
  const burnTex = (r, hot, cold) => { const H = rgb(hot), C = rgb(cold), m = r + 0.5; return pix(`burn|${hot}|${r}`, r * 2 + 2, r * 2 + 2, (x, y) => { const q = Math.hypot(x - m, y - m) / r + (hash(x * 71 + y * 13) - 0.5) * 0.22; return q >= 1 ? null : q < 0.8 ? [...C, 0.72] : (x + y) % 2 ? [...C, 0.45] : [...H, 0.45]; }); };
  // glowing cracks running out from the middle
  const crackTex = (r, hot, mid, n, sd) => tex(`crack|${hot}|${r}|${n}`, r * 2 + 2, r * 2 + 2, (g, w) => { const m = w / 2; for (let i = 0; i < n; i++) { let a = i / n * TAU + hash(sd + i) * 0.5, x = m, y = m; const S = Math.ceil(r / 5); for (let k = 0; k < S; k++) { a += (hash(sd + i * 31 + k) - 0.5) * 1.1; const nx = x + Math.cos(a) * 5, ny = y + Math.sin(a) * 5; if (Math.hypot(nx - m, ny - m) > r) break; line(g, x, y, nx, ny, mid, k < S * 0.5 ? 3 : 2); line(g, x, y, nx, ny, hot); if (hash(sd + i * 17 + k * 3) < 0.4) { const b = a + (hash(sd + k) < 0.5 ? 0.9 : -0.9); line(g, nx, ny, nx + Math.cos(b) * 5, ny + Math.sin(b) * 5, mid); } x = nx; y = ny; } } });
  V.judgment = (api, x, y, T, units) => {
    const r = R0(T.r), HIT = 0.6, OFF = HIT + 1.05, END = 3.4, sd = seedOf(), hw = R0(r * 0.62), H = 48, hx = R0(r * 0.62), top = -40, sky = Math.max(16, y - 128), us = units || [];
    const beam = (a) => { if (a < HIT - 0.05) return 0; if (a < HIT) return 0.5; if (a < OFF) return (1 + 0.45 * Math.exp(-(a - HIT) * 14)) * (0.94 + 0.06 * Math.sin(a * 46)); return Math.max(0, 1 - (a - OFF) / 0.2) ** 1.6; };
    ground(api, 'judgment', END, (c, a) => {
      const on = span(a, 0, 0.35), w = beam(a), k = clamp((END - a) / 0.9, 0, 1), lit = a < HIT ? 0 : clamp(1 - (a - OFF - 0.4) / 1.2, 0, 1);
      if (a > HIT) { lay(c, burnTex(r, '#c88a30', '#3a2410'), x, y, 0, 1, 0.9 * k); lay(c, crackTex(R0(r * 0.95), '#fff2b0', '#ffb030', 9, 5), x, y, 0, 1, lit); }
      glow(c, x, y, '#ffd860', r * 1.5, r * 0.75, a < HIT ? 0.35 * on + 0.3 * span(a, 0.4, HIT) : 0.75 * lit);
      const sa = a < OFF ? on : 1 - span(a, OFF, OFF + 0.5); lay(c, sealTex(r), x, y, a * 0.5, a < 0.35 ? 0.5 + 0.5 * outQ(a / 0.35) : 1, sa);
      if (a > HIT) { const q = a - HIT; ring(c, x, y, r * (0.3 + 1.25 * outQ(q / 0.45)), '#ffffff', 3, 1 - q / 0.45); ring(c, x, y, r * (0.2 + 1.0 * outQ((q - 0.1) / 0.55)), '#ffd860', 2, q > 0.1 ? 1 - (q - 0.1) / 0.55 : 0); }
      if (w > 0 && a < OFF + 0.1) lay(c, raysTex(R0(r * 1.35)), x, y, -a * 0.9, 1 + 0.06 * Math.sin(a * 30), 0.55 * Math.min(1, w));
    });
    // the halo in the sky: its far half behind the beam, its near half in front
    const halo = (c, a, front) => { const q = ease(span(a, 0.05, 0.4)), k = q * (a < OFF ? 1 : 1 - span(a, OFF, OFF + 0.35)); if (k <= 0) return; const rx = hx * (1.5 - 0.5 * q) * (a > HIT && a < HIT + 0.3 ? 1 + 0.25 * (1 - (a - HIT) / 0.3) : 1), ry = rx * 0.26, n = 72;
      c.globalAlpha = k; for (let i = 0; i < n; i++) { const an = i / n * TAU, S = Math.sin(an); if ((S > 0) !== front) continue; const px = R0(x + Math.cos(an) * rx), py = R0(sky + S * ry); c.fillStyle = '#ffc440'; c.fillRect(px - 1, py - 1, 3, 3); c.fillStyle = '#fff6c0'; c.fillRect(px, py, 2, 1); }
      for (let i = 0; i < 12; i++) { const an = i / 12 * TAU + a * 1.3, S = Math.sin(an); if ((S > 0) !== front) continue; const C = Math.cos(an), L = i % 3 === 0 ? 7 : 4; for (let j = 2; j < L; j++) { c.fillStyle = j < 4 ? '#ffffff' : '#ffe680'; c.fillRect(R0(x + C * (rx + j)), R0(sky + S * (ry + j * 0.5)), 1, 1); } }
      c.globalAlpha = 1; };
    air(api, 'judgment', END, (c, a) => {
      const w = beam(a); halo(c, a, false);
      if (a < HIT) { const q = ease(span(a, 0.1, HIT - 0.04)); for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + 0.4 + q * 1.4, s = 1 - q, f = span(a, 0.06 + i * 0.03, 0.2 + i * 0.03); if (f <= 0) continue; const x0 = x + Math.cos(an) * hx, y0 = sky + Math.sin(an) * hx * 0.26, x1 = x + Math.cos(an) * r * s * 1.05, y1 = y + Math.sin(an) * r * s * 1.05 * SL; // the guide rays
          c.globalAlpha = (0.35 + 0.5 * q) * f; c.strokeStyle = i % 2 ? '#fff6c0' : '#ffd860'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y0); c.lineTo(lerp(x0, x1, f), lerp(y0, y1, f)); c.stroke(); if (f >= 1) { c.fillStyle = '#ffffff'; c.fillRect(R0(x1) - 1, R0(y1) - 1, 3, 2); } }
        c.globalAlpha = 1; glow(c, x, sky, '#fff6c0', hx * 0.9, hx * 0.32, q); motes(c, x, y, r, a, 0.6, 12, sd, HOLY, 34); }
      if (w > 0) {
        const W = (hw * 2 + 1) * w, y1 = a < HIT ? lerp(top, y, (a - HIT + 0.05) / 0.05) : y, run = (a * 430) % H, t = beamTex(hw, H), bd = bandTex(hw, H), X = R0(x - W / 2), WW = Math.max(1, R0(W));
        c.globalCompositeOperation = 'lighter'; const G2 = glowTex('#ffcf50', R0(hw * 1.9), 24, 1.2); c.globalAlpha = 0.5 * Math.min(1, w); c.drawImage(G2, 0, 23, G2.width, 2, R0(x - hw * 1.9), top, G2.width, y1 - top); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; // the air round it, lit
        c.save(); c.beginPath(); c.rect(X - 2, top, WW + 4, y1 - top); c.clip(); // (ends flat on the ground; the splash covers the edge)
        for (let yy = top - H + run; yy < y1; yy += H) { c.drawImage(t, X, R0(yy), WW, H); } const r2 = (a * 620) % H; for (let yy = top - H + r2; yy < y1; yy += H) c.drawImage(bd, X, R0(yy), WW, H); c.restore();
        if (a >= HIT) { const q = Math.min(1, w), fl = 1 + 0.1 * Math.sin(a * 60); // where it lands: a white-hot pool, with tongues of light thrown up round it
          disc(c, x, y, hw * 1.22 * fl * q, hw * 0.52 * fl * q, '#ffc440'); disc(c, x, y, hw * 1.02 * fl * q, hw * 0.42 * fl * q, '#fff2b0'); disc(c, x, y - 1, hw * 0.78 * q, hw * 0.3 * q, '#ffffff');
          for (let i = 0; i < 9; i++) { const f = (a * 3.1 + hash(sd + i)) % 1, an = PI * (0.04 + 0.92 * hash(sd + i * 3 + Math.floor(a * 3.1 + hash(sd + i)))), L = hw * (0.7 + hash(sd + i * 5) * 0.8) * q, C = Math.cos(an), S = -Math.sin(an) * 0.8, d0 = hw * (0.6 + f * 0.7); c.globalAlpha = 1 - f; line(c, x + C * d0, y + S * d0 * 0.6, x + C * (d0 + L * (1 - f)), y + S * (d0 * 0.6 + L * (1 - f)), i % 2 ? '#ffffff' : '#ffe680', i % 3 ? 1 : 2); } c.globalAlpha = 1; }
        c.globalCompositeOperation = 'lighter'; glow(c, x, y - 8, '#ffb838', r * 1.5, r * 0.95, 0.42 * Math.min(1, w), 1); c.globalCompositeOperation = 'source-over'; // everyone near it stands in gold light
      }
      halo(c, a, true);
      if (a > HIT) { sparks(c, x, y, a - HIT, 34, sd, { v: r * 2.6, up: 150, g: 330, life: 0.8, cols: HOLY, s: 1 }); for (let k = 1; k < 4; k++) sparks(c, x, y, a - HIT - k * 0.24, 8, sd + k * 91, { v: r * 1.9, up: 100, g: 300, life: 0.55, cols: HOLY, s: 1 });
        motes(c, x, y, r * 1.05, a - HIT - 0.3, END - HIT - 0.3, 30, sd + 7, HOLY, 46);
        const q = a - HIT; if (q < 0.7) for (const u of us) if (seen(u)) { const cx = R0(u.x), cy = R0(midOf(u)), L = R0(8 * (1 - q / 0.7)); c.globalAlpha = 1 - q / 0.7; c.fillStyle = '#ffffff'; c.fillRect(cx, cy - L, 1, L * 2 + 1); c.fillRect(cx - L, cy, L * 2 + 1, 1); c.fillStyle = '#ffe680'; c.fillRect(cx - 1, cy - 1, 3, 3); c.globalAlpha = 1; } }
    });
  };
  // the pictures of the spells you hold are made in idle moments as a fight opens, not at the cast: each effect is played
  // through once, unseen, on a scrap of canvas
  const DONE = new Set(), scrap = document.createElement('canvas').getContext('2d'); scrap.canvas.width = scrap.canvas.height = 8;
  V.warm = (id, tier) => { const sp = G.SPELLS[id], k = id + ':' + tier; if (!sp || !V[id] || DONE.has(k)) return; DONE.add(k); const mute = new Proxy({}, { get: () => () => {} }), B = { time: 0, units: [], parts: [], rings: [], bolts: [], proj: [], tickers: [], texts: [], T: {}, FX: mute };
    try { V[id]({ B, T: {}, FX: mute, S: mute, units: [] }, 60, 90, G.spellTier(sp, tier), null, sp); for (let a = 0.02; a < 4; a += a < 1.2 ? 0.08 : 0.3) for (const L of ['groundFx', 'sortFx', 'airFx']) for (const o of B[L] || []) o.draw(scrap, a, a); } catch (e) { /* it will be made at the cast */ } };
  const idle = typeof requestIdleCallback === 'function' ? (f) => requestIdleCallback(f, { timeout: 1500 }) : (f) => setTimeout(f, 60);
  const Battle0 = G.Battle; if (Battle0) G.Battle = (cfg) => { const B = Battle0(cfg), s = G.Run && G.Run.s; if (s && s.started && s.spells && s.spells.length && G.scene && !G.scene.dbg) { const q = s.spells.map((c) => [c.id, c.tier || 1]).filter(([i, t]) => !DONE.has(i + ':' + t)); const go = () => { const n = q.shift(); if (!n) return; V.warm(...n); if (q.length) idle(go); }; if (q.length) idle(go); } return B; };
  V._ = { tex, pix, glow, glowTex, puff, dot, line, poly, disc, hoop, ground, air, stand, flat, lay, ring, headOf, midOf, seen, sparks, motes, burst, burnTex, crackTex, raysTex, hash, seedOf, span, env, ease, outQ, inQ, lerp, clamp, FIRE, TEX }; // (the parts, for the rest of the file and for tests)
})();
