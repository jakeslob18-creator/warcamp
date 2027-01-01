// ===== WARCAMP — the '?' events' pictures, first set: healer, gem trader, deserter, fountain, shrine =====
// In the manner of the old coinflip goblin (drawGoblinCamp in js/events.js): one hour of the day, one light, black shapes on the
// horizon, somebody close to us with a life in the face, a few things that tell who that is, and very little that moves.
// Each scene is { art(g, t, x, res), light(c, L, t, x, res) }: art paints 100 x 64 low-res pixels (y -16..0 is headroom, the low
// panels do not show it), light adds the glow at screen size. What stands still is painted once and kept (spr of js/eventart.js).
(() => {
  const { spr, R, P, E, L, Q } = G.EventArt, { hash, glow, S } = G.EV;
  const layer = (key, paint) => spr('A:' + key, 100, 80, (g) => { g.translate(0, 16); paint(g); }); // a whole-picture layer, painted once
  const put = (g, c, dy = 0) => g.drawImage(c, 0, -16 + dy);
  const breathe = (g, c, cut, b) => { put(g, c); if (b) g.drawImage(c, 0, 0, 100, cut + 16, 0, -16 + b, 100, cut + 16); }; // the part above `cut` sinks a pixel
  const bands = (g, y0, y1, cols) => cols.forEach((col, i) => { const a = Math.round(y0 + ((y1 - y0) * i) / cols.length), b = Math.round(y0 + ((y1 - y0) * (i + 1)) / cols.length); R(g, 0, a, 100, b - a, col); });
  const map = (g, x, y, rows, pal) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c) P(g, x + i, y + j, c); } }); // a face, pixel by pixel
  const pts = (g, list, col) => { for (const [x, y] of list) P(g, x, y, col); };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  // light on an edge (once, while a layer is painted): every painted pixel whose neighbour in one of the directions is empty takes the light's colour
  const rim = (g, dirs, col, a = 0.7, keep) => { const w = g.canvas.width, h = g.canvas.height, d = g.getImageData(0, 0, w, h), s = new Uint8ClampedArray(d.data), k = rgb(col);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (s[i + 3] < 200 || (keep && !keep(x, y - 16))) continue; for (const [dx, dy] of dirs) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h || s[((Y * w + X) * 4) + 3] > 60) continue; for (let q = 0; q < 3; q++) d.data[i + q] = s[i + q] + (k[q] - s[i + q]) * a; break; } }
    g.putImageData(d, 0, 0); };
  // light and dark over a painted layer in steps (once): f(x, y) -> [colour, share] or null
  const wash = (g, f) => { const w = g.canvas.width, h = g.canvas.height, d = g.getImageData(0, 0, w, h), a = d.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (!a[i + 3]) continue; const r = f(x, y - 16); if (!r) continue; const k = rgb(r[0]); for (let q = 0; q < 3; q++) a[i + q] += (k[q] - a[i + q]) * r[1]; } g.putImageData(d, 0, 0); };
  const seen = new WeakMap(); const since = (res, t) => { if (!res) return 0; if (!seen.has(res)) seen.set(res, t); return Math.max(0, t - seen.get(res)); }; // seconds since the choice was made
  const twinkle = (g, t, n, seed, y0, y1, cols, keep) => { for (let i = 0; i < n; i++) { const x = Math.floor(hash(seed + i) * 100), y = Math.floor(y0 + hash(seed + i + 50) * (y1 - y0)); if (keep && !keep(x, y)) continue; if (Math.sin(t * 1.7 + i * 1.9) > -0.2) P(g, x, y, cols[i % cols.length]); } };
  const pines = (g, base, col, list) => { for (const [x, hh] of list) { Q(g, [[x, base - hh], [x + 3.5, base], [x - 3.5, base]], col); Q(g, [[x, base - hh + 2], [x + 2.5, base - hh * 0.45], [x - 2.5, base - hh * 0.45]], col); } };
  const A = (G.ArtA = {});

  // =================================================================================================================
  //  THE WANDERING HEALER — after sunset at a crossroads. Sister Maren sits on the milestone in the light of the lantern
  //  on her staff; a fox with a bandaged paw sleeps at her feet, moths go round the light.
  // =================================================================================================================
  const FUR = ['#b4642c', '#dc8c40', '#7c3e22', '#46241c'];
  const healerBack = () => layer('healer:back', (g) => {
    R(g, 0, -16, 100, 80, '#0e2028'); bands(g, -4, 40, ['#0e2028', '#143038', '#1e4646', '#386052', '#75824e', '#c8a24c', '#f0cc6c']);
    for (const [x, y, w] of [[4, 25, 22], [10, 27, 12], [70, 19, 26], [80, 21, 20], [30, 31, 16]]) R(g, x, y, w, 1, y > 26 ? '#8a7a44' : '#2a4c48'); // thin bars of cloud over the afterglow
    Q(g, [[0, 36], [14, 32], [30, 36], [44, 34], [60, 37], [80, 32], [100, 35], [100, 42], [0, 42]], '#1a3230'); // far hills
    pines(g, 41, '#0b181a', [[3, 14], [9, 9], [15, 12], [31, 8], [36, 11], [54, 7], [88, 10], [94, 15], [99, 11]]); R(g, 0, 40, 100, 3, '#0b181a');
    R(g, 0, 42, 100, 22, '#141e18'); // the ground
    Q(g, [[40, 42], [44, 42], [60, 64], [18, 64]], '#231f18'); Q(g, [[0, 50], [24, 47], [22, 51], [0, 56]], '#231f18'); // two roads meeting
    // the lantern's pool of light, in rings
    for (const [rx, ry, c] of [[37, 9.5, '#1f2a1c'], [28, 7.5, '#2e3520'], [19, 5, '#444324'], [11, 2.8, '#5c5229']]) E(g, 46, 56, rx, ry, c);
    Q(g, [[42, 47], [46, 47], [57, 64], [24, 64]], '#4e4329'); Q(g, [[43, 49], [46, 49], [53, 61], [32, 61]], '#6a5834'); // the road where the light falls on it
    for (let i = 0; i < 26; i++) { const x = Math.floor(hash(i + 400) * 98), y = 45 + Math.floor(hash(i + 440) * 18), n = Math.hypot((x - 46) / 30, (y - 56) / 8) < 1; P(g, x, y, n ? '#7a7a3a' : '#22301f'); P(g, x + 1, y - 1, n ? '#94904a' : '#2a3a26'); }
    // the signpost: three boards, each pointing somewhere else, lit on the side of the lantern
    R(g, 13, 13, 3, 41, '#2a1c16'); R(g, 15, 13, 1, 41, '#9a6c38'); P(g, 14, 12, '#5a4026');
    Q(g, [[2, 17], [5, 14], [22, 15], [22, 20], [5, 20]], '#4e3622'); R(g, 6, 15, 16, 1, '#a87840'); R(g, 6, 17, 13, 1, '#38261a'); 
    Q(g, [[7, 23], [25, 22], [29, 25], [25, 28], [7, 27]], '#553a24'); R(g, 8, 23, 18, 1, '#b88448'); R(g, 11, 25, 12, 1, '#38261a'); P(g, 9, 25, '#1c1210');
    Q(g, [[4, 32], [1, 34], [5, 36], [19, 34], [19, 30]], '#452f1e'); L(g, 5, 32, 18, 30, '#8a6236');
    E(g, 14, 54, 5, 1.6, '#3c3a26'); pts(g, [[10, 53], [11, 52], [18, 53], [19, 52]], '#6a6a34');
    // black grass close to us
    for (let i = 0; i < 22; i++) { const x = hash(i + 480) * 100, hh = 2 + hash(i + 500) * 4 + (x < 12 || x > 92 ? 3 : 0); if (x > 26 && x < 88) continue; L(g, x, 64, x + (hash(i + 520) - 0.5) * 4, 64 - hh, '#0a120e'); } });
  const healerStaff = () => layer('healer:staff', (g) => {
    L(g, 48, 8, 50, 62, '#4a301c'); L(g, 47, 8, 49, 62, '#a87440'); // the staff
    pts(g, [[47, 7], [46, 6], [45, 5], [44, 5], [43, 5], [42, 6], [41, 7], [41, 8]], '#a87440'); pts(g, [[48, 7], [47, 6], [46, 5], [45, 4], [44, 4], [43, 4]], '#5a3a22'); // its crook
    P(g, 48, 22, '#3a2618'); P(g, 49, 34, '#3a2618'); L(g, 48, 11, 52, 9, '#7a522e'); P(g, 53, 9, '#4e8a3c'); P(g, 53, 8, '#6aa848'); P(g, 52, 8, '#4e8a3c'); // still a little alive: a green twig
    // herbs tied to it, hung to dry
    R(g, 47, 25, 3, 1, '#d8c890'); L(g, 47, 26, 45, 31, '#5a8a3e'); L(g, 48, 26, 48, 33, '#7aa84c'); L(g, 49, 26, 51, 31, '#3e6a34'); pts(g, [[45, 31], [46, 29], [48, 33], [51, 31], [50, 29]], '#c06a90'); });
  const maren = (mood) => layer('healer:maren:' + mood, (g) => { // mood: 'kind' | 'bless' | 'bye'
    const bless = mood === 'bless';
    // the milestone she sits on
    Q(g, [[58, 63], [60, 49], [92, 49], [94, 63]], '#2c3230'); Q(g, [[58, 63], [60, 49], [70, 49], [69, 63]], '#6a6650'); R(g, 60, 49, 31, 1, '#8a8260');
    // the cloak: green wool, dark on the far side
    Q(g, [[56, 61], [58, 49], [61, 41], [67, 36], [79, 36], [86, 42], [90, 52], [92, 62]], '#1b4a34'); Q(g, [[78, 36], [86, 42], [90, 52], [92, 62], [80, 62]], '#0f2c26');
    Q(g, [[56, 61], [58, 49], [61, 41], [66, 37], [64, 48], [62, 61]], '#3a7c48'); L(g, 60, 43, 57, 58, '#8ab25a'); L(g, 61, 42, 58, 50, '#6a9c50');
    for (const [a, b, c, d, col] of [[82, 44, 84, 60, '#0a1f1c'], [86, 48, 88, 60, '#163c30'], [79, 46, 78, 60, '#16402e']]) L(g, a, b, c, d, col);
    // the linen robe between, her knees toward the light
    Q(g, [[65, 40], [76, 40], [79, 50], [80, 62], [60, 62], [60, 52], [63, 47]], '#b8a27c'); Q(g, [[73, 40], [76, 40], [79, 50], [80, 62], [74, 62]], '#76705e'); Q(g, [[64, 42], [69, 41], [67, 50], [66, 61], [60, 61], [60, 52]], '#e8d2a0');
    Q(g, [[60, 52], [63, 49], [70, 50], [69, 54], [61, 54]], '#fbe8bc'); Q(g, [[70, 51], [78, 51], [79, 54], [70, 55]], '#d0ba90'); L(g, 69, 51, 69, 61, '#8a7a5e'); L(g, 65, 55, 64, 61, '#c4a878'); L(g, 62, 56, 61, 61, '#fbe8bc'); L(g, 73, 56, 73, 61, '#8a7a5e'); // lap and shins
    R(g, 61, 61, 6, 2, '#3a2618'); R(g, 72, 61, 6, 2, '#2a1c16'); R(g, 61, 61, 4, 1, '#7a522e'); // boots
    // a satchel on her lap, herbs out of its flap
    L(g, 78, 40, 66, 50, '#6a4426'); R(g, 74, 48, 11, 8, '#4e301e'); R(g, 74, 48, 11, 4, '#6e4628'); R(g, 74, 48, 11, 1, '#9a6a3a'); R(g, 78, 51, 2, 2, '#e0b85a'); L(g, 76, 47, 74, 44, '#4e7a3a'); L(g, 78, 47, 78, 44, '#6a9a44'); pts(g, [[74, 43], [78, 43], [80, 45]], '#d88ab0');
    // the hood: green, up over a white coif, worn soft
    E(g, 72, 26, 11.5, 12.5, '#0f2c26'); E(g, 70.5, 25.5, 11, 12, '#1b4a34'); Q(g, [[60, 30], [62, 38], [66, 42], [80, 41], [83, 32]], '#1b4a34'); Q(g, [[76, 20], [83, 24], [83, 33], [80, 41], [75, 42]], '#0f2c26');
    E(g, 67, 18, 5.5, 4.5, '#2c6640'); E(g, 65.5, 17, 3.5, 3, '#4a8c4e'); L(g, 60, 21, 64, 15, '#a4c468'); L(g, 60, 22, 60, 29, '#7aa852'); L(g, 60, 30, 62, 37, '#5a944a'); L(g, 72, 15, 78, 19, '#163c30'); L(g, 74, 38, 80, 30, '#0a1f1c');
    // the coif
    E(g, 69, 28, 8.2, 9.4, '#7c8070'); E(g, 68, 27.6, 7.8, 9.2, '#d8c89c'); L(g, 61, 24, 61, 32, '#fff0c4'); L(g, 62, 21, 65, 19, '#fff0c4'); Q(g, [[62, 34], [75, 34], [74, 41], [69, 43], [64, 41]], '#c4b48a'); Q(g, [[71, 34], [75, 34], [74, 41], [70, 43]], '#7c8070'); L(g, 64, 37, 67, 41, '#f2e0b4');
    // her face, turned a little to the light: sixty winters, most of them out of doors
    const F = { h: '#fbd8a0', b: '#e2aa76', m: '#bc7e58', s: '#8c5548', d: '#5a3438', k: '#3a2028', g: '#c8bca0', G: '#8e8474', w: '#fff4d8', i: '#3f7a4c', p: '#16181a', r: '#e08a62', R: '#b86450', l: '#a8483e', a: '#a85a30', T: '#4a6e8a' };
    const eyes = bless ? ['hbbbbbhbmbbms', 'bbmmbbhmbmmms', 'bdkkdbhmdkkds'] : mood === 'bye' ? ['hbmmmbhbmmmms', 'bdkkdbhmdkkds', 'bdipwbhmdipds'] : ['hbbbbbhbmbbms', 'bskkkbhmskkds', 'bwipwbhmwipds'];
    map(g, 62, 21, [
      '..gggGGgGGs..',
      '.gggGhhGggGG.',
      '.ggGhhhhGggG.',
      '.gGhhhhhbGGs.',
      'hGhmmmhhbmmGs',
      bless ? 'hgggbbhbbggms' : 'hhgggbhbgggms',
      ...eyes,
      'mhbbmhhbsbbms',
      'hhmmbhhbmmmss',
      'hrrbbhhbmbRms',
      'hrrrbhhhmRRms',
      'hbrbbhhhsmRss',
      '.hbbmbbsmbms.',
      '.hbmbbbbbmms.',
      ...(mood === 'bye' ? ['.hhdbbbbdbms.', '.hhbdwwdbmms.', '..hhbllbmms..'] : ['.hhdbbbbdbms.', '.hhbddddbmms.', '..hhbllbmms..']),
      '..hhbbbbmss..',
      '...bhhbms....'], F);
    // the grey braid, over her shoulder
    for (let k = 0; k < 6; k++) { E(g, 77 + (k % 2) * 0.6 + k * 0.3, 37 + k * 2.6, 1.7, 1.4, k % 2 ? '#7a7468' : '#a89c84'); P(g, 76 + k * 0.3, 36 + k * 2.6, '#d0c4a4'); } R(g, 78, 52, 2, 1, '#b84a3a');
    // the hand round the staff
    Q(g, [[60, 41], [64, 46], [55, 49], [50, 45], [51, 41]], '#2c6640'); Q(g, [[60, 41], [51, 41], [51, 43], [60, 43]], '#6a9c50'); Q(g, [[60, 47], [55, 49], [51, 46]], '#123424'); R(g, 50, 41, 2, 5, '#e8d2a0');
    R(g, 46, 41, 4, 5, '#bc7e58'); R(g, 46, 41, 3, 1, '#fbd8a0'); R(g, 46, 43, 3, 1, '#fbd8a0'); R(g, 46, 45, 3, 1, '#e2aa76'); P(g, 49, 41, '#e2aa76');
    if (bless) { // the other raised over you
      Q(g, [[80, 42], [86, 43], [93, 36], [91, 30], [87, 30], [85, 37]], '#1b4a34'); L(g, 86, 31, 84, 37, '#6a9c50'); R(g, 87, 28, 4, 2, '#e8d2a0');
      Q(g, [[87, 28], [86, 24], [91, 24], [91, 28]], '#e2aa76'); R(g, 86, 19, 1, 6, '#fbd8a0'); R(g, 88, 18, 1, 7, '#fbd8a0'); R(g, 90, 20, 1, 5, '#e2aa76'); R(g, 91, 23, 2, 1, '#bc7e58'); P(g, 84, 25, '#fbd8a0'); P(g, 85, 26, '#fbd8a0'); R(g, 87, 25, 4, 3, '#d89a68'); }
    else if (mood === 'bye') { Q(g, [[80, 44], [87, 44], [92, 39], [89, 36], [85, 39]], '#1b4a34'); R(g, 87, 35, 4, 2, '#c4ae88'); R(g, 87, 30, 4, 5, '#d89a68'); R(g, 87, 28, 1, 3, '#fbd8a0'); R(g, 89, 27, 1, 4, '#e2aa76'); R(g, 91, 29, 1, 3, '#bc7e58'); }
    else { Q(g, [[79, 45], [84, 47], [80, 52], [72, 52], [72, 49]], '#1b4a34'); L(g, 80, 46, 73, 49, '#4a8c4e'); R(g, 70, 49, 2, 3, '#d8c89c'); R(g, 66, 49, 4, 3, '#e2aa76'); R(g, 65, 49, 4, 1, '#fbd8a0'); R(g, 64, 50, 2, 1, '#fbd8a0'); R(g, 65, 52, 4, 1, '#bc7e58'); } // open on her knee: a few coins would do
  });
  const foxFig = () => layer('healer:fox', (g) => { // asleep, nose under its tail, one paw in linen
    E(g, 34, 61, 10, 1.4, '#1c1a14'); map(g, 23, 52, [
      '....d.......bbbbbb......',
      '...dbd.dd.bbbhhhhhbb....',
      '...bhbdbdbbhhhhhhhbbb...',
      '..bbhhbbbbhhhhbbbbbbbb..',
      '.bbhhhhbbbbbbbbbbbbbmmm.',
      'wwbkkhbbbbbbbbbmmmmmmmmd',
      'kwwbbbwwwbbmmbhhhhbbmmmd',
      '.wwwwwwwbmmbhhhhhhhbbbmd',
      '....wwLLrLmbbhhhhbbbbwwd',
      '......SSSSddmmbbbbbwwww.'], { d: FUR[3], b: FUR[0], h: FUR[1], m: FUR[2], w: '#f4e4c0', k: '#160e10', L: '#fff4dc', S: '#b8ac94', r: '#d04a3a' }); });
  A.healer = {
    art(g, t, x, res) { const mood = res ? (res.good ? 'bless' : 'bye') : 'kind', k = since(res, t), b = Math.sin(t * 1.5) > 0.55 ? 1 : 0;
      put(g, healerBack()); twinkle(g, t, 16, 610, -15, 12, ['#d8f0e0', '#fff0c0', '#9ac8c0']); R(g, 27, -7, 1, 1, '#fff8e0'); if (Math.sin(t * 2.1) > -0.4) { P(g, 26, -7, '#a8c8b8'); P(g, 28, -7, '#a8c8b8'); P(g, 27, -8, '#a8c8b8'); P(g, 27, -6, '#a8c8b8'); } // the evening star
      const fb = Math.sin(t * 1.1 + 1) > 0.3 ? 1 : 0; put(g, foxFig()); if (fb) g.drawImage(foxFig(), 33, 68, 14, 4, 33, 51, 14, 4);
      breathe(g, maren(mood), 40, b);
      if (mood !== 'bless') { if ((t * 0.23) % 1 > 0.965) { R(g, 63, 28 + b, 4, 1, '#d89a68'); R(g, 63, 29 + b, 4, 1, '#3a2028'); R(g, 70, 28 + b, 4, 1, '#a86c50'); R(g, 70, 29 + b, 4, 1, '#3a2028'); } }
      put(g, healerStaff());
      // the lantern, swinging a pixel on its hook
      const sw = Math.round(Math.sin(t * 0.9) * 1.2), lx = 41 + sw, f = Math.sin(t * 9) + Math.sin(t * 5.3), hot = mood === 'bless';
      L(g, 41, 9, lx, 11, '#c89a50'); R(g, lx - 2, 11, 5, 1, '#6a4a2a'); R(g, lx - 3, 12, 7, 1, '#3a2a1c'); R(g, lx - 3, 13, 7, 7, hot ? '#fff0b0' : '#ffcf5c'); R(g, lx - 1, 14, 3, 5, '#fff2b8'); R(g, lx, f > 0.3 ? 14 : 15, 1, 4, '#ffffff'); R(g, lx - 3, 13, 1, 7, '#7a5430'); R(g, lx + 3, 13, 1, 7, '#5a3c22'); R(g, lx - 3, 20, 7, 1, '#7a5430'); R(g, lx - 2, 21, 5, 1, '#3a2a1c');
      for (let i = 0; i < 4; i++) { const a = t * (1.1 + i * 0.23) * (i % 2 ? -1 : 1) + i * 1.9, r = 7 + i * 1.6 + Math.sin(t * 2.3 + i) * 1.5, mx = Math.round(lx + Math.cos(a) * r), my = Math.round(16 + Math.sin(a * 1.3) * r * 0.7); P(g, mx, my, '#fff4d0'); if (Math.sin(t * 17 + i * 2) > 0) { P(g, mx - 1, my - 1, '#d8c08a'); P(g, mx + 1, my - 1, '#d8c08a'); } else P(g, mx, my + 1, '#a88c5a'); } // moths
      if (hot) for (let i = 0; i < 16; i++) { const ph = (t * 0.28 + hash(i + 700)) % 1, mx = 6 + hash(i + 720) * 90 + Math.sin(t * 1.2 + i) * 2; if (ph < Math.min(0.92, k)) P(g, mx, 60 - ph * 62, ph < 0.5 ? '#fff0a8' : i % 2 ? '#b8e08a' : '#ffd86a'); } // the blessing rises over the road
    },
    light(c, L, t, x, res) { const hot = res && res.good ? 1.5 : 1, fx = L.ax + 41.5 * S, fy = L.ay + (16.5 + L.oy) * S; glow(c, fx, fy, (84 + Math.sin(t * 7) * 3) * hot, 'rgba(255,206,110,A)', 0.3); glow(c, fx, fy, 30, 'rgba(255,240,180,A)', 0.4); },
  };

  // =================================================================================================================
  //  THE GEM TRADER — night bazaar at the edge of the desert. Mirza, a loupe screwed into one eye, holds a stone to the
  //  light of the brazier; its colour falls on his beard and his cheek. (He holds the very grade of stone he offers you.)
  // =================================================================================================================
  const traderBack = () => layer('trader:back', (g) => {
    bands(g, -16, 39, ['#090d2a', '#0b1030', '#0f1840', '#182656', '#2a3a72', '#4c4e8a', '#85689a', '#c88c8c']);
    for (let y = 3; y < 16; y++) for (let q = 4; q < 20; q++) { const r = Math.hypot(q - 12, y - 9), r2 = Math.hypot(q - 14.4, y - 7.6); if (r < 5.4 && r2 > 5) P(g, q, y, r2 < 5.8 ? '#c8b888' : '#f8ecc4'); } // a thin moon
    const C = '#0d1130', D = '#161a40'; // the old town, black against the last of the light
    R(g, 0, 33, 40, 8, C); E(g, 24, 32, 6, 5.5, D); R(g, 24, 24, 1, 4, D); R(g, 18, 32, 13, 8, D); E(g, 7, 34, 5, 4, C); R(g, 7, 28, 1, 3, C); R(g, 14, 17, 3, 24, C); R(g, 13, 21, 5, 1, C); Q(g, [[15.5, 11], [17.5, 17], [13.5, 17]], C); R(g, 32, 25, 2, 16, D); R(g, 31, 28, 4, 1, D); Q(g, [[33, 20], [34.5, 25], [31.5, 25]], D); R(g, 1, 30, 4, 4, C);
    for (const [x, y] of [[3, 35], [10, 37], [21, 36], [27, 35], [15, 23], [34, 36]]) P(g, x, y, '#ffb84a');
    R(g, 0, 40, 100, 24, '#1a1530'); for (const [x, y, w] of [[0, 41, 22], [18, 43, 24], [2, 46, 16]]) R(g, x, y, w, 1, '#262044'); // sand, gone blue
    for (const [rx, ry, c] of [[34, 13, '#2a1c34'], [27, 10.5, '#442a36'], [20, 8, '#643a34'], [13, 5, '#8a5434']]) E(g, 19, 60, rx, ry, c);
    for (let i = 0; i < 16; i++) { const x = Math.floor(hash(i + 130) * 38), y = 47 + Math.floor(hash(i + 150) * 15); P(g, x, y, '#b0743c'); P(g, x + 1, y, '#5a3430'); }
    map(g, 1, 38, ['.rr...........', 'dddr....rr....', '..dr...rddr...', '..dr.rrdddrrr.', '..dddddtttddr.', '...dddddtdddd.', '....dddddddddd', '....d.d...d.d.', '....d.d...d.d.', '....d.d...d.d.', '....d.d...d.d.'], { d: '#120c22', r: '#7a4238', t: '#5a2030' }); // his camel, out at the edge of the light
    // the stall: a dark hanging behind him, woven with diamonds
    R(g, 38, 0, 62, 52, '#180d1e'); for (let y = 10; y < 52; y += 8) for (let x = 42 + ((y / 8) % 2) * 4; x < 100; x += 8) { Q(g, [[x, y - 3], [x + 3, y], [x, y + 3], [x - 3, y]], '#2a1428'); P(g, x, y, '#542838'); P(g, x - 1, y, '#3e1c30'); }
    R(g, 36, 4, 2, 50, '#5a3420'); R(g, 36, 4, 1, 50, '#d08a48'); // the pole
    // the awning over it all, lit from below
    for (let i = 0; i < 9; i++) { const x0 = 34 + i * 8, c = i % 2; Q(g, [[x0, 5], [x0 + 5, -16], [x0 + 13, -16], [x0 + 8, 5]], c ? '#7a6258' : '#5a1626'); const lit = i < 4; R(g, x0, 2, 8, 3, c ? (lit ? '#e8c890' : '#a88868') : lit ? '#c03a34' : '#8a2430'); Q(g, [[x0, 5], [x0 + 8, 5], [x0 + 6, 8], [x0 + 2, 8]], c ? (lit ? '#fff0c0' : '#c0a078') : lit ? '#ec6440' : '#a83038'); } });
  const traderFront = () => layer('trader:front', (g) => { // the counter: a carpet thrown over boards
    Q(g, [[37, 52], [100, 52], [100, 64], [34, 64]], '#5a1428'); Q(g, [[37, 52], [62, 52], [58, 64], [34, 64]], '#8a2230'); R(g, 36, 51, 64, 2, '#c84438'); R(g, 72, 51, 28, 2, '#8a2a34'); R(g, 37, 51, 22, 1, '#ff8a54');
    for (let x = 38; x < 100; x += 6) { const c = x < 66 ? '#f0b450' : '#a87838'; P(g, x, 57, c); P(g, x + 1, 56, c); P(g, x + 2, 55, c); P(g, x + 3, 56, c); P(g, x + 4, 57, c); P(g, x + 2, 58, '#3a6a8a'); P(g, x + 5, 60, c); } R(g, 35, 62, 65, 1, '#e0a040'); for (let x = 35; x < 100; x += 2) P(g, x, 63, x < 66 ? '#ffd080' : '#a87838');
    // the velvet tray and what lies on it
    Q(g, [[52, 47], [77, 47], [79, 51], [50, 51]], '#1c1434'); R(g, 50, 51, 29, 1, '#c08a3a'); L(g, 52, 47, 50, 51, '#e0b060'); R(g, 52, 47, 25, 1, '#3a2a5a');
    // coins, and the scales nobody else may touch
    for (const [x, n] of [[82, 4], [86, 2]]) for (let i = 0; i < n; i++) { R(g, x, 50 - i, 3, 1, i % 2 ? '#c89a1a' : '#ffd23a'); P(g, x + 2, 50 - i, '#8a5a10'); } });
  const SK = { h: '#ffc884', b: '#d8925a', m: '#a8643e', s: '#74402e', d: '#4a262a', k: '#1a0f16', B: '#2a1a24', C: '#4c3440', g: '#a89a98', w: '#fff2d4', y: '#ffd23a', e: '#5a2c14' };
  const mirza = (mood) => layer('trader:mirza:' + mood, (g) => { // mood: 'offer' | 'deal' | 'no'
    // the coat: midnight blue, quilted, gold at every edge
    Q(g, [[49, 54], [51, 44], [57, 39], [80, 39], [88, 44], [92, 54]], '#1c3470'); Q(g, [[74, 39], [80, 39], [88, 44], [92, 54], [76, 54]], '#101c46'); Q(g, [[49, 54], [51, 44], [57, 39], [62, 39], [58, 54]], '#3a62ac'); L(g, 52, 43, 57, 39, '#8ab0e8'); L(g, 50, 52, 52, 44, '#6a94d8');
    for (const [a, b, c, d, col] of [[79, 42, 82, 53, '#0a1230'], [85, 45, 87, 53, '#24407c'], [63, 41, 62, 53, '#142654']]) L(g, a, b, c, d, col);
    L(g, 61, 38, 66, 52, '#f0b84c'); L(g, 62, 38, 67, 52, '#a87428'); L(g, 77, 38, 72, 52, '#a87428'); L(g, 78, 38, 73, 52, '#6a4420'); Q(g, [[63, 40], [76, 40], [71, 52], [68, 52]], '#b89a74');
    // the tail of the turban down his back, the neck
    Q(g, [[78, 16], [82, 19], [84, 36], [81, 40], [78, 30]], '#7a6464'); L(g, 82, 20, 83, 37, '#a88c78'); L(g, 80, 20, 81, 38, '#54444e'); L(g, 78, 20, 79, 34, '#54444e'); R(g, 63, 34, 13, 6, SK.s);
    // ear and hoop
    E(g, 77, 27, 1.6, 2.6, SK.s); P(g, 76, 26, SK.m); P(g, 77, 27, SK.d); pts(g, [[77, 30], [76, 31], [78, 31], [76, 32], [78, 32], [77, 33]], '#ffd23a'); P(g, 78, 32, '#a8781e');
    // the face
    const eye = mood === 'deal' ? ['bbkkkbhhmkkkkds.', 'bkbbbkhhkmbbmkd.', 'bbbbbbhhhmmmmds.'] : mood === 'no' ? ['bbbbbbhhmkkkkds.', 'bbbbbbhhmwewdss.', 'bbbbbbhhhmmmdds.'] : ['bbbbbbhhmddddds.', 'bbbbbbhhmkwekdd.', 'bbbbbbhhhmmmdds.'];
    const mouth = mood === 'no' ? ['BBBBBddddBBBBBB.', 'BBBBkkkkkkkBBBB.', '.BBBBmbbbmBBBB..'] : mood === 'deal' ? ['BBBkkkkkkkkkBBB.', 'BBBwwwwywwwkBBB.', '.BBBkwwwwwkBBB..'] : ['BBBkkkkkkkkBBBB.', 'BBBkwwwywwkBBBB.', '.BBBBkkkkkBBBB..'];
    map(g, 61, 17, [
      '.hhhhhhhbbbmms..',
      '.hhhhhhhbbbmms..',
      '.hhmmmmhbmmmss..',
      'hhhhhhhhbbbbmss.',
      mood === 'no' ? 'BBBBBhhhbbbbmms.' : 'hBBBBBhhbbbbmms.',
      mood === 'no' ? 'BbbbBBhhBBBBBBs.' : 'BBbbbBhhBBBBBBs.',
      'bbbbbbhhmBBbbBs.',
      ...eye,
      'hhbbmhhhbdbbmds.',
      'hhhbmhhhhdbbmss.',
      'hhbmhhhhhbdmmss.',
      '.hbmhhhhbbddmss.',
      '.mBBsbbmmsdBBs..',
      'BBBBBdssddBBBBB.',
      ...mouth], SK);
    // the moustache, waxed to two points
    pts(g, [[60, 33], [59, 33], [58, 32], [57, 31], [57, 30], [58, 29], [76, 33], [77, 33], [78, 32], [79, 31], [79, 30], [78, 29]], SK.B); pts(g, [[60, 32], [59, 32], [62, 32], [64, 32]], SK.C); P(g, 58, 31, '#8a5a48');
    // the beard: oiled, black, two streaks gone grey, a gold ring at the end
    Q(g, [[61, 35], [76, 35], [76, 39], [73, 44], [70, 49], [68, 49], [65, 45], [62, 41]], SK.B); Q(g, [[72, 35], [76, 35], [76, 39], [73, 44], [71, 47]], '#170e18'); L(g, 61, 36, 65, 44, '#8a5a48'); L(g, 63, 37, 67, 45, SK.C); L(g, 66, 37, 68, 44, SK.C); L(g, 65, 36, 68, 46, SK.g); L(g, 72, 37, 70, 45, '#7a6e74'); R(g, 67, 45, 4, 2, '#ffd23a'); P(g, 70, 45, '#a8781e'); P(g, 70, 46, '#a8781e');
    // the turban: yards of cream silk, a ruby, a feather
    E(g, 69, 12, 13, 7.5, '#6e5e6a'); E(g, 68, 11.6, 12.6, 7, '#c8ac84'); E(g, 64.5, 10.4, 8.4, 5.6, '#ecd4a0'); E(g, 62, 9, 5, 3.4, '#fff0c4'); Q(g, [[57, 14], [80, 14], [78, 18], [60, 18]], '#c8ac84'); Q(g, [[57, 14], [68, 14], [66, 18], [60, 18]], '#ecd4a0');
    for (const [a, b, c, d, col] of [[56, 11, 65, 6, '#c09a6c'], [56, 14, 67, 7, '#b08a62'], [59, 17, 70, 8, '#a07a58'], [66, 17, 74, 7, '#8e7060'], [73, 17, 78, 8, '#6e5866'], [78, 16, 81, 11, '#5a4a5c'], [57, 13, 64, 8, '#fff0c4'], [61, 17, 68, 11, '#fff0c4']]) L(g, a, b, c, d, col);
    L(g, 68, 7, 71, 0, '#2a6a5a'); L(g, 69, 7, 72, 0, '#3a9a6a'); E(g, 72, 0, 2, 2.6, '#2a8a6a'); E(g, 72, 0, 1, 1.4, '#2a4ac0'); P(g, 72, 0, '#ffd23a'); // a peacock's feather
    E(g, 67, 9, 2.4, 2.4, '#e0a83c'); E(g, 67, 9, 1.4, 1.6, '#c01c34'); P(g, 66, 8, '#ffb0a8');
    // the loupe: brass, screwed into the eye he trusts, its cord up under the silk
    if (mood !== 'deal') { L(g, 67, 22, 74, 17, '#6a4420'); E(g, 63.5, 25, 3.6, 3.6, '#7a4a18'); E(g, 63, 24.6, 3.4, 3.4, '#f0b84c'); E(g, 63, 25, 2.2, 2.2, '#e8f4ec'); }
    else { E(g, 73, 17, 2.6, 2, '#7a4a18'); E(g, 72.6, 16.6, 2.2, 1.7, '#f0b84c'); E(g, 72.6, 16.6, 1, 0.8, '#bfe0e0'); } // (pushed up: the deal is done)
    // the far hand on the counter, rings on it
    Q(g, [[84, 44], [91, 47], [90, 52], [80, 52], [80, 48]], '#142654'); L(g, 80, 48, 84, 45, '#3a62ac'); R(g, 78, 49, 3, 3, '#c89038'); R(g, 73, 49, 5, 3, SK.m); R(g, 72, 50, 4, 1, SK.b); R(g, 73, 49, 4, 1, SK.b); P(g, 75, 49, '#ffd23a'); P(g, 74, 51, '#ffd23a');
    // the near arm: elbow on the carpet, the stone between two fingers
    Q(g, [[44, 53], [43, 47], [45, 40], [51, 39], [57, 44], [58, 53]], '#1c3470'); Q(g, [[44, 53], [43, 47], [45, 40], [48, 40], [49, 53]], '#3a62ac'); L(g, 43, 48, 45, 40, '#8ab0e8'); L(g, 52, 42, 54, 53, '#101c46');
    R(g, 44, 37, 8, 3, '#e0a83c'); R(g, 44, 37, 5, 1, '#fff0a8'); R(g, 50, 38, 2, 2, '#a87428');
    R(g, 45, 32, 6, 5, SK.b); R(g, 45, 32, 2, 5, SK.h); R(g, 49, 33, 2, 4, SK.m); R(g, 46, 34, 4, 1, SK.m); 
    if (mood === 'no') { R(g, 45, 30, 6, 3, SK.b); R(g, 45, 30, 5, 1, SK.h); for (const x of [46, 48]) R(g, x, 30, 1, 3, SK.m); } // the fist closes on it
    else if (mood === 'deal') { R(g, 44, 31, 8, 2, SK.b); R(g, 43, 28, 1, 4, SK.h); R(g, 45, 27, 1, 5, SK.h); R(g, 47, 26, 1, 6, SK.h); R(g, 49, 27, 1, 5, SK.b); R(g, 52, 30, 1, 3, SK.b); P(g, 47, 30, '#ffd23a'); } // an open hand
    else { R(g, 45, 28, 1, 5, SK.h); R(g, 44, 27, 1, 3, SK.h); R(g, 50, 28, 1, 5, SK.b); R(g, 51, 27, 1, 3, SK.b); R(g, 47, 31, 3, 2, SK.b); P(g, 45, 30, '#ffd23a'); } });
  const lum = (h, k) => { const c = rgb(h); return '#' + c.map((v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, '0')).join(''); };
  const stone = (g, x, y, col) => { Q(g, [[x - 1, y - 3], [x + 2, y - 3], [x + 3.5, y - 0.5], [x + 0.5, y + 3.5], [x - 2.5, y - 0.5]], lum(col, -0.35)); R(g, x - 1, y - 3, 3, 1, lum(col, 0.7)); R(g, x - 2, y - 2, 2, 2, lum(col, 0.5)); R(g, x, y - 2, 2, 2, col); P(g, x - 1, y, col); R(g, x, y, 1, 3, col); P(g, x - 1, y - 2, '#ffffff'); };
  const stoneOf = (t, x, res) => { const R4 = ['uncommon', 'rare', 'epic', 'legendary'].filter((r) => G.RAR[r]); if (res && res.gem && G.RAR[res.gem]) return G.RAR[res.gem].color; if (x && x.sel && G.UNITS[x.sel.id]) return G.RARITIES[Math.min(4, G.RAR[G.UNITS[x.sel.id].rarity].idx + 1)].color; return G.RAR[R4[((t * 0.3) | 0) % R4.length]].color; };
  A.trader = {
    art(g, t, x, res) { const mood = res ? (res.gem ? 'deal' : 'no') : 'offer', b = Math.sin(t * 1.5) > 0.6 ? 1 : 0, col = stoneOf(t, x, res), cols = ['common', 'uncommon', 'rare', 'epic', 'legendary'].map((r) => (G.RAR[r] || {}).color || '#ffffff');
      const W = G.EvFolk && G.EvFolk.trader(g, t, x, res, { stone, lum, stoneOf }); if (W === true) return; // (every other land has its own stall, World 2 and 3 somebody else in it: js/eventart_trader.js. W: the stall, and what Mirza wears there)
      if (W) W.behind(g, t, mirza(mood)); else { put(g, traderBack()); twinkle(g, t, 14, 830, 1, 20, ['#c8d0ff', '#fff0c8'], (sx) => sx < 34); }
      (W ? G.EvFolk.breathe : breathe)(g, mirza(mood), 38, b); if (W) W.dress(g, b, t, mood);
      if (mood !== 'deal') { const lk = Math.sin(t * 0.6) > -0.2 ? 0 : 1; R(g, 62 + lk, 24 + b, 2, 3, '#7a3c18'); R(g, 62 + lk, 25 + b, 2, 1, '#1a0f16'); P(g, 62 + lk, 24 + b, '#ffffff'); P(g, 65, 26 + b, '#a8c8c0'); if ((t * 0.21) % 1 > 0.97) { E(g, 63, 25 + b, 2.2, 2.2, '#d8925a'); R(g, 61, 25 + b, 5, 1, '#4a262a'); } } // the great eye behind the glass, going over you
      if (mood === 'offer') { stone(g, 48, 27, col); // its colour falls on him
        for (const [px0, py0, a] of [[60, 27, 0.45], [61, 28, 0.35], [61, 30, 0.4], [60, 31, 0.3], [62, 36, 0.8], [63, 38, 0.8], [64, 40, 0.7], [62, 37, 0.5], [65, 42, 0.6], [57, 30, 0.7], [52, 40, 0.5], [51, 43, 0.4]]) { g.globalAlpha = a * (0.7 + 0.3 * Math.sin(t * 3 + py0)); P(g, px0, py0 + (py0 < 38 ? b : 0), lum(col, 0.25)); } g.globalAlpha = 1;
        const s = (t * 0.8) % 1; if (s < 0.35) { P(g, 48, 22, '#ffffff'); P(g, 52, 25, lum(col, 0.5)); P(g, 44, 25, lum(col, 0.5)); if (s < 0.2) { P(g, 48, 21, lum(col, 0.5)); P(g, 53, 24, lum(col, 0.3)); P(g, 43, 24, lum(col, 0.3)); } } }
      if (mood === 'deal') { const s = (t * 0.5) % 1; if (s < 0.3) { const tx = 68, ty = 35 + b; P(g, tx, ty, '#ffffff'); if (s < 0.2) { P(g, tx - 1, ty, '#fff6c0'); P(g, tx + 1, ty, '#fff6c0'); P(g, tx, ty - 1, '#fff6c0'); P(g, tx, ty + 1, '#fff6c0'); } } } // the gold tooth
      if (W) W.front(g); else put(g, traderFront()); cols.forEach((c0, i) => { const gx = 54 + i * 5; Q(g, [[gx, 47], [gx + 2, 47], [gx + 3, 49], [gx + 1, 51], [gx - 1, 49]], c0); P(g, gx, 47, lum(c0, 0.6)); P(g, gx, 48, lum(c0, 0.4)); P(g, gx + 2, 49, lum(c0, -0.4)); if (Math.sin(t * 2.2 + i * 1.7) > 0.86) { P(g, gx, 46, '#ffffff'); P(g, gx, 47, '#ffffff'); } });
      const tl = Math.sin(t * 0.8) * 1.4; R(g, 94, 37, 1, 14, '#c89038'); R(g, 91, 51, 7, 1, '#a87428'); P(g, 94, 36, '#ffe08a'); L(g, 88, 39 + tl, 99, 39 - tl, '#e0b050'); for (const [sx, sy] of [[88, 39 + tl], [99, 39 - tl]]) { L(g, sx, sy, sx - 2, sy + 6, '#7a5428'); L(g, sx, sy, sx + 2, sy + 6, '#7a5428'); R(g, sx - 3, sy + 6, 6, 1, '#e0b050'); R(g, sx - 2, sy + 7, 4, 1, '#8a5a20'); } // the scales
      if (W) { W.fire(g, t); return; } // the brazier on its three legs
      L(g, 13, 62, 17, 50, '#2a1a1c'); L(g, 25, 62, 21, 50, '#2a1a1c'); L(g, 19, 63, 19, 52, '#3e2624'); Q(g, [[11, 46], [27, 46], [23, 52], [15, 52]], '#3a2420'); R(g, 11, 46, 16, 1, '#e08a3a'); R(g, 13, 48, 4, 1, '#8a4a2a'); R(g, 14, 45, 10, 1, '#ff7a2a');
      for (let i = -5; i <= 5; i++) { const k = 1 - Math.abs(i) / 6, hh = Math.max(1, (9 * k + Math.sin(t * 12 + i * 1.9) * 1.7 + Math.sin(t * 7.1 + i * 0.8) * 1.4) | 0); R(g, 19 + i, 46 - hh, 1, hh, '#d8401a'); if (hh > 2) R(g, 19 + i, 48 - hh, 1, hh - 2, '#ff8a1a'); if (hh > 4 && Math.abs(i) < 4) R(g, 19 + i, 50 - hh, 1, hh - 4, '#ffd84a'); }
      for (let i = 0; i < 6; i++) { const ph = (t * 0.55 + i * 0.173) % 1; if (ph < 0.9) P(g, 19 + Math.sin(i * 2.3 + t * 1.9) * 5 * ph, 38 - ph * 34, ph < 0.4 ? '#ffd84a' : '#ff8a3a'); } },
    light(c, L, t, x, res) { glow(c, L.ax + 19 * S, L.ay + (43 + L.oy) * S, 100 + Math.sin(t * 9) * 5, G.EvFolk && G.EvLand.of() !== 'forest' ? G.EvFolk.traderLight() : 'rgba(255,140,60,A)', 0.3); if (!res) { const k = rgb(stoneOf(t, x, res)); glow(c, L.ax + 48.5 * S, L.ay + (27 + L.oy) * S, 34 + Math.sin(t * 3) * 3, `rgba(${k[0]},${k[1]},${k[2]},A)`, 0.45); } },
  };

  // =================================================================================================================
  //  A DESERTER ON THE ROAD — the hour after a lost battle. The sun goes down red behind whoever is asking to be taken in
  //  (the offered unit itself, as many as the card brings, three at most), a village burns on the horizon, crows wait.
  // =================================================================================================================
  const dusk = {}; const DUSK = ['#2a0c16', '#5a1a1e', '#ff7a38', '#160810', '#16070c'], ragged = (id, tier, lead, small, W) => { const key = `${id}|${tier}|${lead}|${small}${W ? '|' + W[0] + W[2] : ''}`; W = W || DUSK; /* (W: the light of another land, js/eventart_wilds.js) */ if (dusk[key]) return dusk[key]; // the unit's own sprite: mud, a bandage, and the red light behind it
    const f = G.Art.sprite(G.UNITS[id].sprite, tier).walk[0], s0 = f.c, W0 = s0.width, H0 = s0.height, R1 = G.Art.rng(7 + id.length), one = document.createElement('canvas'); one.width = W0; one.height = H0; const g = one.getContext('2d'); g.drawImage(s0, 0, 0);
    const box = (cx, w, h) => { const d = cx.getImageData(0, 0, w, h).data; let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 120) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, x1, y0, y1 }; };
    const b0 = box(g, W0, H0), h = b0.y1 - b0.y0 + 1, w = b0.x1 - b0.x0 + 1, k = Math.min(1, 47 / h, (small ? 40 : 62) / w); g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 26; i++) { g.fillStyle = i % 4 ? 'rgba(70,40,30,0.5)' : 'rgba(128,20,18,0.55)'; g.fillRect((R1() * W0) | 0, (R1() * H0) | 0, 1 + ((R1() * 3) | 0), 1); }
    if (lead && f.face && f.face.r) { const r = f.face.r, y = Math.round(f.face.y - r * 0.55), x0 = Math.round(f.face.x - r * 1.2), bw = Math.round(r * 2.4), th = r > 7 ? 3 : 2; g.fillStyle = '#b8a894'; g.fillRect(x0, y, bw, th); g.fillStyle = '#f4e6d0'; g.fillRect(x0, y, bw, th - 1); g.fillStyle = '#c0281c'; g.fillRect(Math.round(f.face.x + r * 0.1), y, 2, th - 1); }
    const c = document.createElement('canvas'), cw = (c.width = Math.ceil(W0 * k) + 2), ch = (c.height = Math.ceil(H0 * k) + 2), q = c.getContext('2d'); q.imageSmoothingEnabled = k < 1; q.imageSmoothingQuality = 'high'; q.drawImage(one, 1, 1, W0 * k, H0 * k);
    if (k < 1) { const d = q.getImageData(0, 0, cw, ch), a = d.data, o = new Uint8ClampedArray(a); // (made smaller: whole pixels again, and the contrast the shrinking took)
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = (y * cw + x) * 4; if (o[i + 3] < 110) { a[i + 3] = 0; continue; } a[i + 3] = 255; for (let c0 = 0; c0 < 3; c0++) { let m = 0, u = 0; for (let v = -1; v <= 1; v++) for (let z = -1; z <= 1; z++) { const X = x + z, Y = y + v; if (X < 0 || Y < 0 || X >= cw || Y >= ch) continue; const j = (Y * cw + X) * 4; if (o[j + 3] < 110) continue; m += o[j + c0]; u++; } a[i + c0] = Math.round((o[i + c0] + (o[i + c0] - m / u) * 1.0) / 10) * 10; } }
      q.putImageData(d, 0, 0); }
    const B = box(q, cw, ch), H = B.y1 - B.y0 + 1; wash(q, (x, y) => { const v = (y + 16 - B.y0) / H; return [v > 0.72 ? W[0] : W[1], lead ? (v > 0.72 ? 0.34 : v > 0.4 ? 0.2 : 0.1) : v > 0.4 ? 0.5 : 0.38]; });
    rim(q, [[1, 0], [0, -1]], W[2], lead ? 0.85 : 0.7, (x, y) => y + 16 < B.y0 + H * 0.93); // the sun at its back
    return (dusk[key] = Object.assign(B, { c, w: B.x1 - B.x0 + 1, h: H, fy: B.y1, mx: (B.x0 + B.x1) / 2 })); };
  A.roadside = { folk: (...a) => folk(...a), since: (r, t) => since(r, t), torn: () => roadTorn(), gear: (b) => roadGear(b), crow: (...a) => crow(...a) }; // (for the roads of the other lands)
  const roadBack = () => layer('road:back', (g) => {
    bands(g, -16, 39, ['#1a0a14', '#240c18', '#38101c', '#581820', '#842420', '#b43a20', '#de6428', '#f49a3c']);
    for (const [x, y, w, c] of [[0, 9, 34, '#2a0c18'], [10, 11, 40, '#2a0c18'], [58, 14, 42, '#46141c'], [70, 16, 30, '#46141c'], [0, 20, 20, '#6a1c1e'], [40, 23, 30, '#98301f'], [82, 25, 18, '#98301f'], [28, 28, 26, '#c84e24']]) R(g, x, y, w, 1, c); // torn bars of cloud
    E(g, 73, 31, 12, 11.5, '#f07a2c'); E(g, 73, 31, 10, 9.6, '#ffa83c'); E(g, 73, 31, 7.6, 7.4, '#ffd060'); for (const [x, y, w] of [[60, 30, 11], [66, 34, 20], [76, 27, 10]]) R(g, x, y, w, 1, '#c84e24'); // the sun, half gone
    Q(g, [[0, 36], [12, 34], [26, 37], [40, 35], [58, 38], [84, 36], [100, 33], [100, 42], [0, 42]], '#2a0c14'); // the ridge
    for (const [x, w, h] of [[17, 6, 5], [24, 5, 7], [30, 7, 5], [39, 5, 4]]) { R(g, x, 36 - h + 2, w, h, '#160609'); Q(g, [[x - 1, 38 - h], [x + w / 2, 34 - h], [x + w + 1, 38 - h]], '#160609'); } R(g, 26, 23, 1, 7, '#160609'); R(g, 25, 25, 3, 1, '#160609'); // the village
    R(g, 0, 39, 100, 25, '#22101a'); R(g, 0, 39, 100, 2, '#180a10');
    Q(g, [[66, 40], [80, 40], [74, 64], [22, 64]], '#38161a'); Q(g, [[69, 40], [77, 40], [62, 64], [34, 64]], '#5c2420'); Q(g, [[71, 40], [75, 40], [56, 64], [44, 64]], '#8a3a24'); R(g, 70, 40, 7, 1, '#f08a3a'); R(g, 69, 42, 7, 1, '#c85a2a'); // the road runs out of the sun
    for (const [x0, y0, x1, y1] of [[66, 44, 46, 63], [73, 44, 66, 63]]) L(g, x0, y0, x1, y1, '#3a161a'); // wheel ruts
    for (let i = 0; i < 30; i++) { const x = Math.floor(hash(i + 230) * 98), y = 43 + Math.floor(hash(i + 260) * 20); P(g, x, y, '#4a1e20'); if (i % 2) P(g, x + 1, y, '#7a3226'); }
    // what the day left standing: spears, arrows, a banner nobody came back for
    const spear = (x0, y0, x1, y1, head) => { L(g, x0, y0, x1, y1, '#12060a'); L(g, x0 + 1, y0, x1 + 1, y1, '#b04a28'); if (head) { Q(g, [[x1 - 1.5, y1], [x1 + 0.5, y1 - 4], [x1 + 2.5, y1]], '#3a1a20'); P(g, x1 + 1, y1 - 2, '#ffb060'); P(g, x1 + 1, y1 - 1, '#ff8a48'); } };
    spear(3, 57, 1, 41, true); spear(17, 52, 19, 43, false); spear(88, 52, 92, 26, true); spear(83, 46, 82, 37, true);
    for (const [x, y] of [[34, 45], [78, 50], [91, 47]]) { L(g, x, y, x + 2, y - 5, '#12060a'); P(g, x + 2, y - 6, '#d8a080'); P(g, x + 3, y - 5, '#a05a48'); }
    // a cart wheel, a split shield
    for (let a = 0; a < 40; a++) { const q = (a / 40) * 6.283; P(g, 92 + Math.cos(q) * 6, 58 + Math.sin(q) * 5, q > 4 || q < 0.6 ? '#c05a30' : '#1a090d'); P(g, 92 + Math.cos(q) * 5, 58 + Math.sin(q) * 4, '#2a1014'); } for (let a = 0; a < 5; a++) L(g, 92, 58, 92 + Math.cos(a * 1.25 + 0.3) * 5, 58 + Math.sin(a * 1.25 + 0.3) * 4, '#1a090d'); P(g, 92, 58, '#c05a30');
    E(g, 12, 60, 6, 3, '#12060a'); E(g, 12, 59, 5.4, 2.6, '#54202a'); E(g, 13, 58.4, 3.6, 1.4, '#7c3430'); L(g, 11, 56, 13, 62, '#12060a'); E(g, 12, 59, 1.2, 0.9, '#d87a48'); L(g, 8, 57, 15, 56, '#e07a40'); });
  const roadTorn = () => layer('road:torn', (g) => { L(g, 7, 58, 5, 9, '#12060a'); L(g, 8, 58, 6, 9, '#c0522c'); Q(g, [[6, 12], [20, 15], [17, 19], [21, 24], [15, 23], [12, 29], [10, 25], [7, 28]], '#4a1420'); Q(g, [[7, 12], [20, 15], [18, 17], [7, 15]], '#8a2a28'); L(g, 6, 12, 20, 15, '#e06a38'); pts(g, [[12, 18], [11, 19], [12, 19], [13, 19], [12, 20], [10, 20], [14, 20]], '#c87a40'); P(g, 16, 18, '#a8341f'); P(g, 9, 22, '#a8341f'); P(g, 9, 23, '#a8341f'); });
  const roadGear = (beast) => layer('road:gear:' + beast, (g) => {
    if (beast) { R(g, 25, 53, 2, 7, '#3a1a18'); R(g, 26, 53, 1, 7, '#c05a30'); for (let i = 0; i < 7; i++) { E(g, 29 + i * 2.4, 60 + (i % 2), 1.2, 0.8, '#1c0c12'); P(g, 29 + i * 2.4, 59 + (i % 2), i % 2 ? '#d88a5a' : '#8a5048'); } } // a broken chain and its stake
    else { E(g, 26, 60, 3.6, 2, '#1c0c12'); E(g, 26, 59, 3.2, 2.4, '#5a3c46'); E(g, 26.6, 58, 2, 1.2, '#a06a60'); P(g, 28, 57, '#ffb070'); R(g, 25, 60, 3, 1, '#140609'); L(g, 72, 61, 80, 57, '#3a2028'); L(g, 72, 60, 80, 56, '#e8a070'); R(g, 70, 59, 2, 4, '#2a1014'); P(g, 71, 59, '#c05a30'); } }); // a dented helm, a snapped sword
  const crow = (g, x, y, look, wing) => { map(g, x, y, look ? ['.kk....', 'okkk...', '.kkkk..', '..kkkkr', '...kkkk', '...k.k.'] : ['...kkr.', '...kkko', '..kkkk.', '.kkkkr.', 'kkkk...', '..k.k..'], { k: '#0c0408', o: '#d8743a', r: '#a03c28' }); if (wing) pts(g, [[x + 1, y + 1], [x, y], [x - 1, y - 1]], '#0c0408'); };
  const roadOf = () => { const l = G.EvRoads && G.EvRoads.road ? G.EvLand.of() : 'forest'; return l === 'forest' ? null : l; }; // another land's road: js/eventart_wilds.js
  A.deserter = {
    art(g, t, x, res) { const l = roadOf(); if (l) return G.EvRoads.road(g, t, l, x, res); const id = x.card && G.UNITS[x.card.id] ? x.card.id : 'footmen', d = G.UNITS[id], tier = (x.card && x.card.tier) || 1, n = Math.min(3, G.tierStats(d, tier).count || 1), k = since(res, t), taken = !!(res && res.good), gone = !!(res && !res.good), beast = !/tank|marksman|mage|support|ranger|assassin/.test(d.cls || '') && !d.weapon;
      put(g, roadBack());
      for (let i = 0; i < 14; i++) { const ph = (t * 0.035 + i / 14) % 1, px0 = 27 + (i % 3) * 2 + ph * ph * 26 + Math.sin(t * 0.4 + i * 1.7) * 1.5, r = 1 + ph * 5.5; E(g, px0, 32 - ph * 42, r * 1.4, r, ph < 0.2 ? '#6a2022' : ph < 0.45 ? '#481620' : ph < 0.7 ? '#30101a' : '#220c17'); } // the smoke of the village leans with the wind
      for (let i = 0; i < 9; i++) { const fx = 17 + hash(i + 340) * 25, hh = 1 + ((Math.sin(t * 9 + i * 2.1) + Math.sin(t * 5.7 + i)) * 0.9 + 1.4) | 0; R(g, fx, 37 - hh, 1, hh, '#ff7a28'); P(g, fx, 37, '#ffd060'); } // it burns
      for (let i = 0; i < 2; i++) { const a = t * 0.35 + i * 2.6, bx = Math.round(46 + Math.cos(a) * 15 + i * 10), by = Math.round(9 + Math.sin(a) * 4 + i * 4), up = Math.sin(t * 5 + i * 2) > 0; P(g, bx, by, '#0c0408'); P(g, bx - 1, by + (up ? -1 : 0), '#0c0408'); P(g, bx + 1, by + (up ? -1 : 0), '#0c0408'); P(g, bx - 2, by + (up ? -1 : 1), '#0c0408'); P(g, bx + 2, by + (up ? -1 : 1), '#0c0408'); } // crows, circling
      if (!taken) put(g, roadTorn()); if (!taken || k < 0.5) crow(g, 2, 4 - (taken ? Math.round(k * 20) : 0), Math.sin(t * 0.5) > 0.2 ? 1 : 0, taken); // one on the banner pole, looking from you to him
      put(g, roadGear(beast)); folk(g, t, { id, tier, n, k, taken, gone });
      for (let i = 0; i < 8; i++) { const ph = (t * 0.12 + hash(i + 380)) % 1; P(g, (hash(i + 390) * 70 + ph * 40) % 100, 50 - ph * 52, ph < 0.5 ? '#ff8a3a' : '#a03c28'); } }, // embers on the wind
    light(c, L, t) { const l = roadOf(); if (l) return G.EvRoads.roadLight(c, L, t, l); glow(c, L.ax + 73 * S, L.ay + (32 + L.oy) * S, 120 + Math.sin(t * 0.9) * 3, 'rgba(255,120,50,A)', 0.3); glow(c, L.ax + 28 * S, L.ay + (35 + L.oy) * S, 46 + Math.sin(t * 8) * 3, 'rgba(255,110,40,A)', 0.28); },
  };
  // whoever is asking: standing there, or falling in under our flag, or going. W: another land's light [dark, wash, rim, shadow, far]; to: how far to the side its road runs off
  const folk = (g, t, { id, tier, n, k, taken, gone }, W, to = [22, 17]) => { const V = W || DUSK;
      const one = (x0, y, lead, ph) => { const q = ragged(id, tier, lead, n > 1, W), puff = taken ? 0 : Math.sin(t * 2.2 + ph) > 0.2 ? 1 : 0, cut = Math.round(q.y0 + q.h * 0.55), px0 = Math.round(x0 - q.mx), py = Math.round(y - q.fy);
        Q(g, [[x0 - q.w * 0.4, y - 1], [x0 + q.w * 0.4, y - 1], [x0 + q.w * 0.2 - 9, y + 9], [x0 - q.w * 0.5 - 13, y + 9]], V[3]); E(g, x0, y, Math.max(5, q.w / 2.2), 1.8, V[3]); // a long shadow toward us
        g.drawImage(q.c, 0, cut, q.c.width, q.c.height - cut, px0, py + cut, q.c.width, q.c.height - cut); g.drawImage(q.c, 0, 0, q.c.width, cut, px0, py + puff, q.c.width, cut); };
      const w = ragged(id, tier, true, n > 1, W).w, dx = Math.max(13, Math.min(24, w * 0.62));
      if (gone) { // sent away: off down the road, smaller and smaller, a shape against the sun
        const q = ragged(id, tier, true, n > 1, W), u = Math.min(1, k / 7), e = 1 - (1 - u) * (1 - u), z = 1 - e * 0.74, far = spr(`A:road:dark:${id}:${tier}:${n > 1}${W ? V[4] + V[2] : ''}`, q.c.width, q.c.height, (h) => { h.drawImage(q.c, 0, 0); h.globalCompositeOperation = 'source-atop'; h.fillStyle = V[4]; h.fillRect(0, 0, 400, 400); h.globalCompositeOperation = 'source-over'; });
        const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; for (let i = n - 1; i >= 0; i--) { const ox = (i === 1 ? -dx : i === 2 ? dx : 0) * z, cx = 50 + e * to[0] + ox, y = 60 - e * to[1] - (i ? 3 * z : 0) + (u < 1 && Math.sin(t * 7 + i * 2) > 0 ? 0 : -1 * (z > 0.5 ? 1 : 0)); E(g, cx - 2 * z, y, (q.w / 2.2) * z, 1.2, V[3]);
          const W = Math.max(3, Math.round(q.c.width * z)), H = Math.max(4, Math.round(q.c.height * z)), X = Math.round(cx - q.mx * z), Y = Math.round(y - q.fy * z); g.drawImage(q.c, X, Y, W, H); g.globalAlpha = Math.min(0.92, 0.25 + e); g.drawImage(far, X, Y, W, H); g.globalAlpha = 1; } g.imageSmoothingEnabled = sm; }
      else { if (n > 2) one(50 + dx, 54, false, 2.1); if (n > 1) one(50 - dx, 55, false, 4.0); one(n > 1 ? 51 : 50, 60, true, 0); }
      if (taken) { const h = Math.round(Math.min(1, k / 0.6) * 56); if (h > 14) G.CampFlag(g, 0, 5, 64, h, { windAt: () => 1, windDir: 1, windDrift: (q) => q * 0.8 }, t, false, G.Story ? G.Story.wear() : 0); } // our flag goes up beside them, the one that flies over the camp (js/titleart.js; user, 29 Dec: "the same art as our other blue flags, rather than a tent")
  };

  // =================================================================================================================
  //  THE BLESSED FOUNTAIN — a ruined cloister under a full moon. The stone maiden kneels over her basin; the only light
  //  is the water's own, on the underside of her arms, her chin, her shut eyes. Fireflies; ivy; a bird, if you let it be.
  // =================================================================================================================
  const M = { h: '#eafff4', a: '#b0dcd6', b: '#7cb0b2', c: '#4e7e88', d: '#305560', e: '#1a343e', k: '#0c1a22', g: '#5cf0e4', v: '#2e6a44', V: '#4e9a54' };
  const cloister = () => layer('fount:back', (g) => {
    bands(g, -16, 40, ['#050c18', '#071222', '#0a1a2c', '#0e2538', '#143244', '#1c4250', '#28545c']);
    E(g, 20, -3, 15, 14.6, '#0d2234'); E(g, 20, -3, 11.5, 11, '#17384a'); E(g, 20, -3, 8, 7.8, '#dcecd8'); E(g, 18.6, -4, 6, 5.6, '#f4fbe6'); for (const [x, y, r] of [[22, -1, 1.6], [17, -6, 1], [24, -6, 1], [18, 1, 1]]) E(g, x, y, r, r * 0.8, '#bcd4c4'); // the moon in its ring
    Q(g, [[0, 34], [18, 30], [38, 34], [62, 29], [84, 33], [100, 30], [100, 46], [0, 46]], '#0e2630'); pines(g, 44, '#0a1c24', [[7, 13], [13, 9], [33, 12], [40, 8], [63, 10], [71, 14], [90, 11], [96, 15]]);
    // floor: worn flagstones, the water's light on them in rings
    R(g, 0, 44, 100, 20, '#0d1c26'); for (const [rx, ry, c] of [[52, 15, '#12292f'], [43, 12, '#173a40'], [36, 9.5, '#1f5054']]) E(g, 54, 57, rx, ry, c); for (const y of [47, 51, 56, 62]) R(g, 0, y, 100, 1, '#0a161f'); for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const y0 = [44, 48, 52, 57][r], y1 = [47, 51, 56, 62][r], q = (i - 4) * 14 + (r % 2) * 7; L(g, 54 + q * (0.7 + r * 0.14), y0, 54 + q * (0.76 + r * 0.14), y1 - 1, '#0a161f'); } });
  const arcade = () => layer('fount:arcade', (g) => { // the broken arcade, moonlight along its edges
    const W = '#0b1822'; Q(g, [[0, 4], [10, 5], [14, 9], [22, 8], [30, 12], [37, 20], [42, 25], [46, 34], [46, 48], [0, 48]], W); Q(g, [[100, -8], [93, -9], [88, -4], [84, -3], [80, 5], [77, 6], [75, 16], [75, 48], [100, 48]], W);
    g.globalCompositeOperation = 'destination-out'; for (const [x0, x1, top] of [[3, 17, 12], [22, 36, 17], [81, 96, 6]]) { const m = (x0 + x1) / 2, sp = top + 10; Q(g, [[x0, 45], [x0, sp], [x0 + 1.5, sp - 4], [m - 2, top + 1.5], [m + 0.5, top], [m + 2.5, top + 1.5], [x1 - 1.5, sp - 4], [x1, sp], [x1, 45]], '#000'); } g.globalCompositeOperation = 'source-over';
    rim(g, [[-1, 0], [0, -1]], '#5a8a92', 0.6); rim(g, [[1, 0]], '#2a8a8c', 0.35, (x) => x < 47);
    for (const [x, w] of [[17, 5], [36, 7], [75, 6]]) { R(g, x - 1, 21, w + 2, 2, '#1c3844'); R(g, x - 1, 21, w + 2, 1, '#4a7680'); R(g, x - 1, 45, w + 2, 3, '#1c3844'); R(g, x - 1, 45, w + 2, 1, '#3a6a74'); } // capitals and feet
    for (const [x, y, n] of [[2, 6, 13], [12, 9, 9], [26, 10, 7], [38, 22, 14], [41, 26, 10], [77, 7, 17], [85, -2, 10], [91, -7, 8], [98, -7, 20]]) for (let i = 0; i < n; i++) { const X = x + Math.round(Math.sin(i * 0.9 + x) * 1.3), Y = y + i; P(g, X, Y, i % 3 ? '#1c4632' : '#2e6a44'); if (i % 3 === 1) P(g, X + (i % 2 ? 1 : -1), Y, '#4e9a54'); } // ivy
    Q(g, [[60, 48], [64, 45], [70, 46], [72, 49], [66, 50]], '#0b1822'); L(g, 64, 45, 69, 46, '#2a5a64'); E(g, 5, 50, 5, 2.4, '#101f2a'); L(g, 1, 48, 8, 48, '#3a6a74'); }); // fallen stones
  const maiden = (open) => layer('fount:maiden:' + open, (g) => {
    // her gown, kneeling on the plinth
    Q(g, [[33, 50], [35, 41], [40, 33], [45, 28], [60, 28], [67, 36], [71, 44], [72, 50]], M.c); Q(g, [[33, 50], [35, 41], [40, 33], [45, 29], [47, 34], [43, 50]], M.d); Q(g, [[36, 50], [39, 42], [47, 37], [58, 38], [66, 43], [69, 50]], M.b); Q(g, [[41, 50], [45, 44], [55, 42], [62, 45], [65, 50]], M.a); // knees and lap catch the light from below
    for (const [a, b, c, d, col] of [[46, 31, 40, 48, M.e], [52, 38, 49, 49, M.c], [57, 38, 59, 49, M.c], [62, 34, 66, 47, M.d], [48, 44, 46, 49, M.b], [54, 43, 54, 49, M.h], [61, 46, 62, 49, M.h], [36, 42, 34, 49, M.c]]) L(g, a, b, c, d, col); R(g, 34, 49, 38, 1, M.h);
    // the body, bent to the pouring
    Q(g, [[43, 31], [41, 23], [44, 17], [58, 17], [61, 23], [60, 31]], M.c); Q(g, [[46, 31], [46, 25], [51, 23], [57, 25], [58, 31]], M.b); L(g, 47, 27, 51, 31, M.d); L(g, 56, 26, 53, 31, M.d); R(g, 44, 31, 16, 2, M.a); R(g, 44, 31, 16, 1, M.d); // girdle
    // hair and veil
    Q(g, [[40, 4], [44, -5], [51, -8], [58, -5], [61, 3], [62, 14], [59, 22], [56, 16], [45, 16], [42, 25], [38, 24], [39, 14]], M.d); Q(g, [[40, 4], [44, -5], [51, -8], [53, -8], [47, -2], [44, 6], [43, 16], [41, 24], [38, 24], [39, 14]], M.c); L(g, 40, 4, 44, -5, M.a); L(g, 44, -5, 50, -8, M.a); L(g, 39, 14, 40, 5, M.b); L(g, 38, 23, 39, 14, M.b); for (const [a, b, c, d] of [[42, 6, 41, 22], [60, 6, 60, 19], [48, -6, 45, 0], [56, -5, 59, 2]]) L(g, a, b, c, d, M.e);
    // her face: shut eyes, a chipped nose, a crack like a tear
    map(g, 45, -3, [
      '..eddddddde..',
      '.dcccccccdde.',
      '.cccccccccde.',
      'dccccbbcccdde',
      'dcbbbbbbbccde',
      'cddddcbddddde',
      'cbccbdbcbccde',
      ...(open ? ['cbkgkdbkgkcde', 'cbaaabhbaaade'] : ['cbaaadhbaaade', 'cbkkkbhckkkce']),
      'cbeabbhcbabde',
      'cbabbahcbabde',
      '.babbahcabbd.',
      '.baabdedcabd.',
      '.bbaabbbaabe.',
      '..baeeeeaad..',
      '..baahhaabd..',
      '...bahhaad...',
      '....ahhad....'], M);
    if (!open) P(g, 47, 5, M.k); L(g, 54, 8, 55, 11, M.d); P(g, 56, 12, M.d);
    R(g, 48, 15, 7, 3, M.b); R(g, 49, 15, 5, 1, M.d); L(g, 44, 18, 51, 21, M.a); L(g, 58, 18, 52, 21, M.b); // neck, neckline
    // a crown of living ivy
    for (const [x, y, c] of [[43, -3, M.v], [44, -4, M.V], [46, -5, M.v], [47, -4, M.V], [48, -5, M.v], [50, -5, M.V], [51, -4, M.v], [53, -5, M.V], [54, -4, M.v], [56, -4, M.V], [57, -3, M.v], [58, -2, M.V], [42, -1, M.V], [41, 1, M.v], [59, 0, M.v], [60, 2, M.V], [61, 4, M.v], [61, 7, M.V], [49, -4, '#c8f0a8'], [55, -5, '#c8f0a8'], [60, 10, M.v]]) P(g, x, y, c);
    // the urn, tipped, her hands on it
    Q(g, [[56, 18], [61, 19], [68, 14], [66, 10], [60, 13]], M.b); L(g, 57, 17, 66, 10, M.a); L(g, 61, 19, 67, 15, M.d); // the far arm, over the top
    { const ca = Math.cos(0.46), sa = Math.sin(0.46), prof = (u) => (u < 0 || u > 25 ? 0 : u < 2 ? 3 : u < 17 ? 3 + 4.4 * Math.sin(((u - 2) / 15) * Math.PI) : u < 22 ? 2.6 : 4); // a jar with a foot, a belly, a neck and a lip
      for (let y = 4; y < 36; y++) for (let x = 56; x < 92; x++) { const dx = x - 61, dy = y - 14, u = dx * ca + dy * sa, v = -dx * sa + dy * ca, w = prof(u); if (!w) continue; const q = v / w; if (Math.abs(q) > 1.18) continue; P(g, x, y, Math.abs(q) > 0.96 && q < 0 ? (u > 3 && u < 19 ? M.a : M.b) : q > 0.98 ? M.e : q > 0.62 ? M.h : q > 0.25 ? M.a : q > -0.2 ? M.b : q > -0.6 ? M.c : M.d); if (Math.abs(q) < 0.96 && ((u > 6.6 && u < 7.6) || (u > 12.4 && u < 13.4))) P(g, x, y, q > 0.25 ? M.b : M.e); if (u > 8 && u < 12 && Math.abs(q) < 0.8 && Math.round(v + 20) % 3 === 0) P(g, x, y, q > 0.25 ? M.c : M.e); if (u > 23.6 && Math.abs(q) < 0.6) P(g, x, y, M.g); } }
    R(g, 66, 9, 5, 2, M.a); R(g, 66, 11, 1, 2, M.b); R(g, 68, 11, 1, 3, M.b); R(g, 70, 11, 1, 2, M.b); // her hand along its back
    Q(g, [[42, 18], [46, 18], [49, 26], [63, 26], [65, 30], [47, 32], [42, 26]], M.b); Q(g, [[46, 30], [63, 28], [65, 30], [48, 33]], M.a); L(g, 48, 32, 64, 30, M.h); L(g, 42, 18, 42, 26, M.a); L(g, 49, 26, 60, 26, M.d); L(g, 46, 19, 49, 25, M.d); // the near arm, under it
    R(g, 63, 26, 6, 3, M.b); R(g, 64, 29, 6, 1, M.h); R(g, 69, 26, 1, 3, M.a); for (const x of [65, 67]) R(g, x, 26, 1, 2, M.d); 
    for (const [x, y] of [[36, 45], [37, 43], [35, 47], [38, 41], [36, 48], [68, 46], [69, 48], [67, 44], [40, 39]]) { P(g, x, y, M.v); P(g, x + 1, y - 1, M.V); } }); // ivy on her hem
  const basin = () => layer('fount:basin', (g) => {
    E(g, 54, 63, 33, 3, '#081218'); Q(g, [[21, 53], [87, 53], [82, 64], [26, 64]], M.d); Q(g, [[21, 53], [40, 55], [40, 64], [26, 64]], M.c); Q(g, [[72, 55], [87, 53], [82, 64], [72, 64]], M.e); for (const x of [32, 43, 54, 65, 76]) { L(g, x, 58, 54 + (x - 54) * 0.92, 63, M.e); L(g, x + 1, 58, 55 + (x - 54) * 0.92, 63, x < 54 ? M.b : M.c); }
    E(g, 54, 53, 34, 5.6, M.c); E(g, 54, 52.4, 34, 5.2, M.a); E(g, 54, 52.6, 30.5, 4.2, '#0c4a58'); 
    for (const [x, n] of [[24, 6], [28, 8], [79, 7], [84, 5], [60, 4]]) for (let i = 0; i < n; i++) { const X = x + Math.round(Math.sin(i + x) * 1), Y = 55 + i; P(g, X, Y, i % 2 ? M.v : '#1c4632'); if (i % 2) P(g, X + 1, Y, M.V); } });
  A.fountain = {
    art(g, t, x, res) { const drink = !!(res && res.good), k = since(res, t), gold = drink, W = gold ? ['#2a7a6a', '#5ac8a0', '#c8f8c0', '#fffbe0'] : ['#137084', '#24a4b4', '#62e0dc', '#d4fff6'];
      put(g, cloister()); twinkle(g, t, 20, 910, -15, 24, ['#d8f0ff', '#a8c8d0', '#fffbe0'], (sx, sy) => Math.hypot(sx - 20, sy + 3) > 12); put(g, arcade());
      put(g, basin()); const pu = Math.sin(t * 1.3) * 0.4; E(g, 54, 52.6, 27 + pu, 3.4, W[0]); E(g, 55, 52.8, 21 - pu, 2.6, W[1]); E(g, 58, 53, 13 + pu, 1.6, W[2]);
      put(g, maiden(drink)); L(g, 40, 50, 68, 50, W[1]); // she stands in it
      for (let q = 0; q < 26; q++) { const u = q / 25, sx = 84 + Math.sqrt(u) * 3 - u, sy = 26 + q; R(g, sx - 1, sy, 1, 1, (q + ((t * 16) | 0) * 4) % 5 ? W[1] : W[3]); P(g, sx, sy, W[2]); if (q < 7) P(g, sx - 2, sy, W[1]); } // the stream
      for (let i = 0; i < 2; i++) { const ph = (t * 0.7 + i / 2) % 1, rx = 1 + ph * 9; if (ph < 0.85) for (let a = 0; a < 12; a++) { const q = (a / 12) * 6.283, X = 80 + Math.cos(q) * rx, Y = 53 + Math.sin(q) * rx * 0.24; if (X < 83 && Y < 56) P(g, X, Y, ph < 0.4 ? W[3] : W[2]); } } for (let i = 0; i < 5; i++) { const ph = (t * 1.5 + i / 5) % 1; P(g, 85 + Math.cos(i * 1.7) * 4 * ph, 52 - Math.sin(ph * Math.PI) * 4, W[3]); } // where it lands
      for (let i = 0; i < 7; i++) { const X = 28 + ((hash(i + 930) * 48 + t * 0.8) % 48); if (Math.sin(t * 2 + i * 1.9) > 0.1) R(g, X, 50 + Math.round(hash(i + 940) * 4), 3, 1, W[3]); }
      for (let i = 0; i < 6; i++) { const ph = (t * 0.33 + i / 6) % 1, tx = [48, 49][i % 2]; if (ph < 0.8 && i < 3) P(g, tx - 1, 7 + ph * 9, W[3]); } // she weeps a little of it, too
      if (!res || drink) for (let i = 0; i < 8; i++) { const a = t * (0.3 + hash(i) * 0.25) + i * 2.1, X = 12 + hash(i + 950) * 76 + Math.sin(a) * 7, Y = 22 + hash(i + 960) * 30 + Math.sin(a * 1.7) * 5, on = Math.sin(t * 1.4 + i * 2.4); if (on > -0.1) { P(g, X, Y, on > 0.5 ? '#f4ffa0' : '#a8c850'); if (on > 0.8) { P(g, X - 1, Y, '#5a7a3a'); P(g, X + 1, Y, '#5a7a3a'); P(g, X, Y - 1, '#5a7a3a'); P(g, X, Y + 1, '#5a7a3a'); } } } // fireflies
      if (drink) for (let i = 0; i < 18; i++) { const ph = (t * 0.4 + hash(i + 970)) % 1, X = 24 + hash(i + 980) * 60; if (ph < Math.min(0.95, k)) R(g, X, 52 - ph * 66, 1, 2, ph < 0.5 ? '#fffbe0' : '#a8f0c0'); } // what was asleep in the water rises
      if (res && !drink) { const bird = (X, Y, lf, hop) => { const m = lf ? ['.kb..', 'obbb.', '.rbbb', '.rwbk', '..l..'] : ['..bk.', '.bbbo', 'bbbr.', 'kbwr.', '..l..']; map(g, X, Y - (hop ? 1 : 0), m, { k: '#0c1a22', b: '#6a9ab8', o: '#ffc860', r: '#e0885a', w: '#e8f4ec', l: '#c89a5a' }); }; const f = Math.min(1, k / 1.1); bird(Math.round(20 + f * 30), Math.round(-20 + f * 7), false, Math.sin(t * 2.7) > 0.9); bird(Math.round(-6 + f * 28), Math.round(10 + f * 33), false, Math.sin(t * 2.1 + 1) > 0.75); } }, // the birds have it to themselves again
    light(c, L, t, x, res) { const dr = res && res.good; glow(c, L.ax + 55 * S, L.ay + (50 + L.oy) * S, (110 + Math.sin(t * 1.3) * 5) * (dr ? 1.3 : 1), dr ? 'rgba(190,255,190,A)' : 'rgba(80,225,230,A)', dr ? 0.42 : 0.32); glow(c, L.ax + 20 * S, L.ay + (-3 + L.oy) * S, 60, 'rgba(210,240,230,A)', 0.16); },
  };

  // =================================================================================================================
  //  THE CURSED SHRINE — a violet storm over a fallen temple. A hooded stone figure holds the relic out over the altar,
  //  lit from beneath by the altar's sick light. It weeps. No: it is smiling. (Its face changes only when lightning blinds you.)
  // =================================================================================================================
  const V = { h: '#f0d4ff', a: '#bc90e0', b: '#8464a8', c: '#544a70', d: '#393252', e: '#221a36', k: '#0a0614', g: '#d890ff' };
  const storm = (lit) => layer('shrine:back:' + lit, (g) => {
    bands(g, -16, 43, lit ? ['#2a1c44', '#3a2658', '#4c306a', '#643e7e', '#7c4c8c', '#8e5a8c', '#c8b46a'] : ['#0a0614', '#120a20', '#1c1030', '#2a1742', '#3c2052', '#532c5a', '#a08a44']);
    const cl = lit ? ['#6a4a8a', '#8a68a8', '#3a2658'] : ['#150c26', '#241538', '#0c0718']; // the clouds, heavy, low, a pale edge underneath
    for (const [x, y, w, h] of [[10, -10, 20, 6], [34, -13, 24, 6], [66, -11, 26, 8], [92, -8, 18, 8], [20, -2, 14, 4], [82, 2, 20, 5], [2, 4, 12, 4]]) { E(g, x, y + 1, w, h, cl[1]); E(g, x, y, w, h, cl[0]); E(g, x - w * 0.3, y - 2, w * 0.6, h * 0.7, cl[2]); }
    for (const [x, y, w] of [[0, 30, 22], [64, 27, 36], [12, 35, 30], [78, 37, 22], [30, 39, 20]]) R(g, x, y, w, 1, lit ? '#8a68a8' : '#1c1030');
    Q(g, [[0, 40], [16, 37], [34, 41], [60, 38], [82, 41], [100, 37], [100, 46], [0, 46]], lit ? '#1c1030' : '#0e0818'); });
  const ruin = () => layer('shrine:ruin', (g) => {
    const D = '#0c0716', col = (x, y, w, h, cap) => { R(g, x, y, w, h, D); if (cap) { R(g, x - 2, y, w + 4, 3, D); R(g, x - 1, y + 3, w + 2, 1, D); } else Q(g, [[x, y + 1], [x + 2, y - 3], [x + 4, y], [x + w, y - 2], [x + w, y + 3], [x, y + 3]], D); R(g, x - 1, y + h - 3, w + 2, 3, D); };
    col(6, 8, 6, 37, true); col(19, 24, 5, 21, false); col(78, 16, 6, 29, false); col(91, 2, 6, 43, true); Q(g, [[88, -4], [100, -5], [100, 2], [87, 2]], D); // what is left of the temple
    L(g, 28, 46, 27, 34, D); L(g, 29, 46, 28, 34, D); L(g, 27, 35, 23, 28, D); L(g, 28, 35, 31, 27, D); L(g, 23, 28, 24, 22, D); L(g, 23, 28, 19, 24, D); L(g, 31, 27, 30, 22, D); L(g, 31, 28, 35, 24, D); // a dead tree
    rim(g, [[1, 0]], '#6a4a90', 0.8, (x) => x < 40); rim(g, [[-1, 0]], '#6a4a90', 0.8, (x) => x > 60);
    for (const [x, w] of [[7, 3], [79, 2], [93, 2]]) for (let y = 14; y < 41; y++) if (y > 18 || x !== 79) P(g, x + w, y, '#1c1230');
    R(g, 0, 44, 100, 20, '#0e0916'); for (const [rx, ry, c] of [[46, 13, '#160e22'], [37, 10, '#201430'], [28, 7.5, '#2e1c44']]) E(g, 50, 56, rx, ry, c); // the ground, and what the altar does to it
    for (let i = 0; i < 24; i++) { const x = Math.floor(hash(i + 170) * 98), y = 46 + Math.floor(hash(i + 190) * 17), n = Math.hypot((x - 50) / 36, (y - 56) / 9) < 1; P(g, x, y, n ? '#5a3c80' : '#1e1430'); P(g, x + 1, y, n ? '#3c2658' : '#140c20'); } });
  const mourner = () => layer('shrine:mourner', (g) => {
    // the robe: stone cut to hang like wet cloth
    Q(g, [[19, 48], [22, 34], [28, 22], [36, 15], [64, 15], [72, 22], [78, 34], [81, 48]], V.d); Q(g, [[24, 48], [28, 34], [36, 22], [64, 22], [72, 34], [76, 48]], V.c); Q(g, [[36, 48], [38, 32], [44, 26], [56, 26], [62, 32], [64, 48]], V.b);
    for (const [a, b, c, d, col] of [[30, 24, 24, 47, V.e], [36, 27, 31, 47, V.e], [70, 24, 76, 47, V.e], [64, 27, 69, 47, V.e], [33, 28, 28, 47, V.b], [67, 28, 72, 47, V.b], [27, 30, 22, 47, V.c], [73, 30, 78, 47, V.c]]) L(g, a, b, c, d, col); L(g, 21, 36, 28, 22, '#7a5aa0'); L(g, 28, 22, 35, 16, '#7a5aa0');
    // the cowl
    Q(g, [[33, 20], [33, 6], [37, -5], [44, -12], [51, -14], [58, -11], [64, -4], [67, 7], [67, 20], [60, 25], [40, 25]], V.d); Q(g, [[33, 20], [33, 6], [37, -5], [44, -12], [51, -14], [46, -8], [40, 0], [37, 10], [38, 22]], V.c); L(g, 33, 18, 33, 6, '#8464a8'); L(g, 33, 5, 37, -5, '#8464a8'); L(g, 37, -6, 45, -12, '#8464a8'); L(g, 45, -13, 51, -14, '#6a4a90'); for (const [a, b, c, d] of [[60, -6, 64, 6], [64, 7, 64, 20], [55, -11, 59, -6]]) L(g, a, b, c, d, V.e);
    E(g, 50, 9, 11.6, 14, V.e); E(g, 50, 10, 10.2, 12.6, V.k); for (const [x, y] of [[39, 16], [40, 19], [42, 22], [61, 16], [60, 19], [58, 22]]) P(g, x, y, V.a); L(g, 43, 23, 57, 23, V.a); L(g, 40, 18, 42, 21, V.b); L(g, 60, 18, 58, 21, V.b); // the light catches its lower lip
    // the face
    map(g, 43, 0, [
      '....eeeeeee....',
      '...eeeeeeeee...',
      '..eeedddddeee..',
      '..eeddddddeee..',
      '.eeddddddddeee.',
      '.edcccdddcccde.',
      '.dbbbbcdcbbbbd.',
      'edekkkedekkkede',
      'edkkkkedekkkkde',
      'eckkkkdcdkkkkce',
      'ecbaabccdbaabce',
      '.cbbbbcbdbbbbd.',
      '.cccbbabdbbccd.',
      '.dccbbahbbbccd.',
      '..ccbkdakbbcd..',
      '..cbbbbbbbbbd..',
      '..cbbbbbbbbbd..',
      '..dbbaaaaabbd..',
      '...bbaahaabd...',
      '...dbahhhabd...',
      '....caahaac....'], V);
    // cracks and lichen
    for (const l of [[57, 3, 56, 8], [56, 12, 57, 16], [57, 16, 55, 19], [42, -6, 44, 0], [44, 0, 42, 4], [66, 27, 62, 34], [62, 34, 65, 41]]) L(g, ...l, V.k); for (const [x, y] of [[39, -7], [40, -8], [36, -2], [24, 34], [25, 33], [23, 38], [74, 37], [75, 39], [62, -4]]) { P(g, x, y, '#3e5a3a'); P(g, x + 1, y, '#587a44'); }
    // two hands, held out together
    Q(g, [[24, 30], [34, 27], [44, 34], [44, 43], [32, 45], [25, 40]], V.c); Q(g, [[27, 36], [42, 37], [44, 43], [32, 45]], V.b); L(g, 34, 27, 44, 34, V.a); L(g, 28, 41, 42, 43, V.a); Q(g, [[76, 30], [66, 27], [56, 34], [56, 43], [68, 45], [75, 40]], V.d); Q(g, [[73, 36], [58, 37], [56, 43], [68, 45]], V.b); L(g, 66, 27, 56, 34, V.a); L(g, 72, 41, 58, 43, V.a); for (const [a, b, c, d] of [[31, 30, 30, 42], [37, 31, 38, 42], [69, 30, 70, 42], [63, 31, 62, 42]]) L(g, a, b, c, d, V.e);
    Q(g, [[41, 36], [46, 35], [59, 35], [59, 38], [55, 41], [45, 41], [41, 39]], V.b); Q(g, [[42, 35], [49, 37], [49, 40], [44, 40]], V.a); Q(g, [[58, 35], [51, 37], [51, 40], [56, 40]], V.a); for (const x of [43, 45, 47, 52, 54, 56]) { P(g, x, 38, V.c); P(g, x, 39, V.c); } R(g, 44, 35, 12, 1, V.h); R(g, 41, 34, 2, 3, V.a); R(g, 57, 34, 2, 3, V.a); L(g, 50, 36, 50, 40, V.d); });
  const altar = () => layer('shrine:altar', (g) => {
    Q(g, [[20, 46], [80, 46], [84, 50], [16, 50]], '#4c3a6a'); Q(g, [[34, 46], [66, 46], [68, 49], [32, 49]], '#8464a8'); Q(g, [[42, 46], [58, 46], [59, 48], [41, 48]], '#d0a0f0'); R(g, 16, 50, 68, 2, '#2c2042'); R(g, 16, 50, 68, 1, '#a07cc8');
    Q(g, [[20, 52], [80, 52], [77, 63], [23, 63]], '#1a1228'); Q(g, [[20, 52], [30, 52], [31, 63], [23, 63]], '#2a1e3e'); for (const x of [31, 68]) L(g, x, 52, x, 62, '#0c0716'); L(g, 60, 52, 57, 57, '#0a0614'); L(g, 57, 57, 60, 62, '#0a0614'); R(g, 21, 62, 58, 2, '#120b1e'); R(g, 23, 62, 54, 1, '#3a2856');
    // skulls, a dropped sword, somebody's helmet: those who came before you
    const skull = (x, y, f) => { E(g, x, y, 2.6, 2.2, '#8a749c'); E(g, x - 0.4 * f, y - 0.5, 2, 1.6, '#cbb8d4'); P(g, x - 1, y, '#120a1c'); P(g, x + 1, y, '#120a1c'); R(g, x - 1, y + 2, 3, 1, '#8a749c'); P(g, x, y + 2, '#120a1c'); }; skull(14, 59, 1); skull(19, 61, 1); skull(86, 60, -1); skull(12, 55, 1);
    L(g, 91, 62, 97, 48, '#6a5a80'); L(g, 92, 62, 98, 48, '#b89ad0'); L(g, 90, 57, 97, 60, '#3a2c4a'); P(g, 90, 63, '#6a4a30'); }); // (a sword, its point in the ground)
  const RUNES = [[34, 55, [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 1], [2, 0]]], [41, 55, [[1, 0], [0, 1], [2, 1], [1, 2], [0, 3], [2, 3], [1, 4]]], [46, 54, [[3, 0], [4, 0], [5, 0], [2, 1], [6, 1], [1, 2], [7, 2], [0, 3], [4, 3], [8, 3], [1, 4], [4, 2], [7, 4], [4, 4], [2, 5], [6, 5], [3, 6], [4, 6], [5, 6]]], [56, 55, [[0, 0], [1, 1], [2, 2], [1, 3], [0, 4], [2, 0], [2, 4]]], [63, 55, [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2], [0, 3], [2, 3], [0, 4], [2, 4]]]];
  A.shrine = {
    art(g, t, x, res) { const took = !!(res && res.relic), left = !!(res && !res.relic), k = since(res, t), CY = 8.5, n = Math.floor(t / CY), ph = t - n * CY, fl = ph < 0.09 || (ph > 0.17 && ph < 0.24); // two short flickers, then dark again
      const face = took ? 3 : left ? 0 : n % 3; // 0 weeps, 1 looks at nothing, 2 smiles
      put(g, storm(fl)); if (fl) { const bx = [22, 70, 14, 84][n % 4]; let X = bx, Y = -6; for (let i = 0; i < 9; i++) { const X1 = X + Math.round((hash(n * 13 + i) - 0.5) * 9), Y1 = Y + 5; L(g, X, Y, X1, Y1, '#f8f0ff'); if (i === 3 || i === 5) L(g, X, Y, X1 + 6, Y + 8, '#c8a8f0'); X = X1; Y = Y1; } }
      put(g, ruin()); put(g, mourner());
      // the eyes and the mouth
      const pe = 0.5 + Math.sin(t * 2.4) * 0.5;
      if (face === 0) { R(g, 45, 9, 4, 1, V.b); R(g, 52, 9, 4, 1, V.b); L(g, 48, 16, 52, 16, V.k); P(g, 47, 17, V.k); P(g, 53, 17, V.k); P(g, 46, 18, V.k); P(g, 54, 18, V.k); P(g, 45, 6, V.d); P(g, 48, 5, V.b); P(g, 52, 5, V.b); P(g, 55, 6, V.d); for (const ex of [46, 54]) for (let i = 0; i < 2; i++) { const q = (t * 0.35 + i / 2 + ex * 0.13) % 1; R(g, ex, 10 + q * 9, 1, 2, V.g); } } // shut; it weeps light
      else if (face === 1) { R(g, 45, 8, 4, 1, V.c); R(g, 52, 8, 4, 1, V.c); P(g, 47, 9, V.b); P(g, 54, 9, V.b); L(g, 47, 16, 53, 16, V.k); P(g, 50, 17, V.a); }
      else { const lk = took ? 0 : Math.sin(t * 0.5) > 0 ? 1 : 0; R(g, 45, 7, 4, 1, V.b); R(g, 52, 7, 4, 1, V.b); P(g, 45, 8, V.d); P(g, 55, 8, V.d); R(g, 46 + lk, 8, 2, 2, V.g); R(g, 53 + lk, 8, 2, 2, V.g); P(g, 46 + lk, 8, '#ffffff'); P(g, 53 + lk, 8, '#ffffff'); P(g, 45, 14, V.k); P(g, 46, 15, V.k); L(g, 47, 16, 53, 16, V.k); P(g, 54, 15, V.k); P(g, 55, 14, V.k); P(g, 45, 13, V.a); P(g, 46, 13, V.a); P(g, 46, 14, V.a); P(g, 54, 13, V.a); P(g, 55, 13, V.a); P(g, 54, 14, V.a); P(g, 44, 14, V.d); P(g, 56, 14, V.e); if (took) { R(g, 47, 15, 7, 2, V.k); for (const tx of [47, 49, 51, 53]) P(g, tx, 15, V.a); L(g, 48, 17, 52, 17, V.k); } } // it knew you would
      put(g, altar());
      const RC = took ? ['#ffb0f0', '#ff60d8'] : left ? ['#7a5aa0', '#5a4080'] : pe > 0.5 ? ['#f0d0ff', '#b060ff'] : ['#c890ff', '#9048e0']; RUNES.forEach(([rx, ry, l], i) => l.forEach(([dx, dy], j) => P(g, rx + dx, ry + dy, i === 2 || (j + ((t * 2) | 0)) % 5 === 0 ? RC[0] : RC[1])));
      for (const cx of [25, 28, 72, 76]) { const hh = cx % 3 ? 4 : 6, on = !took || k < 0.3, f = Math.sin(t * 9 + cx) > 0 ? 1 : 0; R(g, cx - 1, 46 - hh, 3, hh + 1, '#a890b8'); R(g, cx - 1, 46 - hh, 1, hh + 1, '#e0ccec'); P(g, cx + 1, 48, '#a890b8'); if (on) { R(g, cx, 43 - hh - f, 1, 3 + f, '#c070ff'); P(g, cx, 45 - hh, '#ffffff'); P(g, cx, 44 - hh, '#f0d0ff'); } else for (let i = 0; i < 2; i++) { const q = (t * 0.4 + i / 2 + cx * 0.1) % 1; if (q < 0.85) P(g, cx + Math.sin(t + i * 2 + cx) * 1.5, 44 - hh - q * 14, q < 0.5 ? '#6a5a80' : '#3c3050'); } } // candles; they go out when you take it
      if (!took) { for (let i = 0; i < 7; i++) { const q = (t * 0.3 + i / 7) % 1, a = i * 2.4 + t * 0.5; P(g, 50 + Math.cos(a) * (9 - q * 3), 38 - q * 18, q < 0.5 ? V.g : '#7a48b0'); } E(g, 50, 34, 4, 1, '#c890ff'); }
      else for (let i = 0; i < 10; i++) { const q = (t * 0.5 + i / 10) % 1; P(g, 50 + Math.sin(i * 2.2 + t) * 14 * q, 36 - q * 44, q < 0.5 ? '#ff90e8' : '#8a3aa0'); }
      for (let i = 0; i < 12; i++) { const q = (t * 0.05 + hash(i + 210)) % 1; P(g, (hash(i + 220) * 100 + Math.sin(t * 0.7 + i) * 3 + q * 12) % 100, -16 + q * 78, i % 3 ? '#5a4a6a' : '#8a7898'); } }, // ash
    light(c, L, t, x, res) { const took = !!(res && res.relic), left = !!(res && !res.relic), k = took ? 1.25 : left ? 0.6 : 1, X = L.ax + 50.5 * S, Y = L.ay + (44 + L.oy) * S; glow(c, X, Y, 120 + Math.sin(t * 2.4) * 7, took ? 'rgba(255,90,210,A)' : 'rgba(176,100,255,A)', 0.36 * k); glow(c, X, L.ay + (12 + L.oy) * S, 56, 'rgba(200,130,255,A)', 0.14 * k);
      if (!took && x && x.relic && G.RELICS[x.relic]) { const ic = G.icons[G.RELICS[x.relic].icon]; if (ic) { const y0 = L.ay + (22.5 + L.oy) * S + Math.round(Math.sin(t * 1.4) * 1.5); glow(c, X, y0 + 16, 30, 'rgba(240,200,255,A)', 0.5); c.save(); c.imageSmoothingEnabled = false; c.drawImage(ic, Math.round(X - 18), Math.round(y0), 36, 36); c.restore(); } } }, // the relic itself, over its palms
  };
  A.parts = { layer, put, breathe, map, pts, rim, since, twinkle, lum, maren, foxFig, healerStaff, maiden, basin, mourner, altar, RUNES, V, M }; // (for the same scenes in other lands: js/eventart_healer.js, js/eventart_holy.js)
})();
