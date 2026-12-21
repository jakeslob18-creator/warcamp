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
    warlock: { hp: 48, atk: 11 },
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
    goblin_king: { hp: 380, atk: 26.5, armor: 25, tierMul: [1, 1.48, 2.2], tierHp: undefined },
    colossus: { hp: 424, atk: 30, armor: 55, tierMul: [1, 1.714, 2.7], tierArmor: [1, 1.05, 1.1], tierHp: undefined },
    ent: { hp: 420, atk: 32, armor: 35, tierMul: [1, 1.7, 2.75], tierHp: undefined },
    storm_giant: { hp: 413, atk: 27.4, armor: 25, tierMul: [1, 1.777, 2.85], tierHp: undefined },
    planetar: { hp: 369, atk: 12.8, armor: 35, tierMul: [1, 1.588, 2.4], tierHp: undefined },
    spider_queen: { hp: 281, atk: 14, tierMul: [1, 1.567, 2.35], tierHp: undefined },
    pit_fiend: { hp: 320, atk: 8.8, tierMul: [1, 1.777, 2.85], tierHp: undefined },
    wyvern_rider: { hp: 230, atk: 9.9, tierMul: [1, 1.777, 2.85], tierHp: undefined },
    necromancer: { hp: 256, atk: 36, tierMul: [1, 1.48, 2.2], tierHp: undefined },
    elf_archmage: { hp: 230, atk: 18, tierMul: [1, 1.45, 2.1], tierHp: undefined },
    goblin_blimp: { hp: 280, atk: 39, armor: 15, tierMul: [1, 1.575, 2.437], tierHp: undefined },
    phoenix: { hp: 102, atk: 10.0, tierMul: [1, 1.72, 2.8], tierHp: undefined },
    purple_wurm: { hp: 1120, atk: 108, armor: 45, tierMul: [1, 1.55, 2.4], tierHp: undefined },
    goblin_mech: { hp: 950, atk: 58, armor: 45, tierMul: [1, 1.55, 2.4], tierHp: undefined },
    balor: { hp: 840, atk: 39.5, armor: 40, tierMul: [1, 1.5, 2.2], tierHp: undefined },
    solar: { hp: 790, atk: 68, armor: 40, tierMul: [1, 1.55, 2.4], tierHp: undefined },
    lich: { hp: 540, atk: 35, armor: 25, tierMul: [1, 1.7, 2.75], tierHp: undefined },
    // ===== /BALANCE-LEAD =====
    goblin_minion: { hp: 24, atk: 5, armor: 10 }, // the King's and Chieftain's summons
    // v0.9.9: druids were too strong (top of their rarity in 1v1s). Their beast forms are a little weaker than the real animal
    // (the Brown Bear is 50 hp, 7.4 attack, 15 armor, 1.2s swings after the solo bonus), and turning heals 35% of the form's
    // health instead of 50% (the Shapeshifter bonus adds only +10% / +20% for druids)
    druid_bear: { hp: 48, atk: 7, armor: 14, aspd: 1.25 },
    druid_stag: { hp: 76, atk: 10.5, armor: 14 }, // no plain stag unit: about 5% off its old numbers
  };
  G.BALANCE = B;
  for (const id of ['human_druid', 'elf_druid']) { const d = G.UNITS[id]; if (d && d.transform) d.transform = Object.assign({}, d.transform, { heal: 0.35 }); } // was 50%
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
    warlock: { tierMul: [1, 1.65, 2.9] },
    pyromancer: { tierMul: [1, 1.65, 2.9] },
    stormhoof: { tierMul: [1, 1.65, 2.9] },
    orc_warchief: { tierMul: [1, 1.65, 2.85] },
    beholder: { tierMul: [0.95, 1.65, 2.0] },
    cyclops: { tierMul: [0.8, 1.55, 2.8] },
    brood_wyrm: { tierMul: [0.82, 1.55, 2.7] },
    mind_flayer: { tierMul: [1.25, 1.8, 3.0] },
    goblin_gyrocopter: { tierMul: [1, 1.6, 2.75] },
    skeleton_dragon: { hp: 140, atk: 9 },
    hound_rider: { tierMul: [1, 1.6, 2.7] },
    roc: { tierMul: [0.9, 1.6, 2.5] },
    goblin_pickpockets: { hp: 12, atk: 2.8, tierMul: [1, 1.6, 2.7] },
    camp_paymaster: { hp: 40, atk: 8, tierMul: [1, 1.65, 2.9] },
    orc_bounty_taker: { hp: 130, atk: 13 },
    goblin_moneylender: { hp: 72, atk: 11.5, tierMul: [1, 1.6, 2.7] },
    coin_baron: { hp: 240, atk: 20, tierMul: [1, 1.6, 2.7] },
    coinheart_golem: { hp: 450, atk: 31, armor: 35, tierMul: [1, 1.6, 2.7] },
    chain_queen2: { hp: 1230, atk: 60 },
  };
  for (const id in XT) { const d = G.UNITS[id]; if (d) Object.assign(d, XT[id]); }
  // ===== /cross-tier =====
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
})();
