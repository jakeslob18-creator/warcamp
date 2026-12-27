// ===== WARCAMP — the PRIMORDIAL: one titan made of fire, water, earth and air (Constructs, legendary, one body, tank) =====
// It rides a whirlwind and strikes with its two arms in turn: the magma arm burns, the river arm drenches (slowed) and shoves.
// Fourfold Wrath is one great move of all four, each from its own part of the body: both fists come down and the EARTH heaves up under the
// enemy; the FIRE of its heart sweeps across them; the river arm sends out a WAVE that carries them off; and the WIND takes the small ones up
// and throws them down. What is drawn is what is struck. Everything it needs is registered here; it is painted, and so is all it throws about, in js/eight/primordial.js.
(() => {
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});
  // numbers by tier (work/BALANCE_NOTES.md). r, len, half: px; dmg x its attack
  const N = { quake: { far: 190, r: [34, 41, 50], dmg: [1.05, 1.2, 1.4], stun: [0.6, 0.9, 1.3] }, fire: { len: [84, 98, 114], half: 0.52, dmg: [0.85, 1, 1.2], burn: 0.2 }, wave: { len: [104, 124, 144], half: [25, 31, 38], dmg: [0.75, 0.85, 1], slow: 0.6 }, wind: { r: [32, 39, 47], lift: [7, 9.5, 12], n: [4, 6, 9], dmg: [0.65, 0.75, 0.9] }, bolt: 1.1, arm: 0.2 };
  // when each of the four lands, and how long its picture runs: [begins, lands, over]
  const AT = { quake: [0, 0.42, 0.6], fire: [0.6, 0.84, 1.14], wave: [1.14, 1.36, 1.62], wind: [1.62, 1.86, 2.3] }, END = 2.3, SQ = 0.62; // (SQ: how flat the ground lies: a circle on it is that much lower than wide)

  G.UNITS.primordial = { id: 'primordial', name: 'Primordial', tierNames: ['Primordial', 'Waking Primordial', 'Primordial Unbound'], race: 'Constructs', cls: 'tank', rarity: 'legendary', count: 1,
    hp: 360, atk: 21.5, armor: 35, tierMul: [1, 1.85, 3.05], range: 22, speed: 19, aspd: 1.9, cost: 6, sprite: 'primordial', weapon: 'fists', body: 'biped', big: true, heavy: true, noThrow: true, rad: [13, 14, 15], poise: 60, passive: 'primordial',
    resist: { fire: 0.5, frost: 0.25, lightning: 0.25, poison: 1 }, biomes: ['volcano', 'magma', 'caves', 'grotto', 'tundra'],
    ability: { id: 'fourfold_wrath', mana: 72, near: 34, far: 190, name: 'Fourfold Wrath', desc: 'All four elements, one after the other: the ground heaves up and stuns, fire from its heart burns the crowd, a wave carries them back and slows them, and the wind lifts the small ones and throws them down. Its fists burn and drench.',
      up: ['T2: Every element reaches further, and the wind lifts bigger foes.', 'T3: Then lightning strikes everyone the wave drenched.'] } };

  // ---------- helpers ----------
  const here = (v) => v && v.alive && !v.gone && !v.held && !v.swallowed, seen = (v) => here(v) && !(v.invis > 0), low = (api, v) => !api.flying(v) && !(v.z > 14), hgt = (v) => (v.alt || 0) + (v.z || 0);
  const light = (v) => !v.big && !v.heavy && !v.pin && !v.stunImm && !v.grab && !v.snatch && !v.fall && !v.coiled && !(v.card && v.card.boss) && !(v.def && v.def.holeFight);
  const tick = (api, fn) => { const B = api.B; (B.tickers || (B.tickers = [])).push(fn); }, sorted = (api, y, draw, done) => { const B = api.B; (B.sortFx || (B.sortFx = [])).push({ y, draw, done }); };
  const part = (api, x, y, z, vx, vy, vz, life, c, s, g) => { const L = api.B.parts; if (L && L.length < 1300) L.push({ k: 'p', x, y, z, vx, vy, vz, life, c, s, g, fade: 1 }); }, rr = (a, b) => a + Math.random() * (b - a), ez = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
  const shake = (api, k) => { api.B.shake = Math.max(api.B.shake || 0, k); }, pic = (kind, T, a, b, q) => G.Primordial.art(kind, T, a, b, q), blit = (c, f, x, y) => c.drawImage(f.c, Math.round(x - f.ax), Math.round(y - f.ay)), fit = (c, f, x, y, w, h) => { const s = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(f.c, Math.round(x - f.ax * w), Math.round(y - f.ay * h), Math.max(1, Math.round(f.c.width * w)), Math.max(1, Math.round(f.c.height * h))); c.imageSmoothingEnabled = s; };
  // a place on its body in the picture it stands in ('R' 'L' its fists, 'core' its heart, 'crown'), on the field: [x, y on the screen]
  // the pictures of what it is about to throw, painted ahead: one in a step of the battle, from the moment it starts (not when nobody is looking)
  const ahead = (api, T) => { if (!G.Primordial.seen) return; const L = []; for (let i = 0; i < 7 + T * 2; i++) L.push(['crag', i % 6, i < 2 + T ? 1 : 0]); for (let a = 0; a < 7; a++) for (let b = 0; b < 3; b++) L.push(['ball', a, b]); for (let a = 0; a < 8; a++) L.push(['whirl', a, 0, N.wind.r[T - 1]]); tick(api, () => { const q = L.shift(); if (q) pic(q[0], T, q[1], q[2], q[3]); return L.length > 0; }); };
  const spot = (u, k) => { const q = u._e8 && u._e8.pr && u._e8.pr[k], s = u._e8s || 1; return q ? [u.x + q[0] * s, u.y - (u.z || 0) + q[1]] : [u.x + u.face * u.rad, u.y - (u.z || 0) - u.spr.h * (k === 'crown' ? 1.05 : 0.6)]; };
  // from a to b along the ground itself, in its own flat measure: [ahead, unit x, unit y]
  const way = (ax, ay, bx, by) => { const x = bx - ax, y = (by - ay) / SQ, l = Math.hypot(x, y); return l < 1e-3 ? [0, 1, 0] : [l, x / l, y / l]; };

  // where the thickest knot of them stands within its reach: on its target if nowhere better
  function knot(api, u, t, reach, r) { const L = api.enemies(u).filter((v) => seen(v) && low(api, v)), near = L.filter((v) => way(u.x, u.y, v.x, v.y)[0] < reach + v.rad); let best = null, bs = -1; for (const v of near) { const q = L.reduce((s, w) => { const d = way(v.x, v.y, w.x, w.y)[0]; return d < r + w.rad ? s + 1 - d / r * 0.3 : s; }, 0) + (v === t ? 0.6 : 0); if (q > bs) { bs = q; best = v; } }
    if (!best) best = seen(t) ? t : L.sort((a, b) => api.dist(u, a) - api.dist(u, b))[0]; return best || null; }

  // ---------- EARTH: rocks stand up out of the ground, all over the spot that is struck ----------
  function quake(api, u, x, y, T) { const r = N.quake.r[T - 1], t0 = api.B.time, n = 7 + T * 2, FX = api.FX;
    for (let i = 0; i < n; i++) { const a = i * 2.4, d = i ? Math.sqrt(i / n) * r * 0.92 : 0, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * SQ, at = d / r * 0.12, big = i < 2 + T ? 1 : 0, out = 0.52 + (i % 3) * 0.1;
      sorted(api, Y, (c, bt) => { const e = bt - t0 - at; if (e < 0) return; const f = pic('crag', T, i % 6, big), h = f.c.height, up = e < 0.09 ? ez(e / 0.09) * 1.06 : e < out ? 1 : Math.max(0, 1 - Math.pow((e - out) / 0.32, 2)), m = Math.round(h * Math.min(1, up)); if (m < 1) return; c.drawImage(f.c, 0, 0, f.c.width, m, Math.round(X - f.ax), Math.round(Y - f.ay + h - m), f.c.width, m); }, (bt) => bt - t0 > at + out + 0.34); // (it comes up out of the ground and goes back into it)
      for (let j = 0; j < 3; j++) part(api, X + rr(-4, 4), Y + 1, 2, rr(-26, 26), rr(-8, 8), rr(50, 120), rr(0.35, 0.6), j % 2 ? '#6a5844' : '#8d8a86', j ? 1 : 2, 300); }
    if (api.T.crater) api.T.crater(x, y, r * 0.3); if (api.T.trample) api.T.trample(x, y, r * 0.7, 0.6); FX.dust(x, y, 14 + T * 4); FX.ring(x, y, r, '#c8b490'); shake(api, 6 + T); api.S.play('boom');
    for (const v of api.enemies(u)) { if (!here(v) || !(low(api, v) || hgt(v) < 44) || way(x, y, v.x, v.y)[0] > r + v.rad) continue; api.damage(u, v, u.atk * u.ap * N.quake.dmg[T - 1], {}); /* (tall rocks: they reach whoever flies low, too) */ if (v.alive) api.stun(v, N.quake.stun[T - 1]); } }

  // ---------- FIRE: a gout from its heart that sweeps across the fan before it ----------
  function gout(api, u, dx, dy, T) { const L = N.fire.len[T - 1], hw = N.fire.half, t0 = api.B.time, a0 = Math.atan2(dy, dx), side = dx < 0 ? -1 : 1, SW = 0.26, FLY = 0.3, n = 26 + T * 4, ux = u.x, uy = u.y;
    for (let i = 0; i < n; i++) { const q = i / (n - 1), a = a0 + side * hw * (q * 2 - 1) + rr(-0.12, 0.12), d = L * (i % 3 === 0 ? rr(0.84, 1) : i % 3 === 1 ? rr(0.58, 0.82) : rr(0.34, 0.56)), gx = Math.cos(a) * d, gy = Math.sin(a) * d * SQ, at = Math.max(0, q * SW + rr(-0.03, 0.03)), v = Math.floor(rr(0, 3)), old = rr(0.44, 0.6); let p0 = null;
      sorted(api, uy + gy * 0.9 + 1, (c, bt) => { const e = bt - t0 - at; if (e < 0) return; if (!p0) p0 = u.alive ? spot(u, 'core') : [ux, uy - 40]; const f = Math.min(1, e / FLY), g = 1 - (1 - f) * (1 - f), age = Math.min(6, Math.floor(e / old * 7)); blit(c, pic('ball', T, age, v), p0[0] + (ux + gx - p0[0]) * g, p0[1] + (uy + gy - 7 - p0[1]) * g * (0.55 + 0.45 * f) - (e > FLY ? (e - FLY) * 26 : 0)); }, (bt) => bt - t0 > at + old); }
    api.S.play('roar'); api.S.play('fire'); shake(api, 3); const todo = []; for (const v of api.enemies(u)) { if (!here(v) || hgt(v) > 44) continue; const [d, x, y] = way(ux, uy, v.x, v.y); if (d > L + v.rad) continue; let e = Math.atan2(y, x) - a0; e = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(e) > hw + Math.asin(Math.min(1, (v.rad + 3) / Math.max(d, v.rad + 3)))) continue; todo.push([v, Math.max(0, Math.min(1, (e * side / hw + 1) / 2)) * SW + d / L * FLY * 0.6]); }
    let seenFire = 0; tick(api, () => { const e = api.B.time - t0; for (const q of todo) if (q[0] && e >= q[1]) { const v = q[0]; q[0] = null; if (!here(v)) continue; api.damage(u, v, u.atk * u.ap * N.fire.dmg[T - 1], { type: 'fire', noStatus: true }); if (v.alive) api.status(v, 'burn', 3, u.atk * u.ap * N.fire.burn, u); }
      while (seenFire < 4 && e > (seenFire + 0.5) / 4 * SW + 0.18) { const a = a0 + side * hw * ((seenFire + 0.5) / 2 - 1); seenFire++; api.T.ignite(ux + Math.cos(a) * L * 0.7, uy + Math.sin(a) * L * 0.7 * SQ, 7 + T, 0.5); if (api.T.scorch) api.T.scorch(ux + Math.cos(a) * L * 0.6, uy + Math.sin(a) * L * 0.6 * SQ, 7); } return e < SW + FLY + 0.1; }); }

  // ---------- WATER: a wave that rolls out from its arm and carries them along ----------
  const drip = (api, v) => { v._prW = api.B.time + 3; if (v._prD) return; v._prD = 1; let n = 0; tick(api, (dt) => { if (!v.alive || v.gone || api.B.time > v._prW) { v._prD = 0; return false; } n += dt * 9; while (n > 1) { n--; part(api, v.x + rr(-0.6, 0.6) * v.rad, v.y + 1, hgt(v) + v.spr.h * rr(0.3, 0.8), 0, 0, -4, 0.4, Math.random() < 0.5 ? '#8ad0f6' : '#3f92dc', 1, 130); } return true; }); }; // (drenched: it runs off them)
  function wave(api, u, dx, dy, T, hit) { const L = N.wave.len[T - 1], half = N.wave.half[T - 1], V = 190, t0 = api.B.time, ux = u.x + dx * 12, uy = u.y + dy * 12 * SQ, w = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 8)) % 16) + 16) % 16, at = () => Math.min(L, (api.B.time - t0) * V), k = (s) => half * (0.62 + 0.38 * Math.min(1, s / (L * 0.5))); let last = 0; const done = new Set();
    // (it lies across its way on the ground, so from the side it is seen nearly end on: painted that much longer)
    const q3 = [0.62, 0.8, 1].map((m) => Math.round(half * m * (Math.abs(dy) + Math.abs(dx) * SQ / 0.34))); const life = L / V;
    const o = { get y() { return uy + dy * at() * SQ + 4; }, draw: (c, bt) => { const e = bt - t0, s = Math.min(L, e * V); if (e < 0) return; const f = pic('wave', T, w, Math.floor(e * 11) % 6, q3[s < L * 0.2 ? 0 : s < L * 0.45 ? 1 : 2]), sink = e > life ? (e - life) / 0.22 : e < 0.08 ? 1 - e / 0.08 : 0, m = Math.round(f.c.height * (1 - sink * 0.8)); if (sink >= 1 && e > life) return; const X = ux + dx * s, Y = uy + dy * s * SQ; c.drawImage(f.c, 0, 0, f.c.width, m, Math.round(X - f.ax), Math.round(Y - f.ay + f.c.height - m), f.c.width, m); }, done: (bt) => bt - t0 > life + 0.22 }; (api.B.sortFx || (api.B.sortFx = [])).push(o);
    api.S.play('whoosh'); api.S.play('splat'); shake(api, 3);
    tick(api, (dt) => { const s = at(), W = k(s); if (api.T.wet) api.T.wet(ux + dx * s, uy + dy * s * SQ, W * 0.6); for (let i = 0; i < 2; i++) { const z = rr(-1, 1) * W; part(api, ux + dx * s - dy * z, uy + (dy * s + dx * z) * SQ, rr(6, 18), dx * 50 + rr(-20, 20), dy * 26, rr(20, 60), 0.4, i ? '#ffffff' : '#8ad0f6', 1, 220); }
      for (const v of api.enemies(u)) { if (done.has(v) || !here(v) || !low(api, v)) continue; const x = v.x - ux, y = (v.y - uy) / SQ, al = x * dx + y * dy, ac = Math.abs(x * dy - y * dx); if (al < last - 14 - v.rad || al > s + 9 + v.rad * 0.6 || ac > W + v.rad * 0.7) continue; done.add(v); hit.push(v);
        api.damage(u, v, u.atk * u.ap * N.wave.dmg[T - 1], { type: 'frost', noStatus: true }); for (let i = 0; i < 6; i++) part(api, v.x, v.y, 6 + i * 3, dx * 40 + rr(-30, 30), rr(-10, 10), rr(30, 80), 0.4, i % 2 ? '#dff4ff' : '#5fb2ea', i % 3 ? 1 : 2, 240); if (!v.alive) continue; api.buff(v, 'spd', N.wave.slow, 3, 'primordial_wet'); drip(api, v);
        if (light(v)) { const m = (v.wrad || v.rad) < 10 ? 1 : 0.65; v.z = Math.max(v.z || 0, 1); v.vz = 62 * m; v.vx = dx * 170 * m; v.vy = dy * 170 * SQ * m; } }
      last = s; return s < L; }); }

  // ---------- AIR: a whirlwind takes up the small ones, spins them round and throws them down ----------
  function whirl(api, u, x, y, T) { const r = N.wind.r[T - 1], up = 0.62, t0 = api.B.time, got = [], Tr = api.T, X0 = Math.max(6, (Tr.campX || 0) + 4), X1 = Tr.wallX ? Tr.wallX - 6 : Tr.W - 6, Y0 = Tr.Y0 != null ? Tr.Y0 : 26, Y1 = Tr.Y1 != null ? Tr.Y1 : Tr.H - 6, cl = (v, a, b) => Math.max(a, Math.min(b, v));
    sorted(api, y + 1, (c, bt) => { const e = bt - t0; if (e < 0) return; const f = pic('whirl', T, Math.floor(e * 14) % 8, 0, r), g = e < 0.14 ? ez(e / 0.14) : e > up + 0.12 ? 1 - ez((e - up - 0.12) / 0.2) : 1; if (g > 0.02) { c.save(); c.globalAlpha = 0.8; fit(c, f, x, y, 0.4 + 0.6 * g, g); c.restore(); } }, /* (whoever is behind it shows through) */ (bt) => bt - t0 > up + 0.34);
    api.S.play('whoosh'); api.FX.dust(x, y, 12); if (Tr.trample) Tr.trample(x, y, r * 0.6, 0.4);
    const foes = api.enemies(u).filter((v) => here(v) && way(x, y, v.x, v.y)[0] < r + v.rad).sort((a, b) => way(x, y, a.x, a.y)[0] - way(x, y, b.x, b.y)[0]); for (const v of foes) if (light(v) && !api.flying(v) && (v.wrad || v.rad) <= N.wind.lift[T - 1] && got.length < N.wind.n[T - 1]) { got.push({ v, a: Math.atan2((v.y - y) / SQ, v.x - x), z: v.z || 0 }); v.channel = null; v.pend = null; v.vx = v.vy = v.vz = 0; }
    for (const v of foes) if (api.flying(v) && !v.pin && !v.def.noGround && (v.wrad || v.rad) <= N.wind.lift[T - 1] + 6) { v.grounded = Math.max(v.grounded || 0, 2.2); v.z = Math.max(v.z || 0, v.alt || 0); v.alt = 0; v.vz = -30; v.channel = null; v.pend = null; api.stun(v, 0.5); } // (out of the sky)
    const rest = foes.filter((v) => !got.some((q) => q.v === v)); let hitN = 0;
    tick(api, (dt) => { const e = api.B.time - t0; if (hitN < 2 && e > 0.16 + hitN * 0.26) { hitN++; for (const v of rest) if (here(v)) api.damage(u, v, u.atk * u.ap * N.wind.dmg[T - 1] * 0.5, { noStatus: true }); }
      for (const q of got.slice()) { const v = q.v; if (!here(v) || v.pin || v.grab) { got.splice(got.indexOf(q), 1); continue; } const s = Math.min(1, e / up); q.a += dt * (8 + s * 9); const R = r * (0.5 + 0.18 * s); v.x = cl(x + Math.cos(q.a) * R, X0, X1); v.y = cl(y + Math.sin(q.a) * R * SQ, Y0, Y1); v.z = Math.max(q.z * (1 - s), 3 + ez(s) * 44); v.vx = v.vy = v.vz = 0; v.stun = Math.max(v.stun || 0, 0.12); v.face = Math.cos(q.a) > 0 ? -1 : 1;
        if (e >= up || api.B.over) { got.splice(got.indexOf(q), 1); api.toss(u, v, Math.cos(q.a) * 60, Math.sin(q.a) * 36, -170); api.damage(u, v, u.atk * u.ap * N.wind.dmg[T - 1], { noStatus: true }); } } // (down they come: the fall and the crash are the game's own)
      if (e >= up && !q1) { q1 = 1; api.S.play('thud'); shake(api, 4); } return e < up + 0.05; }); let q1 = 0; }

  // ---------- T3: lightning from its crown into everyone who is wet ----------
  function storm(api, u, T) { const L = api.enemies(u).filter((v) => here(v) && v._prW > api.B.time && way(u.x, u.y, v.x, v.y)[0] < 230); if (!L.length) return; const c = spot(u, 'crown'); api.S.play('zap'); shake(api, 5); for (const v of L) { api.FX.bolt(c[0], c[1], v.x, v.y - hgt(v) - v.spr.h * 0.5, '#9ad0ff'); api.damage(u, v, u.atk * u.ap * N.bolt, { type: 'lightning', noFire: true, noStatus: true }); if (v.alive) api.status(v, 'lightning', 2.5, 0, u); } }

  // ---------- the four of them, one after the other ----------
  AB.fourfold_wrath = (api, u, t, tier) => {
    const T = Math.max(1, Math.min(3, tier)), v0 = knot(api, u, t, 64, N.quake.r[T - 1]); if (!v0) { u.mana = u.manaMax * 0.9; return; }
    const S = { step: 0, hit: [], v: v0, d: null }; u.pend = null; u.tgt = v0; api.faceTo(u, v0.x); api.aoe(u, 'pr_quake', AT.quake[1], AT.quake[2] - AT.quake[1]); api.S.play('creak'); ahead(api, T); u.atkT = Math.max(u.atkT || 0, END);
    const aim = (api, u, reach, r) => { const v = knot(api, u, u.tgt, reach, r); if (v) { S.v = v; u.tgt = v; api.faceTo(u, v.x); } const q = S.v && way(u.x, u.y, S.v.x, S.v.y); S.d = q && q[0] > 4 ? [q[1], q[2]] : [u.face || 1, 0]; return S.d; };
    const show = (api, u, k, name) => { u._swL = 0; api.aoe(u, name, AT[k][1] - AT[k][0], AT[k][2] - AT[k][1]); };
    api.channel(u, END, (api, u, dt, el) => { const at = (x) => el >= x - 1e-6; if (S.step === 0 && at(AT.quake[1])) { S.step = 1; api.aoeLand(u, 'pr_quake', AT.quake[2] - AT.quake[1]); const v = here(S.v) ? S.v : knot(api, u, u.tgt, 64, N.quake.r[T - 1]); if (v) { const q = way(u.x, u.y, v.x, v.y), m = Math.min(1, (q[0] > 62 + v.rad ? N.quake.far : 62) / Math.max(1, q[0])); quake(api, u, u.x + (v.x - u.x) * m, u.y + (v.y - u.y) * m, T); } }
      else if (S.step === 1 && at(AT.fire[0])) { S.step = 2; aim(api, u, N.fire.len[T - 1], 34); show(api, u, 'fire', 'pr_gout'); } else if (S.step === 2 && at(AT.fire[1])) { S.step = 3; const d = aim(api, u, N.fire.len[T - 1], 34); gout(api, u, d[0], d[1], T); }
      else if (S.step === 3 && at(AT.wave[0])) { S.step = 4; aim(api, u, N.wave.len[T - 1], 34); show(api, u, 'wave', 'pr_wave'); } else if (S.step === 4 && at(AT.wave[1])) { S.step = 5; const d = aim(api, u, N.wave.len[T - 1], 34); wave(api, u, d[0], d[1], T, S.hit); }
      else if (S.step === 5 && at(AT.wind[0])) { S.step = 6; show(api, u, 'wind', 'pr_whirl'); } else if (S.step === 6 && at(AT.wind[1])) { S.step = 7; const all = api.enemies(u).filter((v) => seen(v) && way(u.x, u.y, v.x, v.y)[0] < N.wave.len[T - 1] + 70), low0 = all.filter((v) => !api.flying(v)), L = low0.length ? low0 : all /* (nobody on the ground: it pulls down whoever flies) */, r = N.wind.r[T - 1]; let b = null, bs = 0; for (const v of L) { const q = L.reduce((s, w) => (way(v.x, v.y, w.x, w.y)[0] < r + w.rad ? s + (light(w) && (w.wrad || w.rad) <= N.wind.lift[T - 1] ? 1.6 : 0.6) : s), 0); if (q > bs) { bs = q; b = v; } } if (b) { u.tgt = b; whirl(api, u, b.x, b.y, T); } }
      else if (S.step === 7 && T > 2 && at(AT.wind[1] + 0.3)) { S.step = 8; storm(api, u, T); } });
    if (u.channel) u.channel.foot = true; };

  // ---------- its two arms, in turn ----------
  PS.primordial = {
    onStart(api, u) { u.castVar = 'right'; u.stride = 0; },
    onTick(api, u, dt) { u.stride = 0; if (u.pend && !u.pend._pr) { u.pend._pr = 1; u._prA = u.castVar; } // (the arm it swings, and with it what its blow does: js/motion.js reads castVar as a blow begins)
      else if (!u.pend && u._prA && !(u.swing > 0.02)) { u.castVar = u._prA === 'left' ? 'right' : 'left'; u._prA = null; }
      if (u.moving && api.R() < dt * 5) api.FX.dust(u.x, u.y, 1); },
    onHit(api, u, t) { if (!t || !t.alive || u.channel) return; const wet = u._prA === 'left', m = u.atk * u.ap, d = Math.sign(t.x - u.x) || u.face; if (wet) { api.damage(u, t, m * N.arm, { type: 'frost', noStatus: true }); if (t.alive) { api.buff(t, 'spd', 0.7, 2, 'primordial_arm'); if (light(t)) t.vx += d * 40; } }
      else { api.damage(u, t, m * N.arm, { type: 'fire', noStatus: true }); if (t.alive) api.status(t, 'burn', 2.5, m * 0.14, u); }
      const z = hgt(t) + t.spr.h * 0.5, C = wet ? ['#ffffff', '#9edcf8', '#3f92dc'] : ['#fff09c', '#ff8e20', '#7a746e']; for (let i = 0; i < 9; i++) part(api, t.x - d * 3, t.y + 1, z, d * rr(-10, 60), rr(-14, 14), rr(20, 90), rr(0.25, 0.5), C[i % 3], i % 3 ? 1 : 2, 260); },
  };

  // ---------- it falls apart into its four parts: the stones tumble and cool (js/deaths.js), the fire goes out, the water splashes down, the wind blows away ----------
  if (G.Deaths && G.Deaths.start) { G.Deaths.BY_ID.primordial = { k: 'parts', of: 'lava', cut: 15 }; const start0 = G.Deaths.start;
    G.Deaths.start = (B, u, src, how, power) => { const e8 = u && u.def && u.def.id === 'primordial' ? { pr: u._e8 && u._e8.pr, n: u._e8n } : null, d = start0(B, u, src, how, power); if (!d || !e8) return d;
      try { const p = { idle: 1, ii: 0, in: 24, bare: 1 }, f = G.Eight && G.Eight.frame('primordial', u.tier, e8.n || 'e', p); if (f && f.c) d.f = f; apart(B, u, e8.pr, d.sx || 1); } catch (e) { /* it falls apart as it stands */ } return d; }; }
  function apart(B, u, pr, sx) { const T = u.tier, x = u.x, y = u.y, t0 = B.time, api = { B }, at = (k, h) => (pr && pr[k] ? [x + pr[k][0] * sx, -pr[k][1]] : [x, u.spr.h * h]), W = at('L', 0.5), C = at('crown', 1), H = at('core', 0.7), G9 = G.LOW ? 0.5 : 1;
    // the wind: its whirl widens, rises off the ground and is gone
    sorted(api, y - 1, (c, bt) => { const e = (bt - t0) / 0.75; if (e < 0 || e >= 1) return; const f = pic('whirl', T, Math.floor((bt - t0) * 14) % 8, 0, 22); c.save(); c.globalAlpha = 1 - e * e; fit(c, f, x + u.face * -26 * e * e, y - 34 * e * e, 0.9 + 1.1 * e, 0.95 - 0.55 * e); c.restore(); }, (bt) => bt - t0 > 0.75);
    // the fire: its crown leaps up once more and goes out; its heart bursts
    [[C, 0, 2], [C, 0.06, 1], [H, 0.02, 0], [H, 0.1, 2]].forEach(([q, w, v], i) => sorted(api, y + 2, (c, bt) => { const e = bt - t0 - w; if (e < 0) return; blit(c, pic('ball', T, Math.min(6, 1 + Math.floor(e / 0.09)), v), q[0] + (i % 2 ? 5 : -5), y - q[1] - e * 46); }, (bt) => bt - t0 - w > 0.54));
    for (let i = 0; i < 22 * G9; i++) part(api, C[0] + rr(-7, 7), y, C[1] + rr(-8, 8), rr(-16, 16), 0, rr(20, 60), rr(0.5, 1.1), ['#ffd758', '#ff8e20', '#c43a0c'][i % 3], i % 4 ? 1 : 2, -10);
    // the water: the arm loses its hold and comes down all at once
    for (let i = 0; i < 70 * G9; i++) { const q = i / 70; part(api, W[0] + (x - W[0]) * q * 0.8 + rr(-6, 6), y + rr(-4, 5), W[1] + (u.spr.h * 0.7 - W[1]) * q + rr(-6, 6), rr(-34, 34), rr(-10, 10), rr(-10, 44), rr(0.6, 1), ['#ffffff', '#9edcf8', '#54a8e6', '#1f5cac'][i % 4], i % 3 ? 2 : 1, 340); } if (B.T && B.T.wet) B.T.wet(W[0], y, 14); if (G.Sfx) { G.Sfx.play('splat', { vol: 0.4 }); G.Sfx.play('whoosh', { vol: 0.35 }); } }

  // ---------- where it turns up, what is said of it ----------
  const hook = () => { const F = G.FLAVOR && G.FLAVOR.u; if (F && !F.primordial) F.primordial = 'Four elements, one temper.'; const H = G.BIOME_THEME; if (H) for (const b of G.UNITS.primordial.biomes) if (H[b] && H[b].home && H[b].home.add) H[b].home.add('primordial'); };
  if (typeof window !== 'undefined') window.addEventListener('load', hook);
  G.Primordial = Object.assign(G.Primordial || {}, { N, AT });
})();
