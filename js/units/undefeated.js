// ===== WARCAMP — THE UNDEFEATED: an old champion of the fighting pits who doesn't know how to lose (Orcs, legendary, brawler) =====
// Two axes, no two alike. Every enemy he fells makes him bigger, faster and stronger, in six steps. The blow that should be his last isn't: for five seconds nothing can put him down, and if he fells
// somebody in that time he gets up again; if not, he sinks down over his crossed axes. His ability: he leaps into the thick of them and spins.
// Everything he needs is registered here (biomes, flavor, his numbers); painted in js/eight/undefeated.js. What the game had to learn for him:
//   u.elderK (js/battle.js, the Elder's): how much larger than his picture he is drawn;  u.lit [colour, how strong] a rim of light round a body, u.clock 0..1 a bar that runs out in place of the health, u.pips [n, of] (all js/fx.js);
//   api.kill (js/battle.js): his end, when his time is up
(() => {
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {}), ID = 'undefeated';
  // grow: steps, and what each adds: size (picture and body), speed of his blows, force of his blows; squad: what one of a squad, or something called up, counts for
  // stand: seconds, how much faster he strikes and walks, the share of his health he gets up with by tier, how often in a battle; storm: how far he leaps, how far his axes reach, how long he spins, one blow of it every so often (x attack), and what comes down with him: on the one he leaps at, on those about it
  const N = { grow: { max: 6, size: 0.03, aspd: 0.025, atk: 0.025, squad: 1 / 3 }, stand: { sec: 5, aspd: 1.4, spd: 1.25, up: [0.35, 0.45, 0.6], times: [1, 1, 2], down: 0.72 }, storm: { far: [105, 120, 135], r: [27, 30, 33], sec: [1.2, 1.5, 1.8], every: 0.3, dm: [0.18, 0.18, 0.15], land: [3.4, 0.2] } };
  G.UNITS[ID] = { id: ID, name: 'The Undefeated', tierNames: ['Old Pit Champion', 'Breaker of Champions', 'The Undefeated'], race: 'Orcs', cls: 'brawler', rarity: 'legendary', count: 1,
    hp: 390, atk: 28, armor: 20, tierMul: [0.88, 1.62, 3.28], range: 22, speed: 34, aspd: 1.1, cost: 6, sprite: ID, weapon: 'greataxe', body: 'biped', big: true, heavy: true, rad: [11, 12, 13], foot: [6, 'bare'], poise: 65, swats: 0.7, softFlash: true, noThrow: true, liftProps: true, passive: ID, biomes: ['volcano', 'magma', 'caves'],
    ability: { id: 'axe_storm', mana: 60, name: 'Storm of Axes', desc: 'Leaps into the thick of the enemy and spins with both axes held out. Every kill makes him bigger, faster and stronger, up to 6 times (it takes three small creatures to count as one). The blow that should kill him doesn\u2019t: he fights on for 5s, striking 40% faster, and a kill in that time puts him back on his feet with 35% of his health. Once a battle.',
      up: ['T2: Leaps further and spins longer. Gets up with 45% of his health.', 'T3: Gets up with 60%, and can do so twice a battle.'] } };
  const here = (v) => v && v.alive && !v.gone && !v.swallowed, top = (u) => u.y - (u.alt || 0) - (u.z || 0) - u.spr.h * (u.elderK || 1), tr = (u) => Math.max(1, Math.min(3, u.tier || 1)) - 1;

  // ---------- his blows: the hook, the broad axe, the hook ..., now and then both ----------
  const CUTS = ['right', 'left', 'right', 'left', 'both', 'left', 'right', 'left', 'right', 'cross'];

  // ---------- what he remembers of this battle: S = u._und ----------
  function begin(api, u) {
    const B = api.B, S = (u._und = { k: 0, n: 0, g: 1, left: N.stand.times[tr(u)], on: 0, end: 0, by: null, k0: 1, r0: u.rad, w0: u.wrad != null ? u.wrad : u.rad, cut: 0, sw: 0, B }); u.elderK = 1; u.pips = null; u.castVar = CUTS[0]; u.grabCD = 1e9; // (both his hands are full: he seizes nobody)
    run(api, u, S); return S; }
  const run = (api, u, S) => { S.t = api.B.time; (api.B.tickers || (api.B.tickers = [])).push((dt) => tick(api, u, S, dt)); };
  const off = (u) => { u.lit = null; u.clock = null; };
  // (his body gone, or another's now: a Facetaker's copy falling back into its own)
  function leave(u) { off(u); u.pips = null; u.castVar = null; if (u.alive) { u.elderK = 1; u.buffs = u.buffs.filter((b) => !/^und_/.test(b.src || '')); } }
  function tick(api, u, S, dt) {
    if (u._und !== S || !u.def || u.def.id !== ID) { if (!u._und) leave(u); return false; } if (!u.alive) { off(u); return false; } S.t = api.B.time;
    // he grows, and is never seen to jump from one size to the next
    const to = 1 + N.grow.size * S.n; if (S.g !== to) { S.g = Math.abs(to - S.g) < 0.002 ? to : S.g + (to - S.g) * Math.min(1, dt * 5); u.rad = S.r0 * S.g; u.wrad = S.w0 * S.g; } u.elderK = S.g;
    if (u.swing > S.sw + 0.02 && !u.aoe) S.cut++; S.sw = u.swing; if (!(u.swing > 0)) u.castVar = CUTS[S.cut % CUTS.length];
    if (S.on) stands(api, u, S); return true; }

  // ---------- he grows with every kill ----------
  function fells(api, u, t) {
    const S = u._und; if (!S || !t || t === u || t.team === u.team) return; if (S.on) gets(api, u, S);
    S.k += (t.def && t.def.count > 1) || t.summoned ? N.grow.squad : 1; const n = Math.min(N.grow.max, Math.floor(S.k + 0.01)); if (n <= S.n) return; S.n = n; u.pips = [n, N.grow.max];
    api.buff(u, 'aspd', 1 + N.grow.aspd * n, 1e6, 'und_grow'); api.buff(u, 'atk', 1 + N.grow.atk * n, 1e6, 'und_grow'); api.S.play('roar', { pitch: -2 - n * 0.4, vol: 0.55 }); api.FX.ring(u.x, u.y, u.rad * 1.5 + 6, '#ffb45a'); if (n === N.grow.max) api.text(u.x, top(u) - 16, 'UNSTOPPABLE', '#ffb45a', 1.1); }

  // ---------- his last stand ----------
  function falls(api, u, src) {
    const S = u._und, B = api.B; if (!S || S.fall || u.zombie) return false; if (S.on) { u.hp = 1; return true; } if (S.left < 1 || B.over) return false;
    S.left--; S.on = 1; S.t0 = B.time; S.end = B.time + N.stand.sec; S.by = src || null; u.hp = 1; { const st = u.status || {}; if (st.stone > 0 && G.Stone) G.Stone.off(api, u); u.status = {}; u.burn = 0; u.burnDps = 0; u.stun = 0; u.grounded = 0; u.pend = null; u.throwA = null; } // (whatever held him or gnawed at him, he shakes it off)
    api.buff(u, 'aspd', N.stand.aspd, N.stand.sec, 'und_stand'); api.buff(u, 'spd', N.stand.spd, N.stand.sec, 'und_stand');
    api.text(u.x, top(u) - 18, 'LAST STAND', '#ffe9a8', 1.5); api.S.play('roar', { pitch: -4 }); api.FX.ring(u.x, u.y, u.rad * 2 + 14, '#fff0b8'); api.FX.dust(u.x, u.y, 12); B.shake = Math.max(B.shake || 0, 6);
    api.aoe(u, 'brace', N.stand.down * 0.5, N.stand.down * 0.5); api.channel(u, N.stand.down, () => {}); if (u.channel) { u.channel.foot = true; u.channel.aoe = null; } S.dn = 0; light(B, u, S); return true; }
  // every step of it: nothing can put him down, nothing mends him; his time runs out
  function stands(api, u, S) {
    const B = api.B, l = S.end - B.time; u.hp = 1; u.clock = Math.max(0, l / N.stand.sec); u.lit = ['#ffe9a0', 0.55 + 0.35 * Math.sin(B.time * (l < 1.5 ? 22 : 9))];
    if (l < 1.6 && G.Eight && G.Eight.ahead && u._mo && u._e8n && S.dn !== u._e8n) { S.dn = u._e8n; const L = []; for (let i = 0; i < 16; i++) { const s = (i + 0.5) / 16; L.push({ aoe: 'die', s, k: Math.floor(s * 9) }); } G.Eight.ahead(u, L); } // (how he would fall, painted in time)
    if (B.over) { const w = (u.charm ? u.charm.team : u.team) === B.winner, mates = B.units.some((v) => v !== u && v.alive && v.team === u.team && !(v._und && v._und.on)); if (w && !mates) gets(api, u, S); else ends(api, u, S); return; } // (the battle is decided while he stands so: he counts as alive only if there is nobody else left, so that the last of them fell to him)
    if (l <= 0) ends(api, u, S); }
  const done = (u, S) => { S.on = 0; off(u); u.buffs = u.buffs.filter((b) => b.src !== 'und_stand'); };
  function gets(api, u, S) { // he has felled somebody: on his feet again
    done(u, S); u.hp = u.maxhp * N.stand.up[tr(u)]; if (u.wounds) u.wounds.length = Math.min(u.wounds.length, 2); api.text(u.x, top(u) - 18, 'UNDEFEATED', '#ffd23a', 1.6); api.S.play('roar'); api.FX.ring(u.x, u.y, u.rad * 2 + 18, '#ffd23a'); api.FX.sparkle(u.x, u.y - u.spr.h * 0.5, '#ffe9a0', 16);
    if (!api.B.over && !(u.z > 1) && !u.channel) { api.aoe(u, 'rise', 0.16, 0.4); api.channel(u, 0.4, () => {}); if (u.channel) u.channel.foot = true; } }
  function ends(api, u, S) { // nobody: he falls. (Whoever struck him last has felled him. Something else may still raise him: then he goes on, with no last stand left)
    done(u, S); S.fall = 1; S.left = 0; u.hp = 0; api.kill(u, S.by); if (u.alive) S.fall = 0; }
  PS[ID] = { onStart: (api, u) => { begin(api, u); }, onTick(api, u) { const S = u._und; if (S && api.B.time - S.t > 0.2) run(api, u, S); }, /* (his clock lost while the list of them was being gone through) */ onKill: fells, onDeath: falls, onDamaged(api, u, src) { const S = u._und; if (S && S.on && src) S.by = src; } };

  // ---------- into the thick of them ----------
  AB.axe_storm = (api, u, t, tier) => {
    const B = api.B, Z = N.storm, T = Math.max(1, Math.min(3, tier)) - 1, far = Z.far[T] + u.rad, reach = () => Z.r[T] * (u.elderK || 1) + u.rad * 0.4, foes = api.enemies(u).filter((v) => here(v) && !api.flying(v) && !(v.invis > 0)); let best = null, bw = 0;
    for (const v of foes) { const d = Math.hypot(v.x - u.x, v.y - u.y); if (d - v.rad > far) continue; let w = 0; for (const q of foes) if (Math.hypot(q.x - v.x, q.y - v.y) < Z.r[T] + q.rad) w += q.big ? 1.4 : 1; w -= d * 0.002; if (w > bw) { bw = w; best = v; } } if (!best) { u.mana = u.manaMax * 0.8; return; } // (nobody he could come down among: he waits a moment)
    const dx = best.x - u.x, dy = best.y - u.y, d = Math.hypot(dx, dy) || 1, go = Math.max(0, d - best.rad * 0.6 - u.rad * 0.6), vz = go < 26 ? 60 : 112, fly = 2 * vz / 320; u.pend = null; u.throwA = null; u.castVar = null; api.faceTo(u, best.x); u.vx = dx / d * go / fly; u.vy = dy / d * go / fly; u.z = Math.max(u.z, 1); u.vz = vz; api.S.play('roar'); api.FX.dust(u.x, u.y, 10); api.aoe(u, 'leap', fly, 0.1);
    let down = false, next = 0; const cut = (k, kn, k1) => { for (const v of api.enemies(u)) { if (!here(v) || (api.flying(v) && (v.alt || 0) > 26) || api.dist(u, v) > reach() + v.rad) continue; api.damage(u, v, u.atk * (u.ap || 1) * (k1 && v === best ? k1 : k), { knock: kn }); } };
    api.channel(u, Z.sec[T], (api, u, dt, el) => {
      if (!down) { down = true; cut(Z.land[1], 60, Z.land[0]); api.S.play('thud'); B.shake = Math.max(B.shake || 0, 6); api.FX.ring(u.x, u.y, reach() + 8, '#e8d6a8'); api.FX.dust(u.x, u.y, 16); if (api.T.crater) api.T.crater(u.x, u.y, u.rad * 0.4); next = 0.18; }
      if (el < 0.12) return; api.aoeHold(u, 'spin'); u.spinFor = 0.12; u.spinRate = 15; u.spinTrail = 1; if (api.R() < dt * 16) api.FX.dust(u.x + (api.R() - 0.5) * 24, u.y + (api.R() - 0.5) * 6, 1);
      const v = api.nearest(u, api.enemies(u).filter((q) => here(q) && !api.flying(q))); if (v && api.dist(u, v) > u.rad + v.rad + 4) api.moveTo(u, v.x, v.y, 0.8, dt); // (he drifts on to the nearest of them)
      if (el >= next) { next += Z.every; cut(Z.dm[T], 26); api.S.play('swish', { pitch: -3 }); } }); if (u.channel) u.channel.foot = true; };

  // ---------- the light that runs out of him: from every scar, and from round what is stuck in his back ----------
  const hsh = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  function light(B, u, S) { if (!B.iconHits && !B.airFx && typeof document === 'undefined') return; let off = 0;
    (B.airFx || (B.airFx = [])).push({ draw: (c) => { if (!S.on || !u.alive) off = off || B.time; const k = off ? 1 - (B.time - off) / 0.25 : Math.min(1, (B.time - S.t0) / 0.3); if (off && k <= 0) return false; if (u.gone) return true; const E = u._e8, L = E && E.cuts, sx = (u._e8s || u.face || 1) * (u.elderK || 1), sy = u.elderK || 1, X = u._vx != null ? u._vx : u.x, Y = (u._vy != null ? u._vy : u.y) - (u.z || 0) - (u.alt || 0), a0 = c.globalAlpha, h = u.spr.h * sy;
      const P = L && L.length ? L : [[-3, -h * 0.62], [5, -h * 0.55], [0, -h * 0.7]]; P.forEach(([px, py], i) => { const x = Math.round(X + px * sx), y = Math.round(Y + py * sy), f = 0.6 + 0.4 * Math.sin(B.time * 13 + i * 2.1); c.globalAlpha = a0 * k * (0.35 + 0.3 * f); c.fillStyle = '#ffd86a'; c.fillRect(x - 1, y - 1, 3, 3); c.globalAlpha = a0 * k * f; c.fillStyle = '#fffbe4'; c.fillRect(x, y, 1, 1); });
      const n = G.LOW ? 9 : 20; for (let i = 0; i < n; i++) { const t = (B.time * (0.8 + hsh(i) * 0.6) + hsh(i + 40)) % 1, q = P[i % P.length], s = hsh(i + 80) < 0.5 ? -1 : 1, x = X + q[0] * sx + s * t * (4 + 9 * hsh(i + 9)), y = Y + q[1] * sy - t * (10 + 16 * hsh(i + 20)); c.globalAlpha = a0 * k * (1 - t) * 0.95; c.fillStyle = t < 0.35 ? '#fffbe4' : t < 0.7 ? '#ffe08a' : '#f0a040'; const w = i % 4 ? 1 : 2; c.fillRect(Math.round(x), Math.round(y), 1, w); }
      c.globalAlpha = a0; return true; } }); }

  // ---------- where he turns up, what is said of him ----------
  const hook = () => { const F = G.FLAVOR && G.FLAVOR.u; if (F && !F[ID]) F[ID] = 'He has been killed eleven times, and disputes every one of them.'; const H = G.BIOME_THEME; if (H) for (const b of G.UNITS[ID].biomes) if (H[b] && H[b].home && H[b].home.add) H[b].home.add(ID); };
  if (typeof window !== 'undefined') window.addEventListener('load', hook);
  G.Undefeated = { N };
})();
