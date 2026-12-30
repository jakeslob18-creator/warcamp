// ===== WARCAMP — demons family: unit data, sprites and abilities (see CONTRACT.md) =====
// Imp, Lemure, Quasit (commons) · Hellhound (uncommon) · Hellhound Rider (rare)
// Chain Devil, Cerberus (epic) · Balor (mythic)
(() => {
  const A = G.Art, K = G.SCALE, SH = A.shade;
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});
  const HELL = ['hell', 'styx', 'throne'], FIRE = ['hell', 'styx', 'throne', 'volcano', 'magma'];

  // ======================================================================================
  // UNIT DATA
  // ======================================================================================
  const U = {
    imp: { name: 'Imps', race: 'Demons', cls: 'assassin', rarity: 'common', count: 3, hp: 5, atk: 1.6, armor: 0,
      range: 9, speed: 40, aspd: 0.9, cost: 1, sprite: 'dm_imp', weapon: 'bite', fly: true, hover: true, poise: 4, passive: 'demon_hover',
      dmgType: 'poison', resist: { fire: 0.5 }, biomes: FIRE,
      ability: { id: 'imp_dive', mana: 45, name: 'Venom Dive', desc: 'Dives onto its target, stinging for heavy damage and strong poison.',
        up: ['T2: The venom splashes onto a second nearby enemy.', 'T3: Feeds on the venom, healing 30% of its health.'] } },
    lemure: { name: 'Lemures', race: 'Demons', cls: 'tank', rarity: 'common', count: 3, hp: 12, atk: 2, armor: 10,
      range: 10, speed: 20, aspd: 1.3, cost: 1, sprite: 'dm_lemure', weapon: 'fists', foot: [3, 'bare'], regen: 0.006, resist: { fire: 0.5 }, biomes: HELL,
      ability: { id: 'lemure_reform', mana: 55, name: 'Reform', desc: 'Its molten flesh knits back together, healing 40% of its health.',
        up: ['T2: Heals 50% and hardens (+20 armor for 4s).', 'T3: A new Lemure splits off its body to join the fight.'] } },
    quasit: { name: 'Quasits', race: 'Demons', cls: 'assassin', rarity: 'common', count: 2, hp: 7, atk: 2.2, armor: 0,
      range: 9, speed: 44, aspd: 0.8, cost: 1, sprite: 'dm_quasit', weapon: 'shank', rogue: true, foot: [2, 'bare'],
      onHit: { status: 'poison', dur: 2, power: 0.8, chance: 0.5 }, biomes: HELL,
      ability: { id: 'quasit_scare', mana: 50, name: 'Scare', desc: 'Terrifies its target, freezing it in fear for 1.2s, then rakes it with poisoned claws.',
        up: ['T2: The terror spreads to 2 nearby enemies.', 'T3: Vanishes again afterwards for another backstab.'] } },
    hellhound: { name: 'Hellhounds', race: 'Demons', cls: 'brawler', rarity: 'uncommon', count: 2, hp: 16, atk: 4, armor: 10,
      range: 11, speed: 48, aspd: 0.9, cost: 2, sprite: 'dm_hound', weapon: 'bite', rad: 7, foot: [3, 'paw'],
      dmgType: 'fire', resist: { fire: 1 }, biomes: FIRE,
      ability: { id: 'hound_breath', mana: 50, name: 'Hellfire Breath', desc: 'Breathes a short cone of hellfire that burns everything in front of it.',
        up: ['T2: A longer, wider cone.', 'T3: Hotter flames: burns last longer and scorch the ground.'] } },
    hound_rider: { name: 'Hellhound Rider', race: 'Demons', cls: 'brawler', rarity: 'rare', count: 1, hp: 60, atk: 8.5, armor: 25,
      range: 18, speed: 40, aspd: 1.1, cost: 3, tierMul: [0.88, 1.65, 2.85], sprite: 'dm_rider', weapon: 'spear', rad: 11, foot: [4, 'paw'],
      dmgType: 'fire', resist: { fire: 0.75 }, biomes: FIRE, transform: { at: 0, into: 'hound_rider_foot', heal: 1 },
      ability: { id: 'infernal_charge', mana: 55, name: 'Infernal Charge', desc: 'Charges through the enemy line, goring and burning everything in its path. When the hound falls, its rider steps off and fights on with his burning polearm.',
        up: ['T2: Hits much harder and knocks enemies aside.', 'T3: Leaves a trail of fire behind the charge.'] } },
    hound_rider_foot: { name: 'Houndless Rider', tierNames: ['Houndless Rider', 'Houndless Reaver', 'Houndless Warlord'], race: 'Demons', cls: 'brawler', rarity: 'rare', hidden: true, count: 1,
      hp: 14, atk: 4.6, armor: 25, range: 16, speed: 32, aspd: 1.05, cost: 3, tierMul: [0.85, 1.8, 3.1], sprite: 'dm_rider_foot', weapon: 'spear', foot: [2, 'boot'], dmgType: 'fire', resist: { fire: 0.75 }, passive: 'dismounted',
      fromMount: { sprite: 'dm_rider_mount', def: 'hellhound', body: 'quad', rad: 11, off: 7 } },
    chain_devil: { name: 'Chain Devil', race: 'Demons', cls: 'tank', rarity: 'epic', count: 1, hp: 180, atk: 14, armor: 25,
      range: 30, speed: 26, aspd: 1.3, cost: 4, sprite: 'dm_chain', weapon: 'fists', rad: 10, foot: [4, 'bare'], resist: { fire: 0.5 }, biomes: HELL,
      ability: { id: 'chain_whirl', mana: 60, name: 'Chain Whirl', desc: 'Whirls its hooked chains around itself, shredding and dragging in every enemy nearby.',
        up: ['T2: Wider whirl, and dragged enemies are slowed.', 'T3: Ends by hooking the farthest enemy and yanking it in, stunned.'] } },
    cerberus: { name: 'Cerberus', race: 'Demons', cls: 'brawler', rarity: 'epic', count: 1, hp: 200, atk: 15, armor: 28,
      range: 18, speed: 36, aspd: 1.0, cost: 5, sprite: 'dm_cerberus', weapon: 'bite', rad: 16, foot: [6, 'paw'],
      dmgType: 'fire', resist: { fire: 1 }, biomes: FIRE,
      ability: { id: 'cerberus_breath', mana: 65, name: 'Triple Inferno', desc: 'All three heads breathe fire at once in a wide fan.',
        up: ['T2: Longer breath, and the flames linger on the ground.', 'T3: The outer heads breathe poison and lightning.'] } },
    balor: { name: 'Balor', race: 'Demons', cls: 'brawler', rarity: 'mythic', count: 1, hp: 1100, atk: 72, armor: 45,
      range: 28, speed: 30 /* (user, 29 Dec: "Balors fly speed can be increased a little bit"; until v0.9.211 26) */, aspd: 1.4, cost: 9, sprite: 'dm_balor', weapon: 'sword', fly: true, poise: 220, big: true, rad: 24, foot: [7, 'claw'],
      dmgType: 'fire', resist: { fire: 1, lightning: 0.5 }, passive: 'balor', biomes: ['throne', 'hell'],
      ability: { id: 'balor_wrath', mana: 70, name: "Balor's Wrath", desc: 'Takes wing, crosses its burning blades and sends hellfire racing over the ground to the back line: it leaps from one archer or caster to the next and bursts up in a pillar of flame under each. Then it cuts a storm of fire with both blades and lands in an explosion. Wreathed in fire.',
        up: ['T2: The hellfire reaches 2 more foes; the storm of blades drags enemies in.', 'T3: A bigger landing explosion.'] } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });

  // ======================================================================================
  // ABILITIES & PASSIVES
  // ======================================================================================
  const stat = (api, t, type, dur, pw, src) => { if (t && t.alive && api.status) api.status(t, type, dur, pw, src); };
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const inCone = (api, u, ox, oy, ang, len, half) => api.enemies(u).filter((v) => {
    const dx = v.x - ox, dy = v.y - oy, d = Math.hypot(dx, dy);
    return d <= len + v.rad && Math.abs(wrapA(Math.atan2(dy, dx) - ang)) < half;
  });
  const sparks = (api, x, y, col, n) => api.FX.sparkle && api.FX.sparkle(x, y, col, n);
  const part = (api, o) => { const B = api.B; if (B && B.parts && B.parts.length < 1400) B.parts.push(Object.assign({ k: 'p', z: 4, vx: 0, vy: 0, vz: 0, life: 0.3, s: 2, g: 0, fade: 1 }, o)); };
  const bolt = (api, pts) => { if (api.FX.bolt && pts.length === 2) return api.FX.bolt(pts[0][0], pts[0][1], pts[1][0], pts[1][1], '#9ad8ff'); if (api.B && api.B.bolts) api.B.bolts.push({ pts, t: 0.3 }); };
  const headY = (u) => u.y - (u.alt || 0) - (u.z || 0) - u.spr.h * 0.6;

  // keeps a demon aloft (Systems may also honour def.hover)
  PS.demon_hover = { onStart(api, u) { u.hover = true; if (!u.alt) u.alt = 18; } };

  AB.imp_dive = (api, u, t, tier) => {
    if (!t || !t.alive) return;
    const dmg = u.atk * u.ap * (tier >= 3 ? 2.6 : tier >= 2 ? 2.2 : 1.8); if (G.Moves) G.Moves.act(u, 'd_dive', 0.6, { hit: 0.13 });
    api.damage(u, t, dmg, { type: 'poison' });
    stat(api, t, 'poison', 4, (tier >= 2 ? 2.4 : 1.6) * u.ap * api.atkUp(u), u);
    sparks(api, t.x, headY(t), '#7dff5a', 8); api.FX.ring(t.x, t.y, 10, '#7dff5a');
    if (tier >= 2) {
      const o = api.nearest(t, api.enemies(u).filter((v) => v !== t && api.dist(v, t) < 42));
      if (o) { stat(api, o, 'poison', 3, 1.6 * u.ap * api.atkUp(u), u); sparks(api, o.x, headY(o), '#7dff5a', 5); }
    }
    if (tier >= 3) api.mend(u, u, 0.3);
    api.S.play('slash');
  };

  AB.lemure_reform = (api, u, t, tier) => {
    api.mend(u, u, tier >= 2 ? 0.5 : 0.4); if (G.Moves) G.Moves.act(u, 'd_melt', 1, { hit: 0.3 });
    sparks(api, u.x, u.y - 8, '#ff7a5a', 6); api.FX.ring(u.x, u.y, 9, '#c04a5e');
    if (tier >= 2) api.buff(u, 'armor', 20, 4);
    if (tier >= 3 && api.summon) { const s = api.summon(u, 'lemure', 1, u.x - u.face * 8, u.y + 6, { life: 20 }); if (s) api.FX.smoke(s.x, s.y - 4); }
    api.S.play('splat');
  };

  const fear = (api, v, dur, src) => { if (!v || !v.alive || v.stunImm) return; // (fear fails on anything 2+ rarities above the scarer: api.fear says RESISTED)
    if (api.fear) { if (!api.fear(src, v, dur)) return; } else v.stun = Math.max(v.stun || 0, dur);
    api.text(v.x, headY(v) - 6, 'TERRIFIED', '#c070ff', 0.8); sparks(api, v.x, headY(v), '#c070ff', 4); };
  AB.quasit_scare = (api, u, t, tier) => {
    if (!t || !t.alive) return;
    if (G.Moves) G.Moves.act(u, 'd_boo', 0.8, { hit: 0.13 }); fear(api, t, 1.2, u);
    api.damage(u, t, u.atk * u.ap * 1.6, { type: 'poison' });
    stat(api, t, 'poison', 3, 1.2 * u.ap * api.atkUp(u), u);
    if (tier >= 2) api.enemies(u).filter((v) => v !== t && api.dist(v, t) < 46).slice(0, 2).forEach((v) => fear(api, v, 1, u));
    if (tier >= 3) { u.invis = 2.5; u.tgt = null; api.FX.smoke(u.x, u.y - 6); }
    api.S.play('crit');
  };

  // shared cone-breath channel used by the hound and Cerberus
  // where head i's mouth is right now, in the world (x, ground y, height), from the frame's mouth anchors (canvas px):
  // follows the pose, the facing and the motion layer, like a rope anchor. Falls back to the given point.
  function mouthAt(api, u, i, fb) {
    const f = G.unitFrame ? G.unitFrame(u, api.B.time) : null, m = f && f.mouths && f.mouths[Math.min(i, f.mouths.length - 1)]; if (!m) return fb;
    const [lx, ly] = G.Motion ? G.Motion.xf(u, m[0] - f.ax, m[1] - f.ay, api.B.time, api.B) : [m[0] - f.ax, m[1] - f.ay], vf = G.Motion ? G.Motion.faceOf(u) : u.face;
    return [u.x + vf * lx, u.y, Math.max(1, (u.alt || 0) + (u.z || 0) - ly)];
  }
  function breathChannel(api, u, t, o) {
    let tick = 0; const last = new Map(), due = (v, k, gap) => { const m = last.get(v) || last.set(v, {}).get(v); if (m[k] > api.B.time - gap) return false; m[k] = api.B.time; return true; }; // (one breath is not ten strikes of lightning: whoever stands in it is jolted, or poisoned a step further, only every so often. It held them stunned from its first moment to its last. User, 26 Dec: "Ensure no other breath attacks like the brood worm's are bugged")
    api.S.play('roar'); api.S.play('whoosh');
    api.channel(u, o.dur, (api, u, dt) => {
      const tgt = u.tgt && u.tgt.alive ? u.tgt : api.nearest(u, api.enemies(u)); if (!tgt) return;
      u.face = Math.sign(tgt.x - u.x) || u.face; u.swing = 0.2;
      const base = api.fwdAng ? api.fwdAng(u, u.x, u.y, tgt.x, tgt.y, 1.1) : Math.atan2(tgt.y - u.y, tgt.x - u.x); // (forward of the way it faces)
      const mx0 = u.x + u.face * o.mouth, my0 = u.y, mz0 = (u.alt || 0) + o.mz;
      const seen = (hi, ang) => { const q = G.mouthOf && G.mouthOf(u, api.B, hi, ang); return q && [q.x, q.y, q.z]; }; // (each mouth as it is drawn)
      o.heads.forEach((h, hi) => {
        const ang = base + h.off + Math.sin(api.B.time * 4 + h.off * 3) * 0.12, [mx, my, mz] = seen(hi, ang) || (o.perHead ? mouthAt(api, u, hi, [mx0, my0, mz0]) : [mx0, my0, mz0]);
        if (h.type === 'fire') for (let i = 0; i < 2; i++) api.FX.flame(mx, my, mz, ang + (api.R() - 0.5) * 0.45, o.len);
        else for (let i = 0; i < 3; i++) part(api, { x: mx, y: my, z: mz, vx: Math.cos(ang + (api.R() - 0.5) * 0.4) * 160, vy: Math.sin(ang + (api.R() - 0.5) * 0.4) * 96, vz: -mz * 1.2, life: o.len / 160, c: h.type === 'poison' ? (api.R() < 0.5 ? '#7dff5a' : '#3a9a2a') : (api.R() < 0.5 ? '#bfe8ff' : '#6a8aff'), s: 2 });
      });
      tick -= dt; if (tick > 0) return; tick = 0.15;
      o.heads.forEach((h, hi) => {
        const ang = base + h.off, [mx, my] = o.perHead ? mouthAt(api, u, hi, [mx0, my0, mz0]) : [mx0, my0];
        if (h.type === 'fire') for (let s = 0.35; s <= 1; s += 0.3) api.T.ignite(mx + Math.cos(ang) * o.len * s, my + Math.sin(ang) * o.len * s, 6 + s * 6, o.linger ? 0.9 : 0.5);
        // (a head's mouth reaches out over the foes pressed against it: the cone is measured from a little behind the jaws so they burn too)
        const back = o.perHead ? 24 : 0, cx0 = mx - Math.cos(ang) * back, cy0 = my - Math.sin(ang) * back;
        for (const v of inCone(api, u, cx0, cy0, ang, o.len + back, o.half)) {
          api.damage(u, v, u.atk * u.ap * o.mul, { type: h.type === 'fire' ? 'fire' : h.type, fire: h.type === 'fire', pierce: true });
          if (h.type === 'fire') { if (v.alive) { v.burn = Math.max(v.burn || 0, o.burn); stat(api, v, 'burn', o.burn, 2 * u.ap * api.atkUp(u), u); } }
          else if (due(v, h.type, h.type === 'lightning' ? 0.6 : 0.5)) stat(api, v, h.type, h.type === 'lightning' ? 0.4 : 3, 2 * u.ap * api.atkUp(u), u);
        }
      });
    });
  }
  AB.hound_breath = (api, u, t, tier) => { breathChannel(api, u, t, {
    dur: tier >= 3 ? 1.5 : tier >= 2 ? 1.2 : 0.9, len: tier >= 2 ? 62 : 46, half: tier >= 2 ? 0.42 : 0.34, mouth: 12, mz: 6,
    mul: 0.42, burn: tier >= 3 ? 4 : 2.5, linger: tier >= 3, heads: [{ off: 0, type: 'fire' }] }); if (G.Moves) G.Moves.act(u, 'd_breath', 2, { loop: [0.42, 0.62, 0.6], hit: 0.07, out: 0.3 }); };

  AB.cerberus_breath = (api, u, t, tier) => { breathChannel(api, u, t, {
    dur: tier >= 2 ? 1.8 : 1.4, len: tier >= 2 ? 92 : 76, half: 0.26, mouth: 24, mz: 14, mul: 0.27, burn: 3.5, linger: tier >= 2, perHead: true, // each head breathes from its own mouth
    heads: [{ off: -0.36, type: tier >= 3 ? 'poison' : 'fire' }, { off: 0, type: 'fire' }, { off: 0.36, type: tier >= 3 ? 'lightning' : 'fire' }] }); if (G.Moves) G.Moves.act(u, 'd_triple', 2.2, { loop: [0.42, 0.62, 0.8], hit: 0.08, out: 0.35 }); };

  AB.infernal_charge = (api, u, t, tier) => {
    if (!t || !t.alive) return;
    const dx = t.x - u.x, dy = t.y - u.y, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d, len = Math.min(170, d + 50);
    const x0 = u.x, y0 = u.y;
    u.vx = nx * 260; u.vy = ny * 260; u.face = Math.sign(nx) || u.face; if (G.Moves) G.Moves.act(u, 'd_charge', 0.75, { hit: 0.18 });
    api.S.play('roar'); api.FX.dust(u.x, u.y, 10);
    const hitList = api.enemies(u).filter((v) => {
      const px = v.x - x0, py = v.y - y0, along = px * nx + py * ny, perp = Math.abs(px * ny - py * nx);
      return along > -4 && along < len && perp < 14 + v.rad;
    });
    for (const v of hitList) {
      api.damage(u, v, u.atk * u.ap * (tier >= 2 ? 2.6 : 2), { type: 'fire', fire: true, knock: tier >= 2 ? 70 : 30 });
      if (v.alive) { v.burn = Math.max(v.burn || 0, 2.5); stat(api, v, 'burn', 2.5, 2 * u.ap * api.atkUp(u), u); }
    }
    if (tier >= 3) for (let s = 0; s <= 1; s += 0.15) api.T.ignite(x0 + nx * len * s, y0 + ny * len * s, 7, 0.9);
  };

  AB.chain_whirl = (api, u, t, tier) => {
    const R = tier >= 2 ? 44 : 36; let tick = 0, ang = Math.PI / 2; const vf = u.face < 0 ? -1 : 1; // (his arms are held out to both sides; the chains go on from his fists)
    api.S.play('swish');
    u._ropeHide = api.B.time + 1.65; // the held chains are swapped for the whirling ones
    const spec = Object.assign({}, CD_CHAIN[tier] || CD_CHAIN[1], { len: R, segs: 11, g: 0, damp: 0.9, stiff: 0.22 });
    for (let k = 0; k < 2; k++) { const off = k * Math.PI; // ground-plane ropes, drawn 20 px up: they sweep round the devil from his fists and trail behind the spin
      api.rope({ s: spec, u, life: 1.6, fade: 0.2, z: 20, ground: null, R, whirl: () => ang + off,
        a: () => [u.x + vf * Math.cos(ang + off) * 20, u.y + Math.sin(ang + off) * 6.8 - 10],
        b: () => [u.x + vf * Math.cos(ang + off - 0.35) * R, u.y + Math.sin(ang + off - 0.35) * R * 0.55], pull: 0.55 }); }
    api.channel(u, 1.6, (api, u, dt, el) => {
      api.aoeHold(u, 'spin'); ang += dt * 14; u.spinFor = 0.12; u.spinRate = 14; u.spinTrail = 0; // the devil turns with its chains (they are the trail)
      if (api.R() < dt * 20) { const a = ang + (api.R() < 0.5 ? 0 : Math.PI) - 0.45; part(api, { x: u.x + vf * Math.cos(a) * R, y: u.y + Math.sin(a) * R * 0.55, z: 12, life: 0.12, c: '#fff4c0', s: 1, fade: 1 }); } // sparks off the hooks
      tick -= dt; if (tick > 0) return; tick = 0.25;
      api.S.play('swish');
      for (const v of api.enemies(u)) {
        const d = api.dist(u, v); if (d > R + v.rad || api.flying(v)) continue;
        api.damage(u, v, u.atk * u.ap * 0.7, { knock: 0 });
        if (v.alive && !v.stunImm) { v.vx = (u.x - v.x) / d * 50; v.vy = (u.y - v.y) / d * 30; }
        if (tier >= 2 && v.alive) api.buff(v, 'spd', 0.6, 2);
      }
      if (tier >= 3 && el >= 1.45 && !u._hooked) {
        u._hooked = true;
        const far = api.enemies(u).filter((v) => !api.flying(v) && api.dist(u, v) < 150).sort((a, b) => api.dist(u, b) - api.dist(u, a))[0];
        if (far) {
          // the hook flies out on its chain (with slack), bites, drags the victim in over a third of a second, then the chain snaps back
          const hand = () => (G.Motion ? G.Motion.hand(u, u.x + u.face * 6, u.y - u.alt - u.spr.h * 0.62) : [u.x + u.face * 6, u.y - u.alt - u.spr.h * 0.62]), tgtP = () => [far.x, far.y - far.alt - far.spr.h * 0.5];
          const L0 = api.dist(u, far) * 1.12 + 10, stop = [u.x + u.face * 14, u.y];
          api.rope({ s: Object.assign({}, CD_CHAIN[3], { len: L0, segs: 16 }), u, life: 0.72, fade: 0.12, ground: () => far.y + 1, a: hand, shrink: 0,
            b: (fr) => { const t2 = fr.age;
              if (t2 < 0.14) { const [hx2, hy2] = hand(), [tx2, ty2] = tgtP(), q = t2 / 0.14; return [hx2 + (tx2 - hx2) * q, hy2 + (ty2 - hy2) * q - Math.sin(q * Math.PI) * 18]; }
              if (t2 < 0.46) { if (far.alive) { far.x += (stop[0] - far.x) * 0.16; far.y += (stop[1] - far.y) * 0.16; } fr.shrink = 1.4; return tgtP(); }
              const [hx2, hy2] = hand(), [tx2, ty2] = tgtP(), q = Math.min(1, (t2 - 0.46) / 0.2); fr.shrink = 3; return [tx2 + (hx2 - tx2) * q, ty2 + (hy2 - ty2) * q]; } });
          api.damage(u, far, u.atk * u.ap * 2, {}); if (far.alive && !far.stunImm) far.stun = Math.max(far.stun || 0, 1);
          api.text(far.x, headY(far) - 6, 'HOOKED!', '#ff8a8a', 1); if (G.Moves) G.Moves.act(u, 'd_yank', 0.75, { hit: 0.26 });
        }
      }
    });
    u._hooked = false;
  };

  // the fire a cut of his throws out before him: as wide as what it burns (80 px), and gone where it ends
  function fireArc(api, u, ang, tier, k, x) { const B = api.B; if (!B.iconHits || !G.PhoenixWave) return; const t0 = B.time, x0 = u.x + Math.cos(ang) * 22, y0 = u.y + Math.sin(ang) * 14, z0 = (u.alt || 0) - (u._bdy || 0) + u.spr.h * 0.42, dx = Math.cos(ang), dy = Math.sin(ang), way = ((Math.round(Math.atan2(dy * 74 + z0 * 0.7, dx * 74) / (Math.PI / 8)) % 16) + 16) % 16, tilt = [0.3, -0.3, 0, 0.55][k]; if (k === 3 && !x) fireArc(api, u, ang, tier, 3, -1); // (the last one, both blades crossed: two of them, crossed as they were)
    (B.airFx || (B.airFx = [])).push({ draw(c, now) { const q = (now - t0) / 0.3; if (q < 0) return true; if (q >= 1) return false; const e = 1 - (1 - q) * (1 - q), im = G.PhoenixWave.wave(2, way, Math.floor(now * 24 + (x ? 3 : 0)) % 6), S = 1.25 + e * (0.8 + tier * 0.12), w = Math.round(im.width * S), g = c.globalAlpha, sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.globalAlpha = g * (q < 0.6 ? 0.95 : 0.95 * (1 - (q - 0.6) / 0.4)); c.save(); c.translate(Math.round(x0 + dx * 74 * e), Math.round(y0 + dy * 74 * e - z0 * (1 - 0.7 * e))); c.rotate(tilt * (x || 1) * (k === 3 ? 1 : 1 - e)); c.drawImage(im, -(w >> 1), -(w >> 1), w, w); c.restore(); c.globalAlpha = g; c.imageSmoothingEnabled = sm; return true; } }); }
  // what such a wave runs into beyond the reach of his blades: [who, when it is there] -> it goes on to 96 px from him and is some 30 px to every side, so that far it burns, weaker (user, 29 Dec: "Ensure balor's fire wave attack doesnt do zero damage if the unit is further away but still being hit by the wave")
  const WAVE = { len: 116, half: 28, far: 0.65 }, waveMeets = (api, u, ang, near) => { const cx = Math.cos(ang), cy = Math.sin(ang), o = []; for (const v of api.enemies(u)) { if (near.includes(v)) continue; const dx = v.x - u.x, dy = v.y - u.y, a = dx * cx + dy * cy, s = Math.abs(dy * cx - dx * cy); if (a < 0 || a > WAVE.len + v.rad * 0.5 || s > WAVE.half + v.rad) continue; o.push([v, 0.3 * (1 - Math.sqrt(1 - Math.min(1, Math.max(0, (a - 42) / 74))))]); } return o; };
  // hellfire bursting up out of the ground: n pictures of one pillar of flame, painted once. It shoots up, roars, tears loose from the ground and is gone (user, 26 Dec: "Ensure balor no longer uses lightning. sub that for some sort of fire attack")
  const HF = { n: 15, w: 44, h: 92, life: 0.78, hop: 0.075 }; let hfP = null; if (G.Mem) G.Mem.add(() => { hfP = null; });
  function pillars() { if (hfP) return hfP; const V = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, q = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, s = (t) => t * t * (3 - 2 * t), a = q(xi, yi), b = q(xi + 1, yi), c = q(xi, yi + 1), d = q(xi + 1, yi + 1); return a + (b - a) * s(fx) + (c - a) * s(fy) * (1 - s(fx)) + (d - b) * s(fx) * s(fy); };
    const RAMP = ['#4a0c06', '#8e1c08', '#cf3a12', '#f86a1a', '#ffa62e', '#ffdc6a', '#fff6cf'].map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
    return (hfP = Array.from({ length: HF.n }, (_, f) => { const [c, g] = A.canvas(HF.w, HF.h), im = g.createImageData(HF.w, HF.h), q = f / (HF.n - 1), up = Math.min(1, q / 0.2), H = 84 * (0.35 + 0.65 * Math.sin(up * Math.PI / 2)), off = Math.max(0, (q - 0.5) / 0.5), W = (q < 0.2 ? 7 + 8 * up : 15 - 7 * off), cx = HF.w / 2;
      for (let y = 0; y < HF.h; y++) for (let x = 0; x < HF.w; x++) { const h = HF.h - 4 - y, v = h / H; if (v > 1.05) continue; const sway = Math.sin(h * 0.09 - f * 0.9) * (1.5 + v * 3.5), foot = Math.max(0, 1 - Math.abs(h) / 7) * (5 - 3 * off), hw = W * (0.62 + 0.38 * Math.sin(Math.PI * Math.min(1, Math.max(0, v) ** 0.7))) * (1 - Math.max(0, v) ** 3.2) + foot, d = Math.abs(x + 0.5 - cx - sway) / Math.max(0.5, hw); if (h < -3 || (h < 0 && Math.hypot((x + 0.5 - cx) / (W + 5), h / 3.4) > 1)) continue;
        const n = V(x * 0.16 + 3, y * 0.09 + f * 1.05) * 0.65 + V(x * 0.36, y * 0.2 + f * 2.1 + 40) * 0.35, tear = off > 0 ? Math.max(0, off * 1.25 - v * 0.75) : 0; const heat = 1.12 - d * 0.95 - Math.max(0, v) * 0.32 + (n - 0.5) * 1.25 - tear * 1.15 - off * 0.25; if (heat <= 0.12) continue;
        const k = Math.max(0, Math.min(6, Math.floor(heat * 6.2 + ((x + y) % 2 ? 0.22 : -0.22)))), i = (y * HF.w + x) * 4, C = RAMP[k]; im.data[i] = C[0]; im.data[i + 1] = C[1]; im.data[i + 2] = C[2]; im.data[i + 3] = 255; }
      g.putImageData(im, 0, 0); return c; })); }
  // under v, with all it lights up round it; big: under a great one
  function pillar(api, x, y, big) { const B = api.B, t0 = B.time, P = pillars(), S = big ? 1.35 : 1, fl = B.sortFx || (B.sortFx = []); if (api.T && api.T.crater) api.T.crater(x, y, big ? 5 : 4); api.FX.dust(x, y, 5); api.FX.ring(x, y, 20 * S, '#ff8a2a');
    fl.push({ y: y + 1.5, done: (t) => t - t0 > HF.life, draw(c, t) { const q = (t - t0) / HF.life; if (q < 0 || q >= 1) return; const im = P[Math.min(HF.n - 1, Math.floor(q * HF.n))], w = Math.round(HF.w * S), h = Math.round(HF.h * S), sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(im, Math.round(x - w / 2), Math.round(y - h + 4 * S), w, h); c.imageSmoothingEnabled = sm; } });
    for (let i = 0; i < 10; i++) part(api, { x: x + (Math.random() - 0.5) * 14, y, z: 4 + Math.random() * 14, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 24, vz: 60 + Math.random() * 90, life: 0.4 + Math.random() * 0.5, s: Math.random() < 0.4 ? 2 : 1, c: ['#ffdc6a', '#ff8a2a', '#cf3a12'][i % 3], g: 190 }); }
  // the fire on its way over the ground, from one to the next
  const runs = (api, a, b, q) => { for (let i = 0; i < 2; i++) { const k = Math.min(1, q + Math.random() * 0.25), x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k; api.FX.fireBit(x + (Math.random() - 0.5) * 5, y + (Math.random() - 0.5) * 3, 0, 2); part(api, { x, y, z: 2, vx: (Math.random() - 0.5) * 16, vz: 24 + Math.random() * 34, life: 0.3, s: 2, c: i ? '#ff8a2a' : '#ffdc6a', g: 60 }); } };
  // whom the hellfire is after: those who stand at the back and shoot, cast or mend, the dearest of them first (what one of them is worth: cost by the head, and its tier). User, 29 Dec: "make it so the balor will use it's ability's fire pillar to assasinate the backline"
  const backOf = (api) => (u) => { const w = (v) => (v.def.cost || 1) / Math.max(1, v.def.count || 1) * (1 + 0.6 * ((v.tier || 1) - 1)) * (v.resist && v.resist.fire >= 1 ? 0 : 1); return api.enemies(u).filter((v) => v.alive && !v.gone && !(v.invis > 0) && (v.def.ranged || /^(mage|support|summoner|marksman|ranger)$/.test(v.def.cls || '')) && !v.meleeMode && w(v) > 0).sort((a, b) => w(b) - w(a) || api.dist(b, u) - api.dist(a, u)); };
  AB.balor_wrath = (api, u, t, tier) => { const behind = backOf(api);
    const hell = { L: [], i: 0, far: [] }; // (whom the hellfire runs to, in turn)
    u._bCut = -1; let tickW = 0, struck = false, landed = false, called = false; u._bw = 1; const tipOf = () => { const e = u._e8, q = e && e.tip; return q ? [u.x + (u._e8s || 1) * q[0], u.y - (u.alt || 0) + (u._bdy || 0) + q[1]] : [u.x + u.face * 30, u.y - (u.alt || 0) - u.spr.h * 0.75]; }; // (where the point of his right blade is, as he is drawn)
    api.S.play('roar');
    u.hover = true;
    api.channel(u, 2.6, (api, u, dt, el) => {
      const tgt = u.tgt && u.tgt.alive ? u.tgt : api.nearest(u, api.enemies(u));
      // nobody left where his blades could find him: he lets them sink and is done, instead of cutting the empty air to the end of it (user, 26 Dec: "Ensure balors rapid-whip animation doesnt keep whipping nothing if everything died already")
      if (el < 2.1 && el > 0.3 && !hell.far.length && (struck ? hell.i >= hell.L.length : !behind(u).length) && !api.enemies(u).some((v) => v.alive && !v.gone && api.dist(u, v) - v.rad * 0.5 < WAVE.len)) { u.channel = null; u.hover = false; u._bSlam = 0; u.swing = 0; return; }
      if (tgt) u.face = Math.sign(tgt.x - u.x) || u.face;
      if (el < 2.1) u.swing = 0.2; else if (!u._bSlam) { u._bSlam = 1; api.aoe(u, 'slam', 2.3 - el); } // (at the end it comes down with the sword)
      for (let i = 0; i < 2; i++) api.FX.fireBit(u.x + (api.R() - 0.5) * u.rad * 2, u.y - (u.alt || 0) - api.R() * u.spr.h * 0.8, 0, 2);
      if (el < 0.6) { const q = tipOf(); for (let i = 0; i < 2; i++) part(api, { x: q[0] + (Math.random() - 0.5) * 26, y: u.y, z: u.y - q[1] + (Math.random() - 0.5) * 22, vx: 0, vz: 18 + Math.random() * 30, life: 0.25 + Math.random() * 0.2, s: 2, c: ['#ffdc6a', '#ff8a2a', '#f86a1a'][i + (Math.random() < 0.5 ? 1 : 0)], g: -40 }); if (!called && el > 0.4) { called = true; api.S.play('whoosh'); api.FX.ring(q[0], q[1], 14, '#ffb04a'); } } // (it gathers between the lifted blades)
      // hellfire: it strikes the ground before him, runs under the fighting to those at the back, from one to the next, and under each it bursts up
      if (!struck && el > 0.6 && tgt) {
        struck = true; let back = behind(u), cur = back[0] || tgt, d0 = Math.max(HF.hop, Math.min(0.3, api.dist(u, cur) / 900)), at = 0.6 + d0; const hit = new Set(); let from = [u.x + u.face * 18, u.y + 2];
        for (let k = 0; k < (tier >= 2 ? 7 : 5) && cur; k++) { hit.add(cur); hell.L.push({ v: cur, at, k, from, d: k ? HF.hop : d0 }); from = [cur.x, cur.y]; at += HF.hop; const near = (L) => L.filter((v) => !hit.has(v)).sort((a, b) => api.dist(a, cur) - api.dist(b, cur))[0]; cur = near(back) || near(api.enemies(u).filter((v) => api.dist(v, cur) < 90)); } // (from one of them to the next; then to whoever is near)
        api.S.play('boom'); api.B.shake = Math.max(api.B.shake || 0, 6); }
      while (hell.i < hell.L.length) { const q = hell.L[hell.i], v = q.v; runs(api, q.from, [v.x, v.y], 1 - Math.max(0, q.at - el) / q.d); if (el < q.at) break; hell.i++; if (!v.alive || v.gone) continue; const big = !!(v.big || v.rad > 14); pillar(api, v.x, v.y, big); if (q.k % 2) api.S.play('whoosh'); api.damage(u, v, u.atk * u.ap * 1.6 * Math.pow(0.85, q.k), { type: 'fire', fire: true }); if (v.alive) { v.burn = Math.max(v.burn || 0, 2.5); stat(api, v, 'burn', 2.5, 3 * u.ap * api.atkUp(u), u); if (!v.stunImm) api.stun(v, 0.25); } }
      const sear = (v, k) => { api.damage(u, v, u.atk * u.ap * k, { type: 'fire', fire: true }); if (v.alive) { v.burn = Math.max(v.burn || 0, 2.5); stat(api, v, 'burn', 2.5, 3 * u.ap * api.atkUp(u), u); } };
      if (hell.far.length) hell.far = hell.far.filter(([v, at]) => { if (el < at) return true; if (v.alive && !v.gone) sear(v, 0.55 * WAVE.far); return false; }); // (those further off, as the wave gets there)
      // the storm of blades: four cuts, and off each of them a crescent of fire goes out over all it reaches
      if (el > 1.1 && el < 2.1) {
        tickW -= dt;
        if (tickW <= 0 && tgt) {
          tickW = 0.3; api.S.play('whoosh'); api.S.play('slash');
          const ang = Math.atan2(tgt.y - u.y, tgt.x - u.x); fireArc(api, u, ang, tier, (u._bCut = ((u._bCut || 0) + 1) % 4));
          const hits = inCone(api, u, u.x, u.y, ang, 80, 0.85);
          for (const v of hits) sear(v, 0.55); for (const [v, at] of waveMeets(api, u, ang, hits)) hell.far.push([v, el + at]);
          if (tier >= 2) { const far = hits.filter((v) => !api.flying(v) && !v.stunImm).sort((a, b) => api.dist(u, b) - api.dist(u, a))[0]; if (far) { const d = api.dist(u, far) || 1; far.vx = (u.x - far.x) / d * 140; far.vy = (u.y - far.y) / d * 80; } }
        }
      }
      // land in an explosion of flame
      if (!landed && el > 2.3) {
        landed = true; u.hover = false; u._bSlam = 0; api.aoeLand(u, 'slam');
        api.explode(u.x + u.face * 10, u.y, tier >= 3 ? 58 : 44, u.atk * u.ap * 1.2, u, { ignite: 1, crater: true, knock: 60, type: 'fire' });
      }
    });
  };

  // Balor: burning aura, takes wing when its target flies (it burst when slain until v0.9.127: user, 26 Dec)
  PS.balor = {
    onStart(api, u) { u._auraT = 0; },
    onTick(api, u, dt) {
      if (G.BalorFight) G.BalorFight.tick(api, u, dt); // (right blade, left blade, both: js/eight/demons.js)
      u._auraT = (u._auraT || 0) - dt;
      if (!G.still(u) && api.R() < dt * 10) api.FX.fireBit(u.x + (api.R() - 0.5) * u.rad * 2.2, u.y - (u.alt || 0) - api.R() * u.spr.h * 0.9, 0, 2);
      if (!u.channel) u.hover = !!(u.tgt && u.tgt.alive && api.flying(u.tgt));
      if (u._auraT > 0) return; u._auraT = 1;
      for (const v of api.enemies(u)) if (api.gap(u, v) < 38 + v.rad) { api.damage(u, v, u.atk * 0.12, { type: 'fire', fire: true }); if (v.alive) stat(api, v, 'burn', 1.5, 2 * api.atkUp(u), u); }
    },
  };

  // ======================================================================================
  // ART: shared helpers
  // ======================================================================================
  // s = per-creature size factor on top of G.SCALE (keeps the drawing code in a comfortable unit space)
  function mk(w, h, s = 1) { const k = K * s, [c, g] = A.canvas(Math.ceil(w * k), Math.ceil(h * k)); g.scale(k, k); c._k = k; return [c, g, A.pen(g)]; }
  function fin(c, g, seed, o) { g.setTransform(1, 0, 0, 1, 0, 0); return A.finish(c, Object.assign({ seed, noise: 0.12, grad: 0.14 }, o || {})); }
  // glowing details drawn after finish(): hard alpha, no outline, no shading
  function glow(c, fn) {
    const [o, g] = A.canvas(c.width, c.height); g.scale(c._k || K, c._k || K); FL = []; fn(A.pen(g), g); const fl = FL; FL = null; FZ = 0;
    const im = g.getImageData(0, 0, o.width, o.height), d = im.data;
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 90 ? 255 : 0;
    g.putImageData(im, 0, 0); c.getContext('2d').drawImage(o, 0, 0); if (fl.length) A.fires(c, fl);
  }
  const frame = (c, ax, ay, h, fx, fy, fr) => { const k = c._k || K; return { c, ax: ax * k, ay: ay * k, h: h * k, face: { x: fx * k, y: fy * k, r: fr * k } }; };
  // where the body bends, for the ragdoll (js/ragdoll.js): drawing units → canvas pixels relative to the feet anchor
  const withJ = (fr, c, ax, ay, J) => { const k = c._k || K, o = {}; for (const key in J) { const v = J[key];
    const seg = (q) => [(q[0] - ax) * k, (q[1] - ay) * k, (q[2] - ax) * k, (q[3] - ay) * k, (q[4] || 1) * k]; // ([x0, y0, x1, y1, w]: a held thing end to end; a list of them: extra bones, headX / bodyX)
    o[key] = Array.isArray(v) ? (v[0] && v[0].segs ? v.map((w) => ({ at: [(w.at[0] - ax) * k, (w.at[1] - ay) * k], near: w.near, segs: w.segs.map(seg) })) : Array.isArray(v[0]) ? v.map(seg) : v.length >= 4 ? seg(v) : [(v[0] - ax) * k, (v[1] - ay) * k]) : typeof v === 'number' ? v * k : v && v.at ? { at: [(v.at[0] - ax) * k, (v.at[1] - ay) * k], dir: v.dir, w: v.w * k } : v; }
    fr.joints = o; return fr; };
  // three-tone blob: shadow body, mid tone up-left, highlight
  const mixC = (a, b, t) => { const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), p = h(a), q = h(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  function blob(P, x, y, rx, ry, cols) {
    P.e(x, y, rx, ry, cols[0]);
    P.e(x - rx * 0.06, y - ry * 0.08, rx * 0.88, ry * 0.86, mixC(cols[0], cols[1], 0.6)); P.e(x - rx * 0.14, y - ry * 0.18, rx * 0.78, ry * 0.72, cols[1]);
    P.e(x - rx * 0.24, y - ry * 0.36, rx * 0.54, ry * 0.42, mixC(cols[1], cols[2], 0.5)); P.e(x - rx * 0.32, y - ry * 0.5, rx * 0.32, ry * 0.22, cols[2]);
  }
  // layered teardrop flame (4 tones); ph animates the flicker
  let FL = null, FZ = 0; // (while a frame's glow is painted: its flames, for the turned views; FZ: how far to the near side, px)
  function flame(P, x, y, s, ph, hot) {
    const w = Math.sin(ph) * s * 0.3; if (FL) FL.push([x, y, s, FZ]);
    P.p([[x - s * 0.6, y], [x + w, y - s * 2], [x + s * 0.6, y]], hot ? '#ffb020' : '#c8301a'); P.e(x, y - s * 0.05, s * 0.6, s * 0.5, hot ? '#ffb020' : '#c8301a');
    P.p([[x - s * 0.42, y], [x + w * 0.8, y - s * 1.45], [x + s * 0.42, y]], hot ? '#ffd860' : '#ff6a1a'); P.e(x, y, s * 0.42, s * 0.34, hot ? '#ffd860' : '#ff6a1a');
    P.p([[x - s * 0.22, y], [x + w * 0.5, y - s * 0.85], [x + s * 0.22, y]], hot ? '#fffbe0' : '#ffd040');
  }
  // chain of oval links along a polyline
  function chain(P, pts, col, dk) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], d = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(d / 1.8));
      for (let k = 0; k < n; k++) { const s = k / n, x = x1 + (x2 - x1) * s, y = y1 + (y2 - y1) * s; P.e(x, y, (k + i) % 2 ? 0.9 : 1.2, (k + i) % 2 ? 1.2 : 0.8, (k + i) % 2 ? dk : col); }
    }
  }
  const curve = (x1, y1, cx, cy, x2, y2, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const s = i / n, a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, cc = s * s; return [a * x1 + b * cx + cc * x2, a * y1 + b * cy + cc * y2]; });
  function horn(P, x, y, dx, dy, len, w, col, dkc) { // curved tapering horn
    const pts = curve(x, y, x + dx * len * 0.3 - dy * len * 0.35, y + dy * len * 0.3 + dx * len * 0.35 - len * 0.2, x + dx * len, y + dy * len, 6);
    pts.forEach(([px, py], i) => P.e(px, py, w * (1 - i / 7), w * (1 - i / 7), i > 3 ? col : dkc));
    pts.forEach(([px, py], i) => i < 6 && P.px(px - 0.4, py - 0.6, SH(col, 0.35)));
  }

  // ======================================================================================
  // IMP: T1 bare little devil · T2 crude spiked harness, bigger horns, a pitchfork · T3 molten-rune obsidian armor, ram horns, flaming trident
  // ======================================================================================
  function imp(pose, tier) {
    const [c, g, P] = mk(34, 30, 0.7), B = A.beastKit(P, g);
    const ph = pose.walk || 0, wing = pose.wing || (ph % 2 ? 2 : 1), sw = Math.sin(ph * Math.PI / 2), atk = pose.atk || 0;
    const SK = '#c43a30', DK = '#4a0c14', FAR = '#8a2026', hornC = tier >= 3 ? '#4a4048' : '#ecdcb4', hornD = tier >= 3 ? '#1c141a' : '#a89a70', PL = '#2e242c', PLl = '#5e505e';
    const cx = 15, by = 23 - Math.abs(sw) * 0.8;
    // wings: a dark leathery sail hung from a bony arm and three long fingers, scalloped at the edge
    const wingAt = (x, y, k, col, bone) => { const F = wing === 1 ? [[-3, -8.6], [-9.6, -11.4], [-13, -6.6], [-10.6, -1.4]] : [[-5.6, -1.6], [-13, 0.6], [-12, 5.6], [-6.4, 6.4]], pt = (q) => [x + q[0] * k, y + q[1] * k], w = pt(F[0]), t = F.slice(1).map(pt), mid = (a, b) => [(a[0] + b[0]) / 2 + (x - (a[0] + b[0]) / 2) * 0.22, (a[1] + b[1]) / 2 + (y - (a[1] + b[1]) / 2) * 0.22];
      const pts = [[x, y], w, t[0], mid(t[0], t[1]), t[1], mid(t[1], t[2]), t[2], mid(t[2], [x, y + 2])]; P.p(pts, SH(col, -0.35)); P.p(pts.map(([a, b]) => [a + (x - a) * 0.08, b + (y - b) * 0.08 - 0.3]), col);
      for (const q of t) P.l(w[0], w[1], q[0], q[1], 0.75, bone); P.l(x, y, w[0], w[1], 1.5, SH(bone, -0.3)); P.l(x, y - 0.3, w[0], w[1] - 0.3, 0.8, bone); P.p([[w[0] - 0.7, w[1]], [w[0] + 0.4, w[1] - 2.2], [w[0] + 0.7, w[1]]], '#e8d8b0'); };
    A.part(g, 'wingF', { root: [cx - 0.4, by - 11], out: 0.85, t: 0.8 }); wingAt(cx - 0.4, by - 11, 0.92, '#4a1018', '#7a2a2a'); 
    // tail with its stinger
    A.part(g, 'tail'); const tw = atk === 1 ? -6 : atk === 2 ? 4 : sw * 1.5, tp = curve(cx - 2, by - 4, cx - 10, by + 2, cx - 9 + tw * 0.3, by - 8 + tw, 9);
    tp.forEach(([x, y], i) => P.e(x, y, 1.35 - i * 0.07, 1.35 - i * 0.07, FAR)); tp.forEach(([x, y], i) => P.e(x - 0.2, y - 0.3, 0.8 - i * 0.04, 0.7 - i * 0.04, SK));
    const [sx, sy] = tp[tp.length - 1]; P.e(sx, sy - 0.4, 1.5, 1.3, '#2e7a22'); P.p([[sx - 1.3, sy - 0.4], [sx + 0.6, sy - 3.8], [sx + 1.3, sy - 0.4]], '#58b83a'); if (tier >= 2) P.p([[sx - 0.8, sy + 0.8], [sx - 3, sy - 0.6], [sx - 0.6, sy - 0.8]], '#2e7a22');
    // legs: bent, dangling as it hovers, hooked toes
    const leg = (x, s, col, near) => { const hp = [cx + x, by - 4], kn = [cx + x + 1.7 + s, by - 1.4], hk = [cx + x + 0.2 + s, by + 0.8], ft = [cx + x + 1.6 + s, by + 2.2]; if (near) { B.cap(hp, kn, 2.1, 1.6, DK); B.cap(kn, hk, 1.6, 1.3, DK); } B.seg(hp, kn, 1.7, 1.2, col, near); B.seg(kn, hk, 1.15, 0.85, col, near); B.seg(hk, ft, 0.85, 0.8, col, false); for (const q of [0.4, 1.4]) P.l(ft[0] + q, ft[1], ft[0] + q + 1.1, ft[1] + 0.7, 0.6, hornC); };
    A.part(g, 'legF'); leg(-1.6, -sw, FAR, false);
    A.part(g, 'armF'); { const e = [cx + 4.8, by - 6.8], d = [cx + 6, by - 4.4]; B.seg([cx + 2.6, by - 9.2], e, 1.15, 0.95, FAR, false); B.seg(e, d, 0.95, 0.8, FAR, false); P.e(d[0], d[1], 1, 0.9, FAR); }
    // a round pot belly under narrow shoulders
    A.part(g, 'torso'); B.er(cx, by - 6.2, 4.7, 4.8, 0, DK); B.vol(cx - 0.4, by - 8.6, 3.5, 3.2, 0, SK, { lo: -0.34, hi: 0.18 }); B.vol(cx + 0.2, by - 5.8, 4.2, 4.1, 0, SK, { lo: -0.34, hi: 0.2 }); B.er(cx + 1.7, by - 5.2, 2.2, 2.9, 0, '#d86a50'); for (let i = 0; i < 3; i++) P.l(cx + 0.4, by - 6.8 + i * 1.5, cx + 3.2, by - 6.9 + i * 1.5, 0.5, '#a83a30'); P.px(cx + 2, by - 4.4, DK);
    A.part(g, 'legN'); leg(1.5, sw, SK, true);
    A.part(g, 'torso'); if (tier === 2) { P.l(cx - 3.6, by - 9.8, cx + 3.8, by - 4.2, 1.3, '#5a3a22'); P.l(cx + 3.4, by - 10, cx - 3.4, by - 4.4, 1.3, '#6e4a2c'); for (const [x, y] of [[cx, by - 7], [cx - 2.4, by - 8.6], [cx + 2.4, by - 5.4]]) { P.e(x, y, 0.8, 0.8, '#8a8a94'); P.px(x - 0.2, y - 0.4, '#f0f0f4'); } }
    if (tier >= 3) { B.vol(cx + 0.2, by - 8, 4.3, 3.5, 0, PL, { lo: -0.4, hi: 0.4 }); P.l(cx - 3.4, by - 5.2, cx + 4, by - 5.4, 0.8, PLl); B.vol(cx - 3.2, by - 10.4, 2, 1.6, -0.3, PL, { lo: -0.4, hi: 0.5 }); }
    A.part(g, 'wingN', { root: [cx - 1.6, by - 10.4], out: 0.85, t: 0.8 }); wingAt(cx - 1.6, by - 10.4, 1, '#7e1c24', '#c04a3e'); // near wing, folded off the back
    // head: big and round on a short neck. horns, a long ear, heavy brow, snub nose and a mouthful of needles
    const hx = cx + 3, hy = by - 13.4, hl = tier >= 3 ? 1.25 : tier >= 2 ? 1 : 0.7;
    // near arm and weapon
    const aa = atk === 1 ? -2.2 : atk === 2 ? 0.1 : 0.7 + sw * 0.15, s0 = [cx - 0.2, by - 8.2], d = atk === 1 ? [cx - 5.2, by - 11.8] : [cx + 1.4 + Math.cos(aa) * 5, by - 8 + Math.sin(aa) * 5], el = B.ik(s0, d, 3.4, 3.2, -1), wa = atk === 1 ? -2.35 : aa - 0.9, ux = Math.cos(wa), uy = Math.sin(wa);
    const headOn = () => {
    const hornAt = (x, y, d, col) => { const pts = [[x, y], [x + d * 1.2 * hl, y - 2.6 * hl], [x + d * 0.6 * hl, y - 5.6 * hl]]; B.cap(pts[0], pts[1], 1.35, 0.95, SH(col, -0.35)); B.cap(pts[1], pts[2], 0.95, 0.35, SH(col, -0.35)); B.cap([pts[0][0] - 0.3, pts[0][1]], [pts[1][0] - 0.3, pts[1][1]], 0.8, 0.55, col); P.l(pts[1][0] - 0.2, pts[1][1], pts[2][0], pts[2][1], 0.7, col); };
    A.part(g, 'horn', { z: -1e-4, zp: 2 * c._k, mirror: false }); hornAt(hx + 2, hy - 2.8, 1, hornD); A.part(g, 'head'); B.er(hx + 0.2, hy, 4.9, 4.5, 0, DK); B.vol(hx, hy, 4.4, 4, 0, SK, { lo: -0.34, hi: 0.2 }); B.vol(hx + 2.6, hy + 1.1, 2.6, 1.8, 0.1, SK, { lo: -0.2, hi: 0.18 });
    P.p([[hx + 0.2, hy + 1.6], [hx + 5, hy + 1.3], [hx + 3.6, hy + 3.6], [hx + 1.4, hy + 3.4]], '#2a0608'); for (let i = 0; i < 4; i++) P.p([[hx + 0.9 + i * 1.05, hy + 1.6], [hx + 1.7 + i * 1.05, hy + 1.6], [hx + 1.3 + i * 1.05, hy + 2.7]], '#fff4d8'); P.e(hx + 5, hy + 0.4, 0.8, 0.65, SH(SK, 0.12));
    A.faceMarks(g, { r: 4.4, eyes: [[hx + 1.25, hy - 0.1, 1.40, 1.30, 0, '#ffe040', 'N'], [hx + 3.6, hy - 0.1, 1.40, 1.30, 0, '#ffd840', 'F']] });
    A.part(g, 'wingN', { root: [hx - 2.4, hy], z: 0, zp: 3.4 * c._k, out: 0.7, t: 0.8, mirror: true }); P.p([[hx - 2.4, hy - 1.4], [hx - 8, hy - 3.6], [hx - 5.4, hy - 0.4], [hx - 2.4, hy + 1.6]], SK); P.p([[hx - 2.8, hy - 0.8], [hx - 6.4, hy - 2.7], [hx - 3, hy + 0.6]], '#6a1420');
    A.part(g, 'head'); P.p([[hx - 0.4, hy - 2.2], [hx + 2, hy - 1], [hx + 4.4, hy - 1.7], [hx + 4.2, hy - 0.8], [hx + 2, hy - 0.1], [hx - 0.4, hy - 1.2]], SH(SK, -0.45)); A.part(g, 'horn', { z: 0, zp: 2 * c._k, mirror: false }); hornAt(hx - 1.4, hy - 3, -1, hornC);
    };
    const armOn = () => {
    A.part(g, 'weaponN'); if (tier >= 2) { const L = atk === 1 ? 9 : tier >= 3 ? 13 : 11, w = [d[0] + ux * L, d[1] + uy * L], hf = tier >= 3 ? '#2a2026' : '#6a4a2e'; P.l(d[0] - ux * 4, d[1] - uy * 4, w[0], w[1], 1.3, SH(hf, -0.3)); P.l(d[0] - ux * 4, d[1] - uy * 4 - 0.3, w[0], w[1] - 0.3, 0.6, SH(hf, 0.35));
      const M = tier >= 3 ? '#6a5e6a' : '#c0c4cc', q = tier >= 3 ? 2 : 1.7; P.l(w[0] + uy * q, w[1] - ux * q, w[0] - uy * q, w[1] + ux * q, 1.1, M); for (const o of tier >= 3 ? [-q, 0, q] : [-q, q]) P.l(w[0] - uy * o, w[1] + ux * o, w[0] - uy * o + ux * 3.4, w[1] + ux * o + uy * 3.4, 0.9, M); c._prong = [w[0] + ux * 3, w[1] + uy * 3]; }
    A.part(g, 'armN'); B.cap(s0, el, 1.75, 1.5, DK); B.cap(el, d, 1.5, 1.4, DK); B.seg(s0, el, 1.35, 1.1, SK, true); B.seg(el, d, 1.1, 0.9, SK, true); P.e(d[0], d[1], 1.25, 1.15, SK); if (tier >= 3) { B.vol(s0[0], s0[1] - 0.5, 2, 1.6, 0.2, PL, { lo: -0.4, hi: 0.5 }); B.cap(B.ik(s0, d, 3.4, 3.2, -1), [(el[0] + d[0]) / 2, (el[1] + d[1]) / 2], 1.35, 1.2, PLl); }
    if (tier < 2) for (let i = -1; i < 2; i++) P.l(d[0] + Math.cos(aa) * 0.8, d[1] + Math.sin(aa) * 0.8 + i * 0.7, d[0] + Math.cos(aa) * 2.6, d[1] + Math.sin(aa) * 2.6 + i * 1, 0.6, hornC);
    };
    headOn(); armOn(); // (the arm toward you goes over everything; the far one, drawn first, stays behind body and face)
    fin(c, g, 41 + ph + tier * 7, { noise: 0.06 });
    glow(c, (Q) => {
      for (const ex of [1.2, 3.5]) { Q.e(hx + ex, hy - 0.1, 0.85, 0.7, '#ffe040'); Q.px(hx + ex + 0.3, hy - 0.1, '#5a1a08'); }
      Q.px(sx + 0.2, sy - 2, '#c8ff9a');
      if (tier >= 3) { for (const [x, y] of [[cx - 1, by - 8.4], [cx + 1, by - 7], [cx + 2.6, by - 8.4]]) Q.px(x, y, '#ff8a1a'); if (c._prong) flame(Q, c._prong[0], c._prong[1] + 1, 1.6, ph * 1.7 + 1, true); }
    });
    return frame(c, cx, by + 3, 26, hx, hy, 5);
  }

  // ======================================================================================
  // LEMURE: T1 molten blob · T2 iron shackles and dragging chain · T3 fused bone armor, spiked collar, visible molten core
  // ======================================================================================
  // LEMURE: a lesser devil melting into its own puddle: a sagging, rolled torso, a slack dull-eyed face with stubby horns,
  // a drooping clawed arm, ooze dripping everywhere. T1 bare · T2 iron shackles and a dragged chain · T3 fused bone plates,
  // a spiked collar and a molten core glowing through the cracks
  function lemure(pose, tier) {
    const [c, g, P] = mk(32, 29, 0.8);
    const ph = pose.walk || 0, wob = Math.sin(ph * Math.PI / 2), atk = pose.atk || 0;
    const F = ['#3e0c1e', '#6a1c32', '#9a3650', '#c85c74', '#f0909a'], OOZ = ['#7a2236', '#b4485c', '#f0a8b0'], BONE = ['#a89878', '#e8dcc0'];
    const cx = 14, by = 25, lean = atk === 2 ? 1.8 : atk === 1 ? -0.8 : wob * 0.8, top = by - 15 + Math.abs(wob) * 0.4; // top: the shoulder line (it shambles, swaying)
    // the puddle it drags along: a dark rim, a glossy pool, loose blobs sliding ahead and behind with the shamble
    A.part(g, 'robe', { zs: 4.4, t: 9 * c._k }); P.e(cx + 0.5, by, 12.5, 2.7, F[0]); P.e(cx, by - 0.4, 11, 1.9, OOZ[0]); P.e(cx - 4, by - 0.8, 3.4, 0.55, OOZ[1]); P.px(cx - 5.6, by - 1.1, OOZ[2]);
    for (const [x, w, sl] of [[cx + 11, 1.8, 1], [cx - 11.4, 1.5, -1], [cx + 7.4, 1.1, 0.5]]) P.e(x + sl * wob * 0.8, by - 0.2, w * 1.5, w * 0.65, OOZ[0]);
    // far arm: from the front edge of the chest, reaching limply ahead behind the near one, dripping
    { const fx = cx + 12.4 + lean * 0.8 - wob * 0.6, fy = top + 8.4 + wob * 0.5; A.part(g, 'armF'); P.l(cx + 5 + lean, top + 3.4, cx + 9.4 + lean, top + 5.2, 2.6, F[0]); P.l(cx + 9.4 + lean, top + 5.2, fx, fy, 2.2, F[0]);
    P.e(fx + 0.2, fy + 0.5, 1.5, 1.2, F[1]); P.l(fx + 0.4, fy + 1.2, fx + 0.6, fy + 3.4, 0.8, OOZ[0]); }
    A.part(g, 'flat', { z: -0.5 }); if (tier >= 2) chain(P, [[cx - 6, by - 6], [cx - 10, by - 3], [cx - 13, by - 1.6], [cx - 15, by - 1]], '#8a8a96', '#3a3a44');
    // the lower body: no legs, a skirt of flesh melting out into the puddle, its hem running in scallops
    A.part(g, 'robe', { zs: 1.3 }); P.p([[cx - 10, by - 0.4], [cx - 8.6, by - 3.2], [cx - 6, by - 6.8], [cx + 5.6, by - 6.8], [cx + 8.6, by - 3.2], [cx + 10, by - 0.4]], F[0]);
    P.p([[cx - 8.8, by - 0.9], [cx - 7.6, by - 3.4], [cx - 5.2, by - 6.4], [cx + 4.8, by - 6.4], [cx + 7.6, by - 3.4], [cx + 8.6, by - 0.9]], F[1]);
    P.e(cx - 3, by - 3.6, 3.2, 1.4, F[2]); for (let q = 0; q < 6; q++) P.e(cx - 7.5 + q * 3, by - 0.6 + (q % 2) * 0.3, 1.5, 0.9, q % 2 ? F[1] : F[0]); // the scalloped hem
    // the torso: a sagging, pot-bellied lump with a hunch of shoulders
    const tx = cx + lean * 0.6;
    A.part(g, 'torso', { zs: 1.2 }); P.e(tx + 0.4, by - 9.6, 6.4, 5.2, F[0]); P.e(tx, by - 10, 5.6, 4.6, F[1]); P.e(tx - 1.2, by - 11, 3.8, 3, F[2]); P.e(tx - 2.2, by - 12.2, 1.8, 1.2, F[3]);
    P.e(tx + 3.4, by - 8.6, 3, 2.6, F[1]); P.e(tx + 3, by - 9.2, 1.6, 1.2, F[2]); // the belly sags forward
    P.e(tx + lean * 0.4, top + 1, 5.4, 2.4, F[1]); P.e(tx - 1.2 + lean * 0.4, top + 0.4, 3, 1.2, F[3]); // shoulders
    // flesh rolls: the belly overhanging the skirt, a sag of chest, each a dark crease with a lit ridge above
    for (const [y, w, ox] of [[by - 6.4, 6.6, 0.6], [by - 10.2, 4.4, 1.6]]) {
      const pts = curve(tx - w + ox, y - 0.6, tx + ox + 0.6, y + 1.4, tx + w + ox, y - 0.4, 6);
      for (let q = 0; q < pts.length - 1; q++) { P.l(pts[q][0], pts[q][1] + 0.6, pts[q + 1][0], pts[q + 1][1] + 0.6, 0.8, F[0]); P.l(pts[q][0], pts[q][1] - 0.3, pts[q + 1][0], pts[q + 1][1] - 0.3, 0.6, q > 1 && q < 5 ? F[3] : F[2]); } }
    if (tier >= 3) { // fused bone plates along the back, the core glowing through cracks in the belly
      A.part(g, 'spine', { t: 1.4 * c._k }); for (const [x, y, L] of [[tx - 6.4, top + 4, 3.6], [tx - 5, top + 1, 4.4], [tx - 2.6, top - 0.6, 3.8]]) { P.p([[x - 1.4, y + 1], [x - 1.6, y - L], [x + 1.4, y + 1]], BONE[0]); P.p([[x - 0.6, y + 0.6], [x - 1, y - L + 1.2], [x + 0.6, y + 0.6]], BONE[1]); }
      A.part(g, 'torso', { zs: 1.2 }); P.l(tx + 0.4, by - 11, tx + 2.6, by - 8.8, 1, '#2a0408'); P.l(tx + 2.6, by - 8.8, tx + 1.6, by - 7, 0.9, '#2a0408'); P.l(tx - 1.6, by - 9.4, tx - 0.6, by - 7.6, 0.8, '#2a0408');
    }
    // the head: a lumpy knob slumped forward on no neck to speak of, jowls hanging past the chin
    const hx = tx + 3 + lean * 0.6, hy = top - 2.4 + (atk === 2 ? 1 : 0);
    // near arm: a drooping, half-melted limb with three hooked claws; raised up to wind up, slapped down to strike
    const sh0 = [tx - 0.4, top + 4.2], el = atk === 1 ? [tx + 8.6, top + 4] : atk === 2 ? [tx + 7.6, top + 5.4] : [tx + 4.4 + wob * 0.8, top + 8],
      hd = atk === 1 ? [tx + 11.4, top - 4.4] : atk === 2 ? [tx + 13.6, top + 8.4] : [tx + 8.6 + wob * 1.2, top + 11];
    const headOn = () => {
    A.part(g, 'head'); P.e(hx - 0.6, hy + 2.4, 4.2, 1.4, F[0]); // the crease where head sinks into shoulders
    P.e(hx, hy, 4.3, 3.8, F[0]); P.e(hx - 0.3, hy - 0.4, 3.7, 3.2, F[2]); P.e(hx - 0.9, hy - 1.2, 2.8, 2, F[3]); P.e(hx - 1.6, hy - 2, 1.3, 0.8, F[4]);
    P.e(hx + 2.2, hy + 2.4, 2.2, 1.7, F[1]); P.e(hx - 1.4, hy + 2.5, 1.9, 1.4, F[1]); P.e(hx + 2.4, hy + 3.2, 1.6, 0.8, F[0]); // jowls
    const hl = tier >= 3 ? 1.35 : tier >= 2 ? 1.15 : 1;
    A.part(g, 'horn', { z: 0, zp: 1.8 * c._k }); for (const [x, d] of [[hx - 2.2, -0.45], [hx + 1, 0.3]]) { P.p([[x - 1, hy - 2.6], [x + d * 2, hy - 2.6 - 2.2 * hl], [x + 1, hy - 2.6]], BONE[0]); P.px(x + d * 1.4, hy - 3.6 - hl, BONE[1]); } // stubby horns
    // the slack face: heavy drooping lids over dull eyes, a sagging open mouth trailing drool
    A.part(g, 'head'); for (const ex of [hx - 0.4, hx + 2.4]) { P.e(ex, hy - 0.1, 1.05, 0.8, '#2a0810'); P.l(ex - 1.1, hy - 0.8, ex + 1, hy - 0.5, 0.65, F[1]); }
    A.faceMarks(g, { r: 4, eyes: [[hx - 0.4, hy + 0.1, 1.45, 1.35, 0, '#ff8a2a', 'N'], [hx + 2.4, hy + 0.1, 1.45, 1.35, 0, '#ff8030', 'F']] }); A.part(g, 'head');
    const mo = atk === 1 ? 1.3 : atk === 2 ? 1.6 : 1;
    P.e(hx + 1.6, hy + 2, 1.4, mo, '#2a0810'); P.px(hx + 1, hy + 1.4, '#e8d8c0'); P.px(hx + 2.4, hy + 1.4, '#e8d8c0');
    const dr = (ph % 2) * 0.9; P.l(hx + 1.8, hy + 2 + mo, hx + 2, hy + 4 + mo + dr, 0.6, OOZ[1]); P.e(hx + 2, hy + 4.3 + mo + dr, 0.5, 0.6, OOZ[2]); // a string of drool
    if (tier >= 2) { P.e(hx - 0.8, hy + 3.8, 4, 1, '#3a3a44'); P.e(hx - 1, hy + 3.5, 3.2, 0.45, '#8a8a96'); } // shackle collar
    if (tier >= 3) for (let q = 0; q < 4; q++) P.p([[hx - 3.8 + q * 2, hy + 3.4], [hx - 3.2 + q * 2, hy + 1.4], [hx - 2.6 + q * 2, hy + 3.4]], '#6a6470'); // its spikes
    };
    const armOn = () => {
    A.part(g, 'armN'); P.l(sh0[0], sh0[1], el[0], el[1], 3.8, F[0]); P.l(el[0], el[1], hd[0], hd[1], 3.2, F[0]); P.l(sh0[0], sh0[1] - 0.3, el[0], el[1] - 0.4, 2.8, F[2]); P.l(el[0], el[1] - 0.3, hd[0], hd[1] - 0.3, 2.2, F[2]); P.l(sh0[0], sh0[1] - 0.9, el[0], el[1] - 1, 0.9, F[3]);
    P.e(el[0], el[1] + 0.5, 1.5, 1.1, F[0]); P.e(el[0], el[1], 1.2, 0.9, F[1]); P.e(hd[0], hd[1], 1.9, 1.6, F[1]); P.e(hd[0] - 0.4, hd[1] - 0.5, 1, 0.7, F[3]);
    const fa = atk === 1 ? -1.3 : atk === 2 ? 0.7 : 1.0; // the claws hang the way the hand points
    for (let q = -1; q <= 1; q++) { const a = fa + q * 0.5, x2 = hd[0] + Math.cos(a) * 2.8, y2 = hd[1] + Math.sin(a) * 2.8; P.l(hd[0] + Math.cos(a) * 1.2, hd[1] + Math.sin(a) * 1.2, x2, y2, 0.7, BONE[1]); }
    if (tier >= 2) { const mx = el[0] + (hd[0] - el[0]) * 0.55, my = el[1] + (hd[1] - el[1]) * 0.55; P.e(mx, my, 1.7, 1.2, '#3a3a44'); P.px(mx - 0.4, my - 0.5, '#8a8a96'); } // manacle
    if (atk === 2) for (const [x, y] of [[hd[0] + 3, hd[1] - 1.5], [hd[0] + 3.4, hd[1] + 1.4], [hd[0] + 1.4, hd[1] + 3]]) P.e(x, y, 0.7, 0.6, OOZ[1]); // the slap splatters
    };
    headOn(); armOn(); // (the arm toward you goes over everything; the far one, drawn first, stays behind body and face)
    // ooze drips sliding off it, a beat apart
    for (const [x, y0, L, k] of [[tx - 5.6, by - 9, 3.6, 0], [tx + 6, by - 8.4, 3, 0.33], [hd[0] - 0.2, hd[1] + 1.2, 2.4, 0.66]]) {
      const d = ((ph / 4 + k) % 1) * L; P.l(x, y0, x + 0.2, y0 + d, 0.8, OOZ[0]); P.e(x + 0.2, y0 + d + 0.4, 0.6, 0.8, OOZ[1]); }
    fin(c, g, 53 + ph + (atk || 0) * 7 + tier * 5);
    glow(c, (Q) => {
      const ec = tier >= 3 ? '#ff8a2a' : '#b86a3a'; Q.px(hx - 0.4, hy + 0.2, ec); Q.px(hx + 2.4, hy + 0.2, ec); // dull embers low in the eyes
      if (tier >= 3) { Q.l(tx + 0.4, by - 11, tx + 2.6, by - 8.8, 0.5, '#ff6a1a'); Q.l(tx + 2.6, by - 8.8, tx + 1.6, by - 7, 0.5, '#ffb040'); Q.px(tx - 1.2, by - 8.4, '#ff6a1a'); }
    });
    return frame(c, cx, by + 1, 21, hx, hy, 5);
  }

  // ======================================================================================
  // QUASIT: T1 bare skulking imp · T2 leather wraps and a bone dagger · T3 hooded shadow cloak, dual obsidian blades, glowing runes
  // ======================================================================================
  function quasit(pose, tier) {
    const [c, g, P] = mk(28, 26, 0.84), B = A.beastKit(P, g);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), atk = pose.atk || 0, SK = '#6a8652', FAR = '#40542f', DK = '#1c2616', LT = '#a4be82';
    const GA = G.Gait && G.Gait.two(pose, { k: c._k, A: 3.7, up: 2, leg: 5, bob: 1, n: 1, f: 0.4, L: 2.8, fc: 0.6, kind: 'bird' }), cx = 12, by = 22 - (GA ? GA.bob - 0.3 : Math.abs(Math.cos(ph * Math.PI / 2)) * 0.6), gy = 22.6;
    // a long whip of a tail, barbed
    A.part(g, 'tail'); const tp = curve(cx - 3, by - 5, cx - 10.6, by - 2, cx - 9, by - 11, 10); tp.forEach(([x, y], i) => P.e(x, y, 1.3 - i * 0.05, 1.3 - i * 0.05, FAR)); tp.forEach(([x, y], i) => P.e(x - 0.2, y - 0.3, 0.7, 0.65, i % 2 ? SK : SH(SK, -0.12))); P.p([[cx - 10.4, by - 10.6], [cx - 8.4, by - 14.4], [cx - 7.6, by - 10.8]], '#e0d6b4');
    if (tier >= 3) { // a tattered shadow cape hung from the shoulders down its back, fluttering as it walks
      A.part(g, 'cape'); const fl = sw * 0.8; P.p([[cx + 1.6, by - 12.6], [cx - 2.6, by - 12.4], [cx - 5.6, by - 8], [cx - 7 - fl, by - 2.8], [cx - 5.6 - fl, by - 4.2], [cx - 4.6 - fl * 0.6, by - 2], [cx - 3.2 - fl * 0.4, by - 3.8], [cx - 1.8, by - 2.6], [cx - 0.6, by - 6.4]], '#2c2440');
      P.l(cx - 2.6, by - 12.4, cx - 5.6, by - 8, 0.8, '#5c4c80'); P.l(cx - 5.6, by - 8, cx - 6.8 - fl, by - 3.2, 0.8, '#5c4c80'); P.l(cx - 3.2, by - 9.4, cx - 4.4 - fl * 0.5, by - 3.6, 0.7, '#443866'); }
    // crouched frog's legs
    const leg = (x, s, col, near) => { const F = GA && (near ? GA.n : GA.f), hp = [cx + (F ? x * 0.4 : x), by - 4.8], D = F && G.Gait.digi(F, hp, cx + F.X - F.x, gy - 0.6, [-1.3, -1.6], 2.7, 2.7, 1), kn = F ? D.kn : [cx + x + 2.7 + s * 0.7, by - 3.6], hk = F ? D.hk : [cx + x + 0.4 + s, by - 1.2], ft = F ? D.ft : [cx + x + 1.6 + s, gy - 0.6 - Math.max(0, near ? sw : -sw) * 0]; if (near) { B.cap(hp, kn, 2.3, 1.7, DK); B.cap(kn, hk, 1.7, 1.3, DK); } B.seg(hp, kn, 1.9, 1.3, col, near); B.seg(kn, hk, 1.25, 0.9, col, near); B.seg(hk, ft, 0.9, 0.8, col, false); for (const q of [0.4, 1.3]) P.l(ft[0] + q, ft[1], ft[0] + q + 1.2, ft[1] + 0.5, 0.6, '#e0d6b4'); };
    A.part(g, 'legF'); leg(-1.8, -sw * 1.4, FAR, false);
    const aa = atk === 1 ? -2 : atk === 2 ? 0.15 : 0.9 + sw * 0.2, sF = [cx + 2.6, by - 9.4], b2 = atk === 1 ? [cx + 8, by - 8.4] : [cx + 3.6 + Math.cos(aa + 0.5) * 4, by - 8 + Math.sin(aa + 0.5) * 4], eF = B.ik(sF, b2, 2.9, 2.9, -1); 
    const blade = (x, y, a, L, col, lit) => { P.p([[x - Math.sin(a) * 1.1, y + Math.cos(a) * 1.1], [x + Math.cos(a) * L, y + Math.sin(a) * L], [x + Math.sin(a) * 1.1, y - Math.cos(a) * 1.1]], col); P.l(x, y, x + Math.cos(a) * L * 0.8, y + Math.sin(a) * L * 0.8, 0.6, lit); };
    if (tier >= 3) { A.part(g, 'weaponF'); blade(b2[0], b2[1], aa + 0.2, 6, '#2a2232', '#54437a'); } // (the far blade stays behind the body, with its hand)
    A.part(g, 'armF'); B.seg(sF, eF, 1.1, 0.95, FAR, false); B.seg(eF, b2, 0.95, 0.75, FAR, false); P.e(b2[0], b2[1], 0.95, 0.9, FAR);
    // hunched body, pale belly, a ridge of spines
    A.part(g, 'torso'); B.er(cx + 0.3, by - 7.6, 4.2, 4.7, 0, DK); B.vol(cx + 0.2, by - 6.2, 3.6, 3.3, 0, SK, { lo: -0.34, hi: 0.14 }); B.vol(cx, by - 9.2, 3.6, 3.2, -0.2, SK, { lo: -0.32, hi: 0.2 }); B.er(cx + 1.9, by - 6.8, 1.6, 2.7, 0.05, LT); for (let i = 0; i < 3; i++) P.l(cx + 1, by - 8 + i * 1.3, cx + 3.1, by - 8.1 + i * 1.3, 0.5, SH(LT, -0.3));
    A.part(g, 'spine'); for (const [x, y, a] of [[-3.2, -8.2, 3], [-3, -10.4, -2.8], [-1.8, -12, -2.3]]) B.tufts([[cx + x, by + y, a, 2]], '#d8ceaa', 0.7);
    A.part(g, 'legN'); leg(1.4, sw * 1.4, SK, true);
    A.part(g, 'torso'); if (tier === 2) { P.l(cx - 2.8, by - 11, cx + 3.4, by - 6, 1.2, '#6a4a2e'); P.l(cx - 3.4, by - 5.4, cx + 3.8, by - 5.4, 1.4, '#7e5a38'); P.e(cx + 1.6, by - 5.4, 0.9, 0.9, '#c8c8d0'); }
    if (tier >= 3) { P.l(cx - 3, by - 11.8, cx + 2.6, by - 10.2, 1.4, '#4c3e6a'); P.e(cx + 1.8, by - 10.4, 1, 1, '#b070ff'); }
    // head: wide, with great bat ears, bulging brow, a needle grin
    const hx = cx + 3, hy = by - 13.2, ear = (pts, inn, col) => { P.p(pts, col); P.p(inn, '#a8506a'); };
    // near arm: long, bony; claws, then blades
    const s0 = [cx - 0.4, by - 8.8], ex = atk === 1 ? cx - 5.4 : cx + 1 + Math.cos(aa) * 5.4, ey = atk === 1 ? by - 12 : by - 8.6 + Math.sin(aa) * 5.4, el = B.ik(s0, [ex, ey], 3.5, 3.4, -1);
    const headOn = () => {
    A.part(g, 'wingF', { root: [hx + 1.6, hy - 1.6], z: -1e-4, zp: 2 * c._k, out: 0.6, t: 0.8 }); ear([[hx + 0.6, hy - 2], [hx + 3.6, hy - 8.2], [hx + 3.4, hy - 1.4]], [[hx + 1.6, hy - 2.6], [hx + 3.2, hy - 6.4], [hx + 2.9, hy - 2]], FAR);
    A.part(g, 'head'); B.er(hx, hy, 4.5, 4, 0, DK); B.vol(hx, hy, 4, 3.5, 0, SK, { lo: -0.34, hi: 0.2 }); B.vol(hx + 2.3, hy + 1.2, 2.3, 1.7, 0.1, SH(SK, 0.06), { lo: -0.25, hi: 0.18 });
    P.p([[hx + 0.2, hy + 1.6], [hx + 4.5, hy + 1.3], [hx + 2.8, hy + 3]], '#1a1410'); for (let i = 0; i < 4; i++) P.px(hx + 1 + i * 0.9, hy + 1.7, '#f4ecd0'); P.px(hx + 4.2, hy + 0.5, DK);
    A.faceMarks(g, { r: 4, eyes: [[hx + 1.1, hy - 0.1, 1.30, 1.20, 0, '#d070ff', 'N'], [hx + 3.1, hy - 0.1, 1.30, 1.20, 0, '#c870ff', 'F']] });
    A.part(g, 'wingN', { root: [hx - 1.8, hy], z: 0, zp: 2 * c._k, out: 0.6, t: 0.8 }); ear([[hx - 1.4, hy - 1.8], [hx - 8.2, hy - 6.6], [hx - 6.2, hy - 1.4], [hx - 2.2, hy + 1.4]], [[hx - 2.2, hy - 1], [hx - 6.8, hy - 5], [hx - 5.4, hy - 1.4], [hx - 2.6, hy + 0.4]], SK);
    A.part(g, 'head'); P.p([[hx - 0.4, hy - 2], [hx + 1.9, hy - 1.1], [hx + 4, hy - 1.6], [hx + 3.8, hy - 0.8], [hx + 1.8, hy - 0.3], [hx - 0.4, hy - 1.1]], SH(SK, -0.45));
    if (tier >= 3) { P.p([[hx - 3.8, hy - 0.4], [hx - 2.6, hy - 3.6], [hx, hy - 4.5], [hx + 3.2, hy - 3.5], [hx + 3.4, hy - 2.1], [hx + 0.8, hy - 2.7], [hx - 1.8, hy - 1.4]], '#3a3052'); P.l(hx - 2.4, hy - 3.4, hx + 2.6, hy - 3.6, 0.8, '#5c4c80'); for (let i = 0; i < 3; i++) P.p([[hx - 2.4 + i * 2, hy - 4], [hx - 1.6 + i * 2.1, hy - 7.2], [hx - 0.6 + i * 2, hy - 4.2]], '#e8dcc0'); }
    };
    const armOn = () => {
    A.part(g, 'weaponN'); if (tier === 2) blade(ex, ey, aa - 0.5, 6, '#b8a880', '#f4ead0'); if (tier >= 3) { blade(ex, ey, aa - 0.5, 7, '#3c3050', '#7a5cb0'); }
    A.part(g, 'armN'); B.cap(s0, el, 1.6, 1.4, DK); B.cap(el, [ex, ey], 1.4, 1.3, DK); B.seg(s0, el, 1.25, 1, SK, true); B.seg(el, [ex, ey], 1, 0.8, SK, true); P.e(ex, ey, 1.15, 1.05, SK);
    if (tier === 1) for (let i = -1; i < 2; i++) P.l(ex, ey + i * 0.5, ex + Math.cos(aa - 0.4 + i * 0.35) * 3.2, ey + Math.sin(aa - 0.4 + i * 0.35) * 3.2, 0.6, '#efe6c8');
    };
    headOn(); armOn(); // (the arm toward you goes over everything; the far one, drawn first, stays behind body and face)
    fin(c, g, 67 + ph + tier * 3, { noise: 0.06 });
    glow(c, (Q) => {
      for (const x of [1.1, 3.1]) { Q.e(hx + x, hy - 0.1, 0.8, 0.7, '#d070ff'); Q.px(hx + x, hy - 0.1, '#ffd8ff'); }
      if (tier >= 3) { Q.l(ex, ey, ex + Math.cos(aa - 0.5) * 5, ey + Math.sin(aa - 0.5) * 5, 0.5, '#b070ff'); for (const [x, y] of [[cx - 5.4, by - 5], [cx - 3.4, by - 9]]) Q.px(x, y, '#9a5aff'); }
    });
    return frame(c, cx, by + 1, 20, hx, hy, 4.5);
  }

  // ======================================================================================
  // HELLHOUND (also the Hellhound Rider's mount)
  // T1 bare burning hound · T2 spiked collar, scars, bigger mane · T3 iron infernal barding, molten runes, white-hot fire
  // ======================================================================================
  function dogHead(P, B, hx, hy, S, open, F, OUT, g, zo = 0) { // a gaunt hellhound's head: long fanged muzzle, heavy brow, tall ears
    const kz = g.canvas._k || K, S1 = S(1) * kz, mk = (name, z, o) => A.part(g, name, Object.assign({ z: zo + z < 0 ? -1e-4 : 1e-4, zp: Math.abs(zo + z), mirror: false }, o)); // (layers for the turned views; zo: how far to the near side this head sits, px)
    mk('ear', -2 * S1, { t: 0.7 * S1 }); P.p([[hx + S(0.2), hy - S(2.4)], [hx + S(0.9), hy - S(7.4)], [hx + S(2.4), hy - S(2)]], F[0]); // far ear
    mk('head', 0); P.p([[hx + S(0.6), hy + S(1.2)], [hx + S(7.4), hy + S(2.2 + open * 3.2)], [hx + S(6.6), hy + S(3.2 + open * 3.2)], [hx + S(0.4), hy + S(3.6)]], F[0]); P.l(hx + S(1.4), hy + S(2.6), hx + S(6.4), hy + S(2.8 + open * 3), S(0.6), F[1]); // jaw
    if (open) { P.p([[hx + S(2), hy + S(1.3)], [hx + S(4.8), hy + S(1.2)], [hx + S(3.9), hy + S(2.2)], [hx + S(4.5), hy + S(3.7)], [hx + S(2), hy + S(2.8)]], '#6a0a08'); P.l(hx + S(3.4), hy + S(2.8), hx + S(6), hy + S(4.1), S(0.8), '#b83a34'); } // (the web at the hinge, the tongue on the jaw: ahead of it you see out between them)
    B.vol(hx, hy, S(4.3), S(3.6), 0.1, F[1], { lo: -0.45, hi: 0.24 });
    P.p([[hx + S(1.4), hy - S(2.2)], [hx + S(4.4), hy - S(1.2)], [hx + S(8.6), hy - S(0.4 + open * 0.5)], [hx + S(8.6), hy + S(1.2 - open * 0.4)], [hx + S(1.6), hy + S(2)]], F[0]); P.p([[hx + S(1.4), hy - S(2.2)], [hx + S(4.4), hy - S(1.2)], [hx + S(8.4), hy - S(0.4 + open * 0.5)], [hx + S(7.8), hy + S(0.4)], [hx + S(1.8), hy + S(0.8)]], F[1]); P.l(hx + S(3.6), hy - S(1.1), hx + S(7.8), hy - S(0.3 + open * 0.5), S(0.7), F[2]); // muzzle, its bridge lit
    P.e(hx + S(8.3), hy - S(0.1 + open * 0.5), S(0.9), S(0.75), '#080506'); for (let i = 0; i < 4; i++) P.p([[hx + S(3 + i * 1.4), hy + S(1.2)], [hx + S(3.9 + i * 1.4), hy + S(1.2)], [hx + S(3.5 + i * 1.4), hy + S(i % 2 ? 2.4 : 3)]], '#f4ecd0'); if (open) for (let i = 0; i < 3; i++) P.px(hx + S(4 + i * 1.4), hy + S(2.8 + i * 0.86), '#f4ecd0');
    P.l(hx + S(0.4), hy - S(1.9), hx + S(3.8), hy - S(0.9), S(1.1), OUT); // heavy brow
    A.ghost(g, (el) => { g.globalCompositeOperation = 'source-atop'; const e = [hx + S(2.6), hy - S(0.7), S(1.3), S(0.8)], r = 4.2 * S1; // (both eyes, either side of this head's own middle)
      A.part(g, 'eyeF', { pair: zo / r - 0.42, r }); el(e, '#ffb030'); A.part(g, 'eyeN', { pair: zo / r + 0.42, r }); el(e, '#ffd040'); });
    mk('ear', 2 * S1, { t: 0.7 * S1 }); P.p([[hx - S(2.8), hy - S(1.8)], [hx - S(3.6), hy - S(7.8)], [hx + S(0.4), hy - S(3)]], F[1]); P.p([[hx - S(1.8), hy - S(2.8)], [hx - S(2.8), hy - S(6)], [hx - S(0.4), hy - S(3)]], '#5a2024'); // near ear
  }
  function drawHound(P, glows, ox, oy, s, ph, open, tier, hot, opt = {}) {
    const GA = opt.pose && G.Gait && G.Gait.four(opt.pose, { k: P.g.canvas._k || K, A: 6.4 * s, up: 3.4 * s, leg: 12 * s, bob: 1.5 * s, hn: -7.2 * s, hf: -5.6 * s, fn: 9.4 * s, ff: 8 * s, L: 4 * s, fc: 0.8 * s, kind: 'paw' }), Qg = GA || {}; if (GA) { for (const F of GA.feet) F.X += ox; G.Gait.rock(P.g, GA, ox, oy - 11 * s, 0.085); }
    const p = ph * Math.PI / 2, sw = Math.sin(p), F = ['#1a1418', '#3a2e34', '#5e4c54'], X = (x) => ox + x * s, Y = (y) => oy + y * s, S = (v) => v * s;
    const B = A.beastKit(P, P.g), OUT = '#0c080a', atk = open ? 1 : 0, L = B.legs(oy + 0.4 * s, { z: 1.02 * s, claw: '#c8b890' }), by = Y(-11.2 - (GA ? GA.bob / s - 0.4 : Math.abs(Math.cos(p)) * 0.4)), still = { still: atk };
    // a lean, bony tail with a flaming tip
    const g = P.g, kz = g.canvas._k || K; A.glowBase(g, X(0), by); A.part(g, 'tail');
    curve(X(-10.5), Y(-13), X(-17), Y(-13), X(-19), Y(-19 + sw), 8).forEach(([x, y], i) => { P.e(x, y, S(1.7 - i * 0.12), S(1.7 - i * 0.12), F[0]); P.e(x - S(0.3), y - S(0.3), S(1.1 - i * 0.09), S(1.1 - i * 0.09), F[1]); });
    glows.push((Q) => flame(Q, X(-19), Y(-18.5 + sw), S(1.8), ph * 1.9, hot));
    A.part(g, 'legF'); L.hind(X(-7), by, p + Math.PI, F[0], false, { ...still, F: Qg.hf, push: 2 * s }); L.fore(X(7), by + S(0.8), p, F[0], false, { ...still, F: Qg.ff, push: -2.2 * s });
    // starved and muscular: a deep ribbed chest, a waist tucked up hard behind it, a ridge of spine
    A.part(g, 'body', { zs: 1 }); B.er(X(-0.5), by, S(10), S(4), -0.04, F[0]); B.er(X(-1), by - S(1), S(9.4), S(3.2), -0.04, F[1]);
    B.vol(X(5), by + S(0.2), S(6.6), S(6), 0.12, F[1], { lo: -0.45, hi: 0.2 });
    for (let i = 0; i < 4; i++) { B.arc(X(-1.4 + i * 2.1), by + S(0.6), S(1.9), S(4), 0.2, -0.9, 1.1, F[0], S(0.6)); B.arc(X(-1.9 + i * 2.1), by + S(0.5), S(1.9), S(4), 0.2, -0.8, 0.6, F[2], S(0.35)); }
    A.part(g, 'spine'); for (let i = 0; i < 6; i++) P.p([[X(-8.4 + i * 2.6), by - S(3.4 + i * 0.35)], [X(-8.6 + i * 2.6), by - S(5.6 + i * 0.4)], [X(-6.6 + i * 2.6), by - S(3.6 + i * 0.35)]], F[2]); // vertebrae
    A.part(g, 'legN'); L.hind(X(-6), by, p, F[1], true, { ...still, F: Qg.hn, push: -0.6 * s });
    if (tier >= 3) { // iron barding: overlapping back plates, each spiked
      A.part(g, 'body', { zs: 1 }); for (let i = 0; i < 4; i++) { const x = X(-7.6 + i * 4.1), y = by - S(4 + i * 0.4); P.p([[x + S(0.6), y - S(0.6)], [x + S(1.4), y - S(4.4)], [x + S(2.8), y - S(0.8)]], '#9a96a0'); P.e(x + S(1.6), y + S(0.6), S(2.9), S(2.4), '#1c1a20'); P.e(x + S(1.4), y + S(0.2), S(2.4), S(1.8), '#45414b'); P.e(x + S(0.9), y - S(0.5), S(1.4), S(0.7), '#7e7a86'); }
    }
    A.part(g, 'body', { zs: 1 }); if (opt.saddle) { P.l(X(-1), by - S(4), X(0), by + S(5.4), S(1.3), '#24140c'); P.e(X(-1), by - S(4.4), S(5.8), S(2.3), '#2a140c'); P.e(X(-1.2), by - S(5), S(5), S(1.6), '#6a3a22'); P.e(X(-2), by - S(5.6), S(2.8), S(0.7), '#a06a42'); }
    A.part(g, 'body', { zs: 1 }); if (tier === 2) { P.l(X(-3), by - S(3), X(1), by + S(0.6), S(0.6), '#9a7076'); P.l(X(-0.6), by - S(3.4), X(2.4), by - S(0.4), S(0.6), '#9a7076'); } // scars
    // neck, corded, reaching forward to a gaunt head
    const hx = X(14), hy = Y(-15.4);
    A.part(g, 'neck', { zs: 1 }); B.cap([X(7.6), by - S(2.4)], [hx - S(1.4), hy + S(0.6)], S(4.6), S(3), F[0]); B.cap([X(7), by - S(3.2)], [hx - S(2), hy - S(0.2)], S(3.7), S(2.3), F[1]); P.l(X(8), by - S(5.2), hx - S(2.4), hy - S(1.6), S(0.7), F[2]); P.l(X(10), by + S(0.6), hx - S(0.6), hy + S(2.4), S(0.5), F[2]);
    A.part(g, 'legN'); L.fore(X(8), by + S(1), p + Math.PI, F[1], true, { ...still, F: Qg.fn, push: 0.6 * s });
    A.part(g, 'neck', { zs: 1 }); if (tier === 2) { P.l(X(9), Y(-18), X(12.4), Y(-11), S(2.4), '#1c1418'); P.l(X(8.7), Y(-18), X(12), Y(-11.2), S(1.3), '#6a5442'); for (let i = 0; i < 4; i++) { const x = X(9.4 + i * 1), y = Y(-17.2 + i * 1.9); P.p([[x, y - S(0.7)], [x + S(3), y - S(0.9)], [x + S(0.3), y + S(0.8)]], '#c8c8d0'); } } // spiked collar
    dogHead(P, B, hx, hy, S, open, F, OUT, g);
    A.part(g, 'head', { z: 1e-4 }); if (tier >= 3) { P.p([[hx - S(1.8), hy - S(3.4)], [hx + S(3), hy - S(2.4)], [hx + S(6.8), hy - S(1)], [hx + S(3), hy - S(0.4)], [hx - S(0.6), hy - S(1.6)]], '#3c3842'); P.l(hx - S(1.2), hy - S(3), hx + S(6), hy - S(1.1), S(0.6), '#9a96a0'); glows.push((Q) => { for (let i = 0; i < 4; i++) Q.px(X(-6.2 + i * 4.1), by - S(3.4 + i * 0.4), '#ff7a1a'); }); } // chanfron, runes
    // lava cracks, burning eyes and mane (glow layer)
    glows.push((Q) => {
      for (const pts of [[[-10, -13], [-8.4, -11], [-6.4, -11.8], [-5, -9], [-3.4, -9.8]], [[2.4, -8.4], [4.4, -10], [6, -8.6], [7.6, -10.6]], [[-3, -12.6], [-0.6, -13.4], [1.4, -12.4]]]) for (let i = 0; i < pts.length - 1; i++) Q.l(X(pts[i][0]), Y(pts[i][1]), X(pts[i + 1][0]), Y(pts[i + 1][1]), S(0.55), hot ? '#ffd860' : '#ff6a1a');
      Q.px(hx + S(2.2), hy - S(0.7), '#fff060'); Q.px(hx + S(3), hy - S(0.5), '#ff9a1a');
      const n = opt.mane != null ? opt.mane : tier >= 2 ? 6 : 4;
      for (let i = 0; i < n; i++) flame(Q, X(10.4 - i * 3.4), Y(-17.4 + i * 0.75), S(tier >= 2 ? 2.2 : 1.8), ph * 1.6 + i * 1.3, hot);
      if (open) flame(Q, hx + S(6.4), hy + S(4.6), S(1.2), ph * 2, true);
    });
    return { hx, hy, GA };
  }
  function hound(pose, tier) {
    const [c, g, P] = mk(46, 32, 0.82), glows = [];
    const ph = pose.walk || 0, open = pose.atk ? 1 : 0;
    const { hx, hy } = drawHound((P.g = g, P), glows, 21, 28, 1, ph, open, tier, tier >= 3, { pose });
    fin(c, g, 81 + ph + tier * 9);
    glow(c, (Q) => glows.forEach((f) => f(Q)));
    return frame(c, 21, 28, 20, hx, hy, 5);
  }

  // ======================================================================================
  // HELLHOUND RIDER: T1 leather-clad demon with a spear · T2 chainmail, horned helm, glaive, collared mount · T3 molten-rune plate, flaming greatglaive, barded mount
  // ======================================================================================
  // the hellhound rider's body, hips at 0,0: shared by the mounted and the unhorsed one. Returns the head and the blade's root
  function riderBody(P, g, tier, armor, skin, aa, L, sw, seated, mk = () => {}) { // (mk: marks a layer for the turned views, outside the rider's own scale; zp in his units)
    const B = A.beastKit(P, g), dx = Math.cos(aa), dy = Math.sin(aa), OUT = '#0e0a0c', cc = tier >= 3 ? '#6a0c0e' : tier >= 2 ? '#8a1e1e' : '#5a3424', drop = seated ? 1.6 : 3.4;
    // cape: hung from the shoulders in heavy folds, its hem torn
    mk('cape', 0, { zs: 1.3, t: 3.6 }); P.p([[-0.6, -9.2], [-3.4, -8.4], [-6.6 - sw * 0.6, -3.4], [-8.4 - sw, drop - 1], [-6.6 - sw * 0.8, drop - 0.6], [-6 - sw * 0.7, drop + 1], [-4.2 - sw * 0.4, drop - 0.4], [-2.8, drop + 0.6], [-0.6, -1]], SH(cc, -0.4));
    P.p([[-1, -9], [-3.2, -8.2], [-6 - sw * 0.6, -3.2], [-7.4 - sw, drop - 1.4], [-5.4 - sw * 0.6, drop - 1.4], [-3, -4]], cc); P.l(-2.6, -7.6, -5.8 - sw * 0.7, drop - 2, 0.55, SH(cc, 0.3)); P.l(-1.8, -6.4, -3.8 - sw * 0.4, drop - 1, 0.55, SH(cc, -0.55));
    if (seated) mk('legN', 4.2, { mirror: true }); if (seated) { B.seg([-0.4, -0.6], [1.9, 1.8], 1.7, 1.25, armor[1], true); B.seg([1.9, 1.8], [0.4, 5], 1.15, 0.8, armor[1], true); P.p([[-0.6, 4.6], [1.4, 4.6], [2.9, 6], [-0.6, 6]], '#1a1010'); P.l(-0.8, 6.2, 2.8, 6.2, 0.4, '#8a8690'); if (tier >= 2) B.vol(1.9, 1.6, 1.25, 1.15, 0, armor[2]); } // thigh along the saddle, knee, boot in the stirrup
    // torso: a deep chest over a narrow waist, belted
    mk('torso', 0, { zs: 1.2 }); B.er(0, -3.6, 3.2, 4.4, 0, OUT); B.vol(0, -1.6, 2.2, 2.4, 0, armor[1], { lo: -0.4 }); B.vol(0.1, -5, 3, 3, 0, armor[1], { lo: -0.4, hi: 0.24 }); P.l(-2, -0.8, 2.2, -0.8, 0.9, '#2a1a10'); P.px(0.8, -1, '#d0a050');
    if (tier === 1) { P.l(-2.2, -7, 2.2, -2, 0.7, '#2a1a10'); for (let i = 0; i < 3; i++) P.px(-1.4 + i * 1.4, -6 + i * 1.5, '#c8a060'); P.p([[-2.6, -7.4], [0, -8.4], [2.4, -7.2], [1, -6.2], [-1.6, -6]], '#4a3a30'); } // hide jerkin, fur collar
    if (tier === 2) for (let y = -6.6; y < -1.4; y += 1) for (let x = -2; x < 2.6; x += 1.2) P.px(x + (Math.round(y) % 2) * 0.6, y, (x + y) % 2 < 0.8 ? armor[2] : SH(armor[1], -0.35)); // mail
    if (tier >= 3) { P.p([[-2.6, -7], [2.8, -7], [2.2, -3.6], [0.4, -2.4], [-2, -3.6]], armor[0]); P.p([[-2, -6.6], [2.2, -6.6], [1.6, -4.6], [-1.6, -4.6]], armor[2]); P.l(0.4, -6.4, 0.4, -2.8, 0.5, armor[0]); }
    // head
    const hx = 0.8, hy = -10.6;
    // near arm and polearm
    const H2 = aa < -2 ? [-3, -9] : [2 + Math.cos(aa + 1.1) * 3.2, -5.6 + Math.sin(aa + 1.1) * 3.2] /* (raised: behind the head, not across the face) */, G0 = aa < -2 ? L / 2 + 1.8 : 0, at = (d, w) => [H2[0] + dx * (d - G0) - dy * w, H2[1] + dy * (d - G0) + dx * w]; // (raised, it is gripped nearer the middle)
    const T0 = [H2[0] + dx * (L - G0), H2[1] + dy * (L - G0)];
    const headOn = () => {
    mk('neck', 0); B.cap([-0.2, -7.8], [hx - 0.3, hy + 1.4], 1.6, 1.3, SH(skin[0], -0.2));
    if (tier >= 2) { mk('horn', 1.6, { mirror: true }); horn(P, hx + 1, hy - 1.7, 0.5, -1, tier >= 3 ? 5 : 3.8, 0.9, '#c8bca0', '#8a7e5a'); mk('head', 0); P.e(hx, hy, 2.6, 2.8, OUT); B.vol(hx, hy, 2.3, 2.5, 0, armor[1], { lo: -0.4, hi: 0.3 }); P.p([[hx - 0.4, hy - 0.8], [hx + 2.5, hy - 0.8], [hx + 2.4, hy + 0.3], [hx + 0.8, hy + 0.3], [hx + 1.4, hy + 2.2], [hx + 0.4, hy + 2.2]], '#100808'); P.l(hx + 0.2, hy - 2.4, hx + 1.6, hy - 1.2, 0.5, armor[2]); horn(P, hx - 1.3, hy - 1.6, -0.6, -1, tier >= 3 ? 5 : 3.8, 1, '#e8dcc0', '#a89a70'); }
    else { mk('head', 0); P.e(hx, hy, 2.5, 2.7, OUT); B.vol(hx, hy, 2.2, 2.4, 0, skin[1], { lo: -0.35, hi: 0.3 }); P.p([[hx + 1.4, hy - 0.4], [hx + 3.1, hy + 0.5], [hx + 1.6, hy + 0.9]], skin[2]); P.p([[hx - 1.6, hy - 0.4], [hx - 3.6, hy - 1.4], [hx - 1.6, hy + 0.7]], skin[1]); P.l(hx + 0.2, hy - 0.9, hx + 2.2, hy - 0.6, 0.6, skin[0]); P.l(hx + 0.7, hy + 1.4, hx + 2.3, hy + 1.2, 0.6, '#2a0606'); P.px(hx + 1.5, hy + 0.9, '#f0e6d0');
      mk('horn', 1.5, { mirror: true }); P.p([[hx - 1.3, hy - 1.7], [hx - 1.9, hy - 4.4], [hx - 0.2, hy - 2.2]], '#e8dcc0'); P.p([[hx + 0.5, hy - 2.2], [hx + 1.2, hy - 4.6], [hx + 1.6, hy - 1.8]], '#c8bca0'); }
    mk('eyeN', 0, { mirror: true, r: 2.4 }, [hx + 1.6, hy - 0.2, 1.1, 0.6]);
    };
    const armOn = () => {
    mk('weaponN', 3.6, { t: 0.7 }); P.l(...at(-5, 0), ...at(L + 0.4, 0), tier >= 2 ? 1.1 : 0.95, tier >= 3 ? '#16121a' : '#3e2616'); P.l(...at(-4.8, -0.2), ...at(L, -0.2), 0.4, tier >= 3 ? '#5a5262' : '#8a6040');
    if (tier === 1) { P.p([at(L - 0.4, 0.9), at(L + 1, 1.2), at(L + 4, 0), at(L + 1, -1.2), at(L - 0.4, -0.9)], '#8a909a'); P.p([at(L, 0), at(L + 1, -1), at(L + 3.8, 0)], '#e4e8f0'); }
    else { const bw = tier >= 3 ? 2.4 : 1.9, C = tier >= 3 ? ['#1c1822', '#3c3646', '#7a7088'] : ['#6a707a', '#b8bec8', '#f0f4fa']; P.p([at(L - 0.6, -0.7), at(L + 2, -1), at(L + 7.6, -0.2), at(L + 5.4, bw), at(L + 2.6, bw * 1.1), at(L + 0.4, 1.4), at(L - 0.6, 0.7)], C[0]); P.p([at(L, -0.3), at(L + 2.4, -0.5), at(L + 7, 0), at(L + 5, bw * 0.7), at(L + 2.4, bw * 0.6)], C[1]); P.l(...at(L + 1, bw * 0.95), ...at(L + 5.4, bw * 0.85), 0.5, C[2]); P.l(...at(L - 0.4, -1.5), ...at(L - 0.4, 1.5), 0.9, '#a8925a'); } // a glaive with a socket guard
    mk('armN', 3.3, { mirror: true }); const sh0 = [-0.4, -6.1], el = aa < -2 ? [-3.8, -5.6] : [(sh0[0] + H2[0]) / 2 - 0.2, (sh0[1] + H2[1]) / 2 + 1]; B.cap(sh0, el, 1.75, 1.5, OUT); B.cap(el, H2, 1.5, 1.2, OUT); B.seg(sh0, el, 1.35, 1.1, tier >= 2 ? armor[1] : skin[1], true); B.seg(el, H2, 1.1, 0.85, armor[1], true); P.e(H2[0], H2[1], 1.05, 1, tier >= 2 ? armor[0] : skin[0]); P.e(H2[0] - 0.2, H2[1] - 0.2, 0.7, 0.65, tier >= 2 ? armor[2] : skin[2]);
    B.vol(-0.7, -6.4, 1.9, 1.6, 0, tier >= 2 ? armor[1] : '#5a4a3e', { lo: -0.45, hi: 0.3 }); if (tier >= 2) for (const q of [-2.8, -1.7]) P.p([[q - 0.4, -6.8], [q - 0.8, -8.9 - (tier >= 3 ? 0.6 : 0)], [q + 0.8, -7.4]], tier >= 3 ? '#9a96a0' : '#8a8a96'); // spiked pauldron
    };
    headOn(); armOn(); // (the arm toward you goes over everything; the far one, drawn first, stays behind body and face)
    return [[hx, hy], T0];
  }
  function rider(pose, tier) {
    const [c, g, P] = mk(60, 56, 0.8), glows = [];
    const ph = pose.walk || 0, atk = pose.atk || 0, open = atk ? 1 : 0, sw = Math.sin(ph * Math.PI / 2);
    const ox = 26, oy = 52;
    const HH = drawHound((P.g = g, P), glows, ox, oy, 1.32, ph, open, tier, tier >= 3, { mane: 2, saddle: true, pose }); // (HH: the hound's head, for the ragdoll: frame.mount)
    // rider, drawn in its own local space (seat = 0,0) and scaled up so it reads on the mount
    const RS = 1.45, rx = ox - 1, ry = oy - 21 - (HH.GA ? HH.GA.bob - 0.6 : Math.abs(sw) * 0.6);
    const armor = tier >= 3 ? ['#1a1620', '#3a3440', '#6e6878'] : tier >= 2 ? ['#34343e', '#666672', '#a8a8b6'] : ['#3a2418', '#6a4a2e', '#9a7448'];
    const skin = ['#5a1210', '#9a2a20', '#d0503c'];
    const aa = atk === 1 ? -2.4 : atk === 2 ? 0.05 : -0.35 + sw * 0.05;
    const L = tier >= 3 ? 18 : tier >= 2 ? 16 : 14, dx = Math.cos(aa), dy = Math.sin(aa);
    let H = null, tip = null;
    const into = () => { g.save(); g.translate(rx, ry); g.scale(RS, RS); }, mark = (name, z, o, dab) => { if (dab) { A.ghost(g, (el) => { A.part(g, name, Object.assign({}, o, { r: o.r * RS * c._k })); el(dab, '#ff8a2a'); }); return; } g.restore(); A.part(g, name, Object.assign({ z: 1e-4, zp: z * RS * c._k }, o, o && o.t ? { t: o.t * RS * c._k } : null)); into(); };
    into();
    [H, tip] = riderBody(P, g, tier, armor, skin, aa, L, sw, true, mark);
    g.restore();
    const toW = ([x, y]) => [rx + x * RS, ry + y * RS];
    const [fhx, fhy] = toW(H), [ftx, fty] = toW(tip);
    fin(c, g, 97 + ph + tier * 11);
    glow(c, (Q) => {
      glows.forEach((f) => f(Q));
      Q.px(fhx + 1.6, fhy - 0.4, tier >= 2 ? '#ff4a1a' : '#ffe040'); Q.px(fhx + 3, fhy - 0.4, tier >= 2 ? '#ff4a1a' : '#ffe040');
      if (tier >= 3) { for (const [x, y] of [[-1, -5], [1, -3], [-1.6, -2]]) { const [wx, wy] = toW([x, y]); Q.px(wx, wy, '#ff7a1a'); } for (let i = 0; i < 4; i++) flame(Q, ftx + dx * (2 + i * 2.6) * RS, fty + dy * (2 + i * 2.6) * RS, 1.7, ph * 2 + i, true); }
    });
    const fr0 = frame(c, ox, oy, 44, fhx, fhy, 5.5), km = c._k || K; fr0.mount = { x: HH.hx * km, y: HH.hy * km, r: 5 * 1.32 * km }; fr0.ragNeck = (HH.hx - 6.4) * km; // (the mount's own head, and the neck cut just behind it: the rider's long polearm would otherwise pass for the neck)
    return fr0;
  }
  // the hellhound alone, saddled (it crashes down when its rider is thrown)
  function riderMount(pose, tier) {
    const [c, g, P] = mk(60, 56, 0.8), glows = [];
    const ph = pose.walk || 0, atk = pose.atk || 0, ox = 26, oy = 52;
    drawHound((P.g = g, P), glows, ox, oy, 1.32, ph, atk ? 1 : 0, tier, tier >= 3, { mane: 2, saddle: true, pose });
    fin(c, g, 91 + ph + tier * 11);
    glow(c, (Q) => glows.forEach((f) => f(Q)));
    return frame(c, ox, oy, 30, ox + 14, oy - 18, 5.5);
  }
  // the hellhound rider on foot (hidden): the same armoured, horned demon with his polearm, striding, once his hound is dead
  function riderFoot(pose, tier) {
    const [c, g, P] = mk(40, 50, 0.8), glows = [];
    const ph = pose.walk || 0, atk = pose.atk || 0, sw = Math.sin(ph * Math.PI / 2);
    const RS = 1.45, ox = 16, oy = 48, rx = ox, GA = G.Gait && G.Gait.two(pose, { k: c._k * RS, A: 5.4, up: 2.6, leg: 8, bob: 1, n: -0.2, f: 0.4, L: 3.5, fc: 0.6, kind: 'boot' }), ry = oy - 13.4 - (GA ? (GA.bob - 0.5) * RS : Math.abs(Math.cos(ph * Math.PI / 2)) * 0.5); // the hips; legs below, the rider's body above
    const armor = tier >= 3 ? ['#1a1620', '#3a3440', '#6e6878'] : tier >= 2 ? ['#34343e', '#666672', '#a8a8b6'] : ['#3a2418', '#6a4a2e', '#9a7448'];
    const skin = ['#5a1210', '#9a2a20', '#d0503c'];
    const aa = atk === 1 ? -2.4 : atk === 2 ? 0.05 : -0.35 + sw * 0.05;
    const L = tier >= 3 ? 18 : tier >= 2 ? 16 : 14, dx = Math.cos(aa), dy = Math.sin(aa);
    const into = () => { g.save(); g.translate(rx, ry); g.scale(RS, RS); }, mark = (name, z, o, dab) => { if (dab) { A.ghost(g, (el) => { A.part(g, name, Object.assign({}, o, { r: o.r * RS * c._k })); el(dab, '#ff8a2a'); }); return; } g.restore(); A.part(g, name, Object.assign({ z: 1e-4, zp: z * RS * c._k }, o, o && o.t ? { t: o.t * RS * c._k } : null)); into(); };
    into();
    const st = atk === 2 ? 1.6 : atk === 1 ? -0.6 : sw * 1.7; // stride
    const B = A.beastKit(P, g); for (const [x, q, cl, nr] of [[-0.7, -st, SH(armor[1], -0.35), false], [0.6, st, armor[1], true]]) { if (nr) mark('legN', 1.6); else { g.restore(); A.part(g, 'legF', { z: -1e-4, zp: 1.6 * RS * c._k }); into(); } const Fg = GA && (nr ? GA.n : GA.f), gy1 = (oy - ry) / RS, fx1 = Fg && Fg.X, an = Fg ? G.Gait.ankle(Fg, fx1, gy1 + Fg.y - 1.5, fx1 + 2.2, fx1 - 1, gy1 + Fg.y) : [x + q, 7.8], kn = Fg ? G.Gait.knee(x, -0.6, an[0], an[1], 4.5, 4.2, 1) : [x + q * 0.6 + 0.9, 4]; B.seg([x, -0.6], kn, 1.7, 1.2, cl, nr); B.seg(kn, an, 1.15, 0.8, cl, nr); if (Fg) G.Gait.put(g, Fg, fx1 + 2.2, fx1 - 1, gy1, () => P.p([[fx1 - 1, gy1 - 2.2], [fx1 + 1, gy1 - 2.2], [fx1 + 2.4, gy1], [fx1 - 1.1, gy1]], '#1a1010')); else P.p([[an[0] - 1, 7.2], [an[0] + 1, 7.2], [an[0] + 2.4, 9.4], [an[0] - 1.1, 9.4]], '#1a1010'); if (tier >= 2 && nr) B.vol(kn[0], kn[1], 1.3, 1.2, 0, armor[2]); } // jointed legs, boots
    const [[hx, hy], [tx, ty]] = riderBody(P, g, tier, armor, skin, aa, L, sw, false, mark);
    g.restore();
    const toW = ([x, y]) => [rx + x * RS, ry + y * RS], [fhx, fhy] = toW([hx, hy]), [ftx, fty] = toW([tx, ty]);
    fin(c, g, 103 + ph + tier * 11);
    glow(c, (Q) => {
      Q.px(fhx + 1.6, fhy - 0.4, tier >= 2 ? '#ff4a1a' : '#ffe040'); Q.px(fhx + 3, fhy - 0.4, tier >= 2 ? '#ff4a1a' : '#ffe040');
      if (tier >= 3) { for (const [x, y] of [[-1, -5], [1, -3], [-1.6, -2]]) { const [wx, wy] = toW([x, y]); Q.px(wx, wy, '#ff7a1a'); } for (let i = 0; i < 4; i++) flame(Q, ftx + dx * (2 + i * 2.6) * RS, fty + dy * (2 + i * 2.6) * RS, 1.7, ph * 2 + i, true); }
    });
    return frame(c, ox, oy, oy - (ry + (hy - 4) * RS), fhx, fhy, 5);
  }

  const CERB_CHAIN = { kind: 'chain', len: 11, segs: 4, width: 2, colors: { out: '#18161c', a: '#9a9aa6', b: '#4a4a54' }, damp: 0.975 };
  // the chain devil's chains (physics ropes): a swung hook-chain in the near hand, a shorter one dangling from the far hand
  const CD_CHAIN = { 1: { kind: 'chain', len: 30, segs: 10, tip: 'hook', width: 2, lash: true }, 2: { kind: 'chain', len: 32, segs: 10, tip: 'hook', width: 2, tipScale: 1.15, lash: true },
    3: { kind: 'chain', len: 34, segs: 11, tip: 'hook', width: 2, tipScale: 1.4, colors: { out: '#18161c', a: '#d0d4de', b: '#6a4844' }, hookC: '#f0f2f6', lash: true } };
  const CD_CHAIN_BACK = { kind: 'chain', len: 15, segs: 6, tip: 'hook', width: 1, back: true, falls: 1 }; for (const t in CD_CHAIN) CD_CHAIN[t].falls = 1;
  // ======================================================================================
  // CHAIN DEVIL (kyton): T1 two hooked arm chains · T2 chains bound round the body, extra hooks, spiked pauldron · T3 a cloak of chains, bladed hooks, iron mask, molten runes
  // ======================================================================================
  function chainDevil(pose, tier) {
    const [c, g, P] = mk(70, 54, 0.82);
    const ph = pose.walk || 0, atk = pose.atk || 0, sw = Math.sin(ph * Math.PI / 2);
    const S = ['#4a2e32', '#8e6462', '#c89a8e'], LE = ['#16100e', '#34241e'], ST = '#c4c8d4', SD = '#3e4048';
    const cx = 26, by = 50, GA = G.Gait && G.Gait.two(pose, { k: c._k, A: 9.6, up: 4.4, leg: 16, bob: 1.8, n: 0.6, f: 0, L: 6, fc: 1, kind: 'boot' }), bob = GA ? GA.bob - 0.8 : Math.abs(Math.cos(ph * Math.PI / 2)) * 0.8;
    const B = A.beastKit(P, g);
    const thick = (pts) => chain(P, pts, ST, SD);
    // chain wrapped round a limb from A to B (width w): slanted turns of links across its front, a dark gap where it goes behind
    const wrap = (ax, ay, bx, by2, w, ts) => { const dx = bx - ax, dy = by2 - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      for (const t of ts) { const mx = ax + dx * t, my = ay + dy * t, sx2 = dx / L * 1.4, sy2 = dy / L * 1.4;
        P.e(mx - nx * w * 0.55 - sx2, my - ny * w * 0.55 - sy2, 0.7, 0.7, '#1e1c22'); // where the turn disappears behind the limb
        chain(P, [[mx - nx * w * 0.5 - sx2, my - ny * w * 0.5 - sy2], [mx + nx * w * 0.5 + sx2, my + ny * w * 0.5 + sy2]], ST, SD); } };
    const hook = (x, y, a, big, col) => { curve(x, y, x + Math.cos(a) * 3 * big - Math.sin(a) * 2 * big, y + Math.sin(a) * 3 * big + Math.cos(a) * 2 * big, x + Math.cos(a + 2.4) * 2.6 * big, y + Math.sin(a + 2.4) * 2.6 * big, 5).forEach(([hx3, hy3], i) => P.e(hx3, hy3, 0.95 * big - i * 0.1, 0.95 * big - i * 0.1, col)); };
    A.part(g, 'cape', { zs: 9, t: 5 * c._k }); if (tier >= 3) for (let i = 0; i < 7; i++) thick([[cx - 7 + i * 2.2, by - 33 - bob], [cx - 10 + i * 2 - sw, by - 18], [cx - 11 + i * 2 - sw * 1.6, by - 5]]); // cloak of chains
    // legs: wrapped in black leather straps
    for (const [o, col, s2] of [[-2.6, S[0], -sw], [2.6, S[1], sw]]) {
      A.part(g, o > 0 ? 'legN' : 'legF', { z: o > 0 ? 0.5 : -0.5 }); const nr = o > 0, F = GA && (nr ? GA.n : GA.f), fX = F && cx + F.X, hp = [cx + o * (F ? 0.45 : 0.8), by - 18 - bob], an = F ? G.Gait.ankle(F, fX, by - 2 + F.y, fX + 3.4, fX - 1.8, by + F.y) : [cx + o * 1.1 + s2 * 3.6, by - 2], kn = F ? G.Gait.knee(hp[0], hp[1], an[0], an[1], 9, 8.4, 1) : [cx + o * 1.2 + s2 * 3 + 0.8, by - 9.4]; if (nr) { B.cap(hp, kn, 3.4, 2.5, '#1a0e10'); B.cap(kn, an, 2.5, 1.9, '#1a0e10'); }
      B.seg(hp, kn, 2.8, 1.9, nr ? S[1] : SH(S[1], -0.35), nr); B.seg(kn, an, 1.8, 1.3, nr ? S[1] : SH(S[1], -0.35), nr); B.vol(kn[0] - 0.7, kn[1] + 2.6, 1.7, 2.4, 0, nr ? S[1] : SH(S[1], -0.35), { lo: -0.25, hi: nr ? 0.2 : 0 }); P.e(kn[0] + 0.3, kn[1], 1.3, 1.1, nr ? S[2] : S[0]);
      if (F) for (let k = 0; k < 3; k++) { const t = 0.42 + k * 0.42, q = t < 1 ? [hp[0] + (kn[0] - hp[0]) * t, hp[1] + (kn[1] - hp[1]) * t] : [kn[0] + (an[0] - kn[0]) * (t - 1), kn[1] + (an[1] - kn[1]) * (t - 1)]; P.l(q[0] - 2, q[1] - 0.5, q[0] + 2, q[1] + 0.5, 0.9, LE[1]); } else for (let k = 0; k < 3; k++) P.l(cx + o * 1.2 + s2 * 3 - 2, by - 14 + k * 4, cx + o * 1.2 + s2 * 3 + 2, by - 13 + k * 4, 0.9, LE[1]);
      wrap(F ? hp[0] : cx + o, by - 18 - bob, F ? kn[0] : cx + o * 1.2 + s2 * 3, F ? kn[1] : by - 9, 4, tier >= 2 ? [0.25, 0.6] : [0.45]); // chain wound round the thigh
      if (tier >= 2) { if (F) wrap(kn[0], kn[1], an[0], an[1], 3.4, [0.45]); else wrap(cx + o * 1.2 + s2 * 3, by - 9, cx + o * 1.1 + s2 * 3.6, by - 1.6, 3.4, [0.45]); } // and the shin
      G.Gait.put(g, F, fX + 3.4, fX - 1.8, by, () => { const x = F ? fX : an[0]; P.p([[x - 2, by - 3.4], [x + 1.6, by - 3.4], [x + 4, by - 0.6], [x + 4, by], [x - 2, by]], LE[0]); P.l(x - 1.6, by - 2.6, x + 1.6, by - 2.6, 0.6, '#5a4236'); P.px(x + 0.4, by - 1.6, ST); });
    }
    A.part(g, 'robe', { zs: 1.7 }); P.p([[cx - 6, by - 20 - bob], [cx + 6, by - 20 - bob], [cx + 7, by - 15], [cx - 7, by - 15]], LE[0]); // leather kilt
    for (let i = 0; i < 4; i++) P.l(cx - 5 + i * 3.4, by - 19 - bob, cx - 5.4 + i * 3.4, by - 15, 0.6, LE[1]);
    // back arm (holds the second chain)
    const fh = [cx + 11, by - 24.6]; A.part(g, 'armF'); B.seg([cx + 6, by - 33 - bob], [cx + 8.6, by - 28.4], 2.2, 1.7, SH(S[1], -0.35), false); B.seg([cx + 8.6, by - 28.4], fh, 1.6, 1.2, SH(S[1], -0.35), false); P.e(fh[0], fh[1] + 0.4, 1.8, 1.8, S[0]); wrap(cx + 6, by - 33 - bob, fh[0], fh[1], 3.2, [0.45, 0.8]); // its chain coils down the arm into the fist
    // broad, gaunt torso
    const ty0 = by - 30 - bob;
    A.part(g, 'torso', { zs: 0.95 }); P.p([[cx - 7.6, by - 35 - bob], [cx + 7.4, by - 35 - bob], [cx + 5, by - 19.6 - bob], [cx - 5, by - 19.6 - bob]], S[0]); B.vol(cx - 0.4, by - 23 - bob, 5, 4.8, 0, S[1], { lo: -0.4, hi: 0.06 }); B.vol(cx, ty0 - 1.4, 7.9, 5.6, 0, S[1], { lo: -0.4, hi: 0.12 });
    B.er(cx, by - 35.4 - bob, 6.4, 1.7, 0, S[1]); B.er(cx - 1, by - 36 - bob, 4.6, 0.8, 0, S[2]); // traps
    B.vol(cx - 3.4, by - 32 - bob, 3.6, 2.7, 0.1, S[1], { lo: -0.34, hi: 0.3 }); B.vol(cx + 3.4, by - 32 - bob, 3.4, 2.6, -0.1, S[1], { lo: -0.34, hi: 0.26 }); P.l(cx + 0.1, by - 33.6 - bob, cx + 0.1, by - 21 - bob, 0.6, S[0]); // slabs of chest, the seam between
    for (let i = 0; i < 3; i++) { P.l(cx - 3.2, by - 27.4 + i * 2.4 - bob, cx + 3.2, by - 27.4 + i * 2.4 - bob, 0.6, S[0]); P.e(cx - 1.6, by - 28.4 + i * 2.4 - bob, 1.1, 0.6, S[2]); P.e(cx + 1.8, by - 28.4 + i * 2.4 - bob, 1, 0.55, SH(S[1], 0.18)); } for (const q of [-1, 1]) for (let i = 0; i < 3; i++) P.l(cx + q * 4, by - 28.4 + i * 1.6 - bob, cx + q * 5.4, by - 27.4 + i * 1.6 - bob, 0.5, S[0]); // stomach, ribs
    thick([[cx - 7, by - 35 - bob], [cx + 6, by - 22 - bob]]); // the binding chain, hooked into flesh
    if (tier === 1) { P.e(cx - 6.6, by - 26.4 - bob, 0.7, 0.7, '#1e1c22'); thick([[cx - 6.4, by - 26 - bob], [cx + 5.6, by - 28.6 - bob]]); } // a turn of chain round the chest
    P.px(cx - 1, by - 29 - bob, '#8a1a1a'); P.px(cx + 3, by - 25 - bob, '#8a1a1a');
    if (tier >= 2) {
      thick([[cx + 7, by - 35 - bob], [cx - 6, by - 22 - bob]]); thick([[cx - 6, by - 21 - bob], [cx + 6, by - 21 - bob]]);
    }
    // head: bald, scowling, stitched mouth (or an iron mask at T3)
    const hx = cx + 1.6, hy = by - 41 - bob;
    // weapon arm swinging the hooked chain
    const sx = cx - 1.6, sy = by - 32 - bob; // (its shoulder: on the middle of the chest, below the chin)
    let hand, path;
    // the swung hook-chain and the far hand's chain are physics ropes (CD_CHAIN below), anchored to the hands
    if (atk === 1) hand = [sx - 5, sy - 12.4]; else if (atk === 2) hand = [sx + 13, sy + 0.8]; else hand = [sx + 6, sy + 8.4];
    const elb = atk === 1 ? [sx - 6.6, sy - 4.4] : [(sx + hand[0]) / 2 + (atk ? 0 : -1.4), (sy + hand[1]) / 2 + (atk ? 1.6 : 1)]; // (raised, the elbow goes out behind the shoulder)
    const headOn = () => {
    A.part(g, 'neck', { zs: 1.3 }); P.e(hx, hy + 3.4, 2.4, 1.6, S[0]); // neck
    A.part(g, 'head'); blob(P, hx, hy, 4.2, 4.6, S);
    P.l(hx - 0.8, hy - 1.5, hx + 3.8, hy - 1.1, 1.1, S[0]); P.e(hx + 0.6, hy - 0.4, 0.9, 0.7, '#2a1214'); P.e(hx + 2.7, hy - 0.4, 0.9, 0.7, '#2a1214'); P.l(hx + 2, hy - 0.2, hx + 2.4, hy + 1, 0.8, S[2]); P.e(hx - 2.8, hy + 0.4, 0.9, 1.3, S[0]); P.l(hx - 0.8, hy + 1, hx + 0.4, hy + 2.4, 0.5, S[0]); // brow, sunken sockets, nose, ear, hollow cheek
    if (tier >= 3) { P.e(hx + 0.8, hy + 0.6, 4.2, 3.6, '#24202a'); P.e(hx + 0.2, hy - 0.2, 2.8, 2.1, '#4e4a58'); for (let i = 0; i < 4; i++) P.px(hx - 1 + i * 1.4, hy + 2.6, '#8a8690'); thick([[hx - 4.4, hy - 2], [hx + 4.4, hy - 2.6]]); }
    else { for (let i = 0; i < 4; i++) P.l(hx + i * 1.1, hy + 1.8, hx + i * 1.1, hy + 3.2, 0.55, '#1e1828'); P.l(hx - 0.4, hy + 2.5, hx + 3.8, hy + 2.5, 0.55, '#1e1828'); }
    A.faceMarks(g, { r: 4.4, eyes: [[hx + 0.7, hy - 0.4, 1.30, 1.20, 0, '#f4f4ff', 'N'], [hx + 2.8, hy - 0.3, 1.30, 1.20, 0, '#f0f4ff', 'F']] });
    };
    const armOn = () => {
    A.part(g, 'armN'); { const e1 = elb; B.cap([sx, sy], e1, 2.7, 2.3, '#1a0e10'); B.cap(e1, hand, 2.3, 1.9, '#1a0e10'); B.seg([sx, sy], e1, 2.2, 1.7, S[1], true); B.seg(e1, hand, 1.8, 1.3, S[1], true); P.e(hand[0], hand[1], 2, 1.9, S[0]); P.e(hand[0] - 0.3, hand[1] - 0.3, 1.5, 1.4, S[1]); if (tier < 2) B.vol(sx, sy - 0.6, 2.7, 2.5, 0, S[1], { lo: -0.4, hi: 0.3 }); }
    if (atk === 1) wrap(elb[0], elb[1], hand[0], hand[1], 3, tier >= 2 ? [0.15, 0.45, 0.75] : [0.3, 0.65]); else wrap(sx, sy, hand[0], hand[1], 3.2, tier >= 2 ? [0.3, 0.55, 0.8] : [0.45, 0.75]); // the swung chain is wound round the forearm and runs out of the fist
    P.e(hand[0] + (hand[0] - sx) * 0.08, hand[1] + (hand[1] - sy) * 0.08, 1.2, 1.2, ST); P.px(hand[0], hand[1], SD);
    if (atk !== 1) for (let k = 0; k < 2; k++) P.l(sx + (hand[0] - sx) * (0.3 + k * 0.3) - 1.4, sy + (hand[1] - sy) * (0.3 + k * 0.3), sx + (hand[0] - sx) * (0.3 + k * 0.3) + 1.4, sy + (hand[1] - sy) * (0.3 + k * 0.3) + 0.6, 0.8, LE[1]);
    };
    headOn(); armOn(); // (the arm toward you goes over everything; the far one, drawn first, stays behind body and face)
    if (tier >= 2) { A.part(g, 'armN'); P.e(sx + 0.6, sy - 0.6, 4, 2.7, '#2e2834'); P.e(sx, sy - 2, 2.4, 1.3, '#5a5462'); for (let i = 0; i < 3; i++) P.p([[sx - 3.4 + i * 2.4, sy - 2], [sx - 4.4 + i * 2.6, sy - 5 + i * 0.4], [sx - 1.6 + i * 2.4, sy - 2.4]], '#9a96a4'); } // the spiked pauldron over it
    path = [hand, hand];
    A.part(g, 'robe', { zs: 1.7 }); if (tier >= 2) for (const [x, y] of [[cx - 5, by - 22], [cx + 5, by - 21]]) { thick([[x, y - bob], [x + sw, y + 4]]); hook(x + sw, y + 4, 1.6, 1, '#c8ccd4'); }
    fin(c, g, 111 + ph + tier * 13);
    glow(c, (Q) => {
      Q.px(hx + 0.6, hy - 0.6, tier >= 3 ? '#ff3a2a' : '#f4f4ff'); Q.px(hx + 2.6, hy - 0.4, tier >= 3 ? '#ff3a2a' : '#f4f4ff');
      if (tier >= 3) { for (const [x, y] of [[cx - 3, by - 31], [cx + 2, by - 27], [cx, by - 24], [cx - 4, by - 26]]) Q.px(x, y - bob, '#ff4a2a'); }
    });
    const fr = frame(c, cx, by, 44, hx, hy, 5), kk = c._k || K, sp = CD_CHAIN[tier] || CD_CHAIN[1];
    fr.ropes = [{ x: hand[0] * kk, y: hand[1] * kk, a: Math.atan2(hand[1] - sy, hand[0] - sx), s: sp }, { x: fh[0] * kk, y: (fh[1] + 0.4) * kk, a: 1.3, s: CD_CHAIN_BACK }];
    return fr;
  }

  // ======================================================================================
  // CERBERUS: T1 one head aflame · T2 two heads aflame, spiked collars · T3 all three aflame, horns, broken chains, white-hot veins
  // ======================================================================================
  function cerberus(pose, tier) {
    const [c, g, P] = mk(96, 70, 0.9 * G.artScale('dm_cerberus', tier)), glows = [];
    const ph = pose.walk || 0, open = pose.atk ? 1 : 0, sw = Math.sin(ph * Math.PI / 2);
    const F = ['#140e0c', '#392c26', '#604d43'], hot = tier >= 3, OUT = '#060404';
    const ox = 38, oy = 66, GA = G.Gait && G.Gait.four(pose, { k: c._k, A: 13, up: 6.4, leg: 25, bob: 2.6, cad: 0.95, hn: -14.4, hf: -12, fn: 17, ff: 14.4, L: 8.2, fc: 1.8, z: 4, kind: 'paw' }), Qg = GA || {}; if (GA) { for (const F of GA.feet) F.X += ox; G.Gait.rock(g, GA, ox, oy - 24, 0.06); }
    // tail
    const kz = c._k; A.glowBase(g, ox, oy - 25); A.part(g, 'tail');
    curve(ox - 22, oy - 22, ox - 32, oy - 26, ox - 34, oy - 37 + sw * 2, 6).forEach(([x, y], i) => P.e(x, y, 2.3 - i * 0.2, 2.3 - i * 0.2, F[1]));
    glows.push((Q) => flame(Q, ox - 34, oy - 36 + sw * 2, 3, ph * 1.7, hot));
    const B = A.beastKit(P, g), p = ph * Math.PI / 2, L = B.legs(oy, { z: 1.95, claw: '#d8c8a0' }), st = { still: open }, by = oy - 25 - (GA ? GA.bob - 1 : Math.abs(Math.cos(p)) * 0.6);
    A.part(g, 'legF'); L.hind(ox - 13, by, p + Math.PI, F[0], false, { ...st, F: Qg.hf, push: 4 }); L.fore(ox + 12, by + 2, p, F[0], false, { ...st, F: Qg.ff, push: -4 });
    // body: a tucked flank slung between massive haunches and a deep, ribbed chest
    A.part(g, 'body', { zs: 1 }); B.er(ox - 2, by + 1, 20, 9, -0.05, F[0]); B.er(ox - 3, by - 1.4, 19, 7.4, -0.05, F[1]); B.vol(ox + 9, by + 0.4, 13.6, 12.4, 0.1, F[1], { lo: -0.42, hi: 0.2 });
    for (let i = 0; i < 4; i++) { B.arc(ox - 5 + i * 4.2, by + 2, 3.6, 8, 0.2, -0.9, 1.1, F[0], 1.1); B.arc(ox - 6 + i * 4.2, by + 1.8, 3.6, 8, 0.2, -0.8, 0.5, F[2], 0.6); }
    A.part(g, 'spine'); for (let i = 0; i < 7; i++) P.p([[ox - 17 + i * 3.8, by - 6.4 - i * 0.7], [ox - 17.6 + i * 3.8, by - 10.4 - i * 0.8], [ox - 13.6 + i * 3.8, by - 6.8 - i * 0.7]], i % 2 ? F[2] : '#3e322c'); // the ridge of the spine
    A.part(g, 'body', { zs: 1 }); { const R = A.rng(131); for (let i = 0; i < 26; i++) { const x = ox - 18 + R() * 34, y = by - 6 + R() * 11; P.l(x, y, x - 2.6, y + 1.2, 0.8, i % 3 ? F[0] : F[2]); } } // short rough coat
    A.part(g, 'legN'); L.hind(ox - 11, by + 0.4, p, F[1], true, { ...st, F: Qg.hn, push: -1 });
    // three heads, staggered back→front so each reads on its own
    // (the rear head rides an arched neck that rises from the back of the shoulders and leans forward, not a straight column)
    const heads = [[ox + 22, oy - 46, 1.05, -0.35], [ox + 30, oy - 36, 1.1, 0], [ox + 25, oy - 23, 1.12, 0.25]];
    const flaming = tier >= 3 ? [0, 1, 2] : tier >= 2 ? [0, 1] : [1];
    const hp = [];
    heads.forEach(([X, Y0, s, tilt], k) => {
      const Y = Y0 + (open ? (k - 1) * 1.4 : sw * 0.7 * (k - 1));
      const nx = k === 0 ? ox + 5 : ox + 11, ny = k === 0 ? oy - 28 : oy - 27;
      const neck = k === 0 ? curve(nx, ny, ox + 9 + sw * 0.6, Y + 5, X - 5 * s, Y + 1.5 * s, 7) : Array.from({ length: 6 }, (_, i) => [nx + (X - 6 * s - nx) * i / 5, ny + (Y - ny) * i / 5]);
      const zo = (k - 1) * 12 * kz, side = zo < 0 ? -1e-4 : 1e-4, zp = Math.abs(zo); // side by side, seen from the front: the high head on the far side, the low one on the near
      A.part(g, null); neck.forEach(([x, y]) => P.e(x, y, 5.4 * s + 0.8, 5.4 * s + 0.8, OUT));
      A.part(g, 'neck', { zs: 0.9, z: side, out: k === 1 ? 0 : 0.6, root: [nx, ny] });
      neck.forEach(([x, y], i) => P.e(x, y, 5.2 * s, 5.2 * s, k === 0 ? F[0] : F[1]));
      if (k === 0) neck.slice(1, -1).forEach(([x, y]) => P.l(x - 1.6 * s, y - 3.6 * s, x + 0.6 * s, y - 4.4 * s, 0.7, F[2])); // the lit crest of the arched neck
      neck.forEach(([x, y]) => P.e(x - 1.2 * s, y - 1.4 * s, 3.4 * s, 3.2 * s, k === 0 ? F[1] : '#3a2e28')); neck.slice(0, -1).forEach(([x, y], q) => P.l(x - 2.4 * s, y - 3.4 * s, x + 0.4 * s, y - 4.2 * s, 0.9, F[2])); // the lit crest, corded muscle
      { const [nx2, ny2] = neck[neck.length - 2]; P.l(nx, ny + 3 * s, nx2 + 2 * s, ny2 + 3 * s, 0.9, F[0]); }
      // outline pass so overlapping heads separate, then the head itself (the hellhound's, larger)
      A.part(g, null); P.e(X, Y, 6.2 * s, 5.4 * s, OUT); P.p([[X + 2 * s, Y - 4 * s], [X + 12.6 * s, Y - 1.4 * s], [X + 12.4 * s, Y + (2.6 - (open ? 0.6 : 0)) * s], ...(open ? [[X + 6.8 * s, Y + 2.4 * s], [X + 10.6 * s, Y + (2.6 + open * 3.8) * s]] : []), [X + 10.4 * s, Y + (5.2 + open * 4.4) * s], [X + 1 * s, Y + 5.8 * s]], OUT);
      dogHead(P, B, X, Y, (v) => v * 1.32 * s, open, F, OUT, g, zo);
      A.part(g, 'neck', { zs: 1.7, z: side * 2, zp }); if (tier >= 2) { P.e(X - 4 * s, Y + 1 * s, 2.8 * s, 4.8 * s, '#241e22'); for (let i = 0; i < 4; i++) P.p([[X - 3.4 * s, Y + (-2.6 + i * 2.2) * s], [X - 0.2 * s, Y + (-2 + i * 2.2) * s], [X - 3.4 * s, Y + (-1.4 + i * 2.2) * s]], '#c8c8d0'); }
      if (tier >= 3) { const crown = (v, name) => { A.part(g, 'horn', { z: zo + v < 0 ? -1e-4 : 1e-4, zp: Math.abs(zo + v), mirror: false }); horn(P, X - 1 * s, Y - 4 * s, 0.6, -1, 6.4 * s, 1.5 * s, '#e8dcc0', '#9a8a60'); }; A.ghost(g, () => crown(-3.4 * s * kz)); crown(3.4 * s * kz); }
      hp.push([X, Y, s]);
    });
    // T3: broken chains hanging from the collars are physics ropes (CERB_CHAIN), anchored below
    A.part(g, 'legN'); L.fore(ox + 14, by + 2.4, p + Math.PI, F[1], true, { ...st, F: Qg.fn, push: 1 }); // the near foreleg, its shoulder over the necks' roots
    fin(c, g, 131 + ph + tier * 17, { noise: 0.14 });
    glow(c, (Q) => {
      glows.forEach((f) => f(Q));
      for (const [x1, y1, x2, y2] of [[-19, -29, -15, -25], [-15, -25, -12, -27], [-12, -27, -9, -21], [-3, -19, 1, -23], [1, -23, 4, -20], [4, -20, 7, -22], [-8, -31, -3, -32], [12, -28, 16, -24], [16, -24, 15, -20]]) Q.l(ox + x1, oy + y1, ox + x2, oy + y2, 0.8, hot ? '#ffe070' : '#ff6a1a');
      hp.forEach(([X, Y, s], k) => {
        Q.r(X + 2.6 * s, Y - 1.2 * s, 2, 1, '#fff060'); Q.px(X + 4.4 * s, Y - 0.8 * s, '#ff9a1a');
        FZ = (k - 1) * 12 * kz; if (flaming.includes(k)) for (let i = 0; i < 3; i++) flame(Q, X - (2.4 + i * 2.6) * s, Y - (4.2 - i * 0.7) * s, 2.4 * s, ph * 1.6 + i * 1.4 + k, hot);
        if (open) flame(Q, X + 9 * s, Y + 5.6 * s, 1.4 * s, ph * 2 + k, true); FZ = 0;
      });
      if (tier >= 2) for (let i = 0; i < 3; i++) flame(Q, ox - 12 + i * 7, oy - 31.5, 2.4, ph * 1.4 + i, hot);
    });
    const fr = frame(c, ox, oy, 60, hp[1][0] + 2, hp[1][1], 7), kc = c._k || K;
    fr.mouths = hp.map(([X, Y, s]) => [(X + 10 * s) * kc, (Y + (2.2 + open * 2.4) * s) * kc]); // each head's mouth (canvas px): the breath leaves from there
    fr.ragNeck = (ox + 13) * kc; // the ragdoll's neck cut: just behind all three heads, so they fall together
    if (tier >= 3) fr.ropes = [{ x: (ox + 22) * kc, y: (oy - 18) * kc, a: 1.2, s: CERB_CHAIN }, { x: (ox + 12) * kc, y: (oy - 40) * kc, a: 2.2, s: CERB_CHAIN }];
    return fr;
  }

  // ======================================================================================
  // BALOR (mythic, adult-dragon sized): a hulking great demon of charred, coal-dark rock plates split by glowing lava
  // seams, seen side-on like every unit: deep chest thrust forward, striding digitigrade legs, the head pushed forward
  // with white-hot eyes and a dark coal ram horn; huge bat wings raised high behind with clawed tips.
  // (This old side view only gives him his measures now; what is seen, and his twin blades, is js/eight/demons.js.)
  // ======================================================================================
  // ---------------------------------------------------------------------------------------------------------------
  // BALOR (v5, built from scratch): a sculpted magma demon lord. Instead of flat shapes, the body is modelled as lit
  // 3D volumes (capsules and ellipsoids written into a depth / normal buffer), shaded with a top-left key light and a
  // warm under-glow from the hellfire around him, quantized into a hand-picked rock ramp with ordered dithering, and
  // split into chunky basalt plates by a cellular pattern that sticks to each body part. Only some plate seams glow
  // with lava; the rest are dark cracks, so he reads as rock first and fire second. Outlined like every other sprite.
  // Facing right in a 3/4 striding pose; the far arm (with the physics fire whip) sits behind the torso, the near arm
  // holds the lightning sword in front. Wings are leathery membranes on real bone struts, behind everything.
  // ---------------------------------------------------------------------------------------------------------------
  function balor(pose, tier) {
    const SZ = 0.58 * G.artScale('dm_balor', tier), k = K * SZ, W = 256, H = 204, PW = Math.ceil(W * k), PH = Math.ceil(H * k), N = PW * PH;
    const ph = pose.walk || 0, atk = pose.atk || 0, wing = pose.wing || 0, sw = Math.sin(ph * Math.PI / 2), cwk = Math.cos(ph * Math.PI / 2);
    const cx = 128, by = 198, GA = !wing && G.Gait && G.Gait.two(pose, { k, A: 27, up: 11, leg: 52, cad: 0.75, bob: 5, n: 5, f: -2, L: 16, fc: 2, z: 5, kind: 'cloven' }), bob = GA ? GA.bob - 3 : wing ? 0 : Math.abs(cwk) * 1.6;
    const lean = atk === 1 ? -4 : atk === 2 ? 6 : 1.5;
    const T0 = (x, y) => [cx + x + lean * (-y / 100), by + y - bob];        // body-space point (feet origin) -> model space

    // ---------------- depth / normal buffer ----------------
    const DEP = new Float32Array(N).fill(-1e9), NX = new Float32Array(N), NY = new Float32Array(N), NZ = new Float32Array(N);
    const U = new Float32Array(N), V = new Float32Array(N), MAT = new Uint8Array(N), PART = new Uint8Array(N), DARK = new Float32Array(N), MC = new Uint8Array(N * 3);
    // materials: 1 rock, 2 horn, 3 hoof/claw, 4 wing bone, 5 wing membrane (colour baked, stored in MC)
    let partN = 0;
    const put = (i, d, nx, ny, nz, u, v, mat, part, dark) => { if (d <= DEP[i]) return; DEP[i] = d; NX[i] = nx; NY[i] = ny; NZ[i] = nz; U[i] = u; V[i] = v; MAT[i] = mat; PART[i] = part; DARK[i] = dark; };
    // capsule from A to B (model coords) with radii ra -> rb, at depth z0 (model units, + = toward the viewer)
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
    };
    // ellipsoid at C with radii rx, ry (model units), rotated by rot, depth radius rz
    const ell = (C, rx, ry, rot, z0, mat = 1, dark = 0, rz) => {
      const part = ++partN, cxp = C[0] * k, cyp = C[1] * k, RX = rx * k, RY = ry * k, RZ = (rz || Math.min(rx, ry)) * k, cs = Math.cos(rot), sn = Math.sin(rot), R = Math.max(RX, RY);
      const x0 = Math.max(0, Math.floor(cxp - R)), x1 = Math.min(PW - 1, Math.ceil(cxp + R)), y0 = Math.max(0, Math.floor(cyp - R)), y1 = Math.min(PH - 1, Math.ceil(cyp + R));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const ox = x + 0.5 - cxp, oy = y + 0.5 - cyp, lx = ox * cs + oy * sn, ly = -ox * sn + oy * cs, q = (lx * lx) / (RX * RX) + (ly * ly) / (RY * RY);
        if (q >= 1) continue;
        const h = Math.sqrt(1 - q); let gx = lx / (RX * RX), gy = ly / (RY * RY), gz = h / RZ; const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl;
        put(y * PW + x, z0 * k + h * RZ, gx * cs - gy * sn, gx * sn + gy * cs, gz, lx, ly, mat, part, dark);
      }
    };
    const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

    // ---------------- skeleton ----------------
    const legPose = (s) => { // body-space offsets: hip, knee, hock, hoof (digitigrade); s: +1 forward, -1 back
      if (wing) return [[0, -56], [13, -42], [5, -31], [13, -22]];
      const fx = 4 + s * 22; return [[s * 4, -56], [11 + s * 13, -33], [fx - 9, -14], [fx, 0]];
    };
    const sn0 = Math.max(-1, Math.min(1, 0.42 + sw * 0.58)), sf0 = Math.max(-1, Math.min(1, -0.42 - sw * 0.58));
    const LG = { near: legPose(wing ? 0 : sn0).map(([x, y]) => T0(x, y)), far: legPose(wing ? 0 : sf0).map(([x, y], i) => { const p = T0(x, y); p[0] -= [6, 5, 4, 4][i]; return p; }) };
    if (GA) for (const [nm, F, hx] of [['near', GA.n, 3], ['far', GA.f, -5]]) { const h0 = T0(hx, -56), D = G.Gait.digi(F, h0, cx + F.X - F.x, by - 1, [-9, -14], 27, 24, 1), a = G.Gait.ankle(F, cx + F.X, by + F.y - 1, cx + F.X + 7, cx + F.X - 5, by + F.y); LG[nm] = [h0, D.kn, D.hk, a]; } // (walking, js/gait.js)
    // arms (body space -> model)
    // (the near shoulder on the middle of the trunk, over everything; the far one at its front edge, behind chest, neck and face)
    const NS = T0(2, -104), FS = T0(20, -105);
    const [NE, NH] = atk === 1 ? [T0(-6, -126), T0(-15, -144)] : atk === 2 ? [T0(25, -95), T0(46, -88)] : [T0(10 + sw, -82), T0(26 + sw, -68)];
    const [FE, FH] = atk === 1 ? [T0(36, -92), T0(52, -101)] : atk === 2 ? [T0(12, -84), T0(6, -64)] : [T0(30 - sw * 2, -86), T0(42 - sw * 3, -73)];
    const HD = [cx + 30 + lean * 1.2, by - 124 - bob];                                       // head centre
    const Hp = (x, y) => [HD[0] + x, HD[1] + y];

    // ---------------- 2D layer behind the body: wing membranes ----------------
    const [cv, g] = A.canvas(PW, PH); g.imageSmoothingEnabled = false; const gW = g; A.part(g, null); // (its layers are noted below, once it stands finished)

    const wr = wing === 1 ? 0.32 : wing === 2 ? -0.5 : sw * 0.06;
    const wingGeo = (J, Wr0, F0, E0, rotK) => { const rot = wr * rotK, R2 = ([x, y]) => { const dx = x - J[0], dy = y - J[1]; return [J[0] + dx * Math.cos(rot) - dy * Math.sin(rot), J[1] + dx * Math.sin(rot) + dy * Math.cos(rot)]; };
      return { J, Wr: R2(Wr0), F: F0.map(R2), E: R2(E0) }; };
    const farW = wingGeo(T0(-2, -110), T0(-16, -176), [T0(-46, -170), T0(-62, -148), T0(-56, -124)], T0(-12, -110), 0.85);
    const nearW = wingGeo(T0(-8, -108), T0(-56, -172), [T0(-100, -152), T0(-116, -118), T0(-102, -86)], T0(-22, -84), 1); // rooted on the near shoulder blade
    const membrane = (w, base, lit, g = gW) => {
      const { J, Wr, F, E } = w, P2 = (p) => [p[0] * k, p[1] * k], edge = [J, Wr];
      F.forEach((t, i) => { edge.push(t); const n = F[i + 1] || E, mx = (t[0] + n[0]) / 2, my = (t[1] + n[1]) / 2; edge.push([mx + (Wr[0] - mx) * 0.26, my + (Wr[1] - my) * 0.26]); });
      edge.push(E);
      const far = F[1], grd = g.createLinearGradient(J[0] * k, J[1] * k, far[0] * k, far[1] * k);
      grd.addColorStop(0, SH(base, -0.35)); grd.addColorStop(0.55, base); grd.addColorStop(0.92, lit); grd.addColorStop(1, SH(lit, 0.25));
      g.fillStyle = grd; g.beginPath(); edge.map(P2).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
      // each panel is a little darker toward its scalloped trailing edge (the membrane sags between the fingers)
      g.fillStyle = 'rgba(0,0,0,0.28)';
      F.forEach((t, i) => { const n = F[i + 1] || E, mx = (t[0] + n[0]) / 2, my = (t[1] + n[1]) / 2, a = lerp2(Wr, t, 0.55), b = lerp2(Wr, n, 0.55);
        g.beginPath(); [a, t, [mx + (Wr[0] - mx) * 0.26, my + (Wr[1] - my) * 0.26], b].map(P2).forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); });
      // ember veins running out along the membrane
      g.strokeStyle = 'rgba(255,96,24,0.55)'; g.lineWidth = Math.max(1, 0.7 * k);
      F.forEach((t) => { const a = lerp2(Wr, t, 0.2), b = lerp2(Wr, t, 0.85); g.beginPath(); g.moveTo(a[0] * k, a[1] * k); g.lineTo(b[0] * k, b[1] * k); g.stroke(); });
    };
    membrane(farW, '#1c0807', '#4a120c', gW);
    // the near wing sits OVER his back: its membrane is baked on its own canvas and written into the depth buffer
    // in front of the torso (but behind the near arm), so it reads as attached at the shoulder blade
    { const [nc, ng] = A.canvas(PW, PH); membrane(nearW, '#2a0c09', '#7a2412', ng);
      const md = ng.getImageData(0, 0, PW, PH).data, zW = 21 * k;
      for (let i = 0; i < N; i++) if (md[i * 4 + 3] > 110 && zW > DEP[i]) { DEP[i] = zW; MAT[i] = 5; PART[i] = 250; DARK[i] = 0; MC[i * 3] = md[i * 4]; MC[i * 3 + 1] = md[i * 4 + 1]; MC[i * 3 + 2] = md[i * 4 + 2]; } }

    // ---------------- volumes (back to front by depth) ----------------
    // wing bones: arm to the wrist, then the fingers; hooked thumb claw
    for (const [w, z] of [[farW, -46], [nearW, 22]]) {
      cap(w.J, w.Wr, 4.2, 3, z, 4, z < -40 ? 0.35 : 0.12); ell(w.Wr, 3.4, 3.4, 0, z + 1, 4, z < -40 ? 0.35 : 0.12);
      w.F.forEach((t) => cap(w.Wr, t, 2.1, 0.9, z - 1, 4, z < -40 ? 0.35 : 0.12));
      const ux = w.Wr[0] - w.J[0], uy = w.Wr[1] - w.J[1], ul = Math.hypot(ux, uy) || 1;
      cap(w.Wr, [w.Wr[0] + (ux / ul) * 9, w.Wr[1] + (uy / ul) * 9 - 2], 1.8, 0.4, z + 1, 3, 0.1);
    }
    // far arm (behind the torso, darker): shoulder, upper arm, heavy forearm, fist
    cap(FS, FE, 6.4, 5.6, -20, 1, 0.38); cap(FE, FH, 6.6, 5.2, -19, 1, 0.38); ell(FH, 5.4, 5, 0, -17, 1, 0.4);
    // far leg (set back, darker)
    { const [h0, k0, hk, hf] = LG.far; cap(h0, k0, 12, 8, -12, 1, 0.3); cap(k0, hk, 7.4, 5, -11, 1, 0.3); cap(hk, hf, 5, 4, -10, 1, 0.3);
      ell([hf[0] + 1.5, hf[1] - 1], 7, 3.6, 0, -9, 3, 0.3); }
    // far shoulder, just showing past the front of the chest
    ell(T0(20, -106), 11, 9, 0, -8, 1, 0.3);
    // torso: pelvis, belly, the great ribcage leaning forward, back muscles
    ell(T0(-1, -60), 16, 11, 0.1, -2, 1);
    ell(T0(4, -76), 16, 15, -0.15, 0, 1);
    ell(T0(5, -98), 27, 22, -0.32, 0, 1, 0, 20);
    ell(T0(-12, -100), 13, 17, 0.2, 2, 1, 0.05);                                             // lats / back
    ell(T0(-4, -114), 15, 8, -0.2, 3, 1);                                                    // trapezius rising to the neck
    ell(T0(20, -98), 12, 10, -0.5, 8, 1, 0, 9);                                              // near pec, pushed out front
    ell(T0(13, -76), 8, 10, -0.1, 7, 1, 0, 7);                                               // abdominal block
    // near leg (forward)
    { const [h0, k0, hk, hf] = LG.near; cap(h0, k0, 13, 8.5, 10, 1); ell(lerp2(h0, k0, 0.38), 11, 8, Math.atan2(k0[1] - h0[1], k0[0] - h0[0]), 12, 1, 0, 8); // thigh + quad
      cap(k0, hk, 7.8, 5.2, 11, 1); ell(k0, 6, 5.4, 0, 13, 1); cap(hk, hf, 5.2, 4.2, 11, 1);
      ell([hf[0] + 1.5, hf[1] - 1], 7.4, 3.8, 0, 12, 3); }
    // neck and head: a thick neck, cranium, heavy brow, short broad muzzle, jaw
    cap(T0(10, -112), HD, 9.5, 7.5, 2, 1);
    ell(HD, 11, 10, 0, 4, 1);
    ell(Hp(4.5, -4.2), 7.2, 4, 0.1, 8, 1, 0, 5);                                             // brow ridge, low and heavy over the eye
    cap(Hp(3, 1.5), Hp(21, 7.5), 7, 1.1, 6, 1);                                              // upper beak: a pointed snout angled down and forward
    cap(Hp(2, 8), Hp(15, 10.5), 5.2, 1.2, 5, 1, 0.1);                                        // lower jaw, shorter, tucked under
    // ram horns: thick ridged spirals from the crown, back over the top, down behind the ear and curling forward
    const horn = (cxo, cyo, z, dark, r0) => {
      const n = 26, ccx = HD[0] + cxo, ccy = HD[1] + cyo, pts = [];
      for (let i = 0; i <= n; i++) { const t = i / n, th = -1.25 - t * 5.3, r = r0 * (1 - t * 0.58); pts.push([ccx + Math.cos(th) * r, ccy + Math.sin(th) * r]); }
      for (let i = 0; i < n; i++) { const t = i / n, w = 4.8 - t * 3.1; cap(pts[i], pts[i + 1], w, 4.8 - (i + 1) / n * 3.1, z + (dark ? 0 : t * 4), 2, dark); }
      return pts; };
    const hornFar = horn(-4, -2, -2, 0.42, 11);                                              // far horn, mostly hidden
    const hornPts = horn(-6, -1, 10, 0, 12.5);                                               // near horn
    // near arm in front: deltoid boulder, bicep, huge forearm, fist
    cap(NS, NE, 7.4, 6.4, 24, 1); ell(lerp2(NS, NE, 0.45), 7.2, 6, Math.atan2(NE[1] - NS[1], NE[0] - NS[0]), 26, 1, 0, 6);
    cap(NE, NH, 7.6, 5.6, 25, 1); ell(lerp2(NE, NH, 0.35), 7.6, 6.4, Math.atan2(NH[1] - NE[1], NH[0] - NE[0]), 27, 1, 0, 6);
    ell(NS, 14, 12, -0.3, 28, 1, 0, 11);                                                     // shoulder boulder
    ell(NH, 6.4, 6, 0, 28, 1);                                                               // fist
    for (let i = 0; i < 3; i++) cap([NH[0] - 3.6 + i * 3.4, NH[1] - 4.4], [NH[0] - 2.6 + i * 3.4, NH[1] - 8.6], 1.3, 0.3, 30, 3); // knuckle claws

    // ---------------- shade ----------------
    const RK = ['#050304', '#0c0708', '#150d0c', '#221411', '#331d17', '#4a2a1f', '#6c3f2b'].map(A.hex);
    const HN = ['#07060a', '#141116', '#231e22', '#383035', '#54484a', '#7a6a66'].map(A.hex);
    const BN = ['#120605', '#1f0b09', '#30120d', '#461c14', '#5e2a1c'].map(A.hex);
    const HF = ['#050304', '#0e0a0b', '#1c1617', '#2e2626'].map(A.hex);
    const LAVA = [A.hex('#5a1608'), A.hex('#a8280a'), A.hex('#ee5a12'), A.hex('#ffb33a'), A.hex('#fff2b8')];
    const LX = -0.48, LY = -0.72, LZ = 0.5, LL = Math.hypot(LX, LY, LZ), lx = LX / LL, ly = LY / LL, lz = LZ / LL;
    const BAY = [0, 0.5, 0.75, 0.25];
    const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const core = T0(26, -93), coreP = [core[0] * k, core[1] * k];
    const img = g.getImageData(0, 0, PW, PH), D = img.data;
    const CELL = 6.4 * k * 1.9; // basalt plate size in pixels (big, chunky plates)
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const i = y * PW + x, m = MAT[i]; if (!m) continue;
      const nx = NX[i], ny = NY[i], nz = NZ[i];
      let b = 0.06 + 0.98 * Math.max(0, nx * lx + ny * ly + nz * lz);
      b += 0.14 * Math.pow(1 - nz, 2) * Math.max(0, -nx * 0.3 + ny);              // warm bounce light from below
      b -= DARK[i];
      b += (BAY[(x & 1) + ((y & 1) << 1)] - 0.375) * 0.09;                          // ordered dither across ramp steps
      let col;
      if (m === 1) {
        // basalt plates: cellular pattern in the part's own coordinates, so plates move with the limb
        const pu = U[i] / CELL, pv = V[i] / CELL + PART[i] * 13.7, cu = Math.floor(pu), cvv = Math.floor(pv);
        let f1 = 9, f2 = 9, id1 = 0, id2 = 0;
        for (let j = -1; j <= 1; j++) for (let q = -1; q <= 1; q++) { const gx = cu + j, gy = cvv + q, fx = gx + hash(gx, gy, 1), fy = gy + hash(gx, gy, 2), d = Math.hypot(pu - fx, pv - fy);
          if (d < f1) { f2 = f1; id2 = id1; f1 = d; id1 = gx * 7919 + gy; } else if (d < f2) { f2 = d; id2 = gx * 7919 + gy; } }
        const edge = f2 - f1;
        b += (hash(id1, 3, PART[i]) - 0.5) * 0.12;                                   // each plate a slightly different tone
        let ri = Math.max(0, Math.min(6, Math.floor(b * 7)));
        col = RK[ri];
        const dc = Math.hypot(x - coreP[0], y - coreP[1]), heat = Math.max(0, 1 - dc / (26 * k));   // hotter toward the chest core
        const glowSeam = hash(Math.min(id1, id2), Math.max(id1, id2), 5) < 0.16 + heat * 0.6 && DARK[i] < 0.3;
        if (edge < 0.07) col = glowSeam ? (edge < 0.035 ? LAVA[3 + (heat > 0.6 ? 1 : 0)] : LAVA[2]) : RK[Math.max(0, ri - 1)];
        else if (edge < 0.13 && glowSeam) col = edge < 0.1 ? LAVA[1] : LAVA[0];       // heat bleeding into the rock
        else if (heat > 0.55 && b > 0.35) col = [Math.min(255, col[0] + 26 * heat), col[1] + 6 * heat, col[2]]; // the core warms nearby rock
        if (DARK[i] < 0.3 && 1 - nz > 0.78 && ny > 0.3) col = ny > 0.62 ? LAVA[2] : LAVA[1]; // molten rim where the body turns away underneath
      } else if (m === 2) {                                                          // coal horn with growth ridges
        const ring = (U[i] / k) % 3.2 < 0.9;
        let ri = Math.max(0, Math.min(5, Math.floor(b * 6) - (ring ? 1 : 0)));
        col = HN[ri]; if (ring && b > 0.62 && hash(x, y, 9) < 0.1) col = LAVA[1];     // a few embers caught in the ridges
      } else if (m === 5) col = [MC[i * 3], MC[i * 3 + 1], MC[i * 3 + 2]];          // near wing membrane: baked colour
      else if (m === 3) col = HF[Math.max(0, Math.min(3, Math.floor(b * 4)))];
      else col = BN[Math.max(0, Math.min(4, Math.floor(b * 5)))];
      const o = i * 4; D[o] = col[0]; D[o + 1] = col[1]; D[o + 2] = col[2]; D[o + 3] = 255;
    }
    // contour lines where one volume passes in front of another (limbs over the torso, the arm over the chest)
    for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) {
      const i = y * PW + x; if (!MAT[i]) continue;
      for (const j of [i - 1, i + 1, i - PW, i + PW]) if (MAT[j] && PART[j] !== PART[i] && DEP[j] - DEP[i] > 5 * k) { const o = i * 4; D[o] = 12; D[o + 1] = 5; D[o + 2] = 6; break; }
    }
    g.putImageData(img, 0, 0);
    // glowing details over the shading: white-hot slanted eyes with orange halos, a faint ember mouth line, the chest core
    const P2 = (p) => [Math.round(p[0] * k), Math.round(p[1] * k)];
    const dot = (p, c2, w = 1, h = 1) => { const [x, y] = P2(p); g.fillStyle = c2; g.fillRect(x, y, w, h); };
    // slanted, evil eyes: thin burning slits angled down toward the bridge of the snout ("\ /"), a dark brow shadow
    // pressed over each, white-hot cores fading to yellow and orange at the tips. The near eye is the bigger, left one.
    const slit = (ex, ey, len, dir) => {                      // dir +1: slopes down to the right, -1: down to the left
      const [x0, y0] = P2(Hp(ex, ey)), n = Math.max(3, Math.round(len * k));
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), x = x0 + i - (n >> 1), y = y0 + Math.round((dir > 0 ? t : 1 - t) * n * 0.5) - (n >> 2);
        const mid = Math.abs(t - 0.55) < 0.3;
        g.fillStyle = '#0a0405'; g.fillRect(x, y - 1, 1, 1);                                   // brow shadow above
        g.fillStyle = mid ? '#ffffff' : t < 0.12 || t > 0.9 ? '#ff5a10' : '#ffd27a'; g.fillRect(x, y, 1, 1);
        if (mid) { g.fillStyle = len > 6 ? '#ffd27a' : '#ff7a1a'; g.fillRect(x, y + 1, 1, 1); if (len > 6) { g.fillStyle = '#ff5a10'; g.fillRect(x, y + 2, 1, 1); } } // glow bleeding below the slit
      }
    };
    slit(5, -2.4, 8, 1);      // the one visible eye
    { // the mouth: a jagged molten seam running down and forward along the beak, zig-zagging like teeth
      const [x1, y1] = P2(Hp(5, 5.4)), [x2, y2] = P2(Hp(19, 8.6)), n = Math.max(4, x2 - x1);
      for (let i = 0; i <= n; i++) { const t = i / n, x = Math.round(x1 + (x2 - x1) * t), yb = y1 + (y2 - y1) * t, up = i % 3 === 1, y = Math.round(yb) + (up ? -1 : 0);
        g.fillStyle = '#5a1608'; g.fillRect(x, y + 1, 1, 1);
        g.fillStyle = up ? '#ffd27a' : t > 0.85 ? '#c8400e' : '#ff7a1a'; g.fillRect(x, y, 1, 1);
        if (up) { g.fillStyle = '#ff5a10'; g.fillRect(x, y + 1, 1, 1); } } }
    { const [x, y] = P2(core); g.fillStyle = '#ffb33a'; g.fillRect(x - 2, y - 1, 4, 3); g.fillStyle = '#fff2b8'; g.fillRect(x - 1, y, 2, 1); }

    // ---------------- the lightning sword (in front of everything) ----------------
    const aa = atk === 1 ? -2.45 : atk === 2 ? 0.38 : -0.62 + sw * 0.05, dx = Math.cos(aa), dy = Math.sin(aa), nx2 = -dy, ny2 = dx, BL = 64;
    const hx = NH[0], hy = NH[1];
    const line = (x1, y1, x2, y2, w, c2) => { g.strokeStyle = c2; g.lineWidth = w * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1 * k, y1 * k); g.lineTo(x2 * k, y2 * k); g.stroke(); };
    line(hx - dx * 7, hy - dy * 7, hx + dx * 4, hy + dy * 4, 3.2, '#1a100c');                                         // grip
    line(hx + dx * 4 + nx2 * 8, hy + dy * 4 + ny2 * 8, hx + dx * 4 - nx2 * 8, hy + dy * 4 - ny2 * 8, 3.4, '#2a2230'); // crossguard
    const blade = []; for (let i = 0; i <= 9; i++) { const s2 = i / 9, j = (i % 2 ? 2.4 : -2.4) * (1 - s2 * 0.6); blade.push([hx + dx * (6 + BL * s2) + nx2 * j, hy + dy * (6 + BL * s2) + ny2 * j]); }
    g.fillStyle = '#2c3c74'; g.beginPath(); [...blade.map(([x, y]) => [x + nx2 * 2.6, y + ny2 * 2.6]), ...blade.slice().reverse().map(([x, y]) => [x - nx2 * 2.6, y - ny2 * 2.6])].forEach(([x, y], i) => (i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k))); g.closePath(); g.fill();
    // near-hand claws wrap over the grip
    for (let i = 0; i < 3; i++) line(hx - 3 + i * 2.6, hy - 2, hx - 2 + i * 2.6, hy + 2.6, 1.6, '#1c1416');

    // ---------------- finish: hard alpha, outline, then the glow passes that sit on top ----------------
    // what the turning system needs to know: the same volumes again, layer by layer, never seen in the side view
    A.ghost(g, () => { const q = (n) => n * k, dot2 = (C2, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(q(C2[0]), q(C2[1]), q(rx) + 0.7, q(ry) + 0.7, rot, 0, 7); g.fill(); };
      const bone = (A2, B2, ra, rb) => { const n = Math.max(2, Math.ceil(Math.hypot(B2[0] - A2[0], B2[1] - A2[1]) * k / 1.2)); for (let i = 0; i <= n; i++) { const t = i / n, r = ra + (rb - ra) * t; dot2(lerp2(A2, B2, t), r, r); } };
      const lay = (name, z, col, o) => { A.part(g, name, Object.assign({ z: z < 0 ? -1e-4 : 1e-4, zp: q(Math.abs(z)) }, o)); g.fillStyle = col; };
      const wingOf = (w) => { g.beginPath(); [w.J, w.Wr, w.F[0], w.F[1], w.F[2], w.E].forEach((p, i) => (i ? g.lineTo(q(p[0]), q(p[1])) : g.moveTo(q(p[0]), q(p[1])))); g.closePath(); g.fill(); bone(w.J, w.Wr, 4.2, 3); bone(w.Wr, lerp2(w.J, w.Wr, 1.13), 1.8, 0.6); w.F.forEach((t) => bone(w.Wr, t, 2.1, 1)); };
      const legOf = ([h0, k0, hk, hf]) => { bone(h0, k0, 12.6, 8.4); bone(k0, hk, 7.6, 5.2); bone(hk, hf, 5.2, 4.2); dot2([hf[0] + 1.5, hf[1] - 1], 7.4, 3.8); };
      lay('glow', 0, '#ff7a1a', { t: 1 }); dot2(core, 2, 2);
      const wo = (w) => ({ root: [q(w.J[0]), q(w.J[1])], out: wing ? 0.95 : 0.7, t: 0.9 });
      lay('wingF', -10, '#3a100b', wo(farW)); wingOf(farW);
      lay('armF', -22, '#1c100d', { zs: 0.9 }); bone(FS, FE, 6.4, 5.6); bone(FE, FH, 6.6, 5.2); dot2(FH, 5.4, 5); dot2(T0(20, -106), 11, 9);
      lay('legF', -11, '#1c100d', { zs: 0.85 }); legOf(LG.far);
      lay('torso', 0, '#2a1712', { zs: 0.95 }); dot2(T0(-1, -60), 16, 11, 0.1); dot2(T0(4, -76), 16, 15, -0.15); dot2(T0(5, -98), 27, 22, -0.32); dot2(T0(-12, -100), 13, 17, 0.2); dot2(T0(-4, -114), 15, 8, -0.2);
      lay('wingN', 10, '#4a160d', wo(nearW)); wingOf(nearW);
      lay('legN', 11, '#33201a', { zs: 0.85 }); legOf(LG.near);
      lay('neck', 0, '#241410'); bone(T0(10, -112), HD, 9.5, 7.5);
      for (const [H, z] of [[hornFar, -7.5], [hornPts, 7.5]]) { lay('horn', z, '#383035', { mirror: false, zs: 0.9 }); for (let i = 0; i < H.length - 1; i++) bone(H[i], H[i + 1], 4.8 - (i / 26) * 3.1, 4.7 - ((i + 1) / 26) * 3.1); if (z < 0) { lay('head', 0, '#2b1813'); dot2(HD, 11, 10); dot2(Hp(4.5, -4.2), 7.2, 4, 0.1); bone(Hp(3, 1.5), Hp(21, 7.5), 7, 1.1); bone(Hp(2, 8), Hp(15, 10.5), 5.2, 1.2); } }
      A.part(g, 'eyeN', { mirror: true, r: q(10) }); g.fillStyle = '#ffd27a'; dot2(Hp(5, -2), 4, 2.6);
      lay('armN', 25, '#33201a', { zs: 0.85 }); bone(NS, NE, 7.4, 6.6); bone(NE, NH, 7.8, 5.8); dot2(NS, 14, 12, -0.3); dot2(NH, 6.6, 6.4);
      lay('weaponN', 25, '#2c3c74', { t: 1.1 }); bone([hx - dx * 7, hy - dy * 7], [hx + dx * 4, hy + dy * 4], 1.8, 1.8); bone([hx + dx * 4 + nx2 * 8, hy + dy * 4 + ny2 * 8], [hx + dx * 4 - nx2 * 8, hy + dy * 4 - ny2 * 8], 1.8, 1.8); bone([hx + dx * 7, hy + dy * 7], [hx + dx * (6 + BL), hy + dy * (6 + BL)], 5, 2.4); });
    A.finish(cv, { seed: 211 + ph * 3 + wing * 7 + atk * 11, noise: 0.02, grad: 0 });
    for (let i = 0; i < blade.length - 1; i++) line(blade[i][0], blade[i][1], blade[i + 1][0], blade[i + 1][1], 1.3, '#8ad0ff');
    line(blade[0][0], blade[0][1], blade[blade.length - 1][0], blade[blade.length - 1][1], 0.9, '#eef8ff');
    for (let i = 0; i < 3; i++) { const kk = (i * 3 + Math.floor(ph)) % 9, [bx, by2] = blade[kk], sg = i % 2 ? 1 : -1; line(bx, by2, bx + nx2 * sg * (5 + i * 2) + dx * 2, by2 + ny2 * sg * (5 + i * 2) + dy * 2, 0.6, '#c8ecff'); }
    for (let i = 0; i < 4; i++) { const r2 = ((i * 37 + ph * 11) % 23) / 23; dot([cx - 20 + i * 15 + Math.sin(ph + i) * 2, by - 126 - r2 * 26 - bob], i % 2 ? '#ffb040' : '#ff6a1a'); } // rising embers
    for (let i = 4; i < hornPts.length - 4; i += 7) dot([hornPts[i][0], hornPts[i][1] - 1.6], '#b83a14');

    cv._k = k;
    // the ragdoll's skeleton: neck, hips, both arms (the whip is a rope), the digitigrade legs folding at the knee (the hoof
    // goes with the shin), the lightning sword in the near fist, and the ram horns with the head
    const hSeg = (H) => [0, 6, 12, 18].map((i) => [H[i][0], H[i][1], H[i + 6][0], H[i + 6][1], Math.max(1.6, 4.8 - (i / 26) * 3.1)]);
    const fr = withJ(frame(cv, cx, by, 112, HD[0] + 6, HD[1] - 4, 26), cv, cx, by, { neck: lerp2(T0(10, -112), HD, 0.25), pelvis: T0(0, -56), head: HD, hr: 10, tw: 17, aw: 6.6, lw: 8,
      shF: NS, elF: NE, haF: NH, shB: FS, elB: FE, haB: FH, hipF: LG.near[0], knF: LG.near[1], ftF: LG.near[2], hipB: LG.far[0], knB: LG.far[1], ftB: LG.far[2],
      wpn: [hx - dx * 7, hy - dy * 7, hx + dx * (6 + BL), hy + dy * (6 + BL), 3], headX: hSeg(hornFar).concat(hSeg(hornPts)),
      wings: [[farW, false], [nearW, true]].map(([w, near]) => ({ at: w.J, near, segs: [[w.J[0], w.J[1], w.Wr[0], w.Wr[1], 5]].concat(w.F.concat([w.E]).map((t) => [w.Wr[0], w.Wr[1], t[0], t[1], 6])) })) });
    return fr;
  }

  // ======================================================================================
  // REGISTER SPRITES
  // ======================================================================================
  // ==== DEMONS-A START: Horned Devil (epic) · Glabrezu (rare) · Pit Fiend (legendary) ====
  const UA = {
    horned_devil: { name: 'Horned Devil', race: 'Demons', cls: 'brawler', rarity: 'epic', count: 1, hp: 125, atk: 11, armor: 20, tierMul: [1, 1.72, 2.95],
      range: 110, speed: 32, aspd: 1.1, cost: 4, sprite: 'dm_horned', weapon: 'spear', ranged: true, proj: 'firebolt', fly: true, hover: true, rad: 10, foot: [4, 'claw'], body: 'biped', poise: 28,
      // hybrid: on the wing it hurls small bursting fireballs while foes are far, and stoops on them with the pitchfork once one closes in (like the Solar)
      hybrid: { range: 18, on: 30, off: 60, shot: 0.6, melee: 1.2, weigh: false },
      dmgType: 'fire', resist: { fire: 1 }, passive: 'horned_devil', biomes: HELL,
      ability: { id: 'hellfork', mana: 55, name: 'Hellfire & Fork', desc: 'Flies on leathery wings, raining small fireballs that burst on whoever they hit, and swoops in to stab with its pitchfork up close. Its ability: at range, a big hellfire orb that bursts and sets the ground ablaze; up close, it impales its foe on the fork, hoists it into the air and flings it away burning.',
        up: ['T2: A bigger orb; the impaled foe is flung into its friends.', 'T3: The orb splits in three; the impaled foe is stunned for 1.5s.'] } },
    glabrezu: { name: 'Hellfarrier', tierNames: ['Hellfarrier', 'Brandsmith', 'Anvil Lord'], race: 'Demons', cls: 'brawler', rarity: 'rare', count: 1, hp: 122, atk: 11, armor: 22, tierMul: [1, 1.75, 3.0],
      range: 16, speed: 30, aspd: 1.3, cost: 3, sprite: 'dm_glabrezu', weapon: 'fists', rad: 11, foot: [5, 'hoof'], body: 'biped', poise: 34, resist: { fire: 0.5 }, biomes: HELL,
      ability: { id: 'pincer_crush', mana: 55, name: 'Red-Hot Shoeing', desc: 'Seizes its target in red-hot tongs, lays it across its own head, which is an anvil, strikes it for 2.2× damage and hurls it into its friends. Whoever is too big to lift just gets the hammer.',
        up: ['T2: Strikes for 2.8× damage and throws farther.', 'T3: Tongs on both hands: a second enemy goes on the anvil at the same time.'] } },
    pit_fiend: { name: 'Pit Fiend', race: 'Demons', cls: 'mage', rarity: 'legendary', count: 1, hp: 215, atk: 19, armor: 30,
      tierMul: [0.92, 2.0, 4.35], // a lord of the Hells grows into its power: weak-ish as it arrives, a match for an adult dragon at T3
      range: 120, speed: 30, aspd: 1.3, cost: 6, sprite: 'dm_pitfiend', weapon: 'club', ranged: true, proj: 'firebolt', fly: true, hover: true, poise: 80, rad: 13, big: true, foot: [6, 'claw'], body: 'biped',
      // hybrid: hurls fire from afar on its great wings, then swings the flaming mace once a foe closes in
      hybrid: { range: 22, on: 34, off: 64, shot: 0.55, melee: 1.2 },
      dmgType: 'fire', resist: { fire: 1 }, passive: 'pit_fiend', biomes: ['throne', 'hell'],
      ability: { id: 'pit_inferno', mana: 60, name: 'Infernal Wrath', desc: 'Flies on great wings, hurling fire at range and crushing foes with its flaming mace up close. Its wrath: a huge fireball from afar, or a mace slam that erupts in flame all around it.',
        up: ['T2: Bigger blasts; the slam knocks foes off their feet.', 'T3: A second fireball follows the first, and a fear aura makes nearby foes falter.'] } },
  };
  for (const k in UA) G.UNITS[k] = Object.assign(UA[k], { id: k });

  // ---- their abilities and passives ----
  const fireBurst = (api, u, x, y, r, dmg, t) => { // a small burst on the struck foe: the others around it take part of the hit
    api.FX.explosion(x, y, r);
    for (const v of api.enemies(u)) if (v !== t && v.alive && !api.flying(v) && Math.hypot(v.x - x, v.y - y) < r + v.rad) { api.damage(u, v, dmg, { type: 'fire', fire: true, knock: 18 }); if (v.alive) stat(api, v, 'burn', 1.5, 1.5 * u.ap * api.atkUp(u), u); }
  };
  PS.horned_devil = { onTick(api, u) { if (u._hoist && !u.channel) { u._hoist = u.flyAlt = 0; u.atkVar = null; } }, // (its foe is off the fork)
    onHit(api, u, t) { if (t && u.def.ranged && !u.meleeMode && api.dist(u, t) > 34) fireBurst(api, u, t.x, t.y, 13, u.atk * 0.35, t); } };
  AB.hellfork = (api, u, t, tier) => {
    if (!t || !t.alive) return;
    if (u.meleeMode || api.dist(u, t) < 40) { // impale: hoist the foe on the fork, then fling it burning
      if (t.stunImm || t.big || (t.rad || 8) > 14) { if (G.Moves) G.Moves.act(u, 'd_stoop', 0.55, { hit: 0.13 }); api.damage(u, t, u.atk * u.ap * 2.6, { type: 'fire', fire: true, knock: 50 }); if (t.alive) stat(api, t, 'burn', 3, 2 * u.ap * api.atkUp(u), u); api.S.play('slash'); return; }
      api.S.play('slash'); api.stun(t, tier >= 3 ? 1.5 : 0.9); api.text(t.x, headY(t) - 6, 'IMPALED', '#ff6a3a', 0.9);
      let flung = false; const dx = t.x - u.x, dy = (t.y - u.y) * 1.5, dl = Math.hypot(dx, dy) || 1, ux = Math.abs(dx) < 1 && Math.abs(dy) < 1 ? u.face : dx / dl, uy = Math.abs(dx) < 1 && Math.abs(dy) < 1 ? 0 : dy / dl, hh = (t.spr && t.spr.h || 18) * 0.5;
      u.swingKind = 'melee'; u.atkVar = 'hoist'; u._hoist = 1; u.flyAlt = api.flying(t) ? Math.max(4, t.alt - 8) : 4; // (on the wing it hangs low on hard beats while the foe is on its fork)
      api.channel(u, 0.7, (api2, u2, dt, el) => {
        // the blow by hand (js/eight/demons.js hoistAt): run through, heaved up, held, tossed
        const s = el < 0.34 ? 0.5 + el / 0.34 * 0.22 : el < 0.48 ? 0.72 + (el - 0.34) / 0.14 * 0.12 : el < 0.58 ? 0.84 + (el - 0.48) : 0.94 + (el - 0.58) * 0.5; u2.swing = Math.max(0.002, 0.26 * (1 - Math.min(1, s)));
        if (!t.alive || flung) return;
        const q = Math.max(0, Math.min(1, (s - 0.5) / 0.22)), up = q * q * (3 - 2 * q), g = (up * 44 - 6) * Math.PI / 180, r = 15 - up * 3.5 + Math.cos(g) * 25, k = Math.min(1, el / 0.08); // (where the tines are: r out from it, and how high)
        t.z = Math.max(0, Math.min(30, (u2.alt || 0) - (t.alt || 0) + 21 + up * 3.4 + Math.sin(g) * 25 - hh)) * k; t.vz = 0; t.vx = 0; t.vy = 0; t.x += (u2.x + ux * r - t.x) * k; t.y += (u2.y + uy * r * 0.36 + (uy > -0.3 ? 1 : -1) - t.y) * k;
        if (el > 0.5) { flung = true;
          api2.damage(u2, t, u2.atk * u2.ap * 2.4, { type: 'fire', fire: true }); if (t.alive) { stat(api2, t, 'burn', 3, 2 * u2.ap * api2.atkUp(u2), u2); t.vx = u2.face * 190; t.vz = 12; if (G.tumble) { t._fg = G.tumble(api2.B, t, u2, { face: u2.face, ma: 0.5 }, 1, 1); t.hitStop = 0; } } // (over and over off the fork)
          if (tier >= 2) for (const v of api2.enemies(u2)) if (v !== t && v.alive && !api2.flying(v) && Math.hypot(v.x - (t.x + u2.face * 30), v.y - t.y) < 22 + v.rad) { api2.damage(u2, v, u2.atk * u2.ap * 0.8, { knock: 50 }); if (v.alive) api2.stun(v, 0.5); }
          api2.S.play('whoosh'); }
      }); if (u.grounded > 0) u.channel.foot = true; // (grounded, it does this standing: js/eight.js, js/fx.js)
      return;
    }
    if (G.Moves) G.Moves.act(u, 'd_orb', 0.65, { hit: 0.14 }); const n = tier >= 3 ? 3 : 1, aoe = tier >= 2 ? 32 : 26; // the hellfire orb
    for (let i = 0; i < n; i++) { const a = Math.atan2(t.y - u.y, t.x - u.x) + (i - (n - 1) / 2) * 0.55, d = i === (n - 1) / 2 ? 0 : 26;
      api.shoot(u, t, { ...(api.castPt(u).drawn ? { hold: 0.14 } : {}), kind: 'fireball', dmg: u.atk * u.ap * (i === (n - 1) / 2 ? 2.6 : 1.4), aoe: i === (n - 1) / 2 ? aoe : 20, ignite: 1, speed: 170, arc: 12, aim: { x: t.x + Math.cos(a) * d, y: t.y + Math.sin(a) * d * 0.6 }, type: 'fire' }); }
  };

  AB.pincer_crush = (api, u, t, tier) => {
    if (!t || !t.alive) return;
    const victims = [t]; if (tier >= 3) { const v2 = api.enemies(u).filter((v) => v !== t && v.alive && !api.flying(v) && api.gap(u, v) < 34 + v.rad).sort((a, b) => api.dist(u, a) - api.dist(u, b))[0]; if (v2) victims.push(v2); }
    const held = victims.filter((v) => !v.stunImm && !v.big && (v.rad || 8) <= 16);
    for (const v of victims) if (!held.includes(v)) { api.damage(u, v, u.atk * u.ap * (tier >= 2 ? 2.6 : 2.1), { knock: 40 }); }
    if (!held.length) { if (G.Moves) G.Moves.act(u, tier >= 3 ? 'd_brow' : '', 0.6, { hit: 0.15 }); api.S.play('slash'); return; }
    api.S.play('roar'); for (const v of held) { api.stun(v, 1.3); api.text(v.x, headY(v) - 6, 'SEIZED', '#ff9a6a', 0.9); }
    let crushed = false, thrown = false; u.swing = 0.8; u._pinch = 1; const SH = G.Farrier; if (SH) SH.begin(api.B, u, held); // (how it looks: js/eight/hellfarrier.js)
    api.channel(u, 1.1, (api2, u2, dt, el) => { if (SH) SH.tick(api2.B, u2, el);
      if (!thrown) held.forEach((v, i) => { if (!v.alive) return; const up = Math.min(1, el / 0.4); // (thrown, they are out of his hands: this held them fast to the end, and nobody ever flew, until v0.9.130)
        v.z = Math.max(v.z || 0, (16 + i * 4) * up); v.vz = 0; v.vx = 0; v.vy = 0; v.x = u2.x + u2.face * (u2.rad + v.rad * 0.5 + 2 - i * 6); v.y = u2.y + (i ? -3 : 2); });
      if (!crushed && el > 0.55) { crushed = true; api2.S.play('thud');
        for (const v of held) if (v.alive) { api2.damage(u2, v, u2.atk * u2.ap * (tier >= 2 ? 2.8 : 2.2), { poise: 60 }); api2.FX.blood && api2.FX.blood(v.x, v.y - (v.z || 0) - 4, 6); } }
      if (!thrown && el > 0.87) { thrown = true; u2._pinch = 0; api2.S.play('whoosh'); if (SH) SH.loose(api2.B, u2);
        held.forEach((v, i) => { if (!v.alive) return; v.stun = Math.max(v.stun || 0, 0.7);
          // into the thickest of its friends ahead of him, or just far away
          let aim = null, best = -1; const T0 = 0.5; /* (.62 and a lob till v0.9.222) */ for (const w of api2.enemies(u2)) { const dx = (w.x - v.x) * u2.face; if (w === v || !w.alive || held.includes(w) || api2.flying(w) || dx < 24 || dx > (tier >= 2 ? 130 : 90) || Math.abs(w.y - v.y) > 60) continue; let n = 0; for (const q of api2.enemies(u2)) if (q !== v && q.alive && Math.hypot(q.x - w.x, q.y - w.y) < 24) n++; if (n > best) { best = n; aim = w; } }
          const vx = aim ? (aim.x - v.x) / T0 : u2.face * (tier >= 2 ? 186 : 136) * (i ? 0.75 : 1), vy = aim ? (aim.y - v.y) / T0 : (i ? -1 : 1) * 30, z = Math.max(1, v.z); api2.toss(u2, v, vx, vy, 160 * T0 - z / T0); v._imp = Math.sqrt(75 * 75 + 640 * z); }); } // (flat and hard; _imp: he comes down no harder than he did)
    });
  };

  // Pit Fiend: smouldering, and at T3 a fear aura that makes nearby foes falter (weaker swings)
  PS.pit_fiend = {
    onStart(api, u) { u._pfT = 0; },
    onTick(api, u, dt) {
      if (G.PitFight) G.PitFight.tick(api, u, dt); // (mace, claw and fire by turns: js/eight/demons.js)
      if (!G.still(u) && api.R() < dt * 6) api.FX.fireBit(u.x + (api.R() - 0.5) * u.rad * 2, u.y - (u.alt || 0) - api.R() * u.spr.h * 0.8, 0, 1);
      u._pfT -= dt; if (u._pfT > 0 || (u.tier || 1) < 3) return; u._pfT = 1;
      for (const v of api.enemies(u)) if (api.gap(u, v) < 46 + v.rad && !v.stunImm) { v.buffs.push({ k: 'atk', v: 0.85, t: 1.1 }); if (api.R() < 0.15) api.text(v.x, headY(v) - 6, 'afraid', '#c070ff', 0.6); }
    },
    onHit(api, u, t) { if (t && u.def.ranged && !u.meleeMode && api.dist(u, t) > 40) fireBurst(api, u, t.x, t.y, 15, u.atk * 0.3, t); },
  };
  AB.pit_inferno = (api, u, t, tier) => {
    if (!t || !t.alive) return;
    if (u.meleeMode || api.dist(u, t) < 44) { // the mace slam: flame bursts out all around it
      api.S.play('roar'); u.swing = 0.5;
      api.explode(u.x + u.face * 12, u.y, tier >= 2 ? 46 : 38, u.atk * u.ap * 2, u, { ignite: 1, crater: true, knock: tier >= 2 ? 90 : 60, type: 'fire',
        onHit: (api2, v) => { if (tier >= 2 && v.alive && !v.stunImm) api2.stun(v, 0.8); } });
      return;
    }
    const big = tier >= 2 ? 42 : 34, held = (s) => (api.castPt(u).drawn ? { hold: s } : {}); api.S.play('roar'); if (G.PitFight) G.PitFight.call(u, tier); // (held: seen, each ball stays in his hand while he heaves it; it lands when it always did)
    api.shoot(u, t, { ...held(0.31), kind: 'fireball', dmg: u.atk * u.ap * 2.5, aoe: big, ignite: 1, crater: true, speed: 160, arc: 14, aim: { x: t.x, y: t.y }, type: 'fire' });
    if (tier >= 3) { let once = false; api.channel(u, 0.5, (api2, u2, dt, el) => { if (once || el < 0.4) return; once = true; const v = t.alive ? t : api2.nearest(u2, api2.enemies(u2)); if (v) api2.shoot(u2, v, { ...held(0.63 - el), kind: 'fireball', dmg: u2.atk * u2.ap * 2, aoe: 30, ignite: 1, speed: 170, arc: 12, aim: { x: v.x, y: v.y }, type: 'fire' }); }); }
  };

  // ---- their art ----
  const PX1 = 1 / K; // draw these three in plain pixels: 1 unit = 1 pixel

  // bat wing from the shoulder root: an arm bone to the wrist, three finger bones fanning back from it and a scalloped
  // membrane between them (lit nearest the leading edge). a0: the arm bone's direction, L: span, fan: finger spread
  function batWing(P, rx, ry, a0, L, fan, C, o = {}) {
    const wx = rx + Math.cos(a0) * L * 0.42, wy = ry + Math.sin(a0) * L * 0.42;
    const fa = [a0 + 0.42 * fan, a0 - 0.18 * fan, a0 - 0.8 * fan], fl = [0.66, 0.62, 0.5];
    const tips = fa.map((a, i) => [wx + Math.cos(a) * L * fl[i], wy + Math.sin(a) * L * fl[i]]);
    const base = [rx + (o.bx != null ? o.bx : -2), ry + (o.by != null ? o.by : 10)];
    const sc = (a, b, s) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; return [mx + (wx - mx) * s, my + (wy - my) * s]; };
    const s01 = sc(tips[0], tips[1], o.torn ? 0.3 : 0.2), s12 = sc(tips[1], tips[2], o.torn ? 0.32 : 0.22), s2b = sc(tips[2], base, 0.16);
    P.p([[rx, ry], [wx, wy], tips[2], s2b, base], C.mem[0]);
    P.p([[wx, wy], tips[1], s12, tips[2]], C.mem[1]);
    P.p([[wx, wy], tips[0], s01, tips[1]], C.mem[2]);
    if (o.torn) { P.p([[tips[1][0] * 0.8 + s12[0] * 0.2, tips[1][1] * 0.8 + s12[1] * 0.2], [s12[0], s12[1] + 1.2], [tips[2][0] * 0.7 + s12[0] * 0.3, tips[2][1] * 0.7 + s12[1] * 0.3]], C.mem[0]); }
    // veins in the membrane
    for (const tp of tips) P.l(wx + (tp[0] - wx) * 0.2, wy + (tp[1] - wy) * 0.2, wx + (tp[0] - wx) * 0.85, wy + (tp[1] - wy) * 0.85, 0.5, C.vein || C.mem[0]);
    // bones: the arm, then the fingers (tapering), a thumb claw at the wrist
    P.l(rx, ry, wx, wy, o.bw || 2.4, C.bone[0]); P.l(rx, ry - 0.5, wx, wy - 0.6, (o.bw || 2.4) * 0.4, C.bone[1]);
    tips.forEach((tp, i) => { P.l(wx, wy, (wx + tp[0]) / 2, (wy + tp[1]) / 2, 1.5 - i * 0.15, C.bone[0]); P.l((wx + tp[0]) / 2, (wy + tp[1]) / 2, tp[0], tp[1], 1, C.bone[0]); });
    P.e(wx, wy, 1.5, 1.5, C.bone[0]); P.px(wx - 0.4, wy - 0.8, C.bone[1]);
    const ca = a0 + 1.2; P.l(wx, wy, wx + Math.cos(ca) * 3, wy + Math.sin(ca) * 3 - 1, 0.9, C.claw || '#d8c8a8');
    return { wx, wy, tips };
  }
  // a digitigrade (goat-like) leg: thigh forward to the knee, shin back to the hock, a long foot down to the claws.
  // s: stride (-1 back .. +1 forward), sz: scale
  function devilLeg(P, hx, hy, gy, s, sz, col, dk, claw, Fg, gx) { // (Fg: a step of a walk, js/gait.js, its foot standing at gx)
    if (Fg) { const B = A.beastKit(P, P.g), H = gy - hy, x = gx + Fg.x, D = G.Gait.digi(Fg, [hx, hy], gx, gy - 0.8, [-2.6 * sz, -H * 0.25], H * 0.46, H * 0.42, 1), [kx, ky] = D.kn, [ax, ay] = D.hk, [fx, fy] = G.Gait.ankle(Fg, x, gy + Fg.y - 0.8, x + 3 * sz, x - 1 * sz, gy + Fg.y);
      B.seg([hx, hy], [kx, ky], 2.9 * sz, 1.9 * sz, col, true); B.vol(hx - 0.3 * sz, hy + 1.8 * sz, 3 * sz, 4 * sz, -0.3, col, { lo: -0.28, hi: 0.18 }); B.seg([kx, ky], [ax, ay], 1.8 * sz, 1.1 * sz, col, true); B.vol(kx + (ax - kx) * 0.3, ky + (ay - ky) * 0.3, 1.4 * sz, 2.1 * sz, 0.5, col, { lo: -0.2, hi: 0.14 }); B.seg([ax, ay], [fx, fy], 1.1 * sz, 1.1 * sz, col, true); B.fold([kx, ky], [hx, hy], [ax, ay], 1.5 * sz, dk, 0.7 * sz); P.p([[ax - 0.6 * sz, ay - 0.8 * sz], [ax - 2.6 * sz, ay - 1.6 * sz], [ax - 0.4 * sz, ay + 0.8 * sz]], dk);
      G.Gait.put(P.g, Fg, x + 3 * sz, x - 1 * sz, gy, () => { P.e(x + 1.2 * sz, gy - 0.8, 2.5 * sz, 1.15 * sz, dk); P.e(x + 0.8 * sz, gy - 0.8 - 0.3 * sz, 2 * sz, 0.8 * sz, col); for (let i = 0; i < 3; i++) P.l(x + (1.8 + i * 0.7) * sz, gy - 0.8 + (0.1 + i * 0.1) * sz, x + (2.9 + i * 0.6) * sz, gy - 0.8 + 0.8 * sz, 0.7 * sz, claw); });
      return { kx, ky, ax, ay, fx, fy }; }
    const kx = hx + (3 + s * 4) * sz, ky = hy + (gy - hy) * 0.38, ax = hx + (-1 + s * 5.5) * sz, ay = hy + (gy - hy) * 0.74, fx = hx + (1.5 + s * 6.5) * sz, fy = gy - 0.8;
    const B = A.beastKit(P, P.g); // haunch, thigh, a lean shin to the high hock, a long clawed foot
    B.seg([hx, hy], [kx, ky], 2.9 * sz, 1.9 * sz, col, true); B.vol(hx - 0.3 * sz, hy + 1.8 * sz, 3 * sz, 4 * sz, -0.3, col, { lo: -0.28, hi: 0.18 }); B.seg([kx, ky], [ax, ay], 1.8 * sz, 1.1 * sz, col, true); B.vol(kx - 0.9 * sz, ky + 1.6 * sz, 1.4 * sz, 2.1 * sz, 0.5, col, { lo: -0.2, hi: 0.14 }); B.seg([ax, ay], [fx, fy], 1.1 * sz, 1.1 * sz, col, true);
    B.fold([kx, ky], [hx, hy], [ax, ay], 1.5 * sz, dk, 0.7 * sz); P.p([[ax - 0.6 * sz, ay - 0.8 * sz], [ax - 2.6 * sz, ay - 1.6 * sz], [ax - 0.4 * sz, ay + 0.8 * sz]], dk); // hock spur
    P.e(fx + 1.2 * sz, fy, 2.5 * sz, 1.15 * sz, dk); P.e(fx + 0.8 * sz, fy - 0.3 * sz, 2 * sz, 0.8 * sz, col); for (let i = 0; i < 3; i++) P.l(fx + (1.8 + i * 0.7) * sz, fy + (0.1 + i * 0.1) * sz, fx + (2.9 + i * 0.6) * sz, fy + 0.8 * sz, 0.7 * sz, claw);
    return { kx, ky, ax, ay, fx, fy };
  }
  // a pointed devil tail: a curving whip ending in a barbed spade
  function devilTail(P, x0, y0, sway, col, tip, len = 1) {
    const pts = curve(x0, y0, x0 - 12 * len, y0 + 4 + sway * 2, x0 - 18 * len, y0 - 6 * len + sway * 3, 10);
    pts.forEach(([x, y], i) => P.e(x, y, 1.8 - i * 0.11, 1.8 - i * 0.11, col));
    const [ex, ey] = pts[pts.length - 1], [px2, py2] = pts[pts.length - 2], a = Math.atan2(ey - py2, ex - px2);
    P.p([[ex - Math.sin(a) * 2.6, ey + Math.cos(a) * 2.6], [ex + Math.cos(a) * 4.4, ey + Math.sin(a) * 4.4], [ex + Math.sin(a) * 2.6, ey - Math.cos(a) * 2.6], [ex + Math.cos(a) * 0.6, ey + Math.sin(a) * 0.6]], tip);
    return [ex, ey];
  }

  // HORNED DEVIL: T1 a tan, sandy-skinned devil, loincloth, iron pitchfork · T2 spiked iron pauldron and bracers, skull belt, barbed fork,
  // bigger horns · T3 obsidian plate with molten runes, great ram horns, a burning fork, a flaming tail spade
  function hornedDevil(pose, tier) {
    const [c, g, P] = mk(78, 68, PX1); P.g = g; const B = A.beastKit(P, g);
    const ph = pose.walk || 0, atk = pose.atk || 0, shoot = !!pose.shoot, sw = Math.sin(ph * Math.PI / 2), GA = G.Gait && G.Gait.two(pose, { k: c._k, A: 9.6, up: 4.4, leg: 16, bob: 1.8, n: 2.4, f: 1.4, L: 5.6, fc: 1.2, kind: 'claw' }), bob = GA ? GA.bob - 0.8 : Math.abs(Math.cos(ph * Math.PI / 2)) * 0.8;
    const S = ['#5a3218', '#a5753f', '#dbb27c'], BEL = '#6e4422', HN = tier >= 3 ? ['#2c2536', '#76698a'] : ['#3c2c2e', '#94806f'];
    const IR = ['#2c2830', '#5a5664', '#a4a0ae'], OB = ['#141016', '#2e2630', '#4c4250'], MOLT = ['#ff6a1a', '#ffd040'];
    const WC = { mem: ['#33191d', '#512a28', '#734236'], bone: ['#33201c', '#a5753f'], vein: '#1c0e14', claw: '#e2d2b0' };
    const cx = 38, by = 65, hipY = by - 17 - bob, shY = by - 29 - bob;
    const lean = atk === 2 ? 2 : atk === 1 ? -1.5 : 0;
    const glows = [];
    // wings behind everything (half-spread; they flare when it swings)
    const flare = atk === 1 ? -0.18 : atk === 2 ? 0.12 : shoot ? -0.1 : sw * 0.06;
    A.part(g, 'wingF', { root: [cx - 2 + lean, shY], out: 0.65 }); batWing(P, cx - 2 + lean, shY, -1.75 + flare, 28, 0.95, { mem: ['#26141b', '#3a2024', '#4e2f2e'], bone: ['#1e1014', '#6e5640'], vein: '#160c14', claw: WC.claw }, { by: 8, torn: tier >= 3 }); // far wing
    A.part(g, 'wingN', { root: [cx - 4 + lean, shY + 2], out: 0.65, z: 0.35 }); batWing(P, cx - 4 + lean, shY + 2, -2.3 + flare * 1.2, 32, 1.05, { mem: ['#33191d', '#512a28', '#734236'], bone: ['#33201c', '#a5753f'], vein: '#1c0e14', claw: WC.claw }, { by: 10, torn: tier >= 3 }); // near wing
    // tail (behind the legs)
    A.part(g, 'tail'); const tip = devilTail(P, cx - 3, hipY + 2, sw, S[0], tier >= 3 ? '#2e2630' : S[0], 1.05);
    if (tier >= 3) glows.push((Q) => { Q.e(tip[0] + 1, tip[1], 1.6, 1.6, MOLT[0]); Q.px(tip[0] + 1, tip[1] - 1, MOLT[1]); });
    // far leg, far arm
    A.part(g, 'legF'); devilLeg(P, cx - 2 + lean * 0.3, hipY, by, -sw * 0.9, 1, SH(S[0], -0.05), '#2a0608', '#e2d2b0', GA && GA.f, cx + 1.4);
    const FS = [cx + 4.6 + lean, shY + 2.4]; // (the far shoulder: at the front edge of the chest, behind it and the face)
    let FH;
    if (shoot) FH = [cx + 9.4 + lean, shY + 11.4]; // holds the fork out ahead while the near hand throws
    else if (atk === 1) FH = [cx + 11 + lean, shY + 6]; else if (atk === 2) FH = [cx + 5 + lean, shY + 10.6]; else FH = [cx + 8.4 - sw + lean, shY + 11.4];
    { A.part(g, 'armF'); const m = [(FS[0] + FH[0]) / 2 - 1, (FS[1] + FH[1]) / 2], cc = SH(S[1], -0.35); B.seg(FS, m, 2.1, 1.6, cc, false); B.seg(m, FH, 1.6, 1.2, cc, false); } P.e(FH[0], FH[1], 1.5, 1.5, S[0]);
    // the pitchfork: shaft from the butt through the grip to three tines
    const fork = (gx, gy, a, back, len) => {
      const ux = Math.cos(a), uy = Math.sin(a), bx = gx - ux * back, byy = gy - uy * back, tx = gx + ux * (len - back), ty = gy + uy * (len - back);
      P.l(bx, byy, tx, ty, 1.4, tier >= 3 ? OB[1] : '#3e2a1e'); P.l(bx - uy * 0.4, byy + ux * 0.4 - 0.3, tx - uy * 0.4, ty + ux * 0.4 - 0.3, 0.5, tier >= 3 ? OB[2] : '#6a4a30');
      const nx = -uy, ny = ux, hx2 = tx, hy2 = ty, tc = tier >= 3 ? OB[2] : tier >= 2 ? IR[2] : IR[1];
      P.l(hx2 - nx * 3.4, hy2 - ny * 3.4, hx2 + nx * 3.4, hy2 + ny * 3.4, 1.4, tc); // crossbar
      for (const o of [-3.2, 0, 3.2]) { const sx = hx2 + nx * o, sy = hy2 + ny * o, L = o ? 6 : 7.5; P.l(sx, sy, sx + ux * L, sy + uy * L, 1.1, tc); P.px(sx + ux * L, sy + uy * L, tier >= 2 ? '#e8e8f0' : IR[2]);
        if (tier >= 2) P.l(sx + ux * (L - 2), sy + uy * (L - 2), sx + ux * (L - 2) - nx * Math.sign(o || 1) * 1.4 - ux * 1.2, sy + uy * (L - 2) - ny * Math.sign(o || 1) * 1.4 - uy * 1.2, 0.7, tc); }
      if (tier >= 3) glows.push((Q) => { for (const o of [-3.2, 0, 3.2]) { const sx = hx2 + nx * o, sy = hy2 + ny * o; Q.l(sx + ux * 2, sy + uy * 2, sx + ux * 6, sy + uy * 6, 0.9, MOLT[0]); Q.px(sx + ux * 6.6, sy + uy * 6.6, MOLT[1]); } });
    };
    A.part(g, 'weaponF'); if (shoot && !pose.unarmed) fork(FH[0], FH[1], -1.14, 9, 30); // upright beside it, leaning ahead of the face
    // body
    const torsoX = cx + lean;
    A.part(g, 'torso', { zs: 1.2 }); P.p([[torsoX - 6.5, shY - 1], [torsoX + 6.5, shY - 1], [torsoX + 5.5, shY + 6], [torsoX + 3.6, hipY + 1], [torsoX - 3.6, hipY + 1], [torsoX - 5.6, shY + 6]], S[0]);
    P.p([[torsoX - 5.6, shY - 0.4], [torsoX + 5.8, shY - 0.4], [torsoX + 4.6, shY + 6], [torsoX + 2.8, hipY], [torsoX - 2.8, hipY], [torsoX - 4.6, shY + 6]], S[1]);
    B.vol(torsoX, hipY - 3.4, 3.8, 4.6, 0, S[1], { lo: -0.38, hi: 0.06 }); B.vol(torsoX - 0.4, shY + 2.6, 6.4, 4.6, 0, S[1], { lo: -0.38, hi: 0.1 }); B.vol(torsoX - 2.8, shY + 2.4, 2.9, 2.4, 0.1, S[1], { lo: -0.3, hi: 0.22 }); B.vol(torsoX + 2.6, shY + 2.4, 3.3, 2.6, -0.1, S[1], { lo: -0.34, hi: 0.36 }); // back, belly, slabs of chest
    for (let i = 0; i < 3; i++) { P.l(torsoX - 1.6, shY + 6.4 + i * 2.6, torsoX + 2.4, shY + 6.6 + i * 2.6, 0.7, BEL); P.px(torsoX + 0.6, shY + 5.6 + i * 2.6, SH(S[2], -0.1)); } // abs
    P.l(torsoX + 0.4, shY + 5.4, torsoX + 0.4, hipY - 0.6, 0.6, BEL);
    // loincloth / belt
    P.p([[torsoX - 4.4, hipY - 1.4], [torsoX + 4.4, hipY - 1.4], [torsoX + 3.6, hipY + 5.4], [torsoX + 1.2, hipY + 6.6], [torsoX - 1.4, hipY + 5], [torsoX - 4, hipY + 2]], tier >= 3 ? OB[0] : '#2e1a12');
    P.r(torsoX - 4.6, hipY - 2, 9.4, 1.6, tier >= 2 ? IR[0] : '#4a2e1c');
    if (tier >= 2) { P.e(torsoX + 0.6, hipY - 1.2, 1.6, 1.4, '#e8dcc0'); P.px(torsoX + 0.1, hipY - 1.4, '#2a1a14'); P.px(torsoX + 1.1, hipY - 1.4, '#2a1a14'); } // skull buckle
    if (tier >= 3) { // obsidian plate over chest with molten runes
      P.p([[torsoX - 5, shY + 0.4], [torsoX + 5.4, shY + 0.4], [torsoX + 4.4, shY + 6.4], [torsoX - 3.8, shY + 6.4]], OB[1]); P.p([[torsoX - 3.6, shY + 1], [torsoX + 4, shY + 1], [torsoX + 3.4, shY + 3.6], [torsoX - 2.8, shY + 3.6]], OB[2]);
      glows.push((Q) => { Q.l(torsoX - 1, shY + 2, torsoX + 1, shY + 5, 0.6, MOLT[0]); Q.l(torsoX + 1, shY + 5, torsoX + 3, shY + 2.4, 0.6, MOLT[0]); Q.px(torsoX + 1, shY + 5, MOLT[1]); });
    }
    // near leg
    A.part(g, 'legN'); devilLeg(P, cx + (GA ? 1 : 2) + lean * 0.3, hipY + 0.6, by, sw * 0.9, 1.05, S[1], S[0], '#e2d2b0', GA && GA.n, cx + 2.4);
    // head: brutish devil face, pointed ears, a fanged jaw, horns sweeping back
    const hx = torsoX + 3.4 + (atk === 2 ? 1 : 0), hy = shY - 4.6;
    A.part(g, 'neck'); P.e(hx - 0.4, hy + 3, 2.6, 2, S[0]); // thick neck
    A.part(g, 'head'); blob(P, hx, hy, 4.8, 5, S);
    P.p([[hx + 1.6, hy - 0.8], [hx + 7.4, hy + 0.8], [hx + 6.8, hy + 3.6], [hx + 1.6, hy + 4.2]], S[1]); P.l(hx + 2, hy - 0.4, hx + 7, hy + 0.8, 0.7, S[2]); // snout
    P.p([[hx + 1.4, hy + 3.4], [hx + 5.6, hy + 3.4], [hx + 4.6, hy + 5.4], [hx + 1.2, hy + 5.2]], S[0]); // jaw
    P.px(hx + 4.2, hy + 3.6, '#f0e8d8'); P.px(hx + 2.6, hy + 3.6, '#f0e8d8'); P.px(hx + 5.4, hy + 2.6, '#f0e8d8'); // fangs
    P.l(hx + 0.6, hy - 1.6, hx + 4.6, hy - 1, 0.9, S[0]); // heavy brow
    A.faceMarks(g, { r: 4.8, eyes: [[hx + 2.9, hy - 0.5, 1.5, 1, 0.1, '#ffe040']] });
    A.part(g, 'wingN', { root: [hx - 2.6, hy + 0.4], z: 0, zp: 3.6, out: 0.7, t: 0.7, mirror: true }); P.p([[hx - 3, hy - 0.4], [hx - 7, hy - 3.6], [hx - 3.6, hy + 1.4]], S[1]); P.px(hx - 5, hy - 1.6, S[0]); // pointed ear
    const hl = tier >= 3 ? 1.35 : tier >= 2 ? 1.15 : 0.9;
    A.part(g, 'wingN', { root: [hx - 1, hy - 3.2], z: 0, zp: 2.4, out: 0.45, t: 1.3, mirror: true }); horn(P, hx - 1, hy - 3.2, -0.55, -0.85, 10 * hl, 1.7 * hl, HN[1], HN[0]);
    A.part(g, 'horn', { z: 0, zp: 2 }); if (tier >= 3) horn(P, hx + 1.4, hy - 3.4, -0.2, -1, 7, 1.3, HN[1], HN[0]); // a second, upswept pair
    glows.push((Q) => { Q.px(hx + 2.4, hy - 0.4, '#ffe040'); Q.px(hx + 3.4, hy - 0.4, '#ffb020'); });
    // near shoulder armour (on the middle of the chest, clear of the jaw)
    const NS = [torsoX + 0.2, shY + 2.8];
    // near arm + the pitchfork (or a fireball in the throwing hand)
    let NE, NH, fa = -1.35;
    if (shoot) { NE = [NS[0] + 6, NS[1] + 2.2]; NH = [NS[0] + 12.6, NS[1] - 0.6]; }
    else if (atk === 1) { NE = [NS[0] - 2, NS[1] + 5]; NH = [NS[0] + 2.6, NS[1] + 7.8]; fa = -0.22; }
    else if (atk === 2) { NE = [NS[0] + 6.4, NS[1] + 2.8]; NH = [NS[0] + 13.4, NS[1] + 2.2]; fa = -0.06; }
    else { NE = [NS[0] + 3.2, NS[1] + 5.6]; NH = [NS[0] + 9 + sw * 0.6, NS[1] + 8]; fa = -1.38 + sw * 0.05; }
    A.part(g, 'weaponN'); if (!shoot && !pose.unarmed) fork(NH[0], NH[1], fa, atk ? 12 : 9, 32);
    A.part(g, 'armN'); B.cap(NS, NE, 2.9, 2.4, '#24060a'); B.cap(NE, NH, 2.4, 2, '#24060a'); B.seg(NS, NE, 2.3, 1.8, S[1], true); B.vol((NS[0] + NE[0]) / 2, (NS[1] + NE[1]) / 2, 2.1, 1.8, 0.4, S[1], { lo: -0.2, hi: 0.3 }); B.seg(NE, NH, 1.8, 1.3, S[1], true); P.e(NH[0], NH[1], 1.9, 1.8, S[0]); P.e(NH[0] - 0.3, NH[1] - 0.3, 1.4, 1.3, S[1]); B.vol(NS[0] - 0.4, NS[1] - 0.2, 2.8, 2.6, 0, S[1], { lo: -0.36, hi: 0.32 });
    if (tier >= 2) { const bc = tier >= 3 ? OB[1] : IR[1]; P.l(NE[0] + (NH[0] - NE[0]) * 0.3, NE[1] + (NH[1] - NE[1]) * 0.3, NE[0] + (NH[0] - NE[0]) * 0.75, NE[1] + (NH[1] - NE[1]) * 0.75, 3.2, bc); // bracer
      P.e(NS[0] - 1.4, NS[1] + 0.6, 3.4, 2.4, tier >= 3 ? OB[0] : IR[0]); P.e(NS[0] - 1.8, NS[1], 2.4, 1.3, tier >= 3 ? OB[2] : IR[1]); // pauldron, low on the shoulder (clear of the jaw)
      for (let i = 0; i < 2; i++) P.p([[NS[0] - 4.2 + i * 2.4, NS[1] - 1], [NS[0] - 3.8 + i * 2.4, NS[1] - 4.4], [NS[0] - 2.8 + i * 2.4, NS[1] - 1]], tier >= 3 ? OB[2] : IR[2]); }
    for (let i = 0; i < 3; i++) P.px(NH[0] + 1 + i * 0.5, NH[1] + 1 - i, '#e2d2b0'); // claws
    if (shoot) glows.push((Q) => { Q.e(NH[0] + 3, NH[1] - 1, 3, 3, '#ff6a1a'); Q.e(NH[0] + 3, NH[1] - 1.4, 2, 2, '#ffb030'); Q.e(NH[0] + 3.4, NH[1] - 1.6, 1, 1, '#fff2b0'); });
    fin(c, g, 431 + ph * 7 + (atk || 0) * 3 + tier * 17 + (shoot ? 5 : 0));
    if (glows.length) glow(c, (Q) => glows.forEach((f) => f(Q)));
    const dL = (hx0, hy0, s0, sz) => [[hx0, hy0], [hx0 + (3 + s0 * 4) * sz, hy0 + (by - hy0) * 0.38], [hx0 + (1.5 + s0 * 6.5) * sz, by - 1.2]];
    const [fhB, fkB, ffB] = dL(cx - 2 + lean * 0.3, hipY, -sw * 0.9, 1), [fhF, fkF, ffF] = dL(cx + 2 + lean * 0.3, hipY + 0.6, sw * 0.9, 1.05);
    return withJ(frame(c, cx, by, 34, hx + 1, hy, 5.4), c, cx, by, { neck: [torsoX + 2.4, shY - 0.6], pelvis: [torsoX, hipY], head: [hx + 0.6, hy + 0.6], hr: 5, tw: 5.6, aw: 1.5, lw: 2,
      shF: NS, elF: NE, haF: NH, shB: FS, elB: [(FS[0] + FH[0]) / 2 - 1, (FS[1] + FH[1]) / 2], haB: FH, hipF: fhF, knF: fkF, ftF: ffF, hipB: fhB, knB: fkB, ftB: ffB,
      wpn: !shoot && !pose.unarmed ? { at: NH, dir: [Math.cos(fa), Math.sin(fa)], w: 1 } : undefined });
  }

  // GLABREZU: a hulking dog-headed demon with two huge pincer arms and two small clawed hands at its chest.
  // T1 bare purple-brown hide · T2 bone spikes and chained rings on the pincers, bigger horns, a chain loincloth ·
  // T3 a plated carapace with glowing runes, a crown of horns, burning eyes
  function glabrezu(pose, tier) {
    const [c, g, P] = mk(92, 78, PX1); P.g = g; const B = A.beastKit(P, g);
    const ph = pose.walk || 0, atk = pose.atk || 0, sw = Math.sin(ph * Math.PI / 2), GA = G.Gait && G.Gait.two(pose, { k: c._k, A: 10, up: 4.6, leg: 16, bob: 2, n: 1.4, f: 0, L: 9.6, fc: 1.6, kind: 'claw' }), bob = GA ? GA.bob - 1.2 : Math.abs(Math.cos(ph * Math.PI / 2)) * 1;
    const S = ['#3a1c26', '#6a3640', '#9a5e62'], CH = ['#1e1a2a', '#3a3450', '#5e5878', '#c8c0d4'], HN = ['#4a3a34', '#d4c4a4'];
    const BN = '#e4d8bc', RUNE = ['#c050ff', '#f0b0ff'], glows = [];
    const cx = 38, by = 75, hipY = by - 18 - bob, shY = by - 36 - bob;
    const lean = atk === 2 ? 3 : atk === 1 ? -2 : 0, tx = cx + lean;
    // a claw: upper arm (hide) + chitin forearm + a crab pincer: a swollen palm, a fixed finger and a hinged one that opens by
    // `open` (0 shut .. 1 wide), both curving to pale points
    const pincer = (sx, sy, ex, ey, wx, wy, a, open, sz, far) => {
      const C = far ? CH.map((q) => SH(q, -0.22)) : CH;
      const uc = far ? SH(S[1], -0.36) : S[1], OL = '#170a10'; A.part(g, null); if (!far) { B.cap([sx, sy], [ex, ey], 4.4 * sz, 3.6 * sz, OL); B.cap([ex, ey], [wx, wy], 3.6 * sz, 3.4 * sz, OL); }
      A.part(g, far ? 'armF' : 'armN', { zs: 0.85 }); B.seg([sx, sy], [ex, ey], 3.6 * sz, 2.7 * sz, uc, !far); B.vol((sx + ex) / 2, (sy + ey) / 2 - 0.5, 3.4 * sz, 2.9 * sz, 0.5, uc, { lo: -0.26, hi: far ? 0 : 0.28 }); // upper arm: hide over muscle
      B.seg([ex, ey], [wx, wy], 2.7 * sz, 2.5 * sz, C[1], !far); B.vol(ex, ey, 2.9 * sz, 2.8 * sz, 0, C[1], { lo: -0.4, hi: 0.3 }); P.p([[ex - 1.4 * sz, ey + 1.4 * sz], [ex - 3.6 * sz, ey + 3 * sz], [ex + 0.4 * sz, ey + 2.6 * sz]], C[2]); // a chitin elbow with its spur, the plated forearm
      const ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, pc = [wx + ux * 5 * sz, wy + uy * 5 * sz];
      B.er(pc[0], pc[1], 6.7 * sz, 5.1 * sz, a, '#120c16'); B.vol(pc[0], pc[1], 6 * sz, 4.5 * sz, a, C[1], { lo: -0.42, hi: far ? 0.1 : 0.24 }); B.arc(pc[0] + ux * 1.4, pc[1] + uy * 1.4, 3 * sz, 3.6 * sz, a, -1.2, 1.2, C[0], 0.8); for (let q = 0; q < 3; q++) P.px(pc[0] - ux * (1 + q * 1.4) - nx * 2.6 * sz, pc[1] - uy * (1 + q * 1.4) - ny * 2.6 * sz, C[3]); // the swollen palm
      const finger = (side, ang, L) => { // a tapering, inward-curving finger from the palm's tip
        const ca = a + side * ang, p0 = [pc[0] + ux * 4.4 * sz + nx * side * 1.6 * sz, pc[1] + uy * 4.4 * sz + ny * side * 1.6 * sz];
        let x = p0[0], y = p0[1], w = 3.4 * sz;
        for (let i = 0; i < 6; i++) { const aa = ca - side * i * 0.16, nx2 = x + Math.cos(aa) * L / 6, ny2 = y + Math.sin(aa) * L / 6; P.l(x, y, nx2, ny2, w, i > 3 ? C[3] : C[side > 0 ? 1 : 2]); x = nx2; y = ny2; w *= 0.8; }
        P.px(x, y, BN); return [x, y]; };
      const ang = 0.08 + open * 0.6;
      if (open > 0.15) { const g0 = [pc[0] + ux * 4.6 * sz, pc[1] + uy * 4.6 * sz], gl = 8 * sz; // the dark mouth of the claw between its fingers
        P.p([g0, [g0[0] + Math.cos(a + ang * 0.85) * gl, g0[1] + Math.sin(a + ang * 0.85) * gl], [g0[0] + Math.cos(a - ang * 0.45) * gl, g0[1] + Math.sin(a - ang * 0.45) * gl]], '#120e18'); }
      const f1 = finger(-1, ang * 0.5, 10 * sz); // the fixed finger
      const f2 = finger(1, ang, 11 * sz); // the hinged one (on top)
      for (let i = 1; i <= 2; i++) { P.px(pc[0] + ux * (5 + i * 2.2) * sz + nx * 0.9, pc[1] + uy * (5 + i * 2.2) * sz + ny * 0.9, BN); } // serrations on the inner edge
      if (tier >= 2) { const rx = ex + (wx - ex) * 0.5, ry = ey + (wy - ey) * 0.5; P.e(rx, ry, 3.2 * sz, 2.6 * sz, '#3c3c46'); P.e(rx, ry - 0.7, 2.2 * sz, 1.2 * sz, '#8a8a96'); // a chained iron ring
        if (!far) for (let i = 0; i < 2; i++) P.p([[ex - 1.6 + i * 3, ey - 2], [ex - 0.6 + i * 3, ey - 6.4 * sz], [ex + 0.6 + i * 3, ey - 2]], BN); } // bone spikes at the elbow (the far elbow is behind the chest)
      if (tier >= 3) glows.push((Q) => { Q.px(pc[0] - 1, pc[1] - 1, RUNE[0]); Q.px(pc[0] + 1.6, pc[1], RUNE[0]); Q.px(pc[0], pc[1] + 1, RUNE[1]); });
    };
    // far pincer (behind the body)
    const fOpen = atk === 1 ? 1 : atk === 2 ? 0.6 : 0.8 + sw * 0.1; // claws held open (they read as claws)
    // held forward like the near one, a little higher and behind it (the far side of the body): the upper arm runs down and
    // forward from the shoulder behind the chest, the elbow kinks low, and the forearm rises out under the jaw so the claw reaches
    // toward the enemy beside the head; it swings against the stride and thrusts forward past the snout on the strike
    const FS = [tx + 8, shY + 3]; // (at the front edge of the chest, behind it and the face)
    const [FE, FW, Fa] = atk === 1 ? [[tx + 13, shY + 10], [tx + 20, shY + 9], -0.16] : atk === 2 ? [[tx + 14, shY + 6.4], [tx + 23, shY + 2.6], -0.08]
      : [[tx + 11 - sw * 0.8, shY + 8.4 + sw * 0.4], [tx + 18 - sw * 1.2, shY + 4.4 + sw * 0.5], -0.14 + sw * 0.05];
    pincer(FS[0], FS[1], FE[0], FE[1], FW[0], FW[1], Fa, fOpen, 0.9, true);
    // far leg
    const leg = (x, s, col, dk) => { const nr = col === S[1], cl = nr ? S[1] : SH(S[1], -0.36), Fg = GA && (nr ? GA.n : GA.f), fX = Fg && cx + Fg.X, hp = [Fg ? cx + (nr ? 2 : -2) : x, hipY], an = Fg ? G.Gait.ankle(Fg, fX - 1.4, by - 3.6 + Fg.y, fX + 4.4, fX - 2.6, by + Fg.y) : [x - 0.4 + s * 6, by - 3.4], kn = Fg ? G.Gait.knee(hp[0], hp[1], an[0], an[1], 8.6, 7.6, 1) : [x + 2.4 + s * 4, hipY + 8], ft = Fg ? [fX, by - 1.2] : [x + 1 + s * 6, by - 1.2]; if (nr) { B.cap(hp, kn, 5.2, 4, '#170a10'); B.cap(kn, an, 4, 3, '#170a10'); }
      B.seg(hp, kn, 4.4, 3.2, cl, nr); B.vol(hp[0] - 0.2, hipY + 2.6, 4.6, 5.2, -0.2, cl, { lo: -0.3, hi: nr ? 0.18 : 0 }); B.seg(kn, an, 3.1, 2.1, cl, nr); B.vol(kn[0] - 1.2, kn[1] + 2.6, 2.4, 3, 0.3, cl, { lo: -0.24, hi: nr ? 0.16 : 0 }); if (nr) B.fold(kn, hp, an, 2.6, dk, 1);
      G.Gait.put(g, Fg, fX + 4.4, fX - 2.6, by, () => { B.er(ft[0] + 1.4, ft[1], 4.6, 2, 0, dk); B.er(ft[0] + 0.8, ft[1] - 0.6, 3.8, 1.4, 0, cl); for (let i = 0; i < 3; i++) P.l(ft[0] + 3 + i * 1.3, ft[1] - 0.2 + i * 0.2, ft[0] + 4.8 + i * 1.1, ft[1] + 1, 1, BN); }); };
    A.part(g, 'legF'); leg(cx - 4, -sw, SH(S[0], -0.05), '#1c0c12');
    // the hulking body: a high hunch of shoulders, a pot belly
    A.part(g, 'torso', { zs: 1.1 }); P.p([[tx - 11, shY + 2], [tx - 6, shY - 5], [tx + 6, shY - 6], [tx + 11, shY + 1], [tx + 10, shY + 12], [tx + 7, hipY + 2], [tx - 7, hipY + 2], [tx - 10, shY + 12]], S[0]);
    P.p([[tx - 9.6, shY + 2], [tx - 5, shY - 4], [tx + 5.6, shY - 5], [tx + 9.6, shY + 1.4], [tx + 8.6, shY + 11], [tx + 6, hipY + 1], [tx - 6, hipY + 1], [tx - 8.6, shY + 11]], S[1]);
    B.vol(tx + 0.4, hipY - 5, 8.4, 8, 0, S[1], { lo: -0.36, hi: 0.08 }); B.vol(tx - 0.6, shY + 4, 10.4, 9, 0.05, S[1], { lo: -0.36, hi: 0.1 }); B.vol(tx - 3.4, shY - 0.6, 7, 4.8, -0.3, S[1], { lo: -0.26, hi: 0.26 }); // the pot belly, a barrel of a chest, the hunch
    B.vol(tx + 4.4, shY + 4.6, 4.8, 3.8, 0.1, S[1], { lo: -0.36, hi: 0.3 }); B.vol(tx + 3, hipY - 5.4, 5.4, 4.8, 0, S[2], { lo: -0.3, hi: 0.16 }); // pectoral, the paler belly hanging forward
    for (let i = 0; i < 2; i++) B.arc(tx + 2.6, hipY - 7.4 + i * 3, 5, 2.4, 0, 0.5, 2.7, S[0], 0.8); { const R = A.rng(777); for (let i = 0; i < 18; i++) { const x = tx - 9 + R() * 11, y = shY - 2 + R() * 16; P.px(x, y, i % 3 ? S[0] : S[2]); } for (let i = 0; i < 4; i++) P.p([[tx - 9 + i * 2.6, shY - 1.4 - i * 1.1], [tx - 10.6 + i * 2.6, shY - 5 - i * 1.1], [tx - 6.6 + i * 2.6, shY - 2.6 - i * 1.1]], S[0]); } // folds, mottled hide, hackles
    if (tier >= 3) { P.p([[tx - 8, shY - 1], [tx + 2, shY - 5], [tx + 8, shY - 2], [tx + 3, shY + 4], [tx - 6, shY + 5]], CH[0]); P.p([[tx - 6, shY - 1], [tx + 2, shY - 3.6], [tx + 6, shY - 1.6], [tx + 2, shY + 2.4], [tx - 4.6, shY + 3]], CH[1]);
      glows.push((Q) => { Q.l(tx - 4, shY, tx - 1, shY + 2, 0.6, RUNE[0]); Q.l(tx + 1, shY - 1, tx + 3, shY + 1.6, 0.6, RUNE[0]); Q.px(tx - 1, shY + 2, RUNE[1]); }); }
    // loincloth (chains at T2+)
    P.p([[tx - 7, hipY - 1], [tx + 7, hipY - 1], [tx + 6, hipY + 6], [tx + 1, hipY + 8], [tx - 6, hipY + 5]], '#2a1a14');
    if (tier >= 2) for (let i = 0; i < 6; i++) P.e(tx - 6 + i * 2.4, hipY - 0.6 + (i % 2) * 0.4, 1.1, 0.8, i % 2 ? '#4a4a54' : '#8a8a96');
    // near leg
    A.part(g, 'legN'); leg(cx + 4, sw, S[1], '#2a1018');
    // head: a long-snouted dog-like head with horns, set low on the hunch
    const hx = tx + 8, hy = shY - 4 - (atk === 2 ? 1.4 : 0);
    // near pincer (in front)
    const nOpen = atk === 1 ? 1 : atk === 2 ? 0.6 : 0.85 + sw * 0.08;
    const NS = [tx - 1, shY + 3.4]; // (on the middle of the chest, clear of the jaw)
    const [NE, NW, Na] = atk === 1 ? [[tx - 5, shY - 7], [tx + 0.6, shY - 16.6], -1.0] : atk === 2 ? [[tx + 8, shY + 7.4], [tx + 18, shY + 8.4], 0.08] : [[tx + 5, shY + 10.4 + sw * 0.6], [tx + 13.4, shY + 12.4 + sw * 0.6], 0.1];
    const headOn = () => {
    A.part(g, 'head'); blob(P, hx, hy, 4.6, 4.2, S);
    P.p([[hx + 2, hy - 1.4], [hx + 9.4, hy + 0.6], [hx + 9.4, hy + 3], [hx + 2.4, hy + 3.4]], S[1]); P.l(hx + 2.4, hy - 1, hx + 9, hy + 0.6, 0.7, S[2]); // snout
    P.p([[hx + 2.4, hy + 3], [hx + 8.6, hy + 3.4], [hx + 7, hy + 5.6], [hx + 2, hy + 5]], S[0]); // jaw
    P.e(hx + 9.2, hy + 0.8, 0.9, 0.8, '#1a0c10'); // nose
    for (let i = 0; i < 4; i++) P.px(hx + 3 + i * 1.5, hy + 3.2, '#f0e8d8'); // teeth
    P.l(hx - 0.6, hy - 1.8, hx + 3.4, hy - 1.4, 0.9, S[0]); // brow
    const hl = tier >= 3 ? 1.3 : tier >= 2 ? 1.12 : 0.9;
    A.faceMarks(g, { r: 4.4, eyes: [[hx + 2.3, hy - 0.6, 1.4, 0.9, 0.1, '#ffd23a']] });
    A.part(g, 'wingN', { root: [hx - 1.4, hy - 3], z: 0, zp: 2.2, out: 0.45, t: 1.2, mirror: true }); horn(P, hx - 1.4, hy - 3, -0.4, -0.95, 9 * hl, 1.6 * hl, HN[1], HN[0]);
    A.part(g, 'horn', { z: 0, zp: 2.4 }); if (tier >= 3) { horn(P, hx + 1.4, hy - 3.6, 0.1, -1, 6, 1.2, HN[1], HN[0]); horn(P, hx - 3.4, hy - 1.4, -1, -0.5, 6, 1.1, HN[1], HN[0]); }
    glows.push((Q) => { const ec = tier >= 3 ? '#ff4a2a' : '#ffd23a'; Q.px(hx + 2.8, hy - 0.4, ec); Q.px(hx + 1.8, hy - 0.6, SH(ec, -0.2)); });
    };
    const armOn = () => {
    pincer(NS[0], NS[1], NE[0], NE[1], NW[0], NW[1], Na, nOpen, 1, false);
    };
    headOn(); armOn(); // (the arm toward you goes over everything; the far one, drawn first, stays behind body and face)
    // the two small arms, clawed hands held before the pot belly (beneath the great pincer arm)
    const sa = atk === 2 ? [[tx + 8, shY + 15], [tx + 13, shY + 13]] : atk === 1 ? [[tx + 7, shY + 15], [tx + 10, shY + 11]] : [[tx + 7, shY + 16], [tx + 11 + sw * 0.5, shY + 17]];
    A.part(g, 'armN', { z: 0.42, mirror: true }); P.l(tx + 3, shY + 12, sa[0][0], sa[0][1], 2.4, S[0]); P.l(sa[0][0], sa[0][1], sa[1][0], sa[1][1], 2, S[1]); P.l(tx + 3.4, shY + 11.4, sa[0][0], sa[0][1] - 0.8, 0.8, S[2]); P.e(sa[1][0], sa[1][1], 1.5, 1.4, S[1]);
    for (let i = 0; i < 3; i++) P.px(sa[1][0] + 1.2 + i * 0.5, sa[1][1] + 0.6 - i * 0.9, BN);
    const sb = [sa[0][0] - 2, sa[0][1] + 2.6], sh2 = [sa[1][0] - 1.6, sa[1][1] + 3.2]; // the second small arm, just below and behind the first
    P.l(tx + 2, shY + 14, sb[0], sb[1], 2.1, SH(S[0], -0.08)); P.l(sb[0], sb[1], sh2[0], sh2[1], 1.8, S[0]); P.e(sh2[0], sh2[1], 1.3, 1.2, S[0]); for (let i = 0; i < 3; i++) P.px(sh2[0] + 1 + i * 0.5, sh2[1] + 0.6 - i * 0.8, BN);
    fin(c, g, 777 + ph * 5 + (atk || 0) * 3 + tier * 19);
    if (glows.length) glow(c, (Q) => glows.forEach((f) => f(Q)));
    // the ragdoll's skeleton: the head low on the hunch, both great arms with their pincers held (wrist to claw tips), both legs
    const claw = (W, a, L, w) => [W[0], W[1], W[0] + Math.cos(a) * L, W[1] + Math.sin(a) * L, w];
    return withJ(frame(c, cx, by, 42, hx + 3, hy, 6.4), c, cx, by, { neck: [tx + 5, shY - 1], pelvis: [tx, hipY], head: [hx + 2, hy + 1], hr: 4.6, tw: 9, aw: 2.5, lw: 3,
      shF: NS, elF: NE, haF: NW, shB: FS, elB: FE, haB: FW, hipF: [cx + 4, hipY], knF: [cx + 6 + sw * 4, hipY + 8], ftF: [cx + 4 + sw * 6, by - 2], hipB: [cx - 4, hipY], knB: [cx - 2 - sw * 4, hipY + 8], ftB: [cx - 4 - sw * 6, by - 2],
      wpn: claw(NW, Na, 15, 5), wpnB: claw(FW, Fa, 13, 4.4) });
  }

  // PIT FIEND: a towering winged fiend with a scaled hide, curled horns, a barbed tail and a flaming mace.
  // T1 crimson hide, a crude iron mace · T2 black iron armour with gold trim, a spiked mace, larger horns ·
  // T3 hellforged plate with molten runes, a crown of fire, a mace head ablaze, wings edged in embers
  function pitFiend(pose, tier) {
    const [c, g, P] = mk(150, 134, PX1 * G.artScale('dm_pitfiend', tier)); P.g = g; const B = A.beastKit(P, g);
    const ph = pose.walk || 0, atk = pose.atk || 0, wing = pose.wing || 0, shoot = !!pose.shoot, sw = wing ? 0 : Math.sin(ph * Math.PI / 2);
    const GA = !wing && G.Gait && G.Gait.two(pose, { k: c._k, A: 16, up: 7, leg: 28, cad: 0.9, bob: 3, n: 5, f: 2, L: 10, fc: 2.2, z: 3, kind: 'claw' }), bob = GA ? GA.bob - 1.4 : wing ? (wing === 1 ? -1 : 1) : Math.abs(Math.cos(ph * Math.PI / 2)) * 1.2;
    const S = ['#3e0a0e', '#7a1a18', '#b83a2a', '#e0683e'], IR = ['#16121a', '#34303c', '#5c5868'], GOLD = ['#8a5a14', '#e0b040'], MOLT = ['#ff5a14', '#ffc040', '#fff0b0'];
    const HN = ['#2a1e1c', '#7a6a5a', '#cfc0a0'], glows = [];
    const cx = 74, by = 130, air = !!wing;
    const lean = atk === 1 ? -3 : atk === 2 ? 5 : air ? 3 : 1;
    const hipY = by - 30 - bob - (air ? 6 : 0), shY = by - 56 - bob - (air ? 6 : 0), tx = cx + lean;
    // wings: two pairs of great membranes from the shoulder blades (far one darker, behind)
    const wa = wing === 1 ? -1.75 : wing === 2 ? -2.75 : atk === 1 ? -1.95 : atk === 2 ? -2.4 : -2.2 + sw * 0.05;
    const WCf = { mem: ['#22060a', '#330b10', '#461416'], bone: ['#140406', '#5a2a24'], vein: '#1a0406', claw: '#d8c8a8' };
    const WCn = { mem: ['#3a0c10', '#561a18', '#74281e'], bone: ['#1c0606', '#8a4030'], vein: '#2c080a', claw: '#e8dcc0' };
    A.part(g, 'wingF', { root: [tx - 3, shY], out: air ? 0.95 : 0.6 }); batWing(P, tx - 3, shY, wa + 0.32, air ? 52 : 44, wing === 2 ? 0.8 : 1.0, WCf, { by: 16, bx: -4, bw: 3.2, torn: tier >= 2 }); // far wing, held higher so it shows
    // near wing (in front of the far one, behind the body)
    A.part(g, 'wingN', { root: [tx - 5, shY + 2], z: 0.35, out: air ? 0.95 : 0.6 }); const nW = batWing(P, tx - 5, shY + 2, wa - 0.12, air ? 60 : 50, wing === 2 ? 0.85 : 1.1, WCn, { by: 20, bx: -2, bw: 3.8, torn: tier >= 2 });
    if (tier >= 3) glows.push((Q) => { for (const tp of nW.tips) { Q.px(tp[0], tp[1], MOLT[0]); Q.px(tp[0] + 1, tp[1], MOLT[1]); } Q.px(nW.wx, nW.wy - 1, MOLT[0]); });
    // tail: thick and barbed, swinging behind
    A.part(g, 'tail'); const tip = devilTail(P, tx - 6, hipY + 3, sw + (air ? 1 : 0), S[0], tier >= 3 ? IR[1] : S[0], 1.7);
    // far leg
    const LJ = []; // (each leg's hip, knee and ankle, far leg first, for the ragdoll)
    const leg = (x, s, col, dk) => { const sz = 1.7;
      if (air) { const kx = x + 6, ky = hipY + 12, fx = x + 1, fy = hipY + 24; LJ.push([[x, hipY + 1], [kx, ky], [fx, fy]]); B.seg([x, hipY], [kx, ky], 5, 3.4, col, true); B.vol(x, hipY + 3, 5.2, 6.4, -0.3, col, { lo: -0.28, hi: 0.18 }); B.seg([kx, ky], [fx, fy], 3.2, 2, col, true); B.seg([fx, fy], [fx + 5, fy + 3], 2, 1.6, col, true); for (let i = 0; i < 3; i++) P.px(fx + 5 + i * 1.4, fy + 4, HN[2]); return; }
      const nr = x > tx, r = devilLeg(P, GA ? tx + (nr ? 1.6 : -1.6) : x, hipY, by, s, sz * 1.12, col, dk, HN[2], GA && (nr ? GA.n : GA.f), cx + (nr ? 5 : 2)); LJ.push([[x, hipY + 1], [r.kx, r.ky], [r.ax, r.ay]]);
      if (tier >= 2) { P.l(r.kx - 2, r.ky - 1, r.kx + 2, r.ky + 2, 3.4, IR[1]); P.px(r.kx, r.ky - 2.4, GOLD[1]); } }; // knee guard
    A.part(g, 'legF'); leg(tx - 3, -sw * 0.8, SH(S[0], -0.05), '#20060a');
    // far arm: the casting hand (fireball) when shooting; otherwise a clawed fist at its side
    const FS = [tx + 10, shY + 4]; // (at the front edge of the chest, behind it and the face)
    const FH = shoot ? [tx + 25, shY + 5] : atk === 1 ? [tx + 26, shY + 7] : atk === 2 ? [tx + 6, shY + 20] : air ? [tx + 21, shY + 14] : [tx + 18 - sw * 1.6, shY + 19];
    const FE = shoot || atk === 1 ? [tx + 16, shY + 11] : [(FS[0] + FH[0]) / 2 - 0.6, (FS[1] + FH[1]) / 2 + 2.6];
    { A.part(g, 'armF'); const cc = SH(S[1], -0.34); B.seg(FS, FE, 4.4, 3.3, cc, false); B.seg(FE, FH, 3.2, 2.3, cc, false); P.e(FH[0], FH[1], 3.2, 3.1, S[0]); P.e(FH[0] - 0.5, FH[1] - 0.5, 2.4, 2.3, cc); }
    // body: a broad, scaled chest over a narrower waist
    A.part(g, 'torso', { zs: 1.1 }); P.p([[tx - 15, shY + 1], [tx - 8, shY - 6], [tx + 8, shY - 6], [tx + 16, shY + 1], [tx + 13, shY + 14], [tx + 8, hipY + 1], [tx - 7, hipY + 1], [tx - 12, shY + 14]], S[0]);
    P.p([[tx - 13.6, shY + 1.2], [tx - 7.4, shY - 5], [tx + 7.4, shY - 5], [tx + 14.6, shY + 1.6], [tx + 11.6, shY + 13.6], [tx + 7, hipY], [tx - 6.4, hipY], [tx - 10.8, shY + 13.6]], S[1]);
    B.vol(tx, shY + 18, 8.6, 10, 0, S[1], { lo: -0.36, hi: 0.04 }); B.vol(tx - 0.4, shY + 5, 14, 10, 0, S[1], { lo: -0.36, hi: 0.08 }); B.vol(tx - 3, shY - 2.6, 9.4, 4.6, -0.12, S[1], { lo: -0.24, hi: 0.26 }); // belly, a vast barrel chest, the trapezius hump
    B.vol(tx - 5, shY + 5, 6, 5, 0.1, S[1], { lo: -0.32, hi: 0.22 }); B.vol(tx + 5.4, shY + 5, 7, 5.4, -0.1, S[1], { lo: -0.36, hi: 0.36 }); for (let i = 0; i < 9; i++) B.arc(tx - 9 + (i % 3) * 3.2, shY + 9 + ((i / 3) | 0) * 3.4, 1.8, 1.4, 0, 0.3, 2.8, S[0], 0.6); // pectorals; scales down the flank
    for (let r = 0; r < 4; r++) { const y = shY + 13.6 + r * 3.6, w = 8.6 - r * 0.8; P.p([[tx - w + 3, y], [tx + w + 2, y], [tx + w + 1.4, y + 3], [tx - w + 3.6, y + 3]], SH(S[1], -0.14 + r * 0.02)); P.l(tx - w + 3.4, y + 0.4, tx + w + 1.6, y + 0.4, 0.6, S[2]); } // banded belly plates
    // armour by tier
    if (tier >= 2) {
      const A0 = tier >= 3 ? '#1a1218' : IR[0], A1 = tier >= 3 ? '#3a2a30' : IR[1], A2 = tier >= 3 ? '#5a4a52' : IR[2];
      P.p([[tx - 11, shY], [tx - 3, shY - 3], [tx + 9, shY - 2], [tx + 13, shY + 3], [tx + 10, shY + 11], [tx + 1, shY + 13], [tx - 9, shY + 10]], A0); // a curved breastplate
      P.p([[tx - 9, shY + 1], [tx - 2, shY - 1.6], [tx + 8, shY - 0.6], [tx + 11, shY + 3.4], [tx + 8.4, shY + 9], [tx + 1, shY + 10.6], [tx - 7.4, shY + 8.4]], A1);
      P.e(tx + 5, shY + 2.6, 3.4, 2.2, A2); P.l(tx + 1, shY - 1, tx + 1, shY + 12, 0.8, A0); // lit plate, the central ridge
      P.l(tx - 10, shY + 0.4, tx - 3, shY - 2.4, 1, tier >= 3 ? MOLT[0] : GOLD[1]); P.l(tx - 3, shY - 2.4, tx + 12, shY + 2.6, 1, tier >= 3 ? MOLT[0] : GOLD[1]);
      P.e(tx + 1, shY + 5.4, 2.4, 2, A2); P.px(tx + 0.4, shY + 4.6, GOLD[1]); // a sigil boss
      P.r(tx - 7, hipY - 2, 14, 3, A0); P.r(tx - 7, hipY - 2, 14, 1, GOLD[1]);
      if (tier >= 3) glows.push((Q) => { Q.l(tx - 5, shY + 4, tx - 2, shY + 7, 0.7, MOLT[0]); Q.l(tx + 4, shY + 4, tx + 6, shY + 7, 0.7, MOLT[0]); Q.px(tx + 1, shY + 5, MOLT[1]); Q.l(tx - 3, shY - 2.2, tx + 12, shY + 2.8, 0.7, MOLT[1]); });
    }
    // loin armour / tasset
    P.p([[tx - 7, hipY], [tx + 7, hipY], [tx + 6, hipY + 8], [tx + 1, hipY + 11], [tx - 5, hipY + 8]], tier >= 2 ? IR[1] : '#2a1410');
    if (tier >= 2) P.l(tx - 6, hipY + 7.6, tx + 5.6, hipY + 7.6, 0.8, GOLD[0]);
    // near leg
    A.part(g, 'legN'); leg(tx + 3, sw * 0.8, S[1], S[0]);
    // head: horned, heavy-browed, a fanged maw; horns curl forward at T2+, a crown of fire at T3
    const hx = tx + 6 + (atk === 2 ? 2 : 0), hy = shY - 10;
    // near arm with the mace (or a fireball in the far hand when casting)
    const NS = [tx - 1, shY + 4]; // (its near shoulder: on the middle of the chest, well clear of the jaw)
    let NE, NH, ma;
    if (shoot) { NE = [tx - 3, shY + 14]; NH = [tx + 3, shY + 23]; ma = 2.1; }
    else if (atk === 1) { NE = [tx - 7, shY - 6]; NH = [tx - 0.6, shY - 17]; ma = -1.5; }
    else if (atk === 2) { NE = [tx + 10, shY + 8]; NH = [tx + 21, shY + 11]; ma = 0.55; }
    else if (air) { NE = [tx + 4, shY + 14]; NH = [tx + 14, shY + 20]; ma = 1.05; }
    else { NE = [tx + 1 + sw * 0.6, shY + 15]; NH = [tx + 9 + sw * 1.4, shY + 23]; ma = 1.3 + sw * 0.08; }
    const headOn = () => {
    A.part(g, 'neck', { zs: 1.1 }); P.e(hx - 1, hy + 6, 5, 4, S[0]); P.l(hx - 4, hy + 4, hx + 2, hy + 9, 1, S[1]); // a thick bull neck
    A.part(g, 'head'); blob(P, hx, hy, 8.4, 7.8, [S[0], S[1], S[2]]); P.e(hx - 1.6, hy - 3.4, 4, 2, S[3]); // a big horned skull, lit on the crown
    P.p([[hx + 2, hy - 1.4], [hx + 11, hy + 1], [hx + 10, hy + 4.4], [hx + 2, hy + 5.6]], S[1]); P.l(hx + 2.6, hy - 1, hx + 10.6, hy + 1, 0.9, S[2]); // muzzle
    P.p([[hx + 2, hy + 5], [hx + 9.6, hy + 4.6], [hx + 8, hy + 8], [hx + 1.6, hy + 7.6]], S[0]); // jaw
    for (let i = 0; i < 4; i++) P.px(hx + 3.4 + i * 1.6, hy + 4.8, '#f4ecdc'); P.px(hx + 9.6, hy + 3.4, '#f4ecdc');
    P.l(hx - 1, hy - 2.6, hx + 6, hy - 1.6, 1.4, S[0]); // brow ridge
    P.e(hx + 10.4, hy + 1.2, 0.9, 0.8, '#140406'); // nostril
    const hl = tier >= 3 ? 1.35 : tier >= 2 ? 1.15 : 1;
    A.faceMarks(g, { r: 8, eyes: [[hx + 4.6, hy - 0.6, 2, 1.2, 0.1, '#ffe060']] });
    A.part(g, 'wingN', { root: [hx - 2, hy - 4.6], z: 0, zp: 4.4 * c._k, out: 0.5, t: 2 * c._k, mirror: true }); horn(P, hx - 2, hy - 4.6, -0.9, -0.55, 15 * hl, 2.8 * hl, HN[2], HN[0]);
    A.part(g, 'horn', { z: 0, zp: 3.4 * c._k }); if (tier >= 2) horn(P, hx + 1, hy - 5, 0.2, -1, 8 * hl, 1.6, HN[2], HN[0]);
    A.part(g, 'spine'); for (let i = 0; i < 3; i++) P.p([[hx - 6 - i * 2, hy + 1 + i * 2], [hx - 9 - i * 2.6, hy + 2 + i * 2.6], [hx - 6 - i * 2, hy + 3 + i * 2]], S[0]); // spines down the neck
    glows.push((Q) => { Q.px(hx + 4.2, hy - 0.4, '#ffe060'); Q.px(hx + 5.2, hy - 0.4, '#ff9020'); });
    if (tier >= 3) glows.push((Q) => { for (let i = 0; i < 5; i++) { const x = hx - 4 + i * 2.6, h = 3 + (i % 2) * 2 + ((ph + i) % 3); Q.p([[x - 1.2, hy - 6], [x, hy - 6 - h], [x + 1.2, hy - 6]], i % 2 ? MOLT[0] : MOLT[1]); } });
    };
    const armOn = () => {
    if (!pose.unarmed) { // the mace: a haft from the fist to a spiked iron head, wreathed in fire
      const ux = Math.cos(ma), uy = Math.sin(ma), hx2 = NH[0] + ux * 17, hy2 = NH[1] + uy * 17, bx = NH[0] - ux * 4, byy = NH[1] - uy * 4;
      A.part(g, 'weaponN', { zs: 1, t: 5 * c._k }); P.l(bx, byy, hx2, hy2, 2.2, tier >= 2 ? IR[1] : '#3a2418'); P.l(bx - 0.4, byy - 0.4, hx2 - 0.4, hy2 - 0.4, 0.7, tier >= 2 ? IR[2] : '#6a4428');
      if (tier >= 2) { P.e(NH[0] + ux * 6, NH[1] + uy * 6, 1.4, 1.4, GOLD[0]); }
      P.e(hx2, hy2, 5.2, 5.2, IR[0]); P.e(hx2 - 1, hy2 - 1, 3.6, 3.6, IR[1]); P.e(hx2 - 1.8, hy2 - 1.8, 1.4, 1.4, IR[2]);
      const nsp = tier >= 2 ? 8 : 5; for (let i = 0; i < nsp; i++) { const a = i / nsp * Math.PI * 2 + ma; P.p([[hx2 + Math.cos(a + 0.3) * 4.4, hy2 + Math.sin(a + 0.3) * 4.4], [hx2 + Math.cos(a) * (tier >= 2 ? 8.4 : 7.4), hy2 + Math.sin(a) * (tier >= 2 ? 8.4 : 7.4)], [hx2 + Math.cos(a - 0.3) * 4.4, hy2 + Math.sin(a - 0.3) * 4.4]], IR[2]); }
      glows.push((Q) => { const n = tier >= 3 ? 6 : 4; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.5, fx = hx2 + Math.cos(a) * 4, fy = hy2 + Math.sin(a) * 4, h = 4 + ((ph + i + atk) % 3) * 1.5 + (tier >= 3 ? 2 : 0);
        Q.p([[fx - 1.6, fy], [fx + (i % 2 ? 0.8 : -0.8), fy - h], [fx + 1.6, fy]], i % 2 ? MOLT[0] : MOLT[1]); } Q.px(hx2 - 1, hy2 - 1, MOLT[2]); });
    }
    A.part(g, null); B.cap(NS, NE, 5.4, 4.4, '#1c0408'); B.cap(NE, NH, 4.4, 3.5, '#1c0408'); // a dark rim, so the arm stands off the body
    A.part(g, 'armN'); B.seg(NS, NE, 4.5, 3.4, S[1], true); { const q = Math.atan2(NE[1] - NS[1], NE[0] - NS[0]), q2 = Math.atan2(NH[1] - NE[1], NH[0] - NE[0]); B.vol((NS[0] + NE[0]) / 2 + 0.4, (NS[1] + NE[1]) / 2, 4.6, 3.8, q, S[1], { lo: -0.22, hi: 0.34 }); B.seg(NE, NH, 3.4, 2.4, S[1], true); B.vol(NE[0] + (NH[0] - NE[0]) * 0.32, NE[1] + (NH[1] - NE[1]) * 0.32, 4, 3.3, q2, S[1], { lo: -0.24, hi: 0.26 }); } // biceps, a swelling forearm
    B.vol(NS[0], NS[1] - 0.4, 5.6, 5.2, 0, S[1], { lo: -0.36, hi: 0.32 }); P.e(NH[0], NH[1], 3.7, 3.6, S[0]); P.e(NH[0] - 0.6, NH[1] - 0.6, 2.8, 2.7, S[1]); for (let i = 0; i < 3; i++) P.l(NH[0] + 1, NH[1] - 1.4 + i * 1.4, NH[0] + 2.8, NH[1] - 1 + i * 1.3, 0.6, S[0]); // the deltoid; a fist round the haft
    if (tier >= 2) { const A0 = tier >= 3 ? '#1a1218' : IR[0], A1 = tier >= 3 ? '#3a2a30' : IR[1];
      P.e(NS[0] - 0.4, NS[1] - 0.6, 6.4, 4.6, A0); P.e(NS[0] - 1, NS[1] - 1.6, 4.4, 2.6, A1); P.l(NS[0] - 6, NS[1] + 1.6, NS[0] + 5.6, NS[1] + 1.6, 0.9, tier >= 3 ? MOLT[0] : GOLD[1]); // pauldron
      for (let i = 0; i < 3; i++) P.p([[NS[0] - 5.6 + i * 3, NS[1] - 2.6], [NS[0] - 6.8 + i * 3, NS[1] - 7.4 + i * 0.6], [NS[0] - 3.2 + i * 3, NS[1] - 3.2]], A1);
      P.l(NE[0] + (NH[0] - NE[0]) * 0.25, NE[1] + (NH[1] - NE[1]) * 0.25, NE[0] + (NH[0] - NE[0]) * 0.8, NE[1] + (NH[1] - NE[1]) * 0.8, 5.4, A0); } // vambrace
    for (let i = 0; i < 3; i++) P.px(NH[0] + 2 + i * 0.6, NH[1] + 1.6 - i * 1.2, HN[2]);
    };
    headOn(); armOn(); // (the arm toward you goes over everything; the far one, drawn first, stays behind body and face)
    if (shoot) glows.push((Q) => { const ox = FH[0] + 5, oy = FH[1] - 3; Q.e(ox, oy, 5, 5, MOLT[0]); Q.e(ox, oy - 0.6, 3.4, 3.4, MOLT[1]); Q.e(ox + 0.6, oy - 1, 1.6, 1.6, MOLT[2]); });
    fin(c, g, 913 + ph * 7 + (atk || 0) * 3 + (wing || 0) * 11 + tier * 23 + (shoot ? 5 : 0));
    if (glows.length) glow(c, (Q) => glows.forEach((f) => f(Q)));
    const [lB, lF] = LJ; // where the body bends (its wings, tail and mace go whole with the parts they grow from or are held by)
    return withJ(frame(c, cx, by, 68, hx + 3, hy, 9), c, cx, by, { neck: [tx + 3, shY - 4], pelvis: [tx, hipY], head: [hx, hy], hr: 6, tw: 10, aw: 3.6, lw: 3.6,
      shF: NS, elF: NE, haF: NH, shB: FS, elB: FE, haB: FH, hipF: lF ? lF[0] : null, knF: lF ? lF[1] : null, ftF: lF ? lF[2] : null, hipB: lB ? lB[0] : null, knB: lB ? lB[1] : null, ftB: lB ? lB[2] : null,
      wpn: !shoot && !pose.unarmed ? { at: NH, dir: [Math.cos(ma), Math.sin(ma)], w: 2 } : undefined });
  }
  const NOHIDE = { armF: { under: 2 }, weaponF: { under: 1 } }; // (from no heading does the far arm or shoulder lie over the head or the chest)
  A.register('dm_horned', hornedDevil, { fly: true, shoot: true });
  A.register('dm_glabrezu', glabrezu);
  A.register('dm_pitfiend', pitFiend, { fly: true, shoot: true });
  // ==== DEMONS-A END ====
  A.register('dm_imp', imp, { fly: true });
  A.register('dm_lemure', lemure);
  A.register('dm_quasit', quasit);
  A.register('dm_hound', hound);
  A.register('dm_rider', rider);
  A.register('dm_rider_mount', riderMount);
  A.register('dm_rider_foot', riderFoot);
  A.register('dm_chain', chainDevil);
  A.register('dm_cerberus', cerberus);
  A.register('dm_balor', balor, { fly: true });
})();

// ======================================================================================
// DEMONS, BATCH B: the Dretch, the Gorehowler (an ape-like brute demon) and the Stormhoof (a centaur-like storm demon).
// Self-contained (its own data, abilities, passives and sprites), so the rest of this file can change around it.
// ======================================================================================
(() => {
  const A = G.Art, K = G.SCALE, SH = A.shade;
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});
  const HELL = ['hell', 'styx', 'throne'];

  const U = {
    dretch: { name: 'Dretches', race: 'Demons', cls: 'brawler', rarity: 'uncommon', count: 2, hp: 20, atk: 3.8, armor: 8,
      range: 10, speed: 30, aspd: 1.0, cost: 2, tierMul: [1, 1.55, 2.2], sprite: 'dm_dretch', weapon: 'fists', body: 'biped', foot: [3, 'bare'], rad: 6, // (a pair, and its cloud stacks: it scales a little slower)
      resist: { fire: 0.5, poison: 0.5 }, biomes: HELL,
      ability: { id: 'dretch_stench', mana: 50, name: 'Stench Cloud', desc: 'Belches a cloud of reeking gas around itself: every enemy caught in it is poisoned.',
        up: ['T2: A bigger cloud, and its poison lasts longer.', 'T3: The cloud lingers on the ground for 3s, poisoning anything that walks through it.'] } },
    gorehowler: { name: 'Gorehowler', race: 'Demons', cls: 'brawler', rarity: 'uncommon', count: 1, hp: 47, atk: 7.8, armor: 12,
      range: 13, speed: 36, aspd: 1.15, cost: 2, sprite: 'dm_gorehowler', weapon: 'fists', body: 'biped', foot: [4, 'paw'], rad: 9, poise: 30,
      passive: 'gorehowler', resist: { fire: 0.5 }, biomes: HELL,
      ability: { id: 'gore_leap', mana: 50, name: 'Savage Leap', desc: 'Bounds across the field onto the enemy farthest back in reach and pummels it on landing (1.5× damage).',
        up: ['T2: The landing slam knocks nearby enemies back and stuns them briefly.', 'T3: Howls on landing: attacks 60% faster and feeds on the blood it spills (30% lifesteal) for 5s.'] } },
    stormhoof: { name: 'Stormhoof', race: 'Demons', cls: 'marksman', rarity: 'rare', count: 1, hp: 62, atk: 7.4, armor: 15,
      range: 95, speed: 42, aspd: 1.0, cost: 3, sprite: 'dm_stormhoof', ranged: true, proj: 'lightning', projColor: '#9ad8ff',
      body: 'quad', rad: 11, foot: [4, 'boot'], poise: 50, passive: 'stormhoof',
      // hybrid, like the Solar: throws sparks while foes are far, lashes with its serrated tail once one gets close
      hybrid: { range: 16, on: 30, off: 60, shot: 0.7, melee: 1.2 },
      resist: { lightning: 1, fire: 0.25 }, biomes: HELL,
      ability: { id: 'storm_lash', mana: 100, name: 'Storm Lash', desc: 'Throws crackling sparks that can shock their target and lashes with its serrated tail up close. At range its lash is a lightning bolt hurled in a straight line through everything in its path; in melee it spins its charged tail, shocking everything around it.',
        up: ['T2: A harder bolt and a wider spin.', 'T3: The bolt forks into the two nearest enemies; the spin stuns longer.'] } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });

  // ======================================================================================
  // ABILITIES & PASSIVES
  // ======================================================================================
  const stat = (api, t, type, dur, pw, src) => { if (t && t.alive && api.status) api.status(t, type, dur, pw, src); };
  const AP = (u) => u.atk * (u.ap || 1);
  const midY = (u) => u.y - (u.alt || 0) - (u.z || 0) - (u.spr ? u.spr.h * 0.55 : 12);
  const part = (api, o) => { const B = api.B; if (B && B.parts && B.parts.length < 1400) B.parts.push(Object.assign({ k: 'p', z: 4, vx: 0, vy: 0, vz: 0, life: 0.6, c: '#fff', s: 1, g: 0, fade: 1 }, o)); };
  const tick = (api, fn) => { const B = api.B; (B.tickers || (B.tickers = [])).push(fn); };
  const ground = (api, o) => { const B = api.B; (B.groundFx || (B.groundFx = [])).push(o); };

  // --- Dretch: a belch of reeking gas ---
  const stinkPuffs = (api, x, y, r, n) => {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r;
      part(api, { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.5, z: 1 + Math.random() * 7, vx: (Math.random() - 0.5) * 8, vz: 3 + Math.random() * 5,
        life: 1 + Math.random() * 0.9, c: ['#8a9a3a', '#6e7e2c', '#a4ae5a'][i % 3], s: 2, grow: 2.6, max: 6, wind: 6 }); }
  };
  AB.dretch_stench = (api, u, t, tier) => {
    const r = tier >= 2 ? 33 : 30, pw = AP(u) * 0.4, x = u.x, y = u.y;
    if (G.Moves) G.Moves.act(u, 'd_belch', 0.85, { hit: 0.15 }); api.S.play('whoosh'); stinkPuffs(api, x, y, r, tier >= 2 ? 26 : 18);
    const gas = (dur, sick, f = 1) => { for (const v of api.enemies(u)) if (!api.flying(v) && Math.hypot(v.x - x, v.y - y) < r + v.rad && !(f < 1 && v.status && v.status.poison && v.status.poison.t > 0)) { stat(api, v, 'poison', dur, pw * f, u); } }; // (poison itself slows its victims)
    gas(tier >= 2 ? 5 : 4, false);
    if (tier >= 3) { // the cloud settles and lingers
      const t0 = api.B.time; let pulse = 0;
      ground(api, { draw(c, bt) { const e = bt - t0; if (e > 3.3) return false; const a = Math.min(1, e * 3, (3.3 - e) * 2) * 0.22;
        c.save(); c.translate(x, y); c.scale(1, 0.5); const gr = c.createRadialGradient(0, 0, 2, 0, 0, r); gr.addColorStop(0, `rgba(150,170,60,${a})`); gr.addColorStop(1, 'rgba(150,170,60,0)'); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore(); } });
      tick(api, (dt) => { if (api.B.time - t0 > 3) return false; pulse -= dt; if (pulse <= 0) { pulse = 1; stinkPuffs(api, x, y, r * 0.85, 5); gas(1.2, false, 0.6); } }); // the settled cloud is thinner than the belch
    }
  };

  // --- Gorehowler: a bounding leap onto the backline, a slam on landing ---
  AB.gore_leap = (api, u, t, tier) => {
    const es = api.enemies(u).filter((v) => !api.flying(v) && !(v.invis > 0) && api.dist(u, v) < 150);
    if (!es.length) return;
    const v = es.sort((a, b) => (b.def.ranged ? 60 : 0) + api.dist(u, b) - ((a.def.ranged ? 60 : 0) + api.dist(u, a)))[0]; // the farthest back (the archers and casters first)
    const vz = 135, air = (2 * vz) / 320, dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy) || 1, stop = Math.max(0, d - (u.rad + v.rad) * 0.8);
    u.vx = (dx / d) * stop / air; u.vy = (dy / d) * stop / air; u.z = 1; u.vz = vz; u.tgt = v; u.leapMul = 1.5 * (u.ap || 1); u.face = Math.sign(dx) || u.face;
    u._goreLand = tier; api.S.play('roar'); api.FX.dust(u.x, u.y, 8); api.aoe(u, 'slam', air); if (G.Moves) G.Moves.act(u, 'd_bound', air + 0.5, { hit: air }); // (stretched out over them, both fists up, and down as it lands)
  };
  PS.gorehowler = {
    onTick(api, u) {
      if (!u._goreLand || u.z > 0 || u.vz > 0) return;
      const tier = u._goreLand; u._goreLand = 0; api.aoeLand(u, 'slam');
      api.FX.dust(u.x, u.y, 14); api.FX.ring(u.x, u.y, tier >= 2 ? 34 : 22, '#c8784a'); api.B.shake = Math.max(api.B.shake || 0, 3); api.S.play('thud');
      if (tier >= 2) for (const v of api.enemies(u)) if (!api.flying(v) && api.gap(u, v) < 30 + v.rad) {
        const a = Math.atan2(v.y - u.y, v.x - u.x); v.vx = (v.vx || 0) + Math.cos(a) * 90; v.vy = (v.vy || 0) + Math.sin(a) * 40; api.stun(v, 0.8);
        if (v !== u.tgt) api.damage(u, v, AP(u) * 0.9, { knock: 30 }); }
      if (tier >= 3) { if (G.Moves) G.Moves.act(u, 'd_howl', 0.9, { hit: 0.45 }); api.buff(u, 'aspd', 1.6, 5); api.buff(u, 'ls', 0.3, 5); api.text(u.x, midY(u) - 14, 'HOWL!', '#ff7a4a', 1); api.FX.ring(u.x, u.y, 18, '#ff4a2a'); }
    },
  };

  // --- Stormhoof: sparks that shock; a straight bolt at range, a charged tail spin up close ---
  PS.stormhoof = { onTick(api, u, dt) { if (G.StormThrow) G.StormThrow.tick(api, u, dt); }, /* (for the eye only: js/eight/beasts.js) */ onHit(api, u, t) { if (!u.meleeMode && Math.random() < 0.3) stat(api, t, 'shock', 0.4, 0, u); } }; // its thrown sparks can shock (its tail just cuts)
  AB.storm_lash = (api, u, t, tier) => {
    const near = api.enemies(u).filter((v) => !api.flying(v) && api.gap(u, v) < 34 + v.rad);
    if (u.meleeMode || near.length) { // charged tail spin
      const r = tier >= 2 ? 46 : 36; u.spinFor = 0.5; u.swingKind = 'melee'; if (api.aoeLand) api.aoeLand(u, 'spin', 0.5); else u.swing = Math.max(u.swing || 0, 0.3); api.S.play('zap'); api.S.play('whoosh'); // (once round and more, the tail held straight out)
      api.FX.ring(u.x, u.y, r, '#9ad8ff'); api.FX.ring(u.x, u.y, r * 0.6, '#e8f8ff');
      for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + Math.random() * 0.5, y0 = midY(u) + 6; api.FX.bolt(u.x, y0, u.x + Math.cos(a) * r, y0 + Math.sin(a) * r * 0.5, i % 2 ? '#9ad8ff' : '#e8f8ff'); }
      for (const v of api.enemies(u)) if (!api.flying(v) && api.gap(u, v) < r + v.rad) {
        api.damage(u, v, AP(u) * (tier >= 2 ? 1.4 : 1.15), { type: 'lightning', noStatus: true, knock: 30 }); stat(api, v, 'shock', 0.4, 0, u);
        if (tier >= 3 && v.alive) api.stun(v, 0.9); }
      return;
    }
    const tg = t && t.alive && !(t.invis > 0) ? t : api.nearest(u, api.enemies(u).filter((v) => !(v.invis > 0))); if (!tg) return;
    u.swingKind = 'shot'; u.swing = Math.max(u.swing || 0, 0.3); u.face = Math.sign(tg.x - u.x) || u.face;
    const L = 210, ang = Math.atan2(tg.y - u.y, tg.x - u.x), ex = u.x + Math.cos(ang) * L, ey = u.y + Math.sin(ang) * L, hx = u.x + u.face * 8, hy = midY(u) - 4;
    const ux = Math.cos(ang), uy = Math.sin(ang), hit = [];
    for (const v of api.enemies(u)) { if (v.invis > 0 && v !== tg) continue; const px = v.x - u.x, py = v.y - u.y, s = px * ux + py * uy; if (s < 0 || s > L) continue; if (Math.abs(px * uy - py * ux) < 9 + v.rad) hit.push(v); }
    // the bolt: hurled out of his hand and gone through them all in less than a tenth of a second (js/eight/beasts.js G.StormThrow draws it; the arc along its way only scorches the ground)
    const end = [ex, ey - (u.spr ? u.spr.h * 0.45 : 10)], B = api.B, n0 = B.bolts.length, thr = G.StormThrow && G.StormThrow.hurl(api, u, end, tg, hit, [ux, uy, L], tier);
    for (let k = 0; k < 2; k++) api.FX.bolt(hx, hy, end[0], end[1], k ? '#e8f8ff' : '#9ad8ff'); if (thr) for (const b of B.bolts.slice(n0)) b.hid = 1e9; api.S.play('zap');
    for (const v of hit) { api.damage(u, v, AP(u) * (tier >= 2 ? 1.05 : 0.8), { type: 'lightning', noStatus: true }); stat(api, v, 'shock', 0.4, 0, u); }
    if (tier >= 3) { // it forks
      const from = hit.length ? hit[hit.length - 1] : tg, others = api.enemies(u).filter((v) => !hit.includes(v) && v.alive && !(v.invis > 0)).sort((a, b) => api.dist(from, a) - api.dist(from, b)).slice(0, 2);
      for (const v of others) { const n1 = B.bolts.length; api.FX.bolt(from.x, midY(from), v.x, midY(v), '#c8ecff'); if (thr) for (const b of B.bolts.slice(n1)) b.hid = thr(from, v); api.damage(u, v, AP(u) * 1.1, { type: 'lightning', noStatus: true }); stat(api, v, 'shock', 0.4, 0, u); }
    }
  };

  // ======================================================================================
  // ART helpers (copies of the ones above, so this block stands alone)
  // ======================================================================================
  function mk(w, h, s = 1) { const k = K * s, [c, g] = A.canvas(Math.ceil(w * k), Math.ceil(h * k)); g.scale(k, k); c._k = k; return [c, g, A.pen(g)]; }
  function fin(c, g, seed, o) { g.setTransform(1, 0, 0, 1, 0, 0); return A.finish(c, Object.assign({ seed, noise: 0.12, grad: 0.14 }, o || {})); }
  function glow(c, fn) {
    const [o, g] = A.canvas(c.width, c.height); g.scale(c._k || K, c._k || K); fn(A.pen(g), g);
    const im = g.getImageData(0, 0, o.width, o.height), d = im.data;
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 90 ? 255 : 0;
    g.putImageData(im, 0, 0); c.getContext('2d').drawImage(o, 0, 0);
  }
  const frame = (c, ax, ay, h, fx, fy, fr) => { const k = c._k || K; return { c, ax: ax * k, ay: ay * k, h: h * k, face: { x: fx * k, y: fy * k, r: fr * k } }; };
  // where the body bends, for the ragdoll (js/ragdoll.js): drawing units → canvas pixels relative to the feet anchor
  const withJ = (fr, c, ax, ay, J) => { const k = c._k || K, o = {}; for (const key in J) { const v = J[key];
    const seg = (q) => [(q[0] - ax) * k, (q[1] - ay) * k, (q[2] - ax) * k, (q[3] - ay) * k, (q[4] || 1) * k]; // ([x0, y0, x1, y1, w]: a held thing end to end; a list of them: extra bones, headX / bodyX)
    o[key] = Array.isArray(v) ? (v[0] && v[0].segs ? v.map((w) => ({ at: [(w.at[0] - ax) * k, (w.at[1] - ay) * k], near: w.near, segs: w.segs.map(seg) })) : Array.isArray(v[0]) ? v.map(seg) : v.length >= 4 ? seg(v) : [(v[0] - ax) * k, (v[1] - ay) * k]) : typeof v === 'number' ? v * k : v && v.at ? { at: [(v.at[0] - ax) * k, (v.at[1] - ay) * k], dir: v.dir, w: v.w * k } : v; }
    fr.joints = o; return fr; };
  const mixC = (a, b, t) => { const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), p = h(a), q = h(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  function blob(P, x, y, rx, ry, cols) {
    P.e(x, y, rx, ry, cols[0]);
    P.e(x - rx * 0.06, y - ry * 0.08, rx * 0.88, ry * 0.86, mixC(cols[0], cols[1], 0.6)); P.e(x - rx * 0.14, y - ry * 0.18, rx * 0.78, ry * 0.72, cols[1]);
    P.e(x - rx * 0.24, y - ry * 0.36, rx * 0.54, ry * 0.42, mixC(cols[1], cols[2], 0.5)); P.e(x - rx * 0.32, y - ry * 0.5, rx * 0.32, ry * 0.22, cols[2]);
  }
  const curve = (x1, y1, cx, cy, x2, y2, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const s = i / n, a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, cc = s * s; return [a * x1 + b * cx + cc * x2, a * y1 + b * cy + cc * y2]; });
  function horn(P, x, y, dx, dy, len, w, col, dkc) {
    const pts = curve(x, y, x + dx * len * 0.3 - dy * len * 0.35, y + dy * len * 0.3 + dx * len * 0.35 - len * 0.2, x + dx * len, y + dy * len, 6);
    pts.forEach(([px, py], i) => P.e(px, py, w * (1 - i / 7), w * (1 - i / 7), i > 3 ? col : dkc));
    pts.forEach(([px, py], i) => i < 6 && P.px(px - 0.4, py - 0.6, SH(col, 0.35)));
  }
  // a tapering limb drawn as overlapping discs (rounder than a thick line: reads as flesh)
  function limb(P, x1, y1, x2, y2, w1, w2, col, flat) { if (!flat && w1 > 0.9) { limb(P, x1, y1, x2, y2, w1, w2, SH(col, -0.28), true); const q = w1 * 0.2; limb(P, x1 - q, y1 - q, x2 - q, y2 - q, w1 * 0.74, w2 * 0.72, col, true); if (w1 > 1.2) limb(P, x1 - q * 2.2, y1 - q * 2, x2 - q * 2, y2 - q * 1.8, w1 * 0.26, w2 * 0.24, SH(col, 0.2), true); return; } // shaded underside, base, a lit ridge
    const n = Math.max(3, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 0.8)); for (let i = 0; i <= n; i++) { const s = i / n; P.e(x1 + (x2 - x1) * s, y1 + (y2 - y1) * s, w1 + (w2 - w1) * s, w1 + (w2 - w1) * s, col); } }
  // (rim: dark contours are left out of the turned views' layers, or a body seen from ahead would show its outline as its front;
  // P.lay(name, options) marks a layer and remembers it, so the drawing after the rim goes on in the same one)
  function layers(P, g) { let cur = null; P.lay = (n, o) => { cur = [n, o]; A.part(g, n, o); }; P.rim = (fn) => { A.part(g, null); fn(); if (cur) A.part(g, cur[0], cur[1]); }; }
  function limbO(P, x1, y1, x2, y2, w1, w2, col, out) { P.rim(() => limb(P, x1, y1, x2, y2, w1 + 0.6, w2 + 0.6, out, true)); limb(P, x1, y1, x2, y2, w1, w2, col); } // with a dark rim, so it reads against the body behind
  function claws(P, x, y, a, n, len, col) { for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * 0.38; P.l(x, y, x + Math.cos(b) * len, y + Math.sin(b) * len, 0.55, col); } }

  // ======================================================================================
  // DRETCH: a small pot-bellied lesser demon with rubbery, mottled skin
  // T1 bare and warty · T2 a rope belt with a bone fetish, a rusted iron collar · T3 bloated, glowing green pustules, a spiked collar and a dragging chain
  // ======================================================================================
  function dretch(pose, tier) {
    const [c, g, P] = mk(30, 28, 0.92); layers(P, g);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), atk = pose.atk || 0;
    const S = tier >= 3 ? ['#38361f', '#625e3e', '#908862'] : ['#3e3e28', '#6a6a4a', '#969470'];
    const BEL = tier >= 3 ? ['#8c7c56', '#b6a47a', '#dac89c'] : ['#8a7e5e', '#b4a682', '#d8caa2'];
    const OUT = '#1c1a12', big = tier >= 3 ? 1.1 : 1;
    const cx = 14, by = 25.5, GA = G.Gait && G.Gait.two(pose, { k: c._k, A: 3.4, up: 2, leg: 5.5, bob: 1.1, n: 1, f: 0, L: 4, fc: 0.6, kind: 'bare' }), bob = GA ? 0.8 - GA.bob : Math.abs(Math.cos(ph * Math.PI / 2)) * 0.7, lean = atk === 1 ? -1 : atk === 2 ? 1.4 : 0;
    const belX = cx + 1.4 + lean * 0.5, belY = by - 8.4 + bob;              // the pot belly
    const chX = cx - 1.4 + lean * 0.3, chY = by - 13 + bob;                 // hunched shoulders, behind and above it
    const hx = cx + 3.6 + lean, hy = by - 15.4 + bob + (atk === 2 ? 1.2 : 0); // head jutting forward over the belly
    // far leg, far arm (behind everything)
    const stub = (F, hx, hy, r1, r2, col, rx, ry) => { const x = cx + F.X, a = G.Gait.ankle(F, x, by + F.y - 1.2, x + 1.8, x - 1.2, by + F.y), k = G.Gait.knee(hx, hy, a[0], a[1], 2.8, 2.6, 1); limbO(P, hx, hy, k[0], k[1], r1, r1 * 0.92, col, OUT); limbO(P, k[0], k[1], a[0], a[1], r1 * 0.92, r2, col, OUT); G.Gait.put(g, F, x + 1.8, x - 1.2, by, () => P.e(x + 0.6, by - 0.5, rx, ry, col)); }; // (a stubby leg in mid-step)
    P.lay('legF'); if (GA) stub(GA.f, cx - 0.6, belY + 3, 1.1, 0.9, S[0], 1.8, 0.8); else { limbO(P, cx - 0.6, belY + 3, cx - 1.8 - sw * 1.8, by - 1, 1.1, 0.9, S[0], OUT); P.e(cx - 1.4 - sw * 1.8, by - 0.5, 1.8, 0.8, S[0]); }
    const fh = atk === 1 ? [hx + 7, hy + 0.4] : atk === 2 ? [hx + 6.6, hy + 4.4] : [belX + 6.8 * big + sw * 0.8, by - 7.4], fsh = [chX + 5, chY + 1.6], fe = [(fsh[0] + fh[0]) / 2 + 0.6, (fsh[1] + fh[1]) / 2 + 1]; // (its shoulder at the front edge, behind belly and face)
    P.lay('armF'); limbO(P, fsh[0], fsh[1], fe[0], fe[1], 0.95, 0.85, S[0], OUT); limbO(P, fe[0], fe[1], fh[0], fh[1], 0.85, 0.75, S[0], OUT);
    claws(P, fh[0], fh[1], atk === 1 ? -0.6 : atk === 2 ? 0.3 : 1.2, 3, 1.7, '#d8ccb0');
    // shoulders, then the belly hanging in front of them
    P.lay('torso', { zs: 1.25 }); P.rim(() => P.e(chX, chY, 4.2, 3.6, OUT)); blob(P, chX, chY, 3.8, 3.2, S);
    P.lay('body', { zs: 1.05 }); P.rim(() => P.e(belX, belY, 5.9 * big, 5.6 * big, OUT)); blob(P, belX, belY, 5.5 * big, 5.2 * big, S);
    P.e(belX + 1.5, belY + 1, 4 * big, 4 * big, BEL[0]); P.e(belX + 1.3, belY + 0.6, 3.4 * big, 3.4 * big, BEL[1]); P.e(belX + 0.8, belY - 0.6, 1.7, 1.3, BEL[2]); // pale, stretched-shiny front
    P.px(belX + 2.6, belY + 1.6, SH(BEL[0], -0.35)); P.l(belX + 3.4, belY - 1.6, belX + 4.2, belY + 0.4, 0.45, SH(BEL[1], -0.12)); // navel, a stretch mark
    for (const [ox, oy] of [[-3.6, -2.4], [-1.8, -4.2], [-4.4, 1.2], [-2.6, 3.2]]) P.px(belX + ox, belY + oy, S[0]); // warts on the mottled side
    // near leg (stubby, bowed) and splayed foot
    P.lay('legN'); if (GA) stub(GA.n, belX - 0.6, belY + 4, 1.3, 1, S[1], 2, 0.9); else { limbO(P, belX - 0.6, belY + 4, cx + 2.2 + sw * 1.8, by - 1, 1.3, 1, S[1], OUT); P.e(cx + 2.8 + sw * 1.8, by - 0.5, 2, 0.9, S[1]); }
    for (let i = 0; i < 3; i++) P.px(cx + 4.3 + sw * 1.8, by - 1 + i * 0.5, '#d8ccb0');
    // head: low, jutting; a heavy brow, beady eyes, a wide drooling mouth
    P.lay('neck'); P.e(hx - 2.2, hy + 2.4, 2, 1.6, S[0]); // the short neck under the hump
    P.lay('head'); g.save(); g.translate(hx, hy); g.scale(1.18, 1.16); g.translate(-hx, -hy);
    P.rim(() => P.e(hx, hy, 3.7, 3.2, OUT)); blob(P, hx, hy, 3.3, 2.9, S);
    P.e(hx + 1.2, hy - 1.7, 2.4, 0.8, S[0]); P.e(hx + 1, hy - 2, 1.6, 0.4, S[2]); // brow ridge, lit on top
    const open = atk ? 1 : 0;
    P.p([[hx - 0.2, hy + 0.7], [hx + 3.6, hy + 0.3], [hx + 3.4, hy + 1.5 + open * 1.8], [hx + 0.2, hy + 1.9 + open * 1.2]], '#200e0c');
    for (let i = 0; i < 3; i++) { P.px(hx + 0.7 + i * 1.1, hy + 0.6, '#ece2c8'); if (open) P.px(hx + 1 + i * 1.1, hy + 2.8, '#ece2c8'); }
    P.p([[hx - 1.8, hy - 1.8], [hx - 2.8, hy - 4], [hx - 0.8, hy - 2.4]], S[0]); P.p([[hx + 0.2, hy - 2.4], [hx + 0.2, hy - 4.6], [hx + 1.3, hy - 2.4]], S[0]); // horn nubs
    P.e(hx - 2.8, hy, 1, 1.4, S[0]); P.px(hx - 2.8, hy, '#8a5a4a'); // a little ear
    g.restore();
    A.faceMarks(g, { r: 3.9, eyes: [[hx + 0.8, hy - 0.4, 1.20, 1.20, 0, '#ffd84a', 'N'], [hx + 3.2, hy - 0.4, 1.20, 1.20, 0, '#ffd040', 'F']] });
    // near arm: long and thin, hanging past the belly to the knee, claws out (over everything: it is the one toward you)
    const nh = atk === 1 ? [chX - 1.4, chY - 8.6] : atk === 2 ? [hx + 6.4, hy + 5] : [belX - 1 - sw * 0.8, by - 4.4];
    const ne = atk === 1 ? [chX - 2.2, chY - 4] : atk === 2 ? [hx + 1, hy + 6] : [chX - 0.6, belY + 0.4];
    P.lay('armN'); limbO(P, chX + 0.6, chY + 0.4, ne[0], ne[1], 1.15, 1, S[1], OUT); limbO(P, ne[0], ne[1], nh[0], nh[1], 1, 0.85, S[1], OUT);
    claws(P, nh[0], nh[1], atk === 1 ? -1.6 : atk === 2 ? 0.3 : 1.4, 3, 2, '#e2d6ba');
    // tier gear
    if (tier === 2) {
      P.lay('body', { zs: 1.05 }); P.l(belX - 5.2, belY + 2.6, belX + 5.6, belY + 3.4, 0.7, '#7a5a34'); P.e(belX + 3.4, belY + 4.6, 0.8, 1.2, '#e8dcc0'); P.px(belX + 3.4, belY + 5.8, '#e8dcc0'); // rope belt + bone fetish
      P.lay('neck', { zs: 1.4 }); P.e(hx - 1.8, hy + 2.6, 2.4, 1, '#5a4636'); P.e(hx - 1.8, hy + 2.4, 2.2, 0.5, '#8a6e4e'); // rusted collar
    }
    if (tier >= 3) {
      P.lay('neck', { zs: 1.4 }); P.e(hx - 1.8, hy + 2.6, 2.6, 1.1, '#2e2a30'); for (let i = 0; i < 4; i++) P.p([[hx - 3.8 + i * 1.4, hy + 2], [hx - 3.4 + i * 1.4, hy + 0.2 - (i % 2)], [hx - 2.8 + i * 1.4, hy + 2]], '#a8a4b0'); // spiked collar
      P.lay('flat', { z: 0.6 }); for (let i = 0; i < 5; i++) P.e(hx - 3.4 - i * 1.4, hy + 4.2 + i * 1.7, 0.8, 0.55, i % 2 ? '#3a3640' : '#6a6672'); // a broken chain dragging behind
      P.lay('spine'); for (let i = 0; i < 3; i++) P.p([[chX - 2.6 + i * 2, chY - 2.6], [chX - 2 + i * 2, chY - 5.4], [chX - 1.4 + i * 2, chY - 2.4]], '#d8ccb0'); // bone spurs along the hump
    }
    fin(c, g, 301 + ph * 3 + tier * 7 + atk * 13, { noise: 0.16 });
    glow(c, (Q) => {
      const ec = tier >= 3 ? '#b8ff4a' : '#ffd84a';
      Q.px(hx + 0.5, hy - 0.7, ec); Q.px(hx + 2.9, hy - 0.7, ec); // two beady eyes, well apart
      if (tier >= 3) for (const [ox, oy] of [[-3.4, -2], [-1.6, -3.8], [-4.2, 1.6], [-2.4, 3.4]]) Q.px(belX + ox, belY + oy, '#9aff3a'); // glowing pustules
      if (atk === 2) Q.px(hx + 3.2, hy + 4, '#9aff5a'); // a string of drool
    });
    return frame(c, cx, by + 0.5, 18, hx + 0.8, hy, 3.6);
  }

  // ======================================================================================
  // GOREHOWLER: a hulking ape-like demon that knuckle-walks on huge arms
  // T1 bare: rust-red fur, ash-grey hide, curled horns, tusks · T2 iron bracers, bone spikes along the back, a skull on a chain
  // T3 molten cracks in the hide, a spiked iron pauldron, bigger horns, glowing runes
  // ======================================================================================
  function gorehowler(pose, tier) {
    const [c, g, P] = mk(54, 58, 0.86); layers(P, g);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), cw = Math.cos(ph * Math.PI / 2), atk = pose.atk || 0;
    const F = tier >= 3 ? ['#2c100c', '#562016', '#843c28'] : ['#36140e', '#66261a', '#96462c'];   // fur
    const HD = ['#463c44', '#6e6270', '#9a8c98'];                                                     // bare hide: face, chest, hands
    const OUT = '#160806';
    const cx = 24, by = 54, GA = G.Gait && G.Gait.four(pose, { k: c._k, A: 7.4, up: 3.8, leg: 15, bob: 1.8, hn: -3.6, hf: -5, fn: 6.4, ff: 9.4, L: 5.6, Lf: 6, fc: 0.8, z: 2, kind: 'bare', kindF: 'fist' }), bob = GA ? 0.9 - GA.bob : Math.abs(cw) * 1.0, rear = atk === 1, slam = atk === 2; if (GA) { for (const F of GA.feet) F.X += cx; G.Gait.rock(g, GA, cx, by - 18, 0.05); }
    const at = (F, x, y) => (F.R && F.R.loc ? F.R.loc(x, y) : [x, y]), hindAt = (F, h0) => { const T = { tilt: Math.max(-0.2, F.tilt) }, a = G.Gait.ankle(T, F.X - 0.6, by + F.y - 1.4, F.X + 3, F.X - 1.6, by + F.y), q = at(F, a[0], a[1]), k = G.Gait.knee(h0[0], h0[1], q[0], q[1], 7.6, 7.2, 1); return [k, q]; };
    // the frame of the body: hips low at the back, the shoulder hump high in front (knuckle-walking); rearing stands it up
    const hip = rear ? [cx - 6, by - 15] : [cx - 8, by - 15 + bob * 0.5];
    const sho = rear ? [cx - 2, by - 30] : slam ? [cx + 5, by - 22] : [cx + 3, by - 25 + bob];
    const hd = rear ? [cx + 5.6, by - 34.6] : slam ? [cx + 14, by - 24.6] : [cx + 12, by - 23.6 + bob];      // head, slung low out in front of the hump
    // far leg
    const [fk, ff] = GA ? hindAt(GA.hf, [hip[0] + 1, hip[1]]) : [[hip[0] + 3 - sw * 2, by - 7], [hip[0] + 2 - sw * 2.4, by - 1]];
    P.lay('legF'); limbO(P, hip[0] + 1, hip[1], fk[0], fk[1], 2.8, 2.3, F[0], OUT); limbO(P, fk[0], fk[1], ff[0], ff[1], 2.3, 2, F[0], OUT); P.e(ff[0] + 0.8, ff[1] + 0.4, 2.8, 1.1, HD[0]);
    // far arm
    const fa = rear ? [[sho[0] + 4, sho[1] + 1], [sho[0] + 6.6, sho[1] - 8], [sho[0] + 7.6, sho[1] - 15]] : slam ? [[sho[0] + 4.4, sho[1] + 2], [sho[0] + 10, sho[1] + 10], [sho[0] + 15.6, by - 2.8]] : [[sho[0] + 4.4, sho[1] + 2], [sho[0] + 6.4 + sw * 2.4, sho[1] + 12], [sho[0] + 7.4 + sw * 3.4, by - 2.6]]; if (GA) { const h0 = at(GA.ff, GA.ff.X, by - 2.6 + GA.ff.y); fa[2] = h0; fa[1] = G.Gait.knee(fa[0][0], fa[0][1], h0[0], h0[1], 10.6, 10.4, -1); } // (its shoulder at the front edge, behind chest and face)
    P.lay('armF', { z: -0.8 }); limbO(P, fa[0][0], fa[0][1], fa[1][0], fa[1][1], 3.4, 2.8, F[0], OUT); limbO(P, fa[1][0], fa[1][1], fa[2][0], fa[2][1], 2.8, 2.3, F[0], OUT);
    P.rim(() => P.e(fa[2][0], fa[2][1], 3.1, 2.5, OUT)); blob(P, fa[2][0], fa[2][1], 2.7, 2.1, [HD[0], HD[0], HD[1]]);
    // the torso: a fur barrel from the hips swelling up to the hump; rim first so it stands out from the far limbs
    const tor = []; for (let i = 0; i <= 7; i++) { const s = i / 7; tor.push([hip[0] + (sho[0] - hip[0]) * s, hip[1] + (sho[1] - hip[1]) * s, 6 + s * 4.2, 5.4 + s * 3.4]); }
    P.lay('torso', { zs: 1.1 }); P.rim(() => tor.forEach(([x, y, rx, ry]) => P.e(x, y, rx + 0.7, ry + 0.7, OUT)));
    tor.forEach(([x, y, rx, ry]) => P.e(x, y, rx, ry, F[0]));
    tor.forEach(([x, y, rx, ry]) => P.e(x - rx * 0.14, y - ry * 0.2, rx * 0.84, ry * 0.78, F[1]));
    tor.forEach(([x, y, rx, ry], i) => i > 2 && P.e(x - rx * 0.3, y - ry * 0.5, rx * 0.42, ry * 0.26, F[2])); // lit ridge along the back
    // a bare grey chest and belly facing forward
    P.e(sho[0] + 4.4, sho[1] + 4.4, 4.2, 4.6, HD[0]); P.e(sho[0] + 4.2, sho[1] + 3.8, 3.6, 3.8, HD[1]); P.e(sho[0] + 3.4, sho[1] + 2.4, 1.6, 1.4, HD[2]);
    for (let i = 0; i < 3; i++) P.l(sho[0] + 2.6 + i * 1.4, sho[1] + 6.4, sho[0] + 3.4 + i * 1.4, sho[1] + 8.2, 0.5, HD[0]);
    // shaggy tufts along the spine, bone spikes from tier 2
    tor.forEach(([x, y, rx, ry], i) => { if (i % 2) return; P.p([[x - 1.8, y - ry + 1.4], [x - 3, y - ry - 1.6], [x + 0.8, y - ry + 0.6]], F[2]); });
    P.lay('spine'); if (tier >= 2) tor.forEach(([x, y, rx, ry], i) => { if (i < 2 || i % 2 === 0) return; P.p([[x - 1.1, y - ry + 0.8], [x - 1.8, y - ry - (tier >= 3 ? 4.6 : 3.4)], [x + 1, y - ry + 0.6]], '#e8dcc0'); });
    // near leg
    const [nk, nf] = GA ? hindAt(GA.hn, [hip[0] + 3, hip[1] + 1]) : [[hip[0] + 6 + sw * 2, by - 7], [hip[0] + 5 + sw * 2.4, by - 1]];
    P.lay('legN'); limbO(P, hip[0] + 3, hip[1] + 1, nk[0], nk[1], 3.1, 2.5, F[1], OUT); limbO(P, nk[0], nk[1], nf[0], nf[1], 2.5, 2.1, F[1], OUT);
    P.e(nf[0] + 1, nf[1] + 0.4, 3, 1.2, HD[1]); for (let i = 0; i < 3; i++) P.px(nf[0] + 3.4, nf[1] - 0.2 + i * 0.5, '#d8ccb0');
    // head: heavy brow, bare grey muzzle, tusks, curled horns
    const [hx, hy] = hd;
    // near arm: the huge one in front, ending in a fist on the ground (or raised / slamming)
    const na = rear ? [[sho[0] - 0.6, sho[1] + 1], [sho[0] - 1.8, sho[1] - 8.4], [sho[0] - 0.4, sho[1] - 15.8]] : slam ? [[sho[0] + 0.4, sho[1] + 2], [sho[0] + 6.4, sho[1] + 9.4], [sho[0] + 11.4, by - 2.4]] : [[sho[0] - 0.8, sho[1] + 2], [sho[0] + 1.6 - sw * 2.4, sho[1] + 12], [sho[0] + 2.4 - sw * 3.4, by - 2.2]]; if (GA) { const h0 = at(GA.fn, GA.fn.X, by - 2.2 + GA.fn.y); na[2] = h0; na[1] = G.Gait.knee(na[0][0], na[0][1], h0[0], h0[1], 10.8, 10.6, -1); }
    const headOn = () => {
    P.lay('head'); P.rim(() => P.e(hx, hy, 4.8, 4.4, OUT)); blob(P, hx - 0.4, hy, 4.4, 4, F);
    P.e(hx + 2, hy + 1.2, 3.3, 2.9, HD[0]); P.e(hx + 1.8, hy + 0.8, 2.9, 2.5, HD[1]); P.e(hx + 1.4, hy + 0.1, 1.3, 0.9, HD[2]); // the bare muzzle
    P.e(hx + 1.8, hy - 1.8, 3.2, 1.1, F[0]); P.e(hx + 1.4, hy - 2.2, 2.2, 0.5, F[2]); // heavy brow, lit on top
    const open = atk ? 1 : 0;
    P.p([[hx + 0.6, hy + 1.8], [hx + 4.6, hy + 1.4], [hx + 4.2, hy + 2.8 + open * 2.4], [hx + 0.8, hy + 3 + open * 1.6]], '#1c0a0a');
    P.p([[hx + 1.2, hy + 2.6], [hx + 1.8, hy - 0.2 - open], [hx + 2.4, hy + 2.6]], '#efe5cc'); P.p([[hx + 3.2, hy + 2.4], [hx + 3.6, hy + 0.4 - open], [hx + 4, hy + 2.4]], '#efe5cc'); // tusks
    const hl = tier >= 3 ? 7.5 : tier >= 2 ? 6.2 : 5;
    A.faceMarks(g, { r: 4.4, eyes: [[hx + 1.45, hy - 0.8, 1.15, 1.20, 0, '#ffb03a', 'N'], [hx + 3.05, hy - 0.8, 1.10, 1.20, 0, '#ffa83a', 'F']] });
    P.lay('wingN', { root: [hx - 2.6, hy - 3], z: 0, zp: 2.6 * c._k, out: 0.6, t: 1 * c._k }); horn(P, hx - 2.6, hy - 3, -1, -0.35, hl, 1.25, '#e2d6b8', '#4e4236'); P.lay('wingF', { root: [hx + 0.2, hy - 3.6], z: -1e-4, zp: 2 * c._k, out: 0.6, t: 1 * c._k }); horn(P, hx + 0.2, hy - 3.6, -0.55, -1, hl * 0.9, 1.2, '#e2d6b8', '#4e4236');
    };
    const armOn = () => {
    P.lay('armN', { z: 0.8 }); limbO(P, na[0][0], na[0][1], na[1][0], na[1][1], 3.9, 3.1, F[1], OUT); limbO(P, na[1][0], na[1][1], na[2][0], na[2][1], 3.1, 2.6, F[1], OUT);
    P.e(na[0][0] - 0.6, na[0][1] - 1.2, 3.2, 2.2, F[2]); // the lit top of the shoulder
    P.rim(() => P.e(na[2][0], na[2][1], 3.5, 2.9, OUT)); blob(P, na[2][0], na[2][1], 3.1, 2.5, HD); for (let i = 0; i < 3; i++) P.px(na[2][0] + 1.6, na[2][1] - 1 + i, HD[0]); // fist, knuckle creases
    if (tier >= 2) { // iron bracers on the forearms, and a skull on a chain round the neck
      const br = (a, b) => { const mx = a[0] + (b[0] - a[0]) * 0.55, my = a[1] + (b[1] - a[1]) * 0.55; P.e(mx, my, 3.2, 2.6, tier >= 3 ? '#1e1a24' : '#46424e'); P.e(mx - 0.6, my - 0.9, 2.2, 1, tier >= 3 ? '#46424e' : '#7a7682'); P.px(mx + 1.6, my, '#b8b4c0'); };
      P.lay('armN', { z: 0.8, zs: 1 }); br(na[1], na[2]); P.lay('armF', { z: -0.8, zs: 1 }); br(fa[1], fa[2]); P.lay('torso', { zs: 1.1 });
      P.l(hx - 3, hy + 3, sho[0] + 5, sho[1] + 6, 0.6, '#5a5660'); P.e(sho[0] + 5.2, sho[1] + 7.2, 1.5, 1.4, '#e8dcc0'); P.px(sho[0] + 4.8, sho[1] + 7, '#1a1414'); P.px(sho[0] + 5.8, sho[1] + 7, '#1a1414');
    }
    if (tier >= 3) { // spiked iron pauldron on the near shoulder
      P.lay('armN', { z: 0.8, zs: 1 }); P.e(na[0][0] - 1, na[0][1] - 1.6, 4.4, 3, '#1e1a24'); P.e(na[0][0] - 1.6, na[0][1] - 2.4, 2.8, 1.3, '#5a5662');
      for (let i = 0; i < 3; i++) P.p([[na[0][0] - 3.6 + i * 2.4, na[0][1] - 3.6], [na[0][0] - 3.2 + i * 2.4, na[0][1] - 7.2], [na[0][0] - 2.4 + i * 2.4, na[0][1] - 3.6]], '#a8a4b0');
    }
    };
    headOn(); armOn(); // (the arm toward you goes over everything; the far one, drawn first, stays behind body and face)
    fin(c, g, 331 + ph * 5 + tier * 9 + atk * 17, { noise: 0.15 });
    glow(c, (Q) => {
      Q.px(hx + 1.2, hy - 1.1, '#ffb03a'); Q.px(hx + 2.8, hy - 1.1, '#ffb03a'); // burning eyes under the brow
      if (tier >= 3) { // molten cracks in the hide
        for (const [x1, y1, x2, y2] of [[sho[0] + 2, sho[1] + 2, sho[0] + 5, sho[1] + 5], [sho[0] + 5, sho[1] + 5, sho[0] + 4, sho[1] + 8], [hip[0] + 2, hip[1] - 3, hip[0] + 6, hip[1] - 5], [sho[0] - 5, sho[1] + 2, sho[0] - 2, sho[1] + 5]]) Q.l(x1, y1, x2, y2, 0.5, '#ff6a1a');
        const [ax, ay] = na[1]; Q.l(ax - 1, ay, ax + 1, ay + 1.6, 0.5, '#ffb040');
      }
      if (slam) for (let i = 0; i < 4; i++) Q.px(na[2][0] + 3 + i * 1.4, by - 0.8 - (i % 2) * 1.2, '#e8c8a0'); // dust kicked up by the slam
    });
    return frame(c, cx, by + 0.6, 32, hx + 1, hy, 5.5);
  }

  // ======================================================================================
  // STORMHOOF: a centaur-like storm demon: a dark, cloven-hoofed body, a horned upper half, a serrated tail charged with lightning
  // T1 bare, crackling veins · T2 bronze plates on the back and a bracer, longer horns, bladed tail spines
  // T3 black steel barding with glowing runes, a crown of lightning, a great saw-toothed tail
  // ======================================================================================
  function stormhoof(pose, tier) {
    const [c, g, P] = mk(64, 56, 0.86); layers(P, g);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), cw = Math.cos(ph * Math.PI / 2), atk = pose.atk || 0, shoot = !!pose.shoot;
    const H = ['#17141d', '#2f2939', '#4e4659'];           // hide
    const SK = ['#3c1316', '#6c2523', '#9a4232'];          // the upper body's skin
    const BONE = ['#6a5e4a', '#c8bc9e', '#ece2c8'], OUT = '#0c0a10';
    const cx = 30, by = 51, GA = G.Gait && G.Gait.four(pose, { k: c._k, A: 9.6, up: 5, leg: 18, bob: 2.2, hn: -7.2, hf: -8.4, fn: 11, ff: 8.6, L: 3.6, fc: 0.3, z: 2.6, kind: 'hoof' }), Qg = GA || {}, bob = GA ? 0.8 - GA.bob : Math.abs(cw) * 0.8; if (GA) { for (const F of GA.feet) F.X += cx; G.Gait.rock(g, GA, cx, by - 18, 0.06); }
    const bodyY = by - 18 + bob, rx = cx - 10, fx = cx + 9;  // barrel centre line, rump and chest x
    const a0 = ph * Math.PI / 2;
    const B = A.beastKit(P, g), HL = B.legs(by + 0.5, { z: 1.16, hoof: '#08060a', stride: 1.2, gait: GA });
    const leg = (x0, phs, near, hind) => { const col = near ? H[1] : H[0], o = { still: !!atk || shoot, push: near ? 0 : hind ? 2 : -2, F: hind ? (near ? Qg.hn : Qg.hf) : near ? Qg.fn : Qg.ff }, q = hind ? HL.hind(x0, bodyY + 0.6, phs, col, near, o) : HL.fore(x0, bodyY + 1.4, phs, col, near, o);
      P.l(q.F[0] - 0.9, q.F[1] - 0.6, q.F[0] + 1, q.F[1] - 0.6, 0.5, '#5a5464'); P.p([[q.F[0] - 1.6, q.F[1] - 1], [q.F[0] - 2.6, q.F[1] + 0.8], [q.F[0] - 0.4, q.F[1] - 0.6]], H[2]); }; // hoof rim, feathered fetlock
    A.glowBase(g, cx, bodyY); P.lay('legF'); leg(rx + 2, a0 + Math.PI, false, true); leg(fx - 1, a0, false, false);
    // the serrated tail: from the rump, curling up behind; raised high over the back, then lashed forward over it in melee
    const tailPts = atk === 1 ? curve(rx - 2, bodyY - 3, rx - 11, bodyY - 26, rx + 8, bodyY - 32, 12)
      : atk === 2 ? curve(rx - 2, bodyY - 3, rx + 2, bodyY - 34, fx + 10, bodyY - 16, 12)
        : curve(rx - 2, bodyY - 2, rx - 13, bodyY - 2 + sw, rx - 12 + sw * 1.5, bodyY - 17 - bob, 12);
    const teeth = tier >= 3 ? 9 : tier >= 2 ? 7 : 5, tl = tier >= 3 ? 3.4 : tier >= 2 ? 2.8 : 2.3;
    P.lay('tail'); for (let i = 2; i < tailPts.length - 1 && i < 2 + teeth; i++) { // saw teeth along the outer edge (drawn first: the tail overlaps their roots)
      const [x1, y1] = tailPts[i], [x2, y2] = tailPts[i + 1], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = dy / L, ny = -dx / L;
      P.p([[x1 + nx * 0.6, y1 + ny * 0.6], [x1 + nx * (tl + 1) + dx * 0.7, y1 + ny * (tl + 1) + dy * 0.7], [x2 + nx * 0.6, y2 + ny * 0.6]], OUT);
      P.p([[x1 + nx * 0.8, y1 + ny * 0.8], [x1 + nx * tl + dx * 0.6, y1 + ny * tl + dy * 0.6], [x2 + nx * 0.8, y2 + ny * 0.8]], tier >= 3 ? '#c4c0d0' : BONE[1]);
    }
    P.rim(() => tailPts.forEach(([x, y], i) => P.e(x, y, Math.max(0.9, 2.6 - i * 0.15) + 0.6, Math.max(0.9, 2.6 - i * 0.15) + 0.6, OUT)));
    tailPts.forEach(([x, y], i) => { const w = Math.max(0.9, 2.6 - i * 0.15); P.e(x, y, w, w, i % 2 ? H[1] : H[2]); });
    const tip = tailPts[tailPts.length - 1], tp2 = tailPts[tailPts.length - 2], ta = Math.atan2(tip[1] - tp2[1], tip[0] - tp2[0]), bl = tier >= 3 ? 6 : 4.8;
    P.p([[tip[0] - Math.sin(ta) * 1.9, tip[1] + Math.cos(ta) * 1.9], [tip[0] + Math.cos(ta) * (bl + 0.8), tip[1] + Math.sin(ta) * (bl + 0.8)], [tip[0] + Math.sin(ta) * 1.9, tip[1] - Math.cos(ta) * 1.9]], OUT);
    P.p([[tip[0] - Math.sin(ta) * 1.5, tip[1] + Math.cos(ta) * 1.5], [tip[0] + Math.cos(ta) * bl, tip[1] + Math.sin(ta) * bl], [tip[0] + Math.sin(ta) * 1.5, tip[1] - Math.cos(ta) * 1.5]], BONE[2]); // the blade at the tip
    // the barrel (horse body): deep chest, tucked belly, round rump
    const bar = []; for (let i = 0; i <= 6; i++) { const s = i / 6; bar.push([rx + (fx - rx) * s, bodyY - 1 + Math.sin(s * Math.PI) * 0.4, 5.8 + (s > 0.7 ? (s - 0.7) * 3 : 0), 5.6 + (s > 0.7 ? (s - 0.7) * 2.4 : 0) - Math.sin(s * Math.PI) * 0.6]); }
    P.lay('body', { zs: 0.95 }); P.rim(() => bar.forEach(([x, y, a, b]) => P.e(x, y, a + 0.7, b + 0.7, OUT))); bar.forEach(([x, y, a, b]) => P.e(x, y, a, b, H[0]));
    B.er((rx + fx) / 2, bodyY - 1.4, 11.4, 4.9, 0.02, H[1]); B.vol(fx, bodyY - 0.6, 6.6, 6.2, 0.1, H[1], { lo: -0.45, hi: 0.22 }); B.vol(rx, bodyY - 0.8, 6, 5.6, -0.1, H[1], { lo: -0.4, hi: 0.18 });
    B.er(cx - 1, bodyY - 5, 6.6, 0.9, 0.03, H[2]); for (let i = 0; i < 4; i++) B.arc(cx - 4 + i * 2.2, bodyY + 0.6, 1.8, 3.8, 0.15, -0.8, 1, H[0], 0.6); // the lit back, ribs
    if (tier >= 2) { // bronze (T2) / black steel (T3) plates over the back
      const pc = tier >= 3 ? ['#16141c', '#34303c', '#5e5868'] : ['#4a3016', '#8a5a26', '#c08a44'];
      for (let i = 0; i < 4; i++) { const x = rx + 1.5 + i * 4.4; P.e(x, bodyY - 4.6, 3, 2.1, pc[0]); P.e(x - 0.4, bodyY - 5.2, 2.3, 1.2, pc[1]); P.px(x - 1, bodyY - 5.6, pc[2]); }
      P.l(rx + 1, bodyY - 2.6, fx - 1, bodyY - 2.6, 0.6, pc[0]);
    }
    P.lay('legN'); leg(rx + 4, a0, true, true); leg(fx + 1, a0 + Math.PI, true, false);
    // the upper body rising from the chest
    const lean = atk === 2 ? 2 : atk === 1 ? -1.4 : shoot ? 1 : 0;
    const wx = fx + 2.4 + lean * 0.4, wy = bodyY - 4;      // waist
    const tx = wx + lean * 0.8, ty = wy - 9.5;              // chest
    // far arm (behind the torso)
    const fs = [tx + 3, ty - 1.2], fh = shoot ? [tx + 8, ty + 5] : atk === 1 ? [tx + 10.4, ty - 5.6] : atk === 2 ? [tx + 9.4, ty + 3.6] : [tx + 6.2, ty + 6.4]; // (at the front edge of the chest, behind it and the face)
    const fe = [(fs[0] + fh[0]) / 2 - 1.2, (fs[1] + fh[1]) / 2 + 0.6];
    P.lay('armF', { z: -0.85 }); limbO(P, fs[0], fs[1], fe[0], fe[1], 1.5, 1.2, SK[0], OUT); limbO(P, fe[0], fe[1], fh[0], fh[1], 1.2, 1, SK[0], OUT);
    // torso: tapering from broad shoulders to the waist where it meets the horse
    P.lay('torso', { zs: 1.25 }); for (const [x, y, a, b] of [[wx, wy - 0.6, 3.8, 3.2], [(wx + tx) / 2, (wy + ty) / 2 - 0.6, 4.2, 3.8], [tx, ty, 4.9, 4]]) P.rim(() => P.e(x, y, a + 0.7, b + 0.7, OUT));
    blob(P, wx, wy - 0.6, 3.8, 3.2, SK); B.vol((wx + tx) / 2, (wy + ty) / 2 - 0.2, 4, 4.2, 0, SK[1], { lo: -0.4, hi: 0.12 }); B.vol(tx - 0.4, ty - 0.4, 5, 4.1, 0, SK[1], { lo: -0.4, hi: 0.2 }); B.vol(tx + 2.3, ty, 2.8, 2.3, 0.1, SK[1], { lo: -0.34, hi: 0.34 }); // back, belly and a heavy chest
    P.l(tx + 1.6, ty + 2.4, tx + 1.8, ty + 7.6, 0.55, SK[0]); for (let i = 0; i < 3; i++) { P.l(tx - 0.8, ty + 3.8 + i * 1.7, tx + 3.6, ty + 3.8 + i * 1.7, 0.5, SK[0]); P.px(tx + 2.6, ty + 3.2 + i * 1.7, SK[2]); } // pecs and abs
    // head: horned, a jutting jaw; a mane of sparks (glow) behind
    const hx = tx + 1.8 + lean * 0.4, hy = ty - 7.4;
    // near arm: thrown forward with a spark in the hand (shoot), raised (windup), striking or hanging
    const ns = [tx - 0.8, ty - 0.6];
    const nh = shoot ? [tx + 10.4, ty - 2.6] : atk === 1 ? [tx - 4.6, ty - 10] : atk === 2 ? [tx + 7.4, ty + 2.6] : [tx + 1.8, ty + 7.2];
    const ne = shoot ? [tx + 4.8, ty + 1.4] : atk === 1 ? [tx - 6, ty - 4] : [(ns[0] + nh[0]) / 2 + 1.2, (ns[1] + nh[1]) / 2 + 0.4];
    const headOn = () => {
    P.lay('neck'); P.rim(() => P.e(hx - 0.8, hy + 3.4, 1.9, 1.9, OUT)); P.e(hx - 0.8, hy + 3.2, 1.6, 1.6, SK[1]); // neck
    P.lay('head'); P.rim(() => P.e(hx, hy, 3.8, 3.5, OUT)); blob(P, hx, hy, 3.4, 3.1, SK);
    P.p([[hx + 1, hy - 0.6], [hx + 4.6, hy + 0.8], [hx + 3.8, hy + 2.6], [hx + 0.8, hy + 2.2]], SK[1]); // jutting jaw
    P.l(hx + 1.2, hy + 1.7, hx + 4, hy + 1.7, 0.5, '#1a0606'); P.px(hx + 2, hy + 1.2, BONE[2]); P.px(hx + 3.2, hy + 1.2, BONE[2]);
    P.e(hx + 1.6, hy - 1.6, 2.2, 0.7, SK[0]); // brow
    const hl = tier >= 3 ? 7.2 : tier >= 2 ? 6.2 : 4.8;
    A.faceMarks(g, { r: 3.5, eyes: [[hx + 2.00, hy + -0.70, 1.33, 1.13, 0, '#e8f8ff']] });
    P.lay('wingN', { root: [hx - 1.4, hy - 2.4], z: 0, zp: 1.6 * c._k, out: 0.6, t: 0.8 * c._k }); horn(P, hx - 1.4, hy - 2.4, -1, -0.45, hl, 1.05, BONE[2], BONE[0]); P.lay('wingF', { root: [hx + 0.6, hy - 2.8], z: -1e-4, zp: 1.6 * c._k, out: 0.6, t: 0.8 * c._k }); horn(P, hx + 0.6, hy - 2.8, -0.35, -1, hl * 0.85, 1, BONE[2], BONE[0]);
    P.lay('neck'); if (tier >= 2) { P.e(hx - 2.4, hy + 4.6, 2.8, 1.3, tier >= 3 ? '#26222e' : '#8a5a26'); P.px(hx - 2.6, hy + 4, tier >= 3 ? '#5e5868' : '#c08a44'); } // gorget
    };
    const armOn = () => {
    P.lay('armN', { z: 0.85 }); limbO(P, ns[0], ns[1], ne[0], ne[1], 1.7, 1.35, SK[1], OUT); limbO(P, ne[0], ne[1], nh[0], nh[1], 1.35, 1.1, SK[1], OUT);
    P.e(ns[0] - 0.3, ns[1] - 0.8, 1.7, 1.2, SK[2]); // lit shoulder
    if (tier >= 2) { const mx = ne[0] + (nh[0] - ne[0]) * 0.5, my = ne[1] + (nh[1] - ne[1]) * 0.5; P.e(mx, my, 1.7, 1.3, tier >= 3 ? '#26222e' : '#8a5a26'); P.px(mx - 0.4, my - 0.6, tier >= 3 ? '#5e5868' : '#c08a44'); } // bracer
    claws(P, nh[0], nh[1], shoot ? -0.4 : atk === 1 ? -1.6 : 0.8, 3, 1.5, BONE[1]);
    };
    headOn(); armOn(); // (the arm toward you goes over everything; the far one, drawn first, stays behind body and face)
    fin(c, g, 361 + ph * 5 + tier * 11 + atk * 19 + (shoot ? 29 : 0), { noise: 0.13 });
    glow(c, (Q) => {
      Q.px(hx + 1.4, hy - 0.8, '#e8f8ff'); Q.px(hx + 2.6, hy - 0.6, '#9ad8ff'); // eyes
      const V = [[rx - 2, bodyY - 1, rx + 2, bodyY + 1], [rx + 2, bodyY + 1, rx + 6, bodyY - 1.6], [cx - 3, bodyY + 1.6, cx + 1, bodyY - 0.6], [cx + 1, bodyY - 0.6, cx + 5, bodyY + 1.6], [fx - 1, bodyY - 2, fx + 2, bodyY + 1.4], [rx + 5, bodyY + 3, rx + 8, bodyY + 4]];
      V.slice(0, tier >= 3 ? 6 : tier >= 2 ? 5 : 4).forEach(([x1, y1, x2, y2]) => Q.l(x1, y1, x2, y2, 0.5, tier >= 3 ? '#c8ecff' : '#7ab8ff')); // lightning veins in the hide
      for (let i = 0; i < (tier >= 2 ? 5 : 4); i++) { const x = hx - 2.8 - i * 1.3, y = hy - 1.4 + i * 1.7 + ((ph + i) % 2) * 0.6; Q.l(x, y, x - 1.8, y - 1.4, 0.5, i % 2 ? '#e8f8ff' : '#9ad8ff'); } // a mane of sparks
      if (tier >= 3) { for (let i = 0; i < 3; i++) Q.l(hx - 1.4 + i * 1.5, hy - 3.6, hx - 1 + i * 1.5, hy - 6.2 - (i % 2), 0.5, '#e8f8ff'); for (let i = 0; i < 4; i++) Q.px(rx + 1.5 + i * 4.4, bodyY - 4.8, '#7ab8ff'); } // crown of lightning, runes
      for (let i = 3; i < tailPts.length; i += 3) { const [x, y] = tailPts[i]; Q.px(x, y, atk ? '#e8f8ff' : '#7ab8ff'); } // the charged tail
      if (atk) { Q.l(tip[0], tip[1], tip[0] + 2.4, tip[1] - 2.4, 0.5, '#e8f8ff'); Q.l(tip[0], tip[1], tip[0] - 1.8, tip[1] + 2.6, 0.5, '#9ad8ff'); Q.l(tip[0], tip[1], tip[0] + 3, tip[1] + 1, 0.5, '#c8ecff'); }
      if (shoot) { Q.e(nh[0] + 1.4, nh[1] - 0.6, 1.7, 1.7, '#c8ecff'); Q.px(nh[0] + 1.4, nh[1] - 0.6, '#ffffff'); for (let i = 0; i < 4; i++) { const a = i * 1.57 + ph; Q.l(nh[0] + 1.4, nh[1] - 0.6, nh[0] + 1.4 + Math.cos(a) * 3.2, nh[1] - 0.6 + Math.sin(a) * 3.2, 0.5, '#9ad8ff'); } }
    });
    return frame(c, cx, by + 0.6, 42, hx + 1, hy, 4.6);
  }

  A.register('dm_dretch', dretch);
  A.register('dm_gorehowler', gorehowler);
  A.register('dm_stormhoof', stormhoof, { shoot: true });
})();
