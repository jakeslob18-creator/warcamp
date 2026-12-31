// ===== WARCAMP — the Elven Outrider: an elf ranger on a white horse (epic) =====
// Unit data, how it rides, and its volleys. Its pictures are painted in js/eight (elf_horserider, elf_horse_mount).
// It never stands still to shoot: it canters round the edge of the fight, and from whoever comes too close it gallops off, the rider turning in the
// saddle to shoot over the horse's tail. A horse has only so much breath: after a few seconds at a gallop it has to walk, and then it can be caught.
(() => {
  const U = {
    elf_outrider: { name: 'Elven Outrider', tierNames: ['Elven Outrider', 'Moonmane Outrider', 'Starmane Outrider'], race: 'Elves', cls: 'ranger', rarity: 'epic', count: 1, hp: 105, atk: 9, armor: 10,
      range: 125, speed: 60, aspd: 1.1, cost: 4, tierMul: [1, 1.65, 2.6], tierHp: [1, 1, 0.97], sprite: 'elf_horserider', ranged: true, kite: true, proj: 'arrow', bowH: 0.72, body: 'quad', rad: [10, 10.5, 11], foot: [4, 'hoof'], biomes: ['forest', 'tundra'],
      passive: 'elf_outrider', transform: { at: 0, into: 'elf_outrider_foot', heal: 1 },
      ability: { id: 'elf_gallopvolley', mana: 55, name: 'Galloping Volley', desc: 'Looses 3 volleys of 4 arrows at a group of enemies. Never stands still, and gallops away from anyone who comes close. When the horse falls, the rider shoots on.',
        up: ['T2: 5 arrows a volley, and they slow for 2s.', 'T3: 4 volleys of 6 arrows, which fly through into a second enemy.'] } },
    elf_outrider_foot: { name: 'Unhorsed Outrider', tierNames: ['Unhorsed Outrider', 'Unhorsed Moonmane', 'Unhorsed Starmane'], race: 'Elves', cls: 'ranger', rarity: 'epic', hidden: true, count: 1, hp: 26, atk: 7, armor: 5,
      range: 120, speed: 34, aspd: 1.1, cost: 4, tierMul: [1, 1.65, 2.7], sprite: 'elf_ranger', ranged: true, kite: true, proj: 'arrow', foot: [2, 'boot'], passive: 'dismounted',
      fromMount: { sprite: 'elf_horse_mount', race: 'Beasts', body: 'quad', rad: 10, off: 5, fall: 0.95 } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });

  // ---------- how it rides ----------
  // canter, gallop, close: shares of its speed (close: hurrying up to a fight it can't reach yet)
  // near: so few px between it and somebody's reach and it is off; clear: so many and it falls back into a canter
  // wind: the seconds it can gallop; cantering about in front of somebody who is after it, within `chase` px, takes half as much (tire); with nobody after it its wind comes back (back);
  // rest: how long it stands blowing once it is blown (a blow that lands spurs it on after `spur` seconds, with `left` of its wind)
  // keep, min: how far from its target it likes to be, in shares of its range; turn: how fast it comes round (radians a second); look: how far ahead it looks
  const RD = (G.RIDE = Object.assign({ off: false, canter: 0.52, gallop: 1, close: 0.8, near: 36, clear: 78, wind: 3.2, chase: 115, tire: 0.5, back: 0.6, rest: 3, spur: 0.5, left: 0.6, keep: 0.86, min: 0.5, turn: 4.4, look: 48 }, G.RIDE || {}));
  const PI = Math.PI, wrap = (a) => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; };
  const seen = (v) => !(v.invis > 0) && !v.held && !v.swallowed, T3 = (l, T) => l[Math.max(0, Math.min(2, T - 1))];
  // who could get at it: everybody who fights hand to hand; how near the nearest one is, and the nearest of those who are after it
  function lookRound(api, u, r) { r.foes = []; r.gap = r.hunt = 1e9; r.pals = api.allies(u).filter((v) => v !== u && !api.flying(v));
    for (const v of api.enemies(u)) { if (!seen(v) || api.rngd(v) || v.stun > 0.6) continue; r.foes.push(v); const g = api.dist(u, v) - v.rad - v.range - u.rad; r.gap = Math.min(r.gap, g); if (v.tgt === u) r.hunt = Math.min(r.hunt, g); } }
  // the best of sixteen ways to ride: clear of their blades, its target in range but not too near, off the edges, rather across the front than to and fro, and rather on than about
  function wayOn(api, u, r, t, reach) { const [x0, y0, x1, y1] = api.bounds(u), L = RD.look * (r.run ? 1.25 : 0.8), want = r.run ? 95 : 60, tx = t.x - u.x, ty = t.y - u.y, td = Math.hypot(tx, ty) || 1; let best = r.a, bs = -1e9;
    for (let i = 0; i < 16; i++) { const a = i * PI / 8, c = Math.cos(a), s = Math.sin(a), x = u.x + c * L, y = u.y + s * L, D = Math.hypot(t.x - x, t.y - y); let gap = want;
      for (const v of r.foes) gap = Math.min(gap, Math.min(Math.hypot(v.x - x, v.y - y), Math.hypot(v.x - u.x - c * L * 0.5, v.y - u.y - s * L * 0.5) + 8) - v.rad - v.range - u.rad);
      const ex = Math.min(x - x0, x1 - x), ey = Math.min(y - y0, y1 - y); let q = gap * (r.run ? 1.1 : 0.8) - Math.max(0, D - reach * RD.keep) * 0.9 - Math.max(0, reach * RD.min - D) * 0.5
        - Math.max(0, 46 - ex) * 0.4 - Math.max(0, 22 - ey) * 0.5 - Math.max(0, -ex) * 3 - Math.max(0, -ey) * 3 + Math.cos(a - r.a) * 9 + Math.abs(c * ty - s * tx) / td * 7;
      for (const v of r.pals) if (Math.hypot(v.x - x, v.y - y) < v.rad + u.rad + 4) q -= 5;
      if (q > bs) { bs = q; best = a; } }
    return best; }
  // which way the rider has to turn in the saddle to shoot at v (u.castVar: the picture of the shot, js/eight): ahead, back over the tail, or to one side
  // and how he shoots (js/moves/elves.js): low along the horse's neck at one who is close, up in the stirrups at one far off, bent right back at what flies; the volleys to one side and the other by turns. Every other shot or so is the plain one
  const HOW = (u, r, v) => { if (u._vol) return u._vol.n % 2 ? '_vol' : '_vol2'; if ((v.alt || 0) + (v.z || 0) > 10) return '_sky'; if ((u.swing || 0) > (r.sw || 0) + 0.02) r.k = (r.k || 0) + 1; r.sw = u.swing || 0; const g = Math.hypot(v.x - u.x, v.y - u.y) - v.rad - u.rad; return (r.k || 0) % 3 === 2 ? '' : g < u.range * 0.4 ? '_low' : g > u.range * 0.68 ? '_high' : ''; };
  function aim(u, r, v) { const how = HOW(u, r, v); if (!u.saddle) { u.castVar = 'ahead' + how; return; } const d = wrap(Math.atan2(v.y - u.y, v.x - u.x) - r.a), q = Math.abs(d); u.castVar = (q < 0.95 ? 'ahead' : q > 2.2 ? 'back' : d > 0 ? 'right' : 'left') + how; }

  // How far round he sits in the picture, whatever way the horse happens to be drawn: p.var 'r1' .. 'r7', eighths of a turn from the way it points, to its right and on round (js/eight/beasts.js outRider), worked out anew for every picture, so he keeps
  // his face and his bow on the one he shoots at while the horse turns under him, and goes on watching him between two arrows. He comes round by eighths, quickly, not all at once.
  // (Until v0.9.255 he had only four ways to sit, by the way it meant to ride, not the way it was seen, and settled on one as the shot began. User, 31 Dec: "Ensure elven outrider always faces the direction it is shooting as it shoots while riding around")
  const SIT = { rate: 30, keep: 1.7 }, mir = (i) => (12 - i) % 8;
  G.riderSits = (u, p, B) => { const r = u._rd; if (!r || !B || p.hold || p.aoe || p.throw || u._way == null || (!p.shot && (p.var || p.k != null))) return; const sw = u.swing > 0, v = sw && r.sv ? r.sv : u.tgt && u.tgt.alive ? u.tgt : null, sx = G.Eight.WAYS[u._way][1], t = B.time; if (sw && p.shot) r.st = t;
    let to = u._way; if (v && t - (r.st == null ? -9 : r.st) < SIT.keep) { const a = Math.atan2((v.y - u.y) * 1.5, v.x - u.x) / (PI / 4); let d = Math.abs(((a - (r.sw8 == null ? 99 : r.sw8)) % 8 + 12) % 8 - 4); to = r.sw8 != null && d < 0.62 ? r.sw8 : ((Math.round(a) % 8) + 8) % 8; r.sw8 = to; } else r.sw8 = null;
    if (r.sit == null) r.sit = to; const dt = Math.min(0.1, Math.max(0, t - (r.sitT == null ? t : r.sitT))); r.sitT = t; let d = ((to - r.sit) % 8 + 12) % 8 - 4; if (r.sw8 == null && Math.abs(d) <= 1) r.sit = to; else r.sit = Math.abs(d) <= SIT.rate * dt ? to : ((r.sit + Math.sign(d) * SIT.rate * dt) % 8 + 8) % 8;
    const w = Math.round(r.sit) % 8, q = ((sx < 0 ? mir(w) - mir(u._way) : w - u._way) % 8 + 8) % 8, how = p.shot && p.var ? p.var.split('_')[1] : null; p.var = q || how ? 'r' + q + (how ? '_' + how : '') : undefined; };

  G.PASSIVES.elf_outrider = {
    onStart(api, u) { u._rd = { a: u.face < 0 ? PI : 0, to: u.face < 0 ? PI : 0, v: 0, look: 0, wind: RD.wind, rest: 0, run: false, foes: [], pals: [], gap: 1e9, hunt: 1e9, at: { x: 0, y: 0, alive: true } }; u._vol = null; },
    // the horse goes, whatever the rider does (js/battle.js asks this in place of the ordinary shooter's stepping back; true: seen to)
    onRide(api, u, dt, reach) {
      const r = u._rd, t = u.tgt; if (!r || !t || RD.off) { u.saddle = false; u._look = u.castVar = null; return false; }
      if ((r.look -= dt) <= 0) { r.look = 0.15 + api.R() * 0.03; lookRound(api, u, r); r.to = wayOn(api, u, r, t, reach); }
      if (r.rest > 0) { if (u.hp < r.hp - 0.5) { r.rest = Math.min(r.rest, RD.spur); r.hit = true; } r.rest -= dt; if (r.rest <= 0) { r.wind = RD.wind * (r.hit ? RD.left : 1); r.run = r.gap < RD.near; r.look = 0; } }
      else if (r.run) { r.wind -= dt; if (r.wind > 0 && r.gap > RD.clear) r.run = false; }
      else { r.wind = r.hunt < RD.chase ? r.wind - dt * RD.tire : Math.min(RD.wind, r.wind + dt * RD.back); if (r.gap < RD.near) { r.run = true; r.look = 0; } }
      if (r.wind <= 0 && !(r.rest > 0)) { r.run = r.hit = false; r.wind = 0; r.rest = RD.rest; } r.hp = u.hp;
      const d = api.dist(u, t); if (d > reach * 0.96) r.far = true; else if (d < reach * 0.88) r.far = false;
      const go = r.rest > 0 ? 0 : r.run ? RD.gallop : r.far ? RD.close : RD.canter, off = wrap(r.to - r.a), step = RD.turn * (r.run ? 1.4 : 1) * dt;
      r.v += (go * (Math.abs(off) > 1.6 ? 0.6 : 1) - r.v) * (1 - Math.exp(-dt * 6)); r.a = wrap(Math.abs(off) <= step ? r.to : r.a + Math.sign(off) * step);
      const c = Math.cos(r.a), s = Math.sin(r.a); if (r.v > 0.08) api.moveTo(u, u.x + c * 30, u.y + s * 30, r.v, dt); else api.faceTo(u, t.x); u._flee = r.run; // (_flee: at a full gallop he shoots a little slower)
      u.saddle = !u.pin && r.v > 0.34; if (u.saddle) { r.at.x = u.x + c * 90; r.at.y = u.y + s * 132; u._look = r.at; } else u._look = null; // (the horse looks where it goes, also while he shoots: js/motion.js heading)
      aim(u, r, t); return true;
    },
    onTick(api, u, dt) {
      const V = u._vol; if (!V || !u.alive || u.stun > 0 || u.status.frozen > 0 || u.z > 1) return;
      u.atkT = Math.max(u.atkT, 0.3); if ((V.t -= dt) > 0) return;
      if (!volley(api, u, V)) { u._vol = null; return; } V.t = VO.gap; if (--V.n <= 0) u._vol = null;
    },
  };

  // ---------- Galloping Volley ----------
  // n: arrows in a volley, vol: volleys, gap: seconds between two, dmg: of one arrow (x attack), on: what is left of it for the second enemy (Tier 3), wide: how far apart the enemies of one group may stand
  const VO = (G.RIDE_VOLLEY = Object.assign({ n: [4, 5, 6], vol: [3, 3, 4], gap: 0.45, dmg: [0.6, 0.6, 0.54], on: 1, wide: 58, slow: 0.65 }, G.RIDE_VOLLEY || {}));
  function volley(api, u, V) {
    const T = u.tier, R = u.range + u.rad + 30, all = api.enemies(u).filter(seen); let foes = all.filter((v) => api.gap(u, v) < R + v.rad); if (!foes.length) { const v = api.nearest(u, all); if (!v || api.dist(u, v) > R * 1.5) return false; foes = [v]; }
    // the thickest knot of them (his target's, if there is nothing in it), and the arrows shared out among it from the middle out
    const near = (c) => foes.filter((v) => Math.hypot(v.x - c.x, v.y - c.y) < VO.wide); let mid = null, bn = -1; for (const c of foes) { const n = near(c).length + (c === u.tgt ? 0.5 : 0) - api.dist(u, c) / 900; if (n > bn) { bn = n; mid = c; } }
    const L = near(mid).sort((a, b) => Math.hypot(a.x - mid.x, a.y - mid.y) - Math.hypot(b.x - mid.x, b.y - mid.y)), n = T3(VO.n, T), dmg = u.atk * (u.ap || 1) * T3(VO.dmg, T);
    for (let i = 0; i < n; i++) api.shoot(u, L[i % L.length], { kind: 'arrow', dmg, speed: 215 + (i % 4) * 16, arc: 9 + ((i * 5) % 7) * 3, onHit: T < 2 ? null : (api2, v) => struck(api2, u, v, dmg, T) });
    if (u._rd) { u._rd.sit = null; /* (they are off at once: he is round at once) */ u._rd.sv = mid; aim(u, u._rd, mid); } u.swing = 0.25; u.swingKind = 'shot'; if (!u.saddle) api.faceTo(u, mid.x); return true;
  }
  // Tier 2: slowed; Tier 3: the arrow goes on into the next one behind (unless a shield stopped it)
  function struck(api, u, v, dmg, T) {
    if (v.blockK > 0.99) return; if (v.alive) api.buff(v, 'spd', VO.slow, 2, 'elf_gallopvolley'); if (T < 3) return;
    const ax = v.x - u.x, ay = v.y - u.y, al = Math.hypot(ax, ay) || 1; let w = null, bd = 80;
    for (const q of api.enemies(u)) { if (q === v || !seen(q)) continue; const dx = q.x - v.x, dy = q.y - v.y, d = Math.hypot(dx, dy) || 1; if (d < bd && (dx * ax + dy * ay) / d / al > 0.6) { bd = d; w = q; } }
    if (!w) return; const z = Math.max(4, v.alt + v.z + v.spr.h * 0.5), tz = w.alt + w.z + w.spr.h * 0.5; if (u.rangerK) dmg *= 1 + u.rangerK * Math.min(1, api.dist(u, w) / Math.max(1, u.range));
    api.B.proj.push({ kind: 'arrow', dmg: dmg * VO.on, x: v.x, y: v.y, z, sx: v.x, sy: v.y, sz: z, tx: w.x, ty: w.y, tz, t: 0, T: Math.max(0.05, bd / 230), arc: 0, far: !!(u.farPierce && api.dist(u, w) > u.range * 0.5), src: u, tgt: w, spin: 0, hold: 0 });
  }
  G.ABILITIES.elf_gallopvolley = (api, u, t, T) => { u._vol = { n: T3(VO.vol, T), t: 0 }; };
})();
