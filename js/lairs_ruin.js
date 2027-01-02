// ===== WARCAMP — the hideout of the FOURFIST (kit and engine: js/lairs.js, js/lairs_den.js) =====
// It wanted a cave and there was none, so it broke one out of the rock with its bare hands: a ragged hole, raw and pale where the stone burst, the boulders it tore out thrown aside and piled up on either side. The prints of its four knuckles are in
// the wall, an old pillar that stood in its way lies where it fell, and inside it sleeps on trodden brush among a few gnawed bones.
(() => {
  const K0 = G.Lairs && G.Lairs.kit; if (!K0) return;
  const { WALL, LOOSE, mat, at, hsh, vn, rng } = K0, S0 = Math.sin, C0 = Math.cos;
  // the print of a great fist: four knuckles side by side driven into the stone, each a round pit (its upper left wall in shade, its lower right one catching the light), short cracks running out. s: how wide one is, tl: how the fist was turned
  function knuckles(S, cx, cy, s, M, tl, sd) { const c = C0(tl), n = S0(tl), P = [0, 1, 2, 3].map((i) => { const u = (i - 1.5) * s * 1.06, v = [0.14, -0.1, -0.04, 0.2][i] * s; return [cx + u * c - v * n, cy + u * n + v * c, s * [0.46, 0.5, 0.48, 0.42][i]]; }), r = Math.ceil(s * 2.6);
    for (let i = 0; i < 6; i++) { const a = [-2.7, -1.9, -0.9, 0.25, 1.9, 2.8][i] + tl + (hsh(i, 1, sd) - 0.5) * 0.5; let x = cx + C0(a) * s * 2.1, y = cy + S0(a) * s * 0.85, w = a; const l = s * (0.6 + hsh(i, 2, sd) * 0.9); for (let k = 0; k < l; k++) { const X = Math.round(x), Y = Math.round(y); if (S.is(X, Y) === WALL) { S.mix(X, Y, M[0], 0.62); if (S.is(X, Y + 1) === WALL) S.mix(X, Y + 1, M[7], 0.22); } w += (hsh(k, i, sd) - 0.5) * 1.1; x += C0(w); y += S0(w) * 0.8; } }
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { if (S.is(x, y) !== WALL) continue; let d = 9, dx = 0, dy = 0; for (const [a, b, q] of P) { const u = (x + 0.5 - a) / q, v = (y + 0.5 - b) / (q * 1.25), e = Math.hypot(u, v); if (e < d) { d = e; dx = u; dy = v; } } if (d > 1.42) continue; const k = dx * 0.6 + dy * 0.8; if (d < 1) S.put(x, y, at(M, 1.5 + k * 2.6 + (d < 0.45 ? -0.5 : 0)), WALL); else if (k > 0.35) S.mix(x, y, M[7], 0.5); else S.mix(x, y, M[2], 0.25); } }
  // freshly broken stone, paler than the land's own: [stone, dark, light]
  const RAW = { lush: ['#ada18a', '#2a222a', '#fff6dc'], snow: ['#98a2b4', '#20243a', '#f6faff'], ash: ['#927a66', '#22161a', '#f6dcc0'], cobble: ['#8a92aa', '#1c1c2e', '#e8eeff'], ice: ['#94b2c8', '#1a2844', '#f6fdff'], magma: ['#7c5c54', '#1e1014', '#ffd4aa'], styx: ['#7a7290', '#1a1426', '#e2eed8'], hell: ['#9a5c4c', '#240c12', '#ffcaa4'], throne: ['#785052', '#1c0a12', '#ffd0ae'], brimstone: ['#6c5a5c', '#170d12', '#ffcaa8'] };
  // a torn face: splintered along slanting lines, clean and sharp. (the land's rock has beds and grain: this has neither)
  const torn = (v, q) => { const a = (q.u * 0.8 + q.z * 0.55 + vn(q.x / 6, q.z / 6, 31) * 5) / 4.4, f = a - Math.floor(a), g = hsh(q.wx, q.y, 8); return v + (hsh(Math.floor(a), 2, 32) - 0.5) * 1.5 + (f < 0.22 ? -0.8 : f > 0.8 ? 0.6 : 0) + (g < 0.05 ? -0.7 : g > 0.96 ? 0.7 : 0); };
  // the old pillar's flutes, its joints; T.o: the solid, T.ax: which way it runs (a unit vector), T.up, T.sd: across it
  const flutes = (v, q, T) => { const o = T.o, d = [q.x - o.x, q.Y - o.y * 2, q.z - o.z], dot = (w) => d[0] * w[0] + d[1] * w[1] + d[2] * w[2], l = dot(T.ax), an = Math.atan2(dot(T.up), dot(T.sd)); if (Math.abs(q.n[0] * T.ax[0] + q.n[1] * T.ax[1] + q.n[2] * T.ax[2]) > 0.6) { const r = Math.hypot(dot(T.up), dot(T.sd)) / T.r; return v + (r < 0.24 ? -2.6 : r < 0.4 ? 0.8 : r > 0.84 ? 0.9 : 0) + (vn(q.x / 3, q.z / 3, 33) - 0.5) * 1.6; } const f = (an / 6.283 * 12 + 12) % 1, j = ((l + 60) % 13); return v + (f < 0.4 ? -2 : f < 0.72 ? 0.9 : 0) + (j < 1.1 ? -2.2 : j < 2.2 ? 0.6 : 0) + (hsh(q.wx, q.y, 8) < 0.07 ? -0.9 : 0); };
  // trodden twigs, stalks and leaves, every which way
  const brush = (v, q) => { const X = q.wx, Y = q.y, k = hsh(X >> 3, Y >> 2, 34), a = k < 0.33 ? X + Y * 2 : k < 0.66 ? X - Y * 2 : X * 0.4 + Y * 3, f = ((a % 5) + 5) % 5; return 2.6 + (v - 3) * 0.7 + (f < 1 ? -1.6 : f < 2 ? 1.5 : f < 3 ? 0.4 : -0.4) + (hsh(X, Y, 35) - 0.5) * 1.3; };

  G.Lairs.register('fourarm', {
    calm: { flat: 0.12, sat: 0.92, land: 0.08 },
    solid(K) {
      const { W, H, STYLE, by, SNOWY, rock, rockFloor, berg } = K, dry = STYLE !== 'lush' && STYLE !== 'cobble' && STYLE !== 'styx', RW = RAW[STYLE] || RAW.lush, FR = mat(RW[0], { dk: RW[1], lt: RW[2], kd: 0.86, kl: 0.55 }), PI = mat('#b8ab8c', { dk: '#2a2230', lt: '#fff6dc', kd: 0.84, kl: 0.5 }), BR = mat(SNOWY ? '#7a7260' : dry ? '#7c6038' : '#75703a', { dk: '#1e1612', lt: '#f0e2a8' }), Z = {};
      const D = rock(K, { mats: [FR, PI, BR], mouth: { x: -43, y: 1, w: 27, h: 44, ph: 1.16 },
        build(Q) { const y = by, crag = (x, y1, z, a, b, h, s, o) => berg(Q, x, y + y1, z, a, b, h, Object.assign({ s, m: 1, tex: torn, top: SNOWY ? 1 : 0, lean: [-0.2, 0.2] }, o)), old = (x, y1, z, a, b, c, o) => Q.stone(x, y + y1, z, a, b, c, o);
          // the hill it broke into
          old(-16, -50, 0, 40, 46, 74, { n: 11 }); old(-50, -50, 0, 24, 32, 54, { n: 10, t: 0.3 }); old(8, -18, 0, 32, 42, 68, { n: 11, tone: -0.2 }); old(-2, -66, 0, 30, 40, 84, { n: 10, tone: -0.1 });
          // the raw rim of the hole: slabs left hanging, broken edges
          Z.brow = crag(-37, -14, 41, 30, 16, 24, 4, { t: 0.2, fy: 0.1, lean: [-0.15, 0.1] }); crag(-14, -4, 36, 14, 15, 24, 15, { fy: 0.2, tone: -0.2 }); crag(-57, -7, 33, 8, 8, 13, 41, { keep: 1, fy: 0.5 }); crag(-27, -5, 34, 9, 8, 14, 44, { keep: 1, fy: -0.5 });
          Z.wall = crag(-7, 9, -3, 15, 19, 50, 21, { lean: [-0.5, 0.2] });
          // what it tore out, thrown aside and piled one on the other
          Z.big = crag(-75, -8, -4, 16, 17, 35, 12, { n: 7, fy: -0.1, lean: [-0.3, 0.1], tone: 0.35 }); crag(-71, -15, 27, 12, 13, 21, 17, { fy: 0.35, t: 0.5, tone: -0.15 }); crag(-79, -13, 44, 7, 8, 12, 19, { fy: -0.3, tone: 0.5 }); crag(-86, 4, -3, 8, 9, 16, 23, { keep: 1, fy: -0.35, tone: -0.1 }); crag(-77, 10, -2, 6, 6, 9, 28, { keep: 1, fy: 0.3, tone: 0.3 }); crag(-20, 25, -2, 9, 10, 17, 30, { keep: 1, fy: 0.2, tone: 0.3 });
          crag(-52, -76, -3, 9, 11, 19, 35, { fy: -0.2, tone: 0.3 }); crag(-3, 44, -3, 15, 17, 26, 39, { keep: 1 }); crag(-43, 64, -3, 10, 12, 17, 47, { keep: 1, fy: -0.2, tone: 0.3 });
          // the pillar that stood here before it, thrown against the hill, a drum of it rolled off
          for (const [x, y1, z, r, h, fy, fx, sd] of [[-73, -30, 32, 7, 72, 0.27, 0, 1], [-38, 33, 6.5, 7, 13, 1.57, 0.5, 2]]) { const c2 = C0(fx), s2 = S0(fx), c3 = C0(fy), s3 = S0(fy), ax = [c2 * s3, s2, c2 * c3], sd2 = [c3, 0, -s3], T = { ax, sd: sd2, up: [ax[1] * sd2[2] - ax[2] * sd2[1], ax[2] * sd2[0] - ax[0] * sd2[2], ax[0] * sd2[1] - ax[1] * sd2[0]], r }; T.o = Q.pillar(x, y + y1, z - h / 2, r, h, { n: 11, fy, fx, m: 2, tex: flutes, ta: T, keep: 1, s: sd, tone: 0.3, cut: [[-0.55, 0.1, 1, h * 0.46], [0.7, 0.2, 1, h * 0.5]] }); T.o.top = SNOWY ? 1 : 0; }
          // its bed
          Z.bed = old(-39, -6, 0, 19, 24, 3.4, { n: 0, m: 3, tex: (v) => v - 1.4, keep: 1, inn: 1, pass: 1 });
          return false; } }), { S, OX, TW, MM } = D, px = (x) => W + x - OX;
      for (let y = 0; y < H; y++) { let on = 0; for (let x = TW - 40; x < TW; x++) if (S.is(x, y)) on = 1; else if (on || x > TW - 12) S.put(x, y, at(D.M, 0.8), WALL); }
      const idx = (o) => D.Q.indexOf(o), me = idx(Z.bed), R = rng(63), who = D.who;
      // the brush it lies on: twigs, stalks, dry leaves, pressed flat every which way, the edge of it fraying out
      for (let n = 0; n < 170; n++) { const a = R() * 6.283, d = Math.sqrt(R()) * 1.06, u = C0(a) * d, w = S0(a) * d, x0 = px(-39) + u * 19, y0 = by - 6 + w * 12, l = 3 + R() * 6, t = R() * 6.283, c = 1.6 + R() * 4.4 + w * 1.3, leaf = R() < 0.16; for (let i = 0; i < l; i++) { const x = Math.round(x0 + C0(t) * i), y = Math.round(y0 + S0(t) * i * 0.45); if (!S.is(x, y) ? w < 0 : who[y * TW + x] !== me) continue; S.put(x, y, at(BR, c - (i === 0 ? 1 : 0)), LOOSE); if (leaf && i < 3) S.put(x, y + 1, at(BR, c - 1.4), LOOSE); else if (S.is(x, y + 1)) S.mix(x, y + 1, BR[0], 0.35); } }
      // the prints of its knuckles, where the first blows fell; its nails down the stone beside the way in
      knuckles(S, px(-40), by - 57, 7, MM[1], 0.16, 5); knuckles(S, px(-79), by - 14, 5, MM[1], -0.25, 9); knuckles(S, px(-13), by - 24, 5, MM[1], 0.35, 14);
      K.bone(S, px(-71), by + 24, px(-62), by + 21); K.bone(S, px(-52), by + 11, px(-46), by + 14); K.skull(S, px(-58), by + 16, 0);
      return { S, OX, TW, solid: D.solid, floor: rockFloor(K, D, { wide: 24, claws: [[40, 5, 13], [58, -12, 11], [70, 6, 9]] }) };
    },
  });
})();
