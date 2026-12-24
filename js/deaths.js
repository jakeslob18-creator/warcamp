// ===== WARCAMP — deaths by kind: what isn't flesh and blood doesn't fall over like a man =====
// Angels go up in motes of light, demons burn down to ash, constructs come apart into their own body parts, elementals go back
// into their element, ghosts stream away as smoke, plants wither. Each death is made from the unit's own last picture (the
// 8-way frame it was just drawn in, js/eight.js), pixel by pixel in the field's own pixels.
//   G.Deaths.start(B, u, src, how, power)  called first by js/fx.js die / gibs: puts a death on B.dying, or returns null (it falls as ever)
//   G.Deaths.step(d, dt) / draw(c, d)   js/fx.js dyingUpdate / drawDying; when it lies still it becomes a 'dead' decal ({ u }: whose)
//   G.Deaths.spec(def)                     how a unit dies: { k: kind, ... } or null
//   G.Deaths.husk(c, ox, oy, kx, kz)       a wilted plant's picture dried up to kx, kz of its size, its feet at ox, oy (for the plants with painters of their own)
//   G.Deaths.dried(c, ax, ay, q, { hot })   any plant's picture with its colour drained: q 0 (green) .. 1 (dull brown); hot: charred (a new picture: keep it)
// A death only ever looks: it rolls its own dice (R below), never the battle's, and touches no unit.
// How it is drawn: every death has one small picture of its own (a pixel buffer); the body's pixels are read once, and each step
// writes body, bits and pile into that buffer, so a dying unit costs one putImageData and one drawImage a frame.
G.Deaths = (() => {
  // =====================================================================================================================
  // WHO DIES HOW. By unit id first, then by race; every unit of the game is written down here ('fall': as flesh does, js/ragdoll.js)
  // =====================================================================================================================
  const BY_ID = {
    // --- angels: light
    deva: { k: 'light' }, planetar: { k: 'light' }, solar: { k: 'light' }, lightwarden: { k: 'light' },
    // --- demons: burnt to ash (hot: how fiercely; small ones are quick, great ones slow, by their size)
    imp: { k: 'ash', hot: 0.8 }, lemure: { k: 'ash', hot: 0.15 }, quasit: { k: 'ash', hot: 0.25 }, dretch: { k: 'ash', hot: 0.2 }, hellhound: { k: 'ash', hot: 1 }, hound_rider: { k: 'ash', hot: 1 }, hound_rider_foot: { k: 'ash', hot: 0.4 },
    cerberus: { k: 'ash', hot: 1 }, balor: { k: 'ash', hot: 1 }, pit_fiend: { k: 'ash', hot: 0.8 }, horned_devil: { k: 'ash', hot: 0.5 }, chain_devil: { k: 'ash', hot: 0.3 }, glabrezu: { k: 'ash', hot: 0.35 }, gorehowler: { k: 'ash', hot: 0.4 }, stormhoof: { k: 'ash', hot: 0.4 },
    // --- constructs: into their own parts, by their stuff
    animated_armor: { k: 'parts', of: 'armour' }, clay_golem: { k: 'parts', of: 'clay' }, stone_golem: { k: 'parts', of: 'stone' }, steel_construct: { k: 'parts', of: 'clock' }, lava_golem: { k: 'parts', of: 'lava' }, coinheart_golem: { k: 'parts', of: 'gold' }, colossus: { k: 'parts', of: 'stone' },
    ice_golem: { k: 'parts', of: 'ice', cut: 20 },
    goblin_stomper: { k: 'parts', of: 'machine', cut: 9 }, goblin_cannon: { k: 'parts', of: 'machine', cut: 9 }, goblin_gyrocopter: { k: 'parts', of: 'machine', cut: 8 }, goblin_blimp: { k: 'parts', of: 'machine', cut: 11 }, goblin_mech: { k: 'parts', of: 'machine', cut: 13 },
    mimic_r: { k: 'parts', of: 'chest', cut: 8 }, mimic_big: { k: 'parts', of: 'chest', cut: 10 }, mimic_e: { k: 'parts', of: 'ironchest', cut: 8 }, mimic_l: { k: 'parts', of: 'goldchest', cut: 8 }, mimicling: { k: 'parts', of: 'chest', cut: 6 },
    // --- elementals: back into their element
    fire_elemental: { k: 'flame' }, water_elemental: { k: 'pool', of: 'water' }, earth_elemental: { k: 'parts', of: 'earth', cut: 10 }, air_elemental: { k: 'wind' },
    // --- the undead that aren't flesh
    skeletons: { k: 'parts', of: 'bone' }, skeleton_archers: { k: 'parts', of: 'bone' }, skeleton_minotaur: { k: 'parts', of: 'bone' }, skeleton_minion: { k: 'parts', of: 'bone' }, skeleton_minotaur_minion: { k: 'parts', of: 'bone' }, skeleton_dragon: { k: 'parts', of: 'bone', cut: 16 },
    wraith: { k: 'smoke', c: '#8affd0' }, spectre: { k: 'smoke', c: '#b8c0ff' }, vampire: { k: 'ash', pal: 'dust', bats: 5 }, lich: { k: 'ash', pal: 'soul', skull: 1 }, necromancer: { k: 'ash', pal: 'grave', skull: 1 },
    zombies: 'fall', plague_bearer: 'fall', draugr: 'fall', death_knight: 'fall', necromancer_adept: 'fall', // (dead flesh is still flesh)
    // --- plants wither: they droop, shrivel and go brown (flytrap, strangler vine and Gorgebloom sink down by their own painters: js/units/plants2.js, plants3.js; their colour drains the same way). w: how each hangs, see PL below
    // over: how it goes when it is overkilled (js/fx.js gibs), if not the same way: a gourd bursts like a pumpkin; spores: overkilled, a mushroom goes up in a puff of them
    sproutlings: { k: 'wither', w: { lean: 0.95, nod: 1.35, at: 0.5, wid: 0.8, head: 1.1, sag: 0.5 } }, thistle_darts: { k: 'wither', petal: '#b070d8' }, gourd_guards: { k: 'slump', over: 'burst', w: { ribs: 5, top: 0.18 } }, sporecaps: { k: 'wither', petal: '#e8d8b0', spores: 1, w: { lean: 0.7, nod: 1.2, at: 0.36, sag: 0.25 } }, sunpetal: { k: 'wither', petal: '#ffd040' }, bramble_lashers: { k: 'wither' },
    prickleback: { k: 'slump', petal: '#e07ab0', w: { len: 0.42, lean: 0.4, cave: 0.1, wid: 0.8, ribs: 7 } }, shambling_mound: { k: 'slump', w: { len: 0.44, cave: 0.1, feet: 0.12, wid: 0.92 } },
    mandrake: { k: 'wither', w: { lean: 1.15, nod: 0.8, at: 0.4 } }, ent: { k: 'wither', tree: 1, over: 'parts', of: 'wood', keep: 0.62, cut: 12, w: { lean: 1, nod: 0.4, at: 0.4, len: 0.6, wid: 0.72, head: 0.75, sag: 0.12, root: 0.5, lift: 0.35, flat: 0.68, b0: 0.04, b1: 0.6 } }, flytrap: 'own', strangler_vine: 'own', gorgebloom: 'own', // (a treant sheds its leaves, its bark splits and it goes down as dead wood; overkilled it breaks up into its own limbs)
    // --- aberrations: the one that is all ooze runs out into a puddle; the rest are flesh
    gibbering_mouther: { k: 'pool', of: 'ooze' }, intellect_devourer: 'fall', beholder: 'own', brood_wyrm: 'fall', mind_flayer: 'fall', kraken_tentacle: 'own',
    // --- those with an end of their own
    phoenix: 'own', miasmar: 'own', miasmar_unmasked: 'own', vharzul: 'own', vharzul_reforged: 'own', chain_queen: 'own', chain_queen2: 'own', omvara: 'own', omvara_unbound: 'own', omvara_egg: 'own',
  };
  // flesh and blood, whole peoples of it: it falls. (A demon, angel or construct that isn't in the list above goes the way of its kind)
  const BY_RACE = { Humans: 'fall', Elves: 'fall', Orcs: 'fall', Goblins: 'fall', Giants: 'fall', Beasts: 'fall', Dragonkind: 'fall', Merfolk: 'fall', Aberrations: 'fall', Undead: 'fall', Angels: { k: 'light' }, Demons: { k: 'ash', hot: 0.3 }, Constructs: { k: 'parts', of: 'stone' }, Plants: { k: 'wither' } };
  // (whose flesh falls, by name: goblin_stabbers goblin_slingers goblin_sneaks goblin_bombers hobgoblins goblin_shamans goblin_chieftain worg_riders worg_rider_foot goblin_king
  //  goblin_archer goblin_minion goblin_pickpockets goblin_moneylender goblin_bare goblin_bare_f · farmhands hobbits militia_archers footmen pyromancer archmage crossbowmen
  //  torchbearers hedge_witch human_druid druid_bear human_cleric warlock war_elephant elephant_crew tempest_mage pirate_deckhand pirate_musketeer pirate_bosun pirate_captain
  //  camp_paymaster coin_baron econ_sellsword · orc_grunts orc_berserker orc_warchief orc_axethrowers orc_drummers orc_shamans black_orc boar_riders boar_rider_foot wyvern_rider
  //  wyvern_rider_orc orc_bounty_taker · elf_scouts elf_rangers elf_shadowblade glade_sentinels elven_spellweaver elf_druid druid_stag elven_lifebinder hawk_riders eagle_knight elf_outrider
  //  hawk_rider_foot eagle_knight_foot elf_outrider_foot roc elf_archmage · forest_troll cyclops ogre hill_giant frost_giant fire_giant storm_giant · dire_wolves worgs giant_rats wolves wild_boars
  //  giant_spiders brown_bear ice_wolves owlbear minotaur werewolf werewolf_beast yeti chimera purple_wurm giant_crocodile giant_ape giant_scorpion spider_queen spiderling ·
  //  kobolds kobold_slingers dragonfolk drake_rider drake_rider_foot wyvern hydra red_dragon white_dragon green_dragon blue_dragon black_dragon dragon_turtle · merfolk_warrior merfolk_tidecaller)
  const kindOf = (def) => (def ? BY_ID[def.id] || BY_RACE[def.race] || 'fall' : 'fall');
  const spec = (def) => { const s = kindOf(def); return typeof s === 'string' ? null : s; };

  // ---------------------------------------------------------------- dice, colours ----------------------------------------------------------------
  let sd = (Date.now() ^ 0x2f6e2b1) | 0; const R = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (q) => q * q * (3 - 2 * q), rr = (a, b) => a + R() * (b - a);
  const hsh = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = ease(x - xi), v = ease(y - yi), a = hsh(xi, yi), b = hsh(xi + 1, yi), c = hsh(xi, yi + 1), d = hsh(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  // colours are 32-bit pixels as a canvas keeps them (alpha blue green red)
  const rgb = (r, g, b, a = 255) => ((a << 24) | (clamp(b, 0, 255) << 16) | (clamp(g, 0, 255) << 8) | clamp(r, 0, 255)) >>> 0;
  const HX = new Map(), hx = (s) => { let v = HX.get(s); if (v == null) { const n = parseInt(s.slice(1), 16); HX.set(s, (v = rgb(n >> 16, (n >> 8) & 255, n & 255))); } return v; };
  const al = (c, a) => ((c & 0xffffff) | ((a & 255) << 24)) >>> 0;
  const mix = (a, b, t) => { const s = 256 * t | 0, i = 256 - s; return ((a & 0xff000000) | ((((a & 0xff00ff) * i + (b & 0xff00ff) * s) >>> 8) & 0xff00ff) | ((((a >>> 8) & 0xff) * i + ((b >>> 8) & 0xff) * s) & 0xff00)) >>> 0; };
  const lum = (c) => ((c & 255) * 3 + ((c >>> 8) & 255) * 6 + ((c >>> 16) & 255)) / 2550, L = (a) => a.map(hx);
  const FIRE = L(['#fff0b0', '#ffc040', '#ff7a1a', '#c23a10', '#6a1a0c']);
  const PAL = {
    fire: { rim: FIRE, warm: hx('#7a1c08'), char: L(['#120d0d', '#1e1716', '#2e2422']), heap: L(['#262120', '#383230', '#4e4743', '#6a625a', '#857c74', '#a39a90']), up: FIRE, glow: hx('#ff7a2a') },
    dust: { rim: L(['#d8d0c4', '#b0a698', '#8a8076', '#6a625c', '#4a4442']), warm: hx('#6a625c'), char: L(['#4e4844', '#625a54', '#7a7068']), heap: L(['#2e2a2a', '#443e3c', '#5c5450', '#766c64', '#92877c', '#b0a596']), up: null, glow: 0 },
    soul: { rim: L(['#ffffff', '#c8f4ff', '#8ab8ff', '#a06aff', '#4a2a8a']), warm: hx('#5a3a9a'), char: L(['#14121e', '#201c2e', '#322c42']), heap: L(['#2c2a34', '#46424a', '#68625e', '#8c8676', '#b0a890', '#d2cab0']), up: L(['#ffffff', '#c8f4ff', '#8ab8ff', '#a06aff', '#4a2a8a']), glow: hx('#8a7aff') },
    grave: { rim: L(['#f4ffe0', '#c0ff9a', '#6aea5a', '#2a9a4a', '#14502a']), warm: hx('#1e5a2a'), char: L(['#0e1410', '#182018', '#243024']), heap: L(['#2a2c26', '#44463c', '#66645a', '#8a8674', '#b0a890', '#d2cab0']), up: L(['#f4ffe0', '#c0ff9a', '#6aea5a', '#2a9a4a', '#14502a']), glow: hx('#5aff7a') },
  };

  // ---------------------------------------------------------------- the picture a death is drawn into ----------------------------------------------------------------
  const pool = []; let BUF = null, SW = 0, SH = 0, OX = 0, OY = 0;
  function stage(d, x0, x1, top, bot) { // x0..x1: px left and right of its feet, top: above the ground, bot: below its ground line
    const w = Math.min(420, Math.ceil(x1 - x0)), h = Math.min(420, Math.ceil(top + bot)); let k = -1; for (let i = 0; i < pool.length; i++) if (pool[i].width >= w && pool[i].height >= h && pool[i].width * pool[i].height < w * h * 4 && (k < 0 || pool[i].width * pool[i].height < pool[k].width * pool[k].height)) k = i;
    let cv = k >= 0 ? pool.splice(k, 1)[0] : null; if (!cv) { cv = document.createElement('canvas'); cv.width = (w + 31) & ~31; cv.height = (h + 31) & ~31; }
    const g = cv.getContext('2d', { willReadFrequently: true }), im = g.createImageData(w, h); d.S = { cv, g, im, buf: new Uint32Array(im.data.buffer), w, h, ox: Math.round(-x0), oy: Math.round(top) }; }
  if (G.Mem && G.Mem.add) G.Mem.add(() => { pool.length = 0; });
  const drop = (d) => { if (d.S && pool.length < 16) pool.push(d.S.cv); d.S = null; };
  const use = (S) => { BUF = S.buf; SW = S.w; SH = S.h; OX = S.ox; OY = S.oy; };
  // one pixel: x from the feet, z above the ground line (0: the row that stands on it); laid over what is there
  function put(x, z, c) { const X = x + OX, Y = OY - 1 - z; if (X < 0 || Y < 0 || X >= SW || Y >= SH) return; const a = c >>> 24, i = Y * SW + X; if (a === 255) { BUF[i] = c; return; } if (!a) return; const o = BUF[i], oa = o >>> 24; if (!oa) { BUF[i] = c; return; } BUF[i] = al(mix(o, c, a / 255), Math.max(oa, a)); }

  // ---------------------------------------------------------------- the body: its own last picture, read once ----------------------------------------------------------------
  function look(u, B) { // the picture it was just drawn in, and which way round
    if (u._e8 && u._e8.c) return { f: (u._e8.dead && u._e8.dead()) || u._e8, sx: u._e8s || 1 }; /* (dead: without the lightning it held: js/eight/beasts.js) */ let f = null, sx = u.face < 0 ? -1 : 1;
    if (u.card) { try { f = G.unitFrame(u, B.time); } catch (e) { f = null; } if (G.Motion && u._mo) sx = G.Motion.faceOf(u) < 0 ? -1 : 1; } return { f: f && f.c ? f : u.spr.walk[0], sx }; }
  function read(d, u) {
    const f = d.f, sx = d.sx, mat = G.matOf(u.def); let src = f.c; if (mat !== 'spirit' && G.woundOf) src = G.woundOf(f.c, mat, 3, G.bloodOf(u.def));
    const bb = G.bboxOf(src), D32 = new Uint32Array(bb.D.buffer, bb.D.byteOffset, src.width * src.height), W = src.width, ax = Math.round(f.ax), ay = Math.round(f.ay); let n = 0;
    for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) if (D32[y * W + x] >>> 24 > 60) n++;
    const X = new Int16Array(n), Z = new Int16Array(n), C = new Uint32Array(n), I = new Int32Array(n), tint = d.tint; let i = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) { let c = D32[y * W + x]; if (c >>> 24 <= 60) continue; if (c >>> 24 > 200) c = al(c, 255); if (tint) c = mix(c, tint[0], tint[1]);
      const px = sx < 0 ? ax - 1 - x : x - ax, z = ay - 1 - y; X[i] = px; Z[i] = z; C[i] = c; I[i] = y * W + x; i++; if (px < x0) x0 = px; if (px > x1) x1 = px; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    if (!n) return false; Object.assign(d, { n, X, Z, C, I, x0, x1, z0, z1, W: x1 - x0 + 1, H: z1 - z0 + 1, fw: W }); return true;
  }
  // the body as a grid (for those that sag, flow and burn down as a whole)
  const grid = (d, C) => { const g = new Uint32Array(d.W * d.H); for (let i = 0; i < d.n; i++) g[(d.Z[i] - d.z0) * d.W + d.X[i] - d.x0] = C[i]; return g; };
  // its colours from dark to light: n of them, the grey and the outline left out
  function shades(d, n, sat) { const a = []; for (let i = 0; i < d.n; i += Math.max(1, d.n / 160 | 0)) { const c = d.C[i], l = lum(c), r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255; if (l < 0.12) continue; if (sat && Math.max(r, g, b) - Math.min(r, g, b) < sat) continue; a.push(c); } if (!a.length) return sat ? shades(d, n, 0) : Array(n).fill(hx('#6a625a')); a.sort((p, q) => lum(p) - lum(q)); return Array.from({ length: n }, (_, i) => al(a[Math.min(a.length - 1, ((i + 0.5) / n * a.length) | 0)], 255)); }

  // ---------------------------------------------------------------- the pile: a low mound of ash, soil or dust, one pixel after another ----------------------------------------------------------------
  // cs: colours dark to light; it lies on the ground as a flat round thing seen from a little above, its rim running out into single grains
  function heap(w, h, cs, o = {}) { const out = [], sx = R() * 99 | 0, hw = w / 2, dp = Math.max(1.5, w * 0.15);
    for (let x = -Math.ceil(hw) - 3; x <= hw + 3; x++) { const q = Math.abs(x) / hw, nx = vn((x + sx * 7) * 0.33, 3.3), t = q < 1 ? h * Math.pow(1 - q * q, 0.8) * (0.62 + 0.62 * nx) : 0, bt = q < 1 ? dp * Math.sqrt(1 - q * q) * (0.75 + 0.5 * vn((x + sx) * 0.5, 9)) : 0;
      for (let z = Math.ceil(t); z >= -Math.ceil(bt) - 1; z--) { const inn = q < 1 && z <= t - 0.5 && z >= -bt, rim = !inn && hsh(x + sx, z) < (q < 1.12 ? 0.3 : 0.12), k = (z + bt) / (t + bt + 0.01); if (!inn && !rim) continue;
        const edge = q > 0.86 || z < -bt + 1.2, lit = 0.2 + 0.62 * k - (x / hw) * 0.16 + (hsh(x + sx, z * 3) - 0.5) * 0.5; let c = cs[clamp(Math.floor(lit * cs.length), 0, cs.length - 1)];
        if (rim) c = al(cs[1 + (hsh(z, x) * 2 | 0)], 150); else if (edge) { if (hsh(x + 5, z + sx) < 0.32) continue; c = al(c, 190); }
        out.push({ x, z, c, o: clamp(k * 0.75 + q * 0.2 + hsh(x, z + 7) * 0.2, 0, 1), b: hsh(x * 3 + sx, z * 5) }); } }
    return out; }
  // drawn as far as it has grown (0..1); hot: embers winking in it, out of em (their colours)
  function drawHeap(H, k, em, amt, t) { for (const p of H) { if (p.o > k) continue; let c = p.c; if (em && p.b < amt && (c >>> 24) > 180) { const w = Math.sin(t * (4 + p.b * 90) + p.b * 700); c = w > 0.45 ? em[1] : w > -0.3 ? em[2] : em[3]; } put(p.x, p.z, c); } }
  const contact = (x, y, rx, a, k = 0.3) => { const ry = Math.max(1, rx * k); for (let j = -Math.ceil(ry); j <= ry; j++) { const q = 1 - (j / (ry + 0.3)) ** 2; if (q <= 0) continue; const w = Math.round(rx * Math.sqrt(q)); for (let i = -w; i <= w; i++) if (Math.abs(i) < w - 1 || ((i + j) & 1)) { const X = x + i + OX, Y = OY - 1 - (y + j); if (X >= 0 && Y >= 0 && X < SW && Y < SH && !BUF[Y * SW + X]) BUF[Y * SW + X] = (a << 24) >>> 0; } } }; // the shadow under something that lies there

  // ---------------------------------------------------------------- bits: motes, embers, flakes, chips, feathers, puffs ----------------------------------------------------------------
  // { k, t0 birth, x, z, y ground line (px up the field), vx, vz, g, life, cs colours over its life, s size, sw sway, ph, ... }
  const BONES = [['##..##', '.####.', '##..##'], ['##..', '.##.', '..##'], ['.#.', '#.#', '#.#']]; const COGS = [['.#.#.', '#####', '.#o#.', '#####', '.#.#.'], ['..#.#..', '.#####.', '##ooo##', '.#o.o#.', '##ooo##', '.#####.', '..#.#..']], SKULL = ['.####.', '######', '#o##o#', '######', '.#oo#.', '.####.'], BAT = [['#...#', '##.##', '.###.', '..#..'], ['..#..', '.###.', '##.##', '#...#']], FEA = [['..##', '##..'], ['##..', '..##'], ['.##.', '#..#']];
  const stamp = (rows, x, z, c, c2, c3) => { const h = rows.length, w = rows[0].length, x0 = Math.round(x - w / 2), z0 = Math.round(z); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = rows[j][i]; if (q === '#') put(x0 + i, z0 + h - 1 - j, c3 && (j === 0 || rows[j - 1][i] === '.') ? c3 : c); else if (q === 'o') put(x0 + i, z0 + h - 1 - j, c2); } };
  function bits(d, dt) { const t = d.t; for (const p of d.P) { if (p.dead || p.rest || t < p.t0) continue; p.a = t - p.t0; p.x += p.vx * dt; p.z += p.vz * dt; if (p.g) p.vz -= p.g * dt; if (p.dr) { const q = Math.exp(-p.dr * dt); p.vx *= q; p.vz *= q; }
      if (p.k === 'bat') { p.vz += Math.sin(p.a * 9 + p.ph) * 60 * dt; }
      if (p.g && p.z <= (p.fl || 0) && p.vz < 0) { p.z = p.fl || 0; if (p.b > 0 && p.vz < -30) { p.vz *= -0.32; p.vx *= 0.55; p.b--; } else if (p.stay) { p.rest = 1; p.vx = p.vz = 0; } else p.dead = 1; }
      if (!p.stay && p.a > p.life) p.dead = 1; } }
  function drawBits(d, front) { const t = d.t; for (const p of d.P) { if (p.dead || t < p.t0 || !!p.back === front) continue; const q = p.stay ? 0 : clamp(p.a / p.life, 0, 0.999), x = Math.round(p.x + (p.sw && !p.rest ? Math.sin(p.a * p.sf + p.ph) * p.sw : 0)), z = Math.round(p.z) + (p.y | 0);
      switch (p.k) {
        case 'puff': { const r = p.s * (0.5 + q), c = al(p.cs[0], Math.round((p.op || 120) * (1 - q))), m = Math.ceil(r), sd2 = p.ph * 91 | 0; for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const e = (i * i + j * j) / (r * r); if (e <= 1 && hsh(i + sd2, j) > e * 0.55 + q * 0.35) put(x + i, z + j, c); } break; }
        case 'feather': { const w = Math.sin(p.a * p.sf + p.ph + 1.4), c = p.cs[Math.min(p.cs.length - 1, q * p.cs.length | 0)]; if (q > 0.75 && hsh(p.ph * 99 | 0, t * 20 | 0) < (q - 0.75) * 3) break; stamp(FEA[w > 0.35 ? 0 : w < -0.35 ? 1 : 2], x, z, c, c); break; }
        case 'cog': { const c = p.cs; stamp(COGS[p.s], x, z, c[1], c[0], c[2]); break; }
        case 'bone': { stamp(BONES[p.s], x, z, p.cs[0], p.cs[1], p.cs[2]); break; }
        case 'bat': { if (q > 0.8 && ((t * 30) | 0) % 2) break; stamp(BAT[(p.a * 11 + p.ph | 0) % 2], x, z, p.cs[0], p.cs[1]); break; }
        case 'pulp': { const l = Math.hypot(p.vx, p.vz) || 1, ux = p.rest ? p.dir : p.vx / l, uz = p.rest ? 0 : p.vz / l; for (let i = 0; i < p.s; i++) put(Math.round(p.x - ux * i), Math.round(p.z - uz * i) + (p.y | 0), p.cs[i ? 1 : 0]); break; }
        case 'seed': { const f = !p.rest && Math.sin(p.a * 26 + p.ph) > 0; put(x, z, p.cs[0]); put(f ? x : x + 1, f ? z + 1 : z, p.cs[1]); if (p.rest) { put(x, z - 1, p.cs[2]); put(x + 1, z - 1, p.cs[2]); } break; }
        case 'streak': { const c = al(p.cs[0], Math.round(200 * (1 - q))); for (let i = 0; i < p.s; i++) put(x - (p.vx > 0 ? i : -i), z, c); break; }
        default: { let c = p.cs[Math.min(p.cs.length - 1, q * p.cs.length | 0)]; if (p.tw && q > 0.35 && hsh(p.ph * 999 | 0, (t * 16) | 0) < q * 0.75) break; if (p.fade && q > 0.6) c = al(c, Math.round(255 * (1 - q) / 0.4)); put(x, z, c); if (p.s > 1) { put(x + 1, z, c); put(x, z + 1, c); put(x + 1, z + 1, c); } }
      } } }
  const bit = (d, o) => { if (d.P.length < d.cap) { o.ph = R() * 6.283; if (o.sw && !o.sf) o.sf = rr(3, 6); d.P.push(o); } };
  // n of the body's own pixels, spread evenly over it
  const some = (d, n, fn) => { const st = Math.max(1, d.n / n); for (let q = R() * st; q < d.n; q += st) fn(Math.min(d.n - 1, q | 0)); };

  // =====================================================================================================================
  // THE KINDS: each { make(d, s, B), step(d, dt), paint(d) }; d.T: its length, d.end: when it lies still; d.up: how high it hangs
  // =====================================================================================================================
  const KIND = {};
  // how fast the falling and the burning go: small ones quick, great ones slow
  const pace = (d, a, b) => (a + (b - a) * clamp((Math.sqrt(d.n) - 14) / 66, 0, 1)) * (d.pw > 1 ? 0.8 : 1);
  const fallDown = (d, dt) => { if (d.up <= 0) return; d.vz0 = (d.vz0 || 0) + 300 * dt; d.up -= d.vz0 * dt; if (d.up <= 0) { d.up = 0; if (d.onLand) d.onLand(); } };
  // when each pixel goes: 0..1, from the top down (or up from the feet), in ragged tongues
  const field = (d, up, rag, sc) => { const F = new Float32Array(d.n), s1 = R() * 90 | 0, s2 = R() * 90 | 0; let a = 1e9, b = -1e9; for (let i = 0; i < d.n; i++) { const z = (d.Z[i] - d.z0) / d.H, v = (up ? z : 1 - z) * (1 - rag) + rag * (0.72 * vn(d.X[i] / sc + s1, d.Z[i] / sc + s2) + 0.28 * vn(d.X[i] / (sc * 0.4) + s2, d.Z[i] / (sc * 0.4))) + (hsh(d.X[i], d.Z[i]) - 0.5) * 0.05; F[i] = v; if (v < a) a = v; if (v > b) b = v; } for (let i = 0; i < d.n; i++) F[i] = (F[i] - a) / (b - a || 1); return F; };

  // ================================================================ LIGHT: an angel brightens, and comes apart from the feet up into motes and feathers ================================================================
  KIND.light = {
    make(d) { d.T = pace(d, 1.25, 2.1); const t1 = 0.26, F = field(d, true, 0.42, 6); d.F = F; for (let i = 0; i < d.n; i++) F[i] = t1 + F[i] * (d.T - t1 - 0.15);
      const g0 = hx('#ffe08a'), wh = hx('#fffbe8'); d.C1 = new Uint32Array(d.n); d.C2 = new Uint32Array(d.n); for (let i = 0; i < d.n; i++) { const l = lum(d.C[i]), to = mix(hx('#e8a840'), l > 0.45 ? wh : g0, clamp(l * 1.7, 0, 1)); d.C1[i] = mix(d.C[i], to, 0.45); d.C2[i] = mix(d.C[i], to, 0.86); }
      const M = L(['#ffffff', '#fff6d0', '#ffe48a', '#f0bc4a', '#b07a28']), wd = d.W / 2 + 1, b = d.pw > 1 ? 2.2 : 1;
      some(d, d.cap * 0.82, (i) => bit(d, { k: 'mote', t0: F[i], x: d.X[i], z: d.Z[i] + d.up, vx: (d.X[i] / wd * rr(2, 14) + rr(-5, 5)) * b, vz: rr(12, 44) * (b > 1 ? 1.3 : 1), life: rr(0.55, 1.15), cs: M, s: R() < 0.16 ? 2 : 1, sw: rr(0.5, 2.4), tw: 1 }));
      some(d, clamp(d.H / 4, 6, 18), (i) => bit(d, { k: 'feather', t0: F[i], x: d.X[i], z: d.Z[i] + d.up, vx: rr(-9, 9) * b, vz: rr(9, 24), life: rr(1, 1.6), cs: L(['#ffffff', '#fff8e0', '#ffe9a8', '#e8c878']), sw: rr(3, 6), sf: rr(2.4, 3.6) }));
      d.end = d.T + 1.35; stage(d, d.x0 - 26, d.x1 + 26, d.z1 + d.up + 62, 14); d.snd = ['heal', 0.22, 5]; },
    step(d, dt) { bits(d, dt); },
    paint(d) { const t = d.t, F = d.F, lift = Math.round(5 * Math.pow(clamp(t / d.T, 0, 1), 2)) + Math.round(d.up), e = clamp(t / 0.3, 0, 1) * clamp((d.end - 0.35 - t) / 0.9, 0, 1), rx = Math.round(d.W * 0.42 + 4), ry = Math.max(2, rx * 0.36), gc = hx('#ffe08a');
      if (e > 0.02) for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -rx; i <= rx; i++) { const q = (i / rx) ** 2 + (j / ry) ** 2; if (q < 1 && ((i + j) & 1 || q < 0.4) && hsh(i, j) > q * 0.7) put(i, j, al(gc, Math.round(110 * e * (1.05 - q)))); } // the light it leaves on the ground, for a moment
      drawBits(d, false); const lv = t < 0.09 ? 0 : t < 0.19 ? 1 : 2, CC = lv === 0 ? d.C : lv === 1 ? d.C1 : d.C2, wh = hx('#ffffff'), pl = hx('#fff2b8');
      for (let i = 0; i < d.n; i++) { const q = F[i] - t; if (q <= 0) continue; put(d.X[i], d.Z[i] + lift, q < 0.045 ? wh : q < 0.1 ? pl : CC[i]); } drawBits(d, true); },
    still: null, // (nothing stays)
  };

  // ================================================================ ASH: a burning edge eats the body from the top down; a heap stays ================================================================
  KIND.ash = {
    make(d, s) { const P = (d.pal = s.palOf ? s.palOf(d.u, hx) : PAL[s.pal || 'fire']), cold = !P.up, hot = s.hot || 0, W = cold ? 0.03 : 0.04 + hot * 0.03; d.hot = hot; d.T = pace(d, 0.95, 2.3); d.F = field(d, false, 0.5, cold ? 5 : 6.5); const t1 = 0.08; for (let i = 0; i < d.n; i++) d.F[i] = t1 + d.F[i] * (d.T - t1 - 0.2);
      d.w1 = W * (0.7 + d.T * 0.5); d.CH = new Float32Array(d.n); for (let i = 0; i < d.n; i++) d.CH[i] = (0.06 + 0.3 * hsh(d.X[i] >> 1, d.Z[i] >> 1)) * (0.6 + d.T * 0.3);
      const hw = clamp(Math.sqrt(d.n) * 0.95, 10, 66), hh = clamp(hw * 0.25, 3, 15); d.HP = heap(hw, hh, P.heap); d.hw = hw; const fk = d.pw > 1 ? 2 : 1, U = P.up, A = P.heap;
      some(d, d.cap * (cold ? 0.85 : 0.52), (i) => { const x = d.X[i]; bit(d, { k: 'flake', t0: d.F[i] + d.w1 * 3 + d.CH[i] * 0.7, x, z: d.Z[i] + d.up, hz: d.Z[i], vx: (-x * rr(0.1, 0.9) + rr(-7, 7)) * fk, vz: rr(-4, 14) * fk, g: cold ? 190 : 130, dr: 1.2, life: 2.5, cs: [A[1 + (R() * 4 | 0)]], s: d.big && R() < 0.35 ? 2 : 1, sw: 1.2 }); });
      if (U) some(d, d.cap * (0.18 + 0.24 * hot), (i) => bit(d, { k: 'ember', t0: d.F[i] + rr(0, 0.12), x: d.X[i], z: d.Z[i] + d.up, hz: d.Z[i], vx: rr(-10, 10) * fk, vz: rr(18, 46 + 34 * hot), life: rr(0.4, 0.95), cs: U, s: R() < 0.12 + 0.2 * hot ? 2 : 1, sw: rr(0.5, 2), tw: 1 }));
      some(d, d.big ? 14 : 6, (i) => bit(d, { k: 'puff', t0: d.F[i] + 0.1, x: d.X[i], z: d.Z[i] + d.up + 3, hz: d.Z[i], vx: rr(-5, 5), vz: rr(14, 26), life: rr(0.6, 1.1), cs: [cold ? hx('#8a8076') : hx('#2c2626')], s: d.big ? 5 : 3, op: 90, back: 1 }));
      if (s.bats) for (let i = 0; i < s.bats; i++) { const sg = i % 2 ? 1 : -1; bit(d, { k: 'bat', t0: 0.12 + i * 0.1, x: rr(-3, 3), z: d.H * rr(0.45, 0.85) + d.up, vx: sg * rr(26, 58), vz: rr(20, 46), life: rr(1, 1.5), cs: [hx('#1a141c'), hx('#1a141c')], b: 0 }); }
      if (s.skull) { const c = P.heap; d.skull = { t0: d.T * 0.5, x: Math.round(rr(-3, 3)), z: Math.round(hh * 0.5), c: [hx('#ddd4b8'), hx('#1c1820'), hx('#f6f0dc')] }; }
      d.em = P.up ? 0.05 + 0.09 * hot : 0; d.end = d.T + (P.up ? 2.6 : 0.7); stage(d, -Math.max(-d.x0, hw / 2) - (s.bats ? 60 : 22), Math.max(d.x1, hw / 2) + (s.bats ? 60 : 22), d.z1 + d.up + (s.bats ? 60 : 40), Math.ceil(hw * 0.16) + 8); d.snd = cold ? ['whoosh', 0.25, -4] : ['sizzle', 0.45 + hot * 0.25, -5]; d.snd2 = hot > 0.7 && d.big ? ['whoosh', 0.35, -6] : null; if (d.big) d.onLand = () => { d.B.shake = Math.max(d.B.shake, 5); }; },
    step(d, dt) { const u0 = d.up; fallDown(d, dt); if (d.up < u0) for (const p of d.P) if (d.t < p.t0 && p.hz != null) p.z = p.hz + d.up; bits(d, dt); },
    paint(d) { const t = d.t, F = d.F, P = d.pal, w1 = d.w1, rim = P.rim, up = Math.round(d.up), fr = (t * 14) | 0, hot = d.hot, k = clamp((t - d.T * 0.3) / (d.T * 0.68), 0, 1), cool = clamp(1 - (t - d.T) / 2.2, 0, 1); contact(0, -Math.round(d.hw * 0.05), Math.round(d.hw * 0.5 * Math.min(1, 0.3 + k)), 46);
      if (P.glow && k > 0.1) { const r = Math.round(d.hw * 0.62), a = Math.round(70 * k * cool * (0.8 + 0.2 * Math.sin(t * 9))); for (let j = -2 - (r * 0.14 | 0); j <= 0; j++) for (let i = -r; i <= r; i++) if ((i + j) & 1 && Math.abs(i) < r * (1 - Math.abs(j) * 0.08)) put(i, j, al(P.glow, a)); }
      drawBits(d, false); if (d.up > 0 || t < d.T) { const a = Math.round(d.W * 0.4); if (up > 4) contact(0, 0, Math.max(3, a), 40); }
      drawHeap(d.HP, k, P.up, d.em * (0.25 + 0.75 * cool) * (t < d.T ? 2.4 : 1), t); const sk = d.skull; if (sk && t > sk.t0) { for (const [x, z] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) stamp(SKULL, sk.x + x, sk.z + z, sk.c[1], sk.c[1]); stamp(SKULL, sk.x, sk.z, sk.c[0], sk.c[1], sk.c[2]); }
      for (let i = 0; i < d.n; i++) { const q = t - F[i], x = d.X[i], z = d.Z[i] + up; let c;
        if (q < 0) { c = d.C[i]; if (q > -w1 * 2) c = mix(c, P.warm, q > -w1 ? 0.7 : 0.35); }
        else if (q < w1 * 0.8) c = rim[0]; else if (q < w1 * 1.6) c = rim[1]; else if (q < w1 * 2.5) c = rim[2]; else if (q < w1 * 3.2) c = rim[3];
        else if (q < w1 * 3.2 + d.CH[i]) { const h = hsh(x, z); c = P.char[h * 3 | 0]; if (P.up && h < 0.07 && hsh(i, fr) < 0.5) c = rim[2 + (i & 1)]; } else continue;
        put(x, z, c);
        if (hot > 0.1 && q >= 0 && q < w1 * 2 && hsh(i, fr) < 0.12 + hot * 0.3) { const l = 1 + (hsh(fr, i) * (1.5 + hot * (d.big ? 7 : 4)) | 0); for (let j = 1; j <= l; j++) put(x + (j > 2 && (fr + i) & 1 ? 1 : 0), z + j, j === l ? rim[3] : j > l * 0.5 ? rim[2] : rim[1]); } } // tongues of flame along the edge
      drawBits(d, true); },
    still(d) { d.P = []; d.em = d.pal.up ? 0.08 : 0; d.t = d.T + 0.9 + R(); },
  };

  // ================================================================ PARTS: the joints let go; every part drops, bounces once, rolls and lies there ================================================================
  // of: what it is made of. e: how much it bounces, dust: colours of its dust, chips: bits knocked off at the seams (of its own colours), soil: a mound that grows over the pieces
  const STUFF = {
    stone: { e: 0.22, dust: L(['#a89e90', '#8a8276']), chips: 1 }, clay: { e: 0.12, dust: L(['#b88a68', '#8a5a3a']), chips: 1.2 }, bone: { e: 0.34, dust: L(['#d8d0bc', '#a8a090']), chips: 0.35 },
    armour: { e: 0.42, hollow: 1, dust: L(['#8a8680']), chips: 0.1, soul: 1 }, clock: { e: 0.3, cogs: 5, sparks: 1, steam: 1, dust: L(['#8a8680']), chips: 0.5, metal: L(['#5a4620', '#b08a3a', '#f0d080']) }, machine: { e: 0.3, cogs: 5, sparks: 1, smoke: 1, dust: L(['#8a7a64', '#5a5048']), chips: 0.8, metal: L(['#3a2c18', '#8a6a34', '#c8a25a']) },
    gold: { e: 0.36, cogs: 0, sparks: 0.6, dust: L(['#c8a860']), chips: 0.7, coins: 16 }, lava: { e: 0.14, cool: 1, steam: 1, dust: L(['#5a4a44', '#3a302e']), chips: 0.8 },
    ice: { e: 0.28, glint: 1, dust: L(['#e8f8ff', '#b8dcf0']), chips: 1, wet: 1 }, earth: { e: 0.06, dust: L(['#9a8468', '#6a5440']), chips: 1.6, soil: 1 },
    chest: { e: 0.3, dust: L(['#a08058']), chips: 0.8, coins: 6 }, ironchest: { e: 0.32, dust: L(['#8a8680']), chips: 0.5, coins: 6, sparks: 0.6 }, goldchest: { e: 0.32, dust: L(['#c8a860']), chips: 0.5, coins: 16 },
  };
  // cut without joints (machines, chests, shards of ice): n pieces round points spread over the body, their edges jagged
  function cutUp(d, n) { const st = Math.max(1, d.n / 400 | 0), pick = [R() * d.n | 0], D = new Float32Array(d.n).fill(1e9); while (pick.length < n) { const p = pick[pick.length - 1], x = d.X[p], z = d.Z[p]; let b = 0, bi = 0; for (let i = 0; i < d.n; i += st) { const u = d.X[i] - x, w = d.Z[i] - z, e = u * u + w * w; if (e < D[i]) D[i] = e; const v = D[i] * (0.55 + 0.45 * hsh(i, pick.length)); if (v > b) { b = v; bi = i; } } pick.push(bi); }
    const O = new Int16Array(d.n), w = pick.map(() => rr(0.75, 1.3) ** 2), PX = pick.map((q) => d.X[q]), PZ = pick.map((q) => d.Z[q]); for (let i = 0; i < d.n; i++) { let b = 1e9, bk = 0; const jx = (vn(d.X[i] * 0.45, d.Z[i] * 0.45) - 0.5) * 3; const X1 = d.X[i] + jx, Z1 = d.Z[i] - jx; for (let k = 0; k < n; k++) { const u = X1 - PX[k], v = Z1 - PZ[k], e = (u * u + v * v) * w[k]; if (e < b) { b = e; bk = k; } } O[i] = bk; } return { O, n, role: null }; }
  // by its joints, as js/ragdoll.js cuts it: head, trunk, upper and lower arms (with what the hand holds), thighs and shins
  function cutJoints(d) { let rig = null; try { rig = G.Ragdoll.rig(d.f, 'biped'); } catch (e) { rig = null; } if (!rig || rig.broken || rig.W !== d.fw) return null; const O = new Int16Array(d.n), cnt = new Int32Array(rig.parts.length); for (let i = 0; i < d.n; i++) { const k = rig.own[d.I[i]]; O[i] = k; if (k >= 0) cnt[k]++; }
    let big = 0; cnt.forEach((v, k) => { if (v > cnt[big]) big = k; }); for (let i = 0; i < d.n; i++) if (O[i] < 0 || cnt[O[i]] < 5) O[i] = big; return cnt.filter((v) => v >= 5).length >= 4 ? { O, n: rig.parts.length, role: rig.parts.map((p) => p.role), layer: rig.parts.map((p) => p.layer), ext: rig.ext, cnt } : null; }
  function mkPieces(d, cut) { const L2 = []; let at = null; if (cut.ext) { at = new Map(); for (let i = 0; i < d.n; i++) at.set(d.I[i], i); } const ax = Math.round(d.f.ax), ay = Math.round(d.f.ay);
    const bk = Array.from({ length: cut.n }, () => [[], [], []]); for (let i = 0; i < d.n; i++) { const q = bk[cut.O[i]]; q[0].push(d.X[i]); q[1].push(d.Z[i]); q[2].push(d.C[i]); }
    for (let k = 0; k < cut.n; k++) { const [px, pz, pc] = bk[k]; if (!px.length) continue;
      const E = cut.ext && cut.cnt[k] >= 5 && cut.ext[k]; if (E) for (let q = 0; q < E.length; q += 2) { const i = at.get(E[q + 1]); if (i == null) continue; const x = E[q] % d.fw, y = (E[q] / d.fw) | 0; px.push(d.sx < 0 ? ax - 1 - x : x - ax); pz.push(ay - 1 - y); pc.push(mix((d.C0 || d.C)[i], 0xff000000, 0.12)); } // (what lay hidden behind another part: js/ragdoll.js ext)
      let n = px.length, sx = 0, sz = 0, a = 1e9, b = -1e9, e = 1e9, f = -1e9; for (let i = 0; i < n; i++) { sx += px[i] + 0.5; sz += pz[i] + 0.5; a = Math.min(a, px[i]); b = Math.max(b, px[i]); e = Math.min(e, pz[i]); f = Math.max(f, pz[i]); }
      const w = b - a + 1, h = f - e + 1, T = new Uint32Array(w * h), cx = sx / n, cz = sz / n; let I = 0; for (let i = n - 1; i >= 0; i--) { T[(pz[i] - e) * w + px[i] - a] = pc[i]; I += (px[i] + 0.5 - cx) ** 2 + (pz[i] + 0.5 - cz) ** 2; }
      const hull = [], EX = [], EZ = []; for (let j = 0; j < h; j++) { let l = 0, g = w - 1; while (l < w && !T[j * w + l]) l++; if (l === w) continue; while (!T[j * w + g]) g--; for (const z of [e + j - cz, e + j + 1 - cz]) { EX.push(a + l - cx, a + g + 1 - cx); EZ.push(z, z); } }
      for (let q = 0; q < 16; q++) { const ca = Math.cos(q * Math.PI / 8), sa = Math.sin(q * Math.PI / 8); let m = -1e9, hx1 = 0, hz1 = 0; for (let i = 0; i < EX.length; i++) { const v = EX[i] * ca + EZ[i] * sa; if (v > m + 1e-6) { m = v; hx1 = EX[i]; hz1 = EZ[i]; } } const l = hull[hull.length - 1]; if (!l || Math.hypot(l[0] - hx1, l[1] - hz1) > 0.6) hull.push([hx1, hz1]); }
      const flat = []; hull.forEach((p, i) => { const q = hull[(i + 1) % hull.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); if (l < 1.5) return; const t = -(p[0] * dx + p[1] * dz) / (l * l); if (t > 0.05 && t < 0.95) flat.push(-Math.atan2(dz, dx)); }); // the sides it can come to rest on
      L2.push({ n, T, w, h, ox: cx - a, oz: cz - e, x: cx, z: cz, a: 0, vx: 0, vz: 0, w0: 0, k2: I / n + 0.2, hull, flat, rad: Math.max(...hull.map((p) => Math.hypot(p[0], p[1]))), role: cut.role ? cut.role[k] : 'piece', layer: cut.layer ? cut.layer[k] : k * 0.1, y: 0, y1: 0, b: 0, cx0: cx, cz0: cz }); } return L2; }
  function drop1(d, p, h) { if (p.rest || d.t < p.t0) return; p.vz -= 430 * h; p.x += p.vx * h; p.z += p.vz * h; p.a += p.w0 * h; p.age = (p.age || 0) + h; const c = Math.cos(p.a), s = Math.sin(p.a); let lo = 1e9, lx = 0; for (const q of p.hull) { const z = q[0] * s + q[1] * c; if (z < lo) { lo = z; lx = q[0] * c - q[1] * s; } }
    if (p.z + lo >= 0) return; p.z = -lo; p.gr = 1; if (p.vz < -45 && p.b < 1) { const v = -p.vz; p.vz = v * d.st.e; p.b++; p.vx = p.vx * 0.75 + rr(-10, 10); p.w0 = p.w0 * 0.6 + clamp(lx, -6, 6) * 0.35 + rr(-1.2, 1.2); hit(d, p, v); return; }
    p.vz = 0; const pw = p.w0; p.w0 += lx * 430 / (p.k2 + lx * lx + lo * lo) * h * 0.8; if (pw * p.w0 < 0 || Math.sign(lx) !== p.sl) { p.w0 *= 0.55; } p.sl = Math.sign(lx); p.w0 *= Math.exp(-3 * h); const v = p.w0 * lo; p.vx += (v - p.vx) * Math.min(1, 9 * h); p.w0 += (p.vx / Math.min(-1, lo) - p.w0) * Math.min(1, 3 * h);
    p.gt = (p.gt || 0) + h; if (p.gt > 0.25 && (Math.abs(p.w0) < 0.9 && Math.abs(p.vx) < 5 || p.gt > 1.1)) settle(p); }
  function settle(p) { let b = null; for (const f of p.flat) { let e = f - p.a; e -= Math.round(e / 6.2831853) * 6.2831853; if (b == null || Math.abs(e) < Math.abs(b)) b = e; } p.to = p.a + (b == null ? 0 : b); p.rest = 1; }
  function ease1(p, dt) { if (p.to == null) return; const e = p.to - p.a; p.a += e * Math.min(1, dt * 14); if (Math.abs(e) < 0.02) { p.a = p.to; p.to = null; } const c = Math.cos(p.a), s = Math.sin(p.a); let lo = 1e9; for (const q of p.hull) { const z = q[0] * s + q[1] * c; if (z < lo) lo = z; } p.z = -lo; }
  function hit(d, p, v) { const st = d.st; if (st.soft) return; const n = clamp(p.n / 40, 1, d.big ? 5 : 3) | 0; for (let i = 0; i < n; i++) bit(d, { k: 'puff', t0: d.t, x: p.x + rr(-p.rad, p.rad) * 0.7, z: 1, y: p.y | 0, vx: rr(-16, 16), vz: rr(3, 10), life: rr(0.35, 0.7), cs: [st.dust[R() * st.dust.length | 0]], s: d.big ? 4.5 : 2.8, op: 120, dr: 2 });
    if (st.sparks) for (let i = 0; i < 3; i++) bit(d, { k: 'spark', t0: d.t, x: p.x, z: 2, vx: rr(-50, 50), vz: rr(20, 70), g: 260, life: rr(0.15, 0.35), cs: L(['#ffffff', '#ffe680', '#ffb040']), s: 1 });
    if (p.n > d.n * 0.2 && !d.thud) { d.thud = 1; if (d.big) { d.B.shake = Math.max(d.B.shake, 6); } const S = G.Sfx; if (S) S.play(st.sparks || st.hollow ? 'clank' : st.glint ? 'gem' : 'thud', { vol: d.big ? 0.5 : 0.28, pitch: st.glint ? 6 : st === STUFF.bone ? 9 : 0 }); } }
  KIND.parts = {
    make(d, s, B) { const st = (d.st = STUFF[s.of] || STUFF.stone), cut = (s.cut ? null : cutJoints(d)) || cutUp(d, clamp(Math.round((s.cut || 9) * (d.n > 1600 ? 1.25 : d.n < 250 ? 0.7 : 1)), 4, 26)); if (s.keep) cut.ext = null; d.pc = mkPieces(d, cut); if (s.keep) { let sum = 0; d.pc = d.pc.sort((p, q) => q.n - p.n).filter((p) => { if (sum + p.n > d.n * s.keep) return false; sum += p.n; return true; }); } d.up = Math.max(0, d.up); const pw = d.pw > 1 ? d.pw : 1, kd = d.dir, sq = clamp(Math.sqrt(d.n) / 22, 0.7, 2.6);
      const own = shades(d, 5, 0), mid = (d.x0 + d.x1) / 2;
      if (st.hollow) { const g = new Int16Array(d.W * d.H).fill(-1); for (let i = 0; i < d.n; i++) g[(d.Z[i] - d.z0) * d.W + d.X[i] - d.x0] = cut.O[i]; const Hn = hx('#16121c'), ro = cut.role || [], cn = d.C.slice(); for (let i = 0; i < d.n; i++) { if (ro[cut.O[i]] !== 'torso' && ro[cut.O[i]] !== 'head') continue; const x = d.X[i] - d.x0, z = d.Z[i] - d.z0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Z = z + b; if (X < 0 || Z < 0 || X >= d.W || Z >= d.H) continue; const o = g[Z * d.W + X]; if (o >= 0 && o !== cut.O[i] && (ro[o] === 'head' || ro[o] === 'torso' || ro[o] === 'uarm')) { cn[i] = ro[o] === 'uarm' ? mix(d.C[i], Hn, 0.35) : Hn; break; } } } d.C0 = d.C; d.C = cn; d.pc = mkPieces(d, cut); } // (empty inside: dark where a plate was joined to the next)
      const bone = st === STUFF.bone; d.pc.forEach((p, i) => { const out = p.x > mid ? 1 : -1, r = p.role, hz = (p.z - d.z0) / d.H; p.z += d.up; p.t0 = 0.14 + (r === 'head' ? 0.05 : r === 'uarm' || r === 'farm' ? rr(0, 0.05) : r === 'torso' ? 0.07 : rr(0.02, 0.1)); const sp = bone ? 0.6 : 1;
        if (r === 'torso') { p.vx = kd * rr(3, 10) * sp; p.w0 = -kd * rr(0.3, 1.1); } else if (r === 'head') { p.vx = kd * rr(14, 34) * sp; p.w0 = -Math.sign(p.vx) * rr(1, 4); p.vz = rr(4, 20); } else if (r === 'thigh' || r === 'shin') { p.vx = out * rr(6, 20) * sp; p.w0 = -out * rr(0.8, 2.4); } else { p.vx = (out * rr(8, 30) * (st.glint ? 1.2 : 1) + kd * rr(0, 14)) * sp; p.w0 = rr(-3.5, 3.5); p.vz = rr(0, 26) * hz; }
        if (pw > 1) { const dx = p.x - mid, dz = p.z - d.H * 0.35 - d.up, l = Math.hypot(dx, dz) || 1, v = (36 + 26 * pw) / Math.sqrt(clamp(Math.sqrt(p.n) / 8, 0.7, 3)); p.vx = dx / l * v + kd * 14 * pw; p.vz = Math.max(0, dz / l) * v * 0.6 + rr(50, 95); p.w0 = rr(-8, 8); p.t0 = 0; if (s.keep) { p.vx *= 0.6; p.vz *= 0.8; p.w0 *= 0.45; } }
        p.y1 = Math.round(rr(-1, 1) * clamp(d.W * 0.09, 2, 8) - (p.layer > 3.6 ? 1.5 : 0)); });
      some(d, clamp(d.n / 16, 10, d.cap * 0.45) * st.chips, (i) => bit(d, { k: 'chip', t0: 0.05 + R() * 0.2, x: d.X[i], z: d.Z[i] + d.up, vx: (rr(-34, 34) + kd * 8) * (pw > 1 ? 2 : 1), vz: rr(-6, 46) * (pw > 1 ? 1.8 : 1), g: 400, b: 1, stay: 1, y: Math.round(rr(-5, 4)), cs: [R() < 0.75 ? d.C[i] : own[R() * 5 | 0]], s: d.big && R() < 0.3 ? 2 : 1 }));
      for (let i = 0; i < (d.big ? 9 : 5); i++) bit(d, { k: 'puff', t0: rr(0.02, 0.16), x: rr(d.x0, d.x1) * 0.8, z: rr(0.2, 0.8) * d.H + d.up, vx: rr(-10, 10), vz: rr(-4, 8), life: rr(0.4, 0.8), cs: [st.dust[R() * st.dust.length | 0]], s: d.big ? 5 : 3, op: 110 });
      if (st.cogs) for (let i = 0, n = Math.round(st.cogs * clamp(sq, 0.6, 1.3)); i < n; i++) bit(d, { k: 'cog', t0: 0.12 + R() * 0.12, x: rr(-0.25, 0.25) * d.W, z: rr(0.25, 0.7) * d.H + d.up, vx: rr(-55, 55), vz: rr(20, 95), g: 400, b: 2, stay: 1, y: Math.round(rr(-6, 4)), s: R() < 0.35 && d.n > 700 ? 1 : 0, cs: R() < 0.55 ? st.metal : L(['#24262c', '#6a707c', '#a8aeb8']) });
      if (bone) { const bc = shades(d, 6, 0); for (let i = 0, n = clamp(d.n / 60, 4, 16); i < n; i++) bit(d, { k: 'bone', t0: 0.12 + R() * 0.12, x: rr(-0.3, 0.3) * d.W, z: rr(0.2, 0.7) * d.H + d.up, vx: rr(-26, 26) * sq, vz: rr(0, 50), g: 400, b: 1, stay: 1, y: Math.round(rr(-5, 4)), s: d.big && i % 3 === 0 ? 0 : 1 + (i % 2), cs: [bc[4], bc[1], bc[5]] }); }
      if (st.coins) for (let i = 0; i < st.coins; i++) bit(d, { k: 'chip', t0: 0.1 + R() * 0.15, x: rr(-0.25, 0.25) * d.W, z: rr(0.25, 0.7) * d.H + d.up, vx: rr(-60, 60), vz: rr(20, 95), g: 400, b: 2, stay: 1, y: Math.round(rr(-6, 4)), s: R() < 0.4 ? 2 : 1, cs: [hx(R() < 0.6 ? '#ffd23a' : '#e0a020')] });
      if (st.soul) for (let i = 0; i < 26; i++) bit(d, { k: 'mote', t0: 0.1 + R() * 0.5, x: rr(-3, 3), z: d.H * rr(0.3, 0.8), vx: rr(-6, 6), vz: rr(16, 42), life: rr(0.5, 1), cs: L(['#ffffff', '#bfe8ff', '#7ab0f0', '#40609a']), s: R() < 0.2 ? 2 : 1, sw: 2, tw: 1 });
      if (st.steam || st.smoke) for (let i = 0; i < (d.big ? 12 : 6); i++) bit(d, { k: 'puff', t0: rr(0.1, 1.2), x: rr(-0.3, 0.3) * d.W, z: rr(2, d.H * 0.4), vx: rr(-6, 6), vz: rr(14, 30), life: rr(0.7, 1.3), cs: [hx(st.smoke ? (R() < 0.5 ? '#2c2a2e' : '#46444a') : st.cool ? '#6a5a54' : '#d8dce0')], s: d.big ? 5 : 3.4, op: st.smoke ? 120 : 90 });
      if (st.soil) { const hw = clamp(Math.sqrt(d.n) * 1.45, 14, 70), so = [mix(own[0], 0xff000000, 0.45), mix(own[0], 0xff000000, 0.2), own[0], own[1], own[2], own[3]]; d.HP = heap(hw, clamp(hw * 0.27, 4, 17), so); d.hw = hw; d.HB = d.HP.filter((p) => p.z > 1); d.HF = d.HP.filter((p) => p.z <= 1 + (p.b < 0.3 ? 2 : 0)); some(d, d.cap * 0.4, (i) => bit(d, { k: 'flake', t0: 0.08 + 0.5 * (1 - (d.Z[i] - d.z0) / d.H) * R() + R() * 0.3, x: d.X[i], z: d.Z[i] + d.up, vx: -d.X[i] * 0.4 + rr(-12, 12), vz: rr(-10, 10), g: 330, life: 2, cs: [so[1 + (R() * 5 | 0)]], s: R() < 0.4 ? 2 : 1 })); d.pc.forEach((p) => { p.vx *= 0.5; }); }
      if (st.wet) { d.wet = Math.round(d.W * 0.55 + 4); d.wc = [hx('#8ac0e0'), hx('#c8e8f8')]; }
      if (st.cool) for (const p of d.pc) { p.T2 = st.dry ? p.T.map((c, i) => (c >>> 24 ? mix(toneOf((d.hot ? CHAR : DRY)[2], lum(c) + 0.05 * (i & 1)), c, 0.15) : 0)) : p.T.map((c) => { const r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255; return !(c >>> 24) ? 0 : r > 150 && r > b * 1.5 && r - b > 60 ? mix(c, hx('#3a1a14'), 0.86) : mix(c, hx('#241e1e'), 0.45); }); p.H1 = st.dry ? Float32Array.from(p.T, (c, i) => (i * 7919 % 997) / 997) : p.T.map((c, i) => (i * 7919 % 997) / 997); }
      const m = Math.max(26, d.rad * 1.6) * (pw > 1 ? 1.9 : 1) + (s.keep ? d.H * 0.4 : 0); d.end = 4; d.lone = 0; stage(d, d.x0 - m, d.x1 + m, d.z1 + d.up + (pw > 1 ? 52 : 26), 14 + (d.hw || 0) * 0.16); d.snd = null; d.stain = G.stainOf(d.def); },
    step(d, dt) { d.acc = (d.acc || 0) + dt; while (d.acc > 1 / 120) { d.acc -= 1 / 120; for (const p of d.pc) drop1(d, p, 1 / 120); } let mv = false; for (const p of d.pc) { if (d.t > p.t0) p.y += (p.y1 - p.y) * Math.min(1, dt * 5); ease1(p, dt); if (!p.rest || p.to != null) mv = true; } bits(d, dt);
      if (!mv && !d.done0) { d.done0 = d.t; if (d.stain && d.B.T.bleed && d.st !== STUFF.bone) for (let i = 0; i < (d.big ? 5 : 2); i++) d.B.T.bleed(d.x + rr(-1, 1) * d.rad, d.y + rr(-0.4, 0.4) * d.rad, 0.22, d.stain); }
      if (d.done0) d.end = Math.max(d.done0 + (d.st.cool ? 1.7 : 0.5), d.st.soil ? 1.4 : 0); },
    paint(d) { const t = d.t, st = d.st, J = t < 0.14 && d.pw <= 1 ? ((t * 40 | 0) % 2 ? 1 : 0) : 0, cool = st.cool ? clamp((t - 0.55) / 1.7, 0, 1) : 0; if (d.wet) { const k = clamp((t - 0.3) / 0.8, 0, 1), rx = Math.round(d.wet * ease(k)), ry = Math.max(1, rx * 0.3); if (k > 0) for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -rx; i <= rx; i++) { const q = (i / rx) ** 2 + (j / ry) ** 2 + (vn(i * 0.3 + 9, j * 0.5) - 0.5) * 0.7; if (q < 0.9) put(i, j - 1, al(d.wc[q < 0.35 && hsh(i, j) < 0.08 ? 1 : 0], q > 0.7 ? 50 : 88)); } }
      if (!d.pcS || t < 3) d.pcS = d.pc.slice().sort((a, b) => b.y - a.y || a.layer - b.layer);
      for (const p of d.pc) if (p.z < p.rad * 1.6 + 4) contact(Math.round(p.x), Math.round(p.y) - 1, Math.max(2, Math.round(ext(p) + 1)), 52, d.s.keep ? 0.1 : 0.3);
      drawBits(d, false); if (d.HP) { const k = clamp((t - 0.18) / 0.75, 0, 1); d.hk = k; drawHeap(d.HB, k, null, 0, t); }
      for (const p of d.pcS) piece(d, p, J, cool, t);
      if (d.HP) drawHeap(d.HF, d.hk, null, 0, t);
      if (st.glint) for (let i = 0; i < 5; i++) { const q = d.pc[(i * 7 + (t * 5 | 0)) % d.pc.length]; if (hsh(i, t * 9 | 0) < 0.4) { const x = Math.round(q.x), z = Math.round(q.z + q.y); put(x, z, 0xffffffff); if (hsh(i, t * 9 | 0) < 0.15) { put(x + 1, z, 0xffffffff); put(x - 1, z, 0xffffffff); put(x, z + 1, 0xffffffff); put(x, z - 1, 0xffffffff); } } }
      drawBits(d, true); },
    still(d) { d.P = d.P.filter((p) => p.rest); d.t = 1e3; },
  };
  const ext = (p) => { const c = Math.cos(p.a), s = Math.sin(p.a); let m = 0; for (const q of p.hull) m = Math.max(m, Math.abs(q[0] * c - q[1] * s)); return m; };
  // one part, turned: every pixel of the field asks which of its own pixels lies there (so it stays crisp)
  function piece(d, p, J, cool, t) { const y = Math.round(p.y), lie = p.rest && p.to == null && !(cool > 0 && cool < 1); if (lie && p.kept && p.ky === y && p.kc === cool) { const K = p.kept; for (let i = 0; i < K.length; i += 3) put(K[i], K[i + 1], K[i + 2]); return; } // (lying still: as it was drawn last)
    const keep = lie ? [] : null, c = Math.cos(p.a), s = Math.sin(p.a), w = p.w, h = p.h, X0 = Math.round(p.x), Z0 = Math.floor(p.z), fx = p.x - X0, fz = p.z - Z0, T2 = p.T2, gc = d.gc, sj = p.t0 > d.t ? J * (p.layer * 7 & 1 ? 1 : -1) : 0, low = p.gr;
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const q of p.hull) { const x = q[0] * c - q[1] * s, z = q[0] * s + q[1] * c; if (x < a0) a0 = x; if (x > a1) a1 = x; if (z < b0) b0 = z; if (z > b1) b1 = z; }
    const i0 = Math.floor(a0 + fx) - 1, i1 = Math.ceil(a1 + fx) + 1, j1 = Math.ceil(b1 + fz) + 1;
    for (let j = Math.floor(b0 + fz) - 1; j <= j1; j++) { const ez = j + 0.5 - fz, zz = Z0 + j; let u = (i0 + 0.5 - fx) * c + ez * s + p.ox - c, v = -(i0 + 0.5 - fx) * s + ez * c + p.oz + s; for (let i = i0; i <= i1; i++) { u += c; v -= s; if (u < 0 || v < 0 || u >= w || v >= h) continue; const k0 = (v | 0) * w + (u | 0); let q = p.T[k0]; if (!(q >>> 24)) continue;
      if (cool > 0 && T2) { const hh = p.H1[k0], k = clamp(cool * 1.6 - hh * 0.6, 0, 1); q = mix(q, T2[k0], hh < 0.05 ? k * 0.55 : k); }
      if (low && zz < 2) { const g = hsh(X0 + i, zz * 5 + y); if (zz <= 0) { if (g < 0.42) { if (g < 0.2) { const e = al(gc[g * 15 | 0], 200); put(X0 + i, zz + y, e); if (keep) keep.push(X0 + i, zz + y, e); } continue; } q = mix(q, 0xff000000, 0.25); } else if (g < 0.14) q = gc[g * 21 | 0]; } // (its lowest edge sunk a little into the ground)
      put(X0 + i + sj, zz + y, q); if (keep) keep.push(X0 + i + sj, zz + y, q); } }
    if (keep) { p.kept = keep; p.ky = y; p.kc = cool; } }

  // ================================================================ FLAME: a fire that burns down ================================================================
  KIND.flame = {
    make(d) { d.T = pace(d, 1.25, 1.9); d.g0 = grid(d, d.C); const hw = clamp(Math.sqrt(d.n) * 0.9, 12, 40); d.hw = hw; d.HP = heap(hw, clamp(hw * 0.24, 3, 9), PAL.fire.heap); d.em = 0.2; d.hot = 1;
      for (let i = 0; i < d.cap * 0.6; i++) { const t0 = R() * R() * d.T * 1.05, k = 1 - t0 / d.T; bit(d, { k: 'ember', t0, x: rr(d.x0, d.x1) * 0.7, z: rr(0, d.H * k * 0.8) + d.up, vx: rr(-14, 14), vz: rr(24, 80), life: rr(0.35, 0.9), cs: FIRE, s: R() < 0.25 ? 2 : 1, sw: rr(0.5, 2.5), tw: 1 }); }
      for (let i = 0; i < 8; i++) bit(d, { k: 'puff', t0: rr(0.4, d.T + 0.5), x: rr(-4, 4), z: rr(4, d.H * 0.4), vx: rr(-5, 5), vz: rr(16, 30), life: rr(0.7, 1.2), cs: [hx('#2c2626')], s: 3.5, op: 100, back: 1 });
      d.end = d.T + 2.8; stage(d, d.x0 - 20, d.x1 + 20, d.H * 1.25 + d.up + 44, Math.ceil(hw * 0.16) + 8); d.snd = ['sizzle', 0.6, -6]; },
    step(d, dt) { fallDown(d, dt * 0.4); bits(d, dt); },
    paint(d) { const t = d.t, q = clamp(t / d.T, 0, 1), fl = 1 + (Math.sin(t * 31) * 0.5 + Math.sin(t * 47 + 1) * 0.5) * 0.1 * (1 - q * 0.5), s = q < 0.12 ? 1 + q * 1.3 : 1.156 * Math.pow(1 - (q - 0.12) / 0.88, 0.85) * fl, sx = q < 0.12 ? 1 : 1 - 0.45 * Math.pow((q - 0.12) / 0.88, 1.3), k = clamp((t - d.T * 0.35) / (d.T * 0.6), 0, 1), cool = clamp(1 - (t - d.T) / 2.4, 0, 1), up = Math.round(d.up), H1 = Math.max(0, Math.round(d.H * s)), red = hx('#8a1c08'), or = hx('#ff6a14');
      contact(0, -1, Math.round(d.hw * 0.5 * Math.min(1, 0.3 + k)), 46); { const r = Math.round(d.hw * 0.75), a = Math.round(95 * cool * (0.8 + 0.2 * Math.sin(t * 13))); for (let j = -4; j <= 1; j++) for (let i = -r; i <= r; i++) if ((i + j) & 1 && Math.abs(i) < r * (1 - Math.abs(j + 1) * 0.12)) put(i, j, al(PAL.fire.glow, a)); }
      drawBits(d, false); drawHeap(d.HP, k, FIRE, d.em * (0.2 + 0.8 * cool) * (1 + (1 - q) * 2), t);
      if (q < 1) for (let z = 0; z < H1; z++) { const v = Math.min(d.H - 1, z / s | 0), hq = z / H1, wv = Math.sin(z * 0.4 - t * 17) * (0.6 + 2.2 * q) * hq, x0 = Math.floor(d.x0 * sx + wv), x1 = Math.ceil(d.x1 * sx + wv); for (let x = x0; x <= x1; x++) { const u = Math.floor((x - wv + 0.5) / sx) - d.x0; if (u < 0 || u >= d.W) continue; let c = d.g0[v * d.W + u]; if (!(c >>> 24)) continue; if (hsh(x + (t * 15 | 0) * 3, z) < q * 0.55 * (0.4 + hq)) continue; if (q > 0.25) c = mix(c, hq > 0.6 ? red : or, Math.min(0.7, (q - 0.25) * (0.5 + hq))); put(x, z + up + (d.z0 < 0 ? d.z0 : 0), c); } }
      drawBits(d, true); },
    still(d) { d.P = []; d.em = 0.11; d.t = d.T + 1.2 + R(); },
  };

  // ================================================================ POOL: it loses its shape and runs out into a puddle ================================================================
  KIND.pool = {
    make(d, s) { const oz = s.of === 'ooze'; d.oz = oz; d.T = pace(d, oz ? 1.1 : 0.62, oz ? 1.8 : 0.95); d.g0 = grid(d, d.C); d.c5 = shades(d, 5, oz ? 0 : 20); const rx = Math.round(clamp(Math.sqrt(d.n) * (oz ? 0.72 : 0.8), 8, 48)); d.rx = rx; d.sd = R() * 90 | 0; { const jm = Math.ceil(rx * 0.36) + 1, im = rx + 2, w = im * 2 + 1; d.NE = new Float32Array(w * (jm * 2 + 1)); d.nj = jm; d.ni = im; for (let j = -jm; j <= jm; j++) for (let i = -im; i <= im; i++) { const a = Math.atan2(j * 2.7, i); d.NE[(j + jm) * w + i + im] = (vn(Math.cos(a) * 2.2 + d.sd, Math.sin(a) * 2.2 + 7) - 0.5) * 0.32; } }
      const dp = (n, a, b) => { for (let i = 0; i < n; i++) { const j = R() * d.n | 0; bit(d, { k: 'chip', t0: rr(a, b), x: d.X[j] * 0.8, z: (d.Z[j] - d.z0) * 0.5 + d.up, vx: rr(-70, 70) * (oz ? 0.5 : 1) * (d.pw > 1 ? 1.7 : 1), vz: rr(20, 90) * (oz ? 0.6 : 1) * (d.pw > 1 ? 1.5 : 1), g: 380, stay: 1, y: Math.round(rr(-rx * 0.3, rx * 0.2)), cs: [d.c5[1 + (R() * 4 | 0)]], s: R() < 0.25 ? 2 : 1 }); } };
      dp(d.cap * 0.2, 0.02, d.T * 0.5); dp(d.cap * 0.3, d.T * 0.7, d.T * 1.05); d.end = d.T + (oz ? 1.6 : 1.5); stage(d, -Math.max(-d.x0, rx) - 34, Math.max(d.x1, rx) + 34, d.H * 1.1 + d.up + 26, rx * 0.4 + 10); d.snd = ['splat', oz ? 0.35 : 0.3, oz ? -5 : 7]; },
    step(d, dt) { if (d.t > 0.12) fallDown(d, dt); bits(d, dt); },
    paint(d) { const t = d.t, q = clamp((t - 0.1) / (d.T - 0.1), 0, 1), oz = d.oz, s = oz ? 1 - 0.95 * ease(q) : 1.02 - 0.97 * Math.pow(q, 1.9), wb = Math.sin(clamp(t / 0.12, 0, 1) * 3.14) * 1.2, kp = clamp((t - d.T * (oz ? 0.15 : 0.35)) / (d.T * 0.85), 0, 1), rx = d.rx * (1 - Math.pow(1 - kp, 2.2)), ry = rx * 0.36, c5 = d.c5, up = Math.round(d.up), rp = clamp((t - d.T) / 1.3, 0, 1), zb = Math.min(0, d.z0), ya = -Math.round(d.rx * 0.06) + Math.round(zb * 0.6), li = oz ? mix(c5[2], 0xffffffff, 0.32) : c5[4];
      if (rx > 1.5) for (let j = -Math.min(d.nj, Math.ceil(ry) + 1); j <= Math.min(d.nj, ry + 1); j++) for (let i = -Math.min(d.ni, Math.ceil(rx) + 2); i <= Math.min(d.ni, rx + 2); i++) { const e = Math.sqrt((i / rx) * (i / rx) + (j / ry) * (j / ry)) + d.NE[(j + d.nj) * (d.ni * 2 + 1) + i + d.ni]; if (e > 1) continue; let c, A; const w = rp < 1 && e < 0.77 ? Math.sin(e * 13 - t * 9) * (1 - rp) : 0;
        if (e > 0.9) { if (hsh(i, j) < 0.3) continue; c = c5[1]; A = oz ? 170 : 110; } else if (e > 0.76) { c = c5[1]; A = oz ? 235 : 165; } else { c = j < -ry * 0.25 ? c5[2] : c5[oz ? 2 : 3]; A = oz ? 245 : 185; if (w > 0.6) { c = li; A = 210; } else if (j > ry * 0.15 && hsh(i >> 1, j + d.sd) < 0.12 && e < 0.7) { c = li; A = 225; } } // (light lies along its far side)
        put(i, j + ya, al(c, A)); }
      if (oz && t > d.T * 0.6) for (let i = 0; i < 5; i++) { const b = (t * 0.9 + hsh(i, d.sd)) % 1, bx = Math.round((hsh(i, 3) - 0.5) * rx * 1.2), by = Math.round((hsh(i, 5) - 0.5) * ry) + ya, r = b < 0.75 ? 1 : 0; if (rp < 0.95 && r) { put(bx, by + 1, li); put(bx - 1, by, c5[3]); put(bx + 1, by, c5[3]); put(bx, by, c5[2]); } }
      drawBits(d, false); const H1 = Math.round(d.H * s);
      if (q < 1) for (let z = 0; z < H1; z++) { const v = Math.min(d.H - 1, z / s | 0), hq = z / H1, wd = 1 + (rx / Math.max(4, d.W / 2) - 0.25) * q * Math.pow(1 - hq, 1.6) * 0.95 + (1 - hq) * q * 0.25, wv = Math.sin(z * 0.5 + t * 15) * (wb + 2.4 * q * (0.3 + hq)), x0 = Math.floor(d.x0 * wd + wv), x1 = Math.ceil((d.x1 + 1) * wd + wv); for (let x = x0; x <= x1; x++) { const u = Math.floor((x + 0.5 - wv) / wd) - d.x0; if (u < 0 || u >= d.W) continue; const c = d.g0[v * d.W + u]; if (c >>> 24) put(x, z + up + zb, q > 0.55 && !oz ? al(c, Math.round(255 - (q - 0.55) * 260)) : c); } }
      drawBits(d, true); },
    still(d) { d.P = d.P.filter((p) => p.rest); for (const p of d.P) p.cs = [al(p.cs[0], 170)]; d.t = 1e3; },
  };

  // ================================================================ WIND: it unwinds; a ring of dust and leaves settles where it stood ================================================================
  KIND.wind = {
    make(d, s, B) { d.T = pace(d, 1.15, 1.6); d.up = Math.max(0, d.up); const sn = B.T.snowy, lf = sn ? L(['#e8f0f8', '#c8d8e8', '#ffffff']) : L(['#5a7a34', '#8a7a34', '#a05a28', '#6a8a3a', '#7a4a24']), gc = d.gc; d.ring = []; const rx = clamp(d.W * 0.62, 12, 40); d.rx = rx;
      for (let i = 0; i < clamp(d.n / 7, 60, 130); i++) d.ring.push({ a: R() * 6.283, r: rr(0.62, 1.12), h: R() * R() * 22, c: i % 3 === 0 ? lf[R() * lf.length | 0] : R() < 0.3 ? mix(gc[1], 0xff000000, 0.25) : mix(gc[R() * 3 | 0], hx('#efe2c4'), rr(0.35, 0.7)), leaf: i % 3 === 0, v: rr(0.8, 1.25) });
      for (let i = 0; i < 16; i++) { const sg = R() < 0.5 ? -1 : 1; bit(d, { k: 'streak', t0: rr(0.15, d.T * 0.8), x: rr(-8, 8), z: rr(2, d.H) + d.up, vx: sg * rr(60, 120), vz: rr(0, 16), dr: 2.2, life: rr(0.3, 0.55), cs: [hx(R() < 0.5 ? '#ffffff' : '#c8dcec')], s: 3 + (R() * 5 | 0) }); }
      d.end = d.T + 0.7; stage(d, Math.min(d.x0, -rx) - 34, Math.max(d.x1, rx) + 34, d.z1 + d.up + 36, rx * 0.42 + 10); d.snd = ['whoosh', 0.4, 5]; },
    step(d, dt) { bits(d, dt); },
    paint(d) { const t = d.t, q = clamp(t / d.T, 0, 1), e = ease(q), sp = 1 - Math.pow(1 - clamp(t / (d.T + 0.5), 0, 1), 2.4), rx = d.rx, up = Math.round(d.up * (1 - e * 0.4)); const ringD = (fr) => { for (const p of d.ring) { const a = p.a + sp * 9 * p.v, y = Math.sin(a); if (y < 0 !== fr && sp < 0.98) continue; if (sp >= 0.98 && fr) continue; const r = rx * p.r * (0.35 + 0.65 * sp), x = Math.round(Math.cos(a) * r), z = Math.round(y * r * 0.36 + p.h * Math.sin(Math.min(1, sp * 1.02) * 3.14) * (0.6 + 0.4 * Math.sin(a * 3))); const A = Math.round(255 * clamp(t * 4, 0, 1) * (p.leaf ? 1 : 0.8)); put(x, z, al(p.c, A)); if (p.leaf) put(x + 1, z, al(mix(p.c, 0xff000000, 0.25), A)); else if (sp < 0.8 && p.v > 1) put(x + 1, z, al(p.c, A >> 1)); } };
      { const gl = mix(d.gc[2], hx('#efe2c4'), 0.5), gd = mix(d.gc[1], 0xff000000, 0.45); for (let j = -Math.ceil(rx * 0.42); j <= rx * 0.42; j++) for (let i = -rx - 2; i <= rx + 2; i++) { const e2 = Math.hypot(i, j / 0.36) / (rx * (0.35 + 0.65 * sp)); if (e2 < 0.78 || e2 > 1.14) continue; const h = hsh(i, j), A = clamp(t * 3, 0, 1); if (e2 > 0.98 ? h < 0.5 : h < 0.2) put(i, j, al(gd, Math.round(120 * A))); else if (e2 < 1.04 && h > 0.45) put(i, j, al(gl, Math.round(190 * A))); } } // (the ring it has swept)
      drawBits(d, false); ringD(false);
      if (q < 1) for (let i = 0; i < d.n; i++) { const x = d.X[i], z = d.Z[i], hz = (z - d.z0) / d.H, k = clamp(e * 1.45 - (1 - hz) * 0.4, 0, 1), h = hsh(x, z >> 1); if (h < k * 1.05) continue; const w = Math.sin(t * 12 + z * 0.33) * 11 * k, X = Math.round(x * (1 + 1.5 * k) + w), Z = z + up + Math.round(10 * k * hz), c = k > 0.05 ? al(d.C[i], Math.round((d.C[i] >>> 24) * (1 - k * 0.45))) : d.C[i], n = 1 + (k * 5 * h | 0); for (let j = 0; j < n; j++) put(X + j, Z, c); }
      ringD(true); drawBits(d, true); },
    still(d) { d.P = []; d.t = d.T + 10; },
  };

  // ================================================================ SMOKE: ghosts stream upward and are gone ================================================================
  KIND.smoke = {
    make(d, s) { d.T = pace(d, 1.0, 1.5); d.F = field(d, true, 0.45, 7); d.c = hx(s.c || '#c8d0e0'); const wh = hx('#ffffff'); d.C2 = d.C.map((c) => mix(c, lum(c) > 0.5 ? wh : d.c, 0.6)); d.ph = R() * 6; d.dv = rr(-1, 1) * 12;
      some(d, d.cap * 0.25, (i) => bit(d, { k: 'mote', t0: d.F[i] * d.T * 0.6 + 0.1, x: d.X[i], z: d.Z[i] + d.up, vx: rr(-7, 7), vz: rr(20, 60), life: rr(0.5, 1), cs: [wh, mix(d.c, wh, 0.4), d.c, mix(d.c, 0xff201820, 0.4)], s: 1, sw: rr(1, 3), tw: 1 }));
      d.end = d.T + 0.75; stage(d, d.x0 - 26, d.x1 + 26, d.z1 + d.up + 72, 8); d.snd = ['whoosh', 0.28, 3]; },
    step(d, dt) { bits(d, dt); },
    paint(d) { const t = d.t, up = Math.round(d.up), b = d.pw > 1 ? 1.5 : 1; drawBits(d, false); for (let i = 0; i < d.n; i++) { const t0 = 0.06 + d.F[i] * d.T * 0.62, a = t - t0, x = d.X[i], z = d.Z[i]; if (a <= 0) { const w = Math.round(Math.sin(z * 0.28 + t * 11) * clamp(t * 4, 0, 1.4)); put(x + w, z + up, t > 0.04 ? mix(d.C[i], d.C2[i], Math.min(1, t * 5)) : d.C[i]); continue; }
        const l = 0.72, q = a / l; if (q >= 1) continue; const h = hsh(x >> 1, z); if (h < q * 0.85 - 0.12) continue; const zz = z + up + (10 * a + 70 * a * a) * b, xx = x * (1 - 0.35 * q) + Math.sin(zz * 0.11 + t * 4 + d.ph) * 9 * q + Math.sin(zz * 0.27 - t * 6) * 3 * q + d.dv * a * b; put(Math.round(xx), Math.round(zz), al(d.C2[i], Math.round((d.C2[i] >>> 24) * (1 - q) * 0.92))); }
      drawBits(d, true); },
    still: null,
  };

  // ================================================================ WITHER: a plant dries out. Its head nods and hangs, its leaves sag, its stem gives; the colour runs out of it from the tips inwards ================================================================
  // It never turns into anything else: what lies there in the end is the same plant, limp, brown and a good deal smaller, so that a whole bed of them dying
  // together leaves the field clear. It lets go of a few dead leaves (fewer when many die at once); all but one or two of them are gone when they touch the ground
  const crowdOf = (d) => (d.load > 6 ? 0.34 : d.load > 2 ? 0.6 : 1) * (G.LOW ? 0.6 : 1), INK = hx('#1c130c');
  // green goes olive, olive goes straw, straw goes a dull brown (each dark to light); a plant that burns goes to char
  const DRY = [['#26280f', '#474a1e', '#6c6c2c', '#94903f', '#c0b868'], ['#33260f', '#63501f', '#927a36', '#b89f55', '#dac98a'], ['#281b11', '#4d3724', '#775838', '#9c7a50', '#c4a679']].map(L), CHAR = [['#24200f', '#4a3a1a', '#705224', '#8c6c34', '#b09458'], ['#1c1410', '#38281c', '#54402c', '#6e573e', '#8c7456'], ['#0e0b0a', '#1e1814', '#302722', '#463a33', '#64564c']].map(L);
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const toneOf = (P, l) => { const v = clamp(l, 0, 0.999) * 4, i = v | 0; return mix(P[i], P[i + 1], v - i); };
  // the colours of n pixels as they dry: A the four stages of each, O when it goes (0 the tips of leaves and petals, 1 the root), E the outline round them, V how far it lies from the root
  function drain(n, X, Z, C, hot, tint) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < n; i++) { if (X[i] < x0) x0 = X[i]; if (X[i] > x1) x1 = X[i]; if (Z[i] < z0) z0 = Z[i]; if (Z[i] > z1) z1 = Z[i]; } const W = x1 - x0 + 3, H = z1 - z0 + 3, at = new Int32Array(W * H).fill(-1), P = hot ? CHAR : DRY;
    for (let i = 0; i < n; i++) at[(Z[i] - z0 + 1) * W + X[i] - x0 + 1] = i; const O = new Float32Array(n), E = new Uint8Array(n), D = new Int32Array(n).fill(-1), Q = new Int32Array(n), N = [1, -1, W, -W], cell = (i) => (Z[i] - z0 + 1) * W + X[i] - x0 + 1; let a = 0, b = 0; for (let i = n - 1; i >= 0 && Z[i] < z0 + 3; i--) { D[i] = 0; Q[b++] = i; }
    while (a < b) { const i = Q[a++], c = cell(i); for (const k of N) { const j = at[c + k]; if (j >= 0 && D[j] < 0) { D[j] = D[i] + 1; Q[b++] = j; } } } const far = Math.max(1, b ? D[Q[b - 1]] : 1), s1 = R() * 90 | 0;
    const ls = []; for (let i = 0; i < n; i += Math.max(1, n / 220 | 0)) { const l = lum(C[i]); if (l > 0.12) ls.push(l); } ls.sort((p, q) => p - q); const lo = ls.length ? ls[ls.length * 0.06 | 0] : 0, hi = ls.length ? ls[ls.length * 0.94 | 0] : 1, A = [C, new Uint32Array(n), new Uint32Array(n), new Uint32Array(n)];
    for (let i = 0; i < n; i++) { const c = C[i], q = cell(i), l = lum(c), r = c & 255, g = (c >>> 8) & 255, bl = (c >>> 16) & 255; let ed = 0; for (const k of N) if (at[q + k] < 0) ed++; if (ed && l < 0.2) E[i] = 1; let near = 3; for (let k = 1; k < 3 && near === 3; k++) if (at[q + k] < 0 || at[q - k] < 0 || at[q + k * W] < 0 && q + k * W < at.length || at[q - k * W] < 0) near = k;
      O[i] = clamp((1 - (D[i] < 0 ? far : D[i]) / far) * 0.72 + near * 0.05 + vn(X[i] / 4 + s1, Z[i] / 4) * 0.22 - 0.06, 0, 1); if (l < 0.1) { for (let k = 1; k < 4; k++) A[k][i] = mix(c, INK, k / 3); continue; }
      const t = 0.62 * clamp((l - lo) / (hi - lo + 0.02), 0, 1) + 0.38 * l, gr = g >= r && g >= bl ? 0.45 : 1; for (let k = 1; k < 4; k++) { const p = toneOf(P[k - 1], t + 0.04); A[k][i] = mix(p, c, [0, 0.42, 0.3, 0.17][k] * gr * (hot && k > 1 ? 0.4 : 1)); if (tint && k < 3) A[k][i] = mix(A[k][i], tint[0], 0.3 / k); } }
    return { A, O, E }; }
  // which stage pixel i shows when the whole plant is q (0..1) dry: one gives way to the next in the pattern of the dither
  const stageOf = (K, i, q, x, z) => Math.min(3, (clamp(q * 1.9 - K.O[i] * 0.9, 0, 1) * 3 + BAY[(x & 3) + (z & 3) * 4]) | 0);
  const shed = (d, s, a, b) => { const lv = [d.K.A[1], d.K.A[2], d.K.A[2], d.K.A[3]], n = Math.max(1, Math.round(clamp(Math.sqrt(d.n) / 5.5, 3, 9) * crowdOf(d) * (d.pw > 1 ? 1.4 : 1))), keep = d.load > 4 ? 0 : d.big ? 2 : 1; let q = 0;
    some(d, n * 1.6, (i) => { const pt = s.petal && q % 2 === 0, z = d.Z[i] - d.z0; if (z < d.H * 0.25 || q >= n || lum(d.C[i]) < 0.15) return; q++; bit(d, { k: 'leaf', t0: rr(a, b), x: d.X[i], z: z + d.up, vx: rr(-9, 9), vz: rr(-2, 10), g: 90, dr: 1, stay: q <= keep, life: 1.3, fade: 1, y: Math.round(rr(-2, 2)), cs: [pt ? mix(hx(s.petal), lv[2][i], 0.45) : lv[R() * 4 | 0][i]], s: 1, sw: rr(1.5, 3.5), sf: rr(3, 5) }); }); };
  // the limp picture is laid down without its outline; every step draws it a fresh one, round the whole and where one part hangs before another (so it stays as crisp as the unit was)
  let TAG = new Uint8Array(0); const tags = () => { const n = SW * SH; if (TAG.length < n) TAG = new Uint8Array(n + 4096); TAG.fill(0, 0, n); };
  function lay(x, z, c, tag) { const X = x + OX, Y = OY - 1 - z; if (X < 1 || Y < 1 || X >= SW - 1 || Y >= SH - 1) return; const i = Y * SW + X; BUF[i] = c; TAG[i] = tag; }
  function outline(x0, x1, z0, z1, gap) { const X0 = clamp(x0 + OX - 1, 1, SW - 2), X1 = clamp(x1 + OX + 1, 1, SW - 2), Y0 = clamp(OY - 2 - z1, 1, SH - 2), Y1 = clamp(OY - z0, 1, SH - 2);
    for (let y = Y0; y <= Y1; y++) for (let i = y * SW + X0, e = y * SW + X1; i <= e; i++) if (TAG[i] && !(TAG[i - 1] | TAG[i + 1] | TAG[i - SW] | TAG[i + SW])) { TAG[i] = 0; BUF[i] = 0; } // (a crumb torn off a thin limb)
    for (let y = Y0; y <= Y1; y++) for (let i = y * SW + X0, e = y * SW + X1; i <= e; i++) { const t = TAG[i], l = TAG[i - 1], r = TAG[i + 1], u = TAG[i - SW], w = TAG[i + SW]; if (!t) { if (!(l | r | u | w)) continue; if (l && r) { BUF[i] = BUF[i - 1]; continue; } if (u && w) { BUF[i] = BUF[i - SW]; continue; } BUF[i] = INK; }
      else if (gap && ((l && t - l > gap) || (r && t - r > gap) || (u && t - u > gap) || (w && t - w > gap))) BUF[i] = mix(BUF[i], INK, 0.7); } }
  const PL = { lean: 1.05, nod: 1.95, at: 0.5, neck: 0.24, len: 0.62, wid: 0.58, head: 0.72, sag: 0.3, root: 0.16, lift: 1, flat: 0.92, b0: 0.24, b1: 0.6 }; // how it hangs in the end: the lean of its stem, how far the head nods over (radians), from what height, how short the bend; what is left of its length, of the breadth of its stem and of its head; how far the leaves sag; how high up it bends from the ground, how far its other side is lifted by that; how flat it is pressed; when its stem gives
  KIND.wither = {
    make(d, s) { d.T = pace(d, 1, 1.5); d.K = drain(d.n, d.X, d.Z, d.C, d.hot, d.tint); d.w = Object.assign({}, PL, s.w); { const k = clamp((d.H - 12) / 20, 0.45, 1); for (const q of ['len', 'wid', 'head']) d.w[q] = 1 - (1 - d.w[q]) * k; } /* (the little ones shrink less: they must still be known for what they were) */ d.rw = new Float32Array(d.H + 1); for (let i = 0; i < d.n; i++) if (!d.K.E[i]) d.rw[d.Z[i] - d.z0] += 0.22; if (s.tree) wood(d); shed(d, s, 0.1, d.T * 0.85); const pop = s.spores && d.pw > 1; if (pop) { d.T *= 0.75; puffOf(d); } if (d.hot) embers(d); d.end = d.T + (pop ? 0.8 : 0.55); const m = d.H * 0.8 + 8; stage(d, d.x0 - m, d.x1 + m, d.H * 1.05 + d.up + (pop ? 30 : 14), 14); d.snd = pop ? ['puff', 0.5, 2] : ['leaves', 0.5, -3]; d.bn = d.dir || 1; d.wv = R() * 9; },
    step(d, dt) { fallDown(d, dt); bits(d, dt); },
    paint(d) { const t = d.t, w = d.w, K = d.K, q = clamp(t / d.T, 0, 1), dry = clamp(t / (d.T * 1.08), 0, 1), a = ease(clamp(q / 0.55, 0, 1)), b0 = clamp((q - w.b0) / w.b1, 0, 1), b = b0 < 1 ? Math.pow(b0, 1.9) : 1 + Math.sin(clamp((q - w.b0 - w.b1) / 0.16, 0, 1) * 3.14) * 0.05, sh = ease(clamp((t / d.T - 0.35) / 0.9, 0, 1)), sg = d.bn, up = Math.round(d.up), zb = d.z0 < 0 ? d.z0 : 0;
      const N = d.H + 1, SX = new Float32Array(N), SZ = new Float32Array(N), CA = new Float32Array(N), SA = new Float32Array(N), len = 1 - 0.12 * b - (0.88 - w.len) * sh, hw = d.W / 2, cx = (d.x0 + d.x1) / 2 * 0.3; let x = 0, z = 0;
      for (let i = 0; i < N; i++) { const s = i / d.H, th = w.lean * b * Math.min(1, s / w.root) + w.nod * (0.66 * a + 0.34 * b) * ease(clamp((s - w.at) / w.neck, 0, 1)); SX[i] = x; SZ[i] = z; CA[i] = Math.cos(th); SA[i] = Math.sin(th); x += Math.sin(th) * len; z += Math.cos(th) * len; }
      const live = a < 0.015, sub = live ? 1 : 2, fl = 3 * b; let lo = 1e9, hi = -1e9, tp = 0; if (!live) tags();
      for (let i = d.n - 1; i >= 0; i--) { const v = d.Z[i] - d.z0; let c = K.A[stageOf(K, i, dry, d.X[i], d.Z[i])][i]; if (d.gn) { const g = d.gn[i]; if (g < 2 ? g < dry : live || dry < 0.5) { if (g < 2) continue; } else if (g > 2) c = mix(c, INK, 0.5); } if (live) { put(d.X[i], d.Z[i] + up, c); continue; } if (K.E[i]) continue; const s = v / d.H, tag = 1 + (s * 200 | 0), hd = clamp((s - w.at) / w.neck, 0, 1), cl = Math.max(1 - (1 - w.wid) * sh * (1 - hd) - (1 - w.head) * (0.5 * a + 0.5 * sh) * hd, Math.min(1, 1 / d.rw[v]));
        for (let p = 0; p < sub; p++) for (let r = 0; r < sub; r++) { const ox = (d.X[i] + 0.25 + p * 0.5 - cx) * sg * cl, ob = r * 0.5 * len, far = Math.max(0, Math.abs(ox) / hw - 0.3); let X = SX[v] + ox * CA[v] + ob * SA[v], Z = SZ[v] - ox * SA[v] * (ox < 0 ? w.lift : 1) + ob * CA[v] - w.sag * far * far * hw * (0.5 * a + 0.5 * b) * 2.2; Z *= 1 - (1 - w.flat) * (0.5 * b + 0.5 * sh); if (fl > 0 && Z < fl) { const k = fl * Math.exp((Z - fl) / fl / 1.6); X += (k - Z) * 0.25; Z = k; }
          const XX = Math.floor(X * sg + cx), ZZ = Math.floor(Z) + up + zb; if (XX < lo) lo = XX; if (XX > hi) hi = XX; if (ZZ > tp) tp = ZZ; lay(XX, ZZ, c, tag); } }
      if (!live) outline(lo, hi, up + zb, tp, 60); if (up < 6) contact(Math.round(sg * d.H * 0.2 * b * (1 - 0.3 * sh)), -1, Math.round((d.W * 0.4 + d.H * 0.16 * b) * (1 - 0.28 * sh)), 48); drawBits(d, true); },
    still(d) { d.P = d.P.filter((p) => p.rest); d.t = 1e3; },
  };
  // a treant's leaves drop off in tufts as it dries (gn: when each of its pixels goes; 2 stays, 3 a crack that opens in its bark)
  const wood = (d) => { d.gn = new Float32Array(d.n).fill(2); for (let i = 0; i < d.n; i++) { const c = d.C[i], r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255, x = d.X[i], z = d.Z[i]; if ((g > r * 1.06 && g > b) || (r > g * 1.7 && r > 90)) d.gn[i] = 0.2 + vn(x / 3.2, z / 3.2) * 0.85; else if (!d.K.E[i] && Math.abs(vn(x / 2.6 + 7, z / 13) - 0.5) < 0.045) d.gn[i] = 3; } };
  // one that dies burning: sparks still leave it as it chars
  const embers = (d) => some(d, 14 * crowdOf(d), (i) => bit(d, { k: 'ember', t0: rr(0, d.T * 0.9), x: d.X[i], z: (d.Z[i] - d.z0) * 0.7 + d.up, vx: rr(-8, 8), vz: rr(16, 40), life: rr(0.35, 0.8), cs: FIRE, s: 1, sw: rr(0.5, 2), tw: 1 }));
  // a picture drawn by somebody else (js/units/plants2.js, plants3.js), q (0..1) dry: c, its feet at ax, ay
  function dried(c, ax, ay, q, o = {}) { if (q <= 0) return c; const w = c.width, h = c.height, hot = !!o.hot; let M = DRAINED; if (M.c !== c || M.hot !== hot) { const im = c.getContext('2d').getImageData(0, 0, w, h), D = new Uint32Array(im.data.buffer), L2 = []; for (let i = 0; i < D.length; i++) if (D[i] >>> 24 > 60) L2.push(i); const n = L2.length, X = new Int16Array(n), Z = new Int16Array(n), C = new Uint32Array(n); for (let i = 0; i < n; i++) { X[i] = L2[i] % w; Z[i] = h - 1 - ((L2[i] / w) | 0); C[i] = D[L2[i]]; } M = DRAINED = { c, hot, im, D, I: L2, X, Z, K: drain(n, X, Z, C, hot, null) }; }
    const { D, I, K, X, Z } = M; for (let i = 0; i < I.length; i++) D[I[i]] = al(K.A[stageOf(K, i, q, X[i], Z[i])][i], K.A[0][i] >>> 24); const [r, g] = G.Art.canvas(w, h); g.putImageData(M.im, 0, 0); return r; }
  let DRAINED = {}; // (the last picture asked for: it is usually asked for again, a step drier)
  // what has just been drawn, drawn in toward its roots: kx, kz of its breadth and height are left. Each pixel of the smaller one takes one that lay there (never a mix: it stays crisp), and gets a dark edge of its own again
  let TMP = new Uint32Array(0), TM2 = new Uint32Array(0);
  function shrivel(kx, kz, x0, x1, z1) { if (kx > 0.99 && kz > 0.99) return; const X0 = clamp(x0 + OX, 0, SW - 1), X1 = clamp(x1 + OX, 0, SW - 1), Y0 = clamp(OY - 1 - z1, 0, SH - 1), Y1 = SH - 1, w = X1 - X0 + 1, h = Y1 - Y0 + 1, N = w * h; if (TMP.length < N) { TMP = new Uint32Array(N); TM2 = new Uint32Array(N); } TM2.fill(0, 0, N);
    for (let y = 0; y < h; y++) { const o = (Y0 + y) * SW + X0; TMP.set(BUF.subarray(o, o + w), y * w); BUF.fill(0, o, o + w); }
    const cx = OX - X0, cy = OY - Y0, du = 0.4 / kx, dv = 0.4 / kz, gu = [0, -du, du, 0, 0], gv = [0, 0, 0, -dv, dv], xa = Math.max(0, Math.floor(cx - cx * kx) - 1), xb = Math.min(w - 1, Math.ceil(cx + (w - cx) * kx) + 1), ya = Math.max(0, Math.floor(cy - cy * kz) - 1), yb = Math.min(h - 1, Math.ceil(cy + (h - cy) * kz) + 1);
    for (let y = ya; y <= yb; y++) { const v = cy + (y + 0.5 - cy) / kz; if (v < 0 || v >= h) continue; for (let x = xa; x <= xb; x++) { const u = cx + (x + 0.5 - cx) / kx; if (u < 0 || u >= w) continue; let n = 0, c = 0, dk = 0; for (let q = 0; q < 5; q++) { const a = u + gu[q], b = v + gv[q]; if (a < 0 || b < 0 || a >= w || b >= h) continue; const e = TMP[(b | 0) * w + (a | 0)]; if (!(e >>> 24)) continue; n++; if (c) continue; if ((e & 255) * 3 + ((e >>> 8) & 255) * 6 + ((e >>> 16) & 255) < 357) dk = dk || e; else c = e; } if (n > 2) TM2[y * w + x] = c || dk; } }
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) { const i = y * w + x, c = TM2[i]; if (!(c >>> 24)) continue; const rim = !x || !y || x === w - 1 || y === h - 1 || !(TM2[i - 1] >>> 24) || !(TM2[i + 1] >>> 24) || !(TM2[i - w] >>> 24) || !(TM2[i + w] >>> 24); BUF[(Y0 + y) * SW + X0 + x] = rim ? mix(c, INK, 0.72) : c; } }
  // a mushroom's last breath: the cap goes off in a small pale cloud that hangs a moment and is gone; nothing of it stays on the ground
  function puffOf(d) { const k = crowdOf(d), c = L(['#efe6c8', '#d8cba4', '#b8c8d8']), z = d.H * 0.72, w = d.W * 0.42; for (let i = 0; i < 7 * k; i++) bit(d, { k: 'puff', t0: rr(0.02, 0.1), x: rr(-w, w) * 0.7, z: z + rr(-3, 3), vx: rr(-26, 26) + d.dir * 6, vz: rr(4, 22), dr: 2.4, life: rr(0.45, 0.8), cs: [c[i % 3]], s: d.n > 550 ? 5 : 3.8, op: 170 });
    for (let i = 0; i < 16 * k; i++) bit(d, { k: 'mote', t0: rr(0.03, 0.12), x: rr(-w, w), z: z + rr(-3, 5), vx: rr(-34, 34), vz: rr(6, 34), dr: 1.8, life: rr(0.5, 1), cs: c, s: 1, sw: rr(0.5, 2), tw: 1 }); }
  // the stout ones shrivel where they stand: their feet give, the top caves in, creases run down their sides, and they sink into a brown heap of their own shape
  KIND.slump = {
    make(d, s) { d.T = pace(d, 1, 1.6); const K = (d.K = drain(d.n, d.X, d.Z, d.C, d.hot, d.tint)); d.w = Object.assign({ feet: 0.22, len: 0.56, cave: 0.25, wid: 0.86, lean: 0.25, ribs: 0, top: 0 }, s.w); d.at = new Int32Array(d.W * d.H).fill(-1); d.cr = new Uint8Array(d.n); const s1 = R() * 90 | 0; for (let i = 0; i < d.n; i++) { if (!K.E[i]) d.at[(d.Z[i] - d.z0) * d.W + d.X[i] - d.x0] = i; const o = clamp((d.X[i] + 0.5 - (d.x0 + d.x1 + 1) / 2) / (d.W / 2), -1, 1), v = Math.abs(d.w.ribs ? ((Math.asin(o) / 3.1416 + 0.5) * d.w.ribs + 0.35 * vn(3, d.Z[i] / 5 + s1)) % 1 - 0.5 : (vn(d.X[i] / 3.4 + s1, d.Z[i] / 9 + s1) - 0.5) * 2); d.cr[i] = clamp(255 - v * (d.w.ribs ? 900 : 1500), 0, 255); }
      shed(d, s, 0.1, d.T * 0.85); if (d.hot) embers(d); d.end = d.T + 0.55; stage(d, d.x0 * 1.4 - 16, d.x1 * 1.4 + 16, d.H * 1.05 + d.up + 14, 14); d.snd = ['leaves', 0.6, -6]; if (d.big) d.onLand = null; },
    step(d, dt) { fallDown(d, dt); bits(d, dt); },
    paint(d) { const t = d.t, w = d.w, K = d.K, q = clamp(t / d.T, 0, 1), dry = clamp(t / (d.T * 1.08), 0, 1), b = q < 0.88 ? Math.pow(clamp((q - 0.06) / 0.82, 0, 1), 1.7) : 1 + Math.sin((q - 0.88) / 0.12 * 3.14) * 0.035, sh = ease(clamp((t / d.T - 0.4) / 0.9, 0, 1)), up = Math.round(d.up), zb = Math.min(0, d.z0);
      if (b < 0.004) { for (let i = 0; i < d.n; i++) put(d.X[i], d.Z[i] + up, K.A[stageOf(K, i, dry, d.X[i], d.Z[i])][i]); if (up < 6) contact(0, zb - 1 + (zb < -2 ? 2 : 0), Math.round(d.W * 0.4), 50, 0.3); drawBits(d, true); return; }
      const fz = w.feet * d.H, f1 = fz * (1 - 0.78 * b), len = 1 - (1 - w.len) * (0.7 * b + 0.3 * sh), wd = 1 + 0.06 * b - (1.06 - w.wid) * sh, mx = (d.x0 + d.x1 + 1) / 2, hw = d.W / 2, sg = d.dir, X0 = Math.floor(mx - hw * 1.2 - 4), X1 = Math.ceil(mx + hw * 1.2 + 4), tz = d.H * (1 - w.top), H1 = Math.ceil(f1 + (tz - fz) * len + d.H * w.top) + 1; let lo = 1e9, hi = -1e9, tp = 0; tags();
      for (let x = X0; x <= X1; x++) { const jg = (vn(x * 0.4 + 3, 5) - 0.5) * 0.24 * b; for (let z = 0; z < H1; z++) { const hq = z / H1, sx = x + 0.5 - mx - sg * w.lean * hw * b * hq * hq - Math.sin(z * 0.5 + 1) * 0.9 * b, u0 = sx / wd, r = clamp(u0 / hw, -1, 1), l2 = len * (1 - w.cave * b * (1 - r * r) * hq + jg), z2 = f1 + (tz - fz) * l2, v = z < f1 ? z / f1 * fz : z < z2 ? fz + (z - f1) / l2 : tz + (z - z2) / 0.92; if (v >= d.H) continue; const u = Math.floor(u0 * (1 + 0.12 * b * (hq - 0.35)) + mx) - d.x0; if (u < 0 || u >= d.W) continue; const i = d.at[(v | 0) * d.W + u]; if (i < 0) continue;
        let c = K.A[stageOf(K, i, dry, d.X[i], d.Z[i])][i]; if (d.cr[i] > 255 - 200 * b) c = mix(c, INK, 0.42); if (x < lo) lo = x; if (x > hi) hi = x; if (z > tp) tp = z; lay(x, z + up + zb, c, 1); } }
      outline(lo, hi, up + zb, tp + up + zb, 0); if (up < 6) contact(0, zb - 1 + (zb < -2 ? 2 : 0), Math.round(d.W * (0.4 + 0.06 * b) * (1 - 0.2 * sh)), 50, 0.3 - 0.12 * b); drawBits(d, true); },
    still(d) { d.P = d.P.filter((p) => p.rest); d.t = 1e3; },
  };

  // ================================================================ BURST: a gourd struck far too hard goes off like a pumpkin ================================================================
  // It swells for a blink, light between its ribs, and is gone in a wet pop: a handful of shards of its own rind (thick: the flesh shows along each broken edge), strings of
  // pulp and a few pale seeds, thrown no farther than a step and soon lying still, round a small splash of pulp. All of it is one picture, as with every other death
  STUFF.rind = { e: 0.24, soft: 1, dust: [], chips: 0 };
  KIND.burst = {
    make(d) { const k = crowdOf(d), hue = []; for (let i = 0; i < d.n; i++) { const c = d.C[i], r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255; if (r > 150 && r > g * 1.25 && g > b && r - b > 70) hue.push(c); } hue.sort((p, q) => lum(p) - lum(q)); const own = al(hue.length > 6 ? hue[hue.length * 0.55 | 0] : hx('#ec8a2a'), 255); // (its own orange)
      const F = (d.pulp = [mix(own, hx('#6a1e04'), 0.55), mix(own, hx('#b84a0c'), 0.4), own, mix(own, hx('#ffc850'), 0.55), mix(own, hx('#ffeaa8'), 0.78)]), sd2 = [hx('#fff6d4'), hx('#e6cf96'), hx('#4a2408')]; d.st = STUFF.rind; d.up = Math.max(0, d.up);
      const n = clamp(Math.round(Math.sqrt(d.n) / 1.8), 9, 12), cut = cutUp(d, n), g = new Int16Array(d.W * d.H).fill(-1); for (let i = 0; i < d.n; i++) g[(d.Z[i] - d.z0) * d.W + d.X[i] - d.x0] = cut.O[i];
      const green = (c) => ((c >>> 8) & 255) > (c & 255) * 1.04, gn = new Int32Array(n), pn = new Int32Array(n); for (let i = 0; i < d.n; i++) { pn[cut.O[i]]++; if (green(d.C[i])) gn[cut.O[i]]++; } let hat = 0; gn.forEach((v, k2) => { if (v > gn[hat]) hat = k2; }); // (the piece that keeps its leaf; on every other the rind lies bare)
      const cn = d.C.slice(); d.crack = []; for (let i = 0; i < d.n; i++) { const me = cut.O[i], x = d.X[i] - d.x0, z = d.Z[i] - d.z0; let e = 0; if (me !== hat && green(cn[i]) && lum(cn[i]) > 0.12) cn[i] = F[clamp(lum(cn[i]) * 4.4 | 0, 0, 3)];
        for (const [a, b] of [[1, 0], [0, -1], [-1, 0], [0, 1]]) { const X = x + a, Z = z + b; if (X < 0 || Z < 0 || X >= d.W || Z >= d.H) continue; const o = g[Z * d.W + X]; if (o >= 0 && o !== me) { e = o > me ? 2 : 1; break; } } if (e) { cn[i] = e > 1 ? F[hsh(x, z) < 0.3 ? 2 : 3] : mix(cn[i], INK, 0.4); d.crack.push(i); } }
      d.C0 = d.C; d.C = cn; d.pc = mkPieces(d, cut); d.C = d.C0; { let sum = 0; const L1 = d.pc.map((p, i) => [p, rr(0, 1)]).sort((p, q) => q[1] - p[1]); d.pc = L1.map((q) => q[0]).filter((p) => { if (p.n < 8 || sum + p.n > d.n * 0.55) return false; sum += p.n; return true; }); } // (the rest of it is pulp)
      const mid = (d.x0 + d.x1) / 2, zc = d.z0 + d.H * 0.42; d.pc.forEach((p, i) => { const dx = (p.x - mid) / (d.W / 2), dz = (p.z - zc) / (d.H / 2), out = Math.abs(dx) > 0.12 ? Math.sign(dx) : i % 2 ? 1 : -1; p.t0 = 0.07; p.vx = out * rr(18, 38) * (0.5 + Math.abs(dx) * 0.7) + d.dir * rr(2, 11); p.vz = rr(58, 92) * (0.7 + 0.4 * clamp(dz + 0.4, 0, 1)); p.w0 = -out * rr(3, 9); p.z += d.up; p.y1 = Math.round((i % 2 ? 1 : -1) * rr(0.5, 4) + 0.5); p.layer = i * 0.1; });
      const from = () => ({ x: mid + rr(-0.28, 0.28) * d.W, z: zc + rr(-0.15, 0.3) * d.H + d.up }), th = (o, v, u) => Object.assign(o, from(), { t0: 0.07 + R() * 0.03, vx: rr(-v, v) + d.dir * 8, vz: rr(u * 0.45, u) });
      for (let i = 0; i < 9 * k; i++) bit(d, th({ k: 'pulp', g: 380, stay: i < 4, life: 0.8, s: 3 + (R() * 3 | 0), y: Math.round(rr(-3, 3)), dir: i % 2 ? 1 : -1, cs: i % 3 ? [F[4], F[3]] : [F[3], F[2]] }, 58, 105)); // strings
      for (let i = 0; i < 7 * k; i++) bit(d, th({ k: 'seed', g: 400, b: 1, stay: i < 5, life: 0.9, y: Math.round(rr(-4, 3)), cs: sd2 }, 44, 110));
      for (let i = 0; i < 14 * k; i++) bit(d, th({ k: 'drop', g: 360, life: 0.55, s: 1, cs: [F[1 + (R() * 3 | 0)]] }, 80, 110)); // juice
      for (let i = 0; i < 4 * k + 1; i++) bit(d, { k: 'puff', t0: 0.07, x: mid + rr(-4, 4), z: zc + rr(-2, 5) + d.up, vx: rr(-30, 30), vz: rr(0, 24), dr: 3, life: rr(0.16, 0.26), cs: [F[i % 2 ? 4 : 3]], s: d.W * 0.24, op: 210 });
      // the splash: a flat ragged puddle of pulp, a few drops round it
      const rx = Math.sqrt(d.n) * 0.47 + 2, ry = Math.max(2.2, rx * 0.32), q0 = R() * 99; d.sp = []; for (let j = -Math.ceil(ry) - 1; j <= ry + 1; j++) for (let i = -Math.ceil(rx) - 2; i <= rx + 2; i++) { const e = (i / rx) ** 2 + (j / ry) ** 2 + (vn(i * 0.5 + q0, j * 0.8 + q0) - 0.5) * 1.7; if (e > 0.85) continue; const h = vn(i * 0.7 + q0, j * 1.1 + 7) * 0.7 + hsh(i + 31, j) * 0.3; d.sp.push({ x: i, y: j, o: e, c: e > 0.62 ? F[0] : h < 0.3 ? F[2] : h < 0.36 ? F[3] : h < 0.7 ? F[1] : F[0] }); }
      d.end = 4; d.done0 = 0; const m = 46; stage(d, d.x0 - m, d.x1 + m, d.z1 + d.up + 34, 16); d.snd = ['puff', 0.5, -3]; d.snd2 = ['snap', 0.45, -7]; },
    step(d, dt) { d.acc = (d.acc || 0) + dt; while (d.acc > 1 / 120) { d.acc -= 1 / 120; for (const p of d.pc) drop1(d, p, 1 / 120); } let mv = false; for (const p of d.pc) { if (d.t > p.t0) p.y += (p.y1 - p.y) * Math.min(1, dt * 6); ease1(p, dt); if (!p.rest || p.to != null) mv = true; } bits(d, dt); if (!mv && !d.done0) { d.done0 = d.t; d.end = d.t + 0.25; } },
    paint(d) { const t = d.t, F = d.pulp, up = Math.round(d.up);
      if (t < 0.07) { const w = t > 0.03 ? 1 : 0; contact(0, 0, Math.round(d.W * 0.4), 44); for (let i = 0; i < d.n; i++) { const x = d.X[i], z = d.Z[i]; put(x, z + up, d.C[i]); if (w) put(x + (x > 0 ? 1 : -1), z + up, d.C[i]); } if (w) for (const i of d.crack) put(d.X[i], d.Z[i] + up, F[4]); return; } // (it swells, and cracks)
      const g = clamp((t - 0.07) / 0.22, 0, 1), r = Math.pow(g, 0.6); if (up < 4 || t > 0.4) for (const p of d.sp) if (p.o < r * 1.3 - 0.35) put(p.x, p.y - 1, p.c);
      if (!d.pcS || t < 1.2) d.pcS = d.pc.slice().sort((a, b) => b.y - a.y || a.layer - b.layer); for (const p of d.pc) if (p.z < p.rad * 1.6 + 4) contact(Math.round(p.x), Math.round(p.y) - 1, Math.max(2, Math.round(ext(p)) + 1), 52); for (const p of d.pcS) piece(d, p, 0, 0, t); drawBits(d, true); },
    still(d) { d.P = d.P.filter((p) => p.rest); d.t = 1e3; },
  };
  // another painter's wilted plant (js/units/plants2.js, plants3.js), dried up the same way: a picture c, its feet at ox, oy (px from its left top) -> the smaller picture, its feet at the same place
  function husk(c, ox, oy, kx, kz) { const w = c.width, h = c.height, bb = G.bboxOf(c), im = c.getContext('2d').getImageData(0, 0, w, h), was = [BUF, SW, SH, OX, OY]; BUF = new Uint32Array(im.data.buffer); SW = w; SH = h; OX = Math.round(ox); OY = Math.round(oy); shrivel(kx, kz, bb.x0 - OX, bb.x1 - OX, OY - 1 - bb.y0); [BUF, SW, SH, OX, OY] = was; const [o, q] = G.Art.canvas(w, h); q.putImageData(im, 0, 0); return o; }

  // =====================================================================================================================
  // what js/fx.js calls
  // =====================================================================================================================
  STUFF.wood = { cool: 1, dry: 1, e: 0.16, dust: L(['#7a6248', '#5a4634']), chips: 0.45 };
  function start(B, u, src, how, power) {
    const s = spec(u.def); if (api.off || !u.spr || !u.spr.walk) return null;
    if (!s) return null; if (s.tree) fallLeaves(B, u);
    try { const T = B.T, d = { dz: (power && s.over) || s.k, B, u, def: u.def, x: Math.round(u.x), y: Math.round(u.y), face: 1, t: 0, age: 0, alt: 0, rad: u.rad || 8, big: !!(u.big || u.rad > 17), up: Math.max(0, Math.round((u.alt || 0) + (u.z || 0))), dir: src ? Math.sign(u.x - src.x) || -u.face : -u.face, pw: power || 1, P: [], pt: -1 };
      if (d.up < 3) d.up = 0; const q = look(u, B); d.f = q.f; d.sx = q.sx; d.s = s; d.tint = u.zombie ? [hx('#5a8a2a'), 0.45] : u.status && u.status.frozen > 0 ? [hx('#9ae4ff'), 0.5] : null; d.load = 0; for (const o of B.dying || []) if (o.dz) d.load++; d.hot = u.burn > 0; (B.dying || (B.dying = [])).push(d); if (s.tree && !power) { u._felled = 1; return null; } return d; // (a treant's body falls as ever, js/ragdoll.js, for the ground it shakes and the dust it throws up; but what you see is it withering: js/fx.js doesn't draw that body)
    } catch (e) { oops(u.def, e); return null; } }
  const oops = (def, e) => { if (!api.err) { api.err = String(e && e.stack || e); console.warn('[warcamp] death', def && def.id, e && e.stack); } };
  function make(d) { const B = d.B, u = d.u, s = d.s, load = d.load, T = B.T; try { if (!read(d, u)) return false; d.cap = Math.round(clamp(d.n / 5, 40, 220) * (G.LOW ? 0.5 : 1) * (load > 30 ? 0.4 : load > 14 ? 0.65 : 1)); 
      const g = T.groundRGB ? T.groundRGB(u.x, u.y + 1) : [110, 90, 64]; d.gc = [rgb(g[0], g[1], g[2]), rgb(g[0] * 0.82 | 0, g[1] * 0.82 | 0, g[2] * 0.82 | 0), rgb(g[0] * 1.12 | 0, g[1] * 1.12 | 0, g[2] * 1.12 | 0)]; d.wetG = !!(T.isWater && T.isWater(u.x, u.y));
      KIND[d.dz].make(d, s, B); const S = G.Sfx; if (S) for (const q of [d.snd, d.snd2]) if (q) S.play(q[0], { vol: q[1], pitch: q[2] }); return (d.ready = true); } catch (e) { oops(d.def, e); return false; } }
  let spent = 0, tick = -1, crowd = 0, cnt = 0; const BUDGET = 5; // ms (crowd: how many are dying just now)
  // -> true when it lies still: its pile stays on the ground
  function step(d, dt) { if (d.fin) return true; if (tick !== d.B.time) { tick = d.B.time; spent = 0; crowd = cnt; cnt = 0; } cnt++;
    if (!d.ready) { d.age += dt; const t0 = performance.now(); if (spent > BUDGET && d.age < 0.2) return false; const ok = make(d); spent += performance.now() - t0; if (!ok) { d.fin = true; drop(d); return true; } }
    d.t += dt; d.age = d.t; const K = KIND[d.dz]; K.step(d, dt); if (d.t < d.end) return false; d.fin = true; if (K.still && !d.wetG) { K.still(d); d.pt = -1; paint(d); bake(d); } drop(d); return true; }
  function paint(d) { d.pt = d.t; const S = d.S; if (!S) return; use(S); BUF.fill(0); KIND[d.dz].paint(d); S.g.putImageData(S.im, 0, 0); }
  function bake(d) { const S = d.S, b = S.buf; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (let y = 0, i = 0; y < S.h; y++) for (let x = 0; x < S.w; x++, i++) if (b[i] >>> 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } if (x1 < 0) return;
    const [c, g] = G.Art.canvas(x1 - x0 + 1, y1 - y0 + 1); g.putImageData(S.im, -x0, -y0); d.B.decals.push({ k: 'dead', r: { c, ox: x0 - S.ox, oy: y0 - S.oy }, x: d.x, y: d.y, face: 1, u: d.u }); }
  function draw(c, d) { const S = d.S; if (!S) { const f = d.f; if (d.ready || d.fin || !f) return; c.save(); c.translate(d.x, d.y - d.up); if (d.sx < 0) c.scale(-1, 1); c.drawImage(f.c, -Math.round(f.ax), -Math.round(f.ay)); c.restore(); return; } if (d.pt < 0 || d.t - d.pt >= (G.LOW || crowd > 9 || (d.K && d.n > 900) ? 0.03 : 0.0155)) paint(d); c.drawImage(S.cv, 0, 0, S.w, S.h, d.x - S.ox, d.y - S.oy, S.w, S.h); }
  function fallLeaves(B, u) { const n = G.LOW ? 6 : 12, h = u.spr.h || 60, cs = ['#6c6c2c', '#94903f', '#927a36', '#8c6b46', '#694c30'], up = (u.alt || 0) + (u.z || 0); for (let i = 0; i < n && B.parts.length < 1300; i++) B.parts.push({ k: 'p', x: u.x + rr(-1, 1) * (u.rad || 12) * 1.3, y: u.y + rr(-3, 3), z: up + h * rr(0.4, 1), vx: rr(-14, 14), vy: rr(-5, 5), vz: rr(-4, 20), life: rr(0.9, 1.7), c: cs[R() * 5 | 0], s: R() < 0.4 ? 2 : 1, g: 48, sway: 13, ph: R() * 6, fade: 1 }); }
  const api = { off: false, err: null, spec, kindOf, start, step, draw, KIND, BY_ID, BY_RACE, heap, husk, dried };
  return api;
})();
