// ===== WARCAMP — Miasmar the Plague, Demon Lord of Pestilence: a final boss of stage 3-3 =====
// One of the three final bosses (js/finalboss.js draws one per run). The Shepherd of the Dead: gaunt, robed and hooded behind a
// beaked mask of bone, he walks with a tall crook from whose curl a censer-bell swings. The censer leaves clouds of plague where
// it passes, he sends swarms of flies, and he calls the damned to him. All through this first fight his flies settle on every one
// of your troops that falls: they are his. When the last of his court is down the usual victory box appears; its "Continue to
// accolades" button is a trap: his flies rot the box away and his crook drags off what is left. His mask breaks, and he rises as
// Miasmar Unmasked, and with him rise ALL of your troops that fell in the first phase, where they fell, at 75% of their strength,
// to fight for him (as a Plague Bearer's victims do). Beating him a second time is the true victory (js/runend.js).
//
// His pictures are painted in js/eight/miasmar.js. His entry in G.FINAL_BOSSES (the interface: js/finalboss.js):
//   army(stage)             his court for the 3-3 boss node (demons only), Miasmar at the back
//   army2()                 phase 2 after a reload (s.plaguePhase === 2): the unmasked one with the risen dead kept in s.plagueDead
//   scene(getB, s, restart) the controller, with the flies and the crook
//   revive(B, o)            Miasmar Unmasked where he fell, and the dead with him (also used by the tests)
(() => {
  const A = G.Art;
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});
  const ICHOR = '#c8f04a', ICHOR_D = '#7a9a1e', PALE = '#f4ffc0', BRUISE = '#a06ab0', FLY = '#14100e';
  // the risen: 75% of the health and the bite they had, a little slower (they shamble)
  const FLOCK = { hp: 0.75, atk: 0.75, spd: 0.85 };
  // balance (work/miasmar/bal.js): budget: his court; hp2 / atk2: his second form's share of its card
  const TUNE = { budget: 0.44, hp2: 0.47, atk2: 0.45 };

  // ======================================================================================
  // UNIT DATA (hidden from shops and packs: only ever fought as the final boss)
  // ======================================================================================
  const U = {
    miasmar: { name: 'Miasmar the Plague', cardName: 'Miasmar', race: 'Demons', cls: null, rarity: 'mythic', count: 1, hp: 1000, atk: 38, armor: 38,
      range: 32, speed: 21, aspd: 1.6, cost: 10, sprite: 'miasmar', weapon: 'club', big: true, rad: 22, poise: 400, foot: [6, 'bare'], body: 'biped',
      hidden: true, enemyOnly: true, dmgType: 'poison', resist: { poison: 1, frost: 0.5 }, passive: 'miasmar', biomes: ['throne'],
      passiveDesc: 'Shepherd of the Dead: his flies settle on every one of your troops that falls. When his mask breaks, all of them rise again and fight for him, at 75% strength.',
      ability: { id: 'miasmar_censer', mana: 60, name: 'Censer of Plague', desc: 'Demon Lord of Pestilence. In turn: leaves a cloud of plague that hangs over your troops, sends swarms of flies that sicken whoever they find, and calls the damned to his side. Beware: every one of your troops that falls while he wears his mask will rise and fight for him, at 75% strength, once it breaks.' } },
    miasmar_unmasked: { name: 'Miasmar Unmasked', race: 'Demons', cls: null, rarity: 'mythic', count: 1, hp: 1350, atk: 70, armor: 42,
      range: 34, speed: 24, aspd: 1.35, cost: 10, sprite: 'miasmar2', weapon: 'club', big: true, rad: 25, poise: 600, foot: [7, 'bare'], body: 'biped',
      hidden: true, enemyOnly: true, dmgType: 'poison', resist: { poison: 1, frost: 0.75, fire: 0.25 }, passive: 'miasmar2', biomes: ['throne'],
      ability: { id: 'miasmar_harvest', mana: 48, name: 'The Harvest', desc: 'The mask is broken and his flock has risen: your own fallen, at 75% strength. In turn: the Last Toll (his bell shakes the ground, sickening all around him and freezing the weak in terror), a great swarm of flies, a wide cloud of plague, and the Harvest: he drinks the sickness out of every poisoned foe, hurting them and healing himself.' } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });
  const addFlavor = () => { const F = G.FLAVOR && G.FLAVOR.u; if (!F) return;
    if (!F.miasmar) F.miasmar = 'He counts the dead every night. It helps him sleep.';
    if (!F.miasmar_unmasked) F.miasmar_unmasked = 'The mask was for your sake.'; };
  if (typeof window !== 'undefined') window.addEventListener('load', addFlavor);

  // ======================================================================================
  // ABILITIES AND PASSIVES
  // ======================================================================================
  const TAU = Math.PI * 2;
  const stat = (api, t, type, dur, pw, src) => { if (t && t.alive && api.status) api.status(t, type, dur, pw, src); };
  const headY = (u) => u.y - (u.alt || 0) - (u.z || 0) - u.spr.h * 0.6;
  const motes = (api, x, y, z, n, col, sp = 30) => { const Pp = api.B && api.B.parts; if (!Pp) return;
    for (let i = 0; i < n; i++) { const a = api.R() * 6.283; Pp.push({ k: 'p', x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 2, z: z + api.R() * 6, vx: Math.cos(a) * sp * api.R(), vy: Math.sin(a) * sp * 0.4 * api.R(), vz: 10 + api.R() * 30, life: 0.6 + api.R() * 0.8, c: api.R() < 0.25 ? PALE : api.R() < 0.4 ? '#3a4a14' : col, s: api.R() < 0.3 ? 2 : 1, g: -10, fade: 1 }); } };
  // where his bell hangs in the picture he is standing in (frame.tip: js/eight/miasmar.js), as a place on the field
  const bell = (u) => { const t = u._e8 && u._e8.tip, x = t ? u.x + t[0] * (u._e8s || 1) : u.x + u.face * u.rad * 1.6, z = (u.alt || 0) + (u.z || 0) + (t ? Math.max(4, -t[1]) : u.spr.h * 0.8); return { x, y: u.y, z, sx: x, sy: u.y, sz: z }; };
  // where a cloud does the most harm: the foe with the most others round it, near the one he is after
  const thick = (api, u, t, r) => { let best = t, bn = -1; for (const v of api.enemies(u)) { if (Math.hypot(v.x - u.x, v.y - u.y) > 230) continue; let n = 0; for (const w of api.enemies(u)) if (Math.hypot(w.x - v.x, w.y - v.y) < r) n += 1 + (w === t ? 0.5 : 0); if (n > bn) { bn = n; best = v; } } return best; };

  // Censer of Plague: a cloud that hangs where the bell has passed (the look of the Poison Cloud spell, js/spellfx.js)
  function miasma(api, u, t, r, dur, pw) {
    const v = thick(api, u, t, r); if (!v) return false; const x = v.x, y = v.y, p = u.atk * u.ap * pw; let left = dur, acc = 0.4;
    if (G.SpellFx && G.SpellFx.poison_cloud) { try { G.SpellFx.poison_cloud(api, x, y, { r, d: dur, p, t: 2, e: 1, v: 1 }); } catch (e) { api.FX.ring(x, y, r, ICHOR); } }
    (api.B.tickers || (api.B.tickers = [])).push((dt) => { left -= dt; acc += dt;
      if (acc >= 0.5) { acc -= 0.5; for (const w of api.B.units) if (w.alive && !w.gone && w.team !== u.team && Math.hypot(w.x - x, (w.y - y) * 1.6) < r + w.rad * 0.5) stat(api, w, 'poison', 1.4, p, u.alive ? u : null); }
      return left > 0 && !api.B.over; });
    G.FinalBoss.say(api, u, 'cloud'); api.text(u.x, headY(u) - 18, 'MIASMA', ICHOR, 1.1); api.S.play('puff'); const b = bell(u); motes(api, b.x, b.y, b.z, 14, ICHOR, 36); return true;
  }
  // a knot of flies on the wing: black specks tumbling round each other in a sickly glow
  const swarmLook = (n, k) => (c, p, x, y, t) => { c.save(); c.globalAlpha = 0.28; c.fillStyle = ICHOR_D; c.beginPath(); c.ellipse(x, y, 7 * k, 5 * k, 0, 0, 7); c.fill(); c.globalAlpha = 1;
    for (let i = 0; i < n; i++) { const a = t * (7 + (i % 5) * 1.7) + i * 2.4, r = (2 + (i * 7) % 6) * k, X = Math.round(x + Math.cos(a) * r * 1.3 - Math.sign(p.vx || 0) * (i % 4)), Y = Math.round(y + Math.sin(a * 1.3 + i) * r * 0.8); c.fillStyle = i % 6 === 0 ? ICHOR : FLY; c.fillRect(X, Y, i % 3 ? 1 : 2, 1); } c.restore(); };
  // Swarm: flies find several of your troops at once and bite them sick
  function swarm(api, u, t, n, mul) {
    const L = api.enemies(u).filter((v) => Math.hypot(v.x - u.x, v.y - u.y) < 260); if (!L.length) return false;
    L.sort((a, b) => ((a.status && a.status.poison) ? 1 : 0) - ((b.status && b.status.poison) ? 1 : 0) || Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y)); // (the healthy first)
    const pick = []; if (t && t.alive) pick.push(t); for (const v of L) if (pick.length < n && !pick.includes(v)) pick.push(v);
    const b = bell(u); pick.forEach((v, i) => { const p = api.shoot(u, v, { ...b, kind: 'poison', color: ICHOR, size: 4, dmg: u.atk * u.ap * mul, aoe: 16, speed: 150 + (i % 3) * 16, arc: 14 + (i % 2) * 12, type: 'poison', onHit: (a2, w) => { stat(a2, w, 'poison', 4, u.atk * 0.12, u); } }); if (p) p.look = swarmLook(18, 1); });
    G.FinalBoss.say(api, u, 'swarm'); api.text(u.x, headY(u) - 18, n > 3 ? 'THE SWARM' : 'FLIES', ICHOR, 1.1); api.S.play('flies'); motes(api, b.x, b.y, b.z, 10, FLY, 50); return true;
  }
  // the damned come to his bell (more when few of his court still stand)
  function flockCall(api, u, n, tier) {
    const mine = api.allies ? api.allies(u).length : 0, k = n + (mine <= 2 ? 2 : 0), kinds = ['lemure', 'dretch'].filter((id) => G.UNITS[id]); if (!kinds.length) return false;
    for (let i = 0; i < k; i++) { const a = (i / Math.max(1, k)) * TAU + api.R(), x = u.x + Math.cos(a) * (u.rad + 20), y = u.y + Math.sin(a) * 19, m = api.summon(u, kinds[i % kinds.length], tier, x, y, {});
      if (m) { api.FX.ring(x, y, 12, ICHOR); api.FX.dust(x, y, 5); motes(api, x, y, 2, 6, ICHOR, 20); if (api.T && api.T.crater) api.T.crater(x, y, 4); } }
    G.FinalBoss.say(api, u, 'flock'); api.text(u.x, headY(u) - 20, 'COME, MY LAMBS', ICHOR, 1.25); api.S.play('toll'); api.FX.ring(u.x, u.y, 80, ICHOR_D); { const b = bell(u); motes(api, b.x, b.y, b.z, 8, ICHOR, 60); } return true;
  }
  // a great devil answers the bell, once in each form
  function herald(api, u, tier) {
    if (!G.UNITS.glabrezu || u._herald) return false; const x = u.x + u.face * (u.rad + 34), y = u.y + (u.y < (api.T && api.T.H ? api.T.H / 2 : 140) ? 18 : -18), d = api.summon(u, 'glabrezu', tier, x, y, {}); if (!d) return false;
    u._herald = d; d.maxhp *= 1.5; d.hp = d.maxhp; api.FX.ring(x, y, 40, ICHOR); api.FX.dust(x, y, 24); if (api.T && api.T.crater) api.T.crater(x, y, 11); motes(api, x, y, 4, 22, ICHOR, 50);
    G.FinalBoss.say(api, u, 'herald'); api.text(u.x, headY(u) - 20, 'THE BELL IS ANSWERED', ICHOR, 1.3); api.S.play('toll'); api.B.shake = Math.max(api.B.shake || 0, 7); return true;
  }
  // the Last Toll: the bell shakes the ground; whoever stands near sickens, and the weak freeze in terror
  function lastToll(api, u) {
    const r = 78, b = bell(u); motes(api, b.x, b.y, b.z, 12, PALE, 90); api.FX.ring(u.x, u.y, r, ICHOR); api.FX.ring(u.x, u.y, r * 0.66, BRUISE); motes(api, u.x, u.y, 6, 28, ICHOR, 95);
    for (const v of api.enemies(u)) { if (Math.hypot(v.x - u.x, v.y - u.y) > r + v.rad) continue;
      api.damage(u, v, u.atk * u.ap * 1.05, { type: 'poison', knock: 40 }); stat(api, v, 'poison', 4, u.atk * 0.1, u);
      if (v.alive && api.fear && (v.def && G.RAR[v.def.rarity] ? G.RAR[v.def.rarity].idx : 0) <= 2) api.fear(u, v, 1.2); }
    G.FinalBoss.say(api, u, 'toll'); api.text(u.x, headY(u) - 22, 'THE LAST TOLL', ICHOR, 1.3); api.S.play('toll'); api.S.play('boom'); api.B.shake = Math.max(api.B.shake || 0, 7); return true;
  }
  // the Harvest: he drinks the sickness out of every poisoned foe
  function harvest(api, u) {
    const L = api.enemies(u).filter((v) => v.status && v.status.poison && Math.hypot(v.x - u.x, v.y - u.y) < 220); if (!L.length) return false; let n = 0;
    for (const v of L) { api.damage(u, v, u.atk * u.ap * 0.7, { type: 'poison' }); if (n++ < 6) api.heal(u, u.maxhp * 0.012);
      const x0 = v.x, y0 = v.y - v.spr.h * 0.5, B = api.B, t0 = B.time, dur = 0.55; (B.airFx || (B.airFx = [])).push({ draw(c, now) { const a = (now - t0) / dur; if (a > 1) return false; for (let i = 0; i < 9; i++) { const q = a * 1.5 - i * 0.055; if (q < 0 || q > 1) continue; const e = q * q * (3 - 2 * q), X = x0 + (u.x - x0) * e, Y = y0 + (u.y - (u.alt || 0) - u.spr.h * 0.55 - y0) * e - Math.sin(q * Math.PI) * 14; c.fillStyle = i % 3 ? ICHOR : PALE; c.fillRect(X | 0, Y | 0, i < 3 ? 2 : 1, i < 3 ? 2 : 1); } return true; } }); }
    G.FinalBoss.say(api, u, 'harvest'); api.text(u.x, headY(u) - 22, 'THE HARVEST', PALE, 1.35); api.S.play('flies'); api.FX.ring(u.x, u.y, 40, ICHOR); return true;
  }
  AB.miasmar_censer = (api, u, t) => {
    const step = (u._mc = ((u._mc || 0) + 1) % 3); u.swing = 0.6; t = t || api.nearest(u, api.enemies(u));
    if (step === 1) miasma(api, u, t, 40, 5, 0.17) || swarm(api, u, t, 3, 1);
    else if (step === 2) swarm(api, u, t, 3, 1) || miasma(api, u, t, 40, 5, 0.17);
    else if (!herald(api, u, 2)) flockCall(api, u, 2, 2);
  };
  AB.miasmar_harvest = (api, u, t) => {
    const step = (u._mc = ((u._mc || 0) + 1) % 4); u.swing = 0.6; t = t || api.nearest(u, api.enemies(u));
    if (step === 1) lastToll(api, u);
    else if (step === 2) swarm(api, u, t, 6, 0.9);
    else if (step === 3) miasma(api, u, t, 52, 6, 0.17);
    else harvest(api, u) || lastToll(api, u);
  };

  // the crook comes down: whoever stands beside the one it hits is caught by the bell
  const smash = (api, u, t, r, mul) => { if (!t) return; const x = t.x, y = t.y;
    for (const v of api.enemies(u)) if (v !== t && v.alive && !api.flying(v) && Math.hypot(v.x - x, v.y - y) < r + v.rad) { api.damage(u, v, u.atk * u.ap * mul, { type: 'poison', knock: 30 }); stat(api, v, 'poison', 2.5, u.atk * 0.06, u); }
    api.FX.dust(x, y, 6); if (api.R() < 0.4) api.FX.ring(x, y, r, ICHOR_D); };
  const rot = (api, u, dt, r, pw, bare) => { // sickness hangs about him
    u._rotT = (u._rotT || 0) - dt;
    if (api.R() < dt * (bare ? 16 : 8)) { const a = api.R() * TAU; motes(api, u.x + Math.cos(a) * u.rad * 0.8, u.y + Math.sin(a) * 4, api.R() * u.spr.h * (bare ? 0.8 : 0.5), 1, api.R() < 0.4 ? FLY : bare ? ICHOR : '#6a7a2a', 12); }
    if (u._rotT > 0) return; u._rotT = 1;
    for (const v of api.enemies(u)) if (v.alive && Math.hypot(v.x - u.x, v.y - u.y) < r + v.rad) { api.damage(u, v, u.atk * pw, { type: 'poison', dot: true }); stat(api, v, 'poison', 2, u.atk * 0.05, u); } };

  // ---- the dead of the first phase ----
  // every troop of yours that lies on the field: the player's own (no summons, nobody already raised by a plague)
  const mine = (v) => !v.alive && !v.eaten && !v.summoned && !v.zombie && v.def && !v.def.hidden && (v.charm ? v.charm.team : v.team) === 0;
  const fallen = (B) => B.units.filter(mine);
  // his flies settle on them, so that nobody can say they weren't warned
  function claim(B, v) { v._plagued = true; const t0 = B.time, x = v.x, y = v.y, k = Math.min(2.2, 0.8 + v.rad / 12), sd = (x * 13 + y * 7) % 97, api = B.api; if (api) api.FX.text(x, y - 14, 'CLAIMED', ICHOR, 0.75);
    (B.sortFx || (B.sortFx = [])).push({ y: y + 1, done: () => !!v._risen, draw(c, now) { const a = Math.min(1, (now - t0) / 0.8); c.save(); c.globalAlpha = 0.16 * a; c.fillStyle = ICHOR; c.beginPath(); c.ellipse(x, y, 9 * k, 4 * k, 0, 0, 7); c.fill(); c.globalAlpha = a;
      for (let i = 0; i < 6 + 2 * k; i++) { const w = now * (3.4 + (i % 4)) + i * 2.1 + sd, r = (3 + (i * 5) % 7) * k; c.fillStyle = i % 5 === 0 ? ICHOR : FLY; c.fillRect(Math.round(x + Math.cos(w) * r), Math.round(y - 4 - (i % 5) * 2 * k + Math.sin(w * 1.7) * 2.4), 1, 1); } c.restore(); } }); }
  const watch = (B) => { if (B._plagueWatch) return; B._plagueWatch = true; let T = 0; (B.tickers || (B.tickers = [])).push((dt) => { if ((T += dt) > 0.25) { T = 0; for (const v of B.units) if (!v._plagued && mine(v)) claim(B, v); }
    if (B.over && B.winner === 0 && !B._flock && B.finalPhase !== 2) { B._flock = fallen(B); for (const v of B.units) if (v.alive && v.status) v.status.poison = null; } // (the first phase is won: these are his dead, and the sickness lets go of the living)
    return B.finalPhase !== 2; }); };
  // they get up where they fell, one after another, nearest to him first
  function riseAll(B, u, first) {
    const L = (B._flock || fallen(B)).slice().sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y)); if (!L.length) return 0; const step = Math.min(0.09, 2.4 / L.length);
    L.forEach((v, i) => { v._plagued = true;
      B.rises.push({ t: first + i * step, x: v.x, y: v.y, id: v.def.id, tier: v.card && v.card.tier || v.tier || 1, team: u.team, uid: (v.card && v.card.uid) || 'z', k: FLOCK, u: v, late: 0.5, up: (z) => { v._risen = true; z.face = u.face; z.stun = Math.max(z.stun || 0, 0.5); z.flash = 0.3;
        for (const K of ['dying', 'decals']) if (B[K]) B[K] = B[K].filter((d) => d.u !== v); // (the body itself gets up)
        B.api.FX.ring(z.x, z.y, 10 + z.rad, ICHOR); motes(B.api, z.x, z.y, 2, 7, ICHOR, 24); } }); });
    return L.length;
  }

  PS.miasmar = {
    onStart(api, u) { u.stunImm = true; u._mc = 0; watch(api.B); },
    onTick(api, u, dt) { rot(api, u, dt, 40, 0.08, false); },
    onHit(api, u, t) { smash(api, u, t, 20, 0.4); },
    onDeath(api, u) { // he doesn't die: he sinks to his knees on his crook, the light behind the mask going out, until...
      const B = api.B; B.finalFall = { x: u.x, y: u.y, face: u.face, t: 0, spr: u.spr, tick: 0 }; // (the husk: js/finalboss.js)
      api.FX.ring(u.x, u.y, 60, ICHOR); motes(api, u.x, u.y, u.spr.h * 0.5, 30, FLY, 80); api.FX.dust(u.x, u.y, 26);
      api.text(u.x, headY(u) - 24, 'MIASMAR FALLS...', '#eaf8c0', 1.4); api.S.play('toll'); B.shake = Math.max(B.shake || 0, 10); return 'vanish'; },
  };
  PS.miasmar2 = {
    onStart(api, u) { u.stunImm = true; u._mc = 0; },
    onTick(api, u, dt) { rot(api, u, dt, 52, 0.11, true); },
    onHit(api, u, t) { smash(api, u, t, 28, 0.5); },
    onDeath(api, u) { // the true death: the hive empties
      api.FX.ring(u.x, u.y, 90, ICHOR); api.FX.ring(u.x, u.y, 60, BRUISE); motes(api, u.x, u.y, u.spr.h * 0.5, 40, FLY, 130); motes(api, u.x, u.y, u.spr.h * 0.5, 40, ICHOR, 110); api.FX.explosion(u.x, u.y, 36);
      api.text(u.x, headY(u) - 26, 'THE PLAGUE IS ENDED', '#ffffff', 1.6); api.S.play('toll'); api.S.play('boom'); api.B.shake = Math.max(api.B.shake || 0, 14); return false; },
  };

  // ======================================================================================
  // THE SECOND PHASE: he rises where he fell, and his flock with him
  // ======================================================================================
  function revive(B, o = {}) {
    if (!B || !B.api) return null;
    const f = B.finalFall || (() => { const d = B.units.find((u) => u.def && u.def.id === 'miasmar'); return d ? { x: d.x, y: d.y, face: d.face } : { x: (B.T && B.T.W ? B.T.W : 640) - 90, y: (B.T && B.T.H ? B.T.H : 272) / 2, face: -1 }; })();
    const u = B.api.summon(null, 'miasmar_unmasked', 1, f.x, f.y, { team: 1 }); if (!u) return null;
    u.summoned = false; u.card.boss = true; u.card.uid = 'boss2';
    u.maxhp *= TUNE.hp2; u.hp = u.maxhp; u.atk *= TUNE.atk2; u.face = f.face || -1; u.mana = u.manaMax * 0.5;
    B.finalFall = null; B.finalPhase = 2; B.over = false; B.winner = -1; B.endT = 0;
    B.sdShift = B.time; // the overtime clock starts over for his last stand
    const api = B.api; api.FX.ring(u.x, u.y, 96, ICHOR); api.FX.ring(u.x, u.y, 64, BRUISE); motes(api, u.x, u.y, 4, 60, ICHOR, 120); motes(api, u.x, u.y, 40, 30, FLY, 120);
    if (api.T && api.T.crater) api.T.crater(u.x, u.y, 18); api.S.play('roar'); api.S.play('toll'); B.shake = Math.max(B.shake || 0, 16);
    for (const v of api.enemies(u)) if (v.alive && Math.hypot(v.x - u.x, v.y - u.y) < 70 + v.rad && !v.big) { const d = Math.hypot(v.x - u.x, v.y - u.y) || 1; v.vx = (v.x - u.x) / d * 160; v.vy = (v.y - u.y) / d * 60; v.vz = 40; } // the blast shoves back whoever stood over his body
    const n = riseAll(B, u, 0.55); G.FinalBoss.say(api, u, n ? 'rise' : 'alone'); api.text(u.x, u.y - u.spr.h - 30, n ? 'RISE, MY FLOCK' : 'THE MASK IS BROKEN', ICHOR, 1.8);
    if (!o.quiet && G.setMusic) G.setMusic('final');
    return u;
  }

  // ======================================================================================
  // SCENE CONTROLLER (js/finalboss.js): the flies come for the box, it rots, and his crook drags away what is left
  // ======================================================================================
  const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // his crook, laid on its side as it reaches in from the right (the curl at the left end, his hand far along it), and the bell under it; painted once
  const art = {};
  const crookArt = () => art.crook || (art.crook = (() => {
    const S = G.Hy.sheet({ w: 250, h: 96, x: 0, y: 0 }), W = '#3c2c2a', W2 = '#4e3a34';
    S.part('haft', { z: 0 }); S.tube([[62, 62, 5.2], [100, 64.5, 4.8], [150, 63, 5.2], [200, 65, 5], [262, 64, 5.4]], S.mat(W, { tex: 'wood' }), {});
    S.part('curl', { z: 4, kin: ['haft'] }); S.tube([[74, 62, 5.4], [50, 60, 5.8], [27, 50, 5.6], [18, 33, 5.2], [27, 17, 4.6], [44, 14, 4], [54, 24, 3.4], [50, 34, 2.6], [43, 34, 1.4]], S.mat(W, { tex: 'wood' }), {});
    S.part('thorns', { z: 6 }); for (const [x, y, a, l] of [[22, 46, 2.6, 10], [16, 30, 3.3, 9], [28, 13, 4.2, 9], [92, 60, -1.9, 8], [168, 59, -1.4, 9], [214, 61, -1.8, 8]]) S.tube([[x, y, 2.4], [x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6, 1.4], [x + Math.cos(a) * l, y + Math.sin(a) * l, 0.4]], S.mat(W2, { tex: 'horn' }), {});
    S.part('moss', { z: 7 }); for (const [x, y, r] of [[36, 56, 3.4], [41, 58, 2.6], [112, 60, 3], [117, 61, 2.4], [186, 60, 3]]) S.ball(x, y, r, r * 0.7, 0, S.mat('#7a8a2e', { tex: 'fur' }), {});
    // the bandaged arm along the haft, thin black fingers closed round it
    S.part('arm', { z: 9 }); S.tube([[262, 40, 13], [216, 46, 9.6], [178, 55, 7.2], [162, 58, 6.6]], S.mat('#b8a888', { tex: 'cloth' }), {}); for (let i = 0; i < 8; i++) { const x = 172 + i * 11, q = 56 - i * 1.7, r = 7.2 + i * 0.7; S.line(x - 2, q - r + 1, x + 4, q + r - 1, 1, '#7c6c52', { on: 1 }); }
    S.tube([[196, 58, 3], [204, 74, 2], [208, 84, 0.6]], S.mat('#a89878', { tex: 'cloth' }), {}); // (a loose end)
    S.part('hand', { z: 13 }); S.ball(156, 60, 8.4, 6.4, 0.1, S.mat('#2a2426', { tex: 'hide' }), {}); for (let i = 0; i < 4; i++) S.tube([[150 + i * 4.6, 54, 2.7], [147 + i * 4.8, 64, 2.6], [150 + i * 4.8, 72, 1.9], [154 + i * 4.8, 76, 0.5]], S.mat('#2a2426', { tex: 'hide' }), {});
    return S.done({ line: '#0e0a0c' }); })());
  const bellArt = () => art.bell || (art.bell = (() => {
    const S = G.Hy.sheet({ w: 46, h: 58, x: 0, y: 0 }), I = S.mat('#5c5c66', { tex: 'metal' });
    S.part('ring', { z: 0 }); S.tube([[23, 3, 1.6], [28, 7, 1.6], [23, 12, 1.6], [18, 7, 1.6], [23, 3, 1.6]], I, {});
    S.part('bell', { z: 4 }); S.tube([[23, 12, 5], [23, 18, 10], [23, 30, 12.4], [23, 40, 15.5], [23, 43, 17]], I, { raw: 1 }); S.ball(23, 43, 18, 4, 0, I, {});
    for (const [x, y] of [[14, 26], [23, 27], [32, 26], [17, 35], [29, 35]]) { S.ball(x, y, 2.4, 3.2, 0, S.mat('#c8f04a', { tex: 'glow' }), { on: 1, ink: 1 }); }
    S.part('clapper', { z: 2 }); S.ball(23, 50, 4, 4.4, 0, S.mat('#3a3a42', { tex: 'metal' }), {});
    return S.done({ line: '#0c0a0e' }); })());
  const CELL = 5; // (the box rots away in cells this large)
  const cine = {
    start(c2, ctl, B) { Object.assign(c2, { flies: [], dust: [], gone: new Set(), bell: { a: 0.35, v: 0 } });
      for (let i = 0; i < 150; i++) { const side = i % 4, x = side === 0 ? -20 : side === 1 ? G.W + 20 : Math.random() * G.W, y = side === 2 ? -20 : side === 3 ? G.H + 20 : Math.random() * G.H; c2.flies.push({ x, y, tx: c2.x + Math.random() * c2.w, ty: c2.y + Math.random() * c2.h, d: Math.random() * 0.5, p: Math.random() * 9, s: Math.random() < 0.3 ? 2 : 1 }); }
      G.Sfx.play('flies'); if (B) B.shake = Math.max(B.shake || 0, 3); },
    update(c2, dt, ctl, B) {
      const T = c2.t;
      if (!c2.buzz && T > 0.5) { c2.buzz = true; G.Sfx.play('flies'); }
      if (!c2.spoke && T > 0.9) { c2.spoke = true; if (G.Voice) G.Voice.say('miasmar', 'YOUR DEAD ARE MINE.'); }
      if (!c2.tolled && T > 1.45) { c2.tolled = true; G.Sfx.play('toll'); if (B) B.shake = Math.max(B.shake || 0, 7); }
      if (!c2.pulled && T > 1.72) { c2.pulled = true; G.Sfx.play('packTear'); G.Sfx.play('creak'); if (B) B.shake = Math.max(B.shake || 0, 12); }
      // the flies settle on the box and crawl over it, then follow the crook away
      const off = pull(T); for (const f of c2.flies) { const k = clamp01((T - f.d) / 0.7); if (T > 2.1 && Math.random() < dt * 2) { f.tx = Math.random() * G.W; f.ty = -30; } else if (k >= 1 && Math.random() < dt * 3) { f.tx = c2.x + Math.random() * c2.w; f.ty = c2.y + Math.random() * c2.h; }
        const X = f.tx + (T < 2.1 ? off : 0), q = Math.min(1, dt * (T < 0.9 ? 5 : 3.2)); if (T > f.d) { f.x += (X - f.x) * q + Math.sin(T * 21 + f.p) * 1.2; f.y += (f.ty - f.y) * q + Math.cos(T * 17 + f.p * 2) * 1.2; } }
      for (const p of c2.dust) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.l -= dt; } c2.dust = c2.dust.filter((p) => p.l > 0);
      // the bell swings on its chain as the crook moves
      const x = crookX(c2, T), ax = (x - (c2.cx == null ? x : c2.cx)) / Math.max(0.001, dt); const acc = (ax - (c2.cv || 0)) / Math.max(0.001, dt); c2.cx = x; c2.cv = ax; const b = c2.bell; b.v += (-30 * Math.sin(b.a) - Math.max(-16, Math.min(16, acc * 0.0045)) * Math.cos(b.a) - b.v * 1.9) * dt; b.a = Math.max(-0.75, Math.min(0.75, b.a + b.v * dt));
    },
    draw(c, c2, ctl, B, t) {
      const T = c2.t, sh = (B && B.shake ? Math.min(6, B.shake) : 0) * (T < 2.6 ? 1 : 0);
      const dim = 0.62 * (1 - 0.3 * clamp01(T / 1.2)) * (1 - clamp01((T - 1.9) / 1.1)); if (dim > 0) { c.fillStyle = `rgba(8,10,4,${dim})`; c.fillRect(0, 0, G.W, G.H); }
      const fog = 0.5 * clamp01(T / 0.8) * (1 - clamp01((T - 2.3) / 0.7)); if (fog > 0) { const g = c.createLinearGradient(0, G.H * 0.45, 0, G.H); g.addColorStop(0, 'rgba(122,154,30,0)'); g.addColorStop(1, `rgba(122,154,30,${fog})`); c.fillStyle = g; c.fillRect(0, G.H * 0.45, G.W, G.H * 0.55); }
      c.save(); c.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh); const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
      const off = pull(T), bx = c2.x + off, by = c2.y, W = c2.w, H = c2.h, k = Math.max(1.5, Math.min(2.6, H / 82)), cx = crookX(c2, T), cy = by + H * 0.3;
      // the box, as it was when the button was pressed: a stain spreads in from its edges, and what is rotten through falls out as dust
      if (T < 2.6) { const nx = Math.ceil(W / CELL), ny = Math.ceil(H / CELL), S0 = c2.snap, sx = S0 ? S0.width / W : 1, sy = S0 ? S0.height / H : 1, front = (T - 0.35) / 1.5, tilt = clamp01((T - 1.72) / 0.5) * 0.1;
        c.save(); c.translate(bx + W, by + H / 2); c.rotate(tilt); c.translate(-bx - W, -by - H / 2);
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const e = Math.min(i / nx, 1 - i / nx, (j / ny) * 0.9, (1 - j / ny) * 0.9) * 2, need = e * 0.62 + hash(i, j) * 0.42 + hash(i >> 2, (j >> 2) + 50) * 0.3, r = front * 1.35 - need; if (r > 0.42) { const id = j * nx + i; if (!c2.gone.has(id)) { c2.gone.add(id); if (c2.dust.length < 260 && hash(i + 9, j) < 0.55) c2.dust.push({ x: bx + i * CELL, y: by + j * CELL, vx: (hash(i, j + 3) - 0.5) * 30 + off * 0.2, vy: 10 + hash(j, i) * 20, l: 0.7 + hash(i + 1, j + 7) * 0.7, c: hash(i, j + 11) < 0.4 ? '#4a5418' : hash(i, j + 11) < 0.7 ? '#2a2414' : '#8a9a34' }); } continue; }
          const x = bx + i * CELL, y = by + j * CELL, w = Math.min(CELL, W - i * CELL), h = Math.min(CELL, H - j * CELL), drip = r > 0.2 ? (r - 0.2) * 10 : 0;
          if (S0) c.drawImage(S0, i * CELL * sx, j * CELL * sy, w * sx, h * sy, x, y + drip, w + 0.4, h + 0.4); else { c.fillStyle = '#211826'; c.fillRect(x, y + drip, w + 0.4, h + 0.4); }
          if (r > 0) { c.fillStyle = r > 0.24 ? `rgba(24,22,8,${Math.min(0.9, r * 2)})` : `rgba(86,100,24,${Math.min(0.72, 0.25 + r * 2.4)})`; c.fillRect(x, y + drip, w + 0.4, h + 0.4); } }
        c.restore(); }
      for (const p of c2.dust) { c.globalAlpha = Math.min(1, p.l * 2); c.fillStyle = p.c; c.fillRect(p.x | 0, p.y | 0, 3, 3); } c.globalAlpha = 1;
      // the crook: in from the right, over the box, round what is left of it, and away with it
      if (T > 0.85 && cx < G.W + 40) { const a = crookArt(), b = bellArt(), X = Math.round(cx), Y = Math.round(cy + Math.sin(T * 5) * 2); c.drawImage(a.c, X - Math.round(a.ax * k), Y - Math.round((a.ay + 40) * k), Math.round(a.c.width * k), Math.round(a.c.height * k));
        if (X + 250 * k < G.W) for (let x = X + 236 * k; x < G.W + 20; x += 40 * k) c.drawImage(a.c, a.c.width - 60, 0, 40, a.c.height, x, Y - Math.round((a.ay + 40) * k), Math.ceil(40 * k), Math.round(a.c.height * k));
        const hx = X + 44 * k, hy = Y - 6 * k; c.save(); c.translate(hx, hy); c.rotate(c2.bell.a); for (let i = 0; i < 3; i++) { c.fillStyle = '#0c0a0e'; c.fillRect(-2 * k, i * 5 * k, 4 * k, 5 * k); c.fillStyle = i % 2 ? '#8a8a96' : '#5c5c66'; c.fillRect(-1 * k, i * 5 * k + k, 2 * k, 3 * k); } c.drawImage(b.c, -Math.round(b.c.width * k / 2), Math.round(13 * k), Math.round(b.c.width * k), Math.round(b.c.height * k)); c.restore();
        const s = Math.sin(c2.bell.a), Bx = hx - s * 50 * k, By = hy + Math.cos(c2.bell.a) * 50 * k; for (let i = 0; i < 9; i++) { const q = (T * 0.9 + i / 9) % 1; c.globalAlpha = 0.34 * (1 - q); c.fillStyle = i % 3 ? '#9ab83a' : ICHOR; const r = (2 + q * 9) * k * 0.6; c.fillRect(Math.round(Bx + Math.sin(i * 2.3 + T * 2) * 10 * q * k - r / 2), Math.round(By - q * 34 * k), r, r); } c.globalAlpha = 1; }
      for (const f of c2.flies) if (c2.t > f.d) { c.fillStyle = f.p > 8.2 ? ICHOR_D : FLY; c.fillRect(f.x | 0, f.y | 0, f.s + 1, f.s); c.fillStyle = 'rgba(210,220,170,0.5)'; if (((T * 30 + f.p * 9) | 0) & 1) c.fillRect((f.x | 0) - 1, (f.y | 0) - 1, f.s + 2, 1); }
      c.imageSmoothingEnabled = sm;
      if (T > 0.9 && T < 3) { c.globalAlpha = clamp01((T - 0.9) / 0.3) * (1 - clamp01((T - 2.6) / 0.4)); G.txt(c, '"YOUR DEAD ARE MINE."', G.W / 2, Math.max(40, c2.y - 18), ICHOR, 26, 'center', true, true); c.globalAlpha = 1; }
      c.restore();
    },
  };
  function pull(T) { const q = Math.max(0, T - 1.72); return q ? ease(q / 0.75) * (G.W * 0.95) : 0; }
  function crookX(c2, T) { const home = c2.x + c2.w * 0.5 - 46; return T < 1.5 ? G.W + 40 + (home - G.W - 40) * ease((T - 0.85) / 0.65) : home + pull(T) * 1.02; } // (the left end of the curl)

  // what the save keeps of the first phase for a reload in the second: the dead, card by card
  const dead = (B) => { const M = new Map(); for (const v of B._flock || fallen(B)) { const uid = (v.card && v.card.uid) || v.def.id, k = uid + '|' + v.def.id, o = M.get(k); if (o) o.n++; else M.set(k, { id: v.def.id, tier: (v.card && v.card.tier) || 1, n: 1 }); } return [...M.values()]; };
  function scene(getB, s, restart) {
    addFlavor();
    return G.FinalBoss.controller(getB, s, restart, {
      phaseKey: 'plaguePhase', p1Key: 'plagueP1', revive: (B) => revive(B), sprite2: 'miasmar2', riseAt: 2.6, spawnAt: 2.2, cine, fallen: (B, s2) => { s2.plagueDead = dead(B); },
      col: { husk: '#2c2c1e', a: '#9ac02a', b: '#6a3a6a', core: '#f8ffe0', ring: ICHOR, tint: ICHOR },
      riseFx: (api, f, dt) => { if (Math.random() < dt * 40) motes(api, f.x + (Math.random() - 0.5) * 50, f.y + (Math.random() - 0.5) * 10, 2, 1, Math.random() < 0.5 ? FLY : ICHOR, 34); },
    });
  }
  // phase 2 after a reload: the fight restarts in his last form, with the same dead beside him (js/battle.js: card.plague)
  function army2() {
    const s = (G.Run && G.Run.s) || {}, a = [{ card: { id: 'miasmar_unmasked', kind: 'unit', tier: 1, boss: true, uid: 'boss2' }, x: G.BOSS_X, y: 146 }], L = (s.plagueDead || []).filter((d) => G.UNITS[d.id]);
    L.forEach((d, i) => { const far = G.UNITS[d.id].ranged, m = Math.min(5, L.length); a.push({ card: { id: d.id, kind: 'unit', tier: d.tier, n: d.n, uid: 'z' + i, plague: FLOCK }, x: (far ? 500 : 400) + Math.floor(i / m) * 26, y: 50 + (((i % m) + 0.5) / m) * 190 }); });
    if (L.length < 2 && G.UNITS.lemure) a.push({ card: { id: 'lemure', kind: 'unit', tier: 3, uid: 'e2' }, x: 430, y: 146 });
    return a;
  }
  // his court at 3-3: the damned and the devils who herd them (demons only)
  const COURT = ['lemure', 'lemure', 'lemure', 'dretch', 'dretch', 'dretch', 'quasit', 'imp', 'glabrezu', 'glabrezu', 'chain_devil', 'horned_devil', 'gorehowler', 'cerberus'];
  function army(stage) { return G.FinalBoss.demonArmy(stage, { pool: COURT, budget: TUNE.budget, boss: 'miasmar' }); }
  function isFinal(kind, s) { return G.FinalBoss.is('miasmar', kind, s); }

  G.Miasmar = { isFinal, army, army2, scene, revive, fallen, crookArt, bellArt, FLOCK, TUNE };
  G.FinalBoss.register({ id: 'miasmar', name: 'Miasmar the Plague', unit: 'miasmar', unit2: 'miasmar_unmasked', phaseKey: 'plaguePhase', p1Key: 'plagueP1',
    fallLine: 'Miasmar falls. The land can breathe again.', voice: 'miasmar', isFinal, army, army2, scene, revive, handSprite: () => crookArt().c,
    tune: TUNE, setBudget: (b) => { TUNE.budget = b; } });
})();
