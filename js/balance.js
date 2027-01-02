// ===== WARCAMP — central balance overrides (v0.5) =====
// Loaded after every unit family file. Each entry overwrites fields on G.UNITS[id], so the family files keep their
// original numbers and every balance tweak lives in one place. Tuned from round-robin sims (see DESIGN.md).
(() => {
  const B = {
    // --- commons ---
    orc_axethrowers: { hp: 12, atk: 2.6 },
    skeleton_archers: { hp: 6, atk: 2, armor: 0 },
    elf_scouts: { hp: 8, atk: 2 },
    wild_boars: { hp: 14 },
    glade_sentinels: { hp: 14 },
    orc_drummers: { count: 2, hp: 18 },
    giant_rats: { count: 4, hp: 8, atk: 2.2 },
    goblin_stabbers: { hp: 12, atk: 3.2 },
    goblin_slingers: { hp: 7, atk: 2.5 },
    zombies: { hp: 15, atk: 2.5, speed: 24 },
    wolves: { hp: 11, atk: 3.4 },
    imp: { hp: 7, atk: 2.4 },
    hobbits: { hp: 13, atk: 2.5 },
    farmhands: { hp: 12, atk: 2.5 },
    giant_spiders: { hp: 13, atk: 2.6 },
    orc_grunts: { hp: 26 },
    // --- uncommons ---
    hobgoblins: { hp: 19, armor: 20 },
    elf_rangers: { atk: 3.6 },
    goblin_shamans: { hp: 17 },
    dire_wolves: { hp: 22, atk: 6 },
    clay_golem: { hp: 62, atk: 8 },
    hedge_witch: { hp: 30, atk: 6 },
    hellhound: { hp: 19 },
    worgs: { hp: 38 },
    orc_berserker: { hp: 52, atk: 11 },
    ogre: { hp: 56 },
    // --- rares ---
    earth_elemental: { hp: 115, armor: 30, tierMul: [0.86, 1.6, 2.5] }, // v0.9.15: rare T1 78%, then 68% with rocks to throw
    ice_golem: { hp: 85, armor: 25, tierMul: [0.87, 1.6, 2.5] }, // v0.9.15: rare T1 77%, then 65%
    stone_golem: { hp: 100, armor: 35, tierMul: [0.9, 1.6, 2.5] }, // v0.9.15: rare T1 78%
    goblin_stomper: { hp: 95, tierMul: [0.88, 1.6, 2.5] }, // v0.9.15: rare T1 80% (after its wider Piston Slam)
    forest_troll: { hp: 110, tierMul: [0.95, 1.6, 2.5] }, // v0.9.15: rare T1 64% once it could lift logs
    hill_giant: { tierMul: [0.94, 1.6, 2.5] }, // v0.9.15: rare T1 66-69%
    pyromancer: { hp: 40, atk: 8 },
    elf_shadowblade: { hp: 45, atk: 13 },
    elven_lifebinder: { hp: 65, atk: 9, tierMul: [1.25, 1.75, 3.3] }, // armor curve (v0.9.16): its T2+ armor blooms no longer stack allies to 90%; T3 45% → 23%, so stronger heals at T3 → 48%
    lightwarden: { tierMul: [1, 1.5, 2.8] }, // armor curve (v0.9.16): same story for its Sanctuary blessing; T3 49% → 13% at 1.72, 47% at 2.8
    goblin_chieftain: { hp: 85, atk: 12, tierMul: [1.22, 1.75, 2.6] }, // v0.9.15: rare T1 17%
    worg_riders: { hp: 70, atk: 12 },
    owlbear: { hp: 125, atk: 14 },
    drake_rider: { hp: 88 }, // (its kobold fights on once the drake falls)
    fire_elemental: { hp: 95 },
    // --- epics ---
    beholder: { hp: 110, atk: 12, tierMul: [1.2, 1.75, 2.0] }, // v0.9.15: the Evil Eye was weak at T1 (25%) and crushing at T3 (92%)
    mind_flayer: { hp: 120, atk: 13, tierMul: [1.32, 1.75, 2.45] }, // v0.9.15: T1 10% (T3 56%)
    archmage: { hp: 115, atk: 17 }, // v0.9.15: 14% / 20% (was 85 hp, 13 atk)
    vampire: { hp: 150, atk: 16, tierMul: [1, 1.65, 2.7] }, // v0.9.15: 23% / 15% (was 130 hp, 14 atk)
    wraith: { hp: 115, atk: 12 }, // epic since v0.9.13 (was an uncommon): an untouchable feeder, hovering out of most melee reach
    chain_devil: { hp: 200, atk: 17, tierMul: [1.08, 1.75, 3.05] }, // v0.9.15: 27% / 16% after its heavier whip timing
    cyclops: { hp: 300, tierMul: [0.94, 1.6, 2.8] }, // v0.9.15: T3 30% (T1 65%, then 73%)
    goblin_cannon: { tierMul: [1.06, 1.6, 2.3] }, // v0.9.15: epic T1 31% / T3 73% (default [1, 1.6, 2.5])
    giant_ape: { tierMul: [0.94, 1.6, 2.5] }, // v0.9.15: epic T1 72% (T3 50%)
    steel_construct: { hp: 220, armor: 40, tierMul: [0.82, 1.5, 2.5] }, // v0.9.15: T1 89% (T3 55%)
    fire_giant: { hp: 215, atk: 20, tierMul: [0.82, 1.5, 2.4] }, // v0.9.15: 86% / 63%
    war_elephant: { hp: 205, tierMul: [0.88, 1.45, 1.8] }, // v0.9.15: 73% / 79% (was [0.94, 1.55, 2.15]); its crew now dismounts too, so T3 trimmed further // (its howdah crew now jumps clear and fights on when it falls)
    lava_golem: { hp: 220, tierMul: [0.87, 1.55, 2.5] }, // v0.9.15: T1 74% (T3 54%)
    cerberus: { hp: 165, atk: 12.5 },
    frost_giant: { tierMul: [0.92, 1.6, 2.5] }, // v0.9.15: epic T1 71% (T3 50%)
    orc_shamans: { tierMul: [1.2, 1.75, 2.6] }, // v0.9.15: rare T1 20% // v0.9.15: 86% / 81% (was 200 hp, 15 atk)
    yeti: { tierMul: [0.9, 1.45, 1.95] }, // v0.9.15: 74% / 84%
    hydra: { tierMul: [0.95, 1.5, 2.05] }, // v0.9.15: T3 78% (T1 64%)
    deva: { hp: 170, atk: 16.5, tierMul: [1, 1.65, 2.75] }, // v0.9.15: 10% / 8% (was 130 hp, 13 atk)
    wyvern: { hp: 145, atk: 13.5 }, // v0.9.15: 26% / 24% (was 130 hp, 12.5 atk)
    // --- legendaries & mythics: v0.9.17 reset (BALANCE-LEAD; rules and sims in DESIGN.md) ---
    // The Goblin King's health is the standard (380) and tanky legendaries sit near 400; ranged < hybrid < melee in health.
    // Tier-ups add ~55% health and damage (x1.55 / x2.4); armor gains +5 a tier, more only where it makes sense (dragon scales,
    // the Colossus's plating). Wyrmlings are the weakest T1 legendaries and grow into strong adults (x1.6 a tier, thickening scales).
    // Mythics sit well above a legendary, no longer a T3 legendary at T1.
    red_dragon: { hp: 255, atk: 23, armor: 50, tierMul: [1, 1.5, 2.464], tierArmor: [0.52, 0.8, 1], tierHp: [1, 0.95, 1.477] },
    white_dragon: { hp: 255, atk: 33, armor: 50, tierMul: [1, 1.5, 2.8], tierArmor: [0.52, 0.8, 1], tierHp: [1, 0.95, 1.3] },
    green_dragon: { hp: 255, atk: 31, armor: 50, tierMul: [1, 1.5, 3.08], tierArmor: [0.52, 0.8, 1], tierHp: [1, 0.95, 1.182] },
    blue_dragon: { hp: 255, atk: 44, armor: 50, tierMul: [1, 1.5, 2.66], tierArmor: [0.52, 0.8, 1], tierHp: [1, 0.95, 1.368] },
    black_dragon: { hp: 255, atk: 47, armor: 50, tierMul: [1, 1.5, 2.884], tierArmor: [0.52, 0.8, 1], tierHp: [1, 0.95, 1.262] },
    goblin_king: { hp: 352, atk: 23.6, armor: 25, tierMul: [1, 1.48, 2.2], tierHp: undefined },
    colossus: { hp: 424, atk: 30, armor: 55, tierMul: [1, 1.714, 2.7], tierArmor: [1, 1.05, 60 / 55], tierHp: undefined },
    ent: { hp: 420, atk: 32, armor: 35, tierMul: [1, 1.7, 2.75], tierHp: undefined },
    storm_giant: { hp: 413, atk: 27.4, armor: 25, tierMul: [1, 1.777, 2.85], tierHp: undefined },
    planetar: { hp: 369, atk: 12.8, armor: 35, tierMul: [1, 1.588, 2.4], tierHp: undefined },
    spider_queen: { hp: 281, atk: 14, tierMul: [1, 1.567, 2.35], tierHp: undefined },
    pit_fiend: { hp: 320, atk: 8.8, tierMul: [1, 1.777, 2.85], tierHp: undefined },
    wyvern_rider: { hp: 230, atk: 9.9, tierMul: [1, 1.777, 2.85], tierHp: undefined },
    necromancer: { hp: 256, atk: 34 /* (36 until v0.9.170: his beam strikes sooner than the orb did) */, tierMul: [1, 1.48, 2.2], tierHp: undefined },
    elf_archmage: { hp: 230, atk: 18, tierMul: [1, 1.45, 2.1], tierHp: undefined },
    goblin_blimp: { hp: 280, atk: 39, armor: 15, tierMul: [1, 1.575, 2.437], tierHp: undefined },
    phoenix: { hp: 102, atk: 10.0, tierMul: [1, 1.72, 2.8], tierHp: undefined },
    purple_wurm: { hp: 1120, atk: 108, armor: 45, tierMul: [1, 1.55, 2.4], tierHp: undefined },
    goblin_mech: { hp: 950, atk: 58, armor: 45, tierMul: [1, 1.55, 2.4], tierHp: undefined },
    balor: { hp: 865, atk: 40.7, armor: 40, tierMul: [1, 1.5, 2.2], tierHp: undefined },
    solar: { hp: 790, atk: 68, armor: 40, tierMul: [1, 1.55, 2.4], tierHp: undefined },
    lich: { hp: 540, atk: 35, armor: 25, tierMul: [1, 1.7, 2.75], tierHp: undefined },
    // ===== /BALANCE-LEAD =====
    goblin_minion: { hp: 24, atk: 5, armor: 10 }, // the King's and Chieftain's summons
    warlock: { hp: 210, atk: 16, armor: 25, tierMul: [1.05, 1.7, 2.8] }, // (25 Dec: an epic orc now, up close: about even with the other epics one against one)
    // v0.9.9: druids were too strong (top of their rarity in 1v1s). Their beast forms are a little weaker than the real animal
    // (the Brown Bear is 50 hp, 7.4 attack, 15 armor, 1.2s swings after the solo bonus), and turning heals 35% of the form's
    // health instead of 50% (v0.9.109: the Shapeshifter bonus needs two of them now; what a single one had from it is its own: every one of them turns 15% sooner, and a druid heals 45%)
    druid_bear: { hp: 48, atk: 7, armor: 14, aspd: 1.25 },
    druid_stag: { hp: 76, atk: 10.5, armor: 14 }, // no plain stag unit: about 5% off its old numbers
  };
  G.BALANCE = B;
  for (const id of ['human_druid', 'elf_druid']) { const d = G.UNITS[id]; if (d && d.transform) d.transform = Object.assign({}, d.transform, { heal: 0.45, at: 0.5 }); } // (at 35% of its health, healing 50%, once)
  if (G.UNITS.werewolf) G.UNITS.werewolf.transform = Object.assign({}, G.UNITS.werewolf.transform, { at: 0.65 }); // (was half)
  for (const id in B) { const d = G.UNITS[id]; if (d) Object.assign(d, B[id]); }
  // ===== BALANCE-LEAD cross-tier pass =====
  // v0.9.17: a T3 card should almost always beat a T1 card of the next rarity up. These tier curves trim the T1s that
  // punched above it and lift the T3s that fell short (round-robin and cross-rarity sims in DESIGN.md).
  const XT = {
    gibbering_mouther: { tierMul: [1, 1.6, 2.5] },
    goblin_sneaks: { tierMul: [1, 1.6, 2.7] },
    hedge_witch: { tierMul: [1, 1.6, 2.7] },
    human_cleric: { tierMul: [1, 1.6, 2.7] },
    dretch: { tierMul: [1, 1.7, 3.0] },
    plague_bearer: { tierMul: [1, 1.7, 3.1] },
    air_elemental: { tierMul: [0.72, 1.5, 2.5] },
    spectre: { tierMul: [0.65, 1.5, 2.5] },
    draugr: { tierMul: [0.8, 1.55, 2.5] },
    fire_elemental: { tierMul: [0.9, 1.6, 2.5] },
    tempest_mage: { tierMul: [0.9, 1.65, 2.95] },
    lightwarden: { tierMul: [1, 1.6, 3.2] },
    pyromancer: { tierMul: [1, 1.65, 2.9] },
    stormhoof: { tierMul: [1, 1.65, 2.9] },
    orc_warchief: { tierMul: [1, 1.65, 2.85] },
    beholder: { tierMul: [0.98, 1.42, 1.6] }, // (v0.9.117, user 25 Dec: not too powerful. Was .95 / 1.65 / 2: duels among the epics 46 / 67 / 84%)
    cyclops: { tierMul: [0.8, 1.55, 2.8] },
    brood_wyrm: { tierMul: [0.82, 1.55, 2.7] },
    mind_flayer: { tierMul: [1.25, 1.8, 3.0] },
    goblin_gyrocopter: { tierMul: [1, 1.6, 2.75] },
    skeleton_dragon: { hp: 194, atk: 11.4 }, // (13.5 until v0.9.154: its breath lasts longer since it flies wider, js/battle.js G.BREATH_RUN)
    // (v0.9.154, user, 27 Dec: "Lets make the skeleton dragon the tier 3 necro summons have essentially the same power as the young dragons": 485 health like a Tier 2 dragon's, and as hard to beat; before 140 and 9)
    hound_rider: { tierMul: [1, 1.6, 2.7] },
    roc: { tierMul: [0.9, 1.6, 2.5] },
    goblin_pickpockets: { hp: 12, atk: 2.8, tierMul: [1, 1.6, 2.7] },
    camp_paymaster: { hp: 40, atk: 8, tierMul: [1, 1.65, 2.9] },
    orc_bounty_taker: { hp: 130, atk: 13 },
    goblin_moneylender: { hp: 72, atk: 11.5, tierMul: [1, 1.6, 2.7] },
    coin_baron: { hp: 240, atk: 20, tierMul: [1, 1.6, 2.7] },
    coinheart_golem: { hp: 450, atk: 31, armor: 35, tierMul: [1, 1.6, 2.7] },
  };
  for (const id in XT) { const d = G.UNITS[id]; if (d) Object.assign(d, XT[id]); }
  // ===== /cross-tier =====
  // ===== BALANCE-2 =====
  // v0.9.17 follow-up (BALANCE-2): within-rarity round robins at T1/T2/T3 for every rarity, the cross-rarity rule (a T3 beats a
  // T1 of the next rarity up), and the leftovers (Purple Wurm, Plague Bearer, Stormhoof, Spectre...). Sims in BALANCE_NOTES.md.
  // null deletes a property.
  const B2X = {
    plague_bearer: { dmgType: null, tierMul: [1, 1.737, 2.958] }, // its club blows were poison-typed, so poison-immune foes (undead, elementals, golems) took nothing: physical blows now, poison from its 50% onHit and Miasma
    purple_wurm: { onHit: { status: 'acid', dur: 3, power: 10, chance: 1 } }, // acid bites (armor-ignoring DoT + slow) instead of 35% poison: it lost to armored T3 legendaries (36%), now ~53%
    owlbear: { tierMul: [0.835, 1.392, 2.276] },
    hill_giant: { tierMul: [0.815, 1.442, 2.5] },
    giant_crocodile: { tierMul: [0.835, 1.334, 2.088] },
    giant_scorpion: { tierMul: [0.835, 1.459, 2.5] },
    forest_troll: { tierMul: [0.749, 1.154, 1.744] },
    skeleton_minotaur: { tierMul: [0.894, 1.51, 2.5] },
    glabrezu: { tierMul: [0.835, 1.394, 2.506] },
    orc_warchief: { tierMul: [1.109, 1.796, 2.85] },
    minotaur: { tierMul: [0.926, 1.537, 2.5] },
    worg_riders: { tierMul: [1.05, 1.678, 2.82] },
    goblin_stomper: { tierMul: [0.88, 1.553, 2.687] },
    elven_spellweaver: { tierMul: [1, 1.596, 2.498] },
    lava_golem: { tierMul: [0.727, 1.167, 1.887] },
    hydra: { tierMul: [0.794, 1.178, 1.712] },
    goblin_cannon: { tierMul: [1.269, 1.812, 2.3] },
    fire_giant: { tierMul: [0.721, 1.214, 2.005] },
    war_elephant: { tierMul: [0.961, 1.415, 2.041] },
    deva: { tierMul: [0.898, 1.494, 2.75] },
    mind_flayer: { tierMul: [1.25, 2.279, 3.341] },
    brood_wyrm: { tierMul: [0.82, 1.414, 2.391] },
    steel_construct: { tierMul: [0.82, 1.357, 2.203] },
    cyclops: { tierMul: [0.8, 1.382, 2.339] },
    yeti: { tierMul: [0.9, 1.338, 1.95] },
    orc_drummers: { tierMul: [1.124, 2.483, 4.491] },
    glade_sentinels: { tierMul: [1.197, 2.804, 5.378] },
    intellect_devourer: { tierMul: [0.902, 1.357, 2] },
    lemure: { tierMul: [1.197, 2.005, 3.292] },
    militia_archers: { tierMul: [0.835, 1.265, 1.88] },
    goblin_stabbers: { tierMul: [0.913, 1.408, 2.5] },
    orc_grunts: { tierMul: [0.869, 1.695, 3.242] },
    quasit: { tierMul: [0.835, 1.597, 2.993] },
    goblin_bombers: { tierMul: [1, 1.225, 1.472] },
    wolves: { tierMul: [1, 1.37, 1.841] },
    crossbowmen: { tierMul: [1, 2.081, 4.247] },
    elf_scouts: { tierMul: [1, 1.987, 3.87] },
    skeleton_archers: { tierMul: [1, 1.459, 2.088] },
    orc_axethrowers: { tierMul: [1, 1.459, 2.088] },
    animated_armor: { tierMul: [1, 2.092, 2.993] },
    kobold_slingers: { tierMul: [1, 1.446, 2.17], tierHp: [1.4, 1.11, 1.2] /* (v0.9.174, user, 28 Dec: "look into kobold slinger balance at all tiers": in armies they were in line, one to one the frailest shooters of all: 5 / 7 / 12 health, now 7 / 8 / 13) */ },
    human_cleric: { tierMul: [1.315, 1.975, 2.908] },
    hawk_riders: { tierMul: [0.599, 0.973, 1.548] },
    ogre: { tierMul: [0.769, 1.28, 2.088] },
    clay_golem: { tierMul: [0.835, 1.334, 2.088] },
    gibbering_mouther: { tierMul: [1.197, 1.862, 2.5] },
    hobgoblins: { tierMul: [1.075, 1.76, 2.824] },
    orc_berserker: { tierMul: [0.809, 1.365, 2.5] },
    boar_riders: { tierMul: [0.768, 1.354, 2.339] },
    human_druid: { tierMul: [0.733, 1.25, 2.088] },
    footmen: { tierMul: [1, 1.815, 3.23] },
    goblin_shamans: { tierMul: [1, 1.536, 2.312] },
    necromancer_adept: { tierMul: [0.916, 1.218, 1.588] },
    dragonfolk: { tierMul: [1, 1.657, 2.691] },
    tempest_mage: { tierMul: [0.9, 1.646, 2.95] }, // T1 sits between its rarity (~21%) and the cross rule (T3 uncommons win ~82%)
    pyromancer: { tierMul: [1, 1.778, 3.1] },
    stormhoof: { hp: 85, atk: 10.2, tierMul: [1, 1.68, 2.86] }, // a rare with uncommon stats (62 hp / 7.4 atk): T1 9% and T3 1% of its rarity
    werewolf_beast: { tierMul: [0.835, 1.334, 2.088] }, // the werewolf is tuned through its beast form (the villager turns at half health with full health)
    spectre: { tierMul: [0.743, 1.258, 2.088] }, // SPECTRE-AA drain-dip (it swoops to 7px to feed, so melee can hit it): the 0.65 T1 cut that compensated for untouchability is undone
    draugr: { tierMul: [0.736, 1.373, 2.51] }, // FROST_THAW left it 66%/71% of its rarity
    drake_rider: { tierMul: [0.929, 1.336, 2.5] },
    goblin_chieftain: { tierMul: [1.097, 1.706, 2.6] },
    lightwarden: { tierMul: [1, 1.798, 3.2] },
    stone_golem: { tierMul: [0.9, 1.451, 2.5] },
    ice_golem: { tierMul: [0.87, 1.545, 2.5] },
    water_elemental: { tierMul: [1, 1.646, 2.655] },
    giant_ape: { tierMul: [0.879, 1.433, 2.5] },
    frost_giant: { tierMul: [0.859, 1.48, 2.5] },
    horned_devil: { hp: 112, atk: 9.9, tierMul: [0.95, 1.82, 2.95] }, // it flies now (was 125 hp / 11 atk, T1 x1): out of reach of blades between its stoops, so about a tenth weaker for the same win rate
    cerberus: { tierMul: [1, 1.597, 2.5] },
    chimera: { tierMul: [1, 1.66, 2.7] },
    hobbits: { tierMul: [0.964, 1.442, 2.5] },
    giant_spiders: { tierMul: [1, 1.916, 3.883] },
    imp: { tierMul: [1, 1.336, 2.088] },
    goblin_slingers: { tierMul: [1, 1.597, 2.5] },
    elf_rangers: { tierMul: [0.872, 1.491, 2.5] }, // (25 Dec: a hunting hawk instead of Volley, js/units/rangerhawk.js, its strength in N there: 95 / 95 / 97% against the Elf Scouts, 52 / 51 / 56% among the uncommons)
    coin_baron: { tierMul: [1, 1.821, 3.25] }, // econ: weaker by design, T3 lifted toward the cross rule
    hound_rider: { tierMul: [1, 1.685, 3.25] },
    air_elemental: { tierMul: [0.95, 1.62, 2.95] }, // it hovered out of melee reach and never came down to strike (now it dives like any melee flyer), and its T1 Cyclone flung whole T3 uncommon squads
    wyvern_rider: { tierMul: [1, 1.778, 3.1] },
    coinheart_golem: { tierMul: [1, 1.816, 3.232] },
    phoenix: { tierMul: [0.92, 1.621, 2.8] },
    planetar: { tierMul: [0.951, 1.588, 2.4] }, // T1 72% of its rarity
    spider_queen: { tierMul: [0.892, 1.567, 2.35] }, // T1 72-74% of its rarity
    blue_dragon: { atk: 39, tierMul: [1, 1.692, 3.001], tierHp: [1, 0.842, 1.2128] }, // blue wyrmling 57% (wyrmlings stay the weakest T1 legendaries): T1 attack 44 → 39, T2/T3 attack and health unchanged
  };
  for (const id in B2X) { const d = G.UNITS[id]; if (!d) continue; for (const k in B2X[id]) { if (B2X[id][k] === null) delete d[k]; else d[k] = B2X[id][k]; } }
  // ===== /BALANCE-2 =====
  // ===== BALANCE-3 =====
  // v0.9.18 assassin rework (ASSASSIN-AUDIT): every Assassin-class unit now circles behind its mark and opens with a x3
  // backstab, so the two stalkers that gained most were trimmed back into their rarity's band (round robins in
  // BALANCE_NOTES.md, BALANCE-3): Brain Crawler 92/90/70% -> about 63/62/62% (T1/T2/T3), Dire Wolves 97/96/90% -> about
  // 60/65/65% (they were already 88% before the rework), and the Imp eased from 69-72% to about 69/64/53%. Giant Rats
  // (re-classed to Brawler) were trimmed from 83/79% to about 66/65% at T1/T2.
  const B3X = {
    intellect_devourer: { tierMul: [0.74, 1.13, 1.82] }, // was [0.902, 1.357, 2]
    dire_wolves: { tierMul: [0.685, 1.15, 2.06] }, // was the default [1, 1.6, 2.5]
    imp: { tierMul: [0.96, 1.12, 1.75] }, // was [1, 1.336, 2.088]; enemy imp swarms (7 bodies at T3) stalking the backline cost ~13 points in hell (stage 6) battles
    giant_rats: { tierMul: [0.83, 1.45, 2.5] }, // re-classed Assassin -> Brawler; it sat at 83/79% of the commons at T1/T2 (already so before the rework): about 66/65% now
  };
  for (const id in B3X) { const d = G.UNITS[id]; if (!d) continue; for (const k in B3X[id]) { if (B3X[id][k] === null) delete d[k]; else d[k] = B3X[id][k]; } }
  // ===== /BALANCE-3 =====
  // ===== DRAGON-BREATH =====
  // A strafing breath only burns a lone foe while it is ahead of the jaws, and the dragon is out of the fight for the
  // passes, turns and the flight back, so against a single foe the breath fell far behind simply biting (as low as a
  // quarter of the bite's damage over the same time). The foe a breather is after now takes the heart of the flame: its
  // direct breath damage is multiplied by the factor below (T1/T2/T3), set so that a fight with the breath deals about
  // 80-90% of the single-target damage per second of a fight without it. Everyone else in the cone takes the normal
  // breath, so the damage spread over a crowd rises only by the target's extra share. Tuned in BALANCE_NOTES.md (DRAGON-BREATH).
  G.BREATH_FOCUS = {
    red_dragon: [1.85, 3.1, 2.5], // (the five colours retuned with DRAGON-MELEE below: the bites were evened out)
    white_dragon: [1.7, 2.9, 1.45],
    green_dragon: [2, 3.4, 1.9],
    blue_dragon: [2.15, 3.6, 1.4],
    black_dragon: [2, 3.8, 1.85],
    skeleton_dragon: [1.8, 1.35, 1], // (raised at T3 by the Necromancer, where it already sat at about 0.87)
    // chimera: none; its burn carries the breath (about 0.81-0.95 of its bite already)
  };
  G.breathFocus = (u, T) => { const f = G.BREATH_FOCUS[u && u.def && u.def.id]; return f ? f[Math.max(1, Math.min(3, T || 1)) - 1] : 1; };
  // That made the breath a far better deal in a straight fight (dragons' duel scores vs their legendary peers rose 5-27
  // points), so the colours and tiers that overshot their bands give some attack back (attack only: health is held by
  // dividing tierHp by the same factor). Melee and breath both scale with attack, so the breath stays at ~85% of the bite.
  const DRAGON_ATK = { // T1 / T2 / T3
    white_dragon: [0.96, 1, 1],
    blue_dragon: [0.91, 0.8, 0.85], // (young blue still ~52%: the focused breath now wins its phoenix duel outright; deeper cuts barely move it)
    black_dragon: [0.935, 1, 0.9],
    red_dragon: [1, 1, 0.98],
  };
  for (const id in DRAGON_ATK) { const d = G.UNITS[id], a = DRAGON_ATK[id]; if (!d) continue; const m = d.tierMul || [1, 1.6, 2.5], h = d.tierHp || [1, 1, 1];
    d.tierMul = m.map((v, i) => Math.round(v * a[i] * 1e4) / 1e4); d.tierHp = h.map((v, i) => Math.round((v / a[i]) * 1e4) / 1e4); }
  // ===== /DRAGON-BREATH =====
  // ===== DRAGON-MELEE =====
  // The five colours bite about equally hard (the user: no large gap between the dragons' melee attacks): attack by tier and
  // health by tier below replace the tierMul / tierHp products above. What a colour lost or won in its jaws is in its breath
  // instead (G.BREATH_POWER x attack, statuses included). Measured in BALANCE_NOTES.md, DRAGON-MELEE.
  const DRAGON_MELEE = { // attack T1 / T2 / T3, health T1 / T2 / T3
    red_dragon: { atk: [30, 47, 88], hp: [255, 363, 928] },
    white_dragon: { atk: [33, 52, 95], hp: [255, 363, 928] },
    green_dragon: { atk: [31, 48, 88], hp: [255, 363, 928] },
    blue_dragon: { atk: [33, 52, 88], hp: [255, 363, 928] }, // (T3 was 95: 80-88% of the duels on the repainted pictures)
    black_dragon: { atk: [33, 51, 94], hp: [255, 363, 928] },
  };
  G.BREATH_POWER = {
    red_dragon: [1.25, 1.35, 0.85], // (T1 / T2 were 0.9 / 0.85: 19 / 16% of the duels once the others' new claws reached further)
    white_dragon: [0.85, 0.75, 0.75], // (was 0.96 / 0.95 / 0.97: 56 / 66 / 83%)
    green_dragon: [1.1, 1.02, 1.2],
    blue_dragon: [0.85, 1.03, 0.7], // (was 1.15 / 1.03 / 1.1: 59 / 44 / 88%)
    black_dragon: [1.7, 2, 1.6],
  };
  G.breathPower = (u, T) => { const f = G.BREATH_POWER[u && u.def && u.def.id]; return f ? f[Math.max(1, Math.min(3, T || 1)) - 1] : 1; };
  G.dragonMelee = (id, r) => { const d = G.UNITS[id]; if (!d) return; d.atk = r.atk[0]; d.hp = r.hp[0]; d.tierMul = r.atk.map((v) => v / r.atk[0]); d.tierHp = r.hp.map((v, i) => v / r.hp[0] / d.tierMul[i]); };
  for (const id in DRAGON_MELEE) G.dragonMelee(id, DRAGON_MELEE[id]);
  // ===== /DRAGON-MELEE =====
  // ===== ECON-BALANCE =====
  // Money units are there for the gold, not the fighting, so each should lose most of its duels with the non-money units
  // of its own rarity at the same tier (about 30-40% wins; round robins in BALANCE_NOTES.md, ECON-BALANCE). Only the
  // Orc Bounty Taker sat above that (about 46-48/40% at T1/T2): trimmed to about 38/34%. The rest already lose more often
  // than not (Pickpockets 36/31/27%, Paymaster 38/29/19%, Moneylender 29/23/25%, Coin Baron 18/24/29%, Coinheart Golem 21/29/22%).
  const ECX = {
    orc_bounty_taker: { tierMul: [0.95, 1.56, 2.5] }, // was the default [1, 1.6, 2.5]; T3 already sat at about 38-40%
    coinheart_golem: { hp: 315, atk: 40 }, // was 450 / 31 (user, 22 Dec: "less health"); the attack holds its duels at about 20%, where they were
  };
  for (const id in ECX) { const d = G.UNITS[id]; if (!d) continue; for (const k in ECX[id]) { if (ECX[id][k] === null) delete d[k]; else d[k] = ECX[id][k]; } }
  // ===== /ECON-BALANCE =====
  // ===== PLANTS =====
  // The plants against every other unit of their rarity at equal team size (both sides of the field, no money units): each tier
  // set to win about as often as the middle of its rarity (the healer and the mandrake a little less). Tables in BALANCE_NOTES.md.
  const PLX = {
    sproutlings: { tierMul: [1.045, 1.475, 2.4] }, // was [1.06, 1.6, 2.75]: 56 / 74 / 68%
    thistle_darts: { tierMul: [0.745, 1.41, 2.75] }, // was [0.9, 1.75, 3.2]: 84 / 84 / 76%
    gourd_guards: { tierMul: [0.99, 2.07, 3.42] }, // was [1.05, 1.95, 3.6]: 62 / 36 / 62%
    sporecaps: { tierMul: [0.95, 1.56, 2.66] }, // was [1.05, 1.8, 3.1]: 66 / 73 / 70%
    sunpetal: { tierMul: [0.99, 1.55, 2.33] }, // was [1.12, 1.85, 3.2]: 77 / 74 / 78%
    bramble_lashers: { tierMul: [1.04, 1.76, 3.04] }, // was [1.1, 1.9, 3.2]: 57 / 61 / 59%
    flytrap: { tierMul: [0.905, 1.57, 2.49] }, // was the default [1, 1.6, 2.5]: 77 / 56 / 50%
    strangler_vine: { tierMul: [1.02, 1.616, 2.8] }, // was the default: 43 / 47 / 29%
    prickleback: { tierMul: [0.98, 1.64, 2.725] }, // was the default: 51 / 42 / 37%
    mandrake: { tierMul: [1.2, 1.9, 2.75] }, // was the default: 19 / 7 / 27%; its scream hits harder too (G.MANDRAKE, js/units/plants2.js)
    shambling_mound: { tierMul: [0.927, 1.57, 2.8] }, // was the default: 69 / 52 / 37%
    ent: { hp: 430, atk: 34, tierMul: [1.015, 2, 3.285], tierHp: [1, 0.85, 0.8907] }, // 430 / 720 / 1239 health, 34 / 67 / 110 attack; was 420 / 714 / 1155 and 32 / 54 / 88: 44 / 33 / 25%
    gorgebloom: { hp: 1190, atk: 85 }, // (1260 / 94 until v0.9.214: user, 29 Dec "Balance gorgebloom": it won 75-79 % against the other mythics, one to one and in even armies; 53-54 % now)
  };
  for (const id in PLX) { const d = G.UNITS[id]; if (d) Object.assign(d, PLX[id]); }
  // ===== /PLANTS =====
  // ===== REACH =====
  // Melee reach follows the drawn strike since v0.9.30 (js/battle.js setReach). Units whose place in their rarity moved most at
  // equal team size, brought back (win rates T1 / T2 / T3 before -> after in BALANCE_NOTES.md, REACH).
  const RCX = {
    wolves: { tierMul: [0.92, 1.29, 1.4] }, // was [1, 1.37, 1.841]: 64 / 68 / 90%
    brown_bear: { tierMul: [1.1, 1.92, 2.92] }, // was the default: 31 / 17 / 19%
    brood_wyrm: { hp: 215, tierMul: [1, 1.63, 2.5], tierHp: [0.88, 0.94, 1] }, // was 250 health, [0.95, 1.55, 2.38], with the old breath (user, 26 Dec: far too much damage at Tier 3; js/units/celestial.js G.BROODWYRM)
    giant_crocodile: { tierMul: [0.825, 1.334, 2.088] }, // was 0.835 at T1: 69%
    storm_giant: { tierMul: [0.865, 1.51, 2.85] }, // was [1, 1.777, 2.85]: 70 / 78 / 55%
    spider_queen: { tierMul: [0.892, 1.49, 2.7] }, // was 1.567 at T2: 69%
  };
  RCX.goblin_king = { tierMul: [1, 1.5, 2.4] }; // (v0.9.89: 407 / 570 / 901 health and 28 / 40 / 63 attack -> 352 / 528 / 845 and 24 / 35 / 57, under the Storm Giant's) // was [1, 1.48, 2.2]: 31% at T1, 28% at T3
  Object.assign(RCX, { // measured again on the repainted pictures (22 Dec), whose claws, wings and clubs reach further
    goblin_chieftain: { tierMul: [1.07, 1.41, 2.28] }, // was [1.097, 1.706, 2.6]: 63 / 82 / 65%
    hill_giant: { tierMul: [0.76, 1.29, 2.32] }, // was [0.815, 1.442, 2.5]: 66 / 79 / 65%
    minotaur: { tierMul: [0.926, 1.64, 2.87] }, // was [0.926, 1.537, 2.5]: 57 / 35 / 21%
    wyvern: { tierMul: [0.92, 1.52, 2.4] }, // was the default: 69 / 63 / 60%
    yeti: { tierMul: [0.925, 1.43, 2.09] }, // was [0.9, 1.338, 1.95]: 42 / 35 / 35%
    fire_giant: { tierMul: [0.68, 1.19, 1.9] }, // was [0.721, 1.214, 2.005]: 65 / 56 / 62%
    planetar: { tierMul: [0.8, 1.41, 2.15] }, // was [0.951, 1.588, 2.4]: 78 / 66 / 70%
    wyvern_rider: { tierMul: [0.93, 1.61, 3.4] }, // was [1, 1.778, 3.1]: 59 / 63 / 34%
  });
  for (const id in RCX) { const d = G.UNITS[id]; if (d) Object.assign(d, RCX[id]); }
  // ===== /REACH =====
  // v0.9.1: at common and uncommon, squads (2+ bodies) outclassed single units of the same rarity (dire wolves shredding the
  // bear), so squads lose 5% health and attack and single units gain 5% (health to the nearest whole point, attack to 0.1)
  for (const id in G.UNITS) {
    const d = G.UNITS[id]; if (!d || d.hidden || d.enemyOnly || (d.rarity !== 'common' && d.rarity !== 'uncommon')) continue;
    const f = (d.count || 1) >= 2 ? 0.95 : 1.05; d.hp = Math.max(1, Math.round(d.hp * f)); d.atk = Math.round(d.atk * f * 10) / 10;
  }
  // v0.9.5: slow, heavy melee (single bodies that are flagged heavy or move at 22 or slower) got out-manoeuvred once archers
  // learned to kite and flyers to dive, so they start a little sturdier: +6% attack, +8% health (+12% for the slowest, speed 20 or less)
  G.HEAVY_BUFF = [];
  for (const id in G.UNITS) {
    const d = G.UNITS[id]; if (!d || d.hidden || d.enemyOnly || d.ranged || d.rarity === 'mythic' || d.rarity === 'legendary' || (d.count || 1) !== 1) continue; // (legendaries: v0.9.17 numbers are final)
    if (!d.heavy && !((d.speed || 99) <= 22)) continue;
    d.hp = Math.round(d.hp * ((d.speed || 99) <= 20 ? 1.12 : 1.08)); d.atk = Math.round(d.atk * 1.06 * 10) / 10; G.HEAVY_BUFF.push(id);
  }
  // ===== ECON-LOW ===== (v0.9.58; the last word on the money units' fighting stats, whatever is set above)
  // A money unit earns; it does not fight like a real one of its rarity, least of all tiered up. Card against card at the same rarity and tier
  // each now loses nearly always (0-6% won, was 12-35%; the Pickpockets still catch a lone caster at T1: 17%). Health and attack grow about
  // x1.55 and x2.35 with the tiers instead of up to x3.25. armyCost: what one counts for in an enemy army, brought down with its strength.
  const ELX = {
    goblin_pickpockets: { hp: 9, atk: 1.9, tierMul: [1, 1.55, 2.3], armyCost: 1 }, // was 11 / 2.7, x1.6 x2.7
    camp_paymaster: { hp: 18, atk: 3, tierMul: [1, 1.5, 2.2], armyCost: 1 }, // (v0.9.81, user: the ranged ones much weaker; was 36 / 7) was 42 / 8.4, x1.65 x2.9
    orc_bounty_taker: { hp: 112, atk: 10.5, tierMul: [1, 1.55, 2.3], armyCost: 2 }, // was 124 / 12 at T1, 325 / 33 at T3
    goblin_moneylender: { hp: 26, atk: 3.4, tierMul: [1, 1.5, 2.2], armyCost: 2 }, // (v0.9.81: was 54 / 7.6) was 72 / 11.5, x1.6 x2.7
    coin_baron: { hp: 70, atk: 7, tierMul: [1, 1.5, 2.2], armyCost: 2 }, // (v0.9.106, user: far too strong for one who earns) 70 / 105 / 154 health; was 160 / 248 / 376, 16 attack
    coinheart_golem: { hp: 250, atk: 32, tierMul: [1, 1.6, 2.5], armyCost: 4 }, // 250 / 400 / 625 health; was 315 / 572 / 1018
  };
  for (const id in ELX) { const d = G.UNITS[id]; if (d) Object.assign(d, ELX[id]); }
  // ===== /ECON-LOW =====
  // ===== v0.9.81: the three legendaries that fell behind (in 26 even armies x 2 sides they won 24 to 33% at Tier 1), and two weak Tier 3s =====
  { Object.assign(G.UNITS.phoenix, { hp: 145, atk: 10.5 }); /* (was 102 / 10: it burned out before its flames had told) */ const TM = { phoenix: [1.08, 1.95, 3.4], pit_fiend: [1.2, 2.15, 4.2], planetar: [1, 1.9, 2.45], spider_queen: [0.94, 1.64, 3.15], colossus: [1.02, 1.85, 3.35] }; for (const id in TM) if (G.UNITS[id]) G.UNITS[id].tierMul = TM[id]; }
  // ===== v0.9.81: duels of every unit against its whole rarity, with the trait each switches on by itself (traits/solo.js): two that won too many =====
  if (G.UNITS.wyrmsworn) Object.assign(G.UNITS.wyrmsworn, { hp: 52, atk: 7.6 }); // 100% (a pair of 60 / 8.3 against single bodies of about 100)
  G.UNITS.ogre.tierMul = [0.755, 1.215, 2.14]; // (Giants' own +20% health: 77% at Tier 1. v0.9.244, user: "look into ogre balance": was .71 / 1.28: Tier 1 won 36% of its duels and 33% in armies, Tier 2 62 / 67%; with its smash, js/units/giants.js, now 58 / 48 and 52 / 61, Tier 3 60 / 53)
  // ===== v0.9.82: whoever heals others with its ability is worth two and should lose a little more than it wins one against one (about 40 to 45% inside its rarity;
  // traits/healers.js; user, 23 Dec). What they heal is as it was, only their own health and attack came down; the Deva heals others more (30 -> 40%, T3 18 -> 30%) and itself less (half) =====
  { const TM = { deva: [0.85, 1.45, 2.55], goblin_shamans: [1, 1.34, 1.7], plague_bearer: [1, 1.66, 2.36], human_druid: [0.733, 1.2, 1.62], goblin_chieftain: [1.03, 1.43, 2.04], planetar: [1, 1.74, 2.36] }; for (const id in TM) if (G.UNITS[id]) G.UNITS[id].tierMul = TM[id]; }
  // the Planetar strikes harder and mends less (js/units/celestial.js G.PLANETAR, sweepAs): was hp 369, atk 12.8, armor 35, smite x2.4, heals 12 / 12 / 20%
  if (G.UNITS.planetar) Object.assign(G.UNITS.planetar, { hp: 325, atk: 21, armor: 30 });
  // ===== v0.9.81: every money unit takes one more of the team (user, 23 Dec); what an enemy army pays for one stays =====
  for (const id in G.UNITS) { const d = G.UNITS[id]; if (d.econ && !d.enemyOnly) { d.armyCost = d.armyCost || d.cost; d.cost += 1; } }
  // every epic starts at 4 (user, 31 Dec: 4-5-6 for all of them; eighteen started at 5). Their numbers for it: at the end of this file
  for (const id in G.UNITS) { const d = G.UNITS[id]; if (d.rarity === 'epic' && !d.econ && !d.enemyOnly && d.cost === 5) { d.cost = 4; d.armyCost = d.armyCost || 5; } } // (an enemy army pays for them what it always did)
  if (G.UNITS.coinheart_golem) G.UNITS.coinheart_golem.cost = 4; // (user, 30 Dec: "Coinheart should be 4 - 5 - 6 for team size": it was 3 / 4 / 5; nothing else of it changes)
  // ===== THE FINAL BOSSES, both forms: [health, attack] as they stand on the field. v0.9.172 (user, 27 Dec: "make their base stats what your 'balance' changes are, so they dont have a 'xxx -> xxx' in their stats (unless its due to a team
  // comp difference)"): until then these were seven factors one on top of the other (here, a boss's x1.25 / x1.15 in js/battle.js, TUNE.hp2 / atk2 in each one's own file), and the card said the one and the field the other. Now nothing is
  // added to them (js/battle.js makeUnit: def.emperor). "Balance the final bosses to be about as strong as vexhara currently is": measured with work/comp (the same teams against all four), see BALANCE_NOTES.md.
  // (v0.9.211, user, 29 Dec: "Remove the fear of the crown passive that the final bosses have": whoever fought for no team did less to them and was hurt more by them. Their own strength does it now) =====
  // v0.9.211 (user, 29 Dec: "Lets make the 2nd forms of the final bosses have 25% more hp, and then balance all of them ... You can choose the hardest boss as the one to balance the others around"; then their courts, js/finalboss.js FB.COURTS): the last forms
  // were 1120 / 1020 / 1339 / 1490 health. Omvara, with her crown and her dragons the hardest by far, has only those 25 % more; the other three were lifted to her, the same teams against all four (were 1590 / 54, 6.7; 1430 / 64, 14.3; 1354 / 52.3, 23.1)
  G.EMPERORS = { miasmar: [2160, 97.8], miasmar_unmasked: [1850, 10.9], vharzul: [975, 60.6], vharzul_reforged: [825, 12.1], chain_queen: [1185, 62], chain_queen2: [1320, 24.3], omvara: [1635, 96.5], omvara_unbound: [1930, 117.5] }; // (v0.9.216: all four to the average they had as a group, 25 % of finished teams; before 28 / 23 / 31 / 18. User, 29 Dec)
  for (const id in G.EMPERORS) { const d = G.UNITS[id]; if (d) { d.emperor = true; [d.hp, d.atk] = G.EMPERORS[id]; d.tierMul = [1, 1, 1]; } }
  // ===== v0.9.91: Tier 3 skeletons, warriors and archers, no longer stand out among the Tier 3 commons (user, 24 Dec: traits/commons.js, the same teams with one card swapped: 64 and 70% won,
  // 77 and 81% with another Undead beside them; the commons' average 57) =====
  G.UNITS.skeletons.tierMul = [1, 1.55, 2.1]; G.UNITS.skeleton_archers.tierMul = [1, 1.459, 1.75];
  // v0.9.92: the Wolves' howl was stronger than the War-Drummers' drums (user, 24 Dec); now it is weaker, and they bite a little harder for it (js/units/beasts.js AB.howl)
  G.UNITS.wolves.tierMul = [0.95, 1.38, 1.62];
  // ===== the Wyvern Rider gives ground and comes in again, the Wyrmsworn fly (user, 24 Dec): both back to where they were before, in duels and in even armies (work/flight/bal.sh) =====
  if (G.UNITS.wyvern_rider) Object.assign(G.UNITS.wyvern_rider, { tierMul: [0.92, 1.62, 3.28], tierHp: [1, 0.84, 1] }); // was [0.93, 1.61, 3.4]
  if (G.UNITS.wyrmsworn) Object.assign(G.UNITS.wyrmsworn, { hp: 40, atk: 7.4, tierMul: [1, 1.8, 3.03] }); // was 52 / 7.6, x3.25 at Tier 3 (they hit about as hard as before: what the wings are worth is paid in health)
  // ===== v0.9.126: the Giant Ape a touch weaker at every tier (user, 26 Dec: he seems strong). In the fights of a run he is, with Cerberus, the best of the epics tried (slot/slot.js: +41, others +25 to +33); in even mixed
  // armies he is average (species/evalmix.py: -5), so no more than 3% =====
  if (G.UNITS.giant_ape) G.UNITS.giant_ape.tierMul = [0.842, 1.39, 2.34]; /* (v0.9.150, with the new mana: [0.853, 1.39, 2.425]) */ // was [0.879, 1.433, 2.5]
  // ===== v0.9.127 (user, 26 Dec: "rebalance ... look into species team buffs / nerfs ... 1v1's balanced similarly"): shares on health and attack by tier, for who stood out in 2,000 fights of MIXED armies (work/species, evalmix.py):
  // the weak ones up, the strong ones down; whoever was strong by what it does to MANY (healers, the Storm Giant, the Evil Eye, the Mindspinner) got that part of its gift cut instead, so that it stays the same one to one =====
  const REB = G.REB127 = {
    vampire: [1.069, 1.112, 1.117], elf_shadowblade: [1.109, 1.186, 1.214], wyvern_rider: [1.193, 1.204, 1.297], chain_devil: [1.061, 1.071, 1.372], steel_construct: [1.081, 1.057, 1.11], goblin_blimp: [1.05, 1.27, 1.36], horned_devil: [1.02, 1.06, 1.08], goblin_king: [1.114, 1.092, 1.166],
    earth_elemental: [1.094, 1.033, 1.135], intellect_devourer: [0.95, 0.98, 1.02], minotaur: [1.03, 1, 1.132], hellhound: [1.02, 1.02, 1.12], clay_golem: [1.006, 0.94, 1.158], sporecaps: [1.03, 1.08, 1.11], phoenix: [0.95, 0.941, 0.987], bone_colossus: [1, 1.06, 1.038], colossus: [1, 1, 1.028],
    green_dragon: [1.146, 1.179, 1.02], black_dragon: [1.05, 1, 1], white_dragon: [1.05, 1.04, 1], red_dragon: [1.082, 1.06, 1], kobolds: [1, 1, 1.045], lemure: [1, 1, 1.08], animated_armor: [1, 1, 1.08], stone_golem: [1.001, 1.009, 1.02], air_elemental: [1.04, 1.09, 1.04], stormhoof: [1.02, 1.123, 1.113],
    shambling_mound: [1, 1.08, 1.05], lava_golem: [1.02, 1.02, 1.113], chimera: [0.967, 1.04, 1.06], death_knight: [1.051, 1.125, 1.285], drake_rider: [1, 1, 1.07], giant_scorpion: [1.082, 1.102, 1.061], owlbear: [0.955, 1.013, 1.008], giant_crocodile: [1, 1.03, 1.04], draugr: [1, 1, 1.008], brown_bear: [1.06, 1, 1],
    goblin_bombers: [1, 0.874, 0.804], wyrmfiend: [0.979, 0.976, 0.956], frost_giant: [1, 0.95, 0.93], blue_dragon: [0.941, 0.893, 0.822], thorn_mother: [0.965, 0.959, 0.911], roc: [1, 0.874, 0.98], moonstag: [0.893, 1.03, 1], primordial: [0.95, 1, 1], eagle_knight: [0.987, 0.926, 0.948], tempest_mage: [1, 0.95, 0.95],
    wraith: [0.97, 1, 0.97], storm_giant: [0.88, 0.878, 0.865], mind_flayer: [1.12, 0.988, 0.829], war_elephant: [1.071, 1.092, 1.124], elf_scouts: [1.1, 1.08, 1.08], hobgoblins: [1.05, 1.113, 1.217], elf_outrider: [1.071, 1.091, 1.071], deva: [0.969, 0.979, 0.969], orc_warchief: [1, 0.997, 1.018],
    elven_spellweaver: [1, 1, 0.95], water_elemental: [1, 0.987, 1.02], hound_rider: [0.93, 1, 1], yeti: [0.966, 1.02, 1.02], archmage: [1, 0.97, 0.96], elven_lifebinder: [0.81, 0.828, 0.828], beholder: [0.893, 0.874, 0.778], orc_shamans: [0.941, 0.921, 0.875], warlock: [1, 1, 0.95], strangler_vine: [1.082, 1.103, 1.06],
    skeleton_minotaur: [1, 1.05, 1.07], goblin_cannon: [1.03, 1, 1.06], human_cleric: [1, 0.93, 0.95], black_orc: [1.02, 1.02, 1.06], gibbering_mouther: [1.026, 1, 0.989], cerberus: [1, 1, 0.96], quasit: [1, 1.08, 1.08], elf_archmage: [0.97, 0.97, 0.97], spectre: [0.921, 0.97, 0.883], necromancer: [1.06, 1, 1],
    goblin_chieftain: [1.1, 1.12, 1.25], hydra: [1.06, 1.05, 1.02], werewolf: [1.02, 1.05, 1.04], dragon_hermit: [1, 0.96, 0.95], goblin_shamans: [0.95, 0.93, 0.95], orc_drummers: [1.02, 1, 0.95],
  };
  // ===== v0.9.247 (user, 31 Dec: "look at skull hermit balance"): the Skull Hermits won 68 / 72 / 79 % of their duels, yet with an army they were dead after two to five seconds, before any of them had sipped a penny's worth of mana: 17 / 35 / 40 % of even armies, the worst of
  // all commons. Now nobody minds an old skull until it bites (they are stealthy, def.rogue), their bite from behind does half as much again instead of three times as much (def.backstab), and they are weaker for it: duels 58 / 48 / 47 %, armies 46 / 53 / 65 % =====
  REB.intellect_devourer = [0.95 * 0.92, 0.98 * 0.7, 1.02 * 0.5];
  if (G.UNITS.beholder) G.UNITS.beholder.tierHp = [1.2, 1.6, 2.3]; if (G.UNITS.mind_flayer) G.UNITS.mind_flayer.tierHp = [1, 1.1, 1.3]; // (seldom struck in an army, where its rays were too much; one to one they need the health)
  for (const id in REB) { const d = G.UNITS[id]; if (d) d.tierMul = (d.tierMul || [1, 1.6, 2.5]).map((m, i) => Math.round(m * REB[id][i] * 1000) / 1000); }
  // ===== summons as strong as the creature they are (user, 26 Dec: "Goblin kings units are too strong. They're goblins after all. Same with king of the undead's initial skeleton summons"): tier by tier the numbers of ONE of the pack one can buy =====
  const LIKE = G.SUMMON_LIKE = { goblin_minion: 'goblin_stabbers', goblin_archer: 'goblin_slingers', skeleton_minion: 'skeletons' };
  for (const id in LIKE) { const d = G.UNITS[id], o = G.UNITS[LIKE[id]]; if (!d || !o) continue; const q = [1, 2, 3].map((t) => G.tierStats(o, t)); d.hp = q[0].hp; d.atk = q[0].atk; d.armor = q[0].armor; d.tierMul = q.map((s) => s.atk / q[0].atk); d.tierHp = q.map((s) => (s.hp / q[0].hp) / (s.atk / q[0].atk)); d.tierArmor = undefined; }
  // ===== v0.9.84: the most a unit of rare rarity or below can heal on ONE body in ONE cast, when its ability heals a share of someone's health (user, 23 Dec: such shares
  // are far too strong on tanks of many hundred health). By tier 1 / 2 / 3; 0: it heals nothing at that tier. v0.9.85 (user, 24 Dec): twice what it was at first, 36 / 60 / 96 for the Goblin Shaman, so that only the really big ones meet it.
  // js/battle.js mend / mendOver hold everyone to it (what mends over time counts in full), and the ability's text says it (G.abDesc). =====
  // v0.9.127: a quarter less for the six healers of others below (they gave their side 11 to 24 points more than any other unit of their rarity).
  G.HEAL_MAX = {
    // healers of others
    goblin_shamans: [36, 48, 76], human_cleric: [48, 68, 104], sunpetal: [40, 60, 92], human_druid: [24, 40, 64], plague_bearer: [0, 0, 64], hobgoblins: [0, 0, 48], orc_drummers: [0, 0, 36], orc_grunts: [0, 0, 40],
    orc_shamans: [40, 60, 88], goblin_chieftain: [0, 72, 116], elven_lifebinder: [40, 58, 84], water_elemental: [48, 80, 128], lightwarden: [40, 58, 86], orc_warchief: [0, 0, 100], elf_druid: [0, 52, 88], merfolk_tidecaller: [0, 0, 88], siren: [0, 0, 72],
    // those who mend themselves (hobbits and the Clay Golem share at Tier 3)
    hobbits: [16, 28, 48], skeletons: [12, 20, 28], lemure: [16, 30, 48], imp: [0, 0, 16], sproutlings: [16, 28, 44], glade_sentinels: [10, 18, 30], goblin_sneaks: [0, 12, 20], goblin_pickpockets: [0, 10, 16], brown_bear: [0, 0, 96], druid_bear: [0, 0, 72],
    clay_golem: [50, 92, 170], forest_troll: [92, 180, 320], elf_shadowblade: [0, 40, 64],
  };
  const HEALS_MANY = new Set(['goblin_shamans', 'human_druid', 'plague_bearer', 'hobgoblins', 'orc_drummers', 'orc_grunts', 'orc_shamans', 'goblin_chieftain', 'elven_lifebinder', 'water_elemental', 'lightwarden', 'orc_warchief', 'elf_druid', 'merfolk_tidecaller', 'siren']);
  // (one that heals only itself and could never reach its ceiling does not mention it)
  G.abDesc = (def, tier = 1) => { const m = G.HEAL_MAX[def.id], v = m && m[tier - 1], many = HEALS_MANY.has(def.like || def.id) || (tier >= 3 && (def.id === 'human_cleric' || def.id === 'hobbits' || def.id === 'clay_golem')) || (tier >= 2 && def.id === 'sunpetal'); return (def.ability.at ? def.ability.at(tier) : def.ability.desc) + (v && (many || v < G.tierStats(def, tier).hp) ? ` Heals at most ${v} health${many ? ' each' : ''}.` : ''); };
  // ===== v0.9.131 (user, 26 Dec: "Ensure pallbearer (and all new units) actually animate properly and their attacks have purpose. Pallbearer doesnt use sword as of now"): their thirteen pictures of a blow went by in a quarter of a second,
  // a dagger's time, and the great sword was never seen. Now each has the time its weapon needs (js/battle.js blowOf: [till it lands or flies, following through, 1: quicker the faster it strikes]); how often they strike is as it was =====
  const BLOWS = { death_knight: [0.3, 0.38], glabrezu: [0.27, 0.34], brood_wyrm: [0.26, 0.34], undefeated: [0.24, 0.32], fourarm: [0.24, 0.32], bone_colossus: [0.32, 0.4], colossus: [0.34, 0.48], primordial: [0.32, 0.4], drakebrute: [0.22, 0.3], basilisk: [0.24, 0.32], wyrmsworn: [0.17, 0.26], facetaker: [0.19, 0.26], intellect_devourer: [0.15, 0.21], phoenix: [0.17, 0.25], balor: [0.2, 0.14] },
    SHOTS = { death_knight: [0.22, 0.3], mind_flayer: [0.24, 0.36], wyrmfiend: [0.2, 0.28], siren: [0.2, 0.3], spectre: [0.18, 0.26], phoenix: [0.3, 0.36] };
  if (G.UNITS.phoenix) { const P = G.UNITS.phoenix; P.tierMul = P.tierMul.map((v, i) => +(v * [1.06, 1.045, 1.04][i]).toFixed(3)); } // (v0.9.137: it stoops with its talons too now, and comes within reach for it: a little tougher and stronger for that; duels 55 -> 54 %, armies 48 -> 43 % before this)
  if (G.UNITS.colossus) { const C = G.UNITS.colossus; C.tierMul = C.tierMul.map((v, i) => +(v * [1.025, 1.015, 1.025][i]).toFixed(3)); } // (the Colossus: his blows and his slam take the time his hammer needs now, which cost him 3 to 5 duels in a hundred: a little stronger for that)
  for (const id in BLOWS) if (G.UNITS[id] && !G.UNITS[id].blow) G.UNITS[id].blow = BLOWS[id].concat(1); for (const id in SHOTS) if (G.UNITS[id]) G.UNITS[id].shotBlow = SHOTS[id].concat(1);
  // ===== v0.9.132: the Solar goes in with its greatsword where that does more (js/battle.js hyWeigh; user, 26 Dec), and cleaves: that made it win more, so it is a little lighter for it (duels 79 -> 88, armies 66 -> 76 before this) =====
  if (G.UNITS.solar) { G.UNITS.solar.hp = Math.round(G.UNITS.solar.hp * 0.95); G.UNITS.solar.atk = Math.round(G.UNITS.solar.atk * 0.93 * 10) / 10; }
  // ===== v0.9.134: blows begin where the pictures meet (js/reach.js): two with short arms for their size have to walk farther up to the great ones, and get a little for it (duels: Cyclops 63 -> 54, Orc Warchief 43 -> 35) =====
  for (const [id, h, a] of [['cyclops', 1.03, 1.03], ['orc_warchief', 1.04, 1.04]]) if (G.UNITS[id]) { G.UNITS[id].hp = Math.round(G.UNITS[id].hp * h); G.UNITS[id].atk = Math.round(G.UNITS[id].atk * a * 10) / 10; }
  // ===== v0.9.135 (user, 26 Dec: "Summoner trait should start at 2, not 1. Ensure to rebalance summoners after this change"): one alone no longer has +30% on what it calls. What they call stays what it is
  // (goblins as goblins, skeletons as skeletons); they themselves, or how soon they call again, make up for it. By tier: [health and attack], and the mana of the ability =====
  { const SUM = { necromancer_adept: [[1.15, 1.16, 1.2], 38], goblin_blimp: [[1.06, 1.08, 1.05]], soulmonger: [[1.12, 1.12, 1.08]], spider_queen: [[1.08, 1.05, 1.06]] /* (T3 was 1.13, 28 Dec) */, necromancer: [[1.13, 1.12, 1.16], 62], goblin_king: [[1, 1, 1], 40] }; /* (38 until v0.9.153: he called every four or five seconds) */
    for (const id in SUM) { const d = G.UNITS[id], [m, mana] = SUM[id]; if (!d) continue; d.tierMul = (d.tierMul || [1, 1.6, 2.5]).map((v, i) => Math.round(v * m[i] * 1000) / 1000); if (mana) d.ability.mana = mana; } }
  if (G.UNITS.necromancer) G.UNITS.necromancer.tierHp = [0.95, 0.9, 0.82]; // (v0.9.154, user, 27 Dec: "Lower the undead kings hp a little as balance", for the Tier 3's Skeleton Dragon, which is as strong as a young dragon now: 304 / 447 / 653 health -> 289 / 403 / 535)
  { const d = G.UNITS.fourarm; if (d) d.tierMul = (d.tierMul || G.TIER_MUL || [1, 1.6, 2.4]).map((v, i) => Math.round(v * [0.97, 0.967, 1.02][i] * 1000) / 1000); } // (v0.9.137: his leap drags flyers down now, and he won 59 % of his duels for 43 % before; Tier 3 .96 -> .99 on 28 Dec, user: "Don't nerf him at all, but see if he needs any buffs": his Tier 3 won 51 % of its duels, the others 61 %; now 62 %; and a little more on all three since v0.9.182, for the time he takes to walk up to those he grabs)
  // ===== v0.9.137 (user, 26 Dec: "Make it so the mindspinner can take control / puppet the enemy with his ability. Balance accordingly. Ensure it's not crazy strong 1v1"): he has puppets from Tier 1 on now, and is himself the weaker for it there. By tier: health and attack =====
  { const d = G.UNITS.mind_flayer, m = [0.84, 0.98, 1]; if (d) { d.tierMul = d.tierMul.map((v, i) => Math.round(v * m[i] * 1000) / 1000); d.tierHp = [1.28, 1.12, 1.3]; } }
  // ===== v0.9.142 (user, 26 Dec: "Ensure that dragon's are still generally winning most of their matchups. If you need to have dragons at 1k hp at tier 3, that is ok. Also ensure all dragons generally have the same stats again. The blue dragon
  // seems to have less hp"; "around 60-65%" at Tier 3): the touches above had pulled the five colours apart (blue 240 / 324 / 763 health, green 292 / 428 / 946). One body for all five again, health, bite and scales; what sets a colour apart is its
  // breath (G.BREATH_POWER) =====
  G.DRAGON_BODY = { hp: [265, 485, 1000], atk: [33, 56, 97] }; // (v0.9.144, user 26 Dec: "dragon wyrmlings should be weaker than the normal tier 1 legendary. Tier 2 dragons should be pretty much in-line with other tier 2 legendaries, and then tier 3 should be the same as they currently are")
  Object.assign(G.BREATH_POWER, { blue_dragon: [1.1, 0.93, 1.1], green_dragon: [1.1, 1.18, 1.35], black_dragon: [2, 1.55, 1.85], red_dragon: [1.35, 1.13, 0.9], white_dragon: [0.8, 0.7, 0.72] });
  for (const id of ['red_dragon', 'white_dragon', 'green_dragon', 'blue_dragon', 'black_dragon']) if (G.UNITS[id]) G.dragonMelee(id, G.DRAGON_BODY);
  // v0.9.155 (user, 27 Dec: "so that they can use their breath attack more often / longer"): the first breath came at 12 to 17 s, and in half of the fights at Tier 3 never. 55 mana for 70; how they fly it: js/battle.js G.BREATH_RUN. The flame burns a third longer now and they are out of reach the while (duels +18 points), so it is less fierce; before: blue 1.1 / .93 / 1.1, green 1.1 / 1.18 / 1.35, black 2 / 1.55 / 1.85, red 1.35 / 1.13 / .9, white .8 / .7 / .72
  Object.assign(G.BREATH_POWER, { blue_dragon: [0.95, 0.55, 0.72], green_dragon: [0.95, 0.77, 0.85], black_dragon: [1.4, 0.9, 1], red_dragon: [0.92, 0.64, 0.5], white_dragon: [0.58, 0.4, 0.45] });
  for (const id of ['red_dragon', 'white_dragon', 'green_dragon', 'blue_dragon', 'black_dragon']) if (G.UNITS[id]) G.UNITS[id].ability.mana = 55;
  // v0.9.173 (user, 28 Dec: "Abberations mana drain should be capped after a certain amount of time when hitting the same exact unit over and over, so that in a 1v1 the other unit gets to cast at least once. rebalance accordingly"): G.SAP, js/battle.js.
  // What they lost by it they have in health and attack, so that they win about as often one to one as before (work/sapduel.js)
  { const M = { gibbering_mouther: [1.08, 1.09, 1.13], beholder: [1.13, 1.07, 1.22], brood_wyrm: [1.12, 1.13, 1.16], mind_flayer: [1.12, 1.12, 1.15] }; for (const id in M) { const d = G.UNITS[id]; if (d) d.tierMul = (d.tierMul || [1, 1.6, 2.5]).map((v, i) => Math.round(v * M[id][i] * 1000) / 1000); } }
  // v0.9.142 (user, 26 Dec): the Orc Warlock flies and throws orbs now, and won far more for it (duels 63 -> 78 %, armies 52 -> 59): a little lighter, most of all at Tier 1. (v0.9.143: he no longer flies off from a single foe, and got some of it back)
  { const d = G.UNITS.warlock, m = [0.875, 0.915, 1]; if (d) d.tierMul = (d.tierMul || [1, 1.6, 2.5]).map((v, i) => Math.round(v * m[i] * 1000) / 1000); }
  // v0.9.175 (user, 28 Dec: "Look into hound rider balance", "look into horned devil balance"): one to one the Hellhound Rider won 58 / 66 / 73 % by tier and 62 / 67 % of his armies' fights from Tier 2 on; the Horned Devil 7 / 23 / 32 % one to one and
  // 18 / 33 / 37 % in armies: the weakest epic of all, most of all at Tier 1 (work/sapduel.js, work/species/swap.js)
  { const M = { horned_devil: [1.24, 1.17, 1.165], hound_rider: [0.985, 0.945, 0.905], hound_rider_foot: [0.985, 0.945, 0.905] }; for (const id in M) { const d = G.UNITS[id]; if (d) d.tierMul = (d.tierMul || [1, 1.6, 2.5]).map((v, i) => Math.round(v * M[id][i] * 1000) / 1000); } }
  // ===== v0.9.176 (user, 28 Dec: "Lets give some more love to mage, giving them a trait starting at 2 instead of 1, and it going 2 - 3 - 4. Balance current mages with this in mind, as they currently are trait buffed at 1 unit"): one alone had +25% ability power
  // and began with 30% of its mana. The power is in its ability itself now (def.pow), and it costs less mana, so that a lone one is as good as before =====
  for (const id in G.UNITS) { const d = G.UNITS[id]; if (d.cls !== 'mage') continue; d.pow = 1.25; if (d.ability && d.ability.mana) d.ability.mana = Math.round(d.ability.mana * 0.85); }
  // (the two weakest of them, the Wyrmfiend and the Mandrake, won 30 and 19 % one to one and 33 and 29 % in armies: tougher and stronger for it)
  { const M = { wyrmfiend: [1.12, 1.15, 1.12], mandrake: [1.05, 1.08, 1.16] }; for (const id in M) { const d = G.UNITS[id]; if (d) d.tierMul = (d.tierMul || [1, 1.6, 2.5]).map((v, i) => Math.round(v * M[id][i] * 1000) / 1000); } }
  // ===== v0.9.176 (user, 28 Dec: "Ensure that commons aren't too strong with a full team comp. Kobold slingers were doing a ton of damage"): in finished comps against the late bosses (work/traits/comx.js) a common at Tier 3 is the weakest third
  // of them, does half of what a rare does (222 for 452) and wins less with it than an uncommon in its place; but the packs that shoot stand out by what they deal, most of all with Rangers and Marksmen beside them. At Tier 3 they hit less hard and last a little longer =====
  { const M = { kobold_slingers: [0.88, 1.2], goblin_slingers: [0.9, 1.15], skeleton_archers: [0.88, 1.18] }; for (const id in M) { const d = G.UNITS[id]; if (!d) continue; d.tierMul = (d.tierMul || [1, 1.6, 2.5]).slice(); d.tierMul[2] = Math.round(d.tierMul[2] * M[id][0] * 1000) / 1000; d.tierHp = (d.tierHp || [1, 1, 1]).slice(); d.tierHp[2] = Math.round(d.tierHp[2] * M[id][1] * 1000) / 1000; } }
  // v0.9.176 (user, 28 Dec: the Orc Warlock's orbs reach whom they are thrown at now, he begins to drain only with somebody close, stands firm while he does, and keeps the mana of a drain cut short): he won 79 % one to one for 61 % before, so he is a little lighter
  { const d = G.UNITS.warlock, m = [0.91, 0.94, 0.92]; if (d) d.tierMul = (d.tierMul || [1, 1.6, 2.5]).map((v, i) => Math.round(v * m[i] * 1000) / 1000); }
  // v0.9.177: acid eats half of a foe's armor now instead of slowing it, lightning can't stun the same one again within 2 seconds, poison burns less: the breath of the black, blue and green dragon made even again (their stats stay the same as each other's)
  Object.assign(G.BREATH_POWER, { black_dragon: [1.15, 0.72, 0.75], blue_dragon: [1, 0.7, 0.85], green_dragon: [1.2, 0.86, 1] });
  // and those who live by their poison get back in attack and health what it burns less (one to one: wyvern 55/53/68 % before, 32/34/42 with the weaker poison; basilisk 58/56/54 and 46/46/32; plague bearer 35/54/35 and 25/27/27)
  { const M = { wyvern: [1.12, 1.1, 1.12], basilisk: [1.07, 1.06, 1.12], plague_bearer: [1.06, 1.14, 1.06], hedge_witch: [1.03, 1.02, 1.04], giant_spiders: [1.05, 1.05, 1.05], imp: [1, 1.05, 1.03], wyvern_rider: [1.02, 1.04, 1] };
    for (const id in M) { const d = G.UNITS[id]; if (d) d.tierMul = (d.tierMul || G.TIER_MUL || [1, 1.6, 2.5]).map((v, i) => Math.round(v * M[id][i] * 1000) / 1000); } }
  // v0.9.177: the Storm Giant fights at the length of his trident now, but can't stun-lock anyone with it any more: 59/42/24 % of his duels, 48/68/32 % in teams: his Tier 3 is made stronger
  { const d = G.UNITS.storm_giant; if (d) d.tierMul = d.tierMul.map((v, i) => Math.round(v * [1.045, 1.03, 1.165][i] * 1000) / 1000); } // (3 % more than [1, 1, 1.13] since v0.9.182: he walks up to whom he grabs now, and that had cost him 5 duels in a hundred)
  // v0.9.177 (user, 28 Dec: "Look into goblin blimp volatility of overwhelming wins or losses"): against melee, which can't get at it, it won 81 %, against shooters 21 %. It is faster now and tears where it is hit from below (js/units/goblins.js): a little more health, a little less damage for that
  { const d = G.UNITS.goblin_blimp; if (d) { d.hp = Math.round(d.hp * 1.12); d.atk = Math.round(d.atk * 0.88 * 10) / 10; d.tierMul = d.tierMul.map((v, i) => Math.round(v * [1.03, 1, 0.95][i] * 1000) / 1000); } }
  // v0.9.205 (every unit's blow takes its time now, as the picture shows it, G.Moves.time: it lands 0.12-0.28 s after it begins). Most lose 1 or 2 % by it, all alike; these had lost more against their own old selves (60-80 even fights each at Tier 1 and 2), and get it back in strength
  { const UP = { necromancer_adept: 1.035, goblin_shamans: 1.055, sunpetal: 1.055, mandrake: 1.04, elf_druid: 1.05, human_druid: 1.06, goblin_chieftain: 1.04, ogre: 1.055, water_elemental: 1.055, hedge_witch: 1.055, clay_golem: 1.025, sporecaps: 1.03, orc_grunts: 1.025, lightwarden: 1.02 };
    for (const id in UP) { const d = G.UNITS[id]; if (d) d.atk = Math.round(d.atk * UP[id] * 100) / 100; } }
  // v0.9.204 let the hybrids weigh which of their attacks does them more good: the Phoenix went from 58/48 to 67/54 % of even team fights (T1/T2), the Pit Fiend from 58/48 to 63/60: a little less attack for that
  { const DN = { phoenix: 0.95, pit_fiend: 0.96 }; for (const id in DN) { const d = G.UNITS[id]; if (d) d.atk = Math.round(d.atk * DN[id] * 100) / 100; } }
  // ===== v0.9.210 (user, 29 Dec: "Look into solar balance" / "Look into eagle knight balance" / "Look into king of the peaks balance"). The same army on both sides, one of them with him, the other with another of his rarity (work/pla/mirror.js), and one to one:
  // the Solar beat the other mythics in 78 % of the armies and 75 % of the duels, more than any: he hits less hard and lasts a little less. The Eagle Knight won 64 / 58 / 60 % by tier (duels 47 / 28 / 61): a little less at Tier 1 and 3. The Giant Eagle 52 / 69 / 45 % (duels 51 / 51 / 46): Tier 2 down, Tier 3, the King of the Peaks, up =====
  { const d = G.UNITS.solar; if (d) { d.atk = Math.round(d.atk * 0.9 * 10) / 10; d.hp = Math.round(d.hp * 0.97); } }
  { const M = { eagle_knight: [1, 1.05, 0.965], giant_eagle: [1, 0.955, 1.04] }; for (const id in M) { const d = G.UNITS[id]; if (d) d.tierMul = (d.tierMul || [1, 1.6, 2.5]).map((v, i) => Math.round(v * M[id][i] * 1000) / 1000); } }
  // ===== v0.9.212 (user, 29 Dec: "look into hawk rider balance. They dont do much damage"). They did the least damage of all two-cost units (4 / 6.6 / 10.4 a second by tier; Elf Rangers 5.5 / 9.3 / 15.5) and won their share by staying out of reach alone (69 % of duels, 51 % in even armies).
  // Now they shoot 40 % harder (54 % at Tier 3), from a little nearer, and a hawk falls sooner: 5.6 / 9.2 / 16 a second, duels 63 / 59 / 59 %, armies 57 / 54 / 53 %
  { const H = { hawk_riders: [1.4, 0.6], hawk_rider_foot: [1.1, 0.7] }; for (const id in H) { const d = G.UNITS[id]; if (d) { d.atk = Math.round(d.atk * H[id][0] * 100) / 100; d.hp = Math.round(d.hp * H[id][1] * 10) / 10; } } const d = G.UNITS.hawk_riders; if (d) { d.range = 105; d.tierMul = d.tierMul.map((v, i) => (i === 2 ? Math.round(v * 1.1 * 1000) / 1000 : v)); } }
  // ===== the roc has a rider now (user, 29 Dec: "Give the roc an elven rider ... they use their weapons upon roc death"; "I still want 1v1's to be balanced similarly after the changes to any units"): what he adds on foot (js/units/elves2.js roc_rider_foot) is taken from the bird, tier by tier: duels against the epics as before =====
  // (v0.9.214; user: "Keep the roc the same, but give the rider some stat buffs but ensure the unit total is still balanced upon epics" / "Roc's armor can be minus 3 at all tiers": its armor 25 / 30 / 35, health and attack as they were; he has 59 / 128 / 173 health and 8.8 / 19.1 / 25.9 attack, before 49 / 76 / 132 and 7.2 / 11.2 / 19.6. Duels 56 / 39 / 47 % before, 57 / 44 / 47 now)
  { const d = G.UNITS.roc, M = [0.957, 0.947, 0.936]; if (d) d.tierMul = d.tierMul.map((v, i) => Math.round(v * M[i] * 1000) / 1000); }
  // v0.9.216: thrown from the saddle a rider is as wide as he is himself, no longer as his mount (js/battle.js doTransform). It changed nothing for the others (1 or 2 % of their duels), but the wyvern's rider, who had been the widest of them, lost 7 %: he gets it back
  { const d = G.UNITS.wyvern_rider_orc; if (d) { d.hp = Math.round(d.hp * 1.12); d.atk = Math.round(d.atk * 1.12 * 10) / 10; } }
  // ===== the Giant Spiders shoot webs from afar now and bite up close (user, 29 Dec: "Giant spiders are now hybrids that act similarly to the spider queen"). They had been among the weakest commons one to one (27 / 17 / 34 % by tier): brought to about half.
  // (shot and melee have to stay as near to each other as the Spider Queen's: with a bite much harder than the shot they choose to walk in, js/battle.js hyChoice, and hardly ever shoot) =====
  // the Spectre (user, 30 Dec: "look at spectre balance"): duels were fine (47 / 60 / 46 %), armies were not (36 / 43 / 42 %): its wail reaches whoever it feeds on now (js/units/undead.js AB.u_wail), for a little less health and attack
  { const d = G.UNITS.spectre, M = [0.94, 0.87, 0.92]; if (d) d.tierMul = d.tierMul.map((v, i) => Math.round(v * M[i] * 1000) / 1000); }
  { const d = G.UNITS.giant_spiders, M = [0.93, 1.1, 1.05]; if (d) { d.hp = 14; d.range = 70; d.ability.mana = 75; Object.assign(d.hybrid, { shot: 0.8, melee: 1 }); G.GIANT_SPIDERS.slow = 0.85; d.tierMul = d.tierMul.map((v, i) => Math.round(v * M[i] * 1000) / 1000); } }
  // ===== the Goblins (user, 30 Dec: "rebalance the goblins to have a little bit more strength in their trait, rather than the units themselves"). The outlier was the King's call (js/units/goblins.js COURT.horde), then the Chieftain's rally and the Shamans' fog, all stronger in a team than one to one:
  // what they give the others is less (rally 30 / 20 -> 25 / 15 %, its heal 20 -> 10 %; fog 23 / 24 / 32 -> 20 / 20 / 26 %, its ceiling 36 / 48 / 76 -> 36 / 40 / 60, 45 -> 52 mana), they themselves are a little stronger for it. The Slingers shoot a little less hard. By tier: health and attack, then health alone =====
  { const M = { goblin_shamans: [[1.06, 1.12, 1.12]], goblin_chieftain: [[0.97, 1.12, 1.12]], goblin_slingers: [[0.96, 0.93, 0.95], [1, 1, 1.12]] };
    for (const id in M) { const d = G.UNITS[id], [m, h] = M[id]; if (!d) continue; d.tierMul = (d.tierMul || [1, 1.6, 2.5]).map((v, i) => Math.round(v * m[i] * 1000) / 1000); if (h) d.tierHp = (d.tierHp || [1, 1, 1]).map((v, i) => Math.round(v * h[i] * 1000) / 1000); }
    G.HEAL_MAX.goblin_shamans = [36, 40, 60]; G.UNITS.goblin_shamans.ability.mana = 52; }
  // ===== Stomper and Gyrocopter (user, 30 Dec: "Buff stomper and gyrocopter"; they won 14 / 16 / 11 and 13 / 15 / 19 % of their duels, 43 / 48 / 39 and 20 / 38 / 52 % in mirrored armies). The Stomper's slam hits harder too (1.4 -> 1.6, the second 1.1 -> 1.6), the Gyrocopter's bolts add up in one target (js/units/goblins.js G.STRAFE): more of the latter in its stats would have made it too strong in armies long before it was even in a duel. By tier: health and attack, then health alone =====
  { const M = { goblin_stomper: [[1.08, 1.09, 1.16], [1, 1, 1.05]], goblin_gyrocopter: [[1.1, 1, 0.96], [1.15, 1.1, 1.05]] };
    for (const id in M) { const d = G.UNITS[id], [m, h] = M[id]; if (!d) continue; d.tierMul = (d.tierMul || [1, 1.6, 2.5]).map((v, i) => Math.round(v * m[i] * 1000) / 1000); d.tierHp = (d.tierHp || [1, 1, 1]).map((v, i) => Math.round(v * h[i] * 1000) / 1000); d.ability.mana = 50; } }
  // ===== the Wyvern (user, 30 Dec: "Give the wyvern 20 / 25 / 30 armor and balance accordingly"; 18 / 23 / 28 before). With the armor alone: duels 46 / 44 / 53 -> 51 / 45 / 56 %, mirrored armies 53 / 47 / 44 -> 56 / 49 / 50 %. A touch less health and attack at Tier 1 and 3, a touch more at Tier 2
  { const d = G.UNITS.wyvern, M = [0.98, 1.02, 0.98]; if (d) d.tierMul = d.tierMul.map((v, i) => Math.round(v * M[i] * 1000) / 1000); }
  // ===== the Cyclops (user, 30 Dec: "Remove cyclops' boulder throw from his ability, as he can throw objects from the environment now, and rebalance accordingly"). Without the boulder: duels 47 / 51 / 64 -> 41 / 39 / 44 %, mirrored armies 39 / 54 / 49 -> 38 / 53 / 48 %. More health and attack: about half of both in every tier
  { const d = G.UNITS.cyclops, M = [1.08, 1.07, 1.07]; if (d) d.tierMul = d.tierMul.map((v, i) => Math.round(v * M[i] * 1000) / 1000); }
  // ===== Dretches and Lemures (user, 31 Dec: "Look into lemure and dretch balance"). The Dretches won 9 / 11 / 16 % of their duels: little attack and only middling health for two cost, and a cloud that is worth little against one or two foes. Half as much health again, attack and cloud as they were
  // (health does more one to one than attack, for the same gain in armies). The Lemures were weak at Tier 1 one to one (30 %) and too strong at Tier 2 in armies (five bodies that mend themselves): a little up, a little down =====
  { const d = G.UNITS.dretch; if (d) d.tierHp = [1.45, 1.5, 1.5]; } // (none before; at Tier 3 another 4 % of both: 62 % of duels for 1 or 2 % more in armies)
  { const d = G.UNITS.lemure, M = [1.08, 0.95, 1]; if (d) d.tierMul = d.tierMul.map((v, i) => Math.round(v * M[i] * 1000) / 1000); }
  // ===== every epic costs 4 / 5 / 6 (user, 31 Dec: "Ensure that units that were 5 cost starting at tier 1 are balanced with epics that already started at 4"; "let's not nerf the current 5 6 7's down to the current 4 5 7's, but buff up any current 4 5 7's to the current 5 6 7's and set everyone at 4 5 6").
  // The eighteen that stood at 5 / 6 / 7 against the fourteen that stood at 4 / 5 / 7 (work/bal31: duels, and the same army on both sides with one of each): 48 / 48 / 46 % one to one, 51 / 44 / 45 % in armies, at par as a group. So nobody is weaker than before; whoever won less than about 43 % in the mean
  // of both at a tier is raised, first the weak ones of the eighteen, then those of the fourteen. By tier: health and attack, then health alone (the Hermit's strength is in the old dragon he turns into) =====
  { const M = { yeti: [[1.11, 1.15, 1.13], [1, 1, 1.18]], chimera: [[1.12, 1.08, 1.02], [1.15, 1.08, 1.08]], steel_construct: [[1.1, 1.08, 1.02]], lava_golem: [[1.05, 1.16, 1.13]], frost_giant: [[1.09, 1.14, 1.15]], fire_giant: [[1.06, 1.04, 1.07]],
      dragon_hermit: [[1.04, 1.04, 1.04]], hermit_dragon: [[1.1, 1.1, 1.07]], shambling_mound: [[1.08, 1.02, 1.03]], war_elephant: [[1.07, 1.03, 1.06]], black_orc: [[1.04, 1.06, 1]], brood_wyrm: [[1.06, 1, 1.01]], giant_ape: [[1, 1.02, 1]], cerberus: [[1, 1, 1.02], [1, 1, 1.05]],
      archmage: [[1.04, 1.1, 1.05], [1.08, 1.2, 1.2]], goblin_cannon: [[1, 1.05, 1], [1, 1.05, 1.1]], wyvern: [[1.05, 1, 1.03]], wraith: [[1.02, 1, 1]], chain_devil: [[1.05, 1.12, 1]], horned_devil: [[1.03, 1.02, 1.05]],
      beholder: [[1.07, 1, 1]], mind_flayer: [[1.02, 1, 1.02], [1, 1, 1.1]], deva: [[1.17, 1.15, 1.12], [1.03, 1.03, 1.03]], mandrake: [[1.06, 1.04, 1.06], [1, 1, 1.1]] };
    for (const id in M) { const d = G.UNITS[id], [m, h] = M[id]; if (!d) continue; d.tierMul = (d.tierMul || G.TIER_MUL || [1, 1.6, 2.5]).map((v, i) => Math.round(v * m[i] * 1000) / 1000); if (h) d.tierHp = (d.tierHp || [1, 1, 1]).map((v, i) => Math.round(v * h[i] * 1000) / 1000); } }
  // ===== the Elf Hawkmasters (user, 31 Dec: "Look into elf hawkmasters balance"). Among the uncommons: duels 40 / 50 / 53 %, the same army on both sides 52 / 57 / 66 %: Tier 1 and 2 are right, Tier 3 too strong: its three hawks at once deal three fifths of all it does (284 damage a fight, other uncommons
  // 117; without them 41 % of the armies). Each strikes for 2 x attack instead of 2.5 x now: 43 and 62 %. Nothing else changed =====
  if (G.HawkCall) { G.HawkCall.N.dmg[2] = 2; const L = G.ABILITY_UP && G.ABILITY_UP.hunting_hawk; if (L) L[1] = 'T3: Three hawks, 2× damage each, and marks last 7s. They start with a quarter of their mana.'; }
  // ===== the Elves' ranks (user, 1 Jan: "For elves, the stag / tier 3 stag can become their epic" (their mythic, that is). "I would like their roc rider to be buffed up to match their legendary") =====
  // The stag is always what it was at Tier 3, in looks, leaps and light, for 10 of the team; as it stood (1320 health, 92.4 attack) it beat the other seven mythics in 96 % of its duels and 69 % of the armies that are the same but for the two of them. Now 46 and 54 %,
  // and 14 % one to one against Tier 3 legendaries (the other mythics 4 to 52). The roc, as an epic, won none of its duels with the legendaries and 19 / 10 / 11 % of the armies: now 44 / 48 / 52 % by tier and 58 / 60 / 57 % of the armies (the Arch Mage 66 / 60 / 63 and 63 / 60 / 60),
  // its rider on foot and its harder ability (js/units/elves2.js G.SKYSNATCH) counted in. What stands above for either of them no longer counts: here are all of their numbers
  { const d = G.UNITS.moonstag; if (d) Object.assign(d, { hp: 1000, atk: 78, armor: 30, tierMul: [1, 1, 1] }); }
  // (user, 1 Jan: "Move a large portion of the roc riders strength to the high elf that fights after the roc dies"): from 355 / 23, 645 / 43.5, 1370 / 97.5 in the bird and 95 / 15, 200 / 31.5, 304 / 48 in the elf to 230 / 18.5, 440 / 35.5, 840 / 74 and 295 / 31, 570 / 59, 1100 / 104. Of all it deals and takes
  // 35 to 37 % is his in armies (41 % where the bird falls at all) and 46 to 50 % one to one (was 8 to 10 and 9 to 13 %). The whole of it as strong as before: duels 44 / 47 / 49 -> 46 / 50 / 52 % (n 252), armies 64 / 59 / 58 -> 62 / 58 / 57 % (n 504). The bird's fall is harder for what its attack has lost; what it can't lift it rakes as it does everywhere else, by its attack
  { const d = G.UNITS.roc, f = G.UNITS.roc_rider_foot; if (d) Object.assign(d, { hp: 230, atk: 18.5, armor: 25, tierMul: [1, 1.919, 4], tierHp: [1, 0.997, 0.913] }); if (f) Object.assign(f, { hp: 295, atk: 31, armor: 28, tierMul: [1, 1.903, 3.355], tierHp: [1, 1.015, 1.111] }); if (G.SKYSNATCH) Object.assign(G.SKYSNATCH, { fall: [1.5, 1.6, 2.1], rake: [2.8, 2.8, 2.8] });
    if (G.FACE) G.FACE.two = { roc: [0.7, 0.75] }; } // (a Facetaker copies the bird with its own health and attack, and the elf would come on top of that, 1.3 times as tough as itself and twice as hard: a roc's armies against one won 48 instead of 69 % at Tier 1, 53 instead of 73 % at Tier 3. With these shares of its health and attack 60 / 58 / 75 %, before 69 / 60 / 73, by the same margins)
})();
