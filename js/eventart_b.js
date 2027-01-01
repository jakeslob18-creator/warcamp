// ===== WARCAMP — event illustrations II: the rotten bridge, the plague village, the trickster's tent, the rustling bush and
// the drunk dwarf's tavern, painted the way the old coinflip goblin is: one hour, one light, and somebody close to us =====
// Everything is drawn on the same 100 x 64 low-res canvas (with 16 rows of sky above, y -16..0; the trickster and the bush
// show no headroom). What stands still is painted once into a cached canvas (G.EventArt.spr); only the living bits are drawn
// every frame. The scenes themselves (words, choices, outcomes) stay in js/events.js and js/bush.js, which call in here.
(() => {
  const { spr, R, P, E, L, Q, limb, bulge, outline } = G.EventArt;
  const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const full = (key, paint) => spr(key, 100, 80, (g) => { g.translate(0, 16); paint(g); }); // a whole still picture, in scene coordinates
  const put = (g, cv) => g.drawImage(cv, 0, -16);
  const bands = (g, cols, y0, y1) => { const n = cols.length; for (let i = 0; i < n; i++) R(g, 0, Math.floor(y0 + ((y1 - y0) * i) / n), 100, Math.ceil((y1 - y0) / n) + 1, cols[i]); };
  const dots = (g, list, col, dx = 0, dy = 0) => { for (const [x, y] of list) P(g, x + dx, y + dy, col); };
  const glow = (c, x, y, r, col, a) => { const gr = c.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0)); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); };
  // how long an outcome has stood (a kept one that comes back after a reload plays its little ending once more)
  const seen = new WeakMap(); const since = (res, t) => { if (!seen.has(res)) seen.set(res, t); return Math.max(0, t - seen.get(res)); };
  const blink = (t, every, len = 0.14, off = 0) => ((t + off) % every) < len;

  // =================================================================================================================
  //  THE ROTTEN BRIDGE — the hour before dawn at the bottom of a foggy gorge. The ferryman stands in the bow of his
  //  boat, close to us; the lantern on his boathook lights half of a gaunt face, and one hand is out for the fare. High
  //  above him the bridge hangs black against the first light. res: paid (coins on his palm) | crossed (planks rain
  //  down, small figures hurry over) | fallen (the ropes part, something splashes, he looks away)
  // =================================================================================================================
  const LAMP = [75, 11]; // the lantern's flame
  const gorge = () => full('b:gorge', (g) => {
    bands(g, ['#1a323f', '#23414c', '#33585e', '#4c7472', '#719184', '#9caf95', '#c3c5a0'], -16, 42);
    dots(g, [[31, -14], [58, -12], [83, -15]], '#a9c4bd'); P(g, 66, -9, '#f2f4dc'); // the last stars, and the morning star
    // the gorge behind: walls paling into the fog, one behind the other
    Q(g, [[0, -2], [19, -2], [22, 6], [20, 16], [27, 28], [30, 44], [0, 44]], '#4a6f6e'); Q(g, [[100, -3], [82, -3], [79, 8], [81, 18], [75, 30], [72, 44], [100, 44]], '#4a6f6e');
    Q(g, [[0, -5], [13, -5], [16, 3], [13, 13], [19, 24], [17, 34], [22, 46], [0, 46]], '#294851'); Q(g, [[100, -6], [88, -6], [86, 4], [89, 13], [83, 24], [85, 35], [79, 46], [100, 46]], '#294851');
    // the near walls: black, split, wet
    Q(g, [[0, -7], [9, -7], [12, 1], [8, 12], [12, 22], [9, 33], [14, 47], [0, 47]], '#101d25'); Q(g, [[100, -8], [92, -8], [90, 2], [94, 12], [89, 24], [92, 34], [87, 47], [100, 47]], '#101d25');
    for (const [x0, y0, x1, y1] of [[2, -4, 5, 6], [6, 2, 4, 14], [3, 16, 8, 24], [5, 27, 3, 38], [9, 36, 11, 45], [96, -4, 94, 5], [98, 8, 96, 18], [93, 22, 96, 32], [91, 38, 94, 45]]) L(g, x0, y0, x1, y1, '#1c313b');
    for (const [x, y] of [[11, 0], [11, 1], [10, 6], [9, 10], [11, 21], [10, 28], [12, 40], [13, 44]]) P(g, x, y, '#3f6468');
    // dead firs on both brinks
    const fir = (x, y, h, col) => { L(g, x, y - h, x, y, col); for (let k = 2; k < h; k += 2) { const w = Math.min(4, 1 + ((k / 2.4) | 0)); L(g, x - w, y - h + k + 1, x, y - h + k, col); L(g, x + w, y - h + k + 1, x, y - h + k, col); } };
    fir(3, -6, 9, '#0c161d'); fir(8, -6, 6, '#0c161d'); fir(95, -7, 9, '#0c161d'); fir(99, -7, 7, '#0c161d'); fir(17, -3, 5, '#294851'); fir(84, -4, 6, '#294851');
    // the river: slow and black, with the sky lying in it
    R(g, 0, 43, 100, 21, '#1a343d'); R(g, 14, 43, 74, 2, '#8fa891'); R(g, 14, 45, 73, 2, '#55797a'); R(g, 10, 47, 80, 3, '#2f535a'); R(g, 0, 58, 100, 6, '#10222a');
    for (const [x, y, w] of [[60, 48, 9], [82, 49, 6], [52, 51, 7], [76, 53, 10], [90, 56, 8], [57, 56, 6], [4, 50, 6]]) R(g, x, y, w, 1, '#47706f');
  });
  // the bridge, deck and ropes; whole or parted in the middle (hang: how far the two halves have swung down, 0..1)
  const deckY = (x) => -6 + Math.sin(((x - 11) / 79) * Math.PI) * 6;
  const bridgeWhole = (g, t, gone) => { const K = '#0b151b', sway = Math.sin(t * 0.9) * 0.7;
    for (let x = 11; x <= 90; x++) { const m = Math.sin(((x - 11) / 79) * Math.PI), dy = m * sway; P(g, x, deckY(x) - 7 + m * 1.5 + dy, K); if ((x - 13) % 12 === 0) { R(g, x, deckY(x) - 8 + m * 1.5 + dy, 1, 9, K); } } // the hand rope and its hangers
    for (let i = 0; i < 20; i++) { const x = 11 + i * 4, m = Math.sin(((x - 9) / 79) * Math.PI), y = Math.round(deckY(x + 1) + m * sway); R(g, x, y, 4, 1, K); if (gone.includes(i)) continue; R(g, x, y - 1 + (hash(i) > 0.75 ? 1 : 0), 3, 3, K); P(g, x + 1, y - 1, '#2b4a50'); }
    const s2 = Math.sin(t * 1.3) * 1; for (const [i, len] of [[8, 6], [12, 4], [4, 3]]) { const x = 12 + i * 4, y = deckY(x) + 2; L(g, x, y, x + s2, y + len, K); if (i === 8) R(g, x - 1 + s2, y + len, 3, 1, K); } }; // rags of rope and a hanging plank
  const bridgeBroken = (g, t, k) => { const K = '#0b151b', a = 1 - Math.min(1, k), sw = Math.sin(t * 1.7) * 1.2; // two ladders now, swinging against the walls
    for (const [x0, d, n] of [[11, 1, 11], [90, -1, 9]]) { let px0 = null; for (let i = 0; i < n; i++) { const q = i / 10, x = (x0 + d * i * 3.6) * a + (x0 + d * (2 + Math.sin(q * 2.4) * 2.4 + q * sw)) * (1 - a), y = (-6 + q * 6) * a + (-5 + i * 3) * (1 - a), w = 2 + (1 - a);
      if (px0) { L(g, px0[0] - w, px0[1], x - w, y, K); L(g, px0[0] + w, px0[1] - 5 * a, x + w, y - 5 * a, K); } if (i !== 4 && i !== 7) { R(g, x - w - 1, y, w * 2 + 3, 2, K); P(g, x, y, '#2b4a50'); } else P(g, x + w - 1, y, K); if (i === n - 1) { L(g, x - w, y, x - w + sw, y + 6, K); L(g, x + w, y, x + w + sw, y + 4, K); } px0 = [x, y]; } } };
  // the ferryman: hood, half-lit face, a beard thin as fog, a string of old fares round his neck
  const SKF = ['#2e2529', '#5a3f3a', '#96684a', '#cf9a63', '#f3cd92'], CLK = ['#0c1319', '#17232a', '#24353a', '#3a4a46'];
  const ferryman = (hand) => spr(`b:ferryman:${hand}`, 100, 80, (g) => { g.translate(0, 16);
    // the cloak: a black heap of oilskin, its edge caught by the lantern
    Q(g, [[8, 64], [10, 44], [15, 33], [24, 27], [42, 27], [50, 33], [54, 44], [56, 64]], CLK[1]); Q(g, [[8, 64], [10, 44], [15, 33], [22, 28], [26, 34], [22, 64]], CLK[0]);
    Q(g, [[40, 29], [50, 33], [54, 44], [56, 64], [46, 64], [46, 44]], CLK[2]); L(g, 49, 32, 54, 44, '#8d6a3e'); L(g, 54, 45, 56, 63, '#6d5233'); L(g, 48, 32, 52, 40, CLK[3]);
    for (const [x0, y0, x1, y1] of [[29, 36, 26, 63], [36, 40, 35, 63], [43, 40, 45, 63], [18, 38, 15, 62]]) L(g, x0, y0, x1, y1, CLK[0]); for (const [x0, y0, x1, y1] of [[37, 41, 36, 60], [44, 41, 46, 60]]) L(g, x0, y0, x1, y1, CLK[3]);
    Q(g, [[12, 35], [22, 28], [31, 33], [42, 28], [51, 35], [48, 42], [43, 38], [38, 44], [32, 39], [26, 44], [21, 39], [15, 43]], CLK[2]); Q(g, [[12, 35], [22, 28], [27, 32], [24, 42], [21, 39], [15, 43]], CLK[1]); L(g, 43, 30, 50, 35, '#a07a48'); L(g, 38, 43, 42, 38, CLK[3]); // a torn cape over it
    // the hood: its peak fallen back, the mouth of it open toward the light
    Q(g, [[17, 30], [18, 14], [15, 8], [21, 8], [27, 3], [35, 2], [41, 5], [43, 9], [41, 12], [40, 26], [42, 31], [34, 34]], CLK[1]); Q(g, [[17, 30], [18, 14], [15, 8], [21, 8], [26, 5], [24, 16], [26, 31]], CLK[0]); Q(g, [[27, 4], [35, 2], [41, 5], [43, 9], [36, 6], [30, 8]], CLK[2]); L(g, 36, 2, 42, 6, '#a07a48'); P(g, 43, 8, '#c8995a'); L(g, 29, 5, 34, 3, CLK[3]);
    Q(g, [[28, 10], [35, 6], [41, 8], [42, 12], [41, 26], [38, 31], [30, 28], [27, 18]], '#0a0d11'); // the dark inside it
    // the face: three quarters toward the lantern: a long bony nose, a sunk cheek, a jaw like a spade
    Q(g, [[32, 10], [38, 8], [43, 10], [44, 14], [45, 17], [45, 22], [43, 27], [38, 28], [33, 23], [31, 16]], SKF[1]); Q(g, [[36, 9], [42, 9], [44, 13], [45, 17], [45, 21], [43, 26], [39, 27], [37, 22], [38, 17]], SKF[2]); Q(g, [[39, 9], [42, 9], [44, 13], [43, 14], [39, 13]], SKF[3]); R(g, 41, 10, 2, 1, SKF[4]);
    L(g, 34, 11, 38, 10, SKF[0]); L(g, 38, 12, 42, 11, SKF[2]); L(g, 34, 12, 37, 12, SKF[0]); // the wrinkles of his brow
    Q(g, [[32, 19], [36, 20], [38, 25], [35, 25]], SKF[0]); P(g, 37, 21, SKF[0]); // the hollow of his cheek
    P(g, 40, 21, SKF[3]); P(g, 41, 20, SKF[4]); P(g, 42, 20, SKF[3]); L(g, 38, 18, 40, 19, SKF[1]); // the cheekbone, lit; the bag under his eye
    // hands: the far one round the boathook, the near one out, palm up
    L(g, 65, 64, 66, -10, '#3a281c'); L(g, 66, 64, 67, -10, '#8a6238'); for (const y of [2, 14, 40, 52]) P(g, 66, y, '#54391f'); L(g, 67, -10, 74, -10, '#6a6e6c'); L(g, 67, -11, 73, -11, '#a9a68c'); P(g, 75, -9, '#6a6e6c'); P(g, 75, -8, '#6a6e6c'); L(g, 66, -12, 66, -15, '#8d9088'); // the boathook: ash wood, an iron crook
    limb(g, 47, 35, 4.2, 60, 31, 3, [CLK[2], CLK[3], CLK[1], CLK[0]]); L(g, 49, 31, 60, 28, '#a07a48'); Q(g, [[58, 28], [62, 28], [62, 34], [58, 35]], CLK[0]); // the sleeve
    R(g, 63, 27, 6, 7, SKF[1]); R(g, 64, 27, 5, 6, SKF[2]); for (const y of [27, 29, 31]) { R(g, 64, y, 5, 1, SKF[3]); P(g, 68, y, SKF[4]); } P(g, 63, 28, SKF[3]);
    if (hand === 'open' || hand === 'paid') { limb(g, 38, 42, 4.4, 48, 47, 3.2, [CLK[2], CLK[3], CLK[1], CLK[0]]); L(g, 40, 38, 48, 43, '#8d6a3e'); Q(g, [[46, 43], [51, 44], [51, 51], [45, 50]], CLK[0]); // the near arm
      Q(g, [[50, 45], [56, 45], [62, 43], [64, 44], [61, 47], [56, 50], [50, 50]], SKF[1]); Q(g, [[51, 45], [56, 45], [62, 43], [63, 44], [57, 47], [51, 48]], SKF[3]); L(g, 52, 45, 56, 45, SKF[4]); L(g, 58, 44, 62, 43, SKF[4]); L(g, 56, 48, 61, 46, SKF[2]); L(g, 53, 43, 55, 41, SKF[2]); P(g, 56, 41, SKF[4]); P(g, 55, 42, SKF[3]); // long fingers, a thumb
      if (hand === 'paid') { for (const [x, y] of [[53, 44], [56, 44], [59, 43], [55, 43], [57, 42]]) { R(g, x, y, 3, 1, '#c89a1a'); P(g, x, y, '#ffd23a'); } P(g, 57, 42, '#fff6c0'); } }
    else { limb(g, 40, 41, 4.6, 46, 52, 3.4, [CLK[2], CLK[3], CLK[1], CLK[0]]); L(g, 44, 41, 49, 51, '#6d5233'); Q(g, [[43, 52], [50, 52], [49, 57], [44, 57]], SKF[1]); R(g, 47, 53, 3, 3, SKF[2]); P(g, 49, 53, SKF[3]); } // the hand let fall
    outline(g, 100, 80, '#070c10');
    // the fares he has kept: old coins on a string
    for (const [x, y, c] of [[27, 36, '#6a4c1c'], [30, 39, '#8a6420'], [33, 41, '#a87c28'], [37, 41, '#d8a838'], [40, 39, '#ffd66a'], [42, 36, '#ffe9a0']]) { P(g, x, y, c); P(g, x + 1, y, c); P(g, x, y + 1, c); }
  });
  const boat = () => full('b:boat', (g) => { const W = ['#0a1015', '#1d1a19', '#3a2c22', '#5c4229', '#94683a'];
    Q(g, [[0, 55], [40, 57], [70, 56], [84, 49], [90, 41], [93, 41], [92, 50], [86, 60], [82, 64], [0, 64]], W[1]); Q(g, [[40, 58], [70, 57], [84, 50], [90, 42], [91, 48], [85, 58], [79, 64], [42, 64]], W[2]); L(g, 42, 57, 70, 56, W[4]); L(g, 70, 56, 84, 49, W[4]); L(g, 84, 49, 91, 41, '#c98f4e'); L(g, 0, 55, 40, 57, W[2]); // the gunwale, lit toward the prow
    L(g, 44, 61, 72, 60, W[1]); L(g, 72, 60, 86, 53, W[1]); P(g, 91, 40, '#f0c070'); P(g, 92, 40, W[3]); R(g, 77, 55, 1, 1, W[0]); R(g, 66, 58, 1, 1, W[0]); R(g, 54, 59, 1, 1, W[0]);
    outline(g, 100, 80, '#070c10'); });
  const away = () => { const l = G.EvLand && G.EvRoads ? G.EvLand.of() : 'forest'; return l === 'forest' ? null : l; }; // another land than the Whisperwood: js/eventart_roads.js, js/eventart_plague.js
  const bridge = (g, t, x, res) => { const l = away(); if (l) return G.EvRoads.bridge(g, t, l, res);
    const paid = res && res.bad && !res.card, fell = res && res.card, made = res && res.good, T = res ? since(res, t) : 0;
    put(g, gorge());
    if (fell) bridgeBroken(g, t, Math.min(1, Math.max(0, (T - 0.15) / 0.7) ** 2)); else bridgeWhole(g, made ? t * 2 : t, made ? [6, 10, 11, 14, 15] : [10, 14]);
    if (made && T < 5) for (let i = 0; i < 4; i++) { const wx = 8 + ((T * 24 + i * 8) % 110); if (T * 24 + i * 8 < 110 && wx > 11 && wx < 88) { const wy = Math.round(deckY(wx)), st = ((T * 8 + i) | 0) % 2; R(g, wx, wy - 4, 2, 3, '#0b151b'); P(g, wx + (st ? 0 : 1), wy - 5, '#0b151b'); P(g, wx + (st ? -1 : 2), wy - 1, '#0b151b'); L(g, wx + 2, wy - 7, wx + 2, wy - 2, '#0b151b'); if (i % 2 === 0) { P(g, wx + 2, wy - 8, '#fff0b0'); P(g, wx + 2 - (st ? 1 : 0), wy - 9, '#ffb040'); P(g, wx + 3, wy - 8, '#e07a2a'); } } } // your army, very small, hurrying over
    const fall = made ? (T % 2.6) / 1.1 : 2; if (fall < 1) { const fx = [49, 37, 66][((T / 2.6) | 0) % 3], fy = 1 + fall * fall * 44; L(g, fx - 1, fy, fx + 1, fy + (((T * 9) | 0) % 2 ? 1 : -1), '#0b151b'); } // planks still coming down
    if (fell && T < 1.35 && T > 0.2) { const q = (T - 0.2) / 1.15, fy = q * q * 45; R(g, 77, fy, 3, 3, '#0b151b'); P(g, 76 + ((T * 12) | 0) % 2 * 4, fy + 1, '#0b151b'); P(g, 78, fy - 1, '#0b151b'); }
    // fog, in long torn strips, drifting two ways
    for (let i = 0; i < 6; i++) { const w = 22 + hash(i) * 24, sp = (i % 2 ? 1 : -1) * (1.1 + hash(i + 4)), fx = ((hash(i + 9) * 150 + t * sp) % 150 + 150) % 150 - 40, fy = 27 + i * 3; R(g, fx, fy, w, 1, i < 3 ? '#a3b59b' : '#86a192'); R(g, fx + 5, fy + 1, w - 12, 1, i < 3 ? '#8fa892' : '#7c998c'); }
    // the lantern's light on the water, broken into bars
    for (let i = 0; i < 8; i++) { const y = 46 + i * 2, w = 3 + hash(i + 20) * 7 + Math.sin(t * 2.3 + i * 1.9) * 2; R(g, 78 - w / 2 + Math.sin(t * 1.4 + i) * 1.4, y, w, 1, i < 2 ? '#ffe09a' : i < 5 ? '#e0a050' : '#9a6a3a'); }
    if (fell && T > 1.2) { const q = T - 1.2; for (let i = 0; i < 3; i++) { const rr = ((q * 0.5 + i / 3) % 1) * 11, a = q < 6 ? 1 : 0.6; if (a) { P(g, 78 - rr, 47, '#a9c4bd'); P(g, 78 + rr, 47, '#a9c4bd'); R(g, 78 - rr * 0.6, 46 - rr * 0.14, 2, 1, '#7c9f9c'); R(g, 77 + rr * 0.6, 48 + rr * 0.14, 2, 1, '#7c9f9c'); } } if (q < 0.7) for (let i = 0; i < 7; i++) P(g, 78 + (i - 3) * q * 9, 46 - Math.sin((q / 0.7) * Math.PI) * (5 + hash(i) * 6), '#dfe8d8');
      const b = Math.sin(t * 1.5) > 0 ? 0 : 1; if (q > 0.9) { E(g, 82, 50 + b, 2.4, 1.6, '#8a9490'); R(g, 80, 51 + b, 6, 1, '#4c5a5a'); P(g, 81, 49 + b, '#ffe09a'); } } // rings on the water; only a helmet came up
    // --- him, breathing, the boat rocking under him ---
    const by = Math.sin(t * 1.15) > 0.35 ? 1 : 0; const hand = fell ? 'down' : paid ? 'paid' : made ? 'down' : 'open';
    g.drawImage(ferryman(hand), 0, -16 + by); ferryFace(g, t, by, { fell, paid, made, T });
    g.drawImage(boat(), 0, -16 + (Math.sin(t * 1.15 - 0.8) > 0.35 ? 1 : 0)); ferryLamp(g, t, by);
  };
  const ferryFace = (g, t, by, { fell, paid, made, T }) => {
    // the eyes: the near one is blind, white as a fish's; the far one is on you (or on the bridge, or on the money)
    { const y = 15 + by, shut = blink(t, 5.3) || (fell && T > 1.5); R(g, 33, y - 2, 5, 1, SKF[0]); R(g, 33, y - 1, 4, 2, '#16100f'); if (!shut) { R(g, 34, y - 1, 3, 2, '#8d938c'); P(g, 35, y - 1, '#c9cec0'); } else R(g, 33, y, 4, 1, SKF[1]);
      R(g, 41, y - 3, 4, 1, '#d8cfae'); P(g, 40, y - 2, '#a59b80'); R(g, 34, y - 3, 4, 1, '#6d6a60'); P(g, 38, y - 2, '#6d6a60'); // brows like frayed rope
      R(g, 41, y - 1, 4, 2, '#16100f'); if (!shut) { R(g, 41, y - 1, 3, 2, '#ffe7a0'); const up = made && T < 4.5, lx = up || paid ? 42 : Math.sin(t * 0.6) > 0.2 ? 42 : 41; R(g, lx, y - 1 + (paid ? 1 : 0), 1, up ? 1 : paid ? 1 : 2, '#1a1010'); } else R(g, 41, y, 3, 1, SKF[2]);
      // the nose: long, bony, broken once, a drop at its end
      Q(g, [[38, y - 1], [41, y - 1], [43, y + 2], [49, y + 5], [50, y + 7], [47, y + 9], [40, y + 7], [38, y + 5]], SKF[1]); Q(g, [[39, y - 1], [41, y - 1], [43, y + 2], [48, y + 5], [49, y + 7], [46, y + 7], [41, y + 6]], SKF[3]); L(g, 41, y, 43, y + 2, SKF[4]); L(g, 44, y + 3, 48, y + 5, SKF[4]); P(g, 42, y + 7, SKF[0]); P(g, 44, y + 7, SKF[0]); P(g, 47, y + 8, SKF[0]); P(g, 45, y + 5, '#c0685a'); { const d = (t * 0.45) % 1; if (d < 0.8) P(g, 49, y + 8 + (d > 0.7 ? 1 : 0), '#d8f0f0'); }
      // the mouth: a crooked line, one gold tooth
      if (fell) { L(g, 38, y + 10, 43, y + 10, '#1a1010'); P(g, 37, y + 11, '#1a1010'); P(g, 44, y + 11, '#1a1010'); } else { L(g, 37, y + 9, 43, y + 10, '#1a1010'); P(g, 44, y + 9, '#1a1010'); if (paid) { R(g, 39, y + 10, 5, 1, '#1a1010'); P(g, 39, y + 9, '#d8cfae'); P(g, 41, y + 10, '#e8dfc0'); } P(g, 42, y + 10, '#ffd23a'); if (paid && Math.sin(t * 2) > 0.8) P(g, 42, y + 9, '#fff6c0'); }
      // the beard: thin, long, combed by the wind off the river
      const w = Math.sin(t * 0.9) * 1.2; Q(g, [[34, y + 9], [38, y + 11], [43, y + 11], [44, y + 14], [43, y + 20], [42 + w, y + 27], [39 + w, y + 22], [36, y + 17]], '#8b8674'); for (const [x0, y0, x1, y1, c0] of [[35, 10, 38, 18, '#5d5a50'], [37, 12, 39, 22, '#77725f'], [39, 12, 41, 27, '#b8b094'], [41, 12, 42, 26, '#e9dfb8'], [43, 12, 43, 20, '#fff0c4'], [40, 14, 40, 22, '#77725f']]) L(g, x0, y + y0, x1 + (y1 > 20 ? w : w * 0.4), y + y1, c0); L(g, 44, y + 11, 46 + w * 0.5, y + 14, '#d8cfae'); }
  };
  const ferryLamp = (g, t, by) => {
    // the lantern on its crook, swinging a little; a moth that will not leave it alone
    { const s = Math.round(Math.sin(t * 1.3) * 1.2), [lx, ly] = [LAMP[0] + s, LAMP[1] + by]; L(g, 75, -7 + by, lx, ly - 9, '#4a4e4c'); R(g, lx - 2, ly - 8, 5, 1, '#8d9088'); R(g, lx - 3, ly - 7, 7, 2, '#33332f'); R(g, lx - 3, ly - 7, 7, 1, '#6a6656'); R(g, lx - 3, ly - 5, 7, 8, '#7a3c14'); R(g, lx - 2, ly - 5, 5, 8, '#ffb040'); R(g, lx - 1, ly - 3, 3, 6, '#ffe28a'); const f = Math.sin(t * 11) + Math.sin(t * 7.3); R(g, lx, ly - 3 - (f > 0.6 ? 1 : 0), 1, 5, '#fffbe0');
      R(g, lx - 3, ly - 5, 1, 8, '#2a2a26'); R(g, lx + 3, ly - 5, 1, 8, '#2a2a26'); R(g, lx - 3, ly + 3, 7, 2, '#33332f'); R(g, lx - 3, ly + 3, 7, 1, '#6a6656');
      const mx = lx + Math.sin(t * 2.1) * 8, my = ly - 2 + Math.sin(t * 3.3 + 1) * 5; P(g, mx, my, '#fff0c4'); if (Math.sin(t * 24) > 0) { P(g, mx - 1, my - 1, '#d8c79a'); P(g, mx + 1, my - 1, '#d8c79a'); } }
  };
  const bridgeLight = (c, L0, t) => { const l = away(); if (l) return G.EvRoads.bridgeLight(c, L0, t, l); const s = Math.round(Math.sin(t * 1.3) * 1.2); glow(c, L0.ax + (LAMP[0] + s) * 3, L0.ay + (LAMP[1] + L0.oy) * 3, 84 + Math.sin(t * 9) * 4 + Math.sin(t * 5.7) * 3, 'rgba(255,170,70,A)', 0.34); };

  // =================================================================================================================
  //  THE PLAGUE VILLAGE — a sickly yellow evening. Crooked roofs with thin smoke, the cart that goes round for the dead,
  //  one window lit and somebody's shadow in it. The plague doctor stands close, holding up a lantern of green fire; it
  //  burns in both his glasses, and behind one of them there is an eye, red and very tired.
  //  res: tended (the door stands open, someone waves; he lifts his hat) | round (he watches you go; lights in the marsh)
  // =================================================================================================================
  const FIRE = [44, 54]; // the green flame
  const village = (open) => full(`b:village:${open}`, (g) => { const K = '#14150d', K2 = '#1f2012';
    bands(g, ['#20230f', '#343712', '#525318', '#7b7422', '#a8942f', '#cdb545'], -16, 40);
    E(g, 40, 21, 7.5, 7.5, '#d9c65c'); E(g, 40, 21, 6, 6, '#ece08a'); R(g, 31, 19, 9, 1, '#b8a43c'); R(g, 38, 23, 12, 1, '#cdb545'); R(g, 33, 26, 14, 1, '#b8a43c'); // the sun, going down like a boil
    // far roofs and a church with a crooked spire, thin in the haze
    const F = '#6b6420'; Q(g, [[0, 40], [0, 30], [5, 26], [9, 31], [14, 31], [18, 35], [27, 35], [31, 30], [36, 34], [47, 34], [47, 22], [51, 8], [54, 22], [54, 34], [56, 31], [62, 27], [68, 33], [80, 30], [88, 25], [96, 31], [100, 30], [100, 41], [0, 41]], F); R(g, 50, 4, 1, 5, F); R(g, 49, 6, 3, 1, F); R(g, 50, 25, 2, 3, '#a8942f');
    R(g, 0, 39, 100, 25, '#24230f'); R(g, 0, 39, 100, 1, '#6d6622'); R(g, 0, 40, 100, 2, '#3a3816');
    // the near house, black against it: sagging thatch, a leaning chimney, one window alight
    /* (all of it in the picture: user, 31 Dec: "Ensure the plague villiage event art doesnt cut the side of the house off in the background") */ Q(g, [[2, 24], [10, 6], [23, 5], [33, 24], [31, 26], [4, 26]], K); Q(g, [[10, 6], [23, 5], [25, 9], [8, 10]], '#2c2c14'); for (const [x0, y0, x1, y1] of [[10, 8, 6, 23], [14, 7, 13, 24], [18, 7, 19, 24], [22, 7, 27, 23]]) L(g, x0, y0, x1, y1, '#262712'); L(g, 23, 5, 33, 24, '#7b7422'); L(g, 22, 5, 10, 6, '#525318'); L(g, 9, 7, 2, 23, '#3a3b16');
    Q(g, [[18, 6], [18, -2], [23, -3], [23, 8]], K); R(g, 17, -3, 7, 2, K2); R(g, 23, -1, 1, 6, '#525318');
    R(g, 5, 25, 23, 24, K); R(g, 5, 25, 23, 1, '#0c0d07'); R(g, 27, 26, 1, 22, '#4a4a18'); R(g, 5, 26, 1, 22, '#262712'); L(g, 7, 38, 14, 47, '#262712'); L(g, 6, 36, 27, 36, '#262712'); R(g, 15, 26, 1, 22, '#262712'); R(g, 3, 48, 4, 1, '#1a1a0c'); R(g, 1, 45, 2, 4, '#17180d'); R(g, 1, 45, 2, 1, '#3a3816'); /* (a water butt by its corner) */
    R(g, 7, 28, 8, 8, '#0c0d07'); R(g, 8, 29, 6, 6, '#e8a83a'); R(g, 8, 29, 6, 2, '#c07a24'); R(g, 9, 33, 4, 2, '#ffd670'); // the window
    if (open) { R(g, 17, 33, 9, 16, '#0c0d07'); R(g, 18, 34, 7, 14, '#e8a83a'); R(g, 18, 34, 7, 4, '#c07a24'); R(g, 20, 42, 4, 6, '#ffd670'); Q(g, [[17, 49], [26, 49], [33, 56], [13, 56]], '#4c431a'); Q(g, [[19, 49], [25, 49], [29, 54], [17, 54]], '#7a6426'); }
    else { R(g, 17, 33, 9, 16, '#0c0d07'); R(g, 18, 34, 7, 14, '#2c2814'); L(g, 21, 34, 21, 47, '#1a180c'); L(g, 19, 36, 23, 42, '#a8302a'); L(g, 24, 36, 19, 43, '#a8302a'); P(g, 21, 44, '#7a2420'); P(g, 21, 45, '#7a2420'); } // the red cross on the door
    // the road, wet, with the sky in its ruts
    Q(g, [[26, 41], [46, 41], [66, 64], [0, 64]], '#302e14'); for (const [x0, y0, x1, y1] of [[36, 43, 26, 63], [41, 43, 45, 63]]) { L(g, x0, y0, x1, y1, '#7b7422'); L(g, x0 + 1, y0, x1 + 1, y1, '#4c4a1a'); } for (const [x, y, w] of [[8, 58, 5], [50, 60, 6], [18, 61, 4], [56, 52, 4]]) R(g, x, y, w, 1, '#4c4a1a');
    // the cart that goes round: a tall wheel, a heap under sacking, feet
    Q(g, [[30, 37], [49, 35], [50, 38], [31, 40]], K); L(g, 30, 36, 49, 34, '#5a5420'); L(g, 48, 36, 57, 41, K); L(g, 48, 37, 57, 42, K); Q(g, [[31, 37], [32, 31], [36, 28], [42, 29], [48, 35]], '#4a4522'); Q(g, [[31, 37], [32, 31], [36, 28], [36, 35]], '#7a7236'); L(g, 36, 28, 42, 29, '#b8aa52'); L(g, 38, 30, 41, 35, '#26240f'); L(g, 43, 30, 45, 34, '#26240f');
    for (const [x, y] of [[28, 34], [28, 36]]) { R(g, x, y, 3, 1, '#a8a468'); P(g, x, y - 1, '#c9c486'); } R(g, 45, 36, 1, 4, '#a8a468'); P(g, 45, 40, '#8a864e'); // two feet and a hand
    E(g, 38, 42, 5.6, 5.6, K); E(g, 38, 42, 4, 4, '#3a3816'); L(g, 38, 37, 38, 47, K); L(g, 33, 42, 43, 42, K); L(g, 35, 39, 41, 45, K); L(g, 41, 39, 35, 45, K); P(g, 38, 42, '#8a7f2c'); R(g, 36, 36, 5, 1, '#8a7f2c'); R(g, 33, 48, 11, 1, '#1c1b0b');
  });
  const COAT = ['#0d0e10', '#191a1c', '#27292a', '#3b3f3c'], RIM = '#6fae4c', RIM2 = '#b6f07a', BONE = ['#4e4a36', '#8a8160', '#bdb48c', '#e2dbb4', '#f6f2d4'], HIDE = ['#1c1510', '#3a2a1c', '#5c4329', '#86653c'];
  const plagueDoc = (hat) => spr(`b:doctor:${hat}`, 100, 80, (g) => { g.translate(0, 16);
    // the coat: waxed black cloth to the ground, a cape on it, the green light down its near edge
    Q(g, [[58, 64], [60, 46], [62, 34], [68, 28], [84, 28], [92, 35], [97, 48], [99, 64]], COAT[1]); Q(g, [[82, 30], [92, 35], [97, 48], [99, 64], [86, 64], [86, 44]], COAT[0]); Q(g, [[60, 48], [63, 36], [68, 32], [67, 46], [66, 64], [58, 64]], COAT[2]);
    Q(g, [[59, 41], [64, 30], [72, 27], [84, 27], [92, 33], [97, 44], [92, 41], [87, 46], [80, 42], [73, 46], [67, 41]], COAT[2]); Q(g, [[82, 27], [92, 33], [97, 44], [92, 41], [87, 46], [81, 42]], COAT[1]); L(g, 59, 40, 64, 30, RIM); L(g, 60, 42, 58, 62, '#3f6334'); L(g, 65, 30, 69, 28, '#3f6334'); L(g, 73, 45, 79, 42, '#0a0a0c');
    for (const [x0, y0, x1, y1] of [[71, 47, 69, 63], [77, 46, 77, 63], [84, 47, 87, 63]]) L(g, x0, y0, x1, y1, COAT[0]); L(g, 73, 47, 72, 62, COAT[3]); R(g, 63, 53, 31, 3, HIDE[1]); R(g, 63, 53, 24, 1, HIDE[2]); R(g, 72, 52, 5, 5, '#8a7a34'); R(g, 73, 53, 3, 3, HIDE[0]); P(g, 72, 52, '#d8e88a'); // the belt
    // what he carries: three little bottles, a knife, a bundle of dried herbs
    for (const [x, c, c2] of [[79, '#5a8a3a', '#a8e070'], [83, '#8a3a2c', '#d87858'], [87, '#6a5a8a', '#a898c8']]) { R(g, x, 57, 3, 5, c); P(g, x, 57, c2); P(g, x, 58, c2); P(g, x + 1, 56, '#c8b48a'); } R(g, 66, 56, 2, 6, '#8a8f86'); P(g, 66, 56, '#d6e6c0'); R(g, 66, 54, 2, 2, HIDE[3]);
    // the mask: old bone-coloured leather, patched and stitched, over a black hood; the long beak hangs toward his lantern
    Q(g, [[67, 28], [66, 16], [70, 9], [80, 8], [87, 13], [88, 24], [85, 30], [74, 32]], COAT[0]); Q(g, [[78, 9], [86, 13], [87, 24], [84, 29], [80, 20]], COAT[1]); L(g, 87, 15, 87, 23, '#525318'); // the hood behind it
    Q(g, [[66, 12], [71, 9], [78, 10], [81, 15], [81, 23], [77, 28], [71, 28], [66, 24]], BONE[1]); Q(g, [[66, 12], [71, 9], [76, 10], [78, 15], [77, 22], [73, 26], [68, 24]], BONE[2]); Q(g, [[67, 11], [71, 10], [74, 11], [72, 14], [67, 15]], BONE[3]);
    Q(g, [[67, 15], [72, 18], [72, 25], [66, 27], [57, 31], [50, 36], [46, 39], [48, 33], [54, 25], [61, 18]], BONE[1]); Q(g, [[67, 15], [70, 18], [67, 21], [59, 25], [52, 31], [47, 37], [49, 32], [55, 24], [61, 18]], BONE[3]); L(g, 65, 15, 55, 24, BONE[4]); L(g, 54, 25, 48, 33, BONE[4]); // the beak
    L(g, 70, 23, 60, 28, BONE[0]); L(g, 59, 28, 49, 36, BONE[0]); for (const [x, y] of [[66, 24], [62, 26], [57, 28], [53, 32]]) { P(g, x, y - 1, BONE[0]); P(g, x, y + 1, BONE[0]); } P(g, 53, 28, BONE[0]); P(g, 54, 28, BONE[0]); P(g, 51, 31, BONE[0]); // the seam and its stitches, the breathing holes
    Q(g, [[73, 24], [79, 21], [80, 25], [76, 28]], HIDE[2]); for (const [x, y] of [[73, 24], [75, 23], [77, 22], [79, 22], [80, 25], [78, 27], [76, 28]]) P(g, x, y, BONE[0]); // a patch
    // the glasses: brass rings, thick as bottle ends
    E(g, 64, 14, 3, 3.4, '#5a4a1c'); E(g, 64, 13.6, 2.2, 2.6, '#a88c3a'); E(g, 64, 14, 1.5, 2, '#10150f'); E(g, 74.5, 15.5, 5, 5, '#4a3c18'); E(g, 74.3, 15.2, 4.3, 4.4, '#a88c3a'); L(g, 71, 12, 73, 11, '#ecd67a'); E(g, 74.5, 15.5, 3.2, 3.2, '#10150f'); for (const [x, y] of [[74, 10], [79, 15], [74, 20], [70, 16]]) P(g, x, y, '#5a4a1c');
    if (!hat) Q(g, [[67, 13], [68, 7], [74, 4], [82, 5], [87, 11], [87, 16], [80, 10], [73, 9]], COAT[0]);
    outline(g, 100, 80, '#07080a'); });
  const docHat = () => spr('b:dochat', 48, 28, (g) => { g.translate(-54, 16); // the hat: a brim like a crow's wing, a crown knocked in, a feather
    Q(g, [[55, 10], [62, 7], [92, 5], [99, 7], [97, 10], [86, 12], [68, 12]], COAT[1]); Q(g, [[55, 10], [62, 7], [80, 6], [76, 9], [64, 11]], COAT[2]); L(g, 55, 10, 62, 8, RIM); L(g, 63, 7, 70, 7, '#3f6334'); L(g, 66, 12, 88, 12, COAT[0]);
    Q(g, [[66, 8], [68, -6], [73, -10], [84, -9], [88, -4], [88, 7]], COAT[1]); Q(g, [[66, 8], [68, -6], [73, -10], [76, -9], [73, 8]], COAT[2]); Q(g, [[80, -9], [84, -9], [88, -4], [88, 7], [83, 7]], COAT[0]); L(g, 67, 7, 69, -6, '#3f6334'); L(g, 69, -7, 73, -10, RIM); Q(g, [[74, -8], [83, -7], [80, -4], [76, -5]], COAT[0]); L(g, 87, -4, 88, 5, '#525318');
    Q(g, [[66, 7], [67, 3], [88, 2], [88, 6]], HIDE[1]); L(g, 67, 3, 87, 2, HIDE[2]); R(g, 71, 3, 4, 4, '#a88c3a'); R(g, 72, 4, 2, 2, HIDE[0]); P(g, 71, 3, '#ecd67a'); // band and buckle
    Q(g, [[84, 4], [93, -6], [99, -9], [97, -4], [88, 5]], COAT[0]); L(g, 85, 4, 97, -8, COAT[3]); L(g, 92, -5, 98, -9, '#525318'); // a crow's feather
    const d = document.createElement('canvas'); outline(g, 48, 28, '#07080a'); });
  const docArm = () => spr('b:docarm', 60, 60, (g) => { g.translate(-24, 0); const C = [COAT[2], COAT[3], COAT[1], COAT[0]]; // the arm with the lantern, from under the cape
    limb(g, 65, 38, 4.4, 58, 48, 4, C); limb(g, 58, 48, 4, 51, 46, 3.2, C); L(g, 60, 37, 55, 44, RIM); L(g, 52, 43, 55, 44, RIM); L(g, 53, 50, 59, 52, '#3f6334'); Q(g, [[47, 41], [52, 42], [52, 49], [47, 49]], HIDE[1]); L(g, 47, 41, 52, 42, HIDE[3]); L(g, 47, 48, 51, 49, RIM); // the glove's cuff
    Q(g, [[41, 41], [47, 40], [48, 47], [42, 47]], HIDE[2]); for (const y of [41, 43, 45]) { R(g, 41, y, 5, 1, HIDE[3]); P(g, 41, y, '#a9c46a'); } L(g, 42, 47, 47, 47, RIM2); outline(g, 60, 60, '#07080a'); });
  const plague = (g, t, x, res) => { const l = away(); if (l) return G.EvRoads.plague(g, t, l, res);
    const tended = res && (res.card || res.gem), round = res && !tended, T = res ? since(res, t) : 0;
    put(g, village(!!tended));
    // chimney smoke, greenish, leaning away; far smokes, thin
    for (let i = 0; i < 9; i++) { const ph = (t * 0.09 + i / 9) % 1, sx = 20 + ph * 34 + Math.sin(t * 0.7 + i * 1.7) * (1 + ph * 2), sy = -4 - ph * 13; E(g, sx, sy, 1.4 + ph * 3.6, 1 + ph * 1.8, ph < 0.35 ? '#6a6a2a' : ph < 0.7 ? '#50521c' : '#3a3d15'); }
    for (const [x0, y0, s] of [[62, 26, 0], [89, 24, 3]]) for (let i = 0; i < 5; i++) { const ph = (t * 0.12 + i / 5) % 1; P(g, x0 + Math.sin(t * 0.8 + i + s) * 1.4 + ph * 4, y0 - ph * 16, ph < 0.5 ? '#6b6420' : '#8a7d28'); }
    // whoever is in there: a bent shadow that coughs; or, tended, someone at the door with a hand up
    { const cg = (t % 4.2) < 1.1 ? Math.round(Math.abs(Math.sin(t * 9)) * 1.4) : 0, sx = 10 + Math.round(Math.sin(t * 0.4) * 0.8 + 0.4); if (!tended) { R(g, sx - 1, 31 + cg, 3, 2, '#2a1c0c'); Q(g, [[sx - 2, 35], [sx - 2, 33 + cg], [sx + 2, 33 + cg], [sx + 3, 35]], '#2a1c0c'); if (cg) P(g, sx - 2, 32 + cg, '#2a1c0c'); }
      else { R(g, 20, 38, 2, 2, '#2a1c0c'); Q(g, [[19, 48], [20, 40], [22, 40], [23, 48]], '#2a1c0c'); const w = T < 6 ? Math.round(Math.sin(t * 6)) : 0; L(g, 22, 41, 23, 38, '#2a1c0c'); P(g, 23 + (w > 0 ? 1 : 0), 37, '#2a1c0c'); if (Math.sin(t * 5) > -0.6) P(g, 10, 34, '#fff0b0'); } }
    if (!tended && Math.sin(t * 7) + Math.sin(t * 4.3) > 1.3) P(g, 13, 33, '#ffe9a0');
    // crows on the ridge; one has something to say
    for (const [cx, cy, o] of [[12, 5, 0], [16, 5, 2.2], [44, 5, 4.4]]) { const pk = Math.sin(t * 1.1 + o) > 0.86 ? 1 : 0; R(g, cx - 1, cy - 2, 3, 2, '#0b0c07'); P(g, cx + 2, cy - 1, '#0b0c07'); P(g, cx - 1 - pk, cy - 3 + pk, '#0b0c07'); P(g, cx - 2 - pk, cy - 3 + pk * 2, '#0b0c07'); }
    // flies over the cart
    for (let i = 0; i < 4; i++) P(g, 49 + Math.sin(t * (2.1 + i * 0.4) + i * 2) * 8, 33 + Math.sin(t * (3.3 + i * 0.3) + i) * 4, '#14150d');
    // the breath of the place, low over the road
    for (let i = 0; i < 5; i++) { const w = 18 + hash(i + 30) * 22, fx = ((hash(i + 33) * 140 + t * (1.6 + hash(i) * 1.4)) % 140) - 36, fy = (round ? 46 : 50) + i * 3; R(g, fx, fy, w, 1, '#6d7a2c'); R(g, fx + 4, fy + 1, w - 9, 1, '#525c22'); if (round) R(g, fx + 8, fy - 1, w - 14, 1, '#525c22'); }
    if (round) for (let i = 0; i < 3; i++) { const q = t * 0.7 + i * 2.1, wx = 8 + i * 17 + Math.sin(q) * 4, wy = 45 + Math.sin(q * 1.7) * 3; P(g, wx, wy, '#e8ffc8'); P(g, wx, wy - 1, '#8aff6a'); P(g, wx - 1, wy, '#5ab044'); P(g, wx + 1, wy, '#5ab044'); } // corpse lights, over where the marsh begins
    // --- the doctor ---
    doctor(g, t, tended, T);
  };
  const doctor = (g, t, tended, T, eyes) => { // (eyes: who has others than his draws them himself)
    const by = Math.sin(t * 1.3) > 0.5 ? 1 : 0, lift = tended ? Math.round(Math.max(0, Math.sin(Math.min(1, T / 1.6) * Math.PI)) * 5) : 0;
    g.drawImage(plagueDoc(true), 0, -16 + by);
    if (eyes) eyes(by); else { const fl = Math.sin(t * 10) > 0.2 ? 1 : 0, shut = blink(t, 4.7); // the glasses: his eye behind one of them, and low in each, on the side of the lantern, its flame, small: on the glass alone, never on the brass (user, 31 Dec: "the green reflection in his goggles isn't seeping onto the rim and looks proper in the lens")
      R(g, 63, 13 + by, 3, 3, '#16231a'); R(g, 63, 15 + by, 2, 1, '#2f7a34'); P(g, 63, 14 + by, '#234f2a'); P(g, 64, 14 + by, fl ? '#8aff6a' : '#3f9a44'); P(g, 64, 15 + by, '#e8ffd0');
      E(g, 74.5, 15.5 + by, 2.4, 2.4, '#1c2a16'); if (!shut) { R(g, 74, 14 + by, 3, 3, '#c9b48e'); R(g, 74, 16 + by, 3, 1, '#a8604a'); const lk = Math.sin(t * 0.5) > 0.1 ? 0 : 1; R(g, 74 + lk, 14 + by, 2, 2, '#2a1a10'); P(g, 74 + lk, 14 + by, '#6a8a3a'); } else R(g, 74, 15 + by, 3, 1, '#6a5038'); P(g, 72, 17 + by, '#234f2a'); P(g, 74, 18 + by, '#234f2a'); P(g, 72, 16 + by, '#234f2a'); R(g, 73, 17 + by, 2, 1, '#2f7a34'); P(g, 73, 18 + by, '#2f7a34'); P(g, 73, 16 + by, fl ? '#8aff6a' : '#3f9a44'); P(g, 73, 17 + by, '#e8ffd0'); P(g, 77, 14 + by, '#5a6a4a'); }
    { const ph = (t * 0.3) % 1; for (let i = 0; i < 4; i++) { const q = (ph + i * 0.09); if (q < 0.7) P(g, 50 - q * 9 + Math.sin(t + i) * 1, 31 + by - q * 6 - i, q < 0.35 ? '#cfd49a' : '#8f9a4c'); } } // the herbs in the beak smoulder a little as he breathes
    g.drawImage(docHat(), 54, -16 + by - lift);
    if (tended && T < 1.6) { const hy = 8 + by - lift; limb(g, 95, 36, 3.4, 98, 24, 3, [COAT[1], COAT[2], COAT[0], '#07080a']); limb(g, 98, 24, 3, 95, hy + 5, 2.6, [COAT[1], COAT[2], COAT[0], '#07080a']); R(g, 91, hy, 7, 4, '#07080a'); R(g, 92, hy, 5, 3, HIDE[1]); for (const xx of [92, 94, 96]) P(g, xx, hy, HIDE[3]); } // (his own hand at the brim)
    { const s = Math.round(Math.sin(t * 1.2) * 1.1), lx = FIRE[0] + s, ly = FIRE[1] + by; // the lantern swings under his fist: green fire in an iron cage
      L(g, 44, 46 + by, lx, ly - 6, '#8a8f86'); R(g, lx - 2, ly - 6, 5, 1, '#6a6e60'); R(g, lx - 3, ly - 5, 7, 2, '#22241e'); R(g, lx - 3, ly - 5, 7, 1, '#4c5044'); R(g, lx - 3, ly - 3, 7, 8, '#1f5a24'); R(g, lx - 2, ly - 3, 5, 8, '#4fd04a'); R(g, lx - 1, ly - 1, 3, 6, '#a6ff7c'); const f = Math.sin(t * 11) + Math.sin(t * 6.7); R(g, lx + (f > 1 ? 1 : 0), ly - 2 - (f > 0.5 ? 1 : 0), 1, 5, '#f2ffe0');
      R(g, lx - 3, ly - 3, 1, 8, '#22241e'); R(g, lx + 3, ly - 3, 1, 8, '#22241e'); R(g, lx - 3, ly + 5, 7, 2, '#22241e'); R(g, lx - 3, ly + 5, 7, 1, '#4c5044'); g.drawImage(docArm(), 24, by);
      for (let i = 0; i < 3; i++) { const q = (t * 0.55 + i / 3) % 1; P(g, lx + Math.sin(i * 2.3 + t * 2) * 3, ly - 8 - q * 16, q < 0.5 ? '#c8ff9a' : '#5ab044'); } }
  };
  const plagueLight = (c, L0, t) => { const l = away(); if (l) return G.EvRoads.plagueLight(c, L0, t, l); glow(c, L0.ax + FIRE[0] * 3, L0.ay + (FIRE[1] + L0.oy) * 3, 92 + Math.sin(t * 8) * 4 + Math.sin(t * 5.3) * 3, 'rgba(120,255,90,A)', 0.34); };

  // =================================================================================================================
  //  THE TRICKSTER'S CARDS — a torn striped tent at night. Candle stubs along the table light the showman from below: a
  //  grin with too many teeth, one eye painted like a playing card. The cards lie over the picture (from y 38 down), so
  //  he lives in the upper half: hat, face, ruff, and two long gloves working above the cards like a puppeteer's.
  //  mood: grin | wink (he cheated) | sad (you beat him); o: { phase, st, si, swaps, rt, outcome }
  // =================================================================================================================
  const tent = () => spr('b:tent', 100, 64, (g) => {
    const A = ['#1c0b2a', '#2c1038', '#451848', '#6a2450'], B2 = ['#0f0719', '#170a22', '#240e2e', '#3a1536']; // striped cloth falling from the tent's peak, dark above, warming toward the candles
    for (let y = 0; y < 46; y++) { const k = y < 9 ? 0 : y < 20 ? 1 : y < 33 ? 2 : 3; for (let x = 0; x < 100; x++) { const a = Math.atan2(x - 50, y + 34) * 11.5; P(g, x, y, (((Math.floor(a + 0.5) % 2) + 2) % 2 ? A : B2)[k]); } }
    for (let i = -7; i <= 7; i++) { const a = (i + 0.5) / 11.5; if (i % 3 === 0) for (let y = 4; y < 44; y += 5) P(g, 50 + Math.tan(a) * (y + 34), y, '#5a2a58'); } // stitches
    // the tear: night outside, a thin moon
    Q(g, [[3, 3], [12, 1], [17, 6], [24, 8], [21, 14], [25, 21], [16, 20], [12, 26], [9, 18], [2, 16], [5, 10]], '#0a1230'); Q(g, [[4, 10], [20, 12], [23, 20], [16, 19], [12, 25], [9, 17], [3, 15]], '#142250'); Q(g, [[8, 16], [20, 15], [22, 19], [16, 18], [12, 24]], '#24386e');
    E(g, 13, 9, 4.2, 4.4, '#dfe8f4'); E(g, 15.4, 8, 3.8, 3.8, '#0a1230'); P(g, 10, 7, '#ffffff'); for (const [x, y] of [[7, 6], [19, 9], [7, 13], [17, 15]]) P(g, x, y, '#a8b8e8');
    for (const [x0, y0, x1, y1] of [[3, 3, 12, 1], [12, 1, 17, 6], [17, 6, 24, 8], [2, 16, 5, 10], [5, 10, 3, 3]]) L(g, x0, y0, x1, y1, '#0a0512'); for (const [x0, y0, x1, y1] of [[24, 8, 21, 14], [21, 14, 25, 21], [25, 21, 16, 20], [16, 20, 12, 26], [12, 26, 9, 18], [9, 18, 2, 16]]) L(g, x0, y0, x1, y1, '#8a3a62'); Q(g, [[25, 21], [28, 27], [22, 23]], '#8a3a62'); P(g, 27, 26, '#c06a70'); // the cloth hanging from it
    // a patch, a rope of little flags
    Q(g, [[88, 20], [96, 19], [97, 27], [89, 28]], '#5c2a3c'); for (const [x, y] of [[88, 21], [90, 19], [93, 19], [96, 20], [97, 23], [97, 26], [94, 28], [91, 28], [88, 26], [88, 23]]) P(g, x, y, '#c08a5a');
    for (let x = 0; x < 100; x++) P(g, x, Math.round(1 + Math.sin(((x % 50) / 50) * Math.PI) * 4), '#0a0512'); for (let i = 0; i < 11; i++) { const x = 3 + i * 9; if ((x > 30 && x < 70) || (x > 5 && x < 20) || (x > 72 && x < 90)) continue; const y = Math.round(2 + Math.sin(((x % 50) / 50) * Math.PI) * 4); Q(g, [[x, y], [x + 5, y], [x + 2.5, y + 5]], ['#8a2a3a', '#8a6a2a', '#2a5a5a'][i % 3]); }
  });
  const table = () => spr('b:table', 100, 64, (g) => {
    // the table: green felt, a fringe of dull gold, a star-sewn skirt
    R(g, 0, 47, 100, 17, '#1a0a20'); Q(g, [[4, 41], [96, 41], [100, 47], [0, 47]], '#174a30'); Q(g, [[6, 41], [94, 41], [95, 43], [5, 43]], '#2a7044'); R(g, 0, 47, 100, 1, '#0e2c1c'); R(g, 0, 48, 100, 2, '#8a6424'); for (let x = 1; x < 100; x += 3) { P(g, x, 48, '#e0b04a'); P(g, x, 50, '#8a6424'); }
    for (let x = 0; x < 100; x += 7) { L(g, x, 51, x - 1, 63, '#0f0616'); L(g, x + 3, 51, x + 3, 63, '#2c1234'); } for (const [x, y] of [[36, 57], [64, 58], [6, 57], [94, 58]]) { P(g, x, y, '#ffd66a'); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P(g, x + dx, y + dy, '#9a742c'); }
  });
  const INK2 = '#1a0a16', TS = ['#2a1220', '#66303c', '#ac604a', '#e29a5e', '#ffcb7c', '#fff0b4'], VEL = ['#170822', '#2e103c', '#54205e', '#8a3a72', '#e08a5a'];
  const trickBody = () => spr('b:trickbody', 100, 64, (g) => {
    // the coat: plum velvet, wide shoulders, everything lit from underneath
    Q(g, [[16, 64], [22, 44], [30, 36], [42, 32], [60, 32], [72, 36], [80, 44], [86, 64]], VEL[1]); Q(g, [[26, 48], [32, 38], [42, 34], [48, 48], [48, 64], [24, 64]], VEL[2]); Q(g, [[76, 48], [70, 38], [60, 34], [54, 48], [54, 64], [78, 64]], VEL[2]);
    for (const [x, y] of [[31, 41], [37, 41], [34, 46], [65, 41], [71, 41], [68, 46]]) { P(g, x, y - 1, VEL[3]); P(g, x, y + 1, VEL[3]); P(g, x - 1, y, VEL[3]); P(g, x + 1, y, VEL[3]); P(g, x, y, '#c89a3a'); } L(g, 22, 44, 30, 36, VEL[0]); L(g, 80, 44, 72, 36, VEL[0]); // sewn diamonds
    Q(g, [[44, 38], [58, 38], [54, 64], [48, 64]], '#3a0f1e'); L(g, 45, 40, 48, 47, '#e0b04a'); L(g, 57, 40, 54, 47, '#e0b04a'); P(g, 51, 43, '#ffe8a8'); P(g, 51, 47, '#ffe8a8');
    // the ruff: grubby pleats, bright below
    for (let i = 0; i < 11; i++) { const a = (i - 5) / 5, x = 51 + a * 15, y = 35 - a * a * 2.6; E(g, x, y, 2, 2.6, i % 2 ? '#7a5a66' : '#a08078'); E(g, x, y + 1, 1.4, 1.6, i % 2 ? '#d8b088' : '#f6dca4'); P(g, x, y + 2, '#fff2c4'); P(g, x + 1.6, y, '#4a2a44'); }
  });
  const trickHead = (mood) => spr(`b:trickhead:${mood}`, 48, 42, (g) => { g.translate(-27, 2); const wide = mood === 'laugh', sad = mood === 'sad', INK = '#140816';
    // greasy black hair to his collar; ears that stick out, a ring in one
    Q(g, [[41, 8], [61, 8], [63, 18], [64, 27], [59, 25], [43, 25], [38, 27], [39, 18]], '#1c1026'); L(g, 39, 20, 38, 26, '#5a3a6a'); L(g, 63, 20, 64, 26, '#5a3a6a'); Q(g, [[38, 14], [42, 14], [43, 21], [40, 21]], TS[2]); L(g, 39, 16, 41, 19, TS[1]); P(g, 41, 20, TS[4]); P(g, 40, 20, TS[3]); Q(g, [[60, 14], [64, 14], [62, 21], [59, 21]], TS[2]); L(g, 62, 16, 61, 19, TS[1]); P(g, 61, 20, TS[4]); P(g, 62, 22, '#ffd23a'); P(g, 62, 23, '#c89a1a'); P(g, 61, 23, '#ffd23a');
    // the face: narrow and long, dusk on the brow, hot along the jaw
    Q(g, [[43, 9], [60, 9], [61, 16], [60, 22], [57, 28], [54, 35], [49, 35], [46, 28], [43, 22], [42, 16]], TS[2]); Q(g, [[43, 9], [60, 9], [60, 12], [52, 14], [43, 12]], TS[1]); R(g, 43, 9, 17, 1, TS[0]);
    Q(g, [[43, 18], [47, 18], [47, 21], [44, 22]], TS[3]); Q(g, [[60, 18], [56, 18], [56, 21], [59, 22]], TS[3]); R(g, 43, 20, 4, 1, TS[4]); R(g, 56, 20, 4, 1, TS[4]); P(g, 46, 20, TS[5]); P(g, 56, 20, TS[5]); // cheeks like two apples
    Q(g, [[44, 24], [46, 28], [49, 35], [54, 35], [57, 28], [59, 24], [58, 29], [55, 33], [48, 33], [45, 29]], TS[3]); Q(g, [[47, 30], [56, 30], [54, 35], [49, 35]], TS[4]); L(g, 45, 26, 49, 34, TS[4]); L(g, 58, 26, 54, 34, TS[4]); R(g, 49, 34, 6, 1, TS[5]); // chin and jaw
    // a red diamond painted over one eye
    Q(g, [[45.5, 9], [49, 15], [45.5, 23], [42, 15]], '#8c1c36'); Q(g, [[45.5, 14], [48, 15.5], [45.5, 23], [43, 16]], '#c83a48'); P(g, 45, 22, '#ff8a6a');
    // light from below catches the lids under the brows; the brows themselves: one up, one down
    L(g, 54, 12, 58, 12, TS[3]);
    if (sad) { L(g, 43, 13, 48, 10, INK); L(g, 43, 12, 47, 10, INK); L(g, 54, 10, 59, 13, INK); L(g, 55, 10, 59, 12, INK); } else { L(g, 42, 10, 48, 13, INK); L(g, 42, 9, 48, 12, INK); L(g, 53, 11, 56, 9, INK); L(g, 56, 9, 60, 11, INK); L(g, 53, 10, 56, 8, INK); L(g, 57, 9, 60, 10, INK); }
    // the mouth: far too many teeth, one of them gold
    if (sad) { Q(g, [[44, 29], [48, 25], [55, 25], [59, 29], [55, 30], [48, 30]], INK); for (let x = 46; x < 58; x++) { const u = Math.abs(x - 51.5) / 6.5, y = 26 + Math.round(u * u * 2.4); if ((x - 46) % 3 !== 2) R(g, x, y, 1, 2, '#ffe9b8'); else R(g, x, y, 1, 2, '#a06a50'); } R(g, 53, 26, 2, 2, '#ffd23a'); }
    else { const d = wide ? 3.4 : 0; for (let x = 42; x <= 61; x++) { const u = (x - 51.5) / 9.5, k = 1 - u * u, y0 = 21.6 + k * 2, y1 = 21.8 + k * (6.2 + d); R(g, x, y0 - 0.6, 1, Math.max(1, Math.round(y1 - y0) + 2), INK); if (Math.abs(u) > 0.95) continue; const tl = wide ? 3 : Math.max(1, Math.round(y1 - y0)), sep = (x - 42) % 3 === 2; R(g, x, y0 + 0.4, 1, tl, sep ? '#a06a50' : '#ffe9b8'); if (!sep) P(g, x, y0 + tl - 0.6, '#fffbe2'); if (wide && Math.abs(u) < 0.8) R(g, x, y1 - 1, 1, 2, sep ? '#8a5444' : '#e8c08c'); }
      if (wide) Q(g, [[47, 28], [56, 28], [54, 31], [49, 31]], '#c0384a'); R(g, 54, 24, 2, 2, '#ffd23a'); P(g, 54, 24, '#fff6b0'); P(g, 41, 20, TS[1]); P(g, 62, 20, TS[1]); }
    // the nose: long, hooked, its underside burning; the moustache, waxed to two curls that stand away from his cheeks
    { const m = sad ? 2 : 0, ink = (l) => { for (const q of l) L(g, ...q, '#2a1838'); }; for (const k of [-1, 1]) { const X = (v) => 51.5 + k * v; ink([[X(1.5), 23, X(8), 22 + m], [X(1.5), 22, X(9), 21 + m]]); if (sad) ink([[X(9), 24, X(14), 27], [X(14), 27, X(15), 30], [X(9), 23, X(14), 26]]); else { ink([[X(8), 22, X(14), 21], [X(9), 21, X(14), 20], [X(14), 21, X(17), 18], [X(17), 18, X(17), 15], [X(17), 15, X(15), 14], [X(15), 14, X(14), 16]]); L(g, X(9), 22.6, X(14), 22, '#a85a6a'); L(g, X(15), 21, X(18), 18, '#a85a6a'); L(g, X(18), 17, X(18), 15, '#7a4060'); } L(g, X(3), 24, X(8), 23 + m, '#a85a6a'); } }
    Q(g, [[50, 12], [53, 12], [55, 19], [55, 22], [52, 24], [48, 24], [48, 20]], TS[1]); Q(g, [[50, 13], [53, 13], [54, 19], [54, 22], [49, 22], [49, 20]], TS[2]); L(g, 51, 13, 51, 18, TS[3]); Q(g, [[49, 20], [54, 20], [54, 23], [50, 24], [48, 22]], TS[3]); R(g, 49, 22, 5, 1, TS[4]); R(g, 49, 23, 4, 1, TS[5]); P(g, 49, 22, TS[0]); P(g, 53, 22, TS[0]);
    // the goatee, sharp as a pen
    { const y = wide ? 2 : 0; Q(g, [[49, 32 + y], [55, 32 + y], [52, 39], [51, 39]], '#2a1838'); L(g, 51, 33 + y, 51, 37, '#7a4060'); }
    // the hat: a stovepipe somebody sat on, the queen of hearts in its band
    Q(g, [[36, 8], [39, 5], [64, 5], [68, 6], [67, 8], [61, 10], [43, 10]], '#1a1024'); L(g, 38, 9, 66, 8, '#7a3452'); L(g, 43, 10, 60, 10, '#c0605a'); Q(g, [[42, 6], [43, 2], [41, -2], [61, -2], [60, 2], [62, 6]], '#241432'); Q(g, [[42, 6], [43, 2], [41, -2], [47, -2], [47, 6]], '#3e2250'); R(g, 42, 3, 20, 3, '#8a1c38'); R(g, 42, 5, 20, 1, '#d0444e'); P(g, 45, 4, '#b8304a');
    Q(g, [[57, -2], [62, -1], [63, 4], [58, 5], [56, 2]], '#efe2ba'); P(g, 58, 0, '#a8242c'); P(g, 60, 0, '#a8242c'); R(g, 58, 1, 3, 1, '#c02a34'); P(g, 59, 2, '#a8242c'); L(g, 57, 5, 62, 4, '#fff6d0');
    outline(g, 48, 42, '#08040c'); });
  const glove = (flip, ace) => spr(`b:glove:${flip}:${ace}`, 30, 38, (g) => { if (flip) { g.translate(30, 0); g.scale(-1, 1); } g.translate(0, 12); const W = ['#e6c49a', '#fff2cc', '#b0857c', '#4e2c46'];
    // a white glove hanging over the cards: a wide velvet cuff, the hand bent at the wrist, plump fingers
    if (ace) { Q(g, [[8, 10], [7, -9], [17, -10], [19, 8]], '#f0e2bc'); L(g, 7, -9, 16, -10, '#fffbe0'); L(g, 7, -8, 8, 6, '#fffbe0'); L(g, 17, -9, 18, 4, '#b89a78'); P(g, 12, -5, INK2); R(g, 11, -4, 3, 1, INK2); R(g, 10, -3, 5, 1, INK2); R(g, 9, -2, 7, 2, INK2); P(g, 10, 0, INK2); P(g, 14, 0, INK2); P(g, 12, 0, INK2); R(g, 11, 1, 3, 1, INK2); P(g, 9, -7, INK2); } // an ace that was never on the table
    limb(g, 15, 9, 4.6, 19, 11, 4.2, W); // the back of the hand
    for (const [x0, y0, x1, y1, x2, y2, r] of [[24, 12, 26, 14, 26, 18, 1.5], [20.5, 13, 22, 17, 22, 21, 1.6], [16.5, 14, 17, 18, 17, 22, 1.6], [12.5, 13, 12, 17, 12.5, 20, 1.5]]) { limb(g, x0, y0, r, x1, y1, r, W); limb(g, x1, y1, r, x2, y2, r - 0.2, W); P(g, x2, y2 + 1, '#fffbe2'); }
    E(g, 17, 9, 5, 2.6, W[0]); E(g, 15, 7, 3, 1, W[2]); for (const x of [13, 16, 19]) L(g, x, 7, x + 1, 10, W[2]); // the stitched darts on its back
    Q(g, [[0, 26], [0, 15], [4, 7], [11, 5], [13, 12], [10, 26]], VEL[1]); Q(g, [[2, 26], [3, 15], [6, 9], [11, 7], [12, 12], [9, 26]], VEL[2]); L(g, 11, 5, 13, 12, '#ffd66a'); L(g, 10, 6, 12, 12, '#a8742a'); L(g, 0, 15, 4, 8, VEL[3]); P(g, 6, 13, '#ffd66a'); P(g, 6, 17, '#ffd66a');
    outline(g, 30, 38, '#08040c'); });
  const trickster = (g, t, mood, o = {}) => {
    const W = G.EvFolk && G.EvFolk.trickster(g, t, mood, o); if (W === true) return; // (every other land: js/eventart_trick.js. W: the booth stands open on the land, and he is in it himself)
    if (!W) g.drawImage(tent(), 0, 0); const ph = o.phase, busy = ph === 'shuffle' || ph === 'flip', T = o.rt || 0;
    // the puppet that watches: a little jester on strings by the tent pole
    { const s = Math.sin(t * 0.8) * 1.6, x = 83 + s, y = 7 + (Math.sin(t * 0.55) > 0.7 ? -1 : 0), K = '#0d0614'; L(g, 82, 0, x - 1, y - 2, '#6a4a5a'); L(g, 85, 0, x + 3, y + 5, '#6a4a5a'); L(g, 79, 0, x - 4, y + 5, '#6a4a5a'); Q(g, [[x - 4, y - 3], [x - 1, y - 2], [x + 2, y - 2], [x + 4, y - 4], [x + 3, y + 1], [x - 2, y + 1]], '#7a1a34'); P(g, x - 5, y - 2, '#e0b04a'); P(g, x + 5, y - 3, '#e0b04a'); R(g, x - 1, y, 3, 3, '#c89a70'); P(g, x - 1, y + 1, K); P(g, x + 1, y + 1, K); Q(g, [[x - 2, y + 3], [x + 3, y + 3], [x + 4, y + 9], [x - 3, y + 9]], '#2a5a5a'); Q(g, [[x + 0.5, y + 3], [x + 3, y + 3], [x + 4, y + 9], [x + 0.5, y + 9]], '#7a1a34'); L(g, x - 2, y + 4, x - 4, y + 6, '#c89a70'); L(g, x + 3, y + 4, x + 4, y + 6, '#c89a70'); L(g, x - 1, y + 9, x - 1 - s * 0.5, y + 13, K); L(g, x + 2, y + 9, x + 2 - s * 0.5, y + 13, K); }
    const laugh = ph === 'reveal' && mood !== 'sad' && T < 2.4, sway = Math.round(Math.sin(t * 1.1) * 1.3), bob = laugh ? (Math.sin(t * 16) > 0 ? 1 : 0) : Math.sin(t * 1.5) > 0.5 ? 1 : 0, dn = mood === 'sad' ? 1 : 0;
    if (W) G.EvFolk.put(g, trickBody(), 0, 16, W.hid || (W.hid = [table()])); else g.drawImage(trickBody(), 0, 0); const face = mood === 'sad' ? 'sad' : laugh ? 'laugh' : 'grin'; g.drawImage(trickHead(face), 27 + sway, -2 + bob + dn);
    // eyes: small mad pupils that follow the cards
    { const y = 14 + bob + dn, x = sway, sw = busy && o.swaps && o.swaps[o.si], lk = sw ? sw[1] - 1 : ph === 'guess' ? Math.round(Math.sin(t * 2.3)) : Math.sin(t * 0.6) > 0.4 ? 1 : Math.sin(t * 0.6) < -0.6 ? -1 : 0, shut = !busy && blink(t, 4.3), down = busy || ph === 'guess' ? 1 : 0, K = '#1a0812';
      const eye = (ex, w) => { R(g, ex - 1, y - 1, w + 2, 1, K); R(g, ex - 1, y, w + 2, 3, K); R(g, ex, y, w, 3, '#fff2b0'); R(g, ex, y + 2, w, 1, '#ffc85a'); const q = ex + ((w - 2) >> 1) + lk; R(g, q, y + down, 2, 2, K); P(g, q, y + down, '#d8402a'); };
      if (shut) { R(g, 43 + x, y + 1, 5, 1, K); R(g, 43 + x, y + 2, 5, 1, '#e8604a'); } else eye(44 + x, 4);
      if (mood === 'wink' || shut) { R(g, 54 + x, y, 5, 2, TS[2]); L(g, 54 + x, y + 1, 58 + x, y + 1, K); P(g, 53 + x, y + 2, K); P(g, 59 + x, y, K); R(g, 54 + x, y + 2, 5, 1, TS[4]); } else eye(55 + x, 4);
      if (mood === 'wink') { for (const [dx, dy] of Math.sin(t * 5) > 0 ? [[0, -2], [0, 2], [-2, 0], [2, 0], [0, 0]] : [[0, -1], [0, 1], [-1, 0], [1, 0]]) P(g, 66 + x + dx, y - 2 + dy, '#fff6c0'); }
      if (mood === 'sad') { const q = (t * 0.5) % 1; P(g, 61 + x, 11 + q * 12, '#d8f0ff'); if (q < 0.5) P(g, 61 + x, 10 + q * 12, '#8ab8d8'); } }
    // the gloves: idle, the fingers ripple; shuffling, they fly
    { const sw = busy ? 1 : 0, f = o.si || 0, a = sw ? Math.sin(t * 19) * 5 : Math.sin(t * 1.7) * 0.9, b = sw ? Math.cos(t * 17) * 5 : Math.sin(t * 1.7 + 2) * 0.9, up = mood === 'sad' && !sw ? 3 : 0; const lx = 6 + Math.round(sw ? Math.abs(a) : 0), rx = 65 - Math.round(sw ? Math.abs(b) : 0); if (W) G.EvFolk.put(g, table(), 0, 16); else g.drawImage(table(), 0, 0);
      g.drawImage(glove(false, mood === 'wink'), lx, 4 + Math.round(a * 0.7) + up); g.drawImage(glove(true, false), rx, 4 + Math.round(b * 0.7) + up); }
    // candle stubs between the cards, and what they drip
    for (const [x, h] of [[5, 4], [35, 3], [65, 5], [94, 3]]) { const y = 47; R(g, x - 2, y, 5, 1, '#6a4a2a'); R(g, x - 1, y - h, 3, h, '#d8c090'); R(g, x - 1, y - h, 1, h, '#fff0c8'); P(g, x + 1, y - h + 1, '#fff0c8'); const f = Math.sin(t * 10 + x) + Math.sin(t * 6.3 + x * 2), hh = f > 0.7 ? 4 : 3; R(g, x, y - h - hh, 1, hh, '#ffb040'); R(g, x - (f > 0 ? 0 : 1), y - h - 2, 2, 2, '#ff8a2a'); P(g, x, y - h - 2, '#fff6c0'); P(g, x, y - h - 1, '#fff6c0'); }
    for (let i = 0; i < 4; i++) { const q = (t * 0.13 + i / 4) % 1; P(g, 28 + hash(i + 60) * 44 + Math.sin(t * 0.7 + i * 2) * 4, 40 - q * 38, q < 0.5 ? '#c07a5a' : '#5a2a48'); } // dust in the candlelight
  };
  const tricksterLight = (c, ax, ay, t) => { if (G.EvFolk && G.EvFolk.tricksterLight(c, ax, ay, t)) return; c.save(); c.beginPath(); c.rect(ax, ay, 300, 192); c.clip(); glow(c, ax + 150, ay + 150, 176 + Math.sin(t * 9) * 5 + Math.sin(t * 6.1) * 4, 'rgba(255,150,60,A)', 0.3); c.restore(); };

  // =================================================================================================================
  //  THE RUSTLING BUSH — moonlight on a thicket at the edge of the road. An owl on the crooked signpost has been watching
  //  it for some time. Something in there watches back. The leaves part on: a purse, a gem, a casket, a sleeper... or two
  //  goblins (that blur is painted by js/bush.js, exactly as it always was). land: 'forest' | 'snow' | 'ash'
  // =================================================================================================================
  const LAND = {
    forest: { sky: ['#0a1226', '#10203a', '#183450', '#244e62', '#3a6e72', '#5e9484'], far: '#1a3a48', near: '#0a1a22', gr: '#14281f', gr2: '#254434', road: ['#3a4a48', '#566a62', '#7a9084'], moon: ['#c8dcd4', '#f0f8e8'], leaf: ['#050c10', '#0b1c1e', '#13332c', '#22543e', '#478a62', '#a4d8a0'], berry: '#d8485a', owl: ['#3a2e2a', '#5e4a3c', '#8a705a', '#c8b494'], sign: ['#1a1614', '#4a3a2c', '#8a765a'], mote: '#c8ff8a' },
    snow: { sky: ['#0c1230', '#141f48', '#223664', '#365684', '#5a80a8', '#92b4cc'], far: '#34547a', near: '#101c38', gr: '#6a86ae', gr2: '#a4bedc', road: ['#4a5e84', '#5e7498', '#8aa2c4'], moon: ['#cfe0f4', '#ffffff'], leaf: ['#070d1c', '#0e1c30', '#1a3448', '#38586e', '#9cb8d6', '#f2f8ff'], berry: '#e04a5a', owl: ['#7a86a4', '#a8b4cc', '#d4deec', '#ffffff'], sign: ['#141420', '#3e3a44', '#8a8a98'], mote: '#f2f8ff' },
    ash: { sky: ['#12080c', '#260c10', '#451414', '#702018', '#a43a1c', '#d86a2a'], far: '#4a1a18', near: '#160a0c', gr: '#241412', gr2: '#42241c', road: ['#3e241e', '#5e3426', '#9a5834'], moon: ['#e07a3a', '#ffc070'], leaf: ['#080405', '#180b0b', '#2e1512', '#4e2419', '#94482a', '#f0a050'], berry: '#ffd66a', owl: ['#2a1a1a', '#4a2a26', '#7a4a3a', '#c88a5a'], sign: ['#120a0a', '#3a241c', '#8a5434'], mote: '#ff9a3a' } };
  const flat64 = (key, paint) => spr(key, 100, 64, paint);
  const bushBack = (k) => flat64(`b:bushback:${k}`, (g) => { const C = LAND[k];
    bands(g, C.sky, 0, 36); for (let i = 0; i < 16; i++) P(g, hash(i + 11) * 100, hash(i + 71) * 20, i % 3 ? '#a8bcd8' : '#fff6d8');
    E(g, 26, 11, 7.5, 7.5, C.moon[0]); E(g, 25.4, 10.4, 6.2, 6.2, C.moon[1]); for (const [x, y, r] of [[23, 8, 1.4], [28, 13, 1.8], [24, 14, 0.8]]) E(g, x, y, r, r, C.moon[0]); R(g, 14, 14, 12, 1, C.sky[2]); R(g, 25, 16, 14, 1, C.sky[2]);
    // the wood behind: a pale rank and a black one
    for (let i = 0; i < 15; i++) { const x = i * 7 + hash(i) * 4, h = 9 + hash(i + 3) * 9; Q(g, [[x, 36 - h], [x + 4, 37], [x - 4, 37]], C.far); Q(g, [[x, 38 - h], [x + 5, 37], [x - 5, 37]], C.far); } R(g, 0, 35, 100, 4, C.far);
    for (const [x, h] of [[1, 22], [9, 15], [42, 17], [50, 24], [72, 26], [83, 20], [92, 28], [99, 19]]) { L(g, x, 38 - h, x, 38, C.near); for (let q = 2; q < h; q += 2) { const w = 1 + q * 0.24 * (q % 4 ? 1 : 0.72); L(g, x - w, 38 - h + q + 1, x + w, 38 - h + q + 1, C.near); L(g, x - w * 0.7, 38 - h + q, x + w * 0.7, 38 - h + q, C.near); } if (k === 'snow') for (let q = 3; q < h; q += 4) P(g, x - 1, 38 - h + q, '#6a88b0'); }
    R(g, 0, 37, 100, 27, C.gr); for (let i = 0; i < 34; i++) { const x = hash(i + 200) * 100, y = 39 + hash(i + 300) * 23; P(g, x, y, C.gr2); P(g, x + 1, y - 1, C.gr2); if (i % 3 === 0) P(g, x + 2, y, C.gr2); }
    // the road, pale under the moon, with cart ruts
    Q(g, [[30, 37], [36, 37], [31, 44], [33, 52], [24, 64], [-8, 64], [10, 52], [22, 44]], C.road[0]); Q(g, [[31, 37], [35, 37], [29, 44], [29, 52], [18, 64], [-2, 64], [13, 52], [24, 44]], C.road[1]); for (const [x0, y0, x1, y1] of [[27, 45, 20, 53], [19, 54, 7, 64], [30, 44, 28, 52]]) L(g, x0, y0, x1, y1, C.road[2]); for (const [x, y] of [[14, 60], [24, 49], [8, 63], [20, 57]]) R(g, x, y, 2, 1, C.road[2]);
    E(g, 62, 60, 36, 3.6, k === 'snow' ? '#48628c' : '#070d0e'); // the thicket's shadow, away from the moon
  });
  const signpost = (k) => flat64(`b:sign:${k}`, (g) => { const C = LAND[k];
    // the signpost, leaning, its board too old to read
    L(g, 13, 30, 11, 58, C.sign[1]); L(g, 14, 30, 12, 58, C.sign[1]); L(g, 12, 30, 10, 58, C.sign[0]); L(g, 14, 31, 13, 56, C.sign[2]); Q(g, [[3, 32], [20, 30], [24, 33], [20, 37], [4, 38]], C.sign[0]); Q(g, [[4, 33], [20, 31], [23, 33], [20, 36], [5, 37]], C.sign[1]); L(g, 4, 33, 19, 31, C.sign[2]); for (const [x, y, w] of [[7, 34, 3], [12, 34, 2], [16, 33, 2]]) R(g, x, y, w, 1, C.sign[0]); P(g, 13, 33, C.sign[2]);
    if (k === 'snow') { L(g, 3, 31, 20, 29, '#f2f8ff'); L(g, 3, 32, 19, 30, '#a4bedc'); } for (const [x, y] of [[9, 57], [15, 56], [8, 59], [16, 58]]) { P(g, x, y, C.gr2); P(g, x, y - 1, C.gr2); P(g, x + 1, y - 2, C.leaf[3]); }
  });
  // foliage: heaps of single leaves, each a few pixels, toned by where it sits on its heap (the moon is up on the left)
  const leaves = (g, k, blobs, n, seed, dim = 0) => { const C = LAND[k].leaf; if (LAND[k].grow) return LAND[k].grow(g, C, blobs, n, seed, dim); /* (reeds, thorns, crystals: js/eventart_wilds.js) */ for (const [x, y, rx, ry] of blobs) E(g, x, y, rx, ry, C[0]); for (const [x, y, rx, ry] of blobs) E(g, x, y - 0.5, rx - 1, ry - 1, C[1]);
    blobs.forEach(([bx, by, rx, ry], b) => { const m = Math.round(n * rx * ry * 0.022); for (let i = 0; i < m; i++) { const a = hash(seed + b * 97 + i) * 6.283, q = Math.sqrt(hash(seed + b * 53 + i + 400)), x = Math.round(bx + Math.cos(a) * q * (rx + 0.5)), y = Math.round(by + Math.sin(a) * q * (ry + 0.5)), l = -(Math.cos(a) * 0.55 + Math.sin(a) * 0.9) * q, tone = Math.max(1, Math.min(5, Math.round(2.3 + l * 2.7 + (hash(seed + i * 3 + b) - 0.5) * 1.3 - dim))), f = hash(seed + i + b * 11) > 0.5 ? 1 : -1;
      P(g, x, y, C[tone]); P(g, x + f, y, C[tone]); P(g, x + f, y + 1, C[Math.max(1, tone - 1)]); P(g, x + 2 * f, y + 1, C[Math.max(1, tone - 1)]); P(g, x, y + 1, C[0]); if (tone >= 5) P(g, x, y - 1, C[k === 'snow' ? 5 : 4]); } }); };
  const bushHalf = (k, side, open) => spr(`b:bush:${k}:${side}:${open}`, 50, 60, (g) => { const m = (l) => l.map(([x, y, rx, ry]) => [side < 0 ? x : 50 - x, y, rx, ry]); // (sprite x 0..50; the seam lies at 40 for the left one; open: the inner heaps are bent aside)
    const top = open ? (side < 0 ? [[24, 18, 13, 9], [31, 12, 9, 7]] : [[25, 20, 13, 9], [31, 14, 9, 7], [16, 27, 10, 8]]) : side < 0 ? [[26, 18, 13, 10], [38, 13, 11, 10]] : [[27, 21, 13, 10], [38, 15, 11, 10], [17, 27, 10, 8]];
    for (const [x0, y0, x1, y1] of [[20, 20, 12, 6], [30, 14, 27, 2], [12, 28, 3, 19], ...(open ? [[26, 26, 37, 21], [27, 42, 36, 36]] : [])]) L(g, side < 0 ? x0 : 50 - x0, y0, side < 0 ? x1 : 50 - x1, y1, LAND[k].leaf[2]); // twigs that stick out
    leaves(g, k, m(open ? [[15, 44, 13, 12], [22, 47, 12, 10]] : [[15, 44, 13, 12], [31, 46, 14, 11], [38, 32, 10, 12]]), 52, 11 + side); leaves(g, k, m(top), 56, 401 + side); leaves(g, k, m(open ? [[12, 33, 10, 9], [21, 32, 10, 9]] : [[12, 33, 10, 9], [26, 33, 13, 9]]), 56, 811 + side, 0.2); leaves(g, k, m(open ? [[9, 49, 8, 7], [20, 51, 11, 6]] : [[9, 49, 8, 7], [22, 50, 12, 7], [36, 51, 11, 6]]), 52, 1301 + side, 0.6);
    for (let i = 0; i < 7; i++) { const x = 8 + hash(i + 900 + side) * (open ? 20 : 32), y = 18 + hash(i + 930 + side) * 32; if (LAND[k].fruit) { LAND[k].fruit(g, side < 0 ? x : 50 - x, y, i); continue; } P(g, side < 0 ? x : 50 - x, y, LAND[k].berry); P(g, side < 0 ? x : 50 - x, y - 1, LAND[k].leaf[5]); } });
  const bushFront = (k) => spr(`b:bushfront:${k}`, 50, 16, (g) => leaves(g, k, [[8, 11, 9, 5], [22, 12, 11, 4], [36, 11, 11, 5], [44, 11, 6, 5]], 60, 1701, 0.3));
  const hollow = (k) => spr(`b:hollow:${k}`, 56, 54, (g) => { const C = LAND[k].leaf; leaves(g, k, [[14, 19, 11, 9], [42, 20, 11, 9], [28, 13, 13, 9], [20, 22, 9, 8], [36, 22, 9, 8]], 44, 2101, 1.1); E(g, 28, 34, 21, 17, C[0]); E(g, 28, 35, 17, 16, '#030507'); for (const [x0, y0, x1, y1] of [[10, 18, 19, 30], [46, 16, 37, 29], [8, 40, 16, 35], [47, 38, 39, 35], [28, 14, 25, 24]]) { L(g, x0, y0, x1, y1, C[2]); P(g, x1, y1, C[3]); } for (let i = 0; i < 18; i++) { const a = hash(i + 41) * 6.28; P(g, 28 + Math.cos(a) * 17, 35 + Math.sin(a) * 15, C[2]); } });
  const owlFig = (k, turn) => spr(`b:owl:${k}:${turn}`, 16, 18, (g) => { const O = LAND[k].owl; // (feet at 8, 17)
    Q(g, [[3, 9], [5, 7], [11, 7], [13, 10], [12, 16], [9, 18], [6, 18], [4, 15]], O[0]); Q(g, [[4, 9], [8, 8], [9, 16], [6, 17], [4, 14]], O[1]); for (const [x, y] of [[6, 10], [8, 11], [6, 12], [8, 13], [6, 14], [7, 16]]) P(g, x, y, O[3]); L(g, 12, 9, 11, 16, O[0]); // breast and folded wing
    E(g, 8, 5, 5, 3.6, O[1]); P(g, 3, 1, O[1]); P(g, 4, 2, O[1]); P(g, 13, 1, O[0]); P(g, 12, 2, O[0]); E(g, 6 + turn, 5, 2.2, 2.4, O[2]); E(g, 10 + turn, 5, 2.2, 2.4, O[2]); P(g, 5 + turn, 3, O[3]); P(g, 9 + turn, 3, O[3]); P(g, 8 + turn, 6, '#e0a040'); P(g, 8 + turn, 7, '#a86a24'); // (tufts, the two discs of its face, the beak)
    R(g, 6, 17, 2, 1, '#e0a040'); R(g, 9, 17, 2, 1, '#a86a24'); outline(g, 16, 18, '#05080c'); });
  // what lies in the hollow, large enough to be glad about
  const FIND = {
    gold: () => spr('b:find:gold', 26, 24, (g) => { const W = HIDE; Q(g, [[8, 8], [17, 8], [22, 15], [20, 21], [5, 21], [3, 15]], W[1]); Q(g, [[8, 8], [14, 8], [15, 20], [6, 20], [4, 15]], W[2]); Q(g, [[7, 10], [11, 9], [10, 17], [6, 17]], W[3]); Q(g, [[8, 8], [6, 4], [10, 5], [12, 3], [15, 5], [19, 4], [17, 8]], W[2]); L(g, 6, 4, 10, 5, W[3]); R(g, 8, 8, 9, 1, '#d8b060'); L(g, 17, 9, 20, 12, '#d8b060'); L(g, 12, 13, 14, 17, W[1]); P(g, 13, 12, W[1]);
      for (const [x, y] of [[4, 21], [9, 22], [15, 21], [20, 22], [12, 21], [22, 20], [1, 22]]) { E(g, x, y, 1.4, 0.8, '#b8801a'); R(g, x - 1, y - 1, 3, 1, '#ffd23a'); P(g, x - 1, y - 1, '#fff6b8'); } outline(g, 26, 24, '#0a0604'); }),
    gem: (col) => spr(`b:find:gem:${col}`, 26, 24, (g) => { Q(g, [[13, 1], [19, 8], [17, 18], [13, 22], [9, 18], [7, 8]], col); g.globalAlpha = 0.45; Q(g, [[13, 1], [19, 8], [17, 18], [13, 22], [13, 9]], '#0a0820'); g.globalAlpha = 0.5; Q(g, [[13, 1], [7, 8], [13, 9]], '#ffffff'); g.globalAlpha = 0.22; Q(g, [[7, 8], [13, 9], [13, 22], [9, 18]], '#ffffff'); g.globalAlpha = 1; L(g, 13, 2, 8, 8, '#ffffff'); P(g, 10, 11, '#ffffff'); P(g, 10, 12, '#ffffff'); L(g, 5, 20, 9, 23, '#3a2c20'); L(g, 21, 19, 16, 23, '#3a2c20'); outline(g, 26, 24, '#08060e'); }),
    relic: () => spr('b:find:relic', 26, 24, (g) => { Q(g, [[2, 11], [24, 11], [23, 22], [3, 22]], HIDE[1]); Q(g, [[2, 11], [14, 11], [14, 22], [3, 22]], HIDE[2]); Q(g, [[2, 9], [5, 3], [21, 2], [25, 8], [24, 10], [3, 11]], HIDE[1]); Q(g, [[2, 9], [5, 3], [14, 2], [14, 9]], HIDE[3]); R(g, 3, 10, 21, 2, '#fff0a0'); R(g, 5, 10, 17, 1, '#ffffff'); for (const x of [5, 19]) { R(g, x, 12, 2, 10, '#8a8a78'); P(g, x, 12, '#d8d8c0'); L(g, x, 3, x, 9, '#8a8a78'); } R(g, 11, 12, 5, 5, '#c8a040'); R(g, 12, 13, 3, 3, '#1a100a'); P(g, 11, 12, '#fff0a0'); L(g, 7, 18, 10, 20, HIDE[0]); outline(g, 26, 24, '#0a0604'); }) };
  const sleeper = (id, k) => spr(`b:sleeper:${id}:${k}`, 60, 48, (g) => { const f = G.Art.sprite(G.UNITS[id].sprite, 1).walk[0], s = f.c, d = s.getContext('2d').getImageData(0, 0, s.width, s.height).data; let x0 = s.width, x1 = 0, y0 = s.height; for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) if (d[(y * s.width + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); }
    const h = f.ay - y0, q = Math.min(1, 38 / h, 46 / (x1 - x0 + 1)); g.imageSmoothingEnabled = q < 1; g.imageSmoothingQuality = 'high'; const mid = f.face && f.face.r ? f.face.x * 0.6 + ((x0 + x1) / 2) * 0.4 : (x0 + x1) / 2; g.drawImage(s, 30 - mid * q, 48 - f.ay * q, s.width * q, s.height * q); g.globalCompositeOperation = 'source-atop'; g.fillStyle = k === 'ash' || LAND[k].warm ? 'rgba(40,8,8,0.2)' : 'rgba(8,20,54,0.2)'; g.fillRect(0, 0, 60, 48); g.fillStyle = k === 'ash' || LAND[k].warm ? 'rgba(255,170,90,0.14)' : 'rgba(190,230,255,0.14)'; g.fillRect(0, 0, 28, 48); g.globalCompositeOperation = 'source-over'; });
  let veil = null; const blurEdge = () => spr('b:bluredge', 34, 24, (g) => { for (let y = 0; y < 24; y++) for (let x = 0; x < 34; x++) { const q = ((x - 16.5) / 14.4) ** 2 + ((y - 11) / 14.5) ** 2; if (q > 1 || (q > 0.86 && (x + y) % 2)) P(g, x, y, '#000'); } });
  const nightBlur = (g, k, paint, cx, by) => { if (!veil) { veil = document.createElement('canvas'); veil.width = 100; veil.height = 64; } const q = veil.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, 100, 64); paint(q);
    q.globalCompositeOperation = 'destination-out'; q.drawImage(blurEdge(), cx - 17, by - 21); q.globalCompositeOperation = 'source-atop'; const c = k === 'ash' || LAND[k].warm ? '40,10,6' : '6,18,44'; R(q, 0, by - 27, 100, 27, `rgba(${c},0.3)`); R(q, 0, by - 9, 100, 9, `rgba(${c},0.22)`); R(q, 0, by - 4, 100, 4, `rgba(${c},0.25)`); g.drawImage(veil, 0, 0); };
  const bush = (g, t, b, openT, o) => { const k = o.land, C = LAND[k], cx = 60, by = 60, u = b && b.phase !== 'closed' ? Math.min(1, openT * 2.6) : 0, open = 1 - (1 - u) * (1 - u);
    if (C.back) C.back(g, t); else g.drawImage(bushBack(k), 0, 0);
    // mist (or drifting snow, or embers) low between the trees
    if (!C.back) for (let i = 0; i < 4; i++) { const w = 20 + hash(i + 3) * 26, fx = ((hash(i + 5) * 150 + t * (i % 2 ? 1.6 : -1.1)) % 150 + 150) % 150 - 44; R(g, fx, 33 + i * 1.6, w, 1, C.sky[4]); R(g, fx + 6, 34 + i * 1.6, w - 14, 1, C.sky[3]); }
    if (C.post) C.post(g, t); else g.drawImage(signpost(k), 0, 0);
    // the owl on its sign: turns its head, blinks one disc after the other, stares when the leaves open
    if (C.watch) C.watch(g, t, open > 0 ? 1 : Math.sin(t * 0.45) > 0.2 ? 1 : -1, open > 0 && openT < 3); else { const cyc = Math.sin(t * 0.45), turn = open > 0 ? 1 : cyc > 0.2 ? 1 : -1, ox = 3, oy = 14 + (Math.sin(t * 1.4) > 0.6 ? 0 : 0); g.drawImage(owlFig(k, turn), ox, oy); const sh = blink(t, 3.9, 0.22), wide = open > 0 && openT < 3; for (const [ex, off] of [[6, 0], [10, 0.09]]) { if (sh && blink(t, 3.9, 0.13, -off)) R(g, ox + ex + turn - 1, oy + 5, 2, 1, C.owl[0]); else { R(g, ox + ex + turn - 1, oy + 4, 2, 2, k === 'ash' ? '#ff9a3a' : '#ffd84a'); P(g, ox + ex + turn - (turn > 0 ? 0 : 1), oy + (wide ? 4 : 5), '#120c0a'); if (wide) P(g, ox + ex + turn - 1, oy + 3, k === 'ash' ? '#ff9a3a' : '#ffd84a'); } } }
    const gobs = b && b.out === 'gobs' && open > 0, noticed = gobs && openT > 1.8, burst = t % 2.6 < 0.6, rust = !open ? (burst ? Math.sin(t * 40) * 1.3 : 0) : gobs && !noticed ? Math.sin(t * 9) * 1.2 : 0;
    g.drawImage(hollow(k), cx - 28, by - 54);
    if (open > 0) { if (gobs) nightBlur(g, k, (q) => o.goblins(q, t, noticed, cx, by - 3), cx, by - 3); else if (b.out === 'card' && b.card && G.UNITS[b.card.id]) { const br = Math.sin(t * 1.3) > 0 ? 1 : 0; g.drawImage(sleeper(b.card.id, k), cx - 30, by - 48 + br); }
      else { const col = b.out === 'gem' ? (G.gemInfo && G.gemInfo(b.gem) && G.gemInfo(b.gem).color) || '#5aa8ff' : null, lift = b.out === 'gem' ? Math.round(Math.sin(t * 1.6)) : 0; for (let i = 0; i < 8; i++) { const a = i * 0.785 + t * 0.25, r0 = 13, r1 = 16 + Math.sin(t * 2 + i * 2) * 2; if (i % 2 === 0 || b.out === 'gem') L(g, cx + Math.cos(a) * r0, by - 21 + Math.sin(a) * r0, cx + Math.cos(a) * r1, by - 21 + Math.sin(a) * r1, col || '#ffd87a'); } g.drawImage(col ? FIND.gem(col) : (FIND[b.out] || FIND.gold)(), cx - 13, by - 32 + lift);
        for (let i = 0; i < 3; i++) if (Math.sin(t * 3 + i * 2.1) > 0.55) { const x = cx + [-6, 5, 1][i], y = by - [26, 18, 12][i]; P(g, x, y, '#ffffff'); P(g, x - 1, y, '#fff6c0'); P(g, x + 1, y, '#fff6c0'); P(g, x, y - 1, '#fff6c0'); P(g, x, y + 1, '#fff6c0'); } } }
    const op = open > 0.35, d = Math.round(open * 7), sink = Math.round(open * 2), bounce = u >= 1 && openT < 0.9 ? Math.round(Math.sin(openT * 18) * 1.4 * (0.9 - openT)) : 0;
    g.drawImage(bushHalf(k, 1, op), Math.round(cx - 11 + d - rust * 0.6 + bounce), by - 56 + sink); g.drawImage(bushHalf(k, -1, op), Math.round(cx - 39 - d + rust - bounce), by - 56 + sink);
    if (open > 0) g.drawImage(bushFront(k), cx - 25, by - 9); // the leaves in front that stay where they are
    if (open > 0 && b.out === 'card' && (openT < 2.4 || openT % 11 > 8)) for (let i = 0; i < 3; i++) { const ph = (t * 0.45 + i / 3) % 1, zx = Math.round(cx + 8 + ph * 8), zy = Math.round(by - 38 - ph * 14), z = ph < 0.5 ? 3 : 4; R(g, zx, zy, z, 1, '#e8f0ff'); L(g, zx + z - 1, zy, zx, zy + z - 1, '#e8f0ff'); R(g, zx, zy + z - 1, z, 1, '#e8f0ff'); } // still half asleep
    // closed: something looks out between the leaves; it ducks when the bush shakes
    if (!open) { const q = (t % 5.2), look = Math.round(Math.sin(t * 0.8)), vis = !burst && !(q > 2.4 && q < 2.52) && !(q > 2.75 && q < 2.87); E(g, cx, 35, 9, 4.4, C.leaf[0]); E(g, cx, 35, 7.6, 3.2, '#020304'); for (const [x, y, c] of [[52, 33, 2], [54, 31, 3], [68, 38, 1], [66, 32, 2], [53, 38, 1], [60, 30, 3], [61, 40, 1]]) { P(g, x, y, C.leaf[c]); P(g, x + 1, y, C.leaf[c]); }
      if (vis) for (const m of [-1, 1]) { const ex = cx + m * 4 + look; const X = Math.round(ex) - (m < 0 ? 3 : 1), Y = C.eyes || ['#ffd23a', '#ff9a2a', '#ffe88a', '#8a6a1a']; R(g, X, 34, 5, 1, Y[0]); R(g, X + 1, 35, 3, 1, Y[1]); R(g, X + 1 + (m < 0 ? 0 : 1), 33, 2, 1, Y[2]); P(g, X + (m < 0 ? 0 : 4), 33, Y[3]); R(g, X + 2 + look, 33, 1, 3, '#1a0c06'); } else if (!burst) R(g, cx - 4, 35, 9, 0, '#000'); }
    if (!open && t % 2.6 < 0.95) for (let i = 0; i < 5; i++) { const ph = ((t % 2.6) / 0.95 + i * 0.22) % 1; P(g, cx - 22 + i * 11 + Math.sin(t * 6 + i) * 3, by - 44 + ph * 40, C.leaf[i % 2 ? 4 : 5]); P(g, cx - 21 + i * 11 + Math.sin(t * 6 + i) * 3, by - 44 + ph * 40, C.leaf[3]); }
    if (open > 0 && openT < 1.4) for (let i = 0; i < 12; i++) { const a = hash(i + 7) * 6.28, r = openT * (12 + hash(i) * 22); P(g, cx + Math.cos(a) * r, by - 26 + Math.sin(a) * r * 0.7 + openT * openT * 14, C.leaf[3 + (i % 3)]); }
    // fireflies, snow or embers in the air before us
    if (C.air) C.air(g, t); else for (let i = 0; i < (k === 'forest' ? 6 : 14); i++) { if (k === 'forest') { const on = Math.sin(t * 1.7 + i * 2.3) > 0.1; if (on) { const x = 8 + hash(i + 21) * 88 + Math.sin(t * 0.7 + i * 3) * 5, y = 26 + hash(i + 25) * 30 + Math.sin(t * 0.9 + i) * 4; P(g, x, y, C.mote); if (Math.sin(t * 1.7 + i * 2.3) > 0.8) P(g, x + 1, y, '#6a9a4a'); } }
      else { const q = (t * (k === 'snow' ? 0.09 : 0.12) + hash(i + 31)) % 1, y = k === 'snow' ? q * 66 - 1 : 64 - q * 66; P(g, (hash(i + 35) * 110 + Math.sin(t * 0.8 + i) * 5 + (k === 'snow' ? -q * 14 : q * 12) + 100) % 100, y, i % 3 ? C.mote : C.leaf[4]); } }
  };
  const bushLight = (c, L0, t, b, openT, land) => { const cold = LAND[land] && LAND[land].light ? LAND[land].light : land === 'ash' ? 'rgba(255,140,70,A)' : 'rgba(180,215,255,A)'; glow(c, L0.ax + 26 * 3, L0.ay + 11 * 3, 96, cold, 0.2); if (b && b.phase !== 'closed' && b.out !== 'gobs' && b.out !== 'card') { const u = Math.min(1, openT * 2.6); glow(c, L0.ax + 60 * 3, L0.ay + 40 * 3, 78 + Math.sin(t * 5) * 4, b.out === 'gem' ? 'rgba(200,190,255,A)' : 'rgba(255,205,100,A)', 0.2 * u); } };

  // =================================================================================================================
  //  THE DRUNK DWARF — a cellar tavern by firelight, long past closing. Borin and the two locked arms are the figure of
  //  js/eventart.js; round him now: the hearth he is lit by, hams and onions in the rafters, a blue window, barrels, the
  //  last of his rivals asleep on one of them, a cat. His head is painted anew: a nose like a potato, a drooping eye, a
  //  scar, a gold tooth. res: he lost (the coins fly, the sleeper wakes) | he won (he roars) | you declined
  // =================================================================================================================
  const HEARTH = [12, 24];
  const tavern = () => full('b:tavern', (g) => {
    // the wall, plank by plank, going from ember brown to black the further it is from the fire
    R(g, 0, -16, 100, 80, '#120b0d'); for (const [r, c] of [[96, '#1a1012'], [80, '#241614'], [66, '#321d16'], [53, '#432618'], [41, '#57321b'], [30, '#6e401f']]) E(g, HEARTH[0], HEARTH[1], r, r * 0.86, c);
    for (let x = 34; x < 100; x += 9) for (let y = -16; y < 44; y++) { const d = Math.hypot(x - HEARTH[0], y - HEARTH[1]); P(g, x, y, d < 41 ? '#3a2014' : d < 60 ? '#2a1712' : '#180e0f'); if (d < 66) P(g, x + 1, y, d < 41 ? '#7e4a24' : '#4c2c1a'); } for (const [x, y] of [[38, -4], [48, 20], [56, 2], [66, -8], [75, 14], [92, -2]]) { P(g, x, y, '#1a0f0e'); P(g, x, y + 1, '#1a0f0e'); }
    R(g, 0, 40, 100, 24, '#2a1812'); R(g, 0, 40, 60, 24, '#3c2216'); R(g, 0, 40, 36, 24, '#4c2c1a');
    // a small window: the night outside, snow on its sill
    R(g, 38, -7, 17, 19, '#170d0c'); R(g, 40, -5, 13, 15, '#101c40'); R(g, 40, 2, 13, 8, '#1a2c5c'); for (const [x, y] of [[42, -3], [50, 0], [44, 5], [48, -4]]) P(g, x, y, '#c8d8ff'); R(g, 48, 4, 4, 2, '#e8f0ff'); R(g, 49, 3, 2, 4, '#e8f0ff'); P(g, 50, 5, '#b8c8ea'); L(g, 46, -5, 46, 9, '#170d0c'); L(g, 40, 2, 52, 2, '#170d0c'); R(g, 37, 11, 19, 2, '#6e401f'); R(g, 37, 11, 19, 1, '#9a6030'); R(g, 40, 9, 5, 1, '#a8c0e8'); R(g, 38, -7, 1, 18, '#6e401f');
    // the hearth: rough stones, a black mouth, a mantel with a row of odd mugs and somebody's skull
    Q(g, [[-2, 44], [-2, 3], [27, 3], [29, 10], [31, 44]], '#2a1a18'); for (const [x, y, w, h, c] of [[0, 4, 8, 5, 1], [9, 4, 7, 4, 2], [17, 4, 9, 5, 1], [23, 10, 6, 6, 2], [24, 17, 6, 5, 1], [23, 23, 7, 6, 2], [25, 30, 6, 5, 1], [24, 36, 7, 7, 2], [0, 10, 3, 6, 2], [0, 17, 2, 7, 1]]) { R(g, x, y, w, h, c === 1 ? '#5a4038' : '#4a342f'); R(g, x, y, w, 1, '#7a584a'); R(g, x, y, 1, h, '#8e6850'); } R(g, 23, 11, 1, 32, '#ff9a4a'); R(g, 3, 10, 20, 1, '#ff9a4a');
    Q(g, [[3, 44], [3, 14], [7, 10], [19, 10], [23, 14], [23, 44]], '#0e0707'); Q(g, [[4, 44], [4, 26], [9, 20], [17, 20], [22, 26], [22, 44]], '#2c0e08'); R(g, -1, 0, 32, 3, '#2a180f'); R(g, -1, 0, 32, 1, '#8a5a30'); R(g, -1, 3, 32, 1, '#120a08');
    for (const [x, c, c2] of [[2, '#6a6c70', '#a8a8a0'], [21, '#8a4a2a', '#c87a48']]) { R(g, x, -5, 4, 5, c); R(g, x, -5, 1, 5, c2); R(g, x + 4, -4, 1, 3, c); } E(g, 11, -4, 3, 2.6, '#cbb88e'); R(g, 10, -2, 4, 2, '#a8946c'); P(g, 10, -4, '#1a0e0a'); P(g, 12, -4, '#1a0e0a'); P(g, 11, -2, '#1a0e0a'); P(g, 13, -2, '#1a0e0a'); L(g, 9, -6, 12, -7, '#efe0b4'); R(g, 27, -4, 2, 4, '#5a7a3a'); R(g, 27, -6, 1, 2, '#5a7a3a'); P(g, 27, -3, '#b8d87a'); // (whose skull it is, he will not say)
    // rafters, and what hangs there to be smoked
    R(g, 0, -16, 100, 3, '#0d0809'); R(g, 0, -13, 62, 1, '#6e401f'); R(g, 62, -13, 38, 1, '#33201a');
    const ham = (x, y, s) => { L(g, x, -13, x, y - 6, '#8a6a44'); Q(g, [[x - 1, y - 6], [x + 2, y - 6], [x + 5 * s, y], [x + 4 * s, y + 5], [x, y + 7], [x - 4 * s, y + 4], [x - 4 * s, y - 1]], '#5c2418'); E(g, x - 1, y + 1, 3 * s, 4, '#8e3e26'); E(g, x - 2, y, 1.6, 2.4, '#c8683a'); P(g, x - 2, y - 2, '#f0a468'); R(g, x - 1, y - 7, 3, 2, '#e0cfa4'); L(g, x - 3, y + 4, x + 3, y + 5, '#3a1410'); }; ham(33, -4, 1);
    L(g, 80, -13, 80, -7, '#5a4430'); for (const [x, y] of [[78, -8], [82, -8], [80, -6], [78, -4], [82, -4], [80, -2], [79, 0]]) { E(g, x, y, 1.7, 1.6, '#7a4a24'); P(g, x - 1, y - 1, '#d09a50'); } // onions on a string
    for (let i = 0; i < 4; i++) { const x = 60 + i * 4; Q(g, [[x, -13], [x + 3, -13], [x + 3, -9 + (i % 2)], [x, -9 + (i % 2)]], '#5c2418'); L(g, x, -12, x, -10, '#a8502e'); } // sausages over the beam
    // barrels, stacked, their heads toward us
    const barrel = (x, y, r) => { E(g, x, y, r, r, '#120a0a'); E(g, x, y, r - 1, r - 1, '#3e2417'); E(g, x - 0.6, y - 0.4, r - 2.4, r - 2.4, '#55331d'); for (let k = -r + 3; k < r - 1; k += 3) { const h = Math.sqrt(Math.max(0, (r - 2.6) ** 2 - k * k)); L(g, x + k, y - h, x + k, y + h, '#3a2114'); } for (const [dx, dy] of [[-0.75, -0.55], [-0.88, -0.3], [-0.93, 0], [-0.86, 0.32]]) P(g, x + dx * r, y + dy * r, '#a8683a'); }; barrel(98, 1, 9); barrel(82, 13, 9); barrel(99, 18, 9); R(g, 96, 3, 3, 2, '#a8843a'); R(g, 97, 5, 1, 2, '#a8843a');
  });
  const drinkerFig = (awake) => spr(`b:drinker:${awake}`, 26, 18, (g) => { const S = ['#8a4a34', '#b86c48', '#dc9464', '#f4b884']; // (one more who bet against Borin: cheek on his arm, cap over one ear)
    Q(g, [[2, 17], [4, 11], [12, 10], [24, 12], [26, 17]], '#2c3a34'); Q(g, [[2, 17], [4, 11], [12, 10], [13, 14], [8, 17]], '#46584c'); L(g, 4, 11, 11, 10, '#8a9a6a');
    E(g, 11, 8, 5.4, 4.6, S[0]); E(g, 10.4, 7.6, 4.8, 4, S[1]); E(g, 8.6, 7.4, 2.6, 2.4, S[2]); E(g, 5, 9, 2, 1.6, '#c85a44'); P(g, 4, 8, '#ffa888'); // red nose
    Q(g, [[8, 5], [12, 1], [19, 2], [23, 7], [21, 12], [17, 8], [10, 5]], '#5a2430'); Q(g, [[8, 5], [12, 1], [16, 1], [15, 5]], '#8c3a42'); E(g, 22.6, 12, 1.6, 1.5, '#d8c8a0'); // a long cap with a bobble
    if (awake) { E(g, 8, 6.6, 1.6, 1.6, '#fff4d8'); P(g, 8, 7, '#1a0e0a'); R(g, 6, 10, 3, 2, '#2a0e0a'); } else { R(g, 7, 7, 3, 1, '#4a2018'); L(g, 6, 11, 9, 11, '#4a2018'); }
    Q(g, [[8, 11], [14, 11], [15, 14], [10, 15]], '#8a7a62'); L(g, 6, 11, 5, 13, '#8a7a62'); L(g, 9, 12, 9, 15, '#b8a888'); outline(g, 26, 18, '#0c0708'); });
  // Borin's head. pose: sly | grim | win (he won: roaring) | lose (he lost: he cannot believe it)
  const BRD = ['#5e1c0a', '#92330f', '#c9511b', '#ee8038', '#ffb765'], SK = ['#5a2a22', '#96503a', '#c97a54', '#eba476', '#ffd0a0'], IR = ['#1e1a22', '#3c3840', '#625e68', '#96909a', '#ffce9a'];
  const borinHead = (pose) => spr(`b:borin:${pose}`, 44, 46, (g) => { g.translate(-46, 8); const lo = pose === 'lose', win = pose === 'win', grim = pose === 'grim';
    // the ears: thick, one with a bite out of it and a brass ring
    Q(g, [[59, 10], [56, 9], [54, 13], [57, 18], [60, 18]], SK[2]); P(g, 55, 12, SK[4]); P(g, 56, 13, SK[1]); P(g, 57, 15, SK[1]); P(g, 55, 16, SK[2]); P(g, 56, 18, '#ffd23a'); P(g, 56, 19, '#c89a1a'); P(g, 57, 19, '#ffd23a'); Q(g, [[77, 10], [80, 9], [82, 13], [79, 18], [76, 18]], SK[1]); P(g, 80, 12, SK[0]); P(g, 81, 10, SK[0]);
    // the face: broad as a shovel, red from the fire and the ale
    Q(g, [[59, 7], [77, 7], [78, 13], [77, 20], [72, 24], [63, 24], [59, 19], [58, 12]], SK[1]); Q(g, [[59, 7], [72, 7], [73, 14], [71, 20], [63, 23], [59, 18], [58, 12]], SK[2]); Q(g, [[59, 8], [65, 8], [65, 11], [60, 13]], SK[3]); E(g, 62, 17, 2.6, 2, SK[3]); E(g, 61.6, 17.4, 1.8, 1.2, '#f07a58'); E(g, 75, 17.4, 1.8, 1.2, '#b8482e'); R(g, 60, 16, 2, 1, SK[4]);
    L(g, 63, 8, 73, 8, SK[1]); L(g, 66, 9, 71, 9, SK[1]); P(g, 59, 14, SK[1]); P(g, 77, 14, SK[0]); // wrinkles under the rim of the cap
    // the eyes: one wide and bloodshot, on you; the other half shut, where the axe went past
    if (win) { L(g, 60, 14, 62, 12, SK[0]); L(g, 62, 12, 65, 14, SK[0]); L(g, 70, 14, 72, 12, SK[0]); L(g, 72, 12, 75, 14, SK[0]); P(g, 59, 15, SK[1]); P(g, 60, 16, SK[1]); }
    else { R(g, 60, 11, 6, 4, SK[0]); R(g, 61, 12, 4, lo ? 3 : 2, '#fff4dc'); P(g, 64, 13, '#e08a7a'); R(g, 60, 14 + (lo ? 1 : 0), 5, 1, SK[1]); if (lo) { R(g, 70, 11, 6, 4, SK[0]); R(g, 71, 12, 4, 3, '#f0dcc0'); } else { R(g, 70, 12, 6, 2, SK[0]); R(g, 71, 13, 4, 1, '#e8d0b0'); R(g, 70, 11, 6, 1, SK[2]); R(g, 70, 14, 5, 1, SK[3]); } }
    for (const [x, y] of [[76, 8], [75, 9], [75, 10], [74, 11], [74, 15], [73, 16], [73, 17], [72, 18]]) P(g, x, y, '#ffc0a0'); for (const [x, y] of [[77, 9], [76, 11], [75, 15], [74, 17]]) P(g, x, y, SK[0]); // the scar, brow to cheek
    // brows like hedges
    { const u = lo ? -2 : 0; if (grim) { L(g, 58, 9, 66, 12, BRD[2]); L(g, 58, 8, 66, 11, BRD[3]); L(g, 70, 12, 78, 9, BRD[1]); L(g, 70, 11, 77, 8, BRD[2]); } else { R(g, 59, 10 + u, 7, 2, BRD[2]); R(g, 59, 9 + u, 5, 1, BRD[3]); P(g, 58, 10 + u, BRD[3]); P(g, 58, 11 + u, BRD[2]); R(g, 70, 9 + u, 4, 2, BRD[2]); R(g, 75, 9 + u, 3, 2, BRD[1]); P(g, 78, 11 + u, BRD[1]); P(g, 59, 9 + u, BRD[4]); P(g, 61, 9 + u, BRD[4]); } }
    // the cap: iron, riveted, dented on one side, the fire along its edge
    Q(g, [[57, 8], [58, 2], [62, -3], [68, -5], [74, -3], [78, 2], [79, 8]], IR[1]); Q(g, [[58, 8], [59, 2], [63, -3], [69, -4], [70, 2], [68, 8]], IR[2]); Q(g, [[59, 6], [60, 1], [63, -2], [66, -3], [63, 3], [62, 7]], IR[3]); L(g, 58, 5, 59, 1, IR[4]); L(g, 60, 0, 63, -3, IR[4]); Q(g, [[72, -2], [76, 0], [75, 3], [72, 2]], IR[0]); L(g, 72, 3, 75, 4, IR[2]); L(g, 67, -5, 68, 5, IR[0]); P(g, 68, -6, IR[2]); P(g, 68, -7, IR[3]);
    R(g, 56, 5, 24, 3, IR[1]); R(g, 56, 5, 14, 1, IR[3]); R(g, 56, 5, 5, 1, IR[4]); R(g, 56, 7, 24, 1, IR[0]); for (const x of [58, 62, 66, 70, 74, 78]) P(g, x, 6, x < 68 ? '#ffe0b8' : '#8a8490');
    // the beard, new grown over the old: red and gold on the fire's side, plum dark on the other
    Q(g, [[58, 17], [62, 21], [74, 21], [78, 17], [79, 24], [77, 31], [73, 36], [63, 36], [59, 31], [57, 24]], BRD[1]); Q(g, [[58, 17], [62, 21], [70, 21], [71, 28], [69, 35], [63, 36], [59, 31], [57, 24]], BRD[2]); Q(g, [[58, 18], [61, 21], [63, 28], [62, 34], [59, 30], [57, 24]], BRD[3]); for (const [x0, y0, x1, y1, c] of [[59, 21, 60, 30, BRD[4]], [62, 24, 63, 34, BRD[3]], [65, 25, 65, 35, BRD[1]], [67, 25, 67, 35, BRD[3]], [70, 25, 69, 35, BRD[1]], [72, 24, 72, 35, BRD[2]], [75, 23, 74, 33, BRD[0]], [77, 21, 77, 28, BRD[0]], [61, 26, 61, 31, BRD[2]]]) L(g, x0, y0, x1, y1, c);
    // the mouth in it
    if (win) { Q(g, [[62, 23], [74, 23], [73, 28], [70, 30], [65, 30], [62, 27]], '#2a0a0c'); R(g, 63, 23, 10, 2, '#fff0d0'); for (const x of [65, 68, 71]) R(g, x, 23, 1, 2, '#c8a888'); R(g, 66, 23, 2, 2, '#ffd23a'); E(g, 68, 28, 2.6, 1.2, '#c8485a'); }
    else if (grim) { R(g, 62, 23, 12, 4, '#2a0a0c'); R(g, 63, 24, 10, 2, '#fff0d0'); for (const x of [65, 68, 71]) R(g, x, 24, 1, 2, '#a88868'); R(g, 66, 24, 2, 2, '#ffd23a'); }
    else if (lo) { E(g, 68, 26, 3, 2.4, '#2a0a0c'); R(g, 66, 24, 4, 1, '#fff0d0'); P(g, 67, 24, '#ffd23a'); }
    else { L(g, 63, 24, 70, 24, '#2a0a0c'); L(g, 70, 24, 73, 22, '#2a0a0c'); L(g, 65, 25, 70, 25, '#2a0a0c'); P(g, 69, 24, '#ffd23a'); P(g, 70, 23, '#fff0d0'); P(g, 71, 23, '#fff0d0'); }
    // the moustache: two great wings, waxed with candle grease
    Q(g, [[67, 19], [62, 19], [57, 22], [52, 21], [50, 18], [51, 23], [56, 26], [62, 24], [67, 22]], BRD[3]); L(g, 66, 20, 60, 21, BRD[4]); L(g, 58, 23, 53, 22, BRD[4]); L(g, 56, 25, 62, 23, BRD[2]); P(g, 50, 17, BRD[4]); P(g, 51, 21, BRD[2]); Q(g, [[69, 19], [74, 19], [79, 22], [84, 21], [86, 18], [85, 23], [80, 26], [74, 24], [69, 22]], BRD[2]); L(g, 70, 20, 76, 21, BRD[3]); L(g, 80, 25, 74, 23, BRD[0]); P(g, 86, 17, BRD[2]);
    // the nose
    E(g, 68, 16.5, 4, 3.4, SK[1]); E(g, 67.4, 16, 3.6, 3, '#d8684a'); E(g, 66.6, 15.4, 2.4, 2, '#f0906a'); R(g, 66, 10, 4, 5, SK[2]); R(g, 66, 10, 2, 5, SK[3]); P(g, 65, 14, '#ffe0c0'); P(g, 66, 14, '#ffe0c0'); P(g, 65, 15, '#ffd0a8'); P(g, 70, 17, '#a8382a'); P(g, 69, 15, '#a8382a'); P(g, 66, 18, '#6a2018'); P(g, 70, 18, '#6a2018');
    outline(g, 44, 46, '#140a08'); });
  let scratch = null;
  const dwarf = (g, t, x, res) => {
    const won = res && res.bad, lost = res && res.good, T = res ? since(res, t) : 0;
    const W = G.EvFolk && G.EvFolk.dwarf(g, t, x, res); if (W === true) return; if (!W) put(g, tavern()); // (every other land has its own place to drink, World 2 and 3 their own champion: js/eventart_dwarf.js. W: what Borin wears there)
    // the fire: three tongues over a heap of embers
    if (!W) { const f = (x0, h, w, s) => { for (let i = -w; i <= w; i++) { const k = 1 - Math.abs(i) / (w + 0.6), hh = Math.max(1, Math.round(h * k + Math.sin(t * 12 + i * 1.8 + s) * 1.5 + Math.sin(t * 7.1 + i + s) * 1.3)); R(g, x0 + i, 38 - hh, 1, hh, '#d8401a'); if (hh > 3) R(g, x0 + i, 38 - hh + 3, 1, hh - 3, '#ff8a1a'); if (hh > 7) R(g, x0 + i, 38 - hh + 7, 1, hh - 7, '#ffd84a'); if (hh > 12 && Math.abs(i) < 2) R(g, x0 + i, 38 - hh + 12, 1, hh - 12, '#fff2b0'); } }; f(9, 14, 4, 0); f(17, 12, 4, 2); f(13, 20, 5, 4); L(g, 5, 37, 20, 33, '#2a120a'); L(g, 6, 33, 21, 37, '#3a1a0c');
      for (let i = 0; i < 6; i++) { const ph = (t * 0.6 + i * 0.167) % 1; if (ph < 0.9) P(g, 13 + Math.sin(i * 2.3 + t * 2) * 6 * ph + (i % 3 - 1) * 3, 22 - ph * 16, ph < 0.4 ? '#ffd84a' : '#ff8a3a'); } }
    // the cat on the barrel: only its tail and its eyes are awake
    { const K = '#0a0608', tl = Math.round(Math.sin(t * 1.3) * 2), ey = Math.sin(t * 0.7) > -0.2; Q(g, [[88, -8], [90, -13], [94, -13], [97, -10], [99, -8]], K); E(g, 89, -10, 3, 2.4, K); P(g, 87, -13, K); P(g, 91, -13, K); L(g, 97, -9, 99, -6, K); L(g, 99, -6, 98 + (tl > 0 ? 1 : 0), -3 + Math.abs(tl), K); if (ey && !blink(t, 3.7)) { P(g, 88, -10, '#c8e84a'); P(g, 90, -10, '#c8e84a'); } L(g, 90, -13, 94, -13, '#4a2a20'); }
    // the last man to try it, asleep on a barrel (somebody losing wakes him)
    { const aw = lost && T > 0.5 && T < 7, br = !aw && Math.sin(t * 1.1) > 0 ? 1 : 0; Q(g, [[81, 23], [100, 23], [100, 27], [81, 27]], '#241410'); R(g, 81, 24, 19, 1, '#55331d'); g.drawImage(drinkerFig(!!aw), 80, 7 + br); if (!aw) for (let i = 0; i < 2; i++) { const ph = (t * 0.35 + i / 2) % 1, zx = Math.round(81 - ph * 4 + Math.sin(ph * 6) * 1.5), zy = Math.round(8 - ph * 16), z = ph < 0.5 ? 2 : 3; if (ph < 0.92) { R(g, zx, zy, z, 1, '#b8a890'); L(g, zx + z - 1, zy, zx, zy + z - 1, '#b8a890'); R(g, zx, zy + z - 1, z, 1, '#b8a890'); } } }
    // Borin and the arms: his own figure, then the firelight laid over it: warm from the left, plum dark on the right
    if (!scratch) { scratch = document.createElement('canvas'); scratch.width = 100; scratch.height = 80; } const q = scratch.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, 100, 80); q.setTransform(1, 0, 0, 1, 0, 16); G.EventArt.dwarf(q, t, x, res);
    const lx = won ? 25 : 22; q.globalCompositeOperation = 'source-atop'; R(q, lx, -16, 58 - lx, 80, 'rgba(255,140,50,0.08)'); R(q, 0, 30, lx, 34, 'rgba(24,8,30,0.14)'); R(q, 70, -16, 14, 80, 'rgba(30,8,28,0.2)'); R(q, 84, -16, 16, 80, 'rgba(30,8,28,0.34)'); R(q, 0, 53, 100, 11, 'rgba(14,6,10,0.4)');
    g.drawImage(scratch, 0, -16); if (W && W.fur) G.EvFolk.put(g, W.fur());
    const s = Math.sin(t * 1.25) * 2.2 + Math.sin(t * 3.1) * 0.8, strain = !res && Math.abs(Math.round(s)) >= 2, pose = lost ? 'lose' : won ? 'win' : strain ? 'grim' : 'sly', hb = won ? (Math.sin(t * 11) > 0 ? 1 : 0) : strain ? (Math.sin(t * 23) > 0.4 ? 1 : 0) : 0;
    g.drawImage(borinHead(pose), 46, -8 + hb);
    if (pose !== 'win') { const y = 12 + hb, lk = lost ? 1 : Math.sin(t * 0.8) > 0.5 ? 1 : 0; if (!lost && blink(t, 4.9)) R(g, 61, y, 4, 2, SK[2]); else R(g, 61 + lk, y, 2, lost ? 3 : 2, '#1a0c0a'); if (lost) R(g, 72, y, 2, 3, '#1a0c0a'); else P(g, 72, y + 1, '#1a0c0a'); } if (W) W.dress(g, hb);
    if (strain) { const ph = (t * 1.6) % 1; P(g, 80 + ph * 5, 6 + ph * 8, '#d8f0ff'); P(g, 56 - ph * 5, 7 + ph * 7, '#d8f0ff'); P(g, 60, 13 - 2, '#ff9a7a'); }
    // the candle stub on the table, burnt down since he sat; coins; the stake, and where it goes
    R(g, 74, 50, 5, 1, '#3a2214'); R(g, 75, 47, 3, 3, '#e0c89a'); P(g, 75, 47, '#fff0c8'); { const f = Math.sin(t * 9.3) + Math.sin(t * 6.1); R(g, 76, 43 - (f > 0.7 ? 1 : 0), 1, 3, '#ffb040'); P(g, 76, 45, '#fff2b0'); P(g, 76, 46, '#fff2b0'); P(g, 76 + (f > 0 ? 1 : -1), 45, '#ff8a2a'); }
    if (!lost) for (const [x0, y0] of [[60, 54], [63, 54], [61, 53], [66, 54], [62, 52]]) { R(g, x0, y0 - 2, 3, 1, '#c89a1a'); P(g, x0, y0 - 2, '#ffe27a'); }
    else for (let i = 0; i < 9; i++) { const q2 = Math.min(1, T * 1.1 - i * 0.05); if (q2 <= 0) continue; const x1 = 24 + (i * 5) % 26, y1 = 51 + (i % 3), xx = 62 + (x1 - 62) * q2, yy = 50 + (y1 - 50) * q2 - Math.sin(q2 * Math.PI) * (16 + hash(i) * 14); if (q2 < 1) { R(g, xx, yy, 2, ((T * 14 + i) | 0) % 2 ? 1 : 2, '#ffd23a'); P(g, xx, yy, '#fff6c0'); } else { R(g, xx, yy, 3, 1, '#c89a1a'); P(g, xx, yy, '#ffe27a'); } }
    if (won && T < 3) for (let i = 0; i < 5; i++) { const ph = (t * 1.3 + i / 5) % 1; P(g, 94 + (i - 2) * 1.5 + Math.sin(i) * ph * 3, 32 - Math.sin(ph * Math.PI) * 6, '#fff4dc'); } // his mug dances on the table
  };
  const dwarfLight = (c, L0, t) => { if (G.EvFolk && G.EvFolk.dwarfLight(c, L0, t)) return; glow(c, L0.ax + 13 * 3, L0.ay + (28 + L0.oy) * 3, 126 + Math.sin(t * 9) * 6 + Math.sin(t * 5.9) * 5, 'rgba(255,130,50,A)', 0.22); glow(c, L0.ax + 76 * 3, L0.ay + (45 + L0.oy) * 3, 44 + Math.sin(t * 9.3) * 3, 'rgba(255,190,90,A)', 0.22); };

  G.EventArtB = { bridge, bridgeLight, plague, plagueLight, trickster, tricksterLight, bush, bushLight, dwarf, dwarfLight };
  G.EventArtB.roads = { full, since, blink, glow, deckY, ferryman, ferryFace, ferryLamp, boat, doctor, plagueDoc, docHat, docArm, LAND, signpost }; // (for the same scenes in the other lands: js/eventart_roads.js, js/eventart_plague.js, js/eventart_wilds.js)
})();
