// ===== WARCAMP — Vharzul, the Cinder Tyrant: a final boss of stage 3-3 =====
// One of the three final bosses (js/finalboss.js draws one per run). A hunched mountain of a demon lord, wingless, built
// like a forge: plates of black volcanic glass over a body of living magma, the seams between them glowing, a low furnace
// of a head sunk between his shoulders under a crown of charred horns, rock chimneys smoking on his back. He carries the
// Anvil of Ruin (a forge hammer with an anvil for a head) and fights with fire: he hurls globs of magma, calls the
// hounds of his forge up out of the cracks, and once a form summons Cerberus. His court is the Forge-host: hellhounds,
// their riders, gorehowlers, horned devils and imps.
// When his army falls the usual victory box appears; "Continue to accolades" is a trap: the box glows from behind, cracks,
// and his molten claw PUNCHES THROUGH it, then rakes down, splitting it into burning strips that fall away into the lava
// rising from below ("INTO THE FORGE."). He climbs back out of the ground as Vharzul Reforged: the glass shell shattered, the
// magma underneath laid bare and roaring, the hammer white-hot. Beating him again is the true victory.
// His entry in G.FINAL_BOSSES: id 'vharzul', units vharzul / vharzul_reforged, save keys vzPhase / vzP1 (js/finalboss.js).
(() => {
  const A = G.Art, K = G.SCALE, FB = G.FinalBoss;
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});
  const EMBER = '#ffb040', MAGMA = '#f0701a', MAGMA_D = '#a8300a', WHITE = '#fff6d8', ASH = '#3a2c28';
  // balance (the js/finalboss.js tests: about 83% of strong late armies beat phase 1 and 50% beat him for good, as Orcus)
  const TUNE = { budget: 0.47, hp2: 0.9, atk2: 0.9 }; // v0.9.17 (BALANCE-LEAD): phase 2 eased after the legendary/mythic health cuts (was 1.1 / 1.05)
  G.ART_SHRINK = G.ART_SHRINK || {};
  G.ART_SHRINK.vharzul = G.ART_SHRINK.vharzul || [0.77, 0.77, 0.77];
  G.ART_SHRINK.vharzul2 = G.ART_SHRINK.vharzul2 || [0.77, 0.77, 0.77];

  // ======================================================================================
  // UNIT DATA (hidden from shops and packs: only ever fought as the final boss)
  // ======================================================================================
  const U = {
    vharzul: { name: 'Vharzul', race: 'Demons', cls: null, rarity: 'mythic', count: 1, hp: 1500, atk: 58, armor: 42,
      range: 30, speed: 21, aspd: 1.6, cost: 10, sprite: 'vharzul', weapon: 'club', big: true, rad: 25, poise: 420, foot: [8, 'paw'], body: 'biped',
      hidden: true, enemyOnly: true, dmgType: 'fire', resist: { fire: 1, poison: 0.5 }, passive: 'vharzul', biomes: ['throne'],
      ability: { id: 'vharzul_forge', mana: 60, name: 'Anvil of Ruin', desc: 'The Cinder Tyrant. Every blow of his forge hammer cracks the ground in a burst of fire. In turn: hurls a glob of magma that bursts and sets everything near it burning, calls the Hounds of the Forge up out of the cracks around him, and summons Cerberus. The heat of him burns whoever stands close.' } },
    vharzul_reforged: { name: 'Vharzul Reforged', race: 'Demons', cls: null, rarity: 'mythic', count: 1, hp: 1350, atk: 70, armor: 46,
      range: 32, speed: 23, aspd: 1.35, cost: 10, sprite: 'vharzul2', weapon: 'club', big: true, rad: 28, poise: 600, foot: [9, 'paw'], body: 'biped',
      hidden: true, enemyOnly: true, dmgType: 'fire', resist: { fire: 1, poison: 0.75, frost: 0.25 }, passive: 'vharzul2', biomes: ['throne'],
      ability: { id: 'vharzul_cataclysm', mana: 48, name: 'Cataclysm', desc: 'His shell shattered, the magma laid bare. In turn: Cinder Nova (a ring of fire bursts out of him, hurling the close away and freezing the weak in terror), a volley of three magma globs, more Hounds of the Forge, and a greater Cerberus. His hammer splashes wider and the heat of him scorches all around.' } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });
  const addFlavor = () => { const F = G.FLAVOR && G.FLAVOR.u; if (!F) return;
    if (!F.vharzul) F.vharzul = 'He forged his own throne. Then he forged the mountain to put it on.';
    if (!F.vharzul_reforged) F.vharzul_reforged = 'Every time you break him, the metal comes back harder.'; };
  const VOICE = { f: 56, rng: 2, cps: 4.5, w: ['sawtooth', 'square'], fm: 0.62, q: 4, rasp: 0.75, growl: 24, verb: 0.45, glide: -2.5, vib: 0.2, vol: 1.4, gap: 0.14, fall: 3 }; // a furnace roar: lower, slower and rougher than Orcus
  const addVoice = () => { if (G.Voice && G.Voice.cast && !G.Voice.cast.vharzul) G.Voice.cast.vharzul = VOICE; };
  if (typeof window !== 'undefined') window.addEventListener('load', () => { addFlavor(); addVoice(); });

  // ======================================================================================
  // ABILITIES AND PASSIVES
  // ======================================================================================
  const stat = (api, t, type, dur, pw, src) => { if (t && t.alive && api.status) api.status(t, type, dur, pw, src); };
  const headY = (u) => u.y - (u.alt || 0) - (u.z || 0) - u.spr.h * 0.6;
  const embers = (api, x, y, z, n, col, sp = 30) => { const Pp = api.B && api.B.parts; if (!Pp) return;
    for (let i = 0; i < n; i++) { const a = api.R() * 6.283; Pp.push({ k: 'p', x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 2, z: z + api.R() * 6, vx: Math.cos(a) * sp * api.R(), vy: Math.sin(a) * sp * 0.4 * api.R(), vz: 14 + api.R() * 36, life: 0.5 + api.R() * 0.7, c: api.R() < 0.3 ? WHITE : api.R() < 0.5 ? EMBER : col, s: 2, g: 0, fade: 1 }); } };

  // Magma Hurl: a glob of magma lobbed high; it bursts where it lands and sets everyone near it burning
  function magmaHurl(api, u, t, mul, n) {
    if (!t) return;
    for (let i = 0; i < n; i++) {
      const main = i === (n - 1) / 2, a = Math.atan2(t.y - u.y, t.x - u.x) + (i - (n - 1) / 2) * 0.55, d = main ? 0 : 36;
      api.shoot(u, t, { kind: 'fireball', color: main ? MAGMA : EMBER, size: main ? 7 : 5, dmg: u.atk * u.ap * (main ? mul : mul * 0.55), aoe: main ? 36 : 24,
        speed: 165, arc: 46, type: 'fire', ignite: 1, aim: { x: t.x + Math.cos(a) * d, y: t.y + Math.sin(a) * d * 0.6 },
        onHit: (a2, v) => { stat(a2, v, 'burn', 4, u.atk * 0.12, u); } });
    }
    api.text(u.x, headY(u) - 18, n > 1 ? 'MAGMA HURL ×3' : 'MAGMA HURL', EMBER, 1.1);
    embers(api, u.x + u.face * 30, u.y, u.spr.h * 0.7, 12, MAGMA, 44);
  }
  // Hounds of the Forge: hellhounds claw their way up out of glowing cracks around him (fewer if his court still stands)
  function forgeHounds(api, u, n, tier) {
    if (!G.UNITS.hellhound) return;
    const mine = api.allies ? api.allies(u).length : 0, k = n + (mine <= 2 ? 2 : 0);
    for (let i = 0; i < k; i++) { const a = (i / Math.max(1, k)) * 6.283 + api.R(), x = u.x + Math.cos(a) * (u.rad + 22), y = u.y + Math.sin(a) * 20;
      const m = api.summon(u, 'hellhound', tier, x, y, {}); if (m) { api.FX.ring(x, y, 12, MAGMA); api.FX.dust(x, y, 5); embers(api, x, y, 2, 6, MAGMA, 24); if (api.T && api.T.crater) api.T.crater(x, y, 5); } }
    api.text(u.x, headY(u) - 20, 'HOUNDS OF THE FORGE!', EMBER, 1.25); api.S.play('roar');
    api.FX.ring(u.x, u.y, 80, MAGMA_D);
  }
  // Cerberus: once per form, while none of his is still standing (it bursts up out of a fiery pit beside him)
  function callCerberus(api, u, tier) {
    if (!G.UNITS.cerberus || (u._cerb && u._cerb.alive) || u._cerbUsed) return false;
    const x = u.x + u.face * (u.rad + 36), y = u.y + (u.y < (api.T && api.T.H ? api.T.H / 2 : 140) ? 18 : -18);
    const d = api.summon(u, 'cerberus', tier, x, y, {}); if (!d) return false;
    d.maxhp *= 1.3; d.hp = d.maxhp; // (as strong as Orcus's pit fiend)
    u._cerb = d; u._cerbUsed = true;
    api.FX.ring(x, y, 46, MAGMA); api.FX.ring(x, y, 30, EMBER); api.FX.dust(x, y, 30); if (api.T && api.T.crater) api.T.crater(x, y, 14);
    embers(api, x, y, 4, 30, MAGMA, 60); api.text(x, y - 70, 'CERBERUS, TO ME!', EMBER, 1.5); api.S.play('roar'); api.B.shake = Math.max(api.B.shake || 0, 9);
    return true;
  }
  // Cinder Nova (Reforged): a ring of fire bursts out of him; it hurls the close away and the weak freeze in terror
  function cinderNova(api, u) {
    const r = 76;
    api.FX.ring(u.x, u.y, r, MAGMA); api.FX.ring(u.x, u.y, r * 0.7, EMBER); embers(api, u.x, u.y, 6, 30, MAGMA, 100);
    for (const v of api.enemies(u)) { if (!v.alive || Math.hypot(v.x - u.x, v.y - u.y) > r + v.rad) continue;
      api.damage(u, v, u.atk * u.ap * 1.1, { type: 'fire', knock: 60 }); stat(api, v, 'burn', 4, u.atk * 0.1, u);
      const rv = v.def && G.RAR[v.def.rarity] ? G.RAR[v.def.rarity].idx : 0;
      if (v.alive && api.fear && rv <= 2) api.fear(u, v, 1.2); }
    api.text(u.x, headY(u) - 22, 'CINDER NOVA', EMBER, 1.3); api.S.play('boom'); api.B.shake = Math.max(api.B.shake || 0, 8);
  }
  // Vharzul: hurl → hounds → Cerberus (a hurl instead once it has been called)
  AB.vharzul_forge = (api, u, t, tier) => {
    const step = (u._vc = ((u._vc || 0) + 1) % 3);
    u.swing = 0.6;
    if (step === 1) magmaHurl(api, u, t || api.nearest(u, api.enemies(u)), 2.2, 1);
    else if (step === 2) forgeHounds(api, u, 2, 2);
    else if (!callCerberus(api, u, 2)) magmaHurl(api, u, t || api.nearest(u, api.enemies(u)), 2.2, 1);
  };
  // Reforged: nova → three globs → hounds (more) → a greater Cerberus (a nova instead once called)
  AB.vharzul_cataclysm = (api, u, t, tier) => {
    const step = (u._vc = ((u._vc || 0) + 1) % 4);
    u.swing = 0.6;
    if (step === 1) cinderNova(api, u);
    else if (step === 2) magmaHurl(api, u, t || api.nearest(u, api.enemies(u)), 2.4, 3);
    else if (step === 3) forgeHounds(api, u, 3, 3);
    else if (!callCerberus(api, u, 3)) cinderNova(api, u);
  };
  // the hammer lands: the ground cracks in a burst of fire round whoever it hit
  const quake = (api, u, t, r, mul) => { if (!t) return; const x = t.x, y = t.y;
    for (const v of api.enemies(u)) if (v !== t && v.alive && !api.flying(v) && Math.hypot(v.x - x, v.y - y) < r + v.rad) { api.damage(u, v, u.atk * u.ap * mul, { type: 'fire', knock: 36 }); stat(api, v, 'burn', 2.5, u.atk * 0.06, u); }
    api.FX.dust(x, y, 8); if (api.R() < 0.5) api.FX.ring(x, y, r, MAGMA_D); if (api.T && api.T.crater && api.R() < 0.3) api.T.crater(x, y, 4); };
  const heat = (api, u, dt, r, pw, roaring) => {
    u._heatT = (u._heatT || 0) - dt;
    if (api.R() < dt * (roaring ? 18 : 8)) { const a = api.R() * 6.283; embers(api, u.x + Math.cos(a) * u.rad * 0.8, u.y + Math.sin(a) * 4, api.R() * u.spr.h * (roaring ? 0.9 : 0.4), 1, roaring ? MAGMA : ASH, 12); }
    if (u._heatT > 0) return; u._heatT = 1;
    for (const v of api.enemies(u)) if (v.alive && Math.hypot(v.x - u.x, v.y - u.y) < r + v.rad) { api.damage(u, v, u.atk * pw, { type: 'fire', dot: true }); stat(api, v, 'burn', 2, u.atk * 0.05, u); }
  };
  PS.vharzul = {
    onStart(api, u) { u.stunImm = true; u._vc = 0; },
    onTick(api, u, dt) { heat(api, u, dt, 40, 0.08, false); },
    onHit(api, u, t) { quake(api, u, t, 20, 0.4); },
    onDeath(api, u) { // he doesn't die: he sinks to one knee, the fire in his seams going out, until...
      const B = api.B; B.finalFall = { x: u.x, y: u.y, face: u.face, t: 0, spr: u.spr, tick: 0 }; // (the husk: js/finalboss.js)
      api.FX.ring(u.x, u.y, 60, MAGMA); embers(api, u.x, u.y, u.spr.h * 0.5, 30, MAGMA, 70); api.FX.dust(u.x, u.y, 30);
      api.text(u.x, headY(u) - 24, 'VHARZUL FALLS...', '#ffe0b0', 1.4); api.S.play('roar'); B.shake = Math.max(B.shake || 0, 10);
      return 'vanish';
    },
  };
  PS.vharzul2 = {
    onStart(api, u) { u.stunImm = true; u._vc = 0; },
    onTick(api, u, dt) { heat(api, u, dt, 52, 0.12, true); },
    onHit(api, u, t) { quake(api, u, t, 30, 0.55); },
    onDeath(api, u) { // the true death: he bursts apart in a fountain of magma and black glass
      api.FX.ring(u.x, u.y, 90, MAGMA); api.FX.ring(u.x, u.y, 60, EMBER); embers(api, u.x, u.y, u.spr.h * 0.5, 50, MAGMA, 110); api.FX.explosion(u.x, u.y, 40);
      api.text(u.x, headY(u) - 26, 'VHARZUL IS UNMADE', '#ffffff', 1.6); api.S.play('boom'); api.B.shake = Math.max(api.B.shake || 0, 14);
      return false;
    },
  };

  // ======================================================================================
  // ART: Vharzul (and Reforged). The volume renderer of js/finalboss.js: capsules and ellipsoids lit from the top left,
  // a warm bounce from the magma below. His skin is plates of volcanic glass (flat facets, each tilted its own way) with
  // glowing seams between them; in his second form half the plates are gone and the magma beneath shows, flowing.
  // ======================================================================================
  const hex = A.hex, hash = FB.hashN, vnoise = FB.vnoise;
  const frame = (c, k, ax, ay, h, fx, fy, fr) => ({ c, ax: ax * k, ay: ay * k, h: h * k, face: { x: fx * k, y: fy * k, r: fr * k } });
  // where the body bends, for the ragdoll (js/ragdoll.js): drawing units -> canvas pixels relative to the feet anchor.
  // [x, y] a point; [x0, y0, x1, y1, w] what a hand holds, end to end; numbers are lengths; { at, dir, w } a held thing traced from the hand
  const withJ = (fr, k, ax, ay, J) => { const o = {}; for (const key in J) { const v = J[key];
    const seg = (q) => [(q[0] - ax) * k, (q[1] - ay) * k, (q[2] - ax) * k, (q[3] - ay) * k, (q[4] || 1) * k]; // ([[x0, y0, x1, y1, w], ...]: extra bones, headX / bodyX)
    o[key] = Array.isArray(v) ? (v[0] && v[0].segs ? v.map((w) => ({ at: [(w.at[0] - ax) * k, (w.at[1] - ay) * k], near: w.near, segs: w.segs.map(seg) })) : Array.isArray(v[0]) ? v.map(seg) : v.length >= 4 ? seg(v) : [(v[0] - ax) * k, (v[1] - ay) * k])
      : typeof v === 'number' ? v * k : v && v.at ? { at: [(v.at[0] - ax) * k, (v.at[1] - ay) * k], dir: v.dir, w: v.w * k } : v; }
    fr.joints = o; return fr; };
  const OB = ['#060405', '#0c0809', '#140e0e', '#1c1414', '#261b19', '#33241f', '#45302a', '#5c4136'].map(hex);
  const OB2 = ['#050303', '#0a0606', '#110b0a', '#18100e', '#211613', '#2c1d18', '#3a2620', '#4e3428'].map(hex);
  const HN = ['#0a0706', '#16100d', '#231914', '#33251c', '#463326', '#5e4632', '#7a5c40'].map(hex);
  const HF = ['#040303', '#0b0909', '#161212', '#241e1e'].map(hex);
  const HIDE = ['#0c0808', '#160e0c', '#201410', '#2c1c16', '#3a261c', '#4a3022'].map(hex);
  const MAG = ['#3a0a02', '#7a1a04', '#c23a08', '#f0701a', '#ffb040', '#ffe28a', '#fff6d8'].map(hex);
  const mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  const WARM = [110, 30, 8];

  function vharzulArt(pose, tier, P2) {
    const SZ = (P2 ? 0.7 : 0.62) * G.artScale(P2 ? 'vharzul2' : 'vharzul', tier), k = K * SZ, W = 300, H = 258, PW = Math.ceil(W * k), PH = Math.ceil(H * k);
    const ph = pose.walk || 0, atk = pose.atk || 0, sw = Math.sin(ph * Math.PI / 2), cwk = Math.cos(ph * Math.PI / 2), unarmed = !!pose.unarmed;
    const cx = 146, by = 252, bob = Math.abs(cwk) * 2;
    const lean = atk === 1 ? -7 : atk === 2 ? 10 : 3;
    const T0 = (x, y) => [cx + x + lean * (-y / 100), by + y - bob];
    const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const V = FB.vol(PW, PH, k), cap = V.cap, ell = V.ell;
    // materials: 1 glass plate, 2 horn, 3 claw, 4 bare magma, 6 charred hide (the joints)

    // ---------------- skeleton ----------------
    const legPose = (s) => { const fx = 4 + s * 17, lift = s < -0.35 ? (-s - 0.35) * 4 : 0; return [[s * 3, -58], [13 + s * 10, -32], [fx, -8 - lift], [fx + 13, -2 - lift * 0.4]]; }; // hip, knee, ankle, toes
    const sn0 = Math.max(-1, Math.min(1, 0.4 + sw * 0.6)), sf0 = Math.max(-1, Math.min(1, -0.4 - sw * 0.6));
    const LG = { near: legPose(atk ? 0.55 : sn0).map(([x, y]) => T0(x, y)), far: legPose(atk ? -0.45 : sf0).map(([x, y], i) => { const p = T0(x, y); p[0] -= [7, 6, 5, 5][i]; return p; }) };
    const NS = T0(20, -122), FS = T0(-8, -126);
    const [NE, NH] = atk === 1 ? [T0(16, -150), T0(2, -170)] : atk === 2 ? [T0(46, -108), T0(68, -88)] : [T0(34 + sw * 1.5, -94), T0(48 + sw * 2, -68)];
    const [FE, FH] = atk === 1 ? [T0(-6, -146), T0(-4, -163)] : atk === 2 ? [T0(28, -104), T0(52, -92)] : [T0(-16 - sw * 2, -96), T0(-10 - sw * 3, -66)];
    const HD = [cx + 42 + lean * 1.2, by - 120 - bob], Hp = (x, y) => [HD[0] + x, HD[1] + y];

    // ---------------- volumes, far to near ----------------
    const leg = (P, z, dk) => { const [h0, k0, an, to] = P, ta = Math.atan2(k0[1] - h0[1], k0[0] - h0[0]), sa = Math.atan2(an[1] - k0[1], an[0] - k0[0]);
      cap(h0, k0, 15, 11, z, 1, dk); ell(lerp2(h0, k0, 0.42), 14, 10.5, ta, z + 2, 1, dk, 10);              // a pillar of a thigh
      ell(k0, 8.6, 7.6, 0, z + 3, 6, dk);                                                                    // the knee (charred hide)
      cap(k0, an, 10, 7, z + 1, 1, dk); ell([lerp2(k0, an, 0.35)[0] - 3, lerp2(k0, an, 0.35)[1]], 7.4, 10.4, sa - 1.57, z, 1, dk + 0.04, 7);
      ell(an, 6.6, 5.4, 0, z + 1.5, 6, dk);
      ell(lerp2(an, to, 0.5), 11, 4.6, Math.atan2(to[1] - an[1], to[0] - an[0]), z + 2, 1, dk + 0.02, 5);   // a broad slab of a foot
      for (let i = 0; i < 3; i++) cap([to[0] - 1, to[1] - 3 + i * 1.7], [to[0] + 6 - i * 0.6, to[1] + 0.7 + i * 0.5], 2.1, 0.4, z + 3 + i, 3, dk);
      cap([k0[0] + 3, k0[1] - 2], [k0[0] + 10, k0[1] - 7], 2.8, 0.5, z + 5, 2, dk);                           // a spike off the knee
    };
    leg(LG.far, -12, 0.34);
    // far arm (behind the body), hanging heavy, the fist near the ground
    cap(FS, FE, 10, 9, -22, 1, 0.38); ell(FE, 8.4, 7.6, 0, -20, 6, 0.4); cap(FE, FH, 11, 8, -20, 1, 0.38); ell(lerp2(FE, FH, 0.4), 11, 8.6, Math.atan2(FH[1] - FE[1], FH[0] - FE[0]), -19, 1, 0.38, 8);
    ell(FH, 8.6, 7.6, 0, -17, 1, 0.4); for (let i = 0; i < 3; i++) cap([FH[0] - 4 + i * 3.4, FH[1] + 4], [FH[0] - 3 + i * 3.4, FH[1] + 10], 1.6, 0.35, -16, 3, 0.3);
    // shards of black volcanic glass jutting back from his shoulders and spine, the cracks at their roots glowing (in his
    // last form fire pours up out of those cracks)
    const VENTS = [[T0(-14, -132), T0(-36, -158), 6.4], [T0(-2, -138), T0(-14, -170), 6], [T0(-28, -120), T0(-52, -136), 5.6], [T0(-34, -104), T0(-56, -112), 4.6]].concat(P2 ? [[T0(8, -138), T0(0, -164), 5]] : []);
    for (const [a, b, r0] of VENTS) { cap(a, b, r0, 0.7, -8, 1, 0.1); cap(lerp2(a, b, 0.15), lerp2(a, b, 0.7), r0 * 0.45, 0.5, -6, 1, 0.02); }
    // the body: hips, the deep belly, a great chest pushed forward, the hump of his back and the shoulders
    ell(T0(-12, -112), 23, 21, 0.2, -4, 1, 0.12);                                           // the hump
    ell(T0(0, -62), 19, 13, 0.1, -2, 1, 0.08);                                              // hips
    ell(T0(8, -82), 21, 18, 0, 0, 1, 0.02, 18);                                             // belly
    const chestP = ell(T0(14, -106), 29, 22, -0.32, 2, 1, 0, 22);                         // chest
    ell(T0(26, -112), 12, 9, -0.4, 10, 1, 0, 8);                                            // near pec
    if (P2) ell(T0(16, -102), 9.5, 8.5, 0, 22, 4, 0, 4.6);                                  // the heart of the forge, bare
    // a belt of black iron and a hanging plate of it over the hips (hammered, rivets glowing)
    cap(T0(-14, -66), T0(22, -72), 4.6, 4.6, 14, 1, 0.1);
    leg(LG.near, 10, 0);
    // neck and head: low between the shoulders; a heavy brow, a jutting underbite with tusks, a crown of charred horns
    cap(T0(24, -116), HD, 12, 10, 4, 1);
    ell(HD, 14, 12.5, 0, 6, 1);
    ell(Hp(6, -6), 11, 4.2, 0.12, 11, 1, 0, 5);                                             // brow ridge
    ell(Hp(14, -0.5), 5.2, 4, 0, 11, 1);                                                    // the blunt snout
    cap(Hp(-3, 7), Hp(17, 10), 8.4, 6, 8, 1, 0.04);                                         // the great lower jaw, jutting
    cap(Hp(13, 8), Hp(16, -2), 2.8, 0.5, 14, 2);  cap(Hp(6, 9), Hp(7.5, 1.5), 2.1, 0.4, 13, 2); // tusks
    const hornSegs = []; // (the horns, for the ragdoll: they go with the head)
    const horn = (ox, oy, a0, L, curl, w0, z, dk) => { const pts = [Hp(ox, oy)]; let a = a0; const n = 9;
      for (let i = 0; i < n; i++) { const p = pts[pts.length - 1]; pts.push([p[0] + Math.cos(a) * L / n, p[1] + Math.sin(a) * L / n]); a += curl; }
      for (let i = 0; i < n; i++) cap(pts[i], pts[i + 1], w0 * (1 - i / n * 0.8), w0 * (1 - (i + 1) / n * 0.8), z, 2, dk);
      for (let i = 0; i < n; i += 3) { const j = Math.min(n, i + 3); hornSegs.push([pts[i][0], pts[i][1], pts[j][0], pts[j][1], Math.max(1.2, w0 * (1 - i / n * 0.8) * 0.9)]); }
      return pts[n]; };
    const tips = [];
    tips.push(horn(-7, -7, -2.55, P2 ? 42 : 36, 0.2, 6, -1, 0.3));                          // the far great horn: up, back, and curling over
    tips.push(horn(-3, -9, -2.3, P2 ? 46 : 40, 0.21, 6.8, 13, 0));                          // the near one
    tips.push(horn(5, -11, -1.75, P2 ? 16 : 12, 0.06, 2.8, 12, 0));                         // two short brow horns
    tips.push(horn(10, -9, -1.4, P2 ? 12 : 9, 0.04, 2.3, 12, 0));
    // near arm in front: a boulder of a shoulder plate with spikes, a thick upper arm, a forearm like a tree trunk
    cap(NS, NE, 10.5, 9.4, 24, 1); ell(lerp2(NS, NE, 0.45), 10, 8.4, Math.atan2(NE[1] - NS[1], NE[0] - NS[0]), 26, 1, 0, 8);
    ell(NE, 8.4, 7.6, 0, 27, 6);
    cap(NE, NH, 11.6, 8.4, 25, 1); ell(lerp2(NE, NH, 0.38), 12, 9.4, Math.atan2(NH[1] - NE[1], NH[0] - NE[0]), 27, 1, 0, 8);
    ell(NS, 15.5, 12.5, -0.3, 30, 1, 0, 11);                                                // the pauldron of glass
    for (let i = 0; i < 3; i++) cap(T0(10 + i * 7, -130 + i), T0(7 + i * 7 - i, -146 - (i === 1 ? 5 : 0)), 2.8, 0.5, 33, 2, 0);
    ell(NH, 8.8, 8, 0, 31, 1);                                                              // the fist
    for (let i = 0; i < 3; i++) cap([NH[0] - 4 + i * 3.6, NH[1] - 4], [NH[0] - 3 + i * 3.6, NH[1] + 4], 1.9, 0.4, 33, 3, 0); // knuckle claws over the haft

    // ---------------- shade ----------------
    const [cv, g] = A.canvas(PW, PH); g.imageSmoothingEnabled = false;
    const img = g.createImageData(PW, PH);
    const CELL = 6.2 * k * 1.9, core = T0(16, -100), coreP = [core[0] * k, core[1] * k], RO = P2 ? OB2 : OB;
    const { Uc, Vc, PART, DARK, NY, NZ } = V;
    V.shade(img, (i, x, y, b, m) => {
      b += 0.1 * Math.pow(1 - NZ[i], 2) * Math.max(0, NY[i]);                               // the bounce off the magma below
      const warm = Math.max(0, NY[i]) * 0.35 * (1 - DARK[i]);
      if (m === 1) {
        const part = PART[i], cu = Uc[i] / CELL, cvv = Vc[i] / CELL + part * 13.7, gu = Math.floor(cu), gv = Math.floor(cvv);
        let f1 = 9, f2 = 9, id1 = 0, id2 = 0;
        for (let j = -1; j <= 1; j++) for (let q = -1; q <= 1; q++) { const gx = gu + j, gy = gv + q, fx = gx + hash(gx, gy, 1), fy = gy + hash(gx, gy, 2), d = Math.hypot(cu - fx, cvv - fy);
          if (d < f1) { f2 = f1; id2 = id1; f1 = d; id1 = gx * 7919 + gy; } else if (d < f2) { f2 = d; id2 = gx * 7919 + gy; } }
        const edge = f2 - f1, dc = Math.hypot(x - coreP[0], y - coreP[1]), hot = Math.max(0, 1 - dc / ((P2 ? 46 : 32) * k));
        if (P2 && DARK[i] < 0.3 && hash(id1, part, 8) < 0.16 + hot * 0.5) { // a plate burst away: the magma beneath, flowing (a dark crust at its rim)
          const fl = vnoise(Uc[i] / k * 0.3 + part, Vc[i] / k * 0.3 - ph * 0.6, 21);
          if (edge < 0.16) return edge < 0.08 ? MAG[1] : MAG[2];
          return MAG[Math.max(2, Math.min(hot > 0.6 ? 6 : 5, Math.floor(2.2 + fl * 2.4 + hot * 1.6 + b * 0.6)))];
        }
        const seamOn = hash(Math.min(id1, id2), Math.max(id1, id2), 5) < (P2 ? 0.85 : 0.42) + hot * 0.4 && DARK[i] < 0.34, sw2 = P2 ? 0.11 : 0.06;
        if (edge < sw2 && seamOn) return edge < sw2 * 0.45 ? MAG[(P2 ? 5 : 3) + (hot > 0.5 ? 1 : 0)] : MAG[P2 ? 3 : 1 + (hot > 0.4 ? 1 : 0)];
        if (edge < sw2 * 0.55) b -= 0.18;                                                     // a dark crack where the seam is cold
        b += (hash(id1, part, 3) - 0.5) * 0.3;                                                // every plate a facet of its own
        const ri = Math.max(0, Math.min(7, Math.floor(b * 8)));
        let col = b > 0.97 ? hex('#8a6a58') : RO[ri];
        if (part === chestP && P2 && hot > 0.75) col = MAG[2];
        return warm > 0.02 ? mix(col, WARM, warm * 0.5) : col;
      }
      if (m === 6) { // charred hide at the joints: ash-black with embers caught in it
        const ri = Math.max(0, Math.min(5, Math.floor(b * 6)));
        if (hash(x, y, P2 ? 12 : 11) < (P2 ? 0.07 : 0.035) && DARK[i] < 0.3) return MAG[P2 ? 4 : 3];
        return mix(HIDE[ri], WARM, warm * 0.4);
      }
      if (m === 2) { const ring = (Uc[i] / k) % 3.6 < 1; return HN[Math.max(0, Math.min(6, Math.floor(b * 7) - (ring ? 1 : 0)))]; }
      if (m === 4) { const fl = vnoise(Uc[i] / k * 0.5, Vc[i] / k * 0.5 + ph, 23); return MAG[Math.max(3, Math.min(6, Math.floor(3 + fl * 3.2 + b * 0.6)))]; }
      return HF[Math.max(0, Math.min(3, Math.floor(b * 4)))];
    }, { outline: [8, 4, 3] });
    g.putImageData(img, 0, 0);
    const P2px = (p) => [Math.round(p[0] * k), Math.round(p[1] * k)];
    const line = (x1, y1, x2, y2, w, c2) => { g.strokeStyle = c2; g.lineWidth = Math.max(1, w * k); g.lineCap = 'round'; g.beginPath(); g.moveTo(x1 * k, y1 * k); g.lineTo(x2 * k, y2 * k); g.stroke(); };
    const poly = (pts, c2) => { g.fillStyle = c2; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k))); g.closePath(); g.fill(); };

    // ---------------- the Anvil of Ruin: a forge hammer with an anvil for a head ----------------
    // at rest its head stands on the ground before him, the haft up in his fist; the windup lifts it high behind him, and
    // the blow brings it down in front
    const hx = NH[0], hy = NH[1];
    let head = null, wpnJ;
    if (!unarmed) {
      let hh, d;
      if (atk === 1) { const a = -2.05; d = [Math.cos(a), Math.sin(a)]; hh = [hx + d[0] * 54, hy + d[1] * 54]; }
      else if (atk === 2) { const a = 0.88; d = [Math.cos(a), Math.sin(a)]; hh = [hx + d[0] * 58, hy + d[1] * 58]; }
      else { hh = T0(70 + sw * 2, -11); const dx = hh[0] - hx, dy = hh[1] - hy, dl = Math.hypot(dx, dy) || 1; d = [dx / dl, dy / dl]; }
      const pm = [hx - d[0] * 17, hy - d[1] * 17], n = [-d[1], d[0]];
      wpnJ = [pm[0] - d[0] * 3, pm[1] - d[1] * 3, hh[0], hh[1], 2.8]; // (for the ragdoll: pommel to head)
      line(pm[0], pm[1], hh[0], hh[1], 5, '#140c0a');                                            // the haft: black iron
      line(pm[0] + n[0] * 0.5, pm[1] + n[1] * 0.5, hh[0] + n[0] * 0.5, hh[1] + n[1] * 0.5, 3.4, '#3a2e2a');
      line(pm[0] - n[0] * 1, pm[1] - n[1] * 1, hh[0] - n[0] * 1, hh[1] - n[1] * 1, 1, '#6a5648');
      for (const s2 of [0.32, 0.5, 0.68]) { const p = lerp2(pm, hh, s2); line(p[0] - n[0] * 2.2, p[1] - n[1] * 2.2, p[0] + n[0] * 2.2, p[1] + n[1] * 2.2, 1.1, P2 ? '#ffb040' : '#c23a08'); } // runes burning in it
      line(pm[0] - d[0] * 3, pm[1] - d[1] * 3, pm[0] + d[0] * 2, pm[1] + d[1] * 2, 4.4, '#241a16');   // the pommel
      // the head: a black anvil set across the haft, its striking face glowing
      const q = (a, b2) => [hh[0] + n[0] * a + d[0] * b2, hh[1] + n[1] * a + d[1] * b2];
      // which way the face points: down to the ground at rest, forward in the blow
      const sgn = atk === 2 ? 1 : atk === 1 ? -1 : (n[1] > 0 ? 1 : -1);
      const F = (a, b2) => q(a * sgn, b2);
      poly([F(17, -7), F(17, 8), F(-8, 7), F(-15, 3), F(-26, 1.5), F(-15, -3), F(-8, -6)], '#140c0a');   // outline
      poly([F(16, -6), F(16, 7), F(-7.5, 6), F(-14, 2.5), F(-24, 1.2), F(-14, -2.5), F(-7.5, -5)], '#2a201c'); // iron
      poly([F(16, -6), F(16, -2), F(-7.5, -1.5), F(-14, -0.5), F(-24, 0.6), F(-14, -2.5), F(-7.5, -5)], '#4a3c34'); // its lit top
      line(F(16, -6)[0], F(16, -6)[1], F(16, 7)[0], F(16, 7)[1], 2.6, P2 ? '#ffe28a' : '#f0701a');          // the striking face, red-hot
      line(F(14.6, -5)[0], F(14.6, -5)[1], F(14.6, 6)[0], F(14.6, 6)[1], 1, P2 ? '#fff6d8' : '#ffb040');
      for (const [a, b2] of [[2, -2], [7, 2], [-4, 1]]) { const p = F(a, b2); line(p[0], p[1], p[0] + 0.5, p[1] + 0.5, 0.9, P2 ? '#ffb040' : '#c23a08'); } // runes on the cheek
      head = F(17, 0.5);
    }

    // ---------------- finish, then the glow that sits on top ----------------
    A.finish(cv, { seed: 517 + ph * 3 + atk * 11 + (P2 ? 77 : 0) + (unarmed ? 5 : 0), noise: 0.02, grad: 0 });
    const dot = (p, c2, w = 1, h = 1) => { const [x, y] = P2px(p); g.fillStyle = c2; g.fillRect(x, y, w, h); };
    // eyes: white-hot slits under the brow
    { const [ex, ey] = P2px(Hp(9, -2.4)); g.fillStyle = '#020101'; g.fillRect(ex - 3, ey - 1, 8, 1);
      g.fillStyle = 'rgba(255,120,30,0.45)'; g.fillRect(ex - 3, ey - 1, 8, 3);
      g.fillStyle = P2 ? '#ffffff' : '#ffe28a'; g.fillRect(ex - 1, ey, 5, 1); g.fillStyle = P2 ? '#ffb040' : '#f0701a'; g.fillRect(ex - 2, ey, 1, 1); g.fillRect(ex + 4, ey, 1, 1);
      if (P2) { g.fillStyle = 'rgba(255,176,64,0.7)'; g.fillRect(ex, ey + 1, 4, 1); g.fillRect(ex + 5, ey - 1, 3, 1); } }
    { const [mx0, my0] = P2px(Hp(2, 4.4)), [mx1, my1] = P2px(Hp(18, 6.2)), n = Math.max(3, mx1 - mx0); // the mouth: the furnace door, ajar
      for (let i = 0; i <= n; i++) { const t = i / n, x = Math.round(mx0 + (mx1 - mx0) * t), y = Math.round(my0 + (my1 - my0) * t);
        g.fillStyle = '#1a0402'; g.fillRect(x, y - 1, 1, 1);
        g.fillStyle = P2 ? (i % 3 === 1 ? '#fff6d8' : '#ffb040') : (i % 3 === 1 ? '#ffe28a' : '#f0701a'); g.fillRect(x, y, 1, 2);
        if (i % 4 === 2) { g.fillStyle = '#d8c8a8'; g.fillRect(x, y - 1, 1, 1); } } }        // (teeth in the glow)
    const flame = (bx, byy, h, s, hotter) => { for (let i = 0; i < h; i++) { const t = i / h, w = Math.max(1, Math.round((1 - t) * s)); const [x, y] = P2px([bx + Math.sin(ph * 1.6 + i * 0.9 + bx) * 1.6 * t, byy - i]);
      g.fillStyle = t < 0.25 ? (hotter ? '#fff6d8' : '#ffe28a') : t < 0.55 ? '#ffb040' : t < 0.8 ? '#f0701a' : '#a8300a'; g.fillRect(x - (w >> 1), y, w, 1); } };
    // the horns' tips smoulder (and burn in his last form)
    for (const p of tips) { if (P2) flame(p[0], p[1], 7, 2, true); else { dot(p, '#c23a08'); dot([p[0], p[1] - 1.2], '#ffb040'); } }
    // the chimneys: smoke and sparks (a roar of fire in his last form)
    for (const [a, b] of VENTS) { const r0 = lerp2(a, b, 0.08);
      if (P2) { flame(r0[0], r0[1], 16, 4, true); flame(r0[0] - 3, r0[1] + 1, 10, 2, false); }
      else { dot([r0[0] - 1, r0[1]], '#f0701a', 2, 1); for (let i = 0; i < 3; i++) { const r2 = ((i * 29 + ph * 9) % 17) / 17; const [x, y] = P2px([r0[0] + Math.sin(ph + i * 2) * 3 * r2 - r2 * 4, r0[1] - 3 - r2 * 20]);
          g.fillStyle = i === 0 ? 'rgba(255,176,64,0.9)' : `rgba(70,58,54,${0.7 - r2 * 0.5})`; const s2 = i === 0 ? 1 : Math.max(2, Math.round((2 + r2 * 3) * k * 0.8)); g.fillRect(x, y, s2, s2); } }
    }
    if (head && P2) { for (let i = 0; i < 4; i++) dot([head[0] + Math.sin(ph + i) * 2, head[1] + 3 + ((i * 5 + ph * 4) % 7)], i % 2 ? '#ffb040' : '#fff6d8'); } // the white-hot face drips
    if (P2) { // molten drips off his chest and fists, and sparks rising off him
      for (const p of [T0(10, -92), T0(22, -96), T0(4, -84)]) for (let i = 0; i < 3; i++) dot([p[0] + (i - 1) * 0.6, p[1] + i * 1.4 + (ph % 2)], i ? '#f0701a' : '#ffe28a');
      for (let i = 0; i < 7; i++) { const r2 = ((i * 37 + ph * 11) % 23) / 23; dot([cx - 34 + i * 13 + Math.sin(ph + i) * 2, by - 140 - r2 * 46 - bob], i % 2 ? '#ffb040' : '#f0701a'); }
    } else for (let i = 0; i < 3; i++) { const r2 = ((i * 37 + ph * 11) % 23) / 23; dot([cx - 20 + i * 18, by - 30 - r2 * 22], '#7a2a10'); } // heat shimmer sparks

    cv._k = k;
    // the ragdoll's skeleton: neck low between the shoulders, hips, both arms, both legs (to mid-foot), and the hammer from
    // pommel to anvil in the near fist (a loose grip: at rest its head stands on the ground, and a corpse can't lean on it)
    const ft = (L) => lerp2(L[2], L[3], 0.4);
    return withJ(frame(cv, k, cx, by, P2 ? 162 : 148, HD[0] + 8, HD[1] - 2, 26), k, cx, by, { neck: lerp2(T0(24, -116), HD, 0.25), pelvis: T0(0, -60), head: HD, hr: 13, tw: 26, aw: 9, lw: 10,
      shF: NS, elF: NE, haF: NH, shB: FS, elB: FE, haB: FH, hipF: LG.near[0], knF: LG.near[1], ftF: ft(LG.near), hipB: LG.far[0], knB: LG.far[1], ftB: ft(LG.far),
      wpn: wpnJ, loose: true, headX: hornSegs, bodyX: VENTS.map(([a, b, r0]) => [a[0], a[1], b[0], b[1], r0]).concat([[T0(-12, -100)[0], T0(-12, -100)[1], T0(-12, -124)[0], T0(-12, -124)[1], 20]]) }); // (the glass shards and the hump, with the body)
  }
  A.register('vharzul', (pose, tier) => vharzulArt(pose, tier, false));
  A.register('vharzul2', (pose, tier) => vharzulArt(pose, tier, true));

  // ======================================================================================
  // THE CLAW (for the false-victory cinematic): obsidian talons over a palm of magma, seen from the front as it bursts
  // out through the box. open: fingers spread toward you; rake: fingers hooked down, talons first
  // ======================================================================================
  const handCache = {};
  function handSprite(closed) {
    const key = closed ? 'rake' : 'open'; if (handCache[key]) return handCache[key];
    const W = 124, H = 136, [c, g] = A.canvas(W, H), P = A.pen(g);
    const OBS = ['#0a0606', '#140c0a', '#1e1410', '#2a1c16', '#3a2820', '#4c362a', '#62463a'], MG = ['#5a1404', '#a8300a', '#e8641a', '#ffa83a', '#ffe08a', '#fff8e0'];
    // the wrist, going back into the dark of the hole
    P.p([[42, H], [44, 118], [84, 118], [86, H]], OBS[1]); P.p([[48, H], [50, 120], [62, 120], [60, H]], OBS[2]);
    // the palm: a broad slab, its plates fitted like a gauntlet's, lit from the top left
    const palm = [[28, 70], [50, 63], [74, 62], [96, 68], [100, 92], [92, 114], [70, 124], [46, 122], [30, 108], [24, 88]];
    P.p(palm, OBS[0]); P.p(palm.map(([x, y]) => [62 + (x - 62) * 0.94, 92 + (y - 92) * 0.94]), OBS[2]);
    P.p([[34, 74], [60, 66], [62, 86], [40, 98], [30, 90]], OBS[3]); P.p([[38, 76], [56, 70], [56, 80], [42, 88]], OBS[4]);
    P.p([[64, 66], [90, 70], [94, 90], [70, 92]], OBS[3]);
    const finger = (bx, byy, segs, w, a0, curl, claw) => {
      let x = bx, y = byy, a = a0, ww = w;
      for (let i = 0; i < segs.length; i++) { const L = segs[i], nx2 = x + Math.cos(a) * L, ny2 = y + Math.sin(a) * L;
        P.l(x, y, nx2, ny2, ww, OBS[0]); P.l(x - 0.9, y - 0.6, nx2 - 0.9, ny2 - 0.6, ww * 0.7, OBS[2]); P.l(x - 1.8, y - 1.2, nx2 - 1.8, ny2 - 1.2, ww * 0.26, OBS[5]);
        P.e(x, y, ww * 0.62, ww * 0.52, OBS[3]); P.e(x - 1, y - 1, ww * 0.3, ww * 0.24, OBS[5]);                 // the knuckle plate
        const mx = (x + nx2) / 2, my = (y + ny2) / 2, px = -Math.sin(a), py = Math.cos(a);
        P.l(mx - px * ww * 0.34, my - py * ww * 0.34, mx + px * ww * 0.34, my + py * ww * 0.34, 1.2, MG[2]);  // a seam of fire across each joint
        x = nx2; y = ny2; a += curl; ww *= 0.84; }
      const ca = a + curl * 0.5, tx = x + Math.cos(ca) * claw, ty = y + Math.sin(ca) * claw, px = -Math.sin(ca), py = Math.cos(ca), bend = curl > 0.5 ? 0.5 : 0.18;
      const mx = x + (tx - x) * 0.55 + px * claw * bend * 0.4, my = y + (ty - y) * 0.55 + py * claw * bend * 0.4; // a hooked talon
      P.p([[x + px * ww * 0.62, y + py * ww * 0.62], [mx + px * ww * 0.3, my + py * ww * 0.3], [tx, ty], [mx - px * ww * 0.1, my - py * ww * 0.1], [x - px * ww * 0.62, y - py * ww * 0.62]], '#050203');
      P.l(x - px * ww * 0.3, y - py * ww * 0.3, mx - px * ww * 0.05, my - py * ww * 0.05, 1, MG[2]); P.l(mx, my, tx, ty, 0.7, MG[1]); // its red-hot edge
    };
    if (!closed) { // spread wide, talons out at you
      finger(34, 70, [19, 14, 10], 12, -2.05, 0.08, 15);
      finger(51, 63, [22, 16, 11], 13, -1.74, 0.05, 16);
      finger(69, 62, [22, 16, 11], 13, -1.46, 0.03, 16);
      finger(87, 67, [19, 14, 10], 11.5, -1.18, 0.0, 15);
      finger(98, 100, [16, 12], 11, -0.4, -0.18, 13);                                       // the thumb
    } else { // hooked: the fingers bent toward you and down, talons first
      finger(34, 70, [17, 11, 8], 12, -1.85, 1.25, 15);
      finger(51, 63, [19, 12, 8], 13, -1.62, 1.3, 16);
      finger(69, 62, [19, 12, 8], 13, -1.42, 1.32, 16);
      finger(86, 67, [17, 11, 8], 11.5, -1.22, 1.36, 15);
      finger(98, 98, [14, 10], 11, -0.95, -0.9, 13);
    }
    // the creases of the palm, glowing: three cracks of fire
    g.lineCap = 'round';
    for (const [w2, col] of [[3.4, MG[0]], [1.8, MG[2]], [0.8, MG[4]]]) { g.strokeStyle = col; g.lineWidth = w2;
      g.beginPath(); g.moveTo(30, 84); g.quadraticCurveTo(52, 72, 78, 74); g.stroke();       // heart line
      g.beginPath(); g.moveTo(88, 84); g.quadraticCurveTo(62, 86, 40, 100); g.stroke();      // head line
      g.beginPath(); g.moveTo(90, 80); g.quadraticCurveTo(66, 94, 76, 120); g.stroke(); }    // life line, round the thumb
    A.finish(c, { seed: closed ? 61 : 23, noise: 0.05, grad: 0.08 });
    { // the furnace in the palm, over the finish so it stays bright
      const gr = g.createRadialGradient(60, 94, 1, 60, 94, 16); gr.addColorStop(0, 'rgba(255,240,200,0.75)'); gr.addColorStop(0.4, 'rgba(255,168,58,0.4)'); gr.addColorStop(1, 'rgba(232,100,26,0)');
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.fillRect(40, 74, 40, 40); g.globalCompositeOperation = 'source-over'; }
    return (handCache[key] = c);
  }

  // HIS ARM: from the claw's wrist down off the bottom of the screen. An obsidian forearm in fitted plates with magma
  // burning in the seams, a spiked elbow, then the upper arm (armTile) repeating, cracked through with fire. The tile and
  // the piece above it share a 40px rhythm, so they join without a seam.
  function armSprites() {
    if (handCache.arm) return handCache.arm;
    const W = 124, H = 160, TH = 40, OBS = ['#0a0606', '#140c0a', '#1e1410', '#2a1c16', '#3a2820', '#4c362a', '#62463a'], MG = ['#5a1404', '#a8300a', '#e8641a', '#ffa83a', '#ffe08a', '#fff8e0'];
    const prof = (y) => { if (y <= 56) { const q = Math.max(0, y) / 56; return [42 - 6 * q, 86 + 6 * q]; }
      if (y <= 100) { const q = (y - 56) / 44, b = Math.sin(Math.PI * q); return [36 - 4 * b + 2 * q * q, 92 + 6 * b + 6 * q * q]; } return [38, 98]; };
    const limb = (P, y0, y1, off = 0) => {
      const L = [], R = []; for (let y = y0; y <= y1; y += 2) { const [l, r] = prof(y + off); L.push([l, y]); R.push([r, y]); } P.p(L.concat(R.slice().reverse()), OBS[2]);
      const band = (f, a0, a1, col) => { const pts = []; for (let y = y0; y <= y1; y += 2) pts.push([f(prof(y + off), a0), y]); for (let y = y1; y >= y0; y -= 2) pts.push([f(prof(y + off), a1), y]); P.p(pts, col); };
      const Lf = ([l], a) => l + a, Rf = ([, r], a) => r - a;
      band(Lf, 6, 18, OBS[3]); band(Lf, 8, 11, OBS[4]); band(Rf, 2, 14, OBS[1]); };
    const seam = (g, y, l, r, bow) => { // a plate's lower edge: dark lip, then fire in the gap below it
      g.lineCap = 'round'; for (const [w2, col, dy] of [[3, OBS[0], -1.5], [2.2, MG[1], 0.6], [1, MG[3], 0.6]]) { g.strokeStyle = col; g.lineWidth = w2; g.beginPath(); g.moveTo(l + 2, y + dy); g.quadraticCurveTo((l + r) / 2, y + dy + bow, r - 2, y + dy); g.stroke(); } };
    const crack = (g, pts) => { for (const [w2, col] of [[2.4, MG[0]], [1.2, MG[2]], [0.5, MG[4]]]) { g.strokeStyle = col; g.lineWidth = w2; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); } };
    const C1 = [[70, -8], [70, 4], [74, 14], [71, 26], [76, 38]], C2 = [[56, 118], [53, 132], [57, 146], [54, 160], [54, 168]], C3 = [[86, 110], [88, 128], [85, 144], [88, 160], [88, 168]];
    const start = G.FinalBoss.armCanvas(W, H, (P, g, PAD) => {
      limb(P, -PAD, H + PAD);
      // the elbow: a spiked obsidian couter, red-hot along its edge
      P.e(38, 78, 10, 14, OBS[3]); P.e(36, 74, 5, 7, OBS[5]);
      P.p([[33, 66], [10, 86], [34, 84]], '#050203'); P.p([[34, 84], [18, 100], [37, 95]], '#050203');
      P.e(98, 80, 6, 10, OBS[1]);
    }, { seed: 29, noise: 0.05, dark: (y) => 0.9 - 0.08 * Math.max(0, Math.min(1, y / H)),
      after: (g) => {
        for (const y of [16, 34, 52]) { const [l, r] = prof(y); seam(g, y, l, r, 3); } // forearm plates
        { const [l, r] = prof(104); seam(g, 104, l, r, 2); } { const [l, r] = prof(140); seam(g, 140, l, r, 2); }
        crack(g, C1); crack(g, C2); crack(g, C3);
        g.strokeStyle = MG[2]; g.lineWidth = 1; g.beginPath(); g.moveTo(33, 66); g.lineTo(10, 86); g.stroke(); g.beginPath(); g.moveTo(34, 84); g.lineTo(18, 100); g.stroke(); // the spikes' hot edges
        const eg = g.createRadialGradient(40, 80, 1, 40, 80, 14); eg.addColorStop(0, 'rgba(255,168,58,0.55)'); eg.addColorStop(1, 'rgba(232,100,26,0)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = eg; g.fillRect(24, 64, 32, 32); g.globalCompositeOperation = 'source-over'; } });
    const TT = 80, T1 = [[54, -8], [54, 0], [60, 14], [51, 30], [57, 46], [50, 62], [54, 80], [54, 88]], T2 = [[88, -8], [88, 0], [83, 16], [90, 34], [85, 52], [91, 68], [88, 80], [88, 88]];
    const tile = G.FinalBoss.armCanvas(W, TT, (P, g, PAD) => { limb(P, -PAD, TT + PAD, 1000); P.e(70, 42, 9, 14, OBS[3]); }, // (an 80px tile: plates and cracks that don't line up into a ladder)
      { seed: 31, noise: 0.05, dark: () => 0.82, after: (g) => { const [l, r] = prof(1000); seam(g, 30, l, r, 3);
        crack(g, T1); crack(g, T2); crack(g, [[57, 46], [66, 54], [70, 66]]); crack(g, [[85, 52], [76, 60]]); crack(g, [[51, 30], [44, 38]]); } });
    return (handCache.arm = { start, tile });
  }

  // ======================================================================================
  // THE SECOND PHASE: he climbs back out of the ground where he fell, reforged
  // ======================================================================================
  function revive(B, o = {}) {
    if (!B || !B.api) return null;
    const f = B.finalFall || (() => { const d = B.units.find((u) => u.def && u.def.id === 'vharzul'); return d ? { x: d.x, y: d.y, face: d.face } : { x: (B.T && B.T.W ? B.T.W : 640) - 90, y: (B.T && B.T.H ? B.T.H : 272) / 2, face: -1 }; })();
    const u = B.api.summon(null, 'vharzul_reforged', 1, f.x, f.y, { team: 1 });
    if (!u) return null;
    u.summoned = false; u.card.boss = true; u.card.uid = 'boss2';
    u.maxhp *= TUNE.hp2; u.hp = u.maxhp; u.atk *= TUNE.atk2; u.face = f.face || -1; u.mana = u.manaMax * 0.5;
    B.finalFall = null; B.finalPhase = 2;
    B.over = false; B.winner = -1; B.endT = 0;
    B.sdShift = B.time; // the overtime clock starts over for his last stand
    const api = B.api; api.FX.ring(u.x, u.y, 96, MAGMA); api.FX.ring(u.x, u.y, 64, EMBER); embers(api, u.x, u.y, 4, 60, MAGMA, 120);
    if (api.T && api.T.crater) api.T.crater(u.x, u.y, 18);
    api.text(u.x, u.y - u.spr.h - 30, 'VHARZUL REFORGED', EMBER, 1.8); api.S.play('roar'); api.S.play('boom'); B.shake = Math.max(B.shake || 0, 16);
    for (const v of api.enemies(u)) if (v.alive && Math.hypot(v.x - u.x, v.y - u.y) < 70 + v.rad && !v.big) { const d = Math.hypot(v.x - u.x, v.y - u.y) || 1; v.vx = (v.x - u.x) / d * 160; v.vy = (v.y - u.y) / d * 60; v.vz = 40; }
    if (!o.quiet && G.setMusic) G.setMusic('final');
    return u;
  }

  // ======================================================================================
  // THE CINEMATIC: the box glows from behind, cracks, the claw punches through it, rakes down and the box falls apart in
  // burning strips into the lava rising up the screen
  // timeline: heat (0-0.62) · PUNCH (0.62) · out at you (0.62-0.85) · hold, then hook (0.85-1.15) · rake (1.15-1.5) ·
  // the cuts race to the top (1.45-1.55) · the strips fall burning (1.55-2.5) · the rising (2.6, js/finalboss.js)
  // ======================================================================================
  const ease = FB.ease, clamp01 = FB.clamp01;
  const PUNCH = 0.62, RAKE0 = 1.15, RAKE1 = 1.5, SPLIT = 1.55;
  const cine = {
    start(c2, ctl, B) {
      addVoice();
      const R = Math.random, bw = c2.w, bh = c2.h, ccx = c2.x + bw / 2, ccy = c2.y + bh * 0.46, hr = Math.min(bw, bh) * 0.17;
      // the cracks that spread from the glowing spot (box coordinates), the hole's ragged rim, and the four talon cuts
      const cracks = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + R() * 0.4, L = Math.min(bw, bh) * (0.32 + R() * 0.3), pts = [[ccx, ccy]];
        let x = ccx, y = ccy, aa = a; for (let s = 0; s < 6; s++) { aa += (R() - 0.5) * 0.7; x += Math.cos(aa) * L / 6; y += Math.sin(aa) * L / 6; pts.push([x, y]); } cracks.push(pts); }
      const rim = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; rim.push([Math.cos(a), Math.sin(a) * 0.9, 0.78 + R() * 0.36]); }
      const sp = hr * 0.62, cutX = [-1.5, -0.5, 0.5, 1.5].map((m) => ccx + m * sp);
      const cuts = cutX.map((x) => { const pts = []; for (let i = 0; i <= 14; i++) pts.push([x + (i === 0 || i === 14 ? 0 : (R() - 0.5) * 6), c2.y - 6 + ((bh + 12) * i) / 14]); return pts; });
      Object.assign(c2, { ccx, ccy, hr, cracks, rim, cuts, cutX, shards: [], embers: [], flames: [], punched: false, raked: false, split: false, spoke: false, roared: false });
      G.Sfx.play('thud'); if (B) B.shake = Math.max(B.shake || 0, 3);
    },
    update(c2, dt, ctl, B) {
      const T = c2.t, R = Math.random;
      if (!c2.punched && T > PUNCH) { c2.punched = true; G.Sfx.play('boom'); G.Sfx.play('thud'); if (B) B.shake = Math.max(B.shake || 0, 16);
        for (let i = 0; i < 30; i++) { const a = R() * 6.283, v = 120 + R() * 280; c2.shards.push({ x: c2.ccx + Math.cos(a) * c2.hr * 0.5, y: c2.ccy + Math.sin(a) * c2.hr * 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, r: R() * 6, vr: (R() - 0.5) * 14, s: 3 + R() * 6, life: 1.2 + R() * 0.5, hot: R() < 0.45 }); } }
      if (!c2.roared && T > 0.72) { c2.roared = true; G.Sfx.play('roar'); }
      if (!c2.spoke && T > 0.82) { c2.spoke = true; if (G.Voice) G.Voice.say('vharzul', 'INTO THE FORGE.'); }
      if (!c2.raked && T > RAKE0 + 0.05) { c2.raked = true; G.Sfx.play('packTear'); if (B) B.shake = Math.max(B.shake || 0, 10); }
      if (!c2.split && T > SPLIT) { c2.split = true; G.Sfx.play('boom'); if (B) B.shake = Math.max(B.shake || 0, 12); }
      // fire and embers: a lava glow rising up the screen, sparks streaming up off the burning strips
      if (T > 0.2 && T < 3.3) for (let i = 0; i < (T > PUNCH ? 5 : 1); i++) c2.flames.push({ x: R() * G.W, y: G.H + 4, vx: (R() - 0.5) * 24, vy: -(70 + R() * 170) * (T > PUNCH ? 1.3 : 0.6), life: 0.6 + R() * 0.9, s: 3 + R() * 5 });
      if (T > SPLIT && T < 2.6) for (let i = 0; i < 4; i++) c2.embers.push({ x: c2.x + R() * c2.w, y: c2.y + c2.h * (0.3 + R() * 0.7) + (T - SPLIT) * 200, vx: (R() - 0.5) * 40, vy: -(40 + R() * 120), life: 0.5 + R() * 0.6 });
      for (const p of c2.flames) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
      for (const p of c2.embers) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
      for (const p of c2.shards) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; p.r += p.vr * dt; p.life -= dt; }
      c2.flames = c2.flames.filter((p) => p.life > 0); c2.embers = c2.embers.filter((p) => p.life > 0); c2.shards = c2.shards.filter((p) => p.life > 0 && p.y < G.H + 20);
    },
    draw(c, c2, ctl, B, t) {
      const T = c2.t, bx = c2.x, byy = c2.y, bw = c2.w, bh = c2.h, ccx = c2.ccx, ccy = c2.ccy, hr = c2.hr;
      // the dark, and the lava light climbing the screen from below
      const dim = 0.62 * (1 - 0.3 * clamp01(T / 1.2)) * (1 - clamp01((T - 1.9) / 1.1));
      if (dim > 0) { c.fillStyle = `rgba(10,4,2,${dim})`; c.fillRect(0, 0, G.W, G.H); }
      const lava = clamp01((T - 0.15) / 0.6) * (1 - clamp01((T - 2.5) / 0.6)), lh = 30 + 50 * ease((T - PUNCH) / 1.2);
      if (lava > 0) { const gr = c.createLinearGradient(0, G.H - lh, 0, G.H); gr.addColorStop(0, 'rgba(240,112,26,0)'); gr.addColorStop(0.6, `rgba(240,112,26,${0.4 * lava})`); gr.addColorStop(1, `rgba(255,200,90,${0.7 * lava})`); c.fillStyle = gr; c.fillRect(0, G.H - lh, G.W, lh); }
      const sh = (B && B.shake ? Math.min(7, B.shake) : 0) * (T < 2.6 ? 1 : 0), ox = (Math.random() - 0.5) * sh, oy = (Math.random() - 0.5) * sh;
      c.save(); c.translate(ox, oy);
      const glow = clamp01(T / PUNCH), hole = T < PUNCH ? 0 : ease((T - PUNCH) / 0.12), crackL = clamp01((T - 0.18) / 0.44);
      const cutDown = clamp01((T - RAKE0) / (RAKE1 - RAKE0)), cutUp = clamp01((T - 1.45) / 0.1);
      // everything stuck to the box (the picture, its glow, cracks, hole and cuts) is drawn inside each strip, so it all
      // falls with the strips
      const boxStuff = () => {
        const bulge = T < PUNCH ? 1 + 0.012 * glow * Math.sin(T * 60) : 1;
        c.translate(ccx, ccy); c.scale(bulge, bulge); c.translate(-ccx, -ccy);
        if (c2.snap) c.drawImage(c2.snap, bx, byy, bw, bh); else G.panel(c, bx, byy, bw, bh, '#211826', '#140c10', '#ffd23a');
        // the heat behind it: a red spot that brightens, then everything near the hole scorched
        const gr = c.createRadialGradient(ccx, ccy, 2, ccx, ccy, hr * (1.6 + glow * 1.6));
        gr.addColorStop(0, `rgba(255,220,140,${0.85 * glow})`); gr.addColorStop(0.35, `rgba(240,112,26,${0.6 * glow})`); gr.addColorStop(1, 'rgba(120,20,4,0)');
        c.fillStyle = gr; c.fillRect(bx, byy, bw, bh);
        if (T > PUNCH) { c.fillStyle = `rgba(16,6,2,${0.4 * clamp01((T - PUNCH) / 0.8)})`; c.fillRect(bx, byy, bw, bh); } // charring
        // the cracks, glowing, running out from the spot
        c.lineCap = 'round';
        for (const [w2, col] of [[3.2, 'rgba(122,26,4,0.9)'], [1.6, 'rgba(255,176,64,0.95)'], [0.6, 'rgba(255,246,216,1)']]) {
          c.strokeStyle = col; c.lineWidth = w2;
          for (const pts of c2.cracks) { const n = Math.max(1, Math.floor(crackL * (pts.length - 1))); c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= n; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke(); }
        }
        // the hole the claw came through: the dark of the Abyss inside, a burning rim
        if (hole > 0) {
          const rp = c2.rim.map(([dx, dy, r]) => [ccx + dx * hr * r * hole, ccy + dy * hr * r * hole]);
          c.fillStyle = '#120402'; c.beginPath(); rp.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
          const ig = c.createRadialGradient(ccx, ccy + hr * 0.3, 1, ccx, ccy, hr); ig.addColorStop(0, 'rgba(240,112,26,0.7)'); ig.addColorStop(1, 'rgba(60,10,2,0)'); c.fillStyle = ig; c.fill();
          c.strokeStyle = 'rgba(240,112,26,0.95)'; c.lineWidth = 4; c.stroke(); c.strokeStyle = 'rgba(255,226,138,0.95)'; c.lineWidth = 1.5; c.stroke();
        }
        // the four talon cuts: torn down from the hole by the rake, then racing up to the top
        if (cutDown > 0) for (const pts of c2.cuts) {
          const yb = ccy + (byy + bh + 6 - ccy) * cutDown, yt = ccy - (ccy - byy + 6) * cutUp;
          for (const [w2, col] of [[4, 'rgba(122,26,4,0.95)'], [2, 'rgba(255,150,50,1)'], [0.8, 'rgba(255,246,216,1)']]) {
            c.strokeStyle = col; c.lineWidth = w2; c.beginPath(); let first = true;
            for (const [x, y] of pts) { if (y < yt || y > yb) continue; first ? c.moveTo(x, y) : c.lineTo(x, y); first = false; } c.stroke(); }
        }
      };
      if (T < 2.6) {
        if (T < SPLIT) { c.save(); boxStuff(); c.restore(); }
        else { // five strips, cut along the talon lines, falling one after another from the middle out, burning
          const xs = [bx - 6, ...c2.cutX, bx + bw + 6], mid = 2, ts = T - SPLIT;
          for (let j = 0; j < 5; j++) {
            const delay = Math.abs(j - mid) * 0.07, tf = Math.max(0, ts - delay), fall = 0.5 * 980 * tf * tf, rot = (j - mid) * 0.18 * tf + (j === mid ? 0.05 * tf : 0), drift = (j - mid) * 26 * tf;
            const L = c2.cuts[j - 1], Rc = c2.cuts[j], cxs = (xs[j] + xs[j + 1]) / 2;
            c.save();
            c.translate(cxs + drift, ccy + fall); c.rotate(rot); c.translate(-cxs, -ccy);
            const stripPath = () => { c.beginPath();
              if (L) L.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); else { c.moveTo(xs[j], byy - 8); c.lineTo(xs[j], byy + bh + 8); }
              if (Rc) for (let i = Rc.length - 1; i >= 0; i--) c.lineTo(Rc[i][0], Rc[i][1]); else { c.lineTo(xs[j + 1], byy + bh + 8); c.lineTo(xs[j + 1], byy - 8); }
              c.closePath(); };
            stripPath(); c.save(); c.clip(); boxStuff();
            c.fillStyle = `rgba(20,6,2,${0.55 * clamp01(tf / 0.7)})`; c.fillRect(bx - 10, byy - 10, bw + 20, bh + 20); // charring as it falls
            c.restore();
            // its burning edges (the path again: the box's own drawing used the path)
            stripPath(); c.strokeStyle = 'rgba(255,150,50,0.95)'; c.lineWidth = 2.5; c.stroke(); c.strokeStyle = 'rgba(255,240,190,0.9)'; c.lineWidth = 0.9; c.stroke();
            c.restore();
          }
        }
      }
      // the claw: out of the hole at you (scaling up), a beat, then hooked and raking down, dragging the strips with it
      if (T > PUNCH - 0.02 && T < 2.3) {
        const HS = Math.max(1.8, Math.min(2.6, bh / 92)), hw = 124 * HS, hh = 136 * HS;
        const out = ease((T - PUNCH + 0.02) / 0.2), hook = T > 1.02;
        let sc = 0.25 + 0.75 * out, hx = ccx, hy = ccy - hh * 0.1;
        if (T > 0.85 && T < RAKE0) { sc *= 1 + 0.03 * Math.sin(T * 70); }                    // straining
        if (T >= RAKE0) { const r = ease((T - RAKE0) / (RAKE1 - RAKE0)), d2 = ease((T - RAKE1) / 0.8); hy = ccy - hh * 0.1 + (byy + bh - ccy) * r + d2 * (G.H + hh); } // rake, then dragged down with the strips
        const im = handSprite(hook); c.imageSmoothingEnabled = false;
        const w2 = hw * sc, h2 = hh * sc;
        // its heat: a halo round the claw
        const hg = c.createRadialGradient(hx, hy + h2 * 0.1, 4, hx, hy + h2 * 0.1, w2 * 0.7); hg.addColorStop(0, 'rgba(255,150,50,0.35)'); hg.addColorStop(1, 'rgba(255,100,20,0)');
        c.fillStyle = hg; c.fillRect(hx - w2, hy - h2, w2 * 2, h2 * 2);
        const X = Math.round(hx - w2 / 2), Y = Math.round(hy - h2 * 0.5), H2 = Math.round(h2), AR = armSprites();
        c.drawImage(im, X, Y, Math.round(w2), H2);
        FB.armRun(c, AR.start, AR.tile, X, Y + H2 - Math.max(1, Math.round(H2 / 136)), Math.round(w2), H2 / 136, 1); // his arm, from the wrist down off the bottom of the screen
      }
      // shards of the box blown out by the punch
      for (const p of c2.shards) { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.globalAlpha = Math.min(1, p.life); c.fillStyle = p.hot ? '#f0701a' : (p.s | 0) % 2 ? '#3a2a34' : '#d8b060';
        c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); if (p.hot) { c.fillStyle = '#ffe28a'; c.fillRect(-p.s / 4, -p.s / 6, p.s / 2, p.s / 3); } c.restore(); }
      // fire and sparks
      for (const p of c2.flames) { const a = clamp01(p.life * 1.4); c.globalAlpha = a; c.fillStyle = p.life > 0.65 ? '#3a0a02' : p.life > 0.35 ? '#f0701a' : '#ffe28a'; c.fillRect(p.x | 0, p.y | 0, p.s, p.s * 1.6); }
      for (const p of c2.embers) { c.globalAlpha = clamp01(p.life * 2); c.fillStyle = p.life > 0.4 ? '#ffb040' : '#c23a08'; c.fillRect(p.x | 0, p.y | 0, 2, 2); }
      c.globalAlpha = 1;
      // the word that comes with the claw
      if (T > 0.82 && T < 2.9) { const a = clamp01((T - 0.82) / 0.25) * (1 - clamp01((T - 2.5) / 0.4)); c.globalAlpha = a;
        G.txt(c, '"INTO THE FORGE."', G.W / 2, Math.max(40, byy - 18), '#ffb040', 26, 'center', true, true); c.globalAlpha = 1; }
      c.restore();
    },
  };
  function scene(getB, s, restart) {
    addFlavor(); addVoice();
    return FB.controller(getB, s, restart, {
      phaseKey: 'vzPhase', p1Key: 'vzP1', revive: (B) => revive(B), sprite2: 'vharzul2', riseAt: 2.6, spawnAt: 2.2, cine,
      col: { husk: '#2a1a14', a: '#f0701a', b: '#ffb040', core: '#fff6d8', ring: '#ffb040', tint: MAGMA },
      riseFx: (api, f, dt) => { if (Math.random() < dt * 40) embers(api, f.x + (Math.random() - 0.5) * 50, f.y + (Math.random() - 0.5) * 10, 2, 1, Math.random() < 0.3 ? EMBER : MAGMA, 30); },
    });
  }

  // ======================================================================================
  // ARMIES: the Forge-host (demons only). Phase 2 after a reload: Reforged, two hound riders and a pack of hellhounds
  // ======================================================================================
  const HOST = ['hellhound', 'hellhound', 'hellhound', 'hound_rider', 'hound_rider', 'gorehowler', 'gorehowler', 'horned_devil', 'horned_devil', 'imp', 'imp', 'cerberus', 'stormhoof'];
  function army(stage) { return FB.demonArmy(stage, { pool: HOST, budget: TUNE.budget, boss: 'vharzul' }); }
  function army2() {
    const a = [{ card: { id: 'vharzul_reforged', kind: 'unit', tier: 1, boss: true, uid: 'boss2' }, x: G.BOSS_X, y: 146 }];
    if (G.UNITS.hound_rider) a.push({ card: { id: 'hound_rider', kind: 'unit', tier: 2, uid: 'e0' }, x: 470, y: 96 }, { card: { id: 'hound_rider', kind: 'unit', tier: 2, uid: 'e1' }, x: 470, y: 196 });
    if (G.UNITS.hellhound) a.push({ card: { id: 'hellhound', kind: 'unit', tier: 3, uid: 'e2' }, x: 430, y: 146 });
    return a;
  }
  function isFinal(kind, s) { return FB.is('vharzul', kind, s); }

  G.Vharzul = { isFinal, army, army2, scene, revive, handSprite, armSprites };
  FB.register({ id: 'vharzul', name: 'Vharzul, the Cinder Tyrant', unit: 'vharzul', unit2: 'vharzul_reforged', phaseKey: 'vzPhase', p1Key: 'vzP1',
    fallLine: 'Vharzul falls. The forge goes cold. The land is yours.', voice: 'vharzul', isFinal, army, army2, scene, revive, handSprite,
    tune: TUNE, setBudget: (b) => { TUNE.budget = b; } });
})();
