// relic reworks + new relic (base data lives in data.js; adjusted here)
if (G.RELICS.haggler) Object.assign(G.RELICS.haggler, { desc: 'Rerolls start at $0 (then $1, $2, ...).' });
if (G.RELICS.quartermaster) Object.assign(G.RELICS.quartermaster, { desc: 'Everything in shops costs 25% less, rounded down.' });
G.RELICS.wagon = { id: 'wagon', name: "Merchant's Wagon", desc: 'Every shop stocks a third booster pack.', icon: 'wagon' };
G.BIOME_KEYS = ['forest', 'tundra', 'volcano', 'caves', 'grotto', 'magma', 'styx', 'hell', 'throne'];
// species that feel at home in each biome (enemy armies lean on these)
G.BIOME_RACES = { // (ambush scouts; kept inside each biome's hard rules in js/bosswaves.js: no demons in world 1, no angels in world 3)
  forest: ['Goblins', 'Orcs', 'Elves', 'Beasts', 'Humans', 'Plants'], tundra: ['Giants', 'Beasts', 'Constructs', 'Humans'],
  volcano: ['Giants', 'Dragonkind', 'Constructs', 'Orcs'], caves: ['Goblins', 'Aberrations', 'Undead', 'Constructs', 'Dragonkind', 'Beasts', 'Plants'],
  grotto: ['Constructs', 'Giants', 'Beasts', 'Aberrations', 'Undead', 'Plants'], magma: ['Demons', 'Giants', 'Constructs', 'Dragonkind'],
  hell: ['Demons', 'Undead', 'Dragonkind', 'Aberrations'], styx: ['Undead', 'Demons', 'Aberrations', 'Beasts', 'Plants'], throne: ['Demons', 'Undead', 'Dragonkind'],
};
// beast dens offer rares in stage 1, epics in stage 2 and legendaries in the final stage, so the wild monsters of those
// rarities can be tamed too (beasts and monsters only; mythics never)
for (const id of ['minotaur', 'wyvern', 'hydra', 'cerberus', 'red_dragon', 'white_dragon', 'green_dragon', 'blue_dragon', 'black_dragon', 'phoenix']) if (G.UNITS[id]) G.UNITS[id].tameable = true;
// beasts trimmed from the player's pool (packs, shops, events, summons) but still met in the wild as enemies and den
// escorts: the generic vermin and the extra wolf packs (Wolves stay; Ice Wolves were already enemy-only); and the Halfling Scrappers, Torchbearers and
// Militia Archers, whom the player no longer recruits either (user, 23 Dec)
for (const id of ['giant_rats', 'wild_boars', 'dire_wolves', 'worgs', 'hobbits', 'torchbearers', 'militia_archers']) if (G.UNITS[id]) G.UNITS[id].enemyOnly = true;
// where a boss takes its place: close behind its front ranks, well clear of its own gatehouse (js/battle.js backs it off
// further if its body needs the room)
G.BOSS_X = 505;
// the shooters part around the boss (or leader) standing among them: half in the rows above it, half below
G.partAround = (army) => {
  const b = army.find((a) => a.card.boss || a.card.lead); if (!b) return army;
  const L = army.filter((a) => a !== b && G.UNITS[a.card.id] && G.UNITS[a.card.id].ranged && a.x > 450).sort((p, q) => p.y - q.y); if (!L.length) return army;
  const big = G.UNITS[b.card.id] && G.UNITS[b.card.id].big, up = b.y - (big ? 56 : 40), dn = b.y + (big ? 34 : 32), n = L.length === 1 ? (L[0].y < b.y && !big ? 1 : 0) : Math.floor(L.length / 2);
  L.forEach((a, i) => { const [y0, y1, k, m] = i < n ? [Math.min(54, up), up, i, n] : [dn, 232, i - n, L.length - n];
    if (i < n ? a.y > up : a.y < dn || (n && L[0].y > up)) a.y = Math.round(i < n ? y1 - (m - 1 - k) * Math.min(36, (y1 - y0) / Math.max(1, m - 1)) : y0 + k * Math.min(36, (y1 - y0) / Math.max(1, m - 1))); });
  return army;
};
// A final boss is seen whole when the armies line up: nobody of its escort, nor their health bars, stands before, behind or under any part of it.
// L: how far to the left each boss reaches in every 8 rows of the field from the top (measured: work/dens/bands.js; it stands at G.BOSS_X, y 146); ROOM: the room its
// escorts take around the spot they are put on [left, right, up, down], a pack all together (work/dens/boxes.js). Each moves as little as it must
{ const L = {
    vharzul: [999, 999, 470, 470, 486, 471, 466, 444, 435, 432, 433, 441, 473, 480, 482, 482, 485, 484, 481, 491],
    vharzul_reforged: [467, 468, 485, 466, 459, 452, 433, 428, 421, 421, 428, 460, 473, 480, 478, 479, 482, 481, 477, 478],
    chain_queen: [999, 467, 466, 510, 490, 490, 490, 491, 491, 486, 480, 476, 481, 491, 488, 492, 493, 481, 480, 484],
    chain_queen2: [487, 486, 483, 483, 484, 484, 485, 484, 479, 473, 468, 469, 485, 481, 482, 486, 483, 472, 472, 476],
    miasmar: [445, 439, 438, 442, 441, 442, 449, 458, 457, 454, 455, 456, 456, 455, 455, 453, 453, 452, 451, 451],
    miasmar_unmasked: [421, 427, 425, 425, 426, 421, 443, 441, 438, 439, 440, 440, 440, 439, 438, 438, 436, 436, 435, 435],
    omvara: [448, 434, 433, 426, 405, 400, 402, 372, 368, 372, 388, 414, 396, 378, 381, 451, 441, 435, 436, 435, 458],
    omvara_unbound: [424, 422, 422, 422, 428, 419, 404, 388, 386, 392, 446, 450, 451, 457, 455, 444, 426, 423, 426, 422, 428, 500] },
  ROOM = { soulmonger: [-31, 31, -84, 6], imp: [-34, 26, -40, 34], lemure: [-29, 28, -43, 34], quasit: [-16, 12, -33, 34], dretch: [-14, 8, -36, 34], hellhound: [-29, 22, -36, 34], gorehowler: [-21, 16, -55, 5], glabrezu: [-40, 13, -67, 6], hound_rider: [-45, 28, -60, 6], stormhoof: [-23, 32, -68, 4], chain_devil: [-17, 18, -61, 6], horned_devil: [-20, 38, -68, 6], cerberus: [-49, 38, -76, 6],
    kobolds: [-31, 24, -38, 34], kobold_slingers: [-22, 24, -37, 34], dragonfolk: [-19, 18, -38, 34], drakebrute: [-30, 33, -56, 4], wyrmsworn: [-27, 34, -73, 34], drake_rider: [-41, 53, -79, 7], wyvern: [-49, 66, -73, 6] };
  G.clearBoss = (army) => { const b = army.find((a) => a.card.boss), O = b && L[b.card.id]; if (!O) return army; const BAR = 11, GAP = 6, put = [];
    const room = (a) => { const d = G.UNITS[a.card.id] || {}, r = d.rad || 8; return ROOM[a.card.id] || [-r * 3.2, r * 3, -Math.max(36, r * 5.5), (d.count || 1) > 1 ? 34 : 6]; }, edge = (y0, y1) => { let m = 999; for (let k = Math.max(0, y0 >> 3); k <= y1 >> 3 && k < O.length; k++) m = Math.min(m, O[k]); return m; };
    for (const a of army.filter((q) => q !== b).sort((p, q) => { const f = (z) => { const r = room(z); return (r[1] - r[0]) * (r[3] - r[2]); }; return f(q) - f(p); })) { const [l, r, t, d] = room(a); let best = null;
      const cost = (x, y) => { const over = Math.max(0, x + r + GAP - Math.min(550, edge(y + t - BAR, y + d + 2))), early = Math.max(0, 306 - x - l * 0.8); let c = (x - a.x) ** 2 * 0.5 + (y - a.y) ** 2 + (over ? 4e4 + over * over * 60 : 0) + (early ? 2e4 + early * early * 60 : 0);
        for (const q of put) { const ox = Math.min(x + r, q.x + q.r[1]) - Math.max(x + l, q.x + q.r[0]), oy = Math.min(y + d, q.y + q.r[3]) - Math.max(y + t, q.y + q.r[2]); if (ox > 0 && oy > 0) c += ox * oy * 1.6; } return c; };
      const y1 = d > 20 ? 206 : 232; { const y = Math.min(a.y, y1); best = [cost(a.x, y), a.x, y]; }
      for (let x = 312; x <= 540; x += 6) for (let y = 56; y <= y1; y += 6) { const c = cost(x, y); if (c < best[0]) best = [c, x, y]; }
      a.x = best[1]; a.y = best[2]; put.push({ x: a.x, y: a.y, r: [l, r, t, d] }); }
    return army; }; }
// does gem g evolve this card? A rarity's gem fits units and spells of that rarity; the Prismatic gem fits any of them. Never a
// card already at tier 3, or a mythic (mythics don't evolve). gemTargets: every card you hold that it would evolve
G.gemTargets = (g) => [...RN.s.hand, ...RN.s.spells].filter((cd) => G.gemFits(g, cd));
G.topTier = (cd) => (G.chal('stars') && !(cd && cd.kind === 'spell') && (G.Run.s.hand || []).filter((c) => (c.tier || 1) > 2).length >= G.STARS ? 2 : 3); // (how high a card of yours can evolve now: js/challenges.js)
G.gemFits = (g, cd) => { const d = cd && (cd.kind === 'spell' ? G.SPELLS : G.UNITS)[cd.id]; return !!d && (cd.tier || 1) < G.topTier(cd) && d.rarity !== 'mythic' && g !== 'mythic' && (g === 'prismatic' || d.rarity === g); };
// How often an evolve gem turns up, all in one place. They are a find, not the way up: what tiers a warband up are copies, from packs, shops and
// rerolls (G.KIN: the share of cards there, units and spells, that are drawn from those you already own and can still evolve, at the same odds of rarity; never one you have at Tier 3, not even for a second copy).
// fort, boss: in a strongbox; world: in that of a boss that ends a world (1-3, 2-3); chest: in a lone treasure chest; trove: one of its three; cache, bush: events; fish: its weight among the catches; shop: an elite merchant's shelf, never two at once
G.GEMS = { fort: 0.14, boss: 0.14, world: 0.6, chest: 0.13, trove: 0.4, cache: 0.09, bush: 0.11, fish: 5, shop: 0.26 }; G.KIN = 0.05; G.KIN_SPELL = 0.107; G.KIN_LEG = { n: 3, of: { Aberrations: 2 } /* (user, 28 Dec: "after only owning 2 of them rather than 3, because there aren't many of them") */, share: 0.05 }; /* (user, 28 Dec: "reduce the chances to find your evolution/tier up card and your legendary to be a 5% higher chance rather than 7%"; the spells' share by as much. When a legendary comes up, 5 in 100 are drawn from those of a species or class you have three units of: RN.kinLegends; legendaries come no more often for it) */ // (there are fewer spells than units to a rarity: with this share an owned one gains about as much, some 2 points)
// which gem it is: the rarer, the less often, everywhere (percent: common, uncommon, rare, epic, legendary, Prismatic). Better places
// leave the plain ones out, later worlds lean a little to the dear ones; the clovers work on epic and up, as they do for cards
G.GEM_ODDS = { found: [44, 29, 16, 7, 2.5, 1.5], // caches, bushes, sunken chests, wishing wells
  trove: [0, 48, 31, 13, 5, 3], shop: [0, 45, 30, 14, 7, 4], // a trove's chest; an elite merchant's table
  hoard: [[0, 58, 30, 9, 3, 0], [0, 48, 34, 13, 5, 0], [0, 40, 35, 18, 7, 0]], // by world: what mimics, pirates and merfolk hand over
  giant: [0, 42, 34, 17, 7, 0], // a giant's gullet
  fort: [[60, 40, 0, 0, 0, 0], [30, 45, 25, 0, 0, 0], [0, 50, 35, 15, 0, 0]], boss: [[0, 65, 35, 0, 0, 0], [0, 50, 36, 14, 0, 0], [0, 40, 35, 19, 6, 0]], // strongboxes
  world: [[0, 30, 38, 20, 8, 4], [0, 15, 38, 28, 12, 7], [0, 15, 38, 28, 12, 7]] }; // those of the bosses that end a world: a finer gem on average, a Prismatic one now and then (user, 23 Dec: it used to be certain)
G.rollGem = (kind, R, best) => { // best: a giant's gullet
  const RN = G.Run, s = (RN && RN.s) || {}, T = G.GEM_ODDS[best ? 'giant' : kind] || G.GEM_ODDS.found, w0 = Array.isArray(T[0]) ? T[G.worldOf(s.stage)] : T, k = s.relics && RN.has('clover') ? 2 : s.relics && RN.has('clover3') ? 1.5 : 1, w = w0.map((v, i) => (i === 4 && G.chal('common') ? 0 : i >= 3 ? v * k : v)) /* (no legendaries: no gem for them) */, tot = w.reduce((a, b) => a + b, 0);
  const one = () => { let x = R() * tot, i = 0; while (i < 5 && (x -= w[i]) > 0) i++; while (!w[i]) i--; return i; }, i = one(); return i === 5 ? 'prismatic' : G.RARITIES[i].id; };
// units that are found and not bought (chests, strongboxes, hoards, bushes, castaways, deserters): the further the run, the better, by
// degrees. up: what the weight of each rarity gains with every stage (common to mythic); t2: the chance, per stage, that it comes as Tier 2.
// It never goes wild: epics and up always start at Tier 1, nothing is found at Tier 3, and mythics stay as rare as ever
G.FOUND = { up: [-0.085, 0, 0.14, 0.16, 0.1, 0], t2: [0.08, 0.06, 0.03, 0, 0, 0] };
G.GEM_PRICE = { common: 6, uncommon: 10, rare: 15, epic: 22, legendary: 30, prismatic: 38 }; G.gemSell = (g) => Math.floor((G.GEM_PRICE[g] || 6) * (G.Run && G.Run.s && G.Run.has('loupe') ? Math.max(0.5, G.Run.discount()) : 0.5) + 1e-6); // (an elite merchant's price for a gem; you get half of it back, like for a card; with the Jeweler's Loupe all of what he asks of you)
G.MAGIC_PACK = 0.8; // (how often an ordinary merchant's second booster is a magic one: newShop)
G.RARE_GOODS_1 = 0.75; // (an elite merchant's rare goods, in 1-1 only: user, 30 Dec: "Reduce all 'rare goods' that elite merchants sell in 1-1 by 25% cost")
G.PACK_PRICE = { unit: [6, 8], spell: [5, 7] }; // (plain, jumbo; magic ones $1 cheaper than the others, elite ones as well: user, 29 Dec: "Make magic packs $1 cheaper")
G.ELITE_PACK_PRICE = { unit: 20, spell: 16 }; // (a plain jumbo is $8; an epic card $12, a legendary $18)
G.tameables = () => { const l = Object.values(G.UNITS).filter((d) => d.tameable && !d.hidden && d.rarity !== 'mythic'); return l.length ? l : ['dire_wolves', 'forest_troll', 'cyclops'].map((k) => G.UNITS[k]).filter(Boolean); };
// the enemy curve by difficulty d (stage + column / 7): army budget = base + per·d (+1 at a fortress); each enemy is tier 2
// with chance t2·d and tier 3 with chance t3·(d − t3from); the army's leader is tier 1 + floor(d / leaderStep)
G.ENEMY_CURVE = { base: 1.8, per: 1.46, t2: 0.22, t3: 0.17, t3from: 4.5, leaderStep: 3.6, rar: 0.6, fight: [1.15, 1.3, 1.3, 1.15, 1.15, 1.15, 1.15, 0.98, 1.05] /* (user, 28 Dec: "Ensure random 3-3 battles aren't harder than the fortresses"; "ensure that 3-3 battles are tougher than 3-2 battles": measured with the same teams, won 94 / 89 / 81 %, the fortresses 87 / 76 / 62 %) */, fort: [1, 1.05, 1.12, 1.05, 1.08, 0.94, 1.26, 1.06, 0.84] }; // fort: a fortress' budget, by stage (as hard as a beast's den there, a little less than the stage's boss; user, 28 Dec: "The more end-game fortresses should be quite challenging … As long as theyre not around the same strength as each floor's boss": 3-1 and 3-3 up, 3-2 already comes just below its boss) // fight: a normal battle's budget, by stage (v0.9.48: they were won too easily; fortresses and bosses as they were). // rar: how fast rarer enemies come in (1 + floor(rar x d): rares from the middle of 1-2, epics from 2-1). v0.9.33: rar 0.9 -> 0.6, t2 0.35 -> 0.22, leaderStep 3 -> 3.6, tier 3 only from the end of 2-2 (t3from 3 -> 4.5, t3 0.13 -> 0.17, about as many as before by 3-3): a tier-2 epic in a regular 1-3 fight was what broke armies of tiered-up commons
// // v0.9.26: was base 1.5, per 2.1; your team grows by 2 a stage instead of 3, and the enemy's budget keeps the same share of it. v0.9.16 (rarer epics and up for the player): was per 2.4, t3 0.3, leaderStep 2. v0.9.17: t3 0.15 -> 0.13 (legendaries and mythics carry less health now, so late teams are a little lighter)
// a fortress is hard, but never harder than the boss of its stage (user, 29 Dec: "In 2-1, I just fought a fortress with a couple units and a tier 2 fourfist, but then the boss was a tier 1 goblin king … The fourfist fight layout was fine, but he should have been a tier 1 for sure. Ensure fortresses are difficult, but never harder than
// their respective boss"). Its worth: what each unit costs x tier [1, 1.55, 3.4], its leader's x 1.3 if epic, x 1.8 if legendary (fitted on 900 fights against the bosses of the same stage, by the same teams). Above cap its troops come a tier lower, then fewer; below low they come a tier higher.
// lead: the rarest leader by stage (3 epic, 4 legendary); a legendary one is Tier 1 in the second world, Tier 2 in the last. 3-3 has no cap: the final bosses are harder than anything there. Ambushes are left as they come
G.FORT = { tier: [1, 1.55, 3.4], epic: 1.3, legendary: 1.8, cap: [4.7, 8.8, 13, 18.5, 26, 28, 42, 50], low: [3, 7.2, 9.5, 16.5, 22, 24, 32, 40], lead: [2, 2, 3, 4, 4, 4, 4, 4, 4] };
G.fortWorth = (army) => { const F = G.FORT; return army.reduce((n, a) => { const u = G.UNITS[a.card.id]; return n + G.armyCost(u) * F.tier[(a.card.tier || 1) - 1] * (a.card.lead ? F[u.rarity] || 1 : 1); }, 0); };
G.fortFit = (army, st) => { const F = G.FORT, cap = F.cap[st] || 1e9, low = F.low[st] || 0, cost = (a) => G.armyCost(G.UNITS[a.card.id]), men = () => army.filter((a) => !a.card.lead); let n = 40;
  while (G.fortWorth(army) > cap && n-- > 0) { const M = men(), up = M.filter((a) => a.card.tier > 1).sort((a, b) => b.card.tier - a.card.tier || cost(b) - cost(a))[0]; if (up) up.card.tier--; else if (M.length > 2) army.splice(army.indexOf(M.sort((a, b) => cost(a) - cost(b))[0]), 1); else break; }
  for (n = 6; n > 0 && G.fortWorth(army) < low; n--) { const w = G.fortWorth(army), up = men().filter((a) => a.card.tier < (st > 4 ? 3 : 2) && w + cost(a) * (F.tier[a.card.tier] - F.tier[a.card.tier - 1]) <= cap).sort((a, b) => cost(a) - cost(b))[0]; if (!up) break; up.card.tier++; }
  return army; };
// what a unit counts for in an enemy army's budget: its cost, or its armyCost (money units take little of YOUR team, but fight like units of their old cost)
G.armyCost = (u) => u.armyCost || u.cost;
G.START_GOLD = 1; // what a run begins with
// gold for a win, by kind of fight
G.WIN_GOLD = { battle: 5, elite: 8, ambush: 8, boss: 10, tame: 0, mimic: 3 }; // (the win itself; a beast's den pays only your interest: the prize is the beast, see payLines in js/scenes.js)
G.TAME_RARITY = ['rare', 'epic', 'legendary']; // by world (1-x, 2-x, 3-x): how strong a mimic or a treasure guard is there (gems: G.GEM_ODDS; dens roll theirs: G.tameOdds)
// a beast den's rarity is rolled per den: in world 1 three in a hundred are legendary, a fifth epic, the rest rare; the chance of both goes up by half with each world (legendary 3.1 / 4.7 / 7%: about one on all the maps of a run together; user, 23 Dec. It was 10% up to v0.9.80, 2% in v0.9.81)
G.TAME_ODDS = { legendary: 0.031, epic: 0.2, up: 1.5 };
G.worldOf = (st) => Math.min(2, Math.floor((st || 0) / 3)); // 0 the overworld, 1 the underdark, 2 hell
G.tameOdds = (st) => { const O = G.TAME_ODDS, k = Math.pow(O.up, G.worldOf(st)), legendary = O.legendary * k, epic = O.epic * k; return { rare: 1 - legendary - epic, epic, legendary }; };
// what the merchants, the boosters and the road have to offer in this run: every card there is, and whom you tamed that no merchant knows (the dragon turtle: js/sea.js). User, 29 Dec: "If the player chooses to tame the turtle, it then becomes accessible in the shops like normal cards for that run"
G.onSale = (d) => (!d.hidden && !d.enemyOnly && !(G.CHALLENGE_LOCKS && G.CHALLENGES.some((q) => q.mythic === d.id) && !G.challengeWon(d.id))) || !!(d.seaTame && G.Run && G.Run.s && (G.Run.s.tamed || []).includes(d.id));
G.tameTier = (st, id) => { const w = G.worldOf(st), r = id ? G.UNITS[id].rarity : ''; return r === 'legendary' && w === 2 && st < 8 ? 2 : r === 'rare' && st >= 2 ? Math.min(3, w + 2) : w + 1; }; // every beast of a den, and the card you tame, is of the world's own tier; but a legendary one is Tier 3 only at 3-3, the last stage (3-1, 3-2: Tier 2), and a rare one is a tier up from 1-3 on (user, 30 Dec: "Rares in tame battles in 1-3 and up should be tier 2 or higher, so they don't have such a large army, and theyre the strongest units in the battle": before, eight came with one at 2-3)
G.tameRarity = (st) => G.TAME_RARITY[Math.min(G.TAME_RARITY.length - 1, Math.floor((st || 0) / 3))];
// (stages: a mimic's fight takes its measure from these; a beast's den uses fights, below) den fights per stage (1-1 ... 3-3): [the alpha's tier (it also gets the boss bonus), how many lesser beasts (one rarity
// down) guard it, their tier] (see G.BEAST_DEN below). Tuned so a typical warband for the
// stage wins a bit over half the time (beasts/sim.js)
// WHAT AN ENEMY IS WORTH (user, 27 Dec: "The enemy units shouldn't have randomly higher stats ... they should be receiving these stat bonuses or combat bonuses due to their TEAM comp, not just because"):
// in battles, fortresses, ambushes and beast dens everybody has the stats of his card, and what he has beyond them comes from the traits his side has together (G.activeTraits, as on ours). Until v0.9.165
// a leader had +25% health and +15% attack, a den's beast up to three times its health. Only bosses (js/bosswaves.js, js/finalboss.js), mimics and what comes out of the sea have numbers of their own.
// FOE_COMP(stage): how often an army takes one who shares a species or a class with those it has
G.FOE_COMP = (st) => Math.min(0.75, 0.3 + 0.06 * st);
// v0.9.12: [beast tier, escorts, escort tier, pack leader health ×, attack ×]. The rare / epic / legendary beast is tier 1 at
// X-1 and tier 2 from X-2 (the card you tame matches it); dens stay hard through a tougher pack leader and more escorts
G.BEAST_DEN = { alphaHeal: 0.4, // v0.9.16: retuned for the new rarity odds (each alpha ~55-70% for the stage's typical warband)
  stages: [[1, 1, 1, 1.2, 1.1], [2, 2, 1, 1.6, 1.25], [2, 5, 2, 2.2, 1.35], [1, 4, 2, 2.0, 1.35], [2, 5, 2, 1.5, 1.35], [2, 5, 2, 2.8, 1.6], [1, 4, 2, 1.8, 1.45], [2, 4, 2, 1.5, 1.4], [2, 4, 2, 1.8, 1.45]], // v0.9.33: lighter leaders, and an escort less at some, from 1-3 on, for teams that grow by 2 a stage
  // was [[1,1,1,1.2,1.1],[2,2,1,1.6,1.25],[2,5,2,2.4,1.4],[1,4,2,2.2,1.4],[2,5,2,1.7,1.45],[2,6,2,3.2,1.75],[1,5,2,2.0,1.55],[2,4,2,1.8,1.5],[2,4,2,2.05,1.55]]
  // was [[1,1,1,1.3,1.1],[2,2,1,1.6,1.25],[2,4,2,2.0,1.35],[1,4,2,2.2,1.4],[2,6,2,2.8,1.6],[2,6,2,3.8,1.8],[1,6,2,4.2,1.9],[2,6,2,3.8,1.9],[2,7,2,3.8,1.9]]
  // v0.9.52: dens by rarity, per stage: [escorts (one rarity down), pack leader health ×, attack ×]; 0 instead of the
  // factors: the beast just as its card is, without even the pack leader's bonus. A legendary den is about as hard as the stage's
  // boss (3-3: as 3-2's, well under the final boss); where the bare beast is already that hard (1-1, 1-2) it waits alone
  fights: {
    // rare: [escorts, 0, 0, mates (of its own rarity), the escorts' tier, the mates']. From 1-3 on the beast is a tier up (G.tameTier) and leads a few of the rarity below it, of its own tier; in hell, where it is Tier 3 as before, five of
    // its own kind instead of three and four lesser ones. Six to eight enemies are three to six now, and as hard as before (work/comp/eo*.jsonl, health left 1-3 .63, 2-1 .58, 2-2 .42, 2-3 .61, 3-1 .43, 3-2 .41)
    rare: [[1, 0], [3, 0, 0, 1], [3, 0, 0, 0, 2], [2, 0, 0, 0, 3], [4, 0, 0, 0, 3], [4, 0, 0, 0, 3], [0, 0, 0, 5, 3, 3], [0, 0, 0, 5, 3, 3], [0, 0, 0, 5, 3, 3]],
    kin: { hill_giant: -2, giant_scorpion: 1 }, // (rare ones from 1-3 on: fewer or more of them, where the beast itself counts for more or less than its rarity)
    epic: [[0, 0], [0, 0], [2, 0], [2, 0], [3, 0], [5, 0], [3, 0], [4, 0], [4, 0]],
    legendary: [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [1, 0], [2, 0], [2, 0], [0, 0]] /* v0.9.161 (user, 27 Dec: his friend's lost run; work/comp): teams of the middle of the stage beat them 30 80 100 95 78 70 82 75 40 % of the time before */ /* (3-1, 3-2: a Tier 2 beast at the head of Tier 3 escorts, as hard as the stage's boss) */ },
  // the very first dens (1-1), by map column: a young warband has won only a fight or two. [escorts fewer]
  young: { 2: 1, 3: 0 },
  // beasts that hit above their rarity come with one fewer: a mate (a beast of their own rarity) where there is one, or an escort
  strong: { cyclops: 'mate', hill_giant: 'escort' },
  // (user, 29 Dec: "Cyclops and other epic tames, as well as the rare legendary tames, can still show up in 1-1, but theyre alone in their battle": fights.epic[0] and fights.legendary[0] stay [0, 0]; and "Let the hull giant and other rares be in the first den battle": no beast is kept out of any den)
  };
// ===== WARCAMP — run state: collection, economy, map, enemy armies, saving =====
G.Run = (() => {
  // three saves side by side, each with a run of its own (and records of its own, js/records.js). The first keeps the key it always had.
  // slot: the save chosen on the title screen · runSlot: the save RN.s belongs to, so a run set aside never lands in another's place
  const SAVE = 'warcamp_run_v1', SLOTS = 3, SLOT = 'warcamp_slot', keyOf = (k) => (k > 1 ? `${SAVE}_${k}` : SAVE), MEM = {}, INFO = {};
  let warned = false, slot = 1; try { const v = +localStorage.getItem(SLOT); if (v >= 1 && v <= SLOTS) slot = v | 0; } catch (e) { /* the first */ } let runSlot = slot;
  // relics that are no longer in the game: a saved run that owned one gets its price back, and wherever one was on offer
  // (a shop, a pack, an event) another stands in for it
  const GONE = { glassball: 20, caltrops: 14 };
  const dropGone = (d) => { for (const id in GONE) { if (!JSON.stringify(d).includes(`"${id}"`)) continue; const n = (d.relics || []).length; d.relics = (d.relics || []).filter((r) => r !== id); d.money = (d.money || 0) + GONE[id] * (n - d.relics.length);
      const L = Object.values(G.RELICS).filter((r) => (r.grade || 'plain') === 'plain' && !r.species && !r.from && !d.relics.includes(r.id)), sub = (L[(d.seed || 0) % (L.length || 1)] || { id: 'warhorn' }).id; d = JSON.parse(JSON.stringify(d).split(`"${id}"`).join(`"${sub}"`).split(`"rl_${id}"`).join(`"rl_${sub}"`)); } return d; };
  // v0.9.262 (user, 1 Jan: the Elves' stag becomes their mythic, their Roc Rider a legendary): a stag in an older save, of whatever tier, simply is the mythic now, which has one tier only. In an enemy army rolled before, a leader
  // on the stag gives way to the Elves' Archmage, and a roc among the troops, an epic until then, to an Outrider: as strong as what stood there
  const ranks = (o) => { if (Array.isArray(o)) o.forEach(ranks); else if (o && typeof o === 'object') { const c = o.card; if (c && o.x != null && /^(e\d+|b)$/.test(c.uid || '')) { if (c.id === 'moonstag') c.id = 'elf_archmage'; else if (c.id === 'roc' && !c.lead && !c.boss) c.id = 'elf_outrider'; } if (o.id === 'moonstag' && o.tier > 1) { o.tier = 1; if (o.oath) o.oath.tier = o.oath.at = 1; } for (const k in o) ranks(o[k]); } return o; };
  const rawSave = (k) => { let raw = null; try { raw = localStorage.getItem(keyOf(k)); } catch (e) {} return raw == null ? MEM[k] || null : raw; };
  const readSave = (k = slot) => { const raw = rawSave(k), M = MEM[k]; if (!raw) return null; try { const d = dropGone(JSON.parse(raw)); return /moonstag|"roc"/.test(raw) ? ranks(d) : d; } catch (e) { return M && M !== raw ? JSON.parse(M) : null; } };
  const saveFail = (e) => { console.error('Warcamp: could not write the save', e); if (warned) return; warned = true;
    if (G.toast) G.toast("This browser isn't letting Roguewar save, so this run only lasts until the page closes", '#ffb070'); };
  // JSON without reference loops (a loop would make every save fail); shared references are kept
  const safeJSON = (o) => { const stack = []; return JSON.stringify(o, function (k, v) { if (v && typeof v === 'object') { while (stack.length && stack[stack.length - 1] !== this) stack.pop(); if (stack.includes(v)) return undefined; stack.push(v); } return v; }); };
  let R = G.Art.rng(Date.now() & 0xffffff);
  const rnd = () => R(), pick = (a) => a[(rnd() * a.length) | 0];
  // left-to-right order for cards in hand: rarity, then species (spells after units), then card, then tier (high first)
  G.cardOrder = (a, b) => {
    const da = (a.kind === 'spell' ? G.SPELLS : G.UNITS)[a.id] || {}, db = (b.kind === 'spell' ? G.SPELLS : G.UNITS)[b.id] || {};
    const ri = (d) => { const i = G.RARITIES.findIndex((r) => r.id === d.rarity); return i < 0 ? 99 : i; };
    const sp = (c) => (c.kind === 'spell' ? 1 : 0), race = (c, d) => (c.kind === 'spell' ? '~spell' : d.race || '~');
    return ri(da) - ri(db) || sp(a) - sp(b) || race(a, da).localeCompare(race(b, db)) || String(a.id).localeCompare(String(b.id)) || (b.tier || 1) - (a.tier || 1);
  };
  const TAKEN = new WeakMap(); // the cards on offer that have been taken: RN.addCard, RN.evolves
  const RN = {
    s: null,
    slots: SLOTS, get slot() { return slot; }, get runSlot() { return runSlot; },
    useSlot(k) { if (!(k >= 1 && k <= SLOTS)) return; slot = k; try { localStorage.setItem(SLOT, String(k)); } catch (e) { /* for this visit only */ } },
    peek: (k = slot) => { try { const d = readSave(k); return d && d.started ? d : null; } catch (e) { return null; } }, // a save's run, to look at (not loaded)
    fresh() { runSlot = slot;
      RN.s = { stage: 0, money: G.START_GOLD, hand: [], spells: [], relics: [], gems: [], map: null, node: 'start', visited: ['start'], shop: null, nShops: 0, stats: { wins: 0, kills: 0 }, seed: (Math.random() * 1e9) | 0, w4: 1, started: false };
      R = G.Art.rng(RN.s.seed);
    },
    // the run is written to localStorage after every step. The last good save is also kept in memory, so if the
    // browser blocks or loses storage, Main Menu -> Continue still works for this visit; the player is told once.
    save() { if (!RN.s) return; let raw; try { raw = JSON.stringify(RN.s); } catch (e) { raw = safeJSON(RN.s); console.error('Warcamp: the run had a loop in it; saved without it', e); }
      MEM[runSlot] = raw; try { localStorage.setItem(keyOf(runSlot), raw); } catch (e) { saveFail(e); } },
    // the player orders the hand (drag a card along the strip: units among units, spells among spells). A new card
    // drops in where the sort would put it (rarity, then species) among what's there, without disturbing the rest
    sortHand() { if (!RN.s) return; if (RN.s.hand) RN.s.hand.sort(G.cardOrder); if (RN.s.spells) RN.s.spells.sort(G.cardOrder); },
    insertCard(L, c) { const i = L.findIndex((o) => G.cardOrder(c, o) < 0); if (i < 0) L.push(c); else L.splice(i, 0, c); },
    load() { try { const d = readSave(); if (d && d.started) { if (d.finalBoss === 'orcus') { d.finalBoss = 'miasmar'; d.plaguePhase = d.orcusPhase; d.plagueP1 = d.orcusP1; delete d.orcusPhase; delete d.orcusP1; } /* (a run from before v0.9.59) */ d.hand = (d.hand || []).filter((c) => G.UNITS[c.id]); d.spells = (d.spells || []).filter((c) => G.SPELLS[c.id]); if (d.shop) d.shop.slots = (d.shop.slots || []).filter((o) => o.item || (o.card && (G.UNITS[o.card.id] || G.SPELLS[o.card.id]))); RN.s = d; runSlot = slot; R = G.Art.rng(d.seed + d.stats.wins * 7 + d.visited.length); return true; } } catch (e) {} return false; },
    hasSave(k = slot) { return !!RN.saveInfo(k); },
    // what the title says about a save's run; null: none (asked every frame, so it is read again only when the save has changed)
    saveInfo(k = slot) { const raw = rawSave(k), I = INFO[k]; if (!raw) return null; if (I && I.raw === raw) return I.v; let v = null;
      try { const d = readSave(k), st = (d && d.stage) || 0; if (d && d.started) v = { where: `${Math.floor(st / 3) + 1}-${(st % 3) + 1}`, stage: st, units: (d.hand || []).filter((c) => c.kind !== 'spell').length, money: d.money || 0, time: (d.stats && d.stats.time) || 0, over: !!(d.at && d.at.k === 'over'), chal: (d.challenge && G.CHAL[d.challenge]) || null }; } catch (e) { v = null; }
      INFO[k] = { raw, v }; return v; },
    clear() { delete MEM[slot]; try { localStorage.removeItem(keyOf(slot)); } catch (e) {} },
    has: (r) => RN.s.relics.includes(r),
    // Loaded Dice: a chance-based event leans 25% your way. good: the chance of the outcome you want (x1.25, capped at 95%,
    // never lowered); bad: the chance of the one you don't (x0.75). The arm wrestle leans too (user, 26 Dec: it showed its odds and the dice did nothing for them).
    luck: (p, good = true) => !RN.s || !RN.s.relics.includes('dice') ? p : good ? Math.max(p, Math.min(0.95, p * 1.25)) : p * 0.75,
    teamMax: () => G.teamSizeForStage(RN.s.stage) + (RN.has('banner') ? 3 : RN.has('pennant') ? 1 : 0) + (RN.s.bonusTeam || 0),
    unitMax: () => 10, // the unit hand's slots (the count plate over the hand shows them)
    spellMax: () => (G.chal('spells') ? 0 : 2 + (RN.has('bandolier') ? 1 : 0)), // (user, 28 Dec: 2 instead of 3, and 3 instead of 4 with the relic; a run that holds more already keeps them)
    biome: () => RN.s.stage,

    // ---- collection: duplicates merge into higher tiers ----
    canAdd(card) {
      if (card.kind === 'spell') { // spells evolve like units: a copy of one you hold takes it up a tier
        if (RN.s.spells.some((c) => c.id === card.id && (c.tier || 1) < 3)) return 'merge';
        return RN.s.spells.length < RN.spellMax() ? 'ok' : 'Spell slots full'; }
      const def = G.UNITS[card.id], same = RN.s.hand.find((c) => c.id === card.id && (c.tier || 1) < G.topTier());
      if (def.rarity === 'mythic' && RN.s.hand.some((c) => c.id === card.id)) return 'Mythics are unique';
      if (same && def.rarity !== 'mythic') return 'merge';
      return RN.s.hand.length < RN.unitMax() ? 'ok' : `Unit hand full (${RN.unitMax()})`;
    },
    // a copy takes a card up a tier: from the higher of the two (a Tier 2 beast tamed for your Tier 1 one makes a Tier 3)
    mergedTier: (same, card) => Math.min(G.topTier(card), Math.max(same.tier || 1, card.tier || 1) + 1),
    // Taken is taken: the screen it lay on is still drawn while it fades out, with the card by now in your hand. So the very card you took doesn't say EVOLVES there (it did,
    // on a unit you had just got your first copy of), and a second tap on Take within that moment doesn't take it again, which did make it a Tier 2 at once.
    // (User, 26 Dec: "Ensure no immediate 'evolve' when you pick up a unit. I got that bug when opening a chest")
    evolves: (card) => !TAKEN.has(card) && RN.canAdd(card) === 'merge', took: (card) => TAKEN.has(card),
    addCard(card) { const was = TAKEN.get(card), now = performance.now(); if (was && now - was.t < 900) return was.r; const r = RN.addCard0(card); if (r.ok) TAKEN.set(card, { t: now, r }); return r; },
    addCard0(card) {
      const r = RN.canAdd(card);
      if (r === 'merge') { const same = (card.kind === 'spell' ? RN.s.spells : RN.s.hand).find((c) => c.id === card.id && (c.tier || 1) < G.topTier(card)); if (same.oath) G.Traitor.joined(same, card); same.tier = RN.mergedTier(same, card); delete same.rest; /* (fresh troops: the card can march again) */ return { ok: true, merged: same }; }
      if (r !== 'ok') return { ok: false, msg: r };
      const c = { uid: G.uid(), id: card.id, kind: card.kind, tier: Math.min(G.topTier(card), card.tier || 1) };
      RN.insertCard(card.kind === 'spell' ? RN.s.spells : RN.s.hand, c); return { ok: true, card: c };
    },
    // softlock guard: you always keep at least one unit that fits your team size (a mythic found early can't be fielded yet,
    // so selling everything else would leave you with nothing to put on the field)
    fieldable(card) { const d = card && card.kind !== 'spell' && G.UNITS[card.id]; return !!d && !card.rest && RN.costIn(card) <= RN.teamMax(); }, // (rest: it sits out the next fight, js/challenges.js)
    // what a card takes of the team right now. A legendary that has outgrown the whole team (evolved in the first stage) fills it
    // instead of sitting out, so an upgrade can never leave you with nobody to field
    costIn(card) { const d = card && G.UNITS[card.id]; if (!d) return 0; const c = G.costOf(card), m = RN.teamMax(); return c > m && (G.costAt(d, 1) <= m || RN.onlyBig(card)) ? m : c; },
    // nobody in your hand fits the team, at any tier (your one unit has become too large for it, or a mythic is all you have left): then whichever of them you send fills it, so that you are never left with nobody to field
    // (user, 30 Dec: "if you run into the random event that upgrades your unit, and upgrading your only unit puts you past the team size max early on, you are allowed to play that unit anyway" / "As not to soft lock")
    onlyBig(card) { const U = (RN.s.hand || []).filter((o) => o.kind !== 'spell' && G.UNITS[o.id]); return U.includes(card) && !U.some(RN.fitsTeam); }, fitsTeam: (o) => o.kind !== 'spell' && !!G.UNITS[o.id] && !o.rest && (G.costAt(G.UNITS[o.id], 1) <= RN.teamMax() || G.costOf(o) <= RN.teamMax()),
    // …unless you are at a merchant who stocks a unit that fits your team that you could buy now, or with the money the sale
    // brings (extra): then your last one may go (the shop then holds you until you've bought one: ShopScene keepOne)
    shopRescue(extra = 0) { const sh = RN.s.shop; if (!sh || !RN.s.resumeShop) return null; let best = null;
      for (const sl of sh.slots || []) if (sl.card && !sl.sold && sl.card.kind !== 'spell' && RN.fieldable(sl.card) && sl.price <= RN.s.money + extra && (!best || sl.price < best.price)) best = sl;
      return best; },
    canLose(card) { if (!card || card.kind === 'spell' || !RN.fieldable(card)) return true; if (RN.s.hand.some((o) => o !== card && RN.fieldable(o))) return true; return !!RN.shopRescue(G.sellPrice(card)); },
    // may an event (or treason) take it? Never your only unit, nor the last one that could fight for you: what stays has to be able to take the field, and money folk alone don't count
    canTake(card) { const d = card && G.UNITS[card.id]; return !!d && RN.s.hand.some((o) => o !== card && RN.fieldable(o) && (d.econ || !G.UNITS[o.id].econ)); },
    sell(card) { if (!RN.canLose(card)) return false; const L = card.kind === 'spell' ? RN.s.spells : RN.s.hand; const i = L.indexOf(card); const last = card.kind !== 'spell' && RN.fitsTeam(card); if (i >= 0) { L.splice(i, 1); RN.s.money += G.sellPrice(card); } if (last && RN.s.shop && !RN.s.hand.some(RN.fitsTeam)) RN.s.shop.owes = 1; /* (the last that fitted was sold here: the merchant holds you till you have bought another, too large a one won't do) */ return true; },

    // ---- random cards with the rarity weights ----
    // the odds of each rarity, in percent. Base 50.05 / 28.5 / 15.55 / 4.5 / 1.25 / 0.15 for every pack and shop. The special
    // (elite path) merchants triple the chance of epic, legendary and mythic, the Four-Leaf Clover doubles it (the
    // Three-Leaf one: half as much again), and the two stack (6x, 4.5x). The extra comes out of the lower rarities in proportion; special merchants still sell no commons.
    rarityOdds(mode) {
      const base = G.RARITIES.map((r, i) => (i > 3 && G.chal('common') ? 0 : r.weight)), tot = base.reduce((a, b) => a + b, 0), p = base.map((v) => (v / tot) * 100);
      if (mode === 'starter') return p.map((v, i) => (G.RARITIES[i].id === 'legendary' || G.RARITIES[i].id === 'mythic' ? 0 : v)); // the free starter pack: nothing above epic
      const k = (mode === 'special' || mode === 'elite' ? 3 : 1) * (RN.s && RN.has('clover') ? 2 : RN.s && RN.has('clover3') ? 1.5 : 1), hi = (i) => i >= G.RAR.epic.idx; // 'elite': the elite merchants' booster packs
      const high = p.map((v, i) => (hi(i) ? v * k : 0)), lowOK = p.map((v, i) => (!hi(i) && !(mode === 'special' && i === G.RAR.common.idx) && !(mode === 'elite' && i !== G.RAR.rare.idx) ? v : 0)); // elite packs: rare or better only
      const left = 100 - high.reduce((a, b) => a + b, 0), lowTot = lowOK.reduce((a, b) => a + b, 0);
      return p.map((v, i) => (hi(i) ? high[i] : lowTot > 0 ? (lowOK[i] / lowTot) * left : 0));
    },
    rollRarity(mode) {
      const w = RN.rarityOdds(mode);
      let x = rnd() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return G.RARITIES[i].id; }
      return 'common';
    },
    foundOdds(mode) { const st = (RN.s && RN.s.stage) || 0; return RN.rarityOdds(mode).map((v, i) => v * Math.max(0, 1 + G.FOUND.up[i] * st)); },
    // o: { mode (as for rarityOdds), min / max: the least and the highest rarity, best: the better of two draws }
    foundUnit(R, o = {}) { const st = (RN.s && RN.s.stage) || 0, lo = o.min ? G.RAR[o.min].idx : 0, hi = o.max ? G.RAR[o.max].idx : 5, w = RN.foundOdds(o.mode).map((v, i) => ((i < lo && !o.best) || i > hi ? 0 : v)), tot = w.reduce((a, b) => a + b, 0), draw = () => { let x = R() * tot; for (let i = 0; i < w.length; i++) { x -= w[i]; if (w[i] && x <= 0) return i; } return lo; };
      let r = draw(); if (o.best) r = Math.max(r, draw(), lo); let L = []; for (let k = r; k >= 0 && !L.length; k--) { L = Object.values(G.UNITS).filter((d) => d.rarity === G.RARITIES[k].id && G.onSale(d)); r = k; } return { id: L[Math.floor(R() * L.length)].id, kind: 'unit', tier: R() < G.FOUND.t2[r] * st ? 2 : 1 }; },
    // a card for sale is a unit or a spell as often as there are units and spells in the game (149 : 44 in v0.9.81, so 77 / 23%; it follows whatever is added; user, 23 Dec)
    unitShare() { if (G.chal('spells')) return 1; const u = Object.values(G.UNITS).filter((d) => !d.hidden && !d.enemyOnly).length, s = Object.values(G.SPELLS).filter((d) => !d.hidden).length; return u / Math.max(1, u + s); },
    rollKind() { return rnd() < RN.unitShare() ? 'unit' : 'spell'; },
    // of these legendaries, the ones whose species or class you have at least three units of, on the field or in reserve (user, 25 Dec); none you hold at Tier 3
    kinLegends(pool) { const n = {}, h = (RN.s && RN.s.hand) || []; for (const c of h) { const d = G.UNITS[c.id]; if (!d) continue; for (const k of [d.race, d.cls]) if (k) n[k] = (n[k] || 0) + 1; } const K = G.KIN_LEG, enough = (k) => n[k] >= ((K.of && K.of[k]) || K.n); return pool.filter((d) => (enough(d.race) || (d.cls && enough(d.cls))) && !h.some((c) => c.id === d.id && (c.tier || 1) >= 3)); },
    randomCard(kind, mode) {
      for (let tries = 0; tries < 30; tries++) {
        const rar = RN.rollRarity(mode);
        const pool = Object.values(kind === 'spell' ? G.SPELLS : G.UNITS).filter((d) => d.rarity === rar && (kind === 'spell' || G.onSale(d)));
        if (pool.length) { const mine = RN.s && (kind === 'spell' ? RN.s.spells : RN.s.hand), own = mine && rnd() < (kind === 'spell' ? G.KIN_SPELL : G.KIN) ? pool.filter((d) => { const have = d.rarity === 'mythic' ? [] : mine.filter((c) => c.id === d.id); return have.length && have.every((c) => (c.tier || 1) < G.topTier(c)); }) : []; /* (units and spells alike) */ const kin = kind !== 'spell' && rar === 'legendary' && !own.length && rnd() < G.KIN_LEG.share ? RN.kinLegends(pool) : []; return { id: pick(own.length ? own : kin.length ? kin : pool).id, kind, tier: 1 }; }
      }
      return { id: kind === 'spell' ? 'heal' : 'goblin_stabbers', kind, tier: 1 };
    },
    // the relics that could turn up now: none you own, no lesser one whose greater half you own, no greater one before you own its lesser half
    relicPool() { if (G.chal('relics')) return []; const out = G.chal('reroll') ? ['silvercoin', 'haggler', 'napkin', 'iou'] : G.chal('spells') ? ['bandolier', 'echo'] : null; /* (of no use there) */ const own = new Set(RN.s.relics), over = new Set(RN.s.relics.map((r) => (G.RELICS[r] || {}).from)); return Object.values(G.RELICS).filter((r) => !(out && out.includes(r.id)) && !own.has(r.id) && !over.has(r.id) && (!r.from || own.has(r.from))); },
    // one of them, for shops, packs, hoards and events: greater ones are rare finds; a relic for a species in your warband comes up
    // three times as often as one for a species you don't have
    pickRelic(not = [], R = rnd) { const s = RN.s, sp = new Set(s.hand.map((cd) => (G.UNITS[cd.id] || {}).race)), L = RN.relicPool().filter((r) => !not.includes(r.id)); if (!L.length) return null;
      const w = L.map((r) => G.RELIC_GRADES[r.grade || 'plain'].w * (r.species ? (sp.has(r.species) ? 1.2 : 0.4) : 1)); let y = R() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < L.length; i++) { y -= w[i]; if (y <= 0) return L[i].id; } return L[L.length - 1].id; },
    relicPrice(id, k = 1) { const r = G.RELICS[id]; return r ? RN.price(Math.round(G.RELIC_GRADES[r.grade || 'plain'].price * k * (RN.s.stage === 0 ? 0.5 : 1))) : 0; }, // (half price in 1-1)
    packCards(kind, jumbo, mode) { if (kind === 'relic') { const l = []; while (l.length < G.RELIC_PACK.n + (RN.has('bigpacks') ? 1 : 0)) { const id = RN.pickRelic(l); if (!id) break; l.push(id); } return l.map((id) => ({ id, kind: 'relic', uid: 'rl_' + id })); }
      const n = (kind === 'spell' ? 3 : 4) + (RN.has('bigpacks') ? 1 : 0) + (jumbo ? 2 : 0), out = []; let g = 0;
      while (out.length < n && g++ < 200) { const c = RN.randomCard(kind, mode); if (!out.some((o) => o.id === c.id) || g > 120) out.push(c); } return out; },
    starterPack() { return RN.packCards('unit', false, 'starter'); }, // a normal creature pack's odds, minus legendaries and mythics

    // ---- shop ----
    // (of the boosters on an ordinary merchant's table 60 in a hundred are creature packs, 40 magic ones: the second is a magic one four times out of five. User, 29 Dec: "Make it so seeing a magic pack in the standard shop is about 40% of the time rather than 50/50"; how often one of the two is a relic pack instead is as it was)
    // After-battle shop: rerollable cards + relic + packs. Path merchant (special): 5 elite slots (cards and items), no rerolls; elite packs from world 2.
    newShop(special) {
      const mk = RN.shopPack;
      // elite merchants from world 2 on (2-1 … 3-3) also stock one elite Creature and one elite Magic pack: always jumbo, rare or
      // better only, epic and up at the merchant's tripled odds, and dear
      const packs = special ? (RN.s.stage >= 3 ? [{ kind: 'unit', jumbo: true, elite: true, price: RN.price(G.ELITE_PACK_PRICE.unit) }, { kind: 'spell', jumbo: true, elite: true, price: RN.price(G.ELITE_PACK_PRICE.spell) }].slice(0, G.chal('spells') ? 1 : 2) : [])
        : [mk('unit'), mk(rnd() < G.MAGIC_PACK && !G.chal('spells') ? 'spell' : 'unit')]; if (!special && RN.has('wagon')) packs.push(mk(RN.rollKind()));
      const s = RN.s; s.shop = { special: !!special, rerolls: 0, slots: [], packs, relic: null, relicPrice: 0, disc: RN.discount() };
      RN.fillSlots();
      if (!special) { s.shop.relic = RN.pickRelic(); s.shop.relicPrice = RN.relicPrice(s.shop.relic); }
      const first = !special && s.nShops === 0; if (!special) s.nShops = (s.nShops || 0) + 1;
      if (!special && !first && G.RELIC_PACK && rnd() < G.RELIC_PACK.chance && RN.relicPool().length > G.RELIC_PACK.n) packs[rnd() < 0.5 ? 0 : 1] = { kind: 'relic', price: RN.price(s.stage === 0 ? G.RELIC_PACK.first : G.RELIC_PACK.price) }; // now and then one of the two boosters is a yellow relic pack (never in the first shop of a run: nobody could pay for it yet)
    },
    randomItem() {
      const x = rnd(), rel = RN.pickRelic();
      if (x < G.GEMS.shop) { const rar = G.rollGem('shop', rnd); return { item: { type: 'gem', rarity: rar }, price: RN.price(G.GEM_PRICE[rar]) }; }
      if (x < G.GEMS.shop + 0.42 && rel) return { item: { type: 'relic', id: rel }, price: RN.relicPrice(rel, 0.9) }; // (half price in 1-1)
      return { item: { type: 'muster' }, price: RN.price(15) };
    },
    fillSlots() { const sh = RN.s.shop; sh.slots = [];
      if (sh.special) {
        for (let i = 0, nc = RN.has('charter') ? 4 : 3; i < nc; i++) { let c = RN.randomCard(RN.rollKind(), 'special'), g = 0; while (g++ < 8 && sh.slots.some((o) => o.card && o.card.id === c.id)) c = RN.randomCard(RN.rollKind(), 'special'); sh.slots.push({ card: c, price: RN.price(Math.round(G.cardPrice(c) * 1.25)) }); }
        for (let i = 0; i < 2; i++) { let it = RN.randomItem(), g = 0; while (g++ < 12 && sh.slots.some((o) => o.item && o.item.type === it.item.type && (it.item.type !== 'relic' || o.item.id === it.item.id))) it = RN.randomItem(); if (RN.s.stage === 0) it.price = Math.max(1, Math.round(it.price * G.RARE_GOODS_1)); sh.slots.push(it); }
        return;
      }
      for (let i = 0, n = RN.shelf(); i < n; i++) sh.slots.push(RN.shelfCard()); },
    shopPack(kind) { const jumbo = rnd() < 0.22; return { kind, jumbo, price: RN.price((G.PACK_PRICE[kind] || G.PACK_PRICE.unit)[jumbo ? 1 : 0]) }; }, // (one booster on an ordinary merchant's table)
    shelf: () => (RN.has('plank') ? 5 : 4), shelfCard() { const c = RN.randomCard(RN.rollKind(), null); return { card: c, price: RN.price(G.cardPrice(c)) }; }, // (the top shelf of an ordinary merchant. Snik's Spare Plank: user, 28 Dec: "Add a relic that adds another shop slot to the reroll top shelf, so you can see and reroll 5 cards")
    discount: () => (RN.has('quartermaster') ? 0.75 : RN.has('token') ? 0.9 : 1),
    price: (p) => { const k = RN.discount(); return k < 1 ? Math.max(1, Math.floor(p * k + 1e-6)) : p; } /* (rounded down: 10% off a $3 or $5 card has to be worth something) */,
    buyItem(it) { const s = RN.s; if (it.type === 'gem') s.gems.push(it.rarity); else if (it.type === 'relic') { s.relics.push(it.id); RN.gotRelic(it.id); } else if (it.type === 'muster') s.bonusTeam = (s.bonusTeam || 0) + 1; },
    // a relic just gained takes the place of the lesser one it grew out of; one that changes the shop it was bought in takes effect
    // at once: the Quartermaster's 25% (the Discount Token's 10%) comes off
    // every price still on the table (cards, packs, the relic slot), not only after the next restock
    gotRelic(id) { const from = (G.RELICS[id] || {}).from; if (from && RN.s) RN.s.relics = RN.s.relics.filter((r) => r !== from);
      const sh = RN.s && RN.s.shop, k1 = RN.s ? RN.discount() : 1; if (!sh) return; if (id === 'plank' && !sh.special && sh.slots) while (sh.slots.length < RN.shelf()) sh.slots.push(RN.shelfCard()); /* (it is nailed on at once: one more card stands there) */
      if (id === 'wagon' && !sh.special && sh.packs && sh.packs.length < 3) sh.packs.push(RN.brought = RN.shopPack(RN.rollKind())); /* (user, 31 Dec: "Relic that adds a 3rd booster pack should add it to the same shop it is bought in". It is there, and saved, from now on; a sold one still counts, so it never comes twice. brought: Snik has yet to be seen bringing it, G.ShopScene; not saved) */
      if (id === 'bigpacks' && (sh.packs || []).some((p) => !p.sold)) RN.stuffed = sh; /* (user, 31 Dec: "Ensure jumbo packs also adds a card to the packs actively in the shop as it is bought": a pack's cards are only drawn as it is opened, packCards, so those on the table have theirs from now on; stuffed: it has yet to be seen on them, G.ShopScene; not saved) */ const k0 = sh.disc || (sh.qmApplied ? 0.75 : 1); if (k1 >= k0) return; sh.disc = k1;
      const d = (p) => (p > 0 && isFinite(p) ? Math.max(1, k0 === 1 ? Math.floor(p * k1 + 1e-6) : Math.round(p * k1 / k0)) : p);
      for (const o of sh.slots || []) if (o && o.price != null) o.price = d(o.price); for (const p of sh.packs || []) if (p && p.price != null) p.price = d(p.price); if (sh.relicPrice) sh.relicPrice = d(sh.relicPrice); },
    itemInfo(it) {
      if (it.type === 'gem' && it.rarity === 'prismatic') return { name: 'Prismatic Gemstone', desc: 'Evolves any unit or spell one tier, whatever its rarity, no duplicate needed. (Mythics never evolve.)', col: '#e6d6ff' };
      if (it.type === 'gem') return { name: `${G.RAR[it.rarity].name} Gemstone`, desc: `Evolves any ${G.RAR[it.rarity].name.toLowerCase()} unit or spell one tier, no duplicate needed.`, col: G.RAR[it.rarity].color };
      if (it.type === 'relic') return { name: G.RELICS[it.id].name, desc: G.relicText(it.id) + ' (Lasts the whole run.)', col: G.relicCol(it.id) };
      return { name: 'Muster Horn', desc: '+1 team size for the rest of the run.', col: '#6aa8ff' };
    },
    rerollCost(shop) { const sh = shop || RN.s.shop; if (!sh) return 5; if (sh.special || G.chal('reroll')) return Infinity; const c = (RN.has('haggler') ? 0 : RN.has('silvercoin') ? 3 : 5) + sh.rerolls; return RN.has('iou') ? Math.min(5, c) : RN.has('napkin') ? Math.min(7, c) : c; }, // $5 and a dollar more each time; the Haggler's coins start it lower, Snik's papers cap it

    // ---- rewards ----
    // Unused team slots pay out: field a leaner army for more gold (high risk, high reward).
    // interest: $1 per $10, up to $5 (the Small Strongbox: $1 per $8, up to $7; the War Chest: $1 per $6, up to $10). At a win it is counted last, on your gold plus everything else the win
    // pays (extra), so leaving team slots empty can tip you over the next $10
    interestCap: () => (RN.has('warchest') ? 10 : RN.has('strongbox') ? 7 : 5),
    interestPer: () => (RN.has('warchest') ? 6 : RN.has('strongbox') ? 8 : 10), // $ held for each $1
    interest: (extra = 0) => Math.max(0, Math.min(RN.interestCap(), Math.floor(((RN.s.money || 0) + extra) / RN.interestPer()))),
    reward(unused, kind, peek, spells = 0) { // (spells: how many you own and kept uncast)
      const s = RN.s, lines = [];
      const sea = G.Sea && G.Sea.kinds && G.Sea.kinds[kind]; // a fight at sea (js/sea.js): its own line; the plunder comes after
      lines.push(sea ? [sea.won, sea.reward] : [kind === 'ambush' ? 'Ambush repelled' : kind === 'mimic' ? 'Mimic slain' : 'Territory claimed', G.WIN_GOLD[kind] != null ? G.WIN_GOLD[kind] : G.WIN_GOLD.battle]);
      if (unused > 0) lines.push([`Unused team slots ×${unused}`, unused]);
      if (spells > 0) lines.push([`Uncast spells ×${spells}`, spells]);
      if (RN.has('trophies')) lines.push(['Trophy Rack', 5]); else if (RN.has('trophynail')) lines.push(['Trophy Nail', 2]);
      return lines; // (then the money units and, last of all, the interest: payLines in js/scenes.js)
    },

    // ---- map: left to right web of nodes ----
    // No fork without a choice in it: two ways out of one place must differ, in the kind of stop they lead to or in what can be reached from there
    // (and neither may only be the other with fewer roads on).
    // -> the forks that don't: [[from, a, b], ...]
    samePaths(map) {
      const by = {}, out = {}, sig = {}; for (const n of map.nodes) by[n.id] = n, out[n.id] = []; for (const [a, b] of map.edges) if (!out[a].includes(b)) out[a].push(b);
      const kind = (id) => by[id].type + (by[id].beast || ''), within = (a, b) => { const B = new Set(out[b].map(S)); return out[a].every((q) => B.has(S(q))); }; // (within: b leads wherever a does and further: nobody would take a)
      const S = (id) => sig[id] || (sig[id] = kind(id) + '(' + [...new Set(out[id].map(S))].sort().join('|') + ')'), bad = [];
      for (const n of map.nodes) out[n.id].forEach((a, i) => { for (const b of out[n.id].slice(i + 1)) if (S(a) === S(b) || (kind(a) === kind(b) && (within(a, b) || within(b, a)))) bad.push([n.id, a, b]); }); return bad;
    },
    // (while Nib still shows a new player round, js/guide.js, the first map has a place of every kind on it, so that he can point at each)
    KINDS: ['battle', 'elite', 'tame', 'event', 'shop', 'chest', 'boss'],
    genMap() { const teach = !RN.s.stage && !!(G.Guide && G.Guide.on && G.Guide.on()); let best = null, few = 1e9; for (let i = 0; i < (teach ? 400 : 80) && few; i++) { const m = RN.drawMap(teach), k = RN.samePaths(m).length + (teach ? 20 * RN.KINDS.filter((t) => !m.nodes.some((n) => n.type === t)).length : 0); if (k < few) { best = m; few = k; } } RN.s.map = best; RN.s.node = 'start'; RN.s.visited = ['start']; },
    drawMap(teach) {
      const cols = 8, nodes = [], edges = [];
      nodes.push({ id: 'start', col: 0, y: 0.5, type: 'camp' });
      const typeW = [['battle', 44], ['event', 19], ['tame', 12], ['shop', 14], ['elite', 11]]; // (user, 31 Dec: "Reduce the amount of tame nodes by about 20%": 15 before, 2.2 a map)
      const rollType = () => { let x = rnd() * 100; for (const [t, w] of typeW) { x -= w; if (x <= 0) return t; } return 'battle'; };
      const prev = [[nodes[0]]];
      for (let c = 1; c < cols - 1; c++) {
        const n = 2 + ((rnd() * 3) | 0), col = [];
        for (let i = 0; i < n; i++) {
          let type = c === 1 ? 'battle' : rollType();
          let fixed = false; if (c === 4 && i === 0) { type = 'shop'; fixed = true; }
          if (c === 6 && i === n - 1) { type = rnd() < 0.5 ? 'shop' : 'event'; fixed = true; }
          const nd = { id: `n${c}_${i}`, col: c, y: (i + 0.5) / n + (rnd() - 0.5) * 0.08, type, fixed }; nodes.push(nd); col.push(nd);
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
      // no merchant straight after another merchant on any path: the later one (or, if that one is a fixed stop, the
      // earlier one) becomes a battle, an event or an elite fight instead
      const byId = Object.fromEntries(nodes.map((nd) => [nd.id, nd])), notShop = () => { let x = rnd() * 71; for (const [t, w] of [['battle', 42], ['event', 18], ['elite', 11]]) { x -= w; if (x <= 0) return t; } return 'battle'; };
      for (let pass = 0; pass < 3; pass++) for (const [a, b2] of edges) { const A = byId[a], Bn = byId[b2]; if (A.type === 'shop' && Bn.type === 'shop') { if (!Bn.fixed) Bn.type = notShop(); else if (!A.fixed) A.type = notShop(); else Bn.type = 'event'; } }
      if (G.placeTreasure) G.placeTreasure(nodes, edges, teach ? 1 : 0); // Treasure Troves and Treasure Chests (js/treasure.js): never on a fixed stop, never two in a row
      if (G.chal('forts') && RN.s.stage) for (const nd of nodes) if (nd.type === 'battle') nd.type = 'elite'; // (every battle is a fortress: js/challenges.js)
      for (const nd of nodes) delete nd.fixed;
      return { nodes, edges };
    },
    nextNodes() { return RN.s.map.edges.filter((e) => e[0] === RN.s.node).map((e) => RN.s.map.nodes.find((n) => n.id === e[1])); },

    // ---- beast dens: the wild beast's rarity is rolled for each den (G.tameOdds), its tier is the world's; you fight it as the
    // alpha of its pack, and lesser beasts of the pack run ahead of it (G.BEAST_DEN.fights) ----
    rollTame(st) { const o = G.tameOdds(st), x = rnd(); return x < o.legendary && !G.chal('common') ? 'legendary' : x < o.legendary + o.epic ? 'epic' : 'rare'; },
    pickBeast(st, r0) {
      const rar = r0 || RN.rollTame(st), bk = G.BIOME_KEYS[st] || 'forest', here = G.tameables().filter((d) => !(G.coldIn && G.coldIn(bk, d.id))), at = (r) => here.filter((d) => d.rarity === r); let l = at(rar);
      if (!l.length) for (const r of ['epic', 'rare', 'legendary']) if (!l.length) l = at(r); // (no beast of that rarity lives in this land: another of its own, never one from elsewhere)
      if (!l.length) return pick(G.tameables()).id;
      const fav = l.filter((d) => d.biomes && d.biomes.includes(bk));
      // legendary: every kind has the same chance, and the great dragons, five of them, are one kind; only then is it drawn which dragon it is (the land's own one half of the time). User, 25 Dec
      if (rar === 'legendary') { const isD = (d) => /_dragon$/.test(d.id), D = l.filter(isD), O = l.filter((d) => !isD(d)), q = Math.floor(rnd() * (O.length + (D.length ? 1 : 0))); if (q < O.length) return O[q].id; const own = fav.filter(isD); return pick(own.length && rnd() < 0.5 ? own : D).id; }
      return pick(fav.length && rnd() < 0.5 ? fav : l).id;
    },
    // a roll in [0, 1) fixed by the run's seed and a key (a reload never rerolls it)
    hashRoll(key) { let h = (RN.s.seed | 0) ^ Math.imul(key | 0, 0x9e3779b1); h = Math.imul(h ^ (h >>> 16), 0x7feb352d); h = Math.imul(h ^ (h >>> 15), 0x846ca68b); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; },
    denBeast() { // the beast waiting at the current (or given) den node
      const node = RN.s.map && RN.s.map.nodes.find((n) => n.id === RN.s.node);
      return node && node.beast && G.UNITS[node.beast] ? node.beast : null;
    },
    beastDen(col) {
      const st = RN.s.stage, id = RN.denBeast() || RN.pickBeast(st), tier = G.tameTier(st, id), r1 = G.UNITS[id].rarity, F = G.BEAST_DEN.fights, S = F[r1] || F.rare, [n0, , , mates, pt, mt] = S[Math.min(S.length - 1, st)], pack = pt || G.tameTier(st) /* its escorts: the world's tier, or their own */, up = r1 === 'rare' && st >= 2, kd = (up && F.kin[id]) || 0, K = up ? '' : G.BEAST_DEN.strong[id], m0 = Math.max(0, (mates || 0) + (n0 ? 0 : kd) - (K === 'mate' ? 1 : 0)), n = Math.max(0, n0 + (n0 ? kd : 0) - (K === 'escort' || (K && !mates) ? 1 : 0) - ((st === 0 && G.BEAST_DEN.young[col]) || 0)) + m0; /* (mates: that many beasts of its own rarity among them) */
      // every one of them has its card's own stats, the beast too, whatever kind it is: what they have beyond them comes from the traits of the pack, as on our side (user, 29 Dec: "Ensure that stat changes are ONLY from active enemy
      // traits for tames"). How hard a den is, only its pack decides. (boss: it can't be snatched or swallowed; its two factors take the leader's bonus of js/battle.js away again)
      const army = [{ card: { id, kind: 'unit', tier, boss: true, tame: tier, uid: 'w0', alphaHp: 1 / 1.25, alphaAtk: 1 / 1.15 }, x: 490, y: 146, wild: true }], lair = r1 === 'legendary' && G.Lairs && G.Lairs.has(id); if (lair) army[0].x = G.Lairs.spot(id, tier); // (before its hideout, not in it)
      const lo = Math.max(0, G.RAR[r1].idx - 1), race = G.UNITS[id].race;
      const bk = G.BIOME_KEYS[st] || 'forest', pool = G.tameables().filter((d) => G.RAR[d.rarity].idx === lo && d.id !== id && !(G.coldIn && G.coldIn(bk, d.id))); if (pool.length < 2 && G.themeHome) pool.push(...Object.values(G.UNITS).filter((d) => /^(Beasts|Demons|Dragonkind)$/.test(d.race) && G.RAR[d.rarity].idx === lo && !d.ranged && !d.econ && !d.hidden && d.id !== id && !pool.includes(d) && G.themeHome(bk, d))); /* (few beasts live down there: hellhounds and their like run with it) */ const kin = pool.filter((d) => d.race === race);
      const own = (i) => (i < m0 && mt ? mt : pack), had = new Set(), fresh = (l) => { const f = l.filter((d) => !had.has(d.id)); return f.length ? f : l; }; for (let i = 0; i < n; i++) { let peers = i < m0 ? G.tameables().filter((d) => d.rarity === r1 && d.id !== id && !(G.coldIn && G.coldIn(bk, d.id))) : []; if (i < m0 && peers.length < 2 && G.themeHome) peers = peers.concat(Object.values(G.UNITS).filter((d) => /^(Beasts|Demons|Dragonkind)$/.test(d.race) && d.rarity === r1 && !d.ranged && !d.econ && !d.hidden && !d.enemyOnly && d.id !== id && !peers.includes(d) && G.themeHome(bk, d))); const e = pick(fresh(peers.length ? peers : kin.length && rnd() < 0.6 ? kin : pool.length ? pool : [G.UNITS.dire_wolves])); had.add(e.id); /* (as many kinds as there are: a pack's strength is its trait) */
        army.push(lair ? { card: { id: e.id, kind: 'unit', tier: own(i), uid: 'w' + (i + 1) }, x: Math.max(355, Math.min(404, army[0].x - 14) - (i >> 1) * 26 - rnd() * 10), y: Math.max(58, Math.min(226, 146 + (i % 2 ? -1 : 1) * (70 + (i >> 1) * 22) + (rnd() - 0.5) * 8)) } /* on both sides of it */ : { card: { id: e.id, kind: 'unit', tier: own(i), uid: 'w' + (i + 1) }, x: 420 + rnd() * 16, y: 146 + (i - (n - 1) / 2) * Math.min(62, 200 / Math.max(1, n)) + (rnd() - 0.5) * 10 }); }
      return army;
    },

    // ---- enemy armies: an army in front, a bigger "boss" creature behind ----
    // the army that waits at this stop: rolled once and kept in the save, so that closing the game in the middle of a fight brings back the very same enemies (user, 25 Dec). (The final boss keeps his own books: js/finalboss.js)
    armyFor(kind, col) { const s = RN.s, key = [kind, col || 0, s.stage, s.node, s.visited.length, s.stats.wins].join('@'), last = s.stage >= G.BIOMES.length - 1 && kind === 'boss'; if (!last && s.foes && s.foes.key === key) { try { const a = ranks(JSON.parse(s.foes.army)); if (a.length && a.every((e) => e.card && G.UNITS[e.card.id])) { for (const e of a) if (e.card.boss && /^(b|amb\d+)$/.test(e.card.uid || '')) { delete e.card.boss; e.card.lead = true; } else if (e.card.tame && e.card.boss) { e.card.alphaHp = 1 / 1.25; e.card.alphaAtk = 1 / 1.15; } /* (a den rolled before v0.9.206) */ /* (rolled before v0.9.166: a leader had 25% more health and 15% more attack) */ return a; } } catch (e) { /* rolled anew */ } }
      const a = RN.enemyArmy(kind, col); s.foes = null; if (!last && Array.isArray(a)) { let plain = true; const j = JSON.stringify(a, (k, v) => { if (typeof v === 'function' || (v && v.getContext)) plain = false; return v; }); if (plain) s.foes = { key, army: j }; } return a; },
    enemyArmy(kind, col, full) {
      const st = RN.s.stage, d = st + (col || 0) / 7;
      if (kind === 'tutorial') return [{ card: { id: 'goblin_stabbers', kind: 'unit', tier: 1, n: 2, uid: 'e0' }, x: 430, y: 146 }];
      if (kind === 'tame') return RN.beastDen(col);
      if (kind === 'mimic' && G.Mimic) return G.Mimic.army(); // a chest that bit back: a beast den's strength (js/mimic.js)
      if (kind === 'ambush' && G.Ambush) return G.Ambush.army(col); // two scouts + a hidden fortress-sized war party (js/ambush.js)
      if (G.Sea && G.Sea.kinds && G.Sea.kinds[kind]) return G.Sea.army(kind); // pirates, merfolk + kraken, a dragon turtle: fortress strength (js/sea.js)
      if (G.FinalBoss) G.FinalBoss.afresh(kind, RN.s); // left in the middle of the final boss's last stand: all of it again (js/finalboss.js)
      // bosses: 3-3 is the run's final boss (demons only); every other stage meets one of its three hand-made waves (js/bosswaves.js)
      if (kind === 'boss' && st >= G.BIOMES.length - 1 && G.finalBossArmy && RN.finalBoss) return G.finalBossArmy(RN.finalBoss(), st);
      if (kind === 'boss' && G.BOSS_WAVES && G.BOSS_WAVES[st] && RN.bossWave) return G.bossWaveArmy(RN.bossWave(st));
      // fortress: only slightly bigger army; its leader is one rarity step higher
      const maxRar = Math.min(5, 1 + Math.floor(d * (G.ENEMY_CURVE.rar || 0.9)));
      const EC = G.ENEMY_CURVE; let budget = (EC.base + d * EC.per + (kind === 'elite' ? (st ? 1 : 0.5) : 0)) * (d < 0.2 ? 0.7 : 1) * (kind === 'elite' ? (EC.fort || [])[st] || 1 : 1); // (the very first fight: a single cheap squad)
      // themed to the land (js/bosswaves.js): most picks from the biome's own creatures, a few strays from elsewhere, and
      // never one the land forbids (no angels in hell, no demons in the first world...)
      const bk = G.BIOME_KEYS[st] || 'forest', themed = !!(G.BIOME_THEME && G.BIOME_THEME[bk]);
      if (kind === 'battle' && d >= 0.2) budget *= (EC.fight || [])[st] || 1; // normal battles bring more troops (not rarer ones)
      if (themed && G.THEME_BUDGET && G.THEME_BUDGET[bk]) budget *= G.THEME_BUDGET[bk]; // where the land's own creatures fight below their price, a few more of them (so the theme doesn't move the difficulty)
      if (kind === 'elite' && !st && !full) budget -= 1; // 1-1's fortresses: one team size less (v0.9.56: they lost the most of all fights in 1-1). An ambush asks for the full war party (js/ambush.js)
      const pool = Object.values(G.UNITS).filter((u) => !u.hidden && !u.econ && G.RAR[u.rarity].idx <= Math.min(maxRar, 3) && u.rarity !== 'mythic' && !(themed && G.themeDenied(bk, u))); // (no money units: they earn nothing over there. User, 23 Dec)
      const homePool = themed ? pool.filter((u) => G.themeHome(bk, u)) : pool, strays = themed ? pool.filter((u) => !G.themeHome(bk, u)) : [];
      const army = []; let guard = 0;
      while (budget > 0.5 && guard++ < 40) {
        const hf = homePool.filter((u) => G.armyCost(u) <= budget + 0.5), sf = strays.filter((u) => G.armyCost(u) <= budget + 0.5);
        const opts = hf.length && (!sf.length || rnd() >= G.THEME_OFF) ? hf : sf.length ? sf : hf;
        if (!opts.length) break; const kin = army.length && rnd() < G.FOE_COMP(st) ? opts.filter((q) => army.some((a) => a.card.id !== q.id && (G.UNITS[a.card.id].race === q.race || (q.cls && G.UNITS[a.card.id].cls === q.cls))) && !army.some((a) => a.card.id === q.id)) : []; /* (one who shares a species or a class with somebody already there: what they gain, they gain from the trait) */
        const u = pick(kin.length ? kin : opts); budget -= G.armyCost(u);
        const tier = Math.min(3, 1 + (rnd() < d * EC.t2 ? 1 : 0) + (rnd() < (d - EC.t3from) * EC.t3 ? 1 : 0));
        army.push({ card: { id: u.id, kind: 'unit', tier, uid: 'e' + army.length } });
      }
      // place: melee in front, ranged behind
      const melee = army.filter((a) => !G.UNITS[a.card.id].ranged), ranged = army.filter((a) => G.UNITS[a.card.id].ranged);
      melee.forEach((a, i) => { a.x = 380 + (i % 2) * 24 + rnd() * 10; a.y = 50 + ((i + 0.5) / melee.length) * 190; });
      ranged.forEach((a, i) => { a.x = (kind === 'elite' ? 480 : 500) + rnd() * 30; a.y = 60 + ((i + 0.5) / ranged.length) * 170; });
      // the boss behind the army
      const bossByStage = [[['forest_troll', 'cyclops'], 1], [['frost_giant', 'yeti', 'cyclops'], 1], [['red_dragon', 'fire_giant', 'cyclops'], 2], [['beholder', 'mind_flayer', 'stone_golem'], 2],
        [['white_dragon', 'frost_giant', 'ice_golem'], 2], [['lava_golem', 'fire_giant', 'red_dragon'], 3], [['necromancer', 'black_dragon'], 3], [['cerberus', 'chain_devil', 'black_dragon'], 3], [['balor', 'black_dragon'], 1]];
      const bossPick = () => { if (st >= G.BIOMES.length - 1 && G.UNITS.miasmar) return { id: 'miasmar', tier: 1 }; /* the final boss (js/units/miasmar.js) */ const [ids, tier] = bossByStage[st] || bossByStage[0]; const id = ids.find((k) => G.UNITS[k]) || 'forest_troll'; return { id, tier: G.UNITS[id] && G.UNITS[id].rarity === 'mythic' ? 1 : tier }; };
      if (kind === 'boss') { const b = bossPick(); army.push({ card: { id: b.id, kind: 'unit', tier: b.tier, boss: true, uid: 'boss' }, x: G.BOSS_X, y: 146 }); }
      else if (st > 0 || col >= 5 || kind === 'elite') { // (a leader from 1-1's last stops on; was from its third)
        const lr = Math.min(kind === 'elite' ? (full ? 4 : G.FORT.lead[st] || 4) : 3, maxRar + (kind === 'elite' ? 1 : 0)), lo = Math.min(kind === 'elite' ? 3 : 2, lr - 1);
        const bp0 = Object.values(G.UNITS).filter((u) => !u.hidden && !u.econ && u.rarity !== 'mythic' && G.RAR[u.rarity].idx <= lr && G.RAR[u.rarity].idx >= lo && G.armyCost(u) >= 2 && !(themed && G.themeDenied(bk, u)));
        const bh = themed ? bp0.filter((u) => G.themeHome(bk, u)) : [], bp = bh.length && rnd() >= G.THEME_OFF / 2 ? bh : bp0; // the leader: one of the land's own, nearly always
        if (bp.length) { const bk2 = rnd() < G.FOE_COMP(st) + 0.2 ? bp.filter((q) => army.some((a) => a.card.id !== q.id && (G.UNITS[a.card.id].race === q.race || (q.cls && G.UNITS[a.card.id].cls === q.cls)))) : [], L = pick(bk2.length ? bk2 : bp); /* (he leads his own kind, mostly) */ army.push({ card: { id: L.id, kind: 'unit', tier: Math.min(L.rarity !== 'legendary' ? 3 : kind === 'elite' && st < 6 ? 1 : st === 7 ? 2 : 3, 1 + Math.floor(d / EC.leaderStep)) /* (at 3-2 a legendary leader is Tier 2, like the beasts of its dens: Avernus' dragons and pit fiends) */, lead: true, uid: 'b' }, x: kind === 'elite' ? 520 : 530, y: 120 + rnd() * 50 }); }
      }
      if (kind === 'elite' && !full) G.fortFit(army, st);
      return G.partAround(army);
    },

    // ---- events ----
    // extraGold: bonus coins found alongside a non-gold cache (Treasure Map); add it when the chest opens
    rollEvent() {
      const x = rnd(), map = RN.has('treasuremap'), extra = map ? 4 : 0;
      if (x < 0.35) return { type: 'gold', amount: 6 + ((rnd() * 10) | 0) + (map ? 6 : 0), extraGold: 0 };
      if (x < 0.35 + G.GEMS.cache) return { type: 'gem', rarity: G.rollGem('found', rnd), extraGold: extra }; // (once in a long while a Prismatic one)
      if (x < 0.76 && !G.chal('spells')) return { type: 'scroll', options: RN.packCards('spell').slice(0, 3), extraGold: extra };
      return { type: 'card', card: Object.assign(RN.foundUnit(rnd), { recruit: 1 }), extraGold: extra };
    },
    sellGem(i) { const g = RN.s.gems[i]; if (!g) return 0; const p = G.gemSell(g); RN.s.gems.splice(i, 1); RN.s.money += p; return p; },
    useGem(gemIdx, card) { const g = RN.s.gems[gemIdx]; if (!g || !G.gemFits(g, card)) return false; card.tier = (card.tier || 1) + 1; RN.s.gems.splice(gemIdx, 1); return true; },
    rnd, pick,
  };
  return RN;
})();
