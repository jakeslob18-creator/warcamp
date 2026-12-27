// ===== WARCAMP — FOURFIST: a giant ape with two pairs of arms (Beasts, legendary, brawler) =====
// It goes on the knuckles of all four, the great pair before the slimmer one. From afar it heaves boulders as a cyclops does; it snatches up whoever is small enough, one
// in each fist, shakes them and knocks them together, hurls them at their friends or drives them all into the ground; now and then, and the more so when it is mobbed, it brings
// all four fists down at once; it leaps over the front line onto those behind it, as the giant ape does, and lands on all four; and when it has worked itself up it stoops, tears four lumps out of the land and hurls them all in one go (Stone Rain).
// Everything it needs is registered here (biomes, flavor, taming); it and what it throws are painted in js/eight/fourarm.js.
(() => {
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});
  // seconds: stooping and lifting (it comes loose at DIG), letting fly (at FLY), coming home. dm: a big thing's and a small one's damage, x attack x ability power (heft: times that to a great one); r: how wide they crash, push, stun: how far the small ones are thrown and how long they lie there.
  // roll: the great boulder of Tier 3. slam: damage, how wide, how often. far: the boulder from a distance
  const N = { dig: 0.34, up: 0.34, fly: 0.22, home: 0.42, dm: [0.48, 0.26], heft: 2, r: [27, 20], push: [60, 45], stun: [0.25, 0.15], again: 1, roll: { dm: [3.2, 0.45], r: 24, far: 190 }, far: { dm: 1, cd: [6, 5.5, 5] }, twice: [1.15, 1.2, 1.3], /* (into somebody too big to be lifted the second pair of fists goes as well: so much of the blow on top) */
    // leap: seconds between, how far (from, to), what its landing does (damage, seconds stunned), seconds of gathering itself and of getting up
    leap: { cd: [9, 8.5, 8], far: [34, 165], dm: 0.5, heft: 2.8, stun: 0.25, wind: 0.24, land: 0.34 },
    // slam: damage (heft: times that to a great one), seconds stunned, how wide, how often (seconds; mob: how much faster that runs with one, two, three and more round it; a great one counts for two)
    slam: { dm: 0.55, heft: 3.2, push: 80, stun: 0.35, r: [26, 31, 36], cd: [8, 7.5, 7], mob: [1, 1, 1.35, 1.8] },
    // grab: how many at once, how far past its usual reach, seconds between; shake: how long it shakes them. Each of the three ends to it: [seconds until it lands, seconds after], damage to those in its fists, seconds they lie stunned;
    // ring: what a smash does to everyone else round it. hurl: hit: what somebody thrown does to everyone where he comes down; far: how far it throws
    grab: { n: [2, 3, 4], reach: 24, cd: [3, 3.1, 3.3], t: [0.26, 0.26], shake: [0.8, 0.5], clap: { t: [0.3, 0.34], dm: 0.55, stun: 0.4 }, dash: { t: [0.38, 0.4], dm: 0.55, stun: 0.4, ring: 0.25 }, hurl: { t: [0.17, 0.13], dm: 0.3, stun: 0.4, hit: 0.35, far: 185 } } };

  G.UNITS.fourarm = { id: 'fourarm', name: 'Fourfist', tierNames: ['Fourfist', 'Elder Fourfist', 'Quarry King'], race: 'Beasts', cls: 'brawler', rarity: 'legendary', count: 1,
    hp: 435, atk: 34, armor: 25, tierMul: [0.8, 1.35, 2.5], range: 24, speed: 24, aspd: 1.4, cost: 6, sprite: 'fourarm', weapon: 'fists', body: 'biped', big: true, heavy: true, rad: [16, 17, 18], foot: [7, 'bare'], liftProps: true, passive: 'fourarm', grabP: 0.35, grabCd: 2.5, tameable: true, biomes: ['forest', 'caves', 'tundra'],
    ability: { id: 'stone_rain', mana: 62, name: 'Stone Rain', desc: 'Tears four chunks out of the land and hurls them all at once. Also leaps over the front line, grabs up to 2 smaller enemies at a time to hurl or smash them, and slams the ground with all four fists. Against nothing but flyers it leaps up, grabs one out of the sky and drags it to the ground.',
      up: ['T2: Hurls six chunks. Grabs up to 3 at a time.', 'T3: Grabs up to 4 at a time. Then heaves one enormous boulder that rolls on through the enemy ranks.'] } };

  // ---------- what the land gives (js/eight/fourarm.js ITEMS) ----------
  const LAND = { snow: 's', ice: 's', ash: 'l', magma: 'l', hell: 'l', throne: 'l' }, landOf = (api) => (api.T.ship ? 'd' : LAND[api.T.style] || 'g');
  const DUST = { g: '#8d8b8e', s: '#dff0f8', l: '#e2571c', d: '#b48048' }, SHARD = { g: ['#6f6e74', '#8d8b8e', '#53535b'], s: ['#bee6f2', '#dff0f8', '#8d8b8e'], l: ['#33282a', '#5c4a4a', '#e2571c'], d: ['#744a22', '#b48048', '#523216'] };
  const here = (v) => v && v.alive && !v.gone && !v.held && !v.swallowed && !(v.invis > 0), low = (api, v) => !api.flying(v) && !(v.z > 6);
  const light = (v) => !v.big && !v.heavy && !v.pin && !v.stunImm && !(v.card && v.card.boss) && !v.def.holeFight && !v.def.rooted && (v.wrad || v.rad) < 14;
  const pic = (land, i, T) => (G.Fourarm && G.Fourarm.picture ? G.Fourarm.picture(land, i, T) : null);
  // bits of it flying about where it comes down
  const shards = (api, x, y, n, land) => { const B = api.B, R = api.R, C = SHARD[land] || SHARD.g; if (!B.parts || B.parts.length > 1300) return; for (let i = 0; i < n; i++) B.parts.push({ k: 'gib', x: x + (R() - 0.5) * 8, y: y + (R() - 0.5) * 4, z: 2 + R() * 4, vx: (R() - 0.5) * 120, vy: (R() - 0.5) * 44, vz: 50 + R() * 90, life: 2.4, c: C[i % 3], w: 1 + (R() < 0.45 ? 1 : 0), h: 1 + (R() < 0.35 ? 1 : 0), g: 340, bounce: 1, dry: true }); };
  // everyone round a spot takes it: the small ones are knocked off their feet, the great ones only stagger, but take the whole weight of it (heft: so many times the damage). seen: who has had some of this volley already takes less
  function crash(api, u, x, y, r, dmg, o = {}) {
    for (const v of api.enemies(u)) { if (!here(v) || !low(api, v)) continue; const d = Math.hypot(v.x - x, (v.y - y) * 1.2); if (d > r + v.rad * 0.8) continue;
      const had = o.seen ? o.seen.get(v) || 0 : 0; if (o.seen) o.seen.set(v, had + 1); api.damage(u, v, dmg * (had ? N.again : 1) * (o.heft && !light(v) ? o.heft : 1), { knock: 0 }); if (!v.alive) continue;
      if (light(v)) { const a = Math.atan2(v.y - y, v.x - x), k = o.push || 60; v.vx += Math.cos(a) * k; v.vy += Math.sin(a) * k * 0.6; v.vz = Math.max(v.vz || 0, k * 1.1); v.z = Math.max(v.z || 0, 0.5); if (o.stun) api.stun(v, o.stun); } else if (!had && !(v.card && v.card.boss)) api.stun(v, o.big || 0.25); } }

  // ---------- STONE RAIN ----------
  // n places to throw at: first every enemy worth one of its own (the thickest knots before the rest), then the same again, a little to the side
  function marks(api, u, t, n) {
    const E = api.enemies(u).filter((v) => here(v) && api.dist(u, v) < 260), out = [], left = new Set(E), knot = (v) => E.filter((w) => w !== v && left.has(w) && !api.flying(w) && Math.hypot(w.x - v.x, w.y - v.y) < 26).length;
    while (out.length < n && left.size) { let b = null, bs = -1e9; for (const v of left) { const s = (api.flying(v) ? 0.4 : knot(v)) + (v === t ? 1.2 : 0) + (v.big ? 0.5 : 0) - api.dist(u, v) / 220; if (s > bs) { bs = s; b = v; } } out.push({ v: b, x: b.x, y: b.y }); left.delete(b); if (!api.flying(b)) for (const w of [...left]) if (!api.flying(w) && Math.hypot(w.x - b.x, w.y - b.y) < 15) left.delete(w); }
    const m = out.length; if (!m) return out; for (let i = 0; out.length < n; i++) { const q = out[i % m], a = i * 2.4 + 0.6; out.push({ v: q.v, x: q.v.x, y: q.v.y, ox: Math.cos(a) * 15, oy: Math.sin(a) * 9 }); } return out; }
  // where a thing leaves its hands: as the picture it stands in says (frame.load), else about over its head
  const from = (u, i) => { const e = u._e8, o = e && e.load && e.load[i], k = u.elderK || 1; return o ? { x: u.x + o[0] * (u._e8s || 1) * k, z: Math.max(8, -o[1] * k) } : { x: u.x + u.face * (i % 2 ? 14 : 4), z: u.spr.h * (i < 2 ? 1.5 : 1.15) }; };
  function loose(api, u, t, land) {
    const T = u.tier, n = T > 1 ? 6 : 4, L = marks(api, u, t, n), P = u.atk * (u.ap || 1), seen = new Map(), B = api.B; if (!L.length) return; // (the big ones, 0 1, go to the first two)
    L.forEach((q, i) => { const v = q.v, up = api.flying(v), big = i < 2, h = from(u, i), D = Math.hypot(v.x - h.x, v.y - u.y), sp = 170 + (i * 37) % 50, fl = Math.max(0.3, D / sp), dmg = P * N.dm[big ? 0 : 1], r = N.r[big ? 0 : 1], lead = v.pin ? 0 : 0.7, img = pic(land, i, T);
      const o = { kind: 'boulder', img, size: big ? 9 : 6, dmg, speed: D / fl, arc: 26 + D * 0.12 + (i * 13) % 20, spinR: 5 + (i * 3) % 5, dir: u.face, rot0: 0 };
      if (up) api.shoot(u, v, Object.assign(o, { chance: 0.85, poise: dmg * 1.7, knock: 40, onLand: (a, p, hit) => { if (!hit) crash(a, u, p.tx, p.ty, r * 0.8, dmg * 0.6, { seen }); shards(a, p.tx, p.ty, 6, land); } })); // (at a flyer: straight at it, and it may well fall out of the sky)
      else api.shoot(u, null, Object.assign(o, { aim: { x: v.x + (v.mvx || 0) * fl * lead + (q.ox || 0), y: v.y + (v.mvy || 0) * fl * lead + (q.oy || 0) }, onLand: (a, p) => { a.FX.ring(p.tx, p.ty, r, DUST[land]); a.FX.dust(p.tx, p.ty, big ? 16 : 9); if (a.T.crater && land !== 'd') a.T.crater(p.tx, p.ty, big ? 8 : 5); shards(a, p.tx, p.ty, big ? 14 : 8, land); a.S.play('thud'); if (big) { a.S.play('boom'); a.B.shake = Math.max(a.B.shake || 0, 5); } crash(a, u, p.tx, p.ty, r, dmg, { seen, push: N.push[big ? 0 : 1], stun: N.stun[big ? 0 : 1], heft: N.heft }); } }));
      const p = B.proj[B.proj.length - 1]; if (p && p.src === u && p.kind === 'boulder') { p.x = p.sx = h.x; p.z = p.sz = h.z; } });
    api.S.play('whoosh'); api.S.play('roar'); }
  // the one of Tier 3: it comes down before its feet and rolls on through them, straight ahead, until it breaks
  function boulder(api, u, t, land) {
    const B = api.B, h = from(u, 0), E = api.enemies(u).filter((v) => here(v) && low(api, v)), t0 = here(t) && low(api, t) ? t : api.nearest(u, E); let a = t0 ? Math.atan2(t0.y - u.y, t0.x - u.x) : u.face > 0 ? 0 : Math.PI;
    if (t0) { let best = -1; for (const v of E) { const b = Math.atan2(v.y - u.y, v.x - u.x), n = E.filter((w) => { const dx = w.x - u.x, dy = w.y - u.y, l = dx * Math.cos(b) + dy * Math.sin(b); return l > 0 && l < 230 && Math.abs(dy * Math.cos(b) - dx * Math.sin(b)) < 24 + w.rad * 0.5; }).reduce((s, w) => s + (w.big ? 1.6 : 1), 0); if (n > best) { best = n; a = b; } } } // (the line with most of them on it)
    u.face = Math.sign(Math.cos(a)) || u.face; const ca = Math.cos(a), sa = Math.sin(a), hit = new Set(), P = u.atk * (u.ap || 1), img = pic(land, 6, u.tier), R = img ? img.width / 2 : 20, X1 = api.T.wallX ? api.T.wallX - 4 : (api.T.W || 640) - 6, S = { x: h.x, y: u.y + 1, z: h.z, vz: -60, v: 135, go: 0, rot: 0, done: false, n: 0 };
    const pop = () => { S.done = true; api.FX.dust(S.x, S.y, 22); shards(api, S.x, S.y, 30, land); api.S.play('boom'); B.shake = Math.max(B.shake || 0, 4); };
    (B.tickers || (B.tickers = [])).push((dt) => { if (S.done) return false; dt = typeof dt === 'number' && dt > 0 && dt < 0.1 ? dt : 1 / 60; S.vz -= 700 * dt; S.z += S.vz * dt; const s = S.v * dt; S.x += ca * s; S.y += sa * s * 0.8; S.go += s; S.rot += s / R * Math.sign(ca || 1);
      if (S.z <= 0) { if (S.vz < -60) { api.FX.dust(S.x, S.y, 14); api.S.play('thud'); B.shake = Math.max(B.shake || 0, S.n++ ? 3 : 7); if (S.n === 1) { S.v = 175; if (api.T.crater && land !== 'd') api.T.crater(S.x, S.y, 10); api.FX.ring(S.x, S.y, 30, DUST[land]); } } S.z = 0; S.vz = S.vz < -60 ? -S.vz * 0.2 : 0; if (api.T.trample) api.T.trample(S.x, S.y, 9, 0.7); if (api.R() < dt * 26) api.FX.dust(S.x - ca * 12, S.y, 2); }
      if (S.z < 14) for (const v of api.enemies(u)) if (!hit.has(v) && here(v) && low(api, v) && Math.hypot(v.x - S.x, (v.y - S.y) * 1.2) < N.roll.r + v.rad * 0.7) { api.damage(u, v, P * N.roll.dm[hit.size ? 1 : 0], { knock: 0 }); hit.add(v); /* (the first one in its way takes the worst of it) */ shards(api, v.x, v.y, 5, land); api.S.play('thud'); if (!v.alive) continue; if (light(v)) { const sd = Math.sign((v.y - S.y) * ca - (v.x - S.x) * sa) || 1; v.vx += ca * 90 - sa * sd * 50; v.vy += sa * 60 + ca * sd * 50; v.vz = Math.max(v.vz || 0, 110); v.z = Math.max(v.z || 0, 1); api.stun(v, 0.7); } else { if (!(v.card && v.card.boss)) api.stun(v, 0.5); S.v *= 0.72; } } // (the great ones slow it down)
      S.v -= 28 * dt; if (S.go > N.roll.far || S.v < 40 || S.x < 4 || S.x > X1 || S.y < (api.T.Y0 || 20) - 6 || S.y > (api.T.Y1 || 260) + 8 || B.over) { pop(); return false; } return true; });
    (B.sortFx || (B.sortFx = [])).push({ get y() { return S.y; }, done: () => S.done, draw(c) { if (!img || !G.Props) return; G.Props.drawProj(c, { img, x: S.x, y: S.y, z: S.z + R * 0.86, t: 1, rot0: S.rot, spinR: 0.0001, dir: 1 }, S.x, S.y - S.z - R * 0.86); } });
    api.S.play('whoosh'); }
  AB.stone_rain = (api, u, t, tier) => {
    if (u.lift || u.throwA || !api.enemies(u).some((v) => here(v) && api.dist(u, v) < 260)) { u.mana = u.manaMax * 0.94; return; } // (its hands are full, or nobody near enough)
    const land = landOf(api), go = { n: 0 }, L1 = N.dig + N.up, F = L1 + N.fly, H1 = F + N.home, two = tier >= 3, S = H1 - 0.2, q = 0.8, /* (the second lift goes quicker: it is in the swing of it) */ dug = (big) => { const x = u.x + u.face * (big ? 30 : 26), y = u.y + 4; if (api.T.crater && land !== 'd') { api.T.crater(x, y, big ? 11 : 7); if (!big) api.T.crater(x - u.face * 8, y - 8, 6); } if (api.FX.clods && land !== 'd') api.FX.clods(x, y, big ? 20 : 14, api.T.dirtCol ? api.T.dirtCol() : null); api.FX.dust(x, y, big ? 16 : 11); api.S.play('thud'); api.B.shake = Math.max(api.B.shake || 0, big ? 5 : 3); };
    const mark = () => (here(u.tgt) ? u.tgt : here(t) ? t : api.nearest(u, api.enemies(u).filter(here)));
    // [when, what]: first the stooping, then the throw; with Tier 3 all of it once more for the great one
    const plan = [[N.dig, () => dug()], [L1, () => api.aoe(u, 'hurl' + land, N.fly, N.home)], [F, () => { api.aoeLand(u, 'hurl' + land, N.home); loose(api, u, mark(), land); }]];
    if (two) plan.push([S, () => { api.aoe(u, 'heave' + land, N.dig * q, N.up * q); api.S.play('roar'); }], [S + N.dig * q, () => dug(1)], [S + L1 * q, () => api.aoe(u, 'roll' + land, N.fly * q, N.home)], [S + F * q, () => { api.aoeLand(u, 'roll' + land, N.home); boulder(api, u, mark(), land); }]);
    u.pend = null; u.atkVar = null; { const m = mark(); if (m) api.faceTo(u, m.x); } api.aoe(u, 'quarry' + land, N.dig, N.up); api.S.play('roar'); if (pic(land, 0, tier)) for (let i = 1; i < (two ? 7 : tier > 1 ? 6 : 4); i++) pic(land, i, tier); // (what it will throw is painted while it stoops)
    api.channel(u, (two ? S + F * q + N.home : H1) - 0.08, (a, u, dt, el) => { const m = mark(); if (m && go.n < plan.length && !(go.n >= 3 && el < S)) a.faceTo(u, m.x); while (go.n < plan.length && el >= plan[go.n][0]) plan[go.n++][1](); }); if (u.channel) u.channel.foot = true; };

  // ---------- one in each fist ----------
  // M (u.grab) is the whole of it: list: those it has, each { by, v, many: M, i: the fist (0 right, 1 left, 2 and 3 the lower pair) } (his v.held); ph: 'reach' | 'hold' | what it does with them | 'home';
  // look, q: the move its picture shows and how far through (js/eight/fourarm.js STEPS). js/battle.js calls tick (its turn), at (where one of them is) and lose (one of them has got away);
  // js/props.js asks whether one of them is drawn in its fist (shown) and has them drawn (hang). Whoever it holds lets go of by himself once u.grab is another or it is stunned (heldTick)
  const FIST = [[42, 60], [36, 84], [22, 32], [40, 30]]; // (about where each is held, ahead and up: for a fight nobody is watching)
  const fit = (api, u, v, more = 0) => here(v) && low(api, v) && v.team !== u.team && !v.pin && !v.snatch && !v.fall && !v.coiled && api.preyFor(u, v) && api.gap(u, v) < u.range + u.rad + v.rad + N.grab.reach + more;
  const fistAt = (u, i) => { const e = u._e8, f = e && e.fists && e.fists[i], k = (u.elderK || 1); return f ? [f[0] * (u._e8s || 1) * k, -f[1] * k] : [FIST[i][0] * u.face, FIST[i][1]]; };
  const letGo = (g) => { g.many.lose(g); if (g.v.held === g) g.v.held = null; }, drop = (g) => { const v = g.v; letGo(g); if (v.alive && !v.gone && !v.swallowed) { v.z = Math.max(v.z || 0, 1); v.vz = 30; v.vx = 0; v.stun = Math.max(v.stun || 0, 0.4); } };
  // who is worth throwing somebody at, the best first: those who shoot, cast and mend from behind, then knots
  function marksFor(api, u, M) { const E = api.enemies(u).filter((w) => here(w) && low(api, w)), out = []; for (const w of E) { const d = api.dist(u, w); if (d < u.rad + w.rad + 26 || d > N.grab.hurl.far) continue; const c = E.filter((o) => o !== w && Math.hypot(o.x - w.x, o.y - w.y) < 22 + o.rad).length; out.push({ w, s: (api.rngd(w) || w.def.kite || w.def.heal ? 2.4 : 0) + Math.min(4, c) * 0.55 - d / 260 }); } return out.sort((a, b) => b.s - a.s); }
  function plan(api, u, M) { const n = M.list.length, L = marksFor(api, u, M), good = L.filter((q) => q.s > 0.9).length, near = api.enemies(u).filter((v) => here(v) && low(api, v) && api.gap(u, v) < slamR(u) + v.rad * 0.6).length, r = () => 0.6 + api.R() * 0.8;
    const W = [['hurl', good ? (1.1 + Math.min(n, good) * 0.6) * r() : 0], ['dash', (0.7 + near * 0.55) * r()], ['clap', n > 1 ? 1.5 * r() : 0]]; W.sort((a, b) => b[1] - a[1]); return W[0][0]; }
  const go = (u, M, ph, look) => { M.ph = ph; M.look = look; M.t = 0; M.q = 0; M.done = false; };
  const LOOKS = { hurl: ['fling0', 'fling1'], dash: ['dash'], clap: ['clap'] }, soon = (u, l) => { if (G.Fourarm.ahead) G.Fourarm.ahead(u, l); };
  // somebody thrown comes down among his friends: they take it too
  function comesDown(api, u, v) { const B = api.B, D = u.atk * (u.ap || 1) * N.grab.hurl.hit; let t = 0; (B.tickers || (B.tickers = [])).push((dt) => { t += typeof dt === 'number' && dt > 0 && dt < 0.1 ? dt : 1 / 60; if (!v.alive || v.gone || v.held || v.swallowed || t > 3) return false; if (v.z > 0 || v.vz > 0) return true;
      api.FX.ring(v.x, v.y, 18 + v.rad, '#e0cfa8'); api.FX.dust(v.x, v.y, 14); api.S.play('thud'); B.shake = Math.max(B.shake || 0, 4); api.stun(v, N.grab.hurl.stun); for (const w of B.units) if (w !== v && w.team === v.team && w.team !== u.team && here(w) && low(api, w) && api.dist(v, w) < 12 + v.rad + w.rad) { api.damage(u, w, D * (light(w) ? 1 : 1.5), { knock: 30 }); if (w.alive) api.stun(w, 0.2); } return false; }); }
  function seize(api, u) {
    const T = u.tier, C = api.enemies(u).filter((v) => fit(api, u, v)); if (!C.length || (C.length < 2 && C[0] === u.tgt)) return false; // (just the one before it: that goes with an ordinary blow, js/battle.js startGrab)
    const M = { by: u, list: [], face: u.face, last: api.B.time, n: N.grab.n[T - 1], at0: { x: 0, y: 0, alive: true } }; M.many = M;
    // the nearest, but those before it rather than those behind its back
    const th = u._mo && u._mo.th != null ? u._mo.th : u.face > 0 ? 0 : Math.PI, back = (v) => (1 - Math.cos(Math.atan2(v.y - u.y, v.x - u.x) - th)) * 12, pick = () => api.enemies(u).filter((v) => fit(api, u, v, 8)).sort((a, b) => api.dist(u, a) + back(a) - api.dist(u, b) - back(b)).slice(0, M.n);
    const face = (x, y) => { M.at0.x = x; M.at0.y = y; u._look = M.at0; if (Math.abs(x - u.x) > 2) M.face = Math.sign(x - u.x); }, mid = (L) => face(L.reduce((a, v) => a + v.x, 0) / L.length, L.reduce((a, v) => a + v.y, 0) / L.length);
    M.lose = (g) => { const i = M.list.indexOf(g); if (i >= 0) M.list.splice(i, 1); };
    M.shown = (g) => !!(u.alive && u.grab === M && M.list.includes(g) && u.spr && u._e8 && u._e8.fists);
    M.hang = (uu, fr, o, time) => (G.Fourarm.hang ? G.Fourarm.hang(uu, fr, o, time) : null);
    M.at = (g) => { const v = g.v, p = fistAt(u, g.i), e = Math.min(1, (api.B.time - g.t) / 0.1), z = Math.max(0, p[1] - (v.spr ? v.spr.h : 20) * 0.55); g.x = g.x0 + (p[0] - g.x0) * e; g.z = z * e; g.face = M.face; };
    const end = () => { for (const g of M.list.slice()) drop(g); u.grab = null; u._look = null; u._own = 0; u.swing = 0; u.aoe = null; u._gc = N.grab.cd[T - 1] * (0.85 + api.R() * 0.3); u.grabCD = Math.max(u.grabCD || 0, 1.5); }; M.end = end;
    const P = (dm) => u.atk * (u.ap || 1) * dm, charge = () => api.manaHit(u), B = api.B;
    // out of its fist and on his own again, from where it held him
    const free = (g) => { const v = g.v, p = fistAt(u, g.i); letGo(g); v.x = u.x + p[0]; v.y = u.y + 0.6 + (g.i % 2 ? -1 : 1) * 2; v.z = Math.max(1, p[1] - (v.spr ? v.spr.h : 20) * 0.5); v.vx = v.vy = v.vz = 0; return v; };
    const seizeAll = () => { const L = pick(); if (!L.length) return false; const rt = [-Math.sin(th), Math.cos(th)], side = (v) => (v.x - u.x) * rt[0] + (v.y - u.y) * rt[1]; // the bigger ones for the great fists; of each pair the one on its right goes to the right
      L.sort((a, b) => b.spr.h - a.spr.h); const S = [L.slice(0, 2).sort((a, b) => side(b) - side(a)), L.slice(2, 4).sort((a, b) => side(b) - side(a))]; S.forEach((q, j) => q.forEach((v, k) => { const i = j * 2 + (q.length === 1 ? (j === 0 && side(v) < 0 ? 1 : 0) : k);
        const g = { by: u, v, many: M, i, t: B.time, x0: v.x - u.x, y0: v.y - u.y, x: v.x - u.x, z: 0, face: M.face, a: 0, av: 0 }; M.list.push(g); v.held = g; v.pend = null; v.channel = null; v.swing = 0; v.vx = v.vy = v.vz = 0; v.throwA = null; v.lift = null; }));
      api.S.play('hit'); api.S.play('roar'); api.text(u.x, u.y - u.spr.h - 16, M.list.length > 1 ? 'GRABBED ' + M.list.length + '!' : 'GRABBED!', '#ffb070', 0.9 + M.list.length * 0.08); return true; };
    const DO = {
      // knocked together: each of them hits the other (one alone in his pair: the empty fist)
      clap() { const L = M.list.slice(); B.shake = Math.max(B.shake || 0, 6); api.S.play('crit'); api.S.play('thud'); for (const g of L) { const sd = g.i % 2 ? -1 : 1, v = free(g); v.x = u.x + u.face * (u.rad + 16) + sd * 2; api.FX.sparks && api.FX.sparks(v.x, v.y, v.z + v.spr.h * 0.6, 4); api.damage(u, v, P(N.grab.clap.dm), { knock: 0 }); if (!v.alive) continue; v.z = Math.max(v.z, 4); v.vz = 26; v.vx = sd * 26; v.vy = sd * 14; api.stun(v, N.grab.clap.stun); } charge(); },
      // driven into the ground on every side of it
      dash() { const L = M.list.slice(), x0 = u.x + u.face * u.rad * 0.9, r = slamR(u); B.shake = Math.max(B.shake || 0, 9); api.S.play('boom'); if (api.T.trample) api.T.trample(u.x, u.y, r * 0.8, 0.8); api.FX.ring(u.x, u.y, r, '#e8d6a8'); api.FX.dust(x0, u.y + 2, 24); const held = new Set(L.map((g) => g.v));
        for (const g of L) { const v = free(g), sd = g.i % 2 ? -1 : 1; v.x = u.x + u.face * (u.rad * 0.7 + (g.i < 2 ? 22 : 12)) ; v.y = u.y + sd * (g.i < 2 ? 13 : 5) + 1; v.z = 0; if (api.T.crater) api.T.crater(v.x, v.y, 7); api.FX.dust(v.x, v.y, 12); api.damage(u, v, P(N.grab.dash.dm), { knock: 0 }); if (v.alive) { v.z = 1; v.vz = 70; v.vx = u.face * 14; v.vy = sd * 16; api.stun(v, N.grab.dash.stun); } }
        for (const v of api.enemies(u)) if (!held.has(v) && here(v) && low(api, v) && api.gap(u, v) < r + v.rad * 0.8) { api.damage(u, v, P(N.grab.dash.ring), { knock: 0 }); if (v.alive && light(v)) { const a = Math.atan2(v.y - u.y, v.x - u.x); v.vx += Math.cos(a) * 60; v.vy += Math.sin(a) * 36; v.vz = Math.max(v.vz || 0, 80); v.z = Math.max(v.z || 0, 0.5); api.stun(v, 0.4); } } charge(); },
      // one after another, each at somebody else as long as there are enough of them
      hurl(g) { const v = free(g), w = M.to && here(M.to) ? M.to : null, tx = w ? w.x : u.x + u.face * 90, ty = w ? w.y : u.y, d = Math.hypot(tx - v.x, ty - v.y), vz = 60 + Math.min(50, d * 0.28), tf = (vz + Math.sqrt(vz * vz + 640 * v.z)) / 320; v.vz = vz; v.vx = (tx - v.x) / tf; v.vy = (ty - v.y) / tf; v.stun = Math.max(v.stun || 0, 0.1); api.S.play('swish'); api.damage(u, v, P(N.grab.hurl.dm), { knock: 0 }); if (v.alive) comesDown(api, u, v); if (M.list.length % 2 === 0) charge(); } };
    const next = () => { const g = M.list.sort((a, b) => a.i - b.i)[0]; if (!g) { go(u, M, 'home', 'home'); return; } const L = marksFor(api, u, M), w = (L.find((q) => !M.hit.has(q.w)) || L[0] || {}).w || api.nearest(u, api.enemies(u).filter((q) => here(q) && low(api, q))); M.to = w || null; if (w) { M.hit.add(w); face(w.x, w.y); } M.g = g; go(u, M, 'hurl', 'fling' + g.i); };
    M.tick = (uu, m, dt) => { const now = B.time; if (now - M.last > 0.2 || u.stun > 0) { end(); return; } M.last = now; M.t += dt; u.face = M.face; u.atkT = Math.max(u.atkT, 0.35); u.swing = 0.12; u.aoe = null; u.swingKind = 'melee'; u._own = 1; u.moving = false;
      for (const g of M.list.slice()) { const v = g.v; if (!v.alive || v.held !== g || v.gone || v.swallowed) { letGo(g); continue; } if (v.team === u.team || v.big || v.heavy) { drop(g); continue; } if (api.R() < dt * 2.5) api.FX.blood(v.x, v.y, v.z + v.spr.h * 0.4, 2, M.face, v); }
      const span = (t) => { M.q = M.t < t[0] ? 0.5 * M.t / t[0] : Math.min(0.999, 0.5 + 0.5 * (M.t - t[0]) / t[1]); return M.t >= t[0] + t[1]; };
      if (M.ph === 'reach') { const over = span(N.grab.t); if (!M.done && M.t >= N.grab.t[0]) { M.done = true; if (!seizeAll()) { end(); u._gc = 1.2; return; } M.next = plan(api, u, M); soon(u, LOOKS[M.next]); } if (over) go(u, M, M.list.length ? 'hold' : 'home', M.list.length ? 'clutch' : 'home'); if (M.ph === 'hold') M.for = N.grab.shake[0] + api.R() * N.grab.shake[1]; }
      else if (!M.list.length && !M.done && M.ph !== 'home') go(u, M, 'home', 'home'); // (they have all got away, or died of it)
      else if (M.ph === 'hold') { M.q = (M.t / 0.46) % 1; if (M.t >= M.for) { if (M.next === 'clap' && M.list.length < 2) M.next = 'dash'; if (M.next === 'hurl') { M.hit = new Set(); next(); } else go(u, M, M.next, M.next); } }
      else if (M.ph === 'home') { M.q = Math.min(0.999, M.t / 0.24); if (M.t >= 0.24) end(); }
      else { const D = N.grab[M.ph], over = span(D.t); if (!M.done && M.t >= D.t[0]) { M.done = true; if (M.ph === 'hurl') { if (M.list.includes(M.g)) DO.hurl(M.g); } else DO[M.ph](); } if (over) { if (M.ph === 'hurl') next(); else end(); } } };
    u.pend = null; u.atkVar = null; u.grab = M; go(u, M, 'reach', 'snatch'); mid(pick().concat(C).slice(0, Math.min(M.n, C.length))); soon(u, ['snatch', 'clutch']); return true; }

  // ---------- the leap ----------
  // u.bound { ph: 'crouch' | 'air' | 'land', t, look, q }: what its picture shows (as M above). Whom at: those who shoot, cast or mend from behind, and knots; with nobody before its fists, whoever comes next
  function leapAt(api, u) { const [d0, d1] = N.leap.far, E = api.enemies(u).filter((v) => here(v) && low(api, v)), reach = (v) => u.range + u.rad + v.rad, busy = E.some((v) => api.dist(u, v) < reach(v) + 4); let b = null, bs = busy ? 1.5 : -1;
    for (const v of E) { const d = api.dist(u, v); if (d < reach(v) + d0 || d > d1 + v.rad) continue; const c = E.filter((o) => o !== v && Math.hypot(o.x - v.x, o.y - v.y) < 30 + o.rad).length, s = (api.rngd(v) || v.def.kite || v.def.heal ? 1.9 : 0) + Math.min(4, c) * 0.45 - d / 300; if (s > bs) { bs = s; b = v; } } return b || (E.length ? null : api.skyPrey(u, d1)); } // (nobody on the ground: up at a flyer, and down with it: js/battle.js skyLeap)
  function leap(api, u, v) {
    const L = N.leap, B = api.B, Q = (u.bound = { ph: 'crouch', t: 0, look: 'crouch', q: 0 }), to = (ph, look) => { Q.ph = ph; Q.look = look; Q.t = 0; Q.q = 0; }; u.pend = null; u.atkVar = null; u.swing = 0; u._lp = L.cd[u.tier - 1] * (0.9 + api.R() * 0.3); api.faceTo(u, v.x); api.S.play('roar'); if (G.Fourarm.ahead) G.Fourarm.ahead(u, ['crouch', 'bound', 'land']);
    api.channel(u, 9, (a, u, dt, el) => { const c = u.channel; u.swing = 0.12; u.aoe = null; u._own = 1; Q.t += dt; if (here(v)) a.faceTo(u, v.x);
      if (Q.ph === 'crouch') { Q.q = Math.min(0.999, Q.t / L.wind); if (Q.t < L.wind) return; const w = here(v) && low(a, v) && a.dist(u, v) < L.far[1] + 30 ? v : leapAt(a, u);
        if (w && a.flying(w)) { Q.air = a.skyLeap(u, w); u.retarget = 0.5; to('air', 'bound'); a.FX.dust(u.x, u.y, 14); if (a.FX.clods) a.FX.clods(u.x, u.y, 8, a.T.dirtCol ? a.T.dirtCol() : null); a.S.play('whoosh'); return; } if (!w) { u.bound = null; u._own = 0; u.swing = 0; c.t = 0; u._lp = 1.5; return; } // (its mark is gone, and nobody else worth it)
        const D = Math.hypot(w.x - u.x, w.y - u.y) || 1, vz = Math.min(137, 104 + D * 0.2), air = 2 * vz / 320, x = w.x + (w.mvx || 0) * air * 0.5, y = w.y + (w.mvy || 0) * air * 0.5, d = Math.hypot(x - u.x, y - u.y) || 1, go = Math.max(0, d - (u.rad + w.rad) * 0.75) / d; // (comes down just before him)
        u.vx = (x - u.x) * go / air; u.vy = (y - u.y) * go / air; u.z = 1; u.vz = vz; u.tgt = w; u.retarget = 0.5; u.face = Math.sign(x - u.x) || u.face; Q.air = air; to('air', 'bound'); a.FX.dust(u.x, u.y, 14); if (a.FX.clods) a.FX.clods(u.x, u.y, 8, a.T.dirtCol ? a.T.dirtCol() : null); a.S.play('whoosh'); if (a.T.trample) a.T.trample(u.x, u.y, 12, 0.8); return; }
      if (Q.ph === 'air') { to('land', 'land'); const r = slamR(u); B.shake = Math.max(B.shake || 0, 9); if (a.T.crater) a.T.crater(u.x + u.face * 8, u.y + 2, 13); if (a.T.trample) a.T.trample(u.x, u.y, r * 0.8, 0.8); if (a.T.knockTreesNear) a.T.knockTreesNear(u.x, u.y, r * 0.8); a.FX.ring(u.x, u.y, r, '#e8d6a8'); a.FX.dust(u.x, u.y, 30); a.S.play('boom');
        crash(a, u, u.x, u.y, r, u.atk * (u.ap || 1) * L.dm, { push: 46, stun: L.stun, big: 0.35, heft: L.heft }); u._gc = Math.min(u._gc, 0); u._sl = Math.max(u._sl, 2.5); return; } // (and whoever is still lying there it takes up)
      Q.q = Math.min(0.999, Q.t / L.land); if (Q.t >= L.land) { u.bound = null; u._own = 0; u.swing = 0; c.t = 0; } }); u.channel.foot = true; Q.ch = u.channel; }

  // ---------- a boulder from afar, four fists on the ground ----------
  const slamR = (u) => u.rad + N.slam.r[u.tier - 1];
  function slam(api, u) {
    let done = false; const hit = 0.42, r = slamR(u); u.pend = null; api.aoe(u, 'slam', hit, 0.4); api.S.play('roar');
    api.channel(u, hit + 0.3, (a, u, dt, el) => { if (done || el < hit) return; done = true; a.aoeLand(u, 'slam', 0.4); const x = u.x + u.face * u.rad * 0.9, y = u.y + 2; a.B.shake = Math.max(a.B.shake || 0, 9); if (a.T.crater) { a.T.crater(x, y, 12); a.T.trample(u.x, u.y, r * 0.8, 0.8); } if (a.T.knockTreesNear) a.T.knockTreesNear(u.x, u.y, r * 0.8); a.FX.ring(u.x, u.y, r, '#e8d6a8'); a.FX.ring(x, y, r * 0.55, '#fff4d8'); a.FX.dust(x, y, 30); if (a.FX.clods) a.FX.clods(x, y, 12, a.T.dirtCol ? a.T.dirtCol() : null); a.S.play('boom'); crash(a, u, u.x, u.y, r, u.atk * (u.ap || 1) * N.slam.dm, { push: N.slam.push, stun: N.slam.stun, big: 0.35, heft: N.slam.heft }); }); if (u.channel) u.channel.foot = true; }
  PS.fourarm = {
    onHit(api, u, t) { if (t && t.alive && !light(t) && !api.flying(t)) api.damage(u, t, u.atk * N.twice[u.tier - 1], { knock: 0 }); },
    onStart(api, u) { u._ft = 1.6 + api.R() * 1.6; u._sl = 3 + api.R() * 2.5; u._gc = 0.4 + api.R() * 0.8; u._lp = 1 + api.R() * 1.5; u.bound = null; u.clubCd = 1e9; }, // (never a tree for a club: it has fists to spare)
    onTick(api, u, dt) {
      if (u.grab && u.grab.many && ((u.stun || 0) > 0 || u.charm || (u.z || 0) > 3 || (u.status && u.status.frozen > 0))) u.grab.end(); // (stopped in the middle of it: it lets them all go)
      { const Q = u.bound; if (Q) { if (Q.ph === 'air' && u.z > 0) { Q.t += dt; Q.q = Math.min(0.999, Q.t / Q.air); } if (!(u.z > 0) && (u.channel !== Q.ch || u.stun > 0 || u.status.frozen > 0)) { if (u.channel === Q.ch) u.channel = null; u.bound = null; u._own = 0; u.swing = 0; } } } // (stunned in the air it comes down all the same, but without the blow)
      const S = N.slam, r = slamR(u); u._lp -= dt; u._ft -= dt; u._gc -= dt; if (!(u._sl > 0) || (u._slT = (u._slT || 0) - dt) <= 0) { u._slT = 0.25; u._near = api.enemies(u).filter((v) => here(v) && low(api, v) && api.gap(u, v) < r + v.rad * 0.5).reduce((n, v) => n + (light(v) ? 1 : 2), 0); } u._sl -= dt * S.mob[Math.min(3, u._near || 0)]; if (u.channel || u.throwA || u.lift || u.grab || u.pend || u.held || (u.stun || 0) > 0 || (u.z || 0) > 1 || (u.status && u.status.frozen > 0) || u.charm && u.charm.idle) return;
      if (u._gc <= 0 && !u.charm && !(u.swing > 0.03) && !u.aoe) { if (seize(api, u)) return; u._gc = 0.3; }
      if (u._lp <= 0 && !u.charm && !(u.swing > 0.03)) { const v = leapAt(api, u); if (v) { leap(api, u, v); return; } u._lp = 0.4; }
      if (u._sl <= 0 && !(u.swing > 0.03)) { if (u._near > 0) { u._sl = S.cd[u.tier - 1] + api.R(); slam(api, u); return; } u._sl = 0.3; }
      if (u._ft > 0 || !here(u.tgt) || api.flying(u.tgt)) return; const d = api.dist(u, u.tgt); if (d < u.range + u.rad + u.tgt.rad + 22 || d > 260) { u._ft = 0.4; return; } // (only at one its fists are nowhere near)
      u._ft = N.far.cd[u.tier - 1] + api.R() * 2; const P = u.atk * (u.ap || 1) * N.far.dm, land = landOf(api);
      api.throwAct(u, u.tgt, { kind: 'boulder', dmg: P, chance: 0.9, knock: 70, poise: P, speed: 160, arc: 40, spinR: 6, onLand: (a, p, hit) => { a.FX.dust(p.tx, p.ty, 12); if (a.T.crater && land !== 'd') a.T.crater(p.tx, p.ty, 8); shards(a, p.tx, p.ty, 10, land); a.B.shake = Math.max(a.B.shake || 0, 3); if (p.tz > 24 && hit) return; for (const v of a.enemies(u)) if (v !== (hit ? p.tgt : null) && here(v) && low(a, v) && Math.hypot(v.x - p.tx, (v.y - p.ty) * 1.2) < 18 + v.rad * 0.6) a.damage(u, v, P * 0.5, { knock: 40 }); } }, { style: 'scoop', any: true, range: 290 }); if (u.throwA) { const im = pic(land, 0, u.tier); if (im) u.throwA.img = im; } }, // (the lump in its hands and in the air is of the land's own rock)
  };

  // ---------- where it turns up, what is said of it, how strong it is as the leader of a den ----------
  const hook = () => { const F = G.FLAVOR && G.FLAVOR.u; if (F && !F.fourarm) F.fourarm = 'It can clap for itself and still hit you twice.'; const H = G.BIOME_THEME; if (H) for (const b of G.UNITS.fourarm.biomes) if (H[b] && H[b].home && H[b].home.add) H[b].home.add('fourarm'); const D = G.BEAST_DEN; if (D && D.alpha && D.alpha.fourarm == null) D.alpha.fourarm = 1; };
  if (typeof window !== 'undefined') window.addEventListener('load', hook);
  G.Fourarm = Object.assign(G.Fourarm || {}, { N });
})();
