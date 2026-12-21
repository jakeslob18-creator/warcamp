// Warcamp — props: big creatures tear rocks, logs, spires of stone and whole trees out of the field.
// They hurl them at flyers and shooters they can't reach (the bigger the thing, the harder it hits; heavy ones splash and can
// knock a flyer out of the sky), and a brute with bare fists may strip a tree of its branches with a few swipes of its hand and
// fight with the trunk as a club (+50% melee damage until it splinters). Nothing can lift a thing bigger than itself:
// a prop's mass is in the same units as a unit's radius.
//
// The field side lives in terrain.js (T.pickables / T.takeProp / T.dropProp / T.liftOf). Hooks elsewhere, all one-liners:
//   battle.js  G.Props.tick(api, u, t, d, reach, dt) each step before the melee-vs-flyer branch (true = it drove the unit),
//              melee damage × G.Props.dmgMul(u), G.Props.clubHit(api, u) when a club blow comes down
//   fx.js      G.Props.drawHeld(c, u, f, time, front) inside the unit's own transform (behind and in front of the body),
//              G.Props.drawProj(ctx, p, x, y) for projectiles of kind 'prop'
(() => {
  const P = G.Props = {
    CLUB_MUL: 1.5,      // tree-club melee damage multiplier
    CLUB_HITS: 12,      // blows before a club splinters (bigger trunks last a little longer)
    SEEK_R: 110,        // how far a giant walks for something to throw
    SEEK_FLY: 150,      // ... when it's a flyer it can't otherwise touch (worth a longer walk)
    FAR: true,          // also when the enemy is still a way off: it softens them up on the way in (THROW-AI)
    FAR_GAP: 70,        // 'a way off': this much beyond its reach
    FAR_DETOUR: 45,     // ... and only for something more or less on the way (extra walking, px)
    CLUB_R: 60,         // ... or for a tree to make a club of (only one close by: a long detour costs more than the club gives)
    THROW_MAX: 250,     // farthest throw
    RANGED: true,       // also at a shooter it has been chasing a while (only with something to hand on the way)
    off: false,
    stats: { picks: 0, throws: 0, hits: 0, clubs: 0, clubHits: 0, breaks: 0, runs: { fly: 0, shooter: 0, far: 0 } },
  };
  // who lifts: big brutes with hands (a unit file can opt in with liftProps: true, and clubs: true for the tree club)
  const LIFT = { hill_giant: 1, forest_troll: 1, cyclops: 1, frost_giant: 1, fire_giant: 1, storm_giant: 1, stone_golem: 1, ice_golem: 1, lava_golem: 1,
    steel_construct: 1, earth_elemental: 1, colossus: 1, giant_ape: 1, yeti: 1, goblin_mech: 1, goblin_stomper: 1,
    ogre: 1, black_orc: 1, minotaur: 1, skeleton_minotaur: 1, ent: 1 }; // (big bodies with hands; the heavy ones only manage rocks)
  // who fights with a tree: the bare-fisted ones (a lava golem would only set it alight; machines keep their own fists)
  const CLUB = { cyclops: 1, giant_ape: 1, yeti: 1, colossus: 1, stone_golem: 1, ice_golem: 1, steel_construct: 1, earth_elemental: 1 };
  const NOTREE = { goblin_mech: 1, goblin_stomper: 1 }; // machines grab rocks and logs, they don't strip trees
  P.canLift = (u) => !P.off && !!(LIFT[u.def.id] || u.def.liftProps) && !u.def.fly && !u.def.holeFight;
  // (and big weapon-wielders too: the user asked for it. They lay their own weapon by while they swing the trunk; js/fx.js
  // draws them empty-handed under it, and when it snaps they have their own again)
  P.canClub = (u) => P.canLift(u) && !NOTREE[u.def.id] && (!!(CLUB[u.def.id] || u.def.clubs) || u.def.weapon === 'fists' || !!(G.weaponClass && G.weaponClass(u.def.weapon)));
  P.dmgMul = (u) => (u.club ? P.CLUB_MUL : 1);

  const LIFT_T = { rock: 0.42, log: 0.5, spire: 0.45, tree: 0.62 }, SWIPE = 0.36, STRIPS = 3, AIM_T = 0.32, THROW_T = 0.26;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k);

  // ---------- what a tree is made of ----------
  const BARK = { oak: '#6a4628', maple: '#6a4628', frozentree: '#5a6a78', birch: '#e8e4d8', frostbirch: '#e4e6e8', fir: '#4e3220', snowfir: '#4a3424', willow: '#5a4028',
    charred: '#2a1e18', embertree: '#241818', shroomA: '#e8dcc4', shroomC: '#e8dcc4', shroomB: '#c8d8e8', thorn: '#5a2418', weeper: '#3a2e42', bonetree: '#c8b898' };
  const LEAF = { oak: ['#2e6a24', '#3f8a2e', '#6ab84a'], maple: ['#a8441a', '#d0651e', '#f4a040'], frozentree: ['#6a9ab8', '#9cc8e2', '#eef8ff'], birch: ['#6a8a24', '#8aac34', '#c4dc6a'],
    frostbirch: ['#ffffff', '#bfe8ff', '#d8d4cc'], fir: ['#22543a', '#2f6e4a', '#5aa070'], snowfir: ['#24504a', '#33665c', '#f0f6fa'], willow: ['#3f7a28', '#5a9a34', '#9ad064'],
    charred: ['#3a2a22', '#5a4a42', '#c0461a'], embertree: ['#ff8a2a', '#ff6a1a', '#3a2a22'], shroomA: ['#b8302a', '#e04a3a', '#fff4e8'], shroomC: ['#6a3aa8', '#9060d0', '#d8c0ff'],
    shroomB: ['#2a4ab0', '#4a7ae0', '#bfe8ff'], thorn: ['#6a2418', '#4a1612', '#2a0e0a'], weeper: ['#4a3e52', '#3a2e42', '#7affb0'], bonetree: ['#e8dcc0', '#c8b898', '#9a8a6c'] };
  const IMG = new Map();
  // the stripped trunk: drawn lying along +x, the thin top of the tree (the grip) at x≈1, its snapped root end (the head) at x≈len
  P.trunkImg = (sp, mass, burnt) => {
    const key = `${sp}:${mass}:${burnt ? 1 : 0}`; let c = IMG.get(key); if (c) return c;
    const A = G.Art, L = Math.round(12 + mass * 1.7), th = Math.round(3.2 + mass * 0.26), W = L + 5, H = th + 9, cy = H / 2, Rr = A.rng(mass * 31 + (sp || 'x').length * 7);
    const [cv, g] = A.canvas(W, H), Pn = A.pen(g), shroom = /^shroom/.test(sp || '');
    const bark = burnt ? '#241a14' : BARK[sp] || '#6a4628', dk = A.shade(bark, -0.32), lt = A.shade(bark, 0.22), r0 = th * 0.3, r1 = th * 0.52;
    Pn.p([[1, cy - r0], [L - 2, cy - r1], [L - 2, cy + r1], [1, cy + r0]], bark); // the shaft, tapering to the grip
    Pn.p([[1, cy - r0], [L - 2, cy - r1], [L - 2, cy - r1 + 1.3], [1, cy - r0 + 0.9]], lt); // lit along the top
    Pn.p([[1, cy + r0 - 0.9], [L - 2, cy + r1 - 1.4], [L - 2, cy + r1], [1, cy + r0]], dk); // shadowed beneath
    Pn.e(L - 1.6, cy, 2, r1 + 0.8, A.shade(bark, -0.08)); // the root flare: the business end
    if (shroom) { Pn.e(L - 1.2, cy, 2.6, r1 + 1.6, A.shade(bark, -0.12)); Pn.e(4, cy, 1.4, r0 + 1.4, A.shade(bark, -0.18)); } // a mushroom stalk: bulbous foot, the torn ring under its cap
    else for (let k = -1; k <= 1; k++) Pn.l(L - 2, cy + k * r1 * 0.7, L + 2, cy + k * (r1 + 2.2) + (Rr() - 0.5), 1.1, dk); // snapped roots
    const n = shroom ? 0 : 2 + (mass > 11 ? 1 : 0);
    for (let i = 0; i < n; i++) { const x = 6 + (i + 0.5) * (L - 13) / n, s = i % 2 ? 1 : -1, rr = lerp(r0, r1, x / L); // branch stubs, swept back toward the grip
      Pn.l(x, cy + s * rr * 0.7, x - 2.6, cy + s * (rr + 2.4), 1.1, bark); Pn.px(x - 2.6, cy + s * (rr + 2.4), lt); }
    for (let i = 0; i < 3; i++) { const x = 4 + Rr() * (L - 9); Pn.l(x, cy - 0.4, x + 3 + Rr() * 3, cy + 0.4, 0.6, dk); } // grain
    if (!shroom) { Pn.e(L * 0.55, cy - 0.3, 1.2, 1, dk); Pn.px(L * 0.55, cy - 0.3, '#140c08'); } // a knot
    if (sp === 'birch' || sp === 'frostbirch') for (let i = 0; i < 4; i++) Pn.r(3 + i * (L - 8) / 4 + Rr() * 2, cy - r0 * 0.6, 1.5, 1, '#2a2a2a');
    if (sp === 'embertree' && !burnt) { Pn.l(L * 0.3, cy, L * 0.5, cy + 0.6, 0.8, '#ff6a1a'); Pn.px(L * 0.7, cy - 0.5, '#ffb040'); }
    if (sp === 'frozentree' || sp === 'snowfir' || sp === 'frostbirch') Pn.l(3, cy - r0 + 0.3, L - 4, cy - r1 + 0.4, 0.8, '#eef6fa');
    c = A.finish(cv, { seed: mass * 7 + 3, noise: 0.08 }) || cv; c.len = L; IMG.set(key, c); return c;
  };

  // ---------- where a unit's hands are (frames from js/units/giants.js carry them; the rest are estimated) ----------
  const kindOf = (u) => (u.swing > 0 ? (u.swing > P.upT(u) ? 'up' : 'down') : 'walk');
  // the attack frame shows the raised arm until this much of the swing is left: a club holder brings the blow down a
  // touch earlier, so the trunk lands as the hit does (fx.js asks; the hit lands 0.1s into a 0.25s swing)
  P.upT = (u) => (u.club && u.atkVar === 'sweep' ? 9 : u.club && !u._lash ? 0.16 : u._lash ? 0.23 : 0.13); // (a club swept flat round is held low throughout)
  const handOf = (u, f, kind) => {
    if (f && f.hand) return f.hand[1] > 0 ? [f.hand[0] - f.ax, f.hand[1] - f.ay] : f.hand.slice(); // (the giants record it on the canvas, the orcs from the anchor: a point on the canvas is never above its top edge)
    if (f && f.grip) return f.grip.slice(); // (anchor space: rigs that record their fist for the club)
    if (f && f.joints && f.joints.haF) return f.joints.haF.slice(); // (the ragdoll rig's near hand, anchor space)
    const h = (f && f.h) || u.spr.h || 40, fc = f && f.face;
    if (kind === 'up') return fc ? [fc.x - f.ax - 2, fc.y - f.ay - fc.r - 5] : [u.rad * 0.2, -h * 1.05];
    if (kind === 'down') return [Math.max(u.rad * 1.3, fc ? fc.x - f.ax + 4 : 0), -h * 0.45];
    return [u.rad * 0.8, -h * 0.38];
  };
  const upHand = (u) => handOf(u, u.spr.atk && u.spr.atk[0], 'up'), downHand = (u) => handOf(u, u.spr.atk && u.spr.atk[1], 'down');
  // the near hand drawn back / swept out front at the same height (a giant's flat sweep frames, a golem's haymaker)
  const sweepHands = (u) => { const S = u.spr, sv = S.atkV && S.atkV.sweep, f0 = S.atk && S.atk[0], f1 = S.atk && S.atk[1];
    if (sv && sv[0].hand && sv[1].hand) return { back: handOf(u, sv[0]), front: handOf(u, sv[1]), v: 'sweep' };
    if (f0 && f0.hand && f1 && f1.hand) return { back: handOf(u, f0), front: handOf(u, f1), v: 0 };
    const dn = handOf(u, f1, 'down'); return { back: [-u.rad * 0.5, dn[1]], front: dn, v: 0 }; };
  // the tree tipped over and tucked under the far arm, its crown out in front: the near hand swipes along it, root to tip
  const stripAxis = (u) => { const { back, front } = sweepHands(u), y = (back[1] + front[1]) / 2 + 3;
    return { root: [u.rad * 0.05, y + 2], ang: -0.3, back, front }; };
  const hasHands = (u) => !!(u.spr.atk && u.spr.atk[0] && u.spr.atk[0].hand);
  const overhead = (u, H) => { const long = !!H.trunk || H.kind === 'log', im = H.trunk || H.img, ph = long ? Math.min(im.height, 12) : im.height;
    if (!hasHands(u)) { const f = u.spr.atk && u.spr.atk[0], top = G.headH && f ? G.headH(f) : u.spr.h; // no hand data: borne on top of the head
      return [f && f.face ? f.face.x - f.ax : u.rad * 0.3, -top - ph * (long ? 0.35 : 0.3)]; }
    const up = upHand(u); return [up[0] + (long ? 3 : -1), up[1] - ph * (long ? 0.5 : 0.42)]; };

  // ---------- choosing ----------
  const alive = (v) => v && v.alive && !v.gone && !(v.invis > 0);
  const claimed = (o, u) => o.claim && o.claim !== u && o.claim.alive && o.claim.lift && o.claim.lift.o === o;
  const engaged = (api, u) => api.enemies(u).some((v) => !api.flying(v) && !(v.def.ranged && !v.meleeMode) && api.dist(u, v) < u.rad + v.rad + Math.max(v.range || 0, 14) + 6);
  const bounds = (T) => ({ x0: (T.campX || 0) + 10, x1: T.wallX ? T.wallX - 8 : T.W - 8, y0: T.Y0 != null ? T.Y0 + 2 : 28, y1: T.Y1 != null ? T.Y1 - 2 : T.H - 8 });
  // something it can't otherwise reach: a flyer out of reach, or a shooter it has chased for a while without closing in
  const wantsThrow = (api, u, v, far) => alive(v) && api.dist(u, v) < P.THROW_MAX && ((api.flying(v) && !api.reachUp(u, v)) || (!api.flying(v) && v.def.ranged && !v.meleeMode)
    || (far && !api.flying(v) && api.dist(u, v) > u.range + u.rad + v.rad + 24 && !engaged(api, u))); // (far: still out of reach, and nobody on top of it)
  const throwTarget = (api, u, t, d, reach) => {
    if (!alive(t) || d > P.THROW_MAX) return null;
    if (api.flying(t) && !api.reachUp(u, t)) return t;
    if (P.RANGED && !api.flying(t) && t.def.ranged && !t.meleeMode && d > reach + 36 && (u._chS || 0) > 3.5) return t; // a shooter it just can't catch
    if (P.FAR && !api.flying(t) && d > reach + P.FAR_GAP && !engaged(api, u)) { // the enemy is still a way off: worth a boulder into them on the way in if they're bunched up
      let n = 0; for (const v of api.B.units) if (alive(v) && v.team === t.team && !api.flying(v) && api.dist(v, t) < 44) n++;
      if (n >= 2 || t.def.ranged) { u._farT = true; return t; } }
    return null;
  };
  const choose = (api, u, tgt, goal, far) => {
    const T = api.T, Bd = bounds(T); let best = null, bs = -1e9, D = tgt ? api.dist(u, tgt) : 0;
    for (const c of T.pickables(u.x, u.y, goal === 'club' ? P.CLUB_R : tgt && api.flying(tgt) ? P.SEEK_FLY : P.SEEK_R, u.rad)) {
      if (claimed(c.o, u) || (goal === 'club' && (c.kind !== 'tree' || c.mass < 6)) || (c.kind === 'tree' && NOTREE[u.def.id])) continue;
      const off = u.rad * 0.55 + 3; if (c.x - off < Bd.x0 && c.x + off > Bd.x1) continue;
      const dd = Math.hypot(c.x - u.x, c.y - u.y); let s = -dd;
      if (goal === 'throw') { const dv = Math.hypot(c.x - tgt.x, c.y - tgt.y); if (dv > P.THROW_MAX - 20) continue;
        if (!api.flying(tgt) && (far ? dd > 90 || dd + dv - D > P.FAR_DETOUR || dv < 30 : dd > 40 || dv > D - 10)) continue; // chasing a shooter: only something right there, on the way (far: roughly on the way in, and not so close to them it's a melee anyway)
        s += c.mass * 4 - (c.kind === 'tree' ? 26 : 0) - Math.max(0, dv - api.dist(u, tgt)) * 0.6; } // heavier hits harder; a tree wants stripping first; don't wander off from the target
      else s += c.mass * 2;
      if (s > bs) { bs = s; best = c; } }
    return best;
  };
  const begin = (api, u, c, goal, tgt, far) => { c.o.claim = u; u.lift = { o: c.o, kind: c.kind, mass: c.mass, goal, tgt, far: !!far, phase: 'go', t: 0, last: api.B.time, side: Math.sign(c.x - u.x) || u.face || 1, held: null };
    if (goal === 'throw') P.stats.runs[far ? 'far' : api.flying(tgt) ? 'fly' : 'shooter']++; };
  const done = (api, u, cd) => { const L = u.lift; if (L && L.o && L.o.claim === u) L.o.claim = null; u.lift = null; u.propCd = cd; };

  // a big brute that could lift something near enough to throw at t: it waits for that (it hits harder than its own weapon)
  P.prefer = (api, u, t) => {
    if (P.off || !api.T || !api.T.pickables || !P.canLift(u) || u.club || u.alt >= 6 || u.z > 1 || u.held || (u._propT && api.B.time - u._propT < 6)) return false; // (just thrown one: its own weapon meanwhile)
    if (!u.lift && u.propCd > 0.3) return false; // a run for a rock was just called off (stunned, slowed, lost the line): don't stand idle through the cooldown, throw what it has
    if (u._prefT > api.B.time) return u._prefV; u._prefT = api.B.time + 0.5;
    return (u._prefV = !!choose(api, u, t, 'throw', false));
  };
  // ---------- the step ----------
  P.tick = (api, u, t, d, reach, dt) => {
    if (P.off || !api.T || !api.T.pickables) return false;
    hook(api);
    const B = api.B, L = u.lift;
    if (L) { if (B.time - L.last > 0.3) { drop(api, u); return false; } L.last = B.time; return run(api, u, t, d, reach, dt, L); } // interrupted (stunned, grabbed, casting): it lets go
    if (!P.canLift(u) || u.alt >= 6 || u.z > 1 || u.pend || u.channel || u.held || (api.rngd && api.rngd(u))) return false;
    if (u.propCd == null) u.propCd = 0.8 + api.R() * 1.6;
    u.propCd -= dt;
    if (u._chT !== t) { u._chT = t; u._chS = 0; } if (d > reach + 8) u._chS = (u._chS || 0) + dt; else u._chS = 0; // how long it has been chasing this target
    if (u.propCd > 0 || (u._pScan = (u._pScan || 0) - dt) > 0) return false;
    u._pScan = 0.35;
    u._farT = false; const want = throwTarget(api, u, t, d, reach), far = u._farT;
    if (want) {
      if (u.club && !far) { flingClub(api, u, want); return true; } // the club itself goes (but not just to open a fight it's walking into anyway)
      const c = choose(api, u, want, 'throw', far); if (c) { begin(api, u, c, 'throw', want, far); return true; }
    } else if (!u.club && P.canClub(u) && !(u.clubCd > B.time) && d > reach + 14 && api.R() < 0.45 && !engaged(api, u)) {
      const c = choose(api, u, null, 'club'); if (c) { begin(api, u, c, 'club', null); return true; }
    }
    return false;
  };
  const hold = (u, sw, v) => { u.swing = sw; u.atkVar = v || 0; u.swingKind = 'melee'; if (u._bt != null && u._bt < 0.6) u._bt = 0.6; }; // (the cyclops waits with his own boulder trick)
  function run(api, u, t, d, reach, dt, L) {
    const T = api.T; L.t += dt;
    if (L.phase === 'go') {
      const o = L.o, info = (T.decor.includes(o) || T.trees.includes(o)) ? T.liftOf(o) : null;
      if (!info || info.mass > u.rad || (L.goal === 'club' && info.kind !== 'tree')) { done(api, u, 1); return false; } // smashed, burnt or felled meanwhile
      L.kind = info.kind; L.mass = info.mass;
      // (a flyer dipping in for a strike doesn't call it off at once: it'll be back up in a moment)
      if (L.goal === 'throw' ? !wantsThrow(api, u, L.tgt, L.far) : engaged(api, u)) { if ((L.bad = (L.bad || 0) + dt) > (L.goal === 'throw' && alive(L.tgt) ? 0.7 : 0.1)) { done(api, u, 1.2); return false; } } else L.bad = 0;
      if (L.t > 4) { done(api, u, 2.5); return false; }
      const Bd = bounds(T), off = u.rad * 0.55 + 3; let s = L.side, sx = o.x - s * off; if (sx < Bd.x0 || sx > Bd.x1) { s = -s; sx = o.x - s * off; L.side = s; }
      const sy = clamp(o.y + 0.5, Bd.y0, Bd.y1);
      if (Math.hypot(sx - u.x, sy - u.y) > 4.5) { api.moveTo(u, sx, sy, 1.1, dt); return true; }
      // there: tear it up
      api.faceTo(u, o.x); const H = T.takeProp(o); if (!H) { done(api, u, 1); return false; }
      L.held = H; L.kind = H.kind; L.mass = H.mass; L.phase = 'lift'; L.t = 0; L.dur = LIFT_T[H.kind] || 0.45; L.dx0 = Math.max(4, Math.abs(o.x - u.x)); P.stats.picks++;
      api.FX.dust(o.x, o.y, 5 + (H.mass * 0.6 | 0));
      if (H.kind === 'tree' && api.FX.clods) api.FX.clods(o.x, o.y, 8 + (H.mass * 0.5 | 0), T.dirtCol ? T.dirtCol() : null);
      api.S.play(H.mass >= 10 ? 'thud' : 'pickup');
      return true;
    }
    if (L.phase === 'lift') {
      hold(u, L.kind === 'tree' || L.t < L.dur * 0.5 ? 0.1 : 0.3);
      if (L.t >= L.dur) { L.t = 0;
        if (L.kind === 'tree') L.phase = 'strip';
        else if (L.goal === 'throw') L.phase = 'aim';
        else { drop(api, u); return false; } }
      return true;
    }
    if (L.phase === 'strip') {
      const k = L.t % SWIPE, down = k >= SWIPE * 0.38; hold(u, down ? 0.1 : 0.3, sweepHands(u).v); // hand drawn back, then swept out along the trunk
      if (down && !L.held.burnt) leaves(api, u, L, (k - SWIPE * 0.38) / (SWIPE * 0.62), dt);
      if (down && !L._sw) { L._sw = 1; api.S.play('swish'); } else if (!down) L._sw = 0;
      if (L.t >= SWIPE * STRIPS) {
        L.held.trunk = P.trunkImg(L.held.sp, L.mass, L.held.burnt); L.held.stripped = true; L.t = 0;
        const v = L.goal === 'throw' && wantsThrow(api, u, L.tgt) ? L.tgt : null;
        if (!v && P.canClub(u) && !u.club) { makeClub(api, u, L); return true; }
        L.phase = 'aim'; }
      return true;
    }
    if (L.phase === 'aim') {
      hold(u, 0.3);
      let v = alive(L.tgt) && api.dist(u, L.tgt) < P.THROW_MAX ? L.tgt : null; // (one that swoops in close gets it point-blank)
      if (!v) { let bd = 1e9; for (const w of api.enemies(u)) if (wantsThrow(api, u, w)) { const dd = api.dist(u, w); if (dd < bd) { bd = dd; v = w; } } }
      if (!v && alive(t) && api.dist(u, t) < P.THROW_MAX) v = t; // nothing it can't reach: it goes at whoever it was after
      if (!v) { if (L.kind === 'tree' && P.canClub(u) && !u.club) makeClub(api, u, L); else drop(api, u); return true; }
      L.tgt = v; api.faceTo(u, v.x);
      if (L.t >= AIM_T) { release(api, u, L, v); L.phase = 'throw'; L.t = 0; }
      return true;
    }
    if (L.phase === 'throw') { hold(u, 0.1); if (L.t >= THROW_T) { u.lift = null; u.propCd = (u.tier >= 3 ? 4 : 5) + api.R() * 3; u.atkT = Math.max(u.atkT, 0.3); } return true; }
    u.lift = null; return false;
  }
  // a few swipes of the hand: leaves, twigs (or cap and crystal bits) burst off where the hand passes down the trunk
  function leaves(api, u, L, q, dt) {
    const B = api.B; if (!B.parts || B.parts.length > 1200) return;
    const ax = stripAxis(u), len = Math.max(20, (L.held.img.height || 40) * 0.95), qq = clamp(q, 0, 1);
    const lx = Math.min(ax.root[0] + len, lerp(ax.back[0], ax.front[0] + 10, qq)), ly = ax.root[1] + (lx - ax.root[0]) * Math.tan(ax.ang) - 3; // where the hand is along it
    const cols = LEAF[L.held.sp] || LEAF.oak, R = api.R, n = Math.min(4, Math.round(dt * 70 + R())), twigC = BARK[L.held.sp] ? G.Art.shade(BARK[L.held.sp], -0.15) : '#5a3a22';
    for (let i = 0; i < n; i++) {
      const twig = R() < 0.22, wx = u.x + u.face * (lx + (R() - 0.5) * 8), z = -ly + u.alt + u.z + (R() - 0.5) * 6;
      B.parts.push(twig ? { k: 'gib', x: wx, y: u.y + (R() - 0.5) * 4, z, vx: u.face * (20 + R() * 60), vy: (R() - 0.5) * 24, vz: 20 + R() * 50, life: 3, c: twigC, w: 2, h: 1, g: 300, bounce: 1, dry: true }
        : { k: 'p', x: wx, y: u.y + (R() - 0.5) * 4, z, vx: u.face * (15 + R() * 55) * (R() < 0.8 ? 1 : -1), vy: (R() - 0.5) * 22, vz: 10 + R() * 40, life: 1.1 + R() * 0.9, c: cols[(R() * cols.length) | 0], s: R() < 0.3 ? 2 : 1, g: 45, fade: 1, wind: 12 });
    }
  }
  function makeClub(api, u, L) {
    const m = L.mass; u.club = { mass: m, sp: L.held.sp, burnt: L.held.burnt, img: L.held.trunk || P.trunkImg(L.held.sp, m, L.held.burnt), hits: P.CLUB_HITS + Math.max(0, ((m - 8) * 0.4) | 0) };
    u.club.max = u.club.hits; u.lift = null; u.propCd = 1.5; P.stats.clubs++;
    api.text(u.x, u.y - u.alt - u.z - u.spr.h - 8, 'Tree club!', '#e8d0a0', 0.9);
  }
  P.clubHit = (api, u) => {
    const c = u.club; if (!c) return; P.stats.clubHits++;
    if (--c.hits > 0) return;
    u.club = null; u.clubCd = api.B.time + 5 + api.R() * 4; P.stats.breaks++;
    const hd = handOf(u, u.spr.atk && u.spr.atk[1], 'down'), wx = u.x + u.face * hd[0];
    if (api.FX.splinters) api.FX.splinters(wx, u.y); api.text(u.x, u.y - u.alt - u.z - u.spr.h - 8, 'Snap!', '#e8d0a0', 0.8); api.S.play('thud');
  };
  // hurling a club it already holds (at a flyer that won't come down to be hit)
  function flingClub(api, u, v) {
    const c = u.club; u.club = null;
    u.lift = { phase: 'aim', t: 0, last: api.B.time, kind: 'tree', mass: c.mass, goal: 'throw', tgt: v, held: { kind: 'tree', mass: c.mass, sp: c.sp, burnt: c.burnt, img: c.img, trunk: c.img, stripped: true, seed: 1, club: true } };
  }
  function release(api, u, L, v) {
    const H = L.held, m = L.mass, dmg = u.atk * (0.8 + m * 0.09), img = H.trunk || H.img, grip = gripped(L), oh = grip ? clubThrowCentre(u, H) : overhead(u, H);
    api.shoot(u, v, { kind: 'prop', dmg, chance: 0.75, poise: dmg * 1.5, knock: 30 + m * 3, speed: 175 - m * 3.5, arc: 12 + m * 1.3,
      img, mass: m, pkind: L.kind, held: H, dir: u.face, spinR: (L.kind === 'rock' ? 9 : 6.5) - m * 0.2, rot0: grip ? (u.face < 0 ? Math.PI - WINDUP : WINDUP) : H.trunk || L.kind === 'log' ? -0.12 : L.kind === 'spire' ? Math.PI / 2 : 0, onLand: P.onLand });
    const pr = api.B.proj[api.B.proj.length - 1]; if (pr && pr.src === u && pr.kind === 'prop') { pr.z = pr.sz = u.alt + u.z - oh[1]; pr.x = pr.sx = u.x + u.face * oh[0]; }
    L.released = true; P.stats.throws++; u.swing = 0.12; u._propT = api.B.time;
  }
  // a held prop let go of (its holder stunned, grabbed or killed): it falls where it is
  function drop(api, u) {
    const L = u.lift; u.lift = null; u.propCd = 2;
    if (L && L.o && L.o.claim === u) L.o.claim = null;
    if (!L || !L.held || L.released) return;
    const H = L.held, x = u.x + u.face * Math.max(6, u.rad * 0.7), y = u.y + 1;
    if (H.kind === 'rock' || H.kind === 'spire') api.T.dropProp(H.decor || 'rock', x, y, H.seed); else api.T.dropProp('log', x, y, H.seed);
    api.FX.dust(x, y, 6); api.S.play('thud');
  }
  // the battle's own ticker: a holder that dies lets go of what it held
  function hook(api) {
    const B = api.B; if (B._propsHook) return; B._propsHook = true;
    (B.tickers || (B.tickers = [])).push(() => {
      for (const u of B.units) if (!u.alive && (u.lift || u.club)) {
        if (u.lift) drop(api, u);
        if (u.club) { api.T.dropProp('log', u.x + u.face * u.rad, u.y + 1, 1); u.club = null; } }
      return true; });
  }

  // ---------- landing ----------
  P.onLand = (api, p, hit) => {
    const B = api.B, T = api.T;
    if (p.falling) { land(api, p); return; }
    if (hit) P.stats.hits++;
    if (p.mass >= 9 && p.src) { const R = 8 + p.mass * 0.9; // a heavy one splashes whatever is around where it strikes
      for (const v of api.enemies(p.src)) { if (hit && v === p.tgt) continue; const vz = v.alt + v.z + v.spr.h * 0.5;
        if (Math.hypot(v.x - p.tx, (v.y - p.ty) * 1.25) > R + v.rad * 0.5 || Math.abs(vz - p.tz) > 28) continue;
        api.damage(p.src, v, p.dmg * 0.4, { knock: api.flying(v) ? 0 : 24 + p.mass * 2, poise: p.poise * 0.5 }); } }
    if (hit && p.tgt && p.tgt.alive && p.tgt.grounded > 2.3) api.text(p.tgt.x, p.tgt.y - p.tgt.spr.h - 10, 'Downed!', '#ffd23a', 0.9);
    if (p.tz <= 4) { land(api, p); return; }
    // it drops out of the sky (glancing off whatever it hit)
    const dir = p.dir || 1, Bd = bounds(T), R = api.R, rot = (p.rot0 || 0) + p.t * (p.spinR || 6) * dir;
    B.proj.push({ kind: 'prop', x: p.tx, y: p.ty, z: p.tz, sx: p.tx, sy: p.ty, sz: p.tz, tx: clamp(p.tx + dir * (hit ? -4 - R() * 8 : 8 + R() * 14), Bd.x0, Bd.x1), ty: clamp(p.ty + (R() - 0.5) * 8, Bd.y0, Bd.y1), tz: 0,
      t: 0, T: clamp(Math.sqrt(p.tz) * 0.075, 0.16, 0.62), arc: hit ? 6 : 2, src: p.src, tgt: null, spin: 0, img: p.img, mass: p.mass, pkind: p.pkind, held: p.held,
      dir: hit ? -dir : dir, spinR: (p.spinR || 6) * 0.7, rot0: rot, falling: true, onLand: P.onLand });
  };
  function land(api, p) {
    const B = api.B, T = api.T, FX = api.FX, m = p.mass, x = p.tx, y = p.ty, H = p.held || {};
    if (T.isWater && T.isWater(x, y)) { B.rings.push({ x, y, r: 2, R: 6 + m, t: 0.4, c: '#cfe8f4' }); FX.dust(x, y, 3); api.S.play('thud'); return; } // a splash: gone
    FX.dust(x, y, 6 + (m | 0)); api.S.play('thud');
    if (m >= 9) { if (FX.clods) FX.clods(x, y, 4 + (m * 0.6 | 0), T.dirtCol ? T.dirtCol() : null); B.shake = Math.max(B.shake || 0, m >= 12 ? 4 : 2); }
    if (p.pkind === 'rock') {
      if (m >= 10) { if (T.crater) T.crater(x, y, 4); if (T.dropProp) T.dropProp(H.decor && H.decor !== 'boulder' ? H.decor : rubble(T), x, y + 1, H.seed); } // a boulder leaves a rock behind
      else shards(api, x, y, m, '#8a8a90');
    } else if (p.pkind === 'spire') shards(api, x, y, m, T.style === 'ice' || T.style === 'snow' ? '#bfe6f8' : '#5e6270'); // stone spikes shatter
    else if (T.dropProp) T.dropProp('log', x, y + 1, H.seed || 1); // a log (or the stripped trunk) lies where it fell: someone may pick it up again
  }
  const rubble = (T) => ({ lush: 'mossrock', snow: 'snowrock', ice: 'snowrock', ash: 'lavarock', magma: 'lavarock', hell: 'lavarock', throne: 'lavarock' }[T.style] || 'rock');
  function shards(api, x, y, m, col) { const B = api.B, R = api.R; if (!B.parts) return;
    for (let i = 0; i < 6 + m; i++) B.parts.push({ k: 'gib', x: x + (R() - 0.5) * 6, y: y + (R() - 0.5) * 3, z: 2 + R() * 4, vx: (R() - 0.5) * 90, vy: (R() - 0.5) * 30, vz: 40 + R() * 70, life: 3, c: i % 3 ? col : '#4a4a50', w: 1 + (R() < 0.4 ? 1 : 0), h: 1 + (R() < 0.3 ? 1 : 0), g: 340, bounce: 1, dry: true }); }

  // ---------- drawing ----------
  // inside the unit's transform (origin at its feet, facing +x). front: 0 behind the body, 1 in front of it
  // a rock or log held overhead pushes the health bar up above it (fx.js asks)
  P.barLift = (u) => { const L = u.lift; if (!L || !L.held || L.released || !(L.phase === 'aim' || (L.phase === 'lift' && L.kind !== 'tree' && L.t > (L.dur || 0.45) * 0.5))) return 0;
    const H = L.held, im = H.trunk || H.img, oh = overhead(u, H), half = H.trunk || L.kind === 'log' ? 7 : im.height / 2;
    return Math.max(0, Math.round(half - oh[1] - (G.headH ? G.headH(u.spr.walk[0]) : u.spr.h) + 1)); };
  P.drawHeld = (c, u, f, time, front) => {
    const L = u.lift, busy = !!(L && L.held && !L.released);
    if (busy) drawLift(c, u, f, L, front);
    if (u.club) { if (busy) { if (!front) slung(c, u, f); } else drawClub(c, u, f, front); } // (its hands busy with a rock: the club is slung across its back meanwhile)
  };
  const blit = (c, im, x, y, rot, ox, oy) => { c.save(); c.translate(Math.round(x), Math.round(y)); if (rot) c.rotate(rot); c.drawImage(im, ox, oy); c.restore(); };
  function drawLift(c, u, f, L, front) {
    const H = L.held, k = clamp(L.t / (L.dur || 0.45), 0, 1);
    if (L.kind === 'tree' && !H.stripped && (L.phase === 'lift' || L.phase === 'strip')) { // the tree, held up behind the body while the near hand strips it
      if (front) return;
      const ax = stripAxis(u), im = H.img, sw = L.phase === 'lift' ? ease(k) : 1; // lifting: torn up, then tipped over into the arms
      const bx = lerp(L.dx0 || 8, ax.root[0], sw), by = lerp(0, ax.root[1], sw) + (L.phase === 'lift' && k < 0.3 ? Math.sin(L.t * 70) * 0.8 : 0), rot = lerp(0, ax.ang + Math.PI / 2, sw);
      let crown = 1;
      if (L.phase === 'strip') { const s = Math.floor(L.t / SWIPE), q = clamp(((L.t % SWIPE) - SWIPE * 0.38) / (SWIPE * 0.62), 0, 1); crown = clamp(1 - (s + q) / STRIPS, 0, 1);
        const tk = P.trunkImg(H.sp, L.mass, H.burnt); blit(c, tk, bx, by, rot + Math.PI / 2, -tk.len - 1, -(tk.height >> 1)); } // the bare trunk shows through as the crown goes
      if (crown > 0.02) { c.save(); c.translate(Math.round(bx), Math.round(by)); c.rotate(rot); if (H.flip) c.scale(-1, 1); c.globalAlpha *= crown; c.drawImage(im, -(im.width >> 1), -im.height); c.restore(); }
      return;
    }
    if (gripped(L) && L.phase === 'aim') { // a stripped trunk (or the club it was swinging) wound back for the throw: gripped by its thin end in the near fist, like the club
      const hd = handOf(u, f, 'up'), a = WINDUP + Math.sin(L.t * 9) * 0.05, im = H.trunk, r = clamp(Math.round(u.rad * 0.2), 2, 4), back = r + 3;
      if (!front) trunkAt(c, im, hd[0], hd[1], a, 1, 0, back); else { trunkAt(c, im, hd[0], hd[1], a, 1, Math.round(clamp((im.len || im.width) * 0.42, 10, 16)), back); fistAt(c, hd[0], hd[1], r, skinOf(f, hd)); }
      return; }
    const im = H.trunk || H.img, long = !!H.trunk || L.kind === 'log', spire = L.kind === 'spire' && !H.trunk, oh = overhead(u, H);
    let x, y, rot = long ? -0.12 : spire ? Math.PI / 2 - 0.25 : 0, fr = false;
    if (L.phase === 'lift') { const dn = downHand(u), p0 = [L.dx0, -im.height * 0.5], p1 = [dn[0] + 1, dn[1] + im.height * (long ? 0.1 : 0.25)];
      if (k < 0.5) { const q = ease(k * 2); x = lerp(p0[0], p1[0], q); y = lerp(p0[1], p1[1], q); fr = true; rot = spire ? lerp(0, rot, q * 0.5) : long ? lerp(0, rot, q) : 0; if (k < 0.18) x += Math.sin(L.t * 80) * 0.7; }
      else { const q = ease((k - 0.5) * 2); x = lerp(p1[0], oh[0], q); y = lerp(p1[1], oh[1], q); rot = spire ? lerp(rot * 0.5, rot, q) : rot; } }
    else { x = oh[0]; y = oh[1] + (L.phase === 'aim' ? Math.sin(L.t * 9) * 0.6 : 0); }
    if (!hasHands(u)) fr = true; // (a rig without hand points: it sits on top, in front)
    if (!!front !== fr) return;
    blit(c, im, x, y, rot, -(im.width >> 1), -(im.height >> 1));
  }
  // ---------- the tree club ----------
  // Held like a club: its thin end closed in the near fist (the fist drawn over the grip, in the unit's own skin), shouldered
  // up and back on the march with the root end behind the head, hoisted further back overhead on the wind-up, brought down
  // in an arc in front so the root head lands as the hit does, then swung back up onto the shoulder. A side sweep swings
  // it flat round at the waist. The biggest brutes close their far fist round it too when that hand is near the shaft.
  const CARRY = -2.12, WINDUP = -2.78, STRIKE = 0.52;
  const farHandOf = (f) => f ? (f.handF ? (f.handF[1] > 0 ? [f.handF[0] - f.ax, f.handF[1] - f.ay] : f.handF.slice()) : f.gripF ? f.gripF.slice() : f.joints && f.joints.haB ? f.joints.haB.slice() : null) : null;
  const SKIN = new WeakMap();
  const skinOf = (f, hp) => { // the fist's colour, picked off the frame where its hand is drawn (cached per frame)
    if (!f || !f.c) return ['#a07850', '#6a4a30', '#c8a070', '#3c2818']; const got = SKIN.get(f.c); if (got) return got;
    const px = [];
    try { const x0 = Math.max(0, Math.round(f.ax + hp[0]) - 3), y0 = Math.max(0, Math.round(f.ay + hp[1]) - 3), d = f.c.getContext('2d').getImageData(x0, y0, 7, 7).data;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] > 120) px.push([d[i], d[i + 1], d[i + 2]]); } catch (e) {}
    px.sort((p, q) => p[0] + p[1] + p[2] - q[0] - q[1] - q[2]); // the lit side of the knuckles, not the outline or the shadow under them
    const base = px.length ? px[Math.min(px.length - 1, (px.length * 0.7) | 0)] : [160, 120, 80], m = (k) => `rgb(${Math.min(255, base[0] * k) | 0},${Math.min(255, base[1] * k) | 0},${Math.min(255, base[2] * k) | 0})`;
    const out = [m(1), m(0.66), m(1.22), m(0.38)]; SKIN.set(f.c, out); return out; };
  // where the club is in the swing: { a: angle (0 = straight out in front, -π/2 = upright), sx: its length along x (the
  // flat sweep foreshortens it), front: drawn before (false) or after (true) the body, blur: [angle back, alpha] ghosts }
  // The blow is aimed through the body of what it is hitting (when there is one in reach), and never into the ground.
  const clubPose = (u, hd, L) => {
    const T0 = u._lash ? 0.34 : 0.25, sw = u.swing || 0, bob = u.moving ? Math.sin((u.anim || 0) * Math.PI / 2) * 0.07 : 0;
    // carried up and back over the shoulder; a knuckle-walker, its fist down at the ground, drags it behind it instead
    const carry = hd[1] > -((u.spr && u.spr.h) || 40) * 0.2 ? -Math.PI - Math.asin(clamp((-1 - hd[1]) / L, 0, 0.5)) + bob * 0.5 : CARRY + bob;
    if (sw <= 0 || sw > T0 + 1e-3) return { a: carry, sx: 1, front: false };
    const p = clamp(1 - sw / T0, 0, 1), floor = Math.asin(clamp((-1 - hd[1]) / L, -1, 1)); // (the steepest it can point down without going into the ground)
    let strike = STRIKE; const v = u.tgt;
    if (v && v.alive && v.spr) { const vf = u.face || 1, tx = (v.x - u.x) * vf, ty = (v.y - (v.alt || 0) - (v.z || 0)) - (u.y - (u.alt || 0) - (u.z || 0)) - (v.spr.h || 20) * 0.45;
      if (tx > hd[0] - 6 && tx - hd[0] < L * 1.6) strike = clamp(Math.asin(clamp((ty - hd[1]) / L, -1, 1)), 0.2, 1.0); } // (the root head brought down to the height of its body)
    strike = Math.min(strike, floor); const follow = Math.min(strike + 0.3, Math.max(floor, strike));
    if (u.atkVar === 'sweep') { // flat round at the waist: from out behind, past the front of the body, out in front, and back up
      const tilt = Math.min(0.1, floor);
      if (p < 0.28) { const q = ease(p / 0.28); return q < 0.5 ? { a: lerp(carry, -Math.PI + 0.15, q * 2), sx: 1, front: false } : { a: tilt, sx: lerp(-0.25, -1, (q - 0.5) * 2), front: false }; }
      if (p < 0.42) { const q = (p - 0.28) / 0.14, d = lerp(-1, 1, q * q * (1.6 - 0.6 * q)); return { a: tilt, sx: Math.abs(d) < 0.22 ? (d < 0 ? -0.22 : 0.22) : d, front: d > 0, sweep: true, blur: d > -0.4 ? [[0.45, 0.3], [0.9, 0.14]] : null }; }
      if (p < 0.62) return { a: tilt, sx: 1, front: true };
      const q = ease((p - 0.62) / 0.38), a = lerp(tilt, carry, q); return { a, sx: 1, front: a > -1.15 };
    }
    if (p < 0.28) return { a: lerp(carry, WINDUP, ease(p / 0.28)), sx: 1, front: false }; // the wind-up: hoisted back overhead
    if (p < 0.4) { const q = (p - 0.28) / 0.12, a = lerp(WINDUP, strike, q * q * (1.6 - 0.6 * q)); // the blow: over the top and down, faster as it comes
      return { a, sx: 1, front: a > -1.15, blur: q > 0.15 ? [[-0.4, 0.32], [-0.85, 0.15]] : null, arc: q }; }
    if (p < 0.6) return { a: lerp(strike, follow, ease((p - 0.4) / 0.2)), sx: 1, front: true, blur: p < 0.46 ? [[-0.35, 0.22]] : null }; // the follow-through
    const a = lerp(follow, carry, ease((p - 0.6) / 0.4)); return { a, sx: 1, front: a > -1.15 }; // and back onto the shoulder
  };
  const trunkAt = (c, im, x, y, a, sx, cut, back) => { c.save(); c.translate(Math.round(x), Math.round(y)); if (a) c.rotate(a); if (sx !== 1) c.scale(sx, 1);
    if (cut) { c.beginPath(); c.rect(-back - 1, -im.height, cut + back + 1, im.height * 2); c.clip(); } // (just the handle: where it leaves the fist, over the body)
    c.drawImage(im, -(back || 2), -(im.height >> 1)); c.restore(); };
  // a fist closed round the grip: a round knot of knuckles with the shaft through it, lit from above, the finger creases
  // across the front. Pixel-square (not turned with the shaft), so it stays crisp.
  const FIST = {};
  const fistImg = (r, sk, far) => { const key = r + sk[0] + (far ? 'f' : ''); let cv = FIST[key]; if (cv) return cv;
    const n = r * 2 + 3; cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'), [base, dk, lt, ol] = sk, R = r + 0.6, m = n / 2;
    const inside = (x, y, rr) => (x + 0.5 - m) ** 2 + (y + 0.5 - m) ** 2 <= rr * rr;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (!inside(x, y, R + 1)) continue;
      if (!inside(x, y, R)) { g.fillStyle = far ? ol : '#140c0a'; g.fillRect(x, y, 1, 1); continue; }
      const dx = x + 0.5 - m, dy = y + 0.5 - m; g.fillStyle = far ? dk : dx + dy < -r * 0.9 ? lt : dx + dy > r * 0.8 ? dk : base; g.fillRect(x, y, 1, 1); }
    if (!far && r >= 2) { g.fillStyle = dk; for (let k = -1; k <= 1; k += 2) g.fillRect(Math.round(m + k * (r > 2 ? 1 : 0.5) + (k > 0 ? 0 : -1)), Math.round(m), 1, Math.max(1, r - 1)); // the finger creases
      g.fillStyle = lt; g.fillRect(Math.round(m + r - 1), Math.round(m - r + 1), 1, 1); } // the knuckle's glint
    FIST[key] = cv; return cv; };
  const fistAt = (c, x, y, r, sk, far) => { const im = fistImg(r, sk, far); c.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height / 2)); };
  function drawClub(c, u, f, front) {
    const cl = u.club, im = cl.img, L = im.len || im.width, hd = handOf(u, f, kindOf(u)), ps = clubPose(u, hd, L), ga = c.globalAlpha, sk = skinOf(f, hd);
    const r = clamp(Math.round(u.rad * 0.2), 2, 4), back = r + 3, dir = ps.sx < 0 ? Math.PI + ps.a : ps.a, ux = Math.cos(dir), uy = Math.sin(dir);
    // a two-handed grip for the big ones, when the frame's far fist is near the shaft: closed round it a little further up
    let fh = null; const fr = (u.rad >= 13 || u.big) && !ps.sweep && u.swing > 0 ? farHandOf(f) : null; // (shouldered, it rests in the one hand)
    if (fr) { const dx = fr[0] - hd[0], dy = fr[1] - hd[1], along = dx * ux + dy * uy, off = Math.abs(dx * uy - dy * ux);
      if (off < 9 && along > -4 && along < 16) { const t = clamp(along, r * 2 + 1, r * 2 + 5); fh = [hd[0] + ux * t, hd[1] + uy * t]; } }
    if (!!front === ps.front) {
      if (fh) fistAt(c, fh[0], fh[1], r, sk, true); // (the far fist, on the far side of the shaft)
      if (ps.blur) for (const [da, al] of ps.blur) { c.globalAlpha = ga * al; trunkAt(c, im, hd[0], hd[1], ps.sweep ? ps.a : ps.a + da, ps.sweep ? clamp(ps.sx - da, -1, 1) || 0.2 : ps.sx, 0, back); }
      c.globalAlpha = ga;
      if (ps.arc != null && ps.arc > 0.2) { // the root head's path through the air
        c.strokeStyle = `rgba(255,248,230,${(0.32 * ga).toFixed(3)})`; c.lineWidth = 2; c.beginPath(); c.arc(Math.round(hd[0]), Math.round(hd[1]), L - back - 1, Math.max(WINDUP + 0.6, ps.a - 1.3), ps.a); c.stroke(); }
      trunkAt(c, im, hd[0], hd[1], ps.a, ps.sx, 0, back);
    } else if (front) { // shouldered behind the body: the handle shows in front, from the fist up to where it rests on the shoulder
      const up = -Math.sin(ps.a), H = (f && f.h) || u.spr.h || 40, fc = f && f.face;
      let cut = ps.sx > 0 && up > 0.35 ? clamp((hd[1] + H * 0.72) / up, 10, L - back - 6) : 10;
      if (fc) { const ox = fc.x - f.ax - hd[0], oy = fc.y - f.ay - hd[1], t = ox * ux + oy * uy, d2 = ox * ox + oy * oy - t * t, rr = fc.r * 0.95; // (and it passes behind the face, not over it)
        if (t > 0 && d2 < rr * rr) cut = Math.min(cut, Math.max(6, t - Math.sqrt(rr * rr - d2))); }
      trunkAt(c, im, hd[0], hd[1], ps.a, ps.sx, Math.round(cut), back); }
    if (front) fistAt(c, hd[0], hd[1], r, sk); // the near fist, always over the grip
  }
  const gripped = (L) => !!(L && L.kind === 'tree' && L.held && L.held.trunk && L.held.stripped);
  // a club kept while both hands heave up a rock: slung across the back, root end up behind the shoulder
  const slung = (c, u, f) => { const im = u.club.img, H = (f && f.h) || u.spr.h || 40; trunkAt(c, im, Math.round(u.rad * 0.35), Math.round(-H * 0.3), -2.3, 1, 0, 2); };
  // a stripped trunk wound back for a throw: the same grip, hoisted back overhead (the throw comes from where its middle is)
  const clubThrowCentre = (u, H) => { const im = H.trunk, hd = handOf(u, G.unitFrame ? G.unitFrame(u, 0) : u.spr.atk && u.spr.atk[0], 'up');
    const k = im.width / 2 - clamp(Math.round(u.rad * 0.2), 2, 4) - 3; return [hd[0] + Math.cos(WINDUP) * k, hd[1] + Math.sin(WINDUP) * k]; };
  // a thrown prop: tumbling end over end, its shadow on the ground
  P.drawProj = (ctx, p, x, y) => {
    const im = p.img; if (!im) return; const h = Math.max(0, p.z), sh = Math.max(0.3, 1 - h / 120);
    ctx.fillStyle = `rgba(0,0,0,${(0.24 * sh).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(Math.round(p.x), Math.round(p.y), Math.max(2, im.width * 0.32 * sh), Math.max(1, 2 * sh), 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate((p.rot0 || 0) + p.t * (p.spinR || 6) * (p.dir || 1)); ctx.drawImage(im, -(im.width >> 1), -(im.height >> 1)); ctx.restore();
  };
})();
