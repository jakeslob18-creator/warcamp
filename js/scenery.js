// ===== WARCAMP — the enemy's side of the field (right edge), in the same side-on / three-quarter view as our camp =====
// normal battles: the enemy's war camp, dressed for whoever holds it (raider canvas, orc hides, goblin junk huts, elven
//   pavilions, the dead's rag tents, a demon war-camp, kobold hide yurts; wild beasts have no camp, just their lair litter)
// tame (beast den): a rock outcrop with a cave mouth the beasts came out of, dressed for the land (vines, icicles,
//   crystals, lava seams, reeds...), bones and claw marks at the entrance
// boss: a castle unique to the boss wave (and to each final boss), more ominous than a fortress: glowing windows,
//   smoke, braziers, banners
// Every piece is a cached sprite y-sorted with the units (T.drawables), plus one ground layer drawn under everyone; all of
// it stands behind the enemy's deployment (x > ~590 on a 640-wide field), so the army always reads in front of it.
//   G.sceneFor(kind, enemies, stage)  -> { kind: 'camp'|'den'|'castle', look } | null   (js/scenes.js, once per battle)
//   G.EnemyScenery(T, E)              -> { pieces, back(ctx, time), solids, clear }   (js/terrain.js hook)
(() => {
  const IMG = new Map();
  const memo = (k, f) => { let v = IMG.get(k); if (!v) { if (IMG.size > 700) IMG.clear(); v = f(); IMG.set(k, v); } return v; };
  const sh = (c, f) => G.Art.shade(c, f);
  const mk = (w, h, draw, fin) => { const Ar = G.Art, [c, g] = Ar.canvas(w, h), P = Ar.pen(g); draw(P, g, c); return fin === null ? c : Ar.finish(c, Object.assign({ seed: 7, noise: 0.06, grad: 0.08 }, fin || {})); };

  // ---------------------------------------------------------------- what stands on the enemy's side
  const RACE_CAMP = { Humans: 'raider', Angels: 'raider', Constructs: 'raider', Merfolk: 'raider', Orcs: 'orc', Giants: 'orc', Goblins: 'goblin', Elves: 'elf',
    Undead: 'undead', Demons: 'demon', Dragonkind: 'dragon', Beasts: 'wild', Aberrations: 'wild' };
  const WAVE_LOOK = {
    'The Goblin Warband': 'goblinfort', 'Under the Troll Bridge': 'trollbridge', 'The Glade Wardens': 'grove',
    'The Long Winter Pack': 'icecrag', 'Frost Raiders': 'frosthall', 'The Howling Barrow': 'barrow',
    'Wings of Cinder': 'roost', "The Forge-Lord's March": 'forge', 'The Ashen Clans': 'orcfort',
    'The Many-Eyed Court': 'eyetower', "The Goblin King's Hall": 'goblinhall', 'Brood of the Deep': 'webcrag',
    "The Glacier's Heart": 'icespire', 'Court of the Frost Jarl': 'frosthall', 'The Frozen Crown': 'deathkeep',
    'The Molten Heart': 'forge', 'The Foundry Giants': 'forge', 'The Hound Master': 'kennel',
    "The Pit's Vanguard": 'hellgate', 'The Chained Host': 'hellgate', 'Black Wings Over Avernus': 'roost',
    'The Bone Tide': 'necropolis', 'The Night Court': 'gothic', 'The Styx Serpent': 'sunken',
  };
  const STAGE_LOOK = ['goblinfort', 'frosthall', 'forge', 'goblinhall', 'icespire', 'forge', 'hellgate', 'gothic', 'bonekeep'];
  const FINAL_LOOK = { orcus: 'bonekeep', vharzul: 'obsidian', chain_queen: 'chainpit' };
  G.sceneFor = (kind, enemies, st) => {
    if (kind === 'battle' || kind === 'tutorial') {
      const w = {}; for (const e of enemies || []) { const d = e.card && G.UNITS[e.card.id]; if (!d) continue; w[d.race] = (w[d.race] || 0) + (d.cost || 1) * (e.card.boss ? 1.5 : 1); }
      let best = null; for (const r in w) if (!best || w[r] > w[best]) best = r;
      return { kind: 'camp', look: RACE_CAMP[best] || 'raider' };
    }
    if (kind === 'tame') return { kind: 'den', look: 'den' };
    if (kind === 'boss') {
      const RN = G.Run, s = RN && RN.s;
      if (s && st >= G.BIOMES.length - 1) { const f = G.FinalBoss && G.FinalBoss.current ? G.FinalBoss.current(s) : RN.finalBoss ? RN.finalBoss() : null; return { kind: 'castle', look: FINAL_LOOK[f && f.id] || 'bonekeep' }; }
      const wv = RN && RN.bossWave ? RN.bossWave(st) : null;
      return { kind: 'castle', look: (wv && WAVE_LOOK[wv.name]) || STAGE_LOOK[st] || 'hellgate' };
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
      clear: { x0: EX - 14, y0: 54, y1: H - 26 } };
  }
  // a flame in a chosen palette (the terrain's own flame, or ghost-green for the dead)
  function flameC(ctx, E, x, y, s, time, ph, pal) {
    if (!pal) { E.flame(ctx, x, y, s, time, ph); return; }
    for (let k = 0; k < 5; k++) { const h = (3 + Math.sin(time * 13 + k * 1.9 + ph) * 1.6 + (k === 2 ? 3 : 0)) * s, fx = x + (k - 2) * 1.6 * s;
      ctx.fillStyle = pal[0]; ctx.fillRect(fx | 0, (y - h) | 0, Math.ceil(1.6 * s), Math.ceil(h)); ctx.fillStyle = pal[1]; ctx.fillRect(fx | 0, (y - h * 0.6) | 0, Math.ceil(1.6 * s), Math.ceil(h * 0.6)); }
    ctx.fillStyle = pal[2]; ctx.fillRect((x - 1) | 0, (y - 2.5 * s) | 0, 2, Math.ceil(2 * s));
  }

  // ================================================================= the beast den: a rock outcrop with a cave mouth
  // a craggy rock mass filling the polygon pts: faceted planes lit from the top-left, ledges, fissures, grit
  function rockMass(P, g, Rr, pts, R0, w, h) {
    P.p(pts, R0.rock);
    g.save(); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
    for (let k = 0; k < 26; k++) { // facets: lit planes face up-left, shaded ones down-right
      const x = Rr() * w, y = Rr() * h, s = 8 + Rr() * 18, lit = Rr() < 0.5;
      P.p([[x, y], [x + s * (0.6 + Rr() * 0.5), y - s * (0.2 + Rr() * 0.3)], [x + s * (0.9 + Rr() * 0.4), y + s * (0.3 + Rr() * 0.4)], [x + s * 0.2, y + s * (0.5 + Rr() * 0.3)]],
        lit ? sh(R0.rock, 0.1 + Rr() * 0.12 - (x / w) * 0.12) : sh(R0.rock, -0.1 - Rr() * 0.12 - (y / h) * 0.08)); }
    for (let y = 0; y < h; y += 2) { const t = y / h; if (t > 0.55) { g.globalAlpha = (t - 0.55) * 0.9; P.r(0, y, w, 2, R0.dark); } } g.globalAlpha = 1; // darker low down
    for (let k = 0; k < 14; k++) { const y = 14 + Rr() * (h - 20), x = Rr() * w * 0.8, l = 10 + Rr() * 26; P.l(x, y, x + l, y - l * 0.18, 1, sh(R0.light, -0.08)); P.l(x, y + 1, x + l, y + 1 - l * 0.18, 1, sh(R0.dark, 0.05)); } // ledges: a lit lip over a shadow
    for (let k = 0; k < 7; k++) { let x = 10 + Rr() * (w - 20), y = 16 + Rr() * 30; for (let s = 0; s < 14; s++) { P.px(x, y, R0.dark); if (Rr() < 0.4) P.px(x + 1, y, sh(R0.dark, 0.15)); x += (Rr() - 0.5) * 2.2; y += 1.3; } } // fissures
    for (let k = 0; k < w * h / 60; k++) P.px(Rr() * w, Rr() * h, Rr() < 0.5 ? sh(R0.rock, -0.22) : sh(R0.light, -0.05)); // grit
    g.restore();
  }
  function denSpr(STYLE) {
    const R0 = ROCK[STYLE] || ROCK.lush, w = 112, h = 98, Rr = G.Art.rng(91), snow = STYLE === 'snow' || STYLE === 'ice';
    return mk(w, h, (P, g) => {
      // the rock mass: a craggy hump, stepping up in ledges toward the field's edge
      const top = [[2, 97], [0, 86], [4, 74], [2, 67], [8, 58], [14, 55], [15, 47], [23, 42], [27, 34], [37, 31], [41, 24], [51, 22], [55, 16], [64, 14], [70, 8], [80, 10], [86, 5], [96, 8], [102, 6], [108, 11], [112, 10], [112, 97]];
      rockMass(P, g, Rr, top, R0, w, h);
      // its crest: the land's own top (moss and grass, snow, ash...) in tufts along the skyline
      for (let i = 1; i < top.length - 2; i++) { const [x1, y1] = top[i], [x2, y2] = top[i + 1]; if (y2 > y1 + 6 && x2 <= x1) continue; P.l(x1, y1 + 1, x2, y2 + 1, 2.2, R0.top); for (let t = 0; t < 1; t += 0.25) P.px(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t - 1, R0.topL); }
      // the cave mouth: a dark arch, deepening toward the back, stalactite teeth along its brow, a rim of lighter stone
      const cx = 46, by = 97, mw = 21, mt = 60;
      for (let k = 0; k <= 12; k++) { const a = Math.PI + (k / 12) * Math.PI, rx = (mw + 3) * Math.cos(a), ry = 15 * Math.sin(a), sz = 3 + Rr() * 2.2; // rim stones round the arch, a keystone at the top
        P.e(cx + rx, mt + 6 + ry, sz + (k === 6 ? 1.5 : 0), sz * 0.8, sh(R0.light, -0.02 - Rr() * 0.12)); P.e(cx + rx - 0.6, mt + 5.4 + ry, sz * 0.5, sz * 0.32, sh(R0.light, 0.12)); }
      for (const sx of [-1, 1]) for (let y = mt + 8; y < by - 2; y += 5) { const sz = 2.8 + Rr() * 1.6; P.e(cx + sx * (mw + 2.5), y, sz, 2.6, sh(R0.light, -0.06 - Rr() * 0.12)); P.e(cx + sx * (mw + 2.5) - 0.6, y - 0.8, sz * 0.5, 1, sh(R0.light, 0.1)); }
      P.e(cx, mt + 6, mw, 13, '#1a120e'); P.r(cx - mw, mt + 6, mw * 2, by - mt - 6, '#1a120e');
      P.e(cx + 1, mt + 10, mw - 5, 10, '#0a0605'); P.r(cx - mw + 6, mt + 10, (mw - 5) * 2, by - mt - 10, '#0a0605');
      P.e(cx + 2, mt + 16, mw - 11, 8, '#030202'); P.r(cx - mw + 13, mt + 16, (mw - 11) * 2, by - mt - 16, '#030202');
      for (let k = 0; k < 7; k++) { const x = cx - mw + 4 + k * 6 + Rr() * 2, l = 3 + Rr() * 5; P.p([[x - 1.6, mt - 5 + Math.abs(k - 3) * 1.6], [x + 1.6, mt - 5 + Math.abs(k - 3) * 1.6], [x, mt - 5 + Math.abs(k - 3) * 1.6 + l]], sh(R0.light, -0.15)); }
      P.e(cx, by - 1, mw + 2, 2.4, sh(R0.dark, -0.3)); // worn floor at the lip
      // claw marks raked into the stone beside the mouth
      for (let s = 0; s < 2; s++) for (let k = 0; k < 3; k++) { const x0 = 80 + s * 16 + k * 3, y0 = 52 + s * 12; P.l(x0, y0, x0 + 5, y0 + 10, 0.9, sh(R0.light, 0.18)); P.l(x0 + 1, y0 + 1, x0 + 6, y0 + 11, 0.7, R0.dark); }
      // dressing for the land
      if (STYLE === 'lush') { // moss, vines hanging over the brow, ferns at its feet
        for (let k = 0; k < 60; k++) { const x = Rr() * w, y = 14 + Rr() * 70; if (y > x * -0.55 + 50 + Rr() * 30) continue; P.px(x, y, Rr() < 0.5 ? '#4a8a30' : '#3a6a26'); }
        for (let k = 0; k < 9; k++) { const x = 10 + k * 12 + Rr() * 6, y0 = 40 - k * 2.5, l = 14 + Rr() * 22; P.l(x, y0, x + (Rr() - 0.5) * 3, y0 + l, 1, '#2e5a1e'); for (let y = y0 + 3; y < y0 + l; y += 4) P.px(x + (y % 8 < 4 ? -1 : 1), y, '#5aa03a'); }
        for (const fx of [16, 74, 92]) for (let k = 0; k < 5; k++) P.l(fx, 97, fx - 6 + k * 3, 88 + Math.abs(k - 2), 1, k % 2 ? '#3a7a28' : '#4e9a34');
      }
      if (snow) { // a cap of snow, icicles along the brow and the overhangs
        for (let i = 0; i < top.length - 2; i++) { const [x1, y1] = top[i], [x2, y2] = top[i + 1]; P.l(x1, y1 + 2.5, x2, y2 + 2.5, 5, '#eef6fc'); }
        for (let k = 0; k < 10; k++) { const x = cx - mw + 2 + k * 4.2, l = 3 + Rr() * 7; P.p([[x - 1.2, mt - 6 + Math.abs(k - 4.5)], [x + 1.2, mt - 6 + Math.abs(k - 4.5)], [x, mt - 6 + Math.abs(k - 4.5) + l]], '#d8f2ff'); }
        for (let k = 0; k < 30; k++) P.px(Rr() * w, 20 + Rr() * 70, '#e8f4fa');
      }
      if (STYLE === 'cobble') { // glowing crystal clusters and hanging roots
        for (const [x, y, c] of [[12, 94, '#7ad8ff'], [82, 96, '#c07aff'], [104, 40, '#7ad8ff'], [30, 40, '#c07aff']]) for (let k = 0; k < 3; k++) P.p([[x + k * 3 - 2, y], [x + k * 3, y - 6 - k * 2], [x + k * 3 + 2, y]], k % 2 ? c : sh(c, -0.25));
        for (let k = 0; k < 6; k++) { const x = cx - mw + 4 + k * 7; P.l(x, mt - 4, x + (Rr() - 0.5) * 4, mt + 4 + Rr() * 8, 0.8, '#5a4a3a'); }
      }
      if (STYLE === 'ash' || STYLE === 'magma' || STYLE === 'throne') { // seams of lava in the rock
        for (let k = 0; k < 5; k++) { let x = 10 + Rr() * 100, y = 30 + Rr() * 40; for (let s = 0; s < 10; s++) { P.px(x, y, Rr() < 0.35 ? '#ffb040' : '#ff5a14'); x += (Rr() - 0.5) * 3; y += 1.2; } }
      }
      if (STYLE === 'hell' || STYLE === 'throne' || STYLE === 'styx') { skull(P, cx - mw - 6, 92, 1.2); skull(P, cx + mw + 8, 93, 1); bone(P, 70, 95, 80, 92); }
      if (STYLE === 'styx') { for (const fx of [10, 72, 88, 112]) for (let k = 0; k < 4; k++) P.l(fx + k * 2, 97, fx + k * 2 + (Rr() - 0.5) * 3, 84 + Rr() * 4, 0.8, k % 2 ? '#3e5a32' : '#2e4626'); // reeds
        for (let k = 0; k < 8; k++) P.l(20 + k * 12, 40 + Rr() * 20, 20 + k * 12, 60 + Rr() * 20, 0.8, '#3e5a3a'); } // slime streaks
    }, { seed: 31, noise: 0.07, grad: 0.1 });
  }
  function buildDen(T, E) {
    const { W, H, DY, STYLE } = E, mid = Math.round(146 * H / 272), ox = W - 52, by = mid + 30; // the outcrop's centre x and ground line (the mouth opens just behind the alpha)
    const den = memo(`den:${STYLE}`, () => denSpr(STYLE)), rock = (sd) => memo(`ec:wild:${STYLE}:rocks:${sd}`, () => campSpr('wild', 'rocks', sd, STYLE));
    const bonesIm = memo(`ec:wild:${STYLE}:bonepile:1`, () => campSpr('wild', 'bonepile', 1, STYLE)), crag = (sd) => memo(`dcrag:${STYLE}:${sd}`, () => cragSpr(STYLE, sd));
    const ridge = []; { const Rg = G.Art.rng(57 + DY); let k = 0; // the cliff: lumps of the same rock along the field's edge, the outcrop standing out of it at the middle
      for (let y = 58; y < H + 24; y += 16 + Rg() * 6, k++) { if (y > mid - 70 && y < by + 38) continue; const sd = 1 + (k % 6); ridge.push({ y, draw: (ctx) => { const im = crag(sd); ctx.drawImage(im, (W - 20 - im.width / 2 + ((k * 7) % 9)) | 0, (y - im.height) | 0); } }); } }
    const P = [...ridge,
      { y: mid - 26, draw: (ctx, time) => { ctx.drawImage(den, (ox - den.width / 2 + 4) | 0, (by - den.height) | 0);
        // something in the dark: two eyes that blink now and then
        const ph = (time * 0.37) % 1; if (ph < 0.82 && !(ph > 0.4 && ph < 0.43)) { ctx.fillStyle = STYLE === 'cobble' || STYLE === 'styx' ? '#8affc0' : '#ffb040'; const ex = (ox - den.width / 2 + 4 + 46) | 0, ey = (by - 13) | 0; ctx.globalAlpha = 0.7; ctx.fillRect(ex - 3, ey, 2, 1); ctx.fillRect(ex + 3, ey, 2, 1); ctx.globalAlpha = 1; } } },

      { y: 70, draw: (ctx) => { const im = rock(1); ctx.drawImage(im, (W - 58) | 0, (70 - im.height) | 0); } },
      { y: 226 + DY, draw: (ctx) => { const im = rock(2); ctx.drawImage(im, (W - 74) | 0, (226 + DY - im.height) | 0); } },
      { y: by + 6, draw: (ctx) => ctx.drawImage(bonesIm, (ox - 40) | 0, (by + 6 - bonesIm.height) | 0) },
    ];
    const backCv = memo(`denb:${STYLE}:${W}x${H}`, () => { const [c, g] = G.Art.canvas(190, H), Pn = G.Art.pen(g), Rb = G.Art.rng(17), dirt = E.dirt, x0 = W - 190;
      g.globalAlpha = 0.35; for (let s = 0; s < 26; s++) { const t = s / 25, x = (ox - 20 - t * 120) - x0, y = by - 4 + Math.sin(t * 4) * 6; Pn.e(x, y, 7 - t * 3, 3, dirt); } // the beasts' trodden path out of the mouth
      g.globalAlpha = 0.5; for (let k = 0; k < 18; k++) Pn.px(ox - 80 - x0 + Rb() * 70, by - 10 + Rb() * 14, BONED); // gnawed scraps
      g.globalAlpha = 1; return c; });
    return { pieces: P.map((p) => ({ y: p.y, draw: (ctx, time) => p.draw(ctx, time) })), back: (ctx) => ctx.drawImage(backCv, W - 190, 0),
      solids: [{ x0: ox - 46, x1: W + 40, h: 90, side: -1, y0: by - 40, y1: by }], clear: { x0: ox - 62, y0: 54, y1: H - 20, trees: W - 46 } };
  }
  function cragSpr(STYLE, sd) { // a lump of the cliff: same rock as the den, a jagged top, the land's dressing
    const R0 = ROCK[STYLE] || ROCK.lush, Rr = G.Art.rng(sd * 7 + 3), snow = STYLE === 'snow' || STYLE === 'ice', w = 50 + (sd % 3) * 4, h = 46 + ((sd * 5) % 14);
    return mk(w, h, (P, g) => {
      const pts = [[0, h], [2, h - 10]]; for (let x = 4; x < w; x += 5 + Rr() * 4) pts.push([x, h - 26 - Rr() * 8 - Math.sin(x / w * 3.1) * (h - 36)]); pts.push([w, h - 30], [w, h]);
      rockMass(P, g, Rr, pts, R0, w, h);
      for (let i = 1; i < pts.length - 2; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1]; P.l(x1, y1 + 1, x2, y2 + 1, snow ? 3.4 : 2, snow ? '#eef6fc' : R0.top); if (!snow) P.px(x1, y1, R0.topL); }
      if (STYLE === 'lush') for (let k = 0; k < 5; k++) { const x = 6 + k * 9 + Rr() * 4, y0 = h - 30 + Rr() * 8; P.l(x, y0, x + (Rr() - 0.5) * 2, y0 + 10 + Rr() * 12, 1, '#2e5a1e'); for (let y = y0 + 2; y < y0 + 18; y += 4) P.px(x + 1, y, '#5aa03a'); }
      if (snow) for (let k = 0; k < 5; k++) { const x = 5 + k * 9 + Rr() * 4, y0 = h - 24 + Rr() * 6; P.p([[x - 1.2, y0], [x + 1.2, y0], [x, y0 + 3 + Rr() * 5]], '#d8f2ff'); }
      if (STYLE === 'cobble' && sd % 2) for (let k = 0; k < 3; k++) P.p([[8 + k * 3, h - 2], [10 + k * 3, h - 9 - k * 2], [12 + k * 3, h - 2]], k % 2 ? '#7ad8ff' : '#c07aff');
      if (STYLE === 'ash' || STYLE === 'magma' || STYLE === 'throne') { let x = 10 + Rr() * 30, y = h - 30; for (let s2 = 0; s2 < 9; s2++) { P.px(x, y, Rr() < 0.35 ? '#ffb040' : '#ff5a14'); x += (Rr() - 0.5) * 3; y += 1.6; } }
      if (STYLE === 'styx') for (let k = 0; k < 4; k++) P.l(6 + k * 3, h, 6 + k * 3 + (Rr() - 0.5) * 3, h - 10 - Rr() * 4, 0.8, '#3e5a32');
    }, { seed: sd + 50, noise: 0.07, grad: 0.08 });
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
    const S = sc.kind === 'camp' ? buildCamp(T, E, CAMP[sc.look] ? sc.look : 'raider') : sc.kind === 'den' ? buildDen(T, E) : sc.kind === 'castle' && G.SceneryCastle ? G.SceneryCastle(T, E, sc.look) : null;
    if (S && S.pieces) for (const p of S.pieces) p.y -= 100000;
    return S;
  };
  G.SceneryArt = { memo, mk, sh, skull, bone, bannerCloth, smoke, flameC, ROCK, BONE, BONED, INK };
})();
