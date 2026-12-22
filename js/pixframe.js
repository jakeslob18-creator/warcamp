// js/pixframe.js : card borders drawn in true pixels (one cell = a whole number of screen pixels), in a few styles to choose from.
//   G.CARD_FRAME: 'A' the smooth, carved frames of js/cards.js; 'B' chiselled; 'C' carved ornament; 'D' each rarity its own
//   material (sticks, stone, riveted copper, silver and crystal, gold and claws, platinum and horns); 'E' slim lines.
// G.pixFrame(style, mat, rar, w, h, kind, opt, K, b) -> the same record buildFrame gives: { cv, b, R, gems, pad, K, sil, mat, holes, S, dim }
(() => {
  const G = window.G;
  G.CARD_FRAMES = [['A', 'Smooth'], ['B', 'Chiselled'], ['C', 'Carved'], ['D', 'Materials'], ['E', 'Slim']];
  G.CARD_FRAME = 'A'; try { const s = localStorage.getItem('warcamp_border'); if (s && G.CARD_FRAMES.some((f) => f[0] === s)) G.CARD_FRAME = s; } catch (e) { /* no storage */ }
  G.setCardFrame = (id) => { G.CARD_FRAME = id; try { localStorage.setItem('warcamp_border', id); } catch (e) { /* no storage */ } if (G._clearFrames) G._clearFrames(); };

  const HX = new Map(), rgb = (h) => { let v = HX.get(h); if (!v) { v = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), h.length > 7 ? parseInt(h.slice(7, 9), 16) : 255]; HX.set(h, v); } return v; };
  const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return hex(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k); };
  const OUT = '#0c0709';
  // seven tones of each material, dark to light: 0 outline … 6 glint. Hand-set: few, well apart, a little warmer in the light
  const RAMP = {
    common:    [OUT, '#2e1809', '#54301a', '#7d4c28', '#a4703e', '#c99559', '#ecc58a'],
    uncommon:  [OUT, '#2c2f38', '#4b505c', '#717784', '#979daa', '#bfc5cf', '#eaeef4'],
    rare:      [OUT, '#3c1406', '#75300f', '#ab541f', '#d57e40', '#f2ac72', '#ffe0ba'],
    epic:      [OUT, '#2a3048', '#525d7c', '#8290ae', '#b2bfd6', '#dde5f2', '#ffffff'],
    legendary: [OUT, '#4a2903', '#87560a', '#bf860f', '#e8b52a', '#ffdf62', '#fff8c4'],
    mythic:    [OUT, '#343d5e', '#6a7597', '#9daac8', '#cdd7ea', '#eef2fb', '#ffffff'],
    greater:   [OUT, '#40070c', '#7e1a14', '#bc3c1c', '#ec6c2c', '#ffa552', '#ffe3a8'],
  };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  G.pixFrame = (style, rarity, RR, w, h, kind, opt, K, b) => {
    const idx = RR.idx, T = RAMP[rarity] || RAMP.common, gemCol = opt.gem || RR.color, gemsOn = opt.gem !== false, plain = !!opt.plain, big = b >= 7;
    const ext = big ? 2.4 : 2, want = big ? 10 : 7, d = Math.max(1, Math.round((b + ext) * K / want)); // device pixels to a cell
    // how many cells wide: the inner edge falls on the opening's edge, or up to half a cell over the picture, never short of it
    const fitN = (len, th) => { let best = null; for (let n = Math.floor((len + ext * 2.6) * K / d) + 1; n > 8; n--) { const o = Math.floor((len * K - n * d) / 2), need = Math.max(b * K - o, o + n * d - (len - b) * K) / d, t0 = Math.ceil(need - 0.02), t = th || t0; if (t0 > t) continue; const over = t - need; if (o < -(ext * 1.4) * K) continue; if (!best || over < best.over - 0.01) best = { n, o, t, over }; if (best && best.n - n > 3) break; } return best || { n: Math.round(len * K / d), o: 0, t: th || Math.ceil(b * K / d), over: 0 }; };
    const FX = fitN(w, 0), t = FX.t, FY = fitN(h, t), NX = FX.n, NY = FY.n, MG = Math.max(9, Math.ceil(t * 1.1)); // (MG: room round the box for horns, crowns, glow)
    const pad = Math.ceil((MG * d - Math.min(FX.o, FY.o)) / K) + 1;
    const W = NX + MG * 2, H = NY + MG * 2, buf = new Uint8ClampedArray(W * H * 4), own = new Uint8Array(W * H); // own: cells of the frame itself (not its glow or shadow)
    const P = (x, y, col, o2 = 1) => { x = Math.round(x) + MG; y = Math.round(y) + MG; if (x < 0 || y < 0 || x >= W || y >= H || !col) return; const i = (y * W + x) * 4, q = rgb(col); buf[i] = q[0]; buf[i + 1] = q[1]; buf[i + 2] = q[2]; buf[i + 3] = q[3]; own[y * W + x] = o2; };
    const at = (x, y) => own[(y + MG) * W + x + MG];
    const seedR = (() => { let s = (idx + 1) * 7919 + NX * 31 + NY * 17; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
    const n = t - 2, cxs = (NX - 1) / 2, cys = (NY - 1) / 2;
    // every cell of the band: i cells in from the edge, a cells along from the side's middle; lit: on the two sides that face the light
    const band = (fn) => { for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const l = x, r = NX - 1 - x, u = y, v = NY - 1 - y, i = Math.min(l, r, u, v); if (i >= t) { x = NX - 1 - t; continue; }
      const hz = Math.min(u, v) <= Math.min(l, r), side = hz ? (u <= v ? 0 : 2) : l <= r ? 3 : 1, a = Math.floor(Math.abs(hz ? x - cxs : y - cys)), len = Math.floor(hz ? cxs : cys); const q = fn(i, a, side, side === 0 || side === 3, x, y, len); if (q != null) P(x, y, typeof q === 'number' ? T[q] : q); } };
    const spr = (rows, x0, y0, fx, fy, map) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const ch = r[i]; if (ch === '.' || ch === ' ') continue; const c = map && map[ch] !== undefined ? map[ch] : T[+ch]; if (c) P(x0 + (fx ? -i : i), y0 + (fy ? -j : j), c); } });
    const corners = (fn) => { for (const [x, y, fx, fy] of [[0, 0, 0, 0], [NX - 1, 0, 1, 0], [0, NY - 1, 0, 1], [NX - 1, NY - 1, 1, 1]]) fn(x, y, fx, fy); };
    const gems = [], GS = [mix(gemCol, '#000000', 0.62), mix(gemCol, '#000000', 0.32), gemCol, mix(gemCol, '#ffffff', 0.38), mix(gemCol, '#ffffff', 0.75)];
    // a cut gem, r cells from its middle to its tip, in a setting of the frame's own metal
    const gem = (x, y, r, set = true, col) => { const Q = col ? [mix(col, '#000000', 0.62), mix(col, '#000000', 0.32), col, mix(col, '#ffffff', 0.38), mix(col, '#ffffff', 0.75)] : GS, R = r + (set ? 1 : 0) + 1;
      x = Math.round(x * 2) / 2; const hx = x % 1 !== 0; // (an even number of cells wide: the gem is two cells broad at its tip)
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R + (hx ? 1 : 0); i++) { const di = hx ? Math.abs(i - 0.5) - 0.5 : Math.abs(i), m = di + Math.abs(j); if (m > R) continue; const X = (hx ? x - 0.5 : x) + i, left = hx ? i <= 0 : i < 0;
        let c; if (m === R) c = OUT; else if (set && m === R - 1) c = j < 0 || (j === 0 && left) ? T[left ? 6 : 5] : T[left ? 3 : 2];
        else { const k = m / Math.max(1, r); c = k > 0.99 && r > 1 ? (j < 0 ? (left ? Q[3] : Q[2]) : left ? Q[1] : Q[0]) : j < 0 || (j === 0 && left) ? (left || (i === 0 && !hx) ? Q[4] : Q[3]) : left ? Q[2] : Q[1]; if (r > 1 && m === 0 && !hx) c = Q[3]; }
        P(X, y + j, c); }
      if (r >= 2) P((hx ? x - 0.5 : x) - 1, y - 1, '#ffffff');
      gems.push({ x: (FX.o + (x + 0.5) * d) / K, y: (FY.o + (y + 0.5) * d) / K, r: (r + 0.5) * d / K }); };
    const stud = (x, y, s = 2) => { for (let j = -1; j <= s; j++) for (let i = -1; i <= s; i++) { const e = (i < 0 || i >= s ? 1 : 0) + (j < 0 || j >= s ? 1 : 0); if (e === 2) continue; P(x + i, y + j, e ? T[1] : i + j === 0 ? T[6] : i + j === 2 * s - 2 ? T[3] : T[5]); } };

    // ---------- the band ----------
    const edge = (i) => i === 0 || i === t - 1, bev = (j, lit, m = 4) => (j === 0 ? (lit ? 5 : 2) : j === n - 1 ? (lit ? 2 : 5) : lit ? m : m - 1);
    const chamf = (x, y, c) => Math.min(x, NX - 1 - x) + Math.min(y, NY - 1 - y) < c; // the outer corner, cut off
    let cut = 1;
    if (style === 'B') { // chiselled: a flat moulding with a lit and a shaded bevel, a block at each corner
      band((i, a, s, lit) => (edge(i) ? 0 : bev(i - 1, lit)));
      if (n >= 5 && idx >= 1) band((i, a, s, lit) => (i === (t >> 1) ? (lit ? 2 : 1) : i === (t >> 1) + 1 ? (lit ? 5 : 4) : null)); // a groove down the middle
      const s = t + 1; corners((x, y, fx, fy) => { for (let j = -1; j < s; j++) for (let i = -1; i < s; i++) { const e = i === -1 || j === -1 || i === s - 1 || j === s - 1, X = x + (fx ? -i : i), Y = y + (fy ? -j : j), co = (i === -1 || i === s - 1) && (j === -1 || j === s - 1);
          const li = fx ? s - 2 - i : i, lj = fy ? s - 2 - j : j; if (co && i === -1) continue; P(X, Y, e ? T[0] : li === 0 || lj === 0 ? T[6 - (idx < 1 ? 1 : 0)] : li === s - 2 || lj === s - 2 ? T[2] : T[4]); }
        const q = (s - 2) >> 1; if (idx >= 3 && gemsOn) gem(x + (fx ? -q : q), y + (fy ? -q : q), 1, false); else { const z = s >= 8 ? 3 : 2, o = Math.floor((s - 1 - z) / 2); stud(fx ? x - o - z + 1 : x + o, fy ? y - o - z + 1 : y + o, z); } });
      if (idx >= 2) for (const X of [0, NX - 1]) { const q = X ? X - (t >> 1) : t >> 1; if (idx >= 3 && gemsOn) gem(q, Math.round(cys * 0.86), 1 + (big ? 1 : 0), false); else stud(q - (X ? 0 : 1), Math.round(cys * 0.86), 2); }
    } else if (style === 'C') { // carved: a bead along each edge, an ornament cut between them, round bosses at the corners
      const rows = n - 2, ORN = [
        ['........3.......', '..2.............', '.............2..'], // wood: a few cuts of the knife
        ['65..65..', '365.365.', '.365.365'], // stone: a rope
        ['5..33..5', '.53..35.', '..3553..'], // copper: a braid
        ['.555....', '5...5...', '.....555'], // silver: a wave
        ['..5...', '.564..', '..3...'], // gold: lozenges on a string
        ['..5.....', '.5r5.4..', '..5.....'], // platinum: rubies between beads
      ][idx], per = ORN[0].length;
      band((i, a, s, lit) => { if (edge(i)) return 0; const j = i - 1; if (j === 0) return lit ? 6 - (idx < 1 ? 1 : 0) : 4; if (j === n - 1) return lit ? 3 : 5; if (n === 3) return a % 4 === 0 ? 5 : a % 4 === 2 ? 1 : 2;
        const r = rows >= 3 ? j - 1 - ((rows - 3) >> 1) : j - 1, ch = r < 0 || r > 2 ? '.' : ORN[s === 2 || s === 1 ? 2 - r : r][a % per]; return ch === '.' ? (idx < 1 ? 3 : lit ? 2 : 1) : ch === 'r' ? '#e8304e' : +ch - (lit ? 0 : ch > '3' ? 1 : 0); });
      const rr = t * 0.62 + 0.6; corners((x, y, fx, fy) => { const q = t * 0.44, X0 = x + (fx ? -q : q), Y0 = y + (fy ? -q : q); for (let yy = Math.floor(Y0 - rr - 2); yy <= Y0 + rr + 2; yy++) for (let xx = Math.floor(X0 - rr - 2); xx <= X0 + rr + 2; xx++) { const dx = xx - X0, dy = yy - Y0, r = Math.hypot(dx, dy); if (r > rr + 0.9) continue; if (r > rr - 0.1) { P(xx, yy, T[0]); continue; }
          const l = -(dx + dy * 1.15) / rr; P(xx, yy, T[r > rr * 0.62 ? (l > 0.6 ? 6 : l > 0 ? 5 : l > -0.7 ? 3 : 2) : r > rr * 0.4 ? 1 : l > 0 ? 6 : 4]); }
        if (idx >= 4 && gemsOn) gem(Math.round(X0), Math.round(Y0), 1, false, idx >= 5 ? '#e8304e' : undefined); });
    } else if (style === 'D') { // each rarity its own stuff
      if (idx === 0) { // rough sticks, lashed together with cord where they cross
        cut = 0; const wob = (a, s) => ((a * 7 + s * 13) % 23 === 0 ? 1 : 0);
        band((i, a, s, lit, x, y) => { if (edge(i)) return 0; const j = i - 1, g = Math.floor((a + j * 5 + s * 3) / 6) + j * 3 + s, k = (g * 7) % 5; if (wob(a, s) && j === 1) return 1; return j === 0 ? (lit ? 5 : 3) : j === n - 1 ? 2 : k === 0 ? 2 : k === 3 ? 5 : lit ? 4 : 3; }); // (grain: long streaks along the stick)
        const ov = 2; corners((x, y, fx, fy) => { const X = (i) => x + (fx ? -i : i), Y = (j) => y + (fy ? -j : j); // the ends stick out past each other
          for (let j = 0; j < t; j++) { for (let i = -ov; i < 0; i++) P(X(i), Y(j), T[j === 0 || j === t - 1 || i === -ov ? 0 : (fy ? t - 1 - j : j) === 1 ? 6 : 4]); }
          for (let i = 0; i < t; i++) for (let j = -ov; j < 0; j++) P(X(i), Y(j), T[i === 0 || i === t - 1 || j === -ov ? 0 : (fx ? t - 1 - i : i) === 1 ? 5 : 3]);
          const C = ['#6b4a22', '#e0c48a', '#b08a50']; for (let j = 1; j < t - 1; j++) for (let i = 1; i < t - 1; i++) { const m = (i - j + 60) % 4, m2 = (i + j) % 4, c = m === 0 ? C[1] : m2 === 0 ? C[2] : m === 1 ? C[0] : null; if (c) P(X(i), Y(j), c); } });
      } else if (idx === 1) { // dressed stones with moss in the joints
        const len = 9 + (t > 7 ? 3 : 0); band((i, a, s, lit) => { if (edge(i)) return 0; const j = i - 1, off = s === 0 || s === 2 ? 4 : 1, k = Math.floor((a + off) / len), e = (a + off) % len, sh = (k * 5 + s * 3) % 3; if (e === 0) return 1; const m = [3, 4, 4][sh]; return j === 0 ? (lit ? 6 : m) : j === n - 1 ? 2 : e === 1 ? m + 1 : e === len - 1 ? m - 1 : (a * 13 + j * 7 + s * 5) % 17 === 0 ? m - 1 : m; });
        corners((x, y, fx, fy) => { for (let j = -1; j <= t; j++) for (let i = -1; i <= t; i++) { const X = x + (fx ? -i : i), Y = y + (fy ? -j : j), e = i === -1 || j === -1 || i === t || j === t; if (e && (i === -1 || i === t) && (j === -1 || j === t)) continue; const li = fx ? t - 1 - i : i, lj = fy ? t - 1 - j : j; P(X, Y, T[e ? 0 : lj === 0 || li === 0 ? 6 : li === t - 1 || lj === t - 1 ? 2 : (i * 5 + j * 3) % 11 === 0 ? 3 : 4]); } });
        const moss = ['#2f5420', '#4f8a30', '#86c04a']; for (let q = 0; q < 11; q++) { const s = Math.floor(seedR() * 4), a = Math.floor(seedR() * (s % 2 ? NY : NX)), L = 3 + Math.floor(seedR() * 4); for (let e = 0; e < L; e++) { const dp = 1 + (e === 0 || e === L - 1 ? 0 : 1 + (seedR() < 0.4 ? 1 : 0)); for (let j = 0; j < dp; j++) { const i = 1 + j, X = s === 0 || s === 2 ? a + e : s === 3 ? i : NX - 1 - i, Y = s === 0 ? i : s === 2 ? NY - 1 - i : a + e; if (X >= 0 && Y >= 0 && X < NX && Y < NY && at(X, Y)) P(X, Y, moss[j === 0 ? 2 : j === dp - 1 ? 0 : 1]); } } }
      } else if (idx === 2) { // copper plates under rivets, green where the rain got in
        const len = 13; band((i, a, s, lit) => { if (edge(i)) return 0; const j = i - 1, e = (a + 6) % len; if (e === 0) return 1; if (e === 1) return j === 0 ? 6 : 5; const v = (a * 11 + s * 17 + j * 3) % 29; return j === 0 ? (lit ? 6 : 3) : j === n - 1 ? (lit ? 2 : 4) : v === 0 ? '#3f9c86' : v === 1 ? '#2b7466' : lit ? 4 : 3; });
        for (const s of [0, 1, 2, 3]) { const L = Math.floor(s % 2 ? cys : cxs), m = Math.floor((t - 2) / 2); for (let a = 13; a < L - t - 2; a += len) for (const g of [-1, 1]) { const c = (s % 2 ? cys : cxs) + g * (a + 0.5) - 0.5; if (s % 2) stud(s === 3 ? m : NX - 2 - m, c, 2); else stud(c, s === 0 ? m : NY - 2 - m, 2); } }
        corners((x, y, fx, fy) => { const L = t + 6; for (let j = -1; j <= L; j++) for (let i = -1; i <= L; i++) { if (i > t && j > t) continue; const inA = i <= t && j <= t || (j <= t - 1 && i <= L - Math.abs(j - (t >> 1)) && i > t) || (i <= t - 1 && j <= L - Math.abs(i - (t >> 1)) && j > t); if (!inA || (i === -1 && j === -1)) continue; const e = i === -1 || j === -1 || (j <= t - 1 && i > t && i === L - Math.abs(j - (t >> 1))) || (i <= t - 1 && j > t && j === L - Math.abs(i - (t >> 1))) || (i > t - 2 && j === t - 1) || (j > t - 2 && i === t - 1); const li = fx ? -i : i, lj = fy ? -j : j; P(x + (fx ? -i : i), y + (fy ? -j : j), T[e ? 0 : i === 0 || j === 0 ? (li + lj < (fx || fy ? -t : 99) ? 4 : 6) : i + j > L ? 3 : 5]); }
          const m = (t - 2) >> 1; stud(fx ? x - m - 1 : x + m, fy ? y - m - 1 : y + m, 2); });
      } else if (idx === 3) { // silver set with crystals of the rarity's colour
        band((i, a, s, lit) => { if (edge(i)) return 0; const j = i - 1, e = a % 10; if (n >= 4 && j > 0 && j < n - 1 && e === 5) return lit ? 6 : 5; if (n >= 4 && j > 0 && j < n - 1 && (e === 4 || e === 6)) return 2; return bev(j, lit); });
        const Q = { a: GS[0], b: GS[1], c: GS[2], d: GS[3], e: GS[4], 0: OUT }; const S1 = ['..0........', '.0d0.......', '.0dc0..0...', '..0ec00d0..', '...0dcb0c0.', '..0.0ecbbc0', '.0d00ceba0.', '..0cbbba0..', '...0cba0...', '....000....'];
        corners((x, y, fx, fy) => spr(S1, x + (fx ? 3 : -3), y + (fy ? 3 : -3), fx, fy, Q));
      } else if (idx === 4) { // gold, held at the corners by claws; scales along the sides
        band((i, a, s, lit) => { if (edge(i)) return 0; const j = i - 1; if (j === 0) return lit ? 6 : 3; if (j === n - 1) return lit ? 2 : 5; const e = (a + (j % 2 ? 0 : 2)) % 4; return e === 0 ? (lit ? 2 : 1) : e === 1 ? 5 : lit ? 4 : 3; });
        const C1 = ['..000........', '.05540000....', '0564444430...', '0544333344000', '0543200034440', '0.4430..00340', '0.4430....00.', '.04330.......', '.04430.......', '..03440......', '..00340......', '....030......', '.....0.......'].map((r) => r.replace(/\.4/g, '04'));
        corners((x, y, fx, fy) => spr(C1, x + (fx ? 1 : -1), y + (fy ? 1 : -1), fx, fy));
      } else { // platinum with horns, rubies between the beads
        band((i, a, s, lit) => { if (edge(i)) return 0; const j = i - 1, e = a % 12; if (n >= 3 && j > 0 && j < n - 1) { const m = Math.abs(j - (n - 1) / 2) <= 0.5; if (e >= 5 && e <= 7 && m) return e === 6 ? '#ff5a78' : '#b0142e'; if ((e === 4 || e === 8) && Math.abs(j - (n - 1) / 2) <= 1) return 1; } return bev(j, lit, 5); });
        const Hn = ['...00........', '..0550.......', '.05540.......', '.0540........', '0550.........', '0540...00....', '0544000440...', '05554444430..', '.0554433330..', '.00433223300.', '..0332..0330.', '..0320...030.', '...00.....0..'];
        corners((x, y, fx, fy) => { if (!fy) spr(Hn, x + (fx ? 3 : -3), y - 5, fx, 0, { 5: '#fff4dc', 4: '#dcc69c', 3: '#a08558', 2: '#64502f', 0: OUT }); else spr(['..000.....', '.06650....', '0655440...', '0654334000', '0543223440', '.044330330', '..043300..', '...0430...', '....030...', '.....0....'], x + (fx ? 1 : -1), y + 1, fx, 1); });
      }
    } else { // 'E' slim: a fine bright line inside a dark border, a diamond at each corner
      cut = 2; const L0 = Math.max(1, Math.round((t - 2) * 0.45)); band((i, a, s, lit) => (i === 0 || i === t - 1 ? 0 : i === L0 ? (lit ? 6 : 4) : i === L0 + 1 && t >= 6 ? (lit ? 4 : 3) : i < L0 ? 1 : idx >= 4 && i === t - 2 && t >= 6 ? 3 : '#1a1116'));
      corners((x, y, fx, fy) => { const q = L0 + 1; gem(x + (fx ? -q : q), y + (fy ? -q : q), idx >= 3 ? 1 + (big ? 1 : 0) : 1, idx >= 2, gemsOn ? undefined : T[4]); });
    }
    // the outer corners cut
    if (cut) for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (style === 'E' ? chamf(x, y, 3) && !at(x, y) : false) P(x, y, OUT);

    // ---------- the rail between the picture and the name ----------
    const pl = opt.plates; let r0 = 0, r1 = 0;
    if (pl) { r0 = Math.floor((pl.y0 * K - FY.o) / d + 0.3); r1 = Math.max(r0 + 3, Math.ceil((pl.y1 * K - FY.o) / d - 0.3)); const m = r1 - r0;
      for (let y = r0; y < r1; y++) for (let x = t - 1; x <= NX - t; x++) { const j = y - r0, e = j === 0 || j === m - 1; P(x, y, e ? OUT : style === 'E' ? T[j === 1 ? 5 : 3] : T[j === 1 ? 5 : j === m - 2 ? 2 : 4]); }
      for (const x of [t - 1, NX - t]) for (let y = r0 + 1; y < r1 - 1; y++) if (style !== 'E') P(x, y, T[y === r0 + 1 ? 5 : 3]); // (it grows out of the sides)
      if (idx >= 3 && style !== 'E' && gemsOn) gem(cxs, (r0 + r1 - 1) / 2 | 0, 1, false); }

    // ---------- the head piece: a crown from legendary up, and the gem ----------
    const topY = style === 'E' ? Math.max(1, Math.round((t - 2) * 0.45)) : (t - 1) >> 1;
    if (!plain && idx >= 4) { const e = NX % 2 === 0, my = idx >= 5, CR = my
      ? ['0......0......0', '60....060....06', '040..06560..040', '054006444600450', '.0544444444450.', '.0433333333340.', '..03333333330..']
      : ['.....0.....', '.0..060..0.', '060.050.060', '05005450050', '05444444450', '.044444440.', '.033333330.'];
      const CW = CR[4].length, cr = CR.map((r) => r.length === CW ? r : r.padEnd(CW, '.')), put = (r) => { const m = Math.ceil(r.length / 2); return r; };
      cr.forEach((r, j) => { r = put(r); const half = Math.floor(r.length / 2); for (let i = 0; i <= half; i++) { const ch = r[half - i]; if (!ch || ch === '.') continue; const y = topY - (big ? 7 : 6) - cr.length + 4 + j + (gemsOn ? 0 : 3); P(Math.ceil(cxs) + i, y, T[+ch]); P(Math.floor(cxs) - i, y, T[Math.min(6, +ch + (+ch && +ch < 5 ? 1 : 0))]); } }); }
    if (gemsOn) { const r = (style === 'E' ? [1, 1, 2, 2, 2, 3] : [2, 2, 2, 3, 3, 3])[idx] + (big ? 1 : 0); gem(cxs, topY, r, true);
      if (idx >= 5) gem(cxs, NY - 1 - topY, r - 1, true);
      if (idx >= 4 && style !== 'B') { const y = Math.round(cys * 0.86); gem(topY, y, r - 2, true); gem(NX - 1 - topY, y, r - 2, true); } }

    // ---------- glow and shadow behind, the frame's shade on the picture ----------
    const glow = !plain && idx >= 4 ? (rarity === 'greater' ? ['#ff6a2c', 150, 70] : idx >= 5 ? ['#c8c0ff', 135, 60] : ['#ffd45a', 130, 58]) : null, FR = own.slice();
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
    const lx = (v) => (FX.o + v * d) / K, ly = (v) => (FY.o + v * d) / K, rect = (x0, y0, x1, y1) => { const p = new Path2D(); p.rect(lx(x0), ly(y0), lx(x1) - lx(x0), ly(y1) - ly(y0)); return p; };
    const sil = new Path2D(), k = cut || 0.01; [[k, 0], [NX - k, 0], [NX, k], [NX, NY - k], [NX - k, NY], [k, NY], [0, NY - k], [0, k]].forEach(([x, y], i) => (i ? sil.lineTo(lx(x), ly(y)) : sil.moveTo(lx(x), ly(y)))); sil.closePath();
    const holes = pl ? [rect(t, t, NX - t, r0), rect(t, r1, NX - t, NY - t)] : [rect(t, t, NX - t, NY - t)], mat = new Path2D(); mat.addPath(sil); holes.forEach((q) => mat.addPath(q));
    return { cv, b, R: 1.5, gems, pad, K, sil, mat, holes, S: { rn: style === 'D' || style === 'B' ? 1.6 : 1.2, b }, dim: null };
  };
})();
