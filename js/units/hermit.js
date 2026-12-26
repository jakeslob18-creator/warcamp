// ===== WARCAMP — the DRAGON HERMIT: a ragged old man on a hill, until somebody hurts him (Dragonkind, epic, shapeshifter) =====
// The old man fights with his staff and coughs embers. At three fifths of his health he has had enough: he throws off the shape he has worn for three hundred years and
// stands there as what he is, a huge old dragon-man (hermit_dragon): on foot, a club as thick as a tree in one fist, the other free for whoever comes too near,
// flyers too (js/battle.js plucks). His wings carry him no more than once in a while: LAST FLIGHT, his ability. He heaves himself off the ground, flies one pass over
// the thickest of them with fire pouring down before him, and comes down again with a crash. Only then is he in the air, and only then can what hits flyers hit him.
// Everything they need is registered here (biomes, flavor); their pictures are painted in js/eight/hermit.js.
(() => {
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});
  // numbers. burst: the fire he turns in (x his attack, how far); wave: what the fire of his flight does to each it passes (x attack), burn: a second, x attack;
  // half: how far to either side of his way it reaches; crash: the landing (x attack, how far)
  const N = { burst: [1.4, 46], wave: [2.5, 3, 2.6], burn: 0.18, strip: 0.35, half: [31, 37, 37], crash: [1.6, 44], first: 0.65, cough: [1.7, 1.8, 1.9], coughR: 52 };
  const WIND = 0.62, SETTLE = 0.6; // (seconds: he gathers himself before he leaves the ground; he gets up again after he has come down)

  G.UNITS.dragon_hermit = { id: 'dragon_hermit', name: 'Dragon Hermit', cardName: 'Dragon Hermit', tierNames: ['Dragon Hermit', 'Hermit of the Peak', 'Hermit of the First Fire'], race: 'Dragonkind', cls: 'shapeshifter', rarity: 'epic', count: 1,
    hp: 74, atk: 8, armor: 10, tierMul: [1, 1.6, 2.6], range: 17, speed: 25, aspd: 1.3, blow: [0.2, 0.3], cost: 5, sprite: 'hermit', weapon: 'staff', body: 'biped', rad: 5, foot: [2, 'claw'], poise: 16,
    resist: { fire: 0.5 }, transform: { at: 0.6, into: 'hermit_dragon', heal: 1 }, biomes: ['volcano', 'forest', 'tundra', 'magma', 'caves'],
    ability: { id: 'hermit_cough', mana: 45, name: 'Smoldering Cough', desc: 'Coughs embers over the enemies before him: 1.7× damage, and they burn. At 60% of his health he becomes what he really is, an ancient dragonkin with full health, in a burst of fire.', up: ['T2: The embers do 1.8× damage and burn longer.', 'T3: 1.9× damage, and they set the ground alight.'] } };
  G.UNITS.hermit_dragon = { id: 'hermit_dragon', name: 'Dragon Hermit', cardName: 'Dragon Hermit', tierNames: ['Ancient Dragonkin', 'Elder Dragonkin', 'First of the Dragonkin'], race: 'Dragonkind', cls: 'shapeshifter', rarity: 'epic', count: 1,
    hp: 188, atk: 14, armor: 22, tierMul: [1, 1.61, 2.52], range: 22, speed: 21, aspd: 1.65, blow: [0.2, 0.32], cost: 5, sprite: 'hermit_dk', weapon: 'club', body: 'biped', rad: 15, big: true, heavy: true, hidden: true, foot: [6, 'claw'], poise: 60, sweep: 'slam',
    resist: { fire: 1 }, passive: 'hermit_dragon', liftProps: true,
    ability: { id: 'last_flight', mana: 80, name: 'Last Flight', desc: 'His ragged wings carry him once more: he flies over the thickest crowd with fire pouring down, 2.5× damage to everyone below, who burn for 3s, and lands with a crash for 1.6×.', up: ['T2: A wider wave for 3×. The ground he flew over goes on burning.', 'T3: Turns in the air and flies a second pass, 2.6× each.'] } };

  const here = (v) => v && v.alive && !v.gone && !v.held && !v.swallowed, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ez = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));

  // ---------- the old man: Smoldering Cough ----------
  AB.hermit_cough = (api, u, t, tier) => {
    const T = tier - 1, es = api.enemies(u).filter((v) => here(v) && !(v.invis > 0)), v0 = here(t) ? t : api.nearest(u, es); if (!v0) return; api.faceTo(u, v0.x); const a = Math.atan2(v0.y - u.y, v0.x - u.x), R1 = N.coughR + T * 5, x0 = u.x + u.face * 3, B = api.B;
    api.S.play('sizzle'); api.S.play('whoosh', { pitch: 4, vol: 0.5 }); api.aoe(u, 'cough', 0.05, 0.55); for (let i = 0; i < 9 + T * 3; i++) api.FX.flame(x0, u.y, 15, a + (api.R() - 0.5) * 0.9, R1 * (0.6 + api.R() * 0.4));
    if (B.parts && B.parts.length < 1300) for (let i = 0; i < 6; i++) B.parts.push({ k: 'p', x: x0, y: u.y, z: 16, vx: Math.cos(a) * (14 + i * 5), vy: Math.sin(a) * 10, vz: 10 + (i % 3) * 7, life: 0.7 + (i % 3) * 0.15, c: ['#6a625c', '#8c847c', '#4c4642'][i % 3], s: 2, g: -10, fade: 1 });
    for (const v of es) { if (api.flying(v)) continue; const d = api.dist(u, v); if (d > R1 + v.rad) continue; const q = Math.atan2(v.y - u.y, v.x - u.x) - a; if (v !== v0 && Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) > 0.8) continue; api.damage(u, v, u.atk * u.ap * N.cough[T], { type: 'fire', fire: true }); if (v.alive) api.status(v, 'burn', tier > 1 ? 4 : 3, u.atk * u.ap * N.burn, u); }
    api.T.ignite(u.x + Math.cos(a) * R1 * 0.6, u.y + Math.sin(a) * R1 * 0.5, tier > 2 ? 18 : 8, tier > 2 ? 1 : 0.4); };

  // ---------- the old dragon: Last Flight ----------
  // the line he flies: over the thickest of them, from where he stands on to a little beyond the last one he burns
  function course(api, u, half) { const all = api.enemies(u).filter((v) => here(v) && !(v.invis > 0)); if (!all.length) return null; const [X0, Y0, X1, Y1] = api.bounds(u); let best = null, bs = -1;
    for (const v of all) { const dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy); let ux = d > 6 ? dx / d : u.face, uy = d > 6 ? dy / d : 0; if (Math.abs(ux) < 0.35) { ux = 0.35 * (Math.sign(ux) || u.face); uy = Math.sign(uy) * 0.937; } let s = 0, end = 0; for (const w of all) { const x = w.x - u.x, y = w.y - u.y, l = x * ux + y * uy, o = Math.abs(x * uy - y * ux); if (l < 4 || l > 260 || o > half + w.rad * 0.6) continue; s += (w.big ? 1.6 : 1) + (w.def.ranged ? 0.3 : 0) + Math.min(0.4, w.hp / 800); end = Math.max(end, l); } s -= end / 900; if (s > bs) { bs = s; best = [ux, uy, end]; } }
    const L = clamp(best[2] + 34, 95, 270), x = clamp(u.x + best[0] * L, X0 + 14, X1 - 14), y = clamp(u.y + best[1] * L, Y0 + 10, Y1 - 8); return { x0: u.x, y0: u.y, x1: x, y1: y, L: Math.max(20, Math.hypot(x - u.x, y - u.y)) }; }
  const over = (u) => { u.hover = false; u.flyAlt = 0; u._lf = null; u._hfire = 0; };
  function crash(api, u) { const m = u.atk * u.ap * N.crash[0], R1 = N.crash[1], B = api.B; api.aoeLand(u, 'settle', SETTLE); api.FX.dust(u.x, u.y, 20); api.FX.ring(u.x, u.y, R1, '#e8c890'); api.S.play('boom', { pitch: -4, vol: 0.8 }); api.S.play('thud'); B.shake = Math.max(B.shake || 0, 7); if (api.T.crater) api.T.crater(u.x, u.y, 9); if (api.T.trample) api.T.trample(u.x, u.y, 16, 0.8);
    for (const v of api.enemies(u)) { if (!here(v) || api.flying(v)) continue; const d = api.dist(u, v); if (d > R1 + v.rad) continue; api.damage(u, v, m, { knock: 70 }); if (v.alive && !v.big && !v.stunImm) api.stun(v, 0.4); } }
  AB.last_flight = (api, u, t, tier) => {
    const T = tier - 1, half = N.half[T], c0 = course(api, u, half); if (!c0 || u.z > 0) { u.mana = u.manaMax * 0.85; return; }
    const F = u._lf = { c: c0, ph: 'wind', t: 0, n: 0, passes: tier > 2 ? 2 : 1, hit: new Set(), done: 0, strips: [] }, LIFT = 34; api.faceTo(u, c0.x1); u.pend = null; u.tgt = here(t) ? t : u.tgt; ahead(u, wayTo(c0), 'flight'); api.aoe(u, 'heave', WIND, 0.02); api.S.play('creak'); api.S.play('roar', { pitch: -5 }); api.FX.dust(u.x, u.y, 8);
    api.channel(u, 9, (api, u, dt, el) => { const c = F.c; F.t += dt; if (u.channel) u.channel.t = Math.max(u.channel.t, 0.3); // (it lasts until he stands again)
      if (F.ph === 'wind') { u.moving = false; if (el < WIND) return; F.ph = 'air'; F.t = 0; F.T = clamp(c.L / 105, 1.05, 2.4); u.channel.foot = false; u.aoe = null; u.swing = 0; u.hover = true; u.flyAlt = LIFT; api.S.play('whoosh'); api.FX.dust(u.x, u.y, 18); api.FX.ring(u.x, u.y, 24, '#e8dcc0'); if (api.T.trample) api.T.trample(u.x, u.y, 12, 0.6); return; }
      if (F.ph === 'air') { const q = clamp(F.t / F.T, 0, 1), e = q < 0.2 ? q * q * 2.5 * 0.9 : q > 0.88 ? 1 - (1 - q) * (1 - q) * 3.5 * 0.96 : 0.09 + (q - 0.2) / 0.68 * 0.86, s = clamp(e, 0, 1), x = c.x0 + (c.x1 - c.x0) * s, y = c.y0 + (c.y1 - c.y0) * s; u.x = x; u.y = y; u.vx = u.vy = 0; u.moving = true; u.face = Math.sign(c.x1 - c.x0) || u.face; if (Math.abs(c.x1 - c.x0) > 4) u.mvx = (c.x1 - c.x0) / F.T; u.mvy = (c.y1 - c.y0) / F.T;
        // the fire comes down a little ahead of him, and everyone it goes over takes it once
        const ux = (c.x1 - c.x0) / c.L, uy = (c.y1 - c.y0) / c.L, lead = 32, on = q > (F.n ? 0.08 : 0.16) && q < 0.94; u._hfire = on ? 0.2 : 0; if (on) { const fx = x + ux * lead, fy = y + uy * lead, m = (G.mouthOf && G.mouthOf(u, api.B, 0, Math.atan2(uy, ux))) || { x: u.x + u.face * 18, z: u.alt + 26 }; F.acc = (F.acc || 0) + dt;
          while (F.acc > 0.024) { F.acc -= 0.024; pour(api, u, m, fx, fy, half, ux, uy); }
          const at = s * c.L; if (F.last == null || at - F.last > 9) { F.last = at; for (const o of [-0.6, 0, 0.6]) api.T.ignite(fx - uy * half * o, fy + ux * half * o * 0.7, half * 0.42, 0.85); if (tier > 1) F.strips.push([fx, fy]); if ((F.sn = (F.sn || 0) + 1) % 3 === 0) api.S.play('sizzle', { vol: 0.5 }); }
          for (const v of api.enemies(u)) { if (F.hit.has(v) || !here(v)) continue; /* (flyers as well: they are lower than he is) */ const dx = v.x - c.x0, dy = v.y - c.y0, l = dx * ux + dy * uy, o = Math.abs(dx * uy - dy * ux) / 0.85; if (l > at + lead + 4 || l < at - 14 || o > half + v.rad * 0.6) continue; F.hit.add(v); api.damage(u, v, u.atk * u.ap * N.wave[T], { type: 'fire', fire: true, knock: 18 }); if (v.alive) api.status(v, 'burn', 3, u.atk * u.ap * N.burn, u); } }
        if (q >= 1) { u._hfire = 0; if (++F.n < F.passes) { const n = course(api, u, half); if (n && n.L > 60) { F.c = n; F.t = 0; F.T = clamp(n.L / 115, 1, 2.2); F.hit = new Set(); F.last = null; if (tier > 1) burnOn(api, u, F.strips.splice(0), half); api.S.play('roar', { pitch: -5, vol: 0.7 }); return; } } F.ph = 'down'; F.t = 0; u.hover = false; u.flyAlt = 0; if (tier > 1) burnOn(api, u, F.strips.splice(0), half); } return; }
      if (F.ph === 'down') { u.alt = Math.max(0, u.alt - dt * (46 + F.t * 60)); if (u.alt > 0.9 && F.t < 2) return; u.alt = 0; u.aloft = false; u.tk = null; F.ph = 'up'; F.t = 0; u.channel.foot = true; crash(api, u); return; }
      if (F.t >= SETTLE - 0.02) { over(u); u.channel = null; } });
    if (u.channel) u.channel.foot = true; };
  // the flames themselves: a stream from his jaws down to the ground before him, white hot at the mouth, wider and redder as it falls ..
  const nz = (i, j) => { let h = Math.imul(i + 11, 374761393) + Math.imul(j + 7, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function jet(api, u) { const B = api.B, HOT = ['#d8401a', '#ff7a1a', '#ffb03a', '#ffe48a', '#fffbe6']; let k = 0; (B.airFx || (B.airFx = [])).push({ draw(c, time) { const g = u._hjet; if (!g || !u.alive || !(u._hfire > 0)) { u._hjet = null; return false; } const m = G.mouthOf && G.mouthOf(u, B, 0, 0); if (!m) return true; k = Math.min(1, k + 0.12);
    const x0 = m.x, y0 = u.y - m.z, x1 = g[0], y1 = g[1], n = Math.max(6, Math.round((y1 - y0) * k)), f = Math.floor(time * 30); if (y1 - y0 < 4) return true;
    for (let i = 0; i < n; i++) { const t = i / (y1 - y0), x = x0 + (x1 - x0) * Math.sqrt(t) + Math.sin(i * 0.33 - time * 38) * 1.5 * t, w = 2.2 + t * 5.4 + (nz(i >> 1, f) - 0.5) * (1 + t * 4); for (let q = 0; q < 5; q++) { const h = w * (1 - q * 0.2) - (q > 2 ? t * 2 * (q - 2) : 0); if (h < 0.5) break; c.fillStyle = HOT[q]; const a = Math.round(x - h), b = Math.round(x + h); c.fillRect(a, Math.round(y0 + i), Math.max(1, b - a), 1); } } return true; } }); }
  // .. and where it meets the ground, rolling out to both sides
  function pour(api, u, m, fx, fy, half, ux, uy) { const P = api.B.parts, R = api.R; if (!u._hjet) jet(api, u); u._hjet = [fx, fy];
    if (!P || P.length > 1250) return; for (let i = 0; i < 3; i++) { const o = R() * 2 - 1, e = Math.abs(o), x = fx - uy * half * o * 0.95 - ux * e * 14, y = fy + ux * half * o * 0.72 - uy * e * 14; P.push({ k: 'p', x, y, z: 1, vx: ux * 26 - uy * o * 26, vy: uy * 16 + ux * o * 18, vz: 34 + R() * 46 * (1.2 - e), life: 0.3 + R() * 0.26, c: ['#fff0b0', '#ffd060', '#ff8a24', '#ff7a1a', '#e0481a'][Math.floor(R() * 5)], s: R() < 0.45 ? 4 : R() < 0.6 ? 3 : 2, g: 30, fade: 1 }); } // (where it meets the ground it stands up in a wave, from one side of his way to the other)
    if (R() < 0.2) P.push({ k: 'p', x: fx - ux * 20 + (R() - 0.5) * half, y: fy - uy * 20 + (R() - 0.5) * half * 0.8, z: 12, vx: (R() - 0.5) * 12, vy: 0, vz: 24 + R() * 14, life: 0.9, c: R() < 0.5 ? '#4e4642' : '#6a625c', s: 3, g: -8, fade: 1 }); }
  // Tier 2: where he flew the ground goes on burning for a while
  function burnOn(api, u, L, half) { if (L.length) (api.B.zonesH || (api.B.zonesH = [])).push({ L, half, t: 3.2, tk: 0, tm: u.team, a: u.atk * u.ap, u }); }
  const zones = (api, dt) => { const B = api.B, Zs = B.zonesH; if (!Zs || !Zs.length || B._zhT === B.time) return; B._zhT = B.time; for (const z of Zs) { z.t -= dt; z.tk -= dt; const [x, y] = z.L[Math.floor(api.R() * z.L.length)]; if (B.parts && B.parts.length < 1200 && api.R() < dt * 40) B.parts.push({ k: 'p', x: x + (api.R() - 0.5) * z.half * 1.5, y: y + (api.R() - 0.5) * z.half * 1.1, z: 1, vx: 0, vy: 0, vz: 18 + api.R() * 16, life: 0.4 + api.R() * 0.2, c: ['#ffd060', '#ff8a24', '#e0481a'][Math.floor(api.R() * 3)], s: 2, g: -14, fade: 1 });
      if (z.tk <= 0) { z.tk = 0.5; for (const v of api.units) if (v.alive && !v.gone && v.team !== z.tm && !v.held && !api.flying(v) && z.L.some(([x, y]) => Math.hypot(v.x - x, (v.y - y) * 1.2) < z.half * 0.8 + v.rad * 0.5)) api.status(v, 'burn', 1.2, z.a * N.strip, z.u); } } B.zonesH = Zs.filter((z) => z.t > 0); };

  // the pictures of his leap, his flight and his landing are painted while he fights on foot, when he will soon fly, the way he is turned then; and while he gathers himself, the way he will really fly (c: his course)
  function ahead(u, n, L) { const E = G.Eight; if (E && E.ahead && E.hermitAhead && u.spr && n) E.ahead({ spr: u.spr, _e8n: n }, E.hermitAhead[L]); }
  const wayTo = (c) => { const W = G.Eight && G.Eight.WAYS; return W ? W[((Math.round(Math.atan2((c.y1 - c.y0) * 2.2, c.x1 - c.x0) / (Math.PI / 4)) % 8) + 8) % 8][0] : null; };
  PS.hermit_dragon = {
    onStart(api, u) { u.hover = false; u.flyAlt = 0; if (!u.transformed) return; // he turns: fire goes out from him on every side
      const [k, r] = N.burst, m = u.atk * u.ap * k, B = api.B; u.mana = u.manaMax * N.first; u._hT = B.time; u._hD = clamp(u.atkT || 0, 0.42, 0.72); /* (for the eye only: he is seen unfolding, js/eight/hermit.js, as long as he has till his first blow) */ api.FX.ring(u.x, u.y, r, '#ff8a24'); api.FX.ring(u.x, u.y, r * 0.6, '#ffd060'); api.S.play('boom', { vol: 0.7 }); B.shake = Math.max(B.shake || 0, 6); api.T.ignite(u.x, u.y, r * 0.8, 0.8);
      if (B.parts && B.parts.length < 1250) for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283, s = 60 + (i * 37) % 60; B.parts.push({ k: 'p', x: u.x + Math.cos(a) * 6, y: u.y + Math.sin(a) * 4, z: 3 + (i % 5) * 5, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.55, vz: 14 + (i % 4) * 10, life: 0.4 + (i % 5) * 0.07, c: ['#ffe28a', '#ff9a2a', '#e8541a', '#a02a10'][i % 4], s: i % 3 ? 2 : 3, g: 10, fade: 1 }); }
      for (const v of api.enemies(u)) if (here(v) && !api.flying(v) && api.dist(u, v) < r + v.rad) { api.damage(u, v, m, { type: 'fire', fire: true, knock: 60 }); if (v.alive) api.status(v, 'burn', 3, u.atk * u.ap * N.burn, u); } },
    onTick(api, u, dt) { zones(api, dt); if (!u._lf) { const n = u._e8n; if (n && u.mana > u.manaMax * 0.8 && u._hvn !== n) { u._hvn = n; ahead(u, n, 'flight'); ahead(u, n, 'heave'); } return; } if (u.channel && !(u.held || u.stun > 0 || u.grounded > 0)) return; if (!u.channel || u.grounded > 0) over(u); }, // (struck out of the air, or stunned: that was his flight)
  };

  // ---------- where he turns up, what is said of him ----------
  const late = () => { const F = G.FLAVOR && G.FLAVOR.u; if (F) { if (!F.dragon_hermit) F.dragon_hermit = 'He asked to be left alone. He asked nicely.'; if (!F.hermit_dragon) F.hermit_dragon = 'Three hundred years of peace and quiet, over in one swing.'; } const H = G.BIOME_THEME; if (H) for (const b of ['volcano', 'forest', 'tundra', 'magma', 'caves']) if (H[b] && H[b].home && H[b].home.add) H[b].home.add('dragon_hermit'); };
  if (typeof window !== 'undefined') window.addEventListener('load', late);
  G.Hermit = { N, course };
})();
