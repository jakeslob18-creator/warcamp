// ===== ROGUEWAR — the wreck of the Unferried, and when it comes: the pirate raid of the second crossing, over the Styx =====
// (user, 31 Dec: "I want the pirate invasion and all the river styx ocean travel scenes to be underworld / undead themed. The pirate ship can be decayed with skeleton/decaying pirates")
// Only while G.Sea.soulCrossing(): the raid over the living sea is untouched. The wreck has the raiders' ship's own lines and measures (js/sea.js SHIP.pirates, bakePirate), so that grapnels, planks, guns
// and whoever swings across find everything where it was; what she is made of is rot, bone and cold light. Her crew: js/units/styx_pirates.js, js/eight/styx_pirates.js.
//   1 · seen from the side, on the crossing (G.Sea.Art: SHIP.styx, her sails, her flag, her hands)     2 · alongside, in the fight (T.styxShip)     3 · whose turn it is, and their words
(() => {
  const SEA = G.Sea, A = G.Art, R = SEA && SEA.Art; if (!R || !G.UNITS.styx_captain) return; const PI = Math.PI, TAU = PI * 2;
  const hash = (n) => { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return (n >>> 0) / 4294967296; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, fr = (v) => v - Math.floor(v);
  const SOUL = '#7dffc0', LIT = '#c8ffe4', DIM = '#1f8f6c', BONE = '#dfe6c6', BONED = '#9aaa88', WEED = '#4a7448', WEEDD = '#2c4c38', VOID = '#08110f', COIN = '#e0b848';

  // =========================================================================================================
  // 1 · FROM THE SIDE
  // =========================================================================================================
  // her sign, on sail and flag: a skull with a coin on either eye, and behind it the ferryman's oar, broken. (they died without the fare; they have been collecting it ever since). (X, Y): px from its middle, k: how large (1: on the mainsail)
  const sign = (X, Y, k = 1) => { const x = X / k, y = Y / k, hy = y - 5 + x * 0.34, hx = x; // (the oar's shaft runs up to the right, snapped in the middle)
    const d0 = (x / 9.4) ** 2 + ((y + 3) / 8.4) ** 2, jaw = Math.abs(x) < 5.4 && y > 2 && y < 9.4; if (d0 < 1 || jaw) { for (const s of [-1, 1]) { const e = Math.hypot(x - s * 4, y + 2); if (e < 3.3) return e < 0.95 / Math.sqrt(k) ? '#3a2c14' : e < 2.5 ? (x - s * 4 + y + 2 < -1 ? '#ffe48a' : COIN) : '#141c1a'; } if (Math.abs(x) < 1.3 && y > 1.2 && y < 3.6) return '#141c1a'; if (y > 5.4 && y < 8.6 && k > 0.7 && fr((x + 40) / 2.7) < 0.3) return '#2a3430'; return d0 < 1.0 && d0 > 0.84 && y + x > 3 ? '#a8b496' : BONE; }
    if (d0 < 1.3 || (Math.abs(x) < 6.7 && y > 2 && y < 10.6)) return '#22302a'; // (a dark line round it, or it is lost on the grey cloth)
    const on = Math.abs(hy) < 1.3, gap = hx > 9 && hx < 12.5 && hash(Math.round(x * 2) * 7) < 0.4; if (on && hx > -17 && hx < 19 && !gap) return '#6a5636'; if (hx < -12 && hx > -21 && Math.abs(hy) < 3.4 - Math.abs(hx + 16.5) * 0.35) return '#7c6742'; return null; };
  // cold light behind the cloth, where a lantern hangs or the sky of the dead looks through: in three clean steps round (uu, vv); mould runs down the rest
  const lit = (uu, vv, r, mk) => (X, Y, u, v, px, py) => { const m = mk && mk(X, Y, px, py); if (m) return m; const d = Math.hypot((u - uu) * 1.05, (v - vv) * 0.9) / r + (hash(Math.floor((u + 2) * 9) + Math.floor(v * 7) * 31) - 0.5) * 0.16; if (d < 0.42) return '#93d8ac'; if (d < 0.72) return '#7fbb98'; if (d < 1) return '#729c82'; const s = hash(Math.floor((u + 2) * 11) * 17 + 5); return s < 0.3 && v > s * 2 && v < 0.5 + s * 1.5 ? '#536657' : null; };
  const P0 = R.SHIP.pirates, tear = (i, extra) => Object.assign({}, P0.sails[i], extra);
  R.SHIP.styx = Object.assign({}, P0, { wood: '#465048', low: '#2c4238', band: '#3a3a34', trim: '#726c4e', up: '#404a42', spar: '#66644e', yard: '#4a4a3a', cloth: '#6e806c', line: '#0a1211', win: [SOUL, '#2a9a78'], fire: SOUL,
    sails: [tear(0, { rag: 1.9, holes: [[-0.5, 0.35, 3.6], [0.35, 0.6, 2.6], [0.1, 0.16, 1.8]], mark: lit(-0.1, 0.7, 0.75) }), tear(1, { rag: 1.6, holes: [[0.45, 0.62, 3], [-0.5, 0.4, 2.2]], mark: lit(0.3, 0.3, 0.5) }),
      tear(2, { rag: 1.7, holes: [[0.74, 0.66, 4], [-0.78, 0.5, 3.2], [-0.62, 0.86, 2.6], [0.55, 0.14, 2]], mark: lit(0, 0.45, 0.62, (X, Y) => sign(X, Y, 1.05)) }), tear(3, { rag: 1.5, holes: [[-0.45, 0.4, 3.4], [0.5, 0.55, 2.4], [0.2, 0.2, 1.6]], mark: lit(-0.2, 0.55, 0.6) }), tear(4, { rag: 2, holes: [[0.3, 0.5, 3.4], [-0.45, 0.3, 2.4], [-0.2, 0.72, 2]], mark: lit(0.1, 0.75, 0.7) })],
    // where her planks are gone: [x, y, half as wide, half as high] amidships, from the waterline: her frames stand in the dark there, and something in her hold gives light
    more(S, { sheer, rail, HY, BOX }) { const RW = S.raw, mi = (c) => RW.mi(c), DK = mi(VOID), GL = [mi('#123c32'), mi('#1f7a5e'), mi('#48c896')], FR = [mi('#8a8a68'), mi('#565a46'), mi('#2c342c')], SP = mi('#8c8f6c'); S.part('hull');
      for (const [x, y, rx, ry] of HOLES) S.form(x + BOX.x - rx - 5, y + HY - ry - 3, x + BOX.x + rx + 5, y + HY + ry + 3, (a, b, o) => { const X = a - BOX.x, Y = b - HY, s = Y - sheer(X), r = Math.floor((s + 80) / 4), e = (Y - y) / ry; if (Math.abs(e) > 1) return false; const w = rx * Math.sqrt(1 - e * e) , h1 = (hash(r * 13 + x * 7) - 0.35) * 5, h2 = (hash(r * 29 + x * 3) - 0.35) * 5; if (X < x - w - h1 || X > x + w + h2) return false; o[0] = 1; o[1] = o[2] = 0; o[3] = X - x; o[4] = Y - y; return true; }, VOID, { on: 1, mk: 0, pick: (u, v) => { const X = u + x, k = ((Math.floor(X) % 7) + 7) % 7, s = v + y - sheer(X), pl = fr((s + 80) / 4), d = Math.hypot(u / rx, (v - ry * 0.3) / ry); if (k < 2 && hash(Math.floor(X / 7) * 31 + x) > 0.18) return FR[k === 0 ? 0 : 1]; if (pl < 0.25 && hash(Math.floor((s + 80) / 4) * 17 + Math.floor(X / 5) * 3) < 0.35) return SP; return d < 0.36 ? GL[2] : d < 0.62 ? GL[1] : d < 0.9 ? GL[0] : DK; } });
      // rust on the iron of her ram
      S.part('ram'); for (const [d, y, c] of [[-16, -13, '#8a5a3a'], [-10, -9, '#6a4630'], [-4, -12, '#8a5a3a'], [3, -10, '#6a4630'], [9, -13, '#8a5a3a'], [-12, -14, WEED], [0, -14, WEED]]) { const X = 88 + d; S.dot(X, y, c, { own: 1 }); S.dot(X + 1, y, c, { own: 1 }); } },
    // painted over the finished hull, once: barnacles and weed along her side, weed from her rail and her bowsprit, and who looks out ahead under her bowsprit
    over(g, back, { rail, sheer, stern, stem, line }) { const dot = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); }, strand = (x, y, l, i) => { for (let j = 0; j < l; j++) { const X = x + Math.round(Math.sin(j * 0.55 + i) * 0.9); dot(X, y + j, j % 3 ? WEED : WEEDD); if (j < l - 1 && hash(i * 7 + j) < 0.35) dot(X + (j % 2 ? 1 : -1), y + j, WEEDD); } };
      for (let i = 0; i < 46; i++) { const x = -94 + hash(i * 7 + 3) * 184, y = -1 - hash(i * 13) * (4 + 7 * hash(i * 5)); if (x < stern(y) + 4 || x > stem(y) - 5) continue; if (hash(i * 3) < 0.55) { dot(x, y, '#c8ccb4', 2, 1); dot(x, y + 1, '#8a907c'); dot(x + 1, y + 1, '#4c554a'); } else dot(x, y, hash(i) < 0.5 ? WEED : '#3c6048', 1 + (i % 3), 1); } // (thick by the water, thinning out above)
      for (let i = 0, x = -100; x < 92; x += 5 + hash(i * 11) * 13, i++) { const y = rail(x) + 2; if (x < stern(y) + 4) continue; strand(Math.round(x), Math.round(y), 3 + Math.round(hash(i * 5 + 1) * 9), i); } // (over her rail)
      for (const [x, l] of [[-66, 9], [-20, 7], [12, 11], [60, 8], [78, 6]]) strand(x, Math.round(sheer(x)) + 4, l, x);
      for (const [u, l] of [[3, 8], [11, 11], [19, 6], [27, 8]]) strand(Math.round(stem(-34) + 22 + u), Math.round(rail(96) - 10.5 - u * 0.4), l, u); // (off her bowsprit)
      for (const [x, d] of [[-100, 0], [-74, 1], [-30, 0], [20, 1], [66, 0]]) { const y = Math.round(rail(x)); g.fillStyle = VOID; g.fillRect(x, y - 1, 5 + d * 2, 2); dot(x - 1, y - 1, BONED); dot(x + 5 + d * 2, y, BONED); } // (bites out of her rail)
      // her figurehead: one of those who waited on the bank, leaning out from the stem with the lantern held ahead, to see who comes
      const at = (x, y) => (HEAD[y] && HEAD[y][x] && HEAD[y][x] !== '.' ? INK[HEAD[y][x]] : null); for (let y = -1; y <= HEAD.length; y++) for (let x = -1; x < 31; x++) { const q = at(x, y) || (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? '#0a1211' : null); if (q) dot(83 + x, -41 + y, q); } } });
  const HOLES = [[-86, -31, 9, 6.4], [-44, -5, 10.5, 5.8], [29, -6, 13.5, 6.4], [70, -11, 6.5, 4.2], [-9, -3, 6, 3.4]];
  const INK = { B: '#eef2d8', b: '#c6d0ae', d: '#8c9c80', k: '#4c6058', O: VOID, G: SOUL, g: LIT, w: '#ffffff', r: '#3f5c50', R: '#587a68', s: '#28403a', i: '#5a5c48', v: DIM, V: '#3ad89a' };
  const HEAD = [
    '......rrr....................',
    '....rRRRRr...................',
    '...rRRBBBBb..................',
    '..srRBBBBBBb.................',
    '..srRBOOBBOb.........iii.....',
    '..srRBOGBBGb........i...i....',
    '..ssRdBBNOBb.........iii.....',
    '...srrdbBbBd........iVVVi....',
    '...ssrrkdbk....BBb..iVGVi....',
    '..srRRrrk...bBBbbBBbiGwGi....',
    '..srRRRrrbBBBbk....dbBbbB....',
    '.srRRRRrBbbkk.......iGwGi....',
    '.srRRrkbkkk.........iVGVi....',
    '.srRRrBBbBb..........iii.....',
    '.srRrkkdkk...................',
    'srRRrBbBbb...................',
    'srRRrkkdk....................',
    'srRrkbBbb....................',
    'srRrkkdk.....................',
    'srrkk.dk.....................',
    'srrk..bd.....................',
    '.srk.bbBb....................',
    '.ssk.kdbk....................',
    '..srrkkk.....................',
    '...srrrk.....................',
    '....ssrr.....................',
    '......ss.....................'];
  // her hands: bone under what is left of their coats, and a light where an eye was
  { const ink = { S: '#e6ebce', s: '#b4bf9c', d: '#5f776a', e: SOUL, a: '#33574a', b: '#2e2a20', y: COIN, w: '#7a6a48', m: '#b8b4a0', n: '#8a5f40', p: '#a8ac94', k: '#232a28', g: '#4a5450' }, C = R.COATS, set = (n, c) => { C['s_' + n] = Object.assign(c, { ink }); }; set('plum', ['#7a4650', '#56323c', '#35202a']); set('tan', ['#8e8468', '#68624e', '#444238']); set('slate', ['#587080', '#3e5260', '#283842']); set('red', ['#a8504c', '#7c363a', '#50242a']); set('bone', ['#bcc0a0', '#949a80', '#666e5c']);
    R.CREW.styx = R.CREW.pirates.map(([x, n, a, b]) => (b ? [x, n, 's_' + a, 's_' + b] : [x, n, 's_' + a])); }
  R.FLAGS.styx = () => R.flag('unferried', 10, 30, 19, (u, v, x, y) => sign(x - 13.5, y - 8.5, 0.68) || (hash(x * 7 + (y >> 1) * 31) < 0.1 ? '#34463e' : '#26322e'), { rag: 1, amp: 2.8, line: '#0a1110' });

  // =========================================================================================================
  // 2 · ALONGSIDE
  // =========================================================================================================
  // bow to the left like ours, seen at a lower angle, its whole deck in the strip above our rail (js/sea.js bakePirate: where everything is is told there). Painted once; then it bobs as one piece
  const KEEP = new Map(); if (G.Mem && G.Mem.add) G.Mem.add(() => KEEP.clear()); const keep = (k, f) => { let v = KEEP.get(k); if (!v) KEEP.set(k, (v = f())); return v; };
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const halo = (r) => keep('halo' + r, () => { const [c, g] = A.canvas(r * 2 + 1, r * 2 + 1); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y) / r; if (d > 1) continue; g.fillStyle = `rgba(90,255,190,${d < 0.3 ? 0.34 : d < 0.62 ? 0.18 : 0.08})`; g.fillRect(x + r, y + r, 1, 1); } return c; }); // (light in three clean steps)
  function bake(T) { const P = T.pirate, W = T.W, L = T.L; return keep(['wreck', W, L.RT, P.x0].join(), () => {
    const OY = 4, Hc = L.RT + OY, [c, g] = A.canvas(W, Hc), im = g.createImageData(W, Hc), d = im.data, x0 = P.x0, ry0 = P.rail, wl = L.RT - 3, FR = 1, FD = 6, YC = Math.round((FD + ry0) / 2), HZ = rgb('#3f6a62'), Hy = G.Hy, ramp = (q) => { const r = Hy.ramp(q); return Array.from(r, (z) => [z & 255, (z >> 8) & 255, (z >> 16) & 255]); };
    const DECK = ramp('#96987e'), DECK2 = ramp('#868f78'), RAIL = ramp('#8c8664'), HUL = ramp('#39443e'), BAND = ramp('#6a4338'), IN = ramp('#4e5648'), SLIME = ramp('#3c5e48'), BN = ramp('#c6d0ae');
    const put = (x, y, r, t, hz = 0) => { const yy = y + OY; if (yy < 0 || yy >= Hc || x < 0 || x >= W) return; const i = (yy * W + x) * 4, q = typeof r === 'string' ? rgb(r) : r[clamp(Math.round(t), 0, 8)]; for (let j = 0; j < 3; j++) d[i + j] = mix(q[j], HZ[j], hz); d[i + 3] = 255; };
    const bow = (x) => clamp((x0 + 34 - x) / 52, 0, 1) ** 1.6, at = (x) => { const e = bow(x); return [mix(FR, YC - 5, e), mix(FD, YC - 2, e), mix(ry0, YC + 1, e), mix(wl, YC + 12, e)]; };
    const clear = (x, r) => !P.planks.some((p) => Math.abs(p - x) < r + 7) && !P.hooks.some((h) => Math.abs(h - x) < r + 4) && !P.masts.some((m) => Math.abs(m - x) < r + 9);
    // where her deck and her side have given way: [x, half as wide]; the frames stand bare in there
    const pits = [0.13, 0.36, 0.55, 0.71, 0.93].map((f, i) => [Math.round(x0 + (W - x0) * f), 9 + (i * 5) % 5]).filter(([x]) => clear(x, 4)), gaps = [], ports = []; for (let gx = Math.ceil((x0 + 14) / 26) * 26 + 2; gx < W - 6; gx += 26) { ports.push(gx); if (hash(gx * 7) < 0.62) gaps.push([gx + 17, 4 + Math.round(hash(gx) * 3)]); }
    const bite = (x) => hash(Math.floor((x + 3) / 9) * 37 + 11) < 0.2; // (and pieces out of the rails)
    for (let x = Math.max(0, x0 - 24); x < W; x++) { if (x < x0 + 34 && bow(x) >= 0.999) continue; const [fa, fd, ry, wy] = at(x), bt = bite(x) && x > x0 + 20;
      for (let y = Math.floor(fa); y < Math.min(wl + 1, Math.ceil(wy)); y++) {
        if (y < fa + 2) { if (bt && y < fa + 1) continue; put(x, y, RAIL, y < fa + 1 ? 6 : 3, 0.25); continue; }
        if (y < fd) { const st = (x + 3) % 11 < 2; if (!st && hash((x >> 3) * 13 + 5) < 0.28) { put(x, y, '#12201d', 0, 0.2); continue; } put(x, y, st ? BN : IN, st ? 4 : 3 + (y - fa) * 0.3, 0.3); continue; } // its far bulwark: half its boards gone, the posts are bones
        if (y < ry) { const row = y - Math.floor(fd), ro = Math.floor(hash(row * 13 + 7) * 50), h1 = hash(row * 31 + Math.floor((x + ro) / 50) * 7), pit = pits.find(([p, w]) => Math.abs(x - p + (hash((row >> 1) * 5 + p) - 0.5) * 5) < w * Math.sqrt(Math.max(0, 1 - ((y - YC - 1) / 5.6) ** 2)));
          if (pit) { const k = ((x % 7) + 7) % 7, q = (YC + 5 - y) / 9 + Math.abs(x - pit[0] - 2) / (pit[1] * 1.5) + (hash((x >> 1) * 7 + y * 31) - 0.5) * 0.24; if (k === 0) put(x, y, IN, 6); else if (k === 1) put(x, y, IN, 2); else put(x, y, q < 0.3 ? '#2a9a78' : q < 0.55 ? '#145040' : '#0a1614', 0); continue; }
          let t = 3.2 + h1 * 1.9, r = h1 > 0.6 ? DECK2 : DECK; if (row % 2 === 0) t -= 1; if ((x + ro) % 50 === 0) t = 1; if (hash((x >> 2) * 17 + (row >> 1) * 57) < 0.05) { r = SLIME; t = 4; } if (y < fd + 2) t -= 1.4; if (y > ry - 2) t += 0.6; put(x, y, r, t, clamp((ry0 - y) / (ry0 - FD), 0, 1) * 0.24); continue; }
        if (y < ry + 3) { if (bt && y < ry + 2) { if (y >= ry + 1) put(x, y, HUL, 2); else put(x, y, DECK, 2); continue; } put(x, y, RAIL, y < ry + 1 ? 7 : y < ry + 2 ? 5 : 2); continue; }
        const hy = y - ry - 3, turn = x < x0 + 20 ? bow(x) * 1.6 : 0, gp = hy < 9 && gaps.find(([p, w]) => Math.abs(x - p + (hash((hy / 3 | 0) * 7 + p) - 0.5) * 5) < w * (1 - Math.abs(hy - 4.5) / 9)); // her side: strakes gone grey, a wale without its paint, holes with her frames in them, weed at the water
        if (gp) { const k = ((x % 5) + 5) % 5; if (k < 1) put(x, y, IN, 6); else if (hy % 3 === 0 && hash(hy * 3 + gp[0]) < 0.4) put(x, y, HUL, 5); else put(x, y, hy > 3 && Math.abs(x - gp[0]) < 3 ? '#1f7a5e' : '#0a1614', 0); continue; }
        let r = HUL, t = (hy % 3 === 0 ? 2.2 : 4) + (hash(hy * 17 + (x >> 5)) - 0.5) * 1.6 - turn; if (hy >= 9 && hy < 12) { r = BAND; t = hy === 9 ? 6 : hy === 11 ? 2.5 : 4; } if (y >= wy - 2 - 3 * hash((x >> 1) * 7 + 3)) { r = SLIME; t = 2.4 + hash((x >> 1) * 13 + y * 7) * 3; } put(x, y, r, t); } }
    g.putImageData(im, 0, 0); g.translate(0, OY); const box = (x, y, w, h, q) => { g.fillStyle = q; g.fillRect(Math.round(x), Math.round(y), w, h); };
    { const sx = Math.ceil(x0 + 34 - 52 * 0.999 ** (1 / 1.6)); for (let y = YC - 6; y < YC + 13; y++) { const x = sx + Math.round((y - YC + 6) * 0.35); box(x - 1, y, 3, 1, '#0a1211'); box(x, y, 1, 1, y % 4 ? '#5a5c48' : BONED); } } // (her stem)
    // gunports: the lids hang by one hinge, or are gone
    for (const gx of ports) { box(gx, ry0 + 5, 8, 6, '#060b0a'); const h = hash(gx * 3); if (h < 0.35) { box(gx, ry0 + 3, 8, 2, '#3a2c26'); box(gx, ry0 + 3, 8, 1, '#64483a'); } else if (h < 0.75) for (let i = 0; i < 8; i++) { box(gx + i, ry0 + 3 + Math.round(i * 0.45), 1, 2, '#3a2c26'); box(gx + i, ry0 + 3 + Math.round(i * 0.45), 1, 1, '#64483a'); } }
    const gun = (x, y, dn) => { box(x - 2, y + 2, 7, 2, 'rgba(4,14,12,0.4)'); box(x - 3, y - 1, 7, 4, '#101815'); box(x - 2, y, 5, 2, '#4c4a38'); box(x - 1, dn ? y + 1 : y - 4, 3, 5, '#141a1a'); box(x, dn ? y + 1 : y - 4, 1, 4, '#5c6460'); box(x + 1, dn ? y + 3 : y - 2, 1, 1, '#7a5038'); };
    for (let x = x0 + 40; x < W - 12; x += 34) { if (clear(x, 4) && !pits.some(([p]) => Math.abs(p - x) < 9)) gun(x, ry0 - 4, true); if (clear(x + 17, 4) && hash(x) < 0.7) gun(x + 17, FD + 2, false); }
    { const hx = Math.round(x0 + (W - x0) * 0.62), hy = YC - 3; box(hx + 2, hy + 6, 24, 2, 'rgba(4,14,12,0.4)'); box(hx - 1, hy - 1, 26, 8, '#0c1412'); box(hx, hy, 24, 6, '#5c5e4a'); box(hx, hy, 24, 1, '#8c8e70'); box(hx + 2, hy + 1, 20, 3, '#0f3a30'); box(hx + 5, hy + 1, 13, 3, '#1f8f6c'); box(hx + 8, hy + 2, 7, 2, SOUL); for (let x = hx + 2; x < hx + 22; x += 3) if (x !== hx + 11) box(x, hy + 1, 1, 3, '#4c5040'); } // (the hatch: a grating broken in, and what lies in her hold shines)
    { const cx = Math.round(x0 + (W - x0) * 0.18), cy = YC; box(cx - 2, cy + 2, 9, 2, 'rgba(4,14,12,0.4)'); box(cx - 4, cy - 4, 8, 7, '#0c1412'); box(cx - 3, cy - 4, 6, 6, '#565844'); box(cx - 3, cy - 4, 6, 1, '#86886a'); box(cx - 7, cy - 3, 14, 1, BONE); box(cx - 8, cy - 4, 2, 1, BONE); box(cx + 6, cy - 2, 2, 1, BONED); } // (thigh bones for capstan bars)
    const skl = (x, y) => { box(x - 2, y - 3, 5, 5, '#0c1412'); box(x - 1, y - 3, 3, 2, BONE); box(x - 1, y - 1, 3, 1, BONED); box(x - 1, y - 2, 1, 1, VOID); box(x + 1, y - 2, 1, 1, VOID); }, keg = (x, y) => { box(x - 1, y + 2, 5, 1, 'rgba(4,14,12,0.4)'); box(x - 2, y - 3, 5, 6, '#0c1412'); box(x - 1, y - 3, 3, 5, '#5e5a40'); box(x - 2, y - 1, 5, 1, '#6a4634'); box(x - 1, y - 3, 3, 1, '#8a8664'); };
    for (const [f, y, k] of [[0.09, YC + 2, 1], [0.11, YC + 5, 0], [0.46, YC + 4, 1], [0.48, YC + 1, 0], [0.5, YC + 5, 1], [0.96, YC + 3, 0], [0.3, YC + 5, 1], [0.78, YC + 5, 1]]) { const x = Math.round(x0 + (W - x0) * f); if (clear(x, 3)) (k ? skl : keg)(x, y); }
    const strand = (x, y, l, i) => { for (let j = 0; j < l; j++) box(x + Math.round(Math.sin(j * 0.6 + i) * 0.8), y + j, 1, 1, j % 3 ? WEED : WEEDD); }, lamps = [];
    // its masts: split posts hooped with iron, shrouds with half their strands gone, weed in them, a lantern on each
    for (const mx of P.masts) { for (const sd of [-1, 1]) for (const [ty, near] of [[ry0 + 1, 1], [FR + 1, 0]]) { const bx = mx + sd * (near ? 20 : 12); for (let k = 0; k < 3; k++) { if (hash(mx + k * 7 + sd * 3 + near) < 0.3) continue; const ax = mx + sd * (2 + k), b2 = bx + sd * k * 3, n = Math.ceil((ty + OY) / 1.5); for (let i = 0; i <= n; i++) { const u = i / n; box(mix(ax, b2, u), mix(-OY, ty, u), 1, 1, i % 2 ? '#3c4a3e' : '#101815'); } if (near) strand(Math.round(mix(ax, b2, 0.55)), Math.round(mix(-OY, ty, 0.55)), 5 + k * 2, k + mx); } if (near) { box(bx - 1, ry0 + 2, 6, 3, '#141a1a'); box(bx, ry0 + 2, 1, 2, '#7a5038'); } }
      box(mx - 6, YC + 3, 16, 2, 'rgba(4,14,12,0.4)'); box(mx - 8, YC - 3, 16, 7, '#0c1412'); box(mx - 7, YC - 2, 14, 5, '#4a4c3a'); box(mx - 7, YC - 2, 14, 1, '#7c7e60'); for (let k = -5; k <= 5; k += 3) box(mx + k, YC - 4, 1, 2, BONE);
      box(mx - 3, -OY, 7, YC + OY + 1, '#0a1211'); box(mx - 2, -OY, 5, YC + OY + 1, '#4e4e3c'); box(mx - 1, -OY, 1, YC + OY + 1, '#7a7a5c'); box(mx + 1, 0, 1, 6, '#1a221e'); box(mx, 5, 1, 4, '#1a221e'); box(mx - 3, 3, 7, 1, '#5a4438');
      const lx = mx + 5, ly = 3; box(lx, ly - 3, 1, 2, '#1c2420'); box(lx - 2, ly - 1, 5, 7, '#101815'); box(lx - 1, ly, 3, 5, DIM); box(lx - 1, ly + 1, 3, 3, SOUL); box(lx, ly + 1, 1, 2, '#ffffff'); box(lx - 2, ly - 1, 5, 1, '#6a6a50'); lamps.push([lx, ly + 2]); }
    // what hangs down of her sails: grey rags at the top of the picture, clear of her crew
    { const CL = ramp('#7e917a').map((q) => `rgb(${q})`); for (const mx of P.masts) for (let x = mx - 46; x <= mx + 46; x++) { if (Math.abs(x - mx) < 4 || x < x0 + 30 || x >= W) continue; const u = (x - mx) / 46, h = -OY + 5.5 - Math.abs(u) * 2 + (hash((x >> 2) * 13 + mx) - 0.4) * 5; for (let y = -OY; y < h; y++) { g.fillStyle = CL[clamp(Math.round(3.4 + Math.sin(x * 0.42 + mx) * 1.5 - (y + OY) * 0.16 - (y > h - 1.5 ? 1 : 0)), 0, 8)]; g.fillRect(x, y, 1, 1); } } }
    for (let i = 0, x = x0 + 26; x < W; x += 9 + hash(i * 3) * 20, i++) strand(Math.round(x), ry0 + 3, 3 + Math.round(hash(i * 7) * 7), i); for (let i = 0; i < 40; i++) { const x = x0 + 24 + hash(i * 5) * (W - x0 - 30), y = wl - 3 - hash(i * 9) * 7; box(x, y, 2, 1, '#bcc2a8'); box(x + (i % 2), y + 1, 1, 1, '#5c6a5a'); }
    for (const f of [0.27, 0.58, 0.97]) { const x = Math.round(x0 + (W - x0) * f); if (clear(x, 2)) { box(x - 1, ry0 - 6, 3, 1, '#6a6a50'); box(x - 1, ry0 - 5, 3, 4, '#101815'); box(x, ry0 - 5, 1, 3, SOUL); box(x, ry0 - 1, 1, 2, '#3c4438'); lamps.push([x, ry0 - 4]); } } // (and along her rail)
    return { c, OY, ports, YC, lamps }; }); }
  const jack = () => R.flag('unferriedJack', 10, 26, 15, (u, v, x, y) => sign(x - 11.5, y - 6.5, 0.56) || (hash(x * 7 + (y >> 1) * 31) < 0.1 ? '#34463e' : '#26322e'), { rag: 1, amp: 1.7, wave: 6, droop: 2, line: '#0a1110' });
  function draw(T, ctx, time) { const P = T.pirate, W = T.W, L = T.L, ry = P.rail, bob = Math.round(Math.sin(time * 1.1) * 1.2), wl = L.RT - 3, S = bake(T), FO = T.foam; ctx.drawImage(S.c, 0, bob - S.OY);
    for (const gx of S.ports) { const hot = P.recoil > 0 && Math.abs(gx + 4 - (P.lastGun || 0)) < 14, rc = hot ? 2 : 0; ctx.fillStyle = '#26302e'; ctx.fillRect(gx + 2, ry + 6 + bob + rc, 4, 6 - rc); ctx.fillStyle = hot ? SOUL : '#6a5244'; ctx.fillRect(gx + 2, ry + 11 + bob, 4, 1); }
    ctx.globalCompositeOperation = 'lighter'; S.lamps.forEach(([x, y], i) => { const q = halo(i < P.masts.length ? 13 : 8); ctx.globalAlpha = 0.72 + 0.14 * Math.sin(time * 6.3 + i * 2.3) + 0.08 * Math.sin(time * 15 + i); ctx.drawImage(q, x - (q.width >> 1), y + bob - (q.width >> 1)); }); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    { const fx = P.x0 + 18, sg = Math.sign(T.windAt(time) || 1), fb = S.YC + 2 + bob; ctx.fillStyle = '#0a1211'; ctx.fillRect(fx - 1, -4, 4, fb + 4); ctx.fillStyle = BONED; ctx.fillRect(fx, -4, 1, fb + 3); ctx.fillStyle = '#5f776a'; ctx.fillRect(fx + 1, -4, 1, fb + 3); ctx.fillStyle = '#4c5a50'; ctx.fillRect(fx - 2, fb - 1, 6, 3); R.pen(ctx, jack(), Math.floor(time * 11), sg < 0 ? fx - 1 : fx + 2, bob - 1, sg); } // (a long bone for a jackstaff)
    if (P.crew) P.crew(ctx, time, bob);
    for (let x = Math.max(0, P.x0 - 16); x < W; x += 2) { const n = Math.sin(x * 0.3 + time * 5) + Math.sin(x * 0.11 - time * 3); if (n > -0.4) { ctx.fillStyle = n > 0.8 ? FO[0] : FO[1]; ctx.globalAlpha = 0.7; ctx.fillRect(x, wl + (n > 0.6 ? 0 : 1), 2, 1); } } ctx.globalAlpha = 1; }
  // (made ahead like the rest of the ship: js/sea.js T.ready)
  { const ST0 = G.ShipTerrain; G.ShipTerrain = function (b, seed, opts) { const T = ST0(b, seed, opts); if (T && T.soul && T.pirate) { T.styxShip = (ctx, time) => draw(T, ctx, time); const r0 = T.ready; T.ready = () => [() => bake(T), jack, () => { halo(13); halo(8); }, ...((r0 && r0()) || [])]; } return T; }; }

  // =========================================================================================================
  // 3 · WHOSE TURN IT IS, AND THEIR WORDS
  // =========================================================================================================
  const soul = () => SEA.soulCrossing(), OF = { pirate_deckhand: 'styx_deckhand', pirate_musketeer: 'styx_musketeer', pirate_bosun: 'styx_bosun', pirate_captain: 'styx_captain' };
  if (G.Styx && G.Styx.late) G.Styx.late();
  SEA.STYX = Object.assign(SEA.STYX || {}, { pirates: [0.77, 0.85] }); // [health, attack]: the dead crew's share of the living one's: every one of them gets up once (the Undead's own gift, js/data.js), and with that the same crew won three fights where the living won one. So it comes to the same again (work/styx_pir.md)
  { const a0 = SEA.army; SEA.army = function (kind) { const L = a0.call(this, kind); if (kind === 'pirates' && soul()) { const [h, a] = SEA.STYX.pirates; for (const e of L) if (OF[e.card.id]) { e.card.id = OF[e.card.id]; e.card.alphaHp = (e.card.alphaHp || 1) * h; e.card.alphaAtk = (e.card.alphaAtk || 1) * a; } } return L; }; }
  const turn = (o, k, dead) => { const live = o[k]; Object.defineProperty(o, k, { get: () => (soul() ? dead : live), configurable: true, enumerable: true }); }, KP = SEA.kinds.pirates;
  turn(KP, 'title', 'Raid of the Dead!'); turn(KP, 'won', 'The dead lie down'); turn(KP, 'lost', 'Overrun by the dead'); turn(KP, 'lostSub', 'They count out your coffers as their fare and drift off; the ship is still yours.');
  SEA.SOULTXT = Object.assign(SEA.SOULTXT || {}, { pirates: ['A wreck rises out of the mist!', 'Dead pirates come alongside, still short of the ferryman\'s fare.', 'To arms!'] });
  { const s0 = SEA.soulLoot; SEA.soulLoot = (kind, won, L) => (kind === 'pirates' ? (won ? ['Plunder from the Unferried', 'Every coin they ever stole for the ferryman, and a wet hold full of loot'] : ['Driven Off', 'The dead take your coffers for their fare']) : s0 ? s0(kind, won, L) : null); }
  { const l0 = SEA.loot; SEA.loot = function () { const L = l0.call(this); if (L && L.lines && soul()) for (const q of L.lines) if (q[0] === 'The pirates plunder your coffers') q[0] = 'The dead take your coffers for their fare'; return L; }; }
  const CREW = ['Your fare!', 'Pay up!', 'Cold...', 'A coin!', 'Aaaarrr...']; for (const k in OF) G.UNITS[OF[k]].shout = (boss) => (boss ? 'PAY THE FARE!' : CREW[(Math.random() * CREW.length) | 0]);
})();
