// ===== WARCAMP — more Orcs: Wyvern Rider (legendary), Boar Riders (uncommon), Black Orc Ironhide (epic) =====
// The shared orc rig, weapons and gear below are copied from goblins.js so these orcs match the existing ones exactly.
// Tier story (user direction): T1 no armour / crude gear → T2 studded leather + better weapon → T3 metal plate + better or dual weapons.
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
  function figure(sp, pose) {
    const T = pose.tier || 1, atk = pose.atk || 0, thr = pose.throw || 0; // thr: a throw, 1 cocked back, 2 let fly (battle.js throwAct)
    const H = Math.round(sp.H * (sp.upK || (sp.species === 'gob' ? 1.16 : 1.12)) * (1 + (T - 1) * (sp.grow || 0))), u = H / 16, b = (sp.build || 1) * (1 + (T - 1) * (sp.bulk || 0));
    const W = Math.ceil(H * 2.9), HC = Math.ceil(H * 2.15);
    const S = surf(W, HC), P = S.P;
    const cx = Math.round(W * 0.42), fy = Math.round(H * 1.95);
    const ph = pose.walk || 0, sw = thr ? (thr === 2 ? 0.95 : 0.7) : atk ? 0 : Math.sin(ph * Math.PI / 2), bob = atk || thr ? 0 : Math.abs(Math.cos(ph * Math.PI / 2)) * 0.5 * u;
    const legL = 5 * u * (sp.legK || 1), GA = G.Gait && G.Gait.two(pose, { A: 0.74 * legL, up: 1.9 * u, leg: legL, bob: 0.9 * u, n: -0.1 * u, f: 0.5 * u, L: 1.85 * u * b * (sp.legW || 1) * 1.9 + 0.8, fc: 0.85 * u, kind: sp.boot && sp.boot(T) ? 'boot' : 'bare' }), hipY = fy - legL - (GA ? GA.bob - 0.35 * u : bob) + (atk === 2 || thr ? 0.5 * u : 0); // (GA: walking, js/gait.js: feet planted, the knees solved)
    const tH = 5.4 * u * (sp.torsoK || 1), tW = 5 * u * b;
    const lean = (sp.lean || 0) * u + (thr ? (thr === 1 ? -0.6 * u : 1.3 * u) : atk === 2 ? 0.9 * u : atk === 1 ? -0.5 * u : 0);
    const tTop = hipY - tH;
    const hr = 2.3 * u * (sp.headK || 1) * (sp.species === 'gob' ? 1.04 : 1.16);
    const hx = cx + (sp.species === 'gob' ? 0.8 : 1.3) * u + lean * 1.2 + (sp.headDX || 0) * u, hy = tTop - hr * (sp.species === 'gob' ? 0.82 : 0.8) + (sp.headDY || 0) * u;
    const sk = tones(sp.skin);
    const shY = tTop + 1.45 * u, bsx = cx + tW * 0.3 + lean * 0.75, fsx = cx - tW * 0.17 + lean * 0.5; // (seen a little from the front: the near shoulder sits back on the trunk, the far one at its front edge, behind it)
    const Gx = { P, u, b, T, pose, atk, sw, cx, fy, hipY, tTop, tH, tW, hx, hy, hr, sk, lean, shY, W, H, sp };
    // weapon + arm angles
    let wa = atk === 1 ? -2.35 : atk === 2 ? 0.55 : -0.85 + sw * 0.22;
    if (sp.wa) wa = sp.wa(atk, sw, wa, T); else if (!atk && sp.weapon && /greataxe/.test(sp.weapon(T) || '')) wa = -0.68 + sw * 0.16; // (a big head, carried clear of the face)
    const wName = sp.weapon && sp.weapon(T), pole = /spear|lance|pike|pitchfork|trident|javelin|halberd|glaive/.test(wName || '');
    if (thr === 1) wa = pole ? -0.18 : -2.75; // cocked behind the head: a spear held level over the shoulder, anything else laid back
    const armL = 6 * u * (sp.armK || 1), aw = 1.9 * u * b * (sp.armW || 1);
    const armA = thr === 2 ? 0 : atk === 2 ? Math.min(/totem/.test(wName || '') ? 0.15 : 0.55, wa + 1.25) : wa + 1.25;
    // a near arm that would swing up across the face goes up past the back of the head instead, the hand behind the crown (raised)
    const raised = thr === 1 || (!thr && (atk === 1) && !!wName && !/bow|totem/.test(wName) && Math.sin(armA + 0.4) * 0.5 + Math.sin(armA - 0.3) * 0.52 < -0.28), both = wName === 'bigbomb', reach = raised && !thr ? (sp.species === 'gob' ? 1.4 : wName === 'mallet' ? 1.35 : 1) : thr === 2 ? 1.12 : thr === 1 && pole ? 1.25 : 1; // (reach: over a big crown, so the fist and a short blade still show)
    const eA = thr === 1 ? (pole ? -2.1 : -2.75) : raised ? (both ? -1.75 : -2.2) : armA + 0.4, hA = thr === 1 ? (pole ? -1.5 : -1.75) : raised ? (both ? -1.45 : -1.5) : armA - 0.3; // (a throw: elbow back at shoulder height, hand up behind the head; then whipped through to the front)
    const ex = fsx + Math.cos(eA) * armL * 0.5 * reach, ey = shY + Math.sin(eA) * armL * 0.5 * reach;
    const hxf = ex + Math.cos(hA) * armL * 0.52 * reach, hyf = ey + Math.sin(hA) * armL * 0.52 * reach;
    let bA = atk === 1 ? 0.6 : atk === 2 ? 1.95 : Math.PI / 2 - 0.4 - sw * 0.55;
    if (sp.backArm) bA = sp.backArm(atk, sw, bA, T);
    if (thr) bA = thr === 1 ? -0.5 : 2.35; // the other arm points the way, then swings back
    let bex = bsx + Math.cos(bA + 0.25) * armL * 0.5, bey = shY + Math.sin(bA + 0.25) * armL * 0.5;
    let bhx = bex + Math.cos(bA - 0.2) * armL * 0.5, bhy = bey + Math.sin(bA - 0.2) * armL * 0.5;
    // a chop or a lowered weapon never sinks into the ground: tilt it up until it clears the foot line
    let wd = wa; if (wName && !pose.unarmed && thr !== 2 && Math.sin(wd) > 0.05) {
      const sinks = (aa) => { const T2 = surf(W, HC); WEAP[wName](T2.P, hxf, hyf, aa, u, T, { swing: atk === 1 }); const y0 = Math.max(0, fy - 1), d = T2.g.getImageData(0, y0, W, HC - y0).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) return true; return false; };
      for (let n = 0; n < 14 && sinks(wd); n++) wd += Math.cos(wd) >= 0 ? -0.08 : 0.08; }
    if (/greataxe/.test(wName || '') && !pose.unarmed && !thr) { // two hands on the haft: the far one higher up it
      bhx = hxf + Math.cos(wd) * 2.7 * u; bhy = hyf + Math.sin(wd) * 2.7 * u; const dx = bhx - bsx, dy = bhy - shY, d = Math.hypot(dx, dy) || 1, m = Math.min(d, armL * 1.1), h = Math.sqrt(Math.max(0, armL * armL * 0.25 - m * m * 0.25));
      bhx = bsx + dx / d * m; bhy = shY + dy / d * m; bex = (bsx + bhx) / 2 - dy / d * h * Math.sign(dx || 1); bey = (shY + bhy) / 2 + Math.abs(dx) / d * h; }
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
    if (wpn && !pose.unarmed && thr !== 2) { // (let fly: the hand is empty)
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
    if (Gx.wd != null) joints.wpn = { at: rl(hxf, hyf), dir: [Math.cos(Gx.wd), Math.sin(Gx.wd)], w: 0.7 * u };
    return { c, ax: cx, ay: fy, h: fy - (hy - hr), face: { x: hx + hr * 0.25, y: hy + hr * 0.1, r: hr * 1.25 }, hand: [hxf - cx, hyf - fy], joints };
  }

  // ---------- head-gear helpers ----------
  const helm = {
    pot(G) { const { P, hx, hy, hr, u } = G; P.se(hx - hr * 0.05, hy - hr * 0.55, hr * 1.12, hr * 0.62, C.rust); P.r(hx - hr * 1.15, hy - hr * 0.35, hr * 2.3, Math.max(1, u * 0.6), C.rustD); P.px(hx + hr * 0.4, hy - hr * 0.8, '#b08c6a'); },
    horned(G, horn = C.bone) { const { P, hx, hy, hr, u } = G;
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

  // =====================================================================================================
  // NEW ORCS — everything below is specific to this file
  // =====================================================================================================
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});
  const memo = new Map(), cached = (k, fn) => { if (A.recording && A.recording()) return fn(); if (!memo.has(k)) memo.set(k, fn()); return memo.get(k); };

  // ---------- extra weapons ----------
  WEAP.javelin = (P, x, y, a, u, T) => { // short throwing spear
    const [dx, dy] = ang(a), nx = -dy, ny = dx, L = 7 * u;
    P.l(x - dx * 3.2 * u, y - dy * 3.2 * u, x + dx * L, y + dy * L, 1.2, T >= 3 ? C.woodD : C.wood);
    const tx = x + dx * L, ty = y + dy * L, tip = T === 1 ? C.boneD : T >= 3 ? C.steel : C.iron;
    P.p([[tx + nx * u * 0.8, ty + ny * u * 0.8], [tx + dx * 2.6 * u, ty + dy * 2.6 * u], [tx - nx * u * 0.8, ty - ny * u * 0.8]], tip);
    if (T >= 3) P.p([[tx - dx * 0.4 * u + nx * u * 1.3, ty - dy * 0.4 * u + ny * u * 1.3], [tx + dx * 0.7 * u + nx * u * 0.4, ty + dy * 0.7 * u + ny * u * 0.4], [tx - dx * 0.2 * u, ty - dy * 0.2 * u]], C.steelD); // barb
    if (T === 1) P.l(tx - dx * u, ty - dy * u, tx - dx * 0.2 * u, ty - dy * 0.2 * u, 1.3, C.rope);
    if (T >= 2) P.px(x - dx * 2.8 * u, y - dy * 2.8 * u, T >= 3 ? '#b01818' : C.leatherL);
  };
  WEAP.cleaver = (P, x, y, a, u, T) => { // the black orc's slab of a cleaver
    const [dx, dy] = ang(a), nx = -dy, ny = dx, L = (T >= 3 ? 7.2 : 6.6) * u;
    P.l(x - dx * 1.4 * u, y - dy * 1.4 * u, x + dx * 1.6 * u, y + dy * 1.6 * u, 1.8, T >= 3 ? '#2a2026' : C.leatherD);
    const b0x = x + dx * 1.6 * u, b0y = y + dy * 1.6 * u, wB = (T >= 2 ? 2.7 : 2.4) * u, col = T >= 3 ? '#4a4c56' : T >= 2 ? C.iron : '#6a6d76';
    P.p([[b0x - nx * 0.6 * u, b0y - ny * 0.6 * u], [b0x + dx * L - nx * 0.6 * u, b0y + dy * L - ny * 0.6 * u], [b0x + dx * (L + 0.8 * u) + nx * wB, b0y + dy * (L + 0.8 * u) + ny * wB], [b0x + nx * wB * 0.9, b0y + ny * wB * 0.9]], col);
    P.l(b0x + nx * wB * 0.85 + dx * 0.4 * u, b0y + ny * wB * 0.85 + dy * 0.4 * u, b0x + dx * L + nx * wB * 0.95, b0y + dy * L + ny * wB * 0.95, 1.2, T >= 3 ? '#c8ccd6' : T >= 2 ? C.steel : '#a9b0b8');
    if (T === 1) { P.px(b0x + dx * L * 0.4 + nx * wB * 0.4, b0y + dy * L * 0.4 + ny * wB * 0.4, C.ironD); P.px(b0x + dx * L * 0.7 + nx * wB * 0.3, b0y + dy * L * 0.7 + ny * wB * 0.3, C.ironD); }
    if (T >= 2) P.e(b0x + dx * 1.4 * u + nx * wB * 0.35, b0y + dy * 1.4 * u + ny * wB * 0.35, 0.7 * u, 0.7 * u, '#1a1418');
    if (T >= 3) for (let k = 0; k < 2; k++) { const px = b0x + dx * (2.2 + k * 2.6) * u - nx * 0.6 * u, py = b0y + dy * (2.2 + k * 2.6) * u - ny * 0.6 * u; P.p([[px, py], [px - nx * 1.2 * u + dx * 0.5 * u, py - ny * 1.2 * u + dy * 0.5 * u], [px + dx * 1 * u, py + dy * 1 * u]], '#4a4c56'); }
  };

  // ---------- extra head-gear ----------
  helm.skull = (G) => { // a wyvern skull worn as a helm: bone dome, snout over the brow, swept horn
    const { P, hx, hy, hr, u } = G;
    mk(P, 'horn', { z: 0.001, zp: hr * 0.4, out: G.still ? 0 : 0.5, root: [hx - hr * 0.4, hy - hr * 0.9] }); P.l(hx - hr * 0.4, hy - hr * 0.9, hx - hr * 1.8, hy - hr * 1.5, 1.6 * u, C.boneD); P.l(hx - hr * 1.8, hy - hr * 1.5, hx - hr * 2.3, hy - hr * 1.0, 1.2 * u, C.boneD);
    mk(P, 'hat', { zs: 1.6 }); P.se(hx + hr * 0.05, hy - hr * 0.62, hr * 1.18, hr * 0.68, C.bone);
    P.p([[hx + hr * 0.5, hy - hr * 0.95], [hx + hr * 1.95, hy - hr * 0.58], [hx + hr * 1.85, hy - hr * 0.22], [hx + hr * 0.55, hy - hr * 0.28]], C.bone);
    P.e(hx + hr * 0.5, hy - hr * 0.66, hr * 0.26, hr * 0.2, C.ink);
    for (let k = 0; k < 3; k++) P.px(hx + hr * (0.95 + k * 0.32), hy - hr * 0.14, C.white);
    P.l(hx - hr * 0.8, hy - hr * 0.32, hx + hr * 0.2, hy - hr * 0.98, 1.1, C.boneD);
  };
  helm.goggles = (G) => { // leather flying cap with brass goggles pushed up
    const { P, hx, hy, hr, u } = G;
    P.se(hx - hr * 0.1, hy - hr * 0.55, hr * 1.06, hr * 0.56, C.leatherD);
    P.l(hx - hr * 0.85, hy - hr * 0.15, hx - hr * 1.35, hy + hr * 0.55, 1.4 * u, C.leatherD);
    P.r(hx - hr * 1.0, hy - hr * 0.62, hr * 2.1, Math.max(1, u * 0.5), '#3a2210');
    for (const gx of [hx + hr * 0.05, hx + hr * 0.78]) { P.e(gx, hy - hr * 0.74, hr * 0.36, hr * 0.32, '#c8a050'); P.e(gx, hy - hr * 0.74, hr * 0.2, hr * 0.18, '#8ad0ff'); }
  };

  // ---------- a seated orc rider (boar riders, wyvern rider) — far arm behind the torso, near leg along the flank ----------
  // returns { rein: [x, y] far hand, head: {x, y, r}, top }
  function seatedOrc(P, sx, sy, s, T, pose, o = {}) {
    const atk = pose.atk || 0, flying = (pose.wing || 0) > 0;
    const strike = atk === 2 || (flying && atk > 0), wind = atk === 1 && !flying;
    const skin = o.skin || '#5e9038', sk = tones(skin);
    const bob = pose.walk && !pose.gait ? Math.abs(Math.cos(pose.walk * Math.PI / 2)) * 0.7 * s : 0;
    const lean = (strike ? 1.8 : wind ? -1.0 : 0.6) * s;
    const tH = 7.6 * s, tW = 5.4 * s, hipY = sy - bob, tTop = hipY - tH;
    const shY = tTop + 1.3 * s, bsx = sx + tW * 0.3 + lean * 0.8, fsx = sx - tW * 0.17 + lean * 0.5, hx0 = sx + tW * 0.24 + lean * 0.8; // (the near shoulder back on the trunk, the far one at its front edge; hx0: what the near hand's reach is counted from)
    const armDark = T >= 3 ? '#26242a' : sk.d, armCol = T >= 3 ? '#3e3c44' : sk.b;
    // behind the body: back gear, then the far arm reaching forward to the reins (darker)
    const rein = [sx + 5.8 * s + lean * 0.5, hipY - 2.2 * s], bel = [bsx + 2.1 * s, shY + 2.8 * s];
    mk(P, 'armF', { z: -0.55 }); P.seg(bsx, shY, bel[0], bel[1], 1.15 * s, 0.95 * s, armDark); P.seg(bel[0], bel[1], rein[0], rein[1], 1.05 * s, 0.75 * s, armDark);
    P.e(rein[0], rein[1], 0.95 * s, 0.95 * s, sk.dd);
    mk(P, 'saddle'); if (o.back) o.back({ P, s, sx, tTop, tW, lean, T, ph: (pose.walk || 0) + (pose.wing || 0) * 1.5 });
    // near leg along the mount's flank, boot at the bottom
    const lc = T >= 3 ? '#2c2a30' : '#4a3424', kx = sx + 3.6 * s, ky = hipY + 1.4 * s, fx = sx + 2.4 * s, fy = hipY + 5.6 * s;
    mk(P, 'legN', { z: 0.95, mirror: true }); P.seg(sx + 0.2 * s, hipY - 0.6 * s, kx, ky, 1.6 * s, 1.2 * s, lc, 0.8); P.seg(kx, ky, fx, fy, 1.2 * s, 0.9 * s, lc, 0.8);
    P.mus(fx + 0.8 * s, fy + 0.3 * s, 1.7 * s, 0.95 * s, 0, T >= 3 ? '#2a282e' : C.leatherD, 0.6);
    if (T >= 3) P.se(kx, ky, 1.2 * s, 1 * s, '#4a4852');
    // torso + tier gear
    const Gt = { P, cx: sx, tTop, tH, hipY, tW, u: s, lean, T, b: 1, sp: {} };
    mk(P, 'torso'); shadeShape(Gt, trunkPts(Gt), sk.b); P.er(sx + tW * 0.24 + lean * 0.65, tTop + tH * 0.28, tW * 0.25, tH * 0.13, 0.2, sk.l);
    if (T === 1) {
      P.l(sx - tW * 0.45 + lean * 0.4, tTop + 0.8 * s, sx + tW * 0.4 + lean * 0.3, hipY - 0.6 * s, 1.5, C.leatherD);
      P.l(sx + tW * 0.42 + lean * 0.8, tTop + 0.8 * s, sx - tW * 0.3, hipY - 0.6 * s, 1.3, C.leather);
      gear.necklace(Gt, C.bone); gear.belt(Gt, C.rope);
    } else if (T === 2) { gear.vest(Gt, C.leather, true); gear.belt(Gt, C.leatherD, C.iron); }
    else { gear.plate(Gt, '#34323a', '#8a1a1a'); gear.belt(Gt, '#1a181e', '#8a1a1a');
      for (let k = 0; k < 5; k++) P.px(sx - tW * 0.35 + k * tW * 0.18 + lean * 0.6, tTop + 1 * s + k * 1.1 * s, k % 2 ? '#8a8a94' : '#4a4a52'); }
    // head + helm
    const Gh = { P, hx: sx + 0.8 * s + lean * 1.2, hy: tTop - 2.3 * s, hr: 2.5 * s, atk: strike ? 1 : 0, sk, u: s, still: o.still };
    const drawHead = () => {
    headOrc(Gh, { scar: T >= 2, bigTusks: T >= 2, eye: T >= 3 ? '#ffb030' : '#ff3a24' });
    if (T === 1) helm.topknot(Gh, '#1e1a16'); else if (T === 2) helm.goggles(Gh); else helm.skull(Gh); };
    drawHead();
    // near arm + weapon
    let hand, wa;
    if (o.thrower) {
      if (strike) { hand = [hx0 + 4.6 * s, shY + 0.8 * s]; wa = 0.2; }
      else if (wind) { hand = [fsx - 1.4 * s, shY - 6.4 * s]; wa = -0.1; } // (over the crown)
      else { hand = [hx0 + 2 * s, shY + 3 * s]; wa = -1.2; }
    } else {
      if (strike) { hand = [hx0 + 4.2 * s, shY + 1.8 * s]; wa = 0.08; }
      else if (wind) { hand = [fsx + 0.8 * s, shY + 1.8 * s]; wa = -0.55; }
      else { hand = [hx0 + 1.9 * s, shY + 3 * s]; wa = -0.75; }
    }
    const el = [(fsx + hand[0]) / 2 + (wind ? -1.7 : -0.3) * s, (shY + hand[1]) / 2 + (wind ? 0.5 : 1.3) * s];
    const ao = o.still ? 0 : 0.35, dN = 0.35 * Math.hypot(hand[0] - fsx, hand[1] - shY) * (o.still ? 0 : 1); mk(P, 'armN', { z: 0.62, out: ao, root: [fsx, shY] });
    P.seg(fsx, shY, el[0], el[1], 1.25 * s, 1 * s, armCol, 0.8); P.seg(el[0], el[1], hand[0], hand[1], 1.15 * s, 0.85 * s, armCol, 0.8); P.mus(fsx, shY, 1.6 * s, 1.45 * s, 0, armCol, 0.7);
    if (T === 2) gear.bracer(Gt, el[0], el[1], hand[0], hand[1], C.leatherD, true);
    if (T >= 3) gear.pauldron(Gt, fsx, shY, '#3e3c44', { r: 1.7, spikes: 3, spikeCol: '#6a6872', trim: '#8a1a1a' });
    mk(P, 'weaponN', { z: 0.62, zp: dN }); if (!pose.unarmed && !(o.thrower && strike)) WEAP[o.weapon || 'spear'](P, hand[0], hand[1], wa, s, T);
    mk(P, 'armN', { z: 0.62, zp: dN }); P.mus(hand[0], hand[1], 1.2 * s, 1.1 * s, 0, T >= 3 ? '#3e3c44' : sk.b, 0.6);
    return { rein, head: { x: Gh.hx, y: Gh.hy, r: Gh.hr }, top: Gh.hy - Gh.hr * 2.1 };
  }

  // quiver of javelins + war banner (T2 red, T3 black with a skull finial) on the rider's back
  function riderBack(B) {
    const { P, s, sx, tTop, tW, lean, T, ph } = B;
    if (T >= 2) {
      const px0 = sx - tW * 0.12 + lean * 0.3, top = tTop - 15 * s, fl = Math.sin(ph * 1.7) * 0.9 * s, w = 6 * s, col = T >= 3 ? '#1e1a20' : '#8a1a1a'; mk(P, 'flat');
      P.l(px0, tTop + 3 * s, px0 - 0.6 * s, top, 1.4, C.woodD);
      P.p([[px0 - 0.6 * s, top + 0.6 * s], [px0 - 0.6 * s - w, top + 0.8 * s + fl], [px0 - 0.6 * s - w + 1.3 * s, top + 3.2 * s + fl], [px0 - 0.6 * s - w, top + 5.8 * s + fl], [px0 - 0.6 * s, top + 5.6 * s]], col);
      P.l(px0 - 0.6 * s, top + 5.6 * s, px0 - 0.6 * s - w, top + 5.8 * s + fl, 1.1, shade(col, -0.4));
      if (T === 2) { P.e(px0 - 0.6 * s - w * 0.5, top + 3.2 * s + fl * 0.5, 1.2 * s, 1.2 * s, C.bone); P.e(px0 - 0.6 * s, top - 0.4 * s, 0.8 * s, 0.8 * s, C.gold); }
      else { P.e(px0 - 0.6 * s - w * 0.5, top + 3.2 * s + fl * 0.5, 1.5 * s, 0.9 * s, '#b01818'); P.px(px0 - 0.6 * s - w * 0.5, top + 3.2 * s + fl * 0.5, '#ffb030');
        P.e(px0 - 0.6 * s, top - 0.7 * s, 1.15 * s, 1.05 * s, C.bone); P.px(px0 - 1 * s, top - 0.9 * s, C.ink); P.px(px0 - 0.2 * s, top - 0.9 * s, C.ink); }
    }
    const qx = sx - tW * 0.55, qy = tTop + 1 * s; mk(P, 'saddle');
    for (let k = 0; k < 3; k++) { const x = qx - 1.2 * s + k * 1.1 * s, y0 = qy - 5.2 * s + k * 0.6 * s;
      P.l(x + 1.4 * s, qy + 3 * s, x - 0.4 * s, y0, 1.1, T >= 3 ? C.woodD : C.wood);
      P.p([[x - 1.1 * s, y0 + 0.2 * s], [x - 0.6 * s, y0 - 2.2 * s], [x + 0.2 * s, y0]], T === 1 ? C.boneD : T >= 3 ? C.steel : C.iron); }
    P.l(qx + 0.8 * s, qy + 4.4 * s, qx - 0.6 * s, qy - 1.6 * s, 2.6 * s, T >= 3 ? '#26242a' : C.leatherD);
    if (T >= 2) P.px(qx + 0.1 * s, qy + 1.2 * s, T >= 3 ? '#8a1a1a' : C.stud);
  }

  // =====================================================================================================
  // WYVERN RIDER (legendary): T1 scrappy wyvern, fur pad + rope bridle, leather-and-bone rider →
  // T2 war saddle on a red cloth, goggled rider in studded leather with a war banner →
  // T3 huge scarred black-green wyvern in iron plates and spiked collar, chain reins, skull-helmed warlord in black plate
  // =====================================================================================================
  const WYV_PAL = [
    { body: '#74683a', belly: '#cbbd84', mem: '#4e3e24', memL: '#7a6234', horn: '#d8cca0', eye: '#ffb02a', glow: '#b6ff3a', claw: '#e6dcc0' },
    { body: '#5c6638', belly: '#c4b884', mem: '#463a22', memL: '#6e6234', horn: '#e0d4a8', eye: '#ffb02a', glow: '#b6ff3a', claw: '#e6dcc0' },
    { body: '#3e4236', belly: '#9c9272', mem: '#2c2420', memL: '#5c3a2a', horn: '#ece2c6', eye: '#ff6a1a', glow: '#ff6a1a', claw: '#efe6cc' },
  ];
  const SEAT = 11; // the rider sits up on the withers, ahead of the wings, so a raised wing never hides him
  function drawSaddle(g, a, T) {
    const { vol, ell, poly, tones: dt } = G.DRAGON_ART, { by, bodyRY } = a, bx = a.bx + SEAT, sx = bx - 2, sy = by - bodyRY + 1.5;
    const strap = (x0, y0, x1, y1, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    if (T === 1) {
      vol(g, ell(sx, sy + 1, 10, 4.2), dt('#6e5a44'), 0.7);
      strap(sx - 3, sy + 3, sx - 5, by + bodyRY * 0.85, 1.6, '#c0a066'); strap(sx + 4, sy + 3, sx + 3, by + bodyRY * 0.9, 1.6, '#c0a066');
      g.fillStyle = '#e8dcc0'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(sx - 8 + i * 1.9, sy + 4 + i * 0.5, 0.95, 0, 7); g.fill(); }
    } else if (T === 2) {
      vol(g, poly([[sx - 13, sy - 1], [sx + 11, sy - 1], [sx + 13, sy + 13], [sx - 11, sy + 15]]), dt('#8a1a1a'), 0.9);
      strap(sx - 11, sy + 14, sx + 13, sy + 12, 1.3, '#d0a050');
      vol(g, ell(sx, sy + 0.5, 10, 4.5), dt('#5a3418'), 0.7);
      vol(g, poly([[sx + 6, sy - 1], [sx + 10, sy - 6], [sx + 11, sy - 1]]), dt('#5a3418'), 0.4);
      strap(sx - 2, sy + 4, sx - 4, by + bodyRY * 0.9, 2, '#3a2210');
    } else {
      vol(g, poly([[sx - 14, sy - 1], [sx + 12, sy - 2], [sx + 15, sy + 12], [sx - 12, sy + 15]]), dt('#34323a'), 0.9);
      strap(sx - 12, sy + 14, sx + 15, sy + 11, 1.4, '#8a1a1a');
      for (let i = 0; i < 4; i++) vol(g, poly([[sx - 11 + i * 7, sy + 1], [sx - 9.5 + i * 7, sy - 5], [sx - 8 + i * 7, sy + 1]]), dt('#6a6872'), 0.3);
      vol(g, ell(sx, sy + 0.5, 10, 4.5), dt('#26242a'), 0.7);
      const cx = a.bx + 22, cy = by - 9; // spiked collar at the base of the neck
      vol(g, ell(cx, cy, 4.5, 8.5, -0.5), dt('#3e3c44'), 0.6);
      for (let i = 0; i < 4; i++) { const q = -2.2 + i * 0.55; vol(g, poly([[cx + Math.cos(q) * 4, cy + Math.sin(q) * 8], [cx + Math.cos(q) * 8.5, cy + Math.sin(q) * 12], [cx + Math.cos(q + 0.25) * 4, cy + Math.sin(q + 0.25) * 8]]), dt('#6a6872'), 0.3); }
      vol(g, ell(sx - 9, sy + 12, 2.6, 2.4), dt('#e8dcc0'), 0.4); g.fillStyle = '#140c10'; g.fillRect(sx - 10.2, sy + 11.4, 0.9, 0.9); g.fillRect(sx - 8.4, sy + 11.4, 0.9, 0.9);
    }
  }
  function wyvernRiderGen(pose, T, withRider) {
    const DA = G.DRAGON_ART; let at = null, M = null, info = null;
    const f = DA.drawDragon('wyvern', pose, T, {
      pal: WYV_PAL[T - 1], k: [0.52, 0.58, 0.68][T - 1], shrink: G.artScale('wyvern_rider', T), wings: true, frontLegs: false, neckL: 0.78, neckCtl: [9, -28], head: 1.08, chub: [0.9, 0.96, 1.0][T - 1],
      wingS: [0.92, 1.05, 1.2][T - 1], spikes: [3, 5, 8][T - 1], stinger: T >= 3 ? '#e8e0b0' : '#cfc390', veins: false, scars: T >= 3 ? undefined : false,
      extra: (g, P, a) => { at = a; M = g.getTransform(); drawSaddle(g, a, T); },
      postFinish: withRider ? (c) => { info = compositeRider(c, at, M, pose.atkVar ? Object.assign({}, pose, { atk: 0 }) : pose, T); } : null, // the rider holds on while the wyvern stings
    });
    if (info) {
      f.h = Math.max(f.h, f.ay - info.top);
      const fx = (info.head.x + f.face.x) / 2, fy = (info.head.y + f.face.y) / 2;
      f.face = { x: fx, y: fy, r: Math.max(f.face.r * 1.3, Math.hypot(info.head.x - f.face.x, info.head.y - f.face.y) / 2 + info.head.r * 1.4) };
    }
    return f;
  }
  function compositeRider(c, at, M, pose, T) {
    if (!at || !M) return null;
    const s = K * [1.14, 1.2, 1.26][T - 1] * G.artScale('wyvern_rider', T), RW = Math.ceil(40 * s), /* the rider shrinks with his wyvern */ RH = Math.ceil(52 * s), ox = Math.round(16 * s), oy = Math.round(38 * s);
    const S = surf(RW, RH);
    const r = seatedOrc(S.P, ox, oy, s, T, pose, { thrower: true, weapon: 'javelin', skin: '#567f34', back: riderBack, still: true });
    finishS(S, 351 + T * 7 + (pose.walk || 0) * 3 + (pose.atk || 0) * 5 + (pose.wing || 0) * 11);
    const sp = M.transformPoint(new DOMPoint(at.bx - 2 + SEAT, at.by - at.bodyRY + 2.5)), jaw = M.transformPoint(new DOMPoint(at.hx + 3, at.hy + 4));
    const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    const x0 = Math.round(sp.x - ox), y0 = Math.round(sp.y - oy);
    g.drawImage(S.c, x0, y0); { const [pl, pt] = c._pad || [0, 0]; A.partsFrom(g, S.c, x0 + pl, y0 + pt); } A.part(g, 'flat', { z: -0.3, mirror: true });
    // reins: rope (T1), leather (T2), chain (T3), sagging slightly from the rider's far hand to the jaw
    const ax0 = x0 + r.rein[0], ay0 = y0 + r.rein[1], n = Math.max(2, Math.ceil(Math.hypot(jaw.x - ax0, jaw.y - ay0)));
    for (let i = 0; i <= n; i++) { const t = i / n, x = ax0 + (jaw.x - ax0) * t, y = ay0 + (jaw.y - ay0) * t + Math.sin(t * Math.PI) * 2.5;
      g.fillStyle = T >= 3 ? ((i >> 1) % 2 ? '#9a9aa4' : '#44444c') : T >= 2 ? '#4a2c16' : '#c0a066'; g.fillRect(x | 0, y | 0, 1, 1); }
    g.restore(); A.part(g, null);
    return { top: y0 + r.top, head: { x: x0 + r.head.x, y: y0 + r.head.y, r: r.head.r } };
  }

  // =====================================================================================================
  // BOAR RIDERS (uncommon): T1 bareback on a fur pad, bone-tipped spear → T2 studded barding, war saddle, iron spear, goggles →
  // T3 iron-plated boar with a spiked chamfron and capped tusks, black-plated rider, steel war-spear
  // =====================================================================================================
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

  function drawBoar(P, ox, oy, s, pose, T) {
    const ph = pose.walk || 0, atk = pose.atk || 0, sw = atk ? 0 : Math.sin(ph * Math.PI / 2), GA = G.Gait && G.Gait.four(pose, { k: s, ax: 15, A: 5, up: 2.8, leg: 10, bob: 1.2, hn: 8, hf: 7.2, fn: 21, ff: 22, L: 2.8, fc: 0.2, kind: 'cloven' }), Q = GA || {}, bob = GA ? 0.5 - GA.bob : atk ? 0 : Math.abs(Math.cos(ph * Math.PI / 2)) * 0.5; if (GA) G.Gait.rock(P.g, GA, ox + 15 * s, oy + 12 * s, 0.075);
    const hide = T >= 3 ? '#5a3e2e' : '#6a4a34', f = tones(hide), X = (x) => ox + x * s, Y = (y) => oy + (y + (y < 17 ? bob : 0)) * s;
    const lunge = atk === 2 ? 2.4 : atk === 1 ? -1.2 : 0, headDrop = atk === 2 ? 1.4 : atk === 1 ? -0.6 : 0;
    mk(P, 'tail'); P.l(X(3), Y(9), X(1), Y(11.5 + sw * 0.5), 1.4 * s, f.d); P.px(X(0.6), Y(12 + sw * 0.5), f.dd); // tail
    const L = beastLegs(P, X, Y, s, 22.4, true), farC = shade(hide, -0.32);
    L.hind(8, 13, -sw * 0.8, farC, false, Q.hf); L.fore(21.5 + lunge * 0.4, 13, sw * 0.8, farC, false, Q.ff);
    mk(P, 'body'); P.mus(X(8.4), Y(11.2), 6.4 * s, 5.4 * s, 0.1, hide); P.mus(X(13.5), Y(11.6), 8.5 * s, 5.4 * s, 0, hide); P.mus(X(20), Y(9.8), 7 * s, 6.8 * s, -0.15, hide); // rump, barrel and the great shoulder hump
    P.e(X(13.5), Y(16.2), 6.5 * s, 1.1 * s, f.dd);
    for (let k = 0; k < 10; k++) { const x = 4.6 + k * 2.1, hh = k > 4 ? 4 - (k - 5) * 0.45 : 1.6 + k * 0.5, base = k < 5 ? 7 - k * 0.5 : 4.3 + Math.max(0, k - 7) * 1.1; // bristle mane, laid back
      P.p([[X(x - 0.6), Y(base + 0.8)], [X(x - 0.7), Y(base - hh + 0.8)], [X(x + 1.8), Y(base + 0.8)]], k % 2 ? f.dd : '#2a1e16'); }
    tufts(P, X, Y, 13, 11, 9, 3.8, f.d, 18, 1.8); tufts(P, X, Y, 14, 8.6, 9, 1.8, f.l, 9, 1.6); tufts(P, X, Y, 19.5, 10, 4, 4, f.dd, 6, 1.6);
    if (T >= 2) { // flank barding: studded leather (T2) / riveted iron plates with red trim (T3)
      const col = T >= 3 ? '#3e3c44' : C.leather, bt = tones(col), pts = [[X(8), Y(8.4)], [X(21), Y(7.8)], [X(22), Y(14.4)], [X(8.6), Y(15)]];
      P.p(pts, bt.b); P.clipP(pts, () => { P.e(X(18), Y(14.4), 7 * s, 3 * s, bt.d); P.e(X(11), Y(9.4), 3 * s, 1.2 * s, bt.l); });
      if (T === 2) for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) P.px(X(10 + k * 2.6), Y(10.4 + r * 2.4), C.stud);
      else { P.l(X(8.6), Y(15), X(22), Y(14.4), 1.3, '#8a1a1a'); for (const x of [12, 16.5]) P.l(X(x), Y(8.2), X(x + 0.3), Y(14.8), 1.1, bt.dd); for (let k = 0; k < 4; k++) P.px(X(10 + k * 3.4), Y(9.4), C.steelL); }
    }
    L.hind(8.8, 12.4, sw * 0.8, hide, true, Q.hn); L.fore(20.6 + lunge * 0.6, 12.6, -sw * 0.8 + (atk === 2 ? 0.8 : 0), hide, true, Q.fn);
    const hx = 26 + lunge, hy = 11 + headDrop;
    mk(P, 'head'); P.e(X(hx - 1.4), Y(hy - 0.2), 4.7 * s, 4.4 * s, f.dd); P.mus(X(hx - 1.6), Y(hy - 0.6), 4.5 * s, 4.1 * s, 0, hide); P.e(X(hx - 0.4), Y(hy + 1.8), 2 * s, 1.3 * s, f.l); // the wedge of a head, a heavy jowl
    P.p([[X(hx), Y(hy - 2.6)], [X(hx + 5.2), Y(hy + 0.4)], [X(hx + 5.2), Y(hy + 2.8)], [X(hx - 0.6), Y(hy + 3)]], hide); P.l(X(hx + 0.4), Y(hy - 1.8), X(hx + 4.8), Y(hy + 0.6), 1.2, f.l); P.l(X(hx + 2.8), Y(hy + 0.4), X(hx + 3.2), Y(hy + 1.6), 1, f.d); P.l(X(hx + 3.9), Y(hy + 0.8), X(hx + 4.2), Y(hy + 1.8), 1, f.d); // snout, wrinkled
    P.l(X(hx + 0.4), Y(hy + 2.6), X(hx + 5), Y(hy + 2.5), 1.1, f.d);
    P.e(X(hx + 5.4), Y(hy + 1.6), 1.1 * s, 1.6 * s, '#c8907a'); P.px(X(hx + 5.6), Y(hy + 1.1), '#5a2a24'); P.px(X(hx + 5.6), Y(hy + 2.1), '#5a2a24');
    beastEyes(P, X(hx + (T >= 3 ? 4.2 : 2.4)), Y(hy - 1.6), 2.2 * s, Math.max(1, Math.round(0.8 * s)), T >= 3 ? '#ff5020' : EYE_Y, T >= 3 ? '#4a4852' : hide, X(hx + 0.4), 2 * s);
    mk(P, 'ear', { z: 0.001, zp: 2.2 * s }); P.p([[X(hx - 2.4), Y(hy - 3)], [X(hx - 1.2), Y(hy - 6.4)], [X(hx + 0.2), Y(hy - 3.4)]], f.d); // ear
    mk(P, 'head', { zs: 2 });
    P.r(X(hx + 0.4), Y(hy - 1.5), Math.max(2, 1.6 * s), Math.max(2, 1.3 * s), f.dd); eye2(P, X(hx + 0.6), Y(hy - 1.1)); if (T >= 3) P.px(X(hx + 0.6), Y(hy - 1.1), '#ff5020');
    P.l(X(hx - 0.2), Y(hy - 2.2), X(hx + 2.2), Y(hy - 1.3), 1.1, f.dd);
    mk(P, 'horn', { z: 0.001, zp: 2.7 * s }); P.p([[X(hx + 1.7), Y(hy + 3)], [X(hx + 3.2), Y(hy + 2.6)], [X(hx + 4.4), Y(hy - 0.9 - (T >= 2 ? 0.8 : 0))], [X(hx + 3.9), Y(hy + 3)]], C.bone); P.l(X(hx + 2), Y(hy + 3), X(hx + 3.8), Y(hy + 2.9), 1, C.boneD); // a curved tusk
    if (T >= 3) { P.p([[X(hx + 4.2), Y(hy + 0.2)], [X(hx + 5), Y(hy - 1.6)], [X(hx + 4.5), Y(hy + 0.4)]], C.steel); mk(P, 'head', { zs: 2 }); // capped tusk
      P.p([[X(hx - 1.2), Y(hy - 3.2)], [X(hx + 4), Y(hy - 1.3)], [X(hx + 3.6), Y(hy + 0.3)], [X(hx - 1.2), Y(hy + 0.3)]], '#4a4852'); // chamfron
      P.p([[X(hx + 0.8), Y(hy - 2.6)], [X(hx + 1.6), Y(hy - 6)], [X(hx + 2.4), Y(hy - 2.2)]], C.steel); P.px(X(hx + 1.4), Y(hy - 1.2), '#ff5020'); }
    if (atk === 2) mk(P, 'head'); if (atk === 2) P.p([[X(hx + 1), Y(hy + 3)], [X(hx + 4.4), Y(hy + 3.2)], [X(hx + 1.4), Y(hy + 4.4)]], '#5a1018');
    return { hx: X(hx), hy: Y(hy), backX: X(15), backY: Y(5.4) };
  }
  function boarBack(B) { // T2 round shield slung on the back, T3 a skull trophy pole
    const { P, s, sx, tTop, tW, T, ph } = B;
    if (T === 2) { const x = sx - tW * 0.55, y = tTop + 3 * s; P.se(x, y, 3 * s, 3.2 * s, C.wood); P.e(x, y, 1 * s, 1 * s, C.iron); P.l(x - 2.8 * s, y, x + 2.8 * s, y, 1.1, C.woodD); }
    if (T >= 3) { mk(P, 'flat', { t: 1.4 }); const x = sx - tW * 0.45, top = tTop - 9 * s; P.l(x, tTop + 3 * s, x - 0.5 * s, top, 1.3, C.woodD);
      P.e(x - 0.5 * s, top - 0.8 * s, 1.3 * s, 1.2 * s, C.bone); P.px(x - 1 * s, top - 1 * s, C.ink); P.px(x, top - 1 * s, C.ink);
      P.p([[x - 0.5 * s, top + 1 * s], [x - 4.2 * s, top + 1.4 * s + Math.sin(ph * 1.7) * 0.6 * s], [x - 0.5 * s, top + 3.4 * s]], '#8a1a1a'); }
  }
  function boarRiderGen(pose, T) {
    const s = K * [1.0, 1.06, 1.12][T - 1], W = Math.ceil(44 * s), H = Math.ceil(46 * s);
    const S = surf(W, H), P = S.P, ox = 5 * s, oy = 20 * s;
    const r = drawBoar(P, ox, oy, s, pose, T), bx = r.backX, by = r.backY;
    mk(P, 'saddle', { zs: 1.9 });
    if (T === 1) { P.p([[bx - 4.6 * s, by + 0.8 * s], [bx + 3.6 * s, by + 0.6 * s], [bx + 3 * s, by + 3.4 * s], [bx - 4 * s, by + 3.6 * s]], C.fur); mk(P, 'flat', { z: 1.03, mirror: true }); P.l(bx - 1 * s, by + 2 * s, bx - 1.6 * s, by + 9.6 * s, 1.2 * s, C.rope); }
    else { P.p([[bx - 5.4 * s, by + 0.4 * s], [bx + 4.4 * s, by + 0.2 * s], [bx + 4 * s, by + 5.4 * s], [bx - 5 * s, by + 5.6 * s]], T >= 3 ? '#2a282e' : '#8a1a1a');
      P.r(bx - 5.4 * s, by + 0.2 * s, 9.8 * s, 1.2 * s, T >= 3 ? '#8a1a1a' : C.leatherD); }
    const o = seatedOrc(P, bx + 0.4 * s, by + 0.8 * s, s * 0.92, T, pose, { weapon: 'spear', skin: '#5e9038', back: boarBack });
    const rc = T >= 3 ? '#8a8a94' : T >= 2 ? C.leatherD : C.rope; // reins to the snout
    mk(P, 'flat', { z: 0.75, mirror: true }); P.l(o.rein[0], o.rein[1], r.hx + 0.6 * s, r.hy + 1.2 * s, 1.1, rc);
    const c = finishS(S, 371 + (pose.walk || 0) * 3 + T * 7 + (pose.atk || 0) * 5);
    return { c, ax: ox + 15 * s, ay: oy + 22.4 * s, h: oy + 22.4 * s - o.top, face: { x: o.head.x + 0.4 * s, y: o.head.y, r: 4.4 * s }, mount: { x: r.hx, y: r.hy, r: 4.4 * s } }; // (mount: the boar's own head, for the ragdoll's neck)
  }

  // the boar alone, saddle and all (the mount that crashes down when its rider is thrown)
  function boarMountGen(pose, T) {
    const s = K * [1.0, 1.06, 1.12][T - 1], W = Math.ceil(44 * s), H = Math.ceil(46 * s);
    const S = surf(W, H), P = S.P, ox = 5 * s, oy = 20 * s;
    const r = drawBoar(P, ox, oy, s, pose, T), bx = r.backX, by = r.backY;
    mk(P, 'saddle', { zs: 1.9 });
    if (T === 1) P.p([[bx - 4.6 * s, by + 0.8 * s], [bx + 3.6 * s, by + 0.6 * s], [bx + 3 * s, by + 3.4 * s], [bx - 4 * s, by + 3.6 * s]], C.fur);
    else { P.p([[bx - 5.4 * s, by + 0.4 * s], [bx + 4.4 * s, by + 0.2 * s], [bx + 4 * s, by + 5.4 * s], [bx - 5 * s, by + 5.6 * s]], T >= 3 ? '#2a282e' : '#8a1a1a');
      P.r(bx - 5.4 * s, by + 0.2 * s, 9.8 * s, 1.2 * s, T >= 3 ? '#8a1a1a' : C.leatherD); }
    const c = finishS(S, 379 + (pose.walk || 0) * 3 + T * 7 + (pose.atk || 0) * 5);
    return { c, ax: ox + 15 * s, ay: oy + 22.4 * s, h: oy + 22.4 * s - (r.hy - 4 * s), face: { x: r.hx, y: r.hy, r: 4.4 * s } };
  }

  // =====================================================================================================
  // humanoid orcs on foot (the shared rig)
  // =====================================================================================================
  const SPECS2 = {
    // the Orc Warlock (epic): his measures, and a plain side view (the full picture from all sides: js/eight/folk2.js)
    orc_warlock: { H: 30, headK: 1.0, build: 1.36, species: 'orc', skin: '#4e6a3a', lean: 0.4, seed: 419, muscles: true, grow: 0.035, bulk: 0.02, armW: 1.06, legW: 1.05, face: () => ({ scar: true, bigTusks: true, eye: '#ff86c0' }), legCol: () => '#34242e', boot: (T) => (T >= 2 ? '#3e2c26' : null), torso(G) { gear.loin(G, '#3c2646'); gear.belt(G, C.leatherD); }, weapon: () => 'axe' },
    // BLACK ORC IRONHIDE (epic tank): T1 scarred bare hide, a crude cleaver, white war paint →
    // T2 studded leather harness, iron spiked pauldron, iron headband, iron cleaver, skull belt →
    // T3 black spiked plate with red trim, horned great-helm with a glowing visor slit, twin black cleavers
    black_orc: { masked: (T) => T >= 3, eyeM: (T) => (T >= 3 ? '#ff5020' : null), H: 33, headK: 0.98, build: 1.48, species: 'orc', skin: '#33492a', lean: 0.35, seed: 301, muscles: true, grow: 0.04, bulk: 0.03, armW: 1.1, legW: 1.1,
      face: (T) => ({ scar: true, bigTusks: true, eye: T >= 3 ? '#ff5020' : '#ffb030', paint: T === 1 ? '#e8e0d0' : null }),
      legCol: (T) => (T >= 3 ? '#26242a' : T >= 2 ? '#3a2a1e' : '#2e2218'), boot: (T) => (T >= 3 ? '#2a282e' : T >= 2 ? C.leatherD : null),
      torso(G) { const T = G.T, { P, cx, tTop, hipY, tW, u, lean } = G;
        if (T === 1) { gear.loin(G, '#3a2418'); gear.belt(G, C.rope);
          for (let k = 0; k < 3; k++) P.l(cx - tW * 0.3 + k * tW * 0.25 + lean * 0.5, tTop + 1.8 * u + k * 0.6 * u, cx - tW * 0.1 + k * tW * 0.25 + lean * 0.5, tTop + 3.4 * u + k * 0.6 * u, 1.1, shade(G.sp.skin, 0.28));
          P.px(cx + tW * 0.2 + lean * 0.6, tTop + 1.4 * u, C.bone); P.px(cx - tW * 0.15 + lean * 0.5, tTop + 1.4 * u, C.bone); }
        else if (T === 2) { gear.loin(G, C.leatherD); gear.vest(G, '#4a3020', true); gear.belt(G, C.leatherD, C.iron); gear.skulls(G, 2);
          P.l(cx - tW * 0.45 + lean * 0.4, tTop + 0.8 * u, cx + tW * 0.4 + lean * 0.2, hipY - 1.4 * u, 1.6, C.leatherD); }
        else { gear.loin(G, '#4a1012'); gear.plate(G, '#34323a', '#8a1a1a'); gear.belt(G, '#1a181e', '#8a1a1a'); gear.skulls(G, 3);
          for (let k = 0; k < 3; k++) { const x = cx - tW * 0.3 + k * tW * 0.3 + lean * 0.6; P.p([[x - 0.5 * u, tTop + 2.2 * u], [x, tTop + 0.9 * u], [x + 0.5 * u, tTop + 2.2 * u]], '#5a5862'); } } },
      headGear(G) { const T = G.T, { P, hx, hy, hr, u } = G;
        if (T === 1) helm.topknot(G, '#121010');
        else if (T === 2) { helm.mohawk(G, '#141210', false); P.r(hx - hr * 1.05, hy - hr * 0.55, hr * 2.1, Math.max(1.5, u * 0.7), C.ironD); }
        else { for (const [p0, p1, p2, w] of [[[hx - hr * 0.6, hy - hr * 0.6], [hx - hr * 1.8, hy - hr * 1.1], [hx - hr * 2.1, hy - hr * 2.0], 1.5], [[hx + hr * 0.5, hy - hr * 0.7], [hx + hr * 1.5, hy - hr * 1.2], [hx + hr * 1.4, hy - hr * 2.1], 1.4]]) { mk(P, 'horn', { z: p1[0] < hx ? -0.001 : 0.001, zp: hr * 0.45, mirror: false, out: 0.8, root: p0 }); P.l(p0[0], p0[1], p1[0], p1[1], w * u, '#d8ccb0'); P.l(p1[0], p1[1], p2[0], p2[1], w * 0.75 * u, '#d8ccb0'); }
          mk(P, 'hat', { zs: 1.2 }); P.se(hx, hy - hr * 0.25, hr * 1.15, hr * 0.95, '#34323a'); P.r(hx + hr * 0.15, hy - hr * 0.25, hr * 1.0, Math.max(1, u * 0.55), '#ff5020');
          P.r(hx - hr * 1.1, hy + hr * 0.35, hr * 2.2, Math.max(1.5, u * 0.7), '#26242a'); for (let k = 0; k < 3; k++) P.px(hx - hr * 0.6 + k * hr * 0.55, hy + hr * 0.55, '#8a8a92'); } },
      armGear(G, side, sx, sy, ex, ey, hx, hy) { const T = G.T;
        if (T === 1 && side === 'front') gear.bracer(G, ex, ey, hx, hy, C.rope);
        if (T === 2) { gear.bracer(G, ex, ey, hx, hy, C.leatherD, true); if (side === 'front') gear.pauldron(G, sx, sy, C.iron, { r: 1.8, spikes: 2, spikeCol: C.steel }); }
        if (T >= 3) { gear.bracer(G, ex, ey, hx, hy, '#2a282e', true); gear.pauldron(G, sx, sy, side === 'front' ? '#3e3c44' : '#2a282e', { r: 2.0, spikes: side === 'front' ? 3 : 0, spikeCol: '#6a6872', trim: '#8a1a1a' }); } },
      weapon: () => 'cleaver', weapon2: (T) => (T >= 3 ? 'cleaver' : null) },

    // THE BOAR RIDER ON FOOT (hidden): thrown from a dead boar; the same gear as in the saddle, a hand axe, the boar's T2 shield on his back
    boar_rider_orc: { H: 21, headK: 1.02, build: 1.18, species: 'orc', skin: '#5e9038', lean: 0.5, seed: 337, muscles: true, grow: 0.04,
      face: (T) => ({ scar: T >= 2, bigTusks: T >= 2, eye: T >= 3 ? '#ffb030' : '#ff3a24' }),
      legCol: (T) => (T >= 3 ? '#2c2a30' : '#4a3424'), boot: (T) => (T >= 3 ? '#2a282e' : C.leatherD),
      back(G) { boarBack({ P: G.P, s: G.u * 0.9, sx: G.cx, tTop: G.tTop, tW: G.tW, lean: G.lean, T: G.T, ph: G.pose.walk || 0 }); },
      torso(G) { const T = G.T, { P, cx, tTop, hipY, tW, u, lean } = G;
        gear.loin(G, T >= 3 ? '#4a1012' : C.fur);
        if (T === 1) { P.l(cx - tW * 0.45 + lean * 0.4, tTop + 0.8 * u, cx + tW * 0.4 + lean * 0.3, hipY - 0.6 * u, 1.5, C.leatherD); P.l(cx + tW * 0.42 + lean * 0.8, tTop + 0.8 * u, cx - tW * 0.3, hipY - 0.6 * u, 1.3, C.leather); gear.necklace(G, C.bone); gear.belt(G, C.rope); }
        else if (T === 2) { gear.vest(G, C.leather, true); gear.belt(G, C.leatherD, C.iron); }
        else { gear.plate(G, '#34323a', '#8a1a1a'); gear.belt(G, '#1a181e', '#8a1a1a'); for (let k = 0; k < 5; k++) P.px(cx - tW * 0.35 + k * tW * 0.18 + lean * 0.6, tTop + 1 * u + k * 1.1 * u, k % 2 ? '#8a8a94' : '#4a4a52'); } },
      headGear(G) { if (G.T === 1) helm.topknot(G, '#1e1a16'); else if (G.T === 2) helm.goggles(G); else helm.skull(G); },
      armGear(G, side, sx, sy, ex, ey, hx, hy) {
        if (G.T === 2) gear.bracer(G, ex, ey, hx, hy, C.leatherD, true);
        if (G.T >= 3) { gear.bracer(G, ex, ey, hx, hy, '#2a282e'); if (side === 'front') gear.pauldron(G, sx, sy, '#3e3c44', { r: 1.6, spikes: 2, spikeCol: '#6a6872', trim: '#8a1a1a' }); } },
      weapon: () => 'axe' },
    // THE RIDER ON FOOT (hidden): same gear story as the mounted rider; hand axe, javelins on the back, banner on T2+
    wyvern_rider_orc: { H: 25, headK: 1.0, build: 1.25, species: 'orc', skin: '#567f34', lean: 0.5, seed: 331, muscles: true, grow: 0.04,
      face: (T) => ({ scar: T >= 2, bigTusks: T >= 2, eye: T >= 3 ? '#ffb030' : '#ff3a24' }),
      legCol: (T) => (T >= 3 ? '#2c2a30' : '#4a3424'), boot: (T) => (T >= 3 ? '#2a282e' : C.leatherD),
      back(G) { riderBack({ P: G.P, s: G.u * 0.95, sx: G.cx, tTop: G.tTop, tW: G.tW, lean: G.lean, T: G.T, ph: G.pose.walk || 0 }); },
      torso(G) { const T = G.T, { P, cx, tTop, hipY, tW, u, lean } = G;
        gear.loin(G, T >= 3 ? '#4a1012' : C.fur);
        if (T === 1) { P.l(cx - tW * 0.45 + lean * 0.4, tTop + 0.8 * u, cx + tW * 0.4 + lean * 0.3, hipY - 0.6 * u, 1.5, C.leatherD); gear.necklace(G, C.bone); gear.belt(G, C.rope); }
        else if (T === 2) { gear.vest(G, C.leather, true); gear.belt(G, C.leatherD, C.iron); }
        else { gear.plate(G, '#34323a', '#8a1a1a'); gear.belt(G, '#1a181e', '#8a1a1a'); for (let k = 0; k < 5; k++) P.px(cx - tW * 0.35 + k * tW * 0.18 + lean * 0.6, tTop + 1 * u + k * 1.1 * u, k % 2 ? '#8a8a94' : '#4a4a52'); } },
      headGear(G) { if (G.T === 1) helm.topknot(G, '#1e1a16'); else if (G.T === 2) helm.goggles(G); else helm.skull(G); },
      armGear(G, side, sx, sy, ex, ey, hx, hy) {
        if (G.T === 2) gear.bracer(G, ex, ey, hx, hy, C.leatherD, true);
        if (G.T >= 3) { gear.bracer(G, ex, ey, hx, hy, '#2a282e'); if (side === 'front') gear.pauldron(G, sx, sy, '#3e3c44', { r: 1.8, spikes: 3, spikeCol: '#6a6872', trim: '#8a1a1a' }); } },
      weapon: () => 'axe', weapon2: (T) => (T >= 3 ? 'axe' : null) },
  };
  const humanoidGen2 = (key) => (pose, tier) => { const f = figure(SPECS2[key], Object.assign({}, pose, { tier })); f.face = { x: f.face.x - f.face.r * 0.3, y: f.face.y + f.face.r * 0.9, r: f.face.r * 1.75 }; return f; }; // card close-ups show the gear, not just the face

  A.register('wyvern_rider', (pose, tier) => cached(`wr|${tier}|${pose.walk || 0}|${pose.atk || 0}|${pose.wing || 0}|${pose.unarmed ? 1 : 0}|${pose.atkVar || ''}`, () => wyvernRiderGen(pose, tier, true)), { fly: true });
  A.register('wyvern_rider_mount', (pose, tier) => cached(`wm|${tier}|${pose.walk || 0}|${pose.atk || 0}|${pose.wing || 0}|${pose.atkVar || ''}`, () => wyvernRiderGen(pose, tier, false)), { fly: true });
  A.register('wyvern_rider_orc', humanoidGen2('wyvern_rider_orc'), { throwPose: true });
  A.register('boar_rider_orc', humanoidGen2('boar_rider_orc'), { throwPose: true });
  A.register('boar_rider_mount', boarMountGen, {});
  A.register('black_orc', humanoidGen2('black_orc'), { throwPose: true });
  A.register('orc_warlock', humanoidGen2('orc_warlock'), { throwPose: true });
  A.register('boar_rider', boarRiderGen, {});

  // =====================================================================================================
  // UNIT DATA
  // =====================================================================================================
  const U = {
    wyvern_rider: { name: 'Wyvern Rider', tierNames: ['Wyvern Rider', 'Wyvern Raider', 'Wyvern Warlord'], race: 'Orcs', cls: 'ranger', rarity: 'legendary', count: 1,
      hp: 310, atk: 23, armor: 25, range: 20, speed: 44, aspd: 1.1, cost: 6, sprite: 'wyvern_rider', tierMul: [0.82, 1.6, 2.6], weapon: 'bite', fly: true, hover: true, poise: 80, rad: [14, 15, 17], foot: [5, 'claw'],
      onHit: { status: 'poison', dur: 3, chance: 0.5 }, resist: { poison: 1 }, passive: 'wyv_rider', transform: { at: 0, into: 'wyvern_rider_orc', heal: 1 }, biomes: ['forest', 'tundra', 'volcano'],
      ability: { id: 'wyvern_raid', mana: 60, name: 'Sky Raid', desc: 'Always airborne: the wyvern bites and stings, and when it is hard pressed it backs off while the rider goes on hurling javelins. Sky Raid: the wyvern dives on its target for heavy damage and venom. When the wyvern falls, the rider jumps down and fights on.',
        up: ['T2: The rider looses javelins at 2 more enemies as it dives.', 'T3: The dive slams the ground, stunning and battering everything nearby.'] } },
    wyvern_rider_orc: { name: 'Dismounted Rider', tierNames: ['Dismounted Rider', 'Dismounted Raider', 'Unhorsed Warlord'], race: 'Orcs', cls: 'brawler', rarity: 'legendary', hidden: true, count: 1,
      hp: 150, atk: 18, armor: 25, range: 105, speed: 30, aspd: 1.0, cost: 6, sprite: 'wyvern_rider_orc', weapon: 'axe', hover: false, foot: [3, 'boot'], passive: 'wyv_dismount',
      ranged: true, proj: 'weapon', // hybrid, like the Solar: hurls hand axes while foes are far, fights with the axe once one closes in
      hybrid: { range: 12, on: 30, off: 60, shot: 0.7, melee: 1.1 },
      ability: { id: 'rider_axes', mana: 50, name: 'Axe Volley', desc: 'Throws hand axes at range and hacks with its axe up close. Its volley hurls throwing axes at the nearest enemies. Fights in a fury for a few seconds after the wyvern falls.', up: ['T2: 3 axes.', 'T3: 4 axes.'] } },
    boar_riders: { name: 'Boar Riders', tierNames: ['Boar Riders', 'Boar Raiders', 'Iron Tusk Riders'], race: 'Orcs', cls: 'brawler', rarity: 'uncommon', count: 2,
      hp: 23, atk: 5.4, armor: 15, range: 14, speed: 46, aspd: 1.1, cost: 2, tierMul: [0.92, 1.7, 2.8], sprite: 'boar_rider', weapon: 'spear', rad: [9, 9.5, 10], foot: [3, 'claw'], biomes: ['forest', 'volcano'],
      transform: { at: 0, into: 'boar_rider_foot', heal: 1 },
      ability: { id: 'boar_charge', mana: 55, name: 'Tusk Charge', desc: 'The boar charges its target, goring it and knocking it flying. When a boar falls, its rider jumps down and fights on with an axe.', up: ['T2: Tramples enemies in the way.', 'T3: The gored target is stunned.'] } },
    boar_rider_foot: { name: 'Unhorsed Orc', tierNames: ['Unhorsed Orc', 'Unhorsed Raider', 'Iron Tusk Footman'], race: 'Orcs', cls: 'brawler', rarity: 'uncommon', hidden: true, count: 1,
      hp: 7, atk: 3.4, armor: 15, range: 12, speed: 30, aspd: 1.05, cost: 2, tierMul: [1, 1.75, 2.9], sprite: 'boar_rider_orc', weapon: 'axe', foot: [2, 'boot'], passive: 'dismounted',
      fromMount: { sprite: 'boar_rider_mount', race: 'Beasts', body: 'quad', rad: 9, off: 5 } },
    black_orc: { name: 'Orc Ironhide', tierNames: ['Orc Ironplate', 'Orc Ironhide', 'Ironhide Warlord'], race: 'Orcs', cls: 'tank', rarity: 'epic', count: 1,
      hp: 255, atk: 18, armor: 40, range: 14, speed: 24, aspd: 1.3, cost: 5, sprite: 'black_orc', weapon: 'greataxe', heavy: true, rad: 9, foot: [4, 'boot'], passive: 'black_orc', biomes: ['volcano', 'magma', 'caves'],
      ability: { id: 'iron_wall', mana: 70, name: 'Iron Wall', desc: 'Its swings cleave nearby enemies. Iron Wall: bellows a challenge that forces nearby enemies to attack it, and hardens its armour.',
        up: ['T2: Also heals 12% HP.', 'T3: A wider challenge, and it smashes the nearest enemy, stunning it.'] } },
    // (until 25 Dec he was a human who drained from afar; the id stayed, so old warbands keep their card)
    warlock: { name: 'Orc Warlock', tierNames: ['Orc Warlock', 'Horned Warlock', 'Soul Devourer'], race: 'Orcs', cls: 'mage', rarity: 'epic', count: 1,
      hp: 210, atk: 16, armor: 25, range: 18, speed: 28, aspd: 1.2, cost: 4, sprite: 'orc_warlock', weapon: 'sickle', noThrow: true, rad: 8, foot: [4, 'bare'], poise: 45, noSweep: true, passive: 'orc_warlock', biomes: ['volcano', 'magma', 'caves', 'swamp'],
      ability: { id: 'orc_souldrain', near: 34, any: 1, mana: 60, name: 'Soul Drain', desc: 'Every second blow is a claw of soulfire: 40% extra damage, and it heals him. He flies when it suits him: up to flyers, over the front line, or out of a fight that goes badly. From afar he throws orbs for 55% of a blow. Soul Drain: grips the soul of an enemy close by for 1.6s, dealing 300% damage and healing for 70% of it. The more hurt he is, the more he draws, up to twice as much. Cut short, he keeps the mana for the rest.',
        up: ['T2: Grips 2 enemies at once.', 'T3: Grips 3. A soul that dies bursts in soulfire and gives him 20% more damage for 6s.'] } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });

  // =====================================================================================================
  // ABILITIES & PASSIVES
  // =====================================================================================================
  const headY = (u) => u.y - (u.alt || 0) - (u.z || 0) - u.spr.h * 0.6;
  const stat = (api, t, type, dur, pw, src) => { if (t && t.alive && !t.gone) api.status(t, type, dur, pw, src); };
  const javelin = (api, u, t, dmg, hand) => api.shoot(u, t, Object.assign({ kind: 'arrow', dmg, speed: 250, arc: 8 }, hand ? { z: hand, sz: hand } : null));
  const foesIn = (api, u, r) => api.enemies(u).filter((v) => v.alive && !v.gone && !(v.invis > 0) && api.dist(u, v) < r);

  // ---------- the Wyvern Rider's way of fighting: he gives ground when it pays, and comes in again ----------
  // Mobbed, battered, or up against something he can't trade blows with, he pulls the wyvern up and away on hard beats and fights from out of their
  // reach for a few seconds, javelin after javelin, his face to them. Then he comes in again, on whoever is worth it: archers and healers, the
  // wounded, whoever stands alone. Never for long, and never into a corner: he slips aside, or over their heads. From those who can reach him
  // up there he doesn't back off: shooters he goes for, other flyers he fights. (who: PS.wyv_rider below, u._kt)
  const KT = (G.WYV_KITE = Object.assign({ off: false, back: [2.8, 4.4], fight: 2.8, spare: 4.5, near: 22, far: 104, reach: 150, jav: 0.42, mob: 3, big: 1.5, hurt: 0.11, prey: 140, hunt: 190, keep: 3.5 }, G.WYV_KITE || {}));
  // back: seconds he stays off; fight: at least so long down among them in between; spare: with nobody about who could reach him up there he goes up for a round of javelins after so many seconds of biting;
  // near: this close to their reach counts as pressed; far: how far off he keeps (just out of a stone's throw: G.THROW, 120), reach: how far he throws; jav: the time between two javelins up there, against that down in the fight; mob: so many of them are a mob;
  // big: their health times attack against his; hurt: the share of his health lost of late; prey: how far he looks for somebody worth coming in for, hunt: and for the archers who are shooting at him; keep: seconds he stays after one
  const might = (v) => Math.max(1, v.hp) * v.atk / Math.max(0.35, v.aspd / (v.aspdMul || 1)), seen = (v) => !(v.invis > 0) && !v.held && !v.swallowed;
  const reaches = (api, v) => api.rngd(v) || v.def.fly || api.flying(v); // (who can get at him while he is up)
  function lookRound(api, u, k) { k.near = k.press = k.shot = k.free = k.aim = 0; k.gap = 1e9; k.foes = [];
    for (const v of api.enemies(u)) { if (!seen(v)) continue; const d = api.dist(u, v); if (reaches(api, v)) { k.free++; if (d < (api.rngd(v) ? v.range + 30 : 110)) k.shot += might(v); if (v.tgt === u && api.rngd(v)) k.aim++; continue; }
      k.foes.push(v); const g = d - v.rad - v.range; if (g < k.gap) k.gap = g; if (g - u.rad < KT.near && !(v.stun > 0.6)) { k.near += v.big || v.heavy ? 1.5 : 1; k.press += might(v); } } }
  // who is worth coming in for (shooters: only those who are shooting at him): [him, how much]
  function preyOf(api, u, shooters) { let best = null, bs = -1e9; const mine = might(u);
    for (const v of api.enemies(u)) { if (!seen(v)) continue; const d = api.dist(u, v), r = api.rngd(v); if (d > (shooters ? KT.hunt : KT.prey) || (shooters && !(r && v.tgt === u))) continue;
      let q = -d / 90 + (r || v.def.heal ? 2.4 : 0) + (v.hp < v.maxhp * 0.4 ? 1.4 : 0) + (v.hp < u.atk * 4 ? 1 : 0) + (might(v) < mine * 0.5 ? 0.6 : might(v) > mine * KT.big && !r ? -2 : 0), n = 0;
      for (const w of api.enemies(u)) if (w !== v && !reaches(api, w) && Math.hypot(w.x - v.x, w.y - v.y) < 40 + w.rad) n++; q -= Math.min(4, n) * 0.7; if (q > bs) { bs = q; best = v; } }
    return best && [best, bs]; }
  // where he backs off to: far from their blades, in reach of his javelins, away from the edges, rather straight on than about; over their heads if there is nowhere else
  function wayOut(api, u, k, t) { const [x0, y0, x1, y1] = api.bounds(u); let best = null, bs = -1e9; const tx = t.x - u.x, ty = t.y - u.y, td = Math.hypot(tx, ty) || 1;
    for (const r of [0, 40, 80, 125]) for (let i = 0; i < (r ? 16 : 1); i++) { const a = i * Math.PI / 8, c = Math.cos(a), s = Math.sin(a) * 0.75, x = u.x + c * r, y = u.y + s * r; if (r && (x < x0 + 8 || x > x1 - 8 || y < y0 + 4 || y > y1 - 4)) continue;
      let gap = 200; for (const v of k.foes) gap = Math.min(gap, Math.hypot(v.x - x, v.y - y) - v.rad - v.range);
      const mx = Math.min(x - x0, x1 - x), my = Math.min(y - y0, y1 - y), over = r && (c * tx + s * ty) / td > 0.45 && td < r + 50 ? 1 : 0;
      const q = Math.min(gap, KT.far) - Math.max(0, Math.hypot(t.x - x, t.y - y) - KT.reach * 0.86) * 0.9 - r * 0.1 - over * 16 - Math.max(0, 40 - mx) * 0.7 - Math.max(0, 18 - my) * 0.7 + (r ? (c * k.hx + s * k.hy) * 9 + c * (u.team ? 3 : -3) : 0); if (q > bs) { bs = q; best = { x, y, over }; } }
    return best; }
  function offHeGoes(api, u, k) { k.on = true; k.t = 0; k.dur = KT.back[0] + api.R() * (KT.back[1] - KT.back[0]); k.go = 0; k.hx = k.hy = 0; k.to = null; k.prey = null; u.sw = null; u.javT = Math.min(u.javT || 0, 0.35); }
  function inHeComes(api, u, k, v) { k.on = false; k.t = 0; k.prey = v || null; k.preyT = KT.keep; if (v) { u.tgt = v; u.retarget = 0.5; } }
  // his arm goes back and lets fly (the wyvern leaves its jaws shut: u.castVar 'jav', js/eight/drakes.js)
  function throwJav(u, v, dmg) { u._jav = { v, dmg, t: 0.19 }; u.swing = 0.34; u.castVar = u.atkVar = 'jav'; u.swingKind = 'melee'; }
  // mounted: the rider throws a javelin every couple of seconds (at something other than what the wyvern is biting, if he can); up out of their reach, one after the other
  PS.wyv_rider = {
    onStart(api, u) { u.javT = 0.8 + api.R() * 0.6; u._kt = { on: false, t: 0, look: 0, loss: 0, hp: u.hp, foes: [], near: 0, press: 0, shot: 0, gap: 1e9, hx: 0, hy: 0 }; },
    onTick(api, u, dt) {
      const k = u._kt; if (k) { k.loss = k.loss * Math.exp(-dt / 2) + Math.max(0, k.hp - u.hp); k.hp = u.hp; if (k.on && (u.grounded > 0 || u.charm)) k.on = false;
        if (k.on && u.mana >= u.manaMax) { const p = preyOf(api, u); inHeComes(api, u, k, p && p[0]); } } // (Sky Raid is ready: down on the best of them)
      const J = u._jav; if (J) { J.t -= dt; if (!u.alive || u.stun > 0 || u.channel) { u._jav = null; u.castVar = u.atkVar = null; } else if (J.v && J.t <= 0) { if (J.v.alive && !J.v.gone) javelin(api, u, J.v, J.dmg, u.alt + u.z + u.spr.h * 0.78); J.v = null; } else if (J.t < -0.16) { u._jav = null; u.castVar = u.atkVar = null; } }
      if (!u.alive || u.channel || u.stun > 0) return;
      if ((u.javT = (u.javT || 0) - dt) > 0 || u._jav) return;
      const up = k && k.on, foes = foesIn(api, u, KT.reach); if (!foes.length) { u.javT = 0.4; return; }
      const other = up ? [] : foes.filter((v) => v !== u.tgt), t = up && foes.includes(u.tgt) ? u.tgt : api.nearest(u, other.length ? other : foes), dmg = u.atk * u.ap * [0.6, 0.65, 0.7][u.tier - 1];
      if (!(u.swing > 0) && !u.pend && (up || u.atkT > 0.36)) throwJav(u, t, dmg); else { javelin(api, u, t, dmg); u.swing = Math.max(u.swing || 0, 0.25); }
      u.javT = [2.3, 2.0, 1.7][u.tier - 1] * (up ? KT.jav : 1);
    },
    onAct(api, u, dt) {
      const k = u._kt; if (!k || KT.off || u.charm) return false; k.t += dt; const T = api.B.time;
      if ((k.look -= dt) <= 0) { k.look = 0.16 + api.R() * 0.04; lookRound(api, u, k); k.new = true; } else k.new = false;
      if (!k.on) {
        if (k.prey) { if (!k.prey.alive || k.prey.gone || !seen(k.prey) || k.prey.team === u.team || (k.preyT -= dt) <= 0) k.prey = null; else if (u.tgt !== k.prey) { u.tgt = k.prey; u.retarget = 0.5; } else u.retarget = Math.max(u.retarget, 0.3); }
        if (!k.new || u.pend || u.grounded > 0) return false;
        if (!k.near || u.mana > u.manaMax * 0.9 || (k.t < KT.fight && !(k.loss > u.maxhp * KT.hurt * 2 && k.t > 1.2))) return false;
        const hard = k.near >= KT.mob || k.press > might(u) * KT.big || k.loss > u.maxhp * KT.hurt;
        if (k.shot > k.press * 0.6) { if (hard && k.aim && !k.prey && !api.rngd(u.tgt)) { const p = preyOf(api, u, true); if (p) inHeComes(api, u, k, p[0]); } return false; } // (hard pressed, but shot at as well: backing off from archers is pointless, he goes for them)
        if (!hard && !(!k.free && k.t > KT.spare)) return false;
        offHeGoes(api, u, k);
      }
      // up and away from them, javelins flying
      if (k.new) { const p = k.t > 1.3 ? preyOf(api, u) : null; if (k.shot > k.press + might(u) * 0.3 || k.t > k.dur || !k.foes.length || (p && p[1] > 1.6)) { const v = p || preyOf(api, u); inHeComes(api, u, k, v && v[0]); return false; }
        if (!foesIn(api, u, KT.reach).includes(u.tgt) || reaches(api, u.tgt) === false && k.t < 0.1) { const v = api.nearest(u, k.foes); if (v) u.tgt = v; } }
      const t = u.tgt; if (!t || !t.alive) return false; u.retarget = Math.max(u.retarget, 0.3); u.atkT = Math.max(0, u.atkT - dt);
      if ((k.go -= dt) <= 0 || !k.to) { k.go = 0.3; k.to = wayOut(api, u, k, t); }
      const dx = k.to.x - u.x, dy = k.to.y - u.y, d = Math.hypot(dx, dy) || 1, e = 1 - Math.exp(-dt * 6), m = Math.min(1, d / 16), burst = Math.max(0, 1 - k.t / 0.9), over = k.to.over && d > 14;
      k.hx += (dx / d * m - k.hx) * e; k.hy += (dy / d * m - k.hy) * e; const h = Math.hypot(k.hx, k.hy);
      if (h > 0.12) api.moveTo(u, u.x + k.hx / h * 30, u.y + k.hy / h * 30, (over ? 1.7 : 0.85 + burst * 0.75) * h, dt);
      if (!over) { api.faceTo(u, t.x); u._eyes = T + 0.2; const f = u.fm || (u.fm = { k: '', p: 0, at: 0 }); f.k = k.t < 0.12 ? 'low' : 'back'; f.p = Math.min(1, k.t / 0.12); f.at = T; } // (his face to them; the first beat is the hardest)
      return true;
    },
  };
  AB.wyvern_raid = (api, u, t, tier) => {
    const tgt = t && t.alive ? t : api.nearest(u, api.enemies(u)); if (!tgt) return;
    let hit = false; api.S.play('roar'); api.text(u.x, headY(u) - 12, 'SKY RAID!', '#ffb030', 1);
    api.channel(u, 1.3, (api, u, dt) => {
      if (hit) return;
      if (!tgt.alive) { if (u.channel) u.channel.t = 0; return; }
      const dx = tgt.x - u.x, dy = tgt.y - u.y, d = Math.hypot(dx, dy) || 1;
      u.face = Math.sign(dx) || u.face; u.moving = true;
      if (api.gap(u, tgt) > u.rad + tgt.rad + 4) { u.x += (dx / d) * 220 * dt; u.y += (dy / d) * 220 * dt * 0.85; if (api.R() < 0.3) api.FX.dust(u.x, u.y, 2); return; }
      hit = true; u.swing = 0.35; if (G.Moves) G.Moves.act(u, 'wr_raid', 0.7, { hit: 0.05 });
      api.damage(u, tgt, u.atk * u.ap * [2.2, 2.5, 2.8][tier - 1], { crit: 1, knock: 40 });
      stat(api, tgt, 'poison', 5, u.atk * u.ap * 0.3, u);
      api.FX.sparkle(tgt.x, headY(tgt), '#8aff5a', 8); api.FX.dust(tgt.x, tgt.y, 10); api.B.shake = Math.max(api.B.shake || 0, 4); api.S.play('crit');
      if (tier >= 2) for (const o of foesIn(api, u, 160).filter((v) => v !== tgt).slice(0, 2)) javelin(api, u, o, u.atk * u.ap * 0.9);
      if (tier >= 3) { api.FX.ring(tgt.x, tgt.y, 34, '#ffb030');
        for (const v of api.enemies(u)) if (v !== tgt && v.alive && !v.gone && api.dist(v, tgt) < 36) { api.damage(u, v, u.atk * u.ap * 0.6, { knock: 60 }); if (v.alive && !v.big) api.stun(v, 1); }
        if (tgt.alive && !tgt.big) api.stun(tgt, 1); }
      if (u.channel) u.channel.t = Math.min(u.channel.t, 0.15);
    }); if (G.Moves) G.Moves.act(u, 'wr_dive', 1.3, { loop: [0.35, 0.35, 0.5], hit: 0.18, out: 0.3 });
  };

  // the fallen wyvern: belly-up and slumped. The engine's corpse decal turns a sprite 90° (fine for small units, a tower for a wyvern),
  // so hand it a frame pre-turned -90° that comes out lying flat.
  const DEAD = {};
  function deadWyvern(T) {
    if (DEAD[T]) return DEAD[T];
    const src = G.Art.sprite('wyvern_rider_mount', T).walk[0].c, dw = src.width, dh = Math.max(4, Math.round(src.height * 0.62));
    const [dc, dg] = A.canvas(dw, dh); dg.imageSmoothingEnabled = false; dg.translate(0, dh); dg.scale(1, -dh / src.height); dg.drawImage(src, 0, 0);
    const [rc, rg] = A.canvas(dh, dw); rg.imageSmoothingEnabled = false; rg.translate(0, dw); rg.rotate(-Math.PI / 2); rg.drawImage(dc, 0, 0);
    return (DEAD[T] = { walk: [{ c: rc }] });
  }
  // ---------- RIDERS ON FOOT: every rider card. When the mount dies, it crashes down and its rider jumps clear and fights on ----------
  // The rider def carries transform: { at: 0, into: '<foot id>', heal: 1 } (same unit, so its card, kills and stats carry over);
  // the hidden foot def carries passive: 'dismounted' and fromMount: { sprite (the riderless mount), unarmed (use the rider sprite's
  // riderless frames instead), def (a unit id whose body / blood the corpse takes) or race + body, rad, off, big, rage }
  G.mountFall = (api, u, fm) => {
    const dz = api.B.ray && G.Deaths ? G.Deaths.mount(api.B, u, fm.sprite, fm) : null; // (a ray that leaves only dust: the mount runs down into a heap of it under him, js/deaths.js; its fall is still reckoned, unseen)
    if (fm.fall && G.paintedFall) { if (dz) G.Deaths.begin(dz); G.paintedFall(api, { hs: !!dz, sprite: fm.sprite, tier: u.tier, x: u.x - u.face * (fm.off || 6), y: u.y + 2, face: u.face, sec: fm.fall, def: { id: fm.sprite, sprite: fm.sprite, race: fm.race || 'Beasts', body: fm.body || 'quad' } }); return; } // (one whose painter knows how it falls: js/eight/beasts.js)
    try {
      const S = G.Art.sprite(fm.sprite, u.tier), spr = fm.unarmed ? Object.assign({}, S, { walk: S.unarmed }) : S;
      const md = (fm.def && G.UNITS[fm.def]) || { id: fm.sprite, sprite: fm.sprite, race: fm.race || 'Beasts', body: fm.body || 'quad' };
      const fall = () => api.FX.dieAt({ spr, def: md, x: u.x - u.face * (fm.off || 6), y: u.y + 2, face: u.face, alt: (u.alt || 0) + (u.z || 0), body: fm.body || 'quad', rad: (fm.rad || 10) * G.artScale(fm.sprite === 'drake_mount' ? 'drake_rider' : fm.sprite === 'wyvern_rider_mount' ? 'wyvern_rider' : fm.sprite, u.tier), big: !!fm.big, dir: -u.face, copy: !!u.grey }); if (dz) { api.FX.quiet(fall); G.Deaths.begin(dz); } else if (api.FX.dieAt) fall(); // (a shrunk mount's corpse is shrunk too)
    } catch (e) { /* the rider still gets down */ }
    api.FX.dust(u.x, u.y, 12);
  };
  PS.dismounted = {
    onStart(api, u) {
      if (u._dismounted || !u.transformed) return;
      u._dismounted = true; const fm = u.def.fromMount || {}; u.castVar = u.atkVar = u._look = null; u.saddle = false; // (whatever he was doing in the saddle is over)
      G.mountFall(api, u, fm);
      if ((u.alt || 0) > 2) { u.z = Math.max(u.z || 0, u.alt); u.alt = 0; u.vz = Math.min(u.vz || 0, 0); } // thrown from a falling flyer: drops to the ground
      else { u.z = Math.max(u.z || 0, 0.5); u.vz = 55; u.vx = u.face * 22; } // a hop down off the saddle, forward and clear of the carcass (which falls behind)
      u.y += 3; // a step toward the viewer, so the rider stands in front of the fallen mount rather than inside it
      api.text(u.x, u.y - u.spr.h - 10, 'DISMOUNTED', '#e8d0a0', 0.9);
      if (fm.rage) api.buff(u, 'atk', 1 + fm.rage, 4); // furious about the mount
      const extra = fm.crew ? fm.crew[Math.min(2, (u.tier || 1) - 1)] || 0 : 0; // a crewed mount (the war elephant's howdah): the rest of the crew jumps clear too
      for (let i = 0; i < extra && api.summon; i++) { const s = api.summon(u, u.def.id, u.tier, u.x + u.face * (3 + i * 4), u.y + (i % 2 ? -8 : 8));
        if (s) { s.z = 1; s.vz = 50; s.vx = u.face * (14 + i * 6); } }
    },
  };
  // dismounted: the wyvern crashes down, the rider lands beside it in a fury and keeps throwing axes between swings
  PS.wyv_dismount = {
    onStart(api, u) {
      u.axeT = 1.6;
      if (u._dismounted || !u.transformed) return;
      u._dismounted = true;
      try { const ms = G.Art.sprite('wyvern_rider_mount', u.tier); // the wyvern drops out of the sky and slumps on its side (engine death animation)
        const dz = api.B.ray && G.Deaths ? G.Deaths.mount(api.B, u, 'wyvern_rider_mount', { off: 10, big: u.tier >= 2, rad: 18, race: 'Dragonkind', body: 'quad', alt: 16 }) : null, fall = () => api.FX.dieAt({ spr: ms, x: u.x - u.face * 10, y: u.y - 4 /* (behind him: he is to be seen getting up) */, face: u.face, alt: Math.max(16, u.alt || 0), body: 'quad', id: 'wyvern_mount', race: 'Dragonkind', rad: 18, big: u.tier >= 2, dir: -u.face });
        if (dz) { api.FX.quiet(fall); G.Deaths.begin(dz); } else if (api.FX.dieAt) fall();
        else api.FX.corpse({ spr: deadWyvern(u.tier), x: u.x - u.face * 10, y: u.y + 3, face: u.face }); } catch (e) {}
      api.FX.dust(u.x, u.y, 20); api.FX.dust(u.x - u.face * 10, u.y, 14); api.B.shake = Math.max(api.B.shake || 0, 6); api.S.play('thud');
      api.buff(u, 'atk', 1.3, 6); api.buff(u, 'aspd', 1.25, 6);
      if (u.manaMax) u.mana = Math.max(u.mana, u.manaMax * 0.6);
    },
    onTick(api, u, dt) {
      if (!u.alive || u.channel || u.stun > 0 || u.throwA) return;
      if ((u.axeT = (u.axeT || 0) - dt) > 0) return;
      const foes = foesIn(api, u, 120); if (!foes.length) { u.axeT = 0.5; return; }
      const t = api.nearest(u, foes);
      if (api.gap(u, t) < u.rad + t.rad + 12) { u.axeT = 0.6; return; } // in melee: just chop
      const o = { kind: 'weapon', dmg: u.atk * u.ap * 0.8, speed: 185, arc: 12 }; // (a fresh axe off his belt each time: nothing to fetch)
      if (!(api.throwAct && api.throwAct(u, t, o, { any: true, range: 130, wind: 0.26 }))) { api.shoot(u, t, o); u.swing = Math.max(u.swing || 0, 0.25); }
      u.axeT = [3.2, 2.8, 2.4][u.tier - 1];
    },
  };
  AB.rider_axes = (api, u, t, tier) => {
    const foes = foesIn(api, u, 170).sort((a, b) => api.dist(u, a) - api.dist(u, b)).slice(0, tier + 1); if (!foes.length) return;
    const shot = (v, i) => ({ kind: 'weapon', dmg: u.atk * u.ap * [1.2, 1.35, 1.5][tier - 1], speed: 185 + i * 22, arc: 10 + i * 3 });
    // one big wind-up, then the whole fistful of axes lets fly at once (the first from the hand, the rest fanned out after it)
    if (api.throwAct && api.throwAct(u, foes[0], shot(foes[0], 0), { any: true, range: 170, wind: 0.3, onRelease: (api2, uu, t0, h) => foes.slice(1).forEach((v, i) => { if (v.alive) api2.shoot(uu, v, Object.assign(shot(v, i + 1), { img: G.weaponImg && G.weaponImg(uu), dir: uu.face }, h ? { x: h.x, y: h.y, z: h.z, sx: h.x, sy: h.y, sz: h.z } : {})); }) })) return;
    foes.forEach((v, i) => api.shoot(u, v, shot(v, i)));
    u.swing = 0.3;
  };

  AB.boar_charge = (api, u, t, tier) => {
    const tgt = t && t.alive && !api.flying(t) ? t : api.nearest(u, api.enemies(u).filter((v) => !api.flying(v))); if (!tgt) return;
    const trampled = new Set(); let hit = false; api.S.play('roar'); if (G.Moves) G.Moves.act(u, 'br_ram', 1, { hit: 0.14, loop: [0.5, 0.56, 0.3], out: 0.45 }); // (head low, the spear couched; the toss as it strikes: js/moves/orcs.js)
    api.channel(u, 1.0, (api, u, dt) => {
      if (hit || !tgt.alive) { if (u.channel && !hit) u.channel.t = 0; return; }
      const dx = tgt.x - u.x, dy = tgt.y - u.y, d = Math.hypot(dx, dy) || 1;
      u.face = Math.sign(dx) || u.face; u.moving = true; u.anim = (u.anim || 0) + dt * 16;
      u.x += (dx / d) * 220 * dt; u.y += (dy / d) * 220 * dt * 0.8;
      if (api.R() < 0.6) api.FX.dust(u.x - u.face * 6, u.y, 2);
      if (tier >= 2) for (const v of api.enemies(u)) if (v !== tgt && !trampled.has(v) && v.alive && !api.flying(v) && api.gap(u, v) < u.rad + v.rad + 2) { trampled.add(v); api.damage(u, v, u.atk * u.ap * 0.8, { knock: 40 }); }
      if (api.gap(u, tgt) < u.rad + tgt.rad + 5) { // (gap: a big body is met at its flank; measured to its middle the charge never landed, and pushed it over half the field)
        hit = true; u.swing = 0.3;
        api.damage(u, tgt, u.atk * u.ap * [2.0, 2.3, 2.6][tier - 1], { knock: 80, crit: 1 });
        if (tier >= 3 && tgt.alive && !tgt.big) api.stun(tgt, 0.8);
        api.FX.dust(tgt.x, tgt.y, 8); api.B.shake = Math.max(api.B.shake || 0, 2); api.S.play('crit');
        if (u.channel) u.channel.t = 0;
      }
    });
  };

  PS.black_orc = { // swings cleave everything right next to the target
    onHit(api, u, t) { if (!t) return; for (const v of api.enemies(u)) if (v !== t && v.alive && !v.gone && !api.flying(v) && api.dist(v, t) < 16 + v.rad) api.damage(u, v, u.atk * 0.45, {}); },
  };
  AB.iron_wall = (api, u, t, tier) => {
    const R = [70, 80, 100][tier - 1];
    api.buff(u, 'armor', [20, 25, 30][tier - 1], 4);
    for (const v of api.enemies(u)) if (v.alive && !v.gone && api.dist(u, v) < R) { v.tgt = u; v.retarget = [2.5, 3, 3.5][tier - 1]; }
    api.FX.ring(u.x, u.y, R, '#ff5020'); api.text(u.x, headY(u) - 12, 'IRON WALL', '#ffb030', 1.1); api.S.play('clank'); u.swing = 0.3; if (G.Moves) G.Moves.act(u, 'bo_wall', 1.2, { hit: 0.24 });
    if (tier >= 2) api.heal(u, u.maxhp * 0.12);
    if (tier >= 3) { const near = api.nearest(u, foesIn(api, u, 40)); if (near) { api.damage(u, near, u.atk * u.ap * 1.6, { knock: 70, crit: 1 }); if (near.alive && !near.big) api.stun(near, 1.2); } }
  };

  // ---------- the Orc Warlock ----------
  // SOUL: what he burns. CLAW: every second blow (more: on top of the blow; heal: of all of it). GRIP: how near, how the grip goes (wind, hold, end), its bites, what each deals, what it heals, how much more it draws when he is all but dead
  const SOUL = ['#8a24b4', '#ee2f6e', '#ff86b4', '#ffe4ee'], CLAW = { more: 0.4, heal: 0.4 }, GRIP = { r: 62, wind: 0.36, hold: 1.6, end: 0.24, bites: 6, dmg: 0.5, heal: 0.7, need: 1 };
  const airOf = (B) => B.airFx || (B.airFx = []), mid = (v) => [v.x, v.y - (v.alt || 0) - (v.z || 0) - (v.spr ? v.spr.h * 0.52 : 12)], palm = (B, u) => { const p = G.Cast.pt(u, B); return [p.x, p.y - p.z]; };
  // a soul on its way: a small pale face with a tail of soulfire (whole pixels; a, b: where it was, where it goes)
  function soul(c, x, y, bx, by, big, al) { const L = Math.hypot(bx, by) || 1, dx = bx / L, dy = by / L, q = Math.round, r = big ? 5 : 4, a0 = c.globalAlpha; for (let i = 4; i >= 1; i--) { c.globalAlpha = a0 * al * (0.85 - i * 0.14); c.fillStyle = SOUL[i > 2 ? 0 : 1]; const w = Math.max(1, r - i); c.fillRect(q(x + dx * i * 2.6 - w / 2), q(y + dy * i * 2.6 - w / 2), w, w); } c.globalAlpha = a0 * al; c.fillStyle = SOUL[2]; c.fillRect(q(x - r / 2), q(y - r / 2), r, r); c.fillStyle = SOUL[3]; c.fillRect(q(x - r / 2), q(y - r / 2), r - 1, r - 1); c.fillStyle = '#4a0f3a'; c.fillRect(q(x - r / 2) + (big ? 1 : 0), q(y - r / 2) + 1, 1, big ? 2 : 1); c.fillRect(q(x - r / 2) + (big ? 3 : 2), q(y - r / 2) + 1, 1, big ? 2 : 1); c.globalAlpha = a0; }
  // drawn off v to his burning hand, once
  function wisp(api, u, v) { const B = api.B, L = airOf(B); if (L.length > 80) return; const t0 = B.time, [x0, y0] = mid(v), T = 0.34, up = 7; L.push({ draw(c, bt) { const q = (bt - t0) / T; if (q < 0) return true; if (q >= 1 || !u.alive) return false; const [x1, y1] = palm(B, u), e = q * q * (3 - 2 * q), x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e - Math.sin(Math.PI * e) * up; soul(c, x, y, x0 - x1, y0 - y1, false, Math.min(1, 3 * (1 - q))); return true; } }); }
  // three weals of soulfire across whoever the claw goes through
  function weals(api, u, v) { const B = api.B, L = airOf(B); if (L.length > 80) return; const t0 = B.time, [x, y] = mid(v), s = u.face < 0 ? -1 : 1, h = Math.max(8, Math.min(16, v.spr.h * 0.42)); L.push({ draw(c, bt) { const q = (bt - t0) / 0.26; if (q < 0) return true; if (q >= 1) return false; const a0 = c.globalAlpha; for (let k = -1; k <= 1; k++) for (let i = 0; i < h; i++) { const f = i / h; if (f > q * 3.4 || f < q * 1.7 - 0.7) continue; c.globalAlpha = a0 * (1 - q * 0.6); c.fillStyle = SOUL[k === 0 && f > 0.2 && f < 0.8 ? 3 : f < 0.15 || f > 0.85 ? 0 : 1]; c.fillRect(Math.round(x + s * (k * 4 - 3 + f * 6 - f * f * 3)), Math.round(y - h / 2 + i), 2, 1); } c.globalAlpha = a0; return true; } }); }
  // the grip: a thread of soulfire from everyone he holds to his fist, and their souls going down it
  function threads(api, u, go) { const B = api.B, t0 = B.time; airOf(B).push({ draw(c, bt) { const e = bt - t0 - GRIP.wind; if (go.off || !u.alive || e > GRIP.hold + 0.12) return false; if (e < 0) return true; const [hx, hy] = palm(B, u), k = Math.min(1, e / 0.16), a0 = c.globalAlpha, end = Math.max(0, (e - GRIP.hold) / 0.12);
      if (k >= 1 && !end) { const [ux, uy] = mid(u); for (let i = 0; i < 5; i++) { const f = (e * 2.2 + i / 5) % 1; c.globalAlpha = a0 * Math.min(1, (1 - f) * 3); c.fillStyle = SOUL[i % 2 ? 1 : 3]; c.fillRect(Math.round(hx + (ux - hx) * f + Math.sin(f * 7 + i) * 2), Math.round(hy + (uy - hy) * f - Math.sin(Math.PI * f) * 5), i % 2 ? 1 : 2, i % 2 ? 1 : 2); } c.globalAlpha = a0; } // (and from the fist into his breast)
      go.tg.forEach((v, j) => { if (!v || !v.spr || v.gone) return; const [vx, vy] = mid(v), dx = hx - vx, dy = hy - vy, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, wv = (f) => Math.sin(f * 8 - bt * 13 + j * 2.1) * 2.6 * Math.sin(Math.PI * f) - Math.sin(Math.PI * f) * (3 + L * 0.06) * (dx < 0 ? -1 : 1), n = Math.ceil(L / 3.2), beat = Math.floor(bt * 24);
        for (let i = 0; i <= n; i++) { const f = i / n; if (f > k || f < end) continue; const w = wv(f), x = vx + dx * f + nx * w, y = vy + dy * f + ny * w, m = (i * 3 + j + beat * 2) % 7; c.globalAlpha = a0 * 0.5; c.fillStyle = SOUL[0]; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); c.globalAlpha = a0 * 0.95; c.fillStyle = SOUL[m < 2 ? 3 : m < 4 ? 2 : 1]; c.fillRect(Math.round(x), Math.round(y), m < 2 ? 2 : 1, m < 2 ? 2 : 1); } c.globalAlpha = a0;
        if (k >= 1 && !end) for (let i = 0; i < 2; i++) { const f = (e * 1.35 + i * 0.5 + j * 0.2) % 1, w = wv(f); soul(c, vx + dx * f + nx * w, vy + dy * f + ny * w, -dx, -dy, f < 0.7, Math.min(1, f * 6, (1 - f) * 5)); }
        const r = Math.max(5, v.rad * 0.9), hh = v.spr.h * 0.5; for (let i = 0; i < 6; i++) { const f = (bt * 1.7 + i / 6) % 1, a = i * 2.4 + j; c.globalAlpha = a0 * (1 - f) * k; c.fillStyle = SOUL[i % 3 ? 1 : 3]; c.fillRect(Math.round(vx + Math.cos(a) * r * (1 - f * 0.5)), Math.round(vy + Math.sin(a) * hh * 0.7 - f * 6), i % 3 ? 1 : 2, 1); } c.globalAlpha = a0; }); return true; } }); }
  // HE FLIES when he needs to or wants to, and throws orbs (user, 26 Dec: "orc warlord can fly when he needs to or wants to. He can also shoot purple orbs, but they do less damage than his melee").
  // WING: how high; why he goes up, and for how long at most (s): 'flyer' whoever he is after flies and his sickle cannot reach him; 'out' he is hurt (below hurt) with mob of them on him: he goes up over their heads. (Never from a single foe, however hurt he is: user, 26 Dec: "when facing a giant, the black orc simply flew away from him with no real reason");
  // 'over' his foe is far off, and nobody who fights hand to hand is near him: he flies there, now and then (prey) over the front line to one of those who shoot, and comes down on him. rest: before he does it again; first: not before the lines have met
  const WING = G.WARLOCK_WING = { alt: 24, max: { flyer: 9, out: 3.2, over: 3.6 }, rest: { flyer: 2, out: 9, over: 8 }, first: 2.5, hurt: 0.45, mob: 2, far: 92, near: 44, prey: 0.5, run: 1.45 };
  // ORB: dmg: of a blow; from near to far beyond his reach; every so often, more often from up there; wind, after: the throw (s)
  const ORB = G.WARLOCK_ORB = { dmg: 0.55, near: 24, far: 128, every: 1.9, aloft: 1.15, wind: 0.3, after: 0.2, speed: 185 }, OC = ['#4a1488', '#8e2ee6', '#c98cff', '#f4e6ff'];
  const spark = (B, x, y, z, n, pw = 1) => { for (let i = 0; i < n && B.parts.length < 1400; i++) { const a = Math.random() * 6.283, v = (10 + Math.random() * 40) * pw; B.parts.push({ k: 'p', x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5, vz: 10 + Math.random() * 45 * pw, life: 0.25 + Math.random() * 0.35, c: OC[(Math.random() * 4) | 0], s: Math.random() < 0.3 ? 2 : 1, g: 60, fade: 1 }); } };
  const disc = (c, x, y, r, col) => { c.fillStyle = col; for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - j * j + r * 0.6))); c.fillRect(x - w, y + j, w * 2 + 1, 1); } };
  function globe(c, X, Y, r, t, dx, dy) { X = Math.round(X); Y = Math.round(Y); const L = Math.hypot(dx, dy) || 1, a0 = c.globalAlpha; for (let i = 4; i >= 1; i--) { c.globalAlpha = a0 * (0.62 - i * 0.12); disc(c, Math.round(X - dx / L * i * 2.7 + Math.sin(t * 30 + i) * 0.8), Math.round(Y - dy / L * i * 2.7), Math.max(1, r - i), OC[i > 2 ? 0 : 1]); } c.globalAlpha = a0; disc(c, X, Y, r, '#1e0838'); disc(c, X, Y, r - 1, OC[0]); disc(c, X, Y, r - 2, OC[1]); c.fillStyle = OC[2]; c.fillRect(X - 2, Y - 2, 2, 2); c.fillStyle = OC[3]; c.fillRect(X - 2, Y - 2, 1, 1);
    const a = t * 13; for (const q of [0, Math.PI]) { c.fillStyle = OC[2]; c.fillRect(Math.round(X + Math.cos(a + q) * (r + 1)), Math.round(Y + Math.sin(a + q) * (r - 1)), 1, 1); } } // (a dark globe with fire going round in it, two sparks circling it)
  function orb(api, u, v) { const B = api.B; u.pend = null; u.tgt = v; u.castVar = null; u.atkVar = null; api.faceTo(u, v.x); api.aoe(u, 'orb', ORB.wind, ORB.after); u._orbT = B.time + (u._wf ? ORB.aloft : ORB.every) * (0.9 + Math.random() * 0.3); let sent = 0;
    api.channel(u, ORB.wind + ORB.after, (api, u, dt, el) => { if (sent || el < ORB.wind - 1e-6) return; sent = 1; const w = v.alive && !v.gone ? v : api.nearest(u, api.enemies(u).filter((q) => q.alive && !q.gone)); if (!w) return; const [x, y] = palm(B, u), z = u.y - y, r = u.tier >= 3 || (u.card && u.card.tier >= 3) ? 5 : 4; spark(B, x, u.y, z, 5); u.mana = Math.min(u.manaMax || 0, (u.mana || 0) + 5);
      api.shoot(u, w, { kind: 'arcane', color: OC[1], dmg: u.atk * (u.ap || 1) * ORB.dmg, speed: ORB.speed, arc: 5, home: 90, x, y: u.y, z, sx: x, sy: u.y, sz: z, hold: 0, look: (c, p, X, Y, t) => { globe(c, X, Y, r, t, p.tx - p.sx, (p.ty - p.tz) - (p.sy - p.sz)); if (Math.random() < 0.3) spark(B, p.x, p.y, p.z, 1, 0.3); }, onHit: (api2, t) => { if (t && t.spr) spark(B, t.x, t.y, (t.alt || 0) + (t.z || 0) + t.spr.h * 0.5, 9); } }); });
    if (u.channel) { u.channel.foot = true; u.channel.aoe = 'orb'; } }
  const down = (api, u, W) => { u.hover = false; u.airHold = false; u.flyAlt = 0; u._wf = null; u._flT = 0; u._wfN = api.B.time + WING.rest[W.why] * (0.85 + Math.random() * 0.3); }, up = (api, u, why, v) => { u._wf = { why, t0: api.B.time, v }; u.hover = u.airHold = true; u.flyAlt = WING.alt; u._flT = 0; api.S.play('whoosh'); api.FX.dust(u.x, u.y, 7); spark(api.B, u.x, u.y, 2, 12, 1.2); };
  const cut = (u) => u.held || u.swallowed || u.gone || u.pin || u.grab || u.charm || u.grounded > 0 || u.stun > 0 || (u.status && (u.status.frozen > 0 || u.status.stone > 0));
  PS.orc_warlock = {
    onAct(api, u, dt) { const B = api.B, now = B.time, t = u.tgt; if (!t || !t.alive || u.pend || u.club || u.lift || u.item || cut(u)) return false; let W = u._wf; const foes = api.enemies(u).filter((v) => v.alive && !v.gone && !(v.invis > 0) && !v.swallowed), gapTo = (v) => api.gap(u, v) - u.range - u.rad - v.rad, air = u.alt > 6, onMe = foes.filter((v) => !api.flying(v) && !api.rngd(v) && !(v.stun > 0) && api.dist(u, v) < v.range + v.rad + u.rad + 8);
      if (!W && now > (u._wfN || 0) && !(u.swing > 0)) { const hp = u.hp / u.maxhp; if (api.flying(t) && !api.reachUp(u, t)) up(api, u, 'flyer', t); else if (hp < WING.hurt && onMe.length >= WING.mob) up(api, u, 'out', t); else if (now > WING.first && gapTo(t) > WING.far && !onMe.length && !foes.some((v) => !api.flying(v) && !api.rngd(v) && gapTo(v) < WING.near)) { const L = foes.filter((v) => api.rngd(v) && !api.flying(v) && api.dist(u, v) < 260).sort((a, b) => api.dist(u, a) - api.dist(u, b)), v = L.length && api.R() < WING.prey ? L[0] : t; up(api, u, 'over', v); } W = u._wf; }
      const shot = (v) => { if (now < (u._orbT || 0) || (v.alt || 0) > 90) return false; const g = gapTo(v); if (g < ORB.far && (g > ORB.near || (u._wf && u._wf.why === 'out') || (api.flying(v) && !air))) { orb(api, u, v); return true; } return false; };
      if (W) { const el = now - W.t0; if (el > WING.max[W.why]) down(api, u, W);
        else if (W.why === 'flyer') { if (!api.flying(t)) { down(api, u, W); return false; } if (!air) { api.faceTo(u, t.x); if (gapTo(t) > 0) api.moveTo(u, t.x, t.y, 0.8, dt); return true; } return shot(t); } // (up beside him the sickle does it, as on the ground)
        else if (W.why === 'over') { const v = W.v; if (!v.alive || v.gone) { down(api, u, W); return false; } u.tgt = v; u.retarget = 1; if (gapTo(v) < 5) { down(api, u, W); u.atkT = Math.min(u.atkT, 0.35); return false; } api.moveTo(u, v.x, v.y, WING.run, dt); u.atkT = Math.max(0, u.atkT - dt); return true; }
        else { if (el > 0.45 && shot(t)) return true; let ax = 0, ay = 0; for (const v of foes) if (!api.flying(v)) { const dx = u.x - v.x, dy = u.y - v.y, d = Math.hypot(dx, dy) || 1; if (d < 46) { ax += dx / d * (46 - d); ay += dy / d * (46 - d); } } const l = Math.hypot(ax, ay); if (l > 6) api.moveTo(u, u.x + ax / l * 30, u.y + ay / l * 30, 1.15, dt); api.faceTo(u, t.x); return true; } } // (over their heads, just out of their reach, an orb at them whenever one is ready)
      if (shot(t)) return true;
      if (api.flying(t) && !api.reachUp(u, t) && u.alt < 6) { api.faceTo(u, t.x); if (gapTo(t) > ORB.far * 0.7) api.moveTo(u, t.x, t.y, 1, dt); return true; } // (he has just come down: he waits below, and throws)
      return false; },
    // (which blow comes next is settled as the last one lands: js/motion.js takes the pose from u.castVar as he swings)
    onTick(api, u, dt) { if (u._firm && !(u.channel && u.channel.aoe === 'drain')) { const go = u._firm.go; u.stunImm = u._firm.s; u._firm = null; if (go) spared(u, go); } // (while he drains he stands firm: no blow shoves him off or stuns him out of it; user, 28 Dec: "it seemed his ability was easily interrupted when getting pushed around, so he wouldnt really cast")
      if (u._wf) { u._flT = (u._flT || 0) + (dt || 0); if (cut(u)) down(api, u, u._wf); else if (u.alt > 5 && Math.random() < (dt || 0) * 20) { const s = Math.random() < 0.5 ? -4 : 4; api.B.parts.length < 1200 && api.B.parts.push({ k: 'p', x: u.x + s + (Math.random() - 0.5) * 3, y: u.y, z: u.alt + 2 + Math.random() * 3, vx: 0, vy: 0, vz: -14 - Math.random() * 14, life: 0.35 + Math.random() * 0.3, c: OC[(Math.random() * 3) | 0], s: Math.random() < 0.4 ? 2 : 1, g: 0, fade: 1 }); } } // (soulfire drips from his feet up there)
      if (u._hadB && !u.pend) u._claw = !u._claw; u._hadB = !!u.pend; const c = u._claw && !u.club && !u.lift && !u.grab ? 'claw' : null; if (u.castVar !== c) { u.castVar = c; if (!c && !(u.swing > 0)) u.atkVar = null; } else if (!c && u.atkVar === 'claw' && !(u.swing > 0)) u.atkVar = null; },
    onHit(api, u, t, eff) { if (!u._claw || u.club || !t) return; const more = t.alive ? api.damage(u, t, u.atk * (u.ap || 1) * CLAW.more, { pierce: true }) || 0 : 0; api.heal(u, (eff + more) * CLAW.heal); weals(api, u, t); wisp(api, u, t); api.S.play('sizzle'); },
  };
  // cut short (whoever he held is dead and nobody else is near, or he was frozen or seized): he keeps the mana for as much of it as he never had (user, 28 Dec: "he retains the mana to be able to cast again, depending on how much mana he used / duration his ability was used before interrupted")
  const spared = (u, go) => { if (go.kept || go.bite >= GRIP.bites) return; go.kept = 1; u.mana = Math.min(u.manaMax, (u.mana || 0) + u.manaMax * (1 - go.bite / GRIP.bites)); };
  AB.orc_souldrain = (api, u, t, tier) => {
    const near = (ex) => api.enemies(u).filter((v) => v.alive && !v.gone && !ex.includes(v) && api.dist(u, v) - v.rad < GRIP.r * 1.4).sort((a, b) => api.dist(u, a) - api.dist(u, b)), first = t && t.alive && !t.gone && api.dist(u, t) - t.rad < GRIP.r ? t : near([])[0]; // (he only begins with somebody close: ability.near; across a giant's girth the middle of him may be farther off)
    if (!first) { u.mana = u.manaMax * 0.85; return; } // (nobody near enough: he keeps it for the next)
    const go = { tg: [first], n: Math.max(1, Math.min(3, tier)), bite: 0 }, B = api.B, T = GRIP.wind + GRIP.hold + GRIP.end; for (const v of near(go.tg)) if (go.tg.length < go.n) go.tg.push(v);
    u.pend = null; u.tgt = first; api.faceTo(u, first.x); api.aoe(u, 'drain', GRIP.wind, GRIP.hold + GRIP.end); api.S.play('roar'); threads(api, u, go);
    api.channel(u, T, (api, u, dt, el) => {
      if (go.over) { if (el >= go.over) u.channel = null; return; }
      if (el < GRIP.wind + go.bite * GRIP.hold / GRIP.bites || go.bite >= GRIP.bites) return; if (!go.bite) api.S.play('zap'); go.bite++;
      for (let i = 0; i < go.n; i++) { let v = go.tg[i]; if (!v || !v.alive || v.gone || api.dist(u, v) - v.rad > GRIP.r * 1.45) { const w = near(go.tg.filter((q) => q && q.alive))[0]; if (!w) { go.tg[i] = null; continue; } v = go.tg[i] = w; }
        const k = 1 + GRIP.need * (1 - u.hp / u.maxhp), eff = api.damage(u, v, u.atk * (u.ap || 1) * GRIP.dmg * k, { pierce: true }) || 0; if (u.alive && eff > 0) api.heal(u, eff * GRIP.heal);
        if (!v.alive && tier >= 3) { const [x, y] = mid(v); api.explode(v.x, v.y, 28, u.atk * (u.ap || 1) * 1.2, u, { knock: 30 }); api.buff(u, 'atk', 1.2, 6); api.text(x, y - 8, 'SOUL', '#ff86b4', 0.9); } }
      const v = go.tg.find((q) => q && q.alive); if (v) { u.tgt = v; api.faceTo(u, v.x); } else { go.over = el + GRIP.end; spared(u, go); if (u._ao && u.aoe === 'drain') { u._ao.t = Math.max(u._ao.t, u._ao.end - GRIP.end); u.swing = Math.max(0.03, u._ao.end - u._ao.t); } } // (nobody left to hold: he draws his fist in at once)
      if (go.over || go.bite >= GRIP.bites) { api.S.play('whoosh'); u.atkT = Math.max(u.atkT || 0, 0.35); }
    }); const ch = u.channel; if (ch) { ch.foot = true; ch.aoe = 'drain'; if (!u._firm) { u._firm = { s: u.stunImm }; u.stunImm = true; } u._firm.go = go; const fn = ch.fn; ch.fn = (api, u, dt, el) => { go.t = B.time; fn(api, u, dt, el); }; } airOf(B).push({ draw: () => { if (u.channel !== ch) { go.off = 1; return false; } return u.alive; } }); // (struck out of it, the thread breaks)
  };
})();
