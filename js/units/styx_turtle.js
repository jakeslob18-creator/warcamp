// ===== ROGUEWAR — the Carrion Turtle: what comes up on the line on the Styx instead of the Dragon Turtle (js/units/sea.js) =====
// (user, 31 Dec: "the dragon turtle can be decaying with flesh off the bone and made into an undead rather than dragonkind, also having a similar breath attack to the bone dragon instead of steam")
// Everything it is and does is the living one's, but for its people, its breath, what it shrugs off and how it looks (js/eight/styx_turtle.js). Who meets which: G.Sea.turtleId (js/sea_styxfish.js).
// Its sprite is called dragon_turtle_dead so that whatever goes by a dragon's or a turtle's build (js/battle.js SW_TAIL, js/eight.js TAILED) takes it for one
(() => {
  const PI = Math.PI, A = G.Art, KEY = 'dragon_turtle_dead', L0 = G.UNITS.dragon_turtle;
  // as big, and with as much room round it, as the living one; its old side rig only says how it strides (js/art.js measure)
  G.ART_SHRINK[KEY] = G.ART_SHRINK.dragon_turtle; G.SPRITE_PAD[KEY] = G.SPRITE_PAD.dragon_turtle; A.register(KEY, (p, t) => A.REG.dragon_turtle.fn(p, t));
  G.UNITS.carrion_turtle = Object.assign({}, L0, { id: 'carrion_turtle', name: 'Carrion Turtle', tierNames: ['Carrion Turtle', 'Elder Carrion Turtle', 'Ancient Carrion Turtle'], race: 'Undead', sprite: KEY, multi: true /* (its bite takes in several, as the living one's: js/battle.js MULTI) */,
    resist: { poison: 1, frost: 0.5 }, // (as the bone dragon's)
    ability: { id: 'carrion_breath', mana: 45, name: 'Drowned Breath', desc: 'Breathes a long cone of grave-fire that poisons everything in front of it.', up: ['T2: Longer, wider, fiercer cone.', 'T3: Wider still, and foes it touches are stunned with dread for a moment.'] } });

  // the breath: the bone dragon's grave-fire (js/units/undead.js u_necrobreath: its colours, poison that eats half through armor and goes on eating), in the cone the living turtle's steam has (js/units/sea.js steam_breath).
  // hit: how much of the steam's strength lands at once, rot: how strong the poison is that stays behind, in parts of its attack; by tier, for one you have tamed and for the one that comes aboard (wild): there its poison slows a whole
  // warband, so each of them gets but one dose of it a breath; in a duel many a legendary shrugs it off. Set so that both are worth what the living one is (work/styx_tur.md)
  const BR = (G.CARRION_BREATH = { hit: [0.9, 0.9, 0.95], rot: [0.14, 0.14, 0.15], wild: { hit: 0.62, rot: 0.1, doses: 1 }, dur: 3 });
  G.ABILITIES.carrion_breath = (api, u, t, tier) => {
    const B = api.B, wild = u.card && u.card.boss, len = wild ? (tier >= 2 ? 100 : 82) : [82, 110, 125][tier - 1], half = wild ? 0.46 : [0.46, 0.62, 0.8][tier - 1], dps = u.atk * (u.ap || 1) * (wild ? (tier >= 2 ? 1.22 : 1.04) : [1.5, 2, 2.3][tier - 1]) * (wild ? BR.wild.hit : BR.hit[tier - 1]), rot = u.atk * (u.ap || 1) * (wild ? BR.wild.rot : BR.rot[tier - 1]); if (!t) return;
    u.face = Math.sign(t.x - u.x) || u.face; const ang = Math.atan2((t.y - u.y) * 1.6, t.x - u.x), hit = new Set(), dosed = new Map(), IN = 0.24, OUT = 1.24; let tick = 0, lit = false;
    api.channel(u, 1.3, (a, uu, dt, el) => {
      uu.swing = Math.max(uu.swing, 0.12); uu._stm = B.time; uu._stE = el; if (el < IN || el > OUT) return; if (!lit) { lit = true; api.S.play('whoosh'); } // (_stm, _stE: its pictures go by them, as the living one's)
      const vm = (G.mouthOf && G.mouthOf(uu, B, 0, ang)) || { x: uu.x + uu.face * uu.rad * 1.6, z: uu.spr.h * 0.42 }, z0 = vm.zr != null ? vm.zr : vm.z, mz = Math.max(z0, uu.spr.h * 0.24), my = uu.y + mz - z0;
      if (B.parts.length < 1400) for (let i = 0; i < 5; i++) { const soul = i > 3, aa = ang + (Math.random() - 0.5) * half * (soul ? 1.9 : 1.5), sp = (soul ? 110 : 100) + Math.random() * 60, w = Math.random() * dt; B.parts.push({ k: 'p', x: vm.x + Math.cos(aa) * sp * w, y: my + Math.sin(aa) * sp * 0.6 * w, z: mz, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp * 0.6, vz: -mz / (len / sp) * (soul ? 0.2 : 0.8) + Math.random() * 8, life: len / sp, c: soul ? '#d8ffd0' : Math.random() < 0.5 ? '#8aff6a' : '#3ab82a', s: soul ? 1 : 3, g: 0, fade: 1, grow: soul ? 0 : 1 }); }
      if ((tick -= dt) > 0) return; const burst = 0.13; tick += burst;
      const ox = uu.x + Math.cos(ang) * uu.rad * 0.6, oy = uu.y + Math.sin(ang) * uu.rad * 0.4, far = len + uu.rad; // (whoever stands right under its chin is in it too)
      for (const v of api.enemies(uu)) { if (v.gone || api.flying(v)) continue; const dx = v.x - ox, dy = (v.y - oy) * 1.6, d = Math.hypot(dx, dy); if (d > far + v.rad) continue;
        let da = Math.atan2(dy, dx) - ang; while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI; if (Math.abs(da) > half) continue;
        api.damage(uu, v, dps * burst, { knock: 0, dot: true, type: 'poison', pierce: true }); { const n = dosed.get(v) || 0; if (v.alive && (!wild || n < BR.wild.doses)) { dosed.set(v, n + 1); api.status(v, 'poison', BR.dur, rot, uu); } } if (Math.random() < burst * 4) api.FX.mote(v.x, v.y, v.spr.h * 0.6, '#8aff6a', 0.5);
        if (tier >= 3 && !hit.has(v)) { hit.add(v); api.stun(v, 0.5); } }
    });
    if (G.Moves) G.Moves.act(u, 'tu_steam', 1.8, { loop: [0.42, 0.62, 1.02], hit: IN, out: 0.5 }); // (its head into the shell, and out again from side to side: js/moves/foes.js)
  };
})();
