// ===== ROGUEWAR — the campfire emblem: a sword and a battle-axe crossed behind a log campfire =====
// The mark of the game: app icon (icons/), booster packs, card back crest, load screens, and the "A" of the title's name.
// Its wood, steel, gold and stones are painted by js/title.js (campBack, campFront) with the tools the name's letters are built with; here are its fire and its use.
//   G.Emblem.draw(c, cx, cy, size, t, { glow })  - size = drawn width/height in the caller's units (whole pixels, never smoothed)
//   G.Emblem.canvas(t)                           - the raw N x N frame (transparent background, its lowest line of stones on the last row)
//   G.Emblem.bonfire()                           - the same fire grown to the one the title's folk stand round (js/title.js paints it, js/titleart.js shows it)
G.Emblem = (() => {
  const N = 92, CX = 42, FIRE_Y = 61, FRAMES = 24, FPS = 12; // (CX, FIRE_Y: places on the drawing's own grid, 84 by 84, as js/title.js has them)
  const hexA = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const sm = (v) => v * v * (3 - 2 * v);
  function vnoise(x, y, py = 1e9, s = 0) { // value noise, periodic in y with period py (so the fire loops seamlessly)
    const xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), v = sm(y - yi), W = (k) => ((k % py) + py) % py;
    const a = hash(xi, W(yi), s), b = hash(xi + 1, W(yi), s), c = hash(xi, W(yi + 1), s), d = hash(xi + 1, W(yi + 1), s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  // ---------------- fire (animated, loops every FRAMES/FPS seconds) ----------------
  const FIRE = ['#5a1206', '#9a1e0c', '#d43a10', '#f86a16', '#ffa124', '#ffd24c', '#fff2ae', '#ffffff'].map(hexA);
  const STEPS = [0.04, 0.14, 0.27, 0.41, 0.55, 0.69, 0.84, 0.95];
  // how hot it is at (x, y) of the grid (whole numbers or not) at the moment ph (0..1) of its loop: a step of the palette, or -1 (no flame)
  function heat(x, y, ph) { const H = 50, base = FIRE_Y + 2, P = 6;
      const h = (base - (y + 0.5)) / H; if (h < -0.06 || h > 1.15) return -1;
      const sway = (vnoise(y * 0.09, ph * P, P, 2) - 0.5) * 7 * h + Math.sin(h * 5 + ph * Math.PI * 4) * 1.2 * h;
      const w = 19 * Math.pow(Math.max(0, 1 - h), 0.85) * (0.72 + 0.28 * Math.min(1, (h + 0.06) * 5)) + 0.6;
      const nx = Math.abs(x + 0.5 - CX - sway); if (nx > w * 2) return -1; // (no flame reaches so far out)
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

  // ---------------- its pictures ----------------
  const FR = [];
  if (G.Mem) G.Mem.addGone(() => { FR.length = 0; });
  function canvas(t = 0) { const fi = Math.floor(((t * FPS) % FRAMES + FRAMES) % FRAMES); return FR[fi] || (FR[fi] = G.Emblem.paint(fi)); } // (paint: js/title.js)
  function draw(c, cx, cy, size, t = 0, o = {}) {
    const fr = canvas(t);
    if (o.glow !== false) { // warm firelight behind the emblem, flickering
      const fl = 0.85 + Math.sin(t * 9.1) * 0.06 + Math.sin(t * 13.7) * 0.05, gy = cy - size * 0.05;
      const gl = c.createRadialGradient(cx, gy, size * 0.04, cx, gy, size * 0.62);
      gl.addColorStop(0, `rgba(255,150,60,${0.5 * fl})`); gl.addColorStop(0.5, `rgba(255,90,30,${0.18 * fl})`); gl.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gl; c.fillRect(cx - size * 0.7, gy - size * 0.7, size * 1.4, size * 1.4);
    }
    const sm0 = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
    c.drawImage(fr, Math.round(cx - size / 2), Math.round(cy - size / 2), Math.round(size), Math.round(size));
    c.imageSmoothingEnabled = sm0;
  }
  return { N, canvas, draw, paint: null, FPS, FRAMES, heat, sparks, noise: vnoise, FIRE };
})();
