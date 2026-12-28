// ===== WARCAMP — the general cave, where every beast waits that has no hideout of its own (js/lairs.js: the kit, the registry; js/scenery.js calls it for { kind: 'den' }) =====
// (user, 27 Dec: "Update the art on the general cave for beast/tame fights"; before that it was a cliff up the whole right edge with a ragged black hole in it.)
// A heap of great boulders grown together, a heavy slab lying over the gap between them: a low, wide mouth, black inside, two eyes in it. Its earth is trodden bare, gnawed bones lie about, claws were whetted on the
// stone beside the way in. Each land lays its own hand on it: ivy and a birch root, snow and icicles, glowing caps, embers in the joints...
(() => {
  if (!G.Lairs) return;
  const { LOOSE, HOLE, WALL, clamp, rng, RGB, mixc, hsh, vn, mat, at, surf, lay } = G.Lairs.kit, TAU = Math.PI * 2;
  // the stone and what is behind it, land by land: [stone, its dark, its light], the dark inside (rim .. deep), the eyes
  const LAND = {
    lush: { r: ['#807c70', '#1e1a20', '#fff0cc'], in: ['#3a3432', '#292426', '#1b181c', '#110f14'], eye: '#ffb040' },
    snow: { r: ['#7f8896', '#1a1c2c', '#f2f8ff'], in: ['#363c4c', '#262b3a', '#191c2a', '#10111c'], eye: '#ffb040' },
    ash: { r: ['#6a5a50', '#180e10', '#f2d8ba'], in: ['#382a26', '#281c1a', '#1a1112', '#110a0c'], eye: '#ffb040' },
    cobble: { r: ['#646a80', '#151422', '#dfe6ff'], in: ['#2c3044', '#202334', '#151724', '#0d0e18'], eye: '#8affc0' },
    ice: { r: ['#7898b2', '#14203a', '#f4fdff'], in: ['#304a64', '#20344c', '#152238', '#0c1424'], eye: '#ffb040' },
    magma: { r: ['#5e4844', '#150a0e', '#ffcf9e'], in: ['#4a1e14', '#351410', '#220c0d', '#14080a'], eye: '#ffc040' },
    styx: { r: ['#5c5470', '#120e1c', '#d8e8d0'], in: ['#263632', '#1a2628', '#11191e', '#0a0f14'], eye: '#8affc0' },
    hell: { r: ['#6e4038', '#1a080c', '#ffc39a'], in: ['#521a12', '#38110e', '#240b0c', '#150709'], eye: '#ffd040' },
    throne: { r: ['#5c3c3e', '#14070c', '#ffc8a4'], in: ['#46181a', '#300f14', '#1f0a0f', '#12060a'], eye: '#ffd040' },
  };
  // one boulder: an angular outline (its corners from a seed, or o.pts: [x, y] in -1 .. 1), its face broken into flat planes that turn from the light at the upper left to the shade at the lower right; a lit lip where a plane
  // stands over the next, a dark seam under it; grain and a few beds of the rock along its lean (o.a). (cx, cy): its middle; rx, ry: half its size; o.f: how many planes
  function boulder(S, cx, cy, rx, ry, M, o = {}) {
    const sd = o.seed || 1, R = rng(sd * 97 + 13), a = o.a || 0, ca = Math.cos(a), sa = Math.sin(a), pad = 4, w = Math.ceil(rx * 2 + ry * Math.abs(sa) * 2) + pad * 2, h = Math.ceil(ry * 2 + rx * Math.abs(sa) * 2) + pad * 2, x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2), n = o.n || 8;
    const pts = o.pts || Array.from({ length: n }, (_, i) => { const t = (i + (R() - 0.5) * 0.5) / n * TAU, r = 0.82 + R() * 0.25; return [Math.cos(t) * r, Math.sin(t) * r]; }), inside = (u, v) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if ((ay > v) !== (by > v) && u < (bx - ax) * (v - ay) / (by - ay) + ax) c = !c; } return c; };
    const F = o.f || 6, P = Array.from({ length: F }, (_, i) => { const t = (i + R() * 0.7) / F * TAU + 0.5, r = i % 3 === 0 ? 0.24 + R() * 0.2 : 0.55 + R() * 0.3, u = Math.cos(t) * r, v = Math.sin(t) * r; return { u, v, l: -u * 1.5 - v * 2.5 + (R() - 0.5) * 1.1 }; }), asp = rx / ry;
    S.on(x0, y0, w, h, (q) => {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x + 0.5 - w / 2, Y = y + 0.5 - h / 2, u = (X * ca + Y * sa) / rx, v = (-X * sa + Y * ca) / ry; if (!inside(u, v) || (o.foot != null && y + y0 > o.foot)) continue;
        const wu = u + (vn((x + x0) / 7, (y + y0) / 7, sd) - 0.5) * 0.2, wv = v + (vn((x + x0) / 7 + 30, (y + y0) / 7, sd) - 0.5) * 0.2; let A = null, B = null, da = 1e9, db = 1e9; for (const p of P) { const dx = (wu - p.u) * Math.min(1.6, asp), dy = wv - p.v, d = dx * dx + dy * dy; if (d < da) { db = da; B = A; da = d; A = p; } else if (d < db) { db = d; B = p; } }
        const gap = (Math.sqrt(db) - Math.sqrt(da)) * Math.min(rx, ry); let t = 4.1 + A.l * 1.02 + (o.light ? o.light(x + x0, y + y0) : 0) + (vn((x + x0) / 8, (y + y0) / 6, sd + 4) - 0.5) * 1.1; if (B && gap < 1.15) t += A.l > B.l ? 1 : -1.1;
        const bed = (Y - X * 0.12 + (vn((x + x0) / 11, (y + y0) / 11, sd + 7) - 0.5) * 5) / 6.5, fb = bed - Math.floor(bed), hb = hsh(Math.floor(bed), (x + x0) / 9 | 0, sd); if (hb < 0.4) t += fb < 0.16 ? -1.2 : fb < 0.32 ? 0.7 : 0; // (beds of the rock, here and there)
        const gr = hsh(x + x0, y + y0, sd + 2); t += gr < 0.05 ? -0.9 : gr > 0.965 ? 0.8 : 0; q.put(x, y, at(M, t), WALL); }
      if (o.on) o.on(q, x0, y0); if (o.top !== 0) { if (o.style === 'snow' || o.style === 'ice') drift(q, sd); else G.Lairs.kit.landTops(q, o.style, { amt: o.top || 1, seed: sd + 3 }); } }, { cast: o.cast === undefined ? 3 : o.cast }); }
  // snow lying on a stone: thick where it is flat, thin where it falls away, its lower edge soft and blue
  const SNOW = [[255, 255, 255], [238, 246, 253], [206, 222, 238], [160, 184, 212]];
  function drift(q, sd) { const top = new Int16Array(q.w).fill(-1); for (let x = 0; x < q.w; x++) for (let y = 0; y < q.h; y++) if (q.is(x, y)) { top[x] = y; break; } for (let x = 0; x < q.w; x++) { if (top[x] < 0) continue; const a = top[Math.max(0, x - 3)], b = top[Math.min(q.w - 1, x + 3)], sl = a < 0 || b < 0 ? 5 : Math.abs(a - b), n = Math.round(clamp(5.4 - sl * 0.75, 0, 5) * (0.62 + vn(x / 6, 1, sd) * 0.7)); for (let t = 0; t < n; t++) if (q.is(x, top[x] + t)) q.put(x, top[x] + t, SNOW[t === n - 1 ? 3 : t === n - 2 ? 2 : t === 0 ? 0 : 1], q.is(x, top[x] + t)); if (n > 2) q.put(x, top[x] - 1, SNOW[0], WALL); } }
  // three claws drawn down the stone: each a dark cut, its right edge lit
  const claws = (S, x, y, l, dx) => { for (let k = 0; k < 3; k++) for (let s = 0; s < l - (k === 1 ? 0 : 2); s++) { const X = Math.round(x + k * 3 + s * dx), Y = Math.round(y + s + (k === 1 ? -1 : 0)); if (S.is(X, Y) !== WALL) continue; S.tone(X, Y, -0.62); if (S.is(X + 1, Y) === WALL) S.tone(X + 1, Y, 0.3); } };
  const CALM = { flat: 0.26, sat: 0.88, land: 0.1 }, MX = 108; // MX: the middle of the mouth in the sprite

  G.Lairs.register('den', {
    calm: CALM, cw: 178,
    spr(K) {
      const { H, CW, STYLE, by } = K, L = LAND[STYLE] || LAND.lush, M = mat(L.r[0], { dk: L.r[1], lt: L.r[2], kd: 0.84, kl: 0.5 }), S = surf(CW, H), st = STYLE, snow = K.SNOWY, hot = st === 'magma' || st === 'hell' || st === 'throne', B = (cx, cy, rx, ry, o) => boulder(S, cx, by + cy, rx, ry, M, Object.assign({ style: st }, o));
      // ---- the hill at the back: three great stones, the highest in the middle
      const deep = (x) => -0.5 - (x > 150 ? 0.35 : 0); B(168, -30, 24, 34, { seed: 72, f: 7, a: 0.1, light: () => -1 }); B(148, -50, 25, 30, { seed: 5, f: 7, a: 0.12, light: deep }); B(73, -32, 24, 27, { seed: 9, f: 7, a: -0.16, light: deep }); B(94, -64, 21, 20, { seed: 26, f: 6, a: -0.2, light: () => -0.3 }); B(119, -67, 29, 25, { seed: 18, f: 8, a: 0.1, light: () => -0.1 });
      // ---- the mouth: low and wide, its floor running back into the dark
      const In = (x, y) => { const u = (x + 0.5 - MX) / 29, v = (by + 3 - y) / 49; return v >= 0 && Math.pow(Math.abs(u), 2.3) + Math.pow(v, 2.1) < 1; }, hole = surf(CW, H); K.hole(hole, { in: In, box: [MX - 32, by - 50, MX + 32, by + 4], cols: L.in.map(RGB), mat: M, reveal: 0, step: 5 });
      for (let y = by - 9; y <= by + 3; y++) for (let x = MX - 32; x < MX + 32; x++) if (hole.is(x, y)) { const t = (y - by + 9) / 12, wob = (vn(x / 6, y / 3, 3) - 0.5) * 0.5; if (t + wob > 0.3) hole.mix(x, y, at(M, 2.2 + t * 1.4), clamp((t + wob - 0.3) * 0.75, 0, 0.6)); } // (light falls a little way in on the trodden floor)
      S.stamp(hole, 0, 0, { line: false });
      // ---- fangs of rock hanging in it, then the slab over it
      for (const [x, l, w] of [[89, 9, 5], [97, 6, 4], [106, 10, 5], [117, 7, 4], [126, 11, 5]]) S.on(x - w, by - 45, w * 2 + 1, l + 8, (q) => { for (let j = 0; j < l + 5; j++) { const hw = w / 2 * (1 - j / (l + 5)); for (let i = Math.floor(-hw); i <= hw; i++) q.put(w + i, 2 + j, snow && j > 4 ? mixc([214, 238, 252], [140, 184, 216], j / (l + 5)) : at(M, 2.9 - i * 0.7 - (j < 4 ? 1.4 : 0)), LOOSE); } }, { cast: 0 });
      B(109, -46, 45, 13.5, { seed: 23, f: 9, a: -0.07, cast: 5, pts: [[-1, 0.1], [-0.9, -0.5], [-0.5, -0.86], [0.06, -0.98], [0.56, -0.8], [0.94, -0.42], [1, 0.2], [0.8, 0.74], [0.36, 0.9], [0.02, 0.66], [-0.34, 0.92], [-0.8, 0.72]], light: (x, y) => (y > by - 40 ? -0.7 : 0.3) });
      // ---- the two that carry it, and what broke off
      B(76, -15, 14.5, 22, { seed: 31, f: 7, a: 0.1, foot: by + 5, on: (q, x0, y0) => { claws(q, 72 - x0, by - 22 - y0, 12, 0.35); } }); B(141, -14, 16, 22, { seed: 38, f: 7, a: -0.08, foot: by + 6, light: () => -0.3 });
      B(58, 0, 10.5, 9, { seed: 44, f: 5, foot: by + 7, cast: 3 }); B(156, 0, 12, 10, { seed: 52, f: 5, foot: by + 9, light: () => -0.2 }); B(172, 4, 9, 7, { seed: 57, f: 5, foot: by + 10, light: () => -0.4 }); B(45, 5, 5.5, 4.5, { seed: 61, f: 4, n: 7, foot: by + 8, cast: 2 }); B(129, 6, 5, 4, { seed: 66, f: 4, n: 7, cast: 2 });
      // ---- the land's own hand on it
      const under = (x, d = 0) => { for (let y = by - 46; y < by; y++) if (S.is(x, y) === HOLE) return y + d; return by; };
      if (st === 'lush' || st === 'styx') { const C = (st === 'lush' ? ['#24481c', '#3a7a2a', '#62a83c', '#8ccb56'] : ['#1e3024', '#35523a', '#527a4c', '#7aa262']).map(RGB), R = rng(8); // ivy: strands over the slab and down in front of the dark, leaf by leaf
        S.soft((Z) => { for (const [x, y, l] of [[72, -52, 22], [79, -56, 30], [86, -57, 17], [99, -59, 13], [122, -58, 15], [131, -55, 27], [138, -52, 19], [150, -44, 26]]) { let X = x; for (let s = 0; s < l; s++) { const Y = by + y + s; Z.put(X, Y, C[0], LOOSE); if (s % 3 !== 2) { const d = s % 2 ? 1 : -1; Z.put(X + d, Y, C[1 + ((s * 7 + x) % 3 === 0 ? 1 : 0)], LOOSE); if (hsh(x, s, 4) < 0.45) Z.put(X + d, Y - 1, C[hsh(x, s, 5) < 0.4 ? 3 : 2], LOOSE); } if (R() < 0.2) X += R() < 0.5 ? -1 : 1; } } }); }
      if (snow) S.soft((Z) => { for (const x of [68, 73, 84, 92, 101, 111, 121, 131, 139, 146]) { const y0 = under(x); if (y0 >= by - 14) continue; const l = 3 + hsh(x, 1, 6) * 6; for (let s = 0; s < l; s++) { Z.put(x, y0 + s, s > l * 0.6 ? [150, 196, 226] : [226, 244, 255], LOOSE); if (s < l * 0.4) Z.put(x + 1, y0 + s, [170, 208, 234], LOOSE); } } });
      if (hot || st === 'ash') { const C = [RGB('#7a1c0c'), RGB(st === 'ash' ? '#c4521c' : '#f0601a'), RGB(st === 'ash' ? '#e8883a' : '#ffb648')], R = rng(12); // fire in its joints
        for (const [x, y, l, d] of [[97, -74, 13, 0.5], [128, -70, 15, -0.4], [66, -40, 12, 0.3], [156, -56, 16, -0.2], [84, -10, 10, -0.2], [146, -20, 12, 0.3], [116, -52, 7, 0.4]]) { if (st === 'ash' && hsh(x, y, 2) < 0.4) continue; let X = x; for (let s = 0; s < l; s++) { const Y = by + y + s; if (S.is(Math.round(X), Y) === WALL) { S.put(Math.round(X), Y, C[s > l * 0.25 && s < l * 0.7 ? 2 : 1], WALL); if (S.is(Math.round(X) + 1, Y) === WALL) S.mix(Math.round(X) + 1, Y, C[0], 0.6); if (S.is(Math.round(X) - 1, Y) === WALL) S.mix(Math.round(X) - 1, Y, C[0], 0.5); } X += d + (R() - 0.5) * 1.6; } } }
      if (st === 'cobble') { const cap = (x, y, r, h, c) => { const Q = mat(c, { dk: '#120c26', lt: '#ffffff', kl: 0.8 }); S.on(x - r - 2, by + y - h - r - 2, r * 2 + 5, h + r + 5, (q) => { const cx = r + 2, cy = r + 2; for (let j = 0; j < h; j++) for (let i = -1; i <= (r > 3 ? 1 : 0); i++) q.put(cx + i, cy + j, [206 - (i > 0 ? 70 : 0), 214 - (i > 0 ? 70 : 0), 226 - (i > 0 ? 60 : 0)], LOOSE); q.ell(cx + 0.5, cy + 0.5, r + 0.6, r * 0.72, (X, Y) => (Y > cy ? null : at(Q, 5.4 - (X - cx) * 0.5 - (Y - cy + r) * 0.3))); }, { cast: 1 }); }; cap(63, -6, 5, 9, '#3cc0c8'); cap(70, 2, 3, 5, '#3cc0c8'); cap(148, -8, 4, 7, '#a46ae8'); cap(155, -4, 3, 5, '#a46ae8'); }
      // ---- what it dragged home
      K.bone(S, 84, by + 9, 94, by + 6); K.bone(S, 119, by + 8, 127, by + 11); K.bone(S, 64, by + 11, 70, by + 9); K.skull(S, 91, by + 8, 0); K.landFoot(S, st, { x0: 40, x1: 74, y: () => by + 10, n: 3, seed: 6 });
      K.data.eye = L.eye; K.data.hot = hot; return S;
    },
    back(K) {
      const { by, STYLE, X0 } = K, L = LAND[STYLE] || LAND.lush, E = RGB(K.E.dirt || '#6a5038'), BONE = [214, 204, 180];
      return K.ground(K, (P, x0, g) => { const ox = X0 - x0; // the earth before it trodden bare: an oval worn ragged at its rim, claw furrows in it, scraps
        for (let y = -8; y < 26; y++) for (let x = 18; x < K.CW; x++) { const u = (x - 104) / 78, v = (y - 7) / 17, d = 1 - Math.hypot(u, v) + (vn(x / 7, y / 3.5, 26) - 0.5) * 0.42; if (d < 0.04 || (d < 0.16 && hsh(x, y, 4) > 0.45)) continue; const t = (vn(x / 10, y / 3.5, 8) - 0.5) * 34 - 14 + (hsh(x, y, 6) < 0.06 ? 16 : 0), a = Math.min(0.8, 0.35 + d * 1.4); g.globalAlpha = a; g.fillStyle = `rgb(${clamp(E[0] + t, 0, 255) | 0},${clamp(E[1] + t, 0, 255) | 0},${clamp(E[2] + t, 0, 255) | 0})`; g.fillRect(ox + x, by + y, 1, 1); }
        for (const [x, y, l] of [[52, 12, 11], [84, 16, 13], [118, 17, 10]]) for (let k = 0; k < 3; k++) for (let s = 0; s < l - (k & 1 ? 0 : 2); s++) { g.globalAlpha = 0.42; g.fillStyle = '#120a0c'; g.fillRect(Math.round(ox + x - s), Math.round(by + y + k * 2 + s * 0.22), 1, 1); }
        for (const [x, y, w] of [[38, 9, 3], [44, 15, 2], [66, 18, 4], [73, 11, 2], [96, 20, 3], [110, 13, 2], [134, 17, 3], [30, 13, 2]]) { g.globalAlpha = 0.85; g.fillStyle = `rgb(${BONE})`; g.fillRect(ox + x, by + y, w, 1); g.globalAlpha = 0.4; g.fillStyle = '#120a0c'; g.fillRect(ox + x, by + y + 1, w, 1); } g.globalAlpha = 1; });
    },
    // two eyes in the dark that blink and look about now and then; where fire runs in the stone, a dull glow breathes in there with them
    live(K) { const { X0, by } = K, col = K.data.eye, x = Math.round(X0 + MX), y = by - 17, glow = K.data.hot ? K.pulse(x, by - 8, 20, '255,110,40', 0.12, 0.5) : null; return (ctx, t) => { if (glow) glow(ctx, t); const p = (t * 0.23) % 1; if (p > 0.86 || (p > 0.4 && p < 0.425)) return; const dx = p < 0.3 ? 0 : p < 0.62 ? -2 : 1; ctx.fillStyle = col; for (const s of [-1, 1]) { const ex = x + dx + (s < 0 ? -6 : 3); ctx.globalAlpha = 0.22; ctx.fillRect(ex - 1, y - 1, 5, 4); ctx.globalAlpha = 0.9; ctx.fillRect(ex, y, 3, 1); ctx.fillRect(s < 0 ? ex + 1 : ex, y + 1, 2, 1); } ctx.globalAlpha = 1; }; },
  });
})();
