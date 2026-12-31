// ===== WARCAMP — the hideout of the BASILISK (kit and engine: js/lairs.js, js/lairs_den.js) =====
// Rock that lies in coils, ring on ring, as if something endless had curled up here and turned to stone itself; under the lowest ring a low wide gap, and a gleam of amber in it. Before it stand those who came to look, in grey dust and dry thorns,
// each in the step it was taking when it was seen, some half fallen to pieces. The statues are the game's own creatures, in stone (js/fx.js G.stoneOf), so there is never one here you couldn't meet.
(() => {
  const K0 = G.Lairs && G.Lairs.kit; if (!K0) return;
  const { WALL, LOOSE, HOLE, RGB, mat, at, hsh, vn, rng, clamp } = K0, S0 = Math.sin, C0 = Math.cos;
  let TN = null; const tints = () => TN || (TN = { STN: mat('#9d998c', { dk: '#1a1820', lt: '#fbf6e4' }), MOSS: ['#24401c', '#3c6426', '#5c8a34', '#8cb450'].map(RGB), DRY: ['#33280f', '#57431b', '#7f6428', '#ab8c40'].map(RGB), ICE: ['#7f9cb2', '#a9c4d6', '#d2e6f0', '#f6fcff'].map(RGB) });
  const greens = (ST) => { const t = tints(); return ST === 'snow' || ST === 'ice' ? t.ICE : ST === 'lush' || ST === 'cobble' || ST === 'styx' ? t.MOSS : t.DRY; };

  // somebody it looked at: the creature's own picture in stone, its feet at (x, y). flip: turned to the left; sink: how deep it has sunk into the ground; top: broken off above that height; from: only what is above that (a piece that lies about); arm: [how far out, up to what height] an arm is broken off, piece: only that; turn: lying, a quarter round; dk: darker (further back)
  function statue(S, id, T, dir, pose, x, y, o = {}) { const d = G.UNITS[id], E = G.Eight, { STN } = tints(), L = greens(o.land), sd = o.seed || 3; let f = null; try { f = d && E && E.frame(d.sprite, T, dir, pose); } catch (e) { f = null; } if (!f || !f.c || !f.c.getContext) return false;
    const W = f.c.width, H = f.c.height, D = f.c.getContext('2d').getImageData(0, 0, W, H).data, ax = Math.round(f.ax), ay = Math.round(f.ay), jag = (i) => (vn(i / 3.2, 1, sd) - 0.5) * 7 + (hsh(i >> 1, 2, sd) - 0.5) * 2, P = [];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = (j * W + i) * 4; if (D[q + 3] < 140) continue; const h = ay - j; if (h <= (o.sink || 0)) continue; if (o.top != null && h > o.top + jag(i)) continue; if (o.from != null && h < o.from + jag(i)) continue; if (o.arm && (i - ax > o.arm[0] + jag(j) * 0.4 && h < o.arm[1]) !== !!o.piece) continue; const l = (D[q] * 77 + D[q + 1] * 150 + D[q + 2] * 29) / 65280; let u = (i - ax) * (o.flip ? -1 : 1), v = h - (o.sink || 0); if (o.turn) { const a = u; u = (v - (o.from || 0)) * o.turn; v = a * -o.turn + (o.lift || 0); } P.push([Math.round(x + u), Math.round(y - v), l, i, j, o.top != null && h > o.top + jag(i) - 2]); }
    if (!P.length) return false; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    S.on(x0 - 1, y0 - 1, x1 - x0 + 3, y1 - y0 + 3, (q) => { for (const [X, Y, l, i, j, br] of P) { const g = hsh(i >> 1, j >> 1, sd); let v = -0.4 + Math.pow(l, 0.7) * 9.6 + (g < 0.09 ? -0.5 : g > 0.92 ? 0.5 : 0) + (br ? 1.6 : 0) - (o.dk || 0); q.put(X - x0 + 1, Y - y0 + 1, at(STN, clamp(v, 0, 8)), LOOSE); }
      const src = q.m.slice(), is = (a, b) => a >= 0 && b >= 0 && a < q.w && b < q.h && src[b * q.w + a]; for (let b = 1; b < q.h; b++) for (let a = 0; a < q.w; a++) if (is(a, b) && !is(a, b - 1)) { const m = vn((a + x0) / 5, b / 4, sd + 9) * 1.2 + (b / q.h) * 0.25; if (m < (o.moss == null ? 0.74 : o.moss)) continue; const n = 1 + Math.round(hsh(a, 3, sd) * 3.2); for (let t = 0; t < n; t++) if (is(a, b + t)) q.put(a, b + t, L[clamp(3 - t + (hsh(a, t, sd) < 0.4 ? -1 : 0), 0, 3)], LOOSE); } // (moss, or snow, on all that is open to the sky)
      for (let i = 0; i < (o.cracks == null ? 1 : o.cracks); i++) K0.crack(q, q.w * (0.3 + 0.4 * hsh(i, 1, sd)), q.h * (0.2 + 0.4 * hsh(i, 2, sd)), 6 + hsh(i, 3, sd) * 9, { seed: sd * 5 + i }); }, { cast: o.cast == null ? 3 : o.cast, line: false }); return true; }

  const WK = (w) => ({ walk: w });
  // the coils' own skin: worn scales in rows round the ring, each with its lower edge in shade. T: { c: the middle of the ring at the ground [x, depth], sd: across the way in, a / b: how wide and high the ring lies }
  const scales = (v, q, T) => { const s = ((q.x - T.c[0]) * T.sd[0] + (q.Y - T.c[1]) * T.sd[1]) / T.a, h = q.z / T.b, l = Math.atan2(h, s) * (T.a + T.b) / 2 / 6.4, o = (-(q.x - T.c[0]) * T.sd[1] + (q.Y - T.c[1]) * T.sd[0]) / 4.6 + Math.hypot(s, h) * T.a / 5.5, k = Math.floor(o), f = o - k, u = l + (k & 1) * 0.5, m = Math.floor(u), w = u - m, e = Math.hypot((w - 0.5) * 1.8, f - 0.6), g = hsh(q.wx, q.y, 8); return v + (vn(q.x / 11, q.z / 9, 81) > 0.36 ? (e > 0.74 ? -1.4 : e > 0.52 ? -0.2 : 0.4) + (hsh(m, k, 82) - 0.5) * 0.7 : (vn(q.x / 5, q.z / 4, 83) - 0.5) * 1.8) + (g < 0.05 ? -0.8 : g > 0.965 ? 0.7 : 0); };

  G.Lairs.register('basilisk', {
    calm: { flat: 0.1, sat: 0.92, land: 0.08 },
    solid(K) {
      const { W, H, STYLE, by, SNOWY, rock, rockFloor, drift } = K, COIL = mat({ snow: '#868a8e', ash: '#8a7e6e', cobble: '#7e8290', ice: '#8a9aa4', magma: '#82706a', styx: '#7c7a7e', hell: '#907466', throne: '#826e68' }[STYLE] || '#8a8776', { dk: '#1c1a22', lt: '#f6f0d6', kd: 0.86, kl: 0.52 }), PH = 1.2, MX = -43, MY = 2, sd = [S0(PH), C0(PH)];
      const D = rock(K, { mats: [COIL], dark: ['#4a4238', '#332c2c', '#1e1a20', '#120f16'], mouth: { x: MX, y: MY, w: 27, h: 26, ph: PH },
        build(Q) { const y = by;
          Q.stone(6, y - 54, 0, 36, 50, 74, { n: 11, tone: -0.3 }); Q.stone(-28, y - 40, 0, 32, 36, 52, { n: 9, tone: -0.4 }); Q.stone(10, y - 8, 0, 26, 40, 50, { n: 10, tone: -0.3 }); // (what the rings are sunk in)
          // one long coil, wound round the way in, ring behind ring, each wider than the last
          for (let j = 0; j < 3; j++) { const A = [32, 41, 50][j], B = [29, 43, 57][j], r = [8, 10.5, 12.5][j], n = Math.round((A + B) * 1.57 / (r * 0.92)); for (let i = 0; i <= n; i++) { const f = i / n * 3.3 - 0.08, sag = (vn(i / 4, j, 84) - 0.5) * 5, d = j * 17 + 4 + f / 3.14 * 9 + sag, s = A * C0(f), gone = (j === 1 && Math.abs(f - 2.02) < 0.1) || (j === 2 && Math.abs(f - 1.32) < 0.07); x = MX + s * sd[0] + d * C0(PH), Y = MY + (s * sd[1] - d * S0(PH)) / 2, T = { c: [W + MX + d * C0(PH), (by + MY) * 2 - d * S0(PH)], sd, a: A, b: B }; if (x > 2) continue; const k = r * (gone ? 0.74 : 0.95 + hsh(i, j, 85) * 0.1); Q.stone(x, y + Y, (B + sag * 0.6) * S0(f), k, k * 1.05, k, { n: gone ? 7 : 0, m: 1, tex: scales, ta: T, top: 1, s: i * 7 + j, tone: (hsh(i, j, 3) - 0.5) * 0.25 - j * 0.1 }); } }
          for (const [x, y1, a, c] of [[-20, 30, 9, 9], [-3, 42, 13, 14], [-89, -7, 5, 5], [-60, -66, 7, 8], [-85, 9, 6, 6.1], [-47, 49, 8, 6.2], [-65, 29, 3.4, 2.4], [-61, 27, 2.4, 2], [-31, 30, 4.5, 4]]) Q.stone(x, y + y1, 0, a, a * 1.25, c, { n: 8, k: 0.8, keep: 1 });
          return false; } }), { S, OX, TW } = D, px = (x) => W + x - OX;
      for (let y = 0; y < H; y++) { let on = 0; for (let x = TW - 40; x < TW; x++) if (S.is(x, y)) on = 1; else if (on || x > TW - 12) S.put(x, y, at(D.M, 0.8), WALL); }
      // what shines in there: amber, far back, never quite the same
      for (let j = -26; j < 0; j++) for (let i = -70; i < -16; i++) { const x = px(i), y = by + j; if (S.is(x, y) !== HOLE) continue; const d = Math.hypot((i + 38) / 1.7, j + 11) + ((x & 1) + (y & 1) * 2) % 4 * 0.8; if (d < 4) S.put(x, y, [150, 92, 34], HOLE); else if (d < 7.5) S.mix(x, y, [112, 66, 30], 0.75); else if (d < 12) S.mix(x, y, [84, 50, 30], 0.55); }
      // dry thorns, rooted where the dust has gathered
      S.soft((Z) => { const C = tints().DRY; for (const [x, y, h, sd] of [[-95, 13, 10, 1], [-29, 44, 10, 2], [-61, -52, 9, 3], [-57, -104, 9, 4], [-49, 82, 10, 5], [-72, 17, 7, 6], [-23, -96, 8, 7]]) { const R = rng(sd * 19 + 2); for (let k = 0; k < 5; k++) { let X = px(x) + (k - 2) * 0.8, Y = by + y, a = -1.57 + (k - 2) * 0.42 + (R() - 0.5) * 0.4; const l = h * (0.6 + R() * 0.6), w = (R() - 0.5) * 0.16; for (let i = 0; i < l; i++) { const u = i / l, c = C[u > 0.75 ? 2 : u > 0.3 ? 1 : 0]; Z.put(X, Y, c, LOOSE); if (i % 3 === 2) { const q = (i & 1) ^ (k & 1) ? 1 : -1; Z.put(X + q, Y - 1, C[u > 0.5 ? 3 : 2], LOOSE); if (R() < 0.4) Z.put(X + q * 2, Y - 2, C[3], LOOSE); } X += C0(a); Y += S0(a); a += w; } } } });
      // those who came to look
      const mino = (x, y, o) => statue(S, 'minotaur', 2, 'e', WK(1), px(x), by + y, Object.assign({ arm: [13, 27], seed: 6, land: STYLE }, o)); mino(-86, 11, { sink: 2, cracks: 3 }); mino(-99, 37, { piece: 1, cracks: 0, moss: 2 }); // (its axe lies where the arm broke off)
      statue(S, 'dire_wolves', 2, 'ne', WK(1), px(-49), by + 52, { sink: 1, seed: 9, land: STYLE, cracks: 2 });
      const gx = OX + px(-38), gy = by - 11;
      return { S, OX, TW, solid: D.solid, live: K.pulse(gx, gy, 14, '255,178,70', 0.15, 0.55), floor: rockFloor(K, D, { earth: SNOWY ? '#9a9c9c' : '#8f897a', wide: 28, claws: [], bone: [196, 190, 172], paint: (g, at0) => drift(g, at0, D, W, H, 'rgba(164,158,142,0.72)', 'rgba(132,126,114,0.66)') }) };
    },
  });
})();
