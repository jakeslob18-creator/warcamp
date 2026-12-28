// ===== ROGUEWAR — the story (v0.9.159) =====
// User, 27 Dec: "I want the story of the game to be that we are taking territory from the demon emperor, conquering their land, and going to the source to slay them and
// cleanse the land. However, we then become corrupted and become the new demon emperor. Use hints like a battered version of our flag at the final boss' castle, etc."
//
// What is told, and where:
//   the prologue      before every new run (user, 27 Dec: "I'm not seeing the intro scene when starting a new run?"; until v0.9.170 only before a save's first one and after each it had won); once a run is won the throne is taken again, by the last one who marched under our flag
//   the march         a line on every stage-clear page (CHRONICLE), brighter at first, uneasier the deeper it goes; our flag stands on every fight won on the map
//   the hints         our own flag wears out on the way (wear), until it looks like the ones at the emperor's castle: broken standards of ours before its wall and on its towers
//                     (js/scenery_castle.js); the emperor knows the flag (js/voice.js: their `hurt` lines)
//   the dark          User, 27 Dec: "Essentially, the dark energy of the hells corrupts the player and turns them into the demon emperor they had just slain over time"; and: "Power within your grasp and the energy of the hells corrupts the player". It pours out of the throne in the prologue; it leaves
//                     the slain emperor on the field and creeps into our camp (js/finalboss.js); and on the throne it goes into us, year after year (seep)
//   the ending        after the last form has fallen: the land is clean; the throne is empty, the crown still warm; we sit down to keep watch, and in a hundred years we are what we came to slay: the picture the prologue began with
// Whoever the run's final boss is (js/finalboss.js) IS the Demon Emperor or Empress of that run; every one of them came here to slay the last.
//
//   G.Story.prologue(next)  the scene (the run's final boss, a black shape before the throne; then our flag), or null if nothing can be shown      G.Story.ending(next)  a page: draw(c, t), .done
//   G.Story.wear(stage)     0..4, how battered our flag is (G.CampFlag's last argument)     G.Story.line(stage)  the stage-clear page's line
//   G.Story.won()           the run is won: counted for the save, once a run
G.Story = (() => {
  const RN = G.Run, { Pix, C, mix, ramp, dith, hash, noise } = G.Pix, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); }, PI = Math.PI;

  // ---------- what a save remembers: { seen: how many wins the prologue has told of (-1: none yet), wins } ----------
  const KEY = 'roguewar_story', keyOf = (k = RN.slot) => KEY + (k > 1 ? '_' + k : ''), MEM = {};
  const read = () => { let r = null; try { r = JSON.parse(localStorage.getItem(keyOf())); } catch (e) { /* for this visit only */ } return Object.assign({ seen: -1, wins: 0 }, r || MEM[keyOf()] || {}); };
  const write = (d) => { MEM[keyOf()] = d; try { localStorage.setItem(keyOf(), JSON.stringify(d)); } catch (e) { /* for this visit only */ } };
  const won = () => { const s = RN.s; if (!s || s.crowned) return; s.crowned = true; const d = read(); d.wins++; write(d); try { RN.save(); } catch (e) { /* no room: the run goes on */ } };

  // ---------- the march ----------
  const wear = (st = RN.s && RN.s.started ? RN.s.stage : 0) => [0, 0, 0, 1, 1, 1, 2, 3, 3][clamp(st | 0, 0, 8)];
  const CHRONICLE = [
    'Our flag flies over the forest. The birds are singing again.',
    'The ice is ours. The snow falls white now, not black.',
    "The Emperor's last lands under the sun are ours. The rest lie below.",
    'The caves are ours. An old flag hung down here. It looked a lot like ours.',
    'The water runs clear again. Nobody saw where the dark in it went.',
    'The deep is ours. The flag got a little burnt. Nobody minded.',
    'We crossed the Styx. The dead on the far bank saluted you. Odd.',
    'One march left. The demons bow when you pass now. It feels right.',
  ];
  const line = (st) => CHRONICLE[st] || '';
  const lord = () => { const f = G.FinalBoss && G.FinalBoss.current ? G.FinalBoss.current() : null; return (f && f.lord) || 'Emperor'; };

  // ---------- the throne room ----------
  const STONE = ramp('#090406', '#140a0d', '#211115', '#321a1f', '#48272b', '#633a38'), SKY = ramp('#1c0508', '#4a0c0a', '#8c1e0c', '#d04a12', '#f58a26', '#ffc45e', '#fff0b8'), IRON = ramp('#070305', '#10070a', '#1b0d11', '#2a161a', '#3e2326', '#553234'), STEEL = ramp('#1c1c26', '#3c3e4c', '#666a7c', '#9a9fb0', '#d4d8e2'), BLUE = ramp('#0e1648', '#1c34a0', '#2a52d8', '#4a78f8'), HEM = '#f0cc70';
  const canv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
  const floorY = (H) => Math.round(H * 0.62), STEPS = [[62, 8], [77, 9], [93, 10], [111, 11], [131, 12], [153, 13]];
  // light from behind: the edges of a dark thing glow where nothing stands between them and the window
  const backlit = (p, a, b, k = 1) => { const { w, h, d } = p, E = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!d[i]) continue; const u = y < 1 || !d[i - w], l = x < 1 || !d[i - 1], r = x >= w - 1 || !d[i + 1]; if (u && hash(x, y, 3) < k) E.push(i, C(b)); else if ((l || r) && hash(x, y, 4) < 0.86 * k) E.push(i, C(a)); } for (let i = 0; i < E.length; i += 2) d[E[i]] = E[i + 1]; };

  // a banner of ours hung from its rod: the cloth in folds, a gold hem, the two swords
  function hang(w, h, k, seed) { const p = new Pix(w, h), q = new Pix(w, h); G.flagSwords(q, w / 2, h * 0.36, Math.round(w * 0.3));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x + 0.5) / w, tail = h - (1 - Math.abs(u - 0.5) * 2) * w * 0.34; if (y > tail) continue; const f = 0.5 + 0.34 * Math.sin(u * 13 + y * 0.018 + seed) + 0.1 * Math.sin(u * 31 + seed) - (y / h) * 0.12; const hem = x < 2 || x >= w - 2 || y > tail - 3; p.d[y * w + x] = q.get(x, y) || (hem ? C(f > 0.5 ? HEM : '#b8842c') : dith(BLUE, f, x, y, 1.4)); }
    G.wornCloth(p, k, seed, 'y'); const o = new Pix(w + 8, h + 7); o.blit(p, 4, 5); o.outline('#0c0508'); o.rect(0, 2, w + 8, 3, '#4a2c20'); o.rect(0, 2, w + 8, 1, '#8a5a38'); for (const x of [0, w + 5]) o.rect(x, 1, 3, 5, '#c08a3a'); return o; }

  function* paintHall(W, H, bare) {
    const p = new Pix(W, H), cx = W >> 1, gy = floorY(H), nz = noise(41), n2 = noise(97), top = 12, spr = Math.round(gy * 0.42), bot = gy - 5, HW = 86, half = (y) => (y >= spr ? HW : HW * (1 - Math.pow((spr - y) / (spr - top), 1.75)));
    // the wall in courses, dark, warmer toward the window
    for (let y = 0; y < gy; y++) { const row = (y / 15) | 0; for (let x = 0; x < W; x++) { const X = x + (row & 1 ? 17 : 0), dx = Math.abs(x - cx) - HW, li = Math.max(0, 1 - dx / 210) * (0.6 + 0.4 * y / gy), joint = y % 15 < 1 || X % 34 < 1; let v = 0.12 + li * 0.32 + (nz(x * 0.05, y * 0.08) - 0.5) * 0.2 + (hash((X / 34) | 0, row, 5) - 0.5) * 0.12; if (joint) v -= 0.14; else if (y % 15 === 1) v += 0.06; p.d[y * W + x] = dith(STONE, v, x, y, 1.5); } }
    yield;
    // the window: a burning sky behind black spires
    for (let y = top; y < bot; y++) { const hw = half(y); for (let x = Math.floor(cx - hw - 7); x <= cx + hw + 7; x++) { const a = Math.abs(x + 0.5 - cx), e = a - hw; if (e > 7) continue; if (e > 0) { p.set(x, y, STONE[e < 1.2 ? 5 : e < 3 ? 4 : e < 5 ? 2 : 1]); continue; }
        const k = (y - top) / (bot - top), v = 0.1 + Math.pow(k, 1.25) * 0.74 + (n2(x * 0.03, y * 0.12) - 0.5) * 0.36 - a / HW * 0.12; let c = dith(SKY, v, x, y, 1.8); const sp = bot - 12 - Math.pow(n2(((x / 7) | 0) * 0.9, 3), 2.4) * 74 * (1 - Math.abs(((x % 7) + 7) % 7 - 3) * 0.12) - (1 - a / HW) * 6; if (y > sp) c = mix('#2a0808', '#6a140c', clamp((y - sp) / 60)); p.set(x, y, c); } }
    for (const mx of [-43, 0, 43]) for (let y = top; y < bot; y++) if (Math.abs(mx) < half(y) - 1) for (let i = -1; i <= 1; i++) p.set(cx + mx + i, y, i < 0 ? '#5a1c10' : '#120609');
    for (const my of [spr, Math.round((spr + bot) / 2)]) for (let x = -HW; x < HW; x++) if (Math.abs(x) < half(my)) { p.set(cx + x, my, '#4a160e'); p.set(cx + x, my + 1, '#120609'); }
    yield;
    // the floor: great slabs running to the throne, the window's light lying on them
    for (let y = gy; y < H; y++) { const z = (y - gy + 14) / 26, rowk = Math.log(z + 0.4) * 5.2, rj = Math.abs(rowk - Math.round(rowk)) < 0.05 / z; for (let x = 0; x < W; x++) { const u = (x - cx) / (0.55 + z * 0.4), a = Math.abs(x - cx), li = Math.exp(-Math.pow(a / (90 + (y - gy) * 0.8), 2)), j = Math.abs(((u / 46) % 1 + 1) % 1 - 0.5) > 0.487; let v = 0.13 + li * 0.42 * (1 - (y - gy) / (H - gy) * 0.45) + (nz(u * 0.04, rowk * 3) - 0.5) * 0.18; if (rj || j) v -= 0.15; p.d[y * W + x] = dith(STONE, v, x, y, 1.5); } }
    // the dais
    { let y = gy + 4; const RUG = ramp('#1a0508', '#3a0a10', '#64141a', '#8a2424'); for (const [w, h] of STEPS) { for (let j = 0; j < h; j++) for (let x = -w; x < w; x++) { const tread = j < 3, a = Math.abs(x) / w; let v = tread ? 0.86 - a * 0.42 : 0.4 - a * 0.22 - j * 0.02; v += (hash((x / 3) | 0, y + j, 2) - 0.5) * 0.08; const rug = Math.abs(x) < 25 + (y - gy) * 0.1; p.set(cx + x, y + j, rug ? (Math.abs(x) > 22 + (y - gy) * 0.1 ? '#8a6428' : dith(RUG, tread ? 0.9 : 0.42 - j * 0.02, x, y + j)) : dith(STONE, v, x, y + j)); } for (const s of [-1, 1]) p.rect(cx + (s < 0 ? -w - 1 : w), y, 1, h, '#090406'); y += h; } p.rect(cx - 153, y, 306, 1, '#090406'); }
    yield;
    // pillars, lit on the side of the window
    const cols = []; for (let o = 128; o < W / 2 + 30; o += 92) cols.push(o);
    for (const o of cols) for (const s of [-1, 1]) { const x0 = cx + s * o, near = Math.max(0.12, 1 - (o - 128) / 300), ft = gy + 10; for (let y = 0; y < ft; y++) { const cap = y < 26 || y > ft - 13, hw = (cap ? 21 : 15) - (y > 22 && y < 26 ? (y - 22) : 0); for (let i = -hw; i < hw; i++) { const u = (i * -s + hw) / (2 * hw); let v = 0.06 + Math.pow(u, 2.2) * 0.6 * near + (nz(i * 0.3 + o, y * 0.06) - 0.5) * 0.14; if (!cap && ((i + 40) % 8) < 1) v -= 0.12; if (cap && (y === ft - 12 || y === 25)) v += 0.12; let c = dith(STONE, v, x0 + i, y, 1.4); if (u > 1 - 2.2 / (2 * hw)) c = C(near > 0.7 ? '#e07a2e' : near > 0.4 ? '#8a3a1a' : '#4a2018'); p.set(x0 + i, y, c); } p.set(x0 - hw - 1, y, '#070305'); p.set(x0 + hw, y, '#070305'); } }
    yield;
    // the throne: black iron against the fire, its back a crown of spikes
    if (!bare) { const q = new Pix(130, 190), X = 65, Y = 186, L = (pts, c) => q.poly(pts.map(([a, b]) => [X + a, Y - b]), c), sh = (R, k) => (x, y) => dith(R, k + (nz(x * 0.2, y * 0.2) - 0.5) * 0.3 - Math.abs(x - X) * 0.004, x, y);
      for (const [a, b, w] of [[-27, 142, 6], [27, 142, 6], [-15, 160, 6], [15, 160, 6], [0, 182, 8]]) L([[a - w, 108], [a * 1.06, b], [a + w, 108]], sh(IRON, 0.4));
      L([[-30, 0], [-32, 96], [-27, 122], [0, 132], [27, 122], [32, 96], [30, 0]], sh(IRON, 0.32)); L([[-21, 40], [-22, 92], [-17, 110], [0, 117], [17, 110], [22, 92], [21, 40]], sh(ramp('#0a0305', '#1e070a', '#3a0d10', '#521418'), 0.5));
      for (const s of [-1, 1]) { L([[s * 28, 0], [s * 28, 44], [s * 46, 44], [s * 44, 0]], sh(IRON, 0.5)); L([[s * 26, 42], [s * 26, 50], [s * 49, 50], [s * 49, 42]], sh(IRON, 0.75)); q.ell(X + s * 40, Y - 34, 5, 5, C('#6a4a40')); q.rect(X + s * 40 - 3, Y - 31, 7, 4, '#6a4a40'); for (const e of [-2, 2]) q.rect(X + s * 40 + e - 1, Y - 35, 2, 2, '#0a0305'); }
      L([[-30, 0], [-30, 38], [30, 38], [30, 0]], sh(IRON, 0.46)); L([[-30, 34], [-30, 40], [30, 40], [30, 34]], sh(IRON, 0.8)); backlit(q, '#8a3014', '#ff9a3a', 0.9); p.blit(q, cx - X, gy + 6 - Y); }
    yield;
    const at = []; for (let i = 0; i + 1 <= cols.length; i++) for (const s of [-1, 1]) at.push([cx + s * (cols[i] + 46), s, i]);
    return { cv: p.canvas(), W, H, cx, gy, cols, at, bare: !!bare };
  }

  // THE ONE ON THE THRONE, seen against the window: iron, a horned crown, a cloak that runs down the steps. cloak: its colours. The same picture for whoever sits there
  function sitter(R, hem) { const p = new Pix(150, 200), X = 75, Y = 140, L = (pts, c) => p.poly(pts.map(([a, b]) => [X + a, Y - b]), c), nz = noise(12), S = (k) => (x, y) => dith(IRON, k + (nz(x * 0.25, y * 0.25) - 0.5) * 0.34, x, y), F = (k) => (x, y) => dith(R, k + 0.3 * Math.sin((x - X) * 0.55 + y * 0.04) + (nz(x * 0.2, y * 0.1) - 0.5) * 0.2, x, y);
    // the cloak: behind him, over one arm of the throne, down the steps
    L([[-27, 70], [-34, 30], [-40, 6], [-24, -2], [-30, -30], [-14, -52], [6, -56], [20, -40], [26, -6], [38, 2], [34, 34], [26, 70]], F(0.42)); for (let i = 0; i < 60; i++) { const u = i / 59, x = X - 30 + u * 50, y = Y + 30 + Math.sin(u * PI) * 24 + u * 8; p.set(x, y, hem); p.set(x, y + 1, mix(hem, '#1a0a08', 0.4)); }
    // legs, wide apart; boots on the step
    for (const s of [-1, 1]) { L([[s * 6, 40], [s * 21, 36], [s * 23, 26], [s * 7, 26]], S(0.62)); L([[s * 10, 32], [s * 23, 32], [s * 21, 2], [s * 12, 2]], S(0.44)); L([[s * 9, 6], [s * 23, 6], [s * 25, -2], [s * 9, -2]], S(0.6)); p.ell(X + s * 16.5, Y - 31, 6, 5, S(0.85)); L([[s * 14, 34], [s * 17, 43], [s * 20, 34]], S(0.8)); }
    // trunk and belt
    L([[-19, 72], [-14, 36], [14, 36], [19, 72], [8, 78], [-8, 78]], S(0.4)); L([[-14, 42], [-14, 37], [14, 37], [14, 42]], S(0.8)); p.rect(X - 3, Y - 43, 7, 7, hem); p.rect(X - 1, Y - 41, 3, 3, IRON[1]); for (let i = 0; i < 4; i++) p.line(X - 12 + i, Y - 66 + i * 6, X, Y - 62 + i * 6, IRON[4]), p.line(X + 12 - i, Y - 66 + i * 6, X, Y - 62 + i * 6, IRON[3]);
    // arms on the rests, the right hand round the grip of a sword set on its point
    for (const s of [-1, 1]) { L([[s * 19, 72], [s * 30, 68], [s * 37, 50], [s * 28, 47]], S(0.52)); L([[s * 27, 54], [s * 38, 56], [s * 42, 46], [s * 30, 43]], S(0.66)); p.ell(X + s * 41, Y - 47, 5, 4.5, S(0.8)); }
    { const x = X - 46; p.rect(x - 2, Y - 46, 5, 50, STEEL[1]); p.rect(x - 2, Y - 46, 2, 50, STEEL[3]); p.rect(x, Y - 46, 1, 50, STEEL[0]); p.set(x, Y + 4, STEEL[2]); p.set(x - 1, Y + 4, STEEL[2]); p.rect(x - 9, Y - 49, 19, 3, HEM); p.rect(x - 9, Y - 47, 19, 1, '#8a5a18'); p.rect(x - 1, Y - 60, 3, 11, '#4a2a1c'); p.ell(x + 0.5, Y - 62, 2.6, 2.6, C(HEM)); p.ell(x + 2, Y - 54, 5, 4, S(0.85)); }
    // shoulders with spikes, the collar of the cloak
    for (const s of [-1, 1]) { for (const [a, b, h] of [[17, 76, 90], [24, 73, 88], [30, 67, 80]]) L([[s * (a - 3), b - 3], [s * (a + 4), h], [s * (a + 3), b - 4]], S(0.7)); L([[s * 8, 78], [s * 22, 80], [s * 34, 70], [s * 33, 60], [s * 18, 64], [s * 8, 68]], S(0.62)); L([[s * 10, 71], [s * 31, 64], [s * 30, 61], [s * 11, 67]], S(0.95)); }
    // the head: a closed helm; the crown and its horns
    L([[-9, 76], [-10, 92], [-7, 102], [7, 102], [10, 92], [9, 76], [4, 71], [-4, 71]], S(0.42)); L([[-1, 74], [-1.6, 90], [1.6, 90], [1, 74]], S(0.95)); p.rect(X - 7, Y - 92, 6, 3, '#060203'); p.rect(X + 2, Y - 92, 6, 3, '#060203');
    for (const s of [-1, 1]) { let px = s * 8, py = 98; for (let i = 0; i <= 16; i++) { const u = i / 16, x = s * (8 + Math.sin(u * 2.1) * 17), y = 97 + u * 27, r = 3.6 * (1 - u * 0.82); p.ell(X + x, Y - y, r, r, (a, b) => dith(ramp('#120809', '#2a1a16', '#54382c', '#8a6448'), 0.62 - u * 0.2 - (a - X - x) * 0.05 * s + ((i % 3) < 1 ? -0.18 : 0), a, b)); px = x; py = y; } }
    crown(p, X, Y - 98);
    backlit(p, '#a03c16', '#ffa848', 0.8); return { cv: p.canvas(), ax: X, ay: Y, eyes: [[-4.5, 91], [4.5, 91]] }; }

  // US, from behind: a steel helm, the blue cloak with the swords on it. step 0..3: a stride of two feet
  function walker(step) { const p = new Pix(54, 76), X = 27, Y = 72, up = step & 1 ? 1 : 0, sw = [0, 1, 0, -1][step], L = (pts, c) => p.poly(pts.map(([a, b]) => [X + a, Y - b - up]), c), nz = noise(5);
    for (const s of [-1, 1]) { const f = (step === 0 && s < 0) || (step === 2 && s > 0) ? 3 : 0; p.rect(X + s * 6 - 3, Y - 8 - f, 7, 7, IRON[3]); p.rect(X + s * 6 - 4, Y - 2 - f, 9, 3, IRON[1]); }
    L([[-13, 52], [-16, 28], [-20 + sw, 5], [-8 + sw, 2], [4 + sw, 4], [19 + sw, 5], [16, 28], [13, 52]], (x, y) => dith(BLUE, 0.52 + 0.32 * Math.sin((x - X - sw * (y - Y + 60) * 0.02) * 0.62) + (nz(x * 0.2, y * 0.1) - 0.5) * 0.24 - (y - Y + 50) * 0.004, x, y)); for (let x = -19; x <= 18; x++) { p.set(X + x + sw, Y - 5 - up + (Math.abs(x) < 9 ? 2 : 0), HEM); p.set(X + x + sw, Y - 6 - up + (Math.abs(x) < 9 ? 2 : 0), '#b8842c'); }
    G.flagSwords(p, X, Y - 31 - up, 8); for (const s of [-1, 1]) { p.ball(X + s * 12, Y - 51 - up, 7.5, 6, STEEL); L([[s * 6, 49], [s * 18, 46], [s * 17, 44], [s * 7, 47]], STEEL[1]); } p.ball(X, Y - 60 - up, 7, 8, STEEL); p.rect(X - 1, Y - 68 - up, 2, 14, STEEL[4]); p.rect(X - 6, Y - 54 - up, 13, 2, STEEL[1]); L([[-1, 68], [-2, 74], [3, 73], [4, 62], [1, 60]], '#c83a2a');
    p.outline('#0a0508'); return { cv: p.canvas(), ax: X, ay: Y }; }
  // THE CROWN: one for every emperor there ever was, so the bosses wear it too (js/eight/bosses.js crownOn: the same dents). Seen from the front, its band's foot in the middle at (X, Y): the point left of the middle one snapped
  // off, the outer right one bent outward, a stone gone, the gold gone dull in patches
  const GOLD = ramp('#4a260a', '#8a5616', '#c08a2e', '#e8b84a', '#ffe08a', '#fff0b0'), dull = (x, y) => (hash(x >> 1, y >> 1, 23) > 0.78 ? -0.3 : 0) + (hash(x, y, 5) - 0.5) * 0.06;
  function crown(p, X, Y) { const L = (pts, k) => p.poly(pts.map(([a, b]) => [X + a, Y - b]), (x, y) => dith(GOLD, k(x - X) + dull(x, y), x, y)); L([[-7.4, 5], [-7, 10], [-5, 8.6], [-3.6, 10.4], [-2.2, 5]], () => 0.5); for (const [a, b, h, w] of [[-9, -9.6, 13, 2.6], [0, 0, 20, 3], [4.6, 4.9, 14.6, 2.6]]) L([[a - w, 5], [b, h], [a + w, 5]], (x) => (x < a ? 0.86 : 0.42)); L([[6.6, 5], [10.4, 10], [15, 11.4], [11.4, 7.4], [11.2, 4]], (x) => (x < 10 ? 0.8 : 0.45)); L([[-11, 0], [-11, 6], [2, 5.4], [5, 4.4], [8, 5.6], [11, 6], [11, 0]], (x) => 0.74 - Math.abs(x + 3) * 0.035); p.line(X + 3, Y - 4, X + 6, Y - 1, GOLD[0]); p.line(X - 9, Y - 5, X - 7, Y - 3, GOLD[1]); p.rect(X - 7, Y - 4, 2, 2, '#2a1006'); for (const a of [-1, 6]) { p.rect(X + a, Y - 4, 2, 2, '#a01414'); p.set(X + a, Y - 4, '#ff5a4a'); } }
  // ...and by itself, on the seat
  function crownArt() { const p = new Pix(32, 25); crown(p, 14, 23); p.outline('#120608'); return p.canvas(); }

  let HALL = null, FIG = null; if (G.Mem) G.Mem.add(() => { HALL = null; FIG = null; });
  const size = () => [Math.ceil(G.W), Math.ceil(G.H)];
  const b4s = () => [1, 2, 3, 4, 5, 6].map((i) => hang(38, 118, 4, i * 3 + 1).canvas());
  // WHO WAITS AT THE END OF THIS RUN (user, 27 Dec: "The intro scene should also not show an evil knight, but rather the dark silhouette of that runs final boss, with glowing red eyes that the darkness is pouring out of"): his own picture
  // from the battlefield (js/eight/), seen from the front, all black against the burning window, only its rim lit; he breathes as he does there. His eyes are the very pixels they are painted with there, turned to embers, so they are as many, as
  // slanted and as far apart as his own and go along with his head (user, 27 Dec: "Make it so the red eyes match up exactly with the characters, which means the dragon should have 3 pairs of eyes. They can also be slanted and even with the unit's
  // eyes"). EYES: c the colours they are painted in (dark, bright, the light in them), at: where about his face to look for them (left, top, right, bottom; none: all over him), of 'in' standing frames the ones to show, one after the other (none
  // with his eyes shut; the mother of dragons: there and back through the ones in which all three heads look at us)
  const EYES = { miasmar: { c: ['#8fb82a', '#c8f04a', '#f4ffc0'], at: [-10, -4, 9, 4], n: 24, f: [0, 2, 4, 6, 8, 10, 12, 15, 16, 18, 20, 22] }, vharzul: { c: ['', '#f0701a', '#ffe28a'], at: [-9, -6, 9, 0.4], n: 32, f: [0, 3, 5, 8, 11, 13, 16, 20, 21, 24, 27, 29] }, chainqueen: { c: ['', '#ff7a18', '#ffc83a'], at: [-6, -4, 6, 2], n: 32, f: [0, 3, 5, 8, 11, 13, 16, 20, 21, 24, 27, 29] },
    omvara: { c: ['#cc8d26 #93ba30 #8a9694 #93a09b', '#ffb030 #8ccaff #b8e83c #ccd4d0', '#fffdf0'], near: '#fffdf0 #93a09b', n: 32, f: [20, 21, 22, 23, 24, 27, 28, 27, 24, 23, 22, 21], say: 3.6 } };
  const boss = () => { try { const f = G.Run.finalBoss(), k = f && G.UNITS[f.unit || f.id].sprite; return k && EYES[k] && G.Eight && G.Eight.has(k) ? k : null; } catch (e) { return null; } };
  function shade(key, ii) { const E = EYES[key], f = G.Eight.frame(key, 1, 's', { idle: 1, in: E.n, ii }), W = f.c.width + 2, H = f.c.height + 2, [cv, g] = G.Art.canvas(W, H); g.drawImage(f.c, 1, 1); const im = g.getImageData(0, 0, W, H), D = im.data, on = new Uint8Array(W * H); for (let i = 0; i < on.length; i++) on[i] = D[i * 4 + 3] > 60 ? 1 : 0;
    const F = f.face || { x: f.ax, y: f.ay - 60 }, [ev, eg] = G.Art.canvas(W, H), eyes = []; { const kind = new Map(); E.c.forEach((l, k) => l.split(' ').forEach((h) => h && kind.set(parseInt(h.slice(1), 16), k))); const near = (E.near || '').split(' ').map((h) => parseInt(h.slice(1), 16)), of = (x, y) => { const i = (y * W + x) * 4; return D[i + 3] ? (D[i] << 16) | (D[i + 1] << 8) | D[i + 2] : -1; }, P = [];
      const [x0, y0, x1, y1] = E.at ? [F.x + 1 + E.at[0], F.y + 1 + E.at[1], F.x + 1 + E.at[2], F.y + 1 + E.at[3]].map((v, i) => (i < 2 ? Math.max(1, Math.ceil(v)) : Math.floor(v))) : [1, 1, W - 2, H - 2]; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const h = of(x, y); if (kind.has(h) && !near.includes(h)) P.push([x, y, kind.get(h)]); }
      if (E.near) for (const [x, y] of P.slice()) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const h = of(x + a, y + b); if (near.includes(h) && !P.some((q) => q[0] === x + a && q[1] === y + b)) P.push([x + a, y + b, kind.get(h)]); } // (colours that are elsewhere on it too: only beside an eye)
      const B = []; if (E.at) { const X = P.map((q) => q[0]), m = (Math.min(...X) + Math.max(...X)) / 2; for (const b of [P.filter((q) => q[0] < m), P.filter((q) => q[0] >= m)]) if (b.length) B.push(b); } else for (const p of P) { const hit = B.filter((b) => b.some((q) => Math.abs(q[0] - p[0]) <= 1 && Math.abs(q[1] - p[1]) <= 1)), m = [p].concat(...hit); for (const h of hit) B.splice(B.indexOf(h), 1); B.push(m); }
      eg.fillStyle = '#0a0204'; for (const [x, y] of P) eg.fillRect(x - 1, y, 3, 1), eg.fillRect(x, y - 1, 1, 3); for (const [x, y] of P) if (!on[(y - 1) * W + x] || !on[y * W + x - 1] || !on[y * W + x + 1]) eg.clearRect(x - 1, y - 1, 3, 3); /* (a dark socket round each: it keeps its shape in its own glow) */
      for (const [x, y, k] of P) { eg.fillStyle = ['#d81c0c', '#ff3416', '#ffd2ac'][k]; eg.fillRect(x, y, 1, 1); } for (const b of B) { const X = b.map((q) => q[0]), Y = b.map((q) => q[1]); eyes.push([(Math.min(...X) + Math.max(...X) + 1) / 2, (Math.min(...Y) + Math.max(...Y) + 1) / 2, Math.max(...X) - Math.min(...X) + 1]); } eyes.sort((a, b) => a[0] - b[0]); }
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : on[y * W + x]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (!at(x, y)) { D[i + 3] = 0; continue; } const l = (D[i] * 0.3 + D[i + 1] * 0.59 + D[i + 2] * 0.11) / 255, e = !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1), e2 = !e && (!at(x - 2, y) || !at(x + 2, y) || !at(x, y - 2)), up = 1 - y / H, C3 = e ? [70 + 150 * up, 22 + 70 * up, 14 + 14 * up] : e2 ? [22 + 44 * up, 8 + 12 * up, 8] : [8 + l * 15, 3 + l * 6, 7 + l * 9]; D[i] = C3[0]; D[i + 1] = C3[1]; D[i + 2] = C3[2]; D[i + 3] = 255; }
    g.putImageData(im, 0, 0); return { cv, ev, ax: f.ax + 1, ay: f.ay + 1, h: f.ay, eyes }; }
  const shades = (key) => [...new Set(EYES[key].f)].map((ii) => ['shade ' + key + ii, () => shade(key, ii)]);
  // he stands before the throne, as tall as the window; lit: his eyes (0..1). Returns where they are: [x, y, how wide], from the left
  function loom(c, h, key, t, lit) { const E = EYES[key], S = FIG['shade ' + key + E.f[Math.floor(t * E.f.length / (E.say || 4)) % E.f.length]], fy = Math.min(h.gy + 60, G.H - BARS[1] - 6), k = Math.max(1, Math.round((fy - BARS[0] - 8) / FIG['shade ' + key + E.f[0]].h * 4) / 4), X = Math.round(h.cx - S.ax * k), Y = Math.round(fy - S.ay * k);
    { const w = Math.min(S.cv.width * k * 0.42, 120), g = c.createRadialGradient(h.cx, fy, 2, h.cx, fy, w); g.addColorStop(0, 'rgba(0,0,0,0.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(0, fy * 0.8); c.scale(1, 0.2); c.fillStyle = g; c.fillRect(h.cx - w, fy - w, w * 2, w * 2); c.restore(); }
    c.drawImage(S.cv, X, Y, S.cv.width * k, S.cv.height * k); const L = S.eyes.map(([a, b, w]) => [X + a * k, Y + b * k, w * k]);
    if (lit > 0) { c.globalAlpha = lit; for (const [x, y, w] of L) glow(c, x, y, w * 0.8 + (4.4 + Math.sin(t * 3) * 0.7) * Math.min(k, 2.4), '255,24,10', 0.42); c.globalAlpha = 1; } L.top = () => { if (lit <= 0) return; c.globalAlpha = lit; c.drawImage(S.ev, X, Y, S.ev.width * k, S.ev.height * k); c.globalAlpha = 1; }; return L; } // (.top: the eyes themselves, over the dark that comes out of them)
  // the dark that pours out of his eyes, to both sides and down over the land
  const pour = (c, h, t, E, k) => { if (k <= 0) return; const n = E.length; E.forEach(([x, y, w = 5], i) => { const s = i < n / 2 ? -1 : 1, m = 2 / n; seep(c, t + i * 3.7, [x, y, w * 0.3, 1], [h.cx + s * (G.W / 2 + 24), h.gy + 46], k, { n: 30 * m, s: 0.13, big: 1.25 }); seep(c, t + 9 + i * 2.3, [x, y, w * 0.3, 1], [h.cx + s * G.W * 0.24, G.H - BARS[1] + 6], k, { n: 16 * m, s: 0.15, big: 1.1 }); }); }; // (as much of it however many eyes)
  const jobs = (bare) => { const [W, H] = size(); if (HALL && (HALL.bare !== !!bare || ((HALL.W !== W || HALL.H !== H) && !HALL.it))) HALL = null; if (!HALL) HALL = { W, H, bare: !!bare, it: paintHall(W, H, bare) }; return HALL; }; // (bare: without the throne, whose spikes would stand out behind whoever waits there)
  const paint = (ms, boss) => { const t0 = performance.now(); let h = jobs(boss); while (h.it && performance.now() - t0 < ms) { const r = h.it.next(); if (r.done) HALL = h = r.value; } if (h.it) return null; if (!FIG) FIG = {}; const F = FIG, L = boss ? [['b4', b4s], ...shades(boss)] : [['old', () => { const OLD = BLUE.map((v) => mix(v, '#26101a', 0.62)); return sitter(OLD, mix(HEM, '#26101a', 0.55)); }], ['us', () => sitter(BLUE, C(HEM))], ['walk', () => [0, 1, 2, 3].map(walker)], ['crown', crownArt], ['b4', b4s]];
    for (const [k, f] of L) if (!F[k]) { if (performance.now() - t0 > ms) return null; F[k] = f(); } return h; };

  // ---------- the room, alive ----------
  const flame = (c, x, y, s, t, k) => { for (let i = 0; i < 9 * s; i++) { const u = i / (9 * s), w = (1 - u) * 5.2 * s * (0.75 + 0.25 * Math.sin(t * 11 + i + k)), dx = Math.sin(t * 7 + i * 0.7 + k) * u * 3 * s; c.fillStyle = u < 0.3 ? '#fff0b0' : u < 0.55 ? '#ffb040' : u < 0.8 ? '#f06a18' : '#a02a0c'; c.fillRect(Math.round(x + dx - w / 2), Math.round(y - i), Math.max(1, Math.round(w)), 1); } };
  const glow = (c, x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  function room(c, t, h) { c.drawImage(h.cv, 0, 0); const { cx, gy } = h, fl = 0.85 + 0.1 * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 7.1); glow(c, cx, gy - 60, 190, '255,110,30', 0.16 * fl);
    h.at.forEach(([x, s, i], k) => { const b = FIG.b4[k % FIG.b4.length], a = Math.round(Math.sin(t * 0.8 + k) * 1); c.globalAlpha = 1 - Math.min(0.45, i * 0.2); for (let y = 0; y < b.height; y += 4) c.drawImage(b, 0, y, b.width, 4, Math.round(x - b.width / 2 + a * y / b.height * Math.sin(t * 1.1 + y * 0.03 + k)), 34 + y, b.width, 4); c.globalAlpha = 1; });
    for (const s of [-1, 1]) { const x = cx + s * 176, y = gy + 46; c.fillStyle = '#0a0406'; c.fillRect(x - 9, y - 26, 18, 5); c.fillRect(x - 7, y - 21, 14, 2); c.fillRect(x - 2, y - 19, 4, 17); c.fillRect(x - 8, y - 2, 16, 3); c.fillStyle = '#5a2c1c'; c.fillRect(x - 9, y - 26, 18, 1); glow(c, x, y - 32, 60, '255,120,40', 0.34 * fl); flame(c, x, y - 26, 1.9, t, s * 2); }
    for (let i = 0; i < 22; i++) { const u = (t * (0.05 + hash(i, 1) * 0.06) + hash(i, 2)) % 1, x = cx + (hash(i, 3) - 0.5) * 360 + Math.sin(t + i) * 8, y = gy + 40 - u * (gy + 20); c.fillStyle = u < 0.5 ? '#ffb040' : '#c04a14'; c.globalAlpha = (1 - u) * 0.8; c.fillRect(Math.round(x), Math.round(y), 1 + (i % 3 === 0 ? 1 : 0), 1); } c.globalAlpha = 1; }
  const seated = (c, h, q, t, lit, a = 1) => { c.globalAlpha = a; c.drawImage(q.cv, h.cx - q.ax, h.gy + 4 - q.ay); if (lit > 0) for (const [ex, ey] of q.eyes) { const x = Math.round(h.cx + ex), y = Math.round(h.gy + 4 - ey); c.globalAlpha = a * lit; glow(c, x, y, 13 + Math.sin(t * 3) * 1.5, '255,50,20', 0.7); c.fillStyle = '#ff3a14'; c.fillRect(x - 3, y - 1, 6, 2); c.fillStyle = '#ffd08a'; c.fillRect(x - 1, y - 1, 2, 1); } c.globalAlpha = 1; };
  // THE DARK OF THE HELLS: wisps that come off A ([x, y, how wide, how high]) and are drawn into B ([x, y]). k 0..1: how much of it; o: { n, s: how fast, big }. Each wisp is a head and the tail it drags along
  const DARK = ['#c878ff', '#8a34cc', '#5c1c94', '#3a0e64', '#240842'];
  function seep(c, t, A, B, k, o = {}) { const n = Math.round((o.n || 34) * k), J = G.LOW ? 7 : 13, st = (G.LOW ? 0.02 : 0.0115) * clamp(190 / Math.hypot(B[0] - A[0], B[1] - A[1]), 0.42, 1), d = o.big || 1; /* (the longer the way, the closer the beads of its tail) */ for (let i = 0; i < n; i++) { const u0 = (t * (o.s || 0.16) * (0.75 + 0.5 * hash(i, 1)) + hash(i, 2)) % 1, x0 = A[0] + (hash(i, 3) - 0.5) * 2 * A[2], y0 = A[1] + (hash(i, 4) - 0.5) * 2 * A[3], sw = 10 + hash(i, 5) * 22, ph = hash(i, 6) * 6.28, up = 26 + hash(i, 7) * 46;
      for (let j = J - 1; j >= 0; j--) { const u = u0 - j * st; if (u <= 0) continue; const e = u * u * (1.6 - 0.6 * u), m = Math.sin(u * PI), x = x0 + (B[0] - x0) * e + Math.sin(u * 7 + ph) * sw * m, y = y0 + (B[1] - y0) * e - up * m * (1 - u) + Math.cos(u * 6 + ph) * 5 * m, f = j / J, w = Math.max(1, Math.round((j ? 6.6 * (1 - f) : 3) * (0.45 + 0.75 * m) * d)); c.globalAlpha = Math.min(1, u * 6) * (u > 0.94 ? (1 - u) / 0.06 : 1) * (j ? 0.9 - f * 0.45 : 0.95); c.fillStyle = DARK[j ? Math.min(4, 1 + Math.floor(f * 4.6)) : 0]; c.fillRect(Math.round(x - w / 2), Math.round(y - w / 2), w, w); } } c.globalAlpha = 1; }
  // the sky behind the throne goes from day to night and back while the years pass (slowly enough for anybody's eyes)
  const nights = (c, h, a) => { if (a <= 0) return; const { cx, gy } = h, top = 12, spr = Math.round(gy * 0.42); c.fillStyle = `rgba(14,4,34,${a})`; c.beginPath(); c.moveTo(cx - 86, gy - 5); c.lineTo(cx - 86, spr); c.quadraticCurveTo(cx - 70, top + 26, cx, top); c.quadraticCurveTo(cx + 70, top + 26, cx + 86, spr); c.lineTo(cx + 86, gy - 5); c.fill(); };
  const BARS = [20, 52], bars = (c, k = 1) => { c.fillStyle = '#050204'; c.fillRect(0, 0, G.W, Math.round(BARS[0] * k)); c.fillRect(0, G.H - Math.round(BARS[1] * k), G.W, Math.round(BARS[1] * k) + 1); };
  const say = (c, s, a, col = '#f4e6cc', side = 20) => { if (!s || a <= 0) return; c.globalAlpha = clamp(a); G.txt(c, s, G.W / 2, G.H - BARS[1] / 2 - 3, col, G.fitPx(c, s, G.W - side * 2, G.bodyPx('head', 16)), 'center', true); c.globalAlpha = 1; };
  const hint = (c, t) => { c.globalAlpha = 0.55 + 0.25 * Math.sin(t * 3); G.txt(c, 'Tap', G.W - 26, G.H - 11, '#a89a90', 10, 'center'); c.globalAlpha = 1; };

  // what lies at the foot of the broken standards before the emperor's castle (js/scenery_castle.js): a shield of ours, split; a helm and a sword
  const LEFT = new Map(); if (G.Mem) G.Mem.add(() => LEFT.clear());
  const relic = (k) => LEFT.get(k) || LEFT.set(k, (() => { const p = new Pix(19, 17), B = BLUE.map((v) => mix(v, '#26101a', 0.45)), S = STEEL.map((v) => mix(v, '#1a0c0c', 0.3));
    if (!k) { p.poly([[3, 3], [14, 1], [16, 9], [12, 14], [8, 15], [4, 11]], (x, y) => dith(B, 0.75 - y * 0.03, x, y)); p.line(4, 4, 14, 2, S[3]); p.line(6, 5, 11, 12, '#b8923a'); p.line(13, 4, 7, 11, '#b8923a'); for (const [x, y] of [[11, 2], [10, 4], [11, 5], [10, 7], [11, 8], [10, 10]]) p.rect(x, y, 1, 2, 0), p.set(x + 1, y, '#0c0608'); p.poly([[1, 12], [5, 11], [6, 16], [1, 16]], '#241418'); }
    else { p.ball(6, 11, 5, 4.4, S); p.rect(2, 11, 8, 1, S[0]); p.rect(6, 11, 2, 4, S[0]); p.line(3, 7, 9, 7, S[4]); p.line(12, 15, 17, 3, S[3]); p.line(13, 15, 18, 3, S[1]); p.line(12, 5, 18, 7, '#b8923a'); p.rect(16, 1, 2, 3, '#4a2a1c'); }
    p.outline('#0c0608'); return p.canvas(); })()).get(k);

  // ---------- a run of pictures: beats [{ s: line, d: seconds, draw(c, t, k (seconds into it), a (0..1)), go: when it opens, btn }] ----------
  function reel(beats, music) { let i = 0, at = null, last = -1; const R = { get i() { return i; }, get done() { return i >= beats.length; }, next() { if (i < beats.length - 1) { i++; at = null; } }, to(n) { i = Math.min(n, beats.length - 1); at = null; },
    draw(c, t) { if (at == null) { at = t; } const b = beats[i], k = t - at; if (last !== i) { last = i; if (b.go) b.go(); } if (b.d && k > b.d && i < beats.length - 1) { R.next(); return R.draw(c, t); }
      if (!b.btn || k < (b.btnAt || 0)) G.hit(0, 0, G.W, G.H, { click: () => { if (k > 0.25) R.next(); } }); b.draw(c, t, k, b.d ? clamp(k / b.d) : 1); if (!b.noBars) bars(c); if (b.s) say(c, b.s, Math.min(k / 0.5, b.d ? (b.d - k) / 0.35 : 1), b.col); if (b.btn && k >= (b.btnAt || 0)) b.btn(c, t, k); else if (k > 0.8) hint(c, t); } };
    return R; }
  const black = (c, a) => { if (a <= 0) return; c.fillStyle = `rgba(4,1,3,${clamp(a)})`; c.fillRect(0, 0, G.W, G.H); };

  // ---------- the prologue ----------
  function prologue(next) { const d = read(), n = d.wins, T = 5.2, gone = () => { if (over) return; over = true; const q = read(); q.seen = q.wins; write(q); next(); }; let over = false;
    const who = boss(), hall = (c, t, k, dark, lit = 1) => { const h = paint(10, who); if (!h) { black(c, 1); return; } room(c, t, h); if (who) { const E = loom(c, h, who, t, lit); pour(c, h, t, E, dark); E.top(); return; } if (!FIG.old && !paint(1e4)) return; seated(c, h, FIG.old, t, lit); pour(c, h, t, FIG.old.eyes.map(([a, b]) => [h.cx + a, h.gy + 4 - b]), dark); }, S = n ? [n > 1 ? 'Once more, the throne did not stay empty.' : 'The throne did not stay empty.', 'The dark of the hells got into the last hero who marched under our flag.', 'Raise it anyway. This time will be different.'] : ['The Demon Emperor rules every land from the forest to the Throne of Ash.', 'The dark of the hells pours out of those eyes, and the land rots under it.', 'Raise your flag. Take the land back, march on the throne, and end this.'];
    const flagUp = (c, t, k) => { G.ShopBack.vista(c, 0, t, 0.6); const f = ease((k - 0.3) / 1.6); G.greatFlag(c, G.W / 2 - 20, G.H - BARS[1] - 14, 190, 84, 50, t, 0, f); };
    const R = reel([{ s: S[0], d: T, draw: (c, t, k) => { hall(c, t, k, 0.4 * ease((k - 1.9) / 2), ease((k - 1.1) / 0.7)); black(c, 1 - k / 1.2); } }, { s: S[1], d: T + 0.6, draw: (c, t, k, a) => { hall(c, t, k, 0.4 + 0.6 * clamp(k / 1.6)); black(c, (a - 0.92) / 0.08); } }, { s: S[2], go: () => G.Sfx.play('horn'), draw: (c, t, k) => { flagUp(c, t, k); black(c, 1 - k / 0.5); }, btnAt: 1.2, btn: (c) => G.button(c, 'March', G.W - 176, Math.round(G.H - BARS[1] - 48), 150, 34, '#c0402a', gone, { size: 15 }) }]);
    // (user, 27 Dec: "There should be a skip button in the intro scene": straight to the free pack, from any picture but the last, whose March does the same. A tap anywhere else only turns the page)
    return { story: R, ready: () => Array.from({ length: 18 }, () => () => paint(45, who)), draw(c, t) { R.draw(c, t); if (R.i < 2 && !over) G.button(c, 'Skip', G.W - 80, 4, 74, 30, '#4a3038', gone, { size: 13 }); } }; }

  // ---------- the ending ----------
  function ending(next) { let men = null, key = ''; const who = lord(), crowd = (H, W) => { if (key !== W + 'x' + H) { key = W + 'x' + H; men = G.Warband ? G.Warband.muster(W, H, 1, 110) : []; for (const q of men) { q.x0 = q.x; q.y0 = q.y; } } return men; };
    const field = (c, t, k) => { const W = G.W, H = G.H; G.ShopBack.vista(c, 0, t, 0.6); { const g = c.createLinearGradient(0, 0, 0, H * 0.6); g.addColorStop(0, 'rgba(255,226,150,0.34)'); g.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); } G.greatFlag(c, W / 2 - 24, H - BARS[1] - 26, 176, 84, 50, t, wear(8)); for (const q of crowd(H, W)) { q.x = q.x0; q.y = q.y0 - 40; q.way = 'se'; q.sx = q.x0 < W / 2 ? 1 : -1; G.Warband.stand(c, q, t, 0.9); } };
    const crownAt = (c, t, x, y) => { y = Math.round(y); c.drawImage(FIG.crown, x - 14, y); if ((t * 1.3) % 2 < 0.16) { c.fillStyle = '#fff'; c.fillRect(x - 5, y + 13, 1, 5); c.fillRect(x - 7, y + 15, 5, 1); } };
    // the hall: how far we have come (0..1 up the steps), sat (0..1), turned (0..1: what the crown has made of us)
    const hall = (c, t, o) => { const h = paint(12); if (!h) { black(c, 1); return; } const W = G.W, H = G.H, { cx, gy } = h, sat = o.sat || 0, turn = o.turn || 0; room(c, t, h); if (o.years) nights(c, h, o.years * (0.5 - 0.5 * Math.cos(t * 5.4)) * 0.62);
      if (o.dark && sat > 0) seep(c, t, [cx, gy + 66, 250, 24], [cx, gy - 62], o.dark, { n: 62, s: o.years ? 0.26 : 0.17 });
      if (o.dark && sat > 0) glow(c, cx, gy - 60, 92 + Math.sin(t * 1.7) * 5, '96,24,170', 0.42 * o.dark);
      if (sat > 0) { if (turn < 1) seated(c, h, FIG.us, t, 0, sat); if (turn > 0) seated(c, h, FIG.old, t, turn, turn); } else { if (!o.warm) crownAt(c, t, cx, gy - 57); }
      { const fx = cx + 92, fy = gy + 62, up = o.flag == null ? 1 : o.flag; if (up > 0) { c.globalAlpha = up * (1 - turn); if (turn < 1) G.greatFlag(c, fx, fy, 104, 54, 32, t, wear(8)); c.globalAlpha = up * turn; if (turn > 0) G.greatFlag(c, fx, fy, 104, 54, 32, t * (1 - turn * 0.5), 4); c.globalAlpha = 1; } }
      for (const q of crowd(H, W)) { const s = q.x0 < W / 2 ? -1 : 1, u = clamp((Math.abs(q.x0 - W / 2) - 70) / Math.max(1, W / 2 - 92)); q.x = W / 2 + s * (166 + u * (W / 2 - 190)); q.y = gy + 40 + clamp((q.y0 - H * 0.7) / (H * 0.26)) * (H - BARS[1] - 8 - gy - 40); q.way = turn > 0.45 ? 'se' : 'ne'; q.sx = -s; G.Warband.stand(c, q, t, 0.86); { const P = q.put, F = P && P.e.face; if (turn > 0.45 && F) { const ex = P.x + (F.x - P.e.ax) * P.sx, ey = P.y + (F.y - P.e.ay) * P.z, a = clamp((turn - 0.45) / 0.3); /* (on the face as it was drawn just now: they hop and fly along with it. User, 27 Dec: "Ensure that the red eyes move with the units as they bounce in the end scene") */ c.globalAlpha = a; glow(c, ex, ey, clamp(q.h * P.z * 0.1, 4, 9), '255,40,20', 0.6); c.fillStyle = '#ff5a30'; c.fillRect(Math.round(ex) - 2, Math.round(ey), 1, 1); c.fillRect(Math.round(ex) + 1, Math.round(ey), 1, 1); c.globalAlpha = 1; } } }
      if (o.dark && !sat) seep(c, t, [cx, gy + 70, 240, 22], [cx, gy - 46], o.dark, { n: 52, s: 0.13 });
      if (o.climb != null) { const u = ease(o.climb), y = H - BARS[1] + 30 - u * (H - BARS[1] + 30 - gy - 14), F = FIG.walk[o.climb < 1 ? Math.floor(t * 5) % 4 : 1]; c.globalAlpha = o.fade == null ? 1 : o.fade; c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.ellipse(cx, y - 1, 18, 5, 0, 0, 7); c.fill(); c.drawImage(F.cv, Math.round(cx - F.ax), Math.round(y - F.ay)); c.globalAlpha = 1; }
      if (o.warm && !sat) { const u = ease(o.warm), y = gy - 57 - u * 40 + Math.sin(t * 2.2) * 2 * u, g = Math.sin(t * 2.6); glow(c, cx, y + 12, 58 + g * 4, '150,50,230', 0.5 * u); glow(c, cx, y + 12, 30 + g * 3, '255,190,80', 0.5 * u); crownAt(c, t, cx, y); } // (it comes up to meet the hand)
      if (turn > 0) { const g = c.createRadialGradient(cx, gy - 40, 60, cx, gy - 40, W * 0.62); g.addColorStop(0, 'rgba(60,0,4,0)'); g.addColorStop(1, `rgba(40,0,4,${0.62 * turn})`); c.fillStyle = g; c.fillRect(0, 0, W, H); } };
    const quake = (k) => (k < 0.5 ? Math.sin(k * 80) * 4 * (1 - k / 0.5) : 0);
    const R = reel([
      { s: `The Demon ${who} is dead.`, d: 4, go: () => { G.setMusic('town1'); }, draw: (c, t, k) => { field(c, t, k); black(c, 1 - k / 1.1); } },
      { s: 'From the forest to the Throne of Ash, the land is clean again.', d: 5, draw: (c, t, k, a) => { field(c, t, k); black(c, (a - 0.9) / 0.1); } },
      { s: 'The throne stands empty. All its power is within your grasp.', d: 5.8, go: () => { G.setMusic('town3'); }, draw: (c, t, k, a) => { hall(c, t, { climb: a / 0.86, flag: clamp((a - 0.55) * 6), dark: 0.3 * clamp(k / 2) }); black(c, 1 - k / 0.8); } },
      { s: 'The crown is still warm.', d: 4.6, draw: (c, t, k, a) => { hall(c, t, { climb: 1, warm: clamp((k - 0.3) / 2.2), dark: 0.3 + 0.5 * clamp(k / 2) }); black(c, (a - 0.86) / 0.14); } },
      { s: 'The first year, you only keep it safe. The dark of the hells whispers.', d: 5, go: () => G.Sfx.play('thud'), draw: (c, t, k) => { hall(c, t, { sat: 1, dark: 0.45 * clamp(k / 2) }); black(c, 1 - k / 1); } },
      { s: 'The tenth year, it speaks with your voice.', d: 5, draw: (c, t, k, a) => { hall(c, t, { sat: 1, dark: 0.45 + 0.25 * a, years: clamp(Math.min(k, 5 - k) * 1.4), turn: 0.42 * ease(a) }); } },
      { s: 'The hundredth year, you are what you came here to slay.', d: 6, go: () => { G.Sfx.play('roar'); }, draw: (c, t, k, a) => { hall(c, t, { sat: 1, dark: 0.7 + 0.3 * a, years: clamp(Math.min(k + 0.4, 6 - k) * 1.4), turn: 0.42 + 0.58 * ease(k / 4.6) }); } },
      { noBars: true, go: () => { G.setMusic('final'); G.Sfx.play('boom'); G.Sfx.play('horn'); won(); }, btnAt: 1.4, draw: (c, t, k) => { c.save(); c.translate(Math.round(quake(k)), 0); hall(c, t, { sat: 1, turn: 1, dark: 1 }); c.restore(); bars(c); const z = 1 + (1 - ease(k / 0.22)) * 0.7, a = clamp(k / 0.15); c.save(); c.globalAlpha = a; c.translate(G.W / 2, 52); c.scale(z, z); const s = `LONG LIVE THE DEMON EMPEROR`; G.txt(c, s, 0, 0, '#ff4a2a', G.fitPx(c, s, G.W - 40, 34, true, 14), 'center', true, true); c.restore(); say(c, k > 1 ? 'Far away, in a small forest, somebody raises a flag.' : '', (k - 1) / 0.5, '#ffcf8a', 168); },
        btn: (c) => { if (R.over) return; G.button(c, 'Hall of Fame', G.W - 156, G.H - 43, 142, 32, '#8a1c1c', () => { R.over = true; G.setMusic('town1'); next(); }, { size: 13 }); } },
    ]);
    R.hall = hall; return R; }

  // ---------- the end screen ----------
  // User, 27 Dec: "I want an end screen upon beating the game to say 'Thanks for playing! As new ruler of the realm, it would be greatly appreciated if you could use your power to inform the people of this game! Sharing is caring ;) <3'"
  // The last thing after the Hall of Fame (js/runend.js): our first decree from the throne, word for word, and a button that passes the game's address on (the phone's own share sheet; where there is none, it is copied)
  const HOME = 'https://jakeslob18-creator.github.io/warcamp/';
  const share = () => { const here = typeof location !== 'undefined' && /^https?:$/.test(location.protocol) && !/claude|anthropic|localhost|127\.0/.test(location.hostname), url = here ? location.origin + location.pathname : HOME, told = () => G.toast('Link copied. Go tell the people!', '#c8f0a0'), copy = () => { try { navigator.clipboard.writeText(url).then(told, () => G.toast(url, '#ffe9b8')); } catch (e) { G.toast(url, '#ffe9b8'); } };
    if (navigator.share) { try { navigator.share({ title: 'Roguewar', text: 'Roguewar: claim the land, card by card.', url }).catch((e) => { if (!e || e.name !== 'AbortError') copy(); }); return; } catch (e) { /* the other way, then */ } } copy(); };
  const SCROLL = new Map(); if (G.Mem) G.Mem.add(() => SCROLL.clear());
  const scroll = (w, h) => { const id = w + 'x' + h; if (SCROLL.has(id)) return SCROLL.get(id); const p = new Pix(w, h), nz = noise(77), n2 = noise(31), PAP = ramp('#5a3a1a', '#9a7440', '#cda868', '#e6cc92', '#f4e4b8', '#fbf2d4'), ROD = ramp('#2a140a', '#54301a', '#8a5a30', '#c89a5a');
    for (let y = 7; y < h - 7; y++) { const l = 5 + nz(3, y * 0.16) * 4, r = w - 6 - nz(9, y * 0.16) * 4; for (let x = 0; x < w; x++) if (x >= l && x <= r) { const e = Math.min(x - l, r - x, (y - 7) * 1.4, (h - 8 - y) * 1.4); p.d[y * w + x] = e < 1 ? C('#6a4420') : dith(PAP, 0.72 + (n2(x * 0.03, y * 0.05) - 0.5) * 0.3 - Math.max(0, 7 - e) * 0.05, x, y, 1.2); } }
    for (const y0 of [0, h - 9]) { for (let y = 0; y < 9; y++) for (let x = 0; x < w; x++) p.d[(y0 + y) * w + x] = x < 5 || x >= w - 5 ? dith(GOLD, 0.85 - Math.abs(y - 3) * 0.14, x, y) : dith(ROD, 0.9 - Math.abs(y - 2.5) * 0.16 + (hash(x >> 3, y0) - 0.5) * 0.1, x, y); p.rect(0, y0 ? y0 : y0 + 8, w, 1, '#1c0c06'); }
    p.outline('#120608'); const cv = p.canvas(); SCROLL.set(id, cv); return cv; };
  // the wax seal: the crown in it
  let SEAL = null; const seal = () => { if (SEAL) return SEAL; const p = new Pix(38, 38), W = ramp('#4a0808', '#7e1010', '#a81a18', '#d03a2c', '#f07a5a'); p.ell(19, 20, 17, 15.5, (x, y) => dith(W, 0.55 - (x - 19) * 0.016 - (y - 20) * 0.022 + (hash(x >> 1, y >> 1, 4) - 0.5) * 0.12, x, y)); for (let i = 0; i < 9; i++) p.ell(19 + Math.cos(i * 0.7) * 16, 20 + Math.sin(i * 0.7) * 14.5, 2.6, 2.6, W[2]); p.ell(19, 20, 12.5, 11.5, (x, y) => dith(W, 0.36 + (x - 19) * 0.012 + (y - 20) * 0.018, x, y));
    for (const [a, b] of [[-7, 5], [-3.6, 2], [0, 8], [3.8, 5], [7.4, 4.6]]) p.poly([[19 + a - 2.4, 24], [19 + a * 1.15, 21 - b], [19 + a + 2.4, 24]], W[4]); p.rect(11, 23, 17, 3, W[4]); p.rect(11, 26, 17, 1, W[1]); p.outline('#2a0606'); return (SEAL = p.canvas()); };
  function thanks(next) { const E = ending(() => {}); let t0 = null, gone = false; return { ready: () => [() => paint(1e4), () => paint(1e4)], draw(c, t) { if (t0 == null) { t0 = t; G.setMusic('town1'); G.Sfx.play('pack'); } const a = t - t0, W = G.W, H = G.H; E.hall(c, t, { sat: 1, turn: 1, dark: 0.7 }); black(c, 1 - a / 0.8);
      const w = Math.round(Math.min(W - 36, 500 + Math.max(0, W - 822) * 0.3)), body = 'As new ruler of the realm, it would be greatly appreciated if you could use your power to inform the people of this game!', f = G.proseFit(c, body, w - 76, { size: G.bodyPx('body', 15), h: 90 }), bh = 36, h = Math.round(24 + 38 + f.h + 34 + bh + 20), y = Math.round(H - h - 8), x = Math.round(W / 2 - w / 2), u = ease((a - 0.5) / 0.7); if (u <= 0) return;
      const sh = Math.max(20, Math.round(h * u)), sy = Math.round(y + (h - sh) / 2); c.save(); c.beginPath(); c.rect(x - 4, sy, w + 8, sh); c.clip(); const S = scroll(w, h); c.drawImage(S, 0, 9, S.width, h - 18, x, y + 9, S.width, h - 18); c.restore(); c.drawImage(S, 0, 0, S.width, 10, x, sy, S.width, 10); c.drawImage(S, 0, h - 9, S.width, S.height - h + 9, x, sy + sh - 9, S.width, S.height - h + 9); if (u < 1) return;
      const b = clamp((a - 1.2) / 0.5); c.globalAlpha = b; let ty = y + 34; G.txt(c, 'Thanks for playing!', W / 2, ty, '#8a1c14', G.fitPx(c, 'Thanks for playing!', w - 80, G.bodyPx('head', 27), true), 'center', false, true); ty += 28; G.prose(c, '', W / 2, ty + f.lh / 2, 0, { fit: f, col: '#3a1c0e', align: 'center', outline: false }); ty += f.h + 16; G.txt(c, 'Sharing is caring ;) <3', W / 2, ty, '#b02a1c', G.bodyPx('head', 17), 'center', false); c.globalAlpha = 1;
      const s = clamp((a - 1.7) / 0.16); if (s > 0) { const z = 1 + (1 - s) * 1.2, q = seal(); c.save(); c.globalAlpha = s; c.translate(x + w - 32, y + 34); c.rotate(-0.16); c.scale(z, z); c.drawImage(q, -q.width / 2, -q.height / 2); c.restore(); }
      if (a > 1.9 && !gone) { const by = y + h - bh - 15; G.button(c, 'Share the game', W / 2 - 166, by, 184, bh, '#3d8b4a', share, { size: 15 }); G.button(c, 'New Run', W / 2 + 30, by, 136, bh, '#c0402a', () => { gone = true; next(); }, { size: 15 }); } } }; }

  return { prologue, thanks, share, ending, seep, wear, line, lord, won, read, write, hang, paint, relic, get art() { return FIG; } };
})();
