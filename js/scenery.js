// ===== WARCAMP — the enemy's side of the field (right edge), in the same side-on / three-quarter view as our camp =====
// normal battles: the enemy's war camp, dressed for whoever holds it (raider canvas, orc hides, goblin junk huts, elven
//   pavilions, the dead's rag tents, a demon war-camp, kobold hide yurts; wild beasts have no camp, just their lair litter)
// tame (beast den): the field's right edge is a cliff wall, and the beasts came out of a natural cave hole in its face,
//   dressed for the land (moss and vines, snow and icicles, crystals, lava seams, slime...), bones and claw marks at the mouth
// boss: a castle unique to the boss wave (and to each final boss), more ominous than a fortress: glowing windows,
//   smoke, braziers, banners
// Every piece is a cached sprite y-sorted with the units (T.drawables), plus one ground layer drawn under everyone; all of
// it stands behind the enemy's deployment (x > ~590 on a 640-wide field), so the army always reads in front of it.
//   (a legendary beast's hideout, in place of the cave: js/lairs.js)
//   G.sceneFor(kind, enemies, stage)  -> { kind: 'camp'|'den'|'lair'|'castle', look } | null   (js/scenes.js, once per battle)
//   G.EnemyScenery(T, E)              -> { pieces, back(ctx, time), solids, clear }   (js/terrain.js hook)
(() => {
  const IMG = new G.TwoGen(400);
  const memo = (k, f) => { let v = IMG.get(k); if (!v) { v = f(); IMG.set(k, v); } return v; };
  const sh = (c, f) => G.Art.shade(c, f);
  const mk = (w, h, draw, fin) => { const Ar = G.Art, [c, g] = Ar.canvas(w, h), P = Ar.pen(g); draw(P, g, c); return fin === null ? c : Ar.finish(c, Object.assign({ seed: 7, noise: 0.06, grad: 0.08 }, fin || {})); };

  // ---------------------------------------------------------------- what stands on the enemy's side
  const RACE_CAMP = { Humans: 'raider', Angels: 'raider', Constructs: 'raider', Merfolk: 'raider', Orcs: 'orc', Giants: 'orc', Goblins: 'goblin', Elves: 'elf',
    Undead: 'undead', Demons: 'demon', Dragonkind: 'dragon', Beasts: 'wild', Plants: 'wild', Aberrations: 'wild' };
  const WAVE_LOOK = {
    'The Goblin Warband': 'goblinfort', 'Under the Troll Bridge': 'trollbridge', 'The Glade Wardens': 'grove',
    'The Long Winter Pack': 'icecrag', 'Frost Raiders': 'frosthall', 'The Howling Barrow': 'barrow',
    'Wings of Cinder': 'roost', "The Forge-Lord's March": 'forge', 'The Ashen Clans': 'orcfort',
    'The Many-Eyed Court': 'eyetower', "The Goblin King's Hall": 'goblinhall', 'Brood of the Deep': 'webcrag',
    "The Glacier's Heart": 'icespire', 'Court of the Frost Jarl': 'frosthall', 'The Long Wake': 'deathkeep', 'The Frozen Crown': 'deathkeep', /* (its name in saves before 0.9.127) */
    'The Molten Heart': 'forge', 'The Foundry Giants': 'forge', 'The Hound Master': 'kennel',
    "The Pit's Vanguard": 'hellgate', 'The Chained Host': 'hellgate', 'Black Wings Over Avernus': 'roost',
    'The Bone Tide': 'necropolis', 'The Night Court': 'gothic', 'The Styx Serpent': 'sunken',
    'The Overgrown Garden': 'grove', 'The Rotting Garden': 'grove', 'The Drowned Wood': 'sunken',
  };
  const STAGE_LOOK = ['goblinfort', 'frosthall', 'forge', 'goblinhall', 'icespire', 'forge', 'hellgate', 'gothic', 'bonekeep'];
  const FINAL_LOOK = { miasmar: 'bonekeep', vharzul: 'obsidian', chain_queen: 'chainpit', omvara: 'brood' };
  G.sceneFor = (kind, enemies, st) => {
    if (kind === 'battle' || kind === 'tutorial') {
      const w = {}; for (const e of enemies || []) { const d = e.card && G.UNITS[e.card.id]; if (!d) continue; w[d.race] = (w[d.race] || 0) + (d.armyCost || d.cost || 1) * (e.card.boss ? 1.5 : 1); }
      let best = null; for (const r in w) if (!best || w[r] > w[best]) best = r;
      return { kind: 'camp', look: RACE_CAMP[best] || 'raider' };
    }
    if (kind === 'tame') { const al = enemies && (enemies.find((e) => e.card && e.card.boss) || enemies[0]), id = al && al.card && al.card.id, d = id && G.UNITS[id]; // a legendary beast has a hideout of its own (js/lairs.js), the others a cave
      return d && d.rarity === 'legendary' && G.Lairs && G.Lairs.has(id) ? { kind: 'lair', look: id } : { kind: 'den', look: 'den' }; }
    if (kind === 'boss') {
      const RN = G.Run, s = RN && RN.s;
      if (s && st >= G.BIOMES.length - 1) { const f = G.FinalBoss && G.FinalBoss.current ? G.FinalBoss.current(s) : RN.finalBoss ? RN.finalBoss() : null; return { kind: 'castle', look: FINAL_LOOK[f && f.id] || 'bonekeep' }; }
      const wv = RN && RN.bossWave ? RN.bossWave(st) : null;
      return { kind: 'castle', look: (wv && WAVE_LOOK[wv.name]) || STAGE_LOOK[G.landOf(st)] || 'hellgate' };
    }
    return null;
  };

  // ---------------------------------------------------------------- shared bits
  const BONE = '#e4d8bc', BONED = '#a8987a', INK = '#0c0806';
  const skull = (P, x, y, s = 1, eye = INK) => { P.e(x, y, 2.6 * s, 2.3 * s, BONE); P.r(x - 1.6 * s, y + 1.2 * s, 3.2 * s, 1.6 * s, BONE); P.px(x - s, y, eye); P.px(x + s, y, eye); if (s > 1.3) { P.px(x - s - 1, y, eye); P.px(x + s + 1, y, eye); } P.px(x, y + 2 * s, sh(BONE, -0.4)); };
  const bone = (P, x1, y1, x2, y2, w = 1.4) => { P.l(x1, y1, x2, y2, w, BONE); P.e(x1, y1, w * 0.9, w * 0.9, BONE); P.e(x2, y2, w * 0.9, w * 0.9, BONE); };
  const bannerCloth = (ctx, T, x, y, time, col, colD, mark, len = 12, ht = 10) => { // a cloth on a pole at (x, y = pole foot), streaming downwind
    const wd = T.windAt(time), dd = wd < 0 ? -1 : 1, st = Math.min(1.4, Math.abs(wd)), fph = time * 2.6 + 2.4 * T.windDir * T.windDrift(time) + x * 0.13;
    for (let i = 0; i < len; i++) { const wv = Math.sin(fph - i * 0.5) * (0.7 + st) * (i / len), xx = dd > 0 ? x + 2 + i : x - 1 - i;
      ctx.fillStyle = i < 2 ? colD : col; ctx.fillRect(xx, (y + wv) | 0, 1, ht - (i > len - 4 ? (i - (len - 4)) * 2 : 0));
      if (mark && i > 3 && i < 7) { ctx.fillStyle = mark; ctx.fillRect(xx, (y + 3 + wv) | 0, 1, 3); } }
  };
  const smoke = (ctx, x, y, time, n = 5, col = '#3a3434', a0 = 0.32, rise = 46, seed = 0) => {
    for (let k = 0; k < n; k++) { const ph = (time * 0.3 + k / n + seed) % 1; ctx.globalAlpha = (1 - ph) * a0; ctx.fillStyle = col;
      const s = 2 + ph * 6; ctx.fillRect((x + Math.sin(ph * 5 + k + seed * 7) * 3 + ph * 7 * (G.wind ? Math.sign(G.wind(time)) || 1 : 1) - s / 2) | 0, (y - ph * rise) | 0, s | 0, s | 0); }
    ctx.globalAlpha = 1;
  };

  // per-land rock and earth (dens, crags, castle bases)
  const ROCK = {
    lush: { rock: '#7a7468', dark: '#4e4a42', light: '#a8a294', top: '#5a8a3a', topL: '#76a84a' },
    snow: { rock: '#7e8a96', dark: '#56606c', light: '#b4c0cc', top: '#eef6fc', topL: '#ffffff' },
    ash: { rock: '#4a403a', dark: '#2a2420', light: '#6e625a', top: '#3a3028', topL: '#55473c' },
    cobble: { rock: '#5e5a6a', dark: '#3a3644', light: '#8a8698', top: '#4a4658', topL: '#625e72' },
    ice: { rock: '#7aa0bc', dark: '#4e7290', light: '#c4e4f6', top: '#e8f6ff', topL: '#ffffff' },
    magma: { rock: '#3a3036', dark: '#1e181c', light: '#5e5058', top: '#2a2226', topL: '#3e3238' },
    hell: { rock: '#6a2a1e', dark: '#3c140c', light: '#8e4232', top: '#4a1a12', topL: '#5e241a' },
    styx: { rock: '#3e3a44', dark: '#24202a', light: '#5e5866', top: '#2e3a2e', topL: '#3e4e3a' },
    throne: { rock: '#4e1a14', dark: '#2a0a08', light: '#743024', top: '#2a0a06', topL: '#3e140c' },
  };

  // ================================================================= the enemy camp
  const CAMP = {
    raider: { tent: '#cdb88c', tentD: '#9a865e', stripe: '#a8302a', flap: '#2a1a12', trim: '#6a2a1a', stake: '#6e4a2c', tip: '#d8b88a', ban: '#b8282a', banD: '#7a1414', mark: '#e8d8b0' },
    orc: { tent: '#7e6c40', tentD: '#56482a', flap: '#1a1208', trim: '#8a1a12', stake: '#5a4024', tip: BONE, ban: '#9a1a12', banD: '#5a0c08', mark: '#1a1210' },
    goblin: { tent: '#6a5a3a', tentD: '#4a3e28', flap: '#140e08', trim: '#3a2c1a', stake: '#5e4a30', tip: '#a88a5a', ban: '#a8281e', banD: '#6a140e', mark: '#d8d040' },
    elf: { tent: '#5e7a52', tentD: '#3e5a3a', flap: '#142014', trim: '#d8cc9c', stake: '#6a5232', tip: '#c8b07a', ban: '#8a2440', banD: '#5a1428', mark: '#e8dca8' },
    undead: { tent: '#3a3440', tentD: '#26222c', flap: '#08060a', trim: '#5a4e5e', stake: BONE, tip: '#fffaf0', ban: '#4a1418', banD: '#2a0a0c', mark: '#8affc0', fire: 'ghost' },
    demon: { tent: '#6e1c16', tentD: '#46100c', flap: '#140404', trim: '#2a0a08', stake: '#2a2228', tip: '#8a8288', ban: '#a01010', banD: '#5a0606', mark: '#1a0a0a' },
    dragon: { tent: '#8a4a32', tentD: '#5e3020', flap: '#1a0c08', trim: '#d8a040', stake: '#5a3a24', tip: BONE, ban: '#b0301a', banD: '#701a0c', mark: '#ffd040' },
    wild: {},
  };
  function campSpr(look, kind, sd, STYLE) {
    const K = CAMP[look], Rr = G.Art.rng(sd * 13 + 5), snow = STYLE === 'snow' || STYLE === 'ice', char = STYLE === 'ash' || STYLE === 'magma';
    if (kind === 'tent') {
      if (look === 'orc' || look === 'dragon') return mk(38, 30, (P) => { // a conical hide yurt: stitched hides over a pole frame, door to the left
        P.l(19, 4, 14, 0, 1.2, '#4a3220'); P.l(20, 4, 25, 0, 1.2, '#4a3220'); P.l(19, 3, 19, 0, 1.2, '#4a3220');
        P.p([[19, 3], [2, 28], [36, 28]], K.tent); P.p([[19, 3], [22, 28], [36, 28]], K.tentD);
        for (const [a, b, c2] of [[[19, 3], [8, 18], [14, 20]], [[19, 3], [26, 16], [30, 22]]]) P.p([a, b, c2], sh(K.tent, (Rr() - 0.5) * 0.18));
        for (let k = 0; k < 4; k++) { const x = 8 + k * 7; for (let y = 10; y < 27; y += 3) P.px(x + (y - 10) * (x < 19 ? -0.3 : 0.3), y, sh(K.tentD, -0.35)); } // stitching
        if (look === 'dragon') for (let y = 12; y < 27; y += 3) for (let x = 6 + (y % 2) * 2; x < 33; x += 4) if (Math.abs(x - 19) < (y - 3) * 0.68) P.px(x, y, sh(K.tent, -0.22)); // scale-hide
        P.r(4, 25, 30, 1, K.trim); // painted band
        P.e(10, 22, 4, 5.5, K.flap); P.r(6, 22, 8, 6, K.flap); P.l(6, 28, 9, 17, 1, sh(K.tent, 0.25)); // door, its flap thrown back
        if (look === 'orc') { P.l(4, 14, 11, 9, 1.8, BONE); P.l(16, 14, 9, 9, 1.8, BONE); P.px(4, 14, '#fffaf0'); P.px(16, 14, '#fffaf0'); skull(P, 10, 13, 0.9); } // crossed tusks, a skull
        else { P.e(10, 12, 4, 2.5, BONE); P.p([[6, 12], [3, 9], [7, 11]], BONE); P.p([[14, 12], [17, 9], [13, 11]], BONE); P.px(9, 12, INK); P.px(11, 12, INK); } // a drake's skull
        if (snow) { P.p([[19, 3], [12, 13], [26, 12]], '#f4faff'); P.e(19, 6, 3, 1.6, '#ffffff'); }
        if (char) { P.px(28, 24, '#ff6a1a'); P.px(30, 26, '#ffb040'); }
      }, { seed: sd, noise: 0.09 });
      if (look === 'goblin') return mk(36, 30, (P) => { // a junk lean-to: odd planks, a patched cloth roof, a stovepipe
        for (let x = 6; x < 31; x += 3) { const h = 15 + ((Rr() * 3) | 0); P.r(x, 29 - h, 3, h, sh(K.tent, (Rr() - 0.5) * 0.3)); P.r(x + 2, 29 - h, 1, h, sh(K.tent, -0.4)); }
        P.l(12, 16, 27, 26, 1.2, sh(K.tent, -0.3)); // a brace
        P.r(26, 0, 3, 11, '#4a4a52'); P.r(25, 0, 5, 2, '#5e5e66'); P.px(27, 4, '#2a2a30');
        const patch = ['#8a3a2a', '#5a6a3a', '#a88a4a', '#6a5a7a', '#7a6248'];
        P.p([[1, 15], [34, 6], [35, 11], [2, 19]], '#6a5a3a');
        for (let k = 0; k < 7; k++) { const x = 3 + k * 4.4, y = 15 - k * 1.25; P.p([[x, y], [x + 5, y - 1.4], [x + 5.4, y + 2.6], [x + 0.4, y + 3.8]], patch[(k + sd) % 5]); }
        for (let k = 0; k < 14; k++) P.px(3 + k * 2.3, 17.6 - k * 0.64, '#2a2014'); // stitches along the eave
        P.r(7, 20, 6, 9, K.flap); P.p([[7, 20], [13, 20], [10, 26]], '#7a3a2a'); // doorway, a rag over it
        P.l(33, 12, 33, 17, 0.8, '#2a2014'); P.e(33, 18, 1.3, 1.6, '#ffd060'); // a lantern on a hook
        if (snow) { P.p([[1, 14], [34, 5], [35, 7], [2, 16]], '#f4faff'); }
      }, { seed: sd, noise: 0.08 });
      if (look === 'elf') return mk(36, 30, (P) => { // a peaked pavilion: curved canopy, the door to the left, a gilt leaf finial
        P.p([[18, 3], [24, 1], [35, 23], [28, 27]], K.tentD);
        P.p([[18, 3], [14, 10], [9, 18], [4, 27], [28, 27], [25, 18], [21, 10]], K.tent);
        P.p([[18, 3], [21, 10], [25, 18], [28, 27], [20, 27], [19, 12]], sh(K.tent, -0.14));
        P.l(18, 3, 4, 27, 1, K.trim); P.l(18, 3, 28, 27, 1, K.trim); P.l(24, 1, 35, 23, 0.8, sh(K.trim, -0.2));
        P.e(14, 22, 4.5, 5, K.flap); P.r(9.5, 22, 9, 5, K.flap); P.l(9, 27, 13, 16, 1, K.trim);
        for (let k = 0; k < 5; k++) P.px(8 + k * 4, 25 - (k % 2), '#c8d890'); // a leaf hem
        P.l(18, 3, 18, 0, 1, '#c8a040'); P.p([[18, -1], [16, 2], [18, 3], [20, 2]], '#e8c860');
        if (snow) { P.l(18, 3, 9, 18, 2, '#f4faff'); P.l(24, 1, 30, 12, 2, '#f4faff'); }
      }, { seed: sd, noise: 0.06 });
      if (look === 'undead' || look === 'demon') return mk(36, 30, (P) => { // rag tent on crossed poles (bone for the dead, black iron for demons)
        const pole = look === 'undead' ? BONE : '#2a2228';
        P.p([[18, 4], [3, 28], [33, 27]], K.tent); P.p([[18, 4], [22, 27], [33, 27]], K.tentD);
        for (let x = 4; x < 33; x += 3) P.p([[x, 27], [x + 3, 27], [x + 1.5, 29.5]], x % 2 ? K.tent : K.tentD); // ragged hem
        for (let k = 0; k < 5; k++) P.px(8 + Rr() * 20, 12 + Rr() * 12, INK); // moth holes
        P.l(14, 0, 24, 28, 1.6, pole); P.l(23, 0, 11, 28, 1.6, pole); P.l(18, 0, 18, 6, 1.2, pole);
        P.p([[18, 12], [13, 28], [22, 28]], K.flap);
        if (look === 'undead') skull(P, 18, 4, 1.05, '#6af0a0'); else { P.p([[14, 3], [11, -1], [15, 1]], '#d8ccb4'); P.p([[22, 3], [25, -1], [21, 1]], '#d8ccb4'); P.e(18, 4, 3, 2, '#2a0a08'); P.px(17, 4, '#ff4a10'); P.px(19, 4, '#ff4a10'); }
        P.r(3, 25, 30, 1, K.trim);
        if (snow) P.l(18, 4, 8, 16, 2, '#f4faff');
      }, { seed: sd, noise: 0.08 });
      return mk(36, 28, (P) => { // raider: a canvas ridge tent, the front gable facing left (toward the field), striped
        P.p([[16, 6], [23, 2], [33, 19], [26, 26]], K.tentD); // the long side, away from the light
        P.p([[16, 6], [4, 26], [26, 26]], K.tent); P.p([[16, 6], [20, 26], [26, 26]], sh(K.tent, -0.13));
        P.p([[16, 6], [7, 26], [10, 26]], K.stripe); P.p([[16, 6], [17.5, 26], [20.5, 26]], sh(K.stripe, -0.12)); P.p([[23, 2], [30, 17], [32, 16]], sh(K.stripe, -0.25));
        P.p([[16, 12], [12, 26], [20, 26]], K.flap); P.p([[16, 12], [8.5, 26], [12, 26]], sh(K.tent, 0.2)); // the door, its flap tied back
        P.r(4, 24, 22, 2, K.trim); P.l(33, 19, 26, 26, 1.2, K.trim);
        P.l(16, 6, 16, 1, 1.2, '#5a3a22'); P.l(23, 2, 23, 0, 1, '#5a3a22'); P.p([[16, 1], [12, 2], [16, 3.4]], K.ban); // a pennant on the pole
        if (snow) { P.l(23, 2, 16, 6, 2.6, '#f4faff'); P.e(19, 5, 3.5, 1.6, '#f4faff'); P.e(28, 13, 2.6, 1.2, '#f4faff'); }
        if (char) { P.px(30, 21, '#ff6a1a'); P.px(9, 25, '#1a100c'); }
      }, { seed: sd, noise: 0.09 });
    }
    if (kind === 'stake') { const h = 11 + ((Rr() * 6) | 0); return mk(7, h + 6, (P) => {
      if (look === 'elf') { P.r(2, 3, 3, h + 1, K.stake); P.r(2, 3, 1, h + 1, sh(K.stake, 0.22)); P.e(3.5, 3, 1.8, 1.8, K.tip); return; } // carved posts, not spikes
      P.r(2, 4, 3, h, K.stake); P.r(2, 4, 1, h, sh(K.stake, 0.22)); P.p([[3.5, 0], [1.2, 4.6], [5.8, 4.6]], K.tip);
      if (look === 'undead') P.e(3.5, h + 3.5, 2.6, 1.6, K.stake); else P.r(2, 7 + Rr() * 4, 3, 1, char ? '#1a100c' : sh(K.stake, -0.3));
      if (snow) P.r(2, 4, 3, 1, '#f4faff');
    }, { seed: sd, noise: 0.1 }); }
    if (kind === 'spike') { // a stake slanting up and out toward OUR side (base at the right)
      const L = [14, 16, 12, 15][sd % 4], ang = [0.72, 0.8, 0.84, 0.76][sd % 4], w = Math.ceil(Math.cos(ang) * L) + 9;
      return mk(w, 16, (P) => { const bx = w - 5, by = 13, tx = bx - Math.cos(ang) * L, ty = by - Math.sin(ang) * L;
        P.l(bx, by, tx + 2.2, ty + 2.2, 2.6, K.stake); P.l(bx - 0.5, by - 1, tx + 2, ty + 1.6, 1, sh(K.stake, 0.25)); P.p([[tx, ty], [tx + 3.4, ty + 1.2], [tx + 1.6, ty + 3.6]], K.tip);
        const mound = snow ? '#d4e0ea' : '#6a4a2e'; P.e(bx - 0.5, by + 1, 4.2, 1.6, sh(mound, -0.3)); P.e(bx, by + 0.4, 3.6, 1.6, mound);
        if (snow) P.l(bx - 3, by - 2.5, tx + 5, ty + 4, 0.9, '#f4faff');
      }, { seed: sd, noise: 0.06, grad: 0 }); }
    if (kind === 'crates') return mk(20, 17, (P) => { const w = '#7a5634';
      for (const [x, y, ww, hh, f] of [[1, 8, 10, 8, 0], [10, 9, 9, 7, -0.1], [4, 1, 10, 8, 0.1]]) { P.r(x, y, ww, hh, sh(w, f)); P.r(x, y, ww, 1, sh(w, 0.28)); P.l(x, y, x + ww, y + hh, 1, sh(w, -0.35)); }
      if (snow) P.r(4, 1, 10, 2, '#f4faff'); }, { seed: sd, noise: 0.1 });
    if (kind === 'barrel') return mk(11, 13, (P) => { const w = '#6e4a2c'; P.r(1.5, 3, 8, 9, w); P.e(5.5, 3, 4, 1.8, sh(w, 0.25)); P.r(1.5, 5, 8, 1, '#3a3a40'); P.r(1.5, 9, 8, 1, '#3a3a40'); }, { seed: sd, noise: 0.08 });
    if (kind === 'rack') return mk(18, 20, (P) => { const w = look === 'undead' ? BONE : '#5a3a22'; // their weapon rack: blades and a red shield
      P.l(2, 7, 2, 19, 1.6, w); P.l(15, 7, 15, 19, 1.6, w); P.l(1, 9, 16, 9, 1.4, w);
      for (let k = 0; k < 3; k++) { const x = 4 + k * 4; P.l(x, 19, x + 2, 3, 1, '#6a4a2c'); P.p([[x + 1.1, 4], [x + 2, 0], [x + 2.9, 4]], look === 'orc' ? '#9a948a' : '#c8ccd4'); }
      P.e(9, 17, 3.2, 2.6, '#b8282a'); P.e(9, 17, 1.2, 1, look === 'orc' ? '#1a1210' : '#e8d8b0'); }, { seed: sd, noise: 0.06 });
    if (kind === 'skullpike') return mk(9, 26, (P) => { P.r(4, 6, 2, 20, '#5a4024'); P.r(4, 6, 1, 20, '#7a5a34'); skull(P, 5, 5, 1.1); P.l(1, 10, 8, 10, 0.8, '#6a1a12'); }, { seed: sd, noise: 0.05 });
    if (kind === 'drum') return mk(16, 16, (P) => { P.r(2, 5, 12, 10, '#6a3a22'); P.e(8, 5, 6, 2.4, '#c8b48a'); P.e(8, 5, 4, 1.2, '#b0a078'); for (let x = 3; x < 14; x += 3) P.l(x, 6, x + 1.5, 14, 0.8, '#d8c8a0'); P.l(12, 2, 15, -1, 1, '#5a3a22'); }, { seed: sd, noise: 0.07 });
    if (kind === 'junk') return mk(26, 16, (P) => { // a goblin junk heap: a cart wheel, a pot, planks, a broken shield
      P.e(13, 13, 12, 3.2, '#3a2e22'); P.l(2, 13, 20, 7, 2, '#7a5a3a'); P.l(5, 9, 22, 12, 1.6, '#6a4a2c');
      P.e(8, 8, 5, 5, '#5a3a22'); P.e(8, 8, 3.6, 3.6, '#3a2a1c'); for (let a = 0; a < 6.28; a += 1.05) P.l(8, 8, 8 + Math.cos(a) * 4, 8 + Math.sin(a) * 4, 0.8, '#7a5a3a');
      P.e(19, 10, 3.5, 3, '#5a5e66'); P.e(19, 8, 3, 1, '#2a2a30'); P.e(23, 12, 2.6, 2.2, '#9a2a22'); }, { seed: sd, noise: 0.08 });
    if (kind === 'grave') return mk(10, 14, (P) => { P.r(2, 3, 6, 11, '#6e6a72'); P.e(5, 3, 3, 2.4, '#6e6a72'); P.r(2, 3, 1, 11, '#8e8a92'); P.l(5, 5, 5, 9, 0.8, '#3a3640'); P.l(3.5, 6.5, 6.5, 6.5, 0.8, '#3a3640'); if (snow) P.e(5, 2, 3, 1.2, '#f4faff'); }, { seed: sd, noise: 0.08 });
    if (kind === 'bonepile') return mk(22, 12, (P) => { P.e(11, 10, 10, 2.5, '#3a2e26'); bone(P, 3, 9, 12, 6); bone(P, 8, 10, 18, 8); bone(P, 14, 6, 20, 10, 1.2); skull(P, 6, 6, 1); skull(P, 16, 5, 0.9); }, { seed: sd, noise: 0.06 });
    if (kind === 'hoard') return mk(20, 10, (P) => { P.e(10, 7, 9, 3.4, '#9a6a14'); P.e(10, 6, 7, 2.6, '#d8a020'); P.e(9, 4.6, 4, 1.6, '#ffd040'); for (let k = 0; k < 6; k++) P.px(4 + Rr() * 12, 4 + Rr() * 3, '#fff0a0'); P.r(15, 2, 3, 4, '#8a5a2a'); P.e(5, 6, 2, 1.4, '#c03030'); }, { seed: sd, noise: 0.04 });
    if (kind === 'dskull') return mk(14, 28, (P) => { P.r(6, 10, 2, 18, '#5a3a24'); P.e(7, 8, 5, 3.4, BONE); P.p([[2, 8], [-1, 3], [4, 6]], BONE); P.p([[12, 8], [15, 3], [10, 6]], BONE); P.p([[3, 10], [11, 10], [7, 14]], BONE); P.px(5, 7, INK); P.px(9, 7, INK); P.px(5, 7, '#ff6a1a'); }, { seed: sd, noise: 0.05 });
    if (kind === 'carcass') return mk(34, 18, (P) => { // a picked-clean ribcage and spine
      P.e(17, 15, 16, 3, '#3a2a22'); P.l(3, 14, 31, 12, 1.6, BONE);
      for (let k = 0; k < 7; k++) { const x = 7 + k * 3.4, hh = 9 - Math.abs(k - 3) * 0.9; P.l(x, 13.6 - k * 0.07, x - 2, 13 - hh, 1.1, k % 2 ? BONE : sh(BONE, -0.12)); }
      skull(P, 31, 11, 1.2); P.px(2, 14, BONED); }, { seed: sd, noise: 0.05 });
    if (kind === 'deadtree') return mk(24, 40, (P) => { const c = STYLE === 'lush' ? '#4a3a2a' : '#3a3030';
      P.l(12, 40, 11, 14, 3, c); P.l(11, 20, 4, 10, 1.6, c); P.l(11, 16, 19, 6, 1.6, c); P.l(5, 11, 2, 4, 1, c); P.l(18, 8, 22, 3, 1, c); P.l(11, 14, 12, 2, 1.2, c);
      P.l(12, 40, 6, 38, 1.4, c); P.l(12, 40, 18, 39, 1.4, c); if (snow) { P.l(11, 20, 5, 11, 1, '#f4faff'); P.l(11, 16, 18, 7, 1, '#f4faff'); } }, { seed: sd, noise: 0.06 });
    if (kind === 'rocks') return mk(26, 16, (P) => { const R0 = ROCK[STYLE] || ROCK.lush; P.e(9, 10, 8, 6, R0.rock); P.e(7, 8, 5, 3, R0.light); P.e(19, 12, 6, 4, sh(R0.rock, -0.1)); P.e(18, 10, 3.5, 2, R0.light); if (snow) { P.e(8, 5.5, 5, 1.8, '#f4faff'); P.e(18, 8.5, 3, 1.2, '#f4faff'); } }, { seed: sd, noise: 0.08 });
    if (kind === 'nest') return mk(20, 10, (P) => { P.e(10, 7, 9, 3, '#5a4028'); P.e(10, 6, 6, 2, '#2a1e14'); for (let k = 0; k < 14; k++) { const a = k / 14 * 6.28; P.l(10 + Math.cos(a) * 6, 6 + Math.sin(a) * 2.4, 10 + Math.cos(a + 0.6) * 9, 7 + Math.sin(a + 0.6) * 3, 0.8, '#7a5a38'); } bone(P, 4, 4, 9, 6, 1); P.e(12, 5, 1.6, 1.3, '#d8d0b8'); P.e(14.6, 5.6, 1.4, 1.2, '#c8c0a8'); }, { seed: sd, noise: 0.05 });
    if (kind === 'firering') return mk(22, 12, (P) => { P.e(11, 7, 8, 3.8, '#241a14'); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; P.e(11 + Math.cos(a) * 8.5, 7 + Math.sin(a) * 4, 1.9, 1.4, look === 'undead' ? BONE : '#6a6a72'); } P.l(5, 8, 17, 5, 2, '#5a3a22'); P.l(5, 5, 17, 8, 2, '#4a2e1a'); }, { seed: sd, noise: 0.08 });
    if (kind === 'lamp') return mk(10, 22, (P) => { P.r(4, 6, 2, 16, '#6a5232'); P.l(5, 6, 8, 4, 1, '#6a5232'); P.e(8, 7, 1.8, 2.2, '#e8f0c0'); P.px(8, 6, '#ffffff'); }, { seed: sd, noise: 0 });
    return null;
  }

  function buildCamp(T, E, look) {
    const { W, H, DX, DY, STYLE } = E, Rc = G.Art.rng((E.seed || 1) + 41), EX = W - 50, mid = 148 + DY / 2, gate0 = 131 + DY / 2, gate1 = 165 + DY / 2;
    const img = (k, sd) => memo(`ec:${look}:${STYLE}:${k}:${sd || 1}`, () => campSpr(look, k, sd || 1, STYLE));
    const K = CAMP[look], P = [];
    if (look === 'wild') { // beasts keep no camp: the litter of their lair at the edge of the field
      P.push({ k: 'deadtree', x: W - 16, y: 84 }, { k: 'carcass', x: W - 30, y: 118 + DY / 3 }, { k: 'rocks', x: W - 14, y: 160 + DY / 2 }, { k: 'bonepile', x: W - 34, y: 196 + DY * 0.8 }, { k: 'nest', x: W - 18, y: 226 + DY });
      if (STYLE === 'lush' || STYLE === 'styx') P.push({ k: 'deadtree', x: W - 6, y: 214 + DY, sd: 2 });
    } else {
      for (let y = 58; y <= 228 + DY; y += 5) { if (y > gate0 + 1 && y < gate1 - 1) continue; P.push({ k: 'stake', x: EX + 3 + (Rc() - 0.5) * 2, y, sd: 1 + ((Rc() * 7) | 0) }); }
      if (look !== 'elf') { let k = 0; for (let y = 66; y <= 222 + DY; y += 9, k++) { if (y > gate0 - 34 && y < gate1 + 30) continue; P.push({ k: 'spike', x: EX - 6 - (k % 2) * 3, y: y + 2, sd: 1 + (k % 4), right: true }); } }
      P.push({ k: 'tent', x: W - 21, y: 104, sd: 1 }, { k: 'tent', x: W - 23, y: 214 + DY, sd: 2 }, { k: 'fire', x: W - 24, y: 160 + DY / 2 }, { k: 'banner', x: W - 44, y: 88 });
      if (look === 'raider') P.push({ k: 'crates', x: W - 38, y: 128 + DY / 2 }, { k: 'barrel', x: W - 8, y: 132 + DY / 2 }, { k: 'rack', x: W - 38, y: 194 + DY });
      if (look === 'orc') P.push({ k: 'skullpike', x: W - 36, y: 128 + DY / 2 }, { k: 'drum', x: W - 9, y: 134 + DY / 2 }, { k: 'rack', x: W - 38, y: 194 + DY }, { k: 'skullpike', x: W - 8, y: 186 + DY });
      if (look === 'goblin') P.push({ k: 'junk', x: W - 36, y: 130 + DY / 2 }, { k: 'barrel', x: W - 8, y: 132 + DY / 2 }, { k: 'junk', x: W - 34, y: 196 + DY, sd: 2 });
      if (look === 'elf') P.push({ k: 'lamp', x: W - 38, y: 76 }, { k: 'lamp', x: W - 36, y: 196 + DY, sd: 2 }, { k: 'crates', x: W - 8, y: 134 + DY / 2 });
      if (look === 'undead') P.push({ k: 'grave', x: W - 36, y: 128 + DY / 2 }, { k: 'bonepile', x: W - 10, y: 134 + DY / 2 }, { k: 'grave', x: W - 38, y: 196 + DY, sd: 2 }, { k: 'skullpike', x: W - 8, y: 186 + DY });
      if (look === 'demon') P.push({ k: 'skullpike', x: W - 36, y: 128 + DY / 2 }, { k: 'brazier', x: W - 9, y: 134 + DY / 2 }, { k: 'rack', x: W - 38, y: 194 + DY });
      if (look === 'dragon') P.push({ k: 'hoard', x: W - 36, y: 130 + DY / 2 }, { k: 'dskull', x: W - 8, y: 134 + DY / 2 }, { k: 'barrel', x: W - 38, y: 194 + DY });
      if (STYLE !== 'lush' && STYLE !== 'snow') P.push({ k: 'torch', x: EX - 1, y: gate0 + 1 }, { k: 'torch', x: EX - 1, y: gate1 - 1 });
    }
    const fireCol = K.fire === 'ghost' || STYLE === 'styx' ? ['80,240,150', ['#3ac478', '#8affc0', '#e0fff0']] : ['255,150,60', null];
    const draw = (ctx, pc, time) => {
      if (pc.k === 'fire') { const im = img('firering', 1); ctx.drawImage(im, (pc.x - im.width / 2) | 0, (pc.y - im.height) | 0);
        E.glow(ctx, pc.x, pc.y - 6, 34 + Math.sin(time * 9 + 1) * 2, 0.32, fireCol[0]); flameC(ctx, E, pc.x, pc.y - 5, 1.4, time, 2, fireCol[1]);
        smoke(ctx, pc.x, pc.y - 12, time, 5, '#4a4444', 0.35, 40, 0.37); return; }
      if (pc.k === 'banner') { ctx.fillStyle = '#3a2618'; ctx.fillRect(pc.x, pc.y - 34, 2, 34); ctx.fillStyle = look === 'undead' ? BONE : '#8a8a92'; ctx.fillRect(pc.x - 1, pc.y - 36, 4, 2);
        bannerCloth(ctx, T, pc.x, pc.y - 33, time, K.ban, K.banD, K.mark, 14, 10); return; }
      if (pc.k === 'torch') { ctx.fillStyle = '#3a2618'; ctx.fillRect(pc.x, pc.y - 14, 2, 14); ctx.fillStyle = '#2a1a10'; ctx.fillRect(pc.x - 1, pc.y - 16, 4, 3);
        E.glow(ctx, pc.x + 1, pc.y - 18, 18, 0.28, fireCol[0]); flameC(ctx, E, pc.x + 1, pc.y - 15, 0.7, time, pc.y, fireCol[1]); return; }
      if (pc.k === 'brazier') { ctx.fillStyle = '#2a2228'; ctx.fillRect(pc.x - 4, pc.y - 9, 8, 3); ctx.fillRect(pc.x - 1, pc.y - 6, 2, 6); ctx.fillRect(pc.x - 3, pc.y - 1, 6, 1);
        E.glow(ctx, pc.x, pc.y - 11, 20, 0.3); flameC(ctx, E, pc.x, pc.y - 9, 0.8, time, pc.x); return; }
      const im = img(pc.k, pc.sd || 1); if (!im) return;
      if (pc.k === 'spike') { ctx.drawImage(im, (pc.x - im.width / 2) | 0, (pc.y - im.height) | 0); return; }
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(pc.x - 2, pc.y - 1, im.width * 0.4, 2.2, 0, 0, 7); ctx.fill();
      ctx.drawImage(im, (pc.x - im.width / 2) | 0, (pc.y - im.height) | 0);
      if (pc.k === 'lamp') E.glow(ctx, pc.x + 3, pc.y - 15, 14, 0.2 + Math.sin(time * 2 + pc.x) * 0.05, '200,255,170');
      if (pc.k === 'hoard' && ((time * 3 + pc.x) % 2) < 0.25) { ctx.fillStyle = '#ffffff'; ctx.fillRect((pc.x - 3) | 0, (pc.y - 6) | 0, 1, 1); }
    };
    // trodden ground inside the camp and a worn track out of its gate (drawn once, under everyone)
    const backCv = memo(`ecb:${look}:${STYLE}:${W}x${H}:${E.seed}`, () => { const [c, g] = G.Art.canvas(66, H), Pn = G.Art.pen(g), Rb = G.Art.rng((E.seed || 1) + 7), dirt = E.dirt;
      if (look !== 'wild') { for (let y = 50; y < H - 30; y += 2) for (let x = 0; x < 66; x += 2) { const d = (x - 18) + (Rb() - 0.5) * 10; if (d > 0 && Rb() < Math.min(0.75, d / 22)) { g.globalAlpha = 0.28 + Rb() * 0.2; Pn.r(x, y, 2, 2, dirt); } }
        g.globalAlpha = 0.4; for (let s = 0, x = 16, y = mid; s < 7; s++) { Pn.e(x, y, 5, 3, dirt); x -= 5; y += (Rb() - 0.5) * 3; } }
      else for (let k = 0; k < 40; k++) { g.globalAlpha = 0.25; Pn.e(30 + Rb() * 34, 60 + Rb() * (H - 100), 3 + Rb() * 4, 1.5 + Rb() * 2, dirt); }
      g.globalAlpha = 1; return c; });
    return { pieces: P.map((pc) => ({ y: pc.y, draw: (ctx, time) => draw(ctx, pc, time) })), back: (ctx) => ctx.drawImage(backCv, W - 66, 0),
      solids: look === 'wild' ? [] : [{ x0: EX + 1, x1: EX + 7, h: 24, side: -1, y0: 54, y1: 232 + DY, gap: [gate0, gate1] }],
      baseAt: look === 'wild' ? null : () => () => EX, // (their palisade is a wall to everyone, like ours)
      clear: { x0: EX - 14, y0: 54, y1: H - 26 } };
  }
  // a flame in a chosen palette (the terrain's own flame, or ghost-green for the dead)
  function flameC(ctx, E, x, y, s, time, ph, pal) {
    if (!pal) { E.flame(ctx, x, y, s, time, ph); return; }
    for (let k = 0; k < 5; k++) { const h = (3 + Math.sin(time * 13 + k * 1.9 + ph) * 1.6 + (k === 2 ? 3 : 0)) * s, fx = x + (k - 2) * 1.6 * s;
      ctx.fillStyle = pal[0]; ctx.fillRect(fx | 0, (y - h) | 0, Math.ceil(1.6 * s), Math.ceil(h)); ctx.fillStyle = pal[1]; ctx.fillRect(fx | 0, (y - h * 0.6) | 0, Math.ceil(1.6 * s), Math.ceil(h * 0.6)); }
    ctx.fillStyle = pal[2]; ctx.fillRect((x - 1) | 0, (y - 2.5 * s) | 0, 2, Math.ceil(2 * s));
  }

  // ================================================================= the beast den: a cave hole in a cliff wall
  // The field's right edge is one continuous cliff wall, drawn the way the fortress's curtain wall is: its face toward the
  // field seen square on, running the whole height of the field, with rock beds and ledges, cracks, a lit jagged rim and
  // fallen scree at its foot. Half-way down, a buttress of the cliff swells out toward the field, and at its foot opens
  // the cave the beasts came out of: a natural, irregular hole falling away into the dark, a few points of rock hanging
  // from its brow, bones and claw marks round it. One cached sprite per land and field size, dressed for the land (moss
  // and vines, snow and icicles, ash, crystals, lava seams, slime, embers).
  const DEN_CW = 100, DEN_E = 48, DEN_B = 33, DEN_MW = 22, DEN_MH = 72; // sprite width (from the field's right edge); the
  // cliff's usual edge (sprite x; on the field W - 52, the fortress wall's line); how far the buttress stands out; the cave's half-width, height
  function denLayout(H, by) {
    const Rr = G.Art.rng(4517 + H), ph1 = Rr() * 6, ph2 = Rr() * 6, e = new Float32Array(H + 1);
    const bot = by + 3, top = bot - DEN_MH - 13; // the buttress: from above the cave's brow down to its foot on the ground (bot: the cave's floor)
    const lobes = []; for (let y = -20 + Rr() * 20; y < H + 40; y += 26 + Rr() * 34) lobes.push([y, 5 + Rr() * 14, 2 + Rr() * 8]);
    let blk = 0, run = 0;
    for (let y = 0; y <= H; y++) {
      if (run-- <= 0) { run = 1 + ((Rr() * 7) | 0); blk = Math.max(-3, Math.min(3, blk + ((Rr() * 5) | 0) - 2)); if (Rr() < 0.12) blk += 3 + ((Rr() * 3) | 0); } // a rocky, stepped edge: blocks of a few rows, now and then a notch bitten out
      let o = DEN_E + Math.sin(y * 0.083 + ph1) * 2.4 + Math.sin(y * 0.21 + ph2) * 1.2 + blk;
      for (const [ly, lh, la] of lobes) { const t = (y - ly) / lh; if (t > -1 && t < 1) o -= la * (1 + Math.cos(t * Math.PI)) / 2; } // outcrops bulging out here and there
      if (y >= top - 16 && y <= bot) { const s = y < top ? (1 - Math.cos(((y - (top - 16)) / 16) * Math.PI)) / 2 : 1; o = Math.min(o, DEN_E - DEN_B * s + blk * 0.5); } // the buttress: a rounded shoulder, then square to its foot
      e[y] = Math.round(o);
    }
    const cx = DEN_E - DEN_B + DEN_MW + 6; // the cave's centre column
    return { e, top, bot, cx, ph1, ph2 };
  }
  function denCliffSpr(STYLE, H, by) {
    const A = G.Art, R0 = ROCK[STYLE] || ROCK.lush, L = denLayout(H, by), CW = DEN_CW, Rr = A.rng(77 + H), { e, top, bot, cx } = L, MW = DEN_MW, MH = DEN_MH;
    const snow = STYLE === 'snow' || STYLE === 'ice', hot = STYLE === 'ash' || STYLE === 'magma' || STYLE === 'throne', dead = STYLE === 'hell' || STYLE === 'throne' || STYLE === 'styx';
    const [c, g] = A.canvas(CW, H), im = g.createImageData(CW, H), d = im.data, N = CW * H;
    const kd = new Uint8Array(N); // 0 open ground, 2 cliff face, 3 the cave
    const RGB = (h) => A.hex(h), tone = (rgb, f) => rgb.map((v) => (f > 0 ? v + (255 - v) * f : v * (1 + f)));
    const put = (i, rgb) => { d[i * 4] = rgb[0]; d[i * 4 + 1] = rgb[1]; d[i * 4 + 2] = rgb[2]; d[i * 4 + 3] = 255; };
    const get = (i) => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]];
    const rock = RGB(R0.rock), dark = RGB(R0.dark);
    const E = (y) => e[Math.max(0, Math.min(H, y | 0))], isFace = (x, y) => x >= 0 && x < CW && y >= 0 && y < H && kd[y * CW + x] === 2;
    // ---- the face: natural rock, not courses. Big angular slabs (a stretched Voronoi of the face), each a tilted plane
    // turned toward or away from the light (top-left) with a shadowed edge where it drops behind its neighbour; over them,
    // wavy bedding planes of every thickness that tilt and pinch out, short ledges with a shadow under their lip, a few deep
    // fissures, rain streaks down from the ledges and grit. mk marks what the dressing hangs on: 1 seam, 2 a bed's lit lip, 3 fissure, 4 a ledge's top
    const mk = new Uint8Array(N), tilt = 0.05 + Rr() * 0.06;
    const SX = 25, SY = 15, sw = Math.ceil(CW / SX) + 3, shh = Math.ceil(H / SY) + 3, sp = [];
    for (let j = 0; j < shh; j++) for (let k = 0; k < sw; k++) { const lit = Rr(); sp.push({ x: (k - 1 + 0.15 + Rr() * 0.7) * SX, y: (j - 1 + 0.15 + Rr() * 0.7) * SY + (k - 1) * SX * tilt,
      f: lit < 0.18 ? 0.13 : lit < 0.5 ? 0.04 : lit < 0.82 ? -0.05 : -0.14, gx: (Rr() - 0.5) * 0.012, gy: (Rr() - 0.4) * 0.016 }); }
    const slab = (x, y) => { let b1 = null, b2 = null, d1 = 1e9, d2 = 1e9; const k0 = Math.floor(x / SX) + 1, j0 = Math.floor((y - (k0 - 1) * SX * tilt) / SY) + 1;
      for (let j = j0 - 2; j <= j0 + 2; j++) for (let k = k0 - 2; k <= k0 + 2; k++) { if (j < 0 || k < 0 || j >= shh || k >= sw) continue; const q = sp[j * sw + k], dx = (x - q.x) * 0.62, dy = y - q.y, dq = dx * dx + dy * dy;
        if (dq < d1) { d2 = d1; b2 = b1; d1 = dq; b1 = q; } else if (dq < d2) { d2 = dq; b2 = q; } }
      return [b1, b2, Math.sqrt(d2) - Math.sqrt(d1)]; };
    const GN = 9, gw = Math.ceil(CW / GN) + 2, gh = Math.ceil(H / GN) + 2, grid = new Float32Array(gw * gh); for (let k = 0; k < grid.length; k++) grid[k] = Rr();
    const vn = (x, y) => { const gx = x / GN, gy = y / GN, ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy, a = grid[iy * gw + ix], b = grid[iy * gw + ix + 1], c2 = grid[(iy + 1) * gw + ix], d2 = grid[(iy + 1) * gw + ix + 1];
      return (a * (1 - fx) + b * fx) * (1 - fy) + (c2 * (1 - fx) + d2 * fx) * fy; };
    for (let y = 0; y < H; y++) { const ex = E(y), sl = E(y) - E(y - 3); for (let x = Math.max(0, ex); x < CW; x++) {
      const i = y * CW + x, dd = x - ex, [q, q2, gap] = slab(x, y);
      let f = q.f + (x - q.x) * q.gx + (y - q.y) * q.gy + Math.round((vn(x, y) - 0.5) * 3) * 0.04 + 0.08 * Math.max(0, 1 - dd / 22) - 0.12 * Math.min(1, Math.max(0, x - DEN_E) / (CW - DEN_E)); // (darker into the rock: measured from the cliff's line, not the buttress, so no step across the face)
      if (gap < 1.1 && q2 && q.f < q2.f) f -= 0.13; else if (gap < 1.1 && q2 && q.f > q2.f + 0.1) f += 0.05; // where a slab drops behind its neighbour: a shadowed edge; the higher one's lit lip
      if (sl > 0 && dd < 7) f -= 0.17 * (1 - dd / 7); else if (sl < 0 && dd < 4) f += 0.08; // under an overhang / on a face turned up to the light
      else if (dd < 2) f += 0.12; // the lit rim
      if (y > bot - 7 && y <= bot && x < DEN_E) f -= 0.18 * (1 - (bot - y) / 7); // the buttress's foot, in its own shadow
      put(i, tone(rock, f)); kd[i] = 2; } }
    const shadeAt = (x, y, df, m) => { x = Math.round(x); y = Math.round(y); if (!isFace(x, y)) return false; const i = y * CW + x; put(i, tone(get(i), df)); if (m && (!mk[i] || m === 3)) mk[i] = m; return true; };
    // bedding planes: wavy, tilted, of every length; dark seam with the lower bed's lit lip under it, thinning out at both ends
    for (let k = 0; k < H / 7; k++) {
      const y0 = Rr() * (H + 20) - 10, x0 = DEN_E - DEN_B + Rr() * (CW - DEN_E + DEN_B - 10), len = 10 + Rr() * 46, t2 = tilt + (Rr() - 0.5) * 0.08, A1 = 0.4 + Rr() * 1.8, fr = 0.06 + Rr() * 0.12, ph = Rr() * 6, thick = Rr() < 0.25 ? 2 : 1;
      for (let s = 0; s <= len; s++) { const x = x0 + s, u = s / len, pinch = Math.sin(u * Math.PI); if (Rr() > 0.25 + pinch * 1.2) continue;
        const y = y0 + (x - x0) * t2 + Math.sin(x * fr + ph) * A1;
        for (let t = 0; t < (pinch > 0.5 ? thick : 1); t++) shadeAt(x, y + t, -0.24 * (0.5 + pinch * 0.5), 1);
        if (pinch > 0.3) shadeAt(x, y + (pinch > 0.5 ? thick : 1), 0.12, 2); }
    }
    // short ledges: a lit top, a shadow under the lip, and rain streaks running down from them
    for (let k = 0; k < H / 16; k++) {
      const y0 = 4 + Rr() * (H - 8), x0 = Math.max(E(y0 | 0) + 1, DEN_E - DEN_B + Rr() * (CW - DEN_E + DEN_B - 14)), len = 5 + Rr() * 13, t2 = tilt + (Rr() - 0.5) * 0.1;
      for (let s = 0; s <= len; s++) { const x = x0 + s, y = y0 + s * t2; shadeAt(x, y, 0.2, 4); shadeAt(x, y + 1, -0.26, 1); shadeAt(x, y + 2, -0.14); if (s % 3 === 0) shadeAt(x, y + 3, -0.06); }
      for (let n = 0; n < 1 + Rr() * 3; n++) { const x = Math.round(x0 + Rr() * len), y = y0 + (x - x0) * t2 + 3, l = 6 + Rr() * 18; for (let u = 0; u < l; u++) if (u % 2 === 0 || Rr() < 0.5) shadeAt(x, y + u, -0.06 * (1 - u / l)); }
    }
    // deep fissures: long, crooked, mostly downward, a dark cut with a lit edge on its right
    for (let k = 0; k < 2 + H / 90; k++) {
      let x = DEN_E - 6 + Rr() * (CW - DEN_E), y = Rr() * H * 0.8; const l = 18 + Rr() * 42;
      for (let s = 0; s < l; s++) { shadeAt(x, y, -0.32, 3); if (s > 2 && s < l - 3) shadeAt(x - 1, y, -0.16, 3); shadeAt(x + 1, y, 0.1); y += 1; if (Rr() < 0.35) x += Rr() < 0.55 ? -1 : 1; if (Rr() < 0.08) { let bx = x, by2 = y; for (let b = 0; b < 4 + Rr() * 6; b++) { bx += Rr() < 0.5 ? -1 : 1; by2 += 0.6; shadeAt(bx, by2, -0.22, 3); } } }
    }
    for (let k = 0; k < N / 26; k++) { const i = (Rr() * N) | 0; if (kd[i] === 2) put(i, tone(get(i), Rr() < 0.5 ? -0.11 : 0.06)); } // grit
    // ---- the cave: a natural hole at the buttress's foot, opening onto the ground
    const jit = new Float32Array(MH + 2); { let v = 0; for (let z = 0; z <= MH + 1; z++) { v += (Rr() - 0.5) * 1.1; v *= 0.78; jit[z] = v; } }
    const cxAt = (z) => cx + Math.sin(z * 0.17 + 1.3) * 1.5, hwAt = (z) => Math.max(0, MW * Math.pow(Math.max(0, 1 - Math.pow(z / MH, 2.3)), 0.55) + jit[z] * 2);
    const inCave = (x, y) => { const z = bot - y; if (z < 0 || z > MH || x < 0 || x >= CW || kd[y * CW + x] === 0) return false; return Math.abs(x + 0.5 - cxAt(z)) < hwAt(z); };
    const deep = STYLE === 'magma' || STYLE === 'hell' || STYLE === 'throne' ? [46, 12, 6] : STYLE === 'styx' ? [8, 22, 14] : [7, 5, 6], rimIn = tone(dark, -0.5), floor = tone(dark, -0.3);
    for (let y = bot - MH; y <= bot; y++) for (let x = 0; x < CW; x++) {
      if (y < 0 || !inCave(x, y)) continue; const i = y * CW + x, z = bot - y, hw = hwAt(z) || 1;
      const en = Math.min(1, (hw - Math.abs(x + 0.5 - cxAt(z))) / Math.max(3, hw * 0.7)), tz = z / MH; // en: 0 at the rim, 1 well inside
      let t = Math.min(1, en * 1.2 + tz * 0.4);
      let col = [rimIn[0] + (deep[0] - rimIn[0]) * t, rimIn[1] + (deep[1] - rimIn[1]) * t, rimIn[2] + (deep[2] - rimIn[2]) * t];
      if (z < 5) { const k = (5 - z) / 5 * (1 - en * 0.6); col = col.map((v, j) => v + (floor[j] - v) * k * 0.7); } // the trodden floor runs back into the dark
      put(i, col); kd[i] = 3; }
    for (let y = bot - MH - 2; y <= bot; y++) for (let x = 1; x < CW - 1; x++) { // its rim: the brow and the far (right) wall catch the light, the near (left) wall is in shadow
      if (y < 1) continue; const i = y * CW + x; if (kd[i] !== 2) continue;
      if (kd[i + CW] === 3) put(i, tone(get(i), 0.18)); else if (kd[i - 1] === 3) put(i, tone(get(i), 0.16)); else if (kd[i + 1] === 3) put(i, tone(get(i), -0.3)); }
    for (const [ox, l] of [[-13, 4], [-8, 6], [-3, 9], [2, 4], [6, 7], [10, 4], [14, 6]]) { const sx = Math.round(cx + ox); // points of rock hanging from the brow
      let y = bot - MH; while (y < bot && !inCave(sx, y)) y++; for (let k = 0; k < l && inCave(sx, y + k); k++) { put((y + k) * CW + sx, tone(rock, -0.22 - k * 0.07)); if (k < l - 2 && inCave(sx + 1, y + k)) put((y + k) * CW + sx + 1, tone(rock, -0.42)); } }
    // claw marks raked into the rock beside the mouth
    for (const [ox, oy] of [[cx + MW + 7, bot - 22], [cx + MW + 12, bot - 9], [cx - 3, bot - MH - 9]]) for (let k = 0; k < 3; k++) for (let s = 0; s < 7; s++) {
      const x = Math.round(ox + k * 2.5 + s * 0.5), y = Math.round(oy + s); if (!isFace(x, y)) continue; put(y * CW + x, tone(get(y * CW + x), 0.24)); if (isFace(x + 1, y)) put(y * CW + x + 1, tone(dark, -0.25)); }
    // ---- the land's dressing
    const onLedge = (x, y) => isFace(x, y) && (mk[y * CW + x] === 4 || (mk[y * CW + x] === 2 && Rr() < 0.18)), rimPts = []; for (let y = 0; y < H; y++) rimPts.push([E(y), y]);
    const tops = []; for (let y = 1; y < H; y++) for (let x = Math.max(0, E(y)); x < Math.min(CW, E(y - 1)); x++) if (isFace(x, y)) tops.push([x, y]); // where the edge steps out: the upper side of an outcrop
    const drip = (x, y, n, col, colB) => { for (let s = 0; s < n; s++) { if (!isFace(x, y + s) && !(kd[(y + s) * CW + x] === 3)) break; put((y + s) * CW + x, RGB(colB && s % 3 === 2 ? colB : col)); } };
    const facePts = (n, f) => { for (let k = 0; k < n; k++) { const x = (Rr() * CW) | 0, y = (Rr() * H) | 0; if (isFace(x, y)) f(x, y); } };
    const caveBrow = []; for (let x = cx - MW - 2; x <= cx + MW + 2; x++) { let y = bot - MH - 1; while (y < bot && !inCave(x, y)) y++; if (y < bot) caveBrow.push([x, y]); }
    for (const [x, y] of tops) { put(y * CW + x, tone(get(y * CW + x), 0.2)); if (isFace(x, y + 1)) put((y + 1) * CW + x, tone(get((y + 1) * CW + x), 0.1)); } // the outcrops' and the buttress's upper sides catch the light
    if (STYLE === 'lush') {
      facePts(N * 0.03, (x, y) => { const dd = x - E(y); if (Rr() < 0.35 + 0.4 * Math.max(0, 1 - dd / 30)) { put(y * CW + x, RGB(Rr() < 0.5 ? '#4a8a30' : '#3a6a26')); if (isFace(x, y - 1) && Rr() < 0.5) put((y - 1) * CW + x, RGB('#5aa03a')); } }); // moss, thickest by the rim
      for (const [x, y] of tops) { put(y * CW + x, RGB(Rr() < 0.5 ? '#5aa03a' : '#76a84a')); if (isFace(x, y + 1) && Rr() < 0.6) put((y + 1) * CW + x, RGB('#3d7a2e')); } // grass on the outcrops' tops
      for (let k = 0; k < H / 6; k++) { const [x0, y0] = rimPts[(Rr() * H) | 0], x = x0 + 1 + ((Rr() * 8) | 0); drip(x, y0, 6 + Rr() * 18, '#2e5a1e', '#5aa03a'); if (Rr() < 0.5) drip(x + 1, y0 + 2, 3 + Rr() * 8, '#3d7a2e'); } // vines hanging down the face
      for (const [x, y] of caveBrow) if (Rr() < 0.35) drip(x, y, 2 + Rr() * 7, '#2e5a1e', '#5aa03a'); // roots trailing over the mouth
    }
    if (snow) {
      for (let y = 0; y < H; y++) for (let x = 0; x < CW; x++) if (onLedge(x, y) && Rr() < 0.6) put(y * CW + x, RGB(Rr() < 0.7 ? '#eef6fc' : '#cfe0ec')); // snow lying on the ledges
      for (const [x, y] of tops) { put(y * CW + x, RGB('#f4faff')); if (isFace(x, y + 1)) put((y + 1) * CW + x, RGB('#e4f0f8')); } // capping the outcrops
      for (const [x, y] of rimPts) if (isFace(x, y) && Rr() < 0.5) put(y * CW + x, RGB('#e8f2fa')); // rime along the rim
      for (let k = 0; k < H / 6; k++) { const x = (Rr() * CW) | 0, y = (Rr() * H) | 0; if (!onLedge(x, y)) continue; const l = 2 + Rr() * 5; for (let s = 1; s < l; s++) if (isFace(x, y + s)) put((y + s) * CW + x, tone(RGB('#d8f2ff'), -s * 0.04)); } // icicles under the ledges
      for (const [x, y] of caveBrow) if (Rr() < 0.45) { const l = 2 + Rr() * 5; for (let s = 0; s < l; s++) if (kd[(y + s) * CW + x] === 3) put((y + s) * CW + x, tone(RGB('#c8ecff'), -s * 0.06)); }
      if (STYLE === 'ice') facePts(N * 0.006, (x, y) => { for (let s = 0; s < 3; s++) if (isFace(x + s, y - s)) put((y - s) * CW + x + s, RGB(s ? '#e8f8ff' : '#a8d8f0')); }); // frost glints
    }
    if (hot) {
      const lava = STYLE === 'ash' ? ['#a8401a', '#e07a2a'] : ['#ff5a14', '#ffb040'];
      for (let y = 0; y < H; y++) for (let x = 0; x < CW; x++) { const i = y * CW + x; if (kd[i] === 2 && (mk[i] === 1 || mk[i] === 3) && Rr() < (STYLE === 'ash' ? 0.05 : 0.15)) put(i, RGB(Rr() < 0.6 ? lava[0] : lava[1])); } // glowing seams
      for (let k = 0; k < (STYLE === 'ash' ? 5 : 11); k++) { let x = (DEN_E + Rr() * (CW - DEN_E)) | 0, y = (Rr() * H) | 0; for (let s = 0; s < 8 + Rr() * 14; s++) { if (!isFace(x, y)) break; put(y * CW + x, RGB(Rr() < 0.3 ? lava[1] : lava[0])); if (Rr() < 0.4) x += Rr() < 0.5 ? -1 : 1; y++; } } // veins running down
      if (STYLE === 'ash') for (const [x, y] of tops) put(y * CW + x, RGB('#8a8078')); // ash settled on the outcrops
    }
    if (STYLE === 'cobble') {
      facePts(N * 0.014, (x, y) => { if (Rr() < 0.6) put(y * CW + x, RGB(Rr() < 0.5 ? '#3a5a4a' : '#2e4a3e')); }); // damp moss
      for (let k = 0; k < H / 10; k++) { const x = (Rr() * CW) | 0, y = (Rr() * H) | 0; if (onLedge(x, y)) drip(x, y + 1, 2 + Rr() * 5, '#8a86a0'); } // drips
    }
    if (STYLE === 'styx') {
      for (let k = 0; k < H / 7; k++) { const x = (Rr() * CW) | 0, y = (Rr() * H) | 0; if (isFace(x, y)) drip(x, y, 5 + Rr() * 14, '#3e5a3a', '#5a8a4a'); } // slime running down
      for (let k = 0; k < H / 12; k++) { const [x0, y0] = rimPts[(Rr() * H) | 0]; drip(x0 + 1 + ((Rr() * 4) | 0), y0, 4 + Rr() * 10, '#2e3a2e', '#3e4e3a'); } // dead moss hanging off the rim
    }
    if (STYLE === 'hell') { for (let k = 0; k < 7; k++) { let x = (DEN_E + Rr() * (CW - DEN_E)) | 0, y = (Rr() * H) | 0; for (let s = 0; s < 10 + Rr() * 10; s++) { if (!isFace(x, y)) break; put(y * CW + x, RGB(Rr() < 0.3 ? '#ff6a2a' : '#a8301a')); if (Rr() < 0.4) x += Rr() < 0.5 ? -1 : 1; y++; } } }
    if (dead) facePts(H / 14, (x, y) => { if (x - E(y) > 6) { put(y * CW + x, RGB(BONE)); if (isFace(x + 1, y)) put(y * CW + x + 1, RGB(BONED)); } }); // old bones bedded in the rock
    g.putImageData(im, 0, 0);
    // ---- in front of the foot, on the ground: fallen scree, and the land's plants or crystals (kept clear of the cave's mouth)
    const P = A.pen(g), clearOf = (x, y) => !(y > top - 6 && y < bot + 12 && x > cx - MW - 20);
    for (let y = 6; y < H - 2; y++) { if (Rr() > 0.3) continue; const x = E(y) - 1 - Rr() * 5; if (!clearOf(x, y)) continue; const r = 1.2 + Rr() * 1.9, b = tone(rock, (Rr() - 0.5) * 0.16);
      P.e(x, y, r, r * 0.75, `rgb(${b.map((v) => v | 0).join(',')})`); P.px(x - r * 0.4, y - r * 0.5, `rgb(${tone(b, 0.2).map((v) => v | 0).join(',')})`); }
    if (STYLE === 'cobble' || STYLE === 'ice') for (let k = 0; k < H / 22; k++) { const y = (12 + Rr() * (H - 20)) | 0, x = E(y) - 3 - Rr() * 5; if (!clearOf(x, y)) continue;
      const cA = STYLE === 'ice' ? '#d8f2ff' : Rr() < 0.5 ? '#7ad8ff' : '#c07aff'; for (let j = 0; j < 3; j++) P.p([[x + j * 2.6 - 2.5, y], [x + j * 2.6 - 1.2, y - 4 - j * 1.5 - Rr() * 3], [x + j * 2.6, y]], j % 2 ? cA : A.shade(cA, -0.28)); }
    if (STYLE === 'lush') for (let k = 0; k < H / 20; k++) { const y = (12 + Rr() * (H - 20)) | 0, x = E(y) - 2 - Rr() * 4; if (!clearOf(x, y)) continue; for (let j = 0; j < 5; j++) P.l(x, y, x - 4 + j * 2, y - 5 - (2 - Math.abs(j - 2)) * 1.5, 0.8, j % 2 ? '#4e9a34' : '#2e6a22'); } // ferns
    if (STYLE === 'styx') for (let k = 0; k < H / 22; k++) { const y = (12 + Rr() * (H - 20)) | 0, x = E(y) - 2 - Rr() * 6; if (!clearOf(x, y)) continue; for (let j = 0; j < 4; j++) P.l(x + j * 2, y, x + j * 2 + (Rr() - 0.5) * 3, y - 7 - Rr() * 5, 0.8, j % 2 ? '#3e5a32' : '#2e4626'); } // reeds
    // round the mouth: bones, a skull, the litter of whatever lives in there
    bone(P, cx - MW - 10, bot + 1, cx - MW - 2, bot - 1); bone(P, cx + MW - 3, bot + 2, cx + MW + 6, bot, 1.2); skull(P, cx - MW - 4, bot - 2, 1);
    if (dead) { skull(P, cx + MW + 8, bot + 1, 1.2); bone(P, cx - 6, bot + 3, cx + 2, bot + 2); }
    return A.finish(c, { seed: 41, noise: 0.05, grad: 0 });
  }
  function buildDen(T, E) {
    const { W, H, STYLE } = E, mid = Math.round(146 * H / 272), by = mid + 30, X0 = W - DEN_CW; // by: the cave's sill (the mouth opens behind the alpha)
    const L = memo(`denL:${H}:${by}`, () => denLayout(H, by)), cliff = memo(`denC:${STYLE}:${H}:${by}`, () => denCliffSpr(STYLE, H, by)), MX = X0 + L.cx, bot = L.bot;
    const edgeX = (y) => X0 + L.e[Math.max(0, Math.min(H, Math.round(y)))];
    // nothing grows inside the rock, and nothing stands in the cave's mouth or right on its doorstep
    const inRock = (o, pad) => o.x + pad >= edgeX(o.y) || o.x + pad >= edgeX(o.y - 6), atMouth = (o, r) => Math.abs(o.x - MX) < r && o.y > bot - 48 && o.y < bot + 30;
    T.decor = T.decor.filter((o) => !inRock(o, 4) && !atMouth(o, 34)); T.trees = T.trees.filter((t) => !inRock(t, 10) && !atMouth(t, 58));
    const eyeCol = STYLE === 'cobble' || STYLE === 'styx' ? '#8affc0' : '#ffb040';
    const P = [
      { y: 0, draw: (ctx) => ctx.drawImage(cliff, X0, 0) },
      { y: 1, draw: (ctx, time) => { // something in the dark: two eyes that blink now and then
        const ph = (time * 0.37) % 1; if (ph < 0.82 && !(ph > 0.4 && ph < 0.43)) { ctx.fillStyle = eyeCol; ctx.globalAlpha = 0.75; const ex = MX | 0, ey = (bot - 14) | 0; ctx.fillRect(ex - 3, ey, 2, 1); ctx.fillRect(ex + 2, ey, 2, 1); ctx.globalAlpha = 1; } } },
    ];
    const BW = 240, backCv = memo(`denb:${STYLE}:${W}x${H}:${by}`, () => { const [c, g] = G.Art.canvas(BW, H), Pn = G.Art.pen(g), Rb = G.Art.rng(17), dirt = E.dirt, x0 = W - BW;
      g.globalAlpha = 0.28; for (let y = 2; y < H; y++) { const ex = edgeX(y) - x0; Pn.r(ex - 3, y, 3, 1, '#000000'); Pn.r(ex - 6, y, 3, 1, 'rgba(0,0,0,0.5)'); } // the cliff's foot sits in its own shadow
      for (let s = 0; s < 18; s++) { const t = s / 17, x = (MX - 4 - t * 62) - x0, y = bot + Math.sin(t * 4) * 3 + t * 4 + (Rb() - 0.5) * 2; g.globalAlpha = 0.32 * (1 - t * 0.9); Pn.e(x, y, 11 - t * 6, 4 - t * 1.5, dirt); } // the beasts' trodden path out of the mouth, fading into the field
      g.globalAlpha = 0.5; for (let k = 0; k < 18; k++) Pn.px(MX - 74 - x0 + Rb() * 64, bot - 8 + Rb() * 14, BONED); // gnawed scraps
      g.globalAlpha = 1; return c; });
    const solids = []; for (let y = 0; y < H; y += 8) { let x0 = W; for (let yy = y; yy < y + 8; yy += 2) x0 = Math.min(x0, edgeX(yy)); solids.push({ x0, x1: W + 40, h: 400, side: -1, y0: y, y1: y + 8 }); }
    return { pieces: P.map((p) => ({ y: p.y, draw: (ctx, time) => p.draw(ctx, time) })), back: (ctx) => ctx.drawImage(backCv, W - BW, 0), solids, clear: null,
      wallX: X0 + DEN_E }; // (units keep to the field, like the fortress wall: none walks up onto the rock)
  }

  // ================================================================= boss castles (see CASTLE_LOOKS below)
  // assembled from a wall (a column of upright slices receding up the field, like the fortress), towers at its ends and a
  // gatehouse / keep at the middle, standing BEHIND the boss (the boss always stands at the gate). Each look picks the
  // pieces, a palette and its lights.
  G.SceneryCastle = null; // (filled in below)

  // ---------------------------------------------------------------- the hook js/terrain.js calls
  // All of it is drawn BEHIND every unit (the pieces keep their own back-to-front order, but sort ahead of the field):
  // the enemy's leader / boss spawns right at their gate, and must never be hidden by a stake, a tent or a tower.
  G.EnemyScenery = (T, E) => {
    const sc = E.scene; if (!sc) return null;
    const S = sc.kind === 'camp' ? buildCamp(T, E, CAMP[sc.look] ? sc.look : 'raider') : sc.kind === 'den' ? buildDen(T, E) : sc.kind === 'lair' ? (G.Lairs && G.Lairs.has(sc.look) ? G.Lairs.build(T, E, sc.look) : buildDen(T, E)) : sc.kind === 'castle' && G.SceneryCastle ? G.SceneryCastle(T, E, sc.look) : null;
    if (S && S.pieces) for (const p of S.pieces) p.y -= 100000;
    return S;
  };
  G.SceneryArt = { memo, mk, sh, skull, bone, bannerCloth, smoke, flameC, ROCK, BONE, BONED, INK };
})();
