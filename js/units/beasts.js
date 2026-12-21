// ===== WARCAMP — beasts family: unit data, sprites and abilities (see CONTRACT.md) =====
// Wolves, boars, rats, spiders, bears, owlbear, minotaur, werewolf, vampire, yeti, chimera, purple wurm.
(() => {
  const A = G.Art, K = G.SCALE, sh = A.shade;
  const GOLD = '#f0c038', STEEL = '#a7b0bc', STEEL_D = '#6c7480', LEATHER = '#6a4428', LEATHER_D = '#432a18', IRON = '#55595f', BONE = '#ece4cc', BLOOD = '#a01818';
  const frame = (c, ax, ay, h, fx, fy, fr) => ({ c, ax, ay, h, face: { x: fx, y: fy, r: fr } });
  const fin = (c, seed, noise = 0.13, grad = 0.12) => A.finish(c, { seed, noise, grad });
  // short fur strokes inside an ellipse (texture)
  function strokes(P, R, cx, cy, rx, ry, col, n, len = 1.6, w = 0.8) {
    for (let i = 0; i < n; i++) { const a = R() * 6.283, r = Math.sqrt(R()), x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r; P.l(x, y, x - len, y + len * 0.45, w, col); }
  }
  const spikes = (P, pts, col, len = 1.6) => { for (const [x, y, a] of pts) P.p([[x - 0.7, y], [x + Math.cos(a) * len, y + Math.sin(a) * len], [x + 0.7, y]], col); };

  // ================================================================ CANINES (wolves, dire wolves, ice wolves)
  function canine(pose, tier, o) {
    const T = tier, s = o.size * (1 + (T - 1) * 0.12), k = K * s;
    const W = Math.ceil(50 * k), H = Math.ceil(32 * k);
    const [c, g] = A.canvas(W, H), P = A.pen(g); g.scale(k, k);
    const R = A.rng(o.seed + T * 17);
    const ph = (pose.walk || 0) * Math.PI / 2, cw = Math.cos(ph);
    const lunge = pose.atk === 2 ? 3 : pose.atk === 1 ? -1.5 : 0, crouch = pose.atk === 1 ? 1.4 : 0, open = pose.atk === 2 ? 1 : pose.atk === 1 ? 0.25 : 0;
    const gy = 29, by = 17 + crouch - Math.abs(cw) * 0.5, ox = lunge;
    const { fur, dk, lt, belly, eye } = o.pal, dk2 = sh(dk, -0.3), glow = T >= 3;
    const legR = (x, p, col) => { const sw = Math.sin(p), kx = x + 1.4 - sw * 1.4, ky = by + 6.2, fx = x - 0.4 + sw * 2.8;
      P.e(x, by + 1, 3.3, 4.3, col); P.l(x + 0.6, by + 3, kx, ky, 2.5, col); P.l(kx, ky, fx, gy - 1, 1.8, col); P.e(fx + 0.7, gy - 0.6, 1.6, 0.9, sh(col, -0.25)); };
    const legF = (x, p, col) => { const sw = Math.sin(p), mx = x + sw * 1.1, fx = x + sw * 2.8;
      P.l(x, by + 2, mx, by + 7, 2.6, col); P.l(mx, by + 7, fx, gy - 1, 1.9, col); P.e(fx + 0.7, gy - 0.6, 1.6, 0.9, sh(col, -0.25)); };
    // tail (bushy, wagging)
    const wag = Math.sin(ph) * 1.4;
    for (let i = 0; i < 7; i++) { const t = i / 6; P.e(11 + ox - t * 8, by - 2.5 + t * 5 + wag * t, 2.6 - t * 0.7, 2.1 - t * 0.4, i % 2 ? fur : dk); }
    P.e(3.4 + ox, by + 2.6 + wag, 1.5, 1.2, lt);
    // far legs (shadowed)
    legR(14 + ox, ph + Math.PI, dk); legF(28 + ox, ph, dk);
    // body: hips + deep chest, light back, pale belly
    P.e(17.5 + ox, by, 7, 5.3, fur);
    P.e(26 + ox, by - 0.6, 7.6, 6.4, fur);
    P.e(22 + ox, by + 3.6, 8, 2.4, belly);
    P.e(21.5 + ox, by - 4.1, 8.6, 1.7, lt);
    strokes(P, R, 21 + ox, by - 1, 9, 4, dk, 16, 1.7);
    strokes(P, R, 22 + ox, by - 3, 8, 1.6, lt, 8, 1.4);
    if (T >= 2) { P.l(18 + ox, by - 2.6, 21.5 + ox, by + 1.2, 0.8, '#d48c8c'); P.l(20 + ox, by - 2.8, 23 + ox, by + 0.6, 0.8, '#d48c8c'); } // scars
    if (T >= 2 && T < 3) { // war harness
      P.l(23 + ox, by - 5.8, 23.5 + ox, by + 4.6, 1.5, LEATHER); P.l(13 + ox, by - 1, 31 + ox, by - 1.5, 1.4, LEATHER);
      P.e(23.3 + ox, by - 1.3, 1.1, 1.1, '#c8ccd4');
    }
    if (T >= 3) { // armored barding
      P.p([[14 + ox, by - 4.4], [29 + ox, by - 6.6], [31.5 + ox, by - 2.6], [16 + ox, by - 1.2]], STEEL);
      P.p([[14 + ox, by - 4.4], [29 + ox, by - 6.6], [29.6 + ox, by - 5.4], [14.6 + ox, by - 3.4]], '#dfe6ee');
      for (let i = 0; i < 4; i++) P.l(18 + i * 3.4 + ox, by - 5.4 + i * -0.3, 18.6 + i * 3.4 + ox, by - 1.6, 0.6, STEEL_D);
      for (let i = 0; i < 5; i++) P.e(16 + i * 3.3 + ox, by - 1.7, 0.45, 0.45, GOLD);
    }
    // near legs
    legR(16 + ox, ph, fur); legF(30 + ox, ph + Math.PI, fur);
    // neck + ruff
    const hx = 36 + ox + lunge * 0.3, hy = by - 6.5 + (pose.atk === 1 ? 1.6 : 0);
    P.p([[27 + ox, by - 6], [33 + ox, hy - 2.6], [36.5 + ox, hy + 3], [30 + ox, by + 1.5]], fur);
    P.e(31 + ox, by - 3.6, 4.2, 4.8, o.ruff || fur);
    strokes(P, R, 31 + ox, by - 3, 3.6, 4, dk, 7, 1.5);
    if (T >= 2) { // spiked collar
      P.l(29.6 + ox, by - 7, 32.6 + ox, by + 0.5, 2.2, T >= 3 ? IRON : LEATHER_D);
      spikes(P, [[29.4 + ox, by - 6.2, -2.6], [30.4 + ox, by - 3.8, -2.9], [31.4 + ox, by - 1.4, 3.0]], T >= 3 ? '#e8ecf2' : '#c8ccd4', T >= 3 ? 2.2 : 1.6);
    }
    // far ear, head, snout, jaw
    P.p([[hx - 3.8, hy - 1.8], [hx - 3.4, hy - 7.6], [hx - 1.4, hy - 2.6]], dk);
    P.e(hx, hy, 4.5, 3.9, fur);
    P.p([[hx + 2, hy - 2.3], [hx + 8.4, hy - 0.7], [hx + 8.4, hy + 1.2], [hx + 2, hy + 2]], fur);
    P.p([[hx + 2.5, hy - 1.3], [hx + 8.2, hy - 0.5], [hx + 7.8, hy + 0.2], [hx + 2.5, hy + 0.3]], lt);
    P.p([[hx + 1.4, hy + 1.6], [hx + 7.4, hy + 1.8 + open * 3.4], [hx + 6.8, hy + 2.9 + open * 3.4], [hx + 1, hy + 3.5]], dk);
    if (open > 0.5) {
      P.p([[hx + 2.4, hy + 1.6], [hx + 8, hy + 1.2], [hx + 7.2, hy + 2 + open * 3], [hx + 2.4, hy + 2.6]], '#5a1010');
      for (const tx of [3.6, 5.2, 6.8]) { P.l(hx + tx, hy + 1.3, hx + tx + 0.1, hy + 2.3, 0.9, '#f4eed8'); P.l(hx + tx - 0.4, hy + 1.8 + open * 3.2, hx + tx - 0.3, hy + 0.9 + open * 3.2, 0.9, '#f4eed8'); }
    } else P.l(hx + 3, hy + 1.6, hx + 7.6, hy + 1.3, 0.7, dk2);
    if (T >= 3) { P.p([[hx + 1, hy - 3.6], [hx + 6.4, hy - 2.4], [hx + 6.4, hy - 1.2], [hx + 1, hy - 1.6]], STEEL); P.e(hx + 3.4, hy - 2.6, 0.5, 0.5, GOLD); } // chanfron
    P.e(hx + 8.4, hy - 0.2, 1.1, 0.95, '#141010');
    P.px(hx + 8.6, hy - 0.6, '#8a8080');
    // eye with brow
    if (glow) { P.e(hx + 2.3, hy - 1.6, 1.9, 1.3, sh(eye, 0.3)); }
    P.e(hx + 2.3, hy - 1.6, 1.05, 0.8, glow ? '#fff8c8' : eye); P.px(hx + 2.6, hy - 1.9, '#ffffff');
    P.l(hx + 0.6, hy - 2.7, hx + 3.6, hy - 2.2, 0.9, dk2);
    if (T >= 2) P.l(hx + 0.2, hy + 0.2, hx + 2.6, hy + 1, 0.7, '#b02020'); // war paint / scar
    // near ear
    P.p([[hx - 2.7, hy - 2.4], [hx - 1.4, hy - 8.4], [hx + 0.9, hy - 2.9]], fur);
    P.p([[hx - 2, hy - 3], [hx - 1.3, hy - 6.8], [hx + 0.1, hy - 3.2]], o.inner || '#5a3a3a');
    if (o.frost) { // ice wolf crystals along the spine
      for (let i = 0; i < 5; i++) P.p([[15 + i * 3 + ox, by - 4.6], [16 + i * 3 + ox, by - 7.4 - (i % 2) * 1.2], [17 + i * 3 + ox, by - 4.6]], i % 2 ? '#bfeaff' : '#e8f8ff');
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    return frame(fin(c, o.seed + T * 7 + (pose.walk || 0)), 22 * k, gy * k, (gy - hy + 9) * k, (hx + 3.5) * k, (hy - 0.5) * k, 5.5 * k);
  }
  const PAL = {
    wolf: { fur: '#8a7f72', dk: '#5c544b', lt: '#b8ae9e', belly: '#cfc6b6', eye: '#ffc030', ruff: '#9a8f80' },
    dire: { fur: '#5a524c', dk: '#38322e', lt: '#7e756c', belly: '#8a827a', eye: '#ffcc33', ruff: '#4a4440' },
    ice: { fur: '#dfe8f0', dk: '#9fb2c4', lt: '#ffffff', belly: '#f4f8fc', eye: '#7fdcff', ruff: '#eef4f8', inner: '#8aa0b8' },
  };
  A.register('beast_wolf', (pose, t) => canine(pose, t, { size: 0.74, pal: PAL.wolf, seed: 11 }));
  A.register('wolf', (pose, t) => canine(pose, t, { size: 0.86, pal: PAL.dire, seed: 23 }));
  A.register('beast_icewolf', (pose, t) => canine(pose, t, { size: 0.9, pal: PAL.ice, seed: 37, frost: true }));

  // ================================================================ BOAR
  function boar(pose, tier) {
    const T = tier, s = 0.95 * (1 + (T - 1) * 0.12), k = K * s;
    const [c, g] = A.canvas(Math.ceil(40 * k), Math.ceil(26 * k)), P = A.pen(g); g.scale(k, k);
    const R = A.rng(51 + T * 13), ph = (pose.walk || 0) * Math.PI / 2;
    const lunge = pose.atk === 2 ? 2.5 : pose.atk === 1 ? -1.5 : 0, gy = 24, by = 15 - Math.abs(Math.cos(ph)) * 0.4 + (pose.atk === 1 ? 1 : 0), ox = lunge;
    const fur = '#6b4a34', dk = '#432c1e', lt = '#8e6a4e', snout = '#c98a7a';
    const leg = (x, p, col) => { const sw = Math.sin(p); P.l(x, by + 2, x + sw * 1.8, gy - 1, 2.6, col); P.r(x + sw * 1.8 - 1.2, gy - 1.6, 2.4, 1.6, '#2a1c14'); };
    P.l(8 + ox, by - 2, 5 + ox, by + 1 + Math.sin(ph) * 0.8, 0.9, dk); // tail
    leg(11 + ox, ph + Math.PI, dk); leg(23 + ox, ph, dk);
    P.e(14 + ox, by, 7, 5.3, fur); P.e(22 + ox, by - 1, 8, 6.4, fur); // rump + big shoulders
    P.e(18 + ox, by + 3.6, 8, 2, sh(fur, 0.12));
    strokes(P, R, 18 + ox, by - 0.5, 9, 4.5, dk, 18, 1.6);
    // bristle mane
    for (let i = 0; i < 9; i++) P.p([[12 + i * 1.6 + ox, by - 4.6 - (i > 3 ? 1.2 : 0)], [12.8 + i * 1.6 + ox, by - 7.8 - (i > 3 && i < 8 ? 1.6 : 0)], [13.6 + i * 1.6 + ox, by - 4.6 - (i > 3 ? 1.2 : 0)]], i % 2 ? dk : '#2e1e14');
    if (T === 2) { P.l(19 + ox, by - 6, 19.5 + ox, by + 4.5, 1.5, LEATHER); P.l(10 + ox, by - 0.5, 27 + ox, by - 1, 1.3, LEATHER); spikes(P, [[19.2 + ox, by - 2, -1.8], [14 + ox, by - 0.6, -1.7], [24 + ox, by - 0.9, -1.4]], '#c8ccd4'); }
    if (T >= 3) { P.p([[12 + ox, by - 4], [26 + ox, by - 6.2], [28 + ox, by - 1.6], [13 + ox, by - 1]], IRON); for (let i = 0; i < 4; i++) spikes(P, [[15 + i * 3.4 + ox, by - 4.6 - i * 0.4, -1.7]], '#e8ecf2', 2.2); }
    leg(13 + ox, ph, fur); leg(25 + ox, ph + Math.PI, fur);
    // head low and forward
    const hx = 30 + ox + lunge * 0.3, hy = by + (pose.atk === 1 ? 1 : 0);
    P.p([[24 + ox, by - 4.5], [hx + 1, hy - 3.6], [hx + 2, hy + 3.4], [25 + ox, by + 3.5]], fur);
    P.e(hx, hy, 4.6, 3.8, fur);
    P.p([[hx + 2, hy - 2.2], [hx + 7.6, hy - 0.5], [hx + 7.6, hy + 2.6], [hx + 2, hy + 3]], fur);
    P.e(hx + 7.7, hy + 1, 1.2, 1.9, snout); P.px(hx + 8, hy + 0.4, '#3a1c18'); P.px(hx + 8, hy + 1.7, '#3a1c18');
    const tusk = T >= 3 ? '#f8f4e8' : BONE, tl = T >= 2 ? 1.3 : 1;
    P.p([[hx + 4.4, hy + 2.4], [hx + 6.6 * tl, hy - 2.6 * tl], [hx + 5.6, hy + 2.8]], tusk);
    if (T >= 3) P.p([[hx + 5.9 * tl, hy - 1.6 * tl], [hx + 6.6 * tl, hy - 2.6 * tl], [hx + 6.6 * tl, hy - 1]], IRON);
    P.e(hx + 1.8, hy - 1.4, 0.95, 0.75, T >= 3 ? '#ff6a2a' : '#1a0e0a'); P.px(hx + 2, hy - 1.7, '#ffffff');
    P.l(hx + 0.2, hy - 2.6, hx + 3, hy - 2, 0.9, dk);
    P.p([[hx - 2.6, hy - 2.4], [hx - 2.2, hy - 5.8], [hx - 0.4, hy - 3]], dk);
    if (T >= 2) P.l(hx + 0.2, hy + 0.2, hx + 3.6, hy + 0.6, 0.8, T >= 3 ? '#e8ecf2' : '#c02020');
    g.setTransform(1, 0, 0, 1, 0, 0);
    return frame(fin(c, 51 + T + (pose.walk || 0)), 19 * k, gy * k, (gy - hy + 8) * k, (hx + 3) * k, hy * k, 5 * k);
  }
  A.register('beast_boar', (p, t) => boar(p, t));

  // ================================================================ GIANT RAT
  function rat(pose, tier) {
    const T = tier, s = 0.8 * (1 + (T - 1) * 0.15), k = K * s;
    const [c, g] = A.canvas(Math.ceil(30 * k), Math.ceil(18 * k)), P = A.pen(g); g.scale(k, k);
    const ph = (pose.walk || 0) * Math.PI / 2, lunge = pose.atk === 2 ? 2 : pose.atk === 1 ? -1 : 0, gy = 16, by = 11.5 - Math.abs(Math.cos(ph)) * 0.4, ox = lunge;
    const fur = T >= 3 ? '#4e4a44' : '#6e665e', dk = sh(fur, -0.35), lt = sh(fur, 0.2), pink = '#d89a9a';
    for (let i = 0; i < 9; i++) { const t = i / 8; P.e(9 + ox - t * 8, by + 1 + Math.sin(t * 3 + ph) * 1.5, 0.9 - t * 0.4, 0.9 - t * 0.4, pink); }
    const leg = (x, p, col) => { const sw = Math.sin(p); P.l(x, by + 1.5, x + sw * 1.3, gy - 0.6, 1.4, col); P.e(x + sw * 1.3 + 0.4, gy - 0.4, 0.9, 0.5, pink); };
    leg(11 + ox, ph + Math.PI, dk); leg(17 + ox, ph, dk);
    P.e(13 + ox, by, 5.4, 3.6, fur); P.e(17 + ox, by - 0.2, 4.2, 3.2, fur); P.e(14 + ox, by - 2.4, 5, 1.2, lt);
    if (T >= 2) { P.e(12 + ox, by + 0.2, 1, 0.8, '#7aa040'); P.e(15.5 + ox, by - 1, 0.8, 0.7, '#7aa040'); } // plague sores
    if (T >= 3) { P.l(18.4 + ox, by - 3, 19 + ox, by + 2, 1.4, IRON); spikes(P, [[18.4 + ox, by - 2.6, -2.4], [18.9 + ox, by + 0.2, -3]], '#d8dce4', 1.4); }
    leg(13 + ox, ph, fur); leg(19 + ox, ph + Math.PI, fur);
    const hx = 21 + ox + lunge * 0.3, hy = by - 1.2;
    P.e(hx, hy, 2.8, 2.4, fur); P.p([[hx + 1.2, hy - 1.4], [hx + 6, hy + 0.4], [hx + 1.2, hy + 1.8]], fur);
    P.e(hx + 6, hy + 0.4, 0.7, 0.6, pink);
    if (pose.atk === 2) { P.r(hx + 3.6, hy + 1, 0.8, 1.3, '#f4eed8'); P.r(hx + 4.6, hy + 0.9, 0.8, 1.2, '#f4eed8'); }
    P.e(hx - 0.8, hy - 2.2, 1.6, 1.5, fur); P.e(hx - 0.7, hy - 2.1, 0.9, 0.9, pink);
    P.e(hx + 1.6, hy - 0.6, 0.7, 0.6, T >= 3 ? '#9aff4a' : '#1a0e0a'); if (T >= 3) P.px(hx + 1.8, hy - 0.8, '#eaffd0');
    P.l(hx + 5, hy + 0.2, hx + 7.4, hy - 0.8, 0.5, '#cfc6b6'); P.l(hx + 5, hy + 0.6, hx + 7.4, hy + 1.2, 0.5, '#cfc6b6');
    g.setTransform(1, 0, 0, 1, 0, 0);
    return frame(fin(c, 71 + T + (pose.walk || 0), 0.1), 14 * k, gy * k, (gy - hy + 5) * k, (hx + 1.5) * k, hy * k, 3.2 * k);
  }
  A.register('beast_rat', (p, t) => rat(p, t));

  // ================================================================ GIANT SPIDER
  function spider(pose, tier) {
    const T = tier, s = 0.95 * (1 + (T - 1) * 0.14), k = K * s;
    const [c, g] = A.canvas(Math.ceil(40 * k), Math.ceil(24 * k)), P = A.pen(g); g.scale(k, k);
    const ph = (pose.walk || 0) * Math.PI / 2, rear = pose.atk === 1 ? 1 : 0, lunge = pose.atk === 2 ? 2 : 0, gy = 22, by = 15 - rear * 1.5, ox = lunge;
    const body = T >= 3 ? '#2e2636' : '#3e3238', dk = sh(body, -0.35), lt = sh(body, 0.3), legN = sh(body, 0.22), legF = sh(body, -0.15), mark = T >= 3 ? '#7aff5a' : '#c42a2a';
    const bx = 21 + ox;
    // jointed legs arching above the body: front pair reaches forward, back pair back
    const FOOT = [15, 8, -7, -14];
    const leg = (i, near) => {
      const step = Math.sin(ph + (i % 2) * Math.PI + (near ? 0 : Math.PI)) * 1.6, lift = Math.max(0, Math.cos(ph + (i % 2) * Math.PI + (near ? 0 : Math.PI))) * 1.2;
      const raise = rear && i < 2 ? 6 : 0;
      const fx = bx + FOOT[i] * (near ? 1 : 0.82) + step, fy = gy - 0.6 - lift - raise;
      const kx = bx + FOOT[i] * 0.42 + (near ? 0 : 0.6), ky = by - 7 - (i === 1 || i === 2 ? 1.6 : 0) - (near ? 0 : 1.2) - raise * 0.6;
      const col = near ? legN : legF;
      P.l(bx + (i - 1.5) * 0.8, by - 0.5, kx, ky, near ? 1.6 : 1.3, col);
      P.l(kx, ky, fx, fy, near ? 1.3 : 1.1, col);
      if (near) { P.e(kx, ky, 0.8, 0.8, lt); if (T >= 2) P.l(kx, ky - 0.6, kx - 0.6, ky - 1.8, 0.7, dk); }
    };
    for (let i = 0; i < 4; i++) leg(i, false);
    // abdomen with markings
    P.e(bx - 9, by - 1.5, 6.6, 5.4, body); P.e(bx - 9.6, by - 4.2, 5, 1.8, lt); P.e(bx - 8.6, by + 2, 5, 1.4, dk);
    P.p([[bx - 9, by - 3], [bx - 7.6, by - 1.4], [bx - 9, by + 0.2], [bx - 10.4, by - 1.4]], mark);
    if (T >= 2) for (let i = 0; i < 7; i++) P.l(bx - 14 + i * 1.7, by - 6 + Math.abs(i - 3) * 0.5, bx - 14.5 + i * 1.7, by - 7.6 + Math.abs(i - 3) * 0.5, 0.7, dk);
    if (T >= 3) { P.p([[bx - 14, by - 4], [bx - 4, by - 5.6], [bx - 3.6, by - 3], [bx - 14, by - 1.6]], '#4a3e56'); P.l(bx - 13, by - 3.4, bx - 4.6, by - 4.4, 0.7, mark); P.l(bx - 12, by - 1.6, bx - 5, by - 2.6, 0.7, mark); }
    // cephalothorax + head
    P.e(bx, by - 0.6, 4, 3, body); P.e(bx - 0.4, by - 2.4, 3, 1, lt);
    for (let i = 0; i < 4; i++) leg(i, true);
    // the head pokes out in front of the legs so the face reads: a cluster of glowing eyes on top (two big ones in front),
    // the pedipalps either side and the fangs (chelicerae) hanging under them, spread wide over an open maw when it bites
    const hx = bx + 5.6, hy = by - 0.4, eyeC = T >= 3 ? '#9aff6a' : '#ff3a3a', eyeD = '#1a0c12', bite = pose.atk === 2, fo = bite ? 1.4 : rear ? 0.5 : 0;
    const fang = T >= 3 ? '#d8f0c8' : '#ece2cc', hd = sh(body, -0.12);
    P.e(hx, hy, 4, 3.3, dk); P.e(hx - 0.2, hy - 0.2, 3.5, 2.9, hd); P.e(hx - 0.8, hy - 1.9, 2.4, 0.9, sh(body, 0.18)); // head capsule, lit on top
    if (bite) P.e(hx + 2.4, hy + 2.6, 1.8, 1.4, '#6a0e1e'); // the maw between the spread fangs
    // fangs (chelicerae): two pale hooks hanging under the face, a dark gap between them; they spread to bite
    const fangAt = (x, y, sp, col) => { P.l(x, y, x + sp, y + 2.4, 1.3, col); P.l(x + sp, y + 2.4, x + sp * 1.5 - 0.6, y + 4, 1, col); };
    fangAt(hx + 0.6, hy + 2, -fo * 0.7, sh(fang, -0.28)); fangAt(hx + 2.6, hy + 1.8, fo, fang);
    P.l(hx + 3.4, hy + 0.4, hx + 4.8 + fo, hy + 1.6, 0.9, legN); // a pedipalp feeler in front
    // eyes: two big front eyes ringed dark with a white glint, a smaller pair behind them
    for (const [ex, ey] of [[1.2, -1.1], [3, -0.3]]) { P.e(hx + ex, hy + ey, 1.25, 1.25, eyeD); P.e(hx + ex, hy + ey, 0.85, 0.85, eyeC); P.px(hx + ex - 0.5, hy + ey - 0.6, '#ffffff'); }
    for (const [ex, ey] of [[-0.6, -1.9], [-1.6, -1.1]]) { P.px(hx + ex, hy + ey, eyeD); P.px(hx + ex + 0.4, hy + ey - 0.3, eyeC); }
    if (bite) P.px(hx + 2.6 + fo * 1.5, hy + 6, '#9aff6a'); // venom drips from the fang
    g.setTransform(1, 0, 0, 1, 0, 0);
    return frame(fin(c, 91 + T + (pose.walk || 0), 0.1), (bx - 3) * k, gy * k, (gy - by + 9) * k, hx * k, hy * k, 4.6 * k);
  }
  A.register('beast_spider', (p, t) => spider(p, t));

  // ================================================================ BROWN BEAR
  // Jointed bear legs, shared by the brown bear and the druid's bear form (humans.js reaches them as G.Art.bearLegs).
  // Each limb is built like the giants' arms and legs: a shaded muscle mass over the joint, tapered bones between,
  // a dark fold inside each bend, a lit ridge down the near side. Light comes from the upper left.
  // fore(x, by, phase, col, near, { reach: [x, y] wrist target | push: dx }) · hind(x, by, phase, col, near, { push: dx })
  function bearLegs(P, g, gy, sh, o = {}) {
    const z = o.size || 1, zl = o.len || z, claw = o.claw || BONE; // z: thickness, zl: bone length
    const er = (x, y, rx, ry, rot, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, 7); g.fill(); };
    const cap = (x1, y1, x2, y2, r1, r2, col) => { const d = Math.hypot(x2 - x1, y2 - y1) || 0.01, nx = -(y2 - y1) / d, ny = (x2 - x1) / d;
      P.e(x1, y1, r1, r1, col); P.e(x2, y2, r2, r2, col); P.p([[x1 + nx * r1, y1 + ny * r1], [x2 + nx * r2, y2 + ny * r2], [x2 - nx * r2, y2 - ny * r2], [x1 - nx * r1, y1 - ny * r1]], col); };
    const seg = (a, b, r1, r2, col, near) => { // shadowed front and underside → base → lit ridge
      cap(a[0], a[1], b[0], b[1], r1, r2, sh(col, -0.3));
      cap(a[0] - 0.55, a[1] - 0.35, b[0] - 0.55, b[1] - 0.35, r1 - 0.65, r2 - 0.55, col);
      if (near) cap(a[0] - r1 * 0.55, a[1] - 0.5, b[0] - r2 * 0.55, b[1] - 0.5, 0.5, 0.42, sh(col, 0.17)); };
    const mass = (x, y, rx, ry, rot, col, hi) => { // a fur-covered muscle: flat fill, plus a curved sheen across its top when hi
      er(x, y, rx, ry, rot, col);
      if (hi) arc(x + 0.2, y + 0.3, rx - 1.1, ry - 1.2, rot, 3.4, 5.0, sh(col, hi), 1.3); };
    const arc = (x, y, rx, ry, rot, t0, t1, col, w = 0.75) => { let px = null, py = null; const cr = Math.cos(rot), sr = Math.sin(rot);
      for (let i = 0; i <= 6; i++) { const t = t0 + (t1 - t0) * i / 6, ex = Math.cos(t) * rx, ey = Math.sin(t) * ry, X = x + ex * cr - ey * sr, Y = y + ex * sr + ey * cr; if (px != null) P.l(px, py, X, Y, w, col); px = X; py = Y; } };
    const fold = (j, a, b, len, col) => { let ux = a[0] + b[0] - 2 * j[0], uy = a[1] + b[1] - 2 * j[1]; const d = Math.hypot(ux, uy) || 1; ux /= d; uy /= d; // a crease inside the bend
      P.l(j[0] + ux * 0.4, j[1] + uy * 0.4, j[0] + ux * len, j[1] + uy * len, 0.8, col); };
    const ik = (a, t, L1, L2, dir) => { const dx = t[0] - a[0], dy = t[1] - a[1], d = Math.max(0.01, Math.min(L1 + L2 - 0.01, Math.hypot(dx, dy)));
      const b = Math.atan2(dy, dx), q = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))); return [a[0] + Math.cos(b - dir * q) * L1, a[1] + Math.sin(b - dir * q) * L1]; };
    const tl = o.talon || 1; // talon length (the owlbear's are long hooked ones)
    const claws = (x, y, a = 0) => { const c = Math.cos(a), s = Math.sin(a);
      for (let i = 0; i < 3; i++) { const u = i * 0.75 * z, v = (i - 1) * 0.5 * z;
        if (tl === 1) { P.l(x + u * c - v * s, y + u * s + v * c, x + (u + 1) * c - (v + 0.9) * s, y + (u + 1) * s + (v + 0.9) * c, 0.6, claw); continue; }
        const m1 = [x + (u + tl * 0.75) * c - (v + 0.35 * tl) * s, y + (u + tl * 0.75) * s + (v + 0.35 * tl) * c], m2 = [x + (u + tl * 1.1) * c - (v + 1.15 * tl) * s, y + (u + tl * 1.1) * s + (v + 1.15 * tl) * c];
        P.l(x + u * c - v * s, y + u * s + v * c, m1[0], m1[1], 0.85, claw); P.l(m1[0], m1[1], m2[0], m2[1], 0.6, claw); } };
    return {
      fore(x, by, p, col, near, opt = {}) {
        const sw = Math.sin(p), lift = opt.reach ? 0 : Math.max(0, Math.cos(p)) * 1.3, dkc = sh(col, -0.45);
        const S = [x - 0.6 * z, by + 1 * z], Lm = (5.7 + 5.3) * zl * 0.97;
        let W = opt.reach || [x + 0.9 + sw * 2.2 + (opt.push || 0), gy - 2 * z - lift];
        if (opt.reach) { const dx = W[0] - S[0], dy = W[1] - S[1], d = Math.hypot(dx, dy); if (d > Lm) W = [S[0] + dx / d * Lm, S[1] + dy / d * Lm]; } // a swipe reaches no further than the arm
        const E = ik(S, W, 5.7 * zl, 5.3 * zl, -1);
        if (opt.reach) { const ol = sh(col, -0.55); cap(S[0], S[1], E[0], E[1], 3.1 * z + 0.7, 2.5 * z + 0.7, ol); cap(E[0], E[1], W[0], W[1], 2.1 * z + 0.7, 1.5 * z + 0.7, ol); } // a contour so a raised paw reads against the body
        seg(S, E, 3.1 * z, 2.5 * z, col, near); // thick upper arm (its top hides under the shoulder)
        if (!opt.bare) mass(x - 1 * z, by - 2.4 * z, 3.8 * z, 5.4 * z, -0.3, col, near ? 0.2 : 0); // scapula + shoulder
        mass(E[0] + 0.3, E[1] - 1.5 * z, 2.2 * z, 2.8 * z, -0.25, col, 0); // triceps swelling over the elbow
        seg(E, W, 2.1 * z, 1.5 * z, col, near); // forearm, narrowing to the wrist
        const pa = opt.reach ? Math.atan2(W[1] - E[1], W[0] - E[0]) * 0.7 : lift * 0.25;
        const pc = opt.reach ? [W[0] + Math.cos(pa) * 1.5 * z, W[1] + Math.sin(pa) * 1.5 * z] : [W[0] + Math.cos(pa) * 1.2 * z, W[1] + 0.9 * z + Math.sin(pa) * 1.2 * z];
        er(pc[0], pc[1], 2.6 * z, 1.35 * z, pa, sh(col, -0.15)); // broad paw
        claws(pc[0] + Math.cos(pa) * 1.6 * z, pc[1] + Math.sin(pa) * 1.6 * z, pa);
        if (near) { if (!opt.bare) arc(x - 1 * z, by - 2.4 * z, 3.8 * z, 5.4 * z, -0.3, 0.7, 2.9, dkc); fold(E, S, W, 1.9 * z, dkc); }
        return { S, E, W };
      },
      hind(x, by, p, col, near, opt = {}) {
        const sw = Math.sin(p), lift = Math.max(0, Math.cos(p)) * 1.2, dkc = sh(col, -0.45);
        const Hp = [x + 0.4 * z, by + 0.8 * z], hk = [x - 1.3 * z + sw * 2.2 + (opt.push || 0), gy - 2.5 * z - lift], Kn = ik(Hp, hk, 5.4 * zl, 5.2 * zl, 1);
        const toe = [hk[0] + 3.9 * z, gy - 1 * z - lift * 0.45];
        seg(Hp, Kn, 3.4 * z, 2.5 * z, col, near); // thigh, knee forward (its top hides under the haunch)
        mass(x - 0.8 * z, by - 0.6 * z, 5 * z, 6 * z, 0.3, col, near ? 0.18 : 0); // haunch
        seg(Kn, hk, 2.3 * z, 1.4 * z, col, near); // shin, back down to the hock
        seg(hk, toe, 1.35 * z, 1.45 * z, sh(col, -0.1), false); // long flat sole
        P.e(hk[0] - 0.4 * z, hk[1] + 0.1, 1.2 * z, 1.1 * z, sh(col, -0.08)); // heel
        claws(toe[0] + 0.5 * z, toe[1] + 0.3, lift * 0.3);
        if (near) { arc(x - 0.8 * z, by - 0.6 * z, 5 * z, 6 * z, 0.3, 0.3, 1.7, dkc); fold(Kn, Hp, hk, 1.9 * z, dkc); fold(hk, Kn, toe, 1.3 * z, dkc); }
        return { Hp, Kn, hk, toe };
      },
    };
  }
  A.bearLegs = bearLegs;
  function bear(pose, tier) {
    const T = tier, s = 1.0 * (1 + (T - 1) * 0.12), k = K * s;
    const [c, g] = A.canvas(Math.ceil(48 * k), Math.ceil(34 * k)), P = A.pen(g); g.scale(k, k);
    const R = A.rng(121 + T * 9), ph = (pose.walk || 0) * Math.PI / 2;
    const rear = pose.atk === 1 ? 1 : 0, lunge = pose.atk === 2 ? 2.5 : 0, gy = 31, by = 18 - Math.abs(Math.cos(ph)) * 0.6 - rear * 2, ox = lunge;
    const fur = '#6a4a30', dk = '#45301e', lt = '#8e6a48', muz = '#a07a58';
    // jointed legs, built like the giants' limbs: a shaded muscle mass over each joint, tapered bones between, creases where they fold.
    // front: scapula mass → thick upper arm → elbow (tucked back) → forearm → narrow wrist → broad clawed paw;
    // hind: haunch → thigh → knee (forward) → shin → hock (back and low: a bear walks on its whole sole) → long flat foot
    const L = bearLegs(P, g, gy, sh), hx = 37 + ox + lunge * 0.3, hy = by - 5 - rear * 1.5;
    const fore = (x, p, col, near) => L.fore(x, by, p, col, near, rear ? { reach: [x + 3.6, gy - 6.6] } : { push: lunge * 0.5 });
    const hind = (x, p, col, near) => L.hind(x, by, p, col, near, { push: -lunge * 0.5 });
    P.e(9 + ox, by - 2, 1.6, 1.4, dk); // stub tail
    hind(13 + ox, ph + Math.PI, dk, false); fore(29 + ox, ph, dk, false);
    P.e(17 + ox, by, 9, 7, fur); P.e(27 + ox, by - 1.6, 9.4, 8, fur); // rump + shoulders
    P.e(26 + ox, by - 7.4, 6, 3, fur); // shoulder hump
    P.e(22 + ox, by + 4.6, 10, 2.6, sh(fur, 0.1)); P.e(22 + ox, by - 6.2, 9, 2, lt);
    strokes(P, R, 22 + ox, by - 1, 12, 6, dk, 26, 1.9);
    strokes(P, R, 23 + ox, by - 5, 9, 2.4, lt, 10, 1.6);
    hind(16 + ox, ph, fur, true);
    P.p([[30 + ox, by - 8], [hx, hy - 3.6], [hx + 1, hy + 3.6], [31 + ox, by + 2]], fur); // neck (behind the near shoulder)
    fore(31 + ox, ph + Math.PI, fur, true);
    if (T >= 2) { P.l(19 + ox, by - 4, 23 + ox, by + 1, 0.9, '#c48080'); P.l(21 + ox, by - 4.4, 25 + ox, by + 0.4, 0.9, '#c48080'); }
    if (T === 2) { P.l(26 + ox, by - 9, 26.5 + ox, by + 6, 1.8, LEATHER); P.e(26.3 + ox, by - 2, 1.3, 1.3, '#c8ccd4'); }
    if (T >= 3) { P.p([[19 + ox, by - 6], [32 + ox, by - 10], [35 + ox, by - 4], [20 + ox, by - 2]], STEEL); P.p([[19 + ox, by - 6], [32 + ox, by - 10], [32.6 + ox, by - 8.8], [19.4 + ox, by - 4.8]], '#e0e6ee');
      for (let i = 0; i < 4; i++) spikes(P, [[22 + i * 3 + ox, by - 7 - i * 0.8, -1.9]], '#e8ecf2', 2.4); }
    // head
    P.e(hx, hy, 5.2, 4.6, fur);
    P.e(hx - 2.4, hy - 4.2, 1.8, 1.7, fur); P.e(hx - 2.3, hy - 4.1, 1, 1, '#2e1e14');
    P.p([[hx + 2, hy - 1.8], [hx + 7.4, hy - 0.4], [hx + 7.4, hy + 2.4], [hx + 2, hy + 3]], muz);
    const open = pose.atk === 2 ? 1 : rear * 0.6;
    if (open) { P.p([[hx + 2, hy + 2], [hx + 7, hy + 2], [hx + 6, hy + 2.6 + open * 3], [hx + 2, hy + 3.4]], '#5a1010'); P.l(hx + 3.4, hy + 2, hx + 3.5, hy + 3, 0.9, BONE); P.l(hx + 5.8, hy + 2, hx + 5.9, hy + 3, 0.9, BONE); }
    P.e(hx + 7.4, hy + 0.2, 1.3, 1.1, '#141010');
    P.e(hx + 2.2, hy - 1.6, 0.9, 0.75, T >= 3 ? '#ffb030' : '#1a0e0a'); P.px(hx + 2.4, hy - 1.9, '#fff');
    P.l(hx + 0.6, hy - 2.7, hx + 3.4, hy - 2.2, 1, dk);
    if (T >= 3) { P.p([[hx - 1.4, hy - 4.4], [hx + 5, hy - 3], [hx + 5, hy - 1.7], [hx - 1.4, hy - 2.4]], STEEL); P.e(hx + 2, hy - 3.3, 0.5, 0.5, GOLD); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    return frame(fin(c, 121 + T + (pose.walk || 0)), 23 * k, gy * k, (gy - hy + 8) * k, (hx + 3) * k, hy * k, 6 * k);
  }
  A.register('beast_bear', (p, t) => bear(p, t));

  // ================================================================ BIPED BEASTS (owlbear, minotaur, werewolf beast, yeti)
  // drawn in canvas pixels (like art.js brute), unit u = h/16
  function biped(pose, tier, o) {
    const T = tier, t2 = T >= 2, t3 = T >= 3;
    const h = Math.round(o.h * K * (1 + (T - 1) * (o.grow || 0.1)) * (o.art ? G.artScale(o.art, T) : 1)), u = h / 16;
    const W = Math.ceil(h * 2.3), H = Math.ceil(h * 1.75);
    const [c, g] = A.canvas(W, H), P = A.pen(g), R = A.rng(o.seed + T * 19);
    const cx = Math.round(W * 0.42), fy = Math.round(h * 1.6);
    const ph = (pose.walk || 0) * Math.PI / 2, sw = Math.sin(ph), bob = Math.abs(Math.cos(ph)) * 0.5 * u;
    const lean = (o.lean || 0) * u + (pose.atk === 2 ? 1.2 * u : pose.atk === 1 ? -0.6 * u : 0);
    const skin = o.fur, sk2 = sh(skin, -0.3), sk3 = sh(skin, 0.18), dark = sh(skin, -0.5);
    const legL = (o.legL || 5.6) * u, hipY = fy - legL - bob, waist = (o.waist || 2.5) * u, shW = (o.shW || 4.6) * u, tTop = hipY - (o.torso || 5.8) * u;
    const leg = (off, col) => {
      if (o.digi) { // digitigrade (wolf / bull): thigh forward, hock back
        const kx = cx + off + 1.3 * u, ky = hipY + legL * 0.45, hx2 = cx + off - 0.6 * u, hy2 = fy - 1.6 * u;
        P.e(cx + off, hipY + 0.9 * u, 2.2 * u, 2.6 * u, col); P.l(cx + off, hipY + 1.2 * u, kx, ky, 2.6 * u, col); P.l(kx, ky, hx2, hy2, 1.9 * u, col); P.l(hx2, hy2, hx2 + 0.8 * u, fy - 0.5 * u, 1.7 * u, col);
        if (o.hoof) P.r(hx2 - 0.4 * u, fy - 1.2 * u, 2.2 * u, 1.2 * u, '#2a1e18'); else P.e(hx2 + 1.2 * u, fy - 0.5 * u, 1.9 * u, 0.9 * u, sh(col, -0.2));
      } else {
        P.e(cx + off, hipY + 1 * u, 2.3 * u, 2.6 * u, col); P.r(cx + off - 1.6 * u, hipY + 1.4 * u, 3.2 * u, legL - 2 * u, col);
        P.e(cx + off + 0.9 * u, fy - 0.7 * u, 2.5 * u, 1.1 * u, sh(col, -0.25));
        for (let i = 0; i < 3; i++) P.px(cx + off + (2 + i * 0.6) * u, fy - 0.6 * u, BONE);
      }
    };
    const AJ = {};
    const arm = (sx, sy, a1, a2, col, front) => {
      const L1 = (o.arm || 3.4) * u, L2 = (o.arm || 3.4) * 0.95 * u;
      const ex = sx + Math.cos(a1) * L1, ey = sy + Math.sin(a1) * L1, hx2 = ex + Math.cos(a2) * L2, hy2 = ey + Math.sin(a2) * L2;
      P.l(sx, sy, ex, ey, 2.8 * u, col); P.l(ex, ey, hx2, hy2, 2.4 * u, col);
      if (front) { P.e(sx + (ex - sx) * 0.5, sy + (ey - sy) * 0.5 - 0.4 * u, 1 * u, 0.7 * u, sk3); strokes(P, R, (sx + ex) / 2, (sy + ey) / 2, 1.2 * u, 1.2 * u, sk2, 3, 0.9 * u, Math.max(1, 0.4 * u)); }
      if (o.bracer && t2) P.l(ex + (hx2 - ex) * 0.5, ey + (hy2 - ey) * 0.5, ex + (hx2 - ex) * 0.85, ey + (hy2 - ey) * 0.85, 2.7 * u, t3 ? STEEL : LEATHER);
      P.e(hx2, hy2, 1.7 * u, 1.6 * u, col); AJ[front ? 'F' : 'B'] = [sx, sy, ex, ey, hx2, hy2]; // (for the ragdoll's joints)
      if (o.claws) for (let i = 0; i < 3; i++) P.l(hx2 + 0.6 * u, hy2 + (i - 1) * 0.6 * u, hx2 + 1.9 * u, hy2 + (i - 1) * 0.7 * u + 0.6 * u, Math.max(1, 0.4 * u), BONE);
      return [hx2, hy2];
    };
    if (o.tail) o.tail(P, cx, hipY, u, ph);
    // back leg + back arm
    leg(-1.8 * u - sw * 1.3 * u, sk2);
    P.e(cx + lean - shW * 0.88, tTop + 1.6 * u, 1.8 * u, 1.7 * u, sk2); // far shoulder, behind the chest
    const backArm = arm(cx + lean - shW * 0.8, tTop + 1.6 * u, 1.7 - sw * 0.25, 1.55 - sw * 0.2, sk2, false);
    if (o.weapon2 && t3 && !pose.unarmed) o.weapon2(P, backArm[0], backArm[1], u, pose, T, true); // (put by: thrown away, or a tree club in hand)
    leg(1.8 * u + sw * 1.3 * u, skin);
    // torso: V shape with chest / belly shading and fur
    P.p([[cx + lean - shW, tTop + 1.2 * u], [cx + lean + shW, tTop + 1.2 * u], [cx + waist, hipY], [cx - waist, hipY]], skin);
    P.e(cx + lean, tTop + 2.6 * u, shW * 0.95, 2.8 * u, skin);
    P.e(cx, hipY - 1.4 * u, waist * 1.1, 1.9 * u, skin);
    if (o.chest) P.e(cx + lean * 0.7 + 0.8 * u, tTop + 4 * u, shW * 0.55, 3 * u, o.chest);
    P.e(cx + lean - shW * 0.35, tTop + 2.3 * u, shW * 0.42, 1.4 * u, sk3); P.e(cx + lean + shW * 0.4, tTop + 2.3 * u, shW * 0.42, 1.4 * u, sk3);
    if (o.abs) for (let kk = 0; kk < 3; kk++) P.r(cx - 1.5 * u + lean * 0.5, tTop + (4.8 + kk * 1.1) * u, 3 * u, Math.max(1, 0.3 * u), sk2);
    strokes(P, R, cx + lean * 0.6, tTop + 3.6 * u, shW * 0.9, 3.4 * u, sk2, o.furN || 14, 1.2 * u, Math.max(1, 0.45 * u));
    if (o.feathers) for (let i = 0; i < 10; i++) { const fx = cx + lean + (R() - 0.3) * shW * 1.4, fy2 = tTop + 1.4 * u + R() * 3.4 * u; P.p([[fx - 0.7 * u, fy2], [fx + 0.7 * u, fy2], [fx, fy2 + 1.3 * u]], i % 2 ? o.feathers : sh(o.feathers, -0.25)); }
    if (o.scars && t2) { P.l(cx + lean - shW * 0.3, tTop + 2 * u, cx + lean + shW * 0.1, tTop + 4.6 * u, Math.max(1, 0.4 * u), '#d48c8c'); P.l(cx + lean, tTop + 2.4 * u, cx + lean + shW * 0.4, tTop + 4.4 * u, Math.max(1, 0.4 * u), '#d48c8c'); }
    if (o.gear) o.gear(P, cx + lean, tTop, hipY, shW, waist, u, T);
    // loin / belt
    if (o.loin) { const lc = o.loin; P.p([[cx - waist * 1.15, hipY - 0.6 * u], [cx + waist * 1.15, hipY - 0.6 * u], [cx + waist, hipY + 2.3 * u], [cx + waist * 0.4, hipY + 1.6 * u], [cx, hipY + 2.6 * u], [cx - waist * 0.5, hipY + 1.6 * u], [cx - waist, hipY + 2.3 * u]], lc);
      P.r(cx - waist * 1.15, hipY - 0.9 * u, waist * 2.3, Math.max(1, 0.6 * u), t3 ? STEEL : t2 ? LEATHER_D : sh(lc, -0.3)); }
    // head
    const hx = cx + lean + (o.headX || 1.2) * u, hy = tTop - (o.headUp || 0.4) * u;
    const face = o.head(P, hx, hy, u, pose, T, R);
    // near shoulder + front arm (the far shoulder is drawn with the back arm, behind the torso)
    P.e(cx + lean + shW * 0.9, tTop + 1.6 * u, 1.9 * u, 1.8 * u, skin);
    if (o.pauldron) o.pauldron(P, cx + lean + shW * 0.9, tTop + 1.2 * u, u, T);
    const [a1, a2] = pose.atk === 1 ? (o.windup || [-2.2, -2.8]) : pose.atk === 2 ? (o.strike || [0.55, 0.85]) : [1.25 + sw * 0.2, 1.1 + sw * 0.25];
    const [hx2, hy2] = arm(cx + lean + shW * 0.9, tTop + 1.7 * u, a1, a2, skin, true);
    if (o.weapon && !pose.unarmed) o.weapon(P, hx2, hy2, u, pose, T, false);
    const F = frame(fin(c, o.seed + T * 5 + (pose.walk || 0) + (pose.atk || 0) * 3, o.noise || 0.13), cx, fy, h, face.x, face.y, face.r);
    // where the body bends, for the ragdoll (js/ragdoll.js): relative to the feet anchor
    const rl = (x, y) => [x - cx, y - fy], legJ = (off) => o.digi ? [rl(cx + off, hipY + 0.9 * u), rl(cx + off + 1.3 * u, hipY + legL * 0.45), rl(cx + off - 0.6 * u, fy - 1.6 * u)]
      : [rl(cx + off, hipY + 0.9 * u), rl(cx + off, hipY + legL * 0.52), rl(cx + off + 0.5 * u, fy - 0.8 * u)];
    const [hB, kB, fB] = legJ(-1.8 * u - sw * 1.3 * u), [hF, kF, fF] = legJ(1.8 * u + sw * 1.3 * u), aF = AJ.F, aB = AJ.B;
    F.joints = { neck: rl(cx + lean + 0.55 * (o.headX || 1.2) * u, tTop + 0.7 * u), pelvis: rl(cx, hipY), head: rl(hx, hy), hr: 2.5 * u, tw: (shW + waist) * 0.5, aw: 1.3 * u, lw: (o.digi ? 1.3 : 1.6) * u,
      shF: aF ? rl(aF[0], aF[1]) : null, elF: aF ? rl(aF[2], aF[3]) : null, haF: aF ? rl(aF[4], aF[5]) : null, shB: aB ? rl(aB[0], aB[1]) : null, elB: aB ? rl(aB[2], aB[3]) : null, haB: aB ? rl(aB[4], aB[5]) : null,
      hipF: hF, knF: kF, ftF: fF, hipB: hB, knB: kB, ftB: fB };
    return F;
  }
  // ---- owlbear head: feathered disc, big round eye, hooked beak
  const owlHead = (P, hx, hy, u, pose, T) => {
    const hr = 2.5 * u, fe = '#c8b890', disc = '#ece0c0';
    P.p([[hx - hr * 0.9, hy - hr * 0.5], [hx - hr * 1.2, hy - hr * 1.9], [hx - hr * 0.2, hy - hr * 0.8]], '#8a6a48'); // feather tuft
    P.e(hx, hy, hr * 1.1, hr, '#8a6a48');
    P.e(hx + hr * 0.35, hy + hr * 0.05, hr * 0.8, hr * 0.85, disc);
    P.e(hx + hr * 0.35, hy - hr * 0.15, hr * 0.42, hr * 0.42, T >= 3 ? '#ffb020' : '#f0c020'); P.e(hx + hr * 0.42, hy - hr * 0.15, hr * 0.2, hr * 0.24, '#140c08'); P.px(hx + hr * 0.5, hy - hr * 0.32, '#fff');
    if (T >= 3) P.e(hx + hr * 0.35, hy - hr * 0.15, hr * 0.55, hr * 0.55, 'rgba(255,170,40,0.35)');
    // the beak, shut: a short lower mandible tucked under a hooked upper one that curls down to a sharp point
    const B = (x, y) => [hx + hr * x, hy + hr * y];
    P.p([B(0.6, 0.62), B(0.98, 0.78), B(0.66, 0.92)], '#8a5a14'); // lower mandible, in shadow
    P.p([B(0.52, 0.12), B(0.82, 0.08), B(1.12, 0.3), B(1.3, 0.6), B(1.22, 0.98), B(1.08, 0.7), B(0.84, 0.66), B(0.56, 0.74)], '#3a2408'); // outline
    P.p([B(0.6, 0.18), B(0.82, 0.15), B(1.06, 0.34), B(1.2, 0.6), B(1.16, 0.84), B(1.04, 0.66), B(0.84, 0.6), B(0.62, 0.66)], '#e2a628');
    P.p([B(0.64, 0.22), B(0.84, 0.2), B(1.02, 0.36), B(0.8, 0.36)], '#ffd870'); // lit ridge along the top
    P.p([B(1.1, 0.62), B(1.16, 0.82), B(1.04, 0.68)], '#b07818'); // the hook's underside
    P.l(hx + hr * 0.66, hy + hr * 0.7, hx + hr * 1.0, hy + hr * 0.68, Math.max(0.5, 0.22 * u), '#3a2408'); // the gape line, closed
    P.l(hx - hr * 0.6, hy + hr * 0.6, hx + hr * 0.2, hy + hr * 0.9, Math.max(1, 0.4 * u), fe);
    if (T >= 3) { P.p([[hx - hr * 0.8, hy - hr * 0.7], [hx + hr * 0.6, hy - hr * 0.95], [hx + hr * 0.7, hy - hr * 0.55], [hx - hr * 0.7, hy - hr * 0.3]], STEEL); P.e(hx, hy - hr * 0.7, 0.4 * u, 0.4 * u, GOLD); }
    return { x: hx + hr * 0.4, y: hy, r: hr * 1.1 };
  };
  // ---- bull head: long muzzle, curved horns, nose ring at T2
  const bullHead = (P, hx, hy, u, pose, T) => {
    const hr = 2.6 * u, fur = '#5a3a26', mz = '#7a5a46';
    const hornC = T >= 3 ? '#f4ecd8' : '#d8ccb0', hl = T >= 2 ? 1.25 : 1;
    // far horn: a darker crescent just behind the near one (out, then curving forward and up)
    P.l(hx - hr * 0.3, hy - hr * 0.7, hx - hr * 0.95 * hl, hy - hr * 1.0 * hl, 1.3 * u, sh(hornC, -0.25)); P.l(hx - hr * 0.95 * hl, hy - hr * 1.0 * hl, hx - hr * 0.45 * hl, hy - hr * 1.65 * hl, 0.9 * u, sh(hornC, -0.25));
    P.e(hx, hy, hr * 1.05, hr * 1.05, fur);
    P.p([[hx + hr * 0.3, hy - hr * 0.5], [hx + hr * 2.1, hy + hr * 0.1], [hx + hr * 2, hy + hr * 1.1], [hx + hr * 0.3, hy + hr * 0.9]], mz);
    P.e(hx + hr * 1.95, hy + hr * 0.6, hr * 0.5, hr * 0.55, '#8a6a58'); P.px(hx + hr * 2.1, hy + hr * 0.5, '#1a0e0a');
    if (T >= 2) { const g2 = T >= 3 ? GOLD : '#c8ccd4'; P.l(hx + hr * 2.05, hy + hr * 0.9, hx + hr * 2.05, hy + hr * 1.35, Math.max(1, 0.4 * u), g2); P.l(hx + hr * 1.75, hy + hr * 1.3, hx + hr * 2.3, hy + hr * 1.3, Math.max(1, 0.4 * u), g2); }
    // horn: base up, curving forward
    P.l(hx + hr * 0.15, hy - hr * 0.7, hx - hr * 0.45 * hl, hy - hr * 1.05 * hl, 1.6 * u, hornC);
    P.l(hx - hr * 0.45 * hl, hy - hr * 1.05 * hl, hx + hr * 0.1 * hl, hy - hr * 1.6 * hl, 1.2 * u, hornC);
    P.l(hx + hr * 0.1 * hl, hy - hr * 1.6 * hl, hx + hr * 0.75 * hl, hy - hr * 1.85 * hl, 0.8 * u, sh(hornC, 0.15)); // tip curls forward
    if (T >= 3) P.l(hx + hr * 0.15, hy - hr * 0.75, hx, hy - hr * 1.05, 1.5 * u, GOLD);
    P.e(hx - hr * 0.7, hy - hr * 0.1, hr * 0.45, hr * 0.25, sh(fur, -0.2)); // ear
    const eyeC = T >= 3 ? '#ff4020' : '#1a0e0a';
    P.e(hx + hr * 0.5, hy - hr * 0.25, 0.6 * u, 0.5 * u, eyeC); P.px(hx + hr * 0.55, hy - hr * 0.35, '#fff');
    P.l(hx + hr * 0.1, hy - hr * 0.55, hx + hr * 0.85, hy - hr * 0.4, Math.max(1, 0.5 * u), '#2a1a10');
    if (pose.atk === 2) P.p([[hx + hr * 1.1, hy + hr * 1], [hx + hr * 1.9, hy + hr * 1.1], [hx + hr * 1.5, hy + hr * 1.6]], '#5a1010');
    return { x: hx + hr * 0.9, y: hy + hr * 0.2, r: hr * 1.3 };
  };
  // ---- werewolf head: snarling wolf with pointed ears
  const wolfHead = (P, hx, hy, u, pose, T) => {
    const hr = 2.5 * u, fur = T >= 3 ? '#5a524c' : '#706860', dk = sh(fur, -0.35), lt = sh(fur, 0.25);
    P.p([[hx - hr * 0.9, hy - hr * 0.4], [hx - hr * 0.8, hy - hr * 2], [hx - hr * 0.1, hy - hr * 0.8]], dk);
    P.e(hx, hy, hr * 1.1, hr, fur);
    const open = pose.atk ? (pose.atk === 2 ? 1 : 0.4) : 0.15;
    P.p([[hx + hr * 0.4, hy - hr * 0.6], [hx + hr * 2.1, hy - hr * 0.1], [hx + hr * 2.1, hy + hr * 0.4], [hx + hr * 0.4, hy + hr * 0.5]], fur);
    P.p([[hx + hr * 0.5, hy - hr * 0.35], [hx + hr * 2, hy - hr * 0.1], [hx + hr * 1.9, hy + hr * 0.05], [hx + hr * 0.5, hy]], lt);
    P.p([[hx + hr * 0.3, hy + hr * 0.5], [hx + hr * 1.8, hy + hr * (0.5 + open * 0.8)], [hx + hr * 1.6, hy + hr * (0.8 + open * 0.8)], [hx + hr * 0.2, hy + hr * 0.9]], dk);
    if (open > 0.3) { P.p([[hx + hr * 0.6, hy + hr * 0.45], [hx + hr * 1.95, hy + hr * 0.35], [hx + hr * 1.7, hy + hr * (0.5 + open * 0.7)]], '#5a1010');
      for (let i = 0; i < 3; i++) P.l(hx + hr * (0.9 + i * 0.35), hy + hr * 0.38, hx + hr * (0.92 + i * 0.35), hy + hr * 0.62, Math.max(1, 0.4 * u), BONE); }
    P.e(hx + hr * 2.1, hy + hr * 0.05, 0.6 * u, 0.5 * u, '#141010');
    const eyeC = T >= 3 ? '#ff3020' : '#ffd030';
    if (T >= 3) P.e(hx + hr * 0.6, hy - hr * 0.35, 0.9 * u, 0.6 * u, 'rgba(255,60,30,0.5)');
    P.e(hx + hr * 0.6, hy - hr * 0.35, 0.55 * u, 0.4 * u, eyeC);
    P.l(hx + hr * 0.1, hy - hr * 0.7, hx + hr * 1, hy - hr * 0.5, Math.max(1, 0.5 * u), dk);
    P.p([[hx - hr * 0.5, hy - hr * 0.5], [hx - hr * 0.2, hy - hr * 2.1], [hx + hr * 0.4, hy - hr * 0.7]], fur);
    P.p([[hx - hr * 0.3, hy - hr * 0.7], [hx - hr * 0.15, hy - hr * 1.6], [hx + hr * 0.2, hy - hr * 0.8]], '#6a4444');
    return { x: hx + hr * 0.9, y: hy, r: hr * 1.2 };
  };
  // ---- yeti head: white shag, blue face, fangs, horns at T3
  const yetiHead = (P, hx, hy, u, pose, T) => {
    const hr = 2.4 * u, face = '#7a96b0';
    if (T >= 3) { P.l(hx - hr * 0.5, hy - hr * 0.7, hx - hr * 1.4, hy - hr * 1.9, 1.2 * u, '#cfe6f4'); P.l(hx + hr * 0.3, hy - hr * 0.8, hx + hr * 0.2, hy - hr * 2.1, 1.1 * u, '#e8f6ff'); }
    P.e(hx, hy, hr * 1.15, hr * 1.05, '#e8eef4');
    P.e(hx + hr * 0.45, hy + hr * 0.1, hr * 0.7, hr * 0.65, face);
    for (let i = 0; i < 5; i++) P.l(hx - hr * 0.6 + i * hr * 0.35, hy - hr * 0.9, hx - hr * 0.8 + i * hr * 0.35, hy - hr * 0.4, Math.max(1, 0.5 * u), '#ffffff');
    const eyeC = T >= 3 ? '#6ae8ff' : '#1a2a3a';
    P.e(hx + hr * 0.55, hy - hr * 0.2, 0.55 * u, 0.45 * u, eyeC); if (T >= 3) P.px(hx + hr * 0.6, hy - hr * 0.28, '#e8fcff');
    P.l(hx + hr * 0.1, hy - hr * 0.5, hx + hr * 0.9, hy - hr * 0.45, Math.max(1, 0.5 * u), '#4a5a6a');
    const open = pose.atk === 2 ? 1 : 0.2;
    P.p([[hx + hr * 0.15, hy + hr * 0.35], [hx + hr * 1.05, hy + hr * 0.35], [hx + hr * 0.95, hy + hr * (0.5 + open * 0.5)], [hx + hr * 0.25, hy + hr * (0.5 + open * 0.5)]], '#3a1a2a');
    P.l(hx + hr * 0.3, hy + hr * 0.35, hx + hr * 0.3, hy + hr * 0.7, Math.max(1, 0.45 * u), BONE); P.l(hx + hr * 0.9, hy + hr * 0.35, hx + hr * 0.9, hy + hr * 0.7, Math.max(1, 0.45 * u), BONE);
    return { x: hx + hr * 0.45, y: hy, r: hr * 1.15 };
  };
  // ---- weapons
  const axeW = (P, x, y, u, pose, T, back) => { // minotaur: club → bearded axe → great labrys
    const a = pose.atk === 1 ? -2.3 : pose.atk === 2 ? (T >= 3 ? 0.12 : 0.25) : -0.9 + (back ? 0.5 : 0), dx = Math.cos(a), dy = Math.sin(a); // the chop ends with the blade at the ground, not in it
    const L = (T >= 3 ? 11 : T >= 2 ? 9.5 : 8) * u;
    P.l(x - dx * 1.5 * u, y - dy * 1.5 * u, x + dx * L, y + dy * L, 1.1 * u, '#5a3a22');
    const tx = x + dx * L * 0.85, ty = y + dy * L * 0.85, nx = -dy, ny = dx;
    if (T === 1) { P.e(x + dx * L, y + dy * L, 1.8 * u, 1.8 * u, '#6b4a2e'); for (let i = 0; i < 3; i++) P.px(x + dx * (L - u) + nx * (i - 1) * u, y + dy * (L - u) + ny * (i - 1) * u, BONE); return; }
    const blade = T >= 3 ? '#e4eaf2' : '#b8bcc4';
    P.p([[tx - dx * 1.8 * u, ty - dy * 1.8 * u], [tx + nx * 3.4 * u - dx * 2.6 * u, ty + ny * 3.4 * u - dy * 2.6 * u], [tx + nx * 3.6 * u + dx * 2.2 * u, ty + ny * 3.6 * u + dy * 2.2 * u], [tx + dx * 1.8 * u, ty + dy * 1.8 * u]], blade);
    if (T >= 3) { P.p([[tx - dx * 1.8 * u, ty - dy * 1.8 * u], [tx - nx * 3.4 * u - dx * 2.6 * u, ty - ny * 3.4 * u - dy * 2.6 * u], [tx - nx * 3.6 * u + dx * 2.2 * u, ty - ny * 3.6 * u + dy * 2.2 * u], [tx + dx * 1.8 * u, ty + dy * 1.8 * u]], blade);
      P.l(tx + nx * 2.4 * u, ty + ny * 2.4 * u, tx - nx * 2.4 * u, ty - ny * 2.4 * u, Math.max(1, 0.5 * u), '#ff7a2a'); P.e(tx, ty, 0.8 * u, 0.8 * u, GOLD); }
  };
  const iceClub = (P, x, y, u, pose, T) => { if (T < 2) return; const a = pose.atk === 1 ? -2.3 : pose.atk === 2 ? 0.4 : -0.8, dx = Math.cos(a), dy = Math.sin(a), L = (T >= 3 ? 10 : 8) * u;
    P.l(x, y, x + dx * L, y + dy * L, 1.6 * u, T >= 3 ? '#bfe6f8' : '#7a5a3a'); P.e(x + dx * L, y + dy * L, 2.4 * u, 2.2 * u, T >= 3 ? '#e4f8ff' : '#8a6a4a');
    if (T >= 3) for (let i = 0; i < 4; i++) { const an = a + i * 1.57; P.p([[x + dx * L, y + dy * L], [x + dx * L + Math.cos(an) * 3.4 * u, y + dy * L + Math.sin(an) * 3.4 * u], [x + dx * L + Math.cos(an + 0.4) * 1.6 * u, y + dy * L + Math.sin(an + 0.4) * 1.6 * u]], '#9fe0ff'); } };
  // ---- gear per beast
  const studded = (P, x, tTop, hipY, shW, waist, u, T) => { if (T < 2) return; // T2 studded leather, T3 steel cuirass
    const col = T >= 3 ? STEEL : LEATHER;
    P.p([[x - shW * 0.75, tTop + 1.6 * u], [x + shW * 0.8, tTop + 1.6 * u], [x + waist * 1.05, hipY - 0.6 * u], [x - waist * 1.05, hipY - 0.6 * u]], col);
    if (T >= 3) { P.p([[x - shW * 0.75, tTop + 1.6 * u], [x + shW * 0.8, tTop + 1.6 * u], [x + shW * 0.7, tTop + 2.4 * u], [x - shW * 0.65, tTop + 2.4 * u]], '#e4eaf2'); P.l(x + 0.4 * u, tTop + 2 * u, x + 0.2 * u, hipY - 0.8 * u, Math.max(1, 0.4 * u), STEEL_D); P.e(x + 0.3 * u, tTop + 3.4 * u, 0.7 * u, 0.7 * u, GOLD); }
    else for (let i = 0; i < 8; i++) P.px(x - shW * 0.5 + (i % 4) * shW * 0.4, tTop + 2.6 * u + ((i / 4) | 0) * 2 * u, '#d8dce4');
  };
  const pauld = (P, x, y, u, T) => { if (T < 2) return; P.e(x, y, 2.2 * u, 1.3 * u, T >= 3 ? STEEL : LEATHER); if (T >= 3) spikes(P, [[x - 0.8 * u, y - 0.8 * u, -1.9], [x + 0.6 * u, y - 0.9 * u, -1.3]], '#e8ecf2', 2.2 * u); else P.px(x, y - 0.3 * u, '#d8dce4'); };
  const bullTail = (P, cx, hipY, u, ph) => { P.l(cx - 2.4 * u, hipY, cx - 5 * u, hipY + 3 * u + Math.sin(ph) * u, Math.max(1, 0.5 * u), '#3a2418'); P.e(cx - 5 * u, hipY + 3.4 * u + Math.sin(ph) * u, 0.7 * u, 0.9 * u, '#2a1810'); };
  const wolfTail = (P, cx, hipY, u, ph) => { for (let i = 0; i < 5; i++) { const t = i / 4; P.e(cx - 2.6 * u - t * 3 * u, hipY + 0.6 * u + t * 2.6 * u + Math.sin(ph) * t * u, (1.3 - t * 0.5) * u, (1 - t * 0.3) * u, i % 2 ? '#5e554c' : '#4a423c'); } };
  const icyShoulders = (P, x, tTop, hipY, shW, waist, u, T) => {
    if (T >= 2) for (let i = 0; i < 6; i++) P.e(x - shW * 0.55 + i * shW * 0.22, tTop + 1.7 * u, 0.5 * u, 0.65 * u, BONE); // bone necklace
    if (T >= 3) for (let i = 0; i < 4; i++) P.p([[x + shW * 0.3 + i * u, tTop + 0.8 * u], [x + shW * 0.5 + i * u, tTop - 2.4 * u - (i % 2) * u], [x + shW * 0.7 + i * u, tTop + 0.8 * u]], i % 2 ? '#bfeaff' : '#e8f8ff');
  };
  // ---- owlbear: a bear on all fours with an owl's head and feathered forequarters; it rears onto its hind legs to strike.
  // Built on the brown bear's jointed legs (G.Art.bearLegs: muscle masses over each joint, tapered bones, creases in the
  // bends) and drawn about 12% bigger than the bear. Base attack: rears up tall with both paws over its head, then slams
  // them down in front; 'claw' variant: half-rears and rakes one paw across. The body pitches about the hips.
  function owlbear(pose, tier) {
    const T = tier, s = 1.07 * (1 + (T - 1) * 0.12), k = K * s;
    const gy = 49, [c, g] = A.canvas(Math.ceil(58 * k), Math.ceil(52 * k)), P = A.pen(g); g.scale(k, k);
    const R = A.rng(141 + T * 9), ph = (pose.walk || 0) * Math.PI / 2, atk = pose.atk || 0, claw = pose.atkVar === 'claw';
    const fur = '#7a5a3c', dk = sh(fur, -0.28), lt = sh(fur, 0.2), chest = '#ac8c5e', fea = '#d2b484', feaD = sh(fea, -0.32), feaL = sh(fea, 0.2);
    // body pitch about the hips (rad, + = front up)
    const a = !atk ? 0 : claw ? (atk === 1 ? 0.8 : 0.42) : (atk === 1 ? 1.08 : -0.12);
    const ox = atk === 2 ? (claw ? 2 : 4) : atk === 1 ? -1 : 0, by = gy - 13 - (atk ? 0 : Math.abs(Math.cos(ph)) * 0.6);
    const hx0 = 17 + ox, hy0 = by - (a > 0 ? a * 2.6 : a * 3); // the hip pivot (rises as it stands)
    const ca = Math.cos(-a), sa = Math.sin(-a), W2 = (lx, ly) => [hx0 + lx * ca - ly * sa, hy0 + lx * sa + ly * ca];
    const L = bearLegs(P, g, gy, sh, { size: 1.06, claw: '#efe6d0', talon: 1.6 });
    // feathers laid along a limb from the shoulder to the elbow (the near one), so the plumage runs down the forelegs
    const quill = (x, y, ang, len, col) => P.p([[x - Math.sin(ang) * 0.9, y + Math.cos(ang) * 0.9], [x + Math.sin(ang) * 0.9, y - Math.cos(ang) * 0.9], [x + Math.cos(ang) * len, y + Math.sin(ang) * len]], col);
    const feathers = (r) => { const ang = Math.atan2(r.E[1] - r.S[1], r.E[0] - r.S[0]);
      for (let i = 0; i < 5; i++) { const t = 0.05 + i * 0.2, x = r.S[0] + (r.E[0] - r.S[0]) * t, y = r.S[1] + (r.E[1] - r.S[1]) * t; quill(x + 0.6, y - 0.4, ang + 0.35, 2.6, i % 2 ? fea : feaD); }
      quill(r.E[0] + 0.3, r.E[1] - 0.6, ang + 0.5, 2.2, feaL); };
    // front limbs: walking, or a wrist target while striking (world coords; -y is up)
    const [sNx, sNy] = W2(14, 0), [sFx, sFy] = W2(12, -0.6);
    const reach = (x, y, near) => {
      if (!atk) return null;
      if (claw) return atk === 1 ? (near ? [x - 2.5, y - 10.5] : [x + 2.5, y - 7]) : (near ? [x + 9.5, y + 5.5] : [x + 7.5, y + 7]);
      return atk === 1 ? (near ? [x + 2.2, y - 10.8] : [x + 4.2, y - 9.8]) : [x + (near ? 8.6 : 7.2), gy - 2.4];
    };
    const fore = (x, y, p, col, near) => { const t = reach(x, y, near); return L.fore(x, y, p, col, near, t ? { reach: t } : {}); };
    const hind = (lx, p, col, near) => { const [x, y] = W2(lx, 0); return L.hind(x, y, atk ? 0 : p, col, near, { push: atk ? (a > 0.6 ? -1.6 : -0.8) : 0 }); };
    // ---- back layer: tail tuft, far legs
    { const [tx, ty] = W2(-9.6, -1.5); P.e(tx, ty, 2.2, 1.7, dk); quill(tx - 0.8, ty - 0.6, Math.PI + 0.5 + Math.sin(ph) * 0.15, 3.2, feaD); quill(tx - 0.6, ty + 0.2, Math.PI + 0.15, 2.6, fea); }
    hind(-4, ph + Math.PI, dk, false);
    fore(sFx, sFy, ph, dk, false);
    // ---- body (pitched about the hips)
    g.save(); g.translate(hx0, hy0); g.rotate(-a);
    P.e(0, 0, 9.6, 7.4, fur); P.e(10.4, -1.6, 10, 8.4, fur); P.e(9.4, -7.6, 6.4, 3.2, fur); // rump, shoulders, hump
    P.e(5, 4.8, 10.6, 2.7, sh(fur, 0.08)); P.e(5, -6.4, 9.4, 2, lt);
    strokes(P, R, 4, -1, 12, 6, dk, 26, 1.9); strokes(P, R, 5, -5.2, 9, 2.4, lt, 10, 1.6);
    // the plumage: the shoulders and chest are feathered, shading back into fur along a ragged edge
    P.e(15.5, -0.5, 5.8, 8, chest);
    for (let i = 0; i < 22; i++) { const fx = 10.5 + R() * 10, fy = -8 + R() * 15, gx = Math.max(0, 13 - fx) / 3; if (R() < gx) continue; P.p([[fx - 1.1, fy], [fx + 1.1, fy], [fx + 0.4, fy + 2.1]], i % 3 === 0 ? feaL : i % 2 ? fea : feaD); }
    for (let i = 0; i < 6; i++) { const fx = 11 + i * 1.6, fy = -9.2 + Math.abs(i - 2.5) * 0.5; P.p([[fx - 1.2, fy], [fx + 1.2, fy], [fx + 0.2, fy + 2.4]], i % 2 ? fea : feaD); } // ruff along the hump
    if (T >= 2) { P.l(0, -4.5, 4, 1.5, 0.9, '#d48c8c'); P.l(2.4, -5, 6.4, 0.6, 0.9, '#d48c8c'); } // scars
    if (T === 2) { // studded leather harness
      P.l(10, -9.6, 11, 7.6, 2, LEATHER); P.l(-7, -1.5, 13, -2.4, 1.7, LEATHER);
      for (let i = 0; i < 5; i++) P.px(10.2 + i * 0.2, -7 + i * 3, '#d8dce4'); for (let i = 0; i < 5; i++) P.px(-4 + i * 3.6, -2.4, '#d8dce4');
    }
    if (T >= 3) { // steel back plate with spikes
      P.p([[-1, -6.5], [14, -10.5], [17, -4.4], [0, -2.6]], STEEL); P.p([[-1, -6.5], [14, -10.5], [14.6, -9.3], [-0.6, -5.3]], '#e0e6ee');
      for (let i = 0; i < 4; i++) spikes(P, [[2.4 + i * 3.4, -7.4 - i * 0.9, -1.75]], '#e8ecf2', 2.6);
      P.e(6.6, -4.7, 0.7, 0.7, GOLD);
    }
    // neck up to the head, feathered
    P.p([[13, -8.6], [20, -10.6], [22, -1.4], [16, 4]], chest);
    for (let i = 0; i < 7; i++) { const fx = 15.5 + i * 0.9, fy = -6.5 + (i % 3) * 3; P.p([[fx - 1, fy], [fx + 1, fy], [fx + 0.6, fy + 2.2]], i % 2 ? fea : feaD); }
    g.restore();
    // ---- near legs
    hind(-1, ph, fur, true);
    // the head stays upright whatever the body does; raised paws go behind it, striking paws come down in front
    const [hhx, hhy] = W2(20.4, -5.4), hX = hhx + (atk === 2 && !claw ? 1 : 0), hY = hhy + (atk === 2 && !claw ? 1.2 : 0);
    let face;
    const nearFore = () => { const r = fore(sNx, sNy, ph + Math.PI, fur, true); feathers(r);
      if (T >= 3) { const px = r.S[0] - 1.2, py = r.S[1] - 6.6; P.e(px, py, 3.8, 2.3, sh(STEEL, -0.3)); P.e(px - 0.2, py - 0.3, 3.4, 1.9, STEEL); P.e(px - 0.7, py - 1, 2.2, 0.7, '#e0e6ee'); spikes(P, [[px - 1.4, py - 1.6, -1.9], [px + 1, py - 1.8, -1.3]], '#e8ecf2', 2.4); } };
    if (atk === 1) { nearFore(); face = owlHead(P, hX, hY, 2.15, pose, T); }
    else { face = owlHead(P, hX, hY, 2.15, pose, T); nearFore(); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    return frame(fin(c, 141 + T * 5 + (pose.walk || 0) + atk * 3 + (claw ? 11 : 0)), 24 * k, gy * k, (gy - W2(20.4, -5.4)[1] + 8.5) * k, face.x * k, face.y * k, face.r * k);
  }
  A.register('beast_owlbear', (p, t) => owlbear(p, t), { atkVars: ['claw'] });
  A.register('beast_minotaur', (p, t) => biped(p, t, { h: 25, fur: '#6a4430', chest: '#86604a', seed: 161, lean: 0.5, digi: true, hoof: true, legL: 7.2, shW: 4.2, waist: 2.2, torso: 6, arm: 3.9, headX: 1.6, headUp: 0.8, head: bullHead, abs: true, gear: studded, pauldron: pauld, loin: '#4a3020', tail: bullTail, weapon: axeW, weapon2: axeW, bracer: true, furN: 8, scars: true }));
  A.register('beast_werewolf_b', (p, t) => biped(p, t, { h: 24, grow: 0.14, fur: t >= 3 ? '#5a524c' : '#706860', chest: '#a89e92', seed: 181, lean: 1.8, digi: true, head: wolfHead, claws: true, abs: true, tail: wolfTail, loin: t >= 2 ? '#3a3a5a' : null, scars: true, bracer: true, legL: 7.4, shW: 4, waist: 2, torso: 6, arm: 4.3, headX: 2, headUp: 0.6, furN: 22, strike: [0.45, 0.8] }));
  A.register('beast_yeti', (p, t) => biped(p, t, { art: 'beast_yeti', h: 32, fur: '#dde6ee', chest: '#f4f8fc', seed: 201, lean: 0.8, head: yetiHead, claws: true, gear: icyShoulders, weapon: iceClub, arm: 4.4, shW: 5.2, waist: 3.2, legL: 6, torso: 6.4, furN: 22, noise: 0.1 }));

  // ================================================================ HUMANOIDS (werewolf human form, vampire)
  function figure(pose, tier, o) {
    const T = tier, h = Math.round(o.h * K), u = h / 16;
    const W = Math.ceil(h * 2.4), H = Math.ceil(h * 1.9);
    const [c, g] = A.canvas(W, H), P = A.pen(g), R = A.rng(o.seed + T * 7);
    const cx = W / 2, fy = Math.round(h * 1.75), ph = (pose.walk || 0) * Math.PI / 2, sw = Math.sin(ph), bob = Math.abs(Math.cos(ph)) * 0.5 * u;
    const legL = 5 * u, hipY = fy - legL - bob, tH = 5.5 * u, tW = 4.6 * u, tTop = hipY - tH, hr = 2.3 * u;
    const hx = cx + 0.6 * u + (o.hunch ? 1 * u : 0), hy = tTop - hr * 0.8 + (o.hunch ? 0.8 * u : 0);
    if (o.cape) o.cape(P, cx, tTop, fy, tW, u, sw, T);
    const legC = o.pants, legD = sh(legC, -0.2);
    const leg = (off, col) => { P.r(cx + off - 0.9 * u, hipY, 1.9 * u, legL, col); P.r(cx + off - 0.9 * u, fy - 1.2 * u, 2.6 * u, 1.2 * u, o.boots || '#2a1e18'); };
    const shY = tTop + 1.2 * u, armL = 5 * u;
    P.l(cx - tW * 0.45, shY, cx - tW * 0.45 + Math.sin(-sw * 0.6) * armL, shY + Math.cos(-sw * 0.6) * armL, 1.9 * u, sh(o.sleeve, -0.25));
    leg(-sw * 1.6 * u - 0.6 * u, legD); leg(sw * 1.6 * u + 0.6 * u, legC);
    if (o.rags) { P.p([[cx - 1.5 * u + sw * 1.6 * u, hipY + legL * 0.6], [cx + 1.6 * u + sw * 1.6 * u, hipY + legL * 0.6], [cx + 1.2 * u + sw * 1.6 * u, hipY + legL * 0.8], [cx - 0.2 * u + sw * 1.6 * u, hipY + legL * 0.7]], o.skin); } // torn trouser
    P.e(cx, tTop + tH * 0.5, tW * 0.62, tH * 0.56, o.shirt);
    if (o.coat) o.coat(P, cx, tTop, tH, tW, hipY, u, T);
    if (o.torso) o.torso(P, cx, tTop, tH, tW, hipY, u, T, R);
    P.r(cx - tW * 0.55, hipY - u, tW * 1.1, 1.2 * u, o.belt || '#2a1c14');
    // head
    P.e(hx, hy, hr, hr, o.skin);
    o.headFx(P, hx, hy, hr, u, pose, T);
    // front arm + weapon
    const a = pose.atk === 1 ? -2.4 : pose.atk === 2 ? 0.45 : -0.9 + sw * 0.25;
    const fsx = cx + tW * 0.35, ex = fsx + Math.cos(a + 1.2) * armL * 0.95, ey = shY + Math.sin(a + 1.2) * armL * 0.95;
    P.l(fsx, shY, ex, ey, 1.9 * u, o.sleeve); P.e(ex, ey, 0.9 * u, 0.9 * u, o.skin);
    if (o.weapon) o.weapon(P, ex, ey, a, u, T, pose);
    const F = frame(fin(c, o.seed + T * 3 + (pose.walk || 0) + (pose.atk || 0) * 2, 0.11), cx, fy, h, hx + hr * 0.3, hy, hr * 1.2);
    // the ragdoll's skeleton (canvas px from the feet anchor): neck, hips, both arms bending at their middles, both legs (straight,
    // the knee half way down), and the weapon traced out from the front hand
    const rl = (x, y) => [x - cx, y - fy], bsx = cx - tW * 0.45, bhx = bsx + Math.sin(-sw * 0.6) * armL, bhy = shY + Math.cos(-sw * 0.6) * armL;
    const legJ = (off) => [rl(cx + off, hipY + 0.4 * u), rl(cx + off, hipY + legL * 0.5), rl(cx + off + 0.3 * u, fy - 0.7 * u)];
    const [hB, kB, fB] = legJ(-sw * 1.6 * u - 0.6 * u), [hF, kF, fF] = legJ(sw * 1.6 * u + 0.6 * u);
    F.joints = { neck: rl(cx + 0.4 * u, tTop + 0.4 * u), pelvis: rl(cx, hipY), head: rl(hx, hy), hr, tw: tW * 0.6, aw: 0.95 * u, lw: 0.95 * u,
      shF: rl(fsx, shY), elF: rl((fsx + ex) / 2, (shY + ey) / 2 + 0.3 * u), haF: rl(ex, ey), shB: rl(bsx, shY), elB: rl((bsx + bhx) / 2, (shY + bhy) / 2 + 0.3 * u), haB: rl(bhx, bhy),
      hipF: hF, knF: kF, ftF: fF, hipB: hB, knB: kB, ftB: fB, wpn: o.weapon ? { at: rl(ex, ey), dir: [Math.cos(a), Math.sin(a)], w: 0.8 * u } : undefined };
    return F;
  }
  // werewolf (human form): T1 battered villager → T2 wild, torn → T3 half-turned (fur, claws, yellow eyes)
  const wereHuman = (pose, T) => figure(pose, T, {
    h: 16, seed: 221, skin: T >= 3 ? '#c8a088' : '#d8b098', shirt: T >= 2 ? '#7a6a54' : '#8a7a60', sleeve: T >= 2 ? '#c8a088' : '#8a7a60', pants: '#4a4038', rags: T >= 2, hunch: T >= 2,
    torso: (P, cx, tTop, tH, tW, hipY, u, T2, R) => {
      P.l(cx - tW * 0.3, tTop + tH * 0.3, cx + tW * 0.1, tTop + tH * 0.5, Math.max(1, 0.4 * u), '#c86a6a'); // claw wound
      if (T2 >= 2) { P.p([[cx - tW * 0.1, tTop + tH * 0.15], [cx + tW * 0.5, tTop + tH * 0.4], [cx + tW * 0.2, tTop + tH * 0.9]], '#c8a088'); } // torn shirt
      P.r(cx - tW * 0.5, tTop + tH * 0.65, tW * 0.9, Math.max(1, 0.5 * u), '#e8e0d0'); // bandage
      if (T2 >= 3) strokes(P, R, cx, tTop + tH * 0.4, tW * 0.5, tH * 0.4, '#5e554c', 8, 0.9 * u, Math.max(1, 0.4 * u));
    },
    headFx: (P, hx, hy, hr, u, pose, T2) => {
      P.e(hx - hr * 0.2, hy - hr * 0.6, hr * 1.05, hr * 0.6, '#3a2e26'); // shaggy hair
      for (let i = 0; i < 4; i++) P.p([[hx - hr * 0.9 + i * hr * 0.5, hy - hr * 0.5], [hx - hr * 1.1 + i * hr * 0.5, hy + hr * (0.1 + (i % 2) * 0.3)], [hx - hr * 0.6 + i * hr * 0.5, hy - hr * 0.3]], '#3a2e26');
      if (T2 >= 2) P.l(hx + hr * 0.1, hy + hr * 0.5, hx + hr * 0.8, hy + hr * 0.6, Math.max(1, 0.4 * u), '#6a4a3a'); // stubble
      if (T2 >= 3) { P.p([[hx - hr * 0.5, hy - hr * 0.8], [hx - hr * 0.2, hy - hr * 1.7], [hx + hr * 0.2, hy - hr * 0.9]], '#4a423c'); } // ear tufts
      P.px(hx + hr * 0.5, hy - hr * 0.05, T2 >= 3 ? '#ffd030' : '#1a1414');
      P.l(hx + hr * 0.4, hy + hr * 0.3, hx + hr * 0.6, hy + hr * 0.15, Math.max(1, 0.35 * u), '#c86a6a'); // cut
    },
    weapon: (P, x, y, a, u, T2) => { if (T2 >= 3) { for (let i = 0; i < 3; i++) P.l(x, y + (i - 1) * 0.6 * u, x + Math.cos(a) * 2.2 * u, y + Math.sin(a) * 2.2 * u + (i - 1) * 0.7 * u, Math.max(1, 0.4 * u), BONE); return; }
      const L = T2 >= 2 ? 4 : 3.2; P.l(x - Math.cos(a) * u, y - Math.sin(a) * u, x + Math.cos(a) * L * u, y + Math.sin(a) * L * u, Math.max(1, 0.8 * u), T2 >= 2 ? '#c8ccd4' : '#8a7a66'); },
  });
  A.register('beast_werewolf_h', (p, t) => wereHuman(p, t));
  // vampire: T1 noble → T2 count (cape + rapier) → T3 lord (high collar, circlet, blood magic)
  const vampire = (pose, T) => figure(pose, T, {
    h: 17, seed: 241, skin: '#e8dcd4', shirt: T >= 3 ? '#2a0a14' : '#3a1420', sleeve: '#2a1a2a', pants: '#1e141e', boots: '#140c12', belt: T >= 3 ? GOLD : '#4a1420',
    cape: T >= 2 ? (P, cx, tTop, fy, tW, u, sw, T2) => {
      P.p([[cx - tW * 0.5, tTop + 0.6 * u], [cx + tW * 0.4, tTop + 0.6 * u], [cx - tW * 0.2 - sw * 0.6 * u, fy - 1.6 * u], [cx - tW * 1.5 - sw * u, fy - 0.8 * u]], '#7a0a1a');
      P.p([[cx - tW * 0.5, tTop + 0.6 * u], [cx - tW * 0.1, tTop + 0.6 * u], [cx - tW * 0.6 - sw * 0.6 * u, fy - 1.6 * u], [cx - tW * 1.3 - sw * u, fy - 1 * u]], '#14080e');
      if (T2 >= 3) { P.p([[cx - tW * 0.8, tTop - 0.4 * u], [cx - tW * 0.2, tTop - 2.6 * u], [cx + tW * 0.1, tTop + 0.4 * u]], '#14080e'); P.p([[cx - tW * 0.7, tTop - 0.2 * u], [cx - tW * 0.25, tTop - 2 * u], [cx - tW * 0.05, tTop + 0.3 * u]], '#a01020'); }
    } : null,
    coat: (P, cx, tTop, tH, tW, hipY, u, T2) => { P.p([[cx - tW * 0.15, tTop + 0.6 * u], [cx + tW * 0.35, tTop + 0.6 * u], [cx + tW * 0.1, tTop + tH * 0.7]], '#e8e0e8'); // cravat
      P.e(cx + tW * 0.1, tTop + tH * 0.3, 0.5 * u, 0.5 * u, T2 >= 3 ? '#ff2a3a' : '#a01020'); if (T2 >= 2) for (let i = 0; i < 3; i++) P.px(cx + tW * 0.45, tTop + tH * (0.35 + i * 0.18), GOLD); },
    headFx: (P, hx, hy, hr, u, pose, T2) => {
      P.e(hx - hr * 0.15, hy - hr * 0.55, hr * 1.02, hr * 0.55, '#141018'); P.p([[hx - hr * 0.2, hy - hr * 0.9], [hx + hr * 0.5, hy - hr * 0.6], [hx + hr * 0.1, hy - hr * 0.2]], '#141018'); // widow's peak
      P.p([[hx - hr * 0.9, hy - hr * 0.1], [hx - hr * 1.5, hy - hr * 0.8], [hx - hr * 0.8, hy + hr * 0.3]], '#e8dcd4'); // pointed ear
      if (T2 >= 3) { P.r(hx - hr * 0.8, hy - hr * 0.85, hr * 1.6, Math.max(1, 0.4 * u), GOLD); P.e(hx + hr * 0.2, hy - hr * 0.85, 0.45 * u, 0.45 * u, '#ff2a3a'); }
      P.e(hx + hr * 0.5, hy - hr * 0.05, 0.5 * u, 0.4 * u, '#ff2030'); P.px(hx + hr * 0.55, hy - hr * 0.1, '#ffd0d0');
      P.l(hx + hr * 0.15, hy - hr * 0.35, hx + hr * 0.8, hy - hr * 0.3, Math.max(1, 0.4 * u), '#141018');
      P.r(hx + hr * 0.45, hy + hr * 0.45, Math.max(1, 0.35 * u), hr * 0.3, '#ffffff'); P.r(hx + hr * 0.75, hy + hr * 0.45, Math.max(1, 0.35 * u), hr * 0.25, '#ffffff'); // fangs
      if (pose.atk === 2) P.r(hx + hr * 0.4, hy + hr * 0.4, hr * 0.5, Math.max(1, 0.3 * u), '#a01020');
    },
    weapon: (P, x, y, a, u, T2) => {
      if (T2 < 2) { for (let i = 0; i < 3; i++) P.l(x, y + (i - 1) * 0.5 * u, x + Math.cos(a) * 1.8 * u, y + Math.sin(a) * 1.8 * u + (i - 1) * 0.6 * u, Math.max(1, 0.35 * u), '#f4f0f4'); return; } // claws
      const L = T2 >= 3 ? 8.5 : 7.5; P.l(x, y, x + Math.cos(a) * L * u, y + Math.sin(a) * L * u, Math.max(1, 0.55 * u), T2 >= 3 ? '#f4e8ec' : '#dfe4ea');
      P.e(x - Math.cos(a) * 0.4 * u, y - Math.sin(a) * 0.4 * u, 1 * u, 1 * u, T2 >= 3 ? GOLD : '#a07a30');
      if (T2 >= 3) { P.e(x + Math.cos(a) * L * u, y + Math.sin(a) * L * u, 0.9 * u, 0.9 * u, '#ff2a3a'); }
    },
  });
  A.register('beast_vampire', (p, t) => vampire(p, t));

  // ================================================================ CHIMERA (lion body, goat head, dragon-headed tail, wings)
  function chimera(pose, tier) {
    const T = tier, s = 1 + (T - 1) * 0.1, k = K * s * G.artScale('beast_chimera', T);
    const [c, g] = A.canvas(Math.ceil(78 * k), Math.ceil(58 * k)), P = A.pen(g); g.scale(k, k);
    const R = A.rng(261 + T * 11), ph = (pose.walk || 0) * Math.PI / 2, wing = pose.wing || 0;
    // attack variants: 'goat' = the goat head rears and butts; 'tail' = the dragon-headed tail arches over the back and strikes
    const av = pose.atk && pose.atkVar ? pose.atkVar : null;
    const lunge = av ? (pose.atk === 2 ? 1 : -0.5) : pose.atk === 2 ? 3 : pose.atk === 1 ? -1.5 : 0, gy = 55, by = 37 - Math.abs(Math.cos(ph)) * 0.6, ox = lunge;
    const fur = '#b8884a', dk = '#80582a', lt = '#dab27a', mane = T >= 3 ? '#c8401a' : '#8a4a1e', manD = sh(mane, -0.3);
    const scale = '#3a5a3a', scD = '#243a24', mem = '#5a3a3a';
    // wings (far)
    const wPts = (o2) => wing === 1 ? [[30 + o2, 28], [14 + o2, 2], [30 + o2, 6], [46 + o2, 0], [52 + o2, 12], [40 + o2, 28]]
      : wing === 2 ? [[30 + o2, 28], [10 + o2, 40], [24 + o2, 46], [38 + o2, 48], [48 + o2, 38], [40 + o2, 28]]
      : [[28 + o2, 28], [20 + o2, 12], [32 + o2, 14], [44 + o2, 10], [44 + o2, 28]];
    P.p(wPts(-3 + ox), sh(mem, -0.35));
    // dragon-headed tail
    const drawTailHead = () => {
      const tw = Math.sin(ph) * 2;
      let tx = 5 + ox + tw, ty = by - 18, tf = 1; // tail head; tf = 1: snout points back, -1: turned to strike forward
      if (av === 'tail') { // the tail rears up in an arch, then its head snaps forward over the back
        const up = pose.atk === 1; tx = up ? 12 + ox : 40 + ox; ty = up ? by - 31 : by - 21; tf = up ? 1 : -1;
        const b0 = [18 + ox, by - 3], cp = [up ? 4 + ox : 14 + ox, by - 34];
        for (let i = 0; i < 9; i++) { const t = i / 8, u = 1 - t; P.e(u * u * b0[0] + 2 * u * t * cp[0] + t * t * tx, u * u * b0[1] + 2 * u * t * cp[1] + t * t * ty, 2.6 - t * 1.1, 2.4 - t * 1, i % 2 ? scale : scD); }
      } else for (let i = 0; i < 9; i++) { const t = i / 8; P.e(18 + ox - t * 12, by - 3 - t * 14 + Math.sin(t * 4) * 3 + tw * t, 2.6 - t * 1.1, 2.4 - t * 1, i % 2 ? scale : scD); }
      const TX = (d) => tx + d * tf, tOpen = av === 'tail' ? (pose.atk === 2 ? 3 : 0) : pose.atk ? 2 : 0;
      P.e(tx, ty, 3.4, 2.6, scale); P.p([[TX(-1), ty - 1.5], [TX(-7), ty - 0.4], [TX(-6.6), ty + 1.4], [TX(-1), ty + 1.6]], scale);
      P.p([[TX(-1), ty + 1], [TX(-6), ty + 1.6 + tOpen], [TX(-1), ty + 2.6]], scD);
      P.px(TX(-2), ty - 0.8, '#ffd030'); P.l(TX(1.5), ty - 2, TX(3.4), ty - 4.4, 0.9, BONE);
    };
    if (av !== 'tail') drawTailHead(); // a striking tail is drawn over the wings instead (below)
    // legs (far)
    const leg = (x, p, col, front) => { const sw = Math.sin(p); if (front) { P.l(x, by + 3, x + sw * 1.4, by + 10, 3.6, col); P.l(x + sw * 1.4, by + 10, x + sw * 3.2, gy - 1.5, 2.8, col); }
      else { P.e(x, by + 2, 4.4, 5.6, col); P.l(x + 0.6, by + 5, x + 2 - sw * 1.6, by + 11, 3.4, col); P.l(x + 2 - sw * 1.6, by + 11, x - 0.4 + sw * 3, gy - 1.5, 2.6, col); }
      P.e(x + sw * 3 + 1, gy - 1, 2.4, 1.3, sh(col, -0.25)); for (let i = 0; i < 3; i++) P.px(x + sw * 3 + 2.4 + i * 0.6, gy - 1.2, BONE); };
    leg(20 + ox, ph + Math.PI, dk, false); leg(40 + ox, ph, dk, true);
    // lion body
    P.e(24 + ox, by, 10, 7, fur); P.e(37 + ox, by - 1, 11, 8.4, fur);
    P.e(30 + ox, by + 5, 12, 2.6, lt); P.e(30 + ox, by - 6.6, 12, 2, lt);
    strokes(P, R, 30 + ox, by - 1, 14, 6, dk, 22, 1.8);
    if (T >= 2) { P.l(28 + ox, by - 3, 32 + ox, by + 2, 0.9, '#d48c8c'); P.l(30 + ox, by - 3.4, 34 + ox, by + 1.4, 0.9, '#d48c8c'); }
    if (T >= 3) { P.p([[22 + ox, by - 6], [42 + ox, by - 9], [44 + ox, by - 3.6], [23 + ox, by - 2]], STEEL); for (let i = 0; i < 5; i++) spikes(P, [[25 + i * 4 + ox, by - 6.6 - i * 0.6, -1.8]], '#e8ecf2', 2.6); }
    // near legs
    leg(23 + ox, ph, fur, false); leg(43 + ox, ph + Math.PI, fur, true);
    // near wing
    const wp = wPts(4 + ox); P.p(wp, mem); for (let i = 1; i < wp.length - 1; i++) P.l(wp[0][0], wp[0][1], wp[i][0], wp[i][1], 1.2, '#8a6a4a');
    if (av === 'tail') drawTailHead();
    // goat head rising from the back
    const gx = 37 + ox + (av === 'goat' ? (pose.atk === 1 ? -2.5 : 5) : 0), gyy = by - 16 + (av === 'goat' ? (pose.atk === 1 ? -3 : 3) : pose.atk === 1 ? 1 : 0); // the goat head rears, then butts forward
    P.l(gx - 3, by - 6, gx - 0.5, gyy + 2, 3.4, '#8a8478'); P.l(gx - 3.4, by - 6, gx - 1, gyy + 2, 1, '#6a6458');
    P.e(gx + 1, gyy, 3.2, 2.8, '#a49e90'); P.p([[gx + 2, gyy - 1], [gx + 6.4, gyy + 0.6], [gx + 6, gyy + 2.4], [gx + 2, gyy + 2.2]], '#a49e90');
    const hornL = T >= 2 ? 1.3 : 1;
    P.l(gx, gyy - 2, gx - 4 * hornL, gyy - 4.6 * hornL, 1.6, '#5a4a3a'); P.l(gx - 4 * hornL, gyy - 4.6 * hornL, gx - 5.6 * hornL, gyy - 1.6 * hornL, 1.3, '#5a4a3a');
    P.px(gx + 2.6, gyy - 0.6, T >= 3 ? '#ffb020' : '#1a1410'); P.l(gx + 5, gyy + 2.4, gx + 5.4, gyy + 4.4, 0.9, '#d8d0c0'); // beard
    // lion head with mane
    const hx = 49 + ox + lunge * 0.3, hy = by - 6 + (pose.atk === 1 && !av ? 1.5 : 0), open = av ? 0 : pose.atk === 2 ? 1 : pose.wing && pose.atk ? 1 : 0;
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; P.e(hx - 1 + Math.cos(a) * 5.4, hy + Math.sin(a) * 5.6, 3, 3, i % 2 ? mane : manD); }
    P.e(hx, hy, 5, 4.6, fur);
    P.p([[hx + 2, hy - 1.4], [hx + 7.6, hy], [hx + 7.4, hy + 2.6], [hx + 2, hy + 3.2]], lt);
    P.p([[hx + 1.6, hy + 2.6], [hx + 7, hy + 2.6 + open * 3.4], [hx + 1.6, hy + 4 + open * 1.4]], dk);
    if (open) { P.p([[hx + 2.6, hy + 2.6], [hx + 7.2, hy + 2.4], [hx + 6, hy + 3 + open * 3]], '#5a1010'); P.l(hx + 4, hy + 2.4, hx + 4.1, hy + 3.6, 1, BONE); P.l(hx + 6.4, hy + 2.3, hx + 6.5, hy + 3.4, 1, BONE);
      if (pose.wing) for (let i = 0; i < 3; i++) P.e(hx + 8 + i * 2, hy + 3.4 + i * 0.6, 1.4 - i * 0.3, 1.2 - i * 0.3, i ? '#ffb030' : '#fff0a0'); }
    P.e(hx + 7.6, hy + 0.6, 1.1, 0.9, '#3a1a14');
    if (T >= 3) P.e(hx + 2.4, hy - 1.4, 1.8, 1.3, 'rgba(255,120,40,0.5)');
    P.e(hx + 2.4, hy - 1.4, 1, 0.8, T >= 3 ? '#ffe070' : '#ffb020'); P.px(hx + 2.7, hy - 1.7, '#fff');
    P.l(hx + 0.6, hy - 2.6, hx + 3.6, hy - 2.1, 1, dk);
    g.setTransform(1, 0, 0, 1, 0, 0);
    return frame(fin(c, 261 + T + (pose.walk || 0) + wing * 3), 32 * k, gy * k, (gy - 10) * k, (hx + 3) * k, hy * k, 7 * k);
  }
  A.register('beast_chimera', (p, t) => chimera(p, t), { fly: true, atkVars: ['goat', 'tail'] });

  // ================================================================ PURPLE WURM (mythic)
  // A long, lean, ringed worm that FIGHTS UPRIGHT out of its burrow, like a snake rising from a jar. Only the part above the
  // ground is drawn (the body is cut flat at the ground line; the burrow's front rim, drawn by the battle in front of it,
  // hides the cut). Its mouth is three hinged jaw-petals ringed with teeth: they splay wide to show the throat and snap
  // shut into a pointed beak. Idle: it sways, jaws working; atk 1: coils back like a cobra, jaws flung open at the prey;
  // atk 2: lunges forward at the prey's height and SNAPS the jaws shut (a bite, not a slam). gulp 1: head raised with the
  // jaws clamped on its catch; gulp 2: head thrown back, jaws splayed, swallowing it. Every frame carries .maw (the jaw tip)
  // and .spine (for the swallow bulge), both relative to the burrow point. Mythic: crystal back plates.
  function wurm(pose, tier) {
    const k = K * 1.05 * G.artScale('beast_wurm', tier), Wd = 100, Hd = 108, gy = 102, bx = 34;
    const [c, g] = A.canvas(Math.ceil(Wd * k), Math.ceil(Hd * k)), P = A.pen(g); g.scale(k, k);
    const ph = (pose.walk || 0) * Math.PI / 2, rear = pose.atk === 1 ? 1 : 0, strike = pose.atk === 2 ? 1 : 0, gp = pose.gulp || 0, idle = !rear && !strike && !gp;
    const body = '#6a3a8a', dk = '#3a1e50', lt = '#a070c8', belly = '#c8a0c8', bellyD = '#a67aa8', plate = '#b48ae0', plateL = '#e8d4ff';
    // the spine: from the hole (s = 0) up to the head; its direction turns from the root angle a0 by `bend`, eased by power pw
    const S0 = gp === 1 ? { L: 70, a0: -1.5, bend: 0.45, pw: 1.8, open: 0.02 } // lifting its catch: tall, head tipped forward, jaws clamped
      : gp === 2 ? { L: 70, a0: -1.42, bend: -0.22, pw: 2, open: 1 } // swallowing: head thrown back, jaws splayed
      : rear ? { L: 68, a0: -Math.PI / 2 - 0.4, bend: 2.15, pw: 3.5, open: 1 } // coiled back like a cobra over its hole, mouth flung open at the prey
      : strike ? { L: 50, a0: -Math.PI / 2 + 0.05, bend: 2.0, pw: 1.5, open: 0 } // lunged forward at the prey's chest, jaws snapped shut
      : { L: 60, a0: -Math.PI / 2 + 0.06, bend: 1.15, pw: 1.6, open: 0.28 + Math.sin(ph) * 0.14 };
    const { L, a0, bend, pw } = S0;
    const pts = []; let x = bx, y = gy + 6, a = a0;
    for (let s0 = 0; s0 <= L; s0 += 1.2) {
      const t = s0 / L; a = a0 + bend * Math.pow(t, pw) + (idle ? Math.sin(ph + t * 2.6) * 0.13 * t : 0);
      x += Math.cos(a) * 1.2; y += Math.sin(a) * 1.2;
      const r = 5.6 + 0.9 * Math.sin(Math.min(1, t * 1.4) * Math.PI * 0.5) - 0.6 * t + (t > 0.88 ? (t - 0.88) * 16 : 0); // lean column, a heavier head
      pts.push({ x, y, a, r, t });
    }
    g.save(); g.beginPath(); g.rect(-5, -5, Wd + 10, gy + 5.5); g.clip(); // nothing below the ground line
    // dark underside / outline pass, then the body, belly band and highlight
    for (const q of pts) P.e(q.x, q.y + 0.6, q.r + 0.9, q.r + 0.9, dk);
    for (const q of pts) { const nx = -Math.sin(q.a), ny = Math.cos(q.a); // +n = the belly side (toward the prey)
      P.e(q.x, q.y, q.r, q.r, body);
      if (q.t < 0.9) P.e(q.x + nx * q.r * 0.5, q.y + ny * q.r * 0.5, q.r * 0.5, q.r * 0.5, belly); // (the head itself is plated, no belly band)
      P.e(q.x - nx * q.r * 0.42 - 0.4, q.y - ny * q.r * 0.42 - 0.6, q.r * 0.32, q.r * 0.3, lt); }
    // ring segments across the body and belly plates
    for (let i = 3; i < pts.length - 6; i += 4) { const q = pts[i], nx = -Math.sin(q.a), ny = Math.cos(q.a);
      P.l(q.x - nx * q.r * 0.95, q.y - ny * q.r * 0.95, q.x + nx * q.r * 0.95, q.y + ny * q.r * 0.95, 0.8, dk);
      P.l(q.x + nx * q.r * 0.2, q.y + ny * q.r * 0.2, q.x + nx * q.r * 0.85, q.y + ny * q.r * 0.85, 0.7, bellyD); }
    // crystal plates down the back (the far side from the prey), every other ring
    for (let i = 7; i < pts.length - 9; i += 8) { const q = pts[i], nx = -Math.sin(q.a), ny = Math.cos(q.a), bx0 = q.x - nx * q.r * 0.85, by0 = q.y - ny * q.r * 0.85;
      const tx = Math.cos(q.a), ty = Math.sin(q.a), h = 3.2 + q.t * 1.6;
      P.p([[bx0 - tx * 1.8, by0 - ty * 1.8], [bx0 - nx * h, by0 - ny * h], [bx0 + tx * 1.8, by0 + ty * 1.8]], plate);
      P.l(bx0 - tx * 0.4, by0 - ty * 0.4, bx0 - nx * (h - 0.8), by0 - ny * (h - 0.8), 0.6, plateL);
      const pi2 = pts[Math.min(pts.length - 1, i + 4)], px2 = pi2.x - (-Math.sin(pi2.a)) * pi2.r * 0.45, py2 = pi2.y - Math.cos(pi2.a) * pi2.r * 0.45; P.e(px2, py2, 0.8, 0.8, '#c8f05a'); } // glowing acid pores
    g.restore();
    // the head: three hinged jaw-petals round the mouth. open 0 = shut into a beak (teeth interlocked along the seam);
    // open 1 = splayed wide, the dark throat and its rings of teeth showing between them
    const hd = pts[pts.length - 1], dx = Math.cos(hd.a), dy = Math.sin(hd.a), nx = -dy, ny = dx, hr = hd.r, open = Math.max(0, Math.min(1, S0.open));
    const mx = hd.x + dx * hr * 0.6, my = hd.y + dy * hr * 0.6, th = 0.08 + open * 0.8, Lp = hr * (1.75 - open * 0.15);
    const rot = (ang) => [Math.cos(hd.a + ang), Math.sin(hd.a + ang)];
    if (open > 0.3) { // the throat between the splayed jaws: a dark pit ringed with hooked teeth, wet pink deep inside
      const tr = hr * (0.42 + open * 0.3), cx2 = mx + dx * hr * 0.22, cy2 = my + dy * hr * 0.22;
      P.e(cx2, cy2, tr + 0.8, tr + 0.8, dk); P.e(cx2, cy2, tr, tr, '#2a0a1a'); P.e(cx2 + dx * 0.6, cy2 + dy * 0.6, tr * 0.5, tr * 0.5, '#7a1030'); P.e(cx2 + dx * 0.9, cy2 + dy * 0.9, tr * 0.22, tr * 0.22, '#c04060');
      for (let i = 0; i < 10; i++) { const q = i / 10 * Math.PI * 2, ex = cx2 + Math.cos(q) * tr * 0.92, ey = cy2 + Math.sin(q) * tr * 0.92, ix = cx2 + Math.cos(q) * tr * 0.5, iy = cy2 + Math.sin(q) * tr * 0.5;
        P.p([[ex + Math.sin(q) * 0.7, ey - Math.cos(q) * 0.7], [ex - Math.sin(q) * 0.7, ey + Math.cos(q) * 0.7], [ix, iy]], BONE); }
      // the far (third) jaw, seen past the throat, pointing straight out
      const [fx2, fy2] = rot(0), ftx = mx + fx2 * Lp * 0.95, fty = my + fy2 * Lp * 0.95;
      P.p([[mx - nx * hr * 0.3, my - ny * hr * 0.3], [ftx, fty], [mx + nx * hr * 0.3, my + ny * hr * 0.3]], sh(body, -0.35));
    }
    for (const sd of [1, -1]) { // the lower (belly-side) jaw first, then the upper one over it
      const [ax2, ay2] = rot(sd * th), px2 = -ay2 * sd, py2 = ax2 * sd; // the petal's axis, and its outward side
      const bo = [mx + sd * nx * hr * 0.95, my + sd * ny * hr * 0.95], bi = [mx + sd * nx * hr * 0.06, my + sd * ny * hr * 0.06];
      const tip = [mx + ax2 * Lp + sd * nx * hr * 0.06, my + ay2 * Lp + sd * ny * hr * 0.06];
      const bul = [(bo[0] + tip[0]) / 2 + px2 * hr * 0.28, (bo[1] + tip[1]) / 2 + py2 * hr * 0.28]; // the outer edge bulges
      const poly = [bo, bul, tip, bi], cxp = (bo[0] + bul[0] + tip[0] + bi[0]) / 4, cyp = (bo[1] + bul[1] + tip[1] + bi[1]) / 4;
      const grow = (q, e) => q.map(([qx, qy]) => { const d = Math.hypot(qx - cxp, qy - cyp) || 1; return [qx + (qx - cxp) / d * e, qy + (qy - cyp) / d * e]; });
      P.p(grow(poly, 1), dk); P.p(poly, sd > 0 ? sh(body, -0.12) : body); // outline, then the jaw
      P.l(bo[0] * 0.55 + tip[0] * 0.45 + px2 * hr * 0.12, bo[1] * 0.55 + tip[1] * 0.45 + py2 * hr * 0.12, tip[0] - ax2 * 1.2, tip[1] - ay2 * 1.2, 0.8, sd < 0 ? lt : bellyD); // a ridge down its back
      P.l((bo[0] + bi[0]) / 2, (bo[1] + bi[1]) / 2, bo[0] * 0.4 + tip[0] * 0.6, bo[1] * 0.4 + tip[1] * 0.6, 0.6, dk); // a hinge crease
      for (let i = 0; i < 4; i++) { const f = 0.18 + i * 0.22, ex = bi[0] + (tip[0] - bi[0]) * f, ey = bi[1] + (tip[1] - bi[1]) * f, tl = hr * (0.34 - i * 0.05); // hooked teeth on the inner edge, pointing into the bite
        P.p([[ex - ax2 * 0.9, ey - ay2 * 0.9], [ex + ax2 * 0.9, ey + ay2 * 0.9], [ex - px2 * tl + ax2 * 0.6, ey - py2 * tl + ay2 * 0.6]], BONE); }
    }
    if (open < 0.2) { const sx0 = mx + dx * hr * 0.1, sy0 = my + dy * hr * 0.1; // shut: the teeth interlock along the seam
      for (let i = 0; i < 4; i++) { const f = i / 4, ex = sx0 + dx * Lp * 0.85 * f, ey = sy0 + dy * Lp * 0.85 * f, o2 = i % 2 ? 1 : -1; P.l(ex, ey, ex + dx * Lp * 0.2 + nx * o2 * 0.9, ey + dy * Lp * 0.2 + ny * o2 * 0.9, 0.7, BONE); } }
    for (let i = 0; i < 3; i++) { const ex = hd.x - dx * hr * 0.35 - nx * hr * (0.25 + i * 0.22), ey = hd.y - dy * hr * 0.35 - ny * hr * (0.25 + i * 0.22); P.e(ex, ey, 1.05, 1.05, '#1a0a22'); P.e(ex, ey, 0.75, 0.75, '#d8ff6a'); } // eye spots up the crown
    if (rear || gp === 2) { const sx2 = mx + dx * hr * 0.5 + nx * hr * 0.5, sy2 = my + dy * hr * 0.5 + ny * hr * 0.5; P.e(sx2, sy2 + 1.6, 0.8, 1.5, '#c8e04a'); } // a drip of acid from the splayed jaws
    g.setTransform(1, 0, 0, 1, 0, 0);
    const top = Math.min(...pts.map((q) => q.y - q.r));
    const F = frame(fin(c, 301 + (pose.walk || 0) + (pose.atk || 0) * 5 + gp * 11, 0.1), bx * k, gy * k, (gy - top) * k, hd.x * k, hd.y * k, hr * 1.5 * k);
    // where the jaws meet (the bite point) and the spine, relative to the burrow point, for the battle's swallow effect
    F.maw = { x: (mx + dx * Lp * 0.75 - bx) * k, y: (my + dy * Lp * 0.75 - gy) * k, mx: (mx - bx) * k, my: (my - gy) * k, a: hd.a, open };
    F.spine = pts.filter((q, i) => i % 3 === 0 || i === pts.length - 1).map((q) => [(q.x - bx) * k, (q.y - gy) * k, q.r * k]).filter((q) => q[1] < 4);
    return F;
  }
  A.register('beast_wurm', (p, t) => wurm(p, t));

  // ================================================================ GIANT CROCODILE / GIANT APE / GIANT SCORPION (beasts2)
  // shared little helpers: a filled rotated ellipse, a tapered shaded limb (shadow → base → lit ridge, light from the upper left)
  const erB = (g, x, y, rx, ry, rot, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, 7); g.fill(); };
  const capB = (P, x1, y1, x2, y2, r1, r2, col) => { const d = Math.hypot(x2 - x1, y2 - y1) || 0.01, nx = -(y2 - y1) / d, ny = (x2 - x1) / d;
    P.e(x1, y1, r1, r1, col); P.e(x2, y2, r2, r2, col); P.p([[x1 + nx * r1, y1 + ny * r1], [x2 + nx * r2, y2 + ny * r2], [x2 - nx * r2, y2 - ny * r2], [x1 - nx * r1, y1 - ny * r1]], col); };
  const limbB = (P, a, b, r1, r2, col, near) => { capB(P, a[0], a[1], b[0], b[1], r1, r2, sh(col, -0.3)); capB(P, a[0] - 0.5, a[1] - 0.35, b[0] - 0.5, b[1] - 0.35, r1 - 0.6, r2 - 0.5, col);
    if (near) capB(P, a[0] - r1 * 0.5, a[1] - 0.5, b[0] - r2 * 0.5, b[1] - 0.5, 0.5, 0.4, sh(col, 0.18)); };
  const ikB = (a, t, L1, L2, dir) => { const dx = t[0] - a[0], dy = t[1] - a[1], d = Math.max(0.01, Math.min(L1 + L2 - 0.01, Math.hypot(dx, dy)));
    const b = Math.atan2(dy, dx), q = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))); return [a[0] + Math.cos(b - dir * q) * L1, a[1] + Math.sin(b - dir * q) * L1]; };

  // ---- GIANT CROCODILE (rare): long and low, armoured back of osteoderms, a crested tail, a long toothy snout that gapes wide
  // T1 river croc · T2 Elder (bone spurs down the back, old scars) · T3 Ancient Ironjaw (iron-capped scutes and an iron jaw ring)
  function croc(pose, tier) {
    const T = tier, s = 1 + (T - 1) * 0.1, k = K * s;
    const [c, g] = A.canvas(Math.ceil(80 * k), Math.ceil(30 * k)), P = A.pen(g); g.scale(k, k);
    const R = A.rng(301 + T * 7), ph = (pose.walk || 0) * Math.PI / 2, sw = Math.sin(ph), cw = Math.cos(ph);
    const atk = pose.atk || 0, open = atk === 1 ? 1 : atk === 2 ? 0.3 : 0, lunge = atk === 2 ? 3 : atk === 1 ? -1 : 0, ox = lunge;
    const gy = 28, by = 19.6 - Math.abs(cw) * 0.3;
    const hide = T >= 3 ? '#4a5434' : T >= 2 ? '#566a3c' : '#647a40', dk = sh(hide, -0.38), lt = sh(hide, 0.2), belly = '#d6c892', bellyD = sh(belly, -0.28);
    const scute = T >= 3 ? STEEL_D : T >= 2 ? '#d8ccaa' : sh(hide, -0.22);
    // tail: a tapering, gently waving tube from the hips back to a fine tip
    const tp = []; for (let i = 0; i <= 14; i++) { const t = i / 14; tp.push([31 + ox * 0.4 - t * 29, by - 1.2 + t * 4.6 + Math.sin(ph * 1 + t * 3.2) * 1.1 * t, 4.4 * (1 - t) + 0.55]); }
    for (let i = 0; i < tp.length - 1; i++) { const [x, y, r] = tp[i], [x2, y2, r2] = tp[i + 1]; capB(P, x, y, x2, y2, r, r2, dk); }
    for (let i = 0; i < tp.length - 1; i++) { const [x, y, r] = tp[i], [x2, y2, r2] = tp[i + 1]; capB(P, x - 0.3, y - 0.3, x2 - 0.3, y2 - 0.3, r * 0.85, r2 * 0.85, hide); }
    for (let i = 0; i < tp.length - 2; i++) { const [x, y, r] = tp[i], [x2, y2] = tp[i + 1]; P.l(x, y + r * 0.62, x2, y2 + r * 0.62, Math.max(0.6, r * 0.5), bellyD); P.l(x - 0.4, y - r * 0.55, x2 - 0.4, y2 - r * 0.55, 0.6, lt); }
    for (let i = 1; i < tp.length - 1; i++) { const [x, y, r] = tp[i], hgt = 1.2 + (1 - i / tp.length) * 0.9 + (T >= 2 ? 0.4 : 0); // the double crest of upright scutes
      P.p([[x - 0.9, y - r + 0.5], [x - 0.1, y - r - hgt], [x + 0.8, y - r + 0.5]], i % 2 ? scute : sh(scute, -0.18)); }
    for (let i = 2; i < tp.length - 1; i += 2) { const [x, y, r] = tp[i]; P.l(x, y - r + 0.6, x, y + r * 0.5, 0.5, dk); } // rings
    // legs: short, thick, sprawled out to the side; the far pair first. A croc walks with diagonal pairs.
    const leg = (x, p, col, near, front) => {
      const st = Math.sin(p), lift = Math.max(0, Math.cos(p)) * 1.1, top = [x, by + 2.2], el = [x + (front ? 1.6 : -1.4) + st * 1.2, by + 5.2], ft = [x + st * 2.6 + (front ? 1.8 : 0.4), gy - 1.1 - lift];
      limbB(P, top, el, 3.2, 2.4, col, near); limbB(P, el, ft, 2.2, 1.7, col, near);
      erB(g, ft[0] + 1, ft[1] + 0.3, 2.6, 1.1, 0, sh(col, -0.12));
      for (let i = 0; i < 4; i++) P.l(ft[0] + 1.8 + i * 0.5, ft[1] + 0.2 + (i - 1.5) * 0.25, ft[0] + 3.2 + i * 0.55, ft[1] + 0.8 + (i - 1.5) * 0.35, 0.55, '#e8dcc0'); };
    leg(28 + ox, ph + Math.PI, dk, false, false); leg(47 + ox, ph, dk, false, true);
    // body: long, flat-sided; pale banded belly underneath; armoured back on top
    erB(g, 39 + ox, by, 17, 5.8, 0, dk); erB(g, 38.6 + ox, by - 0.4, 16.4, 5.2, 0, hide);
    erB(g, 39 + ox, by + 3.6, 15.5, 2.3, 0, belly); for (let x = 26; x < 53; x += 2.2) P.l(x + ox, by + 2.2, x + 0.6 + ox, by + 5.6, 0.45, bellyD);
    P.l(24 + ox, by + 1.6, 54 + ox, by + 1.8, 0.8, dk); // the flank's fold where the armour meets the belly
    for (let x = 25; x < 53; x += 2.6) { const y = by - 4.8 + Math.abs(x - 39) * 0.03; // osteoderms: two rows of raised square scutes with lit tops
      for (const [dx, dy] of [[0, 0], [1.3, 1.9]]) { P.r(x + dx + ox, y + dy, 1.9, 1.3, scute); P.r(x + dx + ox, y + dy, 1.9, 0.4, T >= 3 ? STEEL : lt); P.px(x + dx + 1.4 + ox, y + dy + 1, dk); } }
    if (T >= 2) { for (let x = 27; x < 51; x += 4) P.p([[x - 0.8 + ox, by - 5.2], [x + 0.2 + ox, by - 8 - (T >= 3 ? 0.6 : 0)], [x + 1 + ox, by - 5.2]], T >= 3 ? STEEL : BONE); // spurs down the spine
      P.l(33 + ox, by - 2, 37 + ox, by + 1, 0.6, '#c08a7a'); P.l(42 + ox, by - 2.4, 45 + ox, by + 0.6, 0.6, '#c08a7a'); }
    leg(31 + ox, ph, hide, true, false);
    // neck and head: a flat skull, the eyes raised on top, a long tapering snout with interlocking teeth
    const hx = 58 + ox + lunge * 0.4, hy = by - 0.6;
    erB(g, hx - 4, hy + 0.2, 6, 4.4, 0, hide);
    erB(g, hx, hy - 0.4, 4.6, 3.3, 0, hide);
    // lower jaw (swings open), mouth inside, then the upper jaw over it
    const jaw = [[hx - 2, hy + 1.2], [hx + 15, hy + 1.6 + open * 1.4], [hx + 15, hy + 2.8 + open * 5], [hx + 5, hy + 3.4 + open * 2.6], [hx - 2, hy + 3.4]];
    if (open) P.p([[hx - 1, hy + 1], [hx + 15.5, hy + 0.6], [hx + 14.6, hy + 2 + open * 4.6], [hx, hy + 3]], '#a8484a');
    if (open) P.p([[hx + 1, hy + 1.6], [hx + 12, hy + 1.4], [hx + 11, hy + 1.8 + open * 3.4]], '#d87878');
    P.p(jaw, sh(hide, -0.1)); P.l(hx - 1.6, hy + 3.2, hx + 13, hy + 2.8 + open * 4.6, 0.6, bellyD);
    for (let i = 0; i < 6; i++) P.p([[hx + 2 + i * 2.1, hy + 1.6 + open * (0.4 + i * 0.25)], [hx + 2.6 + i * 2.1, hy + 0.2 + open * (0.4 + i * 0.25)], [hx + 3.2 + i * 2.1, hy + 1.6 + open * (0.4 + i * 0.25)]], '#f2ecd8'); // lower teeth
    P.p([[hx - 1, hy - 3.2], [hx + 7, hy - 2.6], [hx + 15.6, hy - 1.5], [hx + 16.4, hy + 0.2], [hx + 15, hy + 1.3], [hx - 1, hy + 1.4]], hide); // upper jaw
    P.l(hx + 1, hy - 2.7, hx + 15.2, hy - 1.4, 0.6, lt); P.e(hx + 15.4, hy - 1.2, 1.3, 1.1, hide); P.px(hx + 15.9, hy - 1.6, '#140c08'); // the snout's lit top, nostril knob
    for (let i = 0; i < 7; i++) P.p([[hx + 1 + i * 2.1, hy + 0.9], [hx + 1.6 + i * 2.1, hy + 2.6 - (i % 2) * 0.6], [hx + 2.2 + i * 2.1, hy + 0.9]], '#f6f0de'); // upper teeth, hanging over the lip
    for (let i = 0; i < 4; i++) P.r(hx + 2 + i * 3, hy - 1.6, 1.2, 0.8, dk); // scales along the snout
    erB(g, hx - 1, hy - 3.2, 1.9, 1.3, 0, hide); erB(g, hx - 0.8, hy - 3.4, 1.1, 0.8, 0, T >= 3 ? '#ffb030' : '#e8c030'); P.r(hx - 0.85, hy - 4.1, 0.45, 1.4, '#140c08'); P.l(hx - 2.6, hy - 4.2, hx + 0.6, hy - 4.4, 0.7, dk); // raised eye with a slit pupil, heavy lid
    if (T >= 3) { P.r(hx + 10, hy - 2.2, 1.6, 3.8, STEEL); P.r(hx + 10, hy - 2.2, 1.6, 0.6, '#e0e6ee'); P.r(hx - 6, hy - 3, 1.4, 6, STEEL_D); } // iron jaw ring, collar band
    leg(50 + ox, ph + Math.PI, hide, true, true);
    g.setTransform(1, 0, 0, 1, 0, 0);
    return frame(fin(c, 301 + T + (pose.walk || 0) + (pose.atk || 0) * 3), 40 * k, gy * k, (gy - by + 9) * k, (hx + 3) * k, hy * k, 6.5 * k);
  }
  A.register('beast_croc', (p, t) => croc(p, t));

  // ---- GIANT APE (epic, cyclops-sized): a knuckle-walking brute with a crested skull, huge arms and a leathery chest.
  // Wind-up: rears up with both fists high; strike: hammers them down in front. T2 Silverback (silver saddle, scars),
  // T3 Ape King (bone crown, red war paint, iron-banded forearms).
  function ape(pose, tier) {
    const T = tier, s = 1 + (T - 1) * 0.1, k = K * s * G.artScale('beast_ape', T);
    const [c, g] = A.canvas(Math.ceil(76 * k), Math.ceil(74 * k)), P = A.pen(g); g.scale(k, k); g.translate(0, 10);
    const R = A.rng(331 + T * 7), ph = (pose.walk || 0) * Math.PI / 2, sw = Math.sin(ph), cw = Math.cos(ph);
    const atk = pose.atk || 0, up = atk === 1, slam = atk === 2;
    const gy = 61, bob = Math.abs(cw) * 0.7;
    const fur = T >= 3 ? '#2a2624' : '#36322e', dk = sh(fur, -0.4), lt = sh(fur, 0.28), skin = '#4e423c', skinD = sh(skin, -0.32), skinL = sh(skin, 0.2), silver = '#8e8e96';
    const rise = up ? 8 : slam ? -1.5 : 0;
    const shx = 41 + (slam ? 3 : 0) - (up ? 2 : 0), shy = 30 - bob - rise, hpx = 23, hpy = 41 - bob * 0.5 - rise * 0.35;
    const legF = (x, p, col, near) => { const st = Math.sin(p), lift = Math.max(0, Math.cos(p)) * 1.4, hp = [x, hpy + 2], ft = [x + 1.5 + st * 3.2, gy - 2 - lift], kn = ikB(hp, ft, 9.5, 9, -1);
      limbB(P, hp, kn, 5.2, 4, col, near); limbB(P, kn, ft, 3.8, 3, col, near); erB(g, ft[0] + 2.4, ft[1] + 0.6, 4.4, 1.7, 0, skinD); erB(g, ft[0] + 2.6, ft[1] + 0.3, 3.6, 1.1, 0, skin); };
    const armF = (p, col, near) => { const st = Math.sin(p), lift = Math.max(0, Math.cos(p)) * 1.8, sx = shx + (near ? 1 : -3), sy = shy + 3;
      const hand = up ? [sx + 3 + (near ? 2 : -1), sy - 21] : slam ? [sx + 14 + (near ? 1 : -2), gy - 3] : [sx + 6 + st * 4.6, gy - 2.6 - lift];
      const el = ikB([sx, sy], hand, 12.5, 12, up ? -1 : 1);
      limbB(P, [sx, sy], el, 6.2, 5, col, near); limbB(P, el, hand, 5.4, 4.2, col, near);
      if (near) { const ux = el[0] - sx, uy = el[1] - sy, L = Math.hypot(ux, uy) || 1, nx = uy / L, ny = -ux / L; // a lit edge along the top of the upper arm, fur strokes on the forearm
        P.l(sx + ux * 0.15 - nx * 4.2, sy + uy * 0.15 - ny * 4.2, sx + ux * 0.8 - nx * 3.6, sy + uy * 0.8 - ny * 3.6, 0.8, lt); strokes(P, R, (el[0] + hand[0]) / 2, (el[1] + hand[1]) / 2, 2.4, 2.4, dk, 5, 1.6, 0.6); }
      if (T >= 3) for (const f of [0.74]) { const bx = el[0] + (hand[0] - el[0]) * f, by2 = el[1] + (hand[1] - el[1]) * f, ux = (hand[0] - el[0]) * 0.04, uy = (hand[1] - el[1]) * 0.04; // iron bands round the forearm
        capB(P, bx - ux, by2 - uy, bx + ux, by2 + uy, 4.7, 4.5, near ? '#5c626c' : '#3e424a'); P.l(bx - ux - 3.6, by2 - uy - 1.4, bx - ux + 1.2, by2 - uy - 3.2, 0.6, near ? STEEL : STEEL_D); }
      erB(g, hand[0] + 1, hand[1] + 0.5, 4.6, 3.6, 0, near ? skinD : sh(skinD, -0.2)); // a big leathery fist, knuckles down
      for (let i = 0; i < 3; i++) P.l(hand[0] - 0.6 + i * 1.8, hand[1] + (up ? -2.6 : 2.4), hand[0] + 0.4 + i * 1.8, hand[1] + (up ? -1 : 1), 0.7, near ? skin : skinD);
      return hand; };
    legF(hpx - 1, ph + Math.PI, dk, false); const handFar = armF(ph, dk, false);
    // body: rump, the great sloping back and the shoulder mass, a dark leathery chest
    erB(g, hpx + 1, hpy - 2, 9.5, 9.5, 0, fur);
    erB(g, (shx + hpx) / 2 + 1, (shy + hpy) / 2 - 1, 15.5, 11.5, Math.atan2(shy - hpy, shx - hpx) + 0.05, fur);
    erB(g, shx - 2, shy + 1.5, 11, 10, -0.3, fur); // the shoulder hump
    { const a = Math.atan2(shy - hpy, shx - hpx), mx = (shx + hpx) / 2, my = (shy + hpy) / 2; // light along the top of the back; a silverback's grizzled saddle
      g.save(); g.beginPath(); g.ellipse(mx + 1, my - 1, 15.5, 11.5, a + 0.05, 0, 7); g.ellipse(hpx + 1, hpy - 2, 9.5, 9.5, 0, 0, 7); g.clip();
      if (T >= 2) { erB(g, mx - 4, my - 7, 10.5, 5.5, a, sh(silver, -0.3)); erB(g, mx - 4.4, my - 7.8, 9.5, 4.2, a, silver); strokes(P, R, mx - 3, my - 6.5, 10, 4, sh(silver, -0.45), 22, 1.6, 0.6); strokes(P, R, mx - 3, my - 7.5, 9, 3, '#d8d8de', 8, 1.2, 0.5); }
      else for (let i = 0; i < 9; i++) { const t = i / 8, x = hpx - 6 + (shx - hpx + 2) * t, y = hpy - 9.5 + (shy - hpy - 1) * t - Math.sin(t * Math.PI) * 4.5; P.l(x, y, x + 2.4, y - 0.4, 0.7, lt); }
      g.restore(); }
    strokes(P, R, (shx + hpx) / 2 + 1, (shy + hpy) / 2 + 1, 13, 8, dk, 34, 2, 0.7);
    erB(g, shx + 7.4, shy + 9, 4.4, 6.8, 0.2, skinD); erB(g, shx + 7.8, shy + 8.6, 3.6, 6, 0.2, skin); // the leathery chest, under the chin
    P.l(shx + 5, shy + 6.4, shx + 10, shy + 7.4, 0.7, skinD); P.l(shx + 5.4, shy + 11, shx + 9.6, shy + 11.6, 0.6, skinD); erB(g, shx + 7, shy + 5.4, 2, 1, 0.2, skinL); // pectorals
    if (T >= 2) { P.l(hpx + 6, hpy - 9, hpx + 10, hpy - 4, 0.7, '#b07070'); P.l(shx - 6, shy + 6, shx - 2, shy + 11, 0.7, '#b07070'); }
    legF(hpx + 2, ph, fur, true);
    // head: low and forward between the shoulders, with a crest on top, a heavy brow, small deep-set eyes and a jutting muzzle
    const hx = shx + 9 + (slam ? 2 : 0), hy = shy - 2 + (slam ? 3 : 0) - (up ? 1 : 0), roar = up || slam;
    erB(g, hx - 1, hy - 1, 6.5, 6.4, 0, fur);
    P.p([[hx - 6, hy - 3], [hx - 2.6, hy - 10.6], [hx + 1, hy - 5.6]], fur); P.l(hx - 5.2, hy - 4, hx - 2.4, hy - 9.6, 0.7, lt); // the sagittal crest
    erB(g, hx + 2.6, hy + 1.2, 5.2, 4.6, 0, skinD); erB(g, hx + 2.8, hy + 0.8, 4.5, 4, 0, skin); // face
    P.l(hx - 0.6, hy - 2.6, hx + 6.6, hy - 2.2, 1.6, skinD); P.l(hx - 0.2, hy - 3.2, hx + 6, hy - 2.9, 0.6, skinL); // brow ridge
    P.e(hx + 2.6, hy - 1.1, 0.9, 0.7, '#140c0a'); P.px(hx + 2.8, hy - 1.3, T >= 3 ? '#ff6a2a' : '#d8a040'); // small deep eye
    erB(g, hx + 6, hy + 2.6, 3.2, 3, 0, skin); P.e(hx + 7.4, hy + 1.6, 0.9, 0.6, '#1a100c'); P.e(hx + 7.2, hy + 1.5, 0.4, 0.3, skinL); // muzzle, nostril
    if (roar) { P.p([[hx + 3, hy + 3.4], [hx + 9, hy + 3.4], [hx + 8, hy + 7.6], [hx + 3.6, hy + 6.6]], '#5a1414'); P.p([[hx + 3.8, hy + 3.4], [hx + 4.6, hy + 5.8], [hx + 5.2, hy + 3.4]], BONE); P.p([[hx + 7, hy + 3.4], [hx + 7.6, hy + 5.6], [hx + 8.2, hy + 3.4]], BONE); P.p([[hx + 5, hy + 7], [hx + 5.6, hy + 5.4], [hx + 6.2, hy + 7]], BONE); }
    else P.l(hx + 3.6, hy + 4.4, hx + 8, hy + 4.2, 0.6, '#1a100c');
    P.e(hx - 3.8, hy + 0.4, 1.3, 1.7, skinD); // ear
    if (T >= 3) { for (const [x1, y1, x2, y2] of [[hx + 1, hy + 0.4, hx + 4, hy + 1.2], [hx + 1, hy + 2.2, hx + 4.4, hy + 2.8]]) P.l(x1, y1, x2, y2, 0.7, '#c02a2a'); // war paint
      for (let i = 0; i < 5; i++) P.p([[hx - 4 + i * 1.8, hy - 6.4 + Math.abs(i - 2) * 0.5], [hx - 3.4 + i * 1.8, hy - 9.4 + Math.abs(i - 2) * 0.6], [hx - 2.8 + i * 1.8, hy - 6.4 + Math.abs(i - 2) * 0.5]], BONE); P.l(hx - 4.4, hy - 6, hx + 4.6, hy - 5.6, 1, '#8a6a3a'); } // bone crown
    const hand = armF(ph + Math.PI, fur, true);
    g.setTransform(1, 0, 0, 1, 0, 0);
    const F = frame(fin(c, 331 + T + (pose.walk || 0) + (pose.atk || 0) * 3, 0.14), 32 * k, (gy + 10) * k, (gy - hy + 12) * k, (hx + 3) * k, (hy + 10) * k, 8 * k);
    F.grip = [(hand[0] + 1 - 32) * k, (hand[1] + 0.5 - gy) * k]; F.gripF = [(handFar[0] + 1 - 32) * k, (handFar[1] + 0.5 - gy) * k]; // (the fists, relative to the anchor: a tree club's grip, js/props.js)
    return F;
  }
  A.register('beast_ape', (p, t) => ape(p, t));

  // ---- GIANT SCORPION (rare): a plated body on eight jointed legs, two big pincers, and a segmented tail arched over the back
  // ending in a bulb and a hooked sting. Basic attack snaps the pincers; the 'tail' variant drives the sting forward over its
  // head. T1 desert sand · T2 Deathstalker (black, a blood-red sting) · T3 Emperor (blue-black gloss, gold-edged plates, a
  // venom-green sting)
  function scorpion(pose, tier) {
    const T = tier, s = 1 + (T - 1) * 0.1, k = K * s * G.artScale('beast_scorpion', T);
    const [c, g] = A.canvas(Math.ceil(66 * k), Math.ceil(42 * k)), P = A.pen(g); g.scale(k, k);
    const R = A.rng(361 + T * 7), ph = (pose.walk || 0) * Math.PI / 2, sw = Math.sin(ph), cw = Math.cos(ph);
    const atk = pose.atk || 0, sting = pose.atkVar === 'tail' && atk, pinch = atk && !sting;
    const gy = 39, by = 31 - Math.abs(cw) * 0.3, ox = pinch === true && atk === 2 ? 2 : 0;
    const PALS = [{ sh: '#b8924c', dk: '#7a5a2a', lt: '#e0c080', st: '#3a2614' }, { sh: '#36302e', dk: '#1e1a1a', lt: '#5e5450', st: '#b0201c' }, { sh: '#262a3e', dk: '#12141e', lt: '#4e587a', st: '#7dff4a' }];
    const pal = PALS[T - 1], shell = pal.sh, dk = pal.dk, lt = pal.lt, edge = T >= 3 ? '#d8b048' : lt;
    // legs: four a side, each rising to a knee above the body, then down to a fine foot. Far set darker, drawn first.
    const legs = (col, near) => { for (let i = 0; i < 4; i++) { const x = 21 + i * 5 + ox, p = ph + i * Math.PI / 2 + (near ? Math.PI : 0), st = Math.sin(p), lift = Math.max(0, Math.cos(p)) * 1.4;
      const sp = (i - 1.5) * 5.2, ft = [x + sp * 1.15 + st * 1.8, gy - 0.6 - lift], kn = [x + sp * 0.62 + st * 0.8, by - (near ? 1.4 : 3.2)];
      limbB(P, [x, by + (near ? 2.4 : 0.6)], kn, 1.15, 0.95, col, near); limbB(P, kn, ft, 0.95, 0.5, col, near); P.px(kn[0] - 0.3, kn[1] - 0.9, near ? lt : col); } };
    // tail: five segments arching up and over, then the bulb and the sting
    const tl = sting ? (atk === 1 ? [[16, by - 2], [5, by - 14], [9, by - 27], [21, by - 31], [27, by - 29], [31, by - 25]] : [[16, by - 2], [11, by - 16], [20, by - 26], [33, by - 26], [44, by - 21], [53, by - 15]])
      : [[16, by - 2], [8, by - 12], [11, by - 24], [21, by - 28], [29, by - 25], [32, by - 19]];
    legs(dk, false);
    for (let i = 0; i < tl.length - 1; i++) { const [x, y] = tl[i], [x2, y2] = tl[i + 1], r = 3.1 - i * 0.28;
      limbB(P, [x + ox * 0.5, y], [x2 + ox * 0.5, y2], r, r - 0.25, shell, true); erB(g, x2 + ox * 0.5, y2, r - 0.1, r - 0.1, 0, dk); erB(g, x2 + ox * 0.5 - 0.4, y2 - 0.4, r - 0.8, r - 0.8, 0, shell);
      P.px(x2 + ox * 0.5 - r * 0.5, y2 - r * 0.6, edge); }
    { const [bx2, by2] = tl[tl.length - 1], [px2, py2] = tl[tl.length - 2], a = Math.atan2(by2 - py2, bx2 - px2) + 0.5, X = bx2 + ox * 0.5;
      erB(g, X + Math.cos(a) * 2.6, by2 + Math.sin(a) * 2.6, 3.4, 2.6, a, dk); erB(g, X + Math.cos(a) * 2.4, by2 + Math.sin(a) * 2.4 - 0.4, 2.8, 2, a, shell); // the venom bulb
      const tx = X + Math.cos(a) * 5.4, ty = by2 + Math.sin(a) * 5.4, a2 = a + 1.1; // the hooked sting
      P.p([[tx - Math.sin(a) * 1.2, ty + Math.cos(a) * 1.2], [tx + Math.cos(a2) * 4.6, ty + Math.sin(a2) * 4.6], [tx + Math.sin(a) * 1, ty - Math.cos(a) * 1]], pal.st);
      if (T >= 3) P.px(tx + Math.cos(a2) * 4.6, ty + Math.sin(a2) * 4.6 + 0.8, '#c8ff8a'); }
    // body: the plated back (seven segments, lit edges) and the head shield in front
    erB(g, 28 + ox, by - 1, 13.4, 5.8, 0, dk); erB(g, 27.8 + ox, by - 1.5, 12.8, 5.1, 0, shell); erB(g, 27 + ox, by - 4, 10, 1.6, 0, lt); // plated body
    for (let i = 0; i < 7; i++) { const x = 17.4 + i * 3.2 + ox, top = by - 6 + Math.abs(i - 3) * 0.25; P.l(x, top + 0.3, x + 0.5, by + 3, 0.6, dk); P.l(x + 0.5, top, x + 2.8, top - 0.1, 0.65, edge); }
    erB(g, 41.6 + ox, by - 1.4, 6.2, 4.6, 0, dk); erB(g, 41.4 + ox, by - 1.9, 5.6, 3.9, 0, shell); P.l(37.4 + ox, by - 5.4, 45.4 + ox, by - 4.4, 0.7, edge); // the head shield
    for (let i = 0; i < 3; i++) P.px(43.2 + i * 1 + ox, by - 4 + (i % 2) * 0.5, '#0c0808'); // eye beads
    erB(g, 30 + ox, by + 3.4, 11.4, 1.6, 0, sh(shell, -0.2));
    // pincers: a jointed arm forward from the head, a big swollen claw, two fingers that gape on the wind-up and snap shut
    const claw = (dy, col, near) => { const reach = pinch ? (atk === 1 ? -1 : 5) : sw * 0.8, gape = pinch && atk === 1 ? 1 : 0.15;
      const sh0 = [45 + ox, by - 0.5 + dy], el = [49 + ox + reach * 0.4, by - 6 + dy], wr = [53 + ox + reach, by - 3.4 + dy];
      limbB(P, sh0, el, 1.8, 1.6, col, near); limbB(P, el, wr, 1.7, 1.9, col, near);
      erB(g, wr[0] + 3, wr[1], 4.6, 3.2, -0.15, sh(col, -0.3)); erB(g, wr[0] + 2.8, wr[1] - 0.5, 3.9, 2.6, -0.15, col); // the swollen hand of the claw
      if (near) erB(g, wr[0] + 2.2, wr[1] - 1.6, 2.4, 0.9, -0.15, edge);
      P.p([[wr[0] + 6, wr[1] - 2.4], [wr[0] + 11.6, wr[1] - 2.2 - gape * 3], [wr[0] + 11.4, wr[1] - 1.2 - gape * 3], [wr[0] + 6.8, wr[1] - 0.6]], col); // fixed finger
      P.p([[wr[0] + 5.6, wr[1] + 0.8], [wr[0] + 10.8, wr[1] + 1 + gape * 3], [wr[0] + 10.6, wr[1] + 1.9 + gape * 3], [wr[0] + 6, wr[1] + 2.2]], sh(col, -0.22)); // movable finger
      for (let i = 0; i < 3; i++) P.px(wr[0] + 7.4 + i * 1.3, wr[1] - 0.9 - gape * (0.6 + i * 0.5), near ? '#e8dcc0' : sh('#e8dcc0', -0.3)); }; // serrated inner edge
    claw(-1.2, dk, false);
    legs(shell, true);
    claw(1, shell, true);
    g.setTransform(1, 0, 0, 1, 0, 0);
    return frame(fin(c, 361 + T + (pose.walk || 0) + (pose.atk || 0) * 3 + (sting ? 7 : 0)), 30 * k, gy * k, (gy - 6) * k, 46 * k, (by - 2) * k, 7 * k);
  }
  A.register('beast_scorpion', (p, t) => scorpion(p, t), { atkVars: ['tail'] });


  // ---- the wurm's burrow and tunnels (drawn by the battle: fx.js) ----
  // hole(ctx, x, y, part, col): the burrow at a ground point. 'back' = the far rim and the dark opening (under the wurm),
  // 'front' = the shadowed near half of the opening and the broken-earth lip (over the wurm's base, hiding the cut).
  // trail(): a ridge of turned earth that follows the wurm underground (a ground-layer effect that fades once it surfaces).
  G.WurmFx = (() => {
    const cache = new Map(), RX = 15, RY = 5.5;
    const mixc = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), css = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
    const pal = (col) => ({ mid: css(mixc(col, [0, 0, 0], 0.12)), dark: css(mixc(col, [0, 0, 0], 0.45)), deep: css(mixc(col, [10, 4, 0], 0.78)), light: css(mixc(col, [255, 245, 225], 0.28)), clod: css(mixc(col, [0, 0, 0], 0.28)) });
    const rows = (g, cx, cy, rx, ry, fill, y0 = -1e9, y1 = 1e9) => { // a crisp ellipse, row by row, limited to rows y0..y1 (relative)
      for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++) { if (dy < y0 || dy > y1) continue; const q = 1 - (dy / ry) ** 2; if (q <= 0) continue; const w = rx * Math.sqrt(q);
        g.fillStyle = fill; g.fillRect(Math.round(cx - w), Math.round(cy + dy), Math.max(1, Math.round(w * 2)), 1); } };
    function build(part, col) {
      const P2 = pal(col), W = RX * 2 + 14, H = RY * 2 + 14, [cv, g] = A.canvas(W, H), cx = W / 2, cy = H / 2, Rr = A.rng(7 + (part === 'front' ? 3 : 0));
      if (part === 'back') {
        rows(g, cx, cy - 0.5, RX + 4.5, RY + 3, P2.dark, -99, 0); rows(g, cx, cy - 1, RX + 3.5, RY + 2.2, P2.mid, -99, 0); // the far rim, heaped up
        rows(g, cx, cy - 2.2, RX + 2, RY + 1.2, P2.light, -99, -RY - 1.6);
        rows(g, cx, cy, RX, RY, P2.deep); rows(g, cx, cy - 0.6, RX - 1.5, RY - 1.6, '#0c0604', -99, 1); // the opening: the far wall, then the black throat
        for (let i = 0; i < 9; i++) { const a = Math.PI + (i + 0.5) / 9 * Math.PI, x = cx + Math.cos(a) * (RX + 2.5), y = cy + Math.sin(a) * (RY + 1.6) - 0.5; g.fillStyle = i % 3 ? P2.clod : P2.light; g.fillRect(Math.round(x), Math.round(y), 2, i % 2 ? 1 : 2); }
      } else {
        g.globalAlpha = 0.78; rows(g, cx, cy, RX - 0.5, RY - 0.4, '#0c0604', 0, 99); g.globalAlpha = 1; // the base of the body sinks into the dark
        for (let dy = 0; dy <= RY + 3; dy++) { // the near lip: a band of broken earth round the front of the opening
          const q1 = 1 - (dy / (RY + 3)) ** 2, q0 = dy < RY ? 1 - (dy / RY) ** 2 : 0; if (q1 <= 0) continue;
          const wo = (RX + 4) * Math.sqrt(q1), wi = q0 > 0 ? RX * Math.sqrt(q0) : 0;
          g.fillStyle = dy >= RY + 1.5 ? P2.dark : dy <= RY * 0.55 ? P2.light : P2.mid;
          g.fillRect(Math.round(cx - wo), cy + dy, Math.round(wo - wi), 1); g.fillRect(Math.round(cx + wi), cy + dy, Math.round(wo - wi), 1); }
        for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI, x = cx + Math.cos(a) * (RX + 2 + Rr() * 2), y = cy + Math.sin(a) * (RY + 1.2 + Rr()); g.fillStyle = Rr() < 0.25 ? '#8a8a84' : Rr() < 0.5 ? P2.light : P2.clod; g.fillRect(Math.round(x), Math.round(y), Rr() < 0.5 ? 2 : 1, Rr() < 0.4 ? 2 : 1); } // clods and pebbles
      }
      return { cv, ox: Math.round(cx), oy: Math.round(cy) };
    }
    const get = (part, col) => { const k = part + col.join(','); let h = cache.get(k); if (!h) cache.set(k, (h = build(part, col))); return h; };
    function hole(ctx, x, y, part, col, alpha = 1) { const h = get(part, col); if (alpha < 1) ctx.globalAlpha = alpha; ctx.drawImage(h.cv, Math.round(x) - h.ox, Math.round(y) - h.oy); if (alpha < 1) ctx.globalAlpha = 1; }
    // the tunnel ridge: painted once into its own layer as the wurm moves, so drawing it each frame is one image. It is a
    // ridge of the ground the wurm pushes up: coloured from the ground right there (turf on grass, snow on snow, ash on ash),
    // as wide as the wurm's body, shaded so it stands up from the field
    const BODY_R = 6.2 * K * 1.05; // the wurm's body radius on the field
    function trail(W, H, col, T) {
      const [cv, g] = A.canvas(W, H); let last = null, n = 0, endT = null;
      const px = T && T.groundRGB ? T.groundRGB : null; // the ground's own pixels (grass, snow, ash, cave floor...)
      const colAt = (x, y) => { if (!px) return col; let r = 0, gg = 0, b = 0, m = 0; // the ground's tone round (x, y)
        for (let yy = Math.round(y) - 3; yy <= Math.round(y) + 3; yy += 2) for (let xx = Math.round(x) - 4; xx <= Math.round(x) + 4; xx += 2) { if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const q = px(xx, yy); r += q[0]; gg += q[1]; b += q[2]; m++; }
        return m ? [r / m, gg / m, b / m] : col; };
      const tone = (c, f, warm = 0) => `rgb(${Math.max(0, Math.min(255, c[0] * f + warm)) | 0},${Math.max(0, Math.min(255, c[1] * f + warm * 0.6)) | 0},${Math.max(0, Math.min(255, c[2] * f)) | 0})`;
      const R = BODY_R, RYr = R * 0.46;
      const o = {
        colAt,
        add(x, y) { if (last && Math.hypot(x - last[0], y - last[1]) < 2.2) return; const steps = last ? Math.max(1, Math.round(Math.hypot(x - last[0], y - last[1]) / 2.2)) : 1;
          for (let s = 1; s <= steps; s++) { const px = last ? last[0] + (x - last[0]) * s / steps : x, py = last ? last[1] + (y - last[1]) * s / steps : y; n++;
            const c = colAt(px, py + R * 0.9); // sample just outside the ridge's own footprint
            rows(g, px, py + 1.6, R + 0.6, RYr + 0.6, tone(c, 0.58)); // its shadowed flanks
            rows(g, px, py + 0.4, R - 0.4, RYr - 0.2, tone(c, 0.92)); // the ridge
            rows(g, px, py - 0.8, R * 0.72, RYr * 0.55, tone(c, 1.06, 6));
            rows(g, px, py - 1.6, R * 0.42, RYr * 0.22, tone(c, 1.22, 12)); // its lit crest
            if (n % 4 === 0) { g.fillStyle = tone(c, 0.42); g.fillRect(Math.round(px) + (n % 8 ? -2 : 2), Math.round(py) - 1, 1, 2); } // cracks along the crest
            if (n % 3 === 0) { const sd = n % 2 ? 1 : -1; g.fillStyle = n % 5 ? tone(c, 0.7) : tone(c, 1.15, 8); g.fillRect(Math.round(px + (n % 7 - 3)), Math.round(py + sd * (RYr + 1.8)), 2, 1); } } // turned clods
          last = [x, y]; },
        end(t) { endT = t; },
        draw(ctx, bt) { if (endT != null && bt - endT > 7) return false; const a = endT == null ? 1 : Math.max(0, 1 - Math.max(0, bt - endT - 4) / 3); // stays a while, then settles away
          if (a < 1) ctx.globalAlpha = a; ctx.drawImage(cv, 0, 0); if (a < 1) ctx.globalAlpha = 1; },
      };
      return o;
    }

    // ---- the dive: it arcs over and goes down HEADFIRST into a new hole a little way ahead; the body follows the same
    // arch like a train on a track (a serpent pouring itself across), and last the tail whips out of the old hole and in.
    // Drawn in the field's own pixels, back to front: both holes' far halves, the arch, then both near lips
    const PAL = { body: '#6a3a8a', dk: '#3a1e50', lt: '#a070c8', belly: '#c8a0c8', bellyD: '#a67aa8', plate: '#b48ae0', plateL: '#e8d4ff' };
    const disc = (ctx, x, y, r, fill) => { ctx.fillStyle = fill; const ry = Math.max(0.5, r); for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++) { const q = 1 - (dy / ry) ** 2; if (q <= 0) continue; const w = r * Math.sqrt(q); ctx.fillRect(Math.round(x - w), Math.round(y + dy), Math.max(1, Math.round(w * 2)), 1); } };
    function archPath(dv) { // arc-length samples of the arch in (fraction across, height)
      if (dv._path) return dv._path;
      const H = dv.H, bez = (t) => { const u = 1 - t, b0 = u * u * u, b1 = 3 * u * u * t, b2 = 3 * u * t * t, b3 = t * t * t; return [b1 * -0.08 + b2 * 1.08 + b3, (b1 + b2) * 1.3 * H]; };
      const D = Math.hypot(dv.x1 - dv.x0, dv.y1 - dv.y0) || 1, pts = []; let acc = 0, prev = null;
      for (let i = 0; i <= 120; i++) { const [f, z] = bez(i / 120), sx = f * D, p = { f, z, s: 0 }; if (prev) acc += Math.hypot(sx - prev.f * D, z - prev.z); p.s = acc; pts.push(p); prev = p; }
      return (dv._path = { pts, S: acc, D });
    }
    function archAt(dv, s) { // the screen point at arc length s along the arch (null when it's underground)
      const P = archPath(dv); if (s < 0 || s > P.S) return null;
      let lo = 0, hi = P.pts.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P.pts[m].s < s) lo = m; else hi = m; }
      const a = P.pts[lo], b = P.pts[hi], k = (s - a.s) / ((b.s - a.s) || 1), f = a.f + (b.f - a.f) * k, z = a.z + (b.z - a.z) * k;
      return { x: dv.x0 + (dv.x1 - dv.x0) * f, y: dv.y0 + (dv.y1 - dv.y0) * f - z, z };
    }
    // where the head is along the arch at battle time bt (it starts upright, already part-way over), and the body's length
    const diveHead = (dv, bt) => { const P = archPath(dv), e = Math.max(0, Math.min(1, (bt - dv.t0) / dv.dur)), h0 = P.S * 0.5; // (it starts with its head at the top of the arch)
      return h0 + (P.S + dv.Lb - h0) * Math.pow(e, 1.45); }; // slow as the head arcs over, fastest as the tail whips in
    function arch(ctx, dv, bt) {
      const P = archPath(dv), h = diveHead(dv, bt), Lb = dv.Lb, col = dv.col, R = BODY_R, step = 2;
      hole(ctx, dv.x0, dv.y0, 'back', col); if (h > P.S * 0.55) hole(ctx, dv.x1, dv.y1, 'back', col);
      const cxm = (dv.x0 + dv.x1) / 2, cym = (dv.y0 + dv.y1) / 2 - dv.H * 0.45, sm = [];
      for (let b = Math.max(0, Lb - h); b <= Lb; b += step) { // b: along the body from the tail (0) to the head (Lb)
        const s = h - (Lb - b), q = archAt(dv, s); if (!q) continue;
        const q2 = archAt(dv, Math.min(P.S, s + 1)) || archAt(dv, s - 1) || q, tx0 = q2.x - q.x, ty0 = q2.y - q.y, tl = Math.hypot(tx0, ty0) || 1, tx = tx0 / tl * (q2 === q ? 1 : 1), ty = ty0 / tl;
        let nx = -ty, ny = tx; if ((cxm - q.x) * nx + (cym - q.y) * ny < 0) { nx = -nx; ny = -ny; } // +n: the inside of the arch (the belly)
        const wob = Math.sin(b * 0.085 - bt * 15) * 1.6, fr = b / Lb; // a serpent's ripple travelling down it
        const r = R * (0.3 + 0.7 * Math.min(1, fr / 0.22)) * (fr > 0.93 ? 1 + (fr - 0.93) * 3.5 : 1);
        sm.push({ x: q.x + nx * wob, y: q.y + ny * wob, r, nx, ny, tx, ty, fr, b, z: q.z }); }
      for (const p of sm) disc(ctx, p.x, p.y + 0.8, p.r + 1, PAL.dk);
      for (const p of sm) { disc(ctx, p.x, p.y, p.r, PAL.body); if (p.fr < 0.92) disc(ctx, p.x + p.nx * p.r * 0.5, p.y + p.ny * p.r * 0.5, p.r * 0.48, PAL.belly); disc(ctx, p.x - p.nx * p.r * 0.42, p.y - p.ny * p.r * 0.42 - 0.5, p.r * 0.3, PAL.lt); }
      ctx.lineWidth = 1;
      for (const p of sm) { const i = Math.round(p.b / step); if (p.fr > 0.9 || p.fr < 0.06) continue;
        if (i % 3 === 0) { ctx.strokeStyle = PAL.dk; ctx.beginPath(); ctx.moveTo(p.x - p.nx * p.r * 0.95, p.y - p.ny * p.r * 0.95); ctx.lineTo(p.x + p.nx * p.r * 0.9, p.y + p.ny * p.r * 0.9); ctx.stroke(); } // rings
        if (i % 7 === 0) { const bx0 = p.x - p.nx * p.r * 0.85, by0 = p.y - p.ny * p.r * 0.85, hh = 3.6 * K; ctx.fillStyle = PAL.plate; ctx.beginPath(); ctx.moveTo(bx0 - p.tx * 2.4, by0 - p.ty * 2.4); ctx.lineTo(bx0 - p.nx * hh, by0 - p.ny * hh); ctx.lineTo(bx0 + p.tx * 2.4, by0 + p.ty * 2.4); ctx.fill(); // crystal plates on the outside
          ctx.fillStyle = '#c8f05a'; ctx.fillRect(Math.round(p.x - p.nx * p.r * 0.4), Math.round(p.y - p.ny * p.r * 0.4), 1, 1); } }
      const hd = sm.length && sm[sm.length - 1].fr > 0.98 && sm[sm.length - 1].z > R * 2.2 ? sm[sm.length - 1] : null; // (going down the hole: the beak is already in the ground)
      if (hd) { // its head leads the dive, jaws shut into a beak, eyes along the crown
        const r = hd.r, mx = hd.x + hd.tx * r * 0.6, my = hd.y + hd.ty * r * 0.6, L = r * 1.6;
        ctx.fillStyle = PAL.dk; ctx.beginPath(); ctx.moveTo(mx + hd.nx * (r + 1), my + hd.ny * (r + 1)); ctx.lineTo(mx + hd.tx * (L + 1.5), my + hd.ty * (L + 1.5)); ctx.lineTo(mx - hd.nx * (r + 1), my - hd.ny * (r + 1)); ctx.fill();
        ctx.fillStyle = PAL.body; ctx.beginPath(); ctx.moveTo(mx + hd.nx * r, my + hd.ny * r); ctx.lineTo(mx + hd.tx * L, my + hd.ty * L); ctx.lineTo(mx - hd.nx * r, my - hd.ny * r); ctx.fill();
        ctx.strokeStyle = BONE; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + hd.tx * L * 0.85, my + hd.ty * L * 0.85); ctx.stroke(); // the teeth meeting along the seam
        for (let i = 0; i < 3; i++) { const ex = hd.x - hd.tx * r * 0.2 - hd.nx * r * (0.3 + i * 0.22), ey = hd.y - hd.ty * r * 0.2 - hd.ny * r * (0.3 + i * 0.22); ctx.fillStyle = '#d8ff6a'; ctx.fillRect(Math.round(ex), Math.round(ey), 1, 1); } }
      else if (!sm.length || sm[sm.length - 1].fr <= 0.98) { /* the head is already down the new hole */ }
      hole(ctx, dv.x0, dv.y0, 'front', col); if (h > P.S * 0.55) hole(ctx, dv.x1, dv.y1, 'front', col);
      return h;
    }

    // ---- the catch: a small victim it can kill outright is clamped in the jaws, lifted, tipped back into the maw and
    // swallowed (a bulge travels down the throat). gulp = { t, pf: the victim's frame, dx, dy: where it stood (local), pface }
    const GULP = { snap: 0.16, lift: 0.62, swallow: 0.86, end: 1.36 }, gcache = {};
    const gulpFrames = (tier) => gcache[tier] || (gcache[tier] = [wurm({ gulp: 1, walk: 0, tier }, tier), wurm({ gulp: 2, walk: 0, tier }, tier)]);
    function gulpFrame(u) { const g = u.gulp, S = u.spr; if (!g) return null; const gf = gulpFrames(S.tier || 1);
      return g.t < GULP.snap ? S.atk[1] : g.t < GULP.lift ? gf[0] : g.t < GULP.swallow ? gf[1] : S.walk[0]; }
    function drawGulp(c, u, f, part) { // inside the wurm's own transform: x forward from its burrow, y up negative
      const g = u.gulp; if (!g) return; const t = g.t, pf = g.pf;
      const preyLayer = t >= GULP.snap && t < GULP.lift ? 'front' : 'back'; // dangling from the jaws it hangs in front of the neck
      if (part === preyLayer && pf && t < GULP.swallow) { // the victim: bitten where it stood, then hanging from the jaws, then sliding in
        let x, y, rotA = 0, sc = 1, clip = null; const mw = f.maw || { x: 40, y: -40, mx: 30, my: -40, a: 0 };
        if (t < GULP.snap) { x = g.dx; y = g.dy; }
        else if (t < GULP.lift) { const k = Math.min(1, (t - GULP.snap) / 0.14), sw = Math.sin(t * 22) * 0.12; // whipped up off its feet, dangling from the clamped jaws
          const hx = mw.x, hy = mw.y + pf.ay * 0.92; x = g.dx + (hx - g.dx) * k; y = g.dy + (hy - g.dy) * k; rotA = sw * k; }
        else { const k = Math.min(1, (t - GULP.lift) / (GULP.swallow - GULP.lift)); // flipped head-down into the open maw, sliding in out of sight
          x = mw.mx; y = mw.my - pf.ay + pf.ay * 0.95 * k * k; sc = -1; clip = mw.my + 1; }
        c.save(); if (clip != null) { c.beginPath(); c.rect(-400, -600, 800, 600 + clip); c.clip(); }
        c.translate(x, y); if (rotA) c.rotate(rotA); c.scale(g.pface < 0 ? -1 : 1, sc); c.drawImage(pf.c, -Math.round(pf.ax), -Math.round(pf.ay)); c.restore(); }
      if (part === 'front' && t >= GULP.swallow && f.spine && f.spine.length > 2) { // the gulp: a bulge sliding down the throat into the ground
        const k = Math.min(1, (t - GULP.swallow) / (GULP.end - GULP.swallow)), sp = f.spine, pos = (1 - k) * (sp.length - 1), i = Math.floor(pos), fr = pos - i, a = sp[Math.min(sp.length - 1, i)], b = sp[Math.min(sp.length - 1, i + 1)];
        const x = a[0] + (b[0] - a[0]) * fr, y = a[1] + (b[1] - a[1]) * fr, r = (a[2] + (b[2] - a[2]) * fr) * 1.3;
        if (y < -r * 0.3) { disc(c, x, y + 0.6, r + 1, PAL.dk); disc(c, x, y, r, PAL.body); disc(c, x - r * 0.3, y - r * 0.35, r * 0.45, PAL.lt); disc(c, x + r * 0.25, y + r * 0.3, r * 0.3, PAL.belly); } }
    }
    return { hole, trail, RX, RY, arch, diveHead, archPath, gulpFrames, gulpFrame, drawGulp, GULP, BODY_R };
  })();

  // ================================================================ UNITS
  const U = {
    giant_rats: { foot: [1, 'paw'], name: 'Giant Rats', race: 'Beasts', cls: 'assassin', rarity: 'common', count: 3, hp: 6, atk: 2, armor: 0, range: 8, speed: 48, aspd: 0.7, cost: 1,
      sprite: 'beast_rat', weapon: 'bite', rad: 4, tameable: true, onHit: { status: 'poison', dur: 2, power: 0.6, chance: 0.3 }, biomes: ['caves', 'styx'],
      ability: { id: 'scurry', mana: 45, name: 'Plague Scurry', desc: 'Darts at the most wounded enemy nearby and bites, poisoning it.', up: ['T2: Stronger, longer poison.', 'T3: The plague spreads to 2 more nearby enemies.'] } },
    wolves: { foot: [2, 'paw'], name: 'Wolves', race: 'Beasts', cls: 'brawler', rarity: 'common', count: 3, hp: 9, atk: 3, armor: 0, range: 10, speed: 46, aspd: 0.85, cost: 1,
      sprite: 'beast_wolf', weapon: 'bite', rad: 5, tameable: true, biomes: ['forest', 'tundra'],
      ability: { id: 'howl', mana: 50, name: 'Pack Howl', desc: 'Nearby allies attack 40% faster for a few seconds.', up: ['T2: Also +25% move speed and +20% damage.', 'T3: The howl also stuns nearby enemies with fear.'] } },
    wild_boars: { foot: [2, 'paw'], name: 'Wild Boars', race: 'Beasts', cls: 'tank', rarity: 'common', count: 2, hp: 16, atk: 3, armor: 15, range: 10, speed: 36, aspd: 1.1, cost: 1,
      sprite: 'beast_boar', weapon: 'bite', rad: 6, tameable: true, biomes: ['forest'],
      ability: { id: 'tusk_charge', mana: 50, name: 'Tusk Charge', desc: 'Charges in a line, goring and knocking back everything in the way.', up: ['T2: The target is stunned.', 'T3: Longer, harder charge with iron tusks (2.5× damage).'] } },
    giant_spiders: { foot: [1, 'claw'], name: 'Giant Spiders', race: 'Beasts', cls: 'support', rarity: 'common', count: 2, hp: 9, atk: 2, armor: 5, range: 9, speed: 40, aspd: 0.9, cost: 1,
      sprite: 'beast_spider', weapon: 'bite', rad: 6, tameable: true, onHit: { status: 'poison', dur: 2, power: 1, chance: 0.5 }, biomes: ['caves', 'forest'],
      ability: { id: 'web', mana: 50, name: 'Web Spit', desc: 'Spits a sticky web that roots the target in place.', up: ['T2: The web splashes, rooting nearby enemies too.', 'T3: Venom-soaked web poisons everything it catches.'] } },
    brown_bear: { foot: [4, 'paw'], name: 'Brown Bear', race: 'Beasts', cls: 'tank', rarity: 'uncommon', count: 1, hp: 48, atk: 7, armor: 15, range: 12, speed: 30, aspd: 1.2, cost: 2,
      sprite: 'beast_bear', weapon: 'bite', rad: 10, tameable: true, biomes: ['forest', 'tundra'],
      ability: { id: 'ferocious_roar', mana: 55, name: 'Ferocious Roar', desc: 'Rears up and roars: +25 armor and +40% damage for 4s.', up: ['T2: The roar stuns adjacent enemies.', 'T3: Also heals 25% HP.'] } },
    ice_wolves: { foot: [2, 'paw'], name: 'Ice Wolves', race: 'Beasts', cls: 'brawler', rarity: 'uncommon', count: 2, hp: 18, atk: 5, armor: 5, range: 11, speed: 50, aspd: 0.8, cost: 2,
      sprite: 'beast_icewolf', weapon: 'bite', rad: 7, enemyOnly: true, biomes: ['tundra', 'grotto'], resist: { frost: 1 }, onHit: { status: 'frost', dur: 2.5, power: 1, chance: 0.5 },
      ability: { id: 'pounce', mana: 40, name: 'Frost Pounce', desc: 'Leap onto the weakest enemy in reach.', up: ['T2: 2.5× damage on landing.', 'T3: Chain-leaps to a second victim.'] } },
    owlbear: { foot: [4, 'claw'], name: 'Owlbear', race: 'Beasts', cls: 'brawler', rarity: 'rare', count: 1, hp: 110, atk: 12, armor: 15, range: 14, speed: 30, aspd: 1.3, cost: 3,
      sprite: 'beast_owlbear', weapon: 'fists', rad: 10, body: 'quad', tameable: true, biomes: ['forest'],
      ability: { id: 'maul', mana: 55, name: 'Maul', desc: 'Grabs its target and mauls it three times; the last blow stuns.', up: ['T2: Opens with a screech that stuns adjacent enemies.', 'T3: Heals for 30% of the damage dealt and leaves the victim bleeding.'] } },
    minotaur: { foot: [3, 'paw'], name: 'Minotaur', race: 'Beasts', cls: 'brawler', rarity: 'rare', count: 1, hp: 120, atk: 13, armor: 20, range: 15, speed: 28, aspd: 1.4, cost: 3,
      sprite: 'beast_minotaur', weapon: 'greataxe', rad: 9, biomes: ['caves', 'volcano'],
      ability: { id: 'gore_charge', mana: 50, name: 'Gore Charge', desc: 'Lowers its horns and charges, goring everything in its path; the target is stunned.', up: ['T2: Longer charge, harder hits.', 'T3: Ends with a ground-shattering axe slam.'] } },
    werewolf: { foot: [2, 'bare'], name: 'Werewolf', race: 'Beasts', cls: 'shapeshifter', rarity: 'rare', count: 1, hp: 34, atk: 7, armor: 5, range: 11, speed: 34, aspd: 0.9, cost: 3,
      sprite: 'beast_werewolf_h', weapon: 'dagger', rad: 5, transform: { at: 0.5, into: 'werewolf_beast', heal: 1 },
      tierNames: ['Battered Villager', 'Cursed Wanderer', 'Half-Turned Hunter'],
      ability: { id: 'desperate_flurry', mana: 45, name: 'Desperate Flurry', desc: 'Lashes out with a flurry of quick slashes. At half health the curse takes hold: it becomes a werewolf with full health.', up: ['T2: 4 slashes.', 'T3: 5 clawed slashes that make the target bleed.'] } },
    werewolf_beast: { foot: [3, 'claw'], name: 'Werewolf', race: 'Beasts', cls: 'shapeshifter', rarity: 'rare', count: 1, hp: 72, atk: 13, armor: 10, range: 13, speed: 46, aspd: 0.8, cost: 3,
      sprite: 'beast_werewolf_b', weapon: 'fists', rad: 8, hidden: true, lifesteal: 0.1,
      ability: { id: 'feral_rend', mana: 40, name: 'Feral Rend', desc: 'Leaps on its prey and tears it apart.', up: ['T2: 3× damage and the victim bleeds.', 'T3: 3.5× damage, then howls, buffing allies and terrifying enemies.'] } },
    vampire: { foot: [2, 'boot'], name: 'Vampire', race: 'Undead', cls: 'assassin', rarity: 'epic', count: 1, hp: 90, atk: 14, armor: 15, range: 12, speed: 40, aspd: 0.9, cost: 4,
      sprite: 'beast_vampire', weapon: 'sword', rad: 5, lifesteal: 0.25, tierNames: ['Vampire Noble', 'Vampire Count', 'Vampire Lord'], biomes: ['styx', 'caves'],
      ability: { id: 'mist_bite', mana: 55, name: 'Mist Form', desc: 'Dissolves into mist, reforms behind the weakest enemy and drinks deep (2.5× damage, healed in full).', up: ['T2: A swarm of bats bites the nearest enemies too, feeding the vampire.', 'T3: 3.5× bite; blood magic heals nearby allies for half the damage.'] } },
    yeti: { foot: [7, 'bare'], name: 'Yeti', race: 'Beasts', cls: 'tank', rarity: 'epic', count: 1, hp: 240, atk: 20, armor: 20, range: 18, speed: 22, aspd: 1.5, cost: 5,
      sprite: 'beast_yeti', weapon: 'fists', rad: 13, heavy: true, tameable: true, biomes: ['tundra', 'grotto'], resist: { frost: 1 }, onHit: { status: 'frost', dur: 2.5, power: 1, chance: 0.4 },
      ability: { id: 'blizzard', mana: 60, name: 'Blizzard Roar', desc: 'A freezing roar chills nearby enemies (frost) and batters them.', up: ['T2: Wider roar that freezes enemies solid.', 'T3: Ice armor (+30 armor) and a storm of ice shards.'] } },
    chimera: { foot: [5, 'paw'], name: 'Chimera', race: 'Beasts', cls: 'brawler', rarity: 'epic', count: 1, hp: 200, atk: 18, armor: 30, range: 18, speed: 32, aspd: 1.2, cost: 5,
      sprite: 'beast_chimera', weapon: 'bite', rad: 15, fly: true, poise: 50, tameable: true, resist: { fire: 0.5 }, biomes: ['volcano', 'magma'],
      ability: { id: 'firebreath', mana: 65, name: 'Triple Maw', desc: 'Takes a short flight and breathes a cone of fire from its lion head.', up: ['T2: Hotter flames, +35% damage.', 'T3: Wider, longer breath that leaves the ground burning.'] } },
    // holeFight: it never crawls on the surface. It fights upright out of its burrow and tunnels (untargetable) to reach prey.
    // (a slim upright column now: a smaller footprint, and a longer strike so its bite reaches as far as before)
    purple_wurm: { name: 'Purple Wurm', race: 'Beasts', cls: 'tank', rarity: 'mythic', count: 1, hp: 1250, atk: 75, armor: 45, range: 43, speed: 22, aspd: 1.6, cost: 9,
      sprite: 'beast_wurm', weapon: 'bite', rad: 17, big: true, burrow: true, holeFight: true, body: 'biped', swallow: true, passive: 'wurm_gulp', resist: { poison: 1, acid: 0.5 }, onHit: { status: 'poison', dur: 3, power: 6, chance: 0.35 },
      ability: { id: 'devour', mana: 60, name: 'Devour', desc: 'Fights rising out of its burrow and tunnels underground to its prey (nothing can hit it down there), erupting beneath it and swallowing small units whole.', up: ['T2: —', 'T3: —'] } },
    // ---- beasts2: crocodile, ape, scorpion ----
    giant_crocodile: { foot: [4, 'claw'], name: 'Giant Crocodile', tierNames: ['Giant Crocodile', 'Elder Crocodile', 'Ancient Ironjaw'], race: 'Beasts', cls: 'brawler', rarity: 'rare', count: 1, hp: 130, atk: 12, armor: 30, range: 13, speed: 24, aspd: 1.3, cost: 3,
      sprite: 'beast_croc', weapon: 'bite', rad: 11, body: 'quad', tameable: true, biomes: ['forest', 'grotto', 'styx'],
      ability: { id: 'death_roll', mana: 55, name: 'Death Roll', desc: 'Lunges at its target, clamps its jaws on it and rolls, wrenching it about helplessly for heavy damage.', up: ['T2: A longer, harder roll that leaves the victim bleeding.', 'T3: The iron jaw crushes the victim\'s armor (−20 for 5s) and the crocodile heals for half the damage.'] } },
    giant_ape: { foot: [7, 'bare'], name: 'Giant Ape', tierNames: ['Giant Ape', 'Silverback', 'Ape King'], race: 'Beasts', cls: 'brawler', rarity: 'epic', count: 1, hp: 278, atk: 24, armor: 19, range: 20, speed: 30, aspd: 1.5, cost: 5,
      sprite: 'beast_ape', weapon: 'fists', rad: 15, big: true, heavy: true, body: 'quad', tameable: true, biomes: ['forest', 'caves'],
      ability: { id: 'ape_pound', mana: 60, name: 'Chest-Beat Pound', desc: 'Beats its chest with a roar (+30% damage for 5s), then leaps onto its target and pounds the ground, battering and flinging everything nearby.', up: ['T2: The roar terrifies nearby enemies (stunned 0.8s).', 'T3: A wider shockwave that throws enemies into the air.'] } },
    giant_scorpion: { foot: [1, 'claw'], name: 'Giant Scorpion', tierNames: ['Giant Scorpion', 'Deathstalker', 'Emperor Scorpion'], race: 'Beasts', cls: 'assassin', rarity: 'rare', count: 1, hp: 85, atk: 10, armor: 25, range: 14, speed: 32, aspd: 1.15, cost: 3,
      sprite: 'beast_scorpion', weapon: 'bite', rad: 10, body: 'spider', tameable: true, biomes: ['volcano', 'caves'], onHit: { status: 'poison', dur: 3, power: 1.2, chance: 0.25 },
      ability: { id: 'venom_sting', mana: 50, name: 'Venom Sting', desc: 'Drives its sting into the target: 2× damage, a heavy dose of poison and a brief stun.', up: ['T2: The venom bursts out, poisoning enemies around the victim.', 'T3: Seizes the victim in its pincers first, then stings it three times.'] } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });
  // redrawn dire wolves keep their id; they can be tamed
  if (G.UNITS.dire_wolves) Object.assign(G.UNITS.dire_wolves, { tameable: true, rad: 6, foot: [2, 'paw'], biomes: ['forest', 'tundra'] });

  // ================================================================ ABILITIES
  const AB = G.ABILITIES;
  const clampXY = (u) => { u.x = Math.max(12, Math.min(628, u.x)); u.y = Math.max(30, Math.min(262, u.y)); };
  const status = (api, t, type, dur, power, src) => { if (api.status) api.status(t, type, dur, power, src); };
  const stun = (v, s) => { if (v.alive && !v.stunImm) v.stun = Math.max(v.stun || 0, s); };
  const near = (api, u, x, y, r) => api.enemies(u).filter((v) => !api.flying(v) && Math.hypot(v.x - x, v.y - y) < r + v.rad);
  // leap onto v; onLand runs once the unit touches down
  function leapTo(api, u, v, onLand, hgt = 100) {
    const dx = v.x - u.x, dy = v.y - u.y; u.vx = dx * 2.2; u.vy = dy * 2.2; u.z = 1; u.vz = hgt; u.face = Math.sign(dx) || u.face;
    api.channel(u, 1.5, (api2, uu, dt, el) => { if (uu.z <= 0 && el > 0.02 && !uu._landed) { uu._landed = true; if (onLand) onLand(); uu.channel.t = 0; } });
    u._landed = false;
  }
  // charge in a line; hits each enemy once
  function charge(api, u, t, o) {
    const a = Math.atan2(t.y - u.y, t.x - u.x), hit = new Set(); u.face = Math.cos(a) >= 0 ? 1 : -1;
    api.S.play('roar');
    api.channel(u, o.dur, (api2, uu, dt, el) => {
      uu.x += Math.cos(a) * o.speed * dt; uu.y += Math.sin(a) * o.speed * dt; clampXY(uu);
      uu.moving = true; uu.anim += dt * 14; uu.swing = 0.12;
      if (api.R() < 0.6) api.FX.dust(uu.x, uu.y, 2);
      if (api.T.trample && api.R() < 0.3) api.T.trample(uu.x, uu.y, uu.rad * 0.6, 0.3);
      for (const v of api.enemies(uu)) if (!hit.has(v) && !api.flying(v) && api.dist(uu, v) < uu.rad + v.rad + 4) {
        hit.add(v); api.damage(uu, v, uu.atk * uu.ap * (v === t ? o.dmg : o.dmg * 0.6), { knock: o.knock });
        if (o.stun && v === t) stun(v, o.stun);
      }
      if (el >= o.dur - dt * 1.5 && o.onEnd && !uu._chEnd) { uu._chEnd = true; o.onEnd(hit); }
    });
    u._chEnd = false;
  }

  AB.howl = (api, u, t, tier) => {
    const r = 80 + tier * 10; api.FX.ring(u.x, u.y, r, '#cfc8ff'); api.S.play('roar');
    for (const v of api.allies(u)) if (api.dist(u, v) < r) { api.buff(v, 'aspd', 1.4, 3 + tier); if (tier >= 2) { api.buff(v, 'spd', 1.25, 4); api.buff(v, 'atk', 1.2, 4); } }
    if (tier >= 3) for (const e of near(api, u, u.x, u.y, 60)) { if (api.fear ? api.fear(u, e, 0.7) : (stun(e, 0.7), true)) api.text(e.x, e.y - e.spr.h - 8, 'feared', '#d8c8ff', 0.8); } // (a fear: shrugged off by much rarer foes)
  };
  AB.scurry = (api, u, t, tier) => {
    const es = api.enemies(u).filter((e) => !api.flying(e) && api.dist(u, e) < 140).sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp);
    const v = es[0] || t; if (!v) return;
    leapTo(api, u, v, () => {
      if (!v.alive) return;
      api.damage(u, v, u.atk * u.ap * 1.5, {});
      status(api, v, 'poison', tier >= 2 ? 4 : 3, (tier >= 2 ? 1.6 : 1) * u.ap, u);
      if (tier >= 3) for (const e of near(api, u, v.x, v.y, 40).filter((e) => e !== v).slice(0, 2)) status(api, e, 'poison', 4, 1.6 * u.ap, u);
      api.FX.sparkle(v.x, v.y - 6, '#9acc40', 5);
    }, 70);
  };
  AB.tusk_charge = (api, u, t, tier) => { if (!t) return; charge(api, u, t, { speed: 230, dur: tier >= 3 ? 0.6 : 0.45, dmg: tier >= 3 ? 2.5 : 1.8, knock: 70, stun: tier >= 2 ? 0.9 : 0 }); };
  AB.gore_charge = (api, u, t, tier) => {
    if (!t) return;
    charge(api, u, t, { speed: 280, dur: tier >= 2 ? 0.7 : 0.55, dmg: tier >= 2 ? 2.6 : 2.2, knock: 90, stun: tier >= 3 ? 1.5 : 1,
      onEnd: () => { if (tier < 3) return; api.B.shake = Math.max(api.B.shake, 7); if (api.T.crater) api.T.crater(u.x + u.face * 10, u.y, 9); api.FX.dust(u.x + u.face * 10, u.y, 18); api.FX.ring(u.x + u.face * 10, u.y, 34, '#d8b070'); api.S.play('boom');
        for (const e of near(api, u, u.x + u.face * 10, u.y, 34)) api.damage(u, e, u.atk * u.ap * 1.4, { knock: 50 }); } });
  };
  AB.web = (api, u, t, tier) => {
    if (!t) return;
    const d = api.dist(u, t), fl = Math.max(0.15, d / 200);
    api.shoot(u, t, { kind: 'rock', dmg: u.atk * 0.5, speed: 200, arc: 10 });
    api.channel(u, fl + 0.05, (api2, uu, dt, el) => {
      if (el < fl || uu._webbed) return; uu._webbed = true;
      const hits = tier >= 2 ? near(api, uu, t.x, t.y, 22) : (t.alive ? [t] : []);
      for (const v of hits) { stun(v, tier >= 3 ? 2 : 1.5); api.text(v.x, v.y - v.spr.h - 8, 'WEBBED', '#f0f0f0', 0.8); api.FX.sparkle(v.x, v.y - 4, '#f4f4f4', 6); if (tier >= 3) status(api, v, 'poison', 3, 1.5 * uu.ap, uu); }
    });
    u._webbed = false;
  };
  AB.ferocious_roar = (api, u, t, tier) => {
    api.buff(u, 'armor', 25, 4); api.buff(u, 'atk', 1.4, 4); api.FX.ring(u.x, u.y, 26, '#ff9a4a'); api.S.play('roar'); u.swing = 0.4;
    if (tier >= 2) for (const e of near(api, u, u.x, u.y, 24)) stun(e, 0.9);
    if (tier >= 3) api.heal(u, u.maxhp * 0.25);
  };
  AB.maul = (api, u, t, tier) => {
    if (!t) return;
    if (tier >= 2) { for (const e of near(api, u, u.x, u.y, 26)) stun(e, 0.6); api.FX.ring(u.x, u.y, 26, '#f0e0b0'); api.S.play('roar'); }
    let hits = 0;
    api.channel(u, 0.95, (api2, uu, dt, el) => {
      uu.face = Math.sign(t.x - uu.x) || uu.face;
      if (el > 0.2 + hits * 0.3 && hits < 3) {
        hits++; uu.swing = 0.2;
        if (!t.alive || api.dist(uu, t) > uu.range + uu.rad + t.rad + 10) return;
        const dealt = api.damage(uu, t, uu.atk * uu.ap * 1.1, { knock: hits === 3 ? 40 : 0 }) || 0;
        if (hits === 3) stun(t, 1);
        if (tier >= 3) { api.heal(uu, dealt * 0.3); status(api, t, 'poison', 3, uu.atk * 0.15, uu); }
      }
    });
  };
  AB.desperate_flurry = (api, u, t, tier) => {
    if (!t) return; const n = tier >= 3 ? 5 : tier >= 2 ? 4 : 3; let hits = 0;
    api.channel(u, 0.12 * n + 0.1, (api2, uu, dt, el) => {
      if (el > 0.05 + hits * 0.12 && hits < n) { hits++; uu.swing = 0.1; uu.face = Math.sign(t.x - uu.x) || uu.face;
        if (t.alive && api.dist(uu, t) < uu.range + uu.rad + t.rad + 8) { api.damage(uu, t, uu.atk * uu.ap * 0.7, {}); if (tier >= 3) status(api, t, 'poison', 2, uu.atk * 0.1, uu); } }
    });
  };
  AB.feral_rend = (api, u, t, tier) => {
    const es = api.enemies(u).filter((e) => !api.flying(e) && api.dist(u, e) < 130).sort((a, b) => a.hp - b.hp);
    const v = es[0] || t; if (!v) return;
    leapTo(api, u, v, () => {
      if (v.alive) { api.damage(u, v, u.atk * u.ap * (tier >= 3 ? 3.5 : tier >= 2 ? 3 : 2.4), { knock: 30 }); if (tier >= 2) status(api, v, 'poison', 3, u.atk * 0.2, u); }
      if (tier >= 3) { api.FX.ring(u.x, u.y, 70, '#ff5a3a'); api.S.play('roar');
        for (const a of api.allies(u)) if (api.dist(u, a) < 70) api.buff(a, 'atk', 1.25, 4);
        for (const e of near(api, u, u.x, u.y, 50)) stun(e, 0.6); }
    }, 120);
  };
  AB.mist_bite = (api, u, t, tier) => {
    const es = api.enemies(u).filter((e) => !api.flying(e)).sort((a, b) => a.hp - b.hp);
    const v = es[0] || t; if (!v) return;
    u.invis = 0.9; api.S.play('swish');
    api.channel(u, 0.75, (api2, uu, dt, el) => {
      if (el < 0.55) { if (api.R() < 0.6) api.FX.smoke(uu.x + (api.R() - 0.5) * 10, uu.y - api.R() * 12); return; }
      if (uu._bit) return; uu._bit = true;
      if (!v.alive) return;
      uu.x = v.x + (v.team === 1 ? 1 : -1) * (v.rad + uu.rad + 2); uu.y = v.y; clampXY(uu); uu.face = Math.sign(v.x - uu.x) || uu.face; uu.swing = 0.3;
      for (let i = 0; i < 6; i++) api.FX.smoke(uu.x + (api.R() - 0.5) * 12, uu.y - api.R() * 14);
      const dealt = api.damage(uu, v, uu.atk * uu.ap * (tier >= 3 ? 3.5 : 2.5), { crit: 1 }) || 0;
      api.heal(uu, dealt); api.text(uu.x, uu.y - uu.spr.h - 10, 'feeds', '#ff4a5a', 0.9);
      if (tier >= 2) for (const e of api.enemies(uu).filter((e) => e !== v).sort((a, b) => api.dist(uu, a) - api.dist(uu, b)).slice(0, 3)) {
        const d2 = api.damage(uu, e, uu.atk * uu.ap * 0.6, {}) || 0; api.heal(uu, d2); api.FX.sparkle(e.x, e.y - e.spr.h * 0.6, '#3a1a2a', 4); }
      if (tier >= 3) { api.FX.ring(uu.x, uu.y, 60, '#c8102a'); for (const a of api.allies(uu)) if (a !== uu && api.dist(uu, a) < 60) api.heal(a, dealt * 0.5); }
    });
    u._bit = false;
  };
  AB.blizzard = (api, u, t, tier) => {
    const r = tier >= 2 ? 66 : 52; api.FX.ring(u.x, u.y, r, '#cfeeff'); api.S.play('roar'); u.swing = 0.4; api.B.shake = Math.max(api.B.shake, 4);
    for (let i = 0; i < 24; i++) { const a = api.R() * 6.283, d = api.R() * r; api.FX.sparkle(u.x + Math.cos(a) * d, u.y + Math.sin(a) * d * 0.5, '#e8f8ff', 1); }
    for (const e of near(api, u, u.x, u.y, r)) {
      api.damage(u, e, u.atk * u.ap * (tier >= 2 ? 1.5 : 1.2), { type: 'frost' });
      for (let k = 0; k < (tier >= 2 ? 3 : 2); k++) status(api, e, 'frost', 3, 1, u);
      if (tier >= 2 && !api.status) stun(e, 1.2); // fallback freeze if statuses aren't wired yet
    }
    if (tier >= 3) {
      api.buff(u, 'armor', 30, 5);
      for (const e of api.enemies(u).sort((a, b) => api.dist(u, a) - api.dist(u, b)).slice(0, 4)) api.shoot(u, e, { kind: 'arcane', dmg: u.atk * u.ap * 1.2, speed: 240, arc: 14, type: 'frost' });
    }
  };
  // after erupting from a tunnel the wurm splashes acid and swallows the biggest small unit next to it
  G.PASSIVES.wurm_gulp = { onDeath(api, u) { if (api.T.crater) api.T.crater(u.x, u.y, 12); }, // its burrow stays as a pit
  onTick(api, u) {
    const was = u._wasBurrow; u._wasBurrow = u.gone === 'burrow';
    if (!was || u.gone) return;
    for (const e of near(api, u, u.x, u.y, u.rad + 30)) status(api, e, 'acid', 3, u.atk * 0.08, u);
    const v = api.enemies(u).filter((e) => !api.flying(e) && !e.gone && (e.wrad || e.rad) <= 7.5 && api.dist(u, e) < u.rad + 26).sort((a, b) => b.maxhp - a.maxhp)[0];
    if (v && api.swallow) api.swallow(u, v);
  } };
  AB.devour = (api, u, t, tier) => {
    if (!t) return;
    const smallNear = (x, y) => api.enemies(u).filter((e) => !api.flying(e) && (e.wrad || e.rad) <= 7.5 && Math.hypot(e.x - x, e.y - y) < u.rad + 30).sort((a, b) => b.maxhp - a.maxhp)[0];
    const gulp = (v) => {
      if (!v || !v.alive) return;
      if (api.swallow) { api.swallow(u, v); return; }
      v.hp = 0; v.alive = false; api.FX.dust(v.x, v.y, 10); api.text(v.x, v.y - 16, 'DEVOURED', '#c88aff', 1.2); api.heal(u, u.maxhp * 0.06); api.S.play('splat');
    };
    // erupt from below the target
    const erupt = () => {
      api.B.shake = Math.max(api.B.shake, 10); api.S.play('boom');
      if (api.T.crater) api.T.crater(u.x, u.y, 18); api.FX.dust(u.x, u.y, 36); api.FX.ring(u.x, u.y, 42, '#b08ad0');
      for (const e of near(api, u, u.x, u.y, 42)) { api.damage(u, e, u.atk * u.ap * 1.2, { knock: 80 }); status(api, e, 'acid', 3, u.atk * 0.08, u); }
      gulp(smallNear(u.x, u.y));
    };
    const s0 = smallNear(u.x, u.y);
    if (s0 && api.dist(u, s0) < u.rad + 22) { u.swing = 0.4; gulp(s0); return; }
    if (api.burrow) { api.burrow(u, t.x, t.y); return; } // Systems tunnels and erupts; the wurm_gulp passive swallows prey on eruption
    // fallback tunnelling: sink, travel, erupt
    const tx = t.x, ty = t.y;
    u.invis = 1.0;
    api.channel(u, 0.9, (a2, uu, dt, el) => {
      if (el < 0.7) { if (api.R() < 0.5) api.FX.dust(uu.x + (api.R() - 0.5) * 30, uu.y, 3); return; }
      if (uu._erupted) return; uu._erupted = true;
      uu.x = tx; uu.y = ty; clampXY(uu); uu.invis = 0; uu.swing = 0.5; erupt();
    });
    u._erupted = false;
  };

  // ---------------- beasts2 abilities ----------------
  // DEATH ROLL (giant crocodile): lunge to the target if it is a step away, clamp, then roll: both bodies spin, the victim is
  // dragged into the jaws (unless it is far bigger) and helpless while the jaws wrench at it
  AB.death_roll = (api, u, t, tier) => {
    const pick = () => { const es = api.enemies(u).filter((e) => !api.flying(e) && e.alive); const v0 = t && t.alive && !api.flying(t) ? t : null;
      return v0 && api.dist(u, v0) < 90 ? v0 : es.filter((e) => api.dist(u, e) < 90).sort((a, b) => api.dist(u, a) - api.dist(u, b))[0]; };
    const v = pick(); if (!v) return;
    const big = v.rad > u.rad * 1.3, dur = tier >= 2 ? 1.4 : 1.1, ticks = tier >= 2 ? 5 : 4, mul = (tier >= 3 ? 3.4 : tier >= 2 ? 3 : 2.4) / ticks;
    const roll = (uu) => {
      api.S.play('roar'); api.text(v.x, v.y - v.spr.h - 8, 'DEATH ROLL', '#e8d8a0', 0.9);
      // they roll about their long axis together (js/motion.js rollFor), not a fan-spin of the picture
      stun(v, dur + 0.15); uu.rollFor = dur; uu.rollRate = 11; if (!big) { v.rollFor = dur; v.rollRate = 11; }
      let n = 0, dealt = 0, half = 0;
      api.channel(uu, dur, (a2, c, dt, el) => {
        if (!v.alive) { if (c.channel) c.channel.t = 0; return; }
        c.face = Math.sign(v.x - c.x) || c.face;
        if (!big) { const jx = c.x + c.face * (c.rad + v.rad * 0.5), jy = c.y; v.x += (jx - v.x) * Math.min(1, dt * 10); v.y += (jy - v.y) * Math.min(1, dt * 10); clampXY(v); }
        if (api.R() < 0.6) api.FX.dust(c.x + c.face * c.rad * 0.6, c.y, 2);
        if (Math.floor(el * 11 / Math.PI) > half) { half = Math.floor(el * 11 / Math.PI); // each half turn slaps the ground: a splash in water, a burst of dust on land
          const Pp = a2.B && a2.B.parts, wet = a2.T && a2.T.isWater && a2.T.isWater(c.x, c.y);
          if (Pp) for (let i = 0; i < 10 && Pp.length < 1400; i++) { const ang = a2.R() * 6.283, sp = 20 + a2.R() * 40; Pp.push({ k: 'p', x: c.x + (a2.R() - 0.5) * c.rad * 1.6, y: c.y + (a2.R() - 0.5) * 3, z: 1, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp * 0.3, vz: 30 + a2.R() * 50, life: 0.45 + a2.R() * 0.2, c: wet ? (i % 2 ? '#d8f0ff' : '#8ac8f0') : (i % 2 ? '#d8c49a' : '#b89e70'), s: 2, g: 200, fade: 1 }); }
          if (!wet) api.FX.dust(c.x, c.y, 5); a2.S && a2.S.play && a2.S.play('thud'); }
        if (el >= (n + 0.5) * dur / ticks && n < ticks) { n++; c.swing = 0.14;
          dealt += api.damage(c, v, c.atk * c.ap * mul, { pierce: tier >= 3 }) || 0;
          if (n === ticks) { if (tier >= 2 && v.alive) status(api, v, 'poison', 4, c.atk * 0.3, c); // the wounds bleed
            if (tier >= 3) { if (v.alive) api.buff(v, 'armor', -20, 5); api.heal(c, dealt * 0.5); } } }
      });
    };
    const reach = () => api.dist(u, v) <= u.range + u.rad + v.rad + 4;
    if (reach()) { roll(u); return; }
    // a quick lunge across the gap, jaws first
    u.face = Math.sign(v.x - u.x) || u.face; api.S.play('swish');
    api.channel(u, 0.45, (a2, c, dt, el) => {
      if (c._rolled || !v.alive) return;
      const dx = v.x - c.x, dy = v.y - c.y, d = Math.hypot(dx, dy) || 1, sp = 230 * dt;
      if (d > c.rad + v.rad + 3) { c.x += dx / d * Math.min(sp, d - c.rad - v.rad); c.y += dy / d * Math.min(sp, d - c.rad - v.rad); clampXY(c); c.moving = true; c.anim += dt * 14; }
      if (reach() || el > 0.4) { c._rolled = true; if (reach()) roll(c); }
    });
    u._rolled = false;
  };
  // CHEST-BEAT POUND (giant ape): three chest beats and a roar (+30% damage; T2 terrifies), then a leap onto the target and a
  // two-fisted pound: a shockwave that batters and shoves everything near (T3: wider, throwing the small ones into the air)
  AB.ape_pound = (api, u, t, tier) => {
    api.S.play('roar'); api.buff(u, 'atk', 1.3, 5); api.FX.ring(u.x, u.y, 34, '#d8c8a0');
    if (tier >= 2) for (const e of near(api, u, u.x, u.y, 60)) { stun(e, 0.8); api.text(e.x, e.y - e.spr.h - 8, 'terrified', '#d8c8ff', 0.8); }
    const pound = (c) => {
      const r = tier >= 3 ? 58 : 46, x = c.x + c.face * c.rad * 0.6;
      api.B.shake = Math.max(api.B.shake, tier >= 3 ? 9 : 7); api.S.play('boom'); c.swing = 0.3;
      if (api.T.crater) api.T.crater(x, c.y, tier >= 3 ? 14 : 11); api.FX.dust(x, c.y, tier >= 3 ? 30 : 22); api.FX.ring(x, c.y, r, '#d8b070');
      if (api.T.knockTreesNear) api.T.knockTreesNear(x, c.y, r * 0.8);
      for (const e of near(api, c, x, c.y, r)) {
        api.damage(c, e, c.atk * c.ap * (tier >= 3 ? 1.8 : 1.5), { knock: 70 });
        if (tier >= 3 && e.alive && (e.wrad || e.rad) < 14 && !e.stunImm) { const a = Math.atan2(e.y - c.y, e.x - x); e.vx = Math.cos(a) * 80; e.vy = Math.sin(a) * 50; e.vz = 140; e.z = 1; stun(e, 1); } }
    };
    let beats = 0;
    api.channel(u, 0.62, (a2, c, dt, el) => {
      if (el > beats * 0.17 && beats < 3) { beats++; c.swing = 0.12; api.FX.ring(c.x + c.face * 4, c.y - c.spr.h * 0.55, 8 + beats * 3, '#e8dcc0'); }
      if (el >= 0.56 && !c._apeLeap) { c._apeLeap = true;
        const v = t && t.alive && !api.flying(t) && api.dist(c, t) < 150 ? t : near(api, c, c.x, c.y, 150).sort((a, b) => api.dist(c, a) - api.dist(c, b))[0];
        if (v && api.dist(c, v) > c.rad + v.rad + 6) leapTo(api, c, v, () => pound(c), 110); else pound(c); }
    });
    u._apeLeap = false;
  };
  // VENOM STING (giant scorpion): the tail drives forward over its head. T2: the venom bursts round the victim;
  // T3: the pincers seize the victim first, then three stings
  AB.venom_sting = (api, u, t, tier) => {
    if (!t || !t.alive) return;
    const v = t;
    const sting = (c, mul, last) => {
      c.atkVar = 'tail'; c.swing = 0.26; c.face = Math.sign(v.x - c.x) || c.face; api.S.play('swish');
      if (!v.alive) return;
      api.damage(c, v, c.atk * c.ap * mul, { pierce: true });
      status(api, v, 'poison', 5, c.atk * (tier >= 3 ? 0.4 : 0.32), c); api.FX.sparkle(v.x, v.y - v.spr.h * 0.5, '#9adf40', 6);
      if (last) { stun(v, tier >= 3 ? 0.4 : 0.7);
        if (tier >= 2) { api.FX.ring(v.x, v.y, 28, '#8acc40'); for (const e of near(api, c, v.x, v.y, 28)) if (e !== v) status(api, e, 'poison', 4, c.atk * 0.22, c); } }
    };
    if (tier < 3) { sting(u, 2, true); return; }
    stun(v, 1.5); api.text(v.x, v.y - v.spr.h - 8, 'SEIZED', '#e8d8a0', 0.9); u.swing = 0.2; u.atkVar = null;
    let n = 0;
    api.channel(u, 1.2, (a2, c, dt, el) => {
      if (!v.alive) { if (c.channel) c.channel.t = 0; return; }
      if (el >= 0.3 + n * 0.3 && n < 3) { n++; sting(c, 1.1, n === 3); }
    });
  };
})();
