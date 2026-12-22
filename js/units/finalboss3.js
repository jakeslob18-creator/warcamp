// ===== WARCAMP — Vexhara, the Chain Queen: one of the three final bosses of stage 3-3 =====
// A towering devil-queen of the burning river: crimson skin, a black iron crown fused with long swept-back horns, an iron
// corset and spiked pauldrons seamed with molten light, a skirt of hanging chains over armoured greaves, chains wound round
// her forearms and a barbed chain whip in her hand; more chains trail from her to the ground, ending in hooks. She hooks
// the far enemy and drags it to her feet, lashes the front rank, and calls up her bound (chain devils and lemures).
// When her army falls the victory box appears, and its "Continue to accolades" button is a trap: a rift of hellfire tears
// open across the top of the screen, two barbed chains whip down and hook the box's corners, her clawed hand comes down
// on its chained arm, clamps the box and crushes it like paper in her fist, then slams it down through the floor into a
// chasm of fire. She rises where she fell, breaking the chains that bound her: Vexhara Unchained (bigger, molten-cracked,
// a fan of burning chain wings, a crown of fire). Beating her a second time is the true victory.
//
// Registered with G.FinalBoss (js/finalboss.js): the shared controller does the bookkeeping (phase keys cqPhase / cqP1,
// the box snapshot, the rise and spawn timing); this file brings her own hand cinematic, her husk and her rising.
//   G.FinalBoss3 = { id, isFinal, army, army2, scene, revive, handSprite, armTile }
(() => {
  const A = G.Art, K = G.SCALE;
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});
  const ID = 'chain_queen', ID2 = 'chain_queen2', PK = 'cqPhase', P1K = 'cqP1';
  const FIRE = '#ff7a1a', HOT = '#ffa030', EMBER = '#ffd070', BRAND = '#ff4a10';
  const FBm = () => G.FinalBoss;
  const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
  const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);

  // ======================================================================================
  // UNIT DATA (hidden from shops and packs: only ever fought as the final boss)
  // ======================================================================================
  const U = {
    chain_queen: { name: 'Vexhara', race: 'Demons', cls: null, rarity: 'mythic', count: 1, hp: 1900, atk: 62, armor: 38,
      range: 40, speed: 26, aspd: 1.4, cost: 10, sprite: 'chainqueen', weapon: 'whip', big: true, rad: 22, poise: 380, foot: [7, 'boot'], body: 'biped',
      hidden: true, enemyOnly: true, dmgType: 'fire', resist: { fire: 0.75, frost: 0.5 }, passive: 'chain_queen', biomes: ['throne'],
      ability: { id: 'chain_queen_will', mana: 60, name: 'The Binding', desc: 'The Chain Queen of the burning river. Lashes with a barbed chain whip and, in turn: hooks the farthest enemy and drags it to her feet, stunned; sweeps the front rank with a burning chain; and calls up her bound (a chain devil, then lemures). Chains drag at whoever stands near her.' } },
    chain_queen2: { name: 'Vexhara Unchained', race: 'Demons', cls: null, rarity: 'mythic', count: 1, hp: 1500, atk: 70, armor: 42,
      range: 46, speed: 28, aspd: 1.25, cost: 10, sprite: 'chainqueen2', weapon: 'whip', big: true, rad: 25, poise: 560, foot: [8, 'boot'], body: 'biped',
      hidden: true, enemyOnly: true, dmgType: 'fire', resist: { fire: 1, frost: 0.6 }, passive: 'chain_queen2', biomes: ['throne'],
      ability: { id: 'chain_queen_doom', mana: 48, name: 'Unchained', desc: 'Her chains broken, she burns. In turn: Chain Storm (burning chains burst out all round her and haul everyone in), a Hellfire Brand under the thickest crowd, three hooks that drag the back line to her, and her greater bound. Her lashes splash wider and set her foes alight.' } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });
  const addFlavor = () => { const F = G.FLAVOR && G.FLAVOR.u; if (!F) return;
    if (!F.chain_queen) F.chain_queen = 'She keeps every champion who ever knelt to her. On a chain. Around her waist.';
    if (!F.chain_queen2) F.chain_queen2 = 'The chains were never holding her down. They were holding her back.'; };
  // her voice: low and slow for a queen, a growl under it and a breath of smoke over it, echoing
  const addVoice = () => { const V = G.Voice; if (V && V.cast && !V.cast.chainqueen)
    V.cast.chainqueen = { f: 138, rng: 2.5, cps: 6, w: ['sawtooth', 'triangle'], fm: 1.02, q: 6, rasp: 0.32, growl: 19, breath: 0.22, verb: 0.55, glide: -2, vib: 0.35, vol: 1.1, gap: 0.14, fall: 2.5 }; };
  if (typeof window !== 'undefined') window.addEventListener('load', () => { addFlavor(); addVoice(); });

  // ---- her chains (physics ropes, js/battle.js): the whip in her hand, the hooks she throws, the chains trailing from her ----
  const IRON_C = { out: '#140a0c', a: '#c4c8d4', b: '#5e5458' }, HOT_C = { out: '#3a0a04', a: '#ffe070', b: '#ff7a1a' };
  const WHIP1 = { kind: 'chain', len: 64, segs: 16, tip: 'hook', width: 2, tipScale: 1.6, lash: true, colors: IRON_C, hookC: '#eef0f6' };
  const WHIP2 = { kind: 'chain', len: 74, segs: 18, tip: 'hook', width: 3, tipScale: 1.9, lash: true, colors: HOT_C, hookC: '#fff4c0', glow: '#ff5a10', embers: 6 };
  const HOOK1 = Object.assign({}, WHIP1, { lash: false }), HOOK2 = Object.assign({}, WHIP2, { lash: false, embers: 10 });
  const TRAIL = { kind: 'chain', len: 46, segs: 10, tip: 'hook', width: 2, back: true, colors: { out: '#120a0c', a: '#8a8c96', b: '#4a4448' }, hookC: '#b8bcc6' };
  const TRAIL2 = { kind: 'chain', len: 36, segs: 8, tip: 'hook', width: 1, back: true, colors: { out: '#120a0c', a: '#8a8c96', b: '#4a4448' } };
  const STUB = { kind: 'chain', len: 15, segs: 4, width: 2, colors: HOT_C, glow: '#ff5a10', embers: 3 };

  // ======================================================================================
  // ABILITIES AND PASSIVES
  // ======================================================================================
  const stat = (api, t, type, dur, pw, src) => { if (t && t.alive && api.status) api.status(t, type, dur, pw, src); };
  const headY = (u) => u.y - (u.alt || 0) - (u.z || 0) - (u.spr ? u.spr.h : 20) * 0.6;
  const embers = (api, x, y, z, n, sp = 30) => { const Pp = api.B && api.B.parts; if (!Pp) return;
    for (let i = 0; i < n && Pp.length < 1400; i++) { const a = api.R() * 6.283; Pp.push({ k: 'p', x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 2, z: z + api.R() * 6, vx: Math.cos(a) * sp * api.R(), vy: Math.sin(a) * sp * 0.4 * api.R(), vz: 10 + api.R() * 34, life: 0.5 + api.R() * 0.6, c: api.R() < 0.3 ? EMBER : api.R() < 0.6 ? HOT : FIRE, s: api.R() < 0.3 ? 2 : 1, g: 0, fade: 1 }); } };
  const sparks = (api, x, y, z, n) => { const Pp = api.B && api.B.parts; if (!Pp) return;
    for (let i = 0; i < n && Pp.length < 1400; i++) { const a = api.R() * 6.283, v = 40 + api.R() * 70; Pp.push({ k: 'p', x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.4, vz: Math.sin(a) * v * 0.6 + 20, life: 0.16 + api.R() * 0.14, c: i % 2 ? '#fff6c0' : HOT, s: 1, g: 0, fade: 1 }); } };
  const handAt = (u) => { const x = u.x + u.face * 10, y = u.y - (u.alt || 0) - (u.spr ? u.spr.h : 60) * 0.56; return G.Motion && G.Motion.hand ? G.Motion.hand(u, x, y) : [x, y]; };
  const hookable = (api, v) => v && v.alive && !v.gone && !(v.invis > 0) && !v.swallowed && !v.held;
  // the farthest enemies in reach (the back line first: archers and casters count as farther)
  const farFoes = (api, u, n, maxD = 240) => api.enemies(u).filter((v) => hookable(api, v) && api.dist(u, v) < maxD && api.dist(u, v) > u.rad + (v.rad || 6) + 18)
    .map((v) => [v, api.dist(u, v) + (api.rngd(v) ? 80 : 0)]).sort((a, b) => b[1] - a[1]).slice(0, n).map((a) => a[0]);

  // a barbed hook flies out on its chain, bites, and drags the victim to her feet (the big are only stopped, not moved)
  function hookDrag(api, u, v, o) {
    if (!hookable(api, v)) return false;
    const spec = o.hot ? HOOK2 : HOOK1, heavy = !!(v.big || v.heavy), y0 = v.y;
    const tgtP = () => [v.x, v.y - (v.alt || 0) - (v.z || 0) - (v.spr ? v.spr.h * 0.5 : 8)];
    const bite = () => { if (!v.alive || !u.alive) return;
      api.damage(u, v, u.atk * u.ap * o.mul, { type: 'fire' });
      if (v.alive && !v.stunImm) v.stun = Math.max(v.stun || 0, heavy ? o.stun * 0.5 : o.stun);
      if (v.alive && o.hot) stat(api, v, 'burn', 2.5, u.atk * 0.08, u);
      const [tx, ty] = tgtP(); sparks(api, tx, v.y, v.y - ty, 8);
      api.text(v.x, headY(v) - 6, heavy ? 'HOOKED!' : 'DRAGGED!', '#ff9a6a', 1); api.S.play('clank'); };
    let bit = false;
    api.rope({ s: Object.assign({}, spec, { len: api.dist(u, v) * 1.1 + 12, segs: 18 }), u, life: 0.8, fade: 0.14, shrink: 0,
      ground: () => (v.alive ? v.y : y0) + 1, a: () => handAt(u),
      b: (fr) => { const t2 = fr.age;
        if (t2 < 0.16) { const [hx, hy] = handAt(u), [tx, ty] = tgtP(), q = t2 / 0.16; return [hx + (tx - hx) * q, hy + (ty - hy) * q - Math.sin(q * Math.PI) * 16]; }
        if (!bit) { bit = true; try { bite(); } catch (e) { /* the hook missed */ } }
        if (t2 < 0.5) { if (v.alive && !heavy && u.alive) { const sx = u.x + u.face * (u.rad + (v.rad || 6) + 4), sy = u.y + (v.y - u.y) * 0.35; v.x += (sx - v.x) * 0.2; v.y += (sy - v.y) * 0.2; } fr.shrink = 1.4; return tgtP(); }
        const [hx, hy] = handAt(u), [tx, ty] = tgtP(), q = Math.min(1, (t2 - 0.5) / 0.2); fr.shrink = 3; return [tx + (hx - tx) * q, ty + (hy - ty) * q]; } });
    api.S.play('whoosh');
    return true;
  }
  // Chain Lash: the chain sweeps an arc across her front, flinging the front rank back and slowing it
  function chainLash(api, u, o) {
    const R = o.r, f = u.face || 1, spec = Object.assign({}, o.hot ? HOOK2 : HOOK1, { len: R, segs: 14, g: 0, damp: 0.9 });
    const angAt = (el) => -o.arc + Math.min(1, el / 0.3) * 2 * o.arc;
    api.rope({ s: spec, u, life: 0.44, fade: 0.12, z: 14, ground: null, pull: 0.6,
      a: () => [u.x + f * 6, u.y], b: (fr) => { const a = angAt(fr.age); return [u.x + f * Math.cos(a) * R, u.y + Math.sin(a) * R * 0.55]; } });
    const hit = new Set();
    api.channel(u, 0.34, (api2, u2, dt, el) => {
      u.swing = 0.12; const a = angAt(el);
      for (const v of api.enemies(u)) {
        if (hit.has(v) || !v.alive || api.flying(v)) continue;
        const dx = (v.x - u.x) * f, dy = (v.y - u.y) / 0.55, d = Math.hypot(dx, dy); if (d > R + (v.rad || 6)) continue;
        const va = Math.atan2(dy, dx); if (va > a + 0.25 || va < -o.arc - 0.25) continue;
        hit.add(v); api.damage(u, v, u.atk * u.ap * o.mul, { type: 'fire', knock: 50 });
        if (v.alive) { api.buff(v, 'spd', 0.6, 2, u); if (o.hot) stat(api, v, 'burn', 2.5, u.atk * 0.08, u); }
      }
      if (api.R() < dt * 30) sparks(api, u.x + f * Math.cos(a) * R, u.y + Math.sin(a) * R * 0.55, 12, 1);
    });
    api.S.play('swish'); api.text(u.x, headY(u) - 18, 'CHAIN LASH', HOT, 1.05);
  }
  // her bound: a chain devil the first time (once per form), lemures (hellhounds when unchained) after
  function legion(api, u, P2) {
    const mine = api.B.units.filter((v) => v.alive && !v.gone && v.owner === u).length;
    if (mine >= (P2 ? 6 : 5)) return false;
    const list = [];
    if (!u._devil && G.UNITS.chain_devil) { u._devil = true; list.push(['chain_devil', P2 ? 3 : 2]); }
    const fod = P2 && G.UNITS.hellhound ? 'hellhound' : 'lemure';
    if (G.UNITS[fod]) for (let i = 0; i < 2; i++) list.push([fod, 2]);
    if (!list.length) return false;
    list.forEach(([id, tier], i) => {
      const x = u.x + u.face * (u.rad + 22 + (i % 2) * 14), y = u.y + (i - (list.length - 1) / 2) * 26;
      const m = api.summon(u, id, tier, x, y, {}); if (!m) return;
      api.FX.ring(x, y, 14, FIRE); api.FX.dust(x, y, 6); embers(api, x, y, 2, 8, 30); if (api.T && api.T.crater) api.T.crater(x, y, 4);
    });
    api.text(u.x, headY(u) - 20, 'TO ME, MY BOUND!', HOT, 1.25); api.S.play('roar'); api.FX.ring(u.x, u.y, 70, BRAND);
    return true;
  }
  // Chain Storm (Unchained): burning chains burst out all round her, then haul everyone they caught back in
  function chainStorm(api, u) {
    const R = 104, n = 7, spec = Object.assign({}, HOOK2, { len: R, segs: 14, g: 0, damp: 0.88 }), a0 = api.R() * 6.283;
    for (let k = 0; k < n; k++) { const a = a0 + (k * 6.283) / n;
      api.rope({ s: spec, u, life: 0.72, fade: 0.2, z: 12, ground: null, pull: 0.7, a: () => [u.x, u.y],
        b: (fr) => { const q = fr.age < 0.2 ? fr.age / 0.2 : fr.age < 0.4 ? 1 : Math.max(0.05, 1 - (fr.age - 0.4) / 0.25); return [u.x + Math.cos(a) * R * q, u.y + Math.sin(a) * R * 0.55 * q]; } }); }
    for (const v of api.enemies(u)) {
      if (!v.alive || api.flying(v)) continue;
      const dx = v.x - u.x, dy = (v.y - u.y) / 0.55, d = Math.hypot(dx, dy); if (d > R + (v.rad || 6)) continue;
      api.damage(u, v, u.atk * u.ap * 0.95, { type: 'fire' });
      if (!v.alive) continue; stat(api, v, 'burn', 3, u.atk * 0.08, u);
      if (!v.big && !v.stunImm) { const dd = Math.hypot(v.x - u.x, v.y - u.y) || 1; v.vx = ((u.x - v.x) / dd) * 90; v.vy = ((u.y - v.y) / dd) * 40; }
    }
    api.FX.ring(u.x, u.y, R, BRAND); api.FX.ring(u.x, u.y, R * 0.6, HOT); embers(api, u.x, u.y, 6, 24, 90);
    api.text(u.x, headY(u) - 22, 'CHAIN STORM', HOT, 1.3); api.S.play('boom'); api.S.play('swish'); api.B.shake = Math.max(api.B.shake || 0, 7);
  }
  // Hellfire Brand (Unchained): a burning sigil opens under the thickest crowd of her foes, then erupts
  function brand(api, u) {
    const foes = api.enemies(u).filter((v) => v.alive && !v.gone); if (!foes.length) return;
    let best = foes[0], bn = -1;
    for (const v of foes) { const n = foes.filter((w) => Math.hypot(w.x - v.x, w.y - v.y) < 44).length; if (n > bn) { bn = n; best = v; } }
    const x = best.x, y = best.y, r = 46, B = api.B; let t = 0, done = false;
    api.FX.ring(x, y, r, BRAND); api.text(x, y - 34, 'HELLFIRE BRAND', HOT, 1.2); api.S.play('sizzle');
    (B.tickers || (B.tickers = [])).push((dt) => {
      t += dt;
      if (t < 0.6) { if (api.R() < dt * 10) api.FX.ring(x, y, r * (0.45 + t * 0.9), api.R() < 0.5 ? BRAND : HOT); if (api.R() < dt * 40) { const a = api.R() * 6.283, rr = r * Math.sqrt(api.R()); api.FX.fireBit(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.5, 1, 1); } return true; }
      if (!done) { done = true; api.FX.explosion(x, y, r * 0.8);
        for (const v of api.enemies(u)) { if (!v.alive || api.flying(v) || Math.hypot(v.x - x, (v.y - y) / 0.6) > r + (v.rad || 6)) continue;
          api.damage(u.alive ? u : null, v, u.atk * u.ap * 1.5, { type: 'fire', knock: 30 }); stat(api, v, 'burn', 3, u.atk * 0.1, u); }
        if (api.T && api.T.ignite) api.T.ignite(x, y, r * 0.6, 0.8);
        api.S.play('boom'); B.shake = Math.max(B.shake || 0, 8); }
      return false;
    });
  }
  // three hooks, one after another, at the three farthest of her foes
  function tripleHook(api, u) {
    const L = farFoes(api, u, 3, 260); if (!L.length) return false;
    const B = api.B; let t = 0, i = 0;
    (B.tickers || (B.tickers = [])).push((dt) => { t += dt; while (i < L.length && t >= i * 0.14) { if (u.alive) hookDrag(api, u, L[i], { mul: 1.3, stun: 0.8, hot: true }); i++; } return i < L.length; });
    api.text(u.x, headY(u) - 22, 'KNEEL!', HOT, 1.3);
    return true;
  }
  // Vexhara: hook & drag → chain lash → her bound (a lash instead while enough of them stand)
  AB.chain_queen_will = (api, u, t) => {
    const step = (u._wc = ((u._wc || 0) + 1) % 3);
    u.swing = 0.5;
    if (step === 1) { const v = farFoes(api, u, 1)[0]; if (v && hookDrag(api, u, v, { mul: 1.8, stun: 1.1 })) api.text(u.x, headY(u) - 20, 'COME HERE.', HOT, 1.1); else chainLash(api, u, { r: 78, mul: 1.35, arc: 1.1 }); }
    else if (step === 2) chainLash(api, u, { r: 78, mul: 1.35, arc: 1.1 });
    else if (!legion(api, u, false)) chainLash(api, u, { r: 78, mul: 1.35, arc: 1.1 });
  };
  // Unchained: chain storm → hellfire brand → three hooks → her greater bound (a storm instead while enough stand)
  AB.chain_queen_doom = (api, u, t) => {
    const step = (u._wc = ((u._wc || 0) + 1) % 4);
    u.swing = 0.5;
    if (step === 1) chainStorm(api, u);
    else if (step === 2) brand(api, u);
    else if (step === 3) { if (!tripleHook(api, u)) chainLash(api, u, { r: 88, mul: 1.5, arc: 1.2, hot: true }); }
    else if (!legion(api, u, true)) chainStorm(api, u);
  };

  // her chains drag at whoever stands near her (a slow; the unchained form's also burn)
  const aura = (api, u, dt, r, slow, burn, hot) => {
    u._auraT = (u._auraT || 0) - dt;
    if (api.R() < dt * (hot ? 14 : 5)) { const a = api.R() * 6.283; embers(api, u.x + Math.cos(a) * u.rad * 0.8, u.y + Math.sin(a) * 4, api.R() * (u.spr ? u.spr.h : 60) * (hot ? 0.8 : 0.25), 1, 12); }
    if (u._auraT > 0) return; u._auraT = 0.5;
    for (const v of api.enemies(u)) if (v.alive && !api.flying(v) && api.dist(u, v) < r + (v.rad || 6)) {
      api.buff(v, 'spd', slow, 0.7, u);
      if (burn) api.damage(u, v, u.atk * burn, { type: 'fire', dot: true });
    }
  };
  // the lash lands in a spray of burning links that knocks back whoever stands next to the target
  const cleave = (api, u, t, r, mul, hot) => { if (!t) return; const x = t.x, y = t.y;
    for (const v of api.enemies(u)) if (v !== t && v.alive && !api.flying(v) && Math.hypot(v.x - x, v.y - y) < r + (v.rad || 6)) {
      api.damage(u, v, u.atk * u.ap * mul, { type: 'fire', knock: 24 }); if (hot && v.alive) stat(api, v, 'burn', 2, u.atk * 0.06, u); }
    if (api.R() < 0.6) sparks(api, x, y, 8, 4); };
  PS.chain_queen = {
    onStart(api, u) { u.stunImm = true; u._wc = 0; },
    onTick(api, u, dt) { aura(api, u, dt, 46, 0.75, 0, false); },
    onHit(api, u, t) { cleave(api, u, t, 22, 0.35, false); },
    onDeath(api, u) { // she doesn't die: she falls to her knees, and the chains of the pit close over her, until...
      const B = api.B; B.finalFall = { x: u.x, y: u.y, face: u.face, t: 0, spr: u.spr, tick: 0, id: ID };
      api.FX.ring(u.x, u.y, 60, FIRE); embers(api, u.x, u.y, (u.spr ? u.spr.h : 60) * 0.5, 30, 70); api.FX.dust(u.x, u.y, 30);
      api.text(u.x, headY(u) - 24, 'VEXHARA FALLS...', '#ffd8b0', 1.4); api.S.play('roar'); B.shake = Math.max(B.shake || 0, 10);
      return 'vanish';
    },
  };
  PS.chain_queen2 = {
    onStart(api, u) { u.stunImm = true; u._wc = 0; },
    onTick(api, u, dt) { aura(api, u, dt, 58, 0.65, 0.06, true); },
    onHit(api, u, t) { cleave(api, u, t, 30, 0.5, true); },
    onDeath(api, u) { // the true death: her chains go slack and the fire in her goes out in one last burst
      api.FX.ring(u.x, u.y, 90, FIRE); api.FX.ring(u.x, u.y, 60, BRAND); embers(api, u.x, u.y, (u.spr ? u.spr.h : 60) * 0.5, 50, 110); api.FX.explosion(u.x, u.y, 40);
      api.text(u.x, headY(u) - 26, 'VEXHARA IS DESTROYED', '#ffffff', 1.6); api.S.play('boom'); api.B.shake = Math.max(api.B.shake || 0, 14);
      return false;
    },
  };

  // ======================================================================================
  // ART: the Chain Queen (and her unchained form), depth-buffered volumes through G.FinalBoss.vol (as Orcus's): every
  // part is a capsule or an ellipsoid with a depth and a normal; the shading pass picks each pixel's tone from the light,
  // the material and a texture in the part's own coordinates (chain links run along the capsule, horn ridges round it).
  // Materials: 1 skin, 2 horn, 3 iron, 4 claw, 5 baked colour (cloth, fire webbing), 6 hair, 7 chain
  // ======================================================================================
  const hexA = (h) => A.hex(h);
  const SK1 = ['#1a0406', '#2c070a', '#420b10', '#5a1016', '#74161e', '#8e2228', '#a8343a', '#c4504e'].map(hexA);
  const SK2 = ['#120304', '#200508', '#32080c', '#460c10', '#5e1216', '#781a1e', '#94282a', '#b03c38'].map(hexA);
  const IR = ['#08080a', '#121216', '#1c1c22', '#2a2a32', '#3a3a44', '#50505c', '#6c6c7a', '#a4a4b4'].map(hexA);
  const HN = ['#0c0907', '#1a140f', '#2a2018', '#3c2f24', '#524234', '#6c5946', '#8c765e'].map(hexA);
  const HR = ['#030303', '#08080a', '#0e0e12', '#16161c', '#202028', '#2c2c36', '#3e3e4c'].map(hexA);
  const GD = ['#2a1806', '#4a2e0c', '#6e4a16', '#94681e', '#b88a2c', '#dcb04a', '#f4d880'].map(hexA);
  const CL = ['#040303', '#0b0909', '#161212', '#241e1e'].map(hexA);
  const MOL = ['#3a0a00', '#8a2200', '#e05a10', '#ffa030', '#fff0b0'].map(hexA);
  const CLOTH = ['#0c0306', '#16050b', '#220810', '#300c16', '#40101c', '#541626'].map(hexA);
  const frame = (c, k, ax, ay, h, fx, fy, fr) => ({ c, ax: ax * k, ay: ay * k, h: h * k, face: { x: fx * k, y: fy * k, r: fr * k } });
  // where the body bends, for the ragdoll (js/ragdoll.js): drawing units -> canvas pixels relative to the feet anchor ([x, y] a point, numbers lengths)
  const withJ = (fr, k, ax, ay, J) => { const o = {}; for (const key in J) { const v = J[key];
    const seg = (q) => [(q[0] - ax) * k, (q[1] - ay) * k, (q[2] - ax) * k, (q[3] - ay) * k, (q[4] || 1) * k]; // ([[x0, y0, x1, y1, w], ...]: extra bones, headX / bodyX)
    o[key] = Array.isArray(v) ? (v[0] && v[0].segs ? v.map((w) => ({ at: [(w.at[0] - ax) * k, (w.at[1] - ay) * k], near: w.near, segs: w.segs.map(seg) })) : Array.isArray(v[0]) ? v.map(seg) : [(v[0] - ax) * k, (v[1] - ay) * k]) : typeof v === 'number' ? v * k : v; }
    fr.joints = o; return fr; };

  function queenArt(pose, tier, P2) {
    const FB = FBm(), key = P2 ? 'chainqueen2' : 'chainqueen';
    const SZ = (P2 ? 0.54 : 0.48) * G.artScale(key, tier), k = K * SZ, W = 300, H = 262, PW = Math.ceil(W * k), PH = Math.ceil(H * k), N = PW * PH;
    const ph = pose.walk || 0, atk = pose.atk || 0, sw = Math.sin((ph * Math.PI) / 2), cwk = Math.cos((ph * Math.PI) / 2), noWhip = !!pose.unarmed;
    const cx = 160, by = 256, bob = Math.abs(cwk) * 1.4;
    const lean = atk === 1 ? -7 : atk === 2 ? 8 : 1.5;
    const T0 = (x, y) => [cx + x + lean * (-y / 100), by + y - bob];
    const V = FB.vol(PW, PH, k), cap = V.cap, ell = V.ell;
    const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const MC = new Uint8Array(N * 3), BK = new Uint8Array(N); // baked colours (material 5) and what they are (1 cloth, 2 fire webbing)
    const H1 = FB.hashN, VN = FB.vnoise;

    // ---------------- skeleton ----------------
    // legs: hip, knee, ankle, the pointed toe, and the spike of a stiletto heel
    const legPose = (s) => { const fx = 3 + s * 17; return [[s * 2.5, -79], [fx * 0.45 + 6, -44], [fx, -10], [fx + 12, -1.5], [fx - 4, -0.5]]; };
    const sN = atk ? 0.45 : 0.25 + sw * 0.7, sF = atk ? -0.45 : -0.25 - sw * 0.7;
    const LG = { near: legPose(sN).map(([x, y]) => T0(x, y)), far: legPose(sF).map(([x, y], i) => { const p = T0(x, y); p[0] -= [4, 4, 3, 3, 3][i]; return p; }) };
    const NS = T0(8, -121), FS = T0(-4, -122);
    const [NE, NH] = atk === 1 ? [T0(0, -140), T0(-12, -152)] : atk === 2 ? [T0(26, -116), T0(46, -108)] : [T0(15 + sw * 1.5, -100), T0(24 + sw * 2.5, -86)];
    const [FE, FH] = atk === 1 ? [T0(12, -104), T0(24, -100)] : atk === 2 ? [T0(-14, -106), T0(-22, -96)] : [T0(-9 - sw * 1.5, -101), T0(-6 - sw * 3, -85)];
    const HD = [cx + 9 + lean * 1.4, by - 141 - bob], Hp = (x, y) => [HD[0] + x, HD[1] + y];
    const [cv, g] = A.canvas(PW, PH); g.imageSmoothingEnabled = false;
    const bake = (draw, z, test, kind = 2) => { // a 2D shape written into the depth buffer with its own colours (material 5)
      const [nc, ng] = A.canvas(PW, PH); draw(ng); const md = ng.getImageData(0, 0, PW, PH).data, zz = z * k, part = ++V.n;
      for (let i = 0; i < N; i++) if (md[i * 4 + 3] > 110 && zz > V.DEP[i] && (!test || test(i % PW, (i / PW) | 0, md, i))) {
        V.put(i, zz, 0, 0, 1, 0, 0, 5, part, 0); MC[i * 3] = md[i * 4]; MC[i * 3 + 1] = md[i * 4 + 1]; MC[i * 3 + 2] = md[i * 4 + 2]; BK[i] = kind; }
      return part; };
    const polyFill = (ng, pts, col) => { ng.fillStyle = col; ng.beginPath(); pts.map(P2px).forEach(([x, y], j) => (j ? ng.lineTo(x, y) : ng.moveTo(x, y))); ng.closePath(); ng.fill(); };
    const P2px = (p) => [p[0] * k, p[1] * k];

    // ---------------- the unchained form's wings: a fan of burning chains from her back, fire webbed between them ----------------
    const wingTips = [], wingSegs = []; // (wingSegs: the spokes, for the ragdoll: they hang from her body)
    if (P2) {
      const J = T0(-8, -121), A0 = [-1.36, -1.7, -2.04, -2.38, -2.72, -3.06], LW = [70, 84, 92, 90, 80, 64], mid = -2.21;
      const spread = atk === 1 ? 1.12 : atk === 2 ? 0.9 : 1 + sw * 0.02, shift = atk === 2 ? 0.16 : atk === 1 ? -0.06 : sw * 0.03;
      const spokes = A0.map((a0, i) => { const a = mid + (a0 - mid) * spread + shift, dx = Math.cos(a), dy = Math.sin(a), nx = dy, ny = -dx;
        const pt = (t) => [J[0] + dx * LW[i] * t + nx * 7 * Math.sin(Math.PI * t), J[1] + dy * LW[i] * t + ny * 7 * Math.sin(Math.PI * t)];
        return { a, pt }; });
      // the webbing: flame-coloured sheets between the spokes, ragged at the outer edge
      bake((ng) => {
        for (let i = 0; i < spokes.length - 1; i++) {
          const s0 = spokes[i], s1 = spokes[i + 1], o0 = s0.pt(0.9), o1 = s1.pt(0.9), mo = lerp2(lerp2(o0, o1, 0.5), J, 0.22);
          const poly = [s0.pt(0.2), s0.pt(0.55), o0, mo, o1, s1.pt(0.55), s1.pt(0.2)].map(P2px);
          const gr = ng.createRadialGradient(J[0] * k, J[1] * k, 4 * k, J[0] * k, J[1] * k, 92 * k);
          gr.addColorStop(0, '#2a0402'); gr.addColorStop(0.35, '#7a1404'); gr.addColorStop(0.7, '#d0400a'); gr.addColorStop(0.92, '#ffa030'); gr.addColorStop(1, '#ffe08a');
          ng.fillStyle = gr; ng.beginPath(); poly.forEach(([x, y], j) => (j ? ng.lineTo(x, y) : ng.moveTo(x, y))); ng.closePath(); ng.fill();
        } }, -34, (x, y) => { const d = Math.hypot(x / k - J[0], y / k - J[1]) / 92; return d < 0.55 || VN(x * 0.22, y * 0.22, 5) > (d - 0.55) * 1.9; });
      // the spokes: chains glowing orange-hot (material 7 burns in this form), hooks at their tips
      spokes.forEach((s) => { for (let j = 0; j < 3; j++) { const a = s.pt(j / 3), b = s.pt((j + 1) / 3); wingSegs.push([a[0], a[1], b[0], b[1], j === 2 ? 4.5 : 3]); } });
      spokes.forEach((s, i) => { for (let j = 0; j < 9; j++) cap(s.pt(j / 9), s.pt((j + 1) / 9), 2.3 - j * 0.09, 2.3 - (j + 1) * 0.09, -28 + (i % 2), 7, 0.06); wingTips.push([s.pt(1), s.a]); });
    }

    // ---------------- volumes ----------------
    // hair: a black mane with a red sheen, swept back from the crown and down between her shoulders in two locks
    const hs = Math.sin(ph * 1.57 + 0.6) * 2.2 + (atk === 1 ? -3 : atk === 2 ? 4 : 0);
    const hairPts = [Hp(-5, -4), Hp(-11, 3), T0(-18 + hs * 0.3, -117), T0(-23 + hs * 0.6, -105), T0(-27 + hs, -95), T0(-30 + hs * 1.3, -88)], hairR = [7, 6.2, 5, 3.6, 2.2, 0.8];
    for (let i = 0; i < hairPts.length - 1; i++) cap(hairPts[i], hairPts[i + 1], hairR[i], hairR[i + 1], -5 - i, 6, 0.04);
    cap(Hp(-8, 1), T0(-14 + hs * 0.4, -110), 4, 1.6, -10, 6, 0.22); cap(T0(-14 + hs * 0.4, -110), T0(-17 + hs * 0.7, -99), 1.6, 0.5, -10, 6, 0.22); // a second lock behind
    // far arm (behind the body): spiked pauldron, a bare arm, the chain-wound forearm, the clawed hand
    ell(FS, 7, 6, -0.3, -16, 3, 0.36); for (const [a, b] of [[[-2, -4], [-5, -14]], [[3, -5], [3, -15]]]) cap([FS[0] + a[0], FS[1] + a[1]], [FS[0] + b[0], FS[1] + b[1]], 1.7, 0.3, -15, 3, 0.36);
    cap(FS, FE, 4, 3.4, -20, 1, 0.34); const farFore = cap(FE, FH, 3.4, 2.7, -19, 7, 0.34); ell(FH, 3.1, 2.9, 0, -18, 1, 0.36);
    for (let i = 0; i < 3; i++) cap([FH[0] - 1.6 + i * 1.6, FH[1] + 1.6], [FH[0] - 1.2 + i * 1.8, FH[1] + 5], 0.8, 0.2, -17, 4, 0.3);
    // legs: far (set back, darker; mostly behind the train), then near (out through the slit of her skirt)
    const leg = (L, z, dk) => { const [h0, k0, an, toe, heel] = L;
      cap(h0, k0, 6.8, 5, z, 1, dk); cap(k0, an, 4.7, 3.2, z + 1, 3, dk); ell(k0, 5, 4.4, 0, z + 2, 3, dk);
      cap([k0[0] + 3, k0[1] - 1], [k0[0] + 8.5, k0[1] - 4.5], 1.6, 0.3, z + 3, 3, dk);   // the knee spike
      cap([k0[0] - 2, k0[1] - 6], [k0[0] + 4, k0[1] - 6.5], 1.1, 1.1, z + 4, 8, dk);      // a gold band above the knee
      ell(an, 3.5, 3.3, 0, z + 2, 3, dk); cap(an, toe, 3.3, 1.1, z + 1, 3, dk);           // ankle, the pointed sabaton
      cap([an[0] - 2, an[1] + 1.5], heel, 1.5, 0.6, z, 3, dk); };                          // the heel spike
    leg(LG.far, -12, 0.3); leg(LG.near, 10, 0);
    // the train: a long skirt of dark cloth flaring back from her hips to the ground, slit open at the front
    const tr = sw * 2 + (atk === 1 ? -2 : atk === 2 ? 3 : 0);
    bake((ng) => polyFill(ng, [T0(11, -84), T0(-13, -85), T0(-18, -74), T0(-22, -54), T0(-27 + tr * 0.5, -30), T0(-35 + tr, -8), T0(-42 + tr, -1), T0(-33 + tr, -3), T0(-27 + tr, -1), T0(-19, -4), T0(-12, -2), T0(-6, -9), T0(-2, -24), T0(2, -44), T0(6, -62), T0(9, -76)], '#300c16'), -2, null, 1);
    // the body: hips, a narrow iron-corseted waist, a breastplate; bare crimson shoulders, collarbones and back
    ell(T0(0, -80), 12, 9.5, 0.05, 0, 1, 0.05);
    const corsetP = cap(T0(1, -84), T0(3, -102), 7.4, 8.6, 2, 3, 0);
    const chestP = ell(T0(3, -111), 10, 9.5, -0.15, 1, 3, 0, 9);
    const bustP = ell(T0(10, -111.5), 6, 5.6, 0, 6, 3, 0, 6);
    ell(T0(-5, -108), 7, 10, 0.15, -1, 3, 0.06);
    ell(T0(-4, -120), 8, 6, -0.1, 0, 1, 0.04);                                               // shoulder blades
    ell(T0(4, -121), 8.5, 5.5, -0.2, 3, 1);                                                  // collarbones, upper chest
    cap(T0(5, -124), HD, 4, 3.6, 2, 1);                                                      // neck
    // the hip wrap over the top of the train (a pointed peplum), an iron belt with a gold ring buckle, and her chains:
    // two swags looped round her hips, hooks hanging from them
    bake((ng) => polyFill(ng, [T0(12, -85), T0(-14, -86), T0(-19, -76), T0(-17, -68), T0(-11, -71), T0(-6, -64), T0(-1, -70), T0(4, -66), T0(8, -73), T0(13, -76)], '#300c16'), 19, null, 1);
    cap(T0(-14, -85), T0(13, -84), 2.6, 2.6, 20, 3, 0);
    const buckleP = ell(T0(5, -84), 3.4, 3.4, 0, 22, 8, 0);
    const swag = (x0, x1, y0, droop, z) => { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(T0(x0 + (x1 - x0) * t + Math.sin(ph * 1.57 + t * 3) * 0.6, y0 + droop * Math.sin(Math.PI * t))); }
      for (let i = 0; i < 8; i++) cap(pts[i], pts[i + 1], 1.3, 1.3, z, 7, 0); return pts; };
    const sw1 = swag(11, -14, -82, 9, 21), sw2 = swag(11, -15, -81, 17, 22);
    const skirtEnds = [];
    for (const [pts, j, L] of [[sw2, 3, 10], [sw2, 6, 14], [sw1, 5, 8]]) { const p0 = pts[j], p1 = [p0[0] + Math.sin(ph * 1.57 + j) * 1.2, p0[1] + L]; cap(p0, p1, 1.2, 1.1, 23, 7, 0); skirtEnds.push(p1); }
    if (!P2) cap(T0(-7, -120), T0(12, -86), 1.6, 1.6, 13, 7, 0);                             // a chain bound across her body (broken when unchained)
    // the head: a narrow skull, high cheekbones, a sharp nose and chin, a long pointed ear
    ell(HD, 8.4, 9.8, 0, 4, 1);
    cap(Hp(1, 4), Hp(6.8, 8), 4.6, 2, 5, 1); ell(Hp(7, 7.6), 2, 2, 0, 6, 1);
    cap(Hp(7, -0.8), Hp(9.6, 2.2), 1.3, 0.7, 8, 1); ell(Hp(4.2, 2), 3, 2.4, 0, 8, 1);
    cap(Hp(2, -3.6), Hp(7.8, -2.6), 1.5, 1.1, 8, 1);                                         // brow
    ell(Hp(-3, -3.5), 8.4, 8, 0, 2, 6, 0);                                                   // the hair over her skull
    cap(Hp(-2.5, 0), Hp(-10.5, -6), 1.9, 0.3, 7, 1, 0.05);                                   // ear
    // horns: thick at the root, ridged, sweeping back from the brow in a crescent and curling up at the tips
    const horn = (ox, oy, z, dk, L, sc) => { const n = 22, pts = []; let x = HD[0] + ox, y = HD[1] + oy, a = -1.62;
      for (let i = 0; i <= n; i++) { pts.push([x, y]); const t = i / n; a += t < 0.55 ? -0.092 : 0.062; x += (Math.cos(a) * L) / n; y += (Math.sin(a) * L) / n; }
      for (let i = 0; i < n; i++) cap(pts[i], pts[i + 1], (4.2 - (i / n) * 3.6) * sc, (4.2 - ((i + 1) / n) * 3.6) * sc, z + (i / n) * 2, 2, dk);
      return pts; };
    const hornFar = horn(-1.5, -8, -1, 0.38, P2 ? 42 : 37, P2 ? 1.08 : 1);
    const hornPts = horn(1, -7, 8, 0, P2 ? 47 : 41, P2 ? 1.15 : 1);
    // the crown: a gold band round the brow, black iron spikes rising from it (taller, and burning, when unchained)
    const crownP = cap(Hp(-6, -6), Hp(6.5, -6.6), 1.5, 1.5, 11, 8, 0);
    const spikeTips = [];
    for (const [ox, a, L] of [[-4.5, -1.95, 8], [-1, -1.72, 12], [2.6, -1.55, 10], [5.6, -1.35, 7]]) { const L2 = P2 ? L * 1.45 : L, b0 = Hp(ox, -7), b1 = [b0[0] + Math.cos(a) * L2, b0[1] + Math.sin(a) * L2];
      cap(b0, b1, 1.4, 0.3, 11, 3, 0); spikeTips.push(b1); }
    // near arm in front: the spiked pauldron (gold-rimmed), a bare arm, the chain-wound forearm, the clawed hand on the whip
    const pauldP = ell(NS, 9, 6.8, -0.35, 24, 3, 0, 6);
    for (const [a, b] of [[[-3, -4], [-8, -17]], [[2, -5], [1, -19]], [[6, -3], [12, -13]]]) cap([NS[0] + a[0], NS[1] + a[1]], [NS[0] + b[0], NS[1] + b[1]], 2, 0.3, 26, 3, 0);
    cap(NS, NE, 4.1, 3.5, 22, 1); const nearFore = cap(NE, NH, 3.5, 2.7, 23, 7); ell(NH, 3.2, 2.9, 0, 24, 1);
    const hd = Math.atan2(NH[1] - NE[1], NH[0] - NE[0]);
    for (let i = 0; i < 3; i++) { const o = (i - 1) * 1.7; cap([NH[0] + Math.cos(hd) * 2 - Math.sin(hd) * o, NH[1] + Math.sin(hd) * 2 + Math.cos(hd) * o], [NH[0] + Math.cos(hd) * 5.5 - Math.sin(hd) * o * 1.2 + 1, NH[1] + Math.sin(hd) * 5.5 + Math.cos(hd) * o * 1.2 + 1.5], 0.85, 0.2, 25, 4, 0); }
    const wristN = lerp2(NE, NH, 0.82), wristF = lerp2(FE, FH, 0.82);
    if (P2) { ell(wristN, 3.9, 3.6, 0, 25, 3, 0); ell(wristF, 3.5, 3.2, 0, -17, 3, 0.36); } // the broken shackles
    const trimParts = new Set([pauldP, bustP, chestP]), wrapParts = new Set([farFore, nearFore]);

    // ---------------- shade ----------------
    const SK = P2 ? SK2 : SK1, core = T0(4, -104), coreP = [core[0] * k, core[1] * k], CELL = 5.4 * k * 1.9;
    const seamParts = new Set([corsetP, chestP]);
    const img = g.getImageData(0, 0, PW, PH);
    V.shade(img, (i, x, y, b, m) => {
      const pu = V.Uc[i] / k, pv = V.Vc[i] / k, part = V.PART[i], nz = V.NZ[i];
      b += 0.12 * Math.pow(1 - nz, 2) * Math.max(0, -V.NX[i] * 0.3 + V.NY[i]); // hellfire bounce light from below
      if (m === 1) {
        b += (VN(pu * 0.25 + part * 3.1, pv * 0.25, 7) - 0.5) * 0.12;
        let col = SK[Math.max(0, Math.min(7, Math.floor(b * 8)))];
        if (P2) { // her unchained skin is cracked through, the cracks running molten
          const cu = V.Uc[i] / CELL, cvv = V.Vc[i] / CELL + part * 13.7, gu = Math.floor(cu), gv = Math.floor(cvv);
          let f1 = 9, f2 = 9, id1 = 0, id2 = 0;
          for (let j = -1; j <= 1; j++) for (let q = -1; q <= 1; q++) { const gx = gu + j, gy = gv + q, fx = gx + H1(gx, gy, 1), fy = gy + H1(gx, gy, 2), d = Math.hypot(cu - fx, cvv - fy);
            if (d < f1) { f2 = f1; id2 = id1; f1 = d; id1 = gx * 7919 + gy; } else if (d < f2) { f2 = d; id2 = gx * 7919 + gy; } }
          const edge = f2 - f1, heat = Math.max(0, 1 - Math.hypot(x - coreP[0], y - coreP[1]) / (40 * k));
          const seam = H1(Math.min(id1, id2), Math.max(id1, id2), 5) < 0.2 + heat * 0.5 && V.DARK[i] < 0.3;
          if (edge < 0.06 && seam) col = edge < 0.028 ? MOL[3 + (heat > 0.6 ? 1 : 0)] : MOL[2];
          else if (edge < 0.11 && seam) col = edge < 0.085 ? MOL[1] : MOL[0];
        }
        return col;
      }
      if (m === 2) { // obsidian horn with growth ridges, a red sheen on the lit side
        const ring = pu % 2.6 < 0.7; let col = HN[Math.max(0, Math.min(6, Math.floor(b * 7) - (ring ? 1 : 0)))];
        if (P2 && ring && b > 0.55 && H1(x, y, 9) < 0.14) col = MOL[1];
        return col;
      }
      if (m === 3) { // blackened iron: hard highlights, gold-rimmed edges, molten seams laced across the corset, rivets
        if (trimParts.has(part) && nz < 0.3 && V.DARK[i] < 0.2) return GD[Math.max(0, Math.min(6, Math.floor(b * 7) + 1))];
        if (seamParts.has(part) && Math.abs(((pv + 60) % 6.2) - 3.1) < 0.45 && nz > 0.25) return P2 ? MOL[3] : MOL[1];
        if (seamParts.has(part) && Math.abs(((pu + 40) % 7) - 3.5) < 0.4 && Math.abs(((pv + 60) % 6.2) - 3.1) < 1.4 && nz > 0.3) return P2 ? MOL[2] : MOL[0];
        let ri = Math.max(0, Math.min(6, Math.floor(b * 7)));
        if (b > 0.86 && nz > 0.5) ri = 7;
        return IR[ri];
      }
      if (m === 4) return CL[Math.max(0, Math.min(3, Math.floor(b * 4)))];
      if (m === 8) { let ri = Math.max(0, Math.min(6, Math.floor(b * 7))); if (b > 0.85 && nz > 0.55) ri = 6; return GD[ri]; } // gold
      if (m === 5) { // baked: the cloth hangs in folds from her hips and darkens to a ragged hem; the fire webbing flickers
        if (BK[i] === 1) { const hx = (cx + 0) * k, hy = (by - 84) * k, ang = Math.atan2(x - hx, y - hy), dd = Math.hypot(x - hx, y - hy) / k;
          const fold = Math.sin(ang * 26 + Math.sin(dd * 0.08) * 1.5), hem = clamp01((dd - 60) / 30), lift = (x - hx) / k > 4 ? 0.6 : 0;
          let ri = Math.round(2.2 + fold * 1.5 - hem * 1.3 + lift + (H1(x, y, 3) - 0.5) * 0.6);
          if (P2 && hem > 0.55 && H1(x >> 1, y >> 1, 11) < (hem - 0.55) * 1.6) return MOL[(H1(x, y, 12) * 3) | 0];
          return CLOTH[Math.max(0, Math.min(5, ri))]; }
        const r0 = MC[i * 3], g0 = MC[i * 3 + 1], b0 = MC[i * 3 + 2], fl = (VN(x * 0.3, y * 0.3 + ph * 2, 8) - 0.5) * 0.5;
        return [Math.min(255, r0 * (1 + fl)), Math.min(255, g0 * (1 + fl * 1.4)), Math.min(255, b0 * (1 + fl))];
      }
      if (m === 6) { // hair: fine strands running down the lock, a cold violet sheen where the light catches
        const strand = Math.floor(V.Vc[i] / (0.9 * k)), hv = H1(strand, part, 3), along = (pu + hv * 9) % 5;
        let ri = Math.max(0, Math.min(6, Math.floor((b + (hv - 0.5) * 0.3) * 7)));
        if (along < 0.8) ri = Math.max(0, ri - 2); else if (along > 4.3 && b > 0.5) ri = Math.min(6, ri + 1);
        return HR[ri];
      }
      if (m === 7) { // chain: links alternate side-on (a bar) and face-on (a ring with its hole), each with a gap
        if (wrapParts.has(part) && (pu + pv * 0.45 + 40) % 4.4 > 2.1) return SK[Math.max(0, Math.min(7, Math.floor((b - V.DARK[i] * 0) * 8)))]; // her bare arm between the turns of chain
        const L = 2.3, f = pu / L, li = Math.floor(f), fr = f - li, hot = P2;
        if (fr < 0.1) return hot ? MOL[0] : IR[0];
        let lv;
        if (li % 2) lv = nz > 0.78 && fr > 0.25 && fr < 0.8 ? -0.5 : b;   // face-on: the dark hole through the ring
        else lv = nz > 0.5 ? b + 0.15 : b - 0.15;                          // side-on: a bright bar
        if (hot) return MOL[Math.max(0, Math.min(4, Math.floor(lv * 5 + 0.6)))];
        return IR[Math.max(0, Math.min(7, Math.floor(lv * 8)))];
      }
      return null;
    }, { outline: [8, 3, 4] });
    g.putImageData(img, 0, 0);
    // details drawn on top before the finish (so they get the outline): hooks on the skirt chains and the wing tips
    const hook = (p, a, s, cA, cB) => { const [x, y] = P2px(p), ux = Math.cos(a), uy = Math.sin(a), S2 = s * k;
      g.strokeStyle = cB; g.lineWidth = Math.max(1, 1.2 * k); g.beginPath(); g.moveTo(x, y); g.lineTo(x + ux * S2 * 1.6, y + uy * S2 * 1.6);
      g.arc(x + ux * S2 * 1.6 - uy * S2 * 0.8, y + uy * S2 * 1.6 + ux * S2 * 0.8, S2 * 0.8, a - Math.PI / 2, a + Math.PI * 0.7, false); g.stroke();
      g.fillStyle = cA; g.fillRect(Math.round(x + ux * S2 * 1.2), Math.round(y + uy * S2 * 1.2), 1, 1); };
    skirtEnds.forEach((p, i) => { if (i < 3) hook(p, Math.PI / 2, 2, P2 ? '#ffe070' : '#c4c8d4', P2 ? '#ff7a1a' : '#4a4650'); });
    for (const [p, a] of wingTips) hook(p, a, 3.2, '#fff0b0', '#ff8a20');

    // ---------------- finish, then the glow that sits on top ----------------
    A.finish(cv, { seed: 517 + ph * 3 + atk * 11 + (P2 ? 77 : 0) + (noWhip ? 5 : 0), noise: 0.02, grad: 0 });
    const dot = (p, c2, w = 1, h = 1) => { const [x, y] = P2px(p); g.fillStyle = c2; g.fillRect(Math.round(x), Math.round(y), w, h); };
    { // eyes: a slit of burning amber under the brow (white-gold when unchained), a dark lip
      const [ex, ey] = P2px(Hp(5.4, -1.3)).map(Math.round); g.fillStyle = '#0a0204'; g.fillRect(ex - 2, ey - 1, 5, 1);
      g.fillStyle = P2 ? '#fffbe0' : '#ffb020'; g.fillRect(ex - 1, ey, 3, 1); g.fillStyle = P2 ? '#ffd070' : '#ff6a10'; g.fillRect(ex + 2, ey, 1, 1);
      if (P2) { g.fillStyle = 'rgba(255,220,140,0.55)'; g.fillRect(ex - 1, ey + 1, 3, 1); g.fillRect(ex + 3, ey - 1, 3, 1); }
      const [lx0, ly0] = P2px(Hp(6.6, 4.8)).map(Math.round); g.fillStyle = '#1a0206'; g.fillRect(lx0, ly0, Math.max(2, Math.round(2.2 * k)), 1); }
    dot(T0(5, -84.6), P2 ? '#fff0b0' : '#ff3a10', 2, 2);                                        // the buckle's molten heart
    dot(Hp(1.2, -8.2), P2 ? '#fff0b0' : '#ff5a10', 2, 2);                                       // a jewel in the crown
    if (P2) { // fire: on the crown, at the ends of her hair, at the hooks of her wings; embers rising off her
      const flame = (bx, byy, h, s) => { for (let i = 0; i < h; i++) { const t = i / h, w = Math.max(1, Math.round((1 - t) * s)), [x, y] = P2px([bx + Math.sin(ph * 1.6 + i * 0.9) * 1.6 * t, byy - i]);
        g.fillStyle = t < 0.3 ? '#fff0b0' : t < 0.65 ? '#ffa030' : '#e04a10'; g.fillRect(Math.round(x) - (w >> 1), Math.round(y), w, 1); } };
      for (const p of spikeTips) flame(p[0], p[1], 9, 3);
      flame(hairPts[5][0], hairPts[5][1], 8, 3); flame(hairPts[4][0] - 1, hairPts[4][1], 6, 2);
      for (const p of hornPts.filter((_, i) => i % 8 === 6)) flame(p[0], p[1] - 1.5, 5, 2);
      for (const [p] of wingTips) { dot(p, '#fff0b0', 2, 2); flame(p[0], p[1] - 1, 6, 2); }
      for (let i = 0; i < 7; i++) { const r2 = ((i * 37 + ph * 11) % 23) / 23; dot([cx - 50 + i * 15 + Math.sin(ph + i) * 2, by - 160 - r2 * 40 - bob], i % 2 ? '#ffd070' : '#ff7a1a'); }
    } else for (let i = 0; i < 3; i++) { const r2 = ((i * 37 + ph * 11) % 23) / 23; dot([cx - 14 + i * 14, by - 40 - r2 * 22], '#8a2a10'); } // a few sparks off her

    cv._k = k;
    // the ragdoll's skeleton: neck, hips, both arms, both legs (out through the slit of the skirt, to mid-foot); the train and
    // the wings hang from the body; the whip is a rope of its own
    const fr = withJ(frame(cv, k, cx, by, P2 ? 172 : 160, HD[0] + 2, HD[1] - 1, 22), k, cx, by, { neck: lerp2(T0(5, -124), HD, 0.3), pelvis: T0(0, -79), head: HD, hr: 9, tw: 12, aw: 3.6, lw: 5.4,
      shF: NS, elF: NE, haF: NH, shB: FS, elB: FE, haB: FH, robe: true, // (her legs and long train fold together as a skirt does, at the hip and the knee: a rigid train would prop her up)
      headX: [hornFar, hornPts].flatMap((H, h) => [0, 4, 8, 12, 16].map((i) => { const j = Math.min(H.length - 1, i + 4); return [H[i][0], H[i][1], H[j][0], H[j][1], Math.max(1, (4.2 - (i / 22) * 3.6) * (P2 ? 1.1 : 1) * 0.9)]; })), // (her horns go with her head)
      bodyX: wingSegs }); // (the chain wings, with her body)
    const rp = (p, a, s) => ({ x: p[0] * k, y: p[1] * k, a, s });
    fr.ropes = [noWhip ? null : rp(NH, hd, P2 ? WHIP2 : WHIP1)];
    if (!P2) fr.ropes.push(rp(T0(-13, -80), 2.3, TRAIL), rp(FH, 1.9, TRAIL2)); // bound: chains trailing from her belt and wrist to the ground
    else fr.ropes.push(rp(wristF, 1.7, STUB));                              // unchained: a broken length hangs from the far shackle
    return fr;
  }
  A.register('chainqueen', (pose, tier) => queenArt(pose, tier, false));
  A.register('chainqueen2', (pose, tier) => queenArt(pose, tier, true));

  // ======================================================================================
  // THE HAND (for the false-victory cinematic): her crimson clawed hand coming down from above on a chained arm,
  // open as it reaches, clenched as it crushes. armTile() is the forearm, tiled up to the rift it reaches out of.
  // ======================================================================================
  const HSK = ['#1a0406', '#2c070a', '#420b10', '#5a1016', '#74161e', '#8e2228', '#a8343a'];
  const handCache = {};
  // her forearm between x 34 and 78 (straight, so it tiles), with a burning chain wound round it
  const drawArm = (P, g, y0, y1) => {
    P.p([[34, y0], [78, y0], [78, y1], [34, y1]], HSK[2]); P.p([[40, y0], [52, y0], [52, y1], [40, y1]], HSK[3]); P.p([[43, y0], [47, y0], [47, y1], [43, y1]], HSK[4]); P.p([[70, y0], [78, y0], [78, y1], [70, y1]], HSK[1]); };
  const wrapBand = (P, g, y, tilt) => { // one turn of chain round the arm: links alternating side-on and face-on, burning along its lower edge
    for (let x = 34, i = 0; x < 78; x += 4.4, i++) { const yy = y + ((x - 34) / 44) * tilt;
      P.l(x, yy, x + 4.6, yy + tilt / 10, 4.2, '#0e0608');
      if (i % 2) { P.e(x + 2.2, yy + 0.2, 2.2, 1.6, '#6a6470'); P.e(x + 2.2, yy + 0.2, 1, 0.6, '#1a1014'); }
      else { P.l(x + 0.4, yy, x + 4, yy + tilt / 12, 1.6, '#c4c8d4'); } }
    g.strokeStyle = 'rgba(255,122,26,0.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(34, y + 2.8); g.lineTo(78, y + 2.8 + tilt); g.stroke(); };
  function armTile() {
    if (handCache.tile) return handCache.tile;
    const W = 112, H = 40, PADY = 10, [c0, g0] = A.canvas(W, H + PADY * 2), P = A.pen(g0);
    drawArm(P, g0, 0, H + PADY * 2); wrapBand(P, g0, PADY + 16, 7);
    A.finish(c0, { seed: 63, noise: 0.06, grad: 0 });
    const [c, g] = A.canvas(W, H); g.drawImage(c0, 0, PADY, W, H, 0, 0, W, H); // the middle rows: no outline across the top and bottom
    return (handCache.tile = c);
  }
  // HER ARM above the hand: a length of chained forearm, the elbow in a spiked iron cuff with a shackle hanging from it,
  // then the thicker upper arm (its own tile, a chain wound round it) repeating up into the rift. Bottom edge = the wrist.
  function armSprites() {
    if (handCache.arm) return handCache.arm;
    const FB = G.FinalBoss, W = 112, H = 120, TH = 40;
    const prof = (d) => { if (d <= 44) return [34, 78]; if (d <= 84) { const q = (d - 44) / 40, b = Math.sin(Math.PI * q); return [34 - 5 * b - 4 * q, 78 + 4 * b + 6 * q]; } return [30, 84]; };
    const limb = (P, y0, y1, dOf) => { const L = [], R = []; for (let y = y0; y <= y1; y += 2) { const [l, r] = prof(dOf(y)); L.push([l, y]); R.push([r, y]); } P.p(L.concat(R.slice().reverse()), HSK[2]);
      const band = (f, a0, a1, col) => { const pts = []; for (let y = y0; y <= y1; y += 2) pts.push([f(prof(dOf(y)), a0), y]); for (let y = y1; y >= y0; y -= 2) pts.push([f(prof(dOf(y)), a1), y]); P.p(pts, col); };
      band(([l], a) => l + a, 6, 18, HSK[3]); band(([l], a) => l + a, 9, 13, HSK[4]); band(([, r], a) => r - a, 0, 8, HSK[1]); };
    const wrapW = (P, g, y, tilt, x0, x1) => { // one turn of burning chain round the wider upper arm
      const w = x1 - x0; for (let x = x0, i = 0; x < x1; x += 4.4, i++) { const yy = y + ((x - x0) / w) * tilt;
        P.l(x, yy, x + 4.6, yy + tilt / 10, 4.2, '#0e0608');
        if (i % 2) { P.e(x + 2.2, yy + 0.2, 2.2, 1.6, '#6a6470'); P.e(x + 2.2, yy + 0.2, 1, 0.6, '#1a1014'); } else P.l(x + 0.4, yy, x + 4, yy + tilt / 12, 1.6, '#c4c8d4'); }
      g.strokeStyle = 'rgba(255,122,26,0.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y + 2.8); g.lineTo(x1, y + 2.8 + tilt); g.stroke(); };
    const embers = (g, y, tilt, x0, x1) => { g.fillStyle = 'rgba(255,170,60,0.9)'; for (let x = x0 + 2; x < x1; x += 7) g.fillRect(x, y + 3 + Math.round(((x - x0) / (x1 - x0)) * tilt), 2, 1); };
    const start = FB.armCanvas(W, H, (P, g, PAD) => {
      limb(P, -PAD, H + PAD, (y) => H - y);
      wrapBand(P, g, H - 26, 6);                                                     // a last turn of chain on the forearm
      g.strokeStyle = '#ff6a1a'; g.lineWidth = 1; g.beginPath(); g.moveTo(46, H + PAD); g.quadraticCurveTo(44, H - 14, 47, H - 40); g.stroke(); // molten veins running on up from the hand
      g.beginPath(); g.moveTo(64, H + PAD); g.quadraticCurveTo(66, H - 12, 62, H - 40); g.stroke();
      // the elbow's iron cuff: a dark band of plate round the joint, riveted, a spike jutting out, a shackle hanging
      const cy = H - 64; P.p([[26, cy - 9], [92, cy - 6], [93, cy + 9], [25, cy + 7]], '#2a2630'); P.p([[27, cy - 7], [90, cy - 4], [90, cy - 1], [27, cy - 3]], '#4a4650');
      for (let x = 31; x < 90; x += 9) { P.e(x, cy + 2 + (x - 26) * 0.03, 1.2, 1.2, '#8a8690'); }
      P.p([[26, cy - 6], [4, cy - 16], [26, cy + 4]], '#121016'); P.l(25, cy - 4, 7, cy - 14, 0.8, '#6a6470');   // the spike
      P.e(92, cy + 12, 4, 4, '#0e0608'); P.e(92, cy + 12, 2.6, 2.6, '#6a6470'); P.e(92, cy + 12, 1.2, 1.2, '#0e0608'); // the shackle ring...
      for (let i = 0; i < 3; i++) P.e(92 + (i % 2) * 0.6, cy + 18 + i * 4.4, i % 2 ? 1.1 : 2, i % 2 ? 2 : 1.4, i % 2 ? '#c4c8d4' : '#6a6470'); // ...and a broken length hanging off it
      wrapW(P, g, 12, 7, 30, 84);                                                    // a chain wound round the upper arm
    }, { seed: 71, noise: 0.06, after: (g) => { embers(g, H - 26, 6, 34, 78); embers(g, 12, 7, 30, 84);
      g.fillStyle = 'rgba(255,220,140,0.85)'; for (let y = H - 38; y < H; y += 6) { g.fillRect(46 + Math.round(Math.sin(y * 0.3)), y, 1, 2); g.fillRect(63 + Math.round(Math.cos(y * 0.3)), y + 3, 1, 2); }
      const cy = H - 64, eg = g.createLinearGradient(0, cy + 6, 0, cy + 12); eg.addColorStop(0, 'rgba(255,122,26,0.7)'); eg.addColorStop(1, 'rgba(255,122,26,0)'); g.fillStyle = eg; g.fillRect(26, cy + 6, 66, 6); } }); // the cuff's lower edge glowing from the heat
    const tile = FB.armCanvas(W, TH, (P, g, PAD) => { limb(P, -PAD, TH + PAD, () => 1000); wrapW(P, g, 16, 7, 30, 84); },
      { seed: 73, noise: 0.06, after: (g) => embers(g, 16, 7, 30, 84) });
    return (handCache.arm = { start, tile });
  }
  function handSprite(closed) {
    const key = closed ? 'c' : 'o'; if (handCache[key]) return handCache[key];
    const W = 112, H = 160, PADY = 10, [c0, g] = A.canvas(W, H + PADY), P = A.pen(g);
    g.translate(0, PADY);
    drawArm(P, g, -PADY, 64);
    // the back of the hand: knuckles toward the fingers, lit from the upper left
    P.e(56, 80, 25, 19, HSK[2]); P.e(50, 76, 18, 13, HSK[3]); P.e(45, 72, 9, 6, HSK[4]);
    const finger = (bx, byy, segs, w, a0, curl, claw) => { // segments from the knuckle, pointing down; curl bends each joint further
      let x = bx, y = byy, a = a0, ww = w;
      for (let i = 0; i < segs.length; i++) { const L = segs[i], nx2 = x + Math.cos(a) * L, ny2 = y + Math.sin(a) * L;
        P.l(x, y, nx2, ny2, ww, HSK[1]); P.l(x - 1, y - 0.3, nx2 - 1, ny2 - 0.3, ww * 0.6, HSK[3]); P.l(x - 1.6, y - 0.6, nx2 - 1.6, ny2 - 0.6, ww * 0.22, HSK[5]);
        P.e(x, y, ww * 0.62, ww * 0.55, HSK[2]); x = nx2; y = ny2; a += curl; ww *= 0.82; }
      // the talon: long, black, hooked inward, with a hot glint
      const ca = a + curl * 0.9, tx = x + Math.cos(ca) * claw, ty = y + Math.sin(ca) * claw, px = -Math.sin(ca), py = Math.cos(ca);
      P.p([[x + px * ww * 0.55, y + py * ww * 0.55], [tx, ty], [x - px * ww * 0.55, y - py * ww * 0.55]], '#0a0608');
      P.l(x + px * ww * 0.2, y + py * ww * 0.2, x + (tx - x) * 0.7, y + (ty - y) * 0.7, 0.8, '#5a4a50'); };
    if (!closed) { // reaching down: fingers spread wide, talons out
      finger(33, 90, [16, 13, 10], 7, 1.98, -0.06, 15); finger(46, 96, [19, 15, 10], 7.4, 1.74, -0.05, 16);
      finger(60, 97, [19, 15, 10], 7.4, 1.5, -0.03, 16); finger(73, 92, [17, 13, 9], 6.8, 1.26, -0.02, 14);
      finger(80, 72, [14, 11], 6.8, 0.55, 0.32, 13);                      // thumb, out to the side
    } else { // clenched: fingers crooked in round what it crushes, talons hooked under
      finger(34, 88, [14, 10, 7], 7.2, 1.85, -0.55, 12); finger(46, 94, [15, 11, 7], 7.6, 1.68, -0.42, 13);
      finger(60, 95, [15, 11, 7], 7.6, 1.48, 0.42, 13); finger(72, 90, [14, 10, 7], 7, 1.3, 0.55, 12);
      finger(80, 74, [12, 10], 6.8, 1.1, 0.7, 11);
    }
    // burning chains wound round her wrist, one broken end hanging with its hook
    wrapBand(P, g, 22, 7); wrapBand(P, g, 38, 6); wrapBand(P, g, 52, 5);
    for (let i = 0; i < 4; i++) P.e(80 + (i % 2) * 0.6, 60 + i * 4.4, i % 2 ? 1.1 : 2, i % 2 ? 2 : 1.4, i % 2 ? '#c4c8d4' : '#6a6470');
    g.strokeStyle = '#c4c8d4'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(81, 77); g.lineTo(81, 82); g.arc(78.4, 82, 2.6, 0, Math.PI * 0.9); g.stroke();
    // molten veins over the back of the hand
    g.strokeStyle = '#ff6a1a'; g.lineWidth = 1; g.beginPath(); g.moveTo(47, 62); g.quadraticCurveTo(44, 72, 48, 84); g.stroke(); g.beginPath(); g.moveTo(64, 62); g.quadraticCurveTo(66, 74, 61, 86); g.stroke();
    g.setTransform(1, 0, 0, 1, 0, 0);
    A.finish(c0, { seed: closed ? 191 : 137, noise: 0.06, grad: 0.1 });
    { // her mottled crimson skin: soft blotches lighter and darker (not the glowing bits)
      const im = g.getImageData(0, 0, W, H + PADY), d = im.data, hsh = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7 + (closed ? 5 : 1)) * 43758.5453; return v - Math.floor(v); };
      const vn = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, a = hsh(ix, iy), b2 = hsh(ix + 1, iy), c2 = hsh(ix, iy + 1), e = hsh(ix + 1, iy + 1), sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (a * (1 - sx) + b2 * sx) * (1 - sy) + (c2 * (1 - sx) + e * sx) * sy; };
      for (let y = 0; y < H + PADY; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (d[i + 3] < 10 || d[i + 1] > 90) continue;
        const m = 1 + (vn(x * 0.16, y * 0.16) - 0.5) * 0.4; d[i] = Math.min(255, d[i] * m); d[i + 1] = Math.min(255, d[i + 1] * m); d[i + 2] = Math.min(255, d[i + 2] * m); }
      g.putImageData(im, 0, 0); }
    // glow over the chains and veins (after the finish so it stays bright)
    g.fillStyle = 'rgba(255,170,60,0.9)'; for (const [yy, tl] of [[22, 7], [38, 6], [52, 5]]) for (let x = 36; x < 78; x += 7) g.fillRect(x, PADY + yy + 3 + Math.round(((x - 34) / 44) * tl), 2, 1);
    g.fillStyle = 'rgba(255,220,140,0.85)'; for (let y = 64; y < 86; y += 6) { g.fillRect(46 + Math.round(Math.sin(y * 0.3)), PADY + y, 1, 2); g.fillRect(63 + Math.round(Math.cos(y * 0.3)), PADY + y + 3, 1, 2); }
    const [c, g2] = A.canvas(W, H); g2.drawImage(c0, 0, PADY, W, H, 0, 0, W, H); // drop the outline across the top, where the tiled arm joins
    return (handCache[key] = c);
  }

  // ======================================================================================
  // THE SECOND PHASE: she rises where she fell, breaking the chains of the pit
  // ======================================================================================
  function revive(B, o = {}) {
    if (!B || !B.api) return null;
    const f = B.finalFall || (() => { const d = B.units.find((u) => u.def && u.def.id === ID); return d ? { x: d.x, y: d.y, face: d.face } : { x: (B.T && B.T.W ? B.T.W : 640) - 90, y: (B.T && B.T.H ? B.T.H : 272) / 2, face: -1 }; })();
    const u = B.api.summon(null, ID2, 1, f.x, f.y, { team: 1 });
    if (!u) return null;
    u.summoned = false; u.card.boss = true; u.card.uid = 'boss2';
    u.maxhp *= 1.25; u.hp = u.maxhp; u.atk *= 1.15; u.face = f.face || -1; u.mana = u.manaMax * 0.5;
    B.finalFall = null; B.finalPhase = 2; B.cqPhase = 2;
    B.over = false; B.winner = -1; B.endT = 0;
    B.sdShift = B.time; // the overtime clock starts over for her last stand
    const api = B.api; api.FX.ring(u.x, u.y, 96, FIRE); api.FX.ring(u.x, u.y, 64, BRAND); embers(api, u.x, u.y, 4, 60, 120);
    if (api.T && api.T.crater) api.T.crater(u.x, u.y, 18);
    api.text(u.x, u.y - u.spr.h - 30, 'VEXHARA UNCHAINED', HOT, 1.8); api.S.play('roar'); api.S.play('boom'); B.shake = Math.max(B.shake || 0, 16);
    for (const v of api.enemies(u)) if (v.alive && Math.hypot(v.x - u.x, v.y - u.y) < 70 + (v.rad || 6) && !v.big) { const d = Math.hypot(v.x - u.x, v.y - u.y) || 1; v.vx = ((v.x - u.x) / d) * 160; v.vy = ((v.y - u.y) / d) * 60; v.vz = 40; } // the blast shoves back whoever stood over her
    if (!o.quiet && G.setMusic) G.setMusic('final');
    return u;
  }

  // ======================================================================================
  // THE CINEMATIC: rift, chains, hand, crush, slam (screen space), then her husk breaking its chains (world space)
  // ======================================================================================
  const rnd = (a, b) => a + Math.random() * (b - a);
  // a chain on screen: links alternating side-on and face-on along a sagging curve; heat 0..1 turns the iron to fire
  function screenChain(c, x1, y1, x2, y2, sag, w, heat, alpha) {
    if (alpha <= 0) return;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + sag, L = Math.hypot(x2 - x1, y2 - y1) + Math.abs(sag), n = Math.max(2, Math.ceil(L / (w * 2.1)));
    const at = (t) => [(1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2, (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2];
    c.save(); c.globalAlpha = alpha; c.lineCap = 'round';
    const path = () => { c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(mx, my, x2, y2); };
    if (heat > 0) { path(); c.strokeStyle = `rgba(255,90,16,${0.35 * heat})`; c.lineWidth = w * 3; c.stroke(); }
    path(); c.strokeStyle = '#0c0608'; c.lineWidth = w * 1.7; c.stroke();
    const lit = heat > 0.5 ? '#ffe070' : '#c4c8d4', mid = heat > 0.5 ? '#ff7a1a' : '#6a6470';
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, [x, y] = at(t), [xa, ya] = at(Math.max(0, t - 0.02)), [xb, yb] = at(Math.min(1, t + 0.02)), a = Math.atan2(yb - ya, xb - xa);
      c.save(); c.translate(x, y); c.rotate(a);
      if (i % 2) { c.strokeStyle = mid; c.lineWidth = Math.max(1, w * 0.45); c.beginPath(); c.ellipse(0, 0, w * 1.05, w * 0.62, 0, 0, 7); c.stroke(); }
      else { c.fillStyle = lit; c.fillRect(-w * 0.9, -w * 0.22, w * 1.8, Math.max(1, w * 0.44)); }
      c.restore(); }
    c.restore();
  }
  // a barbed hook at the end of a chain, pointing along a
  function screenHook(c, x, y, a, s, heat) {
    c.save(); c.translate(x, y); c.rotate(a - Math.PI / 2); c.lineCap = 'round';
    const draw = (col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, s * 1.3); c.arc(-s * 0.6, s * 1.3, s * 0.6, 0, Math.PI * 1.05); c.stroke(); };
    draw('#0c0608', s * 0.55); draw(heat > 0.5 ? '#ffd070' : '#d0d4de', s * 0.28);
    c.fillStyle = heat > 0.5 ? '#ffd070' : '#d0d4de'; c.beginPath(); c.moveTo(-s * 1.2, s * 1.25); c.lineTo(-s * 1.35, s * 0.55); c.lineTo(-s * 0.95, s * 1.0); c.fill(); // the barb
    c.restore();
  }
  // a jagged burning gash: along the top of the screen (the rift) or up from the bottom (the chasm)
  function gash(c, x0, x1, h, top, seed, t) {
    if (h < 0.5) return;
    const pts = [], n = Math.max(6, Math.round((x1 - x0) / 14));
    for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, lens = top ? 0.75 + 0.25 * Math.sin(u * 9 + seed) : Math.max(0.05, 1 - Math.pow(2 * u - 1, 2)), jag = (i % 2 ? 1 : 0.55) * (0.8 + 0.2 * Math.sin(t * 9 + i * 1.7 + seed));
      pts.push([x, h * lens * jag]); }
    const Y = (d) => (top ? d : G.H - d);
    const glow = c.createLinearGradient(0, Y(0), 0, Y(h + 60)); glow.addColorStop(0, 'rgba(255,90,16,0.42)'); glow.addColorStop(1, 'rgba(255,90,16,0)');
    c.fillStyle = glow; c.fillRect(x0 - 30, Math.min(Y(0), Y(h + 60)), x1 - x0 + 60, h + 60);
    const gr = c.createLinearGradient(0, Y(0), 0, Y(h)); gr.addColorStop(0, '#fff0b0'); gr.addColorStop(0.35, '#ffa030'); gr.addColorStop(0.72, '#e0400c'); gr.addColorStop(1, '#5a0a04');
    c.fillStyle = gr; c.beginPath(); c.moveTo(x0, Y(0)); for (const [x, d] of pts) c.lineTo(x, Y(d)); c.lineTo(x1, Y(0)); c.closePath(); c.fill();
    c.strokeStyle = '#1a0404'; c.lineWidth = 2; c.beginPath(); pts.forEach(([x, d], i) => (i ? c.lineTo(x, Y(d)) : c.moveTo(x, Y(d)))); c.stroke();
    c.fillStyle = '#fff6c8'; for (let i = 1; i < pts.length - 1; i += 2) if (Math.sin(t * 13 + i * 2.3 + seed) > 0.3) c.fillRect(pts[i][0] | 0, Y(pts[i][1] * 0.55) | 0, 2, 2);
  }
  // the box as a mesh of triangles, each mapped from the snapshot: it crumples by moving the mesh
  const MX = 7, MY = 5;
  function buildMesh(cin) {
    const v = [];
    for (let j = 0; j < MY; j++) for (let i = 0; i < MX; i++) v.push({ i, j, u: i / (MX - 1), v: j / (MY - 1), jx: rnd(-1, 1), jy: rnd(-1, 1), jh: (i + j) % 2 ? rnd(0.3, 1) : -rnd(0.3, 1), x: 0, y: 0, h: 0 });
    return v;
  }
  function triTex(c, img, sw, sh, s0, s1, s2, d0, d1, d2) { // draw img's triangle s* (0..1 coords) onto the screen triangle d*
    const ux = (s1[0] - s0[0]) * sw, uy = (s1[1] - s0[1]) * sh, vx = (s2[0] - s0[0]) * sw, vy = (s2[1] - s0[1]) * sh, det = ux * vy - vx * uy; if (Math.abs(det) < 1e-6) return;
    const Ux = d1[0] - d0[0], Uy = d1[1] - d0[1], Vx = d2[0] - d0[0], Vy = d2[1] - d0[1];
    const a = (Ux * vy - Vx * uy) / det, cc = (Vx * ux - Ux * vx) / det, b = (Uy * vy - Vy * uy) / det, d = (Vy * ux - Uy * vx) / det;
    const x0 = s0[0] * sw, y0 = s0[1] * sh, e = d0[0] - (a * x0 + cc * y0), f = d0[1] - (b * x0 + d * y0);
    const gx = (d0[0] + d1[0] + d2[0]) / 3, gy = (d0[1] + d1[1] + d2[1]) / 3, grow = (p) => { const dx = p[0] - gx, dy = p[1] - gy, l = Math.hypot(dx, dy) || 1; return [p[0] + (dx / l) * 0.7, p[1] + (dy / l) * 0.7]; };
    const [p0, p1, p2] = [grow(d0), grow(d1), grow(d2)];
    c.save(); c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); c.closePath(); c.clip();
    c.transform(a, b, cc, d, e, f); c.drawImage(img, 0, 0); c.restore();
  }
  const LV = (() => { const l = Math.hypot(-0.4, -0.6, 0.7); return [-0.4 / l, -0.6 / l, 0.7 / l]; })();
  function drawMesh(c, cin, q, burn) {
    const M = cin.mesh, img = cin.snap, sw = img.width, sh = img.height;
    const at = (i, j) => M[j * MX + i];
    for (let j = 0; j < MY - 1; j++) for (let i = 0; i < MX - 1; i++) {
      for (const tri of [[at(i, j), at(i + 1, j), at(i + 1, j + 1)], [at(i, j), at(i + 1, j + 1), at(i, j + 1)]]) {
        const [A0, A1, A2] = tri, d0 = [A0.x, A0.y], d1 = [A1.x, A1.y], d2 = [A2.x, A2.y];
        const area = (d1[0] - d0[0]) * (d2[1] - d0[1]) - (d2[0] - d0[0]) * (d1[1] - d0[1]);
        if (area <= 0.5) { // folded over: the back of the paper shows
          c.fillStyle = '#2a1a1e'; c.beginPath(); c.moveTo(d0[0], d0[1]); c.lineTo(d1[0], d1[1]); c.lineTo(d2[0], d2[1]); c.closePath(); c.fill(); continue; }
        triTex(c, img, sw, sh, [A0.u, A0.v], [A1.u, A1.v], [A2.u, A2.v], d0, d1, d2);
        // a facet's light from its tilt: the crumple's creases catch the light or fall into shadow
        const e1 = [d1[0] - d0[0], d1[1] - d0[1], (A1.h - A0.h) * 0.9], e2 = [d2[0] - d0[0], d2[1] - d0[1], (A2.h - A0.h) * 0.9];
        let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0]; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        const sh2 = nx * LV[0] + ny * LV[1] + nz * LV[2] - LV[2];
        c.beginPath(); c.moveTo(d0[0], d0[1]); c.lineTo(d1[0], d1[1]); c.lineTo(d2[0], d2[1]); c.closePath();
        if (sh2 < 0) { c.fillStyle = `rgba(16,4,4,${Math.min(0.75, -sh2 * 1.6)})`; c.fill(); } else if (sh2 > 0) { c.fillStyle = `rgba(255,236,210,${Math.min(0.35, sh2 * 0.9)})`; c.fill(); }
        if (q > 0.02) { c.strokeStyle = `rgba(20,6,6,${0.4 * Math.min(1, q * 2)})`; c.lineWidth = 0.7; c.stroke(); }
        if (burn > 0) { c.fillStyle = `rgba(255,${Math.round(120 - 100 * burn)},20,${0.5 * burn})`; c.fill(); }
      }
    }
  }

  const cine = {
    start(cin, ctl, B) {
      if (!cin.snap) { const [sc, sg] = A.canvas(Math.max(8, Math.round(cin.w)), Math.max(8, Math.round(cin.h))); try { G.panel(sg, 0, 0, cin.w, cin.h, '#211826', '#140c10', '#ffd23a'); } catch (e) { sg.fillStyle = '#211826'; sg.fillRect(0, 0, cin.w, cin.h); } cin.snap = sc; }
      cin.mesh = buildMesh(cin); cin.ev = {}; cin.fx = { embers: [], flames: [], sparks: [], bits: [] };
      addVoice(); G.Sfx.play('thud'); if (B) B.shake = Math.max(B.shake || 0, 4);
    },
    update(cin, dt, ctl, B) {
      const T = cin.t, E = cin.ev, F = cin.fx, shake = (v) => { if (B) B.shake = Math.max(B.shake || 0, v); };
      const once = (k, t, fn) => { if (!E[k] && T >= t) { E[k] = true; fn(); } };
      const geo = cin.geo;
      once('rift', 0.1, () => { G.Sfx.play('sizzle'); G.Sfx.play('whoosh'); shake(5); });
      once('chA', 0.32, () => G.Sfx.play('whoosh'));
      once('chB', 0.44, () => G.Sfx.play('whoosh'));
      const bite = (x, y) => { G.Sfx.play('clank'); for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283, v = rnd(60, 220); F.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.15, 0.35) }); } };
      once('biteA', 0.56, () => { if (geo) bite(geo.cA[0], geo.cA[1]); shake(6); });
      once('biteB', 0.68, () => { if (geo) bite(geo.cB[0], geo.cB[1]); shake(7); });
      once('say', 1.05, () => { if (G.Voice) G.Voice.say('chainqueen', 'KNEEL.'); });
      once('clamp', 1.12, () => { G.Sfx.play('boom'); G.Sfx.play('thud'); G.Sfx.play('roar'); shake(12); if (geo) for (let i = 0; i < 20; i++) { const a = Math.random() * 6.283, v = rnd(80, 260); F.sparks.push({ x: geo.ccx + rnd(-geo.hw * 0.35, geo.hw * 0.35), y: geo.tipY + rnd(-10, 10), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.15, 0.4) }); } });
      once('cr1', 1.22, () => G.Sfx.play('packTear')); once('cr2', 1.45, () => G.Sfx.play('packTear')); once('cr3', 1.7, () => G.Sfx.play('packTear'));
      once('chasm', 1.9, () => { G.Sfx.play('sizzle'); G.Sfx.play('boom'); shake(8); });
      once('slam', 2.0, () => G.Sfx.play('whoosh'));
      once('hit', 2.28, () => { G.Sfx.play('boom'); G.Sfx.play('boom'); G.Sfx.play('sizzle'); shake(18);
        const cx = geo ? geo.ccx : G.W / 2;
        for (let i = 0; i < 70; i++) F.flames.push({ x: cx + rnd(-90, 90), y: G.H + 2, vx: rnd(-40, 40), vy: -rnd(120, 420), life: rnd(0.5, 1.2), s: rnd(3, 7) });
        for (let i = 0; i < 22; i++) F.bits.push({ x: cx + rnd(-40, 40), y: G.H - 10, vx: rnd(-160, 160), vy: -rnd(150, 360), r: rnd(0, 6), vr: rnd(-12, 12), s: rnd(3, 7), life: rnd(0.8, 1.5) }); });
      once('back', 2.36, () => G.Sfx.play('whoosh'));
      // embers drift down out of the rift while it is open; fire boils up out of the chasm once it opens
      if (T > 0.15 && T < 2.9) for (let i = 0; i < 2; i++) F.embers.push({ x: Math.random() * G.W, y: rnd(4, 18), vx: rnd(-14, 14), vy: rnd(30, 90), life: rnd(0.6, 1.4), s: Math.random() < 0.3 ? 2 : 1 });
      if (T > 1.9 && T < 3.1) for (let i = 0; i < (T < 2.3 ? 2 : 4); i++) F.flames.push({ x: (geo ? geo.ccx : G.W / 2) + rnd(-1, 1) * (geo ? geo.chW : 140), y: G.H + 4, vx: rnd(-10, 10), vy: -rnd(50, 170), life: rnd(0.4, 0.9), s: rnd(2, 5) });
      for (const L of [F.embers, F.flames, F.sparks]) for (const p of L) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
      for (const p of F.bits) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.r += p.vr * dt; p.life -= dt; }
      for (const k2 of ['embers', 'flames', 'sparks', 'bits']) F[k2] = F[k2].filter((p) => p.life > 0 && p.y < G.H + 30 && p.y > -40);
    },
    draw(c, cin, ctl, B, t) {
      const T = cin.t, F = cin.fx, bx = cin.x, byy = cin.y, bw = cin.w, bh = cin.h, ccx = bx + bw / 2;
      // the dark: everything dims, red-black, and the field shows through again for the rising
      const dim = 0.62 * (1 - 0.3 * clamp01(T / 1.2)) * (1 - clamp01((T - 1.9) / 1.2));
      if (dim > 0) { c.fillStyle = `rgba(12,2,2,${dim})`; c.fillRect(0, 0, G.W, G.H); }
      const sh = (B && B.shake ? Math.min(6, B.shake) : 0) * (T < 2.6 ? 1 : 0);
      c.save(); c.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
      // ---- the geometry of the moment ----
      const HS = Math.max(1.5, Math.min(2.4, bw / 140)), hw = 112 * HS, hh = 160 * HS;
      const riftH = 26 * ease((T - 0.1) / 0.3) * (1 - ease((T - 2.75) / 0.3)), riftY = Math.max(2, riftH * 0.5);
      const hoist = 12 * ease((T - 0.68) / 0.25), swing = 0.035 * Math.sin((T - 0.68) * 13) * Math.exp(-Math.max(0, T - 0.68) * 3) * (T > 0.68 ? 1 : 0), jolt = T > 1.12 ? 4 * Math.exp(-(T - 1.12) * 8) : 0;
      const gripY = byy + bh * 0.42 - hoist + jolt, clampTop = gripY - hh * 0.5; // her palm comes down over the middle of the box
      const down = ease((T - 0.8) / 0.32), downO = 1 - Math.pow(1 - clamp01((T - 0.8) / 0.32), 3);
      const slamQ = clamp01((T - 2.0) / 0.28), slam = slamQ * slamQ * (G.H - gripY + hh * 0.55);
      const backQ = clamp01((T - 2.36) / 0.42), back = backQ * backQ;
      let handTop = -hh - 10 + (clampTop + hh + 10) * downO + slam; if (T > 2.36) handTop = (clampTop + slam) + (-hh - 30 - (clampTop + slam)) * back;
      const closed = T > 1.12 && T < 2.36;
      const chW = Math.min(G.W * 0.42, bw * 0.75), chH = 30 * ease((T - 1.9) / 0.18) * (1 - ease((T - 2.9) / 0.4));
      cin.geo = { ccx, gripY, tipY: clampTop + hh * 0.72, hw, chW, cA: [bx + 6, byy - hoist + 6], cB: [bx + bw - 6, byy - hoist + 6] };
      // ---- the box: hoisted on the chains, clamped, crumpled to a ball in her fist, slammed down ----
      const q = ease((T - 1.22) / 0.7), G0 = [ccx, clampTop + hh * 0.84], maxD = Math.hypot(bw / 2, bh) || 1, cell = bw / (MX - 1); // crushed into a ball at her fingertips
      const cs = Math.cos(swing), sn = Math.sin(swing);
      for (const v of cin.mesh) {
        const rx = bx + v.u * bw - ccx, ry = byy + v.v * bh - byy; // the box's own point, about its top centre
        let x = ccx + rx * cs - ry * sn, y = byy - hoist + jolt + rx * sn + ry * cs;
        const dn = Math.hypot(x - G0[0], y - G0[1]) / maxD, qv = clamp01(q * 1.3 - dn * 0.3), s = 1 - 0.7 * ease(qv), amp = cell * (0.36 * Math.sin(Math.PI * qv) + 0.16 * qv);
        x = G0[0] + (x - G0[0]) * s + v.jx * amp; y = G0[1] + (y - G0[1]) * s + v.jy * amp * 0.8 + slam; v.x = x; v.y = y; v.h = v.jh * amp;
      }
      const gone = T > 2.3;
      if (!gone) drawMesh(c, cin, q, clamp01((T - 2.02) / 0.25));
      // ---- the rift across the top, and the chains out of it hooked into the box's corners ----
      gash(c, -10, G.W + 10, riftH, true, 1.3, t);
      const corner = (i) => { const v = cin.mesh[i]; return [v.x, v.y]; }, A1 = [bx + bw * 0.1, riftY], A2 = [bx + bw * 0.9, riftY];
      const chainTo = (anc, t0, i, flip) => {
        const q2 = clamp01((T - t0) / 0.24); if (q2 <= 0) return;
        const end = corner(i), retract = clamp01((T - 2.3) / 0.25), tip = [anc[0] + (end[0] - anc[0]) * q2 * (1 - retract), anc[1] + (end[1] - anc[1]) * q2 * (1 - retract)];
        const taut = clamp01((T - 0.68) / 0.15), sag = (1 - q2) * 30 + (1 - taut) * 14 * q2;
        screenChain(c, anc[0], anc[1], tip[0], tip[1], sag, Math.max(2.2, HS * 1.3), 0.4 + 0.6 * clamp01((T - 1.1) / 0.6), 1 - clamp01((T - 2.45) / 0.2));
        if (retract < 1) screenHook(c, tip[0], tip[1], Math.atan2(tip[1] - anc[1], tip[0] - anc[0]) + (flip ? 0.3 : -0.3), Math.max(3, HS * 2.2), T > 1.1 ? 1 : 0);
      };
      chainTo(A1, 0.32, 0, false); chainTo(A2, 0.44, MX - 1, true);
      // ---- the hand, and her arm tiled up to the rift ----
      if (T > 0.78 && T < 2.85 && handTop < G.H + 10) {
        const hx = Math.round(ccx - hw / 2), top = Math.round(handTop), AR = armSprites(), H2 = Math.round(hh);
        G.FinalBoss.armRun(c, AR.start, AR.tile, hx, top + 1, Math.round(hw), H2 / 160, -1); // her arm, from the wrist up into the rift (forearm, cuffed elbow, upper arm)
        c.imageSmoothingEnabled = false; c.drawImage(handSprite(closed), hx, top, Math.round(hw), H2);
        gash(c, -10, G.W + 10, riftH, true, 1.3, t); // the rift's lip over the arm, so it reaches out of it
      }
      // ---- the chasm along the bottom, the fire out of it, sparks and burning scraps ----
      gash(c, ccx - chW, ccx + chW, chH, false, 4.1, t);
      for (const p of F.flames) { const a = clamp01(p.life * 1.5); c.globalAlpha = a; c.fillStyle = p.life > 0.7 ? '#fff0b0' : p.life > 0.4 ? '#ffa030' : p.life > 0.2 ? '#e0400c' : '#3a0804'; c.fillRect(p.x | 0, p.y | 0, p.s, p.s * 1.6); }
      for (const p of F.embers) { c.globalAlpha = clamp01(p.life * 1.4); c.fillStyle = p.s > 1 ? '#ffd070' : '#ff7a1a'; c.fillRect(p.x | 0, p.y | 0, p.s, p.s); }
      for (const p of F.sparks) { c.globalAlpha = clamp01(p.life * 4); c.fillStyle = '#fff6c0'; c.fillRect(p.x | 0, p.y | 0, 2, 2); }
      for (const p of F.bits) { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.globalAlpha = clamp01(p.life); c.fillStyle = (p.s | 0) % 2 ? '#3a1a14' : '#ff8a30'; c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); c.restore(); }
      c.globalAlpha = 1;
      // the word that comes with the hand
      if (T > 1.15 && T < 2.9) { const a = clamp01((T - 1.15) / 0.25) * (1 - clamp01((T - 2.5) / 0.4)); c.globalAlpha = a;
        G.txt(c, '"KNEEL."', G.W / 2, Math.max(44, riftH + 30), '#ffb04a', 26, 'center', true, true); c.globalAlpha = 1; }
      c.restore();
    },
  };

  // ---- the husk (bound to the ground by chains of the pit) and the rising (the chains glow, burst, and she climbs out) ----
  const BOUND = { kind: 'chain', segs: 10, tip: 'spike', width: 2, colors: { out: '#100a0c', a: '#9a9ca8', b: '#4a4650' } };
  const BOUND_W = Object.assign({}, BOUND, { colors: { out: '#2a0806', a: '#ffb060', b: '#c4401a' } });
  const BOUND_H = Object.assign({}, BOUND, { colors: HOT_C, glow: '#ff5a10' });
  const boundRope = (x1, y1, x2, y2, sag, sp) => { const n = sp.segs, r = { s: sp, n, x: new Float32Array(n + 1), y: new Float32Array(n + 1) };
    for (let i = 0; i <= n; i++) { const t = i / n; r.x[i] = x1 + (x2 - x1) * t; r.y[i] = y1 + (y2 - y1) * t + Math.sin(Math.PI * t) * sag; } return r; };
  // where each binding chain is staked (offsets from where she fell) and where it crosses her body (fractions of her height)
  const BINDS = [[-38, 8, -6, 0.62], [36, 10, 6, 0.55], [-30, -10, 2, 0.35], [32, -8, -4, 0.3]];
  function drawWorld(c, t, ctl, B) {
    const f = B.finalFall, r = ctl.rise; if (!f) return true;
    const fh = f.spr ? f.spr.walk[0].h : 100;
    if (f.spr && (!r || r.t < 1.3)) { // the husk: on her knees, slumped, the fire in her gone dark
      const fr = f.spr.walk[0], cl = Math.min(1, f.t / 0.8), sink = ease(f.t / 1.1), fade = r ? 1 - clamp01((r.t - 0.5) / 0.8) : 1;
      c.save(); c.translate(Math.round(f.x), Math.round(f.y)); if ((f.face || -1) < 0) c.scale(-1, 1);
      c.globalAlpha = fade; c.scale(1, 1 - 0.3 * sink); c.rotate(0.1 * sink);
      c.drawImage(fr.c, -Math.round(fr.ax), -Math.round(fr.ay));
      c.globalAlpha = fade * (0.35 + 0.35 * cl); c.drawImage(G.tintOf ? G.tintOf(fr.c, '#1a0808') : fr.c, -Math.round(fr.ax), -Math.round(fr.ay));
      if (r) { c.globalAlpha = fade * clamp01(r.t / 0.5) * 0.8; c.drawImage(G.tintOf ? G.tintOf(fr.c, '#ff7a1a') : fr.c, -Math.round(fr.ax), -Math.round(fr.ay)); }
      c.restore();
      if (!r && Math.random() < 0.3) { c.fillStyle = 'rgba(120,30,10,0.6)'; c.fillRect((f.x + (Math.random() - 0.5) * 40) | 0, (f.y - Math.random() * 60) | 0, 1, 1); }
    }
    // the chains of the pit: out of the ground, over her, staked down; they heat up as she stirs and burst when she rises
    const wrap = ease((f.t - 0.2) / 0.7), heat = r ? clamp01(r.t / 0.6) : 0, sinkH = fh * (1 - 0.3 * ease(f.t / 1.1));
    if (r && r.t > 0.62 && !r.burst) { r.burst = true; if (B.api) { G.Sfx.play('clank'); G.Sfx.play('boom');
      for (const [ox, oy, , fy] of BINDS) for (let i = 0; i < 6; i++) { const x = f.x + ox * (0.3 + i * 0.12), y = f.y + oy * 0.5, a = Math.random() * 6.283, v = 60 + Math.random() * 120;
        if (B.parts && B.parts.length < 1400) B.parts.push({ k: 'gib', x, y, z: sinkH * fy * (1 - i * 0.12), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.4, vz: 60 + Math.random() * 80, life: 3, c: i % 2 ? '#ffb060' : '#6a6470', w: 2, h: 1, g: 360, bounce: 1, dry: true }); } } }
    if (wrap > 0 && !(r && r.burst)) {
      const sp = heat > 0.66 ? BOUND_H : heat > 0.2 ? BOUND_W : BOUND, jit = heat > 0.3 ? (Math.random() - 0.5) * 1.6 * heat : 0;
      for (const [ox, oy, bxo, fy] of BINDS) {
        const sx = f.x + ox, sy = f.y + oy, ex = f.x + bxo * (f.face || -1), ey = f.y - sinkH * fy;
        const tx = sx + (ex - sx) * wrap, ty = sy + (ey - sy) * wrap;
        G.drawRope(c, boundRope(tx + jit, ty + jit, sx, sy, 6 * wrap, sp), 0, 0, 1);
      }
    }
    if (r) { // a pillar of hellfire, and her unchained form climbing up out of it
      const a = clamp01(r.t / 0.4) * (1 - clamp01((r.t - 2.6) / 0.4)), colH = 40 + 170 * ease(r.t / 1.2), w0 = 32 + 18 * Math.sin(t * 7);
      const gr = c.createLinearGradient(0, f.y - colH, 0, f.y); gr.addColorStop(0, 'rgba(255,122,26,0)'); gr.addColorStop(0.5, `rgba(255,122,26,${0.35 * a})`); gr.addColorStop(1, `rgba(196,40,10,${0.55 * a})`);
      c.fillStyle = gr; c.fillRect(f.x - w0 / 2, f.y - colH, w0, colH);
      c.fillStyle = `rgba(255,240,176,${0.55 * a})`; c.fillRect(f.x - 3, f.y - colH * 0.9, 6, colH * 0.9);
      c.strokeStyle = `rgba(255,160,48,${0.8 * a})`; c.lineWidth = 2; c.beginPath(); c.ellipse(f.x, f.y, 30 + 42 * ease(r.t / 1.4), 10 + 14 * ease(r.t / 1.4), 0, 0, 7); c.stroke();
      if (r.t > 0.7 && !r.spawned) {
        let S2 = null; try { S2 = G.Art.sprite('chainqueen2', 1); } catch (e) { S2 = null; }
        if (S2) { const fr = S2.atk[0], up = ease((r.t - 0.7) / 1.4), sc = 0.82 + 0.18 * up;
          c.save(); c.beginPath(); c.rect(f.x - 220, f.y - 420, 440, 420 + 2); c.clip();
          c.translate(Math.round(f.x), Math.round(f.y + (1 - up) * fr.ay * 0.95)); if ((f.face || -1) < 0) c.scale(-1, 1); c.scale(sc, sc);
          c.drawImage(fr.c, -Math.round(fr.ax), -Math.round(fr.ay));
          c.globalAlpha = 0.5 * (1 - up); c.drawImage(G.tintOf ? G.tintOf(fr.c, '#ff9a3a') : fr.c, -Math.round(fr.ax), -Math.round(fr.ay));
          c.restore(); }
      }
    }
    return true;
  }
  const riseFx = (api, f, dt) => { if (Math.random() < dt * 40) embers(api, f.x + (Math.random() - 0.5) * 50, f.y + (Math.random() - 0.5) * 10, 2, 1, 30); };

  // ======================================================================================
  // ARMIES, THE CONTROLLER AND THE REGISTRY ENTRY
  // ======================================================================================
  // the Chained Court: her two chain-devil wardens in front, hellhounds on their leashes, lemures shuffling ahead, an imp
  // flitting at the back; always the same (a hand-made boss wave)
  const COURT = [['chain_devil', 2, 388, 92], ['chain_devil', 2, 388, 200], ['hellhound', 2, 414, 146], ['lemure', 2, 362, 124], ['lemure', 2, 362, 168], ['imp', 2, 500, 146]];
  function army(st) {
    const s = G.Run && G.Run.s;
    if (s && s[PK] === 2) return army2(); // a reload mid-way through her last stand
    const a = COURT.filter(([id]) => G.UNITS[id]).map(([id, tier, x, y], i) => ({ card: { id, kind: 'unit', tier, uid: 'e' + i }, x, y }));
    a.push({ card: { id: ID, kind: 'unit', tier: 1, boss: true, uid: 'boss' }, x: G.BOSS_X, y: 146 });
    return a;
  }
  // phase 2 after a reload: the fight restarts in her last form, with a small escort of her bound
  function army2() {
    const a = [{ card: { id: ID2, kind: 'unit', tier: 1, boss: true, uid: 'boss2' }, x: G.BOSS_X, y: 146 }];
    if (G.UNITS.chain_devil) a.push({ card: { id: 'chain_devil', kind: 'unit', tier: 2, uid: 'e0' }, x: 470, y: 96 }, { card: { id: 'chain_devil', kind: 'unit', tier: 2, uid: 'e1' }, x: 470, y: 196 });
    if (G.UNITS.hellhound) a.push({ card: { id: 'hellhound', kind: 'unit', tier: 2, uid: 'e2' }, x: 430, y: 146 });
    return a;
  }
  function isFinal(kind, s) { const FB = FBm(); return !!FB && !!G.UNITS[ID] && FB.is(ID, kind, s); }
  function scene(getB, s, restart) {
    addFlavor(); addVoice();
    const FB = FBm(); if (!FB || !FB.controller) return null;
    const ctl = FB.controller(getB, s, restart, { phaseKey: PK, p1Key: P1K, revive, sprite2: 'chainqueen2', riseAt: 2.6, spawnAt: 2.2,
      col: { husk: '#1a0808', a: '#ff7a1a', b: '#c4280a', core: '#fff0b0', ring: '#ffa030', tint: '#ff9a3a' }, riseFx, cine, drawWorld });
    API._ctl = ctl; // (a peek for the test scripts: the cinematic's clock)
    return ctl;
  }
  const API = { id: ID, isFinal, army, army2, scene, revive, handSprite, armTile, armSprites, _ctl: null };
  const entry = { id: ID, name: 'Vexhara, the Chain Queen', unit: ID, unit2: ID2, phaseKey: PK, p1Key: P1K, fallLine: 'Vexhara falls, and her chains go slack. The land is yours.', army, army2, scene, revive, handSprite, isFinal, api: API };
  if (G.FinalBoss && G.FinalBoss.register) G.FinalBoss.register(entry); else { const L = (G.FINAL_BOSSES = G.FINAL_BOSSES || []); const i = L.findIndex((x) => x.id === ID); if (i >= 0) L[i] = entry; else L.push(entry); }
  G.FinalBoss3 = API;
})();
