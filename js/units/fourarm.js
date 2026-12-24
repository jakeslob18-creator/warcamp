// ===== WARCAMP — FOURFIST: a giant ape with two pairs of arms (Beasts, legendary, brawler) =====
// It walks on the knuckles of the great upper pair and keeps the lower one busy. From afar it heaves boulders as a cyclops does; mobbed, it brings all four
// fists down at once; and when it has worked itself up it stoops, tears four lumps out of the land and hurls them all in one go (Stone Rain).
// Everything it needs is registered here (biomes, flavor, taming); it and what it throws are painted in js/eight/fourarm.js.
(() => {
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});
  // seconds: stooping and lifting (it comes loose at DIG), letting fly (at FLY), coming home. dm: a big thing's and a small one's damage, x attack x ability power; r: how wide they crash.
  // roll: the great boulder of Tier 3. slam: damage, how wide, how often. far: the boulder from a distance
  const N = { dig: 0.34, up: 0.34, fly: 0.22, home: 0.42, dm: [0.75, 0.4], r: [27, 20], again: 1, roll: { dm: [2.4, 0.8], r: 24, far: 190 }, slam: { dm: 0.62, r: [26, 31, 36], cd: [8, 7.5, 7], min: 3 }, far: { dm: 1, cd: [6, 5.5, 5] } };

  G.UNITS.fourarm = { id: 'fourarm', name: 'Fourfist', tierNames: ['Fourfist', 'Elder Fourfist', 'Quarry King'], race: 'Beasts', cls: 'brawler', rarity: 'legendary', count: 1,
    hp: 440, atk: 33, armor: 25, tierMul: [0.87, 1.46, 2.62], range: 24, speed: 24, aspd: 1.4, cost: 6, sprite: 'fourarm', weapon: 'fists', body: 'biped', big: true, heavy: true, rad: [16, 17, 18], foot: [7, 'bare'], liftProps: true, passive: 'fourarm', tameable: true, biomes: ['forest', 'caves', 'tundra'],
    ability: { id: 'stone_rain', mana: 62, name: 'Stone Rain', desc: 'Tears four chunks out of the land, one with each hand, and hurls them all at once. Each crushes a small area. Also throws boulders from afar, and slams all four fists down when surrounded.',
      up: ['T2: Hurls six chunks.', 'T3: Then heaves one enormous boulder that rolls on through the enemy ranks.'] } };

  // ---------- what the land gives (js/eight/fourarm.js ITEMS) ----------
  const LAND = { snow: 's', ice: 's', ash: 'l', magma: 'l', hell: 'l', throne: 'l' }, landOf = (api) => (api.T.ship ? 'd' : LAND[api.T.style] || 'g');
  const DUST = { g: '#8d8b8e', s: '#dff0f8', l: '#e2571c', d: '#b48048' }, SHARD = { g: ['#6f6e74', '#8d8b8e', '#53535b'], s: ['#bee6f2', '#dff0f8', '#8d8b8e'], l: ['#33282a', '#5c4a4a', '#e2571c'], d: ['#744a22', '#b48048', '#523216'] };
  const here = (v) => v && v.alive && !v.gone && !v.held && !v.swallowed && !(v.invis > 0), low = (api, v) => !api.flying(v) && !(v.z > 6);
  const light = (v) => !v.big && !v.heavy && !v.pin && !v.stunImm && !(v.card && v.card.boss) && !v.def.holeFight && !v.def.rooted && (v.wrad || v.rad) < 14;
  const pic = (land, i, T) => (G.Fourarm && G.Fourarm.picture ? G.Fourarm.picture(land, i, T) : null);
  // bits of it flying about where it comes down
  const shards = (api, x, y, n, land) => { const B = api.B, R = api.R, C = SHARD[land] || SHARD.g; if (!B.parts || B.parts.length > 1300) return; for (let i = 0; i < n; i++) B.parts.push({ k: 'gib', x: x + (R() - 0.5) * 8, y: y + (R() - 0.5) * 4, z: 2 + R() * 4, vx: (R() - 0.5) * 120, vy: (R() - 0.5) * 44, vz: 50 + R() * 90, life: 2.4, c: C[i % 3], w: 1 + (R() < 0.45 ? 1 : 0), h: 1 + (R() < 0.35 ? 1 : 0), g: 340, bounce: 1, dry: true }); };
  // everyone round a spot takes it: the small ones are knocked off their feet, the great ones only stagger. seen: who has had some of this volley already takes less
  function crash(api, u, x, y, r, dmg, o = {}) {
    for (const v of api.enemies(u)) { if (!here(v) || !low(api, v)) continue; const d = Math.hypot(v.x - x, (v.y - y) * 1.2); if (d > r + v.rad * 0.8) continue;
      const had = o.seen ? o.seen.get(v) || 0 : 0; if (o.seen) o.seen.set(v, had + 1); api.damage(u, v, dmg * (had ? N.again : 1), { knock: 0 }); if (!v.alive) continue;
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
      else api.shoot(u, null, Object.assign(o, { aim: { x: v.x + (v.mvx || 0) * fl * lead + (q.ox || 0), y: v.y + (v.mvy || 0) * fl * lead + (q.oy || 0) }, onLand: (a, p) => { a.FX.ring(p.tx, p.ty, r, DUST[land]); a.FX.dust(p.tx, p.ty, big ? 16 : 9); if (a.T.crater && land !== 'd') a.T.crater(p.tx, p.ty, big ? 8 : 5); shards(a, p.tx, p.ty, big ? 14 : 8, land); a.S.play('thud'); if (big) { a.S.play('boom'); a.B.shake = Math.max(a.B.shake || 0, 5); } crash(a, u, p.tx, p.ty, r, dmg, { seen, push: big ? 80 : 55, stun: big ? 0.5 : 0.3 }); } }));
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

  // ---------- a boulder from afar, four fists when it is mobbed ----------
  const slamR = (u) => u.rad + N.slam.r[u.tier - 1];
  function slam(api, u) {
    let done = false; const hit = 0.42, r = slamR(u); u.pend = null; api.aoe(u, 'slam', hit, 0.4); api.S.play('roar');
    api.channel(u, hit + 0.3, (a, u, dt, el) => { if (done || el < hit) return; done = true; a.aoeLand(u, 'slam', 0.4); const x = u.x + u.face * u.rad * 0.9, y = u.y + 2; a.B.shake = Math.max(a.B.shake || 0, 9); if (a.T.crater) { a.T.crater(x, y, 12); a.T.trample(u.x, u.y, r * 0.8, 0.8); } if (a.T.knockTreesNear) a.T.knockTreesNear(u.x, u.y, r * 0.8); a.FX.ring(u.x, u.y, r, '#e8d6a8'); a.FX.ring(x, y, r * 0.55, '#fff4d8'); a.FX.dust(x, y, 30); if (a.FX.clods) a.FX.clods(x, y, 12, a.T.dirtCol ? a.T.dirtCol() : null); a.S.play('boom'); crash(a, u, u.x, u.y, r, u.atk * (u.ap || 1) * N.slam.dm, { push: 100, stun: 0.7, big: 0.35 }); }); if (u.channel) u.channel.foot = true; }
  PS.fourarm = {
    onStart(api, u) { u._ft = 1.6 + api.R() * 1.6; u._sl = 2.5 + api.R() * 2; u.clubCd = 1e9; }, // (never a tree for a club: it has fists to spare)
    onTick(api, u, dt) {
      u._ft -= dt; u._sl -= dt; if (u.channel || u.throwA || u.lift || u.grab || u.pend || u.held || (u.stun || 0) > 0 || (u.z || 0) > 1 || (u.status && u.status.frozen > 0) || u.charm && u.charm.idle) return;
      if (u._sl <= 0) { const r = slamR(u), n = api.enemies(u).filter((v) => here(v) && low(api, v) && api.dist(u, v) < r + v.rad * 0.5).length; if (n >= N.slam.min) { u._sl = N.slam.cd[u.tier - 1] + api.R(); slam(api, u); return; } u._sl = 0.3; }
      if (u._ft > 0 || !here(u.tgt) || api.flying(u.tgt)) return; const d = api.dist(u, u.tgt); if (d < u.range + u.rad + u.tgt.rad + 22 || d > 260) { u._ft = 0.4; return; } // (only at one its fists are nowhere near)
      u._ft = N.far.cd[u.tier - 1] + api.R() * 2; const P = u.atk * (u.ap || 1) * N.far.dm, land = landOf(api);
      api.throwAct(u, u.tgt, { kind: 'boulder', dmg: P, chance: 0.9, knock: 70, poise: P, speed: 160, arc: 40, spinR: 6, onLand: (a, p, hit) => { a.FX.dust(p.tx, p.ty, 12); if (a.T.crater && land !== 'd') a.T.crater(p.tx, p.ty, 8); shards(a, p.tx, p.ty, 10, land); a.B.shake = Math.max(a.B.shake || 0, 3); if (p.tz > 24 && hit) return; for (const v of a.enemies(u)) if (v !== (hit ? p.tgt : null) && here(v) && low(a, v) && Math.hypot(v.x - p.tx, (v.y - p.ty) * 1.2) < 18 + v.rad * 0.6) a.damage(u, v, P * 0.5, { knock: 40 }); } }, { style: 'scoop', any: true, range: 290 }); if (u.throwA) { const im = pic(land, 0, u.tier); if (im) u.throwA.img = im; } }, // (the lump in its hands and in the air is of the land's own rock)
  };

  // ---------- where it turns up, what is said of it, how strong it is as the leader of a den ----------
  const hook = () => { const F = G.FLAVOR && G.FLAVOR.u; if (F && !F.fourarm) F.fourarm = 'It can clap for itself and still hit you twice.'; const H = G.BIOME_THEME; if (H) for (const b of G.UNITS.fourarm.biomes) if (H[b] && H[b].home && H[b].home.add) H[b].home.add('fourarm'); const D = G.BEAST_DEN; if (D && D.alpha && D.alpha.fourarm == null) D.alpha.fourarm = 1; };
  if (typeof window !== 'undefined') window.addEventListener('load', hook);
  G.Fourarm = Object.assign(G.Fourarm || {}, { N });
})();
