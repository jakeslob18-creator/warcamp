// ===== WARCAMP — the BASILISK: a giant snake whose look turns flesh to stone (Beasts, legendary, tank) =====
// It strikes from its coils, further than its bulk lets you expect, up into the air as well, and its bite is venomous. When its mana is full it rears up, spreads its frill, and lets its look
// pass over everything before it, from one side to the other: whoever it meets is a statue, in the very step it was taking.
// Everything it needs is registered here (biomes, flavor, taming, its fall); painted in js/eight/basilisk.js, its lair in js/lairs_basilisk.js.
//   G.Stone: what it is to be of stone, for anything that ever turns somebody to it:
//     on(api, by, v, tier, sec)   turns v to stone -> true, or false (proof against it, or only just out of it)
//     u.status.stone: seconds left (> 0: of stone). It always goes with u.status.frozen, so whatever knows how to hold still when frozen holds still (js/battle.js, js/eight.js, js/motion.js ...);
//     stoneBy: { u, tier, dmg }: whose work it is. js/battle.js asks tick, hurt and shatter; js/fx.js asks look and G.stoneOf; js/deaths.js breaks it up
(() => {
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {}), PI = Math.PI, TAU = PI * 2, YK = 1.5; // (YK: how much a step up or down the field counts when it looks about: as js/motion.js turns it)
  // sec: how long a small one is stone, by tier; big: that much of it for a large or legendary one; boss: the most for the leader of a boss level; lone: so many times as long, by tier, where its look has only one to rest on (user, 25 Dec: not too weak against a single one); slow: what it does to those it can't turn (speed, seconds)
  // soft / hard: what a blow does to stone, an ordinary one and one of a large creature or a blast; again: seconds before the same one can be turned once more
  // burst: it dies as stone: [how far its splinters fly, the most they do (x the attack of whoever turned it), that much of its own health], again: how long small ones they hit are stone at Tier 3
  const S = (G.Stone = { K: { sec: [2.4, 2.8, 3.3], big: 0.5, boss: 1.2, lone: [1.8, 2, 2.5], slow: [0.6, 3], soft: 0.6, hard: 1.4, again: 4, burst: { r: [26, 30, 38], dm: [1.1, 1.3, 1.9], hp: 0.3, turn: [0, 0, 1.1] } } }), K = S.K;
  const here = (v) => v && v.alive && !v.gone && !v.held && !v.swallowed, large = (v) => !!(v.big || v.heavy || (v.def && v.def.rarity === 'legendary')), top = (v) => v.y - (v.alt || 0) - (v.z || 0) - v.spr.h;
  S.proof = (api, v) => !!v.stunImm || (api.finalOne && api.finalOne(v.def.id)) || (G.matOf && G.matOf(v.def) === 'stone');
  S.on = (api, by, v, tier, sec, lone) => {
    if (!here(v) || !v.status) return false; const B = api.B, st = v.status; if (st.stone > 0 || v._stT > B.time) return false;
    if (S.proof(api, v)) { if (!(v._stW > B.time)) { v._stW = B.time + 2; api.buff(v, 'spd', K.slow[0], K.slow[1], 'stone'); api.buff(v, 'aspd', 0.8, K.slow[1], 'stone'); api.text(v.x, top(v) - 12, G.matOf && G.matOf(v.def) === 'stone' ? 'ALREADY STONE' : 'WITHSTANDS', '#d8d2c0', 0.9); } return false; }
    let d = sec || K.sec[Math.max(0, Math.min(2, tier - 1))]; if (large(v)) d *= K.big; if (lone) d *= K.lone[Math.max(0, Math.min(2, tier - 1))]; if (v.card && v.card.boss) d = Math.min(d, K.boss * (lone ? 1.4 : 1));
    st.stone = d; st.stone0 = d; st.stoneAt = B.time; st.stoneBy = { u: by, tier, dmg: by ? by.atk * (by.ap || 1) : 10 }; st.frozen = Math.max(st.frozen || 0, d); v.stun = Math.max(v.stun || 0, d); v._stT = B.time + d + K.again;
    v.channel = null; v.pend = null; v.throwA = null; v.moving = false; // (whatever it was about to do)
    if ((v.alt || 0) > 2) { v.grounded = Math.max(v.grounded || 0, d + 0.8); v.z = Math.max(v.z || 0, v.alt); v.alt = 0; v.vz = -60; } // (nothing of stone flies: it comes down like one, and hard)
    api.FX.dust(v.x, v.y, large(v) ? 12 : 5); { const id = (v.card && v.card.uid) || v.def.id; if (!(B._stTx && B._stTx[0] === id && B.time - B._stTx[1] < 0.5)) { B._stTx = [id, B.time]; api.text(v.x, top(v) - 12, 'STONE', '#e4ddc6', 1.1); } } /* (once for a squad) */ api.S.play('petrify', { pitch: large(v) ? -4 : 1 }); return true; };
  // the crust comes off, whether its time is up or something has cleansed it
  S.off = (api, v) => { const st = v.status; st.stone = 1e-6; api.FX.blood(v.x, v.y, (v.alt || 0) + (v.z || 0) + v.spr.h * 0.45, large(v) ? 16 : 7, 0, v); st.stone = 0; st.stoneBy = null; api.FX.dust(v.x, v.y, 4); api.S.play('snap', { pitch: -5, vol: 0.5 }); };
  S.tick = (api, v, dt) => { const st = v.status, a = st.stone; st.stone -= dt; if (st.stone > 0 && !(st.frozen > 0)) st.stone = 0; if (a > 0 && st.stone <= 0) S.off(api, v); };
  S.hurt = (src, o) => ((src && (src.big || src.heavy)) || (o && o.explode) ? K.hard : K.soft);
  // it has died as a statue: the splinters go into its comrades. (sto: who turned it, how strong)
  S.shatter = (api, v, sto) => { const B = api.B, t = Math.max(1, Math.min(3, sto.tier || 1)) - 1, r = K.burst.r[t] + v.rad, dm = Math.min((sto.dmg || 10) * K.burst.dm[t], v.maxhp * K.burst.hp), x = v.x, y = v.y, team = v.team, by = sto.u; let at = B.time + 0.07;
    (B.tickers || (B.tickers = [])).push(() => { if (B.time < at) return true; at = 1e9; api.FX.ring(x, y, r, '#d8d2c0'); for (const w of B.units.slice()) { if (w === v || w.team !== team || !here(w) || api.flying(w) || Math.hypot(w.x - x, (w.y - y) * 1.2) > r + w.rad * 0.6) continue; api.damage(by && by.alive ? by : null, w, dm, { explode: true, knock: 45, noFire: true }); if (K.burst.turn[t] && w.alive && !large(w)) S.on(api, by, w, t + 1, K.burst.turn[t]); } return false; });
    if (v.big) B.shake = Math.max(B.shake || 0, 5); };
  // for js/fx.js: [the look G.stoneOf gives it, a pixel's tremble to the side as it is about to break]
  const LK = [0, 0]; S.look = (u, B) => { const st = u.status, e = B.time - (st.stoneAt || 0), l = st.stone; LK[0] = e < 0.07 ? 'a0' : e < 0.14 ? 'a1' : e < 0.21 ? 'a2' : l < Math.min(0.45, (st.stone0 || 1) * 0.22) ? 2 : l < Math.min(1.1, (st.stone0 || 1) * 0.5) ? 1 : 0; LK[1] = l < 0.35 && u.alive ? ((B.time * 32) | 0) % 2 : 0; return LK; };

  // ---------- the snake ----------
  // gz: seconds from rearing up to settling down again, its look passing over them between the shares a and b of that; far: how far it reaches, by tier; half: how far to either side the head turns, wide: half the width of the look itself (radians)
  const N = { gz: { t: 1.3, a: 0.27, b: 0.8, far: [122, 134, 150], half: 0.62, wide: 0.17 }, venom: { sec: 4, dm: [0.1, 0.12, 0.14] } };
  G.UNITS.basilisk = { id: 'basilisk', name: 'Basilisk', tierNames: ['Young Basilisk', 'Basilisk', 'King of Serpents'], race: 'Beasts', cls: 'tank', rarity: 'legendary', count: 1,
    hp: 430, atk: 30, armor: 25, tierMul: [0.8, 1.33, 2.37], range: 34, speed: 26, aspd: 1.45, cost: 6, sprite: 'basilisk', weapon: 'bite', body: 'serpent', big: true, heavy: true, rad: [14, 16, 18], poise: 70, swats: 0.75, softFlash: true, resist: { poison: 1 }, passive: 'basilisk', tameable: true, biomes: ['forest', 'caves', 'grotto'],
    ability: { id: 'petrify', mana: 60, name: 'Petrifying Gaze', desc: 'Rears up and sweeps its gaze across everyone before it, turning them to stone for 2.4s (large ones for half as long). With only one enemy in reach its gaze rests on it, and lasts 80% longer. Statues can\u2019t act and shrug off 40% of ordinary blows, but large creatures and explosions hit them 40% harder, and one that dies shatters into the comrades beside it. Flyers fall. Its bite is venomous.',
      up: ['T2: Sees further. Stone lasts 2.8s, twice as long on a lone enemy.', 'T3: Stone lasts 3.3s, 2.5 times as long on a lone enemy. Shattering statues do far more harm and turn small creatures they strike to stone as well.'] } };

  const ang = (u, v) => Math.atan2((v.y - u.y) * YK, v.x - u.x), wrap = (a) => { a = (a + PI) % TAU; return (a < 0 ? a + TAU : a) - PI; };
  // the way it had best look, of the eight it can be drawn in: where most of them stand -> [angle, what it is worth]
  function aim(api, u) { const far = N.gz.far[u.tier - 1] + u.rad, L = api.enemies(u).filter((v) => here(v) && !(v.invis > 0) && Math.hypot(v.x - u.x, v.y - u.y) < far + v.rad); let best = 0, bw = 0;
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; let w = 0; for (const v of L) { const st = v.status || {}, d = Math.abs(wrap(ang(u, v) - a)); if (d > N.gz.half + N.gz.wide && api.dist(u, v) > u.rad + v.rad + 14 || d > 1.4) continue; const free = !(st.stone > 0) && !(v._stT > api.B.time) && !S.proof(api, v); w += (free ? 1 + (large(v) ? 0.8 : 0) + ((v.maxhp || 0) > 300 ? 0.4 : 0) : 0.15) * (1.1 - d * 0.35); } if (u.tgt && Math.abs(wrap(ang(u, u.tgt) - a)) < 0.5) w *= 1.08; if (w > bw) { bw = w; best = a; } } return [best, bw, L.filter((v) => !(v.status && v.status.stone > 0) && !S.proof(api, v)).length === 1]; } // (the last: is there only one about it that it could turn? Then its look rests on that one)
  AB.petrify = (api, u, t, tier) => {
    const B = api.B, Z = N.gz, [a0, w, lone] = aim(api, u); if (w < 0.5) { u.mana = u.manaMax * 0.85; return; } // (nobody it could turn: it waits a moment)
    const sg = Math.cos(a0) < -0.1 ? -1 : 1, far = Z.far[tier - 1] + u.rad, seen = new Set(), P = (u._gaze = { t0: B.time, a: a0, yaw: -Z.half, on: 0, far }); // (sg: drawn mirrored it looks from the other side across)
    u._look = { x: u.x + Math.cos(a0) * 60, y: u.y + Math.sin(a0) * 60 / YK }; api.faceTo(u, u.x + (Math.abs(Math.cos(a0)) < 0.1 ? u.face : Math.cos(a0)) * 30); u.pend = null; api.aoe(u, 'gaze', Z.t / 2, Z.t / 2); api.S.play('hiss'); light(B, u, P);
    let last = -Z.half - Z.wide; const end = () => { if (u._gaze === P) u._gaze = null; u._look = null; };
    P.end = end; api.channel(u, Z.t, (a, u, dt, el) => { const q = el / Z.t; if (q < Z.a) return; if (!P.on) { P.on = 1; a.S.play('zap', { pitch: -9, vol: 0.35 }); a.S.play('hiss', { pitch: 3 }); } if (q > Z.b) { P.on = 2; if (q >= 0.98) end(); return; }
      P.yaw = -Z.half + 2 * Z.half * (q - Z.a) / (Z.b - Z.a); const to = P.yaw + Z.wide; for (const v of a.enemies(u)) { if (seen.has(v) || !here(v)) continue; const d = Math.hypot(v.x - u.x, v.y - u.y) - v.rad, near = d < u.rad + 12, b = wrap(ang(u, v) - a0) * sg, m = Math.atan2(v.rad * 0.7, Math.max(10, d)); if (d > far) continue; if (near ? Math.abs(b) > 1.4 || b > to + 0.5 : b > to + m || b < last - m - 0.05) continue; seen.add(v); S.on(a, u, v, tier, 0, lone); } last = P.yaw - Z.wide; });
    if (u.channel) { u.channel.foot = true; u.channel.aoe = 'gaze'; P.ch = u.channel; } };
  PS.basilisk = {
    onStart(api, u) { u.grabCD = 1e9; u._own = 1; }, // (it has no hands to seize anybody with; its pictures carry all of a blow: js/motion.js)
    onHit(api, u, t) { if (t && t.alive) api.status(t, 'poison', N.venom.sec, u.atk * N.venom.dm[u.tier - 1], u); },
    onTick(api, u) { const P = u._gaze; if (P && u.channel !== P.ch) { P.end(); P.on = 2; if (u.aoe === 'gaze' && !(u.status && u.status.frozen > 0)) { u.aoe = null; u.swing = 0; } } }, // (stopped in the middle of it)
  };

  // ---------- its look, seen: a fan of pale light from its eyes, dust hanging in it, a bright patch that passes over the ground ----------
  const hsh = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  function light(B, u, P) { if (!B.iconHits && !B.airFx && typeof document === 'undefined') return; const Z = N.gz; let off = 0;
    (B.airFx || (B.airFx = [])).push({ draw: (c) => { if (P.on === 2 || !u.alive || (u._gaze !== P && P.on)) off = off || B.time; const k = off ? 1 - (B.time - off) / 0.18 : P.on ? 1 : 0; if (off && k <= 0) return false; if (!P.on && B.time - P.t0 > 3) return false; if (!(k > 0)) return true;
      const e8 = u._e8, sx = u._e8s || u.face, E = e8 && e8.eye0, ex = (u._vx != null ? u._vx : u.x) + (E ? E[0] * sx : u.face * 20), ey = (u._vy != null ? u._vy : u.y) - (u.z || 0) + (E ? E[1] : -u.spr.h * 0.8), sg = Math.cos(P.a) < -0.1 ? -1 : 1, a0 = c.globalAlpha, pt = (b, r) => { const a = P.a + b * sg; return [u.x + Math.cos(a) * r, u.y + Math.sin(a) * r / YK]; };
      const fan = (w, al, col) => { const n = 5; c.globalAlpha = a0 * al * k; c.fillStyle = col; c.beginPath(); c.moveTo(ex, ey); for (let i = 0; i <= n; i++) { const q = pt(P.yaw - w + 2 * w * i / n, P.far); c.lineTo(q[0], q[1]); } c.closePath(); c.fill(); };
      fan(Z.wide * 1.35, 0.13, '#e0c840'); fan(Z.wide, 0.24, '#f8ea78'); fan(Z.wide * 0.45, 0.34, '#fffcd8');
      // what it lights up on the ground, in rows of whole pixels
      for (let i = 0; i < 3; i++) { const r = P.far * (0.45 + 0.27 * i), q = pt(P.yaw, r), rx = r * Z.wide * 0.9, ry = rx * 0.4 + 3; c.globalAlpha = a0 * 0.24 * k; c.fillStyle = '#fff4a0'; for (let y = -Math.round(ry); y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.5)) ** 2))); if (w > 0) c.fillRect(Math.round(q[0]) - w, Math.round(q[1]) + y, w * 2, 1); } }
      // grit that hangs in the light, turning grey
      const n = G.LOW ? 14 : 30; for (let i = 0; i < n; i++) { const t = (B.time * (0.7 + hsh(i) * 0.5) + hsh(i + 40)) % 1, b = P.yaw + (hsh(i + 80) - 0.5) * 2 * Z.wide, g = pt(b, P.far * (0.25 + 0.75 * t)), x = ex + (g[0] - ex) * t, y = ey + (g[1] - ey) * t - Math.sin(t * PI) * 5 * hsh(i + 9); c.globalAlpha = a0 * k * (0.35 + 0.65 * (1 - t)); c.fillStyle = i % 3 ? (t > 0.6 ? '#b8b2a4' : '#fff6b0') : '#ffffff'; const s = i % 5 ? 1 : 2; c.fillRect(Math.round(x), Math.round(y), s, s); }
      // its eyes
      c.globalAlpha = a0 * k * 0.8; c.fillStyle = '#fffef0'; c.fillRect(Math.round(ex) - 3, Math.round(ey), 7, 1); c.fillRect(Math.round(ex), Math.round(ey) - 2, 1, 5); c.globalAlpha = a0; return true; } }); }

  // ---------- where it turns up, what is said of it, how strong it is as the leader of a den ----------
  const hook = () => { const F = G.FLAVOR && G.FLAVOR.u; if (F && !F.basilisk) F.basilisk = 'Its garden is full of people who only wanted a quick look.'; const H = G.BIOME_THEME; if (H) for (const b of G.UNITS.basilisk.biomes) if (H[b] && H[b].home && H[b].home.add) H[b].home.add('basilisk'); const D = G.BEAST_DEN; if (D && D.alpha && D.alpha.basilisk == null) D.alpha.basilisk = 1; };
  if (typeof window !== 'undefined') window.addEventListener('load', hook);
  G.Basilisk = Object.assign(G.Basilisk || {}, { N });
})();
