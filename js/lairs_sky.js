// ===== WARCAMP — two hideouts of the legendary dragons (kit and registry: js/lairs.js) =====
// white_dragon: a cave of blue glacier ice, blades burst up over its brow, icicles; in the mouth a clear block with the hoard frozen inside, a cold light far in
// blue_dragon:  a sandstone bluff split by lightning, the cleft is the way in; neat stacks inside, veins of glass down the stone
(() => {
  const { WALL, LOOSE, HOLE, RGB, mixc, hsh, vn, mat, at, rng, clamp, surf, METAL } = G.Lairs.kit;

  // ================================================================ ICE AND SNOW
  // a block broken out of a glacier: many-sided, narrower to its top, that slants (o.lean), corners knocked off it. (x, y, z0) its foot, a: half its width, b: half its depth, h: its height
  function berg(Q, x, y, z0, a, b, h, o = {}) { const R = rng((o.s || 1) * 97 + 3), n = o.n || 6, P = [[0, 0, -1, h / 2], [...(o.lean || [0, 0]), 1, h / 2 * 0.86]]; for (let i = 0; i < n; i++) { const w = (i + 0.2 + R() * 0.6) / n * 6.283, c = Math.cos(w), s = Math.sin(w); P.push([c, s, 0.05 + R() * 0.16, Math.hypot(a * c, b * s) * (0.84 + R() * 0.16)]); } for (let i = 0; i < 3; i++) { const w = 1.2 + i * 1.5 + R() * 0.8, c = Math.cos(w), s = Math.sin(w), k = 0.7 + R() * 0.7; P.push([c, s, k, Math.hypot(a * c, b * s) * 0.74 + k * h / 2 * 0.74]); }
    return Q.hull(x, y, z0 + h / 2, P, Math.hypot(a, b, h / 2) + 1, o); }
  // snow blown up against the foot of it, thinning out over the land's own ground
  function drift(g, at0, D, W, H, c1 = 'rgba(236,244,251,0.86)', c2 = 'rgba(196,214,232,0.8)') { const { OX, TW } = D; for (let y = 0; y < H; y++) { let e = 0; while (e < TW - 20 && !D.solid(OX + e + 0.5, y)) e++; if (e >= TW - 20 || (OX + e - W > -44 && y > D.by - 34 && y < D.by + 26)) continue; const X = OX + e - W, w = 3 + vn(y / 11, 2, 71) * 13; for (let i = -4; i < w; i++) { const k = 1 - i / w, n = vn((X - i) / 5, y / 2.6, 72) * 0.75 + hsh(X - i, y, 73) * 0.25; if (n > k * 0.95) continue; const [a, b] = at0(X - i, y); g.fillStyle = n < k * 0.55 ? c1 : c2; g.fillRect(a, b, 1, 1); } } }
  // glacier ice, a solid's own face: a bright bevel where two faces meet, old layers of snow pressed blue, a few long gleams and white cracks. T.o: the solid (its faces tell how near an edge is)
  const GLACIER = ['#0d1a38', '#152e5a', '#224c80', '#3870a6', '#5896c6', '#82bcde', '#b0daf0', '#dcf1fb', '#ffffff'].map(RGB);
  const iceTex = (v, q, T) => { const o = T.o, dx = q.x - o.x, dy = q.Y - o.y * 2, dz = q.z - o.z, n = q.n; let e = 99; for (const p of o.P) { if (p === n) continue; const d = p[3] - p[0] * dx - p[1] * dy - p[2] * dz, c = p[0] * n[0] + p[1] * n[1] + p[2] * n[2], l = Math.sqrt(Math.max(0.02, 1 - c * c)); if (d / l < e) e = d / l; }
    const b = (q.z + q.x * 0.22 + (vn(q.x / 13, q.z / 9, 9) - 0.5) * 7) / 9, f = b - Math.floor(b), g = vn((q.u + q.z * 0.8) / 5, (q.z - q.u * 0.6) / 24, 41); v = 0.6 + v * 0.92 + (f < 0.12 ? -0.7 : f < 0.5 ? 0.25 : 0) + (g > 0.68 ? 1.1 : g < 0.28 ? -0.7 : 0);
    if (Math.abs(vn(q.u / 10, q.z / 8, 43) - 0.5) < 0.018) v += 1.3; return e < 1 ? v + 1.7 : e < 2.4 ? v + 0.5 : v; };
  G.Lairs.register('white_dragon', {
    calm: { flat: 0.12, sat: 0.9, land: 0.09 },
    solid(K) {
      const { W, H, STYLE, by, SNOWY, rock, rockFloor } = K, GI = GLACIER, frost = [['#8fb0d0', '#bdd2e6', '#e0ebf5', '#f7fbff'], 0.55, SNOWY ? 1.1 : 0.8];
      let plug = null; const D = rock(K, { mats: [GI], rock: SNOWY ? ['#7488a4', '#18203a', '#eef7ff'] : ['#6d809c', '#171c34', '#e6f2ff'], dark: ['#234a78', '#122a50', '#0b1a38', '#081228'], tops: frost, mouth: { x: -43, y: 1, w: 26, h: 47, ph: 1.2 },
        build(Q) { const y = by, ice = (q, ...a) => { const T = {}, o = Object.assign({ m: 1, tex: iceTex, ta: T, top: 1 }, a.pop()), s = q === 'berg' ? berg(Q, ...a, o) : Q[q](...a, o); T.o = s; return s; }, blade = (x, y1, r, h, f, t, o) => ice('pillar', x, y + y1, -3, r, h, Object.assign({ n: 5, top: 0.42, tip: r * 1.3, fy: f, t }, o));
          // the glacier's front: old ice pushed up one block behind the other
          Q.stone(8, y - 42, 0, 34, 50, 70, { n: 11, tone: -0.3 }); ice('berg', -14, y - 46, -2, 27, 36, 66, { s: 5, lean: [-0.25, 0.3] }); ice('berg', 4, y - 14, -2, 22, 30, 62, { s: 11, lean: [-0.35, 0.2] });
          // a crown of clear blades burst up round the way in
          blade(-34, -20, 12, 100, -0.2, 0.8); blade(-21, -16, 8, 84, 0.05, 0.3); blade(-46, -15, 8, 84, -0.36, 0.2); blade(-62, -16, 7, 66, -0.6, 0.6); blade(-3, -15, 10, 80, 0.16, 0.5); blade(-24, -56, 9, 62, -0.42, 0.1);
          // two that lean on each other over it, and what carries them
          ice('berg', -44, y - 12, 41, 35, 15, 20, { s: 8, lean: [-0.1, 0.12], t: 0.22, fy: 0.05 }); ice('berg', -77, y - 11, -3, 10, 15, 50, { s: 3, lean: [-0.5, 0.2], fy: 0.16 }); ice('berg', -8, y + 9, -3, 13, 17, 48, { s: 21, lean: [-0.6, 0.3], fy: -0.05 });
          // splinters at its feet, a block fallen from it
          for (const [x, y1, r, h, f, t] of [[-87, -5, 5, 24, -0.6, 0.3], [-81, 4, 4, 15, -0.85, 1], [-22, 27, 5, 21, -0.5, 0.6], [-52, -72, 6, 24, -0.5, 0.2], [-48, 64, 6, 22, -0.45, 0.5]]) blade(x, y1, r, h, f, t, { keep: 1 });
          ice('berg', -20, y + 36, -2, 11, 13, 17, { s: 31, lean: [-0.3, 0.2], keep: 1 }); for (const [x, y1, a, c] of [[-92, 4, 4, 3.5], [-34, 32, 4.5, 4]]) Q.stone(x, y + y1, 0, a, a * 1.25, c, { n: 7, k: 0.8, keep: 1 });
          plug = ice('berg', -29, y - 6, -2, 13, 12, 25, { s: 14, lean: [-0.3, 0.2], keep: 1, inn: 1, pass: 1, top: 0 });
          return false; } }), { S, OX, TW } = D;
      for (let y = 0; y < H; y++) { let on = 0; for (let x = TW - 40; x < TW; x++) if (S.is(x, y)) on = 1; else if (on || x > TW - 12) S.put(x, y, at(D.M, 0.8), WALL); }
      const px = (x) => W + x - OX, { who, inn } = D, me = D.Q.indexOf(plug);
      // cold light far in: a crack in the ice at the end of it, and its gleam down the wall
      for (let j = -46; j < -6; j++) for (let i = -66; i < -26; i++) { const x = px(i), y = by + j; if (S.is(x, y) !== HOLE || inn[y * TW + x] < 8) continue; const u = i + 47 + j * 0.16 + (hsh(j >> 2, 3, 5) - 0.5) * 2.6 + 5, w = 2.3 - Math.abs(j + 28) * 0.21, d = Math.hypot(u, Math.max(0, Math.abs(j + 28) - 8)) + ((x + y) & 1) * 1.3; if (Math.abs(u) < w) S.put(x, y, GI[Math.abs(u) < w - 1.1 ? 7 : 5], HOLE); else if (d < 4.2) S.put(x, y, GI[2], HOLE); else if (d < 8.4) S.mix(x, y, GI[1], 0.8); }
      // the hoard, frozen into the block in the mouth: gold seen through ice, its shadows blue, its lights still warm
      const au = surf(TW, H), cx = px(-29), hg = K.hoard(au, { x0: cx - 17, x1: cx + 15, top: (x) => by - 2 - 19 * Math.exp(-Math.pow((x - cx) / 8, 2)) + Math.sin(x * 0.6) * 0.8, foot: () => by + 6, clip: (x, y) => S.is(x, y) && who[y * TW + x] === me, seed: 12, mess: 0.4, light: () => 0.5, items: [['crown', cx - 1, by - 14], ['goblet', cx + 7, by - 4]] });
      S.each((x, y) => { if (who[y * TW + x] !== me) return; const c = S.get(x, y), l0 = (c[0] + c[1] + c[2]) / 765; if (!au.is(x, y)) { S.mix(x, y, GI[2], 0.28); return; } const m = au.get(x, y), L = (m[0] * 0.4 + m[1] * 0.45 + m[2] * 0.15) / 255; S.put(x, y, mixc(L < 0.3 ? mixc(GI[1], GI[3], L / 0.3) : m, c, l0 > 0.78 ? 0.78 : 0.33), S.is(x, y)); });
      // icicles down from the brow, the long ones where the water ran
      const R = rng(5); for (let x = px(-70); x < px(-12);) { let y0 = -1; for (let y = by - 60; y < by; y++) if (S.is(x, y) === HOLE && S.is(x, y - 1) === WALL) { y0 = y; break; } const n = 3 + R() * 4 + (R() < 0.36 ? 9 : 0), w = n > 9 ? 3 : 2; if (y0 > 0) for (let t = 0; t < n; t++) { const q = Math.max(1, Math.round(w * (1 - t / n) + 0.3)); for (let i = 0; i < q; i++) S.put(x + i, y0 - 1 + t, GI[i === 0 ? (t > n - 3 ? 6 : 8) : i === 1 && q > 2 ? 6 : 5], LOOSE); } x += w + 1 + (R() * 3.4 | 0); }
      return { S, OX, TW, solid: D.solid, floor: rockFloor(K, D, { earth: SNOWY ? '#a9c4dc' : '#d4e3ef', bone: [240, 250, 255], wide: 25, claws: [[24, -8, 11], [46, 6, 13], [64, -8, 9]], paint: (g, at0) => drift(g, at0, D, W, H) }), live: K.glints(hg.glints.filter(([x, y]) => au.is(x, y)).map(([x, y]) => [x + OX, y]), { every: 9, max: 2 }) };
    },
  });

  // ================================================================ THE BLUE DRAGON: a bluff that lightning split
  // Wind-cut sandstone, layer on layer; one stroke went through it from the crest to the ground, and the cleft is the way in. Its lips are melted to blue-white glass, veins of it run down the stone and out into the sand (fulgurite), and still glimmer.
  // Inside, the hoard as this one keeps it: neat stacks, sorted by height
  const GLASS = ['#23405c', '#3f7090', '#6fa8c4', '#a8dcea', '#e4fbff'].map(RGB), BLUFF = { dk: '#3a2230', lt: '#ffecc4', kd: 0.84, kl: 0.52 };
  // the layers in the stone, each its own shade, sagging a little; the wind has worn the soft ones back
  const beds = (v, q) => { const z = q.z + q.x * 0.1 + (vn(q.x / 17, q.z / 23, 51) - 0.5) * 7, b = z / 4.6, k = Math.floor(b), f = b - k, g = hsh(q.wx, q.y, 8); if (q.n[2] > 0.78) return v + (Math.abs(((q.Y * 0.5 + vn(q.x / 9, q.Y / 14, 52) * 6) % 4) - 2) < 0.6 ? -0.5 : 0.1) + (g < 0.05 ? -0.6 : 0); return v + (hsh(k, 5, 53) - 0.5) * 2.5 + (f < 0.2 ? -1.1 : f > 0.8 ? 0.6 : 0) + (g < 0.05 ? -0.7 : g > 0.965 ? 0.6 : 0); };
  // coins one on another: a dark line under each rim
  const rims = (v, q) => (q.n[2] > 0.7 ? v + 0.9 : v + (Math.floor(q.z) % 2 ? -1.6 : 0.8) + (hsh(q.wx, Math.floor(q.z / 2), 6) < 0.12 ? 0.9 : 0));
  // a scar of glass along points [x, y, width]: put(x, y, colour)
  const scar = (put, P) => { for (let i = 0; i + 1 < P.length; i++) { const [ax, ay] = P[i], [bx, by, w] = P[i + 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)))); for (let k = 0; k < n; k++) { const x = Math.round(ax + (bx - ax) * k / n), y = Math.round(ay + (by - ay) * k / n), up = Math.abs(by - ay) >= Math.abs(bx - ax); put(x, y, w > 1 ? 4 : 3); if (w > 1) put(up ? x + 1 : x, up ? y : y + 1, 2); if (w > 2) put(up ? x - 1 : x, up ? y : y - 1, 3); put(up ? x + Math.min(w, 2) : x, up ? y : y + Math.min(w, 2), 0); } } };
  // a stroke of lightning from a to b, broken now and then to one side: points for scar
  const stroke = (R, ax, ay, bx, by, w, j = 4) => { const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 8)), P = [[ax, ay, w]]; for (let i = 1; i <= n; i++) { const u = i / n, k = i < n ? (i & 1 ? 1 : -1) * (0.4 + R() * 0.6) * j : 0; P.push([ax + (bx - ax) * u + k, ay + (by - ay) * u + (R() - 0.5) * 3, Math.max(1, Math.round(w * (1 - u * 0.5)))]); } return P; };

  G.Lairs.register('blue_dragon', {
    calm: { flat: 0.12, sat: 0.88, land: 0.07 },
    solid(K) {
      const { W, H, STYLE, by, SNOWY, rock, rockFloor } = K, hot = STYLE === 'hell' || STYLE === 'magma' || STYLE === 'throne' || STYLE === 'brimstone', SA = mat('#b88c60', BLUFF), RU = mat('#a26a4a', BLUFF), coin = METAL.gold, green = STYLE === 'lush' || STYLE === 'cobble' || STYLE === 'styx';
      const D = rock(K, { mats: [SA, RU, coin], rock: ['#ad815a', '#38212e', '#ffe9c0'], edge: { tex: beds, m: 1 }, dark: ['#5a3c34', '#3e2830', '#271a28', '#17101e'], tops: SNOWY ? undefined : green ? [['#5c5f2c', '#7d7c3a', '#a0984c', '#bdb266'], 0.84, 0.42] : [['#a87c52', '#c49a68', '#dcb682', '#eccf9e'], 0.8, 0.6], mouth: { x: -44, y: 1, w: 17, h: 62, ph: 1.3 },
        build(Q) { const y0 = by, L = { tex: beds, top: 1 };
          // a pile of worn layers: each a flat round slab, the hard ones standing out over the soft
          const pile = (x, y, a, b, h, s, o = {}) => { const R = rng(s * 71 + 9); let z = o.from || -4, i = 0; while (z < h) { const t = 8 + R() * 7, cap = z + t >= h, hard = cap || (i & 1), k = (cap ? 1.14 : hard ? 1.05 : 0.86) - 0.12 * Math.max(0, z / h) + (R() - 0.5) * 0.1; Q.stone(x + (R() - 0.5) * a * 0.2 + (o.lean || 0) * z, y0 + y, z + t * 0.5, a * k, b * k, t * (cap ? 0.62 : 0.86), Object.assign({ m: hard ? 1 : 2, n: 12, k: 0.74, t: (R() - 0.5) * 0.5, s: s * 13 + i, tone: hard ? 0.2 : -0.35 }, L)); z += t; i++; } }; for (const q of Q.list) q.top = 1;
          pile(4, -44, 38, 44, 84, 1, { from: 16 }); pile(-34, -38, 26, 34, 84, 2, { from: 40 }); // (what lies behind)
          pile(-73, -9, 13, 20, 60, 4, { lean: 0.12 }); pile(-13, 6, 17, 22, 66, 5, { lean: -0.06 }); // (the two halves of the split front)
          pile(-62, -26, 14, 20, 74, 6, { lean: 0.1, from: 8 }); pile(-24, -14, 13, 18, 84, 7, { from: 8 });
          for (const [x, y, a, c] of [[-90, -1, 6, 6], [-84, 8, 4, 3.4], [-20, 27, 10, 9], [-3, 40, 14, 15], [-32, 33, 4, 3.5], [-70, -48, 9, 12]]) Q.stone(x, y0 + y, 0, a, a * 1.25, c, Object.assign({ n: 8, k: 0.8, keep: 1, m: 1 }, L));
          // stacks, the tallest at the back
          for (const [x, y, h] of [[-33, -17, 21], [-40, -19, 17], [-30.5, -9, 15], [-37.5, -10.5, 11], [-44.5, -12, 8], [-34, -2.5, 6]]) Q.pillar(x, y0 + y, 0, 3.3, h, { n: 8, m: 3, tex: rims, keep: 1, inn: 1, pass: 1, lit: 0.6 });
          return false; } }), { S, OX, TW, inn } = D, px = (x) => W + x - OX, R = rng(21);
      for (let y = 0; y < H; y++) { let on = 0; for (let x = TW - 40; x < TW; x++) if (S.is(x, y)) on = 1; else if (on || x > TW - 12) S.put(x, y, at(D.M, 0.8), WALL); }
      // ---- the glass: the stroke came down the crest into the cleft; its lips are melted, veins run off through the stone
      const glow = surf(TW, H), put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (S.is(x, y) !== WALL) return; if (c) { S.put(x, y, GLASS[c], WALL); glow.put(x, y, GLASS[Math.min(4, c + 1)], LOOSE); } else S.mix(x, y, GLASS[0], 0.7); };
      let ax = 0, ay = H; for (let y = by - 80; y < by; y++) for (let x = 0; x < px(-24); x++) if (y < ay && S.is(x, y) === HOLE) { ax = x; ay = y; }
      for (let y = ay; y < by - 6; y++) for (let x = 1; x < px(-22); x++) if (S.is(x, y) === WALL && (S.is(x + 1, y) === HOLE || S.is(x - 1, y) === HOLE)) { const u = (y - ay) / (by - ay), left = S.is(x + 1, y) === HOLE; if (vn(y / 5, left ? 3 : 9, 61) > 0.3 + u * 0.5) { put(x, y, 4 - (hsh(x, y, 5) < 0.3 ? 1 : 0)); if (vn(y / 4, left ? 5 : 2, 62) > 0.5 + u * 0.3) put(left ? x - 1 : x + 1, y, 2); } }
      const main = stroke(R, px(-50), by - 117, ax, ay + 1, 3, 5), n1 = main[Math.min(3, main.length - 1)], side = stroke(R, n1[0], n1[1], px(-71), by - 66, 2, 4), low = stroke(R, px(-71), by - 66, px(-77), by - 14, 2, 4), k1 = low[2];
      for (const P of [stroke(R, k1[0], k1[1], px(-64), by - 24, 1, 3), stroke(R, ax + 2, ay + 1, px(-14), by - 43, 1, 4), stroke(R, main[1][0], main[1][1], px(-30), by - 96, 1, 3), side, low, main]) scar(put, P);
      let gx0 = TW, gy0 = H, gx1 = 0, gy1 = 0; glow.each((x, y) => { gx0 = Math.min(gx0, x); gx1 = Math.max(gx1, x + 1); gy0 = Math.min(gy0, y); gy1 = Math.max(gy1, y + 1); }); const [gc, gg] = G.Art.canvas(gx1 - gx0, gy1 - gy0), GX = OX + gx0, GY = gy0; gg.drawImage(glow.bake(null), -gx0, -gy0); // (only as large as the veins are: it is drawn anew each frame)
      return { S, OX, TW, solid: D.solid, live: (ctx, t) => { const q = t * 0.31, f = q - Math.floor(q), a = 0.1 + 0.06 * Math.sin(t * 1.9) + 0.42 * Math.min(1, f * 26) * Math.exp(-f * 8) * (0.7 + 0.3 * Math.cos(f * 58)), op = ctx.globalCompositeOperation, al = ctx.globalAlpha; ctx.globalAlpha = al * a; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(gc, GX, GY); ctx.globalCompositeOperation = op; ctx.globalAlpha = al; }, floor: rockFloor(K, D, { earth: hot ? '#a8744e' : '#c49c6a', wide: 24, bone: [236, 206, 150], claws: [[44, 9, 12], [62, -10, 9]], paint: (g, at0) => { drift(g, at0, D, W, H, 'rgba(212,172,120,0.86)', 'rgba(184,142,96,0.8)'); const R2 = rng(4), dot = (x, y, c) => { const [a, b] = at0(x, y); g.fillStyle = `rgba(${GLASS[c].map(Math.round)},${c ? 0.9 : 0.5})`; g.fillRect(a, b, 1, 1); }, P = stroke(R2, -56, by + 6, -84, by + 23, 2, 3); scar(dot, P); scar(dot, stroke(R2, P[2][0], P[2][1], -66, by + 25, 1, 3)); } }) };
    },
  });
  Object.assign(G.Lairs.kit, { berg, drift }); // (the Fourfist's and the basilisk's dens use them too)
})();
