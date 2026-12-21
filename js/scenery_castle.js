// ===== WARCAMP — boss castles: one for every boss wave, and one for each final boss (js/scenery.js calls G.SceneryCastle) =====
// Laid out like the fortress: the curtain wall's front face at W - 52, a column of upright wall slices receding up the
// field's right edge, a tower at its end(s), the gatehouse at the middle (the boss waits at its gate) with the keep rising
// right behind it, and small buildings of the ward peeking over the wall. Each look picks its wall, towers, gate, keep,
// ward, palette and lights: glowing windows, smoke, braziers, banners, ghost lights, lava, bats. The stone is baked once
// into one image per look and field size; only the lights move.
(() => {
  const SA = () => G.SceneryArt;
  const sh = (c, f) => G.Art.shade(c, f);
  const PAL = {
    wood: { stone: '#6a4e34', dark: '#3e2c1e', light: '#8e6c48', roof: '#5a3a24', trim: '#2a1c12', win: '255,170,70' },
    moss: { stone: '#6e7268', dark: '#44483e', light: '#9a9e90', roof: '#3a4a2e', trim: '#2a3a1e', win: '200,255,140' },
    grove: { stone: '#4a3a2e', dark: '#2a2018', light: '#6e5a44', roof: '#2e4a26', trim: '#1e2e16', win: '200,255,150' },
    frost: { stone: '#7e8a96', dark: '#4e5866', light: '#b4c0cc', roof: '#34445a', trim: '#2a3440', win: '255,190,110' },
    barrow: { stone: '#6a6e70', dark: '#40444a', light: '#9aa0a2', roof: '#3a4a3a', trim: '#2a2e30', win: '120,255,170' },
    volc: { stone: '#4a403a', dark: '#2a2420', light: '#6e625a', roof: '#2a1a14', trim: '#1a100c', win: '255,120,40' },
    forge: { stone: '#3e3436', dark: '#1e1a1c', light: '#5e5256', roof: '#2a1e1e', trim: '#121012', win: '255,140,40' },
    orc: { stone: '#4a3a2a', dark: '#2a1e14', light: '#6a5438', roof: '#3a2a1a', trim: '#8a1a12', win: '255,120,50' },
    eye: { stone: '#5a3e5e', dark: '#341e38', light: '#7e5a84', roof: '#3a1e3e', trim: '#1e0e20', win: '220,120,255' },
    cave: { stone: '#5e5a6a', dark: '#3a3644', light: '#8a8698', roof: '#4a3a2a', trim: '#2a2230', win: '255,200,90' },
    web: { stone: '#4e4a56', dark: '#2e2a34', light: '#706a7a', roof: '#3a3440', trim: '#1e1a24', win: '180,255,160' },
    ice: { stone: '#8fb8d4', dark: '#5a82a0', light: '#d8f2ff', roof: '#4a7aa4', trim: '#3a6a90', win: '120,220,255' },
    death: { stone: '#4e5a68', dark: '#2a3240', light: '#768494', roof: '#1e2836', trim: '#141c26', win: '120,255,210' },
    hell: { stone: '#5e1e16', dark: '#320c08', light: '#82342a', roof: '#1e0606', trim: '#120404', win: '255,90,30' },
    bone: { stone: '#d0c4a8', dark: '#867a62', light: '#f0e8d4', roof: '#3a3428', trim: '#2a241c', win: '120,255,140' },
    gothic: { stone: '#3e3646', dark: '#221c2a', light: '#5e5468', roof: '#1a1420', trim: '#120e16', win: '255,60,60' },
    sunken: { stone: '#3e4a44', dark: '#222a26', light: '#5e6a62', roof: '#26302a', trim: '#141a16', win: '120,255,170' },
    obsid: { stone: '#26202a', dark: '#0e0a10', light: '#4e425a', roof: '#140e16', trim: '#08060a', win: '255,110,30' },
    chain: { stone: '#3e1c18', dark: '#1a0806', light: '#5e2c24', roof: '#120404', trim: '#0a0404', win: '255,70,20' },
  };
  const BAN = { red: ['#a01010', '#5a0606', '#1a0a0a'], gob: ['#a8281e', '#6a140e', '#d8d040'], frost: ['#3a5a9a', '#24386a', '#e8e8f0'], forge: ['#3a3434', '#1a1818', '#ff8a2a'],
    orc: ['#9a1a12', '#5a0c08', '#1a1210'], death: ['#1e3a3a', '#0e2020', '#8affd0'], night: ['#7a0a14', '#40050a', '#e8d0a0'], bone: ['#2a3a1e', '#141e0e', '#8aff8a'], chain: ['#5a0a06', '#2a0402', '#ff4a10'] };
  // keep: the great centrepiece rising behind the gate (a tower type, drawn larger); ward: what peeks over the wall behind it
  const LOOKS = {
    goblinfort: { pal: 'wood', wall: 'log', tw: ['junk', 'log'], gate: 'loggate', ban: 'gob', smoke: 1, keep: 'junk', ward: ['hut', 'hut'], yard: 'earth' },
    trollbridge: { pal: 'moss', wall: 'stone', tw: ['ruin', 'ruin'], gate: 'bridge', bones: 1, moss: 1, keep: 'ruin', ward: ['rock'], yard: 'rock' },
    grove: { pal: 'grove', wall: 'thorn', tw: ['tree', 'tree'], gate: 'tree', wisp: '200,255,150', keep: 'tree', ward: ['tree'], yard: 'earth' },
    icecrag: { pal: 'frost', wall: 'rock', tw: ['crag', 'icespike'], gate: 'cave', snow: 1, bones: 1, keep: 'crag', ward: ['icespike', 'rock'], yard: 'rock' },
    frosthall: { pal: 'frost', wall: 'mega', tw: ['mega', 'square'], gate: 'hall', snow: 1, ban: 'frost', smoke: 1, keep: 'square', ward: ['house'], yard: 'flag' },
    barrow: { pal: 'barrow', wall: 'mega', tw: ['mega', 'mega'], gate: 'barrow', wisp: '120,255,170', snow: 1, keep: 'mega', ward: ['tomb'], yard: 'earth' },
    roost: { pal: 'volc', wall: 'rock', tw: ['crag', 'crag'], gate: 'cave', nest: 1, smoke: 1, bones: 1, hoard: 1, keep: 'crag', ward: ['rock'], yard: 'rock' },
    forge: { pal: 'forge', wall: 'stone', tw: ['chimney', 'square'], gate: 'furnace', lava: 1, smoke: 2, ban: 'forge', keep: 'chimney', ward: ['house', 'chimney'], yard: 'flag' },
    orcfort: { pal: 'orc', wall: 'log', tw: ['log', 'bone'], gate: 'loggate', ban: 'orc', smoke: 1, skulls: 1, braz: 1, keep: 'log', ward: ['tent'], yard: 'earth' },
    eyetower: { pal: 'eye', wall: 'rock', tw: ['crag', 'crag'], gate: 'eye', wisp: '220,120,255', keep: 'eye', ward: ['rock'], yard: 'rock' },
    goblinhall: { pal: 'cave', wall: 'rock', tw: ['junk', 'junk'], gate: 'loggate', ban: 'gob', smoke: 1, keep: 'junk', ward: ['hut'], yard: 'rock' },
    webcrag: { pal: 'web', wall: 'rock', tw: ['crag', 'crag'], gate: 'web', webs: 1, bones: 1, keep: 'crag', ward: ['rock'], yard: 'rock' },
    icespire: { pal: 'ice', wall: 'ice', tw: ['icespike', 'icespike'], gate: 'port', wisp: '160,240,255', snow: 1, keep: 'icespike', ward: ['icespike'], yard: 'flag' },
    deathkeep: { pal: 'death', wall: 'stone', tw: ['round', 'round'], gate: 'gothic', wisp: '120,255,210', snow: 1, ban: 'death', keep: 'spire', ward: ['tomb'], yard: 'flag' },
    kennel: { pal: 'hell', wall: 'stone', tw: ['square', 'square'], gate: 'port', ban: 'red', spikes: 1, braz: 1, chains: 1, keep: 'bone', ward: ['house'], yard: 'flag' },
    hellgate: { pal: 'hell', wall: 'stone', tw: ['square', 'square'], gate: 'port', ban: 'red', spikes: 1, braz: 1, lava: 1, horns: 1, keep: 'spire', ward: ['house'], yard: 'flag' },
    necropolis: { pal: 'bone', wall: 'bone', tw: ['bone', 'bone'], gate: 'skull', wisp: '120,255,140', ban: 'bone', keep: 'spire', ward: ['tomb'], yard: 'earth' },
    gothic: { pal: 'gothic', wall: 'stone', tw: ['spire', 'spire'], gate: 'gothic', bats: 1, ban: 'night', keep: 'spire', ward: ['house'], yard: 'flag' },
    sunken: { pal: 'sunken', wall: 'rock', tw: ['ruin', 'crag'], gate: 'drowned', wisp: '120,255,170', reeds: 1, keep: 'ruin', ward: ['rock'], yard: 'rock' },
    bonekeep: { pal: 'bone', wall: 'bone', tw: ['bone', 'bone'], gate: 'skull', wisp: '120,255,140', braz: 'g', ban: 'bone', big: 1, keep: 'spire', ward: ['tomb'], yard: 'earth' },
    obsidian: { pal: 'obsid', wall: 'obsidian', tw: ['obsidian', 'obsidian'], gate: 'furnace', lava: 1, smoke: 2, big: 1, keep: 'chimney', ward: ['obsidian'], yard: 'rock' },
    chainpit: { pal: 'chain', wall: 'stone', tw: ['chain', 'chain'], gate: 'pit', pit: 1, braz: 1, spikes: 1, big: 1, ban: 'chain', keep: 'square', ward: ['chain'], yard: 'flag' },
  };


  // --------------------------------------------------------------- sprites (each returns { c, fx: [[kind, x, y, ...]] })
  function bricks(P, Rr, x, y, w, h, base) {
    P.r(x, y, w, h, base);
    for (let yy = y + 1, row = 0; yy < y + h - 1; yy += 4, row++) { let xx = x + (row % 2 ? -3 : 0);
      while (xx < x + w) { const bw = 5 + ((Rr() * 4) | 0), x1 = Math.max(x, xx), x2 = Math.min(x + w, xx + bw); if (x2 - x1 >= 1) P.r(x1, yy, x2 - x1, 3, sh(base, (Rr() - 0.5) * 0.14)); if (xx + bw < x + w) P.r(xx + bw, yy, 1, 3, sh(base, -0.34)); xx += bw + 1; }
      P.r(x, yy + 3, w, 1, sh(base, -0.32)); }
  }
  const win = (P, x, y, w = 3, h = 5, pointed = true) => { P.r(x, y + (pointed ? 1 : 0), w, h - (pointed ? 1 : 0), '#140a08'); if (pointed) P.px(x + (w - 1) / 2, y, '#140a08'); };
  function wallSpr(L, K, sd, snow, raw) {
    const { mk, skull, bone, ROCK } = SA(), Rr = G.Art.rng(sd * 31 + 7), w = 24, h = 40, t = L.wall;
    return mk(w, h, (P, g) => {
      if (t === 'stone') { bricks(P, Rr, 0, 12, w, h - 12, sh(K.stone, -0.04)); P.r(5, 6, 14, 6, sh(K.stone, 0.08)); P.r(5, 6, 1, 6, K.dark); // walkway behind the merlon
        if (sd % 2 === 0) { P.r(0, 1, 5, 11, sh(K.stone, 0.04)); P.r(0, 1, 5, 1, K.light); } else { P.r(0, 6, 5, 6, sh(K.stone, 0.02)); P.r(0, 6, 5, 1, K.light); }
        P.r(19, 8, 5, 4, sh(K.stone, -0.12)); if (L.spikes && sd % 3 === 0) P.p([[0, 6], [-0, 0], [3, 6]], '#2a2228');
        if (L.horns && sd % 2 === 0) P.p([[1, 1], [-1, -4 + 4], [3, 1]], '#d8ccb4');
        if (L.moss) for (let k = 0; k < 10; k++) P.px(Rr() * w, 30 + Rr() * 10, Rr() < 0.5 ? '#4a8a30' : '#3a6a26');
        if (L.chains && sd % 3 === 1) { for (let y = 14; y < 34; y += 2) P.px(10 + Math.sin(y * 0.3), y, '#3a3638'); }
        if (sd === 4) { win(P, 9, 20, 3, 6); } }
      else if (t === 'log') { for (let k = 0; k < 3; k++) { const x = k * 8, top = 4 + ((sd * 3 + k * 5) % 7); P.r(x, top + 3, 8, h - top - 3, sh(K.stone, (k - 1) * 0.06)); P.r(x, top + 3, 2, h - top - 3, sh(K.stone, 0.18)); P.r(x + 6, top + 3, 2, h - top - 3, sh(K.stone, -0.3));
          P.p([[x, top + 4], [x + 4, top], [x + 8, top + 4]], sh(K.stone, 0.12)); for (let y = top + 8; y < h; y += 5 + Rr() * 3) P.r(x + 2 + Rr() * 3, y, 2, 1, sh(K.stone, -0.35)); }
        P.r(0, 22, w, 2, '#5a4a30'); P.r(0, 22, w, 1, '#7a6a48'); // a rope binding
        if (L.skulls && sd % 2) skull(P, 12, 18, 1); if (L.ban === 'orc' && sd % 3 === 0) P.r(2, 28, 20, 2, '#8a1a12'); }
      else if (t === 'bone') { P.r(0, 12, w, h - 12, sh(K.dark, -0.2)); // a wall of heaped bones: long bones laid crosswise, skulls in the gaps
        for (let y = 14; y < h; y += 4) for (let x = -4 + (y % 8 ? 0 : 4); x < w; x += 9) bone(P, x, y + Rr(), x + 7, y + (Rr() - 0.5) * 2, 1.3);
        for (let k = 0; k < 3; k++) skull(P, 4 + k * 8 + Rr() * 2, 18 + ((k * 7 + sd * 5) % 16), 1);
        for (let x = 0; x < w; x += 6) { P.p([[x, 12], [x + 2.5, 2 + ((x + sd) % 3) * 2], [x + 5, 12]], K.stone); P.px(x + 2.5, 3 + ((x + sd) % 3) * 2, K.light); } } // rib-spikes along the top
      else if (t === 'obsidian') { P.r(0, 14, w, h - 14, K.stone); for (let k = 0; k < 4; k++) { const x = k * 6, top = 2 + ((sd * 5 + k * 7) % 10); P.p([[x, 16], [x + 3, top], [x + 6, 16]], sh(K.stone, 0.06 * (k % 2))); P.l(x + 2, top + 3, x + 2, 15, 0.8, K.light); }
        for (let k = 0; k < 3; k++) { let x = 3 + Rr() * 18, y = 18; for (let s = 0; s < 8; s++) { P.px(x, y, Rr() < 0.4 ? '#ffb040' : '#ff5a14'); x += (Rr() - 0.5) * 2; y += 2.4; } } // lava seams
        for (let k = 0; k < 6; k++) P.l(Rr() * w, 18 + Rr() * 18, Rr() * w, 18 + Rr() * 20, 0.6, sh(K.light, 0.1)); }
      else if (t === 'rock') { const R0 = { rock: K.stone, dark: K.dark, light: K.light }, pts = [[0, h], [0, 12]]; for (let x = 3; x < w; x += 4) pts.push([x, 4 + Rr() * 9]); pts.push([w, 10], [w, h]);
        P.p(pts, K.stone); for (let k = 0; k < 6; k++) { const x = Rr() * w, y = 12 + Rr() * 24; P.p([[x, y], [x + 6, y - 2], [x + 8, y + 4], [x + 2, y + 6]], Rr() < 0.5 ? sh(K.stone, 0.12) : sh(K.stone, -0.14)); }
        if (snow && sd % 3 === 0) for (let i = 2; i < pts.length - 2; i++) P.l(pts[i][0], pts[i][1] + 1, pts[i + 1][0], pts[i + 1][1] + 1, 1.6, '#eef6fc');
        if (L.webs && sd % 2) { for (let k = 0; k < 5; k++) P.l(2 + k * 5, 10, 12, 26, 0.6, 'rgba(230,230,240,0.85)'); P.l(4, 16, 20, 18, 0.6, 'rgba(230,230,240,0.85)'); }
        if (L.reeds) for (let k = 0; k < 4; k++) P.l(3 + k * 5, h, 3 + k * 5 + (Rr() - 0.5) * 3, h - 9 - Rr() * 4, 0.8, '#3e5a32'); void R0; }
      else if (t === 'thorn') { P.r(0, 14, w, h - 14, sh(K.dark, -0.2)); // a wall of twisted roots and thorns
        for (let k = 0; k < 7; k++) { const y = 10 + k * 4 + Rr() * 3; P.l(-2, y, w + 2, y + (Rr() - 0.5) * 8, 2 + Rr(), sh(K.stone, (Rr() - 0.5) * 0.3)); }
        for (let k = 0; k < 10; k++) { const x = Rr() * w, y = 8 + Rr() * 28; P.p([[x, y], [x + 1.5, y - 3], [x + 2, y]], '#1e140e'); }
        for (let k = 0; k < 5; k++) P.e(Rr() * w, 6 + Rr() * 10, 2.5, 1.6, Rr() < 0.5 ? '#2e4a26' : '#3a5a2e'); // dark leaves on top
        for (let k = 0; k < 3; k++) P.px(Rr() * w, 16 + Rr() * 20, '#c8ff8a'); }
      else if (t === 'ice') { for (let k = 0; k < 3; k++) { const y = 10 + k * 10; P.r(0, y, w, 10, sh(K.stone, (k % 2) * 0.06)); P.r(0, y, w, 1, K.light); P.r(0, y + 9, w, 1, K.dark); P.r(8 + (k % 2) * 6, y, 1, 10, K.dark); }
        for (let x = 0; x < w; x += 6) P.p([[x, 10], [x + 3, 2 + ((x + sd) % 4)], [x + 6, 10]], sh(K.light, -0.1)); for (let k = 0; k < 8; k++) P.px(Rr() * w, 12 + Rr() * 26, '#ffffff'); }
      else if (t === 'mega') { // great rough blocks: a flat wall-walk, a huge block merlon on the field side, a rough face below
        P.r(0, 10, w, h - 10, K.stone); P.r(0, 10, w, 14, sh(K.stone, 0.04)); P.r(0, 24, w, 1, K.dark); P.r(11 + (sd % 3) * 2, 12, 1, 12, K.dark); P.r(5 + (sd % 2) * 9, 25, 1, h - 25, K.dark);
        P.r(5, 5, 19, 6, sh(K.stone, 0.12)); P.r(5, 5, 1, 6, sh(K.dark, -0.1)); // the walk
        const mt = sd % 2 ? 0 : 4; P.r(0, mt, 6, 11 - mt, sh(K.stone, 0.06)); P.r(5, mt + 1, 1, 10 - mt, sh(K.stone, -0.25)); // the block merlon
        for (let k = 0; k < 10; k++) P.px(Rr() * w, 12 + Rr() * 26, sh(K.stone, -0.25));
        if (snow) { P.r(0, mt, 6, 2, '#eef6fc'); for (let k = 0; k < 4; k++) P.px(6 + Rr() * 17, 5 + Rr() * 2, '#eef6fc'); } }
    }, raw ? null : { seed: sd + 3, noise: 0.06, grad: 0.08 });
  }

  // towers: big at the ends of the wall, small flanking the gate. Origin: bottom-centre. fx in sprite coords.
  function towerSpr(type, L, K, big, sd, snow, smokeOK) {
    const { mk, skull, bone } = SA(), Rr = G.Art.rng(sd * 17 + (big ? 3 : 9)), fx = [];
    const S = typeof big === 'number' ? big : big ? 1 : 0.68, bw = Math.round(30 * S), x0 = 8, W0 = bw + 16;
    let c;
    if (type === 'round' || type === 'ruin') { const bh = Math.round(58 * S), w = W0, h = bh + 22; c = mk(w, h, (P, g) => {
        const y0 = h - bh; for (let x = 0; x < bw; x++) { const t = x / (bw - 1); P.r(x0 + x, y0, 1, bh, sh(K.stone, 0.24 - t * 0.6)); }
        for (let y = y0 + 3; y < h - 5; y += 5) for (let x = 0; x < bw; x++) { const t = (x / (bw - 1)) * 2 - 1; P.px(x0 + x, y + Math.round(Math.sqrt(Math.max(0, 1 - t * t)) * 1.5), sh(K.stone, -0.3 - (t > 0 ? t * 0.25 : 0))); }
        P.p([[x0 - 3, h], [x0 + bw + 3, h], [x0 + bw + 1, h - 7], [x0 - 1, h - 7]], sh(K.stone, -0.2));
        if (type === 'ruin') { g.globalCompositeOperation = 'destination-out'; // a broken top: bites out of the masonry
          for (let x = -1; x <= bw; x++) { const cut = 3 + Math.abs(Math.sin(x * 0.9 + sd)) * 10 + (x > bw * 0.6 ? 6 : 0); g.fillStyle = '#000'; g.fillRect(x0 + x, y0 - 2, 1, cut); } g.globalCompositeOperation = 'source-over';
          for (let k = 0; k < 14; k++) P.px(x0 + Rr() * bw, y0 + Rr() * bh * 0.6, Rr() < 0.5 ? '#4a8a30' : '#3a6a26'); }
        else { P.r(x0 - 2, y0 - 5, bw + 4, 5, sh(K.stone, 0.06)); P.r(x0 - 2, y0 - 5, bw + 4, 1, K.light); for (let x = x0 - 2; x < x0 + bw + 2; x += 6) { P.r(x, y0 - 11, 4, 6, sh(K.stone, 0.1 - (x - x0) / bw * 0.4)); P.r(x, y0 - 11, 4, 1, K.light); } }
        win(P, x0 + bw / 2 - 2, y0 + 10, 4, 7); fx.push(['glow', x0 + bw / 2, y0 + 14, 10]); for (const t of [0.25, 0.75]) P.r(x0 + Math.round(t * bw), y0 + 26, 1, 6, '#140c10');
        if (snow) P.r(x0 - 2, y0 - 12, bw + 4, 2, '#eef6fc');
        if (type !== 'ruin') fx.push(['flag', x0 + bw / 2, y0 - 11]);
      }, { seed: sd, noise: 0.06, grad: 0.12 }); }
    else if (type === 'square') { const bh = Math.round(60 * S), w = W0, h = bh + 18; c = mk(w, h, (P) => {
        const y0 = h - bh; bricks(P, Rr, x0, y0, bw, bh, K.stone); P.r(x0 + bw - 6, y0, 6, bh, 'rgba(0,0,0,0.25)'); P.r(x0, y0, 1, bh, K.light);
        P.r(x0 - 2, y0 - 4, bw + 4, 5, sh(K.stone, 0.06)); for (let x = x0 - 2; x < x0 + bw + 2; x += 6) { P.r(x, y0 - 10, 4, 6, sh(K.stone, 0.08)); P.r(x, y0 - 10, 4, 1, K.light); }
        if (L.horns) { P.p([[x0 - 2, y0 - 9], [x0 - 7, y0 - 18], [x0 + 1, y0 - 10]], '#d8ccb4'); P.p([[x0 + bw + 2, y0 - 9], [x0 + bw + 7, y0 - 18], [x0 + bw - 1, y0 - 10]], '#d8ccb4'); }
        for (const yy of [y0 + 10, y0 + 30]) { win(P, x0 + bw / 2 - 2, yy, 4, 7); fx.push(['glow', x0 + bw / 2, yy + 4, 9]); }
        if (L.chains) for (let y = y0 + 4; y < y0 + 40; y += 2) P.px(x0 + 4 + Math.sin(y * 0.4), y, '#4a4448');
        if (snow) P.r(x0 - 2, y0 - 11, bw + 4, 2, '#eef6fc');
        fx.push(['flag', x0 + bw / 2, y0 - 10]);
      }, { seed: sd, noise: 0.06, grad: 0.1 }); }
    else if (type === 'spire') { const bh = Math.round(56 * S), rh = Math.round(40 * S), w = W0, h = bh + rh + 6; c = mk(w, h, (P) => { // gothic: buttressed shaft, lancet windows, a needle roof with pinnacles
        const y0 = h - bh, cx = x0 + bw / 2; bricks(P, Rr, x0 + 2, y0, bw - 4, bh, K.stone); P.r(x0 + bw - 7, y0, 5, bh, 'rgba(0,0,0,0.3)');
        for (const bx of [x0 - 2, x0 + bw - 2]) { P.p([[bx, h], [bx + 4, h], [bx + 4, y0 + 18], [bx + 2, y0 + 12]], sh(K.stone, bx < cx ? 0.1 : -0.15)); }
        P.p([[x0 - 1, y0 + 1], [x0 + bw + 1, y0 + 1], [cx, y0 - rh]], K.roof); P.p([[cx, y0 - rh], [x0 + bw + 1, y0 + 1], [cx + 1, y0 + 1]], sh(K.roof, -0.35)); P.l(cx, y0 - rh, cx, y0 - rh - 6, 1, '#8a8a92');
        for (const px of [x0 - 1, x0 + bw + 1]) P.p([[px - 2, y0 + 2], [px + 2, y0 + 2], [px, y0 - 9]], sh(K.roof, 0.1));
        for (let yy = y0 - rh + 10; yy < y0; yy += 6) { const k = (yy - (y0 - rh)) / rh, hw = (bw / 2 + 1) * k; P.r(cx - hw, yy, hw * 2, 1, sh(K.roof, -0.45)); }
        for (const yy of [y0 + 8, y0 + 28]) { P.r(cx - 2, yy + 1, 4, 10, '#120808'); P.px(cx - 1, yy, '#120808'); P.px(cx, yy, '#120808'); fx.push(['glow', cx, yy + 6, 10]); }
        if (L.horns) { P.p([[x0 - 1, y0 - 2], [x0 - 8, y0 - 12], [x0 + 2, y0 - 4]], '#d8ccb4'); P.p([[x0 + bw + 1, y0 - 2], [x0 + bw + 8, y0 - 12], [x0 + bw - 2, y0 - 4]], '#d8ccb4'); }
        if (snow) P.l(cx, y0 - rh + 4, cx - 6, y0 - 6, 1.6, '#eef6fc');
        fx.push(['flag', cx, y0 - rh - 6]); if (L.bats) fx.push(['bats', cx, y0 - rh - 8]);
      }, { seed: sd, noise: 0.05, grad: 0.12 }); }
    else if (type === 'bone') { const bh = Math.round(64 * S), w = W0 + 6, h = bh + 20; c = mk(w, h, (P) => { // a spine of vertebrae, ribs flaring out, a great skull on top
        const cx = w / 2, y0 = h - bh;
        for (let y = h - 3, k = 0; y > y0 + 6; y -= 6, k++) { const r = (bw / 2) * (1 - k * 0.04); P.e(cx, y, r, 3.2, K.stone); P.e(cx - r * 0.3, y - 1, r * 0.5, 1.2, K.light); P.r(cx - r, y + 2, r * 2, 1, K.dark);
          if (k % 2 === 0) { P.l(cx - r, y, cx - r - 5, y - 8, 1.4, K.stone); P.l(cx + r, y, cx + r + 5, y - 8, 1.4, sh(K.stone, -0.15)); } }
        const sy = y0 + 2; P.e(cx, sy, bw / 2 + 3, bw / 2.4, K.light); P.r(cx - bw / 3, sy + 4, bw * 0.66, 6, K.stone); P.e(cx - bw / 5, sy, 3.4, 3.4, '#0a0806'); P.e(cx + bw / 5, sy, 3.4, 3.4, '#0a0806');
        for (let x = cx - bw / 3 + 1; x < cx + bw / 3; x += 3) P.r(x, sy + 7, 2, 3, K.light); P.p([[cx, sy + 2], [cx - 1.6, sy + 5], [cx + 1.6, sy + 5]], '#0a0806');
        P.p([[cx - bw / 2, sy - 2], [cx - bw / 2 - 8, sy - 14], [cx - bw / 2 + 2, sy - 6]], K.light); P.p([[cx + bw / 2, sy - 2], [cx + bw / 2 + 8, sy - 14], [cx + bw / 2 - 2, sy - 6]], K.stone); // horns
        fx.push(['eyes', cx - bw / 5, sy, cx + bw / 5, sy]);
      }, { seed: sd, noise: 0.05, grad: 0.06 }); }
    else if (type === 'obsidian') { const bh = Math.round(76 * S), w = W0 + 4, h = bh + 6; c = mk(w, h, (P) => { // a jagged spike of black glass, seamed with lava, its tip glowing
        const cx = w / 2, y0 = h - bh; P.p([[cx - bw / 2 - 2, h], [cx - bw / 2 + 2, y0 + 30], [cx - 4, y0 + 8], [cx, y0], [cx + 5, y0 + 14], [cx + bw / 2, y0 + 34], [cx + bw / 2 + 2, h]], K.stone);
        P.p([[cx - bw / 2 - 2, h], [cx - bw / 2 + 2, y0 + 30], [cx - 4, y0 + 8], [cx, y0], [cx - 1, y0 + 40], [cx - 4, h]], sh(K.light, -0.1)); // the lit facet
        for (const [a, b2] of [[[cx - 10, y0 + 44], [cx - 16, y0 + 26]], [[cx + 8, y0 + 50], [cx + 16, y0 + 30]]]) P.p([a, b2, [a[0] + 4, a[1] + 6]], sh(K.stone, 0.08));
        for (let k = 0; k < 5; k++) P.l(cx - 6 + k * 3, y0 + 14 + k * 9, cx - 4 + k * 3, y0 + 30 + k * 8, 0.7, K.light);
        for (let k = 0; k < 3; k++) { let x = cx - 6 + k * 6, y = y0 + 26; for (let s = 0; s < 14; s++) { P.px(x, y, Rr() < 0.4 ? '#ffb040' : '#ff5a14'); x += (Rr() - 0.5) * 2; y += 3; } }
        fx.push(['glow', cx, y0 + 2, 12, '255,120,30'], ['ember', cx, y0 + 2]);
      }, { seed: sd, noise: 0.04, grad: 0.06 }); }
    else if (type === 'chain') { const bh = Math.round(80 * S), w = W0 + 10, h = bh + 6; c = mk(w, h, (P) => { // a thin black iron spire, hooks and chains swinging from its arms
        const cx = w / 2, y0 = h - bh; P.p([[cx - 6, h], [cx - 3, y0 + 20], [cx, y0], [cx + 3, y0 + 20], [cx + 6, h]], K.stone); P.p([[cx - 6, h], [cx - 3, y0 + 20], [cx, y0], [cx - 1, h]], K.light);
        for (const [ay, d] of [[y0 + 22, -1], [y0 + 34, 1], [y0 + 48, -1]]) { const ax = cx + d * 13; P.l(cx, ay, ax, ay - 4, 1.6, K.stone); P.p([[ax - 1, ay - 7], [ax + 1, ay - 7], [ax, ay - 11]], K.stone);
          for (let k = 0; k < 9; k++) P.px(ax + Math.sin(k * 0.5) * 1.2, ay - 3 + k * 2, k % 2 ? '#6a6266' : '#3a3438'); P.l(ax, ay + 15, ax + d * 2, ay + 18, 1, '#8a8288'); }
        P.r(cx - 4, y0 + 8, 8, 3, '#2a0a08'); fx.push(['glow', cx, y0 + 10, 12, '255,70,20']);
        for (let k = 0; k < 6; k++) P.p([[cx - 6 + k * 2, h - 10 - k * 6], [cx - 10 + k * 2, h - 14 - k * 6], [cx - 6 + k * 2, h - 12 - k * 6]], '#1a0c0a'); // barbs
      }, { seed: sd, noise: 0.04, grad: 0.05 }); }
    else if (type === 'log') { const bh = Math.round(64 * S), w = W0 + 4, h = bh + 8; c = mk(w, h, (P) => { // a stilted watchtower: braced legs, a plank hut, a hide roof
        const cx = w / 2, y0 = h - bh, hy = y0 + 18; for (const lx of [cx - bw / 2 + 2, cx + bw / 2 - 2]) P.l(lx, h, lx + (lx < cx ? 3 : -3), hy, 2.4, K.stone);
        P.l(cx - bw / 2 + 3, h - 4, cx + bw / 2 - 4, hy + 6, 1.2, K.dark); P.l(cx + bw / 2 - 3, h - 4, cx - bw / 2 + 4, hy + 6, 1.2, K.dark);
        P.r(cx - bw / 2, hy - 14, bw, 16, K.stone); for (let x = cx - bw / 2; x < cx + bw / 2; x += 3) P.r(x + 2, hy - 14, 1, 16, K.dark); P.r(cx - bw / 2, hy + 1, bw, 2, K.dark);
        P.p([[cx - bw / 2 - 4, hy - 13], [cx, y0 - 2], [cx + bw / 2 + 4, hy - 13]], K.roof); P.p([[cx, y0 - 2], [cx + bw / 2 + 4, hy - 13], [cx + 1, hy - 13]], sh(K.roof, -0.3));
        win(P, cx - 3, hy - 10, 6, 5, false); fx.push(['glow', cx, hy - 8, 10]);
        if (L.skulls) skull(P, cx, hy + 5, 1.1); fx.push(['flag', cx, y0 - 2]);
        if (snow) P.l(cx - bw / 2 - 2, hy - 14, cx, y0, 1.8, '#eef6fc');
      }, { seed: sd, noise: 0.07, grad: 0.08 }); }
    else if (type === 'junk') { const bh = Math.round(62 * S), w = W0 + 6, h = bh + 10; c = mk(w, h, (P) => { // a goblin junk tower: crates and planks stacked crooked, a patched roof, a crane arm
        const cx = w / 2; let y = h, lean = 0; const cols = ['#7a5634', '#6a4a2c', '#8a6238', '#5e4228'];
        for (let k = 0; y > h - bh + 12; k++) { const bw2 = bw - k * 2, bh2 = 9 + (k % 2) * 3; lean += (k % 2 ? 1 : -0.6); P.r(cx - bw2 / 2 + lean, y - bh2, bw2, bh2, cols[k % 4]); P.r(cx - bw2 / 2 + lean, y - bh2, bw2, 1, sh(cols[k % 4], 0.25)); P.l(cx - bw2 / 2 + lean, y - bh2, cx + bw2 / 2 + lean, y, 0.8, sh(cols[k % 4], -0.35)); y -= bh2; }
        P.p([[cx - bw / 2 - 2 + lean, y + 2], [cx + lean, y - 10], [cx + bw / 2 + 2 + lean, y + 2]], '#8a3a2a'); P.p([[cx + lean, y - 10], [cx + bw / 2 + 2 + lean, y + 2], [cx + 2 + lean, y + 2]], '#5a6a3a');
        P.l(cx + lean, y - 4, cx + bw / 2 + 10, y - 8, 1.2, '#5a3a22'); P.l(cx + bw / 2 + 10, y - 8, cx + bw / 2 + 10, y + 4, 0.8, '#3a2a1a'); // crane arm, a rope
        win(P, cx - 2 + lean, h - bh + 22, 4, 4, false); fx.push(['glow', cx + lean, h - bh + 24, 9], ['flag', cx + lean, y - 10]);
      }, { seed: sd, noise: 0.07, grad: 0.08 }); }
    else if (type === 'tree') { const bh = Math.round(70 * S), w = W0 + 14, h = bh + 8; c = mk(w, h, (P) => { // a gnarled hold-tree: twisted trunk, a lantern in its hollow, grasping branches
        const cx = w / 2, y0 = h - bh; for (let y = h; y > y0 + 16; y -= 2) { const t = (h - y) / bh, ww = bw * (0.62 - t * 0.28) + Math.sin(y * 0.3) * 1.5; P.r(cx - ww / 2 + Math.sin(y * 0.12) * 2, y - 2, ww, 2, sh(K.stone, Math.sin(y * 0.5) * 0.08)); }
        for (const [d, yy] of [[-1, y0 + 20], [1, y0 + 26], [-1, y0 + 36], [1, y0 + 14]]) { P.l(cx, yy, cx + d * 16, yy - 12, 2, K.stone); P.l(cx + d * 16, yy - 12, cx + d * 20, yy - 20, 1, K.stone); P.l(cx + d * 12, yy - 9, cx + d * 18, yy - 6, 1, K.stone); }
        for (let k = 0; k < 9; k++) P.e(cx + (Rr() - 0.5) * 36, y0 + 4 + Rr() * 16, 3.5, 2.4, Rr() < 0.5 ? K.roof : sh(K.roof, -0.2));
        P.l(cx - bw * 0.3, h, cx - bw * 0.5, h - 3, 2, K.stone); P.l(cx + bw * 0.3, h, cx + bw * 0.5, h - 2, 2, K.stone); // roots
        P.e(cx, y0 + 44, 4, 6, '#100a06'); fx.push(['glow', cx, y0 + 46, 11]);
        for (let k = 0; k < 6; k++) P.l(cx - 8 + Rr() * 16, y0 + 50 + Rr() * 10, cx - 8 + Rr() * 16, y0 + 54 + Rr() * 10, 0.6, sh(K.stone, -0.3));
      }, { seed: sd, noise: 0.06, grad: 0.1 }); }
    else if (type === 'mega') { const bh = Math.round(62 * S), w = W0 + 8, h = bh + 12; c = mk(w, h, (P) => { // a trilithon: two great standing stones and a lintel, runes glowing on them
        const cx = w / 2, y0 = h - bh; for (const [x, f] of [[cx - bw / 2, 0.1], [cx + bw / 2 - 9, -0.12]]) { P.p([[x, h], [x + 1, y0 + 6], [x + 9, y0 + 4], [x + 10, h]], sh(K.stone, f)); P.l(x + 1, y0 + 6, x + 1, h, 1, f > 0 ? K.light : K.dark); }
        P.p([[cx - bw / 2 - 4, y0 + 6], [cx - bw / 2 - 3, y0 - 4], [cx + bw / 2 + 4, y0 - 6], [cx + bw / 2 + 5, y0 + 4]], sh(K.stone, 0.04)); P.r(cx - bw / 2 - 3, y0 - 4, bw + 7, 1, K.light);
        for (const [rx, ry] of [[cx - bw / 2 + 4, y0 + 18], [cx + bw / 2 - 5, y0 + 26], [cx - bw / 2 + 4, y0 + 34]]) { P.l(rx - 1, ry, rx + 1, ry - 3, 0.8, '#0e1a12'); P.l(rx + 1, ry - 3, rx + 1, ry + 3, 0.8, '#0e1a12'); fx.push(['rune', rx, ry]); }
        if (snow) { P.r(cx - bw / 2 - 3, y0 - 6, bw + 7, 2, '#eef6fc'); P.r(cx - bw / 2, y0 + 3, 9, 1, '#eef6fc'); }
      }, { seed: sd, noise: 0.07, grad: 0.08 }); }
    else if (type === 'crag') { const bh = Math.round(70 * S), w = W0 + 8, h = bh + 6; c = mk(w, h, (P, g) => { // a rock pinnacle (a roost, a nest of webs)
        const cx = w / 2, y0 = h - bh, pts = [[cx - bw / 2 - 4, h], [cx - bw / 2, y0 + 40], [cx - bw / 3, y0 + 22], [cx - 5, y0 + 6], [cx + 2, y0], [cx + 7, y0 + 10], [cx + bw / 3, y0 + 26], [cx + bw / 2 + 2, y0 + 44], [cx + bw / 2 + 4, h]];
        P.p(pts, K.stone); P.p([[cx - bw / 2 - 4, h], [cx - bw / 2, y0 + 40], [cx - bw / 3, y0 + 22], [cx - 5, y0 + 6], [cx - 2, y0 + 30], [cx - 6, h]], K.light);
        for (let k = 0; k < 7; k++) { const y = y0 + 14 + k * 8; P.l(cx - bw / 3, y, cx + bw / 2, y - 3, 0.8, K.dark); }
        if (snow) { P.p([[cx - 5, y0 + 6], [cx + 2, y0], [cx + 7, y0 + 10], [cx, y0 + 8]], '#eef6fc'); }
        if (L.nest) { P.e(cx, y0 + 2, 9, 3, '#5a4028'); for (let k = 0; k < 10; k++) P.l(cx - 9 + k * 2, y0 + 3, cx - 7 + k * 2, y0 - 1, 0.8, '#7a5a38'); P.e(cx - 2, y0, 1.6, 1.3, '#d8d0b8'); P.e(cx + 2, y0 - 0.5, 1.5, 1.2, '#c8c0a8'); bone(P, cx + 4, y0 + 5, cx + 11, y0 + 9, 1); }
        if (L.webs) { for (let k = 0; k < 6; k++) P.l(cx - 14 + k * 5, y0 + 10, cx, y0 + 34, 0.6, 'rgba(230,230,240,0.85)'); for (let r = 6; r < 20; r += 5) P.l(cx - r, y0 + 14 + r * 0.5, cx + r * 0.8, y0 + 16 + r * 0.5, 0.6, 'rgba(230,230,240,0.85)'); P.e(cx + 6, y0 + 40, 2.5, 3.2, '#e8e4d8'); P.e(cx - 8, y0 + 46, 2.2, 2.8, '#d8d4c8'); }
        if (L.reeds) for (let k = 0; k < 5; k++) P.l(cx - bw / 2 + k * 4, h, cx - bw / 2 + k * 4 + (Rr() - 0.5) * 3, h - 10 - Rr() * 5, 0.8, '#3e5a32');
        if (L.lava) fx.push(['glow', cx, y0 + 30, 8, '255,110,30']);
      }, { seed: sd, noise: 0.07, grad: 0.1 }); }
    else if (type === 'eye') { const bh = Math.round(70 * S), w = W0 + 8, h = bh + 8; c = mk(w, h, (P) => { // a fleshy stalk, veined, a great eye crowning it, tendrils at its foot
        const cx = w / 2, y0 = h - bh; for (let y = h; y > y0 + 18; y -= 2) { const t = (h - y) / bh, ww = bw * (0.55 - t * 0.2) + Math.sin(y * 0.4) * 1.4; P.r(cx - ww / 2 + Math.sin(y * 0.15) * 2, y - 2, ww, 2, sh(K.stone, Math.sin(y * 0.3) * 0.08 + 0.02)); }
        for (let k = 0; k < 5; k++) { let x = cx - 4 + Rr() * 8, y = h - 4; for (let s = 0; s < 18; s++) { P.px(x, y, '#a83a5a'); x += (Rr() - 0.5) * 1.6; y -= 2.6; } }
        for (const d of [-1, 1]) for (let k = 0; k < 2; k++) P.l(cx + d * 6, h - 2, cx + d * (14 + k * 6), h - 6 - k * 4, 1.6, K.stone);
        const ey = y0 + 12; P.e(cx, ey, bw / 2 + 3, bw / 2.6, '#f0e8e0'); P.e(cx + 1, ey, 6, 6, '#c8302a'); P.e(cx + 1, ey, 2.5, 4.5, '#0a0406'); P.px(cx - 1, ey - 2, '#ffffff');
        P.p([[cx - bw / 2 - 4, ey - 2], [cx, ey - bw / 2.2 - 3], [cx + bw / 2 + 4, ey - 2], [cx, ey - bw / 2.8]], K.stone); // a heavy lid
        fx.push(['iris', cx + 1, ey]);
      }, { seed: sd, noise: 0.05, grad: 0.08 }); }
    else if (type === 'icespike') { const bh = Math.round(74 * S), w = W0 + 6, h = bh + 4; c = mk(w, h, (P) => { // a cluster of ice crystals, faceted, lit cold from within
        const cx = w / 2, y0 = h - bh; for (const [dx, hh, ww, f] of [[-8, 0.62, 9, -0.05], [8, 0.7, 10, -0.12], [0, 1, 12, 0.04]]) { const tx = cx + dx, ty = h - bh * hh;
          P.p([[tx - ww / 2, h], [tx - ww / 2, ty + ww], [tx, ty], [tx + ww / 2, ty + ww], [tx + ww / 2, h]], sh(K.stone, f)); P.p([[tx - ww / 2, h], [tx - ww / 2, ty + ww], [tx, ty], [tx, h]], sh(K.light, -0.12 + f)); P.l(tx, ty + 2, tx, h, 0.8, '#ffffff'); }
        fx.push(['glow', cx, y0 + 30, 12, '140,230,255']);
      }, { seed: sd, noise: 0.03, grad: 0.06 }); }
    else if (type === 'chimney') { const bh = Math.round(76 * S), w = W0, h = bh + 4; c = mk(w, h, (P) => { // a forge stack: brick, iron bands, a glowing vent, smoke pouring out
        const cx = w / 2, y0 = h - bh, sw = bw * 0.66; bricks(P, Rr, cx - sw / 2, y0 + 4, sw, bh - 4, K.stone); P.r(cx + sw / 2 - 4, y0 + 4, 4, bh - 4, 'rgba(0,0,0,0.3)');
        P.r(cx - sw / 2 - 2, y0, sw + 4, 5, sh(K.stone, 0.1)); P.r(cx - sw / 2 - 2, y0, sw + 4, 1, K.light);
        for (const yy of [y0 + 18, y0 + 40, y0 + 62]) { P.r(cx - sw / 2 - 1, yy, sw + 2, 2, '#2a2628'); P.r(cx - sw / 2 - 1, yy, sw + 2, 1, '#5a5458'); }
        P.r(cx - 3, y0 + 26, 6, 6, '#1a0806'); P.r(cx - 2, y0 + 27, 4, 4, '#ff8a2a'); P.px(cx - 1, y0 + 28, '#ffe080'); fx.push(['glow', cx, y0 + 29, 12, '255,140,40'], ['smoke', cx, y0 - 1, 2]);
      }, { seed: sd, noise: 0.05, grad: 0.08 }); }
    if (!c) return towerSpr('round', L, K, big, sd, snow, smokeOK);
    if (smokeOK && L.smoke && type !== 'chimney' && type !== 'eye' && type !== 'icespike') fx.push(['smoke', c.width / 2, 6, L.smoke]);
    if (!smokeOK) for (let i = fx.length - 1; i >= 0; i--) if (fx[i][0] === 'smoke' && type !== 'chimney') fx.splice(i, 1);
    return { c, fx };
  }

  // the gatehouse / keep at the middle, behind the boss. Origin: bottom-centre.
  function gateSpr(L, K, snow) {
    const { mk, skull, bone } = SA(), Rr = G.Art.rng(77), fx = [], t = L.gate, big = !!L.big, w = big ? 64 : 56, h = big ? 78 : 66;
    const c = mk(w, h, (P, g) => {
      const cx = w / 2;
      if (t === 'port' || t === 'gothic' || t === 'hall' || t === 'furnace' || t === 'pit') {
        const top = t === 'hall' ? 18 : 12; bricks(P, Rr, 4, top, w - 8, h - top, t === 'hall' ? sh(K.stone, 0.04) : K.stone); P.r(w - 12, top, 8, h - top, 'rgba(0,0,0,0.25)'); P.r(4, top, 1, h - top, K.light);
        if (t !== 'hall') for (let x = 4; x < w - 4; x += 7) { P.r(x, top - 7, 5, 7, sh(K.stone, 0.08)); P.r(x, top - 7, 5, 1, K.light); }
        if (t === 'hall') { P.p([[0, top + 2], [cx, 0], [w, top + 2]], K.roof); P.p([[cx, 0], [w, top + 2], [cx + 1, top + 2]], sh(K.roof, -0.3)); for (let k = 0; k < 4; k++) P.l(cx - 2 - k * 6, 4 + k * 3.5, cx + 2 + k * 6, 4 + k * 3.5, 0.8, sh(K.roof, -0.4));
          P.p([[0, top + 2], [-2, top - 6], [6, top - 2]], '#c8b48a'); P.p([[w, top + 2], [w + 2, top - 6], [w - 6, top - 2]], '#c8b48a'); // carved beast heads on the gable ends
          if (snow) P.p([[2, top], [cx, 2], [w - 2, top], [cx, 6]], '#eef6fc'); }
        const aw = t === 'hall' ? 30 : 22, ab = h, at = h - (t === 'hall' ? 34 : 30);
        if (t === 'gothic') { P.p([[cx - aw / 2 - 2, ab], [cx - aw / 2 - 2, at + 8], [cx, at - 6], [cx + aw / 2 + 2, at + 8], [cx + aw / 2 + 2, ab]], K.light); P.p([[cx - aw / 2, ab], [cx - aw / 2, at + 8], [cx, at - 4], [cx + aw / 2, at + 8], [cx + aw / 2, ab]], '#0c0608');
          P.e(cx, top + 8, 7, 7, L.pal === 'gothic' ? '#2a0a10' : '#0a1a1e'); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; P.l(cx, top + 8, cx + Math.cos(a) * 6, top + 8 + Math.sin(a) * 6, 0.8, '#120608'); } fx.push(['glow', cx, top + 8, 14], ['rose', cx, top + 8]);
          P.l(cx, at - 4, cx, ab, 1, '#2a1a20'); }
        else { P.e(cx, at + 6, aw / 2 + 2, aw / 2 + 2, K.light); P.r(cx - aw / 2 - 2, at + 6, aw + 4, ab - at - 6, K.light); P.e(cx, at + 6, aw / 2, aw / 2, '#0c0806'); P.r(cx - aw / 2, at + 6, aw, ab - at - 6, '#0c0806'); }
        if (t === 'port') { for (let x = cx - aw / 2 + 1; x <= cx + aw / 2 - 1; x += 3) P.r(x, at - 2, 1, 16, '#5a4a46'); for (let y = at + 2; y < at + 14; y += 4) P.r(cx - aw / 2 + 1, y, aw - 2, 1, '#4a3a36'); fx.push(['glow', cx, ab - 8, 16]); }
        if (t === 'hall') { P.r(cx - aw / 2, at + 4, aw, ab - at - 4, '#4a3020'); for (let x = cx - aw / 2; x < cx + aw / 2; x += 5) P.r(x, at + 4, 1, ab - at - 4, '#2a1a10'); P.r(cx - aw / 2, at + 12, aw, 2, '#3a3a40'); P.r(cx - aw / 2, ab - 8, aw, 2, '#3a3a40'); P.r(cx, at + 4, 1, ab - at - 4, '#140a06'); P.e(cx - 3, at + 20, 1.6, 1.6, '#8a8a92'); P.e(cx + 4, at + 20, 1.6, 1.6, '#8a8a92'); }
        if (t === 'furnace') { P.e(cx, at + 8, aw / 2 - 2, aw / 2 - 2, '#ff6a14'); P.r(cx - aw / 2 + 2, at + 8, aw - 4, ab - at - 8, '#ff6a14'); P.e(cx, at + 14, aw / 2 - 6, aw / 2 - 6, '#ffb040'); P.r(cx - aw / 2 + 6, at + 14, aw - 12, ab - at - 14, '#ffb040'); P.r(cx - 4, ab - 8, 8, 8, '#ffe080');
          for (let x = cx - aw / 2 + 2; x < cx + aw / 2 - 2; x += 4) P.r(x, at + 6, 1, ab - at - 6, '#2a1a14'); fx.push(['glow', cx, ab - 10, 30, '255,120,30'], ['flicker', cx, ab - 10]); }
        if (t === 'pit') { for (const d of [-1, 1]) for (let k = 0; k < 3; k++) { const x = cx + d * (aw / 2 - 2 - k * 4); for (let y = at + 2; y < ab - 2; y += 2) P.px(x + Math.sin(y * 0.3 + k) * 0.8, y, y % 4 ? '#6a6266' : '#3a3438'); P.p([[x - 1, ab - 4], [x + 1, ab - 4], [x + d * 2, ab - 1]], '#8a8288'); }
          fx.push(['glow', cx, ab - 4, 34, '255,70,20'], ['flicker', cx, ab - 2]); }
        if (L.horns) { P.p([[4, top - 4], [-2, top - 16], [8, top - 6]], '#d8ccb4'); P.p([[w - 4, top - 4], [w + 2, top - 16], [w - 8, top - 6]], '#d8ccb4'); skull(P, cx, top + 4, 1.4, '#ff4a10'); }
        if (L.chains) for (let y = top + 6; y < at; y += 2) { P.px(10 + Math.sin(y * 0.5), y, '#4a4448'); P.px(w - 11 + Math.sin(y * 0.5), y, '#4a4448'); }
        if (t === 'port' && !L.horns) { P.r(cx - 6, top + 2, 12, 9, L.ban ? BAN[L.ban][0] : K.trim); P.p([[cx - 6, top + 11], [cx + 6, top + 11], [cx, top + 14]], L.ban ? BAN[L.ban][0] : K.trim); }
        win(P, 10, top + 8, 3, 6); win(P, w - 13, top + 8, 3, 6); fx.push(['glow', 11.5, top + 11, 8], ['glow', w - 11.5, top + 11, 8]);
        if (snow && t !== 'hall') P.r(4, top - 8, w - 8, 2, '#eef6fc');
      }
      else if (t === 'skull') { // a giant skull for a gate: the way in is its jaws, its sockets burning
        const sw = w - 6, sy = h - 30; P.e(cx, sy - 6, sw / 2, sw / 2.2, K.light); P.e(cx - 6, sy - 12, sw / 3, sw / 4, sh(K.light, 0.08)); P.r(cx - sw / 3, sy, sw * 0.66, 16, K.stone);
        P.e(cx - sw / 5.5, sy - 6, 7, 6, '#080604'); P.e(cx + sw / 5.5, sy - 6, 7, 6, '#080604'); P.p([[cx, sy + 1], [cx - 3, sy + 7], [cx + 3, sy + 7]], '#080604');
        P.r(cx - sw / 3 + 2, sy + 10, sw * 0.66 - 4, h - sy - 10, '#060404'); for (let x = cx - sw / 3 + 2; x < cx + sw / 3 - 2; x += 4) { P.p([[x, sy + 10], [x + 3, sy + 10], [x + 1.5, sy + 16]], K.light); P.p([[x, h], [x + 3, h], [x + 1.5, h - 5]], K.stone); }
        P.p([[cx - sw / 2 + 2, sy - 12], [cx - sw / 2 - 8, sy - 30], [cx - sw / 2 + 8, sy - 18]], K.light); P.p([[cx + sw / 2 - 2, sy - 12], [cx + sw / 2 + 8, sy - 30], [cx + sw / 2 - 8, sy - 18]], K.stone); // horns
        for (let k = 0; k < 8; k++) P.l(cx - sw / 2 + 4 + Rr() * (sw - 8), sy - 18 + Rr() * 20, cx - sw / 2 + 4 + Rr() * (sw - 8), sy - 14 + Rr() * 20, 0.6, sh(K.stone, -0.2)); // cracks
        fx.push(['eyes', cx - sw / 5.5, sy - 6, cx + sw / 5.5, sy - 6, 7], ['glow', cx, h - 6, 20]);
      }
      else if (t === 'cave') { // a rock arch: the beast lives in there
        const R0 = { rock: K.stone, dark: K.dark, light: K.light }; P.p([[0, h], [2, 30], [12, 14], [cx, 6], [w - 10, 12], [w - 2, 28], [w, h]], R0.rock); P.p([[0, h], [2, 30], [12, 14], [cx - 6, 10], [8, 40], [6, h]], R0.light);
        for (let k = 0; k < 6; k++) P.l(6 + Rr() * 10, 20 + k * 8, w, 16 + k * 8, 0.8, R0.dark);
        P.e(cx, h - 22, 17, 15, '#140c0a'); P.r(cx - 17, h - 22, 34, 22, '#140c0a'); P.e(cx + 1, h - 18, 12, 11, '#050303'); P.r(cx - 11, h - 18, 24, 18, '#050303');
        for (let k = 0; k < 6; k++) { const x = cx - 14 + k * 5.6; P.p([[x - 1.4, h - 36 + Math.abs(k - 2.5) * 1.4], [x + 1.4, h - 36 + Math.abs(k - 2.5) * 1.4], [x, h - 31 + Math.abs(k - 2.5)]], snow ? '#d8f2ff' : R0.light); }
        if (snow) P.p([[2, 30], [12, 14], [cx, 6], [w - 10, 12], [w - 2, 28], [w - 6, 22], [cx, 11], [8, 22]], '#eef6fc');
        if (L.moss) for (let k = 0; k < 20; k++) P.px(Rr() * w, 10 + Rr() * 40, Rr() < 0.5 ? '#4a8a30' : '#3a6a26');
        if (L.bones) { skull(P, cx - 20, h - 3, 1.1); bone(P, cx + 14, h - 2, cx + 22, h - 4); }
        if (L.hoard) { P.e(cx + 4, h - 3, 9, 2.4, '#c89a20'); P.e(cx + 3, h - 4, 5, 1.4, '#ffd040'); fx.push(['glint', cx + 4, h - 5]); }
        if (L.reeds) for (let k = 0; k < 6; k++) P.l(4 + k * 3, h, 4 + k * 3 + (Rr() - 0.5) * 3, h - 10 - Rr() * 6, 0.8, '#3e5a32');
        fx.push(['eyes', cx - 3, h - 14, cx + 4, h - 14, 1]);
      }
      else if (t === 'loggate') { // a stockade gatehouse: a log front, a double door, a fighting platform, skulls
        for (let x = 0; x < w; x += 7) { const top = 8 + ((x * 3) % 7); P.r(x, top + 3, 7, h - top - 3, sh(K.stone, ((x / 7) % 2) * 0.08)); P.r(x, top + 3, 2, h - top - 3, sh(K.stone, 0.18)); P.p([[x, top + 4], [x + 3.5, top], [x + 7, top + 4]], sh(K.stone, 0.1)); }
        P.r(0, 22, w, 3, K.dark); P.r(0, 22, w, 1, sh(K.stone, 0.2)); P.r(cx - 13, h - 26, 26, 26, '#2a1a10'); P.r(cx - 12, h - 25, 11, 25, '#5a3c24'); P.r(cx + 1, h - 25, 11, 25, '#4e3420');
        P.r(cx - 13, h - 16, 26, 3, '#3a2a1a'); P.r(cx - 13, h - 16, 26, 1, '#6a5a40'); P.r(cx, h - 25, 1, 25, '#140a06');
        skull(P, cx, 16, 1.3); if (L.ban === 'orc') P.r(0, 30, w, 2, '#8a1a12'); fx.push(['glow', cx, h - 14, 12]);
        if (snow) for (let x = 0; x < w; x += 7) P.r(x + 1, 8 + ((x * 3) % 7) + 2, 5, 2, '#eef6fc');
      }
      else if (t === 'tree') { // a great hollow trunk for a gate, runes glowing round the opening
        for (let y = h; y > 6; y -= 2) { const ww = w * (0.7 - (h - y) / h * 0.25) + Math.sin(y * 0.4) * 2; P.r(cx - ww / 2, y - 2, ww, 2, sh(K.stone, Math.sin(y * 0.3) * 0.1)); }
        for (let k = 0; k < 7; k++) P.l(cx - w * 0.3 + k * 6, h, cx - w * 0.28 + k * 6 + (Rr() - 0.5) * 4, 10, 0.8, sh(K.stone, -0.3));
        P.e(cx, h - 18, 11, 16, '#0a0806'); P.r(cx - 11, h - 18, 22, 18, '#0a0806');
        for (let k = 0; k < 7; k++) { const a = Math.PI + k / 6 * Math.PI; fx.push(['rune', cx + Math.cos(a) * 14, h - 18 + Math.sin(a) * 19]); }
        for (let k = 0; k < 12; k++) P.e(cx + (Rr() - 0.5) * w, 6 + Rr() * 10, 4, 2.6, Rr() < 0.5 ? K.roof : sh(K.roof, -0.2));
        P.l(cx - w * 0.36, h, cx - w * 0.5, h - 4, 3, K.stone); P.l(cx + w * 0.36, h, cx + w * 0.5, h - 3, 3, K.stone);
      }
      else if (t === 'eye') { // a fleshy maw for a gate, teeth all round, an eye above it
        P.e(cx, h - 26, w / 2 - 2, 28, K.stone); P.e(cx - 6, h - 34, w / 3, 14, sh(K.stone, 0.08)); P.e(cx, h - 14, 15, 14, '#1a0610'); P.r(cx - 15, h - 14, 30, 14, '#1a0610');
        for (let k = 0; k < 8; k++) { const a = Math.PI + (k + 0.5) / 8 * Math.PI, x = cx + Math.cos(a) * 15, y = h - 14 + Math.sin(a) * 14; P.p([[x - 1.5, y], [x + 1.5, y], [cx + Math.cos(a) * 9, h - 14 + Math.sin(a) * 8]], '#f0e8e0'); }
        const ey = h - 46; P.e(cx, ey, 9, 6, '#f0e8e0'); P.e(cx + 1, ey, 4.5, 4.5, '#c8302a'); P.e(cx + 1, ey, 1.8, 3.6, '#0a0406'); P.px(cx - 1, ey - 2, '#ffffff'); fx.push(['iris', cx + 1, ey]);
        for (let k = 0; k < 6; k++) { let x = cx - 18 + k * 7, y = h - 4; for (let s = 0; s < 10; s++) { P.px(x, y, '#a83a5a'); x += (Rr() - 0.5) * 1.6; y -= 3; } }
      }
      else if (t === 'web') { // a cave mouth curtained in webs, egg sacs hanging
        P.p([[0, h], [2, 26], [12, 12], [cx, 4], [w - 10, 10], [w - 2, 26], [w, h]], K.stone); P.p([[0, h], [2, 26], [12, 12], [cx - 6, 8], [8, 40], [6, h]], K.light);
        P.e(cx, h - 22, 17, 15, '#0c080a'); P.r(cx - 17, h - 22, 34, 22, '#0c080a');
        for (let k = 0; k < 7; k++) P.l(cx - 17 + k * 5.6, h - 36, cx - 2 + k * 0.8, h, 0.6, 'rgba(235,235,240,0.9)'); for (let r = 4; r < 34; r += 6) P.l(cx - 16, h - 34 + r, cx + 16, h - 34 + r + 1, 0.6, 'rgba(235,235,240,0.8)');
        for (const [x, y] of [[cx - 22, 30], [cx + 20, 24], [cx + 24, 38]]) { P.l(x, y - 8, x, y - 3, 0.6, '#e8e4d8'); P.e(x, y, 2.8, 3.6, '#e8e4d8'); P.e(x - 0.8, y - 1, 1, 1.4, '#ffffff'); }
        fx.push(['eyes', cx - 3, h - 12, cx + 3, h - 12, 1]);
      }
      else if (t === 'barrow') { // a burial mound, a dolmen doorway into it, ghost-light inside
        P.e(cx, h, w / 2, h - 10, K.roof); P.e(cx - 6, h - 6, w / 2.6, h - 24, sh(K.roof, 0.12)); if (snow) { P.e(cx, h - 2, w / 2 - 1, h - 13, '#e4eef6'); P.e(cx - 6, h - 8, w / 2.8, h - 28, '#ffffff'); }
        P.r(cx - 14, h - 30, 6, 30, K.stone); P.r(cx + 8, h - 30, 6, 30, sh(K.stone, -0.12)); P.r(cx - 17, h - 36, 34, 7, K.light); P.r(cx - 17, h - 36, 34, 1, '#ffffff');
        P.r(cx - 8, h - 29, 16, 29, '#060a08'); fx.push(['glow', cx, h - 10, 18, '120,255,170']);
        for (const sx of [-24, 24]) { P.p([[cx + sx - 3, h], [cx + sx - 2, h - 18], [cx + sx + 2, h - 20], [cx + sx + 3, h]], K.stone); fx.push(['rune', cx + sx, h - 10]); }
      }
      else if (t === 'bridge') { // the troll's bridge: a mossy stone arch, its deck and parapet on top, black water under it
        const dy = 14, ay = 26; // deck top, arch spring
        P.r(0, dy, w, h - dy, K.stone); bricks(P, Rr, 0, dy + 6, w, h - dy - 6, sh(K.stone, -0.02)); P.r(0, dy, w, 6, sh(K.stone, 0.1)); P.r(0, dy, w, 1, K.light); // deck edge
        for (let x = 1; x < w - 2; x += 6) { P.r(x, dy - 5, 4, 5, sh(K.stone, 0.06)); P.r(x, dy - 5, 4, 1, K.light); } // parapet stones
        P.e(cx, ay + 10, 22, 16, K.light); P.r(cx - 22, ay + 10, 44, h - ay - 10, K.light); // voussoirs
        for (let k = 0; k < 11; k++) { const a = Math.PI + k / 10 * Math.PI; P.px(cx + Math.cos(a) * 21.5, ay + 10 + Math.sin(a) * 15.5, sh(K.stone, -0.35)); }
        P.e(cx, ay + 10, 20, 14, '#0a0c0a'); P.r(cx - 20, ay + 10, 40, h - ay - 10, '#0a0c0a');
        P.r(cx - 20, h - 7, 40, 7, '#14262a'); for (let k = 0; k < 6; k++) P.r(cx - 16 + k * 6 + (k % 2) * 2, h - 5 + (k % 2), 4, 1, '#2e5a5e'); // dark water
        for (let k = 0; k < 26; k++) P.px(Rr() * w, dy + Rr() * (h - dy), Rr() < 0.5 ? '#4a8a30' : '#3a6a26');
        for (let k = 0; k < 6; k++) { const x = 4 + k * 10 + Rr() * 4; P.l(x, dy + 2, x + (Rr() - 0.5) * 2, dy + 10 + Rr() * 12, 1, '#3a6a26'); } // trailing ivy
        skull(P, cx - 26, h - 3, 1.1); bone(P, cx + 22, h - 2, cx + 29, h - 4);
        fx.push(['eyes', cx - 4, h - 16, cx + 3, h - 16, 1]);
      }
      else if (t === 'drowned') { // a drowned temple arch: two broken columns, a cracked lintel, a black pool at its foot
        const ab = h - 6; P.e(cx, h - 3, w / 2, 6, '#0e1a16'); P.e(cx, h - 3, w / 2 - 4, 4, '#16302a'); for (let k = 0; k < 5; k++) P.r(cx - 18 + k * 8, h - 4 + (k % 2), 4, 1, '#3a6a5a');
        for (const [x, top, f] of [[cx - 22, 16, 0.08], [cx + 13, 26, -0.12]]) { P.r(x, top, 9, ab - top, sh(K.stone, f)); P.r(x, top, 9, 1, K.light); for (let y = top + 6; y < ab; y += 7) P.r(x, y, 9, 1, sh(K.stone, -0.3)); P.r(x + 1, top, 1, ab - top, sh(K.light, f)); }
        P.p([[cx - 25, 16], [cx + 8, 10], [cx + 9, 16], [cx - 24, 21]], sh(K.stone, 0.04)); P.l(cx - 24, 16, cx + 8, 10, 1, K.light); // the lintel, tipped and broken off
        P.p([[cx + 14, 26], [cx + 18, 20], [cx + 22, 26]], sh(K.stone, -0.1)); P.r(cx - 13, 22, 26, ab - 22, '#081410'); P.e(cx, 22, 13, 8, '#081410');
        for (let k = 0; k < 22; k++) P.px(cx - 24 + Rr() * 48, 14 + Rr() * 40, Rr() < 0.5 ? '#2e5a3a' : '#4a7a4a');
        for (let k = 0; k < 7; k++) P.l(cx - 26 + k * 3 + (k > 3 ? 32 : 0), h, cx - 26 + k * 3 + (k > 3 ? 32 : 0) + (Rr() - 0.5) * 3, h - 10 - Rr() * 7, 0.8, '#3e5a32');
        fx.push(['glow', cx, ab - 10, 18, '120,255,170'], ['eyes', cx - 3, ab - 16, cx + 4, ab - 16, 1]);
      }
    }, { seed: 61, noise: 0.05, grad: 0.08 });
    return { c, fx };
  }

  // small buildings in the ward behind the wall, peeking over it. Origin: bottom-centre.
  function wardSpr(kind, L, K, sd, snow) {
    const { mk, skull } = SA(), Rr = G.Art.rng(sd * 13 + 5), fx = [];
    let c = null;
    if (kind === 'house') c = mk(26, 28, (P) => { // stone walls, a steep roof, a lit window
      const wl = sh(K.stone, 0.12); P.r(3, 13, 20, 15, wl); P.r(3, 13, 20, 1, sh(wl, 0.2)); P.r(16, 13, 7, 15, sh(wl, -0.2));
      P.r(7, 17, 3, 4, '#140c10'); fx.push(['glow', 8.5, 19, 8]); P.r(13, 20, 4, 8, sh(K.trim, 0.1));
      P.p([[0, 14], [13, 1], [26, 14]], K.roof); P.p([[13, 1], [26, 14], [14, 14]], sh(K.roof, -0.3)); for (let y = 5; y < 14; y += 3) P.r(13 - (y - 1), y, (y - 1) * 2, 1, sh(K.roof, -0.38));
      P.r(17, 2, 3, 7, sh(K.stone, -0.1)); if (L.smoke) fx.push(['smoke', 18.5, 2, 1]);
      if (snow) P.p([[2, 13], [13, 2], [24, 13], [13, 5]], '#f4faff');
    }, { seed: sd, noise: 0.06 });
    else if (kind === 'hut') c = mk(24, 24, (P) => { // a goblin hut: crooked planks, a patched cone of thatch
      const cols = ['#7a5634', '#6a4a2c', '#8a6238']; for (let x = 3; x < 21; x += 3) P.r(x, 12 + ((x * 7) % 3), 3, 12 - ((x * 7) % 3), cols[(x / 3) % 3 | 0]);
      P.r(10, 16, 4, 8, '#1a100a'); fx.push(['glow', 12, 19, 7]);
      P.p([[0, 14], [12, 1], [24, 14]], '#8a6a34'); P.p([[12, 1], [24, 14], [13, 14]], '#6a4e26'); P.r(5, 8, 5, 3, '#5a6a3a'); P.l(12, 1, 15, -2, 1, '#3a2a1a');
    }, { seed: sd, noise: 0.07 });
    else if (kind === 'tent') c = mk(26, 22, (P) => { // an orc hide tent: poles crossing at the top, stitched hides, a skull
      P.p([[1, 22], [13, 3], [25, 22]], '#6a4a2e'); P.p([[13, 3], [25, 22], [14, 22]], '#4e3420'); P.p([[10, 22], [13, 12], [16, 22]], '#1a100a');
      P.l(13, 3, 10, -1, 1, '#3a2a1a'); P.l(13, 3, 16, -1, 1, '#3a2a1a'); for (let k = 0; k < 4; k++) P.l(5 + k * 2, 18 - k * 4, 8 + k * 2, 18 - k * 4, 0.6, '#2a1a10');
      skull(P, 13, 8, 0.8);
    }, { seed: sd, noise: 0.07 });
    else if (kind === 'tomb') c = mk(24, 24, (P) => { // a mausoleum: a squat block, a pediment, a dark doorway with a ghost-light in it
      P.r(3, 9, 18, 15, K.stone); P.r(3, 9, 18, 1, K.light); P.r(15, 9, 6, 15, sh(K.stone, -0.2)); P.p([[1, 10], [12, 2], [23, 10]], sh(K.stone, 0.08)); P.r(1, 9, 22, 2, sh(K.stone, -0.1));
      P.r(9, 14, 6, 10, '#0a0c0a'); P.e(12, 14, 3, 2, '#0a0c0a'); fx.push(['glow', 12, 19, 9, L.wisp || K.win]);
      if (snow) P.p([[2, 9], [12, 2], [22, 9], [12, 4]], '#eef6fc');
    }, { seed: sd, noise: 0.05 });
    if (c) return { c, fx };
    return towerSpr(kind === 'rock' ? 'crag' : kind, L, K, 0.5, 20 + sd, snow, kind === 'chimney');
  }
  // a few loose stones / logs / bones at the foot of a tower or the gate: it stands ON the ground
  function rubbleSpr(L, K, sd) {
    const { mk, bone } = SA(), Rr = G.Art.rng(sd * 7 + 3);
    return mk(30, 8, (P) => {
      for (let k = 0; k < 5; k++) { const x = 3 + Rr() * 24, y = 5 + Rr() * 2, r = 1.2 + Rr() * 1.6;
        if (L.wall === 'log' && k % 2) P.l(x - 3, y, x + 2, y - 1, 1.6, sh(K.stone, -0.1)); else if (L.wall === 'bone' && k % 2) bone(P, x - 3, y, x + 2, y - 1, 1);
        else P.e(x, y, r * 1.3, r, sh(K.stone, (Rr() - 0.5) * 0.3)); }
      if (L.snow) for (let k = 0; k < 4; k++) P.px(3 + Rr() * 24, 4 + Rr() * 2, '#eef6fc');
      if (L.moss || L.pal === 'grove') for (let k = 0; k < 5; k++) P.px(3 + Rr() * 24, 3 + Rr() * 4, '#3a6a26');
    }, { seed: sd, noise: 0.06, grad: 0 });
  }

  // --------------------------------------------------------------- assembling a castle
  // Laid out like the fortress: the curtain wall's front face at WX (= the field's far edge for units), a run of upright
  // slices receding up the field; a tower at each end, the gatehouse at the middle (the boss waits at its gate), the keep
  // rising behind it and small buildings peeking over the wall. Every slice between two towers is composed into ONE run
  // and finished once (one clean outline, no ladder of slice edges); towers, gate and runs are y-sorted among themselves.
  // All the stone is baked into one cached image; only the lights, flags, smoke and wisps are drawn each frame.
  const HT = { round: 80, ruin: 80, square: 78, spire: 102, bone: 84, obsidian: 82, chain: 86, log: 72, junk: 72, tree: 78, mega: 74, crag: 76, eye: 78, icespike: 78, chimney: 80 };
  G.SceneryCastle = (T, E, lookName) => {
    const L = LOOKS[lookName] || LOOKS.hellgate, K = PAL[L.pal] || PAL.hell, { W, H, DY, STYLE } = E, snow = !!L.snow;
    const { memo, bannerCloth, smoke, flameC } = SA();
    const WX = W - 52, WC = WX + 12, gy = Math.round(146 * H / 272), GB = gy - 4, KB = GB - 24;
    const TB = [Math.round(GB + 94 + DY * 0.25)]; // an end tower below the gate; above it the keep (and, on a tall field, one more tower beyond)
    if (!L.keep) TB.unshift(Math.round(GB - 70 - DY * 0.25));
    const KH = L.keep ? Math.round(Math.min(1.35, Math.max(1, (KB + 2) / (HT[L.keep] || 80))) * (HT[L.keep] || 80)) : 0;
    if (L.keep && KB - KH - 4 >= 30) TB.unshift(Math.max(30, Math.round(KB - KH + 8)));
    const gap0 = GB - 12, gap1 = GB + 36; // (the run below the gate starts right at its foot: no notch of bare ground beside it)
    const X0 = WX - 44, Y0 = -70, CWd = W + 6 - X0, CHt = H + 8 - Y0;
    const built = memo(`csc2:${lookName}:${STYLE}:${W}x${H}`, () => {
      const [cv, g] = G.Art.canvas(CWd, CHt), fx = [], at = (x, y) => [x - X0, y - Y0];
      const shadow = (x, y, rw, rh = 3.2, a = 0.28) => { g.fillStyle = `rgba(0,0,0,${a})`; g.beginPath(); g.ellipse(x - X0 - 2, y - Y0 - 1, rw, rh, 0, 0, 7); g.fill(); };
      const put = (sp, x, y, ph) => { const im = sp.c, ox = Math.round(x - im.width / 2), oy = Math.round(y - im.height); g.drawImage(im, ox - X0, oy - Y0); for (const f of sp.fx) fx.push({ f, ox, oy, ph: ph != null ? ph : y * 0.37 }); };
      // the ward: small buildings behind the wall (back to front), then the keep behind the gate
      const wardT = L.ward || [], kx = WC + 10;
      if (wardT.length) for (let y = 18, k = 0; y < H + 10; y += 52 + ((k * 17) % 14), k++) {
        if (y > KB - 70 && y < KB + 34) continue;
        const sp = wardSpr(wardT[k % wardT.length], L, K, k % 3, snow); put(sp, WX + 38 + (k % 2) * 8 + Math.min(E.DX || 0, 40) * ((k % 3) / 3) * 0.3, y);
      }
      // wall runs, the towers, the keep and the gate, back to front
      const items = [], slices = [], slc = [];
      if (L.keep) items.push({ y: KB, draw: () => { const ks = Math.min(1.35, Math.max(1, (KB + 2) / (HT[L.keep] || 80))), sp = towerSpr(L.keep, L, K, ks, 11, snow, true); shadow(kx, KB, sp.c.width * 0.42); put(sp, kx, KB); } });
      for (let y = -6; y < H + 34; y += 6) if (!(y > gap0 && y < gap1) && !TB.some((b) => y > b - 16 && y < b + 2)) slices.push(y);
      let run = []; const flush = () => { if (!run.length) return; const r = run; run = []; items.push({ y: r[0], draw: () => {
        const top = r[0] - 41, [rc, rg] = G.Art.canvas(26, r[r.length - 1] - top + 1);
        r.forEach((y) => { const sd = (Math.round((y + 600) / 6)) % 6; rg.drawImage(slc[sd] || (slc[sd] = wallSpr(L, K, sd, snow, true)), 1, y - 40 - top); });
        G.Art.finish(rc, { seed: r[0] + 9, noise: 0.06, grad: 0.03 }); g.drawImage(rc, WX - 1 - X0, top - Y0); } }); };
      let prev = null; for (const y of slices) { if (prev != null && y - prev > 6) flush(); run.push(y); prev = y; } flush();
      TB.forEach((b, i) => items.push({ y: b, draw: () => { const sp = towerSpr(L.tw[i % 2] || L.tw[0], L, K, true, 1 + i, snow, false); shadow(WC, b, sp.c.width * 0.46); put(sp, WC, b);
        g.drawImage(rubbleSpr(L, K, i + 2), WC - 30 - X0, b - 6 - Y0); } }));
      items.push({ y: GB, draw: () => { const sp = gateSpr(L, K, snow); shadow(WC + 8, GB + 5, sp.c.width * 0.56, 8, 0.34); shadow(WC + 4, GB, sp.c.width * 0.5); put(sp, WC + 4, GB); g.drawImage(rubbleSpr(L, K, 9), WC - 40 - X0, GB - 5 - Y0); } });
      items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());
      return { c: cv, fx };
    });
    const brz = L.braz ? [[WX - 22, GB - 14], [WX - 22, GB + 16]] : [];
    const fxDraw = (ctx, f, ox, oy, time, ph) => {
      const kind = f[0];
      if (kind === 'glow') { const a = 0.26 + Math.sin(time * 3 + ph + f[1]) * 0.06 + (Math.sin(time * 17 + ph) > 0.92 ? -0.08 : 0); E.glow(ctx, ox + f[1], oy + f[2], f[3], a, f[4] || K.win);
        ctx.fillStyle = `rgba(${f[4] || K.win},0.85)`; if (f[3] <= 12) ctx.fillRect((ox + f[1] - 1) | 0, (oy + f[2] - 2) | 0, 2, 3); return; }
      if (kind === 'flag') { if (!L.ban) return; const [c0, c1, mk2] = BAN[L.ban]; ctx.fillStyle = '#1a1210'; ctx.fillRect((ox + f[1]) | 0, (oy + f[2] - 12) | 0, 1, 12); bannerCloth(ctx, T, (ox + f[1]) | 0, (oy + f[2] - 12) | 0, time, c0, c1, mk2, 9, 7); return; }
      if (kind === 'smoke') { smoke(ctx, ox + f[1], oy + f[2], time, f[3] === 2 ? 8 : 5, L.braz === 'g' ? '#1e241e' : f[3] === 2 ? '#2a2424' : '#3a3434', f[3] === 2 ? 0.42 : 0.3, f[3] === 2 ? 70 : 46, ph); return; }
      if (kind === 'eyes') { const a = 0.55 + Math.sin(time * 2.2 + ph) * 0.25, col = L.wisp || K.win; E.glow(ctx, ox + f[1], oy + f[2], f[5] || 6, a * 0.6, col); E.glow(ctx, ox + f[3], oy + f[4], f[5] || 6, a * 0.6, col);
        ctx.fillStyle = `rgba(${col},${a})`; const s = f[5] && f[5] > 3 ? 2 : 1; ctx.fillRect((ox + f[1] - s / 2) | 0, (oy + f[2]) | 0, s, s); ctx.fillRect((ox + f[3] - s / 2) | 0, (oy + f[4]) | 0, s, s); return; }
      if (kind === 'rune') { const a = 0.35 + Math.sin(time * 1.6 + f[1] * 0.7 + f[2]) * 0.3; ctx.fillStyle = `rgba(${L.wisp || K.win},${Math.max(0, a)})`; ctx.fillRect((ox + f[1]) | 0, (oy + f[2] - 2) | 0, 1, 4); ctx.fillRect((ox + f[1] - 1) | 0, (oy + f[2] - 1) | 0, 3, 1); return; }
      if (kind === 'iris') { const lx = Math.sin(time * 0.7 + ph) * 1.5; ctx.fillStyle = '#0a0406'; ctx.fillRect((ox + f[1] + lx - 1) | 0, (oy + f[2] - 2) | 0, 2, 4); return; }
      if (kind === 'ember') { for (let k = 0; k < 4; k++) { const q = (time * 0.6 + k / 4) % 1; ctx.fillStyle = q < 0.5 ? '#ffb040' : '#ff5a14'; ctx.globalAlpha = 1 - q; ctx.fillRect((ox + f[1] + Math.sin(k * 3 + time) * 3) | 0, (oy + f[2] - q * 20) | 0, 1, 1); } ctx.globalAlpha = 1; return; }
      if (kind === 'flicker') { const a = 0.18 + Math.sin(time * 11 + ph) * 0.06; E.glow(ctx, ox + f[1], oy + f[2], 22, a, '255,170,60'); return; }
      if (kind === 'rose') { E.glow(ctx, ox + f[1], oy + f[2], 9, 0.35 + Math.sin(time * 1.3) * 0.08, L.pal === 'gothic' ? '255,40,60' : K.win); return; }
      if (kind === 'glint') { if (((time * 2.5) % 2) < 0.2) { ctx.fillStyle = '#ffffff'; ctx.fillRect((ox + f[1]) | 0, (oy + f[2]) | 0, 1, 1); } return; }
      if (kind === 'bats') { for (let k = 0; k < 4; k++) { const a = time * (0.9 + k * 0.17) + k * 1.7, x = ox + f[1] + Math.cos(a) * (10 + k * 3), y = oy + f[2] + Math.sin(a * 1.3) * 5 - k * 2, fl = Math.sin(time * 18 + k) > 0;
          ctx.fillStyle = '#0e0a10'; ctx.fillRect((x - 1) | 0, y | 0, 3, 1); ctx.fillRect((x - (fl ? 2 : 1)) | 0, (y - (fl ? 1 : -1)) | 0, 1, 1); ctx.fillRect((x + (fl ? 2 : 1)) | 0, (y - (fl ? 1 : -1)) | 0, 1, 1); } }
    };
    const draw = (ctx, time) => {
      ctx.drawImage(built.c, X0, Y0);
      for (const q of built.fx) fxDraw(ctx, q.f, q.ox, q.oy, time, q.ph);
      for (const [bx, by] of brz) { ctx.fillStyle = '#2a2228'; ctx.fillRect(bx - 4, by - 10, 8, 3); ctx.fillRect(bx - 1, by - 7, 2, 7); ctx.fillRect(bx - 3, by - 1, 6, 1);
        const green = L.braz === 'g'; E.glow(ctx, bx, by - 12, 22, 0.32, green ? '80,240,150' : '255,150,60'); flameC(ctx, E, bx, by - 10, 0.85, time, by, green ? ['#3ac478', '#8affc0', '#e0fff0'] : null); }
    };
    // the yard behind the wall (paving, rough rock or trodden earth, in the castle's colours), the wall's shadow on the field,
    // the worn path out of the gate, and per look: lava, the Chain Queen's fire pit, ghost-lights drifting about
    const yard = memo(`csy:${lookName}:${STYLE}:${W}x${H}`, () => { const x0 = WX + 18, [c, g2] = G.Art.canvas(Math.max(8, W - x0), H), P = G.Art.pen(g2), w = c.width, R2 = G.Art.rng(41), base = sh(K.dark, -0.12);
      P.r(0, 0, w, H, base);
      if (L.yard === 'flag') for (let y = 0; y < H; y += 6) for (let x = (y / 6) % 2 ? -4 : 0; x < w; x += 9) P.r(x + 1, y + 1, 7, 4, sh(base, (R2() - 0.5) * 0.16 + 0.08));
      else if (L.yard === 'rock') for (let k = 0; k < w * H / 40; k++) { const x = R2() * w, y = R2() * H; P.e(x, y, 2 + R2() * 3, 1 + R2() * 2, sh(base, (R2() - 0.4) * 0.3)); }
      else for (let k = 0; k < w * H / 14; k++) P.px(R2() * w, R2() * H, sh(base, (R2() - 0.5) * 0.3));
      if (snow) for (let k = 0; k < w * H / 26; k++) P.px(R2() * w, R2() * H, '#e8f2fa');
      if (L.lava) for (let k = 0; k < 6; k++) { let px = 6 + R2() * (w - 8), py = R2() * H; for (let s2 = 0; s2 < 10; s2++) { P.px(px, py, '#c8401a'); px += (R2() - 0.5) * 3; py += 1.5; } }
      const gr = g2.createLinearGradient(0, 0, Math.min(w, 26), 0); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, w, H);
      return c; });
    const path = memo(`csp:${lookName}:${STYLE}:${W}x${H}`, () => { const BW = 110, [c, g2] = G.Art.canvas(BW, 30), P = G.Art.pen(g2), dirt = E.dirt || '#6a4a2e';
      g2.globalAlpha = 0.34; for (let s2 = 0; s2 < 26; s2++) { const t = s2 / 25, x = BW - 6 - t * (BW - 14), y = 15 + Math.sin(t * 3.4) * 3 + t * 2; P.e(x, y, 8 - t * 4, 3.2 - t * 1.2, dirt); }
      g2.globalAlpha = 1; return c; });
    const back = (ctx, time) => {
      ctx.drawImage(yard, WX + 18, 0);
      const gr = ctx.createLinearGradient(WX - 18, 0, WX + 2, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)'); ctx.fillStyle = gr; ctx.fillRect(WX - 18, 0, 20, H);
      ctx.drawImage(path, WX - 104, GB - 15);
      if (L.lava) { ctx.globalAlpha = 0.16 + Math.sin(time * 2) * 0.06; ctx.fillStyle = '#ff5a1a'; ctx.fillRect(WX - 4, 0, 2, H); ctx.globalAlpha = 1; }
      if (L.pit) { const px = WX - 12, py = GB + 34, a = 0.5 + Math.sin(time * 5) * 0.1; // the fire pit at the Chain Queen's gate
        ctx.fillStyle = '#120404'; ctx.beginPath(); ctx.ellipse(px, py, 20, 7, 0, 0, 7); ctx.fill(); ctx.fillStyle = `rgba(255,${(90 + Math.sin(time * 9) * 30) | 0},20,${a})`; ctx.beginPath(); ctx.ellipse(px, py, 16, 5, 0, 0, 7); ctx.fill();
        E.glow(ctx, px, py - 4, 40, 0.3, '255,80,20'); for (let k = 0; k < 7; k++) { const q = (time * 0.8 + k / 7) % 1; ctx.fillStyle = q < 0.4 ? '#ffe080' : '#ff6a14'; ctx.globalAlpha = 1 - q; ctx.fillRect((px - 12 + k * 4 + Math.sin(time * 3 + k) * 2) | 0, (py - 2 - q * 26) | 0, 1, 2); } ctx.globalAlpha = 1; }
      if (L.wisp) for (let k = 0; k < 5; k++) { const ph = time * 0.4 + k * 1.3, x = WX - 30 + Math.sin(ph * 0.7 + k) * 14, y = 60 + ((k * 53 + time * 6) % (H - 100)); ctx.globalAlpha = 0.25 + Math.sin(ph * 3) * 0.15; ctx.fillStyle = `rgb(${L.wisp})`; ctx.fillRect(x | 0, y | 0, 2, 2); ctx.globalAlpha = 0.12; ctx.fillRect((x - 1) | 0, (y - 1) | 0, 4, 4); }
      ctx.globalAlpha = 1;
    };
    return { pieces: [{ y: GB, draw }], back, wallX: WX,
      solids: [{ x0: WX, x1: WX + 24, h: 400, side: -1, y0: -99, y1: H + 99, gap: [gap0, gap1] }], clear: { x0: WX - 40, y0: 0, y1: H, trees: WX - 30 } };
  };
  G.CASTLE_LOOKS = Object.keys(LOOKS); // (tests)
})();
