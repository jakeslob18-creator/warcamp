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
  const kindOf = (u) => (u.swing > 0 ? (u.swing > 0.13 ? 'up' : 'down') : 'walk');
  const handOf = (u, f, kind) => {
    if (f && f.hand) return [f.hand[0] - f.ax, f.hand[1] - f.ay];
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
    u.lift = { phase: 'aim', t: 0, last: api.B.time, kind: 'tree', mass: c.mass, goal: 'throw', tgt: v, held: { kind: 'tree', mass: c.mass, sp: c.sp, burnt: c.burnt, img: c.img, trunk: c.img, stripped: true, seed: 1 } };
  }
  function release(api, u, L, v) {
    const H = L.held, m = L.mass, dmg = u.atk * (0.8 + m * 0.09), img = H.trunk || H.img, oh = overhead(u, H);
    api.shoot(u, v, { kind: 'prop', dmg, chance: 0.75, poise: dmg * 1.5, knock: 30 + m * 3, speed: 175 - m * 3.5, arc: 12 + m * 1.3,
      img, mass: m, pkind: L.kind, held: H, dir: u.face, spinR: (L.kind === 'rock' ? 9 : 6.5) - m * 0.2, rot0: H.trunk || L.kind === 'log' ? -0.12 : L.kind === 'spire' ? Math.PI / 2 : 0, onLand: P.onLand });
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
    const L = u.lift;
    if (L && L.held) { if (!L.released) drawLift(c, u, f, L, front); }
    else if (u.club && front) drawClub(c, u, f);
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
  // the club in the near hand: shouldered on the walk, raised back on the wind-up, brought down in front on the blow
  function drawClub(c, u, f) {
    const cl = u.club, im = cl.img, kind = kindOf(u), hd = handOf(u, f, kind), sweep = u.atkVar === 'sweep';
    let a;
    if (kind === 'up') a = sweep ? Math.PI * 0.92 : -2.45;
    else if (kind === 'down') a = sweep ? 0.1 : 0.6;
    else a = -2.3 + (u.moving ? Math.sin((u.anim || 0) * Math.PI / 2) * 0.08 : 0); // leant back over the shoulder, bobbing with the stride
    blit(c, im, hd[0], hd[1], a, -2, -(im.height >> 1));
  }
  // a thrown prop: tumbling end over end, its shadow on the ground
  P.drawProj = (ctx, p, x, y) => {
    const im = p.img; if (!im) return; const h = Math.max(0, p.z), sh = Math.max(0.3, 1 - h / 120);
    ctx.fillStyle = `rgba(0,0,0,${(0.24 * sh).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(Math.round(p.x), Math.round(p.y), Math.max(2, im.width * 0.32 * sh), Math.max(1, 2 * sh), 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate((p.rot0 || 0) + p.t * (p.spinR || 6) * (p.dir || 1)); ctx.drawImage(im, -(im.width >> 1), -(im.height >> 1)); ctx.restore();
  };
})();
