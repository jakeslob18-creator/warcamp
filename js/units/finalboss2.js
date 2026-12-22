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
  // ART: Vharzul (and Reforged). The volume renderer of js/finalboss.js, lit by G.volShade (js/units/orcus.js) from the top
  // left, a warm bounce from the magma below. His skin is plates of volcanic glass (cut flat, each tilted its own way) with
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
  const HIDE = ['#0c0808', '#160e0c', '#201410', '#2c1c16', '#3a261c', '#4a3022'].map(hex);
  const MAG = ['#3a0a02', '#7a1a04', '#c23a08', '#f0701a', '#ffb040', '#ffe28a', '#fff6d8'].map(hex);
  const mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];

  function vharzulArt(pose, tier, P2) {
    const SZ = (P2 ? 0.7 : 0.62) * G.artScale(P2 ? 'vharzul2' : 'vharzul', tier), k = K * SZ, W = 300, H = 258, PW = Math.ceil(W * k), PH = Math.ceil(H * k);
    const ph = pose.walk || 0, atk = pose.atk || 0, sw = Math.sin(ph * Math.PI / 2), cwk = Math.cos(ph * Math.PI / 2), unarmed = !!pose.unarmed;
    const cx = 146, by = 252, GA = G.Gait && G.Gait.two(pose, { k, A: 24, up: 11, leg: 54, cad: 0.72, bob: 5, n: 6, f: 1, L: 26, fc: 4, z: 6, kind: 'slab' }), bob = GA ? GA.bob - 3 : Math.abs(cwk) * 2; // (GA: walking, js/gait.js)
    const lean = atk === 1 ? -7 : atk === 2 ? 10 : 3;
    const T0 = (x, y) => [cx + x + lean * (-y / 100), by + y - bob];
    const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
    const [cv, g] = A.canvas(PW, PH); g.imageSmoothingEnabled = false;
    // materials: 1 volcanic glass, 2 horn, 3 claw, 4 bare magma, 5 a shard of clear glass, 6 charred hide (the joints), 7 forged iron, 8 tooth, 9 the furnace of his mouth, 10 the hammer's hot face
    const V = FB.vol(PW, PH, k), LAY = G.volLayers(g, PW, PH, k), cap0 = LAY.wrap(V.cap, 'cap'), ell0 = LAY.wrap(V.ell, 'ell'), GRP = [], FRM = []; const TOR = [], ROOT = [], CLOTH = []; let gr = 0, tor = 0, fr = [T0(0, -100), 0]; // (each part under its name, for the turning views; GRP: what melts together; FRM: the bone it rides on, so its plates move with it)
    const cap = (...a) => { const p = cap0(...a); GRP[p] = gr; FRM[p] = fr; TOR[p] = tor; return p; }, ell = (...a) => { const p = ell0(...a); GRP[p] = gr; FRM[p] = fr; TOR[p] = tor; return p; };
    const chain = (pts, rad, z, mat, dark) => G.volChain(cap, pts, rad, pts.map(() => z), mat, dark);

    // ---------------- skeleton ----------------
    const legPose = (s) => { const fx = 4 + s * 17, lift = s < -0.35 ? (-s - 0.35) * 4 : 0; return [[s * 3, -60], [14 + s * 10, -33], [fx, -8 - lift], [fx + 13, -2 - lift * 0.4]]; }; // hip, knee, ankle, toes
    const sn0 = sw < 0 ? 0.4 + sw * 0.95 : 0.4 + sw * 0.6, sf0 = -sn0; // (the far leg swings right through: a full stride either way)
    const LG = { near: legPose(atk ? 0.55 : sn0).map(([x, y]) => T0(x, y)), far: legPose(atk ? -0.45 : sf0).map(([x, y], i) => { const p = T0(x, y); p[0] -= [7, 6, 5, 5][i]; return p; }) };
    if (GA) for (const [nm, F, hx] of [['near', GA.n, 4], ['far', GA.f, -5]]) { const x = cx + F.X, y = by + F.y, tp = x + 15, hl = x - 7, h0 = T0(hx, -60), an = G.Gait.ankle(F, x, y - 8, tp, hl, y); LG[nm] = [h0, G.Gait.knee(h0[0], h0[1], an[0], an[1], 28, 27, 1), an, G.Gait.ankle(F, x + 12, y - 2, tp, hl, y)]; }
    const NS = T0(4, -122), FS = T0(28, -121);
    const [NE, NH] = atk === 1 ? [T0(-14, -150), T0(6, -175)] : atk === 2 ? [T0(33, -101), T0(61, -80)] : [T0(7 + sw * 1.5, -92), T0(42 + sw * 2, -80)];
    // the hammer's haft: pommel, head and the way it points (at rest its head stands on the ground before him; the windup lifts it high behind him, the blow brings it down in front)
    const hx = NH[0], hy = NH[1]; let hh, d;
    if (atk === 1) { d = [Math.cos(-2.3), Math.sin(-2.3)]; hh = [hx + d[0] * 54, hy + d[1] * 54]; }
    else if (atk === 2) { d = [Math.cos(0.8), Math.sin(0.8)]; hh = [hx + d[0] * 58, hy + d[1] * 58]; }
    else { hh = T0(74 + sw * 2, -19.5); const dx = hh[0] - hx, dy = hh[1] - hy, dl = Math.hypot(dx, dy) || 1; d = [dx / dl, dy / dl]; }
    const n = [-d[1], d[0]], on = (s, o = 0) => [hx + d[0] * s + n[0] * o, hy + d[1] * s + n[1] * o];
    const [FE, FH] = atk === 1 ? [T0(30, -152), on(-14)] : atk === 2 ? [T0(50, -103), on(13)] : [T0(40 - sw * 2, -94), T0(44 - sw * 3, -66)];
    const HD = [cx + 41 + lean * 1.2, by - 123 - bob], Hp = (x, y) => [HD[0] + x, HD[1] + y];

    // ---------------- limbs: slabs of glass over charred joints ----------------
    const fist = (H0, a, z, dk, grip) => { const c = Math.cos(a), s = Math.sin(a), [gx, gy] = grip || [-s, c]; fr = [H0, a]; gr = 0; ell(H0, 8.2, 7.4, a, z, 6, dk, 6);
      gr = 0; for (let i = 0; i < 4; i++) { const o = -6.6 + i * 4.3, p = [H0[0] + gx * o, H0[1] + gy * o]; ell([p[0] - c * 5, p[1] - s * 5], 3.2, 2.7, a, z + 7, 1, dk); cap([p[0] - c * 4, p[1] - s * 4], [p[0] + c * 1.8, p[1] + s * 1.8], 2.6, 2.3, z + 7.4, 6, dk); cap([p[0] + c * 2, p[1] + s * 2], [p[0] + c * 5 + gx, p[1] + s * 5 + gy], 1.8, 0.35, z + 8, 3, dk); } // knuckles of glass, fingers, claws
      cap([H0[0] - c * 3 - gx * 7, H0[1] - s * 3 - gy * 7], [H0[0] + c * 4 - gx * 9, H0[1] + s * 4 - gy * 9], 2.8, 2.2, z + 7, 6, dk); };
    const arm = (S, E, H0, z, dk) => { const u = ang(S, E), f = ang(E, H0), nu = [Math.sin(u), -Math.cos(u)], m = [Math.sin(f), -Math.cos(f)], N0 = z > 0; gr = N0 ? 7 : 5; fr = [S, u];
      cap(S, E, 10, 8.4, z, 6, dk); ell([lerp2(S, E, 0.52)[0] + nu[0] * 3, lerp2(S, E, 0.52)[1] + nu[1] * 3], 12, 7.6, u, z + 3, 1, dk, 7); ell([lerp2(S, E, 0.5)[0] - nu[0] * 4.4, lerp2(S, E, 0.5)[1] - nu[1] * 4.4], 12.4, 6.4, u, z + 1, 1, dk + 0.03, 6.4); // biceps, triceps
      fr = [E, f]; gr = N0 ? 8 : 5; ell(E, 7.6, 7, 0, z + 2, 6, dk); chain([E, lerp2(E, H0, 0.3), lerp2(E, H0, 0.72), H0], [7.4, 9, 7.4, 5.8], z + 1, 1, dk); ell([lerp2(E, H0, 0.34)[0] + m[0] * 3.6, lerp2(E, H0, 0.34)[1] + m[1] * 3.6], 11.5, 6.8, f - 0.1, z + 4.6, 1, dk, 7); // a forearm like a tree trunk
      gr = 0; for (const t of [0.66, 0.82]) { const p = lerp2(E, H0, t), r = 7.8 - t * 1.6; cap([p[0] + m[0] * r, p[1] + m[1] * r], [p[0] - m[0] * r, p[1] - m[1] * r], 2.4, 2.4, z + 7.6, 7, dk); }            // an iron cuff, hammered on hot
      if (N0) for (const t of [0.02, 0.24]) { const p = lerp2(E, H0, t), q = [p[0] - m[0] * 7, p[1] - m[1] * 7], L = 12 - t * 16; chain(G.volCurve(q, [q[0] - m[0] * L * 0.6 - Math.cos(f) * 2, q[1] - m[1] * L * 0.6 - Math.sin(f) * 2], [q[0] - m[0] * L - Math.cos(f) * 7, q[1] - m[1] * L - Math.sin(f) * 7], 3), [3.6, 2.6, 1.6, 0.3], z + 2, 5, dk); } };   // shards off the elbow
    const leg = (P, z, dk) => { const [h0, k0, an, to] = P, ta = ang(h0, k0), sa = ang(k0, an), tn = [Math.sin(ta), -Math.cos(ta)], N0 = z > 0; gr = N0 ? 3 : 4; fr = [h0, ta];
      cap(h0, k0, 14.6, 10, z, 1, dk + 0.02); ell([lerp2(h0, k0, 0.46)[0] + tn[0] * 4.6, lerp2(h0, k0, 0.46)[1] + tn[1] * 4.6], 15.5, 9, ta + 0.06, z + 3.4, 1, dk, 9); ell([lerp2(h0, k0, 0.4)[0] - tn[0] * 6, lerp2(h0, k0, 0.4)[1] - tn[1] * 6], 14, 8, ta - 0.08, z + 1, 1, dk + 0.04, 8);
      fr = [k0, sa]; ell(k0, 8.2, 7.2, 0, z + 4, 6, dk); cap(k0, an, 9.2, 6.6, z + 1, 6, dk); const sh = lerp2(k0, an, 0.46); ell([sh[0] + 2.8, sh[1]], 13, 7.6, sa, z + 4, 1, dk, 8); ell([sh[0] - 5.4, sh[1] - 2.4], 11, 7, sa, z + 1, 1, dk + 0.03, 7);                       // greave of glass, calf
      gr = 0; ell([k0[0] + 2.4, k0[1] - 1], 7, 6, ta, z + 8.5, 1, dk, 4); chain(G.volCurve([k0[0] + 6, k0[1] - 3], [k0[0] + 12, k0[1] - 5], [k0[0] + 14, k0[1] - 14], 4), [3.8, 3.2, 2.4, 1.4, 0.3], z + 10, 5, dk);                                                                   // a kneecap, a shard growing off it
      fr = [an, 0]; gr = N0 ? 3 : 4; ell(an, 6.6, 5.4, 0, z + 2, 6, dk); ell([an[0] - 3, an[1] + 3], 6, 4.6, 0, z + 1, 6, dk + 0.03, 5); cap(an, lerp2(an, to, 0.75), 6.2, 4.2, z + 2.4, 1, dk);                                                                                    // heel and instep
      gr = 0; for (let i = 0; i < 3; i++) { const p = [to[0] + 1 - Math.abs(i - 1) * 2.4, to[1] - 1 + (i - 1) * 2], b0 = lerp2(an, to, 0.62); cap([b0[0], b0[1] + (i - 1) * 1.6], p, 3.2, 3, z + 3 + i * 2.2, 1, dk); chain([p, [p[0] + 4.6, p[1] - 0.6], [p[0] + 8.6, p[1] + 2.4]], [2.6, 1.9, 0.35], z + 4.4 + i * 2.2, 3, dk); } };

    LAY.at('armF', { lift: 0.5, z: atk === 1 ? -0.6 : -0.95 }); { const dk = atk === 1 ? 0.02 : 0.07; arm(FS, FE, FH, -24, dk); fist(FH, atk ? ang(FE, FH) : 1.2, -20, dk, atk ? d : null); }
    LAY.at('legF', { lift: 0.5 }); leg(LG.far, -13, 0.16);
    // shards of clear black glass jutting back from his shoulders and spine, the cracks at their roots glowing (in his last
    // form fire pours up out of those cracks)
    const VENTS = [[T0(-14, -130), T0(-38, -160), 7.4], [T0(0, -136), T0(-13, -174), 7.6], [T0(-24, -118), T0(-54, -137), 6.6], [T0(-28, -103), T0(-54, -110), 5.4]].concat(P2 ? [[T0(12, -137), T0(6, -168), 5.6]] : []);
    gr = 0; fr = [T0(0, -100), 0]; const shard = (a, b, r0, z, dk) => { const f = ang(a, b); ROOT[cap(lerp2(a, b, -0.1), lerp2(a, b, 0.55), r0, r0 * 0.62, z, 5, dk)] = 1; cap(lerp2(a, b, 0.55), b, r0 * 0.62, 0.4, z, 5, dk); const o = [Math.sin(f) * r0 * 0.9, -Math.cos(f) * r0 * 0.9]; cap([a[0] - o[0], a[1] - o[1]], lerp2([a[0] - o[0] * 1.6, a[1] - o[1] * 1.6], b, 0.5), r0 * 0.6, 0.4, z + 2, 5, dk); }; // one great blade and a splinter beside it
    VENTS.forEach(([a, b, r0], i) => { LAY.at('spine', { t: 7 * k, z: [0.45, -0.1, -0.5, 0.2, 0.5][i] }); shard(a, b, r0, -7, 0.02); }); // (they stand to either side of his spine)

    // the body: hips, slabs of belly plate, the wedge of his ribs, a chest like an anvil, the great yoke of his shoulders
    LAY.at('body', { zs: 1.1 }); gr = 1; tor = 1; ell(T0(1, -63), 16, 12, 0.1, -2, 6, 0.02); ell(T0(9, -80), 15.5, 15, 0, 0, 6, 0, 15);
    ell(T0(-6, -84), 9.5, 13, 0.3, 6, 1, 0.02, 8);                                                                   // his flank
    for (let i = 0; i < 3; i++) { ell(T0(14 + (i === 1 ? 1 : 0), -72 - i * 9), 8.4, 5.6, -0.06, 10, 1, 0, 6); ell(T0(24, -73 - i * 9), 5.4, 5.2, -0.06, 4, 1, 0.02, 6); } // three courses of belly plate
    ell(T0(7, -108), 25, 19, -0.3, 0, 1, 0, 18); ell(T0(-14, -105), 12.5, 19, 0.3, 5, 1, 0.02, 10);                   // ribs and back
    ell(T0(35, -110), 12, 10.5, -0.45, 5, 1, 0, 9); ell(T0(20, -110), 16.5, 12, -0.25, 12, 1, 0, 9.5);                 // the chest, far side and near
    ell(T0(-11, -121), 23, 15.5, -0.42, 0, 1, 0.02, 15); ell(T0(14, -131), 19, 10, -0.2, 2, 1, 0, 11);                 // the hump, the yoke of the neck
    if (P2) { gr = 0; ell(T0(24, -99), 9.5, 8.5, 0, 17, 4, 0, 5); } tor = 0;                                           // the heart of the forge, bare
    LAY.at('legN'); leg(LG.near, 11, 0);
    // a smith's girdle: a belt of black iron, the scorched hide of his apron, two lames of plate over the hip
    LAY.at('apron', { slide: true, t: 1.2 }); gr = 0; fr = [T0(0, -66), 0]; { const s = Math.sin(ph * 1.57) * 1.4, q = (x, y) => T0(x + (y > -60 ? s * (y + 66) / 30 : 0), y), fc = (poly, z, nn, dk) => { const p = G.volFacet(V, LAY, poly, z, nn, 6, dk + 0.13, HIDE[2]); FRM[p] = fr; CLOTH[p] = 1; };
      fc([q(3, -66), q(13, -66), q(14, -33), q(8, -36), q(1, -31)], 25, [-0.5, -0.3, 0.8], -0.06); fc([q(13, -66), q(21, -66), q(23, -37), q(18, -40), q(14, -33)], 25, [0.1, -0.2, 1], -0.02); fc([q(21, -66), q(29, -67), q(32, -43), q(27, -46), q(23, -37)], 20, [0.6, -0.1, 0.7], 0);
      LAY.at('robe', { zs: 1.4 }); ell(q(-7, -49), 11, 8.6, 0.1, 18, 7, 0.02, 7); ell(q(-6, -58), 12, 9, 0.08, 21, 7, 0, 7);
      chain(G.volCurve(T0(-16, -69), T0(5, -63), T0(32, -70), 7), [3.6, 4, 4.2, 4.2, 4.2, 4, 3.8, 3.4], 27, 7, 0); ell(T0(13, -66.5), 6.4, 5.8, 0, 30, 7); ell(T0(13, -66.5), 3, 2.8, 0, 35, 4); }

    // ---------------- head: a brow like a shelf, a jaw like a drawbridge, the furnace alight behind his teeth ----------------
    LAY.at('neck'); gr = 1; fr = [T0(0, -100), 0]; chain([T0(20, -118), T0(28, -122), HD], [16, 14, 11], 3, 6, 0.02);
    const op = atk ? 5 : 0;
    LAY.at('head'); fr = [HD, 0]; gr = 0; cap(Hp(3, 8), Hp(15.5, 8.6 + op * 0.5), 3.2, 2.6, 10, 9);
    gr = 2; chain([Hp(-6, 6), Hp(3, 14 + op), Hp(16, 13.5 + op)], [7.4, 6.6, 5.4], 7, 1, 0); cap(Hp(8, 14 + op), Hp(18, 12 + op), 4.2, 4, 10, 1, 0);           // the great lower jaw, thrust out
    gr = 0; for (const [x, z] of [[17, 14], [12.6, 15], [8.4, 15], [4.6, 14]]) cap(Hp(x, 10.5 + op), Hp(x + 0.3, 6.6 + op * 0.8), 1.4, 0.35, z, 8);                 // its teeth
    chain(G.volCurve(Hp(15, 10 + op), Hp(20, 7 + op * 0.6), Hp(18.8, 0.5), 4), [2.3, 2.2, 1.8, 1.2, 0.3], 17, 8, 0); chain(G.volCurve(Hp(3.5, 11 + op), Hp(3, 6), Hp(7, 0.5 + op * 0.5), 3), [1.7, 1.5, 1.1, 0.3], 17, 8, 0.04);   // tusks
    for (const [x, L] of [[14, 9], [8, 12], [1.5, 10]]) { const p = Hp(x, 18 + op); chain([p, [p[0] - 1.6, p[1] + L * 0.6], [p[0] - 4, p[1] + L]], [3, 2, 0.3], 9, 5, 0); }           // a beard of glass splinters
    gr = 2; ell(HD, 14, 12.4, 0, 5, 1, 0, 12); ell(Hp(-7, 3), 8.5, 9, 0, 6, 1, 0.02, 8);                                                                          // the skull, the hinge of his jaw
    ell(Hp(10, 1.4), 7.4, 4.6, 0.12, 11, 1, 0, 5); ell(Hp(15, 1.2), 4, 3.4, 0, 13, 1); ell(Hp(5, 3.4), 6, 3.6, 0.2, 14, 1, 0, 3.6);                               // muzzle, a blunt nose, the cheekbone
    chain([Hp(-6, -8), Hp(5, -7.4), Hp(16, -4.6)], [4.8, 4.6, 3], 13, 1, 0); ell(Hp(-1, -10), 10, 5, -0.05, 9, 1, 0, 6);                                          // the brow
    const hornSegs = [], tips = [], HRN = []; // (the horns, for the ragdoll: they go with the head)
    const horn = (ox, oy, a0, L, curl, w0, z, dk) => { const N1 = 14, pts = [Hp(ox, oy)]; let a = a0; for (let i = 0; i < N1; i++) { const p = pts[pts.length - 1]; pts.push([p[0] + Math.cos(a) * L / N1, p[1] + Math.sin(a) * L / N1]); a += curl * 9 / N1; }
      gr = 0; const w = (t) => w0 * Math.pow(1 - t, 0.7) + 0.4; for (let i = 0; i < N1; i++) HRN[cap(pts[i], pts[i + 1], w(i / N1), w((i + 1) / N1), z + (dk ? 0 : i * 0.5), 2, dk)] = i;
      for (let i = 0; i < N1; i += 5) { const j = Math.min(N1, i + 5); hornSegs.push([pts[i][0], pts[i][1], pts[j][0], pts[j][1], Math.max(1.2, w(i / N1) * 0.9)]); } tips.push(pts[N1]); };
    LAY.at('horn', { z: -0.5, mirror: false }); horn(-5, -9, -2.7, P2 ? 48 : 42, 0.22, 7, -4, 0.18);        // the far great horn: back, up, and curling over
    LAY.at('horn', { z: 0.5, mirror: false }); horn(-9, -8, -2.8, P2 ? 54 : 48, 0.225, 7.4, 11, 0);         // the near one
    LAY.at('horn', { z: 0.2 }); horn(5, -11, -1.8, P2 ? 18 : 13, 0.06, 3.4, 13, 0); horn(12, -8, -1.4, P2 ? 14 : 10, 0.04, 2.8, 14, 0); // two short brow horns

    // ---------------- the Anvil of Ruin: a forge hammer with an anvil for a head ----------------
    const IRc = hex('#3a3a44'), HOTc = hex('#f0701a'); let head = null, wpnJ;
    const sgn = atk === 2 ? 1 : atk === 1 ? -1 : (n[1] > 0 ? 1 : -1), F = (a, b2) => [hh[0] + n[0] * a * sgn + d[0] * b2, hh[1] + n[1] * a * sgn + d[1] * b2]; // (which way the face points: down to the ground at rest, forward in the blow)
    if (!unarmed) { LAY.at('weaponN', { t: 8 * k, zs: 1 }); const z = 38; fr = [hh, Math.atan2(d[1], d[0])]; gr = 0; wpnJ = [...on(-20), hh[0], hh[1], 2.8]; // (for the ragdoll: pommel to head)
      const L = Math.hypot(hh[0] - hx, hh[1] - hy); cap(on(-16), hh, 3.2, 3.2, z, 7); for (let s = -10; s < 12; s += 3.6) cap(on(s - 1, -3.2), on(s + 1, 3.2), 1.5, 1.5, z + 1, 6);                  // the haft, a grip of wound hide
      ell(on(-18), 4.6, 4.4, 0, z + 1, 7); ell(on(-18), 2, 2, 0, z + 5, 4); for (const t of [0.42, 0.72]) cap(on(L * t, -3.4), on(L * t, 3.4), 2, 2, z + 1.6, 7);                                     // the pommel, iron rings
      const u = (v, w) => [v[0] * w[0], v[1] * w[0], w[1]], fN = [n[0] * sgn, n[1] * sgn], fc = (poly, zz, nn, m, dk, col) => { const p = G.volFacet(V, LAY, poly, zz, nn, m, dk, col); FRM[p] = fr; return p; };
      chain([F(-9, -0.5), F(-18, -1.6), F(-31, -3.4)], [7, 4.8, 0.5], z + 1, 7, 0);                                                                                                               // the anvil's horn
      fc([F(-11, -7), F(18, -8.5), F(18, 10), F(-7, 8.5), F(-11, 5)], z + 4, [0.05, 0.05, 1], 7, 0.02, IRc);                                                                                      // its cheek
      fc([F(-11, -7), F(18, -8.5), F(18, -4.6), F(-9, -3.4)], z + 5, [-d[0] * 0.8, -d[1] * 0.8, 0.6], 7, -0.04, IRc); fc([F(-9, 6.4), F(18, 6.6), F(18, 10), F(-7, 8.5)], z + 5, [d[0] * 0.8, d[1] * 0.8, 0.6], 7, 0, IRc); // its bevels
      fc([F(-1, -9.5), F(5, -9.5), F(5, 11), F(-1, 11)], z + 7, [0, 0, 1], 7, -0.02, IRc); cap(F(2, -8.6), F(2, 10.2), 2.4, 2.4, z + 6, 7, 0);                                                         // the strap that holds it to the haft
      fc([F(15.5, -10.5), F(22, -10.5), F(22, 12), F(15.5, 12)], z + 8, u(fN, [0.35, 0.94]), 10, 0, HOTc); head = F(22, 0.5); }

    // ---------------- the near arm, in front ----------------
    LAY.at('armN'); arm(NS, NE, NH, 26, 0); gr = 1; fr = [NS, 0]; const da = ang(NS, NE); ell(lerp2(NS, NE, 0.1), 15, 12.5, da * 0.6 - 0.2, 26, 1, 0, 12);
    gr = 0; { const s = lerp2(NS, NE, 0.02), a = da * 0.25 - 0.35, c = Math.cos(a), q = Math.sin(a), at = (x, y) => [s[0] + x * c - y * q, s[1] + x * q + y * c]; ell(at(0, 1.6), 15, 7, a, 35, 7, 0.02, 6); ell(at(0, -4), 16, 10.5, a, 36, 1, 0, 9); // a pauldron: a slab of glass on an iron rim
      for (const [x, L] of [[-10, 13], [-1, 19], [8, 13]]) { const p = at(x, -12 + Math.abs(x + 1) * 0.3); const t = [p[0] - 7 + x * 0.25, p[1] - L]; cap(p, lerp2(p, t, 0.5), 4, 2.6, 40, 5, 0); cap(lerp2(p, t, 0.5), t, 2.6, 0.4, 40, 5, 0); } }
    fist(NH, unarmed ? ang(NE, NH) : atk === 1 ? -0.7 : ang(NE, NH), 31, 0, unarmed ? null : d);

    // ---------------- shade ----------------
    const GL = (P2 ? ['#070508', '#100c11', '#1b151b', '#292027', '#3b2e35', '#544248', '#76605f', '#a58c84', '#d8c4b4'] : ['#0a080d', '#151219', '#221d28', '#332c3a', '#494050', '#645969', '#887c8c', '#b5aab6', '#ece4ea']).map(hex);
    const HD6 = ['#0a0607', '#170e0d', '#281814', '#3c251d', '#543629', '#6f4b38', '#8f684e'].map(hex), IR = ['#08080a', '#15151a', '#25252c', '#393941', '#51515b', '#70707c', '#9898a6', '#ccccd8'].map(hex);
    const HNR = ['#0b0807', '#1c1410', '#30241c', '#4a392b', '#69533d', '#8c7152', '#b2946c', '#d8bd92'].map(hex), BN = ['#2a1a10', '#5a4228', '#8c7048', '#bca070', '#e0cc9e', '#fbf0d0'].map(hex), CLW = ['#060505', '#141010', '#282020', '#453a36', '#746660', '#a89a90'].map(hex);
    const R = G.volRamp, img = g.createImageData(PW, PH), CELL = 11, core = T0(22, -100), NLL = Math.hypot(0.5, 0.68, 0.54), LV = [-0.5 / NLL, -0.68 / NLL, 0.54 / NLL], HOT = hex('#ff7a22');
    const { Uc, Vc, PART, DARK, NX, NY, NZ } = V;
    G.volShade(V, img, (i, x, y, b, m) => {
      const part = PART[i], nz = NZ[i], X = x / k, Y = y / k, back = Math.pow(1 - nz, 2) * Math.max(0, NX[i] * 0.55 + NY[i] * 0.85) * (P2 ? 0.8 : 0.55) * (1 - DARK[i] * 2);
      const glow = (c) => (back > 0.02 ? mix(c, HOT, Math.min(0.62, back)) : c);                                    // the bounce off the magma below
      const near = !TOR[part] ? 0 : Math.max(0, 1 - Math.hypot(X - core[0], Y - core[1]) / (P2 ? 50 : 34));
      if (GRP[part] === 5) b = 0.12 + b * 0.94; // (a little sky light reaches the far arm)
      if (m === 1) { // plates of glass, each cut flat and tilted its own way, seams between them
        const [o, a] = FRM[part] || [[0, 0], 0], qx = X - o[0], qy = Y - o[1], c = Math.cos(-a), s = Math.sin(-a), cu = (qx * c - qy * s) / CELL + 40, cv2 = (qx * s + qy * c) / CELL * 1.15 + 40, gu = Math.floor(cu), gv = Math.floor(cv2);
        let f1 = 9, f2 = 9, id1 = 0, id2 = 0; for (let j = -1; j <= 1; j++) for (let q = -1; q <= 1; q++) { const ax = gu + j, ay = gv + q, dd = Math.hypot(cu - ax - hash(ax, ay, 1), cv2 - ay - hash(ax, ay, 2)); if (dd < f1) { f2 = f1; id2 = id1; f1 = dd; id1 = ax * 7919 + ay; } else if (dd < f2) { f2 = dd; id2 = ax * 7919 + ay; } }
        const edge = f2 - f1, tx = (hash(id1, 3, 3) - 0.5) * 1.05, ty = (hash(id1, 5, 4) - 0.5) * 1.05;
        if (P2 && DARK[i] < 0.12 && GRP[part] !== 2 && hash(id1, 7, 8) < 0.1 + near * 0.62) { // a plate burst away: the magma beneath, flowing (a dark crust at its rim)
          const fl = vnoise(cu * 2.1, cv2 * 2.1 - ph * 0.6, 21); if (edge < 0.14) return edge < 0.07 ? MAG[1] : MAG[2]; return R(MAG, 0.3 + fl * 0.34 + near * 0.26 + b * 0.12); }
        const az = (Math.round(Math.atan2(NY[i], NX[i]) / 0.7854 + hash(id1, 9, 6) * 0.8 - 0.4)) * 0.7854, th = Math.min(1.45, Math.round(Math.acos(Math.min(1, nz)) / 0.52 + hash(id1, 2, 6) * 0.7 - 0.35) * 0.52), qx1 = Math.sin(th) * Math.cos(az) + tx * 0.4, qy1 = Math.sin(th) * Math.sin(az) + ty * 0.4, qz1 = Math.cos(th), L = Math.hypot(qx1, qy1, qz1), fx = qx1 / L, fy = qy1 / L, fz = qz1 / L, // (the round of the limb struck into flats)
          dl = (fx * LV[0] + fy * LV[1] + fz * LV[2]) - (NX[i] * LV[0] + NY[i] * LV[1] + nz * LV[2]);
        b += dl * 0.78 * (1 - V.SH[i] * 0.6); const spec = Math.max(0, fx * -0.29 + fy * -0.4 + fz * 0.87); if (spec > 0.972 && V.SH[i] < 0.3 && DARK[i] < 0.1) b += 0.14;     // a glint where a facet catches the light
        b = 0.46 + (b - 0.46) * 1.22 - 0.05; if (b > 0.66 && spec < 0.985) b = 0.66 + (b - 0.66) * 0.42;
        const seam = hash(Math.min(id1, id2), Math.max(id1, id2), 5) < (P2 ? 0.45 + near : near * 1.5) * (GRP[part] === 2 ? 0.3 : TOR[part] ? 1 : 0.7) && DARK[i] < 0.12 && nz > 0.15;
        if (edge < (P2 ? 0.15 : 0.12) && seam) return edge < 0.07 ? MAG[near > 0.45 ? 5 : near > 0.15 || P2 ? 4 : 3] : MAG[near > 0.3 ? 3 : 2]; if (edge < 0.24 && seam) return mix(R(GL, b), MAG[2], 0.45);
        if (edge < 0.09) b -= 0.15; else if (edge < 0.2 && b > 0.25) b += 0.06;                                       // the cut between two plates: a dark line, a bright lip
        return glow(near > 0.1 ? mix(R(GL, b), MAG[1], near * (P2 ? 0.4 : 0.22)) : R(GL, b)); }
      if (m === 5) { const v = Vc[i] / k, u = Uc[i] / k; b += v < -0.4 ? 0.2 : v > 0.8 ? -0.14 : 0.02; if (v > -0.9 && v < -0.1) b += 0.16; const root = Math.max(0, 1 - u / 13); return glow(root > 0 && ROOT[part] ? mix(R(GL, b), MAG[3], root * (P2 ? 0.8 : 0.5)) : R(GL, b)); } // a blade of glass: a lit face, a dark one, the ridge between
      if (m === 6) { b += (vnoise(X * 0.6, Y * 0.6, 4) - 0.5) * 0.14;
        if (CLOTH[part]) { const q = T0(0, -66), dy = Y - q[1], fold = Math.sin((X - q[0] - dy * 0.08) * 0.8), hy1 = dy - fold * 0.7 + Math.pow((X - q[0] - 13) / 9, 2) * 1.6, hem = hy1 > 22 && hy1 < 25; b += fold * 0.13 * Math.min(1, dy / 12) - Math.max(0, dy - 24) * 0.016; if (hem) return glow(R(IR, b * 0.75 + 0.1 + (x % 3 === 0 ? -0.16 : 0))); if (dy > 27 && hash(x, y, 14) < (P2 ? 0.16 : 0.07)) return MAG[P2 ? 4 : 3]; } // the apron falls in folds, a band of iron scales sewn along its scorched hem
        if (hash(x, y, P2 ? 12 : 11) < (P2 ? 0.05 : 0.02) && DARK[i] < 0.1) return MAG[P2 ? 4 : 3]; return glow(R(HD6, b)); }  // charred hide, embers caught in it
      if (m === 2) { const t = HRN[part]; const tip = t != null ? t / 14 : 0; return glow(mix(R(HNR, b - (t != null && t % 2 ? 0.1 : -0.02)), P2 ? MAG[3] : MAG[1], tip > 0.75 ? (tip - 0.75) * (P2 ? 2.6 : 1.8) : 0)); }
      if (m === 4) return R(MAG, 0.45 + vnoise(X * 0.5, Y * 0.5 + ph, 23) * 0.35 + b * 0.2);
      if (m === 7) { b += (vnoise(X * 0.5, Y * 0.5, 15) - 0.5) * 0.1 + (hash(x >> 1, y >> 1, 21) < 0.12 ? -0.07 : 0); return glow(R(IR, b > 0.78 ? b + 0.1 : b)); }
      if (m === 8) return glow(R(BN, b + 0.05));
      if (m === 9) return R(MAG, (P2 ? 0.55 : 0.4) + b * 0.4 + (hash(x, y, 31) - 0.5) * 0.12);
      if (m === 10) { const t = Math.max(0, Math.min(1, ((X - F(15.5, 0)[0]) * n[0] * sgn + (Y - F(15.5, 0)[1]) * n[1] * sgn) / 6.5)); return R(MAG, (P2 ? 0.55 : 0.36) + t * 0.42 + (vnoise(X * 0.7, Y * 0.7, 6) - 0.5) * 0.16); } // red-hot, whitest at the edge that strikes
      return glow(R(CLW, b * 1.05)); }, { grp: GRP, outline: [9, 5, 6] });
    const RAMP = { 2: HNR, 3: CLW, 6: HD6, 7: IR, 8: BN }; LAY.paint(img, V.MAT, V.PART, (m, b) => (m === 4 || m === 9 ? MAG[4] : m === 10 ? MAG[3] : R(RAMP[m] || GL, b)));
    g.putImageData(img, 0, 0);

    // ---------------- finish, then the glow that sits on top ----------------
    A.finish(cv, { seed: 517 + ph * 3 + atk * 11 + (P2 ? 77 : 0) + (unarmed ? 5 : 0), noise: 0.015, grad: 0 });
    const P2px = (p) => [Math.round(p[0] * k), Math.round(p[1] * k)], dot = (p, c2, w = 1, h = 1) => { const [x, y] = P2px(p); g.fillStyle = c2; g.fillRect(x, y, w, h); };
    // the eye: a white-hot slit under the brow
    G.Sculpt.eyeM(g, 13 * k); { const [ex, ey] = P2px(Hp(9.5, -2.4)); g.fillStyle = '#0a0405'; g.fillRect(ex - 3, ey - 1, 7, 3); g.fillStyle = '#c23a08'; g.fillRect(ex - 2, ey, 5, 1);
      g.fillStyle = P2 ? '#ffffff' : '#ffe28a'; g.fillRect(ex - 1, ey, 4, 1); g.fillStyle = P2 ? '#ffb040' : '#f0701a'; g.fillRect(ex + 3, ey, 1, 1); g.fillRect(ex, ey + 1, 2, 1);
      if (P2) { g.fillStyle = 'rgba(255,176,64,0.75)'; g.fillRect(ex + 3, ey - 1, 3, 1); g.fillRect(ex - 3, ey, 1, 1); } }
    A.part(g, null); dot(Hp(17.4, 0.6), '#f0701a'); // a nostril, alight
    { const s = (a, b2, c) => dot(F(a, b2), c); if (!unarmed) { A.part(g, 'weaponN', { t: 8 * k, zs: 1 }); const c1 = P2 ? '#ffe28a' : '#f0701a', c2 = P2 ? '#ffb040' : '#c23a08'; for (const [a, b2] of [[9, -1.5], [10.5, 0.5], [9, 2.5], [12, -1.5], [12, 2.5]]) s(a, b2, c1); s(-5, 0.5, c2); s(-3.6, 2, c2); s(-6.4, 2, c2); A.part(g, null); } } // runes in its cheek
    for (const [x, y] of [[-12, -57], [-6, -55], [0, -56], [-11, -47], [-5, -46]]) dot(T0(x, y), P2 ? '#ffb040' : '#e05a10');                                                                    // rivets on the plates
    const flame = (bx, byy, h, s, hotter) => { for (let i = 0; i < h; i++) { const t = i / h, w = Math.max(1, Math.round((1 - t) * s)); const [x, y] = P2px([bx + Math.sin(ph * 1.6 + i * 0.9 + bx) * 1.6 * t, byy - i]);
      g.fillStyle = t < 0.25 ? (hotter ? '#fff6d8' : '#ffe28a') : t < 0.55 ? '#ffb040' : t < 0.8 ? '#f0701a' : '#a8300a'; g.fillRect(x - (w >> 1), y, w, 1); } };
    // the horns' tips smoulder (and burn in his last form)
    tips.forEach((p, i) => { A.part(g, 'glow', { z: [-0.5, 0.5, 0.2, 0.2][i], mirror: i > 1 }); if (P2) flame(p[0], p[1], 7, 2, true); else { dot(p, '#c23a08'); dot([p[0], p[1] - 1.2], '#ffb040'); } }); G.Sculpt.loose(g);
    // the cracks at the shards' roots: smoke and sparks (a roar of fire in his last form)
    for (const [a, b] of VENTS) { const r0 = lerp2(a, b, 0.12);
      if (P2) { flame(r0[0], r0[1], 16, 4, true); flame(r0[0] - 3, r0[1] + 1, 10, 2, false); }
      else for (let i = 0; i < 3; i++) { const r2 = ((i * 29 + ph * 9) % 17) / 17; const [x, y] = P2px([r0[0] + Math.sin(ph + i * 2) * 3 * r2 - r2 * 4, r0[1] - 3 - r2 * 20]);
        g.fillStyle = i === 0 ? 'rgba(255,176,64,0.9)' : `rgba(70,58,54,${0.7 - r2 * 0.5})`; const s2 = i === 0 ? 1 : Math.max(2, Math.round((2 + r2 * 3) * k * 0.8)); g.fillRect(x, y, s2, s2); } }
    if (head && P2) { A.part(g, 'glow', { z: 0.95 }); for (let i = 0; i < 4; i++) dot([head[0] + Math.sin(ph + i) * 2, head[1] + 3 + ((i * 5 + ph * 4) % 7)], i % 2 ? '#ffb040' : '#fff6d8'); } G.Sculpt.loose(g); // the white-hot face drips
    if (P2) { for (let i = 0; i < 7; i++) { const r2 = ((i * 37 + ph * 11) % 23) / 23; dot([cx - 34 + i * 13 + Math.sin(ph + i) * 2, by - 150 - r2 * 46 - bob], i % 2 ? '#ffb040' : '#f0701a'); } } // sparks rising off him
    else for (let i = 0; i < 3; i++) { const r2 = ((i * 37 + ph * 11) % 23) / 23; dot([cx - 20 + i * 18, by - 30 - r2 * 22], '#7a2a10'); }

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
  G.Turn.set(['vharzul', 'vharzul2'], { max: 80, armF: { under: 2 }, weaponF: { under: 1 } }); // (every part noted: js/turn.js; under: the far arm never lies over head or chest)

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
