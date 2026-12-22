// ===== WARCAMP — Orcus, Demon Lord of Undeath: the final boss of stage 3-3 =====
// One of the three final bosses (js/finalboss.js draws one per run). Bloated, ram-horned and bat-winged, he walks on heavy,
// clawed demon legs under a ragged wrap of black fur, and carries the Staff of Orcus (a tall haft of fused bone, shod in
// iron and crowned with a skull), planted beside him at rest and swung two-handed... well, one-handed, he is very large.
// He smashes with the staff, blasts necrotic bolts from it, melts the fallen of both armies into Lemures (the damned
// souls of the Abyss) and calls up a Pit Fiend. His army is demons only. When it falls the usual victory box appears; its
// "Continue to accolades" button is a trap: his
// hand bursts up from below, grabs the box, tears it apart and drags it down, and he rises again where he fell as Orcus
// Ascended (bigger, cracked and burning with grave-fire, a crown of horns, new powers). The battle carries on from where it
// stood. Beating him a second time is the true victory (the Hall of Fame, js/runend.js).
//
// His entry in G.FINAL_BOSSES (the interface: js/finalboss.js), also kept as G.Orcus for old tests:
//   isFinal(kind, s)        the final boss fight, and this run drew Orcus?
//   army(stage)             his court for the 3-3 boss node (demons only), Orcus at the back
//   army2()                 phase 2 army after a reload mid-phase-2 (s.orcusPhase === 2): Orcus Ascended and a demon escort
//   scene(getB, s, restart) the controller (G.FinalBoss.controller with his hand: from below, grabs, tears, drags down)
//   revive(B, o)            spawn Orcus Ascended where he fell and resume the battle (also used by the tests)
(() => {
  const A = G.Art, K = G.SCALE, SH = A.shade;
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});
  const NECRO = '#6aff8a', NECRO_D = '#1a8a4a', VIOLET = '#b06aff';
  // balance (js/finalboss.js tests: about 83% of strong late armies beat phase 1, and 50% of them beat him for good)
  const TUNE = { budget: 0.47, hp2: 0.76, atk2: 0.79 }; // (BALANCE-2: was 0.72 / 0.75; after the stat pass 24 late armies beat him for good 63% of the time, 58% with this) // v0.9.17 (BALANCE-LEAD): phase 2 eased after the legendary/mythic health cuts left late armies weaker going in; // N=40 late armies: 82.5% beat phase 1, 52.5% beat him for good (finalboss/bal4_orcus.txt)

  // ======================================================================================
  // UNIT DATA (hidden from shops and packs: only ever fought as the final boss)
  // ======================================================================================
  const U = {
    orcus: { name: 'Orcus', race: 'Demons', cls: null, rarity: 'mythic', count: 1, hp: 1500, atk: 58, armor: 40,
      range: 30, speed: 22, aspd: 1.55, cost: 10, sprite: 'orcus', weapon: 'club', big: true, rad: 25, poise: 400, foot: [8, 'paw'], body: 'biped',
      hidden: true, enemyOnly: true, dmgType: 'poison', resist: { poison: 1, fire: 0.5, frost: 0.5 }, passive: 'orcus', biomes: ['throne'],
      ability: { id: 'orcus_will', mana: 60, name: 'Staff of Orcus', desc: 'Demon Lord of Undeath. Smashes with the Staff of Orcus and, in turn: blasts a necrotic bolt that rots everything near its target (and feeds him), melts the fallen of both armies into Lemures that fight for him, and calls up a Pit Fiend. A stench of the grave poisons whoever stands beside him.' } },
    orcus_ascended: { name: 'Orcus Ascended', race: 'Demons', cls: null, rarity: 'mythic', count: 1, hp: 1350, atk: 70, armor: 45,
      range: 32, speed: 24, aspd: 1.3, cost: 10, sprite: 'orcus2', weapon: 'club', big: true, rad: 28, poise: 600, foot: [9, 'paw'], body: 'biped',
      hidden: true, enemyOnly: true, dmgType: 'poison', resist: { poison: 1, fire: 0.75, frost: 0.75 }, passive: 'orcus2', biomes: ['throne'],
      ability: { id: 'orcus_doom', mana: 48, name: "Death's Dominion", desc: 'His last form, burning with grave-fire. In turn: Death\'s Toll (a pulse of rot around him that terrifies the weak), a fan of three necrotic bolts, the Damned (more of the fallen melted into Lemures, and Dretches at his side), and a greater Pit Fiend. His smashes splash wider, and grave-fire scorches everyone close to him.' } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });
  const addFlavor = () => { const F = G.FLAVOR && G.FLAVOR.u; if (!F) return;
    if (!F.orcus) F.orcus = 'He has a staff with a skull on it. That should tell you everything about his sense of humour.';
    if (!F.orcus_ascended) F.orcus_ascended = 'You did not win. You only made him angry.'; };
  if (typeof window !== 'undefined') window.addEventListener('load', addFlavor);

  // ======================================================================================
  // ABILITIES AND PASSIVES
  // ======================================================================================
  const stat = (api, t, type, dur, pw, src) => { if (t && t.alive && api.status) api.status(t, type, dur, pw, src); };
  const headY = (u) => u.y - (u.alt || 0) - (u.z || 0) - u.spr.h * 0.6;
  const motes = (api, x, y, z, n, col, sp = 30) => { const Pp = api.B && api.B.parts; if (!Pp) return;
    for (let i = 0; i < n; i++) { const a = api.R() * 6.283; Pp.push({ k: 'p', x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 2, z: z + api.R() * 6, vx: Math.cos(a) * sp * api.R(), vy: Math.sin(a) * sp * 0.4 * api.R(), vz: 10 + api.R() * 30, life: 0.6 + api.R() * 0.6, c: api.R() < 0.3 ? '#e0ffe8' : col, s: 2, g: 0, fade: 1 }); } };

  // the necrotic bolt from the staff: rots everything near where it lands and feeds him a little
  function staffBolt(api, u, t, mul, spread) {
    if (!t) return;
    const n = spread ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const a = Math.atan2(t.y - u.y, t.x - u.x) + (i - (n - 1) / 2) * 0.5, d = i === (n - 1) / 2 ? 0 : 34;
      api.shoot(u, t, { kind: 'poison', color: i === (n - 1) / 2 ? NECRO : '#9aff7a', size: i === (n - 1) / 2 ? 6 : 4, dmg: u.atk * u.ap * (i === (n - 1) / 2 ? mul : mul * 0.55), aoe: i === (n - 1) / 2 ? 34 : 22,
        speed: 200, arc: 10, type: 'poison', aim: { x: t.x + Math.cos(a) * d, y: t.y + Math.sin(a) * d * 0.6 },
        onHit: (a2, v) => { stat(a2, v, 'poison', 4, u.atk * 0.12, u); if (u.alive) a2.heal(u, u.maxhp * 0.012); } });
    }
    api.text(u.x, headY(u) - 18, spread ? 'STAFF OF DEATH ×3' : 'STAFF OF DEATH', NECRO, 1.1);
    motes(api, u.x + u.face * 30, u.y, u.spr.h * 0.7, 10, NECRO, 40);
  }
  // the damned: dead units of either side near him melt into Lemures on his side (a lump of damned flesh as strong as the
  // soul it was, near enough: 45% of its health, 55% of its bite), and Dretches crawl up out of the ground beside him
  function raiseFallen(api, u, max, imps, impTier) {
    const dead = api.B.units.filter((v) => !v.alive && !v._orcRaised && !v.summoned && !v.zombie && !v.gone && v.def && !v.def.hidden && !v.big && !v.heavy && (v.def.cost || 1) <= 4 && Math.hypot(v.x - u.x, v.y - u.y) < 190)
      .sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y)).slice(0, max);
    let made = 0;
    for (const v of dead) {
      v._orcRaised = true;
      const z = api.summon(u, 'lemure', Math.max(1, Math.min(3, v.tier || 1)), v.x, v.y, {}); if (!z) continue;
      z.maxhp = Math.max(z.maxhp, (v.maxhp || 0) * 0.45); z.hp = z.maxhp; z.atk = Math.max(z.atk, (v.atk || 0) * 0.55); z.zombie = true; z.revives = null; made++;
      api.FX.ring(v.x, v.y, 14, NECRO); api.FX.dust(v.x, v.y, 6); motes(api, v.x, v.y, 2, 6, NECRO, 20); api.text(v.x, v.y - z.spr.h - 6, 'DAMNED', NECRO, 0.9);
    }
    const sk = G.UNITS.dretch ? imps + (made ? 0 : 2) : 0;
    for (let i = 0; i < sk; i++) { const a = (i / Math.max(1, sk)) * 6.283 + api.R(), x = u.x + Math.cos(a) * (u.rad + 18), y = u.y + Math.sin(a) * 18;
      const m = api.summon(u, 'dretch', impTier, x, y, {}); if (m) { api.FX.ring(x, y, 12, NECRO); api.FX.dust(x, y, 5); if (api.T && api.T.crater) api.T.crater(x, y, 4); } }
    api.text(u.x, headY(u) - 20, 'RISE, MY DAMNED!', NECRO, 1.25); api.S.play('roar');
    api.FX.ring(u.x, u.y, 80, NECRO);
  }
  // the pit fiend: once per form, while none of his is still standing (it climbs out of a burning pit beside him)
  function pitFiend(api, u, tier) {
    if (!G.UNITS.pit_fiend || (u._dragon && u._dragon.alive) || u._dragonUsed) return false;
    const x = u.x + u.face * (u.rad + 36), y = u.y + (u.y < (api.T && api.T.H ? api.T.H / 2 : 140) ? 18 : -18);
    const d = api.summon(u, 'pit_fiend', tier, x, y, {}); if (!d) return false;
    d.maxhp *= 1.2; d.hp = d.maxhp; // (as tough as the bone dragon he used to call)
    u._dragon = d; u._dragonUsed = true;
    api.FX.ring(x, y, 46, NECRO); api.FX.ring(x, y, 30, VIOLET); api.FX.dust(x, y, 30); if (api.T && api.T.crater) api.T.crater(x, y, 14);
    motes(api, x, y, 4, 30, NECRO, 60); api.text(x, y - 70, 'COME FORTH, PIT FIEND!', NECRO, 1.5); api.S.play('roar'); api.B.shake = Math.max(api.B.shake || 0, 9);
    return true;
  }
  // Death's Toll (Ascended): a ring of rot bursts out of him; the weak freeze in terror (fear: resisted by the rare and up)
  function deathToll(api, u, tier) {
    const r = 74;
    api.FX.ring(u.x, u.y, r, NECRO); api.FX.ring(u.x, u.y, r * 0.7, VIOLET); motes(api, u.x, u.y, 6, 26, NECRO, 90);
    for (const v of api.enemies(u)) { if (!v.alive || Math.hypot(v.x - u.x, v.y - u.y) > r + v.rad) continue;
      api.damage(u, v, u.atk * u.ap * 1.1, { type: 'poison', knock: 40 }); stat(api, v, 'poison', 4, u.atk * 0.1, u);
      const rv = v.def && G.RAR[v.def.rarity] ? G.RAR[v.def.rarity].idx : 0;
      if (v.alive && api.fear && rv <= 2) api.fear(u, v, 1.2); } // the weak (rare and below) freeze in terror
    api.text(u.x, headY(u) - 22, "DEATH'S TOLL", NECRO, 1.3); api.S.play('boom'); api.B.shake = Math.max(api.B.shake || 0, 7);
  }
  // Orcus: bolt → the damned → pit fiend (a bolt instead once the fiend has been called)
  AB.orcus_will = (api, u, t, tier) => {
    const step = (u._wc = ((u._wc || 0) + 1) % 3);
    u.swing = 0.6;
    if (step === 1) staffBolt(api, u, t || api.nearest(u, api.enemies(u)), 2.2, false);
    else if (step === 2) raiseFallen(api, u, 4, 2, 2);
    else if (!pitFiend(api, u, 2)) staffBolt(api, u, t || api.nearest(u, api.enemies(u)), 2.2, false);
  };
  // Ascended: toll → three bolts → the damned (more) → a greater pit fiend (a toll instead once called)
  AB.orcus_doom = (api, u, t, tier) => {
    const step = (u._wc = ((u._wc || 0) + 1) % 4);
    u.swing = 0.6;
    if (step === 1) deathToll(api, u, tier);
    else if (step === 2) staffBolt(api, u, t || api.nearest(u, api.enemies(u)), 2.4, true);
    else if (step === 3) raiseFallen(api, u, 6, 3, 3);
    else if (!pitFiend(api, u, 3)) deathToll(api, u, tier);
  };

  // the smash: the staff lands in a small burst that knocks and rots whoever stands next to the target
  const smash = (api, u, t, r, mul) => { if (!t) return; const x = t.x, y = t.y;
    for (const v of api.enemies(u)) if (v !== t && v.alive && !api.flying(v) && Math.hypot(v.x - x, v.y - y) < r + v.rad) { api.damage(u, v, u.atk * u.ap * mul, { type: 'poison', knock: 34 }); stat(api, v, 'poison', 2.5, u.atk * 0.06, u); }
    api.FX.dust(x, y, 8); if (api.R() < 0.5) api.FX.ring(x, y, r, NECRO_D); };
  const aura = (api, u, dt, r, pw, fire) => {
    u._auraT = (u._auraT || 0) - dt;
    if (api.R() < dt * (fire ? 16 : 7)) { const a = api.R() * 6.283; motes(api, u.x + Math.cos(a) * u.rad * 0.8, u.y + Math.sin(a) * 4, api.R() * u.spr.h * (fire ? 0.8 : 0.3), 1, fire ? NECRO : '#4a7a4a', 12); }
    if (u._auraT > 0) return; u._auraT = 1;
    for (const v of api.enemies(u)) if (v.alive && Math.hypot(v.x - u.x, v.y - u.y) < r + v.rad) { api.damage(u, v, u.atk * pw, { type: 'poison', dot: true }); stat(api, v, 'poison', 2, u.atk * 0.05, u); }
  };
  PS.orcus = {
    onStart(api, u) { u.stunImm = true; u._wc = 0; },
    onTick(api, u, dt) { aura(api, u, dt, 40, 0.08, false); },
    onHit(api, u, t) { smash(api, u, t, 20, 0.4); },
    onDeath(api, u) { // he doesn't die: he falls to his knees, a husk of grey flesh smoking grave-fire, until...
      const B = api.B; B.finalFall = { x: u.x, y: u.y, face: u.face, t: 0, spr: u.spr, tick: 0 }; // (the husk: js/finalboss.js)
      api.FX.ring(u.x, u.y, 60, NECRO); motes(api, u.x, u.y, u.spr.h * 0.5, 30, NECRO, 70); api.FX.dust(u.x, u.y, 30);
      api.text(u.x, headY(u) - 24, 'ORCUS FALLS...', '#c8ffd8', 1.4); api.S.play('roar'); B.shake = Math.max(B.shake || 0, 10);
      return 'vanish';
    },
  };
  PS.orcus2 = {
    onStart(api, u) { u.stunImm = true; u._wc = 0; },
    onTick(api, u, dt) { aura(api, u, dt, 52, 0.12, true); },
    onHit(api, u, t) { smash(api, u, t, 30, 0.55); },
    onDeath(api, u) { // the true death: grave-fire bursts out of him as he falls
      api.FX.ring(u.x, u.y, 90, NECRO); api.FX.ring(u.x, u.y, 60, VIOLET); motes(api, u.x, u.y, u.spr.h * 0.5, 50, NECRO, 110); api.FX.explosion(u.x, u.y, 40);
      api.text(u.x, headY(u) - 26, 'ORCUS IS DESTROYED', '#ffffff', 1.6); api.S.play('boom'); api.B.shake = Math.max(api.B.shake || 0, 14);
      return false;
    },
  };

  // ======================================================================================
  // ART: Orcus (and his ascended form). Depth-buffered volumes, lit like the Balor: every part is a capsule or an
  // ellipsoid with a depth and a normal; the shading pass picks each pixel's tone from the light, the material and a
  // texture in the part's own coordinates (so fur and wrinkles move with the limb), then outlines where volumes overlap.
  // ======================================================================================
  const hex = A.hex;
  const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vnoise = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const frame = (c, k, ax, ay, h, fx, fy, fr) => ({ c, ax: ax * k, ay: ay * k, h: h * k, face: { x: fx * k, y: fy * k, r: fr * k } });
  // where the body bends, for the ragdoll (js/ragdoll.js): drawing units -> canvas pixels relative to the feet anchor.
  // [x, y] a point; [x0, y0, x1, y1, w] what a hand holds, end to end; numbers are lengths; { at, dir, w } a held thing traced from the hand
  const withJ = (fr, k, ax, ay, J) => { const o = {}; for (const key in J) { const v = J[key];
    const seg = (q) => [(q[0] - ax) * k, (q[1] - ay) * k, (q[2] - ax) * k, (q[3] - ay) * k, (q[4] || 1) * k]; // ([[x0, y0, x1, y1, w], ...]: extra bones, headX / bodyX)
    o[key] = Array.isArray(v) ? (v[0] && v[0].segs ? v.map((w) => ({ at: [(w.at[0] - ax) * k, (w.at[1] - ay) * k], near: w.near, segs: w.segs.map(seg) })) : Array.isArray(v[0]) ? v.map(seg) : v.length >= 4 ? seg(v) : [(v[0] - ax) * k, (v[1] - ay) * k])
      : typeof v === 'number' ? v * k : v && v.at ? { at: [(v.at[0] - ax) * k, (v.at[1] - ay) * k], dir: v.dir, w: v.w * k } : v; }
    fr.joints = o; return fr; };

  // ---------- the volume bosses' layers for the turning views (js/turn.js) ----------
  // Their bodies are lit pixel by pixel in one go, so what a part hides is never painted. This keeps every volume under its
  // part's name (at) and, only while a frame's layers are being noted, paints the parts one by one: what shows takes the
  // finished pixel, what is hidden its plain ramp. Drawing the frame itself is untouched. (Orcus, Vharzul, the Chain Queen)
  G.volLayers = (g, PW, PH, k) => {
    const list = [], own = []; let cur = null;
    const L = {
      at(name, o) { cur = { name, o: o || {}, calls: [] }; list.push(cur); },
      wrap: (f, kind) => (...a) => { const p = f(...a); own[p] = list.length - 1; cur.calls.push([kind, a]); return p; }, // kind: 'cap' | 'ell'
      sheet(part, z, col) { own[part] = list.length - 1; cur.calls.push(['sheet', z, col]); }, // a flat painted shape at depth z; col(i): its colour, or null
      paint(img, MAT, PART, ramp) { let on = false; A.part(g, null, { get noted() { on = true; return 1; } }); if (!on) return; // (nobody is noting layers)
        const V = G.FinalBoss.vol(PW, PH, k), N = PW * PH, D = img.data, C = new Array(N), n = Math.hypot(0.48, 0.72, 0.5), lx = -0.48 / n, ly = -0.72 / n, lz = 0.5 / n;
        list.forEach((q, qi) => { if (!q.calls.length) return; V.DEP.fill(-1e9); V.MAT.fill(0);
          for (const [kind, a, col] of q.calls) { if (kind !== 'sheet') { V[kind](...a); continue; } for (let i = 0; i < N; i++) { const c = a > V.DEP[i] && col(i); if (c) { V.put(i, a, 0, 0, 1, 0, 0, 255, 0, 0); C[i] = c; } } }
          const out = new ImageData(PW, PH), O = out.data;
          for (let i = 0; i < N; i++) { const m = V.MAT[i]; if (!m) continue; const j = i * 4, w = MAT[i] ? own[PART[i]] : D[j + 3] > 60 ? 0 : -1; if (w >= 0 && w < qi) continue; // (what shows here is painted earlier: it must stay on top)
            const up = q.o.lift || 0, tone = (dk) => ramp(m, Math.max(0, 0.06 + 0.98 * Math.max(0, V.NX[i] * lx + V.NY[i] * ly + V.NZ[i] * lz) - V.DARK[i] * dk)); // (lift: a far limb, dark in the side view, takes some of the light back as he turns)
            let c = w === qi ? [D[j], D[j + 1], D[j + 2]] : m === 255 ? C[i] : tone(1 - up); if (up && w === qi && m !== 255) { const t = tone(0); c = [c[0] + (t[0] - c[0]) * up, c[1] + (t[1] - c[1]) * up, c[2] + (t[2] - c[2]) * up]; } O[j] = c[0]; O[j + 1] = c[1]; O[j + 2] = c[2]; O[j + 3] = 255; }
          g.clearRect(0, 0, PW, PH); A.part(g, q.name, q.o); g.putImageData(out, 0, 0); A.part(g, null); });
        g.clearRect(0, 0, PW, PH); A.part(g, null); } };
    return L; };
  // ---------- the bosses' sculpting light (Orcus, Vharzul, the Chain Queen) ----------
  // Takes a G.FinalBoss.vol full of volumes and lights it like one carved figure: volumes of one group (o.grp[part]) melt
  // into each other as muscles do under a hide; hollows darken where something stands beside them; whatever is in front
  // throws its shadow away from the light (upper left, toward you). fn(i, x, y, b, m) picks a pixel's colour from b (0..1),
  // with the melted normals in V.NX/NY/NZ and the cast shadow in V.SH; volumes that pass in front get a dark contour.
  G.volShade = (V, img, fn, o = {}) => {
    const { PW, PH, N, k, DEP, NX, NY, NZ, MAT, PART, DARK } = V, grp = o.grp || [], D = img.data;
    const LX = -0.5, LY = -0.68, LZ = 0.54, LL = Math.hypot(LX, LY, LZ), lx = LX / LL, ly = LY / LL, lz = LZ / LL, hl = Math.hypot(lx, ly), dx = lx / hl, dy = ly / hl, rise = lz / hl;
    // work inside the figure's own box, with each pixel's group at hand
    const GP = new Uint8Array(N); let X0 = PW, X1 = -1, Y0 = PH, Y1 = -1; for (let i = 0; i < N; i++) if (MAT[i]) { const x = i % PW, y = (i / PW) | 0; if (x < X0) X0 = x; if (x > X1) X1 = x; if (y < Y0) Y0 = y; if (y > Y1) Y1 = y; GP[i] = grp[PART[i]] || 0; }
    const x0 = Math.max(1, X0), x1 = Math.min(PW - 2, X1), y0 = Math.max(1, Y0), y1 = Math.min(PH - 2, Y1);
    // melt: the depth evens out inside a group (never across a big step), and the slope of that gives the soft normals
    const lim = (o.melt || 4) * k; let A0 = DEP.slice(), B0 = DEP.slice();
    for (let pass = 0; pass < (o.passes || 4); pass++) {
      for (let y = y0; y <= y1; y++) for (let i = y * PW + x0, e = y * PW + x1; i <= e; i++) { const g = GP[i]; if (!g) continue; const c = A0[i]; let s = c * 2, n = 2, v;
        if (GP[i - 1] === g && (v = A0[i - 1]) - c < lim && c - v < lim) { s += v; n++; } if (GP[i + 1] === g && (v = A0[i + 1]) - c < lim && c - v < lim) { s += v; n++; }
        if (GP[i - PW] === g && (v = A0[i - PW]) - c < lim && c - v < lim) { s += v; n++; } if (GP[i + PW] === g && (v = A0[i + PW]) - c < lim && c - v < lim) { s += v; n++; } B0[i] = s / n; }
      const t = A0; A0 = B0; B0 = t; }
    const mixW = o.soft == null ? 0.7 : o.soft;
    for (let y = y0; y <= y1; y++) for (let i = y * PW + x0, e = y * PW + x1; i <= e; i++) { const g = GP[i]; if (!g) continue; const c = A0[i];
      const near = (j) => GP[j] === g && Math.abs(A0[j] - c) < lim, l = near(i - 1), r = near(i + 1), u = near(i - PW), d = near(i + PW);
      const gx = l && r ? (A0[i + 1] - A0[i - 1]) / 2 : r ? A0[i + 1] - c : l ? c - A0[i - 1] : 0, gy = u && d ? (A0[i + PW] - A0[i - PW]) / 2 : d ? A0[i + PW] - c : u ? c - A0[i - PW] : 0;
      const q = Math.sqrt(gx * gx + gy * gy + 1), w = mixW * Math.max(0, Math.min(1, (NZ[i] - 0.12) / 0.4)), ax = NX[i] * (1 - w) - (gx / q) * w, ay = NY[i] * (1 - w) - (gy / q) * w, az = NZ[i] * (1 - w) + w / q, L = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
      NX[i] = ax / L; NY[i] = ay / L; NZ[i] = az / L; }
    const SH = (V.SH = new Float32Array(N)), ring = [], ray = []; for (const r of [1.6, 3.6, 6.5]) for (let a = 0; a < 8; a++) ring.push([Math.round(Math.cos(a * 0.7854 + r) * r * k), Math.round(Math.sin(a * 0.7854 + r) * r * k), r * k]);
    const RN = ring.length, reach = Math.round((o.reach || 20) * k), ao = o.ao == null ? 0.5 : o.ao, shK = o.shadow == null ? 0.55 : o.shadow; for (let s = 2; s <= reach; s++) ray.push([Math.round(dx * s), Math.round(dy * s), s * rise + 1.2 * k]);
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const i = y * PW + x, m = MAT[i]; if (!m) continue; const z = DEP[i];
      let occ = 0; for (let j = 0; j < RN; j++) { const q = ring[j], X = x + q[0], Y = y + q[1]; if (X < X0 || Y < Y0 || X > X1 || Y > Y1) continue; const v = (DEP[Y * PW + X] - z) / q[2] - 0.35; if (v > 0) occ += v < 1 ? v : 1; } // (nothing there: far behind)
      let sh = 0; for (let j = 0; j < ray.length && sh < 1; j++) { const q = ray[j], X = x + q[0], Y = y + q[1]; if (X < X0 || Y < Y0) break; const v = (DEP[Y * PW + X] - z - q[2]) / (3.2 * k); if (v > sh) sh = v < 1 ? v : 1; }
      SH[i] = sh; let b = 0.1 + 0.92 * Math.max(0, NX[i] * lx + NY[i] * ly + NZ[i] * lz) * (1 - shK * sh) - (occ / RN) * ao * 2 - DARK[i];
      b += (((x + y) & 1) - 0.5) * 0.022;
      const col = fn(i, x, y, b, m); if (!col) continue; const q = i * 4; D[q] = col[0]; D[q + 1] = col[1]; D[q + 2] = col[2]; D[q + 3] = 255; }
    const OL = o.outline || [8, 7, 9], dz = (o.depth || 4.5) * k, dg = (o.depthIn || 7) * k;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * PW + x; if (!MAT[i]) continue; const z = DEP[i], p = PART[i], g = GP[i];
      for (let s = 0; s < 4; s++) { const j = s === 0 ? i - 1 : s === 1 ? i + 1 : s === 2 ? i - PW : i + PW; if (MAT[j] && PART[j] !== p && DEP[j] - z > (g && GP[j] === g ? dg : dz)) { const q = i * 4; for (let c = 0; c < 3; c++) D[q + c] = OL[c] + (D[q + c] - OL[c]) * 0.16; break; } } }
    return img; };
  // a tone from a ramp of colours, in half steps between them
  G.volRamp = (cols, b) => { const n = cols.length - 1, t = Math.round(Math.max(0, Math.min(1, b)) * n * 2) / 2, i = Math.min(n - 1, Math.floor(t)), f = t - i, a = cols[i], c = cols[i + 1]; return f ? [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, a[2] + (c[2] - a[2]) * f] : i + f >= n ? c : a; };
  // volumes strung along a path: pts [x, y], radii, depths (each a list as long as pts)
  G.volChain = (cap, pts, rad, z, mat, dark) => { for (let i = 0; i < pts.length - 1; i++) cap(pts[i], pts[i + 1], rad[i], rad[i + 1], z[i], mat, dark); };
  G.volCurve = (a, c, b, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([a[0] * u * u + 2 * c[0] * u * t + b[0] * t * t, a[1] * u * u + 2 * c[1] * u * t + b[1] * t * t]); } return o; };
  // a flat face of something hewn or forged, painted into the volume with one normal: poly in drawing units
  G.volFacet = (V, LAY, poly, z, n, mat, dark, col) => { const { PW, PH, N, k } = V, [c, g] = A.canvas(PW, PH); g.fillStyle = '#fff'; g.beginPath(); poly.forEach(([x, y], i) => (i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k))); g.closePath(); g.fill();
    let x0 = PW, x1 = 0, y0 = PH, y1 = 0; for (const [x, y] of poly) { x0 = Math.min(x0, x * k - 1); x1 = Math.max(x1, x * k + 2); y0 = Math.min(y0, y * k - 1); y1 = Math.max(y1, y * k + 2); } x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(PW, Math.ceil(x1)); y1 = Math.min(PH, Math.ceil(y1)); const w = x1 - x0, h = y1 - y0, part = ++V.n, zz = z * k; if (w < 1 || h < 1) return part;
    const md = g.getImageData(x0, y0, w, h).data, on = (i) => { const x = (i % PW) - x0, y = Math.floor(i / PW) - y0; return x >= 0 && y >= 0 && x < w && y < h && md[(y * w + x) * 4 + 3] > 110; }, L = Math.hypot(...n) || 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (md[(y * w + x) * 4 + 3] > 110) { const i = (y + y0) * PW + x + x0; V.put(i, zz, n[0] / L, n[1] / L, n[2] / L, x, y, mat, part, dark || 0); }
    LAY.sheet(part, zz, (i) => on(i) && col); return part; };
  function orcusArt(pose, tier, P2) {
    const FB = G.FinalBoss, SZ = (P2 ? 0.7 : 0.62) * G.artScale(P2 ? 'orcus2' : 'orcus', tier), k = K * SZ, W = 300, H = 258, PW = Math.ceil(W * k), PH = Math.ceil(H * k), N = PW * PH;
    const ph = pose.walk || 0, atk = pose.atk || 0, sw = Math.sin(ph * Math.PI / 2), cwk = Math.cos(ph * Math.PI / 2), noWand = !!pose.unarmed;
    const cx = 152, by = 252, GA = G.Gait && G.Gait.two(pose, { k, A: 25, up: 11, leg: 58, cad: 0.72, bob: 5, n: 6, f: 1, L: 26, fc: 3, z: 6, kind: 'claw' }), bob = GA ? GA.bob - 3 : Math.abs(cwk) * 1.8; // (GA: walking, js/gait.js)
    const lean = atk === 1 ? -6 : atk === 2 ? 9 : 2;
    const T0 = (x, y) => [cx + x + lean * (-y / 100), by + y - bob];
    const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
    const [cv, g] = A.canvas(PW, PH); g.imageSmoothingEnabled = false; A.part(g, null);
    // materials: 1 hide, 2 horn, 3 claw, 4 wing bone, 5 wing membrane (baked colour), 6 fur, 7 old iron, 8 bone, 9 the dark inside his mouth, 10 leather
    const V = FB.vol(PW, PH, k), LAY = G.volLayers(g, PW, PH, k), cap0 = LAY.wrap(V.cap, 'cap'), ell0 = LAY.wrap(V.ell, 'ell'), GRP = []; let gr = 0;
    const cap = (...a) => { const p = cap0(...a); GRP[p] = gr; return p; }, ell = (...a) => { const p = ell0(...a); GRP[p] = gr; return p; };
    const MC = new Uint8Array(N * 3);

    // ---------------- skeleton ----------------
    // hip, knee, ankle, toes: a demon's heavy, man-shaped leg (the knee forward, flat on a broad clawed foot)
    const legPose = (s) => { const fx = 5 + s * 19, lift = s < -0.35 ? (-s - 0.35) * 4 : 0; return [[s * 3, -64], [12 + s * 11, -35], [fx - 2, -8 - lift], [fx + 11, -2 - lift * 0.4]]; };
    const sn0 = sw < 0 ? 0.4 + sw * 0.95 : 0.4 + sw * 0.6, sf0 = -sn0; // (the far leg swings right through: a full stride either way)
    const LG = { near: legPose(atk ? 0.5 : sn0).map(([x, y]) => T0(x, y)), far: legPose(atk ? -0.5 : sf0).map(([x, y], i) => { const p = T0(x, y); p[0] -= [6, 5, 4, 4][i]; return p; }) };
    if (GA) for (const [nm, F, hx] of [['near', GA.n, 4], ['far', GA.f, -5]]) { const x = cx + F.X, y = by + F.y, tp = x + 14, hl = x - 7, h0 = T0(hx, -64), an = G.Gait.ankle(F, x, y - 8, tp, hl, y); LG[nm] = [h0, G.Gait.knee(h0[0], h0[1], an[0], an[1], 30, 29, 1), an, G.Gait.ankle(F, x + 12, y - 2, tp, hl, y)]; }
    const NS = T0(6, -121), FS = T0(20, -122);
    const [NE, NH] = atk === 1 ? [T0(-16, -146), T0(-22, -173)] : atk === 2 ? [T0(31, -108), T0(57, -97)] : [T0(35 + sw * 1.5, -100), T0(68 + sw * 2, -94)]; // (idle: the arm out, the hand on the planted staff)
    const [FE, FH] = atk === 1 ? [T0(38, -103), T0(60, -99)] : atk === 2 ? [T0(8, -98), T0(6, -78)] : [T0(33 - sw * 2, -97), T0(38 - sw * 3, -76)];
    const HD = [cx + 30 + lean * 1.3, by - 141 - bob], Hp = (x, y) => [HD[0] + x, HD[1] + y];

    // ---------------- wings: an arm, three long fingers, and the skin between them billowing toward you ----------------
    const wr = atk === 1 ? 0.3 : atk === 2 ? -0.32 : sw * 0.05;
    const wingGeo = (J, Wr0, F0, E0, rotK) => { const rot = wr * rotK, R2 = ([x, y]) => { const dx = x - J[0], dy = y - J[1]; return [J[0] + dx * Math.cos(rot) - dy * Math.sin(rot), J[1] + dx * Math.sin(rot) + dy * Math.cos(rot)]; };
      return { J, Wr: R2(Wr0), F: F0.map(R2), E: R2(E0) }; };
    const farW = wingGeo(T0(-4, -124), T0(-20, -192), [T0(-58, -190), T0(-80, -164), T0(-78, -134)], T0(-14, -112), 0.85);
    const nearW = wingGeo(T0(-10, -122), T0(-62, -188), [T0(-110, -170), T0(-130, -132), T0(-114, -98)], T0(-24, -94), 1);
    const MEM = (P2 ? ['#0c0508', '#1c0a14', '#331322', '#521f30', '#7a3040', '#a84c50', '#d08068'] : ['#0b080d', '#17111b', '#271c2c', '#3b2b3e', '#544052', '#745a68', '#9a7f84']).map(hex), VEIN = hex(P2 ? '#2ed878' : '#2c2030');
    const bow = (w, t, i) => { const m = lerp2(w.Wr, t, 0.5), d = [t[0] - w.Wr[0], t[1] - w.Wr[1]], L = Math.hypot(d[0], d[1]) || 1, b = [5, 8, 8][i] || 6; return G.volCurve(w.Wr, [m[0] - (d[1] / L) * -b, m[1] + (d[0] / L) * -b], t, 6); }; // a finger bends a little on its way out
    const wing = (w, z, dark, holes, LN, seed) => {
      const { J, Wr, F, E } = w, FC = F.map((t, i) => bow(w, t, i)), edge = [J, Wr, ...FC[0].slice(1)];
      F.forEach((t, i) => { const n = F[i + 1] || E, mx = (t[0] + n[0]) / 2, my = (t[1] + n[1]) / 2; edge.push(...G.volCurve(t, [mx + (Wr[0] - mx) * 0.5, my + (Wr[1] - my) * 0.5], n, 7).slice(1)); });
      const [nc, ng] = A.canvas(PW, PH); ng.fillStyle = '#fff'; ng.beginPath(); edge.forEach(([x, y], i) => (i ? ng.lineTo(x * k, y * k) : ng.moveTo(x * k, y * k))); ng.closePath(); ng.fill();
      ng.globalCompositeOperation = 'destination-out'; holes.forEach(([fi, s, t, r]) => { const p = lerp2(Wr, lerp2(F[fi], F[fi + 1] || E, s), t); ng.beginPath(); ng.ellipse(p[0] * k, p[1] * k, r * k, r * 0.6 * k, 0.7 + fi, 0, 7); ng.fill(); });
      const md = ng.getImageData(0, 0, PW, PH).data, zW = z * k, part = ++V.n, dirs = [...F, E, J].map((t) => ang(Wr, t)); GRP[part] = 0;
      const far = Math.max(...F.map((t) => Math.hypot(t[0] - Wr[0], t[1] - Wr[1]))), col = new Array(N);
      for (let i = 0; i < N; i++) if (md[i * 4 + 3] > 110) { const x = (i % PW + 0.5) / k, y = (Math.floor(i / PW) + 0.5) / k, a = Math.atan2(y - Wr[1], x - Wr[0]), r = Math.hypot(x - Wr[0], y - Wr[1]);
        const rel = (q) => { let v = dirs[0] - q; while (v < -Math.PI) v += Math.PI * 2; while (v > Math.PI) v -= Math.PI * 2; return v; }; let s = 0, pn = 0; const v = rel(a);
        for (let j = 0; j < dirs.length - 1; j++) { const v0 = rel(dirs[j]), v1 = rel(dirs[j + 1]); if (v >= v0 && v <= v1) { s = (v - v0) / (v1 - v0 || 1); pn = j; break; } if (j === dirs.length - 2) { s = v < 0 ? 0 : 1; pn = v < 0 ? 0 : j; } }
        let b = 0.4 + 0.3 * Math.cos(Math.PI * s) + 0.12 * Math.sin(s * 9.4 + pn) * Math.min(1, r / 40) + 0.16 * Math.max(0, r / far - 0.45) - 0.1 * pn * (pn > 2 ? 1 : 0.4) - dark; // each panel swells: lit by the finger above it, falling into shade by the next
        b += (vnoise(x * 0.16, y * 0.16, seed) - 0.5) * 0.12;
        const vn = Math.abs(((s * 3 + 0.25 * Math.sin(r * 0.12 + pn)) % 1) - 0.5) < 0.035 + 0.02 * (1 - r / far) && r > 14; // fine veins running out with the fingers
        col[i] = vn ? (P2 && b > 0.12 ? mix3(VEIN, G.volRamp(MEM, b), 0.45) : G.volRamp(MEM, b - 0.14)) : G.volRamp(MEM, b); }
      LAY.at(LN, { root: [J[0] * k, J[1] * k], out: 0.75 }); LAY.sheet(part, zW, (i) => col[i]);
      for (let i = 0; i < N; i++) if (col[i] && zW > V.DEP[i]) { V.put(i, zW, -0.2, -0.2, 0.96, 0, 0, 5, part, 0); MC[i * 3] = col[i][0]; MC[i * 3 + 1] = col[i][1]; MC[i * 3 + 2] = col[i][2]; }
      const el = lerp2(J, Wr, 0.5), n = [-(Wr[1] - J[1]), Wr[0] - J[0]], nl = Math.hypot(n[0], n[1]) || 1; el[0] += (n[0] / nl) * -6; el[1] += (n[1] / nl) * -6; gr = z > 0 ? 8 : 9; // the arm, bent at its elbow
      G.volChain(cap, G.volCurve(J, el, Wr, 5), [6, 5.6, 4.6, 4, 3.8, 4], [z + 1, z + 1, z + 1, z + 1, z + 1], 4, dark); ell(Wr, 4.4, 4, 0, z + 2, 4, dark); gr = 0;
      FC.forEach((c) => { G.volChain(cap, c, [3, 2.5, 2.1, 1.9, 1.5, 1.2, 0.6], [z, z, z, z, z, z], 4, dark); ell(c[2], 2.9, 2.6, 0, z + 0.5, 4, dark); });
      const u = [(Wr[0] - J[0]), (Wr[1] - J[1])], ul = Math.hypot(u[0], u[1]) || 1; G.volChain(cap, G.volCurve(Wr, [Wr[0] + (u[0] / ul) * 9, Wr[1] + (u[1] / ul) * 9], [Wr[0] + (u[0] / ul) * 11 + 8, Wr[1] + (u[1] / ul) * 11 - 3], 4), [2.6, 2.3, 1.7, 1, 0.3], [z + 2, z + 2, z + 2, z + 2], 3, dark * 0.6); // the thumb's hook
      F.forEach((t, i) => { const c = FC[i], d = [c[6][0] - c[5][0], c[6][1] - c[5][1]], L = Math.hypot(d[0], d[1]) || 1; cap(t, [t[0] + (d[0] / L) * 5, t[1] + (d[1] / L) * 5], 1.3, 0.3, z + 1, 3, dark * 0.6); }); };
    const mix3 = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    wing(farW, -47, 0.2, [[0, 0.5, 0.78, 3.2]], 'wingF', 3);

    // ---------------- limbs ----------------
    const hand = (H0, a, z, dk, grip) => { // a: the way the fingers point. Closed on a haft (grip: its direction) or hanging in a claw
      gr = z > 0 ? 1 : 5; ell(H0, 6.2, 5.6, a, z, 1, dk, 5); const c = Math.cos(a), s = Math.sin(a);
      if (grip) { const [gx, gy] = grip; for (let i = 0; i < 4; i++) { const o = -5.4 + i * 3.5, p = [H0[0] + gx * o, H0[1] + gy * o]; gr = 0; cap([p[0] - c * 4.6, p[1] - s * 4.6], [p[0] + c * 1.4, p[1] + s * 1.4], 2.1, 1.9, z + 7, 1, dk + 0.02); cap([p[0] + c * 1.6, p[1] + s * 1.6], [p[0] + c * 4.2 + gx * 0.6, p[1] + s * 4.2 + gy * 0.6], 1.5, 0.3, z + 7.5, 3, dk); }
        cap([H0[0] - c * 3 - gx * 5, H0[1] - s * 3 - gy * 5], [H0[0] + c * 3 - gx * 7.5, H0[1] + s * 3 - gy * 7.5], 2.2, 1.8, z + 6, 1, dk); }
      else for (let i = 0; i < 4; i++) { const o = (i - 1.5) * 2.9, b0 = [H0[0] + c * 3 - s * o, H0[1] + s * 3 + c * o], a1 = a + (i - 1.5) * 0.14, b1 = [b0[0] + Math.cos(a1) * 5.5, b0[1] + Math.sin(a1) * 5.5], a2 = a1 + 0.5, b2 = [b1[0] + Math.cos(a2) * 4, b1[1] + Math.sin(a2) * 4]; gr = 0;
        cap(b0, b1, 2, 1.7, z + 1 + i * 0.6, 1, dk); cap(b1, b2, 1.6, 1.3, z + 1 + i * 0.6, 1, dk); cap(b2, [b2[0] + Math.cos(a2 + 0.4) * 5, b2[1] + Math.sin(a2 + 0.4) * 5], 1.3, 0.25, z + 2 + i * 0.6, 3, dk); } gr = 0; };
    const arm = (S, E, H0, z, dk) => { gr = z > 0 ? 1 : 5; const u = ang(S, E), f = ang(E, H0), n = [Math.sin(u), -Math.cos(u)], m = [Math.sin(f), -Math.cos(f)];
      cap(S, E, 7.6, 5.6, z, 1, dk); ell([lerp2(S, E, 0.56)[0] + n[0] * 2.6, lerp2(S, E, 0.56)[1] + n[1] * 2.6], 9.6, 5.4, u, z + 2.4, 1, dk, 5.6); // biceps
      ell([lerp2(S, E, 0.5)[0] - n[0] * 3.4, lerp2(S, E, 0.5)[1] - n[1] * 3.4], 10.4, 4.8, u + 0.05, z + 0.6, 1, dk + 0.03, 5);                      // triceps
      ell(E, 5.4, 5, 0, z + 1.6, 1, dk); G.volChain(cap, [E, lerp2(E, H0, 0.3), lerp2(E, H0, 0.7), H0], [5.4, 6.8, 5, 4], [z + 1, z + 1, z + 1], 1, dk);
      ell([lerp2(E, H0, 0.3)[0] + m[0] * 2.4, lerp2(E, H0, 0.3)[1] + m[1] * 2.4], 9, 4.6, f - 0.12, z + 3.4, 1, dk, 5);                                 // the forearm's long muscle over the elbow
      gr = 0; for (const t of [0.72, 0.84]) { const p = lerp2(E, H0, t); cap([p[0] + m[0] * 4.4, p[1] + m[1] * 4.4], [p[0] - m[0] * 4.4, p[1] - m[1] * 4.4], 1.7, 1.7, z + 5.4, 7, dk); } }; // iron bands round the wrist
    const leg = (P, z, dk) => { const [h0, k0, an, to] = P, ta = ang(h0, k0), sa = ang(k0, an), tn = [Math.sin(ta), -Math.cos(ta)], ft = ang(an, to), ND = z > 0; gr = ND ? 3 : 4;
      cap(h0, k0, 13, 8.4, z, 1, dk); cap(h0, lerp2(h0, k0, 0.52), 13.6, 12.6, z + 0.6, 6, dk); ell([lerp2(h0, k0, 0.5)[0] + tn[0] * 4.4, lerp2(h0, k0, 0.5)[1] + tn[1] * 4.4], 14.5, 7.4, ta + 0.08, z + 3, 6, dk, 8);       // thighs shaggy with black fur
      ell([lerp2(h0, k0, 0.42)[0] - tn[0] * 6, lerp2(h0, k0, 0.42)[1] - tn[1] * 6], 13, 6.8, ta - 0.1, z + 1, 6, dk + 0.04, 7);
      ell([lerp2(h0, k0, 0.8)[0] + tn[0] * 2, lerp2(h0, k0, 0.8)[1] + tn[1] * 2], 5.6, 4.8, ta, z + 5, 1, dk, 5);                                                 // the teardrop over the knee
      ell(k0, 6.4, 5.8, 0, z + 4.4, 1, dk); cap(k0, an, 6.6, 4.4, z + 1, 1, dk);
      const cf = lerp2(k0, an, 0.34); ell([cf[0] - 4, cf[1]], 5.8, 9.6, sa - 1.57, z + 0.5, 1, dk + 0.03, 6); cap([k0[0] + 1.5, k0[1] + 4], [an[0] + 1.6, an[1] - 2], 2.6, 1.8, z + 5, 1, dk); // calf behind, the shin's ridge in front
      ell(an, 5, 4.4, 0, z + 2, 1, dk); ell([an[0] - 3, an[1] + 3], 4.6, 3.8, 0, z + 1, 1, dk + 0.03, 4); cap(an, lerp2(an, to, 0.8), 4.8, 3.2, z + 2, 1, dk); // ankle, heel, instep
      gr = 0; for (let i = 0; i < 3; i++) { const b0 = lerp2(an, to, 0.66), y = (i - 1) * 1.9, p = [to[0] + 1 - Math.abs(i - 1) * 2, to[1] - 0.6 + y]; cap([b0[0], b0[1] + y * 0.7], p, 2.5, 2.3, z + 3 + i * 2, 1, dk + (i === 0 ? 0.06 : 0)); G.volChain(cap, [p, [p[0] + 4, p[1] - 0.6], [p[0] + 8, p[1] + 2.2]], [2, 1.5, 0.3], [z + 4 + i * 2, z + 4 + i * 2], 3, dk); } // three great toes, each with a hooked claw
      G.volChain(cap, [[an[0] - 5, an[1] + 0.5], [an[0] - 10, an[1] - 2], [an[0] - 13, an[1] - 7]], [2.6, 1.8, 0.3], [z, z], 2, dk);                              // a spur off the heel
      for (const [t, L] of [[0.02, 9], [0.24, 6]]) { const p = lerp2(k0, an, t); G.volChain(cap, [[p[0] + 4, p[1] - 1], [p[0] + 8, p[1] - 3 - L * 0.2], [p[0] + 10, p[1] - 3 - L]], [2.7, 1.8, 0.3], [z + 6, z + 6], 2, dk); } gr = 0; };  // horn growing out of the knee and shin
    // locks of black fur: a curved tuft from a to b
    const lock = (a, b, r, z, dk) => { const m = lerp2(a, b, 0.55); m[0] += (b[0] - a[0]) * 0.25 - 1.5; G.volChain(cap, G.volCurve(a, m, b, 4), [r * 0.8, r, r * 0.86, r * 0.55, 0.4], [z, z, z, z], 6, dk); };

    LAY.at('armF', { lift: 0.5 }); arm(FS, FE, FH, -22, 0.2); hand(FH, atk === 1 ? 0 : 1.5, -19, 0.2);
    LAY.at('legF', { lift: 0.5 }); leg(LG.far, -13, 0.2);
    LAY.at('tail'); { const tw = Math.sin(ph * 1.57) * 3, P = [T0(-14, -68), T0(-34, -58 + tw), T0(-47, -36), T0(-47 + tw, -15), T0(-37, -5)]; // a bull's lash from the rump to a tuft on the ground
      const pts = []; for (let i = 0; i < 4; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(4, i + 2)]; for (let j = 0; j < 3; j++) { const t = j / 3, q = (n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t); pts.push([q(0), q(1)]); } } pts.push(P[4]);
      gr = 6; G.volChain(cap, pts, pts.map((_, i) => 4.6 - i * 0.24), pts.map(() => -15), 1, 0.12); gr = 0;
      for (const [x, y, r] of [[6, -4, 2.4], [9, 0.5, 2.8], [5, 3.5, 2.4]]) lock([P[4][0] - 2, P[4][1]], [P[4][0] + x, P[4][1] + y], r, -13, 0.02); }

    // the body: haunches, a gut in three sagging rolls, a barrel of ribs, the slab of his chest, the bull's hump of his neck
    LAY.at('body', { zs: 1.1 }); gr = 1; ell(T0(-3, -67), 17, 12, 0.1, -2, 1, 0.04);
    ell(T0(12, -72), 20, 10.5, 0.06, 2, 1, 0.03, 19); const bellyP = ell(T0(14, -83), 24.5, 13.5, 0.03, 1, 1, 0, 22); ell(T0(11, -95), 23, 12, -0.08, 0, 1, 0, 19);
    ell(T0(3, -109), 24, 18, -0.28, 0, 1, 0, 17); ell(T0(-12, -101), 11, 16.5, 0.28, 4, 1, 0.03, 8);           // ribs, the broad muscle of his back
    ell(T0(-7, -84), 10, 7.5, 0.35, 11, 1, 0.02, 8);                                                       // the roll over his hip
    ell(T0(24, -113), 12.5, 9, -0.5, 7, 1, 0, 8); ell(T0(15, -111), 12, 9.4, -0.25, 13, 1, 0, 8);             // his chest, the far side and the near
    ell(T0(-6, -123), 17, 10.5, -0.3, 1, 1, 0.02, 12); ell(T0(9, -129), 15, 9, -0.35, 4, 1, 0, 10);           // the hump, the neck's great muscle
    if (P2) { LAY.at('spine', { t: 2 }); gr = 0; for (let i = 0; i < 5; i++) { const p = T0(0 - i * 7, -132 + i * i * 1.6), L = 17 - Math.abs(i - 1.5) * 2.4; G.volChain(cap, G.volCurve(p, [p[0] - 5, p[1] - L * 0.6], [p[0] - 12, p[1] - L], 3), [3.4, 2.4, 1.4, 0.3], [2, 2, 2], 2, 0.04); } } // horns broken through along his back
    LAY.at('legN'); leg(LG.near, 11, 0);
    // his wrap: two rows of black fur hung from a belt of old leather, a skull for its clasp
    LAY.at('robe', { zs: 1.4 }); { const s = Math.sin(ph * 1.57) * 1.6;
      for (const [x, y, x1, y1, r, z, d] of [[-14, -70, -21, -44, 6, 4, 0.1], [-6, -71, -10, -41, 6.4, 24, 0.04], [3, -71, 1, -38, 6.6, 26, 0.03], [12, -71, 12, -40, 6.4, 26, 0.03], [20, -72, 23, -46, 5.8, 22, 0.06], [27, -74, 31, -53, 4.6, 14, 0.12]]) lock(T0(x, y), T0(x1 + s, y1), r, z, d);
      for (const [x, y, x1, y1, r, z] of [[-10, -71, -15, -56, 5.4, 27], [-1, -71, -5, -53, 5.6, 29], [8, -71, 6, -52, 5.8, 30], [16, -72, 18, -54, 5.4, 29], [24, -74, 28, -60, 4.6, 24]]) lock(T0(x, y), T0(x1 + s, y1), r, z, 0);
      gr = 0; G.volChain(cap, G.volCurve(T0(-18, -73), T0(4, -66), T0(31, -76), 7), [3.2, 3.4, 3.5, 3.5, 3.5, 3.4, 3.2, 2.8], [17, 26, 32, 33, 32, 27, 18], 10, 0);
      ell(T0(9, -70.5), 5, 4.6, 0, 34, 8); cap(T0(9, -67), T0(9.4, -64.6), 3, 2.4, 35, 8, 0.04); for (const x of [-6, 22]) ell(T0(x, -70.5 - Math.abs(x - 8) * 0.1), 1.9, 1.9, 0, 33, 7); }

    // ---------------- head: a carrion goat's, on a bull's neck ----------------
    LAY.at('neck'); gr = 1; G.volChain(cap, [T0(10, -124), T0(18, -130), HD], [12.5, 11.5, 9.5], [3, 3], 1, 0.02);
    const op = atk ? 5 : 1.5; // his jaw hangs (and drops open as he strikes)
    LAY.at('head'); gr = 0; cap(Hp(4, 5), Hp(21, 8 + op * 0.5), 5.2, 2.4, 3, 9);                                      // the dark of his mouth
    gr = 2; G.volChain(cap, [Hp(-1, 7), Hp(9, 12 + op * 0.7), Hp(19, 12.5 + op)], [6.4, 4.4, 2.6], [3, 4], 1, 0.03); // the lower jaw
    gr = 0; for (const [x, r] of [[19, 1.1], [15, 0.9], [11.5, 0.9]]) cap(Hp(x, 11 + op * (x / 19)), Hp(x + 0.6, 6.6 + op * (x / 19)), r, 0.25, 7, 8);  // its teeth
    gr = 2; ell(HD, 12.4, 11.4, 0, 3, 1, 0, 11); ell(Hp(-4, 4), 9, 8.4, 0.2, 5, 1, 0.02, 8);                         // the skull, the heavy cheek
    G.volChain(cap, [Hp(3, -2), Hp(13, 0.4), Hp(23, 4.6)], [8, 5.8, 4], [6, 6], 1); ell(Hp(24, 4.6), 4.2, 3.7, 0.2, 7, 1); // the long muzzle and its blunt nose
    cap(Hp(8, -5.2), Hp(21, 0.6), 2.2, 1.6, 10, 1); ell(Hp(3.5, 3.8), 6.4, 3.2, 0.24, 11, 1, 0, 3.4);                    // the ridge of the nose, the cheekbone
    cap(Hp(-3, -7.4), Hp(12, -4.6), 3.6, 2.6, 11.5, 1);                                                              // a brow like a shelf over the eye
    gr = 0; for (const [x, y, r] of [[22, 7, 1.3], [17.5, 6, 1.1], [13.5, 5.6, 0.9]]) cap(Hp(x, y), Hp(x + 0.4, y + 5.4), r, 0.25, 9, 8);             // fangs over the lip
    for (const [x, y, r, z] of [[4, 36, 3, 5], [10, 33, 2.8, 7], [1, 29, 2.6, 6], [14, 26, 2.2, 6]]) lock(Hp(x * 0.5 + 5, 11 + op * 0.6), Hp(x, y + op * 0.4), r, z, 0);   // a goat's beard, matted
    // ram horns: from the crown back, down and round, the tips jutting forward past his cheeks
    const horn = (cxo, cyo, z, dark, r0) => { const n = 30, pts = []; for (let i = 0; i <= n; i++) { const t = i / n, th = -1.02 - t * 5.35, r = r0 * (1 - t * 0.42) + (t > 0.86 ? (t - 0.86) * 22 : 0); pts.push([HD[0] + cxo + Math.cos(th) * r * 1.06, HD[1] + cyo + Math.sin(th) * r]); }
      gr = 0; for (let i = 0; i < n; i++) { const w = (t) => 7 * Math.pow(1 - t, 0.72) + 0.5; HORNU.push(cap(pts[i], pts[i + 1], w(i / n), w((i + 1) / n), z + (dark ? 0 : Math.sin(i / n * 3.1) * 4 + i / n * 3), 2, dark)); HORNT[HORNU[HORNU.length - 1]] = i; }
      return pts; }, HORNU = [], HORNT = [];
    LAY.at('horn', { z: -0.5, mirror: false }); const hornFarPts = horn(-5, -5, -8, 0.26, 16);
    LAY.at('head'); gr = 0; G.volChain(cap, [Hp(-9, 2), Hp(-17, 5), Hp(-25, 11)], [3.4, 3, 0.5], [18, 18], 1, 0.02);                           // an ear, hanging out through the curl
    LAY.at('horn', { z: 0.5, mirror: false }); const hornPts = horn(-14, -4, 19, 0, 15.5);
    const crownSegs = [];
    if (P2) { LAY.at('hat'); gr = 0; for (const [ox, oy, a, L, z] of [[-12, -8, -2.0, 40, 4], [-2, -10, -1.7, 44, 9], [6, -10, -1.36, 29, 11], [12, -7, -1.0, 17, 12]]) { // the crown of his last form: black horns rising from the brow
        const p0 = Hp(ox, oy), p1 = Hp(ox + Math.cos(a) * L, oy + Math.sin(a) * L), m = Hp(ox + Math.cos(a - 0.22) * L * 0.55, oy + Math.sin(a - 0.22) * L * 0.55); G.volChain(cap, G.volCurve(p0, m, p1, 4), [4.6, 4.1, 3.3, 2, 0.3], [z, z, z, z], 2, -0.05); crownSegs.push([p0[0], p0[1], p1[0], p1[1], 2]); } }

    wing(nearW, 8, 0, [[0, 0.35, 0.8, 3.4], [1, 0.62, 0.74, 2.6], [2, 0.3, 0.84, 2.8]], 'wingN', 5);

    // ---------------- the near arm and the Staff of Orcus ----------------
    // idle and walking it stands planted on the ground beside him; the windup lifts it back over his head and the strike
    // brings the skull down in front of him
    const hx = NH[0], hy = NH[1]; let b0, b1;
    if (atk === 1) { const a = -2.74, d = [Math.cos(a), Math.sin(a)]; b1 = [hx + d[0] * 104, hy + d[1] * 104]; b0 = [hx - d[0] * 30, hy - d[1] * 30]; }
    else if (atk === 2) { const a = 0.6, d = [Math.cos(a), Math.sin(a)]; b1 = [hx + d[0] * 78, hy + d[1] * 78]; b0 = [hx - d[0] * 50, hy - d[1] * 50]; }
    else { b0 = T0(67 + sw * 3, 0); const dx = hx - b0[0], dy = hy - b0[1], dl = Math.hypot(dx, dy) || 1; b1 = [b0[0] + (dx / dl) * 196, b0[1] + (dy / dl) * 196]; }
    const L0 = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]) || 1, wd = [(b1[0] - b0[0]) / L0, (b1[1] - b0[1]) / L0], wn = [-wd[1], wd[0]], at = (s, o = 0) => [b0[0] + wd[0] * s + wn[0] * o, b0[1] + wd[1] * s + wn[1] * o], sc = [b1[0] + wd[0] * 6.5, b1[1] + wd[1] * 6.5];
    let skull = null, haftP = -1;
    if (!noWand) { const SP = { t: 6 * k, zs: 0.9, z: atk ? 0.95 : 1.4 }; LAY.at('weaponN', SP); const z = 32; gr = 0; skull = sc;
      haftP = cap(at(4), at(L0 - 4), 2.7, 2.7, z, 8); for (let s = 14; s < L0 - 14; s += 11.5) ell(at(s), 2.2, 3.7, Math.atan2(wd[1], wd[0]), z + 0.4, 8);                      // a haft of fused spine
      for (const s of [L0 * 0.3, L0 * 0.62]) { cap(at(s, -3.4), at(s, 3.4), 2.2, 2.2, z + 1.4, 7); cap(at(s + 4, -2.8), at(s + 4, 2.8), 1.4, 1.4, z + 1, 7); }                  // bound with iron
      G.volChain(cap, [at(12), at(5), at(-5)], [3.6, 3.4, 0.4], [z + 1, z + 1], 7);                                                                                             // shod with it
      const c = L0 - 9; cap(at(c, -5), at(c, 5), 2.4, 2.4, z + 2, 7); cap(at(c - 5, -3.6), at(c - 5, 3.6), 1.8, 1.8, z + 1, 7);
      for (const sd of [-1, 1]) G.volChain(cap, G.volCurve(at(c, sd * 5), at(c + 8, sd * 16), at(c + 27, sd * 11), 6), [2.6, 2.5, 2.2, 1.8, 1.4, 0.9, 0.3], [z, z, z, z, z, z], P2 ? 2 : 7);  // two iron horns cradling the skull
      ell([sc[0] - 0.6, sc[1] - 1.6], 9, 8.2, 0, z + 2, 8, 0, 8); ell([sc[0] + 5.4, sc[1] + 1.6], 4.4, 4, 0.3, z + 6, 8); cap([sc[0] - 0.5, sc[1] + 7.6], [sc[0] + 6.6, sc[1] + 7.6], 2.4, 2.1, z + 5, 8, 0.05); cap([sc[0] - 3, sc[1] + 3], [sc[0] + 0.5, sc[1] + 7], 2.6, 2.2, z + 4, 8, 0.06); // cranium, face, jaw
      ell([sc[0] + 2.4, sc[1] + 0.4], 2.4, 2.6, 0, z + 11, 9); ell([sc[0] + 7.4, sc[1] + 0.8], 1.6, 2.2, 0, z + 11, 9); }                                                         // its sockets
    LAY.at('armN', { z: atk ? 0.95 : 1.15 }); arm(NS, NE, NH, 25, 0); gr = 1; const da = ang(NS, NE); // the shoulder's cap of muscle runs from the neck down over the arm
    ell(lerp2(NS, NE, 0.14), 13.5, 10, da * 0.7 - 0.25, 25, 1, 0, 10.5); ell(lerp2(T0(4, -129), NS, 0.4), 11, 7.6, -0.35, 17, 1, 0, 8);
    if (P2) { gr = 0; const s = lerp2(NS, NE, 0.06), q = (x, y) => [s[0] + x, s[1] + y]; ell(q(-3, -5), 13, 9, 0.25, 31, 8, 0, 8); cap(q(5, -2), q(16, 6), 6, 3.6, 34, 8, 0.02); ell(q(-6, 2), 7, 4.4, 0.7, 36, 8, 0.05, 4); ell(q(6, -5), 3, 2.6, 0.4, 41, 9); ell(q(14.5, 3), 1.3, 1.6, 0.4, 40, 9); for (const [x, L] of [[-11, 13], [-4, 19], [4, 13]]) { const p = q(x, -9 + Math.abs(x + 3) * 0.35); G.volChain(cap, G.volCurve(p, [p[0] - 1, p[1] - L * 0.6], [p[0] - 6, p[1] - L], 3), [3.2, 2.4, 1.4, 0.3], [38, 38, 38], 2); } } // a beast's skull for a pauldron, horns grown through it
    hand(NH, noWand ? ang(NE, NH) + 0.3 : atk === 1 ? -0.4 : ang(NE, NH), 28, 0, noWand ? null : wd);

    // ---------------- shade ----------------
    const SK = (P2 ? ['#07090a', '#0f1413', '#19211d', '#253129', '#344437', '#475a47', '#5e735a', '#7a8e70', '#9aa98a'] : ['#0b0d10', '#161b1c', '#232c29', '#333f37', '#475646', '#5f7058', '#7b8c6e', '#9aa988', '#bcc6a4']).map(hex);
    const FU = ['#060405', '#0e0a0a', '#191211', '#271c18', '#392a22', '#51402f', '#6e5a42'].map(hex);
    const HN = (P2 ? ['#070607', '#110f10', '#1e1a1b', '#2f2928', '#453c38', '#61564c', '#857763', '#aa9a7e'] : ['#120d0b', '#271d16', '#403225', '#5d4b38', '#7d684d', '#9f8866', '#c0aa84', '#dfceaa']).map(hex);
    const BN = (P2 ? ['#15110d', '#2c261d', '#4a4130', '#6d6148', '#938565', '#b7a986', '#d6caa8', '#f0e8d0'] : ['#1a140e', '#362c20', '#594b36', '#7f6d50', '#a59270', '#c6b592', '#e2d5b6', '#f8f0dc']).map(hex);
    const IR = ['#070709', '#131317', '#212127', '#33333c', '#4a4a56', '#696976', '#9090a0', '#c0c0d0'].map(hex), LE = ['#0c0705', '#1c110b', '#2f1d12', '#46301c', '#62472a', '#83633c'].map(hex);
    const HF = ['#050404', '#100d0c', '#1f1a17', '#342c26', '#564a3e', '#877660'].map(hex);
    const GLOW = [hex('#0a2614'), hex('#0f6a34'), hex('#24c866'), hex('#8affb4'), hex('#eafff0')], RIM = hex(P2 ? '#2ec46c' : '#4a7a62');
    const { Uc, Vc, PART, DARK, NX, NY, NZ } = V, core = T0(12, -98), coreP = [core[0] * k, core[1] * k], CELL = 5.4 * k * 1.9, R = G.volRamp;
    const img = g.createImageData(PW, PH);
    G.volShade(V, img, (i, x, y, b, m) => {
      const pu = Uc[i] / k, pv = Vc[i] / k, part = PART[i], nz = NZ[i];
      const back = Math.pow(1 - nz, 2.2) * Math.max(0, NX[i] * 0.75 + NY[i] * 0.6) * (1 - DARK[i] * 2.4) * (P2 ? 0.55 : 0.34); // the sick green light of the pit, along his shadowed side
      const rim = (c) => (back > 0.02 ? mix3(c, RIM, Math.min(0.6, back)) : c);
      if (GRP[part] === 5) b = 0.1 + b * 0.92; // (a little sky light reaches the far arm)
      if (m === 1) {
        const wx = x / k, wy = y / k; b += (vnoise(wx * 0.2, wy * 0.2, 7) - 0.5) * 0.13 + (vnoise(wx * 0.55, wy * 0.55, 9) - 0.5) * 0.06;   // rot, blotched under the hide
        if (GRP[part] === 2) b += V.SH[i] * 0.2 + 0.03; let col = R(SK, b); const blot = vnoise(wx * 0.12 + 9, wy * 0.12, 13); if (blot > 0.6) col = mix3(col, P2 ? [40, 52, 58] : [92, 74, 84], (blot - 0.6) * 0.9); // bruised, livid patches
        if (Math.abs(vnoise(wx * 0.17, wy * 0.17, 31) - 0.5) < 0.012 && b > 0.3 && b < 0.8 && !P2) col = mix3(col, [38, 44, 52], 0.4);                                         // dark veins
        if (P2) { // his last form is cracked through, the cracks burning with grave-fire
          const cu = Uc[i] / CELL, cvv = Vc[i] / CELL + part * 13.7, gu = Math.floor(cu), gv = Math.floor(cvv);
          let f1 = 9, f2 = 9, id1 = 0, id2 = 0;
          for (let j = -1; j <= 1; j++) for (let q = -1; q <= 1; q++) { const gx = gu + j, gy = gv + q, fx = gx + hash(gx, gy, 1), fy = gy + hash(gx, gy, 2), d = Math.hypot(cu - fx, cvv - fy);
            if (d < f1) { f2 = f1; id2 = id1; f1 = d; id1 = gx * 7919 + gy; } else if (d < f2) { f2 = d; id2 = gx * 7919 + gy; } }
          const edge = f2 - f1, heat = Math.max(0, 1 - Math.hypot(x - coreP[0], y - coreP[1]) / (40 * k)), seam = hash(Math.min(id1, id2), Math.max(id1, id2), 5) < 0.1 + heat * 0.55 && DARK[i] < 0.15 && nz > 0.25 && GRP[part] !== 2; // (none on his face: the eye and the throat burn there)
          if (edge < 0.07 && seam) return edge < 0.04 && heat > 0.35 ? GLOW[3] : GLOW[2]; if (edge < 0.15 && seam) return mix3(col, GLOW[1], 0.6); if (heat > 0.2) col = mix3(col, GLOW[1], heat * 0.18); }
        return rim(col); }
      if (m === 4) return rim(R(SK, b * 0.72 - 0.02));
      if (m === 5) { const s = 1 - V.SH[i] * 0.45; return [MC[i * 3] * s, MC[i * 3 + 1] * s, MC[i * 3 + 2] * s]; }
      if (m === 6) { const st = Math.floor(Vc[i] / (1.1 * k)), hv = hash(st, part, 3); return rim(R(FU, b * 0.95 + (hv - 0.5) * 0.3 + (((pu + hv * 7) % 7) > 5.6 ? 0.1 : 0))); } // coarse strands down each lock
      if (m === 2) { const t = HORNT[part]; const ring = t != null ? t % 2 === 1 : pu % 3.4 < 0.9; let c = R(HN, b - (ring ? 0.13 : -0.03)); return rim(c); } // growth ridges
      if (m === 8) { let q = b; if (part === haftP) q -= 0.06; if (hash(x, y, 17) < 0.05) q -= 0.12; return rim(R(BN, q)); }
      if (m === 7) return rim(R(IR, b * 1.05 + (b > 0.8 ? 0.12 : 0) - (hash(x >> 1, y >> 1, 21) < 0.14 ? 0.08 : 0)));
      if (m === 9) return y / k > HD[1] ? mix3([10, 6, 8], GLOW[0], 0.4) : [8, 7, 8];
      if (m === 10) return R(LE, b);
      return rim(R(HF, b * 1.05)); }, { grp: GRP, outline: [7, 8, 8] });
    const RAMP = { 2: HN, 3: HF, 6: FU, 7: IR, 8: BN, 10: LE }; LAY.paint(img, V.MAT, V.PART, (m, b) => (m === 9 ? [10, 9, 10] : R(RAMP[m] || SK, b)));
    g.putImageData(img, 0, 0);

    // ---------------- finish, then the glow that sits on top ----------------
    A.finish(cv, { seed: 331 + ph * 3 + atk * 11 + (P2 ? 77 : 0) + (noWand ? 5 : 0), noise: 0.015, grad: 0 });
    const P2px = (p) => [Math.round(p[0] * k), Math.round(p[1] * k)], dot = (p, c2, w = 1, h = 1) => { const [x, y] = P2px(p); g.fillStyle = c2; g.fillRect(x, y, w, h); };
    // the eye: deep under the brow, burning sickly green (blazing white-green in his last form)
    G.Sculpt.eyeM(g, 12 * k); { const [ex, ey] = P2px(Hp(7.5, -1.2)); g.fillStyle = '#060806'; g.fillRect(ex - 2, ey - 1, 5, 1); g.fillRect(ex - 2, ey, 5, 2);
      g.fillStyle = P2 ? '#ffffff' : '#e8ff8a'; g.fillRect(ex - 1, ey, 3, 1); g.fillStyle = P2 ? '#8affb4' : '#86e03e'; g.fillRect(ex - 1, ey + 1, 2, 1); g.fillRect(ex + 2, ey, 1, 1);
      if (P2) { g.fillStyle = 'rgba(138,255,180,0.6)'; g.fillRect(ex + 3, ey - 1, 2, 1); g.fillRect(ex - 3, ey, 1, 1); } }
    A.part(g, null); dot(Hp(25.4, 4.4), '#0a0c0b', 2, 1);                                     // a nostril
    if (P2) { const [mx0, my0] = P2px(Hp(7, 9 + op * 0.3)), [mx1, my1] = P2px(Hp(19, 9.5 + op * 0.7)), n = Math.max(3, mx1 - mx0); for (let i = 0; i <= n; i++) { g.fillStyle = i % 3 === 1 ? '#8affb4' : '#24c866'; g.fillRect(mx0 + i, Math.round(my0 + (my1 - my0) * i / n), 1, 1); } } // grave-fire in his throat
    // an old wound laced shut across his belly
    if (!P2) for (let i = 0; i < 6; i++) { const p = P2px(T0(7 + i * 3.4, -91 + i * 2.6)); g.fillStyle = 'rgba(20,16,20,0.85)'; g.fillRect(p[0], p[1], 2, 1); if (i % 2) { g.fillRect(p[0], p[1] - 1, 1, 3); } }
    dot(T0(25, -80), 'rgba(12,14,14,0.8)', 2, 1);
    { const q = T0(9, -70.5); for (const x of [-2, 1.8]) dot([q[0] + x, q[1]], '#120e0c', 2, 1); }  // the clasp's sockets
    A.part(g, 'weaponN', { t: 6 * k, zs: 0.9, z: atk ? 0.95 : 1.4 }); if (skull) { const [sx, sy] = P2px([skull[0] + 2.4, skull[1] + 0.4]), [s2x, s2y] = P2px([skull[0] + 7.4, skull[1] + 0.8]);
      g.fillStyle = '#24c866'; g.fillRect(sx - 1, sy - 1, 3, 2); g.fillStyle = NECRO; g.fillRect(sx - 1, sy - 1, 2, 2); g.fillRect(s2x - 1, s2y - 1, 2, 2); g.fillStyle = '#ffffff'; g.fillRect(sx, sy - 1, 1, 1);
      g.fillStyle = '#2a2218'; for (let i = 0; i < 3; i++) dot([skull[0] + 1 + i * 2.6, skull[1] + 6.4], '#2a2218');     // teeth
      for (let i = 0; i < (P2 ? 7 : 4); i++) { const a = -1.57 + (i - 3) * 0.45 + Math.sin(ph + i) * 0.15, r = 13 + ((i * 7 + ph * 3) % 5); dot([skull[0] + Math.cos(a) * r, skull[1] + Math.sin(a) * r], i % 2 ? '#8affb4' : '#24c866'); } }
    G.Sculpt.loose(g); if (P2) { // grave-fire licking up off his shoulders, horns and back
      const flame = (bx, byy, h, s) => { for (let i = 0; i < h; i++) { const t = i / h, w = Math.max(1, Math.round((t < 0.22 ? 0.7 : 1.15 - t) * s)); const [x, y] = P2px([bx + Math.sin(ph * 1.6 + i * 0.45 + bx) * 2.2 * t, byy - i]);
        g.fillStyle = t < 0.2 ? '#d8ffe6' : t < 0.48 ? '#7dfcaa' : t < 0.78 ? '#24c866' : '#0f7a3a'; g.fillRect(x - (w >> 1), y, w, 1); } };
      for (const [x, y, h, w] of [[-12, -131, 15, 4], [-24, -122, 12, 3], [-33, -110, 9, 2]]) { const p = T0(x, y); flame(p[0], p[1], h, w); }
      for (const q of crownSegs) flame(q[2], q[3] + 1, 7, 2);
      for (let i = 0; i < 6; i++) { const r2 = ((i * 37 + ph * 11) % 23) / 23; dot([cx - 30 + i * 14 + Math.sin(ph + i) * 2, by - 160 - r2 * 40 - bob], i % 2 ? '#8affb4' : '#24c866'); }
    } else for (let i = 0; i < 3; i++) { const r2 = ((i * 37 + ph * 11) % 23) / 23; dot([cx - 18 + i * 16, by - 30 - r2 * 20], '#3a6a3a'); } // rot rising off him

    cv._k = k;
    // the ragdoll's skeleton: neck under the skull, hips at the haunches, both arms, both legs (to mid-foot), and the staff
    // end to end (from the iron shoe to the skull) in the near hand
    const ft = (L) => lerp2(L[2], L[3], 0.4);
    return withJ(frame(cv, k, cx, by, P2 ? 168 : 154, HD[0] + 8, HD[1] - 2, 26), k, cx, by, { neck: lerp2(T0(10, -126), HD, 0.25), pelvis: T0(0, -66), head: HD, hr: 12, tw: 19, aw: 6.4, lw: 8,
      shF: NS, elF: NE, haF: NH, shB: FS, elB: FE, haB: FH, hipF: LG.near[0], knF: LG.near[1], ftF: ft(LG.near), hipB: LG.far[0], knB: LG.far[1], ftB: ft(LG.far),
      wpn: !noWand ? [b0[0], b0[1], sc[0], sc[1], 2.8] : undefined, loose: true,
      wings: [[farW, false], [nearW, true]].map(([w, near]) => ({ at: w.J, near, segs: [[w.J[0], w.J[1], w.Wr[0], w.Wr[1], 5]].concat(w.F.concat([w.E]).map((t) => [w.Wr[0], w.Wr[1], t[0], t[1], 6])) })), // (his wings hinge at his back)
      bodyX: ((tw) => { const P = [T0(-18, -64), T0(-34, -54 + tw), T0(-46, -36), T0(-46 + tw, -16), T0(-38, -6)]; return P.slice(1).map((q, i) => [P[i][0], P[i][1], q[0], q[1], 3.4 - i * 0.6]); })(Math.sin(ph * 1.57) * 3), // (his tail, with his body)
      headX: [hornFarPts, hornPts].flatMap((H) => [0, 6, 12, 18, 24].map((i) => [H[i][0], H[i][1], H[i + 6][0], H[i + 6][1], Math.max(1.6, 6 - (i / 30) * 4)])).concat(crownSegs) }); // (the ram horns and his crown go with his head) // (planted on the ground: a loose grip, so the corpse can't stand on it)
  }
  A.register('orcus', (pose, tier) => orcusArt(pose, tier, false));
  A.register('orcus2', (pose, tier) => orcusArt(pose, tier, true));
  G.Turn.set(['orcus', 'orcus2'], { max: 80, armF: { under: 2 }, weaponF: { under: 1 } }); // (every part noted: js/turn.js; under: the far arm never lies over head or chest)

  // ======================================================================================
  // THE HAND (for the false-victory cinematic): a huge grey clawed hand, open to reach, closed to grab
  // ======================================================================================
  const handCache = {};
  function handSprite(closed) {
    if (handCache[closed]) return handCache[closed];
    const W = 104, H = 150, [c, g] = A.canvas(W, H), P = A.pen(g);
    const SKN = ['#161b1c', '#232c29', '#333f37', '#475646', '#5f7058', '#7b8c6e']; // his own skin ramp, from its dark end, so the hand reads as his
    // forearm rising from below, a bony wrist
    P.p([[30, H], [36, 96], [68, 96], [76, H]], SKN[2]); P.p([[36, H], [40, 98], [52, 98], [50, H]], SKN[3]); P.p([[62, H], [66, 100], [72, 100], [74, H]], SKN[1]);
    P.e(52, 96, 21, 9, SKN[2]);
    // the palm
    P.e(52, 74, 27, 24, SKN[2]); P.e(46, 70, 20, 17, SKN[3]); P.e(40, 64, 10, 8, SKN[4]);
    const finger = (bx, byy, segs, w, a0, curl, claw) => { // segments from the knuckle; curl bends each joint further
      let x = bx, y = byy, a = a0, ww = w;
      for (let i = 0; i < segs.length; i++) { const L = segs[i], nx2 = x + Math.cos(a) * L, ny2 = y + Math.sin(a) * L;
        P.l(x, y, nx2, ny2, ww, SKN[1]); P.l(x - 1, y - 0.5, nx2 - 1, ny2 - 0.5, ww * 0.62, SKN[3]); P.l(x - 1.6, y - 1, nx2 - 1.6, ny2 - 1, ww * 0.22, SKN[4]);
        P.e(x, y, ww * 0.62, ww * 0.55, SKN[2]); // knuckle
        x = nx2; y = ny2; a += curl; ww *= 0.8; }
      // the claw: long, black, hooked
      const cl = claw, ca = a + curl * 0.6, tx = x + Math.cos(ca) * cl, ty = y + Math.sin(ca) * cl, px = -Math.sin(ca), py = Math.cos(ca);
      P.p([[x + px * ww * 0.55, y + py * ww * 0.55], [tx, ty], [x - px * ww * 0.55, y - py * ww * 0.55]], '#0a0a0c');
      P.l(x + px * ww * 0.2, y + py * ww * 0.2, x + (tx - x) * 0.7, y + (ty - y) * 0.7, 0.8, '#4a4a54');
    };
    if (!closed) { // reaching: fingers spread wide, claws up
      finger(28, 60, [16, 13, 10], 7.4, -2.05, 0.12, 13);
      finger(40, 52, [19, 15, 11], 7.8, -1.78, 0.1, 14);
      finger(55, 50, [20, 15, 11], 7.8, -1.5, 0.08, 14);
      finger(70, 54, [18, 14, 10], 7.2, -1.22, 0.06, 13);
      finger(78, 78, [14, 11], 7, -0.55, -0.25, 12);                       // thumb, off to the side
    } else { // grabbing: fingers crooked down over what it holds
      finger(30, 58, [15, 12, 9], 7.6, -1.95, 1.05, 12);
      finger(42, 50, [17, 13, 9], 8, -1.7, 1.12, 13);
      finger(56, 48, [18, 13, 9], 8, -1.45, 1.18, 13);
      finger(70, 52, [16, 12, 9], 7.4, -1.2, 1.22, 12);
      finger(80, 80, [12, 10], 7, -1.0, -0.9, 11);
    }
    // grave-green veins up the forearm and over the back of the hand
    g.strokeStyle = '#2fbf62'; g.lineWidth = 1; g.beginPath(); g.moveTo(44, H); g.quadraticCurveTo(48, 118, 45, 92); g.quadraticCurveTo(43, 80, 50, 66); g.stroke();
    g.beginPath(); g.moveTo(64, H); g.quadraticCurveTo(60, 112, 62, 94); g.quadraticCurveTo(64, 82, 60, 70); g.stroke();
    A.finish(c, { seed: closed ? 91 : 37, noise: 0.06, grad: 0.1 });
    { // the mottled, rotting look of his flesh: soft blotches lighter and darker, as on his body
      const im = g.getImageData(0, 0, W, H), d = im.data, hsh = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7 + (closed ? 5 : 1)) * 43758.5453; return v - Math.floor(v); };
      const vn = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, a = hsh(ix, iy), b2 = hsh(ix + 1, iy), c2 = hsh(ix, iy + 1), e = hsh(ix + 1, iy + 1), sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (a * (1 - sx) + b2 * sx) * (1 - sy) + (c2 * (1 - sx) + e * sx) * sy; };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (d[i + 3] < 10 || d[i + 1] > 150) continue; // (not the glowing veins)
        const m = 1 + (vn(x * 0.16, y * 0.16) - 0.5) * 0.42; d[i] = Math.min(255, d[i] * m); d[i + 1] = Math.min(255, d[i + 1] * m); d[i + 2] = Math.min(255, d[i + 2] * m); }
      g.putImageData(im, 0, 0); }
    // glow over the veins (after the finish so it stays bright)
    g.fillStyle = 'rgba(138,255,180,0.85)'; for (let y = 70; y < H; y += 9) { g.fillRect(45 + Math.round(Math.sin(y * 0.2) * 2), y, 1, 2); g.fillRect(61 + Math.round(Math.cos(y * 0.2) * 2), y + 4, 1, 2); }
    return (handCache[closed] = c);
  }

  // HIS ARM: the forearm runs on from the hand's wrist, over a knobbed, spurred elbow and into the thick upper arm, then
  // the upper arm (armTile) repeats down off the bottom of the screen. Same skin ramp, mottle and grave-green veins as the
  // hand; the tile and the piece above it are drawn on the same 40px rhythm, so they join without a seam.
  function armSprites() {
    if (handCache.arm) return handCache.arm;
    const FB = G.FinalBoss, W = 104, H = 160, TH = 40, SKN = ['#161b1c', '#232c29', '#333f37', '#475646', '#5f7058', '#7b8c6e'];
    const prof = (y) => { // the arm's left and right edges at row y (0 = the wrist)
      if (y <= 52) { const q = Math.max(0, y) / 52; return [30 - 4 * q, 76 + 5 * q]; }
      if (y <= 98) { const q = (y - 52) / 46, b = Math.sin(Math.PI * q); return [26 - 5 * b, 81 + 3 * b + 7 * q * q]; }
      return [26, 88]; };
    const mottle = (c, g, w, h) => { // soft rotting blotches, periodic every 40 rows (so the tile repeats cleanly)
      const im = g.getImageData(0, 0, w, h), d = im.data, hsh = (x, y) => { const v = Math.sin(x * 127.1 + (((y % 5) + 5) % 5) * 311.7 + 9) * 43758.5453; return v - Math.floor(v); };
      const vn = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, a = hsh(ix, iy), b2 = hsh(ix + 1, iy), c2 = hsh(ix, iy + 1), e = hsh(ix + 1, iy + 1), sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (a * (1 - sx) + b2 * sx) * (1 - sy) + (c2 * (1 - sx) + e * sx) * sy; };
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i + 3] < 10 || d[i + 1] > 150) continue;
        const m = 1 + (vn(x / 6.25, (y - 8) / 8) - 0.5) * 0.4; d[i] = Math.min(255, d[i] * m); d[i + 1] = Math.min(255, d[i + 1] * m); d[i + 2] = Math.min(255, d[i + 2] * m); }
      g.putImageData(im, 0, 0); };
    const limb = (P, y0, y1, off = 0) => { // the arm's flesh between rows y0 and y1, by its profile (at row y + off), with its light and shadow bands
      const L = [], R = []; for (let y = y0; y <= y1; y += 2) { const [l, r] = prof(y + off); L.push([l, y]); R.push([r, y]); }
      P.p(L.concat(R.reverse()), SKN[2]);
      const band = (a0, a1, col) => { const pts = []; for (let y = y0; y <= y1; y += 2) { const [l] = prof(y + off); pts.push([l + a0, y]); } for (let y = y1; y >= y0; y -= 2) { const [l] = prof(y + off); pts.push([l + a1, y]); } P.p(pts, col); };
      const bandR = (a0, a1, col) => { const pts = []; for (let y = y0; y <= y1; y += 2) { const [, r] = prof(y + off); pts.push([r - a0, y]); } for (let y = y1; y >= y0; y -= 2) { const [, r] = prof(y + off); pts.push([r - a1, y]); } P.p(pts, col); };
      band(6, 20, SKN[3]); bandR(2, 14, SKN[1]); };
    const vein = (g, pts) => { g.strokeStyle = '#2fbf62'; g.lineWidth = 1; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    const glow = (g, pts) => { g.fillStyle = 'rgba(138,255,180,0.85)'; for (let k = 0; k + 1 < pts.length; k++) { const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 9)); for (let j = 0; j < n; j++) { const q = j / n; g.fillRect(Math.round(x0 + (x1 - x0) * q), Math.round(y0 + (y1 - y0) * q), 1, 2); } } };
    const V1 = [[44, -8], [44, 0], [47, 16], [46, 32], [42, 50], [39, 66], [40, 84], [44, 104], [46, 124], [45, 144], [45, 168]];
    const V2 = [[64, -8], [64, 0], [61, 18], [63, 36], [67, 52], [70, 72], [71, 96], [73, 120], [72, 144], [72, 168]];
    const start = FB.armCanvas(W, H, (P, g, PAD) => {
      limb(P, -PAD, H + PAD);
      // tendons down the forearm, the elbow's knob and crease, the bicep's swell
      P.l(40, 4, 37, 48, 1.4, SKN[1]); P.l(56, 2, 58, 46, 1.4, SKN[1]); P.l(41, 4, 38, 46, 0.7, SKN[4]);
      P.e(27, 74, 8, 12, SKN[3]); P.e(25, 70, 4, 6, SKN[4]); P.l(30, 60, 44, 88, 1.2, SKN[1]);
      for (const [yy, len] of [[64, 13], [80, 10]]) P.p([[23, yy - 3], [23 - len, yy + len * 0.7], [26, yy + 4]], '#0a0a0c'); // bone spurs out of the elbow
      P.e(46, 126, 13, 22, SKN[3]); P.e(42, 122, 6, 12, SKN[4]); P.l(60, 108, 61, 152, 1.2, SKN[1]); P.l(61, 152, 61, H + PAD, 1.2, SKN[1]);
      vein(g, V1); vein(g, V2);
    }, { seed: 41, noise: 0.06, dark: (y) => 0.87 - 0.07 * Math.max(0, Math.min(1, y / H)), mottle, after: (g) => { glow(g, V1.slice(1)); glow(g, V2.slice(1)); } });
    const T1 = [[45, -8], [44, 10], [46, 28], [45, 48]], T2 = [[72, -8], [73, 12], [71, 30], [72, 48]];
    const tile = FB.armCanvas(W, TH, (P, g, PAD) => { limb(P, -PAD, TH + PAD, 1000); /* (the upper arm's profile) */ P.l(61, -8, 61, 48, 1.2, SKN[1]); vein(g, T1); vein(g, T2); },
      { seed: 43, noise: 0.06, dark: () => 0.8, mottle, after: (g) => { glow(g, T1); glow(g, T2); } });
    return (handCache.arm = { start, tile });
  }

  // ======================================================================================
  // THE SECOND PHASE: revive where he fell
  // ======================================================================================
  function revive(B, o = {}) {
    if (!B || !B.api) return null;
    const f = B.finalFall || (() => { const d = B.units.find((u) => u.def && u.def.id === 'orcus'); return d ? { x: d.x, y: d.y, face: d.face } : { x: (B.T && B.T.W ? B.T.W : 640) - 90, y: (B.T && B.T.H ? B.T.H : 272) / 2, face: -1 }; })();
    const u = B.api.summon(null, 'orcus_ascended', 1, f.x, f.y, { team: 1 });
    if (!u) return null;
    u.summoned = false; u.card.boss = true; u.card.uid = 'boss2';
    u.maxhp *= TUNE.hp2; u.hp = u.maxhp; u.atk *= TUNE.atk2; u.face = f.face || -1; u.mana = u.manaMax * 0.5;
    B.finalFall = null; B.finalPhase = 2; B.orcusPhase = 2;
    B.over = false; B.winner = -1; B.endT = 0;
    B.sdShift = B.time; // the overtime clock starts over for his last stand
    const api = B.api; api.FX.ring(u.x, u.y, 96, NECRO); api.FX.ring(u.x, u.y, 64, VIOLET); motes(api, u.x, u.y, 4, 60, NECRO, 120);
    if (api.T && api.T.crater) api.T.crater(u.x, u.y, 18);
    api.text(u.x, u.y - u.spr.h - 30, 'ORCUS ASCENDS', NECRO, 1.8); api.S.play('roar'); api.S.play('boom'); B.shake = Math.max(B.shake || 0, 16);
    for (const v of api.enemies(u)) if (v.alive && Math.hypot(v.x - u.x, v.y - u.y) < 70 + v.rad && !v.big) { const d = Math.hypot(v.x - u.x, v.y - u.y) || 1; v.vx = (v.x - u.x) / d * 160; v.vy = (v.y - u.y) / d * 60; v.vz = 40; } // the blast shoves back whoever stood over his body
    if (!o.quiet && G.setMusic) G.setMusic('final');
    return u;
  }

  // ======================================================================================
  // SCENE CONTROLLER (js/finalboss.js) with his hand: it bursts up from below, grabs the box, tears it in two and drags it
  // down into the grave-light; then he rises where he fell
  // ======================================================================================
  const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
  const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
  const cine = {
    start(c2, ctl, B) { Object.assign(c2, { roared: false, ripped: false, flames: [], scraps: [] }); G.Sfx.play('thud'); if (B) B.shake = Math.max(B.shake || 0, 4); },
    update(c2, dt, ctl, B) {
      if (!c2.roared && c2.t > 0.92) { c2.roared = true; G.Sfx.play('roar'); if (B) B.shake = Math.max(B.shake || 0, 10); }
      if (!c2.spoke && c2.t > 1.0) { c2.spoke = true; if (G.Voice) G.Voice.say('orcus', 'NOT YET.'); } // the words come with the hand
      if (!c2.ripped && c2.t > 1.2) { c2.ripped = true; G.Sfx.play('packTear'); G.Sfx.play('boom'); if (B) B.shake = Math.max(B.shake || 0, 16);
        for (let i = 0; i < 26; i++) c2.scraps.push({ x: c2.x + c2.w / 2 + (Math.random() - 0.5) * 30, y: c2.y + c2.h * 0.45 + (Math.random() - 0.5) * c2.h * 0.6, vx: (Math.random() - 0.5) * 260, vy: -60 - Math.random() * 180, r: Math.random() * 6, vr: (Math.random() - 0.5) * 12, s: 3 + Math.random() * 5, life: 1.6 }); }
      if (c2.t > 0.3 && c2.t < 3.2) for (let i = 0; i < (c2.t > 1.1 ? 5 : 2); i++) c2.flames.push({ x: Math.random() * G.W, y: G.H + 4, vx: (Math.random() - 0.5) * 20, vy: -(60 + Math.random() * 160) * (c2.t > 1.1 ? 1.4 : 0.7), life: 0.7 + Math.random() * 0.9, s: 3 + Math.random() * 5 });
      for (const p of c2.flames) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
      c2.flames = c2.flames.filter((p) => p.life > 0);
      for (const p of c2.scraps) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.r += p.vr * dt; p.life -= dt; }
      c2.scraps = c2.scraps.filter((p) => p.life > 0 && p.y < G.H + 20);
    },
    // on screen: the box (as it was) grabbed by the hand, torn in two and dragged down; flames rising from below
    draw(c, c2, ctl, B, t) {
      const T = c2.t;
      // the dark: everything dims, and a crack of grave-light opens along the bottom of the screen
      const dim = 0.62 * (1 - 0.35 * clamp01(T / 1.2)) * (1 - clamp01((T - 1.8) / 1.2)); // (the box's own dimming, then the field shows through for the rising)
      if (dim > 0) { c.fillStyle = `rgba(4,8,6,${dim})`; c.fillRect(0, 0, G.W, G.H); }
      const crack = clamp01((T - 0.1) / 0.3) * (1 - clamp01((T - 2.4) / 0.5));
      if (crack > 0) { const gr = c.createLinearGradient(0, G.H - 40, 0, G.H); gr.addColorStop(0, 'rgba(36,200,102,0)'); gr.addColorStop(1, `rgba(36,200,102,${0.55 * crack})`); c.fillStyle = gr; c.fillRect(0, G.H - 40, G.W, 40); }
      const sh = (B && B.shake ? Math.min(6, B.shake) : 0) * (T < 2.6 ? 1 : 0), ox = (Math.random() - 0.5) * sh, oy = (Math.random() - 0.5) * sh;
      c.save(); c.translate(ox, oy);
      const bx = c2.x, byy = c2.y, bw = c2.w, bh = c2.h, ccx = bx + bw / 2;
      // the hand's track: rise (0.35-0.95), grip (0.95-1.2), tear (1.2-1.6), drag down and away (1.6-2.4)
      const HS = Math.max(2.2, Math.min(3.2, bh / 70)), hw = 104 * HS, hh = 150 * HS;
      const gripY = byy + bh * 0.58;                                      // where the fingertips close on the box
      const rise = ease((T - 0.35) / 0.6), drag = ease((T - 1.6) / 0.8);
      const handTop = (G.H + 20) + (gripY - hh * 0.06 - (G.H + 20)) * rise + drag * (G.H + hh - gripY + 40);
      const closed = T > 1.0;
      // the box: whole until the tear, then two halves pulled apart and dragged down with the hand
      const tear = ease((T - 1.2) / 0.4), down = drag * (G.H - byy + 40) + (T > 0.95 && T < 1.2 ? Math.sin((T - 0.95) * 40) * 2 : 0);
      if (T < 2.45) {
        const drawHalf = (side) => {
          c.save();
          const jag = []; for (let i = 0; i <= 12; i++) jag.push([ccx + ((i % 2) * 2 - 1) * 7 * (i % 3 ? 1 : 0.4), byy + (bh * i) / 12]);
          const pivX = ccx + side * bw * 0.25, pivY = byy + bh * 0.9;
          c.translate(pivX + side * 26 * tear, pivY + down); c.rotate(side * 0.22 * tear + side * 0.15 * drag); c.translate(-pivX, -pivY);
          c.beginPath(); if (side < 0) { c.moveTo(bx - 4, byy - 4); jag.forEach(([x, y]) => c.lineTo(x, y)); c.lineTo(bx - 4, byy + bh + 4); }
          else { c.moveTo(bx + bw + 4, byy - 4); jag.forEach(([x, y]) => c.lineTo(x, y)); c.lineTo(bx + bw + 4, byy + bh + 4); }
          c.closePath(); c.clip();
          const crump = clamp01((T - 0.95) / 0.3) * 0.06; c.translate(ccx, byy + bh * 0.6); c.scale(1 - crump * 0.5, 1 - crump); c.translate(-ccx, -(byy + bh * 0.6));
          if (c2.snap) c.drawImage(c2.snap, bx, byy, bw, bh); else G.panel(c, bx, byy, bw, bh, '#211826', '#140c10', '#ffd23a');
          if (T > 0.95) { c.fillStyle = `rgba(10,20,12,${0.35 * clamp01((T - 0.95) / 0.4)})`; c.fillRect(bx, byy, bw, bh); } // the hand's shadow / grave-rot spreading over it
          c.restore();
        };
        drawHalf(-1); drawHalf(1);
        // the rip: a burning seam along the tear
        if (T > 1.2 && T < 2.2) { c.strokeStyle = `rgba(138,255,180,${0.9 * (1 - drag)})`; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 12; i++) { const x = ccx + ((i % 2) * 2 - 1) * 5, y = byy + (bh * i) / 12 + down; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      }
      // the hand, drawn in chunky pixels over the box
      if (T > 0.3 && handTop < G.H + 10) { const im = handSprite(closed), AR = armSprites(), X = Math.round(ccx - hw / 2), Y = Math.round(handTop), H2 = Math.round(hh);
        c.imageSmoothingEnabled = false; c.drawImage(im, X, Y, Math.round(hw), H2);
        G.FinalBoss.armRun(c, AR.start, AR.tile, X, Y + H2 - Math.max(1, Math.round(H2 / 150)), Math.round(hw), H2 / 150, 1); } // his arm, from the wrist (over the hand's shaded last row) down off the bottom of the screen
      // scraps of the box and paper flying
      for (const p of c2.scraps) { c.save(); c.translate(p.x, p.y + down * 0.3); c.rotate(p.r); c.globalAlpha = Math.min(1, p.life); c.fillStyle = (p.s | 0) % 2 ? '#3a2a34' : '#d8b060'; c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); c.restore(); }
      // dark flames boiling up from below
      for (const p of c2.flames) { const a = clamp01(p.life * 1.4); c.globalAlpha = a; c.fillStyle = p.life > 0.6 ? '#0a1a10' : p.life > 0.35 ? '#1a8a4a' : '#6aff8a'; c.fillRect(p.x | 0, p.y | 0, p.s, p.s * 1.6); }
      c.globalAlpha = 1;
      // the words that come with the hand
      if (T > 1.0 && T < 2.9) { const a = clamp01((T - 1.0) / 0.3) * (1 - clamp01((T - 2.5) / 0.4)); c.globalAlpha = a;
        G.txt(c, '"NOT YET."', G.W / 2, Math.max(40, byy - 18), '#8affb4', 26, 'center', true, true); c.globalAlpha = 1; }
      c.restore();
    },
  };
  function scene(getB, s, restart) {
    addFlavor();
    return G.FinalBoss.controller(getB, s, restart, {
      phaseKey: 'orcusPhase', p1Key: 'orcusP1', revive: (B) => revive(B), sprite2: 'orcus2', riseAt: 2.6, spawnAt: 2.2, cine,
      col: { husk: '#2a322a', a: '#24c866', b: '#b06aff', core: '#eafff0', ring: '#6aff8a', tint: NECRO },
      riseFx: (api, f, dt) => { if (Math.random() < dt * 40) motes(api, f.x + (Math.random() - 0.5) * 50, f.y + (Math.random() - 0.5) * 10, 2, 1, Math.random() < 0.3 ? VIOLET : NECRO, 30); },
    });
  }

  // phase 2 after a reload: the fight restarts in his last form. There are no fallen on a fresh field for him to melt down, so a
  // small escort of the damned stands with him instead (as strong as the old one: two Glabrezu for the two risen minotaurs,
  // a horde of Lemures for the zombies)
  function army2() {
    const a = [{ card: { id: 'orcus_ascended', kind: 'unit', tier: 1, boss: true, uid: 'boss2' }, x: G.BOSS_X, y: 146 }];
    if (G.UNITS.glabrezu) a.push({ card: { id: 'glabrezu', kind: 'unit', tier: 1, uid: 'e0' }, x: 470, y: 96 }, { card: { id: 'glabrezu', kind: 'unit', tier: 1, uid: 'e1' }, x: 470, y: 196 });
    if (G.UNITS.lemure) a.push({ card: { id: 'lemure', kind: 'unit', tier: 3, uid: 'e2' }, x: 430, y: 146 });
    return a;
  }
  // his court at 3-3: the damned and the devils who drive them (no undead, no dragons: demons only), Orcus at the back
  const COURT = ['lemure', 'lemure', 'dretch', 'dretch', 'quasit', 'imp', 'glabrezu', 'glabrezu', 'chain_devil', 'chain_devil', 'horned_devil', 'gorehowler', 'cerberus'];
  function army(stage) { return G.FinalBoss.demonArmy(stage, { pool: COURT, budget: TUNE.budget, boss: 'orcus' }); }
  function isFinal(kind, s) { return G.FinalBoss.is('orcus', kind, s); }

  G.Orcus = { isFinal, army, army2, scene, revive, handSprite, armSprites };
  G.FinalBoss.register({ id: 'orcus', name: 'Orcus', unit: 'orcus', unit2: 'orcus_ascended', phaseKey: 'orcusPhase', p1Key: 'orcusP1',
    fallLine: 'Orcus falls. The land is yours.', voice: 'orcus', isFinal, army, army2, scene, revive, handSprite,
    tune: TUNE, setBudget: (b) => { TUNE.budget = b; } });
})();
