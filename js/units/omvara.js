// ===== WARCAMP — OMVARA, THE FIRST MOTHER: a final boss of stage 3-3 (Dragonkind) =====
// The dragons, wyverns, kobolds and wyrmsworn of the world are her brood. One great body, three heads of three ages, and each has a breath of
// its own: the Mother's EMBER (a sweep of fire), the Elder's VENOM (a cloud that creeps over the back line), the Young one's STORM (a bolt
// that leaps on). They act by themselves, one after the other; at full mana all three at once (TRINE). At two thirds and at one third of her
// health she lays a clutch of eggs, which hatch into whelps unless they are broken.
// The usual victory box is a trap: her three heads come in from the edges of the screen and tear it between them (js/winscenes.js). Her old hide splits, and out of it rises
// OMVARA UNBOUND: one long wyrm that dives across the field along a line shown beforehand, stands low between her dives, sweeps the field with
// one long breath, and calls down the TEMPEST. Beating her a second time is the true victory.
// Whatever hurts is shown first: by her body, and on the ground. Her pictures: js/eight/omvara.js. Her entry in G.FINAL_BOSSES: js/finalboss.js.
(() => {
  const A = G.Art, AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});
  const ID = 'omvara', ID2 = 'omvara_unbound', PK = 'omPhase', P1K = 'omP1', SQ = 0.62, TAU = Math.PI * 2; // (SQ: how flat the ground lies)
  // balance (work/BALANCE_NOTES.md). budget: her brood
  const TUNE = { budget: 0.52 }; // (her numbers: G.EMPERORS, js/balance.js) // (v0.9.81: was 0.45 / 0.45 / 1.46: she was beaten for good 81% of the time, the other three 58 to 68%)
  // the numbers of her moves: px, seconds, x her attack
  const N = {
    every: [4.4, 3.4], // (first form: seconds between two heads; the second number at the end of her health)
    ember: { len: 122, half: 0.62, dmg: 0.95, burn: 0.12 }, venom: { r: 36, dur: 5, dmg: 0.17, creep: 13 }, storm: { dmg: 1.15, keep: 0.82, leaps: 4, reach: 74, stun: 0.5 },
    trine: 0.85, eggs: 3, hatch: 7, tail: { r: 34, dmg: 0.6 },
    dive: { half: 25, dmg: 1.35, speed: 430, warn: 0.95 }, breath: { len: 176, half: 0.95, dmg: 1.15, burn: 0.12 },
    tempest: { waves: 3, n: 6, r: 21, warn: 0.85, fire: 0.85, bolt: 0.95, rain: 0.15, reach: 185 }, rest: 4.6 };

  // ======================================================================================
  // UNIT DATA (hidden from shops and packs: only ever fought as the final boss)
  // ======================================================================================
  const BOSS = { race: 'Dragonkind', cls: null, rarity: 'mythic', count: 1, cost: 10, big: true, heavy: true, noThrow: true, noCrown: true, hidden: true, enemyOnly: true, weapon: 'bite', body: 'quad', biomes: ['throne'], ownBreath: true, softFlash: true, tall: 124 }; // (softFlash: a body this large doesn't blink white at every scratch, js/fx.js; tall: how far from the top of the field her feet stay, js/battle.js; ownBreath: her pictures of a breath are her own, js/eight.js)
  const U = {
    omvara: Object.assign({}, BOSS, { name: 'Omvara', hp: 1490, atk: 77, armor: 38, range: 42, speed: 22, aspd: 1.65, sprite: 'omvara', rad: 27, poise: 400, foot: [9, 'claw'], resist: { fire: 0.5, poison: 0.5, lightning: 0.5, frost: 0.5 }, passive: 'omvara',
      passiveDesc: 'Three heads of three ages, and each breathes for itself: the Mother sweeps the front with embers, the Elder sends venom creeping over the back line, the Young one looses a bolt that leaps from foe to foe. At two thirds and one third of her health she lays a clutch of eggs. Break them before they hatch.',
      ability: { id: 'omvara_trine', mana: 72, name: 'Trine', desc: 'The First Mother, from whom all dragons come. All three heads breathe at once: embers, venom and storm in three directions.' } }),
    omvara_unbound: Object.assign({}, BOSS, { name: 'Omvara Unbound', hp: 1350, atk: 70, armor: 42, range: 44, speed: 26, aspd: 1.45, sprite: 'omvara2', rad: 27, poise: 600, foot: [9, 'claw'], resist: { fire: 0.6, poison: 0.6, lightning: 0.6, frost: 0.6 }, passive: 'omvara2',
      passiveDesc: 'Dives across the field along a line shown on the ground, throwing aside whoever stands on it, then comes down to fight. Breathes one long sweeping breath, and calls her brood to her side.',
      ability: { id: 'omvara_tempest', mana: 66, name: 'Tempest', desc: 'She rears up and all her breaths come down as one storm: fire, lightning and venom rain on the marked ground around her. There is room between the marks.' } }),
    omvara_egg: { name: 'Dragon Egg', race: 'Dragonkind', cls: null, rarity: 'common', count: 1, hp: 105, atk: 0, armor: 12, range: 1, speed: 0, aspd: 99, cost: 1, sprite: 'omvara_egg', rad: 10, body: 'egg', foot: null, rooted: true, heavy: true, noThrow: true, hidden: true, enemyOnly: true, resist: { poison: 0.5 }, passive: 'omvara_egg',
      passiveDesc: 'Hatches into a Dragon Whelp after a few seconds. Break it first.' },
    omvara_whelp: { name: 'Dragon Whelp', race: 'Dragonkind', cls: 'brawler', rarity: 'uncommon', count: 1, hp: 105, atk: 14, armor: 14, range: 13, speed: 40, aspd: 1.05, cost: 2, sprite: 'omvara_whelp', weapon: 'bite', rad: 8, body: 'quad', foot: [3, 'claw'], hidden: true, enemyOnly: true, resist: { fire: 0.25 }, passiveDesc: 'Hatched from one of Omvara\'s eggs. Small, quick and hungry.' },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });
  const addWords = () => {
    const F = G.FLAVOR && G.FLAVOR.u;
    if (F) { const say = (k, s) => { if (!F[k]) F[k] = s; }; say('omvara', 'Three heads. They have agreed on everything exactly once, and it was about you.'); say('omvara_unbound', 'That was only her skin. She was tired of it.'); say('omvara_egg', 'Warm. Something inside is counting.'); say('omvara_whelp', 'A minute old and already disappointed in you.'); } };
  if (typeof window !== 'undefined') window.addEventListener('load', () => { addWords(); standIns(); });

  // ======================================================================================
  // PICTURES: puffs of her breaths, the eggs, and what stands in for a picture that isn't there
  // ======================================================================================
  const FIRE = ['#5a140a', '#a82c0c', '#e8641a', '#ffb03c', '#fff0b0'], VENOM = ['#14322c', '#1f5a44', '#38905a', '#7cc86a', '#d8f4a0'], STORM = ['#1c2c66', '#3c5ac8', '#78a4ff', '#c4dcff', '#ffffff'], PALE = ['#123c44', '#1f7a80', '#58c4b8', '#b8f0dc', '#ffffff'];
  const RAMP = { fire: FIRE, venom: VENOM, storm: STORM, pale: PALE }, cache = new Map();
  const memo = (k, f) => { let v = cache.get(k); if (!v) cache.set(k, (v = f())); return v; };
  const hash = (a, b, c = 0) => { let h = (Math.imul(a + 17, 374761393) + Math.imul(b + 5, 668265263) + Math.imul(c + 3, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const ez = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), cl = (v, a, b) => Math.max(a, Math.min(b, v)), rr = (a, b) => a + Math.random() * (b - a);
  // a puff: a few round masses melted together, lit from the top left in five clean tones; with age it cools, thins and is eaten away
  const AGES = 6;
  const puff = (kind, age, v, r) => memo(kind + age + '|' + v + '|' + r, () => { const W = Math.ceil(r * 2.6) + 2, [cv, g] = A.canvas(W, W), im = g.createImageData(W, W), D = im.data, C = RAMP[kind].map(A.hex), m = W / 2, q = age / (AGES - 1), B = [];
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + hash(v, i) * 1.6, d = i ? r * (0.3 + 0.28 * hash(v, i, 2)) : 0; B.push([m + Math.cos(a) * d, m + Math.sin(a) * d, r * (i ? 0.5 + 0.18 * hash(v, i, 4) : 0.72)]); }
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { let h = 0, nx = 0, ny = 0; for (const [bx, by, br] of B) { const dx = x + 0.5 - bx, dy = y + 0.5 - by, z = br * br - dx * dx - dy * dy; if (z > 0 && Math.sqrt(z) > h) { h = Math.sqrt(z); nx = dx / br; ny = dy / br; } } if (!h) continue;
      if (hash(x >> 1, y >> 1, v + 9) < (q - 0.45) * 1.5) continue; const l = 0.5 - nx * 0.34 - ny * 0.5 + h / r * 0.2 - q * (kind === 'venom' ? 0.3 : 0.62), c = C[cl(Math.floor(l * 5), 0, 4)], i = (y * W + x) * 4; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255; }
    g.putImageData(im, 0, 0); return cv; });
  const blit = (c, f, x, y) => c.drawImage(f, Math.round(x - f.width / 2), Math.round(y - f.height / 2));
  // an egg: sea-dark shell with a pale bloom, light inside it that beats faster as the time comes; cracks: 0..3
  const eggPic = (st, beat) => memo('egg' + st + beat, () => { const S = G.Hy.sheet({ w: 54, h: 58, x: 27, y: 53, small: true }), shell = S.mat('#1c4a58', { tex: 'hide' });
    S.save(); S.scale(1.32, 1.32); S.part('nest', { z: 0 }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; S.tube([[Math.cos(a) * 13, -1 + Math.sin(a) * 4, 2], [Math.cos(a + 0.7) * 11, -4 + Math.sin(a + 0.7) * 4, 1.6], [Math.cos(a + 1.3) * 13, -5 + Math.sin(a + 1.3) * 4, 0.7]], S.mat(i % 3 ? '#6e6456' : '#8c8270', { tex: 'bone' }), {}); }
    S.part('shell', { z: 6 }); S.ball(0, -14, 9.6, 12.6, 0, shell, {}); S.part('spots', { z: 7, kin: ['shell'] }); for (const [x, y, r] of [[-4, -19, 1.7], [3, -21, 1.2], [5, -14, 1.8], [-6, -11, 1.3], [0, -8, 1.5]]) S.ball(x, y, r, r, 0, '#b8d8cc', { paint: 1 });
    const hot = beat ? '#d8fff0' : '#6ee0c8'; if (st > 0) S.path([[-7, -17], [-3, -15], [-4, -12], [1, -13]], 1, hot, { on: 1 }); if (st > 1) S.path([[1, -13], [4, -17], [3, -21], [7, -22]], 1, hot, { on: 1 }); if (st > 2) S.path([[-4, -12], [-1, -8], [4, -9], [6, -5]], 1, hot, { on: 1 });
    S.glow(0, -13, 13, '#5cf0d0', beat ? 0.5 : 0.24); S.restore(); return S.done({ line: '#06141a' }); });
  function standIns() {
    A.register('omvara_egg', () => { const p = eggPic(0, 0); return { c: p.c, ax: p.ax, ay: p.ay, h: p.ay, face: { x: p.ax, y: p.ay * 0.4, r: 5 } }; });
    const alias = (key, of, tier, k) => { if (A.REG[key]) return; const o = A.REG[of]; if (o) { A.register(key, (pose) => o.fn(pose, tier), o.opts); G.ART_SHRINK[key] = [k, k, k]; } };
    alias('omvara', 'dragon_red', 3, 1); alias('omvara2', 'dragon_red', 3, 1); if (!A.REG.omvara_whelp) paintWhelp(); }
  // the whelp: a minute old, sea-dark, all head and feet, stubs of wings, and a piece of the shell still on its brow. One painter for all eight ways, in the clay of js/eight/bosses.js
  function paintWhelp() { const E = G.Eight, K = E && E.BossKit; if (!K) { const o = A.REG.dragon_red; A.register('omvara_whelp', (pose) => o.fn(pose, 1), o.opts); return; }
    const { clay, life, stepAt, spline, l3, add, sub, norm, lerp, clamp } = K, S0 = Math.sin, C0 = Math.cos, k0 = G.SCALE * 0.34, UP = [0, 0, 1];
    const MAT = [null, { pal: ['#04121a', '#0a2430', '#123a48', '#1b5262', '#2a6e7c', '#438e96', '#6cb2b0', '#a4d6cc', '#e0f6ec'], tex: 'scale', v: 1.2, u: 1.2 }, { pal: ['#3a3630', '#665e52', '#928674', '#b8aa92', '#d4c8ae', '#e6dcc6', '#f2ecdc', '#fbf8ee', '#ffffff'], fn: (Q, t) => { Q.body(); return ((Q.h / 4.6) % 1 + 1) % 1 < 0.28 ? Math.max(0, t - 1.5) | 0 : t; } }, { pal: ['#241c14', '#4c4030', '#7a6a50', '#a89674', '#cabb98', '#e0d4b4', '#f0e8d0', '#faf6e8', '#ffffff'], ao: 0.6 }, { pal: ['#08202a', '#0e3440', '#174c58', '#246872', '#38868c', '#58a6a6', '#86c6c0', '#bce2da', '#ecfaf4'] }, { pal: ['#2a4a50', '#4a7076', '#74989a', '#9cbcba', '#bcd6d0', '#d6e8e2', '#e8f4ee', '#f6fcf8', '#ffffff'], ao: 0.4 }, { pal: ['#2a0a14', '#4e1420', '#782430', '#a03c44', '#c05c5e', '#d8827e', '#eaaaa2', '#f6d0c8', '#ffeee8'] }];
    const paint = (V, p) => { const k = k0, n = V.n, side = n === 'e', C = clay(V, k, {}), L = life(p), I = L.I, w = L.w || 0, blow = L.blow, s = blow ? L.s : 0, q = !blow ? 0 : s < 0.4 ? -5 * ez(s / 0.4) : s < 0.5 ? lerp(-5, 13, (s - 0.4) / 0.1) : 13 * (1 - ez((s - 0.5) / 0.5)), jaw = blow ? (s < 0.5 ? ez(s / 0.3) : 1 - ez((s - 0.5) / 0.14)) : I ? 0.1 * Math.max(0, S0(w * 2)) : 0.05, low = p.limp ? 7 * (p.s == null ? 1 : p.s) : blow && s < 0.42 ? 3 * ez(s / 0.4) : 0, br = (L.br || 0) * 0.5, look = (L.look || 0) * (n === 's' || n === 'n' ? 0.5 : 0.4), bob = L.mv ? S0(w * 2) * 0.8 : 0, far = (z) => (V.c > 0.3 && z < 0 ? 1 : 0);
      const H = [-10 + q * 0.5, 0, 16 - low * 0.6 + bob], Ch = [8 + q * 0.9, 0, 17.5 - low + br + bob], Hd = [21 + q * 1.25, 0, 28.5 - low * 1.2 + bob * 0.6 - (blow && s > 0.44 && s < 0.7 ? 6 : 0)];
      [[1, -9, 0], [-1, -9, 1], [1, 9, 2], [-1, 9, 3]].forEach(([z, x, i]) => { const F = blow ? null : stepAt(p, i, k), hind = i < 2, o = side ? z * -1.5 : 0, hip = add(hind ? H : Ch, [0, 6.4 * z, -1]), ft = [x + o + (F ? F.x : 0) + (blow && hind ? 0 : q * 0.3), 7.4 * z, 2.6 + (F ? F.h : 0)], kn = add(l3(hip, ft, 0.5), [hind ? 3.6 : -2.6, 1.4 * z, 1]); C.far = far(z); C.g = 10 + i; C.cap(hip, kn, hind ? 5.6 : 4.8, 3.4, 1); C.cap(kn, ft, 3.4, 2.8, 1); C.ell(add(ft, [1.8, 0, -0.4]), [4.6, 3.6, 2.4], 1); C.g = 0; for (const j of [-1, 0, 1]) C.cap(add(ft, [5, j * 2.2, -0.8]), add(ft, [7.6, j * 2.5, -1.8]), 1.1, 0.3, 3); }); C.far = 0;
      { const sw = I ? S0(w - 0.8) * 5 : L.mv ? S0(w - 0.6) * 5 : -q * 0.4, bend = n === 'n' || n === 's' ? 7 : 0, P = spline([add(H, [-3, 0, 0]), add(H, [-13, sw * 0.3 + bend * 0.4, -4]), add(H, [-22, sw * 0.8 + bend, -8]), add(H, [-30, sw * 1.3 + bend * 1.2, -5 + S0(w) * 1])], 3), M = P.length - 1; C.g = 1; C.chain(P, P.map((_, i) => lerp(6.6, 0.8, Math.pow(i / M, 0.8))), 1); C.g = 0; for (let i = 2; i < M; i += 2) C.cap(add(P[i], UP, 3.4 * (1 - i / M) + 1), add(P[i], [-2, 0, 6.4 * (1 - i / M) + 2.6]), 1.2, 0.3, 3); }
      C.g = 1; C.ell(H, [10, 8.6, 8.8], 1); C.ell(l3(H, Ch, 0.5), [11, 8.8 + br, 8.8 + br], 1); C.ell(Ch, [9.4, 8.6, 9], 1); C.chain([add(Ch, [3, 0, 3]), l3(Ch, Hd, 0.6), add(Hd, [-3, 0, -2])], [7.4, 5.6, 5.4], 1); C.g = 6; C.ell(add(l3(H, Ch, 0.45), [0, 0, -3.4]), [13, 6.6, 6.4], 2); C.chain([add(Ch, [5, 0, 0]), add(Hd, [0, 0, -5.4])], [6.2, 4], 2); C.g = 0;
      for (const z of [1, -1]) { C.far = far(z); const a = add(l3(H, Ch, 0.72), [0, 6 * z, 6]), fl = L.mv ? S0(w * 2) * 2.4 : blow ? (s < 0.5 ? 5 : 2) : (I ? S0(w) * 0.8 : 0), b = add(a, [-2, 5 * z, 7 + fl]), c1 = add(a, [-20, 8 * z, 12 + fl * 1.5]), c2 = add(a, [-13, 6 * z, 2 + fl * 0.6]), c3 = add(a, [-7, 3 * z, -1]); C.mesh([[a, b].map((v, i) => [...v, i, 0]), [c3, l3(b, c1, 0.5)].map((v, i) => [...v, i, 0.5]), [c2, c1].map((v, i) => [...v, i, 1])], 4, { g: 20 + z }); C.cap(a, b, 1.7, 1.2, 1); C.cap(b, c1, 1.2, 0.3, 1); } C.far = 0; // (stubs of wings)
      const cy = C0(look), sy = S0(look), Hp = (x, y, z = 0) => add(Hd, [x * cy - z * sy, x * sy + z * cy, y]); C.g = 1; C.ell(Hd, [8.4, 7.8, 7.4], 1, { w: look }); C.g = 2; C.chain([Hp(4, -0.6), Hp(12.4, -1.6)], [5.8, 4.3], 1); C.g = 11; const jd = jaw * 6.4; C.chain([Hp(1, -5), Hp(11, -5.6 - jd)], [4.4, 2.9], 2); C.g = 0; if (jaw > 0.25) C.ell(Hp(7, -4.6 - jd * 0.3), [5.4, 3.2, 1 + jd * 0.3], 6, { w: look });
      for (const z of [1, -1]) { C.far = far(z); C.cap(Hp(-3, 5, 4.6 * z), Hp(-11, 9.4, 7 * z), 1.9, 0.4, 3); C.cap(Hp(11.6, -3.6, 3 * z), Hp(12, -6.6, 3 * z), 0.9, 0.3, 3); } C.far = 0; C.ell(Hp(-2.4, 6.6, 1), [5.6, 5, 2.4], 5, { p: 0.25, r: 0.2 }); C.cap(Hp(0.6, 7.6, 3.6), Hp(2.4, 9.4, 4.4), 1.6, 0.4, 5); // (the shell)
      if (V.s > -0.5) for (const z of side ? [1] : [1, -1]) { const e = Hp(4.6, 1.8, 6.2 * z); C.glow(e, 5, '#6ef0d0', 0.22); C.dot(e, '#03090c', 4, 4, { b: 1.4 }); if (L.bl) C.dot(e, '#2a6e7c', 3, 1, { b: 1.8 }); else { C.dot(e, '#8affe0', 3, 2, { b: 1.8 }); C.dot(add(e, [0.6, 0, 0.8]), '#ffffff', 1, 1, { b: 2.4 }); } }
      const f = C.hy(MAT, { line: '#030c12', con: 1.08, ao: 0.7, shadow: 0.36, reach: 10, bounce: ['#2a6a70', 0.7, 0.5, 0.3] }); if (!f) return null; const h = C.pt(Hp(3, 0)), m = C.pt(Hp(13, -3)); f.h = 40 * k; f.face = { x: h[0], y: h[1], r: 8 * k }; f.mouth = { x: m[0] - f.ax, y: m[1] - f.ay }; return f; };
    let first = null; const gait = (pose) => { if (G.Gait) G.Gait.four(pose, { k: k0, A: 8, up: 5, leg: 16, bob: 1.4, hn: -9, hf: -9, fn: 9, ff: 9, L: 5, Lf: 5, fc: 2, z: 7.4, kind: 'claw', kindF: 'claw', gait: 'walk', dMin: 0.5 }); first = first || E.frame('omvara_whelp', 1, 'e', { idle: 1, ii: 0, in: 24 }) || { c: A.canvas(2, 2)[0], ax: 1, ay: 1, h: 40 * k0, face: { x: 1, y: 1, r: 1 } }; return Object.assign({}, first); };
    E.reg('omvara_whelp', paint, { live: { idle: 24, loop: 2.4, atk: 13 } }); A.register('omvara_whelp', gait, {}); }

  // ======================================================================================
  // HELPERS
  // ======================================================================================
  const here = (v) => v && v.alive && !v.gone && !v.held && !v.swallowed, light = (v) => !v.big && !v.heavy && !v.pin && !v.stunImm && !v.grab && !(v.card && v.card.boss);
  const tick = (api, fn) => { const B = api.B; (B.tickers || (B.tickers = [])).push(fn); }, ground = (api, draw) => { const B = api.B; (B.groundFx || (B.groundFx = [])).push({ draw }); }, sorted = (api, y, draw, done) => { const B = api.B; (B.sortFx || (B.sortFx = [])).push({ y, draw, done }); };
  const shake = (api, k) => { api.B.shake = Math.max(api.B.shake || 0, k); }, headY = (u) => u.y - (u.alt || 0) - (u.z || 0) - u.spr.h * 0.75;
  const part = (api, x, y, z, vx, vy, vz, life, c, s, g = 0) => { const L = api.B.parts; if (L && L.length < 1200) L.push({ k: 'p', x, y, z, vx, vy, vz, life, c, s, g, fade: 1 }); };
  const motes = (api, x, y, z, n, C, sp = 60) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU; part(api, x, y, z, Math.cos(a) * sp * Math.random(), Math.sin(a) * sp * 0.5 * Math.random(), rr(10, 60), rr(0.4, 0.9), C[1 + i % 4], i % 3 ? 1 : 2, -8); } };
  const flat = (ax, ay, bx, by) => Math.hypot(bx - ax, (by - ay) / SQ), turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // mouth i (0 the Mother, 1 the Elder, 2 the Young one) in the picture she stands in: [x, y on the screen]. (G.mouthOf would hold her in the usual strike: these moves have pictures of their own)
  const mouth = (u, B, i) => { const b = u._brT, q = G.mouthOf && G.mouthOf(u, B, i); u._brT = b; return q ? [q.x, q.y - q.z] : [u.x + (u.face || 1) * u.rad * 1.5, u.y + (i === 1 ? -8 : i === 2 ? 8 : 0) - (u.z || 0) - u.spr.h * 0.62]; };
  const stat = (api, t, type, dur, pw, src) => { if (here(t)) api.status(t, type, dur, pw, src && src.alive ? src : null); };
  // one of her moves: the picture `name` runs so that the breath starts `wind` s from now (0.45 of it) and lasts `last` s (to 0.85); fn(api, u, seconds since the start, dt)
  const move = (api, u, name, wind, last, fn, over) => { const hit = wind / 0.9, T = hit * 0.9 + last, end = hit + (T - hit) / 0.7; u.pend = null; u.vx = u.vy = 0; api.aoe(u, name, hit, end - hit); u.atkT = Math.max(u.atkT || 0, end + 0.25); u._om = { name, end };
    api.channel(u, end, (a, me, dt, el) => { fn(a, me, el, dt); if (el >= end - dt * 1.5 && u._om && !u._om.done) { u._om.done = 1; if (over) over(); } }); u.channel.foot = true; };
  const glow = (api, u, i, kind, wind) => { const C = RAMP[kind], t0 = api.B.time; (api.B.airFx || (api.B.airFx = [])).push({ draw(c, bt) { const e = (bt - t0) / wind; if (e > 1.15 || !u.alive || bt < t0) return false; const [x, y] = mouth(u, api.B, i), r = 3 + 6 * ez(e); c.save(); c.globalAlpha = 0.25 + 0.35 * ez(e); c.fillStyle = C[2]; c.beginPath(); c.arc(x, y, r * 1.7, 0, 7); c.fill(); c.globalAlpha = 0.9; c.fillStyle = C[3]; c.beginPath(); c.arc(x, y, r * 0.8, 0, 7); c.fill(); c.fillStyle = C[4]; c.beginPath(); c.arc(x, y, r * 0.4, 0, 7); c.fill(); c.restore();
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + bt * 5, d = (1 - ((e * 2 + k * 0.2) % 1)) * 17; c.fillStyle = C[3]; c.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), 1, 1); } return true; } }); }; // (light drawn together in the throat)
  // marks on the ground: a ring that fills until it lands
  const markRing = (api, x, y, r, wind, kind) => { const C = RAMP[kind], t0 = api.B.time; ground(api, (c, bt) => { const e = (bt - t0) / wind; if (e >= 1 || bt < t0) return false; c.save(); c.globalAlpha = 0.18 + 0.2 * e; c.fillStyle = C[1]; c.beginPath(); c.ellipse(x, y, r, r * SQ, 0, 0, 7); c.fill(); c.globalAlpha = 0.45; c.fillStyle = C[2]; c.beginPath(); c.ellipse(x, y, r * e, r * SQ * e, 0, 0, 7); c.fill(); c.globalAlpha = 0.9; c.strokeStyle = C[3]; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, r, r * SQ, 0, 0, 7); c.stroke(); c.restore(); return true; }); };
  const markFan = (api, x, y, a0, half, len, wind, kind) => { const C = RAMP[kind], t0 = api.B.time, path = (c, l) => { c.beginPath(); c.moveTo(x, y); for (let i = 0; i <= 12; i++) { const a = a0 + half * (i / 6 - 1); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * SQ); } c.closePath(); };
    ground(api, (c, bt) => { const e = (bt - t0) / wind; if (e >= 1 || bt < t0) return false; c.save(); c.globalAlpha = 0.15 + 0.12 * e; c.fillStyle = C[1]; path(c, len); c.fill(); c.globalAlpha = 0.3; c.fillStyle = C[2]; path(c, len * e); c.fill(); c.globalAlpha = 0.8; c.strokeStyle = C[3]; c.lineWidth = 1; path(c, len); c.stroke(); c.restore(); return true; }); };
  // the spot with most of them round it (w: how much each one counts)
  const thick = (L, r, w = () => 1) => { let b = null, bs = 0; for (const v of L) { let s = 0; for (const q of L) if (flat(v.x, v.y, q.x, q.y) < r + q.rad) s += w(q); if (s > bs) { bs = s; b = v; } } return b; };
  const foes = (api, u, d = 1e9) => api.enemies(u).filter((v) => here(v) && !(v.invis > 0) && api.dist(u, v) < d);
  const pw = (u) => u.atk * u.ap;

  // ======================================================================================
  // THE THREE BREATHS
  // ======================================================================================
  // EMBER: fire swept across the fan before her, from one side to the other; whoever stands in it burns
  function ember(api, u, a0, O, sweep, k, kind = 'fire') { const t0 = api.B.time, ux = u.x, uy = u.y, side = Math.cos(a0) < 0 ? -1 : 1, FLY = 0.3, n = Math.round((G.LOW ? 26 : 44) * O.len / 122), done = new Set(), B = api.B;
    for (let i = 0; i < n; i++) { const q = i / (n - 1), a = a0 + side * O.half * (q * 2 - 1) + rr(-0.1, 0.1), d = O.len * [rr(0.84, 1), rr(0.58, 0.82), rr(0.32, 0.56)][i % 3], gx = Math.cos(a) * d, gy = Math.sin(a) * d * SQ, at = Math.max(0, q * sweep), v = i % 4, r = i % 3 === 2 ? 7 : 9, old = rr(0.42, 0.6); let p0 = null;
      sorted(api, uy + gy + 1, (c, bt) => { const e = bt - t0 - at; if (e < 0) return; if (!p0) p0 = u.alive ? mouth(u, B, 0) : [ux, uy - 50]; const f = Math.min(1, e / FLY), g = 1 - (1 - f) * (1 - f); blit(c, puff(kind, Math.min(AGES - 1, Math.floor(e / old * AGES)), v, r), p0[0] + (ux + gx - p0[0]) * g, p0[1] + (uy + gy - 8 - p0[1]) * g - (e > FLY ? (e - FLY) * 24 : 0)); }, (bt) => bt - t0 > at + old); }
    api.S.play('roar'); api.S.play('sizzle'); shake(api, 4); let lit = 0;
    tick(api, () => { const e = B.time - t0, now = a0 + side * O.half * (Math.min(1, e / sweep) * 2 - 1);
      for (const v of api.enemies(u)) { if (done.has(v) || !here(v) || (v.alt || 0) + (v.z || 0) > 60) continue; const d = flat(ux, uy, v.x, v.y); if (d > O.len + v.rad) continue; const a = turn(Math.atan2((v.y - uy) / SQ, v.x - ux) - a0), w = Math.asin(Math.min(1, v.rad / Math.max(d, v.rad + 1))); if (Math.abs(a) > O.half + w) continue; if (side * (a - turn(now - a0)) > w + 0.05) continue; // (the fire hasn't come to it yet)
        done.add(v); api.damage(u, v, pw(u) * O.dmg * k, { type: 'fire', noStatus: true }); stat(api, v, 'burn', 3, pw(u) * O.burn, u); }
      while (lit < 5 && e > (lit + 0.5) / 5 * sweep) { const a = a0 + side * O.half * ((lit + 0.5) / 2.5 - 1), x = ux + Math.cos(a) * O.len * 0.7, y = uy + Math.sin(a) * O.len * 0.7 * SQ; lit++; if (api.T.ignite) api.T.ignite(x, y, 9, 0.5); if (api.T.scorch) api.T.scorch(x, y, 9); } return e < sweep + 0.15 && !B.over; }); }
  // VENOM: a cloud that lies over the back line and creeps along it, after whoever is nearest
  function venom(api, u, x, y, k) { const B = api.B, O = N.venom, t0 = B.time, r = O.r, dmg = pw(u) * O.dmg * k, P = { x, y }, n = G.LOW ? 9 : 15, from = u.alive ? mouth(u, B, 1) : [x, y - 40]; let acc = 0.35;
    for (let i = 0; i < n; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.3) / n) * r, v = i % 4, o = { get y() { return P.y + Math.sin(a) * d * SQ + 4; }, draw: (c, bt) => { const e = bt - t0, f = ez(e / 0.4), out = e > O.dur - 0.7 ? (e - O.dur + 0.7) / 0.7 : 0, wob = Math.sin(bt * 1.3 + i * 1.7); if (e < 0) return; const X = P.x + Math.cos(a + bt * 0.25) * d, Y = P.y + Math.sin(a + bt * 0.25) * d * SQ - 7 + wob * 2; c.save(); c.globalAlpha = 0.62; blit(c, puff('venom', out > 0 ? Math.min(AGES - 1, 2 + Math.floor(out * 4)) : (i + Math.floor(bt * 3)) % 3, v, 9 + i % 3), from[0] + (X - from[0]) * f, from[1] + (Y - from[1]) * f); c.restore(); }, done: (bt) => bt - t0 > O.dur || B.over }; (B.sortFx || (B.sortFx = [])).push(o); }
    ground(api, (c, bt) => { const e = bt - t0; if (e > O.dur || B.over || bt < t0) return false; c.save(); c.globalAlpha = 0.3 * Math.min(1, e / 0.4, (O.dur - e) / 0.6); c.fillStyle = VENOM[1]; c.beginPath(); c.ellipse(P.x, P.y, r, r * SQ, 0, 0, 7); c.fill(); c.globalAlpha *= 2.4; c.strokeStyle = VENOM[3]; c.lineWidth = 1; c.stroke(); c.restore(); return true; }); // (its edge: where it hurts)
    api.S.play('puff'); tick(api, (dt) => { const e = B.time - t0; if (e < 0.35) return true; const L = B.units.filter((v) => here(v) && v.team !== u.team), g = L.filter((v) => flat(P.x, P.y, v.x, v.y) > r * 0.5).sort((a, b) => flat(P.x, P.y, a.x, a.y) - flat(P.x, P.y, b.x, b.y))[0]; if (g) { const d = Math.hypot(g.x - P.x, g.y - P.y) || 1; P.x += (g.x - P.x) / d * O.creep * dt; P.y += (g.y - P.y) / d * O.creep * dt; }
      acc += dt; if (acc >= 0.5) { acc -= 0.5; for (const v of L) if (flat(P.x, P.y, v.x, v.y) < r + v.rad * 0.5) stat(api, v, 'poison', 1.5, dmg, u); } return e < O.dur && !B.over; }); }
  // STORM: a bolt from the young one's jaws that leaps on from one to the next
  function storm(api, u, t, k) { const B = api.B, O = N.storm, hit = new Set(); let v = t, p = mouth(u, B, 2), w = 0, i = 0, m = pw(u) * O.dmg * k; if (!here(v)) v = api.nearest(u, foes(api, u, 240)); if (!v) return; api.S.play('zap');
    tick(api, (dt) => { w -= dt; if (w > 0) return true; if (!here(v)) return false; const q = [v.x, v.y - (v.alt || 0) - (v.z || 0) - v.spr.h * 0.5]; api.FX.bolt(p[0], p[1], q[0], q[1], STORM[3]); api.FX.bolt(p[0], p[1], q[0], q[1], STORM[2]); motes(api, v.x, v.y, v.y - q[1], 7, STORM, 90); hit.add(v); api.damage(u, v, m, { type: 'lightning', noStatus: true }); if (v.alive) api.stun(v, O.stun); if (i) api.S.play('zap');
      m *= O.keep; p = q; w = 0.09; if (++i > O.leaps) return false; const x = v.x, y = v.y; v = B.units.filter((s) => here(s) && s.team !== u.team && !hit.has(s) && Math.hypot(s.x - x, s.y - y) < O.reach).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; return !!v; }); }

  // where each of them looks
  const aimEmber = (api, u) => { const L = foes(api, u, N.ember.len + 20), v = thick(L, 40) || u.tgt || api.nearest(u, foes(api, u)); return v ? Math.atan2((v.y - u.y) / SQ, v.x - u.x) : u.face < 0 ? Math.PI : 0; };
  const aimVenom = (api, u) => { const L = foes(api, u, 330), far = L.reduce((m, v) => Math.max(m, api.dist(u, v)), 0); return thick(L.filter((v) => api.dist(u, v) > far * 0.45), N.venom.r, (v) => (api.rngd(v) ? 2 : 1)) || L[0]; };
  const aimStorm = (api, u) => { const L = foes(api, u, 250); return thick(L, N.storm.reach * 0.7, (v) => (v.big ? 0.8 : 1)) || L[0]; };
  const HEADS = [
    (api, u) => { if (!foes(api, u, N.ember.len + 26).length) return false; let a = aimEmber(api, u); api.faceTo(u, u.x + Math.cos(a) * 20); glow(api, u, 0, 'fire', 0.8); markFan(api, u.x, u.y, a, N.ember.half, N.ember.len, 0.8, 'fire'); let on = false; move(api, u, 'ember', 0.8, 0.75, (ap, me, el) => { if (!on && el >= 0.8) { on = true; ember(ap, me, a, N.ember, 0.6, 1); } }); return true; },
    (api, u) => { const v = aimVenom(api, u); if (!v) return false; const x = v.x, y = v.y; api.faceTo(u, x); glow(api, u, 1, 'venom', 0.75); markRing(api, x, y, N.venom.r, 0.95, 'venom'); let on = false; move(api, u, 'venom', 0.75, 0.5, (ap, me, el) => { if (!on && el >= 0.75) { on = true; venom(ap, me, x, y, 1); } }); return true; },
    (api, u) => { const v = aimStorm(api, u); if (!v) return false; api.faceTo(u, v.x); glow(api, u, 2, 'storm', 0.7); markRing(api, v.x, v.y, 13, 0.7, 'storm'); let on = false; move(api, u, 'storm', 0.7, 0.45, (ap, me, el) => { if (!on && el >= 0.7) { on = true; storm(ap, me, v, 1); } }); return true; }];
  AB.omvara_trine = (api, u) => { if (u.channel || !foes(api, u, 260).length) { u.mana = u.manaMax * 0.95; return; }
    const a = aimEmber(api, u), v = aimVenom(api, u), s = aimStorm(api, u), x = v ? v.x : u.x - 90, y = v ? v.y : u.y; api.faceTo(u, u.x + Math.cos(a) * 20); ['fire', 'venom', 'storm'].forEach((k, i) => glow(api, u, i, k, 1)); markFan(api, u.x, u.y, a, N.ember.half, N.ember.len, 1, 'fire'); markRing(api, x, y, N.venom.r, 1.15, 'venom'); if (s) markRing(api, s.x, s.y, 13, 1.15, 'storm');
    G.FinalBoss.say(api, u, 'trine'); api.text(u.x, headY(u) - 20, 'TRINE', PALE[3], 1.3); api.S.play('roar'); let n = 0; move(api, u, 'trine', 1, 0.95, (ap, me, el) => { if (n === 0 && el >= 1) { n = 1; ember(ap, me, a, N.ember, 0.6, N.trine); venom(ap, me, x, y, N.trine); } if (n === 1 && el >= 1.15) { n = 2; storm(ap, me, s, N.trine); shake(ap, 7); } }); u._brCd = Math.max(u._brCd || 0, N.every[0] + 1.6); };

  // ======================================================================================
  // THE BROOD
  // ======================================================================================
  const inField = (api, x, y, m = 14) => { const T = api.T, X1 = Math.min(T.wallX || 1e9, T.baseAt ? T.baseAt(y) : 1e9, (T.W || 640) - 8) - m; return [cl(x, (T.campX || 0) + m, X1), cl(y, (T.Y0 != null ? T.Y0 : 34) + 20, (T.Y1 != null ? T.Y1 : (T.H || 272) - 10) - 4)]; };
  function clutch(api, u) { let laid = false; api.text(u.x, headY(u) - 20, 'WAKE, LITTLE ONES', PALE[3], 1.25); G.FinalBoss.say(api, u, 'brood');
    move(api, u, 'brood', 0.8, 0.6, (ap, me, el) => { if (laid || el < 0.8) return; laid = true; for (let i = 0; i < N.eggs; i++) { const s = i - (N.eggs - 1) / 2, [x, y] = inField(ap, me.x - me.face * (8 + 16 * (1 - Math.abs(s))), me.y + (s || 0.62 * (me.y > 150 ? -1 : 1)) * 42), e = ap.summon(me, 'omvara_egg', 1, x, y, {}); if (!e) continue; e.pin = [x, y]; ap.FX.dust(x, y, 6); motes(ap, x, y, 8, 8, PALE, 40); } ap.S.play('thud'); shake(ap, 4); }); }
  PS.omvara_egg = {
    onStart(api, u) { u.stunImm = true; u._t = 0; u.atkT = 1e6; if (!u.pin) u.pin = [u.x, u.y]; },
    onTick(api, u, dt) { u.atkT = 1e6; u.pend = null; if (G.still(u)) return; /* (nothing stirs in it: js/fx.js G.still) */ u._t += dt; const q = u._t / N.hatch, st = q < 0.35 ? 0 : q < 0.6 ? 1 : q < 0.82 ? 2 : 3, beat = (u._t * (1.2 + q * 3.4)) % 1 < 0.4 ? 1 : 0; // (the light in it beats faster)
      if (G.Hy && (st !== u._st || beat !== u._bt)) { if (st > (u._st || 0)) api.S.play('snap'); u._st = st; u._bt = beat; const p = eggPic(st, beat), f = { c: p.c, ax: p.ax, ay: p.ay, h: p.ay, face: { x: p.ax, y: p.ay * 0.4, r: 5 } }; u.spr = Object.assign({}, u.spr, { walk: u.spr.walk.map(() => f), atk: (u.spr.atk || []).map(() => f) }); }
      if (q < 1 || u._hatched) return; u._hatched = true; const x = u.x, y = u.y, o = u.owner; api.S.play('splat'); api.S.play('shriek'); shell(api, x, y); const w = api.summon(o && o.alive ? o : null, 'omvara_whelp', 1, x, y, { team: u.team }); if (w) { w.owner = o || null; w.z = 1; w.vz = 90; api.text(x, y - 30, 'HATCHED', PALE[3], 0.9); } u.alive = false; u.hp = 0; u.gone = 'hatched'; },
    onDeath(api, u) { shell(api, u.x, u.y); api.S.play('splat'); return 'vanish'; } };
  const shell = (api, x, y) => { motes(api, x, y, 10, 12, PALE, 70); const P = api.B.parts; for (let i = 0; i < 12 && P && P.length < 1200; i++) { const a = Math.random() * TAU; P.push({ k: 'gib', x, y, z: rr(4, 18), vx: Math.cos(a) * rr(20, 70), vy: Math.sin(a) * rr(8, 30), vz: rr(40, 110), life: 3, c: ['#1c4a58', '#2f6e78', '#b8d8cc'][i % 3], w: 2, h: i % 2 ? 1 : 2, g: 320, bounce: 1, dry: true }); } };
  // her brood answers: a pair of wyrmsworn the first time, then whelps
  function call(api, u) { const mine = api.B.units.filter((v) => here(v) && v.owner === u).length; if (mine > 5) return; const L = u._called ? ['omvara_whelp', 'omvara_whelp', 'omvara_whelp'] : ['wyrmsworn', 'wyrmsworn', 'omvara_whelp']; u._called = true;
    L.filter((id) => G.UNITS[id]).forEach((id, i, a) => { const [x, y] = inField(api, u.x + u.face * 26, u.y + (i - (a.length - 1) / 2) * 38), w = api.summon(u, id, id === 'wyrmsworn' ? 2 : 1, x, y, {}); if (w) { w.z = 24; w.vz = 0; motes(api, x, y, 10, 8, PALE, 40); } }); G.FinalBoss.say(api, u, 'call'); api.text(u.x, headY(u) - 20, 'COME TO ME', PALE[3], 1.25); api.S.play('roar'); api.FX.ring(u.x, u.y, 80, PALE[2]); }
  // a crowd at her back: her tail comes round
  function tail(api, u) { const O = N.tail, bx = u.x - u.face * u.rad * 0.9, L = foes(api, u).filter((v) => !api.flying(v) && flat(bx, u.y, v.x, v.y) < O.r + v.rad && (v.x - u.x) * u.face < u.rad * 0.4); if (L.length < 3) return false; api.aoe(u, 'tail', 0.34); u.atkT = Math.max(u.atkT, 0.9); let t = 0; tick(api, (dt) => { if (!u.alive) return false; if ((t += dt) < 0.34) return true; api.aoeLand(u, 'tail'); api.S.play('swish'); api.FX.dust(bx, u.y, 12); shake(api, 4); for (const v of api.enemies(u)) if (here(v) && !api.flying(v) && flat(bx, u.y, v.x, v.y) < O.r + v.rad && (v.x - u.x) * u.face < u.rad * 0.4) api.damage(u, v, pw(u) * O.dmg, { knock: 46 }); return false; }); return true; }
  // nothing holds the First Mother for long
  const free = (u) => { const s = u.status; u.grabCD = 9; /* (she never takes anybody in her jaws as other big ones do: they would hang there through a whole breath) */ if (s.frozen > 0) { s.frozen = 0; u.stun = 0; } if (s.frost && s.frost.stacks && s.frost.stacks.length > 1) s.frost.stacks.length = 1; if (u.charm) { u.team = u.charm.team; u.charm = null; u.tgt = null; } };
  const splash = (api, u, t, r, mul) => { if (!t) return; for (const v of api.enemies(u)) if (v !== t && here(v) && !api.flying(v) && Math.hypot(v.x - t.x, v.y - t.y) < r + v.rad) api.damage(u, v, pw(u) * mul, { knock: 24 }); };

  PS.omvara = {
    onStart(api, u) { u.stunImm = true; u._hd = 0; u._brCd = 2.6; u._cl = 0; u._tw = 0; },
    onTick(api, u, dt) { free(u); u._brCd -= dt; u._tw -= dt; if (u.channel || !api.B.started) return; const h = u.hp / u.maxhp;
      if (u._cl < (h < 1 / 3 ? 2 : h < 2 / 3 ? 1 : 0)) { u._cl++; u._brCd = Math.max(u._brCd, 2.6); clutch(api, u); return; }
      if (u._tw <= 0 && !u.pend && tail(api, u)) { u._tw = 4; return; }
      if (u._brCd > 0 || u.pend || u.mana >= u.manaMax) return; for (let i = 0; i < 3; i++) { const k = (u._hd + i) % 3; if (HEADS[k](api, u)) { u._hd = (k + 1) % 3; u._brCd = N.every[1] + (N.every[0] - N.every[1]) * h; return; } } u._brCd = 0.4; },
    onHit(api, u, t) { splash(api, u, t, 20, 0.35); },
    onDeath(api, u) { // she doesn't die: her heads sink one after the other, until...
      const B = api.B; B.finalFall = { x: u.x, y: u.y, face: u.face, t: 0, spr: u.spr, id: ID }; for (const e of B.units) if (e.alive && e.def.id === 'omvara_egg') { e.hp = 0; e.alive = false; e.gone = 'cold'; shell(api, e.x, e.y); } // (the eggs go cold with her)
      api.FX.ring(u.x, u.y, 60, PALE[2]); motes(api, u.x, u.y, u.spr.h * 0.5, 30, PALE, 70); api.FX.dust(u.x, u.y, 30); api.text(u.x, headY(u) - 24, 'OMVARA SLEEPS...', '#d8f0e8', 1.4); api.S.play('roar'); shake(api, 10); return 'vanish'; } };

  // ======================================================================================
  // UNBOUND: dive, stand, breath, stand, dive ...; tempest at full mana
  // ======================================================================================
  function dive(api, u) { const O = N.dive, L = foes(api, u), T = api.T, v = thick(L, 44) || L[0]; if (!v) return false;
    const X0 = (T.campX || 0) + u.rad + 48, X1 = inField(api, 1e9, u.y, u.rad + 10)[0], dir = u.x > (X0 + X1) / 2 ? -1 : 1, ex = dir < 0 ? X0 : X1, sx = u.x, sy = u.y, run = Math.abs(ex - sx); if (run < 120) return false; let sl = (v.y - sy) / Math.max(40, Math.abs(v.x - sx)); sl = cl(sl, -0.42, 0.42); const ey = Math.max(26 + u.def.tall, inField(api, ex, sy + sl * run)[1]), len = Math.hypot(ex - sx, ey - sy), dx = (ex - sx) / len, dy = (ey - sy) / len, fly = len / O.speed, t0 = api.B.time, hitS = new Set(); let said = false;
    // the line on the ground: a broad band with arrows running along it
    ground(api, (c, bt) => { const e = bt - t0; if (e > O.warn + fly || !u.alive || bt < t0) return false; const h = O.half; c.save(); c.translate(sx, sy); c.transform(dx, dy, -dy * SQ, Math.abs(dx) * SQ + 0.2, 0, 0); const a = Math.min(1, e / 0.2), gone = e > O.warn ? (e - O.warn) / fly * len : 0; c.globalAlpha = 0.2 * a; c.fillStyle = PALE[1]; c.fillRect(gone, -h, len - gone, h * 2); c.globalAlpha = 0.85 * a; c.fillStyle = PALE[3]; c.fillRect(gone, -h, len - gone, 1); c.fillRect(gone, h - 1, len - gone, 1); c.globalAlpha = 0.55 * a; c.fillStyle = PALE[2]; for (let s = (e * 150) % 34; s < len; s += 34) if (s > gone) { c.beginPath(); c.moveTo(s, -h * 0.55); c.lineTo(s + 11, 0); c.lineTo(s, h * 0.55); c.lineTo(s + 4, h * 0.55); c.lineTo(s + 15, 0); c.lineTo(s + 4, -h * 0.55); c.closePath(); c.fill(); } c.restore(); return true; });
    api.faceTo(u, ex); u.pend = null; u._om = { name: 'coil', end: O.warn + fly + 0.45 }; api.aoe(u, 'coil', O.warn * 0.55, O.warn * 0.45); api.S.play('creak'); u.atkT = Math.max(u.atkT, O.warn + fly + 0.7);
    api.channel(u, O.warn + fly + 0.4, (ap, me, dt, el) => { if (el < O.warn) return; // (her pictures carry her into the air; u.z stays 0: a body with height falls, and its own moves stand still meanwhile)
      const q = Math.min(1, (el - O.warn) / fly);
      if (!said) { said = true; ap.aoe(me, 'dive', fly * 0.5, fly * 0.5); ap.S.play('whoosh'); ap.S.play('roar'); shake(ap, 6); }
      if (q < 1) { me.x = sx + (ex - sx) * q; me.y = sy + (ey - sy) * q; me.vx = me.vy = 0; if (Math.random() < dt * 40) ap.FX.dust(me.x - dx * 20, me.y + rr(-14, 14), 2);
        for (const w of ap.enemies(me)) { if (hitS.has(w) || !here(w)) continue; const ax = w.x - me.x, ay = (w.y - me.y) / SQ, al = ax * dx + ay * dy, ac = Math.abs(ax * dy - ay * dx); if (Math.abs(al) > 24 + w.rad || ac > O.half + w.rad * 0.6) continue; hitS.add(w); ap.damage(me, w, pw(me) * O.dmg, { noStatus: true }); if (!w.alive || !light(w)) continue; const s = Math.sign(ax * -dy + ay * dx) || 1, sm = (w.wrad || w.rad) < 9; ap.toss(me, w, dx * (sm ? 210 : 90) - dy * s * 60, dy * (sm ? 150 : 60) + dx * s * 46, sm ? 120 : 80); } } // (the small are swept along with her a little)
      else if (!me._down) { me._down = true; ap.FX.landing ? ap.FX.landing(me) : ap.FX.dust(me.x, me.y, 20); shake(ap, 8); ap.S.play('boom'); ap.faceTo(me, me.x - dir * 20); } }); u.channel.foot = true; u._down = false; return true; }
  // one long breath, swept slowly across everything before her
  function longBreath(api, u) { const L = foes(api, u, N.breath.len + 10); if (!L.length) return false; const v = thick(L, 60), a = Math.atan2((v.y - u.y) / SQ, v.x - u.x); api.faceTo(u, u.x + Math.cos(a) * 20); glow(api, u, 0, 'pale', 1); markFan(api, u.x, u.y, a, N.breath.half, N.breath.len, 1, 'pale'); let on = false; move(api, u, 'breath', 1, 1.35, (ap, me, el) => { if (!on && el >= 1) { on = true; ember(ap, me, a, N.breath, 1.15, 1, 'pale'); } }); return true; }
  // TEMPEST: fire, bolts and venom rain come down round her on marked ground, wave after wave, never on all of it
  AB.omvara_tempest = (api, u) => { if (u.channel || !foes(api, u, N.tempest.reach + 30).length) { u.mana = u.manaMax * 0.95; return; } const O = N.tempest, step = 0.72; let w = 0; G.FinalBoss.say(api, u, 'tempest'); api.text(u.x, headY(u) - 22, 'TEMPEST', PALE[3], 1.4); api.S.play('roar'); shake(api, 5); [0, 1].forEach(() => glow(api, u, 0, 'pale', 0.8));
    move(api, u, 'tempest', 0.8, O.waves * step + O.warn * 0.5, (ap, me, el) => { if (w < O.waves && el >= 0.35 + w * step) wave(ap, me, w++, O); }); u._cd = Math.max(u._cd || 0, 3.4); };
  function wave(api, u, w, O) { const L = foes(api, u, O.reach), spots = [], far = (x, y) => spots.every(([a, b]) => flat(a, b, x, y) > O.r * 2.35); for (let g = 0; g < 60 && spots.length < O.n; g++) { let x, y; if (g < 14 && L.length && spots.length < O.n * 0.6) { const v = L[Math.floor(api.R() * L.length)]; x = v.x; y = v.y; } else { const a = api.R() * TAU, d = u.rad + 20 + api.R() * (O.reach - u.rad - 30); x = u.x + Math.cos(a) * d; y = u.y + Math.sin(a) * d * SQ; } const q = inField(api, x, y, 6); if (Math.abs(q[0] - x) + Math.abs(q[1] - y) < 3 && far(x, y)) spots.push([x, y]); } // (well apart: there is always room between them)
    spots.forEach(([x, y], i) => { const kind = ['fire', 'storm', 'venom'][(i + w) % 3], wait = O.warn + i * 0.05, t0 = api.B.time; markRing(api, x, y, O.r, wait, kind);
      if (kind !== 'storm') (api.B.airFx || (api.B.airFx = [])).push({ draw(c, bt) { const e = (bt - t0 - wait + 0.3) / 0.3; if (e >= 1 || bt < t0) return false; if (e > 0) for (let k = 3; k >= 0; k--) blit(c, puff(kind, k, (i + k) % 4, 9 - k), x + k * 5, y - (1 - e) * 170 - k * 11); return true; } });
      tick(api, () => { if (api.B.over) return false; if (api.B.time - t0 < wait) return true; strike(api, u, x, y, O, kind); return false; }); }); }
  function strike(api, u, x, y, O, kind) { const L = api.enemies(u).filter((v) => here(v) && flat(x, y, v.x, v.y) < O.r + v.rad * 0.6), src = u.alive ? u : null, m = u.atk * u.ap, t0 = api.B.time;
    if (kind === 'storm') { api.FX.bolt(x + rr(-12, 12), y - 200, x, y, STORM[3]); api.FX.bolt(x + rr(-12, 12), y - 200, x, y, STORM[4]); motes(api, x, y, 2, 9, STORM, 110); api.S.play('zap'); for (const v of L) { api.damage(src, v, m * O.bolt, { type: 'lightning', noStatus: true }); if (v.alive) api.stun(v, 0.4); } return; }
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, d = O.r * (0.35 + 0.5 * hash(i, w0(x))); sorted(api, y + Math.sin(a) * d * SQ + 1, (c, bt) => { const e = (bt - t0) / 0.5; if (e < 0 || e >= 1) return; blit(c, puff(kind, Math.min(AGES - 1, Math.floor(e * AGES)), i % 4, 8), x + Math.cos(a) * d * ez(e * 2.4), y + Math.sin(a) * d * SQ * ez(e * 2.4) - 5 - e * 14); }, (bt) => bt - t0 > 0.5); }
    if (kind === 'fire') { api.S.play('boom'); if (api.T.scorch) api.T.scorch(x, y, 10); if (api.T.ignite) api.T.ignite(x, y, 10, 0.5); for (const v of L) { api.damage(src, v, m * O.fire, { type: 'fire', noStatus: true }); stat(api, v, 'burn', 2.5, m * 0.09, u); } } else { api.S.play('splat'); for (const v of L) { api.damage(src, v, m * O.fire * 0.6, { type: 'poison', noStatus: true }); stat(api, v, 'poison', 4, m * O.rain, u); } } }
  const w0 = (x) => Math.round(x) & 63;
  PS.omvara2 = {
    onStart(api, u) { u.stunImm = true; u._cd = 2.4; u._st = 0; u._cl = 0; u._tw = 0; },
    onTick(api, u, dt) { free(u); u._cd -= dt; u._tw -= dt; if (api.R() < dt * 9) motes(api, u.x + rr(-1, 1) * u.rad, u.y, u.spr.h * rr(0.2, 0.7), 1, PALE, 14); if (u.channel || !api.B.started) return; const h = u.hp / u.maxhp;
      if (u._cl < (h < 0.36 ? 2 : h < 0.72 ? 1 : 0)) { u._cl++; u._cd = Math.max(u._cd, 2); let on = false; move(api, u, 'roar', 0.5, 0.5, (ap, me, el) => { if (!on && el >= 0.5) { on = true; call(ap, me); } }); return; }
      if (u._tw <= 0 && !u.pend && tail(api, u)) { u._tw = 4; return; } if (u._cd > 0 || u.pend) return; const k = u._st % 2; u._st++; if ((k ? longBreath(api, u) || dive(api, u) : dive(api, u) || longBreath(api, u))) u._cd = N.rest + (u._om ? u._om.end : 1); else u._cd = 0.5; }, // (N.rest: how long she stands within everybody's reach)
    onHit(api, u, t) { splash(api, u, t, 26, 0.45); },
    onDeath(api, u) { api.FX.ring(u.x, u.y, 90, PALE[2]); api.FX.ring(u.x, u.y, 60, PALE[4]); motes(api, u.x, u.y, u.spr.h * 0.5, 60, PALE, 120); api.FX.explosion(u.x, u.y, 36); for (const e of api.B.units) if (e.alive && e.def.id === 'omvara_egg') { e.hp = 0; e.alive = false; e.gone = 'cold'; } api.text(u.x, headY(u) - 26, 'THE FIRST MOTHER RESTS', '#ffffff', 1.6); api.S.play('roar'); api.S.play('boom'); shake(api, 14); return false; } };

  // ======================================================================================
  // THE SECOND PHASE, THE JAW, THE HUSK
  // ======================================================================================
  function revive(B, o = {}) { if (!B || !B.api) return null; const d = B.units.find((u) => u.def && u.def.id === ID), f = B.finalFall || (d ? { x: d.x, y: d.y, face: d.face } : { x: (B.T.W || 640) - 90, y: (B.T.H || 272) / 2, face: -1 }), u = B.api.summon(null, ID2, 1, f.x, f.y, { team: 1 }); if (!u) return null;
    u.summoned = false; u.card.boss = true; u.card.uid = 'boss2'; u.face = f.face || -1; u.mana = u.manaMax * 0.3; B.finalFall = null; B.finalPhase = 2; B.over = false; B.winner = -1; B.endT = 0; B.sdShift = B.time; // (the overtime clock starts over)
    const api = B.api; api.FX.ring(u.x, u.y, 96, PALE[2]); api.FX.ring(u.x, u.y, 64, PALE[4]); motes(api, u.x, u.y, 6, 60, PALE, 130); /* (no crater: he got to his feet, he did not come out of the ground) */ api.text(u.x, u.y - u.spr.h - 30, 'OMVARA UNBOUND', PALE[3], 1.8); api.S.play('roar'); api.S.play('boom'); shake(api, 16);
    for (const v of api.enemies(u)) if (v.alive && Math.hypot(v.x - u.x, v.y - u.y) < 70 + v.rad && !v.big) { const q = Math.hypot(v.x - u.x, v.y - u.y) || 1; v.vx = (v.x - u.x) / q * 160; v.vy = (v.y - u.y) / q * 60; v.vz = 40; }
    if (!o.quiet && G.setMusic) G.setMusic('final'); return u; }

  const lin = (t, a, b) => cl((t - a) / (b - a), 0, 1);
  // the husk lies where she fell, until she gets up again
  const picOf = (key, pose) => { const E = G.Eight; return E && E.lives(key) ? E.frame(key, 1, 'e', pose) : null; };
  function drawWorld(c, t, ctl, B) { const f = B.finalFall, r = ctl.rise; if (!f) return true; const flip = (f.face || -1) < 0 ? -1 : 1, X = Math.round(f.x), Y = Math.round(f.y), ownS = G.Eight && G.Eight.lives(ID), sink = ez(f.t / 1.4), s = Math.min(0.96, (Math.floor(sink * 12) + 0.5) / 12), fr = f.spr && ((ownS && picOf(ID, { aoe: 'fall', s, k: Math.floor(s * 9) })) || f.spr.walk[0]); f.fr = fr;
    if (fr && !r) { c.save(); c.translate(X, Y); c.scale(flip, 1); if (!ownS) c.scale(1, 1 - 0.34 * sink); c.drawImage(fr.c, -Math.round(fr.ax), -Math.round(fr.ay)); const T2 = G.tintOf && G.tintOf(fr.c, '#0a1a20'); if (T2) { c.globalAlpha = 0.3 + 0.3 * Math.min(1, f.t); c.drawImage(T2, -Math.round(fr.ax), -Math.round(fr.ay)); } c.restore(); }
    if (r) { const Q = { husk: '#0a1a20', tint: PALE[3], a: PALE[2], b: PALE[1], core: PALE[4] || '#ffffff', ring: PALE[3] }; G.FinalBoss.riseGlow(c, t, f, r, Q); if (!r.spawned) G.FinalBoss.standUp(c, t, f, r, 'omvara2', Q); } // (she gets up again: js/finalboss.js)
    return true; }
  const riseFx = (api, f, dt) => { if (Math.random() < dt * 40) motes(api, f.x + rr(-26, 26), f.y + rr(-6, 6), 3, 1, PALE, 30); };

  // ======================================================================================
  // ARMIES, THE CONTROLLER, THE REGISTRY ENTRY
  // ======================================================================================
  const POOL = ['kobolds', 'kobold_slingers', 'dragonfolk', 'dragonfolk', 'drakebrute', 'wyrmsworn', 'drake_rider', 'wyvern'];
  function army(st) { const s = G.Run && G.Run.s; if (s && s[PK] === 2) return army2(); return G.FinalBoss.demonArmy(st, { race: 'Dragonkind', pool: POOL, core: [['drakebrute', 2], ['kobolds', 2]], budget: TUNE.budget, maxCost: 5, boss: ID }); }
  // after a reload in the second phase: her last form and a few of her brood
  function army2() { const a = [{ card: { id: ID2, kind: 'unit', tier: 1, boss: true, uid: 'boss2' }, x: G.BOSS_X, y: 146 }]; [['drakebrute', 2, 440, 146], ['dragonfolk', 2, 460, 92], ['dragonfolk', 2, 460, 200]].forEach(([id, tier, x, y], i) => { if (G.UNITS[id]) a.push({ card: { id, kind: 'unit', tier, uid: 'e' + i }, x, y }); }); return a; }
  function scene(getB, s, restart) { addWords(); const ctl = G.FinalBoss.controller(getB, s, restart, { phaseKey: PK, p1Key: P1K, revive, sprite2: 'omvara2', riseAt: 3.42, spawnAt: 2.2, col: { husk: '#0a1a20', a: PALE[2], b: PALE[1], core: '#ffffff', ring: PALE[3], tint: PALE[3] }, riseFx, cine: G.WinScenes.omvara, drawWorld }); API._ctl = ctl; return ctl; }
  const API = { id: ID, N, tune: TUNE, army, army2, scene, revive, eggPic, _ctl: null };
  G.FinalBoss.register({ id: ID, name: 'Omvara, the First Mother', unit: ID, unit2: ID2, race: 'Dragonkind', phaseKey: PK, p1Key: P1K, voice: 'omvara', lord: 'Empress', fallLine: 'Omvara falls, and every dragon in the world lifts its head, and looks at you.', tune: TUNE, army, army2, scene, revive, handSprite: (closed) => API.jaw(closed ? 0 : 1).c, // (js/eight/omvara.js)
    api: API });
  G.Omvara = API;
})();
