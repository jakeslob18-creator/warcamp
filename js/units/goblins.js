// ===== WARCAMP — goblins & orcs family: unit data, sprites and abilities (see CONTRACT.md) =====
// Goblins, hobgoblins, orcs, worgs and goblin steam-walkers. Every unit's tiers tell a story:
// T1 crude scavenged gear → T2 studded leather and real iron → T3 metal plate, trophies, banners, dual weapons.
(() => {
  const A = G.Art, K = G.SCALE, shade = A.shade, hex = A.hex;
  // shared palette
  const C = {
    gold: '#f2c23a', goldD: '#a87418', goldL: '#fff0a0',
    steel: '#b4bec8', steelD: '#66707c', steelL: '#e8eef4', iron: '#7a7f88', ironD: '#43464e', rust: '#8c6a4c', rustD: '#5a4030',
    leather: '#7e5230', leatherD: '#4e3018', leatherL: '#a8743e', stud: '#d4d8de',
    wood: '#8e5c30', woodD: '#5a3818', woodL: '#b88048', rope: '#c0a066', bone: '#ece2c6', boneD: '#b8aa86',
    fur: '#6e5a44', furD: '#463626', furL: '#9a8266', red: '#b0262c', redD: '#6e1418', cloth: '#6a4a2c',
    ink: '#140c10', white: '#fffaf0', fire: '#ffb040', fireL: '#fff2a0', smoke: '#8a8a8e',
  };
  const tones = (c) => ({ dd: shade(c, -0.52), d: shade(c, -0.28), b: c, l: shade(c, 0.2), h: shade(c, 0.42) });
  // goblin-kin and orc eyes: a pixel pair facing forward — the yellow "white" behind, the black pupil in front
  const EYE_Y = '#ffe24a';
  const eye2 = (P, x, y, k = 1, kh = k) => { const X = Math.round(x), Y = Math.round(y); P.r(X, Y, k, kh, EYE_Y); P.r(X + k, Y, k, kh, C.ink); };

  // Snap every opaque pixel to the nearest colour actually drawn: crisp pixel-art edges, no blurry blends.
  function crisp(c, used) {
    const pal = [...used].filter((s) => typeof s === 'string' && s[0] === '#' && s.length === 7).map(hex);
    if (!pal.length) return;
    const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 100) { d[i + 3] = 0; continue; }
      let best = 0, bd = 1e9;
      for (let k = 0; k < pal.length; k++) { const p = pal[k], a = d[i] - p[0], b = d[i + 1] - p[1], e = d[i + 2] - p[2], dd = a * a + b * b + e * e; if (dd < bd) { bd = dd; best = k; } }
      const p = pal[best]; d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }
  // A drawing surface that remembers its palette
  function surf(w, h) {
    const [c, g] = A.canvas(w, h), P0 = A.pen(g), used = new Set();
    const P = {
      g, w, h, part: (n, o) => A.part(g, n, o), //
      e: (x, y, rx, ry, col) => { used.add(col); P0.e(x, y, rx, ry, col); },
      r: (x, y, w2, h2, col) => { used.add(col); P0.r(x, y, w2, h2, col); },
      p: (pts, col) => { used.add(col); P0.p(pts, col); },
      l: (x1, y1, x2, y2, w2, col) => { used.add(col); P0.l(x1, y1, x2, y2, Math.max(1.1, w2), col); },
      px: (x, y, col) => { used.add(col); P0.px(x, y, col); },
      // run fn with drawing clipped to an ellipse (for shading inside a shape)
      clipE: (x, y, rx, ry, fn) => { g.save(); g.beginPath(); g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, 7); g.clip(); fn(); g.restore(); },
      clipP: (pts, fn) => { g.save(); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip(); fn(); g.restore(); },
      // shaded ellipse: a dark lower-right rim, shadow, base, light and a small glint, lit from the top left
      se: (x, y, rx, ry, col, k = 1) => { const t = tones(col); P.e(x, y, rx, ry, rx > 2.6 ? shade(col, -0.42) : t.d); P.clipE(x, y, rx, ry, () => {
        if (rx > 2.6) P.e(x - rx * 0.06, y - ry * 0.08, rx * 0.96, ry * 0.95, t.d);
        P.e(x - rx * 0.16 * k, y - ry * 0.2 * k, rx * 0.88, ry * 0.84, t.b); P.e(x - rx * 0.32, y - ry * 0.4, rx * 0.52, ry * 0.4, t.l); if (rx > 2.2) P.e(x - rx * 0.4, y - ry * 0.52, rx * 0.22, ry * 0.18, t.h); }); },
      // shaded limb: a round tube, lit from the top left
      limb: (x1, y1, x2, y2, w, col) => { const t = tones(col); P.l(x1, y1, x2, y2, w, t.d);
        const o = w * 0.14; P.l(x1 - o, y1 - o, x2 - o, y2 - o, w * 0.68, t.b); if (w >= 2.4) { const o2 = w * 0.27; P.l(x1 - o2, y1 - o2, x2 - o2, y2 - o2, w * 0.24, t.l); } },
      // ellipse turned to follow a limb
      er: (x, y, rx, ry, rot, col) => { used.add(col); g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, 7); g.fill(); },
      // a muscle mass: contour (q px wide), shadow, base, light
      mus: (x, y, rx, ry, rot, col, q = 0) => { const t = tones(col); if (q) P.er(x, y, rx + q, ry + q, rot, shade(col, -0.62)); P.er(x, y, rx, ry, rot, t.d); P.er(x - rx * 0.12, y - ry * 0.16, rx * 0.8, ry * 0.78, rot, t.b); P.er(x - rx * 0.26, y - ry * 0.36, rx * 0.42, ry * 0.32, rot, rx > 4 ? shade(col, 0.11) : t.l); }, // (a broad mass gets a softer light)
      // a tapered body segment: contour, shadow, base, lit ridge
      cap: (x1, y1, x2, y2, r1, r2, col) => { const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 0.01, nx = -dy / L, ny = dx / L; P.e(x1, y1, r1, r1, col); P.e(x2, y2, r2, r2, col);
        P.p([[x1 + nx * r1, y1 + ny * r1], [x2 + nx * r2, y2 + ny * r2], [x2 - nx * r2, y2 - ny * r2], [x1 - nx * r1, y1 - ny * r1]], col); },
      seg: (x1, y1, x2, y2, r1, r2, col, q = 0) => { const t = tones(col); if (q) P.cap(x1, y1, x2, y2, r1 + q, r2 + q, shade(col, -0.62)); P.cap(x1, y1, x2, y2, r1, r2, t.d);
        P.cap(x1 - r1 * 0.2, y1 - r1 * 0.2, x2 - r2 * 0.2, y2 - r2 * 0.2, r1 * 0.72, r2 * 0.7, t.b); if (r1 > 1.2) P.cap(x1 - r1 * 0.45, y1 - r1 * 0.45, x2 - r2 * 0.45, y2 - r2 * 0.45, r1 * 0.3, r2 * 0.25, t.l); },
    };
    return { c, g, P, used };
  }
  const finishS = (S, seed, o = {}) => { A.part(S.g, null); crisp(S.c, S.used); return A.finish(S.c, Object.assign({ seed, noise: 0.05, grad: 0.08 }, o)); };
  // layers for the turning system: mk(P, 'armN', { … }) names what is drawn from here on (free in normal play)
  const mk = (P, n, o) => { if (P.part) P.part(n, o); };
  const WP = { bigbomb: { z: 0.1, t: 9, zs: 1 }, bomb: { t: 9, zs: 1 }, purse: { t: 9, zs: 1 }, bow: { z: 0.4 }, totem: { t: 1.6 }, spiritstaff: { t: 1.6 } }; // round things, and what both hands hold
  const w2h = /bigbomb|bow|purse2/; // held in both hands: the arms come together
  const EAR = (G, k = 1) => ({ z: 0.001, zp: G.hr * 0.4, out: G.still ? 0 : k, root: [G.hx - G.hr * 0.3, G.hy] }); // a swept ear stands out sideways
  // --- what the side view never shows, for the turned views only: a pair of eyes on the front of the face, and a clean front
  // for the chest (each row takes the colour the trunk mostly has there; draw(P) draws it alone). They go on a canvas of
  // their own and only their layers are handed over, so the sprite itself never changes ---
  const noting = () => { let on = false; A.partsFrom({ get canvas() { on = true; return { width: 1, height: 1 }; } }, null); return on; }; // (are layers being noted for this frame?)
  const note = (P, fn) => { if (!P.part || !noting()) return; const T2 = surf(P.w, P.h); fn(T2.P, T2.g); A.partsFrom(P.g, T2.c); };
  // (a second coat, no deeper than a pixel and behind the first: a pixel of it that falls on the sprite's own dark outline then keeps its own colour)
  const coat = (P, g, o) => { mk(P, 'coat', Object.assign({}, o, { t: 0 })); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(-99, -99, g.canvas.width + 199, g.canvas.height + 199); g.restore(); };
  const frontEyes = (G, y, k, ex, x = G.hx + G.hr * (G.sp && G.sp.eyeX ? G.sp.eyeX : 1.22)) => note(G.P, (P, g2) => { const { hr } = G, m = G.sp && G.sp.eyeM && G.sp.eyeM(G.T), X = Math.round(x), Y = Math.round(y), z = Math.max(1.4, hr * 0.36);
    if (!m) { mk(P, 'cheek', { zp: hr * 0.95 + 0.8, mirror: true, t: 0.65 }); P.r(Math.round(ex) + 2 * k, Y - 1, 1, k + 1, (G.sp && G.sp.cheek && G.sp.cheek(G.T)) || G.sk.b); } // (past about 50 degrees the cheek hides the eye drawn on the side of the face, as the pair on the front takes over)
    mk(P, 'eyes', { zp: z, mirror: true, t: 0.3 * k }); P.r(X, Y, 1, k, m || C.ink); mk(P, 'eyes', { zp: z + k, mirror: true, t: 0.3 * k }); P.r(X, Y, 1, k, m || EYE_Y); if (m) coat(P, g2, { zp: z + k, mirror: true }); });
  const beastEyes = (P, x, y, z, k, col, skin, ex, ew) => note(P, (P2) => { mk(P2, 'cheek', { zp: z * 1.9, mirror: true, t: 0.8 }); P2.r(Math.round(ex + ew) + 1, Math.round(y) - 1, 1, k + 1, skin); // (a mount's, either side of its snout: ex, ew where the side one is)
    mk(P2, 'eyes', { zp: z, mirror: true, t: 0.45 * k }); P2.r(Math.round(x), Math.round(y), 1, k, col); });
  const TRIM = new Set([C.bone, C.boneD, C.white, C.stud, C.goldL, C.steelL].map((c) => { const [r, g, b] = hex(c); return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; })); // (skulls, teeth and studs are not the colour of a row)
  const frontOf = (P, t, draw) => note(P, (P3, g3) => { const T2 = surf(P.w, P.h); T2.P.part = null; draw(T2.P); const w = T2.c.width, h = T2.c.height, d = new Uint32Array(T2.g.getImageData(0, 0, w, h).data.buffer);
    const [pl, pt] = T2.c._pad || [0, 0]; mk(P3, 'front', { zs: 30, t }); g3.save(); g3.setTransform(1, 0, 0, 1, 0, 0);
    for (let y = 0; y < h; y++) { let a = -1, b = -1; for (let x = 0; x < w; x++) if ((d[y * w + x] >>> 24) > 110) { if (a < 0) a = x; b = x; } if (a < 0) continue;
      const n = new Map(); let best = 0, bc = 0; for (let x = Math.floor(a + (b - a) * 0.4); x <= b; x++) { const c = d[y * w + x]; if ((c >>> 24) < 250 || TRIM.has(c)) continue; const q = (n.get(c) || 0) + 1 + ((c & 255) + ((c >>> 8) & 255)) * 1e-4; n.set(c, q); if (q > best) { best = q; bc = c; } }
      if (bc) { g3.fillStyle = `rgb(${bc & 255},${(bc >>> 8) & 255},${(bc >>> 16) & 255})`; g3.fillRect(b + 1 - pl, y - pt, 1, 1); } } // (pl, pt: a padded canvas)
    g3.restore(); coat(P3, g3); });
  const ang = (a) => [Math.cos(a), Math.sin(a)];

  // ---------- weapons: (P, hand x, hand y, blade angle, unit size u, tier) ----------
  // T1 crude (bone, flint, rust, wood) → T2 iron → T3 steel with trophies / trim
  const WEAP = {
    shank(P, x, y, a, u, T) {
      const [dx, dy] = ang(a), nx = -dy, ny = dx;
      const L = (T >= 3 ? 4.6 : T >= 2 ? 4.2 : 3.6) * u;
      P.l(x - dx * u * 0.8, y - dy * u * 0.8, x, y, 1.6, T >= 3 ? C.leatherD : C.rope); // grip
      if (T === 1) { P.p([[x + nx * 0.7 * u, y + ny * 0.7 * u], [x + dx * L, y + dy * L], [x - nx * 0.5 * u, y - ny * 0.5 * u]], C.boneD); P.px(x + dx * L * 0.5, y + dy * L * 0.5, C.bone); }
      else {
        P.l(x + nx * 1.1 * u, y + ny * 1.1 * u, x - nx * 1.1 * u, y - ny * 1.1 * u, 1.2, T >= 3 ? C.gold : C.iron); // guard
        const curve = T >= 3 ? 0.9 * u : 0;
        P.p([[x + nx * 0.7 * u, y + ny * 0.7 * u], [x + dx * L * 0.6 + nx * curve, y + dy * L * 0.6 + ny * curve], [x + dx * L, y + dy * L], [x - nx * 0.6 * u, y - ny * 0.6 * u]], T >= 3 ? C.steel : C.iron);
        P.l(x + dx * u * 0.6, y + dy * u * 0.6, x + dx * L * 0.85, y + dy * L * 0.85, 1.1, T >= 3 ? C.steelL : C.steel);
        if (T >= 3) P.px(x - dx * u * 0.9, y - dy * u * 0.9, C.gold);
      }
    },
    sword(P, x, y, a, u, T) {
      const [dx, dy] = ang(a), nx = -dy, ny = dx, L = (T >= 3 ? 9 : T >= 2 ? 7 : 6) * u, w = (T >= 2 ? 0.95 : 0.8) * u;
      P.l(x - dx * u * 1.3, y - dy * u * 1.3, x, y, 1.6, C.leatherD);
      P.px(x - dx * u * 1.6, y - dy * u * 1.6, T >= 3 ? C.gold : C.iron);
      P.l(x + nx * 1.6 * u, y + ny * 1.6 * u, x - nx * 1.6 * u, y - ny * 1.6 * u, 1.4, T >= 3 ? C.gold : T >= 2 ? C.iron : C.rust);
      const blade = T >= 3 ? C.steel : T >= 2 ? C.iron : C.rust;
      P.p([[x + nx * w, y + ny * w], [x + dx * L + nx * w * 0.6, y + dy * L + ny * w * 0.6], [x + dx * (L + 1.6 * u), y + dy * (L + 1.6 * u)], [x + dx * L - nx * w * 0.6, y + dy * L - ny * w * 0.6], [x - nx * w, y - ny * w]], blade);
      P.l(x + dx * u, y + dy * u, x + dx * L, y + dy * L, 1.1, T >= 3 ? C.steelL : shade(blade, 0.3));
      if (T === 1) { P.px(x + dx * L * 0.4 + nx * w * 0.5, y + dy * L * 0.4 + ny * w * 0.5, C.rustD); P.px(x + dx * L * 0.7 - nx * w * 0.4, y + dy * L * 0.7 - ny * w * 0.4, C.rustD); }
    },
    axe(P, x, y, a, u, T) {
      const [dx, dy] = ang(a), nx = -dy, ny = dx, L = (T >= 2 ? 6.5 : 6) * u;
      P.l(x - dx * u, y - dy * u, x + dx * L, y + dy * L, 1.7, T >= 3 ? C.leatherD : C.wood);
      const hx = x + dx * (L - 1.6 * u), hy = y + dy * (L - 1.6 * u);
      if (T === 1) { // the grunts' axe: old iron with rust eating in from the haft and one corner, the edge whetted bright; anyone better off keeps his clean
        const p = (l, n) => [hx + dx * l * u + nx * n * u, hy + dy * l * u + ny * n * u], rusty = !!P.rusty, bl = rusty ? '#85868c' : C.iron;
        if (rusty) P.l(x - dx * u, y - dy * u, x + dx * L, y + dy * L, 1.7, '#5a3c22');
        P.p([p(1.1, 0), p(2, 2.7), p(0.7, 3.3), p(-1.8, 3.3), p(-1.2, 0)], bl);
        if (rusty) { P.p([p(1.2, 0.2), p(1.7, 1.9), p(0.5, 1.5), p(-0.4, 0.2)], '#9c4a22'); P.l(...p(-1.5, 2.2), ...p(-0.9, 2.5), 1.1, '#7a3a1c'); P.px(...p(0.9, 1), '#7a3418'); }
        P.l(...p(1.7, 2.8), ...p(-1.5, 3), 1.1, rusty ? '#d8d6d4' : C.steel);
        P.l(hx - nx * 0.4 * u, hy - ny * 0.4 * u, hx + nx * 0.4 * u, hy + ny * 0.4 * u, 1.2, rusty ? '#3c2a1c' : C.rope);
      } else {
        const bl = T >= 3 ? C.steel : C.iron, R2 = T >= 3 ? 3.4 : 2.8;
        P.p([[hx + dx * 1.2 * u, hy + dy * 1.2 * u], [hx + nx * R2 * u + dx * 2 * u, hy + ny * R2 * u + dy * 2 * u], [hx + nx * (R2 + 0.6) * u - dx * 1.6 * u, hy + ny * (R2 + 0.6) * u - dy * 1.6 * u], [hx - dx * 1.2 * u, hy - dy * 1.2 * u]], bl);
        P.l(hx + nx * (R2 - 0.2) * u + dx * 1.6 * u, hy + ny * (R2 - 0.2) * u + dy * 1.6 * u, hx + nx * (R2 + 0.3) * u - dx * 1.2 * u, hy + ny * (R2 + 0.3) * u - dy * 1.2 * u, 1.1, T >= 3 ? C.steelL : C.steel);
        if (T >= 3) P.p([[hx - nx * 0.3 * u, hy - ny * 0.3 * u], [hx - nx * 2.2 * u + dx * 0.4 * u, hy - ny * 2.2 * u + dy * 0.4 * u], [hx - nx * 0.3 * u + dx * 1 * u, hy - ny * 0.3 * u + dy * 1 * u]], C.steelD); // back spike
      }
    },
    greataxe(P, x, y, a, u, T) {
      const [dx, dy] = ang(a), nx = -dy, ny = dx, L = (T >= 3 ? 11.5 : T >= 2 ? 10.5 : 9.5) * u;
      P.l(x - dx * 2 * u, y - dy * 2 * u, x + dx * L, y + dy * L, 2, T >= 3 ? '#3a2416' : C.wood);
      if (T >= 2) for (let k = 0; k < 3; k++) P.px(x + dx * (1.5 + k * 1.4) * u, y + dy * (1.5 + k * 1.4) * u, C.leatherL); // grip wrap
      const hx = x + dx * (L - 2.6 * u), hy = y + dy * (L - 2.6 * u);
      if (T === 1) { // a cleaver slab of plain iron
        P.p([[hx - dx * 1.8 * u, hy - dy * 1.8 * u], [hx + nx * 3.4 * u - dx * 2.2 * u, hy + ny * 3.4 * u - dy * 2.2 * u], [hx + nx * 3.6 * u + dx * 2.2 * u, hy + ny * 3.6 * u + dy * 2.2 * u], [hx + dx * 2 * u, hy + dy * 2 * u]], C.iron);
        P.px(hx + nx * 2 * u, hy + ny * 2 * u, C.ironD); P.px(hx + nx * 2.6 * u + dx * u, hy + ny * 2.6 * u + dy * u, C.ironD);
        P.l(hx + nx * 3.4 * u - dx * 1.8 * u, hy + ny * 3.4 * u - dy * 1.8 * u, hx + nx * 3.6 * u + dx * 1.8 * u, hy + ny * 3.6 * u + dy * 1.8 * u, 1.1, C.steel);
        return;
      }
      const bl = T >= 3 ? C.steel : C.iron, r = T >= 3 ? 4.6 : 3.8;
      for (const s of [1, -1]) { // double-bladed
        const rr = s > 0 ? r : r * 0.8;
        P.p([[hx - dx * 1.6 * u, hy - dy * 1.6 * u], [hx + s * nx * rr * u - dx * 2.6 * u, hy + s * ny * rr * u - dy * 2.6 * u], [hx + s * nx * (rr + 0.8) * u, hy + s * ny * (rr + 0.8) * u], [hx + s * nx * rr * u + dx * 2.6 * u, hy + s * ny * rr * u + dy * 2.6 * u], [hx + dx * 1.6 * u, hy + dy * 1.6 * u]], bl);
        P.l(hx + s * nx * (rr + 0.3) * u - dx * 2 * u, hy + s * ny * (rr + 0.3) * u - dy * 2 * u, hx + s * nx * (rr + 0.5) * u + dx * 1.8 * u, hy + s * ny * (rr + 0.5) * u + dy * 1.8 * u, 1.1, T >= 3 ? C.steelL : C.steel);
      }
      if (T >= 3) { P.p([[x + dx * (L + 0.2 * u), y + dy * (L + 0.2 * u)], [x + dx * (L + 2.6 * u), y + dy * (L + 2.6 * u)], [x + dx * L + nx * 0.8 * u, y + dy * L + ny * 0.8 * u]], C.steelD); // spike tip
        P.e(hx - dx * 2.2 * u + nx * 0.6 * u, hy - dy * 2.2 * u + ny * 0.6 * u + u, 0.9 * u, 0.9 * u, C.bone); } // skull charm
    },
    spear(P, x, y, a, u, T) {
      const [dx, dy] = ang(a), nx = -dy, ny = dx, L = (T >= 3 ? 13 : 11) * u;
      P.l(x - dx * 3 * u, y - dy * 3 * u, x + dx * L, y + dy * L, 1.4, T >= 3 ? C.woodD : C.wood);
      const tx = x + dx * L, ty = y + dy * L;
      const tip = T === 1 ? C.boneD : T >= 3 ? C.steel : C.iron, len = T === 1 ? 2.2 : 3;
      P.p([[tx + nx * u * 0.9, ty + ny * u * 0.9], [tx + dx * len * u, ty + dy * len * u], [tx - nx * u * 0.9, ty - ny * u * 0.9]], tip);
      if (T === 1) P.l(tx - nx * 0.6 * u, ty - ny * 0.6 * u, tx + nx * 0.6 * u - dx * u, ty + ny * 0.6 * u - dy * u, 1.1, C.rope);
      if (T >= 3) { // pennant
        const px0 = tx - dx * 2.2 * u, py0 = ty - dy * 2.2 * u;
        P.p([[px0, py0], [px0 - nx * 3.6 * u - dx * 0.6 * u, py0 - ny * 3.6 * u - dy * 0.6 * u + u], [px0 - dx * 2.6 * u, py0 - dy * 2.6 * u]], C.red);
      }
    },
    club(P, x, y, a, u, T) {
      const [dx, dy] = ang(a), nx = -dy, ny = dx, L = 7.5 * u;
      const tx = x + dx * L, ty = y + dy * L;
      P.l(x - dx * u, y - dy * u, tx, ty, 2.2 * u, T >= 3 ? C.ironD : C.wood);
      P.e(tx, ty, 2.1 * u, 2.1 * u, T >= 3 ? C.iron : C.woodL);
      if (T >= 2) for (let k = 0; k < 5; k++) { const aa = a + (k - 2) * 0.7, [cx2, cy2] = ang(aa); P.l(tx + cx2 * 1.6 * u, ty + cy2 * 1.6 * u, tx + cx2 * 3 * u, ty + cy2 * 3 * u, 1.1, T >= 3 ? C.steelL : C.stud); }
      if (T >= 3) P.l(tx - dx * 2.6 * u - nx * u, ty - dy * 2.6 * u - ny * u, tx - dx * 2.6 * u + nx * u, ty - dy * 2.6 * u + ny * u, 1.3, C.gold);
    },
    scepter(P, x, y, a, u, T) {
      const [dx, dy] = ang(a), L = (T >= 3 ? 10 : 8) * u, tx = x + dx * L, ty = y + dy * L;
      P.l(x - dx * 2 * u, y - dy * 2 * u, tx, ty, 1.5, T === 1 ? C.boneD : C.gold);
      if (T === 1) { P.e(tx, ty, 1.6 * u, 1.4 * u, C.bone); P.px(tx + 0.5 * u, ty - 0.2 * u, C.ink); }
      else {
        for (let k = -1; k <= 1; k++) P.p([[tx + k * 1.3 * u - 0.6 * u, ty], [tx + k * 1.3 * u, ty - 2.2 * u], [tx + k * 1.3 * u + 0.6 * u, ty]], C.gold);
        P.r(tx - 2 * u, ty - 0.4 * u, 4 * u, 1.2 * u, C.goldD);
        P.e(tx, ty - 0.9 * u, (T >= 3 ? 1.4 : 1) * u, (T >= 3 ? 1.4 : 1) * u, T >= 3 ? '#ff4060' : '#4a7aff');
        if (T >= 3) P.px(tx - 0.4 * u, ty - 1.4 * u, C.white);
      }
    },
    totem(P, x, y, a, u, T) {
      // a shaman's staff held upright: hand position is mid-shaft
      const top = y - 9 * u, bx = x + 0.5 * u;
      P.l(bx, y + 6 * u, bx + 0.6 * u, top, 1.5, C.woodD);
      if (T >= 2) for (const s of [-1, 1]) { P.l(bx + 0.6 * u, top + 2 * u, bx + 0.6 * u + s * 2.2 * u, top + 4.6 * u, 1.1, s > 0 ? '#3a8ad8' : '#e05a3a'); P.px(bx + 0.6 * u + s * 2.2 * u, top + 4.8 * u, C.white); } // feathers
      P.e(bx + 0.6 * u, top, 2 * u, 1.8 * u, C.bone); P.r(bx - 0.6 * u, top + 0.6 * u, 2.4 * u, 1 * u, C.boneD);
      const eye = T >= 3 ? '#7dff6a' : C.ink;
      P.px(bx + 0.1 * u, top - 0.2 * u, eye); P.px(bx + 1.3 * u, top - 0.2 * u, eye);
      if (T >= 2) { P.l(bx - 1.6 * u, top - 1.6 * u, bx - 0.6 * u, top - 3.4 * u, 1.2, C.bone); P.l(bx + 2.8 * u, top - 1.6 * u, bx + 1.8 * u, top - 3.4 * u, 1.2, C.bone); } // horns
      if (T >= 3) { P.r(bx - 0.2 * u, top + 3 * u, 1.8 * u, 0.9 * u, C.gold); P.r(bx - 0.2 * u, top + 5.2 * u, 1.8 * u, 0.9 * u, C.gold); }
    },
    sling(P, x, y, a, u, T, o = {}) {
      const [dx, dy] = ang(a);
      if (o.swing) { // whirling overhead
        P.l(x, y, x + dx * 3 * u, y - 3.4 * u, 1.1, C.rope); P.e(x + dx * 3 * u, y - 3.6 * u, (T >= 2 ? 1 : 0.8) * u, (T >= 2 ? 1 : 0.8) * u, T >= 3 ? C.iron : '#8a8478');
        if (T >= 3) P.px(x + dx * 3 * u, y - 4.8 * u, C.steelL);
        return;
      }
      P.l(x, y, x + dx * 1.2 * u, y + 2.6 * u, 1.1, C.rope); P.e(x + dx * 1.2 * u, y + 3 * u, 0.9 * u, 0.9 * u, T >= 2 ? C.leather : C.rope);
    },
    bigbomb(P, x, y, a, u, T, o = {}) { // carried overhead in both hands: a fat iron ball, its fuse already fizzing
      const r = (T >= 3 ? 3.3 : T >= 2 ? 3 : 2.7) * u, up = Math.sin(a) < -0.8, bx = x + (up ? -0.6 * u : r * 0.55), by = y - r * (up ? 0.75 : 0.35);
      P.se(bx, by, r, r, '#2c2c36');
      if (T >= 2) { P.l(bx - r * 0.98, by + r * 0.15, bx + r * 0.98, by + r * 0.15, 1.1, C.iron); for (const f of [-0.5, 0, 0.5]) P.px(bx + r * f, by + r * 0.15, C.stud); }
      if (T >= 3) { P.px(bx - r * 0.15, by - r * 0.3, C.bone); P.px(bx + r * 0.15, by - r * 0.3, C.bone); P.px(bx, by - r * 0.05, C.bone); } // a chalked skull
      P.px(bx - r * 0.45, by - r * 0.55, '#8a8aa0'); P.px(bx - r * 0.3, by - r * 0.62, '#b8b8c8');
      P.r(bx + r * 0.3, by - r * 1.08, r * 0.5, r * 0.3, C.ironD); // the fuse cap
      const fx = bx + r * 0.95, fy = by - r * 1.75; P.l(bx + r * 0.55, by - r * 1.0, fx, fy, 1.1, C.rope);
      P.px(fx, fy, C.fireL); P.px(fx + 0.8 * u, fy - 0.6 * u, C.fire); P.px(fx - 0.6 * u, fy - 0.9 * u, '#ff6a2a'); if (!o.swing) P.px(fx + 0.4 * u, fy - 1.5 * u, C.fireL); },
    bow(P, x, y, a, u, T, o = {}) { // a goblin short bow, held out along the arm; drawn on the wind-up, slack after the shot
      const [dx, dy] = ang(a), nx = -dy, ny = dx, L = 3.6 * u, col = T >= 3 ? C.leatherD : T >= 2 ? C.woodD : C.wood;
      const gx = x + dx * 0.5 * u, gy = y + dy * 0.5 * u, t1 = [gx + nx * L - dx * 1.4 * u, gy + ny * L - dy * 1.4 * u], t2 = [gx - nx * L - dx * 1.4 * u, gy - ny * L - dy * 1.4 * u];
      P.l(gx, gy, ...t1, 1.2, col); P.l(gx, gy, ...t2, 1.2, col); if (T >= 2) { P.px(...t1, C.bone); P.px(...t2, C.bone); }
      const pull = o.swing ? 2.6 * u : 0, sx = gx - dx * (1.4 * u + pull), sy = gy - dy * (1.4 * u + pull);
      P.l(...t1, sx, sy, 1, C.white); P.l(...t2, sx, sy, 1, C.white);
      if (o.swing) { P.l(sx, sy, gx + dx * 2.6 * u, gy + dy * 2.6 * u, 1, C.woodL); P.px(gx + dx * 3 * u, gy + dy * 3 * u, T >= 2 ? C.steel : C.bone); } },
    bomb(P, x, y, a, u, T) {
      const r = (T >= 3 ? 2.2 : T >= 2 ? 1.9 : 1.6) * u, bx = x + 0.4 * u, by = y - r * 0.6;
      P.se(bx, by, r, r, '#30303a');
      if (T >= 2) P.l(bx - r, by, bx + r, by, 1.1, C.iron);
      P.px(bx - r * 0.4, by - r * 0.5, '#8a8aa0');
      P.l(bx + r * 0.4, by - r * 0.8, bx + r * 0.9, by - r * 1.6, 1.1, C.rope);
      P.px(bx + r * 0.9, by - r * 1.7, C.fireL); P.px(bx + r * 1.2, by - r * 1.9, C.fire);
    },
    hatchet(P, x, y, a, u, T) { WEAP.axe(P, x, y, a, u * 0.75, T); },
    mallet(P, x, y, a, u, T) { // drum beater
      const [dx, dy] = ang(a), L = 4 * u;
      P.l(x - dx * u, y - dy * u, x + dx * L, y + dy * L, 1.2, C.boneD); P.e(x + dx * L, y + dy * L, 1.1 * u, 1.1 * u, T >= 3 ? C.redD : C.bone);
    },
  };

  // ---------- species heads (face right) ----------
  // two small fangs side by side, right under the lip near the front of the grin (every goblin alike)
  const fangs = (P, x, y) => { x = Math.round(x); y = Math.round(y) + 1; P.px(x, y, '#e6e6dc'); P.px(x + 2, y, '#c4c4bc'); };
  function headGob(G, o = {}) { // a long skull, a big swept ear, a hooked nose over a toothy grin
    const { P, hx, hy, hr, atk, sk } = G, ol = shade(sk.b, -0.62), dr = (o.droop || 0) * hr;
    const ear = (dx, dy, k, c1, c2, c3) => { const a = [hx - hr * 0.3 + dx, hy - hr * 0.55 + dy], t = [hx - hr * 2.7 * k + dx, hy - hr * 1.3 * k + dr + dy], m = [hx - hr * 1.5 * k + dx, hy + hr * 0.05 + dr * 0.7 + dy], b = [hx - hr * 0.35 + dx, hy + hr * 0.45 + dy];
      P.p([a, t, m, b], c1); if (c2) { P.p([[hx - hr * 0.55, hy - hr * 0.2], [hx - hr * 2.0, hy - hr * 0.85 + dr], [hx - hr * 1.35, hy - hr * 0.1 + dr * 0.6], [hx - hr * 0.6, hy + hr * 0.2]], c2); P.l(a[0] - hr * 0.2, a[1], t[0] + hr * 0.3, t[1] + 0.4, 1.1, c3); } };
    { const k = hr >= 6.6 ? 2 : 1; frontEyes(G, hy - hr * 0.3, k, hx + hr * 0.4 - k - 0.6); }
    mk(P, 'ear', Object.assign(EAR(G), { z: -0.001, mirror: false })); ear(hr * 0.55, -hr * 0.2, 0.62, sk.dd); // the far ear, behind the crown
    mk(P, 'ear', EAR(G)); ear(0, 0, 1, sk.b, shade('#a85a48', -0.1), sk.h);
    if (o.earring) { P.px(hx - hr * 1.35, hy + dr * 0.7, C.goldL); P.px(hx - hr * 1.35, hy + 1 + dr * 0.7, C.gold); }
    mk(P, 'head'); P.e(hx + hr * 0.3, hy + hr * 0.55, hr * 0.98, hr * 0.62, ol); // the jaw's contour, clear of the chest
    P.se(hx, hy - hr * 0.05, hr * 1.06, hr * 0.98, sk.b);
    P.mus(hx + hr * 0.45, hy + hr * 0.5, hr * 0.8, hr * 0.46, 0.05, sk.b);
    P.p([[hx + hr * 0.42, hy - hr * 0.42], [hx + hr * 1.15, hy - hr * 0.2], [hx + hr * 1.85, hy + hr * 0.38], [hx + hr * 1.7, hy + hr * 0.62], [hx + hr * 1.15, hy + hr * 0.42], [hx + hr * 0.6, hy + hr * 0.3]], sk.b); // hooked nose
    P.l(hx + hr * 0.7, hy - hr * 0.22, hx + hr * 1.55, hy + hr * 0.2, 1.1, sk.h); P.l(hx + hr * 0.75, hy + hr * 0.32, hx + hr * 1.6, hy + hr * 0.6, 1, sk.d); P.px(hx + hr * 1.2, hy + hr * 0.36, sk.dd);
    const ex = hx + hr * 0.3, ey = hy - hr * 0.2;
    P.l(ex - hr * 0.5, ey - hr * 0.42 - 0.7, ex + hr * 0.5, ey - hr * 0.14 - 0.7, 1.1, sk.dd); P.l(ex - hr * 0.5, ey - hr * 0.7 - 0.9, ex + hr * 0.3, ey - hr * 0.42 - 0.9, 1, sk.h); // an angry brow, lit on top
    if (atk) { P.p([[hx + hr * 0.02, hy + hr * 0.5], [hx + hr * 1.15, hy + hr * 0.52], [hx + hr * 0.85, hy + hr * 1.12], [hx + hr * 0.15, hy + hr * 0.95]], '#5a1018'); for (const k of [0.25, 0.65, 1.0]) P.px(hx + hr * k, hy + hr * 0.55, C.white); P.px(hx + hr * 0.5, hy + hr * 0.92, C.white); }
    else { P.l(hx - hr * 0.1, hy + hr * 0.58, hx + hr * 1.05, hy + hr * 0.7, 1.1, sk.dd); fangs(P, hx + hr * 0.52, hy + hr * 0.7); }
    if (o.scar) P.l(hx + hr * 0.55, hy - hr * 0.75, hx + hr * 0.75, hy + hr * 0.05, 1.1, shade(sk.b, 0.5));
    { const k = hr >= 6.6 ? 2 : 1; G.eye = [hx + hr * 0.4 - k - 0.6, ey - 0.1, k]; } eye2(P, ...G.eye); // pupil a third of the way back from the face
  }
  function headOrc(G, o = {}) { // a low skull, a heavy brow, a broad nose and a great underbite with tusks
    const { P, hx, hy, hr, atk, sk } = G, ol = shade(sk.b, -0.62);
    { const k = hr >= 6.6 ? 2 : 1; frontEyes(G, hy - hr * 0.16, k, hx + hr * 0.4 - k - 0.6); }
    mk(P, 'ear', EAR(G)); P.p([[hx - hr * 0.45, hy - hr * 0.4], [hx - hr * 1.6, hy - hr * 0.95], [hx - hr * 1.15, hy - hr * 0.05], [hx - hr * 0.5, hy + hr * 0.3]], sk.d); P.l(hx - hr * 0.7, hy - hr * 0.45, hx - hr * 1.35, hy - hr * 0.8, 1, sk.l); P.px(hx - hr * 0.85, hy - hr * 0.2, sk.dd);
    mk(P, 'head'); P.e(hx + hr * 0.3, hy + hr * 0.55, hr * 1.12, hr * 0.78, ol); // the jaw's contour, clear of the chest
    P.se(hx, hy - hr * 0.12, hr * 1.02, hr * 0.94, sk.b);
    P.mus(hx + hr * 0.36, hy + hr * 0.58, hr * 0.98, hr * 0.58, 0, sk.b);
    P.p([[hx - hr * 0.15, hy - hr * 0.58], [hx + hr * 1.0, hy - hr * 0.42], [hx + hr * 1.12, hy - hr * 0.1], [hx - hr * 0.1, hy - hr * 0.26]], sk.d); P.l(hx - hr * 0.2, hy - hr * 0.62, hx + hr * 0.9, hy - hr * 0.46, 1.1, sk.h); // brow ridge, lit on top
    P.e(hx + hr * 1.05, hy + hr * 0.12, hr * 0.32, hr * 0.27, sk.l); P.px(hx + hr * 1.12, hy + hr * 0.3, sk.dd); // broad nose
    P.e(hx + hr * 0.42, hy + hr * 0.22, hr * 0.26, hr * 0.16, sk.l); // cheekbone
    if (atk) { P.p([[hx + hr * 0.05, hy + hr * 0.46], [hx + hr * 1.28, hy + hr * 0.44], [hx + hr * 1.08, hy + hr * 1.08], [hx + hr * 0.18, hy + hr * 1.0]], '#4a0e14'); P.l(hx + hr * 0.2, hy + hr * 0.5, hx + hr * 1.1, hy + hr * 0.5, 1, C.boneD); }
    else P.l(hx - hr * 0.02, hy + hr * 0.52, hx + hr * 1.26, hy + hr * 0.52, 1.1, sk.dd);
    if (o.scar) { P.l(hx + hr * 0.6, hy - hr * 0.95, hx + hr * 0.72, hy + hr * 0.12, 1.1, shade(sk.b, 0.5)); }
    if (o.paint) { P.r(Math.round(hx + hr * 0.32), Math.round(hy - hr * 0.02), Math.round(hr * 0.85), Math.max(1, Math.round(hr * 0.24)), o.paint); }
    const tl = o.bigTusks ? 0.78 : 0.56;
    for (const tx of [hx + hr * 0.42, hx + hr * 1.08]) { const X = Math.round(tx - hr * 0.16), w = Math.max(2, Math.round(hr * 0.32)), y1 = Math.round(hy + hr * 0.78), y0 = Math.round(hy + hr * (0.8 - tl)); P.r(X, y0 + 1, w, y1 - y0 - 1, C.bone); P.r(X, y0, 1, 1, C.bone); P.r(X + w - 1, y1 - 1, 1, 1, C.boneD); } // (whole pixels: a clean tusk, nothing smeared above its tip)
    { const k = hr >= 6.6 ? 2 : 1; G.eye = [hx + hr * 0.4 - k - 0.6, hy - hr * 0.16, k]; } eye2(P, ...G.eye); // pupil a third of the way back from the face
  }
  function headHob(G, o = {}) {
    const { P, hx, hy, hr, atk, sk } = G;
    { const k = hr >= 6 ? 2 : 1; frontEyes(G, hy - hr * 0.2, k, hx + hr * 0.33 - k - 0.6); }
    mk(P, 'ear', EAR(G)); P.p([[hx - hr * 0.4, hy - hr * 0.3], [hx - hr * 1.9, hy - hr * 0.85], [hx - hr * 0.5, hy + hr * 0.3]], sk.b);
    P.p([[hx - hr * 0.6, hy - hr * 0.15], [hx - hr * 1.5, hy - hr * 0.6], [hx - hr * 0.6, hy + hr * 0.12]], sk.d);
    mk(P, 'head'); P.se(hx, hy, hr, hr * 0.95, sk.b);
    P.se(hx + hr * 0.35, hy + hr * 0.45, hr * 0.85, hr * 0.52, sk.b, 0.8);
    P.e(hx + hr * 1.0, hy + hr * 0.1, hr * 0.36, hr * 0.34, '#6a7aa8'); // blue-tinged hobgoblin nose
    P.l(hx + hr * 0.05, hy - hr * 0.5, hx + hr * 0.8, hy - hr * 0.32, 1.1, sk.dd);
    { const k = hr >= 6 ? 2 : 1; G.eye = [hx + hr * 0.33 - k - 0.6, hy - hr * 0.2, k]; } eye2(P, ...G.eye); // pupil a third of the way back from the face
    if (atk) { P.p([[hx + hr * 0.15, hy + hr * 0.55], [hx + hr * 1.1, hy + hr * 0.5], [hx + hr * 0.9, hy + hr * 0.95]], '#4a0e14'); P.px(hx + hr * 0.4, hy + hr * 0.58, C.white); P.px(hx + hr * 0.8, hy + hr * 0.55, C.white); }
    else { P.l(hx + hr * 0.15, hy + hr * 0.62, hx + hr * 1.05, hy + hr * 0.6, 1.1, sk.dd); P.px(hx + hr * 0.5, hy + hr * 0.68, C.white); P.px(hx + hr * 0.85, hy + hr * 0.66, C.white); }
  }

  // ---------- the trunk: a side-on barrel (sloped shoulders, rounded back, chest forward, waist), used by bare hides and by
  // every garment over them, so cloth and plate follow the body ----------
  const trunkPts = (G, grow = 0, low = 0) => { const { cx, tTop, tH, hipY, tW, u, lean, sp } = G, a = lean * 0.45, z = lean * 0.8, m = grow, bel = sp && sp.belly ? 0.16 * tW : 0, h = tH || hipY - tTop;
    return [[cx - tW * 0.24 + a, tTop - 0.2 * u - m], [cx + tW * 0.28 + z, tTop - 0.1 * u - m], [cx + tW * 0.5 + z + m, tTop + 0.8 * u], [cx + tW * 0.57 + lean * 0.65 + bel * 0.6 + m, tTop + h * 0.42], [cx + tW * 0.5 + lean * 0.3 + bel + m, tTop + h * 0.72], [cx + tW * 0.42 + bel * 0.4 + m, hipY + low], [cx - tW * 0.42 - m, hipY + low],
      [cx - tW * 0.46 + lean * 0.1 - m, tTop + h * 0.7], [cx - tW * 0.58 + lean * 0.3 - m, tTop + h * 0.34], [cx - tW * 0.5 + a - m, tTop + 0.7 * u]]; };
  const shadeShape = (G, pts, col, metal) => { const { P, cx, tTop, hipY, tW, u, lean } = G, t = tones(col), h = hipY - tTop, off = (dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
    P.p(pts, shade(col, -0.42)); P.clipP(pts, () => { P.p(off(-tW * 0.07, -h * 0.05), t.d); P.p(off(-tW * 0.2, -h * 0.1), t.b);
      P.er(cx - tW * 0.2 + lean * 0.5, tTop + h * 0.3, tW * 0.26, h * 0.24, -0.2, t.l); if (metal) P.er(cx - tW * 0.24 + lean * 0.5, tTop + h * 0.22, tW * 0.13, h * 0.1, -0.2, t.h); }); };
  // ---------- reusable gear ----------
  const gear = {
    loin(G, col) { // a ragged kilt with folds
      const { P, cx, hipY, tW, u } = G, t = tones(col), pts = [[cx - tW * 0.5, hipY - 0.8 * u], [cx + tW * 0.5, hipY - 0.8 * u], [cx + tW * 0.56, hipY + 1.9 * u], [cx + tW * 0.34, hipY + 1.4 * u], [cx + tW * 0.14, hipY + 2.5 * u], [cx - tW * 0.1, hipY + 1.6 * u], [cx - tW * 0.3, hipY + 2.4 * u], [cx - tW * 0.54, hipY + 1.6 * u]];
      P.p(pts, t.b); P.clipP(pts, () => { P.p([[cx + tW * 0.22, hipY - u], [cx + tW * 0.7, hipY - u], [cx + tW * 0.7, hipY + 3 * u], [cx + tW * 0.3, hipY + 3 * u]], t.d); P.l(cx - tW * 0.04, hipY - 0.4 * u, cx - tW * 0.1, hipY + 2.4 * u, 1.1, t.d); P.l(cx - tW * 0.3, hipY - 0.4 * u, cx - tW * 0.34, hipY + 2 * u, 1.1, t.l); }); },
    belt(G, col, buckle) { const { P, cx, hipY, tW, u } = G, h = Math.max(2, 1.1 * u); P.r(cx - tW * 0.5, hipY - 1.2 * u, tW * 1.04, h, shade(col, -0.35)); P.r(cx - tW * 0.5, hipY - 1.2 * u, tW * 0.92, Math.max(1, h - 1), col); P.r(cx - tW * 0.42, hipY - 1.2 * u, tW * 0.34, 1, shade(col, 0.25));
      if (buckle) { P.r(cx + tW * 0.1, hipY - 1.4 * u, Math.max(2, 1.2 * u), Math.max(2, 1.4 * u), buckle); P.px(cx + tW * 0.1, hipY - 1.4 * u, shade(buckle, 0.45)); } },
    rags(G, col) { // torn tunic with a ragged hem, one shoulder strap, folds and a patch
      const { P, cx, tTop, hipY, tW, u, lean } = G, t = tones(col);
      const b = trunkPts(G, 0.2), pts = [...b.slice(0, 5), [cx + tW * 0.52, hipY + 1.1 * u], [cx + tW * 0.3, hipY + 0.5 * u], [cx + tW * 0.1, hipY + 1.6 * u], [cx - tW * 0.12, hipY + 0.6 * u], [cx - tW * 0.32, hipY + 1.4 * u], [cx - tW * 0.52, hipY + 0.6 * u], ...b.slice(7)];
      shadeShape(G, pts, col);
      P.l(cx + tW * 0.16 + lean * 0.5, tTop + 1.8 * u, cx + tW * 0.24, hipY + 0.4 * u, 1.1, t.d); P.l(cx - tW * 0.2 + lean * 0.3, tTop + 2.8 * u, cx - tW * 0.24, hipY + 0.6 * u, 1.1, t.d);
      P.l(cx - tW * 0.3 + lean * 0.5, tTop + 0.2 * u, cx + tW * 0.1 + lean * 0.7, tTop + 1.5 * u, 1.1, t.dd); P.px(cx + tW * 0.3, hipY - 0.8 * u, t.h); // the slack neckline
    },
    vest(G, col, studs) { // (studded) leather jerkin moulded to the body
      const { P, cx, tTop, hipY, tW, u, lean } = G, t = tones(col), h = hipY - tTop;
      shadeShape(G, trunkPts(G, 0.3, -0.2 * u), col);
      P.l(cx + tW * 0.24 + lean * 0.75, tTop + 0.2 * u, cx + tW * 0.2 + lean * 0.3, hipY - 0.6 * u, 1.1, t.dd); // the front seam
      P.l(cx - tW * 0.42 + lean * 0.2, hipY - 1.5 * u, cx + tW * 0.42, hipY - 1.4 * u, 1, t.dd); // stitched hem
      if (studs) for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) P.px(cx - tW * 0.36 + k * tW * 0.26 + lean * 0.6 * (1 - r / 3), tTop + (0.24 + r * 0.22) * h, k === 0 && r === 0 ? C.steelL : C.stud);
    },
    plate(G, col, trim) { // a moulded cuirass: chest and belly lames, a ridge, a glint and rivets
      const { P, cx, tTop, hipY, tW, u, lean } = G, t = tones(col), h = hipY - tTop;
      shadeShape(G, trunkPts(G, 0.5, -0.1 * u), col, true);
      const y1 = tTop + h * 0.54, y2 = tTop + h * 0.78;
      P.l(cx - tW * 0.5 + lean * 0.25, y1, cx + tW * 0.54 + lean * 0.5, y1 + 0.2 * u, 1.1, t.dd); P.l(cx - tW * 0.46 + lean * 0.2, y1 + 1, cx + tW * 0.1 + lean * 0.4, y1 + 1.1, 1, t.l);
      P.l(cx - tW * 0.46, y2, cx + tW * 0.48, y2 + 0.2 * u, 1, t.dd);
      P.l(cx + tW * 0.28 + lean * 0.7, tTop + 0.6 * u, cx + tW * 0.32 + lean * 0.5, y1 - 0.6, 1.1, t.l); // the breast ridge
      for (const k of [-0.36, 0.42]) P.px(cx + tW * k + lean * 0.6, tTop + 1.2 * u, trim || C.stud);
      if (trim) { P.l(cx - tW * 0.4 + lean * 0.45, tTop + 0.3 * u, cx + tW * 0.42 + lean * 0.8, tTop + 0.5 * u, 1.2, trim); }
    },
    pauldron(G, x, y, col, o = {}) {
      const { P, u } = G, r = (o.r || 1.7) * u;
      P.se(x, y, r * 1.1, r * 0.85, col);
      P.l(x - r * 0.9, y + r * 0.4, x + r * 0.9, y + r * 0.4, 1.1, shade(col, -0.4));
      if (o.spikes) for (let k = 0; k < o.spikes; k++) { const sx = x - r * 0.95 + k * r * 0.5, sy = y - r * (0.35 + k * 0.17); P.p([[sx - 0.45 * u, sy + 0.4 * u], [sx - 0.55 * u, sy - r * 0.62], [sx + 0.5 * u, sy]], o.spikeCol || C.steelL); }
      if (o.skull) { P.e(x, y - r * 0.1, r * 0.6, r * 0.55, C.bone); P.px(x - r * 0.2, y - r * 0.15, C.ink); P.px(x + r * 0.25, y - r * 0.15, C.ink); }
      if (o.trim) P.l(x - r, y - r * 0.2, x + r * 0.8, y - r * 0.55, 1.1, o.trim);
    },
    bracer(G, x1, y1, x2, y2, col, studs) { const { P, u } = G; P.l(x1 + (x2 - x1) * 0.35, y1 + (y2 - y1) * 0.35, x1 + (x2 - x1) * 0.78, y1 + (y2 - y1) * 0.78, 2.1 * u * G.b, col); if (studs) P.px(x1 + (x2 - x1) * 0.56, y1 + (y2 - y1) * 0.56 - 0.3 * u, C.stud); },
    cape(G, col) {
      const { P, cx, tTop, fy, tW, u, sw } = G, t = tones(col); mk(P, 'cape');
      const pts = [[cx - tW * 0.35, tTop + 0.6 * u], [cx + tW * 0.15, tTop + 0.6 * u], [cx - tW * 0.4 - 1 * u, fy - 1.2 * u], [cx - tW * 0.7 - 2.4 * u + sw * 0.6 * u, fy - 1.8 * u], [cx - tW * 0.95 - 2.8 * u + sw * u, fy - 3.4 * u]];
      P.p(pts, t.b); P.l(cx - tW * 0.4, tTop + 2 * u, cx - tW * 0.8 - 2 * u + sw * u, fy - 2.6 * u, 1.2, t.d);
    },
    fur(G, col) { // fur mantle across the shoulders
      const { P, cx, tTop, tW, u, lean } = G, t = tones(col);
      for (let k = 0; k < 6; k++) P.e(cx - tW * 0.55 + k * tW * 0.22 + lean * 0.5, tTop + 0.7 * u + (k % 2) * 0.4 * u, 1.3 * u, 1.1 * u, k % 2 ? t.b : t.l);
      P.e(cx - tW * 0.1 + lean * 0.5, tTop + 1.4 * u, tW * 0.55, 0.9 * u, t.d);
    },
    banner(G, col, sigil) { // trophy banner on a pole strapped to the back
      const { P, cx, tTop, tW, u, hy, hr, sw } = G, px0 = cx - tW * 0.45, top = hy - hr * 2.6 - 4 * u; mk(P, 'flat');
      P.l(px0, tTop + 3 * u, px0 - 0.5 * u, top, 1.4, C.woodD);
      const w = 4.2 * u, fl = sw * 0.6 * u;
      P.p([[px0 - 0.5 * u, top + 0.6 * u], [px0 - 0.5 * u - w, top + 0.4 * u + fl], [px0 - 0.5 * u - w + 0.8 * u, top + 3.2 * u + fl], [px0 - 0.5 * u - w, top + 6 * u + fl], [px0 - 0.5 * u, top + 6.2 * u]], col);
      if (sigil) { P.e(px0 - 0.5 * u - w * 0.5, top + 3.2 * u + fl * 0.5, 1.1 * u, 1 * u, sigil); P.px(px0 - 0.5 * u - w * 0.6, top + 3.1 * u + fl * 0.5, C.ink); P.px(px0 - 0.5 * u - w * 0.38, top + 3.1 * u + fl * 0.5, C.ink); }
      P.e(px0 - 0.5 * u, top - 0.4 * u, 0.8 * u, 0.8 * u, C.gold);
    },
    skulls(G, n) { const { P, cx, hipY, tW, u } = G; for (let k = 0; k < n; k++) { const x = cx - tW * 0.35 + k * tW * 0.3, y = hipY + 0.6 * u; P.e(x, y, 0.8 * u, 0.75 * u, C.bone); P.px(x - 0.3 * u, y - 0.1 * u, C.ink); P.px(x + 0.3 * u, y - 0.1 * u, C.ink); } },
    necklace(G, col) { const { P, cx, tTop, tW, u, lean } = G; for (let k = 0; k < 5; k++) P.px(cx - tW * 0.3 + k * tW * 0.15 + lean * 0.6, tTop + 1 * u + Math.abs(k - 2) * -0.25 * u + 0.6 * u, col); },
    paint(G, col) { const { P, cx, tTop, hipY, tW, u, lean } = G; P.l(cx - tW * 0.35 + lean * 0.5, tTop + 1.4 * u, cx + tW * 0.3 + lean * 0.7, tTop + 2.4 * u, 1.2, col); P.l(cx - tW * 0.3 + lean * 0.5, tTop + 2.8 * u, cx + tW * 0.32 + lean * 0.6, tTop + 3.8 * u, 1.2, col); },
  };

  // ---------- the humanoid rig ----------
  // sp: { H, build, headK, legK, armK, lean, species, skin, eye, grow, wa(atk,sw,def), backArm(atk,sw,def),
  //       legCol(T), boot(T), torso(G), back(G), head(G) , headGear(G), front(G), armGear(G, side, sx,sy,ex,ey,hx,hy),
  //       weapon(T), weapon2(T), face }
  function hobShield(G, x, y) { const { P, u, T } = G; mk(P, 'shieldF', G.pose.block ? { z: -0.2, t: 1.6 } : { zp: G.dF || 0 });
    if (T === 1) { P.e(x, y, 2.6 * u + 1, 2.8 * u + 1, '#1c1418'); P.se(x, y, 2.6 * u, 2.8 * u, C.wood); P.e(x, y, 2.6 * u, 2.8 * u, C.wood); P.clipE(x, y, 2.6 * u, 2.8 * u, () => { P.l(x - 3 * u, y - u, x + 3 * u, y - u, 1.1, C.woodD); P.l(x - 3 * u, y + u, x + 3 * u, y + u, 1.1, C.woodD); }); P.e(x, y, 0.9 * u, 0.9 * u, C.iron); return; }
    const w = (T >= 3 ? 3.2 : 2.8) * u, h = (T >= 3 ? 5.4 : 4.4) * u, col = T >= 3 ? '#a82a24' : '#8a2a24';
    P.r(x - w - 1, y - h * 0.55 - 1, w * 2 + 2, h + 2, '#1c1418');
    P.r(x - w, y - h * 0.55, w * 2, h, T >= 3 ? C.gold : C.ironD); P.r(x - w + 1, y - h * 0.55 + 1, w * 2 - 2, h - 2, col);
    P.r(x - 0.5 * u, y - h * 0.5, u, h * 0.95, T >= 3 ? C.gold : C.iron); P.r(x - w + 1, y - 0.5 * u, w * 2 - 2, u, T >= 3 ? C.gold : C.iron);
    P.e(x, y, 1 * u, 1 * u, T >= 3 ? C.goldL : C.steel); }
  function figure(sp, pose) {
    const T = pose.tier || 1, atk = pose.atk || 0, thr = pose.throw || 0; // thr: a throw, 1 cocked back, 2 let fly (battle.js throwAct)
    const H = Math.round(sp.H * (sp.upK || (sp.species === 'gob' ? 1.16 : 1.12)) * (1 + (T - 1) * (sp.grow || 0))), u = H / 16, b = (sp.build || 1) * (1 + (T - 1) * (sp.bulk || 0));
    const W = Math.ceil(H * 2.9), HC = Math.ceil(H * 2.15);
    const S = surf(W, HC), P = S.P; P.rusty = !!sp.rusty;
    const cx = Math.round(W * 0.42), fy = Math.round(H * 1.95);
    const ph = pose.walk || 0, sw = thr ? (thr === 2 ? 0.95 : 0.7) : atk ? 0 : Math.sin(ph * Math.PI / 2), bob = atk || thr ? 0 : Math.abs(Math.cos(ph * Math.PI / 2)) * 0.5 * u;
    const legL = 5 * u * (sp.legK || 1), GA = G.Gait && G.Gait.two(pose, { A: 0.74 * legL, up: 1.9 * u, leg: legL, bob: 0.9 * u, n: -0.1 * u, f: 0.5 * u, L: 1.85 * u * b * (sp.legW || 1) * 1.9 + 0.8, fc: 0.85 * u, kind: sp.boot && sp.boot(T) ? 'boot' : 'bare' }), hipY = fy - legL - (GA ? GA.bob - 0.35 * u : bob) + (atk === 2 || thr ? 0.5 * u : 0); // (GA: walking, js/gait.js: feet planted, the knees solved)
    const tH = 5.4 * u * (sp.torsoK || 1), tW = 5 * u * b;
    const blk = pose.block || 0, lean = (sp.lean || 0) * u + (blk ? -0.4 * u * blk : thr ? (thr === 1 ? -0.6 * u : 1.3 * u) : atk === 2 ? 0.9 * u : atk === 1 ? -0.5 * u : 0);
    const tTop = hipY - tH;
    const hr = 2.3 * u * (sp.headK || 1) * (sp.species === 'gob' ? 1.04 : 1.16);
    const hx = cx + (sp.species === 'gob' ? 0.8 : 1.3) * u + lean * 1.2 + (sp.headDX || 0) * u, hy = tTop - hr * (sp.species === 'gob' ? 0.82 : 0.8) + (sp.headDY || 0) * u;
    const sk = tones(sp.skin);
    const shY = tTop + 1.45 * u, bsx = cx + tW * 0.3 + lean * 0.75, fsx = cx - tW * 0.17 + lean * 0.5; // (seen a little from the front: the near shoulder sits back on the trunk, the far one at its front edge, behind it)
    const Gx = { P, u, b, T, pose, atk, sw, cx, fy, hipY, tTop, tH, tW, hx, hy, hr, sk, lean, shY, W, H, sp };
    // weapon + arm angles
    let wa = atk === 1 ? -2.35 : atk === 2 ? 0.55 : -0.85 + sw * 0.22;
    if (sp.wa) wa = sp.wa(atk, sw, wa, T); else if (!atk && sp.weapon && /greataxe/.test(sp.weapon(T) || '')) wa = -0.68 + sw * 0.16; // (a big head, carried clear of the face)
    if (blk) wa = blk === 2 ? -2.1 : -1.6; // blocking: blade lifted clear, behind the shield
    const wName = sp.weapon && sp.weapon(T), pole = /spear|lance|pike|pitchfork|trident|javelin|halberd|glaive/.test(wName || '');
    if (thr === 1) wa = pole ? -0.18 : -2.75; // cocked behind the head: a spear held level over the shoulder, anything else laid back
    const armL = 6 * u * (sp.armK || 1), aw = 1.9 * u * b * (sp.armW || 1);
    const armA = thr === 2 ? 0 : atk === 2 ? Math.min(/totem/.test(wName || '') ? 0.15 : 0.55, wa + 1.25) : atk === 1 && !thr && /totem/.test(wName || '') ? Math.max(-0.42, wa + 1.25) : wa + 1.25; // (a staff is thrust up ahead of the face, never across it)
    // a near arm that would swing up across the face goes up past the back of the head instead, the hand behind the crown (raised)
    const raised = thr === 1 || (!thr && (atk === 1 || blk) && !!wName && !/bow|totem/.test(wName) && Math.sin(armA + 0.4) * 0.5 + Math.sin(armA - 0.3) * 0.52 < -0.28), both = wName === 'bigbomb', reach = raised && !thr ? (sp.species === 'gob' ? 1.4 : wName === 'mallet' ? 1.35 : 1) : atk === 1 && !thr && /totem/.test(wName || '') ? 1.2 : thr === 2 ? 1.12 : thr === 1 && pole ? 1.25 : 1; // (reach: over a big crown, so the fist and a short blade still show)
    const eA = thr === 1 ? (pole ? -2.1 : -2.75) : raised ? (both ? -1.75 : -2.2) : armA + 0.4, hA = thr === 1 ? (pole ? -1.5 : -1.75) : raised ? (both ? -1.45 : -1.5) : armA - 0.3; // (a throw: elbow back at shoulder height, hand up behind the head; then whipped through to the front)
    let ex = fsx + Math.cos(eA) * armL * 0.5 * reach, ey = shY + Math.sin(eA) * armL * 0.5 * reach;
    let hxf = ex + Math.cos(hA) * armL * 0.52 * reach, hyf = ey + Math.sin(hA) * armL * 0.52 * reach;
    let bA = atk === 1 ? 0.6 : atk === 2 ? 1.95 : Math.PI / 2 - 0.4 - sw * 0.55;
    if (sp.backArm) bA = sp.backArm(atk, sw, bA, T, pose);
    if (thr) bA = thr === 1 ? -0.5 : 2.35; // the other arm points the way, then swings back as the body turns through
    let bex = bsx + Math.cos(bA + 0.25) * armL * 0.5, bey = shY + Math.sin(bA + 0.25) * armL * 0.5;
    let bhx = bex + Math.cos(bA - 0.2) * armL * 0.5, bhy = bey + Math.sin(bA - 0.2) * armL * 0.5;
    // a chop or a lowered weapon never sinks into the ground: tilt it up until it clears the foot line
    let wd = wa; if (wName && !pose.unarmed && thr !== 2 && Math.sin(wd) > 0.05) {
      const sinks = (aa) => { const T2 = surf(W, HC); WEAP[wName](T2.P, hxf, hyf, aa, u, T, { swing: atk === 1 }); const y0 = Math.max(0, fy - 1), d = T2.g.getImageData(0, y0, W, HC - y0).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) return true; return false; };
      for (let n = 0; n < 14 && sinks(wd); n++) wd += Math.cos(wd) >= 0 ? -0.08 : 0.08; }
    if (/greataxe/.test(wName || '') && !pose.unarmed && !thr) { // two hands on the haft: the far one higher up it
      bhx = hxf + Math.cos(wd) * 2.7 * u; bhy = hyf + Math.sin(wd) * 2.7 * u; const dx = bhx - bsx, dy = bhy - shY, d = Math.hypot(dx, dy) || 1, m = Math.min(d, armL * 1.1), h = Math.sqrt(Math.max(0, armL * armL * 0.25 - m * m * 0.25));
      bhx = bsx + dx / d * m; bhy = shY + dy / d * m; bex = (bsx + bhx) / 2 - dy / d * h * Math.sign(dx || 1); bey = (shY + bhy) / 2 + Math.abs(dx) / d * h; }
    const bowy = wName === 'bow' && !pose.unarmed; if (bowy) { // the bow held out in the far hand, the near one at the string (drawn back to the chest; let go, it stays there)
      const pull = atk ? 4 * u : 1.9 * u; hxf = bhx + 0.5 * u - Math.cos(wd) * pull; hyf = bhy - Math.sin(wd) * pull; const dx = hxf - fsx, dy = hyf - shY, d = Math.hypot(dx, dy) || 1, m = Math.min(d, armL * 0.98), h = Math.sqrt(Math.max(0, armL * armL * 0.25 - m * m * 0.25));
      hxf = fsx + dx / d * m; hyf = shY + dy / d * m; ex = (fsx + hxf) / 2 - dy / d * h; ey = (shY + hyf) / 2 + dx / d * h; }
    Object.assign(Gx, { hand: [hxf, hyf], bhand: [bhx, bhy], wa, bA });
    const armCol = (side) => (sp.sleeve ? sp.sleeve(T, side) : null) || (side === 'back' ? sk.d : sk.b);

    const lc = (sp.legCol && sp.legCol(T)) || sk.b, trunk = (P, Gx) => {
      // torso: hips, then one shaded barrel, then the chest and belly where the hide is bare
      const tc = sp.torsoCol ? sp.torsoCol(T) : sk.b, tt = tones(tc);
      P.mus(cx - tW * 0.02, hipY, tW * 0.47, 1.3 * u, 0, lc);
      shadeShape(Gx, trunkPts(Gx), tc);
      if (sp.belly) P.mus(cx + tW * 0.17 + lean * 0.3, hipY - tH * 0.34, tW * 0.5, tH * 0.38, 0, tc);
      if (!sp.torsoCol) { // collar line, chest and (on the muscled) the belly blocks
        const py = tTop + tH * 0.3;
        P.er(cx + tW * 0.24 + lean * 0.65, py, tW * 0.27, tH * 0.17, 0.2, tt.d); P.er(cx + tW * 0.22 + lean * 0.65, py - 0.35 * u, tW * 0.25, tH * 0.14, 0.2, tt.l); // the near breast over its shadow
        if (sp.muscles) { P.er(cx - tW * 0.24 + lean * 0.45, py + 0.5 * u, tW * 0.22, tH * 0.2, -0.3, tt.b); // lats
          for (let k = 0; k < 3; k++) { const yy = tTop + tH * (0.52 + k * 0.15); P.l(cx + tW * 0.08 + lean * 0.4, yy, cx + tW * 0.4 + lean * 0.4, yy + 0.1 * u, 1, tt.d); P.px(cx + tW * 0.2 + lean * 0.4, yy + 1, tt.l); }
          P.l(cx + tW * 0.27 + lean * 0.4, tTop + tH * 0.46, cx + tW * 0.26, hipY - 0.8 * u, 1, tt.d); } }
      if (sp.torso) sp.torso(Gx);
    };
    frontOf(P, tW * 0.54, (P2) => trunk(P2, Object.assign({}, Gx, { P: P2 })));
    // (turned: the arms hang a little out from the shoulders, so each hand and what it holds sits that much further out)
    const two = w2h.test(wName || ''), oF = { out: two ? 0 : 0.4, root: [bsx, shY] }, oN = { out: two || raised ? 0 : 0.4, root: [fsx, shY] }, dF = oF.out * Math.hypot(bhx - bsx, bhy - shY), dN = (oN.out || 0) * Math.hypot(hxf - fsx, hyf - shY); Gx.dF = dF;
    // back to front: the far arm and what it holds, the far leg, what hangs on the back, the near leg, the trunk, the head, and the near arm over everything
    mk(P, 'armF', oF);
    // back arm (+ off-hand weapon): shaded masses like the big beasts, the far side a step darker
    const bc = armCol('back'), QC = Math.min(1, 0.62 * u), arm = (x1, y1, x2, y2, x3, y3, col, q) => { const r = aw * 0.56;
      P.seg(x1, y1, x2, y2, r * 1.08, r * 0.86, col, q); P.seg(x2, y2, x3, y3, r * 1.04, r * 0.72, col, q);
      const a1 = Math.atan2(y2 - y1, x2 - x1); P.mus(x1 + (x2 - x1) * 0.12, y1 + (y2 - y1) * 0.12, r * 1.3, r * 1.16, a1, col, q * 0.8); }, // the shoulder cap over the upper arm
      fist = (x, y, col, q) => { const r = aw * (sp.species === 'gob' ? 0.58 : 0.5); P.mus(x, y, r * 1.12, r, 0, col, q); if (r > 1.5) { P.l(x + r * 0.35, y - r * 0.15, x + r * 0.95, y - r * 0.15, 1, shade(col, -0.45)); P.l(x + r * 0.25, y + r * 0.45, x + r * 0.8, y + r * 0.45, 1, shade(col, -0.45)); } };
    arm(bsx, shY, bex, bey, bhx, bhy, shade(bc, -0.1), 0);
    if (sp.armGear) sp.armGear(Gx, 'back', bsx, shY, bex, bey, bhx, bhy);
    mk(P, 'armF', { zp: dF }); fist(bhx, bhy, sk.d, 0);
    if (sp.backHold) { mk(P, 'glow', { z: -0.95, zp: dF }); sp.backHold(Gx); }
    if (bowy) { mk(P, 'weaponF', Object.assign({ zp: dF }, WP.bow)); WEAP.bow(P, bhx, bhy, wd, u, T, { swing: atk === 1 }); }
    const w2 = sp.weapon2 && sp.weapon2(T);
    if (w2 && !pose.unarmed) { // the off-hand weapon keeps clear of the ground too
      let wd2 = bA - 1.25 + (atk ? 0 : -0.2);
      const sinks2 = (aa) => { const T2 = surf(W, HC); WEAP[w2](T2.P, bhx, bhy, aa, u, T, {}); const y0 = Math.max(0, fy - 1), d = T2.g.getImageData(0, y0, W, HC - y0).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) return true; return false; };
      if (Math.sin(wd2) > 0.05) for (let n = 0; n < 14 && sinks2(wd2); n++) wd2 += Math.cos(wd2) >= 0 ? -0.08 : 0.08;
      mk(P, 'weaponF', Object.assign({ zp: dF }, WP[w2])); WEAP[w2](P, bhx, bhy, wd2, u, T, {});
    }
    // legs: a braced stance, near leg forward, knees bent, each its own shape
    const lw = 1.85 * u * b * (sp.legW || 1), boot = sp.boot && sp.boot(T);
    const legPts = (front) => { const s0 = front ? 1 : -1, off = s0 * (sw * 1.8 + 1.75) * u * Math.min(1.15, 0.5 + b * 0.5), hx0 = cx + s0 * tW * 0.23, fx = cx + off * 1.1 - 0.35 * u, fyy = fy - 0.7 * u;
      if (GA) { const F = front ? GA.n : GA.f, x = cx + (front ? -0.1 : 0.5) * u + F.x, h1 = cx + s0 * tW * 0.16, [ax, ay] = G.Gait.ankle(F, x, fyy + F.y, x + 1.7 * u, x - 0.5 * u, fy + F.y), l = legL * 0.53; return [[h1, hipY - 0.2 * u], G.Gait.knee(h1, hipY - 0.2 * u, ax, ay, l, l * 0.94, 1), [ax, ay], F, x]; }
      return [[hx0, hipY - 0.2 * u], [(hx0 + fx) / 2 + 1.0 * u, hipY + legL * 0.46], [fx, fyy]]; };
    const leg = (front) => {
      const [[hx0, hy0], [kx, ky], [ax0, ay0], F, x0] = legPts(front), fx = F ? x0 : ax0, fyy = F ? fy - 0.7 * u + F.y : ay0, gy = F ? fy + F.y : fy, col = front ? lc : shade(lc, -0.24), q = front ? QC : 0, r = lw * 0.6;
      P.seg(hx0, hy0, kx, ky, r * 1.25, r * 0.94, col, q); P.seg(kx, ky, F ? ax0 : fx, (F ? ay0 : fyy) - 0.2 * u, r * 0.96, r * 0.7, col, q);
      if (front) P.er(kx + r * 0.1, ky - r * 0.2, r * 0.5, r * 0.42, 0, shade(col, 0.2)); // kneecap
      if (boot) { const bc2 = front ? boot : shade(boot, -0.24), top = Math.max(ky + 0.5 * u, fyy - 1.7 * u);
        if (F) { const s = Math.min(1, 1.7 * u / Math.max(1, Math.hypot(kx - ax0, ky - ay0))), tx = ax0 + (kx - ax0) * s, ty = ay0 + (ky - ay0) * s; P.seg(tx, ty, ax0, ay0, r * 0.88, r * 0.78, bc2, q * 0.8); G.Gait.foot(S.g, F, fx + 1.7 * u, fx - 0.5 * u, gy, () => { P.mus(fx + 0.75 * u, gy - 0.72 * u, lw * 0.82, 0.9 * u, 0, bc2, q * 0.6); P.l(fx - lw * 0.2, gy - 0.1, fx + lw * 0.9, gy - 0.1, 1, shade(bc2, -0.45)); }); P.l(tx - r * 0.8, ty, tx + r * 0.75, ty + 0.1 * u, 1.2, shade(bc2, 0.3)); return void (sp.legGear && sp.legGear(Gx, kx, ky, ax0, ay0, front)); }
        P.seg(fx - 0.1 * u, top, fx, fyy, r * 0.88, r * 0.78, bc2, q * 0.8); P.mus(fx + 0.75 * u, fy - 0.72 * u, lw * 0.82, 0.9 * u, 0, bc2, q * 0.6);
        P.l(fx - r * 0.85, top - 0.1 * u, fx + r * 0.7, top + 0.1 * u, 1.2, shade(bc2, 0.3)); P.l(fx - lw * 0.2, fy - 0.1, fx + lw * 0.9, fy - 0.1, 1, shade(bc2, -0.45)); }
      else G.Gait.foot(S.g, F, fx + 1.7 * u, fx - 0.5 * u, gy, () => { P.mus(fx + 0.8 * u, gy - 0.62 * u, lw * 0.95, 0.85 * u, 0, col, q * 0.6); for (const k of [0.55, 1.0]) P.px(fx + 0.6 * u + lw * k, gy - 0.8, front ? '#e8dcc0' : '#a89c84'); }); // toenails
      if (sp.legGear) sp.legGear(Gx, kx, ky, fx, fyy, front);
    };
    mk(P, 'legF'); leg(false);
    if (sp.back) { mk(P, 'saddle'); sp.back(Gx); }
    mk(P, 'legN'); leg(true);
    mk(P, 'torso');
    trunk(P, Gx);
    // the neck sinks into the shoulders; a contour under the jaw keeps the head clear of the chest
    mk(P, 'neck'); P.seg(cx + lean * 0.7 + 0.1 * u, tTop + 0.5 * u, (cx + hx) / 2 + lean * 0.4, hy + hr * 0.5, 1.15 * u * Math.min(1.3, b), 1.0 * u * Math.min(1.3, b), sk.d);
    // head
    const drawHead = () => { (sp.species === 'orc' ? headOrc : sp.species === 'hob' ? headHob : headGob)(Gx, sp.face ? sp.face(T) : {});
      if (sp.headGear) { sp.headGear(Gx); if (Gx.eye && !(sp.masked && sp.masked(T))) eye2(P, ...Gx.eye); } }; // helms and caps: the eye still shows (masks keep their own)
    drawHead();
    if (sp.front) { mk(P, 'saddle'); sp.front(Gx); }
    mk(P, 'armN', oN);
    // front arm + weapon
    const fc = armCol('front');
    arm(fsx, shY, ex, ey, hxf, hyf, fc, QC);
    if (sp.armGear) sp.armGear(Gx, 'front', fsx, shY, ex, ey, hxf, hyf);
    const wpn = wName;
    if (wpn && !bowy && !pose.unarmed && thr !== 2) { // (let fly: the hand is empty)
      mk(P, 'weaponN', Object.assign({ zp: dN }, WP[wpn])); WEAP[wpn](P, hxf, hyf, wd, u, T, { swing: atk === 1 }); Gx.wd = wd;
    }
    mk(P, 'armN', { zp: dN }); fist(hxf, hyf, sk.b, QC * 0.8);
    if (sp.after) { mk(P, 'glow', { z: 0.95 }); sp.after(Gx); }
    const c = finishS(S, (sp.seed || 5) + (pose.walk || 0) * 3 + T * 11 + atk * 17);
    // where the body bends, for the ragdoll (js/ragdoll.js): relative to the feet anchor
    const rl = (x, y) => [x - cx, y - fy], legJ = (front) => legPts(front).slice(0, 3).map(([x, y]) => rl(x, y));
    const [jhB, jkB, jfB] = legJ(false), [jhF, jkF, jfF] = legJ(true);
    const joints = { neck: rl((cx + hx) / 2, tTop + 0.3 * u), pelvis: rl(cx, hipY), head: rl(hx, hy), hr, tw: tW * 0.48, aw: aw * 0.48, lw: lw * 0.48,
      shF: rl(fsx, shY), elF: rl(ex, ey), haF: rl(hxf, hyf), shB: rl(bsx, shY), elB: rl(bex, bey), haB: rl(bhx, bhy),
      hipF: jhF, knF: jkF, ftF: jfF, hipB: jhB, knB: jkB, ftB: jfB };
    if (Gx.wd != null) joints.wpn = { at: rl(hxf, hyf), dir: [Math.cos(Gx.wd), Math.sin(Gx.wd)], w: 0.7 * u }; if (bowy) joints.wpnB = { at: rl(bhx, bhy), dir: [Math.cos(wd), Math.sin(wd)], w: 0.7 * u };
    if (Gx.horns) joints.headX = Gx.horns.map(([x0, y0, x1, y1, w]) => [...rl(x0, y0), ...rl(x1, y1), w]);
    return { c, ax: cx, ay: fy, h: fy - (hy - hr), face: { x: hx + hr * 0.25, y: hy + hr * 0.1, r: hr * 1.25 }, hand: bowy ? [bhx - cx, bhy - fy] : [hxf - cx, hyf - fy], joints };
  }

  // ---------- head-gear helpers ----------
  const helm = {
    pot(G) { const { P, hx, hy, hr, u } = G; P.se(hx - hr * 0.05, hy - hr * 0.55, hr * 1.12, hr * 0.62, C.rust); P.r(hx - hr * 1.15, hy - hr * 0.35, hr * 2.3, Math.max(1, u * 0.6), C.rustD); P.px(hx + hr * 0.4, hy - hr * 0.8, '#b08c6a'); },
    horned(G, horn = C.bone) { const { P, hx, hy, hr, u } = G;
      G.horns = [[hx - hr * 0.6, hy - hr * 0.7, hx - hr * 1.5, hy - hr * 1.9, 1.4 * u], [hx + hr * 0.4, hy - hr * 0.8, hx + hr * 0.9, hy - hr * 2, 1.4 * u]]; // (for the ragdoll: they fall with the head, not with a banner beside them)
      mk(P, 'horn', { z: -0.001, zp: hr * 0.4, mirror: false, out: G.still ? 0 : 0.55, root: [hx - hr * 0.6, hy - hr * 0.7] }); P.l(hx - hr * 0.6, hy - hr * 0.7, hx - hr * 1.5, hy - hr * 1.9, 1.6 * u, horn);
      mk(P, 'horn', { z: 0.001, zp: hr * 0.4, mirror: false, out: G.still ? 0 : 0.55, root: [hx + hr * 0.4, hy - hr * 0.8] }); P.l(hx + hr * 0.4, hy - hr * 0.8, hx + hr * 0.9, hy - hr * 2.0, 1.5 * u, horn);
      mk(P, 'hat', { zs: 1.7 });
      P.se(hx, hy - hr * 0.5, hr * 1.12, hr * 0.68, C.iron); P.r(hx - hr * 1.12, hy - hr * 0.3, hr * 2.25, Math.max(1, u * 0.6), C.ironD);
      P.r(hx + hr * 0.55, hy - hr * 0.35, Math.max(1, u * 0.6), hr * 0.85, C.ironD); },
    cap(G, col) { const { P, hx, hy, hr, u } = G; P.se(hx - hr * 0.1, hy - hr * 0.58, hr * 1.0, hr * 0.5, col); P.r(hx + hr * 0.2, hy - hr * 0.45, hr * 1.0, Math.max(1, u * 0.5), shade(col, -0.3)); },
    hood(G, col, mask, open) { const { P, hx, hy, hr, u } = G;
      if (open) { // an open cowl: covers the crown and the back of the head but leaves the face in view
        P.p([[hx - hr * 1.35, hy - hr * 0.1], [hx - hr * 0.35, hy + hr * 0.25], [hx - hr * 0.95, hy + hr * 1.25]], shade(col, -0.22));
        P.se(hx - hr * 0.5, hy - hr * 0.4, hr * 1.0, hr * 0.98, col);
        P.p([[hx - hr * 0.3, hy - hr * 1.28], [hx + hr * 0.75, hy - hr * 0.95], [hx + hr * 1.05, hy - hr * 0.5], [hx + hr * 0.1, hy - hr * 0.55], [hx - hr * 0.5, hy - hr * 0.5]], col);
        P.l(hx + hr * 0.1, hy - hr * 0.5, hx + hr * 1.0, hy - hr * 0.52, 1, shade(col, -0.45));
        P.px(hx - hr * 0.2, hy - hr * 1.05, shade(col, 0.35)); return; }
      P.se(hx - hr * 0.25, hy - hr * 0.2, hr * 1.25, hr * 1.12, col); P.e(hx + hr * 0.5, hy + hr * 0.15, hr * 0.7, hr * 0.7, '#140e14');
      if (mask) P.r(hx + hr * 0.1, hy + hr * 0.3, hr * 1.1, hr * 0.55, mask); },
    topknot(G, col) { const { P, hx, hy, hr, u } = G; P.e(hx - hr * 0.35, hy - hr * 1.0, hr * 0.45, hr * 0.45, col); P.l(hx - hr * 0.5, hy - hr * 1.2, hx - hr * 1.3, hy - hr * 0.4, 1.3 * u, col); },
    mohawk(G, col, tall) { const { P, hx, hy, hr } = G, n = 5; // a swept crest: jagged tufts along the crown, falling down the nape
      for (let k = 0; k < n; k++) { const a = -0.95 - k * 0.42, bx = hx + Math.cos(a) * hr * 0.92, by = hy - hr * 0.1 + Math.sin(a) * hr * 0.92, L = hr * (tall ? 1.05 : 0.8) * (k === 0 ? 0.65 : 1), t = [bx + Math.cos(a - 0.5) * L, by + Math.sin(a - 0.5) * L], n2 = [-Math.sin(a) * hr * 0.32, Math.cos(a) * hr * 0.32];
        P.p([[bx - n2[0], by - n2[1]], t, [bx + n2[0], by + n2[1]]], k % 2 ? shade(col, -0.25) : col); P.l(bx, by, (bx + t[0]) / 2, (by + t[1]) / 2, 1, shade(col, 0.35)); } },
    crown(G, T) { const { P, hx, hy, hr, u } = G, y = hy - hr * 0.75, w = hr * (T >= 3 ? 1.25 : 1.05), hgt = hr * (T >= 3 ? 1.3 : T >= 2 ? 0.95 : 0.7), col = T >= 2 ? C.gold : C.iron;
      P.r(hx - w, y - u * 0.2, w * 2, Math.max(2, u), T >= 2 ? C.goldD : C.ironD);
      for (let k = 0; k < (T >= 3 ? 5 : 4); k++) { const x = hx - w + (k + 0.5) * (2 * w / (T >= 3 ? 5 : 4)); mk(P, 'horn', { z: 0, zp: Math.sqrt(Math.max(0, w * w - (x - hx) * (x - hx))) }); P.p([[x - u * 0.55, y], [x, y - hgt + (k % 2) * u * 0.5], [x + u * 0.55, y]], col); if (T >= 2) P.px(x, y - hgt + (k % 2) * u * 0.5, C.goldL); }
      mk(P, 'hat', { zs: 2 }); if (T >= 2) P.e(hx + hr * 0.1, y + u * 0.3, u * 0.7, u * 0.6, T >= 3 ? '#e02040' : '#3a6aff');
      if (T >= 3) { P.e(hx - w * 0.6, y + u * 0.3, u * 0.45, u * 0.45, '#40c060'); P.e(hx + w * 0.7, y + u * 0.3, u * 0.45, u * 0.45, '#40c060'); } },
    feathers(G, T) { const { P, hx, hy, hr, u } = G, n = T >= 3 ? 7 : 4, cols = ['#d83a2a', '#f0c038', '#3a8ad8', '#f4f0e0']; mk(P, 'horn', { z: 0, zp: 0.5, out: 0.55, root: [hx - hr * 0.2, hy - hr * 0.6] });
      for (let k = 0; k < n; k++) { const a = -2.6 + k * (1.5 / (n - 1)), len = hr * (T >= 3 ? 2.3 : 1.8); P.l(hx - hr * 0.2, hy - hr * 0.6, hx - hr * 0.2 + Math.cos(a) * len, hy - hr * 0.6 + Math.sin(a) * len, 1.5 * u, cols[k % 4]); }
      mk(P, 'hat', { zs: 2 }); P.r(hx - hr * 1.0, hy - hr * 0.75, hr * 2.0, Math.max(1.5, u * 0.8), T >= 3 ? C.gold : C.leather); },
  };
  const studVestOrPlate = (G, T, cols) => (T >= 3 ? gear.plate(G, cols[2] || C.steel, cols[3]) : T >= 2 ? gear.vest(G, cols[1] || C.leather, true) : null);

  const SPECS = {
    // ===== GOBLIN STABBERS: rags + bone shank → studded leather, pot helm, iron dagger → scrap plate, horned helm, dual daggers =====
    goblin: { H: 18, headK: 1.38, legK: 0.82, build: 0.88, species: 'gob', skin: '#72b03c', lean: 0.5, seed: 21,
      face: (T) => ({ eye: T >= 3 ? '#ff7a30' : '#ffe24a', earring: T >= 2, scar: T >= 3 }),
      legCol: (T) => (T >= 2 ? '#5a4632' : null), boot: (T) => (T >= 3 ? C.ironD : T >= 2 ? C.leatherD : null),
      torso(G) { const T = G.T;
        if (T === 1) { gear.rags(G, '#7a5a34'); gear.belt(G, C.rope); }
        else if (T === 2) { gear.loin(G, '#6a4a2c'); gear.vest(G, C.leather, true); gear.belt(G, C.leatherD, C.iron); }
        else { gear.loin(G, '#5a3a20'); gear.plate(G, '#8c8a84'); G.P.r(G.cx - G.tW * 0.3, G.tTop + 2.4 * G.u, G.tW * 0.35, 1.6 * G.u, C.rust); G.P.px(G.cx - G.tW * 0.25, G.tTop + 2.8 * G.u, C.stud); gear.belt(G, C.leatherD, C.gold); gear.skulls(G, 1); } },
      headGear(G) { if (G.T === 2) helm.pot(G); if (G.T >= 3) helm.horned(G); },
      armGear(G, side, sx, sy, ex, ey, hx, hy) { if (G.T >= 2) gear.bracer(G, ex, ey, hx, hy, C.leatherD, G.T >= 3); if (G.T >= 3 && side === 'front') gear.pauldron(G, sx, sy, C.iron, { spikes: 2, r: 1.4 }); },
      weapon: () => 'shank', weapon2: (T) => (T >= 3 ? 'shank' : null) },

    // ===== GOBLIN SLINGERS: rags + cap → hooded jerkin, rock pouch → studded leather, feathered band, bandolier, iron shot =====
    goblin_sling: { H: 18, headK: 1.38, legK: 0.82, build: 0.86, species: 'gob', skin: '#80bc48', lean: 0.3, seed: 33,
      face: (T) => ({ eye: '#ffe24a', droop: 0.15 }),
      legCol: (T) => (T >= 2 ? '#4a3a2a' : null), boot: (T) => (T >= 2 ? C.leatherD : null),
      wa: (atk, sw, d) => (atk === 1 ? -1.7 : atk === 2 ? -0.15 : -0.6 + sw * 0.15),
      back(G) { if (G.T >= 2) { const { P, cx, tTop, tW, u } = G; P.se(cx - tW * 0.55, tTop + 3.6 * u, 1.5 * u, 1.8 * u, C.leatherD); } },
      torso(G) { const T = G.T;
        if (T === 1) { gear.rags(G, '#8a6a3c'); gear.belt(G, C.rope); }
        else { gear.loin(G, '#5a4a2c'); gear.vest(G, T >= 3 ? '#6a4628' : '#7a5a30', T >= 3); gear.belt(G, C.leatherD, T >= 3 ? C.iron : null);
          const { P, cx, hipY, tW, u } = G; P.se(cx + tW * 0.38, hipY - 0.2 * u, 1.1 * u, 1.1 * u, C.leather); // rock pouch
          if (T >= 3) { P.l(G.cx - G.tW * 0.45 + G.lean * 0.4, G.tTop + 0.8 * u, G.cx + G.tW * 0.42, G.hipY - 1.2 * u, 1.3, C.leatherD); for (let k = 0; k < 3; k++) P.px(G.cx - G.tW * 0.2 + k * G.tW * 0.22, G.tTop + (1.8 + k * 1.1) * u, C.iron); } } },
      headGear(G) { if (G.T === 1) helm.cap(G, C.leather); else if (G.T === 2) helm.hood(G, '#3e5a2a', null, true); else { helm.cap(G, '#5a3a22'); const { P, hx, hy, hr, u } = G; P.l(hx - hr * 0.8, hy - hr * 0.8, hx - hr * 1.8, hy - hr * 2.2, 1.4 * u, '#d83a2a'); P.l(hx - hr * 0.6, hy - hr * 0.85, hx - hr * 1.1, hy - hr * 2.3, 1.1 * u, '#f4f0e0'); } },
      armGear(G, side, sx, sy, ex, ey, hx, hy) { if (G.T >= 3) gear.bracer(G, ex, ey, hx, hy, C.leatherD, true); },
      weapon: () => 'sling' },

    // ===== GOBLIN SNEAKS: a sack hood and rags -> a leather hood, a torn cloak, twin shanks -> a hood edged with fur, a better cloak, venom blades (js/eight/folk2.js paints them) =====
    goblin_sneak: { H: 18, headK: 1.36, legK: 0.84, build: 0.82, species: 'gob', skin: '#5c9634', lean: 1.2, seed: 47,
      face: () => ({ eye: '#ffe24a', droop: 0.3 }),
      legCol: (T) => (T >= 3 ? '#5a4a2c' : T === 2 ? '#7a6638' : null), boot: (T) => (T >= 3 ? C.leatherD : null), sleeve: (T) => (T >= 3 ? '#7a6a3c' : T === 2 ? '#94804a' : null),
      back(G) { if (G.T >= 2) gear.cape(G, G.T >= 3 ? '#46602c' : '#66703a'); },
      torso(G) { if (G.T === 1) { gear.rags(G, '#8a7440'); gear.belt(G, C.rope); } else { gear.vest(G, G.T >= 3 ? '#6e4526' : '#7a5632', false); gear.belt(G, G.T >= 3 ? C.leatherD : C.rope, G.T >= 3 ? C.iron : null); } },
      headGear(G) { helm.hood(G, ['#a08850', '#7a5230', '#91442a'][G.T - 1], null); },
      after(G) { if (G.T >= 3 && !G.pose.unarmed) { const { P, hand, u } = G; P.px(hand[0] + 2 * u, hand[1] + 1.6 * u, '#7dff6a'); } },
      backHold(G) { if (G.T >= 3 && !G.pose.unarmed) G.P.px(G.bhand[0] + 1.5 * G.u, G.bhand[1] + 1.8 * G.u, '#7dff6a'); },
      weapon: () => 'shank', weapon2: (T) => (T >= 2 ? 'shank' : null) },

    // ===== ORC GRUNTS: bare chest + flint axe → studded leather, iron axe → steel plate, horned helm, DUAL axes =====
    orc: { rusty: true, H: 24, headK: 1.0, build: 1.22, species: 'orc', skin: '#5e9038', lean: 0.4, seed: 61, muscles: true, grow: 0.04,
      face: (T) => ({ scar: T >= 2, bigTusks: T >= 3, eye: T >= 3 ? '#ffb030' : '#ff3a24' }),
      legCol: (T) => (T >= 3 ? '#3a3a40' : '#4a3424'), boot: (T) => (T >= 3 ? C.ironD : T >= 2 ? C.leatherD : null),
      torso(G) { const T = G.T; gear.loin(G, T >= 3 ? '#5a2018' : '#6a4a2c');
        if (T === 2) { gear.vest(G, C.leather, true); gear.belt(G, C.leatherD, C.iron); }
        else if (T >= 3) { gear.plate(G, C.steel); gear.belt(G, C.leatherD, C.steelD); }
        else gear.belt(G, C.rope); },
      headGear(G) { if (G.T === 1) helm.topknot(G, '#1e1a16'); if (G.T === 2) { helm.topknot(G, '#1e1a16'); } if (G.T >= 3) helm.horned(G, C.boneD); },
      armGear(G, side, sx, sy, ex, ey, hx, hy) {
        if (G.T === 2) { gear.bracer(G, ex, ey, hx, hy, C.leatherD, true); if (side === 'front') gear.pauldron(G, sx, sy, C.fur, { r: 1.6 }); }
        if (G.T >= 3) { gear.bracer(G, ex, ey, hx, hy, C.steelD); gear.pauldron(G, sx, sy, side === 'front' ? C.steel : C.steelD, { spikes: side === 'front' ? 3 : 0, r: 1.8 }); } },
      weapon: () => 'axe', weapon2: (T) => (T >= 3 ? 'axe' : null) },

    // ===== ORC BERSERKER: war paint + rusty cleaver-axe → fur kilt, bone necklace, bandages, double iron axe → blood paint, spiked shoulder, chains, steel axe =====
    berserker: { H: 27, headK: 0.96, build: 1.45, species: 'orc', skin: '#5a8a34', lean: 0.9, seed: 73, muscles: true, grow: 0.05, bulk: 0.05,
      face: (T) => ({ scar: true, bigTusks: T >= 2, eye: T >= 3 ? '#ff2a1a' : '#ff5a24', paint: T >= 3 ? '#b01818' : '#3a5ab0' }),
      legCol: () => '#3a2618', boot: (T) => (T >= 2 ? C.furD : null),
      torso(G) { const T = G.T, { P } = G; gear.paint(G, T >= 3 ? '#b01818' : '#3a5ab0');
        if (T >= 2) { gear.loin(G, C.fur); gear.necklace(G, C.bone); } else gear.loin(G, '#6a2a22');
        gear.belt(G, T >= 3 ? C.ironD : C.leatherD, T >= 3 ? C.steel : null);
        if (T >= 3) { P.l(G.cx - G.tW * 0.4 + G.lean * 0.4, G.tTop + 1 * G.u, G.cx + G.tW * 0.4, G.hipY - 1.4 * G.u, 1.3, C.iron); P.l(G.cx - G.tW * 0.4 + G.lean * 0.4, G.tTop + 1.6 * G.u, G.cx + G.tW * 0.4, G.hipY - 0.8 * G.u, 1.1, C.ironD); } },
      headGear(G) { helm.mohawk(G, G.T >= 3 ? '#e02818' : '#c0301a', G.T >= 2); },
      armGear(G, side, sx, sy, ex, ey, hx, hy) {
        if (G.T >= 2) gear.bracer(G, ex, ey, hx, hy, '#e8e0d0');
        if (G.T >= 3 && side === 'front') gear.pauldron(G, sx, sy, C.ironD, { spikes: 3, r: 2.0, spikeCol: C.steel }); },
      weapon: () => 'greataxe' },

    // ===== ORC WARCHIEF: fur mantle + leather → iron armour, horned helm, skull belt → black spiked plate, trophy banner, gold trim, cape =====
    warchief: { H: 30, headK: 0.92, build: 1.5, species: 'orc', skin: '#4c7c2e', lean: 0.3, seed: 89, grow: 0.04, bulk: 0.03,
      face: (T) => ({ scar: true, bigTusks: true, eye: T >= 3 ? '#ffd040' : '#ff3a24' }),
      legCol: (T) => (T >= 2 ? '#34343a' : '#3a2418'), boot: (T) => (T >= 2 ? C.ironD : C.leatherD),
      back(G) { if (G.T >= 3) { gear.cape(G, '#7a1018'); gear.banner(G, '#8a1a1a', C.bone); } },
      torso(G) { const T = G.T;
        if (T === 1) { gear.vest(G, C.leather, false); gear.belt(G, C.leatherD, C.iron); }
        else if (T === 2) { gear.plate(G, C.iron); gear.belt(G, C.leatherD, C.bone); gear.skulls(G, 2); }
        else { gear.plate(G, '#3e3c44', C.gold); gear.belt(G, '#1e1c22', C.gold); gear.skulls(G, 3); }
        gear.fur(G, T >= 3 ? '#2e2620' : C.fur); },
      headGear(G) { if (G.T === 1) helm.topknot(G, '#141210'); else helm.horned(G, G.T >= 3 ? C.gold : C.bone);
        if (G.T >= 3) { const { P, hx, hy, hr, u } = G; for (let k = 0; k < 3; k++) P.p([[hx - hr * 0.6 + k * hr * 0.55 - u * 0.4, hy - hr * 1.05], [hx - hr * 0.6 + k * hr * 0.55, hy - hr * 1.7], [hx - hr * 0.6 + k * hr * 0.55 + u * 0.4, hy - hr * 1.05]], C.gold); } },
      armGear(G, side, sx, sy, ex, ey, hx, hy) {
        if (G.T >= 2) { gear.bracer(G, ex, ey, hx, hy, G.T >= 3 ? '#3e3c44' : C.ironD, true); gear.pauldron(G, sx, sy, G.T >= 3 ? '#3e3c44' : C.iron, { spikes: G.T >= 3 ? 3 : 0, skull: side === 'front', trim: G.T >= 3 ? C.gold : null, r: 2.1 }); } },
      weapon: () => 'greataxe' },

    // ===== HOBGOBLIN: leather + round shield + rusty short sword → banded mail, half-helm, legion shield → red lacquered plate, crested helm, tower shield, longsword =====
    hobgoblin: { H: 21, headK: 1.08, build: 1.05, species: 'hob', skin: '#c8643a', lean: 0.1, seed: 101, grow: 0.03,
      legCol: (T) => (T >= 3 ? '#5a1a1a' : '#4a3a2a'), boot: (T) => (T >= 3 ? C.ironD : C.leatherD),
      back(G) { if (G.T >= 3) gear.cape(G, '#6a1414'); },
      torso(G) { const T = G.T;
        if (T === 1) { gear.vest(G, C.leather, false); gear.belt(G, C.leatherD, C.iron); }
        else if (T === 2) { gear.plate(G, C.iron); const { P, cx, tTop, tW, u, lean } = G; for (let k = 1; k < 4; k++) P.l(cx - tW * 0.48 + lean * 0.4, tTop + k * 1.3 * u, cx + tW * 0.48 + lean * 0.7, tTop + k * 1.3 * u, 1.1, C.ironD); gear.belt(G, C.leatherD, C.iron); }
        else { gear.plate(G, '#a82a24', C.gold); gear.belt(G, '#2a1410', C.gold); } },
      headGear(G) { const { P, hx, hy, hr, u } = G;
        if (G.T === 1) helm.topknot(G, '#1a1414');
        else { P.se(hx - hr * 0.05, hy - hr * 0.5, hr * 1.1, hr * 0.68, G.T >= 3 ? '#a82a24' : C.iron); P.r(hx - hr * 1.1, hy - hr * 0.3, hr * 2.2, Math.max(1, u * 0.6), G.T >= 3 ? C.gold : C.ironD);
          P.r(hx - hr * 0.9, hy - hr * 0.3, Math.max(1, u * 0.7), hr * 0.9, G.T >= 3 ? '#7a1a16' : C.ironD); // cheek guard
          if (G.T >= 3) P.p([[hx - hr * 0.9, hy - hr * 0.95], [hx - hr * 0.2, hy - hr * 1.9], [hx + hr * 0.5, hy - hr * 1.0]], '#e8d040'); } }, // crest
      // the shield rides the far hand: carried out ahead of the chest, thrust up and out to block
      backArm: (atk, sw, bA, T, pose) => (pose.block === 2 ? 0.05 : pose.block === 1 ? 0.45 : 0.85 - sw * 0.12 + (atk === 2 ? 0.25 : 0)),
      armGear(G, side, sx, sy, ex, ey, hx, hy) { if (G.T >= 2 && side === 'front') gear.pauldron(G, sx, sy, G.T >= 3 ? '#a82a24' : C.iron, { r: 1.6, trim: G.T >= 3 ? C.gold : null });
        if (side === 'back') hobShield(G, hx + (G.pose.block ? 1.5 : 0.7) * G.u, hy - (G.pose.block ? 0.2 : 0.5) * G.u); }, // on the far arm, so behind the body, and out past the chest. The fist (drawn next) grips its edge
      weapon: () => 'sword' },

    // ===== GOBLIN CHIEFTAIN: skull headdress + fur + skull totem → feather headdress, bone armour, war paint → grand feather crown, gold, glowing totem, banner =====
    goblin_chief: { armK: 1.3, H: 21, headK: 1.32, legK: 0.85, build: 1.0, species: 'gob', skin: '#62a434', lean: 0.2, seed: 117, grow: 0.04,
      face: (T) => ({ eye: T >= 3 ? '#7dff6a' : '#ffe24a', earring: true, scar: T >= 2 }),
      legCol: () => '#4a3424', boot: (T) => (T >= 2 ? C.furD : null),
      wa: (atk, sw) => (atk === 1 ? -1.9 : atk === 2 ? -0.6 : -1.25 + sw * 0.1),
      back(G) { if (G.T >= 3) { gear.cape(G, '#5a2a6a'); gear.banner(G, '#2a6a2a', C.bone); } },
      torso(G) { const T = G.T; gear.loin(G, '#6a4a2c');
        if (T >= 2) { const { P, cx, tTop, tW, u, lean } = G; for (let k = 0; k < 3; k++) { P.r(cx - tW * 0.35 + lean * 0.5, tTop + (1.4 + k * 1.2) * u, tW * 0.75, Math.max(1, 0.7 * u), C.bone); } }
        gear.belt(G, C.leatherD, T >= 3 ? C.gold : C.bone); gear.fur(G, T >= 3 ? '#e8e0d0' : C.fur);
        if (T >= 3) gear.necklace(G, C.gold); },
      headGear(G) { const { P, hx, hy, hr, u } = G;
        if (G.T === 1) { P.se(hx - hr * 0.1, hy - hr * 0.75, hr * 0.85, hr * 0.6, C.bone); P.px(hx + hr * 0.1, hy - hr * 0.75, C.ink); P.px(hx + hr * 0.45, hy - hr * 0.75, C.ink); }
        else { helm.feathers(G, G.T); if (G.T >= 2) P.r(hx + hr * 0.15, hy + hr * 0.05, hr * 0.9, Math.max(1, hr * 0.2), '#e04030'); } },
      weapon: () => 'totem' },

    // ===== GOBLIN KING: bent iron crown, red robe, bone sceptre → gold crown, purple robe, ermine, gold sceptre → towering crown, ermine cape, gold breastplate, ruby sceptre =====
    goblin_king: { H: 25, headK: 1.3, legK: 0.78, build: 1.28, species: 'gob', skin: '#6aa83a', lean: -0.2, seed: 131, belly: true, grow: 0.05, bulk: 0.04,
      face: (T) => ({ eye: T >= 3 ? '#ffd040' : '#ffe24a', earring: T >= 2, droop: 0.25 }),
      torsoCol: (T) => (T >= 2 ? '#5a2a7a' : '#9a2a24'),
      sleeve: (T, side) => (T >= 2 ? (side === 'back' ? '#3e1a56' : '#5a2a7a') : side === 'back' ? '#6a1a18' : '#9a2a24'),
      legCol: (T) => (T >= 2 ? '#4a2068' : '#7a2420'), boot: (T) => (T >= 2 ? '#3a2410' : null),
      wa: (atk, sw) => (atk === 1 ? -2.0 : atk === 2 ? -0.4 : -1.15 + sw * 0.12),
      back(G) { if (G.T >= 3) { gear.cape(G, '#6a2a8a'); const { P, cx, tTop, tW, u, fy } = G; P.l(cx - tW * 0.95 - 2.6 * u, fy - 3.4 * u, cx - tW * 0.35, tTop + 0.8 * u, 1.6 * u, '#f0ece0'); } },
      torso(G) { const { P, cx, hipY, tW, fy, u, T, tTop, lean } = G, rc = T >= 2 ? '#5a2a7a' : '#9a2a24';
        P.p([[cx - tW * 0.5, hipY - 0.5 * u], [cx + tW * 0.55, hipY - 0.5 * u], [cx + tW * 0.62, fy - 1.6 * u], [cx - tW * 0.58, fy - 1.6 * u]], rc); // robe skirt
        P.l(cx + tW * 0.15, hipY, cx + tW * 0.2, fy - 1.8 * u, 1.1, shade(rc, -0.35));
        if (T >= 2) P.r(cx - tW * 0.58, fy - 2.4 * u, tW * 1.2, Math.max(1.5, 0.9 * u), '#f0ece0');
        if (T >= 3) { gear.plate(G, C.gold); P.e(cx + lean * 0.6, tTop + 2.4 * u, 1.1 * u, 1.1 * u, '#e02040'); }
        gear.belt(G, T >= 2 ? C.gold : C.leatherD, T >= 2 ? '#e02040' : C.iron);
        if (T >= 2) { for (let k = 0; k < 7; k++) P.e(cx - tW * 0.55 + k * tW * 0.18 + lean * 0.5, tTop + 0.7 * u, 1.2 * u, 1.1 * u, '#f0ece0'); for (let k = 0; k < 3; k++) P.px(cx - tW * 0.35 + k * tW * 0.35 + lean * 0.5, tTop + 0.8 * u, C.ink); } },
      headGear(G) { helm.crown(G, G.T); },
      after(G) { if (G.T >= 2) { const { P, hand, u } = G; P.px(hand[0] + 0.6 * u, hand[1] - 0.4 * u, C.gold); } },
      weapon: () => 'scepter' },

    // ===== GOBLIN MINION (summoned by the King; tier follows the King): club → spear → helm, sword, royal tabard =====
    // the worg rider on foot (hidden): thrown when his worg dies. Tunic → leather + cap → steel plate and a horned helm, a long spear
    gob_worgrider: { H: 18, headK: 1.36, legK: 0.84, build: 0.9, species: 'gob', skin: '#74b23e', lean: 0.4, seed: 143,
      face: (T) => ({ eye: T >= 3 ? '#ff7a30' : '#ffe24a', scar: T >= 2 }), legCol: (T) => (T >= 2 ? '#4a3a2a' : null), boot: (T) => (T >= 3 ? C.ironD : T >= 2 ? C.leatherD : null),
      torso(G) { const T = G.T;
        if (T === 1) { gear.rags(G, '#7a5a34'); gear.belt(G, C.rope); }
        else if (T === 2) { gear.loin(G, '#6a4a2c'); gear.vest(G, C.leather, true); gear.belt(G, C.leatherD, C.iron); }
        else { gear.loin(G, '#7a1818'); gear.plate(G, '#a4adb8'); gear.belt(G, C.leatherD, C.gold); } },
      headGear(G) { if (G.T === 2) helm.cap(G, '#5a4632'); if (G.T >= 3) helm.horned(G); },
      armGear(G, side, sx, sy, ex, ey, hx, hy) { if (G.T >= 2) gear.bracer(G, ex, ey, hx, hy, C.leatherD, G.T >= 3); if (G.T >= 3 && side === 'front') gear.pauldron(G, sx, sy, C.iron, { spikes: 1, r: 1.3 }); },
      weapon: () => 'spear' },
    goblin_minion: { H: 17, headK: 1.38, legK: 0.82, build: 0.86, species: 'gob', skin: '#7ab444', lean: 0.5, seed: 141,
      face: (T) => ({ eye: '#ffe24a' }), legCol: (T) => (T >= 2 ? '#5a4632' : null), boot: (T) => (T >= 2 ? C.leatherD : null),
      torso(G) { const T = G.T, { P, cx, tTop, hipY, tW, u, lean } = G;
        if (T === 1) gear.rags(G, '#8a6a3c'); else gear.vest(G, C.leather, T >= 3);
        P.p([[cx - tW * 0.2 + lean * 0.5, tTop + 0.8 * u], [cx + tW * 0.25 + lean * 0.7, tTop + 0.8 * u], [cx + tW * 0.22, hipY + 1.2 * u], [cx - tW * 0.18, hipY + 1.2 * u]], '#e8c030'); // royal tabard
        P.e(cx + lean * 0.6, tTop + 2.4 * u, 0.7 * u, 0.7 * u, '#9a2a24');
        gear.belt(G, C.leatherD); },
      headGear(G) { if (G.T >= 3) helm.pot(G); },
      weapon: (T) => (T >= 3 ? 'sword' : T >= 2 ? 'spear' : 'club') },
    // the King's royal archers: the Royal Goblin's tabard and kit, with a short bow
    goblin_archer: { H: 17, headK: 1.38, legK: 0.82, build: 0.84, species: 'gob', skin: '#78b240', lean: 0.2, seed: 147,
      face: (T) => ({ eye: '#ffe24a' }), legCol: (T) => (T >= 2 ? '#5a4632' : null), boot: (T) => (T >= 2 ? C.leatherD : null),
      wa: (atk, sw) => (atk === 1 ? -0.12 : atk === 2 ? -0.08 : 0.3 + sw * 0.08),
      backArm: (atk, sw, d) => (atk ? -0.05 : 0.62 - sw * 0.12),
      back(G) { const { P, cx, tTop, tW, u, T } = G; P.r(cx - tW * 0.9, tTop - 0.6 * u, 1.8 * u, 4.6 * u, C.leather); for (let k = 0; k < (T >= 2 ? 3 : 2); k++) P.l(cx - tW * 0.75 + k * 0.5 * u, tTop - 0.2 * u, cx - tW * 0.9 + k * 0.5 * u, tTop - 2.2 * u, 1, k ? C.white : '#d83a2a'); }, // quiver
      torso(G) { const T = G.T, { P, cx, tTop, hipY, tW, u, lean } = G;
        if (T === 1) gear.rags(G, '#8a6a3c'); else gear.vest(G, C.leather, T >= 3);
        P.p([[cx - tW * 0.2 + lean * 0.5, tTop + 0.8 * u], [cx + tW * 0.25 + lean * 0.7, tTop + 0.8 * u], [cx + tW * 0.22, hipY + 1.2 * u], [cx - tW * 0.18, hipY + 1.2 * u]], '#e8c030'); // royal tabard
        P.e(cx + lean * 0.6, tTop + 2.4 * u, 0.7 * u, 0.7 * u, '#9a2a24'); gear.belt(G, C.leatherD); },
      headGear(G) { if (G.T >= 3) helm.pot(G); else if (G.T >= 2) helm.cap(G, '#2a6a2a'); },
      weapon: () => 'bow' },

    // ===== GOBLIN BOMBERS: rags, goggles up, satchel → leather apron, goggles down, bomb bandolier → iron helm, barrel pack with fuses, big bombs =====
    goblin_bomber: { H: 18, headK: 1.38, legK: 0.82, build: 0.9, species: 'gob', skin: '#6ca83a', lean: 0.7, seed: 153,
      face: (T) => ({ eye: '#ffe24a', scar: T >= 3 }),
      legCol: (T) => (T >= 2 ? '#4a3a2a' : null), boot: (T) => (T >= 2 ? C.leatherD : null),
      wa: (atk, sw) => (atk === 1 ? -2.5 : atk === 2 ? -0.3 : -0.55 + sw * 0.08), // the bomb hugged out in front as it runs (hoisted overhead to throw itself in)
      backArm: (atk) => (atk === 1 ? -1.3 : -0.35), // the other hand steadies it
      back(G) { const { P, cx, tTop, tW, u, T } = G;
        if (T >= 3) { P.r(cx - tW * 0.95, tTop + 0.4 * u, 2.6 * u, 4.4 * u, C.wood); P.r(cx - tW * 0.95, tTop + 1.2 * u, 2.6 * u, 0.7 * u, C.ironD); P.r(cx - tW * 0.95, tTop + 3.4 * u, 2.6 * u, 0.7 * u, C.ironD); P.l(cx - tW * 0.7, tTop + 0.4 * u, cx - tW * 0.9, tTop - 1.4 * u, 1.1, C.rope); P.px(cx - tW * 0.9, tTop - 1.6 * u, C.fireL); }
        else P.se(cx - tW * 0.6, tTop + 3.4 * u, 1.8 * u, 1.6 * u, C.leather); },
      torso(G) { const T = G.T, { P, cx, tTop, hipY, tW, u, lean } = G;
        if (T === 1) gear.rags(G, '#7a5a34'); else { gear.rags(G, '#5a4a3a'); P.p([[cx - tW * 0.2 + lean * 0.5, tTop + 1.2 * u], [cx + tW * 0.45 + lean * 0.7, tTop + 1.2 * u], [cx + tW * 0.42, hipY + 1.4 * u], [cx - tW * 0.15, hipY + 1.4 * u]], '#8a6a4a'); }
        if (T >= 2) { P.l(cx - tW * 0.45 + lean * 0.4, tTop + 0.8 * u, cx + tW * 0.42, hipY - 1.2 * u, 1.3, C.leatherD); for (let k = 0; k < 3; k++) P.se(cx - tW * 0.25 + k * tW * 0.3 + lean * 0.4, tTop + (1.6 + k * 1.1) * u, 0.8 * u, 0.8 * u, '#30303a'); }
        gear.belt(G, C.leatherD); if (T >= 3) { P.px(cx - tW * 0.1, tTop + 3 * u, '#2a2a2a'); P.px(cx + tW * 0.2, tTop + 2 * u, '#2a2a2a'); } },
      headGear(G) { const { P, hx, hy, hr, u, T } = G;
        if (T >= 3) helm.pot(G);
        const gy = T >= 2 ? hy - hr * 0.2 : hy - hr * 0.75;
        P.r(hx - hr * 0.9, gy - 0.3 * u, hr * 2.0, Math.max(1, 0.6 * u), C.leatherD);
        P.se(hx + hr * 0.35, gy, Math.max(1.4, hr * 0.38), Math.max(1.4, hr * 0.38), '#8a6a3a'); P.e(hx + hr * 0.35, gy, Math.max(1, hr * 0.24), Math.max(1, hr * 0.24), T >= 2 ? '#8ad0ff' : '#5a8aa8'); },
      weapon: () => 'bigbomb' },

    // ===== ORC AXE-THROWERS: bare chest + one hatchet → studded harness with three axes → chain mail, iron helm, steel axe bandolier =====
    orc_axe: { rusty: true, H: 23, headK: 1.0, build: 1.15, species: 'orc', skin: '#669a3c', lean: 0.4, seed: 167, muscles: true, throwRelease: true,
      face: (T) => ({ scar: T >= 3, eye: '#ff4a2a', paint: T >= 3 ? '#e0d040' : null }),
      legCol: () => '#4a3424', boot: (T) => (T >= 2 ? C.leatherD : null),
      wa: (atk, sw) => (atk === 1 ? -2.5 : atk === 2 ? 0.1 : -1.0 + sw * 0.2),
      back(G) { if (G.T >= 2) { const { P, cx, tTop, tW, u, T } = G; for (let k = 0; k < (T >= 3 ? 4 : 3); k++) WEAP.hatchet(P, cx - tW * 0.5 - k * 0.4 * u, tTop + 3.6 * u + k * 0.6 * u, -1.9 - k * 0.25, u, T); } },
      torso(G) { const T = G.T; gear.loin(G, '#5a3a24');
        if (T === 2) gear.vest(G, C.leather, true);
        if (T >= 3) { gear.plate(G, C.iron); const { P, cx, tTop, tW, u, lean } = G; for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) P.px(cx - tW * 0.35 + k * tW * 0.23 + lean * 0.5, tTop + (1.6 + r * 1.2) * u, C.ironD); }
        gear.belt(G, C.leatherD, T >= 2 ? C.iron : null);
        if (T === 1) WEAP.hatchet(G.P, G.cx - G.tW * 0.2, G.hipY - 0.6 * G.u, 1.7, G.u, 1); },
      headGear(G) { if (G.T >= 3) { const { P, hx, hy, hr, u } = G; P.se(hx, hy - hr * 0.5, hr * 1.1, hr * 0.66, C.iron); P.r(hx - hr * 1.1, hy - hr * 0.3, hr * 2.2, Math.max(1, u * 0.6), C.ironD); } else helm.topknot(G, '#1e1a16'); },
      armGear(G, side, sx, sy, ex, ey, hx, hy) { if (G.T >= 2) gear.bracer(G, ex, ey, hx, hy, G.T >= 3 ? C.ironD : C.leatherD, true); },
      weapon: () => 'hatchet' },

    // ===== ORC DRUMMERS: hand drum on a strap → big war drum, fur → huge skull-trimmed drum with banner poles, iron pauldrons =====
    orc_drummer: { H: 23, headK: 1.0, build: 1.2, species: 'orc', skin: '#5a8c36', lean: 0.0, seed: 179, muscles: true,
      face: (T) => ({ eye: '#ff4a2a', paint: '#e0d040' }),
      legCol: () => '#4a3424', boot: (T) => (T >= 2 ? C.furD : null),
      wa: (atk, sw) => (atk === 1 ? -2.0 : atk === 2 ? 0.7 : -0.2 + sw * 0.3),
      backArm: (atk, sw) => (atk === 2 ? 0.5 : atk === 1 ? 1.2 : 0.9 + sw * 0.3),
      back(G) { if (G.T >= 3) { const { P, cx, tTop, u, hy, hr, sw } = G; for (const [dx, col] of [[-2.4, '#b0262c'], [-4.2, '#e0c040']]) { const x = cx + dx * u, top = hy - hr * 2.2 - 3 * u; P.l(x, tTop + 2 * u, x, top, 1.2, C.woodD); P.p([[x, top + 0.5 * u], [x - 3.2 * u, top + 1.2 * u + sw * 0.5 * u], [x, top + 2.8 * u]], col); } } },
      torso(G) { const T = G.T; gear.loin(G, '#5a3a24'); gear.belt(G, C.leatherD, T >= 2 ? C.bone : null); if (T >= 2) gear.fur(G, C.fur); gear.necklace(G, C.bone); },
      headGear(G) { helm.topknot(G, '#1e1a16'); if (G.T >= 3) helm.horned(G, C.boneD); },
      armGear(G, side, sx, sy) { if (G.T >= 3) gear.pauldron(G, sx, sy, C.iron, { r: 1.6, spikes: side === 'front' ? 2 : 0 }); },
      front(G) { const { P, cx, tTop, tH, tW, u, T } = G, r = (T >= 3 ? 3.6 : T >= 2 ? 3.0 : 2.2) * u, x = cx + tW * 0.92, y = tTop + tH * (T >= 2 ? 0.8 : 0.95);
        P.l(cx - tW * 0.4, tTop + 0.8 * u, x, y - r, 1.2, C.leatherD); // strap
        P.r(x - r, y - r * 0.6, r * 2, r * 1.25, T >= 3 ? '#6a2a1a' : C.wood); P.e(x, y + r * 0.62, r, r * 0.38, shade(T >= 3 ? '#6a2a1a' : C.wood, -0.3));
        P.e(x, y - r * 0.6, r, r * 0.38, '#e8dcc0'); P.e(x - r * 0.3, y - r * 0.68, r * 0.35, r * 0.12, C.white);
        for (let k = 0; k < 4; k++) P.l(x - r + k * r * 0.66, y - r * 0.4, x - r + k * r * 0.66 + r * 0.33, y + r * 0.5, 1.1, C.rope);
        if (T >= 3) for (const s of [-1, 1]) { P.e(x + s * r * 0.75, y, 0.9 * u, 0.85 * u, C.bone); P.px(x + s * r * 0.75 - 0.3 * u, y - 0.1 * u, C.ink); } },
      weapon: () => 'mallet', weapon2: () => 'mallet' },
  };
  const humanoidGen = (key) => (pose, tier) => {
    const sp = SPECS[key], p = Object.assign({}, pose, { tier });
    if (sp.throwRelease && pose.atk === 2) p.unarmed = true; // the bomb / axe has just left the hand
    return figure(sp, p);
  };

  // ---------- WORG (and the mount under a worg rider) ----------
  // T1 lean scarred hunter → T2 spiked collar + harness → T3 iron back plates, skull face plate, war paint, bigger
  // ---------- jointed legs for the mounts: a muscle mass over each joint, tapered bones, a bent elbow, knee and hock ----------
  const beastLegs = (P, X, Y, s, gy, hoof) => {
    // a step of a gallop (F: js/gait.js): the ball of the foot, and the hock or wrist m up from it, tipping over the toes
    const stepOf = (F, m) => { const T = { tilt: Math.max(-0.15, Math.min(1.2, F.tilt * 1.2)) }, y = gy + F.y, R = F.R && F.R.loc, at = (dx, dy) => { const [a, b] = G.Gait.ankle(T, F.X + dx, y + dy, F.X + 2, F.X - 1, y); if (!R) return [X(a), Y(b)]; const q = R(X(a), Y(b)); return q; }; return { hk: at(m[0], m[1]), ft: at(0.1, -1.2), foot: (col, near) => { const d = () => G.Gait.foot(P.g, T, X(F.X + 2), X(F.X - 1), Y(y), () => end(F.X, y, col, near)); if (F.R && F.R.flat) F.R.flat(d); else d(); } }; };
    const end = (x, y, col, near) => { if (hoof) { P.p([[X(x - 1), Y(y - 1.5)], [X(x + 0.9), Y(y - 1.5)], [X(x + 1.6), Y(y)], [X(x - 1.2), Y(y)]], near ? '#3a2a20' : '#241812'); P.l(X(x - 0.8), Y(y - 1.5), X(x + 0.7), Y(y - 1.5), 1, near ? '#5a4434' : '#3a2a20'); }
      else { P.mus(X(x + 0.9), Y(y - 0.8), 2 * s, 1.05 * s, 0, col, near ? 0.6 : 0); if (near) for (let k = 0; k < 3; k++) P.px(X(x + 1.4 + k * 0.7), Y(y - 0.3), '#d8ccb0'); } };
    return {
      hind(x, y, st, col, near, F) { if (F) { const H = gy - y, J = stepOf(F, [-1.3, -H * 0.32]), q = near ? 0.8 : 0, k = G.Gait.knee(X(x), Y(y + 1), J.hk[0], J.hk[1], H * 0.43 * s, H * 0.42 * s, 1); mk(P, near ? 'legN' : 'legF');
        P.seg(X(x), Y(y + 1), k[0], k[1], 2.8 * s, 1.75 * s, col, q); P.seg(k[0], k[1], J.hk[0], J.hk[1], 1.7 * s, 1.05 * s, col, q); P.seg(J.hk[0], J.hk[1], J.ft[0], J.ft[1], 1.1 * s, 0.9 * s, col, q); J.foot(col, near); P.mus(X(x - 0.3), Y(y), 3.7 * s, 4 * s, 0.25, col, 0); return; }
        const q = near ? 0.8 : 0, kn = [x + 2.1 + st * 0.7, y + (gy - y) * 0.42], hk = [x - 1.1 + st * 1.6, y + (gy - y) * 0.7], ft = [x + 0.1 + st * 2.4, gy - 1.2]; mk(P, near ? 'legN' : 'legF');
        P.seg(X(x), Y(y + 1), X(kn[0]), Y(kn[1]), 2.8 * s, 1.75 * s, col, q); P.seg(X(kn[0]), Y(kn[1]), X(hk[0]), Y(hk[1]), 1.7 * s, 1.05 * s, col, q); P.seg(X(hk[0]), Y(hk[1]), X(ft[0]), Y(ft[1]), 1.1 * s, 0.9 * s, col, q); end(ft[0], gy, col, near);
        P.mus(X(x - 0.3), Y(y), 3.7 * s, 4 * s, 0.25, col, 0); },
      fore(x, y, st, col, near, F) { if (F) { const H = gy - y, J = stepOf(F, [-0.5, -H * 0.25]), q = near ? 0.8 : 0, k = G.Gait.knee(X(x + 0.4), Y(y), J.hk[0], J.hk[1], H * 0.43 * s, H * 0.42 * s, -1); mk(P, near ? 'legN' : 'legF');
        P.seg(X(x + 0.4), Y(y), k[0], k[1], 2.6 * s, 1.7 * s, col, q); P.seg(k[0], k[1], J.hk[0], J.hk[1], 1.55 * s, 1.05 * s, col, q); P.seg(J.hk[0], J.hk[1], J.ft[0], J.ft[1], 1.05 * s, 0.95 * s, col, q); J.foot(col, near); P.mus(X(x + 0.3), Y(y - 0.4), 3.1 * s, 3.8 * s, -0.3, col, 0); return; }
        const q = near ? 0.8 : 0, el = [x - 0.9 + st * 0.5, y + (gy - y) * 0.42], wr = [x + 0.5 + st * 1.8, y + (gy - y) * 0.76], ft = [x + 0.2 + st * 2.6, gy - 1.2]; mk(P, near ? 'legN' : 'legF');
        P.seg(X(x + 0.4), Y(y), X(el[0]), Y(el[1]), 2.6 * s, 1.7 * s, col, q); P.seg(X(el[0]), Y(el[1]), X(wr[0]), Y(wr[1]), 1.55 * s, 1.05 * s, col, q); P.seg(X(wr[0]), Y(wr[1]), X(ft[0]), Y(ft[1]), 1.05 * s, 0.95 * s, col, q); end(ft[0], gy, col, near);
        P.mus(X(x + 0.3), Y(y - 0.4), 3.1 * s, 3.8 * s, -0.3, col, 0); } }; };
  // short tufts of fur laid back along the body
  const tufts = (P, X, Y, cx, cy, rx, ry, col, n, L = 1.6) => { for (let k = 0; k < n; k++) { const a = k * 2.4, r = Math.sqrt((k + 0.5) / n), x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r; P.l(X(x), Y(y), X(x - L), Y(y + L * 0.35), 1.1, col); } };

  function drawWorg(P, ox, oy, s, pose, T, o = {}) {
    const ph = pose.walk || 0, atk = pose.atk || 0, sw = atk ? 0 : Math.sin(ph * Math.PI / 2), GA = G.Gait && G.Gait.four(pose, { k: s, ax: 15, A: 6.2, up: 3.4, leg: 12, bob: 1.5, hn: 8.6, hf: 7.4, fn: 23, ff: 23.6, L: 4, fc: 0.8, kind: 'paw' }), Q = GA || {}, bob = GA ? 0.6 - GA.bob : atk ? 0 : Math.abs(Math.cos(ph * Math.PI / 2)) * 0.6; if (GA) G.Gait.rock(P.g, GA, ox + 15 * s, oy + 12 * s, 0.085);
    const fur = o.fur || '#5c5048', f = tones(fur), X = (x) => ox + x * s, Y = (y) => oy + (y + (y < 20 ? bob : 0)) * s;
    const lunge = atk === 2 ? 2.2 : atk === 1 ? -1 : 0, headDrop = atk === 2 ? 1.6 : atk === 1 ? -0.8 : 0;
    mk(P, 'tail'); P.l(X(4), Y(9), X(-2), Y(13 + sw * 0.8), 3.2 * s, f.d); P.l(X(-2), Y(13 + sw * 0.8), X(-4), Y(16), 2.2 * s, f.b); // tail
    const L = beastLegs(P, X, Y, s, 24), farC = shade(fur, -0.3);
    L.hind(7.5, 12.5, -sw, farC, false, Q.hf); L.fore(22.5 + lunge * 0.4, 12.5, sw, farC, false, Q.ff);
    mk(P, 'body'); P.mus(X(9), Y(11), 7 * s, 5 * s, 0.1, fur); P.mus(X(15), Y(11.4), 8.5 * s, 4.8 * s, 0, fur); P.mus(X(20.5), Y(10.6), 6.2 * s, 6 * s, -0.2, fur); // rump, barrel and deep chest
    P.e(X(14.5), Y(15.4), 6 * s, 1.2 * s, f.dd); P.e(X(13.5), Y(14.4), 6 * s, 1.1 * s, f.l); // belly fur over its shadow
    for (let k = 0; k < 8; k++) P.p([[X(5 + k * 2.4), Y(7.4 - Math.max(0, k - 3) * 0.45)], [X(4.6 + k * 2.4), Y(4.6 - (k % 3) * 0.5 - Math.max(0, k - 3) * 0.45)], [X(7.4 + k * 2.4), Y(7 - Math.max(0, k - 3) * 0.45)]], k % 2 ? f.d : f.dd); // shaggy spine
    tufts(P, X, Y, 14, 10, 9, 3.4, f.d, 14); tufts(P, X, Y, 14, 8, 8, 1.4, f.l, 7);
    if (T >= 3) {
      for (let k = 0; k < 3; k++) { P.se(X(9 + k * 4.4), Y(6.8), 2.6 * s, 1.6 * s, C.iron); P.px(X(9 + k * 4.4), Y(6.2), C.steelL); }
      P.l(X(18), Y(9), X(21), Y(13), 1.3 * s, '#b01818'); P.l(X(15), Y(9.5), X(17.5), Y(13.5), 1.3 * s, '#b01818');
    }
    if (T >= 2 && !o.rider) { P.l(X(10), Y(6), X(11), Y(15), 1.3 * s, C.leatherD); P.l(X(17), Y(6), X(18), Y(15.5), 1.3 * s, C.leatherD); }
    L.hind(9, 12, sw, fur, true, Q.hn);
    const hx = 27 + lunge, hy = 7.5 + headDrop;
    mk(P, 'neck', { zs: 1 }); P.mus(X(23 + lunge * 0.5), Y(8.4 + headDrop * 0.5), 5 * s, 4.6 * s, -0.4, fur); tufts(P, X, Y, 22.5 + lunge * 0.5, 9 + headDrop * 0.5, 3, 3.4, f.l, 5, 1.4); tufts(P, X, Y, 22 + lunge * 0.5, 10 + headDrop * 0.5, 3, 3.4, f.dd, 5, 1.4); // the ruff
    L.fore(22 + lunge * 0.6, 12.4, -sw + (atk === 2 ? 1 : 0), fur, true, Q.fn);
    beastEyes(P, X(hx + (T >= 3 ? 5 : 3.4)), Y(hy - 1.7), 1.6 * s, Math.max(1, Math.round(0.8 * s)), T >= 3 ? '#ff5020' : '#ffd030', T >= 3 ? C.bone : fur, X(hx + 0.8), 1.4 * s);
    mk(P, 'ear', { z: 0.001, zp: 1.7 * s }); P.p([[X(hx - 1.6), Y(hy - 3.6)], [X(hx - 0.4), Y(hy - 7.2)], [X(hx + 1.2), Y(hy - 3.4)]], f.d); // ear
    mk(P, 'head'); P.se(X(hx), Y(hy), 3.6 * s, 3.1 * s, fur);
    const jaw = atk === 2 ? 3 : atk === 1 ? 1 : 0.3;
    P.p([[X(hx + 1.5), Y(hy - 1.4)], [X(hx + 7.4), Y(hy + 0.2)], [X(hx + 7.2), Y(hy + 1.4)], [X(hx + 1.5), Y(hy + 1.6)]], fur);
    P.px(X(hx + 7.2), Y(hy + 0.1), C.ink);
    P.p([[X(hx + 1), Y(hy + 1.8)], [X(hx + 6.6), Y(hy + 1.8 + jaw)], [X(hx + 1.4), Y(hy + 3.2 + jaw * 0.5)]], f.d);
    if (jaw > 1) { P.p([[X(hx + 1.6), Y(hy + 1.5)], [X(hx + 4.4), Y(hy + 1.5)], [X(hx + 3.5), Y(hy + 1.7 + jaw * 0.25)], [X(hx + 4), Y(hy + 1.9 + jaw * 0.55)], [X(hx + 1.6), Y(hy + 2.6 + jaw * 0.4)]], '#6a1018'); P.l(X(hx + 3), Y(hy + 1.9 + jaw * 0.36), X(hx + 5.2), Y(hy + 1.6 + jaw * 0.7), Math.max(1, 0.8 * s), '#c0505a'); // (the web at the hinge, the tongue: ahead of it you see out between the jaws)
     
      for (let k = 0; k < 3; k++) { P.px(X(hx + 3 + k * 1.3), Y(hy + 1.7), C.white); P.px(X(hx + 3.6 + k * 1.2), Y(hy + 1.5 + jaw * (0.46 + k * 0.22)), C.white); } }
    else for (let k = 0; k < 3; k++) P.px(X(hx + 3 + k * 1.3), Y(hy + 1.9), C.white);
    P.r(X(hx + 0.8), Y(hy - 1.4), Math.max(2, 1.4 * s), Math.max(1, 0.8 * s), T >= 3 ? '#ff5020' : '#ffd030');
    P.l(X(hx - 0.2), Y(hy - 2.4), X(hx + 2.6), Y(hy - 1.6), 1.1, f.dd);
    if (T >= 2) { P.l(X(hx - 2.4), Y(hy - 2.4), X(hx - 1.4), Y(hy + 3), 1.8 * s, C.leatherD); for (let k = 0; k < 3; k++) P.px(X(hx - 2.2 + k * 0.4), Y(hy - 1.6 + k * 1.6), C.stud); }
    if (T >= 3) { P.p([[X(hx + 0.2), Y(hy - 2.6)], [X(hx + 4.6), Y(hy - 1.4)], [X(hx + 4.4), Y(hy + 0.2)], [X(hx + 0.2), Y(hy + 0.4)]], C.bone); P.px(X(hx + 1.6), Y(hy - 1.2), '#ff5020'); P.l(X(hx + 0.6), Y(hy - 2.8), X(hx - 1.2), Y(hy - 5.4), 1.2 * s, C.bone); }
    return { hx: X(hx), hy: Y(hy), backX: X(14), backY: Y(5.6) };
  }
  function worgGen(pose, T) {
    const s = K * (T >= 3 ? 1.15 : T >= 2 ? 1.06 : 1), W = Math.ceil(44 * s), H = Math.ceil(30 * s);
    const S = surf(W, H), ox = 6 * s, oy = 4 * s;
    const r = drawWorg(S.P, ox, oy, s, pose, T);
    const c = finishS(S, 201 + (pose.walk || 0) * 3 + T * 7 + (pose.atk || 0) * 5);
    return { c, ax: ox + 15 * s, ay: oy + 24 * s, h: 22 * s, face: { x: r.hx + 1.5 * s, y: r.hy, r: 4.5 * s } };
  }

  // ---------- WORG RIDER: bareback + crude spear → saddle, leather, iron spear → barded worg, iron-clad rider, lance + pennant ----------
  function riderGen(pose, T) {
    const s = K * (T >= 3 ? 1.18 : T >= 2 ? 1.1 : 1.04), W = Math.ceil(48 * s), H = Math.ceil(46 * s);
    const S = surf(W, H), P = S.P, ox = 6 * s, oy = 18 * s, atk = pose.atk || 0;
    const r = drawWorg(P, ox, oy, s, pose, T, { rider: true, fur: '#544840' });
    mk(P, 'saddle', { zs: 1.9 });
    if (T >= 2) { P.p([[r.backX - 5 * s, r.backY + 0.6 * s], [r.backX + 4 * s, r.backY + 0.6 * s], [r.backX + 3.4 * s, r.backY + 5 * s], [r.backX - 4.4 * s, r.backY + 5 * s]], T >= 3 ? '#7a1818' : C.leather);
      P.r(r.backX - 5 * s, r.backY + 0.4 * s, 9 * s, 1.2 * s, T >= 3 ? C.gold : C.leatherD); }
    else P.p([[r.backX - 4 * s, r.backY + 0.8 * s], [r.backX + 3 * s, r.backY + 0.8 * s], [r.backX + 2.4 * s, r.backY + 3.6 * s], [r.backX - 3.4 * s, r.backY + 3.6 * s]], C.fur);
    const sk = tones('#74b23e'), sx = r.backX + 0.6 * s, sy = r.backY;
    const bob = pose.walk && !pose.gait ? Math.abs(Math.cos(pose.walk * Math.PI / 2)) * 0.8 * s : 0;
    const torsoTop = sy - 7.4 * s - bob, lean = atk === 2 ? 1.6 * s : atk === 1 ? -0.8 * s : 0.4 * s;
    const lc = T >= 2 ? '#4a3a2a' : sk.b, tc = T >= 3 ? C.steel : sk.b, Gr = { P, cx: sx, tTop: torsoTop, tH: sy - torsoTop, hipY: sy + 0.6 * s, tW: 5 * s, u: s * 0.92, lean, T, b: 1, sp: {} };
    mk(P, 'armF', { z: -0.5 }); { const x0 = sx + 1.5 * s + lean * 0.7, y0 = torsoTop + 1.6 * s; P.seg(x0, y0, x0 + 2.2 * s, y0 + 2.2 * s, 1.1 * s, 0.9 * s, sk.d); P.seg(x0 + 2.2 * s, y0 + 2.2 * s, sx + 5.4 * s, sy - 1.2 * s, 0.95 * s, 0.75 * s, sk.d); } // the far arm, out past the chest and down to the scruff
    mk(P, 'legN', { z: 0.95, mirror: true }); P.seg(sx + 0.4 * s, sy - 0.2 * s, sx + 3 * s, sy + 1.6 * s, 1.45 * s, 1.1 * s, lc, 0.8); P.seg(sx + 3 * s, sy + 1.6 * s, sx + 1.8 * s, sy + 4.8 * s, 1.1 * s, 0.8 * s, lc, 0.8); P.mus(sx + 2.6 * s, sy + 5.2 * s, 1.5 * s, 0.85 * s, 0, T >= 2 ? C.leatherD : sk.b, 0.6);
    const trunk = (Gr) => { shadeShape(Gr, trunkPts(Gr), sk.b);
      if (T === 1) { gear.rags(Gr, '#7a5a34'); gear.belt(Gr, C.rope); } else if (T === 2) { gear.vest(Gr, C.leather, true); gear.belt(Gr, C.leatherD, C.iron); } else { gear.plate(Gr, '#a4adb8'); gear.belt(Gr, C.leatherD, C.gold); } };
    frontOf(P, 2.7 * s, (P2) => trunk(Object.assign({}, Gr, { P: P2 }))); mk(P, 'torso'); trunk(Gr);
    const G2 = { P, hx: sx + 1.4 * s + lean * 1.2, hy: torsoTop - 2.6 * s, hr: 3.1 * s, atk, sk, u: s };
    headGob(G2, { eye: '#ffe24a', droop: 0.35 });
    if (T === 2) helm.pot(G2);
    if (T >= 3) helm.horned(G2);
    if (T >= 2 && G2.eye) eye2(P, ...G2.eye); // the eye shows under the helm
    const wa = atk === 1 ? -0.9 : atk === 2 ? -0.05 : -0.35;
    const shx = sx - 0.9 * s + lean * 0.5, shy = torsoTop + 1.5 * s, hx = shx + Math.cos(wa * 0.8 + 0.85) * 5.6 * s, hy = shy + Math.sin(wa * 0.8 + 0.85) * 5.6 * s; // (the near shoulder: back on the trunk)
    const dN = 0.35 * Math.hypot(hx - shx, hy - shy); mk(P, 'armN', { z: 0.6, out: 0.35, root: [shx, shy] });
    { const ax = (shx + hx) / 2 - 0.4 * s, ay = (shy + hy) / 2 + 1.1 * s, col = T >= 3 ? C.steelD : sk.b; P.seg(shx, shy, ax, ay, 1.15 * s, 0.95 * s, col, 0.8); P.seg(ax, ay, hx, hy, 1.05 * s, 0.8 * s, sk.b, 0.8); P.mus(shx, shy, 1.5 * s, 1.35 * s, 0, T >= 3 ? C.iron : sk.b, 0.6); }
    mk(P, 'weaponN', { z: 0.6, zp: dN }); if (!pose.unarmed) WEAP.spear(P, hx, hy, wa, s * 1.05, T);
    mk(P, 'armN', { z: 0.6, zp: dN }); P.mus(hx, hy, 1.15 * s, 1.05 * s, 0, sk.b, 0.6);
    const c = finishS(S, 223 + (pose.walk || 0) * 3 + T * 7 + atk * 5);
    return { c, ax: ox + 15 * s, ay: oy + 24 * s, h: oy + 24 * s - (G2.hy - G2.hr), face: { x: G2.hx + 0.6 * s, y: G2.hy, r: 4 * s }, mount: { x: r.hx + 1.5 * s, y: r.hy, r: 4.5 * s } }; // (mount: the worg's own head, for the ragdoll's neck)
  }

  // ---------- GOBLIN STEAM-WALKERS ----------
  const cog = (P, x, y, r, col) => { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; P.e(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.28, r * 0.28, col); } P.se(x, y, r, r, col); P.e(x, y, r * 0.35, r * 0.35, shade(col, -0.45)); };
  const planks = (P, x, y, w, h, col, seams = 3, vertical = false) => { const t = tones(col); P.r(x, y, w, h, t.b); P.r(x, y + h - Math.max(1, h * 0.18), w, Math.max(1, h * 0.18), t.d); P.r(x, y, w, Math.max(1, h * 0.12), t.l);
    for (let k = 1; k < seams; k++) vertical ? P.r(x + (w * k) / seams, y, 1, h, t.dd) : P.r(x, y + (h * k) / seams, w, 1, t.dd); };
  const rivets = (P, x, y, w, n, col = C.stud) => { for (let k = 0; k < n; k++) P.px(x + (k + 0.5) * (w / n), y, col); };
  const smoke = (P, x, y, s, ph, n) => { for (let k = 0; k < n; k++) { const yy = y - (k * 3.2 + (ph % 4) * 0.8) * s, xx = x - k * 1.4 * s - (ph % 2) * 0.4 * s; P.e(xx, yy, (1.3 + k * 0.55) * s, (1.1 + k * 0.45) * s, k % 2 ? '#9a9aa0' : '#7e7e86'); } };
  function pilot(P, x, y, s, T, atk, sw, still) { // goblin pilot head + shoulders peeking out of the cab
    const sk = tones('#6ca83a'); mk(P, 'rider');
    P.p([[x - 2.4 * s, y + 1 * s], [x + 2.6 * s, y + 1 * s], [x + 2.2 * s, y + 4 * s], [x - 2.2 * s, y + 4 * s]], T >= 3 ? C.iron : C.leather);
    const G2 = { P, hx: x + 0.8 * s, hy: y - 1.8 * s, hr: 3 * s, atk, sk, u: s, still };
    headGob(G2, { eye: '#ffe24a' });
    if (T >= 3) helm.pot(G2);
    if (T >= 3 && G2.eye) eye2(P, ...G2.eye); // the eye shows under the helm
    P.r(G2.hx - G2.hr * 0.9, G2.hy - G2.hr * 0.2 - 0.3 * s, G2.hr * 2, Math.max(1, 0.6 * s), C.leatherD);
    P.se(G2.hx + G2.hr * 0.35, G2.hy - G2.hr * 0.2, 1.4 * s, 1.4 * s, '#8a6a3a'); P.e(G2.hx + G2.hr * 0.35, G2.hy - G2.hr * 0.2, 0.9 * s, 0.9 * s, '#8ad0ff');
    mk(P, 'rider'); P.l(x + 2 * s, y + 2 * s, x + 4.4 * s, y + 3.4 * s + sw * 0.6 * s, 1.4 * s, sk.b);
    P.l(x + 4.4 * s, y + 3.4 * s + sw * 0.6 * s, x + 4 * s, y + 6 * s, 1.1, C.ironD);
    return G2;
  }
  // GOBLIN STOMPER (brawler): wooden frame + mallet → iron patches, banded hammer, 2 stacks, headlamp → riveted plating, spiked hammer, furnace, 3 stacks, banner
  function stomperGen(pose, T) { const stk = []; // smokestack mouths (relative to the feet) for the live steam
    const s = K * (T >= 3 ? 1.12 : T >= 2 ? 1.05 : 1), W = Math.ceil(56 * s), H = Math.ceil(58 * s);
    const S = surf(W, H), P = S.P, atk = pose.atk || 0, ph = pose.walk || 0, sw = atk ? 0 : Math.sin(ph * Math.PI / 2);
    const GA = G.Gait && G.Gait.two(pose, { A: 8.4 * s, up: 4 * s, leg: 18 * s, bob: 2 * s, n: 2 * s, f: -1 * s, L: 9 * s, fc: 0.1 * s, z: 3 * s, kind: 'slab' }), cx = 24 * s, fy = 54 * s, bob = GA ? GA.bob - 1.4 * s : atk ? 0 : Math.abs(Math.cos(ph * Math.PI / 2)) * 1.2 * s;
    const cabY = fy - 30 * s - bob, cabW = 20 * s, cabH = 14 * s, cabX = cx - cabW / 2;
    const wood = C.wood;
    const stacks = T >= 3 ? 3 : T >= 2 ? 2 : 1; mk(P, 'saddle');
    for (let k = 0; k < stacks; k++) { const x = cabX + 1.4 * s + k * 3.2 * s, top = cabY - (8 + k * 1.6) * s; P.r(x, top, 2.4 * s, cabY - top + 2 * s, k === 0 ? C.ironD : C.iron); P.r(x - 0.6 * s, top, 3.6 * s, 1.4 * s, C.ironD); smoke(P, x + 1.2 * s, top - 1.8 * s, s, ph + k, 1); stk.push([x + 1.2 * s - cx, top - 1.8 * s - fy]); } // the plume itself is live smoke in battle, blown by the wind
    const leg = (off, front) => { const F = GA && (front ? GA.n : GA.f), hx = F ? cx + (front ? 1.6 : -1.6) * s : cx + off * 0.4, fx = F ? cx + F.X : cx + off * 1.2, col = front ? wood : shade(wood, -0.25), fy = 54 * s + (F ? F.y : 0), [kx, ky] = F ? G.Gait.knee(hx, cabY + cabH - 2 * s, fx, fy - 3 * s, 8.6 * s, 8.6 * s, 1) : [cx + off + 2 * s, fy - 12 * s];
      P.limb(hx, cabY + cabH - 2 * s, kx, ky, 4.4 * s, col); P.l(hx, cabY + cabH - 1 * s, kx, ky, 1.6 * s, T >= 2 ? C.steel : C.ironD);
      P.se(kx, ky, 2.4 * s, 2.4 * s, T >= 2 ? C.iron : C.ironD); P.limb(kx, ky, fx, fy - 3 * s, 4 * s, col);
      planks(P, fx - 4.4 * s, fy - 3.6 * s, 9 * s, 3.6 * s, front ? C.woodD : shade(C.woodD, -0.2), 2, true); if (T >= 2) rivets(P, fx - 4 * s, fy - 3 * s, 8 * s, 3, C.stud); };
    mk(P, 'legF'); leg(-sw * 4 * s - 3 * s, false);
    { const fx = cabX + cabW - 2.5 * s, fyy = cabY + 5.5 * s, hx = cabX + cabW + (atk === 1 ? 5.5 : 4) * s, hy = cabY + (atk === 1 ? 9.5 : 12.5) * s - sw * s; // the far arm: from behind the front edge of the cab, a stub with an iron knuckle
      mk(P, 'armF', { out: 0.25, root: [fx, fyy] }); P.limb(fx, fyy, hx, hy, 3 * s, shade(wood, -0.3)); P.se(hx, hy, 2.3 * s, 2.1 * s, shade(C.iron, -0.35)); }
    mk(P, 'legN'); leg(sw * 4 * s + 3 * s, true);
    mk(P, 'body', { zs: 1.25 }); planks(P, cabX, cabY, cabW, cabH, wood, 4);
    P.r(cabX - 1 * s, cabY - 1.4 * s, cabW + 2 * s, 2 * s, C.woodD);
    if (T >= 2) { P.r(cabX + 2 * s, cabY + 4 * s, 7 * s, 6 * s, C.ironD); rivets(P, cabX + 2 * s, cabY + 4.8 * s, 7 * s, 3); rivets(P, cabX + 2 * s, cabY + 9.2 * s, 7 * s, 3); }
    if (T >= 3) { P.r(cabX + 10 * s, cabY + 3 * s, 9 * s, 9 * s, C.iron); rivets(P, cabX + 10 * s, cabY + 4 * s, 9 * s, 4); P.r(cabX + 12 * s, cabY + 7.6 * s, 5 * s, 2.6 * s, '#ff8a20'); P.r(cabX + 12.6 * s, cabY + 8.2 * s, 3.8 * s, 1.2 * s, C.fireL); }
    cog(P, cabX + 5 * s, cabY + cabH - 3 * s, 2.6 * s, T >= 2 ? C.gold : C.iron);
    if (T >= 2) { P.e(cabX + cabW + 0.4 * s, cabY + 3 * s, 1.4 * s, 1.4 * s, '#fff0a0'); P.r(cabX + cabW - 0.8 * s, cabY + 1.6 * s, 1.4 * s, 2.8 * s, C.ironD); }
    const pl = pilot(P, cabX + cabW * 0.45, cabY - 2.8 * s, s, T, atk, sw);
    if (T >= 3) { mk(P, 'flat'); const x = cabX - 0.5 * s, top = cabY - 18 * s; P.l(x, cabY, x, top, 1.2, C.woodD); P.p([[x, top + 0.5 * s], [x - 5 * s, top + 1.6 * s + sw * 0.6 * s], [x, top + 4 * s]], '#2a7a2a'); }
    // (the near arm sits on the back half of the cab, in front of it all; wound up, the hammer stands up behind the pilot, clear of his face)
    const sa = atk === 1 ? -2 : atk === 2 ? 0.6 : 0.1 + sw * 0.1, shx = cabX + 5.5 * s, shy = cabY + 4.4 * s, aL = (atk === 1 ? 13 : atk === 2 ? 21 : 18.5) * s; // (a ram: it shoots out on the strike)
    const ex = shx + Math.cos(sa) * aL, ey = shy + Math.sin(sa) * aL;
    mk(P, 'armN', { z: 1.05, t: 0.6 }); { const o = shade(wood, -0.6); P.l(shx, shy, ex, ey, 5.4 * s, o); P.e(shx, shy, 3.6 * s, 3.6 * s, o); } mk(P, 'armN', { z: 1.05 }); P.se(shx, shy, 2.8 * s, 2.8 * s, C.iron); // (a dark contour, so the arm stands off the planks)
    P.limb(shx, shy, ex, ey, 3.6 * s, shade(wood, 0.16)); P.l(shx, shy, ex, ey, 1.2 * s, T >= 2 ? C.steel : C.ironD);
    const hl = (T >= 3 ? 7 : T >= 2 ? 6 : 5) * s, hw = (T >= 3 ? 4.2 : 3.4) * s, [nx, ny] = ang(sa + Math.PI / 2), [dx, dy] = ang(sa);
    const hp = [[ex - nx * hl * 0.5 - dx * hw * 0.5, ey - ny * hl * 0.5 - dy * hw * 0.5], [ex + nx * hl * 0.5 - dx * hw * 0.5, ey + ny * hl * 0.5 - dy * hw * 0.5], [ex + nx * hl * 0.5 + dx * hw * 0.5, ey + ny * hl * 0.5 + dy * hw * 0.5], [ex - nx * hl * 0.5 + dx * hw * 0.5, ey - ny * hl * 0.5 + dy * hw * 0.5]];
    mk(P, 'weaponN', { z: 1.05, t: 9, zs: 1.1 }); P.p(hp, T >= 3 ? C.iron : C.woodL);
    if (T >= 2) for (const f of [-0.3, 0.3]) P.l(ex + nx * hl * f - dx * hw * 0.5, ey + ny * hl * f - dy * hw * 0.5, ex + nx * hl * f + dx * hw * 0.5, ey + ny * hl * f + dy * hw * 0.5, 1.3 * s, T >= 3 ? C.steelL : C.iron);
    if (T >= 3) for (const f of [-0.5, 0, 0.5]) { const bx = ex + nx * hl * f + dx * hw * 0.5, by = ey + ny * hl * f + dy * hw * 0.5; P.p([[bx - nx * 0.6 * s, by - ny * 0.6 * s], [bx + dx * 2 * s, by + dy * 2 * s], [bx + nx * 0.6 * s, by + ny * 0.6 * s]], C.steelL); }
    const c = finishS(S, 241 + ph * 3 + T * 7 + atk * 5, { noise: 0.06 });
    return { c, ax: cx, ay: fy, h: fy - (pl.hy - pl.hr), face: { x: pl.hx + 0.5 * s, y: pl.hy, r: 4.6 * s }, stacks: stk };
  }
  // GOBLIN CANNON WALKER (ranged): wooden stilts + one small cannon → iron plate, bigger gun, ammo crate → twin cannons, gold bands, 2 stacks, war flag
  function cannonGen(pose, T) { const stk = []; // smokestack mouths (relative to the feet) for the live steam
    const s = K * (T >= 3 ? 1.1 : T >= 2 ? 1.05 : 1), W = Math.ceil(64 * s), H = Math.ceil(64 * s);
    const S = surf(W, H), P = S.P, atk = pose.atk || 0, ph = pose.walk || 0, sw = atk ? 0 : Math.sin(ph * Math.PI / 2);
    const GA = G.Gait && G.Gait.two(pose, { A: 9 * s, up: 4.6 * s, leg: 22 * s, bob: 2.2 * s, n: 2 * s, f: -1 * s, L: 9 * s, fc: 0.5 * s, z: 3 * s, kind: 'slab' }), cx = 26 * s, fy = 60 * s, bob = GA ? GA.bob - 1.6 * s : atk ? 0 : Math.abs(Math.cos(ph * Math.PI / 2)) * 1.4 * s;
    const recoil = atk === 2 ? -1.6 * s : 0;
    const bodyY = fy - 34 * s - bob, bW = 22 * s, bH = 11 * s, bX = cx - bW / 2 + recoil;
    const leg = (off, front) => { const F = GA && (front ? GA.n : GA.f), col = front ? C.wood : shade(C.wood, -0.25), hx = F ? cx + (front ? 1.4 : -1.4) * s : cx + off * 0.3 + recoil, fx = F ? cx + F.X : cx + off * 1.2, fy = 60 * s + (F ? F.y : 0), [kx, ky] = F ? G.Gait.knee(hx, bodyY + bH - 1 * s, fx, fy - 2.6 * s, 11 * s, 11 * s, -1) : [cx + off - 4 * s, fy - 16 * s];
      P.limb(hx, bodyY + bH - 1 * s, kx, ky, 3.4 * s, col); P.se(kx, ky, 2.2 * s, 2.2 * s, T >= 2 ? C.iron : C.ironD); P.limb(kx, ky, fx, fy - 2.6 * s, 3 * s, col);
      P.l(hx, bodyY + bH, kx, ky, 1.2 * s, C.ironD);
      P.p([[fx - 4 * s, fy], [fx + 5 * s, fy], [fx + 3 * s, fy - 3 * s], [fx - 3 * s, fy - 3 * s]], front ? C.woodD : shade(C.woodD, -0.25)); };
    mk(P, 'legF'); leg(-sw * 4 * s - 3 * s, false); mk(P, 'saddle');
    for (let k = 0; k < (T >= 3 ? 2 : 1); k++) { const x = bX + 1.6 * s + k * 3.4 * s, top = bodyY - (9 + k * 2) * s; P.r(x, top, 2.4 * s, bodyY - top + 1 * s, C.ironD); P.r(x - 0.6 * s, top, 3.6 * s, 1.4 * s, C.iron); smoke(P, x + 1.2 * s, top - 1.6 * s, s, ph + k, 1); stk.push([x + 1.2 * s - cx, top - 1.6 * s - fy]); }
    mk(P, 'legN'); leg(sw * 4 * s + 3 * s, true);
    mk(P, 'body', { zs: 1.05 }); P.se(cx + recoil, bodyY + bH * 0.5, bW * 0.55, bH * 0.62, C.wood);
    P.clipE(cx + recoil, bodyY + bH * 0.5, bW * 0.55, bH * 0.62, () => { for (let k = 1; k < 5; k++) P.r(bX + (bW * k) / 5, bodyY - 2 * s, 1, bH + 4 * s, C.woodD); });
    P.r(bX + 1 * s, bodyY + 1.6 * s, bW - 2 * s, 1.4 * s, C.ironD); P.r(bX + 1 * s, bodyY + bH - 2.4 * s, bW - 2 * s, 1.4 * s, C.ironD);
    if (T >= 2) { P.r(bX + 3 * s, bodyY + 3.4 * s, 8 * s, 5 * s, C.iron); rivets(P, bX + 3 * s, bodyY + 4 * s, 8 * s, 4);
      P.r(bX - 3 * s, bodyY + 3 * s, 5 * s, 5 * s, C.woodL); P.r(bX - 3 * s, bodyY + 4.8 * s, 5 * s, 1, C.woodD); for (let k = 0; k < 2; k++) P.se(bX - 1.8 * s + k * 2.4 * s, bodyY + 2.4 * s, 1.1 * s, 1.1 * s, '#30303a'); }
    cog(P, cx + recoil + 6 * s, bodyY + bH - 1 * s, 2.4 * s, T >= 2 ? C.gold : C.iron);
    let pl; const ca = atk === 1 ? -0.38 : -0.12, n = T >= 3 ? 2 : 1;
    for (let k = 0; k < n; k++) { if (k === n - 1) pl = pilot(P, bX + 5 * s, bodyY - 3.6 * s, s, T, atk, sw); // (the far cannon, the pilot, the near cannon)
      const by = bodyY + (k ? 1.6 : -1.4) * s + (n === 1 ? 0.6 * s : 0), bx = cx + recoil + 1 * s, L = (T >= 2 ? 15 : 12) * s, R = (T >= 2 ? 2.6 : 2.2) * s, [dx, dy] = ang(ca); mk(P, 'weaponN', { z: n === 1 ? 0 : k ? 0.5 : -0.5, t: 9, zs: 1 });
      P.l(bx, by, bx + dx * L, by + dy * L, R * 2, k ? C.ironD : C.iron);
      P.l(bx + dy * R * 0.5, by - dx * R * 0.5, bx + dx * L + dy * R * 0.5, by + dy * L - dx * R * 0.5, 1.1, C.steel);
      for (const f of [0.35, 0.95]) P.l(bx + dx * L * f - dy * R * 1.2, by + dy * L * f + dx * R * 1.2, bx + dx * L * f + dy * R * 1.2, by + dy * L * f - dx * R * 1.2, 1.6 * s, T >= 3 ? C.gold : C.ironD);
      P.se(bx, by, R * 1.3, R * 1.3, C.ironD);
      if (atk === 2) { const mx = bx + dx * (L + 2 * s), my = by + dy * (L + 2 * s); P.e(mx + 1.6 * s, my, 3.2 * s, 2.4 * s, '#ff8a20'); P.e(mx + 1.2 * s, my, 1.8 * s, 1.4 * s, C.fireL); }
    }
    if (T >= 3) { mk(P, 'flat'); const x = bX + bW - 1 * s, top = bodyY - 14 * s; P.l(x, bodyY, x, top, 1.2, C.woodD); P.p([[x, top + 0.5 * s], [x - 5 * s, top + 1.6 * s + sw * 0.6 * s], [x, top + 3.6 * s]], '#c02a2a'); }
    const c = finishS(S, 263 + ph * 3 + T * 7 + atk * 5, { noise: 0.06 });
    return { c, ax: cx, ay: fy, h: fy - (pl.hy - pl.hr), face: { x: pl.hx + 0.5 * s, y: pl.hy, r: 4.6 * s }, stacks: stk };
  }


  // ---------- GOBLIN GYROCOPTER (epic, ranged flyer): a small, hobbled-together whirlybird ----------
  // A patched barrel tub on crooked skids, held up by two mismatched rotor blades taped to a lashed-on mast: a kinked
  // two-piece tail boom tied together with rope, a rag (tin, flag) fin and a lopsided tail prop, a keg of fuel strapped to
  // its flank, an open engine coughing through a bent pipe, and a bucket swinging off the boom.
  // T1 scrap planks, a rag fin, a hand-cranked crossbow → T2 iron-banded but patched with odd plates, a bolt-magazine
  // repeater, a cracked windscreen + headlamp → T3 brass trim, twin repeaters, skull flag
  // It never quite holds still: every frame sits a pixel off and the rotor turns in uneven jerks (the frames cycle fast,
  // so it shudders); a sputter frame coughs black smoke (and f.sputter makes some live puffs black, js/fx.js).
  // Drawn smaller than the old gyrocopter (G.ART_SHRINK, which shrinks its footprint in battle too).
  G.ART_SHRINK = G.ART_SHRINK || {};
  G.ART_SHRINK.goblin_copter = G.ART_SHRINK.goblin_copter || [0.76, 0.76, 0.76];
  function copterGen(pose, T) { const stk = [];
    const s = K * (T >= 3 ? 1.08 : T >= 2 ? 1.04 : 1) * G.artScale('goblin_copter', T), W = Math.ceil(72 * s), H = Math.ceil(48 * s);
    const S = surf(W, H), P = S.P, atk = pose.atk || 0, ph = pose.walk || 0, wing = pose.wing || 0, shot = !!pose.shoot || atk === 2;
    const fi = wing ? 3 + wing : ph, JX = [0, 0.7, -0.5, 0.35, -0.4, 0.55][fi] * s, JY = [0, -0.6, 0.45, -0.25, 0.55, -0.45][fi] * s; // the shudder
    const sputter = fi === 2 || fi === 5;
    const cx = 36 * s + JX, fy = 46 * s, hullY = fy - 13 * s + JY, hW = 11.5 * s, hH = 6.6 * s;
    const hullC = T >= 2 ? C.iron : C.wood, trim = T >= 3 ? C.gold : T >= 2 ? C.ironD : C.woodD;
    const spin = wing ? (wing === 2 ? 1.5 : 0.2) + atk * 0.7 : [0, 0.45, 1.75, 2.25][ph] + atk * 0.9 + (pose.shoot ? 1.1 : 0); // rotor angle: uneven jerks
    const lash = (x, y, n = 2, vert = false) => { for (let k = 0; k < n; k++) vert ? P.r(x - 1 * s + k * 0.9 * s, y - 1.2 * s, Math.max(1, 0.6 * s), 2.4 * s, C.rope) : P.r(x - 1.2 * s, y - 1 * s + k * 0.9 * s, 2.4 * s, Math.max(1, 0.6 * s), C.rope); };
    // ---- the tail: a kinked boom in two odd pieces, roped at the joint
    const b0x = cx - 7.5 * s, b0y = hullY - 1.4 * s, kx = cx - 16 * s, ky = hullY - 2.2 * s, tx = cx - 24 * s, ty = hullY - 5 * s;
    mk(P, 'tail'); P.l(b0x, b0y, kx, ky, 2.8 * s, T >= 2 ? C.ironD : C.woodD); P.l(b0x, b0y - 1 * s, kx, ky - 1 * s, 1, T >= 2 ? C.steelD : C.woodL);
    P.l(kx + 0.5 * s, ky, tx, ty, 2 * s, T >= 2 ? C.rust : C.leather); P.l(kx, ky - 0.8 * s, tx, ty - 0.8 * s, 1, T >= 2 ? C.rustD : C.leatherL);
    lash(kx, ky - 0.2 * s, 3, true);
    // a bucket swinging off the boom on a rope (it sways with the shudder)
    { const hx = cx - 12.5 * s, hy = hullY - 1.8 * s, bx = hx - JX * 1.6 - 0.6 * s, by = hy + 6.5 * s;
      P.l(hx, hy, bx, by - 1.6 * s, 1, C.rope);
      P.p([[bx - 1.7 * s, by - 1.6 * s], [bx + 1.7 * s, by - 1.6 * s], [bx + 1.2 * s, by + 1.2 * s], [bx - 1.2 * s, by + 1.2 * s]], T >= 2 ? C.iron : C.woodD);
      P.r(bx - 1.7 * s, by - 1.6 * s, 3.4 * s, Math.max(1, 0.6 * s), T >= 2 ? C.steel : C.woodL); P.r(bx - 1.2 * s, by + 0.4 * s, 2.4 * s, Math.max(1, 0.5 * s), T >= 2 ? C.ironD : C.ironD); }
    // the fin: a torn rag (T1), a tin sheet riveted on (T2), a red skull flag (T3)
    mk(P, 'flat');
    if (T >= 3) { P.p([[tx + 1 * s, ty], [tx - 1.6 * s, ty - 6.2 * s], [tx + 3.2 * s, ty - 5.2 * s], [tx + 3.6 * s, ty - 1 * s]], C.redD); P.px(tx + 1 * s, ty - 3.6 * s, C.bone); P.px(tx + 1.8 * s, ty - 3.6 * s, C.bone); P.px(tx + 1.4 * s, ty - 2.8 * s, C.bone); }
    else if (T >= 2) { P.p([[tx + 1 * s, ty], [tx - 2 * s, ty - 5.4 * s], [tx + 1.2 * s, ty - 5.8 * s], [tx + 3.4 * s, ty - 0.8 * s]], C.steelD); P.px(tx + 0.2 * s, ty - 3.4 * s, C.stud); P.px(tx + 1.6 * s, ty - 1.8 * s, C.stud); P.px(tx - 0.6 * s, ty - 4.6 * s, C.rust); }
    else { P.p([[tx + 1 * s, ty], [tx - 2.4 * s, ty - 5.6 * s], [tx - 0.4 * s, ty - 4.4 * s], [tx + 0.6 * s, ty - 6 * s], [tx + 3.2 * s, ty - 1 * s]], C.cloth); P.l(tx - 1.4 * s, ty - 4.6 * s, tx + 0.8 * s, ty - 0.6 * s, 1, shade(C.cloth, -0.3)); }
    // a lopsided tail prop: three blades, none the same length (one snapped short)
    { const a = spin * 1.9; mk(P, 'flat', { z: 0.001, zp: 1.5 }); P.l(tx, ty, tx + Math.cos(a) * 3 * s, ty + Math.sin(a) * 3 * s, 1, C.wood); P.l(tx, ty, tx - Math.cos(a + 0.35) * 1.8 * s, ty - Math.sin(a + 0.35) * 1.8 * s, 1, C.iron); // one blade, and a stub of tin where the other snapped
      P.se(tx, ty, 0.9 * s, 0.9 * s, trim); }
    // ---- skids: a bent stick behind, an iron strut in front, a rail patched from a plank, lashed where they meet
    mk(P, 'legN', { z: 0.8, mirror: true }); P.l(cx - 5 * s, hullY + hH * 0.55, cx - 6.6 * s, fy - 1.4 * s, 1.1 * s, shade(C.woodD, -0.2));
    P.l(cx + 4.5 * s, hullY + hH * 0.55, cx + 5.4 * s, fy - 1.8 * s, 1.2 * s, C.ironD);
    P.l(cx - 10.5 * s, fy - 0.9 * s, cx - 1 * s, fy - 1.3 * s, 1.3 * s, C.woodD); P.l(cx - 1.5 * s, fy - 1.3 * s, cx + 8.5 * s, fy - 1.6 * s, 1.2 * s, C.ironD);
    P.l(cx + 8.5 * s, fy - 1.6 * s, cx + 10.4 * s, fy - 3.6 * s, 1.1 * s, C.ironD); lash(cx - 1.2 * s, fy - 1.3 * s, 2, true); lash(cx - 6.4 * s, fy - 1.4 * s, 1, true);
    // ---- the open engine on the hull's back, coughing through a bent pipe
    { const ex = cx - 8 * s, ey = hullY - hH + 0.6 * s; mk(P, 'saddle');
      P.r(ex - 1.8 * s, ey - 3 * s, 4.4 * s, 3.4 * s, C.ironD); P.r(ex - 1.4 * s, ey - 2.6 * s, 3.6 * s, Math.max(1, 0.8 * s), C.iron); P.px(ex + 1.6 * s, ey - 1 * s, C.fire); P.px(ex - 0.6 * s, ey - 1 * s, T >= 3 ? C.gold : C.steel);
      const p1x = ex + 0.4 * s, p1y = ey - 3.2 * s, p2x = ex - 0.6 * s, p2y = ey - 7 * s, p3x = ex - 2.6 * s, p3y = ey - 8.2 * s; // the pipe: up, kinked, then crooked back
      P.l(p1x, p1y, p2x, p2y, 1.6 * s, C.ironD); P.l(p2x, p2y, p3x, p3y, 1.5 * s, C.rustD); P.px(p2x, p2y, C.rust);
      if (sputter) { for (const [dx, dy, r, col] of [[-1.2, -0.6, 1.5, '#2a2a30'], [-2.6, -2, 1.9, '#3a3a42'], [-1.4, -3.4, 1.3, '#2a2a30']]) P.e(p3x + dx * s, p3y + dy * s, r * s, r * 0.85 * s, col); }
      else smoke(P, p3x - 0.6 * s, p3y - 1 * s, s * 0.6, ph + wing, 1);
      stk.push([p3x - 0.8 * s - 36 * s, p3y - 1 * s - fy]); }
    // ---- the hull: a stout barrel tub, patched with whatever was lying about
    mk(P, 'body', { zs: 1.05 }); P.se(cx, hullY, hW, hH, hullC);
    P.clipE(cx, hullY, hW, hH, () => {
      if (T === 1) { for (let k = -3; k <= 3; k++) P.r(cx + (k * 3.7 + (k === 1 ? 0.6 : 0)) * s, hullY - hH, 1, hH * 2, C.woodD); P.r(cx + 4.3 * s, hullY - hH, 3 * s, hH * 2, shade(C.wood, 0.12)); P.r(cx + 4.3 * s, hullY - hH, 1, hH * 2, C.woodD); } // (one board newer than the rest)
      else { P.e(cx + hW * 0.4, hullY + hH * 0.45, hW * 0.9, hH * 0.6, shade(hullC, -0.22)); P.e(cx - hW * 0.35, hullY - hH * 0.55, hW * 0.6, hH * 0.35, shade(hullC, 0.18)); }
      // odd plates nailed over the holes: a tin square (T1), mismatched panels (T2+)
      if (T === 1) { P.r(cx - 5.6 * s, hullY - 4.2 * s, 4.2 * s, 3.4 * s, C.iron); P.r(cx - 5.6 * s, hullY - 4.2 * s, 4.2 * s, Math.max(1, 0.6 * s), C.steel); for (const [dx, dy] of [[-5.1, -3.5], [-2, -3.5], [-5.1, -1.4], [-2, -1.4]]) P.px(cx + dx * s, hullY + dy * s, C.stud); }
      else { P.r(cx - 7 * s, hullY - 4.4 * s, 5 * s, 4 * s, C.rust); P.r(cx + 2.6 * s, hullY + 1.2 * s, 5.6 * s, 3.6 * s, T >= 3 ? shade(C.iron, 0.16) : C.steelD);
        for (const [dx, dy] of [[-6.4, -3.8], [-2.6, -3.8], [-6.4, -1], [3.2, 1.8], [7.4, 1.8], [3.2, 4.2]]) P.px(cx + dx * s, hullY + dy * s, C.stud); }
      // the bands, one of them knocked crooked
      P.l(cx - hW, hullY - 1.8 * s, cx + hW, hullY - 0.9 * s, 1.1 * s, trim); P.r(cx - hW, hullY + hH * 0.5, hW * 2, 1.1 * s, trim); });
    if (T === 1) { P.r(cx + 1.4 * s, hullY + 2.2 * s, 3.2 * s, 2.2 * s, C.cloth); P.px(cx + 2 * s, hullY + 2.8 * s, shade(C.cloth, -0.3)); P.px(cx + 3.8 * s, hullY + 3.6 * s, shade(C.cloth, -0.3)); } // a rag stuffed in a hole
    if (T >= 2) rivets(P, cx - hW * 0.7, hullY - 0.4 * s, hW * 1.2, 5, T >= 3 ? C.goldL : C.stud);
    // a keg of fuel slung under the belly on rope, its bung corked
    { const kx2 = cx - 1.5 * s, ky2 = fy - 4.4 * s, kw = 7.4 * s, kh = 3 * s; mk(P, 'saddle');
      P.l(kx2 - 2.4 * s, hullY + hH - 0.8 * s, kx2 - 2.6 * s, ky2 - kh / 2, 1, C.rope); P.l(kx2 + 2.4 * s, hullY + hH - 0.8 * s, kx2 + 2.2 * s, ky2 - kh / 2, 1, C.rope);
      P.se(kx2, ky2, kw / 2, kh / 2, T >= 3 ? C.leather : C.woodL); P.r(kx2 - 2.1 * s, ky2 - kh / 2, Math.max(1, 0.7 * s), kh, C.ironD); P.r(kx2 + 1.5 * s, ky2 - kh / 2, Math.max(1, 0.7 * s), kh, C.ironD);
      P.px(kx2 - 0.2 * s, ky2 - kh / 2, C.woodD); }
    // ---- the mast: a crooked post, splinted and roped together
    const mx = cx + 0.6 * s, my = hullY - hH - 5.6 * s, mb = hullY - hH + 1 * s, mtx = mx + 0.9 * s;
    mk(P, 'flat', { t: 1.2 }); P.l(mx, mb, mtx, my, 1.6 * s, C.ironD); P.l(mx - 0.6 * s, mb, mtx - 0.6 * s, my + 1 * s, 1, C.steel);
    P.l(mx + 1.3 * s, mb - 0.4 * s, mx + 1.4 * s, mb - 3.8 * s, 1, C.woodL); lash(mx + 0.6 * s, mb - 1 * s, 2); lash(mx + 0.8 * s, mb - 3.2 * s, 1);
    // ---- the pilot in the open cockpit (goggles on), a cracked windscreen at T2+
    const pl = pilot(P, cx + 3.5 * s, hullY - hH - 1.2 * s, s, T, atk, 0, true);
    if (T >= 2) { mk(P, 'flat', { t: 3.5 * s, zs: 9 }); P.l(cx + 8.6 * s, hullY - hH + 0.6 * s, cx + 10 * s, hullY - hH - 3 * s, 1.2 * s, '#a8d8f0'); P.l(cx + 10 * s, hullY - hH - 3 * s, cx + 9 * s, hullY - hH - 3.3 * s, 1, C.ironD); P.px(cx + 9.4 * s, hullY - hH - 1.4 * s, C.white); P.px(cx + 9 * s, hullY - hH - 0.8 * s, C.ironD); }
    // ---- the nose crossbow (twin repeaters at T3), lashed on
    const n = T >= 3 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const bx = cx + hW - 2.4 * s + (shot ? -1 * s : 0), by = hullY + (n === 2 ? (k ? 1.8 : -1.4) : 0.4) * s, L = (T >= 2 ? 7.5 : 6.5) * s; mk(P, 'weaponN', { z: n === 1 ? 0 : k ? 0.45 : -0.45, t: 1.2 });
      P.l(bx, by, bx + L, by + 0.3 * s, 1.8 * s, k ? C.woodD : C.wood); P.l(bx, by - 0.6 * s, bx + L, by - 0.3 * s, 1, C.woodL);
      const fx = bx + L - 1.5 * s, arm = shot ? 2.4 * s : 3 * s; // the bow arms flex back as it looses
      P.l(fx, by, fx - 1.4 * s, by - arm, 1.2 * s, T >= 2 ? C.steelD : C.woodD); P.l(fx, by, fx - 1.4 * s, by + arm, 1.2 * s, T >= 2 ? C.steelD : C.woodD);
      const sx = shot ? fx - 1.5 * s : bx + 2.4 * s; P.l(fx - 1.4 * s, by - arm, sx, by, 1, C.rope); P.l(fx - 1.4 * s, by + arm, sx, by, 1, C.rope);
      if (!shot) { P.l(sx, by, fx + 2.4 * s, by, 1, C.woodL); P.px(fx + 2.6 * s, by, T >= 2 ? C.steel : C.bone); }
      else if (atk === 2 || pose.shoot) { P.px(fx + 2.8 * s, by, C.fireL); P.px(fx + 4 * s, by, '#e8e0c0'); }
      if (T >= 2) { P.r(bx + 1.8 * s, by - 3 * s, 2.8 * s, 2.2 * s, C.ironD); P.r(bx + 2.2 * s, by - 2.6 * s, 2 * s, 0.6 * s, C.woodL); }
      if (k === 0) lash(bx + 1 * s, by, 2, true);
    }
    if (T >= 2) { mk(P, 'saddle'); P.e(cx + hW + 0.2 * s, hullY + 3 * s, 1.2 * s, 1.2 * s, '#fff0a0'); P.px(cx + hW + 0.8 * s, hullY + 2.6 * s, C.white); P.l(cx + hW - 1.2 * s, hullY + 3.2 * s, cx + hW + 1.4 * s, hullY + 3.2 * s, 1, C.rope); } // headlamp, tied on
    // ---- the rotor: two blades that don't match (one longer, one a different board), tips sagging, the hub bound with rope
    const L1 = 20 * s, L2 = 16.5 * s; mk(P, 'flat', { z: 0.001, zp: 0, mirror: true, out: 0.7, root: [mtx, my] }); // (it sweeps a disc: turned, the blades cross)
    P.l(mtx - L2 * 0.92, my + 0.5 * s, mtx - 1.6 * s, my - 0.2 * s, 1, '#cfc8b4'); P.l(mtx + 1.6 * s, my - 0.4 * s, mtx + L1 * 0.94, my - 0.9 * s, 1, '#cfc8b4'); // the blur: a lopsided disc, one side dipping
    for (let k = 0; k < 2; k++) { const a = spin + k * Math.PI + (k ? 0.18 : 0), L = k ? L2 : L1, ex = mtx + Math.cos(a) * L, ey = my + Math.sin(a) * 1.2 * s + Math.abs(Math.cos(a)) * (k ? 1.3 : 0.7) * s;
      const mxp = mtx + Math.cos(a) * L * 0.55, myp = my + Math.sin(a) * 0.7 * s; // each blade bends down at its middle
      const col = k ? (T >= 2 ? C.steel : C.leatherL) : (Math.sin(a) > 0 ? C.wood : C.woodD);
      P.l(mtx, my, mxp, myp, 1.5 * s, col); P.l(mxp, myp, ex, ey, 1.3 * s, col);
      if (k) P.px(mtx + Math.cos(a) * L * 0.3, my + Math.sin(a) * 0.4 * s, C.rope); // a strip of rope tape round the patched blade
      if (T >= 2 && !k) P.px(ex, ey, T >= 3 ? C.gold : C.iron); }
    P.se(mtx, my, 1.7 * s, 1.1 * s, trim); P.r(mtx - 1.2 * s, my - 0.3 * s, 2.4 * s, Math.max(1, 0.6 * s), C.rope);
    const c = finishS(S, 311 + ph * 3 + T * 7 + atk * 5 + wing * 2, { noise: 0.05 });
    return { c, ax: 36 * s, ay: fy, h: fy - my + 2 * s, face: { x: pl.hx + 0.5 * s, y: pl.hy, r: 4.4 * s / G.artScale('goblin_copter', T) }, stacks: stk, sputter: 1 }; // (face r at the old size: card portraits keep their zoom and show more of the machine)
  }

  // ---------- GOBLIN WAR-BLIMP (legendary flyer): a patched gas-bag lashed over a wooden gondola, a stern propeller and a bomb bay ----------
  // T1 stitched hides and rope, a rowing-boat gondola → T2 striped canvas, iron ribs, a crow's nest → T3 riveted armour panels, gold trim, twin props, war banners
  function blimpGen(pose, T) { const stk = [];
    const s = K * (T >= 3 ? 1.06 : T >= 2 ? 1.03 : 1) * G.artScale('goblin_blimp', T), W = Math.ceil(98 * s), H = Math.ceil(64 * s);
    const S = surf(W, H), P = S.P, atk = pose.atk || 0, ph = pose.walk || 0, wing = pose.wing || 0;
    const cx = 48 * s, fy = 62 * s, bob = wing === 2 ? 0.7 * s : 0;
    const bag = T >= 3 ? '#8c6e50' : T >= 2 ? '#cdb48a' : '#a8885e', bagT = tones(bag), fin = T >= 3 ? C.redD : T >= 2 ? '#b0262c' : '#7a5a34';
    const ex = cx - 3 * s, ey = fy - 42 * s + bob, eW = 37 * s, eH = 13.5 * s;
    // tail fins (behind the bag)
    mk(P, 'flat', { z: 0.001, mirror: true, out: 0.6, root: [ex - eW + 6 * s, ey] }); P.p([[ex - eW + 6 * s, ey - 3 * s], [ex - eW - 6 * s, ey - 13 * s], [ex - eW - 7 * s, ey - 11 * s], [ex - eW - 2 * s, ey - 1 * s]], fin);
    P.p([[ex - eW + 6 * s, ey + 3 * s], [ex - eW - 6 * s, ey + 12 * s], [ex - eW - 7 * s, ey + 10 * s], [ex - eW - 2 * s, ey + 1 * s]], shade(fin, -0.25));
    // the envelope
    mk(P, 'body', { zs: 1 }); P.se(ex, ey, eW, eH, bag);
    // painted bands and patches, drawn twice: lit, then again in shadow inside the belly's shadow, so the shading wraps them
    const stripeC = T >= 3 ? '#7a1a1e' : '#b0262c', skin = (shadow) => { const d = (c) => (shadow ? shade(c, -0.26) : c);
      P.e(ex, ey, eW, eH, d(bag));
      for (let k = -4; k <= 4; k++) { const x = ex + k * 8 * s; P.l(x, ey - eH, x + (k > 0 ? 1 : -1) * Math.abs(k) * 0.6 * s, ey + eH, 1, shade(d(bag), -0.22)); } // gore seams
      if (T >= 2) for (const k of [-2, 1]) P.r(ex + k * 8 * s + 1 * s, ey - eH, 7 * s, eH * 2, d(stripeC));
      if (T === 1) { P.r(ex - 14 * s, ey - 6 * s, 7 * s, 5 * s, d('#8a6a44')); P.r(ex + 9 * s, ey + 1 * s, 6 * s, 4 * s, d('#7e5a3a')); for (let k = 0; k < 4; k++) { P.px(ex - 13 * s + k * 1.6 * s, ey - 6.4 * s, C.rope); P.px(ex + 9.6 * s + k * 1.4 * s, ey + 0.6 * s, C.rope); } }
      if (T >= 3) for (const k of [-3, 0, 3]) { P.r(ex + k * 8 * s - 2.5 * s, ey - 3 * s, 5 * s, 7 * s, d(C.iron)); rivets(P, ex + k * 8 * s - 2.5 * s, ey - 2.2 * s, 5 * s, 3, C.stud); rivets(P, ex + k * 8 * s - 2.5 * s, ey + 3 * s, 5 * s, 3, C.stud); } };
    P.clipE(ex, ey, eW, eH, () => { skin(false); P.clipE(ex + eW * 0.12, ey + eH * 0.95, eW * 1.1, eH * 0.62, () => skin(true)); P.e(ex - eW * 0.25, ey - eH * 0.72, eW * 0.55, eH * 0.18, bagT.l); });
    P.se(ex + eW - 2 * s, ey, 3 * s, 4.5 * s, T >= 3 ? C.gold : C.iron); // nose cap
    for (const f of [-0.55, 0, 0.55]) P.l(ex + eW * f - 3 * s, ey + eH * 0.92 - Math.abs(f) * 3 * s, ex + eW * f + 3 * s, ey + eH * 0.92 - Math.abs(f) * 3 * s, 1.2 * s, C.rope); // the cargo net's lashing
    // the gondola, hung on ropes
    const gy = fy - 19 * s + bob, gW = 16 * s, gx = cx + 1 * s; mk(P, 'flat', { z: 0.25, mirror: true });
    for (const f of [-0.8, -0.3, 0.3, 0.8]) P.l(gx + gW * f, gy - 2 * s, ex + eW * f * 0.7, ey + eH * 0.85, 1, C.rope);
    // crew: a lookout and the pilot (the face), plus a bombardier at T2+
    const crew = [pilot(P, gx - 9 * s, gy - 4.6 * s, s * 0.9, T, 0, 0, true)];
    if (T >= 2) crew.push(pilot(P, gx - 2 * s, gy - 4.8 * s, s * 0.9, T, atk, 0, true));
    const pl = pilot(P, gx + 6.5 * s, gy - 5 * s, s, T, atk, 0, true);
    // the hull of the gondola
    const hull = [[gx - gW, gy - 3 * s], [gx + gW, gy - 3 * s], [gx + gW - 3 * s, gy + 5 * s], [gx - gW + 4 * s, gy + 5 * s]];
    mk(P, 'saddle', { zs: 1.6 }); P.p(hull, C.wood); P.clipP(hull, () => { for (let k = 0; k < 3; k++) P.r(gx - gW, gy - 1 * s + k * 2.4 * s, gW * 2, 1, C.woodD); P.r(gx - gW, gy + 3 * s, gW * 2, 3 * s, C.woodD); });
    P.r(gx - gW - 0.5 * s, gy - 3.8 * s, gW * 2 + 1 * s, 1.4 * s, T >= 3 ? C.gold : C.woodD);
    if (T >= 2) rivets(P, gx - gW + 2 * s, gy + 1.6 * s, gW * 2 - 4 * s, 7, C.stud);
    cog(P, gx - 10 * s, gy + 1.2 * s, 1.8 * s, T >= 3 ? C.gold : C.iron);
    // sandbags hanging off the rail
    for (const f of [-0.6, 0.15]) { P.l(gx + gW * f, gy - 3 * s, gx + gW * f, gy + 1 * s, 1, C.rope); P.se(gx + gW * f, gy + 2.2 * s, 1.5 * s, 1.8 * s, '#b09a6a'); }
    // a chimney (live smoke in battle)
    { const x = gx - 13.5 * s, top = gy - 11 * s; mk(P, 'saddle'); P.r(x, top, 2 * s, 8 * s, C.ironD); P.r(x - 0.5 * s, top, 3 * s, 1.2 * s, C.iron); smoke(P, x + 1 * s, top - 1.4 * s, s * 0.7, ph + wing, 1); stk.push([x + 1 * s - cx, top - 1.4 * s - fy]); }
    // the stern propeller(s), blades seen edge-on
    const spin = wing ? (wing === 2 ? 1.3 : 0.2) : ph * 0.8 + atk * 0.7;
    for (let q = 0; q < (T >= 3 ? 2 : 1); q++) { const px0 = gx - gW - 3 * s, py0 = gy - 1 * s - q * 5 * s; mk(P, 'flat', { z: 0.001, mirror: true, out: 0.8, root: [px0, py0] });
      P.l(gx - gW + 1 * s, py0, px0, py0, 1.4 * s, C.ironD);
      for (let k = 0; k < 2; k++) { const a = spin + k * Math.PI + q; P.l(px0, py0, px0 + Math.cos(a) * 1.2 * s, py0 + Math.sin(a) * 5.5 * s, 1.6 * s, k ? C.woodD : C.wood); }
      P.se(px0, py0, 1.2 * s, 1.2 * s, T >= 3 ? C.gold : C.iron); }
    // the bomb bay: a bomb hanging ready, then dropping clear
    const bbx = gx + 2 * s, bby = gy + 5 * s;
    mk(P, 'saddle'); P.r(bbx - 3 * s, bby - 0.8 * s, 6 * s, 1.4 * s, C.ironD);
    if (atk === 1) { P.l(bbx, bby, bbx, bby + 2.4 * s, 1, C.rope); P.se(bbx, bby + 4.6 * s, 2.6 * s, 2.6 * s, '#30303a'); P.px(bbx + 1.4 * s, bby + 2.4 * s, C.fireL); }
    else if (atk === 2) { P.se(bbx + 0.6 * s, bby + 7.5 * s, 2.6 * s, 2.6 * s, '#30303a'); P.l(bbx + 1.6 * s, bby + 5.3 * s, bbx + 2.4 * s, bby + 4.2 * s, 1, C.rope); P.px(bbx + 2.6 * s, bby + 3.8 * s, C.fire); P.px(bbx + 3 * s, bby + 3.3 * s, C.fireL); }
    // T3 war banners streaming from the envelope
    if (T >= 3) for (const f of [-0.45, 0.35]) { const bx = ex + eW * f, by = ey + eH * 0.9; mk(P, 'flat', { z: 0.3, mirror: true }); P.l(bx, by - 1 * s, bx, by + 7 * s, 1, C.ironD); P.p([[bx, by], [bx - 4 * s - (ph % 2) * 0.6 * s, by + 1.4 * s], [bx - 3 * s, by + 3 * s], [bx - 4.4 * s, by + 4.6 * s], [bx, by + 5.6 * s]], '#2a7a2a'); }
    const c = finishS(S, 337 + ph * 3 + T * 7 + atk * 5 + wing * 2, { noise: 0.05 });
    return { c, ax: cx, ay: fy, h: fy - (ey - eH), face: { x: pl.hx + 0.5 * s, y: pl.hy, r: 4.6 * s }, stacks: stk };
  }

  // ---------- GOBLIN SIEGE MECH (mythic): a riveted iron colossus on piston legs, a cannon on each shoulder, wrecking-claw arms ----------
  // A goblin war-chief rides in the glass-fronted cab, the furnace glowing in the chest grille and three stacks belching smoke.
  // Hybrid: it shells the enemy with its shoulder cannons (the shoot frame recoils both barrels) and smashes anything that closes
  // in with its claws (atk 1 hauls the front arm back and up, atk 2 hammers it down). T2 adds gold bands and spikes, T3 a banner.
  function mechGen(pose, T) { const stk = [];
    const s = K * (T >= 3 ? 1.08 : T >= 2 ? 1.04 : 1) * G.artScale('goblin_mech', T), W = Math.ceil(118 * s), H = Math.ceil(104 * s);
    const S = surf(W, H), P = S.P, atk = pose.atk || 0, ph = pose.walk || 0, shot = !!pose.shoot, sw = atk || shot ? 0 : Math.sin(ph * Math.PI / 2);
    const GA = G.Gait && G.Gait.two(pose, { A: 14 * s, up: 7 * s, leg: 34 * s, cad: 0.85, bob: 3 * s, n: 4 * s, f: -3 * s, L: 23.6 * s, fc: 2.8 * s, z: 9.6 * s, kind: 'mech' }), cx = 52 * s, fy = 100 * s, bob = GA ? GA.bob - 2 * s : atk || shot ? 0 : Math.abs(Math.cos(ph * Math.PI / 2)) * 1.6 * s;
    const iron = C.iron, ironT = tones(iron), plate = T >= 2 ? '#6e737c' : iron, band = T >= 2 ? C.gold : C.ironD;
    const bodyY = fy - 62 * s - bob, bW = 34 * s, bH = 30 * s, bX = cx - bW / 2 + (atk === 2 ? 2 * s : 0);
    // legs: hip piston → knee joint → shin piston → splayed iron foot
    const leg = (off, front) => { const F = GA && (front ? GA.n : GA.f), col = front ? iron : shade(iron, -0.28), hx = F ? cx + (front ? 4 : -4) * s : cx + off * 0.45, hy = bodyY + bH - 3 * s, fx = F ? cx + F.X : cx + off * 1.25, fy = 100 * s + (F ? F.y : 0), fyy = fy - 5 * s, [kx, ky] = F ? G.Gait.knee(hx, hy, fx, fyy, 16 * s, 16 * s, 1) : [cx + off + 5 * s, fy - 26 * s];
      P.limb(hx, hy, kx, ky, 10 * s, col); P.l(hx + 2 * s, hy, kx + 2 * s, ky, 2.2 * s, front ? C.steel : C.steelD); // the hydraulic ram
      P.se(kx, ky, 5.4 * s, 5.4 * s, front ? plate : shade(plate, -0.25)); P.se(kx, ky, 2 * s, 2 * s, band);
      P.limb(kx, ky, fx, fyy, 9 * s, col); for (let k = 1; k < 3; k++) P.r(kx + (fx - kx) * k / 3 - 4.6 * s, ky + (fyy - ky) * k / 3, 9.2 * s, 1.2 * s, shade(col, -0.35));
      const ft = [[fx - 10 * s, fy], [fx + 12 * s, fy], [fx + 9 * s, fy - 6 * s], [fx - 7 * s, fy - 6 * s]]; P.p(ft, front ? C.ironD : shade(C.ironD, -0.3));
      P.r(fx - 9 * s, fy - 6.4 * s, 19 * s, 1.4 * s, front ? C.steelD : shade(C.steelD, -0.3)); for (let k = 0; k < 3; k++) P.p([[fx + 9 * s + k * 0.6 * s, fy - 4.4 * s + k * 1.4 * s], [fx + 13.5 * s, fy - 2.6 * s + k * 1.4 * s], [fx + 9.4 * s, fy - 2 * s + k * 1.4 * s]], C.steel); // toe claws
      if (front) rivets(P, fx - 6 * s, fy - 3.4 * s, 14 * s, 5, C.stud); };
    mk(P, 'legF', { z: -0.75 }); leg(-sw * 7 * s - 6 * s, false);
    // shoulder cannons: one on each shoulder, aimed forward; the shoot frame kicks them back with a muzzle flash
    const can = (front) => { const rx = (front ? bX + 11 * s : bX + bW - 8 * s) + (shot ? -2.4 * s : 0), ry = bodyY - (front ? 3 : 6) * s, L = front ? 23 * s : 18 * s, R = front ? 3.4 * s : 3 * s, ca = shot ? -0.1 : -0.04, [dx, dy] = ang(ca);
      P.se(rx, ry + 2 * s, 4.6 * s, 3.6 * s, front ? C.ironD : shade(C.ironD, -0.3)); // the mount
      P.l(rx, ry, rx + dx * L, ry + dy * L, R * 2, front ? iron : shade(iron, -0.3)); P.l(rx, ry - R * 0.5, rx + dx * L, ry + dy * L - R * 0.5, 1.2, front ? C.steel : C.steelD);
      for (const f of [0.3, 0.97]) P.l(rx + dx * L * f, ry + dy * L * f - R * 1.25, rx + dx * L * f, ry + dy * L * f + R * 1.25, 2 * s, band);
      if (shot) { const mx = rx + dx * (L + 3 * s), my = ry + dy * (L + 3 * s); P.e(mx + 2.4 * s, my, 4.6 * s, 3.4 * s, '#ff8a20'); P.e(mx + 1.6 * s, my, 2.6 * s, 2 * s, C.fireL); P.e(mx - 2 * s, my - 4 * s, 3 * s, 2.4 * s, '#8a8a8e'); } };
    mk(P, 'weaponF', { z: -0.72, t: 9, zs: 1 }); can(false); mk(P, 'saddle');
    // stacks at the back (live smoke in battle)
    for (let k = 0; k < 3; k++) { const x = bX - 1 * s + k * 4.4 * s, top = bodyY - (12 + k * 2.5) * s; P.r(x, top, 3.2 * s, bodyY - top + 3 * s, k === 1 ? C.iron : C.ironD); P.r(x - 0.8 * s, top, 4.8 * s, 1.8 * s, k === 1 ? C.ironD : C.iron); if (T >= 2) P.r(x - 0.3 * s, top + 4 * s, 3.8 * s, 1.2 * s, band); smoke(P, x + 1.6 * s, top - 1.8 * s, s, ph + k, 1); stk.push([x + 1.6 * s - cx, top - 1.8 * s - fy]); }
    // the back arm (behind the body)
    const arm = (front) => {
      const shx = front ? bX + 9.5 * s : bX + bW - 4 * s, shy = bodyY + 7 * s; // (the near shoulder on the back half of the hull, the far one behind its front edge)
      const a1 = atk === 1 ? (front ? -2.35 : 1.0) : atk === 2 ? (front ? 0.8 : 1.5) : (front ? 1.38 : 1.5) + (front ? 1 : -1) * sw * 0.12;
      const L1 = 17 * s, ex = shx + Math.cos(a1) * L1, ey = shy + Math.sin(a1) * L1;
      const a2 = atk === 1 ? (front ? -1.4 : 0.6) : atk === 2 ? (front ? 0.45 : 0.8) : (front ? 0.3 : 0.7);
      const L2 = 16 * s, hx = ex + Math.cos(a2) * L2, hy = ey + Math.sin(a2) * L2, col = front ? shade(iron, 0.08) : shade(iron, -0.3);
      if (front) { const o = shade(iron, -0.62); mk(P, 'armN', { z: 1.1, t: 0.6 }); P.l(shx, shy, ex, ey, 10.6 * s, o); P.l(ex, ey, hx, hy, 11.4 * s, o); P.e(ex, ey, 5.6 * s, 5.6 * s, o); P.l(hx, hy, hx + Math.cos(a2) * 1.6 * s, hy + Math.sin(a2) * 1.6 * s, 14 * s, o); mk(P, 'armN', { z: 1.1 }); } // a dark contour, so the arm stands off the hull
      P.se(shx, shy, 7 * s, 7 * s, front ? plate : shade(plate, -0.28));
      P.limb(shx, shy, ex, ey, 8 * s, col); P.l(shx, shy - 1.5 * s, ex, ey - 1.5 * s, 1.6 * s, front ? C.steel : C.steelD);
      P.se(ex, ey, 4.4 * s, 4.4 * s, front ? plate : shade(plate, -0.28)); P.se(ex, ey, 1.6 * s, 1.6 * s, band);
      P.limb(ex, ey, hx, hy, 9 * s, col); for (const f of [0.35, 0.75]) P.l(ex + (hx - ex) * f - Math.sin(a2) * 4.6 * s, ey + (hy - ey) * f + Math.cos(a2) * 4.6 * s, ex + (hx - ex) * f + Math.sin(a2) * 4.6 * s, ey + (hy - ey) * f - Math.cos(a2) * 4.6 * s, 1.4 * s, band);
      // the wrecking claw: a heavy fist-block with three hooked talons
      const [dx, dy] = ang(a2), [nx, ny] = [-dy, dx], fxp = hx + dx * 3 * s, fyp = hy + dy * 3 * s;
      P.p([[hx - nx * 6 * s, hy - ny * 6 * s], [hx + nx * 6 * s, hy + ny * 6 * s], [fxp + dx * 5 * s + nx * 6.5 * s, fyp + dy * 5 * s + ny * 6.5 * s], [fxp + dx * 5 * s - nx * 6.5 * s, fyp + dy * 5 * s - ny * 6.5 * s]], front ? C.ironD : shade(C.ironD, -0.3));
      for (const f of [-0.75, 0, 0.75]) { const bx = fxp + dx * 5 * s + nx * f * 6 * s, by = fyp + dy * 5 * s + ny * f * 6 * s; P.p([[bx - nx * 1.6 * s, by - ny * 1.6 * s], [bx + dx * 6 * s + nx * 1.2 * s, by + dy * 6 * s + ny * 1.2 * s], [bx + dx * 3 * s + nx * 2.4 * s, by + dy * 3 * s + ny * 2.4 * s], [bx + nx * 1.6 * s, by + ny * 1.6 * s]], front ? C.steel : C.steelD); }
      if (front) rivets(P, hx - nx * 4 * s, hy - ny * 4 * s, 1, 1, C.stud);
      if (front && atk === 2) { P.e(fxp + dx * 12 * s, fyp + dy * 12 * s, 5 * s, 2 * s, '#cdbb98'); } // dust where it lands
    };
    mk(P, 'armF', { z: -1.1 }); arm(false);
    mk(P, 'body');
    // the body: a riveted boiler-hull with a glass cab on top and a furnace grille
    const hull = [[bX, bodyY + 4 * s], [bX + 5 * s, bodyY], [bX + bW - 3 * s, bodyY], [bX + bW + 2 * s, bodyY + 6 * s], [bX + bW, bodyY + bH], [bX + 3 * s, bodyY + bH]];
    P.p(hull, plate);
    P.clipP(hull, () => { P.e(bX + bW * 0.8, bodyY + bH * 0.85, bW * 0.6, bH * 0.5, shade(plate, -0.25)); P.e(bX + bW * 0.25, bodyY + bH * 0.2, bW * 0.4, bH * 0.22, shade(plate, 0.18));
      for (let k = 1; k < 4; k++) P.r(bX, bodyY + (bH * k) / 4, bW + 3 * s, 1, shade(plate, -0.4)); });
    for (let k = 0; k < 4; k++) rivets(P, bX + 2 * s, bodyY + 2.4 * s + k * bH / 4, bW - 2 * s, 8, T >= 3 ? C.goldL : C.stud);
    P.r(bX + 1 * s, bodyY + bH * 0.5 - 1 * s, bW, 2 * s, band);
    // furnace grille
    const gx0 = bX + 18.5 * s, gy0 = bodyY + 14.6 * s; P.r(gx0, gy0, 13 * s, 5.8 * s, C.ironD); P.r(gx0 + 1.2 * s, gy0 + 0.9 * s, 10.6 * s, 4 * s, '#ff8a20'); P.r(gx0 + 2.4 * s, gy0 + 2 * s, 8 * s, 1.8 * s, C.fireL); // (under the cab, over the near forearm)
    for (let k = 0; k < 5; k++) P.r(gx0 + 1.2 * s + k * 2.4 * s, gy0 + 0.9 * s, 1, 4 * s, C.ironD);
    cog(P, bX + 7 * s, bodyY + bH - 6 * s, 3.8 * s, T >= 2 ? C.gold : C.iron);
    // the cockpit: a riveted porthole in the upper chest with the goblin war-chief at the levers behind thick glass
    const cbX = bX + 18 * s, cbY = bodyY + 2.5 * s, cW = 14 * s, cH = 10.5 * s; // (in the front half, ahead of the near shoulder)
    P.r(cbX - 1.2 * s, cbY - 1.2 * s, cW + 2.4 * s, cH + 2.4 * s, band); P.r(cbX, cbY, cW, cH, '#2a343a');
    const pl = pilot(Object.assign({}, P, { part: null }), cbX + 6 * s, cbY + 3.6 * s, s, Math.max(2, T), atk, sw); // (behind the glass: part of the hull)
    P.l(cbX + cW * 0.62, cbY + 0.8 * s, cbX + cW * 0.9, cbY + cH * 0.55, 1, '#d8f0ff'); P.l(cbX + cW * 0.78, cbY + 0.8 * s, cbX + cW - 0.6 * s, cbY + 3 * s, 1, '#d8f0ff'); // glass glints
    rivets(P, cbX - 0.6 * s, cbY - 0.6 * s, cW + 1.2 * s, 6, C.stud); rivets(P, cbX - 0.6 * s, cbY + cH + 0.6 * s, cW + 1.2 * s, 6, C.stud);
    note(P, (P3, g3) => { // (from the front: the chief behind his glass and the furnace under him, in a riveted chest)
      let k = 0; const xF = bX + bW + 2.6 * s, col = (t, y0, y1, c, o) => { mk(P3, 'front', Object.assign({ zs: 30, t }, o)); for (let y = Math.round(y0); y < Math.round(y1); y++) P3.r(xF + k, y, 1, 1, typeof c === 'function' ? c(y) : c); k++; };
      col(bW * 0.41, bodyY + 1.5 * s, bodyY + bH - 1 * s, (y) => (Math.abs(y - bodyY - bH * 0.5) < 1 ? band : (Math.round((y - bodyY) / s) % 7) === 6 ? shade(plate, -0.35) : shade(plate, 0.1)));
      col(8.2 * s, cbY - 1.2 * s, cbY + cH + 1.2 * s, band); col(7 * s, cbY, cbY + cH, '#2a343a');
      col(5.8 * s, cbY + 3.4 * s, cbY + 4.8 * s, '#5a9030'); col(3.3 * s, cbY + 2.6 * s, cbY + 8 * s, '#6ca83a'); col(0.5 * s, cbY + 4.2 * s, cbY + 5.4 * s, EYE_Y, { zp: 1.5 * s, mirror: true }); col(1.8 * s, cbY + 6.4 * s, cbY + 7.2 * s, C.ink);
      k = 1; col(6.2 * s, gy0 + 1 * s, gy0 + 8 * s, C.ironD); col(4.8 * s, gy0 + 2 * s, gy0 + 7 * s, '#ff8a20'); col(3.2 * s, gy0 + 3.2 * s, gy0 + 5.8 * s, C.fireL); coat(P3, g3); }); mk(P, 'body');
    P.e(bX + bW + 0.6 * s, bodyY + bH * 0.42, 2 * s, 2 * s, '#fff0a0'); P.px(bX + bW + 1 * s, bodyY + bH * 0.38, C.white); // a headlamp on the prow
    // spikes along the shoulders at T2+
    mk(P, 'spine', { z: 0.6, mirror: true });
    if (T >= 2) for (let k = 0; k < 4; k++) P.p([[bX + 4 * s + k * 7 * s, bodyY + 0.4 * s], [bX + 6 * s + k * 7 * s, bodyY - 4 * s], [bX + 8 * s + k * 7 * s, bodyY + 0.4 * s]], C.steel);
    // T3 war banner on a pole behind the cab
    if (T >= 3) { mk(P, 'flat'); const x = bX + 3 * s, top = bodyY - 30 * s; P.l(x, bodyY, x, top, 1.6 * s, C.woodD); P.p([[x, top + 1 * s], [x - 10 * s, top + 3 * s + sw * s], [x - 7 * s, top + 6 * s], [x - 10.5 * s, top + 9 * s + sw * s], [x, top + 10 * s]], '#2a7a2a'); P.px(x - 4 * s, top + 5 * s, C.bone); P.px(x - 5 * s, top + 5 * s, C.bone); }
    mk(P, 'legN', { z: 0.75 }); leg(sw * 7 * s + 6 * s, true);
    mk(P, 'weaponN', { z: 0.72, t: 9, zs: 1 }); can(true);
    mk(P, 'armN', { z: 1.1 }); arm(true); mk(P, 'armN', { z: 1.2 });
    { const px = bX + 9 * s, py = bodyY + 5 * s; P.p([[px - 8 * s, py - 2 * s], [px + 6 * s, py - 3.6 * s], [px + 8.5 * s, py + 3.5 * s], [px - 6 * s, py + 4.5 * s]], plate);
      P.l(px - 7.5 * s, py - 1.6 * s, px + 6 * s, py - 3 * s, 1.4 * s, shade(plate, 0.22)); P.r(px - 6 * s, py + 2.4 * s, 13 * s, 1.4 * s, band); rivets(P, px - 6 * s, py + 0.6 * s, 12 * s, 4, C.stud);
      if (T >= 2) P.p([[px - 1 * s, py - 3 * s], [px + 1 * s, py - 8.5 * s], [px + 3 * s, py - 3.4 * s]], C.steel); } // a pauldron over the shoulder joint
    const c = finishS(S, 359 + ph * 3 + T * 7 + atk * 5 + (shot ? 13 : 0), { noise: 0.06 });
    return { c, ax: cx, ay: fy, h: fy - bodyY + 9 * s, face: { x: pl.hx + 0.5 * s, y: pl.hy, r: 5.2 * s }, stacks: stk };
  }

  // ---------- GOBLIN KING: the Great Goblin — a huge, pale, obese goblin hunched on a ram-skull staff ----------
  // T1 crude bone crown, rag loincloth, plain skull staff → T2 jagged iron crown, fur cape, skull belt, looted chain, bigger skull
  // → T3 heavy gold-and-iron crown with gems, filthy ermine mantle, jewelled rings, and the skull's eyes blaze with green goblin-magic
  const KING_CHARM = { 1: { kind: 'rope', len: 7, segs: 3, width: 1, tip: 'charm', charmC: '#9a6a44', damp: 0.97 },
    2: { kind: 'rope', len: 7, segs: 3, width: 1, tip: 'charm', charmC: '#e8dcc0', damp: 0.97 },
    3: { kind: 'chain', len: 8, segs: 3, width: 1, tip: 'charm', charmC: '#f0c040', colors: { out: '#2a1a08', a: '#f0c040', b: '#a8781c' }, damp: 0.97 } };
  function kingGen(pose, T) {
    const s = K * (T >= 3 ? 1.1 : T >= 2 ? 1.05 : 1), atk = pose.atk || 0, ph = pose.walk || 0;
    const W = Math.ceil(72 * s), HC = Math.ceil(60 * s), S = surf(W, HC), P = S.P;
    const cx0 = 24 * s, fy = 56 * s;
    const GA = G.Gait && G.Gait.two(pose, { k: s, A: 5, up: 2.8, leg: 9, cad: 0.9, bob: 1.5, n: 0.6, f: -1.6, L: 8.4, fc: 1.6, z: 2.4, kind: 'bare' }), sw = atk ? 0 : Math.sin(ph * Math.PI / 2), bob = GA ? GA.bob - 0.6 : atk ? 0 : Math.abs(Math.cos(ph * Math.PI / 2)) * 0.7;
    const lean = atk === 2 ? 2.4 : atk === 1 ? -0.9 : 0, dip = atk === 2 ? 1.3 : atk === 1 ? -0.5 : 0;
    // u = units right of the body centre, v = units above the feet; the upper body leans and bobs
    const X = (u) => cx0 + u * s, Y = (v) => fy - v * s;
    const UX = (u) => X(u + lean), UY = (v) => Y(v - bob - dip), HX = (u) => X(u + lean * 0.5);
    const sk = tones('#c99a84'), SORE = '#8e3a36', BLOT = '#bb7a6c', WART = '#a37662', MOUTH = '#3a1418', TOOTH = '#efe2b4';
    const HORN = '#b49c74', HORND = '#7e6a4c';
    const furC = T >= 3 ? '#d8cdb6' : '#6e5a44', fur = tones(furC);

    // --- back arm (hangs long, knuckles near the knees) ---
    const bsh = [UX(7.6), UY(22.4)]; // (the far shoulder: at the front edge of the chest, behind it; its hand shows past the belly)
    const bh = atk === 1 ? [UX(16.4), UY(12.5)] : atk === 2 ? [UX(12.6), UY(8)] : [UX(14 + sw * 1.2), UY(8.6)];
    const be = [(bsh[0] + bh[0]) / 2 + 2.6 * s, (bsh[1] + bh[1]) / 2 - 0.4 * s];
    mk(P, 'armF', { out: 0.25, root: bsh }); P.limb(bsh[0], bsh[1], be[0], be[1], 5.4 * s, sk.d); P.limb(be[0], be[1], bh[0], bh[1], 4.6 * s, sk.d);
    P.se(bh[0], bh[1], 2.6 * s, 2.4 * s, sk.d); P.l(bh[0] - 1.4 * s, bh[1] + 1.2 * s, bh[0] + 1.6 * s, bh[1] + 1.1 * s, 1, sk.dd);
    if (T >= 3) { P.px(bh[0] + 0.6 * s, bh[1] + 0.2 * s, C.gold); P.px(bh[0] - 0.8 * s, bh[1] + 0.4 * s, C.gold); }
    // --- stubby bowed legs and big bare feet ---
    const leg = (off, front) => {
      const F = GA && (front ? GA.n : GA.f), col = front ? sk.b : sk.d, step = (front ? 1 : -1) * sw * 2.2, lift = atk ? 0 : Math.max(0, (front ? 1 : -1) * sw) * 1.1;
      if (F) { const hp = [HX(front ? 1.4 : -3.4), Y(9.4 - bob)], x = X(F.X), y = fy + F.y * s, tp = x + 5 * s, hl = x - 1.8 * s, an = G.Gait.ankle(F, x, y - 1.6 * s, tp, hl, y), kn = G.Gait.knee(hp[0], hp[1], an[0], an[1], 4.6 * s, 4.4 * s, 1);
        P.limb(hp[0], hp[1], kn[0], kn[1], 6.4 * s, col); P.limb(kn[0], kn[1], an[0], an[1], 5.2 * s, col); G.Gait.put(P.g, F && { tilt: F.tilt, y: F.y * s }, tp, hl, fy, () => { P.se(x + 1.6 * s, Y(0.9), 3.9 * s, 1.6 * s, col); for (let k = 0; k < 3; k++) P.r(x + (2.7 + k * 0.95) * s, Y(0.9) - 0.2 * s, 1, 1.2 * s, front ? sk.d : sk.dd); }); return; }
      const hip = [HX(front ? 2.2 : -5), Y(9.8 - bob - dip * 0.5)], knee = [X(off + step * 0.6 + (front ? 1.1 : 0.5)), Y(5.2 - bob * 0.4 + lift * 0.5)], ank = [X(off + step - (front ? 0 : 0.2)), Y(1.6 + lift)]; // each leg stands straight under its own half of him, the knee a little forward
      P.limb(hip[0], hip[1], knee[0], knee[1], 6.4 * s, col); P.limb(knee[0], knee[1], ank[0], ank[1], 5.2 * s, col);
      const fx = ank[0] + 1.6 * s, fyy = Y(0.9 + lift);
      P.se(fx, fyy, 3.9 * s, 1.6 * s, col);
      for (let k = 0; k < 3; k++) P.r(fx + (1.1 + k * 0.95) * s, fyy - 0.2 * s, 1, 1.2 * s, front ? sk.d : sk.dd); // toes
    };
    mk(P, 'legF'); leg(-4.9, false);
    // --- fur cape / ermine mantle behind the body ---
    if (T >= 2) {
      const sway = atk ? (atk === 1 ? -1 : 1.5) : sw * 0.6, low = T >= 3 ? 3.2 : 5.5;
      const pts = [[UX(-7.5), UY(26)], [UX(4), UY(26.6)], [UX(-1), UY(low + 2)], [X(-4 + sway), Y(low)], [X(-7 + sway), Y(low + 1.4)], [X(-10 + sway), Y(low - 0.4)], [X(-13.5 + sway), Y(low + 1.6)], [UX(-14), UY(17)]];
      mk(P, 'cape', { t: 10 * s }); P.p(pts, fur.d);
      P.clipP(pts, () => { for (let k = 0; k < 6; k++) P.l(UX(-12 + k * 2.4), UY(24), X(-12.5 + k * 2.2 + sway), Y(low + 1), 1, fur.dd);
        if (T >= 3) for (let k = 0; k < 9; k++) P.r(UX(-13 + (k * 37 % 13)), UY(8 + (k * 53 % 16)), 0.9 * s, 1.6 * s, '#1a1214'); });
    }
    mk(P, 'legN'); leg(3.4, true); mk(P, 'torso');
    // --- ragged loincloth (and a belt of skulls from T2) ---
    const lc = T >= 3 ? '#3a2834' : T >= 2 ? '#3a363e' : '#4e4236', lt = tones(lc);
    const loin = [[HX(-7.4), Y(11 - bob)], [HX(7.6), Y(11 - bob)], [HX(6.8), Y(4.4)], [HX(4.8), Y(5.6)], [HX(3.2), Y(3.1)], [HX(1.2), Y(4.9)], [HX(-0.8), Y(2.7)], [HX(-3), Y(4.7)], [HX(-5.1), Y(3.4)], [HX(-7), Y(5.6)]];
    P.p(loin, lt.b); P.clipP(loin, () => { P.l(HX(1), Y(10), HX(0), Y(3), 1.2 * s, lt.d); P.l(HX(-4), Y(10), HX(-4.6), Y(4), 1, lt.d); P.l(HX(5), Y(10), HX(5.5), Y(5), 1, lt.d); });
    if (T >= 2) for (const [u, v, r] of [[-8.6, 9.2, 1.5], [9.6, 9, 1.4], [-6.4, 7.4, 1.2]]) { P.se(HX(u), Y(v - bob), r * s, r * 0.9 * s, C.bone); P.px(HX(u - 0.35 * r), Y(v - bob), C.ink); P.px(HX(u + 0.35 * r), Y(v - bob), C.ink); }
    // --- chest and sloping shoulders ---
    P.se(UX(-6.4), UY(23), 3.4 * s, 3 * s, sk.b); // the hunch of his back
    P.se(UX(0), UY(20.6), 9.4 * s, 6 * s, sk.b);
    // --- the belly: huge, pear-shaped, hanging over the loincloth; jiggles as he walks ---
    const jig = atk ? (atk === 2 ? 0.5 : -0.3) : (ph % 2 ? 0.5 : -0.3);
    const bcx = UX(2), bcy = UY(13.6 - jig * 0.4), brx = 11.4 * s, bry = (9.2 + jig * 0.3) * s;
    note(P, (P3, g3) => { let last = -1; for (let y = Math.ceil(UY(25)); y < bcy + bry; y++) { const d = (y - bcy) / bry, x = Math.max(d > -1 ? bcx + brx * Math.sqrt(1 - d * d) : 0, d < 0 ? UX(8.6 + Math.min(1, Math.max(0, 1.6 + d)) * 3) : 0), b = Math.max(0, Math.floor((d + 0.05) * 6)); // (the belly from the front: lit, round at the bottom)
        if (b !== last) { last = b; mk(P3, 'front', { zs: 30, t: brx * 0.66 * Math.sqrt(Math.max(0.12, 1 - (b / 6) * (b / 6))) }); } P3.r(Math.floor(x) + 1, y, 1, 1, d > 0.6 ? sk.d : d < -0.35 && d > -0.6 ? sk.l : sk.b); } coat(P3, g3); }); mk(P, 'torso');
    P.se(bcx, bcy, brx, bry, sk.b);
    P.clipE(bcx, bcy, brx, bry, () => {
      P.e(bcx + 1 * s, bcy + bry * 0.95, brx * 0.95, bry * 0.42, sk.d); // underside in shadow
      P.e(bcx - brx * 0.3, bcy - bry * 0.5, brx * 0.34, bry * 0.24, sk.l); P.e(bcx - brx * 0.36, bcy - bry * 0.58, brx * 0.13, bry * 0.08, sk.h); // lit top
      P.l(bcx - brx * 0.55, bcy + bry * 0.4, bcx + brx * 0.2, bcy + bry * 0.55, 1, sk.d); // fat fold
      for (const [u, v, rx, ry] of [[-5.4, -1.6, 1.6, 1.1], [5.2, 3.2, 1.3, 0.9]]) P.e(bcx + u * s, bcy + v * s, rx * s, ry * s, BLOT); // blotches
    });
    P.e(bcx + 2.2 * s, bcy + 1.4 * s, 0.9 * s, 0.7 * s, sk.dd); P.px(bcx + 2 * s, bcy + 0.6 * s, sk.l); // navel
    for (const [u, v] of [[-5.2, -1.5], [5.3, 3.3]]) P.px(bcx + u * s, bcy + v * s, SORE); // sores
    for (const [u, v] of [[-1.5, -5.4], [7.2, 1.2], [-7.6, 2.6]]) { P.px(bcx + u * s, bcy + v * s, WART); P.px(bcx + (u - 0.6) * s, bcy + (v - 0.6) * s, sk.h); } // warts
    P.l(UX(-5.6), UY(19.2), UX(-0.8), UY(18.8), 1, sk.d); P.l(UX(1.4), UY(18.6), UX(6), UY(19.1), 1, sk.d); // sagging chest above the belly
    // --- looted chain (T2) / gold chain and medallion (T3) ---
    if (T >= 2) {
      const chain = T >= 3 ? C.gold : C.iron;
      for (let k = 0; k <= 12; k++) { const t = k / 12, u = -4.4 + t * 11, v = 24.4 - Math.sin(t * Math.PI) * 4.6; P.px(UX(u), UY(v), k % 2 ? shade(chain, -0.3) : chain); }
      if (T >= 3) { P.se(UX(1.2), UY(19.6), 1.5 * s, 1.5 * s, C.gold); P.e(UX(1.2), UY(19.6), 0.7 * s, 0.7 * s, '#e02040'); }
      else { P.e(UX(-0.2), UY(20.2), 0.8 * s, 0.8 * s, C.gold); P.r(UX(1.8), UY(20.6), 0.8 * s, 1.6 * s, C.bone); P.e(UX(3.8), UY(20.6), 0.7 * s, 0.8 * s, '#a87418'); }
    }
    // --- the staff hand position for this pose ---
    let hand, a, Ld;
    if (atk === 1) { hand = [X(-2.6 + lean), UY(35.6)]; a = -2.5; Ld = 5 * s; } // hauled back over the shoulder: the fist up behind the crown, the staff clear of his face
    else if (atk === 2) { hand = [X(16.4 + lean), UY(14.8)]; a = 0.3; Ld = 8 * s; } // the slam stops with the skull at the ground, not buried in it
    else { hand = [X(16.2), UY(17.4 - bob * 0.3)]; a = -1.55 + sw * 0.03; Ld = (fy - 0.4 * s - hand[1]) / Math.max(0.3, -Math.sin(a)); }
    // --- front arm: thick, reaching forward to the staff (the fist is drawn over the staff later) ---
    const fsh = atk === 1 ? [UX(-3.8), UY(23.6)] : [UX(-1.8), UY(22.4)], fe = atk === 1 ? [fsh[0] - 3 * s, (fsh[1] + hand[1]) / 2 + 0.6 * s] : [(fsh[0] + hand[0]) / 2 - 1.4 * s, (fsh[1] + hand[1]) / 2 + 2.4 * s];
    const zN = 0.85, dN = atk === 1 ? 0 : 0.45 * Math.hypot(hand[0] - fsh[0], hand[1] - fsh[1]), drawArm = () => { mk(P, 'armN', { z: zN, out: atk === 1 ? 0 : 0.45, root: fsh }); P.se(fsh[0], fsh[1], 3.7 * s, 3.4 * s, sk.b); P.limb(fsh[0], fsh[1], fe[0], fe[1], 5.4 * s, sk.b); P.limb(fe[0], fe[1], hand[0], hand[1], 4.7 * s, sk.b);
    P.e(fe[0] - 0.6 * s, fe[1] - 1.2 * s, 1.6 * s, 1 * s, sk.l); P.px(fe[0] + 0.8 * s, fe[1] - 0.4 * s, BLOT); };
    const hx = UX(7.4), hy = UY(30.2), hr = 5 * s, cy0 = hy - hr * 0.72, cw = hr * 1.0; let crownTop = cy0;
    const drawHead = () => {
    // --- fur collar (T2) / thick ermine mantle collar (T3) ---
    if (T >= 2) { mk(P, 'saddle', { zs: 3.4 });
      const n = T >= 3 ? 8 : 6;
      for (let k = 0; k < n; k++) { const t = k / (n - 1), u = -9 + t * 15.5, v = 24.4 + Math.sin(t * Math.PI) * 1.2; P.se(UX(u), UY(v), (T >= 3 ? 2.4 : 1.9) * s, (T >= 3 ? 1.9 : 1.5) * s, furC); }
      if (T >= 3) for (let k = 0; k < 6; k++) P.r(UX(-8.4 + k * 2.6), UY(24 + (k % 2) * 1.2), 0.8 * s, 1.3 * s, '#1a1214');
    }
    // --- head, pushed forward on the hunched shoulders: jowls, droopy ears, wrinkled bald dome, beady eyes, huge crooked grin ---
    mk(P, 'head', { zs: 1.4 }); P.se(UX(7.2), UY(25.8), 5.6 * s, 3 * s, sk.b); // double chin, sagging onto the chest
    P.l(UX(3), UY(24.2), UX(10.6), UY(24.6), 1, sk.dd);
    frontEyes({ P, hx, hy, hr, sk }, hy - 0.4 * s, 2, hx + 1.7 * s - 4, hx + hr * 1.3);
    mk(P, 'ear', { z: -0.001, zp: hr * 0.5, mirror: false, out: 0.9, root: [hx - 2.8 * s, hy] }); P.p([[hx - 1.2 * s, hy - 4 * s], [hx - 2.8 * s, hy - 2.4 * s], [hx - 7.4 * s, hy - 3.4 * s]], sk.d); // far ear tip behind the crown
    const ear = [[hx - 3 * s, hy - 3 * s], [hx - 2.6 * s, hy + 2.2 * s], [hx - 12.6 * s, hy + 2.8 * s]];
    mk(P, 'ear', { z: 0.001, zp: hr * 0.5, out: 0.9, root: [hx - 2.8 * s, hy] }); P.p([[ear[0][0], ear[0][1] - 1.2 * s], [ear[1][0], ear[1][1] + 1.2 * s], [ear[2][0] - 1.4 * s, ear[2][1] + 0.6 * s]], sk.dd); // dark rim so the ear reads against the hunched shoulder
    P.p(ear, sk.b); P.p([[hx - 3.6 * s, hy - 1.4 * s], [hx - 3.2 * s, hy + 1.3 * s], [hx - 10.4 * s, hy + 2.4 * s]], '#8e4c44'); // inner ear
    P.l(ear[0][0], ear[0][1] + 0.4 * s, ear[2][0] + 1 * s, ear[2][1] - 0.4 * s, 1, sk.h); // lit upper edge
    P.px(hx - 8 * s, hy + 2.6 * s, BLOT);
    mk(P, 'head'); P.se(hx, hy, hr * 1.02, hr * 0.94, sk.b);
    for (let k = 0; k < 3; k++) P.l(hx - 2 * s, hy - (3 - k * 0.8) * s, hx + 1.8 * s, hy - (3.2 - k * 0.8) * s, 1, sk.d); // forehead wrinkles
    P.l(hx + 0.6 * s, hy - 1.1 * s, hx + 4.8 * s, hy - 1.4 * s, 1.6 * s, sk.dd); P.l(hx + 0.8 * s, hy - 1.9 * s, hx + 4.4 * s, hy - 2.1 * s, 1, sk.l); // heavy brow
    eye2(P, hx + 1.7 * s - 2, hy - 0.4 * s, 1, 2); // one beady eye, set back from the face: yellow behind, black pupil in front (the second one was dropped: he reads better with just this one)
    P.se(hx + 5.2 * s, hy + 0.9 * s, 1.7 * s, 1.5 * s, sk.b); P.px(hx + 5.8 * s, hy + 1.7 * s, sk.dd); // bulbous nose
    const mouth = [[hx - 0.8 * s, hy + 2.3 * s], [hx + 6 * s, hy + 1.8 * s], [hx + 5.2 * s, hy + 3.4 * s], [hx + 0.6 * s, hy + 3.8 * s]];
    P.p(mouth, MOUTH);
    for (let k = 0; k < 6; k++) if (k !== 2) P.r(hx + (-0.2 + k * 1.05) * s, hy + (2.3 - k * 0.1) * s, Math.max(1, 0.8 * s), Math.max(1, (k % 2 ? 1 : 0.8) * s), TOOTH); // crooked top teeth, one missing
    for (let k = 0; k < 3; k++) P.r(hx + (1 + k * 1.5) * s, hy + 3.1 * s, Math.max(1, 0.7 * s), 1, TOOTH);
    P.e(hx + 3.4 * s, hy + 1.2 * s, 1.2 * s, 0.6 * s, sk.l); // cheek pushed up by the grin
    P.px(hx - 1.4 * s, hy + 3.4 * s, WART); P.px(hx + 0.4 * s, hy - 3.6 * s, BLOT);
    // --- crown ---
    const ring = (x, w) => mk(P, 'horn', { z: 0.001, zp: Math.sqrt(Math.max(0, w * w - (x - hx) * (x - hx))) * 0.9 }); mk(P, 'hat', { zs: 7, t: hr * 1.02 }); // (the points stand in a ring round the head)
    if (T === 1) { // crude bone crown lashed with twine
      P.r(hx - cw, cy0 - 0.7 * s, cw * 2, 1.4 * s, C.boneD);
      [2.4, 3.4, 2.8, 3.6, 2.2].forEach((h, k) => { const x = hx - cw + (k + 0.5) * (2 * cw / 5), tip = cy0 - h * s; ring(x, cw); P.p([[x - 0.8 * s, cy0 - 0.4 * s], [x + (k % 2 ? 0.4 : -0.4) * s, tip], [x + 0.8 * s, cy0 - 0.4 * s]], C.bone); P.px(x - 0.2 * s, tip + 1.2 * s, C.white); crownTop = Math.min(crownTop, tip); });
      mk(P, 'hat', { zs: 9, t: hr * 1.05 }); for (let k = 0; k < 4; k++) P.px(hx - cw + (k + 1) * (2 * cw / 5), cy0 - 0.1 * s, C.leatherD);
    } else if (T === 2) { // jagged iron spikes, riveted band, one bent spike
      P.r(hx - cw * 1.05, cy0 - 0.9 * s, cw * 2.1, 1.7 * s, C.ironD);
      [3.2, 4.4, 3.6, 4.8, 3.4, 4].forEach((h, k) => { const x = hx - cw + (k + 0.5) * (2 * cw / 6), bend = k === 4 ? 1.2 : 0, tip = cy0 - h * s; ring(x, cw); P.p([[x - 0.75 * s, cy0 - 0.6 * s], [x + bend * s, tip], [x + 0.75 * s, cy0 - 0.6 * s]], k % 2 ? C.iron : shade(C.iron, -0.12)); P.px(x - 0.2 * s, cy0 - 1.6 * s, C.steelL); crownTop = Math.min(crownTop, tip); });
      mk(P, 'hat', { zs: 9, t: hr * 1.05 }); for (let k = 0; k < 5; k++) P.px(hx - cw + (k + 0.7) * (2 * cw / 5), cy0 - 0.2 * s, C.stud);
    } else { // heavy gold-and-iron crown with gems
      P.r(hx - cw * 1.1, cy0 - 1.1 * s, cw * 2.2, 2.1 * s, C.ironD); P.r(hx - cw * 1.1, cy0 - 1.1 * s, cw * 2.2, Math.max(1, 0.6 * s), C.gold);
      [3.6, 5.2, 4.2, 5.8, 4.2, 5.2, 3.6].forEach((h, k) => { const x = hx - cw * 1.05 + (k + 0.5) * (2.1 * cw / 7), tip = cy0 - 1 * s - h * s; ring(x, cw * 1.05); P.p([[x - 0.7 * s, cy0 - 0.9 * s], [x, tip], [x + 0.7 * s, cy0 - 0.9 * s]], k % 2 ? C.gold : C.iron); P.px(x, tip + 1, k % 2 ? C.goldL : C.steelL); crownTop = Math.min(crownTop, tip); });
      mk(P, 'hat', { zs: 9, t: hr * 1.1 }); P.e(hx + 0.4 * s, cy0 - 0.1 * s, 0.9 * s, 0.8 * s, '#e02040'); P.e(hx - cw * 0.6, cy0 - 0.1 * s, 0.6 * s, 0.6 * s, '#40c060'); P.e(hx + cw * 0.75, cy0 - 0.1 * s, 0.6 * s, 0.6 * s, '#3a6aff');
    }
    };
    drawHead(); drawArm(); // (the near arm over everything)
    // --- the staff: gnarled wood, leather wraps, a horned ram skull and a dangling charm ---
    const Lu = (atk === 1 ? 17.5 : T >= 2 ? 21 : 20) * s, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
    const bt = [hand[0] - dx * Ld, hand[1] - dy * Ld], tp = [hand[0] + dx * Lu, hand[1] + dy * Lu];
    const wob = [0, 0.45, -0.35, 0.55, -0.3, 0.25, 0], pts = wob.map((w, i) => { const t = i / (wob.length - 1); return [bt[0] + (tp[0] - bt[0]) * t + nx * w * s, bt[1] + (tp[1] - bt[1]) * t + ny * w * s]; });
    mk(P, 'weaponN', { z: zN, zp: dN, t: 1.4 * s }); for (let i = 0; i < pts.length - 1; i++) P.l(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 2.1 * s, C.woodD);
    for (let i = 0; i < pts.length - 1; i++) P.l(pts[i][0] - nx * 0.55 * s, pts[i][1] - ny * 0.55 * s, pts[i + 1][0] - nx * 0.55 * s, pts[i + 1][1] - ny * 0.55 * s, 0.8 * s, C.wood);
    for (let i = 1; i < pts.length - 1; i++) { const sd = i % 2 ? 1 : -1; P.se(pts[i][0] + nx * sd * 0.9 * s, pts[i][1] + ny * sd * 0.9 * s, 0.9 * s, 0.9 * s, C.wood); P.px(pts[i][0] + nx * sd * 0.9 * s, pts[i][1] + ny * sd * 0.9 * s, C.woodD); } // knots
    for (let k = 0; k < 3; k++) { const t = Lu - (2.6 + k * 1.1) * s, x = hand[0] + dx * t, y = hand[1] + dy * t; P.l(x - nx * 1.3 * s, y - ny * 1.3 * s, x + nx * 1.3 * s, y + ny * 1.3 * s, 0.9 * s, k % 2 ? C.leatherD : C.leather); } // leather wrap under the skull
    // ram skull in the staff's frame: a long-muzzled skull with dark sockets and ridged horns curling down beside it
    const g = S.g; g.save(); g.translate(tp[0], tp[1]); g.rotate(a + Math.PI / 2);
    const hk = T >= 3 ? 1.2 : T >= 2 ? 1.08 : 0.78, turn = T >= 2 ? 1.7 : 1.25; // a young goat skull at T1, a great curling ram at T3
    for (const side of [-1, 1]) {
      let px0 = side * 1.5 * s, py0 = -4 * s;
      for (let i = 1; i <= 16; i++) { const t = i / 16, an = -Math.PI * 0.85 + t * Math.PI * turn, r = (2.6 - t * 1.5) * s * hk, cxh = side * (3.2 * hk) * s, cyh = -1.8 * s;
        const qx = cxh + side * Math.cos(an) * r, qy = cyh + Math.sin(an) * r;
        P.l(px0, py0, qx, qy, Math.max(1, (1.7 - t * 0.9) * s * hk), i % 3 === 0 ? HORND : HORN); px0 = qx; py0 = qy; }
    }
    P.se(0, -2.4 * s, 2.3 * s, 2.2 * s, C.bone); // cranium
    P.p([[-1.4 * s, -1.6 * s], [1.6 * s, -1.6 * s], [0.9 * s, 2.8 * s], [-0.5 * s, 2.8 * s]], C.bone); // long muzzle
    P.l(-0.2 * s, -0.6 * s, 0.3 * s, 2.4 * s, 1, C.boneD);
    const eyeC = T >= 3 ? '#7dff6a' : '#1a0e0c';
    P.e(-1 * s, -2 * s, 0.75 * s, 0.85 * s, eyeC); P.e(1.1 * s, -2 * s, 0.75 * s, 0.85 * s, eyeC);
    if (T >= 3) { P.px(-1 * s, -2 * s, '#e8ffd0'); P.px(1.1 * s, -2 * s, '#e8ffd0'); }
    P.px(-0.2 * s, 2.2 * s, '#1a0e0c'); P.px(0.6 * s, 2.2 * s, '#1a0e0c'); // nostrils
    if (T >= 2) { P.l(-1.6 * s, 2.4 * s, -2.6 * s, 5.2 * s, 1.1 * s, '#2a6a8a'); P.l(1.8 * s, 2.6 * s, 2.8 * s, 5 * s, 1.1 * s, '#c84a2a'); } // fetish feathers
    g.restore();
    if (T >= 3) for (let k = 0; k < 7; k++) { const an = k * 0.9 + (ph + atk) * 0.6, r = (5 + (k % 3)) * s; P.px(tp[0] + Math.cos(an) * r, tp[1] + Math.sin(an) * r * 0.8, k % 2 ? '#7dff6a' : '#c8ff9a'); } // goblin-magic sparks
    // the charm hanging below the skull is a physics rope (KING_CHARM): it swings with the staff and settles when he stops
    const charmAt = [hand[0] + dx * (Lu - 3.6 * s), hand[1] + dy * (Lu - 3.6 * s)];
    // --- the meaty fist wrapped round the staff ---
    mk(P, 'armN', { z: zN, zp: dN }); P.se(hand[0], hand[1], 2.5 * s, 2.3 * s, sk.b);
    for (let k = 0; k < 3; k++) P.l(hand[0] - 1.6 * s, hand[1] - 1 * s + k * 0.9 * s, hand[0] + 1.6 * s, hand[1] - 1.2 * s + k * 0.9 * s, 1, sk.d); // fingers round the wood
    if (T >= 3) { P.px(hand[0] + 0.8 * s, hand[1] - 0.2 * s, C.gold); P.px(hand[0] + 0.8 * s, hand[1] - 0.2 * s - 1, '#40c060'); P.px(hand[0] - 0.6 * s, hand[1] + 0.7 * s, C.gold); }
    mk(P, 'glow', { z: 0.85, zp: dN }); if (atk === 2) for (let k = 0; k < 6; k++) { const an = Math.PI + k * 0.45, r = (3 + k % 2) * s; P.px(tp[0] + Math.cos(an) * r + 2 * s, Math.min(fy - 1, tp[1] + 2.5 * s + Math.sin(an) * r * 0.4), k % 2 ? '#c8b896' : '#8e8068'); } // impact dust
    const c = finishS(S, 131 + ph * 3 + T * 11 + atk * 17, { noise: 0.03, grad: 0.05 });
    // where the body bends, for the ragdoll (js/ragdoll.js): canvas px from the feet; the planted staff hangs loose in the fist
    const rl = (x, y) => [x - cx0, y - fy], lgJ = (off, front) => { const step = (front ? 1 : -1) * sw * 2.2, lift = atk ? 0 : Math.max(0, (front ? 1 : -1) * sw) * 1.1;
      return [rl(HX(off * 0.55), Y(9.5 - bob - dip * 0.5)), rl(X(off * 1.3 + step * 0.5 + (off > 0 ? 1.3 : -1.5)), Y(5 - bob * 0.4)), rl(X(off + step), Y(1.5 + lift))]; };
    const [hipB, knB, ftB] = lgJ(-3.6, false), [hipF, knF, ftF] = lgJ(3.4, true), sk3 = [tp[0] + dx * 3 * s, tp[1] + dy * 3 * s];
    const joints = { neck: rl(UX(5.6), UY(25.4)), pelvis: rl(HX(0.5), Y(10 - bob - dip * 0.5)), head: rl(hx + 0.6 * s, hy), hr: hr * 1.2, tw: 8.4 * s, aw: 2.5 * s, lw: 2.6 * s,
      shF: rl(...fsh), elF: rl(...fe), haF: rl(...hand), shB: rl(...bsh), elB: rl(...be), haB: rl(...bh), hipF, knF, ftF, hipB, knB, ftB,
      headX: [[...rl(hx - 3 * s, hy + 0.6 * s), ...rl(hx - 11.4 * s, hy + 2.6 * s), 1.7 * s], [...rl(hx - cw, cy0 - 1.8 * s), ...rl(hx + cw, cy0 - 1.8 * s), 2.4 * s]],
      wpn: [...rl(...bt), ...rl(...sk3), 1.1 * s], loose: true };
    return { c, ax: cx0, ay: fy, h: fy - crownTop, face: { x: hx + 1.4 * s, y: hy + 0.6 * s, r: hr * 1.45 }, ropes: [{ x: charmAt[0], y: charmAt[1], a: Math.PI / 2, s: KING_CHARM[T] || KING_CHARM[1] }], joints };
  }

  // ---------- register sprites ----------
  const LEG = { legN: { z: 0.85 }, legF: { z: -0.85 } }; // (feet apart, seen from the front)
  for (const key of Object.keys(SPECS)) A.register(key, humanoidGen(key), { block: key === 'hobgoblin', throwPose: !/archer|sling/.test(key) });
  A.register('goblin_king', kingGen, {}); // the Great Goblin has his own rig
  A.register('worg', worgGen, {});
  A.register('worg_rider', riderGen, {});
  A.register('goblin_stomper', stomperGen, {});
  A.register('goblin_cannon', cannonGen, {});
  A.register('goblin_copter', copterGen, { fly: true, shoot: true });
  A.register('goblin_blimp', blimpGen, { fly: true });
  A.register('goblin_mech', mechGen, { shoot: true });
  G._GOB = { SPECS, humanoidGen, gear, helm, WEAP, C, tones }; // the shared goblin/orc rig, for units defined in other files (js/units/econ.js)

  // ---------- one more spec: the GOBLIN SHAMAN (uses the same rig) ----------
  // rag robe + bone mask + skull stick → hooded rune robe, feather totem → dark robe with glowing runes, antler headdress, wisps
  SPECS.goblin_shaman = { armK: 1.32, masked: () => true, eyeX: 1.5, eyeM: (T) => (T >= 2 ? '#9dff7a' : C.ink), H: 18, headK: 1.36, legK: 0.8, build: 0.86, species: 'gob', skin: '#66a03a', lean: 0.4, seed: 191,
    face: (T) => ({ eye: T >= 2 ? '#9dff7a' : '#ffe24a', droop: 0.4 }),
    torsoCol: (T) => (T >= 3 ? '#2a2236' : T >= 2 ? '#4a3a5a' : '#6a5a3a'), sleeve: (T, side) => (T >= 3 ? '#221c2c' : T >= 2 ? (side === 'back' ? '#3a2e48' : '#4a3a5a') : null),
    legCol: (T) => (T >= 2 ? '#2a2232' : null),
    wa: (atk, sw) => (atk === 1 ? -1.9 : atk === 2 ? -0.7 : -1.25 + sw * 0.1),
    torso(G) { const { P, cx, hipY, tW, fy, u, T, tTop, lean } = G, rc = T >= 3 ? '#2a2236' : T >= 2 ? '#4a3a5a' : '#6a5a3a';
      P.p([[cx - tW * 0.5, hipY - 0.5 * u], [cx + tW * 0.52, hipY - 0.5 * u], [cx + tW * 0.6, fy - 1.6 * u], [cx + tW * 0.2, fy - 2.2 * u], [cx - tW * 0.15, fy - 1.4 * u], [cx - tW * 0.56, fy - 1.8 * u]], rc);
      if (T >= 2) for (let k = 0; k < 3; k++) P.px(cx - tW * 0.2 + k * tW * 0.25, hipY + (1 + k * 0.9) * u, T >= 3 ? '#7dff6a' : '#c0a0e0');
      if (T >= 3) { P.px(cx + lean * 0.6, tTop + 2 * u, '#7dff6a'); P.px(cx - tW * 0.2 + lean * 0.5, tTop + 3 * u, '#7dff6a'); }
      gear.belt(G, C.rope); gear.necklace(G, C.bone); },
    headGear(G) { const { P, hx, hy, hr, u, T } = G;
      if (T >= 2) helm.hood(G, T >= 3 ? '#1e1828' : '#3a2e48');
      // a carved bone mask strapped over the face, turned a little toward us so BOTH eye holes show (one hole in a white
      // plate read as a cyclops eye): two dark sockets, red war-paint under each, a slot of a mouth and a pointed chin
      const ink = C.ink, eyeC = T >= 2 ? '#9dff7a' : null, paint = T >= 3 ? '#7dff6a' : '#d83a2a';
      P.l(hx - hr * 0.9, hy - hr * 0.45, hx + hr * 0.2, hy - hr * 0.35, 0.9 * u, '#6a4a2a'); // the strap round the head
      P.p([[hx + hr * 0.05, hy - hr * 0.95], [hx + hr * 1.3, hy - hr * 0.85], [hx + hr * 1.4, hy + hr * 0.2], [hx + hr * 1.0, hy + hr * 1.05], [hx + hr * 0.75, hy + hr * 1.35], [hx + hr * 0.2, hy + hr * 0.75]], C.boneD); // rim
      P.p([[hx + hr * 0.2, hy - hr * 0.8], [hx + hr * 1.2, hy - hr * 0.72], [hx + hr * 1.28, hy + hr * 0.2], [hx + hr * 0.95, hy + hr * 0.92], [hx + hr * 0.75, hy + hr * 1.15], [hx + hr * 0.32, hy + hr * 0.65]], C.bone); // face plate
      const ey = hy - hr * 0.2, e1 = hx + hr * 0.5, e2 = hx + hr * 1.0;
      for (const ex of [e1, e2]) { P.px(ex, ey, ink); P.px(ex, ey + u, paint); } // sockets, war paint under them
      if (eyeC) { P.px(e1, ey, eyeC); P.px(e2, ey, eyeC); } // glowing eyes inside (tier 2+)
      P.l(hx + hr * 0.5, hy + hr * 0.6, hx + hr * 1.0, hy + hr * 0.6, 0.8 * u, ink); // the mouth slot
      if (T >= 3) for (const s of [-1, 1]) { P.l(hx - hr * 0.2, hy - hr * 0.9, hx - hr * 0.2 + s * hr * 1.2, hy - hr * 2.3, 1.2 * u, C.boneD); P.l(hx - hr * 0.2 + s * hr * 0.8, hy - hr * 1.8, hx - hr * 0.2 + s * hr * 1.5, hy - hr * 1.6, 1.1 * u, C.boneD); } },
    after(G) { if (G.T >= 3) { const { P, hand, u, sw } = G; P.e(hand[0] + 2 * u, hand[1] - 11 * u + sw * u, 0.9 * u, 0.9 * u, '#7dff6a'); P.e(hand[0] - 2.4 * u, hand[1] - 8 * u - sw * u, 0.7 * u, 0.7 * u, '#b0ff9a'); } },
    weapon: () => 'totem' };
  A.register('goblin_shaman', humanoidGen('goblin_shaman'), {});
  A.register('gob_worgrider', humanoidGen('gob_worgrider'), { throwPose: true });

  // ===== ORC SHAMAN: bones & feathers, a ram-skull staff → war paint, fur mantle, a carved totem staff → a glowing spirit mask, feathered mantle, spirit wisps =====
  const SPIRIT = '#7af0e0', SPIRIT_L = '#d8fff8';
  WEAP.spiritstaff = (P, x, y, a, u, T) => {
    const [dx, dy] = ang(a), top = [x + dx * 11 * u, y + dy * 11 * u], bot = [x - dx * 7 * u, y - dy * 7 * u];
    const at = (k) => [x + dx * k * u, y + dy * k * u];
    if (T === 1) { // a gnarled bough topped with a ram skull, feathers and bone charms on a cord
      P.l(bot[0], bot[1], top[0], top[1], 1.6, C.wood); P.l(bot[0] + 0.5, bot[1], top[0] + 0.5, top[1], 1.1, C.woodD);
      const [sx, sy] = top; P.e(sx, sy, 1.9 * u, 1.6 * u, C.bone); P.r(sx - 0.2 * u, sy + 0.4 * u, 1.9 * u, 1.1 * u, C.boneD);
      P.px(sx - 0.4 * u, sy - 0.2 * u, C.ink); P.px(sx + 0.8 * u, sy - 0.2 * u, C.ink);
      for (const s2 of [-1, 1]) { P.l(sx + s2 * 1.2 * u, sy - 0.8 * u, sx + s2 * 2.6 * u, sy - 0.2 * u, 1.2, C.boneD); P.l(sx + s2 * 2.6 * u, sy - 0.2 * u, sx + s2 * 2.3 * u, sy + 1.2 * u, 1.1, C.boneD); }
      const [cx2, cy2] = at(7); P.l(cx2, cy2, cx2 - 1.2 * u, cy2 + 3.2 * u, 1.1, C.rope);
      P.l(cx2 - 1.2 * u, cy2 + 3.2 * u, cx2 - 1.8 * u, cy2 + 6 * u, 1.3, '#d83a2a'); P.l(cx2 - 0.6 * u, cy2 + 3 * u, cx2 - 0.4 * u, cy2 + 5.6 * u, 1.2, C.white);
      P.px(cx2 - 1.2 * u, cy2 + 3.3 * u, C.bone);
      return; }
    // T2+: a thick carved totem: two stacked faces, painted, with outstretched feather wings
    P.l(bot[0], bot[1], top[0], top[1], 2.2, C.woodD); P.l(bot[0] - 0.4, bot[1], top[0] - 0.4, top[1], 1.2, C.wood);
    const face = (cxf, cyf, w, h, paint, eye) => {
      P.r(cxf - w, cyf - h, w * 2, h * 2, C.wood); P.r(cxf - w, cyf + h * 0.6, w * 2, h * 0.4, C.woodD); P.r(cxf - w, cyf - h, w * 0.5, h * 2, C.woodL);
      P.r(cxf - w, cyf - h * 0.35, w * 2, Math.max(1, h * 0.3), paint);
      P.px(cxf - w * 0.45, cyf - h * 0.25, eye); P.px(cxf + w * 0.45, cyf - h * 0.25, eye);
      P.r(cxf - w * 0.55, cyf + h * 0.35, w * 1.1, Math.max(1, h * 0.28), C.ink); P.px(cxf - w * 0.2, cyf + h * 0.35, C.bone); P.px(cxf + w * 0.25, cyf + h * 0.35, C.bone); };
    const glow = T >= 3;
    const [f1x, f1y] = at(6.5), [f2x, f2y] = at(10);
    face(f1x, f1y, 1.6 * u, 1.5 * u, '#2a8a9a', glow ? SPIRIT : C.ink);
    for (const s2 of [-1, 1]) { // feather wings between the faces
      const wx = f2x, wy = f2y + 1.6 * u;
      P.p([[wx, wy - 0.6 * u], [wx + s2 * 4.2 * u, wy - 1.6 * u], [wx + s2 * 3.6 * u, wy + 0.6 * u], [wx, wy + 0.8 * u]], s2 > 0 ? '#d83a2a' : C.white);
      P.l(wx + s2 * 1.2 * u, wy, wx + s2 * 3.6 * u, wy - 0.9 * u, 1.1, s2 > 0 ? '#8a1e18' : C.boneD); }
    face(f2x, f2y, 1.8 * u, 1.7 * u, '#d83a2a', glow ? SPIRIT_L : C.ink);
    P.p([[f2x - 1.8 * u, f2y - 1.7 * u], [f2x, f2y - 3.6 * u], [f2x + 1.8 * u, f2y - 1.7 * u]], C.woodD); // carved crest
    if (glow) { // spirit fire crowning the totem, gold bands
      P.e(f2x, f2y - 4.6 * u, 1.3 * u, 1.9 * u, SPIRIT); P.e(f2x, f2y - 4.2 * u, 0.7 * u, 1.1 * u, SPIRIT_L);
      P.r(f1x - 1.7 * u, f1y + 1.6 * u, 3.4 * u, 0.8 * u, C.gold); P.px(f1x - 1.2 * u, f1y + 1.7 * u, C.goldL); }
    else { const [cx2, cy2] = at(3.5); P.l(cx2, cy2, cx2 - 1.4 * u, cy2 + 3 * u, 1.1, C.rope); P.e(cx2 - 1.4 * u, cy2 + 3.4 * u, 0.8 * u, 0.7 * u, C.bone); }
  };
  SPECS.orc_shaman = { masked: (T) => T >= 3, eyeX: 1.45, eyeM: (T) => (T >= 3 ? SPIRIT : null), H: 23, headK: 1.02, build: 1.1, species: 'orc', skin: '#5a8a3a', lean: 0.15, seed: 211, grow: 0.03,
    face: (T) => ({ eye: T >= 2 ? '#ffb030' : '#ff4a2a', paint: T >= 2 ? '#ece6d8' : null, scar: T >= 2 }),
    legCol: (T) => (T >= 3 ? '#2e3a3c' : T >= 2 ? '#4a3424' : null), boot: (T) => (T >= 2 ? C.furD : null),
    sleeve: (T, side) => (T >= 3 ? (side === 'back' ? '#24303a' : '#2e3e48') : null),
    wa: (atk, sw) => (atk === 1 ? -1.95 : atk === 2 ? -0.75 : -1.3 + sw * 0.1),
    backArm: (atk, sw) => (atk === 1 ? -0.4 : atk === 2 ? 0.5 : 1.3 + sw * 0.3),
    back(G) { if (G.T >= 3) { const { P, cx, tTop, hipY, tW, u, sw } = G; // a long feathered cloak behind the body
      const cols = ['#d83a2a', C.white, '#2a8a9a', C.white];
      for (let k = 0; k < 7; k++) { const x = cx - tW * 0.65 + k * tW * 0.2, len = (5 + (k % 3)) * u;
        P.p([[x - 0.9 * u, tTop + 0.5 * u], [x + 0.9 * u, tTop + 0.5 * u], [x + 0.6 * u - sw * 0.3 * u, hipY + len * 0.5], [x - 0.5 * u - sw * 0.3 * u, hipY + len * 0.6]], cols[k % 4]); } } },
    torso(G) { const { P, cx, tTop, tH, tW, u, T, lean, hipY } = G;
      gear.loin(G, T >= 3 ? '#2a4a5a' : T >= 2 ? '#6a4a2c' : C.fur);
      gear.belt(G, T >= 2 ? C.leatherD : C.rope, T >= 2 ? C.bone : null);
      if (T === 1) { gear.necklace(G, C.bone); P.e(cx + lean * 0.6, tTop + 2.4 * u, 0.9 * u, 0.8 * u, C.bone); P.px(cx + lean * 0.6 - 0.3 * u, tTop + 2.3 * u, C.ink); P.px(cx + lean * 0.6 + 0.3 * u, tTop + 2.3 * u, C.ink); }
      if (T >= 2) { gear.paint(G, T >= 3 ? SPIRIT : '#ece6d8'); gear.fur(G, T >= 3 ? '#3a4a52' : C.fur); gear.necklace(G, T >= 3 ? SPIRIT_L : C.bone); }
      if (T >= 3) { for (let k = 0; k < 3; k++) P.px(cx - tW * 0.15 + k * tW * 0.22 + lean * 0.5, hipY - tH * 0.3 + (k % 2) * u, SPIRIT);
        gear.skulls(G, 2); } },
    headGear(G) { const { P, hx, hy, hr, u, T } = G;
      if (T <= 2) { helm.topknot(G, '#1e1a16');
        for (const [dx2, col] of (T === 1 ? [[-0.2, '#d83a2a'], [0.25, C.white]] : [[-0.5, '#d83a2a'], [-0.1, C.white], [0.3, '#2a8a9a']])) P.l(hx - hr * 0.35, hy - hr * 1.15, hx - hr * (1.2 + dx2), hy - hr * 2.0, 1.3 * u, col);
        if (T === 2) { P.l(hx - hr * 0.9, hy - hr * 0.9, hx + hr * 0.1, hy - hr * 1.25, 1.2, C.bone); P.px(hx - hr * 0.95, hy - hr * 0.95, C.boneD); } // a bone through the topknot
        return; }
      // T3: a carved spirit mask with glowing eyes and a crown of teal and white feathers
      for (let k = 0; k < 6; k++) { const a2 = -2.75 + k * 0.33, len = hr * 2.4; P.l(hx - hr * 0.1, hy - hr * 0.6, hx - hr * 0.1 + Math.cos(a2) * len, hy - hr * 0.6 + Math.sin(a2) * len, 1.5 * u, k % 2 ? C.white : '#2a8a9a'); }
      P.p([[hx - hr * 0.05, hy - hr * 1.05], [hx + hr * 1.3, hy - hr * 0.75], [hx + hr * 1.45, hy + hr * 0.2], [hx + hr * 1.0, hy + hr * 1.05], [hx + hr * 0.15, hy + hr * 0.9], [hx - hr * 0.1, hy - hr * 0.1]], C.wood);
      P.p([[hx + hr * 0.95, hy - hr * 0.8], [hx + hr * 1.3, hy - hr * 0.75], [hx + hr * 1.45, hy + hr * 0.2], [hx + hr * 1.0, hy + hr * 1.05]], C.woodD);
      P.r(hx + hr * 0.05, hy - hr * 0.55, hr * 1.3, Math.max(1, hr * 0.22), '#d83a2a');
      P.r(hx + hr * 0.25, hy + hr * 0.45, hr * 0.95, Math.max(1, hr * 0.2), '#2a8a9a');
      P.r(hx + hr * 0.35, hy - hr * 0.2, Math.max(2, hr * 0.36), Math.max(1.5, hr * 0.3), SPIRIT); P.px(hx + hr * 0.45, hy - hr * 0.15, SPIRIT_L);
      P.r(hx + hr * 0.95, hy - hr * 0.2, Math.max(1.5, hr * 0.3), Math.max(1.5, hr * 0.3), SPIRIT);
      P.r(hx + hr * 0.45, hy + hr * 0.72, hr * 0.7, Math.max(1, hr * 0.18), C.ink);
      for (const s2 of [-1, 1]) P.p([[hx + hr * 0.7 + s2 * hr * 0.55, hy - hr * 1.0], [hx + hr * 0.7 + s2 * hr * 0.9, hy - hr * 1.9], [hx + hr * 0.7 + s2 * hr * 0.25, hy - hr * 1.05]], C.boneD); },
    armGear(G, side, sx, sy, ex, ey, hx, hy) {
      if (G.T === 1) gear.bracer(G, ex, ey, hx, hy, C.bone, false);
      else if (G.T === 2) { gear.bracer(G, ex, ey, hx, hy, C.leatherD, false); if (side === 'front') gear.pauldron(G, sx, sy, C.fur, { r: 1.5 }); }
      else { gear.bracer(G, ex, ey, hx, hy, '#2a4a5a', false); if (side === 'front') gear.pauldron(G, sx, sy, '#3a4a52', { r: 1.6 }); } },
    backHold(G) { const { P, u, T, bhand } = G; if (T >= 2) P.e(bhand[0], bhand[1] - 0.6 * u, 0.9 * u, 0.9 * u, T >= 3 ? SPIRIT : '#8ad0c0'); }, // a spirit charm cupped in the off hand
    after(G) { const { P, u, T, sw, hy, hr, hx } = G;
      if (T >= 3) for (let k = 0; k < 3; k++) { const a2 = k * 2.1 + sw * 0.6, rx = hx - hr * 0.2 + Math.cos(a2) * hr * 2.6, ry = hy + hr * 1.6 + Math.sin(a2) * hr * 1.4;
        P.e(rx, ry, 0.8 * u, 0.8 * u, k ? SPIRIT : SPIRIT_L); P.px(rx - 0.8 * u, ry + 0.9 * u, SPIRIT); } },
    weapon: () => 'spiritstaff' };
  A.register('orc_shaman', humanoidGen('orc_shaman'), {});

  // ---------- unit data ----------
  const U = {
    // --- common ---
    // v0.9.14: no longer ranged: they sprint in holding a big lit bomb and blow themselves up on contact (or when they're cut down)
    goblin_bombers: { name: 'Goblin Bombers', race: 'Goblins', cls: null, /* (user, 28 Dec: "just goblin for a trait and no class is ok") */ rarity: 'common', count: 3, hp: 9, atk: 3, armor: 0,
      range: 6, speed: 46, aspd: 1.2, cost: 2, sprite: 'goblin_bomber', weapon: 'shank', foot: [2, 'boot'], passive: 'gob_bomber',
      ability: { id: 'gob_fuse', mana: 30, name: 'Short Fuse', desc: 'Each bomber runs in holding a big lit bomb and blows itself up on reaching an enemy, blasting everything nearby for heavy damage (a pack can blow up a tougher unit). Cut one down first and its bomb still goes off. Short Fuse: a sprint at +70% speed.',
        up: ['T2: A bigger blast that throws enemies off their feet.', 'T3: A barrel bomb: a huge blast that sets the ground alight.'] } },
    orc_axethrowers: { name: 'Orc Axe-Throwers', race: 'Orcs', cls: 'marksman', rarity: 'common', count: 2, hp: 16, atk: 3.5, armor: 5,
      range: 85, speed: 28, aspd: 1.3, cost: 1, sprite: 'orc_axe', ranged: true, proj: 'weapon', weapon: 'axe', foot: [3, 'boot'],
      ability: { id: 'orc_axestorm', mana: 50, name: 'Axe Storm', desc: 'Hurls 3 axes at different enemies.',
        up: ['T2: 5 axes, and each one staggers.', 'T3: 7 axes that cleave through the whole line.'] } },
    orc_drummers: { name: 'Orc War-Drummers', race: 'Orcs', cls: 'support', rarity: 'common', count: 1, hp: 22, atk: 3, armor: 5,
      range: 12, speed: 26, aspd: 1.2, cost: 1, sprite: 'orc_drummer', weapon: 'club', foot: [3, 'boot'],
      ability: { id: 'orc_drums', mana: 45, name: 'War Drums', desc: 'Nearby allies attack 30% faster for 4s.',
        up: ['T2: The beat also grants +20% damage.', 'T3: The drums carry further and heal allies 10%.'] } },
    // --- uncommon ---
    hobgoblins: { name: 'Hobgoblin Legionaries', race: 'Goblins', cls: 'tank', rarity: 'uncommon', count: 2, hp: 26, atk: 5, armor: 30,
      range: 12, speed: 24, aspd: 1.1, cost: 2, sprite: 'hobgoblin', weapon: 'sword', shield: true, foot: [2, 'boot'],
      ability: { id: 'gob_phalanx', mana: 55, name: 'Shield Lock', desc: '+40 armor, and nearby goblins +15 armor, for 4s.',
        up: ['T2: Also +30% attack while locked in.', 'T3: The whole formation heals 15%.'] } },
    worgs: { name: 'Worg', race: 'Beasts', cls: 'brawler', rarity: 'uncommon', count: 1, hp: 32, atk: 7, armor: 10,
      range: 12, speed: 48, aspd: 0.9, cost: 2, sprite: 'worg', weapon: 'bite', tameable: true, biomes: ['forest', 'tundra'], rad: 8, foot: [3, 'paw'],
      ability: { id: 'gob_maul', mana: 45, name: 'Savage Maul', desc: 'Leaps on the nearest enemy, biting for double damage and knocking it down.',
        up: ['T2: Heals 40% of the damage it deals.', 'T3: Howls on landing: nearby beasts and goblins +25% attack.'] } },
    goblin_shamans: { name: 'Goblin Shamans', race: 'Goblins', cls: 'support', rarity: 'uncommon', count: 1, hp: 20, atk: 4, armor: 0,
      range: 105, speed: 28, aspd: 1.4, cost: 2, sprite: 'goblin_shaman', ranged: true, kite: true, proj: 'poison', dmgType: 'poison', projColor: '#7dff6a', weapon: 'staff', foot: [2, 'bare'], passive: 'gob_healer',
      tierNames: ['Goblin Shaman', 'Goblin Hexer', 'Goblin Witch-Doctor'],
      ability: { id: 'gob_mend', mana: 45, name: 'Swamp Mend', desc: 'Brews a healing fog over the most wounded allies: heals 20% HP and cleanses poison, burns and acid.',
        up: ['T2: The fog also curses nearby enemies with poison.', 'T3: Heals 26%, then keeps mending 2% HP/s for 4s; the curse becomes a lingering plague.'] } },
    orc_shamans: { name: 'Orc Shaman', race: 'Orcs', cls: 'support', rarity: 'rare', count: 1, hp: 70, atk: 7, armor: 10,
      range: 100, speed: 26, aspd: 1.3, cost: 3, sprite: 'orc_shaman', ranged: true, kite: true, proj: 'bolt', projColor: '#7af0e0', weapon: 'staff', foot: [3, 'bare'], passive: 'gob_healer',
      tierNames: ['Orc Shaman', 'Orc Spirit-Talker', 'Orc Spirit-Caller'],
      ability: { id: 'orc_spirits', mana: 70, name: 'Ancestral Spirits', desc: 'Heals nearby allies 11% HP and sends them into a Bloodlust: +25% attack speed for 4s.',
        up: ['T2: Spirit Link: heals 13%, and the Bloodlust adds +10% damage and 10% lifesteal.', 'T3: Spirits answer from afar: a longer reach, and the link mends 1% HP/s for 5s.'] } },
    // --- rare ---
    goblin_chieftain: { name: 'Goblin Chieftain', race: 'Goblins', cls: 'support', rarity: 'rare', count: 1, hp: 60, atk: 8, armor: 15,
      range: 12, speed: 30, aspd: 1.0, cost: 3, sprite: 'goblin_chief', weapon: 'staff', foot: [2, 'bare'],
      ability: { id: 'gob_rally', mana: 50, name: 'Rally the Horde', desc: 'Your whole team gains +25% attack speed and +15% damage for 5s.',
        up: ['T2: The rally also heals everyone 10%.', 'T3: Two goblin warriors rush in to join the fight.'] } },
    worg_riders: { name: 'Worg Rider', race: 'Goblins', cls: 'brawler', rarity: 'rare', count: 1, hp: 55, atk: 10, armor: 15,
      range: 16, speed: 52, aspd: 1.0, cost: 3, sprite: 'worg_rider', weapon: 'spear', rad: 9, foot: [3, 'paw'],
      transform: { at: 0, into: 'worg_rider_foot', heal: 1 },
      ability: { id: 'gob_ridedown', mana: 50, name: 'Ride Down', desc: 'Charges through the enemy line, spearing everyone in the path. When the worg falls, its goblin leaps down and fights on with his spear.',
        up: ['T2: Tramples enemies aside and the worg savages the target.', 'T3: The charge whips the riders into a frenzy (+50% attack speed).'] } },
    worg_rider_foot: { name: 'Unhorsed Goblin', tierNames: ['Unhorsed Goblin', 'Unhorsed Raider', 'Unhorsed Warboss'], race: 'Goblins', cls: 'brawler', rarity: 'rare', hidden: true, count: 1,
      hp: 19, atk: 6.5, armor: 15, range: 14, speed: 36, aspd: 0.95, cost: 3, sprite: 'gob_worgrider', weapon: 'spear', foot: [2, 'boot'], passive: 'dismounted',
      fromMount: { sprite: 'worg', def: 'worgs', body: 'quad', rad: 9, off: 6, rage: 0.15 } },
    goblin_stomper: { name: 'Goblin Stomper', race: 'Goblins', cls: 'tank', rarity: 'rare', count: 1, hp: 135, atk: 12, armor: 30,
      range: 18, speed: 20, aspd: 1.6, cost: 3, sprite: 'goblin_stomper', weapon: 'fists', heavy: true, rad: 11, foot: [6, 'boot'],
      ability: { id: 'gob_pistonslam', mana: 55, name: 'Piston Slam', desc: 'Smashes the ground, damaging and stunning nearby enemies.',
        up: ['T2: A bigger shockwave that throws enemies back.', 'T3: Overdrive: a second slam, and the furnace vents fire.'] } },
    // --- epic ---
    goblin_cannon: { name: 'Goblin Cannon Walker', race: 'Goblins', cls: 'marksman', rarity: 'epic', count: 1, hp: 150, atk: 16, armor: 25,
      range: 150, speed: 18, aspd: 1.9, cost: 4, sprite: 'goblin_cannon', ranged: true, proj: 'boulder', weapon: 'fists', heavy: true, rad: 11, foot: [6, 'boot'],
      ability: { id: 'gob_barrage', mana: 60, name: 'Barrage', desc: 'Fires 3 explosive shells into the enemy ranks.',
        up: ['T2: 5 shells with bigger blasts.', 'T3: Twin cannons: 8 incendiary shells.'] } },
    goblin_gyrocopter: { name: 'Goblin Gyrocopter', tierNames: ['Goblin Gyrocopter', 'Goblin Whirlybird', 'Goblin Sky-Reaver'], race: 'Goblins', cls: 'marksman', rarity: 'epic', count: 1, hp: 88, atk: 8.4, armor: 15,
      range: 115, speed: 40, aspd: 0.9, cost: 4, sprite: 'goblin_copter', tierMul: [1, 1.5, 2.25], ranged: true, kite: true, proj: 'arrow', weapon: 'fists', fly: true, hover: true, poise: 40, rad: 11, body: 'construct', material: 'metal',
      ability: { id: 'gob_strafe', mana: 55, name: 'Strafing Run', desc: 'A goblin flying machine with a nose crossbow. Strafing Run: sweeps the enemy line with a burst of 6 crossbow bolts; each further bolt in the same target deals 30% more.',
        up: ['T2: 8 bolts that set their targets alight.', 'T3: Twin repeaters: 10 bolts, and the rotor wash throws nearby enemies back.'] } },
    // --- legendary ---
    goblin_blimp: { name: 'Goblin War-Blimp', tierNames: ['Goblin War-Blimp', 'Goblin Sky-Barge', 'Goblin Dread-Zeppelin'], race: 'Goblins', cls: 'summoner', rarity: 'legendary', count: 1, hp: 480, atk: 26, armor: 30,
      range: 40, speed: 34, aspd: 2.1, cost: 6, sprite: 'goblin_blimp', tierMul: [1, 1.75, 2.95], ranged: true, proj: 'pot', bowH: 0.1, weapon: 'fists', fly: true, hover: true, poise: 160, rad: 17, big: true, body: 'construct', material: 'metal', passive: 'gob_blimp', bag: { shot: 0.75, hurled: 2.2 },
      ability: { id: 'gob_paradrop', mana: 60, name: 'Para-Drop', desc: 'A slow, tough airship that drifts over the enemy dropping bombs that burst on everyone below. Shots only punch holes in its bag (25% less damage), but what is hurled at it from below tears it open (2.2x), and badly hurt it sinks until any blade can reach it. Para-Drop: tips 3 goblins over the rail onto the enemy line.',
        up: ['T2: 4 goblins drop, one of them a bomber, and the bombs burst wider.', 'T3: 6 goblins (two bombers) and a cluster of fire bombs.'] } },
    goblin_king: { name: 'Goblin King', race: 'Goblins', cls: 'summoner', rarity: 'legendary', count: 1, hp: 330, atk: 24, armor: 25,
      range: 14, speed: 24, aspd: 1.3, cost: 6, sprite: 'goblin_king', weapon: 'staff', passive: 'gob_court', rad: 12, big: true, foot: [5, 'bare'],
      ability: { id: 'gob_royal', mana: 42, name: 'Royal Summons', desc: 'Calls 3 goblins. For 6s his court gains +50% attack speed and +60% damage, all other goblins +20% of both; everyone else strikes 30% faster. Two guards start at his side.',
        up: ['T2: Calls 4 goblins and a royal archer. His court +60% attack speed and +75% damage, all other goblins +25% of both, everyone else 40% faster.', 'T3: Musters a battle line: 4 goblins and a Hobgoblin captain in front, a royal archer behind.'] } },
    // --- mythic ---
    goblin_mech: { name: 'Goblin Siege Mech', tierNames: ['Goblin Siege Mech', 'Goblin War Colossus', 'Goblin Doom-Mech'], race: 'Goblins', cls: 'tank', rarity: 'mythic', count: 1, hp: 1280, atk: 74, armor: 50,
      range: 150, speed: 20, aspd: 1.5, cost: 9, sprite: 'goblin_mech', ranged: true, proj: 'boulder', weapon: 'fists', heavy: true, big: true, rad: 22, poise: 240, foot: [8, 'boot'], body: 'construct', material: 'metal',
      hybrid: { range: 26, on: 40, off: 80, shot: 0.8, melee: 1.3 }, aoeLook: 'm_turn', grabCd: 7, // shells from the shoulder cannons at range, the wrecking claws up close (its moves there: js/eight/siegemech.js)
      ability: { id: 'gob_broadside', mana: 70, name: 'Full Broadside', desc: 'A goblin war-chief\'s iron colossus: it shells foes from its shoulder cannons and smashes anything that gets close with its claws. Full Broadside: 6 explosive shells into the enemy ranks, then a stamp that stuns everything around it.',
        up: ['T2: 8 incendiary shells.', 'T3: 10 incendiary shells and a wider stamp.'] } },
    // --- hidden summons ---
    goblin_archer: { name: 'Royal Archer', race: 'Goblins', cls: 'ranger', rarity: 'common', count: 1, hp: 16, atk: 4.2, armor: 0,
      range: 105, speed: 32, aspd: 1.2, cost: 1, sprite: 'goblin_archer', ranged: true, kite: true, proj: 'arrow', weapon: 'shank', hidden: true, foot: [2, 'bare'], fastest: 0.5 }, // (an archer: no Frenzy, and never more than two arrows a second. User, 27 Dec)
    goblin_minion: { name: 'Royal Goblin', race: 'Goblins', cls: 'brawler', rarity: 'common', count: 1, hp: 12, atk: 3, armor: 5,
      range: 10, speed: 34, aspd: 0.9, cost: 1, sprite: 'goblin_minion', weapon: 'club', hidden: true, foot: [2, 'bare'],
      ability: { id: 'frenzy', mana: 40, name: 'Frenzy', desc: 'Attack twice as fast for 3s.' } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });
  // the Orc Warchief is the orc chieftain: a front-line leader with higher stats than other low-tier units
  if (G.UNITS.orc_warchief) G.UNITS.orc_warchief.foot = [3, 'boot'];

  // ---------- abilities ----------
  const AB = G.ABILITIES, PS = G.PASSIVES;
  const AP = (u) => u.atk * (u.ap || 1);
  const foes = (api, u) => api.enemies(u).filter((v) => !(v.invis > 0) && !v.gone);
  const segDist = (v, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((v.x - ax) * dx + (v.y - ay) * dy) / L2)); return Math.hypot(v.x - ax - dx * t, v.y - ay - dy * t); };
  const fling = (api, src, v, power) => { if (!v.alive || v.rad >= 14 || v.stunImm || api.flying(v)) return; const a = Math.atan2(v.y - src.y, v.x - src.x), vx = Math.cos(a) * 90 * power, vy = Math.sin(a) * 50 * power, vz = 130 * power;
    if (api.toss) api.toss(src, v, vx, vy, vz); else { v.vx = vx; v.vy = vy; v.vz = vz; v.z = Math.max(v.z, 1); } }; // (a thrown unit crashes into its friends where it lands)
  const leapAt = (u, v, mul) => { u.vx = (v.x - u.x) * 2.2; u.vy = (v.y - u.y) * 2.2; u.z = 1; u.vz = 120; u.tgt = v; u.leapMul = mul; };
  const summonAround = (api, u, id, tier, n, o = {}) => { const out = []; if (!api.summon) return out;
    for (let i = 0; i < n; i++) { const a = (i / Math.max(1, n)) * Math.PI * 2 + api.R() * 0.5, d = 14 + api.R() * 10; const m = api.summon(u, id, tier, u.x + Math.cos(a) * d + u.face * 6, u.y + Math.sin(a) * d * 0.7, o); if (m) out.push(m); }
    return out; };

  AB.gob_bigbomb = (api, u, t, T) => { if (!t) return;
    api.shoot(u, t, { kind: 'pot', dmg: AP(u) * (T >= 2 ? 3 : 2.2), aoe: T >= 2 ? 26 : 20, ignite: 1, knock: T >= 2 ? 90 : 50, split: T >= 3, arc: 34, speed: 140, aim: { x: t.x, y: t.y } }); };
  // ---- Goblin Bombers: run in, blow up. The blast goes off on contact, or when the bomber is cut down first ----
  // One bomb is a third of what it takes to kill nearly any single 2-cost unit of its own tier (about 25 / 41 / 68 damage), so a
  // pack of three that gets there blows one up; the blast hits everything in reach just as hard. The bomber takes
  // exactly what its bomb deals (far more than it has, as a rule; one that lives through it lights another fuse)
  const BOMB = { mul: [8.9, 12.2, 16.6], r: [21, 24, 27], again: 1.4 }; // × attack, blast radius (by tier), seconds to a new bomb
  const bomberBlast = (api, u) => { if (u.boomed) return; u.boomed = true; const T = Math.min(3, u.tier || 1);
    api.explode(u.x, u.y, BOMB.r[T - 1], AP(u) * BOMB.mul[T - 1], u, { ignite: T >= 3 ? 0.9 : 0, knock: T >= 2 ? 120 : 60, crater: T >= 2 }); };
  PS.gob_bomber = {
    onTick(api, u, dt) { if (u.boomed && u.alive) { u._refuse = (u._refuse || 0) + (dt || 1 / 60); if (u._refuse > BOMB.again) { u.boomed = false; u._refuse = 0; } return; } if (!u.alive || u.stun > 0) return;
      for (const v of foes(api, u)) if (!api.flying(v) && api.gap(u, v) <= u.range + u.rad + v.rad + 2) { bomberBlast(api, u); if (u.alive) api.damage(u, u, AP(u) * BOMB.mul[Math.min(3, u.tier || 1) - 1], { explode: true }); return; } },
    onDeath(api, u) { bomberBlast(api, u); } };
  AB.gob_fuse = (api, u) => { api.buff(u, 'spd', 1.7, 2.2); api.label(u, 'Short fuse!'); if (G.Moves) G.Moves.act(u, 'gob_fuse', 2.2, { loop: [0.3, 0.7, 0.36], hit: 0.2, out: 0.2 }); };
  // ---- Goblin Gyrocopter: a burst of crossbow bolts ----
  G.STRAFE = 0.3;
  AB.gob_strafe = (api, u, t, T) => { const es = foes(api, u); if (!es.length) return; const n = T >= 3 ? 10 : T >= 2 ? 8 : 6;
    const hits = new Map(); // (each further bolt in the same foe does G.STRAFE more: strong against a few, as it was already against many. User, 30 Dec: "Buff stomper and gyrocopter")
    for (let i = 0; i < n; i++) { const v = es[(api.R() * es.length) | 0], q = hits.get(v) || 0; hits.set(v, q + 1); api.shoot(u, v, { kind: 'arrow', dmg: AP(u) * (T >= 3 ? 0.6 : 0.75) * (1 + G.STRAFE * q), speed: 250 + i * 8, type: T >= 2 ? 'fire' : undefined }); }
    if (T >= 3) for (const v of es) if (api.gap(u, v) < 48 + v.rad && !api.flying(v)) fling(api, u, v, 0.6);
    if (G.Moves) G.Moves.act(u, 'cp_strafe', 1.15, { hit: 0.12 });
    api.S.play('bow'); };
  // ---- Goblin War-Blimp: its bombs burst on whoever is below, and Para-Drop tips goblins over the rail ----
  // (user, 28 Dec: "Look into goblin blimp volatility of overwhelming wins or losses": out of every blade's reach to the end it won 81% against melee, and 21% against shooters: it crept along so slowly that they had won before it was over them. Now it is twice as fast; from half its health on it loses gas
  // and hangs lower and lower, in the end within reach of any blade; bag: a shot only makes a hole in it, but an axe, a spear or a rock hurled up at it by those below seldom misses and tears it open: the shares of the damage it takes from either)
  PS.gob_blimp = { onTick(api, u, dt) { const q = u.hp / u.maxhp, k = Math.max(0, Math.min(1, (q - 0.12) / 0.43)); u.flyAlt = 8.5 + 15.5 * k; if (q < 0.6 && !u.gone && (u._gas = (u._gas || 0) - dt) <= 0) { u._gas = 0.35 + q * 0.6; const f = u._gasI = ((u._gasI || 0) + 1) % 4; api.FX.idly(() => api.FX.steam(u.x + [12, -16, 24, -4][f] * u.face, u.y - u.alt - 46)); } },
    onHit(api, u, t) { if (!t) return; const T = u.tier || 1; api.explode(t.x, t.y, T >= 2 ? 26 : 20, AP(u) * 0.55, u, { ignite: T >= 3 ? 0.6 : 0, knock: 40 }); } };
  AB.gob_paradrop = (api, u, t, T) => {
    const ids = T >= 3 ? ['goblin_minion', 'goblin_bombers', 'goblin_minion', 'goblin_minion', 'goblin_bombers', 'goblin_minion'] : T >= 2 ? ['goblin_minion', 'goblin_bombers', 'goblin_minion', 'goblin_minion'] : ['goblin_minion', 'goblin_minion', 'goblin_minion'];
    ids.forEach((id, i) => { const m = api.summon(u, id, T, u.x + (i - (ids.length - 1) / 2) * 11 + u.face * 6, u.y + (api.R() - 0.5) * 14); if (m) { m.z = Math.min(26, (u.alt || 20) + 4); m.vz = 8; } });
    if (T >= 3) { const es = foes(api, u); for (let k = 0; k < 4 && es.length; k++) { const v = es[(api.R() * es.length) | 0]; api.shoot(u, v, { kind: 'pot', dmg: AP(u) * 1.1, aoe: 20, ignite: 0.7, knock: 50, arc: 14, speed: 120 + k * 10, aim: { x: v.x + (api.R() - 0.5) * 14, y: v.y + (api.R() - 0.5) * 10 } }); } }
    if (G.Moves) G.Moves.act(u, 'bl_drop', 1.3, { hit: 0.14 });
    api.FX.text(u.x, u.y - (u.alt || 20) - 30, 'Geronimooo!', '#ffd060', 1); api.S.play('horn'); };
  // ---- Goblin Siege Mech: Full Broadside, then a stamp ----
  AB.gob_broadside = (api, u, t, T) => { const es = foes(api, u); const n = T >= 3 ? 10 : T >= 2 ? 8 : 6;
    for (let i = 0; i < n && es.length; i++) { const v = es[(api.R() * es.length) | 0];
      api.shoot(u, v, { look: G.SiegeMech && G.SiegeMech.shell, lit: 1, gun2: i % 2, kind: T >= 2 ? 'fireball' : 'boulder', dmg: AP(u) * 0.8, aoe: 24, ignite: T >= 2 ? 0.7 : 0, knock: 60, arc: 46, speed: 150 + i * 10, aim: { x: v.x + (api.R() - 0.5) * 18, y: v.y + (api.R() - 0.5) * 12 } }); const p = api.B.proj[api.B.proj.length - 1]; if (p && p.src === u && p.hold) p.hold = Math.min(p.T * 0.5, 0.14 + (i >> 1) * 0.055); } /* (two by two out of the guns; each lands when it always did) */
    api.FX.smoke(u.x + u.face * 22, u.y - 70); api.S.play('boom');
    slam(api, u, T >= 3 ? 72 : 58, 1.1, 1.3); };

  AB.orc_axestorm = (api, u, t, T) => {
    const es = foes(api, u).sort((a, b) => api.dist(u, a) - api.dist(u, b)).slice(0, 8), n = T >= 3 ? 7 : T >= 2 ? 5 : 3;
    if (!es.length) return; if (G.Moves) G.Moves.act(u, 'ax_storm', 0.62, { hit: 0.07 });
    for (let i = 0; i < n; i++) { const v = es[i % es.length]; api.shoot(u, v, { kind: 'weapon', dmg: AP(u) * 1.3, speed: 200 + i * 14, arc: 10, stun: T >= 2 ? 0.3 : 0, pierceLine: T >= 3 }); } };

  AB.orc_drums = (api, u, t, T) => { const r = T >= 3 ? 115 : 80; if (G.Moves) G.Moves.act(u, 'dr_roll', 1.3, { hit: 0.16 });
    for (const v of api.allies(u)) if (api.dist(u, v) < r) { api.buff(v, 'aspd', 1.3, 4); if (T >= 2) api.buff(v, 'atk', 1.2, 4); if (T >= 3) api.mend(u, v, 0.1); }
    api.FX.ring(u.x, u.y, r, '#e0c040'); api.FX.ring(u.x, u.y, r * 0.6, '#ff8a3a'); api.S.play('horn'); };

  AB.gob_phalanx = (api, u, t, T) => {
    api.buff(u, 'armor', 40, 4); if (T >= 2) api.buff(u, 'atk', 1.3, 4);
    for (const v of api.allies(u)) if (v !== u && api.dist(u, v) < 52 && v.def.race === 'Goblins') { api.buff(v, 'armor', 15, 4); if (T >= 3) api.mend(u, v, 0.15); }
    if (T >= 3) api.mend(u, u, 0.15); if (G.Moves) G.Moves.act(u, 'hob_lock', 1, { hit: 0.14 });
    api.FX.ring(u.x, u.y, 52, '#e0b040'); api.S.play('clank'); };

  AB.gob_maul = (api, u, t, T) => {
    const v = foes(api, u).filter((e) => !api.flying(e) && api.dist(u, e) < 150).sort((a, b) => api.dist(u, a) - api.dist(u, b))[0] || t;
    if (!v || api.flying(v)) return;
    leapAt(u, v, 2 * (u.ap || 1)); if (G.Moves) G.Moves.act(u, 'fo_maul', 1.45, { hit: 0.75 }); /* (js/moves/foes.js) */ api.stun && api.stun(v, 0.7);
    if (T >= 2) api.buff(u, 'ls', 0.4, 2.5);
    if (T >= 3) { for (const a of api.allies(u)) if (api.dist(u, a) < 80 && (a.def.race === 'Beasts' || a.def.race === 'Goblins')) api.buff(a, 'atk', 1.25, 4); api.FX.ring(u.x, u.y, 80, '#ffd040'); api.S.play('roar'); } };

  // ---- healers ----
  const cleanse = (v) => { if (!v.status) return; delete v.status.poison; delete v.status.acid; v.burn = 0; v.burnDps = 0; };
  const hurt = (v) => 1 - v.hp / v.maxhp;
  // the heal lands on the wounded: centre it on the ally cluster with the most missing HP
  const healSpot = (api, u, reach, r) => { const al = api.allies(u).filter((v) => !v.gone && api.dist(u, v) < reach);
    let best = null, bs = -1;
    for (const c of al) { let sc = 0; for (const v of al) if (Math.hypot(v.x - c.x, v.y - c.y) < r) sc += hurt(v) * (v.def.big ? 1.3 : 1); if (sc > bs) { bs = sc; best = c; } }
    return best ? { x: best.x, y: best.y } : { x: u.x, y: u.y }; };
  const plague = (api, u, x, y, r, T) => { const dur = T >= 3 ? 6 : 2.5, pw = AP(u) * (T >= 3 ? 0.7 : 0.4); let n = 0;
    for (const v of foes(api, u)) if (Math.hypot(v.x - x, v.y - y) < r + v.rad) { api.status(v, 'poison', dur, pw, u); n++; }
    for (let k = 0; k < (T >= 3 ? 8 : 4); k++) api.FX.smoke(x + (api.R() - 0.5) * r, y + (api.R() - 0.5) * r * 0.5);
    return n; };
  // healers start the fight a third charged and gather mana faster while friends nearby are hurt
  PS.gob_healer = { onStart(api, u) { u.mana = Math.max(u.mana || 0, (u.manaMax || 0) * 0.35); },
    onTick(api, u, dt) { if (!u.manaMax || u.channel || u.mana >= u.manaMax || u.mana < 0.5 && (u._hRest = (u._hRest || 0) + dt) < 3) return; if (u.mana >= 0.5) u._hRest = 0; u._hT = (u._hT || 0) - dt;
      if (u._hT <= 0) { u._hT = 0.5; let miss = 0, n = 0; for (const v of api.allies(u)) if (!v.gone && api.dist(u, v) < 150) { miss += hurt(v); n++; } u._hNeed = n ? miss / n : 0; }
      u.mana = Math.min(u.manaMax, u.mana + dt * (1 + 6 * (u._hNeed || 0))); } };
  AB.gob_mend = (api, u, t, T) => {
    const r = T >= 3 ? 58 : T >= 2 ? 50 : 42, pct = T >= 3 ? 0.26 : 0.2, sp = healSpot(api, u, 150, r); if (G.Moves) G.Moves.act(u, 'gob_brew', 1, { hit: 0.14 });
    api.castTo(u, sp.x, sp.y - 6, '#7dff6a', { r: 8 }); api.FX.ring(sp.x, sp.y, r, '#7dff6a'); api.FX.ring(sp.x, sp.y, r * 0.55, '#c8ffb0'); api.S.play('heal');
    for (let k = 0; k < 6; k++) api.FX.smoke(sp.x + (api.R() - 0.5) * r, sp.y + (api.R() - 0.5) * r * 0.5);
    for (const v of api.allies(u)) if (!v.gone && Math.hypot(v.x - sp.x, v.y - sp.y) < r + v.rad) { api.mend(u, v, pct); cleanse(v); if (T >= 3) api.mendOver(u, v, 0.02, 4); }
    if (T >= 2) { const e = foes(api, u).filter((v) => api.dist(u, v) < 170).sort((a, b) => api.dist(u, a) - api.dist(u, b))[0];
      if (e) { plague(api, u, e.x, e.y, T >= 3 ? 46 : 28, T); api.FX.ring(e.x, e.y, T >= 3 ? 46 : 28, '#5ac83a'); } } };
  // the old Plague Hex stays registered for any saved card or enemy that still points at it
  AB.gob_hex = (api, u, t, T) => { if (!t) return; const r = T >= 3 ? 50 : T >= 2 ? 40 : 30; plague(api, u, t.x, t.y, r, T); api.FX.ring(t.x, t.y, r, '#7dff6a'); api.S.play('zap'); };

  AB.orc_spirits = (api, u, t, T) => { if (G.Moves) G.Moves.act(u, 'sh_spirits', 1.2, { hit: 0.18 });
    const r = T >= 3 ? 125 : 85, pct = T >= 3 ? 0.13 : T >= 2 ? 0.13 : 0.11; // v0.9.59: was 25 / 35 / 40% and 3% a second (72% of team fights won in his slot, the other supports about 60%)
    for (const v of api.allies(u)) if (!v.gone && api.gap(u, v) < r + v.rad) {
      api.mend(u, v, pct); api.buff(v, 'aspd', T >= 3 ? 1.22 : 1.25, 4);
      if (T >= 2) { api.buff(v, 'atk', 1.1, 4); api.buff(v, 'ls', 0.1, 4); }
      if (T >= 3) api.mendOver(u, v, 0.01, 5);
      if (v !== u) api.castBeam(u, v.x, v.y - v.spr.h * 0.5, '#7af0e0', 1); } api.castFlash(u, '#7af0e0', 10);
    api.FX.ring(u.x, u.y, Math.min(r, 120), '#7af0e0'); api.FX.ring(u.x, u.y, Math.min(r, 120) * 0.55, '#ff6a3a');
    api.text(u.x, u.y - u.spr.h - 10, 'BLOODLUST', '#ff8a5a', 0.9); api.S.play('horn'); };

  AB.gob_rally = (api, u, t, T) => {
    for (const v of api.allies(u)) { api.buff(v, 'aspd', 1.25, 5); api.buff(v, 'atk', 1.15, 5); if (T >= 2) api.mend(u, v, 0.1); }
    api.castFlash(u, '#7dff6a', 10); api.FX.ring(u.x, u.y, 90, '#7dff6a'); api.S.play('roar');
    if (T >= 3) summonAround(api, u, 'goblin_minion', 2, 2); };

  AB.gob_ridedown = (api, u, t, T) => { if (!t) return;
    const dx = t.x - u.x, dy = t.y - u.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, L = d + 40;
    const bx = u.x + ux * L, by = u.y + uy * L;
    for (const v of foes(api, u)) if (!api.flying(v) && segDist(v, u.x, u.y, bx, by) < 9 + v.rad) { api.damage(u, v, AP(u) * 1.6, { knock: T >= 2 ? 60 : 30 }); if (T >= 2) fling(api, u, v, 0.6); }
    if (T >= 2 && t.alive) api.damage(u, t, AP(u) * 0.8, {});
    u.vx = ux * 210; u.vy = uy * 210; u.z = 0.5; u.vz = 30; if (G.Moves) G.Moves.act(u, 'wr_charge', 0.8, { hit: 0.1 });
    api.FX.dust(u.x, u.y, 10); api.S.play('roar');
    if (T >= 3) api.buff(u, 'aspd', 1.5, 4); };

  const slam = (api, u, r, mul, power) => {
    api.T.crater(u.x + u.face * 10, u.y, 9 * power); api.T.trample(u.x, u.y, r * 0.7, 0.7); api.FX.dust(u.x, u.y, 18 * power); api.FX.ring(u.x, u.y, r, '#d8b070'); api.B.shake = Math.max(api.B.shake, 7 * power); api.S.play('boom');
    for (const v of foes(api, u)) if (!api.flying(v) && api.gap(u, v) < r + v.rad) { api.damage(u, v, AP(u) * mul, {}); if (v.alive) { api.stun && api.stun(v, 0.8); if (power > 1) fling(api, u, v, 0.8); } } };
  AB.gob_pistonslam = (api, u, t, T) => {
    slam(api, u, T >= 2 ? 58 : 48, 1.6, T >= 2 ? 1.2 : 1);
    if (T >= 3) { api.T.ignite(u.x, u.y, 26, 0.7); let done = false; api.channel(u, 0.75, (api2, uu, dt, el) => { if (!uu._slam2 && el >= 0.32) { uu._slam2 = 1; if (api2.aoe) api2.aoe(uu, 'slam', 0.6 - el); } if (!done && el >= 0.6) { done = true; uu._slam2 = 0; if (api2.aoeLand) api2.aoeLand(uu, 'slam'); slam(api2, uu, 62, 1.6, 1.2); } }); } };

  AB.gob_barrage = (api, u, t, T) => {
    const es = foes(api, u); if (!es.length) return;
    const n = T >= 3 ? 8 : T >= 2 ? 5 : 3;
    for (let i = 0; i < n; i++) { const v = es[(api.R() * es.length) | 0];
      api.shoot(u, v, { kind: T >= 3 ? 'fireball' : 'boulder', dmg: AP(u) * 1.5, aoe: T >= 2 ? 22 : 18, ignite: T >= 3 ? 0.8 : 0, knock: 50, arc: 44, speed: 150 + i * 12, aim: { x: v.x + (api.R() - 0.5) * 16, y: v.y + (api.R() - 0.5) * 10 } }); }
    if (G.Moves) G.Moves.act(u, 'cn_barrage', 1.2, { hit: 0.12 });
    api.FX.smoke(u.x + u.face * 14, u.y - 30); api.S.play('boom'); };

  // The Goblin King: a few guards at his side from the start, and more on every Royal Summons
  const royal = (api, u, n) => summonAround(api, u, 'goblin_minion', u.tier || 1, n);
  PS.gob_court = { onStart(api, u) { if (!(api.B.time > 1)) u.mana = Math.max(u.mana || 0, u.manaMax * 0.5); royal(api, u, G.GOBCOURT.guards[(u.tier || 1) - 1]); } }; // (until v0.9.149 each of his goblins that fell gave him 8 mana for the next call, and the one who felled it 8 as well: whoever strikes many at once cast without end, everyone else drowned in goblins)
  const rank = (api, u, id, T, n, dx) => { const out = []; for (let i = 0; i < n; i++) { const m = api.summon(u, id, T, u.x + u.face * dx + (api.R() - 0.5) * 4, u.y + (i - (n - 1) / 2) * 13); if (m) out.push(m); } return out; };
  // (v0.9.127b, user 26 Dec: "Goblin king's units are too strong. They're goblins after all": his goblins have the numbers of the goblins one can buy, js/balance.js LIKE; he himself as before, and only one more a call: user, 26 Dec; never above COURT.most at a time)
  const COURT = G.GOBCOURT = { guards: [2, 2, 2], calls: [3, 4, 4], bows: [0, 1, 1], most: [5, 7, 8], zeal: [[1.5, 1.6], [1.6, 1.75], [1.6, 1.75]], horde: [[1.2, 1.2], [1.25, 1.25], [1.25, 1.25]], rest: [1.3, 1.4, 1.4] }; // (v0.9.154, user, 27 Dec: "The goblin king also spawns too many units in general"; before 2 / 2 / 3 guards, 4 / 5 / 5 a call, 0 / 1 / 3 archers and never above 9 / 11 / 14, at 38 mana, each goblin +45-55% attack speed and +30-35% damage. Fewer goblins, but his horn does more, and for everyone: rest, the attack speed of all others on his side. zeal: his own court; horde: every other goblin on his side, until 30 Dec as much as his court, which made a goblin team as strong as he alone was: that strength is the Goblins' bonus now, js/data.js)
  AB.gob_royal = (api, u, t, T) => {
    const K = COURT, k = Math.max(1, Math.min(3, T)) - 1; let room = K.most[k] - api.allies(u).filter((v) => v.summoned && v.owner === u && v.alive).length; const some = (n) => { const m = Math.max(0, Math.min(n, room)); room -= m; return m; };
    if (T >= 3) { // a battle line: warriors and a Hobgoblin captain in front, royal archers behind
      if (G.UNITS.hobgoblins) rank(api, u, 'hobgoblins', 3, some(1), 30);
      rank(api, u, 'goblin_minion', T, some(K.calls[k]), 20); rank(api, u, 'goblin_archer', T, some(K.bows[k]), -16);
    } else { royal(api, u, some(K.calls[k])); if (T >= 2) summonAround(api, u, 'goblin_archer', T, some(K.bows[k])); }
    for (const v of api.allies(u)) if (v !== u && v.def.race === 'Goblins') { const z = (v.summoned && v.owner === u ? K.zeal : K.horde)[k]; api.buff(v, 'aspd', z[0], 6); api.buff(v, 'atk', z[1], 6); } else if (v !== u) api.buff(v, 'aspd', K.rest[k], 6); // (for the King: his own court most of all, every other goblin on his side too; the others strike faster to his horn)
    if (G.Moves) G.Moves.act(u, 'king_call', 1.05, { hit: 0.16 });
    api.castFlash(u, '#ffd860', 13); api.FX.ring(u.x, u.y, 40, '#f2c23a'); api.S.play('horn'); };
})();
