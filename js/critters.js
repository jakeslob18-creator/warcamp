// ===== WARCAMP — critters: the small life of each land =====
// Bunnies, ducks and squirrels in the forest; hares, owls and ptarmigan on the tundra; bats in the caves; ember moths
// on the peak; wisps over the Styx ... A few at a time they wander, hop or fly across the field, startle at the
// fighting and leave again. Each has 1 HP: anything harmful that reaches one kills it (a stray arrow, a swing, a blast,
// a breath, a boulder, fire underfoot or a big foot) with a little puff of fur, feathers, chitin or light.
// Purely ambient: critters never touch the battle's RNG, units, AI, pathing, stats or MVP counts. They run on their
// own RNG, and the hooks below only read the battle. G.CRITTERS_OFF = true turns them off (tests compare outcomes).
(() => {
  // ---------- sprites: rows of palette keys, facing right ('.' = clear) ----------
  const grid = (rows, pal) => {
    const h = rows.length, w = Math.max(...rows.map((r) => r.length)), c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const k = r[x]; if (k === '.' || !pal[k]) continue; g.fillStyle = pal[k]; g.fillRect(x, y, 1, 1); } });
    return c;
  };
  const SHAPES = {
    rabbit: {
      sit: ['........kk..', '.......kpak.', '.......kpak.', '........kak.', '.....kkkkaak', '..wkkaaaabek', '..kaaaaaaaak', '...kcaabaak.', '....kk..kk..'],
      twitch: ['............', '.......kk...', '......kpak..', '.......kpak.', '.....kkkkaak', '..wkkaaaabek', '..kaaaaaaaak', '...kcaabaak.', '....kk..kk..'],
      crouch: ['............', '............', '......kkk...', '.......kpak.', '....kkkkkaak', '..wkaaaaabek', '..kaaaaaaaak', '..kkcaaaakk.', '............'],
      leap: ['..........k.', '........kkpk', '........kpk.', '...kkkkkkaak', '.wkaaaaaaabek', '..kaaaaaaaak.', '..kkcaak.kk..', '.kk.......kk.'],
    },
    squirrel: {
      run1: ['.tt.......', 'tbtt......', 'tbt...kk..', '.tt.kkaak.', '..tkaaaaek', '..kaaabaak', '...kk..kk.'],
      run2: ['..tt......', '.tbtt.....', '.tbt..kk..', '..ttkkaak.', '..tkaaaaek', '..kaaabak.', '.kk....kk.'],
      sit: ['tt......', 'tbt.kk..', 'tbtkaak.', '.tkaaaek', '.tkabak.', '..kaak..', '..kkkk..'],
    },
    rat: {
      run1: ['..........', '.....kkk..', '....kaaak.', '...kaaaaek', 'ttkaabaakk', '...kk.kk..'],
      run2: ['..........', '.....kkk..', '....kaaak.', '...kaaaaek', '.tkaabaakk', 't.k.k..k..'],
      sit: ['..........', '.....kk...', '....kaak..', '...kaaaek.', 'ttkaabak..', '...kk.kk..'],
    },
    bird: { // a bird in flight (ducks, crows, gulls, owls, ptarmigan aloft)
      up: ['...kk......', '...kck.....', '....kck....', '..kkkaakkk.', 'kkaaaaaahhk', '.kbbbbaahey', '..kkkkkkkk.'],
      mid: ['...........', '...........', '...........', '..kkkcckkk.', 'kkaaccaahhk', '.kbbbbaahey', '..kkkkkkkk.'],
      down: ['...........', '...........', '...........', '..kkkaakkk.', 'kkaaaaaahhk', '.kbbbcaahey', '...kcck.kk.', '....kck....', '....kk.....'],
      swim: ['......kkk..', '.....khhhk.', '.....khhey.', 'k....kkhk..', 'kakkkaaak..', 'kaaaaaaaak.', '.kbbbbbbk..', '..kkkkkk...'],
    },
    owl: { // round-headed, broad-winged, big yellow eyes
      up: ['..kk.......', '..kck......', '...kck.kkk.', '.kkkaakaaak', 'kaaaaaakeak', '.kbbbbaaayk', '..kkkkkkkk.'],
      mid: ['...........', '...........', '.......kkk.', '.kkkcckaaak', 'kaaccaakeak', '.kbbbbaaayk', '..kkkkkkkk.'],
      down: ['...........', '...........', '.......kkk.', '.kkkaakaaak', 'kaaaaaakeak', '.kbbbcaaayk', '...kcck.kk.', '....kck....', '....kk.....'],
    },
    fowl: { // a small round ground bird (ptarmigan)
      stand: ['...kkk.', '..kaaek', '..kaaky', 'kkaabak', 'kaabbak', '.kaaak.', '..k.k..'],
      walk: ['...kkk.', '..kaaek', '..kaaky', 'kkaabak', 'kaabbak', '.kaaak.', '.k...k.'],
    },
    bat: {
      up: ['k.........k', 'kk.......kk', 'kak.k.k.kak', '.kaakekaak.', '..kkaaakk..', '....kak....'],
      mid: ['...........', '...........', 'kkk.k.k.kkk', 'kaakkekkaak', '.kkkaaakkk.', '....kak....'],
      down: ['...........', '....k.k....', '...kkekk...', '.kkaaaaakk.', 'kaak.a.kaak', 'k.k.....k.k'],
    },
    bug: { // butterflies and moths
      open: ['ab.ba', 'aakaa', '.bkb.', '..k..'],
      shut: ['..a..', '.ak..', '..k..', '..k..'],
    },
    cricket: {
      sit: ['....kk', '.kkaak', 'kaabak', 'k.k.k.'],
      leap: ['....kk', 'kkkaak', '.kabak', 'k....k'],
    },
    beetle: {
      run1: ['.kkkk.', 'kagaak', '.k.k..'],
      run2: ['.kkkk.', 'kagaak', 'k.k.k.'],
    },
    lizard: {
      run1: ['......kk..', 'kk..kkaaek', '.kkkaabak.', '...k...k..'],
      run2: ['......kk..', '..kkkkaaek', 'kkk.aabak.', '....k.k...'],
    },
    imp: {
      stand: ['.k....k.', '.kk..kk.', '..kaak..', '.kaeaek.', 'kwkaakwk', '.kaabak.', '..kaak..', '..k..k..'],
      crouch: ['........', '.k....k.', '.kk..kk.', '..kaak..', 'kwkaeaek', '.wkaabkw', '.kaaaak.', '.kk..kk.'],
      leap: ['.k....k.', '.kk..kk.', '..kaak..', 'wkaeaekw', '.wkaakw.', '..kabk..', '.k....k.', 'k......k'],
    },
  };
  // ---------- species ----------
  // kind: hop (hops with pauses) | scurry (runs in bursts) | fly (crosses high, in a flock) | flutter (erratic, low) |
  //       wisp (drifting light). mat picks the death puff: fur | feather | chitin | wisp | scale | dust.
  const SPECIES = {
    bunny: { shape: 'rabbit', kind: 'hop', mat: 'fur', pal: { k: '#2e2016', a: '#9a7048', b: '#c49a68', c: '#6e4e30', w: '#f2ede2', p: '#d88a8a', e: '#120a08' }, hop: [9, 14], spd: 1 },
    snowhare: { shape: 'rabbit', kind: 'hop', mat: 'fur', pal: { k: '#3a4250', a: '#eef2f6', b: '#ffffff', c: '#bcc8d4', w: '#ffffff', p: '#2a2a32', e: '#141418' }, hop: [11, 16], spd: 1.15 },
    squirrel: { shape: 'squirrel', kind: 'scurry', mat: 'fur', pal: { k: '#2e1a10', a: '#b0602a', b: '#e09a58', c: '#7a3e18', t: '#c06a30', e: '#120a08' }, spd: 42, fromTrees: true },
    rat: { shape: 'rat', kind: 'scurry', mat: 'fur', pal: { k: '#1e1a1c', a: '#6a6268', b: '#8e868c', t: '#c48a8a', e: '#e04040' }, spd: 46 },
    bonerat: { shape: 'rat', kind: 'scurry', mat: 'fur', pal: { k: '#1e1414', a: '#a89a86', b: '#d6c8b0', t: '#8a6a5a', e: '#ff6a2a' }, spd: 48 },
    duck: { shape: 'bird', kind: 'fly', mat: 'feather', pal: { k: '#1e1a16', a: '#8a7a62', b: '#d8cca8', c: '#5a4c3a', h: '#2e7a3c', y: '#e8b030', e: '#0e0e0e' }, flock: [3, 5], v: true, spd: 46, alt: [40, 62], swims: true },
    owl: { shape: 'owl', kind: 'fly', mat: 'feather', pal: { k: '#3a3a42', a: '#eceae2', b: '#ffffff', c: '#b8b4aa', h: '#eceae2', y: '#5a5a5a', e: '#e8c020' }, flock: [1, 1], spd: 34, alt: [26, 44] },
    ptarmigan: { shape: 'fowl', kind: 'scurry', mat: 'feather', pal: { k: '#3a3a40', a: '#e8eaee', b: '#ffffff', c: '#a89a86', y: '#3a3a3a', e: '#141414', h: '#e8eaee' }, flock: [2, 4], spd: 30, burst: 'bird' },
    ashcrow: { shape: 'bird', kind: 'fly', mat: 'feather', pal: { k: '#0e0c10', a: '#2a2630', b: '#3c3644', c: '#18141c', h: '#2a2630', y: '#4a4448', e: '#d8a040' }, flock: [1, 3], spd: 52, alt: [36, 60] },
    crow: { shape: 'bird', kind: 'fly', mat: 'feather', pal: { k: '#0a080c', a: '#201c26', b: '#302a38', c: '#120e16', h: '#201c26', y: '#3a3438', e: '#c83030' }, flock: [1, 3], spd: 50, alt: [34, 58] },
    gull: { shape: 'bird', kind: 'fly', mat: 'feather', pal: { k: '#4a525c', a: '#e8ecf0', b: '#ffffff', c: '#9aa4b0', h: '#ffffff', y: '#e8b030', e: '#141414' }, flock: [1, 3], spd: 44, alt: [44, 70] },
    bat: { shape: 'bat', kind: 'flutter', mat: 'fur', pal: { k: '#140e10', a: '#4a3a3a', e: '#e85030' }, flock: [3, 5], spd: 54, alt: [16, 40], zig: 1 },
    frostbat: { shape: 'bat', kind: 'flutter', mat: 'fur', pal: { k: '#1a2230', a: '#7a90a8', e: '#bff4ff' }, flock: [2, 4], spd: 50, alt: [16, 40], zig: 1 },
    cinderbat: { shape: 'bat', kind: 'flutter', mat: 'fur', pal: { k: '#100808', a: '#6a3020', e: '#ffd040' }, flock: [2, 4], spd: 56, alt: [16, 40], zig: 1, glow: '255,140,40' },
    butterfly: { shape: 'bug', kind: 'flutter', mat: 'dust', pal: { a: '#f0c030', b: '#e07020', k: '#2a1a10' }, flock: [1, 3], spd: 14, alt: [5, 16], palAlt: [{ a: '#8ab8f0', b: '#ffffff', k: '#1a2030' }, { a: '#ffffff', b: '#f0d8e8', k: '#2a2a2a' }] },
    glowmoth: { shape: 'bug', kind: 'flutter', mat: 'dust', pal: { a: '#d8f0a0', b: '#ffffff', k: '#4a5a30' }, flock: [1, 3], spd: 16, alt: [8, 22], glow: '200,255,140' },
    frostmoth: { shape: 'bug', kind: 'flutter', mat: 'dust', pal: { a: '#bfe8ff', b: '#ffffff', k: '#3a5a7a' }, flock: [1, 3], spd: 16, alt: [8, 22], glow: '170,230,255' },
    embermoth: { shape: 'bug', kind: 'flutter', mat: 'dust', pal: { a: '#ff9a30', b: '#ffe070', k: '#5a2010' }, flock: [1, 3], spd: 18, alt: [8, 24], glow: '255,150,50' },
    wisp: { shape: null, kind: 'flutter', mat: 'wisp', flock: [1, 3], spd: 12, alt: [6, 20], glow: '140,255,190' },
    cricket: { shape: 'cricket', kind: 'hop', mat: 'chitin', pal: { k: '#1a1810', a: '#5a5030', b: '#8a7a48' }, hop: [7, 11], spd: 1.4, small: true },
    palecricket: { shape: 'cricket', kind: 'hop', mat: 'chitin', pal: { k: '#2a3440', a: '#9ab4c8', b: '#d8eaf6' }, hop: [7, 11], spd: 1.4, small: true },
    firebeetle: { shape: 'beetle', kind: 'scurry', mat: 'chitin', pal: { k: '#140806', a: '#3a1a10', g: '#ff8a20' }, spd: 22, glow: '255,130,30', small: true },
    rocklizard: { shape: 'lizard', kind: 'scurry', mat: 'scale', pal: { k: '#1e1a14', a: '#7a6a48', b: '#a89468', e: '#d8c020' }, spd: 52 },
    lavaskink: { shape: 'lizard', kind: 'scurry', mat: 'scale', pal: { k: '#140806', a: '#4a2418', b: '#ff7a20', e: '#ffe060' }, spd: 52, glow: '255,110,30' },
    impling: { shape: 'imp', kind: 'hop', mat: 'fur', pal: { k: '#1a0808', a: '#b03020', b: '#e05a3a', c: '#6a1810', w: '#3a1a14', e: '#ffe040' }, hop: [8, 13], spd: 1.2, impy: true },
  };
  // which critters live in each land (weights), and over the sea
  const BIOME = [
    [['bunny', 3], ['duck', 2], ['squirrel', 2], ['butterfly', 2]], // Whisperwood
    [['snowhare', 3], ['owl', 1], ['ptarmigan', 2]],                  // Frostfang Tundra
    [['ashcrow', 2], ['embermoth', 2], ['rocklizard', 2]],            // Cinderpeak
    [['bat', 3], ['cricket', 2], ['glowmoth', 2]],                    // Hollow Caves
    [['frostbat', 3], ['palecricket', 1], ['frostmoth', 2]],          // Rimeglass Grotto
    [['firebeetle', 2], ['cinderbat', 2], ['lavaskink', 2]],          // Magma Veins
    [['crow', 2], ['impling', 2], ['bonerat', 2]],                    // Avernus Wastes
    [['wisp', 3], ['crow', 1], ['rat', 2]],                           // River Styx
    [['impling', 2], ['cinderbat', 2], ['firebeetle', 2]],            // Throne of Ash
  ];
  const SEA = (bi) => (bi >= 6 ? [['wisp', 1]] : [['gull', 1]]);
  const MAT = { fur: null, feather: null, chitin: null, scale: null, dust: null, wisp: null }; // (puff colours come from each species' palette)

  const SPR = {}; // species id (+ palette variant) → { frame: canvas }
  if (G.Mem) G.Mem.addGone(() => { for (const k in SPR) delete SPR[k]; });
  const sprOf = (id, v) => {
    const key = id + ':' + (v || 0); if (SPR[key]) return SPR[key];
    const sp = SPECIES[id], pal = v && sp.palAlt ? Object.assign({}, sp.pal, sp.palAlt[v - 1]) : sp.pal, out = {};
    if (sp.shape) { const sh = SHAPES[sp.shape]; for (const f in sh) out[f] = grid(sh[f], pal); if (sp.burst) { const b = SHAPES[sp.burst]; for (const f in b) out['b_' + f] = grid(b[f], pal); } }
    return (SPR[key] = out);
  };

  // ---------- the critters of one battle ----------
  const rng = (seed) => { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  let LAST = null; // the deploy screen rebuilds its preview battle on every change: the same field keeps its critters
  const make = (B, cfg) => {
    const T = B.T, W = T.W || cfg.w || 640, H = T.H || cfg.h || 272, bi = G.landOf(Math.max(0, Math.min(BIOME.length - 1, cfg.biome | 0)));
    const key = `${bi}:${cfg.seed}:${!!cfg.ship}:${W}x${H}`;
    const now = Date.now();
    if (LAST && LAST.key === key && now - LAST.at < 4000 && !LAST.B.started) { const C = LAST.C; C.B = B; C.T = T; LAST = { key, C, at: now, B }; return C; }
    const C = { B, T, W, H, bi, ship: !!cfg.ship, list: [], puffs: [], decals: [], R: rng(((cfg.seed | 0) * 2654435761) ^ 0x5bd1e995), spawnT: 0, lost: 0, scares: [] };
    C.table = C.ship ? SEA(bi) : BIOME[bi];
    LAST = { key, C, at: now, B };
    // life from the start: a couple of groups already out on the field, and ducks on a pond
    for (let i = 0; i < 3; i++) spawn(C, true);
    if (!C.ship && C.table.some(([id]) => SPECIES[id].swims)) { for (let k = 0; k < 160; k++) { const x = 70 + C.R() * (W - 160), y = 20 + C.R() * (H - 40); if (T.isWater && T.isWater(x, y) && T.isWater(x + 6, y) && T.isWater(x - 6, y)) { const n = 1 + (C.R() * 2 | 0); for (let j = 0; j < n; j++) add(C, 'duck', { x: x + j * 9, y: y + j * 3, state: 'swim' }); break; } } }
    C.spawnT = 3 + C.R() * 4;
    return C;
  };
  const pick = (C) => { const tot = C.table.reduce((a, [, w]) => a + w, 0); let r = C.R() * tot; for (const [id, w] of C.table) { r -= w; if (r <= 0) return id; } return C.table[0][0]; };
  const CAP = 10;
  function add(C, id, o) {
    const sp = SPECIES[id], R = C.R;
    const c = Object.assign({ id, sp, x: 0, y: 0, alt: 0, vx: 0, vy: 0, face: 1, t: 0, st: 0, state: 'idle', life: 14 + R() * 16, ph: R() * 6.28, v: sp.palAlt && R() < 0.5 ? 1 + ((R() * sp.palAlt.length) | 0) : 0, dead: false, fear: 0 }, o);
    if (sp.kind === 'fly' && !o.state) c.state = 'fly';
    C.list.push(c); return c;
  }
  // a group arrives: ground critters from the top or bottom edge (or out of a tree), flyers across from a side
  function spawn(C, inside) {
    if (C.list.filter((c) => !c.dead).length >= CAP) return;
    const id = pick(C), sp = SPECIES[id], R = C.R, W = C.W, H = C.H;
    if (C.ship && sp.kind !== 'fly' && sp.kind !== 'flutter') return;
    const n = sp.flock ? sp.flock[0] + ((R() * (sp.flock[1] - sp.flock[0] + 1)) | 0) : 1;
    const xl = W * 0.18, xr = W * 0.82;
    if (sp.kind === 'fly') { // a flock crossing the whole field (a V of ducks, a few crows)
      const dir = R() < 0.5 ? 1 : -1, y0 = H * (0.15 + R() * 0.7), alt = sp.alt[0] + R() * (sp.alt[1] - sp.alt[0]), x0 = inside ? W * (0.2 + R() * 0.6) : dir > 0 ? -20 : W + 20, dy = (R() - 0.5) * 0.25;
      for (let i = 0; i < n; i++) { const k = sp.v ? Math.ceil(i / 2) * (i % 2 ? 1 : -1) : (R() - 0.5) * 3, back = sp.v ? Math.abs(k) * 9 : i * (10 + R() * 8);
        add(C, id, { x: x0 - dir * back, y: y0 + (sp.v ? k * 5 : (R() - 0.5) * 14), alt: alt + (R() - 0.5) * 6, face: dir, vx: dir * sp.spd * (0.95 + R() * 0.1), vy: dy * sp.spd, state: 'fly', ph: i * 0.9 }); }
      return;
    }
    // ground or low critters: where they come from, and an exit they wander toward
    let x, y; const trees = C.T.trees ? C.T.trees.filter((t) => !t.fallen && !t.far && t.x > xl && t.x < xr) : [];
    if (inside) { x = xl + R() * (xr - xl); y = 18 + R() * (H - 36); }
    else if (sp.fromTrees && trees.length && R() < 0.7) { const t = trees[(R() * trees.length) | 0]; x = t.x + (R() - 0.5) * 6; y = t.y + 2; }
    else { x = xl + R() * (xr - xl); y = R() < 0.5 ? 4 : H - 3; }
    const ex = xl + R() * (xr - xl), ey = y < H / 2 ? H + 10 : -10; // across the field and out the far edge
    for (let i = 0; i < n; i++) {
      const o = { x: x + (R() - 0.5) * 14, y: Math.max(2, Math.min(H - 2, y + (R() - 0.5) * 10)), ex: ex + (R() - 0.5) * 20, ey, face: ex >= x ? 1 : -1, st: R() * 0.8 };
      if (sp.kind === 'flutter') { o.alt = sp.alt[0] + R() * (sp.alt[1] - sp.alt[0]); o.state = 'flit'; o.life = 8 + R() * 14; if (!inside && sp.zig) { o.y = R() < 0.5 ? -6 : H + 6; o.x = xl + R() * (xr - xl); } }
      else o.state = 'idle';
      add(C, id, o);
    }
  }

  // ---------- behaviour ----------
  const threatNear = (C, c, r) => { for (const u of C.B.units) if (u.alive && !u.gone && Math.abs(u.x - c.x) < r + (u.rad || 6) && Math.abs(u.y - c.y) < r + (u.rad || 6)) return u; return null; };
  function step(C, dt) {
    const B = C.B, W = C.W, H = C.H, R = C.R;
    if (!G.CRITTERS_OFF && !(G.LOW > 1)) { C.spawnT -= dt; if (C.spawnT <= 0) { C.spawnT = 4 + R() * 5; spawn(C, false); } }
    for (let i = C.scares.length - 1; i >= 0; i--) { C.scares[i].t -= dt; if (C.scares[i].t <= 0) C.scares.splice(i, 1); }
    for (const c of C.list) {
      if (c.dead) continue;
      const sp = c.sp; c.t += dt; c.life -= dt;
      // fright: fighting nearby, a blast or a hit close by
      let scare = null; for (const s of C.scares) if (Math.hypot(s.x - c.x, s.y - c.y) < s.r) { scare = s; break; }
      if (!scare && (sp.kind === 'hop' || sp.kind === 'scurry') && (c.chk = (c.chk || 0) - dt) <= 0) { c.chk = 0.25; const u = threatNear(C, c, 26); if (u) scare = { x: u.x, y: u.y }; }
      if (scare) { c.fear = 2.5; c.fx = scare.x; c.fy = scare.y; if (c.state === 'swim') { c.state = 'fly'; c.alt = 2; c.face = c.x < W / 2 ? -1 : 1; c.vx = c.face * sp.spd; c.vy = (R() - 0.5) * 10; } }
      c.fear = Math.max(0, c.fear - dt);
      if (sp.kind === 'fly') stepFly(C, c, dt);
      else if (sp.kind === 'flutter') stepFlutter(C, c, dt);
      else if (sp.kind === 'hop') stepHop(C, c, dt);
      else stepScurry(C, c, dt);
      if (c.x < -40 || c.x > W + 40 || c.y < -30 || c.y > H + 30) c.gone = true;
    }
    if (C.list.some((c) => c.gone)) C.list = C.list.filter((c) => !c.gone);
    for (const p of C.puffs) { p.t += dt; p.vz -= (p.g == null ? 60 : p.g) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(0, p.z + p.vz * dt); if (p.drift) p.x += Math.sin(p.t * 6 + p.ph) * 10 * dt; }
    C.puffs = C.puffs.filter((p) => p.t < p.life);
    for (const d of C.decals) d.t += dt; C.decals = C.decals.filter((d) => d.t < 9);
    hits(C, dt);
  }
  // where a wanderer is heading: its exit, or away from whatever scared it
  const aim = (c) => (c.fear > 0 ? Math.atan2(c.y - c.fy, c.x - c.fx) : c.life <= 0 ? Math.atan2(c.ey - c.y, c.ex - c.x) : Math.atan2(c.ey - c.y, c.ex - c.x) + Math.sin(c.t * 0.7 + c.ph) * 1.1);
  function okGround(C, x, y) { return x > 2 && x < C.W - 2 && (y > -12 && y < C.H + 12) && !(C.T.isWater && C.T.isWater(x, y)); }
  function stepHop(C, c, dt) {
    const sp = c.sp, R = C.R;
    if (c.state === 'idle') { c.st -= dt * (c.fear > 0 ? 6 : 1); if (c.st <= 0) { // spring
        const a = aim(c), d = (sp.hop[0] + R() * (sp.hop[1] - sp.hop[0])) * (c.fear > 0 ? 1.4 : 1), nx = c.x + Math.cos(a) * d, ny = c.y + Math.sin(a) * d * 0.7;
        if (!okGround(C, nx, ny) && c.life > 0) { c.st = 0.2; c.ph += 1.7; return; }
        c.state = 'hop'; c.h0x = c.x; c.h0y = c.y; c.h1x = nx; c.h1y = ny; c.hT = (sp.small ? 0.22 : 0.3) / (sp.spd || 1) * (c.fear > 0 ? 0.8 : 1); c.ht = 0; c.face = nx >= c.x ? 1 : -1; }
      return; }
    if (c.state === 'hop') { c.ht += dt; const s = Math.min(1, c.ht / c.hT); c.x = c.h0x + (c.h1x - c.h0x) * s; c.y = c.h0y + (c.h1y - c.h0y) * s; c.alt = Math.sin(Math.PI * s) * (sp.small ? 4 : 6);
      if (s >= 1) { c.state = 'idle'; c.alt = 0; c.st = c.fear > 0 ? 0.04 : 0.35 + R() * (R() < 0.25 ? 2.2 : 0.9); c.tw = R() < 0.4 ? 0.5 : 0; } }
  }
  function stepScurry(C, c, dt) {
    const sp = c.sp, R = C.R;
    if (sp.burst && c.fear > 0 && c.state !== 'burst') { c.state = 'burst'; c.alt = 1; c.face = c.x < c.fx ? -1 : 1; c.vx = c.face * 52; c.vy = (R() - 0.5) * 16; } // ptarmigan explode into flight
    if (c.state === 'burst') { c.x += c.vx * dt; c.y += c.vy * dt; c.alt = Math.min(34, c.alt + 30 * dt); return; }
    if (c.state === 'idle') { c.st -= dt * (c.fear > 0 ? 8 : 1); if (c.st <= 0) { c.state = 'run'; c.rt = (c.fear > 0 ? 0.6 : 0.25 + R() * 0.8); const a = aim(c); c.vx = Math.cos(a) * sp.spd * (c.fear > 0 ? 1.6 : 1); c.vy = Math.sin(a) * sp.spd * 0.7 * (c.fear > 0 ? 1.6 : 1); c.face = c.vx >= 0 ? 1 : -1; } return; }
    c.rt -= dt; const nx = c.x + c.vx * dt, ny = c.y + c.vy * dt;
    if (okGround(C, nx, ny) || c.life <= 0) { c.x = nx; c.y = ny; } else c.rt = 0;
    if (c.rt <= 0) { c.state = 'idle'; c.st = c.fear > 0 ? 0.02 : 0.2 + R() * (R() < 0.3 ? 1.8 : 0.7); }
  }
  function stepFly(C, c, dt) {
    if (c.state === 'swim') { c.x += Math.sin(c.t * 0.4 + c.ph) * 3 * dt; c.y += Math.cos(c.t * 0.3 + c.ph) * 1.5 * dt; if (C.T.isWater && !C.T.isWater(c.x, c.y)) { c.x -= Math.sin(c.t * 0.4 + c.ph) * 3 * dt; } c.face = Math.sin(c.t * 0.4 + c.ph) >= 0 ? 1 : -1; return; }
    if (c.fear > 0) { c.alt = Math.min(c.alt + 30 * dt, 80); c.vx *= 1 + 0.6 * dt; } // startled: up and away
    else if (c.alt < (c.sp.alt ? c.sp.alt[0] : 30)) c.alt += 24 * dt; // (a duck off the pond climbs to its height)
    c.x += c.vx * dt; c.y += c.vy * dt; c.alt += Math.sin(c.t * 2 + c.ph) * 2 * dt;
  }
  function stepFlutter(C, c, dt) {
    const sp = c.sp, R = C.R;
    if ((c.tt = (c.tt || 0) - dt) <= 0) { c.tt = sp.zig ? 0.25 + R() * 0.35 : 0.5 + R() * 0.9; // a new whim
      let a = c.life <= 0 || c.fear > 0 ? (c.fear > 0 ? Math.atan2(c.y - c.fy, c.x - c.fx) : Math.atan2(c.ey - c.y, c.ex - c.x)) : R() * 6.283;
      if (c.life > 0 && c.fear <= 0 && (c.x < C.W * 0.12 || c.x > C.W * 0.88 || c.y < 10 || c.y > C.H - 10)) a = Math.atan2(C.H / 2 - c.y, C.W / 2 - c.x) + (R() - 0.5); // (stays over the field while it lingers)
      const s = sp.spd * (c.fear > 0 ? 2.2 : 0.6 + R() * 0.6); c.vx = Math.cos(a) * s; c.vy = Math.sin(a) * s * 0.7; if (Math.abs(c.vx) > 1) c.face = c.vx > 0 ? 1 : -1; }
    c.x += c.vx * dt; c.y += c.vy * dt;
    const base = sp.alt[0] + (sp.alt[1] - sp.alt[0]) * (0.5 + 0.5 * Math.sin(c.t * 0.9 + c.ph));
    c.alt += (base - c.alt) * Math.min(1, dt * 2) + (sp.zig ? Math.sin(c.t * 9 + c.ph) * 18 * dt : Math.sin(c.t * 5 + c.ph) * 6 * dt);
  }

  // ---------- 1 HP: what kills a critter ----------
  const PREV = new WeakMap(); // each shot's position last frame (a fast shot sweeps a line, not a point)
  function hits(C, dt) {
    const B = C.B;
    for (const p of B.proj) { // stray shots, thrown weapons, rocks and boulders passing through
      const pv = PREV.get(p) || [p.sx, p.sy, p.sz]; PREV.set(p, [p.x, p.y, p.z]);
      for (const c of C.list) { if (c.dead || c.state === 'gone') continue;
        const ch = c.sp.small ? 3 : 6, cz = c.alt + ch * 0.5, r = p.kind === 'boulder' || p.kind === 'prop' ? 6 : 3;
        // closest approach of the shot's last step to the critter (ground plane + height)
        const ax = pv[0], ay = pv[1], az = pv[2], bx = p.x, by = p.y, bz = p.z, dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
        const s = Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.y - ay) * dy) / L2)), qx = ax + dx * s, qy = ay + dy * s, qz = az + (bz - az) * s;
        if (Math.abs(qx - c.x) < r + 2 && Math.abs(qy - c.y) < r * 0.7 + 1.5 && Math.abs(qz - cz) < ch * 0.6 + r) kill(C, c, p.kind === 'fireball' || p.kind === 'meteor' || p.kind === 'firebolt' ? 'fire' : 'hit', p.x - ax, p.y - ay);
      }
    }
    for (const c of C.list) { if (c.dead) continue;
      if (c.alt < 2 && C.T.fireAt && C.T.fireAt(c.x, c.y)) { kill(C, c, 'fire'); continue; } // fire underfoot
      if (c.alt < 3) for (const u of B.units) if (u.alive && !u.gone && (u.rad || 0) >= 9 && (u.alt || 0) < 4 && Math.hypot(u.x - c.x, (u.y - c.y) * 1.6) < u.rad * 0.75) { kill(C, c, 'squash', u.face || 1, 0); break; } // a big foot
    }
  }
  // a blow landed on a unit: anything small right there is caught in it (and everything near takes fright)
  function onHit(C, t, src, o) {
    if (!t) return; const r = (t.rad || 6) + (o && (o.explode || o.splash) ? 10 : 4), top = (t.alt || 0) + (t.z || 0) + (t.spr ? t.spr.h : 14);
    for (const c of C.list) if (!c.dead && Math.abs(c.x - t.x) < r && Math.abs(c.y - t.y) < r * 0.6 && c.alt < top) kill(C, c, o && (o.fire || o.type === 'fire' || o.type === 'burn') ? 'fire' : 'hit', src ? t.x - src.x : 0, 0);
    C.scares.push({ x: t.x, y: t.y, r: 46, t: 0.6 });
  }
  function onBlast(C, x, y, r) {
    for (const c of C.list) if (!c.dead && Math.hypot(c.x - x, (c.y - y) * 1.3) < r + 3 && c.alt < r + 8) kill(C, c, 'blast', c.x - x, c.y - y);
    C.scares.push({ x, y, r: r * 2.4 + 30, t: 1 });
  }
  function onCone(C, ox, oy, ang, len, half) {
    C.cones = (C.cones || 0) + 1;
    for (const c of C.list) { if (c.dead || c.alt > 42) continue; const dx = c.x - ox, dy = c.y - oy, d = Math.hypot(dx, dy); if (d > len || d < 1) continue;
      let da = Math.atan2(dy, dx) - ang; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283; if (Math.abs(da) < half) kill(C, c, 'fire', dx, dy); }
    C.scares.push({ x: ox + Math.cos(ang) * len * 0.5, y: oy + Math.sin(ang) * len * 0.5, r: len * 0.8, t: 0.5 });
  }
  // the end: a squeak and a puff of whatever it was made of; a little body or a few feathers stay a while
  function kill(C, c, how, dx, dy) {
    if (c.dead) return; c.dead = true; C.lost++; C.B.crittersLost = C.lost; (C.log || (C.log = [])).push(c.id + ':' + how);
    const sp = c.sp, pal = sp.pal || {}, R = C.R, cols = sp.mat === 'wisp' ? ['#ffffff', '#c8ffe0', '#8affc0'] : how === 'fire' ? ['#2a2420', '#5a4a40', '#ff9a30'] : [pal.a, pal.b || pal.a, pal.c || pal.k || pal.a].filter(Boolean);
    const n = sp.mat === 'feather' ? 7 : sp.small ? 4 : 6, ang = Math.atan2(dy || 0, dx || 0) || 0;
    for (let i = 0; i < n; i++) { const a = (dx || dy ? ang : R() * 6.283) + (R() - 0.5) * 2.4, s = 14 + R() * 26;
      C.puffs.push({ x: c.x, y: c.y, z: c.alt + 3, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.5, vz: 10 + R() * 26, t: 0, life: sp.mat === 'feather' ? 1.6 + R() * 0.8 : 0.5 + R() * 0.4,
        col: cols[i % cols.length], g: sp.mat === 'feather' ? 14 : sp.mat === 'wisp' ? -10 : 70, drift: sp.mat === 'feather' || sp.mat === 'dust', ph: R() * 6, w: sp.mat === 'feather' ? 2 : 1 }); }
    if (how !== 'fire' && sp.mat !== 'wisp' && sp.mat !== 'dust') C.puffs.push({ x: c.x, y: c.y, z: c.alt + 2, vx: 0, vy: 0, vz: 0, t: 0, life: 0.35, col: '#8a1018', g: 0, w: 2, ring: true }); // a speck of red
    if (sp.mat !== 'wisp') C.decals.push({ x: c.x + (c.alt > 4 ? (dx > 0 ? 6 : -6) : 0), y: c.y, t: 0, c, how, face: c.face, feathers: sp.mat === 'feather' });
    c.gone = true; // (its puff and its little body live on in C.puffs / C.decals)
    if (G.Sfx && !G.Sfx.quiet) G.Sfx.play(sp.mat === 'wisp' ? 'cardHover' : 'squeak', { vol: 0.5, pitch: (R() - 0.5) * 6 });
  }

  // ---------- drawing ----------
  function frameOf(C, c) {
    const S = sprOf(c.id, c.v), sp = c.sp;
    if (!sp.shape) return null;
    switch (sp.shape) {
      case 'rabbit': case 'imp': return c.state === 'hop' ? (c.ht / c.hT < 0.15 || c.ht / c.hT > 0.85 ? S.crouch || S.sit : S.leap) : sp.shape === 'imp' ? (c.st < 0.15 ? S.crouch : S.stand) : (c.tw > 0 && Math.sin(c.t * 18) > 0 ? S.twitch : S.sit);
      case 'cricket': return c.state === 'hop' ? S.leap : S.sit;
      case 'squirrel': case 'rat': return c.state === 'run' ? ((c.t * 14 | 0) % 2 ? S.run1 : S.run2) : S.sit;
      case 'lizard': case 'beetle': return c.state === 'run' ? ((c.t * 16 | 0) % 2 ? S.run1 : S.run2) : S.run1;
      case 'fowl': return c.state === 'burst' ? [S.b_up, S.b_mid, S.b_down, S.b_mid][(c.t * 14 | 0) % 4] : c.state === 'run' ? ((c.t * 12 | 0) % 2 ? S.walk : S.stand) : S.stand;
      case 'bird': return c.state === 'swim' ? S.swim : [S.up, S.mid, S.down, S.mid][((c.t * 9 + c.ph) | 0) % 4];
      case 'owl': return [S.up, S.mid, S.down, S.mid, S.mid, S.mid][((c.t * 7 + c.ph) | 0) % 6]; // (beats, then glides)
      case 'bat': return [S.up, S.mid, S.down, S.mid][((c.t * 16 + c.ph) | 0) % 4];
      case 'bug': return Math.sin(c.t * 22 + c.ph) > 0 ? S.open : S.shut;
    }
    return null;
  }
  function drawCritter(C, ctx, c, time) {
    const sp = c.sp, x = Math.round(c.x), y = Math.round(c.y - c.alt);
    if (sp.glow) { const R = sp.shape ? 7 : 10, gl = (sp.shape ? 0.32 : 0.45) + 0.12 * Math.sin(time * 5 + c.ph), gr = ctx.createRadialGradient(x, y - 2, 0, x, y - 2, R); gr.addColorStop(0, `rgba(${sp.glow},${gl})`); gr.addColorStop(1, `rgba(${sp.glow},0)`); ctx.fillStyle = gr; ctx.fillRect(x - R, y - 2 - R, R * 2, R * 2); } // (a wisp's halo is wider)
    if (!sp.shape) { // a wisp: a bright core with a trailing tail of light
      const b = 0.7 + 0.3 * Math.sin(time * 7 + c.ph); ctx.fillStyle = `rgba(160,255,200,${0.35 * b})`; ctx.fillRect(x - c.face * 3 - 1, y - 1, 2, 2); ctx.fillRect(x - c.face * 5, y, 1, 1);
      ctx.fillStyle = `rgba(200,255,225,${0.8 * b})`; ctx.fillRect(x - 1, y - 2, 3, 3); ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y - 1, 1, 1); return; }
    const f = frameOf(C, c); if (!f) return;
    ctx.save(); ctx.translate(x, y); if (c.face < 0) ctx.scale(-1, 1); ctx.drawImage(f, -Math.round(f.width / 2), -f.height); ctx.restore();
  }
  function drawGround(C, ctx, time) { // shadows under flyers, and what's left of the fallen
    for (const c of C.list) if (!c.dead && c.alt > 2 && c.sp.shape) { const w = c.sp.small ? 2 : 3, a = Math.max(0.06, 0.22 - c.alt / 400); ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fillRect(Math.round(c.x - w), Math.round(c.y), w * 2, 1); }
    for (const d of C.decals) { const a = Math.min(1, (9 - d.t) / 2.5); if (a <= 0) continue; ctx.globalAlpha = a;
      if (d.feathers) { const p = d.c.sp.pal; ctx.fillStyle = p.b || p.a; ctx.fillRect(Math.round(d.x - 2), Math.round(d.y), 2, 1); ctx.fillRect(Math.round(d.x + 1), Math.round(d.y - 1), 2, 1); ctx.fillStyle = p.a; ctx.fillRect(Math.round(d.x), Math.round(d.y + 1), 2, 1); }
      else if (d.how === 'fire') { ctx.fillStyle = '#1e1814'; ctx.fillRect(Math.round(d.x - 2), Math.round(d.y - 1), 4, 2); ctx.fillStyle = '#3a302a'; ctx.fillRect(Math.round(d.x - 1), Math.round(d.y - 2), 2, 1); }
      else { const f = frameOf(C, Object.assign({}, d.c, { state: d.c.sp.kind === 'fly' ? 'fly' : 'idle', t: 0, tw: 0, st: 1 })); // the little body, keeled over on its back
        if (f) { ctx.save(); ctx.translate(Math.round(d.x), Math.round(d.y)); if (d.how === 'squash') { ctx.scale(d.face < 0 ? -1 : 1, 0.4); ctx.drawImage(f, -Math.round(f.width / 2), -f.height); } else { ctx.scale(d.face < 0 ? -1 : 1, -1); ctx.drawImage(f, -Math.round(f.width / 2), -Math.round(f.height * 0.85)); } ctx.restore(); } // on its back, feet up (or flattened)
        ctx.fillStyle = '#6a0c12'; ctx.fillRect(Math.round(d.x - 1), Math.round(d.y + 1), 3, 1); }
      ctx.globalAlpha = 1; }
  }
  function drawPuffs(C, ctx) { for (const p of C.puffs) { const a = 1 - p.t / p.life; ctx.globalAlpha = Math.max(0, Math.min(1, a * 1.4)); ctx.fillStyle = p.col;
    if (p.ring) { ctx.fillRect(Math.round(p.x - 1), Math.round(p.y - p.z), 2, 1); } else ctx.fillRect(Math.round(p.x), Math.round(p.y - p.z), p.w || 1, 1); } ctx.globalAlpha = 1; }

  // ---------- hooking a battle (read-only: nothing here changes the fight) ----------
  const Battle0 = G.Battle;
  G.Battle = (cfg) => {
    const B = Battle0(cfg);
    try {
      if (G.CRITTERS_OFF || G.LOW > 1 || !cfg || (cfg.allies || []).some((a) => /^cxp_/.test((a && a.card && a.card.uid) || ''))) return B; // (not in the encyclopedia's preview)
      const C = make(B, cfg); B.critters = C;
      const up0 = B.update; B.update = (dt) => { up0(dt); try { step(C, dt); } catch (e) { if (!C.warned) { C.warned = true; console.warn('critters', e); } } };
      B.onHit = (t, src, o) => { try { onHit(C, t, src, o); } catch (e) {} };
      if (B.FX && B.FX.explosion) { const ex0 = B.FX.explosion; B.FX.explosion = function (x, y, r, ...a) { try { onBlast(C, x, y, r || 10); } catch (e) {} return ex0.call(this, x, y, r, ...a); }; }
      if (B.api && B.api.breathPass) { const bp0 = B.api.breathPass; B.api.breathPass = (u, t, dt, o) => { const P = bp0(u, t, dt, o); try { if (P && P.on) onCone(C, P.ox, P.oy, P.ang, (o && o.len) || 90, 0.42); } catch (e) {} return P; }; }
      const td0 = B.T._dr0 || (B.T._dr0 = B.T.drawables); /* (the field is the same when a unit is moved before the fight: only this battle's creatures are on it) */ B.T.drawables = (time) => { const l = td0(time); for (const c of C.list) if (!c.dead && !c.gone) l.push({ y: c.y - 0.3, draw: (ctx) => drawCritter(C, ctx, c, time) }); if (C.puffs.length) l.push({ y: 1e6, draw: (ctx) => drawPuffs(C, ctx) }); return l; };
      (B.groundFx = B.groundFx || []).push({ draw: (ctx, bt, time) => { drawGround(C, ctx, time); return true; } });
    } catch (e) { console.warn('critters', e); }
    return B;
  };
  G.Critters = { SPECIES, BIOME, SHAPES, sprOf, spawn: (B, id, o) => B && B.critters ? add(B.critters, id, Object.assign({ state: SPECIES[id].kind === 'fly' ? 'fly' : SPECIES[id].kind === 'flutter' ? 'flit' : 'idle' }, o || {})) : null, kill: (B, c) => B && B.critters && kill(B.critters, c, 'hit', 1, 0) };
})();
