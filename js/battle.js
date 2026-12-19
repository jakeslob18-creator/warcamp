// ===== WARCAMP — combat simulation =====
// cfg: { biome, seed, allies:[{card,x,y}], enemies:[{card,x,y}], atkMul, tutorial }
G.Battle = function (cfg) {
  const A = G.Art, R = A.rng(cfg.seed || 1), S = G.Sfx || { play() {} };
  const T = G.Terrain(cfg.biome || 0, cfg.seed || 1, { fortress: !!cfg.fortress });
  // player relics that act in combat (team 0 only)
  const REL = new Set(cfg.relics || (G.Run && G.Run.s && G.Run.s.relics) || []);
  const B = { T, units: [], proj: [], parts: [], decals: [], items: [], texts: [], bolts: [], rings: [],
    time: 0, over: false, winner: -1, endT: 0, shake: 0, started: false, traits: [[], []] };
  const FX = G.FX(B, R); B.FX = FX;
  T.onSpawn = (k, x, y) => (k === 'smoke' ? FX.smoke(x, y) : FX.splinters(x, y));
  const X0 = Math.max(6, (T.campX || 0) + 4), X1 = T.wallX ? T.wallX - 6 : 634, Y0 = 26, Y1 = 266;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clampU = (u) => { u.x = Math.max(X0, Math.min(X1, u.x)); u.y = Math.max(Y0 + (u.big ? 62 : u.spr.h > 40 ? 30 : 0), Math.min(Y1, u.y)); };
  // foot length (px) + print shape per sprite
  const FOOT = { goblin: [2, 'bare'], goblin_sling: [2, 'bare'], goblin_sneak: [2, 'bare'], farmer: [2, 'boot'], hobbit: [2, 'bare'], archer: [2, 'boot'],
    orc: [3, 'boot'], kobold: [2, 'claw'], elf: [2, 'boot'], elf_ranger: [2, 'boot'], footman: [2, 'boot'], berserker: [3, 'boot'], pyro: [2, 'boot'],
    shadowblade: [2, 'boot'], warchief: [3, 'boot'], troll: [5, 'bare'], archmage: [2, 'boot'], cyclops: [8, 'bare'], wolf: [2, 'paw'],
    drake: [4, 'claw'], dragon: [9, 'claw'], wyrm: [9, 'claw'] };

  // ---------- units ----------
  function makeUnit(card, team, x, y) {
    const def = G.UNITS[card.id], tier = card.tier || 1, st = G.tierStats(def, tier), spr = A.sprite(def.sprite, tier);
    const big = def.sprite === 'dragon' || def.sprite === 'wyrm';
    const K = G.SCALE, rad = (big ? 26 * (def.sprite === 'wyrm' ? 1.2 : 1) : def.sprite === 'cyclops' ? 13 : def.sprite === 'troll' ? 9 : def.sprite === 'drake' ? 12 : def.sprite === 'wolf' ? 6 : Math.max(3, spr.h / K * 0.28)) * K;
    const tut = cfg.tutorial && team === 1;
    return {
      def, card, team, x, y, z: 0, vx: 0, vy: 0, vz: 0, mvx: 0, mvy: 0,
      tier: def.rarity === 'mythic' ? 3 : tier, // mythics fight with their strongest ability
      hp: tut ? 3 : st.hp * (card.boss ? 1.25 : 1), maxhp: tut ? 3 : st.hp * (card.boss ? 1.25 : 1),
      atk: tut ? 0.5 : st.atk * (team === 0 ? cfg.atkMul || 1 : 1) * (card.boss ? 1.15 : 1), armor: Math.min(90, st.armor + (team === 0 && REL.has('ironskin') ? 6 : 0)),
      range: def.range * K, speed: def.speed * K * (0.9 + R() * 0.2), aspd: def.aspd, atkT: 0.3 + R() * def.aspd,
      mana: 0, manaMax: def.ability ? def.ability.mana : 0, face: team ? -1 : 1, spr, rad, big,
      hover: def.sprite === 'archmage', alt: def.sprite === 'archmage' ? 24 : 0, poiseD: 0, grounded: 0, stun: 0,
      unarmed: false, invis: def.rogue ? 7 : 0, wounds: [], burn: 0, buffs: [], anim: R() * 4, swing: 0, flash: 0,
      alive: true, tgt: null, retarget: 0, shotMul: 1, leapMul: 0, channel: null, pend: null, moving: false, heavy: !!def.heavy || big,
      stride: R() * 4, footSide: 1, after: 0, pounceChain: 0,
      // trait-driven stats (filled by applyTraits)
      aspdMul: 1, ap: 1, critC: 0, backMul: 3, backBonus: 0, dodge: 0, fireRes: 0, burnHit: 0, ls: 0, bloodrage: 0, regen: 0, stunImm: false, rangerK: 0, gobFrenzy: false,
    };
  }
  function spawnCard(c, team) {
    const def = G.UNITS[c.card.id], n = c.card.n || G.tierStats(def, c.card.tier || 1).count;
    const cols = Math.ceil(Math.sqrt(n)), sp = (def.count >= 3 ? 9 : 13) * G.SCALE;
    for (let i = 0; i < n; i++) {
      const r = (i / cols) | 0, k = i % cols;
      const u = makeUnit(c.card, team, c.x + (r - (Math.ceil(n / cols) - 1) / 2) * sp * (team ? 1 : -1) + (R() - 0.5) * 3, c.y + (k - (cols - 1) / 2) * sp + (R() - 0.5) * 3);
      clampU(u); B.units.push(u);
    }
  }
  cfg.allies.forEach((c) => spawnCard(c, 0));
  cfg.enemies.forEach((c) => spawnCard(c, 1));

  // ---------- traits (both teams) ----------
  function applyTraits(team, list) {
    const v = {}, lv = {};
    for (const t of list) if (t.level) { v[t.id] = t.val; lv[t.id] = t.level; }
    for (const u of B.units) {
      if (u.team !== team) continue;
      const r = u.def.race, c = u.def.cls;
      if (r === 'Goblins' && v.Goblins) { u.aspdMul *= 1 + v.Goblins; u.gobFrenzy = lv.Goblins >= 2; }
      if (r === 'Orcs' && v.Orcs) u.bloodrage = v.Orcs;
      if (r === 'Humans' && v.Humans) { u.armor = Math.min(90, u.armor + v.Humans); if (lv.Humans >= 3) u.regen = 0.01; }
      if (r === 'Elves' && v.Elves) u.dodge = v.Elves;
      if (r === 'Dragonkind' && v.Dragonkind) { u.fireRes = v.Dragonkind; u.burnHit = lv.Dragonkind >= 2 ? 3 : 1.5; }
      if (r === 'Giants' && v.Giants) { u.maxhp *= 1 + v.Giants; u.hp = u.maxhp; u.stunImm = lv.Giants >= 2; }
      if (r === 'Beasts' && v.Beasts) u.ls = v.Beasts;
      if (c === 'tank' && v.tank) u.armor = Math.min(90, u.armor + v.tank);
      if (c === 'brawler' && v.brawler) { u.maxhp *= 1 + v.brawler; u.hp = u.maxhp; }
      if (c === 'ranger' && v.ranger) u.rangerK = v.ranger;
      if (c === 'marksman' && v.marksman) u.aspdMul *= 1 + v.marksman;
      if (c === 'assassin' && v.assassin) { u.critC = v.assassin; if (lv.assassin >= 2) u.backMul = 4; }
      if (c === 'mage' && v.mage) { u.ap = 1 + v.mage; u.mana = u.manaMax * (lv.mage >= 2 ? 0.5 : 0.3); }
    }
  }
  if (G.activeTraits) {
    B.traits = [G.activeTraits(cfg.allies.map((c) => c.card)), cfg.tutorial ? [] : G.activeTraits(cfg.enemies.map((c) => c.card))];
    applyTraits(0, B.traits[0]); applyTraits(1, B.traits[1]);
  }

  const enemiesOf = (u) => B.units.filter((v) => v.alive && v.team !== u.team);
  const alliesOf = (u) => B.units.filter((v) => v.alive && v.team === u.team);
  const flying = (u) => u.alt > 6 || u.z > 10;
  const buff = (u, k) => u.buffs.reduce((m, b) => (b.k === k ? (k === 'armor' ? m + b.v : m * b.v) : m), k === 'armor' ? 0 : 1);
  const buffSum = (u, k) => u.buffs.reduce((m, b) => (b.k === k ? m + b.v : m), 0);
  const stunU = (v, s) => { if (!v.stunImm) v.stun = Math.max(v.stun, s); };
  const label = (u, s) => FX.text(u.x, u.y - u.alt - u.z - u.spr.h - 10, s, '#9ad0ff', 0.9);
  // enemies near the segment a→b (extended by ext px)
  function onLine(u, ax, ay, bx, by, ext, w) {
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    return enemiesOf(u).filter((v) => { if (flying(v)) return false; const px = v.x - ax, py = v.y - ay, s = px * ux + py * uy; if (s < 0 || s > L + ext) return false; return Math.abs(px * uy - py * ux) < w + v.rad; });
  }

  // ---------- damage ----------
  function healQ(u, amt) { if (u.alive && amt > 0) u.hp = Math.min(u.maxhp, u.hp + amt); }
  function damage(src, t, amt, o = {}) {
    if (!t.alive) return 0;
    if (t.dodge && src && !o.fire && !o.explode && R() < t.dodge) { FX.text(t.x, t.y - t.alt - t.z - t.spr.h - 4, 'dodge', '#bff4e8', 0.9); return 0; }
    const arm = Math.min(90, t.armor + buff(t, 'armor')) * (o.pierce ? 0.5 : 1);
    let eff = amt * (src ? buff(src, 'atk') : 1) * (1 - arm / 100);
    if (src && src.bloodrage && src.hp < src.maxhp * 0.5) eff *= 1 + src.bloodrage;
    if (src && src.team === 0 && REL.has('warhorn') && B.time < 8) eff *= 1.25;
    if (o.crit) eff *= o.crit;
    if (o.fire && t.fireRes) eff *= 1 - t.fireRes;
    t.hp -= eff; t.flash = 0.12;
    if (t.manaMax && !t.channel) t.mana = Math.min(t.manaMax, t.mana + (eff / t.maxhp) * 40);
    const z = t.alt + t.z + t.spr.h * 0.5, frac = eff / t.maxhp;
    if (eff >= 0.3) FX.text(t.x, t.y - z - 6, Math.max(1, Math.round(eff)).toString(), o.crit ? '#ffd23a' : o.fire ? '#ff8a2a' : '#fff', o.crit ? 1.6 : 1);
    if (!o.fire || R() < 0.2) FX.blood(t.x, t.y, z, Math.min(14, 2 + frac * 30), src ? Math.sign(t.x - src.x) || 1 : 0, t);
    if (frac > 0.07 && t.wounds.length < 7) t.wounds.push({ fx: 0.25 + R() * 0.5, fy: 0.2 + R() * 0.6, big: frac > 0.25 });
    if (o.knock && t.rad < 10 && !flying(t) && !t.stunImm) { const dx = Math.sign(t.x - (src ? src.x : t.x - 1)) || 1; t.vx += dx * o.knock; t.vz = Math.max(t.vz, o.knock * 0.8); t.z = Math.max(t.z, 0.5); }
    if (o.poise && t.def.poise && t.alt > 6) { t.poiseD += o.poise; if (t.poiseD >= t.def.poise) knockDown(t); }
    if (src && src.alive) {
      const ls = src.ls + buffSum(src, 'ls'); if (ls) healQ(src, eff * ls);
      if (src.burnHit && !o.fire && t.alive) t.burn = Math.max(t.burn, src.burnHit);
    }
    if (t.bloodrage && !t.raged && t.hp > 0 && t.hp < t.maxhp * 0.5) { t.raged = true; FX.text(t.x, t.y - t.spr.h - 14, 'BLOODRAGE', '#ff4a3a', 1.1); }
    if (t.hp <= 0) kill(t, src, eff, o);
    else S.play(o.fire ? 'sizzle' : t.armor > 30 ? 'clank' : 'hit');
    return eff;
  }
  function kill(t, src, eff, o) {
    t.alive = false; t.hp = 0;
    const overkill = eff / t.maxhp;
    if (overkill >= 0.9 || o.explode) { FX.gibs(t, 1 + Math.min(2.5, overkill)); S.play('splat'); B.shake = Math.max(B.shake, t.big ? 8 : 2); }
    else { FX.corpse(t); FX.blood(t.x, t.y, 4, 10, 0, t); S.play('die'); }
    if (t.big) { B.shake = 10; FX.dust(t.x, t.y, 30); T.trample(t.x, t.y, 22, 1); }
    if (src && src.alive && src.manaMax) src.mana = Math.min(src.manaMax, src.mana + 8);
    for (const v of B.units) if (v.alive && v.gobFrenzy && v.team === t.team && dist(v, t) < 70) { v.buffs.push({ k: 'aspd', v: 1.5, t: 3 }); if (R() < 0.3) FX.text(v.x, v.y - v.spr.h - 6, 'grr!', '#a0e060', 0.8); }
  }
  function heal(u, amt) { if (!u.alive) return; u.hp = Math.min(u.maxhp, u.hp + amt); if (u.hp > u.maxhp * 0.5) u.wounds.length = Math.min(u.wounds.length, 2); FX.sparkle(u.x, u.y - u.spr.h * 0.6, '#7dff8a', 6); }
  function knockDown(t) {
    t.poiseD = 0; t.grounded = 5; t.z = t.alt; t.alt = 0; t.vz = -20; t.channel = null; t.stun = 0.6;
    FX.text(t.x, t.y - t.z - t.spr.h - 6, 'GROUNDED!', '#ffd23a', 1.4); S.play('thud');
  }

  // ---------- projectiles ----------
  function shoot(u, t, o) {
    const sx = u.x + u.face * 4, sy = u.y, sz = u.alt + u.z + u.spr.h * 0.6;
    const d = Math.hypot(t.x - sx, t.y - sy), sp = o.speed || 220, fl = Math.max(0.12, d / sp);
    const tx = o.aim ? o.aim.x : t.x + t.mvx * fl, ty = o.aim ? o.aim.y : t.y + t.mvy * fl;
    const tz = o.aim ? 0 : t.alt + t.z + t.spr.h * 0.5;
    if (u.rangerK && o.dmg && !o.aoe) o.dmg *= 1 + u.rangerK * Math.min(1, d / Math.max(1, u.range));
    B.proj.push(Object.assign({ x: sx, y: sy, z: sz, sx, sy, sz, tx, ty, tz, t: 0, T: fl, arc: o.arc != null ? o.arc : d * 0.12, src: u, tgt: t, spin: 0 }, o));
    S.play(o.kind === 'arrow' ? 'bow' : o.kind === 'arcane' || o.kind === 'firebolt' || o.kind === 'fireball' ? 'zap' : 'throw');
  }
  function resolve(p) {
    if (p.aoe) {
      explode(p.tx, p.ty, p.aoe, p.dmg, p.src, p);
      if (p.split) for (const s of [-1, 1]) { const a = Math.atan2(p.ty - p.sy, p.tx - p.sx) + s * 1.3; explode(p.tx + Math.cos(a) * p.aoe * 0.9, p.ty + Math.sin(a) * p.aoe * 0.6, p.aoe * 0.7, p.dmg * 0.6, p.src, p); }
      return;
    }
    const t = p.tgt, hitPos = t && t.alive && Math.hypot(t.x - p.tx, t.y - p.ty) < t.rad + 7;
    const hit = hitPos && (p.chance == null || R() < p.chance);
    if (hit && p.kind === 'arrow') S.play('arrowHit');
    if (hit) { damage(p.src, t, p.dmg, { poise: p.poise, knock: p.knock, crit: p.crit }); if (p.kind === 'firebolt') t.burn = Math.max(t.burn, 1.5); if (p.stun) { stunU(t, p.stun); FX.text(t.x, t.y - t.spr.h - 14, 'STUNNED', '#ffd23a', 0.9); } }
    else if (p.kind === 'arrow' && !p.pierceLine) B.decals.push({ k: 'arrow', x: p.tx + (R() - 0.5) * 6, y: p.ty + (R() - 0.5) * 4, a: Math.atan2(p.ty - p.sy, p.tx - p.sx) });
    else if (p.kind === 'boulder') { T.crater(p.tx, p.ty, 6); FX.dust(p.tx, p.ty, 8); S.play('thud'); }
    if (p.pierceLine && p.src) { // the shot keeps going through the line
      for (const v of onLine(p.src, p.sx, p.sy, p.tx, p.ty, 90, 5)) if (v !== t) damage(p.src, v, p.dmg * 0.8, { crit: 1 });
      const a = Math.atan2(p.ty - p.sy, p.tx - p.sx); B.decals.push({ k: 'arrow', x: p.tx + Math.cos(a) * 90, y: p.ty + Math.sin(a) * 90, a });
    }
    if (hit && p.kind === 'boulder') FX.dust(p.tx, p.ty, 6);
    if (p.weapon) { // thrown weapon falls to the ground; owner must go pick it up
      const gx = hit ? t.x + (R() - 0.5) * 16 : p.tx + (R() - 0.5) * 20, gy = hit ? t.y + (R() - 0.5) * 10 : p.ty + (R() - 0.5) * 10;
      const it = { x: Math.max(X0, Math.min(X1, gx)), y: Math.max(Y0, Math.min(Y1, gy)), owner: p.src, kind: p.weapon };
      B.items.push(it); p.src.item = it;
      FX.text(p.tx, p.ty - p.tz - 8, hit ? 'HIT!' : 'miss', hit ? '#fff' : '#9aa', 0.9);
    }
  }
  function explode(x, y, r, dmg, src, o = {}) {
    FX.explosion(x, y, r); B.shake = Math.max(B.shake, r / 4); S.play('boom');
    if (o.ignite) { T.ignite(x, y, r * 0.9, o.ignite); T.scorch(x, y, r * 0.45); }
    if (o.crater) T.crater(x, y, r * 0.55);
    for (const v of B.units) if (v.alive && (src ? v.team !== src.team : v.team === 1) && Math.hypot(v.x - x, v.y - y) < r + v.rad) {
      damage(src, v, dmg, { explode: true, fire: !!o.ignite, knock: o.knock || 60 }); if (o.ignite && v.alive) v.burn = 3;
    }
  }

  // ---------- abilities (stronger at Tier 2 / 3) ----------
  function doStomp(u, power, radius) {
    B.shake = 9 * power; T.crater(u.x, u.y, 14 * power); T.trample(u.x, u.y, radius * 0.75, 0.8); T.knockTreesNear(u.x, u.y, radius * 0.9);
    FX.dust(u.x, u.y, 26 * power); FX.ring(u.x, u.y, radius, '#d8b070'); S.play('boom');
    for (const v of enemiesOf(u)) { const d = dist(u, v); if (d < radius && !flying(v)) {
      damage(u, v, u.atk * u.ap * (u.tier >= 2 ? 1.6 : 1.3) * power, { knock: 0 });
      if (v.alive && v.rad < 14 && !v.stunImm) { const a = Math.atan2(v.y - u.y, v.x - u.x); v.vx = Math.cos(a) * 90 * power; v.vy = Math.sin(a) * 60 * power; v.vz = 150 * power; v.z = 1; stunU(v, 0.8); } } }
  }
  function leap(u, v, mul) { u.vx = (v.x - u.x) * 2.2; u.vy = (v.y - u.y) * 2.2; u.z = 1; u.vz = 120; u.tgt = v; u.leapMul = mul; }
  function cast(u) {
    const ab = u.def.ability, t = u.tgt, T2 = u.tier >= 2, T3 = u.tier >= 3, AP = u.atk * u.ap; u.mana = 0;
    label(u, ab.name + (u.tier > 1 ? (T3 ? ' III' : ' II') : ''));
    switch (ab.id) {
      case 'frenzy': { const d = T2 ? 4 : 3; u.buffs.push({ k: 'aspd', v: 2, t: d }); if (T2) u.buffs.push({ k: 'spd', v: 1.3, t: d }); if (T3) u.buffs.push({ k: 'ls', v: 0.5, t: d }); FX.ring(u.x, u.y, 12, '#ff4a3a'); break; }
      case 'bigrock': u.shotMul = (T3 ? 4 : T2 ? 3.5 : 3) * u.ap; u.shotStun = T3 ? 1.2 : 0; u.shotKnock = T2 ? 60 : 0; break;
      case 'aimed': u.shotMul = (T3 ? 4 : T2 ? 3.5 : 3) * u.ap; u.shotPierce = T3; break;
      case 'charge': {
        const dx = t.x - u.x, dy = t.y - u.y, d = Math.hypot(dx, dy) || 1; u.vx = (dx / d) * 160; u.vy = (dy / d) * 160; u.z = 0.5; u.vz = 40; u.leapMul = (T2 ? 2.5 : 2) * u.ap;
        if (T3) { for (const v of onLine(u, u.x, u.y, t.x, t.y, 40, 6)) if (v !== t) damage(u, v, AP * 1.5, { knock: 40 }); FX.dust(u.x, u.y, 6); }
        break;
      }
      case 'snack': heal(u, u.maxhp * (T2 ? 0.6 : 0.5)); if (T2) u.burn = 0; FX.text(u.x, u.y - 22, 'nom', '#e8c860', 0.8);
        if (T3) for (const v of alliesOf(u)) if (v !== u && dist(u, v) < 45) heal(v, v.maxhp * 0.3); break;
      case 'warcry': for (const v of alliesOf(u)) if (dist(u, v) < 70) { v.buffs.push({ k: 'atk', v: 1.5, t: 4 }); if (T2) v.buffs.push({ k: 'armor', v: 15, t: 4 }); if (T3) heal(v, v.maxhp * 0.15); }
        FX.ring(u.x, u.y, 70, '#ff6a3a'); S.play('roar'); break;
      case 'shieldwall': u.buffs.push({ k: 'armor', v: T2 ? 45 : 35, t: T2 ? 5 : 4 }); FX.ring(u.x, u.y, 10, '#6ab0ff'); S.play('clank');
        if (T3) { for (const v of alliesOf(u)) if (v !== u && dist(u, v) < 45) v.buffs.push({ k: 'armor', v: 25, t: 4 }); FX.ring(u.x, u.y, 45, '#6ab0ff'); } break;
      case 'firepot': shoot(u, t, { kind: 'pot', dmg: AP * (T2 ? 3 : 1.5), aoe: T3 ? 30 : T2 ? 20 : 16, ignite: 1, arc: 30, speed: 140, aim: { x: t.x, y: t.y } }); break;
      case 'volley': { const es = enemiesOf(u).filter((v) => dist(v, t) < 70 && !(v.invis > 0)), n = T3 ? 9 : T2 ? 6 : 4;
        for (let i = 0; i < n; i++) { const v = es[(R() * es.length) | 0] || t; shoot(u, v, { kind: 'arrow', dmg: AP, speed: 240 + (i % 4) * 20 }); } break; }
      case 'vanish': u.invis = T2 ? 4 : 3; u.tgt = null; u.retarget = 0; FX.smoke(u.x, u.y - 6); FX.smoke(u.x + 3, u.y - 4);
        if (T2) heal(u, u.maxhp * 0.2); if (T3) u.backBonus = 1; break;
      case 'whirlwind': u.channel = { id: 'spin', t: T2 ? 1.6 : 1.2, tick: 0 }; break;
      case 'pounce': { const es = enemiesOf(u).filter((v) => dist(u, v) < 140 && !flying(v) && !(v.invis > 0)).sort((a, b) => a.hp - b.hp); const v = es[0] || t;
        if (!flying(v)) { leap(u, v, (T2 ? 2.5 : 2) * u.ap); u.pounceChain = T3 ? 1 : 0; } break; }
      case 'fireball': shoot(u, t, { kind: 'fireball', dmg: AP * (T2 ? 3.5 : 3), aoe: T2 ? 34 : 26, ignite: 1, split: T3, speed: 170, aim: { x: t.x, y: t.y }, arc: 10 }); break;
      case 'regen': heal(u, u.maxhp * (T2 ? 0.45 : 0.35)); u.wounds.length = 0; if (T3) u.buffs.push({ k: 'hot', v: 0.05, t: 5 }); break;
      case 'firebreath': u.channel = { id: 'breath', t: T3 ? 4 : 3.2, tick: 0 }; u.grounded = 0; S.play('roar'); S.play('whoosh'); break;
      case 'chain': {
        let cur = t, hit = new Set(), pts = [[u.x, u.y - u.alt - u.spr.h * 0.7]], dmg = AP * 2.2; const n = T3 ? 9 : T2 ? 7 : 5;
        for (let k = 0; k < n && cur; k++) {
          hit.add(cur); pts.push([cur.x, cur.y - cur.alt - cur.z - cur.spr.h * 0.5]); damage(u, cur, dmg, {}); if (T3 && cur.alive) stunU(cur, 0.8); if (R() < 0.3) T.ignite(cur.x, cur.y, 5, 0.6);
          dmg *= 0.85; cur = enemiesOf(u).filter((v) => !hit.has(v) && dist(v, cur) < 75).sort((a, b) => dist(a, cur) - dist(b, cur))[0];
        }
        B.bolts.push({ pts, t: 0.3 }); S.play('zap'); break;
      }
      case 'stomp': doStomp(u, 1, T2 ? 60 : 46); if (T3) u.after = 0.8; break;
    }
  }
  function channelTick(u, dt) {
    const c = u.channel; c.t -= dt; c.tick -= dt;
    const T2 = u.tier >= 2, T3 = u.tier >= 3;
    if (c.id === 'spin') {
      u.face = Math.sin(B.time * 30) > 0 ? 1 : -1; u.swing = 0.1;
      if (c.tick <= 0) {
        c.tick = 0.3;
        for (const v of enemiesOf(u)) {
          if (flying(v)) continue; const d = dist(u, v);
          if (d < 24 + v.rad) damage(u, v, u.atk * u.ap * (T2 ? 0.75 : 0.6), { knock: T3 ? 0 : 30 });
          else if (T3 && d < 70 && !v.stunImm && v.alive) { const a = Math.atan2(u.y - v.y, u.x - v.x); v.vx += Math.cos(a) * 70; v.vy += Math.sin(a) * 45; }
        }
        S.play('swish'); if (T3) FX.ring(u.x, u.y, 60, '#c0a0ff');
      }
    } else if (c.id === 'breath') {
      const t = u.tgt && u.tgt.alive ? u.tgt : enemiesOf(u)[0]; if (!t) { u.channel = null; return; }
      u.face = Math.sign(t.x - u.x) || u.face; u.swing = 0.2;
      if (c.t < (T3 ? 3.4 : 2.6)) { // breathing
        const k = u.big ? 1 : 0.55, mx = u.x + u.face * 60 * k, my = u.y - u.alt - 30 * k, half = T3 ? 0.6 : 0.45;
        const ang = Math.atan2(t.y - u.y, t.x - mx) + Math.sin(B.time * 3) * 0.35, len = (T3 ? 175 : 150) * k;
        for (let i = 0; i < (T3 ? 4 : 3); i++) FX.flame(mx, my + u.alt, u.alt + 30 * k, ang + (R() - 0.5) * half * 0.9, len);
        if (c.tick <= 0) {
          c.tick = 0.15;
          for (let s = 0.3; s <= 1; s += 0.23) { const fx = mx + Math.cos(ang) * len * s, fy = u.y + Math.sin(ang) * len * s; T.ignite(fx, fy, (10 * k + s * 8) * (T3 ? 1.3 : 1), T3 ? 1 : 0.8); if (T3 && R() < 0.3) T.scorch(fx, fy, 6); }
          for (const v of enemiesOf(u)) { const a = Math.atan2(v.y - u.y, v.x - mx), d = Math.hypot(v.x - mx, v.y - u.y);
            if (d < len && Math.abs(((a - ang + 9.42) % 6.283) - 3.14) < half) { damage(u, v, u.atk * u.ap * 0.22 * (T2 ? 1.35 : 1), { fire: true, pierce: true }); if (v.alive) v.burn = 3.5 * (1 - (v.fireRes || 0) * 0.5); } }
        }
      }
    }
    if (c.t <= 0) u.channel = null;
  }

  // ---------- AI ----------
  function pickTarget(u) {
    const es = enemiesOf(u).filter((v) => v.invis <= 0);
    if (!es.length) return null;
    if (u.def.rogue && u.invis > 0) { // assassinate the backline
      return es.sort((a, b) => ((b.def.ranged ? 200 : 0) + (u.team ? -b.x : b.x)) - ((a.def.ranged ? 200 : 0) + (u.team ? -a.x : a.x)))[0];
    }
    const melee = !u.def.ranged && u.alt < 6;
    let best = null, bd = 1e9;
    for (const v of es) { let d = dist(u, v); if (melee && flying(v)) d = d * 1.8 + 60; if (d < bd) { bd = d; best = v; } }
    return best;
  }
  function moveTo(u, px, py, mul, dt) {
    const dx = px - u.x, dy = py - u.y, d = Math.hypot(dx, dy);
    if (d < 1) return;
    const s = u.speed * mul * buff(u, 'spd') * (T.isWater(u.x, u.y) && u.alt < 4 ? 0.6 : 1) * dt;
    u.x += (dx / d) * Math.min(s, d); u.y += (dy / d) * Math.min(s, d); u.moving = true;
    if (Math.abs(dx) > 2) u.face = Math.sign(dx);
  }

  function step(u, dt) {
    const ox = u.x, oy = u.y;
    u.moving = false; u.flash = Math.max(0, u.flash - dt); u.swing = Math.max(0, u.swing - dt);
    u.buffs = u.buffs.filter((b) => (b.t -= dt) > 0);
    for (const b of u.buffs) if (b.k === 'hot') { healQ(u, b.v * u.maxhp * dt); if (R() < dt * 4) FX.sparkle(u.x, u.y - u.spr.h * 0.6, '#7dff8a', 1); }
    if (u.regen) healQ(u, u.regen * u.maxhp * dt);
    if (u.team === 0 && REL.has('fieldmedic') && u.hp < u.maxhp) u.hp = Math.min(u.maxhp, u.hp + u.maxhp * 0.015 * dt);
    if (u.invis > 0) u.invis -= dt;
    if (u.after > 0) { u.after -= dt; if (u.after <= 0 && u.alt < 4) { label(u, 'Aftershock'); doStomp(u, 0.7, 54); } }
    // fire
    if (u.alt < 4 && u.z < 2 && T.fireAt(u.x, u.y)) u.burn = Math.max(u.burn, 2.5);
    if (u.burn > 0) {
      u.burn -= dt; damageTick(u, (1.2 + u.maxhp * 0.02) * dt * (1 - u.fireRes));
      if (R() < dt * 14) FX.fireBit(u.x + (R() - 0.5) * u.rad * 2, u.y - u.alt - R() * u.spr.h, u.z);
      if (u.alt < 4 && R() < dt * 2) T.ignite(u.x, u.y, 3, 0.5);
      if (!u.alive) return;
    }
    // physics (launched, knocked down, charging, pouncing)
    if (u.z > 0 || u.vz > 0) {
      u.z += u.vz * dt; u.vz -= 320 * dt; u.x += u.vx * dt; u.y += u.vy * dt; clampU(u);
      if (u.z <= 0) { const hard = u.vz < -140; u.z = 0; u.vz = 0; u.vx *= 0.3; u.vy *= 0.3; FX.dust(u.x, u.y, hard ? 10 : 3);
        if (hard) { damageTick(u, u.maxhp * 0.12); B.shake = Math.max(B.shake, u.big ? 8 : 2); if (u.heavy) T.crater(u.x, u.y, u.rad * 0.6); }
        if (u.leapMul) {
          if (u.tgt && u.tgt.alive && dist(u, u.tgt) < u.range + u.rad + u.tgt.rad + 10) damage(u, u.tgt, u.atk * u.leapMul, { knock: 40 });
          const mul = u.leapMul; u.leapMul = 0;
          if (u.pounceChain > 0) { u.pounceChain--; const nx = enemiesOf(u).filter((v) => v !== u.tgt && dist(u, v) < 140 && !flying(v) && !(v.invis > 0)).sort((a, b) => a.hp - b.hp)[0]; if (nx) { label(u, 'Again!'); leap(u, nx, mul); } }
        } }
      return;
    }
    if (Math.abs(u.vx) + Math.abs(u.vy) > 1) { u.x += u.vx * dt; u.y += u.vy * dt; u.vx *= 0.85; u.vy *= 0.85; clampU(u); }
    if (u.stun > 0) { u.stun -= dt; finishStep(u, ox, oy, dt); return; }
    // altitude
    if (u.grounded > 0) u.grounded -= dt;
    const want = u.grounded > 0 ? 0 : u.channel && u.channel.id === 'breath' ? (u.big ? 46 : 30) : u.hover ? 24 : 0;
    u.alt += (want - u.alt) * Math.min(1, dt * 2.5);
    if (u.channel) { channelTick(u, dt); return; }
    // pending melee hit (lands mid-swing)
    if (u.pend) { u.pend.t -= dt; if (u.pend.t <= 0) { const p = u.pend; u.pend = null; if (p.tgt.alive && dist(u, p.tgt) < u.range + u.rad + p.tgt.rad + 8) {
      damage(u, p.tgt, p.dmg, { crit: p.crit, knock: p.knock });
      if (p.back) { FX.text(p.tgt.x, p.tgt.y - 26, 'BACKSTAB!', '#ff4a6a', 1.3); S.play('crit'); } else if (p.crit) S.play('crit'); } } }
    // unarmed: go fetch the weapon
    if (u.unarmed) {
      const it = u.item;
      if (!it || !B.items.includes(it)) { u.unarmed = false; }
      else { moveTo(u, it.x, it.y, 1.15, dt); if (Math.hypot(it.x - u.x, it.y - u.y) < 4) { B.items.splice(B.items.indexOf(it), 1); u.unarmed = false; u.item = null; S.play('pickup'); } finishStep(u, ox, oy, dt); return; }
    }
    u.retarget -= dt;
    if (!u.tgt || !u.tgt.alive || u.retarget <= 0 || (u.tgt.invis > 0 && u.tgt.team !== u.team)) { u.tgt = pickTarget(u); u.retarget = 0.5; }
    const t = u.tgt;
    if (!t) { finishStep(u, ox, oy, dt); return; }
    if (u.manaMax && u.mana >= u.manaMax && !u.pend) { cast(u); finishStep(u, ox, oy, dt); return; }
    const d = dist(u, t), reach = u.range + u.rad + t.rad;
    const aspd = u.aspd / (buff(u, 'aspd') * u.aspdMul);
    u.atkT -= dt;
    // melee vs flyer → throw weapon / boulder
    if (!u.def.ranged && u.alt < 6 && flying(t)) {
      if (d < 120 && u.atkT <= 0) {
        u.atkT = aspd * 1.6; u.swing = 0.3; u.face = Math.sign(t.x - u.x) || u.face;
        if (u.heavy) shoot(u, t, { kind: 'boulder', dmg: u.atk * 0.9, chance: 0.55, poise: u.atk * 1.6, speed: 160, arc: 16 });
        else if (u.def.weapon !== 'bite' && u.def.weapon !== 'fists') { shoot(u, t, { kind: 'weapon', weapon: u.def.weapon, dmg: u.atk * 0.8, chance: 0.4, poise: u.atk * 1.2, speed: 170, arc: 8 }); u.unarmed = true; }
        else shoot(u, t, { kind: 'rock', dmg: u.atk * 0.5, chance: 0.4, poise: u.atk, speed: 170, arc: 10 });
      } else if (d > 90) moveTo(u, t.x, t.y, 1, dt);
      finishStep(u, ox, oy, dt); return;
    }
    // ranged kiting: back off from the nearest melee threat while still shooting
    if (u.def.kite) {
      let th = null, td = 40;
      for (const v of enemiesOf(u)) if (!v.def.ranged && v.alt < 6 && v.invis <= 0) { const dd = dist(u, v); if (dd < td) { td = dd; th = v; } }
      if (th) { const a = Math.atan2(u.y - th.y, u.x - th.x); moveTo(u, u.x + Math.cos(a) * 20, u.y + Math.sin(a) * 20 + (u.y < 140 ? -4 : 4), 0.6, dt); }
      else if (d > reach * 0.95) moveTo(u, t.x, t.y, 1, dt);
    } else if (d > reach * 0.95) {
      if (u.def.rogue && u.invis > 0 && d > 46) { // flank: curve wide around the fight
        const side = u.y < 146 ? -1 : 1, behind = u.team ? -1 : 1;
        moveTo(u, t.x + behind * 14, t.y + side * Math.min(60, d * 0.45), 1.1, dt);
      } else moveTo(u, t.x, t.y, 1, dt);
    }
    if (d <= reach && u.atkT <= 0) {
      u.atkT = aspd; u.swing = 0.25; u.face = Math.sign(t.x - u.x) || u.face;
      if (u.manaMax) u.mana = Math.min(u.manaMax, u.mana + 10);
      const critRoll = u.critC && R() < u.critC ? 1.8 : null;
      if (u.def.ranged) {
        shoot(u, t, { kind: u.def.proj, dmg: u.atk * u.shotMul, speed: u.def.proj === 'rock' ? 170 : 230, crit: critRoll || (u.shotMul > 1 ? 1 : null),
          knock: u.shotKnock || (u.shotMul > 1 ? 50 : 0), stun: u.shotStun || 0, pierceLine: !!u.shotPierce });
        u.shotMul = 1; u.shotStun = 0; u.shotKnock = 0; u.shotPierce = false;
      } else {
        const back = u.def.rogue && u.invis > 0;
        u.pend = { t: 0.1, tgt: t, dmg: u.atk * u.shotMul, back, crit: back ? u.backMul + u.backBonus : critRoll, knock: u.heavy ? 70 : u.shotMul > 1 ? 40 : 0 };
        if (back) { u.invis = 0; u.backBonus = 0; } u.shotMul = 1; S.play(u.heavy ? 'swish' : 'slash');
      }
    }
    finishStep(u, ox, oy, dt);
  }
  function damageTick(u, amt) { u.hp -= amt; if (u.hp <= 0) kill(u, null, amt, { fire: true }); }
  function finishStep(u, ox, oy, dt) {
    clampU(u);
    u.mvx = (u.x - ox) / dt; u.mvy = (u.y - oy) / dt;
    if (u.moving) u.anim += dt * Math.max(4, u.speed / 5);
    // footprints: one print per stride, alternating feet (heavy feet crush grass to dirt)
    if (u.alt < 4 && u.z < 1) {
      const md = Math.hypot(u.x - ox, u.y - oy);
      if (md > 0.01 && md < 20) {
        u.stride += md;
        const f = FOOT[u.def.sprite] || [2, 'boot'];
        if (u.stride >= f[0] * 1.8 + 1.5) {
          u.stride = 0; u.footSide = -u.footSide;
          const ang = Math.atan2(u.y - oy, u.x - ox), px = -Math.sin(ang), py = Math.cos(ang), off = f[0] * 0.6 + (u.big ? 6 : 0);
          if (T.footstep) {
            T.footstep(u.x + px * off * u.footSide, u.y + py * off * u.footSide * 0.5, ang, f[0], f[1]);
            if (u.big) T.footstep(u.x - Math.cos(ang) * u.rad * 0.9 - px * off * u.footSide, u.y - Math.sin(ang) * u.rad * 0.3 - py * off * u.footSide * 0.5, ang, f[0], f[1]);
          } else if (u.heavy) T.trample(u.x, u.y, u.rad * 0.7, 0.6);
          if (u.heavy) { FX.dust(u.x + px * off * u.footSide, u.y, 2); if (u.big || u.def.sprite === 'cyclops') B.shake = Math.max(B.shake, 1.5); }
        }
      }
    }
    if (u.hp < u.maxhp * 0.5 && R() < dt * 2) FX.blood(u.x, u.y, u.spr.h * 0.4, 1, 0, u);
  }
  function separate() {
    const us = B.units.filter((u) => u.alive && u.alt < 6 && u.z < 2);
    for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++) {
      const a = us[i], b = us[j], dx = b.x - a.x, dy = b.y - a.y, min = (a.rad + b.rad) * 0.85, d2 = dx * dx + dy * dy;
      if (d2 < min * min && d2 > 0.0001) { const d = Math.sqrt(d2), push = (min - d) / 2, wa = b.rad / (a.rad + b.rad); a.x -= (dx / d) * push * wa * 2; a.y -= (dy / d) * push * wa * 2; b.x += (dx / d) * push * (1 - wa) * 2; b.y += (dy / d) * push * (1 - wa) * 2; }
    }
  }

  // ---------- player spells ----------
  B.castSpell = (id, x, y) => {
    const sp = G.SPELLS[id];
    if (sp.kind === 'heal') { for (const u of B.units) if (u.alive && u.team === 0 && Math.hypot(u.x - x, u.y - y) < sp.radius) heal(u, sp.power + u.maxhp * 0.2); FX.ring(x, y, sp.radius, '#7dff8a'); S.play('heal'); }
    else if (sp.kind === 'buff') { for (const u of B.units) if (u.alive && u.team === 0) { u.buffs.push({ k: 'atk', v: 1 + sp.power, t: 6 }); FX.sparkle(u.x, u.y - 10, '#ff8a3a', 2); } S.play('roar'); }
    else if (id === 'lightning') { B.bolts.push({ pts: [[x + (R() - 0.5) * 30, -10], [x + (R() - 0.5) * 20, y * 0.4], [x + (R() - 0.5) * 10, y * 0.7], [x, y]], t: 0.35 }); explode(x, y, sp.radius, sp.power, null, { ignite: sp.ignite, knock: 20 }); S.play('zap'); }
    else { B.proj.push({ kind: id === 'meteor' ? 'meteor' : 'fireball', x: x - 80, y, z: 260, sx: x - 80, sy: y, sz: 260, tx: x, ty: y, tz: 0, t: 0, T: id === 'meteor' ? 0.9 : 0.6, arc: 0, aoe: sp.radius, dmg: sp.power, ignite: sp.ignite, crater: sp.crater, src: null, spin: 0 }); }
  };

  // ---------- main update ----------
  B.update = (dt) => {
    if (!B.started) { T.update(dt); FX.update(dt); return; }
    B.time += dt; T.update(dt);
    for (const u of B.units) if (u.alive) step(u, dt);
    separate();
    for (const p of B.proj) { p.t += dt; const s = Math.min(1, p.t / p.T); p.x = p.sx + (p.tx - p.sx) * s; p.y = p.sy + (p.ty - p.sy) * s; p.z = p.sz + (p.tz - p.sz) * s + p.arc * 4 * s * (1 - s); p.spin += dt * 20;
      if (p.kind === 'fireball' || p.kind === 'meteor' || p.kind === 'firebolt') FX.fireBit(p.x, p.y - p.z, 0, p.kind === 'meteor' ? 3 : 1); if (s >= 1) { p.done = true; p.aoe && !p.src ? explode(p.tx, p.ty, p.aoe, p.dmg, null, p) : resolve(p); } }
    B.proj = B.proj.filter((p) => !p.done);
    FX.update(dt);
    if (B.time > 60) for (const u of B.units) if (u.alive) damageTick(u, u.maxhp * 0.02 * (B.time - 60) * dt * 0.5);
    if (!B.over) {
      const a = B.units.some((u) => u.alive && u.team === 0), e = B.units.some((u) => u.alive && u.team === 1);
      if (!a || !e) { B.over = true; B.winner = a ? 0 : 1; B.endT = 1.8; S.play(a ? 'win' : 'lose'); }
    } else B.endT -= dt;
  };
  B.survivingCards = () => { const set = new Set(); for (const u of B.units) if (u.alive && u.team === 0) set.add(u.card.uid); return set; };
  B.start = () => { B.started = true; S.play('horn'); };
  return B;
};
