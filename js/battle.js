// ===== WARCAMP — combat simulation =====
// A picture from the second painter (js/easel.js) brings a copy of what hangs from it: whips, chains, censers. The same contents are the same line, or it would be made anew with every such picture and never swing
G.INFECT = { hp: 0.4, atk: 0.5, spd: 0.8, spread: true }; // how strong the infected come back; whom a Plague Bearer or his risen slay: his def's infectK, 75% of what they were (user, 25 Dec)
G.ropeSpec = (() => { const seen = new WeakMap(), by = new Map(); return (s) => { let q = seen.get(s); if (!q) { const k = JSON.stringify(s); q = by.get(k); if (!q) by.set(k, (q = s)); seen.set(s, q); } return q; }; })();
// cfg: { biome, seed, allies:[{card,x,y}], enemies:[{card,x,y}], atkMul, tutorial }
G.Battle = function (cfg) {
  const A = G.Art, R0 = A.rng(cfg.seed || 1), S = G.Sfx || { play() {} };
  // R: the battle's seeded random stream. While a squad spawns, R draws from that squad's own stream (seeded by the battle
  // and the squad): placing, moving or picking up units at deploy then never moves anyone else (the enemy army stays put)
  let RS = R0; const R = () => RS();
  const squadRng = (team, key) => { let h = (cfg.seed || 1) ^ (team ? 0x3c6ef372 : 0x1b873593); for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 0x01000193); return A.rng(h); };
  G.SUDDEN_DEATH = G.SUDDEN_DEATH || 120;
  const T = cfg.terrain || G.Terrain(cfg.biome || 0, cfg.seed || 1, { fortress: !!cfg.fortress, w: cfg.w, h: cfg.h, ship: cfg.ship, scene: cfg.scene, open: cfg.open, throne: cfg.throne });
  // player relics that act in combat (team 0 only)
  const REL = new Set(cfg.relics || (G.Run && G.Run.s && G.Run.s.relics) || []);
  const MED = REL.has('fieldmedic') ? G.MEDIC[1] : REL.has('bandage') ? G.MEDIC[0] : 0;
  const B = { T, units: [], proj: [], parts: [], decals: [], items: [], texts: [], bolts: [], rings: [],
    beams: [], rises: [], time: 0, over: false, winner: -1, endT: 0, shake: 0, started: false, traits: [[], []], tv: [{}, {}], tlv: [{}, {}] };
  const FX = G.FX(B, R); B.FX = FX;
  // ---------- battle stats: per card (a squad's bodies add up), both teams ----------
  // dmg: health actually removed from enemies (after armor and resists, no overkill) · heal: health actually restored (no
  // overheal) · tank: raw damage taken before armor, resists, damage reduction and shield blocks (a killing blow counts
  // only the share that landed). Player spells credit a 'Spells' row; summons get rows of their own.
  // CREDIT: set while a player spell's effects run (incl. its timed ticks and projectiles); ACTOR: the unit whose
  // ability / passive / channel is resolving, for effects that don't name a source.
  B.stats = new Map(); let CREDIT = null, ACTOR = null;
  function statRow(e) {
    if (!e) return null;
    if (e === 'spells') { let r = B.stats.get('spells'); if (!r) B.stats.set('spells', (r = { key: 'spells', spell: true, team: 0, dmg: 0, heal: 0, tank: 0, by: { dmg: {}, tank: {} } })); return r; }
    if (!e.card) return null;
    const team = e.charm ? e.charm.team : e.team, key = team + ':' + (e.card.uid || '?') + (e.summoned ? ':' + e.card.id : '');
    let r = B.stats.get(key);
    if (!r) B.stats.set(key, (r = { key, team, id: e.card.id, tier: e.card.tier || 1, card: e.summoned ? null : e.card, summoned: !!e.summoned, dmg: 0, heal: 0, tank: 0, by: { dmg: {}, tank: {} } }));
    return r;
  }
  const teamOf = (e) => (e === 'spells' ? 0 : e.charm ? e.charm.team : e.team);
  // what kind of damage it was, for the stats screen (js/scenes.js drawStats; user, 29 Dec: "Make it so the stats screen shows damage type by color, so fire damage is orange, physical is grey, etc."): the element it has, or else plain magic (what a caster or a spell does
  // without an element) or a plain blow. Only counted, it changes nothing
  const MAGICAL = new Set(['arcane', 'bolt', 'radiant', 'firebolt', 'fireball']), ELEM = { burn: 'fire', fire: 'fire', frost: 'frost', lightning: 'lightning', poison: 'poison', acid: 'acid', radiant: 'holy' };
  const dmgKind = (who, type) => { if (type) return ELEM[type] || 'magic'; if (who === 'spells') return 'magic'; const d = who && who.def; if (!d) return 'phys'; if (d._mgk == null) d._mgk = d.ray || (d.ranged && MAGICAL.has(d.proj)) ? 2 : G.Cast && G.Cast.is(d) ? (d.ranged ? 2 : 1) : 0; return d._mgk > 1 || (d._mgk && ACTOR === who) ? (d.proj === 'radiant' ? 'holy' : 'magic') : 'phys'; }; // (1: he strikes by hand, only what he casts is magic)
  function statHit(who, t, dealt, raw, type) { // who: the credited source (a unit, 'spells' or null)
    const rt = statRow(t), rs = statRow(who), k = dmgKind(who, type); if (rt) { rt.tank += raw; rt.by.tank[k] = (rt.by.tank[k] || 0) + raw; }
    if (rs && teamOf(who) !== teamOf(t)) { rs.dmg += dealt; rs.by.dmg[k] = (rs.by.dmg[k] || 0) + dealt; }
  }
  function statHeal(who, u, amt) { if (!(amt > 0)) return; const w = who && teamOf(who) === teamOf(u) ? who : u, r = statRow(w); if (r) r.heal += amt; } // (set off by a foe's blow or spell it is its own healing: it used to count for nobody)
  const ownHeal = (u, h0) => { if (!B.over) statHeal(u, u, u.hp - Math.max(0, h0)); }; // (what mends it by itself, a relic too: user, 31 Dec "'Healing' stat should count passive healing that a unit heals in a fight, like healing from bandage relic for example")
  B.statRows = () => { for (const u of B.units) if (u.card) statRow(u); return [...B.stats.values()]; }; // every fielded card has a row, even at 0
  // the same ability doesn't stack on one unit: a second cast (by the same unit or another of its kind) refreshes the
  // buff, keeping the stronger value and the longer time. Different abilities, spells and auras still add up
  const abilSrc = () => { const a = ACTOR; return a && a.def && a.def.ability ? 'ab:' + a.def.ability.id : null; };
  function addBuff(u, b, src) { if (src) { b.src = src; const o = u.buffs.find((x) => x.src === src && x.k === b.k); if (o) { const stronger = b.k === 'armor' || b.k === 'hot' || b.k === 'ls' ? b.v > o.v : Math.abs(b.v - 1) > Math.abs(o.v - 1); if (stronger) o.v = b.v; o.t = Math.max(o.t, b.t); return; } } u.buffs.push(b); }
  const withCtx = (k, v, f) => { const pc = CREDIT, pa = ACTOR; if (k === 'c') CREDIT = v; else ACTOR = v; try { return f(); } finally { CREDIT = pc; ACTOR = pa; } };
  T.onSpawn = (k, x, y) => (k === 'smoke' ? FX.smoke(x, y) : FX.splinters(x, y));
  const X0 = Math.max(6, (T.campX || 0) + 4), X1 = T.wallX ? T.wallX - 6 : T.W - 6, Y0 = T.Y0 != null ? T.Y0 : 26, Y1 = T.Y1 != null ? T.Y1 : T.H - 6; // (a ship keeps everyone between its rails)
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const warned = {}, warnOnce = (k, e) => { if (!warned[k]) { warned[k] = 1; try { console.warn('[warcamp]', k, (e && e.message) || e || ''); } catch (_) {} } };
  const MAXU = 140; // unit cap (summons, risen zombies)
  const DRY = { h: 20 };
  function safeSprite(key, tier) {
    try { const sp = A.sprite(key, tier); if (sp && sp.walk && sp.walk[0] && sp.walk[0].c) return sp; } catch (e) { warnOnce('sprite:' + key, e); }
    return A.sprite('footman', tier);
  }
  const tierVal = (v, tier) => (Array.isArray(v) ? (v[tier - 1] != null ? v[tier - 1] : v[v.length - 1]) : v);
  const yTopOf = (u) => Math.max(Y0, 26 + (u.def && u.def.rooted ? u.spr.h : u.def && u.def.tall ? u.def.tall : u.big ? 62 : u.spr.h > 40 ? 30 : 0)); // tall sprites stop short of the top edge (they'd be drawn off the field)
  // The enemy's base (their palisade, a fortress, the boss's castle, a den's cliff) is a wall: a whole body stays on this side
  // of it, not only its feet. bodyOf: how far the drawn body reaches behind and in front of its feet; maxX: the furthest
  // right a unit can stand at depth y (a long tail or a raised weapon may still brush the stones)
  const bodyOf = (u) => { if (u._bxS === u.spr) return u._bx; let r = [u.rad || 6, u.rad || 6]; try { const f = u.spr.walk[0]; if (f.box) r = f.box.slice(0, 2); /* (its painter says how big it is) */ else { const b = G.bboxOf(f.c); r = [f.ax - b.x0, b.x1 - f.ax]; } } catch (e) { warnOnce('body', e); } u._bxS = u.spr; return (u._bx = r); }; // (a shape-changer is measured again)
  const maxX = (u, y) => (T.baseAt ? Math.min(X1, T.baseAt(y == null ? u.y : y) - 3 - Math.max(4, Math.min(46, ...bodyOf(u)))) : X1);
  const clampU = (u) => { if (u.pin) { u.x = u.pin[0]; u.y = u.pin[1]; return; } u.x = Math.max(X0, Math.min(maxX(u), u.x)); u.y = Math.max(yTopOf(u), Math.min(Y1, u.y)); }; // pin: rooted in place (a kraken's tentacle over the rail)
  // distance for reaching a target: a big unit held back from the top edge still reaches what stands in the strip above it
  // (it's tall enough to lean over), or something hugging the top edge could never be hit
  // (the same goes for the base's wall: a big one that can't squeeze up to it still reaches a small one standing against it)
  // The great ones are drawn far wider than the round body they push with (a Fourfist 94 px, its body 32), and two of them fought standing in one another, the smaller out of sight (user, 25 Dec).
  // So there is a gap between two that meet, as wide as their pictures ask for (GIRTH.k of what they reach out in front, beyond their round bodies) and only sideways: across the field it is their depth
  // that counts. It is the gap of the two, the same for either: both strike across it, so nobody has gained any reach. (w: that much of it where one of them is small and stands at the other's feet)
  G.GIRTH = G.GIRTH || { k: 0.72, rad: 8.5, w: 0.45, most: 34, foe: 0.9, own: 0.3, step: 14 };
  const large = (u) => u.rad >= G.GIRTH.rad, low = (u) => !(u.alt > 6 || u.z > 4 || u.pin || u.sw && u.aloft || u.def.holeFight);
  // WHERE TWO PICTURES MEET (js/reach.js: how far blow and body really go, row by row above the ground): the distance between their feet at which u's blow just gets into t, 0 if nobody knows (flyers, shooters, chains)
  const RQ = G._reachQ || (G._reachQ = { p: {}, t: new Map(), n: 0 }), letters = (s) => Array.from(s, (ch) => { const v = ch.charCodeAt(0); return (v > 92 ? v - 36 : v - 35) * 2; });
  const profOf = (u) => { if (u._rchD === u.def) return u._rch; const k = u.def.sprite + ':' + u.tier; let v = RQ.p[k]; if (v === undefined) { const q = G.REACH && G.REACH[k]; v = RQ.p[k] = q ? { i: ++RQ.n, m: Math.max(0, ...letters(q[0])), A: letters(q[0]), F: letters(q[1]), K: letters(q[2]) } : null; } u._rchD = u.def; return (u._rch = v); };
  function strikeAt(u, t, behind) { if (u.def.holeFight || (u.def.ranged && !u.meleeMode) || !low(u) || !(low(t) || t.def.holeFight && !t.gone)) return 0; const a = profOf(u), b = a && a.A.length ? profOf(t) : null; if (!b) return 0; const k = (a.i * 2048 + b.i) * 2 + (behind ? 1 : 0); let v = RQ.t.get(k);
    if (v === undefined) { const T = behind ? b.K : b.F; v = 0; for (let r = 0; r < a.A.length; r++) { const f = Math.max(T[r - 1] || 0, T[r] || 0, T[r + 1] || 0); if (a.A[r] > 0 && f > 0) v = Math.max(v, a.A[r] + f); } RQ.t.set(k, v); } return v ? Math.max(8, v * ((u.elderK || 1) + (t.elderK || 1)) / 2 - 3 - Math.min(12, 0.2 * Math.max(0, v - a.m - 12))) : 0; } // (into a long neck a little deeper than into a shield)
  // The same at a slant (user, 26 Dec: "certain units that are fighting against larger ones at a diagonal seem to be hitting from range. Ensure each unit has its own realistic range, and must make contact with weapons to fight").
  // Both are drawn turned to one of eight ways (js/motion.js heading, js/eight.js): from the side a sword goes out its whole length, on the slant seven tenths of it and a little down or up the screen, and a hydra that has turned to
  // someone else is not half as long. So the two pictures are laid over each other the way they are drawn, at the angle they stand at (sixteen steps from straight below to straight above), and the farthest distance at which a row of the blow still
  // ends in the other's body counts. Measured at the landing of 744 blows against big ones (work/reach/contact.js): between 15 and 35 degrees every fourth blow had more than 6 px of air in it
  const TLT = 0.34, AT2 = G._reachA || (G._reachA = new Map());
  function strikeAng(u, t, behind) { const flat = strikeAt(u, t, behind); if (!flat) return 0; const sd = t.x < u.x ? -1 : 1, dx = Math.abs(t.x - u.x), dy = t.y - u.y, j = Math.round(Math.atan2(dy, dx) / Math.PI * 16), th = t._mo && t._mo.th, w = th == null ? (behind ? 0 : 4) : ((Math.round(th / Math.PI * 4) * sd + (sd < 0 ? 4 : 0)) % 8 + 8) % 8; // (w: which way t is turned, in eighths, 0: its back to u, 4: facing it, 2: toward you)
    if (!j && (w === 0 || w === 4)) return flat; const a = profOf(u), b = profOf(t), ku = u.elderK || 1, kt = t.elderK || 1, key = ((((a.i * 2048 + b.i) * 17 + j + 8) * 8 + w) * 64 + Math.round(ku * 16)) * 64 + Math.round(kt * 16); let v = AT2.get(key); if (v !== undefined) return v;
    const an = j * Math.PI / 16, C = Math.cos(an), S = Math.sin(an), vw = Math.max(-2, Math.min(2, Math.round(Math.atan2(S * 1.5, C) / Math.PI * 4))) * Math.PI / 4, ca = Math.cos(vw), sa = Math.sin(vw) * TLT, wt = w * Math.PI / 4, ct = Math.cos(wt), st = Math.sin(wt) * TLT, br = t.rad / kt, act = Math.abs(ct);
    const near = ct > 0.1 ? b.K : b.F, far = ct > 0.1 ? b.F : b.K, sn = ct > 0.1 ? st : -st, NR = Math.max(near.length, far.length), ext = (L, i) => (act > 0.1 ? Math.max((L[i] || 0) * act, L[i] || near[i] ? br * (1 - act) : 0) : near[i] || far[i] ? Math.min(br, Math.max(near[i] || 0, far[i] || 0)) : 0); // (ext: how wide it stands on that side, that high up; in a view from the front or from behind only as wide as its round body)
    const wide = (L) => { const o = new Float64Array(NR + 2); for (let i = -1; i <= NR; i++) o[i + 1] = Math.max(ext(L, i), ext(L, i + 1), i > 0 ? ext(L, i - 1) : 0) * kt; return o; }, EN = wide(near), EF = wide(far), H4 = 1 / (4 * kt), nA = a.A.length; // (row by row, a row up and down with it)
    const meets = (D) => { const X = D * C, Y = D * S; for (let r = 0; r < nA; r++) { const L = a.A[r] * ku; if (L <= 0) continue; const h9 = Y + (r * 4 + 2) * ku; for (let q = 1; q > 0.3; q -= 0.2) { const ox = X - L * q * ca, ax = ox < 0 ? -ox : ox, f = act > 0.1 ? Math.min(ax / act, 40) * sn : 0, i = Math.floor((h9 - L * q * sa + (ox >= 0 ? -f : f)) * H4) + 1; if (i < 0 || i > NR + 1) continue; const e = (ox >= 0 ? EN : EF)[i]; if (e > 0 && ax <= e) return true; } } return false; };
    v = 0; for (let D = Math.ceil(flat + 3) + 14; D > 4; D -= 3) if (meets(D)) { v = D < Math.ceil(flat + 3) + 14 && meets(D + 2) ? D + 2 : D < Math.ceil(flat + 3) + 14 && meets(D + 1) ? D + 1 : D; break; }
    v = v ? Math.max(6, v - 3) : 6; AT2.set(key, v); return v; }
  // A big body is struck where it begins, not at its middle. So for an ability, a channel, a blast (atBody, nearX) a big foe counts as being where the nearest part of it is: a stomp in front of a hydra catches the hydra
  // (measured to its middle, fifty abilities missed it from the very spot they were cast at). It is only set there while the ability looks around (v._sx: by how much), and whatever moves it then moves it from its own place
  const LEAN = new WeakMap(), bodyTo = (v, side) => { const p = large(v) && low(v) ? profOf(v) : null; if (!p) return 0; let q = LEAN.get(p); if (!q) { const m = (T) => { let a = 0; for (let i = 0; i < 13 && i < T.length; i++) a = Math.max(a, T[i]); return a + 6; }; /* (a hand's breadth into it) */ LEAN.set(p, q = [m(p.F), m(p.K)]); } const e = q[side > 0 ? 0 : 1] * (v.elderK || 1) - v.rad; return e > 8 ? e : 0; };
  const nearX = (v, x, own) => { const x0 = v.x - (v._sx || 0), dx = x - x0; return x0 + Math.sign(dx) * Math.min(bodyTo(v, dx * v.face), Math.max(0, Math.abs(dx) - v.rad - (own || 0))); }; // (own: how far the one who asks stands out in front himself: nothing is nearer to a dragon than its own snout)
  const ownFront = (u) => { const p = profOf(u); if (!p) return bodyOf(u)[1] * G.GIRTH.k; let a = 0; for (const f of p.F) a = Math.max(a, f); return a * 0.8 * (u.elderK || 1); };
  let SHF = false, bigT = -1, bigL = []; const bigs = () => { if (bigT !== B.time) { bigT = B.time; bigL = B.units.filter((v) => v.alive && v.rad >= G.GIRTH.rad && !v.gone); } return bigL; };
  function atBody(u, fn) { if (SHF || !bigs().length) return fn(); let L = null, own = null; for (const v of bigL) if (v.alive && v.team !== u.team && !v.gone && !v.held && !v.swallowed) { if (own == null) own = ownFront(u); const s = nearX(v, u.x, own) - v.x; if (Math.abs(s) > 1) { v._sx = s; v.x += s; (L || (L = [])).push(v); } } if (!L) return fn();
    const n0 = B.tickers ? B.tickers.length : 0; SHF = true; const r0 = u.range, rf = u._free != null && !rngd(u) && u._free > r0 ? (u.range = u._free) : null; try { return fn(); } finally { SHF = false; if (rf != null && u.range === rf) u.range = r0; for (const v of L) if (v._sx) { v.x -= v._sx; v._sx = 0; } if (B.tickers) for (let i = n0; i < B.tickers.length; i++) if (!B.tickers[i]._by) B.tickers[i]._by = u; } } // (what goes on after the cast, a storm or a burning circle, looks around the same way)
  function girth(u, t) { const a = large(u) && !u._sx, b = large(t) && !t._sx; if ((!a && !b) || !low(u) || !low(t)) return 0; if (u._gV === t && u._gT === B.time && !u._sx && !t._sx) return u._gG; /* (asked for the same two several times a picture) */ const G9 = girth0(u, t, a, b); if (!u._sx && !t._sx) { u._gV = t; u._gT = B.time; u._gG = G9; } return G9; }
  function girth0(u, t, a, b) { let g = Math.min(G.GIRTH.most, Math.max(0, bodyOf(u)[1] * G.GIRTH.k - u.rad) * (a ? 1 : 0) + Math.max(0, bodyOf(t)[1] * G.GIRTH.k - t.rad) * (b ? 1 : 0)); if (g <= 0) return 0; const ox = t.x - u.x, d9 = Math.hypot(ox, t.y - u.y); if (d9 < u.rad + t.rad + 110) { /* (farther apart than any arm is long it makes no difference) */ const cs = Math.max(0.2, Math.abs(ox) / (d9 || 1)), p = strikeAng(u, t, t.face * ox > 0), q = strikeAng(t, u, u.face * -ox > 0), m = Math.min(p || 1e9, q || 1e9); if (m < 1e9) { g = Math.min(g, (m - 4 - (u.rad + t.rad) * 0.85) / (0.9 * (a && b ? 1 : G.GIRTH.w) * cs)); if (g <= 0) return 0; } } /* (never farther apart than the one with the shorter arms can strike) */ const dx = Math.abs(u.x - t.x), dy = Math.abs(u.y - t.y); return g * (a && b ? 1 : G.GIRTH.w) * (dx / (Math.hypot(dx, dy) || 1)); }
  const reachDist = (u, t) => (u.pin ? dist(u, t) : Math.max(0, Math.hypot(Math.min(t.x, Math.max(u.x, maxX(u))) - u.x, Math.max(t.y, yTopOf(u)) - u.y) - girth(u, t)));
  // of two large ones the one with the smaller picture stands a little nearer to us, or it would fight behind the other's back
  const pic = (u) => (u._pcS === u.spr ? u._pc : ((u._pcS = u.spr), (u._pc = u.spr.h * (bodyOf(u)[0] + bodyOf(u)[1])))), shorter = (u, t) => pic(u) < pic(t) * 0.94;
  // foot length (px) + print shape per sprite
  const FOOT = { goblin: [2, 'bare'], goblin_sling: [2, 'bare'], goblin_sneak: [2, 'bare'], farmer: [2, 'boot'], hobbit: [2, 'bare'], archer: [2, 'boot'],
    orc: [3, 'boot'], kobold: [2, 'claw'], elf: [2, 'boot'], elf_ranger: [2, 'boot'], footman: [2, 'boot'], berserker: [3, 'boot'], pyro: [2, 'boot'],
    shadowblade: [2, 'boot'], warchief: [3, 'boot'], troll: [5, 'bare'], archmage: [2, 'boot'], cyclops: [8, 'bare'], wolf: [2, 'paw'],
    drake: [4, 'claw'], dragon: [9, 'claw'], wyrm: [9, 'claw'] };

  // ---------- units ----------
  // card.plague { hp, atk, spd }: it comes to the field already risen from the dead for Miasmar (js/units/miasmar.js), that share of itself
  function makeUnit(card, team, x, y) { const u = makeUnit0(card, team, x, y), k = card.plague; if (k) { u.maxhp *= k.hp; u.hp = u.maxhp; u.atk *= k.atk; u.speed *= k.spd; u.zombie = true; u.revives = null; } return u; }
  function makeUnit0(card, team, x, y) {
    const def = G.UNITS[card.id], tier = Math.max(1, Math.min(3, card.tier || 1)), st = G.tierStats(def, tier), spr = cfg.dry ? DRY : safeSprite(def.sprite, tier); // (dry: only the numbers are wanted, G.fieldUnits)
    const big = !!def.big || def.sprite === 'dragon' || def.sprite === 'wyrm';
    const K = G.SCALE;
    let rad = def.rad != null ? tierVal(def.rad, tier) : null;
    if (rad == null) rad = (big ? 26 * (def.sprite === 'wyrm' ? 1.2 : 1) : def.sprite === 'cyclops' ? 13 : def.sprite === 'troll' ? 9 : def.sprite === 'drake' ? 12 : def.sprite === 'wolf' ? 6 : Math.max(3, spr.h / K * 0.28)) * K;
    const shrink = G.artScale ? G.artScale(def.sprite, tier) : 1; rad *= shrink; // the biggest are drawn a notch smaller (G.ART_SHRINK): so is their footprint
    const tut = cfg.tutorial && team === 1;
    const hover = def.hover != null ? !!def.hover : def.sprite === 'archmage';
    const hp = tut ? 3 : st.hp * (card.boss && !def.emperor ? 1.25 : 1) * (card.alphaHp || 1) * (card.wk || 1), atk = tut ? 0.5 : st.atk * (team === 0 ? cfg.atkMul || 1 : 1) * (card.boss && !def.emperor ? 1.15 : 1) * (card.alphaAtk || 1) * (card.wk || 1); // (a final boss: its card says what it has, G.EMPERORS) alphaHp/Atk: a beast den's pack leader; wk: a boss wave's fine tuning (js/bosswaves.js)
    const armorAdd = team !== 0 ? 0 : REL.has('ironskin') ? 12 : REL.has('barkchips') ? 6 : 0;
    const fs0 = def.foot || FOOT[def.sprite] || [Math.max(2, Math.min(9, Math.round(rad / 3))), big ? 'claw' : 'boot'];
    // prints grow with the body: the set sizes fit the tier-1 sprite, so scale by how much taller this tier's sprite is
    let fk = 1; try { const t1 = (card.tier || 1) > 1 && spr.walk ? A.sprite(def.sprite, 1) : null; if (t1 && t1.walk) fk = (spr.walk[0].box ? spr.walk[0].box[2] : G.bboxOf(spr.walk[0].c).h) / Math.max(1, t1.walk[0].box ? t1.walk[0].box[2] : G.bboxOf(t1.walk[0].c).h); } catch (e) { fk = 1; }
    const fs = [Math.max(1.6, Math.min(20, fs0[0] * Math.max(1, fk) * (G.artScale ? G.artScale(def.sprite, 1) : 1))), fs0[1]]; // (fk is measured on the shrunk sprites; the set size fits the old tier-1 art)
    return {
      def, card, team, x, y, z: 0, vx: 0, vy: 0, vz: 0, mvx: 0, mvy: 0,
      tier: def.rarity === 'mythic' ? 3 : tier, // mythics fight with their strongest ability
      hp, maxhp: hp, atk, armor: st.armor + armorAdd, armorAdd, hpMul: st.hp ? hp / st.hp : 1, atkMul0: st.atk ? atk / st.atk : 1,
      range: def.range * K, speed: def.speed * K * (0.9 + R() * 0.2), aspd: def.aspd, atkT: 0.3 + R() * def.aspd,
      mana: 0, manaMax: def.ability ? def.ability.mana : 0, face: team ? -1 : 1, spr, rad, wrad: rad / shrink, big, foot: fs, // wrad: its weight class (the radius before the big-unit shrink) for knockback, stun and sweep rules
      hover, alt: hover && !G.Wings.has(spr) ? 24 : 0, aloft: false, tk: null, sw: null, fm: null, /* (wings of flesh and feather start on the ground and jump up: 'on the wing', below) */ poiseD: 0, grounded: 0, stun: 0,
      unarmed: false, invis: def.rogue ? 7 : 0, stalk: def.cls === 'assassin' && !def.rogue ? 8 : 0, wounds: [], burn: 0, burnDps: 0, buffs: [], anim: R() * 4, swing: 0, flash: 0,
      alive: true, tgt: null, retarget: 0, shotMul: 1, leapMul: 0, channel: null, pend: null, moving: false, heavy: !!def.heavy || big,
      stride: R() * 4, footSide: 1, after: 0, pounceChain: 0,
      blocker: G.shieldBlocks(def, tier), blockT: 0, blockK: 0, blockDir: 1, blocks: 0, fighting: false, // shield block: raise time left, impact recoil, side the shot came from
      status: {}, resist: def.resist || {}, revives: def.revive ? def.revive.slice() : null, gone: null, burrowCd: 2 + R() * 2,
      // trait-driven stats (filled by applyTraits)
      aspdMul: 1, ap: def.pow || 1, pow0: def.pow || 1, critC: 0, backMul: def.backstab || 3, backBonus: 0, dodge: 0, fireRes: 0, burnHit: 0, ls: def.lifesteal || 0, bloodrage: 0, regen: def.regen || 0, stunImm: false, rangerK: 0, gobFrenzy: false,
    };
  }
  function spawnCard(c, team, idx) {
    RS = squadRng(team, (team || c.card.uid == null ? '#' + idx : String(c.card.uid)) + ':' + c.card.id); // (enemies by their place in the army list, yours by card)
    try { spawnSquad(c, team); } finally { RS = R0; }
  }
  function spawnSquad(c, team) {
    const def = G.UNITS[c.card.id], n = c.card.n || G.tierStats(def, c.card.tier || 1).count;
    const cols = Math.ceil(Math.sqrt(n)), sp = (def.count >= 3 ? 9 : 13) * G.SCALE;
    for (let i = 0; i < n; i++) {
      const r = (i / cols) | 0, k = i % cols;
      const u = makeUnit(c.card, team, c.x + (r - (Math.ceil(n / cols) - 1) / 2) * sp * (team ? 1 : -1) + (R() - 0.5) * 3, c.y + (k - (cols - 1) / 2) * sp + (R() - 0.5) * 3);
      if (team && T.baseAt) u.x = Math.min(u.x, T.baseAt(u.y) - Math.min(90, bodyOf(u)[0]) - 6); // the army forms up clear of its own walls, tails and all
      clampU(u); B.units.push(u);
    }
  }
  cfg.allies.forEach((c, i) => spawnCard(c, 0, i));
  cfg.enemies.forEach((c, i) => spawnCard(c, 1, i));

  // ---------- traits (both teams) ----------
  function traitUnit(u) {
    const v = B.tv[u.team] || {}, lv = B.tlv[u.team] || {}, r = u.def.race, c = u.def.cls, X = (v[r] && G.TRAIT_X[r] && G.TRAIT_X[r][lv[r] - 1]) || {};
    if (r === 'Goblins' && v.Goblins) { u.aspdMul *= 1 + v.Goblins; u.gobFrenzy = lv.Goblins >= 2; u.gobBang = lv.Goblins >= 3; }
    if (r === 'Orcs' && v.Orcs) { u.bloodrage = v.Orcs; u.rageAt = X.rage || 0.5; if (X.feast) u.bloodFeast = X.feast; }
    if (r === 'Humans' && v.Humans) { u.armor += v.Humans; u.armorAdd += v.Humans; /* (kept when it changes its shape: a druid's bear, a werewolf) */ }
    if (r === 'Elves' && v.Elves) { u.dodge = v.Elves; u.riposte = lv.Elves >= 3; }
    if (r === 'Giants' && v.Giants) { u.maxhp *= 1 + v.Giants; u.hp = u.maxhp; u.stunImm = lv.Giants >= 2; u.quake = lv.Giants >= 3 ? 0.5 : 0; u.solo = G.SOLO[Math.min(3, lv.Giants) - 1] || 0; }
    if (r === 'Beasts' && v.Beasts) { u.ls += v.Beasts; u.packWild = lv.Beasts >= 3; }
    if (r === 'Plants' && v.Plants) { u.overgrow = v.Plants; u.overgrowLv = lv.Plants; } // (where it falls, brambles spring up: G.overgrowth, js/units/plants.js)
    if (r === 'Undead' && v.Undead) { if (!u.def.emperor && !u.def.noRise) u.undeadRise = v.Undead; /* (not Miasmar: he gets up in his second form as it is. User, 29 Dec: "Make it so miasmar doesnt recieve the revive passive of undead") */ u.raiser = lv.Undead >= 3; }
    if (r === 'Demons' && v.Demons) { u.burnHit = Math.max(u.burnHit, v.Demons); u.vsBurn = X.burn || 0; }
    if (r === 'Angels' && v.Angels) u.angelAura = v.Angels;
    if (r === 'Aberrations' && v.Aberrations) { u.manaDrain = v.Aberrations; u.mindBreak = lv.Aberrations >= 3; }
    if (r === 'Constructs' && v.Constructs) { u.dmgRed = v.Constructs; if (lv.Constructs >= 2) u.poisonImm = true; }
    // what comes with the species' own number (js/data.js G.TRAIT_X)
    if (X.hp && !u.def.emperor) { u.maxhp *= 1 + X.hp; u.hp = u.maxhp; } if (X.atk && !u.def.emperor) u.atk *= 1 + X.atk; /* (the four final bosses have their health and attack from G.EMPERORS alone, js/balance.js: a change of a species' bonus reaches their courts, not them) */ if (X.aspd) u.aspdMul *= 1 + X.aspd; if (X.ap) u.ap *= 1 + X.ap; if (X.armor) { u.armor += X.armor; u.armorAdd += X.armor; } if (X.regen) u.regen = Math.max(u.regen, X.regen); if (X.ls) u.ls += X.ls;
    if (r === 'Mythic' && v.Mythic) { u.maxhp *= 1 + v.Mythic; u.hp = u.maxhp; u.atk *= 1 + v.Mythic; }
    if (c === 'tank' && v.tank) { u.armor += v.tank; u.armorAdd += v.tank; u.holdFast = lv.tank >= 3 ? G.HOLD_FAST : 0; }
    if (c === 'brawler' && v.brawler) { u.maxhp *= 1 + v.brawler; u.hp = u.maxhp; u.atk *= 1 + v.brawler; }
    if (c === 'ranger' && v.ranger) { u.rangerK = v.ranger; u.farPierce = lv.ranger >= 3; }
    if (c === 'marksman' && v.marksman) { u.aspdMul *= 1 + v.marksman; if (lv.marksman >= 3) u.shot4 = B.units.indexOf(u) % 4; } // (shot4: counts its shots; the fourth is a sure critical hit. A squad's don't all fall together)
    if (c === 'assassin' && v.assassin) { u.critC = v.assassin; if (lv.assassin >= 2) u.backMul++; u.stabOn = lv.assassin >= 3; } // (stabOn: a kill readies another backstab, stabNext)
    if (c === 'mage' && v.mage) { u.ap *= 1 + v.mage; u.mana = u.manaMax * G.MAGE_MANA[Math.min(3, lv.mage) - 1]; u.weave = lv.mage >= 3 ? G.WEAVE : 0; } // (weave: a spell of one of them feeds the others, castU)
    if (c === 'summoner' && lv.summoner >= 2) u.mana = Math.max(u.mana, u.manaMax * 0.3);
    if (c === 'shapeshifter' && v.shapeshifter) { u.shiftEarly = v.shapeshifter; { const i = Math.min(3, lv.shapeshifter) - 1, k = u.def.druid || u.def.id === 'facetaker' ? 0.5 : 1; u.shiftHeal = [0.12, 0.2, 0.25][i] * k; u.shiftDmg = [0.12, 0.18, 0.24][i] * k; } /* (druids, Facetakers: half. Half of the health they had from it, 25 / 40 / 50 %, is harder blows in the new shape now: user, 26 Dec) */ if (u.def.id === 'facetaker') u.mana = u.manaMax * 2 * v.shapeshifter; /* (it turns by its mana, not by its health) */ u.shiftBack = lv.shapeshifter >= 3 ? 1 : 0; }
    if (c === 'support' && v.support) { u.supportAura = v.support; u.supportArmor = lv.support >= 3 ? 10 : lv.support >= 2 ? 5 : 0; u.supportMana = lv.support >= 3 ? G.SUPPORT_MANA : 0; }
    if (u.team === 0 && REL.size && G.SR) G.SR.unit(u, REL); // the species relics (js/relics.js)
    { const st = G.tierStats(u.def, u.card.tier || 1); u.hpMul = u.maxhp / Math.max(1, st.hp); u.atkMul0 = u.atk / Math.max(0.01, st.atk); } // (kept when it changes its shape or loses its mount)
  }
  function applyTraits(team, list) {
    const v = {}, lv = {};
    for (const t of list) if (t.level) { v[t.id] = t.val; lv[t.id] = t.level; }
    B.tv[team] = v; B.tlv[team] = lv;
    for (const u of B.units) if (u.team === team) traitUnit(u);
    if (v.Dragonkind) crownElder(team, v.Dragonkind, lv.Dragonkind);
  }
  // Elder Wyrm (the Dragonkind's bonus; user, 23 Dec): the strongest of them, by rarity, then tier, among equals the first one placed, wears the
  // crown of bones: it stands taller and has a quarter (G.ELDER) of the attack and health of every other Dragonkind on its side, at every level;
  // the levels raise all of them a little (4 / 8 / 12%)
  function crownElder(team, all, lv, again) { const share = G.ELDER != null ? G.ELDER : 0.25; /* (it is set further down: not yet there in the first battle of a session) */ const L = again ? [again] : B.units.filter((u) => u.team === team && u.alive && !u.summoned && u.def.race === 'Dragonkind'), last = L.find((u) => u.def.emperor && u.card.uid === 'boss2'); if (L.length < 2 && !last) return; /* (last: Omvara in her last form. The crown is hers, with the share of the four she came with, whoever still stands: user, 29 Dec: "so she wears the bone crown and gets those buffs") */
    const rank = (u) => G.RAR[u.def.rarity].idx * 2 + (u.def.rarity === 'mythic' ? 2.5 /* a mythic has only the one tier: its highest */ : [0, 1, 2.5][(u.card.tier || 1) - 1]); /* rarity first, then tier; but a tier 3 outranks a tier 1 of the next rarity up (never one two rarities up) */ let e = L[0]; for (const u of L) if (rank(u) > rank(e)) e = u; // (L is in the order they were placed)
    let hp = 0, atk = 0; if (last && G.FinalBoss) [hp, atk] = G.FinalBoss.courtWorth(last.def.id); else for (const u of L) if (u !== e) { hp += u.maxhp; atk += u.atk; }
    const h0 = e.maxhp, a0 = e.atk; e.maxhp += hp * share; e.hp = e.maxhp; e.atk += atk * share; e.hpMul *= e.maxhp / h0; e.atkMul0 *= e.atk / Math.max(0.01, a0); e.crown = { hp: hp * share, atk: atk * share, rh: e.maxhp / h0, ra: e.atk / Math.max(0.01, a0), k: e.def.emperor ? 1 : 1 + all }; e.elder = lv; e.elderK = e.def.emperor ? 1 : [1.1, 1.15, 1.2][lv - 1]; /* (a final boss is as large as the field allows) */
    for (const u of L) { const k = u.def.emperor ? 1 : 1 + all; u.maxhp *= k; u.hp = u.maxhp; u.atk *= k; u.hpMul *= k; u.atkMul0 *= k; } }
  B.crownAgain = (u) => { const v = B.tv[u.team] || {}; if (v.Dragonkind) crownElder(u.team, v.Dragonkind, B.tlv[u.team].Dragonkind, u); };
  if (G.activeTraits) {
    B.traits = [G.activeTraits(cfg.allies.map((c) => c.card)), cfg.tutorial ? [] : G.foeTraits(cfg.enemies.map((c) => c.card))];
    applyTraits(0, B.traits[0]); applyTraits(1, B.traits[1]);
  }

  const enemiesOf = (u) => B.units.filter((v) => v.alive && !v.gone && v.team !== u.team);
  const alliesOf = (u) => B.units.filter((v) => v.alive && !v.gone && v.team === u.team);
  const flying = (u) => u.alt > 6 || u.z > 10;
  // turn toward x, with a small dead-zone so a target straight above or below doesn't make the unit twitch about
  const faceTo = (u, x, dz = 3) => { const dx = x - u.x; if (dx > dz) u.face = 1; else if (dx < -dz) u.face = -1; };
  // can this melee unit hit it? Anything on (or swooping down to) the ground, and tall brutes reach a little higher
  const reachUp = (u, t) => !flying(t) || (u.def.swats ? t.alt + t.z <= u.spr.h * u.def.swats : t.alt + t.z <= Math.max(10, (u.spr.h || 20) * 0.3) && t.z < 10); // (swats: a kraken's arm fells what flies within its own height)
  // ---------- a thrown weapon / rock / axe: wind up, let fly from the hand, follow through ----------
  // u.throwA drives the throw poses (G.unitFrame → G.throwFrame, js/motion.js) and the release; style: 'arm' (an overhand
  // throw of what's in the hand), 'scoop' (stoop for a rock, heave it up overhead, hurl it), 'head' (a beast flings it with
  // a toss of the head). The shot leaves at the windup frame's hand (frame.hand, else its highest point) at the release.
  G.THROW = G.THROW || { wind: 0.3, follow: 0.26 };
  // thrown weapons (THROW-AI). Sharp ones (blades, axes, spears) that hit sink in and stick (×sharp damage, more than a
  // normal blow), and the thrower has lost it for this battle: it fights on with its fists (×fist melee damage). Blunt ones
  // (clubs, maces, staves) bounce off (×blunt: a normal blow) and come down nearby, to be fetched and thrown again. A miss
  // of either kind flies on past the target along its arc and comes down further on; the thrower walks over and picks it up.
  // Big brutes would rather heave a boulder off the field (js/props.js: it hits harder) than throw their own weapon.
  // One weapon is one weapon: u.arms = { n: how many it has in its hands (two for a dual wielder, G.weaponCount), max, out: its own ones it has thrown and
  // not lost: { flying: true } while in the air, { in: the body it sticks in, w: its entry in that one's stuckW }, then the thing lying on the ground }. Only a throw takes one out of a hand, only picking it up or pulling it out puts it back.
  for (const [k, v] of Object.entries({ one: 0.85, stone: 0.55 /* (a little stone off the ground, whoever throws it: well below a blow with its weapon. User, 25 Dec) */, stoneChance: 0.55, fist: 0.6, sharp: 1.5, blunt: 1.0, wChance: 0.4, grav: 300, keep: 4, fetchFight: 10, stuckT: 0.8, fetchT: 5, stats: { throws: 0, hits: 0, misses: 0, stuck: 0, bounced: 0, fetched: 0, deflected: 0, boulders: 0, rocks: 0, waitedForProp: 0, pulled: 0, pulledDead: 0, slipped: 0, fellOut: 0, inDead: 0, leftIn: 0 },
    // taking it back out of somebody (pullStart, below): pull: what that does to him (x a blow), pullT: the wrench (s), pullF: and after it, pullR: how far past its reach it still gets hold of it, goFor: how far it goes for it, run: how fast (x), scars: wounds kept on a body
    pull: 0.4, pullT: 0.24, pullF: 0.12, pullR: 4, goFor: 140, run: 1.25, scars: 8, bold: 0 /* 1: its only blade goes as easily as a club, now that it can be taken back (0: as before, only with nobody else to fight, or to kill) */ })) if (G.THROW[k] == null) G.THROW[k] = v; // (defaults: tunable from outside)
  G.SHARP_RE = /sword|axe|spear|lance|pike|pitchfork|trident|javelin|halberd|glaive|harpoon|shank|dagger|knife|blade|cleaver|sickle|scythe|scimitar|sabre|saber|rapier|katana|hatchet/;
  G.BLUNT_RE = /club|mace|hammer|mallet|staff|torch|maul|flail|cudgel|rod|scepter|sceptre|anchor|oar|pick/;
  G.weaponClass = (w) => (!w ? null : G.SHARP_RE.test(w) ? 'sharp' : G.BLUNT_RE.test(w) ? 'blunt' : null); // (bite, fists, claws, whips, chains, bows, wands: nothing to throw)
  // what a melee unit throws at a flyer it can't reach: the very weapon in its hand (more damage than a rock), if it has one it can let go of
  // (js/fx.js weaponImg) and it makes sense; big brutes heave a boulder instead; whips and bosses' weapons stay in hand
  function throwKind(u) {
    const w = (G.weaponOf ? G.weaponOf(u) : u.def.weapon) || '', cls = G.weaponClass(w);
    if (!cls || u.club || (u.card && u.card.boss) || u.def.noThrow || u.def.fly || /whip|chain|claw|bow|wand|twinblades/.test(w) || armsOf(u).n < 1 || !G.weaponImg || !G.weaponImg(u)) return null;
    return { w, cls };
  }
  const armsOf = (u) => u.arms || (u.arms = ((n) => ({ n, max: n, out: [] }))(G.weaponCount ? G.weaponCount(u) : 1));
  function armsSet(u) { const a = u.arms; u.unarmed = a.n < 1; u.oneLeft = a.n === 1 && a.max > 1; u.item = a.out.find((q) => !q.in) || null; u.disarmed = u.unarmed && !u.item; } // (disarmed: its weapon is in someone, it fights on with its fists till it gets there: pullStart)
  function armLost(u, tok) { if (!u || !u.arms) return; const k = u.arms.out.indexOf(tok); if (k >= 0) u.arms.out.splice(k, 1); armsSet(u); }
  function armLies(u, tok, it) { if (!u || !u.alive || !u.arms) return; const k = u.arms.out.indexOf(tok); if (k < 0) return; u.arms.out[k] = it; it.keepFor = u; armsSet(u); } // (it has come down: there to be fetched)
  const ownerOf = (w) => { const o = w && w.own; return o && o.alive && o.arms && o.arms.out.includes(w.tok) ? o : null; }; // (of one that sticks in somebody: who could take it back)
  // is it worth letting go of? A second one in the other hand, or a throw that kills: yes. Its only one: never while there is anybody it could fight with it,
  // on the ground or coming down from the air to strike; what bounces off and can be fetched goes a little more easily
  function worthThrow(u, t, wk) {
    if (t.hp <= u.atk * G.THROW[wk.cls] * 0.85 * (1 - G.armorPct(t.armor) / 100) || armsOf(u).n > 1) return true;
    if (u.heavy || u.blocker) return false; // (a big one tears up a lump instead; behind a shield it wants its other hand armed: without it, it can't hold its guard)
    const keeps = wk.cls === 'sharp' && !G.THROW.bold; return !enemiesOf(u).some((v) => !(v.invis > 0) && (!flying(v) ? keeps || dist(u, v) < 70 : keeps && !rngd(v)));
  }
  function throwStyle(u, kind) { const w = u.def.weapon; if (kind === 'rock' || kind === 'boulder') return w === 'bite' || u.def.body === 'quad' ? 'head' : 'scoop'; return 'arm'; }
  function throwAct(u, t, o, opt = {}) {
    if (!t || !u.spr) return false;
    const k = Math.max(0.85, Math.min(1.3, Math.sqrt((u.spr.h || 20) / 22))), style = opt.style || throwStyle(u, o.kind);
    u.throwA = { t: 0, T1: (opt.wind || G.THROW.wind) * k * (style === 'scoop' ? 1.35 : 1), T2: (opt.follow || G.THROW.follow) * k, tgt: t, o, opt, style, kind: o.kind, done: false };
    if (opt.unarm && G.Eight && G.Eight.ahead && u._e8n) { const one = armsOf(u).n > 1, L = G.Eight.lives(u.def.sprite) || {}, n = L.idle || 24, P = [{ unarmed: !one, throw: 1, k: 5 }]; for (let i = 0; i < 8; i++) P.push(Object.assign(one ? { unarmed: false, one: 1 } : { unarmed: true }, { walk: i / 2 })); P.push(Object.assign(one ? { unarmed: false, one: 1 } : { unarmed: true }, { idle: 1, ii: 0, in: n })); G.Eight.ahead(u, P); } // (the pictures of its empty hand are painted while it winds up)
    u.swing = 0; u.pend = null; faceTo(u, t.x, 1); return true;
  }
  function throwHand(u) { // where the shot leaves: the hand of the windup frame, moved with the body's pose, in world space (x, ground y, height z)
    const A = u.throwA, f = G.throwFrame ? G.throwFrame(u, 'wind') : null, fr = f || u.spr.walk[0];
    let lx, ly; if (fr.hand) [lx, ly] = G.handPt(fr); else if (A.style === 'head' && fr.face) { lx = fr.face.x - fr.ax + fr.face.r * 0.8; ly = fr.face.y - fr.ay + fr.face.r * 0.4; } else { const tp = A.style === 'scoop' ? G.holdPoint(u, fr) : G.topPoint(fr); lx = tp[0]; ly = tp[1]; }
    if (u._hC && B.time - u._hAt < 0.1 && A.style !== 'arm') return { x: u.x + u._hC[0], y: u.y, z: Math.max(2, -u._hC[1]) }; // (it was drawn there just now: js/props.js)
    const vf = G.Motion ? G.Motion.faceOf(u) : u.face, [hx, hy] = G.Motion ? G.Motion.xf(u, lx, ly, B.time, B) : [lx, ly];
    return { x: u.x + vf * hx, y: u.y, z: Math.max(2, u.alt + u.z - hy) };
  }
  function throwTick(u, dt) {
    const A = u.throwA; A.t += dt; if (!A.done) { u.vx *= 0.6; u.vy *= 0.6; u.atkT -= dt; } // (the cooldown keeps running: a throw costs no extra time)
    if (u.held || u.grab || (u.status.frozen > 0)) { u.throwA = null; return; }
    if (!A.done) {
      let t = A.tgt;
      if (!t || !t.alive || t.gone || (t.invis > 0 && t.team !== u.team)) { // its mark is gone: the nearest other one (else lower the arm)
        t = A.opt.retarget ? A.opt.retarget(u) : enemiesOf(u).filter((v) => !(v.invis > 0) && (A.opt.any || flying(v)) && dist(u, v) < (A.opt.range || 140)).sort((a, b) => dist(u, a) - dist(u, b))[0];
        if (!t) { u.throwA = null; u.atkT = Math.min(u.atkT, 0.25); return; } A.tgt = t; }
      faceTo(u, t.x, 1); if (A.opt.unarm && armsOf(u).n < 1) { u.throwA = null; return; }
      if (A.t >= A.T1) {
        A.done = true; const h = throwHand(u), o = Object.assign({}, A.o, { x: h.x, y: h.y, z: h.z, sx: h.x, sy: h.y, sz: h.z, dir: u.face });
        if (o.kind === 'weapon' && !o.img && G.weaponImg) o.img = G.weaponImg(u); if (o.kind === 'boulder' && !o.img && A.img) o.img = A.img; // (the very lump it tore up)
        if (A.opt.unarm) { o.own = { flying: true, t0: B.time }; u.arms.n--; u.arms.out.push(o.own); armsSet(u); } // out of its hand: a miss, it goes to fetch it; a hit, it's gone (own: this one of its weapons, as the shot carries it)
        shoot(u, t, o); FX.dust(u.x + u.face * 2, u.y, A.style === 'arm' ? 3 : 5); // (shoot plays the throw)
        manaHit(u); if (o.kind === 'weapon') G.THROW.stats.throws++; else if (o.kind === 'boulder') G.THROW.stats.boulders++; else if (o.kind === 'rock') G.THROW.stats.rocks++;
        if (A.opt.onRelease) { try { A.opt.onRelease(B.api, u, t, h); } catch (e) { warnOnce('throw.onRelease', e); } } // h: the hand it left from
      }
    } else if (A.t >= A.T1 + A.T2) u.throwA = null;
  }
  // (sp: from a spell of yours, War Drums or Battle Hymn: two of them on one unit add up, +40% and +40% are +80%, instead of multiplying)
  const buff = (u, k) => { let m = k === 'armor' ? 0 : 1, s = 0; for (const b of u.buffs) if (b.k === k) { if (k === 'armor') m += b.v; else if (b.sp) s += b.v - 1; else m *= b.v; } return s ? m * (1 + s) : m; };
  const buffSum = (u, k) => u.buffs.reduce((m, b) => (b.k === k ? m + b.v : m), 0);
  const stunU = (v, s) => { if (!v.stunImm) v.stun = Math.max(v.stun, s); };
  const SHOCK_MANA = 0.5; // shocked: a unit builds mana at half the rate
  // MANA (user, 27 Dec: "units should gain mana for their ability by attacking, slowly over time, and by getting attacked ... you could make it so melee units / tanks recieve more mana from getting attacked, while ranged units recieve more from attacking.
  // I just want units to not get stuck without an ability in a combat"). hit: for each blow or shot of its own; time: a second, whatever happens; hurt: for the whole of its health lost (half of it lost: half of this). kill: for each it fells with a blow of its own. Those its
  // ability fells give none, nor does anybody a summoner has called up: that is what let whoever strikes many at once cast again and again on the Goblin King's court.
  const MANA = (G.MANA = G.MANA || { hit: { tank: 5, melee: 6.5, ranged: 9.5 }, time: { tank: 1.6, melee: 1.6, ranged: 1.4 }, hurt: { tank: 52, melee: 46, ranged: 26 }, kill: 6, fell: 4, pack: 0.5 /* (time: half as much for each of a pack of three or more, or every rat would have its turn) */ } /* (before: 10 a blow, 40 for all its health, 8 a kill for everyone) */);
  const manaRole = (u) => (rngd(u) ? 'ranged' : u.def.cls === 'tank' ? 'tank' : 'melee');
  const gainMana = (u, amt, src) => { if (!u.manaMax || !(amt > 0)) return; const m = Math.min(u.manaMax - u.mana, amt * (u.status && u.status.shock > 0 ? SHOCK_MANA : 1) * (u.auraMana || 1)); if (m <= 0) return; u.mana += m; if (B.manaLog) { const L = u._ml || (u._ml = { hit: 0, time: 0, hurt: 0, kill: 0, cast: 0 }); L[src] += m; } };
  // MANA DRAINED (user, 27 Dec: "Abberations mana drain should be capped after a certain amount of time when hitting the same exact unit over and over, so that in a 1v1 the other unit gets to cast at least once"): one and the same foe is drained by one
  // and the same unit for G.SAP.sec seconds, counted from its first drop; then its mind is closed to that one until it has cast its ability. sapMana(src, t, amt): takes amt, and says whether it could
  G.SAP = G.SAP || { sec: 3 };
  const sapMana = (src, t, amt) => { if (!t.manaMax) return false; if (src) { const M = t._sap || (t._sap = new Map()), t0 = M.get(src); if (t0 == null) M.set(src, B.time); else if (B.time - t0 > G.SAP.sec) return false; } t.mana = Math.max(0, t.mana - amt); return true; };
  const manaHit = (u, k = 1) => gainMana(u, MANA.hit[manaRole(u)] * k, 'hit'); // (k: a blow that took longer is worth more)
  const label = (u, s) => FX.text(u.x, u.y - u.alt - u.z - u.spr.h - 10, s, '#9ad0ff', 0.9);
  function runPassive(u, hook, a, b) {
    if (!u || !u.def || !u.def.passive) return;
    const P = G.PASSIVES[u.def.passive]; if (!P || !P[hook]) return;
    try { return withCtx('a', u, () => (hook === 'onTick' || hook === 'onHit' ? atBody(u, () => P[hook](B.api, u, a, b)) : P[hook](B.api, u, a, b))); } catch (e) { warnOnce('passive:' + u.def.passive + '.' + hook, e); }
  }

  // ---------- status effects: burn, poison, frost/freeze, lightning, acid ----------
  G.FROST_THAW = G.FROST_THAW != null ? G.FROST_THAW : 2; // seconds after a freeze wears off before frost can freeze that unit again
  const normType = (t) => (t === 'fire' ? 'burn' : t === 'shock' ? 'lightning' : t === 'ice' || t === 'freeze' || t === 'cold' ? 'frost' : t);
  function resistOf(u, type, src) {
    if (!type || !u) return 0; if (u.copy) { const s = src || CREDIT || ACTOR; if (s && s.def && s.team !== u.team && (FIRST[s.def.id] || s.def.id) === u.copy.of) return 0; } // (a Facetaker's copy is only clay: the one it copied hurts it in full, whatever that one is proof against itself)
    const ty = type === 'burn' ? 'fire' : type === 'ice' || type === 'freeze' ? 'frost' : type === 'shock' ? 'lightning' : type;
    let r = (u.resist && u.resist[ty]) || 0;
    if (ty === 'fire' && u.fireRes) r = Math.max(r, u.fireRes);
    if (ty === 'poison' && u.poisonImm) r = 1;
    r = Math.max(0, Math.min(1, r)); if (r >= 1 && (u._imm || 0) >= G.IMMUNE.share * u.maxhp) return 0; // (its immunity is used up: soak(), below)
    if (ty === 'fire' && r <= 0 && u.def.race === 'Plants') return -G.PLANT_FIRE; // plants burn: fire (and burning) hurts them 25% more
    // no stalemates: as a fight drags on, resistances and immunities wear thin (from 25 s on, down to 40% of themselves by
    // about 80 s), so two armies immune to each other's damage still grind each other down before sudden death
    if (r > 0 && B.time > G.RESIST_FADE.from) { const k = Math.min(G.RESIST_FADE.max, (B.time - G.RESIST_FADE.from) / G.RESIST_FADE.over); r *= 1 - k;
      if (!u._fadeShown && k > 0.15 && r < 0.9) { u._fadeShown = true; FX.text(u.x, u.y - (u.z || 0) - u.spr.h - 14, 'RESIST FADING', '#c8b0ff', 0.9); } }
    return r;
  }
  // IMMUNITY LASTS ONLY SO LONG (user, 25 Dec): who is proof against a kind of damage shrugs off as much of it as this share of its max health, all its immunities together; from then on it takes such damage in
  // full. u._imm: how much it has shrugged off. (Long fights wear it thin besides, as every resistance: above)
  G.IMMUNE = G.IMMUNE || { share: 0.75 };
  const immuneTo = (u, type) => { const ty = type === 'burn' ? 'fire' : type; return !!(u.resist && u.resist[ty] >= 1) || (ty === 'fire' && u.fireRes >= 1) || (ty === 'poison' && !!u.poisonImm); };
  // amt that its immunity stops, from src (null: the ground, a trap; its own side's costs it nothing) -> what is more than it could still stop
  function shrug(u, amt, src) { if (src && src.team === u.team) return 0; const most = G.IMMUNE.share * u.maxhp, was = u._imm || 0; if (was >= most) return amt; u._imm = was + amt; if (u._imm < most) return 0; FX.text(u.x, u.y - (u.alt || 0) - (u.z || 0) - u.spr.h - 14, 'IMMUNITY BROKEN', '#c8b0ff', 1); return u._imm - most; }
  G.immuneLeft = (u) => Math.max(0, 1 - (u._imm || 0) / (G.IMMUNE.share * u.maxhp)); G.immunities = (u) => ['fire', 'frost', 'lightning', 'poison', 'acid'].filter((k) => immuneTo(u, k) && u.def.absorb !== k); // (js/ui.js liveExtras)
  // of amt of this kind, what gets through to it
  const soak = (u, type, amt, src) => { const rs = resistOf(u, type, src), out = amt * (1 - rs); return rs > 0 && immuneTo(u, type) ? out + shrug(u, amt * rs, src) : out; };
  // poison, acid or fire that finds no hold on it uses its immunity up like the harm it would have done: until when each kind would have lasted (t), in how many doses (n)
  function shrugStatus(u, type, dur, power, src) { if (type !== 'poison' && type !== 'acid' && type !== 'burn') return; const L = u._immS || (u._immS = {}), q = L[type] || (L[type] = { t: 0, n: 0 }), now = B.time; q.n = q.t > now && type === 'poison' ? Math.min(3, q.n + 1) : 1; const till = now + (dur || 2), more = till - Math.max(now, q.t); if (more <= 0) return; q.t = till;
    shrug(u, (type === 'burn' ? STATUS.burnFlat + u.maxhp * STATUS.burnPct + (power || 0) : power || 1) * q.n * more, src); }
  if (G.PLANT_FIRE == null) G.PLANT_FIRE = 0.25;
  G.RESIST_FADE = G.RESIST_FADE || { from: 25, over: 90, max: 0.6 }; // tunable
  G.ABSORB = G.ABSORB || { heal: 0.6, hurt: 0.5, full: 1.1 }; // (js/battle.js damage(): heal, hurt: shares of a blow; full: how much of it, in its own healths, turns the one wholly into the other)
  function clearStatus(u) { u.status = {}; u.burn = 0; u.burnDps = 0; }
  const joltU = (u, s) => { const st = u.status; if (st.joltT > B.time) return; st.joltT = B.time + STATUS.joltEvery; st.jolt = s + 0.05; stunU(u, s); };
  // how much harder than its kind and tier u strikes at this moment (species, class, relics, crown...; what comes and goes, war drums and the like, is counted where the harm is done): for what an ability leaves behind in set numbers, a venom of so much
  // a second. (user, 30 Dec: "Ensure that all units recieve ability damage increases properly when they receive any damage increase in general"). powUp: the same for the strength of its abilities, beyond what it was born with (def.pow)
  const atkUp = (u) => { if (!u || !u.def || !(u.atk > 0) || !u.card) return 1; const a = G.tierStats(u.def, u.asT || u.card.tier || 1).atk; return a > 0 ? Math.max(1, u.atk / a) : 1; /* (never less: a weaker copy, a Facetaker's or one risen from the plague, keeps its venom) */ }, powUp = (u) => (u && u.def && u.ap ? u.ap / (u.pow0 || 1) : 1);
  // what raises all it does to t just now, besides its attack and its timed buffs: bloodrage, the war horn, the Demons' hold over those who burn
  const fervour = (src, t) => (src.bloodrage && src.hp < src.maxhp * (src.rageAt || 0.5) ? 1 + src.bloodrage : 1) * (src.team === 0 && REL.has('warhorn') && B.time < 8 ? 1.25 : 1) * (src.vsBurn && t.burn > 0 ? 1 + src.vsBurn : 1);
  function applyStatus(u, type, dur, power, src) {
    if (!u || !u.alive || u.gone) return;
    type = normType(type);
    const r = resistOf(u, type, src); if (r >= 1) { shrugStatus(u, type, dur, power, src || CREDIT || ACTOR || null); return; }
    dur = (dur || 2) * (1 - r * 0.5); power = (power || 0) * (1 - r);
    const st = u.status;
    src = src || CREDIT || ACTOR || null;
    if (power && src && src.buffs && src.team !== u.team && type !== 'lightning') power *= buff(src, 'atk') * fervour(src, u); // (what raises or lowers its attack, War Drums above all, goes for its poison, acid and fire too; a blow's own damage takes it in damage())
    if (type === 'poison') power = (power || 1) * STATUS.poisonDps; else if (type === 'acid') power = (power || 1) * STATUS.acidDps;
    if (type === 'burn') { u.burn = Math.max(u.burn, dur); if (power) u.burnDps = Math.max(u.burnDps || 0, power); if (src) u.burnSrc = src; }
    else if (type === 'poison') { const p = st.poison || (st.poison = { t: 0, dps: 0, n: 0 }); p.t = Math.max(p.t, dur); p.dps = Math.max(p.dps, power || 1); p.n = Math.min(3, p.n + 1); p.src = src || p.src; }
    else if (type === 'frost') {
      // (just thawed: frost still slows, but can't build back up to a freeze for G.FROST_THAW s, so one frost attacker can't keep a lone target frozen in a loop)
      const f = st.frost || (st.frost = { t: 0, stacks: [] }); f.t = Math.max(f.t, dur); f.stacks = f.stacks.filter((x) => B.time - x < 3); if (!(st.thawT > B.time)) f.stacks.push(B.time);
      if (f.stacks.length >= 3 && !(st.frozen > 0)) { f.stacks = []; st.frozen = u.stunImm ? 0.6 : 1.5; u.stun = Math.max(u.stun, st.frozen); st.thawT = B.time + st.frozen + G.FROST_THAW; FX.text(u.x, u.y - u.z - u.spr.h - 12, 'FROZEN', '#9ae4ff', 1.1); S.play('clank');
        downStill(u, st.frozen, -30); }
    } else if (type === 'lightning') { // SHOCKED: a jolt (a brief stun), then it builds mana at half rate for a while
      st.shock = Math.max(st.shock || 0, Math.max(dur, 2.5)); joltU(u, 0.3); // (jolted again only STATUS.joltEvery seconds later: with every hit stunning it, lightning was worth twice what any other element is)
      if (power > 0) {
        const nb = B.units.filter((v) => v.alive && !v.gone && v !== u && v.team === u.team && dist(v, u) < 55).sort((a, b) => dist(a, u) - dist(b, u))[0];
        if (nb) { FX.bolt(u.x, u.y - u.alt - u.spr.h * 0.5, nb.x, nb.y - nb.alt - nb.spr.h * 0.5, '#9ad0ff'); damage(src && src.alive ? src : null, nb, power * 0.5, { type: 'lightning', noStatus: true }); joltU(nb, 0.2); }
      }
    } else if (type === 'acid') { const a = st.acid || (st.acid = { t: 0, dps: 0 }); a.t = Math.max(a.t, dur); a.dps = Math.max(a.dps, power || 1); a.src = src || a.src; if (!(src && src.def && src.def.keenAcid)) a.eat = Math.max(a.eat || 0, STATUS.acidEat * (!src && G.finalOf && G.finalOf(u) ? G.FINAL_MELT : 1)); } // (eat: the share of its armor that is gone meanwhile; from a spell only half of that on a final boss. The Brood Wyrm's own acid eats a set amount instead: js/units/celestial.js)
  }
  // default status from a damage type (basic attacks with dmgType, typed projectiles / explosions): [duration, power as fraction of attack]
  // the elemental statuses, each one effect bundle (see STATUS below / G.statusInfo): burning = the strongest damage over time;
  // poisoned = damage over time + slowed; acid = damage over time + armor eaten; shocked = a jolt + slow mana; frost = slowed, freezes at 3 stacks
  const DEF_ST = { burn: [2, 0.15], poison: [3, 0.25], frost: [2, 0], lightning: [3, 0.3], acid: [3, 0.2] };
  function hitStatus(src, t, type, dmg, k = 1) { const ty = normType(type), d = DEF_ST[ty]; if (!d || !t || !t.alive) return; applyStatus(t, ty, d[0], (src && src.atk ? src.atk : dmg || 4) * d[1] * k, src); }
  function onBasicHit(u, t, eff) {
    if (!u || !t || !t.alive) return;
    const d = u.def;
    if (d.dmgType) hitStatus(u, t, d.dmgType);
    if (d.onHit && R() < (d.onHit.chance == null ? 1 : d.onHit.chance)) applyStatus(t, d.onHit.status, d.onHit.dur, d.onHit.power != null ? d.onHit.power * atkUp(u) : u.atk * 0.2, u);
    runPassive(u, 'onHit', t, eff || 0);
  }
  // enemies near the segment a→b (extended by ext px)
  function onLine(u, ax, ay, bx, by, ext, w) {
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    return enemiesOf(u).filter((v) => { if (flying(v)) return false; const px = v.x - ax, py = v.y - ay, s = px * ux + py * uy; if (s < 0 || s > L + ext) return false; return Math.abs(px * uy - py * ux) < w + v.rad; });
  }

  // ---------- damage ----------
  // trolls knit back together, but fire and acid sear the wounds: while burning or acid-burnt, all their healing is halved
  // (the same counter as the hydra's regrowing heads)
  const STATUS = G.STATUS_RULES; // (js/data.js)
  // how fast it still is with frost and poison in it (moves and attacks); the armor it has at this moment (buffs, melting spells, acid)
  const slowed = (G.statusSlow = (u) => { const st = u.status; return (st.frost ? 0.6 : 1) * (st.poison ? 1 - STATUS.poisonSlow[Math.min(3, st.poison.n || 1)] : 1); });
  const armNow = (G.armorNow = (u) => { const a = u.armor + buff(u, 'armor'), q = u.status && u.status.acid; return a > 0 && q && q.eat ? a * (1 - q.eat) : a; });
  // healing taken: trolls heal half while burning or melting in acid; a beast den's pack alpha heals at G.BEAST_DEN.alphaHeal
  // (its HP is already multiplied up, and %-of-max regen on top of that made a T2 troll at 1-2 all but unkillable)
  const seared = (u) => (/troll/.test(u.def.id || '') && (u.burn > 0 || (u.status && u.status.acid)) ? 0.5 : 1) * (u.card && u.card.alphaHp > 1 ? (G.BEAST_DEN && G.BEAST_DEN.alphaHeal != null ? G.BEAST_DEN.alphaHeal : 1) : 1);
  function healQ(u, amt, by) { if (u.alive && amt > 0 && !B.over) { const h0 = u.hp; u.hp = Math.min(u.maxhp, u.hp + amt * seared(u)); statHeal(by || CREDIT || ACTOR, u, u.hp - Math.max(0, h0)); } }
  const noneBut = (a, b) => !B.units.some((w) => w.alive && w !== a && w !== b && !w.summoned && !w.soulOf);
  // a Facetaker left alone with the very legend it copied: a copy is no match for its original (user, 25 Dec: one against one it should always lose). Whoever they have called counts with them, not as company
  function faceOff(s, t) { const c = t.copy ? t : t.owner && t.owner.copy ? t.owner : s && s.copy ? s : s && s.owner && s.owner.copy ? s.owner : null, v = c && c.copy.v; if (!v || !v.alive || !c.alive || (G.RAR[v.def.rarity] || {}).idx < G.RAR.legendary.idx) return 1;
    const F = B.faces; if (!(F.t > B.time)) { F.t = B.time + 0.2; F.duel = noneBut(c, v); } return F.duel ? G.FACE.duel[t === c || t.owner === c ? 0 : 1] : 1; }
  // AN ELF DODGES (user, 26 Dec: "a soft movement effect that makes sense to them when they dodge something, as if theyre actually moving out of the way"): whether it does is settled a tenth of a second before the shot or the blow gets there
  // (dodges: 1 yes, 2 no; at the same odds as ever), so that it is already on its way when that comes: a step out of the line of a shot, back from a blade (G.sidestep, js/fx.js). Seen only: where it stands stays the same
  const dodges = (t, src, fx, fy, shot) => { if (R() >= t.dodge) return 2; stepAside(t, fx, fy, shot); return 1; };
  function stepAside(t, fx, fy, shot) { if (t.def.race !== 'Elves' || t.stun > 0 || t.held || t.grab || t.def.rooted || (t.status && t.status.frozen > 0) || (t._dg && B.time - t._dg.t0 < 0.3)) return; const dx = t.x - fx, dy = t.y - fy, l = Math.hypot(dx, dy) || 1; t._dgN = -(t._dgN || (t.id % 2 ? 1 : -1)); t._dg = { t0: B.time, ax: dx / l, ay: dy / l, sd: t._dgN, shot: !!shot }; }
  // a shroud over one that has only just got up (t.shroud { t0: since when, full: so long it keeps off all it can, over: then it thins out for so long, k: how much of every blow it takes, cap: and no blow is worth more than that share of its health }: Miasmar's flock, js/units/miasmar.js):
  // user, 27 Dec, a film of it: "Look into the revived units not immediately dying". What is left of a blow; nothing swallows it meanwhile
  const shrouded = (t, a) => { const s = t.shroud, q = B.time - s.t0 - s.full; if (q >= s.over) { t.shroud = null; return a; } return q <= 0 ? Math.min(a * (1 - s.k), t.maxhp * s.cap) : a * (1 - s.k * (1 - q / s.over)); };
  // ONE THAT STANDS ALONE (user, 28 Dec: "Have giants do additional damage to solo units at their tier 2 and tier 3 species trait. This makes it so that the aoe damage is compensated when there's no other unit around it. Ensure there are no wierd interactions with this
  // when it comes to throwing enemies"): G.SOLO: how much more by the trait's level. lonely(t): nobody of its side where the Giants' shaken ground (quakeHit) would reach: it is the one or the other. Who has only just fallen counts for a moment, so that the last one hit by one
  // sweep isn't alone because the others died of it; somebody in the hand or in the air is as alone as he was when he was taken (o.solo), and what a thrown body lands on has it for company
  const lonely = (t) => { const q = t._lone; if (q && B.time - q.t < 0.1 && B.time >= q.t) return q.v; const f = flying(t); let v = !(t.held || t.z > 6); if (v) for (const w of B.units) if (w !== t && w.team === t.team && !w.gone && !w.swallowed && !w.held && (w.alive || B.time - (w.deadAt == null ? -9 : w.deadAt) < 0.25) && flying(w) === f && dist(w, t) < G.T3.quakeR + w.rad) { v = false; break; }
    t._lone = { t: B.time, v }; return v; };
  const soloMul = (u, v, lone) => (u && u.solo && v.team !== u.team && (lone != null ? lone : lonely(v)) ? 1 + u.solo : 1);
  function damage(src, t, amt, o = {}) {
    if (!t || !t.alive || t.gone || B.over) return 0; // (B.over: the fight is won or lost, nobody is hurt any more: user, 27 Dec)
    if (t._bm && G.BMage.take(B, t, src, amt, o)) return 0; // (the Elf Battlemage: his shield of light stops it, or he is not there any more, js/units/battlemage.js)
    if (t.dodge && src && !o.fire && !o.explode && !o.type && (o.dr || dodges(t, src, src.x, src.y, false)) === 1) { if (t.riposte) t.sure = true; FX.text(t.x, t.y - t.alt - t.z - t.spr.h - 4, t.def.race === 'Elves' && Math.abs(Math.sin(t.id * 12.9898 + B.time * 78.233) * 43758.5453) % 1 < 0.5 ? 'Weaved' : 'Dodged', '#bff4e8', 0.9); return 0; } // (user, 28 Dec: "when an elf dodges in a fight, it says 'Weaved' instead of 'Dodged' 50% of the time")
    if (src && src.dazzled > B.time && G.Dawnlight && G.Dawnlight.miss(B, src, t, o)) return 0; // (blinded by the Dawnwyrm's light: js/units/dawnwyrm.js)
    if (B.onHit) B.onHit(t, src, o); // (js/critters.js: anything small caught in the blow; reads only)
    const type = o.type ? normType(o.type) : o.fire ? 'burn' : null;
    const arm = G.armorPct(armNow(t)) * (o.pierce ? 0.5 : 1); // pierce halves what the armor blocks
    let eff = amt * (src && !o.sr ? buff(src, 'atk') : 1) * (1 - arm / 100); // (o.sr: a share of a blow that has landed, which had all of this in it: not twice)
    if (src && !o.sr) eff *= fervour(src, t);
    if (src && src.sr && !o.sr) eff *= G.SR.more(src, t); // (the Goblins' nails: js/relics.js)
    if (src && src.solo && !o.fire && !o.sr) eff *= soloMul(src, t, o.solo);
    if (t.status.frozen > 0) eff *= t.status.stone > 0 && G.Stone ? G.Stone.hurt(src, o) : o.saved ? 1.2 : 1.5; // frozen solid: frail, every blow hits half again as hard (one saved up on the wing: a fifth) (turned to stone: js/units/basilisk.js)
    if (o.crit) eff *= o.crit;
    if (t.hawkT > B.time) eff *= 1 + t.hawkK; // (marked by a ranger's hawk: js/units/rangerhawk.js)
    if (B.faces) eff *= faceOff(src || CREDIT || ACTOR, t);
    // what would burn it feeds it (the Shambling Mound and lightning): 60% of it as health, less with every bolt (and, like all immunities, as the fight drags on). After about 60% of its own health of it, it is full;
    // from then on it hurts, more and more, up to half of what it would do to anyone else
    let fed = false; if (type && t.def.absorb === type) { const A = G.ABSORB, k = B.time > G.RESIST_FADE.from ? Math.min(G.RESIST_FADE.max, (B.time - G.RESIST_FADE.from) / G.RESIST_FADE.over) : 0, w = Math.min(1, (t._fed || 0) / A.full + k), f = A.heal - (A.heal + A.hurt) * w; t._fed = (t._fed || 0) + eff / Math.max(1, t.maxhp);
      if (f <= 0) { fed = true; eff *= -f; if (!t._full) { t._full = true; FX.text(t.x, t.y - (t.alt || 0) - (t.z || 0) - t.spr.h - 14, 'OVERCHARGED', '#cfe4ff', 0.9); } if (eff <= 0) return 0; }
      else { const h0 = t.hp; healQ(t, eff * f, t); if (t.hp > h0) FX.text(t.x, t.y - t.alt - t.z - t.spr.h - 4, '+' + Math.max(1, Math.round(t.hp - h0)), '#7dffa0', 1); FX.sparkle(t.x, t.y - t.spr.h * 0.5, '#cfe4ff', 5); return 0; } }
    if (type && !fed) { const dr = (t.dmgRed ? 1 - t.dmgRed : 1) || 1, had = eff > 0; eff = soak(t, type, eff * dr, src || CREDIT || ACTOR || null) / dr;
      if (had && eff <= 0) { // its immunity stops all of it: a muted IMMUNE instead of a number (at most twice a second per unit)
        if (!(t._immT > B.time)) { t._immT = B.time + 0.5; B.texts.push({ x: t.x, y: t.y - (t.alt || 0) - (t.z || 0) - t.spr.h * 0.5 - 6, s: 'IMMUNE', c: '#7a7484', sz: 1, t: 0.9, vy: -22 }); }
        return 0; } }
    if (type === 'lightning' && t.alt < 4 && t.z < 3 && !o.noFire) T.ignite(t.x, t.y, 4, 0.45); // a lightning strike sets the grass alight
    if (t.dmgRed) eff *= 1 - t.dmgRed; if (t._ember > B.time) eff *= 0.25; /* (the Ember Feather's one, still getting up: js/relics.js) */
    if (t.holdFast && t.hp < t.maxhp * 0.5) eff *= 1 - t.holdFast; // (the Tanks' third level)
    if (t.shroud) eff = shrouded(t, eff);
    if (eff <= 0) return 0;
    if (t.ward > 0 && G.Dawnlight && (eff = G.Dawnlight.take(B, t, eff)) <= 0) return 0; // (its shield of light takes the blow)
    { const hp0 = Math.max(0, t.hp), raw = eff / Math.max(0.1, 1 - arm / 100) / ((type ? 1 - resistOf(t, type, src) : 1) || 1) / ((t.dmgRed ? 1 - t.dmgRed : 1) || 1) / (o.blocked ? 1 - (G.SHIELD_BLOCK || 0.75) : 1);
      statHit(src || CREDIT || ACTOR, t, Math.min(eff, hp0), eff > hp0 ? raw * hp0 / eff : raw, type); }
    t.hp -= eff; if (!o.blocked) { t.flash = 0.12; t.flinch = 0.1; } t.flinchDir = src ? (Math.sign(t.x - src.x) || -t.face) : -t.face;
    if (t.manaMax && !t.channel) gainMana(t, (eff / t.maxhp) * MANA.hurt[manaRole(t)], 'hurt');
    const z = t.alt + t.z + t.spr.h * 0.5, frac = eff / t.maxhp;
    const tcol = o.blocked ? '#a8b4c8' : o.crit ? '#ffd23a' : type === 'burn' ? '#ff8a2a' : type === 'poison' ? '#8aff6a' : type === 'frost' ? '#9ae4ff' : type === 'lightning' ? '#cfe4ff' : type === 'acid' ? '#b4ee44' : '#fff'; // (yellow is for critical blows and backstabs alone: acid's is a plain green)
    if (eff >= 0.3) FX.text(t.x, t.y - z - 6, Math.max(1, Math.round(eff)).toString(), tcol, o.crit ? 1.6 : 1);
    if (!o.blocked && (!o.fire || R() < 0.2)) { const f = () => FX.blood(t.x, t.y, z, Math.min(14, 2 + frac * 30), src ? Math.sign(t.x - src.x) || 1 : 0, t); if (o.dust && t.hp <= 0) FX.quiet(f); else f(); } // a shield block draws sparks, not blood (nor does a ray that turns it to dust)
    if (!o.blocked && frac > 0.07 && t.wounds.length < 7) t.wounds.push({ fx: 0.25 + R() * 0.5, fy: 0.2 + R() * 0.6, big: frac > 0.25 });
    // (user, 29 Dec: "Ensure that when a unit like pricklback fights something like a pallbearer, that the pallbearer isnt unable to attack due to the knock back effect of the prickleback": every plain blow of a heavy one threw him
    // off his feet, a fifth of the fight in the air against one of them, a third against two. A plain blow now only pushes back whoever is heavy or sturdy himself, and not in the middle of his own blow; the light still fly, but once in two seconds)
    if (o.knock && (t.wrad || t.rad) < 10 && !flying(t) && !t.stunImm) { const dx = Math.sign(t.x - (src ? src.x : t.x - 1)) || 1; if (o.blow && (t.heavy || (t.wrad || t.rad) >= 8.9)) { if (!t.pend) t.vx += dx * 16; } else if (o.blow && t._lift > B.time) { if (!t.pend) t.vx += dx * 16; } else { if (o.blow) t._lift = B.time + 2; t.vx += dx * o.knock; t.vz = Math.max(t.vz, o.knock * 0.8); t.z = Math.max(t.z, 0.5); } }
    if (!o.knock && !o.blocked && frac > 0.15 && t.hp > 0 && (t.wrad || t.rad) < 10 && !t.big && !flying(t) && !t.stunImm) t.vx += t.flinchDir * Math.min(45, frac * 140); // heavy hits shove you back
    if (t.hp > 0 && !o.blocked && (frac > 0.22 || (o.crit && o.crit >= 1.5))) t.hitStop = 0.06; // a beat of hit-stop on big blows
    if (o.poise && t.def.poise && t.alt > 6) { t.poiseD += o.poise; if (t.poiseD >= t.def.poise) knockDown(t); }
    if (src && src.alive) {
      const ls = src.ls + buffSum(src, 'ls'); if (ls) healQ(src, eff * ls, src);
      if (src.burnHit && !o.fire && t.alive) applyStatus(t, 'burn', src.burnHit, 0, src);
      if (src.manaDrain && t.manaMax && !o.again) { /* (again: the same breath still pouring over it, js/units/celestial.js: that is one hit, not ten) */ const m0 = t.mana, got = sapMana(src, t, src.manaDrain); if (got && src.sr === 'jar') gainMana(src, (m0 - t.mana) * G.SRN.sap, 'sap'); /* (the Jar of Whispers) */ if (got && src.mindBreak && t.mana <= 0 && t.hp > 0 && !t.stunImm && !(t._mindT > B.time)) { t._mindT = B.time + 5; stunU(t, 1.5); FX.text(t.x, t.y - t.alt - t.z - t.spr.h - 8, 'MIND BROKEN', '#d08aff', 1); } } // (at most once in 5 s)
      if (src.sr && t !== src) G.SR.hit(B.api, src, t, eff, o);
    }
    { const f = () => runPassive(t, 'onDamaged', src, eff); if (o.dust && t.hp <= 0 && t._heads && G.Deaths) { o = Object.assign({}, o, { dz: G.Deaths.dust(B, t, src, o, t.hp + eff) }); FX.quiet(f); } else f(); } // (a hydra goes to dust with all the heads it had)
    if (t.bloodrage && !t.raged && t.hp > 0 && t.hp < t.maxhp * (t.rageAt || 0.5)) { t.raged = true; FX.text(t.x, t.y - t.spr.h - 14, 'BLOODRAGE', '#ff4a3a', 1.1); }
    if (t.overgrowLv >= 3 && !t._ogHalf && t.hp > 0 && t.hp < t.maxhp * 0.5 && G.overgrowth) { t._ogHalf = true; G.overgrowth(B.api, t); } // (Overgrowth 3: at half health, too)
    if (t.alive && t.def.transform && !t.transformed) {
      const tr = t.def.transform, at = (tr.at != null ? tr.at : 0.5) + (t.shiftEarly || 0);
      if (t.hp <= t.maxhp * at) { B.ray = o.dust ? o : null; doTransform(t, tr.into, { heal: (tr.heal != null ? tr.heal : 1) + (t.shiftHeal || 0) }); B.ray = null; return eff; } // (ray: his mount goes to dust under him, js/units/orcs.js mountFall)
    }
    if (t.hp <= 0) kill(t, src, eff, o);
    else if (!o.blocked) S.play(type === 'burn' ? 'sizzle' : t.armor > 30 || t.status.stone > 0 ? 'clank' : 'hit');
    return eff;
  }
  function kill(t, src, eff, o) {
    if (t._sx) { t.x -= t._sx; t._sx = 0; } // (it falls where it stands: atBody)
    o = o || {}; if (t.soulOf) o = Object.assign({}, o, { vanish: 1, dust: null }); /* (a soul the Soulmonger keeps: it only goes out, js/units/soulmonger.js) */ if (B._slH && !o.vanish && G.Starless.takes(B, t, shapeLeft(t))) o = Object.assign({}, o, { vanish: 1, dust: null }); /* (it falls into the Starless: js/units/starless.js) */ let pd = null; const sto = t.status && t.status.stone > 0 && G.Stone ? t.status.stoneBy || {} : null; /* (killed while it is of stone) */ const eaten = !!(t.swallowed || o.vanish); // (whoever is swallowed is gone for good: nothing brings it back)
    if (t.team === 0 && REL.size && !eaten && G.SR && G.SR.deny(B.api, t, REL)) return;
    t._ok = !o.drop && !!(o.explode || eff / t.maxhp >= 0.9); /* (far too hard a blow: it flies to pieces; asked by the plants' own ends, js/units/plants2.js, plants3.js) */ const dz = o.dust && !eaten && G.Deaths ? o.dz || G.Deaths.dust(B, t, src, o, t.hp + eff) : null; // (a ray that leaves nothing but dust: js/deaths.js. Null in a fight that nobody sees)
    if (!eaten) {
      const last = () => (t.copy && ENDS.has(t.copy.of) ? null : runPassive(t, 'onDeath', src)); pd = dz ? G.Deaths.wilt(dz, last) : last(); // true: it cheated death. 'vanish': it dies, but the passive plays its own exit (no corpse)
      if (pd && pd !== 'vanish') { if (t.hp <= 0) t.hp = 1; return; }
      if (t.revives && t.revives.length) { // Phoenix-style rebirth
        const f = t.revives.shift(); clearStatus(t); t.hp = t.maxhp * f; t.stun = 0; if (t.stuckW) dropStuck(t); t.scars = null;
        FX.explosion(t.x, t.y, 18); FX.ring(t.x, t.y, 32, '#ffb040'); FX.text(t.x, t.y - t.alt - t.spr.h - 14, 'REBORN', '#ffd060', 1.4); T.ignite(t.x, t.y, 12, 0.6); S.play('roar');
        return;
      }
      if (t.def.transform && !t.transformed) { doTransform(t, t.def.transform.into, { heal: (t.def.transform.heal != null ? t.def.transform.heal : 1) + (t.shiftHeal || 0) }); return; }
      if (t.shiftBack && fallBack(t)) return;
      if (t.undeadRise && !t.risen) { // Undead trait: rise once
        t.risen = true; clearStatus(t); t.hp = t.maxhp * t.undeadRise; t.stun = Math.max(t.stun, 0.8);
        FX.smoke(t.x, t.y - 4); FX.dust(t.x, t.y, 8); FX.text(t.x, t.y - t.spr.h - 12, 'RISES', '#b8d8a0', 1.1); if (G.Rising) G.Rising.trait(B, t); // (it falls, and is seen to get up: js/rising.js)
        return;
      }
    }
    t.alive = false; t.deadAt = B.time; t.hp = 0; t.eaten = eaten; t.pullA = null; if (t.swallowed) unmask(t);
    if (t.swallowed) { if (t.stuckW) dropStuck(t); const by = t.swallowed.by; if (by && by.alive) { by.belly = Math.max(0, (by.belly || 1) - 1); heal(by, by.maxhp * 0.05); } runPassive(src, 'onKill', t); return; }
    const infects = !eaten && !!(src && (src.def.infect || src.infected)), overkill = eff / t.maxhp, gib = !o.drop && (o.explode || (overkill >= 0.9 && !infects)); // (drop: its strings are cut, it falls down whole: the Mindspinner's, js/units/celestial.js)
    const fall = () => { if (sto && pd !== 'vanish' && !o.vanish) { FX.gibs(t, 1, src); S.play('shatter', { pitch: t.big ? -3 : 1 }); } else if (t.copy && !(pd === 'vanish' && t.gone) && !o.vanish) { FX.die(t, src, { over: 0 }); S.play('splat'); } /* (a copy: all of it runs back into clay, js/deaths.js) */ else if (pd === 'vanish' || o.vanish) { /* e.g. a severed kraken arm slithering back into the sea; prey swallowed whole by the wurm */ }
    else if (gib) { FX.gibs(t, 1 + Math.min(2.5, overkill), src); S.play('splat'); B.shake = Math.max(B.shake, t.big ? 8 : 2); if (t.big) { B.shake = 10; FX.dust(t.x, t.y, 30); T.trample(t.x, t.y, 22, 1); } }
    else { FX.die(t, src, { over: o.drop ? 0 : Math.min(1, overkill), heavy: !!(src && (src.heavy || src.big)), ranged: !!(src && src.def && rngd(src)) }); S.play(G.bodyOf(t.def, t.spr) === 'construct' ? 'clank' : 'die'); } }; const t9 = performance.now(); if (dz) { FX.quiet(fall); G.Deaths.begin(dz, pd); } else { fall(); if (sto && pd !== 'vanish') G.Stone.shatter(B.api, t, sto); } did(() => `death of ${t.def.id} T${t.tier || 1}`, t9); // animated fall / slump / crumble; the big-body thud lands on impact
    if (G.Souls) { if (t.soulOf) G.Souls.fade(B.api, t); else if (t._brg) G.Souls.take(B.api, t); } // (it goes free; or it had made a bargain)
    unmask(t); if (G.Rising && pd !== 'vanish') G.Rising.fell(B, t); // (how it lies: js/rising.js)
    { const put = () => { if (t.stuckW) dropStuck(t); else if (t._rag && t._rag.stuck) inCorpse(t); }; if (!FX.later(t, put)) put(); } /* (later: it stands a moment yet, its fall not worked out: js/fx.js) */ // the corpse keeps the weapons stuck in it (js/fx.js die), for whoever threw them to take out; from a body blown apart, crumbling or gone they fall to the ground
    if (src && src.alive && src.manaMax && !t.summoned) gainMana(src, o.blow ? MANA.kill : MANA.fell || 0, 'kill'); // (felled by a blow or a shot of its own; by its ability or what it let loose, less; one of those a summoner calls up is worth nothing)
    for (const v of B.units) if (v.alive && v.gobFrenzy && v.team === t.team && dist(v, t) < 70) { const fz = v.buffs.find((x) => x.src === 'gobFrenzy'); if (fz) fz.t = 3; else v.buffs.push({ k: 'aspd', v: 1 + G.T3.frenzy, t: 3, src: 'gobFrenzy' }); /* refreshed, never stacked: a swarm losing ten goblins doesn't go 50x faster */ if (R() < 0.3) FX.text(v.x, v.y - v.spr.h - 6, 'grr!', '#a0e060', 0.8); }
    // plague: victims of infected units rise as weakened zombies on the infector's team
    if (infects && !gib && !['Constructs', 'Undead', 'Angels', 'Plants'].includes(t.def.race))
      B.rises.push({ t: 1.2, x: t.x, y: t.y, id: t.def.id, tier: t.tier, team: src.team, uid: (src.card && src.card.uid) || 'z', u: t, k: src.def.infect ? src.def.infectK && Object.assign({}, G.INFECT, src.def.infectK) : src.infK });
    if (t.overgrow && G.overgrowth && pd !== 'vanish') G.overgrowth(B.api, t); // the Plants' trait: brambles where it fell
    if (src && src.alive && src.team !== t.team) { // the third level of the species bonuses
      if (src.stabOn) src.stabNext = true;
      if (src.bloodFeast) { healQ(src, src.maxhp * src.bloodFeast, src); FX.sparkle(src.x, src.y - src.spr.h * 0.5, '#ff6a5a', 5); }
      if (src.packWild) { FX.text(src.x, src.y - src.spr.h - 10, 'WILD!', '#ffb060', 1); for (const v of B.units) if (v.alive && v.packWild && v.team === src.team) { const w = v.buffs.find((x) => x.src === 'packWild'); if (w) w.t = 4; else v.buffs.push({ k: 'aspd', v: 1.3, t: 4, src: 'packWild' }); } }
      if (src.raiser && !infects && !eaten && !t.summoned && ((B._raised || (B._raised = [0, 0]))[src.team] || 0) < G.T3.raise && !['Constructs', 'Undead', 'Angels', 'Plants'].includes(t.def.race)) { B._raised[src.team] = (B._raised[src.team] || 0) + 1; B.bones.push({ t: 0.9, x: t.x, y: t.y, tier: t.tier, by: src, team: src.team }); }
    }
    if (t.gobBang && !t.summoned) { const q = { t: 0.75, x: t.x + t.face * 3, y: t.y + 1, bomb: t.atk * G.T3.bomb, by: t, team: t.team }; B.bones.push(q);
      (B.sortFx || (B.sortFx = [])).push({ y: q.y, done: () => q.done, draw: (c) => { const hop = Math.abs(Math.sin(Math.min(1, (0.75 - q.t) / 0.4) * Math.PI)) * 5, x = Math.round(q.x), y = Math.round(q.y - hop), on = q.t < 0.3 && ((q.t * 20) | 0) % 2; // (a small iron ball, its fuse burning down)
        c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x - 3, Math.round(q.y), 6, 1); c.fillStyle = '#0c0a10'; c.fillRect(x - 3, y - 6, 6, 6); c.fillRect(x - 2, y - 7, 4, 8); c.fillStyle = on ? '#e8502a' : '#34303c'; c.fillRect(x - 2, y - 6, 4, 5); c.fillStyle = on ? '#ffd080' : '#7a7488'; c.fillRect(x - 2, y - 6, 1, 2); c.fillStyle = '#8a6a40'; c.fillRect(x + 1, y - 9, 1, 2); c.fillStyle = ((q.t * 30) | 0) % 2 ? '#fff2a0' : '#ff9a2a'; c.fillRect(x + 1, y - 10, 2, 2); } }); }
    if (t.burn > 0 && (B.tlv[1 - t.team] || {}).Demons >= 3) B.bones.push({ t: 0.05, x: t.x, y: t.y, burst: Math.min(G.T3.burstCap, 2 + t.maxhp * G.T3.burst), by: src && src.team !== t.team ? src : null, team: 1 - t.team });
    runPassive(src, 'onKill', t);
    if (REL.size && G.SR) G.SR.kill(B.api, t, src, REL);
  }
  // what the third level of a species bonus leaves behind: a fallen Goblin's bomb, the fire of an enemy that died burning (Demons), a skeleton rising (Undead)
  B.bones = [];
  function bonesTick(dt) { for (const q of B.bones) { q.t -= dt; if (q.t > 0 || q.done) continue; q.done = true;
      if (q.bomb) { FX.explosion(q.x, q.y, 14); S.play('boom'); ringOf(q, 20, (v) => damage(q.by, v, q.bomb, { explode: true, knock: 40 })); }
      else if (q.burst) { FX.explosion(q.x, q.y, 12); FX.ring(q.x, q.y, 20, '#ff7a2a'); S.play('sizzle'); ringOf(q, 22, (v) => { damage(q.by && q.by.alive ? q.by : null, v, q.burst, { fire: true }); if (v.alive) applyStatus(v, 'burn', 3, 0, q.by); }); }
      else { const o = q.by && q.by.alive ? q.by : null, z = summon(o, 'skeleton_minion', q.tier, q.x, q.y, { team: q.team }); if (z) FX.text(z.x, z.y - z.spr.h - 8, 'RISES', '#b8d8a0', 1); } }
    if (B.bones.length > 12) B.bones = B.bones.filter((q) => !q.done); }
  const ringOf = (q, r, f) => { for (const v of B.units) if (v.alive && !v.gone && v.team !== q.team && !flying(v) && Math.hypot(v.x - q.x, v.y - q.y) < r + v.rad) f(v); };
  function quakeHit(u, t) { if (flying(t)) return; let n = 0; for (const v of enemiesOf(u)) if (v !== t && !flying(v) && dist(v, t) < G.T3.quakeR + v.rad) { damage(u, v, u.atk * u.quake, { knock: 0 }); n++; } if (n) { FX.ring(t.x, t.y, G.T3.quakeR + 4, '#d8b070'); FX.dust(t.x, t.y, 8); } }
  // badly hurt, by material: blood / ichor drips, a treant's falling leaves and weeping sap, a machine's sparking joints
  // and a smoking vent, stone grit and flakes, bone dust, meltwater, embers, a mimic's dropped coin, a spirit's wisps
  function hurtFx(u) {
    const mat = u.status.stone > 0 ? 'stone' : u.soulOf ? 'spirit' : G.matOf(u.def), x = u.x + (R() - 0.5) * u.rad * 1.2, z = u.alt + u.z + u.spr.h * (0.25 + R() * 0.5), hl = G.hurtLvl(u), top = u.alt + u.z + u.spr.h * 0.85;
    if (mat === 'plant' && R() < 0.4) FX.leaf(x, u.y, u.alt + u.z + u.spr.h * (0.4 + R() * 0.5));
    else if (mat === 'flesh' || mat === 'undead' || mat === 'ichor' || mat === 'plant') FX.drip(x, u.y, z, G.bloodOf(u.def)[1]);
    else if (mat === 'infernal') { if (R() < 0.5) FX.drip(x, u.y, z, G.bloodOf(u.def)[1]); else FX.fireBit(x, u.y, z); }
    else if (mat === 'magma') FX.fireBit(x, u.y, z);
    else if (mat === 'wood') { if (R() < 0.6) FX.leaf(x, u.y, u.alt + u.z + u.spr.h * (0.55 + R() * 0.4)); else FX.drip(x, u.y, z, G.bloodOf(u.def)[1]); }
    else if (mat === 'metal') { FX.sparks(x, u.y, z, hl >= 3 ? 4 : 2); if (hl >= 3 && R() < 0.45) FX.smoke(u.x + (R() - 0.5) * u.rad * 0.6, u.y, top); else if (R() < 0.2) FX.drip(x, u.y, z, '#141218'); }
    else if (mat === 'spirit') FX.mote(x, u.y, z, u.soulOf ? '#8fd0fa' : G.elemColOf(u.def), 0.5);
    else if (mat === 'chest') { if (R() < 0.35) FX.coin(x, u.y, z); else FX.drip(x, u.y, z, '#6a4a2a'); }
    else if (mat === 'bone') FX.mote(x, u.y, z, R() < 0.5 ? '#d8d0bc' : '#a8a090', 0.5);
    else FX.drip(x, u.y, z, mat === 'ice' ? '#d8f0ff' : '#9a9288'); // meltwater, grit
  }
  // healing by a share of someone's health, by a unit's ability: never more than G.HEAL_MAX (js/balance.js) on one body in one cast, so a huge tank is not mended by the hundred
  const mendRoom = (u, v) => { const c = G.HEAL_MAX && G.HEAL_MAX[u.def.id]; if (!c || !(c[u.tier - 1] > 0)) return Infinity; return Math.max(0, c[u.tier - 1] * (u.ap || 1) - ((u._hm && u._hm.get(v)) || 0)); };
  const mended = (u, v, a) => { if (!u._hm) u._hm = new Map(); u._hm.set(v, (u._hm.get(v) || 0) + a); return a; };
  const mend = (u, v, pct) => heal(v, mended(u, v, Math.min(v.maxhp * pct, mendRoom(u, v)))), mendOver = (u, v, rate, t) => { const a = mended(u, v, Math.min(v.maxhp * rate * t, mendRoom(u, v))); if (a > 0.01) addBuff(v, { k: 'hot', v: a / t / v.maxhp, t, by: u }, 'ab:' + u.def.ability.id); }; // (over t seconds; what the cast has left)
  function heal(u, amt) { if (!u.alive || B.over) return; /* (nobody mends once the fight is decided: user, 29 Dec "Ensure units cannot heal after the battle"; the few who add to their health by other ways are held where they were, at the end of B.update) */ amt *= seared(u); const h0 = u.hp; u.hp = Math.min(u.maxhp, u.hp + amt); statHeal(CREDIT || ACTOR, u, u.hp - Math.max(0, h0)); if (u.hp > u.maxhp * 0.5) { u.wounds.length = Math.min(u.wounds.length, 2); if (u.scars) knit(u, u.hp >= u.maxhp ? 0 : 2); } FX.sparkle(u.x, u.y - u.spr.h * 0.6, '#7dff8a', 6); }
  function knockDown(t) {
    t.poiseD = 0; t.grounded = 2.5; t.z = t.alt; t.alt = 0; t.vz = -20; if (!breathes(t)) t.channel = null; t.stun = 0.6; // down for a short while, then it takes off again
    FX.text(t.x, t.y - t.z - t.spr.h - 6, 'GROUNDED!', '#ffd23a', 1.4); S.play('thud');
  }

  // the crown of bones in another shape: what it gives there is never more than it gave in the first one. (It is a share of the others' health and attack; carried over as a multiple, the little old Dragon Hermit who wore it became a dragon with
  // more than twice his health and attack. User, 30 Dec: "Ensure shapechanger isn't too powerful as an opponent")
  const crowned = G.crowned = (u, v, w) => { const C = u.crown, r = w === 'hp' ? C.rh : C.ra, b = v / Math.max(1, r); return b + Math.min(v - b, C[w] * C.k * G.CROWN2); };
  function doTransform(u, id, o = {}) {
    const d2 = G.UNITS[id], t0 = performance.now(); if (!d2 || !u.alive) { if (!d2) warnOnce('transform:' + id); return false; }
    const tier = u.asT || u.card.tier || 1, st = G.tierStats(d2, tier); // (asT: the tier of whoever a Facetaker has copied)
    if (u.stuckW) dropStuck(u); u.scars = null; u.pullA = null; // (out of the old body they fall: the new one is whole)
    if (u.arms && !(d2.fromMount && d2.weapon === u.def.weapon)) { u.arms = null; u.unarmed = u.oneLeft = u.disarmed = false; u.item = null; } // (a new body with arms of its own; but a rider thrown from the saddle has only the spear he had)
    if (!u.shape0 && u.def.cls === 'shapeshifter' && !d2.fromMount) u.shape0 = { id: u.def.id, hpMul: u.hpMul, atkMul0: u.atkMul0 }; // (fallBack)
    u.transformed = true; u.def = d2; u.spr = safeSprite(d2.sprite, tier);
    u.maxhp = st.hp * (u.hpMul || 1); u.atk = st.atk * (u.atkMul0 || 1) * (1 + (u.shape0 && !d2.fromMount ? u.shiftDmg || 0 : 0)); u.armor = st.armor + (u.armorAdd || 0); // (shiftDmg: the Shapeshifter bonus, for its second shape)
    if (u.crown) { u.maxhp = crowned(u, u.maxhp, 'hp'); u.atk = crowned(u, u.atk, 'atk'); }
    u.range = d2.range * G.SCALE; u.speed = d2.speed * G.SCALE; u.aspd = d2.aspd;
    u.manaMax = d2.ability ? d2.ability.mana : 0; u.mana = Math.min(u.mana, u.manaMax);
    { const sk = d2.rad != null && G.artScale ? G.artScale(d2.sprite, tier) : 1; const own = Math.max(3, u.spr.h * 0.28), foot = /dismount/.test(d2.passive || '') || !!d2.fromMount; /* (thrown from the saddle he is as wide as he is himself, not as his mount was: that made his health bar long and thin and kept everybody a horse's length away from him. User, 29 Dec: "Ensure that rider's healthbars don't look unusually large and lanky, but fit in with others across all riders") */ u.rad = (d2.rad != null ? tierVal(d2.rad, tier) : foot ? own : Math.max(u.rad, own)) * sk; u.wrad = u.rad / sk; }
    setReach(u);
    { const foot = /dismount/.test(d2.passive || '') || !!d2.fromMount; u.big = !!d2.big || (u.big && !foot); u.heavy = !!d2.heavy || u.big; } u.resist = d2.resist || u.resist;
    u.ls = Math.max(u.ls, d2.lifesteal || 0); u.regen = Math.max(u.regen, d2.regen || 0);
    if (d2.foot) u.foot = d2.foot; if (d2.hover != null) { u.hover = !!d2.hover; }
    if (d2.revive) u.revives = d2.revive.slice();
    { const h0 = u.hp, full = Math.max(0, u.hp) + (o.heal || 0) * u.maxhp; if (u.shiftHeal && full > u.maxhp) u.maxhp = Math.min(full, u.maxhp * (1 + u.shiftHeal)); /* (the Shapeshifter bonus heals past full health, by no more than its own share: a werewolf is whole again without it) */ u.hp = Math.min(u.maxhp, full); if (h0 > 0 && !(/dismount/.test(d2.passive || '') || d2.fromMount)) ownHeal(u, h0); /* (a rider thrown from his saddle isn't healed: his mount fell) */ } if (u.hp <= 0) u.hp = 1;
    clearStatus(u); u.stun = 0; u.channel = null; u.pend = null; u.wounds.length = 0;
    if (d2.fromMount) S.play('thud'); // a rider thrown from its fallen mount: no magic about it (its 'dismounted' passive plays the fall)
    else { FX.smoke(u.x, u.y - 6); FX.smoke(u.x + 4, u.y - 10); FX.dust(u.x, u.y, 14); FX.ring(u.x, u.y, 26, '#ffd060');
      FX.text(u.x, u.y - u.spr.h - 12, G.unitName(d2, tier).toUpperCase(), '#ffd060', 1.1); S.play('roar'); }
    runPassive(u, 'onStart'); did(() => `into ${id} T${tier}`, t0);
    return true;
  }
  // ---------- the Facetaker (js/units/facetaker.js): it becomes a grey copy of somebody, with everything they can do and its own health and blows (user, 26 Dec: it used to have a share of theirs, but never less than its own, which was nearly always the case) ----------
  // k: the share it has of theirs, only when it is alone with a legend it copied (faceOff); o: { mend: how much of its health the change gives back, back: it has one more life in it }
  // The final bosses are copied as they are at first: their last form can't be, and what happens when they fall is theirs alone (js/finalboss.js)
  const FIRST = { miasmar_unmasked: 'miasmar', vharzul_reforged: 'vharzul', chain_queen2: 'chain_queen', omvara_unbound: 'omvara' }, ENDS = new Set(Object.values(FIRST));
  // whom it can copy: anybody with a body of its own (not an egg, nor one arm of a kraken)
  const copyable = (v) => !!(v && v.alive && v.gone !== 'burrow' && !v.swallowed && v.def.atk > 0 && v.def.speed + (v.def.rooted ? 1 : 0) > 0 && v.def.id !== 'facetaker' && v.def.passive !== 'tentacle' && v.spr);
  // how strong somebody is, as far as a copy is concerned: how long they stand times how hard they hit; the rarer, the more their gifts are worth
  const faceWorth = (v) => Math.sqrt(v.maxhp / (1 - Math.min(0.85, Math.max(0, v.armor || 0) / 100)) * v.atk / Math.max(0.4, v.aspd || 1)) * (1 + 0.12 * (G.RAR[v.def.rarity] ? G.RAR[v.def.rarity].idx : 0));
  // another body altogether, of whatever kind: all that hangs on the old one goes (its numbers are for the caller to set)
  function reshape(u, id, tier) { const n = makeUnit0({ id, tier, uid: u.card.uid }, u.team, u.x, u.y);
    for (const q of Object.keys(u)) if (q[0] === '_' && !/^_(hm|mo|vx|vy|fcx)$/.test(q)) delete u[q]; // (what belonged to its old body)
    if (u.stuckW) dropStuck(u); u.scars = null; u.pullA = null; u.arms = null; u.unarmed = u.oneLeft = u.disarmed = false; u.item = null; u.drawHook = null; u.pin = null;
    for (const q of ['def', 'spr', 'rad', 'wrad', 'big', 'heavy', 'foot', 'hover', 'range', 'aspd', 'manaMax', 'blocker', 'resist', 'revives', 'tier']) u[q] = n[q];
    u.speed = n.speed; u.alt = n.alt; u.z = Math.max(0, u.z); u.aloft = false; u.tk = u.sw = u.fm = null; u.grounded = 0; u.poiseD = 0; u.blockT = u.blockK = 0; u.invis = 0; u.stalk = 0; u.meleeMode = false; u.shotMul = 1; u.leapMul = 0; u.after = 0; u.aoe = null; u.fighting = false; }
  function mimic(u, v, k, o = {}) {
    const id = FIRST[v.def.id] || v.def.id, d = G.UNITS[id]; if (!d || !u.alive) return false; const T1 = Math.max(1, Math.min(3, v.asT || (v.card && v.card.tier) || v.tier || 1)), st = G.tierStats(d, T1);
    const less = (G.RAR[v.def.rarity] || {}).idx >= G.RAR.legendary.idx && noneBut(u, v) ? 0 : 1, my = v.def.rarity === 'mythic' && !v.def.emperor ? G.FACE.mythic : 1, /* (a mythic's gifts are worth so much that its copy has less of its own health and blows) */ two = (less && (G.FACE.two || 0)[id]) || [1, 1], /* (who has a second life on foot as strong as the first: a copy's strength is shared out between the two as well, js/balance.js) */ own = { hp: u.maxhp * less * my * two[0], now: u.hp * less * my * two[0], dps: u.atk / u.aspd * less * my * two[1] }, /* (less: one against one with a legend: js/battle.js faceOff) */ whole = Math.max(0.05, Math.min(1, v.hp / v.maxhp)), hp0 = v.maxhp, atk0 = v.atk * d.aspd / v.def.aspd, ar = Math.min(st.armor, 90) + Math.max(0, v.armor - (v.armorAdd || 0) - G.tierStats(v.def, T1).armor); // (of a boss in its last form: the look and the gifts of the first, the numbers of what stands there)
    const hp = less ? own.hp : hp0 * k * (u.hpMul || 1), atk = less ? own.dps * d.aspd : atk0 * k * (u.atkMul0 || 1);
    const old = { def: u.def, spr: u.spr, hpMul: u.hpMul, atkMul0: u.atkMul0 }; reshape(u, id, T1);
    u.asT = T1; u.copy = { of: id, by: old, k, v, duel: !less }; if (less && o.back && !u.shed) { u.shed = 1; u.shiftBack = (u.shiftBack || 0) + 1; } B.faces = B.faces || { t: 0 }; u.transformed = !!v.transformed; u.maxhp = hp * (1 + (u.shiftHeal || 0)); u.hp = Math.min(u.maxhp, less ? own.now + u.maxhp * (o.mend || 0) : u.maxhp * whole); u.atk = atk * (1 + (u.shiftDmg || 0)); u.armor = ar + (u.armorAdd || 0); u.hpMul = u.maxhp / Math.max(1, st.hp); u.atkMul0 = atk / Math.max(0.01, st.atk);
    u.ls = Math.max(u.ls || 0, d.lifesteal || 0); u.regen = Math.max(u.regen || 0, d.regen || 0); u.mana = 0; u.channel = null; u.pend = null; u.swing = 0; u.atkT = 0.5; u.stunImm = u.stunImm || !!v.stunImm; u.grey = 1; u.shape0 = { id: old.def.id, hpMul: old.hpMul, atkMul0: old.atkMul0, face: 1 };
    setReach(u); clearStatus(u); u.stun = 0; u.wounds.length = 0; clampU(u); runPassive(u, 'onStart'); return true;
  }
  // four Shapeshifters: slain in its second shape it falls back into its first, once, with 40% of its health. A Facetaker may then take another face; the others have had their turn
  function fallBack(u) {
    const o = u.shape0, T1 = Math.max(1, Math.min(3, u.card.tier || 1)); if (!u.shiftBack || !o || !G.UNITS[o.id] || u.def.id === o.id || (u.copy && u.copy.duel)) return false; u.shiftBack--;
    const go = () => { const d = G.UNITS[o.id], st = G.tierStats(d, T1); reshape(u, o.id, T1); u.asT = null; u.copy = null; u.grey = 0; u.shape0 = null; u.transformed = !o.face; u.hpMul = o.hpMul || 1; u.atkMul0 = o.atkMul0 || 1; u.maxhp = st.hp * u.hpMul; u.hp = u.maxhp * 0.4; u.atk = st.atk * u.atkMul0; u.armor = st.armor + (u.armorAdd || 0);
      u.mana = 0; u.channel = null; u.pend = null; u.swing = 0; u.atkT = 0.5; setReach(u); clearStatus(u); u.stun = 0.45; u.wounds.length = 0; clampU(u); runPassive(u, 'onStart'); };
    if (u.copy && G.FaceFx) G.FaceFx.change(B, u, go, 0.55); else { go(); FX.smoke(u.x, u.y - 6); FX.smoke(u.x + 4, u.y - 10); FX.dust(u.x, u.y, 14); FX.ring(u.x, u.y, 22, '#e0b080'); }
    FX.text(u.x, u.y - u.spr.h - 12, 'FALLS BACK', '#ffd8a0', 1.1); S.play('puff'); return true;
  }
  // its borrowed body gone, it is itself again: for whoever raises the dead, counts them or tells of them
  const unmask = (u) => { if (!u.copy) return; u.def = u.copy.by.def; u.tier = Math.max(1, Math.min(3, u.card.tier || 1)); u.asT = null; };
  const aliveCount = () => { let n = 0; for (const v of B.units) if (v.alive) n++; return n; };
  function summon(owner, id, tier, x, y, o = {}) {
    if (!G.UNITS[id]) { warnOnce('summon:' + id); return null; }
    if (aliveCount() >= MAXU) return null;
    const team = owner ? owner.team : (o.team != null ? o.team : 1);
    const u = makeUnit({ id, tier: tier || 1, uid: ((owner && owner.card && owner.card.uid) || 'sum') + '~' }, team, x, y);
    u.summoned = true; u.owner = owner || null; if (o.life) u.life = o.life; if (owner && owner.soulOf) { u.soulOf = owner.soulOf; u.soul2 = 1; } /* (whom a soul calls is one as well) */
    if (!o.plain) traitUnit(u); // (plain: just as his card has him, whatever his side's bonuses are: the Shackled One's master)
    const sm = o.plain ? 0 : (B.tv[team] && B.tv[team].summoner) || 0, sc = (o.scale || 1) * (1 + sm);
    if (sc !== 1) { u.maxhp *= sc; u.hp = u.maxhp; u.atk *= sc; u.hpMul *= sc; u.atkMul0 *= sc; } // (kept when it changes its shape)
    if (owner && owner.buffs) for (const b of owner.buffs) if (b.k === 'atk' && b.v > 1 && !b.aura) u.buffs.push({ k: 'atk', v: b.v, t: b.t, sp: b.sp }); // (called up while the drums beat for the one who calls: they come out striking as hard, for as long)
    u.face = owner ? owner.face : u.face;
    clampU(u); B.units.push(u);
    if (!o.plain) { FX.dust(u.x, u.y, 8); FX.ring(u.x, u.y, 14, team ? '#ff8a6a' : '#8ab0ff'); }
    runPassive(u, 'onStart'); if (G.Rising) G.Rising.bones(B, u); // (a skeleton puts itself together: js/rising.js)
    return u;
  }
  // FEAR (a quasit's scare, a werewolf's terrifying howl...): a frozen-in-terror stun that fails on anything two or more
  // rarities above the one causing it. Returns whether it took
  function fear(src, v, dur) {
    if (!v || !v.alive || v.gone || v.stunImm) return false;
    const rs = src && src.def && G.RAR[src.def.rarity] ? G.RAR[src.def.rarity].idx : null, rv = v.def && G.RAR[v.def.rarity] ? G.RAR[v.def.rarity].idx : null;
    if (rs != null && rv != null && rv - rs >= 2) { FX.text(v.x, v.y - v.alt - v.z - v.spr.h - 6, 'RESISTED', '#e0d8f0', 0.85); return false; }
    v.stun = Math.max(v.stun || 0, dur); return true;
  }
  // the last ones standing are charmed: whoever they were made to fight for knows the spell will end, and turns on them while it lasts.
  // A charmed one stands there dazed, a foe again to everybody; should another of its own side turn up, it goes back to fighting for its charmer
  function lastCharmed() {
    if (!B.units.some((u) => u.alive && u.charm)) return;
    for (const T2 of [0, 1]) { const L = B.units.filter((u) => u.alive && u.charm && u.charm.by === T2 && u.charm.team !== T2); if (!L.length) continue;
      const others = B.units.some((u) => u.alive && !u.charm && u.team !== T2), own = B.units.some((u) => u.alive && (u.charm ? u.charm.team : u.team) === T2);
      for (const u of L) if (!others && own && !u.charm.idle) { u.charm.idle = true; u.team = u.charm.team; u.tgt = null; u.pend = null; u.channel = null; }
        else if (others && u.charm.idle) { u.charm.idle = false; u.team = T2; u.tgt = null; u.retarget = 0; } }
  }
  // (o: { own: who holds it, it ends with him; fast: how much quicker it runs out while the charmed one only stands there; off(api, t, K): when it is over; say, col }: the Mindspinner's strings, js/units/celestial.js)
  function charm(t, dur, src, o) {
    if (!t || !t.alive || t.gone || !src || t.team === src.team) return;
    const d = (dur || 4) * (t.big ? 0.5 : 1);
    t.charm = { t: d, team: t.charm ? t.charm.team : t.team, by: src.team }; if (o) { t.charm.own = o.own; t.charm.fast = o.fast; t.charm.off = o.off; } t.team = src.team; t.tgt = null; t.retarget = 0; t.pend = null;
    FX.text(t.x, t.y - (t.alt || 0) - t.spr.h - 12, (o && o.say) || 'CHARMED', (o && o.col) || '#ff8aff', 1.1); FX.ring(t.x, t.y, 14, (o && o.col) || '#ff8aff');
  }
  const unstring = (t) => { if (t.charm) { t.team = t.charm.team; t.charm = null; } };
  function swallow(u, t) {
    if (!t || !t.alive || t.gone || !u || !u.alive) return false;
    // (one of its own, on somebody's strings: bitten, not eaten. And whoever is swallowed is nobody's puppet any more: he is on his own side again. Until v0.9.246 he stayed on the other one for good, a Facetaker too, who bursts out with a new face. User, 31 Dec: "Ensure facetaker doesn't fight for the wrong side after transforming")
    if (t.big || (t.wrad || t.rad) > 7.5 || t.shroud || (t.charm && t.charm.team === u.team)) { damage(u, t, u.atk * u.ap * 2.5, { knock: 40 }); return false; }
    t.gone = 'swallowed'; t.swallowed = { by: u, t: 0 }; t.tgt = null; t.channel = null; t.pend = null; unstring(t);
    u.belly = (u.belly || 0) + 1;
    FX.blood(t.x, t.y, 6, 12, 0, t); FX.text(t.x, t.y - 14, 'GULP!', '#ff8a8a', 1.3); S.play('splat');
    return true;
  }
  // NOBODY EATS A SHAPESHIFTER WHOLE (user, 27 Dec: "Also ensure that shapeshifters cannot be 1 shot swallowed by units that 'swallow small' units, as they should come out transformed instead of be eaten whole"): whoever still has another shape in it
  // takes it inside, a moment after the gulp, and is out again. A Facetaker comes out with the face of whoever ate it; one already in its second shape falls back into the first, if four Shapeshifters give it that (fallBack)
  const INSIDE = 0.6, shapeLeft = (v) => !!v && !v.soulOf && v.def.cls === 'shapeshifter' && (v.def.transform && !v.transformed || v.def.id === 'facetaker' && !v.copy || v.shiftBack && v.shape0 && v.def.id !== v.shape0.id && !(v.copy && v.copy.duel)) || !!(v && v.copy && !v.copy.duel && v.shiftBack && v.shape0);
  function burstOut(v, by) { const K = Math.max(1, Math.min(3, v.card.tier || 1)) - 1; v.gone = null; v.swallowed = null; by.belly = Math.max(0, (by.belly || 1) - 1); v._tmFree = B.time + 4;
    if (v.def.transform && !v.transformed) doTransform(v, v.def.transform.into, { heal: (v.def.transform.heal != null ? v.def.transform.heal : 1) + (v.shiftHeal || 0) });
    else if (v.def.id === 'facetaker' && !v.copy) { if (copyable(by)) { mimic(v, by, G.FACE.share[K], { mend: G.FACE.mend[K], back: K + 1 >= G.FACE.back }); FX.smoke(v.x, v.y - 8); } } else fallBack(v);
    const a = by.face || (v.team ? -1 : 1); v.x = by.x + a * (by.rad + v.rad * 0.8 + 4); v.y = by.y + 2; v.z = Math.max(v.z, 12); v.vz = 60; v.vx = a * 80; v.vy = 0; clampU(v); v.stun = Math.max(v.stun || 0, 0.35); v.tgt = null; by.flinch = 0.2; by.stun = Math.max(by.stun || 0, by.stunImm ? 0 : 0.35);
    FX.blood(v.x, v.y, 14, 12, a, by); FX.text(by.x, by.y - (by.spr.h || 40) - 14, 'BURSTS OUT!', '#ffd060', 1.2); S.play('splat'); B.shake = Math.max(B.shake || 0, 4); }
  function burrow(u, x, y) {
    if (!u || !u.alive || u.gone) return;
    u.gone = 'burrow'; u.burrowTo = { x, y, big: u.big, spr: u.spr, def: u.def, rad: u.rad }; clampU(u.burrowTo); u.burrowT = 0; u.channel = null; u.pend = null; u.alt = 0; // (clamped like the unit itself, or a big burrower could never reach a spot near the top edge)
    FX.dust(u.x, u.y, 16); T.crater(u.x, u.y, Math.max(6, u.rad * 0.6)); S.play('thud');
    if (u.def.holeFight && G.WurmFx && G.WurmFx.arch) { // it arcs over and dives HEADFIRST into a new hole a little way toward its prey,
      // the body pouring over after it (the tail whipping out of the old hole last); a ridge of earth then follows it underground
      const col = T.dirtCol ? T.dirtCol() : [110, 80, 55], dx = u.burrowTo.x - u.x, dy = u.burrowTo.y - u.y, d = Math.hypot(dx, dy) || 1;
      const gap = Math.min(d * 0.75, 48 * G.SCALE), p1 = { x: u.x + dx / d * gap, y: u.y + dy / d * gap, big: u.big, spr: u.spr }; clampU(p1);
      const dv = u.dive = { x0: u.x, y0: u.y, x1: p1.x, y1: p1.y, t0: B.time, dur: 0.8, H: 52 * G.SCALE, Lb: 175 * G.SCALE, col, inNew: false, outOld: false };
      u.face = Math.sign(dx) || u.face;
      (B.sortFx || (B.sortFx = [])).push({ y: Math.max(dv.y0, dv.y1) + 0.5, done: (bt) => bt - dv.t0 > dv.dur || !u.alive, draw(c, bt) { G.WurmFx.arch(c, dv, bt); } }); // (killed mid-dive: its corpse takes over) // (drawn in the field's depth order: js/fx.js)
      if (FX.clods) FX.clods(u.x, u.y, 10, col);
    }
  }
  function erupt(u) {
    u.gone = null; u.burrowCd = u.def.holeFight ? 4 : 7; B.shake = Math.max(B.shake, u.big ? 9 : 4);
    if (u.def.holeFight) { u.riseT = 0.34; u.dive = null; if (u._trail) { u._trail.end(B.time); u._trail = null; } if (FX.clods) FX.clods(u.x, u.y, 26, T.dirtCol ? T.dirtCol() : null); } // it bursts up out of a fresh hole
    T.crater(u.x, u.y, Math.max(8, u.rad * 0.9)); FX.dust(u.x, u.y, 30); FX.ring(u.x, u.y, u.rad + 30, '#b89060'); S.play('boom');
    for (const v of enemiesOf(u)) if (!flying(v) && dist(u, v) < u.rad + 30) {
      damage(u, v, u.atk * u.ap * 1.5, {});
      if (v.alive && !v.big && !v.stunImm) { v.vz = 140; v.z = 1; v.vx = (v.x - u.x) * 1.5; v.vy = (v.y - u.y) * 1; stunU(v, 0.6); }
    }
  }

  // ---------- shield block: uncommon+ shield bearers take 75% less from a ranged shot while they aren't attacking ----------
  // (not mid-swing or casting, not trading blows in melee, not stunned, held, frozen or airborne)
  function canBlock(u) { return !!(u && u.blocker && u.alive && !u.gone && !(u.swing > 0) && !u.pend && !u.channel && !u.grab && !u.held && !(u.stun > 0) && !(u.status.frozen > 0) && u.alt < 6 && u.z < 2 && !u.fighting && !u.unarmed); }
  function raiseShield(u, p) { u.blockDir = Math.sign(p.sx - u.x) || u.face; if (u.blockT < G.BLOCK_T - 0.12) u.blockT = G.BLOCK_T; }
  B.canBlock = canBlock;
  // ---------- projectiles ----------
  function shoot(u, t, o) {
    o = o || {}; if (o.kind === 'weapon' && !o.img && u.def && G.weaponImg && G.weaponImg(u)) { o = Object.assign({}, o, { img: G.weaponImg(u) }); if (!o.weapon) o.weapon = G.weaponOf(u); } // (thrown axes: the very ones it carries)
    if (!t || !t.spr) { if (!o.aim && t) o.aim = { x: t.x, y: t.y }; if (!o.aim) return; t = { x: o.aim.x, y: o.aim.y, mvx: 0, mvy: 0, alt: 0, z: 0, spr: { h: 0 }, rad: 4, alive: false }; }
    if (t._sx && o.aim && Math.abs(o.aim.x - t.x) < 70) o.aim = { x: o.aim.x - t._sx * 0.7, y: o.aim.y }; // (thrown at a big body, about its middle: atBody)
    const mz = u._stk && G.StalkEyes ? G.StalkEyes.fire(u, t) : null; if (mz) { o.eye = mz.col; o.ei = mz.i; } // (the Gallows Squid: seen to leave the very eye that fires, in its colour: js/watcher.js bolt; the shot itself goes as it would unseen)
    if (u._rd && !u._vol) { if (u._rd.sv !== t && !o.lead) u._rd.sit = null; u._rd.sv = t; } /* (whom the Outrider faces as he shoots: js/units/elfhorse.js) */ let sx = u.x + (u.saddle ? Math.sign(t.x - u.x) : u.face) * 4, sy = u.y, sz = u.alt + u.z + u.spr.h * (u.def.bowH || 0.6);
    const d = Math.hypot(t.x - sx, t.y - sy), sp = o.speed || 220, fl = o.ray ? G.RAY.gather : Math.max(0.12, d / sp) + (o.lead ? Math.max(0, o.lead - 0.1) : 0); // (lead: a drawn-out throw, its def's shotBlow)
    const wa = o.kind === 'weapon' && !o.aim && t.alive && G.Wounds ? G.Wounds.aim(t) : null; if (wa) { o.ox = wa.x * (t._sv.sg < 0 ? -1 : 1); o.ad = wa.d; } // (a thrown weapon goes at some part of it, a wing as well as the chest: js/wounds.js)
    const tx = o.aim ? o.aim.x : t.x + t.mvx * fl + (wa ? o.ox : 0), ty = o.aim ? o.aim.y : t.y + t.mvy * fl;
    const tz = o.aim ? 0 : wa ? Math.max(2, t.alt + t.z - wa.y) : t.alt + t.z + t.spr.h * 0.5;
    // a caster's magic leaves the head of its staff, or its hand (js/castfx.js): it gathers there while the arm comes forward, then flies, and lands at the very moment it always did
    let hold = 0; if (o.ray) { o.arc = 0; o.look = G.Cast.gather; } if (!mz && u._cp && o.kind !== 'weapon' && G.Cast.is(u.def)) { const q = G.Cast.pt(u, B, o.gun2); if (q.drawn) { sx = q.x; sz = q.z; hold = o.ray ? fl * 0.99 : o.lead ? Math.min(o.lead, fl - 0.08) : Math.min(o.basic ? 0.145 : 0.1, fl * 0.5); } }
    if (u.rangerK && o.dmg && !o.aoe) { o.dmg *= 1 + u.rangerK * Math.min(1, d / Math.max(1, u.range)); if (u.farPierce && d > u.range * 0.5) o.far = true; }
    B.proj.push(Object.assign({ x: sx, y: sy, z: sz, sx, sy, sz, tx, ty, tz, t: 0, T: fl, arc: o.arc != null ? o.arc : d * 0.12, src: u, tgt: t, spin: 0, hold }, o));
    S.play(o.kind === 'arrow' ? 'bow' : o.kind === 'needle' ? 'thwip' : o.kind === 'spore' ? 'puff' : ['arcane', 'firebolt', 'fireball', 'bolt', 'frost', 'lightning', 'eye', 'radiant', 'acid', 'poison', 'sunray'].includes(o.kind) ? 'zap' : 'throw');
  }
  // ---------- thrown weapons: where they end up ----------
  function weaponLands(p, t, hit, blocked) {
    const W = G.THROW, src = p.src, own = !!(p.own && src);
    if (p.drop || p.cont) { // falling off a body, or the end of a miss's flight: it lies where it comes down
      const it = layItem(p.tx, p.ty, p, own ? src : null);
      if (own) armLies(src, p.own, it); // the thrower goes to fetch it
      return; }
    if (hit && !blocked && (p.wcls || G.weaponClass(p.weapon || p.wshape)) === 'blunt') { // a club / mace / staff: it bounces off and comes down nearby, to be fetched and thrown again
      W.stats.hits++; W.stats.bounced++; FX.text(p.tx, p.ty - p.tz - 8, 'BONK!', '#fff', 0.9); S.play('thud');
      ricochet(p, t); return; }
    if (hit && !blocked) { // a blade / axe / spear sinks in, and stays there till its thrower gets to it (pullStart, below)
      W.stats.hits++; stickWeapon(t, p); FX.text(p.tx, p.ty - p.tz - 8, 'HIT!', '#fff', 0.9);
      return; }
    if (blocked) { W.stats.deflected++; // glanced off the shield: it clatters down at the bearer's feet (the thrower may still go for it)
      const it = layItem(t.x + (t.blockDir || 1) * (t.rad + 4) + (R() - 0.5) * 6, t.y + (R() - 0.5) * 6, p, own ? src : null);
      if (own) armLies(src, p.own, it);
      return; }
    // a miss: it doesn't drop dead out of the air, it keeps going along its arc and comes down further on
    W.stats.misses++; FX.text(p.tx, p.ty - p.tz - 8, 'miss', '#9aa', 0.9);
    const T0 = Math.max(0.05, p.T), vx = (p.tx - p.sx) / T0, vy = (p.ty - p.sy) / T0, vz = ((p.tz - p.sz) - 4 * p.arc) / T0, z0 = Math.max(0, p.tz);
    const g = W.grav; let t2 = Math.max(0.12, (vz + Math.sqrt(vz * vz + 2 * g * z0)) / g);
    let lx = p.tx + vx * t2, ly = p.ty + vy * t2;
    const k = Math.min(1, ...[[lx, X0, X1, p.tx], [ly, Y0, Y1, p.ty]].map(([v, lo, hi, v0]) => (v < lo ? (v0 - lo) / Math.max(1e-3, v0 - v) : v > hi ? (hi - v0) / Math.max(1e-3, v - v0) : 1)).map((q) => Math.max(0.15, q)));
    if (k < 1) { t2 *= k; lx = p.tx + vx * t2; ly = p.ty + vy * t2; } // (it hits the edge of the field sooner)
    if (p.own) [lx, ly] = comesDown(p.src, lx, ly);
    const zEnd = Math.max(0, z0 + vz * t2 - g * t2 * t2 / 2); // (cut short by the field's edge it may still be up a little: it drops from there as it lands)
    B.proj.push(Object.assign({}, p, { x: p.tx, y: p.ty, z: z0, sx: p.tx, sy: p.ty, sz: z0, tx: lx, ty: ly, tz: zEnd, t: 0, T: t2, arc: (g * t2 * t2) / 8, tgt: null, cont: true, chance: 0, done: false, braced: true, tOff: (p.tOff || 0) + p.t }));
  }
  // a blunt weapon glancing off: it springs back up and away (back toward the side it came from), tumbling, and lands nearby
  function ricochet(p, t) {
    const dir = Math.sign(p.tx - p.sx) || 1, z0 = Math.max(0, p.tz), up = 46 + R() * 30, g = G.THROW.grav, back = 18 + R() * 22;
    const T2 = (up + Math.sqrt(up * up + 2 * g * z0)) / g, [lx, ly] = comesDown(p.own ? p.src : null, p.tx - dir * back, p.ty + (R() - 0.5) * 16);
    for (let i = 0; i < 4; i++) FX.mote(p.tx, p.ty, z0, '#fff2c0', 0.18); // a little burst where it struck
    B.proj.push(Object.assign({}, p, { x: p.tx, y: p.ty, z: z0, sx: p.tx, sy: p.ty, sz: z0, tx: lx, ty: ly, tz: 0, t: 0, T: T2, arc: Math.max(4, (up * T2 + z0) / 4), dir: -dir, tgt: null, cont: true, chance: 0, done: false, braced: true, tOff: (p.tOff || 0) + p.t, bounce: true }));
  }
  // where a thrown weapon comes down: on the field, and where the one who threw it can get to (a tall body stays clear of the top edge, a long one of the wall)
  const comesDown = (u, x, y) => { x = Math.max(X0, Math.min(X1, x)); y = Math.max(Y0, Math.min(Y1, y)); if (u && u.alive && u.spr && !u.pin) { y = Math.max(y, Math.min(Y1, yTopOf(u))); x = Math.min(x, maxX(u, y)); } return [Math.max(X0, x), y]; };
  function layItem(x, y, p, owner) {
    const at = comesDown(p.own ? p.src : null, x, y), it = { x: at[0], y: at[1], owner, kind: p.weapon || p.wshape, img: p.img || null, wshape: p.wshape || null, t: B.time };
    B.items.push(it); B.items = B.items.filter((q) => (q.keepFor && q.keepFor.alive && q.keepFor.arms && q.keepFor.arms.out.includes(q)) || B.time - q.t < 6); // the owner's own (it is coming for it) stays; the rest fade
    if (p.cont || p.drop) { FX.dust(it.x, it.y, 3); S.play('clank'); }
    return it;
  }
  // a blade / spear / axe sunk into a body: it stays in the side it was hit from, however the body turns (js/fx.js, 'weapons
  // stuck in bodies'), until it dies: then the corpse keeps it (js/ragdoll.js stick), or it falls off with a body that doesn't last
  function stickWeapon(t, p) {
    if (t && !t.alive && FX.later(t, () => stickWeapon(t, p))) return; // (the very blow that killed it, and it stands a moment yet: js/fx.js)
    const own = p.own && p.src ? p.src : null, lies = () => { const it = layItem(p.tx, p.ty, Object.assign({}, p), own); if (own) armLies(own, p.own, it); };
    const dead = !t || !t.alive; if (dead && !(t && t._rag && G.Ragdoll && G.Ragdoll.stick)) { lies(); return; } // (it killed it, and nothing is left of it to stick in: it lies there)
    const W = G.THROW; W.stats.stuck++;
    const T0 = Math.max(0.05, p.T), near = p.src && Math.hypot(p.tx - p.sx, p.ty - p.sy) < 10, vx = (near ? t.x - p.src.x : p.tx - p.sx) / T0, vy = (near ? t.y - p.src.y : p.ty - p.sy) / T0 * 1.6, vz = ((p.tz - p.sz) - 4 * p.arc) / T0, r1 = R(), r2 = R(); // (depth is squeezed on the screen: 1.6 as in js/motion.js heading; near: thrown point-blank, the hand may already be past it)
    const hd = G.headSeen(t, B), th = hd[1] > 0 ? hd[0] : Math.PI - hd[0], wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const from = Math.hypot(vx, vy) < 1 ? (t.face > 0 ? 0 : Math.PI) : Math.atan2(-vy, -vx), b = wrap(from - th + (r2 - 0.5) * 0.3); // the way it came from, as seen from the body: 0 its front, PI its back, + its right
    const K = G.trunkOf(t.spr.walk[0]), h = t.spr.h || 20, hz = Math.max(4, Math.min(h * 0.85, p.tz - (t.alt || 0) - (t.z || 0)));
    let v = Math.max(0.15, Math.min(0.72, (-hz - K.y0) / K.l.length - 0.05 + (r1 - 0.5) * 0.45)); // how far down the trunk it went in
    const L = t.stuckW || (t.stuckW = []); for (const s of [0, 0.25, -0.25, 0.45, -0.45]) if (v + s > 0.1 && v + s < 0.8 && !L.some((w) => Math.abs(w.v - v - s) < 0.2 && Math.abs(wrap(w.b - b)) < 0.7)) { v += s; break; } // (not into the very hole another one is in)
    // the spot on its body it ran into, to stay in for good (js/wounds.js); b, v, e: the same roughly, for a body whose pictures don't say what they are made of
    let at = null; if (G.Wounds) { const sg0 = t._sv && t._sv.sg < 0 ? -1 : 1, fl0 = Math.hypot(vx, vy) < 1, d3 = fl0 ? [-(t.face || 1), 0, 0] : [vx, vy, vz]; for (let i = 0; i < 5; i++) { at = G.Wounds.hit(t, sg0 * (p.tx - t.x) + (i ? (Math.random() - 0.5) * 6 * i : 0), -Math.max(2, p.tz - (t.alt || 0) - (t.z || 0)) + (i ? (Math.random() - 0.5) * 6 * i : 0), p.ad, d3); if (!at) break; const g = G.Wounds.geoFor(t), q = G.Wounds.place(g, at), x = q && q.x, y = q && q.y; if (!q || !L.some((w) => { const o = w.at && G.Wounds.place(g, w.at); return o && Math.hypot(o.x - x, o.y - y) < 4; })) break; } }
    const w = { own, tok: p.own || null, at, img: p.img || null, weapon: p.weapon || (p.kind === 'arrow' ? 'arrow' : !p.wshape && p.src && G.weaponClass(p.src.def.weapon) === 'sharp' ? p.src.def.weapon : null), wshape: p.wshape || null, b, v, e: Math.max(-1.1, Math.min(1.1, Math.atan2(-vz, Math.max(1, Math.hypot(vx, vy))))), j: r1 * 2 - 1, t: B.time }; L.push(w);
    const s = { at, b, v, e: w.e, j: w.j, w, k: G.Wounds && G.Wounds.cutOf ? G.Wounds.cutOf(w) : 'slit', n: Math.max(11, Math.min(G.stuckLen(w, h), h * 0.68)) }; // the wound it makes (as large as the blade, but no larger than a body so tall can show): there for the rest of the battle, wherever the weapon goes (js/wounds.js scars)
    if (dead) { const was = t._rag.stuck; t.stuckW = [w]; if (G.Ragdoll.stick(t._rag, t)) { if (was) t._rag.stuck = was.concat(t._rag.stuck); if (G.Ragdoll.mark) G.Ragdoll.mark(t._rag, t, [s]); inCorpse(t); } else lies(); t.stuckW = null; return; } // (it went down with it in its body)
    if (ownerOf(w)) { p.own.flying = false; p.own.in = t; p.own.w = w; armsSet(own); } // (not one who has got another body and other hands since he threw it)
    const S0 = t.scars || (t.scars = []); S0.push(s); if (S0.length > W.scars) { const i = S0.findIndex((q) => !L.includes(q.w)); S0.splice(Math.max(0, i), 1); }
    if (L.length > W.keep) { const i = L.findIndex((q) => !ownerOf(q)); if (i >= 0) L.splice(i, 1); else fallOut(t, L.shift()); } // (no room for another: one that nobody is coming for goes, else the oldest falls out, and its owner picks it up)
    t.flinch = Math.max(t.flinch || 0, 0.12);
  }
  // wounds close: all but the last n, and those with something still in them
  function knit(u, n) { if (!u.scars) return; const L = u.scars.filter((s) => u.stuckW && u.stuckW.includes(s.w)), o = u.scars.filter((s) => !L.includes(s)); u.scars = L.concat(n ? o.slice(-n) : []); if (!u.scars.length) u.scars = null; }
  // where on the field the wound of w is: [x, how high, the way its shaft points (x)]
  function spotOf(u, w) { const g = w.at && G.Wounds.geoFor(u), q0 = g && G.Wounds.place(g, w.at), hd = G.headSeen(u, B), q = q0 || G.stuckAt(w, G.trunkOf(u.spr.walk[0]), hd[0], hd[1], false); return [u.x + (q0 && u._sv.sg < 0 ? -1 : q0 ? 1 : hd[1]) * q.x, Math.max(1, (u.alt || 0) + (u.z || 0) - q.y), hd[1] * q.ux]; }
  function dropStuck(u) { // it's down: what was stuck in it falls to the ground beside it
    const L = u.stuckW || []; u.stuckW = null; for (const w of L) fallOut(u, w); }
  function fallOut(u, w) { const [x, z, ux] = spotOf(u, w), out = ux * 4, own = ownerOf(w), tok = own ? w.tok : null; if (tok) { tok.in = tok.w = null; tok.flying = true; tok.t0 = B.time; armsSet(own); G.THROW.stats.fellOut++; } // (its owner goes to fetch it)
    B.proj.push({ kind: 'weapon', img: w.img, weapon: w.weapon, wshape: w.wshape, x, y: u.y, z, sx: x, sy: u.y, sz: z, tx: x + (R() - 0.5) * 12 + out, ty: u.y + (R() - 0.5) * 6, tz: 0, t: 0, T: 0.22 + Math.sqrt(Math.max(1, z)) * 0.05, arc: 3, src: own, own: tok, tgt: null, drop: true, spin: 0, dir: R() < 0.5 ? -1 : 1 }); }
  // ---------- taking it back (user, 26 Dec) ----------
  // Whoever threw a blade, an axe or a spear into somebody takes it out again once it gets to him: on the ground, or flying as low as its hand reaches. It lays hold of the hilt, wrenches (u.pullA: the
  // pictures of its throw the other way round, G.pullFrame, js/motion.js), and swings on with it. It hurts, and leaves a wound that fits the blade and the body (u.scars, js/wounds.js). A corpse keeps what
  // stuck in the living one: to its owner that is a thing lying there (it.inB: { u: whose corpse, s: its entry in the body, js/ragdoll.js }; nothing is drawn of it but what the corpse shows), taken out the same way.
  function inCorpse(t) { for (const s of t._rag.stuck) { const w = s.w, o = ownerOf(w); if (!o || (w.tok.in && w.tok.in !== t)) continue; const p = comesDown(o, t.x, t.y), it = { x: p[0], y: p[1], owner: o, kind: w.weapon || w.wshape, img: w.img, wshape: w.wshape, t: B.time, inB: { u: t, s, d: null, n: 0 } }; w.tok.in = w.tok.w = null; B.items.push(it); armLies(o, w.tok, it); follow(it); G.THROW.stats.inDead++; } }
  // the corpse falls, rolls, lies still; gone (risen, to dust), what was in it lies on the ground
  function follow(it) { const q = it.inB, R0 = q.u._rag; if (q.d) { if (++q.n % 15 || B.decals.includes(q.d)) return; } else { const d = !q.u.alive && R0 && (B.dying || []).find((k) => k.rag === R0); if (d && !d.hs) { const p = comesDown(it.keepFor, G.Ragdoll.whereIs(R0, q.s)[0], R0.y); it.x = p[0]; it.y = p[1]; return; } if (!d && !q.u.alive && (q.d = B.decals.find((k) => k.k === 'dead' && k.u === q.u))) return; } it.inB = null; it.t = B.time; }
  const canPull = (u, v, more = 0) => v.alive && !v.gone && !v.held && !(v.invis > 0) && reachUp(u, v) && reachDist(u, v) <= Math.min(u.range, 28 * G.SCALE) + u.rad + v.rad + G.THROW.pullR + more;
  // somebody with a weapon of its own in him is within its reach -> it has hold of it. it: or the corpse it stands over
  function pullStart(u, it) { if (u.pend || u.throwA || u.pullA || u.lift || u.club || u.aoe || u.swing > 0.05 || u.alt > 4 || u.z > 2 || u.invis > 0 || u._pullT > B.time) return false; const q = it || u.arms.out.find((k) => k.in && canPull(u, k.in)); if (!q) return false;
    const k = Math.max(0.85, Math.min(1.3, Math.sqrt((u.spr.h || 20) / 22))), v = it ? null : q.in; u.pullA = { t: 0, T1: G.THROW.pullT * k, T2: G.THROW.pullF * k, q, v, w: it ? it.inB.s.w : q.w, to: v || { x: it.x, y: it.y, alive: true }, tug: 0, done: false }; u.swing = 0; u.blockT = 0; faceTo(u, u.pullA.to.x, 1);
    if (v && v.team !== u.team) { u.tgt = v; u.retarget = 0.5; } return true; }
  function pullTick(u, dt) { const A = u.pullA, { q, v, w } = A; A.t += dt; u.atkT -= dt; u.vx *= 0.6; u.vy *= 0.6;
    if (A.done) { if (A.t >= A.T1 + A.T2) u.pullA = null; return !!u.pullA; }
    const has = u.arms && u.arms.out.includes(q) && (v ? q.in === v && v.stuckW && v.stuckW.includes(w) && canPull(u, v, 10) : q.inB && B.items.includes(q)); if (!has) { u.pullA = null; u._pullT = B.time + 0.35; if (w) w.out = 0; G.THROW.stats.slipped++; return false; } // (he is off with it, or down)
    faceTo(u, A.to.x, 1); const k = A.t / A.T1; w.out = k < 0.35 ? 0 : k < 0.6 ? 1 : k < 0.75 ? 0 : 2; // (it sits fast: a jerk, a second one)
    if (!A.tug && k > 0.35) { A.tug = 1; if (v) { v.flinch = Math.max(v.flinch || 0, 0.08); const [x, z] = spotOf(v, w); FX.blood(x, v.y, z, 2, Math.sign(u.x - x), v); } }
    if (A.t < A.T1) return true;
    A.done = true; w.out = 0; const O = u.arms.out; let x, z, y; if (v) { [x, z] = spotOf(v, w); y = v.y; v.stuckW.splice(v.stuckW.indexOf(w), 1); if (!v.stuckW.length) v.stuckW = null; } else { const R0 = q.inB.u._rag; [x, z] = G.Ragdoll.whereIs(R0, q.inB.s); y = q.y; G.Ragdoll.unstick(R0, q.inB.s, B.decals.find((k) => k.k === 'dead' && k.u === q.inB.u)); B.items.splice(B.items.indexOf(q), 1); }
    O.splice(O.indexOf(q), 1); u.arms.n++; armsSet(u); w.own = w.tok = null; const V = v || q.inB.u; FX.blood(x, y, z, v ? 7 : 4, Math.sign(u.x - x) || -u.face, V); S.play('drawOut', { pitch: u.big ? -4 : (u.spr.h || 20) < 18 ? 3 : 0 }); S.play('pickup', { vol: 0.5 }); G.THROW.stats[v ? 'pulled' : 'pulledDead']++;
    if (v) { v.flinch = Math.max(v.flinch || 0, 0.14); if (v.team !== u.team) { damage(u, v, u.atk * G.THROW.pull, {}); u.atkT = Math.min(u.atkT, A.T2); if (v.alive) { u.tgt = v; u.retarget = 0.5; } } }
    return true; }
  // empty-handed, and he is down, or low enough: it goes for that one first (unless a rival is right on top of it)
  function goFor(u) { let b = null, bd = G.THROW.goFor; for (const q of u.arms.out) { const v = q.in; if (!v || !v.alive || v.gone || v.held || v.invis > 0 || v.team === u.team || !reachUp(u, v)) continue; const d = reachDist(u, v); if (d < bd) { bd = d; b = v; } } if (!b || bd < u.range + u.rad + b.rad) return b;
    return enemiesOf(u).some((v) => v !== b && !(v.invis > 0) && !flying(v) && !rngd(v) && reachDist(u, v) < u.range + u.rad + v.rad + G.THROW.fetchFight) ? null : b; }
  // a shot that keeps after its mark (home: how far off it looks for another one, should that fall on the way): where it comes down moves along with whoever it is after
  const seek = (p, dt) => { let t = p.tgt; if (p.done || p.T - p.t < 0.02) return; if (!t || !t.alive || t.gone || t.swallowed) { let b = p.home; t = null; for (const v of B.units) if (v.alive && !v.gone && !v.swallowed && !(v.invis > 0) && p.src && v.team !== p.src.team) { const d = Math.hypot(v.x - p.x, v.y - p.y); if (d < b) { b = d; t = v; } } if (!t) return; p.tgt = t; p.T = Math.max(p.T, p.t + b / 190); }
    const k = 1 - Math.exp(-dt * 14); p.tx += (t.x - p.tx) * k; p.ty += (t.y - p.ty) * k; p.tz += (t.alt + t.z + t.spr.h * 0.5 - p.tz) * k; if (p.T - p.t < 0.06) { p.tx = t.x; p.ty = t.y; } };
  function resolve(p) { const pc = CREDIT; if (!p.src) CREDIT = p.credit || pc || 'spells'; try { resolveP(p); } finally { CREDIT = pc; } }
  function resolveP(p) {
    if (p.aoe) {
      explode(p.tx, p.ty, p.aoe, p.dmg, p.src, p);
      if (p.split) for (const s of [-1, 1]) { const a = Math.atan2(p.ty - p.sy, p.tx - p.sx) + s * 1.3; explode(p.tx + Math.cos(a) * p.aoe * 0.9, p.ty + Math.sin(a) * p.aoe * 0.6, p.aoe * 0.7, p.dmg * 0.6, p.src, p); }
      return;
    }
    const t = p.tgt, hitPos = t && t.alive && Math.hypot((t.rad >= G.GIRTH.rad ? nearX(t, p.tx - (p.ox || 0)) : t.x) - p.tx + (p.ox || 0), t.y - p.ty) < t.rad + 7;
    const hit = hitPos && (p.chance == null || R() < p.chance * (t.def.bag ? 1.6 : 1)); // (chance: what is hurled by somebody without a bow; a gas-bag is hard to miss)
    const blocked = hit && canBlock(t), keep = blocked ? 1 - G.SHIELD_BLOCK : 1;
    if (hit && p.kind === 'arrow' && !blocked) S.play('arrowHit');
    if (blocked) { // the shield takes it: clang, sparks, the shot glances off; the bearer rocks back behind it
      raiseShield(t, p); if (t.blockT < 0.3) t.blockT = 0.3; t.blockK = 1; t.blocks = (t.blocks || 0) + 1;
      const fz = t.alt + t.z + t.spr.h * 0.55; FX.clang(t.x + t.blockDir * (t.rad * 0.7 + 2), t.y, fz, t.blockDir, p.kind, p.color || (FX.PCOL && FX.PCOL[p.kind]));
      if (!(B.time < (t.blockTxt || 0))) { t.blockTxt = B.time + 0.6; FX.text(t.x, t.y - fz - 14, 'block', '#c8d4ec', 0.85); } S.play('clank'); // one label per volley
    }
    if (hit) {
      const eff = damage(p.src, t, p.dmg * keep * (t.def.bag ? (p.chance != null ? t.def.bag.hurled : t.def.bag.shot) : 1), { /* (the War-Blimp: js/units/goblins.js) */ poise: p.poise && p.poise * keep, knock: blocked ? 0 : p.knock, crit: p.crit, type: p.type, blocked, dr: p._dr, blow: p.basic, pierce: p.far });
      if (p._dr === 1 && (p.kind === 'arrow' || p.kind === 'needle')) { const l = Math.hypot(p.tx - p.sx, p.ty - p.sy) || 1, w = 13 + R() * 9; B.decals.push({ k: 'arrow', needle: p.kind === 'needle', x: p.tx + (p.tx - p.sx) / l * w, y: p.ty + (p.ty - p.sy) / l * w + (R() - 0.5) * 4, a: Math.atan2(p.ty - p.sy, p.tx - p.sx) }); } // (it went past the Elf)
      if (p.kind === 'firebolt' && !blocked) applyStatus(t, 'burn', 1.5, 0, p.src);
      if (p.type && !p.basic && p.status !== false) hitStatus(p.src, t, p.type, p.dmg * keep, powUp(p.src));
      if (p.stun && t.alive && !blocked) { stunU(t, p.stun); FX.text(t.x, t.y - t.spr.h - 14, 'STUNNED', '#ffd23a', 0.9); }
      if (p.basic) onBasicHit(p.src, t, eff);
      if (p.onHit) { try { p.onHit(B.api, t); } catch (e) { warnOnce('proj.onHit', e); } }
    }
    else if ((p.kind === 'arrow' || p.kind === 'needle') && !p.pierceLine && !p.onLand) B.decals.push({ k: 'arrow', needle: p.kind === 'needle', x: p.tx + (R() - 0.5) * 6, y: p.ty + (R() - 0.5) * 4, a: Math.atan2(p.ty - p.sy, p.tx - p.sx) });
    else if ((p.kind === 'boulder' || p.kind === 'rock') && !p.look && !p.onLand) rockMiss(p);
    if (p.pierceLine && p.src) { // the shot keeps going through the line
      for (const v of onLine(p.src, p.sx, p.sy, p.tx, p.ty, 90, 5)) if (v !== t) damage(p.src, v, p.dmg * 0.8, { crit: 1 });
      const a = Math.atan2(p.ty - p.sy, p.tx - p.sx); B.decals.push({ k: 'arrow', x: p.tx + Math.cos(a) * 90, y: p.ty + Math.sin(a) * 90, a });
    }
    if (hit && p.kind === 'boulder') FX.dust(p.tx, p.ty, 6);
    if (p.kind === 'weapon') weaponLands(p, t, hit, blocked); // stuck in it, splintered, glanced off a shield, or flying on past
    if (p.onLand) { try { p.onLand(B.api, p, hit); } catch (e) { warnOnce('proj.onLand', e); } } // hit or miss, it comes down somewhere (thrown props, js/props.js)
  }
  // a stone that hit nobody: it keeps going along its arc, comes down further on, knocks a hole in the ground and breaks to pieces, which lie there a moment and are gone
  const rockSize = (p) => p.size || (p.kind === 'boulder' ? Math.max(4, Math.min(9, ((p.src && p.src.rad) || 8) * 0.42)) : Math.max(2, Math.min(3.6, ((p.src && p.src.rad) || 6) * 0.3))); // (as large as js/fx.js draws it)
  function rockMiss(p) {
    if (p.tz > 5) { const T0 = Math.max(0.05, p.T), vx = (p.tx - p.sx) / T0, vy = (p.ty - p.sy) / T0, vz = Math.min(40, ((p.tz - p.sz) - 4 * p.arc) / T0), g = G.THROW.grav, t2 = Math.max(0.12, (vz + Math.sqrt(vz * vz + 2 * g * p.tz)) / g), far = Math.min(1, 90 / Math.max(1, Math.hypot(vx, vy) * t2)), cl = (v, a, b) => Math.max(a, Math.min(b, v));
      B.proj.push(Object.assign({}, p, { x: p.tx, y: p.ty, z: p.tz, sx: p.tx, sy: p.ty, sz: p.tz, tx: cl(p.tx + vx * t2 * far, X0, X1), ty: cl(p.ty + vy * t2 * far, Y0, Y1), tz: 0, t: 0, T: t2, arc: g * t2 * t2 / 8, dmg: 0, chance: 0, tgt: null, size: rockSize(p), rot0: (p.rot0 || 0) + p.t * (p.spinR || 6) * (p.dir || 1), done: false, hold: 0, pierceLine: false })); return; }
    rockBreaks(p.tx, p.ty, rockSize(p), p.img, p.kind === 'boulder' ? Math.max(5, rockSize(p) * 0.85) : p.basic ? 0 : 3); }
  function rockBreaks(x, y, size, img, hole) { if (T.isWater && T.isWater(x, y)) { B.rings.push({ x, y, r: 2, R: 5 + size, t: 0.4, c: '#cfe8f4' }); FX.dust(x, y, 3); if (size > 3) S.play('thud'); return; } // (into the water: a splash, and gone)
    if (hole) T.crater(x, y, hole); FX.rockBreak(x, y, size, img); if (size > 3 || hole) S.play('thud'); }
  // (o.by: a unit that blows itself up, and o.mark, whom it has run into: that one is always hit, and everybody else by the end of their body that is drawn nearest, for a wolf's or a hydra's middle lies farther off than the blast goes. o.plain: the blow is the bang's, not the fire's that it leaves)
  const bodyNear = (u, v, x, y, r) => { if (!v.spr || v.aloft) return false; const dx = v.x - x, d = Math.hypot(dx, v.y - y); return reachDist(u, v) - Math.max(0, frontOf(v.spr) - v.rad) * (d > 1 ? Math.abs(dx) / d : 1) < r + v.rad; };
  function explode(x, y, r, dmg, src, o = {}) {
    FX.explosion(x, y, r, o.look); B.shake = Math.max(B.shake, r / 4); S.play('boom');
    if (o.ignite) { T.ignite(x, y, r * 0.9, o.ignite); T.scorch(x, y, r * 0.45); }
    if (o.crater) T.crater(x, y, r * 0.55);
    const ty = o.type ? normType(o.type) : null;
    for (const v of B.units) if (v.alive && !v.gone && (src ? v.team !== src.team : v.team === 1) && (Math.hypot((v.rad >= G.GIRTH.rad ? nearX(v, x) : v.x) - x, v.y - y) < r + v.rad || v === o.mark || (o.by && bodyNear(o.by, v, x, y, r)))) {
      damage(src, v, dmg, { explode: true, fire: !!o.ignite && !o.plain, knock: o.knock != null ? o.knock : 60, type: ty || undefined });
      if (o.ignite && v.alive && !o.plain) applyStatus(v, 'burn', 3, 0, src);
      if (ty && v.alive) hitStatus(src, v, ty, dmg, o.basic ? 1 : powUp(src));
      if (o.onHit && v.alive) { try { o.onHit(B.api, v); } catch (e) { warnOnce('explode.onHit', e); } }
    }
  }

  // ---------- abilities (stronger at Tier 2 / 3) ----------
  function doStomp(u, power, radius) {
    B.shake = 9 * power; T.crater(u.x, u.y, 14 * power); T.trample(u.x, u.y, radius * 0.75, 0.8); T.knockTreesNear(u.x, u.y, radius * 0.9);
    FX.dust(u.x, u.y, 26 * power); FX.ring(u.x, u.y, radius, '#d8b070'); S.play('boom');
    for (const v of enemiesOf(u)) { const d = dist(u, v); if (d < radius && !flying(v)) {
      damage(u, v, u.atk * u.ap * (u.tier >= 2 ? 1.6 : 1.3) * power, { knock: 0 });
      if (v.alive && (v.wrad || v.rad) < 14 && !v.stunImm) { const a = Math.atan2(v.y - u.y, v.x - u.x); v.vx = Math.cos(a) * 90 * power; v.vy = Math.sin(a) * 60 * power; v.vz = 150 * power; v.z = 1; stunU(v, 0.8); } } }
  }
  function leap(u, v, mul) { u.vx = (v.x - u.x) * 2.2; u.vy = (v.y - u.y) * 2.2; u.z = 1; u.vz = 120; u.tgt = v; u.leapMul = mul; }
  // is it time for its ability? ability.near: one that only works close up is saved until its mark is within reach, that far past its own. Kept waiting (its mark flies, or runs from it) it goes after it at a rush; and one that can strike far off, too,
  // (ability.far, px) does it then
  function charged(u, t, dt) {
    if (!u.manaMax || u.mana < u.manaMax || u.pend || !t || !t.alive || t.gone) { u._mwT = 0; return false; }
    const A = u.def.ability, d = A.near ? reachDist(u, t) - u.range - u.rad - t.rad : 0; if (!A.near || d <= A.near || (A.any && enemiesOf(u).some((v) => !(v.invis > 0) && !v.swallowed && reachDist(u, v) - u.range - u.rad - v.rad <= A.near))) { u._mwT = 0; return true; } /* (any: it takes whoever is near enough) */
    u._mwT = (u._mwT || 0) + dt; if (u._mwT > 1.2) { if (A.far && d <= A.far) { u._mwT = 0; return true; } u._rush = B.time + 0.1; } return false; }
  const did = (what, t0) => { if (G.Slow) G.Slow.did(what, t0); }; // (js/slowlog.js: what took long in a slow frame; asked for by what is rare: a cast, a death, a change of shape, somebody called)
  function cast(u) { const t0 = performance.now(), d = u.def; withCtx('a', u, () => atBody(u, () => castU(u))); did(() => `${d.id} casts ${d.ability && d.ability.id}`, t0); }
  function castU(u) {
    const ab = u.def.ability, t = u.tgt, T2 = u.tier >= 2, T3 = u.tier >= 3, AP = u.atk * u.ap, m0 = u.mana; u.mana = 0; u._sap = null; if (B.manaLog) (u._ml || (u._ml = { hit: 0, time: 0, hurt: 0, kill: 0, cast: 0 })).cast++;
    if (u.weave) for (const v of B.units) if (v !== u && v.team === u.team && v.alive && !v.gone && v.weave && !v.channel && v.mana < v.manaMax) { gainMana(v, v.manaMax * u.weave, 'time'); FX.sparkle(v.x, v.y - v.alt - v.z, '#7ab8ff', 5); } // (Mages, the third level: what one of them lets loose, the others draw from)
    label(u, ab.name + (u.tier > 1 ? (T3 ? ' III' : ' II') : '')); u._castV = B.time; u._hm = null; // (a caster thrusts its staff or its hand out with it: js/eight.js poseOf)
    // one that strikes all around: the body draws back for it, and it goes off as the blow lands (a channel of a moment, on its feet)
    const look = aoeCast(u, ab.id, t); if (look) { const wind = G.AOE.winds[look] || G.AOE.wind; if (t && t.alive) faceTo(u, t.x, 1); aoe(u, look, wind); if (look === 'spin') { u.spinFor = G.AOE.turn.spin; u.spinRate = 21; u.spinTrail = 1; }
      u.channel = { id: 'custom', t: 1, tick: 0, el: 0, foot: true, aoe: look, fn: (api, uu, dt, el) => { if (el < wind - 1e-6) return; uu.channel = null; aoeLand(uu, look); const nt = t && t.alive && !t.gone ? t : uu.tgt && uu.tgt.alive && !uu.tgt.gone ? uu.tgt : enemiesOf(uu).filter((v) => !v.gone).sort((a, b) => dist(uu, a) - dist(uu, b))[0] || t; /* (its target may have died while it drew back) */ castGo(uu, ab, nt, T2, T3, AP); } }; return; }
    const ch0 = u.channel; castGo(u, ab, t, T2, T3, AP); if (u.channel && u.channel !== ch0 && BREATHS.has(ab.id)) { u.channel.breath = 1; u._brm = { c: u.channel, m: Math.min(m0, u.manaMax), def: u.def }; }
  }
  // BREATH (user, 1 Jan: "Dragons can use their breath attack even when theyre grounded instead of it being canceled. Same with dragonkin. If their breath gets cancelled by anything else, they don't lose the mana"): brought down in the middle
  // of it (struck out of the air, webbed, frozen) a breather goes on from the ground as soon as it can stir (breathStand); if somebody takes it up, swallows it or turns it to stone, the breath is over and its mana is there again (breathLost).
  // channel.spent: the fire is out of its jaws, what is left is only the landing
  const BREATHS = new Set(['firebreath', 'breath_fire', 'breath_frost', 'breath_poison', 'breath_lightning', 'breath_acid', 'dragonfolk_breath', 'u_necrobreath', 'last_flight', 'prismatic_wrath', 'first_light']);
  const breathes = (u) => !!(u.channel && u.channel.breath);
  const breathLost = (u) => { const q = u._brm; if (!q || q.c === u.channel) return; u._brm = null; if (u.alive && u.def === q.def && !q.c.spent && u.manaMax) u.mana = Math.max(u.mana, Math.min(q.m, u.manaMax)); };
  function castGo(u, ab, t, T2, T3, AP) {
    if (G.ABILITIES[ab.id]) { try { G.ABILITIES[ab.id](B.api, u, t, u.tier); } catch (e) { warnOnce('ability:' + ab.id, e); } return; } // abilities registered by unit family files
    switch (ab.id) {
      case 'frenzy': { const d = T2 ? 4 : 3; addBuff(u, { k: 'aspd', v: 2, t: d }, 'ab:frenzy'); if (T2) addBuff(u, { k: 'spd', v: 1.3, t: d }, 'ab:frenzy'); if (T3) addBuff(u, { k: 'ls', v: 0.5, t: d }, 'ab:frenzy'); /* (it lasts longer, it doesn't pile up: until v0.9.153 each one doubled the last, and a goblin that cast often struck, or shot, in every single frame. User, 27 Dec: "His royal archers are firing Lazer beams of arrows") */ FX.ring(u.x, u.y, 12, '#ff4a3a'); break; }
      case 'bigrock': u.shotMul = (T3 ? 4 : T2 ? 3.5 : 3) * u.ap; u.shotStun = T3 ? 1.2 : 0; u.shotKnock = T2 ? 60 : 0; break;
      case 'aimed': u.shotMul = (T3 ? 4 : T2 ? 3.5 : 3) * u.ap; u.shotPierce = T3; break;
      case 'charge': {
        const dx = t.x - u.x, dy = t.y - u.y, d = Math.hypot(dx, dy) || 1; u.vx = (dx / d) * 160; u.vy = (dy / d) * 160; u.z = 0.5; u.vz = 40; u.leapMul = (T2 ? 2.5 : 2) * u.ap;
        if (T3) { for (const v of onLine(u, u.x, u.y, t.x, t.y, 40, 6)) if (v !== t) damage(u, v, AP * 1.5, { knock: 40 }); FX.dust(u.x, u.y, 6); }
        break;
      }
      case 'snack': mend(u, u, T2 ? 0.6 : 0.5); if (T2) u.burn = 0; FX.text(u.x, u.y - 22, 'nom', '#e8c860', 0.8);
        if (T3) for (const v of alliesOf(u)) if (v !== u && dist(u, v) < 45) mend(u, v, 0.3); break;
      case 'warcry': for (const v of alliesOf(u)) if (dist(u, v) < 70) { addBuff(v, { k: 'atk', v: 1.5, t: 4 }, 'warcry'); if (T2) addBuff(v, { k: 'armor', v: 15, t: 4 }, 'warcry'); if (T3) mend(u, v, 0.15); }
        FX.ring(u.x, u.y, 70, '#ff6a3a'); S.play('roar'); break;
      case 'shieldwall': addBuff(u, { k: 'armor', v: T2 ? 45 : 35, t: T2 ? 5 : 4 }, 'shieldwall'); FX.ring(u.x, u.y, 10, '#6ab0ff'); S.play('clank');
        if (T3) { for (const v of alliesOf(u)) if (v !== u && dist(u, v) < 45) addBuff(v, { k: 'armor', v: 25, t: 4 }, 'shieldwall'); FX.ring(u.x, u.y, 45, '#6ab0ff'); } break;
      case 'firepot': shoot(u, t, { kind: 'pot', dmg: AP * (T2 ? 3 : 1.5), aoe: T3 ? 30 : T2 ? 20 : 16, ignite: 1, arc: 30, speed: 140, aim: { x: t.x, y: t.y } }); break;
      case 'volley': { const es = enemiesOf(u).filter((v) => dist(v, t) < 70 && !(v.invis > 0)), n = T3 ? 9 : T2 ? 6 : 4;
        for (let i = 0; i < n; i++) { const v = es[(R() * es.length) | 0] || t; shoot(u, v, { kind: 'arrow', dmg: AP, speed: 240 + (i % 4) * 20 }); } break; }
      case 'vanish': u.invis = T2 ? 4 : 3; u.tgt = null; u.retarget = 0; FX.smoke(u.x, u.y - 6); FX.smoke(u.x + 3, u.y - 4);
        if (T2) mend(u, u, 0.2); if (T3) u.backBonus = 1; break;
      case 'whirlwind': u.channel = { id: 'spin', t: T2 ? 1.6 : 1.2, tick: G.WHIRL.every, foot: true }; break;
      case 'pounce': { const es = enemiesOf(u).filter((v) => dist(u, v) < 140 && !flying(v) && !(v.invis > 0)).sort((a, b) => a.hp - b.hp); const v = es[0] || t;
        if (!flying(v)) { leap(u, v, (T2 ? 2.5 : 2) * u.ap); u.pounceChain = T3 ? 1 : 0; } break; }
      case 'fireball': shoot(u, t, { kind: 'fireball', dmg: AP * (T2 ? 3.5 : 3), aoe: T2 ? 34 : 26, ignite: 1, split: T3, speed: 170, aim: { x: t.x, y: t.y }, arc: 10 }); break;
      case 'regen': mend(u, u, T2 && !T3 ? 0.45 : 0.35); u.wounds.length = 0; knit(u, 0); if (T3) mendOver(u, u, 0.05, 5); break;
      case 'firebreath': u.channel = { id: 'breath', t: T3 ? 4 : 3.2, tick: 0 }; S.play('roar'); S.play('whoosh'); break;
      case 'chain': {
        const c0 = G.Cast.pt(u, B); let cur = t, hit = new Set(), pts = [[c0.x, c0.y - c0.z]], dmg = AP * 2.2; const n = T3 ? 9 : T2 ? 7 : 5;
        for (let k = 0; k < n && cur; k++) {
          hit.add(cur); pts.push([cur.x, cur.y - cur.alt - cur.z - cur.spr.h * 0.5]); damage(u, cur, dmg, {}); if (T3 && cur.alive) stunU(cur, 0.8); if (R() < 0.3) T.ignite(cur.x, cur.y, 5, 0.6);
          dmg *= 0.85; cur = enemiesOf(u).filter((v) => !hit.has(v) && dist(v, cur) < 75).sort((a, b) => dist(a, cur) - dist(b, cur))[0];
        }
        B.bolts.push({ pts, t: 0.3, u }); G.Cast.flash(B, u, '#9ad0ff', 8); S.play('zap'); break;
      }
      case 'stomp': doStomp(u, 1, T2 ? 74 : 62); /* (wider than its swarm slam: the stomp is the real quake) */ if (T3) u.after = 0.8; break;
    }
  }
  function channelTick(u, dt) { const c = u.channel; withCtx('a', u, () => atBody(u, () => channelTickU(u, dt))); if (u._brm && u._brm.c === c && u.channel !== c) { u._brm = null; /* (it ended by itself) */ if (u.alt > 6 || u.aloft) u._home = B.time + 8; } } // (_home: its breath has carried it far past them all: back it comes at nearly the pace it breathed at, till it is upon somebody. User, 1 Jan: "Dragons seem to fly very slowly when approaching a unit after using their breath attack fully")
  function channelTickU(u, dt) {
    const c = u.channel; c.t -= dt; c.tick -= dt;
    if (c.fn) { c.el = (c.el || 0) + dt; try { withCtx('a', u, () => c.fn(B.api, u, dt, c.el)); } catch (e) { warnOnce('channel', e); u.channel = null; return; } if (c.t <= 0 && u.channel === c) u.channel = null; return; } // custom channel from a registered ability
    const T2 = u.tier >= 2, T3 = u.tier >= 3;
    if (c.id === 'spin') {
      // a real spin (js/motion.js + FX spinFx): no flipping the facing back and forth; it keeps facing its target
      aoeHold(u, 'spin'); u.spinFor = 0.12; u.spinRate = 17; u.spinTrail = 1; if (u.tgt && u.tgt.alive) faceTo(u, u.tgt.x);
      if (R() < dt * 18) FX.dust(u.x + (R() - 0.5) * 22, u.y + (R() - 0.5) * 6, 1);
      // it bites for as long as he turns: many small cuts, spread evenly over the whirl, and he presses on after the nearest of them, like the Undefeated in his storm (js/units/undefeated.js). (User, 27 Dec: "make it so the berserker's spin
      // animation does damage over time like the pit champions"; before that a full blow every 0.3s, the first of them on everybody before he had even turned, and each threw them out of reach of the next)
      { const v = enemiesOf(u).filter((q) => q.alive && !q.gone && !flying(q)).sort((a, b) => dist(u, a) - dist(u, b))[0]; if (v && dist(u, v) > u.rad + v.rad + 8) moveTo(u, v.x, v.y, G.WHIRL.go, dt); }
      if (c.tick <= 1e-6) {
        c.tick += G.WHIRL.every;
        for (const v of enemiesOf(u)) {
          if (flying(v)) continue; const d = dist(u, v);
          if (d < (T2 ? 32 : 28) + v.rad) damage(u, v, u.atk * u.ap * G.WHIRL.dmg[u.tier - 1], { knock: T3 || v.heavy || (v.wrad || v.rad) >= 8.9 ? 0 : G.WHIRL.knock }); /* (the big ones stand like a rock in it: user, 30 Dec: "Orc berserker seems to push large enemies around with ability maybe? They slide": eight cuts, and each of them gave an Ogre another push) */
          else if (T3 && d < 70 && !v.stunImm && v.alive) { const a = Math.atan2(u.y - v.y, u.x - v.x); v.vx += Math.cos(a) * 48; v.vy += Math.sin(a) * 31; }
        }
        if ((c.n = (c.n || 0) + 1) % 2) { S.play('swish'); if (T3) FX.ring(u.x, u.y, 60, '#c0a0ff'); }
      }
    } else if (c.id === 'breath') {
      if (u.swing > 0.06) u.swing = Math.max(0.06, u.swing - dt * 4); // (shut again soon after the flame stops)
      const t = u.tgt && u.tgt.alive ? u.tgt : enemiesOf(u)[0]; if (!t) { u.channel = null; return; }
      const k = u.big ? 1 : 0.55, half = T3 ? 0.6 : 0.45, len = (T3 ? 175 : 150) * k;
      // on the wing it flies strafing runs and breathes ahead (breathPass); on the ground it breathes forward at its target
      const P = (u.grounded > 0 ? breathStand : breathPass)(u, t, dt, { len, mouth: 60 * k });
      if (c.t < (T3 ? 3.4 : 2.6) && P.on) { // breathing
        u.swing = 0.2; // jaws open only while the flame pours out (climbing, closing in, flying clear, banking: shut)
        const mx = u.x + u.face * 60 * k, my = u.y - u.alt - 30 * k, back = P.back;
        const ang = P.ang + Math.sin(B.time * 3) * 0.18, ox = mx - Math.cos(ang) * back, oy = u.y - Math.sin(ang) * back;
        const vm = (G.mouthOf && G.mouthOf(u, B, 0, ang)) || { x: mx, y: u.y, z: u.alt + 30 * k }; // (its mouth as it is drawn)
        for (let i = 0; i < (T3 ? 4 : 3); i++) FX.flame(vm.x, vm.y, vm.z, ang + (R() - 0.5) * half * 0.9, len);
        if (c.tick <= 0) {
          c.tick = 0.15;
          for (let s = 0.3; s <= 1; s += 0.23) { const fx = mx + Math.cos(ang) * len * s, fy = u.y + Math.sin(ang) * len * s; T.ignite(fx, fy, (10 * k + s * 8) * (T3 ? 1.3 : 1), T3 ? 1 : 0.8); if (T3 && R() < 0.3) T.scorch(fx, fy, 6); }
          const fk = G.breathFocus ? G.breathFocus(u, u.tier) : 1; // the foe it is after takes the heart of the flame (DRAGON-BREATH, balance.js)
          for (const v of enemiesOf(u)) { const a = Math.atan2(v.y - oy, v.x - ox), d = Math.hypot(v.x - ox, v.y - oy);
            if (d < len + back + v.rad && Math.abs(((a - ang + 9.42) % 6.283) - 3.14) < half + Math.atan2(v.rad, Math.max(4, d))) { damage(u, v, u.atk * u.ap * 0.22 * (T2 ? 1.35 : 1) * (T3 ? 0.55 : T2 ? 0.25 : 0.12) * (v === t ? fk : 1), { fire: true, pierce: true }); if (v.alive) applyStatus(v, 'burn', T3 ? 2.6 : T2 ? 1.2 : 0.55, 0, u); } } // (strafing breath factors: DRAGON-FLIGHT, then BALANCE-LEAD v0.9.17 trimmed T1/T2 back to their old damage per breath)
        }
      }
    }
    if (c.t <= 0) u.channel = null;
  }

  // ---------- AI ----------
  // hybrid fighters (the Solar) shoot while enemies are far and draw the blade once one gets close; rngd() is "fights
  // from range right now", so every ranged-only rule (kiting, shot frames, no blocking...) follows the current mode
  const rngd = (u) => !!u.def.ranged && !u.meleeMode;
  // Melee reach follows the drawing: a blow lands as far out as the arm, weapon, neck or tail of its strike pictures really goes
  // (their foremost point, measured once per sprite, dug into the foe a little), never less than the unit's own range. Up or down
  // the field a body is seen foreshortened, so there it reaches less far (reachTick, each step)
  const TIPS = new WeakMap(), tipOf = (S) => { let v = TIPS.get(S); if (v != null) return v; v = 0; const sc = S.walk && S.walk[0] && S.walk[0]._src, t0 = sc && G.TIP0 && G.TIP0[sc.key]; if (t0) { v = t0[sc.tier - 1]; TIPS.set(S, v); return v; } /* (as it was before its blow was painted afresh: js/reach.js) */ const bx = S.walk && S.walk[0] && S.walk[0].box; /* (box [back, front, height, its head's front, how far it strikes]: its painter says so) */ if (bx && bx[4] != null) v = bx[4]; else
    for (const f of S.atk || []) if (f && (f.simTip || f.reach)) v = Math.max(v, f.simTip || f.reach[0]); /* (a painter's own number, so that a new coat changes no fight) */ else if (f && f.c) { const w = f.c.width, h = f.c.height, d = new Uint32Array(f.c.getContext('2d').getImageData(0, 0, w, h).data.buffer); for (let x = w - 1; x > f.ax; x--) { let n = 0; for (let y = 0; y < h && n < 2; y++) if ((d[y * w + x] >>> 24) > 140) n++; if (n > 1) { v = Math.max(v, x + 1 - f.ax); break; } } }
    TIPS.set(S, v); return v; };
  function setReach(u, base = u.range) { const t = rngd(u) || !u.spr ? 0 : tipOf(u.spr); u.rangeB = base; u.reachX = Math.max(0, t - Math.max(2, Math.min(7, t * 0.1)) - base - u.rad); u.range = base + u.reachX; }
  // And a long body is met where it begins: a foe in front of a crocodile strikes its jaws, not its middle. (how far ahead of its feet the head of the standing picture is)
  const FRONT = new WeakMap(), frontOf = (S) => { let v = FRONT.get(S); if (v == null) { const f = S.walk && S.walk[0], a = f && f.face; v = f && f.simFront != null ? f.simFront : f && f.front != null ? f.front : f && f.reach ? f.reach[1] : f && f.box && f.box[3] != null ? f.box[3] : a ? Math.max(0, (a.x - f.ax + (a.r || 4) * 0.7) * 0.92) : 0; FRONT.set(S, v); } return v; };
  function reachTick(u) { if (u.reachX == null) setReach(u); if (rngd(u)) return; const t = u.tgt; if (!t || !t.spr) { u.range = u.rangeB + u.reachX; return; }
    const dx = t.x - u.x, d = Math.hypot(dx, t.y - u.y), c = d > 1 ? Math.abs(dx) / d : 1; u.range = u.rangeB + u.reachX * (0.4 + 0.6 * c) + (t.face * dx < 0 && !t.aloft ? Math.max(0, frontOf(t.spr) - t.rad) * c : 0); u._free = u.range; u.range = capRange(u, t, u.range); if (u._slanT !== t) { u._slanT = t; u._slanW = 0; } u._slant = LACK; }
  // …and it does: round the big one, toward its own side of it, where its arms are long enough (for a second and a half at most, if the crowd leaves no way there; then it strikes from where it is)
  const slanted = (u) => u._slant > 3 && (u._slanW || 0) < 1.5 && !u.pin && !u.def.holeFight && !(u._plant > B.time) && !(u.alt > 6);
  function roundTo(u, t, dt) { u._slanW = (u._slanW || 0) + dt; const dx = u.x - t.x, dy = u.y - t.y, r = Math.hypot(dx, dy) || 1, s = Math.abs(dx) > 2 ? Math.sign(dx) : u.team ? 1 : -1, an = Math.atan2(dy, Math.abs(dx)), a2 = an - Math.sign(an) * 0.45; moveTo(u, t.x + s * Math.cos(a2) * r, t.y + Math.sin(a2) * r, 1, dt); }
  // no farther than the pictures let it: a golem has to walk up to a hydra till its fist is in the necks (r: the range it would have; c: how much of the way to t goes along the field)
  let LACK = 0; function capRange(u, t, r) { LACK = 0; const at = strikeAng(u, t, t.face * (t.x - u.x) > 0); if (!at) return r; const g = girth(u, t), R2 = u.rad + t.rad, now = r + R2 + g; if (now <= at) return r; const lo = R2 * 0.85 + g * 0.9 + 3; if (at < lo - 3) LACK = lo - at; return Math.min(r, Math.max(1, Math.max(at, lo) - R2 - g)); } // (LACK: so much air is left even as near as the two bodies let it: it has to come round to the side, roundTo)
  function hybridMode(u) {
    const h = u.def.hybrid, wise = h.weigh != null ? h.weigh : HY.all && !u.def.rooted; if (u.rangeR == null) u.rangeR = u.range;
    let nd = 1e9, nv = null;
    for (const v of B.units) if (v.alive && !v.gone && v.team !== u.team && !(v.invis > 0) && !v.swallowed && !(h.ground && !reachUp(u, v))) { const dd = dist(u, v) - u.rad - v.rad; if (dd < nd) { nd = dd; nv = v; } } // (h.ground: only foes it can bite count: flyers overhead stay targets for its shots)
    const enter = (v, why) => { u.meleeMode = true; u._hyWhy = why; setReach(u, h.range * G.SCALE); u.tgt = v; u.retarget = why === 'near' ? 0.6 : 0.9; u._flee = false; u._ruT = 0; HY.enter[why]++; };
    const leave = () => { u.meleeMode = false; u._hyWhy = null; u.range = u.rangeB = u.rangeR; u.reachX = 0; u.retarget = 0; };
    if (B.time >= (u._hyNext || 0)) { u._hyNext = B.time + 0.4; u._hyPick = wise ? hyWeigh(u, h) : hyChoice(u, h); } // (re-weighed a couple of times a second)
    const pick = u._hyPick;
    if (!u.meleeMode && nv && nd < (h.on || 34)) enter(nv, 'near'); // one is right on top of it: blade out
    else if (!u.meleeMode && pick && pick.melee) enter(pick.t, 'choice'); // worth walking in for: its blade hits far harder than its shots
    else if (u.meleeMode && u._hyWhy === 'near' && (!nv || nd > (h.off || 64))) { if (pick && pick.melee) u._hyWhy = 'choice'; else leave(); }
    else if (u.meleeMode && u._hyWhy === 'choice' && !(pick && pick.melee) && !(nv && nd < (h.on || 34))) leave();
    if (wise && u.meleeMode && pick && pick.melee && pick.t !== u.tgt && pick.t.alive && !u.pend && u._hyTo !== pick) { u._hyTo = pick; u.tgt = pick.t; u.retarget = 0.9; } // (on to where the blade does the most)
    if (u.meleeMode) HY.tMelee += 1; else HY.tRanged += 1;
  }
  // a hybrid weighs its two ways of fighting the foe it's after: the damage its shots would do from here over the rest of
  // that duel, against its (much harder) melee blows once it has walked in. Walking in costs time (more against a shooter
  // that backs away), a shield soaks shots but not a blade, and a melee brute that outclasses it up close isn't worth
  // closing with. Hysteresis (enter at +12%, leave below -10%) keeps it from dithering.
  const HY = G.HYBRID_AI = G.HYBRID_AI || { on: true, all: true, /* (all: every one of them weighs it as carefully as the Solar: user, 29 Dec "Hybrid units in general should always choose the type of attack that benefits them"; whoever is rooted can't walk in; weigh: false: the Spider Queen and the Horned Devil, who do better by looking only at the foe they are after, as before) */ enterK: 1.12, stayK: 0.9, horizon: [2.5, 8], enter: { near: 0, choice: 0 }, tMelee: 0, tRanged: 0 };
  function hyChoice(u, h) {
    if (!HY.on) return null;
    const t = u.tgt && u.tgt.alive && !u.tgt.gone ? u.tgt : null; if (!t || t.team === u.team) return null;
    if (flying(t) && !flying(u) && (h.ground || !reachUp(u, t))) return { t, melee: false }; // can't get a blade on it
    const spd = Math.max(1, u.speed * buff(u, 'spd')), reachM = h.range * G.SCALE + u.rad + t.rad, d = dist(u, t);
    let walkT = Math.max(0, d - reachM) / spd; if (rngd(t) && !t.def.hybrid) walkT *= 1.4; // a shooter backs away as it comes
    const shotHit = 0.9 * (t.blocker && !t.fighting ? 1 - (G.SHIELD_BLOCK || 0.75) * 0.7 : 1), aspd = Math.max(0.2, u.aspd);
    const dpsR = (u.atk * (h.shot || 1) * shotHit) / aspd, dpsM = (u.atk * (h.melee || 1)) / aspd;
    const H = Math.max(HY.horizon[0], Math.min(HY.horizon[1], t.hp / Math.max(1, dpsR)));
    let mS = dpsM * Math.max(0, H - walkT) * (h.keen || 1); /* (keen: he would rather have it out with the blade: the Pallbearer) */ const rS = dpsR * H;
    if (!rngd(t)) { const theirs = (t.atk * (t.def.hybrid ? t.def.hybrid.melee || 1 : 1)) / Math.max(0.2, t.aspd); if (t.hp * theirs > 1.6 * u.hp * dpsM) mS *= 0.7; } // a brute that would win the slugging match: keep shooting (and back away)
    let crowd = 0; for (const v of B.units) if (v !== t && v.alive && !v.gone && v.team === t.team && !rngd(v) && !flying(v) && dist(v, t) < 40) crowd++; mS *= Math.pow(0.85, Math.min(4, crowd)); // walking into a pack
    const k = u.meleeMode && u._hyWhy === 'choice' ? HY.stayK : HY.enterK;
    return { t, melee: mS > rS * k, mS, rS };
  }
  // h.weigh (the Solar; user, 26 Dec: "Solar should fight up close if it has to / would benefit (for aoe or dps)"): it looks at every foe it could go for, and at who stands about him: what would the blade do a second there, with
  // all it goes through (def.sweepAs) and the wrath it swings round itself, against its shots from here? Blows are counted for no more than their victims have left. It costs the way there, and what waits there: the foes that could strike it
  // are set against its health. One that is on top of it anyway (hybridMode 'near') is met with the blade, whatever this says
  const WEIGH = G.HYBRID_WEIGH = { time: 6, wrath: 5, gain: 1.15, stay: 0.85, keep: 1.15 }; // (time: how far ahead it thinks, s; wrath: a cast to so many blows; gain: how much better the blade must be to go in, stay: to stay; keep: the one it is at counts for more)
  function hyWeigh(u, h) {
    const es = []; for (const v of B.units) if (v.alive && !v.gone && v.team !== u.team && !(v.invis > 0) && !v.swallowed) es.push(v); if (!es.length || u.charm) return null;
    const W = WEIGH, own = h.weigh === true, /* (the Solar: what his Wrath and his ray do is counted as well) */ SA = u.def.sweepAs, arm = (v) => 1 - G.armorPct(armNow(v)) / 100, aspd = Math.max(0.2, u.aspd), atk = u.atk * buff(u, 'atk'), ap = u.atk * (u.ap || 1), t0 = u.tgt && u.tgt.alive && u.tgt.team !== u.team ? u.tgt : es[0], got = (v, d) => { const e = d * arm(v); return Math.min(v.hp, e) + (e >= v.hp ? v.maxhp * 0.12 : 0); };
    let big = es[0]; for (const v of es) if (v.maxhp > big.maxhp) big = v; const slay = (v) => { const e = 3.5 * ap; return e >= v.hp || v.hp - e < v.maxhp * 0.3 ? v.hp : e; };
    const rS = got(t0, atk * (h.shot || 1) * 0.92) * (t0.blocker && !t0.fighting ? 1 - (G.SHIELD_BLOCK || 0.75) * 0.7 : 1) / aspd + (own ? slay(big) / (W.wrath * aspd) : 0); // (from here: blast upon blast, and now and then the ray at the greatest)
    const spd = Math.max(1, u.speed * buff(u, 'spd')) * (flying(u) ? 1.5 : 1), out = h.range * G.SCALE + u.rad + Math.max(0, u.reachX || 0); let best = null, bs = 0;
    for (const t of es) { if (flying(t) && (h.ground || !flying(u)) && !reachUp(u, t)) continue; const dx = t.x - u.x, dy = t.y - u.y, d = Math.hypot(dx, dy) || 1, reach = out + t.rad, k = Math.max(0, d - reach * 0.8) / d, px = u.x + dx * k, py = u.y + dy * k, f = Math.sign(dx) || 1;
      let all = 0, n = 0, wr = 0, harm = 0; for (const v of es) { const q = Math.hypot(v.x - px, v.y - py); if (!flying(v) && q <= out + v.rad + 3 && (v.x - px) * f > -u.rad * 0.35) { n++; if (SA) all += got(v, atk * (h.melee || 1) * SA.dmg); } if (q < 50 + v.rad + u.rad) wr += got(v, 2.2 * ap); if (rngd(v) ? !flying(v) && q < 40 : q < 60 + v.rad) harm += v.atk / Math.max(0.3, v.aspd); }
      const one = got(t, atk * (h.melee || 1)) / aspd, cut = SA && n >= SA.min ? all / (SA.slow * aspd) : 0, way = d * k / spd * (rngd(t) && !t.def.hybrid ? 1.25 : 1); harm *= 1 - G.armorPct(u.armor) / 100;
      const last = u.hp / Math.max(1, harm), safe = last < 3 ? 0.5 : last < 6 ? 0.75 : 1; const s = (Math.max(one, cut) * (own ? 1 : h.keen || 1) + (own ? wr / (W.wrath * aspd) : 0)) * Math.max(0, 1 - way / W.time) * safe * (u.meleeMode && t === u.tgt ? W.keep : 1); if (s > bs) { bs = s; best = t; } }
    return best ? { t: best, melee: bs > rS * (u.meleeMode ? W.stay : W.gain), mS: bs, rS } : { t: t0, melee: false }; }
  // Assassins (class 'assassin', js/data.js) open every fight the same way: they slip round the enemy line to its back
  // rank and their first blow from behind is a BACKSTAB (×3, ×4 with 3 assassins). A rogue does it unseen (invis); any
  // other assassin stalks in the open for up to 8s (u.stalk). Either way it circles round to its mark's back before it
  // strikes (sneaking), unless the mark stands with its back to the field's edge.
  function stalking(u) { return u.def.rogue ? u.invis > 0 : u.stalk > 0; }
  function behindOf(u, t) { return t.team ? u.x >= t.x - 2 : u.x <= t.x + 2; } // on the far side of the mark from its own lines
  // room to get round behind the mark (not when it stands with its back to the field's edge: then a blow from the side counts)
  function sneakRoom(u, t) { const bx = t.x + (u.team ? -1 : 1) * (t.rad + u.rad + 6); return bx > X0 + 2 && bx < maxX(u, t.y) - 2; }
  // a stalking assassin that hasn't got round its mark yet: it circles to the mark's back before it strikes
  function sneaking(u, t) { return (stalking(u) || (u._slip === t && !!t && t.tgt !== u)) && !rngd(u) && !behindOf(u, t) && sneakRoom(u, t); }
  function pickTarget(u) {
    const es = enemiesOf(u).filter((v) => v.invis <= 0);
    if (!es.length) return null;
    if (stalking(u)) { // assassinate the backline
      return es.sort((a, b) => ((b.def.ranged ? 200 : 0) + (u.team ? -b.x : b.x)) - ((a.def.ranged ? 200 : 0) + (u.team ? -a.x : a.x)))[0];
    }
    const melee = !rngd(u) && u.alt < 6;
    let best = null, bd = 1e9;
    const hot = melee && wary(u); if (hot) heatMap();
    for (const v of es) { let d = dist(u, v); if (melee && flying(v)) d = d * 1.8 + 60; if (v.meek) d += 70; /* (meek: no danger to anybody, as long as the one he serves stands: js/units/crownbeast.js) */ if (hot && d > 40) { d += Math.min(90, heatAlong(u.x, u.y, v.x, v.y) * 0.4); if (v === u.tgt) d *= 0.75; } /* (a foe behind a fire is farther off than it looks; and on its way round one it stays with the foe it set out for) */ if (d < bd) { bd = d; best = v; } }
    return weakest(u, es, best);
  }
  // Whoever strikes one foe at a time goes for the weakest of the bunch it has before it, not for the nearest: so its side thins them out one after another instead of scratching them all. Both sides do it (user, 30 Dec: "Ensure that unit's choose to target the lower health unit if they are doing a
  // single-target attack in a group of enemies, in order to thin numbers more efficiently. If they spread their damage it is less effective" / "For both the player and enemy units this should be true").
  // The bunch: those round the foe it would have gone for anyway (group px about it) whom it can strike from where it stands, or at the end of the same walk (walk px more at most): nobody runs past a front line for somebody weak behind it. Weakest: the least health left, counted through its armor.
  // One whom its friends' next blows will bring down anyway is left to them (spare). Those whose every blow takes in several (def.multi, js/battle.js MULTI) aim as they always did
  const FOCUS = (G.FOCUS = Object.assign({ on: true, group: 400, walk: 0, keep: 0.88, spare: 1 }, G.FOCUS)); // (keep: the one it is at already counts for so much less, so it doesn't waver between two; side: for tests, only this team)
  const MULTI = new Set(['hydra', 'horned_devil', 'pit_fiend', 'black_orc', 'dragon_turtle', 'omvara', 'omvara_unbound', 'spider_queen', 'goblin_mech']); G.multiHit = (u) => !!(u.def.sweepAs || u.def.multi || u.quake || u.shotPierce) || MULTI.has(u.def.id) && !(u.def.hybrid && (u.def.id === 'spider_queen' || u.def.id === 'horned_devil' || u.def.id === 'pit_fiend') && u.meleeMode); // (the bites and blades of those three hit one alone)
  const lifeOf = (v) => v.hp / Math.max(0.1, 1 - G.armorPct(armNow(v)) / 100);
  function weakest(u, es, b) {
    if (!FOCUS.on || !b || es.length < 2 || (FOCUS.side != null && FOCUS.side !== u.team) || G.multiHit(u)) return b;
    const far = rngd(u), at = (v) => reachDist(u, v) - v.rad, own = u.range + u.rad, db = at(b), lim = db <= own ? own : db + FOCUS.walk; if (far && db > own) return b; // (a shooter with nobody in range yet walks to the nearest)
    const L = []; for (const v of es) if (v === b || (!v.meek && at(v) <= lim && dist(v, b) <= FOCUS.group + v.rad + b.rad && (far || !flying(v) || u.alt >= 6 || reachUp(u, v)) && !v.held)) L.push(v); if (L.length < 2) return b;
    const due = FOCUS.spare ? new Map() : null; if (due) for (const a of B.units) if (a !== u && a.alive && a.team === u.team && a.tgt && a.tgt.team !== u.team && !(a.stun > 0) && L.includes(a.tgt) && reachDist(a, a.tgt) - a.tgt.rad <= a.range + a.rad) due.set(a.tgt, (due.get(a.tgt) || 0) + a.atk);
    let w = b, ws = 1e18; for (const v of L) { const l = lifeOf(v), gone = due && v !== u.tgt && l > 0 && (due.get(v) || 0) >= l * FOCUS.spare; const q = l * (v === u.tgt ? FOCUS.keep : 1) + at(v) * 0.02 + (gone ? 1e6 : 0); if (q < ws) { ws = q; w = v; } }
    return w; }
  // melee closing in, with hysteresis: a target that keeps backing off (a kiting archer) would otherwise make the chaser
  // stop the moment it reaches the edge of its reach and set off again a frame later, every frame, its legs flickering
  // between a stride and the standing pose. Once it sets off it keeps walking until it is well inside reach while the
  // target retreats (just to the edge when it doesn't), and it only sets off again once the gap has really opened.
  // How long a blow takes: a quarter of a second, or as long as its def says: blow (melee) / shotBlow (from afar): [seconds till it lands or leaves the hand, seconds of following through, 1: quicker the faster it strikes].
  // How often it strikes, and so what it does a second, is the same either way
  const blowOf = (u, shot, aspd) => { const b = shot ? u.def.shotBlow : u.def.blow; if (!b) return null; const k = b[2] ? Math.max(0.42, Math.min(1, aspd * 0.72 / (b[0] + b[1]))) : 1; return [b[0] * k, b[1] * k]; };
  function chasing(u, t, d, reach) {
    if (u._chT !== t) { u._chT = t; u._chase = d > reach * 0.95; }
    const away = ((t.mvx || 0) * (t.x - u.x) + (t.mvy || 0) * (t.y - u.y)) / (d || 1); // how fast the target is pulling away
    if (u._chase) { const stop = away > 3 ? Math.max(reach * 0.78, (u.rad + t.rad) * 0.85 + 2) : reach * 0.95; if (d <= Math.min(stop, reach * 0.95)) u._chase = false; }
    else if (d > reach * (u.def.press && away > 3 ? u.def.press : 1)) u._chase = true; // (press: one with a long arm stays on the heels of whoever gives ground, instead of waiting till it is out of his reach) (it settles at 95 % of its reach and goes after it again only past the whole of it, or it would shuffle on the spot)
    return u._chase;
  }
  // ---------- a way out ----------
  // Whoever gives ground looks over his shoulder. Sixteen headings, each with a bend in it or none, are walked through in his mind, a step at a time, with the foes who are after him coming along as they really would (straight at him, at their own pace):
  // how long their blades would reach him on that way, how near they come, and how open the ground is where it ends: a corner is the worst of it, sliding along an edge a poor way to run, a wall and flames the end of the road.
  // The best goes into WAY: a: the heading, hurt: how much of the way he is within somebody's reach (0..1), gap: how near the nearest foe is that has nobody else to see to.
  // (user, 31 Dec: "If a unit is retreating and they would soon be cornered, they will start running to the most open path instead of sticking themselves in the corner and panicking")
  // step, legs: how far he looks, px and steps before and after the bend; brunt: with more of the way than this under their blades it is no clean way; bend, room, near: with so little room behind him he gives ground toward the open and no longer straight
  // back, with this little he runs, if the foe is this much nearer than he lets one come; most, rest: a run, and till he can run again, s; dash, wind: the same where there is no clean way (past one or two at his throat, if they are no faster than fast x his
  // own pace; else he stands and fights); air, midX, midY: he can breathe again: the foe so far off, or himself so far from the edges; run: his pace (1: all he has); pause: till his first shot afterwards; again: how often he looks; better: how much better another
  // way must be; turn: how fast he bears round, rad/s. (1302 duels of shooters with melee units: they stood at an edge with a foe at hand 0.48 s a fight and now do 0.06 s, and win 36.5 % of them, 35.6 % before)
  G.WAYOUT = Object.assign({ off: false, step: 12, legs: [4, 6], brunt: 0.5, room: 36, bend: 70, fast: 1.12, near: 28, air: 44, midX: 110, midY: 60, run: 1, most: 2.6, rest: 1.6, dash: 1.4, wind: 4, pause: 0.15, again: 0.25, better: 0.1, turn: 9 }, G.WAYOUT);
  const WAY = { a: 0, hurt: 0, gap: 0, on: 0, fast: 0 }, WO = { y0: 0, m: 0, base: false, hot: false, n: 0, x: 0, y: 0, hurt: 0, slid: 0, near: 0 }, wo = (n) => new Float64Array(n), WX = wo(12), WY = wo(12), WR = wo(12), WV = wo(12), WB = wo(12), WPX = wo(12), WPY = wo(12), WQX = wo(12), WQY = wo(12), BEND = [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1];
  function leg(a, k) { const S = G.WAYOUT.step, c = Math.cos(a) * S, s = Math.sin(a) * S, W = WO; // k steps along a, and the foes after him
    while (k--) { const ny = Math.max(W.y0, Math.min(Y1, W.y + s)), x1 = W.base ? Math.min(X1, T.baseAt(ny) - W.m) : X1, nx = Math.max(X0, Math.min(x1, W.x + c)); if (!W.hot || hotAt(nx, ny) < 1) { W.slid += S - Math.hypot(nx - W.x, ny - W.y); W.x = nx; W.y = ny; } else W.slid += S;
      let near = 1e9, deep = 0; for (let j = 0; j < W.n; j++) { const dx = W.x - WPX[j], dy = W.y - WPY[j], r = WR[j]; let d = Math.sqrt(dx * dx + dy * dy); const g = Math.min(WV[j], d - r * 0.75); if (g > 0) { WPX[j] += dx / d * g; WPY[j] += dy / d * g; d -= g; } if (d - r < near) { near = d - r; deep = -near / r; } if (d < WB[j]) W.hurt += S * 2; }
      if (near < 0) W.hurt += S * Math.min(1, 0.6 + deep); if (near < W.near) W.near = near; } }
  function wayOut(u, mul, old, purse) { // (old: the heading he is running already, or null; purse: money folk keep to their own side as well, behind friends and out of the bowmen's sight) -> true: there is one
    const W = G.WAYOUT, O = WO, S = W.step, [n1, n2] = W.legs, L = S * (n1 + n2), bd = T.baseAt ? bodyOf(u) : null, sp = Math.max(4, u.speed * mul * buff(u, 'spd') * slowed(u)); O.y0 = yTopOf(u); O.base = !!bd; O.m = bd ? 3 + Math.max(4, Math.min(46, bd[0], bd[1])) : 0; O.hot = wary(u); O.n = 0; let best = -1e9; WAY.gap = 1e9; WAY.on = WAY.fast = 0;
    for (const v of B.units) { if (!v.alive || v.gone || v.team === u.team || rngd(v) || v.invis > 0 || flying(v) || v.swallowed || v.held) continue; const d = dist(u, v), r = v.range + v.rad + u.rad + 2, busy = taken(v, u), vs = busy ? 0 : (v.tgt === u ? 1 : 0.35) * v.speed * buff(v, 'spd') * slowed(v) / sp;
      const g = busy ? 1e9 : d - r + (v.tgt === u ? 0 : 14); if (g < WAY.gap) WAY.gap = g; if (O.n < 12 && d - r < L * (1 + vs)) { WX[O.n] = v.x; WY[O.n] = v.y; WR[O.n] = r; WB[O.n] = (v.rad + u.rad) * 0.85 + girth(u, v) * G.GIRTH.foe + 2; WV[O.n++] = vs * S; } if (v.tgt === u && g < 0) { WAY.on++; if (vs > WAY.fast) WAY.fast = vs; } }
    for (let k = old == null ? 0 : -1; k < 16; k++) { const a = k < 0 ? old : k * Math.PI / 8; O.x = u.x; O.y = u.y; O.hurt = O.slid = 0; O.near = 1e9; for (let j = 0; j < O.n; j++) { WPX[j] = WX[j]; WPY[j] = WY[j]; } if (k >= 0) leg(a, n1); // (k < 0: on as he runs, or bearing off from it now)
      const x9 = O.x, y9 = O.y, h9 = O.hurt, s9 = O.slid, n9 = O.near; for (let j = 0; j < O.n; j++) { WQX[j] = WPX[j]; WQY[j] = WPY[j]; }
      for (let b = 0; b < 7; b++) { if (b) { O.x = x9; O.y = y9; O.hurt = h9; O.slid = s9; O.near = n9; for (let j = 0; j < O.n; j++) { WPX[j] = WQX[j]; WPY[j] = WQY[j]; } } leg(a + BEND[b], k < 0 ? n1 + n2 : n2); const x = O.x, y = O.y, x1 = bd ? Math.min(X1, T.baseAt(y) - O.m) : X1; let air = 80; for (let j = 0; j < O.n; j++) air = Math.min(air, Math.hypot(WPX[j] - x, WPY[j] - y) - WR[j]);
        let q = (-1.6 * O.hurt - 0.5 * O.slid) / L + (purse ? 0.65 : 0.45) * (Math.min(1, Math.min(x - X0, x1 - x) / 90) + Math.min(1, Math.min(y - O.y0, Y1 - y) / 70)) + Math.max(0, air) / 160 + Math.max(0, Math.min(24, O.near)) / 120 - (k < 0 ? 0.5 * (1 - Math.cos(BEND[b])) - (b ? 0 : W.better) : Math.abs(BEND[b]) * 0.04 + (old != null ? 0.5 * (1 - Math.cos(a - old)) : 0));
        if (q + 0.5 <= best) continue; if (purse) { q += (u.team ? 0.08 : -0.08) * (x - u.x) / L; for (const v of B.units) if (v.alive && !v.gone && v !== u) { const g = Math.hypot(v.x - x, v.y - y); if (v.team !== u.team) { if (rngd(v)) q -= 4 / (g + 20); } else if (!v.def.econ && g < 90 && (v.x - x) * (u.team ? -1 : 1) > 0) q += 0.06; } }
        if (q > best) { best = q; WAY.a = k < 0 ? a + BEND[b] : a; WAY.hurt = O.hurt / L; } } }
    return WAY.hurt <= W.brunt; }
  const bear = (a, to, dt) => { const d = Math.atan2(Math.sin(to - a), Math.cos(to - a)), q = G.WAYOUT.turn * dt; return a + (Math.abs(d) <= q ? d : Math.sign(d) * q); };
  // he has turned and runs for it, all he has, his back to the foe and no arrow on the string, till he can breathe again. -> false: that's over
  function runOn(u, far, dt) { const W = G.WAYOUT, ran = u._ruM - (u._ruT -= dt); let on = u._ruT > 0 && (ran < 0.5 || (far < W.air && !(Math.min(u.x - X0, maxX(u) - u.x) > W.midX && Math.min(u.y - yTopOf(u), Y1 - u.y) > W.midY)));
    if (on && B.time >= u._ruN) { u._ruN = B.time + W.again; on = wayOut(u, W.run, u._ruG) || (WAY.on < 3 && WAY.fast < W.fast); if (on) u._ruG = WAY.a; }
    if (!on) { u._ruT = 0; u._ruC = B.time + (u._ruK ? W.rest : W.wind); u._flee = false; u.atkT = Math.max(u.atkT, W.pause); return false; }
    u._ruA = bear(u._ruA, u._ruG, dt); u._flee = true; moveTo(u, u.x + Math.cos(u._ruA) * 24, u.y + Math.sin(u._ruA) * 24, W.run, dt); return true; }
  // Money units are here for the pay, and the dead don't collect. When it looks grim (badly hurt with a foe at hand, or the
  // battle going against their side) or something far stronger comes for them, they stop fighting and run for the safest
  // ground: away from anything that can reach them, behind friends if there are any. A shooter with nobody near keeps
  // shooting. Cornered they fight, and if only money folk are left on their side they make a stand after a while (G.SAVE)
  G.SAVE = G.SAVE || { hurt: 0.45, far: 6, grim: 0.4, near: 74, stand: 6, off: false };
  const might = (v) => Math.max(1, v.hp) * v.atk / Math.max(0.35, v.aspd / (v.aspdMul || 1));
  // A thief (def.econ 'pick') has eyes for more than danger: whoever is afraid of him or not, a foe that is taken up with somebody else is a purse nobody watches. He keeps away from those who could turn on him this moment, as ever, and goes in, from behind,
  // on those who can't: blade to blade with another, holding one, casting, dazed. With nobody like that about and only giants to choose from he waits near his friends until one is (user, 29 Dec: "Ensure goblin pickpocket don't just run around doing nothing,
  // but try to run away to safety when needed like they do now, and instead of running back and forth doing nothing, they go in to attack the units they are afraid of when that unit is distracted")
  const taken = (v, u) => v.stun > 0.4 || !!v.held || (v.tgt !== u && !(v.pend && v.pend.tgt === u) && (!!v.grab || !!v.channel || (v.tgt && v.tgt.alive && !v.tgt.gone && v.tgt.team !== v.team && dist(v, v.tgt) < v.range + v.rad + v.tgt.rad + 9)));
  G.THIEF = Object.assign({ off: false, wait: 3.5, far: 6, big: 2.5 }, G.THIEF); // (far, big: whom he is afraid of: so many times as strong as he, and so many times his health)
  function prowl(u, dt) { // -> true: he waits for his moment
    if ((u._pwT = (u._pwT || 0) - dt) <= 0) { u._pwT = 0.25 + R() * 0.05; const mine = might(u) * G.THIEF.far; let best = null, bs = 1e9, big = null, bd = 1e9, grim = false;
      for (const v of B.units) { if (!v.alive || v.gone || v.swallowed || v.team === u.team || v.invis > 0 || (flying(v) && !reachUp(u, v))) continue; const d = dist(u, v), scary = might(v) > mine && v.maxhp > u.maxhp * G.THIEF.big, k = taken(v, u); if (scary && !k && !rngd(v)) { if (d < bd) { bd = d; big = v; } continue; } const s = d - (k ? 34 : 0) - (v === u.tgt ? 18 : 0); if (s < bs) { bs = s; best = v; grim = scary; } }
      u._pwL = !best && !!big; u._pwF = grim ? best : null; if (best) { u._pwS = 0; if (best !== u.tgt && !u.pend) { u.tgt = best; u._slip = taken(best, u) ? best : null; } u.retarget = Math.max(u.retarget, 0.4); } }
    if (!u._pwL || !u._pals || (u._pwS = (u._pwS || 0) + dt) > G.THIEF.wait) return false; if (u.tgt) faceTo(u, u.tgt.x); return dist(u, u.tgt || u) > 52; }
  function saveSelf(u, dt) {
    const S = G.SAVE; if (S.off || u.charm || u._stand || u.invis > 0) return false; // (unseen, nobody is after them)
    const thief = u.def.econ === 'pick' && !G.THIEF.off;
    if (thief && u._pwF && u._pwF.alive && u._pwF.tgt === u && !(u._sv > 0) && !(u._pwF.stun > 0.2)) { u._sv = 0.6; u._svD = 0; u._svW = 1; u._pwF = null; u._pwT = 0; } // (it has noticed him: he is off that very moment)
    if ((u._svT = (u._svT || 0) - dt) <= 0) { u._svT = 0.2 + R() * 0.05;
      const mine = might(u); let foe = 0, own = 0, pals = 0, brute = false, close = 1e9;
      for (const v of B.units) { if (!v.alive || v.gone || v.swallowed) continue; const m = might(v);
        if (v.team === u.team) { own += m; if (!v.def.econ) pals++; continue; }
        foe += m; if (rngd(v) || v.stun > 0.4 || v.invis > 0 || (thief && taken(v, u))) continue; const g = dist(u, v) - v.rad - u.rad - v.range; if (g < close) close = g;
        if (m > mine * (thief ? G.THIEF.far : S.far) && v.maxhp > u.maxhp * (thief ? G.THIEF.big : 2.5) && g < (v.tgt === u ? S.near : 16)) brute = true; }
      const why = u._svW = brute ? 1 : close < S.near && u.hp < u.maxhp * S.hurt ? 2 : close < S.near * 1.3 && own < foe * S.grim ? 3 : 0;
      u._pals = pals; if (why) { if (!u._svN) { u._svN = 1; label(u, why === 1 ? 'Too big for me!' : why === 2 ? 'Not dying for this!' : 'Not worth it!'); } u._sv = why === 1 ? 0.6 : 0.9; } }
    if (!(u._sv > 0)) { u._svG = u._svA = null; return thief ? prowl(u, dt) : false; } u._sv -= dt; u._slip = null;
    if (!u._pals && (u._svAll = (u._svAll || 0) + dt) > S.stand) { u._stand = true; label(u, 'Fine! Have it your way!'); return false; }
    // the best way to run (wayOut), and it bears round to it
    if ((u._svD = (u._svD || 0) - dt) <= 0 || u._svG == null) { u._svD = 0.22; wayOut(u, 1.08, u._svG, true); u._svG = WAY.a; u._svF = WAY.hurt; u._svQ = WAY.on < 3 && WAY.fast < G.WAYOUT.fast; if (u._svA == null) u._svA = WAY.a; }
    let now = 1e9; for (const v of B.units) if (v.alive && !v.gone && v.team !== u.team && !rngd(v)) now = Math.min(now, dist(u, v) - v.range - v.rad - u.rad);
    if (now < 4 && u._svF > G.WAYOUT.brunt && !(B.time < (u._svB || 0))) { if (u._svQ && B.time > (u._svR || 0)) { u._svB = B.time + 1.6; u._svR = B.time + 4.5; } else return false; } // nowhere to go: it fights, and every now and then, with only one or two at its throat, it makes a dash for it
    if (rngd(u) && now > 58) return false; // (nobody close: it can shoot from here)
    if (now > 120) { const t = u.tgt; if (t) faceTo(u, t.x); return true; } // safe enough: it waits and watches
    u.pend = null; u._svA = bear(u._svA, u._svG, dt); moveTo(u, u.x + Math.cos(u._svA) * 24, u.y + Math.sin(u._svA) * 24, 1.08, dt); return true;
  }
  // ---------- burning ground ----------
  // Whoever walks looks where it goes. With flames or lava between it and its foe it works out the whole way round once, on a coarse map of what burns, and walks it: from corner to corner in straight lines, and it stays
  // with that way until the foe has moved off or the fire has changed. Where the way round is too long (FIRE and LAVA: what a pixel of them is worth in pixels of walking) it goes straight through, without a second thought.
  // (user, 28 Dec: "Ensure units don't get confused when they have to try to avoid a hazard on the ground while also pursuing an enemy": until v0.9.194 it only felt its way along, a few steps ahead: it set out on one side,
  // thought better of it and came back, and ran through in the end out of impatience.) Blade to blade nobody cares, and the fireproof just walk on.
  G.FIREWISE = Object.assign({ off: false, near: 14, resist: 0.65, fire: 5, lava: 10, edge: 0.9, again: 0.9, turn: 11 }, G.FIREWISE);
  const hotAt = (x, y) => (T.fireAt(x, y) || (T.lava && T.isLava(x, y)) ? 1 : T.fireAt(x + 5, y) || T.fireAt(x - 5, y) || T.fireAt(x, y + 4) || T.fireAt(x, y - 4) ? 0.35 : 0); // (1: in the flames, 0.35: they lick at its feet)
  const wary = (u) => !G.FIREWISE.off && T.fireAt && T.burningCount && (T.lava || T.burningCount() > 0) && u.alt < 4 && !(u.z > 1) && !u.channel && !u.def.holeFight && resistOf(u, 'fire') < G.FIREWISE.resist;
  // the map of what burns: a cell of 8 px each, how hot it is (0: not at all), looked at again every 0.15 s
  const HC = 8, HW = Math.ceil(T.W / HC), HH = Math.ceil(T.H / HC), HEAT = new Float32Array(HW * HH), HG = new Float32Array(HW * HH), HF = new Int32Array(HW * HH), HS = new Int32Array(HW * HH); let heatT = -9, routeN = 0, routeAt = -1, planned = 0;
  function heatMap() { if (B.time - heatT < 0.15 && B.time >= heatT) return; heatT = B.time; const W = G.FIREWISE; HEAT.fill(0); let any = false;
    for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) { let q = 0; for (let k = 0; k < 4; k++) { const px = x * HC + 2 + (k & 1) * 4, py = y * HC + 2 + (k >> 1) * 4; if (T.lava && T.isLava(px, py)) q += W.lava; else if (T.fireAt(px, py)) q += W.fire; } if (q) { HEAT[y * HW + x] = q / 4; any = true; } }
    if (any) for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) { const i = y * HW + x; if (HEAT[i]) continue; if ((x && HEAT[i - 1] > 1) || (x < HW - 1 && HEAT[i + 1] > 1) || (y && HEAT[i - HW] > 1) || (y < HH - 1 && HEAT[i + HW] > 1)) HEAT[i] = W.edge; } }
  const heatOf = (x, y) => { const cx = (x / HC) | 0, cy = (y / HC) | 0; return cx < 0 || cy < 0 || cx >= HW || cy >= HH ? 0 : HEAT[cy * HW + cx]; };
  const heatAlong = (x0, y0, x1, y1) => { const l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(l / 5)); let h = 0; for (let k = 1; k <= n; k++) h += heatOf(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n); return h * l / n; };
  const heap = []; // (cells still to look at, the best first: [how far it would be this way, cell])
  const heapPut = (f, c) => { let i = heap.length; heap.push([f, c]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; const q = heap[p]; heap[p] = heap[i]; heap[i] = q; i = p; } };
  const heapTake = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; const q = heap[i]; heap[i] = heap[c]; heap[c] = q; i = c; } } return top; };
  // the best way for u to a place within r of (gx, gy): its corners, the last one the end. (hx, hy): the way it is walking now: turning back costs a little, so it doesn't for nothing
  function findWay(u, gx, gy, r, hx, hy) {
    const x1 = maxX(u), y0 = yTopOf(u), cx0 = Math.ceil((X0 - 4) / HC), cx1 = Math.min(HW - 1, Math.floor(x1 / HC)), cy0 = Math.max(0, Math.floor(y0 / HC)), cy1 = Math.min(HH - 1, Math.floor(Y1 / HC)), cl = (v, a, b) => Math.max(a, Math.min(b, v));
    const s = cl((u.y / HC) | 0, cy0, cy1) * HW + cl((u.x / HC) | 0, Math.max(0, cx0), cx1), run = ++routeN, h = (c) => Math.max(0, Math.hypot((c % HW) * HC + 4 - gx, ((c / HW) | 0) * HC + 4 - gy) - r); heap.length = 0; HG[s] = 0; HF[s] = -1; HS[s] = run; heapPut(h(s), s); let end = -1, seen = 0;
    while (heap.length) { const [f, c] = heapTake(), hc = h(c); if (f > HG[c] + hc + 0.01) continue; if (hc <= 0.01 || (r < HC && hc < HC * 0.75)) { end = c; break; } if (++seen > 2600) break; const x = c % HW, y = (c / HW) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < cx0 || nx > cx1 || ny < cy0 || ny > cy1) continue; const n = ny * HW + nx, l = dx && dy ? HC * 1.414 : HC; let g = HG[c] + l * (1 + (HEAT[c] + HEAT[n]) / 2); if (c === s && (hx || hy)) g += G.FIREWISE.turn * (1 - (dx * hx + dy * hy) / (dx && dy ? 1.414 : 1)); if (HS[n] !== run || g < HG[n] - 0.01) { HS[n] = run; HG[n] = g; HF[n] = c; heapPut(g + h(n), n); } } }
    if (end < 0) return null; const P = []; for (let c = end; c !== s && c >= 0; c = HF[c]) P.push([(c % HW) * HC + 4, ((c / HW) | 0) * HC + 4]); P.reverse(); return P; }
  const BENDS = [0.35, 0.75, 1.15, 1.55];
  // the heading to take instead of (ux, uy) toward a place d away: null: straight on, 0: stay here, else [x, y]
  function aroundFire(u, ux, uy, d) {
    const W = G.FIREWISE, F = u._fz || (u._fz = { n: 0, dir: null, way: null, at: -9, gx: 0, gy: 0, ha: -9, hx: 0, hy: 0, side: 0, st: -9 }), t = u.tgt; if (B.time < F.n) return F.dir; F.n = B.time + 0.1; heatMap();
    const px = u.x + ux * d, py = u.y + uy * d, foe = t && t.alive && t.team !== u.team, reach = foe ? u.range + u.rad + t.rad : 0, after = foe && Math.hypot(px - t.x, py - t.y) < 16, gap = foe && !rngd(u) ? reachDist(u, t) - reach : 1e9;
    if (gap < W.near) { F.way = null; return (F.dir = null); } // (as good as at blows)
    if (!after && d < 34) { // a few steps only (giving ground, weaving): it looks a little ahead, bends, and rather stays than step into the fire
      F.way = null; const L = Math.max(16, Math.min(34, u.speed * 0.6)), x1 = maxX(u), y0 = yTopOf(u), cost = (a) => { const ca = Math.cos(a), sa = Math.sin(a), hx = ux * ca - uy * sa, hy = ux * sa + uy * ca; let c = 0; for (let q = 4; q <= L; q += 4) { const x = u.x + hx * q, y = u.y + hy * q; if (x < X0 || x > x1 || y < y0 || y > Y1) { c += 0.5; continue; } c += hotAt(x, y) * (1.25 - 0.6 * q / L); } return c; };
      const c0 = cost(0); if (c0 < 0.5) return (F.dir = null); let best = c0, off = 0; const keep = B.time - F.st < 1.2 ? F.side : 0; for (const b of BENDS) for (const sd of [1, -1]) { const c = cost(b * sd) + b * 0.35 + (keep && sd !== keep ? 0.6 : 0); if (c < best - 0.05) { best = c; off = b * sd; } }
      if (!off || best > 1.6) return (F.dir = hotAt(u.x, u.y) >= 1 ? null : 0); F.side = Math.sign(off); F.st = B.time; const ca = Math.cos(off), sa = Math.sin(off); return (F.dir = [ux * ca - uy * sa, ux * sa + uy * ca]); }
    const r = after ? Math.max(6, reach * (rngd(u) ? 0.86 : 0.9)) : 5, to = Math.max(0, d - r), ex = u.x + ux * to, ey = u.y + uy * to; if (to < 2 || heatAlong(u.x, u.y, ex, ey) < 6) { F.way = null; return (F.dir = null); } // (nothing in the way)
    let P = F.way; const moved = Math.hypot(px - F.gx, py - F.gy); if (routeAt !== B.time) { routeAt = B.time; planned = 0; }
    const leg = P && P.length ? heatAlong(u.x, u.y, P[0][0], P[0][1]) : 0;
    if (!P || !P.length || moved > 26 || (B.time - F.at > W.again && moved > 6) || leg > (F.heat || 0) + 14) { if (planned < 3) { planned++; const live = B.time - F.ha < 0.6; P = findWay(u, px, py, r, live ? F.hx : 0, live ? F.hy : 0); F.way = P; F.at = B.time; F.gx = px; F.gy = py; F.heat = 0; } else if (!P || !P.length) return (F.dir = null); }
    if (!P || !P.length) return (F.dir = null);
    // the farthest corner it can walk to in a straight line without its getting any hotter than the way itself
    let k = 0, base = heatAlong(u.x, u.y, P[0][0], P[0][1]), sum = base; for (let i = 1; i < P.length; i++) { sum += heatAlong(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1]); if (i < 40 && heatAlong(u.x, u.y, P[i][0], P[i][1]) <= sum + 3) { k = i; base = sum; } } if (k) P.splice(0, k); F.heat = base;
    let dx = P[0][0] - u.x, dy = P[0][1] - u.y, l = Math.hypot(dx, dy); if (l < 5 && P.length > 1) { P.shift(); dx = P[0][0] - u.x; dy = P[0][1] - u.y; l = Math.hypot(dx, dy); } if (l < 1.5) { F.way = null; return (F.dir = null); }
    F.hx = dx / l; F.hy = dy / l; F.ha = B.time; return (F.dir = [F.hx, F.hy]);
  }
  // standing in the flames with nobody at its throat: a few steps to the nearest ground that doesn't burn (a shooter keeps shooting as it goes)
  function leaveFire(u, t, reach, dt) {
    if (!wary(u) || u.pin) return false; let o = u._fo;
    if (!T.fireAt(u.x, u.y) && !(T.lava && T.isLava(u.x, u.y)) && !(o && B.time < o.t)) return false;
    if (!o || B.time >= o.t) { o = null; const x1 = maxX(u), y0 = yTopOf(u), a0 = t ? Math.atan2(u.y - t.y, u.x - t.x) : 0;
      for (const q of [9, 15, 22, 30, 40]) { let best = 1e9; for (let k = 0; k < 12; k++) { const a = a0 + (k >> 1) * (k & 1 ? -1 : 1) * Math.PI / 6 + (k === 11 ? Math.PI : 0), x = u.x + Math.cos(a) * q, y = u.y + Math.sin(a) * q; if (x < X0 || x > x1 || y < y0 || y > Y1 || hotAt(x, y)) continue; const far = t ? Math.max(0, Math.hypot(t.x - x, t.y - y) - reach * 0.95) : 0, sc = far * 0.6 + k * 0.05; if (sc < best) { best = sc; o = [x, y]; } } if (o) break; }
      if (!o) { u._fo = null; return false; } o = u._fo = { x: o[0], y: o[1], t: B.time + 0.6 }; }
    if (Math.hypot(o.x - u.x, o.y - u.y) < 2.5) { u._fo = null; return false; }
    moveTo(u, o.x, o.y, rngd(u) ? 0.8 : 1, dt, true); if (t) faceTo(u, t.x); return true;
  }
  function moveTo(u, px, py, mul, dt, blind) {
    if (u.pin) { faceTo(u, px); return; } // (rooted where it stands)
    let dx = px - u.x, dy = py - u.y; const d = Math.hypot(dx, dy), dx0 = dx;
    if (d < 1) return;
    if (!blind && d > 3 && wary(u)) { const w = aroundFire(u, dx / d, dy / d, d); if (w === 0) { faceTo(u, px); return; } if (w) { dx = w[0] * d; dy = w[1] * d; } }
    const s = u.speed * mul * buff(u, 'spd') * slowed(u) * (T.isWater(u.x, u.y) && u.alt < 4 ? 0.6 : 1) * (u.alt > 6 && u.spr.fly && G.flapSurge ? G.flapSurge(u) : 1) * (u.tk && u.aloft ? 1.7 : 1) * Math.max(u._rush > B.time ? 1.5 : 1, u._home > B.time && u.alt > 6 ? 1 + 0.9 * clamp1((d - 60) / 50, 0, 1) : 1) * dt; // (_rush: its ability ready and its mark out of reach, function charged; a take-off is a leap forward as well as up); flyers surge with each downstroke
    u.x += (dx / d) * Math.min(s, d); u.y += (dy / d) * Math.min(s, d); u.moving = true;
    if (Math.abs(dx0) > 2) u.face = Math.sign(dx0);
  }

  // Ranged units hold near the edge of their range and back away from melee that is closing in (still shooting as they go).
  // Hysteresis bands keep it calm; a unit that is cornered or has run for a while stands and fights for a moment.
  const eyesOn = (u) => { if (u.def.fly || u.def.hover || u.alt > 4) u._eyes = B.time + 0.35; }; // (what flies or floats gives ground and weaves with its face to its foe: no turning round between two shots, js/motion.js heading)
  const KITE = 0.6; // ranged units moving while they fight (backpedalling, stepping back, weaving) go 40% slower, so melee can catch them
  function rangedMove(u, t, d, reach, dt) {
    if (u._corner > 0) u._corner -= dt;
    let th = null, td = 1e9;
    if (!flying(u)) for (const v of B.units) { // (a draining spirit doesn't backpedal: it commits to each swoop, and rising between them is its only escape)
      if (!v.alive || v.gone || v.team === u.team || rngd(v) || v.invis > 0 || flying(v) || v.stun > 0 || v.swallowed) continue;
      const dd = dist(u, v); if (dd < td) { td = dd; th = v; }
    }
    const danger = th ? th.range + th.rad + u.rad + 24 : 0, W = G.WAYOUT, yMin = yTopOf(u), pace = (u.def.kite ? 0.8 : 0.7) * KITE;
    if (u._ruT > 0 && runOn(u, td - danger, dt)) return;
    if (!W.off && th && td < danger + W.near && B.time >= (u._ruN || 0) && !u.pin) { // soon cornered? (so little room left the way he is backing)
      const bx = (u.x - th.x) / (td || 1) * 0.85 + (u.team ? 0.15 : -0.15), by = (u.y - th.y) / (td || 1), room = Math.min(bx ? (bx < 0 ? u.x - X0 : maxX(u) - u.x) / Math.abs(bx) : 1e9, by ? (by < 0 ? u.y - yMin : Y1 - u.y) / Math.abs(by) : 1e9);
      if (room >= W.bend) { u._bk = null; u._ruN = B.time + 0.1; }
      else if (!(u.swing > 0) || u._flee) { u._ruN = B.time + W.again; if (room < W.room && !(u.swing > 0) && B.time >= (u._ruC || 0) && ((u._ruK = wayOut(u, W.run, null)) || (WAY.on < 3 && WAY.fast < W.fast)) && WAY.gap < 24 + W.near) { u._ruT = u._ruM = u._ruK ? W.most : W.dash; u._ruA = u._ruG = WAY.a; u._ruN = B.time + 0.5; u._corner = 0; if (runOn(u, 0, dt)) return; }
        if (td < danger + 16) { wayOut(u, pace, u._bk); if (u._bk == null) u._bkA = Math.atan2(by, bx); u._bk = WAY.a; if (WAY.gap > 1e8) u._corner = 0; } } } // (there is time yet, or he is out of breath: he gives ground toward the open, shooting, and not into the corner)
    if (th && td < danger + (u._flee ? 16 : 0) && !(u._corner > 0)) {
      u._flee = true; u._fleeT = (u._fleeT || 0) + dt;
      let ax = u.x - th.x, ay = u.y - th.y; const n = Math.hypot(ax, ay) || 1; ax = ax / n * 0.85 + (u.team ? 0.15 : -0.15); ay /= n; // away, drifting back toward our own side
      const yMid = (yMin + Y1) / 2;
      if (u._bk != null) { u._bkA = bear(u._bkA, u._bk, dt * 0.5); ax = Math.cos(u._bkA); ay = Math.sin(u._bkA); }
      else if (Math.abs(ay) < 0.3) ay += u.y < yMid ? 0.3 : -0.3; // slide toward open ground, not into an edge
      if ((ax < 0 && u.x - X0 < 10) || (ax > 0 && maxX(u) - u.x < 10)) ax = 0;
      if ((ay < 0 && u.y - yMin < 8) || (ay > 0 && Y1 - u.y < 8)) ay = 0;
      if (Math.hypot(ax, ay) < 0.25 || (u._fleeT > 4 && (u._bk == null || u._fleeT > 7 || Math.min(u.x - X0, maxX(u) - u.x, u.y - yMin, Y1 - u.y) > 30))) { u._corner = 2.5; u._fleeT = 0; u._flee = false; } // cornered, or run long enough: stand and fight
      else { moveTo(u, u.x + ax * 24, u.y + ay * 24, pace, dt); faceTo(u, t.x); eyesOn(u); return; } // backpedal, facing the fight (slowed: shooting while moving)
    } else { u._flee = false; u._bk = null; if (!th || td > danger + 40) u._fleeT = Math.max(0, (u._fleeT || 0) - dt); }
    // hold position near the edge of range: close in when out of reach, stop at ~88%, ease back if something is right on top of us
    if (!u._appr && d > reach * 0.97) u._appr = true;
    if (u._appr && d <= reach * 0.88) u._appr = false;
    if (u._appr) { moveTo(u, t.x, t.y, 1, dt); return; }
    if (!u._back && d < reach * 0.5 && !u.drainDip && !(u._corner > 0)) u._back = true; // (a draining spirit doesn't give ground: it rises out of reach between swoops instead)
    if (u._back && d >= reach * 0.72) u._back = false;
    if (u._back) { const a = Math.atan2(u.y - t.y, u.x - t.x); moveTo(u, u.x + Math.cos(a) * 20, u.y + Math.sin(a) * 20, 0.5 * KITE, dt); faceTo(u, t.x); eyesOn(u); }
    else if (leaveFire(u, t, reach, dt)) eyesOn(u);
    else if (flying(u) && !u.drainDip) { strafe(u, t, reach * 0.8, 0.65 * KITE, dt); eyesOn(u); } // flyers weave while they shoot (slowed like any ranged unit on the move)
    // (a draining spirit doesn't weave off to the edge of its range between shots: it holds over its prey and rises out of reach instead)
  }
  // Flyers don't hang in one spot while they fight: they sweep back and forth across an arc on their side of the target
  // (mostly sideways), keeping their fighting distance, which makes air combat read as manoeuvring rather than hovering.
  function strafe(u, t, rr, mul, dt) {
    if (u._sft !== t) { u._sft = t; u._sfb = Math.atan2(u.y - t.y, u.x - t.x); if (u._sfs == null) u._sfs = R() * 6.28; }
    const b = u._sfb + 0.6 * Math.sin(B.time * 0.8 + u._sfs), r = rr * (0.62 + 0.38 * Math.sin(B.time * 1.25 + u._sfs * 1.3)); // swing in and out (left-right) and around
    const px = t.x + Math.cos(b) * r, py = t.y + Math.sin(b) * r * 0.6;
    if (Math.hypot(px - u.x, py - u.y) > 3) moveTo(u, px, py, mul, dt);
    faceTo(u, t.x);
  }
  // ---------- breath passes ----------
  // A flying breather doesn't hang over a foe breathing backwards: it flies strafing runs across the enemy line, always
  // facing the way it flies, and breathes ahead and down. When the foes have all fallen behind its jaws (or it nears
  // the edge of the field) it banks round, flame off for the turn, and comes back for another run.
  // o: { len: cone length, mouth: how far ahead of the body the jaws are (ground px), spd: speed multiple, lane: hold the
  // target's row, turn: bank time }. Returns { on, ang, dir, ox, oy }: on = the flame is lit this frame; ang = the cone's
  // axis on the ground plane, always within ~40 degrees of the way it faces; (ox, oy) = the cone's origin, a little behind
  // the jaws so a foe right under them still burns.
  // How wide it flies (v0.9.155, user 27 Dec: "Dragons can fly further side to side when using their ability so that they can use their breath attack more often / longer, as when they couldnt aim it they wouldn't
  // fire"): it used to turn as soon as the foes were behind its jaws, and so had them right under its nose again for a mere moment; the rest of the breath went by in turns, unlit. Now it flies on for `far` of the
  // flame's length before it comes round, and has all of that way to breathe on them; lit, it flies a little slower, and it starts to the side that has the room.
  G.BREATH_RUN = { far: 0.7, lit: 0.85, out: 2.3, wait: 3.8 };
  const BP_TILT = 0.7, BP_WAIT = G.BREATH_RUN.wait; // the cone's most tilt off the way it faces; the most a breath waits (turning, closing in, flying clear) before it simply runs out
  function aheadOf(u, dir, mx, len) { // foes ahead of the jaws, nearest first
    const out = []; for (const v of enemiesOf(u)) { if (v.invis > 0 || v.gone || v.swallowed) continue; const ax = (v.x - mx) * dir; if (ax > -v.rad && ax < len + v.rad) out.push(v); }
    return out.sort((a, b) => Math.abs(a.x - mx) - Math.abs(b.x - mx));
  }
  function breathPass(u, t, dt, o) {
    const len = o.len || 100, mo = o.mouth || 0, turnT = o.turn || 0.5;
    let P = u._bp;
    if (!P || P.c !== u.channel) { // a new breath: run the way that has the most foes ahead of the jaws
      const score = (dir) => { let s = 0; for (const v of aheadOf(u, dir, u.x + dir * mo, len + 70)) s += v === t ? 1.5 : 1; return s; };
      const r = score(1), l = score(-1); let dir = r > l ? 1 : l > r ? -1 : 0;
      if (!dir) { let cx = 0, n = 0; for (const v of enemiesOf(u)) if (!(v.invis > 0)) { cx += v.x; n++; } cx = n ? cx / n : t.x; // nothing ahead either way (it's over them): fly out of the crowd for a run-up
        dir = r > 0 ? (Math.sign(t.x - u.x) || u.face) : (Math.sign(u.x - cx) || -u.face); if ((dir > 0 ? maxX(u) - u.x : u.x - X0) < len * 0.6) dir = -dir; }
      { // they are at its jaws, or close: is there room behind them for a run back? If the other side has more, it turns off that way first and comes at them from there
        const L = enemiesOf(u).filter((v) => !(v.invis > 0) && !v.gone && !v.swallowed); if (L.length) { const need = mo + len * G.BREATH_RUN.far + 20, lo = Math.min(...L.map((v) => v.x - v.rad)), hi = Math.max(...L.map((v) => v.x + v.rad)), room = (q) => (q > 0 ? maxX(u) - hi : lo - X0), near = (dir > 0 ? lo - u.x : u.x - hi) - mo;
          if (near < len * 0.35 && room(dir) < need && room(-dir) > room(dir) + 20) dir = -dir; } }
      P = u._bp = { c: u.channel, dir, bank: 0, flip: false, lane: t.y, runs: 0 };
      if (dir !== u.face) { P.bank = P.bank0 = turnT * 0.6; P.flip = true; P.from = -dir; P.dir = -dir; P.v0 = 0; } // already facing the wrong way: a quick turn first
    }
    const sp = Math.max(36, u.speed * (o.spd || 1.6)) * buff(u, 'spd') * slowed(u);
    const ahead0 = aheadOf(u, P.dir, u.x + P.dir * mo, len + 20), lead = ahead0.find((v) => v === t) || ahead0[0];
    P.lane += ((lead || t).y - P.lane) * Math.min(1, dt * 1.5); // (on the way out, too: so it comes round already in line with whom it is after)
    if (P.bank > 0) { // banking round: it slows to a stop at the top of the turn and picks up the other way (no kink in
      // its path), the facing comes round half way through. u.bankV tells the motion layer (js/motion.js) to draw the
      // turn as a climbing wheel round, not a flip
      P.bank -= dt; const b0 = P.bank0 || turnT, k = Math.max(0, P.bank) / b0;
      if (P.flip && k < 0.5) { P.flip = false; P.dir = -P.dir; u.face = P.dir; }
      const v = (P.v0 != null ? P.v0 : sp * 0.75) * Math.abs(2 * k - 1); // (0 at the very top of the turn)
      u.x += P.dir * v * dt; u.y += Math.sign(P.lane - u.y) * Math.min(Math.abs(P.lane - u.y), sp * 0.5 * dt);
      u.bankV = { p: 1 - k, from: P.from != null ? P.from : (P.flip ? P.dir : -P.dir), at: B.time, len: b0 };
      u.moving = true; clampU(u); if (u.channel && u.channel.t != null && (P.ext = (P.ext || 0) + dt) < BP_WAIT) u.channel.t += dt; // (the turn doesn't eat into the breath; capped)
      return { on: false, ang: P.dir > 0 ? 0 : Math.PI, dir: P.dir, ox: u.x + P.dir * mo, oy: u.y };
    }
    u.bankV = null; u.face = P.dir;
    const edge = P.dir > 0 ? maxX(u) - u.x : u.x - X0;
    // once nothing is left ahead of the jaws it flies on (faster) until it is clear of them all by a jaw's length, so
    // that when it comes round they are all in front of it again; then it banks. The field's edge turns it too
    let behind = false, clear = true;
    if (!ahead0.length) for (const v of enemiesOf(u)) { if (v.invis > 0 || v.gone || v.swallowed) continue; const bx = (u.x - v.x) * P.dir; if (bx > -v.rad) { behind = true; if (bx < mo + Math.max(12, len * G.BREATH_RUN.far) + v.rad) clear = false; } }
    if ((!ahead0.length && behind && clear) || edge < 14 + u.rad) { P.bank = P.bank0 = turnT; P.flip = true; P.from = P.dir; P.v0 = Math.min(sp * 1.4, sp * (ahead0.length ? 1 : 2)); P.runs++; } // (it carries its speed into the turn)
    u.x += P.dir * sp * (ahead0.length ? G.BREATH_RUN.lit : G.BREATH_RUN.out) * dt; // (flying clear of them, or closing in, it picks up speed)
    u.y += Math.sign(P.lane - u.y) * Math.min(Math.abs(P.lane - u.y), sp * 0.45 * dt); u.moving = true; clampU(u);
    if (!ahead0.length) { // nothing in reach ahead (closing in, or flying clear): the flame waits, and the breath waits with it
      if (u.channel && u.channel.t != null && (P.ext = (P.ext || 0) + dt) < BP_WAIT) u.channel.t += dt;
      return { on: false, ang: P.dir > 0 ? 0 : Math.PI, dir: P.dir, ox: u.x + P.dir * mo, oy: u.y, back: 0 };
    }
    const mx = u.x + P.dir * mo, aim = lead || null;
    let ang = P.dir > 0 ? 0 : Math.PI;
    if (aim) { const dx = Math.max(24, Math.abs(aim.x - mx)), dy = aim.y - u.y; const tilt = Math.max(-BP_TILT, Math.min(BP_TILT, Math.atan2(dy, dx))); ang = P.dir > 0 ? tilt : Math.PI - tilt; }
    const back = Math.min(26, mo * 0.5);
    return { on: true, ang, dir: P.dir, ox: mx - Math.cos(ang) * back, oy: u.y - Math.sin(ang) * back, back };
  }
  // The same on the ground (grounded: it can't get off it): it stands and breathes forward at its foe, or at the nearest if that one is too far off; with nobody in reach it goes after them, and the breath waits for that as long as on the wing
  function breathStand(u, t, dt, o) {
    const len = o.len || 100, mo = o.mouth || 0, off = (v) => Math.hypot(v.x - u.x, v.y - u.y) - v.rad - mo; u.bankV = null; u._bp = null; let v = t;
    if (off(v) > len * 0.9) for (const w of enemiesOf(u)) if (!(w.invis > 0) && !w.gone && !w.swallowed && off(w) < off(v)) v = w;
    u.face = Math.sign(v.x - u.x) || u.face; const c = u.channel, dir = u.face;
    if (off(v) > len * 0.9) { moveTo(u, v.x, v.y, 1, dt); u.moving = true; if (c && c.t != null && (c.ext = (c.ext || 0) + dt) < BP_WAIT) c.t += dt; return { on: false, ang: dir > 0 ? 0 : Math.PI, dir, ox: u.x + dir * mo, oy: u.y, back: 0, ground: true, tgt: v }; }
    const mx = u.x + dir * mo, ang = fwdAng(u, mx, u.y, v.x, v.y, 0.9), back = mo * 0.85; // (the flame begins near its chest, so that a foe under its jaws burns as well)
    return { on: true, ang, dir, ox: mx - Math.cos(ang) * back, oy: u.y - Math.sin(ang) * back, back, ground: true, tgt: v };
  }
  // the axis of a cone breathed by a unit on the ground: toward its target, but never behind the way it faces
  function fwdAng(u, mx, my, tx, ty, maxTilt) {
    const m = maxTilt == null ? 1.0 : maxTilt, dx = Math.max(12, (tx - mx) * u.face), tilt = Math.max(-m, Math.min(m, Math.atan2(ty - my, dx)));
    return u.face > 0 ? tilt : Math.PI - tilt;
  }
  // Melee flyers fight from the air: they stay up out of reach of ground melee (and between strikes), dive in to land
  // each strike on a ground target, then climb back out. Returns [altitude, rate] or null to keep the default.
  const CRUISE = (u) => 22 + Math.min(16, u.spr.fly ? u.spr.fly[0].c.width * 0.09 : 0); // bigger wings ride a little higher
  function flyWant(u) {
    const t = u.tgt && u.tgt.alive ? u.tgt : null;
    if (t && u.def.fly && winged(u)) return dist(u, t) > u.range + u.rad + t.rad + 60 ? [CRUISE(u), 1.7] : [fightAlt(u), u.alt < 14 ? 3.4 : 2]; // (its dives are flown by swoopTick, below)
    let threat = false;
    for (const v of B.units) if (v.alive && !v.gone && v.team !== u.team && !rngd(v) && v.alt < 6 && v.z < 4 && !(v.stun > 0) && dist(u, v) < v.range + v.rad + u.rad + 22) { threat = true; break; }
    if (t && !flying(t)) {
      const reach = u.range + u.rad + t.rad, d = reachDist(u, t);
      if (d <= reach + 8 && (u.atkT <= 0.28 || u.pend || u.lowT > 0)) return [1, 8]; // dive for the strike, and stay down a moment after it (open to a counter-blow)
      if (threat || u.hover) return [24, 4]; // pull up out of reach
      if (d > reach + (u.alt > 6 ? 26 : 70)) return [CRUISE(u), 1.7]; // a way to go: it takes off and flies there
    } else if (threat) return [24, 4];
    else if (t && u.def.fly) return [CRUISE(u), 1.7]; // (up after something that flies)
    return null;
  }
  // frozen solid or turned to stone for d seconds (js/units/basilisk.js, js/spells_storm.js), nobody beats a wing (or a rotor, or floats): it drops out of the sky, faster the heavier (v), and stays down until that is over and a moment after. Frozen
  // again while it is still down, it stays as long again. (user, 28 Dec: "Flying units that are petrified/frozen solid become grounded") Whoever is in somebody's hands or belly stays there
  function downStill(u, d, v) { if (u.swallowed || u.held) return; const up = u.alt > 0.5; if (up || u.grounded > 0 || (u.z > 2 && (u.def.fly || u.hover))) u.grounded = Math.max(u.grounded || 0, d + 0.8); if (!up) return; u.z = Math.max(u.z || 0, u.alt); u.alt = 0; u.aloft = false; u.sw = u.tk = null; u.vz = Math.min(u.vz || 0, v); if (!breathes(u)) u.channel = null; }
  // ---------- on the wing: birds, dragons, angels, winged demons (not ghosts, mages or machines) ----------
  // Taking off is a jump: it gathers itself, wings flung up (u.tk, first part: nothing else happens), then leaps up and forward on
  // one great downstroke and beats its way up to cruising height. Landing it flares, legs out, and gives at the knees.
  // A foe on the ground is fought from the air in one of three ways (u.sw.k), picked for each attack by its kind and what is going on:
  //   pass   a stoop: in on a falling curve, one hit at the lowest point, straight on past the target, up and wheeling round for the next
  //   hover  down beside it, a few px off the ground on hard beats, for two or three blows, then up and away past it
  //   land   settles in front of it and fights on foot for a few seconds, then jumps up again
  // At the bottom of a pass, while it hovers and while it stands, anything in reach may hit back (reachUp: it is low enough then).
  // (Those it dives at see it coming: a blow that is nearly ready is ready as it sweeps by (brace), and it runs onto the blade: × meet.)
  // A wide turn can take longer than its attack speed: the next blow then carries what the wait was worth (catchUp), so its
  // damage over time is the same however it fights. u.aloft: off the ground; u.fm: what it is up to, for js/motion.js flight()
  // Per kind: mix, the shares of pass, hover and land; blow: what a blow struck on the wing is worth; meet: what a blow landed on it as
  // it sweeps by or hangs low is worth (it runs onto the blade). The last two keep each kind about as strong as it was before it flew this way
  G.FLIGHT = Object.assign({ kinds: { bird: { mix: [0.62, 0.38, 0], blow: 1.06, meet: 1.25 }, lancer: { mix: [0.66, 0.34, 0], blow: 1.04, meet: 1.35 }, wyvern: { mix: [0.5, 0.38, 0.12], blow: 1.1, meet: 1.15 }, dragon: { mix: [0.32, 0.36, 0.32], blow: 1.07, meet: 1.18 },
      angel: { mix: [0.5, 0.5, 0], blow: 1, meet: 1.05 }, planetar: { mix: [0.52, 0.48, 0], blow: 0.88, meet: 1.2 }, imp: { mix: [0.55, 0.45, 0], blow: 0.95, meet: 1.45 }, sworn: { mix: [0.45, 0.2, 0.35], blow: 1, meet: 1.2 }, fiend: { mix: [0.36, 0.3, 0.34], blow: 1, meet: 1.25 }, beast: { mix: [0.32, 0.36, 0.32], blow: 1.08, meet: 1.12 } },
    dash: 2.15, dashMin: 84, low: [4.4, 8], linger: 0.24, after: 0.7, brace: 0.45, stay: 3, stand: [2.8, 5.2], catchUp: 1.6, turn: [7, 2.4], crouch: [0.1, 0.15], leap: [0.2, 0.2] }, G.FLIGHT || {});
  const FLT = G.FLIGHT, clamp1 = (v, a, b) => (v < a ? a : v > b ? b : v), ease2 = (q) => q * q * (3 - 2 * q);
  function winged(u) { return !!(u.spr && G.Wings.has(u.spr)); }
  const bulkOf = (u) => clamp1(((u.spr.h || 30) - 20) / 70, 0, 1), fightAlt = (u) => 24 + 5 * bulkOf(u); // bulk: 0 an imp .. 1 a grown dragon
  const doing = (u, k, p) => { const f = u.fm || (u.fm = { k: '', p: 0, at: 0 }); f.k = k; f.p = p; f.at = B.time; };
  const diveKind = (u) => { const s = u.def.sprite || ''; return s === 'elf_eagleknight' ? 'lancer' : /^(elf_|cel_phoenix|beast_eagle)/.test(s) ? 'bird' : /^wyvern/.test(s) ? 'wyvern' : /dragon/.test(s) ? 'dragon' : s === 'cel_planetar' ? 'planetar' : /^cel_/.test(s) ? 'angel' : s === 'dm_imp' ? 'imp' : s === 'wyrmsworn' ? 'sworn' : /^dm_/.test(s) ? 'fiend' : 'beast'; };
  // altitude of a winged unit, one step: true while it is gathered for the jump
  function flightTick(u, want, rate, dt) {
    if (u.grounded > 0) { u.sw = u.tk = null; u.aloft = false; u.alt = Math.max(0, u.alt - dt * 60); return false; }
    if (u._plant > B.time && !u.aloft && !u.tk) { u.alt = 0; return false; } // (all its weight on the ground in the middle of a blow: js/moves/dragons.js quake)
    if (u.alt > 6) u.aloft = true; else if (u.aloft && u.alt < 0.4 && !u.tk && !u.sw) u.aloft = false; // (however it got up there, or down)
    if (u.sw && (u.channel || u.snatch || u.grab || rngd(u) || !u.tgt || !u.tgt.alive || flying(u.tgt))) u.sw = null;
    if (u.sw) return false;
    if (!u.aloft || u.tk) { if (want < 6) { u.tk = null; if (!u.aloft) { u.alt = 0; return false; } }
      else { const b = bulkOf(u), k = u.tk || (u.tk = { t: 0, T0: u.channel ? 0 : FLT.crouch[0] + FLT.crouch[1] * b, T1: FLT.leap[0] + FLT.leap[1] * b, h: Math.min(want, 34) * 0.62 }); k.t += dt;
        if (k.t < k.T0) { u.alt = 0; u.aloft = k.t > k.T0 * 0.35; doing(u, 'crouch', k.t / k.T0); return true; }
        const s = (k.t - k.T0) / k.T1; u.aloft = true; if (s < 1) { u.alt = Math.max(u.alt, k.h * (1 - (1 - s) * (1 - s))); doing(u, 'leap', s); return false; } u.tk = null; } }
    u.alt += (want - u.alt) * Math.min(1, dt * rate * (G.flapSurge ? G.flapSurge(u) : 1)); // climbing rides the wingbeats too
    if (want < 1 && u.alt < 13) { doing(u, 'flare', 1 - u.alt / 13); if (u.alt < 0.8) { u.alt = 0; u.aloft = false; } } // coming in to land
    return false;
  }
  function pickDive(u, t) {
    const m = FLT.kinds[diveKind(u)].mix.slice(); let small = 0, near = 0; for (const v of B.units) if (v.alive && !v.gone && v.team !== u.team && !flying(v) && !(v.invis > 0) && dist(u, v) < u.range + u.rad + v.rad + 22) { near++; if (v.rad < u.rad * 0.62) small++; }
    if (u.stalk > 0 && u.def.overhead) return R() < 0.6 ? 'hover' : 'land'; // (come up behind its mark: down on it there and then, before it can turn round)
    if (u.big && small >= 3 && m[2]) m[2] += 0.5; // a crowd round it: down among them to sweep
    if (u.def.sweepAs && near >= u.def.sweepAs.min) m[1] += 0.7; // (or hanging low before them, for one whose blade goes through them all)
    if (u.hp < u.maxhp * 0.3) { m[0] += 0.35; m[2] *= 0.3; } // badly hurt: it keeps moving
    if (rngd(t) && near < 2) { m[0] *= 0.6; m[1] += 0.2; } else if (t.big || t.heavy) m[0] += 0.15; // an archer alone can be mauled at leisure; a brute is best struck in passing
    let r = R() * (m[0] + m[1] + m[2]); return (r -= m[0]) < 0 ? 'pass' : (r -= m[1]) < 0 ? 'hover' : 'land';
  }
  const pullOut = (u, s, sp) => { s.ph = 'out'; s.t = 0; s.a1 = u.alt; s.open = false; s.T = 0.32 + 0.2 * bulkOf(u); s.v0 = sp; };
  // flies the attack; true when it moved the unit itself (false: too far off yet, or fighting on foot)
  function swoopTick(u, t, d, reach, dt) {
    const b = bulkOf(u), sp = Math.max(u.speed * FLT.dash, FLT.dashMin) * buff(u, 'spd') * slowed(u); let s = u.sw;
    const run = d - reach * 0.45, T = Math.max(0.28 + 0.14 * b, run / sp);
    if (!s) {
      if (!u.aloft || u.tk || u.alt < 9 || run > sp * 0.8) return false;
      u._home = 0; s = u.sw = { v: t, k: 'pass', ph: 'round', t: 0, n: 0, th: Math.atan2(u.mvy || 0, u.mvx || u.face), turn: u.y < t.y ? 1 : -1, open: false };
    }
    if (s.v !== t) { if (s.ph === 'in' || (s.ph === 'hold' && d > reach + 10)) { s.dir = s.dir || u.face; pullOut(u, s, sp * 0.8); } s.v = t; }
    s.t += dt;
    if (s.ph === 'round') { // wheeling about at fighting height, till it is ready and has its target ahead of it
      const ready = u.atkT <= T, to = Math.atan2(t.y - u.y, t.x - u.x), R0 = reach * 0.45 + sp * 0.5, need = reach * 0.42 + 9; if (ready && !s.nk) s.nk = pickDive(u, t); let g = d < need && s.nk !== 'hover' && s.nk !== 'land' ? s.th : ready ? to : to + s.turn * (d < R0 ? 1.5 : 0.7); // (too close for a run at it: straight on first)
      let q = Math.atan2(Math.sin(g - s.th), Math.cos(g - s.th)); const w = (FLT.turn[0] - FLT.turn[1] * b) * dt; s.th += clamp1(q, -w, w);
      const v = Math.max(u.speed * 1.2, sp * 0.62), x0 = u.x, y0 = u.y; u.x += Math.cos(s.th) * v * dt; u.y += Math.sin(s.th) * v * 0.7 * dt; const x1 = u.x, y1 = u.y; clampU(u); if (Math.abs(u.x - x1) > 0.01 || Math.abs(u.y - y1) > 0.01) { s.th = d < need ? Math.atan2((Y0 + Y1) / 2 - u.y, (Math.abs((X0 + X1) / 2 - u.x) > 40 ? Math.sign(X0 + X1 - 2 * u.x) : s.turn) * 60) : Math.atan2(t.y - y0, t.x - x0); s.turn = -s.turn; } // (the edge of the field turns it; right over a foe that stands at the edge, back into the open for a run at it)
      if (Math.abs(Math.cos(s.th)) > 0.25) u.face = Math.sign(Math.cos(s.th)); u.moving = true; const fa = fightAlt(u); u.alt += (fa - u.alt) * Math.min(1, dt * 3.4); doing(u, 'round', 0);
      if (ready && (s.nk !== 'pass' || (d >= need && (Math.abs(q) < 1 || s.t > 2.4)))) { s.k = s.nk; s.nk = null; s.ph = 'in'; /* (a pass wants a little room and its nose about on the target; down beside it, it can go from anywhere) */ s.t = 0; s.T = Math.max(T, 0.28 + 0.14 * b); s.e = 0; s.a0 = u.alt; s.n = 0; s.N = FLT.stay + (R() < 0.4 ? 1 : 0); s.dir = Math.abs(t.x - u.x) > 3 ? Math.sign(t.x - u.x) : u.face; s.ux = (t.x - u.x) / (d || 1); s.uy = (t.y - u.y) / (d || 1); s.side = u.y < t.y ? -1 : 1; s.low = clamp1((t.spr.h || 20) * 0.16, FLT.low[0], FLT.low[1]); s.open = false; s.hp = u.hp; }
      return true;
    }
    if (s.ph === 'in') { // the stoop: gathering speed down a falling curve, to arrive at its lowest just as it strikes
      const p = Math.min(1, s.t / s.T), e = p * (0.75 + 0.25 * p), f = p >= 1 ? 1 : (e - s.e) / Math.max(1e-3, 1 - s.e), off = reach * (s.k === 'pass' ? 0.42 : 0.62); s.e = e;
      let mx = (t.x - s.ux * off - u.x) * f, my = (t.y - s.uy * off + s.side * Math.min(5, t.rad * 0.35) * Math.abs(s.ux) - u.y) * f; /* straight at it, whichever way it lies */ const m = Math.hypot(mx, my), cap = sp * 1.9 * dt; if (m > cap) { mx *= cap / m; my *= cap / m; }
      u.x += mx; u.y += my; clampU(u); u.moving = true; u.face = s.dir; u.alt = s.a0 + ((s.k === 'land' ? 7 : s.low) - s.a0) * ease2(p); doing(u, 'in', p); s.open = s.k !== 'land' && p > 0.66 && u.alt < 11;
      if (p >= 1) { s.t = 0; s.ph = s.k === 'pass' ? 'low' : s.k === 'hover' ? 'hold' : 'down'; s.vx = s.ux * sp * 1.15; s.vy = s.uy * sp * 0.9; s.S = FLT.stand[0] + R() * (FLT.stand[1] - FLT.stand[0]); }
      return true;
    }
    if (s.ph === 'low') { u.x += s.vx * dt; u.y += s.vy * dt; clampU(u); u.moving = true; u.face = s.dir; u.alt = s.low; s.open = true; const L = FLT.linger + 0.08 * b; doing(u, 'low', s.t / L); if (s.t >= L && !u.pend) pullOut(u, s, sp * 1.15); return true; }
    if (s.ph === 'out') { // on past it, up again, bending toward open ground
      const p = Math.min(1, s.t / s.T), v = s.v0 * (1 - 0.3 * p), ux = s.ux != null ? s.ux : s.dir, vy = (s.uy || 0) * 0.8 + (s.side || 1) * 0.3 * p, x1 = u.x + ux * v * dt, y1 = u.y + vy * v * dt; u.x = x1; u.y = y1; clampU(u); u.moving = true; u.face = s.dir; u.alt = s.a1 + (fightAlt(u) - s.a1) * ease2(p); doing(u, 'out', p);
      if (p >= 1 || Math.abs(u.x - x1) > 0.01 || Math.abs(u.y - y1) > 0.01) { s.ph = 'round'; s.t = 0; s.th = Math.atan2(vy, ux); s.turn = -s.dir * (s.side || 1); } return true; }
    if (s.ph === 'hold') { // hanging beside it on hard beats
      s.open = true; faceTo(u, t.x); const g = d - reach * 0.68, m = clamp1(g, -1, 1) * Math.min(Math.abs(g), u.speed * 0.9 * dt); if (Math.abs(g) > 2.5) { u.x += (t.x - u.x) / (d || 1) * m; u.y += (t.y - u.y) / (d || 1) * m; clampU(u); u.moving = true; }
      u.alt += (s.low + 0.8 - u.alt) * Math.min(1, dt * 8); doing(u, 'hover', 0); if (s.n >= s.N && !u.pend) s.q = (s.q || 0) + dt;
      if (s.q > FLT.after || s.t > 5.5 || s.hp - u.hp > u.maxhp * 0.34) { s.dir = u.face; s.ux = (t.x - u.x) / (d || 1); s.uy = (t.y - u.y) / (d || 1); s.q = 0; pullOut(u, s, sp * 0.95); } return true; }
    if (s.ph === 'down') { u.alt += (0 - u.alt) * Math.min(1, dt * 6); u.alt -= dt * 4; doing(u, 'flare', 1); faceTo(u, t.x); if (u.alt < 0.8) { u.alt = 0; u.aloft = false; s.ph = 'stand'; s.t = 0; } return true; }
    s.open = true; if (s.t > s.S && !u.pend) u.sw = null; return false; // on foot: it fights like anything else on the ground, then takes off again
  }
  // A ranged spirit that drains life (the Spectre: G.DRAIN_DIP) can't feed from on high: it swoops down into blade reach for
  // each shot (it only fires once it is low, G.DRAIN_DIP.fireAlt), lingers a moment while the soul streams in, then drifts
  // back up out of reach between shots. Archers and throws hit it as normal; any melee standing by gets its swing in.
  G.DRAIN_DIP = G.DRAIN_DIP || { lowAlt: 7, fireAlt: 10, highAlt: 22, lead: 0.35, linger: 0.45, down: 11, up: 5 };
  function dipWant(u, dt) {
    const D = G.DRAIN_DIP, t = u.tgt && u.tgt.alive ? u.tgt : null; if (u._dipT > 0) u._dipT -= dt;
    if (!t) return [D.highAlt, D.up];
    const reach = u.range + u.rad + t.rad, d = reachDist(u, t);
    if ((d <= reach + 10 && u.atkT <= D.lead) || u._dipT > 0) return [D.lowAlt, D.down]; // swoop in for the drain, and hang there while it feeds
    return [D.highAlt, D.up]; // drift back up out of reach
  }
  // ---------- grabs: a big brute (or a dragon's jaws) snatches a small enemy, shakes it, then slams it into the ground ----------
  // If the slam would kill it outright (the same overkill rule as kill(): a blow of 90% of its max health) the victim is
  // raised high and SPIKED into the dirt, blowing it apart. Otherwise it is thrown only at someone worth hitting with it (an
  // archer or caster out of the brute's reach, or a knot of its friends: throwTarget), and with nobody like that about, it is
  // slammed down just in front of the brute. Thrown or slammed, it lies stunned where it lands (G.THROWN_STUN).
  const BYBLOW = new Map([['war_elephant', null], ['skeleton_dragon', null], ['purple_wurm', null], ['primordial', 'left']]); // (seize with a hand, a trunk or a mouth that is painted for its blows only: the blow that throws)
  const GRABBERS = new Set(['ogre', 'hill_giant', 'frost_giant', 'fire_giant', 'storm_giant', 'forest_troll', 'cyclops', 'yeti', 'minotaur', 'skeleton_minotaur', 'ent', 'colossus',
    'red_dragon', 'white_dragon', 'green_dragon', 'blue_dragon', 'black_dragon', 'wyvern', 'wyvern_rider', 'chimera', 'owlbear', 'werewolf_beast', 'black_orc', 'war_elephant', 'goblin_king', 'goblin_mech', 'roc', 'giant_eagle']);
  const FULL = new Set(['balor', 'roc', 'roc_rider_foot', 'giant_eagle']); // whose hands are full: he never picks anybody up (user, 29 Dec: "Balor doesn't need to pick up units, as it is dual wielding"); and the roc takes nobody in its beak: it has its talons for that, its ability (user, 1 Jan: "Roc only needs to pick up units with its talons not mouth"; 2 Jan: "Giant eagle shouldnt use mouth either")
  // a dragon past its wyrmling days is beyond picking anybody up: it has its tail, its breath and its forefeet for them all at once (js/moves/dragons.js quake). (user, 31 Dec: "It doesn't really make sense for young and adult dragon's to pick up units / snatch them, when they could use their tail swipe instead for aoe damage")
  const WYRM = /^(red|white|green|blue|black)_dragon$/, grown = (u) => (u.tier >= 2 && WYRM.test(u.def.id)) || u.def.id === 'skeleton_dragon'; // (the bone dragon was a great one when it died, whatever its tier: user, 31 Dec, "Yes do the same to skeleton dragon")
  const canSeize = (u, v) => !rngd(u) && !FULL.has(u.def.id) && !grown(u) && !u.grab && !((flying(v) && !MAWS.has(u.def.id) ? u._plkOff > B.time : u.grabCD > 0) && !(!(u._tearOff > B.time) && tears(u, v))) && !u.charm && (GRABBERS.has(u.def.id) || (u.big && G.bodyOf(u.def, u.spr) !== 'construct') || (MAWS.has(u.def.id) && flying(v))) && (fits(u, v) || (v && !v.gone && v.alive && !v.held && !v.grab && !v.swallowed && !v.heavy && tears(u, v)));
  const fits = (u, v) => v && v.alive && !v.gone && !v.held && !v.grab && !v.swallowed && !v.stunImm && !v.big && !v.heavy && !(v.card && v.card.boss)
    && G.matOf(v.def) !== 'spirit' && ((v.wrad || v.rad) <= (u.wrad || u.rad) * (flying(v) ? 0.7 : 0.6) || v.spr.h * (v.wrad || v.rad) / v.rad <= u.spr.h * (u.wrad || u.rad) / u.rad * (flying(v) ? 0.78 : 0.65)); // (by weight class: a shrunk giant still grabs what it used to)
  // whose wings it can tear off (user, 27 Dec: "Make it so the larger creatures that can rip wings off can also rip wings off of grabbed and overkilled creatures like the horned devil, wyrmfiend, and wyrmsworn ... I want it usable more often"):
  // anybody on wings of flesh or feather, up to nearly its own weight, whom its next blow would kill with something to spare
  const tears = (u, v) => !!(v.def.fly && winged(v) && !v.big && plucks(u) && !MAWS.has(u.def.id) && !v.stunImm && !(v.card && v.card.boss) && G.matOf(v.def) !== 'spirit' && (v.wrad || v.rad) <= (u.wrad || u.rad) * 0.95 && blowOn(u, v, u.atk * (u.club && G.Props ? G.Props.dmgMul(u) : 1), 1) >= v.hp * G.TEAR.over);
  const canGrab = (u, v) => canSeize(u, v) && v.alt < 8 && v.z < 4; const preyFor = (u, v) => fits(u, v) && v.alt < 8 && v.z < 4; // (preyFor: small and light enough, whatever it is busy with: js/units/fourarm.js)
  // The great ones reach up and take a small flyer out of the air, if it flies low enough: its middle no higher than the raised hand (G.PLUCK.up x the giant's own height). Nothing the
  // size of a wyvern, a roc or a phoenix, let alone a dragon. A flyer it is after it walks up to; one that comes by while it fights somebody else it snatches at now and then
  G.PLUCK = G.PLUCK || { up: 1.25, tall: 40, rad: 12.5, go: 60, goT: 2.2, by: 0.7, far: 12, every: 5, up0: 0.12, down: 0.2, lie: 1.3 }; // (far: how much further than his blows his hand gets, up there; every: seconds between two. User, 26 Dec: "I still haven't seen any large units (hill giant size or bigger) grab a flying unit out of the sky": in an army they had time for it once in a dozen fights)
  const PLUCKER = new Set(['giant_ape', 'ent', 'colossus', 'yeti', 'fourarm', 'hermit_dragon']), MAWS = new Set(['hydra']); // (the hydra: with one of its mouths)
  const plucks = (u) => (u._plk0 != null ? u._plk0 : (u._plk0 = !u.def.ranged && (MAWS.has(u.def.id) || ((u.def.race === 'Giants' || PLUCKER.has(u.def.id)) && u.spr.h >= G.PLUCK.tall && !(G.bodyOf(u.def, u.spr) === 'quad' && !(G.Props && G.Props.canLift(u)))))));
  const canPluck = (u, v) => flying(v) && !v.swallowed && !(v.invis > 0) && (v.rad < G.PLUCK.rad || tears(u, v)) && v.alt + v.z + v.spr.h * 0.45 <= u.spr.h * G.PLUCK.up && canSeize(u, v);
  function pluckTick(u, t, aspd, dt) { // true: it is at it
    const K = G.PLUCK, arm = (v) => u.range + u.rad + v.rad + (MAWS.has(u.def.id) ? 2 : K.far), near = (v) => reachDist(u, v) <= arm(v); let v = canPluck(u, t) ? t : null;
    if (v && !near(v)) { if (reachDist(u, v) < arm(v) + K.go && (u._plkT = (u._plkT || 0) + dt) < K.goT) { moveTo(u, v.x, v.y, 1, dt); return true; } v = null; } // (after it, but not for ever: then it's back to throwing things)
    if (!v && !(u._plkW > B.time)) { u._plkW = B.time + aspd; const L = enemiesOf(u).filter((w) => near(w) && canPluck(u, w)).sort((a, b) => (tears(u, b) ? 100 : 0) - (tears(u, a) ? 100 : 0) + dist(u, a) - dist(u, b)); if (L[0] && (G.GRAB_DEBUG || tears(u, L[0]) || R() < K.by)) v = L[0]; }
    if (!v) return false;
    u._plkT = 0; u._plkOff = B.time + K.every + R() * 2; u.atkT = aspd; u.blockT = 0; if (u.manaMax) manaHit(u); const P = { dmg: u.atk * (u.club && G.Props ? G.Props.dmgMul(u) : 1) }; if (!reachFor(u, v, P)) startGrab(u, v, P); return true; }
  // OUT OF THE SKY (user, 26 Dec: "if the giant ape or fourfist uses their leap attack against only a flying unit(s), then theyre able to grab it out of the sky and drag it to grounded"): with nobody left to leap at on the ground,
  // the leap goes up at a flyer. It catches hold of it at the top, whatever its size, and its weight brings it down: that one comes down hard under it and stays on the ground for a while. (js/units/beasts.js ape_pound, js/units/fourarm.js leap)
  const SKY = G.SKYGRAB = G.SKYGRAB || { rise: [13, 29], lie: 1.7, stun: 0.6, dmg: 0.4, near: 13, late: 0.12 }; // (rise: how high it can jump, px (higher and it would hurt itself coming down); lie: seconds before it can fly again; near: how far past its arms' reach it still gets hold)
  const skyPrey = (u, far) => { let b = null, bd = far; for (const v of enemiesOf(u)) { if (v.gone || v.swallowed || v.held || v.invis > 0) continue; if (!flying(v) || v.grounded > 0) return null; const d = dist(u, v); if (d < bd && !v.stunImm && !ENDS.has(v.def.id)) { bd = d; b = v; } } return b; };
  function skyLeap(u, v, end, over) { // off the ground at v; end(v or null) once it is down again; over: its fists swing up over its head as it leaps [how high they are, x its height; how far ahead of it, px]: caught between them, he goes up with them and is brought down with them
    const hand = u.spr.h * 0.72, mid = () => v.alt + v.z + v.spr.h * 0.4, H = clamp1(mid() - hand, SKY.rise[0], SKY.rise[1]), vz = Math.sqrt(640 * H), up = vz / 320, tx = v.x + (v.mvx || 0) * up * 0.6, ty = v.y + (v.mvy || 0) * up * 0.6, dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy) || 1, go = Math.max(0, d - (u.rad + v.rad) * 0.5) / d / up;
    u.z = 1; u.vz = vz; u.vx = dx * go; u.vy = dy * go; u.face = Math.sign(dx) || u.face; u.tgt = v; let t = 0, got = false, off = 0, sd = 0, ox0 = 0, oy0 = 0; (B.tickers || (B.tickers = [])).push((dt) => { t += dt; const here = v.alive && !v.gone && !v.swallowed && !v.held;
      if (!u.alive || u.gone) { if (got && here) { v.vz = Math.min(v.vz, -60); v.stun = Math.max(v.stun || 0, 0.4); } return false; }
      if (!got && here && u.z > 0 && t < up + SKY.late + 0.1) { const gx = v.x - u.x, gy = v.y - u.y, want = (u.rad + v.rad) * 0.6, gd = Math.hypot(gx, gy) || 1, s = clamp1((gd - want) / Math.max(0.06, up - t), -60, 210); if (t > up * 0.35) { u.vx += (gx / gd * s - u.vx) * Math.min(1, dt * 9); u.vy += (gy / gd * s - u.vy) * Math.min(1, dt * 9); } } // (it leans after him in the air, so that its hands come to him and not he to them)
      if (!got && here && u.z > 0 && t > up * 0.6 && t < up + SKY.late + 0.1 && flying(v) && dist(u, v) < (u.rad + v.rad) * 0.8 + 5) { got = true; ox0 = v.x - u.x; oy0 = v.y - u.y; off = clamp1(mid() - u.z, 2, u.spr.h * 0.95) - v.spr.h * 0.4; sd = Math.sign(v.x - u.x) || u.face; if (over) off = u.spr.h * over[0] - v.spr.h * 0.5; v.z = Math.max(1, v.alt + v.z); v.alt = 0; v.aloft = false; v.sw = v.tk = v.fm = null; v.pend = null; if (!breathes(v)) v.channel = null; v.snatch = null; v.swing = 0; if (v.grab) dropHeld(v.grab.v || v); v.grounded = SKY.lie; u.vx *= 0.35; u.vy *= 0.35; u.vz = Math.min(u.vz, 20); S.play('hit'); }
      if (got && here && u.z > 0) { v.stun = Math.max(v.stun || 0, 0.15); v.grounded = SKY.lie; const k = Math.min(1, dt * 22), kb = Math.min(1, dt * (over ? 16 : 5)); ox0 += ((over ? u.face * over[1] : clamp1(ox0, -u.rad * 0.7 - v.rad * 0.5, u.rad * 0.7 + v.rad * 0.5)) - ox0) * kb; oy0 += (0.6 - oy0) * kb; v.x = u.x + ox0; v.y = u.y + oy0; v.vx = u.vx; v.vy = u.vy; const z = Math.max(1, u.z + Math.min(off, off * clamp1(u.z / 8, 0, 1))); v.z += (z - v.z) * k; v.vz = u.vz; clampU(v); return true; }
      if (u.z > 0) return t < 3; if (got && here) { v.z = 0; v.vz = v.vx = v.vy = 0; v.grounded = SKY.lie; damage(u, v, u.atk * (u.ap || 1) * SKY.dmg, { knock: 0 }); if (v.alive) stunU(v, SKY.stun); FX.dust(v.x, v.y, v.big ? 26 : 12); FX.text(v.x, v.y - v.spr.h - 6, 'DRAGGED DOWN!', '#ffd23a', 1.3); S.play('thud'); if (T.trample) T.trample(v.x, v.y, v.rad * 1.2, 0.8); if (v.big) B.shake = Math.max(B.shake || 0, 6); }
      if (end) end(got && here ? v : null); return false; }); return 2 * up; }
  // what a blow of amt would take from it
  function blowOn(u, v, amt, crit) { const type = u.def.dmgType ? normType(u.def.dmgType) : null; return amt * soloMul(u, v, v.held ? v.held.lone : undefined) * buff(u, 'atk') * (1 - G.armorPct(armNow(v)) / 100) * (crit || 1) * (type ? 1 - resistOf(v, type) : 1) * (1 - (v.dmgRed || 0)); }
  function grabSpikes(u, v, amt, crit) { // will the slam kill it with a big overkill?
    const arm = G.armorPct(armNow(v)), type = u.def.dmgType ? normType(u.def.dmgType) : null;
    const eff = amt * soloMul(u, v, v.held ? v.held.lone : undefined) * buff(u, 'atk') * (1 - arm / 100) * (crit || 1) * (type ? 1 - resistOf(v, type) : 1) * (1 - (v.dmgRed || 0));
    return eff >= v.hp && eff / v.maxhp >= 0.9;
  }
  G.THROWN_STUN = G.THROWN_STUN || 0.9;
  function throwTarget(u, v) { // who the held victim is worth throwing at: { x, y, u } or null
    let best = null, bs = 0; const near = u.range + u.rad + 26, far = 170 + u.rad * 2;
    for (const w of B.units) { if (w === v || !w.alive || w.gone || w.team !== v.team || w.held || w.swallowed || flying(w) || w.alt > 6 || w.z > 6 || w.invis > 0) continue;
      const d = dist(u, w); if (d < near || d > far) continue; let q = rngd(w) || w.def.kite || w.def.heal ? 3 : 0, c = 0;
      for (const o of B.units) if (o !== w && o !== v && o.alive && !o.gone && o.team === w.team && !flying(o) && Math.hypot(o.x - w.x, o.y - w.y) < 22 + o.rad) c++;
      if (c >= 3 && d < 110 + u.rad) q += 1 + Math.min(4, c) * 0.4; if (!q) continue; // (a lone fighter further off isn't worth it)
      if (Math.sign(w.x - u.x) !== u.grab.face) q -= 0.8; q -= d / far; if (q > bs) { bs = q; best = w; } }
    return best && { x: best.x, y: best.y, u: best }; }
  // A GREAT FLYER CARRIES IT OFF (user, 27 Dec: "creatures that fly and are big enough can do this to drop units onto others for an AOE attack"): on the wing it doesn't shake its prey but climbs with it and lets go over the others:
  // whoever it falls on is hurt and dazed, too. (Only with somebody there for it to fall on; the Roc's and the Giant Eagle's own snatch, below, does it any time)
  const LIFTERS = new Set(['red_dragon', 'white_dragon', 'green_dragon', 'blue_dragon', 'black_dragon', 'wyvern', 'wyvern_rider', 'chimera', 'skeleton_dragon', 'roc', 'giant_eagle']);
  const lifts = (u, v) => LIFTERS.has(u.def.id) && winged(u) && u.aloft && !(u.grounded > 0) && !flying(v) && !T.ship && enemiesOf(u).some((w) => w !== v && !w.gone && !flying(w) && dist(v, w) < 90);
  // THE HAND GOES OUT TO HIM (user, 27 Dec: "Make it so when a unit is grabbed, flying especially, they don't magnet to the units hand, but are physically snagged and grabbed"): u.rch. Nobody is held before the fist is where he is.
  // It steps up to him with its arm out (up, to a flyer), picks the height its hand has to have (G.HANDS, js/reach.js: where the fist is in each picture of the reach, seen from each side), and closes on him when his body is
  // there: by whatever it has got hold of, a leg, a shoulder, a wing's root, and there he stays held (g.hx, g.up: js/props.js prey). Then it pulls. He flies on meanwhile: if he gets out of its way, it has snatched at the air
  const RCH = G.REACHING = G.REACHING || { air: 0.24, ground: 0.14, late: 0.34, fast: [240, 170], wait: 0.14, tug: [0.09, 0.05], pull: [0.24, 0.17], again: 1.4, step: { from: [15, 9], near: 6, k: 4, pace: [88, 150], max: 0.8 } }; // (air, ground: how long the arm takes to get there; late: how much longer it goes after him; fast: how quick its step is, px a second; tug: he pulls one way, it the other; pull: how long it takes to draw him in)
  // (step: user, 28 Dec: "Make it so that when creatures grab others, if they have to move a far distance to grab them, it doesnt just look like theyre sliding up to them, but they actually step towards and grab": further than from[in the air, on the ground] px
  // from where its hand would close on him, it first walks up (Z.go), on its own legs and in a hurry: k x its speed, within pace; near: then the hand goes out. After max seconds it lets him be and strikes as ever)
  const HANDQ = [0, 0.1, 0.2, 0.3, 0.5, 0.7], HROW = [[1, 1], [2, 1], [3, 1], [2, -1], [1, -1], [4, -1], [5, 1], [4, 1]], HTURN = Math.PI / 4;
  const handTab = (u) => { if (u._hdS === u.spr) return u._hd; u._hdS = u.spr; const s = u.spr && u.spr.walk && u.spr.walk[0] && u.spr.walk[0]._src, t = s && G.HANDS && (G.HANDS[s.key + ':' + s.tier] || G.HANDS[s.key]); return (u._hd = t ? { t, k: u.spr.h / t[0] } : null); };
  // the fist at q of the reach, looking way w (0 .. 7, clockwise from the right): px from its feet, { x, y: on the field, z: up }
  function handAt(u, w, q) { const H = handTab(u), [r, s] = HROW[w & 7], L = H.t[r], e = H.t[1], k = H.k * (u.elderK || 1); let i = 0; while (i < 4 && HANDQ[i + 1] < q) i++; const f = clamp1((q - HANDQ[i]) / (HANDQ[i + 1] - HANDQ[i]), 0, 1), at = (T2, j) => T2[i * 2 + j] + (T2[i * 2 + 2 + j] - T2[i * 2 + j]) * f, z = at(e, 1); return { x: at(L, 0) * s * k, y: (z - at(L, 1)) * k, z: z * k }; }
  const gripUp = (u, v) => { const b = G.bodyOf(v.def, v.spr), h = v.spr.h, r = clamp1(Math.round((u.rad || 8) * 0.24), 2, 5); return b !== 'biped' && b !== 'bones' ? 0.66 : h < r * 4.4 ? 0.3 : h < r * 6.5 ? 0.5 : 0.6; }; // (how far up his body it is after)
  function handQ(u, w, v) { const want = v.alt + v.z + v.spr.h * gripUp(u, v) - (u.alt || 0); let b = 0, bd = 1e9; for (let q = 0; q <= 0.701; q += 0.05) { const d = Math.abs(handAt(u, w, q).z - want); if (d < bd - 0.5) { bd = d; b = q; } } return Math.round(b * 20) / 20; }
  const plainAt = (u, face) => { const jaws = G.bodyOf(u.def, u.spr) === 'quad' && !(G.Props && G.Props.canLift(u)) && u.def.id !== 'war_elephant', jw = jaws ? jawsAt(u) : null; return { x: face * (jw ? jw[0] : jaws ? u.rad * 1.05 + 5 : u.spr.h * 0.52), y: 0.6, z: 0 }; }; // (where he is taken by one with jaws, or whose hand nobody has measured: grabTick)
  function reachFor(u, v, p, at) { // false: it has no such hand (jaws, talons, or its own way): startGrab, as it is
    if (u.rch || u.grab || (u.alt || 0) > 6) return false; const plain = !handTab(u) || (G.bodyOf(u.def, u.spr) === 'quad' && !(G.Props && G.Props.canLift(u)) && u.def.id !== 'war_elephant');
    if (plain) { // these only walk up to him; then it is startGrab's
      const f = Math.sign(v.x - u.x) || u.face, h = plainAt(u, f); if (u.def.rooted || u.aloft || u.def.holeFight || u.pin || Math.hypot(v.x - h.x - u.x, v.y - h.y - u.y) <= RCH.step.from[1]) return false; const a = Math.atan2((v.y - u.y) * 1.5, v.x - u.x), w = ((Math.round(a / HTURN) % 8) + 8) % 8;
      u.rch = { plain: 1, go: 1, gt: 0, v, p: { dmg: p.dmg, crit: p.crit }, at: at || null, t: 0, w, air: v.alt + v.z > 6, q: 0, q1: 0, dur: 0.1, look: { grab: 1, alive: true, x: v.x, y: v.y } }; u.pend = null; u.swing = 0; u.atkVar = null; return true; }
    const air = v.alt + v.z > 6, dx = v.x - u.x, dy = v.y - u.y, w = ((Math.round(Math.atan2(dy * 1.5, Math.abs(dx) < 1 ? u.face : dx) / HTURN) % 8) + 8) % 8, a = w * HTURN;
    u.rch = { v, p: { dmg: p.dmg, crit: p.crit }, at: at || null, t: 0, w, air, q: 0, dur: air ? RCH.air : RCH.ground, look: { grab: 1, alive: true, x: u.x + Math.cos(a) * 60, y: u.y + Math.sin(a) * 40 } }; u.rch.q1 = handQ(u, w, v); { const h = handAt(u, w, u.rch.q1); if (Math.hypot(v.x - h.x - u.x, v.y - h.y - u.y) > RCH.step.from[air ? 0 : 1] && !u.def.rooted) { u.rch.go = 1; u.rch.gt = 0; } }
    u.pend = null; u.swing = 0; u.atkVar = null; if (!air && !u.rch.go) v.stun = Math.max(v.stun || 0, 0.22); if (G.Hold && G.Hold.ahead) G.Hold.ahead(u); return true; }
  const lookOn = (u, w, L, dt) => { const a = w * HTURN, m = u._mo; L.x = u.x + Math.cos(a) * 60; L.y = u.y + Math.sin(a) * 40; u._look = L; u._eyes = B.time + 0.1; if (Math.abs(Math.cos(a)) > 0.1) u.face = Math.sign(Math.cos(a)); if (m && m.th != null) { const d = Math.atan2(Math.sin(a - m.th), Math.cos(a - m.th)); m.th += clamp1(d, -17 * dt, 17 * dt); m.om = 0; } }; // (it keeps its face to him; js/motion.js heading)
  function handTick(u, dt) {
    const Z = u.rch, v = Z.v, air = Z.air ? 0 : 1, off = !v.alive || v.gone || v.held || v.swallowed || v.team === u.team;
    u.atkT = Math.max(u.atkT - (Z.go ? dt : 0), 0.3); /* (the way there counts as rest: a far grab costs it no strength) */ u.swing = 0; if (off) { u.rch = null; return; }
    if (Z.go) { // on its way to him
      const S1 = RCH.step, a = Math.atan2((v.y - u.y) * 1.5, Math.abs(v.x - u.x) < 1 ? u.face : v.x - u.x), da = Math.atan2(Math.sin(a - Z.w * HTURN), Math.cos(a - Z.w * HTURN)); Z.gt += dt; if (Math.abs(da) > 0.52) Z.w = ((Math.round(a / HTURN) % 8) + 8) % 8; Z.air = v.alt + v.z > 6; if (!Z.plain) Z.q1 = handQ(u, Z.w, v); lookOn(u, Z.w, Z.look, dt);
      const h = Z.plain ? plainAt(u, Math.sign(v.x - u.x) || u.face) : handAt(u, Z.w, Z.q1), pace = clamp1(u.speed * buff(u, 'spd') * slowed(u) * S1.k, S1.pace[0], S1.pace[1]), ld = Z.air ? 0.2 : 0.08, dx = v.x + (v.mvx || 0) * ld - h.x - u.x, dy = v.y + (v.mvy || 0) * ld - h.y - u.y, d = Math.hypot(dx, dy);
      if (Z.plain && (d <= S1.near || (Z.gt > S1.max && d < 18))) { u.rch = null; startGrab(u, v, Z.p); const g = u.grab; if (g && g.v === v && Z.at) { g.swarm = Z.at; g.hold = 0.08; g.spike = false; g.tear = 0; } return; }
      if (d <= S1.near || (Z.gt > S1.max && d < 14)) { Z.go = 0; Z.t = 0; Z.dur = Z.air ? RCH.air : RCH.ground; if (!Z.air) v.stun = Math.max(v.stun || 0, 0.22); }
      else if (Z.gt > S1.max) { u.rch = null; if (Z.air) u._plkOff = B.time + RCH.again; else { u.grabCD = Math.max(u.grabCD || 0, RCH.again); u.atkT = 0.05; } return; }
      else { const m = Math.min(d, pace * Math.min(1, 0.5 + Z.gt * 5) * dt); u.x += dx / d * m; u.y += dy / d * m; u.moving = true; clampU(u); return; } }
    Z.t += dt;
    const k = clamp1(Z.t / Z.dur, 0, 1), q1 = handQ(u, Z.w, v); if (Math.abs(q1 - Z.q1) > (k > 0.5 ? 0.09 : 0.01)) Z.q1 = q1; Z.q = Z.q1 * ease2(k); lookOn(u, Z.w, Z.look, dt);
    const h = handAt(u, Z.w, Z.q1), lead = Math.min(0.12, Math.max(dt, Z.dur - Z.t)), tx = v.x + (v.mvx || 0) * lead - h.x, ty = v.y + (v.mvy || 0) * lead - h.y, dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy);
    if (d > 0.5) { const m = Math.min(d, clamp1(d / Math.max(0.05, Z.dur - Z.t), 40, RCH.fast[air]) * dt); u.x += dx / d * m; u.y += dy / d * m; u.moving = d > 2; clampU(u); }
    const gx = u.x + h.x - v.x, gy = u.y + h.y - v.y, gz = h.z + (u.alt || 0) - v.alt - v.z, r = Math.max(4, v.rad * 0.65), e8 = u._e8, seen = u._e8n == null || (e8 && e8.hold && e8.hold.h.n === 'grab') || Z.t > Z.dur + RCH.wait; // (seen: the picture of its arm out there is up, too)
    const by = gz > -5 && gz < v.spr.h + (Z.air ? 4 : 13), on = k >= 1 && by && Math.abs(gx) <= r && Math.abs(gy) <= r * 0.8 + 1, late = Z.t > Z.dur + RCH.late;
    if ((on && seen) || (late && !Z.air && by && Math.hypot(gx, gy) < 16)) { u.rch = null; startGrab(u, v, Z.p); const g = u.grab; if (!g || g.v !== v || g.jaws || g.carry) return;
      g.w = Z.w; g.look = Z.look; g.q0 = g.q = Z.q1; g.hx = clamp1(gx, -r, r); g.hy = gy; g.up = g.up0 = clamp1(gz / Math.max(8, v.spr.h), 0.12, 1.6); g.yo = v.y - u.y - 0.6; if (Z.at) { g.swarm = Z.at; g.hold = 0.08; g.spike = false; g.tear = 0; }
      v.hitStop = Math.max(v.hitStop || 0, 0.04); FX.dust(v.x, v.y - v.z - v.spr.h * 0.4, Z.air ? 5 : 3); B.shake = Math.max(B.shake || 0, u.big ? 2.5 : 1.5); return; }
    if (late) { u.rch = null; if (Z.air) { u._plkOff = B.time + RCH.again; S.play('swish'); } else { u.grabCD = Math.max(u.grabCD || 0, RCH.again); if (reachDist(u, v) < u.range + u.rad + v.rad + 12) { const eff = damage(u, v, Z.p.dmg, { crit: Z.p.crit, type: u.def.dmgType, blow: 1 }); onBasicHit(u, v, eff); } } } // (a flyer it has missed; one on the ground takes the blow after all)
  }
  function startGrab(u, v, p) {
    if (lifts(u, v) && canSnatch(u, v, true)) { u.snatch = { v, o: { h: 50 + u.rad * 0.6, mul: 0.8, splash: true, medium: true }, t: 0 }; u.grabCD = (u.def.grabCd || 6) + R() * 4; S.play('roar'); return; } // (a great flyer comes down on him with its claws: snatchTick)
    const g = { by: u, v, t: 0, ph: 'lift', lone: !!u.solo && lonely(v), face: Math.sign(v.x - u.x) || u.face, dmg: p.dmg, crit: p.crit, z0: v.z, x: v.x - u.x, z: v.z, x0: v.x - u.x, y0: v.y - u.y,
      jaws: G.bodyOf(u.def, u.spr) === 'quad' && !(G.Props && G.Props.canLift(u)) && u.def.id !== 'war_elephant', hold: /* (the elephant: in its trunk) */ (0.5 + R() * 0.25) * (u.def.grabQuick || 1) };
    if (v.alt + v.z > 6) { g.air = 1; g.z0 = g.z = v.alt + v.z; v.z = g.z0; v.alt = 0; v.aloft = false; v.sw = v.tk = null; v.grounded = Math.max(v.grounded || 0, G.PLUCK.lie); } // (out of the air: it stays down a moment once let go)
    g.spike = grabSpikes(u, v, g.dmg, g.crit); if (!g.jaws && v.def.fly && winged(v) && (g.spike || tears(u, v))) { if (!g.spike) g.dmg *= G.TEAR.mul; g.tear = 1; g.spike = true; g.hold = G.TEAR.hold; u._tearOff = B.time + G.TEAR.every + R(); }
    g.vx = v.x; g.vy = v.y; g.yo = v.y - u.y - 0.6; u.grab = g; v.held = g; v.pend = null; v.channel = null; v.swing = 0; v.vx = v.vy = v.vz = 0;
    if (!g.jaws && G.Hold && G.Hold.ahead) { G.Hold.ahead(u); const to = g.spike || g.tear ? null : g.swarm || throwTarget(u, v); if (to && G.Hold.throwAhead) G.Hold.throwAhead(u, g.w == null && !handTab(u) ? null : wayTo(u, to)); } // (he will most likely be thrown: those pictures, too)
    u.grabCD = G.GRAB_DEBUG ? 1.5 : (u.def.grabCd || 6) + R() * 4; u.face = g.face; S.play(g.jaws ? 'roar' : 'hit'); FX.text(u.x, u.y - (u.alt || 0) - u.spr.h - 16, g.jaws ? 'SNATCHED!' : 'GRABBED!', '#ffb070', 0.9);
  }
  // THROWN (user, 30 Dec: "Ensure that when units are thrown, there is some sort of animation that matches. I saw the fire giant kind of just lightly lob a unit rather than throw it"): back over the shoulder with him, the longer the
  // bigger the one who throws (G.FLING.wind), and round with the whole body (whip): js/props.js POSE.fling, H.trail. What the wind-up takes is made up for in the air: he flies flat and fast, and is there about when he always was; he hits as hard as he did
  G.FLING = G.FLING || { wind: [0.21, 0.0026, 0.26, 0.46], whip: [0.075, 0.0005, 0.09, 0.13], less: 0.11, fast: 430, least: 0.28, down: -70, lie: 0.26, up: 0.3 }; // (wind, whip: seconds, + per px of his height, at least, at most; less: how much sooner he is down than he used to be; fast: px a second, at most; down: no steeper than this, px a second; lie, up: how long he lies where he fell, and takes to get up: js/motion.js)
  const wayTo = (u, p) => ((Math.round(Math.atan2((p.y - u.y) * 1.5, Math.abs(p.x - u.x) < 1 ? u.face : p.x - u.x) / HTURN) % 8) + 8) % 8;
  function windUp(u, g) { // it has made up its mind: he is to be thrown at g.at (or g.swarm); g.zo: how high he was let go of when he was only lobbed
    const F = G.FLING, H = u.spr.h, to = g.swarm || g.at, k = g.jaws || u.def.id === 'war_elephant' ? 0.8 : 1; g.W = clamp1(F.wind[0] + H * F.wind[1], F.wind[2], F.wind[3]) * k; g.K = clamp1(F.whip[0] + H * F.whip[1], F.whip[2], F.whip[3]); g.fx = g.x; g.fz = g.z; g.fy = g.yo || 0;
    if (g.w != null && to) { const w = wayTo(u, to); if (HROW[w][1] !== HROW[g.w][1]) g.hx = -g.hx; g.w = w; } if (to) g.face = u.face = Math.sign(to.x - u.x) || g.face; if (!u.def.rooted && u.alt < 4) S.play('swish', { pitch: -6, vol: 0.35 }); }
  // where he is meanwhile, t seconds into it: round the shoulder at the end of an arm, a = 0 straight ahead, over the top, and as far as 2.3 behind; -> set in g
  function armRound(u, g) { const H = u.spr.h, v = g.v, t = g.t, b = clamp1((t - g.W) / g.K, 0, 1), back = ease2(clamp1(t / (g.W * 0.8), 0, 1)); if (u.def.id === 'war_elephant') { const th = g.w * HTURN, k = ease2(clamp1(t / (g.W * 0.45), 0, 1)), f = H * (0.44 + 0.14 * b); g.x = g.fx + (Math.cos(th) * f - g.fx) * k; g.yo = g.fy + (Math.sin(th) * f * 0.34 - 0.6 - g.fy) * k; g.z = g.fz + (H * (1 - 0.06 * b) - g.up * v.spr.h - g.fz) * k; return; } // (its trunk goes straight up with him, and comes down forward: he leaves it at the top)
    const a = 2.3 * (b > 0 ? 1 - b * b * 0.72 : back), sh = b > 0 ? -0.1 + 0.26 * b : -0.1 * back, f = H * (sh + 0.42 * Math.cos(a)), z = H * (0.74 - 0.05 * back + 0.42 * Math.sin(a)), th = g.w != null ? g.w * HTURN : g.face > 0 ? 0 : Math.PI, k = clamp1(t / 0.1, 0, 1);
    g.x = g.fx + (Math.cos(th) * f - (g.hx || 0) - g.fx) * k; g.yo = g.fy + (Math.sin(th) * f * 0.34 - 0.6 - g.fy) * k; g.z = Math.max(0, g.fz + ((u.alt || 0) + z - (g.up == null ? 0.6 : g.up) * v.spr.h - g.fz) * k); }
  function dropHeld(v) { const g = v.held; if (!g) return; if (g.many) g.many.lose(g); else if (g.by && g.by.grab === g) g.by.grab = null; v.held = null; v.z = Math.max(v.z, 1); v.vz = 30; v.vx = 0; v.stun = Math.max(v.stun, 0.4);
    if (g.carry) { v.status.helpless = 0; if (v.z > 8) { v.vz = 0; v.fall = { by: g.by, h: v.z, mul: (g.carry.mul || 1) * 0.8, splash: false }; v.stun = Math.max(v.stun, 0.8); } } } // a carried victim let go early still falls
  function heldTick(v, dt) { // the victim dangles from the grabber's hand (or jaws), kicking; it drops if the grabber is stopped
    const g = v.held, u = g.by;
    if (!u || !u.alive || u.grab !== (g.many || g) || u.stun > 0 || u.status.frozen > 0 || u.charm || u.swallowed || u.gone || u.grounded > 0 || u.z > 3) { dropHeld(v); return true; }
    if (g.many) g.many.at(g); /* (one of several: js/units/fourarm.js) */ v.x = u.x + g.x; v.y = u.y + 0.6 + (g.yo != null ? g.yo : g.air && g.ph === 'lift' && g.t < G.PLUCK.up0 ? g.y0 : 0); v.z = Math.max(0, g.z); v.alt = 0; v.vx = v.vy = v.vz = 0; clampU(v);
    v.moving = true; v.flash = Math.max(0, v.flash - dt); v.anim += dt * 9; if (v._anR != null) v._anR += dt * 9; v.face = -g.face; v.swing = 0; v.pend = null;
    return false;
  }
  const jawsAt = (u) => { if (MAWS.has(u.def.id)) return [u.spr.h * 0.42, u.spr.h * 0.97]; /* (the head it holds things with, drawn back: hydraLive grip) */ const f = u.spr.atk && u.spr.atk[1], k = f && f.face; return k ? [k.x - f.ax + (k.r || 5) * 0.78, f.ay - k.y - (k.r || 5) * 0.42] : null; }; // where the bite is, from the sprite: ahead of the feet, up from the ground
  // TORN APART (user, 26 Dec: "If the unit is able to grab the flying unit, and it's normal attack would overkill the flying creature, then it's able to tear it wing-from-wing in one motion and drop it on the ground"): a flyer in
  // the hand of a great one whose blow would kill it several times over isn't shaken and slammed: both hands take hold of its wings, and pull. rip: seconds till it gives way; pull: how long the arms take to fly apart; end: till he lets the wings drop
  G.TEAR = G.TEAR || { over: 0.8 /* (its blow must be worth this much of what health it has left) */, mul: 1.35 /* (how much harder the tearing is than that blow) */, every: 1.6 /* (seconds before the next: a creature that would die of it is worth letting go of anything else) */, by: 0.85 /* (how often it takes hold of one within reach on the ground, in place of its plain blow) */, hold: 0.18, rip: 0.22, pull: 0.16, let: 0.46, end: 0.66 }; // (user, 27 Dec: "Make the grab and rip wings off animation look a bit smoother, as it can be a little abrupt. Keep it a similar speed though": let: when his hands open and his arms sink, js/props.js torn)
  // (user, 28 Dec: "the wing animaton rip looks great from the view when the larger creature is facing downward, but sideways it is a little mashed together looking": seen from the side both fists are one behind the other. So he turns as he draws it in: to you, or, were he
  // looking up the field, quite away from you)
  function tearTurn(u, g, dt) { if (g.tw == null) { g.tw = (g.w != null ? g.w >= 5 : u._e8n && u._e8n[0] === 'n') ? 6 : 2; if (!g.look) g.look = {}; } lookOn(u, g.tw, g.look, dt); }
  function rip(u, g) { const v = g.v, back = v.revives && v.revives.length; /* (user, 28 Dec: "Ensure that if a Phoenix gets it's wings ripped off, that it is still able to revive": what bursts between his fists is the bird; it rises from its ash as after any other death, and the wings he holds burn up) */ g.ripped = 1; v.held = null; v.x = u.x + g.face * u.rad * 0.6; v.y = u.y + 1; v.z = 0; v.alt = 0; clampU(v); const z = (u.alt || 0) + u.spr.h * 0.62; if (back) v.alt = Math.min(34, z * 0.8); for (const s of [-1, 1]) FX.blood(v.x + s * 5, v.y, z, 9, s, v); if (T.bleed) for (let i = 0; i < 4; i++) T.bleed(v.x + (i - 1.5) * 5, v.y + (i % 2) * 3, 0.35, G.stainOf(v.def));
    B.shake = Math.max(B.shake || 0, u.big ? 6 : 4); S.play('splat'); const n0 = (B.dying || (B.dying = [])).length, id0 = v.def.id, eff = damage(u, v, g.dmg, { crit: g.crit, type: u.def.dmgType, vanish: back ? 0 : 1, pierce: g.spike, solo: g.lone }); onBasicHit(u, v, eff); if (back && v.alive && v.revives.length < back) { g.reb = g.torn = 1; u.grab = g; FX.text(u.x, u.y - (u.alt || 0) - u.spr.h - 18, 'TORN APART!', '#ff8a6a', 1.2); return; } if (v.alive && v.def.id !== id0) for (let i = n0; i < B.dying.length; i++) B.dying[i].hs = 1; /* (a rider falls clear of it: the bird is torn, so its body isn't seen to fall too) */ else if (v.alive) { g.torn = 0; u.grab = null; v.z = 6; v.vz = 0; v.stun = Math.max(v.stun || 0, 0.8); return; } g.torn = 1; u.grab = g; FX.text(u.x, u.y - (u.alt || 0) - u.spr.h - 18, 'TORN APART!', '#ff8a6a', 1.2); }
  // what is seen of it (js/props.js: the hands): the flyer with its wings spread between the fists; a wing left in each; the rest of it drops, and the wings after it
  function tearFx(u, g) { if (!B.iconHits) return; const v = g.v, K = G.TEAR, s0 = v.spr.walk && v.spr.walk[0] && v.spr.walk[0]._src, E = G.Eight; let f = null; try { f = s0 && E && E.has && E.has(s0.key) ? E.frame(s0.key, s0.tier, 's', Object.assign({ fly: 1, W: 0.25, D: 0, L: 0 }, /knight|hawk|rider/.test(s0.key) ? { noRider: 1 } : null)) : null; } catch (e) { f = null; } if (!f || !f.c) f = (v.spr.fly && v.spr.fly[0]) || (v.spr.walk && v.spr.walk[0]); if (!f || !f.c) return;
    const w = f.c.width, h = f.c.height, ax = Math.round(f.ax), hb = Math.max(3, Math.min(Math.round(w * 0.17), Math.round(v.rad * 0.75))), my = Math.round(f.ay - (f.h || v.spr.h) * 0.6), red = G.bloodOf(v.def), src = f.c.getContext('2d').getImageData(0, 0, w, h).data;
    const cut = (x0, x1, l, r) => { x0 = Math.max(0, x0); x1 = Math.min(w, x1); const W = Math.max(1, x1 - x0), c = document.createElement('canvas'); c.width = W; c.height = h; const c2 = c.getContext('2d'), im = c2.createImageData(W, h), D = im.data, rag = (y, k) => (Math.abs(Math.sin(y * 12.9898 + k * 78.2) * 43758.5) % 1) * 3 | 0, hx = (q) => [1, 3, 5].map((i) => parseInt(q.slice(i, i + 2), 16)), c0 = hx(red[0] || '#8a1a1a'), c1 = hx(red[1] || red[0] || '#b02a2a'); for (let y = 0; y < h; y++) { const a = l ? rag(y, 1) : 0, b = W - (r ? rag(y, 2) : 0); for (let x = a; x < b; x++) { const i = (y * w + x + x0) * 4, j = (y * W + x) * 4; if (src[i + 3] < 100) continue; const e = (l && x - a < 2) || (r && b - 1 - x < 2) ? ((x + y) & 1 ? c0 : c1) : null; D[j] = e ? e[0] : src[i]; D[j + 1] = e ? e[1] : src[i + 1]; D[j + 2] = e ? e[2] : src[i + 2]; D[j + 3] = 255; } } c2.putImageData(im, 0, 0); return c; };
    const WL = cut(0, ax - hb + 1, 0, 1), WR = cut(ax + hb - 1, w, 1, 0), BD = cut(ax - hb - 1, ax + hb + 1, 1, 1), G0 = u.y + 2, at = [null, null], land = [0, 0, 0], fire = (x, y) => FX.idly(() => { for (let i = 0; i < 3; i++) FX.fireBit(x + (Math.random() - 0.5) * w * 0.3, u.y + 1, Math.max(2, u.y - y + (Math.random() - 0.5) * h * 0.4), 2); }), off = [null, null], away = g.tw === 6, S0 = u._e8s || u.face, sf = v._pyF; let last = null, body = null, R0 = 0, k0 = 0;
    // where a fist closes on a wing, k px out from its middle: on the arm of the wing, along its leading edge (a straight line through the tops of the columns out there)
    const far = Math.max(hb + 2, Math.round(Math.min(ax, w - ax) * 0.62)), edge = (() => { let n = 0, sx = 0, sy = 0, xx = 0, xy = 0; for (const s of [-1, 1]) for (let k = hb + 1; k <= far; k++) { const x = ax + s * k; for (let y = 0; y < h - 3; y++) if (src[(y * w + x) * 4 + 3] > 100 && src[((y + 2) * w + x) * 4 + 3] > 100) { n++; sx += k; sy += y; xx += k * k; xy += k * y; break; } } if (n < 4) return () => my; const m = (n * xy - sx * sy) / Math.max(1, n * xx - sx * sx), b = (sy - m * sx) / n, up = Math.max(2, Math.round(h * 0.06)); return (k) => Math.round(b + m * k) + up; })(), hold = (a, b) => Math.max(hb + 1, Math.min(far, (b[0] - a[0]) / 2));
    const hands = () => { const e = u._e8, q = e && e.grip, s = u._e8s || u.face, y0 = u.y - (u.alt || 0) - (u.z || 0); let a = q && q.L ? [u.x + s * q.L[0], y0 + q.L[1]] : [u.x + u.face * 6, y0 - u.spr.h * 0.6], b = q && q.R ? [u.x + s * q.R[0], y0 + q.R[1]] : [u.x + u.face * 20, y0 - u.spr.h * 0.6]; return a[0] <= b[0] ? [a, b] : [b, a]; };
    const lay = (c, x, y, rot, i) => { land[i] = 1; const q = Math.abs(rot) > 0.8 ? document.createElement('canvas') : c; if (q !== c) { q.width = c.height; q.height = c.width; const g2 = q.getContext('2d'); g2.translate(rot > 0 ? c.height : 0, rot > 0 ? 0 : c.width); g2.rotate(rot > 0 ? Math.PI / 2 : -Math.PI / 2); g2.drawImage(c, 0, 0); } B.decals.push({ k: 'dead', r: { c: q, ox: -(q.width >> 1), oy: -(q.height >> 1) }, x: Math.round(x), y: Math.round(y), face: 1 }); FX.dust(x, G0, 3); };
    (B.sortFx || (B.sortFx = [])).push({ y: u.y + (away ? -0.6 : 0.6), done: () => land[0] && land[1] && land[2] || (!g.ripped && u.grab !== g) || (g.ripped && !g.torn), draw(c) { const sm = c.imageSmoothingEnabled, eo = (q) => 1 - Math.pow(1 - clamp1(q, 0, 1), 3); c.imageSmoothingEnabled = false;
      // drawn in from the one fist to between both of them, its wings opened as it comes; then they strain, further and further
      if (!g.ripped) { const [a, b] = hands(), e = g.ph === 'hold' ? eo(g.t / g.hold) : 1, s = g.ph === 'tear' ? clamp1(g.t / K.rip, 0, 1) : 0, L = u._e8 && u._e8.grip && u._e8.grip.L, l = L ? [u.x + (u._e8s || u.face) * L[0], u.y - (u.alt || 0) - (u.z || 0) + L[1]] : [a[0], a[1]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], sh = Math.sin(B.time * 74) * 1.7 * s * s; if (g.ph === 'tear' && !k0) k0 = hold(a, b); const kk = k0 || hold(a, b), gy = my + (edge(kk) - my) * e, wide = k0 ? Math.max(0.85, Math.min(1.4, (b[0] - a[0]) / 2 / k0)) : 1; last = [l[0] + (m[0] - l[0]) * e, l[1] + (m[1] - l[1]) * e + my - gy];
        // (first the side of it that he held out, narrower and narrower; then its front, wider and wider)
        c.save(); c.translate(Math.round(last[0] + sh), Math.round(last[1])); c.rotate((1 - e) * 0.5 * S0); if (e < 0.4 && sf && sf.c) { c.scale(-S0 * (1 - e * 1.7), 1); c.drawImage(sf.c, -Math.round(sf.ax), -Math.round(sf.ay - (sf.h || v.spr.h) * 0.6)); } else { c.scale(Math.min(1, 0.2 + 0.8 * e) * wide, 1); c.drawImage(f.c, -ax, -my); } c.restore(); }
      else { R0 = R0 || B.time; const t1 = B.time - R0, held = u.grab === g && u.alive && g.t < K.let; if (held) { const q = hands(); at[0] = q[0].slice(); at[1] = q[1].slice(); }
        if (!last) last = [u.x + u.face * 12, u.y - u.spr.h * 0.6]; if (!body) { body = [last[0], last[1]]; if (g.reb) land[2] = 1; } const by = Math.min(G0, body[1] + 190 * t1 * t1 + 10 * t1); if (!land[2]) { const r = S0 * 1.57 * Math.min(1, t1 * 3.2) * Math.min(1, t1 * 3.2) * (3 - 2 * Math.min(1, t1 * 3.2)); if (by >= G0 - 3) lay(BD, body[0], G0 - 2, S0 > 0 ? 1.57 : -1.57, 2); else { c.save(); c.translate(Math.round(body[0]), Math.round(by)); c.rotate(r); c.drawImage(BD, -(BD.width >> 1), -my); c.restore(); } }
        // (a wing in each fist: it whips out after the hand and swings to rest; let go, it sails down from just where it was)
        [WL, WR].forEach((im, i) => { if (land[i] || !at[i]) return; if (g.reb) { const q = clamp1(t1 / 0.42, 0, 1); if (q >= 1 || !held) { land[i] = 1; fire(at[i][0], at[i][1]); return; } if (!(g.fb > B.time)) { fire(at[i][0], at[i][1]); if (i) g.fb = B.time + 0.05; } c.globalAlpha = 1 - q * q; } /* (a phoenix's wing goes up in flames in his fist) */ const s = i ? 1 : -1, kk = k0 || far, px = i ? kk - hb + 1 : ax - kk, py = edge(kk), rt = 0.34 * eo(t1 / (K.pull * 1.6)) - 0.26 * Math.sin(t1 * 15) * Math.exp(-t1 * 8);
          if (held || !off[i]) { const dx = im.width / 2 - px, dy = my - py, C = Math.cos(rt), D = Math.sin(s * rt); off[i] = [at[i][0] + dx * C - dy * D, at[i][1] + dx * D + dy * C, rt, B.time]; } if (held) { c.save(); c.translate(Math.round(at[i][0]), Math.round(at[i][1])); c.rotate(s * rt); c.drawImage(im, -px, -py); c.restore(); c.globalAlpha = 1; }
          else { const o = off[i], t2 = B.time - o[3], k = Math.min(1, t2 * 3), y = o[1] + 20 * t2 + 75 * t2 * t2, x = o[0] + Math.sin(t2 * 7) * 6 * k + s * 9 * t2; if (y >= G0 + i * 2 - 2) lay(im, x, G0 + i * 3 - 3, 0, i); else { c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(s * (o[2] * (1 - 0.5 * k) + Math.sin(t2 * 6) * 0.35 * k)); c.drawImage(im, -(im.width >> 1), -my); c.restore(); } } }); }
      if (g.arms && !away && u.grab === g && G.Props) { G.Props.fistsOver(c, g.arms); g.arms = null; }
      c.imageSmoothingEnabled = sm; } }); }
  function grabTick(u, dt) {
    if (u.grab.ripped) { const g = u.grab; g.t += dt; u.face = g.face; if (g.t < G.TEAR.let) tearTurn(u, g, dt); u.swing = 0; u.atkT = Math.max(u.atkT, 0.35); if (g.t >= G.TEAR.end) u.grab = null; return; }
    const g = u.grab, v = g.v; if (g.many) { g.tick(u, g, dt); return; } if (!v.alive || v.held !== g) { u.grab = null; return; }
    if (g.eat) { g.eat(u, g, dt); return; } // (the flytrap: snapped up, tossed back and swallowed, js/units/plants2.js)
    if (g.carry) { carryTick(u, g, dt); return; } // a great bird's snatch: carried up into the sky, then dropped
    g.t += dt; u.face = g.face; u.atkT = Math.max(u.atkT, 0.35);
    const H = u.spr.h, jw = g.jaws ? jawsAt(u) : null, hd = g.jaws ? 0 : 1; let bx = g.face * (jw ? jw[0] : g.jaws ? u.rad * 1.05 + 5 : H * 0.52), bz = (u.alt || 0) + (jw ? jw[1] - v.spr.h * 0.5 : g.jaws ? H * 0.78 : H * 0.8 - v.spr.h * 0.6), up = hd ? H * 0.32 : 12;
    if (g.w != null) { // in the very fist of the picture, by what it took hold of
      if (!g.open) lookOn(u, g.w, g.look, dt); g.face = u.face; const at = (q) => { const h = handAt(u, g.w, q); return [h.x - g.hx, h.y, (u.alt || 0) + h.z - g.up * v.spr.h]; }, on = (q) => { const p = at(g.q = q); g.x = p[0]; g.z = Math.max(0, p[2]); return p; }, b = at(0.3), a = g.air ? 0 : 1; bx = b[0]; bz = Math.max(0, b[2]); up = at(0.7)[2] - b[2];
      if (g.ph === 'lift') { u.swing = 0; const e = ease2(clamp1((g.t - RCH.tug[a]) / RCH.pull[a], 0, 1)); if (g.up0 > 0.88) g.up = g.up0 + (0.88 - g.up0) * Math.min(1, g.t / 0.12); /* (a tall one's fist, just over his head: it takes him by the scruff) */ const y0 = handAt(u, g.w, g.q0).y - g.hy; const p = on(g.q0 + (0.3 - g.q0) * e); g.yo = y0 + (p[1] - g.hy * (1 - e) - y0) * e - 0.6; if (g.t < RCH.tug[a]) g.x += Math.sin(g.t * 90) * 1.2; if (g.t >= RCH.tug[a] + RCH.pull[a]) { g.ph = 'hold'; g.t = 0; } return; }
      if (g.ph === 'raise') { const k = Math.min(1, g.t / 0.16); on(0.3 + 0.4 * k); u.swing = 0.2; if (g.t >= 0.16) { g.ph = 'slam'; g.t = 0; g.sx = g.x; S.play('swish'); } return; } } // (hd: at the end of its arm, in its fist: js/props.js prey draws him there)
    if (g.open) tearTurn(u, g, dt);
    // (in the jaws themselves; js/fx.js drawPrey draws it between the teeth)
    if (g.ph === 'lift' && !(g.many) && g.vx != null && g.t < (g.air ? G.PLUCK.up0 : 0.12)) { if (hd && !g.air && u.def.fly && u.alt > 0) { if (g.a0 == null) g.a0 = u.alt; u.alt = g.a0 = Math.max(Math.min(g.a0, 1), Math.min(g.a0, u.alt) - 60 * dt); } /* (one with wings comes down to him first, and only rises when it has him) */ const dx = g.vx - bx - u.x, dy = g.vy - 0.6 - u.y, d = Math.hypot(dx, dy); if (d > 1 && !u.def.rooted) { const m = Math.min(d, (g.air ? 230 : 190) * dt); u.x += dx / d * m; u.y += dy / d * m; u.moving = true; clampU(u); } g.x = g.x0 = g.vx - u.x; g.yo = g.y0 = g.vy - u.y - 0.6; g.z = g.z0; g.top = Math.max(0, Math.min(1, (g.z0 - bz) / up)); u.swing = hd ? 0.25 : 0.1; } // the head, or the arm, goes out to him, with a lunge of the whole body: he stays where he is till it has him
    else if (g.ph === 'lift' && g.air) { const K = G.PLUCK, e = Math.max(0, Math.min(1, (g.t - K.up0) / K.down)); if (e > 0 && g.yo) g.yo = g.y0 * (1 - e); if (g.t <= dt) g.top = Math.max(0, Math.min(1, (g.z0 - bz) / up)); g.x = g.x0 + (bx - g.x0) * e; g.z = g.z0 + (bz - g.z0) * e; u.swing = 0.25; if (g.t >= K.up0 + K.down) { g.ph = 'hold'; g.t = 0; } } // (the hand goes up to where it flies, closes, and pulls it down)
    else if (g.ph === 'lift') { // then it takes him up
      const L = 0.12, e = ease2(clamp1((g.t - L) / 0.14, 0, 1)); g.x = g.x0 + (bx - g.x0) * e; g.yo = g.y0 * (1 - e); g.z = g.z0 + (bz - g.z0) * e;
      u.swing = hd ? 0.25 : 0.1; if (g.t >= L + 0.14) { g.ph = 'hold'; g.t = 0; } }
    else if (g.ph === 'hold') { // shake it like a rag doll; a flyer carries it up as it does
      g.x = bx + Math.sin(g.t * 38) * 2; g.z = bz + Math.cos(g.t * 31) * 1.5; u.swing = g.jaws ? 0.1 : 0.2; // (jaws: the bite's own frame, mouth open round the prey)
      if (u.def.fly && u.alt > 3) u.alt += dt * 14;
      if (R() < dt * 6) FX.blood(v.x, v.y, v.z + v.spr.h * 0.4, 2, g.face, v);
      if (g.tear && !g.open && g.t > 0.015) { g.open = 1; tearTurn(u, g, dt); tearFx(u, g); } if (g.tear && g.t >= g.hold) { g.ph = 'tear'; g.t = 0; S.play('roar'); return; }
      if (g.t >= g.hold) { if (!g.spike && !g.swarm) { g.at = throwTarget(u, v); if (g.at) { const f0 = g.face; g.face = u.face = Math.sign(g.at.x - u.x) || g.face; if (g.w != null && g.face !== f0) { g.w = (12 - g.w) % 8; g.hx = -g.hx; } } } g.ph = g.spike || !(g.swarm || g.at) ? 'raise' : 'throw'; g.t = 0; if (g.ph === 'throw') { g.zo = Math.max(1, bz + (hd ? up * 0.8 : 0)); windUp(u, g); } }
    } else if (g.ph === 'tear') { g.x = bx * 0.8; g.z = bz; u.swing = 0; if (g.t >= G.TEAR.rip) { rip(u, g); return; }
    } else if (g.ph === 'raise') { const k = Math.min(1, g.t / 0.16); g.x = bx * (1 - 0.3 * k); g.z = bz + up * k; u.swing = g.jaws ? 0.1 : 0.2; if (g.t >= 0.16) { g.ph = 'slam'; g.t = 0; S.play('swish'); } }
    else if (g.ph === 'slam') { const k = Math.min(1, g.t / 0.09); g.x = g.sx != null ? g.sx + (bx * 1.05 - g.sx) * k : bx * (0.7 + (hd ? 0.35 : 0.55) * k); g.z = (bz + up) * (1 - k); u.swing = 0.08; if (g.t >= 0.09) grabSlam(u, g); }
    else if (g.ph === 'throw') { // wound up, and round with it
      const b = clamp1((g.t - g.W) / g.K, 0, 1), a = ease2(clamp1(g.t / (g.W * 0.7), 0, 1)); if (hd) { armRound(u, g); u.swing = 0.2; } else { g.x = bx * (b > 0 ? 0.7 + 0.45 * b : 1 - 0.3 * a); g.z = Math.max(0, bz + (b > 0 ? 5 * (1 - b) + 4 * b : 5 * a)); }
      if (!hd || BYBLOW.has(u.def.id)) { const bw = u._blw != null ? u._blw : u.def.blow ? u.def.blow[1] : 0.13, s = b > 0 ? 0.36 + (u.def.id === 'war_elephant' ? 0.09 : 0.14) * b : 0.36 * a; u.swing = bw + (0.42 - bw) * (1 - 2 * s) + 1e-3; u.atkVar = BYBLOW.get(u.def.id) || null; if (u._mo) { u._mo.swing = u.swing; u._mo.sw0 = 0.42; } } // (jaws, and hands whose painter doesn't know a grab: head and neck drawn back, and thrown forward, as for a blow that lands when he goes)
      if (!g.stp && g.t > g.W) { g.stp = 1; if (u.alt < 4 && u.big) { const y = u.y, x = u.x + g.face * u.rad * 0.6; FX.quiet(() => FX.dust(x, y, 6)); B.shake = Math.max(B.shake || 0, 2); } } // (the foot he throws his weight on)
      if (g.t >= g.W + g.K) grabThrow(u, g); }
  }
  function grabSlam(u, g) { // driven into the ground just in front; SPIKED (g.spike), it is blown apart on impact, otherwise it lies there stunned
    const v = g.v, x = u.x + g.x, y = u.y + 1 + (g.yo || 0); u.grab = null; v.held = null; v.x = x; v.y = y; v.z = 0; v.alt = 0; clampU(v);
    B.shake = Math.max(B.shake, u.big ? 8 : 5); FX.dust(v.x, v.y, 16); B.rings.push({ x: v.x, y: v.y, r: 2, R: 18 + u.rad * 0.4, t: 0.3, c: '#e0cfa8' });
    T.crater(v.x, v.y, 4 + u.rad * 0.15); T.trample(v.x, v.y, 8, 1); S.play('thud');
    const eff = damage(u, v, g.dmg, { crit: g.crit, type: u.def.dmgType, explode: !!g.spike, solo: g.lone }); onBasicHit(u, v, eff);
    crush(v, u, G.SPIKE.k); // (user, 31 Dec: "Grabbing a unit and spiking it on the ground in front of the larger unit does aoe damage just like throwing the unit to the backline does")
    if (v.alive) { v.z = 1; v.vz = 45; v.vx = g.face * 12; v.stun = Math.max(v.stun, G.THROWN_STUN); } // (a small bounce)
    u.swing = 0.12;
  }
  // ---------- sky snatch (the Roc): swoop on a small ground enemy, carry it up helpless, drop it from a height ----------
  // o: { h: drop height, mul: fall-damage multiplier, splash: the faller crashes into its friends, again: snatch a second one, medium: bigger prey }
  const canSnatch = (u, v, medium) => !!(u && v && v.alive && !v.gone && !v.held && !v.grab && !v.swallowed && !v.big && !v.heavy && !(v.card && v.card.boss)
    && !flying(v) && v.z < 4 && !(v.invis > 0) && G.matOf(v.def) !== 'spirit' && (v.rad <= u.rad * (medium ? 0.8 : 0.6) || v.spr.h <= u.spr.h * (medium ? 0.85 : 0.65)));
  // the claws in the very picture it is seen in (f.claw: js/eight/plumage8.js, drakes.js), tipped with its body -> [x on the field, y down from its feet]
  const clawAt = (u) => { const e = u._e8, q = e && e.claw; if (!q || !G.Motion) { const c = clawOf(u); return [c[0] * u.face, c[1]]; } const c = G.Motion.xf(u, q[0], q[1] + (e.legL || 0) * 0.2, B.time, B); return [c[0] * (u._e8s || 1), c[1]]; };
  const clawOf = (u) => { let c = (u.spr.fly && u.spr.fly[0] && u.spr.fly[0].claw) || [u.rad * 0.12, -3]; if (u.aloft && u.grab && winged(u) && G.Motion) { const L = G.Wings.leg(u.spr); c = G.Motion.xf(u, c[0] - L * 0.2, c[1] + L * 0.2, B.time, B).slice(); } return c; }; // where the prey hangs, from the sprite's talons (let down to hold it, and tipped with the body)
  function snatchTick(u, dt) { // the dive: fast and low at the prey, talons first
    const s = u.snatch, v = s.v; s.t += dt; const cl = clawAt(u), aim = Math.max(2, v.z + v.spr.h * 0.86 + cl[1]);
    if (s.t > 1.6 || u.stun > 0 || u.grounded > 0 || !canSnatch(u, v, s.o.medium)) { u.snatch = null; return; }
    const x1 = v.x + (v.mvx || 0) * 0.05 - cl[0], dx = x1 - u.x, dy = v.y - 0.6 - u.y, d = Math.hypot(dx, dy) || 1; if (Math.abs(v.x - u.x) > 16) u.face = Math.sign(v.x - u.x); // (it comes down so that its claws, not its belly, are over him)
    if (d > 1) { const m = Math.min(d, (d > 26 ? 240 : 150) * dt); u.x += (dx / d) * m; u.y += (dy / d) * m; u.moving = true; clampU(u); }
    u.alt += (aim - u.alt) * Math.min(1, dt * 10); u.swing = 0.25; u.atkT = Math.max(u.atkT, 0.4); doing(u, 'in', Math.max(0, Math.min(1, 1 - d / 60)));
    if (Math.abs(dx) < Math.max(4, v.rad * 0.6) + s.t * 2 && Math.abs(dy) < Math.max(4, v.rad * 0.5) + s.t * 2 && Math.abs(u.alt - aim) < 5) { // (they close on him where he stands)
      u.snatch = null; const g = { by: u, v, t: 0, face: u.face, dmg: 0, z0: v.z, x: v.x - u.x, z: v.z, x0: v.x - u.x, y0: v.y - u.y, yo: v.y - u.y - 0.6, jaws: false, hold: 1 }; u.grab = v.held = g; v.pend = null; v.channel = null; v.swing = 0; v.vx = v.vy = v.vz = 0; u.grabCD = Math.max(u.grabCD || 0, (u.def.grabCd || 6) + R() * 4); S.play('hit'); FX.text(u.x, u.y - u.alt - u.spr.h - 16, 'GRABBED!', '#ffb070', 0.9); FX.dust(v.x, v.y, 6);
      g.carry = s.o; g.ph = 'climb'; g.a0 = u.alt; g.z0 = v.z; g.dur = 0.95 + (s.o.h || 56) / 160; g.off = [v.x - u.x - cl[0], u.alt - cl[1] - v.z - v.spr.h * 0.86, v.y - u.y - 0.6];
      v.status.helpless = 1; label(v, 'HELPLESS');
    }
  }
  function carryTick(u, g, dt) { // climbing with the prey kicking in its talons (it can't fight back), then the drop
    const v = g.v, o = g.carry; g.t += dt; u.face = g.face; u.atkT = Math.max(u.atkT, 0.45); u.swing = 0;
    const k = Math.min(1, Math.max(0, g.t - 0.07) / g.dur), e = k * k * (3 - 2 * k), H = o.h || 56; // (his weight comes on first)
    u.alt = g.a0 + (H - g.a0) * e;
    if (o.splash && !g.over) { // T2+: carries it over its friends before letting go
      const pack = enemiesOf(u).filter((w) => w !== v && !flying(w) && w.alive); if (pack.length) { pack.sort((a, b) => dist(u, a) - dist(u, b)); g.over = pack[0]; } else g.over = 1; }
    if (g.over && g.over !== 1 && g.over.alive) { const w = g.over, dx = w.x - u.x, dy = w.y - u.y, d = Math.hypot(dx, dy) || 1; if (d > 3) { const m = Math.min(d, 70 * dt); u.x += (dx / d) * m; u.y += (dy / d) * m; u.moving = true; clampU(u); } }
    const cl = clawAt(u), q = g.off || [0, 0, 0], kz = 1 - Math.min(1, g.t / 0.3), sh = Math.min(1, g.t / 0.25);
    g.x = cl[0] + q[0] * kz + Math.sin(g.t * 23) * 1.5 * sh; // dangling and kicking from the talons, held by what they closed on
    g.yo = q[2] * kz; g.z = Math.max(0, u.alt - cl[1] - v.spr.h * 0.86 - q[1] * kz + Math.cos(g.t * 19) * 0.8 * sh);
    v.status.helpless = 1;
    if (R() < dt * 3) FX.text(v.x, v.y - v.z - v.spr.h - 6, '!', '#ffd0a0', 0.8);
    if (k >= 1) { // let go
      u.grab = null; v.held = null; v.status.helpless = 0; v.x = u.x + g.x; v.z = Math.max(1, g.z); v.vz = -15; v.vx = (u.mvx || 0) * 0.2; v.vy = 0; clampU(v);
      v._imp = 0; if (!g.jaws) v._fg = G.tumble(B, v, u, { face: u.face, ma: 0.1 }, 0, 1); /* (over he goes on the way down, and lands on his face) */ v.fall = { by: u, h: Math.min(v.z, H), mul: o.mul || 1, splash: !!o.splash }; // damage keyed to the climb height
      v.stun = Math.max(v.stun, 0.8); // helpless all the way down (the fall itself), then dazed for a moment after landing
      FX.text(v.x, v.y - v.z - v.spr.h - 8, 'DROPPED!', '#ffd23a', 1.1); S.play('swish'); u.grabCD = Math.max(u.grabCD || 0, 1);
      if (o.again) u.snatchNext = { t: 0.45, o: Object.assign({}, o, { again: false }) }; // T3: wheels round for a second one
    }
  }
  function fallLand(v) { // hits the ground from the drop: damage grows with the height, friends underneath get crushed (T2+)
    const f = v.fall; v.fall = null; if (!v.alive) return;
    const src = f.by && f.by.def ? f.by : null, base = src ? src.atk : 10, dmg = base * (1 + f.h / 40) * (f.mul || 1);
    B.shake = Math.max(B.shake, 6); FX.dust(v.x, v.y, 14); if (f.splash) B.rings.push({ x: v.x, y: v.y, r: 2, R: 20, t: 0.3, c: '#e0cfa8' }); T.crater(v.x, v.y, 4); S.play('thud'); // (the shock ring only where it crushes)
    damage(src, v, dmg, { pierce: true, explode: true, solo: false });
    if (f.splash) for (const w of alliesOf(v)) if (w !== v && w.alive && !flying(w) && dist(v, w) < 16 + w.rad) { damage(src, w, dmg * 0.4, { knock: 40, solo: false }); if (w.alive) stunU(w, 0.5); }
  }
  // a THROWN unit (hurled by a giant, a fling ability, api.toss) crashes into its own side where it lands: everyone near
  // the impact takes a blow (heavier bodies hit harder) and is shoved and dazed. Only the thrown unit's side: never the thrower's
  function tossLand(v, by, imp) {
    B.rings.push({ x: v.x, y: v.y, r: 2, R: 18 + v.rad, t: 0.3, c: '#e0cfa8' }); FX.dust(v.x, v.y, 14); B.shake = Math.max(B.shake, 4); S.play('thud'); crush(v, by, Math.min(1.4, 0.7 + (imp || 0) / 300)); }
  G.SPIKE = G.SPIKE || { k: 1.3 }; // (k: how hard one who is spiked into the ground comes down among his friends, as tossLand reckons it: a throw lands with 1 to 1.4)
  function crush(v, by, k) { const src = by && by.def && by.alive ? by : null, R0 = 12 + v.rad, dmg = ((src ? src.atk * 0.45 : 6) + v.maxhp * 0.06) * k;
    for (const w of B.units) if (w !== v && w.alive && !w.gone && w.team === v.team && !flying(w) && w.z < 6 && dist(v, w) < R0 + w.rad) {
      damage(src, w, dmg, { knock: 30, solo: false }); if (w.alive) stunU(w, 0.35); }
  }
  // flatter and faster than the lob it was (vz: with what he used to go up), there as much sooner as it took to wind up, and G.FLING.less; v._imp: he comes down as hard as he did then
  function flat(v, x, y, vz, g) { const F = G.FLING, d = Math.hypot(x - v.x, y - v.y), z0 = (g && g.zo) || v.z, t0 = (vz + Math.sqrt(vz * vz + 640 * z0)) / 320, t = Math.max(Math.min(t0, F.least), d / F.fast, t0 - (g ? (g.W || 0) + (g.K || 0) - (g.jaws ? 0 : 0.1) : 0) - F.less, (F.down + Math.sqrt(F.down * F.down + 640 * v.z)) / 320); v._imp = Math.sqrt(vz * vz + 640 * z0); v.vz = 160 * t - v.z / t; v.vx = (x - v.x) / t; v.vy = (y - v.y) / t; return t; }
  function grabThrow(u, g) { // hurled at someone: takes the blow, sails, crashes into them and lies stunned (or dies in the air and falls limp)
    const v = g.v; u.grab = null; v.held = null; v.x = u.x + g.x; v.z = Math.max(1, g.z); v.vx = g.face * (85 + u.rad * 2); v.vz = 85; v.vy = (R() - 0.5) * 20; clampU(v); v.tossBy = u;
    if (g.swarm) { const vz = 60, tf = (vz + Math.sqrt(vz * vz + 640 * v.z)) / 320; v.vz = vz; v.vx = (g.swarm.x - v.x) / tf; v.vy = (g.swarm.y - v.y) / tf; flat(v, g.swarm.x, g.swarm.y, vz, g); } // a swarm throw: hurled down into the thick of its friends
    else if (g.at) { const w = g.at.u && g.at.u.alive ? g.at.u : g.at, d = Math.hypot(w.x - v.x, w.y - v.y), vz = 70 + Math.min(50, d * 0.3), tf = (vz + Math.sqrt(vz * vz + 640 * v.z)) / 320; v.vz = vz; v.vx = (w.x - v.x) / tf; v.vy = (w.y - v.y) / tf; flat(v, w.x, w.y, vz, g); }
    if (g.W) { u.atkT = Math.max(0.3, u.atkT - g.W - g.K + (g.jaws ? 0 : 0.1)); v._fg = G.tumble(B, v, u, g); if (u._look) { u._thr = u._eyes = B.time + 0.24; } } /* (the wind-up costs him no strength: it goes off his rest) */
    v.stun = Math.max(v.stun, G.THROWN_STUN); S.play('swish'); if (!g.W || !(g.jaws || BYBLOW.has(u.def.id))) u.swing = 0.12;
    const eff = damage(u, v, g.dmg, { crit: g.crit, type: u.def.dmgType, solo: g.lone && !g.swarm && !g.at }); onBasicHit(u, v, eff); if (g.W && v.alive) v.hitStop = 0; // (hurled at another: that one is hurt, too)
  }
  // ---------- what a blow that hits all around looks like ----------
  // u.aoe says how the body does it, for as long as it lasts: 'sweep' (a wide flat cut right across the front) | 'swipe' (claws raking across) |
  // 'slam' (a weapon or both fists brought down on the ground) | 'spin' (once round on the feet, the weapon held out) | 'tail' | 'stomp' (a foot).
  // u._ao { t, hit, end } is its clock: the blow lands at `hit`, and that is the middle of its 13 pictures (js/eight.js poseOf: p.aoe, p.s 0.5).
  // A sweep, a cleaving blow and an ability all go through aoe(); the painters have their poses for it (p.aoe; one that doesn't know it draws its usual blow)
G.ELDER = 0.25; // the Elder Wyrm's share of the other Dragonkind's attack and health
  G.RAY = G.RAY || { gather: 0.2, show: 0.2 }; // (def.ray, a basic attack that is a thin beam of light: how long it gathers at the staff, when it strikes, how long it is seen: js/castfx.js)
  G.WHIRL = G.WHIRL || { every: 0.2, dmg: [0.27, 0.33, 0.5], knock: 14, go: 0.4 }; // (the Berserker's whirl, 1.2s and from tier 2 on 1.6s of it: a cut every so often, x his attack; how hard it shoves; how fast he goes after them, x his speed)
  G.AOE = { wind: 0.18, // (how long an ability draws back before it lands; the sweeps have their own wind-up)
    winds: { doom: 0.4 }, // (one that takes its time over it: the Colossus's Titan Slam, js/units/giants.js BLOW.doom)
    after: { sweep: 0.26, swipe: 0.24, slam: 0.32, tailswipe: 0.32 /* (the Basilisk's: a slam in everything but the look) */, spin: 0.24, tail: 0.32, stomp: 0.34, burst: 0.42, wave: 0.42, doom: 0.6, doom2: 0.6 }, // (how long the body takes to follow through and come home)
    of: { slash: 'sweep', swipe: 'swipe', slam: 'slam', spin: 'spin', tail: 'tail' }, // (the look of each kind of swarm sweep; a def's aoeLook: its own)
    look: { wyvern_rider_orc: 'sweep' }, // (whose sweep looks otherwise than its kind: an orc on foot has no tail)
    // abilities that strike everything round one spot at one moment: kind, or (u, t) -> kind or null (this time it is something else)
    cast: { stomp: 'stomp', hum_titanslam: 'doom', gi_ogre_smash: 'slam', gi_trunk_sweep: 'sweep', gi_frost_nova: 'slam', gi_magma_slam: 'slam', u_miasma: 'spin', u_gravecleave: 'spin',
      u_dk_doom: (u, t) => (t && (u.meleeMode || dist(u, t) < 32 + (t.rad || 0) + (u.rad || 0)) ? 'spin' : null), pit_inferno: (u, t) => (t && t.alive && (u.meleeMode || dist(u, t) < 44) ? 'slam' : null),
      solar_wrath: (u) => (enemiesOf(u).some((v) => dist(u, v) < 46 + v.rad) ? 'spin' : null), gob_pistonslam: 'slam', gi_tremor: 'slam', gi_eruption: 'burst',
      // (burst: arms thrown wide as it goes out on every side; wave: both arms swept forward with the water; the mech's guns go off as its great foot comes down)
      gi_stone_slam: 'slam', gi_glacial_shell: 'burst', gi_flame_burst: 'burst', gi_tidal_wave: 'wave', econ_coinburst: 'burst', gob_broadside: 'stomp', hum_maul: 'swipe', elf_roots: 'slam' },
    turn: { spin: 0.3 }, // (how long the feet turn)
    // passives that carry each blow on to whoever stands by the target: kind, and how far from it (only a blow that will reach somebody else looks like one)
    pass: { black_orc: ['sweep', 16] } };
  function aoe(u, k, hit, after) { const end = hit + (after != null ? after : G.AOE.after[k] || 0.26); u.aoe = k; u._ao = { t: 0, hit, end }; u.swing = Math.max(0.03, end); if (u._mo && u._mo.swing >= u.swing) u._mo.swing = 0; if (!u.swingKind || u.swingKind === 'shot') u.swingKind = 'melee'; u.blockT = 0; if (G.Eight && G.Eight.aheadAoe) G.Eight.aheadAoe(u); }
  // held in it (a whirl that goes on and on: called every step)
  function aoeHold(u, k) { u.aoe = k; const a = u._ao || (u._ao = {}); a.t = a.hit = 0.1; a.end = 0.3; if (!(u.swing > 0.1)) u.swing = 0.1; }
  function aoeLand(u, k, after) { if (u.aoe !== k || !u._ao || !(u.swing > 0)) aoe(u, k, 0, after); const a = u._ao; if (a.t < a.hit) a.t = a.hit; u.swing = Math.max(u.swing, a.end - a.t); }
  function aoeTick(u, dt) { const a = u._ao; if (!a || !(u.swing > 0)) { u.aoe = null; return; } if (u.status.frozen > 0) return; a.t += dt; if (a.t >= a.hit && ((u.pend && u.pend.aoe) || (u.channel && u.channel.aoe))) a.t = a.hit - 1e-4; if (a.t >= a.end) { u.aoe = null; u.swing = 0; } } // (it never gets ahead of the blow itself)
  const aoeCast = (u, id, t) => { const k = G.AOE.cast[id]; return typeof k === 'function' ? k(u, t) : k || null; };
  // where the blow comes down: ahead of it, the way it is turned (js/motion.js), d px out
  const landAt = (u, d) => { const m = u._mo, th = m && m.spr === u.spr && m.th != null ? m.th : u.face < 0 ? Math.PI : 0; return [u.x + Math.cos(th) * d, u.y + Math.sin(th) * d * 0.62, th]; };
  Object.assign(G.AOE.cast, { gi_thunderstrike: 'call', radiant_smite: 'call', radiant_mend: 'call' }); G.AOE.after.call = 0.42; // ('call': the weapon lifted to the sky, for what comes down out of it)
  // ---------- swarm sweeps: a big melee unit mobbed by several smaller foes trades its single blow for one that hits them all ----------
  // A modest, situational option (dedicated AoE abilities stay far stronger): each sweep deals G.SWEEP.dmg of a normal
  // blow to everything it reaches and the next blow comes G.SWEEP.slow times later. What it looks like depends on the weapon:
  // blades slash a wide arc, polearms spin a full circle, clubs / hammers / heavy fists slam a shockwave into the ground,
  // claws and jaws backhand-swipe, tailed beasts (dragons, wyverns, crocodiles, hydras) whip the tail round. A grabber may
  // instead pick one small foe up and hurl it down into the others (it crashes into its friends: tossLand).
  G.SWEEP = G.SWEEP || { dmg: 0.6, slow: 1.25, min: 3, smaller: 0.8, throwP: 0.3, off: false }; // (tuned: sweep/sim.js in the work folder)
  const SW_BLADE = /sword|axe|cleaver|scimitar|falchion|blade|scythe|sickle|whip|claymore/, SW_BLUNT = /club|hammer|maul|mace|staff|flail|rock|log|tree|wand|rod/, SW_POLE = /spear|lance|trident|halberd|pike|glaive|pitchfork|fork/;
  const SW_TAIL = /dragon|wyrm|wyvern|hydra|drake|croc|turtle|chimera|skel_dragon|bonedragon/, SW_ID = { solar: 'slash', stormhoof: 'tail' };
  function sweepKind(u) {
    if (u._swD === u.def) return u._swK; u._swD = u.def; const d = u.def, w = String(d.weapon || ''), sp = String(d.sprite || '');
    let k = null;
    if (d.sweepAs) k = d.sweep;
    else if (d.noSweep || d.holeFight || d.rogue || d.passive === 'black_orc' || (d.count || 1) > 1 || !(u.big || u.heavy || (u.wrad || u.rad) >= 8 * G.SCALE)) k = null; // (the black orc already cleaves; swarms and rogues don't)
    else if (d.sweep || SW_ID[d.id]) k = d.sweep || SW_ID[d.id]; // (a def can name its own: the Solar's greatsword slashes, the storm-centaur whips its tail)
    else if (SW_TAIL.test(sp)) k = 'tail';
    else if (SW_POLE.test(w)) k = 'spin';
    else if (SW_BLADE.test(w)) k = 'slash';
    else if (SW_BLUNT.test(w)) k = 'slam';
    else k = u.heavy ? 'slam' : 'swipe'; // fists and jaws: the heavy ones pound the ground, the rest swipe
    return (u._swK = k);
  }
  // dragons and wyverns mix tail smacks into their bites and claws: about one blow in four
  const TAILER = /^(dragon_(?!turtle)|wyvern)/;
  function tailTurn(u) { if (u.charm || u.grab || !TAILER.test(u.def.sprite || '')) return false; u._tailN = (u._tailN == null ? Math.floor(u.stride) : u._tailN) + 1; return u._tailN % 4 === 0; }
  function sweepReach(u, v, k) { const dx = Math.abs(v.x - u.x), d = Math.hypot(dx, v.y - u.y); return (u._free != null && !rngd(u) ? capRange(u, v, u._free) : u.range) + u.rad + v.rad + (k === 'slam' ? 8 : k === 'tail' || k === 'spin' ? 5 : 3); }
  function sweepVictims(u, k) { // everyone the move reaches right now (a slash or swipe only in front; a spin, slam or tail all round)
    const out = [];
    for (const v of enemiesOf(u)) { if (!v.alive || v.gone || v.held || v.swallowed || flying(v) || v.alt > 6 || v.z > 8) continue;
      if (reachDist(u, v) > sweepReach(u, v, k)) continue;
      if ((k === 'slash' || k === 'swipe') && (v.x - u.x) * u.face < -u.rad * 0.35) continue;
      out.push(v); }
    return out;
  }
  G.SWEEP_WYRM = G.SWEEP_WYRM || { dmg: 0.6, slow: 1.25, min: 2 }; // (a grown dragon's tail: two of them are enough)
  const swAs = (u) => u.def.sweepAs || (grown(u) ? G.SWEEP_WYRM : G.SWEEP); // (a def's own terms for it, js/units/celestial.js planetar: { dmg, slow, min, any: foes of every size count })
  const swSmall = (u, v) => !v.big && (v.wrad || v.rad) <= (u.wrad || u.rad) * G.SWEEP.smaller;
  // at the moment of a melee swing: mobbed? then sweep (or throw one of them into the rest). Returns true if it took over.
  function sweepTry(u, t, aspd) {
    if (G.SWEEP.off || rngd(u) || (u.alt >= 6 && !(u.sw && (u.def.sweepAs || u.sw.k === 'hover'))) || u.charm || (u.sw && u.sw.k === 'pass' && !u.def.sweepAs)) return false; const k = sweepKind(u); if (!k) return false;
    const Q = swAs(u), vs = sweepVictims(u, k), small = vs.filter((v) => swSmall(u, v)); if ((Q.any ? vs : small).length < Q.min || (Q.any && !vs.includes(t))) return false;
    const p = u.pend; if (!p) return false;
    // worth it? Weigh what the sweep would take off the crowd (slower, so per second) against one full blow on the target.
    // Spreading damage that kills nothing is worse than felling them one at a time, so kills count extra
    const arm = (v) => 1 - G.armorPct(armNow(v)) / 100;
    const worth = (v, d) => { const e = d * arm(v); return Math.min(v.hp, e) + (e >= v.hp ? p.dmg * 0.6 : 0); };
    let sw = 0; for (const v of vs) sw += worth(v, p.dmg * Q.dmg);
    if (sw / Q.slow < worth(t, p.dmg) * 1.15) return false;
    // a grabber can pluck the nearest small one and hurl it into the thickest part of the crowd
    if (!Q.any && R() < G.SWEEP.throwP) { const v = small.filter((w) => canGrab(u, w)).sort((a, b) => dist(u, a) - dist(u, b))[0];
      if (v) { let best = null, bn = 1; for (const w of enemiesOf(u)) { if (w === v || !w.alive || flying(w)) continue; const n = enemiesOf(u).filter((q) => q !== v && q.alive && !flying(q) && Math.hypot(q.x - w.x, q.y - w.y) < 22).length; if (n > bn) { bn = n; best = w; } }
        if (best) { const near = enemiesOf(u).filter((q) => q !== v && q.alive && !flying(q) && Math.hypot(q.x - best.x, q.y - best.y) < 22), cx = near.reduce((a, q) => a + q.x, 0) / near.length, cy = near.reduce((a, q) => a + q.y, 0) / near.length;
          p.sweep = 'throw'; p.tgt = v; p.at = { x: cx, y: cy }; p.t = 0.08; u.atkT = aspd * G.SWEEP.slow; return true; } } }
    p.sweep = k; p.knock = k === 'slam' ? 45 : k === 'tail' ? 40 : 28; u.atkT = aspd * Q.slow; u.swingKind = 'sweep'; const look = (p.aoe = G.AOE.look[u.def.id] || u.def.aoeLook || G.AOE.of[k]);
    if (k === 'spin') { p.t = 0.17; u.spinFor = 0.3; u.spinRate = 21; u.spinTrail = 1; aoe(u, look, p.t, 0.17); } // a full turn: the polearm sweeps round
    else if (k === 'tail' && look !== 'tail') { p.t = 0.2; aoe(u, look, p.t); } // (its reach and its force are a tail's, its body has none)
    else if (k === 'tail') { p.aoe = null; p.t = u.spr.live ? 0.2 : 0.25; u.tailWhip = 0.52; u.swing = 0; } // coil, then a half turn away so the tail lashes round in front, and back (js/motion.js)
    else if (k === 'slam') { p.t = 0.2; aoe(u, look, p.t); if (look === 'tailswipe') S.play('hiss', { pitch: 2, vol: 0.45 }); } // a heavy wind-up, then down it comes
    else { p.t = 0.16; aoe(u, look, p.t); if (look === 'spin') { u.spinFor = 0.3; u.spinRate = 21; u.spinTrail = 1; } } // a wide slash / swipe: drawn back on one side, carried through to the other (the whirlwind: once round)
    return true;
  }
  // the sweep lands: everyone it reaches takes a share of the blow (the main target gets the on-hit effects)
  function sweepHit(u, p) {
    const k = p.sweep;
    if (k === 'throw') { const v = p.tgt; if (v.alive && reachDist(u, v) < u.range + u.rad + v.rad + 10 && canGrab(u, v)) { if (reachFor(u, v, p, p.at)) return true; startGrab(u, v, p); if (u.grab) { u.grab.swarm = p.at; u.grab.hold = 0.08; u.grab.spike = false; } return true; } return false; }
    const vs = sweepVictims(u, k), h = u.spr.h, look = p.aoe || k; if (p.aoe) aoeLand(u, p.aoe); B.sweeps = (B.sweeps || 0) + 1; B.sweepHits = (B.sweepHits || 0) + vs.length; // (tallies, for tuning)
    for (const v of vs) { const eff = damage(u, v, p.dmg * swAs(u).dmg, { crit: p.crit, knock: swSmall(u, v) ? p.knock : 0, type: u.def.dmgType, saved: p.saved });
      if (v === p.tgt) onBasicHit(u, v, eff); // (only the main target gets the on-hit effects and statuses: the sweep is a plain blow)
      if (k === 'slam' && v.alive && swSmall(u, v)) stunU(v, 0.3); }
    const [ax, ay, th] = landAt(u, u.rad * 0.6 + u.range * 0.5);
    (B.sweepFx || (B.sweepFx = [])).push({ k: look === 'sweep' ? 'slash' : look, x: u.x, y: u.y, face: u.face, th, sx: G.Eight && G.Eight.sxOf ? G.Eight.sxOf(u, th) : u.face, gx: ax, gy: ay, r: (u.range + u.rad + 8) * (look === 'tailswipe' ? 0.78 : 1), h: Math.min(h * 0.45, 26), t0: B.time, dur: k === 'slam' ? 0.5 : 0.32, big: u.big });
    if (k === 'slam') { B.shake = Math.max(B.shake, u.big ? 7 : 4); const tl = look === 'tailswipe'; /* (a tail that comes round: a swish and a thump, no ring bursting out of one spot; all else as ever) */ if (!tl) B.rings.push({ x: ax, y: ay, r: 3, R: u.range + u.rad + 14, t: 0.35, c: '#e8d6a8' }); FX.dust(ax, ay, 18); T.crater(ax, ay, 3 + u.rad * 0.12); T.trample(ax, ay, u.rad, 1); if (tl) S.play('swish', { pitch: -4 }); S.play('thud', tl ? { vol: 0.5 } : undefined); } // (it bursts from where the weapon came down)
    else if (k === 'tail') { FX.dust(u.x - u.face * u.rad, u.y, 12); S.play('swish'); B.shake = Math.max(B.shake, 3); }
    else S.play(u.heavy ? 'swish' : 'slash');
    if (p.crit) S.play('crit');
    return false;
  }
  function step(u, dt) {
    if (u._brm) breathLost(u);
    if (u.rch && (u.stun > 0 || u.held || u.gone || u.swallowed || u.channel || u.charm || u.z > 2 || u.vz > 0 || u.alt > 6 || u.status.frozen > 0)) u.rch = null; if (u._look && u._look.grab && !u.grab && !u.rch && !(u._thr > B.time)) u._look = null; // (stopped with its hand out)
    if (u.pullA && (u.stun > 0 || u.held || u.grab || u.gone || u.swallowed || u.channel || u.z > 2 || u.vz > 0 || u.status.frozen > 0)) { if (u.pullA.w) u.pullA.w.out = 0; u.pullA = null; } // (it lets go of the hilt)
    if (u.gone === 'lurk') return; // an ambusher still hiding in the foliage (js/ambush.js springs it)
    const ox = u.x, oy = u.y;
    if (u.grabCD > 0) u.grabCD -= dt;
    if (u.hitStop > 0) { u.hitStop -= dt; u.flash = Math.max(0, u.flash - dt); return; }
    // swallowed: digested inside the swallower, popped out if it dies
    if (u.swallowed) {
      const by = u.swallowed.by; u.x = by.x; u.y = by.y;
      if (!by.alive) { u.gone = null; u.swallowed = null; u.stun = 1; u.z = 1; u.vz = 90; u.vx = (R() - 0.5) * 80; FX.blood(u.x, u.y, 8, 10, 0, u); FX.text(u.x, u.y - 14, 'spat out!', '#ffd0a0', 1); return; }
      const sw = u.swallowed; sw.t += dt; if (sw.turn == null) sw.turn = shapeLeft(u); if (sw.turn) { if (sw.t >= INSIDE) burstOut(u, by); return; } if (sw.tick) { sw.tick(u, by, dt, damageTick); return; } /* (its own way of digesting: the flytrap, js/units/plants2.js) */ damageTick(u, u.maxhp * 0.22 * dt, by); return;
    }
    if (u.held && !heldTick(u, dt)) return; // dangling from a grabber's hand
    if (u.life != null) { u.life -= dt; if (u.life <= 0) { u.alive = false; FX.dust(u.x, u.y, 10); FX.smoke(u.x, u.y - 6); return; } }
    if (u.charm) { if (u.charm.idle) u.stun = Math.max(u.stun || 0, 0.12); const K = u.charm, W = K.own; K.t -= dt * (K.idle && K.fast ? K.fast : 1); if (W && (!W.alive || W.gone || W.charm || W.team !== K.by)) K.t = 0; /* (whoever held its strings is gone) */
      if (K.t <= 0) { if (K.idle) u.stun = Math.min(u.stun, 0.12); u.team = K.team; u.charm = null; u.tgt = null; u.retarget = 0; if (K.off) { K.off(B.api, u, K); if (!u.alive) return; } } }
    // burrowing: untargetable underground travel, then erupt
    if (u.gone === 'burrow' && u.dive) { // the wurm's dive: no tunnelling until it has poured itself into the new hole
      const dv = u.dive, P = G.WurmFx.archPath(dv), h = G.WurmFx.diveHead(dv, B.time), col = dv.col; u.atkT = Math.max(0, u.atkT - dt); // (its next bite readies on the way)
      if (!dv.inNew && h >= P.S) { dv.inNew = true; T.crater(dv.x1, dv.y1, Math.max(6, u.rad * 0.6)); FX.dust(dv.x1, dv.y1, 14); if (FX.clods) FX.clods(dv.x1, dv.y1, 16, col); S.play('thud'); B.shake = Math.max(B.shake, 4); } // head down the new hole
      if (!dv.outOld && h - dv.Lb >= 0) { dv.outOld = true; FX.dust(dv.x0, dv.y0, 10); if (FX.clods) FX.clods(dv.x0, dv.y0, 8, col); } // the tail whips out of the old one
      if (B.time - dv.t0 >= dv.dur) { u.dive = null; u.x = dv.x1; u.y = dv.y1; if (FX.clods) FX.clods(u.x, u.y, 10, col);
        u._trail = G.WurmFx.trail(T.W, T.H, T.dirtCol ? T.dirtCol() : col, T); u._trail.add(u.x, u.y); (B.groundFx || (B.groundFx = [])).push(u._trail); }
      finishStep(u, ox, oy, dt); return;
    }
    if (u.gone === 'burrow') {
      const bt = u.burrowTo, dx = bt.x - u.x, dy = bt.y - u.y, d = Math.hypot(dx, dy), sp = (u.def.holeFight ? Math.max(u.speed * 1.8, 92) : u.speed * 1.8) * dt; // (the wurm's dive already carried it a body-length on its way)
      if (d <= sp + 1 || (u.burrowT += dt) > 9) { u.x = bt.x; u.y = bt.y; if (u._trail) u._trail.add(u.x, u.y); erupt(u); } else { u.x += (dx / d) * sp; u.y += (dy / d) * sp; u.face = Math.sign(dx) || u.face; if (R() < dt * (u.def.holeFight ? 22 : 12)) FX.dust(u.x, u.y, 2); if (u._tm) { const q = u._tm; if (!q.tx || Math.hypot(u.x - q.tx[0], u.y - q.tx[1]) > 7) { q.tx = [u.x, u.y]; T.trample(u.x, u.y + 1, Math.max(3, u.rad * 0.3), 0.5); } } /* (the Thorn Mother's ridge leaves one even furrow) */ else if (R() < dt * 4) T.trample(u.x, u.y, Math.max(3, u.rad * 0.5), 0.5); if (u._trail) u._trail.add(u.x, u.y); }
      finishStep(u, ox, oy, dt); return;
    }
    if (u.gulp) { const g = u.gulp; if (!(u.status.frozen > 0)) g.t += dt; u.swing = 0; // clamped, lifted, swallowed: the gulp plays out before it does anything else
      if (!g.said && g.t >= G.WurmFx.GULP.swallow) { g.said = true; FX.text(u.x + u.face * 10, u.y - (u.spr.h || 60) - 6, 'GULP!', '#ff8a8a', 1.3); S.play('splat'); }
      if (g.t >= G.WurmFx.GULP.end) u.gulp = null; }
    u.moving = false; u.flash = Math.max(0, u.flash - dt); if (!(u.status.frozen > 0)) u.swing = Math.max(0, u.swing - dt); /* (frozen in the middle of a blow, it stays there) */ if (u.aoe) aoeTick(u, dt); if (u.flinch > 0) u.flinch -= dt; if (u.riseT > 0 && !(u.status.frozen > 0)) u.riseT -= dt;
    u.fighting = false; if (u.blockT > 0) u.blockT = Math.max(0, u.blockT - dt); if (u.blockK > 0) u.blockK = Math.max(0, u.blockK - dt / 0.16);
    { const hl = G.hurtLvl(u); if (hl >= 2 ? R() < dt * (hl >= 3 ? 3 : 1.3) : hl === 1 && G.matOf(u.def) !== 'flesh' && R() < dt * 0.45) hurtFx(u); } // (a first leaf, spark or flake already at light damage; flesh stays clean till badly hurt)
    u.buffs = u.buffs.filter((b) => (b.t -= dt) > 0);
    for (const b of u.buffs) if (b.k === 'hot') { healQ(u, b.v * u.maxhp * dt, b.by || u); if (R() < dt * 4) FX.sparkle(u.x, u.y - u.spr.h * 0.6, '#7dff8a', 1); }
    if (u.regen) healQ(u, u.regen * u.maxhp * dt, u);
    if (u.overgrowLv >= 2) { const st = u._ogX != null && Math.abs(u.x - u._ogX) + Math.abs(u.y - u._ogY) < 6 * dt; u._ogT = st ? (u._ogT || 0) + dt : 0; u._ogX = u.x; u._ogY = u.y; if (u._ogT > 0.4) healQ(u, Math.min(u.card && u.card.boss ? G.OVERGROWTH.boss : 1, u.overgrowLv >= 3 ? G.OVERGROWTH.heal3 : G.OVERGROWTH.heal) * u.maxhp * dt, u); } // Overgrowth: a Plant standing still drinks from the ground
    if (u.team === 0 && MED && u.hp < u.maxhp) { const h0 = u.hp; u.hp = Math.min(u.maxhp, u.hp + u.maxhp * MED * dt); ownHeal(u, h0); }
    if (u.invis > 0) u.invis -= dt;
    if (u.stalk > 0) u.stalk -= dt;
    if (u.after > 0) { u.after -= dt; if (u.after <= 0.2 && u.after > 0 && u.aoe !== 'stomp' && u.alt < 4 && !u.pend && !u.channel && !u.throwA && !u.grab) aoe(u, 'stomp', u.after); /* (up comes the foot again) */ if (u.after <= 0 && u.alt < 4) { if (u.aoe === 'stomp') aoeLand(u, 'stomp'); label(u, 'Aftershock'); doStomp(u, 0.7, 62); } }
    // fire
    // (user, 26 Dec: "ensure creatures standing in fire for more than 2 seconds, or a creature standing in a lava pool catch fire"): right in the flames at once; with flames anywhere under its body, a big one's most of all, after two
    // seconds; in a lava pool at once, for as long as it stands there. (The fireproof wade through lava as they please)
    if (u.alt < 4 && u.z < 2 && !B.over) { if (T.fireAt(u.x, u.y)) u.burn = Math.max(u.burn, 2.5);
      else if (T.lava && B.started && T.isLava(u.x, u.y) && resistOf(u, 'fire') < G.FIREWISE.resist) { if (!(u.burn > 0)) { S.play('sizzle'); FX.smoke(u.x, u.y); } u.burn = Math.max(u.burn, 2.5); }
      let hot = false; if (!(u.burn > 1) && T.burningCount && T.burningCount() > 0) { const rx = Math.max(4, u.rad * 0.95), ry = rx * 0.55; for (let k = 0; k < 8 && !hot; k++) hot = T.fireAt(u.x + Math.cos(k * 0.785) * rx, u.y + Math.sin(k * 0.785) * ry) || T.fireAt(u.x + Math.cos(k * 0.785) * rx * 0.5, u.y + Math.sin(k * 0.785) * ry * 0.5); }
      if (hot) { u._hotT = (u._hotT || 0) + dt; if (u._hotT > 2) { u._hotT = 0; u.burn = Math.max(u.burn, 3); } } else if (u._hotT > 0) u._hotT = Math.max(0, u._hotT - dt * 0.5); }
    if (u.burn > 0) {
      u.burn -= dt; damageTick(u, soak(u, 'fire', (STATUS.burnFlat + u.maxhp * STATUS.burnPct + (u.burnDps || 0)) * dt, u.burnSrc), u.burnSrc, 'fire'); if (u.burn <= 0) u.burnDps = 0; // burning: the fiercest damage over time
      if (R() < dt * 14) FX.fireBit(u.x + (R() - 0.5) * u.rad * 2, u.y - u.alt - R() * u.spr.h, u.z);
      if (u.alt < 4 && R() < dt * 2) T.ignite(u.x, u.y, 3, 0.5);
      if (!u.alive) return;
    }
    // other statuses
    const st = u.status;
    if (st.poison) { const p = st.poison; p.t -= dt; damageTick(u, soak(u, 'poison', p.dps * p.n * dt, p.src), p.src, 'poison'); if (R() < dt * 5) FX.mote(u.x + (R() - 0.5) * u.rad * 2, u.y, u.spr.h * (0.3 + R() * 0.5), '#7aff5a'); if (p.t <= 0) st.poison = null; if (!u.alive) return; }
    if (st.acid) { const a = st.acid; a.t -= dt; damageTick(u, soak(u, 'acid', a.dps * dt, a.src), a.src, 'acid'); if (R() < dt * 6) FX.drip(u.x + (R() - 0.5) * u.rad * 2, u.y, u.spr.h * (0.2 + R() * 0.6), '#c8ff3a'); if (a.t <= 0) st.acid = null; if (!u.alive) return; }
    if (st.frost) { st.frost.t -= dt; if (R() < dt * 3) FX.mote(u.x + (R() - 0.5) * u.rad * 2, u.y, u.spr.h * R(), '#e8f8ff'); if (st.frost.t <= 0) st.frost = null; }
    if (st.frozen > 0) st.frozen -= dt; if (st.stone > 0 && G.Stone) G.Stone.tick(B.api, u, dt);
    if (st.shock > 0) st.shock -= dt;
    if (st.jolt > 0) st.jolt -= dt;
    if (u.def.passive) runPassive(u, 'onTick', dt);
    if (!u.alive) return;
    reachTick(u);
    // physics (launched, knocked down, charging, pouncing)
    if (u.z > 0 || u.vz > 0) {
      if (u.alt < 1) { u.aloft = false; u.sw = u.tk = null; } // (knocked out of the air)
      if (u.throwA && !u.throwA.done) u.throwA = null; // knocked off its feet mid-throw
      if (u._fg) { u.moving = true; u.anim += dt * 9; if (u._anR != null) u._anR += dt * 9; } // (thrown: he kicks and flails on the way)
      u.z += u.vz * dt; u.vz -= 320 * dt; u.x += u.vx * dt; u.y += u.vy * dt; clampU(u);
      if (u.z <= 0) { const imp = u._imp || -u.vz, hard = imp > 140; u._imp = 0; if (u._fg) { if (u.tossBy || u._fg.lie) u._fg.l = B.time; else u._fg = null; } u.z = 0; u.vz = 0; u.vx *= 0.3; u.vy *= 0.3; FX.dust(u.x, u.y, hard ? 10 : 3);
        if (u.tossBy) { const by = u.tossBy; u.tossBy = null; stunU(u, G.THROWN_STUN); tossLand(u, by, imp); } // thrown: it lands on its friends, and lies there stunned
        if (hard) { damageTick(u, u.maxhp * 0.12); B.shake = Math.max(B.shake, u.big ? 8 : 2); if (u.heavy) T.crater(u.x, u.y, u.rad * 0.6); }
        if (u.fall) fallLand(u); // dropped from a great height by a Roc
        if (u.leapMul) {
          if (u.tgt && u.tgt.alive && dist(u, u.tgt) < u.range + u.rad + u.tgt.rad + 10) damage(u, u.tgt, u.atk * u.leapMul, { knock: 40 });
          const mul = u.leapMul; u.leapMul = 0;
          if (u.pounceChain > 0) { u.pounceChain--; const nx = enemiesOf(u).filter((v) => v !== u.tgt && dist(u, v) < 140 && !flying(v) && !(v.invis > 0)).sort((a, b) => a.hp - b.hp)[0]; if (nx) { label(u, 'Again!'); leap(u, nx, mul); } }
        } }
      return;
    }
    if (Math.abs(u.vx) + Math.abs(u.vy) > 1) { u.x += u.vx * dt; u.y += u.vy * dt; u._kx = u.vx * dt; u._ky = u.vy * dt; u.vx *= 0.85; u.vy *= 0.85; clampU(u); }
    if (u.stun > 0) { u.stun -= dt; if (u.throwA && !u.throwA.done) u.throwA = null; finishStep(u, ox, oy, dt); return; }
    // altitude
    if (u.grounded > 0) { u.grounded -= dt; if (u.grounded <= 0 && (u.def.fly || u.hover) && u.alive && !u.held) { FX.dust(u.x, u.y, 10); label(u, 'Takes off!'); } } // airborne again
    let want = u.grounded > 0 ? 0 : u.channel && u.channel.id === 'breath' ? (u.big ? 46 : 30) : u.hover ? u.flyAlt || 24 : 0, arate = u.flyAlt ? 3.6 : 2.5; // (flyAlt: it flies at a height of its own choosing, the Arch Mage)
    if ((u.def.fly || u.hover) && !u.airHold && !rngd(u) && u.grounded <= 0 && !u.channel) { const fw = flyWant(u); if (fw) { want = fw[0]; arate = fw[1]; } } // (hovering melee too: the Air Elemental dives to strike like any melee flyer, BALANCE-2; airHold: it stays up there, the Orc Warlock)
    else if (u.drainDip && u.grounded <= 0 && !u.channel) { const dw = dipWant(u, dt); if (dw) { want = dw[0]; arate = dw[1]; } }
    if (winged(u)) { if (flightTick(u, want, arate, dt)) { faceTo(u, u.tgt && u.tgt.alive ? u.tgt.x : u.x); u.atkT = Math.max(0, u.atkT - dt); finishStep(u, ox, oy, dt); return; } } // (gathered for the jump)
    else u.alt += (want - u.alt) * Math.min(1, dt * arate * (u.spr.fly && G.flapSurge ? G.flapSurge(u) : 1));
    if (u.channel) { channelTick(u, dt); if (u.moving) finishStep(u, ox, oy, dt); return; } // (a breath pass flies while it channels)
    if (u.grab) { grabTick(u, dt); finishStep(u, ox, oy, dt); return; }
    if (u.rch) { handTick(u, dt); finishStep(u, ox, oy, dt); return; } // (its hand is on the way to somebody)
    if (u.snatchNext && (u.snatchNext.t -= dt) <= 0) { // the second snatch (Roc T3): the nearest prey it can still lift
      const o = u.snatchNext.o; u.snatchNext = null; const v = enemiesOf(u).filter((w) => canSnatch(u, w, o.medium)).sort((a, b) => dist(u, a) - dist(u, b))[0];
      if (v) { u.snatch = { v, o, t: 0 }; label(u, 'Again!'); } }
    if (u.snatch) { snatchTick(u, dt); finishStep(u, ox, oy, dt); return; }
    if (u.throwA) { throwTick(u, dt); if (u.throwA && !u.throwA.done) { finishStep(u, ox, oy, dt); return; } } // winding up (planted); the follow-through plays while it gets on with things
    // pending melee hit (lands mid-swing)
    if (u.pend) { u.pend.t -= dt; { const p = u.pend, t = p.tgt; if (!p._dr && p.t < 0.09 && t && t.dodge && t.alive && !p.sweep && !p.land && !u.def.dmgType && reachDist(u, t) < u.range + u.rad + t.rad + 8) p._dr = dodges(t, u, u.x, u.y, false); }
     if (u.pend.t <= 0) { const p = u.pend; u.pend = null; if (p.aoe && !p.sweep) aoeLand(u, p.aoe); if (p.club && G.Props) G.Props.clubHit(B.api, u); if (p.land) p.land(p); /* (what its own move does: G.Blows) */ else if (p.sweep) { if (sweepHit(u, p)) { finishStep(u, ox, oy, dt); return; } } else if (p.tgt.alive && reachDist(u, p.tgt) < u.range + u.rad + p.tgt.rad + 8) {
      if (!p.back && p._dr !== 1 && !u.def.holeFight && canGrab(u, p.tgt) && R() < (G.GRAB_DEBUG ? 1 : tears(u, p.tgt) ? G.TEAR.by : u.def.grabP || (G.GRAB_CHANCE != null ? G.GRAB_CHANCE : 0.12))) { if (!reachFor(u, p.tgt, p)) startGrab(u, p.tgt, p); finishStep(u, ox, oy, dt); return; } // (the wurm has its own catch: it swallows)
      // the wurm catches a small victim it can kill outright and swallows it whole (no corpse); anything else it just bites
      const gulp = u.def.holeFight && G.WurmFx && G.WurmFx.drawGulp && !p.back && !p.tgt.big && !flying(p.tgt) && !p.tgt.held && (p.tgt.wrad || p.tgt.rad) <= Math.max(8, (u.wrad || u.rad) * 0.55) && !shapeLeft(p.tgt);
      const gpf = gulp ? G.unitFrame(p.tgt, B.time) : null, gtx = p.tgt.x, gty = p.tgt.y, gtf = p.tgt.face;
      const eff = damage(u, p.tgt, p.dmg, { crit: p.crit, knock: p.knock, type: u.def.dmgType, vanish: gulp, back: p.back, saved: p.saved, dr: p._dr, blow: 1 });
      if (gulp && !p.tgt.alive) { u.gulp = { t: 0, pf: gpf, dx: (gtx - u.x) * u.face, dy: gty - u.y, pface: (gtf || 1) * u.face, said: false };
        u.atkT = Math.max(u.atkT, G.WurmFx.GULP.end + 0.1); u.burrowCd = Math.max(u.burrowCd, G.WurmFx.GULP.end + 0.3); u.swing = 0; S.play('splat'); }
      onBasicHit(u, p.tgt, eff); if (u.quake && eff > 0) quakeHit(u, p.tgt);
      if (p.back) { FX.text(p.tgt.x, p.tgt.y - Math.max(26, (p.tgt.alt || 0) + (p.tgt.z || 0) + p.tgt.spr.h * 0.5 + 19), 'BACKSTAB!', '#ff4a6a', 1.3); /* (above its number, not on it) */ S.play('crit'); } else if (p.crit) S.play('crit'); } } }
    if (u.pullA && pullTick(u, dt)) { finishStep(u, ox, oy, dt); return; }
    // a weapon of its own is out of its hands: in the air, in somebody, or lying on the ground to be fetched
    if (u.arms && u.arms.out.length) {
      if (u.tgt && !(u.tgt.invis > 0) && charged(u, u.tgt, 0)) { cast(u); finishStep(u, ox, oy, dt); return; } // (its ability comes first: throwing and fetching by turns, it would never get to it)
      for (const q of u.arms.out.slice()) if (q.in) { const L = q.in.stuckW, i = L ? L.indexOf(q.w) : -1; if (i < 0) armLost(u, q); else if (!q.in.alive && !FX.standing(q.in)) { L.splice(i, 1); fallOut(q.in, q.w); } } else if (q.flying ? B.time - q.t0 > 6 : !B.items.includes(q)) armLost(u, q); else if (q.inB) follow(q); // (never seen again: it's gone)
      if (pullStart(u)) { finishStep(u, ox, oy, dt); return; }
      if (u.unarmed && !u.item) { const v = goFor(u); if (v) { u.tgt = v; u.retarget = 0.5; u._goT = B.time + 0.1; } }
      const it = u.arms.out.filter((q) => !q.flying && !q.in).sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0], far = it ? Math.hypot(it.x - u.x, it.y - u.y) : 0;
      // picked up within an arm's length (somebody may be standing on it); one it gets no nearer to for a while (behind the fence, under a crowd, over the edge) or that takes too long is
      // given up: it fights on with its fists, or picks up stones
      const near = 4 + u.rad * 0.5 + (it && it.inB ? 5 : 0); if (!it || u._fIt !== it) { u._fIt = it || null; u._fB = 1e9; u._fT = u._fN = 0; }
      if (!it) u.stoopT = 0;
      else if (u.stoopT > 0) { u.stoopT -= dt; u.vx *= 0.5; u.vy *= 0.5; if (u.stoopT <= 0 && far < near + 4) { B.items.splice(B.items.indexOf(it), 1); u.arms.out.splice(u.arms.out.indexOf(it), 1); u.arms.n++; armsSet(u); S.play('pickup'); G.THROW.stats.fetched++; } finishStep(u, ox, oy, dt); return; }
      else { // it walks over and picks it up, unless a rival is right on top of it: then it fights with its fists (or the one it has left) for now
        const rival = enemiesOf(u).filter((v) => !(v.invis > 0) && !flying(v) && !rngd(v) && reachDist(u, v) < u.range + u.rad + v.rad + G.THROW.fetchFight).sort((a, b) => reachDist(u, a) - reachDist(u, b))[0], T0 = u.tgt;
        if (rival && far > 12) { if (T0 !== rival && !(T0 && T0.alive && !flying(T0) && reachDist(u, T0) < u.range + u.rad + T0.rad)) { u.tgt = rival; u.retarget = 0.5; } }
        else if (u.unarmed || !T0 || !T0.alive || (far < 90 && flying(T0) && !reachUp(u, T0) && u.atkT > 0.3)) { u.atkT -= dt; moveTo(u, it.x, it.y, 1.15, dt); if (far < near && it.inB) { if (it.inB.d || B.time - it.t > 0.6) pullStart(u, it); } /* (once it lies still) */ else if (far < near) { u.stoopT = 0.2; u.swing = 0; FX.dust(it.x, it.y, 2); }
          else { u._fT += dt; if (far < u._fB - 2) { u._fB = far; u._fN = 0; } else u._fN += dt; if (u._fN > G.THROW.stuckT || u._fT > G.THROW.fetchT) { G.THROW.stats.givenUp = (G.THROW.stats.givenUp || 0) + 1; if (it.inB) G.THROW.stats.leftIn++; it.keepFor = null; armLost(u, it); u._fIt = null; } }
          finishStep(u, ox, oy, dt); return; } }
    }
    u.retarget -= dt; if (u.sw && /in|low|hold/.test(u.sw.ph)) u.retarget = Math.max(u.retarget, 0.05); // (committed to its dive)
    if (u.def.hybrid && !(u._plant > B.time)) hybridMode(u); // (_plant: in the middle of a blow it goes through with, its feet on the ground: G.Blows)
    if (!u.tgt || !u.tgt.alive || u.retarget <= 0 || (u.tgt.invis > 0 && u.tgt.team !== u.team)) { u.tgt = pickTarget(u); u.retarget = 0.5; }
    const t = u.tgt;
    if (!t) { leaveFire(u, null, 0, dt); finishStep(u, ox, oy, dt); return; }
    if (charged(u, t, dt)) { cast(u); finishStep(u, ox, oy, dt); return; }
    if (u.def.passive && runPassive(u, 'onAct', dt) === true) { finishStep(u, ox, oy, dt); return; } // a passive can take the turn (the Lightwarden mends the wounded before it fights)
    const d = reachDist(u, t), reach = u.range + u.rad + t.rad;
    u.fighting = !rngd(u) && d <= reach * 1.08; // trading blows in melee: the shield arm is busy, no blocking
    const aspd = Math.max(u.def.fastest || 0, u.aspd / (buff(u, 'aspd') * u.aspdMul * slowed(u))); // (fastest: never sooner than so many seconds after the last one, whatever drives it)
    // burrowers travel underground to far targets
    // (a hole-fighter like the wurm never crawls on the surface: it tunnels to anything out of its reach, even to a spot
    // under a distant flyer, so it can pelt it with rocks from there)
    if (u.def.holeFight) { u.vx = 0; u.vy = 0; }
    if (u.def.burrow && (u.burrowCd -= dt) <= 0 && (u.def.holeFight ? d > reach + 4 && !(u.riseT > 0) : d > 70) && (!flying(t) || (u.def.holeFight && d > 110)) && !u.pend) { burrow(u, t.x, t.y); finishStep(u, ox, oy, dt); return; }
    u.atkT -= dt * (rngd(u) && u._flee && !(u._ruT > 0) && u._bk == null ? 0.75 : 1); // shooting while backpedalling is a bit slower too (not with an edge at his back: he used to stand there and shoot as fast as he could, and is worth no less for keeping out of it)
    if (plucks(u) && u.atkT <= 0.1 && !u.pend && !u.lift && !u.throwA && u.alt < 4 && u.z < 2 && pluckTick(u, t, aspd, dt)) { finishStep(u, ox, oy, dt); return; } // out of the air with it
    if (G.Props && G.Props.tick(B.api, u, t, d, reach, dt)) { finishStep(u, ox, oy, dt); return; } // big brutes tear up rocks / logs / trees to hurl or club with (js/props.js)
    if (u.def.econ && !u.def.brave && saveSelf(u, dt)) { finishStep(u, ox, oy, dt); return; } // money folk look after themselves first (not the Bounty Taker, def.brave: his money is in his kills)
    // melee vs flyer → throw weapon / boulder
    if (!rngd(u) && u.alt < 6 && flying(t) && !reachUp(u, t)) {
      // a flyer swooping at this unit: brace instead of throwing, so the blade is ready when it comes down
      const diving = t.tgt === u && d < reach + (t.sw ? 75 : 40) && t.def.fly && !rngd(t); // (t.sw: wheeling round for its next pass)
      if (diving) { faceTo(u, t.x); if (d > reach * 0.8) moveTo(u, t.x, t.y, 0.6, dt); finishStep(u, ox, oy, dt); return; }
      if (t.drainDip && d < 140) { faceTo(u, t.x); if (d > reach * 0.7) moveTo(u, t.x, t.y, 1, dt); finishStep(u, ox, oy, dt); return; } // a draining spirit has to come down to feed: stay right under it, blade up, for the swoop
      const waitProp = G.Props && G.Props.prefer && u.atkT <= 0 && d < 120 && G.Props.prefer(B.api, u, t); // a boulder lies within reach: that hits harder than its own weapon
      if (waitProp) G.THROW.stats.waitedForProp++;
      const waitOwn = u.unarmed && !u.disarmed && !!u.item; // its own weapon is still coming down / lying there to fetch: no rock meanwhile
      if (d < 120 && u.atkT <= 0 && !waitProp && !waitOwn && !u.def.swats && !u.def.noStones) { // (a kraken's arm has no hand to throw with; the Battlemage has his bolts)
        u.atkT = aspd * 1.6; u.swing = 0; faceTo(u, t.x, 1);
        const W = G.THROW, wk = throwKind(u);
        if (wk && worthThrow(u, t, wk)) throwAct(u, t, { kind: 'weapon', weapon: wk.w, wcls: wk.cls, dmg: u.atk * W[wk.cls], chance: W.wChance, poise: u.atk * (wk.cls === 'blunt' ? 1.4 : 1.2), speed: 170, arc: 8, knock: wk.cls === 'blunt' ? 30 : 0 }, { unarm: true }); // cocks its own weapon back and hurls it (sharp + hit: gone; blunt, or a miss: it fetches it)
        else if (u.heavy) throwAct(u, t, { kind: 'boulder', dmg: u.atk * 0.9, chance: 0.55, poise: u.atk * 1.6, speed: 160, arc: 16 }); // a big body with nothing to throw stoops, tears a lump off the ground and heaves it
        else if (G.weaponClass(u.def.weapon) && !u.def.fly) throwAct(u, t, { kind: 'rock', dmg: u.atk * W.stone, chance: W.stoneChance, poise: u.atk * 1.2, speed: 170, arc: 10 }, { wind: W.wind / 1.35 }); // it keeps its only weapon (or has lost it): it picks up a stone, and a fighter with hands throws one well: it seldom hurts much, but it can bring a flyer down
        else throwAct(u, t, { kind: 'rock', dmg: u.atk * 0.5, chance: 0.4, poise: u.atk, speed: 170, arc: 10 }); // fists / jaws: grabs a rock
      } else if (d > 90 && !u.def.holeFight) moveTo(u, t.x, t.y, 1, dt);
      finishStep(u, ox, oy, dt); return;
    }
    if (u.def.fly && !rngd(u) && !flying(t) && winged(u) && (u.aloft || u.sw) && (u.sw || !sneaking(u, t)) && swoopTick(u, t, d, reach, dt)) { /* flying its attack */ }
    else if (rngd(u) && !stalking(u)) { if (runPassive(u, 'onRide', dt, reach) !== true) rangedMove(u, t, d, reach, dt); } // (onRide: one on horseback has ways of its own, js/units/elfhorse.js)
    else if (u.def.holeFight) { if (d > reach) faceTo(u, t.x); } // rooted in its burrow: it waits for the tunnel to be ready
    else if (u.def.overhead && u.aloft && sneaking(u, t)) moveTo(u, t.x + (u.team ? -1 : 1) * (t.rad + u.rad + 10), t.y + (u._lane || 1) * (4 + 14 * Math.min(1, d / 70)), 1.25, dt); // (the Wyrmsworn, on the wing: straight on over all their heads, to come down behind it)
    else if (sneaking(u, t)) { // round to its back: a wide arc past its side while far, then in tight past its shoulder
      if (u._fsT !== t) { u._fsT = t; u._fs = u.y < t.y ? -1 : 1; }
      const rr = t.rad + u.rad, bdir = u.team ? -1 : 1, near = Math.abs(u.x - t.x) < rr + 10;
      moveTo(u, t.x + bdir * (rr + 8), t.y + u._fs * (near ? rr + 5 : Math.max(rr + 12, Math.min(60, d * 0.45))), 1.2, dt);
    }
    else if (u._plant > B.time) { /* its feet stay where they are */ }
    else if (chasing(u, t, d, reach)) {
      if (stalking(u) && d > 46) { // flank: curve wide around the fight
        const side = u.y < 146 ? -1 : 1, behind = u.team ? -1 : 1;
        moveTo(u, t.x + behind * 14, t.y + side * Math.min(60, d * 0.45), 1.1, dt);
      } else moveTo(u, t.x, t.y + (large(u) && large(t) && !flying(t) ? (shorter(u, t) ? 5 : shorter(t, u) ? -5 : 0) : 0), u._goT > B.time ? G.THROW.run : 1, dt); // (_goT: it runs to where its own weapon sticks)
    } else if (slanted(u) && !u.pend) roundTo(u, t, dt);
    else if (u.def.fly && flying(u) && !u.pend && u.atkT > 0.35) strafe(u, t, reach * 0.85, 0.65, dt); // between strikes, weave; hold steady for the dive
    if (u.lowT > 0) u.lowT -= dt;
    const onto = t.sw && t.aloft && !rngd(u) && !u.aloft; if (onto && t.sw.ph === 'low' && u.atkT < FLT.brace) u.atkT = Math.min(u.atkT, 0); // (set for it as it sweeps by)
    if (d <= reach && u.atkT <= 0 && !(u._ruT > 0 && rngd(u)) && !sneaking(u, t) && !(slanted(u) && !rngd(u)) && !(u.def.fly && !rngd(u) && !flying(t) && (winged(u) ? u.aloft && !(u.sw && u.sw.open) : u.alt > 8)) && !(u.drainDip && u.alt > G.DRAIN_DIP.fireAlt) && (rngd(u) || u.alt >= 6 || reachUp(u, t))) {
      if (u.drainDip) u._dipT = G.DRAIN_DIP.linger; // (it lingers low while the drain lands)
      if (u.def.fly && !rngd(u) && !flying(t)) u.lowT = 0.45; // a melee flyer lingers low after its strike
      const late = u.sw && u.aloft ? 1 - u.atkT / aspd : 1, wait = u.sw && u.aloft ? clamp1(late, 1, FLT.catchUp) * FLT.kinds[diveKind(u)].blow : 1; if (u.sw) u.sw.n++; // (atkT runs on below 0 while it wheels round, ready: a blow after a wide turn is worth the wait)
      u.atkT = aspd * (1 - Math.min(0.5, Math.max(0, late - FLT.catchUp))); /* (what it waited beyond that makes the next one come sooner: no single blow out of nowhere that does three times the harm. User, 25 Dec: a Tier 1 white dragon did over 90, 33 x 2.14 for the swoop x 1.5 on a frozen one) */ const BL = u._lash && !rngd(u) ? null : blowOf(u, rngd(u), aspd); u._blw = BL ? BL[1] : null; u.swing = u._lash && !rngd(u) ? 0.34 : BL ? BL[0] + BL[1] : 0.25; /* (def.blow: [seconds till it lands, seconds of following through]: a fighter whose blows are drawn out: the old Dragon Hermit's staff) */ if (!u.saddle) faceTo(u, t.x, 1); /* (from the saddle he shoots any way he likes, the horse goes on) */ u.blockT = 0; // attacking drops the guard (a lashing whip / chain winds up longer)
      if (u.manaMax) manaHit(u, wait);
      const critRoll = (u.critC && R() < u.critC) || u.sure || (u.shot4 != null && rngd(u) && ++u.shot4 % 4 === 0) ? 1.8 : null; u.sure = false; // (sure: an Elf who has just dodged)
      const hy = u.def.hybrid;
      if (rngd(u)) {
        u.swingKind = 'shot'; const own = G.Shots && G.Shots[u.def.id]; // (own: one whose arrows fly by rules of their own: js/units/starbow.js)
        (own ? (a, b, o) => own(B.api, a, b, o) : shoot)(u, t, { kind: u.def.proj || 'arrow', dmg: u.atk * u.shotMul * (hy ? hy.shot || 1 : 1), speed: u.def.proj === 'rock' ? 170 : 230, lead: BL ? BL[0] : 0, crit: critRoll || (u.shotMul > 1 ? 1 : null), type: u.def.dmgType, basic: true, ray: u.def.ray, color: u.def.projColor, look: u.def.shotLook && u.def.shotLook(u),
          knock: u.shotKnock || (u.shotMul > 1 ? 50 : 0), stun: u.shotStun || 0, pierceLine: !!u.shotPierce });
        u.shotMul = 1; u.shotStun = 0; u.shotKnock = 0; u.shotPierce = false;
      } else {
        const back = u.stabNext || stalking(u) && (behindOf(u, t) || !sneakRoom(u, t)); u.stabNext = false; u.swingKind = 'melee';
        u.pend = { t: u._lash ? 0.2 : BL ? BL[0] : 0.1, tgt: t, dmg: u.atk * wait * (onto ? FLT.kinds[diveKind(t)].meet : 1) * u.shotMul * (hy ? hy.melee || 1 : 1) * (u.club && G.Props ? G.Props.dmgMul(u) : 1) * (u.unarmed && !u.club ? G.THROW.fist : u.oneLeft && !u.club ? G.THROW.one : 1), back, crit: back ? u.backMul + u.backBonus : critRoll, knock: u.heavy ? 70 : u.shotMul > 1 ? 40 : 0, club: !!u.club, saved: wait > 1.12 };
        if (back) { u.invis = 0; u.backBonus = 0; } u.stalk = 0; u.shotMul = 1; // (its first swing ends a stalk, from behind or not)
        const mv = !back && G.Blows && G.Blows[u.def.id]; if (mv && mv(B.api, u, t, aspd)) { /* it has moves of its own, and picks one: js/eight/siegemech.js */ }
        else if (back || !sweepTry(u, t, aspd)) { S.play(u.heavy ? 'swish' : 'slash'); // mobbed by small foes: a big unit sweeps them instead
          { const ps = G.AOE.pass[u.def.passive] || (u.quake ? ['slam', G.T3.quakeR] : null); if (ps && !flying(t) && enemiesOf(u).some((v) => v !== t && v.alive && !v.gone && !flying(v) && dist(v, t) < ps[1] + v.rad)) { u.pend.aoe = ps[0]; aoe(u, ps[0], u.pend.t); } } // (its blows cleave: with somebody by the target it cuts right across)
          if (!(u.sw && u.sw.k === 'pass') && tailTurn(u)) { u.pend.t = u.spr.live ? 0.2 : 0.25; u.tailWhip = 0.52; u.swing = 0; } } // every so often a tail smack: the same half turn as the sweep, the tail coming round into the foe in front (js/motion.js)
      }
    }
    finishStep(u, ox, oy, dt);
  }
  function damageTick(u, amt, src, type) {
    if (u.shroud) amt = shrouded(u, amt); if (!u.alive || amt <= 0 || B.over) return; { const d = Math.min(amt, Math.max(0, u.hp)); statHit(src || null, u, d, d, type); } u.hp -= amt;
    if (u.def.transform && !u.transformed && u.hp > 0) { const tr = u.def.transform; if (u.hp <= u.maxhp * ((tr.at != null ? tr.at : 0.5) + (u.shiftEarly || 0))) { doTransform(u, tr.into, { heal: (tr.heal != null ? tr.heal : 1) + (u.shiftHeal || 0) }); return; } }
    if (u.hp <= 0) kill(u, src && src.alive ? src : null, amt, { fire: true });
  }
  function finishStep(u, ox, oy, dt) {
    clampU(u); if (u.status.frozen > 0) { u.mvx = u.mvy = u._kx = u._ky = 0; return; } // (frozen solid: held in the very step it was taking)
    if (u.blockT > 0 && !(u.swing > 0)) u.face = u.blockDir; // the shield turns toward the shot
    u.mvx = (u.x - ox) / dt; u.mvy = (u.y - oy) / dt; if (u.channel && u.channel.fn && dt && u.mvx * u.mvx + u.mvy * u.mvy > RAM.v * RAM.v && !(u.alt > 6) && !(u.z > 2)) u._ram = B.time;
    // what the legs show: a pause of a few frames (a shove, a step blocked by a neighbour) holds the stride instead of
    // snapping to the standing pose and back
    if (u.moving) u._mvHold = 0.16; else if (u._mvHold > 0) u._mvHold -= dt;
    u.walkVis = u.moving || u._mvHold > 0;
    const an0 = u.anim, gt = G.Gait && !u.def.hop ? G.Gait.of(u.spr) : null, rl = gt && gt.rule, ar0 = rl ? (u._anR == null ? (u._anR = an0) : u._anR) : 0, wx = u._wx != null && Math.abs(u.x - u._wx) + Math.abs(u.y - u._wy) < 12 ? [u._wx, u._wy] : [ox, oy]; u._wx = u.x; u._wy = u.y; // (gt: its own stride, js/gait.js; wx: where it stood after its last step, so a jostle in the crowd is stepped, too)
    if (u.moving) { const md = Math.hypot(u.x - ox, u.y - oy), mx = u.x - wx[0] - (u._kx || 0), my = u.y - wx[1] - (u._ky || 0); u.anim += G.Motion ? G.Motion.animStep(u, md, dt, mx, my, B) : dt * Math.max(4, u.speed / 5); if (u.anim < 0) u.anim += 4000; if (rl) { u._anR += G.Motion ? G.Motion.animStep(u, md, dt, mx, my, B, rl.cyc) : dt * Math.max(4, u.speed / 5); if (u._anR < 0) u._anR += 4000; } } // legs keep pace with the ground (_kx, _ky: how far a blow threw it, which isn't walking; _anR: where in its stride the battle has it, rl: js/gait.js)
    u._kx = u._ky = 0;
    // footprints: one print per stride, alternating feet (heavy feet crush grass to dirt)
    if (gt) { if (u.moving && u.alt < 4 && u.z < 1 && !u.aloft && Math.abs(rl ? u._anR - ar0 : u.anim - an0) < 2) { if (Math.abs(u.anim - an0) < 2) G.Gait.prints(u, an0, u.anim, B, T); const n = rl ? G.Gait.tread(u, ar0, u._anR, B, T) : G.Gait.tread(u, an0, u.anim, B, T); if (n && u.heavy) { FX.dust(u.x, u.y, 2); if (u.big || u.rad >= 12) B.shake = Math.max(B.shake, 1.5); } } } // each foot leaves its print where and when it comes down
    else if (u.alt < 4 && u.z < 1 && !u.def.hop && !u.aloft) { // (a hopper leaves its print where it lands: js/motion.js)
      const md = Math.hypot(u.x - ox, u.y - oy);
      if (md > 0.01 && md < 20) {
        u.stride += md;
        let f = u.foot || FOOT[u.def.sprite] || [2, 'boot']; if (G.Gait) { const bd = G.bodyOf(u.def, u.spr); f = bd === 'spirit' || bd === 'construct' ? null : [Math.max(3, u.rad * 1.1), 'smear']; } // (no feet of its own: what crawls, oozes or slithers drags a smear along, what floats leaves nothing)
        if (f && u.stride >= f[0] * (f[1] === 'smear' ? 0.9 : 1.8) + 1.5) {
          u.stride = 0; u.footSide = -u.footSide; const hvT = !G.heavyTread || G.heavyTread(u);
          const ang = Math.atan2(u.y - oy, u.x - ox), px = -Math.sin(ang), py = Math.cos(ang), off = f[0] * 0.6 + (u.big ? 6 : 0);
          if (u.def.slime && T.slime) { const p = u._slm && Math.hypot(u.x - u._slm[0], u.y - u._slm[1]) < 24 ? u._slm : null, sx = p ? u.x - p[0] : (u.x - ox) * 4, sy = p ? u.y - p[1] : (u.y - oy) * 4, run = (p ? p[2] : u.x * 3) + Math.hypot(sx, sy); T.slime(u.x, u.y, sx, sy, u.def.slime, run, !p); u._slm = [u.x, u.y, run]; } // (one glossy band, as a snail's: js/terrain.js)
          else if (T.footstep && f[1] === 'smear') T.footstep(u.x, u.y, ang, f[0], f[1], 1, false, hvT);
          else if (T.footstep) { // each print lands under one of the sprite's own feet (its standing frame's), in turn
            const fx0 = G.footXs ? G.footXs(u.spr.walk[0]) : [0], vfx = (G.Motion ? G.Motion.faceOf(u) : u.face) < 0 ? -1 : 1;
            u.footI = ((u.footI || 0) + 1) % fx0.length; const lat = (fx0.length > 1 ? f[0] * 0.45 : off) * u.footSide;
            T.footstep(u.x + fx0[u.footI] * vfx + px * lat, u.y + py * lat * 0.5, ang, f[0], f[1], 1, false, hvT);
            if (u.big && fx0.length > 1) { const k2 = (u.footI + (fx0.length >> 1)) % fx0.length; T.footstep(u.x + fx0[k2] * vfx - px * lat, u.y - py * lat * 0.5, ang, f[0], f[1], 1, false, hvT); }
          } else if (u.heavy) T.trample(u.x, u.y, u.rad * 0.7, 0.6);
          if (u.heavy) { FX.dust(u.x + px * off * u.footSide, u.y, 2); if (u.big || u.rad >= 12) B.shake = Math.max(B.shake, 1.5); }
        }
      }
    }
    if (u.hp < u.maxhp * 0.5 && R() < dt * 2) FX.blood(u.x, u.y, u.spr.h * 0.4, 1, 0, u);
  }
  // Two in one grip, and one at a run. (User, 26 Dec: "Ensure units don't randomly slide upon their ability. Watching 2 crocodiles slide from one side of the battle to another as they spin against each other")
  // hug: u has v in its grip and draws it to (x, y), a share k of the way each step. While it lasts the two do not shove each other apart: the holder used to be pushed back as fast as it pulled, and slid across the
  // field backwards. When each has hold of the other only the one who took hold first draws. runs: a body that its own cast carries along at a charge. It stops at a foe of its size, it does not plough it before it over half the field;
  // what is smaller, and its friends, it runs past; where it comes to rest on somebody it is the one who makes room, a little each step
  const hugs = (u, v) => !!u._hug && u._hug.v === v && B.time - u._hug.t < 0.05, RAM = { v: 110, after: 0.6, size: 0.75, step: 1.6 }, runs = (u) => (u._ram != null && u._ram <= B.time ? (B.time - u._ram < 0.03 ? 2 : B.time - u._ram < RAM.after ? 1 : 0) : 0);
  function hug(u, v, x, y, k) { const h = hugs(u, v) ? u._hug : (u._hug = { v, s: B.time }); h.t = B.time; if (v.held || v.swallowed || v.gone || v.pin || v.z > 3 || v.alt > 6) return false; if (hugs(v, u) && !(v.stun > 0) && (v._hug.s < h.s || (v._hug.s === h.s && v.team < u.team))) return false;
    v.x += (x - v.x) * Math.min(1, k); v.y += (y - v.y) * Math.min(1, k); clampU(v); return true; }
  function separate(dt) {
    const us = B.units.filter((u) => u.alive && !u.gone && u.alt < 6 && u.z < 2 && !(u.aloft && u.sw)); // (over their heads, however low: nothing shoves it aside)
    for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++) {
      const a = us[i], b = us[j], dx = b.x - a.x, dy = b.y - a.y, min = (a.rad + b.rad) * 0.85 + girth(a, b) * (a.team !== b.team ? G.GIRTH.foe : G.GIRTH.own), d2 = dx * dx + dy * dy;
      if (a.team !== b.team && (a.tgt === b || b.tgt === a) && large(a) && large(b) && dt && Math.abs(dx) < a.rad + b.rad + 40 && Math.abs(dy) < 40 && low(a) && low(b)) { const s = shorter(a, b) ? a : shorter(b, a) ? b : null, l = s === a ? b : a; if (s && s.y < l.y + 3 && !(s.stun > 0 && l.stun > 0)) { const q = G.GIRTH.step * dt, w = l.rad / (s.rad + l.rad); s.y += q * w; l.y -= q * (1 - w); } }
      if (d2 < min * min && d2 > 0.0001) { let ha = a.def.holeFight || a.pin, hb = b.def.holeFight || b.pin; if ((ha && hb) || hugs(a, b) || hugs(b, a) || (a.rch && a.rch.v === b) || (b.rch && b.rch.v === a) || (a.held && a.held.by === b) || (b.held && b.held.by === a)) continue; /* (held: nor does the one in its fist push it back) */ /* (rch: a hand going out to him: the great one steps right up to him; pushed off, its hand never got to a wide-winged one from the side) */ // a unit in its burrow, or rooted to the ground, can't be shoved
        const d = Math.sqrt(d2), ra = runs(a), rb = runs(b); let push = (min - d) / 2;
        if (ra !== rb) { const r = ra > rb ? a : b, o = r === a ? b : a, n = Math.max(ra, rb); if (n === 2 && (r.team === o.team || r.def.fly || o.rad < r.rad * RAM.size)) continue; if (!(r.def.holeFight || r.pin)) { if (r === a) hb = true; else ha = true; if (n === 1) push = Math.min(push, RAM.step / 2); } }
        const wa = ha ? 0 : hb ? 1 : b.rad / (a.rad + b.rad); a.x -= (dx / d) * push * wa * 2; a.y -= (dy / d) * push * wa * 2; b.x += (dx / d) * push * (1 - wa) * 2; b.y += (dy / d) * push * (1 - wa) * 2; }
    }
  }

  // ---------- player spells ----------
  // spells with their own cast (js/spells.js) scale with the card's tier; B.tickers run timed spell effects each step
  B.castSpell = (id, x, y, tier, echo) => withCtx('c', 'spells', () => (echo && G.castEcho ? G.castEcho(() => castSpellU(id, x, y, tier)) : castSpellU(id, x, y, tier))); // (echo: the Echo Crystal's second cast, js/spells.js)
  function spellApi() { // the battle api, with every effect credited to the player's spells (timed spells call it later, too)
    if (B._sapi) return B._sapi; const a = Object.create(B.api);
    for (const k of ['damage', 'heal', 'explode', 'status', 'shoot', 'buff']) { const f = B.api[k]; if (typeof f === 'function') a[k] = (...g) => withCtx('c', 'spells', () => f(...g)); }
    return (B._sapi = a);
  }
  function castSpellU(id, x, y, tier) {
    const sp = G.SPELLS[id];
    if (sp && sp.cast) { try { sp.cast(spellApi(), x, y, Math.max(1, Math.min(3, tier || 1)), sp); } catch (e) { warnOnce('spell:' + id, e); } return; }
    if (sp.kind === 'heal') { for (const u of B.units) if (u.alive && u.team === 0 && Math.hypot(u.x - x, u.y - y) < sp.radius) heal(u, sp.power + u.maxhp * 0.2); FX.ring(x, y, sp.radius, '#7dff8a'); S.play('heal'); }
    else if (sp.kind === 'buff') { for (const u of B.units) if (u.alive && u.team === 0) { u.buffs.push({ k: 'atk', v: 1 + sp.power, t: 6 }); FX.sparkle(u.x, u.y - 10, '#ff8a3a', 2); } S.play('roar'); }
    else if (id === 'lightning') { B.bolts.push({ pts: [[x + (R() - 0.5) * 30, -10], [x + (R() - 0.5) * 20, y * 0.4], [x + (R() - 0.5) * 10, y * 0.7], [x, y]], t: 0.35 }); explode(x, y, sp.radius, sp.power, null, { ignite: sp.ignite, knock: 20, type: 'lightning' }); S.play('zap'); }
    else { B.proj.push({ kind: id === 'meteor' ? 'meteor' : 'fireball', x: x - 80, y, z: 260, sx: x - 80, sy: y, sz: 260, tx: x, ty: y, tz: 0, t: 0, T: id === 'meteor' ? 0.9 : 0.6, arc: 0, aoe: sp.radius, dmg: sp.power, ignite: sp.ignite, crater: sp.crater, src: null, spin: 0 }); }
  };

  // ---------- rope / chain / whip physics ----------
  // Sprite frames can carry rope anchors: frame.ropes = [{ x, y, a, s }] (canvas px relative to the frame, a = the hand's
  // direction in sprite space facing right, s = a shared spec object). Each live unit keeps one verlet rope per anchor,
  // pinned at the hand (and, for whips/flails, a rigid grip segment along the hand's direction). Gravity, damping, a
  // little bending stiffness for whips, and the unit's ground line as a floor. Specs:
  //   { kind: 'whip'|'chain'|'rope', len (px), segs, back (draw behind the body), width, colors: { out, a, b }, glow,
  //     tip: 'hook'|'censer'|'charm'|'lantern'|'stone'|'spike', handle (grip segments), stiff, damp, g, crackV, embers, smoke }
  // Free ropes (thrown chains, whirling chains) live in B.ropes and are driven by abilities through api.rope().
  B.ropes = [];
  const SQ = Math.sqrt;
  function newRope(sp, ax, ay, ang) {
    const n = sp.segs || 10, L = sp.len || 30, r = { s: sp, n, seg: L / n, x: new Float32Array(n + 1), y: new Float32Array(n + 1), px: new Float32Array(n + 1), py: new Float32Array(n + 1), ax, ay, cd: 0, crack: 0, tipV: 0 };
    for (let i = 0; i <= n; i++) { r.x[i] = r.px[i] = ax + (i ? Math.cos(ang) * r.seg * 0.5 : 0); r.y[i] = r.py[i] = ay + i * r.seg * 0.85; }
    return r;
  }
  function simRope(r, ax, ay, ang, ground, dt, active) {
    const sp = r.s, n = r.n, seg = r.seg, x = r.x, y = r.y, px = r.px, py = r.py, whip = sp.kind === 'whip';
    // at rest a whip behaves like a heavy rope (slow, well damped, trailing on the ground); only a swing makes it stiff
    // whips are heavy: strong gravity, air drag, and a speed limit so the lash swings with weight instead of flailing
    const calm = whip && !active, SUB = whip ? 3 : 2, h = dt / SUB, gr = (sp.g == null ? (whip ? 620 : 520) : sp.g) * h * h, damp = calm ? 0.95 : (sp.damp || (whip ? 0.948 : sp.kind === 'chain' ? 0.972 : 0.976));
    const IT = whip ? 6 : 4, stiff0 = sp.stiff == null ? (whip ? 0.3 : 0) : sp.stiff, stiff = calm ? stiff0 * 0.12 : stiff0 * 0.6, hl = calm ? 0 : (sp.handle || 0), ca = Math.cos(ang), sa = Math.sin(ang);
    const vmax = whip ? (sp.vmax || 620) * h : 1e9;
    const ox = r.ax, oy = r.ay; r.ax = ax; r.ay = ay;
    const jump = Math.abs(ax - ox) + Math.abs(ay - oy) > 80; // teleports (summons, leaps) re-seat the rope instead of flinging it
    if (jump) for (let i = 0; i <= n; i++) { x[i] += ax - ox; y[i] += ay - oy; px[i] += ax - ox; py[i] += ay - oy; }
    for (let k = 1; k <= SUB; k++) {
      const qx = jump ? ax : ox + (ax - ox) * k / SUB, qy = jump ? ay : oy + (ay - oy) * k / SUB;
      for (let i = 1; i <= n; i++) { let vx = (x[i] - px[i]) * damp, vy = (y[i] - py[i]) * damp; const sv = Math.abs(vx) + Math.abs(vy); if (sv > vmax) { vx *= vmax / sv; vy *= vmax / sv; } px[i] = x[i]; py[i] = y[i]; x[i] += vx; y[i] += vy + gr; }
      x[0] = px[0] = qx; y[0] = py[0] = qy;
      for (let t = 0; t < IT; t++) {
        if (hl) { x[1] = qx + ca * seg * hl; y[1] = qy + sa * seg * hl; }
        for (let i = 0; i < n; i++) {
          const dx = x[i + 1] - x[i], dy = y[i + 1] - y[i], d = SQ(dx * dx + dy * dy) || 1e-4, df = (d - seg) / d;
          if (i === 0 || (hl && i === 1)) { x[i + 1] -= dx * df; y[i + 1] -= dy * df; }
          else { const hx = dx * df * 0.5, hy = dy * df * 0.5; x[i] += hx; y[i] += hy; x[i + 1] -= hx; y[i + 1] -= hy; }
        }
        if (stiff) for (let i = 2; i <= n; i++) { // whips: each segment leans toward the previous one's direction (stiff near the grip)
          if (calm && (i > 4 || y[i] >= ground - 1.5)) continue; // at rest only the grip end keeps its shape: bending the coil lying on the ground made it jump and twitch
          const ex = x[i - 1] - x[i - 2], ey = y[i - 1] - y[i - 2], el = SQ(ex * ex + ey * ey) || 1, w = stiff * (1 - i / (n + 1));
          x[i] += (x[i - 1] + (ex / el) * seg - x[i]) * w; y[i] += (y[i - 1] + (ey / el) * seg - y[i]) * w;
        }
      }
      for (let i = 2; i <= n; i++) if (y[i] > ground) { y[i] = ground; px[i] = x[i] - (x[i] - px[i]) * 0.55; py[i] = y[i]; } // drag on the floor
    }
    if (r.cd > 0) r.cd -= dt; if (r.crack > 0) r.crack -= dt;
    return (r.tipV = SQ((x[n] - px[n]) ** 2 + (y[n] - py[n]) ** 2) / h);
  }
  // ---------- whips, and chains swung like one (spec.kind 'whip', or spec.lash) ----------
  // Left to the physics alone such a line hung straight down, folded up on the floor and hardly left the hand in a blow. So every moment
  // has a shape the line strives for, and each stretch of it follows with a lag of its own, the tip last: that is where its weight and its
  // whip come from. At rest it hangs in a slow curve and trails off behind (sp.live: a fire whip never lies still, it writhes and its tail
  // licks up). Just before a blow it is drawn back over the shoulder. The throw: a loop rolls out along the line, above the part that has
  // already unrolled, tighter and faster toward the tip, which cracks on the target as the blow lands. Then it goes slack, drops, drags back.
  const FLUNG = { spin: 1, sweep: 2, swipe: 2 }, flungOf = (u) => (u.aoe && u._ao && u._mo && u.swing > 0 ? FLUNG[u.aoe] || 0 : 0); // (a blow that hits all around, aoe(): 1 whirled round, 2 swept across)
  // then a chain, a whip, a censer lies out flat over the ground, the way the arm goes, its tip a little behind the hand: where each stretch of it is to be (r.tx, r.ty)
  function flungLine(r, u, fl, ax, ay, ground, late) { const n = r.n, s = r.seg, m = u._mo, ao = u._ao, q = ao.t < ao.hit ? 0.5 * ao.t / Math.max(0.01, ao.hit) : 0.5 + 0.5 * (ao.t - ao.hit) / Math.max(0.01, ao.end - ao.hit), mf = m.face < 0 ? -1 : 1, sx = G.Eight ? G.Eight.sxOf(u, m.th) : mf;
    if (!r.tx) { r.tx = new Float32Array(n + 1); r.ty = new Float32Array(n + 1); } const th = fl === 1 ? (m.spinOn ? m.spinA : 0) + (late ? -HPI : HPI) : m.th + sx * (q < 0.4 ? 1.9 : q < 0.64 ? 1.9 - 3.8 * (q - 0.4) / 0.24 : -1.9), dir = fl === 1 ? mf : 1; let X = ax, Y = ay;
    for (let i = 1; i <= n; i++) { const e = i / n, a = th - (fl === 1 ? 0.55 : q > 0.4 && q < 0.7 ? -0.5 * sx : 0) * e; X += dir * Math.cos(a) * s * 0.97; Y += Math.sin(a) * s * 0.42 + s * 0.12 * e; r.tx[i] = X; r.ty[i] = Math.min(ground - 2, Y); } }
  const WHT = { cock: 0.26, W: 0.075, R: 0.125, F: 0.09, E: 0.42 }, CP = 26, CX = new Float32Array(CP + 1), CY = new Float32Array(CP + 1), CL = new Float32Array(CP + 1), HPI = Math.PI / 2;
  // ---- a briar (sp.vine): it is alive. Reckoned in the round (x, along the ground, height): out of the hand in a bow, down, winding over the ground, the end of it lifted and rolled up like a young fern, and never quite still.
  // At rest one trails behind and one feels its way ahead; under way both drag behind. r.th: the way it lies over the ground, r.mv: how much it is under way
  const angTo = (a, b) => { let d = (b - a) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; return d; };
  function vineRest(r, u, ax, ay, ground, f, dt) { const n = r.n, s = r.seg * r.k, sp = r.s, m = u._mo, sd = sp.late ? -1 : 1, mv = r.mv, th = m && m.th != null ? m.th : f < 0 ? Math.PI : 0, go = th + (sd > 0 ? 2.5 + 0.42 * mv : -1 - 1.89 * mv), w = r.w; if (r.th == null) r.th = go; r.th += angTo(r.th, go) * (1 - Math.exp(-dt * 5));
    const len = n * s, H = Math.max(2, ground - ay), Rb = Math.max(5, Math.min(11, H * 0.8)), kap = 0.3 * s, lift = (1 - mv) * (0.85 + 0.15 * Math.sin(w * 0.8 + sd)); let X = ax, G = 0, Z = H, p = 0.55 + 0.12 * Math.sin(w * 0.9 + sd), dn = 0;
    for (let i = 1; i <= n; i++) { const e = i / n, q = i * s; let want = Z > Rb ? 0.5 + 0.16 * Math.sin(w + q * 0.12) : 0.5 + (HPI - 0.5) * Math.pow(1 - Math.max(0, Z) / Rb, 0.6); if (e > 0.7 && lift > 0.02) want = HPI + (e - 0.7) / 0.3 * (2.5 + 0.35 * Math.sin(w * 1.3 + sd * 2)) * lift;
      p += Math.max(-kap, Math.min(kap * (e > 0.7 ? 1.7 : 1), want - p)); if (Z < 1.5) dn += s; const fi = r.th + Math.min(1, dn / 6) * (0.95 - 0.3 * mv) * Math.sin(dn * (0.27 - 0.02 * mv) - w * (0.5 + 1.6 * mv) + sd * 0.8), h = Math.sin(p) * s; X += h * Math.cos(fi); G += h * Math.sin(fi) * 0.55; Z -= Math.cos(p) * s; if (Z < 0) Z = 0; r.tx[i] = X; r.ty[i] = ground + G * 1 - Z; } }
  // drawn back over the shoulder: up from the hand, over, and down behind (k: how much of it)
  function lineBack(r, u, ax, ay, ground, f, k) { const n = r.n, s = r.seg * r.k, m = u._mo, c = m && m.th != null ? Math.cos(m.th) : f, h0 = -c + (1 - Math.abs(c)) * (ax < u.x ? -0.75 : 0.75), h = Math.abs(h0) < 0.5 ? (h0 < 0 ? -0.5 : 0.5) : h0, a0 = r.s.late ? 2.95 : 2.6, a1 = r.s.late ? 1.5 : 1.95; let X = ax, Y = ay; for (let i = 1; i <= n; i++) { const a = a0 - a1 * Math.pow(i / n, 0.85); X += Math.sin(a) * h * s; Y = Math.min(ground, Y + Math.cos(a) * s); r.tx[i] += (X - r.tx[i]) * k; r.ty[i] += (Y - r.ty[i]) * k; } }
  // where it is to strike: the near side of its chest; the second of a pair a little lower
  function lineAim(L, u, sp, ax, ay, ground, len) { const tg = L.tgt && L.tgt.alive ? L.tgt : null; if (tg) { const tf0 = tg.spr ? G.unitFrame(tg, B.time) : null, tf = tf0 && G.Eight && !G.Eight.have(tf0) ? (tg.spr.walk && tg.spr.walk[0]) || tf0 : tf0, th = Math.max(8, Math.min(44, tf && tf.h ? tf.h : (tg.rad || 8) * 2)), dx = tg.x - ax, d = Math.abs(dx) || 1; L.tx = tg.x - dx / d * Math.min(d * 0.5, (tg.rad || 6) * 0.45); L.ty = Math.min(ground + Math.max(-60, tg.y - u.y) - 4, tg.y - (tg.alt || 0) - (tg.z || 0) - th * (sp.late ? 0.32 : sp.vine ? 0.62 : 0.55)); } else if (L.tx == null) { L.tx = ax + L.face * Math.min(44, len * 0.8); L.ty = ground - 7; } }
  // the throw, q 0..1: what has unrolled lies along the way to him; from there it turns back over the top in an open loop that runs out along it, smaller and faster, and the rest streams behind
  function lineThrow(r, L, ax, ay, ground, q) { const n = r.n, s = r.seg * r.k, len = n * s; let dx = L.tx - ax, dy = L.ty - ay; const D = Math.hypot(dx, dy) || 1, C = Math.min(len, D + Math.max(0, Math.min(5, len - D))); dx /= D; dy /= D; const sag = Math.sqrt(Math.max(0, 0.1875 * (len * len - C * C))) * (1 - 0.35 * q), up = Math.max(0.25, Math.abs(dx)), gl = Math.max(ground - 1, L.ty + 3);
    const E = (0.08 + 0.92 * Math.pow(q, 1.35)) * len, rho = Math.max(2.6, len * (0.17 - 0.11 * q)), sd = dx >= 0 ? -1 : 1; let X = 0, Y = 0, b = 0, on = false, turned = 0; const put = (a, i) => { const v = a / len, h = 4 * sag * v * (1 - v) + Math.sin(v * 9 - q * 7) * 1.6 * v * (1 - q); X = ax + dx * C * v; Y = ay + dy * C * v - h * up; if (i) { r.tx[i] = X; r.ty[i] = Math.min(gl, Y); } };
    for (let i = 1; i <= n; i++) { const a = i * s; if (a <= E) { put(a, i); continue; } let d = s; if (!on) { on = true; put(E, 0); b = Math.atan2(dy, dx) + sd * 0.12; d = a - E; } for (let m = 0; m < 3; m++) { const st = d / 3; if (turned < 2.45) { const t = Math.min(st / rho, 2.45 - turned); b += sd * t; turned += t; } else b -= sd * st * (1.1 / len); X += Math.cos(b) * st; Y += Math.sin(b) * st; } r.tx[i] = X; r.ty[i] = Math.min(gl, Y); } }
  // whirled round and round (u._whT: until when, u._whR: how far out; u._whA: one that is swept across, the way it goes just now): from the hand, held out to its side, in a spiral that trails behind the turn, waves running out along it. r.dep: how near you each point is
  function lineWhirl(r, u, ax, ay, sd) { const n = r.n, m = u._mo, dr = m && m.face < 0 ? -1 : 1, A0 = u._whA != null ? u._whA : (m && m.spinOn ? (dr < 0 ? Math.PI : 0) + m.spinA * dr  : m && m.th != null ? m.th : 0) + sd * dr * HPI, own = u._whA != null, hx = ax - u.x, hy = ay - u.y, R1 = u._whR; if (!r.dep) r.dep = new Float32Array(n + 1); const g0 = own ? 1.5 : Math.sin(A0) * 5, z0 = Math.max(6, -(hy - g0)); r.dep[0] = u.y + g0; const a0 = Math.atan2(g0 / 0.55, hx || 0.01), r0 = Math.hypot(hx, g0 / 0.55);
    for (let i = 1; i <= n; i++) { const e = i / n, a = a0 + angTo(a0, A0) * Math.min(1, e * 4) - dr * (own ? 0.4 : 0.95) * Math.pow(e, 1.25), ro = r0 + (R1 - r0) * Math.pow(e, 0.92), z = z0 * (1 - (own ? 0.86 : 0.45) * e) + Math.sin(e * 7 - r.w * 5 + sd) * 2.2 * e; r.dep[i] = u.y + Math.sin(a) * ro * 0.55; r.tx[i] = u.x + Math.cos(a) * ro; r.ty[i] = r.dep[i] - z; } }
  let vs = 77; const VR = () => { vs = (Math.imul(vs, 1664525) + 1013904223) >>> 0; return vs / 4294967296; }; // (for the eye only: it takes nothing from the fight's own dice)
  function whipStep(r, u, ax, ay, ang, vf, ground, dt) {
    if (r.k == null) r.k = 1; const sp = r.s, n = r.n, s = r.seg * r.k, len = n * s, x = r.x, y = r.y, live = sp.live || 0, chain = sp.kind === 'chain'; if (!(dt > 0)) return;
    if (!r.tx) { r.tx = new Float32Array(n + 1); r.ty = new Float32Array(n + 1); r.vx = new Float32Array(n + 1); r.vy = new Float32Array(n + 1); r.gx = [new Float32Array(n + 1), new Float32Array(n + 1)]; r.gy = [new Float32Array(n + 1), new Float32Array(n + 1)]; r.f = vf; r.pre = 0; r.mv = 0; r.w = (u.anim || 0) * 1.7 + (sp.late ? 2 : 0); r.fresh = true; }
    const { tx, ty, vx, vy } = r, jx = ax - x[0], jy = ay - y[0]; if (Math.abs(jx) + Math.abs(jy) > 60) for (let i = 0; i <= n; i++) { x[i] += jx; y[i] += jy; } // (a leap or a summons takes the whole line along)
    r.f += (vf - r.f) * (1 - Math.exp(-dt * 10)); r.mv += ((u.moving ? 1 : 0) - r.mv) * (1 - Math.exp(-dt * 5)); r.w += dt * (live ? 3.1 : chain ? 1 : 1.4) * (1 + r.mv * 0.5); const f = r.f, fs = f < 0 ? -1 : 1;
    // ---- when does it strike? with the unit's own blow, or when an ability asks (u._lashN: a new number, u._lashT: at whom)
    const sw = u.swing || 0, start = (tgt, quick) => { r.lash = { t: -(sp.late || 0), tgt: tgt && tgt.alive ? tgt : null, face: u.face, cracked: false, quick }; };
    if (sp.lash) { if (sw > (r.lsw || 0) + 0.02 && u.swingKind !== 'shot' && !u.channel && u.pend && !FLUNG[u.aoe] && !(u._bf && !G.BalorFight.whips(u))) start(u.pend.tgt || u.tgt); if (u._lashN !== r.lN) { if (u._lashN) start(u._lashT, true); r.lN = u._lashN; } } r.lsw = sw;
    let L = r.lash; if (L) { L.t += dt; if (L.t > WHT.W + WHT.R + WHT.F + WHT.E || u.stun > 0) { r.lash = L = null; r.slack = u.stun > 0 ? 0.5 : 0; } } if (r.slack > 0) r.slack -= dt;
    const foe = u.tgt, ready = sp.lash && !(u._bf && !G.BalorFight.whips(u)) && !L && B.started && foe && foe.alive && !u.channel && !(u.stun > 0) && !rngd(u) && u.atkT > 0 && u.atkT < WHT.cock && dist(u, foe) < u.range + u.rad + foe.rad + 6; r.pre += ((ready ? 1 : 0) - r.pre) * (1 - Math.exp(-dt * (ready ? 13 : 7))); if (ready && !live) { u._ckT = B.time; u._ckK = 1 - u.atkT / WHT.cock; } // (its arm goes back with it: js/eight.js lashPose)
    // ---- the shape it strives for
    const ah = Math.atan2(Math.cos(ang), Math.sin(ang)), gd = -fs, Rb = Math.max(6, Math.min(15, len * 0.2)), kap = Math.min(0.5, (sp.width > 2 ? 0.2 : 0.26) * s), lam = len * (live ? 0.86 : 0.7), amp = live ? 1.02 : chain ? 0.16 : 0.3; // (angles from straight down, + to the right)
    const rest = () => { let X = ax, Y = ay, a = ah, lie = 0, q0 = -1, gy = 0; for (let i = 1; i <= n; i++) { const q = i * s, h = ground - Y;
        if (!live && q0 >= 0) { const g = q - q0, rem = Math.max(1, len - q0), ph = (chain ? 0.5 : 0.95) * Math.min(1, g / 7) * Math.sin(g * (chain ? 0.24 : 0.34) - r.w * 0.45 + (sp.late ? 2.4 : 0)) + (chain ? 0 : Math.max(0, g / rem - 0.6) * 5.2 * (sp.late ? -1 : 1)); X += gd * Math.cos(ph) * s; gy += Math.sin(ph) * 0.72 * s; gy = Math.max(-6, Math.min(5, gy)); tx[i] = X; ty[i] = ground + gy; continue; } // (what lies on the ground winds over it in slow bends, the tip of a vine curled up: seen from above, so a bend toward you is a bend down)
        let w = f * amp * Math.min(1, q / 9) * Math.sin(q * 6.283 / lam - r.w + 1.4) + gd * (0.06 + 0.3 * r.mv) * Math.min(1, q / 14); if (h < Rb) w += (gd * (live && q > len * 0.8 ? 2.35 : HPI) - w) * Math.pow(1 - Math.max(0, h) / Rb, 0.6); else if (live && q > len * 0.86) w += gd * 0.5;
        a += Math.max(-kap, Math.min(kap, w - a)); X += Math.sin(a) * s; Y += Math.cos(a) * s; if (Y > ground - 0.5) { Y = Math.min(Y, ground); lie = Math.min(1, lie + 0.2); if (q0 < 0 && Y > ground - 0.6) q0 = q; } tx[i] = X; ty[i] = Y + lie * 1.5 * Math.sin(q * 0.42 + r.w * (live ? 0.6 : 0)); } };
    const cocked = (k) => { let X = ax, Y = ay; for (let i = 1; i <= n; i++) { const q = i / n, a = -fs * (2.6 - 1.75 * Math.pow(q, 0.85)); X += Math.sin(a) * s; Y = Math.min(ground, Y + Math.cos(a) * s); tx[i] += (X - tx[i]) * k; ty[i] += (Y - ty[i]) * k; } };
    const thrown = (q) => { const tg = L.tgt && L.tgt.alive ? L.tgt : null; if (tg) { const tf0 = tg.spr ? G.unitFrame(tg, B.time) : null, tf = tf0 && G.Eight && !G.Eight.have(tf0) ? (tg.spr.walk && tg.spr.walk[0]) || tf0 : tf0, th = Math.max(8, Math.min(44, tf && tf.h ? tf.h : (tg.rad || 8) * 2)); L.tx = tg.x; L.ty = Math.min(ground - 4, tg.y - (tg.alt || 0) - (tg.z || 0) - th * 0.55); } else if (L.tx == null) { L.tx = ax + L.face * Math.min(44, len * 0.8); L.ty = ground - 7; } // at its chest
      let dx = L.tx - ax, dy = L.ty - ay; const D = Math.hypot(dx, dy) || 1; dx /= D; dy /= D; if (Math.abs(dx) < 0.35) { dx = 0.35 * (L.face || 1); dy = Math.sign(dy || 1) * 0.937; } const over = Math.max(0, Math.min(12, len - D)), C = Math.min(len, D + over), hh = Math.sqrt(Math.max(0, 0.1875 * (len * len - C * C))) * (1 - 0.5 * q * q); // (a line longer than the way arcs over to it)
      CX[0] = ax; CY[0] = ay; CL[0] = 0; for (let k = 1; k <= CP; k++) { const v = k / CP; CX[k] = ax + dx * C * v; CY[k] = Math.min(ground - 1, ay + dy * C * v - 4 * hh * v * (1 - v)); CL[k] = CL[k - 1] + Math.hypot(CX[k] - CX[k - 1], CY[k] - CY[k - 1]); }
      const at = (a) => { let k = 1; while (k < CP && CL[k] < a) k++; const g = CL[k] - CL[k - 1] || 1, v = (a - CL[k - 1]) / g, ux = (CX[k] - CX[k - 1]) / g, uy = (CY[k] - CY[k - 1]) / g; return [CX[k - 1] + ux * g * v, Math.min(ground - 1, CY[k - 1] + uy * g * v), ux, uy]; };
      const E = (0.1 + 0.9 * Math.pow(q, 1.5)) * len, rho = Math.max(1.6, (len * 0.13) * (1 - 0.8 * q)); let X = 0, Y = 0, b = 0, side = 0, on = false, turned = 0;
      for (let i = 1; i <= n; i++) { const a = i * s; if (a <= E) { const p = at(a); tx[i] = p[0]; ty[i] = p[1]; continue; } let d = s; if (!on) { on = true; const p = at(E); X = p[0]; Y = p[1]; b = Math.atan2(p[3], p[2]); side = p[2] >= 0 ? -1 : 1; d = a - E; } // (side: the loop turns over the top)
        for (let m = 0; m < 3; m++) { const st = d / 3; if (turned < 2.8) { const t2 = Math.min(st / rho, 2.8 - turned); b += side * t2; turned += t2; } else b += side * st * (1.5 / len); X += Math.cos(b) * st; Y += Math.sin(b) * st; } tx[i] = X; ty[i] = Math.min(ground - 1, Y); } };
    const wh = !live && u._whT > B.time, still = () => (sp.vine ? vineRest(r, u, ax, ay, ground, f, dt) : rest()); // (still: at rest)
    if (!live) { let k1 = 1; if (L && L.t > WHT.W * 0.6 && L.t < WHT.W + WHT.R + WHT.F) { lineAim(L, u, sp, ax, ay, ground, n * r.seg); k1 = Math.max(0.9, Math.min(sp.pay || 1.3, (Math.hypot(L.tx - ax, L.ty - ay) + 1) / (n * r.seg))); } r.k += (k1 - r.k) * (1 - Math.exp(-dt * (k1 > r.k ? 30 : 6))); } // (a little more of it runs out through the hand, or grows, when he stands far off; drawn in again afterwards)
    let K = 1, grav = 0, drive = 0; const T1 = L ? L.t : -1, fl = flungOf(u), gb = live && u.grab && !u.grab.jaws ? u.grab.v : null; r.coil = !!gb;
    // somebody caught in it: taut from the hand to him, and wound round and round him, the end of it lashing loose
    if (gb) { r.lash = null; const g = u.grab, vh = gb.spr ? gb.spr.h : 16, k0 = g.ph === 'lift' ? Math.max(0, Math.min(1, (g.t - 0.05) / 0.14)) : 1, k = k0 * k0 * (3 - 2 * k0), rx = Math.max(4, Math.min(8, (gb.rad || 6) * 0.8)), gx = gb.x + (ax + fs * 2 - gb.x) * k, y1 = gb.y - (gb.z || 0) - (gb.alt || 0) - vh * 0.72, gy = y1 + (ay - vh * 0.1 - y1) * k, D = Math.hypot(gx - ax, gy - ay) || 1, d0 = Math.max(0, D - rx), a0 = Math.atan2(ay - gy, ax - gx), TN = 1.6 * 6.283, up = vh * 0.62 / TN, wl = Math.hypot(rx * 0.7, up); let X = ax, Y = ay; for (let i = 1; i <= n; i++) { const q = i * s; if (q <= d0) { const v = q / D; X = ax + (gx - ax) * v; Y = ay + (gy - ay) * v + Math.sin(Math.PI * q / d0) * 2; } else { const w = (q - d0) / wl; if (w < TN) { X = gx + Math.cos(a0 + w * fs) * rx; Y = gy + Math.sin(a0 + w * fs) * rx * 0.2 + w * up; } else { const e = (w - TN) * 0.2; X += Math.sin(-fs * 0.35 + Math.sin(r.w * 2.4 + e * 2) * 0.55) * s; Y = Math.min(ground, Y + s * 0.9); } } tx[i] = X; ty[i] = Y; } drive = 0.5; }
    else if (fl) { flungLine(r, u, fl, ax, ay, ground, sp.late); drive = 0.5; r.lash = null; }
    else if (wh) { lineWhirl(r, u, ax, ay, sp.late ? -1 : 1); drive = 0.42; if (L && !L.cracked && T1 >= WHT.W + WHT.R) { L.cracked = true; r.forceCrack = true; } r.slack = 0.3; }
    else if (!live && L && T1 < WHT.W + WHT.R + WHT.F) { if (T1 < WHT.W) { still(); lineBack(r, u, ax, ay, ground, f, 1); K = 1.9; } else { lineThrow(r, L, ax, ay, ground, Math.min(1, (T1 - WHT.W) / (WHT.R - 0.012))); drive = T1 < WHT.W + WHT.R ? 0.66 + 0.2 * (T1 - WHT.W) / WHT.R : 0.4; if (T1 >= WHT.W + WHT.R && !L.cracked) { L.cracked = true; r.forceCrack = true; drive = 0.9; } } }
    else if (!live) { still(); if (L) { const q = (T1 - WHT.W - WHT.R - WHT.F) / WHT.E; K = 0.32 + 0.68 * q; grav = 420 * (1 - q) * (1 - q); if (!L.back) { L.back = true; r.th = u._mo && u._mo.th != null ? u._mo.th + (sp.late ? -0.3 : 0.3) : r.th; /* (a briar is drawn home over the ground, round its own side) */ const dx = x[n] - ax, dy = y[n] - ay, d = Math.hypot(dx, dy) || 1; for (let i = 1; i <= n; i++) { const e = i / n; vx[i] -= dx / d * 170 * e * e; vy[i] -= dy / d * 60 * e * e + 95 * e * e; } } } else if (r.slack > 0) { K = 0.35; grav = 380; } if (r.pre > 0.02) { const k = r.pre * r.pre * (3 - 2 * r.pre); lineBack(r, u, ax, ay, ground, f, k); K = 1 + 0.7 * k; } } // (the end of it springs back from the blow, falls, and is drawn home)
    else if (L && T1 < WHT.W) { rest(); cocked(1); K = 1.7; } else if (L && T1 < WHT.W + WHT.R) { const q = Math.min(1, (T1 - WHT.W) / WHT.R); thrown(q); drive = 0.62; }
    else if (L && T1 < WHT.W + WHT.R + WHT.F) { thrown(1); if (!L.cracked) { L.cracked = true; r.forceCrack = true; drive = 0.85; } else drive = 0.34; } // (taut through the blow, wherever the hand goes)
    else { rest(); if (L) { const q = (T1 - WHT.W - WHT.R - WHT.F) / WHT.E; K = 0.3 + 0.7 * q; grav = 380 * (1 - q) * (1 - q); } else if (r.slack > 0) { K = 0.3; grav = 380; } if (r.pre > 0.02) { const k = r.pre * r.pre * (3 - 2 * r.pre); cocked(k); K = 1 + 0.5 * k; } }
    // ---- and how it follows
    for (const h of [1, 0]) { const A = h ? r.gx[0] : x, C2 = h ? r.gy[0] : y; r.gx[h].set(A); r.gy[h].set(C2); } // (the last two moments, for the blur of a throw)
    const m = Math.max(1, Math.min(8, Math.ceil(dt * 120))), h = dt / m, x0 = x[0], y0 = y[0], j2 = Math.abs(ax - x0) + Math.abs(ay - y0) > 60, fl0 = live ? 2 : wh ? 90 : L ? Math.max(sp.vine ? 14 : 6, L.ty - ground + 4) : sp.vine ? 14 : 6;
    if (r.fresh) { r.fresh = false; for (let i = 1; i <= n; i++) { x[i] = tx[i]; y[i] = ty[i]; } }
    for (let k = 1; k <= m; k++) { x[0] = j2 ? ax : x0 + (ax - x0) * k / m; y[0] = j2 ? ay : y0 + (ay - y0) * k / m;
      for (let i = 1; i <= n; i++) { const e = i / n; if (drive) { const w = drive * (1 - 0.25 * e), px = x[i], py = y[i]; x[i] += (tx[i] - px) * w; y[i] += (ty[i] - py) * w; vx[i] = (x[i] - px) / h * 0.5; vy[i] = (y[i] - py) / h * 0.5; } else { const wn = (32 - 23 * Math.pow(e, 0.6)) * K, dm = 1.5 * wn + 2.4; vx[i] += ((tx[i] - x[i]) * wn * wn - vx[i] * dm) * h; vy[i] += ((ty[i] - y[i]) * wn * wn - vy[i] * dm + grav) * h; }
        const sv = Math.hypot(vx[i], vy[i]); if (sv > 520) { vx[i] *= 520 / sv; vy[i] *= 520 / sv; } if (!drive) { x[i] += vx[i] * h; y[i] += vy[i] * h; }
        const dx = x[i] - x[i - 1], dy = y[i] - y[i - 1], d = Math.hypot(dx, dy) || 1e-4, want = d > s ? s : d < s * 0.88 ? s * 0.88 : d; if (want !== d) { const c = want / d - 1; x[i] += dx * c; y[i] += dy * c; if (!drive) { vx[i] += dx * c / h * 0.3; vy[i] += dy * c / h * 0.3; } } // (it doesn't stretch)
        if (y[i] > ground + fl0) { y[i] = ground + fl0; if (vy[i] > 0) vy[i] = 0; vx[i] *= 0.94; } }
      if (!drive) for (let i = 1; i < n; i++) { const mx = (x[i - 1] + x[i + 1]) / 2 - x[i], my = (y[i - 1] + y[i + 1]) / 2 - y[i]; x[i] += mx * 0.22; y[i] += my * 0.22; } } // (it bends, it doesn't kink)
    r.blur = wh || (L && T1 > WHT.W && T1 < WHT.W + WHT.R + 0.05) ? 1 : 0; r.wh = wh; r.act = false; r.tipV = 0; r.ax = ax; r.ay = ay; if (r.cd > 0) r.cd -= dt; if (r.crack > 0) r.crack -= dt;
  }
  const ropeParts = (r, u, sp, dt, ground) => {
    const n = r.n;
    if (r.forceCrack || (sp.kind === 'whip' && r.act && !r.lash && r.tipV > (sp.crackV || 380) && r.cd <= 0)) { // the crack: a flash and sparks at the tip
      r.forceCrack = false; r.cd = 0.32; r.crack = 0.1; const z = ground - r.y[n];
      for (let i = 0; i < 6; i++) { const a = R() * 6.28, v = 40 + R() * 60; B.parts.length < 1400 && B.parts.push({ k: 'p', x: r.x[n], y: ground, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.4, vz: Math.sin(a) * v * 0.6, life: (0.18 + R() * 0.12) * (sp.vine ? 2.2 : 1), c: sp.vine ? sp.bits[i % sp.bits.length] : i % 2 ? '#fff6c0' : (sp.embers ? '#ffb040' : '#ffffff'), s: 1, g: sp.vine ? 170 : 0, fade: 1 }); }
      S.play(sp.kind === 'chain' ? 'clank' : 'whipcrack', { vol: sp.width > 2 ? 0.6 : 0.4 });
    }
    if (r.lash && r.lash.back && !r.lash.fell && r.y[n] > ground - 2.5) { r.lash.fell = true; for (let i = 0; i < 3; i++) B.parts.length < 1300 && B.parts.push({ k: 'p', x: r.x[n] + (VR() - 0.5) * 6, y: Math.max(ground, r.y[n]), z: 1, vx: (VR() - 0.5) * 22, vy: 0, vz: 8 + VR() * 12, life: 0.3 + VR() * 0.2, c: '#b8a888', s: 1, g: 20, fade: 1 }); } // (the end of it drops to the ground)
    if (sp.embers && R() < dt * sp.embers) { const k = 2 + ((R() * (n - 2)) | 0), q = r.at; if (q) { const j = Math.min(q.n, Math.round(k / n * q.n)); FX.fireBit(q.x[j], u.y + 1, u.y + 1 - q.y[j], 1); } else FX.fireBit(r.x[k], ground, ground - r.y[k], 1); } // (r.at: not seen itself, its sparks come off that one)
    if (sp.smoke && R() < dt * sp.smoke) B.parts.length < 1400 && B.parts.push({ k: 'p', x: r.x[n] + (R() - 0.5) * 2, y: ground, z: ground - r.y[n] - 1, vx: (R() - 0.5) * 5, vy: 0, vz: 7 + R() * 6, life: 0.8 + R() * 0.4, c: R() < 0.5 ? (sp.smokeC || '#6a8a4a') : (sp.fumeC || '#9aff6a'), s: 1, g: 0, fade: 1 }); // thin wisps of fume
  };
  // (user, 28 Dec: "Look for the rope of the goblin kings staff bugging after he throws it": what hung from a weapon is gone with it, and hangs from it afresh once he has it back)
  G.ropeGone = (u) => !!(u._e8 && (u.unarmed || (u.throwA && u.throwA.done && u.throwA.opt && u.throwA.opt.unarm)));
  function unitRopes(u, dt) {
    let f = G.unitFrame(u, B.time); if (G.Eight && f._id) { if (G.Eight.have(f)) u._rpF = f; else f = u._rpF || (u.spr.walk && u.spr.walk[0]) || f; } /* (still being painted: they hang where they hung) */ const L8 = f.ropes && G.Eight && G.Eight.ropesOf(u), L = L8 || (G.ropeGone(u) ? null : f.ropes); if (!L) { if (u.unarmed) u._ropes = null; return; } // (L8: where they hang in the view drawn for the way it faces, from its feet: js/eight.js)
    const rs = u._ropes || (u._ropes = []);
    const X = Math.round(u.x), Y = Math.round(u.y - u.alt - u.z + G.hoverBob(u, B.time)), ground = u.y + 1, vf0 = G.Motion ? G.Motion.faceOf(u) : u.face;
    for (let i = 0; i < L.length; i++) { const a = L[i]; if (!a) continue;
      const [lx, ly] = L8 ? (a.s.vine && G.whirlSwap(u, B, vf0) ? [L[1 - i].x, L[1 - i].y] : [a.x, a.y]) : G.Motion ? G.Motion.xf(u, a.x - f.ax, a.y - f.ay, B.time, B) : [a.x - f.ax, a.y - f.ay], la = a.a + (G.Motion && u._mo ? G.Motion.pose(u, B.time, B).rot : 0); // hand follows the motion layer
      const vf = G.Motion ? G.Motion.faceOf(u) : u.face, ax = X + vf * lx, ay = Y + ly, ang = vf > 0 ? la : Math.PI - la, as = G.ropeSpec(a.s); // the drawn facing (eases through a turn)
      let r = rs[i]; if (r && r.s !== as && G.ropeSpec(r.s.base || r.s) === G.ropeSpec(as.base || as)) r.s = as; if (!r || r.s !== as) { r = rs[i] = newRope(as, ax, ay, ang); r.hx = ax; r.hy = ay; r.hc = Math.cos(ang); r.hs = Math.sin(ang); }
      if (a.s.lash) u._lash = true; if (a.s.lash || a.s.kind === 'whip') { whipStep(r, u, ax, ay, ang, vf, ground, dt); ropeParts(r, u, a.s, dt, ground); continue; }
      const act = u.swing > 0 || !!(u.channel && u.channel.t > 0), k = 1 - Math.exp(-dt * (act ? 14 : 8)); // the hand carries the whip's weight: it eases rather than snaps
      if (r.bx != null) { r.hx += X - r.bx; r.hy += Y - r.by; } r.bx = X; r.by = Y; { const vw = L8 && u._e8n ? u._e8n + (u._e8s < 0 ? '-' : '+') + (vf < 0 ? '-' : '+') : null; if (vw && r.vw && r.vw !== vw) { const dx = ax - r.hx, dy = ay - r.hy; for (let j = 0; j <= r.n; j++) { r.x[j] += dx; r.px[j] += dx; r.y[j] += dy; r.py[j] += dy; } r.hx = ax; r.hy = ay; r.ax += dx; r.ay += dy; } if (vw) r.vw = vw; } /* (turned to another side: the hand is elsewhere at once, and what hangs from it with it) */ // (it goes along with the body: what lags is the arm, or a walker's chain trails its fist by half a body and lies across his belly)
      { // (user, 28 Dec: "Look for the rope of the goblin kings staff bugging after he throws it": the pictures of a blow set the hand somewhere else at a stroke, and the cord was drawn out to ten times its length after it: what is further than it can hang behind, it goes along)
        const dx = ax - r.hx, dy = ay - r.hy, d = Math.hypot(dx, dy), m = Math.max(2, as.len * 0.35); if (d > m) { const q = 1 - m / d, mx = dx * q, my = dy * q; for (let j = 0; j <= r.n; j++) { r.x[j] += mx; r.px[j] += mx; r.y[j] += my; r.py[j] += my; } r.hx += mx; r.hy += my; r.ax += mx; r.ay += my; } }
      r.hx += (ax - r.hx) * k; r.hy += (ay - r.hy) * k; r.hc += (Math.cos(ang) - r.hc) * k; r.hs += (Math.sin(ang) - r.hs) * k; r.act = act;
      const fl = i === 0 ? flungOf(u) : 0; if (fl && dt > 0) { flungLine(r, u, fl, ax, ay, ground); r.x[0] = r.px[0] = r.hx = ax; r.y[0] = r.py[0] = r.hy = ay; for (let j = 1; j <= r.n; j++) { r.px[j] = r.x[j]; r.py[j] = r.y[j]; r.x[j] += (r.tx[j] - r.x[j]) * 0.5; r.y[j] += (r.ty[j] - r.y[j]) * 0.5; } ropeParts(r, u, a.s, dt, ground); continue; } // (the censer in its hand; what hangs at its belt hangs on)
      const gy = L8 ? Math.max(ground, r.hy + 1.5) : ground; /* (struck down toward you, the hand is nearer than his feet) */ simRope(r, r.hx, r.hy, Math.atan2(r.hs, r.hc), gy, dt, act); ropeParts(r, u, a.s, dt, gy);
    }
  }
  // free ropes: { s, a(fr) -> [x, y] start pin, b(fr) -> [x, y] end target (or null), pull (0..1, 1 = pinned), life, ang,
  //               ground, shrink (fraction of length lost per second), z (draw height offset for ground-plane ropes), onEnd }
  function freeRope(o) { const fr = Object.assign({ t: o.life || 1, age: 0 }, o), [ax, ay] = o.a(fr); fr.r = newRope(o.s, ax, ay, o.ang || Math.PI / 2); const b0 = o.b && o.b(fr); if (b0) { const [bx, by] = b0; const r = fr.r; for (let i = 0; i <= r.n; i++) { r.x[i] = r.px[i] = ax + (bx - ax) * i / r.n; r.y[i] = r.py[i] = ay + (by - ay) * i / r.n; } } B.ropes.push(fr); return fr; }
  // a chain whirled round on its own (o.whirl() -> the angle it is held out at, o.R how far): a spiral that trails behind the turn, from where a() holds it
  function freeWhirl(fr, r, u, ax, ay, dt) { const hd = G.Eight && u._e8 ? G.Eight.ropesOf(u) : null; if (hd) { const fc = G.Motion.faceOf(u), sx = ax, sy = ay; let bd = 34; for (const h of hd) { if (!h) continue; const X = u.x + fc * h.x, Y = u.y + h.y + (fr.z || 0), d = Math.abs(X - sx) + Math.abs(Y - sy); if (d < bd) { bd = d; ax = X; ay = Y; } } } /* (from the painted hand, where one is near) */ const n = r.n, A = fr.whirl(), f = u.face < 0 ? -1 : 1, x0 = (ax - u.x) * f, r0 = Math.hypot(x0, Math.sin(A) * 20); if (!r.gx) { r.gx = [new Float32Array(n + 1), new Float32Array(n + 1)]; r.gy = [new Float32Array(n + 1), new Float32Array(n + 1)]; } const first = fr.age <= dt * 1.5; if (!first) { r.gx[1].set(r.gx[0]); r.gy[1].set(r.gy[0]); r.gx[0].set(r.x); r.gy[0].set(r.y); } const lift = ay - (u.y + Math.sin(A) * 6.8), k = first ? 1 : 0.5; r.x[0] = ax; r.y[0] = ay;
    for (let i = 1; i <= n; i++) { const e = i / n, a = A - 0.95 * Math.pow(e, 1.2), ro = r0 + (fr.R - r0) * Math.pow(e, 0.92), X = u.x + f * Math.cos(a) * ro, Y = u.y + Math.sin(a) * ro * (0.34 + 0.21 * e) + lift * (1 - e) + Math.sin(e * 6.5 - fr.age * 15) * 1.8 * e; r.x[i] += (X - r.x[i]) * k; r.y[i] += (Y - r.y[i]) * k; } r.blur = first ? 0 : 1; }
  function stepFreeRopes(dt) {
    for (const fr of B.ropes) { if (fr.whirl && fr.u && fr.u.alive && G.still(fr.u)) continue; // (it hangs in the air as it was)
      fr.t -= dt; fr.age += dt; const r = fr.r; if (fr.fall != null) { fallRope(fr, r, dt); continue; } const [ax, ay] = fr.a(fr);
      if (fr.shrink) r.seg = Math.max(0.4, r.seg * (1 - fr.shrink * dt));
      const gnd = typeof fr.ground === 'function' ? fr.ground(fr) : fr.ground == null ? 1e9 : fr.ground;
      if (fr.whirl) freeWhirl(fr, r, fr.u, ax, ay, dt); else simRope(r, ax, ay, fr.ang == null ? Math.PI / 2 : fr.ang, gnd, dt, true);
      const tb = !fr.whirl && fr.b && fr.b(fr); // end target: pinned (pull 1) or tugged toward it; null = let it fly free
      if (tb) { const n = r.n, k = fr.pull == null ? 1 : fr.pull; r.x[n] += (tb[0] - r.x[n]) * k; r.y[n] += (tb[1] - r.y[n]) * k; }
      if (fr.u) ropeParts(r, fr.u, r.s, dt, gnd < 1e8 ? gnd : r.y[r.n] + 2);
    }
    for (let i = B.ropes.length - 1; i >= 0; i--) if (B.ropes[i].t <= 0) { const fr = B.ropes[i]; B.ropes.splice(i, 1); if (fr.onEnd) try { fr.onEnd(fr); } catch (e) { warnOnce('rope', e); } }
  }
  // whoever held it is dead (sp.falls): it drops where it is, a briar dries up (sp.dry), and after a moment it is gone. For the eye only
  function dropRopes(u) { const L = u._ropes; u._ropes = null; if (!L || u._ropeHide > B.time) return; for (const r of L) { if (!r || !r.s.falls || r.hid > B.time) continue; if (!r.vx) { r.vx = new Float32Array(r.n + 1); r.vy = new Float32Array(r.n + 1); } for (let i = 0; i <= r.n; i++) { const v = Math.hypot(r.vx[i], r.vy[i]); if (v > 150) { r.vx[i] *= 150 / v; r.vy[i] *= 150 / v; } } /* (the arm behind it is gone, and most of the swing with it) */ r.blur = 0; r.crack = 0; r.wh = false; r.lash = null; B.ropes.push({ s: r.s, r, t: 1.5, age: 0, fade: 0.5, fall: u.y + 1, dep: u.y + (r.s.back ? -0.5 : 0.5) }); } }
  // (user, 26 Dec: "Saw a large wooden ligament / line shoot out upon a plants death": killed in the middle of its lash, every point of the whip flew on by itself, as fast as it had been thrown, and the line was drawn out to twelve times its length, clear across the field. It is held together now: no stretch of it ever gets longer than it is)
  function fallRope(fr, r, dt) { const n = r.n, x = r.x, y = r.y, vx = r.vx, vy = r.vy, s = r.seg * Math.max(1, r.k || 1), m = Math.max(1, Math.min(8, Math.ceil(dt * 90))), h = dt / m; if (!(h > 0)) return;
    for (let k = 0; k < m; k++) { for (let i = 0; i <= n; i++) { const g = fr.fall + Math.sin(i * 0.8 + (r.s.late ? 2 : 0)) * 2.4; if (y[i] >= g - 0.5 && vy[i] >= 0) { y[i] += (g - y[i]) * Math.min(1, h * 14); vx[i] *= Math.max(0, 1 - h * 12); vy[i] = 0; } else { vy[i] += 430 * h; y[i] = Math.min(g, y[i] + vy[i] * h); } x[i] += vx[i] * 0.5 * h; }
      for (let q = 0; q < 6; q++) for (let j = 1; j <= n; j++) { const i = q & 1 ? n + 1 - j : j, dx = x[i] - x[i - 1], dy = y[i] - y[i - 1], d = Math.hypot(dx, dy); if (d <= s) continue; const c = (d - s) / d * 0.5; x[i] -= dx * c; y[i] -= dy * c; x[i - 1] += dx * c; y[i - 1] += dy * c; const ax = (vx[i] + vx[i - 1]) / 2, ay = (vy[i] + vy[i - 1]) / 2; vx[i] += (ax - vx[i]) * 0.5; vx[i - 1] += (ax - vx[i - 1]) * 0.5; vy[i] += (ay - vy[i]) * 0.5; vy[i - 1] += (ay - vy[i - 1]) * 0.5; } // (what pulls apart takes along its neighbour)
      const c0 = n >> 1; for (const o of [1, -1]) for (let i = c0 + o; i >= 0 && i <= n; i += o) { const dx = x[i] - x[i - o], dy = y[i] - y[i - o], d = Math.hypot(dx, dy); if (d > s) { x[i] = x[i - o] + dx * s / d; y[i] = y[i - o] + dy * s / d; } } }
    if (fr.age > 0.45 && r.s.dry) r.s = r.s.dry; }
  // frozen solid or of stone (js/fx.js G.still): the moments its pictures go by wait for it, so it goes on just where it was; and what hangs from it hangs as it hung, down with it if it falls
  const STAMPS = ['_castV', '_castT', '_castD', '_castO', '_castM', '_castH', '_ckT', '_whT'];
  function holdStill(u, dt) { for (const k of STAMPS) if (u[k] != null) u[k] += dt; if (u._dg) u._dg.t0 += dt; if (u._gore && u._gore.hit != null) u._gore.hit += dt; if (u._pall) u._pall.t += dt; if (u._lg) u._lg.t = B.time; if (G.Motion) G.Motion.hold(u, dt);
    const y = u.y - u.alt - u.z; if (u._ropes && u._rpY != null) { const dx = u.x - u._rpX, dy = y - u._rpY; if (dx || dy) for (const r of u._ropes) if (r) { for (let i = 0; i <= r.n; i++) { r.x[i] += dx; r.px[i] += dx; r.y[i] += dy; r.py[i] += dy; } r.hx += dx; r.hy += dy; if (r.bx != null) { r.bx += dx; r.by += dy; } } } u._rpX = u.x; u._rpY = y; }
  B.stepRopes = (dt) => { for (const u of B.units) if (!u.alive && u._ropes && u._lash) dropRopes(u); for (const u of B.units) if (u.alive && !u.gone) { if (u.status.frozen > 0 && !u._cw) { holdStill(u, dt); continue; } u._rpY = null; if (G.Motion) G.Motion.step(u, dt, B); if (!(u.status.frozen > 0)) unitRopes(u, dt); } if (B.ropes.length) stepFreeRopes(dt); };

  // ---------- main update ----------
  B.update = (dt) => {
    if (!B.started) { T.update(dt); FX.update(dt); B.stepRopes(dt); return; }
    B.time += dt; T.update(dt);
    if (B.tickers && B.tickers.length) { const L = B.tickers; B.tickers = []; /* (what one of them begins meanwhile, a cloud where Blight's prey fell, goes on from the next step; it used to be forgotten) */ B.tickers = L.filter((k) => { try { return (k._by ? atBody(k._by, () => k(dt)) : k(dt)) !== false; } catch (e) { warnOnce('ticker', e); return false; } }).concat(B.tickers); } // timed spell effects
    if (B.soulQ) G.Souls.step(B.api); // (js/units/soulmonger.js)
    if (B.hawks) G.HawkCall.step(B.api); // (js/units/rangerhawk.js)
    if (!B.over) for (const u of B.units) if (u.manaMax && u.alive && !u.gone && !u.channel && !(u.status.frozen > 0) && !(u.status.stone > 0)) gainMana(u, MANA.time[manaRole(u)] * (u.def.count > 2 ? MANA.pack || 1 : 1) * dt, 'time'); // (slowly over time, whatever it is kept from doing)
    for (const u of B.units) if (u.alive) step(u, dt);
    for (const u of B.units) if (u.alive && u.def.fly && !u.gone) { const hi = Math.max(u.alt || 0, u.z || 0); if (hi > 11) u._up = true; else if (u._up && hi < 0.8) { u._up = false; if (u.rad >= 8 || u.big) FX.landing(u); else FX.dust(u.x, u.y, 4); } } // a flyer touching down: dust rolls away from a big one
    separate(dt);
    B.stepRopes(dt);
    for (const p of B.proj) { p.t += dt; if (p.home) seek(p, dt); if (p.hold && p.t < p.hold + 0.034 && p.src && p.src.alive) { const q = G.Cast.pt(p.src, B, p.gun2); if (q.drawn) { p.sx = q.x; p.sy = q.y; p.sz = q.z; } } const s = Math.min(1, p.hold ? Math.max(0, p.t - p.hold) / (p.T - p.hold) : p.t / p.T); p.x = p.sx + (p.tx - p.sx) * s; p.y = p.sy + (p.ty - p.sy) * s; p.z = p.sz + (p.tz - p.sz) * s + p.arc * 4 * s * (1 - s); p.spin += dt * 20;
      if (!p.aoe && !p.braced && p.tgt && p.tgt.blocker && p.T - p.t < 0.15) { p.braced = true; if (canBlock(p.tgt)) raiseShield(p.tgt, p); } // shield comes up as the shot closes in
      if (!p._dr && p.tgt && p.tgt.dodge && p.src && !p.aoe && !p.type && !p.fire && !p.explode && p.T - p.t < 0.11 && p.tgt.alive) p._dr = dodges(p.tgt, p.src, p.sx, p.sy, true);
      if (p.kind === 'fireball' || p.kind === 'meteor' || p.kind === 'firebolt') FX.fireBit(p.x, p.y - p.z, 0, p.kind === 'meteor' ? 3 : 1);
      else if (FX.PCOL[p.kind] && R() < 0.5) FX.mote(p.x, p.y, p.z, p.color || FX.PCOL[p.kind], 0.25);
      if (s >= 1) { p.done = true; if (p.ray) G.Cast.ray(B, p); p.aoe && !p.src ? withCtx('c', p.credit || 'spells', () => explode(p.tx, p.ty, p.aoe, p.dmg, null, p)) : resolve(p); } }
    B.proj = B.proj.filter((p) => !p.done);
    for (const u of B.units) if (u.pin && u.alive) { u.x = u.pin[0]; u.y = u.pin[1]; if (u.def.rooted || u.def.passive === 'tentacle') { u.z = u.vx = u.vy = u.vz = 0; u.fall = null; } } // (whatever tugged at it this step, a rooted body stands where it stood)
    // plague rises
    if (B.rises.length) for (const r of B.rises) { r.t -= dt; if (r.t <= 0 && !r.done) { r.done = true;
      if (aliveCount() < MAXU && G.UNITS[r.id]) { const z = makeUnit({ id: r.id, tier: r.tier, uid: r.uid + '~z' }, r.team, r.x, r.y);
        const k = r.k || G.INFECT; // (r.k: how strong it comes back, and whether those it kills rise too: Miasmar's flock, js/units/miasmar.js)
        if (k.own && r.u && r.u.maxhp > 0) { z.maxhp = r.u.maxhp; z.atk = r.u.atk; } z.maxhp *= k.hp; z.hp = z.maxhp; z.atk *= k.atk; z.speed *= k.spd; z.infected = !!k.spread; if (k.spread) z.infK = r.k; z.zombie = true; z.revives = null; z.summoned = true; clampU(z); B.units.push(z); r.z = z; if (r.up) r.up(z);
        FX.dust(z.x, z.y, 10); FX.text(z.x, z.y - z.spr.h - 8, 'INFECTED', '#9ad060', 1); S.play('die'); } } }
    if (G.Rising) G.Rising.step(B, dt); // (seen to get up, before their time: js/rising.js)
    if (B.rises.length > 20) B.rises = B.rises.filter((r) => !r.done);
    if (B.bones.length) bonesTick(dt);
    // auras (Angels heal, Support haste)
    B.auraT = (B.auraT || 0) - dt;
    if (B.auraT <= 0) { B.auraT = Math.max(0.3, B.auraT + 0.5); // (twice a second, whatever the frame rate)
      const best = new Map(), grace = new Map(); // the Support trait: each ally takes the single strongest aura near it (several supports don't stack); the Angels' the same: 1% is 1%, however many of them stand near (they used to add up: 4% with two, 10.5% with three)
      for (const a of B.units) if (a.alive && !a.gone && (a.angelAura || a.supportAura)) for (const v of B.units) if (v.alive && !v.gone && v.team === a.team && dist(a, v) < 70) {
        if (a.angelAura) { const o = grace.get(v); if (!o || a.angelAura > o.angelAura) grace.set(v, a); }
        if (a.supportAura) { const o = best.get(v); if (!o || a.supportAura > o.s || (a.supportAura === o.s && (a.supportArmor || 0) > o.a)) best.set(v, { s: a.supportAura, a: a.supportArmor || 0, m: a.supportMana || 0, by: a }); }
      }
      for (const [v, a] of grace) { healQ(v, v.maxhp * a.angelAura * 0.5, a); if (R() < 0.12) FX.sparkle(v.x, v.y - v.spr.h * 0.6, '#ffe9a0', 1); }
      for (const v of B.units) { if (!v.buffs) continue; for (let i = v.buffs.length - 1; i >= 0; i--) if (v.buffs[i].aura) v.buffs.splice(i, 1); v.auraBy = null; v.auraMana = 1; } // last tick's aura, replaced (never doubled up)
      for (const [v, o] of best) { v.buffs.push({ k: 'aspd', v: 1 + o.s, t: 0.6, aura: 'support' }); if (o.a) v.buffs.push({ k: 'armor', v: o.a, t: 0.6, aura: 'support' }); v.auraMana = 1 + o.m; v.auraBy = o.by; } }
    FX.update(dt);
    const SD = (G.SUDDEN_DEATH || 120) + (B.sdShift || 0); // overtime: after this many seconds everyone starts to wither, faster and faster
    if (B.time > SD && !B.over) for (const u of B.units) if (u.alive) damageTick(u, u.maxhp * 0.02 * (B.time - SD) * dt * 0.5); // (not once it's over: survivors stand on the field for the result / view)
    if (B.bell && B.time > B.bell && !B.over) for (const u of B.units) if (u.alive && u.team === 0) damageTick(u, u.maxhp * G.BELL.k * dt); // (the bell has tolled: js/challenges.js)
    if (!B.over) lastCharmed();
    if (!B.over) { // a side is beaten only when every one of ITS units is dead: a charmed enemy still counts as an enemy (it turns back)
      const home = (u) => (u.charm ? u.charm.team : u.team);
      const a = B.units.some((u) => u.alive && !u.yields && home(u) === 0), e = B.units.some((u) => u.alive && !u.yields && home(u) === 1); // (yields: he alone is left, can't fight, and nobody has come to fetch him: he gives himself up)
      if (!a || !e) { B.over = true; B.draw = !a && !e; B.winner = a ? 0 : 1; B.endT = 1.8; S.play(B.winner === 0 ? 'win' : 'lose'); // (both sides wiped out together: a draw, which is still your loss)
        for (const u of B.units) { if (u.charm) { u.team = u.charm.team; u.charm = null; u.tgt = null; } /* the spell breaks: survivors stand with their own side */ if (u.alive) { u.burn = 0; u.burnDps = 0; if (u.status) u.status.poison = u.status.acid = null; } } } // (and whatever burned or gnawed at them goes out)
    } else B.endT -= dt;
    if (B.over) { for (const u of B.units) { if (!u.alive) u._hpEnd = null; else if (u._hpEnd == null) u._hpEnd = u.hp; else if (u._hpEnd > 0 && u.hp > u._hpEnd) u.hp = u._hpEnd; else u._hpEnd = u.hp; } B._ended = true; } else if (B._ended) { B._ended = false; for (const u of B.units) u._hpEnd = null; } // (a final boss's false end: the fight goes on)
  };
  B.survivingCards = () => { const set = new Set(); for (const u of B.units) if (u.alive && (u.charm ? u.charm.team : u.team) === 0) set.add(u.card.uid); return set; };
  // ---------- API for unit family files (abilities / passives) — see CONTRACT.md ----------
  B.api = {
    throwAct: (u, t, o, opt) => throwAct(u, t, o, opt), // a visible throw: windup → release at the hand (shoot) → follow-through
    B, T, FX, R, S, get units() { return B.units; },
    castPt: (u) => G.Cast.pt(u, B), castBeam: (u, x, y, col, w) => G.Cast.beam(B, u, x, y, col, w), castTo: (u, x, y, col, o) => G.Cast.to(B, u, x, y, col, o), castFlash: (u, col, r) => G.Cast.flash(B, u, col, r), // (from the head of its staff, or its hand: js/castfx.js)
    sweepKindOf: (u) => sweepKind(u), // (which swarm sweep a unit would use: slash / swipe / slam / tail / spin, or null)
    sweepTry: (u, t, aspd) => sweepTry(u, t, aspd), sweepVictims: (u, k) => sweepVictims(u, k), canGrab: (u, v) => !!canGrab(u, v), grab: (u, v, p) => { if (!reachFor(u, v, p)) startGrab(u, v, p); }, basicHit: (u, v, eff) => onBasicHit(u, v, eff), reachDist: (u, v) => reachDist(u, v), landAt: (u, d) => landAt(u, d), // (for those who pick their own moves: G.Blows)
    aoe: (u, k, hit, after) => aoe(u, k, hit, after), aoeLand: (u, k, after) => aoeLand(u, k, after), aoeHold: (u, k) => aoeHold(u, k), // how a blow that hits all around is shown: it lands `hit` seconds from now / now / goes on and on (called every step)
    manaHit: (u, k) => manaHit(u, k), // (a blow of its own, for those who pick their own moves)
    damage: (src, t, amt, o) => damage(src, t, amt, o || {}), kill: (u, src, o) => { if (u && u.alive) kill(u, src && src.alive ? src : null, u.maxhp * 0.1, o || {}); }, // (kill: its time is up: js/units/undefeated.js)
    heal: (u, amt) => heal(u, amt), healed: (u, h0) => ownHeal(u, h0), /* (its health was h0 a moment ago: what it has gained by itself, for the stats) */ mend, mendOver, mendRoom, // (mend(healer, who, share): capped by G.HEAL_MAX)
    status: applyStatus, atkUp, powUp, might: (u, t) => (u ? buff(u, 'atk') * fervour(u, t) : 1), /* (might: what damage() would multiply its blow on t with, for harm that doesn't go through there: digesting) */ downStill, // (downStill(u, seconds, how fast): frozen solid or of stone, it falls out of the sky)
    shoot: (u, t, o) => shoot(u, t, Object.assign({ kind: 'bolt', dmg: u ? u.atk : 5 }, o || {})),
    explode: (x, y, r, dmg, src, o) => explode(x, y, r, dmg, src, o || {}),
    release: (t) => { if (t && t.alive) kill(t, null, 0, { vanish: 1 }); }, // (it is gone, and leaves nothing)
    summon, transform: (u, id, o) => doTransform(u, id, o || {}), mimic, copyable, faceWorth, finalOne: (id) => ENDS.has(id), copyOf: (v) => [FIRST[v.def.id] || v.def.id, Math.max(1, Math.min(3, v.asT || (v.card && v.card.tier) || v.tier || 1))],
    channel: (u, dur, fn) => { u.channel = { id: 'custom', t: dur, tick: 0, fn, el: 0 }; },
    buff: (u, k, v, t, src) => addBuff(u, k === 'hot' ? { k, v, t, by: CREDIT || ACTOR || undefined } : { k, v, t }, src === undefined ? abilSrc() : src), // heal-over-time remembers its healer (stats); the same ability's buff refreshes rather than stacks
    charm, unstring, swallow, burrow, sapMana, fear, hug, skyPrey, skyLeap,
    toss: (src, v, vx, vy, vz) => { if (!v || !v.alive || v.pin) return; v.vx = vx; v.vy = vy; v.vz = vz; v.z = Math.max(v.z, 1); v.tossBy = src || null; v._imp = 0; if (v.spr && Math.hypot(vx, vy) + Math.abs(vz) * 0.5 > 100) v._fg = G.tumble(B, v, src && src.spr ? src : null, null); }, // hurl a unit: it crashes into its friends where it lands
    flat: (u, v, x, y, vz, sooner) => { flat(v, x, y, vz, { W: sooner, K: 0, jaws: 1 }); v._fg = G.tumble(B, v, u, { face: u.face }, null, 1); }, // (thrown at x, y, flat and hard, there `sooner` than with a lob that goes up with vz: js/units/fourarm.js)
    enemies: enemiesOf, allies: alliesOf, dist, gap: reachDist, flying, // (gap: how far apart for a blow. Two large bodies are kept apart by their length, not by their rad: whoever asks 'is it in my reach?' asks this, or a whirl beside a hydra cuts nothing, user 26 Dec)
    nearest: (u, list) => (list || []).reduce((b, v) => (!b || dist(u, v) < dist(u, b) ? v : b), null),
    text: (x, y, s, c, z) => FX.text(x, y, s, c || '#fff', z || 1),
    label: (u, s) => label(u, s), stun: (u, s) => stunU(u, s), resist: resistOf,
    preyFor: (u, v) => !!preyFor(u, v), // (small enough for its fist)
    canSnatch: (u, v, medium) => canSnatch(u, v, medium), snatch: (u, v, o) => { if (!canSnatch(u, v, o && o.medium)) return false; u.snatch = { v, o: o || {}, t: 0 }; return true; }, // the Roc's Sky Snatch
    rope: (o) => freeRope(o), // physics rope driven by an ability (see the rope section above)
    breathPass: (u, t, dt, o) => (u.grounded > 0 ? breathStand : breathPass)(u, t, dt, o || {}), BP_WAIT, breathes, fwdAng: (u, mx, my, tx, ty, m) => fwdAng(u, mx, my, tx, ty, m), // strafing breath runs / a ground breather's forward cone
    moveTo: (u, x, y, mul, dt) => moveTo(u, x, y, mul == null ? 1 : mul, dt), faceTo: (u, x) => faceTo(u, x, 1), rockBreaks, reachUp: (u, t) => reachUp(u, t), rngd: (u) => rngd(u), // (js/props.js walks a giant to a rock)
    flee: (u, mul, dt) => { if ((u._flD = (u._flD || 0) - dt) <= 0 || u._flG == null) { u._flD = 0.22; wayOut(u, mul, u._flG == null ? null : u._flG, true); u._flG = WAY.a; if (u._flA == null) u._flA = WAY.a; } u._flA = bear(u._flA, u._flG, dt); moveTo(u, u.x + Math.cos(u._flA) * 24, u.y + Math.sin(u._flA) * 24, mul, dt); }, // (away from whoever could reach it, by the way that is best: as money folk run)
    bounds: (u) => [X0, yTopOf(u), maxX(u), Y1], // (how far it can go: left, top, right, bottom)
  };
  B.start = () => { B.started = true; S.play('horn'); { const e = B.units.find((u) => u.elder && u.team === 0); if (e) { FX.text(e.x, e.y - (e.alt || 0) - e.spr.h * e.elderK - 16, 'ELDER WYRM', '#ffd23a', 1.5); FX.ring(e.x, e.y, e.rad * 2 + 12, '#ffd23a'); S.play('roar'); } } if (REL.size && G.SR) G.SR.start(B.api, REL); for (const u of B.units.slice()) runPassive(u, 'onStart'); for (const u of B.units) if (winged(u) && !u.aloft && !u.grounded) u.alt = 0; /* (everything with wings jumps up from where it stood) */ if (G.onBattleStart) G.onBattleStart(B); }; // (events.js: next-battle boons)
  return B;
};
G.BattleCore = G.Battle; // (as it is here, before other files hang their own work on it)
// what these cards would have on the field together before the fight has begun: their own numbers with the species and class bonuses, your relics and the
// Elder's crown on top. Nothing is drawn or built for it: { units, ... }, the units as in a real battle
G.fieldUnits = (cards, cfg = {}) => G.BattleCore(Object.assign({ seed: 1, terrain: { W: 640, H: 272 }, enemies: [] }, cfg, { dry: true, allies: cards.map((card) => ({ card, x: 200, y: 150 })) }));
