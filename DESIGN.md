# WARCAMP (working title) — design notes

A 2D pixel-art roguelike card auto-battler. Its roots are Balatro (cards, shops, satisfying sounds) and TFT (team comps, rarities, merging units).

## Core loop
1. **Free starter pack.** Pick 1 of 4 unit cards.
2. **First skirmish** vs 2 goblins. It can't be lost.
3. **Rewards:** $10 for the territory (fortress $15, boss $20, tame $6), +$1 per **unused team slot** (field a leaner army for more gold: high risk, high reward), plus interest of $1 per $10 held, capped at $5.
4. **Shop** (Balatro layout): a rerollable card row on top, a relic bottom-left ($20), packs bottom-right ($5 creature / $5 magic). A reroll costs $2, then +1 per reroll, and the cost resets every shop.
5. **Next Round:** choose a path on a left-to-right map. The nodes are battles, fortresses, treasure, wild tame battles, elite merchants, and the boss.
   - **Elite merchants** (shop nodes on the path) have 5 slots (3 cards + 2 items), no rerolls and no packs. Rare, epic, legendary and mythic odds are roughly tripled (0/10/42/27/18/3). Items: gemstones, relics, and the Muster Horn (+1 team size).
6. Beat the boss to clear the stage. Team size goes up by 2, then you move to the next biome.

## Cards
- There are only 3 stats: **ATK** (bottom-left), **ARMOR** (middle, 0–90 = % damage reduction), and **HP** (right).
- Scale: a standard unit has about 10 HP and an adult dragon about 500. Dragons have high armor; cyclopes have low armor and huge HP.
- Rarity sets shop odds, pack odds and power: Common 45%, Uncommon 25%, Rare 14%, Epic 9%, Legendary 6%, Mythic 1%.
- Duplicates merge: 2 copies = Tier 2 and 3 copies = Tier 3. Swarms gain bodies (3 → 5 → 7) and every unit gains stats.
- Mythics are unique and can never evolve.
- Hand limits are 10 unit cards and 3 spells (+1 with the Bandolier relic).
- Team size: each card costs team size by strength (a common = 1, the dragon = 6). The cap starts at 6 and gains +3 per stage.

## Combat (implemented)
- Ranged units **kite** backwards at reduced speed while they keep shooting.
- **Wounds** build up on damaged units, and badly hurt units drip blood.
- A **one-shot** (killing blow ≥ 90% of max HP) explodes the unit into physics gibs that stay on the ground.
- **Flyers** (the Sky Archmage hovers all the time; dragons take off for their breath) can't be hit by melee. Grounded units **throw their weapons** (40% hit chance), and every hit builds poise damage.
- When poise damage passes a flyer's threshold (dragons need far more), it is **GROUNDED** and falls.
- Throwers must **run and pick their weapon back up**. Heavy units (troll, cyclops) throw **boulders** that leave craters.
- **Rogues** start invisible, flank wide around the fight, and **backstab** the backline for 3× damage. *Vanish* lets them do it again.
- **Abilities** charge from attacking and taking damage (TFT-style mana). Examples: Fireball, Fire Breath/Inferno (the dragon climbs, sweeps a cone of fire, then lands), Chain Lightning, Earthshaker Stomp (launches small units), Whirlwind, Pounce, War Cry, Shield Wall, Volley.
- **Spells** are cast mid-fight, once each per battle: tap the spell, then tap the field.
- After 60s, **sudden death** kicks in.

## Destructible terrain (implemented)
- Grass is a 4px cell grid with "fuel".
  - Every unit slowly wears paths into it.
  - **Heavy units trample grass into dirt** instantly.
  - **Fire** spreads through grass based on the biome's flammability. It burns units standing in it, and burning units can spread it.
  - Fire leaves scorched ash.
- Trees catch fire, burn down to charred husks, and get knocked over by stomps and meteors.
- Explosions scorch the ground, meteors leave craters, and blood stains the ground permanently.

## Structure
9 stages, numbered 1-1 to 3-3:
- **World 1, overworld:** Whisperwood → Frostfang Tundra → Cinderpeak
- **World 2, underground:** Hollow Caves → Rimeglass Grotto → Magma Veins
- **World 3, Hell:** Avernus Wastes → River Styx → Throne of Ash (final demon lord, placeholder)

## Races in the prototype
- Goblins: Stabbers, Slingers, Sneaks
- Humans: Farmers, Hobbits, Militia Archers, Footmen, Pyromancer, Sky Archmage
- Orcs: Grunts, Berserker, Warchief
- Elves: Scouts, Rangers, Shadowblade
- Dragonkind: Kobolds, Young Drake, Elder Stormscale (legendary), Ashen Wyrm (mythic placeholder)
- Giants: Forest Troll, Cyclops
- Beasts: Dire Wolves

## Traits (TFT-style)
Every unit has a species and a class. A trait counts distinct card types fielded.
- Classes: Tank (armor), Brawler (max HP), Ranger (damage grows with distance), Marksman (attack speed), Assassin (crits; ×4 backstabs at 3), Mage (ability power + starting mana).
- Species: Goblins (attack speed + frenzy), Orcs (bloodrage below 50% HP), Humans (armor, regen at 6), Elves (dodge), Dragonkind (burn on hit, fire resistance), Giants (HP, unstoppable at 2), Beasts (lifesteal).
- Exact thresholds and values live in `G.TRAITS` in data.js.

## Evolution
Each tier upgrade raises stats, changes the unit's look (Tier 2 gear, Tier 3 elite trim), and upgrades its ability (`ability.up` in data.js).
Before buying or taking a duplicate, or using a gem, the game previews current vs next tier side by side.

## Relics (permanent run upgrades)
Haggler's Coin, Four-Leaf Clover, War Chest, War Banner, Whetstone, Bandolier, Trophy Rack, Overstuffed Packs, plus:
War Horn (+25% damage for the first 8s), Ironbark Salve (+6 armor), Field Medic (1.5% HP/s regen), Quartermaster (packs $4), Tamer's Whistle (75% tame chance), Treasure Map (more gold from caches), Guild Charter (elite merchants +1 card), Loaded Dice (rerolls capped at $3).

## Controls
- Mouse wheel or two-finger pinch zooms the battlefield; drag empty ground to pan. The − / + / 1× buttons are in the top-right.
- Details: hover a card/relic/trait with the mouse, or press-and-hold on touch (the detail card stays pinned until your next tap). Tap selects (Buy / Take / Sell appear on the card).
- Bottom-right toggles: fullscreen, music, sound effects.

## Next up / ideas
- Race synergies (TFT traits), e.g. 3 Goblins = +attack speed
- More statuses (poison, ice), more spells and relics, and more events
- Real boss fights for each stage and the demon lord
- Hand-drawn pixel art to replace the procedural sprites; music
- Balance pass on enemy budgets and prices
