// ===== ROGUEWAR — fishing in the Styx: what bites on the crossing into the last world (js/sea.js G.FishingScene; the first crossing keeps its boots and its fish) =====
// (user, 31 Dec: "I want the pirate invasion and all the river styx ocean travel scenes to be underworld / undead themed. ... the fishing items caught can be on theme, and the dragon turtle can be decaying")
// Every catch has its counterpart here, as likely and worth as much as the one it stands for; only what it is called, what it looks like and what is written in the bottles is of this place.
//   SEA.turtleId()          which turtle comes up on this crossing ('carrion_turtle': js/units/styx_turtle.js)
//   SEA.styxCatch(o, rnd)   js/sea.js rollCatch's catch -> the same as it is down here
//   SEA.styxIcon(it)        its icon (16 x 16, as js/sea.js catchIcon), by its name      SEA.styxNote()   what the note in the next bottle says
//   SEA.STYX_FLOAT          the float: a little skull [rows, colours]                     SEA.rodTint()    the colours of a rod of bone, or null
(() => {
  const SEA = G.Sea, A = G.Art; if (!SEA || !A) return; const soul = () => SEA.soulCrossing();
  SEA.turtleId = () => (soul() ? 'carrion_turtle' : 'dragon_turtle');
  // what the fight against it is called
  { const K = SEA.kinds.turtle, dead = { title: 'Carrion Turtle!', won: 'Carrion Turtle beaten' }; for (const k in dead) { const live = K[k]; Object.defineProperty(K, k, { enumerable: true, configurable: true, get: () => (soul() ? dead[k] : live) }); } }

  // ---- the catches: [name, the line under it, its icon]; where there are two, either is as likely ----
  const CATCH = {
    boots: [['Boot With a Foot in It', 'Useless. The foot agrees.', 'boot'], ['Ferryman\'s Broken Oar', 'Useless. He will want to know who has it.', 'oar']],
    kelp: [['Tangle of Drowned Hair', 'Useless, and still growing.', 'hair'], ['Grave Lantern', 'Useless. It only shines for the dead.', 'lantern']],
    fish: [['A Fish of Bare Bones', 'It still snaps. Sold at the next port', 'fish'], ['Skull With a Gold Tooth', 'The tooth is sold at the next port', 'skull']],
    chest: [['Coffin Full of Coins', 'So he did take it with him', 'coffin'], ['Dead Men\'s Coins', 'Gold, off a great many closed eyes', 'coins']],
    gem: [['Gem in a Dead Hand', 'An evolve gem. He had a firm grip', 'hand']],
    bottle: [['Soul in a Bottle', 'It has written you a note, and pays the postage', 'bottle']],
    card: [['Restless Recruit', 'One of the drowned climbs up the line and joins you', 'helm']],
  };
  const ICON = {}; for (const id in CATCH) for (const [name, , ic] of CATCH[id]) ICON[name] = ic;
  SEA.styxCatch = (o, rnd) => { const L = CATCH[o.id]; if (!L) return o; const [name, desc] = L[L.length > 1 ? Math.floor(rnd() * L.length) % L.length : 0]; o.name = name; o.desc = desc;
    // whoever is fished out of here has been in here for a while: as rare and of the same tier as he was drawn, but one of the dead
    if (o.card && G.UNITS[o.card.id].race !== 'Undead') { const r = G.UNITS[o.card.id].rarity, D = Object.values(G.UNITS).filter((d) => d.race === 'Undead' && d.rarity === r && G.onSale(d)); if (D.length) o.card.id = D[Math.floor(rnd() * D.length) % D.length].id; }
    return o; };

  // ---- notes in bottles, by those who live here, so to speak. All of them are seen before any comes round again ----
  const NOTES = (SEA.STYX_NOTES = [
    'Day four thousand and fifteen. Still dead. The weather is also dead.',
    'Row faster.',
    'The ferryman gives no change. Bring the right coin.',
    'Please water my grave. I planted tomatoes.',
    'Everybody down here used to be a king. I was a baker. We have no bread.',
    'To whoever is wearing my skull: I need it back by Thursday.',
    'Tell my wife I was wrong about the bridge.',
    'It is not so bad. The rent is low and nobody snores.',
    'We are keeping a seat for you. Take your time. We did.',
    'I can see you reading this. Nice boat.',
    'I came back to haunt my house. The new people are lovely. I do the dishes now.',
    'Lost: one body. Tall, left-handed, last seen under a troll.',
  ]), KEY = 'warcamp_bottles_styx'; let seen = null;
  SEA.styxNote = () => { if (!seen) { let a = null; try { a = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { a = null; } seen = Array.isArray(a) ? a.filter((s) => NOTES.includes(s)) : []; }
    let left = NOTES.filter((s) => !seen.includes(s)); if (!left.length) { const last = seen[seen.length - 1]; seen = []; left = NOTES.filter((s) => s !== last); } const s = left[Math.floor(Math.random() * left.length)]; seen.push(s); try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) { /* no storage here */ } return s; };

  // ---- the icons, dot by dot ----
  const INK = { k: '#15101a', b: '#d8ccaa', B: '#f4ebd0', s: '#a3946f', l: '#5c4b38', L: '#7d6850', d: '#3a2f26', o: '#211a1a', w: '#7a6248', W: '#a48a64', i: '#565c6a', I: '#8d94a2', g: '#1c5646', G: '#4fc496', T: '#a8ffd8', N: '#e4fff2', c: '#8a6a44', C: '#b8925e', y: '#a87818', Y: '#ffd23a', Z: '#fff2a8', h: '#3c3a52', H: '#62608a', v: '#4f7a4a' };
  const ART = {
    boot: ['...kk..kk.......', '..kBbk.kBk......', '..kbbkkkbk......', '...kbk.kbk......', '..kkbkkkbkk.....', '..kLllllldk.....', '..kkkkkkkkk.....', '..kLllllldkv....', '..kLlolllkv.....', '..klllollk......', '..kLlllllkkkk...', '..kLllllollkbkk.', '..kllollllkBbBsk', '..kdddddddkbsbsk', '..kkkkkkkkkkkkk.', '................'],
    oar: ['...........kkkk.', '..........kWWwwk', '.........kWWwwdk', '.........kWwwwdk', '.........kWwwdk.', '........kWwwdk..', '........kwwdk...', '.......kwdkk....', '....kkkwdk......', '...kBbBbBbk.....', '...kbkbkbbk.....', '...kkbkbkbbk....', '..kwkkkkkkbbk...', '.kwdk....kkbbk..', '.kdk.......kbsk.', '..k.........kk..'],
    hair: ['................', '...kkkkkkkkkk...', '..kbbbbbbbbbBk..', '..kbkbkbkbkbkk..', '..kbHbhbHbhbk...', '..kHhkHhkHhkhk..', '.khHkhHkhHkhHk..', '.kHhkHhkHhkHhk..', '..kHhkHhkHhkHhk.', '..khHkhHkhHkhHk.', '.kHhkHhkHhkHhk..', '.khHkhHkhHkhk...', '..kHhkHhkHhk....', '...khkkhHkhHk...', '....k..khk.kk...', '........k.......'],
    lantern: ['.....iiiiii.....', '....i......i....', '....i......i....', '...kkkkkkkkkk...', '...kIiiiiiiik...', '....kkkkkkkk....', '...kigGGGGgik...', '...kiGTNNTGik...', '...kiGNkNkTik...', '...kiGNNNNTik...', '...kiGTkkTGik...', '...kigGTTGgik...', '....kkkkkkkk....', '...kIiiiiiiik...', '...kkkkkkkkkk...', '................'],
    fish: ['................', '................', '.....k.k.k......', '...kkbkbkbk..k..', '..kBBkbkbkbkkBk.', '.kBbbbkbkbkkBbk.', 'kBkkbbkbkbkkbk..', 'kbkTbbbBbBbBbk..', 'kBbkbbsbsbsbsk..', '.kkkkbkbkbkkbk..', 'kBkBkskbkbkkBbk.', '.kbbbskbkbkbkbsk', '..kkkkkbkbk..kk.', '.....k.k.k......', '................', '................'],
    skull: ['....kkkkkkk.....', '..kkBBBbbbbkk...', '.kBBBbbbbbbbsk..', '.kBBbbbbbbbbsk..', '.kBbbbbbbbbbsk..', '.kbkkkbbbkkksk..', '.kbkokbbbkoksk..', '.kbkkTkbkkkTsk..', '.ksbkkbkbbkksk..', '..kbbbkkkbbsk...', '...kbbbbbbsk....', '...kBkBkYkBk....', '...kbkbkZkbk....', '....kkkkYkk.....', '.......kkk......', '................'],
    coffin: ['.....kkkkk......', '....kWWWwwk.....', '...kWwwBwwdk....', '..kWwwwBwwwdk...', '.kWwwBBBBBwwdk..', '.kwwwssBsswwdk..', '..kwwwwBwwwdk...', '..kwwwwBwwwdkkk.', '...kwwwBwwdkYZYk', '...kwwwswwdkYkYk', '...kkkkwwwdkyyyk', '..kYZYYkwdkkkkk.', '.kYkYkYYkkkYZYyk', '.kYYkYYYYYkYkYyk', '.kyyyyyyyykyyyyk', '..kkkkkkkkkkkkk.'],
    coins: ['................', '................', '.....kkkkk......', '....kkYZYkk.....', '....kYkYkyk.....', '....kYYkYyk.....', '....kkyyykk.....', '..kkkkkkkkkkkk..', '.kkYZYkkkkYZYkk.', '.kYkYkykkYkYkyk.', '.kYYkYykkYYkYyk.', '.kkyyykkkkyyykk.', '..kkkkkkkkkkkk..', '..kyYYYYYYYYyk..', '...kkkkkkkkkk...', '................'],
    bottle: ['......kkkk......', '......kCck......', '......kCck......', '.....kkkkkk.....', '......kTgk......', '......kTgk......', '.....kTggGk.....', '....kTgGGggk....', '...kTgGNNGggk...', '...kTGNNNNGgk...', '...kgGkNNkGgk...', '...kgGNNNNNgk...', '...kgGNkkNGgk...', '...kggGNNGggk...', '....kkggggkk....', '......kkkk......'],
    helm: ['.....kkkkkk.....', '...kkIIiiiikk...', '..kIIiiiiiiiik..', '..kIiiiiiiiiik..', '.kkkkkkkkkkkkkk.', '.kiikBbbbbbkiik.', '..kkkkkbbkkkkk..', '...kbkTkbkTkk...', '...kbkkkbkkkk...', '...kbbbkkbbsk...', '....kbbbbbsk....', '....kBkBkBkk....', '....kbkbkbk.....', '....vkkkkkv.....', '...v.....v......', '................'],
    hand: ['.....kkkkkk.....', '....k112223k....', '...k11222233k...', '..kk12222233kk..', '.kBkk222233kkBk.', '.kbk.k2233k.kbk.', 'kBk.kBkkkBkk.kBk', 'kbkkkbkkkbkkkkbk', 'kbskkbkkBkbkkbsk', '.kbkkbskbkbkkbk.', '.kbbkkbkbkbkbbk.', '..kbbbbbbbbbsk..', '...kbbbbbbbsk...', '....kbskkbsk....', '....kbk.kbsk....', '....kk...kk.....'],
  };
  const CACHE = new Map(), paint = (rows, pal) => { const [c, g] = A.canvas(16, 16); rows.forEach((row, y) => { for (let x = 0; x < 16; x++) { const q = pal[row[x]]; if (q) { g.fillStyle = q; g.fillRect(x, y, 1, 1); } } }); return c; };
  SEA.styxIcon = (it) => { const ic = ICON[it.name]; if (!ic) return null; const key = ic + (it.gem || ''); let c = CACHE.get(key); if (!c) { const col = it.gem && (G.gemInfo(it.gem) || {}).color; CACHE.set(key, c = paint(ART[ic], col ? Object.assign({}, INK, { 1: A.plain(col, 0.5), 2: col, 3: A.plain(col, -0.35) }) : INK)); } return c; }; // (a gem is of its own colour)

  // ---- float and rod: a little skull with a light in its eyes on a finger bone; and a rod of bone, its rings of ghost light ----
  SEA.STYX_FLOAT = [['...b...', '...b...', '..kkk..', '.kwwpk.', 'kwwwwsk', 'kTkwTkk', 'kkkwkkk', '.kwwsk.', '.kwkwk.', '..kkk..'], { k: '#1c0e14', b: '#e8dcb8', p: '#ffffff', w: '#efe5c8', s: '#b8a884', T: '#7dffc0' }];
  const ROD = { '#6a4020': '#4c4638', '#dcb47c': '#8d8468', '#a06a36': '#c9bd98', '#cc9a58': '#ece2c4', '#ffe9a8': '#7dffc0', '#f4f6fa': '#d8ffec' };
  SEA.rodTint = () => (soul() ? ROD : null);
})();
