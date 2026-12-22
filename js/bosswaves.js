// ===== WARCAMP — themed armies and hand-made boss waves =====
// G.BIOME_THEME[biomeKey]: the creatures that belong in each land (most enemy picks come from here) and the ones that
// must never show up there (no angels in hell, no demons before world 2's magma, no fire beasts on the ice...).
// G.BOSS_WAVES[stage]: three fixed boss armies per stage 1-1 … 3-2 (1-1, 2-1 and 3-2 have a fourth, the plants'). A run meets one of the three (seeded by the run,
// so a reload never rerolls it), and that wave is always the same army. 3-3 is the final boss: its army comes from the
// final boss the run drew (G.FINAL_BOSSES, js/units/orcus.js and friends) and is demons only.
(() => {
  const RN = G.Run;
  const S = (s) => new Set(s.trim().split(/\s+/));
  const race = (...r) => (u) => r.includes(u.race);
  const FIRE = S('fire_giant fire_elemental lava_golem red_dragon chimera phoenix pyromancer torchbearers kobolds kobold_slingers dragonfolk drake_rider giant_scorpion hellhound hound_rider cerberus imp');
  const ICE = S('frost_giant ice_golem yeti white_dragon ice_wolves draugr');
  const SUNNY = S('sunpetal prickleback thistle_darts ent'); // (plants that need the sun: never underground or in the dead lands)
  const not = (set) => (u) => set.has(u.id);
  const any = (...fs) => (u) => fs.some((f) => f(u));
  G.BIOME_THEME = {
    // 1-1: goblin warbands, wild beasts, elves of the glade, trolls under the bridge, country folk
    forest: { home: S(`goblin_stabbers goblin_slingers goblin_bombers goblin_sneaks goblin_shamans hobgoblins goblin_chieftain worg_riders goblin_stomper
        wolves giant_spiders wild_boars brown_bear dire_wolves worgs owlbear giant_crocodile giant_ape werewolf spider_queen
        elf_scouts glade_sentinels elf_rangers hawk_riders elf_druid elven_lifebinder elven_spellweaver elf_shadowblade eagle_knight roc ent
        green_dragon hydra wyvern forest_troll hill_giant ogre farmhands hobbits militia_archers hedge_witch human_druid
        orc_grunts boar_riders orc_axethrowers wyvern_rider
        sproutlings thistle_darts gourd_guards sporecaps sunpetal bramble_lashers flytrap strangler_vine prickleback mandrake shambling_mound gorgebloom`),
      deny: any(race('Demons', 'Undead', 'Angels', 'Aberrations', 'Constructs'), not(FIRE), not(ICE)) },
    // 1-2: wolf packs, frost giants and ogres, barrow dead, northern militia, ice and storm
    tundra: { home: S(`wolves ice_wolves dire_wolves worgs brown_bear yeti werewolf ogre hill_giant frost_giant cyclops storm_giant
        ice_golem air_elemental draugr spectre death_knight white_dragon wyvern drake_rider tempest_mage footmen crossbowmen militia_archers
        hawk_riders eagle_knight roc elf_archmage worg_riders wyvern_rider orc_berserker skeletons`),
      deny: any(race('Demons', 'Angels', 'Aberrations', 'Plants'), not(FIRE), not(S('giant_crocodile spider_queen'))) },
    // 1-3: kobolds and their dragons, fire giants and elementals, orc clans of the ash slopes
    volcano: { home: S(`kobolds kobold_slingers dragonfolk drake_rider red_dragon wyvern fire_elemental lava_golem clay_golem earth_elemental
        fire_giant ogre hill_giant cyclops orc_grunts orc_berserker boar_riders orc_axethrowers orc_drummers orc_shamans orc_warchief black_orc
        wyvern_rider chimera giant_scorpion minotaur pyromancer torchbearers phoenix goblin_bombers goblin_cannon`),
      deny: any(race('Demons', 'Angels', 'Undead', 'Elves', 'Aberrations', 'Plants'), not(ICE)) },
    // 2-1: goblin tunnels, kobold mines, the things in the dark, the restless dead, spiders
    caves: { home: S(`goblin_stabbers goblin_slingers goblin_bombers goblin_sneaks goblin_shamans hobgoblins goblin_chieftain goblin_stomper goblin_cannon goblin_gyrocopter goblin_king
        kobolds kobold_slingers intellect_devourer gibbering_mouther beholder mind_flayer brood_wyrm giant_spiders giant_rats giant_ape minotaur giant_scorpion spider_queen
        skeletons zombies skeleton_archers vampire wraith necromancer_adept plague_bearer skeleton_minotaur necromancer
        stone_golem earth_elemental clay_golem animated_armor blue_dragon green_dragon black_orc ogre forest_troll
        sproutlings gourd_guards sporecaps strangler_vine mandrake shambling_mound flytrap`),
      deny: any(race('Angels', 'Demons', 'Elves', 'Humans'), not(SUNNY), not(S('fire_giant lava_golem fire_elemental red_dragon phoenix chimera'))) },
    // 2-2: ice and crystal: golems and elementals, frost giants, the frozen dead, things from the deep water
    grotto: { home: S(`ice_golem water_elemental air_elemental stone_golem earth_elemental animated_armor frost_giant ogre storm_giant yeti ice_wolves wolves giant_crocodile
        draugr wraith spectre death_knight skeletons skeleton_archers beholder brood_wyrm gibbering_mouther intellect_devourer white_dragon hydra elf_druid hedge_witch tempest_mage werewolf
        sporecaps strangler_vine shambling_mound`),
      deny: any(race('Demons', 'Angels', 'Goblins', 'Orcs'), not(SUNNY), not(FIRE)) },
    // 2-3: fire made flesh: elementals and golems, fire giants, kobolds and dragons, goblin smelters, the first hellhounds
    magma: { home: S(`fire_elemental lava_golem steel_construct clay_golem earth_elemental fire_giant ogre cyclops kobolds kobold_slingers dragonfolk drake_rider red_dragon
        imp hellhound hound_rider cerberus black_orc orc_berserker orc_grunts chimera giant_scorpion minotaur goblin_bombers goblin_stomper goblin_cannon goblin_gyrocopter pyromancer warlock phoenix`),
      deny: any(race('Angels', 'Elves', 'Undead', 'Aberrations', 'Plants'), not(ICE)) }, // (plants burn: none in the fire lands)
    // 3-1: the hosts of hell, its damned, and the beasts and dragons that serve them
    hell: { home: S(`imp lemure quasit dretch gorehowler hellhound glabrezu hound_rider stormhoof chain_devil horned_devil cerberus pit_fiend
        skeletons zombies plague_bearer death_knight skeleton_minotaur necromancer_adept dragonfolk red_dragon black_dragon chimera fire_giant fire_elemental lava_golem warlock`),
      deny: any(race('Angels', 'Elves', 'Goblins', 'Orcs', 'Humans', 'Plants'), not(ICE)), allow: S('warlock pyromancer') },
    // 3-2: the dead crossing the river and the demons who ferry them; what lurks in the black water
    styx: { home: S(`skeletons zombies skeleton_archers plague_bearer necromancer_adept draugr spectre skeleton_minotaur vampire wraith death_knight necromancer
        imp lemure quasit dretch gorehowler hellhound glabrezu stormhoof chain_devil horned_devil gibbering_mouther giant_crocodile giant_rats spider_queen hydra black_dragon
        sporecaps strangler_vine mandrake shambling_mound bramble_lashers flytrap`),
      deny: any(race('Angels', 'Elves', 'Goblins', 'Orcs', 'Humans', 'Giants'), not(SUNNY)), allow: S('warlock') },
    // 3-3: the court before the throne
    throne: { home: S(`imp lemure quasit dretch gorehowler hellhound glabrezu hound_rider stormhoof chain_devil horned_devil cerberus pit_fiend
        death_knight skeletons skeleton_minotaur necromancer dragonfolk red_dragon blue_dragon black_dragon fire_giant warlock`),
      deny: any(race('Angels', 'Elves', 'Goblins', 'Orcs', 'Humans', 'Beasts', 'Aberrations', 'Plants'), not(ICE)), allow: S('warlock') },
  };
  // hard rule for a unit in a biome (an 'allow' list re-admits a few of a denied race, e.g. the infernal warlock)
  G.themeDenied = (bk, u) => { const T = G.BIOME_THEME[bk]; return !!T && T.deny(u) && !(T.allow && T.allow.has(u.id)); };
  G.themeHome = (bk, u) => { const T = G.BIOME_THEME[bk]; return !!T && T.home.has(u.id) && !G.themeDenied(bk, u); };
  G.THEME_BUDGET = { forest: 1.12, tundra: 1.06, volcano: 1.06, caves: 0.79, grotto: 0.86, magma: 0.79, hell: 0.95, styx: 0.95 }; // (BALANCE-2: world 2 eased ~8%: trimming the stat outliers the bot drafted cost its armies about 5 points of world-2 wins) // per-land budget factor for regular armies, calibrated in real battles (runbal bot). v0.9.17 (BALANCE-LEAD): world 1 a little tougher (its strongest T1 rares and epics were trimmed), worlds 2 and 3 a little easier (young dragons and mythics are weaker now)
  G.THEME_OFF = 0.15; // the share of picks that may wander in from elsewhere (never a denied one)

  // ---- boss waves: [boss, tier] and the army, each [unit, tier] ----
  const W = (name, boss, army) => ({ name, boss, army });
  G.BOSS_WAVES = [
    [ // 1-1 Whisperwood
      W('The Goblin Warband', ['goblin_chieftain', 1], [['goblin_stabbers', 1], ['wolves', 1], ['goblin_bombers', 1], ['goblin_slingers', 1]]),
      W('Under the Troll Bridge', ['forest_troll', 1], [['wolves', 1], ['wild_boars', 1], ['wolves', 1], ['giant_spiders', 1]]),
      W('The Glade Wardens', ['elf_druid', 1], [['brown_bear', 1], ['glade_sentinels', 1], ['glade_sentinels', 1], ['elf_scouts', 1], ['elf_scouts', 1]]),
      W('The Overgrown Garden', ['flytrap', 1], [['sproutlings', 1], ['gourd_guards', 1], ['sproutlings', 1], ['thistle_darts', 1]]),
    ],
    [ // 1-2 Frostfang Tundra
      W('The Long Winter Pack', ['yeti', 1], [['ice_wolves', 1], ['dire_wolves', 1], ['ice_wolves', 1], ['wolves', 1], ['wolves', 1]]),
      W('Frost Raiders', ['frost_giant', 1], [['hill_giant', 1], ['ogre', 2], ['ogre', 1], ['ice_wolves', 1], ['wolves', 1]]),
      W('The Howling Barrow', ['draugr', 2], [['draugr', 1], ['skeletons', 1], ['ice_wolves', 1], ['skeletons', 1], ['spectre', 1]]),
    ],
    [ // 1-3 Cinderpeak
      W('Wings of Cinder', ['red_dragon', 2], [['kobolds', 2], ['dragonfolk', 2], ['kobold_slingers', 1], ['dragonfolk', 1]]),
      W("The Forge-Lord's March", ['fire_giant', 2], [['lava_golem', 1], ['ogre', 1], ['kobolds', 2], ['fire_elemental', 2], ['kobold_slingers', 2]]),
      W('The Ashen Clans', ['black_orc', 2], [['orc_warchief', 2], ['orc_berserker', 2], ['boar_riders', 2], ['orc_berserker', 2], ['orc_drummers', 2], ['orc_axethrowers', 2], ['orc_shamans', 2]]),
    ],
    [ // 2-1 Hollow Caves
      W('The Many-Eyed Court', ['beholder', 3], [['brood_wyrm', 2], ['intellect_devourer', 2], ['gibbering_mouther', 2], ['intellect_devourer', 2], ['gibbering_mouther', 2], ['mind_flayer', 2]]),
      W("The Goblin King's Hall", ['goblin_king', 1], [['goblin_stomper', 1], ['goblin_stabbers', 2], ['hobgoblins', 2], ['goblin_stabbers', 2], ['goblin_slingers', 2], ['goblin_shamans', 2], ['goblin_cannon', 1]]),
      W('Brood of the Deep', ['spider_queen', 3], [['giant_scorpion', 2], ['giant_spiders', 2], ['giant_spiders', 2], ['giant_scorpion', 1], ['giant_spiders', 2]]),
      W('The Rotting Garden', ['shambling_mound', 2], [['strangler_vine', 2], ['sproutlings', 2], ['sporecaps', 2], ['mandrake', 1], ['gourd_guards', 2], ['sporecaps', 2]]),
    ],
    [ // 2-2 Rimeglass Grotto
      W("The Glacier's Heart", ['white_dragon', 2], [['ice_golem', 2], ['yeti', 1], ['ice_golem', 2], ['ice_wolves', 2], ['ice_wolves', 2], ['water_elemental', 2]]),
      W('Court of the Frost Jarl', ['frost_giant', 3], [['yeti', 2], ['frost_giant', 1], ['ice_golem', 2], ['ogre', 2], ['ogre', 2], ['ice_wolves', 3], ['ice_wolves', 3]]),
      W('The Frozen Crown', ['death_knight', 3], [['draugr', 2], ['skeletons', 2], ['draugr', 2], ['wraith', 1], ['skeleton_archers', 2], ['spectre', 1]]),
    ],
    [ // 2-3 Magma Veins
      W('The Molten Heart', ['lava_golem', 3], [['lava_golem', 3], ['fire_elemental', 2], ['kobolds', 2], ['chimera', 1], ['fire_elemental', 2], ['kobold_slingers', 2]]),
      W('The Foundry Giants', ['fire_giant', 3], [['fire_giant', 2], ['lava_golem', 2], ['ogre', 2], ['drake_rider', 2], ['ogre', 2], ['kobold_slingers', 2]]),
      W('The Hound Master', ['cerberus', 3], [['hellhound', 3], ['hound_rider', 3], ['hellhound', 3], ['hound_rider', 3], ['hellhound', 3], ['hound_rider', 2], ['imp', 3], ['imp', 3]]), // (BALANCE-2: Molten Heart / Foundry Giants escorts up a tier and one Hound Master rider down one, after lava golem, fire giant and ogre T2/T3 were trimmed and the hound rider's T3 raised: 66/72/38% -> 50/47/50%)
    ],
    [ // 3-1 Avernus Wastes
      W("The Pit's Vanguard", ['horned_devil', 3], [['chain_devil', 3], ['lemure', 3], ['glabrezu', 3], ['gorehowler', 3], ['lemure', 3], ['dretch', 3], ['imp', 3], ['imp', 3], ['horned_devil', 2]]),
      W('The Chained Host', ['chain_devil', 3], [['glabrezu', 3], ['lemure', 3], ['chain_devil', 3], ['glabrezu', 3], ['lemure', 3], ['dretch', 3], ['hellhound', 3], ['imp', 3], ['stormhoof', 3]]),
      W('Black Wings Over Avernus', ['black_dragon', 3], [['dragonfolk', 3], ['hellhound', 3], ['imp', 3], ['imp', 3], ['fire_elemental', 2]]),
    ],
    [ // 3-2 River Styx
      W('The Bone Tide', ['necromancer', 3], [['death_knight', 3], ['skeletons', 3], ['skeleton_minotaur', 2], ['skeletons', 3], ['zombies', 3], ['zombies', 3], ['plague_bearer', 3], ['skeleton_archers', 3], ['skeleton_archers', 3]]),
      W('The Night Court', ['vampire', 3], [['death_knight', 2], ['vampire', 2], ['wraith', 3], ['wraith', 2], ['spectre', 3], ['spectre', 3]]),
      W('The Styx Serpent', ['hydra', 3], [['giant_crocodile', 3], ['hydra', 3], ['giant_crocodile', 3], ['giant_crocodile', 3], ['zombies', 3], ['gibbering_mouther', 3], ['hydra', 2], ['draugr', 2], ['wraith', 3]]),
      W('The Drowned Wood', ['shambling_mound', 3], [['flytrap', 3], ['bramble_lashers', 3], ['shambling_mound', 2], ['strangler_vine', 3], ['mandrake', 3], ['bramble_lashers', 3], ['sporecaps', 3], ['sporecaps', 3], ['gourd_guards', 3]]),
    ],
  ];
  // which of the three waves this run meets at a stage: fixed by the run's seed (a reload never rerolls it)
  RN.bossWaveIdx = (st) => { const s = (RN.s && RN.s.seed) | 0; let h = (s ^ 0x9e3779b9) + st * 0x85ebca6b; h = Math.imul(h ^ (h >>> 16), 0x7feb352d); h = Math.imul(h ^ (h >>> 15), 0x846ca68b); h = (h ^ (h >>> 16)) >>> 0; const L = G.BOSS_WAVES[st]; return L && L.length > 3 && RN.s && RN.s.w4 && ((h >>> 9) & 3) === 3 ? 3 : h % 3; }; // (the fourth, plant-held waves of 1-1, 2-1 and 3-2: only in runs begun since they came, so a run under way keeps its boss)
  RN.bossWave = (st) => { const L = G.BOSS_WAVES[st]; return L ? L[RN.bossWaveIdx(st)] : null; };
  // lay a wave out: melee in two staggered ranks in front, ranged behind, the boss at the back; no randomness
  const layout = (list) => {
    const mel = list.filter((a) => !G.UNITS[a.card.id].ranged), rng = list.filter((a) => G.UNITS[a.card.id].ranged);
    mel.forEach((a, i) => { a.x = 384 + (i % 2) * 24; a.y = Math.round(50 + ((i + 0.5) / mel.length) * 190); });
    rng.forEach((a, i) => { a.x = 500 + (i % 2) * 14; a.y = Math.round(60 + ((i + 0.5) / rng.length) * 170); });
    return list;
  };
  // the battle header's title for a boss fight ("2-2 · BOSS · The Bone March"); the final boss keeps its own intro
  G.bossTitle = (st) => { const w = st < G.BIOMES.length - 1 && RN.bossWave ? RN.bossWave(st) : null; return w ? 'BOSS · ' + w.name : null; };
  G.bossWaveArmy = (w) => {
    const army = layout(w.army.filter(([id]) => G.UNITS[id]).map(([id, tier], i) => ({ card: { id, kind: 'unit', tier, uid: 'e' + i } })));
    if (G.UNITS[w.boss[0]]) army.push({ card: { id: w.boss[0], kind: 'unit', tier: w.boss[1], boss: true, uid: 'boss' }, x: G.BOSS_X, y: 146 });
    return G.partAround(army);
  };

  // ---- the final boss (3-3): one of G.FINAL_BOSSES, drawn once per run; its army is demons only ----
  const finals = () => (G.FINAL_BOSSES && G.FINAL_BOSSES.length ? G.FINAL_BOSSES : [{ id: 'orcus', unit: 'orcus', name: 'Orcus' }]).filter((f) => G.UNITS[f.unit || f.id]);
  RN.finalBoss = () => {
    const L = finals(); if (!L.length) return null; const s = RN.s || {};
    let f = s.finalBoss && L.find((x) => x.id === s.finalBoss);
    if (!f) { const s0 = (s.seed | 0) >>> 0; f = L[((s0 * 2654435761) >>> 0) % L.length]; if (RN.s) RN.s.finalBoss = f.id; }
    return f;
  };
  G.finalBossArmy = (fb, st) => {
    if (fb && fb.army) { const a = fb.army(st); return a.filter((e) => e.card && G.UNITS[e.card.id] && (e.card.boss || G.UNITS[e.card.id].race === 'Demons')); }
    // the default court: demons of the stage's budget, the boss behind them
    const EC = G.ENEMY_CURVE, d = st + 1; let budget = EC.base + d * EC.per; const army = []; let g = 0;
    const pool = Object.values(G.UNITS).filter((u) => !u.hidden && u.race === 'Demons' && u.rarity !== 'mythic' && u.rarity !== 'legendary');
    while (budget > 0.5 && g++ < 40) { const o = pool.filter((u) => u.cost <= budget + 0.5); if (!o.length) break; const u = RN.pick(o); budget -= u.cost;
      army.push({ card: { id: u.id, kind: 'unit', tier: Math.min(3, 1 + (RN.rnd() < d * EC.t2 ? 1 : 0) + (RN.rnd() < (d - EC.t3from) * EC.t3 ? 1 : 0)), uid: 'e' + army.length } }); }
    layout(army);
    const unit = fb ? fb.unit || fb.id : 'orcus';
    if (G.UNITS[unit]) army.push({ card: { id: unit, kind: 'unit', tier: 1, boss: true, uid: 'boss' }, x: G.BOSS_X, y: 146 });
    return G.partAround(army);
  };
})();
