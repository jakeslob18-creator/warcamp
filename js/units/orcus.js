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

  function orcusArt(pose, tier, P2) {
    const SZ = (P2 ? 0.7 : 0.62) * G.artScale(P2 ? 'orcus2' : 'orcus', tier), k = K * SZ, W = 300, H = 258, PW = Math.ceil(W * k), PH = Math.ceil(H * k), N = PW * PH;
    const ph = pose.walk || 0, atk = pose.atk || 0, sw = Math.sin(ph * Math.PI / 2), cwk = Math.cos(ph * Math.PI / 2), noWand = !!pose.unarmed;
    const cx = 152, by = 252, bob = Math.abs(cwk) * 1.8;
    const lean = atk === 1 ? -6 : atk === 2 ? 9 : 2;
    const T0 = (x, y) => [cx + x + lean * (-y / 100), by + y - bob];

    const DEP = new Float32Array(N).fill(-1e9), NX = new Float32Array(N), NY = new Float32Array(N), NZ = new Float32Array(N);
    const Uc = new Float32Array(N), Vc = new Float32Array(N), MAT = new Uint8Array(N), PART = new Uint8Array(N), DARK = new Float32Array(N), MC = new Uint8Array(N * 3);
    // materials: 1 skin, 2 horn, 3 hoof / claw, 4 wing bone, 5 wing membrane (baked colour), 6 fur
    let partN = 0;
    const put = (i, d, nx, ny, nz, u, v, mat, part, dark) => { if (d <= DEP[i]) return; DEP[i] = d; NX[i] = nx; NY[i] = ny; NZ[i] = nz; Uc[i] = u; Vc[i] = v; MAT[i] = mat; PART[i] = part; DARK[i] = dark; };
    const cap = (A2, B2, ra, rb, z0, mat = 1, dark = 0) => {
      const part = ++partN, ax = A2[0] * k, ay = A2[1] * k, bx = B2[0] * k, by2 = B2[1] * k, Ra = ra * k, Rb = rb * k;
      const dx = bx - ax, dy = by2 - ay, L2 = dx * dx + dy * dy || 1e-6, L = Math.sqrt(L2), R = Math.max(Ra, Rb);
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - R)), x1 = Math.min(PW - 1, Math.ceil(Math.max(ax, bx) + R));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by2) - R)), y1 = Math.min(PH - 1, Math.ceil(Math.max(ay, by2) + R));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2));
        const qx = ax + dx * t, qy = ay + dy * t, r = Ra + (Rb - Ra) * t, ex = px - qx, ey = py - qy, d2 = ex * ex + ey * ey;
        if (d2 >= r * r) continue;
        const h = Math.sqrt(r * r - d2);
        put(y * PW + x, z0 * k + h, ex / r, ey / r, h / r, t * L, (ex * -dy + ey * dx) / L, mat, part, dark);
      }
      return part;
    };
    const ell = (C, rx, ry, rot, z0, mat = 1, dark = 0, rz) => {
      const part = ++partN, cxp = C[0] * k, cyp = C[1] * k, RX = rx * k, RY = ry * k, RZ = (rz || Math.min(rx, ry)) * k, cs = Math.cos(rot), sn = Math.sin(rot), R = Math.max(RX, RY);
      const x0 = Math.max(0, Math.floor(cxp - R)), x1 = Math.min(PW - 1, Math.ceil(cxp + R)), y0 = Math.max(0, Math.floor(cyp - R)), y1 = Math.min(PH - 1, Math.ceil(cyp + R));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const ox = x + 0.5 - cxp, oy = y + 0.5 - cyp, lx = ox * cs + oy * sn, ly = -ox * sn + oy * cs, q = (lx * lx) / (RX * RX) + (ly * ly) / (RY * RY);
        if (q >= 1) continue;
        const h = Math.sqrt(1 - q); let gx = lx / (RX * RX), gy = ly / (RY * RY), gz = h / RZ; const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl;
        put(y * PW + x, z0 * k + h * RZ, gx * cs - gy * sn, gx * sn + gy * cs, gz, lx, ly, mat, part, dark);
      }
      return part;
    };
    const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

    // ---------------- skeleton ----------------
    // hip, knee, ankle, toes: a demon's heavy, man-shaped leg (the knee forward, flat on a broad clawed foot)
    const legPose = (s) => { const fx = 5 + s * 19, lift = s < -0.35 ? (-s - 0.35) * 4 : 0; return [[s * 3, -64], [12 + s * 11, -35], [fx - 2, -8 - lift], [fx + 11, -2 - lift * 0.4]]; };
    const sn0 = Math.max(-1, Math.min(1, 0.4 + sw * 0.6)), sf0 = Math.max(-1, Math.min(1, -0.4 - sw * 0.6));
    const LG = { near: legPose(atk ? 0.5 : sn0).map(([x, y]) => T0(x, y)), far: legPose(atk ? -0.5 : sf0).map(([x, y], i) => { const p = T0(x, y); p[0] -= [6, 5, 4, 4][i]; return p; }) };
    const NS = T0(12, -120), FS = T0(-6, -121);
    const [NE, NH] = atk === 1 ? [T0(6, -146), T0(-6, -164)] : atk === 2 ? [T0(36, -110), T0(58, -96)] : [T0(30 + sw * 1.5, -101), T0(55 + sw * 2, -91)]; // (idle: the arm out, the hand on the planted staff)
    const [FE, FH] = atk === 1 ? [T0(-26, -134), T0(-38, -150)] : atk === 2 ? [T0(-8, -98), T0(8, -84)] : [T0(-24 - sw * 2, -98), T0(-22 - sw * 3, -78)];
    const HD = [cx + 28 + lean * 1.3, by - 140 - bob], Hp = (x, y) => [HD[0] + x, HD[1] + y];

    // ---------------- wings (2D membranes, written into the depth buffer) ----------------
    const [cv, g] = A.canvas(PW, PH); g.imageSmoothingEnabled = false;
    const wr = atk === 1 ? 0.3 : atk === 2 ? -0.32 : sw * 0.05;
    const wingGeo = (J, Wr0, F0, E0, rotK) => { const rot = wr * rotK, R2 = ([x, y]) => { const dx = x - J[0], dy = y - J[1]; return [J[0] + dx * Math.cos(rot) - dy * Math.sin(rot), J[1] + dx * Math.sin(rot) + dy * Math.cos(rot)]; };
      return { J, Wr: R2(Wr0), F: F0.map(R2), E: R2(E0) }; };
    const farW = wingGeo(T0(-4, -124), T0(-20, -192), [T0(-58, -190), T0(-80, -164), T0(-78, -134)], T0(-14, -112), 0.85);
    const nearW = wingGeo(T0(-10, -122), T0(-62, -188), [T0(-110, -170), T0(-130, -132), T0(-114, -98)], T0(-24, -94), 1);
    const MEM = P2 ? ['#140a12', '#3a1630'] : ['#120c14', '#30223a'];
    const membrane = (w, base, lit, gg, holes) => {
      const { J, Wr, F, E } = w, P2p = (p) => [p[0] * k, p[1] * k], edge = [J, Wr];
      F.forEach((t, i) => { edge.push(t); const n = F[i + 1] || E, mx = (t[0] + n[0]) / 2, my = (t[1] + n[1]) / 2; edge.push([mx + (Wr[0] - mx) * 0.28, my + (Wr[1] - my) * 0.28]); });
      edge.push(E);
      const far = F[1], grd = gg.createLinearGradient(J[0] * k, J[1] * k, far[0] * k, far[1] * k);
      grd.addColorStop(0, SH(base, -0.3)); grd.addColorStop(0.55, base); grd.addColorStop(0.92, lit); grd.addColorStop(1, SH(lit, 0.2));
      gg.fillStyle = grd; gg.beginPath(); edge.map(P2p).forEach(([x, y], i) => (i ? gg.lineTo(x, y) : gg.moveTo(x, y))); gg.closePath(); gg.fill();
      gg.fillStyle = 'rgba(0,0,0,0.3)';
      F.forEach((t, i) => { const n = F[i + 1] || E, mx = (t[0] + n[0]) / 2, my = (t[1] + n[1]) / 2, a = lerp2(Wr, t, 0.55), b = lerp2(Wr, n, 0.55);
        gg.beginPath(); [a, t, [mx + (Wr[0] - mx) * 0.28, my + (Wr[1] - my) * 0.28], b].map(P2p).forEach(([x, y], j) => (j ? gg.lineTo(x, y) : gg.moveTo(x, y))); gg.closePath(); gg.fill(); });
      // veins: grave-green in his last form, dull and dark before
      gg.strokeStyle = P2 ? 'rgba(106,255,138,0.55)' : 'rgba(90,120,80,0.35)'; gg.lineWidth = Math.max(1, 0.7 * k);
      F.forEach((t) => { const a = lerp2(Wr, t, 0.15), b = lerp2(Wr, t, 0.82); gg.beginPath(); gg.moveTo(a[0] * k, a[1] * k); gg.quadraticCurveTo((a[0] + b[0]) / 2 * k + 2, (a[1] + b[1]) / 2 * k + 2, b[0] * k, b[1] * k); gg.stroke(); });
      // ragged holes torn through the membrane near its trailing edge
      gg.globalCompositeOperation = 'destination-out';
      holes.forEach(([fi, s, r]) => { const t = F[fi], n = F[fi + 1] || E, p = lerp2(lerp2(Wr, t, 0.72 + s * 0.1), lerp2(Wr, n, 0.72 + s * 0.1), 0.5); gg.beginPath(); gg.ellipse(p[0] * k, p[1] * k, r * k, r * 0.7 * k, 0.4, 0, 7); gg.fill(); });
      gg.globalCompositeOperation = 'source-over';
    };
    membrane(farW, MEM[0], MEM[1], g, [[0, 0.5, 3.2], [1, 1, 2.4]]);
    { const [nc, ng] = A.canvas(PW, PH); membrane(nearW, SH(MEM[0], 0.12), SH(MEM[1], 0.22), ng, [[0, 0.3, 3.6], [1, 1.1, 2.8], [2, 0.4, 3]]);
      const md = ng.getImageData(0, 0, PW, PH).data, zW = 21 * k;
      for (let i = 0; i < N; i++) if (md[i * 4 + 3] > 110 && zW > DEP[i]) { DEP[i] = zW; MAT[i] = 5; PART[i] = 250; DARK[i] = 0; MC[i * 3] = md[i * 4]; MC[i * 3 + 1] = md[i * 4 + 1]; MC[i * 3 + 2] = md[i * 4 + 2]; } }

    // ---------------- volumes ----------------
    for (const [w, z] of [[farW, -46], [nearW, 22]]) { // wing arm, fingers and the hooked thumb claw
      const dk = z < -40 ? 0.34 : 0.1;
      cap(w.J, w.Wr, 4.6, 3.2, z, 4, dk); ell(w.Wr, 3.6, 3.6, 0, z + 1, 4, dk);
      w.F.forEach((t) => cap(w.Wr, t, 2.2, 0.9, z - 1, 4, dk));
      const ux = w.Wr[0] - w.J[0], uy = w.Wr[1] - w.J[1], ul = Math.hypot(ux, uy) || 1;
      cap(w.Wr, [w.Wr[0] + (ux / ul) * 10, w.Wr[1] + (uy / ul) * 10 - 3], 1.9, 0.4, z + 1, 3, 0.1);
    }
    // far arm (behind the body)
    cap(FS, FE, 7, 6, -20, 1, 0.38); cap(FE, FH, 6.6, 5.2, -19, 1, 0.38); ell(FH, 5.6, 5.2, 0, -17, 1, 0.4);
    for (let i = 0; i < 3; i++) cap([FH[0] - 3 + i * 3, FH[1] + 3], [FH[0] - 2 + i * 3, FH[1] + 9], 1.3, 0.3, -16, 3, 0.3);
    // far leg (set back, darker): a thick thigh, a heavy calf, the ankle and a broad three-clawed foot
    const leg = (P, z, dk, near) => { const [h0, k0, an, to] = P, ta = Math.atan2(k0[1] - h0[1], k0[0] - h0[0]), sa = Math.atan2(an[1] - k0[1], an[0] - k0[0]);
      cap(h0, k0, 13.6, 9.6, z, 1, dk); ell(lerp2(h0, k0, 0.42), 12.4, 9.4, ta, z + 2, 1, dk, 9);                     // thigh, its great muscle
      ell(k0, 7.6, 6.8, 0, z + 2.5, 1, dk);                                                                          // knee
      cap(k0, an, 8.4, 5.4, z + 1, 1, dk); ell([lerp2(k0, an, 0.34)[0] - 3.4, lerp2(k0, an, 0.34)[1]], 6.2, 9.6, sa - 1.57, z, 1, dk + 0.04, 6); // shin, the calf behind
      ell(an, 5.6, 4.8, 0, z + 1.5, 1, dk);                                                                          // ankle
      ell(lerp2(an, to, 0.5), 9.2, 3.9, Math.atan2(to[1] - an[1], to[0] - an[0]), z + 2, 1, dk + 0.02, 4);           // the foot, flat and broad
      for (let i = 0; i < 3; i++) cap([to[0] - 1, to[1] - 2.6 + i * 1.5], [to[0] + 6 - i * 0.6, to[1] + 0.6 + i * 0.5], 1.9, 0.35, z + 3 + i, 3, dk); // claws
      cap([an[0] - 3, an[1] - 1], [an[0] - 10, an[1] + 1.5], 2.4, 0.4, z - 1, 2, dk);                                 // a horn spur off the heel
      cap([k0[0] + 2, k0[1] - 3], [k0[0] + 8, k0[1] - 8.5], 2.3, 0.4, z + 4, 2, dk);                                 // and one jutting from the knee
    };
    leg(LG.far, -12, 0.32, false);
    // tail: a lash from the rump down to a tuft on the ground
    { const tw = Math.sin(ph * 1.57) * 3, pts = [T0(-18, -64), T0(-34, -54 + tw), T0(-46, -36), T0(-46 + tw, -16), T0(-38, -6)];
      for (let i = 0; i < pts.length - 1; i++) cap(pts[i], pts[i + 1], 3.4 - i * 0.6, 3 - i * 0.6, -14, 1, 0.22);
      ell(pts[pts.length - 1], 5, 3.4, 0.3, -13, 6, 0.2); }
    ell(T0(-10, -116), 13, 11, 0, -8, 1, 0.22);                                              // far shoulder hump
    // the body: hips, the great bloated belly, a deep chest, back and shoulders
    ell(T0(-2, -66), 18, 12, 0.1, -2, 6, 0.08);                                               // furred haunches
    const bellyP = ell(T0(11, -86), 25, 21, 0, 0, 1, 0, 23);
    const chestP = ell(T0(4, -112), 26, 18, -0.28, 0, 1, 0, 19);
    ell(T0(-14, -104), 13, 19, 0.2, 2, 1, 0.05);
    ell(T0(-2, -127), 17, 9, -0.2, 3, 1);
    ell(T0(19, -112), 11, 9, -0.4, 8, 1, 0, 8);                                               // near pec
    // near leg (forward)
    leg(LG.near, 10, 0, true);
    // a ragged wrap of black fur slung round his hips, hanging in strips over the thighs
    for (const [x0, y0, x1, y1, r, z] of [[-10, -70, -12, -50, 7, -6], [-2, -71, -3, -47, 7, 18], [7, -72, 9, -44, 7.4, 22], [15, -72, 18, -51, 6.6, 23], [22, -74, 26, -57, 5.6, 22]])
      cap(T0(x0, y0), T0(x1, y1), r, r * 0.62, z, 6, z < 0 ? 0.22 : 0.04);
    // neck and head: a thick neck, a broad goat skull, a heavy brow, a long muzzle, slack jaw and a goat's beard
    cap(T0(8, -126), HD, 10.5, 8, 2, 1);
    ell(HD, 12.5, 11.5, 0, 4, 1);
    ell(Hp(5, -4.5), 7.8, 4.2, 0.15, 8, 1, 0, 5);
    cap(Hp(3, 0), Hp(23, 9), 7.6, 2.8, 6, 1);
    ell(Hp(22, 8.5), 3.2, 2.6, 0, 8, 1);
    cap(Hp(2, 7.5), Hp(16, 13), 5.4, 1.8, 5, 1, 0.12);
    cap(Hp(9, 12), Hp(4, 28), 4.4, 1.1, 6, 6);                                                // beard
    cap(Hp(-5, -3), Hp(-16, 1.5), 3, 0.8, 3, 1, 0.1);                                         // ear
    // ram horns: thick ridged spirals from the crown, back, down and curling forward round the ear
    const horn = (cxo, cyo, z, dark, r0, turns) => {
      const n = 30, ccx = HD[0] + cxo, ccy = HD[1] + cyo, pts = [];
      for (let i = 0; i <= n; i++) { const t = i / n, th = -1.3 - t * turns, r = r0 * (1 - t * 0.6); pts.push([ccx + Math.cos(th) * r, ccy + Math.sin(th) * r]); }
      for (let i = 0; i < n; i++) { const t = i / n, w = 5.4 - t * 3.6; cap(pts[i], pts[i + 1], w, 5.4 - (i + 1) / n * 3.6, z + (dark ? 0 : t * 4), 2, dark); }
      return pts; };
    const hornFarPts = horn(-4, -3, -2, 0.42, 13, 5.4);
    const hornPts = horn(-7, -2, 10, 0, 15, 5.6);
    const crownSegs = [];
    if (P2) { // the crown of his last form: a ring of black horns rising from the brow and skull, and two brow spikes
      for (const [ox, oy, a, L, z] of [[-6, -10, -1.9, 15, 2], [-1, -12, -1.65, 18, 5], [4, -11, -1.4, 14, 7], [9, -8, -1.1, 10, 9]]) {
        const p0 = Hp(ox, oy), p1 = Hp(ox + Math.cos(a) * L, oy + Math.sin(a) * L); cap(p0, p1, 2.6, 0.5, z, 2, 0); crownSegs.push([p0[0], p0[1], p1[0], p1[1], 2]); }
      cap(Hp(10, -7), Hp(17, -15), 2, 0.4, 10, 2, 0);
      for (let i = 0; i < 4; i++) cap(T0(-6 - i * 7, -124 + i * 2), T0(-12 - i * 7, -138 + i * 2), 2.2, 0.4, 4, 2, 0.1); // spines along the back
    }
    // near arm in front: shoulder, bicep, forearm, the clawed hand on the staff
    cap(NS, NE, 7.8, 6.6, 24, 1); ell(lerp2(NS, NE, 0.45), 7.4, 6.2, Math.atan2(NE[1] - NS[1], NE[0] - NS[0]), 26, 1, 0, 6);
    cap(NE, NH, 7.6, 5.6, 25, 1); ell(lerp2(NE, NH, 0.35), 7.4, 6.2, Math.atan2(NH[1] - NE[1], NH[0] - NE[0]), 27, 1, 0, 6);
    ell(NS, 13, 11.5, -0.3, 28, 1, 0, 10);
    ell(NH, 6.2, 5.8, 0, 28, 1);
    if (P2) { ell(T0(10, -124), 10, 6, -0.3, 30, 2, 0.05); for (let i = 0; i < 3; i++) cap(T0(4 + i * 6, -128), T0(2 + i * 6, -138 - (i === 1 ? 4 : 0)), 2, 0.4, 31, 2, 0); } // a bone pauldron with spikes

    // ---------------- shade ----------------
    const SK = (P2 ? ['#050605', '#0a0e0b', '#111712', '#1a221a', '#243024', '#303e2e', '#40503b', '#56644a'] : ['#070807', '#0e130f', '#172019', '#202c21', '#2c3a2b', '#3c4b38', '#536148', '#6d7a59']).map(hex);
    const FU = ['#050404', '#0b0908', '#130f0c', '#1c1612', '#271f18', '#33291f', '#433528'].map(hex);
    const HN = (P2 ? ['#060505', '#0e0c0c', '#181514', '#24201d', '#332d28', '#463e35', '#5c5245'] : ['#0e0b09', '#211b15', '#352c23', '#4c4132', '#665846', '#86765c', '#a8987a']).map(hex);
    const HF = ['#040303', '#0b0909', '#161212', '#241e1e'].map(hex);
    const GLOW = [hex('#0a2614'), hex('#0f6a34'), hex('#24c866'), hex('#8affb4'), hex('#eafff0')];
    const LX = -0.48, LY = -0.72, LZ = 0.5, LL = Math.hypot(LX, LY, LZ), lx = LX / LL, ly = LY / LL, lz = LZ / LL;
    const BAY = [0, 0.5, 0.75, 0.25];
    const core = T0(12, -98), coreP = [core[0] * k, core[1] * k];
    const img = g.getImageData(0, 0, PW, PH), D = img.data;
    const CELL = 5.4 * k * 1.9;
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const i = y * PW + x, m = MAT[i]; if (!m) continue;
      const nx = NX[i], ny = NY[i], nz = NZ[i];
      let b = 0.06 + 0.98 * Math.max(0, nx * lx + ny * ly + nz * lz);
      b += 0.12 * Math.pow(1 - nz, 2) * Math.max(0, -nx * 0.3 + ny);               // cold bounce light from the grave-fire below
      b -= DARK[i];
      b += (BAY[(x & 1) + ((y & 1) << 1)] - 0.375) * 0.09;
      let col;
      if (m === 1 || m === 4) {
        const pu = Uc[i] / k, pv = Vc[i] / k, part = PART[i];
        // grey, rotting flesh: mottled blotches, a net of dark veins, and fat folds across the belly
        b += (vnoise(pu * 0.22 + part * 3.1, pv * 0.22, 7) - 0.5) * 0.22;
        const vein = Math.abs(vnoise(pu * 0.34 + part * 1.7, pv * 0.34, 11) - 0.5) < 0.035;
        if (part === bellyP && Math.abs(((pv + 40) % 8.5) - 4.25) < 0.55 && nz > 0.25) b -= 0.22;   // the folds of his belly
        let ri = Math.max(0, Math.min(7, Math.floor(b * 8)));
        if (vein && b > 0.2) ri = Math.max(0, ri - 2);
        col = SK[ri];
        if (P2 && m === 1) { // his last form is cracked through, the cracks burning with grave-fire
          const cu = Uc[i] / CELL, cvv = Vc[i] / CELL + part * 13.7, gu = Math.floor(cu), gv = Math.floor(cvv);
          let f1 = 9, f2 = 9, id1 = 0, id2 = 0;
          for (let j = -1; j <= 1; j++) for (let q = -1; q <= 1; q++) { const gx = gu + j, gy = gv + q, fx = gx + hash(gx, gy, 1), fy = gy + hash(gx, gy, 2), d = Math.hypot(cu - fx, cvv - fy);
            if (d < f1) { f2 = f1; id2 = id1; f1 = d; id1 = gx * 7919 + gy; } else if (d < f2) { f2 = d; id2 = gx * 7919 + gy; } }
          const edge = f2 - f1, dc = Math.hypot(x - coreP[0], y - coreP[1]), heat = Math.max(0, 1 - dc / (34 * k));
          const seam = hash(Math.min(id1, id2), Math.max(id1, id2), 5) < 0.22 + heat * 0.6 && DARK[i] < 0.3;
          if (edge < 0.06 && seam) col = edge < 0.028 ? GLOW[3 + (heat > 0.55 ? 1 : 0)] : GLOW[2];
          else if (edge < 0.12 && seam) col = edge < 0.09 ? GLOW[1] : GLOW[0];
        }
        if (m === 4) col = SK[Math.max(0, ri - 2)];
      } else if (m === 6) { // fur: dark, coarse strands running down the limb, lighter tips
        const strand = Math.floor(Vc[i] / (1.25 * k)), hv = hash(strand, PART[i], 3), along = (Uc[i] / k + hv * 9) % 6;
        let ri = Math.max(0, Math.min(6, Math.floor((b + (hv - 0.5) * 0.3) * 7)));
        if (along < 0.9) ri = Math.max(0, ri - 2); else if (along > 5.2 && b > 0.45) ri = Math.min(6, ri + 1);
        col = FU[ri];
      } else if (m === 2) { // horn with growth ridges
        const ring = (Uc[i] / k) % 3.4 < 0.9;
        col = HN[Math.max(0, Math.min(6, Math.floor(b * 7) - (ring ? 1 : 0)))];
        if (P2 && ring && b > 0.58 && hash(x, y, 9) < 0.12) col = GLOW[1];
      } else if (m === 5) col = [MC[i * 3], MC[i * 3 + 1], MC[i * 3 + 2]];
      else col = HF[Math.max(0, Math.min(3, Math.floor(b * 4)))];
      const o = i * 4; D[o] = col[0]; D[o + 1] = col[1]; D[o + 2] = col[2]; D[o + 3] = 255;
    }
    for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) { // contour lines where one volume passes in front of another
      const i = y * PW + x; if (!MAT[i]) continue;
      for (const j of [i - 1, i + 1, i - PW, i + PW]) if (MAT[j] && PART[j] !== PART[i] && DEP[j] - DEP[i] > 5 * k) { const o = i * 4; D[o] = 6; D[o + 1] = 8; D[o + 2] = 6; break; }
    }
    g.putImageData(img, 0, 0);
    const P2px = (p) => [Math.round(p[0] * k), Math.round(p[1] * k)];
    const line = (x1, y1, x2, y2, w, c2) => { g.strokeStyle = c2; g.lineWidth = Math.max(1, w * k); g.lineCap = 'round'; g.beginPath(); g.moveTo(x1 * k, y1 * k); g.lineTo(x2 * k, y2 * k); g.stroke(); };
    const disc = (x, y, r, c2) => { g.fillStyle = c2; g.beginPath(); g.ellipse(x * k, y * k, Math.max(0.6, r * k), Math.max(0.6, r * k), 0, 0, 7); g.fill(); };

    // ---------------- the Staff of Orcus: a tall haft of fused bone, iron-shod, crowned with a skull ----------------
    // idle and walking it stands planted on the ground beside him, gripped mid-haft; the windup lifts it back over his
    // head and the strike brings the skull down in front of him
    const hx = NH[0], hy = NH[1];
    let skull = null, b0, b1;
    if (atk === 1) { const a = -2.4, dx = Math.cos(a), dy = Math.sin(a); b1 = [hx + dx * 96, hy + dy * 96]; b0 = [hx - dx * 72, hy - dy * 72]; }
    else if (atk === 2) { const a = 0.72, dx = Math.cos(a), dy = Math.sin(a); b1 = [hx + dx * 74, hy + dy * 74]; b0 = [hx - dx * 92, hy - dy * 92]; }
    else { b0 = T0(46 + sw * 3, 0); const dx = hx - b0[0], dy = hy - b0[1], dl = Math.hypot(dx, dy) || 1; b1 = [b0[0] + (dx / dl) * 196, b0[1] + (dy / dl) * 196]; }
    if (!noWand) {
      const L0 = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]) || 1, wdx = (b1[0] - b0[0]) / L0, wdy = (b1[1] - b0[1]) / L0, wnx = -wdy, wny = wdx;
      const at = (s2, o = 0) => [b0[0] + wdx * L0 * s2 + wnx * o, b0[1] + wdy * L0 * s2 + wny * o];
      line(b0[0], b0[1], b1[0], b1[1], 4.6, '#241e17');                                                      // the haft's dark edge
      line(b0[0] + wnx * 0.5, b0[1] + wny * 0.5, b1[0] + wnx * 0.5, b1[1] + wny * 0.5, 3.2, P2 ? '#8e8468' : '#a89c7c'); // bone
      line(b0[0] - wnx * 0.9, b0[1] - wny * 0.9, b1[0] - wnx * 0.9, b1[1] - wny * 0.9, 1.1, P2 ? '#c8c0a4' : '#e2d8bc'); // its lit edge
      for (let s2 = 0.1; s2 < 0.86; s2 += 0.075) { const p = at(s2); line(p[0] - wnx * 2.3, p[1] - wny * 2.3, p[0] + wnx * 2.3, p[1] + wny * 2.3, 1.2, '#3a3026'); } // joints of fused vertebrae
      for (const s2 of [0.3, 0.62]) { const p = at(s2), q = at(s2 + 0.025); line(p[0] - wnx * 3, p[1] - wny * 3, p[0] + wnx * 3, p[1] + wny * 3, 2.2, '#24222a'); line(q[0] - wnx * 2.8, q[1] - wny * 2.8, q[0] + wnx * 2.8, q[1] + wny * 2.8, 1.4, '#3c3a44'); } // iron bands
      line(b0[0], b0[1], at(0.06)[0], at(0.06)[1], 4.4, '#1e1c22');                                          // the iron shoe
      line(b0[0] - wdx * 3.2, b0[1] - wdy * 3.2, b0[0], b0[1], 2, '#2e2c34');                               // its spike
      // the head: an iron collar and four hooked prongs cradling the skull
      const cP = at(0.94);
      line(cP[0] - wnx * 4.4, cP[1] - wny * 4.4, cP[0] + wnx * 4.4, cP[1] + wny * 4.4, 3, P2 ? '#1a1416' : '#2c2a30');
      for (const sd of [-1, -0.4, 0.4, 1]) { const q0 = [cP[0] + wnx * sd * 3.6, cP[1] + wny * sd * 3.6], q1 = [b1[0] + wnx * sd * 7.2 + wdx * 4, b1[1] + wny * sd * 7.2 + wdy * 4], q2 = [q1[0] - wnx * sd * 2 + wdx * 3.4, q1[1] - wny * sd * 2 + wdy * 3.4];
        line(q0[0], q0[1], q1[0], q1[1], 1.5, '#16141a'); line(q1[0], q1[1], q2[0], q2[1], 1.1, '#16141a'); }
      // the skull, upright and facing forward, set on the haft's top
      const sc = [b1[0] + wdx * 6.5, b1[1] + wdy * 6.5];
      disc(sc[0], sc[1], 8.4, '#241e17'); disc(sc[0] - 0.5, sc[1] - 0.8, 7.5, P2 ? '#b8ae8e' : '#cfc4a2'); disc(sc[0] - 2.2, sc[1] - 2.8, 4, P2 ? '#d8d0b6' : '#ece4cc'); // cranium, lit top-left
      line(sc[0] + 1.2, sc[1] + 6.2, sc[0] + 6.8, sc[1] + 5.6, 3.2, '#b2a684');                                                     // jaw
      for (let i = 0; i < 5; i++) line(sc[0] + 0.8 + i * 1.4, sc[1] + 4.8, sc[0] + 0.8 + i * 1.4, sc[1] + 6.8, 0.6, '#2a241c');      // teeth
      disc(sc[0] + 2.2, sc[1] - 0.2, 2.1, '#0c0a08'); disc(sc[0] + 6, sc[1] + 0.3, 1.5, '#0c0a08');                                 // sockets
      line(sc[0] + 4.4, sc[1] + 2.4, sc[0] + 4.9, sc[1] + 3.7, 1, '#0c0a08');                                                       // nose
      line(sc[0] - 4, sc[1] - 3, sc[0] - 1, sc[1] - 0.5, 0.7, '#5a4e3a');                                                           // a crack across the brow
      skull = sc;
      for (let i = 0; i < 3; i++) line(hx - 3.4 + i * 3, hy - 3, hx - 2.2 + i * 3, hy + 3.2, 1.8, '#141814');                       // claws over the grip
    }

    // ---------------- finish, then the glow that sits on top ----------------
    A.finish(cv, { seed: 331 + ph * 3 + atk * 11 + (P2 ? 77 : 0) + (noWand ? 5 : 0), noise: 0.02, grad: 0 });
    const dot = (p, c2, w = 1, h = 1) => { const [x, y] = P2px(p); g.fillStyle = c2; g.fillRect(x, y, w, h); };
    // eyes: deep under the brow, burning sickly green (blazing white-green in his last form)
    { const [ex, ey] = P2px(Hp(7, -1.6)); g.fillStyle = '#020302'; g.fillRect(ex - 2, ey - 1, 5, 1);
      g.fillStyle = P2 ? '#ffffff' : '#d8ff7a'; g.fillRect(ex - 1, ey, 3, 1); g.fillStyle = P2 ? '#8affb4' : '#7ad83a'; g.fillRect(ex - 2, ey, 1, 1); g.fillRect(ex + 2, ey, 1, 1);
      if (P2) { g.fillStyle = 'rgba(138,255,180,0.6)'; g.fillRect(ex - 1, ey + 1, 3, 1); g.fillRect(ex + 3, ey - 1, 2, 1); } }
    { const [mx0, my0] = P2px(Hp(6, 8)), [mx1, my1] = P2px(Hp(18, 11)), n = Math.max(3, mx1 - mx0); // the mouth: a seam of grave-light between his jaws
      for (let i = 0; i <= n; i++) { const t = i / n, x = Math.round(mx0 + (mx1 - mx0) * t), y = Math.round(my0 + (my1 - my0) * t) + (i % 3 === 1 ? -1 : 0);
        g.fillStyle = P2 ? (i % 3 === 1 ? '#eafff0' : '#24c866') : (i % 3 === 1 ? '#8affb4' : '#1a6a34'); g.fillRect(x, y, 1, 1); } }
    if (skull) { const [sx, sy] = P2px([skull[0] + 2.2, skull[1] - 0.2]), [s2x, s2y] = P2px([skull[0] + 6, skull[1] + 0.3]);
      g.fillStyle = NECRO; g.fillRect(sx - 1, sy - 1, 2, 2); g.fillRect(s2x - 1, s2y - 1, 2, 2);
      g.fillStyle = '#ffffff'; g.fillRect(sx - 1, sy - 1, 1, 1);
      for (let i = 0; i < (P2 ? 7 : 4); i++) { const a = -1.57 + (i - 3) * 0.45 + Math.sin(ph + i) * 0.15, r = 10 + ((i * 7 + ph * 3) % 5); dot([skull[0] + Math.cos(a) * r, skull[1] + Math.sin(a) * r], i % 2 ? '#8affb4' : '#24c866'); } }
    if (P2) { // grave-fire licking up off his shoulders, horns and back
      const flame = (bx, byy, h, s) => { for (let i = 0; i < h; i++) { const t = i / h, w = Math.max(1, Math.round((1 - t) * s)); const [x, y] = P2px([bx + Math.sin(ph * 1.6 + i * 0.9) * 1.6 * t, byy - i]);
        g.fillStyle = t < 0.3 ? '#eafff0' : t < 0.65 ? '#8affb4' : '#24c866'; g.fillRect(x - (w >> 1), y, w, 1); } };
      flame(NS[0] - 4, NS[1] - 10, 14, 3); flame(NS[0] + 6, NS[1] - 9, 10, 2); flame(FS[0] - 2, FS[1] - 8, 11, 2);
      for (const p of hornPts.filter((_, i) => i % 9 === 4)) flame(p[0], p[1] - 2, 7, 2);
      for (let i = 0; i < 6; i++) { const r2 = ((i * 37 + ph * 11) % 23) / 23; dot([cx - 30 + i * 14 + Math.sin(ph + i) * 2, by - 150 - r2 * 40 - bob], i % 2 ? '#8affb4' : '#24c866'); }
    } else for (let i = 0; i < 3; i++) { const r2 = ((i * 37 + ph * 11) % 23) / 23; dot([cx - 18 + i * 16, by - 30 - r2 * 20], '#3a6a3a'); } // rot rising off him

    cv._k = k;
    // the ragdoll's skeleton: neck under the skull, hips at the haunches, both arms, both legs (to mid-foot), and the staff
    // end to end (from the iron shoe to the skull) in the near hand
    const ft = (L) => lerp2(L[2], L[3], 0.4);
    return withJ(frame(cv, k, cx, by, P2 ? 168 : 154, HD[0] + 8, HD[1] - 2, 26), k, cx, by, { neck: lerp2(T0(8, -126), HD, 0.25), pelvis: T0(0, -66), head: HD, hr: 12, tw: 19, aw: 6.4, lw: 8,
      shF: NS, elF: NE, haF: NH, shB: FS, elB: FE, haB: FH, hipF: LG.near[0], knF: LG.near[1], ftF: ft(LG.near), hipB: LG.far[0], knB: LG.far[1], ftB: ft(LG.far),
      wpn: !noWand ? [b0[0], b0[1], skull ? skull[0] : b1[0], skull ? skull[1] : b1[1], 2.8] : undefined, loose: true,
      wings: [[farW, false], [nearW, true]].map(([w, near]) => ({ at: w.J, near, segs: [[w.J[0], w.J[1], w.Wr[0], w.Wr[1], 5]].concat(w.F.concat([w.E]).map((t) => [w.Wr[0], w.Wr[1], t[0], t[1], 6])) })), // (his wings hinge at his back)
      bodyX: ((tw) => { const P = [T0(-18, -64), T0(-34, -54 + tw), T0(-46, -36), T0(-46 + tw, -16), T0(-38, -6)]; return P.slice(1).map((q, i) => [P[i][0], P[i][1], q[0], q[1], 3.4 - i * 0.6]); })(Math.sin(ph * 1.57) * 3), // (his tail, with his body)
      headX: [hornFarPts, hornPts].flatMap((H) => [0, 6, 12, 18, 24].map((i) => [H[i][0], H[i][1], H[i + 6][0], H[i + 6][1], Math.max(1.6, 5.4 - (i / 30) * 3.6)])).concat(crownSegs) }); // (the ram horns and his crown go with his head) // (planted on the ground: a loose grip, so the corpse can't stand on it)
  }
  A.register('orcus', (pose, tier) => orcusArt(pose, tier, false));
  A.register('orcus2', (pose, tier) => orcusArt(pose, tier, true));

  // ======================================================================================
  // THE HAND (for the false-victory cinematic): a huge grey clawed hand, open to reach, closed to grab
  // ======================================================================================
  const handCache = {};
  function handSprite(closed) {
    if (handCache[closed]) return handCache[closed];
    const W = 104, H = 150, [c, g] = A.canvas(W, H), P = A.pen(g);
    const SKN = ['#0e130f', '#172019', '#202c21', '#2c3a2b', '#3c4b38', '#536148']; // his own skin ramp, from its dark end, so the hand reads as his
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
    const FB = G.FinalBoss, W = 104, H = 160, TH = 40, SKN = ['#0e130f', '#172019', '#202c21', '#2c3a2b', '#3c4b38', '#536148'];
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
