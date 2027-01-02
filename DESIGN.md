# ROGUEWAR — design notes

A 2D pixel-art roguelike card auto-battler. Its roots are Balatro (cards, shops, satisfying sounds) and TFT (team comps, rarities, merging units).

## Core loop
1. **Free starter pack.** Pick 1 of 4 unit cards.
2. **First skirmish** vs 2 goblins. It can't be lost.
3. **Rewards:** $5 for the territory (fortress $8, boss $10, a beast den nothing), +$1 per **unused team slot** (field a leaner army for more gold: high risk, high reward), plus interest of $1 per $10 held, capped at $5.
4. **Shop** (Balatro layout): a rerollable card row on top, a relic bottom-left ($20), packs bottom-right ($5 creature / $5 magic). A reroll costs $2, then +1 per reroll, and the cost resets every shop. Each pack has a 22% chance to be a **Jumbo** pack ($7, two extra choices).
5. **Next Round:** choose a path on a left-to-right map. The nodes are battles, fortresses, treasure, wild tame battles, elite merchants, and the boss.
   - **Elite merchants** (shop nodes on the path) have 5 slots (3 cards + 2 items), no rerolls and no packs. Rare, epic, legendary and mythic odds are roughly tripled (0/10/42/27/18/3). Items: gemstones, relics, and the Muster Horn (+1 team size).
6. Beat the boss to clear the stage. Team size goes up by 3, then you move to the next biome.

## Cards
- There are only 3 stats: **ATK** (bottom-left), **ARMOR** (middle, 0–90 = % damage reduction), and **HP** (right).
- Scale: a standard unit has about 10 HP and an adult dragon over 1,000. Dragons have high armor; cyclopes have low armor and huge HP.
- Rarity sets shop odds, pack odds and power: Common 45%, Uncommon 25%, Rare 14.5%, Epic 9%, Legendary 6%, Mythic 0.5%.
- Duplicates merge: 2 copies = Tier 2 and 3 copies = Tier 3. Swarms gain bodies (3 → 5 → 7) and every unit gains stats.
- Mythics are unique and can never evolve.
- Hand limits are 10 unit cards and 2 spells (+1 with the Bandolier relic).
- Balance tweaks live in one place, `js/balance.js`, tuned from round-robin battle sims within each rarity.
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
- After 120s (2 minutes), **sudden death** kicks in.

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
- **World 3, Hell:** River Styx → Avernus Wastes → Throne of Ash (final demon lord, placeholder)

## Species and units (v0.5)
About 107 collectible units across 13 species, each with three tiers that change name, gear and look (e.g. orc T1 bare-chested, T2 studded leather and a better weapon, T3 metal plate and dual weapons).
- **Goblins:** Stabbers, Slingers, Bombers, Sneaks, Hobgoblin Legion, Goblin Shaman (healer), Chieftain, Worg Riders, Goblin Stomper (steam mech, tank), Cannon Walker (steam mech, ranged), **Goblin King** (legendary; his summoned goblins scale each evolve).
- **Orcs:** Grunts, Axe-Throwers, War-Drummers, Berserker, Warchief, Orc Shaman (healer).
- **Humans:** Farmers, Halflings, Militia Archers, Crossbowmen, Torchbearers, Footmen, Hedge Witch, Human Druid (turns into a bear), Cleric (healer), Pyromancer, Warlock, Sky Archmage, War Elephant (epic), **Colossus** (legendary statue), **Phoenix** (legendary; reborn at 75%, then 25%, then dies).
- **Elves:** Scouts, Glade Sentinels, Rangers, Shadowblade, Spellweaver, Elf Druid (turns into a stag), Lifebinder (healer), **Treant** (legendary).
- **Dragonkind:** Kobold Spearmen and Slingers, Dragonfolk, Drake Rider, Wyvern, Hydra (regrows two heads per head lost unless burned/acid), and the five chromatic dragons: **Red** (fire), **White** (frost), **Green** (poison), **Blue** (lightning), **Black** (acid). Each grows Wyrmling (horse-size, about epic strength) → Young (elephant-size) → Adult (huge, a little stronger than a mythic).
- **Beasts:** Giant Rats, Wolves, Boars, Spiders, Dire Wolves, Worgs, Brown Bear, Owlbear, Minotaur, Werewolf (a battered villager who transforms at half HP and heals fully), Vampire (lifesteal), Yeti, Chimera, **Purple Wurm** (mythic; burrows and swallows small units). Ice Wolves appear as enemies in the cold.
- **Giants:** Ogre, Forest Troll (regenerates), Hill Giant, Cyclops (stomps the ground, and throws the rocks and swings the trees he finds on the field), Frost, Fire and Storm Giants.
- **Constructs:** Animated Armor, Clay, Stone, Ice, Steel and Lava Golems, and the four rare Elementals (fire, water, earth, air).
- **Undead:** Zombies and the Plague Bearer (their kills rise as zombies), Skeleton Warriors and Archers, Wraith, Spectre, Skeleton Minotaur, Draugr, **Necromancer** (raises skeletons at T1, skeleton minotaurs at T2, a skeleton dragon at T3).
- **Demons:** Imp (poison), Lemures, Quasits, Hellhounds, Hellhound Rider, Chain Devil (chain AOE), Cerberus, **Balor** (mythic; flies, lightning sword and fire whip).
- **Aberrations:** Gibbering Mouther, Brain Crawler, Watcher → Gazer → **Evil Eye** (eye rays and an anti-magic cone), **Psionic Horror** (mind blast, dominate, extract brain). **Brood Wyrm** (epic: a huge worm that crawls in humps, lies coiled when it stands and spews acid that burns and eats armor).
- **Aberrations:** Gibbering Mouther, Brain Crawler, Watcher → Gazer → **Evil Eye** (eye rays and an anti-magic cone), **Mindspinner** (a fan of threads, takes over the strongest, cuts the strings of the nearly dead). **Brood Wyrm** (epic: a huge worm that humps along, coils to strike and spews acid).
- **Aberrations:** Gibbering Mouther, Brain Crawler, Gibbet Squid → Gallows Squid → **Hanging Judge** (eye rays and a cone that drains mana), **Psionic Horror** (mind blast, dominate, extract brain). **Brood Wyrm** (epic: a huge worm that humps along, coils to strike and spews acid).
- **Angels:** Deva (healer), Planetar (legendary), **Solar** (mythic).
- Mythics are unique, about as strong as a T3 legendary, and cost 9 team size.

## Status effects
Burn (damage over time, the fiercest of all: 1.5 + 2.5% of max health a second and more; spreads fire), Poison (up to 3 doses, ignores armor; moves and attacks 20/25/30% slower), Acid (the mildest burn, and half of the armor is gone meanwhile), Frost (40% slower; 3 stacks freeze), Lightning (a brief stun that chains, at most every 2s on the same one, and half mana for a while). Numbers: G.STATUS_RULES in js/data.js; what each is worth: work/stval.js. Dragons are immune to their own element, and other units use them too (imp poison, fire giant burn, and so on).

## Healers and druids
Clerics, shamans, the Lifebinder and the Deva heal the most wounded allies and cleanse statuses. Fielding any druid adds +25% to tame chance; druids shapeshift into a beast at low HP and recover 50% HP. Tamed beasts join one tier higher.

## Traits (TFT-style)
Every unit has a species and a class. A trait counts distinct card types fielded.
- Classes: Tank (armor), Brawler (max HP), Ranger (damage grows with distance), Marksman (attack speed), Assassin (crits; ×4 backstabs at 3), Mage (ability power + starting mana), Summoner, Shapeshifter, Support.
- Species: Goblins (attack speed + frenzy), Orcs (bloodrage below 50% HP), Humans (armor, regen at 6), Elves (dodge), Dragonkind (burn on hit, fire resistance), Giants (HP, unstoppable at 2), Beasts (lifesteal), Undead (rise once when slain), Demons (hellfire burns), Angels (healing aura), Aberrations (mana drain), Constructs (damage reduction), Mythic (unaligned mythics +20%).
- Exact thresholds and values live in `G.TRAITS` in data.js.

## Evolution
Each tier upgrade raises stats, changes the unit's look (Tier 2 gear, Tier 3 elite trim), and upgrades its ability (`ability.up` in data.js).
Before buying or taking a duplicate, or using a gem, the game previews current vs next tier side by side.

## Relics (permanent run upgrades)
Haggler's Coin (rerolls start at $0), Four-Leaf Clover, War Chest, War Banner, Whetstone, Bandolier, Trophy Rack, Overstuffed Packs, plus:
War Horn (+25% damage for the first 8s), Ironbark Salve (+6 armor), Field Medic (1.5% HP/s regen), Quartermaster (25% off everything in shops), Merchant's Wagon (a third booster pack in every shop), Tamer's Whistle (75% tame chance), Treasure Map (more gold from caches), Guild Charter (elite merchants +1 card), Loaded Dice (rerolls capped at $3).

## Controls
- Mouse wheel or two-finger pinch zooms the battlefield; drag empty ground to pan. The − / + / 1× buttons are in the top-right.
- Details: hover a card/relic/trait with the mouse, or press-and-hold on touch (the detail card stays pinned until your next tap). Tap selects (Buy / Take / Sell appear on the card).
- Bottom-right toggles: fullscreen, music, sound effects.

## Menus and screen
- The game adapts to the device: the screen is 360 logical px tall on wide screens (width grows up to 720 = 2:1; longer phones get slim blurred side margins) and 640 wide on squarer screens (height grows up to 480 on 4:3 tablets). Battlefields are generated at that size, the shop counters, map and menus stretch to use it, and only screens beyond those limits get a thin blurred margin.
- Phones go fullscreen on the first tap in a browser tab (Settings → Auto fullscreen to turn off); the installed app is always fullscreen.
- Title screen: New Run, Continue, Encyclopedia, Settings (and Install app when the browser offers it).
- In a run, the menu plaque (top-right) pauses the game and opens: music and sound-effect volume sliders with mute buttons, fullscreen on/off, the Encyclopedia, and Main Menu (the run is kept; Continue resumes from the last map stop or shop).
- Encyclopedia: every unit, summon/transformation and spell, filterable by species, with Tier I / II / III buttons that update all stats, names and ability text. Tap a card for the full sheet; swipe or use the arrows to browse.
- If the game files can't load (bad connection, blocked network), the loading screen says so and offers Reload instead of hanging.

## Sandbox and combat feel (v0.8)
- Sandbox (main menu): pick any unit or summon from the encyclopedia at any tier, tap the left half of the field for your side or the right half for enemies, drag to move, tap to remove; change biome, reroll the field, toggle a fortress castle; fight at 1-3x speed and reset.
- Orcs: Wyvern Rider (legendary; javelins + wyvern bite/poison, dismounts and fights on foot when the wyvern dies), Boar Riders (uncommon cavalry), Black Orc Ironhide (epic tank with cleave and taunt).
- Physics ropes: whips, chains, censers, lanterns and charms are live verlet ropes that swing, drag and crack (Balor's whip, chain devil, cerberus, plague bearer, wraith, skeleton dragon, Goblin King).
- Deaths by body type: humanoids fall back from the blow, animals slump onto their side, big units topple with a quake, flyers crash, golems crumble, spirits fade, skeletons collapse into bone piles.
- Progressive damage: wounds/cracks appear at 70/45/20% HP, badly hurt units limp and drip, hits cause flinches, knockback and hit-stop on heavy blows.

## Motion and ragdoll deaths (v0.9)
- Living units: a motion layer (js/motion.js) sits on top of the sprite frames: walk frames advance by distance (no foot sliding), strides bob and lean, heavy units stomp, beasts rock, flyers bank and bob with wingbeats, turns squash through instead of flipping, idles breathe. Attacks wind up and strike in 14 styles chosen by weapon and body (slash, flurry, stab, thrust, smash, punch, bite, lunge, gulp, shoot, cannon, throw, cast, surge).
- Deaths (js/ragdoll.js): the unit's own sprite is cut into bands joined by verlet sticks with joint limits (knees, hips, necks, spines, tails); four-legged bodies get their legs as separate limbs that buckle and splay. Muscle tone fades over a fraction of a second, so bodies buckle, topple, get thrown by heavy blows, tumble out of the sky and bounce before settling into a corpse decal. Upright units fall back, lurch forward or crumple at the knees; big beasts rear and crash; skeletons and constructs come apart at the joints. Big overkill still bursts into gibs; spirits and blobs keep their own deaths.
- Joints are found per sprite: the neck is the narrowest row with a wider head above it (the thinnest column before the head on four-legged bodies), the hips are where the legs join. Bands reach only back into the previous band, and small caps of the body's colour fill bent joints, so heads loll at the neck instead of splitting. Corpses keep their colours.
- Eyes: goblins and orcs have a yellow eye pixel with a black pupil in front of it; humans and elves white with a black pupil; the eye sits about a third of the way back from the face.
- Balance (v0.9.2): dragon wyrmlings (T1) have 55% of the adult's armor and 10% less health. At common and uncommon, squads (2+ bodies) have 5% less health and attack and single units 5% more.
- The ATK emblem is an upright silver broadsword with the number on its blade.

## Tactics and attacks (v0.9.4)
- Ranged units hold near the edge of their range and backpedal from melee while still shooting; cornered (or after a few seconds of running) they stand and fight.
- Melee flyers cruise high, out of ground melee reach, and dive in only to strike, then climb back out; thrown and ranged attacks still reach them.
- Big units have alternate attacks: dragons bite, rake with a claw or lash the tail; wyverns sting; giants smash overhead or sweep low; the hydra strikes with all heads or alternating heads; the chimera bites, butts with the goat head or strikes with the serpent tail.
- Wings (v0.9.6): every flyer beats about 2 flaps a second, drifting slower and faster on its own (1.5–2.5), slower for big bodies and labouring while breathing; flight speed and climb surge on each downstroke. Strikes and breath keep the wings beating (open-mouth frames with wings up and down). The phoenix's wings beat together.
- Flyers weave while they fight: back and forth across an arc on their side of the target, mostly left-right, keeping their distance; breathing dragons drift sideways so the flame sweeps.
- Dragon veins and scars are drawn into the torso (clipped to it), so they ride on the body in every frame.

## Dragons, grabs and kiting (v0.9.7)
- Chromatic dragons each have their own look: black — curled ram horns and a skeletal head (bone plates, sunken socket, bared teeth); blue — stocky, with a thick jagged rhino horn on the nose; red — royal and sleek, long neck, horns swept back with up-curled tips; green — a webbed fin from behind the head down the back and tail; white — hornless with a slightly hooked, beak-like snout.
- Dorsal spikes and fins are set on the actual spine (torso top, up the neck) and tail spikes on the tail's own surface, so nothing floats in any pose. Fire giant, lava golem and earth elemental veins ride inside their body parts; undead markings no longer re-randomize every frame.
- Grab: big melee units (giants, ogre, troll, cyclops, yeti, minotaurs, Balor, treant, colossus, dragons, wyverns, chimera, owlbear, werewolf, black orc, elephant, Goblin King) grab much smaller enemies on ~12% of hits (6–10 s cooldown): lift, shake, then spike them into the ground (big overkill: crater, shake, the body blows apart) or throw them (stunned on landing). Dropped if the grabber is stunned, frozen, charmed, knocked down or killed.
- Ranged units moving while they fight (backpedalling, stepping back, weaving) go 40% slower, and shoot 25% slower while backpedalling, so they don't run circles around melee 1v1.
- Overkill pieces fly less far and grip the ground (no sliding).
- Whips are heavy: the hand eases instead of snapping, the rope has drag and a speed limit.
- Slow, heavy melee (single bodies flagged heavy or with speed 22 or less, not mythic) start sturdier: +6% attack, +8% health (+12% at speed 20 or less), so they hold up against kiting archers and diving flyers (v0.9.5).
- Footprints scale with the unit's body (a higher tier's bigger feet leave bigger prints).
- Deaths: every pixel of a body belongs to one part, so bodies stay connected (no stray tail tips); legs come only from the middle of the body. A big overkill blows the body apart at its joints: head, arms, torso and legs fly, tumble and land among the blood.
- Press-and-hold (or click-and-hold) on any unit on the battlefield shows its details, in deploy and during the fight.
- A battle in progress is remembered: leaving mid-fight and continuing restarts that fight, and a beaten boss resumes at the stage-clear screen.

## Wind (v0.9.8)
- Every battle has a wind: a direction, a strength (light in caves) and gusts. Trees, bushes, ferns, snow shrubs and the tall foreground grass sway with it (crowns move, roots stay put); the camp banner and castle pennants stream downwind and flap harder in gusts.
- Leaves (forest), snow (arctic) and ash flakes (volcanic and hellish lands) drift on the wind; embers still rise. Faint wind streaks blow across open maps, more often in a gust.
- Unit details show the team cost as "Team Size N" ("Team Sz N" when that keeps the chips on one row).

## One-piece bodies, dragon heads, shields, owlbear, chase and balance (v0.9.9)
- Deaths keep each body whole. Four-legged beasts have one rigid torso (only the head and tail flop), so a bear no longer opens up in a V. Pieces that only touch their section through a neighbour (wing tips, hands, banners, raised weapons) move with the part they belong to, and a section with no body in it is merged into the trunk. The drawing rebuilds each body at exact rest lengths, fills the wedge a bend opens with the body's own pixels, and snaps soft edges so no seam of ground shows through. Joint corrections are shared by size, so a long torso is never swung about a light head (which flung corpses into the air).
- Dragon heads: green loses its horns (its fin now runs over the skull); black's ram horns curl forward so the tips show, and its skull keeps the skeletal shape in its own scale colours; blue's rear horns become small ear-like fins; white has no horns and an ice-spike crest along the spine; red is unchanged.
- Shields are gripped in the rear hand. Uncommon-and-up shield units (footmen, hobgoblins, draugr T1–T2) raise the shield toward ranged shots and take 75% less from them while not attacking (not in melee reach, mid-swing, casting, stunned or airborne), with sparks, a clank and snapped arrows.
- The owlbear walks on all fours and rears up to attack: an overhead two-paw smash and a raking claw swipe. It dies as a four-legged beast.
- Melee units chasing a retreating archer no longer stop-start every few frames (range hysteresis while the target retreats, and a brief pause keeps the stride), so they don't jitter.
- Balance: druid beast forms are a little weaker than the real animal, and turning heals 35% of the form's health (was 50%; the Shapeshifter bonus adds +10% / +20% for druids). Ranged legendaries carry less health than the melee ones: Necromancer 340 → 250, Solar 1150 → 900.

## The Solar fights both ways (v0.9.10)
- The Solar is a hybrid: while enemies are far it hovers and hurls holy blasts from its open hand (the flaming greatsword trails behind it as it casts); once an enemy gets within reach it draws the greatsword and fights in melee, then goes back to blasting when the fight thins out (with a margin, so it doesn't flicker between the two). Blasts hit for 80% of its attack, sword strikes for 125%.
- Solar Wrath: up close a burning Sunblade cleave; at range a Slaying Ray from the hand (it no longer carries a bow). Unit details list it as "Melee + Ranged".
- Battle code: a hybrid's current mode decides every ranged-only rule (kiting, shot frames, blocking, being treated as a ranged threat), and casting has its own frames on the ground and on the wing.

## Relic info, selling in packs, PC card sizes, tiered spells and summons, beast dens, flyers, odds (v0.9.11)
- Tooltips: relic, pack, gem and trait info now shows on mouse hover too (the hover delay used to restart every frame for anything that isn't a card); pack tooltips no longer crash. Press-and-hold works everywhere as before.
- Packs: tap a card in your hand row while choosing from a pack to sell it (the Sell button sits left of Take), so a full hand can make room for the pick.
- Cards keep the phone's proportions on every screen and are about 10% bigger on PC and tablets; the three stat numbers share one size that always fits, so three-digit stats never run into each other. Rarity halos ride a hovered card's lift and tilt.
- Spells tier up like units (a duplicate evolves it, T1 → T2 → T3: damage and healing ×1 / 1.6 / 2.4, radius and duration grow); cards show tier pips and the tier's headline, and the tip previews the next tier. 20 new spells: Stoneskin, Haste, Ice Shards, Chain Lightning, Poison Cloud, Hex of Weakness, Regrowth, Blizzard, Earthquake, Battle Hymn, Holy Nova, Time Warp, Firestorm, Vortex, Divine Judgment, and a summon at every rarity (Lesser Summoning, Call of the Abyss, Rift Gate, Pact of the Pit, Outer Dark Gate): a summoning circle inscribes itself on the ground and a random creature of the spell's rarity (demons and aberrations first) steps out for the battle.
- Beast dens: the beast is always rare in stage 1, epic in stage 2 and legendary in stage 3; it fights as a pack alpha (boss bonus, a tier above the card you tame) with lesser beasts of its kind. Dens show a rarity-coloured "Rare Beast" label and the card on hover / hold; dragons, wyverns, hydras, cerberus, minotaurs and the phoenix can now be tamed.
- Flyers: a melee flyer lingers low for a moment after each dive, a unit being dived on braces instead of throwing, and tall brutes reach a little higher, so ground melee can hit back (a Cyclops now takes about three quarters of a Wyvern Rider's health before falling, instead of a third).
- Rarity odds: 45% common, 25% uncommon, 18.5% rare, 7% epic, 4% legendary, 0.5% mythic (the Four-Leaf Clover shifts them to 30 / 27 / 24 / 11 / 6.5 / 1.5).
- The Worg's name is singular.

## Spins and turns, battle stats, HUD icons, dens by tier, clipping, shop and pack layout (v0.9.12)
- Spins and turns: the orc berserker's whirlwind (and the chain devil's chain whirl, the draugr's grave cleave) is a real spin with the weapon sweeping a pixel trail round the body; ordinary turns are a quick eased turn (never a flat card flip), with a facing dead-zone so units don't twitch.
- Battle HUD: every buff, debuff and status shows as a small icon above the unit's head (sword for attack up, shield for armor up, flame, poison, snowflake, ice, stun...); health and mana bars are thicker and outlined, sit lower on tall creatures and always stay on screen; a bold TEAM n / max counter turns gold when full and flashes red when a unit won't fit. War Drums now only buffs allies inside its circle.
- Battle stats: an arrow tab on the right of the battlefield slides out a stats panel (Damage / Healing / Tanked, yours or the enemy's, live during the fight and on the results screen). Damage is health actually removed, healing is health actually restored, tanked is raw damage before armor, resists and shield blocks; spells and summons get their own rows.
- Controls: the Auto button is gone; the speed button cycles ½× / 1× / 2× / 3×, and a Pause button freezes the fight (unit info, the stats panel and the menu still work).
- Beast dens: the beast is tier 1 at X-1 and tier 2 from X-2 (rare in stage 1, epic in 2, legendary in 3) and the card you tame matches it; dens stay hard through a stronger pack leader and more escorts.
- Frozen units are frail (they take 1.5× damage) and frozen flyers fall out of the sky until they thaw. Trolls heal half as much while burning or acid-burnt.
- Clipping pass: giants carry their weapons up and in front (forest troll, ogre, storm giant...), no weapon sinks into the ground on any chop, and a dozen smaller fixes; the Goblin King has one eye; the Ogre Brute has visible eyes and new headgear.
- Shop and packs: tap a booster pack and a green Buy appears under it, like the cards; a Map button gives a read-only peek at the stage map for planning. In packs, Take sits under the chosen card and Skip is centred below. The starter pack is a normal random pack. Rarity halos follow a hovered card.
- Cards: the MYTHIC label always fits beside a slightly smaller team-size dot. The stage-clear screen no longer flashes the stage after next. Worg Rider is singular.

## v0.9.13

**Battle**
- Menu button moved to the top left on every screen. In battle a Stats button sits top right (it reads "Hide" while the panel is open); the pull-out arrow and the result-box Stats button are gone.
- "View battlefield" on the result screen: the dim fades so you can look over the field; survivors idle in place, and hovering (or holding) one shows its card with live HP. "Back to results" returns. Survivors no longer wither after the fight ends.
- Hover (or hold) a status or buff icon above a unit to read what it does and how long is left (G.statusInfo, B.iconHits).
- Shielded units sit in a see-through, slightly blue force-field bubble (G.forceField) instead of the old oval.
- Steam-walker smokestacks puff live smoke that rises, swells and rolls away with the wind.
- Flags flap at a steady pace: their phase is the integral of the flap rate (time × a time-varying rate sped up without end in long sessions).
- Dismounted Wyvern Rider / Unhorsed Warlord is a hybrid like the Solar: thrown hand axes at range, its axe up close.

**Ragdolls**
- Bipeds fall in three parts (legs | torso | head) with joint limits around their own standing pose. Things carried at the side (an axe head, a banner, a raised hammer, a dangling hand) go with the torso, so a hip or neck bend never slices them.
- Quadruped legs carry a few hidden rows of belly above the cut, so no seam opens where a leg meets the body. Tailless beasts (bears, boars) keep a stiff rump joint, so the haunches no longer fold up like a tail.

**Map and shop**
- Travel map: wood plaques for the stage, money and team; a clear "Pick a glowing node" prompt; the Warband button in a footer panel away from the nodes; glowing reachable nodes; labels on wooden tags.
- The shop is Snik the goblin's travelling stall: a biome backdrop, a swaying striped awning, lanterns, a shelf for cards and a table for the relic and packs, with one uniform card/pack size. Snik reacts to buys, sells, rerolls, empty pockets and full slots with heckling lines (G.onSell hook). The elite stall gets a purple-and-gold look and a monocle.
- Unit tooltips: hover a species or class chip (or hold the card, then tap the chip on mobile) to see the team bonuses.

**Art**
- Dragons: a big detail pass (shaded scales, rib creases, banded belly plates, ribbed and torn wings, muscled legs with clawed toes, glowing elemental veins at T2–3, reference palettes, palette-snapped shading).
- Wyverns and the Wyvern Rider's mount have cobra heads: a ribbed hood that flares on the bite, a sleek snout, slit eyes and fangs; the rear horn is gone.
- Purple wurm: slim and segmented, it rises from a burrow hole, strikes down to bite, tunnels underground (untargetable) leaving a raised ridge, then bursts up. Burrower stuck-underground fixes.
- Bears (brown and druid form): jointed legs with shoulder and haunch masses, elbows, knees and hocks.
- War elephant ears show their grey outer side and lie over the carpet; the spider has a readable face (eyes and fangs); the goblin shaman wears a two-eyed bone mask; kobold spears get a flint head; the ent is leaner.
- The campfire emblem's stone ring is round again, with ash and glowing coals under the logs and the stones in front of the bed; app icons redrawn.
- Team-size numbers are centred on the digits' ink in the blue circle.

**Other**
- Encyclopedia: tap a unit's card art to see it animated on a patch of battlefield, with tier buttons.
- Sandbox: right-click a card on the recent list (or a placed unit, or the chosen card) to remove it; "Choose unit" is the only pick button.
- Mystery events, mimics and ambushes (from the events work), the club battle icon, the mythic star, Loaded Dice at $5, drag-to-sort the hand, and a battle speed that sticks between fights.
- The name is just "Warcamp" now (title, page, manifest).

## v0.9.14

**New**
- Sea voyages between levels: sail on, fish (treasure, stinky boots, gems, or hook a Dragon Turtle: legendary, tier = the world number), fight a pirate raid on the deck, or hold off a kraken's tentacles until the merfolk surrender. Loot screens; saving mid-voyage resumes it. Kraken tentacles sink away when killed (a `'vanish'` death).
- Elf sky riders: Hawk Riders (uncommon pair of kiting archers), Eagle Knight (rare diving lancer), and the Roc Rider (a legendary since v0.9.264, a high elf with twin shortswords on a roc; he fights on when it falls): Sky Snatch carries a smaller enemy up, helpless, and drops it for fall damage.
- Units go back to the spots they held when FIGHT! was last pressed (sold cards skipped, evolved cards keep their spot, team-size cap respected; fractions of the deploy zone, so other fields fit).
- Corpses treat the palisade and the castle wall as solid: they slide down the face and anything landing on top is shed back onto the field.

**Art**
- The Solar reworked from the reference: auburn hair, white tunic and robe, blue-grey sash, gilded pauldron, four feathered wings (upper pair raised in a V), flaming longsword, holy-blast hand.
- Wraith and Spectre: no weapons; clawed ghost hands; a soul-sucking lunge that tears pale wisps out of the target into the attacker. The Wraith is now an Epic (115 HP, 12 ATK).
- Base stakes angle up and out toward the enemy from dirt mounds at the foot of the fence; red mushrooms are symmetric.

**UI**
- Encyclopedia preview: unit shown on its own biome patch, big units fit, particles move, a gold "Tap the art" hint.
- Warband: hover (or hold) a card or relic for its details (popups can now carry tooltips).
- The View battlefield button sits above the continue button.
- Shield bubbles are centred on the body (the frame's solid-pixel centre), not the frame canvas.
- Card outlines (selected white border, rarity halo) are drawn beneath the frame's gems and crest.
- Tier diamonds are a touch smaller, squeezed together and set in from the border.
- The map's top-right plaque reads "Team size N".

## v0.9.14.1 (hotfix)
- A won battle could end the run: if your last unit was charmed when the last enemy fell, it counted for the enemy, and if both armies were wiped out in the same moment the enemy was given the win. A side now loses only when all of its own units are down (a charmed unit still belongs to its side, and the charm breaks when the fight ends), and a mutual wipe-out counts as your win.

## v0.9.14.2 (hotfix)
- Enemy armies could pile up huge buffs out of nowhere. Three causes, all fixed:
  - The Support class trait's aura was added once per nearby Support unit and re-applied every half second, so it stacked. Now each unit takes only the single strongest Support aura near it. It shows as its own small banner icon (hover it to read it), and it no longer draws the shield force-field bubble.
  - Goblin Frenzy (on a goblin's death) stacked +50% attack speed per death. It now refreshes instead.
  - The same ability cast again, by the same unit or another of its kind, stacked its buff (three tier-3 shieldwalls reached the 90 armor cap). The same ability's buff now refreshes, keeping the stronger value and the longer time; different abilities, spells and auras still add up.

## v0.9.15

**New units**
- Spider Queen (legendary beast, hybrid): spits webs that slow and drag flyers down, bites with venom up close, keeps laying spiderlings that run for the backline; Brood Burst (T3 adds a web net). Tiers: Spider Queen, Brood Empress, Eternal Weaver.
- Lightwarden (rare flying angel healer): heals the most wounded ally with lantern light first, fires holy blasts only when no one is hurt; Sanctuary heals everyone nearby (T2 armor blessing, T3 cleanse).
- Goblin machines: Gyrocopter (epic), War-Blimp (legendary), Siege Mech (mythic hybrid); bombers are now suicide bombers; the Goblin King's summons grow by tier.
- Demons: Horned Devil (epic), Glabrezu (rare), Pit Fiend (legendary), Dretches (uncommon pairs), Gorehowler (ape demon), Stormhoof (centaur lightning hybrid).
- Undead: a new uncommon Necromancer (the old one is now King of the Undead), Death Knight (epic hybrid), Lich (mythic); vampires count as Undead.
- Beasts: Giant Crocodile (rare), Giant Ape (epic), Giant Scorpion (rare).
- Casters: Tempest Mages (rare, tornados), Arch Mage (legendary); the air elemental can become a cyclone.
- Aberrations renamed to original names (Watcher, Gazer, Evil Eye, Psionic Horror (since then: Mindspinner), Brain Crawler, Gibbering Mouther, Brood Wyrm).
- Orcus, final boss of 3-3: after the victory screen his hand tears it down and he rises for a last phase; beat him again for a true victory.

**Combat**
- Riders dismount and fight on foot when their mount dies (worg, boar, drake, hellhound, hawk, eagle riders; the war elephant's crew jump clear).
- Big units sweep, slam or throw down when swarmed; area abilities hit wider.
- Big creatures lift rocks, logs, spikes and trees to throw at flyers and archers; fist fighters strip trees into clubs (+50% damage, splinters after 12 hits). Maps get more varied trees, boulders, logs and spikes.
- Melee throws have a windup and release; the thrown weapon tumbles in flight and the hand stays empty until it lands.
- Unified statuses (fire, acid, poison, shock); charmed enemies don't count for a win; thrown units hurt their friends where they land; grounded flyers take off again; fear doesn't work on units 2+ rarities above; lightning starts fires.
- Immunities fade after 25 s so immune armies can't stalemate; full immunity shows a grey IMMUNE instead of a number.
- The purple wurm bites, dives headfirst, snakes between holes and swallows small prey.
- Balance pass across rare, epic, legendary and mythic (big units, dragons, Phoenix, wurm and more).

**Sea**
- The ship has a raised forecastle and pointed bow on the left and a stern on the right; sails hang in front of the masts; the pirate ship has a real deck with its crew on it.
- Voyages only happen between stages of a world, never between worlds.

**UI and art**
- Spells can be dragged onto the battlefield to cast; the hand sorts itself by rarity, then species.
- Carved card frames: wood, stone, copper, silver, gold and platinum by rarity, runes on spells, carved item and relic tiles.
- Health bars get copper, silver and gold crested frames by tier, red for mythics, and a skull on boss bars; shield bubbles stay centred on the body.
- Run-end MVP, Hall of Fame and win/loss flavor text; flavor lines on card details; the encyclopedia lists spells and items.
- Bars sit above heads, footprints under feet, the paused notice moved, live stats on hover, whips crack forward, hydra and Cerberus art fixes.

## v0.9.15.1 (hotfix)
- Snik the merchant is painted at true pixel size and scaled up crisply, so no hairline seams cut across him at in-between screen scales (tablets, high-DPI phones, 1366-wide laptops).
- His head now sits down on his collar instead of floating on a stalk of neck above the neckerchief.

## v0.9.15.2
- Card gems are smaller diamond-cut lozenges in diamond-shaped bezels (claws at the points) instead of big round brilliants; the legendary crown and mythic rays shrink to match.
- The free starter pack never holds a legendary or a mythic (normal pack odds with those two removed).

## v0.9.15.3
- The hand is split again: units on the left, spells on the right. Drag a card along the strip to move it (units among units, spells among spells); the order is yours and is saved. A new card drops in where the rarity-then-species sort would put it, without reshuffling the rest.

## v0.9.15.4
- Your cards lie in a collection box: a walnut rim with brass corner caps round a bed of red velvet (soft nap and crushed patches, a shadow under the lip), and each card casts a small shadow into it.

## v0.9.15.5
- Press-and-hold details come up faster: 230 ms instead of 380 (and a held mouse click no longer waits for the hover delay on top, so it went from about 0.6 s to about 0.25 s). A small gold ring fills round the pointer while the hold charges.

## v0.9.15.6
- Owlbear rebuilt on the brown bear's jointed legs (shoulder, elbow, wrist; haunch, knee, hock), about 11% bigger than the bear, feathered forequarters fading into fur, bone talons, and a closed hooked beak in every frame.
- Beasts trimmed to 13 for the player: Giant Rats, Wild Boars, Dire Wolves and Worg are enemy-only now (still in enemy armies and den escorts; never in packs, shops, events or summons). Ice Wolves were already enemy-only.

## v0.9.16

**Odds and economy**
- Rarity odds 50 / 28 / 15 / 5 / 1.75 / 0.25 for every pack and shop. Elite merchants triple the chance of epic, legendary and mythic, the Four-Leaf Clover doubles it, and they stack (6x). Elite merchants sell no commons.
- Elite merchants from world 2 on stock an Elite Creature pack ($18) and an Elite Magic pack ($15): purple, always jumbo, rare or better only, epic and up at the tripled odds.
- Prismatic gem: evolves a unit of any rarity (elite merchants $38, treasure caches, stage bosses).
- Run rebalanced for the new odds: slower enemy army growth, rarer tier 3 enemies, later-tiering leaders, beast dens retuned stage by stage, per-beast den factors, den alphas take 40% healing.
- Relics half price in 1-1. Merchants are never back-to-back on the map. The starter pack has no legendary or mythic.

**Combat**
- Armor has diminishing returns above 50 (one curve, never reaching 90%); unit details show the real block percentage.
- The largest units are drawn 10-23% smaller (re-rendered, not scaled), with footprints to match; their weight for knockback, grabs and sweeps is unchanged.
- Choose the battle speed before the fight; trait chips in fights are compact.
- A mutual wipe is a loss, with its own line ("you can't really take territory without any troops").
- Health bar frames are one pixel; no crown over bosses (the skull on the bar marks them).
- Grey IMMUNE text when a hit is fully resisted.

**World**
- Ship voyages happen at every world crossing and nowhere else; the crossing into the final world sails on soul ectoplasm, and some Styx ponds are ectoplasm too.
- Kraken arms in proportion to the kraken, tapering, climbing over the rails instead of through them.
- Gentler unit-taking events (the bridge holds 60%; both events take only your weakest unit). The trickster plays one game per visit.
- You can never sell or lose your last unit that fits your team size (no softlock with an early mythic).

**UI and art**
- Gem art per rarity, with no stem; a carved collection box with brass corners on all four sides.
- Continue and New Run are separate, and New Run asks before deleting a run in progress.
- Tapping empty space in a shop puts the selection down; on the pack screen Sell sits above the selected card.
- NPC voices (synthesized babble per character); Snik smokes a pipe; Orcus's hand matches his skin.
- UI overlap fixes: Sell and Skip on the pack screen, toasts on a dark pill, the fallen-unit skull on the battle bar.

## v0.9.16.1 — patch

- **MVPs per world:** a winning run's Hall of Fame names one MVP for each world. Early favourites still get their moment after the late-game carries take over the stat board. The same unit can win more than once.
- **Trait sub-tips fixed:** hovering a team trait from a unit tooltip keeps the tooltip and opens the trait beside it. On mobile, tapping a chip toggles it.
- **Snik's hands** now have knuckles, fingers with nails, a thumb and a ring.
- **Velvet box:** walnut boards now run down the sides and along the bottom, under the brass corners.
- **Pack screen:** Skip is no longer cut off by the velvet rim.
- **Battle:** the team-size count now fits inside the TEAM box.
- **Demons:** Glabrezu's rear arm is bent and swings with the walk; the Lemure has been redrawn.

## v0.9.16.2 — patch

- **Saves:** a run is now saved from the moment the starter card is taken. Quitting to the menu during the opening battle keeps the run, and Continue replays that battle. The last good save is also kept in memory: if the browser blocks or loses storage, Main Menu → Continue still works for the visit, and the player is told once that the run won't survive closing the page. A reference loop in the run state can no longer make every save fail without a word.
- **Booster packs:** tapping the chosen card again, or tapping empty space, puts it back down.
- **Snik's wagon:** the spare wheel is now pixel art.

## v0.9.17 — the big one

**Battles and the world**
- **Themed armies:** each of the 9 lands has a home roster, and about 85–90% of the enemies you meet come from it. Hard rules apply: no angels in hell, the Styx or the throne room, and no demons before the magma lands.
- **Boss waves:** every stage from 1-1 to 3-2 has 3 fixed, named, themed boss waves (e.g. "The Night Court"). The run's seed picks one, so a reload never rerolls it, and each wave is benched to sit evenly within its stage.
- **Three final bosses:**
  - Orcus, now with a skull-topped staff and booted legs instead of goat legs.
  - Vharzul the Cinder Tyrant: an obsidian claw punches through the win screen.
  - Vexhara the Chain Queen: a chained claw drags the win screen into a fire pit, "KNEEL."
  - Each has its own second form, and the final fight is all demons.
- **Enemy scenery:**
  - Normal battles get a mirrored enemy camp, dressed for the enemy race.
  - Tame battles get a cliff-face den dressed for the biome.
  - Boss battles get an ominous castle unique to each boss wave and final boss.
- **Treasure on the road:**
  - A single "Treasure" node on the map. About 1 in 5 turns out to be a full trove when you get there.
  - Mystery "?" stops can also turn out to be treasure.
  - Mimic trap rates were halved: troves 1 in 5, lone chests 3 in 20, and the fake supply cache event weight 9 → 4.5.
- **Mimics** have no legs and hop: crouch, leap with the lid flapping, then a dusty landing.
- **Fortress strongbox:** a small chest after every fortress win, holding gold, a gem or a recruit.

**Combat**
- **Dragons** fly strafing passes, always facing their direction of travel, and breathe a cone of fire ahead and down. The breath never fires backwards.
- **Tail sweeps** are a coil-and-whip instead of a flat spin. The crocodile's death roll rolls along its long axis.
- **The phoenix** bursts into embers, sinks into an ash heap and reforms as a flame bird.
- **Throwing:**
  - Sharp weapons stick in the target for 1.5× damage and are lost.
  - Blunt weapons bounce off and can be picked up again.
  - Misses fly on past the target, and the thrower fetches them.
  - Big units go for map boulders first, take short detours to them, and can uproot a tree, strip it and swing or throw it.
- **Hybrids** close to melee when it pays.
- **The Lich's Death Ray** hits a single enemy. Blizzard is its area spell.
- **Materials:** every unit has a body material, which sets its hits, ground stains, overkill pieces and progressive wear at 70/45/20% HP:
  - wood sap and leaves;
  - metal sparks and oil, with a juddering sprite near death;
  - stone grit;
  - bone dust;
  - spirit fade;
  - infernal ichor and embers;
  - green ichor;
  - mimic splinters and coins;
  - ice meltwater.
- **Death physics:** a new anatomical ragdoll with 10 jointed parts (neck, shoulder, elbow, hip, knee) and joint limits.
  - Quadrupeds and dragons get neck bands and two-part legs.
  - The purple wurm stays rooted in its hole and goes limp.
  - Overkill splits bodies at the joints.
  - The bosses and big units have exact joints.
  - At most 24 bodies are simulated at once.
- **Sprites:** wings and long poses are no longer clipped at the sprite edge.
- **Craters and burrows** are round pits on the ground plane, not 4px blocks.
- **Enemies stay put during deploy:** each squad now spawns from its own random stream.
- **Skulls:** only the stage boss has the full skull. Fortress commanders and den alphas get a small miniboss skull.

**Economy units** (they fight weaker, but pay). Payouts only count if the unit survives, and each fight's total is capped by world.
- Goblin Pickpockets
- Camp Paymaster
- Orc Bounty Taker
- Goblin Moneylender
- Coin Baron
- Coinheart Golem

**Balance** (one owner, every rule in one notes file)
- **Legendaries:** the Goblin King (380) is the standard and tanky ones sit around 400. HP goes ranged < hybrid < melee. Tier-ups are now about ×1.5–1.8 and ×2.1–2.85; the old ×4–5 jumps are gone.
- **Dragons:** equal across colours, with HP back-loaded by tier. Wyrmlings are the weakest T1 legendaries; T3 adults are the strongest, but only modestly.
- **Mythics** sit at about T3 legendary level. The Lich is smaller, and the Blimp's armor is halved.
- **Cross-rarity:** a T3 of one rarity beats a T1 of the next 89–98% of the time.
- **Run bands** hold at 82 / 75 / 66, and the final bosses are back on target.

**Interface**
- **Card frames:** carved, shaped frames with long sweeping motifs. Highlights now sit behind the border, and no text crosses a frame.
- **Booster packs:** they now open with a blade slice. Cards in the pack can be deselected.
- **PC card details:** a right-click opens a card's details. Small icons still show quick hover hints, and a one-time hint explains the right-click.
- **Map labels** never cover another node.
- **Inventory:** UNITS n/10 and SPELLS n/max plates, and cards fan out and overlap instead of shrinking.
- **Sandbox:** live unit details during the fight, ½× speed, and Pause.
- **Encyclopedia previews:** the walk now matches the battle gait.

## v0.9.17.1 — patch

- **Chest screens:** the treasure chest, treasure trove, mimic hoard, supply cache and fortress strongbox screens now stand in the land you're travelling through. That biome's open country is drawn behind them and dimmed. Their buttons are spaced well apart: Take sits clearly under the chosen card, Leave/Onward lower down, or in the top corner when the hand strip is up.
- **Naming:** "Lone Chest" is now "Treasure Chest". The trove stays "Treasure Trove".

## v0.9.18

**Combat and balance**
- **Spectre:** it now swoops into blade reach to drain, then drifts back up, so melee can punish it; ground melee waits underneath. Its old 0.65 T1 stat cut is gone, since the swoop does that job.
- **Frost:** a unit that has just thawed can't be re-frozen for 2s, which ends perma-freeze chains (the Draugr was a hidden outlier).
- **Big lifters** no longer stand idle after an aborted rock run.
- **Balance pass 2:** 85 units retuned from within-rarity round robins.
  - Spread now stays inside roughly 25–75% at every rarity and tier. Before it ran from 1–94%.
  - A T3 beats the next rarity's T1 95–99% of the time. Mythic T1 vs legendary T3 is 51%.
- **Plague Bearer:** its club hits are now physical, so it no longer whiffs on poison-immune foes.
- **Purple Wurm:** its bite applies acid. It is now about 53% vs T3 legendaries.
- **Air Elemental:** it dives to strike like other melee flyers, and its Cyclone lift was retuned.
- **Stormhoof:** raised to rare stats.
- **Lightwarden and Warchief T3:** fixed.
- **World 2:** regular armies are about 8% smaller, and the stage-5 boss waves were evened out.
- **Run bands:** 83 / 73 / 68.

**World**
- **Critters:** each land has its own small animals (bunnies, ducks, bats, owls, fire beetles, wisps and more). They wander and fly across and flee from fights. Any stray hit kills one, with a little puff and a squeak. They have no effect on battle outcomes.
- **Final-boss hands:** each one has a full arm running off the screen edge: Orcus's veined green arm, Vharzul's obsidian forge-plated arm, Vexhara's chained arm. Vharzul now roars "INTO THE FORGE."
- **Event art:** eight random events were redrawn:
  - a muscular arm-wrestling dwarf, with strain, win and lose poses;
  - the healer;
  - the deserter;
  - the gem trader;
  - the bridge ferryman;
  - the plague village with its plague doctor;
  - the weeping shrine statue;
  - the fountain maiden.

## v0.9.18.1 — patch

- **The Rustling Bush** (a '?' event, 1-1 only, at most once per run): tap the bush to part the leaves.
  - Usually there's something tangled in it: gold, a gem, sometimes a relic, or a sleeping recruit.
  - Rarely (12%) it's two goblins "having fun" behind a chunky mosaic censor. They spot you ("!!") and you fight the opening battle's two goblins, minus their clothes, with mosaic censors painted into every frame.
- **Team size panel:** one brass-rimmed panel holds TEAM, the used / max count, bevelled slot pips, and the unused-slot payout, which used to hang outside the box.
- **Shop shelf:** a pack, relic or item you unselect now settles straight back to its resting spot. A chosen one sits higher than a hovered one, and phones no longer leave a stuck hover lift.
- **Depth:** trees, bushes and rocks now hide what stands behind them. Bunnies at the bottom edge and units no longer draw over the bottom tree line. Flyers still pass over the treetops.

## v0.9.18.2 — patch

- **Tree clubs held like clubs:**
  - **Grip:** the near fist closes over the trunk's thin end. The biggest giants add their far hand during the swing.
  - **Carry:** shouldered and bobbing on the walk; the giant ape drags it behind it.
  - **Swing:** it winds up overhead and arcs down in front, landing on the target exactly when the hit does, then recovers to the shoulder. The sweep is flat at the waist.
  - **Throws** use the same grip.
  - **Hands:** the elementals, the giant ape and the skeleton minotaur got hand points. The black orc's grip was about 50px off and is fixed.
  - **Rock throws:** a club stays slung on the back while its holder throws a rock.
- **Minotaur:** after throwing its axe, it now fights empty-handed, as the throw rules intend.

## v0.9.18.3

- Shop price tags: the pin hangs just under the card's frame (its bottom tab and gem), with a pixel of air, never on the frame. `G.frameBelow(w)` in cards.js gives how far the lowest frame hangs below a card of that width.

## v0.9.18.4

- Ambushes come out of the land itself: each hidden ambusher picks a real tree, bush, rock or spire near where it would have sprung (top / bottom treelines ahead of your line, or the far side; big trees hide up to 3, small cover 1-2). The real sprite shakes until its last ambusher is out (trees and plants thrash, stiff things jolt), sheds bits in its own sampled colours (`T.fleckColors`, `FX.fleck`), and each unit starts just behind it and leaps out. No fake bushes are drawn. With no cover nearby they charge in from past the field edge. `T.cover()` in terrain.js lists the cover.

## v0.9.18.5

- Booster packs: after the slice, the cut strip pops off the top like a bottle cap (a little kick, a spin, a swell), sailing up and away to the right and fading, never back over the pack (`o.pop`, linear time, in `G.drawPack`), with a cork-pop sound (`packPop`).
- 'Choose 1 card' and the pack title sit clear of the cards' highest reach (resting top, bob, hover lift and swell, the frame's crest); a card rises 5 px under the mouse here (was 9).
- Map icons: the beast-den paw is redrawn pixel by pixel with every toe its own bean (they no longer run together), and the battle club loses the nail at its top right; its head swells round toward the end with a knot on one side.

## v0.9.18.6

- Lava pools are one even molten colour inside their crust rim: no dark crust islands, deep patches or bright streaks baked into them (the bubbles, sparks and shimmer still move over the surface).

## v0.9.18.7

- Spell cards keep one short headline (`def.card` in spells.js when the full stat line would crowd the card): Battle Hymn shows +25% ATK (was three lines), Chain Lightning and Firestorm show their per-hit damage, Holy Nova shows NOVA 30, summons just SUMMON. The tooltip / description still gives the full stat line (`lbl`) and the whole effect (`txt`).

## v0.9.18.8

- Beast dens (tame battles): the field's right edge is one continuous natural cliff (square-on like the fortress wall, its edge near W-52, `T.wallX` from the scenery so units stay left of it), its face broken into lit and shaded angular slabs, wavy pinching bedding, ledges with rain streaks, deep crooked fissures and a rough rim. A buttress swells out at its foot with an irregular cave hole falling away into black (eyes blink inside, claw marks, bones, a trodden path out). Dressed per land: moss and vines, snow and icicles, frost crystals, ash, damp moss and crystals, glowing lava seams, bones, slime and reeds. No masonry arch.

## v0.9.18.9

- Boss castles (all 22 looks) rebuilt as one coherent structure in the fortress layout: the front wall 52 px in from the right edge with a yard behind it (paving / rock / earth in the look's colours, snow or lava where it fits), a unique keep rising behind the gatehouse, small buildings peeking over the wall (houses, huts, orc tents, tombs, spikes, spires), a worn path out of the gate, towers and gate grounded with shadows and rubble. Each wall run between towers is one continuous piece with one outline (no more ladder of slices). New gates: Troll Bridge (a mossy stone arch over black water, eyes in the dark) and Sunken (a drowned temple arch over a black pool). The stone is cached per look and screen size; only lights, flags, smoke, wisps and braziers draw per frame (0.07-0.33 ms, was 0.5-1.2). The castle bounds the field like the fortress wall (`wallX`).

## v0.9.18.10

- Goblin Gyrocopter: about 76% of its old size (`G.ART_SHRINK.goblin_copter`, so its hitbox and footprint shrink with it; flying height and every stat unchanged) and visibly hobbled together: a barrel hull with a new board, a nailed tin patch and a stuffed rag, a roped-on fuel keg, a bent two-piece tail roped at the joint (rag fin / tin sheet / skull flag by tier), a one-bladed tail prop with a snapped stub and a swinging bucket, bent stick-and-strut skids, an open engine with a kinked exhaust, a splinted mast and mismatched sagging rotor blades on a rope-bound hub. It shudders a pixel and its rotor turns in uneven jerks; now and then the engine coughs a fat black puff (`f.sputter` frames, fx.js smokestack).

## v0.9.18.11

- Launch is smoother: the title battle was being rebuilt 6 times in the first second (pageshow and focus each re-measure the screen 3 times); a re-measure that finds the very same screen now changes nothing (core.js `resize`; real resizes, rotations, browser bars, fullscreen and DPR changes still refit once). Icons are made on first use (`G.lazy`) and the rest are pre-warmed a few at a time in idle moments from 2.5 s after boot (`G.prewarmIcons`); the title logo's rope/iron bands only touch their own box; `Art.finish` runs leaner (bit-identical output). Pixels unchanged everywhere.

## v0.9.18.12

- Encyclopedia opens without freezing (about 50-300 ms to its first frame, was 0.7-1.3 s; 0.4-0.8 s at a 4x phone throttle, was 3.4-8 s): a card shows one picture, so it now builds only that frame (`G.Art.portrait(key, tier)`: the set's walk[0] if built, else just that one frame, cached; `makeGen` pulled out of `sprite()`), which also speeds up the first shop, pack and hand. In the codex, never-drawn cards get a 10 ms budget per frame and fill in in reading order; the backdrop texture fades in on the second frame of the first visit; tapping a unit shows its preview panel at once and builds the little battle the frame after. Pixels unchanged (all 528 sprite sets checked frame by frame).

## v0.9.18.13

- Pack opening: the cut strip now flies as a real body, gently: a light upward kick and a push to the right, gravity, air drag and a tumble that slows, so it arcs up a little, turns over and drops away past the pack's right side over about a second, fading as it falls. Its flight carries on into the card reveal, drawn where the pack stood (`G.drawPack` `stripOnly`, `G.PACK_POP_T`), so it no longer vanishes mid-air when the pack sinks.
- Unit info lists special rules under the tags (`G.unitRules`): infection (enemies it kills rise as zombies on your side, 40% health and half attack, and infect in turn; undead, constructs and angels can't be raised: Plague Bearer, Shambling Zombies), on-hit effects (e.g. 50% of its hits poison for 3s), and `passiveDesc` (Plague Bearer's death burst). Shows in tooltips, the shop detail and the encyclopedia.
- Selling your last unit that fits the team is allowed at a merchant who stocks a fitting unit you could buy (now, or with the sale's money: `RN.shopRescue`); the shop then holds you (no leaving, rerolling, packs, relics or other wares: ShopScene `keepOne`) until you buy one. Elsewhere the old guard stands.
- Map / relic icons: the battle club gets a third iron stud on its upper-left; the Tamer's Whistle's cord hangs from the round end instead of the mouthpiece.

## v0.9.18.14

- Ragdoll heads come off clean: four-legged bodies are cut into rump / torso / head column bands, and the head band used to take every column in front of the neck cut, so wherever the chest runs straight down under the head the head piece carried it (a big chunk under the skull, flying off with the head when blown apart; worst on the owlbear). Now (ragdoll.js `plan()`) any part of the head band below the chin that joins the torso and doesn't reach forward past the face goes to the torso (trunks, extra heads, tusks and jaws stay), a big piece above the crown that joins the body behind the face goes to the torso (a chimera's wing edge; horns, ears and manes stay), and the neck pivot sits mid-seam. Riders record the mount's own head (`f.mount`: worg, boar and hound riders; the hound rider also gets a neck cut behind the hound's head). 26 quadrupeds cleaned up (bears, dragons, wolves and hounds, owlbear, chimera, stormhoof, stags, rocs, riders...); no head piece got bigger.

## v0.9.19

- Assassins are real assassins. Every Assassin-class unit goes for the enemy back rank first (ranged, farthest back), swings wide round the fight and circles in past its target's shoulder; it won't swing until it is behind the target (or the target has its back to the field edge), and that first hit is a BACKSTAB, ×3 (×4 with 3 assassins). Rogues (Goblin Sneaks, Elf Shadowblade, Quasits, Goblin Pickpockets) do it from stealth; stalkers (Dire Wolves, Vampire, Imp, Brain Crawler) in the open within 8s (battle.js `stalk`, `stalking`, `behindOf`, `sneaking`). Units that never backstabbed changed class: Giant Scorpion → Tank; Worg Rider, Unhorsed Goblin, Wyvern, Air Elemental, Wraith, Eagle Knight, Grounded Eagle Knight, Giant Rats, Spiderling → Brawler. The Assassin trait's popup and card tips explain it (`about`, "· Backstab").
- BALANCE-3: Brain Crawler, Dire Wolves, Imp and Giant Rats trimmed back into their rarity bands after the rework (tier multipliers only; BALANCE_NOTES.md). Assassin-stacked teams stay fragile (no frontline); run bands within noise.
- Service worker: game scripts are cached under the exact `?v=` URLs index.html asks for and served cache-first (a versioned URL never changes), so launches after the first make no network round trip for scripts; index.html is still revalidated, so updates arrive as before.

## v0.9.19.1

- Abandoned Supply Cache: opens the same pixel chest as the treasure screens (`G.drawTreasureChest`, lid swinging back) instead of the old map icon. When nothing on offer fits (spell slots full, or the hand full for the mercenary), the hand strip comes up so you can sell a card right there (it was a dead end: Take only said "Spell slots full"); the chest, cards and Take move up above it, the line reads "Spell slots full: sell a spell below, then learn one", and Leave it goes to the top corner. The offer line now sits clear of a picked card's lift.

## v0.9.19.2

- Treasure screens have their own scene instead of the dimmed battlefield (painted once per land and screen size; only torches, dust and sparks move): a single chest sits in a hidden nook under a rock arch with a shaft of light (roots in the forest: a hollow under a tree), a trove in a hoard chamber with a vaulted recess, pillars and flickering torches, cobwebs, an old sword and shield. Dressed per land (dressed stone or rough rock, roots and moss, icicles and drifts, ash and embers, crystals, lava seams, chains, slime pools, bones), kept to the edges so the middle stays calm. It stays through a mimic springing and the hoard after the fight. (Supply cache and strongbox keep the land backdrop.)
- The trove's coin heap sits naturally: a lumpy top with coins on edge, a rounded uneven foot, darker toward the ground, a soft shadow, loose coins and small stacks scattered past the edge, a goblet, a crown and gems poking out. Cached; only glints animate.

## v0.9.19.3

- An opened chest's light (treasure.js `openGlow`, used by every chest screen) is no longer a flat golden ellipse: a soft haze wells up from the mouth, five beams fan up from it, swaying and fading as they rise, a hot rim lights the opening and little glints drift up out of it. Tinted per chest (warm gold for wood and red-gold, cool white for iron), easing to a calm breathing glow.

## v0.9.19.4

- The hand strip's UNITS n/m and SPELLS n/m plates stay plain gold when full (no red / amber enamel inlay); the count says it.

## v0.9.19.5

- Pack opening: the cut strip pops off with a snappier kick and flies clear of the pack: it is always past the pack's right side before any of it drops below the cut, so it never passes over the pack, and it stays on screen (kick and drag tuned in `G.drawPack`). While it flies, the pack title and 'Choose 1 card' are drawn over it.

## v0.9.19.6

- Glabrezu: the rear pincer no longer sticks up over the shoulders. It comes from a shoulder behind the chest, bends low at the elbow and reaches forward beside the head, a little higher than and behind the near claw (smaller and darker as the far arm), swinging opposite the stride; on the wind-up it swings back behind the body, and on the strike it thrusts forward past the snout. Its tier 2+ elbow spikes are no longer drawn (that elbow now sits behind the chest). The death split follows the new pose.

## v0.9.19.7

- The Rustling Bush opens only with its 'Part the leaves' button; tapping the picture does nothing (and the blinking 'Tap the bush' hint is gone).

## v0.9.19.8

- The higher summonings (Rift Gate, Pact of the Pit, Outer Dark Gate: rare and up) can also answer with an angel of their rarity (Lightwarden, Deva, Planetar; each at twice a fallback's chance, demons and aberrations stay 3×), in a pale gold circle. Their cards say "demon, aberration or angel".
- Quasits T3: the big dark polygon behind it (a 'shadow cloak' that read as a black blob) is now a tattered cape hung from its shoulders down its back, with a lit edge and a hem that flutters as it walks; its hood is smaller and less black, and its purple sparks sit on the cape.

## v0.9.19.9

- Battle trait badges (top left): the unit count is centred on its glyphs' actual ink (measureText bounds), not the font's 'middle' line, which sat the digits low.

## v0.9.19.10

- Greed: lose a battle while holding fieldable units back with team size to spare for them, and the loss quip (the defeat box, and the run-over screen) calls it out by name with biblical-grade scorn ('Moses parted the Red Sea. You could not part with Wolves.'; `G.greedQuip`, js/runend.js; two names, then "and N more").
- Shop price tags: the bottom corners are rounded the same way as the top, with the darker lip following them.

## v0.9.19.11

- Treasure screens: an opened chest's prizes (cards, gems, gold) are drawn after every chest and the coins spilled over their feet, so cards from a front chest are no longer half-buried under the trove's gold.
- The hand strip's gem pouch keeps its place at the right end even with no gems (two dim empty sockets, 'None yet').

## v0.9.19.12

- Boss castles are drawn from the same camera as our camp: the curtain wall runs top to bottom on the enemy palisade's line (its field-facing side and wall-walk receding up the screen), towers sit on that line and join the wall on both sides, the gatehouse is turned about 46° so its gate faces the middle of the field with the wall running into its sides, and the keep and smaller buildings sit behind the wall, cropped by the screen edge. Pieces draw back to front by depth, so nothing cuts through anything. All 22 looks keep their identity (Troll Bridge: a low stone deck and arch; skull-gate looks get ribbed tower crowns so the skull isn't doubled).

## v0.9.19.13

- Legendary and mythic card crests: the boxy crown standing well above the card is now a low crown behind the top gem (five points with curved dips and a bead on each tip), about half as tall, no taller than the rare frame's star-burst; mythic is a touch wider with rubies and end curls, and its light rays no longer cut up through it. `G.frameAbove(w, rarity)` gives a frame's reach above the card; the pack scene budgets its title from the tallest card in the pack.
- The hand strip's gem pouch sits inside the box's walnut rim, clear of the brass corner cap (8 px in, 7 px up).

## v0.9.19.14

- Snik's stall: the hanging pan (the 'black ball' to his left) and the little bottle shelf are gone; a pixel-art bookcase fills the panel behind him (brown wood, purple for the elite merchant; lit shelf edges and shadows; mixed books with gold bands, a leaning one and flat stacks; potions, a skull, a flickering candle, a scroll, a small chest, a jar of eyeballs, coins, a crystal ball, an hourglass), cached per stall size, land and merchant (only the candle redraws). A little golden novelty item lies on its side on a lower shelf: tap it and Snik insists it's not for sale (3 lines), it hops and vanishes in a puff, and stays hidden for the rest of the run (`RN.s.snikToy`).
- The travelling map's lands get more detail in their own style: soft light and shadow washes, a faded band of distant country along the top, small landmarks kept clear of nodes and paths (windmills, ruins, flags, signposts, wells, graves, shrines, bones...; MapScene hands node/path positions to the art via `mapGeo()`), and cheap motion (cloud shadows, snow / ash / embers, mist, flickering lights, smoke, birds or bats).

## v0.9.19.15

- Dragons turning between breath passes do a stall turn instead of a flat mirror flip: the nose pitches up into a short climb (height scaled to the dragon) until it points straight up, it turns about its upright body (the body narrows to 0.8 at most; the far side grows out from behind as a solid, slightly darker mirror and folds away), then pitches back down to level facing the other way. Speed drops to zero at the top, the facing switches at the midpoint, the flame is off and the jaws shut for the whole turn, and breath resumes from the side the head faces (battle.js turn timer, motion.js pose, fx.js draw). Every flying dragon, tier and direction, and the skeleton dragon and chimera, which share the pass.

## v0.9.19.16

- Loaded Dice is now a luck relic: chance-based events lean 25% your way (RN.luck(p, good) in run.js; a good chance x1.25, at most 95%, a bad one x0.75). Covers the Old Goblin's coin flips (money and relic; the result is decided first and the coin lands to match), the Trickster's cheat roll, the Rotten Bridge, taming after a beast den, chest and trove mimics, goblins in the Rustling Bush and junk catches while fishing. The arm wrestle is skill and is left alone, as are background rolls (which event or shop stock comes up) and loot quality. The coin, bridge, Trickster and taming texts mention the Dice.
- New relic, Snik's IOU (iou): rerolls never cost more than $5 (the cap the Dice used to give). Parchment scrap with a goblin thumbprint and a pinned coin.
- Every relic icon redrawn with more detail and hand shading (art.js relic section). Seven relics that shared an icon with trait badges, the money counter, the boss node or cache chests now use relic-only icons (r_coin, r_clover, r_chest, r_banner, r_stone, r_belt, r_skull), so those other icons are unchanged.

## v0.9.19.17

- The SPELLS count plate on the hand strip sits centred over the spells (never past the section's right end) instead of hugging the gem pouch.
- A legendary at Tier 3 (unit or spell) shows a gold star where the tier diamonds go, as a mythic shows its red star (cards.js starMark).
- Money units fight a little worse than the units they share a rarity with: the Orc Bounty Taker's tier multipliers go from 1 / 1.6 / 2.5 to 0.95 / 1.56 / 2.5 (1v1 vs same-rarity, same-tier non-money units: about 46/40/38% wins before, 38/34-36/38-40% after). The other money units (Pickpockets, Camp Paymaster, Goblin Moneylender, Coin Baron, Coinheart Golem) already won 18-40% and are unchanged (balance.js ECON-BALANCE).
- The sea voyage ship loses its jib (the front triangular sail) and the stay that ran from the foremast down past the bow; the pirate ship shares the drawing.

## v0.9.19.18

- Dragon tails are about 25-30% longer, each with its own end: red a barbed spade, white ice shards, green a leaf fin, blue a lightning fork, black a spiked mace, the drake paired bone spikes, the skeleton dragon a bone spur, arrowhead, then sickle by tier. The wyvern (and Wyvern Rider) has a curled scorpion stinger (dragons.js tailEnd, undead.js, art.js SPRITE_PAD).
- Breathing dragons keep their jaws shut through the whole ability and open them only while the breath is pouring out.

## v0.9.19.19

- Card art: every unit is framed as the same head-and-shoulders close-up (2 to 3 card px per sprite px on an 84-wide card, whole screen pixels), so large units are no longer zoomed out. Eleven sprites that need more room are in CARD_ZOOM (cards.js).
- The dark name and stat panels let a little more of the art through (alpha 0.74-0.90 down to 0.62-0.76).

## v0.9.19.20

- Goblins, orcs, kobolds and dragonfolk redrawn on a rebuilt shared body: rounded torsos, real arms and fists, two bent legs, five-step shading (goblins +16% size, orcs +12%, kobolds +15%, feet in the same place). The boar and the goblin worg mounts have jointed legs.
- Merchant map nodes show a travelling peddler's wagon: striped gold-trimmed canopy, painted body with a crest, lantern, gilt wheels (art.js 'shop').
- Boss castles are built in small idle steps on the map and in shops (scenery_castle.js castlePrewarm), so opening a boss fight no longer waits on the castle. Pixel-identical.
- Snik's golden novelty has more shape to it.

## v0.9.19.21

- Humans, elves and casters redrawn (humans.js shared humanoid): rounded shaded bodies, bent elbows and knees, two legs, cloth folds, a silhouette for each, about 15% taller. The colossus, war elephant and ent are redrawn too.
- Beasts and demons redrawn with a shared kit (beasts.js A.beastKit, also used by demons.js, so ship the two together): wolves, boars, rats, chimera, spiders, scorpion, minotaur, yeti, werewolf, hellhound, hound rider, Cerberus, Stormhoof, chain devil, Glabrezu, pit fiend, horned devil. Lighter touch-ups for the other small demons.
- Undead, constructs, aberrations and angels redrawn with a shared kit (undead.js G.Sculpt, also used by giants.js and celestial.js; the vampire's art now lives in undead.js): zombies, skeletons, archers, draugr, vampire, wraith, spectre, plague bearer, necromancers, death knight, animated armor, the four elementals, mind flayer, deva, planetar. Touch-ups for the clay golem, steel construct, brood wyrm and Coinheart Golem.
- Dragon breath keeps up with biting on a single foe: the foe a dragon is after takes extra breath damage (balance.js BREATH_FOCUS), about 75-80% of the bite's damage per second without armour and 88-96% with armour 30 (it was 16-83%). White T1, blue, black T1/T3 and red T3 dragons give back a little attack so they don't overshoot.

## v0.9.19.22

- In battle, how many of a squad still stand is shown above its card, not on the art.
- Stage-clear screen: the Prismatic Gem sits centred below its text.
- Buttons light up and push in only for a press that is really theirs (core.js G.button, input.topHit): selling a unit over Next Round no longer pushes it, and a quick second tap on Sell doesn't start the next round.

## v0.9.19.23

- A cut booster pack opens like a real foil pouch (cards.js drawPack): the two walls part, the back one showing its silver lining, the card tops sit in the dark between, and the printed front sags in a soft lip with a bare silver cut edge and small creases. The cut strip has the same silver edge. The open pack is held 0.2 s longer (ui.js OPEN) so it can be seen.

## v0.9.19.24

- Loaded Dice: new icon (two same-size ivory dice, one behind the other, both showing a three; drawn on a 26 px grid), and its text is now just "Luck is on your side. Good thing you're gonna need it." (its flavor line is gone). The effect is unchanged: see v0.9.19.16.

## v0.9.19.25

- Shop sidebar: your relics sit in a window of their own that ends above the elite merchant's note (or the Reroll button). When there are more than fit, it scrolls up and down (mouse wheel, or drag) with a small gold bar; buying one scrolls to it. Hover / hold still shows details. Test: relscroll/r.js.

## v0.9.19.26

- Fortress: both gate towers stand whole in front of the gatehouse (the inner one used to be half covered by it).
- Last of the sprite upgrade: skeleton and risen minotaur, hawk riders (the eagle knight and roc share the code), giant scorpion (a proper head), werewolf's human form, spiderling, imp, quasit; the tier 3 minotaur's axes are clear of its muzzle. A horned helm now falls with its head (tier 3 Orc Warchief).

## v0.9.19.27
- Enemy bases are walls: `T.baseAt(y)` (terrain.js, scenery.js, scenery_castle.js) gives the front of the palisade, fortress, castle or den, gatehouse included; `maxX` in battle.js keeps whole bodies off it, and armies form up clear of it. Bosses start at `G.BOSS_X` (505), leaders at 520-530, and the shooters part around them (`G.partAround`).
- Prismatic gem after a boss: always at the end of a world (1-3, 2-3), 1 in 20 otherwise (`RN.hashRoll`).
- Dragon and wyvern tail smacks: a half turn that brings the tail round into the foe in front (`tailTurn`, battle.js), not a strike over the back.
- Constructs redrawn: slimmer limbs and waists, heads in front on a neck. Goblin King's rear leg straight. Minotaur's axe edge faces the foe, pale leather armor. Spectre and wraith faces ghostly again.
- Hand strip: a tapped card slips back between its neighbours when let go (touch leaves no hover). Pack screen: EVOLVES! sits below the frame.
- Divine Judgment is a holy beam: a seal on the ground and a halo above, guide rays, the beam slamming down, then cracked glowing ground (js/spellfx.js). Rules and damage unchanged; it lands at 0.6 s.

## v0.9.20
- Units turn the way they move (js/turn.js): every sprite's layers are marked (`G.Art.part`), given depth and drawn from any heading in 10-degree steps; views are cached and prepared during deployment. `P.hMax` (motion.js) caps the held heading by build (beasts and winged ones nearly all round, two-legged 60, big hunched ones 48 degrees). Tools and guide: comment at the top of js/turn.js.
- Flight (`flight` in motion.js): wings beat hard to take off, climb and gather speed, then the flyer glides, sinks a little and beats again; bigger wings beat slower and deeper. Wings swing smoothly between the two drawn frames (`G.Turn.wing`), and head, legs and tail bend against the beat (`G.bendDraw`). Dragons, the chimera and the balor now fly to the fight (`flyWant`).
- Front-to-back order checked on every unit: far arms behind chest and head, raised arms beside or behind the head.
- New art: final bosses (both forms), dragon turtle, kraken arms, pirates, merfolk, mimics, skeleton dragon; phoenix as an eagle; slimmer dragons with bigger wings.
- All 25 spells have crafted effects (js/spellfx.js): wind-up, body, aftermath. Rules and damage unchanged.
- Money units look after themselves (`saveSelf`, `G.SAVE`); the Goblin Moneylender adds up to $5 at every tier, $1 per $10 / $8 / $6 held.
- Fishing: every angler holds a little rod of its own size in its hand, claw or jaws (`G.SeaRod`), swings it back and casts.

## v0.9.20.1
- New campfire icon: the sword and axe lean together like an "A", mirror images of each other; the burn marks start low on both logs. Title, packs, card backs, app and web icon.

## v0.9.21
- Settings > Unit turning: choose A (3D-like, js/turn.js), B (flat 2D sprites drawn for 8 directions, js/eight.js) or off. Saved, and it applies at once.
- Option B trial: goblin stabbers, goblin archers, farmhands, footmen, militia archers and orc grunts are painted afresh for every direction, each with its own 8-step walk and 9-step attack. Units without B art yet keep the side view.
- Card faces show a short name (Wyrmling, Stabbers, War-Blimp); the details panel keeps the full one (G.cardName, js/data.js).
- Packs: the open pack glides under the row and every card slides up out of its mouth, hidden by the front until it clears the lip (js/ui.js PackScene, G.packLip). The cut is a bright metallic shink (packSlice in js/core.js).
- Shop: booster packs, relics and rare goods are picked up exactly like the cards (G.liftFx): lift, tilt, shadow, sounds, white edge when chosen; no more glow behind packs.
- Mouse: details show on hover (0.4 s) as well as on a right-click (which pins them). The panel stands beside, below or above the thing, never over it or its Buy button, and stays away after a click until the pointer has been elsewhere.
- Grabs: a big melee unit throws its victim only at someone worth hitting (an archer or caster out of reach, or a knot of its friends: throwTarget in js/battle.js); otherwise it slams it down just in front. Thrown or slammed, the victim lies stunned for 0.9 s (G.THROWN_STUN).
- Option A flight (js/turn.js FLAP, G.Turn.wing): in the air every wing spreads out from the shoulders to both sides, raised, level or lowered with the beat, on all 20 winged units, in the plain side view too. Birds, dragons and beasts carry them level, angels and demons from the upper back; tier 3 angels show four wings.
- First launch: music at 25% and sound effects at 50%.
- Snik's speech bubble: no more hairlines across its point.

## v0.9.22
- Option B (Settings > Unit turning > B): 78 more units drawn in 8 directions: goblins, orcs, kobolds and dragonfolk (js/eight/folk2.js), humans, elves, pirates and merfolk (folk3.js), wolves, bears, boars, elephants, riders, spiders, the scorpion and the wurm (beasts.js). Their frames are painted ahead while you place your units; the pictures kept are capped (js/eight.js).
- Before a fight, a Spells button over the team panel shows your spells (js/scenes.js spellBook).
- Goblin Bombers: each bomb deals 25 / 41 / 68 damage to everything in its blast, so a pack blows up a single 2-cost unit of its own tier; the bomber takes the same damage instead of 1000+. Health 6 to 9, speed 40 to 46.
- Old Grizzlebeard (the coin event) has two eyes, one scarred shut, and a long grey beard.

## v0.9.23
- hydra redrawn: bigger, one smooth body, the far head low behind the middle one, idle / walk / attack loops where every neck lives on its own clock (js/units/dragons.js, art.js opts.live / opts.limp)
- dragons, drakes, wyverns, dragon turtle, chimera, brood wyrm: one-body painter flesh(), no cut lines between tail, legs, torso and head
- arms: the near arm and shoulder sit in front of everything and a little back on the trunk, the far arm behind body and face, at the front edge (goblins, orcs, humans, colossus, ent, elf riders, all demons)
- trees and props in front of fences, walls and castle bases are drawn over them (terrain.js occluders)
- roc T2/T3: collar fitted round the neck, new crest; phoenix T3: white-gold fire, no blue
- gems float about the middle of their card (G.gemMid)
- goblin bombers cost 2; the Spells button only shows when there are spells
- option B: undead and demons in 8 directions (js/eight/undead.js)

## v0.9.24
- leaving mid-event, with a pack in hand, on a won / lost box or on the fallen-camp screen: Continue brings you right back there (js/resume.js: scene.mark(), RN.s.at, G.park); Main Menu -> Continue in the same visit returns to the very scene, a fight included (paused)
- team size: a war banner with the number (js/teamsize.js) on cards, the TEAM SIZE plate in the shop and warband, the standard on the map; legendaries take 6 / 8 / 10 by tier, epics +1 at tier 3, mythics 11 (G.costAt, RN.costIn)
- odds 50 / 28 / 15.25 / 5 / 1.5 / 0.25
- Snik's stalls stand in front of each stage's own land (js/backs.js); the travel map is an inked vellum on a war table (js/mapart.js)
- option B: giants, constructs, elementals, brutes, goblin machines, bosses, aberrations, mimics, dragons, birds, angels, the hydra (js/eight/giants.js, bosses.js, winged.js): every unit has its 8 ways
- near arm in front, far arm behind for every remaining unit; dragon wings: tan bones on the inside only, clean folds
- spell seals, drums, banners and marks are see-through (VEIL in js/spellfx.js); lightning throws up earth and leaves black branching scars (V.touchDown)
- the phoenix's Firestorm Dive comes down to the ground; castles: no floating battlements, horns or leaves; the win box grows with its lines

## v0.9.25
- the 8-way view is the only way units turn (Settings > Unit turning is gone)
- flight: bodies ride the wingbeat, legs hang limp and late, take-offs are a crouch and a leap, melee flyers swoop, strike in passing or hover low without landing (battle.js 'on the wing', G.FLIGHT)
- walking: the step follows the ground covered, a standing foot stays on its spot, the other lifts and swings (js/gait.js); footprints as long as the foot that made them
- stuck weapons keep the side they came in from and turn with the body; corpses keep them
- dragons hold their prey between their jaws (fx.js drawPrey); chains and whips are drawn at their own depth (ropeSlices)
- money units cost 1 (Coin Baron and Coinheart Golem 2) and always turn a profit (G.ECON, armyCost)
- drake rider redrawn; packs are empty once their cards are out; (+x) interest beside your gold in the shop; bigger sandbox cards; tier diamonds with room between them; the team banner sits inside its plates; map dice

## v0.9.26
- text: the game's own pixel letters everywhere (js/pixfont.js): G.FONT_H = the heavy cut (buttons, headings), G.FONT = the slim cut (descriptions, names), bare numbers = pixNum. The canvas measures and paints them itself, letters are whole screen pixels
- walking: bodies glide by the screen's pixels (fx.js drawUnit, PX) over 12-32 pictures a stride, no more holding still and jumping (js/gait.js)
- plants: 13 units, trait Plants [2, 4] "Overgrowth" (js/units/plants*.js, js/eight/plants*.js); the treant is one of them, the Gorgebloom is rooted
- relics in three grades: lesser (silver, $14), plain (gold, $20), greater (platinum, $32; only once you own its lesser twin, which it replaces); 9 new ones; species relics (js/relics.js, in the trait's details once owned) and a rare yellow relic pack ($15)
- shop: rerolls start at $5; interest is counted last, after all the money a win pays, and shown (+x) beside your gold in the fight, too; gems work on spells and can be sold
- team size 6 + 2 a stage; mythics take 10; enemy budgets follow (ENEMY_CURVE)
- the Coinheart Golem: 30 % less health, more attack; dragons' attacks evened out
- the Watcher's eyestalks live one by one (js/watcher.js); flyers that shoot float backwards with their face to the foe
- spiders: feet spread on the ground in the side view, the hourglass on top; black dragon: a stegosaurus' tail; dragon wings folded far back; legs without gaps in flight; the siege mech leaves the outline of its feet
- encyclopedia: room round every text; scroll bars can be dragged (G.scrollBar)
- whoever stands lower on the field is in front; landing flyers blow dust; bubbles stay off the shore

## v0.9.27
- Cards: letters never grow while a card is lifted; the team-size banner sits further right; the sword behind the attack number is the older, wider sprite. Relic art stands clear of its name, names always fit the frame (codex, shop, packs); greater relics have a red-gold crowned frame. Packs print their edition in two large lines. 'Next Round' and 'Reroll' share one letter size.
- The Watcher line dies like the others: stalks with a joint at the root and one halfway, small pupils, stalks that keep swaying. Animated armor wears a closed great helm. Snik's sign hangs over Snik; the merchant's wagon has its wheels under its middle.

## v0.9.28
- The sword behind the attack number is smaller, its blade a little slimmer, its crossguard clear below the number.
- Card borders in true pixels (js/pixframe.js): Chiselled, Carved, Materials (each rarity its own stuff) and Slim, next to the smooth ones; chosen in the menu under 'Card borders' and remembered on the device. One cell is a whole number of screen pixels; gems, crowns and corner pieces are sprites.
- Castles and fortresses face the player's camp: every gate opens to the left, its towers stand on the wall's line above and below it, and what lies in front of a unit hides it.

## v0.9.29
- Card borders: Pixel (each rarity its own stuff: lashed sticks, mossy stone, riveted copper, silver grown over with amethyst, gold with claws, platinum with horns) is the default, Smooth stays as the other choice in the menu; the trial styles are gone. Epics: cut stones between clasps along the sides, crystals along every corner and fanning out of the sides, head and foot, a faint violet glow. The number on the team-size banner is smaller. Numbers in the thousands never shrink on small cards.
- Angels: heads painted pixel by pixel for every view with white eyes, crisp halos, new detail on armour and robes tier by tier; the solar's wings fall whole.

## v0.9.30
- Units stay crisp in every pose: leaning, breathing, recoiling and striking move whole rows and columns of the picture (G.pixPose, js/fx.js) instead of stretching it by a few percent.
- Pixel borders: thinner on the inside, edges that swoop between corners and middle like the smooth ones, rounded openings; gems as large as on the smooth frames, a crown to match; gold corners are claws fitted to the band at every scale; the card back has a pixel version of its own.
- Cyclops, frost, fire and storm giant repainted with one painter for all views (muscle, plate, ice, flame, storm), each with its own portrait; the colossus is a chiselled statue with a two-fisted maul.
- Plants balanced against their rarities (tables in BALANCE_NOTES); econ relics: napkin / IOU cap rerolls, strongbox / war chest change the interest rate, discounts round down, loupe sells gems at full price, medal 1 in 5.
- Encyclopedia: a species' or class's name shows its team bonuses (hover, hold or tap), in the list and on a unit's page.
- Fishing: rods clear of the body, larger notes, prize boxes that fit; chests and mimics share one chest; the scorpion's far claw lies level with the near one.

## v0.9.31
- melee reach follows the real length of each strike (weapon, arm, neck, tail): battle.js setReach/reachTick
- common orcs carry rusty iron axes, better orcs clean ones; goblins and orc grunts use the finer 8-way painter
- card numbers slimmer; giants' loincloths fit their waists; dragon claw slashes come off the claws; hydra footprints flatter
- black dragon: a crest of vertebrae and ribs, heavier horn bases
- Gorgebloom: shorter roots that stay put, no purple rear arm; mimic fights and chest texts retuned

## v0.9.32
- every unit in the hydra's tones (js/art.js: shade() while a unit is painted, finishU: no grain, no soft edges, warm rim, darker foot, one outline)
- js/hyart.js: G.Hy, the hydra's way of painting as a library, and G.Live, its clocks; js/eight.js reg(key, gen, { live }): standing loops, 13-step blows, own side view (units follow family by family)
- angels: small faceless heads, sharp slanted white eyes
- the star of tier 3 on every card, in the colour of its rarity gemstone, a little smaller
- shops: no wagon behind the special stall's donkey; the donkey grazes on the meadow, is uneasy in world 2 and frightened in world 3

## v0.9.33
- the hydra is the model: nearly every unit painted anew in its manner (js/hyart.js G.Hy) with a standing loop of its own, 13-step blows, one painter for all views (cards, side, 8 ways). New painters: js/eight/folk2.js, folk3.js, beasts.js, brutes.js, constructs.js, graves.js, demons.js, drakes.js, plumage8.js, bosses.js, oddities.js, js/units/plants*.js
- guide for painters: see the headers of js/hyart.js and js/eight.js (reg with { live })

## v0.9.34
- the last units after the hydra: the ent, the mound, the Gorgebloom, the great birds, demons' final pass; what is picked up is held in the hands (js/props.js G.Hold)
- the old turning code is gone (js/turn.js, js/eight/giants.js): js/wings.js only answers who flies on wings

## v0.9.35
- the great bosses' second pass: the hydra's full range of light; the spider queen's legs straight again
- run difficulty set anew around the shop and relic update (work/BALANCE_NOTES.md)

## v0.9.36
- the grown white, green and blue dragons have a couple of ragged tears in each wing, like the red's (js/eight/drakes.js, rents)
- the giant ape and the gorehowler are lean and muscular, the chest set into the ribs (js/eight/brutes.js, demons.js)
- big hands: what they hold runs through the middle of the fist (J.gripR), the back of the hand is worked out from left or right, a thumb shows only on the palm's side (js/units/giants.js hand)
- the lich has one light in each socket
- every future sprite keeps the hydra's art and animation style (js/hyart.js)

## v0.9.37
- encyclopedia: tapping a unit's art shows it in a real fight against a band of its rivals, round after round (js/spar.js; js/battle.js takes a ready field: cfg.terrain); the old walk-on-the-spot preview is gone
- the hydra's front legs grow out of its shoulder like the hind legs out of the hip: no pale stripe across the shoulder (js/units/dragons.js, js/eight/winged.js)

## v0.9.38
- balor, pit fiend and horned devil: wings with a real arm, bent fingers and scalloped skin, the near one rooted at the near shoulder blade in front of the back; lean separate muscles, new faces, finished backs (js/eight/demons.js, sources work/demons8/big)
- the horned devil is tan (also his remains: js/units/demons.js)

## v0.9.39
- weapons stuck in a body stay in the very spot they hit, on that side of it: each picture keeps the forms it is made of (G.Hy.geo), a weapon is fixed to one of them (limb, mass or wing skin) and found again in every view and pose, each of its pixels hidden by what is nearer to you (js/wounds.js; tests work/stick)

## v0.9.40
- the shop's background is quieter: the land behind the stall loses strength with distance (js/backs.js veil), one crate and a sack instead of goods in every gap, fewer trees, houses, tufts, teeth of rock and drifting specks; the bookcase holds two things a shelf, one on either side of Snik, in a few quiet leathers, with four or five wares on its rail (js/scenes.js)
- smooth card borders are the default, pixel ones a choice in the settings (js/pixframe.js)

## v0.9.41
- the shop's land has no towns or castles any more: open country and the road Snik and his mule came by; the crate and the sack stay (js/backs.js)
- the mule is at ease in every world: it grazes on the meadow, elsewhere it chews, then dozes with a hind leg cocked (it was uneasy in world 2 and frightened in world 3 before)
- Snik's purse is an open strongbox: what you pay him in a run (s.snikTill) flies into it and lies in it; rim at about $140, heaped at about $360, then coins on the table beside it (js/scenes.js till; test work/calm/buy.js)

## v0.9.42
- the shop's side panel no longer repeats the unit and spell counts (they stand on the hand strip); the relics move up into the room, three full rows without scrolling

## v0.9.43
- the TEAM SIZE plate shows only the banner, its title and the bar; what your units would take together stands in its tooltip

## v0.9.44
- the map opened from the shop (planning view) can be travelled from: a tap picks a glowing node, a second tap or 'March on' leaves the shop for it (o.march)
- input: a finger whose lift was never reported no longer turns every later tap into a pinch (letGo in js/core.js, on the first finger down and when the page is hidden); press-and-hold is timed by frames shown, so a stutter doesn't turn a tap into a hold
- tests work/nodes: walk.js (taps every kind of node in every stage), paths.js (after everything that can lie over or before the map), fuzz.js

## v0.9.45
- the Glass Cannonball relic is gone; a saved run that owned it gets $20 back, one that was offered it is offered another (GONE, js/run.js)

## v0.9.46
- the number on the TEAM SIZE plate's flag is a quarter larger
- spell cards that work over time or on a stat show one word (REGEN, POISON, FROST, ATTACK, ARMOR, SPEED, WEAKEN, SLOW), no numbers; the details, the encyclopedia's tiers and the evolve preview keep them (card() in js/spells.js)

## v0.9.47
- the pay after a win says just 'Interest' (how it is reckoned stands in the shop's gold tooltip)
- Snik's winter scarf is a snug turn round the neck, its ends tucked into his buttoned coat

## v0.9.48
- Booster packs: the edition is one slim strip across the foot again and the picture above it is bigger (all five packs); the strip's letters are as large as the strip allows.
- Old devices: the game could freeze for good when a tablet ran out of memory for pictures (often in the shop). The main loop now survives any drawing error (ui.js `safe` / `lost`), picture caches have real limits (`G.Mem` in art.js, smaller on iPhones, iPads and devices with little memory), field-wide terrain pictures are no longer kept from every fight, and poses are worked out on two reused sheets. Strong devices draw the same pixels.
- Older Safaris: no look-behind pattern or replaceAll any more.
- Normal battles bring up to 30 % more troops (ENEMY_CURVE.fight in run.js); fortresses, elites and bosses unchanged.
- Snik: fuller jaw and chin and a real neck.

## v0.9.49
- Old devices: buying a relic painted the 'SOLD' sign at a place that is no number (the Buy callback called the painter of the same name instead of the sale's own function), after which an older Safari never repaints the canvas: a frozen picture while game and sound run on. Fixed (`soldOut` / `sold` in scenes.js; Snik comments on relics again), and on browsers without roundRect and on iOS every drawing call with such a place is left out (art.js).

## v0.9.50
- Gold: the win itself pays half ($5, fortress $8, boss $10; ambush and sea fights $8; mimic and bush $3); beast dens pay no gold at all.
- Bosses (not the last) leave a strongbox, a little bigger and better than a fortress's (js/fortchest.js, `ch.boss`), before the stage-clear screen. Prismatic gem: always from x-3 bosses, 1 in 20 from the others.
- Taming: with a full hand the beast waits while you sell a card (`ch.tame`); a higher-tier beast lifts the one you own from its own tier; one tap can't take it twice.
- No creatures of the ice in the third world. The yeti fights with its bare hands (no club, no trees or rocks).
- Dragons' breath (and hellhounds', Cerberus's, the chimera's, dragonfolk's, the dragon turtle's, the skeleton dragon's) leaves the mouth as it is drawn, whichever way they face, jaws wide (`G.mouthOf`, frames' `mouth`).
- Hands: the near hand lies over bombs, staffs, poles and bows, the far one behind them (folk2, folk3, graves, oddities).
- Angels: nothing stands beside their heads any more; circlets and helms show from behind. Goblins: a small fanged smirk instead of a dark band that read as a moustache. Owlbear: the older look, the bear's calm idle.
- Map: clearer trails. Packs: the round pictures stand midway between the name and the strip. Snik's donkey: its eyes grow more stressed world by world.

## v0.9.51
- Graphics: Auto / Full / Light in Settings (localStorage warcamp_gfx). Auto stays full and only steps down (G.LOW 1, 2) after three slow windows of 90 frames in a row (G.tune in core.js: under 28 frames a second, or under 45 with the game's own work filling the frame): fewer screen pixels (scale at most 2, then 1.5), a third of the idle pictures, tiny leans skipped, no critters at step 2, picture caches at a third. A step is remembered; one step back up is tried once after a long easy stretch. Test browsers never step down by themselves.
- The hand (units, spells, gems) is a little larger on every screen (G.handK) and its box starts higher; the gem box is larger too.
- Snik: a level brim with straight ends, the hat pulled down onto his head; his strongbox fills by what an average run spends after the gold cut (TILL_COIN $5: full at about $85, heaped at about $225).
- The phoenix is made of fire: body, feathers and train are living flame, white-hot at the core, deep red at the edges, hotter by tier; beak and feet are embers (plumage8.js `o.fire`).
- The boss strongbox screen is laid out a little higher; no coins fly for a beast den.

## v0.9.52
- Beast dens: the rarity is rolled for each den: world 1 legendary 10 / epic 20 / rare 70 %, the first two 1.5x as likely per world. Tier = the world. A legendary den is about as hard as the stage's boss (3-3: under the final boss); in 1-1 and 1-2 the beast waits alone, just as its card is.
- Relics: a slow ring of old runes round the relic instead of the word (silver, half its runes awake: lesser; gold; red with every rune lit: greater).
- Behind Snik's stall the road leads somewhere in every stage: a wood, a mountain pass, up the volcano, a mushroom grove, an ice arch, a lava tunnel, a gorge, a dead wood over the Styx, a giant's skull.
- One text size for descriptions, quips and hints, by the screen (G.bodyPx). Names on cards and the signs are as large in full graphics as in light.
- Goblins: teeth that jut out below the mouth, the far arm bent. Poison Cloud: the skull in the middle. The bush pair: a soft blur below the waist only. A run starts with $1.

## v0.9.53
- The bush pair: a blurred box over the hips (laid over the finished picture, outline and all), not a round patch.

## v0.9.54
- The rune ring on relics is a little smaller: it no longer touches the card's frame.

## v0.9.55
- Whips, chains and vines: a real throw (cocked, a loop rolling out, a crack, slack), lying in bends at rest (battle.js whipStep, fx.js drawRope); the Balor's whip no longer restarts with every picture.
- Arch Mage: a face you can read, and it flies where it likes (eight/folk3.js, units/casters.js soar).
- Every trait has a picture of its own (data.js G.TRAIT_ART, G.traitIcon): chips in battle and the trait panel.
- What the near arm holds lies over what the far arm holds, for all units (hyart.js S.hands).
- Aiming a spell by touch no longer drags the map (scenes.js aimPress).
- Stage cleared: the next land in full view, your warband on it, a banner and three plates (runend.js stageClearPage, backs.js vista).
- Goblin sneaks in sackcloth hoods, noses out; orc war paint clear of the eyes; bows with slim limbs and a string that stands clear (eight/folk3.js drawBow, bowString); the troll's tusks in one piece; Snik's winter scarf has an end hanging out.
- Maps: no fork without a real choice (run.js samePaths, drawMap).
- Evil Eye line: the eyestalks glide when the ball turns, no more twitching (watcher.js turnAxes).
- Flavor text under every description, not only in the encyclopedia (ui.js tipOps, drawTip, drawPopup). Bag of Caltrops removed. A pack's name keeps its size when the pack is lifted.

## v0.9.56
- Snik: a red and gold cloth roof on his wagon (purple and gold for the elite wagon), a level sign, a lantern under the front corner, shelf braces that meet the ends, wider buy buttons; his stash fills quietly (no coin toss, no sound). The roads behind him end where they should: nothing sticks up in the caves any more, and the forest road runs in between two trees
- Battles: the red velvet box holds your cards in battle too, with the controls where the gem box was
- Gems are much rarer from fights and shops; shops offer copies of cards you own a little more often (G.KIN); packs cost \$6/\$8, elite packs \$20/\$17; the prismatic gem lies in the boss strongbox; epics cost 1 more team size at tier 2 and 7 at tier 3; the echo crystal copies at half strength
- 1-1: fortresses and Under the Troll Bridge bring one team size less
- Fishing: everyone with hands casts with both hands; the elephant uses its trunk; only handless beasts use their mouths
- Magic packs: new seal; chests, strongboxes and mimics open in the middle of the screen
- Gravedigger shovel: \$1 per enemy card killed, up to \$4; the undead king is a skeleton at every tier, the death knight wears his mask at tier 1; the war elephant keeps its paint in every frame

## v0.9.57
- Warband button beside the menu on every event, treasure, chest and pack screen (js/ui.js G.bandButton, scene.band; look only, the scene waits)
- 1-1 bosses: the Goblin Warband brings a second pack of stabbers, the Glade Wardens wolves instead of the bear
- Units walk round burning ground when they are not at blows (js/battle.js G.FIREWISE, aroundFire, leaveFire); after 2.4 s of walking round they run through
- Grabs: the victim is held in the free hand (js/props.js G.Hold n: 'grab', P.prey), the weapon stays in the other; no hands: jaws; the war elephant: trunk
- Frozen solid: every animation stops in the very picture (G.clockOf, js/eight.js of)
- Flavor line under a card tapped in a pack; four hidden units got theirs
- No first paints in the middle of an opening: a scene may name jobs (ready(c)) that the main loop runs while the screen is black (js/ui.js making()); the pack scene paints its back, cards, box and pack there, and the cards at hand size once the row lies still. The velvet box keeps its last four sizes and paints twice as fast
- Horned devil: flies. Hovering it hurls fire, then stoops with the fork (js/eight/demons.js airborne(): body tipped into its flight, legs and tail on the late beat p.J; HOF / HFS its hands in the air; legM L.toe: a foot that hangs). Hellfire & Fork up close has a pose of its own (p.var 'hoist', hoistAt) with the foe carried on the tines; channel.foot = done standing on the ground

## v0.9.58
- Money units fight like money units (js/balance.js ECON-LOW): almost no duel won against their own rarity and tier; the Coin Baron takes 2 / 3 / 4 of the team size by tier
- Gems are pixel art in the relics' style, painted for the size they are shown at (js/ui.js G.drawGem), and float a little higher in their cards
- Every relic's picture hangs in the middle of its ring (js/scenes.js G.iconOff); the encyclopedia leaves room for the crowns
- Three-Leaf Clover x1.5, Trophy Nail +$2, Snik's Napkin caps rerolls at $7, his IOU at $5

## v0.9.59
- **Final boss: Miasmar the Plague** in Orcus's place (js/units/miasmar.js, js/eight/miasmar.js): flies claim every troop of yours that falls in the first phase; when his mask breaks they all rise for him at 75% strength (0.85 speed), "INFECTED". Censer clouds, swarms of flies, the bell, the Harvest. Old saves with Orcus go on with him.
- **The sea** repainted (js/sea.js): ship, crew, waves, clouds, pirates closing in and boarding by rope, the kraken's arms and head, the turtle's leap; kraken arms on deck come over the rail.
- **Orc Shaman** healing rebalanced (js/units/goblins.js, js/balance.js; numbers in work notes).
- **One weapon each:** units that throw their weapon have that one; missed, it must be fetched; stuck in a foe, it stays there until its thrower gets within reach of him (he is down, or flies low): it runs there, lays hold of the hilt, wrenches it out (0.4 of a blow, 0.24 s) and swings on with it, out of a corpse too. Where it was a wound stays for the rest of the battle, on that very spot of the body: a slit from a blade, a round hole from a spear, a long gash from an axe or sickle, each as that body's stuff shows it (blood, cleft bone, a chipped notch in stone, bent bright metal, sap). Healing closes them (js/battle.js pullStart, js/wounds.js scars; numbers in G.THROW). Axes, hooks and scythes are held edge down / forward.
- **Dying, ground, light:** every rock, spike and trunk stands in an uneven lip of the field's own ground (js/terrain.js seat); crystals and slabs of spells stand in a small heap (js/spellfx.js footTex).
- **Dragging cards:** a press held long enough to show details still becomes a drag when the finger moves on; a second finger or a system gesture no longer drops or casts anything (js/core.js I.kept, I.pid).
- **Colorblind modes** in the settings (js/colorsafe.js, v0.9.69): two red-green, blue-yellow, no color. No filter over the picture any more (it was garish and slow): only signal colours change (bars, rings, rarities, good/bad words, buttons, status rims), enemy bars are notched and enemy rings broken. New signal colours go through G.sg(col) or G.txt / G.button / G.panel; add the hex to `set` there.
- **Flavor text** in true pixel italics, bronze, under a small ornamental line (js/pixfont.js putSlant, js/flavor.js).
- **Cards that evolve** glow green all round, in shops, packs and with a gem in hand (js/cards.js).
- **Gems by rarity:** one table for every source (js/run.js G.GEM_ODDS): the rarer, the less often. **Found units** get better by degrees with the stage (G.FOUND), Tier 2 at most. A run's first shop never has a relic pack.
- **Spells:** a damage spell at Tier 3 beats every Tier 1 of the next rarity; Meteor, Divine Judgment, Firestorm and Vortex start lower, the Vortex reaches further with each tier. Summons at 75% (v0.9.219: by rarity and tier, see `STR` in js/spells.js; heals are a flat amount + 10% of full health with a ceiling, `G.spellMend`; spells that stun, slow, freeze or melt armor do less damage than those that only do damage).
- Militia Archers, Halfling Scrappers and Torchbearers are only met as enemies. Sky Archmage is now Sky Mage / Storm Mage / Thunder Mage. Ironbark Shavings (+6 armor) and Ironbark Salve (+12) as a pair. Trophy Rack $4. Coinheart Golem's team size 2 / 3 / 4. Colossus 70 armor at Tier 3.
- The grown blue dragon's horn is a battered rhino's horn. Goblin King: smaller shoulders, closer to his old model. A charmed unit that is the last of its new side is attacked by its own again. Snik's roof hangs calmer; his mule's eyes get rounder with its nerves.

## v0.9.60
- **Deaths by kind** (new js/deaths.js; hooks in js/fx.js `die`, `gibs`, `dyingUpdate`, `drawDying`): angels go up as motes and feathers of light, demons burn to ash and embers, constructs fall apart into their body parts, elementals leave only ash, a puddle, a heap of soil or a ring of dust; ghosts, skeletons, vampires, liches, plants and oozes have their own. Flesh and blood falls as before. Made from the unit's own last picture; own random source, the battle's dice are not touched. G.Deaths.off = true: the old falls.
- **Colossus:** a greathammer in both hands at every tier, two-handed blow, Titan Slam swings it.
- **Grabbing with a free hand:** big units with a weapon let one hand go, the weapon hangs at their side, the other hand holds the victim (Colossus, hill, frost, fire and storm giants, ogre, forest troll, minotaurs, black orc).
- **Final bosses in line with Vexhara:** of 140 strong late armies about 45% beat her for good; Miasmar (was 60%) and Vharzul (was 55%) now 42% and 47%.
- The kraken that comes at the ship shows one eye, from the side.

## v0.9.61
- **Settings and menu** use the whole panel: the rows share out all the height the screen has, their buttons are a little larger, and nothing is left empty under them (js/menu.js settingsRows step).

## v0.9.62
- **Blows that hit all around look like it (23 Dec, 14:08).** `G.AOE` in js/battle.js: every sweep, cleaving blow and area ability goes through `aoe(u, kind, hit, after)`; the painters get `p.aoe` ('sweep', 'swipe', 'slam', 'spin', 'stomp', 'tail', 'burst', 'wave', 'call') and `p.s`, 0.5 = the moment of the damage. An ability draws back for `G.AOE.wind` = 0.18 s, turned to its target, then lands; a stun only holds it up. Swords and axes sweep, clubs, hammers and fists come down on the ground, polearms and whirls turn the whole body, paws rake across, tails lash round, the elephant rears and stamps. A new area ability belongs in `G.AOE.cast`, a unit whose sweep should look different says `aoeLook`.
- **Elven Lifebinder** heals 6% now, then 3 / 3.5 / 4% per second for 5 s (was 8%, 5 / 5 / 6%).

## v0.9.63
- **Traitors (23 Dec, 15:07): js/traitor.js.** A unit an event let you recruit has a 10% chance (`G.Traitor.P`; Loaded Dice: 7.5%) to go over to the enemy in the next battle, fortress or boss fight. Events call `G.Traitor.recruit(card)` instead of `RN.addCard`: the deserter, the lost recruit in the bush, the mercenary at the supply cache, the trickster's prize, everyone at sea. Never: shops, packs, chests, strongboxes, tamed beasts. The die is cast on the spot (`card.oath`, in the save). Only the recruit itself leaves: copies of your own stay at their tier. The last unit you could field never turns. The offer says so in a line, the card's details too; "Betrayed!" shows before you place your units, and the traitor stands in the enemy's front line (`T.place`). After the fight `T.settle`: the traitor is gone, everyone else is loyal for good.
- **Stage conquered:** both team size standards are the same (standard) size.

## v0.9.64
- **Cards you own (23 Dec, 15:28):** `G.KIN` (7% of unit cards in shops and packs are drawn from those you own) leaves out any unit you have at Tier 3, also while you build a second copy of it. Spells were never part of it and stay out (15:29).

## v0.9.65
- **The ship battlefield, painted anew (23 Dec, 15:31), js/sea.js.** `bakeShip(W, H, seed, mood)`: warm planks with soft seams, red and gilt bulwarks with gun ports, forecastle with balustrade, bell and capstan, figurehead, compass rose, a chalked board game. The block between `// <<RIG` and `// RIG>>`: masts, sails, shrouds, bronze guns, stores, wheel, stern lanterns, flags, gulls, a cat. Moods: bright day (pirates), storm with rain (merfolk), clear morning (turtle), ghost green (the last world). `T.propPic`: what a big fellow tears up on a ship is a cask (it used to throw an error).
- **Fire on deck** stands among the fighters: `flameRows` puts every row of flames into `T.drawables`, sorted by y with the units; `embers` glow in the planks under them. It used to lie over everybody (T.drawAmbient).
- **Interest after every won battle (15:39)**, a beast's den too (it still pays nothing else): `payLines` in js/scenes.js. The team box says so there.
- **A gem that fits nothing (15:43)** goes straight into the pouch when bought; the gem mode opens only if there is a card it can evolve.
- **Squads have plural names (15:47)** at every tier, on the card's face too: Imps, Brain Crawlers, Animated Armors, Hobgoblin Legionaries, Militia Farmers, Pirate Deckhands / Cutthroats / Corsairs, Merfolk Warriors / Reef Guards / Tide Champions.

## v0.9.66
- **A third level for every species bonus (23 Dec, 15:53).** Goblins 5: +40% attack speed, frenzy, each fallen one drops a lit bomb. Orcs 5: bloodrage from 65% HP at +70%, kills heal 10%. Elves 5: dodge 40%, the attack after a dodge is a critical hit. Giants 4: +60% HP, half their blow's damage to everyone round the target. Beasts 6: heal 40%, a kill drives the whole pack wild. Plants 6: brambles at half health, too, slow 65%, heal 4%/s. Undead 6: rise at 55%, hit 20% harder, the first 3 they slay rise as skeletons. Demons 5: burns 4.5 s, +30%, the burning dead burst. Aberrations 3: drain 40, +50% ability power, a mind drained empty is stunned. Constructs 6: 35% less damage, repair 0.7%/s. Humans (6) now +20 armor, 1.5%/s. The new levels are the player's alone (`mine: 3`, `G.foeTraits`). Code: js/battle.js `G.T3`, `B.bones`.
- **Dragonkind: Elder Wyrm (16:07) instead of fire.** The strongest of them (rarity, then tier, among equals the first one placed; a unit that is moved keeps its place in that order) wears a crown of horns, stands taller and gains 10 / 20 / 30% of the attack and health of all other Dragonkind on its side (`crownElder`, js/battle.js; the crown: `G.elderCrown`, js/fx.js, on `f.face`). (v0.9.69: always a quarter of the others' attack and health, G.ELDER; the levels give all Dragonkind +4 / 8 / 12% instead; the crown, js/fx.js G.elderCrown, is made of finger bones and claws, turns slowly and floats over the head.)
- **Uncast spells pay (15:59):** $1 for every spell you own and kept, wherever unused team slots pay.
- **Petting (15:56): js/pet.js.** On the "Stage conquered" screen every dog in your warband can be petted by tap, click or rubbing: wolves, worgs, hellhounds, Cerberus (each head), riders' mounts, the werewolf. No effect on the run.
- **Flavor text (16:01)** always stands beneath the card's picture, in the hold details too. **Traitors (16:02):** nothing tells beforehand that a recruit may turn.

## v0.9.67
- **Spells you own (23 Dec, 16:25)** come up more often in shops and packs, as units do (`G.KIN_SPELL` = 15% of spell cards are drawn from those you own below Tier 3: about 2 points more, 2.5% -> 4.5% for an uncommon one; units: `G.KIN` = 7%, 1.1% -> 3%).

## v0.9.68
Two new dragons: the Wyrmfiend (epic, throws a different element with every cast) and the Wyrmsworn (rare, a pair that glides over the front line). Shorter Dragonkind text.

## v0.9.69
Colorblind modes rebuilt: natural colors, no slowdown, clearer health bars and rarities. Dragonkind: the Elder Wyrm always gains 25%, and all dragons get stronger with each level. The Elder's crown is now bones and claws and floats. Lines between trait levels.

## v0.9.70
19 new spells: every element (fire, frost, lightning, poison, acid) now has a spell of every rarity from common to legendary. A spell's card names its element.

## v0.9.71
The Sirens: a new meeting at sea. Hold your course past their song: be lured into a fight, or resist and win a relic found nowhere else. And the Scalehulk, an uncommon dragon-brute with a mighty punch.

## v0.9.72
Ten events have new pictures in the style of the old goblin and his coin. The kraken fight: flyers no longer hang about over its arms, its arms can swat them, and nothing can throw a rooted arm into the air. Light graphics: words take the same room as in full. Snik's coin box fills more slowly.

## v0.9.73
Vharzul holds his hammer in both fists like the Colossus, and rests on it before the battle. The bosses that end a world no longer always guard a Prismatic gem: they hold a gem far more often than others do, and finer ones on average.

## v0.9.74
Two new legendaries: the Primordial, an elemental as big as the Colossus that wields fire, water, earth and air, and the Fourfist, a four-armed giant ape that hurls rocks and logs from every hand at once.

## v0.9.75
- The crown of bones: rarity decides first, then tier, but a Tier 3 Dragonkind now outranks a Tier 1 of the next rarity up (never one two rarities up).
- Pack and shop odds: mythic 0.25% -> 0.2%, rare 15.25% -> 15.3%.
- Beast dens in 1-1 grow with the road: in the first two columns the beast has less health and attack (and no escort in the very first); forest troll, minotaur, cyclops, giant ape and yeti dens softened to match the others of their rarity.

## v0.9.76
- New mythic: the Dawnwyrm (platinum dragon, Dragonkind, support, one tier, team size 10). First Light: one wave of sunlight over the whole field: enemies burned and blinded, allies healed and shielded, the fallen stand up again once a battle. Ray of Light through everyone in a line.
- The Fourfist repainted: a shaggy, hunched brute with slate hide, a bone brow and a wide fanged maw, standing on all four fists.
- Legendary beast dens at 3-1 and 3-2 hold a Tier 2 beast; Tier 3 legendary beasts are met only at 3-3.
- A mythic dragon has only one tier and counts as its highest for the crown of bones.

## v0.9.77
- Fourth final boss: Omvara, the First Mother. First form with three heads (fire, venom, storm), Trine, and clutches of eggs that hatch after 7 s; a false victory; then Omvara Unbound with a dive, a long breath, Tempest and her brood. Each of the four final bosses comes in about a quarter of the runs (G.finalPick; the old seeded draw overflowed with four).
- The Balor fights in one flow: cleave, rising back-hand and whip crack chained, wings and feet with every blow, the whip winds round whom he grabs, Balor's Wrath with a real leap and landing.
- Every Tier 3 dragon's card says just 'Dragon'.

## v0.9.78
- Three saves on the title screen, each with a run and personal records of its own (js/run.js slots; Save 1 is the save there always was). New Run over a kept run offers an empty save.
- Personal records (js/records.js): settled once when a run ends (won, lost or given up). Shown on the fallen-camp screen and in the Hall of Fame (new records, or the best that still stands), and on the new Records page: the best of one run beside the run in progress, and the units that were MVP most often.
- A world's MVP is a snapshot taken when its last boss falls: evolved, sold or merged later, it stays as it was (runend.js freeze). The fallen-camp screen shows the MVP of each world once a world is won.

## v0.9.79
- The title screen looks as it did before the saves: they are three small tabs at the bottom right now, like those of the records page, with a line on what the chosen one holds.

## v0.9.80
- Fixed: the Purple Wurm vanished for good (and its battle could not end) when it dived into its burrow; broken since v0.9.77. (`yTopOf` asked a spot, not a unit, for its height.)
- The Primordial's eyes: burning, moving flames on the magma side, ice and cold mist on the river side.
- Swarm hoards of mimics pay about what a good treasure trove pays (28 to 36 gold + 3 per stage); a lone mimic 14 to 22 + 2 per stage.

## v0.9.81
- Casters: every shot, beam and spell of a mage, support or summoner now starts at the head of its staff, or at its hand if it has none (lantern, crystal, lyre, beak likewise), and they thrust it out as they cast. For the eye only: damage and flight times are as before.
- Final bosses hit 25% harder in both forms. Omvara was too easy and is tougher (escort, second form's health and attack).
- Phoenix, Pit Fiend and Planetar are stronger at every tier; the Spider Queen and the Gilded Colossus at Tier 2 and 3.
- Wyrmsworn a little weaker (they won every duel against other rares); the Ogre a little weaker at Tier 1, where the Giants' own trait carried it.
- Legendary beast dens are five times rarer (2 / 3 / 4.5% of dens by world, was 10 / 15 / 22.5%).
- Packs and shops: legendary 1.5 -> 1.25%, mythic 0.2 -> 0.15%, rare 15.3 -> 15.6%.
- Money units take one more team size at every tier (Pickpockets, Paymaster, Bounty Taker, Moneylender 2; Coin Baron and Coinheart Golem 3 / 4 / 5).
- The two ranged money units (Camp Paymaster, Goblin Moneylender) have half the health and attack they had.
- Cards for sale are units or spells as often as there are units and spells in the game (149 : 44 now, 77 / 23%); it follows by itself as cards are added.
- Encyclopedia: units you can never own (met only as foes, like the Hobbits and Militia Archers) moved from Units to Summons.
- Unit descriptions: the sword, shield and heart always stand to the left of their numbers, and long numbers get more room.

## v0.9.82
- Units that heal others with their ability win a little less one against one than others of their rarity: the Deva (was 81 / 67 / 67% of its duels at Tier 1 / 2 / 3, now 35 to 45%), the Goblin Shaman (T2, T3), Plague Bearer (T2, T3), Human Druid (T3) and Goblin Chieftain (T1, T3) have less health and attack; what they heal is unchanged. The weaker healers were already below that and stay.
- The Deva heals others more (30 -> 40% of their health, Tier 3 18 -> 30%) and itself for half as much.
- Planetar: Tier 3 a little stronger, Tier 2 a little weaker.

## v0.9.83
- The "Start a new run?" warning is as it was before the save slots: two buttons (Keep my run, Delete & start new) and the old text. To keep a run and start another, pick another save at the bottom right first.
- Legendary beast dens: 3.1 / 4.7 / 7% of dens by world (was 2 / 3 / 4.5%), which is about one on all the maps of a run together.

## v0.9.84
- Healing by a share of health has a ceiling: a unit of rare rarity or below whose ability heals a percentage can heal only so much on one body per cast (G.HEAL_MAX in js/balance.js, by tier; what mends over time counts in full). The ability's text says the number. Bodies of its own rarity still get about the whole share; a huge legendary no longer gets hundreds.
- Goblin Shaman: heals 25 / 32 / 40% (was 30 / 40 / 50%), Tier 3 then 2% a second for 4s (was 4%), at most 18 / 30 / 48 health each.
- Forest Troll Tier 3 heals 35% at once as its text says (it healed 45%), then 5% a second.

## v0.9.85
- The ceilings on percentage healing are twice as high (Goblin Shaman 36 / 60 / 96 health each per cast, Cleric 56 / 96 / 160, Orc Shaman 56 / 92 / 148, Lifebinder 68 / 108 / 176 and so on): ordinary units get their whole share, only huge ones meet the ceiling.
- A unit that mends only itself mentions its ceiling only where it could ever reach it.

## v0.9.86
- Every legendary beast has a hideout of its own in its tame fight (js/lairs*.js): the Red Dragon the burnt-out great hall of a castle, the Black Dragon a drowned keep with acid and tarnished gold, the Green Dragon a castle an oak has swallowed, the White Dragon an ice-bound castle with its hoard and two knights frozen in clear ice, the Blue Dragon a lightning-split desert tower with neatly stacked coins, the Phoenix a sun altar with its burning nest, the Spider Queen a web-choked cleft, Fourfist a smashed mountain temple with a boulder throne. Rare and epic beasts keep the cave.
- Dawnwyrm: First Light heals and shields its allies for 15% of their health (was 10%) but no longer itself; 1290 health and 82 attack (was 1050 / 78); fire resistance 30% (was 50%), no lightning resistance. It loses to every Tier 3 dragon alone, and is worth about a Tier 3 legendary in late teams.

## v0.9.87
- Legendary beasts' hideouts stand a little further back, each behind a border of its own (js/lairs*.js `yard`): the Red Dragon a scorched curtain wall with bent pikes, the Black Dragon a mossy dyke of ribs and skulls, the Green Dragon a hedge of roots and briars, the White Dragon a rampart of ice, the Blue Dragon a tiled sandstone parapet, the Phoenix a ring of sun stones and braziers, the Brood Empress a webbed bone fence, the Elder Fourfist broken temple walls. Living units stop at the border (`baseAt` per row) and no pool lies in the yard.
- The beast starts out in front of its hideout and border and covers neither, at any tier; its escorts stand above and below it.
- The elder dragon crown is sized to its wearer: from 10 px on a kobold to 42 px on a grown dragon, sitting closer on small heads.
- Relic packs cost $20 (was $15).

## v0.9.88
- "Start a new run?": both buttons are wider (147 x 38, were 126 x 26), use the space between them, and have bigger words.

## v0.9.89
- Pack screen: nothing moves when a card is picked. Skip stays in the middle; what the card does stands to its left and its flavor line to its right (above it on tall screens), all of it at every size (a third of the cards used to drop their flavor line). Sell stands beside Skip where the two would meet. The supply cache's Leave it is centred too, with Take under the chosen card.
- Fishing: a proper float (red cap, white belly, quill), always in open water: clear of the flags, sails, ropes, gulls and other anglers; the bite's mark is drawn over everything; the dragon turtle comes up beyond the rail and the rigging.
- Final bosses are seen whole at the start: their escort, health bars and all, stands clear of them (G.clearBoss, js/run.js), in both forms.
- Our ship's bow: both rails run into one stem post with a gilded scroll; the flagpole on its tip and the loose figurehead are gone; the bowsprit is seated between its bitts.
- Death Knight: the sword goes back on its shoulder, the orb gathers in its open left hand and leaves from there. A held shot is drawn where the hand is, for every caster.
- The Solar is a Brawler (was a Marksman).
- Goblin King: 352 / 528 / 845 health and 23.6 / 35.4 / 56.6 attack (was 407 / 570 / 901 and 28.4 / 39.8 / 62.8), under the Storm Giant's at every tier.

## v0.9.90
- Damage marks stay put: every cut, slash, crack, chip, hole, soot smudge and missing leaf is fixed to one spot of the body, all round it (js/wounds.js `marks`), so it moves with the limb it is on, turns out of sight when that side turns away, and only more are added as the unit is hurt worse. Bodies whose pictures keep few parts (golems) have a row of spots for each side they are seen from. (They used to be dealt out anew for every picture.) Small bodies get a few less.
- Whoever is swallowed (Purple Wurm, flytrap) is gone for good: no Undead trait, plague, Black Candle, relic, Miasmar's flock or First Light brings it back.
- Voyages pay about a fifth less gold: pirates 21 + 4 a stage (was 26 + 5), merfolk 18 + 4 (22 + 5), dragon turtle 24 + 5 (30 + 6), sirens 13 + 2.4 (16 + 3), and fish, sunken chests and bottles 1-4 less.

## v0.9.91
Units' stats with their bonuses before the fight (species, class, relics, Elder's crown, blessings, a Support beside them), on the field and in the hand; Your Warband with a tray each for relics and gems; pack screen: description, flavor line, Skip under it all; packs empty with the last card; the lich and everyone else who is raised gets up properly; staff casters cast with the staff; Pit Fiend holds and swings his mace; small calm hideouts; plants fall tidily, gourds burst; casters always show their mana; Angels' healing no longer adds up; War Drums strengthen everything a unit deals; T3 skeletons eased; shovel at most $3

## v0.9.92
Travel maps drawn for their land: 2-x is a cave system cut into rock, 3-x three hells without ships or serpents, 1-2 pack ice, 1-3 ash; the Thunderstone's own little storm cloud; crossings never bring the same encounter twice in a row; the wolves' howl eased and their bite a little harder

## v0.9.93
Pack openings: the pack holds exactly the cards you get, large, and each one is pulled out of the stack until it is empty. Skip clear of your cards. A chest shows a gem only when there is one. Big giants can take small flyers out of the air. Nobody runs after a weapon they can't reach any more. Trees in front stay in front. An event never takes your last fighter. Relic packs $15 in 1-1. Short Fuse. Yeti's head steady.

## v0.9.94
The Sirens' conch turns a random enemy unit to your side for the first 4 seconds, and theirs turns one of yours. The Thunderstone's cloud gathers just before it strikes, jolts those close by, burns the grass and leaves a black mark. Kraken arms hurl cannonballs from the racks. The Stormhoof throws his lightning with one hand. Pack openings look as before, with the exact number of cards. Coin Baron pays $6/$8/$10. Snik keeps his scarf on in the ice grotto.

## v0.9.95
**The game is now called ROGUEWAR.** New title picture (the camp at night, the warband round the fire; js/titleart.js), new logo with the old campfire emblem as the A (js/title.js G.drawLogo), new pack fronts and card backs (js/packart.js): Standard Creature (giant, small folk, Minotaur looking in), Standard Magic, Elite Creature, Elite Magic (Skybreaker), Relic (design 3). Address, storage keys and cache names keep the old name.
- **River Styx is 3-1, Avernus Wastes 3-2** (G.landOf(stage): a land's own number, for maps, shops, battlefields, castles, scenery); boss waves re-tuned, fortress leaders at 3-2 at most Tier 2 when legendary. The crossing to World 3 has a violet sky.
- **Plants wither** when they die: they lose colour, go brown and sag, thorns stay on the ground (js/deaths.js); the Gorgebloom withers rooted where it stands.
- **War elephant**: the crew are the very archers who dismount, 1/2/3 by tier, in a larger howdah.
- **The hydra takes small flyers out of the air** with its middle head (battle.js MAWS, G.PLUCK).
- Cards stand larger in the opened pack and shrink as they fly to their places.

## v0.9.96
- **Wyvern Rider** (units/orcs.js G.WYV_KITE): when mobbed, badly hurt or outmatched he beats up and away for 3-4 s, facing the enemy and throwing javelins faster, then comes in again (time up, a soft target near, Sky Raid ready). tierMul .92/1.62/3.28.
- **Wyrmsworn fly**: wingbeat, hover, landing and a 13-step strike from the air in 8 directions (eight/wyrmsworn.js); over the front line, down behind their mark. Health 40, attack 7.4.
- **Footprints**: a paw print is now as long as the paw (terrain.js), sizes of 24 units corrected (gait.js PRINT, tool work/prints/measure.js), prints lie under the feet in the front and back views, too (gait.js prints/tread).

## v0.9.97
- **Pack screen**: the Take button is larger (all screens where a card is chosen), the cards come out of the pack about a fifth faster; the campfire in the name on packs and card backs stands on the letters' lower line and grows with them at every size (js/title.js drawSmall).
- **Zoom buttons** in the corner, as wide as the Stats button above them (scenes.js, sandbox.js).
- **Plague Bearer** speed 19 -> 32: no longer kited to death by common Tier 1 shooters.
- **No camp of ours in ambushes and at wild beasts** (Terrain opts.open: no palisade, tents, trodden yard; units may stand up to the field's edge). Only the beast has its lair.

## v0.9.98
- **Elven Outrider** (new epic, Elves, ranger, 4 supply; js/units/elfhorse.js, art at the end of js/eight/beasts.js): an elf archer on a white horse, speed 60. It never stands still to shoot: it canters round the edge of a fight, gallops off from whoever comes too close and turns in the saddle to shoot ahead, to either side or back over the tail (G.PASSIVES.elf_outrider.onRide, G.RIDE). The horse's wind lasts about 3 s of gallop, then it must walk. **Galloping Volley**: 3 volleys of 4 arrows at a knot of enemies (T2: 5 arrows, slow; T3: 4 volleys of 6 that fly on into a second enemy). When the horse falls the rider jumps clear and fights on foot. The horse's fall is painted (fromMount.fall, G.paintedFall).
- **Sirens** go with either side at even odds: 50 / 50 (js/sirens.js RESIST 0.5).

## v0.9.99
- **The title's A** is the same campfire (axe and sword crossed, fire, two logs, coals, stones), now built with the letters' own tools: their wood, steel and gold, their dark line, thickness and drop shadow, on their pixels (js/title.js campBack, campFront, flame; the fire itself asked from js/emblem.js heat / sparks at the letters' pixels). All of the name is drawn from one whole pixel (X, Y), so the A floats with the letters: before, it rounded its own place and was out of step at every move. Packs, card backs and icons keep the emblem unchanged.

## v0.9.100
- **Hydra**: a smoother walk (40 pictures for two strides instead of 8 a stride, about 22 a second; feet stay where they stand; G.HydraWalk in js/units/dragons.js, both painters). **A severed head** tumbles off in front of her, bleeds and stays lying there; the neck ends in a raw stump that never bites or breathes (only living heads attack). **Two heads grow** out of the stump, pink and blind at first, before they open their eyes and join the fight; a scorched stump stays shut. Rules and numbers unchanged. hysum is now 865ae13ad0cb9fd33c774b40584273fe (its walk pictures).

## v0.9.101
- **The new campfire is the mark of the game**: app icons (icons/, painted by work/icon3/gen.js from the game's own emblem), browser tab icon, packs, card backs. js/emblem.js holds the fire and its use, js/title.js paints the rest (campBack, campFront, G.Emblem.paint), so the title's A, the packs and the icon are one drawing. The old layers are gone.
- The game's name is officially **Roguewar**. (Site address, repository, storage keys and the cache name keep "warcamp": renaming them would cut installed apps and saves off.)

## v0.9.102
- **Fourfist**: holds 2 / 3 / 4 small enemies at once (about every 3 s) and hurls them one by one, knocks them together or drives them all into the ground; an area slam with all four fists in every fight (every 8 / 7.5 / 7 s, sooner when mobbed); leaps like the giant ape over the front line onto shooters and knots of enemies, landing in a slam. Armies won 62 / 60 / 65 % (before 51 / 55 / 78). u.grab.many in js/units/fourarm.js.
- **Fixed**: in the first battle after the page was opened the Dragonkind's elder had no numbers (NaN) for health and attack (G.ELDER was read before it was set).
- **Fixed**: a giant that threw something right after a grab could stop the drawing of that frame (js/props.js held).

## v0.9.103
- **Far less work for the graphics chip on every frame** (measured in a browser with an emulated chip, work/lagm/gpu.js, split.js, micro.js: battle 681 -> about 170, title 429 -> about 100 above an empty screen). The blurred margins (js/menu.js drawBleed) cost as much as fourteen full-screen layers: a full-screen clip, four full-screen fills and a copy of the screen every second frame; now only the margins are painted, their shade is baked into the small picture, the screen is copied eight times a second and let in softly. The forest's sunbeams (three huge soft polygons) and every soft ellipse, stake shadow and reed are kept pictures (js/core.js G.Kept: oval, shape, pic); layers draw only the parts that hold something (G.Kept.layer); the ground goes to the chip at most thirty times a second. Never batch many thin strokes into one path: it is dearer than single strokes.
- **Title**: the blue camp and its folk on the left, the red one on the right; the flags rise from behind the tents; the bonfire is painted like the emblem.
- **Take** in packs is a little smaller and stands clear of the card's frame (also mimic, hoard, sea, cache).
- **The final bosses speak** (js/voice.js: a small speech synthesizer of words, made ahead in a Worker): Miasmar, Vharzul, Vexhara, Omvara, each with a voice, a laugh, a signature sound and lines of their own (js/finalboss.js say).

## v0.9.104
**Lag, part two.** The art now paints itself on a second thread while you read, shop or fight, so it no longer stalls the screen.
- **js/easel.js, the painter:** a Worker with its own copy of the drawing code (the script list comes from the page, so a new unit file is included by itself). Standing loops, strides, blows, riders on foot, falls and card art are painted ahead there and arrive as plain numbers; canvases are made from them in idle time. Every picture is byte for byte what the page paints itself (6,142 + 1,944 compared). No Worker (file://, 2 GB devices, an error, silence) = the page paints as before.
- **Fewer new canvases:** `G.Art.spare` hands used ones out again; `pixPose` works in one pass; wounds and tints are set in numbers.
- **The encyclopedia** covers the scene behind it (which is no longer drawn), keeps its card faces (`face()` in cards.js) and shows pages the moment they are ready.
- **Load screens** (`G.making`, `G.dark`, `G.fight`): a tap on a battle answers at once; the campfire and its bar show while the field is built where the last build took more than 0.4 s (`warcamp_fight_ms`) or on a slow device; a unit's page shows the same if its pictures aren't there yet.
- **Lava:** the rings of popping bubbles are kept pictures. One drawn ring a frame cost the graphics chip as much as three full screens. (A converter that turned every outline into single lines was tried and dropped: it helped only here and made the encyclopedia dearer.)
- Measured, page time per frame in a large fight: 9.6 → 5.8 ms and 13.6 → 8.7 ms; scrolling the encyclopedia: longest freeze 512 → 67 ms; entering a large battle: longest freeze 1,552 → 797 ms, the first answer to the tap 1,665 → 40 ms. Graphics chip: lava lands less than half, the encyclopedia about a third.

## v0.9.105
**The final bosses tear down the win screen, each in his own way** (3.9 s before he rises, was 2.6 s). js/winbreak.js is the breakable board (the real box, painted once, with its letters and buttons loose; stamps, burns, splits, pieces); js/winscenes.js holds the four scenes (`SC.<boss>`: art / box / start / update / draw).
- **Miasmar:** mould and flies eat the board, the letters drop off, bony fingers come over the top, his crook hooks it and the bell tolls; it tears like wet wood.
- **Vharzul:** three hammer blows from behind, it burns through from the middle and the letters melt; two clawed hands rip the hole apart. His own hands on the hammer stay in the dark (`dusk()`) until the two that did the tearing are gone.
- **Vexhara:** four hooks bite the corners, the chains glow, her hand crushes the middle and slams it into the pit; she rises between burning chains.
- **Omvara:** eyes in the dark, a bolt through the letters, venom through the wood, two heads tear the board between them; her unbound form stands behind.
- Afterwards the giant crumbles and streams into the husk on the field, whose eyes open, and the boss rises as before. The scenes' pictures and the last form are painted while the fight loads (`ORC.ready()`, joined to the battle's own `ready()`): no new canvas and no pixel read back while it runs.
- The button after the true win reads just **Accolades**, in letters as large as the button holds.

## v0.9.106
**Blank pictures after the phone takes the graphics chip away.** An app put aside and opened again (or a chip short of room) gets its chip back empty: every kept picture is blank and nothing says so. In the encyclopedia only the ground and freshly drawn words were left.
- js/core.js listens for it (`contextrestored` on the screen and on a small spare canvas). In a fight every kept picture is let go (`G.Mem.gone()`: the caches of `G.Mem.add` plus those of `G.Mem.addGone`) and it goes on where it was. Anywhere else the run is saved and the page starts over into the same place (`G.cameBack()`, sessionStorage `warcamp_back`), at most twice in two minutes; not on claude.ai. A new cache of accelerated canvases needs `G.Mem.addGone`.
**Packs.** The cards stay as large in the row as they were in the pack; they shrink only where the row has no room for them side by side (seven on a phone; six or more on a 640 px wide screen). To make that room on low screens Skip stands at the top right across from Warband, and a chosen card's flavor line takes the title's place there; its ability has the band under Take to itself. Rows that reach the corner buttons sit a little lower. High screens keep Skip at the foot. The pack is cut open in the middle of the screen (it hung high). STANDARD CREATURE and its like are printed taller (`G.pixTall`). A hand card's Sell button always stands right above that card.
**Whips** (js/battle.js whipStep, js/eight.js, js/fx.js). The Bramble Lasher's two vines, the Chain Devil's and the Chain Queen's chains draw back, are thrown, reach the foe the moment the blow lands and drop; Lash About and Chain Whirl swing them round from the hands. The Balor's whip shows again (the second painter of v0.9.104 left it out of the throw). Damage, timing and seeded fights are unchanged.
**Coin Baron:** 160 → 70 health, 16 → 7 attack, x1.5 / x2.2 with the tiers; his gold and his sellswords as before.

## v0.9.107
The Evil Eye line moves again: it was often stuck on an old picture while it floated or leaned (in the set-up and in the fight). Creature packs show the same picture in the shop, when opened and in the encyclopedia. The Balor's health bar and those of other winged or horned units sit closer to their heads and stay on the screen. The final bosses have 15% more health in their second form; Miasmar's and Vharzul's second form has its right health again after a reload. The wolf on the title screen can be petted. Range gained from size is no longer listed in the unit info. Wider, lower lettering on the packs.

## v0.9.108
Booster packs name themselves in two lines, as large as the names on the cards. Archers no longer show a second, painted arrow beside the bow as they shoot; the real one has a dark edge, so it can be seen on snow, and leaves when the string is let go. The same for the gyrocopter's bolts and the blimp's bombs. A curse or a blessing from the road now touches only the next battle of that run, and is not used up in the sandbox. Thrown rocks that miss come down, knock a hole in the ground, break to pieces and vanish. Opening a pack is quicker, its cut is heard when it is seen, and the lettering on the pack no longer changes size as it opens.

## v0.9.109
The final bosses' win screens end with the crush: no more close-up afterwards; Vexhara tears the board out, lifts it and rams it into the lava. The giants' hands are simpler and look the same from every side. All four final bosses are about equally hard now. The Shapeshifter bonus needs two of them; each one alone is as strong as before. The Shambling Mound feeds on lightning less with every bolt, then it is overcharged and gets hurt. The Planetar strikes harder, mends less, and its greatsword cuts through every foe before it. Magic packs show a larger circle, and the box behind a pack's name is see-through; elite packs are laid out like the standard ones. The Buy button no longer touches the box of your cards. A cause of short freezes in fights is gone: card frames and icons were made ahead in the middle of a battle.

## v0.9.110
Freezes in fights: a round of causes removed. Pictures are no longer painted by the game itself in the middle of a frame when a unit turns or a creature is called (a painter thread does it a moment ahead, also for creatures that only appear during the fight); caches renew themselves half by half instead of emptying at once; many deaths at the same time no longer hold up the screen. Pictures are used again or emptied a few at a time instead of being thrown away by the thousand, so the browser's own tidying takes 25 to 80 ms where it took up to 400 after several fights in one visit. A tap on the version number on the title screen shows a list of slow frames with their cause. The dead fall as whole limbs joined at elbow and knee, topple and lie down; wings drape. Whoever is killed by a disintegrating ray turns to dust: a heap by its size and stuff. The Evil Eye line is painted anew: small eyes look about and shoot, the great eye casts, and each tier has a face of its own.

## v0.9.111
Shorter tidying pauses still: a battlefield that has been left gives the pictures of its trees and stones back a few at a time, the coloured copies of a picture (white when hit, darkened when dead) go with the picture, and battle pictures that had to make room are emptied after the battle. Full canvases left for the browser to clear away in one go: 500 to 870 a time before, 100 to 200 now.

## v0.9.112
Safeguard: every part of the picture of a battle (ground, shadows, each creature, each fallen one, shots, effects, bars, words) is drawn by itself. If one fails, only that one is missing for that moment; before, everything drawn after it was missing too, the cards and buttons included. The list behind the version number on the title screen now also names errors, the graphics chip being taken away by the device, and changes to lighter graphics; errors stand first. After more than half an hour in the background the game makes its pictures anew by itself when you come back (map, shop and title start over in the same place), as the device may have cleared them without a word.

## v0.9.113
New: FACETAKER (Aberrations, legendary, Shapeshifter): becomes a grey clay copy of the strongest enemy near it, with 70 / 80 / 90% of its health and damage and all it can do, any creature of the game, a final boss in its first form too; never weaker than itself; the one it copied hurts it in full; slain it runs back into clay. New: DRAGON HERMIT (Dragonkind, epic, Shapeshifter): an old man who at 60% health becomes a ragged giant of a dragonkin on foot; Last Flight carries him over the thickest crowd with a wave of fire; he plucks flyers out of the air like other giants. The WARLOCK is an epic Orc now and fights up close: every second blow is a claw of soulfire that heals him, Soul Drain holds one to three souls and draws more the lower his own health. The werewolf belongs to the Humans. Shapeshifters have a third level at four: 30% earlier, 50% more healing, and slain in its second shape each falls back into its first once with 40% health. Trait armor (Humans, Tanks) stays when a unit changes its shape or loses its mount.

## v0.9.114
A new legendary beast: the Basilisk, a giant serpent whose gaze turns whole ranks to stone; it can be tamed in its lair. Every kind of legendary beast is now equally likely to be found, all dragons together counting as one kind. Bosses build their teams around species bonuses and have every level of them, the third too; the final bosses and their courts as well (their second forms were set anew to match). Only the deserter on the road can still betray you, now 1 time in 5, and better recruits wait there in later worlds. The Balor's lightning sword is reforged. Calmer epic borders on pixel cards.

## v0.9.115
Elementals are one piece of their element: the fire elemental's head is a flame of its own fire with a face burnt into it, water, air and ice run through from head to foot, earth and lava show cracks and glowing seams instead of black lines between their parts. The two goblins from the bush walk as smoothly as any other, and their blurred box goes with them, in the fall and on the ground too. The G of the title is one smooth sickle. The club of the battle nodes has its studs spread evenly.

## v0.9.116
Plague Bearer: his lanterns hang from his fists, at Tier 3 one from each, and cross neither belly nor legs nor cloak any more; those he and his risen slay come back with 75% of their health and attack. All hand-held chains (the Wraith's lantern too) go with a walker instead of trailing behind. Basilisk: its trail lies under its body without a gap when it coils up; where only one enemy is in reach its gaze rests on it and the stone lasts 80 / 100 / 150% longer. The Hydra snatches flyers with a mouth and bites up at them instead of stopping to throw boulders. The single mimic of a Treasure Chest is a little weaker in world 1. A paused battle no longer shakes. The Facetaker keeps its secrets.

## v0.9.117
The second painter (js/easel.js) now also paints card borders and the velvet box round a hand: G.Easel.frames(list, now), one at a time, never in a battle; js/cards.js G.frameMake (there) / G.frameTake (here; paths redrawn from numbers, js/pixframe.js geo), G.warmFrames, G.cardFrames; js/ui.js G.warmPacks(packs) asks for all that opening a shop's packs will show, G.packDims(kind, n) how large its cards lie. The light behind a landing card is painted once. Large units take room: js/battle.js G.GIRTH, girth, separate(dt). Saved-up blows at most x1.6 (FLT catchUp), the rest carried over. Watcher line T2 / T3 eased (js/balance.js).

## v0.9.118
Immunity to a kind of damage ends once it has shrugged off 75% of the unit's max health (js/battle.js G.IMMUNE, soak, shrug, shrugStatus; u._imm; G.immuneLeft / G.immunities for js/ui.js liveExtras). The old Dragon Hermit fights with his staff: opt-in moves of a folk3 fighter (s.moves), def.blow [seconds to the hit, after it]; numbers retuned. The Caustic Tide swells up already rolling and runs out slowly: X, rise and seen in js/spells_venom.js.

## v0.9.119
Card emblems (sword, shield, heart) on large cards are fitted into a third of the card in whole screen pixels (js/cards.js emblemK) instead of jumping from 1 to 2 at 104 px of width; the team banner grows evenly, too.

## v0.9.120
Two new legendaries: The Undefeated (Orcs; js/units/undefeated.js, js/eight/undefeated.js: grows with kills, last stand; js/fx.js u.clock, u.pips, u.lit; js/units/giants.js second weapon) and the Bone Colossus (Undead; js/units/bonecolossus.js, js/eight/bonecolossus.js: gathers the fallen, grows by u.elderK, falls into skeletons; js/deaths.js grown; _taken: a body used up). Full screen: whoever leaves it stays out (js/core.js leftFull); what the system dropped is asked for again at the next tap, never at a swipe; phones with a button bar (G.phoneBar) keep it on the screen (navigationUI 'show'; G.keepBar, a button in the settings). Nobody is left standing: a battle that can't be set up is tried again, then the page starts over into the run (js/ui.js broken), a pack asks again if nothing came of the choice, the page loads again when one of its files didn't arrive (index.html), sw.js never serves a file of another version.

## v0.9.121
Two more legendaries: the Soulmonger (Demons; js/units/soulmonger.js, js/eight/soulmonger.js: G.Souls, B.soulQ, u.soulOf; chains the strongest enemy, its soul fights for him; a leader's soul without its leader's strength) and the Moonstag (Elves, support; since v0.9.264 their mythic, always the Full Moon Stag; js/units/moonstag.js, js/eight/moonstag.js: moonlight where it treads heals its side; js/gait.js u._pace, u._onPrint; js/deaths.js then / soft; def.calmSpirit; js/eight.js live.first).

## v0.9.122
The Dragon Hermit's second shape moves anew (js/eight/hermit.js, js/units/hermit.js): five blows by turns (overhead, flat, from below, tail, bite), a standing loop with breath and smoke, the club on his shoulder as he walks, the change in 13 pictures, a heavier Last Flight. No numbers changed.

## v0.9.123
Legendary plant: the Thorn Mother (js/units/thornmother.js, js/eight/thornmother.js): rooted, vines, thorn spears, low walls of thorns, flowers that swallow small prey, Crown of Thorns; withers standing. When a legendary comes up in a pack or shop, 7 in 100 are drawn from those of a species or class you have three units of (G.KIN_LEG, RN.kinLegends in js/run.js); legendaries come no more often for it.

## v0.9.124
Balance: the Master of Bargains is weaker one against one: his chain heals him 30 / 20 / 10 percent, tier 3 x3.5 instead of 3.85, his souls have 110 percent instead of 125, and every soul he wins at tier 3 heals him by half. The Quarry King line hits large enemies harder with its second pair of fists (100 / 120 / 130 percent of a blow), tiers 2 and 3 stronger (x1.36, x2.5). The Facetaker's copy takes over the wounds of the one it copied, and alone with a legend it copied it loses (js/battle.js faceOff, G.FACE.duel).

## v0.9.125
Tidal Surge waves run out instead of standing on the deck for good (js/units/sea.js); a stone picked off the ground does 55 percent of a blow (was 120; js/battle.js G.THROW.stone); the enemy army of a stop is kept in the save, so a fight entered again after closing the game has the same enemies (js/run.js armyFor); the Take button stands beside the cards when the hand's box is up (js/treasure.js); rider cards show rider and mount's face (js/cards.js CARD_ZOOM); Soulmonger and Fourfist balanced at all tiers; small card name Many Faces.

## v0.9.126
Going into a fight no longer flashes the screen before it (js/ui.js main loop: the new scene is in place before the first picture out of the black); the pack's cut is heard when it is seen (PackScene goes by the real clock once a sound is asked for, never leads by more than .1 s); reroll in the shop turns the old card over to the red or blue back of what comes, then to the new card; the final bosses speak a tongue of their own (js/voice.js gib); adult dragons fuller in the chest; the spectre has a ghost's face (js/eight/graves.js veil); rings and take-off dust are drawn at their own depth among the units (js/fx.js ringSlices); big bodies leave rocks they can't get to (js/props.js boundsOf, _noP); one chest is one big epic Mimic, three only in a trove (js/mimic.js); Infernal Contract +20 percent damage and fire on every hit; Goblin Chieftain rallies the whole team; the Facetaker's copy has his own health and damage, T2 mends 25 percent, T3 a second life; cards that evolve yours say so in caches, strongboxes and hoards (G.drawOffer); no gulls over the Styx; borrowed names changed and the SRD 5.1 credit at the foot of the encyclopedia.

## v0.9.127
New looks: the Evil Eye line is the Gallows Squid (js/eight/gallowsquid.js, js/watcher.js), the Psionic Horror the Mindspinner (js/eight/mindspinner.js), the Death Knight the Pallbearer (js/eight/pallbearer.js), the Glabrezu the Hellfarrier (js/eight/hellfarrier.js), the Brain Crawlers the Skull Hermits (js/eight/skullhermits.js); ids and gifts as before. The hydra winds its heads round large and flying prey (js/units/hydracoil.js); uncommon elven archers call hunting hawks (js/units/rangerhawk.js); the Brood Wyrm coils up, its acid comes from the mouth and eats armor (js/eight/broodwyrm.js); the Siege Mech has four close moves (js/eight/siegemech.js); throwers pull their weapon out of a victim within reach (js/battle.js, wounds by weapon and body in js/wounds.js); the Balor no longer bursts when slain. Balance: about 75 units at all tiers (js/balance.js REB127, HEAL_MAX), the species bonuses closer together (js/data.js TRAITS); work/BALANCE_NOTES.md.

## v0.9.128
Abilities round oneself reach long bodies again (api.gap: the Undefeated's Storm of Axes did nothing to a hydra); the Goblin King's goblins and archers and the King of the Undead's skeletons have the numbers of the goblins and skeletons one can buy (js/balance.js SUMMON_LIKE), one more a call; the Gallows Squid's every cast has a disintegration beam on its target; the final bosses' second forms have about three quarters of the first form's health (were 23 to 60 percent) and are stronger, aim 35 percent beaten without spells; first forms back to their old difficulty after the last balance update; the War-Blimp drops one goblin more.

## v0.9.129
Balance, last round of the big update: about 85 units at all tiers measured in mixed armies, one to one and species against species; species now win 43 to 57 percent against each other (28 to 70 before). The Goblin King is as strong as before with ordinary goblins: his call spurs every goblin on his side for 6 s, and each of his goblins that falls brings the next call nearer.

## v0.9.130
Late mimics have far less health than any final boss; the Hellfarrier really throws whoever he grabs; the Skull Hermits' leap takes half a second again; a Cyclops's den is easier; the Gallows Squid costs less to draw

## v0.9.131
The reroll turns the cards over as fast as the old flip (a third of a second); the Pallbearer walks in and fights with his sword; heavy new units' blows take as long as their weapons need; the Mindspinner's thread hooks its target

## v0.9.132
The Solar flies in with its greatsword where that does more (a crowd to cleave, more damage, or no choice); Elves step out of the way when they dodge

## v0.9.133
The Skull Hermits wear real skulls: hollow sockets, a nose, cheekbones and teeth; the crab's own eyes come out from under them

## v0.9.134
Blows land only where weapon and body really meet: short arms walk right up to the great ones; stomps, whirls, blasts and storms now catch a big body that they visibly reach; the Bounty Taker and the Coinheart Golem no longer run from a fight

## v0.9.135
Stage bosses of one stage are as hard as each other and every stage harder than the last; Summoner trait from two on, summoners made up for it; the Infernal Contract takes a life for a life; breaths strike once, not with every puff; webs fit the body; the Dragon Turtle fights where it landed; lines stay in until a cast; shots of whoever is turned away start behind his back; the Cannon Walker's shot leaves its gun; no more unit evolving with itself on a double tap

## v0.9.136
Final bosses stronger, above all their second forms: beaten in about 25 of 100 tests (it was 35)

## v0.9.137
Phoenix: a new attack and hybrid fighting; the Mindspinner takes puppets; big units tear flyers out of the sky; deaths, sliding and teeth fixed

## v0.9.138
The Balor fights with two burning blades: left, right and both by turns, and his Wrath is a storm of cuts

## v0.9.139
First battle: the two hints under the field no longer run into each other

## v0.9.140
Pirates on the Styx: their gangplanks, ropes and hooks lie in the river's own light

## v0.9.141
The Shambling Mound heals half as much as a boss; the 2-1 bosses are closer together; the camps fly the flags of the title screen

## v0.9.142
Five dragons with one body, winning about 60 %; the Orc Warlock flies and throws purple orbs; the Balor's hellfire instead of lightning; Snik's pocket watch; Loaded Dice in the arm wrestle; card odds and the price of mythics

## v0.9.143
- Crossings: the ships (js/sea.js ART.afloat, layer; js/sirens.js) are no longer pitched by shifting pixel columns (their seams ran through the hull like a wave): each is drawn large, turned as one piece and laid between two layers of the sea.
- Losing to the dragon turtle: a random unit is dragged under and gone (SEA.loot L.drowned; RN.canTake: never the only fighter); its card sinks on the loot screen.
- Shop: the lower row and all price tags hang higher (layout y2, priceTag), always 3 px and more over the UNITS / SPELLS plates; things of the lower row rise less when picked, so they don't cover the tags above.
- Spells: all damage x 0.9 (G.SPELL_DMG in js/spells.js); healing, buffs, stuns and summons unchanged.
- Orc Warlock: never flies off from a single foe; only a mob of two and more on him when he is hurt sends him up, and he stays just over their heads. tierMul .86/.9/.96 -> .875/.915/1.
- Shapeshifters: their class bonus gives 12 / 20 / 25 % health and 12 / 18 / 24 % damage in the new shape (was 25 / 40 / 50 % health).

## v0.9.144
- Reach: a blow lands only where the two PICTURES touch, at every angle (js/battle.js strikeAng: reach.js rows laid over each other in the views both are drawn in). Whoever stands where its weapon can't touch steps round (roundTo). Tool: work/reach/contact.js.
- Every creature lives somewhere (G.LANDS in js/bosswaves.js): armies, leaders, dens and packs only draw from those that fit the land; boss-wave escorts swapped where they didn't.
- Dragons by tier: wyrmlings below the other Tier 1 legendaries, Tier 2 level with them, Tier 3 as before (G.DRAGON_BODY, BREATH_POWER).
- Final bosses lose only half as much armour to acid spells (G.FINAL_MELT); Dissolution takes half of it, not all. Units' acid as before.
- Rare cards: a redder copper, both border styles.
- Snik: his two arms are one drawing and its mirror image; his hands lie thumb to thumb and slide along each other when he rubs them.

## v0.9.145
- Fire: a creature with flames under its body for two seconds catches fire, one in a lava pool at once (js/battle.js, T.isLava in js/terrain.js); those who mind fire walk round lava too.
- Buttons in a block that stands lower on the screen (chests, hoards, sea loot, tall screens) press down and light up again (G.blockY: js/ui.js midBlock / shiftBlock, js/core.js btnState).
- The kraken's coil squeezes in four beats instead of hurting sixty times a second (the buzzing clank and the flinching are gone; same damage).

## v0.9.146
- The Minotaur charges horns first: head down over running legs, weapon trailing, and a toss of the head as it strikes (BLOW.gore in js/units/giants.js, goreAt in js/eight.js, u._gore in js/units/beasts.js).
- The Old Goblin's Coin: once the coin is down he shows how he takes it, as the words say: scowls and shoves the purse over, cackles and rakes the coins in, holds a relic out grudgingly, turns out an empty sack (a moth in it), or grins toothlessly at your relic and tucks it away (js/events.js drawGoblinCamp).
- The contact rule of v0.9.144 reckoned about four times faster (js/battle.js strikeAng, girth).

## v0.9.147
Packs that hold an epic, legendary or mythic open with a glow, rays and sparkles in that rarity's color. After a sea fight or fishing, with a full army, you can sell a card right there to make room for the one you want. The dragon turtle rears its head back, opens its jaws and breathes its steam out of its mouth.

## v0.9.148
Fighters with a weapon in each hand keep both of them ready in front: the Minotaur and Skeleton Minotaur no longer carry the second axe behind their back, the Shadowblade and the goblins no longer fling the second blade out behind them, and at Tier 3 the Minotaur charges with both axes held low under his horns.

## v0.9.149
The Thorn Mother folds up like a bud and is drawn smoothly down through an opening in the earth, her roots slipping in after her, and unfolds again as she comes up. Balor, Pit Fiend, Horned Devil, Imp and Wyrmfiend beat their wings down past their side when they fly sideways. Nobody is hurt any more once a fight is decided: fire, poison and acid go out. The Cathedral of Bones is called Cathedral on its card.

## v0.9.150
Mana works differently for everybody: a unit fills its ability by striking, slowly over time, and by being hurt. Fighters and tanks get more from being hurt, archers and casters more from their shots. Goblins the Goblin King calls up no longer feed the abilities of whoever cuts them down, and their deaths no longer hurry his next call. New rare Beast: the Giant Eagle, which carries man-sized enemies up and drops them on their friends; dragons, wyverns, the Chimera and the Roc do so too. The great ones tear the wings off Horned Devils, Wyrmfiends, Wyrmsworn, eagles and any other flyer their next blow would kill. The Giant Ape is now the Goreback, redrawn in blood red, broader, without the lump on his chest. The five great dragons have new wings and faces at every tier. The Water Elemental rises out of a pool that lies flat on the ground and flows.

## v0.9.151
**Seized, not drawn in** (user, 27 Dec 09:09): whoever takes hold of somebody has to get its hand (claws, jaws) to him first. js/battle.js G.REACHING, reachFor / handTick (`u.rch`): it steps up with the arm going out, the fist closes where he is (G.HANDS in js/reach.js: where the fist is in every picture of the grab, measured by work/hands/gen.js), a tug, and he goes up in it by what it took hold of (g.up, g.hx); a miss is possible. Dragons, eagles and the Roc come down with their claws on him and carry him by them (clawAt); jaws lunge; the leap out of the sky steers to the flyer, and Goreback brings it down between his raised fists. Winged demons come down to a ground victim before they rise with him.
**Miasmar's flock lives** (user, 27 Dec 09:25, a film): G.SHROUD: his flies lie thick over the risen for their first 2.5 s on their feet (85 % of every blow lost, none over a tenth of their health, thinning out over 1.5 s; nothing swallows them). His second form a touch weaker for it.

## v0.9.152
**Seizing and tearing, smoother** (user, 27 Dec 09:39: "Make the grab and rip wings off animation look a bit smoother ... Keep it a similar speed though"): js/props.js G.Hold: a pose has a way into it (`in`) and out of it (`out`) for every body, the lift goes in twentieths; the tearing (G.TEAR pull .13, let .4, end .58; torn()) draws him in between both hands while his wings open, strains further and further, flies apart in six steps, and the arms sink as the wings sail off from just where they were (js/battle.js tearFx).
**Hands** (user, 27 Dec 09:47: "Ensure hand animations are proper when grabbing"): the fingers are spread while the hand goes out (`op`) and shut round him once it has him (G.Hold.shut), for the four-armed one, Goreback, the Dawn Keeper's hermit, the chain queen, Vharzul, Miasmar and the siege mech as well; the fists lie over the wings they tear (G.Props.fistsOver). Whoever is held no longer turns see-through when his grabber is hit (js/fx.js).

## v0.9.153
**Special packs** (user, 27 Dec 10:01: "Lets change the special card pack opening color to come out of the pack rather than surrounding it. Also make it a little more subtle"): js/ui.js PackScene wells(): a soft fan of the rarity's color with a few narrow, swaying rays rises from between the lips of the pack and nowhere else, behind the front lip; fewer and smaller stars, all of them out of the mouth; no bloom and no wheel of rays round the pack any more.
**The map's chest** (user, 27 Dec 10:03: "Simplify the chest icon node a tiny bit to match the others more"): a 16 x 16 mark of its own (js/art.js icon 'lonechest'): oak, two iron straps, a brass lock.

## v0.9.154
- Goblin King: Frenzy no longer piles up on itself (his archers shot in every frame), royal archers shoot at most twice a second, fewer goblins (3 / 4 / 4 a call, 0 / 1 / 1 archers, at most 5 / 7 / 8 at once); his horn makes every goblin hit harder and everyone else strike faster.
- Bounties (js/bounty.js): every beast's den shows the price on the beast's head on the map; after the win you try to tame it (75%, legendary 50%) or claim the bounty (gold by rarity, tier and strength, sometimes a gem). With the Tamer's Whistle, or a druid in the fight, taming never fails.
- King of the Undead: the Tier 3 skeleton dragon is as strong as a young (Tier 2) dragon; he himself has a little less health.
- Dragons: no more lines in the colour of their breath on their faces; the green and the black dragon have thinner, sharper snouts.

## v0.9.155
- Dragons fly wider breath runs (js/battle.js G.BREATH_RUN): past the enemy line, round, and back with the flame lit all the way; 55 mana instead of 70. The flame burns longer and comes sooner, and is less fierce for it (js/balance.js BREATH_POWER). The same for the chimera and the skeleton dragon.
- The five dragons' heads: a hollow bridge and a nose raised over the nostrils, small spines on the brow, a hooked upper lip, a barb at the chin; the pale line along the lip is gone. The grown ones' cards show the whole snout.

## v0.9.156
- The five dragons' mouths have depth (js/eight/drakes.js mouthOf): two curved lips with the dark of the mouth between them, the corner drawn up; teeth are whole little wedges that move with the head as one row, in every animation and from the front too.
- The white dragon has its long even snout back.

## v0.9.157
- The old blue dragon's second horn stands up behind the first, short and thick at the root, like a bull rhino's (js/eight/drakes.js headGear).

## v0.9.158
- The dragons' closed mouths look closed: a dark seam and the lower lip in shadow, in the colour of their own skin; the red inside only shows once the jaws open (js/eight/drakes.js mouthOf).

## v0.9.159
The story. A Demon Emperor holds every land from the forest to the Throne of Ash: a new prologue shows them on their throne, once per save (and again, a little different, after every run you win). You take the land back stage by stage: your flag now stands on every place you have taken on the map, the enemy's over the stage's boss, and each cleared stage has a line of its own about the march. The final boss is the Demon Emperor or Empress. Look closely at their castle: battered flags just like yours, a split shield and a helm lie before the wall, and more of them hang on the towers. Your own flag wears out on the way too, the last lord knows it, and Snik has seen armies like yours before. After the final battle there is a new ending on the throne, before the Hall of Fame.

## v0.9.160
All four final bosses, in both of their forms, wear the emperor's crown: the very same battered one that waits on the throne and that you put on at the end (one point snapped off, one bent outward, a stone missing, the gold gone dull). And it is the dark of the hells that makes an emperor: it pours out of the throne in the prologue, leaves the slain boss on the last battlefield and creeps into your camp, and in the ending it gets into you over a hundred years on the throne, until you are what you came to slay. A few of the lines on the march hint at it as well.

## v0.9.161
Balance, on the enemy's side only. The final bosses go by your team now: with a species at its highest bonus and a few Tier 3 epics, a Tier 2 legendary or better, you can beat them; a mixed bag of cards can't, unless it holds two or more Tier 3 legendaries or mythics. For that they are lighter, but the crown spreads dread: units without a trait bonus deal up to 45% less damage to its wearer and take up to 45% more. The four are as hard as one another. The stage bosses on the way are fairer to a team that is growing into its comp (the Spider Queen's brood in 2-1, the Bone Tide and the Night Court in 3-1 most of all), and so are legendary beasts in their dens. The ending: the crown rises to meet your hand, all its power within your grasp, before the dark of the hells gets into you; and after the Hall of Fame there is a last word from the throne, with a button to share the game. The WANTED posters show the beast's face close up.

## v0.9.162
A guide for the first run (js/guide.js): Nib, a little goblin under a propeller beanie, flies in at the free starter pack, points at things and explains them, twenty short steps in all: the pack, a card's flag, how details are opened (press and hold, right-click; a console's button is prepared), team size, what empty slots and unused spells pay, placing units, the pay and interest, the shop and merging, species and classes, team comps, the map and its places (battle, fortress, beast's den, random event, boss). It can be refused at the start or skipped at any step; players with a save or a finished run are left alone; the title's settings bring him back for the next run.

## v0.9.163
Sound on iPhones (js/sound.js). The effects and the music only asked the browser for sound as a finger came down, which an iPhone doesn't count (only a finger that is lifted), they fell silent with the ring switch, and nothing woke them after a call or another app ("interrupted"), or when the context said it ran and its clock stood still. Now one keeper wakes both at every touch that counts, tells the phone that the game is there to play (navigator.audioSession, or a silent <audio> before iOS 16.4) as long as the music is on, and gives them new contexts when the old ones won't wake; the music goes on from the bar it was in. With the music off the player's own music is left alone, and the ring switch counts for the effects; the settings say so, and say when a device holds the sound back. What had to be started anew is noted on the page behind the version number. Also: Nib's frame no longer cuts the line under the team size.

## v0.9.164
A den beast's details (js/bounty.js row): the bounty and the chance to tame stand on two small scraps of parchment, torn on every side and only as wide as their words, instead of one bar across the whole page. Where there is little room the gem's name is shortened first; the chance to tame is always shown.

## v0.9.165
HOTFIX: since v0.9.161 every damage spell of the player did nothing (js/battle.js damage(): the dread of the crown asked the spell for its unit). All 44 spells are now cast on all nine lands before each release (work/spellcheck.js). A timed effect begun by another one in the middle of a step is no longer forgotten (js/battle.js update): Blight's poison clouds appear at last.
The map (js/ui.js MapScene): a taken place is dark and carries a small flat sign with our flag over the icon of what stood there, no pole and no wind; no flag on the boss; a den's bounty hangs on the lower rim of its node.

## v0.9.166
Enemies have the stats of their cards (js/run.js, js/battle.js): the leaders of battles, fortresses and ambushes no longer get 25% more health and 15% more attack, a den's beast no more than its card says; what an enemy has beyond that comes from the traits its side has together, and armies lean to kin (G.FOE_COMP). Only bosses have numbers of their own, and of a stage's boss wave only the boss himself.
Every hard fight measured with the same teams (work/comp/jobs4.js): stage bosses get harder one by one up to the final boss, the waves of one stage are as hard as one another; fortresses and beast dens are as hard as each other, a little less than the stage's boss. A beast that is stronger than the boss of its stage (a legendary one in the first five stages) waits alone.
A den's bounty hangs on the rim of its node wherever it covers no other node, no other bounty and not the board's edge (js/ui.js hang).

## v0.9.167
The intro now shows this run's final boss as a dark silhouette with glowing red eyes that the darkness pours out of. There is a Skip button in the intro. Plants that die to a far too hard hit now burst apart like other creatures, with sap, seeds, spores and petals instead of blood. The wanted poster after a beast battle is the same torn parchment as the bounty on the map. The blue flag sits in the middle of the nodes you took.

## v0.9.168
The final boss in the intro now looks at you with his own eyes: the very pixels they are painted with in battle, turned to embers, so they are as slanted and as many as his (the Mother of Dragons looks with all three heads). A Clear button beside the menu button takes all your units back into your hand before a fight.

## v0.9.169
The flag on the places you took is finished on its left side too, hemmed in gold and outlined, lies in a soft wave and sits a little further to the right. The Drunk Dwarf and the Plague Village tell you how much gold you have, like the other events that ask for some.

## v0.9.170
The cave that beasts without a hideout of their own wait at is repainted: great boulders under a heavy slab, a black mouth with eyes in it, claw marks, gnawed bones, and each land's own touch. The Berserker's Whirlwind cuts all the way round instead of in one first blow. A right click (PC) puts a picked spell down again. The chests that rattle do so as far to the left as to the right. The camp you start from is a blue tent without a flag. Gems on a bounty's tag are drawn in its own pixels. Treasure on the map no longer explains itself.

## v0.9.171
The intro plays before every new run. The Clear button sits right above the UNITS plate. The King of the Undead and the Lich strike with a thin beam of light instead of an orb; at tier 2 he is the Emperor, at tier 3 the Tyrant of the Undead. In the ending the red eyes stay on your units as they hop and fly. Balance: the Pallbearer reaches further with his whirl and his burst of light, the Goblin War-Blimp is weaker at tier 1 and stronger as the Dread-Zeppelin; the bosses of the Long Wake and the Bone Tide are adjusted to it.

## v0.9.172
In the last picture of the ending the new emperor comes apart into a mass of darkness and purple souls that keeps flowing from one emperor's shape into another's. The four final bosses are equally strong now, all like Vexhara, and their cards show their real numbers. Shapeshifters' descriptions have a small plus that shows their other shape, and in a fight they show the shape they are in; they can't be swallowed whole any more: they burst out transformed. The Dragonkin has 25 / 30 / 35 % armor. Packs look the same in light graphics as in full. A treasure on the map just says Treasure.

## v0.9.173
Aberrations can drain the mana of one and the same enemy for 3 seconds at most, until it has cast its ability; they have a little more health and attack for it. The Dragonkin reaches much further with his staff, strikes what flies over him and stays on the move. The forest battlefields have the same grass border at the top as at the bottom. On the map the place you have just been to is greyed out like the others.

## v0.9.174
A new relic, Snik's Spare Plank ($20): merchants put 5 cards on their top shelf instead of 4, and rerolls bring 5. The Kobold Slingers have more health and hold their own one to one at every tier. The Dragonkin is full size from the moment he transforms. The Clear button sits closer to your units.

## v0.9.175
Great creatures turn as they tear a flyer's wings off: a fist on each wing, in clear view from every side, and it runs more smoothly.
Phoenix Flight is a great living firebird now, with beating flame wings, a long burning train and eyes of fire; more splendid with each tier.
When a final boss comes back, he gets to his feet again where he fell, instead of rising out of the ground.
Music: the throne of the demon emperor-empress is ominous, the ending's victory theme slowly turns dark, and sea crossings, fishing, the dragon turtle, pirates, the kraken and the sirens have music of their own.
The cards lie neatly inside the inventory box, clear of its frame; Sell sits right on the picked card and never covers Take, Next Round or a price.
Giants: +25% damage (+50% at the third level) to an enemy that stands alone, and a little less extra health for it: +22 / 40 / 58%.
Horned Devil much stronger, Hellhound Rider weaker from Tier 2 on, the Giant Eagle easier in its den, the Fourfist quicker with whoever it picks up. Goblin Bombers have no class any more. Two Aberrations are enough for better odds of their legendary.
The skull gate of the bone castles is new. The Tier 3 Minotaur's axes are smaller. No more eyes in the beasts' caves. The crown of bones grows with the Dragon Hermit when he changes.
A place just taken is greyed out under its flag on the map, a beaten boss too. Gold is counted 20% faster. Elves dodge or weave. Even letters on the stats screen's buttons, the team flag in the middle of its box.

## v0.9.176
- Mage trait now goes 2 - 3 - 4, with a new third level: every spell a Mage casts gives the other Mages mana. Single Mages are as strong as before; Wyrmfiend and Mandrake are stronger.
- Enemy armies get every level of every team trait too, the third included.
- Colorblind modes redone: look-alike colors are pulled apart across the whole game, every unit has an outline showing whose side it is on, and each rarity has its own gem shape. The settings show a small preview.
- The bone castle has a new gatehouse: a huge human skull carved into the fortress wall.
- After the final boss falls, the souls rise out of the body and drift apart in the air.
- 23 older spell cards, Battle Hymn first, redrawn with light and shade.
- Chosen packs and relics have the same clean white edge as cards, and relic art keeps its proportions when picked up or held.
- Black dragon wyrmling: fuller, longer snout and smaller horns.
- Briar Mother's death no longer flickers.
- Only units of an ogre's size and up leave heavy, muddy tracks.
- Nib, the tutorial goblin, now looks like the goblins in the game, two big teeth and all. The tutorial no longer gets stuck when you hold a card, shows you team traits, and explains the controls for touch or mouse, whichever you use.
- Orc Warlock: his orbs always reach their mark, he can't be pushed or stunned out of Soul Drain, and if it is cut short he keeps the mana for the rest. A little less health and attack for it.
- Kobold Slingers, Goblin Slingers and Skeleton Archers hit about 12% less hard at Tier 3 and last a little longer.
- The unit and spell counters stay put when you pick a card to sell.
- Beast dens no longer stand in the middle of the fight: every cave and hideout is built into a wall at the edge of the field, like the fortresses, so your units have room to move and kite.
- Castles fly the very flag of the rival camps, the one from the title screen.
- The legendary orc's cards now say Pit Champion, Breaker and Undefeated.
- Trophy Rack: +$5 after every won battle (was $4).

## v0.9.177
- The cave in beast fights is new: one natural cliff down the edge of the field with a deep, dark mouth under a stone slab, real light and shadow, and its own touch in every land (ivy, icicles, glowing caps, ember cracks).
- The Goblin War-Blimp now goes down like a blimp: holes tear open, gas streams out, it sinks nose first and the slack bag settles over the gondola. Only an overkill still blows it apart.
- Each element now has its own job, and all five are worth about the same. Fire only burns, but burns hardest. Poison burns less and slows (moves and attacks 20 to 30% slower). Acid burns least and eats half the armor, instead of slowing. Frost slows and freezes. Lightning stuns, but the same enemy only every 2 seconds, and halves its mana.
- Spider Queen: far too strong one on one, now fair there and in team fights. Less venom in her bite, flyers stay down for less long, and her webs burst over those beside her target.
- Goblin War-Blimp: fewer blowouts either way. It flies twice as fast, so shooters no longer win before it arrives; weapons and rocks hurled from below tear its bag, arrows less so; badly hurt it sinks until any blade can reach it.
- Storm Giant: he fights at the full length of his trident with new two-handed blows: a thrust with a long step in, a stab down at small foes, a thrust up at flyers and a sweep all round, with lightning gathering on the points. Tier 3 is stronger.
- Nib: new head, teeth under the lip, better arms, a cap with a brim, smoother lines, the highlight box sits on the banner, and cards behind his box no longer react. He also shows you the booster packs. Big gamba!
- Sandbox: pick the battle speed before the fight; speed, pause and the clock sit where they do in a run.
- Forest: the trees reach further back, without the bare strip behind them.
- The team size bar is cut into even parts at any size.
- Haste has its wings on the side of the boot, sweeping back, and all spell pictures stand higher on their cards.

## v0.9.178
- Whatever is frozen solid or turned to stone stands completely still: no breathing, no wing beats, no steps, no swaying, no spinning propellers. It holds the pose it was caught in and goes on from there.
- Flying units that are frozen solid or turned to stone fall out of the sky and stay on the ground until it is over, all of them: dragons, angels, floating ghosts, the blimp and the gyrocopter too.

## v0.9.179
- Flyers frozen or turned to stone with their wings down now lie on the ground with the wing spread beside them, instead of standing propped on a wing tip.

## v0.9.180
- Sea voyages (pirates, merfolk, dragon turtle, sirens) pay about 25% less gold. What you fish up is worth the same as before.
- The Rotten Bridge: the ferryman never asks more than $15.
- The Cursed Shrine: whoever takes the relic starts the next battle at 75% health (was 80%).

## v0.9.181
- Fourfist: Tier 3 (Quarry King) has 3% more health and attack, so it holds up as well as his first two tiers. Those were fine as they are.

## v0.9.182
- A creature that grabs somebody further off now really walks up to him, step by step, and only then puts out its hand (or its jaws): no more gliding with its feet still. That goes for every creature that grabs: giants, trolls, ogres, Ents, Fourfist, the Siege Mech, owlbears, dragons and the rest. Fourfist, the Storm Giant and the Ent hit a touch harder, so the walk doesn't cost them any strength.
- The Colossus moves like the weight he is: five different hammer blows instead of one, a Titan Slam he gathers for, stretches into and brings down on one knee, a heavy tread, a guard before the battle and a death of his own.
- A Phoenix whose wings are torn off burns up between the fists and rises again, as long as it has a rebirth left.
- Goblin King: the cord on his staff no longer hangs in the air after he throws it, and the staff flies with its ram's skull on.
- Shorter texts for the Goblin King's Royal Summons and for Raise Dead.

## v0.9.183
- The charm on the Goblin King's staff hangs on its cord as it should: with every swing, throw or turn the cord was drawn out to ten times its length for a moment, like a second stick. The Plague Bearer's censer and the Wraith's lantern had a touch of the same.
- Storm Giant: he no longer changes from one trident blow into another halfway through when he starts to walk.

## v0.9.184
- You can hold 2 spells now instead of 3, and 3 instead of 4 with the Bandolier. A run that already holds more keeps them.
- Haste: the winged boot on the card is there in full, toe and all, and stands in the middle of its picture.

## v0.9.185
- The Sell button hovers a little higher, clear over the card and its crest.

## v0.9.186
- The line in the opening story about the emperor's eyes now reads: Under their rule, the land has become corrupted.

## v0.9.187
- The team size bar is one smooth bar now, without any lines in it: in the shop, on the map, in the warband and before a battle.

## v0.9.188
- The opening story: the dark energy circles round the final boss now, behind and before him, and some of it lets go and floats away. It no longer pours out of his eyes.
- In a fight, how many still stand on both sides is shown to the left of the stage, and the gold your money units have gathered to the right of it.
- Castles: no more dark lines from the gate's towers down through the walls.
- Packs: the light round the cards stays calm. It comes up softly as a card lands and hardly changes after that, the light that sweeps over the finest cards has soft edges, and a tap that skips ahead no longer makes the pack and its light vanish at a stroke.

## v0.9.189
- The old goblin with the coin has a proper arm now: after the flip it stays in one piece, shoulder, elbow, sleeve and hand, and he rakes your coins in with smooth strokes.
- The skulls beside bosses and minibosses are clean: no dark lines through them at any zoom, and a dark edge that follows the skull instead of a black box.

## v0.9.190
- The last world's fortresses are harder (3-1 and 3-3), and its random battles are easier (3-2 and 3-3, a little at 3-1): a fortress is always the harder fight now, and stays below the floor's boss.
- The extra chance to find copies of your own units is 5 % instead of 7 %, the same for your legendary; your spells' extra chance is down by the same share.
- Beast fights pay no gems any more; their gold is up by 15 %, rounded up.
- The Sell button on a shop card sits a little higher.
- The teeth of the Goblin Chieftain's skull cap have the shade of the skull, so his eyes stand out.

## v0.9.191
- The old goblin's coin flip: you win or lose as much as you carry, at most $100 either way (it was at most $50 won, and everything lost).

## v0.9.192
- The Sell button sits lower again: its foot just touches the white edge of the picked card.

## v0.9.193
- New '?' event, The Orc's Dice: $10 on Gorzug's drum and two dice. No seven and your pot grows to 1.2 times what it was; roll again as often as you dare, or take it. A seven takes all of it.
- For now every '?' on the map is this event, for testing (G.ONLY_EVENT in js/events.js; null brings all the others back with their usual chances).
- 3-3 battles are tougher than 3-2 battles again: 3-2 a little easier, 3-3 harder, still well below the 3-3 fortress.

## v0.9.194
- The Orc's Dice: Gorzug holds his arm still and rocks the cup in his hand, and the dice are a little smaller.

## v0.9.195
- The Orc's Dice: you play for $20, or for all you have if that is less, and every win makes the pot 1.2 times what it was, rounded up. Gorzug's hands are the same size, the scar on his cheek is gone and his right tusk is of gold.
- Units that go after a foe with fire or lava in between work out the whole way round and keep to it: no more turning back halfway or stepping to and fro.
- The Wandering Healer's blessing is half as strong again and more: +25 % attack and +15 armor for your next battle (was +15 % and +10), for the same $8.

## v0.9.196
- The Orc's Dice: the dice slide out of the mouth of the cup, one behind the other, tumble and come to rest without a jump, and the cup is drawn back out of their way.

## v0.9.197
- The Orc's Dice: Gorzug has no small teeth beside his gold tusk any more.

## v0.9.198
- All the '?' events are back with their usual chances, and The Orc's Dice is one of them, as frequent as the Trickster's cards or the Drunk Dwarf (about 1 in 18).

## v0.9.199
- The Orc's Dice: with $60 or more, half of your gold (rounded up) goes on the drum instead of $20.

## v0.9.200
- Easier on the battery: where the game only waits for you (map, shop, setting up a fight, events, packs) a fast screen gets 60 pictures a second instead of 120 a few seconds after your last touch, and all of them again the moment you touch it. Fights always run at full speed
- Easier on the battery: the music is no longer built anew note by note all the time; each note is made once and used again. It sounds the same
- Easier on the battery: every picture is lighter to draw, on every screen, and music or sound that is switched off no longer runs unheard
- Sister Maren, the wandering healer, only appears right before a fortress or a stage boss, and never before the final boss

## v0.9.201
- New in the settings on phones and tablets: Battery saver. It is off until you switch it on; then fights and everything else run at 60 pictures a second at most, and at 30 where the game only waits for you

## v0.9.202
- Fixed: on phones and tablets with light graphics, card packs were black (since v0.9.200)

## v0.9.203
- In the shop, the words on Buy are now as large as the ones on Sell

## v0.9.204
- Goblin Pickpockets no longer run back and forth doing nothing: they still run when someone comes for them, but as soon as a foe is busy with somebody else they slip round behind it and stab
- Units that both shoot and strike by hand now all weigh every foe and pick the attack that does more, as the Solar does
- Magic packs cost $1 less, and at the ordinary merchant about 40% of the booster packs are magic ones, 60% creature packs. Relic packs are as rare as before
- With Loaded Dice a beast is tamed 85% of the time (a legendary one 63%, as before)
- The skull on the boss's place on the map and on your fallen cards has teeth
- Taking in the deserter raises our own blue flag with the crossed swords

## v0.9.205
- New attack moves for nearly every unit: simple ones have two or three ways to strike, rarer ones more, and each is used when it makes sense (a low swing at a small foe, a finishing blow, a sweep into a crowd, a snap up at a flyer)
- Abilities have a movement of their own: roars, war cries, spells, leaps, breath and slams
- Blows and shots land exactly when the picture shows them landing
- The Specter has a wispy, smoke-like head
- The wolves' howl can be heard again
- Balance: a few casters and brutes hit slightly harder to make up for the new blow times; the Phoenix and the Pit Fiend hit about 4-5% softer

## v0.9.206
- Colorblind modes no longer freeze the game when you switch: pictures change color as they are shown. Their descriptions are short and no longer overlap
- Music is quieter compared to the sound effects, most of all when both are set low
- Beast dens: every beast has exactly its card's stats, plus what the traits of its pack give. Their packs were adjusted so that dens are about as hard as before
- Cards in your inventory are a little bigger
- Heavy units no longer throw sturdy ones like the Pallbearer off their feet with every hit, and nobody loses his own swing to a push
- The Wyvern's Tail Sting: it hangs before its target and hits as the stinger goes in
- The Balor's fiery swipe no longer cuts across his own body from the side
- Smoother fights when you meet the same units again
- Nib's teeth stay in front of his arm, and he has a new line about booster packs
- The orc's dice game: green rolls on, red leaves

## v0.9.207
- Beast dens in 1-1: every epic beast, the Cyclops too, and the rare legendary ones can show up there again, always alone

## v0.9.208
- In a battle, the details of a card in your inventory are those of its unit on the field: its health right now, its buffs and its shape
- Beast dens: any rare beast, the Hill Giant too, can wait in the very first den

## v0.9.209
- Late fights run smoother: unit pictures are now painted by two or three helper threads on phones and computers with cores to spare, and none is painted in the middle of a fight's frame any more
- Hydra heads growing back and skeletons being raised no longer hold the screen up
- Fortresses are never harder than their boss: legendary leaders are Tier 1 in all of world 2, epic leaders come from 1-3 on, and the strongest armies are trimmed while the weakest got a little stronger
- Our ship flies our own flag with the crossed swords, on the mast, the stern and the mainsail; its bow and foredeck are redrawn so that nothing overlaps or pokes through
- Balor's wave of fire burns everyone it reaches, also those further off (65 % of the harm up close)
- Goblin Siege Mech: its shells are iron balls that fit the barrels and leave from both cannons; the Broadside fires them two by two
- Arm wrestling: the two hands are a proper grip now, and the arms lean with it
- Tier 3 Owlbear wears nothing on its head any more; its Maul is a real one: it rears, screeches and rakes left, right and down with both paws
- Sandbox: mythics have their one tier only

## v0.9.210
- Blows land on whoever they are meant for: stamps, ground hammers and low sweeps are only used on foes that are really low, and the plain blows of orcs, apes, giants, minotaurs, ents and others meet a body, not the ground
- Basilisk: it bites at the height and distance its foe stands at, and when it is mobbed it sweeps its tail through them all
- Basilisk and Brood Wyrm no longer shudder between coil and crawl when they only shift a little: they stay coiled until they really set off
- Solar: attack -10 %, health -3 % (it beat the other mythics in three fights of four)
- Eagle Knight: Tier 2 a little stronger, Tier 3 a little weaker, less splash damage from its Diving Lance
- Giant Eagle: Tier 2 a little weaker, Tier 3 (King of the Peaks) a little stronger

## v0.9.211
- The Frost Jarl, the Pallbearer of the Long Wake and the Foundry's fire giant are Tier 3 now; the other bosses of 2-2 and 2-3 are evened out with them.
- The Night Court has a Tier 3 Pallbearer beside its Tier 3 vampire; the other bosses of 3-1 are evened out.
- Final bosses no longer weaken teams without a bonus: they are simply stronger. Their second forms have at least 25 % more health, and all four are about equally hard.
- Every final boss has a fixed court of its own kind: Undead for Miasmar, Constructs for Vharzul, Demons for Vexhara, dragons for Omvara, who wears the crown of bones. Miasmar counts as Undead, Vharzul as a Construct.
- Final bosses stand in full view before the fight, speak during it again, and a few dark souls still circle round them.
- Omvara's underbelly is clean and plated like the other dragons'.
- Fortresses are hard, but no longer harder than their floor's boss on average; random battles of world 2 are a little easier than its fortresses.
- Sandbox: both teams' traits are shown, before and during the battle.
- The Brood Wyrm's bite is aimed at its foe: low at small ones, high at tall ones.

## v0.9.212
- Animation love for the final bosses: Miasmar, Vharzul, Vexhara and Omvara choose their blows by the moment, in both forms, and every ability has a movement of its own.
- The same for the foes only you meet (pirates, merfolk, the kraken, the siren, mimics, worgs, rats ...), for summons, which climb, fall or grow into the fight, and for shapeshifters, who really change shape. Riders tumble off their dead mounts.
- The dragon turtle is painted anew: a true dragon's head with separate fangs, a domed shell, webbed claws, and an old anchor at Tier 3.
- Beat the dragon turtle and you choose: tame it (it always works) or loot what it has swallowed. Once tamed, dragon turtles turn up in shops and boosters for the rest of the run.
- The stats screen shows damage by its kind: grey for blows, orange for fire, and so on, mixed in one bar.
- Hawk Riders shoot much harder, but fall sooner.
- The Balor flies a little faster and no longer picks anybody up.
- Fixed: pausing in the very moment a battle ended stopped it for good.
- A mythic's card no longer says that mythics are unique.

## v0.9.213
- The Roc is the Roc Rider now (Roc Rider, Roc Captain, Storm Rider): a high elf in silver and gold rides it with twin shortswords and strikes along with the bird. When the roc falls, he drops to the ground and fights on with both blades.
- Shop: the Reroll and Next Round buttons stand clear of the frame.
- A Tier 2 or 3 dragon turtle takes as much of your team as other legendaries do.

## v0.9.214
- Seen from behind, the arms and weapons of winged units stay under their wings: the Balor, the Pit Fiend, angels, riders, imps and the others.
- The Balor's hellfire goes for the back line: it bursts up under archers, casters and healers first, the dearest of them before the rest.
- The Solar's Slaying Ray hits less hard and comes a little later.
- Nobody heals any more once a battle is decided.
- At the end of the story the angels' wings turn black as your army's eyes turn red.

## v0.9.215
- Gorgebloom has a little less health and bites and spits less hard: it is as strong as the other mythics now.
- Vexhara's whip stays under her wing when she lashes out with her back to you.

## v0.9.216
- Species bonuses rebalanced: with a finished team of six and no spells, every species now wins about 60% of its fights against the final bosses (before: from 0% for Giants to 83% for Goblins). Stronger: Giants, Demons, Constructs, Aberrations, Elves, Beasts, Dragonkind, Plants, Orcs. Gentler: Goblins, Humans, Angels, Undead. Every bonus's panel shows its new numbers.
- Constructs reach their bonus with 2, 3 and 5 units (was 2, 4 and 6).
- Ranger and Marksman have three levels, with 2, 3 and 4 units. Four Rangers ignore half the armor of far targets; every fourth shot of four Marksmen is a critical hit.
- Support has a third level with 3 units: +22% attack speed, +10 armor and 15% more mana for everyone near.
- The four final bosses are equally hard again, and the lesser guards beside them are Tier 2. The bosses of the other stages were levelled to the new bonuses.
- Giant Spiders fight like small Spider Queens: webs from afar that slow their target and pull flyers down for a moment, a venomous bite up close.
- Roc Rider: his swords rest on his back while he lies low between the wings and lets the roc fight; on foot he draws them and has moves of his own. He is stronger, the roc has 3 less armor.
- Riders show a plus on their card like shapeshifters: tap it for their numbers on foot.
- The health bar of a rider who has lost his mount fits his size.

## v0.9.217
- With a mouse, the plus on the details of a shapeshifter or a rider can be reached and clicked while you hover over the card: it shows the stats of its other form, and the plus goes back. On a phone the plus is easier to hit with a finger.
- Spectre: its Banshee Wail now also strikes its target and everyone beside it (seven wails in ten used to hit nobody). A little less health and attack in return: its duels stay even, and it holds its own in armies.

## v0.9.218
- Tank and Assassin have three levels with 2, 3 and 4 units. Four Tanks also take 20% less damage below half health; four Assassins follow every kill with another backstab.
- The plus on a shapeshifter's or rider's details now shows its other form with everything your team's bonuses and relics give it.
- Ability damage checked for every unit: poison, burning and acid from abilities and bites now grow with attack bonuses, too, and riders and shapeshifters keep a blessing when they change form.
- The Facetaker is less of a threat to teams with a mythic (its copy of one has 65% of its own strength), and a crowned Dragon Hermit no longer more than doubles as a dragon.
- If the only unit you have is too large for your team, you can play it anyway: it fills the team.
- A Tier 3 Coinheart Golem is paid in full: the limit for one fight is $23, $25 and $27 by world.
- Spectre: one purple for its whole face, no pale patch with a hard edge.
- Cards in the shop no longer say why they can't be bought; you are told when you try.
- Battle stats: title, buttons, numbers and the colour key stand clear of the frame, with a little more width for the bars.
- Menu: always the same layout, Resume beside Encyclopedia and Main Menu under them, and no buttons touching each other.
- Plague Bearer and Necromancer: two eyes, from every side.
- New icon without the gold border. (An installed app may keep the old one until the phone refreshes it.)
- Lose with a spell you never cast, and you will hear about it.

## v0.9.219
- Spells of the same rarity are now about equally worth their slot. Acid Geyser hits clearly softer than Fireball, and spells that also stun, slow, freeze or melt armor do less damage than those that only do damage.
- Healing spells: a fixed amount plus 10% of a unit's health, with a ceiling per unit, so tanky units no longer get several times what others do.
- Stronger: Stoneskin, Haste, Hex, War Drums, Venom Spit, Serpents' Nest, Ball Lightning (leaps on to a second enemy), Firestorm (aimed at enemies), Plague Swarm, Time Warp and Tier 1 summons.
- Softer: Meteor, Lightning Strike, Earthquake, Caustic Tide, Skybreaker, Divine Judgment, Dissolution, Corrosive Rain, Frozen Ground, Acid Flask.
- The team size bar in the shop and warband shows how much of your team your units take, in the bar itself; the bar before a battle is thicker as well.
- The glowing eyes of Vharzul, Vexhara and Omvara keep their shape and only move with the head.

## v0.9.220
- Goblins: more of their strength is in the trait now. Attack speed +10 / 16 / 22% (was 8 / 9 / 10), a stronger frenzy, and bombs that hit twice as hard.
- The Goblin King's call gives your other goblins less than his own court; the Chieftain's rally and the Shamans' healing give the team less, but both are tougher at Tier 2 and 3.
- Dragon Turtle: a smaller head, a proper anchor stuck in its shell at Tier 3, and a stronger steam breath as a tamed unit.

## v0.9.221
- Goblins now reach their trait's levels with 2 / 4 / 6 units (was 2 / 3 / 5), and it gives more: +15 / 22 / 30% attack speed, with frenzy from 4 on and bombs at 6. The Goblin King's call gives other goblins less in return.
- Goblin Stomper: more health and attack at every tier, a harder Piston Slam and less mana for it.
- Goblin Gyrocopter: tougher and stronger at Tier 1 and 2, less mana for its Strafing Run, and every further bolt in the same target deals 30% more.
- The Orc's Dice: Gorzug has a matching pair of tusks, a real smile and better teeth when he laughs.
- Goblin Stomper, Tier 3: the furnace vent in its side is a slim slot low on the wall now, clear of the shoulder.

## v0.9.222
- Orcs: no dark pixel in front of their eyes any more, and their tusks stand on the lower lip and end well below the eyes.
- Pit Champion, all tiers: a face that is easy to read, with two clean eyes, two short tusks and a grey beard under the jaw.
- Goblins from Slingers to Chieftain, and the Worg Rider: all have the Stabbers' ears, green along the whole upper edge.
- The Orc's Dice: Gorzug's tusks stand in his mouth, and he smirks instead of smiling.
- Sky Mage: a greyer beard and no brown pixel under his eye, so the eye stands out.
- Omvara's intro picture: the two eyes of her right-hand head are mirror images now.

## v0.9.223
- Wyvern: armor 20 / 25 / 30, with its health and attack evened out across its tiers.
- Kobolds and dragonfolk have two small, even teeth now, and they no longer show through their weapons.
- Wolves: no red mouth showing while it is closed, in any tier.
- Yetis, ogres and trolls: clean tusks that stand on the lower lip, and a clearer mouth.
- Trolls: a new wide swing. The club is drawn back low, sweeps all the way round the front and carries through.
- Clay Golem: proper eyes with pupils in every tier, and its gold crown sits further back.
- Pallbearer: two glowing green eyes with wisps rising from them, no white left in his face.
- Chain Devil: the glowing red eyes of Tier 3 in every tier.

## v0.9.224
- Throws look like throws: whoever grabs a foe swings it back over the shoulder, whips round with the whole body and hurls it flat across the field. The thrown one tumbles through the air, lands flat and gets up again. That goes for giants, trolls, ogres, yetis, apes, the owlbear's jaws, the war elephant's trunk and every other thrower.
- Units blown or knocked into the air tumble too.
- A foe killed by the throw flies on as a limp body instead of dropping at the thrower's feet.

## v0.9.225
- Cyclops: no more boulders out of nowhere between his stomps. He throws the rocks he finds on the field and swings its trees, as before, and has more health and attack to make up for it (8 % at Tier 1, 7 % at Tier 2 and 3).

## v0.9.226
- Focus fire: whoever strikes one foe at a time now goes for the weakest enemy it can reach, counting armor, instead of the nearest. Both sides do it. A foe that is about to fall to a friend's blow is left to him. Units whose normal attack hits several at once aim as before.
- Spider Queen: a new, smooth web shot. She sinks back, tips her belly up over her back, flicks the web off with a hind leg and settles again. The web leaves from where you see it.
- Pit Champion: the same face in all tiers, with two sharp tusks and two yellow eyes.
- Ogre: his face keeps its shape while he stands, walks and fights.
- Elite merchants: rare goods cost 25 % less in 1-1.
- The stones of the old ruin on the travel map no longer overlap.
- The flag in the opening scene stands beside the road, not on it.
- The numbers in the shop's team size bar sit in its middle.

## v0.9.227
- First boss: the four possible armies are about equally hard now, measured by the Overgrown Garden. Only the escorts changed, never the bosses: the Goblin Warband brings a second pack of slingers, the Troll Bridge boars and two packs of rats, the Glade Wardens sentinels and two wolf packs.
- Damage numbers are always bold, at every zoom and however many digits they have. Only critical hits and backstabs are yellow. The word BACKSTAB! stands above its number now instead of on it, and numbers are drawn over words.
- Species bonuses evened out again: Undead rise with 25 / 28 / 30 % of their health and hit 4 / 7 % harder on their second and third level (30 / 34 %, 5 / 10 % before). Angels heal 1.4 / 1.8 / 2.4 % a second, with +7 / +16 % health and +5 / +11 % attack on the second and third level. Humans +5 / 8 / 12 armor and 1 % healing on the third. Beasts +10 / +17 % attack on the second and third.

## v0.9.228
- Dens of rare beasts from 1-3 on: the beast is a tier up (Tier 2 in 1-3, Tier 3 from 2-1 on, and that is how you tame it) and leads a small pack: 3 to 6 enemies instead of 6 to 8, as hard as before.
- The sirens: your ship sails up to their rocks out of the fog instead of lying beside them from the start. A tap hurries her along.
- Pit Champion: his stance, his walk and all his blows redone from behind, and tidied up from the front and the side.
- Clay Golem: seen from the side he shows one eye, like the other golems.
- The Bone Tide, a boss of 3-1: zombies and skeleton archers of Tier 3, since the Undead rise with a little less health now.
- Bowmen (Elf Scouts, Elf Rangers, Militia Archers, the riders with bows, the archers on the War Elephant) carry the bow lower and at an angle, so you see their faces.

## v0.9.229
- Elf Rangers have a new face: a clean hood with a point, a lock of hair, both eyes and real elf ears, the same in every tier. The arrows on their back sit lower, clear of the ear. (The Elven Outrider wears the same hood.)
- Orcs: slim tusks for all of them, as the Axe-Throwers have. Only the Pit Champion keeps his.
- Battle stats: every unit has a new small picture, cut from the unit itself as it stands on the field, sharp to the pixel. Riders, machines and spiders are shown whole.
- Snik's Spare Plank: on tablets and squarer screens the shop keeps its proportions when the fifth card arrives. The four cards glide aside to make room for it.
- Orc Berserker: his whirl no longer pushes the big ones around.

## v0.9.230
- Ironhide Warlord: he holds his two cleavers low and wide, the blades out to both sides, as the Tier 3 Minotaur holds his axes.

## v0.9.231
- The ending: our knight sits down in his own size and grows into the emperor year by year, plume to horns, steel to iron, blue to crimson, instead of being as big as him at once. His cloak is new: soft folds that swing as he climbs the steps, and once he sits it hangs over the arm rest and down the steps.
- New faces, as the Elf Rangers got them: all other elves, the Militia Archers, Pyromancers, Tempest Mages, Shadowblades, Clerics, Hobbits, Torchbearers, the young Hedge Witch, the Druid and the Werewolf in his human form. Both eyes, a clean hairline, proper ears, and nothing that looks like a second cheek. The Coin Baron's and the old Druid's beards stand out from their faces.

## v0.9.232
- The ending: the cloak falls apart with the years. The gold frays off its hem first, then it tears from below, holes open in it, and it hangs in rags of crimson by the time he is the emperor; scraps of it come loose and drift down the steps. The piece of it that lay over the arm of the throne is gone.
- Orcs: new legs and feet for all of them. A shin, an ankle, and a foot that stands flat on its sole, both of them the same size; bare, booted or plated by tier.
- Ironhide Warlord: taller, with longer legs, a neck and a waist. A rope belt at Tier 1, a harness and a belt of skulls at Tier 2, a proper breastplate, spiked shoulders and a red loincloth at Tier 3.

## v0.9.233
- The Gem Trader only turns up when you have at least two units, so he never asks for your only one.

## v0.9.234
- The enemy's camps: clean tents. The dots beside the orc and dragon tents and the skull hung half across them are gone; two great tusks frame the door instead. The other peoples' tents lost their loose dots and the faces on top as well.

## v0.9.235
- The Orc's Dice: his tent goes on to the top of the picture; no more pole and straps with everything hanging from them.
- Gorzug's tusks stand in his lower lip and go down with his jaw when he opens his mouth.

## v0.9.236
- The Cyclops stands as near as his arms are long: his fists land in his foe now instead of short of him. His swing comes in at chest height with a step into it, he mows along the ground for small ones, and his uppercut starts in the belly. No stronger and no weaker for it.
- The travel map: the crosses and tombstones of the little graveyards stand apart, and so do the tombs and obelisks by the Styx.

## v0.9.237
- Coinheart Golem: he takes 4 / 5 / 6 of your team size by tier (it was 3 / 4 / 5). Nothing else about his strength changed.
- His near arm swings past in front of his coat of coins when he walks, instead of going into it.

## v0.9.238
- The cards in your hand are bigger, on phones, tablets and PC, and still sit inside the inventory box.

## v0.9.239
- All nine legendary beasts' dens are rebuilt in the caves' new perspective, as solid pieces of land: the Brood Empress' basalt cleft with her torn web and eggs, the phoenix's nest on coals, the five dragons' lairs, Fourfist's battered cave and the basilisk's coiled hole with its petrified prey.
- Blows really land: about 45 units step into their foe with their special blows (the Treant's stamp, the Minotaur's horns, the Ironhide's shoulder, the scorpion's sting, the Fire Giant's rising cut and more). Reach, damage and speed are the same.

## v0.9.240
- Fewer hitches in fights: what a body comes apart into, changes of shape, the hydra's new heads and the result box are now prepared ahead or in the background instead of in the middle of a frame. The list of slow frames also says what caused each one.
- The dens' walls now fit what you see: nobody stands on the painted rock any more, and the ground before the way in is free to walk on.
- Old Grizzlebeard no longer shows your relics while he offers his wager.
- Omvara's main head wears the crown of bones in both phases.
- More blows that really land: the Goblin King's belly and staff, the Gibbering Mouther, the Bone Colossus' stamp, the Pirate Captain's kick, the Treant's stamp and a few more.

## v0.9.241
- Species relics no longer copy their species' trait, and all thirteen are now worth about the same. New: the Goblins' Bag of Rusty Nails (every hit makes the enemy take more from Goblins), the Giants' Knucklebone (part of their health becomes attack), the Undead's Black Candle (whoever they hit attacks slower), the Constructs' Ever-Turning Cog (faster the longer the battle lasts) and the Aberrations' Jar of Whispers (the mana they drain becomes theirs).
- The Moonstone Ring helps every Elf: those who fight up close take 20% less damage. Dragon Eye: +5% damage instead of +15%, still half their mana at the start. Oath of the Realm, Alpha's Fang, Broken Halo and Infernal Contract are a little stronger.
- Worg Riders: 5% stronger at tier 1 and 2% at tier 3.

## v0.9.242
- Great birds that stand on the ground (Giant Eagle, Roc, the Eagle Knight's eagle) strike with their beaks, both feet on the ground; their talons are for the air.
- The Ironhide's stray white pixel above the mouth is gone.

## v0.9.243
- The white dots that drifted over the tier 3 Elven Outrider and its horse are gone.

## v0.9.244
- Ember Feather: whoever it brings back now falls, lies there for a moment and gets up again in a swirl of embers, like every other unit that rises, instead of just standing there again. Living fire, water and wind sink away and come back the same way. While it gets up, only a quarter of any harm reaches it.
- Fortress icon on the map: even on both sides, the gate in the middle, and its flag flies whole on a pole over the middle tower.
- Ogre Brute balance: Tier 1 is stronger (it lost most of its fights: +6% health and attack, a harder and slightly wider smash), Tier 2 a little weaker (it won too many: -5%, a slightly narrower smash). Tier 3 stays as it was.
- The Ogre no longer has two black dots on his forehead over his brow.
- Treasure troves: the round shield by the wall no longer has a dark line across it.
- Snik's shop: the lantern on the left hangs from a rope tied under the roof.

## v0.9.245
- Unit descriptions are about a third shorter: about eighty of them say only what matters now. The gold units show what they pay in the world you are in, without the list of later worlds.
- Chests: one with a unit or a spell in it holds no gold any more. A small card rises out of it, showing its back: red for a unit, blue for a spell. One with only a gem has the gem floating out of it.
- Ember Feather: flames lick up round whoever it brings back, and as they stand, fire flares from their shoulders like a phoenix's wings.
- Pit Champion: his face holds still while he stands and walks. His brow, eyes, tusks, paint and crest used to shift against each other, and he shook his head in quick jerks. Now he rolls his neck once, slowly.
- The Plague Village: the house stands whole in the picture, and the lantern's green light in the doctor's goggles stays on the glass, off the brass rims.
- The Zombie no longer has a dark dot on his neck.

## v0.9.246
- Gibbering Mouther: its teeth no longer vanish and come back. Every mouth keeps its two rows of teeth, open or shut, standing, walking and biting, and no lump of flesh rolls over them.
- Men-at-Arms and the hired sword: a clean face under a steel cap and a mail hood, instead of the confusing helmet with the nose guard.
- Bag of Rusty Nails: new picture. A tied bag with three small nail heads peeping out, in the middle of its square.
- In the menu, Resume, Encyclopedia and Main Menu are written in letters of the same size on every screen.

## v0.9.247
- Young and Adult Dragons no longer pick anybody up. Instead they sweep with the tail as soon as two smaller foes stand close, and they have a new attack: up on the hind legs, wings wide, a roar, and down with both forefeet. The slam hits everybody around, throws the small ones back and dazes them, with a crater and a cloud of dust. Wyrmlings still snatch and drop.
- The Vampire is painted anew in all three tiers, with a steady face and cape in every movement.
- Units that fight with a tree swing it in time with the damage, from every side, and carry it on the shoulder. The Goreback most of all.
- The Skeleton Minotaur moves like the living one, holds the axe with both hands, and Bone Charge is a real charge with the horns first.
- The Pit Champion has both his eyes back when seen from the side.
- Skull Hermits are stealthy now: nobody minds an old skull until it bites. They bite less hard for it, so they are fairer one to one and useful in an army.
- Money units say what they really pay: the amount for their tier in the world you are in.
- Chests: smaller cards rise out of them, side by side, as many as you can choose from.
- The tutorial's first map always has every kind of place on it, and Nib explains the merchant and the treasure, too.
- Sandbox: the speed and pause buttons sit inside the board.
- Whoever is swallowed while under somebody else's spell is back on his own side afterwards, a Facetaker too, and nobody swallows a friend who is under a spell.
- Long ability names no longer run into the tier mark.

## v0.9.248
- Clouds of dust (a dragon's slam, every big flyer that lands) cost the graphics chip about a tenth of the strokes they did. They look the same.

## v0.9.249
- The Skeleton Dragon no longer picks anybody up either. Like the grown dragons it sweeps with its tail as soon as two smaller foes stand close, and it rears up and slams down with both forefeet.

## v0.9.250
- Hydras no longer swipe with their tail at a crowd. They rear up on their hind legs with every head roaring and slam both forefeet down, like the big dragons do. Everyone around takes damage and smaller enemies are thrown back and stunned. All tiers do it.

## v0.9.251
- Fixed a black screen on phones after buying cards that only went away by turning the phone. The game now brings its own picture back by itself, at the latest when you tap.
- Light graphics: opening a pack needs far less graphics memory, which is what weaker phones ran out of.
- If a phone does drop the game's pictures, cards, icons, the shop and the map are all redrawn instead of staying blank, and that phone keeps fewer pictures in memory afterwards.

## v0.9.252
- Wild Boars: the red line across the Tier 2 boar's cheek is gone, and so is a stray dark red dot in front of the snout.

## v0.9.253
- The Healing stat now counts passive healing too: Roll of Bandages and Field Medic, a hydra's own regeneration, the health a werewolf gets back when it changes, and healing that an enemy's blow sets off.

## v0.9.254
- The opening story now says "The darkness of the hells got into the last hero who marched under our flag."

## v0.9.255
- The Demons' bonus now goes 2 - 4 - 6 (it was 2 - 3 - 5).
- Legendary beasts are tamed 50% of the time, 75% with the Tamer's Whistle or a druid; Loaded Dice add 15% to any taming chance and no more.
- About a fifth fewer dens on the travel maps: battles and events stand there instead.
- Lemures crawl like slugs now: no more hopping, a swell runs through the foot, the tail is drawn after, and they leave one glossy trail as wide as they are.
- Roll of Bandages heals 0.6% a second (was 0.9%); the Field Medic keeps its 1.5%, so the upgrade is worth its price.
- Dragon Eye: +10% damage and 40% starting mana (was 5% and 50%).
- The relic pack's Dragon Eye floats in the same turning ring of runes that relics have, as large as the magic pack's circle.
- Boar riders have new faces that hold still while they stand, blink, look round and shout as they strike.
- The pixel card borders are slimmer and no longer lie on each other in your hand.
- The loose dark triangles at the top of the 1-3 battlefield are gone; in the caves the stone teeth hang from the rock.
- The UNITS and SPELLS plates sit a little higher and clear of the box.

## v0.9.256
- Every battlefield from 1-2 to 3-3 has been painted anew, with as much on it as 1-1: 1-2 a deep winter forest with a frozen lake, 1-3 a burnt forest coming back to life under the glowing mountain, 2-1 a mossy cave of ferns and giant mushrooms, 2-2 blue ice with things frozen in it, 2-3 basalt and falls of lava, 3-1 the river Styx with its ferryman, 3-2 an old battlefield in red dunes, 3-3 a ruined temple. No more trees in the caves of world 2.
- The Merchant's Wagon puts its third pack into the shop you buy it in: Snik dives behind the counter and carries it over himself.
- Overstuffed Packs: the packs already on the table visibly get their extra card at once.
- War Banner: +3 team size (was +2).
- Dretches are a good deal tougher at every tier; Lemures a little stronger at Tier 1 and a little weaker at Tier 2.
- The Elven Outrider turns in the saddle to face whoever he shoots at, all the way round, however the horse runs.
- Large birds no longer jolt halfway through the upstroke (Roc, Giant Eagle, Hawk Riders, Eagle Knight, Phoenix).
- Dragons keep their pupils in every picture, and you see their eyes from behind at an angle too.
- The Pallbearer's sword has lost its loose strip of cloth; the chain of Cerberus' rear head hangs behind the others.
- Castle flags stand on poles that reach the roof and wave behind it, not through it.
- The sun and the moon behind Snik's shop peek out over his roof now, no longer behind a card.
- The small cards in chests show no hourglass any more.

## v0.9.257
- The title: the W stands the same on both feet now, outer post in front and iron band over the joint; the ropes on the wooden letters really tie something: an X round rail and sword on the R, turns round both middle posts of the W.
- Leaving the game during a final boss' second form and coming back starts the whole battle again, from the first form (it used to go on with the second form alone).
- No camp of ours on the field of the final boss.
- Snik steps down from his box to carry a pack over: his hat stays clear of the shelf and its price tags.
- The ending: the crown rises behind your head instead of through it, and no red ribbon sticks out of it on the throne.

## v0.9.258
- Goblin Bombers never blow up for nothing: the blast reaches whoever they run into, however long its body (wolves, bears, the hydra took no harm before). Tier 2 is a bigger blast that throws enemies off their feet, Tier 3 a powder keg with flying staves that sets the ground alight. Each bomb hits a little less hard to make up for it
- Every epic takes 4, 5 and 6 team size at Tiers 1, 2 and 3 (money units stay as they were). None got weaker; the weakest were raised to the level of the others
- The Pit's Vanguard (3-2) is led by a Tier 2 Pit Fiend, its army adjusted so the fight is about as hard as before
- Elf Hawkmasters at Tier 3: each hawk strikes for 2x damage instead of 2.5x
- The final boss's mark on the map is a deer skull with curled ram horns
- Hold or hover any node on the map for a short description
- The Ancient Dragonkin's eyes stay clear with their pupil in every movement; the Wyrmsworn, Scalehulk and Wyrmfiend's eyes are steadier too
- Snik's pipe smoke drifts in front of his ear and hat

## v0.9.259
- Replay: after any fight, watch it again with pause, all speeds, a bar to drag, and backwards ("Replay" in the result box)
- The random events belong to the land you are in: new places, people and words in all nine lands. Worlds 1 and 2 dress for the weather and the deep, World 3 is run by the dead
- World 3's healer is a skeleton who does not heal: pay her, or carry her curse
- Travel on the River Styx: undead pirates on a rotting ship, things fished from the river, and a dragon turtle whose flesh hangs off its bones and who breathes cold death instead of steam
- A giant who spikes a unit into the ground hurts everyone around it, just as when a unit is thrown
- Blood Chalice heals 15% of the damage dealt (was 7%). Ember Feather lifts your first 3 fallen units (was 1)
- After a lost run the story opens with the revolution that was halted
- The final boss's skull fits inside its place on the map

## v0.9.260
- The final bosses turn to you and roar as they rise for their second fight, each in its own voice
- The River Styx is a river of the dead: a rotting kraken, drowned merfolk, dead sirens, and a travel view with ferrymen, grave lanterns and the gate
- Shooters and money units no longer back into a corner: with an enemy on their heels they run for the open side of the field
- The Orc's Dice: a troll throws them in the caves, a devil in the hells
- The new people of the events have voices of their own, and their scenes cost your device less

## v0.9.261
- Fixed a freeze of several seconds that could strike when a field of 3-2 was being set up
- The pause menu has a second page, Accessibility, with the color settings and the language. More languages are being translated now
- The game can write with accents and in Cyrillic in its own letters

## v0.9.262
- Three new mythics: The Red Khan (Orcs), whose star burns hotter with every blow; The Hillbearer (Giants), who throws pieces of the hill on his back; The Starless (Aberrations), a hole in the world that swallows whoever dies near it

## v0.9.263
- Challenges: thirteen runs with a rule of their own, one for each species, from "no rerolls" to "the largest card that fell sits out the next fight". The button is on the title; a won challenge crowns its mythic
- The wolf on the title sits alone in the light of the fire, and the paw above him is larger on small screens

## v0.9.264
- New mythic: the Clockwork Colossus (Constructs). Maul, drill, claw and saw; it winds itself up to twice its speed, overheats in a blast of steam, spins with all four arms, and has to wind up again
- The Elves' stag is their mythic now: always the Full Moon Stag, team size 10
- The Roc Rider is a legendary now, stronger at every tier: team size 6, 8 and 10

## v0.9.265
- Roguewar speaks eleven more languages: Spanish, Portuguese, French, German, Italian, Polish, Turkish, Russian, Japanese, Korean and Chinese (Menu, Accessibility, Language)
- Lag test after the last updates: the same fight runs about 5% heavier than five updates ago, all of it the recording for the replay

## v0.9.266
- New mythic: The Shackled One (Humans). A chain breaks with every quarter of his health, and each one makes him faster. His master walks behind him with the whip; once the last chain is gone and no enemy is near, he settles that score
- New epic: the Elf Battlemage. Hooded and in black, hands empty until the sword forms. His dark sun stops a blow every few seconds, he slips round attackers, and his Circle of Swords strikes while nothing can touch him
- Every species has its mythic now, and every challenge its champion

## v0.9.267
- Fights run smoother: recording for the replay made the game paint hundreds of pictures in every fight that were never shown. That is over; with the replay, fights now run as they did before it

## v0.9.268
- The Shackled One stands in the field properly now: every link of his chains lies at its own depth, so trees, rocks, bushes, walls and nearer units cover them. The same goes for his cleaver, the chains he throws, the master and his whip
- The Red Khan's fire star and chain, and every other wide unit (wings, tails, dragged weapons), go behind trees and rocks the same way
- The slave master stays inside the fence, the ship's rail and the castle wall, and when he runs for it he leaves by the gate (on a ship: up the stairs)

## v0.9.269
- The Red Khan's picture is back on his cards, in the codex, the sandbox and on the run's end screen (the last update had emptied it)
- Omvara's glowing and cracked eggs are painted again

## v0.9.270
- The Red Khan swings his flail for real now: shoulder, arm, haft, chain and star follow one another, the chain stays as long as it is, and the star goes round him and not through him
- His arm no longer disappears in his side swings (his shoulder turned the wrong way and hid it behind his chest)
- Twice as many pictures in every blow, most of them where he is fastest, and one even movement instead of stops between poses; the fire behind the star is one clean band
- Crater: the star is hauled up round his side and whirls on a taut chain from the end of the haft

## v0.9.271
- Elf Battlemage: no more stones. From the fingers of his free hand he fires an eclipse bolt, a small black sun with a burning rim, at whoever he can't reach: at what flies, and every few seconds on his way to a foe
- Elf Battlemage balanced again with it (against the other epics 52 to 54 % of his duels, 49 to 52 % of the armies): a little less attack, his circle of swords cuts a little wider
- Roc Rider: half of his strength is now in the high elf who fights on when the roc falls (at Tier 3 1100 health and 104 attack, before 304 and 48), and the bird has that much less; together they are as strong as before. His card says what the elf has

## v0.9.272
- The Roc Rider's high elf has all new moves for the fight on foot. He somersaults off the falling roc, lands on one knee with both blades spread, and his first blow comes straight up from there
- Eight redrawn blows: cuts from both hands, both blades beaten down like wings, a four-cut flurry, a crossing leap, a whirl, a high leap and a double thrust. Each has more than twice the pictures, and silver-blue trails follow the blades. His strength is the same
- He salutes his lost bird after a win, and has a last stand of his own
- Big units no longer slip behind stones, bushes, logs and trees that stand further up the field than their front feet
- Large bodies that fall behind a tree or a stone now lie behind it instead of on top of it

## v0.9.273
- The Shackled One's slave master is a unit of his own now: 5 health, no armor, no attack. He can be hit, caught and killed like anybody else
- When the Shackled One dies, his master throws the whip away and runs for his life across the field. There is no way out through your camp any more, and he soon runs out of breath

## v0.9.274
- Stage 3-3 is a hellscape out in the open now: wrinkled black rock with fire in the cracks, ash, sulfur, smoking vents, iron thorns and the skulls of giants. Battles, fortresses, dens, the map, treasure and all events of 3-3 wear it. The castle hall with the battered red carpet waits for the final boss alone
- The Red Khan's dragged star reacts to the ground it is on: it tears up turf and snow, plows sand and ash, scratches and strikes sparks on stone, cracks ice, gouges a ship's planks and leaves a wake in water. The Shackled One's cleaver does the same with its edge
- From 2-1 on our camp (and the enemy's) stands on the land's own floor, without a strip of other ground under it
- Six event texts of 3-3 rewritten to fit, in all languages

## v0.9.275
- The dead pirates of the Styx look dead at last: skeletons in rags with cold green light in their eyes and on their blades. (Their pictures were loaded in the wrong order, and the living pirates stood in for them.) The river itself is painted without an error too.
- 3-1, the Styx Serpent: one Tier 3 Hydra, and Dragonkind at its side, which give it their trait. As hard as before.
- Dragons and Dragonkind keep breathing when they are knocked to the ground, and a breath that is cut off by anything gives its mana back. After a breath they fly back to the fight at nearly twice the pace.
- Eyes keep their pupils in every picture, whatever a unit is doing: a sweep over all units, the Goblin King first.
- Hill, frost and fire giants show their far arm when they stand at a diagonal. A roc picks units up with its talons, not with its beak.
- Less lag: pictures of hydra heads, of falls and of units that change their shape are made ahead instead of in the middle of a fight, and the game leaves far less behind in memory to be tidied up.
- Replay: the clock no longer jumps between bold and thin, and the Results button is larger and sits in the middle of the bar below. After a battle the Replay button stays until the page turns.
- Light graphics show relics in the same size as full graphics.
- Omvara's crown of bones hovers above her gold crown, so that both can be seen. The final boss's skull on the map has an open, jagged mouth.
- The crown scene: the flag's pole stands on the floor, and the flag waves at one even pace.
- The Dead Goblin's Coin: no ears on him in 3-x, and no crown in 3-3. No dots on the back of the small cards out of chests. A larger Clear button in "Slow frames and errors".

## v0.9.276
- Moving units before a fight no longer shudders: the field stays as it is instead of being painted and sent to the graphics chip anew with every unit picked up or set down.
- A fallen Hydra (and every other body whose fall is not worked out yet) no longer holds the game up, and wounds are painted in much less time.
- The final boss's mark on the map: a deer's skull with a long snout that ends in its nose, no mouth.
- The Giant Eagle picks units up with its talons only, no longer with its beak.
- The small cards out of a chest have a clean back: just the campfire seal in the middle.
- The last page: what has become of you stands on the floor before the steps.

## Next up / ideas
- More spells and relics, and more map events
- Real boss fights for each stage and the demon lord
- Hand-drawn pixel art to replace the procedural sprites; music
- Balance pass on enemy budgets and prices Units that earn gold no longer appear in enemy teams (js/run.js enemyArmy, js/ambush.js; js/traitor.js: they never betray you). The Brawler trait gives +10 / 22 / 35% max HP and attack (was +20 / 45 / 80% max HP alone).

Elf Rangers / Pathfinders / Hawkmasters have a skill of their own instead of Volley, which the Elf Scouts line keeps: Hunting Hawk (js/units/rangerhawk.js, G.HawkCall). 1 / 2 / 3 hawks drop out of the sky, each on an enemy of its own (archers and casters first, then flyers), 2.5x attack; whom they strike takes 20% more damage from everyone for 5 / 5 / 7 s and can't hide (u.hawkT, u.hawkK; the sign: three claw cuts over the bar). Hawkmasters begin a fight with a quarter of their mana. The hawk is a picture and a timer (B.hawks), no unit; its strength is N in that file.

## The Pallbearer (id `death_knight`, 26 Dec 2026)
The undead knight has a look of his own now (js/eight/pallbearer.js; the painter `knight` in js/eight/graves.js is no longer used). He got up in the middle of his own burial: a shroud over plate, a cracked funeral mask that leaks grave light, a great sword still wound in its linen. T1 Pallbearer, bronze; T2 Wakewarden, silver, a ring behind the head, seals on chains; T3 Lord of the Wake, gold, a broken sunburst behind the mask, the hem alight. Id, sprite key, stats, timing and save data are as before; what the fight reads off a picture (reach, front, body box, throwing hand) is written down in the painter (`SIM`: `simTip`, `simFront`, `box`, `hand`), so the same seed gives the same fight.
- Bolts: he lifts his face, the crack flares, the bolt leaves it (`f.cast`). Close up: two-handed cuts, by turns from the right shoulder and from the left (`p.var 'low'`, chosen for the eye alone; in light mode always the first); the linen comes loose by a turn and winds itself back. Grave Toll close up: the sword whirled all round, the wrappings fly out in a ring and wind back with what he heals (`G.Pall.toll` / `G.Pall.ring`, drawn by js/fx.js behind and before him).
- The enemy wave 'The Frozen Crown' is 'The Long Wake' (js/scenery.js knows both names, for old saves).
## Hellfarrier (id glabrezu, was the Glabrezu; 26 Dec 2026)
The smith who shoes the horses of Hell (js/eight/hellfarrier.js, sprite dm_glabrezu; the old painter in js/eight/demons.js is still loaded before it and is replaced). An anvil for a head, red-hot tongs for the right hand, a hammer in the left; T2 Brandsmith: bellows on his back, a glowing shoe on the anvil; T3 Anvil Lord: tongs on both hands, the anvil ablaze. Numbers, timing and logic are those of the Glabrezu. Ability Red-Hot Shoeing (still AB.pincer_crush, 1.1 s): he has the victim at once, lays it on his own head, strikes at 0.55 s, swings it into its friends at 0.85 s (T2+) and drops it at his feet at the end. The unit's x, y and z go on as before; what one sees is G.Farrier: u._frr (whom he has, since when), the pose p.aoe 'shoe' in 22 pictures, and in each of them f.tongs, the places where the tongs hold somebody. js/fx.js leaves the held one out (G.Farrier.holds) and he is drawn there instead (G.Farrier.hang), the near jaws over him. He leaves the print of a horseshoe.
## The Mindspinner (26 Dec, was: Psionic Horror)
Id mind_flayer, sprite cel_mindflayer, numbers, timing and saves as before; tiers Mindspinner / Stringmaster / Grand Stringmaster, ability Pulled Strings. js/eight/mindspinner.js holds the painter (eight ways, three tiers: a puppeteer with an open china shell for a head, from tier 2 with little puppets on his threads, at tier 3 on threads of his own) and G.SpinFx, the threads on the field: fan (cone and stun: they hang), own (charm: threads from above on head, arms, legs), cut (execution: the strings are cut, the victim falls whole (js/battle.js o.drop), its light runs up into the shell), shots, fell. All of it only where the fight is looked at (u._cp); a fight that is only reckoned runs the old lines. His moves p.aoe 'fan' / 'cross' / 'cut' come from u._spin (live.pose). What the fight reads off his picture stays what it was: f.h, f.box and the stride (Gait.two numbers); do not "correct" them to the new body.
The Evil Eye line became the Gallows Squid (id beholder stays: saves, relics and waves use it). js/eight/gallowsquid.js paints the bare body, all eight ways; js/watcher.js lays the great eye and every arm over it each frame. Each eye ray now leaves the eye of its own arm; the mana drain shows now and then as a cone drawn into the great eye while the mouth gapes. Numbers are unchanged. f.front, f.box, f._trk and f.skin keep the old creature's measures, and DROP in js/watcher.js keeps the moment its corpse strikes the ground, because the dust there is thrown with the battle's dice.
