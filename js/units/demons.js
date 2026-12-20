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
    imp: { name: 'Imp', race: 'Demons', cls: 'assassin', rarity: 'common', count: 3, hp: 5, atk: 1.6, armor: 0,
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
    hound_rider: { name: 'Hellhound Rider', race: 'Demons', cls: 'brawler', rarity: 'rare', count: 1, hp: 75, atk: 8.5, armor: 25,
      range: 18, speed: 40, aspd: 1.1, cost: 3, sprite: 'dm_rider', weapon: 'spear', rad: 11, foot: [4, 'paw'],
      dmgType: 'fire', resist: { fire: 0.75 }, biomes: FIRE,
      ability: { id: 'infernal_charge', mana: 55, name: 'Infernal Charge', desc: 'Charges through the enemy line, goring and burning everything in its path.',
        up: ['T2: Hits much harder and knocks enemies aside.', 'T3: Leaves a trail of fire behind the charge.'] } },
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
      range: 28, speed: 26, aspd: 1.4, cost: 9, sprite: 'dm_balor', weapon: 'sword', fly: true, poise: 220, big: true, rad: 24, foot: [7, 'claw'],
      dmgType: 'fire', resist: { fire: 1, lightning: 0.5 }, passive: 'balor', biomes: ['throne', 'hell'],
      ability: { id: 'balor_wrath', mana: 70, name: "Balor's Wrath", desc: 'Takes wing, splits the sky with its lightning sword, lashes the field with its fire whip and lands in an explosion of flame. Wreathed in fire, and explodes when slain.',
        up: ['T2: More lightning jumps; the whip drags enemies in.', 'T3: A bigger landing explosion.'] } },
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
    const dmg = u.atk * u.ap * (tier >= 3 ? 2.6 : tier >= 2 ? 2.2 : 1.8);
    api.damage(u, t, dmg, { type: 'poison' });
    stat(api, t, 'poison', 4, (tier >= 2 ? 2.4 : 1.6) * u.ap, u);
    sparks(api, t.x, headY(t), '#7dff5a', 8); api.FX.ring(t.x, t.y, 10, '#7dff5a');
    if (tier >= 2) {
      const o = api.nearest(t, api.enemies(u).filter((v) => v !== t && api.dist(v, t) < 42));
      if (o) { stat(api, o, 'poison', 3, 1.6 * u.ap, u); sparks(api, o.x, headY(o), '#7dff5a', 5); }
    }
    if (tier >= 3) api.heal(u, u.maxhp * 0.3);
    api.S.play('slash');
  };

  AB.lemure_reform = (api, u, t, tier) => {
    api.heal(u, u.maxhp * (tier >= 2 ? 0.5 : 0.4));
    sparks(api, u.x, u.y - 8, '#ff7a5a', 6); api.FX.ring(u.x, u.y, 9, '#c04a5e');
    if (tier >= 2) api.buff(u, 'armor', 20, 4);
    if (tier >= 3 && api.summon) { const s = api.summon(u, 'lemure', 1, u.x - u.face * 8, u.y + 6, { life: 20 }); if (s) api.FX.smoke(s.x, s.y - 4); }
    api.S.play('splat');
  };

  const fear = (api, v, dur) => { if (!v || !v.alive || v.stunImm) return; v.stun = Math.max(v.stun || 0, dur); api.text(v.x, headY(v) - 6, 'TERRIFIED', '#c070ff', 0.8); sparks(api, v.x, headY(v), '#c070ff', 4); };
  AB.quasit_scare = (api, u, t, tier) => {
    if (!t || !t.alive) return;
    fear(api, t, 1.2);
    api.damage(u, t, u.atk * u.ap * 1.6, { type: 'poison' });
    stat(api, t, 'poison', 3, 1.2 * u.ap, u);
    if (tier >= 2) api.enemies(u).filter((v) => v !== t && api.dist(v, t) < 46).slice(0, 2).forEach((v) => fear(api, v, 1));
    if (tier >= 3) { u.invis = 2.5; u.tgt = null; api.FX.smoke(u.x, u.y - 6); }
    api.S.play('crit');
  };

  // shared cone-breath channel used by the hound and Cerberus
  function breathChannel(api, u, t, o) {
    let tick = 0;
    api.S.play('roar'); api.S.play('whoosh');
    api.channel(u, o.dur, (api, u, dt) => {
      const tgt = u.tgt && u.tgt.alive ? u.tgt : api.nearest(u, api.enemies(u)); if (!tgt) return;
      u.face = Math.sign(tgt.x - u.x) || u.face; u.swing = 0.2;
      const base = Math.atan2(tgt.y - u.y, tgt.x - u.x);
      const mx = u.x + u.face * o.mouth, my = u.y, mz = (u.alt || 0) + o.mz;
      for (const h of o.heads) {
        const ang = base + h.off + Math.sin(api.B.time * 4 + h.off * 3) * 0.12;
        if (h.type === 'fire') for (let i = 0; i < 2; i++) api.FX.flame(mx, my, mz, ang + (api.R() - 0.5) * 0.45, o.len);
        else for (let i = 0; i < 3; i++) part(api, { x: mx, y: my, z: mz, vx: Math.cos(ang + (api.R() - 0.5) * 0.4) * 160, vy: Math.sin(ang + (api.R() - 0.5) * 0.4) * 96, vz: -mz * 1.2, life: o.len / 160, c: h.type === 'poison' ? (api.R() < 0.5 ? '#7dff5a' : '#3a9a2a') : (api.R() < 0.5 ? '#bfe8ff' : '#6a8aff'), s: 2 });
      }
      tick -= dt; if (tick > 0) return; tick = 0.15;
      for (const h of o.heads) {
        const ang = base + h.off;
        if (h.type === 'fire') for (let s = 0.35; s <= 1; s += 0.3) api.T.ignite(mx + Math.cos(ang) * o.len * s, my + Math.sin(ang) * o.len * s, 6 + s * 6, o.linger ? 0.9 : 0.5);
        for (const v of inCone(api, u, mx, my, ang, o.len, o.half)) {
          api.damage(u, v, u.atk * u.ap * o.mul, { type: h.type === 'fire' ? 'fire' : h.type, fire: h.type === 'fire', pierce: true });
          if (h.type === 'fire') { if (v.alive) { v.burn = Math.max(v.burn || 0, o.burn); stat(api, v, 'burn', o.burn, 2 * u.ap, u); } }
          else stat(api, v, h.type, h.type === 'lightning' ? 0.4 : 3, 2 * u.ap, u);
        }
      }
    });
  }
  AB.hound_breath = (api, u, t, tier) => breathChannel(api, u, t, {
    dur: tier >= 3 ? 1.5 : tier >= 2 ? 1.2 : 0.9, len: tier >= 2 ? 62 : 46, half: tier >= 2 ? 0.42 : 0.34, mouth: 12, mz: 6,
    mul: 0.42, burn: tier >= 3 ? 4 : 2.5, linger: tier >= 3, heads: [{ off: 0, type: 'fire' }] });

  AB.cerberus_breath = (api, u, t, tier) => breathChannel(api, u, t, {
    dur: tier >= 2 ? 1.8 : 1.4, len: tier >= 2 ? 92 : 76, half: 0.26, mouth: 24, mz: 14, mul: 0.36, burn: 3.5, linger: tier >= 2,
    heads: [{ off: -0.36, type: tier >= 3 ? 'poison' : 'fire' }, { off: 0, type: 'fire' }, { off: 0.36, type: tier >= 3 ? 'lightning' : 'fire' }] });

  AB.infernal_charge = (api, u, t, tier) => {
    if (!t || !t.alive) return;
    const dx = t.x - u.x, dy = t.y - u.y, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d, len = Math.min(170, d + 50);
    const x0 = u.x, y0 = u.y;
    u.vx = nx * 260; u.vy = ny * 260; u.face = Math.sign(nx) || u.face;
    api.S.play('roar'); api.FX.dust(u.x, u.y, 10);
    const hitList = api.enemies(u).filter((v) => {
      const px = v.x - x0, py = v.y - y0, along = px * nx + py * ny, perp = Math.abs(px * ny - py * nx);
      return along > -4 && along < len && perp < 14 + v.rad;
    });
    for (const v of hitList) {
      api.damage(u, v, u.atk * u.ap * (tier >= 2 ? 2.6 : 2), { type: 'fire', fire: true, knock: tier >= 2 ? 70 : 30 });
      if (v.alive) { v.burn = Math.max(v.burn || 0, 2.5); stat(api, v, 'burn', 2.5, 2 * u.ap, u); }
    }
    if (tier >= 3) for (let s = 0; s <= 1; s += 0.15) api.T.ignite(x0 + nx * len * s, y0 + ny * len * s, 7, 0.9);
  };

  AB.chain_whirl = (api, u, t, tier) => {
    const R = tier >= 2 ? 44 : 36; let tick = 0, ang = 0;
    api.S.play('swish');
    u._ropeHide = api.B.time + 1.65; // the held chains are swapped for the whirling ones
    const spec = Object.assign({}, CD_CHAIN[tier] || CD_CHAIN[1], { len: R, segs: 11, g: 0, damp: 0.9, stiff: 0.22 });
    for (let k = 0; k < 2; k++) { const off = k * Math.PI; // ground-plane ropes, drawn 12 px up: they sweep round the devil and trail behind the spin
      api.rope({ s: spec, u, life: 1.6, fade: 0.2, z: 12, ground: null,
        a: () => [u.x + Math.cos(ang + off) * 3, u.y + Math.sin(ang + off) * 1.6],
        b: () => [u.x + Math.cos(ang + off - 0.35) * R, u.y + Math.sin(ang + off - 0.35) * R * 0.55], pull: 0.55 }); }
    api.channel(u, 1.6, (api, u, dt, el) => {
      u.swing = 0.12; ang += dt * 14; u.spinFor = 0.12; u.spinRate = 14; u.spinTrail = 0; // the devil turns with its chains (they are the trail)
      if (api.R() < dt * 20) { const a = ang + (api.R() < 0.5 ? 0 : Math.PI) - 0.45; part(api, { x: u.x + Math.cos(a) * R, y: u.y + Math.sin(a) * R * 0.55, z: 12, life: 0.12, c: '#fff4c0', s: 1, fade: 1 }); } // sparks off the hooks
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
          api.text(far.x, headY(far) - 6, 'HOOKED!', '#ff8a8a', 1);
        }
      }
    });
    u._hooked = false;
  };

  AB.balor_wrath = (api, u, t, tier) => {
    let tickW = 0, struck = false, landed = false;
    api.S.play('roar');
    u.hover = true; u._ropeHide = api.B.time + 2.7; // the held whip is replaced by the lashes
    api.channel(u, 2.6, (api, u, dt, el) => {
      const tgt = u.tgt && u.tgt.alive ? u.tgt : api.nearest(u, api.enemies(u));
      if (tgt) u.face = Math.sign(tgt.x - u.x) || u.face;
      u.swing = 0.2;
      for (let i = 0; i < 2; i++) api.FX.fireBit(u.x + (api.R() - 0.5) * u.rad * 2, u.y - (u.alt || 0) - api.R() * u.spr.h * 0.8, 0, 2);
      // lightning sword: chain lightning
      if (!struck && el > 0.6 && tgt) {
        struck = true;
        let cur = tgt, dmg = u.atk * u.ap * 1.6; const hit = new Set(), pts = [[u.x + u.face * 30, u.y - (u.alt || 0) - u.spr.h * 0.75]];
        for (let k = 0; k < (tier >= 2 ? 7 : 5) && cur; k++) {
          hit.add(cur); pts.push([cur.x, headY(cur)]);
          api.damage(u, cur, dmg, { type: 'lightning' }); stat(api, cur, 'lightning', 0.4, 1, u);
          dmg *= 0.85; cur = api.enemies(u).filter((v) => !hit.has(v) && api.dist(v, cur) < 90).sort((a, b) => api.dist(a, cur) - api.dist(b, cur))[0];
        }
        if (api.B.bolts) api.B.bolts.push({ pts, t: 0.4 });
        api.S.play('zap'); api.B.shake = Math.max(api.B.shake || 0, 6);
      }
      // fire whip lashes
      if (el > 1.1 && el < 2.1) {
        tickW -= dt;
        if (tickW <= 0 && tgt) {
          tickW = 0.3; api.S.play('whoosh');
          const ang = Math.atan2(tgt.y - u.y, tgt.x - u.x);
          { // the fire whip: drawn back over the shoulder, snapped at the target, then let fly
            const hand = () => (G.Motion ? G.Motion.hand(u, u.x - u.face * 12, u.y - (u.alt || 0) - u.spr.h * 0.66) : [u.x - u.face * 12, u.y - (u.alt || 0) - u.spr.h * 0.66]), tx = tgt.x, ty = tgt.y - 3;
            api.rope({ s: BALOR_LASH, u, life: 0.5, fade: 0.16, ground: () => u.y + 1, a: hand, pull: 0.42,
              b: (fr) => { const [hx2, hy2] = hand(); return fr.age < 0.08 ? [hx2 - u.face * 40, hy2 - 34] : fr.age < 0.22 ? [tx, ty] : null; } });
          }
          const hits = inCone(api, u, u.x, u.y, ang, 80, 0.85);
          for (const v of hits) { api.damage(u, v, u.atk * u.ap * 0.55, { type: 'fire', fire: true }); if (v.alive) { v.burn = Math.max(v.burn || 0, 2.5); stat(api, v, 'burn', 2.5, 3 * u.ap, u); } }
          if (tier >= 2) { const far = hits.filter((v) => !api.flying(v) && !v.stunImm).sort((a, b) => api.dist(u, b) - api.dist(u, a))[0]; if (far) { const d = api.dist(u, far) || 1; far.vx = (u.x - far.x) / d * 140; far.vy = (u.y - far.y) / d * 80; } }
        }
      }
      // land in an explosion of flame
      if (!landed && el > 2.3) {
        landed = true; u.hover = false;
        api.explode(u.x + u.face * 10, u.y, tier >= 3 ? 58 : 44, u.atk * u.ap * 1.2, u, { ignite: 1, crater: true, knock: 60, type: 'fire' });
      }
    });
  };

  // Balor: burning aura, takes wing when its target flies, death throes explosion
  PS.balor = {
    onStart(api, u) { u._auraT = 0; },
    onTick(api, u, dt) {
      u._auraT = (u._auraT || 0) - dt;
      if (api.R() < dt * 10) api.FX.fireBit(u.x + (api.R() - 0.5) * u.rad * 2.2, u.y - (u.alt || 0) - api.R() * u.spr.h * 0.9, 0, 2);
      if (!u.channel) u.hover = !!(u.tgt && u.tgt.alive && api.flying(u.tgt));
      if (u._auraT > 0) return; u._auraT = 1;
      for (const v of api.enemies(u)) if (api.dist(u, v) < 38 + v.rad) { api.damage(u, v, u.atk * 0.12, { type: 'fire', fire: true }); if (v.alive) stat(api, v, 'burn', 1.5, 2, u); }
    },
    onDeath(api, u) {
      api.text(u.x, u.y - u.spr.h, 'DEATH THROES', '#ff6a1a', 1.4);
      api.explode(u.x, u.y, 72, u.atk * 1.5, u, { ignite: 1, crater: true, knock: 90, type: 'fire' });
      return false;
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
    const [o, g] = A.canvas(c.width, c.height); g.scale(c._k || K, c._k || K); fn(A.pen(g), g);
    const im = g.getImageData(0, 0, o.width, o.height), d = im.data;
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 90 ? 255 : 0;
    g.putImageData(im, 0, 0); c.getContext('2d').drawImage(o, 0, 0);
  }
  const frame = (c, ax, ay, h, fx, fy, fr) => { const k = c._k || K; return { c, ax: ax * k, ay: ay * k, h: h * k, face: { x: fx * k, y: fy * k, r: fr * k } }; };
  // three-tone blob: shadow body, mid tone up-left, highlight
  function blob(P, x, y, rx, ry, cols) {
    P.e(x, y, rx, ry, cols[0]);
    P.e(x - rx * 0.16, y - ry * 0.16, rx * 0.84, ry * 0.84, cols[1]);
    P.e(x - rx * 0.4, y - ry * 0.42, rx * 0.36, ry * 0.3, cols[2]);
  }
  // layered teardrop flame (4 tones); ph animates the flicker
  function flame(P, x, y, s, ph, hot) {
    const w = Math.sin(ph) * s * 0.3;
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
    const [c, g, P] = mk(34, 30, 0.66);
    const ph = pose.walk || 0, wing = pose.wing || (ph % 2 ? 2 : 1), sw = Math.sin(ph * Math.PI / 2);
    const SK = ['#6a1418', '#b02c2a', '#e06a52'], hornC = tier >= 3 ? '#2a2026' : '#e8d8b0', hornD = tier >= 3 ? '#140c10' : '#a89a70';
    const cx = 15, by = 23 - Math.abs(sw) * 0.8;
    // far wing
    const W1 = wing === 1 ? [[cx - 1, by - 10], [cx - 9, by - 21], [cx - 14, by - 18], [cx - 11, by - 14], [cx - 15, by - 12], [cx - 6, by - 9]]
      : [[cx - 1, by - 10], [cx - 12, by - 6], [cx - 15, by - 1], [cx - 10, by - 3], [cx - 9, by + 1], [cx - 4, by - 6]];
    P.p(W1, '#3a0c12'); for (let i = 1; i < 5; i++) P.l(W1[0][0], W1[0][1], W1[i][0], W1[i][1], 0.7, '#6a2224');
    const W2 = W1.map(([x, y], i) => i ? [x + 4 + (x - W1[0][0]) * 0.1, y - 1.5] : [x + 2, y - 0.5]); // near wing, still behind the body
    P.p(W2, '#7a1e22'); for (let i = 1; i < 5; i++) P.l(W2[0][0], W2[0][1], W2[i][0], W2[i][1], 0.9, '#b04a3e');
    for (let i = 1; i < 5; i += 2) P.p([[W2[i][0] - 0.8, W2[i][1] + 0.6], [W2[i][0], W2[i][1] - 1.6], [W2[i][0] + 0.8, W2[i][1] + 0.6]], '#e8d8b0');
    // tail with stinger
    const tw = pose.atk === 1 ? -6 : pose.atk === 2 ? 4 : sw * 1.5;
    const tp = curve(cx - 2, by - 4, cx - 10, by + 2, cx - 9 + tw * 0.3, by - 9 + tw, 7);
    tp.forEach(([x, y], i) => P.e(x, y, 1.2 - i * 0.08, 1.2 - i * 0.08, i % 2 ? SK[0] : SK[1]));
    const [sx, sy] = tp[tp.length - 1];
    P.p([[sx - 1.6, sy + 0.6], [sx + 0.3, sy - 2.8], [sx + 1.6, sy + 0.6]], '#2e7a22');
    if (tier >= 2) P.p([[sx - 0.8, sy + 1.6], [sx - 3, sy + 0.4], [sx - 0.6, sy + 0.6]], '#2e7a22');
    // legs: digitigrade, dangling while hovering
    P.l(cx - 1.5, by - 3, cx - 2.6 - sw, by, 1.5, SK[0]); P.l(cx - 2.6 - sw, by, cx - 1.6 - sw, by + 2, 1.2, SK[0]);
    P.l(cx + 1.5, by - 3, cx + 2.6 + sw, by, 1.6, SK[1]); P.l(cx + 2.6 + sw, by, cx + 3.6 + sw, by + 2, 1.3, SK[1]);
    P.p([[cx + 3 + sw, by + 1.6], [cx + 5.2 + sw, by + 2.6], [cx + 3 + sw, by + 2.8]], hornD);
    // back arm
    P.l(cx - 2, by - 9, cx - 4, by - 5, 1.4, SK[0]);
    // body: pot belly
    blob(P, cx, by - 6.5, 4.2, 4.6, SK); P.e(cx + 1, by - 5, 2.4, 2.6, '#c8484a');
    if (tier === 2) { P.l(cx - 3.6, by - 9.6, cx + 3.6, by - 4, 1.2, '#5a3a22'); P.l(cx + 3.4, by - 9.8, cx - 3, by - 4.2, 1.2, '#5a3a22'); for (const [x, y] of [[cx, by - 7], [cx - 2.4, by - 8.4], [cx + 2.2, by - 5.4]]) P.px(x, y, '#c8c8d0'); }
    if (tier >= 3) { P.e(cx + 0.4, by - 7, 4, 3.8, '#2a2026'); P.e(cx - 0.6, by - 8, 2.6, 2.2, '#3e3440'); P.r(cx - 4.6, by - 10.6, 3, 2, '#2a2026'); P.r(cx + 2, by - 10.6, 3, 2, '#2a2026'); }
    // head
    const hx = cx + 3, hy = by - 13.5;
    if (tier >= 2) { horn(P, hx - 2.2, hy - 3, -0.5, -1, tier >= 3 ? 7 : 5.5, tier >= 3 ? 1.6 : 1.2, hornC, hornD); horn(P, hx + 1.6, hy - 3.2, 0.4, -1, tier >= 3 ? 7 : 5.5, tier >= 3 ? 1.6 : 1.2, hornC, hornD); }
    else { P.p([[hx - 2.6, hy - 2.4], [hx - 3.6, hy - 6], [hx - 1.2, hy - 3.2]], hornC); P.p([[hx + 1.2, hy - 3.2], [hx + 2.2, hy - 6.6], [hx + 2.8, hy - 2.6]], hornC); }
    P.p([[hx - 3.4, hy - 0.6], [hx - 7.2, hy - 3.2], [hx - 3, hy + 1.2]], SK[1]); // pointed ear
    blob(P, hx, hy, 4.2, 3.8, SK);
    P.e(hx + 2.4, hy + 1.4, 2.6, 1.8, SK[1]); // snout
    P.p([[hx + 0.4, hy + 1.6], [hx + 4.8, hy + 1.2], [hx + 3, hy + 3.2]], '#2a0808'); // grin
    for (let i = 0; i < 3; i++) P.px(hx + 1.2 + i * 1.2, hy + 1.6, '#f4ecd0');
    P.l(hx - 0.6, hy - 1.6, hx + 3.6, hy - 0.8, 0.8, SK[0]); // brow
    // front arm + weapon
    const aa = pose.atk === 1 ? -2.2 : pose.atk === 2 ? 0.1 : 0.7 + sw * 0.15;
    const ex = cx + 3 + Math.cos(aa) * 5, ey = by - 9 + Math.sin(aa) * 5;
    P.l(cx + 2.5, by - 9, ex, ey, 1.5, SK[1]);
    if (tier >= 2) { // pitchfork / flaming trident
      const L = tier >= 3 ? 13 : 11, wx = ex + Math.cos(aa - 0.9) * L, wy = ey + Math.sin(aa - 0.9) * L;
      P.l(ex - Math.cos(aa - 0.9) * 4, ey - Math.sin(aa - 0.9) * 4, wx, wy, 0.9, tier >= 3 ? '#2a2026' : '#6a4a2e');
      const nx = -Math.sin(aa - 0.9), ny = Math.cos(aa - 0.9);
      for (const o of tier >= 3 ? [-1.6, 0, 1.6] : [-1.2, 1.2]) P.l(wx + nx * o, wy + ny * o, wx + nx * o + Math.cos(aa - 0.9) * 3, wy + ny * o + Math.sin(aa - 0.9) * 3, 0.8, tier >= 3 ? '#3a3036' : '#b8bcc4');
      c._prong = [wx + Math.cos(aa - 0.9) * 3, wy + Math.sin(aa - 0.9) * 3];
    }
    for (let i = 0; i < 3; i++) P.l(ex, ey, ex + 1.6, ey - 0.8 + i * 0.8, 0.5, hornD); // claws
    fin(c, g, 41 + ph + tier * 7);
    glow(c, (Q) => {
      Q.px(hx + 1.4, hy - 0.6, '#ffe040'); Q.px(hx + 3.2, hy - 0.4, '#ffe040');
      Q.px(sx, sy - 1, '#9aff6a');
      if (tier >= 3) {
        for (const [x, y] of [[cx - 1, by - 8], [cx + 1, by - 6], [cx + 2, by - 8], [cx - 2, by - 6]]) Q.px(x, y, '#ff8a1a');
        if (c._prong) flame(Q, c._prong[0], c._prong[1] + 1, 1.6, ph * 1.7 + 1, true);
      }
    });
    return frame(c, cx, by + 3, 26, hx, hy, 5);
  }

  // ======================================================================================
  // LEMURE: T1 molten blob · T2 iron shackles and dragging chain · T3 fused bone armor, spiked collar, visible molten core
  // ======================================================================================
  function lemure(pose, tier) {
    const [c, g, P] = mk(30, 26, 0.72);
    const ph = pose.walk || 0, wob = Math.sin(ph * Math.PI / 2), atk = pose.atk || 0;
    const F = ['#6e1e34', '#a83a50', '#e07a84'];
    const cx = 14, by = 22, sq = 1 + wob * 0.06;
    P.e(cx, by, 10, 2.6, F[0]); P.e(cx - 2, by - 0.6, 6, 1.4, '#8a2a40'); // puddle
    for (const [x, w] of [[cx - 8, 1.2], [cx + 7, 1.4], [cx - 4, 1]]) P.e(x, by - 0.5, w * 1.6, w, F[1]);
    blob(P, cx, by - 7 * sq, 7.4 / sq, 7.2 * sq, F); // mound
    P.e(cx - 3, by - 12 * sq, 3, 2.4, F[1]); P.e(cx + 2, by - 4, 4, 2.6, '#8a2a44');
    for (const [x, y, l] of [[cx - 6, by - 6, 3], [cx + 6, by - 8, 4], [cx - 2, by - 2, 2]]) { P.l(x, y, x + 0.3, y + l, 1.2, F[1]); P.e(x + 0.3, y + l, 0.9, 1.1, F[1]); } // drips
    // malformed arm reaching forward
    const ar = atk === 1 ? [cx + 6, by - 15] : atk === 2 ? [cx + 13, by - 8] : [cx + 9 + wob, by - 6];
    P.l(cx + 4, by - 9, ar[0], ar[1], 2.6, F[1]); P.e(ar[0], ar[1], 1.9, 1.7, F[1]);
    for (let i = 0; i < 3; i++) P.l(ar[0], ar[1], ar[0] + 2, ar[1] - 1 + i, 0.6, '#f0d8c0');
    // face: hollow eyes, gaping mouth
    const hx = cx + 2, hy = by - 10 * sq;
    P.e(hx - 1.8, hy - 1, 1.3, 1.5, '#2a0810'); P.e(hx + 1.8, hy - 1.2, 1.2, 1.4, '#2a0810');
    P.e(hx, hy + 3, 2.2, 1.8 + (atk ? 0.6 : 0), '#2a0810'); P.px(hx - 1, hy + 2, '#f0e0c8'); P.px(hx + 1, hy + 2.2, '#f0e0c8');
    if (tier === 2) { // shackles + chain dragging behind
      for (const y of [by - 5, by - 11]) { P.e(cx, y, 7.6 - (y === by - 11 ? 1.4 : 0), 1.3, '#4a4a54'); P.e(cx - 1, y - 0.4, 6, 0.6, '#8a8a96'); }
      chain(P, [[cx - 7, by - 5], [cx - 11, by - 2], [cx - 14, by - 1]], '#8a8a96', '#4a4a54');
      P.r(ar[0] - 1.6, ar[1] - 0.6, 3, 1.4, '#5a5a66');
    }
    if (tier >= 3) { // fused bone plates + spiked iron collar
      for (const [x, y, a] of [[cx - 5, by - 13, -0.9], [cx - 1, by - 15, -0.3], [cx + 4, by - 14, 0.4]]) P.p([[x - 1.5, y + 1], [x + Math.sin(a) * 5, y - 5], [x + 1.5, y + 1]], '#e8dcc0');
      P.e(cx - 4, by - 7, 2.6, 3, '#d8ccb0'); P.e(cx - 4.4, by - 7.6, 1.6, 1.8, '#f0e8d0');
      P.e(cx + 1, by - 13.4, 5, 1.6, '#3a343c'); for (let i = 0; i < 4; i++) P.p([[cx - 3 + i * 2.4, by - 14], [cx - 2.4 + i * 2.4, by - 17], [cx - 1.6 + i * 2.4, by - 14]], '#6a6470');
    }
    fin(c, g, 53 + ph + tier * 5);
    glow(c, (Q) => {
      Q.px(hx - 1.6, hy - 1, '#ff9a2a'); Q.px(hx + 1.8, hy - 1.2, '#ff9a2a');
      if (tier >= 3) { Q.e(cx - 0.6, by - 6, 2.2, 2, '#ff6a1a'); Q.e(cx - 0.8, by - 6.4, 1.2, 1, '#ffd860'); }
    });
    return frame(c, cx, by + 1, 21, hx, hy, 5);
  }

  // ======================================================================================
  // QUASIT: T1 bare skulking imp · T2 leather wraps and a bone dagger · T3 hooded shadow cloak, dual obsidian blades, glowing runes
  // ======================================================================================
  function quasit(pose, tier) {
    const [c, g, P] = mk(28, 26, 0.8);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), atk = pose.atk || 0;
    const S = ['#2e3a24', '#5a7046', '#8ea870'];
    const cx = 12, by = 22 - Math.abs(Math.cos(ph * Math.PI / 2)) * 0.6;
    // tail
    curve(cx - 3, by - 5, cx - 10, by - 3, cx - 9, by - 11, 6).forEach(([x, y], i) => P.e(x, y, 0.9, 0.9, i % 2 ? S[0] : S[1]));
    if (tier >= 3) P.p([[cx - 6, by - 14], [cx + 8, by - 16], [cx + 9, by - 5], [cx + 3, by - 1], [cx - 7, by - 2]], '#1e1a2a'); // shadow cloak
    // legs (crouched)
    P.l(cx - 1.4, by - 5, cx - 3 - sw * 1.4, by - 2, 1.4, S[0]); P.l(cx - 3 - sw * 1.4, by - 2, cx - 2 - sw * 1.4, by, 1.2, S[0]);
    P.l(cx + 1.4, by - 5, cx + 3 + sw * 1.4, by - 2, 1.5, S[1]); P.l(cx + 3 + sw * 1.4, by - 2, cx + 4 + sw * 1.4, by, 1.3, S[1]);
    // hunched body
    blob(P, cx + 0.4, by - 8, 3.6, 4, S);
    for (let i = 0; i < 3; i++) P.px(cx - 1.6 + i, by - 11.4 - i * 0.3, S[0]); // spine nubs
    if (tier === 2) { P.l(cx - 2.6, by - 10, cx + 3, by - 6, 1, '#6a4a2e'); P.l(cx - 3, by - 6.6, cx + 3, by - 6.6, 1, '#6a4a2e'); }
    // head: big ears
    const hx = cx + 3, hy = by - 13;
    P.p([[hx - 2, hy - 1], [hx - 8, hy - 6], [hx - 2.6, hy + 1]], S[1]); P.p([[hx - 2.4, hy - 0.6], [hx - 6, hy - 4], [hx - 2.6, hy + 0.4]], '#a8506a');
    P.p([[hx + 1, hy - 2], [hx + 3, hy - 8], [hx + 2.6, hy - 1]], S[1]);
    blob(P, hx, hy, 3.4, 3.2, S);
    P.e(hx + 2.2, hy + 1.2, 1.8, 1.2, S[1]); P.l(hx + 0.6, hy + 2, hx + 3.4, hy + 1.8, 0.6, '#1a1a12');
    if (tier >= 3) { P.p([[hx - 4, hy - 1], [hx - 1, hy - 5.4], [hx + 3.6, hy - 3.6], [hx + 4, hy + 0.4], [hx + 1, hy - 2], [hx - 2.4, hy + 1]], '#2a2438'); for (let i = 0; i < 3; i++) P.p([[hx - 2 + i * 2, hy - 4.4], [hx - 1.4 + i * 2, hy - 7.2], [hx - 0.6 + i * 2, hy - 4.6]], '#e8dcc0'); }
    // arms with long claws / blades
    const aa = atk === 1 ? -2 : atk === 2 ? 0.15 : 0.9 + sw * 0.2;
    const bx = cx - 2, b2 = [bx - 2 + Math.cos(aa + 0.5) * 4, by - 9 + Math.sin(aa + 0.5) * 4];
    P.l(bx, by - 10, b2[0], b2[1], 1.2, S[0]);
    const ex = cx + 2.6 + Math.cos(aa) * 5.4, ey = by - 10 + Math.sin(aa) * 5.4;
    P.l(cx + 2, by - 10, ex, ey, 1.3, S[1]);
    const blade = (x, y, a, L, col) => { P.p([[x - Math.sin(a) * 0.9, y + Math.cos(a) * 0.9], [x + Math.cos(a) * L, y + Math.sin(a) * L], [x + Math.sin(a) * 0.9, y - Math.cos(a) * 0.9]], col); };
    if (tier === 1) for (let i = 0; i < 3; i++) P.l(ex, ey, ex + Math.cos(aa - 0.6) * 3, ey + Math.sin(aa - 0.6) * 3 + i * 0.7, 0.5, '#e8e0c8');
    if (tier === 2) blade(ex, ey, aa - 0.5, 6, '#e8dcc0');
    if (tier >= 3) { blade(ex, ey, aa - 0.5, 7, '#2a2232'); blade(b2[0], b2[1], aa + 0.2, 6, '#2a2232'); }
    fin(c, g, 67 + ph + tier * 3);
    glow(c, (Q) => {
      Q.px(hx + 1, hy - 0.6, '#d070ff'); Q.px(hx + 2.6, hy - 0.4, '#d070ff');
      if (tier >= 3) { Q.l(ex, ey, ex + Math.cos(aa - 0.5) * 5, ey + Math.sin(aa - 0.5) * 5, 0.5, '#b070ff'); for (const [x, y] of [[cx - 4, by - 9], [cx + 6, by - 12], [cx + 6, by - 7]]) Q.px(x, y, '#9a5aff'); }
    });
    return frame(c, cx, by + 1, 20, hx, hy, 4.5);
  }

  // ======================================================================================
  // HELLHOUND (also the Hellhound Rider's mount)
  // T1 bare burning hound · T2 spiked collar, scars, bigger mane · T3 iron infernal barding, molten runes, white-hot fire
  // ======================================================================================
  function drawHound(P, glows, ox, oy, s, ph, open, tier, hot, opt = {}) {
    const sw = Math.sin(ph * Math.PI / 2), F = ['#1a1418', '#34282e', '#5a464e'];
    const X = (x) => ox + x * s, Y = (y) => oy + y * s, S = (v) => v * s;
    // tail (flaming tip)
    curve(X(-12), Y(-11), X(-17), Y(-14), X(-19), Y(-19 + sw), 5).forEach(([x, y], i) => P.e(x, y, S(1.3 - i * 0.12), S(1.3 - i * 0.12), F[1]));
    glows.push((Q) => flame(Q, X(-19), Y(-18.5 + sw), S(1.8), ph * 1.9, hot));
    // far legs
    P.l(X(-8), Y(-7), X(-9 - sw * 2.5), Y(-1), S(2.4), F[0]); P.l(X(8), Y(-7), X(9 + sw * 2.5), Y(-1), S(2.2), F[0]);
    // body
    blob(P, X(0), Y(-10), S(11.5), S(5.6), F);
    P.e(X(-2), Y(-6.5), S(8), S(2.4), F[0]); // belly shadow
    for (let i = 0; i < 4; i++) P.l(X(-6 + i * 3), Y(-7.5), X(-5.4 + i * 3), Y(-6), S(0.6), '#4a3a40'); // ribs
    // neck + head
    blob(P, X(10), Y(-13), S(4.6), S(4.4), F);
    const hx = X(14), hy = Y(-15);
    blob(P, hx, hy, S(4.4), S(3.6), F);
    P.p([[hx + S(2), hy - S(1.4)], [hx + S(8.4), hy + S(0.2) - S(open * 0.6)], [hx + S(2.4), hy + S(1.6)]], F[1]); // snout
    P.p([[hx + S(1.8), hy + S(1.4)], [hx + S(7.6), hy + S(2.4 + open * 3.4)], [hx + S(1.6), hy + S(3)]], F[0]); // jaw
    if (open) { P.p([[hx + S(2.6), hy + S(1.4)], [hx + S(7), hy + S(1.6)], [hx + S(6.4), hy + S(3.8)]], '#5a0808'); }
    for (let i = 0; i < 3; i++) { P.px(hx + S(3.4 + i * 1.4), hy + S(1.2), '#f4ecd0'); P.px(hx + S(3.2 + i * 1.4), hy + S(2.6 + open * 2), '#f4ecd0'); }
    P.p([[hx - S(1.6), hy - S(2.4)], [hx - S(3.4), hy - S(7.6)], [hx + S(0.6), hy - S(3.2)]], F[1]); P.p([[hx + S(0.4), hy - S(3)], [hx + S(1), hy - S(7.8)], [hx + S(2.4), hy - S(2.8)]], F[1]); // ears
    // near legs + claws
    for (const [bx, o] of [[-7, sw], [9, -sw]]) { P.l(X(bx), Y(-7), X(bx + o * 2.6), Y(-0.5), S(2.6), F[1]); P.l(X(bx + o * 2.6), Y(-0.5), X(bx + o * 2.6 + 1.6), Y(0), S(1.4), '#c8b890'); }
    if (tier === 2) { // spiked collar + scars
      P.e(X(9.6), Y(-12.4), S(2.4), S(4), '#2a2226'); P.e(X(9.6), Y(-12.4), S(1.2), S(3.6), '#5a4a3a');
      for (let i = 0; i < 4; i++) P.p([[X(10.4), Y(-15.4 + i * 2)], [X(13.4), Y(-14.8 + i * 2)], [X(10.4), Y(-14.2 + i * 2)]], '#c8c8d0');
      P.l(X(-3), Y(-14), X(1), Y(-11), S(0.6), '#8a6a6e'); P.l(X(2), Y(-14.6), X(4), Y(-12), S(0.6), '#8a6a6e');
    }
    if (tier >= 3) { // iron barding: back plates, chanfron, spikes
      for (let i = 0; i < 4; i++) { P.e(X(-7 + i * 4.4), Y(-14.4), S(2.8), S(2.2), '#3a363e'); P.e(X(-7.6 + i * 4.4), Y(-15), S(1.6), S(1.1), '#6a6670'); P.p([[X(-8 + i * 4.4), Y(-15.6)], [X(-7 + i * 4.4), Y(-19.4)], [X(-6 + i * 4.4), Y(-15.6)]], '#8a8690'); }
      P.p([[hx - S(2.2), hy - S(2.6)], [hx + S(6.4), hy - S(1.4)], [hx + S(2), hy + S(0.6)]], '#4a4650'); P.px(hx + S(1), hy - S(1.8), '#9a96a0');
      glows.push((Q) => { for (let i = 0; i < 4; i++) Q.px(X(-7 + i * 4.4), Y(-14.2), '#ff7a1a'); });
    }
    if (opt.saddle) { P.e(X(-1), Y(-15.4), S(5.6), S(2), '#3a1e12'); P.e(X(-1.6), Y(-16), S(3.6), S(1), '#6a3a22'); P.l(X(-1), Y(-14), X(-1), Y(-8), S(0.8), '#2a1810'); }
    // lava cracks + eyes + flaming mane (glow layer)
    glows.push((Q) => {
      for (const [x1, y1, x2, y2] of [[-8, -11, -4, -9], [-4, -9, -1, -11], [2, -8, 6, -10], [-1, -12, 3, -13], [6, -12, 9, -9]]) Q.l(X(x1), Y(y1), X(x2), Y(y2), S(0.6), hot ? '#ffd860' : '#ff6a1a');
      Q.px(hx + S(1.6), hy - S(1), '#fff060'); Q.px(hx + S(1.6), hy - S(0.2), '#ff9a1a');
      const n = opt.mane != null ? opt.mane : tier >= 2 ? 6 : 4;
      for (let i = 0; i < n; i++) flame(Q, X(10 - i * 3.4), Y(-15.6 + i * 0.4), S(tier >= 2 ? 2.2 : 1.8), ph * 1.6 + i * 1.3, hot);
      if (open) flame(Q, hx + S(6.4), hy + S(4.6), S(1.2), ph * 2, true);
    });
    return { hx, hy };
  }
  function hound(pose, tier) {
    const [c, g, P] = mk(46, 32, 0.82), glows = [];
    const ph = pose.walk || 0, open = pose.atk ? 1 : 0;
    const { hx, hy } = drawHound(P, glows, 21, 28, 1, ph, open, tier, tier >= 3);
    fin(c, g, 81 + ph + tier * 9);
    glow(c, (Q) => glows.forEach((f) => f(Q)));
    return frame(c, 21, 28, 20, hx, hy, 5);
  }

  // ======================================================================================
  // HELLHOUND RIDER: T1 leather-clad demon with a spear · T2 chainmail, horned helm, glaive, collared mount · T3 molten-rune plate, flaming greatglaive, barded mount
  // ======================================================================================
  function rider(pose, tier) {
    const [c, g, P] = mk(60, 56, 0.8), glows = [];
    const ph = pose.walk || 0, atk = pose.atk || 0, open = atk ? 1 : 0, sw = Math.sin(ph * Math.PI / 2);
    const ox = 26, oy = 52;
    drawHound(P, glows, ox, oy, 1.32, ph, open, tier, tier >= 3, { mane: 2, saddle: true });
    // rider, drawn in its own local space (seat = 0,0) and scaled up so it reads on the mount
    const RS = 1.45, rx = ox - 1, ry = oy - 21 - Math.abs(sw) * 0.6;
    const armor = tier >= 3 ? ['#1a1620', '#3a3440', '#6e6878'] : tier >= 2 ? ['#34343e', '#666672', '#a8a8b6'] : ['#3a2418', '#6a4a2e', '#9a7448'];
    const skin = ['#5a1210', '#9a2a20', '#d0503c'];
    const aa = atk === 1 ? -2.4 : atk === 2 ? 0.05 : -0.35 + sw * 0.05;
    const L = tier >= 3 ? 18 : tier >= 2 ? 16 : 14, dx = Math.cos(aa), dy = Math.sin(aa);
    let H = null, tip = null;
    g.save(); g.translate(rx, ry); g.scale(RS, RS);
    // cape
    const capeCol = tier >= 3 ? '#5a0a0c' : tier >= 2 ? '#7a1a1a' : '#4a2a1e';
    P.p([[-2, -9], [-9 - sw, -4], [-8 - sw * 0.6, 1], [-1, -2]], capeCol); P.l(-2, -9, -8 - sw, -3, 0.5, SH(capeCol, 0.25));
    P.l(-0.6, 0, -2.6, 4.6, 1.8, armor[0]); P.r(-3.8, 4, 2.6, 1.2, '#1a1010'); // leg in the stirrup
    blob(P, 0, -4, 2.9, 4, armor); // torso
    if (tier === 1) { P.l(-2.4, -6.6, 2.4, -1.4, 0.6, '#2a1a10'); P.px(0, -4, '#c8a060'); }
    if (tier === 2) for (let yy = -7; yy < -1; yy += 1.2) for (let xx = -2; xx < 2.4; xx += 1.2) P.px(xx, yy, '#4a4a56');
    if (tier >= 2) { P.e(-0.6, -7.4, 2, 1.4, armor[1]); P.p([[-2, -8.2], [-1, -10.6], [0, -8.2]], tier >= 3 ? '#8a8690' : '#7a7a86'); }
    if (tier >= 3) { P.e(1.6, -7.2, 1.6, 1.2, armor[1]); P.p([[0.8, -8], [1.8, -10.4], [2.6, -8]], '#8a8690'); }
    const hx = 0.8, hy = -10.6;
    if (tier >= 2) { blob(P, hx, hy, 2.3, 2.5, armor); horn(P, hx - 1.3, hy - 1.8, -0.6, -1, tier >= 3 ? 5 : 3.8, 0.9, '#e8dcc0', '#a89a70'); horn(P, hx + 1, hy - 2, 0.5, -1, tier >= 3 ? 5 : 3.8, 0.9, '#e8dcc0', '#a89a70'); P.r(hx - 0.2, hy - 0.4, 2.6, 0.7, '#100808'); }
    else { blob(P, hx, hy, 2.2, 2.4, skin); P.p([[hx - 1.2, hy - 2], [hx - 1.8, hy - 4.2], [hx - 0.4, hy - 2.2]], '#e8dcc0'); P.p([[hx + 0.6, hy - 2.2], [hx + 1.1, hy - 4.4], [hx + 1.6, hy - 2]], '#e8dcc0'); P.p([[hx + 0.4, hy + 0.8], [hx + 2.6, hy + 0.6], [hx + 1.6, hy + 1.6]], '#2a0606'); }
    // weapon arm + polearm
    const hx2 = 2 + Math.cos(aa + 1.1) * 3.2, hy2 = -5.6 + Math.sin(aa + 1.1) * 3.2;
    P.l(1.8, -5.8, hx2, hy2, 1.4, armor[1]); P.e(hx2, hy2, 0.9, 0.9, armor[2]);
    P.l(hx2 - dx * 5, hy2 - dy * 5, hx2 + dx * L, hy2 + dy * L, tier >= 2 ? 0.9 : 0.75, tier >= 3 ? '#16121a' : '#5a3a22');
    const tx = hx2 + dx * L, ty = hy2 + dy * L, nx = -dy, ny = dx;
    if (tier === 1) P.p([[tx + nx * 0.8, ty + ny * 0.8], [tx + dx * 3.4, ty + dy * 3.4], [tx - nx * 0.8, ty - ny * 0.8]], '#c8ccd4');
    else { const bw = tier >= 3 ? 2.2 : 1.6; P.p([[tx - nx * 0.5, ty - ny * 0.5], [tx + dx * 5.4 + nx * bw, ty + dy * 5.4 + ny * bw], [tx + dx * 7.4, ty + dy * 7.4], [tx + nx * 0.7 + dx * 1.6, ty + ny * 0.7 + dy * 1.6]], tier >= 3 ? '#2a2430' : '#d4d8e0'); P.l(tx - nx * 1.2, ty - ny * 1.2, tx + nx * 1.2, ty + ny * 1.2, 0.7, '#8a7a5a'); }
    H = [hx, hy]; tip = [tx, ty];
    g.restore();
    const toW = ([x, y]) => [rx + x * RS, ry + y * RS];
    const [fhx, fhy] = toW(H), [ftx, fty] = toW(tip);
    fin(c, g, 97 + ph + tier * 11);
    glow(c, (Q) => {
      glows.forEach((f) => f(Q));
      Q.px(fhx + 1.6, fhy - 0.4, tier >= 2 ? '#ff4a1a' : '#ffe040'); Q.px(fhx + 3, fhy - 0.4, tier >= 2 ? '#ff4a1a' : '#ffe040');
      if (tier >= 3) { for (const [x, y] of [[-1, -5], [1, -3], [-1.6, -2]]) { const [wx, wy] = toW([x, y]); Q.px(wx, wy, '#ff7a1a'); } for (let i = 0; i < 4; i++) flame(Q, ftx + dx * (2 + i * 2.6) * RS, fty + dy * (2 + i * 2.6) * RS, 1.7, ph * 2 + i, true); }
    });
    return frame(c, ox, oy, 44, fhx, fhy, 5.5);
  }

  const CERB_CHAIN = { kind: 'chain', len: 11, segs: 4, width: 2, colors: { out: '#18161c', a: '#9a9aa6', b: '#4a4a54' }, damp: 0.975 };
  // the chain devil's chains (physics ropes): a swung hook-chain in the near hand, a shorter one dangling from the far hand
  const CD_CHAIN = { 1: { kind: 'chain', len: 30, segs: 10, tip: 'hook', width: 2 }, 2: { kind: 'chain', len: 32, segs: 10, tip: 'hook', width: 2, tipScale: 1.15 },
    3: { kind: 'chain', len: 34, segs: 11, tip: 'hook', width: 2, tipScale: 1.4, colors: { out: '#18161c', a: '#d0d4de', b: '#6a4844' }, hookC: '#f0f2f6' } };
  const CD_CHAIN_BACK = { kind: 'chain', len: 15, segs: 6, tip: 'hook', width: 1, back: true };
  // ======================================================================================
  // CHAIN DEVIL (kyton): T1 two hooked arm chains · T2 chains bound round the body, extra hooks, spiked pauldron · T3 a cloak of chains, bladed hooks, iron mask, molten runes
  // ======================================================================================
  function chainDevil(pose, tier) {
    const [c, g, P] = mk(70, 54, 0.82);
    const ph = pose.walk || 0, atk = pose.atk || 0, sw = Math.sin(ph * Math.PI / 2);
    const S = ['#4a2e32', '#8e6462', '#c89a8e'], LE = ['#16100e', '#34241e'], ST = '#c4c8d4', SD = '#3e4048';
    const cx = 26, by = 50, bob = Math.abs(Math.cos(ph * Math.PI / 2)) * 0.8;
    const thick = (pts) => chain(P, pts, ST, SD);
    const hook = (x, y, a, big, col) => { curve(x, y, x + Math.cos(a) * 3 * big - Math.sin(a) * 2 * big, y + Math.sin(a) * 3 * big + Math.cos(a) * 2 * big, x + Math.cos(a + 2.4) * 2.6 * big, y + Math.sin(a + 2.4) * 2.6 * big, 5).forEach(([hx3, hy3], i) => P.e(hx3, hy3, 0.95 * big - i * 0.1, 0.95 * big - i * 0.1, col)); };
    if (tier >= 3) for (let i = 0; i < 7; i++) thick([[cx - 7 + i * 2.2, by - 33 - bob], [cx - 10 + i * 2 - sw, by - 18], [cx - 11 + i * 2 - sw * 1.6, by - 5]]); // cloak of chains
    // legs: wrapped in black leather straps
    for (const [o, col, s2] of [[-2.6, S[0], -sw], [2.6, S[1], sw]]) {
      P.l(cx + o, by - 18 - bob, cx + o * 1.2 + s2 * 3, by - 9, 4, col); P.l(cx + o * 1.2 + s2 * 3, by - 9, cx + o * 1.1 + s2 * 3.6, by - 1.6, 3.4, col);
      for (let k = 0; k < 3; k++) P.l(cx + o * 1.2 + s2 * 3 - 2, by - 14 + k * 4, cx + o * 1.2 + s2 * 3 + 2, by - 13 + k * 4, 0.9, LE[1]);
      P.r(cx + o * 1.1 + s2 * 3.6 - 2.4, by - 2, 5, 2, LE[0]);
    }
    P.p([[cx - 6, by - 20 - bob], [cx + 6, by - 20 - bob], [cx + 7, by - 15], [cx - 7, by - 15]], LE[0]); // leather kilt
    for (let i = 0; i < 4; i++) P.l(cx - 5 + i * 3.4, by - 19 - bob, cx - 5.4 + i * 3.4, by - 15, 0.6, LE[1]);
    // back arm (holds the second chain)
    P.l(cx - 6, by - 33 - bob, cx - 9, by - 24, 3.2, S[0]); P.e(cx - 9, by - 23.6, 1.8, 1.8, S[0]);
    // broad, gaunt torso
    P.p([[cx - 8, by - 36 - bob], [cx + 8, by - 36 - bob], [cx + 5.6, by - 20 - bob], [cx - 5.6, by - 20 - bob]], S[0]);
    P.p([[cx - 7, by - 35.4 - bob], [cx + 6, by - 35.4 - bob], [cx + 4, by - 21 - bob], [cx - 5, by - 21 - bob]], S[1]);
    P.e(cx - 3.2, by - 32 - bob, 3, 2, S[2]); P.e(cx + 2.4, by - 32 - bob, 2.6, 1.8, SH(S[1], 0.15));
    for (let i = 0; i < 3; i++) P.l(cx - 3.4, by - 28.6 + i * 2.4 - bob, cx + 3.4, by - 28 + i * 2.4 - bob, 0.6, S[0]); // ribs
    thick([[cx - 7, by - 35 - bob], [cx + 6, by - 22 - bob]]); // the binding chain, hooked into flesh
    P.px(cx - 1, by - 29 - bob, '#8a1a1a'); P.px(cx + 3, by - 25 - bob, '#8a1a1a');
    if (tier >= 2) {
      thick([[cx + 7, by - 35 - bob], [cx - 6, by - 22 - bob]]); thick([[cx - 6, by - 21 - bob], [cx + 6, by - 21 - bob]]);
      P.e(cx + 6.6, by - 35.6 - bob, 4, 2.8, '#2e2834'); P.e(cx + 6, by - 36.4 - bob, 2.4, 1.4, '#5a5462');
      for (let i = 0; i < 3; i++) P.p([[cx + 4 + i * 2.2, by - 37.4 - bob], [cx + 4.8 + i * 2.2, by - 42.4 - bob], [cx + 5.8 + i * 2.2, by - 37.4 - bob]], '#9a96a4');
    }
    // head: bald, scowling, stitched mouth (or an iron mask at T3)
    const hx = cx + 1.6, hy = by - 41 - bob;
    P.e(hx, hy + 3.4, 2.4, 1.6, S[0]); // neck
    blob(P, hx, hy, 4.2, 4.6, S);
    P.l(hx - 2.6, hy - 1.6, hx + 3.8, hy - 0.8, 0.9, S[0]); // brow
    if (tier >= 3) { P.e(hx + 0.8, hy + 0.6, 4.2, 3.6, '#24202a'); P.e(hx + 0.2, hy - 0.2, 2.8, 2.1, '#4e4a58'); for (let i = 0; i < 4; i++) P.px(hx - 1 + i * 1.4, hy + 2.6, '#8a8690'); thick([[hx - 4.4, hy - 2], [hx + 4.4, hy - 2.6]]); }
    else { for (let i = 0; i < 4; i++) P.l(hx + i * 1.1, hy + 1.8, hx + i * 1.1, hy + 3.2, 0.55, '#1e1828'); P.l(hx - 0.4, hy + 2.5, hx + 3.8, hy + 2.5, 0.55, '#1e1828'); }
    // weapon arm swinging the hooked chain
    const sx = cx + 6, sy = by - 33 - bob;
    let hand, path;
    // the swung hook-chain and the far hand's chain are physics ropes (CD_CHAIN below), anchored to the hands
    if (atk === 1) hand = [sx + 1, sy - 8]; else if (atk === 2) hand = [sx + 7, sy + 1]; else hand = [sx + 3, sy + 8];
    P.l(sx, sy, hand[0], hand[1], 3.2, S[1]); P.e(hand[0], hand[1], 1.9, 1.9, S[1]);
    for (let k = 0; k < 2; k++) P.l(sx + (hand[0] - sx) * (0.3 + k * 0.3) - 1.4, sy + (hand[1] - sy) * (0.3 + k * 0.3), sx + (hand[0] - sx) * (0.3 + k * 0.3) + 1.4, sy + (hand[1] - sy) * (0.3 + k * 0.3) + 0.6, 0.8, LE[1]);
    path = [hand, hand];
    if (tier >= 2) for (const [x, y] of [[cx - 5, by - 22], [cx + 5, by - 21]]) { thick([[x, y - bob], [x + sw, y + 4]]); hook(x + sw, y + 4, 1.6, 1, '#c8ccd4'); }
    fin(c, g, 111 + ph + tier * 13);
    glow(c, (Q) => {
      Q.px(hx + 0.6, hy - 0.6, tier >= 3 ? '#ff3a2a' : '#f4f4ff'); Q.px(hx + 2.6, hy - 0.4, tier >= 3 ? '#ff3a2a' : '#f4f4ff');
      if (tier >= 3) { for (const [x, y] of [[cx - 3, by - 31], [cx + 2, by - 27], [cx, by - 24], [cx - 4, by - 26]]) Q.px(x, y - bob, '#ff4a2a'); }
    });
    const fr = frame(c, cx, by, 44, hx, hy, 5), kk = c._k || K, sp = CD_CHAIN[tier] || CD_CHAIN[1];
    fr.ropes = [{ x: hand[0] * kk, y: hand[1] * kk, a: Math.atan2(hand[1] - sy, hand[0] - sx), s: sp }, { x: (cx - 9) * kk, y: (by - 23.6) * kk, a: 1.9, s: CD_CHAIN_BACK }];
    return fr;
  }

  // ======================================================================================
  // CERBERUS: T1 one head aflame · T2 two heads aflame, spiked collars · T3 all three aflame, horns, broken chains, white-hot veins
  // ======================================================================================
  function cerberus(pose, tier) {
    const [c, g, P] = mk(96, 70, 0.9), glows = [];
    const ph = pose.walk || 0, open = pose.atk ? 1 : 0, sw = Math.sin(ph * Math.PI / 2);
    const F = ['#140e0c', '#2c221e', '#4c3c34'], hot = tier >= 3, OUT = '#060404';
    const ox = 38, oy = 66;
    // tail
    curve(ox - 22, oy - 22, ox - 32, oy - 26, ox - 34, oy - 37 + sw * 2, 6).forEach(([x, y], i) => P.e(x, y, 2.3 - i * 0.2, 2.3 - i * 0.2, F[1]));
    glows.push((Q) => flame(Q, ox - 34, oy - 36 + sw * 2, 3, ph * 1.7, hot));
    // far legs
    P.l(ox - 15, oy - 14, ox - 17 - sw * 4, oy - 1, 4.6, F[0]); P.l(ox + 13, oy - 14, ox + 15 + sw * 4, oy - 1, 4.4, F[0]);
    // body: deep chest, tucked belly
    blob(P, ox, oy - 21, 22, 11.5, F);
    P.e(ox + 10, oy - 22, 10, 10, F[1]); P.e(ox + 8, oy - 26, 5, 4, F[2]); // chest
    P.e(ox - 4, oy - 13, 14, 3.6, F[0]);
    for (let i = 0; i < 5; i++) P.l(ox - 10 + i * 4.4, oy - 15, ox - 9 + i * 4.4, oy - 12, 1, '#3a2e2a');
    // three heads, staggered back→front so each reads on its own
    const heads = [[ox + 15, oy - 47, 1.05, -0.35], [ox + 29, oy - 37, 1.1, 0], [ox + 25, oy - 23, 1.12, 0.25]];
    const flaming = tier >= 3 ? [0, 1, 2] : tier >= 2 ? [0, 1] : [1];
    const hp = [];
    heads.forEach(([X, Y0, s, tilt], k) => {
      const Y = Y0 + (open ? (k - 1) * 1.4 : sw * 0.7 * (k - 1));
      const nx = ox + 11, ny = oy - 27;
      for (let i = 0; i <= 5; i++) { const t2 = i / 5; P.e(nx + (X - 6 * s - nx) * t2, ny + (Y - ny) * t2, 5.4 * s + 0.8, 5.4 * s + 0.8, OUT); }
      for (let i = 0; i <= 5; i++) { const t2 = i / 5; P.e(nx + (X - 6 * s - nx) * t2, ny + (Y - ny) * t2, 5.2 * s, 5.2 * s, k === 0 ? F[0] : F[1]); }
      // outline pass so overlapping heads separate
      P.e(X, Y, 6.2 * s, 5.2 * s, OUT); P.p([[X + 2.4 * s, Y - 2.6 * s], [X + 11.6 * s, Y - 0.4 * s - open], [X + 10.6 * s, Y + (4.2 + open * 4.4) * s], [X + 2 * s, Y + 4.4 * s]], OUT);
      blob(P, X, Y, 5.6 * s, 4.6 * s, F);
      P.p([[X + 2.4 * s, Y - 1.8 * s], [X + 10.6 * s, Y + 0.2 * s - open], [X + 3 * s, Y + 2 * s]], F[1]); // snout
      P.l(X + 3 * s, Y - 1 * s, X + 9.6 * s, Y + 0.2 * s - open, 0.6, F[2]); // snout highlight
      P.p([[X + 2.2 * s, Y + 1.8 * s], [X + 9.6 * s, Y + (3 + open * 4.4) * s], [X + 2 * s, Y + 3.6 * s]], F[0]); // jaw
      if (open) P.p([[X + 3.2 * s, Y + 1.8 * s], [X + 8.8 * s, Y + 2 * s], [X + 8 * s, Y + 4.6 * s]], '#5a0808');
      for (let i = 0; i < 3; i++) { P.px(X + (4.2 + i * 1.8) * s, Y + 1.6 * s, '#f4ecd0'); P.px(X + (4 + i * 1.8) * s, Y + (3.2 + open * 2.6) * s, '#f4ecd0'); }
      P.p([[X - 2 * s, Y - 3 * s], [X - 4.6 * s, Y - 9.4 * s], [X + 0.8 * s, Y - 4 * s]], F[1]); P.p([[X + 0.6 * s, Y - 3.8 * s], [X + 1.6 * s, Y - 9.6 * s], [X + 3 * s, Y - 3.4 * s]], F[1]); // ears
      P.l(X + 0.4 * s, Y - 2 * s, X + 4 * s, Y - 1.4 * s, 0.7, F[0]); // brow
      if (tier >= 2) { P.e(X - 4 * s, Y + 1 * s, 2.8 * s, 4.8 * s, '#241e22'); for (let i = 0; i < 4; i++) P.p([[X - 3.4 * s, Y + (-2.6 + i * 2.2) * s], [X - 0.2 * s, Y + (-2 + i * 2.2) * s], [X - 3.4 * s, Y + (-1.4 + i * 2.2) * s]], '#c8c8d0'); }
      if (tier >= 3) horn(P, X - 1 * s, Y - 4 * s, 0.6, -1, 6.4 * s, 1.5 * s, '#e8dcc0', '#9a8a60');
      hp.push([X, Y, s]);
    });
    // T3: broken chains hanging from the collars are physics ropes (CERB_CHAIN), anchored below
    // near legs + claws
    for (const [bx, o] of [[-13, sw], [15, -sw]]) { P.l(ox + bx, oy - 14, ox + bx + o * 4, oy - 1, 5, F[1]); P.l(ox + bx - 1, oy - 13, ox + bx - 1 + o * 3, oy - 6, 1, F[2]); for (let i = 0; i < 3; i++) P.l(ox + bx + o * 4, oy - 1, ox + bx + o * 4 + 1.6 + i, oy + 0.4, 0.9, '#d8c8a0'); }
    fin(c, g, 131 + ph + tier * 17, { noise: 0.14 });
    glow(c, (Q) => {
      glows.forEach((f) => f(Q));
      for (const [x1, y1, x2, y2] of [[-16, -22, -10, -18], [-10, -18, -6, -22], [-2, -17, 4, -21], [4, -21, 10, -17], [-6, -27, 0, -28], [10, -26, 16, -23]]) Q.l(ox + x1, oy + y1, ox + x2, oy + y2, 0.8, hot ? '#ffe070' : '#ff6a1a');
      hp.forEach(([X, Y, s], k) => {
        Q.px(X + 1.8 * s, Y - 1.2 * s, '#fff060'); Q.px(X + 2.6 * s, Y - 1.1 * s, '#fff060');
        if (flaming.includes(k)) for (let i = 0; i < 3; i++) flame(Q, X - (2.4 + i * 2.6) * s, Y - (4.2 - i * 0.7) * s, 2.4 * s, ph * 1.6 + i * 1.4 + k, hot);
        if (open) flame(Q, X + 9 * s, Y + 5.6 * s, 1.4 * s, ph * 2 + k, true);
      });
      if (tier >= 2) for (let i = 0; i < 3; i++) flame(Q, ox - 12 + i * 7, oy - 31.5, 2.4, ph * 1.4 + i, hot);
    });
    const fr = frame(c, ox, oy, 60, hp[1][0] + 2, hp[1][1], 7), kc = c._k || K;
    if (tier >= 3) fr.ropes = [{ x: (ox + 22) * kc, y: (oy - 18) * kc, a: 1.2, s: CERB_CHAIN }, { x: (ox + 12) * kc, y: (oy - 40) * kc, a: 2.2, s: CERB_CHAIN }];
    return fr;
  }

  // ======================================================================================
  // BALOR (mythic, adult-dragon sized): a hulking great demon of charred, coal-dark rock plates split by glowing lava
  // seams, seen side-on like every unit: deep chest thrust forward, striding digitigrade legs, the head pushed forward
  // with white-hot eyes and a dark coal ram horn; huge bat wings raised high behind with clawed tips.
  // Lightning sword in the near hand, the FIRE WHIP in the far hand (far arm behind the torso). The whip itself is a
  // physics rope (battle.js rope section) anchored to the far fist through frame.ropes.
  // ======================================================================================
  const BALOR_WHIP = { kind: 'whip', len: 124, segs: 20, back: true, width: 3, handle: 1, stiff: 0.34, crackV: 340, embers: 5,
    colors: { out: '#3a0a04', a: '#ffe070', b: '#ff8a20' }, glow: '#ff5a10' };
  const BALOR_LASH = Object.assign({}, BALOR_WHIP, { len: 136, segs: 20, back: true, handle: 0, crackV: 300 });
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
    const SZ = 0.58, k = K * SZ, W = 256, H = 204, PW = Math.ceil(W * k), PH = Math.ceil(H * k), N = PW * PH;
    const ph = pose.walk || 0, atk = pose.atk || 0, wing = pose.wing || 0, sw = Math.sin(ph * Math.PI / 2), cwk = Math.cos(ph * Math.PI / 2);
    const cx = 128, by = 198, bob = wing ? 0 : Math.abs(cwk) * 1.6;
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
    // arms (body space -> model)
    const NS = T0(9, -104), FS = T0(-6, -103);
    const [NE, NH] = atk === 1 ? [T0(2, -126), T0(-8, -144)] : atk === 2 ? [T0(30, -96), T0(50, -88)] : [T0(17 + sw, -82), T0(30 + sw, -68)];
    const [FE, FH] = atk === 1 ? [T0(-26, -118), T0(-40, -134)] : atk === 2 ? [T0(-16, -86), T0(-4, -66)] : [T0(-24 - sw * 2, -84), T0(-28 - sw * 3, -62)];
    const HD = [cx + 30 + lean * 1.2, by - 124 - bob];                                       // head centre
    const Hp = (x, y) => [HD[0] + x, HD[1] + y];

    // ---------------- 2D layer behind the body: wing membranes ----------------
    const [cv, g] = A.canvas(PW, PH); g.imageSmoothingEnabled = false; const gW = g;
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
    // far shoulder hump peeking behind the trapezius
    ell(T0(-10, -108), 12, 10, 0, -8, 1, 0.22);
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
    horn(-4, -2, -2, 0.42, 11);                                                              // far horn, mostly hidden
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
    A.finish(cv, { seed: 211 + ph * 3 + wing * 7 + atk * 11, noise: 0.02, grad: 0 });
    for (let i = 0; i < blade.length - 1; i++) line(blade[i][0], blade[i][1], blade[i + 1][0], blade[i + 1][1], 1.3, '#8ad0ff');
    line(blade[0][0], blade[0][1], blade[blade.length - 1][0], blade[blade.length - 1][1], 0.9, '#eef8ff');
    for (let i = 0; i < 3; i++) { const kk = (i * 3 + ph) % 9, [bx, by2] = blade[kk], sg = i % 2 ? 1 : -1; line(bx, by2, bx + nx2 * sg * (5 + i * 2) + dx * 2, by2 + ny2 * sg * (5 + i * 2) + dy * 2, 0.6, '#c8ecff'); }
    for (let i = 0; i < 4; i++) { const r2 = ((i * 37 + ph * 11) % 23) / 23; dot([cx - 20 + i * 15 + Math.sin(ph + i) * 2, by - 126 - r2 * 26 - bob], i % 2 ? '#ffb040' : '#ff6a1a'); } // rising embers
    for (let i = 4; i < hornPts.length - 4; i += 7) dot([hornPts[i][0], hornPts[i][1] - 1.6], '#b83a14');

    cv._k = k;
    const fr = frame(cv, cx, by, 112, HD[0] + 6, HD[1] - 4, 26);
    fr.ropes = [{ x: FH[0] * k, y: FH[1] * k, a: Math.atan2(FH[1] - FE[1], FH[0] - FE[0]), s: BALOR_WHIP }];
    return fr;
  }

  // ======================================================================================
  // REGISTER SPRITES
  // ======================================================================================
  A.register('dm_imp', imp, { fly: true });
  A.register('dm_lemure', lemure);
  A.register('dm_quasit', quasit);
  A.register('dm_hound', hound);
  A.register('dm_rider', rider);
  A.register('dm_chain', chainDevil);
  A.register('dm_cerberus', cerberus);
  A.register('dm_balor', balor, { fly: true });
})();
