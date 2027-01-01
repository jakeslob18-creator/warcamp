// ===== ROGUEWAR — "The Orc's Dice": a '?' event (user, 28 Dec: "Lets add a random event that is essentially playing craps, where 2 dice roll and if they
// total to 7 you lose all your money you bet, but if they don't, you win 1.2x your money you put in, and then you can roll again, and again, until you want to
// pull out. Upon losing, you must walk away."; "Make the base amount of money to play $20"; "if you don't have $20, it puts in all of your money if you choose to play, and still is 1.2x rounded up on a win") =====
// The stake is $20, or all you have if that is less; with $60 or more it is half of what you have, rounded up (user, 28 Dec: "There is no need to explain this in the event text"). Every roll without a seven makes the pot 1.2 times what it was, rounded up; a seven takes all of it.
// The picture: a 100 x 64 low-res canvas with 16 rows of headroom (y -16..63), like the other events. What stands still is painted once (G.EventArt.spr).
(() => {
  const RN = G.Run, V = G._EV; if (!V || !G.EventArt) return;
  const { spr, R, P, E, L, Q, limb, outline } = G.EventArt, { S, AW, AH, art, frame, blitArt, clipArt, say, choices, onward, mkScene } = V;
  const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const full = (key, paint) => spr(key, 100, 80, (g) => { g.translate(0, 16); paint(g); }), put = (g, cv, dx = 0, dy = 0) => g.drawImage(cv, dx, dy - 16);
  const glow = (c, x, y, r, col, a) => { const gr = c.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0)); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); };

  // ---------- the rules ----------
  const STAKE = 20, RICH = 60, GROW = 1.2, stakeNow = () => { const m = Math.floor(RN.s.money || 0); return m >= RICH ? Math.ceil(m / 2) : Math.min(STAKE, m); }, more = (pot) => Math.ceil(pot * GROW - 1e-6);
  const chance = () => RN.luck(1 / 6, false); // (Loaded Dice: a seven comes less often)
  const roll = () => { const seven = Math.random() < chance(); for (;;) { const a = 1 + ((Math.random() * 6) | 0), b = 1 + ((Math.random() * 6) | 0); if ((a + b === 7) === seven) return [a, b]; } };

  // ---------- the picture: a hide tent by torchlight, a war drum for a table ----------
  const TORCH = [9, 5], O = ['#1c2a15', '#35502a', '#517a35', '#749d45', '#b9c868'], IR = ['#1d1c22', '#3a3940', '#5c5b62', '#8b8a90', '#e8b27a'], BN = ['#7c6a4a', '#b8a47a', '#e2d3a8', '#fbf2d4'], LE = ['#2c170f', '#4e2b1a', '#784527', '#a8693a', '#dc9a58'];
  const tent = () => full('od:tent', (g) => {
    R(g, 0, -16, 100, 80, '#160c0e'); for (const [r, c] of [[92, '#1f1112'], [76, '#2b1815'], [61, '#3b2019'], [47, '#4e2a1d'], [34, '#643722'], [21, '#7f4a29']]) E(g, TORCH[0], TORCH[1], r, r * 0.9, c);
    // hides, sewn edge to edge. (user, 30 Dec: "Make the orcs dice event background go to the top of the ui box it's in, rather than look like it is hanging from a couple posts": no ridge pole, all of it goes on above the picture)
    for (const [x0, x1] of [[18, 14], [33, 31], [70, 73], [87, 92]]) { for (let y = -16; y < 48; y++) { const x = x0 + ((x1 - x0) * (y + 12)) / 60, d = Math.hypot(x - TORCH[0], y - TORCH[1]); P(g, x, y, d < 34 ? '#3a1e15' : d < 61 ? '#27130f' : '#120a0b'); if (d < 61) P(g, x + 1, y, d < 34 ? '#94592f' : '#5a3220'); if (y % 5 === 0) { P(g, x - 1, y, '#c39a62'); P(g, x + 1, y + 1, '#c39a62'); } } }
    for (const [x, y, w, h] of [[22, 30, 6, 4], [90, -4, 5, 5]]) { R(g, x, y, w, h, '#2e1712'); R(g, x + 1, y + 1, w - 2, h - 2, '#5a3322'); P(g, x, y - 1, '#c39a62'); P(g, x + w, y + h, '#c39a62'); } // patches
    // the war banner behind him: red, a border of teeth
    Q(g, [[28, -17], [72, -17], [75, 34], [68, 30], [62, 35], [50, 31], [38, 35], [32, 30], [25, 34]], '#5c1416'); Q(g, [[29, -17], [52, -17], [51, 31], [38, 34], [32, 29], [26, 33]], '#8a201d'); for (const [x, w] of [[33, 2], [41, 3]]) Q(g, [[x, -17], [x + w, -17], [x + w - 1, 31], [x - 1, 31]], '#a93326'); for (const x of [47, 58, 66]) Q(g, [[x, -17], [x + 2, -17], [x + 3, 31], [x + 1, 31]], '#451012');
    for (let y = -15; y < 28; y += 5) { Q(g, [[27.6 - (y + 12) * 0.05, y], [31 - (y + 12) * 0.05, y + 1.5], [27.6 - (y + 12) * 0.05, y + 3]], BN[2]); Q(g, [[72.4 + (y + 12) * 0.05, y], [69 + (y + 12) * 0.05, y + 1.5], [72.4 + (y + 12) * 0.05, y + 3]], BN[0]); }
    // what he keeps on the wall: skulls on a cord, an axe, a shield
    L(g, 21, -16, 21, 24, '#c39a62'); for (const [x, y, s] of [[21, -4, 1], [21, 7, 1], [21, 17, 0.8]]) { E(g, x, y, 3.8 * s, 3.4 * s, BN[1]); E(g, x - 0.8, y - 0.8, 2.8 * s, 2.2 * s, BN[2]); R(g, x - 2, y + 2, 5, 2, BN[1]); P(g, x - 2, y, '#1c0f0c'); P(g, x - 1, y, '#1c0f0c'); P(g, x + 2, y, '#1c0f0c'); P(g, x, y + 3, '#4a3626'); P(g, x - 2, y - 3 * s, BN[3]); P(g, x + 2, y + 3, '#4a3626'); }
    E(g, 90, 8, 10, 11, '#0f090a'); E(g, 90, 8, 9, 10, '#3c2016'); E(g, 89, 7, 7.6, 8.6, '#5a3220'); L(g, 84, 1, 84, 14, '#3c2016'); L(g, 89, -1, 89, 16, '#3c2016'); L(g, 94, 2, 94, 15, '#2a160f'); E(g, 90, 8, 3.4, 3.6, '#3a3940'); E(g, 89.4, 7.4, 2.2, 2.4, '#6b6a70'); P(g, 88, 6, '#e8b27a'); for (const [x, y] of [[83, -2], [96, 0], [97, 14], [84, 16]]) { P(g, x, y, '#8b8a90'); P(g, x + 1, y + 1, '#1d1c22'); } L(g, 81, 4, 82, 12, '#b0703c');
    // the torch's post and iron basket
    R(g, 7, 9, 4, 42, '#2a150e'); R(g, 7, 9, 2, 42, '#6e4024'); R(g, 7, 9, 1, 42, '#a8683a'); for (const y of [20, 34]) { R(g, 6, y, 6, 2, '#b08a56'); R(g, 10, y, 2, 2, '#6a4a2c'); }
    Q(g, [[3, 3], [15, 3], [12, 10], [6, 10]], '#1d1c22'); L(g, 3, 3, 6, 9, '#8b8a90'); L(g, 9, 4, 9, 9, '#5c5b62'); L(g, 14, 3, 12, 9, '#3a3940'); R(g, 2, 2, 14, 2, '#3a3940'); R(g, 2, 2, 8, 1, '#e8b27a');
  });
  const flame = (g, t) => { for (let x = -5; x <= 5; x++) { const k = 1 - Math.abs(x) / 5.6, h = Math.max(1, Math.round(13 * k + Math.sin(t * 12 + x * 1.9) * 2.2 + Math.sin(t * 7.1 + x * 0.8) * 1.6)); R(g, TORCH[0] + x, 2 - h, 1, h, '#c63a18'); if (h > 3) R(g, TORCH[0] + x, 2 - h + 3, 1, h - 3, '#ff861c'); if (h > 6) R(g, TORCH[0] + x, 2 - h + 6, 1, h - 6, '#ffd64a'); if (h > 10) R(g, TORCH[0] + x, 2 - h + 10, 1, h - 10, '#fff6c4'); }
    for (let i = 0; i < 4; i++) { const u = (t * 0.6 + i * 0.27) % 1; if (u < 0.8) P(g, TORCH[0] + Math.sin(i * 2.4 + t * 2) * 5 * u, -8 - u * 9, u < 0.4 ? '#ffd64a' : '#e0602a'); } };

  // his bulk: bare to the belt, a strap across it, a necklace of knuckle bones; iron on the far shoulder
  const body = () => full('od:body', (g) => {
    Q(g, [[13, 40], [15, 29], [24, 21], [38, 15], [62, 15], [76, 21], [86, 30], [88, 40], [84, 56], [17, 56]], O[0]); Q(g, [[14, 40], [16, 29], [25, 21], [39, 15], [60, 15], [70, 22], [72, 40], [68, 56], [18, 56]], O[1]);
    Q(g, [[27, 21], [40, 13], [59, 13], [67, 20], [58, 24], [40, 24]], O[1]); Q(g, [[27, 21], [40, 13], [47, 13], [46, 23], [36, 24]], O[2]); L(g, 28, 20, 39, 14, O[4]); // the slope of the neck
    E(g, 38, 33, 13, 9, O[2]); E(g, 35, 30, 9, 5.4, O[3]); E(g, 31, 28, 4, 2.2, O[4]); E(g, 62, 33, 12, 9, O[1]); E(g, 59, 30, 7, 4.6, O[2]); // the chest, two slabs of it
    L(g, 50, 26, 50, 44, O[0]); L(g, 27, 40, 34, 42, O[0]); L(g, 34, 42, 48, 42, O[0]); L(g, 52, 42, 66, 42, O[0]); L(g, 66, 42, 72, 39, O[0]); P(g, 33, 37, O[0]); P(g, 66, 37, O[0]);
    L(g, 40, 29, 45, 36, '#c98f8a'); L(g, 41, 29, 46, 36, O[1]); P(g, 41, 33, '#c98f8a'); P(g, 44, 31, '#c98f8a'); // an old cut, badly sewn
    Q(g, [[61, 16], [67, 18], [37, 46], [31, 44]], LE[0]); Q(g, [[61, 16], [65, 17], [35, 45], [31, 44]], LE[1]); L(g, 61, 17, 32, 43, LE[3]); for (const [x, y] of [[59, 21], [53, 26], [47, 31], [41, 36], [36, 41]]) { P(g, x, y, '#f0c070'); P(g, x + 1, y + 1, LE[0]); }
    // the necklace
    for (const [x, y, k] of [[37, 21, 0], [40, 24, 1], [43, 26, 0], [57, 26, 0], [60, 24, 1], [63, 21, 0]]) { R(g, x, y, 2, k ? 4 : 3, BN[1]); P(g, x, y, BN[3]); P(g, x + 1, y + (k ? 3 : 2), BN[0]); } L(g, 36, 19, 46, 27, '#1a100c'); L(g, 64, 19, 54, 27, '#1a100c');
    // the pauldron
    Q(g, [[67, 23], [73, 16], [84, 16], [93, 24], [96, 36], [88, 38], [76, 32]], IR[0]); Q(g, [[69, 23], [74, 17], [83, 17], [90, 24], [92, 31], [86, 32], [77, 28]], IR[1]); Q(g, [[70, 22], [75, 18], [81, 18], [84, 23], [78, 25]], IR[2]); L(g, 70, 22, 75, 17, IR[4]); L(g, 76, 17, 81, 17, IR[3]); L(g, 76, 28, 91, 33, IR[3]); L(g, 76, 29, 91, 34, IR[0]);
    for (const [x, y, a] of [[74, 17, -1], [82, 16, 0], [90, 22, 1]]) { Q(g, [[x - 2, y + 2], [x + 2.6, y + 2], [x + 1 + a * 2, y - 8]], BN[1]); L(g, x - 2, y + 1, x + a * 2, y - 7, BN[3]); P(g, x + 2, y + 1, BN[0]); }
    outline(g, 100, 80, '#0c0708');
  });

  // his head. pose: grin (at you) | watch (the dice) | scowl (he has to add to the pot) | laugh (a seven) | nod (you took the money). bl: eyes shut
  const head = (pose, bl) => spr(`od:head:${pose}:${bl ? 1 : 0}`, 54, 48, (g) => { g.translate(-23, 18); const lg = pose === 'laugh', sc = pose === 'scowl', wa = pose === 'watch', nod = pose === 'nod';
    // the topknot, black and heavy, through a gold ring
    Q(g, [[48, -11], [51, -15], [59, -15], [67, -10], [71, -1], [70, 11], [66, 4], [62, -5], [55, -9]], '#0f0c12'); Q(g, [[51, -14], [59, -14], [66, -9], [69, 0], [66, -3], [60, -10], [54, -11]], '#2c2733'); L(g, 53, -14, 60, -13, '#6a5a58'); R(g, 47, -13, 6, 4, '#8a5e14'); R(g, 47, -13, 6, 1, '#ffe07a'); R(g, 47, -12, 3, 2, '#e6ae30');
    // the ears
    Q(g, [[40, 0], [28, -6], [31, 3], [40, 8]], O[2]); Q(g, [[38, 1], [31, -3], [33, 2], [38, 5]], '#7e4a3c'); L(g, 28, -6, 39, -1, O[4]); P(g, 31, 3, O[1]); Q(g, [[60, 0], [72, -6], [69, 3], [60, 8]], O[1]); Q(g, [[62, 1], [69, -3], [67, 2], [62, 5]], '#4a2a26'); P(g, 66, -2, '#0f0c12'); // (one with a bite out of it)
    R(g, 31, 3, 1, 2, '#e6ae30'); R(g, 29, 5, 5, 5, BN[2]); R(g, 29, 5, 5, 1, BN[3]); R(g, 33, 6, 1, 4, BN[1]); P(g, 30, 6, '#2a1512'); P(g, 32, 8, '#2a1512'); // a die for an earring
    // the skull and the great jaw
    Q(g, [[41, -8], [46, -11], [54, -11], [59, -8], [62, -1], [62, 6], [65, 11], [62, 18], [55, 22], [45, 22], [38, 18], [35, 11], [38, 6], [38, -1]], O[1]); Q(g, [[41, -8], [46, -11], [53, -11], [56, -7], [56, 6], [58, 13], [54, 22], [45, 22], [38, 18], [35, 11], [38, 6], [38, -1]], O[2]);
    Q(g, [[42, -7], [46, -10], [52, -10], [52, -5], [43, -3]], O[3]); E(g, 41, 9, 3.4, 2.4, O[3]); Q(g, [[37, 12], [41, 14], [43, 19], [39, 17]], O[3]); L(g, 38, -2, 41, -8, O[4]); L(g, 41, -8, 45, -10, O[4]); L(g, 35, 11, 38, 7, O[4]); L(g, 36, 12, 38, 17, O[4]);
    for (const [x, y] of [[47, -8], [50, -6], [53, -4]]) { R(g, x, y, 2, 2, '#d8432c'); P(g, x, y, '#ff7a4e'); } // three pips, painted on his brow
    // the brow: a ledge
    const by = lg ? -1 : sc ? 1 : wa ? -2 : 0; Q(g, [[37, -1 + by], [44, -2 + by], [50, (sc ? 2 : 0) + by], [56, -2 + by], [63, -1 + by], [62, 3 + by], [52, 4 + by], [48, 4 + by], [38, 3 + by]], O[1]); Q(g, [[37, -1 + by], [44, -2 + by], [49, (sc ? 1 : 0) + by], [49, 2 + by], [38, 1 + by]], O[3]); L(g, 37, -1 + by, 44, -2 + by, O[4]); if (sc) { L(g, 49, -2, 49, 1, O[0]); L(g, 51, -2, 51, 1, O[0]); }
    if (nod) { L(g, 53, -4, 60, -4, O[2]); R(g, 53, -3, 9, 2, O[1]); }
    // the eyes: small, amber, deep under it
    if (lg) { for (const [x, d] of [[41, 0], [54, 0]]) { R(g, x - 1, 1, 8, 4, O[0]); L(g, x, 4, x + 2, 2, '#0d0b0a'); L(g, x + 2, 2, x + 5, 4, '#0d0b0a'); R(g, x, 5, 6, 1, O[2]); } P(g, 39, 5, '#bfe4ff'); }
    else { const ey = sc ? 4 : 3, eh = sc ? 2 : 3; R(g, 41, ey - 1, 8, eh + 1, O[0]); R(g, 53, ey - 1, 8, eh + 1, '#121a0e'); if (bl) { R(g, 42, ey + 1, 6, 1, O[1]); R(g, 54, ey + 1, 6, 1, O[1]); } else { const lx = wa ? 1 : sc ? 0 : 2, ly = wa ? 1 : 0; R(g, 42, ey, 6, eh - 1, '#f6d47a'); R(g, 54, ey, 6, eh - 1, '#d79a3a'); R(g, 42 + lx, ey, 3, eh - 1, '#ff9a1c'); R(g, 54 + lx, ey, 3, eh - 1, '#e8701a'); R(g, 43 + lx, ey + ly, 1, Math.max(1, eh - 1 - ly), '#150a08'); R(g, 55 + lx, ey + ly, 1, Math.max(1, eh - 1 - ly), '#150a08'); P(g, 42 + lx, ey, '#fff6d8'); } R(g, 41, ey + eh, 7, 1, O[1]); }
    L(g, 58, -5, 56, 0, '#c98f8a'); // a scar over the eye (user, 28 Dec: "Get rid of the lower scar on his face, and make the right large tooth of his gold")
    // the nose: broad and broken
    Q(g, [[48, 3], [53, 3], [55, 7], [57, 10], [54, 12], [46, 12], [43, 10], [46, 7]], O[1]); Q(g, [[48, 3], [51, 3], [52, 8], [52, 11], [46, 11], [44, 10], [47, 7]], O[3]); L(g, 48, 4, 47, 8, O[4]); P(g, 45, 9, O[4]); R(g, 45, 11, 3, 1, '#17100c'); R(g, 52, 11, 3, 1, '#17100c'); L(g, 49, 5, 52, 6, O[1]);
    // the mouth, and the tusks standing in it: up out of the lower jaw, their feet on the lower lip and the dark of the mouth on both sides of them, both of one shape, bent a little outward; the right one is of gold. He doesn't smile, he smirks: the lip runs flat and only goes up at the gold tusk's end
    // (user, 30 Dec: "Ensure the dice game orc's teeth look good and make sense with his mouth. His right tooth looks awkward compared to his smile", "Gorzug's teeth seem to be floating by the image you sent me. Also reduce the curvature of his smile so its more like a smirk"; 28 Dec: "Get rid of the other 3 smaller teeth looking things", "make the right large tooth of his gold")
    const K = '#17100c', row = (x0, x1, y, c = K) => R(g, x0, y, x1 - x0 + 1, 1, c); let yL = 16, yR = 16; // (yL, yR: the row their feet are in: the first of the lower lip, so they stand in it, and go down with it when he opens his mouth; user, 30 Dec: "ensure his tusks don't float a little bit when he opens his mouth")
    if (lg) { yL = yR = 22; Q(g, [[40, 13], [46, 13], [54, 13], [60, 13], [59, 20], [54, 24], [46, 24], [41, 20]], '#1d0a0c'); R(g, 45, 13, 11, 2, BN[2]); R(g, 46, 15, 9, 1, BN[1]); for (const x of [47, 50, 53]) R(g, x, 13, 1, 3, BN[0]); Q(g, [[45, 21], [50, 18], [55, 21], [53, 24], [47, 24]], '#b04a44'); R(g, 47, 20, 6, 1, '#d8746a'); Q(g, [[41, 21], [59, 21], [57, 25], [52, 26], [48, 26], [43, 25]], O[2]); L(g, 45, 22, 55, 22, O[3]); L(g, 42, 22, 44, 24, O[3]); }
    else if (sc) { yL = yR = 17; row(40, 40, 18); row(60, 60, 18); row(41, 45, 17); row(55, 59, 17); row(46, 54, 16); row(46, 54, 17, O[3]); row(45, 55, 18, O[3]); row(45, 55, 19, O[1]); }
    else if (wa) { yL = yR = 17; row(41, 59, 14, '#1d0a0c'); row(40, 60, 15, '#1d0a0c'); row(41, 59, 16); row(46, 54, 15, '#1d0a0c'); row(47, 53, 16, '#b04a44'); row(45, 55, 17, O[3]); row(45, 55, 18, O[3]); row(45, 55, 19, O[1]); }
    else if (nod) { row(40, 60, 16); row(45, 55, 17, O[3]); row(45, 55, 18, O[3]); row(45, 55, 19, O[1]); P(g, 39, 17, K); P(g, 61, 17, K); }
    else { yR = 15; row(39, 53, 16); row(54, 60, 15); P(g, 61, 14, K); P(g, 62, 13, K); P(g, 62, 14, O[1]); P(g, 61, 12, O[1]); row(45, 53, 17, O[3]); row(54, 57, 16, O[2]); row(45, 55, 18, O[3]); row(45, 55, 19, O[1]); }
    { const T = ['a...', 'ab..', 'ab..', 'abc.', '.abc', '.abc', '.abbc', '.abbc', '.abbc']; // (lit from the left, both of them)
      for (const [m, by, c, e] of [[0, yL, [BN[3], BN[2], BN[1]], O[1]], [1, yR, ['#ffe07a', '#e6ae30', '#a8741c'], O[0]]]) T.forEach((r, i) => { const y = by - 8 + i, l = r.search(/[abc]/), n = r.replace(/\./g, '').length, foot = i > 7, at = (q) => (m ? 60 - l - n + 1 + q : 40 + l + q); for (let q = 0; q < n; q++) P(g, at(q), y, c[n === 1 ? 0 : 'abc'.indexOf(r[l + q])]); if (!lg && !(foot && wa)) { P(g, at(n), y, foot ? K : e); if (foot) P(g, at(-1), y, K); } if (foot) { for (let q = 0; q < n; q++) P(g, at(q), y + 1, m ? O[0] : O[1]); if (lg || wa) { P(g, at(-1), y, O[3]); P(g, at(n), y, m ? O[2] : O[3]); } } }); // (the lip folds round their feet)
      if (!lg) P(g, 59, yR - 6, '#fffbe0'); }
    L(g, 46, 21, 54, 21, O[1]); if (!lg) { P(g, 49, 20, O[0]); P(g, 50, 20, O[0]); }
    outline(g, 54, 48, '#0c0708'); });

  // the war drum he plays on
  const drum = () => full('od:drum', (g) => {
    R(g, 0, 55, 100, 9, '#1c0f0c'); for (let x = -2; x < 104; x += 8) { L(g, x, 58, x + 4, 63, '#b08a56'); L(g, x + 4, 63, x + 8, 58, '#7a5a34'); }
    E(g, 50, 54, 51, 10.4, '#0c0708'); E(g, 50, 53.6, 50, 9.6, '#4e2b1a'); E(g, 50, 53, 49, 9, '#8a5a34'); E(g, 50, 53, 48, 8.4, '#a87c4c'); E(g, 47, 52.6, 43, 7.4, '#bd9360'); E(g, 40, 52, 31, 5.8, '#cfa873'); E(g, 34, 51.4, 18, 3.8, '#dfbd8a');
    for (let i = 0; i < 90; i++) { const a = (i / 90) * 6.283; P(g, 50 + Math.cos(a) * 44, 53 + Math.sin(a) * 7.4, i % 6 < 4 ? '#9a3424' : '#bd9360'); } // a painted ring
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + 0.1; P(g, 50 + Math.cos(a) * 48, 53.4 + Math.sin(a) * 8.9, '#e8c47a'); }
  });

  // an arm: shoulder, elbow (bent outward), wrist; painted once for each place of the hand
  const F = [O[2], O[3], O[1], O[0]], FD = [O[1], O[2], O[0], O[0]];
  const elbow = (sx, sy, hx, hy, a, b, side) => { const dx = hx - sx, dy = hy - sy, d = Math.min(a + b - 0.5, Math.hypot(dx, dy) || 1), k = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - k * k)), ux = dx / d, uy = dy / d; return [sx + ux * k - uy * h * side, sy + uy * k + ux * h * side]; };
  const armL = (hx, hy) => spr(`od:armL:${hx}:${hy}`, 60, 56, (g) => { g.translate(4, -14); const [ex, ey] = elbow(19, 30, hx - 4, hy, 17, 17, 1); limb(g, 19, 30, 7.6, ex, ey, 5.6, F); limb(g, ex, ey, 5.4, hx - 4, hy, 4, F); E(g, 16, 27, 4, 2.4, O[4]);
    { const mx = ex + (hx - 4 - ex) * 0.62, my = ey + (hy - ey) * 0.62, nx = ex + (hx - 4 - ex) * 0.92, ny = ey + (hy - ey) * 0.92; limb(g, mx, my, 5, nx, ny, 4.6, [LE[2], LE[3], LE[1], LE[0]]); P(g, (mx + nx) / 2, (my + ny) / 2 - 3, '#f0c070'); P(g, (mx + nx) / 2, (my + ny) / 2 + 1, '#f0c070'); } // a leather bracer
    E(g, hx + 1, hy + 0.5, 6.4, 5.1, O[1]); E(g, hx + 0.6, hy - 0.4, 5.8, 4.4, O[2]); E(g, hx - 0.6, hy - 2, 3.8, 2.1, O[3]); for (const i of [0, 1, 2, 3]) { R(g, hx + (i === 0 || i === 3 ? 3 : 4), hy - 3 + i * 2, 4, 1, O[3]); if (i < 3) R(g, hx + 3, hy - 2 + i * 2, 5, 1, O[0]); } R(g, hx + 1, hy - 2, 2, 3, '#e6ae30'); P(g, hx + 1, hy - 2, '#fff0a0'); /* (user, 28 Dec: "Make it so the orcs hands are evenly sized. Choose a middle ground": both about 13 by 11) */ outline(g, 60, 56, '#0c0708'); }); // the fist, a ring on it
  // the cup: boiled leather, a bone rim; a: how far it is tipped (0 upright .. 1 mouth to the drum), the hand round it
  const armR = (hx, hy, a) => spr(`od:armR:${hx}:${hy}:${a}`, 60, 64, (g) => { g.translate(-46, 2 - 0); const [ex, ey] = elbow(84, 31, hx + 5, hy, 16, 16, -1); limb(g, 84, 33, 6.4, ex, ey, 5.2, FD); limb(g, ex, ey, 5, hx + 5, hy, 3.8, FD);
    { const mx = ex + (hx + 5 - ex) * 0.5, my = ey + (hy - ey) * 0.5; limb(g, mx, my, 4.8, ex + (hx + 5 - ex) * 0.85, ey + (hy - ey) * 0.85, 4.4, [LE[1], LE[2], LE[0], LE[0]]); }
    const th = -a * 1.95, cs = Math.cos(th), sn = Math.sin(th), W = (x, y) => [hx + x * cs - y * sn, hy + x * sn + y * cs], poly = (l, col) => Q(g, l.map(([x, y]) => W(x, y)), col);
    poly([[-7.6, -13], [7.6, -13], [5.6, 8], [-5.6, 8]], LE[1]); poly([[-7.6, -13], [0.5, -13], [0, 8], [-5.6, 8]], LE[2]); poly([[-7, -12], [-4.4, -12], [-3.4, 7], [-5, 7]], LE[3]); poly([[-5.6, 6], [5.6, 6], [5.4, 8.6], [-5.4, 8.6]], LE[0]); poly([[-7, -8], [7, -8], [6.9, -6.6], [-6.9, -6.6]], '#8a5e14'); poly([[-7, -8], [0, -8], [0, -6.6], [-6.9, -6.6]], '#e6ae30');
    poly([[-8.4, -15], [8.4, -15], [8, -11.6], [-8, -11.6]], BN[1]); poly([[-8.4, -15], [1.5, -15], [1.5, -12.6], [-8.2, -12.6]], BN[3]); { const [xa, ya] = W(-6, -14), [xb, yb] = W(6, -14); L(g, xa, ya, xb, yb, '#241310'); }
    for (const y of [-2.6, 0, 2.6, 5]) { const [x0, y0] = W(1.6, y), [x1, y1] = W(-3.6, y + 0.3); limb(g, x0 + 2.4 * cs, y0 + 2.4 * sn, 1.2, x1, y1, 0.9, [O[2], O[3], O[1], O[0]]); } { const [x, y] = W(5, 1.4); E(g, x, y, 2.9, 4.4, O[1]); E(g, x - 0.7, y - 0.9, 1.9, 2.8, O[2]); } outline(g, 60, 64, '#0c0708'); });

  // a die: its number on top, a sliver of its front. hot: a seven (it glows red)
  const PIP = { 1: [[4, 4]], 2: [[1, 1], [7, 7]], 3: [[1, 1], [4, 4], [7, 7]], 4: [[1, 1], [7, 1], [1, 7], [7, 7]], 5: [[1, 1], [7, 1], [4, 4], [1, 7], [7, 7]], 6: [[1, 1], [1, 4], [1, 7], [7, 1], [7, 4], [7, 7]] };
  const die = (n, hot) => spr(`od:die:${n}:${hot ? 1 : 0}`, 12, 15, (g) => { const A = hot ? ['#7a1512', '#d23a26', '#ff7a52', '#ffd0a8'] : ['#8a7650', '#c4b084', '#f0e4c0', '#fffbe8']; R(g, 1, 0, 10, 15, '#160b0a'); R(g, 0, 1, 12, 13, '#160b0a'); R(g, 1, 1, 10, 9, A[2]); R(g, 1, 1, 10, 1, A[3]); R(g, 1, 1, 1, 9, A[3]); R(g, 1, 10, 10, 4, A[1]); R(g, 1, 10, 10, 1, A[3]); R(g, 8, 11, 3, 3, A[0]); R(g, 1, 13, 10, 1, A[0]);
    for (const [x, y] of PIP[n]) R(g, 1 + x, 1 + y, 2, 2, hot ? '#fff6d8' : '#2a1010'); }); // (user, 28 Dec: "size down the dice a small amount": 12 x 15, they were 14 x 17)
  // a die on its way, (x, y) the middle of its top, turned by a: the same block as the die at rest, so it comes to rest without a jump. cut: [x, y, dx, dy] a point in the mouth of the cup and the way out of it: nothing on the inner side of that shows
  // (user, 28 Dec: "Ensure the dice coming out of the cup doesn't look like theyre clipping through it weird at all and looks smooth")
  const past = (pts, c) => { if (!c) return pts; const d = (p) => (p[0] - c[0]) * c[2] + (p[1] - c[1]) * c[3], out = []; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], a = d(p), b = d(q); if (a >= 0) out.push(p); if ((a >= 0) !== (b >= 0)) { const k = a / (a - b); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } }); return out; };
  const tumbling = (g, x, y, a, n, cut, [K, A0, A1, A2, PC] = ['#160b0a', '#8a7650', '#c4b084', '#f0e4c0', '#2a1010']) => { const cs = Math.cos(a), sn = Math.sin(a), W = (u, v) => [x + (u * cs - v * sn), y + (u * sn + v * cs) * 0.92], sq = (r, dy, col) => { const l = past([[-r, -r], [r, -r], [r, r], [-r, r]].map(([u, v]) => { const q = W(u, v); return [q[0], q[1] + dy]; }), cut); if (l.length > 2) Q(g, l, col); };
    for (let k = 5; k >= 0; k--) sq(6, k, K); for (let k = 4; k >= 1; k--) sq(5, k, k === 4 ? A0 : A1); sq(5, 0, A2); for (const [u, v] of PIP[n]) { const q = W((u - 3.5) * 0.95, (v - 3.5) * 0.95); if (!cut || (q[0] - cut[0]) * cut[2] + (q[1] - cut[1]) * cut[3] > 0.5) R(g, q[0] - 1, q[1] - 1, 2, 2, PC); } };

  // when things happen in a roll (seconds): the dice go into the cup, he shakes it, throws, they come to rest, everybody has read them
  const T = { scoop: 0.24, shake: 0.84, thrown: 0.98, back: 1.3, rest: 1.68, end: 1.9 }, AT = [[42, 54], [57, 53]], REST = [83, 42], POUR = [81, 34], ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  const cupAt = (ft) => { // where the hand with the cup is in a roll, and how far it is tipped: up, held still while the cup rocks in it, over in one move, and back out of the way once the dice are out
    if (ft < T.shake) { const e = ease(ft / T.scoop), q = (ft - T.scoop) / (T.shake - T.scoop), w = q > 0 ? Math.sin(q * Math.PI * 5) : 0; return [REST[0] - 7 * e, REST[1] - 8 * e + (w > 0.6 ? 1 : 0), Math.round(w * 2) * 0.045]; } /* (user, 28 Dec: "Make the orc's arm not shake so viciously, but have him shake the cup a little instead") */
    if (ft < T.back) { const e = ease((ft - T.shake) / (T.thrown - T.shake)); return [76 + (POUR[0] - 76) * e, 34 + (POUR[1] - 34) * e, Math.round(e * 10) / 10]; }
    const e = ease((ft - T.back) / 0.34); return [POUR[0] + (REST[0] - POUR[0]) * e, POUR[1] + (REST[1] - POUR[1]) * e, Math.round((1 - e) * 10) / 10]; };
  const OUTWARD = [Math.sin(-1.95), -Math.cos(-1.95)], MOUTH = [POUR[0] + OUTWARD[0] * 13.4, POUR[1] + OUTWARD[1] * 13.4]; // (the mouth of the cup when it is tipped, and the way out)
  const fall = (u) => (u < 0.4 ? 1 - (u / 0.4) ** 2 : u < 0.72 ? 0.42 * Math.sin(((u - 0.4) / 0.32) * Math.PI) : u < 0.9 ? 0.12 * Math.sin(((u - 0.72) / 0.18) * Math.PI) : 0); // how high it is over the drum: out of the cup, a hop and a little one
  const coins = (g, n, x, y, sh = '#7a5230') => { const m = Math.min(28, 6 + Math.round((n - 10) * 0.28)), base = Math.ceil((Math.sqrt(8 * m + 1) - 1) / 2); let left = m; // (a heap: each row stands on the one under it)
    E(g, x + 1, y + 1.4, base * 2.1 + 2, 1.6, sh); for (let row = 0; row < base && left > 0; row++) { const w = Math.min(left, base - row); left -= w; for (let k = 0; k < w; k++) { const i = row * 11 + k, cx = Math.round(x + (k - (w - 1) / 2) * 4), cy = y - row * 2 + (hash(i + 7) > 0.6 ? 1 : 0); R(g, cx - 2, cy - 1, 5, 3, '#4a2a0c'); R(g, cx - 1, cy - 1, 3, 2, i % 4 === 3 ? '#c8861e' : '#e8ae2a'); R(g, cx - 1, cy - 1, 2, 1, hash(i) > 0.3 ? '#ffdc5a' : '#fff4bc'); } } };
  // st: { phase, ft (seconds into the roll), rt (seconds since it came out), d: [a, b], pot, seven }
  const paint = (g, t, st) => { const { phase, ft, rt, d, pot } = st, rolling = phase === 'rolling', lost = phase === 'lost', safe = phase === 'safe', out = phase === 'out';
    const br = Math.sin(t * 1.7) > 0.5 ? 1 : 0, ha = lost ? (Math.sin(rt * 17) > 0 ? 1 : 0) : 0, blink = (t * 0.27) % 1 > 0.965;
    const W = G.EvFolk && G.EvFolk.dice && G.EvFolk.dice(); // (every other land has its own place, table and dice, World 2 and 3 somebody else behind them: js/eventart_dice.js. He moves the same way everywhere)
    if (W) W.back(g, t); else { put(g, tent()); flame(g, t); } if (W) W.body(g, br, body); else put(g, body(), 0, br); if (W && W.ahead && phase === 'offer') W.ahead();
    const pose = lost ? 'laugh' : rolling ? 'watch' : safe && rt < 2.6 ? 'scowl' : out ? 'nod' : 'grin';
    const dy = br - ha + (rolling && ft > T.scoop && ft < T.shake ? -1 : 0) + (lost ? -1 : 0); if (W && W.head) W.head(g, pose, blink && !lost, dy); else g.drawImage(head(pose, blink && !lost), 23, -18 + dy); if (W && W.face) W.face(g, t, dy, pose);
    if (W) W.table(g); else put(g, drum());
    // the near arm: his fist by the pot; it hammers on the drum when he wins, pushes gold over when he must pay
    let hx = 27, hy = 48; if (lost) { const u = rt % 0.42; if (rt < 1.26) hy = 48 - Math.round(Math.sin(Math.min(1, u / 0.42) * Math.PI) * 9); else { const v = Math.min(1, (rt - 1.26) / 0.5); hx = Math.round(38 - 11 * v); hy = 51; } } else if (safe && rt < 0.7) hx = 27 + Math.round(Math.sin((rt / 0.7) * Math.PI) * 5); else if (out) hx = 27 + Math.round(Math.min(1, rt / 0.4) * 6);
    g.drawImage((W && W.armL || armL)(hx, hy), -4, 14);
    // the pot: raked in, pushed over to you, or where it lies
    if (phase !== 'offer') { const v = lost ? Math.max(0, Math.min(1, (rt - 1.26) / 0.5)) : 0, w = out ? Math.min(1, Math.max(0, (rt - 0.1) / 0.6)) : 0; if (v < 1 && w < 1) coins(g, pot, 19 - v * 18, 59 - v * 3 + Math.round(w * w * 14), W ? W.sh[1] : undefined); }
    // the dice (never drawn while they are in the cup)
    const jump = lost && rt < 1.26 ? Math.max(0, Math.sin(((rt % 0.42) / 0.42) * Math.PI * 2 - 0.4)) * 3 * (rt > 0.36 ? 1 : 0) : 0;
    const dice = (front) => { if (d) d.forEach((n, i) => { const [x1, y1] = AT[i]; // (front: those that are clear of the cup, in front of it; the others are still coming out from behind its rim)
      if (rolling) { const t0 = T.thrown + i * 0.07, u = (ft - t0) / (T.rest - 0.07 + i * 0.07 - t0); if (u < 0) return; if (u < 1) { const e = 1 - Math.pow(1 - u, i ? 2.6 : 2), xa = MOUTH[0] - OUTWARD[0] * 7, ya = MOUTH[1] - OUTWARD[1] * 7, x = xa + (x1 - xa) * e, h = fall(u) * (y1 - 1.5 - ya), a = Math.pow(1 - u, 1.6) * (i ? 7.8 : -11), k = Math.floor((Math.abs(a) + 0.78) / 1.571), cut = u < 0.45 ? [MOUTH[0], MOUTH[1], OUTWARD[0], OUTWARD[1]] : null, y = y1 - 1.5 - h, clear = !cut || (x - MOUTH[0]) * OUTWARD[0] + (y - MOUTH[1]) * OUTWARD[1] > 9; if (clear !== front) return;
        E(g, x + 1, y1 + 6, Math.max(3, 7 - h * 0.25), 1.6, W ? W.sh[0] : '#8a6238'); tumbling(g, x, y, a, k ? 1 + ((n + k * 2 + i) % 6) : n, clear ? null : cut, W ? W.tum : undefined); return; } }
      if (!front) return;
      E(g, x1 + 1, y1 + 6, 7, 2, W ? W.sh[1] : '#7a5230'); g.drawImage((W && W.die || die)(n, lost), x1 - 6, y1 - 7 - Math.round(jump * (i ? 1 : 0.7))); }); };
    // the far arm and the cup
    const [hx2, hy2, a] = rolling ? cupAt(ft) : [REST[0], REST[1], 0], cx = Math.round(hx2), cy = Math.round(hy2);
    dice(false); g.drawImage((W && W.armR || armR)(cx, cy, a), 46, -2); dice(true); };
  G.OrcDiceArt = { paint, T, AT, PIP, elbow, cupAt };

  // ---------- the scene ----------
  const says0 = () => (G.EvFolk && G.EvFolk.say.dice && G.EvFolk.say.dice[G.EvLand.world()]) || {}; // (his name and words, by the world: js/eventart_dice.js)
  const SAFE = ['"Hrrgh. No seven."', '"Bah! The bones like you."', '"Grrr. Lucky fingers, warlord."', '"Hah! You sweat. I smell it."', '"Hrm. My bones are sleeping."'];
  const scene = (keep) => {
    G.townMusic(); const SY = says0(), WHO = SY.who || 'Gorzug Bonethrower', LEAVE = SY.leave || 'Leave his tent'; let phase = 'offer', n = 0, d = null, ft = 0, rt = 0, gained = 0, knock = 0, stake = 0, pot = 0; // (n: the rolls you came through; d: the dice; pot: what lies on the drum)
    if (keep) { ({ phase, n, d, gained } = keep); stake = keep.stake || 10; pot = keep.pot || Math.round(10 * Math.pow(1.2, n)); /* (a game begun before v0.9.195) */ rt = 9; } // (dice in the air come down as they were going to: the roll was settled when you made it)
    const again = () => { d = roll(); phase = 'rolling'; ft = 0; knock = 0; G.Sfx.play('cardPlace', { pitch: 3 }); RN.save(); };
    const play = () => { if (phase !== 'offer' || stakeNow() < 1) return; stake = pot = stakeNow(); RN.s.money -= stake; G.Sfx.play('coin'); again(); };
    const settle = () => { rt = 0; if (d[0] + d[1] === 7) { phase = 'lost'; gained = -stake; G.Sfx.play('lose'); } else { n++; pot = more(pot); phase = 'safe'; G.Sfx.play('coin'); } RN.save(); };
    const take = () => { if (phase !== 'safe') return; phase = 'out'; rt = 0; gained = pot - stake; RN.s.money += pot; G.Sfx.play('win'); G.Sfx.play('coin'); RN.save(); };
    const o = { top: '#200e0c', bot: '#0a0506',
      tick(dt) { rt += dt; if (phase !== 'rolling') return; const was = ft; ft += dt; const beat = (at) => was < at && ft >= at;
        for (let q = T.scoop + 0.06; q < T.shake; q += 0.12) if (beat(q)) G.Sfx.play('cardPlace', { pitch: 6 + (knock++ % 3) }); if (beat(T.shake)) G.Sfx.play('whoosh'); for (const q of [1.23, 1.33, 1.44, 1.54]) if (beat(q)) G.Sfx.play('cardPlace', { pitch: 2 }); if (ft > T.end) settle(); },
      body(c, t) {
        const W = G.EvFolk && G.EvFolk.dice && G.EvFolk.dice(), LAMP = W ? W.lamp : [TORCH[0], TORCH[1] - 5], F0 = frame(c, SY.title || "The Orc's Dice", '#ff9a5a'), e = art('orcdice', W ? W.sky : '#0d0708'), sum = d ? d[0] + d[1] : 0; paint(e.g, t, { phase, ft, rt, d, pot, seven: phase === 'lost' }); blitArt(c, e, F0);
        clipArt(c, F0, () => { glow(c, F0.ax + LAMP[0] * S, F0.ay + (LAMP[1] + F0.oy) * S, 130 + Math.sin(t * 9) * 7, W ? W.light : 'rgba(255,150,60,A)', 0.22);
          const X = (x) => F0.ax + x * S, Y = (y) => F0.ay + (y + F0.oy) * S; if (phase === 'safe' || phase === 'rolling') { const up = phase === 'safe' && rt < 0.3 ? Math.sin((rt / 0.3) * Math.PI) * 5 : 0; G.txt(c, `$${pot}`, X(20), Y(46) - up, '#ffd23a', 14, 'center', true, true); }
          if (phase === 'safe' || phase === 'lost') G.txt(c, `${sum}`, X(80), Y(57), phase === 'lost' ? '#ff6a4a' : '#fff2d0', 18, 'center', true, true); });
        const says = (l) => { if (G.Voice) G.Voice.line(SY.voice || 'orcDice', l); }, pc = Math.round(chance() * 100);
        if (phase === 'offer') { const st = stakeNow(), full = st >= STAKE, on = SY.on || 'on the drum, warlord, and we roll the bones!', l = full ? `"Ha! ${st > STAKE ? '$' + st : 'Twenty gold'} ${on}` : st > 0 ? `"Only $${st}? Hah! Then all of it goes ${on}` : SY.none || '"No gold? Then no bones, warlord.'; says(l + '"');
          say(c, F0, WHO, st > 0 ? `${l} No seven, and your pot grows by a fifth. Roll again as long as you dare. But one seven, and I take it all!" (${RN.has('dice') ? 'Loaded Dice: only ' : ''}${pc}% for a seven.)${full ? ` You have $${RN.s.money}.` : ''}` : l + '"');
          choices(c, F0, [{ label: st > 0 ? `Play $${st}` : 'Play', fn: play, col: '#3d8b4a', disabled: st < 1 }, { label: 'Walk away', col: '#b0402a', fn: () => G.go(G.MapScene()) }]);
        } else if (phase === 'rolling') { const rt0 = SY.rattle || 'The bones rattle in his cup'; say(c, F0, WHO, n ? `${rt0}. $${pot} is on the ${SY.slab || 'drum'}...` : `He sweeps your gold together. ${rt0}...`); }
        else if (phase === 'safe') { const l = (SY.safe || SAFE)[(n - 1) % SAFE.length]; says(l); say(c, F0, `${d[0]} + ${d[1]} = ${sum}`, `${l} Your pot is $${pot}. Roll again and it is $${more(pot)}, or lose it all to a seven (${pc}%).`);
          choices(c, F0, [{ label: `Roll for $${more(pot)}`, col: '#3d8b4a', fn: again, size: 12 }, { label: `Take $${pot}`, col: '#b0402a', fn: take }]); // (user, 29 Dec: "red is leave and green is gamble more")
        } else if (phase === 'lost') { says('"HAR HAR HAR! Seven! All mine!"'); say(c, F0, 'Seven! You lose...', `${d[0]} + ${d[1]} = 7. "HAR HAR HAR! All mine!" He rakes in ${n ? `the whole pot, $${pot} of it` : `your $${stake}`}.`, '#ff9a8a'); onward(c, F0, LEAVE); }
        else { const sm = SY.smart || '"Hmph. Smart. Smart is boring."'; says(sm); say(c, F0, `You walk off with $${pot}`, `${sm} He shoves the gold across the ${SY.slab || 'drum'}. ${gained > 0 ? `You are $${gained} up.` : ''}`, '#9affb0'); onward(c, F0, LEAVE); }
      } };
    const sc = mkScene(o); sc._dbg = () => ({ phase, n, d, pot, stake, gained }); sc._roll = again; sc._play = play; sc._take = take; sc.evState = () => ({ phase, n, d, gained, stake, pot }); return sc;
  };
  G.OrcDiceScene = scene;
  G.addEvent({ id: 'orcdice', name: "The Orc's Dice", weight: 7, kind: 'risky', ok: () => RN.s.money > 0, scene });
})();
