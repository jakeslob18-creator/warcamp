// ===== WARCAMP — the healer, at home in every land (js/eventart_a.js has the first of them, in Whisperwood; the lands are js/eventlands.js) =====
// (User, 31 Dec: "Ensure random event's art and characters also is on-theme for the current environment ... in world 3, the healer lady can be a creepier
// skeleton that instead of buffing you, she makes you pay to not be cursed, opposite of what she normally does")
// World 1: Sister Maren, in furs on the tundra, a scarf over her mouth on the Cinderpeak. World 2: Nan Puffcap, who has never seen the sky and wears a mushroom for a hat.
// World 3: Sister Marrow, what is left of a healer: she sells you nothing but her silence. The words of all three: G.ArtA.healer.words(), read by js/events.js.
(() => {
  const A = G.ArtA, K = A && A.parts, W = G.EvLand; if (!K || !W) return;
  const { spr, R, P, E, L, Q, outline } = G.EventArt, { glow, S } = G.EV, { layer, put, breathe, map, pts, rim, since } = K, { hash, mix, ditch } = W.tool;
  const MAREN = { art: A.healer.art, light: A.healer.light };
  // the same picture in other colours: every colour of it is looked up in a table
  const recol = (g, cv, tab) => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(cv, 0, 0); const d = q.getImageData(0, 0, c.width, c.height), a = d.data, T = new Map(Object.entries(tab).map(([k, v]) => [parseInt(k.slice(1), 16), [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16))])); for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; const n = T.get((a[i] << 16) | (a[i + 1] << 8) | a[i + 2]); if (n) { a[i] = n[0]; a[i + 1] = n[1]; a[i + 2] = n[2]; } } q.putImageData(d, 0, 0); g.drawImage(c, 0, -16); };
  // the light she sits in, land by land: the flame [edge, middle, heart], what it throws on the ground
  const FIRE = ['#ffcf5c', '#fff2b8', '#ffffff'], LIGHT = { snow: FIRE, ash: FIRE, cave: ['#4cc8c0', '#a8fff0', '#ffffff'], ice: ['#7cc8ff', '#d0f4ff', '#ffffff'], magma: ['#ff9a3a', '#ffe08a', '#fff8d8'], styx: ['#3cd08a', '#a8ffd0', '#f4fff8'], hell: ['#4ad890', '#b8ffd8', '#f8fff8'], throne: ['#9a5cf0', '#d8b0ff', '#fbf0ff'] };
  const RGB = { snow: '255,206,110', ash: '255,206,110', cave: '110,240,225', ice: '150,220,255', magma: '255,160,70', styx: '100,255,170', hell: '110,255,170', throne: '180,110,255' };
  const O = { hz: 42, at: 30, seed: 2 }; // (the land's landmark between the signpost and her staff)
  const ground = (land) => layer('healer:ground:' + land, (g) => { W.pool(g, 46, 57, 35, 8, land, LIGHT[land][0]); W.prop.sign(g, 14, 55, land); if (land !== 'hell') W.prop.seat(g, 76, 62, land); });
  // her light on its hook: always the same lantern, another flame
  const lamp = (land, hot, dead) => spr('healer:lamp:' + [land, !!hot, !!dead], 7, 11, (g) => { const F = LIGHT[land], a = dead ? '#544c54' : '#7a5430', b = dead ? '#2e2832' : '#5a3c22'; R(g, 1, 0, 5, 1, '#6a4a2a'); R(g, 0, 1, 7, 1, '#3a2a1c'); R(g, 0, 2, 7, 7, hot ? F[1] : F[0]); R(g, 2, 3, 3, 5, F[1]); R(g, 3, 4, 1, 3, F[2]); R(g, 0, 2, 1, 7, a); R(g, 6, 2, 1, 7, b); R(g, 0, 9, 7, 1, a); R(g, 1, 10, 5, 1, '#241a1c'); });
  const lantern = (g, t, land, hot, dead) => { const sw = Math.round(Math.sin(t * 0.9) * 1.2), lx = 41 + sw, f = Math.sin(t * 9) + Math.sin(t * 5.3); L(g, 41, 9, lx, 11, dead ? '#8a8070' : '#c89a50'); g.drawImage(lamp(land, hot, dead), lx - 3, 11); P(g, lx, f > 0.3 ? 14 : 18, LIGHT[land][2]); return lx; };

  // ---- World 1: Sister Maren, dressed for it ----
  const FOX = { '#b4642c': '#a8c0d4', '#dc8c40': '#e4f0f8', '#7c3e22': '#7890ac', '#46241c': '#3c5068', '#f4e4c0': '#ffffff' }; // (in the snow the fox is a white one)
  const fox = (land) => (land === 'snow' ? layer('healer:fox:snow', (g) => { E(g, 34, 61, 11, 1.6, '#557896'); recol(g, K.foxFig(), FOX); R(g, 24, 62, 20, 1, '#dcecf4'); }) : K.foxFig());
  const marenIn = (land, mood) => layer('healer:maren:' + land + ':' + mood, (g) => { g.drawImage(K.maren(mood), 0, -16);
    if (land === 'snow') { rim(g, [[0, -1]], '#eef8fc', 0.85, (x, y) => (y < 23 && x > 58 && x < 84) || (y > 46 && y < 51 && x > 86) || (y > 47 && x > 73 && x < 86));
      const F = ['#8c8474', '#c4b8a0', '#f4ecd8']; for (let i = 0; i <= 26; i++) { const a = -3.5 + (i / 26) * 3.75, x = 69.6 + Math.cos(a) * 9.6, y = 27.6 + Math.sin(a) * 11, r = 1.7 + hash(i) * 0.6; E(g, x + 0.5, y + 0.5, r, r, F[0]); E(g, x, y, r - 0.5, r - 0.5, F[1]); if (i % 2 && a < -0.9) P(g, x - 1, y - 1, F[2]); } // fur round the hood
      const B = ['#6a5c4c', '#a08e74', '#dccdb0']; F.splice(0, 3, ...B); for (let i = 0; i <= 18; i++) { const q = Math.sin((i / 18) * 3.1), x = 58.5 + i * 1.38, y = 37.6 + q * 6.6, r = 1.8 + q * 0.7; E(g, x + 0.4, y + 0.8, r, r, F[0]); E(g, x, y, r - 0.4, r - 0.5, F[1]); R(g, x - 1, y - 2, i % 3 ? 1 : 2, 1, F[2]); R(g, x, y + 2, 1, 1 + Math.round(hash(i + 40) * 2), i % 2 ? F[1] : F[0]); if (i % 4 === 1) P(g, x + 1, y, F[0]); if (i % 5 === 2) P(g, x - 1, y - 3, F[1]); } } // and round her shoulders
    else { const C = ['#5a2620', '#8c3c2c', '#c0603c', '#e89058']; Q(g, [[61, 32], [64, 34.5], [76, 33], [79, 31], [80, 38], [77, 43], [69, 45], [63, 42], [60.5, 37]], C[1]); Q(g, [[72, 34], [79, 31], [80, 38], [77, 43], [71, 45]], C[0]); Q(g, [[61, 32], [64, 34.5], [70, 34], [68, 38], [61, 37]], C[2]); L(g, 61, 32, 64, 34, C[3]); L(g, 64, 34, 72, 34, C[3]); L(g, 62, 38, 70, 40, C[0]); L(g, 63, 41, 72, 42, C[0]); L(g, 61, 37, 63, 41, C[3]); Q(g, [[78, 38], [83, 40], [87, 46], [84, 50], [80, 44]], C[0]); L(g, 79, 38, 84, 41, C[1]); L(g, 84, 41, 87, 46, C[1]); pts(g, [[84, 51], [86, 49], [87, 48]], C[1]); // the scarf
      for (const [x, y] of [[62, 30], [63, 31], [72, 30], [73, 29], [64, 24]]) P(g, x, y, '#8c5f50'); rim(g, [[0, -1]], '#a89888', 0.45, (x, y) => y < 22 && x > 60); } }); // soot on her cheeks, ash on the hood
  const marenArt = (g, t, land, res) => { const mood = res ? (res.good ? 'bless' : 'bye') : 'kind', k = since(res, t), b = Math.sin(t * 1.5) > 0.55 ? 1 : 0, hot = mood === 'bless';
    W.back(g, t, land, O); put(g, ground(land)); const fb = Math.sin(t * 1.1 + 1) > 0.3 ? 1 : 0, F = fox(land); put(g, F); if (fb) g.drawImage(F, 33, 68, 14, 4, 33, 51, 14, 4);
    breathe(g, marenIn(land, mood), 40, b); if (!hot && (t * 0.23) % 1 > 0.965) { R(g, 63, 28 + b, 4, 1, '#d89a68'); R(g, 63, 29 + b, 4, 1, '#3a2028'); R(g, 70, 28 + b, 4, 1, '#a86c50'); R(g, 70, 29 + b, 4, 1, '#3a2028'); }
    if (land === 'snow') for (let i = 0; i < 2; i++) { const q = (t * 0.45 + i * 0.5) % 1; if (q < 0.6) { const x = 62 - q * 12, y = 37 + b - q * 5; P(g, x, y, '#d8ecf4'); if (q > 0.15) P(g, x - 1, y, '#a8c8dc'); if (q > 0.3) P(g, x, y - 1, '#a8c8dc'); } } // her breath
    put(g, K.healerStaff()); const lx = lantern(g, t, land, hot);
    if (land !== 'snow') for (let i = 0; i < 4; i++) { const a = t * (1.1 + i * 0.23) * (i % 2 ? -1 : 1) + i * 1.9, r = 7 + i * 1.6 + Math.sin(t * 2.3 + i) * 1.5, mx = Math.round(lx + Math.cos(a) * r), my = Math.round(16 + Math.sin(a * 1.3) * r * 0.7); P(g, mx, my, '#ffe8b0'); if (Math.sin(t * 17 + i * 2) > 0) { P(g, mx - 1, my - 1, '#c89a6a'); P(g, mx + 1, my - 1, '#c89a6a'); } else P(g, mx, my + 1, '#9a6a4a'); } // moths
    rising(g, t, hot, k, ['#fff0a8', land === 'snow' ? '#a8f0e0' : '#ffb060', '#ffd86a']); W.front(g, t, land, FR); };
  const FR = { n: 3 };
  const rising = (g, t, on, k, C) => { if (on) for (let i = 0; i < 16; i++) { const ph = (t * 0.28 + hash(i + 700)) % 1, mx = 6 + hash(i + 720) * 90 + Math.sin(t * 1.2 + i) * 2; if (ph < Math.min(0.92, k)) P(g, mx, 60 - ph * 62, ph < 0.5 ? C[0] : i % 2 ? C[1] : C[2]); } }; // the blessing rises over the road

  // ---- World 2: Nan Puffcap. Grey as the stone, eyes like lamps, ears that hang; the hat is not a hat, it has always been there ----
  const NAN = { cave: { cap: ['#3a2560', '#6a48a0', '#a47cd8', '#e0c8ff'], gill: ['#2a5a5c', '#7ae8dc'], shawl: ['#1a2c20', '#2c4a2c', '#4a7436', '#86b850'], robe: ['#3c3430', '#6a5c4a', '#988464', '#c8b488'], spot: '#f0e4ff', staff: ['#3a2a20', '#7a5c3c'] },
    ice: { cap: ['#2c4c78', '#4c80b0', '#90c4e0', '#f0fcff'], gill: ['#3c6c94', '#b0ecff'], shawl: ['#2a3448', '#4c5c78', '#8094ac', '#d4e4ee'], robe: ['#343a4c', '#5c6880', '#8c9cb4', '#d0e0ec'], spot: '#ffffff', staff: ['#2c3c50', '#7c98ac'] },
    magma: { cap: ['#3a100e', '#782218', '#b84420', '#ffa040'], gill: ['#7a2c10', '#ffb040'], shawl: ['#1c1214', '#3a2624', '#644038', '#a86a48'], robe: ['#2c1c18', '#54382a', '#80583c', '#c08a58'], spot: '#ffd060', staff: ['#241618', '#64402e'] } };
  const SKN = { cave: { h: '#d4f0e0', b: '#a4b4ac', m: '#78827f', s: '#545a60', d: '#343440' }, ice: { h: '#e4f6ff', b: '#a8bccc', m: '#7888a0', s: '#525e7c', d: '#323a58' }, magma: { h: '#ffc890', b: '#b88c78', m: '#86605a', s: '#5c4044', d: '#382830' } };
  const nan = (land, mood) => layer('healer:nan:' + land + ':' + mood, (g) => { const C = NAN[land], F = Object.assign({ k: '#140e1a', w: '#f8fff0', y: '#ffe060', Y: '#d89a2c', p: '#18101c', r: '#c88088', R: '#8c5a68', t: '#f4ecd0', g: '#e0e0d8', G: '#a8a8a8' }, SKN[land]), bless = mood === 'bless', bye = mood === 'bye';
    // the robe of root-cloth, two knees, two bare feet
    Q(g, [[58, 61], [58, 54], [61, 49], [66, 45], [82, 45], [88, 51], [91, 61]], C.robe[1]); Q(g, [[80, 45], [82, 45], [88, 51], [91, 61], [81, 61]], C.robe[0]); E(g, 64.5, 53, 6.4, 4.5, C.robe[1]); E(g, 63.8, 52.4, 5.6, 3.6, C.robe[2]); E(g, 62.6, 51.2, 3.8, 1.6, C.robe[3]); E(g, 77, 53.4, 6, 4.4, C.robe[1]); E(g, 76, 52.6, 4.8, 2.6, mix(C.robe[1], C.robe[2], 0.6)); Q(g, [[69, 54], [72, 54], [73, 61], [68, 61]], C.robe[0]); for (const [a, b, c, d, i] of [[61, 55, 60, 60, 3], [64, 56, 64, 60, 1], [67, 55, 68, 60, 1], [76, 57, 77, 60, 0], [83, 52, 86, 60, mix(C.robe[0], '#000000', 0.3)], [79, 56, 81, 60, 0]]) L(g, a, b, c, d, C.robe[i] || i); for (let i = 0; i < 17; i++) P(g, 58 + i * 2, 61, C.robe[i < 5 ? 2 : i < 11 ? 1 : 0]); // (its hem is frayed)
    for (const [x, l] of [[61, 1], [72, 0]]) { R(g, x, 61, 7, 2, l ? F.b : F.m); R(g, x, 61, 4, 1, l ? F.h : F.b); for (let i = 0; i < 3; i++) P(g, x + i * 2, 62, F.d); }
    // the shawl: lichen, sewn on leaf by leaf
    Q(g, [[57, 48], [59, 41], [64, 36], [81, 36], [87, 41], [91, 50], [86, 52], [80, 47], [74, 50], [68, 46], [63, 49]], C.shawl[1]); Q(g, [[80, 36], [87, 41], [91, 50], [86, 52], [80, 47]], C.shawl[0]); for (let j = 0; j < 4; j++) for (let i = 0; i < 11; i++) { const x = 58.5 + i * 3 + (j % 2) * 1.5 - j * 0.3, y = 38 + j * 3 + Math.abs(i - 4.5) * 0.42; if (x > 89 - (3 - j) * 1.6 || x < 62 - j * 1.5) continue; const s = x > 79 ? 0 : x > 68 ? 1 : 2; R(g, x, y, 3, 1, C.shawl[s + (x < 64 ? 1 : 0)]); R(g, x, y + 1, 2, 1, C.shawl[s]); P(g, x + 2, y + 1, C.shawl[0]); P(g, x + 1, y + 2, C.shawl[Math.max(0, s - 1)]); }
    // ears, long enough to keep warm in a pocket
    Q(g, [[62, 25], [57, 26], [52, 31], [50, 37], [53, 37], [57, 33], [62, 32]], F.b); L(g, 61, 25, 57, 26, F.h); L(g, 57, 26, 52, 31, F.h); L(g, 51, 32, 50, 36, F.h); Q(g, [[61, 27], [57, 28.5], [54, 33], [57, 32], [61, 30.5]], F.R); Q(g, [[77, 25], [83, 26], [87, 31], [88, 37], [85, 36], [82, 33], [77, 32]], F.s); Q(g, [[78, 27], [82, 29], [85, 33], [82, 32], [78, 30]], F.d); L(g, 78, 25, 83, 26, F.m); for (const [x, y, c] of [[49, 36, F.h], [49, 38, F.h], [52, 38, F.b], [88, 38, F.s], [86, 38, F.s], [89, 36, F.s]]) P(g, x, y, c); R(g, 51, 37, 1, 2, '#e8c860'); P(g, 50, 39, LIGHT[land][1]); // (an earring: a drop of something)
    // the face
    const eyes = bless ? ['hbkkkkbmbkkkkmmss', 'hkbbbbkmkbbbbkmss', 'hbbbbbbhbbbbbmmss', 'hhbbbbhhbbbbmmmss', 'hhbbbbhhhbbbmmmss', 'hhbbbhhhhbbbmmmss'] : ['hbbkkkbmbkkkkmmss', 'hbkwwwkmkwwwwkmss', bye ? 'hkbbbbbkkbbbbbkss' : 'hkwyyyykkwyyyykss', bye ? 'hkkkkkkkkkkkkkkss' : 'hkyyppykkyyppykss', 'hkyYppykkyYppykss', 'hbkYYYkhbkYYYkmss'];
    map(g, 61, 18, ['..bbbbbbbbmmmms..', '.hhbbbbbbbbmmmss.', '.hgggbbbbgggmmss.', 'hgghbbbmbbbgGmmss', ...eyes, 'hhbkkkhhhbkkkmmss', 'hhrrbhhrrhbbRRmss', 'hrrrbhrrrrbbRRmss', '.hrbbbrrRRbmmRms.', ...(bye || bless ? ['.hkbbbbRRbbbmkms.', '..bkkkkkkkkkkms..', '..hbkttkttkkms...', '...hbkkkkkmms....', '.....hbbmmm......'] : ['.hbbbbbRRbbbmmms.', '..kbbbbbbbbbkms..', '..hkkkkkkkkkmms..', '...hbbttbbmmm....', '.....hbbmmm......'])], F); P(g, 64, 24, bless ? F.b : '#ffffff'); P(g, 71, 24, bless ? F.b : '#ffffff'); if (bye) { P(g, 64, 24, F.b); P(g, 71, 24, F.b); }
    for (const [x, y, x1, y1] of [[61, 21, 58, 23], [62, 19, 59, 20], [76, 20, 80, 22], [61, 33, 59, 36], [75, 34, 78, 37]]) L(g, x, y, x1, y1, '#d8d8d0'); // white wisps
    // vials on a string, each with something in it that is not asleep
    L(g, 62, 37, 69, 42, '#c8a860'); L(g, 69, 42, 77, 37, '#8a6c3c'); for (const [x, y, c] of [[64, 39, LIGHT[land][0]], [69, 42, '#ff8ab0'], [74, 39, '#ffe060']]) { R(g, x - 1, y, 3, 1, '#c8a860'); R(g, x - 1, y + 1, 3, 4, c); R(g, x - 1, y + 1, 1, 4, mix(c, '#ffffff', 0.6)); P(g, x + 1, y + 4, mix(c, '#000000', 0.4)); }
    // the hat: gills underneath, catching the light; its dome; what else has settled on it
    E(g, 69, 17, 19, 3, C.gill[0]); for (let x = 51; x <= 87; x += 2) { const q = Math.sqrt(Math.max(0, 1 - ((x - 69) / 19) ** 2)) * 3; L(g, x, 17, 69 + (x - 69) * 0.55, 17 + q, x < 70 ? C.gill[1] : mix(C.gill[0], C.gill[1], 0.35)); } E(g, 69, 18.4, 8, 1.4, mix(C.gill[0], '#000000', 0.5));
    for (let j = 0; j <= 18; j++) { const q = j < 2 ? 20 - (1 - j) : 20 * Math.sqrt(1 - ((j - 1) / 18.5) ** 2), y = 16 - j, a = Math.round(69 - q + (j > 11 ? (j - 11) * 0.3 : 0)), b = Math.round(69 + q + (j > 11 ? (j - 11) * 0.3 : 0)); R(g, a, y, b - a + 1, 1, C.cap[1]); R(g, a + (b - a) * 0.68, y, (b - a) * 0.32 + 1, 1, C.cap[0]); R(g, a + 1, y, (b - a) * (j < 3 ? 0.16 : 0.3), 1, C.cap[2]); P(g, a, y, C.cap[3]); if (j > 15) R(g, a, y, (b - a) * 0.5, 1, C.cap[3]); } L(g, 49, 16, 62, 17, C.cap[2]);
    for (const [x, y, rx, ry, s] of [[57.5, 8, 2.6, 1.6, 0], [68, 3, 3.4, 1.6, 0], [66, 12, 2, 1.5, 0], [77, 8, 3, 1.6, 1], [53.5, 13.4, 1, 0.6, 0], [84, 13, 1.5, 1.4, 1], [76, 0, 1, 0.6, 1], [72.5, 12.4, 1, 0.6, 1]]) { E(g, x, y, rx, ry, s ? mix(C.spot, C.cap[0], 0.45) : mix(C.spot, C.cap[1], 0.2)); if (rx > 1.2) R(g, x - rx + 1, y - 1, rx * 1.2, 1, s ? mix(C.spot, C.cap[0], 0.25) : C.spot); }
    if (land === 'cave') { for (const [x, y, h, c] of [[62, -1, 5, 0], [65, -2, 3, 0], [81, 4, 4, 2]]) W.tool.shroom(g, x, y, h, 5, W.CAPS[c]); for (const [x, l] of [[52, 6], [55, 4], [85, 5], [80, 3]]) for (let i = 0; i < l; i++) P(g, x + (i % 3 === 1 ? 1 : 0), 18 + i, i % 2 ? '#5a9040' : '#3a6e34'); } // (moss, small neighbours)
    else if (land === 'ice') { rim(g, [[0, -1]], '#ffffff', 0.9, (x, y) => y < 12 && x > 48); for (const [x, l] of [[50, 5], [53, 3], [56, 7], [60, 2], [79, 3], [83, 6], [86, 4]]) { R(g, x, 18, 1, l, '#c8f0fa'); P(g, x, 18 + l, '#ffffff'); if (l > 4) R(g, x + 1, 18, 1, l - 3, '#7cb8d8'); } } // (rime, icicles)
    else { for (const [x0, y0, x1, y1, sd] of [[57, 3, 64, 7, 1], [72, 6, 82, 9, 2], [61, 13, 70, 12, 3]]) { ditch(g, x0, y0, x1, y1, '#ff9a2a', sd); } for (const [x, y] of [[59, 4], [76, 8], [66, 13]]) P(g, x, y, '#fff0a0'); } // (it smoulders a little, and nobody minds)
    // the hand on the staff
    Q(g, [[62, 41], [65, 46], [55, 49.5], [50, 46], [51, 41.5]], C.shawl[1]); Q(g, [[62, 41], [51, 41.5], [51, 43], [61, 43]], C.shawl[3]); for (let i = 0; i < 5; i++) { P(g, 53 + i * 2, 45 + (i & 1), C.shawl[2]); P(g, 54 + i * 2, 47, C.shawl[0]); } R(g, 46, 41, 5, 5, F.m); for (const y of [41, 43, 45]) { R(g, 45, y, 4, 1, F.h); P(g, 49, y, F.b); }
    const hand = (x, y, up) => { R(g, x, y, 5, 4, F.b); R(g, x, y, 5, 1, F.h); R(g, x + 4, y + 1, 1, 3, F.m); if (up) { for (const [dx, h, c] of [[0, 5, F.h], [2, 6, F.h], [4, 5, F.b]]) R(g, x + dx, y - h, 1, h, c); P(g, x - 1, y, F.h); P(g, x - 2, y - 1, F.h); } };
    if (bless) { Q(g, [[80, 43], [86, 46], [94, 38], [92, 31], [87, 31], [85, 38]], C.shawl[1]); Q(g, [[88, 38], [94, 38], [86, 46], [84, 44]], C.shawl[0]); L(g, 87, 32, 84, 39, C.shawl[3]); for (const [x, y] of [[88, 34], [90, 36], [87, 38], [85, 42], [89, 40]]) P(g, x, y, C.shawl[2]); hand(87, 26, 1); }
    else if (bye) { Q(g, [[80, 46], [87, 48], [93, 41], [91, 36], [87, 37], [85, 42]], C.shawl[0]); L(g, 87, 37, 84, 43, C.shawl[2]); hand(87, 32, 1); }
    else { Q(g, [[80, 46], [86, 48], [82, 54], [73, 54], [73, 50]], C.shawl[1]); L(g, 80, 47, 74, 50, C.shawl[3]); L(g, 76, 54, 82, 53, C.shawl[0]); R(g, 66, 50, 6, 3, F.b); R(g, 65, 50, 5, 1, F.h); R(g, 64, 51, 2, 1, F.h); R(g, 65, 53, 5, 1, F.m); P(g, 64, 49, F.h); } }); // open on her knee
  const nanStaff = (land) => layer('healer:nanstaff:' + land, (g) => { const C = NAN[land].staff; for (let y = 6; y < 63; y++) { const x = 48 + Math.round(Math.sin(y * 0.17) * 1.1 + (y > 50 ? 0.5 : 0)); R(g, x - 1, y, 1, 1, C[1]); R(g, x, y, y % 9 < 2 ? 2 : 1, 1, C[0]); if (y % 13 === 4) P(g, x - 2, y, C[1]); } pts(g, [[47, 5], [46, 4], [45, 3], [44, 3], [43, 3], [42, 4], [41, 5], [41, 6], [41, 7], [41, 8]], C[1]); pts(g, [[48, 5], [47, 4], [46, 3], [45, 2], [44, 2], [43, 2], [42, 3]], C[0]); // a root, grown that way
    const T = land === 'cave' ? [W.CAPS[2], W.CAPS[0]] : land === 'ice' ? [W.CAPS[0], W.CAPS[0]] : [W.CAPS[2], W.CAPS[2]]; W.tool.shroom(g, 51, 12, 2, 5, T[0]); W.tool.shroom(g, 45, 30, 2, 5, T[1]); W.tool.shroom(g, 52, 35, 2, 4, T[0]); });
  // her patient: a blind olm with a bandaged tail; frost-pale in the ice, a fire salamander by the lava
  const OLM = { cave: ['#8a5a70', '#d89aa8', '#fbd8d8', '#e84a6a'], ice: ['#4c7ca4', '#98ccec', '#eefcff', '#6aa0ff'], magma: ['#140c10', '#34242a', '#6a4a48', '#ff8a1a'] };
  const olm = (land) => layer('healer:olm:' + land, (g) => { const C = OLM[land], B = [[27, 58, 2.6], [30, 57, 3], [33, 56, 3.3], [36.5, 55.6, 3.5], [40, 56, 3.4], [43, 57.2, 3], [45, 59, 2.5], [44, 61, 2], [41, 61.9, 1.7], [38, 62, 1.5], [35, 62, 1.2], [32, 62.2, 0.9], [30, 62.2, 0.6]]; E(g, 35, 62.4, 13, 1.4, W.pal[land].groundD); const at = (f) => { for (let i = 0; i < B.length - 1; i++) for (let k = 0; k < 4; k++) { const u = k / 4; f(B[i][0] + (B[i + 1][0] - B[i][0]) * u, B[i][1] + (B[i + 1][1] - B[i][1]) * u, B[i][2] + (B[i + 1][2] - B[i][2]) * u, i); } };
    at((x, y, r) => E(g, x + 0.3, y + 0.5, r + 0.4, r + 0.2, C[0])); at((x, y, r) => E(g, x, y, r, r - 0.3, C[1])); at((x, y, r) => E(g, x - r * 0.2, y - r * 0.5, r * 0.55, r * 0.3, C[2])); E(g, 24.5, 59, 3.6, 2.4, C[0]); E(g, 24, 58.6, 3.5, 2.1, C[1]); E(g, 23.4, 57.8, 2.4, 0.9, C[2]); L(g, 21, 60, 25, 60, C[0]); P(g, 23, 58, C[0]); P(g, 24, 58, C[0]);
    for (const [x, y, dx, dy] of [[27, 56, 1, -4], [28, 56, 3, -3], [29, 57, 4, -1]]) { L(g, x, y, x + dx, y + dy, C[3]); P(g, x + dx, y + dy, mix(C[3], '#ffffff', 0.45)); P(g, x + dx - 1, y + dy + 1, C[3]); } for (const x of [30, 41]) { R(g, x, 59, 1, 2, C[1]); R(g, x - 2, 61, 3, 1, C[2]); } // gills like feathers, small hands
    if (land === 'magma') for (const [x, y] of [[32, 54], [35, 56], [38, 53], [41, 55], [44, 58], [26, 57], [36, 53], [43, 61]]) { R(g, x, y, 2, 1, '#ffc030'); P(g, x, y + 1, '#d87818'); } for (const [x, y] of [[38, 60], [39, 60], [40, 60], [41, 60], [38, 61], [39, 61], [40, 61], [41, 61], [38, 62], [40, 62], [41, 62], [39, 62], [38, 63], [39, 63]]) P(g, x, y, (x + y) % 3 ? '#fff4dc' : '#b8ac94'); P(g, 40, 59, '#d04a3a'); P(g, 41, 58, '#d04a3a'); P(g, 39, 58, '#a83428'); });
  const nanArt = (g, t, land, res) => { const mood = res ? (res.good ? 'bless' : 'bye') : 'kind', k = since(res, t), b = Math.sin(t * 1.5) > 0.55 ? 1 : 0, hot = mood === 'bless', F = LIGHT[land];
    W.back(g, t, land, O); put(g, ground(land)); const om = olm(land), fb = Math.sin(t * 1.1 + 1) > 0.3 ? 1 : 0; put(g, om); if (fb) g.drawImage(om, 31, 66, 14, 6, 31, 49, 14, 6);
    breathe(g, nan(land, mood), 40, b); if (mood === 'kind') { const lk = Math.sin(t * 0.6) > 0.3 ? -1 : 0; if (lk) for (const x of [64, 71]) { R(g, x - 1, 25 + b, 1, 2, '#18101c'); R(g, x + 1, 25 + b, 1, 1, '#ffe060'); R(g, x + 1, 26 + b, 1, 1, '#ffe060'); } if ((t * 0.21) % 1 > 0.965) for (const x of [62, 69]) { R(g, x + 1, 23 + b, 5, 5, SKN[land].b); R(g, x, 25 + b, 6, 1, '#140e1a'); } }
    put(g, nanStaff(land)); const lx = lantern(g, t, land, hot); for (let i = 0; i < 3; i++) P(g, lx - 2 + Math.round(2 + Math.sin(t * (1.3 + i * 0.4) + i * 2) * 2), 16 + Math.round(Math.cos(t * (1.1 + i * 0.3) + i) * 2), '#ffffff'); // (glowworms, going round)
    for (let i = 0; i < 4; i++) { const q = (t * 0.17 + i / 4) % 1; if (q < 0.85) P(g, 54 + hash(i + 30) * 30 + Math.sin(t * 1.1 + i * 2) * 2, 20 + q * 22 + (hot ? -q * 30 : 0), q < 0.5 ? F[1] : F[0]); } // spores out of her hat: down, when she blesses up
    rising(g, t, hot, k, [F[1], F[0], '#ffe8a0']); W.front(g, t, land, FR); };

  // ---- World 3: Sister Marrow. The habit has outlasted the sister. She still holds out her hand to everyone who comes by ----
  const ROT = { styx: { cloak: ['#0e1420', '#1c2c34', '#2f4a48', '#5a8a72'], linen: ['#34344a', '#5c6070', '#8c9890', '#c8dcc0'], bone: ['#3a3a4c', '#727a7c', '#b4c0a8', '#f0fce0'], ribbon: '#3c8070' }, hell: { cloak: ['#14080a', '#2e1614', '#4e2a20', '#8a5a3c'], linen: ['#3c201c', '#6c463a', '#a07c60', '#dcc49c'], bone: ['#4a2c28', '#8c6a54', '#ccb08c', '#fcf0cc'], ribbon: '#a02420' }, throne: { cloak: ['#100c16', '#241c2e', '#3e3248', '#7a6290'], linen: ['#342c3c', '#5c5264', '#8e8294', '#d0c0d8'], bone: ['#403848', '#7c7280', '#bcb0b0', '#f8ecf0'], ribbon: '#8a2430' } };
  const INK = '#120c16';
  const marrow = (land, mood) => layer('healer:marrow:' + land + ':' + mood, (g) => { const C = ROT[land], B = C.bone, X = C.cloak, N = C.linen, lit = LIGHT[land][0], F = { h: B[3], b: B[2], m: B[1], s: B[0], d: mix(B[0], INK, 0.5), k: INK, t: mix(B[3], '#ffffff', 0.4), T: B[1], g: mix(B[2], lit, 0.5) }, curse = mood === 'curse';
    // the cloak: worn through, hanging in strips
    Q(g, [[56, 62], [57, 50], [61, 41], [67, 36], [80, 36], [87, 42], [91, 52], [94, 62]], X[1]); Q(g, [[79, 36], [87, 42], [91, 52], [94, 62], [81, 62]], X[0]); Q(g, [[56, 62], [57, 50], [61, 41], [66, 37], [64, 47], [62, 62]], X[2]); L(g, 60, 43, 57, 52, X[3]); L(g, 61, 42, 59, 48, X[3]); for (const [a, b, c, d] of [[83, 44, 85, 61], [87, 48, 90, 61], [80, 47, 79, 61]]) L(g, a, b, c, d, mix(X[0], INK, 0.6)); for (const [x, y, w, h] of [[85, 50, 3, 2], [59, 54, 2, 3], [88, 56, 2, 2]]) { R(g, x, y, w, h, INK); P(g, x, y - 1, X[2]); } for (const [x, y] of [[56, 61], [58, 62], [89, 62], [92, 61], [86, 63]]) R(g, x, y, 1, 2, X[1]);
    // the linen, torn open: there is nobody in it
    Q(g, [[65, 40], [77, 40], [80, 50], [81, 62], [60, 62], [60, 52], [63, 47]], N[1]); Q(g, [[74, 40], [77, 40], [80, 50], [81, 62], [75, 62]], N[0]); Q(g, [[64, 42], [67, 41], [65, 50], [65, 61], [60, 61], [60, 52]], N[2]); E(g, 64.5, 51.4, 4.2, 1.8, N[2]); R(g, 61, 50, 5, 1, N[3]); E(g, 76, 52, 4, 1.6, N[1]); L(g, 70, 52, 70, 61, N[0]); L(g, 62, 55, 61, 61, N[3]);
    Q(g, [[67, 40], [75, 40], [76, 47], [73, 50.5], [69, 50], [66, 46]], INK); L(g, 71, 40, 71, 50, B[1]); for (let i = 0; i < 4; i++) { const y = 41 + i * 2.3, w = 3.6 - (i === 3 ? 1 : 0); L(g, 71 - w, y + 1, 70, y, B[2]); L(g, 72, y, 71 + w - 0.4, y + 1, B[1]); P(g, 71 - w, y + 1, B[3]); } // ribs
    Q(g, [[62, 56], [68, 56], [68, 63], [62, 63]], INK); for (const x of [63, 66]) { R(g, x, 55, 1, 7, B[2]); P(g, x, 55, B[3]); } R(g, 60, 62, 8, 1, B[2]); for (const x of [60, 62, 64]) P(g, x, 63, B[1]); R(g, 72, 61, 7, 2, '#2a1c1c'); R(g, 72, 61, 4, 1, '#54403a'); // a bare shin, and one boot left
    // the satchel: what was picked last is long dead
    L(g, 79, 40, 67, 52, '#3a2a24'); R(g, 75, 49, 11, 8, '#2a1c1a'); R(g, 75, 49, 11, 4, '#44302a'); R(g, 75, 49, 11, 1, '#6e5240'); P(g, 80, 52, B[2]); for (const [x0, y0, x1, y1] of [[77, 48, 75, 44], [79, 48, 79, 43], [81, 48, 84, 45]]) { L(g, x0, y0, x1, y1, '#5c5040'); P(g, x1, y1, '#8a6a58'); P(g, x1 - 1, y1 + 1, '#6a5448'); } 
    // the hood, full of moth holes
    E(g, 72, 26, 11.5, 12.5, X[0]); E(g, 70.5, 25.5, 11, 12, X[1]); Q(g, [[60, 30], [61, 38], [66, 42], [80, 41], [83, 32]], X[1]); Q(g, [[76, 20], [83, 24], [83, 33], [80, 41], [75, 42]], X[0]); E(g, 66.5, 17.6, 5.5, 4.2, X[2]); L(g, 60, 21, 64, 15, X[3]); L(g, 64, 15, 69, 13, X[3]); L(g, 60, 22, 60, 29, X[3]); L(g, 60, 30, 61, 37, X[2]); for (const [x, y, w, h] of [[75, 16, 2, 2], [79, 21, 2, 1], [68, 15, 1, 2], [81, 29, 1, 2]]) { R(g, x, y, w, h, INK); P(g, x + w, y + h - 1, X[2]); } Q(g, [[80, 38], [84, 42], [83, 46], [79, 42]], X[1]);
    E(g, 69, 29, 8.6, 10, INK); // inside it is dark
    // what was the coif: a band over the brow, its end come loose
    Q(g, [[61, 21], [64, 18], [73, 18], [77, 22], [77, 25], [72, 21.5], [64, 21.5], [61, 24]], N[2]); L(g, 62, 20, 65, 18, N[3]); L(g, 65, 18, 70, 18, N[3]); Q(g, [[74, 20], [77, 22], [78, 31], [76, 35], [75, 28]], N[1]); P(g, 77, 36, N[1]); P(g, 76, 37, N[0]); R(g, 68, 19, 2, 1, N[0]); P(g, 72, 20, INK);
    // the face
    map(g, 61, 21, [
      '...hhhbbbbmm...',
      '..hhhhbbbdbmm..',
      '.hhhhhbbbbdbms.',
      '.hhhhbbbbbdbmms',
      'hgkkkkhbbkkkkms',
      'hkkkkkkbkkkkkks',
      'gkkkkkkbkkkkkks',
      'gkkkkkkhkkkkkks',
      'hgkkkkhhbkkkkss',
      'hhgggbhkhbmmmss',
      '.hhbbhkkkbbmms.',
      '.khbbbkdkbbmks.',
      ...(curse ? [
        '.mtTtTtTtTtTks.',
        '.kmkTkTkTkTkk..',
        '..kkkkkkkkkkk..',
        '..kkkkkkkkkkk..',
        '..mkkkkkkkkkm..',
        '..mktTtTtTtks..',
        '...hbbbbbmms...',
        '....bbbmms.....'] : [
        '.mkbbbbbbbmkts.',
        '.htTtTtTtTtTks.',
        '..kTkTkTkTkTk..',
        '..ktTtTtTtTks..',
        '..mkbbbbbbmks..',
        '...hbbbbbmms...',
        '....bbbmms.....'])], F); L(g, 70, 22, 71, 25, F.d); P(g, 72, 26, F.d);
    for (let k = 0; k < 7; k++) { const x = 78 + (k % 2) * 0.6 + k * 0.3, y = 36 + k * 2.2; R(g, x, y, 2, 2, k % 2 ? '#6c645c' : '#8e8474'); P(g, x, y, '#b8ac94'); } R(g, 80, 51, 2, 1, C.ribbon); P(g, 81, 52, C.ribbon); // the braid, still plaited
    // the hand round the staff
    Q(g, [[61, 41], [64, 46], [56, 49], [51, 46], [52, 41]], X[1]); Q(g, [[61, 41], [52, 41], [52, 43], [60, 43]], X[3]); Q(g, [[60, 47], [56, 49], [52, 46]], X[0]); for (const [x, l] of [[52, 3], [54, 2], [56, 3]]) R(g, x, 47, 1, l, X[1]); R(g, 50, 42, 2, 1, B[2]); R(g, 50, 44, 2, 1, B[1]); for (const y of [41, 43, 45]) { R(g, 45, y, 4, 1, B[3]); P(g, 47, y, B[1]); P(g, 49, y, B[2]); } R(g, 46, 42, 4, 1, INK); R(g, 46, 44, 4, 1, INK); P(g, 50, 43, B[2]); });
  // her other hand, close to us: it says come here (k: how far the finger has curled) | it takes your coins | it is laid on you
  const boneHand = (land, how, k) => layer('healer:bonehand:' + [land, how, k], (q) => { q.save(); q.setTransform(1, 0, 0, 1, 0, 0); const cv = document.createElement('canvas'); cv.width = 100; cv.height = 80; const g = cv.getContext('2d', { willReadFrequently: true }); g.translate(0, 16); bonePaint(g, land, how, k); g.setTransform(1, 0, 0, 1, 0, 0); outline(g, 100, 80, INK); q.drawImage(cv, 0, 0); q.restore(); });
  const bonePaint = (g, land, how, k) => { const C = ROT[land], B = C.bone, X = C.cloak; const f = (list, c = 0) => { for (let i = 1; i < list.length; i++) L(g, ...list[i - 1], ...list[i], c ? B[1] : B[2]); for (const [x, y] of list) P(g, x, y, c ? B[2] : B[3]); };
    if (how === 'curse') { Q(g, [[80, 43], [87, 45], [95, 36], [93, 28], [88, 28], [85, 37]], X[1]); Q(g, [[89, 37], [95, 36], [87, 45], [84, 43]], X[0]); L(g, 88, 29, 85, 37, X[3]); for (const [x, l] of [[90, 5], [93, 6], [95, 3], [87, 4]]) R(g, x, 37 + (95 - x) * 0.6, 1, l, X[1]); R(g, 89, 25, 1, 4, B[2]); R(g, 91, 25, 1, 4, B[1]); R(g, 87, 20, 6, 4, B[1]); R(g, 87, 20, 6, 1, B[3]); R(g, 88, 22, 1, 2, INK); R(g, 90, 22, 1, 2, INK); f([[87, 20], [84, 16], [82, 13], [82, 10]]); f([[89, 19], [88, 14], [87, 10], [88, 7]]); f([[91, 19], [92, 14], [92, 10], [91, 7]]); f([[93, 20], [96, 16], [97, 12], [96, 9]], 1); f([[86, 22], [83, 21], [81, 19]]); return; }
    if (how === 'paid') { Q(g, [[80, 45], [86, 48], [81, 54], [73, 54], [72, 50]], X[1]); L(g, 80, 46, 73, 50, X[3]); for (const [x, l] of [[74, 3], [77, 2], [80, 4]]) R(g, x, 54, 1, l, X[1]); R(g, 70, 51, 3, 1, B[2]); R(g, 65, 50, 5, 3, B[1]); R(g, 65, 50, 5, 1, B[2]); for (const [x, y] of [[61, 49], [60, 51], [61, 53]]) { R(g, x, y, 5, 1, B[3]); P(g, x + 2, y, B[1]); } for (const [x, y, c] of [[64, 49, '#ffd23a'], [66, 48, '#fff6c0'], [63, 50, '#c89a1a'], [67, 49, '#ffd23a'], [65, 50, '#ffd23a']]) { R(g, x, y, 3, 1, c); } return; } // the fare, counted into her palm
    Q(g, [[81, 46], [88, 49], [95, 43], [93, 37], [88, 38], [86, 43]], X[1]); Q(g, [[90, 44], [95, 43], [88, 49], [84, 47]], X[0]); L(g, 88, 39, 85, 44, X[3]); for (const [x, l] of [[89, 4], [92, 5], [94, 3]]) R(g, x, 47 - (x - 89) * 0.7, 1, l, X[1]); R(g, 89, 34, 1, 4, B[2]); R(g, 91, 34, 1, 4, B[1]); // the forearm: two bones
    R(g, 87, 28, 6, 5, B[1]); R(g, 87, 28, 1, 5, B[3]); R(g, 89, 28, 1, 5, B[2]); R(g, 91, 28, 1, 5, B[2]); for (const x of [88, 90, 92]) R(g, x, 29, 1, 4, INK); R(g, 88, 33, 5, 1, B[2]); // the palm
    f([[89, 27], [89, 24], [86, 24], [86, 26]]); f([[91, 27], [91, 25], [88, 26]], 1); f([[93, 28], [93, 26], [91, 27]], 1); f([[86, 32], [84, 31], [83, 29]]); // three fingers folded, the thumb
    const u = k / 6, pt = [[87, 27]]; let an = -1.72; for (const [l, bend] of [[5, 0.35], [4.4, 1.25], [3.4, 1.3]]) { an -= bend * u; const q = pt[pt.length - 1]; pt.push([q[0] + Math.cos(an) * l, q[1] + Math.sin(an) * l]); } f(pt.map((q) => q.map(Math.round))); }; // and the one that calls you
  const spine = (land) => layer('healer:spine:' + land, (g) => { const B = ROT[land].bone; for (let y = 8; y < 62; y += 3) { const w = y % 9 === 2 ? 1 : 0; R(g, 47, y, 3, 2, B[2]); P(g, 47, y, B[3]); P(g, 49, y + 1, B[0]); R(g, 48, y + 2, 1, 1, B[0]); if (w) { P(g, 46, y + 1, B[2]); P(g, 50, y + 1, B[1]); } } pts(g, [[47, 7], [46, 6], [45, 5], [44, 4], [43, 4], [42, 5], [41, 6], [41, 7], [41, 8]], B[2]); pts(g, [[48, 7], [47, 6], [46, 5], [45, 4], [44, 3], [43, 3], [42, 4]], B[3]); W.prop.skull(g, 51, 11, land, { k: 0 }); L(g, 49, 26, 52, 33, '#4a4038'); L(g, 48, 26, 46, 32, '#5c5040'); R(g, 47, 25, 3, 1, ROT[land].ribbon); pts(g, [[52, 33], [51, 31], [46, 32], [45, 30]], '#7a6450'); }); // a backbone for a staff; the herbs are straw
  const bonefox = (land) => layer('healer:bonefox:' + land, (g) => { const B = ROT[land].bone, k = mix(INK, W.pal[land].groundD, 0.4); E(g, 34, 62, 13, 1.5, W.pal[land].groundD); map(g, 22, 52, [
      '............hh.hh.h.....',
      '....h..h..hhkbkkbkkhh...',
      '....bh.bhbkkkkkkkkkkkbh.',
      '...hhbbbmkkhkkhkkhkkkkb.',
      '..hhhbbbmkkhkkhkkhkkkkbh',
      '.hhbKKbmkkkkhkkhkkhkkbbb',
      'hhbbKKbmkkkkbkkbkkbkkbbm',
      'Kbbbbbmkkkkkkbkkbkkkkbm.',
      '.tKtKmmLLrLkkkkkkkkkbm..',
      '..mmm..SSSSbhbkbhbkbhb..'], { h: B[3], b: B[2], m: B[1], k, K: INK, t: B[3], L: '#e8dcc4', S: '#a89a84', r: ROT[land].ribbon }); P(g, 32, 59, ROT[land].ribbon); }); // (she did bandage its paw)
  const marrowArt = (g, t, land, res) => { const mood = res ? (res.good ? 'paid' : 'curse') : 'call', k = since(res, t), b = Math.sin(t * 0.9) > 0.5 ? 1 : 0, F = LIGHT[land], curse = mood === 'curse', hot = curse && k < 9;
    W.back(g, t, land, O); put(g, ground(land)); put(g, bonefox(land)); if (Math.sin(t * 0.7) > 0.72) P(g, 25, 58, F[1]);
    breathe(g, marrow(land, mood), 40, b); const cs = (t * 0.36) % 1, cu = mood === 'call' && cs > 0.45 ? Math.round(Math.abs(Math.sin(((cs - 0.45) / 0.55) * 6.283)) * 6) : 0; /* (twice, then she waits) */ put(g, boneHand(land, mood, cu), mood === 'call' ? b : 0);
    // the two lights that are her eyes
    const ey = 27 + b, lx0 = curse ? 0 : Math.round(Math.sin(t * 0.5)), fl = Math.sin(t * 7.3) + Math.sin(t * 4.1); for (const [x, on] of [[64, 1], [72, mood !== 'paid' || (t * 0.3) % 1 < 0.8]]) { if (!on) continue; if (curse) { R(g, x - 1, ey - 1, 3, 3, F[0]); R(g, x, ey - 2, 1, 1, F[0]); P(g, x + lx0, ey - 3 - (fl > 0 ? 1 : 0), F[0]); } else if (fl > -0.8) { g.drawImage(spr('healer:eye:' + land, 3, 2, (q) => { R(q, 0, 1, 3, 1, F[0]); P(q, 1, 0, F[0]); P(q, 1, 1, F[2]); }), x + lx0 - 1, ey - 1); continue; } R(g, x + lx0, ey, 1, 1, F[2]); }
    if (curse) { for (let i = 0; i < 3; i++) { const q = (t * 0.9 + i / 3) % 1; P(g, 65 + i * 2, 37 - q * 2 + b, F[1]); } for (let i = -3; i <= 3; i++) { const h = Math.max(1, (7 - Math.abs(i) * 1.6 + Math.sin(t * 11 + i * 2) * 2) | 0); R(g, 89 + i, 17 - h, 1, h, F[0]); if (h > 3) R(g, 89 + i, 18 - h + 1, 1, h - 3, F[1]); } P(g, 89, 14, F[2]); } // cold fire on her palm
    if (mood === 'paid') { const s = (t * 0.6) % 1; R(g, 65, 36 + b, 4, 3, '#ffd23a'); R(g, 65, 36 + b, 3, 1, '#fff6c0'); P(g, 68, 38 + b, '#c89a1a'); if (s < 0.2) { P(g, 65, 35 + b, '#ffffff'); P(g, 64, 36 + b, '#ffffff'); P(g, 66, 36 + b, '#ffffff'); } } // she tries one between her teeth
    put(g, spine(land)); const lx = lantern(g, t, land, curse, 1); for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; P(g, lx + Math.sin(t * 2 + i * 2.1) * (1 + q * 2), 11 - q * 9, q < 0.5 ? F[0] : mix2[land]); } // ghost light rises from it, without warmth
    if (hot) for (let i = 0; i < 18; i++) { const ph = (t * 0.3 + hash(i + 740)) % 1, mx = 4 + hash(i + 760) * 92 + Math.sin(t * 1.2 + i) * 2; if (ph < Math.min(0.95, k)) { const y = -14 + ph * 76; P(g, mx, y, F[1]); P(g, mx, y - 1, F[0]); P(g, mx, y - 2, mix2[land]); } } // the blessing turned round: it comes down on the road
    W.front(g, t, land, FR); };
  const mix2 = { styx: '#23705a', hell: '#2c6a4c', throne: '#5a3490' };

  // ---- who sits by the road here, and what she says ----
  const who = () => { const l = W.of(); return l === 'forest' || l === 'snow' || l === 'ash' ? 'maren' : l === 'cave' || l === 'ice' || l === 'magma' ? 'nan' : 'marrow'; };
  Object.assign(A.healer, {
    art(g, t, x, res) { const l = W.of(); if (l === 'forest') return MAREN.art(g, t, x, res); (who() === 'maren' ? marenArt : who() === 'nan' ? nanArt : marrowArt)(g, t, l, res); },
    light(c, Y, t, x, res) { const l = W.of(); if (l === 'forest') return MAREN.light(c, Y, t, x, res); const bad = who() === 'marrow', hot = res && (bad ? !res.good : res.good) ? 1.5 : 1, fx = Y.ax + 41.5 * S, fy = Y.ay + (16.5 + Y.oy) * S, col = `rgba(${RGB[l]},A)`; glow(c, fx, fy, (84 + Math.sin(t * (bad ? 2.2 : 7)) * (bad ? 7 : 3)) * hot, col, l === 'snow' ? 0.34 : 0.28); glow(c, fx, fy, 30, 'rgba(255,255,230,A)', 0.32); if (bad && hot > 1) glow(c, Y.ax + 89 * S, Y.ay + (12 + Y.oy) * S, 62 + Math.sin(t * 9) * 4, col, 0.36); },
    who, curse: () => who() === 'marrow', // (she does not bless: you pay not to be cursed)
    words() { const l = W.of(), w = who(); return w === 'marrow' ? { title: 'The Hollow Healer', col: '#a8ffd0', who: 'Sister Marrow', voice: 'marrow',
        ask: '"Such healthy soldiers. What a pity. A few coins, and I keep my hands to myself."', head: 'Left in peace', msg: 'She bites a coin, out of habit, and folds her hands. Your army walks by unharmed.', no: 'Cursed', bye: 'Her jaw drops open, and a cold goes through your ranks.' }
      : w === 'nan' ? { title: 'The Healer of the Deep', col: '#9affb0', who: 'Nan Puffcap', voice: 'nan', ask: '"Long way down, for feet that tired. For a few coins I\'ll puff some luck on them before their next fight."', head: 'Blessed', msg: 'Pale spores settle over your army, and it stands up straighter.', no: 'You move on', bye: 'She tips her hat. A little dust falls out of it, and glows.' }
      : { title: 'The Wandering Healer', col: '#9affb0', who: 'Sister Maren', voice: 'healer', ask: `"Your soldiers look ${l === 'snow' ? 'frozen' : l === 'ash' ? 'scorched' : 'weary'}. For a few coins I'll bless them before their next fight."`, head: 'Blessed', msg: 'A warm light settles over your army.', no: 'You move on', bye: l === 'ash' ? 'Her eyes smile over the scarf. She wishes you luck on the road.' : 'She smiles and wishes you luck on the road.' }; },
  });
  A.healer.parts = { recol, LIGHT, RGB, ROT };
})();
