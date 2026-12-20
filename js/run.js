// relic reworks + new relic (base data lives in data.js; adjusted here)
if (G.RELICS.haggler) Object.assign(G.RELICS.haggler, { desc: 'Rerolls start at $0 (then $1, $2, ...).' });
if (G.RELICS.quartermaster) Object.assign(G.RELICS.quartermaster, { desc: '25% discount on everything in shops.' });
G.RELICS.wagon = { id: 'wagon', name: "Merchant's Wagon", desc: 'Every shop stocks a third booster pack.', icon: 'wagon' };
G.BIOME_KEYS = ['forest', 'tundra', 'volcano', 'caves', 'grotto', 'magma', 'hell', 'styx', 'throne'];
// species that feel at home in each biome (enemy armies lean on these)
G.BIOME_RACES = {
  forest: ['Goblins', 'Orcs', 'Elves', 'Beasts', 'Humans'], tundra: ['Giants', 'Beasts', 'Constructs', 'Dragonkind', 'Humans'],
  volcano: ['Demons', 'Giants', 'Dragonkind', 'Constructs', 'Orcs'], caves: ['Goblins', 'Aberrations', 'Undead', 'Constructs', 'Dragonkind'],
  grotto: ['Constructs', 'Giants', 'Beasts', 'Aberrations', 'Undead'], magma: ['Demons', 'Giants', 'Constructs', 'Dragonkind'],
  hell: ['Demons', 'Undead', 'Dragonkind', 'Aberrations'], styx: ['Undead', 'Demons', 'Aberrations', 'Beasts'], throne: ['Demons', 'Undead', 'Dragonkind', 'Angels'],
};
// beast dens offer rares in stage 1, epics in stage 2 and legendaries in the final stage, so the wild monsters of those
// rarities can be tamed too (beasts and monsters only; mythics never)
for (const id of ['minotaur', 'wyvern', 'hydra', 'cerberus', 'red_dragon', 'white_dragon', 'green_dragon', 'blue_dragon', 'black_dragon', 'phoenix']) if (G.UNITS[id]) G.UNITS[id].tameable = true;
// beasts trimmed from the player's pool (packs, shops, events, summons) but still met in the wild as enemies and den
// escorts: the generic vermin and the extra wolf packs (Wolves stay; Ice Wolves were already enemy-only)
for (const id of ['giant_rats', 'wild_boars', 'dire_wolves', 'worgs']) if (G.UNITS[id]) G.UNITS[id].enemyOnly = true;
G.tameables = () => { const l = Object.values(G.UNITS).filter((d) => d.tameable && !d.hidden && d.rarity !== 'mythic'); return l.length ? l : ['dire_wolves', 'forest_troll', 'cyclops'].map((k) => G.UNITS[k]).filter(Boolean); };
G.TAME_RARITY = ['rare', 'epic', 'legendary']; // by stage (1-x, 2-x, 3-x); any later stage stays legendary
G.tameRarity = (st) => G.TAME_RARITY[Math.min(G.TAME_RARITY.length - 1, Math.floor((st || 0) / 3))];
// den fights per stage (1-1 ... 3-3): [the alpha's tier (it also gets the boss bonus), how many lesser beasts (one rarity
// down) guard it, their tier] (see G.BEAST_DEN below). Tuned so a typical warband for the
// stage wins a bit over half the time (beasts/sim.js)
// v0.9.12: [beast tier, escorts, escort tier, pack leader health ×, attack ×]. The rare / epic / legendary beast is tier 1 at
// X-1 and tier 2 from X-2 (the card you tame matches it); dens stay hard through a tougher pack leader and more escorts
G.BEAST_DEN = { stages: [[1, 1, 1, 1.3, 1.1], [2, 2, 1, 1.6, 1.25], [2, 4, 2, 2.0, 1.35], [1, 4, 2, 2.2, 1.4], [2, 6, 2, 2.8, 1.6], [2, 6, 2, 3.8, 1.8], [1, 6, 2, 4.2, 1.9], [2, 6, 2, 3.8, 1.9], [2, 7, 2, 3.8, 1.9]] };
// ===== WARCAMP — run state: collection, economy, map, enemy armies, saving =====
G.Run = (() => {
  const SAVE = 'warcamp_run_v1';
  let R = G.Art.rng(Date.now() & 0xffffff);
  const rnd = () => R(), pick = (a) => a[(rnd() * a.length) | 0];
  // left-to-right order for cards in hand: rarity, then species (spells after units), then card, then tier (high first)
  G.cardOrder = (a, b) => {
    const da = (a.kind === 'spell' ? G.SPELLS : G.UNITS)[a.id] || {}, db = (b.kind === 'spell' ? G.SPELLS : G.UNITS)[b.id] || {};
    const ri = (d) => { const i = G.RARITIES.findIndex((r) => r.id === d.rarity); return i < 0 ? 99 : i; };
    const sp = (c) => (c.kind === 'spell' ? 1 : 0), race = (c, d) => (c.kind === 'spell' ? '~spell' : d.race || '~');
    return ri(da) - ri(db) || sp(a) - sp(b) || race(a, da).localeCompare(race(b, db)) || String(a.id).localeCompare(String(b.id)) || (b.tier || 1) - (a.tier || 1);
  };
  const RN = {
    s: null,
    fresh() {
      RN.s = { stage: 0, money: 0, hand: [], spells: [], relics: [], gems: [], map: null, node: 'start', visited: ['start'], shop: null, stats: { wins: 0, kills: 0 }, seed: (Math.random() * 1e9) | 0, started: false };
      R = G.Art.rng(RN.s.seed);
    },
    save() { try { localStorage.setItem(SAVE, JSON.stringify(RN.s)); } catch (e) {} },
    // the player orders the hand (drag a card along the strip: units among units, spells among spells). A new card
    // drops in where the sort would put it (rarity, then species) among what's there, without disturbing the rest
    sortHand() { if (!RN.s) return; if (RN.s.hand) RN.s.hand.sort(G.cardOrder); if (RN.s.spells) RN.s.spells.sort(G.cardOrder); },
    insertCard(L, c) { const i = L.findIndex((o) => G.cardOrder(c, o) < 0); if (i < 0) L.push(c); else L.splice(i, 0, c); },
    load() { try { const d = JSON.parse(localStorage.getItem(SAVE)); if (d && d.started) { d.hand = (d.hand || []).filter((c) => G.UNITS[c.id]); d.spells = (d.spells || []).filter((c) => G.SPELLS[c.id]); if (d.shop) d.shop.slots = (d.shop.slots || []).filter((o) => o.item || (o.card && (G.UNITS[o.card.id] || G.SPELLS[o.card.id]))); RN.s = d; R = G.Art.rng(d.seed + d.stats.wins * 7 + d.visited.length); return true; } } catch (e) {} return false; },
    hasSave() { try { const d = JSON.parse(localStorage.getItem(SAVE)); return !!(d && d.started); } catch (e) { return false; } },
    clear() { try { localStorage.removeItem(SAVE); } catch (e) {} },
    has: (r) => RN.s.relics.includes(r),
    teamMax: () => G.teamSizeForStage(RN.s.stage) + (RN.has('banner') ? 2 : 0) + (RN.s.bonusTeam || 0),
    spellMax: () => 3 + (RN.has('bandolier') ? 1 : 0),
    biome: () => RN.s.stage,

    // ---- collection: duplicates merge into higher tiers ----
    canAdd(card) {
      if (card.kind === 'spell') { // spells evolve like units: a copy of one you hold takes it up a tier
        if (RN.s.spells.some((c) => c.id === card.id && (c.tier || 1) < 3)) return 'merge';
        return RN.s.spells.length < RN.spellMax() ? 'ok' : 'Spell slots full'; }
      const def = G.UNITS[card.id], same = RN.s.hand.find((c) => c.id === card.id && (c.tier || 1) < 3);
      if (def.rarity === 'mythic' && RN.s.hand.some((c) => c.id === card.id)) return 'Mythics are unique';
      if (same && def.rarity !== 'mythic') return 'merge';
      return RN.s.hand.length < 10 ? 'ok' : 'Unit hand full (10)';
    },
    addCard(card) {
      const r = RN.canAdd(card);
      if (r === 'merge') { const same = (card.kind === 'spell' ? RN.s.spells : RN.s.hand).find((c) => c.id === card.id && (c.tier || 1) < 3); same.tier = (same.tier || 1) + 1; return { ok: true, merged: same }; }
      if (r !== 'ok') return { ok: false, msg: r };
      const c = { uid: G.uid(), id: card.id, kind: card.kind, tier: card.tier || 1 };
      RN.insertCard(card.kind === 'spell' ? RN.s.spells : RN.s.hand, c); return { ok: true, card: c };
    },
    sell(card) { const L = card.kind === 'spell' ? RN.s.spells : RN.s.hand; const i = L.indexOf(card); if (i >= 0) { L.splice(i, 1); RN.s.money += G.sellPrice(card); } },

    // ---- random cards with the rarity weights ----
    rollRarity(mode) {
      // elite path merchants: rare / epic / legendary / mythic odds roughly tripled
      const w = mode === 'special' ? [0, 10, 43.5, 27, 18, 1.5] : mode === 'starter' ? G.RARITIES.map((r) => (r.id === 'legendary' || r.id === 'mythic' ? 0 : r.weight)) : // the free starter pack: nothing above epic
         RN.has('clover') ? [30, 27, 24, 11, 6.5, 1.5] : G.RARITIES.map((r) => r.weight); // mythics halved everywhere, the difference goes to rares
      let x = rnd() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return G.RARITIES[i].id; }
      return 'common';
    },
    randomCard(kind, mode) {
      for (let tries = 0; tries < 30; tries++) {
        const rar = RN.rollRarity(mode);
        const pool = Object.values(kind === 'spell' ? G.SPELLS : G.UNITS).filter((d) => d.rarity === rar && (kind === 'spell' || (!d.hidden && !d.enemyOnly)));
        if (pool.length) return { id: pick(pool).id, kind, tier: 1 };
      }
      return { id: kind === 'spell' ? 'heal' : 'goblin_stabbers', kind, tier: 1 };
    },
    packCards(kind, jumbo, mode) { const n = (kind === 'spell' ? 3 : 4) + (RN.has('bigpacks') ? 1 : 0) + (jumbo ? 2 : 0), out = []; let g = 0;
      while (out.length < n && g++ < 200) { const c = RN.randomCard(kind, mode); if (!out.some((o) => o.id === c.id) || g > 120) out.push(c); } return out; },
    starterPack() { return RN.packCards('unit', false, 'starter'); }, // a normal creature pack's odds, minus legendaries and mythics

    // ---- shop ----
    // After-battle shop: rerollable cards + relic + packs. Path merchant (special): 5 elite slots (cards and items), no rerolls, no packs.
    newShop(special) {
      const mk = (kind) => { const jumbo = rnd() < 0.22; return { kind, jumbo, price: RN.price(jumbo ? 7 : 5) }; };
      const packs = special ? [] : [mk('unit'), mk('spell')]; if (!special && RN.has('wagon')) packs.push(mk(rnd() < 0.6 ? 'unit' : 'spell'));
      const s = RN.s; s.shop = { special: !!special, rerolls: 0, slots: [], packs, relic: null, relicPrice: RN.price(20), qmApplied: RN.has('quartermaster') };
      RN.fillSlots();
      const left = Object.keys(G.RELICS).filter((r) => !s.relics.includes(r));
      if (left.length && !special) s.shop.relic = pick(left);
    },
    randomItem() {
      const left = Object.keys(G.RELICS).filter((r) => !RN.s.relics.includes(r)), x = rnd();
      if (x < 0.55) { const rar = pick(['uncommon', 'rare', 'rare', 'epic', 'epic', 'legendary']); return { item: { type: 'gem', rarity: rar }, price: RN.price({ uncommon: 10, rare: 15, epic: 22, legendary: 30 }[rar]) }; }
      if (x < 0.8 && left.length) return { item: { type: 'relic', id: pick(left) }, price: RN.price(18) };
      return { item: { type: 'muster' }, price: RN.price(15) };
    },
    fillSlots() { const sh = RN.s.shop; sh.slots = [];
      if (sh.special) {
        for (let i = 0, nc = RN.has('charter') ? 4 : 3; i < nc; i++) { let c = RN.randomCard(rnd() < 0.8 ? 'unit' : 'spell', 'special'), g = 0; while (g++ < 8 && sh.slots.some((o) => o.card && o.card.id === c.id)) c = RN.randomCard(rnd() < 0.8 ? 'unit' : 'spell', 'special'); sh.slots.push({ card: c, price: RN.price(Math.round(G.cardPrice(c) * 1.25)) }); }
        for (let i = 0; i < 2; i++) { let it = RN.randomItem(), g = 0; while (g++ < 6 && it.item.type === 'relic' && sh.slots.some((o) => o.item && o.item.id === it.item.id)) it = RN.randomItem(); sh.slots.push(it); }
        return;
      }
      for (let i = 0; i < 4; i++) { const c = RN.randomCard(rnd() < 0.75 ? 'unit' : 'spell', null); sh.slots.push({ card: c, price: RN.price(G.cardPrice(c)) }); } },
    price: (p) => (RN.has('quartermaster') ? Math.max(1, Math.round(p * 0.75)) : p),
    buyItem(it) { const s = RN.s; if (it.type === 'gem') s.gems.push(it.rarity); else if (it.type === 'relic') { s.relics.push(it.id); RN.gotRelic(it.id); } else if (it.type === 'muster') s.bonusTeam = (s.bonusTeam || 0) + 1; },
    // a relic just bought that changes the shop it was bought in takes effect at once: the Quartermaster's 25% comes off
    // every price still on the table (cards, packs, the relic slot), not only after the next restock
    gotRelic(id) { const sh = RN.s && RN.s.shop; if (id !== 'quartermaster' || !sh || sh.qmApplied) return; sh.qmApplied = true;
      const d = (p) => (p > 0 && isFinite(p) ? Math.max(1, Math.round(p * 0.75)) : p);
      for (const o of sh.slots || []) if (o && o.price != null) o.price = d(o.price); for (const p of sh.packs || []) if (p && p.price != null) p.price = d(p.price); if (sh.relicPrice) sh.relicPrice = d(sh.relicPrice); },
    itemInfo(it) {
      if (it.type === 'gem') return { name: `${G.RAR[it.rarity].name} Gemstone`, desc: `Evolves any ${G.RAR[it.rarity].name.toLowerCase()} unit one tier, no duplicate needed.`, col: G.RAR[it.rarity].color };
      if (it.type === 'relic') return { name: G.RELICS[it.id].name, desc: G.RELICS[it.id].desc + ' (Relic, lasts the whole run.)', col: '#ffc531' };
      return { name: 'Muster Horn', desc: '+1 team size for the rest of the run.', col: '#6aa8ff' };
    },
    rerollCost(shop) { const sh = shop || RN.s.shop; if (!sh) return 2; if (sh.special) return Infinity; const c = (RN.has('haggler') ? 0 : 2) + sh.rerolls; return RN.has('dice') ? Math.min(5, c) : c; }, // Loaded Dice: never more than $5

    // ---- rewards ----
    // Unused team slots pay out: field a leaner army for more gold (high risk, high reward).
    reward(unused, kind) {
      const s = RN.s, lines = [];
      const interest = Math.min(RN.has('warchest') ? 10 : 5, Math.floor(s.money / 10));
      const sea = G.Sea && G.Sea.kinds && G.Sea.kinds[kind]; // a fight at sea (js/sea.js): its own line; the plunder comes after
      lines.push(sea ? [sea.won, sea.reward] : [kind === 'ambush' ? 'Ambush repelled' : kind === 'mimic' ? 'Mimic slain' : 'Territory claimed', kind === 'elite' || kind === 'ambush' ? 15 : kind === 'boss' ? 20 : kind === 'tame' || kind === 'mimic' ? 6 : 10]);
      if (unused > 0) lines.push([`Unused team slots ×${unused}`, unused]);
      if (interest) lines.push([`Interest ($1 per $10)`, interest]);
      if (RN.has('trophies')) lines.push(['Trophy Rack', 3]);
      return lines;
    },

    // ---- map: left to right web of nodes ----
    genMap() {
      const cols = 8, nodes = [], edges = [];
      nodes.push({ id: 'start', col: 0, y: 0.5, type: 'camp' });
      const typeW = [['battle', 42], ['event', 18], ['tame', 15], ['shop', 14], ['elite', 11]];
      const rollType = () => { let x = rnd() * 100; for (const [t, w] of typeW) { x -= w; if (x <= 0) return t; } return 'battle'; };
      const prev = [[nodes[0]]];
      for (let c = 1; c < cols - 1; c++) {
        const n = 2 + ((rnd() * 3) | 0), col = [];
        for (let i = 0; i < n; i++) {
          let type = c === 1 ? 'battle' : rollType();
          if (c === 4 && i === 0) type = 'shop';
          if (c === 6 && i === n - 1) type = rnd() < 0.5 ? 'shop' : 'event';
          const nd = { id: `n${c}_${i}`, col: c, y: (i + 0.5) / n + (rnd() - 0.5) * 0.08, type }; nodes.push(nd); col.push(nd);
          if (type === 'tame') nd.beast = RN.pickBeast(RN.s.stage); // the den's beast is known on the map (hover / hold the node)
        }
        prev.push(col);
      }
      const boss = { id: 'boss', col: cols - 1, y: 0.5, type: 'boss' }; nodes.push(boss); prev.push([boss]);
      for (let c = 0; c < prev.length - 1; c++) {
        const A = prev[c], Bc = prev[c + 1];
        A.forEach((a, i) => { const j = Math.round((i / Math.max(1, A.length - 1)) * (Bc.length - 1)); edges.push([a.id, Bc[j].id]); if (rnd() < 0.45 && Bc[j + 1]) edges.push([a.id, Bc[j + 1].id]); });
        Bc.forEach((b) => { if (!edges.some((e) => e[1] === b.id)) { const a = A[Math.min(A.length - 1, Math.round((Bc.indexOf(b) / Math.max(1, Bc.length - 1)) * (A.length - 1)))]; edges.push([a.id, b.id]); } });
      }
      RN.s.map = { nodes, edges }; RN.s.node = 'start'; RN.s.visited = ['start'];
    },
    nextNodes() { return RN.s.map.edges.filter((e) => e[0] === RN.s.node).map((e) => RN.s.map.nodes.find((n) => n.id === e[1])); },

    // ---- beast dens: the wild beast's rarity is set by the stage (G.tameRarity); you fight it as a pack alpha one tier
    // above the card you tame (with the boss bonus), and lesser beasts of its pack run ahead of it ----
    pickBeast(st) {
      const rar = G.tameRarity(st), bk = G.BIOME_KEYS[st] || 'forest', l = G.tameables().filter((d) => d.rarity === rar);
      if (!l.length) return pick(G.tameables()).id;
      const fav = l.filter((d) => d.biomes && d.biomes.includes(bk));
      return pick(fav.length && rnd() < 0.5 ? fav : l).id;
    },
    denBeast() { // the beast waiting at the current (or given) den node
      const st = RN.s.stage, rar = G.tameRarity(st), node = RN.s.map && RN.s.map.nodes.find((n) => n.id === RN.s.node);
      return node && node.beast && G.UNITS[node.beast] && G.UNITS[node.beast].rarity === rar ? node.beast : null;
    },
    beastDen() {
      const st = RN.s.stage, rar = G.tameRarity(st), S = G.BEAST_DEN.stages, [tier, n, escT, aHp, aAtk] = S[Math.min(S.length - 1, st)];
      const id = RN.denBeast() || RN.pickBeast(st), tame = tier;
      const army = [{ card: { id, kind: 'unit', tier, boss: true, tame, uid: 'w0', alphaHp: aHp || 1, alphaAtk: aAtk || 1 }, x: 490, y: 146, wild: true }];
      const lo = G.RAR[rar].idx - 1, race = G.UNITS[id].race;
      const pool = G.tameables().filter((d) => G.RAR[d.rarity].idx === lo && d.id !== id), kin = pool.filter((d) => d.race === race);
      for (let i = 0; i < n; i++) { const e = pick(kin.length && rnd() < 0.6 ? kin : pool.length ? pool : [G.UNITS.dire_wolves]);
        army.push({ card: { id: e.id, kind: 'unit', tier: Math.min(3, escT), uid: 'w' + (i + 1) }, x: 420 + rnd() * 16, y: 146 + (i - (n - 1) / 2) * Math.min(62, 200 / Math.max(1, n)) + (rnd() - 0.5) * 10 }); }
      return army;
    },

    // ---- enemy armies: an army in front, a bigger "boss" creature behind ----
    enemyArmy(kind, col) {
      const st = RN.s.stage, d = st + (col || 0) / 7;
      if (kind === 'tutorial') return [{ card: { id: 'goblin_stabbers', kind: 'unit', tier: 1, n: 2, uid: 'e0' }, x: 430, y: 146 }];
      if (kind === 'tame') return RN.beastDen();
      if (kind === 'mimic' && G.Mimic) return G.Mimic.army(); // a chest that bit back: a beast den's strength (js/mimic.js)
      if (kind === 'ambush' && G.Ambush) return G.Ambush.army(col); // two scouts + a hidden fortress-sized war party (js/ambush.js)
      if (G.Sea && G.Sea.kinds && G.Sea.kinds[kind]) return G.Sea.army(kind); // pirates, merfolk + kraken, a dragon turtle: fortress strength (js/sea.js)
      if (kind === 'boss' && RN.s.orcusPhase === 2 && G.Orcus && G.Orcus.isFinal(kind, RN.s)) return G.Orcus.army2(); // reloaded mid-way through Orcus's last stand: his last form (js/units/orcus.js)
      // fortress: only slightly bigger army; its leader is one rarity step higher
      const maxRar = Math.min(5, 1 + Math.floor(d * 0.9));
      let budget = 1.5 + d * 2.4 + (kind === 'elite' ? 1 : 0);
      const bk = G.BIOME_KEYS[st] || 'forest', home = G.BIOME_RACES[bk] || ['Goblins', 'Orcs'];
      const pool = Object.values(G.UNITS).filter((u) => !u.hidden && G.RAR[u.rarity].idx <= Math.min(maxRar, 3) && u.rarity !== 'mythic');
      const races = [pick(home), pick(home)];
      const biomeFav = pool.filter((u) => u.biomes && u.biomes.includes(bk));
      const army = []; let guard = 0;
      while (budget > 0.5 && guard++ < 40) {
        const fav = biomeFav.filter((u) => u.cost <= budget + 0.5);
        const opts = fav.length && rnd() < 0.45 ? fav : pool.filter((u) => u.cost <= budget + 0.5 && (races.includes(u.race) || rnd() < 0.2));
        if (!opts.length) break; const u = pick(opts); budget -= u.cost;
        const tier = Math.min(3, 1 + (rnd() < d * 0.35 ? 1 : 0) + (rnd() < (d - 3) * 0.3 ? 1 : 0));
        army.push({ card: { id: u.id, kind: 'unit', tier, uid: 'e' + army.length } });
      }
      // place: melee in front, ranged behind
      const melee = army.filter((a) => !G.UNITS[a.card.id].ranged), ranged = army.filter((a) => G.UNITS[a.card.id].ranged);
      melee.forEach((a, i) => { a.x = 380 + (i % 2) * 24 + rnd() * 10; a.y = 50 + ((i + 0.5) / melee.length) * 190; });
      ranged.forEach((a, i) => { a.x = (kind === 'elite' ? 480 : 500) + rnd() * 30; a.y = 60 + ((i + 0.5) / ranged.length) * 170; });
      // the boss behind the army
      const bossByStage = [[['forest_troll', 'cyclops'], 1], [['frost_giant', 'yeti', 'cyclops'], 1], [['red_dragon', 'fire_giant', 'cyclops'], 2], [['beholder', 'mind_flayer', 'stone_golem'], 2],
        [['white_dragon', 'frost_giant', 'ice_golem'], 2], [['lava_golem', 'fire_giant', 'red_dragon'], 3], [['cerberus', 'chain_devil', 'black_dragon'], 3], [['necromancer', 'black_dragon'], 3], [['balor', 'black_dragon'], 1]];
      const bossPick = () => { if (st >= G.BIOMES.length - 1 && G.UNITS.orcus) return { id: 'orcus', tier: 1 }; /* the final boss (js/units/orcus.js) */ const [ids, tier] = bossByStage[st] || bossByStage[0]; const id = ids.find((k) => G.UNITS[k]) || 'forest_troll'; return { id, tier: G.UNITS[id] && G.UNITS[id].rarity === 'mythic' ? 1 : tier }; };
      if (kind === 'boss') { const b = bossPick(); army.push({ card: { id: b.id, kind: 'unit', tier: b.tier, boss: true, uid: 'boss' }, x: 585, y: 146 }); }
      else if (st > 0 || col >= 3 || kind === 'elite') {
        const lr = Math.min(kind === 'elite' ? 4 : 3, maxRar + (kind === 'elite' ? 1 : 0)), lo = Math.min(kind === 'elite' ? 3 : 2, lr - 1);
        const bp = Object.values(G.UNITS).filter((u) => !u.hidden && u.rarity !== 'mythic' && G.RAR[u.rarity].idx <= lr && G.RAR[u.rarity].idx >= lo && u.cost >= 2);
        if (bp.length) army.push({ card: { id: pick(bp).id, kind: 'unit', tier: Math.min(3, 1 + Math.floor(d / 2)), boss: true, uid: 'b' }, x: kind === 'elite' ? 548 : 580, y: 120 + rnd() * 50 });
      }
      return army;
    },

    // ---- events ----
    // extraGold: bonus coins found alongside a non-gold cache (Treasure Map); add it when the chest opens
    rollEvent() {
      const x = rnd(), map = RN.has('treasuremap'), extra = map ? 4 : 0;
      if (x < 0.35) return { type: 'gold', amount: 6 + ((rnd() * 10) | 0) + (map ? 6 : 0), extraGold: 0 };
      if (x < 0.6) { const r = RN.rollRarity(); return { type: 'gem', rarity: r === 'mythic' ? 'legendary' : r, extraGold: extra }; }
      if (x < 0.85) return { type: 'scroll', options: RN.packCards('spell').slice(0, 3), extraGold: extra };
      return { type: 'card', card: RN.randomCard('unit'), extraGold: extra };
    },
    useGem(gemIdx, card) { const g = RN.s.gems[gemIdx]; if (!g || G.UNITS[card.id].rarity !== g || (card.tier || 1) >= 3 || g === 'mythic') return false; card.tier = (card.tier || 1) + 1; RN.s.gems.splice(gemIdx, 1); return true; },
    rnd, pick,
  };
  return RN;
})();
