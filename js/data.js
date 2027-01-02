// ===== WARCAMP — game data =====
// Stats scale: standard unit ~10 HP, adult dragon ~500 HP. Armor 0-90 = % damage reduction.
window.G = window.G || {};
// A cache for things looked at again and again (a Map to whoever uses it): at most n new ones, and the n before them. When it is full the old half goes, never all at once: whatever is still
// on the screen has been carried over into the new half by then. (A cache that simply emptied itself at its limit made everything in sight be painted anew in one frame: the picture stood still, once in a few fights)
// What belongs to a picture hangs on the picture itself, under a name nobody else can meet (nobody copies the properties of a canvas): like a WeakMap's it goes when the picture goes, but the browser need not follow table after
// table of such pairs with the whole page standing still when it tidies its memory. For canvases only
G.OnMap = class { constructor(cv) { this.k = Symbol('kept'); if (cv) G.OnMap.cvs.push(this.k); /* (its values are canvases, made from the one they hang on and drawn at once, never kept elsewhere: they go when it goes) */ } get(o) { return o[this.k]; } has(o) { return o[this.k] !== undefined; } set(o, v) { o[this.k] = v; return this; } delete(o) { if (o[this.k] === undefined) return false; o[this.k] = undefined; return true; } };
// A canvas nobody needs any more: its memory is given back now, a few hundredths of a millisecond; left to the browser, thousands of them are disposed of in one go and everything stands still meanwhile. (one pixel, not none: drawing it by mistake is no error)
// The numbers a picture came in, once it lies on its canvas: given back at once. (Waiting to be tidied away they counted as used all the same, 30 or 40 KB each and some two thousand in a fight, and it is that count
// which makes the browser stop everything and tidy its whole memory. User, 1 Jan 22:34: "memory tidied", 40 to 90 ms, every ten or fifteen seconds)
G.letBuf = (b) => { try { if (b && b.byteLength && b.transfer) b.transfer(0); } catch (e) { /* an old browser: it goes when it goes */ } };
G.OnMap.cvs = []; G.letGo = (c) => { if (c && c.getContext) { for (const k of G.OnMap.cvs) if (c[k]) { G.letGoSoon(c[k]); c[k] = undefined; } c.width = 1; c.height = 1; } };
// (many at a time: they wait here, and a handful goes with every frame: js/ui.js)
G.letGoSoon = (c) => { const L = G.letGoSoon.list; L.push(c); if (L.length > 4000) for (let i = 0; i < 40; i++) G.letGo(L.pop()); /* (nobody sees to it: the painter thread has no frames) */ }; G.letGoSoon.list = []; G.letGoSoon.some = () => { const L = G.letGoSoon.list; for (let i = 0; i < 10 && L.length; i++) G.letGo(L.pop()); };
// battlefields that have been drawn, and when last: one that is no longer shown gives back the pictures of its trees and stones (T.rest, js/terrain.js)
G.fields = new Map(); G.fieldsRest = (now) => { for (const [T, e] of G.fields) if (e[1] !== G.scene && now - e[0] > 3000) { G.fields.delete(T); T.rest(); } };
G.TwoGen = class { constructor(n, free) { this.n = n; this.free = free; /* (value -> its canvas, if nobody else holds it) */ this.a = new Map(); this.b = new Map(); } get(k) { let v = this.a.get(k); if (v === undefined && this.b.size && (v = this.b.get(k)) !== undefined) { this.b.delete(k); this.set(k, v); } return v; } has(k) { return this.a.has(k) || this.b.has(k); }
  set(k, v) { if (this.a.size >= this.n && !this.a.has(k)) { if (this.free) for (const o of this.b.values()) G.letGoSoon(this.free(o)); this.b = this.a; this.a = new Map(); } this.a.set(k, v); return this; } clear() { this.a.clear(); this.b.clear(); } get size() { return this.a.size + this.b.size; } };
G.ABILITIES = G.ABILITIES || {}; // id -> (api, unit, target, tier) => {}  (see CONTRACT.md)
G.PASSIVES = G.PASSIVES || {};   // id -> { onStart, onTick, onHit, onKill, onDeath }

G.RARITIES = [
  { id: 'common',    name: 'Common',    color: '#9aa0a6', weight: 50.05, price: 3 },
  { id: 'uncommon',  name: 'Uncommon',  color: '#4cc05a', weight: 28.5, price: 5 },
  { id: 'rare',      name: 'Rare',      color: '#3d8bff', weight: 15.55, price: 8 },
  { id: 'epic',      name: 'Epic',      color: '#b04dff', weight: 4.5, price: 12 },
  { id: 'legendary', name: 'Legendary', color: '#ffc531', weight: 1.25, price: 18 },
  { id: 'mythic',    name: 'Mythic',    color: '#ff3d5e', weight: 0.15, price: 40 }, // odds: 50.05 / 28.5 / 15.55 / 4.5 / 1.25 / 0.15 (v0.9.142, user: epics 5 -> 4.5, to the uncommons; what the mythics gave up, 0.05, to the commons and no longer to the rares; legendaries v0.9.24: 1.75 -> 1.5, v0.9.81: -> 1.25; mythics v0.9.75: 0.25 -> 0.2, v0.9.81: -> 0.15; the difference went to the rares)
];
G.RAR = Object.fromEntries(G.RARITIES.map((r, i) => [r.id, Object.assign(r, { idx: i })]));

G.RACES = {
  Goblins: '#7cc24a', Orcs: '#5e8f3a', Humans: '#d9a066', Elves: '#8fd6c8',
  Dragonkind: '#6a7bd8', Giants: '#b07a52', Beasts: '#a08060', Plants: '#3fae7a',
};

// flags: ranged, kite, fly, rogue, heavy (tramples + throws boulders), poise (fall threshold for flyers)
// ability: id + mana needed. proj: projectile look for ranged.
G.UNITS = {
  // ---------- COMMON ----------
  goblin_stabbers: { name: 'Goblin Stabbers', race: 'Goblins', rarity: 'common', count: 3, hp: 8, atk: 2, armor: 0,
    range: 10, speed: 36, aspd: 0.8, cost: 1, sprite: 'goblin', weapon: 'shank',
    ability: { id: 'frenzy', mana: 40, name: 'Frenzy', desc: 'Attack twice as fast for 3s.' } },
  goblin_slingers: { name: 'Goblin Slingers', race: 'Goblins', rarity: 'common', count: 3, hp: 6, atk: 2, armor: 0,
    range: 95, speed: 32, aspd: 1.3, cost: 1, sprite: 'goblin_sling', ranged: true, kite: true, proj: 'rock',
    ability: { id: 'bigrock', mana: 50, name: 'Big Rock', desc: 'Hurl a heavy rock for triple damage.' } },
  farmhands: { name: 'Pitchfork Farmers', race: 'Humans', rarity: 'common', count: 3, hp: 10, atk: 2, armor: 0,
    range: 13, speed: 28, aspd: 1.0, cost: 1, sprite: 'farmer', weapon: 'pitchfork',
    ability: { id: 'charge', mana: 40, name: 'Charge', desc: 'Lunge forward and skewer for double damage.' } },
  hobbits: { name: 'Halfling Scrappers', race: 'Humans', rarity: 'common', count: 3, hp: 9, atk: 2, armor: 5,
    range: 10, speed: 30, aspd: 0.9, cost: 1, sprite: 'hobbit', weapon: 'dagger',
    ability: { id: 'snack', mana: 50, name: 'Packed Lunch', desc: 'Eat a snack and heal 50% HP.' } },
  militia_archers: { name: 'Militia Archers', race: 'Humans', rarity: 'common', count: 3, hp: 8, atk: 3, armor: 0,
    range: 115, speed: 28, aspd: 1.4, cost: 1, sprite: 'archer', ranged: true, kite: true, proj: 'arrow',
    ability: { id: 'aimed', mana: 50, name: 'Aimed Shot', desc: 'A careful shot for triple damage.' } },
  orc_grunts: { name: 'Orc Grunts', race: 'Orcs', rarity: 'common', count: 2, hp: 22, atk: 4, armor: 10,
    range: 12, speed: 27, aspd: 1.1, cost: 1, sprite: 'orc', weapon: 'axe',
    ability: { id: 'warcry', mana: 50, name: 'War Cry', desc: '+50% attack to nearby allies for 4s.' } },
  kobolds: { name: 'Kobold Spearmen', race: 'Dragonkind', rarity: 'common', count: 3, hp: 7, atk: 2, armor: 15,
    range: 14, speed: 33, aspd: 0.9, cost: 1, sprite: 'kobold', weapon: 'spear',
    ability: { id: 'firepot', mana: 50, name: 'Fire Pot', desc: 'Lob a pot of oil that sets the ground ablaze.' } },
  elf_scouts: { name: 'Elf Scouts', race: 'Elves', rarity: 'common', count: 2, hp: 9, atk: 3, armor: 0,
    range: 125, speed: 34, aspd: 1.2, cost: 1, sprite: 'elf', ranged: true, kite: true, proj: 'arrow',
    ability: { id: 'volley', mana: 60, name: 'Volley', desc: 'Loose 4 arrows at once.' } },

  // ---------- UNCOMMON ----------
  footmen: { name: 'Footmen', race: 'Humans', rarity: 'uncommon', count: 2, hp: 24, atk: 4, armor: 30,
    range: 12, speed: 24, aspd: 1.1, cost: 2, sprite: 'footman', weapon: 'sword', shield: true,
    ability: { id: 'shieldwall', mana: 50, name: 'Shield Wall', desc: '+35 armor for 4s.' } },
  goblin_sneaks: { name: 'Goblin Sneaks', race: 'Goblins', rarity: 'uncommon', count: 2, hp: 10, atk: 4, armor: 0,
    range: 10, speed: 44, aspd: 0.8, cost: 2, sprite: 'goblin_sneak', weapon: 'shank', rogue: true,
    ability: { id: 'vanish', mana: 60, name: 'Vanish', desc: 'Turn invisible again and reposition for another backstab.' } },
  orc_berserker: { name: 'Orc Berserker', race: 'Orcs', rarity: 'uncommon', count: 1, hp: 45, atk: 9, armor: 10,
    range: 14, speed: 30, aspd: 1.0, cost: 2, sprite: 'berserker', weapon: 'greataxe',
    ability: { id: 'whirlwind', mana: 50, name: 'Whirlwind', desc: 'Spin and hit everything nearby.' } },
  elf_rangers: { name: 'Elf Rangers', race: 'Elves', rarity: 'uncommon', count: 2, hp: 14, atk: 5, armor: 5,
    range: 145, speed: 34, aspd: 1.1, cost: 2, sprite: 'elf_ranger', ranged: true, kite: true, proj: 'arrow', passive: 'falconer',
    ability: { id: 'hunting_hawk', mana: 60, name: 'Hunting Hawk', desc: 'Sends a hawk at one enemy, archers and casters first: 2.5× damage, and it is marked for 5s, taking 20% more damage and unable to hide.' } },
  dire_wolves: { name: 'Dire Wolves', race: 'Beasts', rarity: 'uncommon', count: 2, hp: 18, atk: 5, armor: 5,
    range: 11, speed: 50, aspd: 0.8, cost: 2, sprite: 'wolf', weapon: 'bite',
    ability: { id: 'pounce', mana: 40, name: 'Pounce', desc: 'Leap onto the weakest enemy in reach.' } },

  // ---------- RARE ----------
  pyromancer: { name: 'Pyromancer', race: 'Humans', rarity: 'rare', count: 1, hp: 26, atk: 7, armor: 0,
    range: 115, speed: 26, aspd: 1.3, cost: 3, sprite: 'pyro', ranged: true, kite: true, proj: 'firebolt',
    ability: { id: 'fireball', mana: 60, name: 'Fireball', desc: 'Explodes on impact, setting units and grass alight.' } },
  elf_shadowblade: { name: 'Elf Shadowblade', race: 'Elves', rarity: 'rare', count: 1, hp: 30, atk: 9, armor: 10,
    range: 11, speed: 46, aspd: 0.75, cost: 3, sprite: 'shadowblade', weapon: 'twinblades', rogue: true,
    ability: { id: 'vanish', mana: 60, name: 'Vanish', desc: 'Turn invisible again and reposition for another backstab.' } },
  orc_warchief: { name: 'Orc Warchief', race: 'Orcs', rarity: 'rare', count: 1, hp: 85, atk: 12, armor: 25,
    range: 15, speed: 26, aspd: 1.2, cost: 3, sprite: 'warchief', weapon: 'greataxe',
    ability: { id: 'warcry', mana: 50, name: 'War Cry', desc: '+50% attack to nearby allies for 4s.' } },
  forest_troll: { name: 'Forest Troll', race: 'Giants', rarity: 'rare', count: 1, hp: 130, atk: 12, armor: 5,
    range: 18, speed: 22, aspd: 1.5, cost: 3, sprite: 'troll', weapon: 'club', heavy: true,
    ability: { id: 'regen', mana: 60, name: 'Regenerate', desc: 'Knits flesh back together, healing 35%.' } },
  young_drake: { name: 'Young Drake', race: 'Dragonkind', rarity: 'rare', count: 1, hp: 75, atk: 9, armor: 40,
    range: 16, speed: 34, aspd: 1.1, cost: 3, sprite: 'drake', weapon: 'bite', fly: true, poise: 40,
    ability: { id: 'firebreath', mana: 70, name: 'Fire Breath', desc: 'Climbs high and breathes a cone of fire.' } },

  // ---------- EPIC ----------
  archmage: { name: 'Sky Mage', race: 'Humans', rarity: 'epic', count: 1, hp: 55, atk: 11, armor: 10,
    range: 135, speed: 30, aspd: 1.2, cost: 4, sprite: 'archmage', ranged: true, fly: true, poise: 16, proj: 'arcane',
    ability: { id: 'chain', mana: 60, name: 'Chain Lightning', desc: 'Lightning arcs between up to 5 enemies.' } },
  cyclops: { name: 'Cyclops', race: 'Giants', rarity: 'epic', count: 1, hp: 270, atk: 26, armor: 5,
    range: 24, speed: 20, aspd: 1.8, cost: 5, sprite: 'cyclops', weapon: 'fists', heavy: true,
    ability: { id: 'stomp', mana: 60, name: 'Earthshaker Stomp', desc: 'Cracks the ground, launching nearby units.' } },

  // ---------- LEGENDARY ----------
  elder_dragon: { name: 'Elder Stormscale', race: 'Dragonkind', rarity: 'legendary', count: 1, hp: 500, atk: 34, armor: 60,
    range: 30, speed: 26, aspd: 1.5, cost: 6, sprite: 'dragon', weapon: 'bite', fly: true, poise: 140,
    ability: { id: 'firebreath', mana: 70, name: 'Inferno', desc: 'Takes to the sky and bathes the field in fire.' } },

  // ---------- MYTHIC (placeholder) ----------
  ashen_wyrm: { name: 'Ashen Wyrm', race: 'Dragonkind', rarity: 'mythic', count: 1, hp: 950, atk: 55, armor: 70,
    range: 36, speed: 24, aspd: 1.5, cost: 8, sprite: 'wyrm', weapon: 'bite', fly: true, poise: 260,
    ability: { id: 'firebreath', mana: 60, name: 'Cinder Apocalypse', desc: 'Scorches everything. Cannot evolve.' } },
};
for (const k in G.UNITS) G.UNITS[k].id = k;

// Wild creatures that can appear in tame battles
G.TAMEABLE = ['dire_wolves', 'forest_troll', 'young_drake', 'cyclops'];

G.SPELLS = {
  heal:      { name: 'Healing Light',   rarity: 'common',   radius: 45, power: 25, kind: 'heal', desc: 'Heal allies in an area.' },
  lightning: { name: 'Lightning Strike',rarity: 'uncommon', radius: 24, power: 45, kind: 'dmg', ignite: 0.4, desc: 'A bolt from above. May ignite grass.' },
  drums:     { name: 'War Drums',       rarity: 'uncommon', radius: 60, power: 0.4, kind: 'buff', desc: 'Allies in the circle deal 40% more damage, with blows and abilities alike, for 6s.' },
  fireball:  { name: 'Fireball',        rarity: 'rare',     radius: 34, power: 40, kind: 'dmg', ignite: 1, desc: 'Big explosion. Sets everything on fire.' },
  meteor:    { name: 'Meteor',          rarity: 'epic',     radius: 55, power: 100, kind: 'dmg', ignite: 1, crater: true, desc: 'Leaves a smoking crater.' },
};
for (const k in G.SPELLS) G.SPELLS[k].id = k;

// Relics come in three grades (js/relics.js RELIC_GRADES: how often they turn up, what they cost):
//   lesser: small helps, and the plain first halves of the strong ones · (none): the ordinary relic · greater: the strong halves.
// from: a greater relic only ever turns up once you own the lesser one it grew out of, and it takes that one's place
G.MEDIC = [0.006, 0.015]; // how much of its full health each of your units mends in a second: with the Roll of Bandages, with the Field Medic
// (user, 31 Dec: "Balance the weak relics found": these two were worth under a third of the War Horn)
G.CHALICE = 0.15; // how much of the damage they deal your units get back with the Blood Chalice (0.07 until v0.9.258)
G.EMBER = { n: 3, hp: 0.5 }; // how many of your fallen the Ember Feather lifts in a battle, and with how much of their health (one until v0.9.258: nearly always a common out of a squad, a fortieth of the army)
G.RELICS = {
  // --- shops and gold ---
  silvercoin:  { name: "Haggler's Silver", grade: 'lesser', desc: 'Rerolls in every shop start at $3 instead of $5.', icon: 'x_silver' },
  haggler:     { name: "Haggler's Gold", grade: 'greater', from: 'silvercoin', desc: 'Rerolls in every shop start at $0: the first one is free.', icon: 'r_coin' },
  napkin:      { name: "Snik's Napkin", grade: 'lesser', desc: 'Rerolls never cost more than $7. He wrote it down, so it counts.', icon: 'x_napkin' },
  iou:         { name: "Snik's IOU", grade: 'greater', from: 'napkin', desc: 'Rerolls never cost more than $5.', icon: 'iou' },
  clover3:     { name: 'Three-Leaf Clover', grade: 'lesser', desc: 'Epic, Legendary and Mythic cards turn up 50% more often.', icon: 'x_clover3' },
  clover:      { name: 'Four-Leaf Clover', grade: 'greater', from: 'clover3', desc: 'Doubles the chance of Epic, Legendary and Mythic cards (6x at elite merchants).', icon: 'r_clover' },
  strongbox:   { name: 'Small Strongbox', grade: 'lesser', desc: 'Interest pays $1 for every $8 you hold (not $10), up to $7 (not $5).', icon: 'x_box' },
  warchest:    { name: 'War Chest', grade: 'greater', from: 'strongbox', desc: 'Interest pays $1 for every $6 you hold, up to $10.', icon: 'r_chest' },
  token:       { name: 'Discount Token', grade: 'lesser', desc: 'Everything the merchants sell costs 10% less, rounded down.', icon: 'x_token' },
  quartermaster: { name: 'Quartermaster', grade: 'greater', from: 'token', desc: 'Everything the merchants sell costs 25% less, rounded down.', icon: 'sack' },
  trophynail:  { name: 'Trophy Nail', grade: 'lesser', desc: '+$2 after every won battle.', icon: 'x_nail' },
  trophies:    { name: 'Trophy Rack', grade: 'greater', from: 'trophynail', desc: '+$5 after every won battle.', icon: 'r_skull' },
  shovel:      { name: "Gravedigger's Shovel", desc: '+$1 for every enemy card you defeat in a won battle, up to $3. A whole squad counts as one card.', icon: 'x_shovel' },
  loupe:       { name: "Jeweler's Loupe", grade: 'lesser', desc: 'Your gems sell for the full price a merchant would ask, not half of it.', icon: 'x_loupe' },
  medal:       { name: "Veteran's Medal", desc: '1 in 5 new units you buy at a merchant arrives a tier higher.', icon: 'x_medal' },
  plank:       { name: "Snik's Spare Plank", desc: 'The top shelf of every merchant holds 5 cards instead of 4, and rerolls bring 5.', icon: 'x_plank' },
  bigpacks:    { name: 'Overstuffed Packs', desc: 'Packs show one extra card.', icon: 'pack' },
  charter:     { name: 'Guild Charter', grade: 'lesser', desc: 'Elite merchants sell 4 cards instead of 3.', icon: 'charter' },
  treasuremap: { name: 'Treasure Map', grade: 'lesser', desc: 'Treasure caches give +$6 gold, and +$4 gold alongside gems, scrolls and recruits.', icon: 'tmap' },
  whistle:     { name: "Tamer's Whistle", grade: 'lesser', desc: 'Taming a beast never fails. Legendary beasts are tamed 75% of the time.', icon: 'whistle' },
  dice:        { name: 'Loaded Dice', grade: 'lesser', desc: "Luck is on your side. Good thing you're gonna need it.", icon: 'dice' },
  // --- the warband ---
  pennant:     { name: 'Field Pennant', grade: 'lesser', desc: '+1 team size.', icon: 'x_pennant' },
  banner:      { name: 'War Banner', grade: 'greater', from: 'pennant', desc: '+3 team size.', icon: 'r_banner' }, // (+2 until v0.9.255. User, 31 Dec: "Relic that gives 2 teamsize can give 3")
  bandolier:   { name: 'Bandolier', desc: '+1 spell slot.', icon: 'r_belt' },
  echo:        { name: 'Echo Crystal', desc: 'The first spell you cast in each battle can be cast a second time, with less potency.', icon: 'x_echo' },
  // --- battle ---
  roughstone:  { name: 'Rough Whetstone', grade: 'lesser', desc: 'All your units deal +7% damage.', icon: 'x_rough' },
  whetstone:   { name: 'Whetstone', grade: 'greater', from: 'roughstone', desc: 'All your units deal +15% damage.', icon: 'r_stone' },
  bandage:     { name: 'Roll of Bandages', grade: 'lesser', desc: `Your units regenerate ${+(G.MEDIC[0] * 100).toFixed(2)}% max HP per second.`, icon: 'x_bandage' },
  fieldmedic:  { name: 'Field Medic', grade: 'greater', from: 'bandage', desc: `Your units regenerate ${+(G.MEDIC[1] * 100).toFixed(2)}% max HP per second.`, icon: 'medkit' },
  warhorn:     { name: 'War Horn', desc: 'Your units deal +25% damage for the first 8s of each battle.', icon: 'horn' },
  barkchips:   { name: 'Ironbark Shavings', grade: 'lesser', desc: 'All your units +6 armor.', icon: 'x_bark' },
  ironskin:    { name: 'Ironbark Salve', grade: 'greater', from: 'barkchips', desc: 'All your units +12 armor.', icon: 'salve' },
  chalice:     { name: 'Blood Chalice', desc: `Your units heal for ${+(G.CHALICE * 100).toFixed(2)}% of the damage they deal.`, icon: 'x_chalice' },
  thunderstone:{ name: 'Thunderstone', desc: 'Every 6s a small storm gathers over an enemy and strikes: lightning for it, a lighter jolt for those close by, and fire on dry ground. It grows with every stage.', icon: 'x_thunder' },
  feather:     { name: 'Ember Feather', desc: `In each battle, your first ${G.EMBER.n} units to fall rise again at ${+(G.EMBER.hp * 100).toFixed(2)}% health.`, icon: 'x_feather' },
};
for (const k in G.RELICS) G.RELICS[k].id = k;

// 9 stages. grass = flammable ground colours, trample = what heavy feet leave behind
G.BIOMES = [
  { name: 'Whisperwood',     stage: '1-1', grass: ['#5d9b3a', '#4c8530', '#76b347'], dirt: '#8a6238', burnt: '#2d2621', flam: 1,   tree: 'oak',   decor: 'mushroom', water: '#3f8f7f', sky: '#2b4a2a' },
  { name: 'Frostfang Tundra',stage: '1-2', grass: ['#dfe9f0', '#c3d3df', '#f4f9fc'], dirt: '#7c8794', burnt: '#46505c', flam: 0.1, tree: 'pine',  decor: 'icerock', water: '#7ab6d6', sky: '#3a4f66' },
  { name: 'Cinderpeak',      stage: '1-3', grass: ['#6b5a4c', '#57493e', '#7d6a58'], dirt: '#4a3a2e', burnt: '#1e1714', flam: 0.35, tree: 'dead',  decor: 'ember',   water: '#e0562a', sky: '#3d1d14' },
  { name: 'Hollow Caves',    stage: '2-1', grass: ['#4a4f5c', '#3d4250', '#5a6070'], dirt: '#2e2a2a', burnt: '#1a1818', flam: 0.2, tree: 'shroom', decor: 'crystal', water: '#2f5f8a', sky: '#121418' },
  { name: 'Rimeglass Grotto',stage: '2-2', grass: ['#8fb2c9', '#7598b0', '#acd0e4'], dirt: '#4b5866', burnt: '#2b3440', flam: 0.05, tree: 'icicle', decor: 'crystal', water: '#9fd8f0', sky: '#141e2a' },
  { name: 'Magma Veins',     stage: '2-3', grass: ['#3d2c2a', '#2f2220', '#4d3834'], dirt: '#241a18', burnt: '#120c0b', flam: 0.3, tree: 'dead',  decor: 'ember',   water: '#ff7a1a', sky: '#1d0c08' },
  { name: 'River Styx',      stage: '3-1', land: 7, grass: ['#4a3550', '#3b2942', '#5d4566'], dirt: '#2a1e2e', burnt: '#140c16', flam: 0.4, tree: 'dead',  decor: 'bones',   water: '#3b8f5a', sky: '#14081a' },
  { name: 'Avernus Wastes',  stage: '3-2', land: 6, grass: ['#7a3a2c', '#64301f', '#8f4a36'], dirt: '#4a2216', burnt: '#1c0d08', flam: 0.6, tree: 'dead',  decor: 'bones',   water: '#c2281c', sky: '#2a0806' },
  { name: 'Throne of Ash',   stage: '3-3', grass: ['#5a2420', '#481c18', '#6d2e28'], dirt: '#2e1210', burnt: '#100605', flam: 0.7, tree: 'dead',  decor: 'bones',   water: '#ff4a10', sky: '#1a0303' },
];
// a land's own number, the same wherever in a run it lies: the painters know the lands by it (js/terrain.js, js/backs.js, js/mapart.js, js/treasure.js, js/critters.js ...).
// Given: a stage, 0..8 (the place in G.BIOMES). Only where a land lies out of its old order does it say so itself (land: 7 = the Styx, 6 = Avernus)
G.landOf = (i) => { const B = G.BIOMES[i]; return B && B.land != null ? B.land : i | 0; };

// Team size starts at 5 and grows each stage
G.teamSizeForStage = (i) => (G.chal('team') ? G.TIGHT + i : 6 + i * 2); // starts at 6, +2 per stage (6 ... 22; was +3 until v0.9.25)

// Tier scaling. Swarms (count >= 3) gain bodies; everyone gains stats.
// shields: def.shield = true (every tier) or [tiers]. Uncommon and rarer shield bearers block ranged shots (75% less damage) while not fighting.
G.SHIELD_BLOCK = 0.75;
G.hasShield = (def, tier) => !!def && (def.shield === true || (Array.isArray(def.shield) && def.shield.includes(tier || 1)));
G.shieldBlocks = (def, tier) => G.hasShield(def, tier) && def.rarity !== 'common';
// Armor is a rating, not a straight percentage. Up to the knee each point blocks 1% of a hit; past it every extra point
// counts for less and less, so the block creeps toward the cap without ever reaching it (stacking a 40-armor spell on a
// 60-armor dragon gives 73%, not immunity). One curve for every hit, preview and stat readout
G.ARMOR = { knee: 50, cap: 90, soft: 60 }; // soft: how slowly the curve bends toward the cap past the knee
// (user, 28 Dec: "Acid status effect should reduce armor, not slow" / "Poison slows and does damage, while fire does nothing but damage, but its damage is higher than poisons and acid ... don't increase fire's damage, but adjust poisons and acids to be less dps over time, due to them having armor cut and slow")
// poisonSlow: how much slower it moves and attacks, by doses · acidEat: how much of its armor is gone while the acid is on it · poisonDps, acidDps: what is left of the power they are given · joltEvery: lightning stuns the same one only so often
// What each is worth (work/stval.js: two units of five put it on whom they hit, extra fights won, +-3): fire 15, frost 16, lightning 16, poison 12, acid 11 (lightning was at 24 when every hit stunned, acid at 6 with 30% of the armor)
G.STATUS_RULES = { burnFlat: 1.5, burnPct: 0.025, poisonSlow: [0, 0.2, 0.25, 0.3], acidEat: 0.5, poisonDps: 0.7, acidDps: 0.85, joltEvery: 2 };
G.armorPct = (a) => { const A = G.ARMOR; a = Math.max(0, a || 0); return a <= A.knee ? a : A.knee + (A.cap - A.knee) * (1 - Math.exp(-(a - A.knee) / A.soft)); };
G.armorLabel = (a) => { a = Math.round(a); return a <= G.ARMOR.knee ? a + '%' : `${a} (${Math.round(G.armorPct(a))}%)`; }; // "35%", or "100 (73%)" past the knee
// what a card takes of your team size: its unit's cost; a legendary takes two more with every tier up (6 / 8 / 10),
// every epic 4 / 5 / 6, a mythic 10. (Until v0.9.255 an epic stood at 4 or 5, and at 7 at Tier 3. User, 31 Dec: "Tier 3 epics can be 6 cost, making them go 4-5-6 for all epics besides money based ones, which stay as-is"; js/balance.js sets the 4)
// Money units (def.econ) stay at their own cost (2), but the epic and the legendary one (Coin Baron 3, Coinheart Golem 4) take one more with every tier up (3 / 4 / 5 and 4 / 5 / 6); and an enemy army's budget still counts the plain def.cost (js/run.js)
G.costOf = (card) => { const d = card && G.UNITS[card.id]; return d ? G.costAt(d, card.tier || 1) : 0; };
G.MYTHIC_TEAM = 10; G.LEGEND_STEP = 2; G.EPIC_T3 = 6;
G.costAt = (d, tier) => (d.rarity === 'mythic' ? G.MYTHIC_TEAM : (d.cost || 0) + (d.econ && (d.rarity === 'legendary' || d.rarity === 'epic') ? Math.max(0, Math.min(3, tier) - 1) : d.rarity === 'legendary' && !d.econ && (!d.enemyOnly || d.seaTame) ? G.LEGEND_STEP * Math.max(0, Math.min(3, tier) - 1) : d.rarity === 'epic' && !d.enemyOnly && tier >= 2 ? (tier >= 3 ? Math.max(1, G.EPIC_T3 - (d.cost || 0)) : 1) : 0));
G.tierStats = (def, tier) => {
  tier = Math.max(1, Math.min(3, tier || 1));
  const m = (def.tierMul && def.tierMul[tier - 1]) || [1, 1.6, 2.5][tier - 1];
  const swarm = def.count >= 3;
  return {
    count: def.count + (swarm ? (tier - 1) * 2 : 0),
    hp: Math.round(def.hp * m * (def.tierHp ? def.tierHp[tier - 1] : 1)), // tierHp: per-tier health-only multiplier
    atk: Math.round(def.atk * m * 10) / 10,
    armor: Math.min(90, Math.round(def.armor * (def.tierArmor ? def.tierArmor[tier - 1] : 1)) + (tier - 1) * 5), // tierArmor: per-tier multiplier on base armor (e.g. thin-scaled wyrmlings)
  };
};

// (A squad's name is a plural at every tier, on the card's face too: Imps, not Imp. User, 23 Dec)
// Card / tooltip name for a tier (forms that change by tier: wyrmling → young → adult, watcher → gazer → evil eye)
G.unitName = (def, tier) => (def && def.tierNames && def.tierNames[(tier || 1) - 1]) || (def ? def.name : '?');
// The name written on a card's face: short enough to read at a glance (the art says the rest). The full name is in its details
const CARD_NAMES = Object.fromEntries((
  'Goblin Stabbers=Stabbers|Goblin Slingers=Slingers|Pitchfork Farmers=Farmers|Militia Farmers=Farmers|Scythe Reapers=Reapers|Halfling Scrappers=Scrappers|Halfling Adventurers=Adventurers|Silvermail Halflings=Halflings|' +
  'Militia Archers=Archers|Royal Archers=Archers|Kobold Spearmen=Kobolds|Goblin Sneaks=Sneaks|Orc Berserker=Berserker|Elf Rangers=Rangers|Elf Pathfinders=Pathfinders|Elf Hawkmasters=Hawkmasters|' +
  'Inferno Magus=Magus|Elf Shadowblade=Shadowblade|Elf Nightblade=Nightblade|Elf Voidblade=Voidblade|Orc Warchief=Warchief|Forest Troll=Troll|' +
  'Goblin Bombers=Bombers|Orc Axe-Throwers=Axe-Throwers|Orc War-Drummers=Drummers|Hobgoblin Legionaries=Hobgoblins|Goblin Shaman=Shaman|Goblin Hexer=Hexer|Goblin Witch-Doctor=Witch-Doctor|' +
  'Orc Shaman=Shaman|Orc Spirit-Talker=Spirit-Talker|Orc Spirit-Caller=Spirit-Caller|Goblin Chieftain=Chieftain|Goblin Stomper=Stomper|Goblin Cannon Walker=Cannon Walker|Goblin Gyrocopter=Gyrocopter|Goblin Whirlybird=Whirlybird|' +
  'Goblin Sky-Reaver=Sky-Reaver|Goblin War-Blimp=War-Blimp|Goblin Sky-Barge=Sky-Barge|Goblin Dread-Zeppelin=Zeppelin|Goblin Siege Mech=Siege Mech|Goblin War Colossus=War Colossus|Goblin Doom-Mech=Doom-Mech|Pavise Crossbowmen=Crossbowmen|' +
  'Torchbearers=Torches|Pyre Wardens=Pyre Wardens|Circle Druid=Druid|Hedge Druid=Druid|Coven Mother=Coven Mother|Thornhide Bear=Thornhide|Elder Grove Bear=Grove Bear|Pact Warlock=Warlock|' +
  'War Elephant=Elephant|Armored War Elephant=War Elephant|Siege Elephant=Siege Elephant|Howdah Archers=Archers|Howdah Bowmen=Bowmen|Tower Marksmen=Marksmen|Bronze-Bound Colossus=Bronze Colossus|Gilded Colossus=Gilded Colossus|' +
  'Glade Sentinels=Sentinels|Barkguard Sentinels=Barkguards|Heartwood Wardens=Wardens|Elven Spellweaver=Spellweaver|Elven Starweaver=Starweaver|Elven Archweaver=Archweaver|Grove Archdruid=Archdruid|Elven Lifebinder=Lifebinder|' +
  'Grove Lifebinder=Lifebinder|Kobold Slingers=Slingers|Red Dragon Wyrmling=Wyrmling|White Dragon Wyrmling=Wyrmling|Green Dragon Wyrmling=Wyrmling|Blue Dragon Wyrmling=Wyrmling|Black Dragon Wyrmling=Wyrmling|Young Red Dragon=Young Red|' +
  'Young White Dragon=Young White|Young Green Dragon=Young Green|Young Blue Dragon=Young Blue|Young Black Dragon=Young Black|Adult Red Dragon=Dragon|Adult White Dragon=Dragon|Adult Green Dragon=Dragon|Adult Blue Dragon=Dragon|' +
  'Adult Black Dragon=Dragon|Giant Spiders=Spiders|Battered Villager=Villager|Cursed Wanderer=Wanderer|Half-Turned Hunter=Hunter|Vampire Noble=Vampire|Giant Crocodile=Crocodile|Elder Crocodile=Crocodile|' +
  'Ancient Ironjaw=Ironjaw|Giant Scorpion=Scorpion|Emperor Scorpion=Emperor|Animated Armors=Armors|Steel Construct=Construct|Fire Elemental=Elemental|Water Elemental=Elemental|Earth Elemental=Elemental|' +
  'Air Elemental=Elemental|Shambling Zombies=Zombies|Skeleton Warriors=Skeletons|Skeleton Archers=Skeletons|Plague Bearer=Plague Bearer|Skeleton Minotaur=Minotaur|King of the Undead=Undead King|Emperor of the Undead=Undead Emperor|Tyrant of the Undead=Undead Tyrant|Risen Skeleton=Skeleton|' +
  'Risen Minotaur=Minotaur|Skeleton Dragon=Bone Dragon|Hellhound Rider=Hound Rider|Gibbering Mouther=Mouther|Grand Stringmaster=Grandmaster|Seraph of Mercy=Seraph|Wyvern Warlord=Warlord|Iron Tusk Riders=Iron Tusks|' +
  'Orc Ironplate=Ironplate|Orc Ironhide=Ironhide|Ironhide Warlord=Warlord|Skywatch Riders=Skywatchers|Gyrfalcon Riders=Gyrfalcons|High Arch Mage=High Mage|Starborn Arch Mage=Starborn|Merfolk Warriors=Merfolk|Tide Champions=Champions|' +
  'Merfolk Tidecaller=Tidecaller|Abyssal Tidecaller=Tidecaller|Kraken Tentacle=Tentacle|Elder Kraken Arm=Kraken Arm|Elder Dragon Turtle=Dragon Turtle|Ancient Dragon Turtle=Dragon Turtle|Pirate Deckhands=Deckhands|Pirate Musketeer=Musketeer|' +
  'Drowned Deckhands=Deckhands|Deathless Corsairs=Corsairs|Rotted Musketeer=Musketeer|Hollow Sharpshooter=Sharpshooter|Coin-Eyed Deadeye=Deadeye|Weedbeard Bosun=Weedbeard|Barnacle Quartermaster=Quartermaster|Undrowned Bosun=Undrowned|Unferried Captain=Captain|Dead Man\'s Captain=Dead Captain|Lord of the Unferried=Unferried Lord|' + // (the dead pirates: js/units/styx_pirates.js)
  'Pirate Bosun=Bosun|Pirate Captain=Captain|Goblin Pickpockets=Pickpockets|Camp Paymaster=Paymaster|Orc Bounty Taker=Bounty Taker|Goblin Moneylender=Moneylender|Coinheart Golem=Coinheart|Gilded Coinheart=Coinheart|' +
  'Hoardheart Titan=Hoardheart|Thistle Darters=Darters|Thistle Slingers=Slingers|Thistle Snipers=Snipers|Gourd Guards=Gourds|Pumpkin Guards=Pumpkins|Ironrind Guards=Ironrinds|Elder Deathcaps=Deathcaps|' +
  'Sunpetal Healer=Sunpetal|Sunpetal Priestess=Priestess|Sunpetal Oracle=Oracle|Bramble Lashers=Lashers|Thorn Lashers=Lashers|Rosethorn Lashers=Rosethorns|Flytrap Stalker=Flytrap|Flytrap Devourer=Flytrap|Flytrap Tyrant=Flytrap|' +
  'Strangler Vine=Strangler|Choking Vine=Choking Vine|Gallows Vine=Gallows Vine|Prickle Brute=Prickle Brute|Prickle Colossus=Prickle Colossus|Wailing Mandrake=Mandrake|Shambling Mound=Mound|Rotting Mound=Mound|Mire Mound=Mound|' +
  'Old Pit Champion=Pit Champion|Breaker of Champions=Breaker|The Undefeated=Undefeated|Cathedral of Bones=Cathedral|Gorgebloom Matriarch=Gorgebloom|Gorgebloom the World-Eater=Gorgebloom'
).split('|').map((s) => s.split('=')));
// ...and where a card is too narrow even for that name at the size all names have: a shorter one still (else only its last word is written)
G.CARD_SHORT = { 'Axe-Throwers': 'Throwers', 'Cannon Walker': 'Cannon', 'Vampire Count': 'Vampire', 'Vampire Lord': 'Vampire', 'Plague Bearer': 'Plaguer', 'Tempest Mage': 'Tempest', 'Tempest Lord': 'Tempest', 'Prickle Colossus': 'Prickle', 'Prickle Brute': 'Prickle', 'Mandrake King': 'Mandrake',
  'Men-at-Arms': 'Armsmen', Hawkmasters: 'Hawks', 'Witch-Doctor': 'Doctor', 'Spirit-Talker': 'Talker', 'Spirit-Caller': 'Caller', Crossbowmen: 'Crossbows', Bloomwarden: 'Warden', Deathstalker: 'Stalker', Necromancer: 'Necro', 'Lord of the Wake': 'Wake Lord', 'Bounty Taker': 'Bounty', 'Elder Treant': 'Treant', 'Bronze Colossus': 'Colossus', 'War Colossus': 'Colossus',
  'Pit Champion': 'Champion', 'King of Serpents': 'Basilisk', 'King of the Peaks': 'Peak King', 'Goreback King': 'Goreback', // (never the tail of a name: the 'Breaker of Champions' stood there as 'Champions'; user, 28 Dec)
  'Healing Light': 'Healing', 'Lightning Strike': 'Lightning', 'Chain Lightning': 'Chain Bolt', 'Lesser Summoning': 'Summoning', 'Call of the Abyss': 'Abyss Call', 'Hex of Weakness': 'Weakness', 'Pact of the Pit': 'Pit Pact', 'Outer Dark Gate': 'Dark Gate', 'Divine Judgment': 'Judgment' };
G.cardName = (def, tier) => { const n = G.unitName(def, tier); return (def && def.cardName) || CARD_NAMES[n] || n; };

// ===== CLASSES (sub-category of every unit) =====
// tank = armor · brawler = extra health · ranger = damage grows with distance · marksman = attack speed
// assassin = every one slips round to the enemy's back rank and opens with a backstab; the trait adds crits and a stronger
//   backstab · mage = ability power + starting mana
G.CLASS_OF = {
  goblin_stabbers: 'brawler', goblin_slingers: 'ranger', farmhands: 'brawler', hobbits: 'brawler', militia_archers: 'marksman',
  orc_grunts: 'brawler', kobolds: 'tank', elf_scouts: 'marksman', footmen: 'tank', goblin_sneaks: 'assassin',
  orc_berserker: 'brawler', elf_rangers: 'ranger', dire_wolves: 'assassin', pyromancer: 'mage', elf_shadowblade: 'assassin',
  orc_warchief: 'tank', forest_troll: 'brawler', young_drake: 'brawler', archmage: 'mage', cyclops: 'brawler',
  elder_dragon: 'tank', ashen_wyrm: 'tank',
};
for (const k in G.UNITS) if (G.UNITS[k].cls !== null) G.UNITS[k].cls = G.CLASS_OF[k] || 'brawler'; // (cls: null = no class at all)

// ===== ABILITY UPGRADES (what each ability gains at Tier 2 / Tier 3) =====
G.ABILITY_UP = {
  frenzy:     ['T2: Lasts 4s and +30% move speed.', 'T3: Also heals for 50% of damage dealt while frenzied.'],
  bigrock:    ['T2: 3.5× damage and knocks the target back.', 'T3: 4× damage and stuns for 1.2s.'],
  charge:     ['T2: 2.5× damage and knocks the target back.', 'T3: Pierces through the line, skewering everyone in the path.'],
  snack:      ['T2: Heals 60% and puts out flames.', 'T3: Shares the food: nearby allies heal 30%.'],
  aimed:      ['T2: 3.5× damage.', 'T3: 4× damage and the arrow pierces through the whole line.'],
  warcry:     ['T2: Also grants +15 armor.', 'T3: Also heals nearby allies 15% HP.'],
  shieldwall: ['T2: +45 armor for 5s.', 'T3: Nearby allies also gain +25 armor.'],
  firepot:    ['T2: Bigger splash, double damage.', 'T3: A huge blaze that scorches a wide area.'],
  volley:     ['T2: Looses 6 arrows.', 'T3: Looses 9 arrows.'],
  hunting_hawk: ['T2: Two hawks at once.', 'T3: Three hawks, and marks last 7s. They start with a quarter of their mana.'], // (js/units/rangerhawk.js)
  vanish:     ['T2: Stays hidden 4s and heals 20%.', 'T3: The next backstab hits ×4 (or more with Assassins).'],
  whirlwind:  ['T2: Spins longer and harder.', 'T3: The spin drags nearby enemies in.'],
  pounce:     ['T2: 2.5× damage on landing.', 'T3: Chain-leaps to a second victim.'],
  fireball:   ['T2: Bigger blast, 3.5× damage.', 'T3: Splits into 3 explosions.'],
  regen:      ['T2: Heals 45%.', 'T3: Heals 35% now plus 5% per second for 5s.'],
  firebreath: ['T2: Hotter flames, +35% damage.', 'T3: Wider, longer breath that leaves the ground burning.'],
  chain:      ['T2: Jumps to 7 enemies.', 'T3: Jumps to 9 enemies and stuns each one.'],
  stomp:      ['T2: Wider shockwave, more damage.', 'T3: A second aftershock follows.'],
};
for (const k in G.UNITS) { const a = G.UNITS[k].ability; if (a) a.up = G.ABILITY_UP[a.id] || []; }

// ===== TRAITS (TFT-style). Count = DISTINCT card types fielded with that trait. =====
// vals[i] is the effect strength at level i+1 (read by battle.js).
G.MAGE_MANA = [0.2, 0.3, 0.4]; G.WEAVE = 0.05; G.SUPPORT_MANA = 0.15; G.HOLD_FAST = 0.2; G.CROWN2 = 0.5; // (HOLD_FAST: how much less a Tank of the third level is hurt below half its health. SUPPORT_MANA: how much more mana everyone near a Support gains, from their third level on. How full of mana Mages begin, by the level of their bonus; how much of its mana every other Mage gains when one of them casts, from their third level on)
G.T3 = { bomb: 2, frenzy: 0.3, quakeR: 20, raise: 3, burst: 0.1, burstCap: 40 }; // (numbers of the species bonuses' third level: a Goblin's bomb = its attack x bomb; frenzy: how much faster the Goblins near a fallen one strike for 3 s, from their second level on; the Giants' shaken ground; the Undead's risen; the share of its health with which a burning enemy bursts)
G.SOLO = [0, 0.25, 0.5]; // (what Giants do more to an enemy that stands alone, by the level of their bonus)
// what a species' bonus gives beside its main number (vals below), level by level: read by js/battle.js traitUnit. atk, hp, aspd, ap: shares; armor, regen (a share of its health a second): as they are; the rest are the species' own (rage: below which share of its health the
// Orcs rage; feast: what a kill heals; burn: more damage to whoever burns). The first level of the species that have one with a single unit (Giants, Angels, Aberrations) is part of every duel: it stays as it was
G.TRAIT_X = {
  Orcs: [{ rage: 0.5 }, { rage: 0.55 }, { rage: 0.7, feast: 0.1 }],
  Humans: [{}, {}, { regen: 0.01 }],
  Elves: [{ atk: 0.1 }, { atk: 0.22 }, { atk: 0.42 }],
  Giants: [{}, { atk: 0.28 }, { atk: 0.5 }],
  Beasts: [{ hp: 0.02, atk: 0.05 }, { hp: 0.04, atk: 0.1 }, { hp: 0.06, atk: 0.17 }],
  Plants: [{}, { hp: 0.04, atk: 0.04 }, { hp: 0.08, atk: 0.08 }],
  Undead: [{}, { atk: 0.04 }, { atk: 0.07 }],
  Angels: [{}, { hp: 0.07, atk: 0.05 }, { hp: 0.16, atk: 0.11 }], // (30 Dec, v0.9.227: measured again for the user's question whether the species that are full at five are too strong: they aren't, but the Undead had drifted to 76 %, the Beasts to 69, the Humans to 50 and the Angels to 40; back to about 55 - 60)
  Demons: [{ burn: 0.17, hp: 0.08, atk: 0.06 }, { burn: 0.4, hp: 0.18, atk: 0.12 }, { burn: 0.7, hp: 0.32, atk: 0.22 }],
  Aberrations: [{}, { ap: 0.45, hp: 0.22, atk: 0.14 }, { ap: 1, hp: 0.4, atk: 0.26 }],
  Constructs: [{ atk: 0.08 }, { atk: 0.18 }, { regen: 0.015, atk: 0.36 }],
};
G.TRAITS = {
  // (v0.9.127: each bonus measured with and without in 3,600 fights of one-species armies: Undead +64 points of margin, Goblins 46, Plants 43, Aberrations 42, Dragonkind 37, Elves 36, Angels 33, Giants 33, Beasts 32, Humans 31, Orcs 28, Constructs 27, Demons 25; brought closer together)
  // --- species: unique effects --- (every level goes for enemy armies too: user, 28 Dec: "Ensure all team trait buffs work for the enemy as well"; the third was the player's alone till then)
  Goblins:    { name: 'Goblins', kind: 'species', thresholds: [2, 4, 6], vals: [0.15, 0.22, 0.3], icon: 'coin', color: '#7cc24a', // (user, 30 Dec: "Lets have goblin go 2 - 4 - 6 instead of capping at 5"; 2 / 3 / 5 before, 10 / 16 / 22 %)
    levels: ['Goblins +15% attack speed.', 'Goblins +25% attack speed, and frenzy when an ally falls nearby.', 'Goblins +31% attack speed, frenzy, and every Goblin that falls drops a lit bomb.'] },
  Orcs:       { name: 'Orcs', kind: 'species', thresholds: [2, 3, 5], vals: [0.42, 0.8, 1], icon: 'drum', color: '#5e8f3a',
    levels: ['Bloodrage: Orcs below 50% HP deal +40% damage.', 'Bloodrage: Orcs below 55% HP deal +75% damage.', 'Bloodrage: Orcs below 70% HP deal +95% damage, and every kill heals them 10% HP.'] },
  Humans:     { name: 'Humans', kind: 'species', thresholds: [2, 4, 6], vals: [5, 8, 12], icon: 'banner', color: '#d9a066',
    levels: ['Discipline: Humans +5 armor.', 'Discipline: Humans +10 armor.', 'Discipline: Humans +20 armor and regenerate 1.5% HP/s.'] },
  Elves:      { name: 'Elves', kind: 'species', thresholds: [2, 3, 5], vals: [0.15, 0.27, 0.38], icon: 'clover', color: '#8fd6c8',
    levels: ['Grace: Elves dodge 15% of attacks.', 'Grace: Elves dodge 25% of attacks.', 'Grace: Elves dodge 32% of attacks, and the next attack after a dodge is a critical hit (\u00d71.8).'] },
  Dragonkind: { name: 'Dragonkind', kind: 'species', thresholds: [2, 3, 5], vals: [0.06, 0.13, 0.21], // (vals: what all of them gain; the elder's share is G.ELDER, js/battle.js)
    icon: 'crown', color: '#6a7bd8',
    about: 'Your strongest Dragonkind wears the crown of bones: it gains 25% of all the others\' attack and health.',
    levels: ['Dragonkind +4% attack and health.', 'Dragonkind +8% attack and health.', 'Dragonkind +12% attack and health.'] },
  Giants:     { name: 'Giants', kind: 'species', thresholds: [1, 2, 4], vals: [0.22, 0.58, 0.95], icon: 'stone', color: '#b07a52',
    levels: ['Colossus: Giants +22% max HP.', 'Colossus: Giants +40% max HP, cannot be stunned, and deal +25% damage to an enemy that stands alone.', 'Colossus: Giants +58% max HP, cannot be stunned, and their blows shake the ground: half the damage to every enemy around the target, or +50% to one that stands alone.'] },
  Beasts:     { name: 'Beasts', kind: 'species', thresholds: [2, 4, 6], vals: [0.18, 0.36, 0.48], icon: 'paw', color: '#a08060',
    levels: ['Pack hunger: Beasts heal 18% of damage dealt.', 'Pack hunger: Beasts heal 36% of damage dealt.', 'Pack hunger: Beasts heal 48% of damage dealt, and every kill drives the whole pack wild: +30% attack speed for 4s.'] },
  Plants:     { name: 'Plants', kind: 'species', thresholds: [2, 4, 6], vals: [0.3, 0.5, 0.65], icon: 'leaf', color: '#3fae7a',
    levels: ['Overgrowth: a withered Plant litters the ground with thorns. Enemies in them are slowed by 30% and pricked for 5s.', 'Overgrowth: thicker thorns (slow 50%, twice the damage), and Plants heal 2% HP/s while standing still.', 'Overgrowth: thorns slow by 65%, prick three times as hard and also fall around a Plant at half health; Plants heal 4% HP/s while standing still (a boss 1.5%).'] },
  Undead:     { name: 'Undead', kind: 'species', thresholds: [2, 4, 6], vals: [0.25, 0.28, 0.3], icon: 'skull', color: '#9ab890',
    levels: ['Undying: each Undead rises once at 25% HP when slain.', 'Undying: Undead rise once at 32% HP and hit 5% harder.', 'Undying: Undead rise once at 36% HP and hit 10% harder, and the first 3 enemies they slay rise as skeletons on your side.'] },
  Demons:     { name: 'Demons', kind: 'species', thresholds: [2, 4, 6], vals: [2, 3.5, 5], icon: 'flame', color: '#d8402a', // (user, 31 Dec: "Demons should be rebalanced to be 2-4-6"; 2 / 3 / 5 before)
    levels: ['Hellfire: Demon attacks set targets burning (2s), +10% damage to burning targets.', 'Hellfire: longer burns (3.5s) and +30% damage to burning targets.', 'Hellfire: longer burns (5s), +45% damage to burning targets, and enemies that die burning burst and set fire to those around them.'] },
  Angels:     { name: 'Angels', kind: 'species', thresholds: [1, 2, 3], vals: [0.014, 0.018, 0.024], icon: 'heart', color: '#ffe9a0',
    levels: ['Radiance: allies near an Angel regenerate 1.4% HP/s.', 'Radiance: allies near an Angel regenerate 3% HP/s.', 'Radiance: allies near an Angel regenerate 5% HP/s.'] },
  Aberrations:{ name: 'Aberrations', kind: 'species', thresholds: [1, 2, 3], vals: [12, 25, 40], icon: 'question', color: '#c070ff',
    levels: ['Mind rot: Aberration hits drain 12 mana from the target, each of them for 3s at most until it has cast its ability.', 'Mind rot: hits drain 25 mana (3s at most, until the target casts); Aberrations +20% ability power.', 'Mind rot: hits drain 40 mana (3s at most, until the target casts); Aberrations +50% ability power; a mind drained empty is stunned for 1.5s.'] },
  Constructs: { name: 'Constructs', kind: 'species', thresholds: [2, 3, 5], vals: [0.18, 0.35, 0.45], icon: 'shield', color: '#a8a8b8',
    about: 'Any unit\'s immunity (poison, fire and so on) holds until it has shrugged off 75% of the unit\'s max HP.',
    levels: ['Plated: Constructs take 18% less damage.', 'Plated: Constructs take 35% less damage and are immune to poison.', 'Plated: Constructs take 42% less damage, are immune to poison and repair 1% HP/s.'] },
  Mythic:     { name: 'Mythic', kind: 'species', thresholds: [1], vals: [0.2], icon: 'crown', color: '#ff3d5e',
    levels: ['Mythic might: unaligned Mythics +20% HP and damage.'] },
  // --- classes: simple stat bonuses ---
  tank:     { name: 'Tank', kind: 'class', thresholds: [2, 3, 4], vals: [15, 22, 30], icon: 'shield', color: '#6a9aff', // (three levels: user, 30 Dec: "3rd tier of tank, going 2, 3, 4"; before 15 with two and 30 with four)
    levels: ['Tanks +15 armor.', 'Tanks +22 armor.', 'Tanks +30 armor, and below half health they take 20% less damage.'] },
  brawler:  { name: 'Brawler', kind: 'class', thresholds: [2, 4, 6], vals: [0.1, 0.22, 0.35], icon: 'heart', color: '#e8384a',
    levels: ['Brawlers +10% max HP and attack.', 'Brawlers +22% max HP and attack.', 'Brawlers +35% max HP and attack.'] }, // (was health alone, 20 / 45 / 80%: user, 23 Dec)
  ranger:   { name: 'Ranger', kind: 'class', thresholds: [2, 3, 4], vals: [0.5, 0.65, 0.8], icon: 'bolt', color: '#4cc05a', // (three levels, like the Mage's: user, 29 Dec: "Rangers and marksman now have 3 trait tiers like mage does. Adjust accordingly, sitting at 2 - 3 - 4 units like mage"; before 60% with two, and that was all)
    levels: ['Rangers deal up to +50% damage the farther the target is.', 'Rangers deal up to +65% damage the farther the target is.', 'Rangers deal up to +80% damage the farther the target is, and shots from beyond half their range ignore half of its armor.'] },
  marksman: { name: 'Marksman', kind: 'class', thresholds: [2, 3, 4], vals: [0.3, 0.42, 0.54], icon: 'belt', color: '#e8c860', // (before 40% with two)
    levels: ['Marksmen +30% attack speed.', 'Marksmen +42% attack speed.', 'Marksmen +54% attack speed, and every fourth shot of each is a critical hit (\u00d71.8).'] },
  assassin: { name: 'Assassin', kind: 'class', thresholds: [2, 3, 4], vals: [0.2, 0.3, 0.4], icon: 'skull', color: '#b04dff', // (the third: user, 30 Dec: "Lets make a 3rd tier of assassin as well"; before 20 and 35%)
    about: 'Every assassin slips around the enemy line to its back rank, and its first blow from behind is a backstab (×3).',
    levels: ['Assassins 20% crit chance (×1.8).', 'Assassins 30% crit chance and backstabs hit ×4.', 'Assassins 40% crit chance, backstabs hit ×4, and after every kill the next blow is a backstab too.'] },
  mage:     { name: 'Mage', kind: 'class', thresholds: [2, 3, 4], vals: [0.2, 0.25, 0.3], icon: 'scroll', color: '#3d8bff', // (user, 28 Dec: "Lets give some more love to mage, giving them a trait starting at 2 instead of 1, and it going 2 - 3 - 4": what one alone had is in the mages themselves now, js/balance.js)
    levels: ['Mages: abilities +20% power, start with 20% mana.', 'Mages: abilities +25% power, start with 30% mana.', 'Mages: abilities +30% power, start with 40% mana. Each time a Mage casts, all other Mages gain 5% mana.'] },
  summoner: { name: 'Summoner', kind: 'class', thresholds: [2, 3], /* (from two on, not one: user, 26 Dec) */ vals: [0.3, 0.6], icon: 'scroll', color: '#8a6ad8',
    levels: ['Summons +30% HP and damage.', 'Summons +60% HP and damage; summoners start with 30% mana.'] },
  shapeshifter: { name: 'Shapeshifter', kind: 'class', thresholds: [2, 3, 4], vals: [0.15, 0.25, 0.3], icon: 'paw', color: '#c09060', // (the third: user, 25 Dec)
    levels: ['Shapeshifters transform 15% earlier, heal 12% more when they do (past full health too) and hit 12% harder in their new shape (druids and Facetakers: half).', 'Shapeshifters transform 25% earlier, heal 20% more and hit 18% harder in their new shape (druids and Facetakers: half).', 'Shapeshifters transform 30% earlier, heal 25% more and hit 24% harder in their new shape (druids and Facetakers: half). Slain in its second shape, each falls back into its first one once, with 40% health.'] },
  support:  { name: 'Support', kind: 'class', thresholds: [1, 2, 3], vals: [0.08, 0.15, 0.22], icon: 'banner', color: '#7dff8a', // (the third: user, 29 Dec: "Support has a 3rd tier as well, going 1 - 2 - 3")
    levels: ['Allies near a Support +8% attack speed.', 'Allies near a Support +15% attack speed and +5 armor.', 'Allies near a Support +22% attack speed, +10 armor and 15% more mana from everything.'] },
};
// the species' texts, written from the numbers themselves (vals, G.TRAIT_X), so that the two never tell different stories
G.traitTexts = () => { const T = G.TRAITS, X = G.TRAIT_X, p = (v) => Math.round(v * 1000) / 10 + '%', of = (k) => [0, 1, 2].map((i) => [T[k].vals[i], (X[k] || [])[i] || {}]),
    more = (x) => { const L = []; if (x.hp && x.hp === x.atk) L.push(`+${p(x.hp)} max HP and attack`); else { if (x.hp) L.push(`+${p(x.hp)} max HP`); if (x.atk) L.push(`+${p(x.atk)} attack`); } if (x.ap) L.push(`+${p(x.ap)} ability power`); return L; },
    list = (L) => (L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0] || ''), also = (k, x) => (more(x).length ? ` ${k}: ${list(more(x))}.` : '');
  const W = {
    Goblins: (v, x, i) => `Goblins +${p(v)} attack speed${['', ', and frenzy when an ally falls nearby', ', frenzy, and every Goblin that falls drops a lit bomb'][i]}.` + also('Goblins', x),
    Orcs: (v, x, i) => `Bloodrage: Orcs below ${p(x.rage)} HP deal +${p(v)} damage${x.feast ? `, and every kill heals them ${p(x.feast)} HP` : ''}.` + also('Orcs', x),
    Humans: (v, x) => `Discipline: Humans +${v} armor${x.regen ? ` and regenerate ${p(x.regen)} HP/s` : ''}.` + also('Humans', x),
    Elves: (v, x, i) => `Grace: Elves ${more(x).length ? `have ${list(more(x))} and ` : ''}dodge ${p(v)} of attacks${i > 1 ? ', and the next attack after a dodge is a critical hit (\u00d71.8)' : ''}.`,
    Dragonkind: (v) => `Dragonkind +${p(v)} attack and health.`,
    Giants: (v, x, i) => `Colossus: Giants ${list([`+${p(v)} max HP`].concat(more(x)))}${['.', `, cannot be stunned, and deal +${p(G.SOLO ? G.SOLO[1] : 0.25)} damage to an enemy that stands alone.`, `, cannot be stunned, and their blows shake the ground: half the damage to every enemy around the target, or +${p(G.SOLO ? G.SOLO[2] : 0.5)} to one that stands alone.`][i]}`,
    Beasts: (v, x, i) => `Pack hunger: Beasts heal ${p(v)} of damage dealt${more(x).length ? ' and have ' + list(more(x)) : ''}${i > 1 ? ', and every kill drives the whole pack wild: +30% attack speed for 4s' : ''}.`,
    Plants: (v, x, i) => [`Overgrowth: a withered Plant litters the ground with thorns. Enemies in them are slowed by ${p(v)} and pricked for 5s.`, `Overgrowth: thicker thorns (slow ${p(v)}, twice the damage), and Plants heal 2% HP/s while standing still.`, `Overgrowth: thorns slow by ${p(v)}, prick three times as hard and also fall around a Plant at half health; Plants heal 4% HP/s while standing still (a boss 1.5%).`][i] + also('Plants', x),
    Undead: (v, x, i) => `Undying: ${i ? 'Undead rise' : 'each Undead rises'} once at ${p(v)} HP${i ? '' : ' when slain'}${x.atk ? ` and hit ${p(x.atk)} harder` : ''}${i > 1 ? ', and the first 3 enemies they slay rise as skeletons on your side' : ''}.`,
    Demons: (v, x, i) => `Hellfire: Demon attacks set targets burning (${v}s), +${p(x.burn)} damage to burning targets${i > 1 ? ', and enemies that die burning burst and set fire to those around them' : ''}.` + also('Demons', x),
    Angels: (v, x) => `Radiance: allies near an Angel regenerate ${p(v)} HP/s.` + also('Angels', x),
    Aberrations: (v, x, i) => [`Mind rot: Aberration hits drain ${v} mana from the target, each of them for 3s at most until it has cast its ability.`, `Mind rot: hits drain ${v} mana (3s at most, until the target casts).`, `Mind rot: hits drain ${v} mana (3s at most, until the target casts); a mind drained empty is stunned for 1.5s.`][i] + also('Aberrations', x),
    Constructs: (v, x, i) => `Plated: Constructs take ${p(v)} less damage${['', ' and are immune to poison', `, are immune to poison and repair ${p(x.regen || 0)} HP/s`][i]}.` + also('Constructs', x),
  };
  for (const k in W) T[k].levels = of(k).map(([v, x], i) => W[k](v, x, i)); };
G.traitTexts();
// A little picture of its own for every trait: ten by ten, one pixel to a unit where it stands in the fight; the outline is added (G.traitIcon)
G.TRAIT_ART = {
  Goblins: ['..........', 'g........g', 'gg.gggg.gg', 'Ggggggggg.', '.GyygglyyG', '..gkggkg..', '..ggllgg..', '..wgllgw..', '...GGGG...', '..........'], // a goblin's head
  Orcs: ['..ss...nN.', '.sssS..nN.', 'rssssSSnN.', 'rssssssnN.', 'rssssssnN.', 'rssssSSnN.', '.sssS..nN.', '..ss...nN.', '.......nN.', '.......nN.'], // a war axe, red at the edge
  Humans: ['nbbbbbbbb.', 'nbbbyybbbb', 'nbbyyyybb.', 'nbbbyybbbb', 'nbbbbbbbb.', 'nBBBBBBBBB', 'n.........', 'n.........', 'n.........', 'N.........'], // the banner
  Elves: ['...ccc....', '..ccs.....', '.ccs....Y.', '.cs....YYY', 'ccs.....Y.', 'ccs.......', '.ccs....c.', '.cccsssc..', '..cccccc..', '....cc....'], // moon and star
  Dragonkind: ['..........', '..GGGGGG..', '.GooyyooG.', 'GooykkyooG', 'GoyykkyyoG', 'GoyykkyyoG', 'GooykkyooG', '.GooyyooG.', '..GGGGGG..', '..........'], // a dragon's eye
  Giants: ['..t.tt.t..', '.tttttttt.', 'tttttttttt', 'tNtNtNttTt', 'tttttttttT', 'NtttttttTT', '.tttttttT.', '..ttttTT..', '..tttTTT..', '..SSSSSS..'], // a great fist
  Beasts: ['..tt..tt..', '..tt..tt..', 'tt......tt', 'tt.tttt.tt', '..tttttt..', '.tttttttt.', '.tttttttT.', '.TttTTttT.', '..TT..TT..', '..........'], // a paw
  Plants: ['.......gg.', '....gggGl.', '..ggggglG.', '.gggglgGG.', '.ggglggGG.', 'ggglgggG..', 'gglgggGG..', 'glggGGG...', 'nGGG......', 'n.........'], // a leaf
  Undead: ['..wwwwww..', '.wwwwwwww.', '.wwwwwwwe.', '.wkkwwkke.', '.wkkwwkke.', '.wwwkkwwe.', '..wwwwee..', '..w.ww.e..', '..w.ww.e..', '..........'], // a skull
  Demons: ['e........e', 'e........e', 'ee.rrrr.ee', '.errrrrre.', '..rrrrrr..', '.rYYrrYYr.', '.RrrrrrrR.', '..RrkkrR..', '...rrrr...', '....RR....'], // horns and burning eyes
  Angels: ['...yyyy...', '..y....y..', 'w..yyyy..w', 'ww......ww', 'www....www', 'wwww..wwww', 'cwww..wwwc', '.cww..wwc.', '..cw..wc..', '...c..c...'], // two wings under a halo
  Aberrations: ['...vvvv...', '..vvmmvv..', '..vm..vv..', '..vv..vv..', '...v.vvm..', '....vvm...', '...vvm....', '..vvvm....', '..VvvvmV..', '.VVVVVVVV.'], // a tentacle, curling
  Constructs: ['...sSSs...', '.s.ssss.S.', '.sssssssS.', 's.ssDDss.S', 'sssD..DssS', 'sssD..DssS', 's.ssDDss.S', '.sssssssS.', '.s.ssSS.S.', '...sSSS...'], // a cog
  Mythic: ['..........', 'Y...YY...y', 'yy..yy..yy', 'yyy.yy.yyO', 'yyyyyyyyyO', 'yyyyrryyyO', 'yyyyrryyyO', 'yyyyyyyyOO', '.OOOOOOOO.', '..........'], // a crown
  tank: ['bbbbssbbbB', 'bbbbssbbbB', 'bbbbssbbbB', 'sssssssssS', 'bbbbssbbbB', 'bbbbssbbBB', '.bbbssbbB.', '..bbssbB..', '...bsSB...', '....SB....'], // a shield
  brawler: ['..........', '.rrr..rrr.', 'rpprrrrrrr', 'rprrrrrrrR', 'rrrrrrrrrR', '.rrrrrrrR.', '..rrrrrR..', '...rrrR...', '....rR....', '..........'], // a heart
  ranger: ['...nnn....', '...w.nn...', '...w..nn..', 'l..w...n..', 'ttttttttss', 'l..w...n..', '...w..nn..', '...w.nn...', '...nnn....', '..........'], // bow and arrow
  marksman: ['..rrrrrr..', '.rwwwwwwr.', 'rwwrrrrwwr', 'rwrwwwwrwr', 'rwrwrrwrwr', 'rwrwrrwrwr', 'rwrwwwwrwr', 'rwwrrrrwwr', '.rwwwwwwr.', '..rrrrrr..'], // a target
  assassin: ['.......sss', '......swsS', '.....swsS.', '....swsS..', '.m.swsS...', '.vvssS....', '..vvS.....', '..Nvvm....', '.NN.v.....', 'NN........'], // a dagger
  mage: ['.....bbb..', '...bbbbbb.', '...bbbb...', '..bbbbbB..', '..bbYbbB..', '..bYYYbB..', '.bbbYbbBB.', '.yyyyyyyO.', 'bbbbbbbbBB', '.BBBBBBBB.'], // a wizard's hat
  summoner: ['..vvvvvv..', '.v..mm..v.', 'v..mmmm..v', 'v.mmwwmm.v', 'vmmwYYwmmv', 'vmmwYYwmmv', 'v.mmwwmm.v', 'v..mmmm..v', '.v..mm..v.', '..vvvvvv..'], // a summoning ring
  shapeshifter: ['N........N', 'Nn......nN', 'nnn.nn.nnn', '.nnnnnnnn.', '.nYknnkYn.', '.nnnnnnnn.', '..nettenn.', '...etttn..', '....kk....', '..........'], // a wolf's head
  support: ['...llll...', '...lggG...', '...lggG...', 'llllggllll', 'lggggggggG', 'lggggggggG', 'lGGGggGGGG', '...lggG...', '...lggG...', '...GGGG...'], // a green cross
};
G.TRAIT_COL = { w: '#f4f0e4', e: '#e8d8a8', s: '#d0d6e4', S: '#8a92a8', D: '#3e445a', y: '#ffd23a', Y: '#fff4b0', O: '#c07c18', r: '#ea3a4a', R: '#8e1a2a', p: '#ffa8b4', g: '#74c84a', G: '#3a7e30', l: '#c4ff8a', b: '#4a88f4', B: '#2448a0', c: '#a4e8f8', v: '#a45cf0', V: '#5c2a9c', m: '#e2b4ff', n: '#9a6a3c', N: '#5a3820', t: '#dcb48c', T: '#a87a54', o: '#ff8a2a', k: '#1a1014' };
G.traitIcon = (() => { const kept = {}; let told = 0; return (id) => { if (!told && G.Mem) { told = 1; G.Mem.addGone(() => { for (const k in kept) delete kept[k]; }); } if (kept[id]) return kept[id]; const A = G.TRAIT_ART[id]; if (!A) return null; const cv = document.createElement('canvas'); cv.width = cv.height = 12; const g = cv.getContext('2d'); if (!g) return null; const px = []; A.forEach((r, y) => { for (let x = 0; x < 10; x++) if (r[x] !== '.' && r[x]) px.push([x + 1, y + 1, G.TRAIT_COL[r[x]]]); }); g.fillStyle = '#140c10'; for (const [x, y] of px) g.fillRect(x - 1, y, 3, 1), g.fillRect(x, y - 1, 1, 3); for (const [x, y, c] of px) { g.fillStyle = c; g.fillRect(x, y, 1, 1); } return (kept[id] = cv); }; })();
for (const k in G.TRAITS) G.TRAITS[k].id = k;
G.CLASS_NAMES = { tank: 'Tank', brawler: 'Brawler', ranger: 'Ranger', marksman: 'Marksman', assassin: 'Assassin', mage: 'Mage', summoner: 'Summoner', shapeshifter: 'Shapeshifter', support: 'Support' };

// cards: array of card objects (spells/unknown ids ignored). Returns traits with count > 0,
// active first (highest level, then count), then inactive by count.
// (a boss and its team have all of them, the third too: user, 25 Dec. With a final boss everybody of its people counts, two of a kind for two, and the boss is the fifth of them (user, 29 Dec: "2 tier 3 scalehulks, with her counting as the last
// dragon"); in its last form, the fight taken up again there, it still has what the five of them gave it)
G.foeTraits = (cards) => { const boss = (cards || []).find((c) => c && c.boss && /^boss2?$/.test(c.uid || '')); if (!boss) return G.foeTraits0(cards); const L = G.activeTraits(cards), d = G.UNITS[boss.id], T = d && d.emperor && G.TRAITS[d.race];
  if (T) { const count = boss.uid === 'boss2' ? 5 : cards.filter((c) => c && G.UNITS[c.id] && G.UNITS[c.id].race === d.race).length, n = T.thresholds.filter((k) => count >= k).length, t = { id: d.race, name: T.name, kind: T.kind, count, thresholds: T.thresholds, level: n, desc: T.levels[Math.max(0, n - 1)], next: n < T.thresholds.length ? T.thresholds[n] : null, icon: T.icon, color: T.color, val: n ? T.vals[n - 1] : 0 }, i = L.findIndex((q) => q.id === d.race); if (i >= 0) L.splice(i, 1); L.unshift(t); }
  return L; };
G.foeTraits0 = (cards) => G.activeTraits(cards);
G.activeTraits = (cards) => {
  const ids = new Set((cards || []).filter((c) => c && G.UNITS[c.id] && c.kind !== 'spell').map((c) => c.id));
  const counts = {};
  for (const id of ids) { const u = G.UNITS[id]; counts[u.race] = (counts[u.race] || 0) + 1; if (u.cls) counts[u.cls] = (counts[u.cls] || 0) + 1; } // (some units, like the great dragons, have no class)
  const out = [];
  for (const k in counts) {
    const t = G.TRAITS[k]; if (!t) continue;
    const count = counts[k]; let level = 0; while (level < t.thresholds.length && count >= t.thresholds[level]) level++;
    out.push({ id: k, name: t.name, kind: t.kind, count, thresholds: t.thresholds, level, desc: t.levels[Math.max(0, level - 1)],
      next: level < t.thresholds.length ? t.thresholds[level] : null, icon: t.icon, color: t.color, val: level ? t.vals[level - 1] : 0 });
  }
  return out.sort((a, b) => (b.level > 0) - (a.level > 0) || b.level - a.level || b.count - a.count || a.name.localeCompare(b.name));
};
