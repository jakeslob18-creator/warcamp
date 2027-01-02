// ===== WARCAMP — themed armies and hand-made boss waves =====
// G.BIOME_THEME[biomeKey]: the creatures that belong in each land (most enemy picks come from here) and the ones that
// must never show up there (no angels in hell, no demons before world 2's magma, no fire beasts on the ice...).
// G.BOSS_WAVES[stage]: three fixed boss armies per stage 1-1 … 3-2 (1-1, 2-1 and 3-1 have a fourth, the plants'). A run meets one of the three (seeded by the run,
// so a reload never rerolls it), and that wave is always the same army. 3-3 is the final boss: its army comes from the
// final boss the run drew (G.FINAL_BOSSES, js/units/miasmar.js and friends): four of its own people (js/finalboss.js FB.COURTS).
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
        wolves giant_spiders wild_boars brown_bear dire_wolves worgs owlbear giant_eagle giant_crocodile giant_ape werewolf spider_queen
        elf_scouts glade_sentinels elf_rangers hawk_riders elf_druid elven_lifebinder elven_spellweaver elf_shadowblade eagle_knight elf_outrider roc ent
        green_dragon hydra wyvern forest_troll hill_giant ogre farmhands hobbits militia_archers hedge_witch human_druid
        orc_grunts boar_riders orc_axethrowers wyvern_rider
        sproutlings thistle_darts gourd_guards sporecaps sunpetal bramble_lashers flytrap strangler_vine prickleback mandrake shambling_mound gorgebloom`),
      deny: any(race('Demons', 'Undead', 'Angels', 'Aberrations', 'Constructs'), not(FIRE), not(ICE)) },
    // 1-2: wolf packs, frost giants and ogres, barrow dead, northern militia, ice and storm
    tundra: { home: S(`wolves ice_wolves dire_wolves worgs brown_bear giant_eagle yeti werewolf ogre hill_giant frost_giant cyclops storm_giant
        ice_golem air_elemental draugr spectre death_knight white_dragon wyvern drake_rider tempest_mage footmen crossbowmen militia_archers
        hawk_riders eagle_knight elf_outrider roc elf_archmage worg_riders wyvern_rider orc_berserker skeletons`),
      deny: any(race('Demons', 'Angels', 'Aberrations', 'Plants'), not(FIRE), not(S('giant_crocodile spider_queen'))) },
    // 1-3: kobolds and their dragons, fire giants and elementals, orc clans of the ash slopes
    volcano: { home: S(`kobolds kobold_slingers dragonfolk drake_rider red_dragon wyvern fire_elemental lava_golem clay_golem earth_elemental
        fire_giant ogre hill_giant cyclops orc_grunts orc_berserker boar_riders orc_axethrowers orc_drummers orc_shamans orc_warchief black_orc warlock
        wyvern_rider chimera giant_scorpion minotaur pyromancer torchbearers phoenix goblin_bombers goblin_cannon`),
      deny: any(race('Demons', 'Angels', 'Undead', 'Elves', 'Aberrations', 'Plants'), not(ICE)) },
    // 2-1: goblin tunnels, kobold mines, the things in the dark, the restless dead, spiders
    caves: { home: S(`goblin_stabbers goblin_slingers goblin_bombers goblin_sneaks goblin_shamans hobgoblins goblin_chieftain goblin_stomper goblin_cannon goblin_gyrocopter goblin_king
        kobolds kobold_slingers intellect_devourer gibbering_mouther beholder mind_flayer brood_wyrm giant_spiders giant_rats giant_ape minotaur giant_scorpion spider_queen
        skeletons zombies skeleton_archers vampire wraith necromancer_adept plague_bearer skeleton_minotaur necromancer
        stone_golem earth_elemental clay_golem animated_armor blue_dragon green_dragon black_orc warlock ogre forest_troll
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
    // 3-2: the hosts of hell, its damned, and the beasts and dragons that serve them
    hell: { home: S(`imp lemure quasit dretch gorehowler hellhound glabrezu hound_rider stormhoof chain_devil horned_devil cerberus pit_fiend
        skeletons zombies plague_bearer death_knight skeleton_minotaur necromancer_adept dragonfolk red_dragon black_dragon chimera fire_giant fire_elemental lava_golem warlock`),
      deny: any(race('Angels', 'Elves', 'Goblins', 'Orcs', 'Humans', 'Plants'), not(ICE)), allow: S('warlock pyromancer') },
    // 3-1: the dead crossing the river and the demons who ferry them; what lurks in the black water
    styx: { home: S(`skeletons zombies skeleton_archers plague_bearer necromancer_adept spectre skeleton_minotaur vampire wraith death_knight necromancer
        imp lemure quasit dretch gorehowler hellhound glabrezu stormhoof chain_devil horned_devil gibbering_mouther giant_crocodile giant_rats spider_queen hydra black_dragon
        sporecaps strangler_vine mandrake shambling_mound bramble_lashers flytrap`),
      deny: any(race('Angels', 'Elves', 'Goblins', 'Orcs', 'Humans', 'Giants'), not(SUNNY), not(ICE)) }, // (nothing out of the ice anywhere in the third world)
    // 3-3: the court before the throne
    throne: { home: S(`imp lemure quasit dretch gorehowler hellhound glabrezu hound_rider stormhoof chain_devil horned_devil cerberus pit_fiend
        death_knight skeletons skeleton_minotaur necromancer dragonfolk red_dragon blue_dragon black_dragon fire_giant`),
      deny: any(race('Angels', 'Elves', 'Goblins', 'Orcs', 'Humans', 'Beasts', 'Aberrations', 'Plants'), not(ICE)) },
  };
  // WHERE EVERY CREATURE CAN BE MET AT ALL, as an enemy or in a den (user, 26 Dec: "Lets make sure that the general theme of units is fit to their environment. We tried this before, but I am in ryver styx seeing crocodiles, which doesnt make
  // sense"). One list for everybody: before, whoever was not forbidden by race could wander in, and the crocodile was even at home there. A letter a land: forest, tundra, volcano, caves, grotto, magma, styx, hell, throne.
  // Whoever is in a land's home list above and here is one of its own; whoever is only here now and then strays in (THEME_OFF); anybody else never comes. (A new unit without a line of its own follows the old rules by race)
  const LET = { f: 'forest', t: 'tundra', v: 'volcano', c: 'caves', g: 'grotto', m: 'magma', s: 'styx', h: 'hell', r: 'throne' };
  G.LANDS = {}; for (const [k, l] of Object.entries({
    f: `farmhands hobbits hedge_witch human_druid war_elephant elf_scouts glade_sentinels elf_druid elven_lifebinder elven_spellweaver elf_shadowblade ent wild_boars giant_crocodile thistle_darts sunpetal prickleback gorgebloom`,
    ft: `worg_riders militia_archers footmen crossbowmen human_cleric archmage colossus werewolf elf_rangers hawk_riders eagle_knight elf_outrider roc elf_archmage moonstag brown_bear giant_eagle dire_wolves worgs owlbear`,
    ftv: `goblin_blimp wyvern_rider wyvern`,
    ftvcgm: `ogre`,
    ftvcm: `orc_grunts orc_berserker undefeated dragon_hermit cyclops`,
    ftvg: `hill_giant`,
    ftvm: `orc_warchief orc_axethrowers orc_drummers orc_shamans`,
    ftc: `fourarm`,
    ftg: `wolves`,
    fv: `boar_riders`,
    fvc: `hobgoblins`,
    fvcm: `goblin_bombers goblin_stomper goblin_cannon goblin_gyrocopter`,
    fvcmhr: `drakebrute`,
    fc: `goblin_stabbers goblin_slingers goblin_sneaks goblin_shamans goblin_chieftain goblin_king green_dragon giant_spiders giant_ape spider_queen sproutlings gourd_guards thorn_mother`,
    fcg: `basilisk forest_troll`,
    fcgs: `hydra`,
    fcs: `giant_rats sporecaps flytrap strangler_vine mandrake shambling_mound`,
    fs: `bramble_lashers`,
    tvcgm: `primordial`,
    tcg: `stone_golem`,
    tcgshr: `skeletons skeleton_archers spectre`,
    tcsh: `zombies`,
    tcr: `blue_dragon`,
    tg: `tempest_mage white_dragon ice_wolves yeti ice_golem air_elemental frost_giant storm_giant draugr`,
    tgshr: `death_knight`,
    vcgm: `earth_elemental`,
    vcm: `black_orc clay_golem`,
    vcmsh: `minotaur`,
    vcmshr: `wyrmfiend`,
    vcmh: `warlock giant_scorpion`,
    vcmhr: `kobolds kobold_slingers dragonfolk wyrmsworn`,
    vcmr: `steel_construct`,
    vm: `pyromancer torchbearers phoenix`,
    vmh: `drake_rider`,
    vmhr: `red_dragon chimera lava_golem fire_elemental fire_giant`,
    cg: `intellect_devourer beholder brood_wyrm mind_flayer`,
    cgs: `water_elemental gibbering_mouther facetaker`,
    cgshr: `animated_armor wraith`,
    csh: `plague_bearer`,
    cshr: `black_dragon skeleton_minotaur necromancer necromancer_adept vampire bone_colossus`,
    mshr: `imp hellhound hound_rider cerberus lemure quasit dretch stormhoof horned_devil pit_fiend`,
    shr: `gorehowler glabrezu chain_devil soulmonger`,
  })) for (const id of l.split(' ')) G.LANDS[id] = new Set([...k].map((c) => LET[c]));
  G.livesIn = (bk, id) => { const L = G.LANDS[id]; return L ? L.has(bk) : !(ICE.has(id) && /^(volcano|magma|hell|styx|throne)$/.test(bk)); };
  G.coldIn = (bk, id) => !G.livesIn(bk, id); // (whether a beast has no den there: js/run.js)
  // hard rule for a unit in a biome (an 'allow' list re-admits a few of a denied race: the Orc Warlock, who burns souls, goes down into hell for them)
  G.themeDenied = (bk, u) => { const T = G.BIOME_THEME[bk]; return !!T && (G.LANDS[u.id] ? !G.LANDS[u.id].has(bk) : T.deny(u) && !(T.allow && T.allow.has(u.id))); };
  G.themeHome = (bk, u) => { const T = G.BIOME_THEME[bk]; return !!T && T.home.has(u.id) && !G.themeDenied(bk, u); };
  G.THEME_BUDGET = { forest: 0.82, tundra: 0.76, volcano: 0.8, caves: 0.74, grotto: 0.7, magma: 0.7, hell: 0.88, styx: 0.88, throne: 1 }; // (BALANCE-2: world 2 eased ~8%: trimming the stat outliers the bot drafted cost its armies about 5 points of world-2 wins) // per-land budget factor for regular armies, calibrated in real battles (runbal bot). v0.9.17 (BALANCE-LEAD): world 1 a little tougher (its strongest T1 rares and epics were trimmed), worlds 2 and 3 a little easier (young dragons and mythics are weaker now)
  G.THEME_OFF = 0.15; // the share of picks that may wander in from elsewhere (never a denied one)

  // ---- boss waves: [boss, tier] and the army, each [unit, tier]; k: how strong they all are, health and attack alike (1: as their cards say; the fine tuning, all of a
  // stage's waves to one difficulty), kb: the boss himself, where he is to be told apart from his army ----
  const W = (name, boss, army, k = 1, kb = k) => ({ name, boss, army, k, kb });
  // v0.9.135 (user, 26 Dec: "Look into the balance of stage bosses other than the final boss, ensuring theyre all around the same difficulty as each other, with each stage more difficult than the last,
  // having the final boss still be the hardest"): every wave fought by the teams 80 simulated runs had there, without spells (work/stageboss). Before, two of 3-2's were beaten by 16 and 33 % (the final bosses, for good: 19 %), the third by 62 %,
  // 1-3's dragon by 60 % and its neighbours by over 90 %. Aimed at, stage by stage: 93, 90, 86, 83, 78, 72, 65, 55 % beaten. (The Goblin King himself is as he always is: kb 1)
  // v0.9.161 (user, 27 Dec: "ensure that a team built up into a winning team comp over time should be able to win against each boss building up to the final battle, unless they don't recieve enough of their build in time"): measured with teams on
  // their way to a comp (work/comp: one species first, tiers and worth as the simulated runs have them there; with their first epic or legendary, or without), against the same worth of cards with nothing in common. Before, stage by
  // stage: 99 95 95 88 90 81 75 95 % beaten by the first, 100 86 83 81 61 72 46 64 % by the others; the worst were the Brood of the Deep (the Spider Queen, 73-83), the Bone Tide (46-75) and the Night Court (58-70)
  // v0.9.216: levelled again after the species' bonuses were (js/data.js G.TRAIT_X): the same teams against every wave before and after; whoever is led by a Giant, a Demon or an Aberration had become much harder, the Undead and the Plants easier
  // v0.9.166 (user, 27 Dec: "the final boss should be the most difficult battle in the game, and each boss buildilng up to it should get progressively difficult. You can use team comps / rarities / tiers/ to make the boss fights a specific difficulty"; "Ensure bosses are around the same difficulty as each other on respective
  // floors"; and nobody is to have more than his card and his side's traits but the boss himself): every escort at base stats (k 1), only the boss has a number of his own (kb). Measured with the same 21 teams for all of a stage's waves (work/comp/jobs4.js, sum4.py), what is left of a side on average (+1 all of ours, -1 all of
  // theirs): 1-1 .60, 1-2 .48, 1-3 .43, 2-1 .43, 2-2 .37, 2-3 .29, 3-1 .25, 3-2 .15, the final bosses 0; the waves of one stage within about .05 of each other
  // v0.9.258 (31 Dec): many epics have more health and attack on their cards (js/balance.js, 4 / 5 / 6); where one of them leads a wave his kb is lower by as much, so that he stands there as strong as he did (Yeti, Frost Giant, Fire Giant, Beholder, Lava Golem, Cerberus)
  G.BOSS_WAVES = [
    [ // 1-1 Whisperwood
      // (user, 30 Dec: "Average the first boss' difficulty to match the overgrown garden", "Don't change base stats of the bosses, just adjust their team to balance". Teams of simulated runs, no spells, beaten: Warband 98 -> 92 %,
      // Troll Bridge 85 -> 87, Glade Wardens 94 -> 91, the Garden 89; health left .49 / .47 / .47 / .49)
      W('The Goblin Warband', ['goblin_chieftain', 1], [['goblin_stabbers', 1], ['goblin_slingers', 1], ['goblin_slingers', 1], ['wolves', 1]], 1, 0.77), // (.7 until 30 Dec: three goblins are only on the first level of their bonus now) (v0.9.57: a second pack of stabbers; it was nearly a free win)
      W('Under the Troll Bridge', ['forest_troll', 1], [['wild_boars', 1], ['giant_rats', 1], ['giant_rats', 1]], 1, 1.2), // (v0.9.56: one wolf pack less; it beat twice as many as the other three)
      W('The Glade Wardens', ['elf_druid', 1], [['glade_sentinels', 1], ['wolves', 1], ['wolves', 1]], 1, 0.93), // (v0.9.57: wolves for the bear, one team size less; the four now beat 4-6% of sensible bots each)
      W('The Overgrown Garden', ['flytrap', 1], [['sproutlings', 1], ['gourd_guards', 1], ['thistle_darts', 1]]),
    ],
    [ // 1-2 Frostfang Tundra
      W('The Long Winter Pack', ['yeti', 1], [['ice_wolves', 1], ['wolves', 1], ['wolves', 1]], 1, 0.65),
      W('Frost Raiders', ['frost_giant', 1], [['ogre', 1], ['ogre', 1], ['ice_wolves', 1]], 1, 0.64),
      W('The Howling Barrow', ['draugr', 2], [['skeletons', 1], ['skeleton_archers', 1], ['zombies', 1]], 1, 0.8),
    ],
    [ // 1-3 Cinderpeak
      W('Wings of Cinder', ['red_dragon', 1], [['kobolds', 1], ['dragonfolk', 1], ['kobold_slingers', 1]], 1, 0.98), // (kb: the dragons are stronger since v0.9.142, their waves are not)
      W("The Forge-Lord's March", ['fire_giant', 1], [['ogre', 1], ['kobolds', 1], ['fire_elemental', 1], ['kobold_slingers', 1]], 1, 1),
      W('The Ashen Clans', ['black_orc', 1], [['orc_warchief', 1], ['orc_berserker', 2], ['boar_riders', 1], ['orc_drummers', 1], ['orc_axethrowers', 1]], 1, 0.8),
    ],
    [ // 2-1 Hollow Caves
      W('The Many-Eyed Court', ['beholder', 1], [['mind_flayer', 1], ['intellect_devourer', 1], ['gibbering_mouther', 1]], 1, 0.93), // (v0.9.216: the Aberrations' bonus does far more now: a tier and a devourer less) (v0.9.141: it was the hardest of the four, 70 % beaten; now 80)
      W("The Goblin King's Hall", ['goblin_king', 1], [['goblin_stabbers', 2], ['hobgoblins', 1], ['goblin_slingers', 1], ['goblin_shamans', 1]], 1, 1), // (1.08 until 30 Dec, .9 for a morning: his five goblins stand on the second level of their bonus now that the third asks for six. 1.12 until v0.9.153: he calls fewer goblins now)
      W('Brood of the Deep', ['spider_queen', 2], [['giant_scorpion', 2], ['giant_spiders', 1], ['giant_spiders', 1], ['giant_rats', 2]], 1, 0.9),
      W('The Rotting Garden', ['shambling_mound', 2], [['strangler_vine', 2], ['sproutlings', 2], ['sporecaps', 2], ['gourd_guards', 2], ['sproutlings', 2]], 1, 0.88), // (v0.9.141: the Mound heals half as much, G.OVERGROWTH.boss; for it 7 % stronger)
    ],
    [ // 2-2 Rimeglass Grotto
      W("The Glacier's Heart", ['white_dragon', 2], [['ice_golem', 2], ['yeti', 1], ['ice_wolves', 2], ['ice_wolves', 1], ['wolves', 1]], 1, 1),
      // v0.9.211 (user, 29 Dec: "I'm thinking 2-2 and 2-3 bosses that use epics should have tier 3 epics, not tier 2 for their boss. Balance bosses up and down with this in mind, evening out the other bosses at those levels"): Tier 3 now, with a lighter
      // following (the Jarl was Tier 2 x1.25 with a second frost giant, the Pallbearer Tier 2 x.96 with a draugr and archers a tier higher). The Pallbearer has a low number: at Tier 3 his whirl heals him and the slain rise for him, worth as much health again as he has
      W('Court of the Frost Jarl', ['frost_giant', 3], [['hill_giant', 2], ['ogre', 2], ['ice_wolves', 2]], 1, 0.87),
      W('The Long Wake', ['death_knight', 3], [['skeletons', 2], ['skeleton_archers', 1]], 1, 0.56),
    ],
    [ // 2-3 Magma Veins
      W('The Molten Heart', ['lava_golem', 3], [['fire_elemental', 2], ['earth_elemental', 2], ['clay_golem', 2]], 1, 0.73), // (v0.9.211, evened out with the other two: it was the easiest)
      W('The Foundry Giants', ['fire_giant', 3], [['lava_golem', 1], ['ogre', 2], ['drake_rider', 1], ['kobold_slingers', 3]], 1, 0.71), // (v0.9.211: Tier 3, as in 2-2; was Tier 2 x.76, his golem and his rider a tier higher)
      W('The Hound Master', ['cerberus', 3], [['hellhound', 2], ['hound_rider', 1], ['lemure', 1], ['imp', 1]], 1, 0.75), // (v0.9.211: it was the hardest of the three: lemures and imps a tier down, the hound itself x.95 for x.8) // (BALANCE-2: Molten Heart / Foundry Giants escorts up a tier and one Hound Master rider down one, after lava golem, fire giant and ogre T2/T3 were trimmed and the hound rider's T3 raised: 66/72/38% -> 50/47/50%)
    ],
    [ // 3-1 River Styx (it was 3-2 until 24 Dec: one escort a tier down in all but the Serpent, so 3-1 is as hard as it was)
      W('The Bone Tide', ['necromancer', 2], [['death_knight', 2], ['skeletons', 3], ['zombies', 3], ['skeleton_archers', 3], ['plague_bearer', 1]], 1, 1.26), // (30 Dec: zombies and archers of Tier 3: since the Undead rise with a little less health it was the easiest of the four, 83 % beaten; now 69, the others 64 - 76) (v0.9.211: 1.12 for 1.05, evened out with the Night Court) (v0.9.161: Tier 2: at Tier 3 he raises a dragon of bones as strong as a young one, and again and again; it stayed the hardest of all however weak he was himself. v0.9.171: zombies and plague bearer a tier down for his beam and the Pallbearer's longer reach)
      // (v0.9.211, user, 29 Dec: "The pallbearer in the night court boss 3-1 should be tier 3, so that boss has a t3 vampire and t3 pallbearer. Balance other bosses at this level accordingly": he was Tier 2, with a skeleton minotaur and spectres beside him)
      W('The Night Court', ['vampire', 3], [['death_knight', 3], ['wraith', 2], ['skeletons', 2]], 1, 0.85),
      // (user, 1 Jan: "Make the 3-1 serpent/hydra boss have only 1 hydra, left with the tier 3 one, and remove the rest of the units and replace them with dragonkind so the hydra gets the trait buff. Keep it at the same difficulty throughout these changes": a second Hydra and the
      // dead were with it until then. Seven kinds of Dragonkind, the third level of their bonus, and nobody of an epic's rank but the Hydra: the crown of bones is its own)
      W('The Styx Serpent', ['hydra', 3], [['drakebrute', 3], ['drake_rider', 2], ['wyrmsworn', 2], ['dragonfolk', 3], ['kobolds', 3], ['kobold_slingers', 3]], 1, 1.24),
      W('The Drowned Wood', ['shambling_mound', 3], [['flytrap', 2], ['bramble_lashers', 3], ['strangler_vine', 2], ['mandrake', 1], ['sporecaps', 2], ['sporecaps', 2]], 1, 1.24), // (as in 2-1; it was 0.9; v0.9.211: 1.08, it was the easiest of the four)
    ],
    [ // 3-2 Avernus Wastes (it was 3-1: one escort a tier up; the Black Wings bring a hellhound more as well)
      // (user, 31 Dec: "Lets have the the pits vanguard have a tier 2 pit fiend. Balance the rest of the team around it so that the fight is still a similar difficulty". It was led by a Horned Devil of Tier 3, x.85, with a chain devil more, glabrezu and dretches a tier higher:
      // 69 % beaten, .19 of health left, and now 67 %, .17; the other two .19 and .17. work/bal31, the same 36 teams)
      W("The Pit's Vanguard", ['pit_fiend', 2], [['glabrezu', 1], ['lemure', 2], ['horned_devil', 2], ['dretch', 2], ['imp', 2]], 1, 1),
      W('The Chained Host', ['chain_devil', 3], [['glabrezu', 2], ['lemure', 3], ['chain_devil', 1], ['stormhoof', 3], ['hellhound', 3], ['imp', 3]], 1, 0.8), // (31 Dec: the second chain devil was Tier 2, the first x.74, until chain devils and dretches grew stronger: .13 of health left before, .07 with that, .14 now)
      W('Black Wings Over Avernus', ['black_dragon', 2], [['dragonfolk', 3], ['wyrmsworn', 2], ['drakebrute', 3], ['kobolds', 3], ['hellhound', 3], ['imp', 3], ['hellhound', 3]], 1, 0.95),
    ],
  ];
  // which of the three waves this run meets at a stage: fixed by the run's seed (a reload never rerolls it)
  RN.bossWaveIdx = (st) => { const s = (RN.s && RN.s.seed) | 0; let h = (s ^ 0x9e3779b9) + st * 0x85ebca6b; h = Math.imul(h ^ (h >>> 16), 0x7feb352d); h = Math.imul(h ^ (h >>> 15), 0x846ca68b); h = (h ^ (h >>> 16)) >>> 0; const L = G.BOSS_WAVES[st]; return L && L.length > 3 && RN.s && RN.s.w4 && ((h >>> 9) & 3) === 3 ? 3 : h % 3; }; // (the fourth, plant-held waves of 1-1, 2-1 and 3-1: only in runs begun since they came, so a run under way keeps its boss)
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
    const wk = (card, k) => { if (k && k !== 1) card.wk = k; return card; };
    const army = layout(w.army.filter(([id]) => G.UNITS[id]).map(([id, tier], i) => ({ card: wk({ id, kind: 'unit', tier, uid: 'e' + i }, w.k) })));
    if (G.UNITS[w.boss[0]]) army.push({ card: wk({ id: w.boss[0], kind: 'unit', tier: w.boss[1], boss: true, uid: 'boss' }, w.kb), x: G.BOSS_X, y: 146 });
    return G.partAround(army);
  };

  // ---- the final boss (3-3): one of G.FINAL_BOSSES, drawn once per run; its army is of its own people ----
  const finals = () => (G.FINAL_BOSSES && G.FINAL_BOSSES.length ? G.FINAL_BOSSES : [{ id: 'miasmar', unit: 'miasmar', name: 'Miasmar the Plague' }]).filter((f) => G.UNITS[f.unit || f.id]);
  RN.finalBoss = () => {
    const L = finals(); if (!L.length) return null; const s = RN.s || {};
    let f = s.finalBoss && L.find((x) => x.id === s.finalBoss);
    if (!f) { f = L[G.finalPick(s.seed | 0, L.length)]; if (RN.s) RN.s.finalBoss = f.id; }
    return f;
  };
  G.finalBossArmy = (fb, st) => {
    if (fb && fb.army) return fb.army(st).filter((e) => e.card && G.UNITS[e.card.id] && (e.card.boss || G.UNITS[e.card.id].race === (fb.race || 'Demons'))); // (each of them is put where he hides nothing of his lord: js/finalboss.js FB.COURTS)
    // the default court: demons of the stage's budget, the boss behind them
    const EC = G.ENEMY_CURVE, d = st + 1; let budget = EC.base + d * EC.per; const army = []; let g = 0;
    const pool = Object.values(G.UNITS).filter((u) => !u.hidden && u.race === 'Demons' && u.rarity !== 'mythic' && u.rarity !== 'legendary');
    while (budget > 0.5 && g++ < 40) { const o = pool.filter((u) => u.cost <= budget + 0.5); if (!o.length) break; const u = RN.pick(o); budget -= u.cost;
      army.push({ card: { id: u.id, kind: 'unit', tier: Math.min(3, 1 + (RN.rnd() < d * EC.t2 ? 1 : 0) + (RN.rnd() < (d - EC.t3from) * EC.t3 ? 1 : 0)), uid: 'e' + army.length } }); }
    layout(army);
    const unit = fb ? fb.unit || fb.id : 'miasmar';
    if (G.UNITS[unit]) army.push({ card: { id: unit, kind: 'unit', tier: 1, boss: true, uid: 'boss' }, x: G.BOSS_X, y: 146 });
    return G.partAround(army);
  };
})();
