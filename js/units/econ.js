// ===== WARCAMP — Economy units: fighters whose real job is money =====
// The Goblin Pickpockets lift coins mid-fight, the Camp Paymaster draws wages, the Orc Bounty Taker cashes in kills,
// the Goblin Moneylender earns on your savings, the Coin Baron pays a dividend (and hires sellswords), and the
// Coinheart Golem sheds coins as it is struck. They all fight, but are weaker than combat units of their rarity.
// Rules: payouts need a WON fight and the unit ALIVE at its end (coins ride with whoever pocketed them), except the flat
// base of the Pickpockets and the Bounty Taker, who go down too often: any win pays that. All is paid once in
// BattleScene.finish() with the other result lines (so it is saved with the win: no double pay on Continue), grows a
// little each world, and is capped per unit and per fight (G.ECON.fightCap) so stacking econ units can't break the
// economy. Team size left unused pays $1 a point (RN.reward), so a unit's real profit is its pay minus its cost: they
// take 1 (the Baron and the Golem 2 / 3 / 4 with their tiers) and always bring home more than that. `armyCost` is what they
// count for in an ENEMY army's budget (G.armyCost, js/run.js), by how they
// fight (js/balance.js, ECON-LOW). How the numbers were measured: BALANCE_NOTES.md, ECON-COST.
(() => {
  const A = G.Art, shade = A.shade;
  const GOB = G._GOB, H = G._H, GI = G._GIANTS;
  const GOLD = '#f2c23a', GOLD_D = '#a87418', GOLD_L = '#fff0a0';

  // ---------- money rules (provisional) ----------
  const E = G.ECON = {
    pickBase: [2, 3, 4], bountyBase: [3, 4, 5], //                      Pickpockets, Bounty Taker: any win (+ perWorld), on their feet or not
    lendBase: [2, 3, 4], golemBase: [3, 4, 5], //                       Moneylender, Golem: on top, if alive
    pickCap: [3, 4, 6], pickEvery: [3, 2, 2], pickKill: [1, 1, 2], // Goblin Pickpockets: the pair shares one cap
    wages: [3, 4, 6], //                                               Camp Paymaster, if he survives
    bountyCap: [3, 4, 6], //                                            Orc Bounty Taker: $1 a kill, $2 for a big one or a boss
    lendCap: [5, 5, 5], lendPer: [10, 8, 6], //                         Goblin Moneylender: +$1 per this many dollars you hold, up to $5
    dividend: [6, 8, 10], //                                           Coin Baron, if he survives
    golemCap: [8, 12, 18], golemEvery: [2, 2, 1], //                    Coinheart Golem: a coin every Nth blow it takes
    perWorld: 1, perWorldBig: 2, //                                     + this per world (0, 1, 2) on the scaled payouts
    fightCap: [23, 25, 27], //                                          all econ income from one fight, by world: what a Tier 3 Coinheart Golem can bring by itself (it was 18, 20, 24, and cut its promised pay. User, 30 Dec: "Ensure purse full amounts are correct across all worlds and tiers")
  };
  const world = () => Math.max(0, Math.min(2, Math.floor(((((G.Run && G.Run.s) || {}).stage) || 0) / 3)));
  const tierOf = (u) => Math.max(1, Math.min(3, u.asT || (u.card && u.card.tier) || u.tier || 1));
  const cardKey = (u) => (u.card ? (u.card.uid != null ? 'u' + u.card.uid : 'c' + u.card.id) : 'd' + u.def.id);
  const top = (u) => ((u.spr && u.spr.h) || 20) * 0.7 + (u.alt || 0) + (u.z || 0);
  const capOf = (u) => { const T = tierOf(u), w = world(), e = u.def.econ;
    return e === 'pick' ? E.pickCap[T - 1] + w * E.perWorld : e === 'bounty' ? E.bountyCap[T - 1] + w * E.perWorld : e === 'golem' ? E.golemCap[T - 1] + w * E.perWorldBig : 0; };
  const st = (B) => B.econ || (B.econ = { coins: [], drops: [], got: {}, disp: 0, bump: 0, lostT: 0, last: null, sfxT: 0, has: false });

  // ---------- the battle side: purses, coin pops, the purse counter ----------
  const EC = G.Econ = {
    E, world, capOf,
    // pocket n coins into u's purse (your units only; capped per card per fight); a coin pops at (x, y, z) and flies to the counter
    pocket(B, u, n, x, y, z) {
      if (!B || !u || u.team !== 0 || !u.alive || !(n > 0) || !u.def.econ) return 0;
      const S = st(B), k = cardKey(u), cap = capOf(u), got = S.got[k] || 0, add = Math.max(0, Math.min(n, cap - got));
      if (!add) { if (!u.econFull) { u.econFull = true; B.FX.text(u.x, u.y - top(u) - 6, 'Purse full', '#c8b070', 0.8); } return 0; }
      S.got[k] = got + add; u.purse = (u.purse || 0) + add; S.has = true;
      const px = x != null ? x : u.x, py = y != null ? y : u.y, pz = z != null ? z : top(u);
      for (let i = 0; i < add; i++) S.coins.push({ x: px + (i - (add - 1) / 2) * 5, y: py, z: pz, t: -i * 0.09, r: i });
      B.FX.text(px, py - pz - 5, '+$' + add, '#ffd23a', 1);
      if (B.FX.sparkle) B.FX.sparkle(px, py - pz, '#ffd23a', 4);
      return add;
    },
    // a thief or bounty hunter falls: the coins he carried scatter and are lost
    spill(B, u) {
      if (!B || !u || u.team !== 0 || !(u.purse > 0)) return;
      const S = st(B), n = u.purse; u.purse = 0;
      B.FX.text(u.x, u.y - top(u) - 6, '-$' + n, '#ff6a5a', 1);
      for (let i = 0; i < Math.min(8, n * 2); i++) S.drops.push({ x: u.x, y: u.y, z: top(u) * 0.6, vx: (Math.sin(i * 2.4) * 40), vz: 60 + (i % 3) * 25, t: 0 });
    },
    carried(B) { let n = 0; for (const u of B.units) if (u.team === 0 && u.alive && u.purse) n += u.purse; return n; },
    // drawn by BattleScene over the field (screen space): coins flying to the purse counter, at (px, py): right of the stage's plaque
    drawHud(c, B, toScreen, t, px = Math.round(G.W / 2 + 40), py = 2) {
      const S = B.econ;
      for (const u of B.units) { const m = u.econMark; if (!m || !u.alive || !m.v || !m.v.alive) continue; // a bounty taker's mark
        const [sx, sy] = toScreen(m.v.x, m.v.y - top(m.v) - 10), p = 0.6 + 0.4 * Math.sin(t * 8);
        c.globalAlpha = p; c.strokeStyle = '#ff4a3a'; c.lineWidth = 1.2; c.beginPath(); c.arc(sx, sy, 5, 0, 7); c.stroke();
        c.beginPath(); c.moveTo(sx - 8, sy); c.lineTo(sx - 3, sy); c.moveTo(sx + 3, sy); c.lineTo(sx + 8, sy); c.moveTo(sx, sy - 8); c.lineTo(sx, sy - 3); c.moveTo(sx, sy + 3); c.lineTo(sx, sy + 8); c.stroke();
        c.globalAlpha = 1; G.txt(c, '$', sx, sy, '#ffd23a', 8, 'center', true); }
      if (!S || !S.has) return;
      const dt = S.last == null ? 0 : Math.max(0, Math.min(0.1, t - S.last)); S.last = t;
      const pw = 50, ph = 21, tx = px + 13, ty = py + 11; // the purse plaque
      const carried = EC.carried(B);
      let arrived = 0;
      for (const q of S.coins) { q.t += dt;
        if (q.t < 0) continue;
        let x, y;
        if (q.t < 0.3) { const [sx, sy] = toScreen(q.x, q.y - q.z - 18 * Math.sin(Math.PI * Math.min(1, q.t / 0.3) * 0.5)); x = sx; y = sy; q.sx = sx; q.sy = sy; }
        else { const k = Math.min(1, (q.t - 0.3) / 0.5), e = k * k * (3 - 2 * k); x = q.sx + (tx - q.sx) * e; y = q.sy + (ty - q.sy) * e - Math.sin(Math.PI * k) * 26; if (k >= 1) { q.done = true; arrived++; continue; } }
        const w = Math.abs(Math.cos(q.t * 12 + q.r)) * 7 + 1; if (G.icons && G.icons.coin) c.drawImage(G.icons.coin, x - w / 2, y - 3.5, w, 7); else { c.fillStyle = GOLD; c.fillRect(x - w / 2, y - 3, w, 6); } }
      if (arrived) { S.coins = S.coins.filter((q) => !q.done); S.disp = Math.min(carried, S.disp + arrived); S.bump = 1; if (t - S.sfxT > 0.1 && G.Sfx) { S.sfxT = t; G.Sfx.play('coin'); } }
      if (S.disp > carried) { S.disp = carried; S.lostT = 1; }
      for (const d of S.drops) { d.t += dt; d.x += d.vx * dt; d.vz -= 260 * dt; d.z = Math.max(0, d.z + d.vz * dt); if (d.z <= 0) { d.vx *= 0.6; d.vz = Math.abs(d.vz) * 0.3; } }
      S.drops = S.drops.filter((d) => d.t < 1.4);
      for (const d of S.drops) { const [sx, sy] = toScreen(d.x, d.y - d.z); c.globalAlpha = Math.max(0, 1 - d.t / 1.4); const w = Math.abs(Math.cos(d.t * 10)) * 5 + 1; c.fillStyle = GOLD_D; c.fillRect(sx - w / 2, sy - 2, w, 4); c.fillStyle = GOLD; c.fillRect(sx - w / 2, sy - 2, Math.max(1, w - 1), 3); } c.globalAlpha = 1;
      S.bump = Math.max(0, S.bump - dt * 4); S.lostT = Math.max(0, S.lostT - dt * 1.5);
      if (G.plaque) G.plaque(c, px, py, pw, ph); else { c.fillStyle = 'rgba(10,6,12,0.55)'; c.fillRect(px, py, pw, ph); }
      if (S.lostT > 0) { c.fillStyle = `rgba(255,70,60,${0.45 * S.lostT})`; c.fillRect(px + 2, py + 2, pw - 4, ph - 4); }
      const s = 1 + S.bump * 0.35; if (G.icons && G.icons.coin) c.drawImage(G.icons.coin, tx - 4.5 * s, ty - 4.5 * s, 9 * s, 9 * s);
      G.txt(c, '$' + S.disp, px + 21, ty, S.lostT > 0.3 ? '#ff8a7a' : '#ffd23a', 11, 'left', true);
    },
    // the result-screen lines for a won fight: [label, amount]; BattleScene adds them to the purse with the rest.
    // paid: what the win has paid so far (the moneylender counts his interest on that too, after everybody else's pay)
    lines(B, paid = 0) {
      const s = G.Run && G.Run.s; if (!s || !B) return [];
      const w = world(), groups = new Map();
      for (const u of B.units) if (u.team === 0 && u.def && u.def.econ && u.card && !u.def.hidden) { const k = cardKey(u); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(u); }
      const out = [], sum = () => out.reduce((a, l) => a + l[1], 0), lend = (us) => us[0].def.econ === 'lend';
      for (const us of [...groups.values()].sort((a, b) => lend(a) - lend(b))) {
        const d = us[0].def, T = tierOf(us[0]), alive = us.filter((u) => u.alive);
        const purse = alive.reduce((a, u) => a + (u.purse || 0), 0);
        if (d.econ === 'pick') out.push(['Pickpocketed', E.pickBase[T - 1] + w * E.perWorld + purse]); // (these two pay their base even when they fell)
        else if (d.econ === 'bounty') out.push(['Bounty pay', E.bountyBase[T - 1] + w * E.perWorld + purse]);
        else if (!alive.length) continue;
        else if (d.econ === 'golem') out.push(['Coins off the golem', E.golemBase[T - 1] + purse]);
        else if (d.econ === 'wages') out.push(["Paymaster's wages", E.wages[T - 1] + w * E.perWorld]);
        else if (d.econ === 'dividend') out.push(["Coin Baron's dividend", E.dividend[T - 1] + w * E.perWorldBig]);
        else if (d.econ === 'lend') out.push(["Moneylender's interest", E.lendBase[T - 1] + Math.min(E.lendCap[T - 1], Math.floor(((s.money || 0) + paid + sum()) / E.lendPer[T - 1]))]);
      }
      // one purse per fight: over the cap, the biggest line gives up a dollar at a time (so nobody's pay is wiped out)
      let over = out.reduce((a, l) => a + l[1], 0) - E.fightCap[w]; const full = new Set();
      for (; over > 0; over--) { const l = out.reduce((a, q) => (q[1] > a[1] ? q : a)); l[1]--; full.add(l); }
      for (const l of full) l[0] += ' (purse full)';
      return out.filter((l) => l[1] > 0);
    },
  };

  // ---------- units (provisional stats: BALANCE-LEAD owns the final numbers) ----------
  const U = {
    goblin_pickpockets: { name: 'Goblin Pickpockets', race: 'Goblins', cls: 'assassin', rarity: 'uncommon', count: 2, hp: 14, atk: 4, armor: 0,
      range: 10, speed: 40, aspd: 0.75, cost: 1, armyCost: 2, sprite: 'goblin_cutpurse', weapon: 'shank', rogue: true, foot: [2, 'bare'], econ: 'pick', passive: 'econ_pick',
      ability: { id: 'econ_cutpurse', mana: 45, name: 'Cutpurse', desc: 'Snatches $1 from the nearest enemy and hides. Every win pays ${2|3|4}*. Every {3rd|2nd|2nd} hit steals $1 more and every kill ${1|1|2}, up to ${3|4|6}* a fight, lost if the thief falls.',
        up: ['T2: Cutpurse also heals 15%.', 'T3: Cutpurse hides them longer.'],
        gain: ['T2: Every win pays $3*. Every 2nd hit steals, up to $4*. Cutpurse also heals 15%.', 'T3: Every win pays $4*. Kills steal $2, up to $6*, and Cutpurse hides them longer.'] } },
    camp_paymaster: { name: 'Camp Paymaster', race: 'Humans', cls: 'support', rarity: 'uncommon', count: 1, hp: 30, atk: 4, armor: 5,
      range: 105, speed: 26, aspd: 1.6, cost: 1, armyCost: 2, sprite: 'hu_paymaster', ranged: true, kite: true, proj: 'arrow', foot: [2, 'boot'], econ: 'wages',
      ability: { id: 'econ_bonuspay', mana: 60, name: 'Bonus Pay', desc: 'Nearby allies attack 25% faster for 4s. If he is alive when you win, he pays ${3|4|6}*.',
        up: ['T2: Bonus Pay +35% for 5s.', 'T3: Bonus Pay also gives +10 armor.'], gain: ['T2: Pays $4*. Bonus Pay +35% for 5s.', 'T3: Pays $6*. Bonus Pay also gives +10 armor.'] } },
    orc_bounty_taker: { name: 'Orc Bounty Taker', race: 'Orcs', cls: 'brawler', rarity: 'rare', count: 1, hp: 88, atk: 9, armor: 10,
      range: 12, speed: 28, aspd: 1.2, cost: 1, armyCost: 3, sprite: 'orc_bounty', weapon: 'axe', foot: [3, 'boot'], econ: 'bounty', brave: true, passive: 'econ_bounty', // (brave: he never runs; user, 26 Dec: "Ensure bounty hunter orc doesn't run away, as he needs kills to make money")
      ability: { id: 'econ_mark', mana: 50, name: 'Mark the Bounty', desc: 'Marks the toughest enemy and hunts it with +30% damage; if it falls within 8s, +$1. Every win pays ${3|4|5}*. Each enemy he finishes adds $1 ($2 for a big one), up to ${3|4|6}* a fight, if he survives.',
        up: ['T2: +50% damage on the hunt.', 'T3: A thrown bola stuns the mark for 1.5s.'], gain: ['T2: Every win pays $4*, bounties up to $4*. +50% damage on the hunt.', 'T3: Every win pays $5*, bounties up to $6*. A thrown bola stuns the mark for 1.5s.'] } },
    goblin_moneylender: { name: 'Goblin Moneylender', race: 'Goblins', cls: 'support', rarity: 'rare', count: 1, hp: 44, atk: 6, armor: 5,
      range: 92, speed: 26, aspd: 1.5, cost: 1, armyCost: 3, sprite: 'goblin_lender', ranged: true, kite: true, proj: 'bolt', projColor: GOLD, foot: [2, 'boot'], econ: 'lend',
      ability: { id: 'econ_debt', mana: 50, name: 'Debt Collector', desc: 'Hurls a heavy purse at the toughest enemy in range: 2.2× damage and a 1s stun. If he is alive when you win, he pays ${2|3|4}, plus $1 for every ${10|8|6} you hold (up to $5).',
        up: ['T2: 1.5s stun.', 'T3: The purse bursts, hitting everything near the target.'], gain: ['T2: Pays $3, plus $1 for every $8 you hold. 1.5s stun.', 'T3: Pays $4, plus $1 for every $6 you hold. The purse bursts, hitting everything near the target.'] } },
    coin_baron: { name: 'Coin Baron', race: 'Humans', cls: 'summoner', rarity: 'epic', count: 1, hp: 120, atk: 10, armor: 10,
      range: 12, speed: 24, aspd: 1.3, cost: 2, armyCost: 4, sprite: 'hu_baron', weapon: 'sword', foot: [3, 'boot'], econ: 'dividend',
      ability: { id: 'econ_hire', mana: 60, name: 'Hire Sellswords', desc: 'Two sellswords join the fight. If he is alive when you win, he pays ${6|8|10}**.',
        up: ['T2: Better-armed sellswords.', 'T3: Three veteran sellswords.'], gain: ['T2: Pays $8**, and better-armed sellswords.', 'T3: Pays $10**, and three veteran sellswords.'] } },
    coinheart_golem: { name: 'Coinheart Golem', tierNames: ['Coinheart Golem', 'Gilded Coinheart', 'Hoardheart Titan'], race: 'Constructs', cls: 'tank', rarity: 'legendary', count: 1, hp: 300, atk: 16, armor: 30,
      range: 16, speed: 15, aspd: 1.8, cost: 2, armyCost: 5, sprite: 'econ_golem', weapon: 'fists', heavy: true, rad: 13, poise: 120, foot: [7, 'bare'], resist: { poison: 1 }, brave: true /* (user, 26 Dec: "Coinheart should also not run") */, econ: 'golem', passive: 'econ_golem',
      ability: { id: 'econ_coinburst', mana: 70, name: 'Coin Burst', desc: 'Blasts coins outward, hurting and throwing back nearby enemies. If it is standing when you win, it pays ${3|4|5}, plus $1 for every {2nd blow|2nd blow|blow} it took (up to ${8|12|18}**).',
        up: ['T2: The burst stuns for 0.8s.', 'T3: The burst slows for 3s and shakes $2 loose.'], gain: ['T2: Pays $4, coins up to $12**. The burst stuns for 0.8s.', 'T3: Pays $5, a coin for every blow, up to $18**. The burst slows for 3s and shakes $2 loose.'] } },
    // the Coin Baron's hired help (a summon: never in shops, packs or enemy armies)
    econ_sellsword: { name: 'Sellsword', race: 'Humans', cls: 'brawler', rarity: 'common', count: 1, hp: 26, atk: 5, armor: 10,
      range: 12, speed: 30, aspd: 1.1, cost: 1, sprite: 'hu_sellsword', weapon: 'sword', hidden: true, foot: [2, 'boot'],
      ability: { id: 'charge', mana: 40, name: 'Charge', desc: 'Lunge forward and skewer for double damage.' } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });
  // what they say they pay is what they pay in the world you are in ('$3*' in a text above: and $1 more in each later world, '$8**': $2 more). (user, 31 Dec: "Econ units for example have a lot of bloat text, so lets remove the part that talks about their increasing econ per stage")
  // {3|4|6} in a text: what it is at Tier 1, 2 and 3, and the text always names the one of the card at hand (ability.at(tier): js/balance.js G.abDesc); `up` then only says what else is new, `gain` (on a card that evolves it) also what it will pay. (user, 31 Dec: "Instead of the econ
  // units saying "pay out $3 (plus 1 per world)' lets just have them say the real number associated with their payout plus the world ... while also properly updating as the unit tiers up")
  const pays = (t, T = 1) => t.replace(/\{([^}]*)\}/g, (m, v) => v.split('|')[T - 1]).replace(/\$(\d+)(\*\*?)/g, (m, n, k) => '$' + (+n + world() * (k.length > 1 ? E.perWorldBig : E.perWorld)));
  for (const k in U) { const a = U[k].ability; if (!a || !U[k].econ) continue; const d = a.desc, gain = a.gain; a.at = (T) => pays(d, Math.max(1, Math.min(3, T || 1))); Object.defineProperty(a, 'desc', { get: () => pays(d), enumerable: true, configurable: true }); Object.defineProperty(a, 'gain', { get: () => gain.map((t) => pays(t)), enumerable: true, configurable: true }); }

  // ---------- passives: where the coins come from ----------
  const PS = G.PASSIVES, AB = G.ABILITIES;
  PS.econ_pick = {
    onHit(api, u, t) { if (u.team !== 0 || !t) return; const T = tierOf(u); u.econHits = (u.econHits || 0) + 1;
      if (u.econHits % E.pickEvery[T - 1] === 0) EC.pocket(api.B, u, 1, t.x, t.y, top(t)); },
    onKill(api, u, t) { if (u.team === 0 && t) EC.pocket(api.B, u, E.pickKill[tierOf(u) - 1], t.x, t.y, top(t) * 0.6); },
    onDeath(api, u) { EC.spill(api.B, u); },
  };
  const bigOne = (t) => !!(t.big || (t.card && t.card.boss) || (t.def && /legendary|mythic/.test(t.def.rarity)));
  PS.econ_bounty = {
    onKill(api, u, t) { if (u.team === 0 && t) EC.pocket(api.B, u, bigOne(t) ? 2 : 1, t.x, t.y, top(t) * 0.6); },
    onTick(api, u, dt) {
      // a kill is a coin: with somebody at hand who will go down to a blow or two, he sees to that one first (not while he is on the hunt)
      if (!u.econMark && !u.pend && !u.channel && !(u.stun > 0) && (u._bkT = (u._bkT || 0) - dt) <= 0) { u._bkT = 0.4; const hit = u.atk * 2.2; let b = null, bd = 34; for (const v of foes(api, u)) { if (api.flying(v) || v.hp > hit) continue; const d = api.dist(u, v) - u.rad - v.rad - u.range; if (d < bd) { bd = d; b = v; } } if (b && b !== u.tgt) { u.tgt = b; u.retarget = 1.2; } }
      const m = u.econMark; if (!m) return; m.t -= dt;
      if (m.v && !m.v.alive && m.t > 0 && !m.paid) { m.paid = true; EC.pocket(api.B, u, 1, m.v.x, m.v.y, top(m.v) * 0.6); }
      if (m.t <= 0 || m.paid) u.econMark = null; },
    onDeath(api, u) { u.econMark = null; EC.spill(api.B, u); },
  };
  PS.econ_golem = {
    onTick(api, u, dt) { if (u.econCd > 0) u.econCd -= dt; },
    onDamaged(api, u, src, dmg) { if (u.team !== 0 || !(dmg >= 1) || u.econCd > 0) return; u.econCd = 0.35; // (burn ticks and the like can't shake coins loose every frame)
      u.econTaken = (u.econTaken || 0) + 1;
      if (u.econTaken % E.golemEvery[tierOf(u) - 1] === 0) EC.pocket(api.B, u, 1, u.x + (api.R() - 0.5) * u.rad, u.y, top(u) * 0.8); },
    onDeath(api, u) { EC.spill(api.B, u); },
  };

  // ---------- abilities ----------
  const foes = (api, u) => api.enemies(u).filter((v) => v.alive && !(v.invis > 0) && !v.gone);
  const toughest = (list) => list.reduce((b, v) => (!b || v.maxhp > b.maxhp ? v : b), null);
  AB.econ_cutpurse = (api, u, t, T) => {
    const v = api.nearest(u, foes(api, u));
    if (v) EC.pocket(api.B, u, 1, v.x, v.y, top(v));
    u.invis = T >= 3 ? 4 : 3; u.tgt = null; u.retarget = 0; api.FX.smoke(u.x, u.y - 6); api.FX.smoke(u.x + 3, u.y - 4);
    if (T >= 2) api.mend(u, u, 0.15); if (G.Moves) G.Moves.act(u, 'gob_pinch', 0.6, { hit: 0.1 });
  };
  AB.econ_bonuspay = (api, u, t, T) => {
    const k = T >= 2 ? 1.35 : 1.25, d = T >= 2 ? 5 : 4; if (G.Moves) G.Moves.act(u, 'hu_payout', 0.85, { hit: 0.34 });
    for (const v of api.allies(u)) if (v.alive && api.dist(u, v) < 85) { api.buff(v, 'aspd', k, d); if (T >= 3) api.buff(v, 'armor', 10, d); if (api.FX.sparkle) api.FX.sparkle(v.x, v.y - top(v), '#ffd23a', 3); }
    if (api.FX.ring) api.FX.ring(u.x, u.y, 85, '#ffd23a');
    api.S.play('coin');
  };
  AB.econ_mark = (api, u, t, T) => {
    const es = foes(api, u), ground = es.filter((v) => !api.flying(v)), v = toughest(ground.length ? ground : es); if (!v) return;
    u.econMark = { v, t: 8, paid: false }; u.tgt = v; u.retarget = 4; if (G.Moves) G.Moves.act(u, 'bt_mark', 1.05, { hit: 0.16 });
    api.buff(u, 'atk', T >= 2 ? 1.5 : 1.3, 6);
    if (api.FX.ring) api.FX.ring(v.x, v.y, (v.rad || 8) + 5, '#ff4a3a');
    if (T >= 3) api.shoot(u, v, { kind: 'rock', dmg: u.atk * u.ap * 0.6, speed: 220, arc: 16, onHit: (a2, tt) => { if (tt && tt.alive) a2.stun(tt, 1.5); } }); // the bola
  };
  AB.econ_debt = (api, u, t, T) => {
    const v = toughest(foes(api, u).filter((x) => api.dist(u, x) < 170)) || t; if (!v || !v.alive) return; if (G.Moves) G.Moves.act(u, 'lend_debt', 0.85, { hit: 0.14 });
    api.shoot(u, v, { kind: 'bolt', color: GOLD, size: 4, dmg: u.atk * u.ap * 2.2, speed: 170, arc: 18, aoe: T >= 3 ? 22 : 0,
      onHit: (a2, tt) => { const h = tt || v; if (h && h.alive) a2.stun(h, T >= 2 ? 1.5 : 1); if (h && a2.FX.sparkle) a2.FX.sparkle(h.x, h.y - top(h), '#ffd23a', T >= 3 ? 10 : 5); } });
    api.S.play('coin');
  };
  AB.econ_hire = (api, u, t, T) => {
    const n = T >= 3 ? 3 : 2; if (G.Moves) G.Moves.act(u, 'hu_hire', 0.75, { hit: 0.16 });
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + api.R() * 0.6, d = 14 + api.R() * 8;
      const m = api.summon(u, 'econ_sellsword', T, u.x + Math.cos(a) * d + u.face * 8, u.y + Math.sin(a) * d * 0.7);
      if (m) { if (api.FX.sparkle) api.FX.sparkle(m.x, m.y - 10, '#ffd23a', 5); api.FX.smoke(m.x, m.y - 4); } }
    api.FX.text(u.x, u.y - top(u) - 8, 'Hired!', '#ffd23a', 1); api.S.play('coin');
  };
  AB.econ_coinburst = (api, u, t, T) => {
    if (G.Moves) G.Moves.act(u, 'cg_burst', 1.05, { hit: 0 });
    const r = T >= 3 ? 54 : T >= 2 ? 46 : 38;
    api.explode(u.x, u.y, r, u.atk * u.ap * 1.5, u, { knock: 70 });
    if (api.FX.sparkle) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; api.FX.sparkle(u.x + Math.cos(a) * r * 0.6, u.y + Math.sin(a) * r * 0.35, '#ffd23a', 2); }
    if (T >= 2) for (const v of foes(api, u)) if (api.dist(u, v) < r) { api.stun(v, 0.8); if (T >= 3) { api.buff(v, 'spd', 0.6, 3, null); api.buff(v, 'aspd', 0.8, 3, null); } }
    if (T >= 3) EC.pocket(api.B, u, 2, u.x, u.y, top(u));
    api.S.play('coin');
  };

  // ---------- sprites ----------
  // goblins and the orc on the shared goblin/orc rig (js/units/goblins.js)
  if (GOB) {
    const { SPECS, humanoidGen, gear, helm, WEAP, C, tones } = GOB;
    const ang = (a) => [Math.cos(a), Math.sin(a)];
    // a coin purse on a cord (the Moneylender swings it and throws from it)
    WEAP.purse = function (P, x, y, a, u, T) {
      const [dx, dy] = ang(a), L = 3.2 * u, px = x + dx * L, py = y + dy * L + 1.2 * u, col = T >= 3 ? '#6a2a7a' : T >= 2 ? '#2a5a3a' : C.leather;
      P.l(x, y, px, py - 1.4 * u, 0.9, C.rope);
      P.e(px, py, 2.1 * u + 1, 2.0 * u + 1, '#1c1418'); P.e(px, py, 2.1 * u, 2.0 * u, col); P.e(px - 0.6 * u, py - 0.6 * u, 0.9 * u, 0.7 * u, shade(col, 0.3));
      P.r(px - 1.4 * u, py - 1.9 * u, 2.8 * u, Math.max(1, 0.6 * u), T >= 2 ? GOLD : C.rope); // the drawstring
      P.px(px + 0.4 * u, py - 2.4 * u, GOLD_L); P.px(px - 0.5 * u, py - 2.3 * u, GOLD); // coins peeking out
      if (T >= 3) { P.px(px + 0.8 * u, py + 0.2 * u, GOLD); P.px(px - 0.9 * u, py + 0.6 * u, GOLD); }
    };
    const pouch = (G, col, coins) => { const { P, cx, hipY, tW, u } = G; P.e(cx + tW * 0.36, hipY + 0.2 * u, 1.3 * u + 0.6, 1.4 * u + 0.6, '#1c1418'); P.e(cx + tW * 0.36, hipY + 0.2 * u, 1.3 * u, 1.4 * u, col); P.px(cx + tW * 0.3, hipY - 0.2 * u, shade(col, 0.3)); if (coins) P.px(cx + tW * 0.4, hipY - 1.1 * u, GOLD); };
    const sack = (G, col, big, coins) => { const { P, cx, tTop, tW, u } = G, x = cx - tW * 0.75, y = tTop + 2.4 * u, rx = (big ? 2.8 : 2.2) * u, ry = (big ? 3.2 : 2.5) * u;
      P.e(x, y, rx + 1, ry + 1, '#1c1418'); P.e(x, y, rx, ry, col); P.e(x - rx * 0.35, y - ry * 0.35, rx * 0.4, ry * 0.3, shade(col, 0.25)); P.e(x + rx * 0.3, y + ry * 0.4, rx * 0.45, ry * 0.3, shade(col, -0.25));
      P.r(x - 0.6 * u, y - ry - 0.8 * u, 1.2 * u, 1.4 * u, shade(col, -0.2)); P.l(x, y - ry, cx - tW * 0.1, tTop + 0.8 * u, 0.9, C.rope); // knot and strap
      if (coins) for (let k = 0; k < coins; k++) P.px(x - rx * 0.5 + k * rx * 0.45, y - ry - 0.4 * u - (k % 2), k % 2 ? GOLD_L : GOLD); };
    const topHat = (G, col, band, gem) => { const { P, hx, hy, hr } = G, x = hx - hr * 0.05, by = hy - hr * 0.62, cw = hr * 0.74, ch = hr * 1.55;
      P.r(x - hr * 1.2, by - 1.4, hr * 2.4, 2.4, '#140c10'); P.r(x - hr * 1.12, by - 1, hr * 2.24, 1.3, shade(col, 0.1)); // brim
      P.r(x - cw - 0.8, by - ch - 0.8, cw * 2 + 1.6, ch + 0.8, '#140c10'); P.r(x - cw, by - ch, cw * 2, ch, col); // crown
      P.r(x - cw, by - ch, Math.max(1, cw * 0.5), ch, shade(col, 0.2)); P.r(x + cw * 0.5, by - ch, cw * 0.5, ch, shade(col, -0.25));
      if (band) P.r(x - cw, by - ch * 0.38, cw * 2, Math.max(1, ch * 0.2), band);
      if (gem) P.px(x + cw * 0.15, by - ch * 0.3, gem); };

    // ===== GOBLIN PICKPOCKETS: rags, a grey cowl and a coin pouch → masked thief in dark leather with a loot sack → stolen finery: a plum cloak, gold, a bulging sack, two knives =====
    SPECS.goblin_cutpurse = { cheek: (T) => (T >= 2 ? '#140e14' : null), H: 18, headK: 1.38, legK: 0.84, build: 0.84, species: 'gob', skin: '#74ae42', lean: 0.65, seed: 233,
      face: (T) => ({ eye: T >= 3 ? '#ffd040' : '#ffe24a', earring: T >= 3, droop: 0.1 }),
      legCol: (T) => (T >= 2 ? '#2e2630' : null), boot: (T) => (T >= 3 ? '#3a2430' : T >= 2 ? '#241c20' : null),
      back(G) { if (G.T >= 2) sack(G, G.T >= 3 ? '#a8885a' : '#8a7652', G.T >= 3, G.T >= 3 ? 3 : 1); if (G.T >= 3) gear.cape(G, '#4a1e52'); },
      torso(G) { const T = G.T;
        if (T === 1) { gear.rags(G, '#5e5040'); gear.belt(G, C.rope); pouch(G, C.leather, true); }
        else if (T === 2) { gear.loin(G, '#2e2428'); gear.vest(G, '#3a3034', true); gear.belt(G, C.leatherD, C.iron); pouch(G, C.leatherD, true); }
        else { gear.loin(G, '#2a1a2e'); gear.vest(G, '#5a2a62', false); gear.belt(G, '#2a1a1a', GOLD); pouch(G, '#7a2a3a', true); gear.necklace(G, GOLD); } },
      headGear(G) { if (G.T === 1) helm.hood(G, '#4a4448', null, true); else helm.hood(G, G.T >= 3 ? '#3a1a42' : '#2a2428', G.T >= 3 ? '#1a1018' : '#161014', false); },
      armGear(G, side, sx, sy, ex, ey, hx, hy) { if (G.T >= 2) gear.bracer(G, ex, ey, hx, hy, G.T >= 3 ? '#2a1a1a' : C.leatherD, false); },
      weapon: () => 'shank', weapon2: (T) => (T >= 3 ? 'shank' : null) };

    // ===== GOBLIN MONEYLENDER: patched waistcoat, cap and a coin purse → top hat, green waistcoat, ledger on his back → plum waistcoat, gold chain, banded hat with a gem, a sack of gold =====
    SPECS.goblin_lender = { H: 18, headK: 1.34, legK: 0.8, build: 1.0, species: 'gob', skin: '#7aa646', lean: -0.15, seed: 241, belly: true,
      face: (T) => ({ eye: '#ffe24a', earring: T >= 2, droop: 0.3 }),
      legCol: (T) => (T >= 3 ? '#2a2234' : '#4a3c2c'), boot: (T) => (T >= 2 ? '#2a1c14' : C.leatherD),
      wa: (atk, sw) => (atk === 1 ? -2.0 : atk === 2 ? -0.3 : -0.9 + sw * 0.15),
      back(G) { const { P, cx, tTop, tW, u, T } = G;
        if (T === 2) { const x = cx - tW * 0.72, y = tTop + 0.4 * u; P.r(x - 1.8 * u - 1, y - 1, 3.6 * u + 2, 4.2 * u + 2, '#140c10'); P.r(x - 1.8 * u, y, 3.6 * u, 4.2 * u, '#6a2a1a'); P.r(x - 1.8 * u, y, 1, 4.2 * u, '#e8dcc0'); P.r(x - 0.8 * u, y + 1.6 * u, 2 * u, 1, GOLD); } // the ledger, strapped high on his back
        if (T >= 3) sack(G, '#8a6a3a', true, 4); },
      torso(G) { const T = G.T, { P, cx, tTop, hipY, tW, u, lean } = G;
        gear.loin(G, T >= 3 ? '#2a2234' : '#4a3c2c');
        gear.vest(G, T >= 3 ? '#6a2a6a' : T >= 2 ? '#2e6a3e' : '#7a6448', false);
        for (let k = 0; k < 3; k++) P.px(cx + tW * 0.12 + lean * 0.6, tTop + (1.6 + k * 1.2) * u, T >= 2 ? GOLD : '#c8b090'); // buttons
        if (T === 1) { P.r(cx - tW * 0.3, tTop + 2.2 * u, 1.4 * u, 1.2 * u, '#9a8058'); } // a patch
        gear.belt(G, '#2a1c14', T >= 2 ? GOLD : C.iron);
        if (T >= 3) { gear.necklace(G, GOLD); P.l(cx + tW * 0.15 + lean * 0.6, tTop + 2.4 * u, cx + tW * 0.45, hipY - 1.4 * u, 0.9, GOLD); } // and a watch chain
        pouch(G, T >= 3 ? '#6a2a7a' : C.leather, true); },
      headGear(G) { const { P, hx, hy, hr, u, T } = G;
        if (T === 1) helm.cap(G, '#6a5434'); else topHat(G, T >= 3 ? '#2a1a3a' : '#2a2a30', T >= 3 ? GOLD : '#7a2a2a', T >= 3 ? '#4af08a' : null);
      },
      weapon: () => 'purse' };

    // ===== ORC BOUNTY TAKER: a hooded jerkin, a coiled rope and a hatchet → masked hood, studded leather, manacles, an axe → steel half-plate, a fur mantle, trophy skulls, axe and hatchet =====
    SPECS.orc_bounty = { H: 24, headK: 1.0, build: 1.2, species: 'orc', skin: '#628c3a', lean: 0.35, seed: 251, muscles: true, grow: 0.04,
      face: (T) => ({ scar: true, bigTusks: T >= 3, eye: T >= 3 ? '#ffb030' : '#ff3a24' }),
      legCol: (T) => (T >= 3 ? '#3a3a40' : '#4a3424'), boot: (T) => (T >= 3 ? C.ironD : C.leatherD),
      back(G) { if (G.T >= 3) gear.cape(G, '#3a2e24'); },
      torso(G) { const T = G.T, { P, cx, tTop, hipY, tW, u, lean } = G;
        gear.loin(G, T >= 3 ? '#3a2a20' : '#5a4430');
        if (T === 1) gear.vest(G, '#6a4e30', false); else if (T === 2) gear.vest(G, C.leather, true); else gear.plate(G, C.steel);
        // the rope coil worn across the chest
        if (T <= 2) { P.l(cx - tW * 0.48 + lean * 0.4, tTop + 0.9 * u, cx + tW * 0.46, hipY - 1.6 * u, 1.6 * u, C.rope); P.l(cx - tW * 0.48 + lean * 0.4, tTop + 0.9 * u, cx + tW * 0.46, hipY - 1.6 * u, 0.6, shade(C.rope, -0.35)); }
        gear.belt(G, C.leatherD, T >= 3 ? C.steelD : C.iron);
        if (T >= 2) { P.e(cx - tW * 0.3, hipY + 0.6 * u, 1.0 * u, 1.0 * u, C.ironD); P.e(cx - tW * 0.3, hipY + 0.6 * u, 0.5 * u, 0.5 * u, '#2a2430'); P.e(cx - tW * 0.05, hipY + 0.8 * u, 1.0 * u, 1.0 * u, C.ironD); P.e(cx - tW * 0.05, hipY + 0.8 * u, 0.5 * u, 0.5 * u, '#2a2430'); } // manacles
        if (T >= 3) { gear.skulls(G, 2); gear.fur(G, '#5a4a3a'); }
        pouch(G, C.leatherD, true); },
      headGear(G) { if (G.T === 1) helm.hood(G, '#4a3a2a', null, true); else if (G.T === 2) helm.hood(G, '#3a2a1e', '#2a1e16', false); else { helm.hood(G, '#2e2620', null, true); helm.horned(G, C.boneD); } },
      armGear(G, side, sx, sy, ex, ey, hx, hy) {
        if (G.T === 2) gear.bracer(G, ex, ey, hx, hy, C.leatherD, true);
        if (G.T >= 3) { gear.bracer(G, ex, ey, hx, hy, C.steelD); if (side === 'front') gear.pauldron(G, sx, sy, C.steel, { spikes: 2, r: 1.7 }); } },
      weapon: (T) => (T >= 2 ? 'axe' : 'hatchet'), weapon2: (T) => (T >= 3 ? 'hatchet' : null) };

    A.register('goblin_cutpurse', humanoidGen('goblin_cutpurse'), { throwPose: true });
    A.register('goblin_lender', humanoidGen('goblin_lender'), {});
    A.register('orc_bounty', humanoidGen('orc_bounty'), { throwPose: true });
  }

  // humans on the human rig (js/units/humans.js)
  if (H) {
    const { STEEL, STEEL_L, IRON, LEATHER, LEATHER_D } = H;
    const SPH = {
      // CAMP PAYMASTER: a padded coat, feathered cap, light crossbow and the iron strongbox on his back → company tabard, plumed cap → brigandine, steel kettle hat, heavy crossbow, a gold chain of office
      hu_paymaster: (T) => Object.assign({ h: 15, skin: '#e0a47a', hair: '#5a3a22', pants: '#3e3a34', seed: 31, back: 'pack', packCol: '#5a5e66', pouch: '#7a5a34' },
        T === 1 ? { top: '#6a6048', armor: 'padded', headgear: 'cap', capCol: '#2e4a7a', feather: '#e8e0c8', weapon: { kind: 'crossbow' }, sash: '#c8a040' }
        : T === 2 ? { top: '#4a5060', armor: 'padded', tabard: '#2a4a8a', tabardMark: 'coin', headgear: 'cap', capCol: '#1e3a6a', plume: '#e8c040', weapon: { kind: 'crossbow' }, bracer: LEATHER, sash: GOLD }
        : { top: '#3a3a48', armor: 'brigandine', armorCol: '#2a3a6a', headgear: 'kettle', helmCol: STEEL, plume: '#e8c040', weapon: { kind: 'heavycrossbow' }, collar: GOLD, cape: '#2a3a6a', capeTrim: GOLD, bracer: LEATHER_D, glove: '#5a4030' }),
      // COIN BARON: a burgundy doublet, plumed cap, ledger and a slim sword → a fur-trimmed cloak, gold sash, gilded hilt → ermine-trimmed cloak, chain of office, jewelled ledger
      hu_baron: (T) => Object.assign({ h: 16, build: 1.18, skin: '#e8b08a', hair: '#7a5a3a', beard: '#7a5a3a', pants: '#2a1a26', boots: '#2a1a14', seed: 37, pouch: '#8a2a3a', collar: GOLD },
        T === 1 ? { top: '#7a1e3a', headgear: 'cap', capCol: '#4a1a4a', plume: '#f0f0f0', weapon: { kind: 'sword' }, offhand: { kind: 'book', col: '#5a2a1a', glyph: GOLD } }
        : T === 2 ? { top: '#6a1a3a', headgear: 'cap', capCol: '#3a1446', plume: '#f0e0a0', weapon: { kind: 'sword', hilt: GOLD }, offhand: { kind: 'book', col: '#4a1a2a', glyph: GOLD }, cape: '#3a1446', capeTrim: '#c8b090', sash: GOLD, beardLen: 1.6 }
        : { top: '#5a1232', headgear: 'cap', capCol: '#2a0e36', plume: GOLD, feather: '#f0f0f0', weapon: { kind: 'sword', hilt: GOLD, col: STEEL_L }, offhand: { kind: 'book', col: '#2a0e36', glyph: '#7af0ff' }, cape: '#3a0e3a', capeTrim: '#f4f0e8', capeW: 1.3, sash: GOLD, beardLen: 2, glove: GOLD }),
      // SELLSWORD: hired by the Coin Baron; patched gambeson and a buckler → mail and a longsword → a mercenary captain's brigandine and bastard sword
      hu_sellsword: (T) => Object.assign({ h: 15, build: 1.05, skin: '#d89a70', hair: '#3a2a18', pants: '#4a3a30', seed: 43 },
        T === 1 ? { top: '#8a4a2a', armor: 'padded', headgear: 'kettle', offhand: { kind: 'round', col: '#a8382a' }, weapon: { kind: 'shortsword' } }
        : T === 2 ? { top: '#5a5a60', armor: 'chain', tabard: '#a8382a', headgear: 'nasal', offhand: { kind: 'round', col: '#c8a040', rim: STEEL }, weapon: { kind: 'longsword' }, glove: '#5a4030' }
        : { top: '#4a4048', armor: 'brigandine', armorCol: '#8a2a22', headgear: 'kettle', helmCol: STEEL, plume: '#e8c040', weapon: { kind: 'bastard' }, greaves: IRON, glove: STEEL, cape: '#6a2a1a' }),
    };
    for (const k in SPH) A.register(k, (pose, tier) => H.humanoid(H.look(k, tier, SPH[k](tier)), pose), { throwPose: true });
  }

  // the Coinheart Golem on the golem rig (js/units/giants.js): minted gold heaped around a ruby heart
  if (GI) {
    const metal = (T) => (T >= 3 ? '#ffd850' : T >= 2 ? '#f4c440' : '#dcae44');
    // one minted coin seen at an angle: dark rim, face, a struck ring, a glint (r in rig units: the rig is drawn at ~0.46 px a unit)
    const coin = (P, x, y, r, T, k) => { const base = metal(T);
      P.e(x + 0.6, y + 0.9, r + 1.2, r * 0.62 + 1.1, '#3a2408'); P.e(x, y, r, r * 0.62, shade(base, -0.18)); P.e(x - 0.5, y - 0.6, r * 0.86, r * 0.5, base);
      P.e(x - 0.3, y - 0.3, r * 0.45, r * 0.26, shade(base, -0.28)); P.e(x - 0.5, y - 0.6, r * 0.3, r * 0.14, base); // the struck ring
      P.e(x - r * 0.45, y - r * 0.32, r * 0.22, r * 0.12, '#fff6c0'); // glint
      if (T === 1 && k % 3 === 0) P.e(x + r * 0.35, y + r * 0.15, r * 0.28, r * 0.18, '#4a8a6a'); }; // verdigris on the old coins
    // a short stack of coins (a pauldron, a crest)
    const stack = (P, x, y, r, n, T) => { for (let i = n - 1; i >= 0; i--) { const yy = y - i * r * 0.42, base = metal(T); P.e(x + 0.5, yy + 0.8, r + 1, r * 0.5 + 1, '#3a2408'); P.e(x, yy, r, r * 0.5, shade(base, i % 2 ? -0.12 : -0.22)); P.r(x - r, yy - 0.6, r * 2, 1.2, shade(base, 0.12)); }
      P.e(x, y - (n - 1) * r * 0.42 - 0.5, r * 0.9, r * 0.42, metal(T)); P.e(x - r * 0.3, y - (n - 1) * r * 0.42 - 0.8, r * 0.3, r * 0.12, '#fff6c0'); };
    const GSPEC = { h: 46, headX: 1.5, headY: 2, kind: 'clay', cols: ['#86683a', '#987234', '#a87c2e'], core: '#ff2a4a', eye: '#4ad0ff', runes: false, build: 1.15, crack: false, seed: 41, noise: 0.05, grow: 0.08,
      torso(P, j) { const { cx, chestY, hipY, tier: T, q } = j;
        // the chest: minted coins heaped like scales, the ruby heart (drawn after) set in the middle
        const at = [[-11, -9], [-1, -11.6], [10, -9.6], [-12.4, 0.4], [-3, 0], [9.6, 1], [-7, 7.6], [3.6, 9]];
        at.forEach(([dx, dy], k) => coin(P, cx + dx, chestY + dy, 6.2, T, k));
        for (let k = 0; k < 3; k++) coin(P, cx - 8 + k * 8, hipY - 1, 5.4, T, k + 8);
        coin(P, j.kneeF[0] - 1, j.kneeF[1] + 4, 5, T, 11); coin(P, j.kneeN[0] + 1, j.kneeN[1] + 4, 5.6, T, 12); // knee coins
        if (T >= 2) { P.l(cx - 11.4, chestY + 13, cx + 12.4, chestY + 14, 3.4 * q, '#5a5e66'); P.l(cx - 11.4, chestY + 12.2, cx + 12.4, chestY + 13.2, 1.4 * q, '#e8eef4'); } // a silver hoop round the waist
        if (T >= 3) { const gems = ['#4af08a', '#4ad0ff', '#ff5ab0']; [[-12, -3], [12.6, -2], [1, 9.4]].forEach(([dx, dy], k) => { const x = cx + dx, y = chestY + dy; P.e(x, y, 4, 3.2, '#1c1418'); P.e(x, y, 3, 2.4, gems[k]); P.e(x - 1, y - 0.8, 1.1, 0.8, '#ffffff'); }); } },
      shF(P, j) { if (j.tier >= 2) stack(P, j.shF[0], j.shF[1] - 1.5, 7, j.tier, j.tier); },
      arm(P, j) { const T = j.tier;
        stack(P, j.shN[0] + 1, j.shN[1] - 1, 8, T >= 2 ? 3 : 2, T); // a pauldron of stacked coins
        for (let k = 0; k < 2; k++) { const f = 0.25 + k * 0.4, x = j.elN[0] + (j.hdN[0] - j.elN[0]) * f, y = j.elN[1] + (j.hdN[1] - j.elN[1]) * f; coin(P, x, y, 5.2, T, k + 2); } // forearm coins
        if (T >= 2) GI.band(P, j.elN[0], j.elN[1], j.hdN[0], j.hdN[1], 0.72, 6.2, '#4a4e56'), GI.band(P, j.elN[0], j.elN[1], j.hdN[0], j.hdN[1], 0.7, 5.6, '#a0a6b0'); },
      head(P, j, hx, hy) { const T = j.tier; coin(P, hx + 1, hy - 8, 6, T, 1); if (T >= 3) { P.e(hx + 1, hy - 8, 2.4, 1.6, '#1c1418'); P.e(hx + 1, hy - 8, 1.7, 1.1, '#ff2a4a'); } } }; // a coin set in the brow (a ruby in it at T3)
    A.register('econ_golem', (pose, tier) => GI.golem(GSPEC, pose, tier));
  }
})();
