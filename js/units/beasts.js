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

  // ================================================================ SHARED ANATOMY KIT (also used by demons.js as G.Art.beastKit)
  // Animals are built the way the bear and the giants are: rounded muscle masses in several tones laid over each other, bones
  // tapering between bent joints, a dark crease inside every bend. Light comes from the upper left.
  const beastKit = (P, g) => {
    const er = (x, y, rx, ry, rot, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot || 0, 0, 7); g.fill(); };
    const cap = (a, b, r1, r2, col) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.01, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
      P.e(a[0], a[1], r1, r1, col); P.e(b[0], b[1], r2, r2, col); P.p([[a[0] + nx * r1, a[1] + ny * r1], [b[0] + nx * r2, b[1] + ny * r2], [b[0] - nx * r2, b[1] - ny * r2], [a[0] - nx * r1, a[1] - ny * r1]], col); };
    const arc = (x, y, rx, ry, rot, t0, t1, col, w = 0.75) => { let q = null; const cr = Math.cos(rot || 0), sr = Math.sin(rot || 0);
      for (let i = 0; i <= 6; i++) { const t = t0 + (t1 - t0) * i / 6, ex = Math.cos(t) * rx, ey = Math.sin(t) * ry, n = [x + ex * cr - ey * sr, y + ex * sr + ey * cr]; if (q) P.l(q[0], q[1], n[0], n[1], w, col); q = n; } };
    // a bone with flesh on it: shadowed underside, base tone, a lit ridge (near limbs)
    const seg = (a, b, r1, r2, col, near) => { const q = Math.min(r1, r2);
      cap(a, b, r1, r2, sh(col, -0.32)); cap([a[0] - r1 * 0.18, a[1] - r1 * 0.12], [b[0] - r2 * 0.18, b[1] - r2 * 0.12], r1 * 0.78, r2 * 0.74, col);
      if (near && q > 0.7) cap([a[0] - r1 * 0.5, a[1] - r1 * 0.15], [b[0] - r2 * 0.42, b[1] - r2 * 0.12], r1 * 0.2, r2 * 0.2, sh(col, 0.2)); };
    // a muscle: shadow, base, lit upper left, a sheen
    const vol = (x, y, rx, ry, rot, col, o = {}) => { const lo = o.lo == null ? -0.3 : o.lo, hi = o.hi == null ? 0.16 : o.hi;
      er(x, y, rx, ry, rot, sh(col, lo)); er(x - rx * 0.07, y - ry * 0.12, rx * 0.9, ry * 0.84, rot, col);
      if (hi) { er(x - rx * 0.2, y - ry * 0.36, rx * 0.62, ry * 0.44, rot, sh(col, hi * 0.6)); er(x - rx * 0.26, y - ry * 0.56, rx * 0.4, ry * 0.2, rot, sh(col, hi * 1.5)); } };
    const fold = (j, a, b, len, col, w = 0.8) => { let ux = a[0] + b[0] - 2 * j[0], uy = a[1] + b[1] - 2 * j[1]; const d = Math.hypot(ux, uy) || 1; ux /= d; uy /= d; P.l(j[0] + ux * 0.3, j[1] + uy * 0.3, j[0] + ux * len, j[1] + uy * len, w, col); };
    const ik = (a, t, L1, L2, dir) => { const dx = t[0] - a[0], dy = t[1] - a[1], d = Math.max(0.01, Math.min(L1 + L2 - 0.01, Math.hypot(dx, dy)));
      const b = Math.atan2(dy, dx), q = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))); return [a[0] + Math.cos(b - dir * q) * L1, a[1] + Math.sin(b - dir * q) * L1]; };
    // tufts of fur breaking the outline: points [x, y, angle, length]
    const tufts = (pts, col, w = 1.1) => { for (const [x, y, a, L] of pts) P.p([[x - Math.sin(a) * w, y + Math.cos(a) * w], [x + Math.cos(a) * L, y + Math.sin(a) * L], [x + Math.sin(a) * w, y - Math.cos(a) * w]], col); };
    // digitigrade legs (wolves, hounds, big cats, boars with o.hoof). z: thickness, H: height from the body line to the ground
    const legs = (gy, o = {}) => { const z = o.z || 1, claw = o.claw || BONE, st = o.stride == null ? 1 : o.stride;
      const foot = (x, y, col) => { if (o.hoof) { const g1 = o.gait ? y + 1 * z : gy; P.p([[x - 1.2 * z, y - 1.1 * z], [x + 1 * z, y - 1.1 * z], [x + 1.7 * z, g1], [x - 1.1 * z, g1]], o.hoof); return; }
        er(x + 0.9 * z, y, 2.05 * z, 1.15 * z, 0, sh(col, -0.34)); er(x + 0.7 * z, y - 0.25 * z, 1.8 * z, 0.85 * z, 0, sh(col, -0.06)); P.l(x + 1.5 * z, y - 0.4 * z, x + 1.7 * z, y + 0.5 * z, 0.45 * z, sh(col, -0.5));
        if (claw) for (let i = 0; i < 2; i++) P.l(x + (2.1 + i * 0.6) * z, y + (0.1 + i * 0.25) * z, x + (2.9 + i * 0.5) * z, y + (0.6 + i * 0.1) * z, 0.55 * z, claw); };
      // a step of a walk (q.F: js/gait.js): the ball of the foot on the ground, the wrist or hock (m up from it) tipping over the toes
      const step = (F, m) => { const x = F.X, y = gy + F.y, T = { tilt: Math.max(-0.16, Math.min(1.25, F.tilt * 1.25)) }, toe = x + 1.7 * z, heel = x - 1.1 * z, j = G.Gait.ankle(T, x + m[0], y + m[1], toe, heel, y), R = F.R, W = R ? R.loc(j[0], j[1]) : j, f = G.Gait.ankle(T, x, y - 1 * z, toe, heel, y);
        return { W, F: R ? R.loc(f[0], f[1]) : f, st: { T, toe, heel, x, y }, foot: (col) => { const d = () => G.Gait.foot(g, T, toe, heel, y, () => foot(x, y - 1 * z, col)); if (R) R.flat(d); else d(); } }; };
      return {
        fore(x, by, p, col, near, q = {}) { const s = Math.sin(p) * st, lift = q.still ? 0 : Math.max(0, Math.cos(p)) * 1.2 * z, H = gy - by, dk = sh(col, -0.46), st1 = q.F && step(q.F, [-0.6 * z, -H * 0.24]);
          const S = [x - 0.4 * z, by + 0.6 * z], W = st1 ? st1.W : q.reach || [x + 0.4 * z + s * 2.5 * z + (q.push || 0), gy - H * 0.2 - lift], L = Math.hypot(W[0] - S[0], W[1] - S[1]), E = ik(S, W, Math.max(H * 0.42, L * 0.52), Math.max(H * 0.43, L * 0.52), -1);
          const F = st1 ? st1.F : q.reach ? [W[0] + 1.6 * z, W[1] + 0.6 * z] : [W[0] + 0.5 * z, gy - 1 * z - lift * 0.8];
          seg(S, E, 2.9 * z, 1.95 * z, col, near); vol(x - 0.5 * z, by - 0.4 * z, 3.3 * z, 4.6 * z, -0.25, col, near ? { lo: -0.2, hi: 0.14 } : { lo: -0.1, hi: 0 });
          seg(E, W, 1.75 * z, 1.12 * z, col, near); seg(W, F, 1.15 * z, 1.1 * z, col, false); if (st1) st1.foot(col); else foot(F[0], F[1], col);
          if (near) { arc(x - 0.5 * z, by - 0.4 * z, 3.3 * z, 4.6 * z, -0.25, 0.5, 2.5, dk, 0.7 * z); fold(E, S, W, 1.4 * z, dk, 0.7 * z); } return { S, E, W, F, st: st1 && st1.st }; },
        hind(x, by, p, col, near, q = {}) { const s = Math.sin(p) * st, lift = q.still ? 0 : Math.max(0, Math.cos(p)) * 1.2 * z, H = gy - by, dk = sh(col, -0.46), st1 = q.F && step(q.F, [-1.5 * z, -H * 0.33]);
          const S = [x, by + 0.4 * z], k = st1 ? st1.W : [x - 2.2 * z + s * 2.3 * z + (q.push || 0), gy - H * 0.33 - lift], K0 = ik(S, k, H * 0.44, H * 0.42, 1), F = st1 ? st1.F : [k[0] + 1 * z + s * 0.5 * z, gy - 1 * z - lift * 0.7];
          seg(S, K0, 3 * z, 2 * z, col, near); vol(x - 0.5 * z, by + 0.3 * z, 4 * z, 5 * z, 0.28, col, near ? { lo: -0.2, hi: 0.16 } : { lo: -0.1, hi: 0 });
          seg(K0, k, 1.85 * z, 1.05 * z, col, near); seg(k, F, 1.05 * z, 1.05 * z, col, near); P.e(k[0] - 0.35 * z, k[1], 1.05 * z, 0.95 * z, col); if (st1) st1.foot(col); else foot(F[0], F[1], col);
          if (near) { arc(x - 0.5 * z, by + 0.3 * z, 4 * z, 5 * z, 0.28, 0.1, 1.6, dk, 0.7 * z); fold(K0, S, k, 1.3 * z, dk, 0.7 * z); } return { S, E: K0, W: k, F, st: st1 && st1.st }; },
      }; };
    return { er, cap, arc, seg, vol, fold, ik, tufts, legs };
  };
  A.beastKit = beastKit;
  // A spider's hourglass, on top of its abdomen, as it shows from the side: two red wedges squeezed flat along the crest, meeting at a
  // narrow waist (the whole glass shows only from ahead or behind: js/eight). at(x, y): a point of the ellipse (rx, ry) about its middle.
  // o: { x0 its middle, L half its length, w0 / w1 how far down the side it reaches at the waist / the ends (radians), col, dark, edge }
  A.topGlass = (P, at, rx, ry, o) => { const UPV = 0.35, half = (t) => o.w0 + Math.abs(t) * (o.w1 - o.w0), y = (x, f) => -ry * Math.sqrt(Math.max(0, 1 - (x / rx) * (x / rx))) * Math.cos(f + UPV);
    const shape = (g, L) => { const a = [], b = []; for (let i = 0; i <= 16; i++) { const t = i / 8 - 1, x = o.x0 + t * L, w = Math.max(0.03, half(t) + g); a.push(at(x, y(x, w))); b.unshift(at(x, y(x, -Math.min(w, UPV)))); } return a.concat(b); };
    if (o.edge) P.p(shape(0.14, o.L + 0.9), o.edge); P.p(shape(0, o.L), o.dark); P.p(shape(-0.13, o.L - 0.55 * ry / 6), o.col); };
  // Extra layers for the turning system that never show in the side view: painted only while a frame's layers
  // are being noted (A.part), then taken off again to the pixel. fn paints them, calling A.part before each.
  const layering = () => A.recording() || A.record({ _lay: [] }) === null;
  const C2 = CanvasRenderingContext2D.prototype;
  const ghost = (g, fn) => { if (!layering()) return; const was = document.createElement('canvas'); was.width = g.canvas.width; was.height = g.canvas.height;
    const put = (to, from) => { to.save(); C2.setTransform.call(to, 1, 0, 0, 1, 0, 0); to.globalCompositeOperation = 'copy'; to.globalAlpha = 1; to.imageSmoothingEnabled = false; C2.drawImage.call(to, from, 0, 0); to.restore(); }; // (a padded canvas shifts its own calls)
    put(was.getContext('2d', { willReadFrequently: true }), g.canvas); g.save();
    fn((q, col) => { g.fillStyle = sh(col, -0.04); g.beginPath(); g.ellipse(q[0], q[1], q[2], q[3], q[4] || 0, 0, 7); g.fill(); });
    g.restore(); A.part(g, null); put(g, was); A.part(g, null); };
  // Faces: the eyes get layers of their own over the finished head, so they come round to the front of the face as it turns.
  // o: { r: the head's radius (drawing units), eyes: [[x, y, rx, ry, rot, colour, side, how far apart], ...] }. side: none = the
  // one eye of a profile, standing for both; 'N' / 'F' = the near and the far one of a face drawn three-quarter on
  const faceMarks = (g, o) => ghost(g, (el) => { g.globalCompositeOperation = 'source-atop'; const k = g.getTransform().a, r = o.r * k;
    for (const e of o.eyes) { const m = e[7] || 0.42; A.part(g, e[6] === 'F' ? 'eyeF' : 'eyeN', { r, pair: e[6] === 'F' ? -m : m, mirror: !e[6] }); el(e, e[5]); }
    for (const e of o.ears || []) { A.part(g, 'ear', { z: 0, zp: o.earZ * k, t: 1.4 * k, zs: 1.2 }); el(e, o.col); } });
  A.ghost = ghost;
  // what is painted after finish() (flames, sparks) belongs to no layer: fires(c, [[x, y, size, z px], ...]) gives each flame a thin
  // one of its own, and glowBase(g, x, y) at the start of a rig makes a thin first layer that any stray pixel falls to
  A.fires = (c, list) => { const g = c.getContext('2d', { willReadFrequently: true }), k = c._k || K; ghost(g, () => { g.setTransform(k, 0, 0, k, 0, 0); g.globalCompositeOperation = 'source-atop';
    for (const z of new Set(list.map((q) => q[3] || 0))) { A.part(g, 'glow', { t: 1.5 * k, zs: 1, z: z < 0 ? -1e-4 : 1e-4, zp: Math.abs(z) });
      for (const [x, y, s, z2] of list) if ((z2 || 0) === z) { g.fillStyle = '#ff7e2a'; g.beginPath(); g.moveTo(x - s * 0.75, y); g.lineTo(x, y - s * 2.3); g.lineTo(x + s * 0.75, y); g.closePath(); g.fill(); g.beginPath(); g.ellipse(x, y, s * 0.7, s * 0.6, 0, 0, 7); g.fill(); } } }); };
  A.glowBase = (g, x, y) => ghost(g, (el) => { A.part(g, 'glow', { t: 1 }); el([x, y, 1, 1], '#ff8a3a'); });
  A.faceMarks = faceMarks;

  // ================================================================ CANINES (wolves, dire wolves, ice wolves)
  function canine(pose, tier, o) {
    const T = tier, s = o.size * (1 + (T - 1) * 0.12), k = K * s;
    const W = Math.ceil(50 * k), H = Math.ceil(32 * k);
    const [c, g] = A.canvas(W, H), P = A.pen(g); g.scale(k, k);
    const R = A.rng(o.seed + T * 17), B = beastKit(P, g);
    const ph = (pose.walk || 0) * Math.PI / 2, cw = Math.cos(ph);
    const lunge = pose.atk === 2 ? 3 : pose.atk === 1 ? -1.5 : 0, crouch = pose.atk === 1 ? 1.4 : 0, open = pose.atk === 2 ? 1 : pose.atk === 1 ? 0.35 : 0;
    const GA = G.Gait && G.Gait.four(pose, { k, ax: 22, A: 7, up: 3.4, leg: 13, bob: 1.7, hn: 15.4, hf: 16.8, fn: 30.4, ff: 31.6, L: 3.9, fc: 0.8, kind: 'paw' }); if (GA) G.Gait.rock(g, GA, 22, 17, 0.09); // (js/gait.js)
    const gy = 29, by = 17 + crouch - (GA ? GA.bob - 0.6 : Math.abs(cw) * 0.5), ox = lunge;
    const { fur, dk, lt, belly, eye } = o.pal, dk2 = sh(dk, -0.35), glow = T >= 3, far = sh(dk, -0.08), ruff = o.ruff || o.pal.ruff || fur;
    const L = B.legs(gy, { z: 0.86, claw: T >= 2 ? BONE : null, gait: GA }), still = !!pose.atk, Q = GA || {};
    // the tail: a full brush, thick in the middle, dark above, pale at the tip
    A.part(g, 'tail'); const wag = Math.sin(ph) * 1.4, tq = (t) => [11.5 + ox - t * 9.4, by - 2.6 + t * t * 6.6 + wag * t];
    for (const [col, dr, dy] of [[dk2, 0, 0.35], [dk, -0.45, 0], [fur, -1, -0.45]]) for (let i = 0; i <= 10; i++) { const t = i / 10, [x, y] = tq(t), r = (1.35 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 1.5) * (t > 0.9 ? 0.75 : 1) + dr; if (r > 0.3) P.e(x, y + dy, r + 0.2, r, col); }
    { const [x, y] = tq(0.95); B.tufts([[x + 1, y, 2.7, 3], [x + 1.6, y + 0.8, 2.3, 2.6]], lt, 0.9); }
    // far legs
    A.part(g, 'legF'); L.hind(15.4 + ox, by - 0.2, ph + Math.PI, far, false, { F: Q.hf, still, push: 2 - lunge * 0.4 }); L.fore(28.4 + ox, by + 0.6, ph, far, false, { F: Q.ff, still, push: -2.4 + lunge * 0.5 });
    // the body: a lean tucked loin between the haunches and a deep chest
    A.part(g, 'body', { zs: 1 }); B.er(21 + ox, by + 0.2, 10, 4.5, -0.04, dk); B.er(20.6 + ox, by - 0.8, 9.6, 3.9, -0.04, fur);
    B.vol(26.6 + ox, by + 0.2, 6.9, 6.6, 0.12, fur, { lo: -0.28, hi: 0.1 });
    B.er(26.6 + ox, by + 4.6, 5.2, 1.9, -0.16, belly); B.er(20 + ox, by + 3, 5, 1.1, -0.12, sh(belly, -0.16)); // pale underside
    B.tufts([[29.6 + ox, by + 5, 2.1, 2.2], [27 + ox, by + 5.8, 2.3, 2], [24 + ox, by + 5, 2.5, 2]], sh(belly, -0.1), 0.9);
    B.er(21.6 + ox, by - 4.3, 8.4, 1.5, -0.05, dk); // the dark saddle down the spine, lit along its top
    B.er(18.6 + ox, by - 4.4, 4.6, 0.8, -0.04, lt); B.er(27 + ox, by - 5.4, 3.6, 0.9, -0.05, lt);
    for (let i = 0; i < 3; i++) B.arc(22 + i * 1.7 + ox, by + 0.8, 1.6, 3.4, 0.2, -0.9, 0.9, sh(fur, -0.17), 0.55); // the ribs under the coat
    strokes(P, R, 21 + ox, by - 1.4, 8, 3, dk, 13, 1.7); strokes(P, R, 22 + ox, by - 2.6, 8, 1.8, lt, 8, 1.5);
    if (T >= 2) { P.l(18.6 + ox, by - 2.4, 21.6 + ox, by + 1.4, 0.8, '#d48c8c'); P.l(20.6 + ox, by - 2.6, 23.2 + ox, by + 0.8, 0.8, '#d48c8c'); } // scars
    if (T === 2) { // war harness
      for (const [w, d, cl] of [[1.9, 0, LEATHER_D], [1, -0.35, LEATHER]]) { P.l(20.4 + ox + d, by - 5.4, 22 + ox + d, by - 0.6, w, cl); P.l(22 + ox + d, by - 0.6, 20.8 + ox + d, by + 3.8, w, cl); P.l(22 + ox, by - 0.8 + d, 30.4 + ox, by + 2.4 + d, w, cl); }
      P.e(22.2 + ox, by - 0.7, 1.5, 1.5, STEEL_D); P.e(21.9 + ox, by - 1, 0.9, 0.9, '#dfe6ee'); // a ring where the girth meets the breast strap
    }
    // near hind leg
    A.part(g, 'legN'); L.hind(16 + ox, by, ph, fur, true, { F: Q.hn, still, push: -lunge * 0.4 });
    strokes(P, R, 15.4 + ox, by, 2.6, 3.4, dk, 5, 1.4);
    if (T >= 3) { // steel barding: overlapping lames down the back
      A.part(g, 'body', { zs: 1 }); P.p([[14 + ox, by - 4.6], [29 + ox, by - 7.2], [31.4 + ox, by - 2.4], [15.4 + ox, by - 0.4]], STEEL_D);
      for (let i = 0; i < 4; i++) { const x = 14.4 + i * 3.9 + ox, y = by - 4.4 - i * 0.65; P.p([[x, y], [x + 3.7, y - 0.65], [x + 4.4, y + 3.4], [x + 0.9, y + 4]], STEEL); P.p([[x, y], [x + 3.7, y - 0.65], [x + 3.9, y + 0.5], [x + 0.2, y + 1.2]], '#e4eaf2'); P.l(x + 0.9, y + 4, x + 4.4, y + 3.4, 0.6, GOLD); }
    }
    // neck and mane: thick, rising from the withers to the skull, shaggy along the throat and nape
    const hx = 36 + ox + lunge * 0.3, hy = by - 6.5 + (pose.atk === 1 ? 1.6 : 0);
    A.part(g, 'neck', { zs: 1.1 }); P.p([[25.5 + ox, by - 5.6], [hx - 2.6, hy - 3.2], [hx + 1.4, hy + 3], [31.6 + ox, by + 4.4], [27 + ox, by + 3]], sh(ruff, -0.26));
    P.p([[25.5 + ox, by - 5.4], [hx - 2.8, hy - 3], [hx + 0.4, hy + 2.2], [30.4 + ox, by + 2.4], [27 + ox, by + 1]], ruff);
    B.er(31.4 + ox, by - 3.6, 3.6, 3.2, -0.7, sh(ruff, 0.12));
    B.tufts([[27 + ox, by - 5.6, -2.5, 2.4], [29.4 + ox, by - 7, -2.4, 2.6], [31.6 + ox, by - 8.4, -2.3, 2.4]], dk, 1.1); // nape
    B.tufts([[33.6 + ox, by + 0.6, 1.7, 2.8], [31.6 + ox, by + 2.4, 1.9, 2.8], [35 + ox, by - 1.8, 1.4, 2.4]], sh(belly, -0.08), 1.2); // throat
    strokes(P, R, 30.6 + ox, by - 2.4, 3, 3.4, dk, 8, 1.7);
    // near foreleg, its shoulder over the mane
    A.part(g, 'legN'); L.fore(30 + ox, by + 0.8, ph + Math.PI, fur, true, { F: Q.fn, still, push: lunge * 0.7 });
    strokes(P, R, 29.4 + ox, by, 2, 3, dk, 4, 1.3);
    if (T >= 2) { // spiked collar
      A.part(g, 'neck', { zs: 1.1 }); const cc = T >= 3 ? IRON : LEATHER_D; P.l(30.8 + ox, hy + 0.4, 34 + ox, by + 0.2, 2.3, sh(cc, -0.3)); P.l(30.4 + ox, hy + 0.2, 33.6 + ox, by - 0.2, 1.3, cc);
      spikes(P, [[30 + ox, hy + 0.6, -2.4], [31.4 + ox, by - 4, -2.6], [33 + ox, by - 1.6, 2.9]], T >= 3 ? '#e8ecf2' : '#c8ccd4', T >= 3 ? 2.6 : 1.9);
    }
    // the head: far ear, broad skull, cheek ruff, a long muzzle stepping down from the brow
    A.part(g, 'ear', { z: -0.2, zp: 1.5, mirror: false }); P.p([[hx - 0.6, hy - 2.6], [hx + 0.4, hy - 7.4], [hx + 1.8, hy - 2.6]], dk2);
    A.part(g, 'head'); P.p([[hx + 1.2, hy + 1.2], [hx + 7.4, hy + 1.9 + open * 3.2], [hx + 6.6, hy + 3 + open * 3.2], [hx + 0.6, hy + 3.9]], dk); // jaw
    B.vol(hx, hy, 4.5, 4, 0.1, fur, { lo: -0.3, hi: 0.16 });
    B.tufts([[hx - 1.6, hy + 1.6, 2.3, 3.4], [hx - 0.2, hy + 2.6, 1.9, 2.8], [hx - 2.8, hy + 0.2, 2.7, 3]], lt, 1.2); // cheek ruff
    P.p([[hx + 1.8, hy - 2.4], [hx + 4.4, hy - 1.3], [hx + 8.6, hy - 0.8], [hx + 8.8, hy + 1], [hx + 7.4, hy + 1.8], [hx + 1.6, hy + 2.6]], fur);
    P.p([[hx + 2.6, hy + 0.4], [hx + 8.4, hy + 0.3], [hx + 7.4, hy + 1.8], [hx + 2, hy + 2.6]], sh(belly, -0.05)); // pale lip
    P.l(hx + 4, hy - 1.1, hx + 8, hy - 0.6, 0.8, lt); // the lit bridge
    if (open > 0.3) {
      P.p([[hx + 2, hy + 1.8], [hx + 5, hy + 1.6], [hx + 4.1, hy + 1.9 + open * 0.9], [hx + 4.6, hy + 2.3 + open * 1.9], [hx + 2, hy + 3]], '#5a1010'); /* the corner of the mouth, a short web: ahead of it you see out between the jaws */ P.l(hx + 3.4, hy + 2.8, hx + 6.4, hy + 2 + open * 2.4, 0.9, '#c0505a');
      for (const tx of [3.4, 5.2, 7.4]) P.p([[hx + tx - 0.5, hy + 1.5], [hx + tx + 0.5, hy + 1.5], [hx + tx, hy + 3]], '#f8f2dc'); P.l(hx + 6.6, hy + 2 + open * 2.8, hx + 6.7, hy + 0.9 + open * 2.8, 0.8, '#f4eed8');
    } else { P.l(hx + 2.6, hy + 2.2, hx + 7.8, hy + 1.6, 0.7, dk2); P.px(hx + 6.6, hy + 1.6, '#f4eed8'); }
    P.e(hx + 8.5, hy - 0.5, 1.15, 0.95, '#141010'); P.px(hx + 8.3, hy - 1, '#8a8080');
    if (T >= 3) { P.p([[hx - 0.6, hy - 4], [hx + 3, hy - 3], [hx + 7, hy - 1.6], [hx + 6.6, hy - 0.4], [hx + 3, hy - 0.9], [hx + 0.2, hy - 2.2]], STEEL); P.l(hx, hy - 3.6, hx + 6.4, hy - 1.7, 0.7, '#e8eef4'); P.e(hx + 1, hy - 3, 0.6, 0.6, GOLD); } // chanfron
    // the eye, under a heavy brow
    P.l(hx + 0.6, hy - 1.7, hx + 3.8, hy - 0.6, 1.5, dk2); if (glow) P.e(hx + 2.5, hy - 0.9, 1.7, 1.1, sh(eye, 0.2));
    P.e(hx + 2.5, hy - 0.8, 0.95, 0.7, glow ? '#fff8c8' : eye); P.px(hx + 2.8, hy - 1.1, '#ffffff');
    if (T >= 2) P.l(hx + 0.2, hy + 0.4, hx + 2.6, hy + 1.3, 0.7, '#b02020'); // war paint / scar
    // near ear, laid back when it snaps
    faceMarks(g, { r: 4.2, eyes: [[hx + 2.5, hy - 0.9, glow ? 1.6 : 1, 1, 0.1, eye]] }); A.part(g, 'ear', { z: 0.2, zp: 1.5, mirror: false }); const eb = pose.atk === 2 ? -1.6 : 0; P.p([[hx - 3, hy - 1.8], [hx - 1.9 + eb, hy - 8.4], [hx + 0.7, hy - 3]], sh(fur, -0.12)); P.p([[hx - 2.6, hy - 2.4], [hx - 1.9 + eb, hy - 7.8], [hx - 0.8, hy - 3]], fur); P.p([[hx - 1.6, hy - 3], [hx - 1.4 + eb, hy - 6.6], [hx + 0.1, hy - 3.1]], o.pal.inner || '#5a3a3a');
    if (o.frost) { // ice wolf: crystals bristling along the spine and shoulders
      A.part(g, 'spine'); for (let i = 0; i < 6; i++) { const x = 14.6 + i * 2.7 + ox, y = by - 4.4 - i * 0.45, h = 3 + (i % 2) * 1.4 + (T - 1) * 0.5; P.p([[x - 1.1, y + 0.6], [x - 0.9, y - h], [x + 1.2, y + 0.6]], '#7fc4ea'); P.p([[x - 0.7, y + 0.5], [x - 0.9, y - h + 0.5], [x + 0.3, y + 0.5]], '#e8f8ff'); }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    return frame(fin(c, o.seed + T * 7 + (pose.walk || 0), 0.11), 22 * k, gy * k, (gy - hy + 9) * k, (hx + 3.5) * k, (hy - 0.5) * k, 5.5 * k);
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
    const R = A.rng(51 + T * 13), ph = (pose.walk || 0) * Math.PI / 2, B = beastKit(P, g), still = !!pose.atk;
    const lunge = pose.atk === 2 ? 2.5 : pose.atk === 1 ? -1.5 : 0, gy = 24.4, GA = G.Gait && G.Gait.four(pose, { k, ax: 19, A: 5, up: 2.8, leg: 10, bob: 1.2, hn: 13.8, hf: 14.6, fn: 25, ff: 26, L: 2.7, fc: 0.2, kind: 'cloven' }), Q = GA || {}, by = 15 - (GA ? GA.bob - 0.4 : Math.abs(Math.cos(ph)) * 0.4) + (pose.atk === 1 ? 1 : 0), ox = lunge; if (GA) G.Gait.rock(g, GA, 19, 15, 0.08);
    const fur = '#6b4a34', dk = '#432c1e', dk2 = '#2e1e14', lt = '#93704f', snout = '#c98a7a';
    const L = B.legs(gy, { z: 0.8, hoof: '#1e1410', stride: 0.9, gait: GA });
    A.part(g, 'tail'); { const ty = Math.sin(ph) * 0.8; P.l(8.4 + ox, by - 2.4, 6 + ox, by - 3, 1, dk); P.l(6 + ox, by - 3, 5 + ox, by - 0.4 + ty, 0.9, dk); P.e(4.9 + ox, by + 0.6 + ty, 0.9, 1.2, dk2); } // tail with a tuft
    A.part(g, 'legF'); L.hind(13.4 + ox, by + 0.6, ph + Math.PI, sh(dk, -0.1), false, { F: Q.hf, still, push: 1.6 }); L.fore(23 + ox, by + 1.4, ph, sh(dk, -0.1), false, { F: Q.ff, still, push: -1.8 });
    // a wedge of muscle: narrow rump, enormous humped shoulders
    A.part(g, 'body', { zs: 1 }); B.vol(14.6 + ox, by, 7.4, 5.5, 0.1, fur, { lo: -0.3, hi: 0.1 });
    B.vol(22.4 + ox, by - 1.2, 8, 7.1, 0.08, fur, { lo: -0.3, hi: 0.12 });
    B.er(18.4 + ox, by + 3.9, 7.4, 1.6, -0.05, sh(dk, 0.08)); B.er(16 + ox, by - 3.8, 4.6, 0.9, -0.12, lt);
    B.arc(17.4 + ox, by + 0.6, 3, 4.4, 0.1, -1, 0.9, sh(fur, -0.2), 0.7); B.arc(20 + ox, by + 1, 2.4, 4, 0.1, -0.7, 0.9, sh(fur, -0.18), 0.6);
    strokes(P, R, 18 + ox, by - 0.5, 9, 4.6, dk, 18, 1.8); strokes(P, R, 20 + ox, by - 2.6, 8, 2.4, lt, 8, 1.5);
    // the bristle mane: two rows of stiff hair standing along the hump, tallest over the shoulders
    A.part(g, 'spine', { t: 1.6 }); for (let i = 0; i < 12; i++) { const t = i / 11, x = 11 + t * 17 + ox, y = by - 4.4 - Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62) * 3.2 + (t > 0.8 ? (t - 0.8) * 9 : 0), h = 2 + Math.sin(t * Math.PI) * 2.4 + (i % 2) * 0.5; B.tufts([[x, y + 0.8, -2.0 + t * 0.25, h]], i % 2 ? dk2 : dk, 0.9); }
    A.part(g, 'body', { zs: 1 }); if (T === 2) { for (const [w, d, cl] of [[1.9, 0, LEATHER_D], [1, -0.35, LEATHER]]) { P.l(17.6 + ox + d, by - 5.4, 18.6 + ox + d, by + 4.6, w, cl); P.l(18.4 + ox, by - 0.4 + d, 27 + ox, by + 2.6 + d, w, cl); } P.e(18.4 + ox, by - 0.4, 1.4, 1.4, STEEL_D); P.e(18.1 + ox, by - 0.7, 0.8, 0.8, '#dfe6ee'); spikes(P, [[17.8 + ox, by - 4, -2], [22 + ox, by + 0.6, -1.4]], '#c8ccd4', 2); }
    A.part(g, 'legN'); L.hind(14.4 + ox, by + 0.8, ph, fur, true, { F: Q.hn, still, push: -lunge * 0.3 });
    if (T >= 3) { // iron plates riveted over the hump, each with a spike
      A.part(g, 'body', { zs: 1 }); for (let i = 0; i < 4; i++) { const x = 11.4 + i * 3.9 + ox, y = by - 4 - i * 0.75; P.p([[x - 0.4, y - 0.4], [x + 4, y - 1.2], [x + 4.8, y + 4], [x + 0.6, y + 4.6]], '#33363c'); P.p([[x, y], [x + 3.7, y - 0.7], [x + 4.2, y + 3.2], [x + 0.8, y + 3.8]], IRON); P.p([[x, y], [x + 3.7, y - 0.7], [x + 3.9, y + 0.6], [x + 0.2, y + 1.2]], '#8a909a'); P.px(x + 1.4, y + 2.8, '#b8bec8'); spikes(P, [[x + 1.8, y - 0.4, -1.7]], '#e8ecf2', 2.8); }
    }
    // head: a long wedge carried low, the cheek heavy, the snout a pink disc
    const hx = 30 + ox + lunge * 0.3, hy = by + 0.4 + (pose.atk === 1 ? 1 : 0);
    A.part(g, 'neck', { zs: 1.1 }); P.p([[22 + ox, by - 5.6], [hx + 0.6, hy - 3.8], [hx + 1, hy + 4], [23 + ox, by + 4.6]], sh(fur, -0.24)); P.p([[22 + ox, by - 5.4], [hx + 0.4, hy - 3.6], [hx - 0.4, hy + 2.2], [23 + ox, by + 2.6]], fur);
    A.part(g, 'legN'); L.fore(24.6 + ox, by + 1.6, ph + Math.PI, fur, true, { F: Q.fn, still, push: lunge * 0.5 }); strokes(P, R, 24 + ox, by, 2.4, 3.2, dk, 5, 1.4);
    A.part(g, 'ear', { z: -0.2, zp: 1.5, mirror: false }); P.p([[hx - 3.6, hy - 2.6], [hx - 4.4, hy - 6.4], [hx - 0.8, hy - 3.6]], dk2); // far ear
    A.part(g, 'head'); B.vol(hx, hy, 4.7, 4, 0.12, fur, { lo: -0.28, hi: 0.14 });
    P.p([[hx + 0.6, hy - 3.2], [hx + 7, hy - 0.9], [hx + 7.2, hy + 2.8], [hx + 1.4, hy + 3.9]], sh(fur, -0.24)); P.p([[hx + 0.6, hy - 3.2], [hx + 7, hy - 0.9], [hx + 7, hy + 1.4], [hx + 1.6, hy + 2.2]], fur); P.l(hx + 1.6, hy - 2.4, hx + 6.6, hy - 0.8, 0.8, lt);
    if (pose.atk === 2) P.p([[hx + 2.6, hy + 2.9], [hx + 6.8, hy + 2.6], [hx + 5.6, hy + 4.4], [hx + 2.4, hy + 4]], '#5a1414'); else P.l(hx + 2.4, hy + 3, hx + 6.4, hy + 2.6, 0.7, dk2);
    B.tufts([[hx - 1.8, hy + 2.4, 2, 2.6], [hx - 0.2, hy + 3, 1.7, 2.2]], dk, 1); // jowl hair
    P.e(hx + 7.4, hy + 0.9, 1.35, 2.1, sh(snout, -0.25)); P.e(hx + 7.3, hy + 0.6, 1.1, 1.6, snout); P.px(hx + 7.6, hy + 0.2, '#3a1c18'); P.px(hx + 7.6, hy + 1.6, '#3a1c18');
    const tusk = T >= 3 ? '#f8f4e8' : BONE, tl = T >= 3 ? 1.35 : T >= 2 ? 1.2 : 1; // tusks curling up out of the lip
    P.l(hx + 6.6, hy + 2.6, hx + 8.6, hy + 2 - tl, 0.8, sh(tusk, -0.3)); P.l(hx + 3.2, hy + 2.8, hx + 4.6, hy + 2, 1.2, tusk); P.l(hx + 4.6, hy + 2, hx + 4.4, hy + 1.2 - 2.4 * tl, 0.8, tusk); // the far one peeks past the snout
    if (T >= 3) P.l(hx + 4, hy + 1.9, hx + 5, hy + 1.6, 1.2, STEEL_D); // iron-capped at the root
    P.l(hx - 0.2, hy - 2.6, hx + 3.4, hy - 1.4, 1.5, dk2); P.e(hx + 1.9, hy - 1.3, 0.95, 0.75, T >= 3 ? '#ff6a2a' : '#e8c070'); P.px(hx + 2.1, hy - 1.4, T >= 3 ? '#ffe0a0' : '#1a0e0a');
    faceMarks(g, { r: 4.4, eyes: [[hx + 1.9, hy - 1.4, 0.95, 0.9, 0, '#e8c070']] });
    A.part(g, 'ear', { z: 0.2, zp: 1.5, mirror: false }); P.p([[hx - 2.8, hy - 1.6], [hx - 3, hy - 6], [hx + 0.2, hy - 2.8]], sh(fur, -0.1)); P.p([[hx - 2, hy - 2.4], [hx - 2.4, hy - 4.8], [hx - 0.6, hy - 2.9]], '#8a5a4a');
    if (T >= 2) P.l(hx + 0.4, hy + 0.6, hx + 3.8, hy + 1, 0.8, T >= 3 ? '#e8ecf2' : '#c02020');
    g.setTransform(1, 0, 0, 1, 0, 0);
    return frame(fin(c, 51 + T + (pose.walk || 0), 0.11), 19 * k, 24 * k, (24 - hy + 8) * k, (hx + 3) * k, hy * k, 5 * k);
  }
  A.register('beast_boar', (p, t) => boar(p, t));

  // ================================================================ GIANT RAT
  function rat(pose, tier) {
    const T = tier, s = 0.8 * (1 + (T - 1) * 0.15), k = K * s;
    const [c, g] = A.canvas(Math.ceil(30 * k), Math.ceil(18 * k)), P = A.pen(g); g.scale(k, k);
    const ph = (pose.walk || 0) * Math.PI / 2, lunge = pose.atk === 2 ? 2 : pose.atk === 1 ? -1 : 0, gy = 16.4, GA = G.Gait && G.Gait.four(pose, { k, ax: 14, A: 3.9, up: 1.9, leg: 6, bob: 0.9, hn: 12.4, hf: 12.9, fn: 19.2, ff: 19.8, L: 2.3, fc: 0.5, kind: 'paw' }), Q = GA || {}, by = 11 - (GA ? GA.bob - 0.3 : Math.abs(Math.cos(ph)) * 0.4), ox = lunge, B = beastKit(P, g), R = A.rng(71 + T); if (GA) G.Gait.rock(g, GA, 14, 11, 0.12);
    const fur = T >= 3 ? '#5a544c' : '#7a6e64', dk = sh(fur, -0.38), lt = sh(fur, 0.28), pink = '#d89a9a', pinkD = '#a86a6c';
    // the bare ringed tail, thick at the root, whipping out behind
    A.part(g, 'tail'); for (let i = 0; i <= 14; i++) { const t = i / 14, x = 8.6 + ox - t * 8.4, y = by + 1.6 + Math.sin(t * 3.4 + ph) * 1.7 + t * 0.6, r = 1.25 - t * 0.7; P.e(x, y, r, r, i % 3 === 2 ? pinkD : pink); }
    const leg = (x, p, col, hind, near) => { const F = GA && (hind ? (near ? GA.hn : GA.hf) : near ? GA.fn : GA.ff), sw = Math.sin(p); let f = F ? [F.X, gy - 0.6 + F.y] : [x + sw * 1.7 + (hind ? 0.6 : 0.8), gy - 0.6 - Math.max(0, Math.cos(p)) * 0.6]; if (F && F.R && F.R.loc) f = F.R.loc(f[0], f[1]);
      const kn = F ? G.Gait.knee(x, by + 0.8, f[0], f[1], 2.7, 2.9, hind ? 1 : -1) : hind ? [x + 1.4, by + 2.4] : [x - 0.7, by + 2.6];
      B.seg([x, by + 0.8], kn, hind ? 2 : 1.4, 1, col, near); B.seg(kn, f, 0.9, 0.65, col, false); P.l(f[0] - 0.4, f[1] + 0.2, f[0] + 1.6, f[1] + 0.3, 0.8, near ? pink : pinkD); };
    A.part(g, 'legF'); leg(11.6 + ox, ph + Math.PI, dk, true, false); leg(17 + ox, ph, dk, false, false);
    // a hunched, matted body: fat haunches, narrowing to the shoulders
    A.part(g, 'body', { zs: 1 }); B.vol(12.6 + ox, by - 0.4, 5.7, 4.3, -0.06, fur, { lo: -0.32, hi: 0.18 }); B.vol(17.2 + ox, by, 4, 3.4, 0.14, fur, { lo: -0.3, hi: 0.14 });
    B.er(14.6 + ox, by + 2.7, 5, 0.9, 0, sh(fur, -0.12)); strokes(P, R, 13.4 + ox, by - 1, 5, 2.8, dk, 10, 1.4, 0.7); strokes(P, R, 13 + ox, by - 2.6, 4, 1.2, lt, 5, 1.2, 0.6);
    B.tufts([[9.6 + ox, by - 3.2, -2.5, 1.7], [12.4 + ox, by - 4.4, -2.3, 1.8], [15.4 + ox, by - 3.6, -2.2, 1.7]], dk, 0.8);
    if (T >= 2) for (const [x, y, r] of [[11 + ox, by + 0.4, 1.1], [14.4 + ox, by - 1.8, 0.95]]) { P.e(x, y, r + 0.3, r, '#4a5a24'); P.e(x - 0.2, y - 0.2, r * 0.7, r * 0.65, '#9ac848'); } // plague sores
    A.part(g, 'legN'); leg(12.6 + ox, ph, fur, true, true); B.arc(11.6 + ox, by + 0.6, 3.2, 3, 0, -0.6, 1.5, dk, 0.6);
    leg(18.6 + ox, ph + Math.PI, fur, false, true);
    if (T >= 3) { A.part(g, 'body', { zs: 1 }); P.l(18.6 + ox, by - 3.4, 20 + ox, by + 2.2, 1.7, '#33363c'); P.l(18.3 + ox, by - 3.2, 19.6 + ox, by + 1.6, 0.8, '#8a909a'); spikes(P, [[17.8 + ox, by - 3, -2.4], [18.7 + ox, by - 0.8, -2.9]], '#e8ecf2', 1.9); } // collar
    // the head: a long pointed face, cupped pink ears, yellow gnawing teeth, whiskers
    const hx = 21.2 + ox + lunge * 0.3, hy = by - 0.9, op = pose.atk === 2 ? 1 : 0;
    A.part(g, 'ear', { z: -0.35, zp: 1, t: 0.8, mirror: false }); P.e(hx - 0.2, hy - 2.4, 1.3, 1.6, pinkD); // far ear
    A.part(g, 'head'); if (op) P.p([[hx + 1.2, hy + 1.2], [hx + 4.8, hy + 1.2], [hx + 3.6, hy + 3], [hx + 0.6, hy + 2.4]], '#5a1414');
    B.vol(hx, hy, 2.9, 2.5, 0.12, fur, { lo: -0.3, hi: 0.2 });
    P.p([[hx + 0.8, hy - 1.8], [hx + 5.8, hy + 0.1], [hx + 5.6, hy + 1.3], [hx + 0.8, hy + 2]], fur); P.p([[hx + 1, hy + 1], [hx + 5.6, hy + 0.9], [hx + 0.8, hy + 2.1]], dk); P.l(hx + 1.4, hy - 1.2, hx + 5, hy + 0, 0.6, lt);
    P.e(hx + 5.9, hy + 0.5, 0.85, 0.75, pink); P.l(hx + 4.4, hy + 1.4, hx + 4.4, hy + 2.5 + op * 0.5, 0.9, '#f0dc90');
    A.part(g, 'ear', { z: 0.35, zp: 1, t: 0.8, mirror: false }); B.er(hx - 1.4, hy - 2.1, 1.7, 1.9, -0.3, sh(fur, -0.15)); B.er(hx - 1.3, hy - 2, 1.05, 1.3, -0.3, pink); A.part(g, 'head');
    P.e(hx + 1.6, hy - 0.5, 0.85, 0.75, T >= 3 ? '#9aff4a' : '#120a08'); P.px(hx + 1.7, hy - 0.8, T >= 3 ? '#eaffd0' : '#e8e0d8');
    P.l(hx + 4.8, hy + 0.6, hx + 7.4, hy - 0.6, 0.45, '#cfc6b6'); P.l(hx + 4.8, hy + 1, hx + 7.4, hy + 1.8, 0.45, '#cfc6b6');
    faceMarks(g, { r: 2.7, eyes: [[hx + 1.6, hy - 0.5, 0.9, 0.85, 0, '#120a08']] });
    
    g.setTransform(1, 0, 0, 1, 0, 0);
    return frame(fin(c, 71 + T + (pose.walk || 0), 0.1), 14 * k, 16 * k, (16 - hy + 5) * k, (hx + 1.5) * k, hy * k, 3.2 * k);
  }
  A.register('beast_rat', (p, t) => rat(p, t));

  // ================================================================ GIANT SPIDER
  function spider(pose, tier) {
    const T = tier, s = 0.95 * (1 + (T - 1) * 0.14), k = K * s;
    const [c, g] = A.canvas(Math.ceil(40 * k), Math.ceil(29 * k)), P = A.pen(g); g.scale(k, k);
    const ph = (pose.walk || 0) * Math.PI / 2, rear = pose.atk === 1 ? 1 : 0, lunge = pose.atk === 2 ? 2 : 0, gy = 22, by = 15 - rear * 1.5, ox = lunge, B = beastKit(P, g), R = A.rng(93 + T);
    const body = T >= 3 ? '#352b42' : '#4a3b42', dk = sh(body, -0.4), out = sh(body, -0.72), legN = sh(body, 0.16), legF = sh(body, -0.32), mark = T >= 3 ? '#7aff5a' : '#d03030', markD = T >= 3 ? '#2f8a2a' : '#7a1418';
    const bx = 22 + ox;
    // four pairs of jointed legs, arching high over the body: femur up to the knee, shin down to a fine hooked foot. The near ones
    // carry a dark contour so each reads against the body behind it
    const FZ = [8.6, 14, 14.6, 10], FOOT = [15.6, 9.4, -5.4, -15.4], KNEE = [8.8, 5, -4.4, -8.6], KY = [-8.4, -9.6, -9.8, -7.4], GA = G.Gait && G.Gait.eight(pose, { k, ax: 18, A: 3.5, up: 2.2, leg: 6, xs: FOOT.map((v) => 22 + v), xf: FOOT.map((v) => 23 + v * 0.84), L: 1.4, z: FZ }); // (FZ: how far to its side a foot stands: the near ones come down lower on the screen, the far ones higher, as in its other views)
    const leg = (i, near) => {
      const p = ph + (i % 2) * Math.PI + (near ? 0 : Math.PI), step = GA ? GA.of(i, near).x : Math.sin(p) * 1.6, lift = GA ? -GA.of(i, near).y : Math.max(0, Math.cos(p)) * 1.2, raise = rear && i < 2 ? 6 : 0, f = near ? 1 : 0.84, d = FOOT[i] > 0 ? 1 : -1, zy = (near ? 1 : -1) * FZ[i] * 0.34;
      const hip = [bx + 1.6 - i * 1.1, by - 0.8], kn = [bx + KNEE[i] * f + (near ? 0 : 1.2) + step * 0.3, by + KY[i] + zy * (near ? 0.25 : 0.3) - raise * 0.5 - lift * 0.35], ft = [bx + FOOT[i] * f + (near ? 0 : 1) + step, gy - 0.7 + zy - lift - raise], col = near ? legN : legF;
      const an = [kn[0] + (ft[0] - kn[0]) * 0.52 + d * 1.1, kn[1] + (ft[1] - kn[1]) * 0.46];
      A.part(g, near ? 'wingN' : 'wingF', { root: hip, out: i === 1 || i === 2 ? 1.25 : 0.8, z: near ? 0.35 : -0.35, t: 1.1 });
      if (near) { B.cap(hip, kn, 1.7, 1.55, out); B.cap(kn, an, 1.55, 1.3, out); B.cap(an, ft, 1.3, 0.9, out); }
      B.seg(hip, kn, near ? 1.15 : 0.9, near ? 1.05 : 0.85, col, near); B.seg(kn, an, near ? 1.05 : 0.8, near ? 0.8 : 0.65, col, near); B.seg(an, ft, near ? 0.8 : 0.65, 0.45, sh(col, -0.18), false);
      if (near) { P.e(kn[0], kn[1], 1, 0.95, sh(col, 0.22)); P.px(an[0], an[1], mark); P.l(kn[0] + d * 0.8, kn[1] + 1.6, kn[0] + d * 2.2, kn[1] + 1.2, 0.5, dk); if (T >= 2) P.l(kn[0], kn[1] - 0.5, kn[0] - d * 0.7, kn[1] - 2.6, 0.9, T >= 3 ? mark : '#8a7a80'); } // knee spur
    };
    for (const i of [2, 1, 3, 0]) leg(i, false); // (the furthest first)
    // the abdomen: a swollen, glossy egg carried high behind, banded, with a bright marking and spinnerets
    const ax = bx - 9.6, ay = by - 2.2;
    A.part(g, 'body', { zs: 1 }); P.p([[ax - 5, ay + 2.4], [ax - 7.8, ay + 4], [ax - 3.4, ay + 4.4]], dk);
    B.vol(ax, ay, 6.8, 5.7, -0.16, body, { lo: -0.42, hi: 0.18 });
    for (let i = 0; i < 3; i++) B.arc(ax + 3 - i * 3, ay + 0.2, 1.5, 4.8 - i * 0.5, -0.1, 1.8, 4.4, dk, 0.6);
    A.topGlass(P, (x, y) => [ax + x * 0.987 + y * 0.159, ay - x * 0.159 + y * 0.987], 6.8, 5.7, { x0: -0.4, L: 4.8, w0: 0.1, w1: 0.95, col: mark, dark: markD }); // an hourglass on top of it
    B.er(ax - 2.6, ay - 3.4, 2, 0.75, -0.4, sh(body, 0.5)); strokes(P, R, ax - 1, ay - 1, 5, 4, dk, 6, 1.2, 0.55);
    for (let i = 0; i < (T >= 2 ? 7 : 5); i++) { const t = i / (T >= 2 ? 6 : 4), a = -2.75 + t * 1.7; B.tufts([[ax + Math.cos(a) * 6.3, ay + Math.sin(a) * 5.3, a, T >= 2 ? 2.2 : 1.4]], dk, 0.6); } // bristles
    if (T >= 3) { for (const [x, y, x2, y2] of [[-5.4, -0.6, -3.2, -2.8], [-5, 1.6, -3, 0.2], [3.4, -3.2, 4.6, -1.2]]) P.l(ax + x, ay + y, ax + x2, ay + y2, 0.7, mark); }
    // cephalothorax: a hard shield with a groove down it
    A.part(g, 'body', { zs: 1 }); P.e(bx - 2.6, by - 0.6, 1.6, 1.8, out); B.vol(bx + 1, by - 0.9, 4.5, 3.5, 0.1, body, { lo: -0.38, hi: 0.2 }); B.arc(bx + 0.8, by - 0.6, 2.6, 1.7, 0, 3.4, 5.7, dk, 0.6);
    for (const i of [3, 0, 2, 1]) leg(i, true);
    // the face, out in front of the legs: a cluster of eyes over two swollen chelicerae and curved fangs, spread wide to bite
    const hx = bx + 6, hy = by - 0.2, eyeC = T >= 3 ? '#9aff6a' : '#ff3a3a', eyeD = '#1a0c12', bite = pose.atk === 2, fo = bite ? 1.5 : rear ? 0.7 : 0, fang = T >= 3 ? '#d8f0c8' : '#ece2cc';
    A.part(g, 'head'); P.e(hx, hy, 4.1, 3.5, out); B.vol(hx - 0.1, hy - 0.2, 3.6, 3, 0.1, sh(body, 0.04), { lo: -0.3, hi: 0.22 });
    if (bite) P.e(hx + 2, hy + 3, 1.7, 1.4, '#6a0e1e');
    for (const [dx, sp, q] of [[0.4, -fo * 0.6, -0.26], [2.6, fo, 0]]) { const x = hx + dx, y = hy + 1.9; P.e(x, y, 1.55, 1.75, out); P.e(x - 0.1, y - 0.1, 1.15, 1.35, sh(body, q ? -0.15 : 0.12)); P.l(x + sp * 0.5, y + 1.5, x + sp, y + 2.9, 1.2, sh(fang, q)); P.l(x + sp, y + 2.9, x + sp - 0.7, y + 4.2, 0.8, sh(fang, q)); }
    P.l(hx + 3.2, hy + 0.2, hx + 5.2 + fo * 0.6, hy + 0.8, 1.1, legN); P.l(hx + 5.2 + fo * 0.6, hy + 0.8, hx + 5.6 + fo, hy + 2.8, 0.8, legN); // a pedipalp feeling ahead
    for (const [ex, ey] of [[1, -1.2], [3, -0.6]]) { P.e(hx + ex, hy + ey, 1.25, 1.25, eyeD); P.e(hx + ex, hy + ey, 0.85, 0.85, eyeC); P.px(hx + ex - 0.5, hy + ey - 0.6, '#ffffff'); }
    for (const [ex, ey] of [[-0.8, -2], [-1.8, -1], [1.6, -2.7]]) { P.e(hx + ex, hy + ey, 0.7, 0.7, eyeD); P.px(hx + ex, hy + ey, eyeC); }
    if (bite) P.px(hx + 2.6 + fo, hy + 6.6, '#9aff6a'); // venom drips from the fang
    g.setTransform(1, 0, 0, 1, 0, 0);
    return frame(fin(c, 91 + T + (pose.walk || 0), 0.1), (bx - 4) * k, gy * k, (gy - by + 9) * k, hx * k, hy * k, 4.6 * k);
  }
  A.register('beast_spider', (p, t) => spider(p, t), { shoot: true });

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
    // a step of a walk (opt.F: js/gait.js): the paw on the ground at F.X, the wrist or heel m from it, all tipping over the toes
    const step = (F, m, a, b) => { const x = F.X, y = gy + F.y, T = { tilt: Math.max(-0.2, Math.min(1.1, F.tilt * 1.1)) }, at = (q) => { const j = G.Gait.ankle(T, x + q[0], y + q[1], x + a, x - b, y); return F.R && F.R.loc ? F.R.loc(j[0], j[1]) : j; }; return { W: at(m), at, t: T.tilt - (F.R && F.R.rot || 0) }; };
    return {
      fore(x, by, p, col, near, opt = {}) {
        const st = opt.F && step(opt.F, [-1.2 * z, -2.1 * z], 2.6 * z, 1.9 * z);
        const sw = Math.sin(p), lift = opt.reach ? 0 : Math.max(0, Math.cos(p)) * 1.3, dkc = sh(col, -0.45);
        const S = [x - 0.6 * z, by + 1 * z], Lm = (5.7 + 5.3) * zl * 0.97;
        let W = st ? st.W : opt.reach || [x + 0.9 + sw * 2.2 + (opt.push || 0), gy - 2 * z - lift];
        if (opt.reach) { const dx = W[0] - S[0], dy = W[1] - S[1], d = Math.hypot(dx, dy); if (d > Lm) W = [S[0] + dx / d * Lm, S[1] + dy / d * Lm]; } // a swipe reaches no further than the arm
        const E = ik(S, W, 5.7 * zl, 5.3 * zl, -1);
        if (opt.reach) { const ol = sh(col, -0.55); cap(S[0], S[1], E[0], E[1], 3.1 * z + 0.7, 2.5 * z + 0.7, ol); cap(E[0], E[1], W[0], W[1], 2.1 * z + 0.7, 1.5 * z + 0.7, ol); } // a contour so a raised paw reads against the body
        seg(S, E, 3.1 * z, 2.5 * z, col, near); // thick upper arm (its top hides under the shoulder)
        if (!opt.bare) mass(x - 1 * z, by - 2.4 * z, 3.8 * z, 5.4 * z, -0.3, col, near ? 0.2 : 0); // scapula + shoulder
        mass(E[0] + 0.3, E[1] - 1.5 * z, 2.2 * z, 2.8 * z, -0.25, col, 0); // triceps swelling over the elbow
        seg(E, W, 2.1 * z, 1.5 * z, col, near); // forearm, narrowing to the wrist
        const pa = st ? st.t : opt.reach ? Math.atan2(W[1] - E[1], W[0] - E[0]) * 0.7 : lift * 0.25;
        const pc = st ? st.at([0, -1.2 * z]) : opt.reach ? [W[0] + Math.cos(pa) * 1.5 * z, W[1] + Math.sin(pa) * 1.5 * z] : [W[0] + Math.cos(pa) * 1.2 * z, W[1] + 0.9 * z + Math.sin(pa) * 1.2 * z];
        er(pc[0], pc[1], 2.6 * z, 1.35 * z, pa, sh(col, -0.15)); // broad paw
        claws(pc[0] + Math.cos(pa) * 1.6 * z, pc[1] + Math.sin(pa) * 1.6 * z, pa);
        if (near) { if (!opt.bare) arc(x - 1 * z, by - 2.4 * z, 3.8 * z, 5.4 * z, -0.3, 0.7, 2.9, dkc); fold(E, S, W, 1.9 * z, dkc); }
        return { S, E, W };
      },
      hind(x, by, p, col, near, opt = {}) {
        const sw = Math.sin(p), lift = Math.max(0, Math.cos(p)) * 1.2, dkc = sh(col, -0.45), st = opt.F && step(opt.F, [-2.4 * z, -2.5 * z], 2.4 * z, 3 * z);
        const Hp = [x + 0.4 * z, by + 0.8 * z], hk = st ? st.W : [x - 1.3 * z + sw * 2.2 + (opt.push || 0), gy - 2.5 * z - lift], Kn = ik(Hp, hk, 5.4 * zl, 5.2 * zl, 1);
        const toe = st ? st.at([1.5 * z, -1 * z]) : [hk[0] + 3.9 * z, gy - 1 * z - lift * 0.45];
        seg(Hp, Kn, 3.4 * z, 2.5 * z, col, near); // thigh, knee forward (its top hides under the haunch)
        mass(x - 0.8 * z, by - 0.6 * z, 5 * z, 6 * z, 0.3, col, near ? 0.18 : 0); // haunch
        seg(Kn, hk, 2.3 * z, 1.4 * z, col, near); // shin, back down to the hock
        seg(hk, toe, 1.35 * z, 1.45 * z, sh(col, -0.1), false); // long flat sole
        P.e(hk[0] - 0.4 * z, hk[1] + 0.1, 1.2 * z, 1.1 * z, sh(col, -0.08)); // heel
        claws(toe[0] + 0.5 * z, toe[1] + 0.3, st ? st.t : lift * 0.3);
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
    const rear = pose.atk === 1 ? 1 : 0, lunge = pose.atk === 2 ? 2.5 : 0, gy = 31, GA = G.Gait && G.Gait.four(pose, { k, ax: 23, A: 5.6, up: 3, leg: 13, bob: 1.1, hn: 16, hf: 14, fn: 32.4, ff: 31, L: 6.4, Lf: 5.4, fc: 0, kind: 'paw' }), Q = GA || {}, by = 18 - (GA ? GA.bob - 0.3 : Math.abs(Math.cos(ph)) * 0.6) - rear * 2, ox = lunge; if (GA) G.Gait.rock(g, GA, 23, 18, 0.05);
    const fur = '#6a4a30', dk = '#45301e', lt = '#8e6a48', muz = '#a07a58';
    // jointed legs, built like the giants' limbs: a shaded muscle mass over each joint, tapered bones between, creases where they fold.
    // front: scapula mass → thick upper arm → elbow (tucked back) → forearm → narrow wrist → broad clawed paw;
    // hind: haunch → thigh → knee (forward) → shin → hock (back and low: a bear walks on its whole sole) → long flat foot
    const L = bearLegs(P, g, gy, sh), hx = 37 + ox + lunge * 0.3, hy = by - 5 - rear * 1.5;
    const fore = (x, p, col, near) => L.fore(x, by, p, col, near, rear ? { reach: [x + 3.6, gy - 6.6] } : { F: near ? Q.fn : Q.ff, push: lunge * 0.5 });
    const hind = (x, p, col, near) => L.hind(x, by, p, col, near, { F: near ? Q.hn : Q.hf, push: -lunge * 0.5 });
    A.part(g, 'tail'); P.e(9 + ox, by - 2, 1.6, 1.4, dk); // stub tail
    A.part(g, 'legF'); hind(13 + ox, ph + Math.PI, dk, false); fore(29 + ox, ph, dk, false);
    A.part(g, 'body', { zs: 1 }); P.e(17 + ox, by, 9, 7, fur); P.e(27 + ox, by - 1.6, 9.4, 8, fur); // rump + shoulders
    P.e(26 + ox, by - 7.4, 6, 3, fur); // shoulder hump
    P.e(22 + ox, by + 4.6, 10, 2.6, sh(fur, 0.1)); P.e(22 + ox, by - 6.2, 9, 2, lt);
    strokes(P, R, 22 + ox, by - 1, 12, 6, dk, 26, 1.9);
    strokes(P, R, 23 + ox, by - 5, 9, 2.4, lt, 10, 1.6);
    A.part(g, 'legN'); hind(16 + ox, ph, fur, true);
    A.part(g, 'neck', { zs: 1.1 }); P.p([[30 + ox, by - 8], [hx, hy - 3.6], [hx + 1, hy + 3.6], [31 + ox, by + 2]], fur); // neck (behind the near shoulder)
    A.part(g, 'legN'); fore(31 + ox, ph + Math.PI, fur, true);
    A.part(g, 'body', { zs: 1 }); if (T >= 2) { P.l(19 + ox, by - 4, 23 + ox, by + 1, 0.9, '#c48080'); P.l(21 + ox, by - 4.4, 25 + ox, by + 0.4, 0.9, '#c48080'); }
    if (T === 2) { P.l(26 + ox, by - 9, 26.5 + ox, by + 6, 1.8, LEATHER); P.e(26.3 + ox, by - 2, 1.3, 1.3, '#c8ccd4'); }
    if (T >= 3) { P.p([[19 + ox, by - 6], [32 + ox, by - 10], [35 + ox, by - 4], [20 + ox, by - 2]], STEEL); P.p([[19 + ox, by - 6], [32 + ox, by - 10], [32.6 + ox, by - 8.8], [19.4 + ox, by - 4.8]], '#e0e6ee');
      for (let i = 0; i < 4; i++) spikes(P, [[22 + i * 3 + ox, by - 7 - i * 0.8, -1.9]], '#e8ecf2', 2.4); }
    // head
    A.part(g, 'head'); P.e(hx, hy, 5.2, 4.6, fur);
    P.e(hx - 2.4, hy - 4.2, 1.8, 1.7, fur); P.e(hx - 2.3, hy - 4.1, 1, 1, '#2e1e14'); A.part(g, 'head', { t: 2.7 * k });
    P.p([[hx + 2, hy - 1.8], [hx + 7.4, hy - 0.4], [hx + 7.4, hy + 2.4], [hx + 2, hy + 3]], muz);
    const open = pose.atk === 2 ? 1 : rear * 0.6;
    if (open) { P.p([[hx, hy + 2.4], [hx + 3, hy + 2.8 + open * 0.8], [hx + 6.6, hy + 2.6 + open * 2.5], [hx + 6.6, hy + 3.5 + open * 2.9], [hx + 3, hy + 4 + open * 2], [hx - 1, hy + 4.2]], sh(muz, -0.22)); P.p([[hx + 2, hy + 2], [hx + 4.8, hy + 2], [hx + 3.8, hy + 2.3 + open * 0.8], [hx + 4.4, hy + 2.7 + open * 1.5], [hx + 2, hy + 3.4]], '#5a1010'); P.l(hx + 3.4, hy + 2.8 + open * 1, hx + 5.6, hy + 2.5 + open * 2, 0.9, '#c0505a'); P.l(hx + 6.2, hy + 2.7 + open * 2.3, hx + 6.2, hy + 1.8 + open * 2.3, 0.9, BONE); P.l(hx + 3.4, hy + 2, hx + 3.5, hy + 3, 0.9, BONE); P.l(hx + 5.8, hy + 2, hx + 5.9, hy + 3, 0.9, BONE); }
    P.e(hx + 7.4, hy + 0.2, 1.3, 1.1, '#141010');
    P.e(hx + 2.2, hy - 1.6, 0.9, 0.75, T >= 3 ? '#ffb030' : '#1a0e0a'); P.px(hx + 2.4, hy - 1.9, '#fff');
    P.l(hx + 0.6, hy - 2.7, hx + 3.4, hy - 2.2, 1, dk);
    if (T >= 3) { P.p([[hx - 1.4, hy - 4.4], [hx + 5, hy - 3], [hx + 5, hy - 1.7], [hx - 1.4, hy - 2.4]], STEEL); P.e(hx + 2, hy - 3.3, 0.5, 0.5, GOLD); }
    faceMarks(g, { r: 4.9, ears: [[hx - 2.9, hy - 4.2, 1.5, 1.7]], earZ: 3.5, col: fur, eyes: [[hx + 2.2, hy - 1.7, 1, 1.1, 0, '#1a0e0a']] });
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
    const [c, g] = A.canvas(W, H), P = A.pen(g), R = A.rng(o.seed + T * 19), B = beastKit(P, g);
    const cx = Math.round(W * 0.42), fy = Math.round(h * 1.6);
    const ph = (pose.walk || 0) * Math.PI / 2, sw = Math.sin(ph), bob = Math.abs(Math.cos(ph)) * 0.5 * u;
    const lean = (o.lean || 0) * u + (pose.atk === 2 ? 1.2 * u : pose.atk === 1 ? -0.6 * u : 0);
    const skin = o.fur, far = sh(skin, -0.3), sk2 = sh(skin, -0.3), sk3 = sh(skin, 0.2), dark = sh(skin, -0.52), out = sh(skin, -0.7), px1 = (v) => Math.max(1, v * u);
    const legL = (o.legL || 5.6) * u, GA = G.Gait && G.Gait.two(pose, { A: 0.68 * legL, up: 2 * u, leg: legL, bob: 1 * u, cad: o.legL ? 1 : 0.85, n: 0.2 * u, f: 0.7 * u, L: (o.hoof ? 3 : o.digi ? 4.4 : 5.6) * u, fc: (o.hoof ? 0.4 : o.digi ? 0.8 : 1) * u, kind: o.hoof ? 'cloven' : o.digi ? 'paw' : 'bare' }), hipY = fy - legL - (GA ? GA.bob - 0.5 * u : bob), waist = (o.waist || 2.5) * u, shW = (o.shW || 4.6) * u, tTop = hipY - (o.torso || 5.8) * u;
    // legs: a heavy thigh, the knee thrust forward, a lean shin; the wolf and the bull go up on their hocks
    const leg = (off, col, near) => { const F = GA && (near ? GA.n : GA.f), x = F ? cx + (near ? 0.9 : -0.9) * u : cx + off, hip = [x, hipY + 0.5 * u], fX = F ? cx + F.X : 0, put = (a, b, draw) => (F ? G.Gait.put(g, F, a, b, fy, draw) : draw());
      if (o.digi) { let kn = [x + 1.4 * u, hipY + legL * 0.44], hk = [x - 0.8 * u, fy - 2 * u], ft = [x + 0.3 * u, fy - 0.8 * u]; const fB = ft; if (F) { const D = G.Gait.digi(F, hip, fX - F.x, fy, [-1.1 * u, -2 * u], legL * 0.44, legL * 0.44, 1); hk = D.hk; kn = D.kn; fB[0] = fX; ft = [fX + 0.1 * u, fy + F.y - 0.8 * u]; }
        B.seg(hip, kn, 2.1 * u, 1.35 * u, col, near); B.vol(x - 0.1 * u, hipY + 1.2 * u, 2.3 * u, 2.9 * u, -0.25, col, near ? { lo: -0.22, hi: 0.16 } : { lo: -0.12, hi: 0 });
        B.seg(kn, hk, 1.3 * u, 0.78 * u, col, near); B.seg(hk, ft, 0.8 * u, 0.85 * u, col, near); P.e(hk[0] - 0.2 * u, hk[1], 0.85 * u, 0.75 * u, col);
        if (near) { B.fold(kn, hip, hk, 1.2 * u, dark, px1(0.4)); B.arc(x - 0.1 * u, hipY + 1.2 * u, 2.3 * u, 2.9 * u, -0.25, 0.2, 1.7, dark, px1(0.35)); }
        B.tufts([[hk[0] - 0.4 * u, hk[1] - 0.4 * u, 2.7, 1.7 * u], [kn[0] - 1.6 * u, kn[1] + 0.4 * u, 2.5, 1.5 * u]], sh(col, -0.22), 0.6 * u);
        put(ft[0] + 1.6 * u, ft[0] - 1 * u, () => { if (o.hoof) { P.p([[ft[0] - 1.1 * u, fy - 1.5 * u], [ft[0] + 1.1 * u, fy - 1.5 * u], [ft[0] + 1.9 * u, fy], [ft[0] - 1.1 * u, fy]], '#1c1210'); P.l(ft[0] - 0.5 * u, fy - 1.2 * u, ft[0] + 0.9 * u, fy - 1.2 * u, px1(0.3), '#5a4a40'); P.l(ft[0] + 0.7 * u, fy - 0.9 * u, ft[0] + 0.9 * u, fy, px1(0.25), '#000000'); B.tufts([[ft[0] - 0.8 * u, fy - 1.9 * u, 1.9, 1.5 * u], [ft[0] + 0.3 * u, fy - 1.9 * u, 1.5, 1.3 * u]], sh(col, 0.08), 0.6 * u); }
        else { B.er(ft[0] + 0.8 * u, fy - 0.55 * u, 1.9 * u, 0.95 * u, 0, sh(col, -0.35)); B.er(ft[0] + 0.6 * u, fy - 0.8 * u, 1.6 * u, 0.7 * u, 0, col); for (let i = 0; i < 3; i++) P.l(ft[0] + (1.4 + i * 0.5) * u, fy - (0.9 - i * 0.2) * u, ft[0] + (2.2 + i * 0.4) * u, fy - (0.3 - i * 0.05) * u, px1(0.4), BONE); } });
      } else { let kn = [x + 0.7 * u, hipY + legL * 0.5], an = [x + 0.1 * u, fy - 1.3 * u]; const x0 = x; if (F) { an = G.Gait.ankle(F, fX + 0.1 * u, fy + F.y - 1.3 * u, fX + 3 * u, fX - 1.4 * u, fy + F.y); kn = G.Gait.knee(hip[0], hip[1], an[0], an[1], legL * 0.45, legL * 0.4, 1); }
        if (near) { A.part(g, 'legN', { t: 0.6 }); const oc = sh(col, -0.6); B.cap(hip, kn, 2.75 * u, 2.2 * u, oc); B.cap(kn, an, 2.2 * u, 1.9 * u, oc); A.part(g, 'legN'); } // a contour between the two legs
        B.seg(hip, kn, 2.2 * u, 1.7 * u, col, near); B.vol(x - 0.1 * u, hipY + 1.1 * u, 2.4 * u, 2.6 * u, -0.15, col, near ? { lo: -0.22, hi: 0.14 } : { lo: -0.12, hi: 0 }); B.seg(kn, an, 1.7 * u, 1.4 * u, col, near);
        const step = (x) => { B.er(x + 1 * u, fy - 0.8 * u, 2.7 * u, 1.2 * u, 0, sh(col, -0.36)); B.er(x + 0.7 * u, fy - 1.1 * u, 2.3 * u, 0.9 * u, 0, sh(col, -0.06));
        for (let i = 0; i < 3; i++) P.l(x + (2 + i * 0.6) * u, fy - (1.1 - i * 0.2) * u, x + (3 + i * 0.4) * u, fy - (0.4 - i * 0.1) * u, px1(0.45), BONE);
        B.tufts([[x - 1.2 * u, fy - 2 * u, 1.9, 1.6 * u], [x + 0.2 * u, fy - 2.2 * u, 1.6, 1.5 * u], [x + 1.5 * u, fy - 2.4 * u, 1.3, 1.4 * u]], sh(col, -0.06), 0.7 * u); }; // shaggy ankles
        if (F) put(fX + 3 * u, fX - 1.4 * u, () => step(fX)); else step(x0);
        if (near) B.fold(kn, hip, an, 1.2 * u, dark, px1(0.4)); }
    };
    const AJ = {};
    const arm = (sx, sy, a1, a2, col, front) => {
      const L1 = (o.arm || 3.4) * u, L2 = (o.arm || 3.4) * 0.95 * u;
      const E = [sx + Math.cos(a1) * L1, sy + Math.sin(a1) * L1], Hd = [E[0] + Math.cos(a2) * L2, E[1] + Math.sin(a2) * L2], S = [sx, sy], at = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      if (front) { A.part(g, 'armN', { t: 0.6 }); B.cap(S, E, 2.1 * u, 1.9 * u, out); B.cap(E, Hd, 1.9 * u, 1.6 * u, out); A.part(g, 'armN'); } // a dark contour, so the arm stands off the chest
      B.seg(S, E, 1.7 * u, 1.35 * u, col, false); const mb = at(S, E, 0.5), an1 = Math.atan2(E[1] - S[1], E[0] - S[0]); // upper arm with its biceps
      B.vol(mb[0] + 0.25 * u, mb[1] - 0.1 * u, 1.9 * u, 1.45 * u, an1, col, front ? { lo: -0.2, hi: 0.2 } : { lo: -0.1, hi: 0 });
      const mf = at(E, Hd, 0.3), an2 = Math.atan2(Hd[1] - E[1], Hd[0] - E[0]); B.seg(E, Hd, 1.35 * u, 1.05 * u, col, front); B.vol(mf[0], mf[1], 1.8 * u, 1.45 * u, an2, col, front ? { lo: -0.24, hi: 0.16 } : { lo: -0.1, hi: 0 });
      if (front) B.fold(E, S, Hd, 1.1 * u, dark, px1(0.4));
      B.tufts([[E[0] - 0.7 * u, E[1] + 0.3 * u, an1 + 0.5, 1.8 * u], [mf[0] - 0.9 * u, mf[1] + 0.7 * u, an2 + 0.7, 1.7 * u]], sh(col, -0.24), 0.6 * u); // elbow and forearm hair
      if (o.bracer && t2) { const p1 = at(E, Hd, 0.45), p2 = at(E, Hd, 0.85), bc = t3 ? STEEL : o.leather || LEATHER; B.cap(p1, p2, 1.6 * u, 1.4 * u, sh(bc, -0.4)); B.cap([p1[0] - 0.2 * u, p1[1] - 0.2 * u], [p2[0] - 0.2 * u, p2[1] - 0.2 * u], 1.25 * u, 1.05 * u, bc); B.cap([p1[0] - 0.6 * u, p1[1] - 0.4 * u], [p2[0] - 0.5 * u, p2[1] - 0.4 * u], 0.4 * u, 0.3 * u, sh(bc, 0.45)); }
      B.er(Hd[0], Hd[1], 1.65 * u, 1.5 * u, an2, sh(col, -0.36)); B.er(Hd[0] - 0.2 * u, Hd[1] - 0.25 * u, 1.35 * u, 1.1 * u, an2, sh(col, front ? 0.04 : 0)); if (front) for (let i = 0; i < 3; i++) { const q = -0.6 + i * 0.6; P.l(Hd[0] + (0.6 * Math.cos(an2) - q * Math.sin(an2)) * u, Hd[1] + (0.6 * Math.sin(an2) + q * Math.cos(an2)) * u, Hd[0] + (1.3 * Math.cos(an2) - q * Math.sin(an2)) * u, Hd[1] + (1.3 * Math.sin(an2) + q * Math.cos(an2)) * u, px1(0.25), dark); } // knuckles
      AJ[front ? 'F' : 'B'] = [sx, sy, E[0], E[1], Hd[0], Hd[1]]; // (for the ragdoll's joints)
      if (o.claws) for (let i = 0; i < 3; i++) { const a = an2 + (i - 1) * 0.5, x1 = Hd[0] + Math.cos(a) * 1.3 * u, y1 = Hd[1] + Math.sin(a) * 1.3 * u; P.l(x1, y1, x1 + Math.cos(a - 0.25) * 1.5 * u, y1 + Math.sin(a - 0.25) * 1.5 * u, px1(0.5), front ? BONE : sh(BONE, -0.3)); }
      return Hd;
    };
    A.part(g, 'tail'); if (o.tail) o.tail(P, cx, hipY, u, ph);
    // back leg + back arm
    A.part(g, 'legF'); leg(-1.8 * u - sw * 1.3 * u, far, false);
    A.part(g, 'armF'); const fsx = cx + lean + shW * 0.5; B.er(fsx, tTop + 1.6 * u, 2.1 * u, 2 * u, 0, far); // far shoulder, past the chest
    const backArm = pose.atk === 1 ? arm(fsx, tTop + 1.8 * u, 0.9, 0.2, far, false) : pose.atk === 2 ? arm(fsx, tTop + 1.8 * u, 1.9, 1.3, far, false) : arm(fsx, tTop + 1.8 * u, 1.35 - sw * 0.25, 0.85 - sw * 0.25, far, false);
    A.part(g, 'weaponF'); if (o.weapon2 && t3 && !pose.unarmed) o.weapon2(P, backArm[0], backArm[1], u, pose, T, true); // (put by: thrown away, or a tree club in hand)
    A.part(g, 'legN'); leg(1.8 * u + sw * 1.3 * u, skin, true);
    // torso: a hunched barrel of muscle: belly and flank, a deep chest over them, a hump of shoulders behind the neck
    A.part(g, 'torso', { zs: 1.25 }); P.p([[cx + lean - shW * 0.86, tTop + 1.6 * u], [cx + lean + shW * 0.86, tTop + 1.6 * u], [cx + waist * 1.02, hipY + 0.4 * u], [cx - waist * 1.02, hipY + 0.4 * u]], sk2);
    B.vol(cx + lean * 0.25, hipY - 1.3 * u, waist * 1.12, 2.3 * u, 0, skin, { lo: -0.28, hi: 0.08 });
    B.vol(cx + lean - shW * 0.05, tTop + 2.5 * u, shW * 0.98, 3 * u, 0.06, skin, { lo: -0.3, hi: 0.1 });
    B.vol(cx + lean - shW * 0.42, tTop + 1 * u, shW * 0.62, 1.7 * u, -0.25, skin, { lo: -0.18, hi: 0.2 }); // the hump
    if (o.chest) { const chx = cx + lean * 0.8 + shW * 0.42; B.er(chx, tTop + 3.6 * u, shW * 0.56, 2.7 * u, 0.05, sh(o.chest, -0.14)); B.er(chx + 0.1 * u, tTop + 2.8 * u, shW * 0.5, 1.6 * u, 0.05, o.chest); B.er(chx - 0.1 * u, tTop + 2.2 * u, shW * 0.34, 0.6 * u, 0.05, sh(o.chest, 0.22));
      if (o.abs) { B.arc(chx + 0.3 * u, tTop + 2.6 * u, shW * 0.42, 1.7 * u, 0, 0.4, 2.7, sh(o.chest, -0.42), px1(0.35)); P.l(chx + 0.2 * u, tTop + 2 * u, chx + 0.1 * u, hipY - 0.8 * u, px1(0.3), sh(o.chest, -0.36)); for (let i = 0; i < 2; i++) P.l(chx - 1.2 * u, tTop + (5.1 + i * 1.1) * u, chx + 1.4 * u, tTop + (5.2 + i * 1.1) * u, px1(0.3), sh(o.chest, -0.36)); }
      else B.tufts([-1.6, -0.6, 0.4, 1.4].map((q, i) => [chx + q * u, tTop + (4.4 + (i % 2) * 0.5) * u, 1.7, 2 * u]), sh(o.chest, -0.06), 0.8 * u); }
    strokes(P, R, cx + lean * 0.6 - shW * 0.3, tTop + 3.2 * u, shW * 0.7, 3.2 * u, sk2, o.furN || 14, 1.3 * u, px1(0.4)); strokes(P, R, cx + lean - shW * 0.4, tTop + 1 * u, shW * 0.5, 1 * u, sk3, 5, 1.1 * u, px1(0.35));
    B.tufts([[cx + lean - shW * 0.92, tTop + 2 * u, 2.5, 1.7 * u], [cx + lean - shW * 0.85, tTop + 3.6 * u, 2.3, 1.7 * u], [cx - waist * 1.05, hipY - 1.4 * u, 2.2, 1.6 * u]], sk2, 0.8 * u); // hair down the back
    if (o.scars && t2) { P.l(cx + lean - shW * 0.3, tTop + 2 * u, cx + lean + shW * 0.1, tTop + 4.6 * u, px1(0.4), '#d48c8c'); P.l(cx + lean, tTop + 2.4 * u, cx + lean + shW * 0.4, tTop + 4.4 * u, px1(0.4), '#d48c8c'); }
    if (o.gear) o.gear(P, cx + lean, tTop, hipY, shW, waist, u, T);
    // loin cloth: hide with folds under a belt
    if (o.loin) { const lc = o.loin, w1 = waist * 1.2; P.p([[cx - w1, hipY - 0.8 * u], [cx + w1, hipY - 0.8 * u], [cx + w1 * 1.02, hipY + 2.2 * u], [cx + waist * 0.5, hipY + 1.7 * u], [cx + 0.1 * u, hipY + 3 * u], [cx - waist * 0.5, hipY + 1.8 * u], [cx - w1, hipY + 2.5 * u]], sh(lc, -0.3)); P.p([[cx - w1, hipY - 0.8 * u], [cx + w1, hipY - 0.8 * u], [cx + w1 * 0.94, hipY + 1.6 * u], [cx + waist * 0.4, hipY + 1.1 * u], [cx, hipY + 2.4 * u], [cx - waist * 0.5, hipY + 1.2 * u], [cx - w1, hipY + 1.9 * u]], lc);
      for (const q of [-0.7, 0.05, 0.7]) P.l(cx + waist * q, hipY, cx + waist * q * 1.05, hipY + 1.5 * u, px1(0.3), sh(lc, -0.38));
      const bc = t3 ? STEEL_D : t2 ? LEATHER_D : sh(lc, -0.45); P.l(cx - w1, hipY - 0.7 * u, cx + w1, hipY - 0.7 * u, px1(0.9), bc); P.l(cx - w1, hipY - 0.95 * u, cx + w1, hipY - 0.95 * u, px1(0.3), sh(bc, 0.3)); if (t2) P.e(cx + 0.6 * u, hipY - 0.7 * u, 0.8 * u, 0.75 * u, t3 ? GOLD : '#c8ccd4'); }
    // head
    const hx = cx + lean + ((o.headX || 1.2) + 1.1) * u, hy = tTop - ((o.headUp || 0.4) + 0.9) * u;
    A.part(g, 'neck', { zs: 1.1 }); B.cap([cx + lean + 0.1 * u, tTop + 1.8 * u], [hx - 0.4 * u, hy + 0.6 * u], 2.5 * u, 1.9 * u, sh(skin, -0.34)); B.cap([cx + lean - 0.3 * u, tTop + 1.3 * u], [hx - 0.8 * u, hy + 0.2 * u], 2 * u, 1.5 * u, skin); // the thick neck
    const face = o.head(P, hx, hy, u, pose, T, B, g);
    // near shoulder + front arm (the far shoulder is drawn with the back arm, behind the torso)
    const nsx = cx + lean - shW * 0.16, [a1, a2] = pose.atk === 1 ? (o.windup || [-2.2, -2.8]) : pose.atk === 2 ? (o.strike || [0.55, 0.85]) : o.idle ? [o.idle[0] + sw * 0.2, o.idle[1] + sw * 0.25] : [1.6 + sw * 0.2, 1.05 + sw * 0.25];
    A.part(g, 'armN'); const [hx2, hy2] = arm(nsx, tTop + 1.7 * u, a1, a2, skin, true);
    B.er(nsx - 0.1 * u, tTop + 1.6 * u, 2.3 * u, 2.2 * u, 0, sh(skin, -0.42)); B.vol(nsx - 0.2 * u, tTop + 1.5 * u, 2.1 * u, 2 * u, 0, skin, { lo: -0.18, hi: 0.2 }); strokes(P, R, nsx - 0.2 * u, tTop + 2.2 * u, 1.3 * u, 1.1 * u, sk2, 4, 1 * u, px1(0.35)); // the deltoid
    A.part(g, 'armN', { zs: 1.3 }); if (o.pauldron) o.pauldron(P, nsx - 0.1 * u, tTop + 1 * u, u, T);
    A.part(g, 'weaponN'); if (o.weapon && !pose.unarmed) o.weapon(P, hx2, hy2, u, pose, T, false);
    A.part(g, 'armN', { zs: 1.3 }); if (o.weapon && !pose.unarmed && (t2 || o.hoof)) { P.e(hx2, hy2, 1.35 * u, 1.2 * u, sh(skin, -0.36)); P.e(hx2 - 0.2 * u, hy2 - 0.2 * u, 1.1 * u, 0.9 * u, skin); } // the fist closes over the haft
    const F = frame(fin(c, o.seed + T * 5 + (pose.walk || 0) + (pose.atk || 0) * 3, o.noise || 0.12), cx, fy, h, face.x, face.y, face.r);
    // where the body bends, for the ragdoll (js/ragdoll.js): relative to the feet anchor
    const rl = (x, y) => [x - cx, y - fy], legJ = (off) => o.digi ? [rl(cx + off, hipY + 0.9 * u), rl(cx + off + 1.3 * u, hipY + legL * 0.45), rl(cx + off - 0.6 * u, fy - 1.6 * u)]
      : [rl(cx + off, hipY + 0.9 * u), rl(cx + off, hipY + legL * 0.52), rl(cx + off + 0.5 * u, fy - 0.8 * u)];
    const [hB, kB, fB] = legJ(-1.8 * u - sw * 1.3 * u), [hF, kF, fF] = legJ(1.8 * u + sw * 1.3 * u), aF = AJ.F, aB = AJ.B;
    F.joints = { neck: rl(cx + lean + 0.55 * ((o.headX || 1.2) + 1.1) * u, tTop + 0.3 * u), pelvis: rl(cx, hipY), head: rl(hx, hy), hr: 2.5 * u, tw: (shW + waist) * 0.5, aw: 1.3 * u, lw: (o.digi ? 1.3 : 1.6) * u,
      shF: aF ? rl(aF[0], aF[1]) : null, elF: aF ? rl(aF[2], aF[3]) : null, haF: aF ? rl(aF[4], aF[5]) : null, shB: aB ? rl(aB[0], aB[1]) : null, elB: aB ? rl(aB[2], aB[3]) : null, haB: aB ? rl(aB[4], aB[5]) : null,
      hipF: hF, knF: kF, ftF: fF, hipB: hB, knB: kB, ftB: fB };
    return F;
  }
  // ---- owlbear head: feathered disc, big round eye, hooked beak
  const owlHead = (P, hx, hy, u, pose, T, g) => {
    const hr = 2.5 * u, fe = '#c8b890', disc = '#ece0c0';
    P.p([[hx - hr * 0.9, hy - hr * 0.5], [hx - hr * 1.2, hy - hr * 1.9], [hx - hr * 0.2, hy - hr * 0.8]], '#8a6a48'); // feather tuft
    A.part(g, 'head');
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
    if (T >= 3) { P.p([[hx + hr * 0.98, hy - hr * 0.42], [hx + hr * 0.3, hy - hr * 0.86], [hx - hr * 0.7, hy - hr * 1.02], [hx - hr * 0.1, hy - hr * 0.66]], '#c4a878'); P.l(hx - hr * 0.86, hy - hr * 0.9, hx - hr * 1.12, hy - hr * 1.7, 0.3 * u, '#d2b484'); } // (its head is bare: only the brow has gone pale; user, 29 Dec: "Remove headwear on the t3 owlbear")
    return { x: hx + hr * 0.4, y: hy, r: hr * 1.1 };
  };
  // ---- bull head: broad skull, a long heavy muzzle, ringed horns sweeping out and up, a shaggy forelock; nose ring at T2
  const bullHead = (P, hx, hy, u, pose, T, B, g) => {
    const hr = 2.6 * u, fur = '#6a4430', mz = '#8a6650', dk = '#3a2216', q = (v) => Math.max(1, v * u), X = (v) => hx + hr * v, Y = (v) => hy + hr * v;
    const hornC = T >= 3 ? '#f4ecd8' : '#d8ccb0', hl = T >= 3 ? 1.3 : T >= 2 ? 1.15 : 1;
    const horn = (pts, col) => { for (let i = 0; i < pts.length - 1; i++) { const r = (1.05 - i * 0.24) * u; B.cap(pts[i], pts[i + 1], r, r - 0.2 * u, sh(col, -0.32)); B.cap([pts[i][0] - 0.2 * u, pts[i][1] - 0.2 * u], [pts[i + 1][0] - 0.15 * u, pts[i + 1][1] - 0.15 * u], r * 0.68, Math.max(0.5, (r - 0.2 * u) * 0.68), col); } P.l(pts[1][0] - 0.5 * u, pts[1][1] - 0.6 * u, pts[1][0] + 0.4 * u, pts[1][1] + 0.7 * u, q(0.3), sh(col, -0.45)); };
    A.part(g, 'wingF', { root: [X(0.5), Y(-0.7)], z: -0.25, out: 0.75, t: 0.9 * u }); horn([[X(0.5), Y(-0.7)], [X(1.15), Y(-1.1 * hl)], [X(1.6), Y(-1.7 * hl)], [X(1.5), Y(-2.2 * hl)]], sh(hornC, -0.24)); // far horn, past the brow
    A.part(g, 'head'); P.p([[X(-1.1), Y(-0.6)], [X(0.2), Y(-1)], [X(0.4), Y(1.4)], [X(-0.9), Y(1.5)]], sh(fur, -0.2)); // the bull neck
    B.vol(hx, hy, hr * 1.08, hr * 1.05, 0.1, fur, { lo: -0.3, hi: 0.16 });
    const op = pose.atk === 2 ? 0.45 : 0;
    P.p([[X(0.3), Y(0.6)], [X(1.8), Y(1 + op)], [X(1.6), Y(1.45 + op)], [X(0.2), Y(1.25)]], dk); if (op) P.p([[X(0.7), Y(0.8)], [X(1.9), Y(0.95)], [X(1.6), Y(1.3)]], '#5a1010');
    P.p([[X(0.2), Y(-0.75)], [X(1.2), Y(-0.35)], [X(2.15), Y(0.15)], [X(2.2), Y(1)], [X(0.4), Y(1.05)]], sh(mz, -0.28)); P.p([[X(0.2), Y(-0.75)], [X(1.2), Y(-0.35)], [X(2.1), Y(0.12)], [X(2), Y(0.65)], [X(0.4), Y(0.6)]], mz); P.l(X(0.6), Y(-0.45), X(1.8), Y(0.05), q(0.4), sh(mz, 0.3));
    B.er(X(2.05), Y(0.6), hr * 0.42, hr * 0.55, 0, '#4a3228'); P.e(X(1.98), Y(0.45), hr * 0.28, hr * 0.28, '#8a6a58'); P.e(X(2.18), Y(0.55), 0.35 * u, 0.4 * u, '#140a08');
    if (T >= 2) { const g2 = T >= 3 ? GOLD : '#c8ccd4'; B.arc(X(2.1), Y(1.15), hr * 0.3, hr * 0.36, 0, -0.6, 3.8, g2, q(0.4)); }
    B.tufts([[X(-0.1), Y(1.1), 1.7, 1.9 * u], [X(0.5), Y(1.25 + op * 0.6), 1.6, 1.7 * u], [X(-0.7), Y(0.9), 2, 1.9 * u]], dk, 0.8 * u); // beard
    // brow, eye, ear, forelock
    P.l(X(0.1), Y(-0.5), X(1), Y(-0.18), q(0.8), dk); P.e(X(0.68), Y(-0.08), 0.6 * u, 0.5 * u, T >= 3 ? '#ff4020' : '#f0c050'); P.px(X(0.75), Y(-0.12), T >= 3 ? '#ffe0b0' : '#1a0e0a');
    A.part(g, 'ear', { z: 0, zp: hr * 0.8, t: 0.5 * u }); P.p([[X(-0.5), Y(-0.35)], [X(-1.55), Y(-0.15)], [X(-0.6), Y(0.3)]], sh(fur, -0.2)); P.p([[X(-0.6), Y(-0.15)], [X(-1.2), Y(-0.05)], [X(-0.65), Y(0.15)]], '#a87a6a');
    A.part(g, 'wingN', { root: [X(-0.35), Y(-0.65)], z: 0.25, out: 0.75, t: 0.9 * u }); horn([[X(-0.35), Y(-0.65)], [X(-0.95 * hl), Y(-1.05 * hl)], [X(-0.9 * hl), Y(-1.75 * hl)], [X(-0.35 * hl), Y(-2.3 * hl)]], hornC); if (T >= 3) P.e(X(-0.75), Y(-0.95), 1.05 * u, 0.6 * u, GOLD);
    A.part(g, 'head'); B.tufts([[X(0.1), Y(-0.95), 0.9, 1.8 * u], [X(-0.2), Y(-1), 1.4, 1.8 * u], [X(-0.6), Y(-0.8), 1.9, 2 * u]], dk, 0.8 * u);
    faceMarks(g, { r: hr, eyes: [[X(0.68), Y(-0.1), 0.75 * u, 0.6 * u, 0, '#f0c050']] });
    return { x: hx + hr * 0.9, y: hy + hr * 0.2, r: hr * 1.3 };
  };
  // ---- werewolf head: a snarling wolf with tall ears, a shaggy ruff and a wrinkled muzzle
  const wolfHead = (P, hx, hy, u, pose, T, B, g) => {
    const hr = 2.5 * u, fur = T >= 3 ? '#5a524c' : '#706860', dk = sh(fur, -0.4), lt = sh(fur, 0.3), q = (v) => Math.max(1, v * u), X = (v) => hx + hr * v, Y = (v) => hy + hr * v;
    const open = pose.atk ? (pose.atk === 2 ? 1 : 0.5) : 0.3;
    A.part(g, 'mane'); B.tufts([[X(-0.8), Y(0.1), 2.7, 2.6 * u], [X(-0.7), Y(0.8), 2.3, 2.8 * u], [X(-0.1), Y(1), 1.9, 2.6 * u], [X(-0.8), Y(-0.6), -2.8, 2.2 * u]], dk, 1.1 * u); // ruff
    A.part(g, 'ear', { z: 0, zp: -hr * 0.5, t: 0.45 * u, mirror: false }); P.p([[X(0), Y(-0.6)], [X(0.35), Y(-2)], [X(0.7), Y(-0.6)]], dk); // far ear
    A.part(g, 'head'); P.p([[X(0.3), Y(0.4)], [X(1.85), Y(0.55 + open * 0.75)], [X(1.6), Y(0.9 + open * 0.75)], [X(0.1), Y(1.05)]], dk);
    P.p([[X(0.5), Y(0.4)], [X(1.25), Y(0.4)], [X(1.05), Y(0.45 + open * 0.24)], [X(1.2), Y(0.5 + open * 0.44)], [X(0.4), Y(0.7)]], '#5a1010'); if (open > 0.4) P.l(X(0.8), Y(0.65), X(1.5), Y(0.5 + open * 0.5), q(0.45), '#c0505a');
    B.vol(hx, hy, hr * 1.05, hr * 0.98, 0.05, fur, { lo: -0.3, hi: 0.18 });
    P.p([[X(0.3), Y(-0.65)], [X(1), Y(-0.35)], [X(2.15), Y(-0.2)], [X(2.2), Y(0.3)], [X(1.8), Y(0.48)], [X(0.3), Y(0.6)]], sh(fur, -0.18)); P.p([[X(0.3), Y(-0.65)], [X(1), Y(-0.35)], [X(2.1), Y(-0.2)], [X(2), Y(0.15)], [X(0.4), Y(0.25)]], fur); P.l(X(0.9), Y(-0.3), X(1.9), Y(-0.12), q(0.4), lt);
    for (const v of [0.9, 1.25]) P.l(X(v), Y(-0.15), X(v + 0.15), Y(0.2), q(0.25), dk); // snarl lines
    for (const v of [0.75, 1.2, 1.75]) P.p([[X(v - 0.12), Y(0.42)], [X(v + 0.12), Y(0.42)], [X(v), Y(0.8)]], '#f8f2dc'); for (const v of [1, 1.55]) P.l(X(v), Y(0.55 + open * 0.6), X(v), Y(0.3 + open * 0.6), q(0.35), '#e8dfc6');
    P.e(X(2.15), Y(-0.12), 0.65 * u, 0.55 * u, '#141010');
    B.tufts([[X(-0.3), Y(0.3), 2.2, 2.2 * u], [X(0.05), Y(0.6), 1.9, 1.9 * u]], lt, 0.8 * u); // cheek
    P.l(X(0.1), Y(-0.55), X(1), Y(-0.2), q(0.8), dk); if (T >= 3) P.e(X(0.65), Y(-0.15), 0.95 * u, 0.65 * u, '#c02418'); P.e(X(0.65), Y(-0.13), 0.6 * u, 0.45 * u, T >= 3 ? '#ffb090' : '#ffd030');
    faceMarks(g, { r: hr, eyes: [[X(0.65), Y(-0.14), 0.7 * u, 0.55 * u, 0, '#ffd030']] });
    A.part(g, 'ear', { z: 0, zp: hr * 0.5, t: 0.45 * u, mirror: false }); P.p([[X(-0.7), Y(-0.4)], [X(-0.5), Y(-2.25)], [X(0.25), Y(-0.75)]], fur); P.p([[X(-0.4), Y(-0.75)], [X(-0.38), Y(-1.7)], [X(0.08), Y(-0.85)]], '#6a4444');
    return { x: hx + hr * 0.9, y: hy, r: hr * 1.2 };
  };
  // ---- yeti head: a great white shag around a blue-grey ape's face; heavy brow, jutting jaw with tusks; ice horns at T3
  const yetiHead = (P, hx, hy, u, pose, T, B, g) => {
    const hr = 2.5 * u, face = '#7a96b0', q = (v) => Math.max(1, v * u), X = (v) => hx + hr * v, Y = (v) => hy + hr * v, W = '#e4ebf2';
    A.part(g, 'horn', { z: 0, zp: hr * 0.6, t: 0.5 * u }); if (T >= 3) for (const [pts, cc] of [[[[0.5, -0.7], [1, -1.4], [0.95, -2.2]], '#a8d4ec'], [[[-0.4, -0.8], [-1.1, -1.3], [-1.3, -2.2]], '#d8f0fc']]) for (let i = 0; i < 2; i++) B.cap([X(pts[i][0]), Y(pts[i][1])], [X(pts[i + 1][0]), Y(pts[i + 1][1])], (0.95 - i * 0.35) * u, (0.6 - i * 0.35) * u, cc);
    A.part(g, 'head'); B.vol(hx, hy, hr * 1.2, hr * 1.12, 0, W, { lo: -0.2, hi: 0.3 });
    B.tufts([[-0.7, -0.8, -2.2], [-0.1, -1, -1.8], [0.5, -0.95, -1.3], [-1.05, -0.2, -2.8], [-1.05, 0.5, 2.7], [-0.7, 0.9, 2.2], [-0.1, 1.05, 1.8]].map(([x, y, a]) => [X(x), Y(y), a, 1.9 * u]), sh(W, -0.1), 0.9 * u);
    B.er(X(0.45), Y(0.12), hr * 0.8, hr * 0.8, 0, sh(face, -0.32)); B.er(X(0.42), Y(0.02), hr * 0.72, hr * 0.66, 0, face); B.er(X(0.65), Y(0.45), hr * 0.62, hr * 0.42, 0, sh(face, 0.1)); // jutting muzzle
    const op = pose.atk === 2 ? 0.55 : pose.atk === 1 ? 0.25 : 0.12;
    P.p([[X(0.15), Y(0.42)], [X(1.2), Y(0.4)], [X(1.1), Y(0.6 + op)], [X(0.25), Y(0.62 + op)]], '#2e1420'); if (op > 0.3) P.e(X(0.7), Y(0.55 + op * 0.8), hr * 0.28, hr * 0.14, '#b04a5a');
    for (const v of [0.35, 1.05]) P.p([[X(v - 0.12), Y(0.68 + op)], [X(v + 0.12), Y(0.68 + op)], [X(v), Y(0.18)]], '#f8f4e4'); // lower tusks
    P.e(X(0.85), Y(0.08), 0.5 * u, 0.35 * u, sh(face, -0.5)); // nose
    P.l(X(-0.05), Y(-0.42), X(1.1), Y(-0.3), q(0.95), sh(face, -0.45)); P.l(X(0), Y(-0.55), X(1), Y(-0.45), q(0.4), sh(face, 0.25)); // brow
    for (const v of [0.35, 0.95]) { P.e(X(v), Y(-0.14), 0.5 * u, 0.4 * u, T >= 3 ? '#6ae8ff' : '#f0f6fa'); P.px(X(v) + 0.2 * u, Y(-0.14), T >= 3 ? '#e8fcff' : '#1a2a3a'); }
    faceMarks(g, { r: hr * 1.1, eyes: [[X(0.35), Y(-0.14), 0.62 * u, 0.55 * u, 0, '#f0f6fa', 'N'], [X(0.95), Y(-0.14), 0.62 * u, 0.55 * u, 0, '#f0f6f0', 'F']] }); A.part(g, 'head');
    B.tufts([[X(-0.2), Y(-0.9), 0.9, 1.7 * u], [X(0.35), Y(-1), 1.2, 1.5 * u], [X(0.85), Y(-0.85), 1.5, 1.2 * u]], '#ffffff', 0.7 * u); // fringe
    return { x: hx + hr * 0.45, y: hy, r: hr * 1.15 };
  };
  // ---- weapons
  // minotaur: a studded tree-limb club → a bearded axe → a great labrys with a molten edge
  const axeW = (P, x, y, u, pose, T, back) => {
    const a = pose.atk === 1 ? -2.3 : pose.atk === 2 ? (T >= 3 ? 0.12 : 0.25) : back ? 2.95 : T >= 3 ? 0.16 : T >= 2 ? -0.42 : -0.36, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx, q = (v) => Math.max(1, v * u); // the chop ends with the blade at the ground, not in it
    const L = (T >= 3 ? 11 : T >= 2 ? 9.5 : 8) * u, at = (d, w) => [x + dx * d + nx * w, y + dy * d + ny * w], dim = back ? -0.2 : 0;
    P.l(...at(-1.8 * u, 0), ...at(L, 0), 1.4 * u, '#3a2416'); P.l(...at(-1.6 * u, -0.25 * u), ...at(L - 0.3 * u, -0.25 * u), 0.7 * u, '#7a5232');
    if (T === 1) { for (const [d, r] of [[0.7, 1.2], [0.88, 1.8], [1.02, 1.9]]) P.e(...at(L * d, 0), r * u, r * u, '#4a3020'); for (const [d, r] of [[0.7, 0.8], [0.88, 1.3], [1.02, 1.35]]) P.e(...at(L * d, -0.4 * u), r * u, r * u, '#7a5636'); P.e(...at(L * 0.98, -0.9 * u), 0.6 * u, 0.5 * u, '#a07a50');
      for (const [d, w, o] of [[0.8, -1.4, -1], [0.98, -1.7, -1], [0.8, 1.4, 1], [0.98, 1.7, 1], [1.2, 0, 0]]) P.l(...at(L * d, w * u), ...at(L * d + (o ? 0.4 : 1.4) * u, (w + o * 1.3) * u), q(0.7), BONE); return; }
    const m = L * 0.84, blade = (sd) => { const w = (v) => v * sd * u; // a crescent blade: dark cheek, steel, a bright honed edge
      P.p([at(m - 1.1 * u, 0), at(m - 1.4 * u, w(1.6)), at(m - 3.2 * u, w(3.4)), at(m - 1.6 * u, w(4.4)), at(m + 0.4 * u, w(4.7)), at(m + 2.4 * u, w(4.2)), at(m + 3.4 * u, w(3)), at(m + 1.5 * u, w(1.6)), at(m + 1.1 * u, 0)], sh('#59616c', dim));
      P.p([at(m - 0.7 * u, w(0.4)), at(m - 1 * u, w(1.8)), at(m - 2.4 * u, w(3.3)), at(m - 1.2 * u, w(3.8)), at(m + 0.4 * u, w(4)), at(m + 2 * u, w(3.6)), at(m + 2.6 * u, w(2.9)), at(m + 1 * u, w(1.8)), at(m + 0.7 * u, w(0.4))], sh(T >= 3 ? '#c2cad6' : '#a4aab4', dim));
      for (const [d1, w1, d2, w2] of [[-3, 3.5, -1.5, 4.3], [-1.5, 4.3, 0.4, 4.6], [0.4, 4.6, 2.3, 4.1], [2.3, 4.1, 3.2, 3.1]]) P.l(...at(m + d1 * u, w(w1)), ...at(m + d2 * u, w(w2)), q(0.5), sh('#f4f8fc', dim));
      if (T >= 3) P.l(...at(m, w(1)), ...at(m + 0.1 * u, w(3)), q(0.5), '#ff7a2a'); };
    blade(1); if (T >= 3) { blade(-1); P.p([at(L - 0.6 * u, -0.7 * u), at(L + 2.2 * u, 0), at(L - 0.6 * u, 0.7 * u)], '#dfe6ee'); } else P.p([at(m - 0.9 * u, 0), at(m, -2 * u), at(m + 0.9 * u, 0)], '#59616c'); // the back spike (the edge is on the foe's side: forward when raised, down as the chop lands)
    P.e(...at(m, 0), 1.15 * u, 1.15 * u, '#3c3f46'); P.e(...at(m, -0.2 * u), 0.75 * u, 0.7 * u, T >= 3 ? GOLD : '#8a909a'); for (const d of [0.25, 0.35]) P.l(...at(L * d, -0.6 * u), ...at(L * d + 0.3 * u, 0.6 * u), q(0.4), '#c8a070'); // haft binding
  };
  const iceClub = (P, x, y, u, pose, T) => { if (T < 2) return; const a = pose.atk === 1 ? -2.3 : pose.atk === 2 ? 0.4 : -0.5, dx = Math.cos(a), dy = Math.sin(a), L = (T >= 3 ? 10 : 8) * u, at = (d, w) => [x + dx * d - dy * w, y + dy * d + dx * w], ice = T >= 3, C = ice ? ['#5fa6cc', '#bfe6f8', '#f0fbff'] : ['#4a3020', '#7a5a3a', '#a8845a'];
    P.l(...at(-1.6 * u, 0), ...at(L, 0), 1.8 * u, C[0]); P.l(...at(-1.4 * u, -0.3 * u), ...at(L, -0.3 * u), 0.9 * u, C[1]);
    if (ice) { for (const [d, w, sz, an] of [[0, 0, 3.6, 0], [-0.6, -1.4, 3.6, -0.9], [-0.6, 1.4, 3.4, 0.9], [-1.8, -1.4, 3, -1.7], [-1.8, 1.4, 2.8, 1.7]]) { const b = a + an, [bx, byy] = at(L + d * u, w * u * 0.5), tx = bx + Math.cos(b) * sz * u, ty = byy + Math.sin(b) * sz * u, n = [-Math.sin(b) * u, Math.cos(b) * u]; P.p([[bx + n[0], byy + n[1]], [tx, ty], [bx - n[0], byy - n[1]]], C[0]); P.p([[bx + n[0] * 0.2, byy + n[1] * 0.2], [tx, ty], [bx - n[0], byy - n[1]]], C[2]); } P.e(...at(L - 0.4 * u, 0), 1.9 * u, 1.8 * u, C[1]); P.e(...at(L - 0.6 * u, -0.6 * u), 0.8 * u, 0.7 * u, '#ffffff'); }
    else { for (const [d, r] of [[0.8, 1.7], [1, 2.4]]) P.e(...at(L * d, 0), r * u, r * 0.95 * u, C[0]); for (const [d, r] of [[0.8, 1.2], [1, 1.8]]) P.e(...at(L * d, -0.5 * u), r * u, r * 0.9 * u, C[1]); P.e(...at(L, -1.1 * u), 0.8 * u, 0.6 * u, C[2]); P.e(...at(L * 1.02, 0.7 * u), 0.6 * u, 0.5 * u, '#33200f'); for (const w of [-1.9, 1.9]) P.l(...at(L * 0.95, w * u), ...at(L * 1.05, w * 1.75 * u), Math.max(1, 0.7 * u), BONE); } };
  // ---- gear per beast
  const TAN = '#b9854a'; // the minotaur's leather: pale saddle hide, so it reads against his dark brown coat
  const studded = (P, x, tTop, hipY, shW, waist, u, T) => { if (T < 2) return; // T2 studded leather, T3 steel cuirass
    const col = T >= 3 ? STEEL : TAN;
    if (T < 3) P.p([[x - shW * 0.75 - 0.35 * u, tTop + 1.2 * u], [x + shW * 0.8 + 0.35 * u, tTop + 1.2 * u], [x + waist * 1.05 + 0.35 * u, hipY - 0.4 * u], [x - waist * 1.05 - 0.35 * u, hipY - 0.4 * u]], '#3a2010'); // a dark bound edge all round
    P.p([[x - shW * 0.75, tTop + 1.6 * u], [x + shW * 0.8, tTop + 1.6 * u], [x + waist * 1.05, hipY - 0.6 * u], [x - waist * 1.05, hipY - 0.6 * u]], col);
    if (T >= 3) { P.p([[x - shW * 0.75, tTop + 1.6 * u], [x + shW * 0.8, tTop + 1.6 * u], [x + shW * 0.7, tTop + 2.4 * u], [x - shW * 0.65, tTop + 2.4 * u]], '#e4eaf2'); P.l(x + 0.4 * u, tTop + 2 * u, x + 0.2 * u, hipY - 0.8 * u, Math.max(1, 0.4 * u), STEEL_D); P.e(x + 0.3 * u, tTop + 3.4 * u, 0.7 * u, 0.7 * u, GOLD); }
    else { const q = Math.max(1, 0.45 * u), yb = tTop + 3.5 * u; // stitched plates of hide, a steel stud in the middle of each
      P.p([[x + shW * 0.3, tTop + 1.7 * u], [x + shW * 0.78, tTop + 1.7 * u], [x + waist * 1.02, hipY - 0.7 * u], [x + waist * 0.5, hipY - 0.7 * u]], sh(TAN, 0.16)); P.p([[x - shW * 0.75, tTop + 1.6 * u], [x - shW * 0.35, tTop + 1.6 * u], [x - waist * 0.55, hipY - 0.6 * u], [x - waist * 1.05, hipY - 0.6 * u]], sh(TAN, -0.2));
      P.l(x - shW * 0.66, yb, x + shW * 0.72, yb, q, '#6e4522'); P.l(x + shW * 0.02, tTop + 1.6 * u, x, hipY - 0.6 * u, q, '#6e4522');
      for (const [dx, y] of [[-0.42, tTop + 2.5 * u], [0.36, tTop + 2.5 * u], [-0.34, tTop + 4.4 * u], [0.32, tTop + 4.4 * u]]) { P.e(x + shW * dx, y, 0.5 * u, 0.5 * u, '#5a626c'); P.px(x + shW * dx - 0.2 * u, y - 0.2 * u, '#f0f4f8'); } }
  };
  const pauld = (P, x, y, u, T) => { if (T < 2) return; const m = T >= 3 ? STEEL : TAN; // two overlapping lames, spiked at T3
    if (T >= 3) spikes(P, [[x - 1.2 * u, y - 1 * u, -2], [x + 0.4 * u, y - 1.4 * u, -1.5]], '#e8ecf2', 2.6 * u);
    P.e(x + 0.2 * u, y + 1 * u, 2.3 * u, 1.5 * u, sh(m, -0.45)); P.e(x, y + 0.7 * u, 2 * u, 1.2 * u, sh(m, -0.12)); P.e(x, y - 0.1 * u, 2.3 * u, 1.5 * u, sh(m, -0.4)); P.e(x - 0.15 * u, y - 0.3 * u, 2 * u, 1.2 * u, m); P.e(x - 0.6 * u, y - 0.8 * u, 1.1 * u, 0.45 * u, sh(m, 0.45)); P.px(x + 1.1 * u, y, T >= 3 ? GOLD : '#d8dce4'); };
  const bullTail = (P, cx, hipY, u, ph) => { P.l(cx - 2.4 * u, hipY, cx - 5 * u, hipY + 3 * u + Math.sin(ph) * u, Math.max(1, 0.5 * u), '#3a2418'); P.e(cx - 5 * u, hipY + 3.4 * u + Math.sin(ph) * u, 0.7 * u, 0.9 * u, '#2a1810'); };
  const wolfTail = (P, cx, hipY, u, ph) => { for (let i = 0; i < 5; i++) { const t = i / 4; P.e(cx - 2.6 * u - t * 3 * u, hipY + 0.6 * u + t * 2.6 * u + Math.sin(ph) * t * u, (1.3 - t * 0.5) * u, (1 - t * 0.3) * u, i % 2 ? '#5e554c' : '#4a423c'); } };
  const icyShoulders = (P, x, tTop, hipY, shW, waist, u, T) => {
    if (T >= 2) for (let i = 0; i < 6; i++) P.e(x + shW * (0.08 + i * 0.16), tTop + (1.2 + Math.sin(i / 5 * 3.14) * 1.3) * u, 0.55 * u, 0.75 * u, i % 2 ? BONE : '#c8bc98'); // bone necklace
    if (T >= 3) for (let i = 0; i < 4; i++) P.p([[x - shW * 0.95 + i * u, tTop + 1 * u], [x - shW * 0.95 + i * u, tTop - 1.8 * u - (i % 2) * u], [x - shW * 0.6 + i * u, tTop + 1 * u]], i % 2 ? '#bfeaff' : '#e8f8ff');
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
    const ox = atk === 2 ? (claw ? 2 : 4) : atk === 1 ? -1 : 0, by = gy - 13 - (atk || pose.gait ? 0 : Math.abs(Math.cos(ph)) * 0.6);
    const hx0 = 17 + ox, hy0 = by - (a > 0 ? a * 2.6 : a * 3); // the hip pivot (rises as it stands)
    const ca = Math.cos(-a), sa = Math.sin(-a), W2 = (lx, ly) => [hx0 + lx * ca - ly * sa, hy0 + lx * sa + ly * ca];
    const L = bearLegs(P, g, gy, sh, { size: 1.06, claw: '#efe6d0', talon: 1.6 }), GA = !atk && G.Gait && G.Gait.four(pose, { k, ax: 24, A: 5.6, up: 3, leg: 12, bob: 1.1, hn: 17, hf: 14.6, fn: 31.6, ff: 33, L: 6.6, Lf: 6.2, kind: 'claw' }), Q = GA || {}; if (GA) { const d = 0.9 - GA.bob; g.translate(0, d); for (const F of GA.feet) F.y -= d; }
    // feathers laid along a limb from the shoulder to the elbow (the near one), so the plumage runs down the forelegs
    const quill = (x, y, ang, len, col) => P.p([[x - Math.sin(ang) * 0.9, y + Math.cos(ang) * 0.9], [x + Math.sin(ang) * 0.9, y - Math.cos(ang) * 0.9], [x + Math.cos(ang) * len, y + Math.sin(ang) * len]], col);
    const feathers = (r) => { const ang = Math.atan2(r.E[1] - r.S[1], r.E[0] - r.S[0]);
      for (let i = 0; i < 5; i++) { const t = 0.05 + i * 0.2, x = r.S[0] + (r.E[0] - r.S[0]) * t, y = r.S[1] + (r.E[1] - r.S[1]) * t; quill(x + 0.6, y - 0.4, ang + 0.35, 2.6, i % 2 ? fea : feaD); }
      quill(r.E[0] + 0.3, r.E[1] - 0.6, ang + 0.5, 2.2, feaL); };
    // front limbs: walking, or a wrist target while striking (world coords; -y is up)
    const [sNx, sNy] = atk === 1 ? W2(13, -3) : W2(12.8, 0), [sFx, sFy] = W2(14.6, -0.6); // (the near shoulder a little toward the back, the far one ahead)
    const reach = (x, y, near) => {
      if (!atk) return null;
      if (claw) return atk === 1 ? (near ? [x - 6.5, y - 9.5] : [x + 5, y - 6]) : (near ? [x + 9.5, y + 5.5] : [x + 7.5, y + 7]);
      return atk === 1 ? (near ? [x - 5.2, y - 11.2] : [x + 7, y - 9]) : [x + (near ? 8.6 : 7.2), gy - 2.4];
    };
    const fore = (x, y, p, col, near) => { const t = reach(x, y, near); return L.fore(x, y, p, col, near, t ? { reach: t } : { F: near ? Q.fn : Q.ff }); };
    const hind = (lx, p, col, near) => { const [x, y] = W2(lx, 0); return L.hind(x, y, atk ? 0 : p, col, near, { F: near ? Q.hn : Q.hf, push: atk ? (a > 0.6 ? -1.6 : -0.8) : 0 }); };
    // ---- back layer: tail tuft, far legs
    A.part(g, 'tail'); { const [tx, ty] = W2(-9.6, -1.5); P.e(tx, ty, 2.2, 1.7, dk); quill(tx - 0.8, ty - 0.6, Math.PI + 0.5 + Math.sin(ph) * 0.15, 3.2, feaD); quill(tx - 0.6, ty + 0.2, Math.PI + 0.15, 2.6, fea); }
    A.part(g, 'legF'); hind(-4, ph + Math.PI, dk, false); A.part(g, 'legF', atk ? { z: -1 } : null);
    fore(sFx, sFy, ph, dk, false);
    // ---- body (pitched about the hips)
    A.part(g, 'body', { zs: 1 }); g.save(); g.translate(hx0, hy0); g.rotate(-a);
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
    A.part(g, 'neck', { zs: 1.1 }); P.p([[13, -8.6], [20, -10.6], [22, -1.4], [16, 4]], chest);
    for (let i = 0; i < 7; i++) { const fx = 15.5 + i * 0.9, fy = -6.5 + (i % 3) * 3; P.p([[fx - 1, fy], [fx + 1, fy], [fx + 0.6, fy + 2.2]], i % 2 ? fea : feaD); }
    g.restore();
    // ---- near legs
    A.part(g, 'legN'); hind(-1, ph, fur, true);
    // the head stays upright whatever the body does; the near paw always passes in front of it, raised it goes up behind the crown
    const [hhx, hhy] = W2(20.4, -5.4), hX = hhx + (atk === 2 && !claw ? 1 : 0), hY = hhy + (atk === 2 && !claw ? 1.2 : 0);
    let face;
    const nearFore = () => { A.part(g, 'legN', atk ? { z: 1 } : null); const r = fore(sNx, sNy, ph + Math.PI, fur, true); feathers(r);
      if (T >= 3) { const px = r.S[0] - 1.2, py = r.S[1] - 6.6; P.e(px, py, 3.8, 2.3, sh(STEEL, -0.3)); P.e(px - 0.2, py - 0.3, 3.4, 1.9, STEEL); P.e(px - 0.7, py - 1, 2.2, 0.7, '#e0e6ee'); spikes(P, [[px - 1.4, py - 1.6, -1.9], [px + 1, py - 1.8, -1.3]], '#e8ecf2', 2.4); } };
    const owl = () => { A.part(g, 'ear', { z: 0, zp: 3 * k, t: 1.1 * k }); face = owlHead(P, hX, hY, 2.15, pose, T, g); const hr = 5.375;
      faceMarks(g, { r: hr, eyes: [[hX + hr * 0.35, hY - hr * 0.15, hr * 0.46, hr * 0.46, 0, '#f0c020', '', 0.5]] }); };
    owl(); nearFore();
    g.setTransform(1, 0, 0, 1, 0, 0);
    return frame(fin(c, 141 + T * 5 + (pose.walk || 0) + atk * 3 + (claw ? 11 : 0)), 24 * k, gy * k, (gy - W2(20.4, -5.4)[1] + 8.5) * k, face.x * k, face.y * k, face.r * k);
  }
  A.register('beast_owlbear', (p, t) => owlbear(p, t), { atkVars: ['claw'] });
  A.register('beast_minotaur', (p, t) => biped(p, t, { h: 25, fur: '#6a4430', chest: '#86604a', seed: 161, lean: 0.5, digi: true, hoof: true, legL: 7.2, shW: 4.2, waist: 2.2, torso: 6, arm: 3.9, headX: 1.6, headUp: 0.8, idle: [1.2, 0.35], head: bullHead, abs: true, gear: studded, pauldron: pauld, loin: t >= 3 ? '#7a2c20' : '#a5743e', leather: TAN, tail: bullTail, weapon: axeW, weapon2: axeW, bracer: true, furN: 8, scars: true }));
  A.register('beast_werewolf_b', (p, t) => biped(p, t, { h: 24, grow: 0.14, fur: t >= 3 ? '#5a524c' : '#706860', chest: '#a89e92', seed: 181, lean: 1.8, digi: true, head: wolfHead, claws: true, abs: true, tail: wolfTail, loin: t >= 2 ? '#3a3a5a' : null, scars: true, bracer: true, legL: 7.4, shW: 4, waist: 2, torso: 6, arm: 4.3, headX: 2, headUp: 0.6, furN: 22, strike: [0.45, 0.8] }));
  A.register('beast_yeti', (p, t) => biped(p, t, { art: 'beast_yeti', h: 32, fur: '#dde6ee', chest: '#f4f8fc', seed: 201, lean: 0.8, head: yetiHead, claws: true, gear: icyShoulders, arm: 4.4, shW: 5.2, waist: 3.2, legL: 6, torso: 6.4, furN: 22, noise: 0.1 }));

  // ================================================================ HUMANOIDS (werewolf human form)
  // werewolf (human form): T1 battered villager → T2 wild, torn → T3 half-turned (fur, claws, yellow eyes)
  const wereHuman = (pose, T) => {
    const { posed, stage, legOf, armOf, mix2 } = G.Sculpt, t2 = T >= 2, t3 = T >= 3, h = 29, { c, g, cx, fy, P } = stage(h, 2.5, 1.7), R = A.rng(221 + T * 7), z = 0.8; g.scale(z, z); // (drawn large, shown at a man's size)
    const m = posed(pose, h, { hunch: t3 ? 0.8 : t2 ? 0.5 : 0.15, build: 1.08, headR: 0.15 }), { chest: ch, hipC: hp, head: hd, hr } = m;
    const skin = t3 ? '#c09478' : '#d8b098', skD = sh(skin, -0.28), shirt = t2 ? '#7e6d54' : '#93835f', pants = '#4e443e', hair = t3 ? '#4a423c' : '#4a352a', fur = '#5e554c', boot = '#3c2a20', r = 0.055 * h;
    A.part(g, 'armF'); armOf(P, m.shF, m.elF, m.hdF, 0.044 * h, t2 ? skD : sh(shirt, -0.28), skD, 0.4, t2 ? {} : { fore: skD });
    const leg = (a, b, f, near) => { const pc = near ? pants : sh(pants, -0.26); legOf(P, a, b, f, r, pc, near ? boot : sh(boot, -0.25), near ? 0.6 : 0, t2 ? { shin: near ? (t3 ? sh(fur, 0.1) : skin) : skD } : {});
      if (t2 && near) { const k = mix2(b, f, 0.3); P.p([[k[0] - 1.8, k[1] - 1.4], [k[0] + 1.9, k[1] - 1.2], [k[0] + 1.6, k[1] + 1], [k[0] + 0.5, k[1] - 0.1], [k[0] - 0.6, k[1] + 1.4], [k[0] - 1.7, k[1] + 0.4]], pants); } }; // torn at the shin
    A.part(g, 'legF'); leg(m.hipF, m.knF, m.footF, false); A.part(g, 'legN'); leg(m.hipN, m.knN, m.footN, true);
    // torso: shirt over a broad back, torn open to the skin (and, at the last, to fur)
    A.part(g, 'torso', { zs: 1.3 }); P.mus((ch[0] + hp[0]) / 2, hp[1] - 0.06 * h, 0.115 * h, 0.1 * h, 0, sh(shirt, -0.1), 0.6); P.mus(ch[0], ch[1], 0.15 * h, 0.125 * h, 0.08, shirt, 0.6, 0.24);
    P.l(ch[0] - 2.6, ch[1] + 1, ch[0] - 1.8, ch[1] + 4, 0.8, sh(shirt, -0.4)); P.l(ch[0] + 0.6, ch[1] + 2.4, ch[0] + 0.2, ch[1] + 5, 0.8, sh(shirt, -0.4)); // folds
    if (t2) { P.p([[ch[0] - 0.4, ch[1] - 3.4], [ch[0] + 3.4, ch[1] - 2.6], [ch[0] + 3.6, ch[1] + 2], [ch[0] + 1.6, ch[1] + 0.8], [ch[0] + 1.4, ch[1] + 3.6], [ch[0] - 0.4, ch[1] + 0.6]], skD); P.mus(ch[0] + 1.8, ch[1] - 1, 1.7, 1.6, 0, skin, 0, 0.2); }
    for (const q of [0, 1.7]) P.l(ch[0] - 1.8 + q, ch[1] - 2 + q * 0.3, ch[0] + 0.4 + q, ch[1] + 1.6 + q * 0.2, 0.8, '#b04a4a'); // the claw marks that began it
    if (t3) for (let i = 0; i < 9; i++) { const x = ch[0] - 3.6 + R() * 6.4, y = ch[1] - 2.6 + R() * 5; P.l(x, y, x - 0.8, y + 1.6, 0.8, i % 3 ? fur : sh(fur, 0.25)); }
    P.p([[hp[0] - 3.4, hp[1] - 3.3], [hp[0] + 3.4, hp[1] - 3.7], [hp[0] + 3.4, hp[1] - 1.9], [hp[0] - 3.4, hp[1] - 1.6]], '#e8e0d0'); P.l(hp[0] - 3.2, hp[1] - 1.9, hp[0] + 3.2, hp[1] - 2.3, 0.7, '#a89c88'); P.px(hp[0] + 1.4, hp[1] - 2.8, '#b84a44'); // a stained bandage
    P.l(hp[0] - 3.5, hp[1] - 0.6, hp[0] + 3.6, hp[1] - 0.7, 1.5, '#2a1c14'); P.px(hp[0] + 1.6, hp[1] - 0.7, '#c8a050');
    if (t3) for (const [x, y, a] of [[-4, -3.4, -2.7], [-4.4, -1.2, 2.9], [-3.2, -4.2, -2.2]]) P.p([[ch[0] + x, ch[1] + y - 0.9], [ch[0] + x + Math.cos(a) * 2.6, ch[1] + y + Math.sin(a) * 2.6], [ch[0] + x, ch[1] + y + 1]], fur); // hackles
    // head: gaunt, wild-haired
    const [x, y] = hd;
    // near arm, then the knife, or claws
    const headOn = () => {
    A.part(g, 'neck'); P.seg([ch[0] + 0.5, ch[1] - 0.09 * h], [x - hr * 0.2, y + hr * 0.5], 1.5, 1.4, skD, 0.4);
    A.part(g, 'head'); P.mus(x - hr * 0.35, y - hr * 0.1, hr * 1.12, hr * 1.12, 0, hair, 0.5, 0.2); P.mus(x + hr * 0.12, y + hr * 0.1, hr * 0.92, hr * 0.98, 0, skin, 0, 0.2); P.mus(x + hr * 0.3, y + hr * 0.75, hr * 0.62, hr * 0.42, 0, t2 ? sh(skin, -0.2) : skin, 0, 0.05);
    if (t3) { P.mus(x + hr * 0.85, y + hr * 0.4, hr * 0.62, hr * 0.42, 0.1, sh(skin, -0.08), 0.3, 0.2); P.px(x + hr * 1.4, y + hr * 0.2, '#2a1a16'); P.px(x + hr * 0.95, y + hr * 0.95, '#fff6dc'); } else P.e(x + hr * 1.05, y + hr * 0.25, hr * 0.22, hr * 0.24, skin); // nose, or the start of a muzzle and a fang
    for (const [dx, dy, a, L] of [[-0.9, -0.5, -2.7, 1.1], [-1, 0.2, 2.9, 1.1], [-0.8, 0.8, 2.3, 1.2], [-0.3, -1, -1.9, 0.8], [0.4, -0.95, -1, 0.7]]) { const px = x + hr * dx, py = y + hr * dy; P.p([[px - Math.sin(a) * 1.2, py + Math.cos(a) * 1.2], [px + Math.cos(a) * hr * L, py + Math.sin(a) * hr * L], [px + Math.sin(a) * 1.2, py - Math.cos(a) * 1.2]], hair); }
    P.p([[x - hr * 0.9, y - hr * 0.6], [x, y - hr * 1.05], [x + hr * 0.95, y - hr * 0.6], [x + hr * 0.7, y - hr * 0.3], [x + hr * 0.4, y - hr * 0.55], [x + hr * 0.1, y - hr * 0.15], [x - hr * 0.2, y - hr * 0.5], [x - hr * 0.5, y + hr * 0.5]], sh(hair, 0.1)); P.l(x - hr * 0.6, y - hr * 0.75, x + hr * 0.3, y - hr * 0.9, 0.8, sh(hair, 0.4));
    if (t3) { P.p([[x - hr * 0.75, y - hr * 0.4], [x - hr * 0.95, y - hr * 1.9], [x - hr * 0.05, y - hr * 0.8]], fur); P.l(x - hr * 0.6, y - hr * 0.8, x - hr * 0.75, y - hr * 1.4, 0.8, '#8a5a5a'); } else P.mus(x - hr * 0.32, y + hr * 0.2, 1, 1.2, 0, sh(skin, -0.1), 0.3); // ear
    P.l(x + hr * 0.3, y + hr * 0.02, x + hr * 0.95, y + hr * 0.02, 0.9, sh(hair, -0.1)); P.px(x + hr * 0.62, y + hr * 0.26, '#f4ece0');
    if (!t3) P.l(x + hr * 0.45, y + hr * 0.75, x + hr * 0.9, y + hr * 0.72, 0.7, '#8a5a4a');
    A.faceMarks(g, { r: hr, eyes: [[x + hr * 0.8, y + hr * 0.3, hr * 0.32, hr * 0.26, 0, '#1a1210']] });
    };
    const armOn = () => {
    A.part(g, 'weaponN'); if (!t3 && !pose.unarmed) { const a = m.wa, d = m.hdN, L = t2 ? 7 : 5.6, q = [Math.cos(a), Math.sin(a)]; P.l(d[0] - q[0], d[1] - q[1], d[0] + q[0] * L, d[1] + q[1] * L, 2, '#59616c'); P.l(d[0] + q[0] * 1.6, d[1] + q[1] * 1.6, d[0] + q[0] * L, d[1] + q[1] * L, 1, t2 ? '#e4eaf0' : '#b0a898'); P.l(d[0] + q[0] * 1.2 - q[1] * 1.4, d[1] + q[1] * 1.2 + q[0] * 1.4, d[0] + q[0] * 1.2 + q[1] * 1.4, d[1] + q[1] * 1.2 - q[0] * 1.4, 1, '#6a4a2e'); }
    A.part(g, 'armN'); armOf(P, m.shN, m.elN, m.hdN, 0.048 * h, t2 ? skin : shirt, t3 ? sh(skin, -0.12) : skin, 0.6, t2 ? {} : { fore: skin }); if (t2) P.p([[m.shN[0] - 1.8, m.shN[1] - 1.6], [m.shN[0] + 1.7, m.shN[1] - 1.5], [m.shN[0] + 1.9, m.shN[1] + 1.8], [m.shN[0] + 0.6, m.shN[1] + 0.8], [m.shN[0] - 0.4, m.shN[1] + 2.2], [m.shN[0] - 1.8, m.shN[1] + 0.8]], shirt); // the ragged sleeve
    if (t3) { for (let i = 0; i < 4; i++) { const p = mix2(m.elN, m.hdN, 0.1 + i * 0.22); P.l(p[0], p[1] - 0.4, p[0] - 1.1, p[1] + 1.1, 0.8, fur); } const a = Math.atan2(m.hdN[1] - m.elN[1], m.hdN[0] - m.elN[0]); for (const q of [-0.45, 0, 0.45]) P.l(m.hdN[0] + Math.cos(a + q) * 1.2, m.hdN[1] + Math.sin(a + q) * 1.2, m.hdN[0] + Math.cos(a + q * 0.7) * 3.6, m.hdN[1] + Math.sin(a + q * 0.7) * 3.6, 0.8, BONE); }
    };
    headOn(); armOn(); // (the near arm over everything)
    g.setTransform(1, 0, 0, 1, cx, fy); A.finish(c, { seed: 221 + T * 3 + (pose.walk || 0), noise: 0.05, grad: 0.08 });
    g.fillStyle = t3 ? '#ffd030' : '#1a1210'; g.fillRect(Math.round((x + hr * 0.62) * z) + (t3 ? 0 : 1), Math.round((y + hr * 0.26) * z), 1, 1);
    const F = frame(c, cx, fy, h * z, cx + (x + hr * 0.4) * z, fy + y * z, hr * 1.3 * z); F.joints = {}; for (const k in m.joints) { const v = m.joints[k]; F.joints[k] = Array.isArray(v) ? v.map((q) => q * z) : v * z; } return F;
  };
  A.register('beast_werewolf_h', (p, t) => wereHuman(p, t));
  // (the vampire is drawn with the other undead, js/units/undead.js)

  // ================================================================ CHIMERA (lion body, goat head, dragon-headed tail, wings)
  function chimera(pose, tier) {
    const T = tier, s = 1 + (T - 1) * 0.1, k = K * s * G.artScale('beast_chimera', T);
    const [c, g] = A.canvas(Math.ceil(78 * k), Math.ceil(58 * k)), P0 = A.pen(g), P = P0; g.scale(k, k);
    const R = A.rng(261 + T * 11), ph = (pose.walk || 0) * Math.PI / 2, wing = pose.wing || 0, B0 = beastKit(P0, g), B = B0, still = !!(pose.atk || pose.wing);
    // attack variants: 'goat' = the goat head rears and butts; 'tail' = the dragon-headed tail arches over the back and strikes
    const av = pose.atk && pose.atkVar ? pose.atkVar : null;
    const lunge = av ? (pose.atk === 2 ? 1 : -0.5) : pose.atk === 2 ? 3 : pose.atk === 1 ? -1.5 : 0, gy = 55, by = 37 - (pose.gait && !pose.wing ? 0 : Math.abs(Math.cos(ph)) * 0.6), ox = lunge;
    const fur = '#b8884a', dk = '#80582a', lt = '#dab27a', mane = T >= 3 ? '#c8401a' : '#8a4a1e', manD = sh(mane, -0.3);
    const scale = '#3a5a3a', scD = '#243a24', mem = '#5a3a3a', T3plate = T >= 3;
    // wings (far)
    const wPts = (o2) => wing === 1 ? [[30 + o2, 28], [14 + o2, 2], [30 + o2, 6], [46 + o2, 0], [52 + o2, 12], [40 + o2, 28]]
      : wing === 2 ? [[30 + o2, 28], [10 + o2, 40], [24 + o2, 46], [38 + o2, 48], [48 + o2, 38], [40 + o2, 28]]
      : [[28 + o2, 28], [20 + o2, 12], [32 + o2, 14], [44 + o2, 10], [44 + o2, 28]];
    const wingHide = '#5c3638', shutWing = (dx, dy, far) => { const q = ([x, y]) => [x + ox + dx, by + y + dy], DA = G.DRAGON_ART; DA.foldWing(g, new Set(), { s: q([32, -5]), e: q([31.2, -11]), w: q([30, -18.6]), t: [[10, -21], [10.4, -14.6], [13, -9.4], [18.4, -5.8]].map(q), r: q([26, -0.8]) }, DA.wingBack(wingHide, BONE, far), { m: 0.62, T, k, slot: far ? 'cf' : 'cn' }); }; // at rest: shut at the flank (js/units/dragons.js)
    // spread: far, and which face of it we see: its inside (tan bones over the skin) or its back (hide, the bones only ridges)
    const drawWing = (pts, far, back, P = P0, B = B0) => { const C = back ? (far ? ['#38222a', '#4a2c34', '#543238'] : ['#523032', '#6a4042', '#7a4c4c']) : far ? ['#2e1a1c', '#40262a', '#5a4030'] : ['#4a2a2c', '#6e4042', '#b08a62'], r0 = pts[0], tips = pts.slice(1, -1), end = pts[pts.length - 1], n = tips.length, lead = tips[wing ? 0 : 0], wr = [r0[0] + (tips[1][0] - r0[0]) * 0.52, r0[1] + (tips[1][1] - r0[1]) * 0.52];
      const edge = [r0]; tips.forEach((p, i) => { edge.push(p); const nx = tips[i + 1] || end, m = [(p[0] + nx[0]) / 2, (p[1] + nx[1]) / 2]; edge.push([m[0] + (wr[0] - m[0]) * 0.3, m[1] + (wr[1] - m[1]) * 0.3]); }); edge.push(end);
      P.p(edge, C[0]); for (let i = 0; i < n; i++) { const a = tips[i], m = edge[2 + i * 2]; P.p([wr, a, m], C[1]); } // each panel lit along its leading finger
      B.cap(r0, wr, 1.6, 1.25, sh(C[2], back ? -0.24 : -0.4)); B.cap([r0[0] - 0.3, r0[1] - 0.3], [wr[0] - 0.3, wr[1] - 0.3], 0.9, 0.7, C[2]); for (const t of tips) { P.l(wr[0], wr[1], t[0], t[1], 1.3, sh(C[2], back ? -0.24 : -0.42)); P.l(wr[0], wr[1], wr[0] + (t[0] - wr[0]) * 0.8, wr[1] + (t[1] - wr[1]) * 0.8, 0.6, C[2]); P.e(t[0], t[1], 0.7, 0.7, BONE); }
      P.e(wr[0], wr[1], 1.4, 1.4, C[2]); P.l(wr[0], wr[1], wr[0] + 1.6, wr[1] - 2.4, 0.9, BONE); };
    if (wing) { A.part(g, 'wingF', { root: wPts(-3 + ox)[0], out: 0.95 }); drawWing(wPts(-3 + ox), true, wing === 1); } else { A.part(g, 'wingF', { root: [34 + ox, by - 7], out: 0.14, z: -0.4, t: 1.6 * k }); shutWing(3.5, -2.6, true); }
    // dragon-headed tail
    const drawTailHead = (over) => { // (over: a striking tail comes over the wings, but its root stays behind the rump)
      const tw = Math.sin(ph) * 2;
      let tx = 5 + ox + tw, ty = by - 18, tf = 1; // tail head; tf = 1: snout points back, -1: turned to strike forward
      if (av === 'tail') { // the tail rears up in an arch, then its head snaps forward over the back
        const up = pose.atk === 1; tx = up ? 12 + ox : 40 + ox; ty = up ? by - 31 : by - 21; tf = up ? 1 : -1;
      }
      const TX = (d) => tx + d * tf, tOpen = av === 'tail' ? (pose.atk === 2 ? 3 : 0) : pose.atk ? 2 : 0;
      { const N = 10, pts = []; for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t, rr = 3.1 - t * 1.1; // one smooth serpent, growing out of the rump: its crest first, then hide and belly plates
          if (av === 'tail') { const cp = [pose.atk === 1 ? 4 + ox : 14 + ox, by - 34]; pts.push([u * u * (17 + ox) + 2 * u * t * cp[0] + t * t * tx, u * u * (by - 3) + 2 * u * t * cp[1] + t * t * ty, rr]); }
          else pts.push([18 + ox - t * 13 + tw * t * 0.6, by - 1.6 - t * 16.4 + Math.sin(t * 4) * 3 * (1 - t * 0.4) + tw * t * 0.4, rr]); }
        for (let i = over ? 4 : 1; i < N; i++) { const p = pts[i], a = pts[i - 1], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = dy / d, ny = -dx / d, sg = av === 'tail' ? 1 : -1, r = p[2]; // (its back is the outer side of the curl)
          P.p([[p[0] - dx / d * 1.2, p[1] - dy / d * 1.2], [p[0] + nx * sg * (r + 2) - dx / d * 1.2, p[1] + ny * sg * (r + 2) - dy / d * 1.2], [p[0] + dx / d * 1.2, p[1] + dy / d * 1.2]], scD); }
        const F = G.DRAGON_ART.flesh(g, new Set(), k), t0 = F.tube('t', pts, { flip: av !== 'tail', n: 3 }); F.build().light({ col: scale, belly: '#b8b070', vb: () => 0.42, seam: 2.8, rings: () => 0, tex: 1, step: 3, at: [ox, by] }); F.stamp((i) => F.D[i] < 0 && (!over || t0.S[F.idx(t0, i)] > 7)); }
      B.vol(tx, ty, 3.5, 2.8, 0, scale, { lo: -0.3, hi: 0.24 }); P.p([[TX(-1), ty - 1.5], [TX(-7), ty - 0.4], [TX(-6.6), ty + 1.4], [TX(-1), ty + 1.6]], scale);
      P.p([[TX(-1), ty + 1], [TX(-6), ty + 1.6 + tOpen], [TX(-1), ty + 2.6]], scD);
      P.px(TX(-2), ty - 0.8, '#ffd030'); P.l(TX(1.5), ty - 2, TX(3.4), ty - 4.4, 0.9, BONE);
    };
    A.part(g, 'tail'); drawTailHead(false); // (a striking tail is drawn again over the wings, below)
    // legs (far)
    const [, gq] = A.canvas(2, 2), L = beastKit(A.pen(gq), gq).legs(gy, { z: 1.42 }), GA = !pose.wing && G.Gait && G.Gait.four(pose, { k, ax: 32, A: 8.2, up: 4.4, leg: 18, bob: 1.6, hn: 21, hf: 23, fn: 43.4, ff: 45, L: 6.4, fc: 1.3, kind: 'paw' }), Q = GA || {}, dG = GA ? 0.8 - GA.bob : 0, joints = (x, p, col, front, near) => (front ? L.fore(x, by + 1.6, p, col, near, { F: near ? Q.fn : Q.ff, still, push: (near ? 0.6 : -2.4) + lunge * 0.4 }) : L.hind(x, by + 0.8, p, col, near, { F: near ? Q.hn : Q.hf, still, push: (near ? -0.6 : 2.4) - lunge * 0.3 }));
    // (its body is one mass, painted by flesh() in js/units/dragons.js: each leg a single tapering limb from haunch or shoulder to paw, melted into the trunk)
    const limb = ({ S, E, W, F }, front) => (front ? [[S[0] - 0.6, S[1] - 4, 5.4], [S[0] - 0.4, S[1] + 1, 5], [E[0], E[1], 3], [(E[0] + W[0]) / 2, (E[1] + W[1]) / 2, 2.4], [W[0], W[1], 1.8], [F[0], F[1], 1.7]]
      : [[S[0] - 0.8, S[1] - 2.6, 5.7], [S[0] + 0.2, S[1] + 2, 5.4], [E[0], E[1], 3.2], [(E[0] + W[0]) / 2, (E[1] + W[1]) / 2, 2.4], [W[0], W[1], 1.7], [F[0], F[1], 1.6]]);
    const paw = ({ F, st }, col) => { if (st) { G.Gait.foot(g, st.T, st.toe, st.heel, st.y, () => paw({ F: [st.x, st.y - 1.42] }, col)); return; } const z = 1.42, x = F[0], y = F[1]; B.er(x + 0.9 * z, y, 2.05 * z, 1.15 * z, 0, sh(col, -0.3)); B.er(x + 0.7 * z, y - 0.25 * z, 1.8 * z, 0.85 * z, 0, sh(col, -0.04)); P.l(x + 1.5 * z, y - 0.4 * z, x + 1.7 * z, y + 0.5 * z, 0.45 * z, sh(col, -0.4)); for (let i = 0; i < 2; i++) P.l(x + (2.1 + i * 0.6) * z, y + (0.1 + i * 0.25) * z, x + (2.9 + i * 0.5) * z, y + (0.6 + i * 0.1) * z, 0.55 * z, BONE); };
    const JF = [joints(20 + ox, ph + Math.PI, dk, false, false), joints(40 + ox, ph, dk, true, false)], JN = [joints(22 + ox, ph, fur, false, true), joints(42 + ox, ph + Math.PI, fur, true, true)], fopt = { relief: 0.7, tex: 0, seam: 0, at: [ox, by] };
    A.part(g, 'legF'); { const F = G.DRAGON_ART.flesh(g, new Set(), k); JF.forEach((j, i) => { paw(j, dk); F.tube('l', limb(j, i === 1), { n: 3 }); }); F.build().light(Object.assign({ col: dk }, fopt)); F.stamp((i) => F.D[i] < 0); }
    const FB = G.DRAGON_ART.flesh(g, new Set(), k), trunk = FB.tube('t', [[17.6 + ox, by - 1.4, 5], [22 + ox, by - 1.2, 6.3], [29 + ox, by - 0.8, 6.5], [36.6 + ox, by - 1, 8.2], [43 + ox, by - 2.6, 7.6], [49 + ox, by - 5, 6]], { n: 3 }), LG = JN.map((j, i) => FB.tube('l', limb(j, i === 1), { z: 1.4, melt: [7, 14], k: 3.4, n: 3 }));
    FB.build().light(Object.assign({ col: fur, belly: lt, vb: (q) => (q < 6 ? 2 : 0.62) }, fopt));
    A.part(g, 'body', { zs: 0.95 }); FB.stamp((i) => { const j = FB.idx(trunk, i); return FB.D[i] < 0 && j >= 0 && trunk.sd[j] < 4 * k; }, 1);
    strokes(P, R, 30 + ox, by - 1, 14, 6, dk, 22, 1.8);
    if (T >= 2) { P.l(28 + ox, by - 3, 32 + ox, by + 2, 0.9, '#d48c8c'); P.l(30 + ox, by - 3.4, 34 + ox, by + 1.4, 0.9, '#d48c8c'); }
    if (T >= 3) { P.p([[21.4 + ox, by - 6.4], [42 + ox, by - 9.6], [44.4 + ox, by - 3.2], [22.8 + ox, by - 1.2]], STEEL_D); for (let i = 0; i < 5; i++) { const x = 22 + i * 4 + ox, y = by - 6 - i * 0.62; P.p([[x, y], [x + 3.7, y - 0.6], [x + 4.4, y + 3.8], [x + 0.9, y + 4.2]], STEEL); P.p([[x, y], [x + 3.7, y - 0.6], [x + 3.9, y + 0.6], [x + 0.2, y + 1.2]], '#e4eaf2'); P.l(x + 0.9, y + 4.2, x + 4.4, y + 3.8, 0.7, GOLD); } for (let i = 0; i < 5; i++) spikes(P, [[25 + i * 4 + ox, by - 6.6 - i * 0.6, -1.8]], '#e8ecf2', 2.6); }
    // near legs
    A.part(g, 'legN'); for (const j of JN) paw(j, fur); LG.forEach((l) => FB.stamp((i) => FB.inside(l, i) && (l.S[FB.idx(l, i)] > 6 || !T3plate), 3)); strokes(P, R, 21.4 + ox, by, 4, 5, dk, 8, 1.7); strokes(P, R, 20.4 + ox, by - 3, 3, 2, lt, 4, 1.4);
    // near wing
    if (wing) { A.part(g, 'wingN', { root: wPts(4 + ox)[0], out: 0.95 }); drawWing(wPts(4 + ox), false, wing === 2); if (wing === 1) G.DRAGON_ART.note(g, (g2, P2) => { A.part(g2, 'wingTop', { root: wPts(4 + ox)[0], out: 0.95 }); drawWing(wPts(4 + ox), false, true, P2, beastKit(P2, g2)); }); } // (its other face)
    else { A.part(g, 'wingN', { root: [32 + ox, by - 5], out: 0.14, z: 0.7, t: 1.6 * k }); shutWing(0, 0, false); }
    A.part(g, 'tail'); if (av === 'tail') drawTailHead(true);
    // goat head rising from the back
    const gx = 37 + ox + (av === 'goat' ? (pose.atk === 1 ? -2.5 : 5) : 0), gyy = by - 16 + (av === 'goat' ? (pose.atk === 1 ? -3 : 3) : pose.atk === 1 ? 1 : 0); // the goat head rears, then butts forward
    A.part(g, 'flat', { t: 0.7 }); const into = () => { g.save(); g.translate(gx, by - 5); g.scale(1.22, 1.16); g.translate(-gx, -(by - 5)); }; into(); // (marks are made outside the stretch: reading the canvas inside one can shift an edge by a hair)
    P.p([[gx - 7.2, by - 5], [gx - 2.8, gyy + 0.6], [gx + 2.8, gyy + 2], [gx + 1.8, by - 5]], '#1e1814'); P.e(gx + 1.2, gyy, 4.3, 3.9, '#1e1814'); // a dark contour, so the goat stands off the wing
    g.restore(); A.part(g, 'neck', { zs: 1.1 }); into(); P.p([[gx - 6.4, by - 5], [gx - 2, gyy + 1], [gx + 2, gyy + 2], [gx + 1, by - 5]], '#6a6458'); P.p([[gx - 6, by - 5], [gx - 2, gyy + 1], [gx + 0.6, gyy + 2], [gx - 1.4, by - 5]], '#9a9486'); for (let i = 0; i < 4; i++) B.tufts([[gx - 1.2 - i * 0.9, gyy + 4 + i * 2, 1.9, 2.4]], i % 2 ? '#c4bfb0' : '#7a7466', 0.8);
    P.p([[gx - 5.4, by - 8.4], [gx - 9.6, by - 3.4], [gx + 3.6, by - 3.4], [gx + 1, by - 8.4]], '#7f796c'); P.p([[gx - 5.2, by - 8.4], [gx - 8.4, by - 3.8], [gx - 1.6, by - 3.8], [gx - 0.6, by - 8.4]], '#9a9486'); // the neck widens into the lion's back, its hair hanging over the lion's
    for (let i = 0; i < 9; i++) B.tufts([[gx - 9.4 + i * 1.55, by - 4.2 + (i % 2) * 0.5, 1.9 - i * 0.08, 2.6 + (i % 3) * 0.7]], i > 5 ? '#6f695c' : i % 2 ? '#8f897b' : '#9a9486', 0.95);
    if (!T3plate) for (let i = 0; i < 8; i++) B.tufts([[gx - 8.8 + i * 1.7, by - 1.6 + (i % 2) * 0.6, -1.7 + (i % 3) * 0.2, 2.6]], fur, 0.7);
    g.restore(); A.part(g, 'head'); into(); B.vol(gx + 1, gyy, 3.4, 3, 0.1, '#a49e90', { lo: -0.3, hi: 0.2 }); P.p([[gx + 2, gyy - 1.4], [gx + 6.8, gyy + 0.6], [gx + 6.4, gyy + 2.6], [gx + 2, gyy + 2.6]], '#8a8476'); P.p([[gx + 2, gyy - 1.4], [gx + 6.8, gyy + 0.6], [gx + 6.4, gyy + 1.6], [gx + 2, gyy + 1.4]], '#b8b2a4'); P.px(gx + 6.2, gyy + 1, '#2a2420'); P.p([[gx - 1, gyy - 0.4], [gx - 3.8, gyy + 0.8], [gx - 0.8, gyy + 1]], '#7a7466');
    const hornL = T >= 2 ? 1.3 : 1;
    g.restore(); A.part(g, 'horn', { z: 0, zp: 2.2 * k }); into(); { const h3 = [[gx + 0.6, gyy - 2], [gx - 1.6 * hornL, gyy - 4.8 * hornL], [gx - 4.4 * hornL, gyy - 4.2 * hornL], [gx - 5.2 * hornL, gyy - 1 * hornL]]; for (const [w, d, cc] of [[2.6, 0, '#1e1814'], [1.7, 0, '#6a5642'], [0.8, -0.4, '#b89c78']]) for (let i = 0; i < 3; i++) P.l(h3[i][0] + d, h3[i][1] + d, h3[i + 1][0] + d, h3[i + 1][1] + d, w - i * w * 0.12, cc); } // ridged horns curling back
    g.restore(); A.part(g, 'head'); into(); P.px(gx + 2.6, gyy - 0.6, T >= 3 ? '#ffb020' : '#1a1410'); B.tufts([[gx + 4.6, gyy + 2.2, 1.6, 3.4]], '#d8d0c0', 1); g.restore(); // beard
    // lion head with mane
    const hx = 49 + ox + lunge * 0.3, hy = by - 6 + (pose.atk === 1 && !av ? 1.5 : 0), open = av ? 0 : pose.atk === 2 ? 1 : pose.wing && pose.atk ? 1 : 0;
    A.part(g, 'mane', { t: 1.4 * k }); B.er(hx - 2, hy + 0.8, 7.6, 8, 0, manD); // the mane: three rings of flame-shaped locks, dark at the back, lit on the crown
    for (const [rr, len, cc, n] of [[6.2, 4, sh(mane, -0.45), 15], [4.8, 3.8, manD, 14], [3.4, 3.8, mane, 13]]) for (let i = 0; i < n; i++) { const a = 0.75 + i / (n - 1) * 4.9; B.tufts([[hx - 1.4 + Math.cos(a) * rr, hy + 0.4 + Math.sin(a) * rr, a + 0.35, len]], i % 3 === 1 ? sh(cc, 0.12) : cc, 1.7); }
    for (let i = 0; i < 5; i++) { const a = 3.6 + i * 0.32; P.l(hx - 1.4 + Math.cos(a) * 4, hy + Math.sin(a) * 4, hx - 1.4 + Math.cos(a) * 6.8, hy + Math.sin(a) * 6.8, 0.7, sh(mane, 0.35)); }
    A.ghost(g, (el) => { A.part(g, 'mane', { zs: 1.55 }); el([hx - 4.2, hy + 0.6, 4.9, 9], manD); }); A.part(g, 'ear', { z: 0, zp: 4.6 * k, t: 1.4 * k }); P.e(hx - 1.2, hy - 4, 1.9, 1.9, fur); P.e(hx - 1, hy - 3.8, 1, 1, '#6a4028'); // ear
    A.part(g, 'head'); B.vol(hx + 0.4, hy, 4.8, 4.6, 0.05, fur, { lo: -0.24, hi: 0.18 });
    P.p([[hx + 1.6, hy - 2.6], [hx + 5, hy - 1.6], [hx + 7.6, hy - 0.4], [hx + 7.6, hy + 1], [hx + 2, hy + 1.6]], fur); P.p([[hx + 2.6, hy + 0.6], [hx + 7.8, hy + 0.6], [hx + 7.2, hy + 2.8], [hx + 2, hy + 3.4]], lt); P.l(hx + 3.4, hy - 1.8, hx + 6.8, hy - 0.4, 0.8, sh(fur, 0.32)); P.px(hx + 4.6, hy + 1.8, dk); P.px(hx + 5.8, hy + 2, dk); B.tufts([[hx + 2.6, hy + 4 + open * 1.4, 1.8, 2.6]], manD, 1.1);
    P.p([[hx + 1.6, hy + 2.6], [hx + 7, hy + 2.6 + open * 3.4], [hx + 1.6, hy + 4 + open * 1.4]], dk);
    if (open) { P.p([[hx + 2.4, hy + 2.4], [hx + 5, hy + 2.4], [hx + 4, hy + 2.8 + open * 0.7], [hx + 4.4, hy + 3.1 + open * 1.5], [hx + 2.4, hy + 3.2]], '#5a1010'); P.l(hx + 3.6, hy + 2.8 + open * 1, hx + 5.6, hy + 2.6 + open * 2.2, 0.9, '#c0505a'); P.l(hx + 4, hy + 2.4, hx + 4.1, hy + 3.6, 1, BONE); P.l(hx + 6.4, hy + 2.3, hx + 6.5, hy + 3.4, 1, BONE);
      if (pose.wing) for (let i = 0; i < 3; i++) P.e(hx + 8 + i * 2, hy + 3.4 + i * 0.6, 1.4 - i * 0.3, 1.2 - i * 0.3, i ? '#ffb030' : '#fff0a0'); }
    P.p([[hx + 6.6, hy - 0.6], [hx + 8.4, hy - 0.4], [hx + 8.2, hy + 0.9], [hx + 7.2, hy + 1]], '#5a2a22');
    if (T >= 3) P.e(hx + 2.4, hy - 1.4, 1.8, 1.3, 'rgba(255,120,40,0.5)');
    P.e(hx + 2.4, hy - 1.4, 1, 0.8, T >= 3 ? '#ffe070' : '#ffb020'); P.px(hx + 2.7, hy - 1.7, '#fff');
    P.l(hx + 0.6, hy - 2.6, hx + 3.6, hy - 2.1, 1, dk);
    faceMarks(g, { r: 4.7, eyes: [[hx + 2.4, hy - 1.5, 1.2, 1.05, 0, '#ffb020']] });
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
    A.part(g, 'spine'); for (let i = 7; i < pts.length - 9; i += 8) { const q = pts[i], nx = -Math.sin(q.a), ny = Math.cos(q.a), bx0 = q.x - nx * q.r * 0.85, by0 = q.y - ny * q.r * 0.85;
      const tx = Math.cos(q.a), ty = Math.sin(q.a), h = 3.2 + q.t * 1.6;
      P.p([[bx0 - tx * 1.8, by0 - ty * 1.8], [bx0 - nx * h, by0 - ny * h], [bx0 + tx * 1.8, by0 + ty * 1.8]], plate);
      P.l(bx0 - tx * 0.4, by0 - ty * 0.4, bx0 - nx * (h - 0.8), by0 - ny * (h - 0.8), 0.6, plateL);
      const pi2 = pts[Math.min(pts.length - 1, i + 4)], px2 = pi2.x - (-Math.sin(pi2.a)) * pi2.r * 0.45, py2 = pi2.y - Math.cos(pi2.a) * pi2.r * 0.45; P.e(px2, py2, 0.8, 0.8, '#c8f05a'); } // glowing acid pores
    g.restore();
    // the head: three hinged jaw-petals round the mouth. open 0 = shut into a beak (teeth interlocked along the seam);
    // open 1 = splayed wide, the dark throat and its rings of teeth showing between them
    A.part(g, 'head', { zs: 1 }); const hd = pts[pts.length - 1], dx = Math.cos(hd.a), dy = Math.sin(hd.a), nx = -dy, ny = dx, hr = hd.r, open = Math.max(0, Math.min(1, S0.open));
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
    A.part(g, 'tail', { zs: 1 }); const tp = []; for (let i = 0; i <= 14; i++) { const t = i / 14; tp.push([31 + ox * 0.4 - t * 29, by - 1.2 + t * 4.6 + Math.sin(ph * 1 + t * 3.2) * 1.1 * t, 4.4 * (1 - t) + 0.55]); }
    for (let i = 0; i < tp.length - 1; i++) { const [x, y, r] = tp[i], [x2, y2, r2] = tp[i + 1]; capB(P, x, y, x2, y2, r, r2, dk); }
    for (let i = 0; i < tp.length - 1; i++) { const [x, y, r] = tp[i], [x2, y2, r2] = tp[i + 1]; capB(P, x - 0.3, y - 0.3, x2 - 0.3, y2 - 0.3, r * 0.85, r2 * 0.85, hide); }
    for (let i = 0; i < tp.length - 2; i++) { const [x, y, r] = tp[i], [x2, y2] = tp[i + 1]; P.l(x, y + r * 0.62, x2, y2 + r * 0.62, Math.max(0.6, r * 0.5), bellyD); P.l(x - 0.4, y - r * 0.55, x2 - 0.4, y2 - r * 0.55, 0.6, lt); }
    for (let i = 1; i < tp.length - 1; i++) { const [x, y, r] = tp[i], hgt = 1.2 + (1 - i / tp.length) * 0.9 + (T >= 2 ? 0.4 : 0); // the double crest of upright scutes
      P.p([[x - 0.9, y - r + 0.5], [x - 0.1, y - r - hgt], [x + 0.8, y - r + 0.5]], i % 2 ? scute : sh(scute, -0.18)); }
    for (let i = 2; i < tp.length - 1; i += 2) { const [x, y, r] = tp[i]; P.l(x, y - r + 0.6, x, y + r * 0.5, 0.5, dk); } // rings
    // legs: short, thick, sprawled out to the side; the far pair first. A croc walks with diagonal pairs.
    const GA = G.Gait && G.Gait.four(pose, { k, ax: 40, A: 4.4, up: 2, leg: 8, bob: 0.4, dMin: 0.5, gait: 'trot', hn: 31.4, hf: 28.8, fn: 51.8, ff: 49.2, L: 6.4, fc: 1.8, kind: 'claw' });
    const leg = (x, p, col, near, front) => {
      const Fg = GA && (front ? (near ? GA.fn : GA.ff) : near ? GA.hn : GA.hf), st = Fg ? Fg.x / 2.6 : Math.sin(p), lift = Fg ? -Fg.y : Math.max(0, Math.cos(p)) * 1.1, top = [x, by + 2.2], el = [x + (front ? 1.6 : -1.4) + st * 1.2, by + 5.2 - lift * 0.4], ft = [x + st * 2.6 + (front ? 1.8 : 0.4), gy - 1.1 - lift];
      limbB(P, top, el, 3.2, 2.4, col, near); limbB(P, el, ft, 2.2, 1.7, col, near);
      erB(g, ft[0] + 1, ft[1] + 0.3, 2.6, 1.1, 0, sh(col, -0.12));
      for (let i = 0; i < 4; i++) P.l(ft[0] + 1.8 + i * 0.5, ft[1] + 0.2 + (i - 1.5) * 0.25, ft[0] + 3.2 + i * 0.55, ft[1] + 0.8 + (i - 1.5) * 0.35, 0.55, '#e8dcc0'); };
    A.part(g, 'legF'); leg(28 + ox, ph + Math.PI, dk, false, false); leg(47 + ox, ph, dk, false, true);
    // body: long, flat-sided; pale banded belly underneath; armoured back on top
    A.part(g, 'body', { zs: 1.35 }); erB(g, 39 + ox, by, 17, 5.8, 0, dk); erB(g, 38.6 + ox, by - 0.4, 16.4, 5.2, 0, hide);
    erB(g, 39 + ox, by + 3.6, 15.5, 2.3, 0, belly); for (let x = 26; x < 53; x += 2.2) P.l(x + ox, by + 2.2, x + 0.6 + ox, by + 5.6, 0.45, bellyD);
    P.l(24 + ox, by + 1.6, 54 + ox, by + 1.8, 0.8, dk); // the flank's fold where the armour meets the belly
    for (let x = 25; x < 53; x += 2.6) { const y = by - 4.8 + Math.abs(x - 39) * 0.03; // osteoderms: two rows of raised square scutes with lit tops
      for (const [dx, dy] of [[0, 0], [1.3, 1.9]]) { P.r(x + dx + ox, y + dy, 1.9, 1.3, scute); P.r(x + dx + ox, y + dy, 1.9, 0.4, T >= 3 ? STEEL : lt); P.px(x + dx + 1.4 + ox, y + dy + 1, dk); } }
    if (T >= 2) { for (let x = 27; x < 51; x += 4) P.p([[x - 0.8 + ox, by - 5.2], [x + 0.2 + ox, by - 8 - (T >= 3 ? 0.6 : 0)], [x + 1 + ox, by - 5.2]], T >= 3 ? STEEL : BONE); // spurs down the spine
      P.l(33 + ox, by - 2, 37 + ox, by + 1, 0.6, '#c08a7a'); P.l(42 + ox, by - 2.4, 45 + ox, by + 0.6, 0.6, '#c08a7a'); }
    A.part(g, 'legN'); leg(31 + ox, ph, hide, true, false);
    // neck and head: a flat skull, the eyes raised on top, a long tapering snout with interlocking teeth
    const hx = 58 + ox + lunge * 0.4, hy = by - 0.6;
    A.part(g, 'head', { zs: 1.35 }); erB(g, hx - 4, hy + 0.2, 6, 4.4, 0, hide);
    erB(g, hx, hy - 0.4, 4.6, 3.3, 0, hide);
    // lower jaw (swings open), mouth inside, then the upper jaw over it
    const jt = (x) => 1.2 + (x + 2) / 17 * (0.4 + open * 3.7), jaw = [[hx - 2, hy + 1.2], [hx + 15, hy + jt(15)], [hx + 15, hy + 2.8 + open * 5], [hx + 5, hy + 3.4 + open * 2.6], [hx - 2, hy + 3.4]];
    if (open) P.p([[hx - 1, hy + 1], [hx + 5.6, hy + 1], [hx + 3.8, hy + (1.2 + jt(3.8)) / 2], [hx + 5.4, hy + jt(5.4) + 0.4], [hx, hy + 3]], '#a8484a'); // (the web at the hinge)
    if (open > 0.5) P.p([[hx + 2, hy + jt(2) - 0.2], [hx + 9, hy + jt(9) - 0.9], [hx + 11.4, hy + jt(11.4) - 0.3], [hx + 9, hy + jt(9) + 0.5]], '#d87878');
    P.p(jaw, sh(hide, -0.1)); P.l(hx - 1.6, hy + 3.2, hx + 13, hy + 2.8 + open * 4.6, 0.6, bellyD);
    for (let i = 0; i < 6; i++) P.p([[hx + 2 + i * 2.1, hy + jt(2.6 + i * 2.1) + 0.3], [hx + 2.6 + i * 2.1, hy + jt(2.6 + i * 2.1) - 1.2], [hx + 3.2 + i * 2.1, hy + jt(2.6 + i * 2.1) + 0.3]], '#f2ecd8'); // lower teeth
    P.p([[hx - 1, hy - 3.2], [hx + 7, hy - 2.6], [hx + 15.6, hy - 1.5], [hx + 16.4, hy + 0.2], [hx + 15, hy + 1.3], [hx - 1, hy + 1.4]], hide); // upper jaw
    P.l(hx + 1, hy - 2.7, hx + 15.2, hy - 1.4, 0.6, lt); P.e(hx + 15.4, hy - 1.2, 1.3, 1.1, hide); P.px(hx + 15.9, hy - 1.6, '#140c08'); // the snout's lit top, nostril knob
    for (let i = 0; i < 7; i++) P.p([[hx + 1 + i * 2.1, hy + 0.9], [hx + 1.6 + i * 2.1, hy + 2.6 - (i % 2) * 0.6], [hx + 2.2 + i * 2.1, hy + 0.9]], '#f6f0de'); // upper teeth, hanging over the lip
    for (let i = 0; i < 4; i++) P.r(hx + 2 + i * 3, hy - 1.6, 1.2, 0.8, dk); // scales along the snout
    A.part(g, 'eyes', { mirror: true, z: 0, zp: 2.4 * k, zs: 1.4, t: 1.4 * k }); erB(g, hx - 1, hy - 3.2, 1.9, 1.3, 0, hide); erB(g, hx - 0.8, hy - 3.4, 1.1, 0.8, 0, T >= 3 ? '#ffb030' : '#e8c030'); P.r(hx - 0.85, hy - 4.1, 0.45, 1.4, '#140c08'); P.l(hx - 2.6, hy - 4.2, hx + 0.6, hy - 4.4, 0.7, dk); // raised eye with a slit pupil, heavy lid
    A.part(g, 'head', { zs: 1.35 }); if (T >= 3) { P.r(hx + 10, hy - 2.2, 1.6, 3.8, STEEL); P.r(hx + 10, hy - 2.2, 1.6, 0.6, '#e0e6ee'); P.r(hx - 6, hy - 3, 1.4, 6, STEEL_D); } // iron jaw ring, collar band
    A.part(g, 'legN'); leg(50 + ox, ph + Math.PI, hide, true, true);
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
    const GA = G.Gait && G.Gait.four(pose, { k, ax: 32, A: 8.4, up: 4.4, leg: 22, bob: 1.6, hn: 25.4, hf: 24.4, fn: 45, ff: 48, L: 8.8, Lf: 8, fc: 2.2, kind: 'bare', kindF: 'fist' });
    const legF = (x, p, col, near) => { const Fg = GA && (near ? GA.hn : GA.hf), st = Fg ? (Fg.x + (near ? -1.1 : 0.9)) / 3.2 : Math.sin(p), lift = Fg ? -Fg.y : Math.max(0, Math.cos(p)) * 1.4, hp = [x, hpy + 2], ft = [x + 1.5 + st * 3.2, gy - 2 - lift], kn = ikB(hp, ft, 9.5, 9, -1);
      limbB(P, hp, kn, 5.2, 4, col, near); limbB(P, kn, ft, 3.8, 3, col, near); erB(g, ft[0] + 2.4, ft[1] + 0.6, 4.4, 1.7, 0, skinD); erB(g, ft[0] + 2.6, ft[1] + 0.3, 3.6, 1.1, 0, skin); };
    const armF = (p, col, near) => { const Fg = GA && (near ? GA.fn : GA.ff), st = Fg ? (Fg.x - 1) / 4.6 : Math.sin(p), lift = Fg ? -Fg.y : Math.max(0, Math.cos(p)) * 1.8, sx = shx + (near ? (up ? -3 : -1) : 2), sy = shy + 3; // (the near shoulder toward the back, the far one ahead of it)
      const hand = up ? (near ? [sx - 1, sy - 21] : [sx + 5.5, sy - 21.5]) : slam ? [sx + (near ? 15.5 : 14.5), gy - 3] : [sx + 6 + st * 4.6, gy - 2.6 - lift];
      const el = ikB([sx, sy], hand, 12.5, 12, up ? -1 : 1);
      limbB(P, [sx, sy], el, 6.2, 5, col, near); limbB(P, el, hand, 5.4, 4.2, col, near);
      if (near) { const ux = el[0] - sx, uy = el[1] - sy, L = Math.hypot(ux, uy) || 1, nx = uy / L, ny = -ux / L; // a lit edge along the top of the upper arm, fur strokes on the forearm
        P.l(sx + ux * 0.15 - nx * 4.2, sy + uy * 0.15 - ny * 4.2, sx + ux * 0.8 - nx * 3.6, sy + uy * 0.8 - ny * 3.6, 0.8, lt); strokes(P, R, (el[0] + hand[0]) / 2, (el[1] + hand[1]) / 2, 2.4, 2.4, dk, 5, 1.6, 0.6); }
      if (T >= 3) for (const f of [0.74]) { const bx = el[0] + (hand[0] - el[0]) * f, by2 = el[1] + (hand[1] - el[1]) * f, ux = (hand[0] - el[0]) * 0.04, uy = (hand[1] - el[1]) * 0.04; // iron bands round the forearm
        capB(P, bx - ux, by2 - uy, bx + ux, by2 + uy, 4.7, 4.5, near ? '#5c626c' : '#3e424a'); P.l(bx - ux - 3.6, by2 - uy - 1.4, bx - ux + 1.2, by2 - uy - 3.2, 0.6, near ? STEEL : STEEL_D); }
      erB(g, hand[0] + 1, hand[1] + 0.5, 4.6, 3.6, 0, near ? skinD : sh(skinD, -0.2)); // a big leathery fist, knuckles down
      for (let i = 0; i < 3; i++) P.l(hand[0] - 0.6 + i * 1.8, hand[1] + (up ? -2.6 : 2.4), hand[0] + 0.4 + i * 1.8, hand[1] + (up ? -1 : 1), 0.7, near ? skin : skinD);
      return hand; };
    A.part(g, 'legF'); legF(hpx - 1, ph + Math.PI, dk, false); A.part(g, 'armF'); const handFar = armF(ph, dk, false);
    // body: rump, the great sloping back and the shoulder mass, a dark leathery chest
    A.part(g, 'body', { zs: 1.05 }); erB(g, hpx + 1, hpy - 2, 9.5, 9.5, 0, fur);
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
    A.part(g, 'legN'); legF(hpx + 2, ph, fur, true);
    // head: low and forward between the shoulders, with a crest on top, a heavy brow, small deep-set eyes and a jutting muzzle
    const hx = shx + 9 + (slam ? 2 : 0), hy = shy - 2 + (slam ? 3 : 0) - (up ? 1 : 0), roar = up || slam;
    let hand = null; const nearArm = () => { A.part(g, 'armN'); hand = armF(ph + Math.PI, fur, true); }; // (always last: raised, it goes up over the back of the head, clear of the face)
    A.part(g, 'head'); erB(g, hx - 1, hy - 1, 6.5, 6.4, 0, fur);
    P.p([[hx - 6, hy - 3], [hx - 2.6, hy - 10.6], [hx + 1, hy - 5.6]], fur); P.l(hx - 5.2, hy - 4, hx - 2.4, hy - 9.6, 0.7, lt); // the sagittal crest
    erB(g, hx + 2.6, hy + 1.2, 5.2, 4.6, 0, skinD); erB(g, hx + 2.8, hy + 0.8, 4.5, 4, 0, skin); // face
    P.l(hx - 0.6, hy - 2.6, hx + 6.6, hy - 2.2, 1.6, skinD); P.l(hx - 0.2, hy - 3.2, hx + 6, hy - 2.9, 0.6, skinL); // brow ridge
    P.e(hx + 2.6, hy - 1.1, 0.9, 0.7, '#140c0a'); P.px(hx + 2.8, hy - 1.3, T >= 3 ? '#ff6a2a' : '#d8a040'); // small deep eye
    erB(g, hx + 6, hy + 2.6, 3.2, 3, 0, skin); P.e(hx + 7.4, hy + 1.6, 0.9, 0.6, '#1a100c'); P.e(hx + 7.2, hy + 1.5, 0.4, 0.3, skinL); // muzzle, nostril
    if (roar) { P.p([[hx + 3, hy + 3.4], [hx + 9, hy + 3.4], [hx + 8, hy + 7.6], [hx + 3.6, hy + 6.6]], '#5a1414'); P.p([[hx + 3.8, hy + 3.4], [hx + 4.6, hy + 5.8], [hx + 5.2, hy + 3.4]], BONE); P.p([[hx + 7, hy + 3.4], [hx + 7.6, hy + 5.6], [hx + 8.2, hy + 3.4]], BONE); P.p([[hx + 5, hy + 7], [hx + 5.6, hy + 5.4], [hx + 6.2, hy + 7]], BONE); }
    else P.l(hx + 3.6, hy + 4.4, hx + 8, hy + 4.2, 0.6, '#1a100c');
    if (T >= 3) { for (const [x1, y1, x2, y2] of [[hx + 1, hy + 0.4, hx + 4, hy + 1.2], [hx + 1, hy + 2.2, hx + 4.4, hy + 2.8]]) P.l(x1, y1, x2, y2, 0.7, '#c02a2a'); // war paint
      for (let i = 0; i < 5; i++) P.p([[hx - 4 + i * 1.8, hy - 6.4 + Math.abs(i - 2) * 0.5], [hx - 3.4 + i * 1.8, hy - 9.4 + Math.abs(i - 2) * 0.6], [hx - 2.8 + i * 1.8, hy - 6.4 + Math.abs(i - 2) * 0.5]], BONE); P.l(hx - 4.4, hy - 6, hx + 4.6, hy - 5.6, 1, '#8a6a3a'); } // bone crown
    faceMarks(g, { r: 6, eyes: [[hx + 2.7, hy - 1.2, 1.2, 1, 0, '#140c0a']] });
    A.part(g, 'ear', { z: 0, zp: 6 * k, t: 0.9 * k }); P.e(hx - 3.8, hy + 0.4, 1.3, 1.7, skinD); // ear
    nearArm();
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
    const R = A.rng(361 + T * 7), B = beastKit(P, g), ph = (pose.walk || 0) * Math.PI / 2, sw = Math.sin(ph), cw = Math.cos(ph);
    const atk = pose.atk || 0, sting = pose.atkVar === 'tail' && atk, pinch = atk && !sting;
    const gy = 39, by = 31 - Math.abs(cw) * 0.3, ox = pinch === true && atk === 2 ? 2 : 0;
    const PALS = [{ sh: '#b8924c', dk: '#7a5a2a', lt: '#e0c080', st: '#3a2614' }, { sh: '#36302e', dk: '#1e1a1a', lt: '#5e5450', st: '#b0201c' }, { sh: '#262a3e', dk: '#12141e', lt: '#4e587a', st: '#7dff4a' }];
    const pal = PALS[T - 1], shell = pal.sh, dk = pal.dk, lt = pal.lt, edge = T >= 3 ? '#d8b048' : lt;
    // legs: four a side, each rising to a knee above the body, then down to a fine foot. Far set darker, drawn first.
    const GA = G.Gait && G.Gait.eight(pose, { k, ax: 30, A: 3.6, up: 2.4, leg: 8, wave: true, xs: [0, 1, 2, 3].map((i) => 21 + i * 5 + (i - 1.5) * 5.98), L: 1.6 });
    const legs = (col, near) => { for (let i = 0; i < 4; i++) { const Fg = GA && GA.of(i, near), x = 21 + i * 5 + ox, p = ph + i * Math.PI / 2 + (near ? Math.PI : 0), st = Fg ? Fg.x / 1.8 : Math.sin(p), lift = Fg ? -Fg.y : Math.max(0, Math.cos(p)) * 1.4;
      const sp = (i - 1.5) * 5.2, ft = [x + sp * 1.15 + st * 1.8, gy - 0.6 - lift], kn = [x + sp * 0.62 + st * 0.8, by - (near ? 1.4 : 3.2)];
      A.part(g, near ? 'wingN' : 'wingF', { root: [x, by], out: i === 1 || i === 2 ? 1.15 : 0.8, z: near ? 0.4 : -0.4, t: 1 }); limbB(P, [x, by + (near ? 2.4 : 0.6)], kn, 1.15, 0.95, col, near); limbB(P, kn, ft, 0.95, 0.5, col, near); P.px(kn[0] - 0.3, kn[1] - 0.9, near ? lt : col); } };
    // tail: five segments arching up and over, then the bulb and the sting
    const tl = sting ? (atk === 1 ? [[16, by - 2], [5, by - 14], [9, by - 27], [21, by - 31], [27, by - 29], [31, by - 25]] : [[16, by - 2], [11, by - 16], [20, by - 26], [33, by - 26], [44, by - 21], [53, by - 15]])
      : [[16, by - 2], [8, by - 12], [11, by - 24], [21, by - 28], [29, by - 25], [32, by - 19]];
    // pincers: a jointed arm forward from the head, a big swollen claw, two fingers that gape on the wind-up and snap shut
    const claw = (dy, col, near) => { A.part(g, near ? 'armN' : 'armF', { z: near ? 1.3 : -1.3 }); const reach = pinch ? (atk === 1 ? -1 : 5) : sw * 0.8, gape = pinch && atk === 1 ? 1 : 0.15;
      const sh0 = [43 + ox, by + 0.8 + dy], el = near ? [47 + ox + reach * 0.4, by + 3.6 + dy] : [48 + ox + reach * 0.4, by - 1.6 + dy], wr = near ? [52.4 + ox + reach, by + 3 + dy] : [54 + ox + reach, by - 2.6 + dy]; // (the far claw is held just as the near one: it only stands as much higher as it is further off)
      B.cap(sh0, el, 2.4, 2.2, sh(col, -0.65)); B.cap(el, wr, 2.2, 2.4, sh(col, -0.65)); B.seg(sh0, el, 1.8, 1.6, col, near); B.seg(el, wr, 1.7, 1.9, col, near); B.vol(el[0], el[1], 1.9, 1.8, 0, col, { lo: -0.3, hi: near ? 0.2 : 0 });
      erB(g, wr[0] + 3, wr[1], 5.1, 3.8, -0.15, sh(col, -0.65)); B.vol(wr[0] + 3, wr[1], 4.6, 3.3, -0.15, col, { lo: -0.36, hi: near ? 0.2 : 0.08 }); // the swollen hand of the claw
      if (near) erB(g, wr[0] + 2.2, wr[1] - 1.6, 2.4, 0.9, -0.15, edge);
      P.p([[wr[0] + 4.6, wr[1] - 2.8], [wr[0] + 8.4, wr[1] - 3.4 - gape * 2.4], [wr[0] + 12, wr[1] - 1 - gape * 3], [wr[0] + 8.4, wr[1] - 1.6 - gape * 2], [wr[0] + 6.4, wr[1] - 0.2]], col); // fixed finger
      P.p([[wr[0] + 5, wr[1] + 0.8], [wr[0] + 8, wr[1] + 0.8 + gape * 2], [wr[0] + 11.4, wr[1] - 0.2 + gape * 3.4], [wr[0] + 8.6, wr[1] + 2.4 + gape * 2.6], [wr[0] + 5, wr[1] + 2.8]], sh(col, -0.22)); // movable finger
      for (let i = 0; i < 3; i++) P.px(wr[0] + 7.4 + i * 1.3, wr[1] - 0.9 - gape * (0.6 + i * 0.5), near ? '#e8dcc0' : sh('#e8dcc0', -0.3)); }; // serrated inner edge
    legs(dk, false); claw(-1.2, dk, false); // (the far claw behind the body, the head and the striking tail)
    A.part(g, 'tail', { zs: 0.95 }); for (let i = 0; i < tl.length - 1; i++) { const [x, y] = tl[i], [x2, y2] = tl[i + 1], r = 3.1 - i * 0.28;
      limbB(P, [x + ox * 0.5, y], [x2 + ox * 0.5, y2], r, r - 0.25, shell, true); erB(g, x2 + ox * 0.5, y2, r - 0.1, r - 0.1, 0, dk); erB(g, x2 + ox * 0.5 - 0.4, y2 - 0.4, r - 0.8, r - 0.8, 0, shell);
      P.px(x2 + ox * 0.5 - r * 0.5, y2 - r * 0.6, edge); }
    { const [bx2, by2] = tl[tl.length - 1], [px2, py2] = tl[tl.length - 2], a = Math.atan2(by2 - py2, bx2 - px2) + 0.5, X = bx2 + ox * 0.5;
      erB(g, X + Math.cos(a) * 2.6, by2 + Math.sin(a) * 2.6, 3.4, 2.6, a, dk); erB(g, X + Math.cos(a) * 2.4, by2 + Math.sin(a) * 2.4 - 0.4, 2.8, 2, a, shell); // the venom bulb
      const tx = X + Math.cos(a) * 5.4, ty = by2 + Math.sin(a) * 5.4, a2 = a + 1.1; // the hooked sting
      P.p([[tx - Math.sin(a) * 1.2, ty + Math.cos(a) * 1.2], [tx + Math.cos(a2) * 4.6, ty + Math.sin(a2) * 4.6], [tx + Math.sin(a) * 1, ty - Math.cos(a) * 1]], pal.st);
      if (T >= 3) P.px(tx + Math.cos(a2) * 4.6, ty + Math.sin(a2) * 4.6 + 0.8, '#c8ff8a'); }
    // body: a low tapering abdomen of overlapping plates, each with a lit back and a shadowed seam, the smooth head shield in front
    A.part(g, 'body', { zs: 1.2 }); for (let i = 0; i < 7; i++) { const x = 16.4 + i * 3.5 + ox, r = 3.4 + Math.sin((i + 1.4) / 8 * Math.PI) * 2.8, y = by - 0.6; erB(g, x, y, 3.3, r + 0.5, 0.06, sh(dk, -0.3)); erB(g, x - 0.1, y - 0.3, 2.8, r - 0.1, 0.06, dk); erB(g, x - 0.2, y - 1, 2.5, r - 1.2, 0.06, shell); erB(g, x - 0.5, y - r * 0.62, 1.7, r * 0.22, 0.06, lt); P.l(x - 1.8, y - r + 0.7, x + 1.4, y - r + 0.3, 0.7, edge); if (T >= 2) P.p([[x - 1, y - r + 0.4], [x - 0.6, y - r - 1.6], [x + 0.8, y - r + 0.3]], edge); }
    erB(g, 29 + ox, by + 3.6, 11, 1.3, 0, sh(shell, -0.35)); // the pale-less underside
    B.vol(41 + ox, by - 1.4, 5.8, 4.8, 0.1, shell, { lo: -0.45, hi: 0.2 }); P.l(37 + ox, by - 5.6, 43.6 + ox, by - 5.2, 0.7, edge); // the shoulder shield
    // the head, out in front between the claws: a domed plate, two great eyes under a ridge, a pair of heavy mandibles
    const head = () => { const hx = 48.4 + ox, hy = by - 2.6, op = pinch ? (atk === 1 ? 1.1 : 0.2) : sting ? 0.6 : 0.25, eyeC = T >= 3 ? '#c8ff8a' : T === 2 ? '#ff6a5a' : '#ffd86a', md = sh(shell, 0.18);
      erB(g, hx, hy, 5.3, 4.5, 0.1, sh(shell, -0.7)); B.vol(hx, hy, 4.7, 3.9, 0.1, sh(shell, 0.06), { lo: -0.4, hi: 0.24 }); P.l(hx - 3.4, hy - 2.9, hx + 2.6, hy - 2.9, 0.9, edge); if (T >= 2) P.p([[hx - 1.6, hy - 3.2], [hx - 0.6, hy - 5.8], [hx + 0.6, hy - 3.2]], edge);
      P.e(hx + 3.6, hy + 2, 2, 1.7, '#1a0c0c'); for (const [dy, sg, cc] of [[0.4, -1, sh(md, -0.25)], [2.6, 1, md]]) { const mx = hx + 3.2, my = hy + dy + sg * op * 0.5; B.cap([mx, my], [mx + 3, my + sg * (0.5 + op * 0.7)], 1.7, 1.2, sh(shell, -0.7)); B.seg([mx, my], [mx + 3, my + sg * (0.5 + op * 0.7)], 1.25, 0.8, cc, true); P.l(mx + 3, my + sg * (0.5 + op * 0.7), mx + 4.4, my - sg * (0.5 - op * 0.7), 0.9, '#efe2c4'); } // jaws with pale hooked tips
      for (const [ex, ey, r] of [[0.2, -0.9, 1.55], [3.1, -1, 1.25]]) { P.e(hx + ex, hy + ey, r, r, '#0c0808'); P.e(hx + ex, hy + ey, r * 0.62, r * 0.62, eyeC); P.px(hx + ex - 0.4, hy + ey - 0.5, '#ffffff'); } P.px(hx - 2.4, hy - 0.4, eyeC); P.px(hx - 2, hy + 1, eyeC); };
    legs(shell, true); A.part(g, 'head', { zs: 1.15 }); head();
    claw(1, shell, true);
    g.setTransform(1, 0, 0, 1, 0, 0);
    return frame(fin(c, 361 + T + (pose.walk || 0) + (pose.atk || 0) * 3 + (sting ? 7 : 0)), 30 * k, gy * k, (gy - 6) * k, (49.6 + ox) * k, (by - 2.6) * k, 6 * k);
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
      const hd = sm.length && sm[sm.length - 1].fr > 0.98 && sm[sm.length - 1].z > R * 2.2 ? sm[sm.length - 1] : null; // (going down the hole: the beak is already in the ground)
      if (G.Eight && G.Eight.wurmDive) G.Eight.wurmDive(ctx, sm, hd); else { // (js/eight/beasts.js paints it with the hand that paints the wurm; below: the plain way)
      for (const p of sm) disc(ctx, p.x, p.y + 0.8, p.r + 1, PAL.dk);
      for (const p of sm) { disc(ctx, p.x, p.y, p.r, PAL.body); if (p.fr < 0.92) disc(ctx, p.x + p.nx * p.r * 0.5, p.y + p.ny * p.r * 0.5, p.r * 0.48, PAL.belly); disc(ctx, p.x - p.nx * p.r * 0.42, p.y - p.ny * p.r * 0.42 - 0.5, p.r * 0.3, PAL.lt); }
      ctx.lineWidth = 1;
      for (const p of sm) { const i = Math.round(p.b / step); if (p.fr > 0.9 || p.fr < 0.06) continue;
        if (i % 3 === 0) { ctx.strokeStyle = PAL.dk; ctx.beginPath(); ctx.moveTo(p.x - p.nx * p.r * 0.95, p.y - p.ny * p.r * 0.95); ctx.lineTo(p.x + p.nx * p.r * 0.9, p.y + p.ny * p.r * 0.9); ctx.stroke(); } // rings
        if (i % 7 === 0) { const bx0 = p.x - p.nx * p.r * 0.85, by0 = p.y - p.ny * p.r * 0.85, hh = 3.6 * K; ctx.fillStyle = PAL.plate; ctx.beginPath(); ctx.moveTo(bx0 - p.tx * 2.4, by0 - p.ty * 2.4); ctx.lineTo(bx0 - p.nx * hh, by0 - p.ny * hh); ctx.lineTo(bx0 + p.tx * 2.4, by0 + p.ty * 2.4); ctx.fill(); // crystal plates on the outside
          ctx.fillStyle = '#c8f05a'; ctx.fillRect(Math.round(p.x - p.nx * p.r * 0.4), Math.round(p.y - p.ny * p.r * 0.4), 1, 1); } }
      if (hd) { // its head leads the dive, jaws shut into a beak, eyes along the crown
        const r = hd.r, mx = hd.x + hd.tx * r * 0.6, my = hd.y + hd.ty * r * 0.6, L = r * 1.6;
        ctx.fillStyle = PAL.dk; ctx.beginPath(); ctx.moveTo(mx + hd.nx * (r + 1), my + hd.ny * (r + 1)); ctx.lineTo(mx + hd.tx * (L + 1.5), my + hd.ty * (L + 1.5)); ctx.lineTo(mx - hd.nx * (r + 1), my - hd.ny * (r + 1)); ctx.fill();
        ctx.fillStyle = PAL.body; ctx.beginPath(); ctx.moveTo(mx + hd.nx * r, my + hd.ny * r); ctx.lineTo(mx + hd.tx * L, my + hd.ty * L); ctx.lineTo(mx - hd.nx * r, my - hd.ny * r); ctx.fill();
        ctx.strokeStyle = BONE; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + hd.tx * L * 0.85, my + hd.ty * L * 0.85); ctx.stroke(); // the teeth meeting along the seam
        for (let i = 0; i < 3; i++) { const ex = hd.x - hd.tx * r * 0.2 - hd.nx * r * (0.3 + i * 0.22), ey = hd.y - hd.ty * r * 0.2 - hd.ny * r * (0.3 + i * 0.22); ctx.fillStyle = '#d8ff6a'; ctx.fillRect(Math.round(ex), Math.round(ey), 1, 1); } }
      }
      hole(ctx, dv.x0, dv.y0, 'front', col); if (h > P.S * 0.55) hole(ctx, dv.x1, dv.y1, 'front', col);
      return h;
    }

    // ---- the catch: a small victim it can kill outright is clamped in the jaws, lifted, tipped back into the maw and
    // swallowed (a bulge travels down the throat). gulp = { t, pf: the victim's frame, dx, dy: where it stood (local), pface }
    const GULP = { snap: 0.16, lift: 0.62, swallow: 0.86, end: 1.36 }, gcache = {};
    const gulpFrames = (tier) => gcache[tier] || (gcache[tier] = G.Eight && G.Eight.wurmGulp ? [G.Eight.wurmGulp(1, tier), G.Eight.wurmGulp(2, tier)] : [wurm({ gulp: 1, walk: 0, tier }, tier), wurm({ gulp: 2, walk: 0, tier }, tier)]);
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
    giant_rats: { foot: [1, 'paw'], name: 'Giant Rats', race: 'Beasts', cls: 'brawler', rarity: 'common', count: 3, hp: 6, atk: 2, armor: 0, range: 8, speed: 48, aspd: 0.7, cost: 1,
      sprite: 'beast_rat', weapon: 'bite', rad: 4, tameable: true, onHit: { status: 'poison', dur: 2, power: 0.6, chance: 0.3 }, biomes: ['caves', 'styx'],
      ability: { id: 'scurry', mana: 45, name: 'Plague Scurry', desc: 'Darts at the most wounded enemy nearby and bites, poisoning it.', up: ['T2: Stronger, longer poison.', 'T3: The plague spreads to 2 more nearby enemies.'] } },
    wolves: { foot: [2, 'paw'], name: 'Wolves', race: 'Beasts', cls: 'brawler', rarity: 'common', count: 3, hp: 9, atk: 3, armor: 0, range: 10, speed: 46, aspd: 0.85, cost: 1,
      sprite: 'beast_wolf', weapon: 'bite', rad: 5, tameable: true, biomes: ['forest', 'tundra'],
      ability: { id: 'howl', mana: 50, name: 'Pack Howl', desc: 'Nearby allies attack 25% faster for 4s.', up: ['T2: Also +25% move speed and +10% damage.', 'T3: The howl also stuns nearby enemies with fear.'] } },
    wild_boars: { foot: [2, 'paw'], name: 'Wild Boars', race: 'Beasts', cls: 'tank', rarity: 'common', count: 2, hp: 16, atk: 3, armor: 15, range: 10, speed: 36, aspd: 1.1, cost: 1,
      sprite: 'beast_boar', weapon: 'bite', rad: 6, tameable: true, biomes: ['forest'],
      ability: { id: 'tusk_charge', mana: 50, name: 'Tusk Charge', desc: 'Charges in a line, goring and knocking back everything in the way.', up: ['T2: The target is stunned.', 'T3: Longer, harder charge with iron tusks (2.5× damage).'] } },
    giant_spiders: { foot: [1, 'claw'], name: 'Giant Spiders', race: 'Beasts', cls: 'support', rarity: 'common', count: 2, hp: 9, atk: 2, armor: 5, range: 85, speed: 40, aspd: 0.9, cost: 1,
      sprite: 'beast_spider', weapon: 'bite', rad: 6, tameable: true, biomes: ['caves', 'forest'], ranged: true, proj: 'web', webR: 1.7, passive: 'giant_spiders', _mgk: 1, /* (only its Web Spit counts as magic in the tally of a fight, not its bites and shots) */
      // (user, 29 Dec: "Giant spiders are now hybrids that act similarly to the spider queen") webs from afar, the venomous bite once a foe on the ground gets close: as hers (js/units/spiderqueen.js), the numbers are SPIN below
      hybrid: { range: 9, on: 32, off: 56, shot: 0.8, melee: 1.1, ground: true, weigh: false }, passiveDesc: 'Half of its bites poison the target for 2s.',
      ability: { id: 'web', mana: 50, name: 'Web Spit', desc: 'Spits a sticky web that roots the target in place. From afar they shoot small webs that slow a foe for a moment and pull flyers down; up close they bite with venom.', up: ['T2: The web splashes, rooting nearby enemies too.', 'T3: Venom-soaked web poisons everything it catches.'] } },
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
    werewolf: { foot: [2, 'bare'], name: 'Werewolf', race: 'Humans', /* (a villager under a curse: of the Humans, user, 25 Dec) */ cls: 'shapeshifter', rarity: 'rare', count: 1, hp: 34, atk: 7, armor: 5, range: 11, speed: 34, aspd: 0.9, cost: 3,
      sprite: 'beast_werewolf_h', weapon: 'dagger', rad: 5, transform: { at: 0.5, into: 'werewolf_beast', heal: 1 },
      tierNames: ['Battered Villager', 'Cursed Wanderer', 'Half-Turned Hunter'],
      ability: { id: 'desperate_flurry', mana: 45, name: 'Desperate Flurry', desc: 'Lashes out with a flurry of quick slashes. At two thirds of its health the curse takes hold: it becomes a werewolf with full health.', up: ['T2: 4 slashes.', 'T3: 5 clawed slashes that make the target bleed.'] } },
    werewolf_beast: { foot: [3, 'claw'], name: 'Werewolf', race: 'Humans', cls: 'shapeshifter', rarity: 'rare', count: 1, hp: 72, atk: 13, armor: 10, range: 13, speed: 46, aspd: 0.8, cost: 3,
      sprite: 'beast_werewolf_b', weapon: 'fists', rad: 8, hidden: true, lifesteal: 0.1,
      ability: { id: 'feral_rend', mana: 40, name: 'Feral Rend', desc: 'Leaps on its prey and tears it apart.', up: ['T2: 3× damage and the victim bleeds.', 'T3: 3.5× damage, then howls, buffing allies and terrifying enemies.'] } },
    vampire: { foot: [2, 'boot'], name: 'Vampire', race: 'Undead', cls: 'assassin', rarity: 'epic', count: 1, hp: 90, atk: 14, armor: 15, range: 12, speed: 40, aspd: 0.9, cost: 4,
      sprite: 'beast_vampire', weapon: 'sword', rad: 5, lifesteal: 0.2, passive: 'mist_walker', tierNames: ['Vampire Noble', 'Vampire Count', 'Vampire Lord'], biomes: ['styx', 'caves'],
      ability: { id: 'mist_bite', mana: 55, name: 'Mist Form', desc: 'Opens every fight as mist. Dissolves, reforms behind the weakest enemy and drinks deep (2.5× damage, healed in full).', up: ['T2: A swarm of bats bites the nearest enemies too, feeding the vampire.', 'T3: 3.5× bite; blood magic heals nearby allies for half the damage.'] } },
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
    giant_ape: { foot: [7, 'bare'], name: 'Goreback', tierNames: ['Goreback', 'Elder Goreback', 'Goreback King'], race: 'Beasts', cls: 'brawler', rarity: 'epic', count: 1, hp: 278, atk: 24, armor: 19, range: 20, speed: 30, aspd: 1.5, cost: 5,
      sprite: 'beast_ape', weapon: 'fists', rad: 15, big: true, heavy: true, body: 'quad', tameable: true, biomes: ['forest', 'caves'],
      ability: { id: 'ape_pound', mana: 60, name: 'Chest-Beat Pound', desc: 'Beats its chest with a roar (+30% damage for 5s), then leaps onto its target and pounds the ground, battering and flinging everything nearby. Against nothing but flyers it leaps up, grabs one out of the sky and drags it to the ground.', up: ['T2: The roar terrifies nearby enemies (stunned 0.8s).', 'T3: A wider shockwave that throws enemies into the air.'] } },
    giant_scorpion: { foot: [1, 'claw'], name: 'Giant Scorpion', tierNames: ['Giant Scorpion', 'Deathstalker', 'Emperor Scorpion'], race: 'Beasts', cls: 'tank', rarity: 'rare', count: 1, hp: 85, atk: 10, armor: 25, range: 14, speed: 32, aspd: 1.15, cost: 3,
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
  const act = (u, v, dur, o) => { if (G.Moves) G.Moves.act(u, v, dur, o); }; // (what it is seen to do: js/moves.js, js/moves/beasts.js)
  function leapTo(api, u, v, onLand, hgt = 100, look = 'be_leap') {
    const dx = v.x - u.x, dy = v.y - u.y; u.vx = dx * 2.2; u.vy = dy * 2.2; u.z = 1; u.vz = hgt; u.face = Math.sign(dx) || u.face;
    api.channel(u, 1.5, (api2, uu, dt, el) => { if (uu.z <= 0 && el > 0.02 && !uu._landed) { uu._landed = true; if (onLand) onLand(); uu.channel.t = 0; } });
    u._landed = false; if (look) act(u, look, hgt / 160 + 0.34, { hit: hgt / 160 }); // (down on it just as it lands)
  }
  // charge in a line; hits each enemy once
  function charge(api, u, t, o) {
    const a = Math.atan2(t.y - u.y, t.x - u.x), hit = new Set(); let end = o.dur; u.face = Math.cos(a) >= 0 ? 1 : -1;
    api.S.play('roar');
    api.channel(u, o.dur, (api2, uu, dt, el) => {
      uu.x += Math.cos(a) * o.speed * dt; uu.y += Math.sin(a) * o.speed * dt; clampXY(uu);
      uu.moving = true; uu.anim += dt * 14; uu.swing = 0.12;
      if (api.R() < 0.6) api.FX.dust(uu.x, uu.y, 2);
      if (api.T.trample && api.R() < 0.3) api.T.trample(uu.x, uu.y, uu.rad * 0.6, 0.3);
      for (const v of api.enemies(uu)) if (!hit.has(v) && !api.flying(v) && api.gap(uu, v) < uu.rad + v.rad + 4) {
        hit.add(v); if (o.horns && uu._gore && uu._gore.hit == null) uu._gore.hit = api.B.time; if (o.look && !uu._toss) { uu._toss = true; act(uu, o.look, 0.52, { hit: 0.22, t0: api.B.time - 0.19 }); } /* (up with it) */ api.damage(uu, v, uu.atk * uu.ap * (v === t ? o.dmg : o.dmg * 0.6), { knock: o.knock });
        if (o.stun && v === t) stun(v, o.stun);
        if (v === t && v.rad >= uu.rad * 0.75 && uu.channel) { end = Math.min(end, el + 0.1); uu.channel.t = Math.min(uu.channel.t, 0.1); } // (it comes to a stand at the one it was after, unless that one is far smaller: it used to push it on before it)
      }
      if (el >= end - dt * 1.5 && o.onEnd && !uu._chEnd) { uu._chEnd = true; o.onEnd(hit); }
    });
    u._chEnd = u._toss = false; if (o.look) act(u, o.look, o.dur, { loop: [0.2, 0.38, 0.36], hit: 0.08, out: 0.4 });
  }

  AB.howl = (api, u, t, tier) => {
    const r = 65 + tier * 8; act(u, 'be_howl', 0.82, { hit: 0.2 }); api.FX.ring(u.x, u.y, r, '#cfc8ff'); // (a little less than the War-Drummers give, whose whole trade it is: it was +40% for up to 6 s over 110 px, from a common that also bites)
    api.S.play('roar');
    for (const v of api.allies(u)) if (api.dist(u, v) < r) { api.buff(v, 'aspd', 1.25, 4); if (tier >= 2) { api.buff(v, 'spd', 1.25, 4); api.buff(v, 'atk', 1.1, 4); } }
    if (tier >= 3) for (const e of near(api, u, u.x, u.y, 60)) { if (api.fear ? api.fear(u, e, 0.7) : (stun(e, 0.7), true)) api.text(e.x, e.y - e.spr.h - 8, 'feared', '#d8c8ff', 0.8); } // (a fear: shrugged off by much rarer foes)
  };
  AB.scurry = (api, u, t, tier) => {
    const es = api.enemies(u).filter((e) => !api.flying(e) && api.dist(u, e) < 140).sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp);
    const v = es[0] || t; if (!v) return;
    leapTo(api, u, v, () => {
      if (!v.alive) return;
      api.damage(u, v, u.atk * u.ap * 1.5, {});
      status(api, v, 'poison', tier >= 2 ? 4 : 3, (tier >= 2 ? 1.6 : 1) * u.ap * api.atkUp(u), u);
      if (tier >= 3) for (const e of near(api, u, v.x, v.y, 40).filter((e) => e !== v).slice(0, 2)) status(api, e, 'poison', 4, 1.6 * u.ap * api.atkUp(u), u);
      api.FX.sparkle(v.x, v.y - 6, '#9acc40', 5);
    }, 70, u.def.sprite === 'beast_rat' ? 'fo_scurry' : 'be_leap'); // (js/moves/foes.js, js/moves/beasts.js)
  };
  AB.tusk_charge = (api, u, t, tier) => { if (!t) return; charge(api, u, t, { speed: 230, dur: tier >= 3 ? 0.6 : 0.45, dmg: tier >= 3 ? 2.5 : 1.8, knock: 70, stun: tier >= 2 ? 0.9 : 0, look: 'be_charge' }); };
  AB.gore_charge = (api, u, t, tier) => {
    if (!t) return;
    u._gore = { t0: api.B.time, hit: null }; // (head down, horns first: js/eight.js goreAt)
    charge(api, u, t, { speed: 280, dur: tier >= 2 ? 0.7 : 0.55, dmg: tier >= 2 ? 2.6 : 2.2, knock: 90, stun: tier >= 3 ? 1.5 : 1, horns: 1,
      onEnd: () => { if (u._gore && u._gore.hit == null) u._gore = null; if (tier < 3) return; u._gore = null; u.swing = 0.3; act(u, 'mi_fell', 0.56, { hit: 0.09 }); api.B.shake = Math.max(api.B.shake, 7); if (api.T.crater) api.T.crater(u.x + u.face * 10, u.y, 9); api.FX.dust(u.x + u.face * 10, u.y, 18); api.FX.ring(u.x + u.face * 10, u.y, 34, '#d8b070'); api.S.play('boom');
        for (const e of near(api, u, u.x + u.face * 10, u.y, 34)) api.damage(u, e, u.atk * u.ap * 1.4, { knock: 50 }); } });
  };
  AB.web = (api, u, t, tier) => {
    if (!t) return;
    act(u, 'sp_web', 0.7, { hit: 0.18 }); api.channel(u, 0.35, () => {}); // (it stands still while it spins)
    api.shoot(u, t, { kind: 'web', size: 3.6, lead: 0.18, dmg: u.atk * u.ap * 0.5, speed: 200, arc: 10, onLand: (a, p) => { // a big wad of it: whoever it comes down on is wrapped up and held fast
      const here = t.alive && !t.gone && Math.hypot(t.x - p.tx, t.y - p.ty) < t.rad + 16, L = tier >= 2 ? near(a, u, p.tx, p.ty, 22) : []; if (here && !L.includes(t)) L.push(t);
      for (const v of L) { const s = tier >= 3 ? 2 : 1.5; stun(v, s); a.text(v.x, v.y - v.spr.h - 8, 'WEBBED', '#f0f0f0', 0.8); a.FX.sparkle(v.x, v.y - 4, '#f4f4f4', 6); if (G.SpiderQueen) G.SpiderQueen.webOn(a, v, s, true); if (tier >= 3) status(a, v, 'poison', 3, 1.5 * u.ap * api.atkUp(u), u); } } });
  };
  // the Giant Spiders' own two ways: a small web from afar (slow: how fast its foe still is, for so long; down: how long it keeps a flyer on the ground, half as long a big one, and not again for `rest` seconds), the bite up close (venom: chance, how long, how strong)
  const SPIN = (G.GIANT_SPIDERS = { slow: 0.75, dur: 1.2, down: [0.7, 0.8, 0.9], big: 0.5, rest: 7, venom: [0.5, 2, 1] });
  (G.PASSIVES = G.PASSIVES || {}).giant_spiders = { onHit: (api, u, t) => { if (!t || !t.alive) return;
    if (u.meleeMode) { if (api.R() < SPIN.venom[0]) status(api, t, 'poison', SPIN.venom[1], SPIN.venom[2] * api.atkUp(u), u); return; }
    const Q = G.SpiderQueen; api.buff(t, 'spd', SPIN.slow, SPIN.dur, 'sp_web'); if (!Q) return; Q.webOn(api, t, SPIN.dur, false); if (!t.stunImm && !t.def.finalBoss) Q.webDown(api, t, SPIN.down[Math.min(3, u.tier || 1) - 1] * (t.big ? SPIN.big : 1), SPIN.rest); } };
  AB.ferocious_roar = (api, u, t, tier) => {
    api.buff(u, 'armor', 25, 4); api.buff(u, 'atk', 1.4, 4); api.FX.ring(u.x, u.y, 26, '#ff9a4a'); api.S.play('roar'); u.swing = 0.4; act(u, 'be_roar', 0.95, { hit: 0.2 });
    if (tier >= 2) for (const e of near(api, u, u.x, u.y, 24)) stun(e, 0.9);
    if (tier >= 3) api.mend(u, u, 0.25);
  };
  // what flies about a mauling owlbear (user, 29 Dec: "make its ability animation look a little cooler"). For the eye only: rolled with dice of its own, never the battle's (FX.idly)
  const MaulFx = (() => { const seen = (B) => typeof document !== 'undefined' && !B.dry, PLUME = [['#d2b484', '#94794f'], ['#e2cba6', '#ac8c5e'], ['#7a5a3c', '#4e3826']], air = (B, draw) => (B.airFx || (B.airFx = [])).push({ draw });
    const way = (u, t) => { const x = t.x - u.x, y = t.y - u.y, l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    // n of its feathers torn loose at x, y, z over the ground, thrown along vx, vy, vz: they brake at once, rock down through the air and lie a moment where they fall
    const plumes = (B, n, x, y, z, vx, vy, vz) => { if (!seen(B)) return; const t0 = B.time, R = Math.random, L = []; for (let i = 0; i < (G.LOW ? Math.ceil(n / 2) : n); i++) L.push({ x: x + (R() - 0.5) * 8, y: y + (R() - 0.5) * 3, z: Math.max(3, z + (R() - 0.5) * 8), vx: vx * (0.4 + R()) + (R() - 0.5) * 60, vy: vy * (0.4 + R()) + (R() - 0.5) * 22, vz: vz * (0.5 + R()), p: R() * 6.3, s: 5 + R() * 3, l: 0.9 + R() * 0.7, c: PLUME[(R() * 3) | 0] });
      air(B, (c) => { const e = B.time - t0; let on = false; if (e < 0) return true; for (const f of L) { if (e > f.l) continue; on = true; if (f.l - e < 0.24 && ((e * 24) | 0) & 1) continue; const b = (1 - Math.exp(-4.5 * e)) / 4.5, h = f.z + f.vz * b - 17 * Math.max(0, e - 0.12), lie = h <= 0.5, w = lie ? 0 : Math.sin(e * f.s + f.p), X = Math.round(f.x + f.vx * b + w * 2), Y = Math.round(f.y + f.vy * b - Math.max(0, h)), d = w > 0 ? 1 : -1, px = (a, q, n1, k) => { c.fillStyle = k; c.fillRect(d > 0 ? X + a : X - a - n1 + 1, Y + q, n1, 1); };
          if (lie || Math.abs(w) < 0.5) { px(-1, 1, 1, '#f6ecd4'); px(0, 0, 3, f.c[0]); px(0, 1, 2, f.c[1]); } else { px(-1, 2, 1, '#f6ecd4'); px(0, 1, 2, f.c[1]); px(1, 0, 2, f.c[0]); px(2, -1, 1, f.c[0]); } } return on; }); };
    // the screech: the air before its open beak shaken into broken rings, a few of them close upon each other, trembling as they go out as far as they stun
    const screech = (B, u, t) => { if (!seen(B)) return; const t0 = B.time + 0.04, T = 0.24, N = 4; air(B, (c) => { const e = B.time - t0; if (e < 0) return u.alive; if (e > T + N * 0.045 || !u.alive) return false; const [wx, wy] = way(u, t), cx = u.x + wx * u.rad * 1.05, cy = u.y - (u.z || 0) - u.spr.h * 1.2 + wy * 5, an = Math.atan2(wy * 0.75 + 0.12, wx), a0 = c.globalAlpha, sh = ((B.time * 45) | 0) & 1 ? 1 : -1;
        for (let i = 0; i < N; i++) { const q = (e - i * 0.045) / T; if (q <= 0 || q >= 1) continue; const r = 7 + 27 * q, w = 0.92 - 0.2 * q, n = Math.ceil(r * w * 2.6); c.globalAlpha = a0 * Math.min(1, (1 - q) * 1.7) * (i & 1 ? 0.6 : 0.95); let X = null, Y = null; for (let j = 0; j <= n; j++) { const f = j / n * 2 - 1; if (Math.abs(Math.abs(f) - 0.62) < 0.09) continue; const a = an + f * w, rr = r + (i & 1 ? sh : -sh) * 0.55, x = Math.round(cx + Math.cos(a) * rr), y = Math.round(cy + Math.sin(a) * rr); if (x === X && y === Y) continue; X = x; Y = y; const d = Math.cos(a) < 0 ? 1 : -1; c.fillStyle = '#4a3a26'; c.fillRect(x + d, y, 1, 1); c.fillStyle = Math.abs(f) > 0.7 ? '#ecdcb4' : '#fffdf0'; c.fillRect(x, y, 1, q < 0.6 && Math.abs(f) < 0.6 ? 2 : 1); } } c.globalAlpha = a0; return true; }); };
    // clods and grass torn out of the ground there, in its own colour
    const turf = (B, x, y, n, wx, wy) => { if (!seen(B)) return; const T = B.T, R = Math.random; if (T.isWater && T.isWater(x, y)) return; const g = T.groundRGB ? T.groundRGB(x, y) : null, d = T.dirtCol ? T.dirtCol() : [110, 80, 55], tone = (c, m) => `rgb(${c.slice(0, 3).map((v) => Math.min(255, v * m) | 0).join()})`; for (let i = 0; i < (G.LOW ? n / 2 : n) && B.parts.length < 1200; i++) { const a = R() * 6.283, v = 16 + R() * 44, c = g && i % 3 ? tone(g, 0.7 + R() * 0.5) : tone(d, 0.6 + R() * 0.5), w = R() < 0.35 ? 2 : 1; B.parts.push({ k: 'gib', x: x + Math.cos(a) * 5, y: y + Math.sin(a) * 2.5, z: 1 + R() * 3, vx: Math.cos(a) * v + wx * 26, vy: Math.sin(a) * v * 0.45 + wy * 14, vz: 46 + R() * 66, life: 0.8 + R() * 0.7, c, w, h: 1, g: 300, bounce: 1, dry: true }); } };
    return { rear(B, u, t, tier) { if (!seen(B)) return; if (tier >= 2) screech(B, u, t); plumes(B, 2 + tier, u.x, u.y, u.spr.h * 0.9, 0, 0, 44); },
      // the blow n (1 from its right, 2 from its left, 3 both and all its weight): what the claws tear off flies the way they went; on: they struck
      blow(B, u, t, n, on) { if (!seen(B)) return; const [wx, wy] = way(u, t), sd = n === 1 ? 1 : -1, x = u.x + wx * (u.rad + 5), y = u.y + wy * (u.rad + 5) * 0.8; if (n < 3) { if (on) plumes(B, 3, x, y, u.spr.h * 0.6, wx * 30 + wy * sd * 50, wy * 30 - wx * sd * 50, 16); B.FX.idly(() => B.FX.dust(u.x - wx * 5, u.y - wy * 3 + 1, 2)); return; }
        plumes(B, 7, x, y, u.spr.h * 0.4, wx * 36, wy * 30, 60); turf(B, x, y, 16, wx, wy); B.FX.idly(() => B.FX.landing({ x, y, rad: 5 })); B.shake = Math.max(B.shake, 3); } }; })();
  AB.maul = (api, u, t, tier) => {
    if (!t) return;
    if (tier >= 2) { for (const e of near(api, u, u.x, u.y, 26)) stun(e, 0.6); api.FX.ring(u.x, u.y, 26, '#f0e0b0'); api.S.play('roar'); }
    let hits = 0; act(u, 'be_maul', 1.05, { hit: 0.525, last: 0.8 }); /* (its three blows are at 0.2, 0.5 and 0.8 s) */ MaulFx.rear(api.B, u, t, tier);
    api.channel(u, 0.95, (api2, uu, dt, el) => {
      uu.face = Math.sign(t.x - uu.x) || uu.face;
      if (el > 0.2 + hits * 0.3 && hits < 3) {
        hits++; uu.swing = 0.2; const on = t.alive && !(api.gap(uu, t) > uu.range + uu.rad + t.rad + 10); MaulFx.blow(api.B, uu, t, hits, on);
        if (!on) return;
        const dealt = api.damage(uu, t, uu.atk * uu.ap * 1.1, { knock: hits === 3 ? 40 : 0 }) || 0;
        if (hits === 3) stun(t, 1);
        if (tier >= 3) { api.heal(uu, dealt * 0.3); status(api, t, 'poison', 3, uu.atk * 0.15, uu); }
      }
    });
  };
  AB.desperate_flurry = (api, u, t, tier) => {
    if (!t) return; const n = tier >= 3 ? 5 : tier >= 2 ? 4 : 3; let hits = 0; if (G.Moves) G.Moves.act(u, 'hu_flurry', 0.12 * n + 0.1, { loop: [0.35, 0.65, 0.24], hit: 0.05, out: 0.2, ch: null });
    api.channel(u, 0.12 * n + 0.1, (api2, uu, dt, el) => {
      if (el > 0.05 + hits * 0.12 && hits < n) { hits++; uu.swing = 0.1; uu.face = Math.sign(t.x - uu.x) || uu.face;
        if (t.alive && api.gap(uu, t) < uu.range + uu.rad + t.rad + 8) { api.damage(uu, t, uu.atk * uu.ap * 0.7, {}); if (tier >= 3) status(api, t, 'poison', 2, uu.atk * 0.1, uu); } }
    });
  };
  AB.feral_rend = (api, u, t, tier) => {
    const es = api.enemies(u).filter((e) => !api.flying(e) && api.dist(u, e) < 130).sort((a, b) => a.hp - b.hp);
    const v = es[0] || t; if (!v) return;
    leapTo(api, u, v, () => {
      if (v.alive) { api.damage(u, v, u.atk * u.ap * (tier >= 3 ? 3.5 : tier >= 2 ? 3 : 2.4), { knock: 30 }); if (tier >= 2) status(api, v, 'poison', 3, u.atk * 0.2, u); }
      if (tier >= 3) { api.FX.ring(u.x, u.y, 70, '#ff5a3a'); api.S.play('roar'); if (G.Shift) G.Shift.act(u, api.B, 'we_howl', 0.95, 0.3, 0.13); // (up from its prey, and the head goes back: js/moves/summons.js)
        for (const a of api.allies(u)) if (api.dist(u, a) < 70) api.buff(a, 'atk', 1.25, 4);
        for (const e of near(api, u, u.x, u.y, 50)) stun(e, 0.6); }
    }, 120);
  };
  // v0.9.127: it used to walk round the enemy's line in the open and was shot dead on the way, half its fights without one blow (user, 26 Dec: the weak ones). Now the first thing it does is its mist
  G.PASSIVES.mist_walker = { onStart(api, u) { if (!(api.B.time > 1) && u.manaMax) { u.mana = u.manaMax; u.stalk = 0; } } };
  AB.mist_bite = (api, u, t, tier) => {
    const es = api.enemies(u).filter((e) => !api.flying(e)).sort((a, b) => a.hp - b.hp);
    const v = es[0] || t; if (!v) return;
    u.invis = 0.9; api.S.play('swish'); if (G.Moves) G.Moves.act(u, 'ud_vmist', 1.6, { hit: 0.56 });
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
    const r = tier >= 2 ? 66 : 52; api.FX.ring(u.x, u.y, r, '#cfeeff'); api.S.play('roar'); if (api.aoeLand) api.aoeLand(u, 'burst', 0.7); else u.swing = 0.4; act(u, 'ye_storm', 1.1, { hit: 0.16 }); api.B.shake = Math.max(api.B.shake, 4);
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
    const v = api.enemies(u).filter((e) => !api.flying(e) && !e.gone && (e.wrad || e.rad) <= 7.5 && api.gap(u, e) < u.rad + 26).sort((a, b) => b.maxhp - a.maxhp)[0];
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
    if (s0 && api.gap(u, s0) < u.rad + 22) { u.swing = 0.4; gulp(s0); return; }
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
  const jaws = (c, v) => Math.max(c.rad + v.rad * 0.5, c.rad + (c.rangeB || c.range) + (c.reachX || 0) - v.rad * 0.4); // (how far ahead of its feet the middle of its catch is held: between its teeth)
  AB.death_roll = (api, u, t, tier) => {
    const pick = () => { const es = api.enemies(u).filter((e) => !api.flying(e) && e.alive); const v0 = t && t.alive && !api.flying(t) ? t : null;
      return v0 && api.dist(u, v0) < 90 ? v0 : es.filter((e) => api.dist(u, e) < 90).sort((a, b) => api.dist(u, a) - api.dist(u, b))[0]; };
    const v = pick(); if (!v) return;
    const big = v.rad > u.rad * 1.3, dur = tier >= 2 ? 1.4 : 1.1, ticks = tier >= 2 ? 5 : 4, mul = (tier >= 3 ? 3.4 : tier >= 2 ? 3 : 2.4) / ticks;
    const roll = (uu, after) => {
      api.S.play('roar'); api.text(v.x, v.y - v.spr.h - 8, 'DEATH ROLL', '#e8d8a0', 0.9);
      act(uu, 'cr_roll', dur, { hit: after ? 0.01 : 0.16, loop: [0.56, 0.7, 0.4], out: 0.4 }); // (after: it has just lunged at it, and has it)
      // they roll about their long axis together (js/motion.js rollFor), not a fan-spin of the picture
      stun(v, dur + 0.15); uu.rollFor = dur; uu.rollRate = 11; if (!big) { v.rollFor = dur; v.rollRate = 11; }
      let n = 0, dealt = 0, half = 0;
      api.channel(uu, dur, (a2, c, dt, el) => {
        if (!v.alive) { if (c.channel) c.channel.t = 0; return; }
        c.face = Math.sign(v.x - c.x) || c.face;
        if (!big) api.hug(c, v, c.x + c.face * jaws(c, v), c.y, dt * 10); // (on the spot: battle.js hug)
        if (api.R() < 0.6) api.FX.dust(c.x + c.face * c.rad * 0.6, c.y, 2);
        if (Math.floor(el * 11 / Math.PI) > half) { half = Math.floor(el * 11 / Math.PI); // each half turn slaps the ground: a splash in water, a burst of dust on land
          const Pp = a2.B && a2.B.parts, wet = a2.T && a2.T.isWater && a2.T.isWater(c.x, c.y);
          if (Pp) for (let i = 0; i < 10 && Pp.length < 1400; i++) { const ang = a2.R() * 6.283, sp = 20 + a2.R() * 40; Pp.push({ k: 'p', x: c.x + (a2.R() - 0.5) * c.rad * 1.6, y: c.y + (a2.R() - 0.5) * 3, z: 1, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp * 0.3, vz: 30 + a2.R() * 50, life: 0.45 + a2.R() * 0.2, c: wet ? (i % 2 ? '#d8f0ff' : '#8ac8f0') : (i % 2 ? '#d8c49a' : '#b89e70'), s: 2, g: 200, fade: 1 }); }
          if (!wet) api.FX.dust(c.x, c.y, 5); a2.S && a2.S.play && a2.S.play('thud'); }
        if (el >= (n + 0.5) * dur / ticks && n < ticks) { n++; c.swing = 0.14;
          dealt += api.damage(c, v, c.atk * c.ap * mul, { pierce: tier >= 3 }) || 0;
          if (n === ticks) { if (tier >= 2 && v.alive) status(api, v, 'poison', 4, c.atk * (c.ap || 1) * 0.3, c); // the wounds bleed
            if (tier >= 3) { if (v.alive) api.buff(v, 'armor', -20, 5); api.heal(c, dealt * 0.5); } } }
      });
    };
    const reach = () => api.gap(u, v) <= u.range + u.rad + v.rad + 4;
    if (reach()) { roll(u); return; }
    // a quick lunge across the gap, jaws first
    u.face = Math.sign(v.x - u.x) || u.face; api.S.play('swish'); act(u, 'cr_roll', 0.9, { hit: 0.4 });
    api.channel(u, 0.45, (a2, c, dt, el) => {
      if (c._rolled || !v.alive) return;
      const dx = v.x - c.x, dy = v.y - c.y, d = Math.hypot(dx, dy) || 1, sp = 230 * dt;
      if (d > c.rad + v.rad + 3) { c.x += dx / d * Math.min(sp, d - c.rad - v.rad); c.y += dy / d * Math.min(sp, d - c.rad - v.rad); clampXY(c); c.moving = true; c.anim += dt * 14; }
      if (reach() || el > 0.4) { c._rolled = true; if (reach()) roll(c, true); }
    });
    u._rolled = false;
  };
  // CHEST-BEAT POUND (giant ape): three chest beats and a roar (+30% damage; T2 terrifies), then a leap onto the target and a
  // two-fisted pound: a shockwave that batters and shoves everything near (T3: wider, throwing the small ones into the air)
  AB.ape_pound = (api, u, t, tier) => {
    api.S.play('roar'); api.buff(u, 'atk', 1.3, 5); api.FX.ring(u.x, u.y, 34, '#d8c8a0');
    if (tier >= 2) for (const e of near(api, u, u.x, u.y, 60)) { stun(e, 0.8); api.text(e.x, e.y - e.spr.h - 8, 'terrified', '#d8c8ff', 0.8); }
    const pound = (c) => { c.castVar = null;
      const r = tier >= 3 ? 58 : 46, x = c.x + c.face * c.rad * 0.6;
      api.B.shake = Math.max(api.B.shake, tier >= 3 ? 9 : 7); api.S.play('boom'); if (api.aoeLand) api.aoeLand(c, 'slam', 0.45); else c.swing = 0.3;
      if (api.T.crater) api.T.crater(x, c.y, tier >= 3 ? 14 : 11); api.FX.dust(x, c.y, tier >= 3 ? 30 : 22); api.FX.ring(x, c.y, r, '#d8b070');
      if (api.T.knockTreesNear) api.T.knockTreesNear(x, c.y, r * 0.8);
      for (const e of near(api, c, x, c.y, r)) {
        api.damage(c, e, c.atk * c.ap * (tier >= 3 ? 1.8 : 1.5), { knock: 70 });
        if (tier >= 3 && e.alive && (e.wrad || e.rad) < 14 && !e.stunImm) { const a = Math.atan2(e.y - c.y, e.x - x); e.vx = Math.cos(a) * 80; e.vy = Math.sin(a) * 50; e.vz = 140; e.z = 1; stun(e, 1); } }
    };
    let beats = 0; act(u, 'ap_beat', 0.56, { hit: 0.28 }); // (fist and fist and fist, and it gathers itself for the leap)
    api.channel(u, 0.62, (a2, c, dt, el) => {
      if (el > beats * 0.17 && beats < 3) { beats++; c.castVar = 'beat'; c.swing = 0.13; api.FX.ring(c.x + c.face * 4, c.y + 0.5, 8 + beats * 3, '#e8dcc0', c.spr.h * 0.55); }
      if (el >= 0.56 && !c._apeLeap) { c._apeLeap = true; c.castVar = null;
        const v = t && t.alive && !api.flying(t) && api.dist(c, t) < 150 ? t : near(api, c, c.x, c.y, 150).sort((a, b) => api.dist(c, a) - api.dist(c, b))[0];
        const w = v ? null : api.skyPrey(c, 150); if (w) { api.S.play('whoosh'); api.skyLeap(c, w, null, [1.12, 7]); api.channel(c, 1.6, (a3, uu, dt2, e2) => { if (uu.z <= 0 && e2 > 0.02 && !uu._landed) { uu._landed = true; pound(uu); uu.channel.t = 0; } }); c._landed = false; if (api.aoe) api.aoe(c, 'slam', 0.8); } // (nobody left on the ground: up at one that flies, and down with it, js/battle.js skyLeap)
        else if (v && api.dist(c, v) > c.rad + v.rad + 6) { leapTo(api, c, v, () => pound(c), 110, null); if (api.aoe) api.aoe(c, 'slam', 0.8); } /* (both fists over its head all through the leap) */ else pound(c); }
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
      status(api, v, 'poison', 5, c.atk * (c.ap || 1) * (tier >= 3 ? 0.4 : 0.32), c); api.FX.sparkle(v.x, v.y - v.spr.h * 0.5, '#9adf40', 6);
      if (last) { stun(v, tier >= 3 ? 0.4 : 0.7);
        if (tier >= 2) { api.FX.ring(v.x, v.y, 28, '#8acc40'); for (const e of near(api, c, v.x, v.y, 28)) if (e !== v) status(api, e, 'poison', 4, c.atk * (c.ap || 1) * 0.22, c); } }
    };
    if (tier < 3) { sting(u, 2, true); act(u, api.flying(v) ? 'sc_high' : 'sc_venom', 0.62, { hit: 0.1 }); return; } // (at what flies: straight up)
    stun(v, 1.5); api.text(v.x, v.y - v.spr.h - 8, 'SEIZED', '#e8d8a0', 0.9); u.swing = 0.2; u.atkVar = null;
    let n = 0; act(u, 'sc_three', 1.2, { hit: 0.6 }); // (its stings are at 0.3, 0.6 and 0.9 s)
    api.channel(u, 1.2, (a2, c, dt, el) => {
      if (!v.alive) { if (c.channel) c.channel.t = 0; return; }
      if (el >= 0.3 + n * 0.3 && n < 3) { n++; sting(c, 1.1, n === 3); }
    });
  };
})();
