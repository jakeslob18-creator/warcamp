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
    intellect_devourer: { hp: 18, atk: 6 },
    hedge_witch: { hp: 30, atk: 6 },
    hellhound: { hp: 19 },
    worgs: { hp: 38 },
    orc_berserker: { hp: 52, atk: 11 },
    ogre: { hp: 56 },
    // --- rares ---
    earth_elemental: { hp: 115, armor: 30 },
    ice_golem: { hp: 85, armor: 25 },
    stone_golem: { hp: 100, armor: 35 },
    goblin_stomper: { hp: 95 },
    forest_troll: { hp: 110 },
    pyromancer: { hp: 40, atk: 8 },
    warlock: { hp: 48, atk: 11 },
    elf_shadowblade: { hp: 45, atk: 13 },
    elven_lifebinder: { hp: 65, atk: 9 },
    goblin_chieftain: { hp: 85, atk: 12 },
    worg_riders: { hp: 70, atk: 12 },
    owlbear: { hp: 125, atk: 14 },
    drake_rider: { hp: 95 },
    fire_elemental: { hp: 95 },
    // --- epics ---
    beholder: { hp: 110, atk: 12 },
    mind_flayer: { hp: 120, atk: 13 },
    archmage: { hp: 85, atk: 13 },
    vampire: { hp: 130 },
    wraith: { hp: 115, atk: 12 }, // epic since v0.9.13 (was an uncommon): an untouchable feeder, hovering out of most melee reach
    chain_devil: { hp: 200, atk: 17 },
    cyclops: { hp: 300 },
    steel_construct: { hp: 220, armor: 40 },
    fire_giant: { hp: 215, atk: 20 },
    war_elephant: { hp: 225 },
    lava_golem: { hp: 220 },
    // --- legendaries (dragons: weak wyrmlings, huge adults) ---
    // wyrmlings (T1) have thinner scales (55% of the adult's armor) and a little less health
    red_dragon: { tierMul: [0.55, 1.5, 2.95], tierHp: [0.9, 1, 1], tierArmor: [0.55, 1, 1] }, white_dragon: { tierMul: [0.55, 1.5, 2.95], tierHp: [0.9, 1, 1], tierArmor: [0.55, 1, 1] }, green_dragon: { tierMul: [0.55, 1.5, 2.95], tierHp: [0.9, 1, 1], tierArmor: [0.55, 1, 1] },
    blue_dragon: { tierMul: [0.55, 1.5, 2.95], tierHp: [0.9, 1, 1], tierArmor: [0.55, 1, 1] }, black_dragon: { tierMul: [0.55, 1.5, 2.95], tierHp: [0.9, 1, 1], tierArmor: [0.55, 1, 1] },
    phoenix: { hp: 230, atk: 24 },
    planetar: { atk: 30 },
    goblin_king: { hp: 380, atk: 28, tierMul: [1, 1.7, 2.9] },
    storm_giant: { tierMul: [1, 1.7, 2.9] },
    necromancer: { hp: 250 }, // v0.9.9: ranged legendaries carry less health than the melee ones (was 340)
    // --- mythics (≈ a T3 legendary; adult dragons slightly stronger) ---
    purple_wurm: { hp: 1550, atk: 105, armor: 50 },
    solar: { atk: 68, hp: 900 }, // v0.9.9: a ranged mythic stays well under the melee mythics' health (was 1150; Balor 1200)
    balor: { hp: 1200 },
    wyvern_rider: { tierMul: [0.72, 1.5, 2.5] }, // flying makes him hard to answer at T1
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
    const d = G.UNITS[id]; if (!d || d.hidden || d.enemyOnly || d.ranged || d.rarity === 'mythic' || (d.count || 1) !== 1) continue;
    if (!d.heavy && !((d.speed || 99) <= 22)) continue;
    d.hp = Math.round(d.hp * ((d.speed || 99) <= 20 ? 1.12 : 1.08)); d.atk = Math.round(d.atk * 1.06 * 10) / 10; G.HEAVY_BUFF.push(id);
  }
})();
