// js/pixframe.js : card borders drawn in true pixels (one cell = a whole number of screen pixels), each rarity its own stuff:
// lashed sticks, mossy stone, riveted copper, silver grown over with crystals, gold held by claws, platinum with horns and
// rubies; red gold for the greater relics.
//   G.CARD_FRAME: 'smooth' (the shaded, carved frames of js/cards.js, the default) or 'pixel' (these); G.setCardFrame(id) changes and remembers it
// G.pixFrame(rarity, rar, w, h, kind, opt, K, b) -> the same record buildFrame gives: { cv, b, R, gems, pad, K, sil, mat, holes, S, dim }, and above, below: how far it reaches past the card's box (logical px)
(() => {
  const G = window.G;
  G.CARD_FRAMES = [['smooth', 'Smooth'], ['pixel', 'Pixel']]; const KEY = 'warcamp_card_border';
  G.CARD_FRAME = 'smooth'; try { if (localStorage.getItem(KEY) === 'pixel') G.CARD_FRAME = 'pixel'; } catch (e) { /* no storage */ }
  G.setCardFrame = (id) => { G.CARD_FRAME = id === 'pixel' ? 'pixel' : 'smooth'; try { localStorage.setItem(KEY, G.CARD_FRAME); } catch (e) { /* no storage */ } if (G._clearFrames) G._clearFrames(); };

  const HX = new Map(), rgb = (h) => { let v = HX.get(h); if (!v) { v = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), h.length > 7 ? parseInt(h.slice(7, 9), 16) : 255]; HX.set(h, v); } return v; };
  const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return hex(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k); };
  const OUT = '#0c0709';
  // seven tones of each material, dark to light: 0 outline … 6 glint. Hand-set: few, well apart, a little warmer in the light
  const RAMP = {
    common:    [OUT, '#2e1809', '#54301a', '#7d4c28', '#a4703e', '#c99559', '#ecc58a'],
    uncommon:  [OUT, '#2c2f38', '#4b505c', '#717784', '#979daa', '#bfc5cf', '#eaeef4'],
    rare:      [OUT, '#401107', '#7c2811', '#b54a20', '#df7443', '#f7a679', '#ffdfc6'], // (redder than the common wood: user, 26 Dec, "Make all rares look a bit more copper colored")
    epic:      [OUT, '#2a3048', '#525d7c', '#8290ae', '#b2bfd6', '#dde5f2', '#ffffff'],
    legendary: [OUT, '#4a2903', '#87560a', '#bf860f', '#e8b52a', '#ffdf62', '#fff8c4'],
    mythic:    [OUT, '#343d5e', '#6a7597', '#9daac8', '#cdd7ea', '#eef2fb', '#ffffff'],
    greater:   [OUT, '#40070c', '#7e1a14', '#bc3c1c', '#ec6c2c', '#ffa552', '#ffe3a8'],
  };

  // a picture painted small, brought down to a few flat colours (pal: [[hex, how eagerly it is taken], ...]) with a fine weave where two of them meet, like hand-set pixels
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  G.pixSnap = (cv, pal, weave = 10) => { const x = cv.getContext('2d'), im = x.getImageData(0, 0, cv.width, cv.height), D = im.data, Q = pal.map((h) => rgb(h)); for (let i = 0; i < D.length; i += 4) { if (D[i + 3] < 128) { D[i + 3] = 0; continue; } const px = (i >> 2) % cv.width, py = ((i >> 2) / cv.width) | 0, j = ((BAY[(py & 3) * 4 + (px & 3)] - 7.5) / 7.5) * weave; let b = null, bd = 1e9; for (const q of Q) { const a = D[i] + j - q[0], c = D[i + 1] + j - q[1], e = D[i + 2] + j - q[2], v = a * a * 0.8 + c * c * 1.2 + e * e; if (v < bd) { bd = v; b = q; } } D[i] = b[0]; D[i + 1] = b[1]; D[i + 2] = b[2]; D[i + 3] = 255; } x.putImageData(im, 0, 0); return cv; };
  G.pixFrame = (rarity, RR, w, h, kind, opt, K, b) => {
    const idx = RR.idx, T = RAMP[rarity] || RAMP.common, gemCol = opt.gem || RR.color, gemsOn = opt.gem !== false, plain = !!opt.plain, big = b >= 7;
    // (user, 31 Dec: "Try to slightly slim down the pixel card borders, as they are beefy and overlap": they stood out 2.2 to 3 px all round their card, 6.8 to 8 cells thick, so that two cards side by side lay on each other's borders)
    const ext = big ? 2 : b < 3 ? 1.1 : 1.3, want = big ? 7 : 5.8, d = Math.max(1, Math.round((b + ext) * K / want)); // device pixels to a cell
    // how many cells wide: the inner edge falls on the opening's edge, or up to half a cell over the picture, never short of it
    const fitN = (len, th) => { let best = null; for (let n = Math.floor((len + ext * 2.6) * K / d) + 1; n > 8; n--) { const o = Math.floor((len * K - n * d) / 2), need = Math.max(b * K - o, o + n * d - (len - b) * K) / d, t0 = Math.ceil(need - 0.02), t = th || t0; if (t0 > t) continue; const over = t - need; if (o < -(ext * 1.4) * K) continue; if (!best || over < best.over - 0.01) best = { n, o, t, over }; if (best && best.n - n > 3) break; } return best || { n: Math.round(len * K / d), o: 0, t: th || Math.ceil(b * K / d), over: 0 }; };
    const FX = fitN(w, 0), t = FX.t, FY = fitN(h, t), NX = FX.n, NY = FY.n, MG = Math.max(9, Math.ceil(t * 1.1)); // (MG: room round the box for horns, crowns, glow)
    const pad = Math.ceil((MG * d - Math.min(FX.o, FY.o)) / K) + 1;
    const W = NX + MG * 2, H = NY + MG * 2, buf = new Uint8ClampedArray(W * H * 4), own = new Uint8Array(W * H); // own: cells of the frame itself (not its glow or shadow)
    const P = (x, y, col, o2 = 1) => { x = Math.round(x) + MG; y = Math.round(y) + MG; if (x < 0 || y < 0 || x >= W || y >= H || !col) return; const i = (y * W + x) * 4, q = rgb(col); buf[i] = q[0]; buf[i + 1] = q[1]; buf[i + 2] = q[2]; buf[i + 3] = q[3]; own[y * W + x] = o2; };
    const at = (x, y) => own[(y + MG) * W + x + MG];
    const seedR = (() => { let s = (idx + 1) * 7919 + NX * 31 + NY * 17; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
    const cxs = (NX - 1) / 2, cys = (NY - 1) / 2, my0 = idx >= 3 && gemsOn ? Math.round(cys * 0.86) : cys; // (my0: how far down the sides their middle piece sits)
    // the outer edge isn't straight: it stands a cell proud at the corners and round the middle of each side, and swoops in between. How many cells in (+) it starts, p cells along side s
    const off = (s, p) => { const N = s % 2 ? NY : NX, dc = Math.min(p, N - 1 - p), dm = Math.abs(p - (s % 2 ? my0 : cxs)); return dc < t * 1.25 || dm < t * 0.75 ? -1 : dc < t * 2.1 || dm < t * 1.4 ? 0 : big && dc > t * 3 && dm > t * 2.2 ? 2 : 1; };
    // every cell of the band: fn(i cells in from its edge, a cells along from the side's middle, side, lit: on the two sides that face the light, n: how many cells it holds between its two outlines there)
    const band = (fn) => { for (let y = -1; y <= NY; y++) for (let x = -1; x <= NX; x++) { const l = x, r = NX - 1 - x, u = y, v = NY - 1 - y, m = Math.min(l, r, u, v); if (m >= t) { x = NX - 1 - t; continue; }
      const hz = Math.min(u, v) <= Math.min(l, r), side = hz ? (u <= v ? 0 : 2) : l <= r ? 3 : 1, e = off(side, Math.max(0, hz ? x : y)), i = m - e; if (i < 0) continue; const a = Math.floor(Math.abs(hz ? x - cxs : y - cys)), n = t - e - 2, q = i === 0 || i === n + 1 ? 0 : fn(i - 1, a, side, side === 0 || side === 3, n); P(x, y, typeof q === 'number' ? T[q] : q); } };
    const spr = (rows, x0, y0, fx, fy, map) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const ch = r[i]; if (ch === '.' || ch === ' ') continue; const c = map && map[ch] !== undefined ? map[ch] : T[+ch]; if (c) P(x0 + (fx ? -i : i), y0 + (fy ? -j : j), c); } });
    const corners = (fn) => { for (const [x, y, fx, fy] of [[-1, -1, 0, 0], [NX, -1, 1, 0], [-1, NY, 0, 1], [NX, NY, 1, 1]]) fn(x, y, fx, fy); };
    const gems = [], GS = [mix(gemCol, '#000000', 0.62), mix(gemCol, '#000000', 0.32), gemCol, mix(gemCol, '#ffffff', 0.38), mix(gemCol, '#ffffff', 0.75)];
    // a cut gem, r cells from its middle to its tip, in a setting of the frame's own metal
    const sw = Math.min(w, h * 0.73), sb = sw < 54 ? 3 : sw < 70 ? 4 : Math.round(sw * 0.08), cell = d / K, GR = Math.max(2, Math.round(Math.max(2.6, sb * [0.82, 0.92, 1.02, 1.08, 1.18, 1.3][idx]) / cell - 0.35)), GSd = Math.max(1, Math.round(sb * [0, 0, 0, 0.68, 0.72, 0.8][idx] / cell - 0.3)), GB = Math.max(1, Math.round(sb * [0, 0, 0.42, 0.45, 0.5, 0.55][idx] / cell - 0.2)); // (the head's, the sides', the foot's: cells from middle to tip, as large as on the smooth frames)
    const gem = (x, y, r, set = true, col) => { const Q = col ? [mix(col, '#000000', 0.62), mix(col, '#000000', 0.32), col, mix(col, '#ffffff', 0.38), mix(col, '#ffffff', 0.75)] : GS, R = r + (set ? 1 : 0) + 1;
      x = Math.round(x * 2) / 2; const hx = x % 1 !== 0; // (an even number of cells wide: the gem is two cells broad at its tip)
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R + (hx ? 1 : 0); i++) { const di = hx ? Math.abs(i - 0.5) - 0.5 : Math.abs(i), m = Math.round((r > 2 ? di * 1.28 : di) + Math.abs(j) - 0.1); if (m > R) continue; const X = (hx ? x - 0.5 : x) + i, left = hx ? i <= 0 : i < 0;
        let c; if (m === R) c = OUT; else if (set && m === R - 1) c = j < 0 || (j === 0 && left) ? T[left ? 6 : 5] : T[left ? 3 : 2];
        else { const k = m / Math.max(1, r); c = k > 0.99 && r > 1 ? (j < 0 ? (left ? Q[3] : Q[2]) : left ? Q[1] : Q[0]) : j < 0 || (j === 0 && left) ? (left || (i === 0 && !hx) ? Q[4] : Q[3]) : left ? Q[2] : Q[1]; if (r > 1 && m === 0 && !hx) c = Q[3]; }
        P(X, y + j, c); }
      if (r >= 2) { const X = (hx ? x - 0.5 : x) - (r > 3 ? 2 : 1), Y = y - (r > 3 ? 2 : 1); P(X, Y, '#ffffff'); if (r > 3) { P(X + 1, Y - 1, '#ffffff'); P(X + (hx ? 4 : 3), Y + 4, Q[4]); } }
      gems.push({ x: (FX.o + (x + 0.5) * d) / K, y: (FY.o + (y + 0.5) * d) / K, r: (r + 0.5) * d / K }); };
    const stud = (x, y, s = 2) => { for (let j = -1; j <= s; j++) for (let i = -1; i <= s; i++) { const e = (i < 0 || i >= s ? 1 : 0) + (j < 0 || j >= s ? 1 : 0); if (e === 2) continue; P(x + i, y + j, e ? T[1] : i + j === 0 ? T[6] : i + j === 2 * s - 2 ? T[3] : T[5]); } };

    // ---------- the band ----------
    const bev = (j, lit, n, m = 4) => (j === 0 ? (lit ? 5 : 2) : j === n - 1 ? (lit ? 2 : 5) : lit ? m : m - 1);
    {
      if (idx === 0) { // rough sticks, lashed together with cord where they cross
        const wob = (a, s) => ((a * 7 + s * 13) % 23 === 0 ? 1 : 0);
        band((j, a, s, lit, n) => { const g = Math.floor((a + j * 5 + s * 3) / 6) + j * 3 + s, k = (g * 7) % 5; if (wob(a, s) && j === 1) return 1; return j === 0 ? (lit ? 5 : 3) : j === n - 1 ? 2 : k === 0 ? 2 : k === 3 ? 5 : lit ? 4 : 3; }); // (grain: long streaks along the stick)
        const ov = 1, tc = t + 1; corners((x, y, fx, fy) => { const X = (i) => x + (fx ? -i : i), Y = (j) => y + (fy ? -j : j); // the ends stick out past each other
          for (let j = 0; j < tc; j++) { for (let i = -ov; i < 0; i++) P(X(i), Y(j), T[j === 0 || j === tc - 1 || i === -ov ? 0 : (fy ? tc - 1 - j : j) === 1 ? 6 : 4]); }
          for (let i = 0; i < tc; i++) for (let j = -ov; j < 0; j++) P(X(i), Y(j), T[i === 0 || i === tc - 1 || j === -ov ? 0 : (fx ? tc - 1 - i : i) === 1 ? 5 : 3]);
          const C = ['#6b4a22', '#e0c48a', '#b08a50']; for (let j = 1; j < tc - 1; j++) for (let i = 1; i < tc - 1; i++) { const m = (i - j + 60) % 4, m2 = (i + j) % 4, c = m === 0 ? C[1] : m2 === 0 ? C[2] : m === 1 ? C[0] : null; if (c) P(X(i), Y(j), c); } });
      } else if (idx === 1) { // dressed stones with moss in the joints
        const len = 9 + (t > 7 ? 3 : 0); band((j, a, s, lit, n) => { const o = s === 0 || s === 2 ? 4 : 1, k = Math.floor((a + o) / len), e = (a + o) % len, sh = (k * 5 + s * 3) % 3; if (e === 0) return 1; const m = [3, 4, 4][sh]; return j === 0 ? (lit ? 6 : m) : j === n - 1 ? 2 : e === 1 ? m + 1 : e === len - 1 ? m - 1 : (a * 13 + j * 7 + s * 5) % 17 === 0 ? m - 1 : m; });
        corners((x, y, fx, fy) => { for (let j = -1; j <= t; j++) for (let i = -1; i <= t; i++) { const X = x + (fx ? -i : i), Y = y + (fy ? -j : j), e = i === -1 || j === -1 || i === t || j === t; if (e && (i === -1 || i === t) && (j === -1 || j === t)) continue; const li = fx ? t - 1 - i : i, lj = fy ? t - 1 - j : j; P(X, Y, T[e ? 0 : lj === 0 || li === 0 ? 6 : li === t - 1 || lj === t - 1 ? 2 : (i * 5 + j * 3) % 11 === 0 ? 3 : 4]); } });
        const moss = ['#2f5420', '#4f8a30', '#86c04a']; for (let q = 0; q < 11; q++) { const s = Math.floor(seedR() * 4), a = Math.floor(seedR() * (s % 2 ? NY : NX)), L = 3 + Math.floor(seedR() * 4); for (let e = 0; e < L; e++) { const dp = 1 + (e === 0 || e === L - 1 ? 0 : 1 + (seedR() < 0.4 ? 1 : 0)); for (let j = 0; j < dp; j++) { const i = 1 + j, X = s === 0 || s === 2 ? a + e : s === 3 ? i : NX - 1 - i, Y = s === 0 ? i : s === 2 ? NY - 1 - i : a + e; if (X >= 0 && Y >= 0 && X < NX && Y < NY && at(X, Y)) P(X, Y, moss[j === 0 ? 2 : j === dp - 1 ? 0 : 1]); } } }
      } else if (idx === 2) { // copper plates under rivets, green where the rain got in
        const len = 13; band((j, a, s, lit, n) => { const e = (a + 6) % len; if (e === 0) return 1; if (e === 1) return j === 0 ? 6 : 5; const v = (a * 11 + s * 17 + j * 3) % 29; return j === 0 ? (lit ? 6 : 3) : j === n - 1 ? (lit ? 2 : 4) : v === 0 ? '#3f9c86' : v === 1 ? '#2b7466' : lit ? 4 : 3; });
        for (const s of [0, 1, 2, 3]) { const L = Math.floor(s % 2 ? cys : cxs), m = Math.floor((t - 2) / 2); for (let a = 13; a < L - t - 2; a += len) for (const g of [-1, 1]) { const c = (s % 2 ? cys : cxs) + g * (a + 0.5) - 0.5; const h = m + (off(s, Math.round(c)) > 0 ? 1 : 0); if (s % 2) stud(s === 3 ? h : NX - 2 - h, c, 2); else stud(c, s === 0 ? h : NY - 2 - h, 2); } }
        corners((x, y, fx, fy) => { const L = t + 6; for (let j = -1; j <= L; j++) for (let i = -1; i <= L; i++) { if (i > t && j > t) continue; const inA = i <= t && j <= t || (j <= t - 1 && i <= L - Math.abs(j - (t >> 1)) && i > t) || (i <= t - 1 && j <= L - Math.abs(i - (t >> 1)) && j > t); if (!inA || (i === -1 && j === -1)) continue; const e = i === -1 || j === -1 || (j <= t - 1 && i > t && i === L - Math.abs(j - (t >> 1))) || (i <= t - 1 && j > t && j === L - Math.abs(i - (t >> 1))) || (i > t - 2 && j === t - 1) || (j > t - 2 && i === t - 1); const li = fx ? -i : i, lj = fy ? -j : j; P(x + (fx ? -i : i), y + (fy ? -j : j), T[e ? 0 : i === 0 || j === 0 ? (li + lj < (fx || fy ? -t : 99) ? 4 : 6) : i + j > L ? 3 : 5]); }
          const m = (t - 2) >> 1; stud(fx ? x - m - 1 : x + m, fy ? y - m - 1 : y + m, 2); });
      } else if (idx === 3) { // silver grown over with crystals of the rarity's colour: cut stones set along the sides between clasps, clusters at the corners, fans at the sides, the head and the foot
        const z = Math.max(0.8, t / 7), per = 20; band( // (a little less of it all since 25 Dec, the user's wish: a stone every 20 cells instead of 14, shorter crystals, one fewer to a corner's either side, a fainter glow)
          (j, a, s, lit, n) => { const e = a % per, c = Math.abs(e - per / 2), m = Math.abs(j - (n - 1) / 2); if (j === 0 || j === n - 1 || n < 3) return bev(j, lit, n);
          if (c <= 3 && m + c * 0.5 <= n / 2 - 0.5) return m < 0.6 ? (c === 0 ? GS[4] : c <= 1 ? GS[3] : GS[2]) : (j < (n - 1) / 2) === lit ? GS[2] : GS[1]; if (c <= 4) return c === 4 ? 6 : 1; if (c === 5) return 2; return m < 0.6 ? (c === 10 ? 6 : 5) : lit ? 3 : 2; });
        // a crystal: from a to e (cells), w across; put(i, j, colour) places a cell, flip: its light side is on the other hand
        const crystals = (all, k, R, put, flip) => { for (const [a, e, w] of all) { const dx = e[0] - a[0], dy = e[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, hw = (s) => (s < -0.4 || s > L ? -1 : Math.min(w / 2, (L - s) * 0.62)), hit = (i, j) => { const X = i / k - a[0], Y = j / k - a[1], s = X * ux + Y * uy, v = -X * uy + Y * ux; return Math.abs(v) <= hw(s) ? [s, v] : null; }, O = -Math.ceil(R * k), E = Math.ceil(R * k);
          for (let j = O; j <= E; j++) for (let i = O; i <= E; i++) if (!hit(i, j) && (hit(i - 1, j) || hit(i + 1, j) || hit(i, j - 1) || hit(i, j + 1))) put(i, j, OUT);
          for (let j = O; j <= E; j++) for (let i = O; i <= E; i++) { const q = hit(i, j); if (q) { const f = q[1] * (ux * flip + 0.01 >= 0 ? 1 : -1) / (w / 2); put(i, j, q[0] > L - 1.6 * k ? GS[4] : f < -0.3 ? GS[3] : f < 0.35 ? GS[2] : q[0] < L * 0.3 ? GS[0] : GS[1]); } } } };
        // round each corner: a great one pointing out of it, others lying along both sides, each shorter than the last
        const SH = [[[5.2, 2.6], [14.2, 3], 3.1], [[4.4, 2.2], [9.4, -1.2], 2.9]], all = SH.flatMap(([a, e, w]) => [[a, e, w], [[a[1], a[0]], [e[1], e[0]], w]]).concat([[[6, 6], [-1.6, -1.6], 4.6]]);
        corners((x, y, fx, fy) => crystals(all, z, 17, (i, j, c) => P(x + (fx ? -i : i), y + (fy ? -j : j), c), fy ? -1 : 1));
        // fans: out of the sides (half way down the picture), and to either hand of the head's gem and the foot's (along: which way the fan spreads, out: which way it points)
        const fan = (x, y, sd, top, L = 1) => { for (const g of [-1, 1]) crystals([[[0, 0], [7.4 * L, 0.4], 2.7], [[0, 0], [5.4 * L, -2.7 * L], 2.6]], z, 10 * Math.max(1, L), (i, j, c) => (sd ? P(x + (top ? -1 : 1) * -j, y + g * i, c) : P(x + g * i, y + (top ? j : -j), c)), top ? 1 : -1); crystals([[[0, 0.8], [0, -3.7 * L], 2.9]], z, 6 * Math.max(1, L), (i, j, c) => (sd ? P(x + (top ? 1 : -1) * j, y + i, c) : P(x + i, y + (top ? j : -j), c)), 1); }, mid = (t - 1) / 2;
        const fl = (r) => (r + 3.4) / 5 / Math.min(1, z); if (gemsOn) { const y = my0; fan(mid, y, 1, true, fl(GSd)); fan(NX - 1 - mid, y, 1, false, fl(GSd)); } fan(cxs, mid, 0, true, fl(gemsOn ? GR : 1)); fan(cxs, NY - 1 - mid, 0, false, fl(gemsOn ? GB : 1));
      } else if (idx === 4) { // gold, held at the corners by claws; scales along the sides
        band((j, a, s, lit, n) => { if (j === 0) return lit ? 6 : 3; if (j === n - 1) return lit ? 2 : 5; const e = (a + (j % 2 ? 0 : 2)) % 4; return e === 0 ? (lit ? 2 : 1) : e === 1 ? 5 : lit ? 4 : 3; });
        // at each corner a knob with a claw along either side: it leaves the knob at the outer edge, crosses the band as it thins, and closes on the inner edge; the scales show beside it
        const La = t * 2.3 + 1, arm = (i, j) => { if (i < 0 || i > La) return null; const u = i / La, e = u * u * (3 - 2 * u), v = (j - (0.3 * t + 0.46 * t * e)) / (0.4 * t * (1 - u) + 0.45); return Math.abs(v) <= 1 ? v : null; }, kr = 0.46 * t, knob = (i, j) => { const q = Math.hypot(i - kr + 0.2, j - kr + 0.2) / (kr + 0.35); return q <= 1 ? (i + j - 2 * kr) / (1.6 * kr) : null; };
        const E = Math.ceil(La) + 1; corners((x, y, fx, fy) => { const at2 = (i, j) => { const k = knob(i, j); if (k != null) return k; const a = arm(i, j), b = arm(j, i); return a != null ? a : b; };
          for (let j = -1; j <= E; j++) for (let i = -1; i <= E; i++) { const X = x + (fx ? -i : i), Y = y + (fy ? -j : j), v = at2(i, j); if (v == null) { if (at2(i - 1, j) != null || at2(i + 1, j) != null || at2(i, j - 1) != null || at2(i, j + 1) != null) P(X, Y, OUT); continue; }
            P(X, Y, T[v < -0.45 ? 6 : v < 0.05 ? 5 : v < 0.55 ? 4 : 3]); } const c = Math.max(1, Math.round(kr * 0.6)); P(x + (fx ? -c : c), y + (fy ? -c : c), '#ffffff'); });
      } else { // platinum with horns, rubies between the beads
        band((j, a, s, lit, n) => { const e = a % 12; if (n >= 3 && j > 0 && j < n - 1) { const m = Math.abs(j - (n - 1) / 2) <= 0.5; if (e >= 5 && e <= 7 && m) return e === 6 ? '#ff5a78' : '#b0142e'; if ((e === 4 || e === 8) && Math.abs(j - (n - 1) / 2) <= 1) return 1; } return bev(j, lit, n, 5); });
        const Hn = ['...00........', '..0550.......', '.05540.......', '.0540........', '0550.........', '0540...00....', '0544000440...', '05554444430..', '.0554433330..', '.00433223300.', '..0332..0330.', '..0320...030.', '...00.....0..'];
        corners((x, y, fx, fy) => { if (!fy) spr(Hn, x + (fx ? 2 : -2), y - 5, fx, 0, { 5: '#fff4dc', 4: '#dcc69c', 3: '#a08558', 2: '#64502f', 0: OUT }); else spr(['..000.....', '.06650....', '0655440...', '0654334000', '0543223440', '.044330330', '..043300..', '...0430...', '....030...', '.....0....'], x + (fx ? 1 : -1), y + 1, fx, 1); });
      }
    }

    // ---------- the rail between the picture and the name ----------
    const pl = opt.plates; let r0 = 0, r1 = 0;
    if (pl) { r0 = Math.floor((pl.y0 * K - FY.o) / d + 0.3); r1 = Math.max(r0 + 3, Math.ceil((pl.y1 * K - FY.o) / d - 0.3)); const m = r1 - r0;
      for (let y = r0; y < r1; y++) for (let x = t - 1; x <= NX - t; x++) { const j = y - r0, e = j === 0 || j === m - 1; P(x, y, e ? OUT : T[j === 1 ? 5 : j === m - 2 ? 2 : 4]); }
      for (const x of [t - 1, NX - t]) for (let y = r0 + 1; y < r1 - 1; y++) P(x, y, T[y === r0 + 1 ? 5 : 3]); // (it grows out of the sides)
      if (idx >= 3 && gemsOn) gem(cxs, (r0 + r1 - 1) / 2 | 0, 1, false); }

    { const ho = pl ? [[t, r0 - 1], [r1, NY - 1 - t]] : [[t, NY - 1 - t]], rc = big ? 2 : 1; for (const [y0, y1] of ho) for (let j = 0; j < rc; j++) for (let i = 0; i < rc - j; i++) for (const [X, Y] of [[t + i, y0 + j], [NX - 1 - t - i, y0 + j], [t + i, y1 - j], [NX - 1 - t - i, y1 - j]]) P(X, Y, OUT); } // the openings' corners, rounded off
    // ---------- the head piece: a crown from legendary up, and the gem ----------
    const topY = (t - 1) >> 1;
    if (!plain && idx >= 4) { const my = idx >= 5, R = (gemsOn ? GR : 2) + 2, hw = Math.round(R / 1.28) + (my ? 4 : 3), y1 = topY + 1, tip = [[0, topY - R - (big ? 4 : 3)], [Math.round(hw * 0.52), topY - Math.round(R * 0.72) - (my ? 4 : 3)], [hw, topY - Math.round(R * 0.3) - 2]], top = []; // (tips: how far out, how high)
      for (let x = 0; x <= hw; x++) { let y = 1e9; for (const [tx, ty] of tip) y = Math.min(y, ty + Math.abs(x - tx) * (tx ? 1.9 : 2.1)); top.push(Math.min(y1 - 2, Math.round(y))); }
      const cell2 = (x, y, c) => { P(Math.ceil(cxs) + x, y, typeof c === 'number' ? T[c] : c); P(Math.floor(cxs) - x, y, typeof c === 'number' ? T[Math.min(6, c + (c && c < 5 ? 1 : 0))] : c); };
      for (let x = 0; x <= hw + 1; x++) { const t0 = x > hw ? 1e9 : top[x], nb = Math.min(x > hw ? 1e9 : t0, x > 0 ? top[x - 1] : 1e9, x < hw ? top[x + 1] : 1e9); for (let y = nb - (x <= hw ? 1 : 0); y <= y1; y++) if (y < t0) cell2(x, y, 0); for (let y = t0; y <= y1; y++) cell2(x, y, y === t0 ? 6 : y === y1 ? 2 : y > y1 - 3 ? 3 : 4); }
      for (const [tx, ty] of tip) { cell2(tx, ty, my && tx ? '#ff5a78' : 6); cell2(tx, ty - 1, tx ? 0 : 0); } }
    if (gemsOn) { gem(cxs, topY, GR, true); if (idx >= 2) gem(cxs, NY - 1 - topY, GB, true); if (idx >= 3) for (const x of [topY, NX - 1 - topY]) gem(x, my0, GSd, true); }

    // ---------- glow and shadow behind, the frame's shade on the picture ----------
    const glow = !plain && idx >= 3 ? (rarity === 'greater' ? ['#ff6a2c', 150, 70] : idx === 3 ? ['#a45cff', 74, 26] : idx >= 5 ? ['#c8c0ff', 135, 60] : ['#ffd45a', 130, 58]) : null, FR = own.slice();
    const near = (x, y, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.abs(i) + Math.abs(j) <= r && x + i >= 0 && y + j >= 0 && x + i < W && y + j < H && FR[(y + j) * W + x + i]) return true; return false; };
    const inside = (x, y) => x >= t && x < NX - t && y >= t && y < NY - t;
    const put = (i, col, a) => { const q = rgb(col); buf[i * 4] = q[0]; buf[i * 4 + 1] = q[1]; buf[i * 4 + 2] = q[2]; buf[i * 4 + 3] = a; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (FR[i]) continue; const X = x - MG, Y = y - MG;
      if (inside(X, Y)) { if (FR[i - W] && FR[i - W] === 1) put(i, '#000000', 110); else if (FR[i - 1]) put(i, '#000000', 80); continue; }
      if (glow) { if (near(x, y, 1)) put(i, glow[0], glow[1]); else if (near(x, y, 2)) put(i, glow[0], glow[2]); }
      else if (y > 0 && FR[i - W]) put(i, '#000000', 105); }

    // ---------- onto a canvas, cell by cell ----------
    const lo = document.createElement('canvas'); lo.width = W; lo.height = H; lo.getContext('2d').putImageData(new ImageData(buf, W, H), 0, 0);
    const cv = document.createElement('canvas'); cv.width = Math.ceil((w + pad * 2) * K); cv.height = Math.ceil((h + pad * 2) * K);
    const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(lo, Math.round(pad * K) + FX.o - MG * d, Math.round(pad * K) + FY.o - MG * d, W * d, H * d);
    const lx = (v) => (FX.o + v * d) / K, ly = (v) => (FY.o + v * d) / K, rect = (x0, y0, x1, y1) => [lx(x0), ly(y0), lx(x1) - lx(x0), ly(y1) - ly(y0)];
    const pts = []; for (let p = 0; p < NX; p++) pts.push([p, off(0, p)], [p + 1, off(0, p)]); for (let p = 0; p < NY; p++) pts.push([NX - off(1, p), p], [NX - off(1, p), p + 1]); for (let p = NX - 1; p >= 0; p--) pts.push([p + 1, NY - off(2, p)], [p, NY - off(2, p)]); for (let p = NY - 1; p >= 0; p--) pts.push([off(3, p), p + 1], [off(3, p), p]);
    const geo = { sil: pts.map(([x, y]) => [lx(x), ly(y)]), holes: pl ? [rect(t, t, NX - t, r0), rect(t, r1, NX - t, NY - t)] : [rect(t, t, NX - t, NY - t)] }; // (plain numbers: a frame may be made in the other thread, js/easel.js)
    let y0 = 0, y1 = H - 1; const row = (y) => { for (let x = MG + (NX >> 1) - 6; x < MG + (NX >> 1) + 6; x++) if (FR[y * W + x]) return true; return false; }; while (!row(y0)) y0++; while (!row(y1)) y1--; // (how far the head piece and the foot's gem stick out, at the middle)
    return Object.assign({ cv, cell: d / K, b, R: 1.5, gems, pad, K, geo, S: { rn: 1.6, b }, dim: null, above: (MG - y0) * d / K - FY.o / K, below: (y1 + 1 - MG - NY) * d / K + (FY.o + NY * d) / K - h }, G.pixPaths(geo));
  };
  G.pixPaths = (geo) => { const sil = new Path2D(), holes = geo.holes.map((r) => { const p = new Path2D(); p.rect(...r); return p; }), mat = new Path2D(); geo.sil.forEach(([x, y], i) => (i ? sil.lineTo(x, y) : sil.moveTo(x, y))); sil.closePath(); mat.addPath(sil); holes.forEach((q) => mat.addPath(q)); return { sil, mat, holes }; };
})();
