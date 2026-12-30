// ===== WARCAMP — spells: tiers, casts, the spell list and its icons =====
// Spells tier up like units: a second copy of a spell you hold evolves it (Tier 1 → 2 → 3). Every spell has a cast
// (api, x, y, tier, sp) run by the battle (B.castSpell), a card headline lbl(T) and a description txt(T) built from its
// tier numbers, so the card, the details panel and the "evolves" preview always agree. A spell that works over time or on a
// stat says just that on its card (card(): REGEN, POISON, SLOW ...); its numbers are in the details. T = G.spellTier(sp, tier):
//   T.t tier · T.p power (× 1 / 1.6 / 2.4, or the spell's own pm) · T.r radius (× 1 / 1.1 / 1.2, or its own rm) · T.d duration (× 1 / 1.25 / 1.5)
// A rule for every damage spell: at Tier 3 a hit of it does more than any Tier 1 of the next rarity up, as units do (on the card: common 35 > 34, uncommon 73-91 > 36, rare 68 > 67, epic 89 and up > 86;
// tests: work/spellbal/rule.js). Whoever changes a power keeps to it.
// Its role sets how much it does (user, 30 Dec: "Spells that have utility effects shouldn't be dealing the same damage as spells that have a focus on damage alone"): those that only do damage (Ember Burst, Lightning Strike, Fireball, Meteor, Phoenix Flight ...)
// do the most of their rarity; one that stuns, freezes, pulls, slows or melts armor as well does 60 to 85 % of that, so that a slot is worth about the same whatever is in it. Healing: G.spellMend below.
// Summon spells draw a summoning circle on the ground, then random Demons / Aberrations of the spell's rarity step out.
(() => {
  const PM = [1, 1.6, 2.4], RM = [1, 1.1, 1.2], DM = [1, 1.25, 1.5];
  const rnd = Math.random, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R0 = (v) => Math.round(v);
  // An echo (the Echo Crystal's second cast, G.castEcho) does half of all a spell does: damage, healing, what it adds or takes away, its stuns.
  // Its reach and how long it lasts stay. A summoning answers with a creature one rarity lower instead (a common one as ever). T.e: 1, or 0.5
  let ECHO = 1; G.castEcho = (fn) => { ECHO = 0.5; try { return fn(); } finally { ECHO = 1; } };
  // What every spell's damage is multiplied by, whatever its rarity, tier or kind (user, 26 Dec: "Lets nerf the damage of spells across the board by about 10 %"): T.p of the damage spells and of those marked hurts, and T.v where
  // that is damage too (hurtsV: poison a second, Blight's share of health). Healing, buffs, stuns, armour taken away and what a spell summons stay. The powers in the lists below are the numbers before it
  G.SPELL_DMG = 0.9;
  G.spellTier = (sp, tier) => {
    const t = clamp(tier || 1, 1, 3), e = ECHO, D = G.SPELL_DMG, dp = sp.kind === 'dmg' || sp.hurts ? D : 1, dv = sp.hurtsV ? D : 1;
    return { t, e, p: (sp.power || 0) * (sp.pm || PM)[t - 1] * e * dp, r: sp.radius >= 200 ? sp.radius : (sp.radius || 0) * (sp.rm || RM)[t - 1], d: (sp.dur || 0) * (sp.dm || DM)[t - 1], n: sp.n ? sp.n[t - 1] : 0, v: sp.vals ? (sp.left ? 1 - (1 - sp.vals[t - 1]) * e : sp.vals[t - 1] * e * dv) : 0 }; // (left: its value is what is left of a foe's speed)
  };
  // What a spell heals (user, 30 Dec: "ensure that healing spells aren't too strong on more tanky units"): so much health (mend.n, by tier), a small share of its own full health on top (mend.q), and never more than mend.max on one body; a share alone gave a
  // legendary of 1500 health twenty times what a farmer got. of(u): for this one; txt: how the card says it. The Echo Crystal's second cast does half, as ever
  G.spellMend = (sp, T) => { const h = sp.mend, i = T.t - 1, n = h.n[i] * T.e, q = (h.q || 0) * T.e, max = h.max ? h.max[i] * T.e : Infinity; return { n, q, max, of: (u) => Math.min(max, n + u.maxhp * q), txt: h.q ? `${R0(h.n[i])} + ${R0(h.q * 100)}% of their health, at most ${h.max[i]}` : `${R0(h.n[i])}` }; };
  G.spellLabel = (sp, tier) => (sp.lbl ? sp.lbl(G.spellTier(sp, tier)) : `DMG ${R0(G.spellTier(sp, tier).p)}`);
  G.spellText = (sp, tier) => (sp.txt ? sp.txt(G.spellTier(sp, tier)) : sp.desc);
  G.spellColor = (sp) => sp.col || (sp.kind === 'heal' ? '#8affa0' : sp.kind === 'buff' ? '#ffb07a' : sp.kind === 'summon' ? '#ff9a8a' : sp.kind === 'debuff' ? '#d0a0ff' : '#ffd27a');

  // ---------- helpers on the battle api ----------
  const team = (api, k) => api.units.filter((u) => u.alive && !u.gone && u.team === k);
  const near = (u, x, y, r) => Math.hypot(u.x - x, u.y - y) < r + (u.rad || 0);
  const tick = (api, fn) => { const B = api.B; (B.tickers || (B.tickers = [])).push(fn); };
  const ground = (api, o) => { const B = api.B; (B.groundFx || (B.groundFx = [])).push(o); };
  const sq = (ctx, x, y, fn) => { ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.5); fn(); ctx.restore(); }; // the ground plane is seen at a slant
  const look = (id, api, x, y, T, more, sp) => { const F = G.SpellFx; if (F && F[id]) F[id](api, x, y, T, more, sp); }; // what it looks like: js/spellfx.js
  const buffAll = (list, k, v, t) => { for (const u of list) u.buffs.push({ k, v, t }); };
  const glowDisc = (ctx, x, y, r, col, a) => { if (G.SpellFx) G.SpellFx.glow(ctx, x, y, col, r, r, a); };

  // ---------- summoning ----------
  // the pool: Demons and Aberrations of the spell's rarity (3× as likely); monstrous fallbacks where those are thin
  const FALL = { rare: ['minotaur', 'spectre', 'fire_elemental', 'owlbear'], legendary: ['red_dragon', 'white_dragon', 'green_dragon', 'blue_dragon', 'black_dragon', 'phoenix'] };
  G.summonPool = (rar) => {
    const ok = (d) => d && !d.hidden && !d.enemyOnly && d.rarity === rar && d.rarity !== 'mythic';
    const main = Object.values(G.UNITS).filter((d) => ok(d) && (d.race === 'Demons' || d.race === 'Aberrations'));
    let fb = (FALL[rar] || []).map((id) => G.UNITS[id]).filter(ok);
    if (main.length + fb.length < 2) fb = fb.concat(Object.values(G.UNITS).filter((d) => ok(d) && ['Beasts', 'Undead', 'Constructs', 'Dragonkind'].includes(d.race) && !fb.includes(d)));
    const out = []; for (const d of main) out.push(d, d, d); for (const d of fb) out.push(d);
    // the higher summonings (rare and up) can also answer with an angel of that rarity
    if (ANGEL_RAR.includes(rar)) for (const d of Object.values(G.UNITS).filter((d) => ok(d) && d.race === 'Angels')) out.push(d, d);
    return out;
  };
  const ANGEL_RAR = ['rare', 'epic', 'legendary'];
  const CIRCLE = { Demons: ['255,70,40', '#ff5a2a', '#ffd0a0'], Aberrations: ['190,90,255', '#c070ff', '#f0d8ff'], Angels: ['255,236,170', '#ffe680', '#ffffff'], other: ['255,190,70', '#ffb030', '#fff0c0'] };
  // the circle: an outer ring and a counter-turning inner ring inscribe themselves, runes light up between them, a
  // five-point star is drawn in, it pulses, flares as the summons step out, then burns away
  function summonCircle(api, x, y, R, race, spawnAt, onSpawn) {
    const t0 = api.B.time, [rgb, c1, c2] = CIRCLE[race] || CIRCLE.other, END = spawnAt + 1.3; let spawned = false;
    api.S.play('pack');
    ground(api, { draw(ctx, now) {
      const a = now - t0; if (a > END) return false;
      const fade = 0.6 * (a < spawnAt + 0.55 ? 1 : Math.max(0, 1 - (a - spawnAt - 0.55) / (END - spawnAt - 0.55))); // (0.6: see-through, like every spell's emblem: VEIL in js/spellfx.js)
      const p1 = clamp(a / 0.45, 0, 1), p2 = clamp((a - 0.1) / 0.45, 0, 1), p3 = clamp((a - 0.28) / 0.38, 0, 1), rot = a * 0.7;
      const pulse = a > 0.6 ? 0.75 + 0.25 * Math.sin((a - 0.6) * 14) : 1, flare = Math.max(0, 1 - Math.abs(a - spawnAt) / 0.22);
      sq(ctx, x, y, () => {
        glowDisc(ctx, 0, 0, R * 1.35, c1, (0.42 + 0.5 * flare) * fade * Math.min(1, a / 0.3));
        ctx.fillStyle = `rgba(30,6,10,${0.45 * fade * Math.min(1, a / 0.35)})`; ctx.beginPath(); ctx.arc(0, 0, R * 0.98, 0, 7); ctx.fill(); // scorched ground inside the ring
        ctx.globalAlpha = fade; ctx.lineCap = 'round';
        const stroke = (w, col) => { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); };
        // outer ring (double line) inscribing clockwise
        ctx.beginPath(); ctx.arc(0, 0, R, rot, rot + Math.PI * 2 * p1); stroke(4.5, `rgba(${rgb},${0.5 * pulse})`); stroke(1.8, c2);
        ctx.beginPath(); ctx.arc(0, 0, R * 0.9, -rot, -rot + Math.PI * 2 * p1); stroke(1.2, c1);
        // inner ring, counter-turning
        ctx.beginPath(); ctx.arc(0, 0, R * 0.62, -rot * 1.6, -rot * 1.6 - Math.PI * 2 * p2, true); stroke(3.4, `rgba(${rgb},${0.45 * pulse})`); stroke(1.4, c2);
        // runes between the rings
        for (let i = 0; i < 14; i++) { const on = clamp((a - 0.12 - i * 0.03) / 0.12, 0, 1); if (on <= 0) continue;
          const ang = rot + (i / 14) * Math.PI * 2, rx = Math.cos(ang) * R * 0.76, ry = Math.sin(ang) * R * 0.76, s = Math.max(2, R * 0.07);
          ctx.save(); ctx.translate(rx, ry); ctx.rotate(ang + Math.PI / 2); ctx.globalAlpha = fade * on; ctx.strokeStyle = i % 3 ? c2 : c1; ctx.lineWidth = 1.3;
          ctx.beginPath(); const g = i % 4;
          if (g === 0) { ctx.moveTo(-s, -s); ctx.lineTo(0, s); ctx.lineTo(s, -s); }
          else if (g === 1) { ctx.moveTo(0, -s); ctx.lineTo(0, s); ctx.moveTo(-s, 0); ctx.lineTo(s * 0.6, -s * 0.6); }
          else if (g === 2) { ctx.moveTo(-s, s); ctx.lineTo(-s, -s); ctx.lineTo(s, -s * 0.2); ctx.lineTo(-s * 0.2, s * 0.2); }
          else { ctx.arc(0, 0, s * 0.7, 0, Math.PI * 1.4); ctx.moveTo(s * 0.7, 0); ctx.lineTo(s * 1.1, s); }
          ctx.stroke(); ctx.restore(); }
        ctx.globalAlpha = fade;
        // the five-point star, drawn line by line
        const pts = []; for (let i = 0; i < 5; i++) { const ang = -Math.PI / 2 + rot * 0.5 + (i * 2 * Math.PI * 2) / 5; pts.push([Math.cos(ang) * R * 0.62, Math.sin(ang) * R * 0.62]); }
        const segs = p3 * 5; ctx.beginPath();
        for (let i = 0; i < 5 && i < segs; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % 5], f = Math.min(1, segs - i); ctx.moveTo(ax, ay); ctx.lineTo(ax + (bx - ax) * f, ay + (by - ay) * f); }
        stroke(3, `rgba(${rgb},${0.5 * pulse})`); stroke(1.3, c2);
        if (flare > 0) glowDisc(ctx, 0, 0, R * 0.9, '#ffffff', 0.55 * flare);
        ctx.globalAlpha = 1;
      });
      // motes rising from the ring while it is lit
      if (a > 0.2 && a < spawnAt + 0.6 && rnd() < 0.6) { const ang = rnd() * 7; api.FX.mote(x + Math.cos(ang) * R, y + Math.sin(ang) * R * 0.5, 0, c2, 0.7); }
    } });
    tick(api, () => { if (spawned) return false; if (api.B.time - t0 >= spawnAt) { spawned = true; onSpawn(); return false; } });
  }
  // how strong it comes out, by tier: a Tier 1 creature adds little to a team, its spell was worth half of any other of its rarity (user, 30 Dec: "balance spells out to find a sweet spot")
  const STR = { common: [1, 0.85, 0.75], uncommon: [1.15, 1.1, 1], rare: [1.2, 1.1, 0.75], epic: [1, 0.9, 0.75], legendary: [0.85, 0.8, 0.8] }, strTxt = (rar, t) => (STR[rar][t - 1] === 1 ? 'full' : `${R0(STR[rar][t - 1] * 100)}%`);
  const LOWER = { uncommon: 'common', rare: 'uncommon', epic: 'rare', legendary: 'epic' }; // (what an echo of a summoning calls)
  function summonSpell(api, x, y, T, sp) {
    const pool = G.summonPool((T.e < 1 && LOWER[sp.rarity]) || sp.rarity); if (!pool.length) return;
    const def = pool[(rnd() * pool.length) | 0], st = G.tierStats(def, T.t), n = Math.max(1, st.count), R = 24 + Math.min(14, n * 4) + (def.big ? 10 : 0);
    { const [, c1, c2] = CIRCLE[def.race] || CIRCLE.other; look('gate', api, x, y, T, { id: sp.id, R, at: 0.75, cols: [c1, c1, c2] }); }
    summonCircle(api, x, y, R, def.race, 0.75, () => {
      api.B.shake = Math.max(api.B.shake || 0, def.big ? 4 : 2); api.S.play(def.big ? 'roar' : 'boom');
      for (let i = 0; i < n; i++) {
        const ang = n > 1 ? (i / n) * Math.PI * 2 + 0.4 : 0, rr = n > 1 ? R * 0.45 : 0;
        const u = api.summon(null, def.id, T.t, x + Math.cos(ang) * rr, y + Math.sin(ang) * rr * 0.5, { team: 0, scale: STR[sp.rarity][T.t - 1] });
        if (u) { u.flash = 0.35; u.stun = Math.max(u.stun || 0, 0.35); u.spellSummon = true; for (let k = 0; k < 2; k++) api.FX.smoke(u.x + (rnd() - 0.5) * 10, u.y); api.FX.sparkle(u.x, u.y - 4, (CIRCLE[def.race] || CIRCLE.other)[2], 6); }
      }
      api.text(x, y - 30, G.unitName ? G.unitName(def, T.t) : def.name, '#ffd0a0', 1.1);
    });
  }
  const sumTxt = (rar) => (T) => `Draws a summoning circle; a random ${rar} ${ANGEL_RAR.includes(rar) ? 'demon, aberration or angel' : 'demon or aberration'} steps out at Tier ${T.t} and fights for you this battle, at ${strTxt(rar, T.t)} strength.`;

  // a blast that isn't fire: the sparks it throws take the spell's colours
  const burstAs = (api, cols, x, y, r, dmg, o) => { const B = api.B, n0 = B.parts.length; api.explode(x, y, r, dmg, null, o); if (G.SpellFx) G.SpellFx.recolor(B, n0, cols, x, y); };
  const COLD = ['#ffffff', '#bfe8ff', '#7ac8f0', '#c8e4f4'], BOLT = ['#ffffff', '#cfe0ff', '#7aa4ff', '#4a5478'], RIFT = ['#ffffff', '#e0c0ff', '#a060ff', '#3a2a58'];

  // ---------- the spells ----------
  const S = {
    // --- the originals, now tiered ---
    heal: { kind: 'heal', radius: 54, bg: '#2f8a4a', icon: 'heart', rm: [1, 1.2, 1.4], mend: { n: [35, 58, 90], q: 0.1, max: [70, 115, 180] }, card: (T) => `HEAL ${G.spellMend(G.SPELLS.heal, T).n}`, lbl: (T) => `HEAL ${G.spellMend(G.SPELLS.heal, T).n} +10%`, txt: (T) => `Heals allies in the circle for ${G.spellMend(G.SPELLS.heal, T).txt} each.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), us = team(api, 0).filter((u) => near(u, x, y, T.r)), M = G.spellMend(sp, T); for (const u of us) api.heal(u, M.of(u)); look('heal', api, x, y, T, us); api.S.play('heal'); } },
    lightning: { kind: 'dmg', element: 'lightning', power: 38, pm: [1, 1.65, 2.65], bg: '#3a5ad8', icon: 'bolt', txt: (T) => `A bolt from above: ${R0(T.p)} damage in a small area. May set grass alight.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t); look('lightning', api, x, y, T); burstAs(api, BOLT, x, y, T.r, T.p, { ignite: sp.ignite * T.e, knock: 20, type: 'lightning' }); api.S.play('zap'); } },
    // War Drums: allies within earshot of the drums (the circle) fight harder; the circle grows with tier like other area spells
    drums: { kind: 'buff', bg: '#a8402a', icon: 'drum', radius: 64, vals: [0.6, 0.75, 0.9], card: () => 'ATTACK', lbl: (T) => `+${R0(T.v * 100)}% ATK`, txt: (T) => `Allies in the circle deal ${R0(T.v * 100)}% more damage, with blows and abilities alike, for ${(6 * DM[T.t - 1]).toFixed(1).replace('.0', '')}s.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), us = team(api, 0).filter((u) => near(u, x, y, T.r)); for (const u of us) { u.buffs.push({ k: 'atk', v: 1 + T.v, t: 6 * DM[T.t - 1], sp: 1 }); api.FX.sparkle(u.x, u.y - 10, '#ff8a3a', 2); }
        look('drums', api, x, y, T, us); const t0 = api.B.time, beats = [0.12, 0.42, 0.72]; tick(api, () => { while (beats.length && api.B.time - t0 >= beats[0]) { beats.shift(); api.S.play('thud'); } return beats.length > 0; }); api.S.play('roar'); } },
    fireball: { kind: 'dmg', element: 'fire', pm: [1, 1.6, 2.6], bg: '#d0561a', icon: 'flame', txt: (T) => `A big explosion: ${R0(T.p)} damage and everything in it catches fire.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), p = { kind: 'fireball', x: x - 80, y, z: 260, sx: x - 80, sy: y, sz: 260, tx: x, ty: y, tz: 0, t: 0, T: 0.6, arc: 0, aoe: T.r, dmg: T.p, ignite: sp.ignite * T.e, src: null, spin: 0 }; api.B.proj.push(p); look('fireball', api, x, y, T, p); api.S.play('whoosh'); } },
    meteor: { kind: 'dmg', element: 'fire', radius: 50, power: 74, pm: [1, 1.7, 2.9], bg: '#8a3a1a', icon: 'meteor', txt: (T) => `A meteor crashes down: ${R0(T.p)} damage, a burning blast and a smoking crater.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), p = { kind: 'meteor', x: x - 80, y, z: 260, sx: x - 80, sy: y, sz: 260, tx: x, ty: y, tz: 0, t: 0, T: 0.9, arc: 0, aoe: T.r, dmg: T.p, ignite: (sp.ignite || 0) * T.e, crater: sp.crater, src: null, spin: 0 }; api.B.proj.push(p); look('meteor', api, x, y, T, p); api.S.play('whoosh'); } },

    // --- common ---
    lesser_summoning: { name: 'Lesser Summoning', rarity: 'common', kind: 'summon', radius: 26, bg: '#7a2a3a', lbl: (T) => `SUMMON T${T.t}`, card: () => 'SUMMON', txt: sumTxt('common'), cast: (api, x, y, t, sp) => summonSpell(api, x, y, G.spellTier(sp, t), sp) },
    stoneskin: { name: 'Stoneskin', rarity: 'common', kind: 'buff', radius: 52, bg: '#6a6a7a', vals: [25, 40, 55], dur: 6, col: '#c8d4ec', card: () => 'ARMOR', lbl: (T) => `+${T.v} ARMOR`,
      txt: (T) => `Allies in the circle grow stone skin: +${T.v} armor for ${T.d.toFixed(1).replace('.0', '')}s.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), us = team(api, 0).filter((u) => near(u, x, y, T.r)); for (const u of us) { u.buffs.push({ k: 'armor', v: T.v, t: T.d }); api.FX.dust(u.x, u.y, 4); api.FX.sparkle(u.x, u.y - u.spr.h * 0.5, '#c8ccd4', 2); }
        look('stoneskin', api, x, y, T, us); api.S.play('clank'); } },
    haste: { name: 'Haste', rarity: 'common', kind: 'buff', radius: 55, bg: '#2a8a8a', vals: [0.4, 0.6, 0.8], dur: 5, col: '#9affea', card: () => 'SPEED', lbl: (T) => `+${R0(T.v * 100)}% SPEED`,
      txt: (T) => `Allies in the circle attack ${R0(T.v * 100)}% faster and move 25% faster for ${T.d.toFixed(1).replace('.0', '')}s.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), us = team(api, 0).filter((u) => near(u, x, y, T.r)); for (const u of us) { u.buffs.push({ k: 'aspd', v: 1 + T.v, t: T.d }, { k: 'spd', v: 1 + 0.25 * T.e, t: T.d }); api.FX.sparkle(u.x, u.y - 8, '#9affea', 3); }
        look('haste', api, x, y, T, us); api.S.play('whoosh'); } },
    ice_shards: { name: 'Ice Shards', rarity: 'common', kind: 'dmg', element: 'frost', radius: 26, power: 17, pm: [1, 1.6, 2.5], bg: '#3a8ac8', col: '#bfe8ff', txt: (T) => `Shards of ice burst from the ground: ${R0(T.p)} damage and a chill (three chills freeze).`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t); look('ice_shards', api, x, y, T); burstAs(api, COLD, x, y, T.r, T.p, { knock: 15, type: 'frost' });
        for (let i = 0; i < 10; i++) { const a = rnd() * 7, d = rnd() * T.r; api.FX.sparkle(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, i % 2 ? '#ffffff' : '#9ae4ff', 1); } api.S.play('clank'); } },

    // --- uncommon ---
    call_abyss: { name: 'Call of the Abyss', rarity: 'uncommon', kind: 'summon', radius: 28, bg: '#5a1a4a', lbl: (T) => `SUMMON T${T.t}`, card: () => 'SUMMON', txt: sumTxt('uncommon'), cast: (api, x, y, t, sp) => summonSpell(api, x, y, G.spellTier(sp, t), sp) },
    chain_lightning: { name: 'Chain Lightning', rarity: 'uncommon', kind: 'dmg', element: 'lightning', radius: 40, power: 34, n: [3, 4, 5], bg: '#4a4ad8', lbl: (T) => `DMG ${R0(T.p)} ×${T.n + 1}`, card: (T) => `DMG ${R0(T.p)}`,
      txt: (T) => `Lightning strikes the enemy nearest the spot for ${R0(T.p)}, then jumps to ${T.n} more (each jump 85% as strong).`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), hit = new Set(), arc = (...q) => { api.FX.bolt(...q); api.B.bolts.pop(); }; let from = { x, y: y - 120 }, cur = null, dmg = T.p; // (arc: rolls the battle's dice as it always did; the bolts you see are js/spellfx.js's)
        const foes = team(api, 1).filter((v) => !(v.invis > 0)); cur = foes.filter((v) => near(v, x, y, T.r * 1.5)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
        if (!cur) { arc(x, y - 120, x, y, '#9ab0ff'); look('chain_lightning', api, x, y, T, { hits: [] }); burstAs(api, BOLT, x, y, 14, T.p * 0.5, { knock: 10, type: 'lightning' }); api.S.play('zap'); return; }
        for (let k = 0; k <= T.n && cur; k++) { hit.add(cur); arc(from.x, from.y - (k ? (from.spr ? from.spr.h * 0.5 : 0) : 0), cur.x, cur.y - cur.spr.h * 0.5, '#9ab0ff'); api.damage(null, cur, dmg, { type: 'lightning' });
          from = cur; dmg *= 0.85; cur = foes.filter((v) => v.alive && !hit.has(v) && Math.hypot(v.x - from.x, v.y - from.y) < 70).sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0]; }
        look('chain_lightning', api, x, y, T, { hits: [...hit] }); api.S.play('zap'); } },
    poison_cloud: { name: 'Poison Cloud', rarity: 'uncommon', kind: 'debuff', hurts: 1, element: 'poison', radius: 34, power: 6, dur: 5, bg: '#4a8a2a', col: '#b8ff8a', card: () => 'POISON', lbl: (T) => `POISON ${R0(T.p * G.STATUS_RULES.poisonDps)}/s`,
      txt: (T) => `A choking cloud hangs over the spot for ${T.d.toFixed(1).replace('.0', '')}s, poisoning enemies inside: ${R0(T.p * G.STATUS_RULES.poisonDps)} damage per second a dose (up to 3 doses), and they move and attack up to 30% slower.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t); let left = T.d, acc = 0;
        look('poison_cloud', api, x, y, T);
        tick(api, (dt) => { left -= dt; acc += dt; if (acc >= 0.5) { acc = 0; for (const v of team(api, 1)) if (near(v, x, y, T.r)) api.status(v, 'poison', 1.2, T.p, null); } return left > 0; });
        api.S.play('sizzle'); } },
    hex: { name: 'Hex of Weakness', rarity: 'uncommon', kind: 'debuff', radius: 50, vals: [0.4, 0.5, 0.6], dur: 6, bg: '#5a2a7a', card: () => 'WEAKEN', lbl: (T) => `-${R0(T.v * 100)}% ATK`,
      txt: (T) => `Enemies in the circle deal ${R0(T.v * 100)}% less damage and move 30% slower for ${T.d.toFixed(1).replace('.0', '')}s.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), vs = team(api, 1).filter((v) => near(v, x, y, T.r)); for (const v of vs) { v.buffs.push({ k: 'atk', v: 1 - T.v, t: T.d }, { k: 'spd', v: 1 - 0.3 * T.e, t: T.d }); api.FX.sparkle(v.x, v.y - v.spr.h * 0.6, '#c080ff', 3); }
        look('hex', api, x, y, T, vs); api.S.play('zap'); } },
    regrowth: { name: 'Regrowth', rarity: 'uncommon', kind: 'heal', radius: 54, mend: { n: [45, 70, 110], q: 0.1, max: [90, 140, 215] }, dur: 5, bg: '#3a9a4a', card: () => 'REGEN', lbl: (T) => `REGEN ${G.spellMend(G.SPELLS.regrowth, T).n} +10%`,
      txt: (T) => `Over 5s, allies in the circle heal ${G.spellMend(G.SPELLS.regrowth, T).txt} each.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), us = team(api, 0).filter((u) => near(u, x, y, T.r)), M = G.spellMend(sp, T); for (const u of us) { u.buffs.push({ k: 'hot', v: M.of(u) / 5 / u.maxhp, t: 5, by: 'spells' }); api.FX.sparkle(u.x, u.y - 8, '#7dff8a', 3); }
        look('regrowth', api, x, y, T, us); api.S.play('heal'); } },

    // --- rare ---
    rift_gate: { name: 'Rift Gate', rarity: 'rare', kind: 'summon', radius: 30, bg: '#3a1a5a', lbl: (T) => `SUMMON T${T.t}`, card: () => 'SUMMON', txt: sumTxt('rare'), cast: (api, x, y, t, sp) => summonSpell(api, x, y, G.spellTier(sp, t), sp) },
    blizzard: { name: 'Blizzard', rarity: 'rare', kind: 'dmg', element: 'frost', radius: 48, power: 6, pm: [1, 1.35, 1.7], rm: [1, 1.05, 1.1], dur: 5, bg: '#6ab0e0', col: '#d8f4ff', card: () => 'FROST', lbl: (T) => `${R0(T.p * 2)} DMG/s`,
      txt: (T) => `A howling storm for ${T.d.toFixed(1).replace('.0', '')}s: ${R0(T.p * 2)} frost damage per second to enemies inside, and they freeze if they stay.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t); let left = T.d, acc = 0;
        look('blizzard', api, x, y, T);
        tick(api, (dt) => { left -= dt; acc += dt; if (acc >= 0.5) { acc = 0; for (const v of team(api, 1)) if (near(v, x, y, T.r)) { api.damage(null, v, T.p, { type: 'frost' }); } } return left > 0; });
        api.S.play('whoosh'); } },
    earthquake: { name: 'Earthquake', rarity: 'rare', kind: 'dmg', radius: 54, power: 32, pm: [1, 1.5, 2.35], rm: [1, 1.02, 1.04], vals: [1, 1.2, 1.4], bg: '#7a5a3a', col: '#e8c890',
      txt: (T) => `The ground heaves: ${R0(T.p)} damage to every grounded enemy nearby and a ${T.v}s stun.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t); api.B.shake = Math.max(api.B.shake || 0, 7);
        for (const v of team(api, 1)) if (near(v, x, y, T.r) && !api.flying(v)) { api.damage(null, v, T.p, { knock: 25 }); if (v.alive) api.stun(v, T.v); api.FX.dust(v.x, v.y, 6); }
        look('earthquake', api, x, y, T); let el = 0; tick(api, (dt) => { el += dt; if (el < 0.8) api.B.shake = Math.max(api.B.shake || 0, 4 * (1 - el / 0.8)); return el < 0.8; }); // (it rumbles on)
        for (let i = 0; i < 14; i++) { const a = rnd() * 7, d = rnd() * T.r; api.FX.dust(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, 2); }
        if (api.T.crater) api.T.crater(x, y, Math.min(16, T.r * 0.25)); api.S.play('boom'); } },
    battle_hymn: { name: 'Battle Hymn', rarity: 'rare', kind: 'buff', radius: 999, vals: [0.25, 0.35, 0.45], bg: '#b08a2a', lbl: (T) => `+${R0(T.v * 100)}% ATK +${R0(T.v * 40)} ARMOR`,
      card: () => 'ATTACK', // the card keeps it short; the description gives the armor, the reach (all allies) and the 7s
      txt: (T) => `A rousing hymn: all allies +${R0(T.v * 100)}% attack and +${R0(T.v * 40)} armor for 7s.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), us = team(api, 0); look('battle_hymn', api, x, y, T, us); for (const u of us) { u.buffs.push({ k: 'atk', v: 1 + T.v, t: 7, sp: 1 }, { k: 'armor', v: R0(T.v * 40), t: 7 }); api.FX.sparkle(u.x, u.y - u.spr.h * 0.7, '#ffd23a', 3); } api.S.play('horn'); } },
    holy_nova: { name: 'Dawnburst', rarity: 'rare', kind: 'heal', radius: 45, power: 30, mend: { n: [45, 65, 95], q: 0.1, max: [90, 125, 185] }, bg: '#c8a030', col: '#fff0a0', lbl: (T) => `+${G.spellMend(G.SPELLS.holy_nova, T).n} / -${R0(T.p * G.SPELL_DMG)}`, card: (T) => `NOVA ${G.spellMend(G.SPELLS.holy_nova, T).n}`,
      txt: (T) => `A burst of holy light: allies inside heal ${G.spellMend(G.SPELLS.holy_nova, T).txt} each, enemies inside take ${R0(T.p * G.SPELL_DMG)} radiant damage.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), us = api.units.filter((u) => u.alive && !u.gone && near(u, x, y, T.r)), M = G.spellMend(sp, T); look('holy_nova', api, x, y, T, us); for (const u of us) { if (!u.alive || u.gone) continue; if (u.team === 0) api.heal(u, M.of(u)); else api.damage(null, u, T.p * G.SPELL_DMG, { type: 'radiant' }); }
        api.S.play('heal'); } },

    // --- epic ---
    pact_pit: { name: 'Pact of the Pit', rarity: 'epic', kind: 'summon', radius: 32, bg: '#6a0a0a', lbl: (T) => `SUMMON T${T.t}`, card: () => 'SUMMON', txt: sumTxt('epic'), cast: (api, x, y, t, sp) => summonSpell(api, x, y, G.spellTier(sp, t), sp) },
    time_warp: { name: 'Time Warp', rarity: 'epic', kind: 'debuff', radius: 68, vals: [0.45, 0.38, 0.32], left: 1, dur: 7, bg: '#3a6a8a', col: '#a0e0ff', card: () => 'SLOW', lbl: (T) => `SLOW ${R0((1 - T.v) * 100)}%`,
      txt: (T) => `Time crawls inside the circle: enemies move and attack ${R0((1 - T.v) * 100)}% slower for ${T.d.toFixed(1).replace('.0', '')}s.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), vs = team(api, 1).filter((v) => near(v, x, y, T.r)); for (const v of vs) { v.buffs.push({ k: 'spd', v: T.v, t: T.d }, { k: 'aspd', v: T.v, t: T.d }); api.FX.sparkle(v.x, v.y - v.spr.h * 0.6, '#a0e0ff', 2); }
        look('time_warp', api, x, y, T, vs);
        api.S.play('zap'); } },
    firestorm: { name: 'Firestorm', rarity: 'epic', kind: 'dmg', element: 'fire', radius: 55, power: 21, n: [5, 7, 9], ignite: 0.6, bg: '#c04a1a', lbl: (T) => `DMG ${R0(T.p)} ×${T.n}`, card: (T) => `DMG ${R0(T.p)}`,
      txt: (T) => `${T.n} fireballs rain on the enemies in the area, each ${R0(T.p)} damage in a small blast, setting the ground alight.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t);
        const balls = [], F = team(api, 1).filter((v) => !(v.invis > 0) && near(v, x, y, T.r)).map((v) => [rnd(), v]).sort((a, b) => a[0] - b[0]).map((q) => q[1]); // (two of them at most are meant for the same foe, a lone one is no better a mark than it was; the rest fall where they may)
        for (let i = 0; i < T.n; i++) { const v = i < F.length * 2 ? F[i % F.length] : null, a = rnd() * 7, d = Math.sqrt(rnd()) * (v ? 7 : T.r), tx = (v ? v.x : x) + Math.cos(a) * d, ty = (v ? v.y : y) + Math.sin(a) * d * 0.55, dl = i * 0.16;
          balls.push({ kind: 'fireball', x: tx - 70, y: ty, z: 240, sx: tx - 70, sy: ty, sz: 240, tx, ty, tz: 0, t: -dl, T: 0.55, arc: 0, aoe: 18, dmg: T.p, ignite: sp.ignite * T.e, src: null, spin: 0 }); } api.B.proj.push(...balls); look('firestorm', api, x, y, T, balls); api.S.play('whoosh'); } },
    vortex: { name: 'Vortex', rarity: 'epic', kind: 'dmg', radius: 70, power: 38, pm: [1, 1.65, 2.6], rm: [1, 1.1, 1.2], blast: [26, 28, 30], bg: '#4a2a8a', col: '#d8b0ff',
      txt: (T) => `A vortex drags every enemy within reach toward its eye for a moment, then implodes for ${R0(T.p)} damage.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t); let a = 0; const DUR = 1.2;
        look('vortex', api, x, y, T);
        let done = false;
        tick(api, (dt) => { a += dt; if (a < DUR) { for (const v of team(api, 1)) if (near(v, x, y, T.r) && !v.big) { const dx = x - v.x, dy = y - v.y, d = Math.hypot(dx, dy) || 1, sp2 = Math.min(d, 90 * dt); v.x += dx / d * sp2; v.y += dy / d * sp2; } return true; }
          if (!done) { done = true; burstAs(api, RIFT, x, y, sp.blast[T.t - 1], T.p, { knock: 40, type: 'arcane' }); } return false; });
        api.S.play('whoosh'); } },

    // --- legendary ---
    far_realm: { name: 'Outer Dark Gate', rarity: 'legendary', kind: 'summon', radius: 36, bg: '#2a0a3a', lbl: (T) => `SUMMON T${T.t}`, card: () => 'SUMMON', txt: (T) => `Draws a great summoning circle; a random legendary creature steps out at Tier ${T.t} and fights for you this battle, at ${strTxt('legendary', T.t)} strength.`, cast: (api, x, y, t, sp) => summonSpell(api, x, y, G.spellTier(sp, t), sp) },
    judgment: { name: 'Divine Judgment', rarity: 'legendary', kind: 'dmg', radius: 43, power: 90, pm: [1, 1.6, 2.35], mend: { n: [80, 120, 170] }, bg: '#c8a040', col: '#fff6c0', vals: [2, 2.25, 2.5],
      txt: (T) => `A pillar of holy light falls: ${R0(T.p)} radiant damage and a ${T.v}s stun to enemies under it; allies under it heal ${G.spellMend(G.SPELLS.judgment, T).txt} health.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), t0 = api.B.time; let hit = false; const lit = []; look('judgment', api, x, y, T, lit); api.S.play('heal');
        tick(api, () => { if (hit) return false; if (api.B.time - t0 < 0.6) return true; hit = true; api.B.shake = Math.max(api.B.shake || 0, 6);
          for (const u of api.units) if (u.alive && !u.gone && near(u, x, y, T.r)) { lit.push(u); if (u.team === 0) api.heal(u, G.spellMend(sp, T).of(u)); else { api.damage(null, u, T.p, { type: 'radiant', knock: 30, dust: '#ffe680', sky: 1 }); if (u.alive) api.stun(u, T.v); } }
          for (let i = 0; i < 16; i++) api.FX.sparkle(x + (rnd() - 0.5) * T.r * 2, y + (rnd() - 0.5) * T.r * 0.6, '#fff6c0', 1); api.S.play('boom'); api.S.play('zap'); return false; }); } },
  };
  for (const id in S) { const sp = G.SPELLS[id] || (G.SPELLS[id] = { id }); Object.assign(sp, S[id]); sp.id = id; } // the originals keep name / rarity / power / radius from data.js
  // every spell's short description is its tier-1 text
  for (const id in G.SPELLS) { const sp = G.SPELLS[id]; if (sp.txt) sp.desc = sp.txt(G.spellTier(sp, 1)); }

  // ---------- icons (16×16 pixel art, drawn like the rest of the game's icons) ----------
  // The first ones, drawn anew (user, 28 Dec: "Update some of the older spell card art a little, like the battle hymn"): the same subjects in the same colours, but in light and shade (light from the upper left, dark to light in a ramp of five or six), like the later ones
  const tone = (R, v) => R[Math.max(0, Math.min(R.length - 1, Math.floor(v * R.length)))], dab = (P, fn) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const c = fn(x + 0.5, y + 0.5, x, y); if (c) P.px(x, y, c); } };
  // rows of letters, each a colour of pal ('.' none)
  const rowsOf = (P, pal, rows, x0 = 0, y0 = 0) => rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) P.px(x + x0, y + y0, pal[ch]); }));
  // a round body: R its ramp, dark to light; mark(nx, ny, light) may give another colour
  const orb = (P, cx, cy, rx, ry, R, mark) => dab(P, (x, y) => { const nx = (x - cx) / rx, ny = (y - cy) / ry, q = nx * nx + ny * ny; if (q > 1) return null; const l = 0.5 - nx * 0.38 - ny * 0.42 + Math.sqrt(1 - q) * 0.12; return (mark && mark(nx, ny, l)) || tone(R, l); });
  // a horn, a branch, a rope of fire: thick along its points [x, y, half its thickness]; at(t, side, light): t 0..1 along it, side -1..1 across it
  const tubeOf = (P, pts, R, at) => { const S = []; let L = 0; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < 14; k++) { const t = k / 14, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); S.push([f(0), f(1), b[2] + (c[2] - b[2]) * t]); } } S.push(pts[pts.length - 1]); L = S.length - 1;
    dab(P, (x, y) => { let b = 1e9, bi = 0; S.forEach((s, i) => { const d = Math.hypot(x - s[0], y - s[1]) / s[2]; if (d < b) { b = d; bi = i; } }); if (b > 1) return null; const s = S[bi], p = S[Math.max(0, bi - 1)], q = S[Math.min(L, bi + 1)], tx = q[0] - p[0], ty = q[1] - p[1], l = Math.hypot(tx, ty) || 1, sd = ((x - s[0]) * -ty + (y - s[1]) * tx) / l / s[2], nx = -ty / l * sd, ny = tx / l * sd, li = 0.5 - nx * 0.36 - ny * 0.46; return (at && at(bi / L, sd, li)) || tone(R, li); }); };
  const FIRE = ['#8a2410', '#d8481a', '#ff7a1a', '#ffa82e', '#ffd860', '#fff6c8'], GOLD = ['#6a4312', '#9a6a1e', '#d09a34', '#f2c85a', '#fff0a8'], ROCK = ['#3a3034', '#574a4a', '#7a6a60', '#9c8a78', '#c0ae96'];
  const star = (P, x, y, c = '#ffffff', c2) => { P.px(x, y, c); if (c2) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P.px(x + a, y + b, c2); };
  const ICONS = {
    heal(P) { const R = ['#6e0c26', '#a01834', '#d02c44', '#ee4a5e', '#ff8490', '#ffc4c4']; dab(P, (x, y) => { const c = x < 8 ? 5.05 : 10.95, d = Math.hypot(x - c, y - 5.4) / 3.55, low = y > 5.2 && Math.abs(x - 8) < (14.4 - y) * 0.79 && Math.abs(x - 8) < 6.4; if (d > 1 && !low) return null; if (y < 4.4 && Math.abs(x - 8) < 0.6) return null; const u = y < 6.4 ? (x - c) / 3.5 * 0.7 + (x - 8) / 12 : (x - 8) / 5.4, v = (y - 7.4) / 7; return tone(R, 0.55 - u * 0.36 - v * 0.42); }); P.px(3, 4, '#ffffff'); P.px(4, 3, '#ffffff'); P.px(4, 4, '#ffe8e8'); star(P, 14, 12, '#ffffff', '#7ae89a'); star(P, 1, 13, '#c8ffd0'); P.px(15, 1, '#c8ffd0'); P.px(3, 14, '#7ae89a'); },
    lightning(P) { rowsOf(P, { a: '#b8780e', b: '#ffc832', c: '#ffee80', w: '#ffffff', s: '#9ac0ff', e: '#dceaff' }, [
      '................',
      '.......bbbbb....',
      '......bcwcba....',
      '......bwcba.....',
      '.s...bcwcb......',
      '.....bwcba....s.',
      '....bcwcccccb...',
      '....bccwwwcba...',
      '....aaabwcba....',
      '......bcwba.....',
      '......bwca......',
      '.....bcwa....s..',
      '..s..bca........',
      '.....ba..e......',
      '..e.sb.e...s....',
      '................']); },
    drums(P) { const B = ['#4a140c', '#74210f', '#a0341c', '#c24c2a', '#dc6e42'], SK = ['#b8a070', '#d8c494', '#f0e2bc', '#fff8e0']; dab(P, (x, y) => { if (x < 2 || x > 14) return null; const u = (x - 8) / 6, base = 12.6 + 1.7 * Math.sqrt(Math.max(0, 1 - u * u)), top = 6; if (y < top || y > base) return null; const l = 0.62 - u * 0.42 - u * u * 0.12, k = base - y; if (k < 1.2) return tone(['#3a2410', '#6a4312', '#a8762a', '#e0b04a'], l); const z = Math.abs(((x - 2) / 3) % 2 - 1) * 5.2 + 7.6 + 1.2 * Math.sqrt(Math.max(0, 1 - u * u)) - 0.6; return Math.abs(y - z) < 0.85 ? tone(['#a89058', '#e0c888', '#f8e8b8'], l) : tone(B, l); });
      orb(P, 8, 6.2, 6.4, 2.6, ['#6a4312', '#a8762a', '#e0b04a', '#f4d47a']); dab(P, (x, y) => { const u = (x - 8) / 5.4, v = (y - 6) / 1.8; return u * u + v * v < 1 ? tone(SK, 0.6 - u * 0.3 - v * 0.25) : null; });
      for (const [a, b, c, d] of [[1, 1, 6, 4.6], [15, 1, 10, 4.6]]) P.l(a, b, c, d, 1, '#c89458'); for (const x of [6, 9]) { P.r(x, 4, 2, 2, '#8a4a2a'); P.px(x, 4, '#e8a070'); } },
    fireball(P) { tubeOf(P, [[14.6, 1.4, 0.5], [12, 4, 1.7], [9, 7, 3.2], [6.4, 9.6, 4.4]], FIRE, (t, sd, l) => { if (t > 0.99) return null; const q = Math.abs(sd) + (1 - t) * 0.5; return q > 1.02 ? null : tone(FIRE, 0.98 - q * 0.86); });
      dab(P, (x, y) => { const d = Math.hypot(x - 6, y - 10); return d < 4.9 ? tone(FIRE, 1.04 - d / 5.4 - (y - 10) * 0.03) : null; }); for (const [x, y, c] of [[8, 2, 2], [9, 3, 3], [13, 6, 2], [12, 7, 3], [11, 10, 2], [6, 4, 2], [14, 3, 4]]) P.px(x, y, FIRE[c]); P.px(4, 8, '#ffffff'); P.px(5, 8, '#ffffff'); P.px(4, 9, '#ffffff'); P.px(15, 5, '#ffa82e'); P.px(10, 14, '#ff7a1a'); P.px(1, 5, '#ffa82e'); },
    meteor(P) { tubeOf(P, [[15, 0.8, 0.8], [12, 3.8, 2.4], [8.6, 7.2, 4.2]], FIRE, (t, sd) => tone(FIRE, 0.86 - Math.abs(sd) * 0.7 - (1 - t) * 0.2)); for (const [x, y] of [[10, 1], [14, 5], [13, 8]]) P.px(x, y, '#ff7a1a');
      orb(P, 6.2, 9.8, 5, 5, ROCK, (nx, ny, l) => (nx - ny > 0.95 || (nx > 0.5 && ny > 0.1 && nx + ny < 1.1) ? (nx - ny > 1.1 ? '#ffa82e' : '#d8481a') : null)); // (the side that burns)
      rowsOf(P, { a: '#574a4a', b: '#3a3034', c: '#c0ae96', o: '#ff7a1a', y: '#ffc040' }, ['...bb..', '..ba...', '..cc...', '.....y.', 'bb..oy.', 'c..oo..', '...o...', '..oo...'], 2, 6); },
    lesser_summoning(P) { dab(P, (x, y) => { const q = Math.hypot((x - 8) / 7.4, (y - 11.8) / 3.4); if (q > 1) return null; if (q > 0.82) return x + y * 2 < 29 ? '#ffc070' : '#ff6a2a'; if (q > 0.62) return '#5a1010'; const a = Math.atan2((y - 11.8) * 2.2, x - 8) / Math.PI * 3; return Math.abs(a - Math.round(a)) < 0.2 ? '#ffb060' : '#8a1c14'; });
      rowsOf(P, { h: '#f8e8c0', k: '#b89868', a: '#5a0f14', b: '#96201c', c: '#cc3c28', d: '#f07848', y: '#fff080', m: '#2a0508' }, [
      '.h......k..',
      '.hk....kk..',
      '..kdccbk...',
      'd.dccccb.b.',
      '.dcyccyba..',
      '..ccccbb...',
      '..dcmmcb...',
      '...bccb....',
      '..dccccba..',
      '.dcdccbbca.',
      '.d.cccba.b.',
      '...cb.ba...'], 3, 1); },
    call_abyss(P) { dab(P, (x, y) => { const q = Math.hypot((x - 8) / 7.2, (y - 12) / 3); if (q > 1) return null; return q > 0.8 ? (x < 9 ? '#ff90e8' : '#c040a0') : q > 0.58 ? '#6a1a58' : '#1a0410'; });
      rowsOf(P, { a: '#3a0c30', b: '#6e1e58', c: '#a03a84', d: '#d068b0', w: '#fff0fa', v: '#d8b0cc' }, [
      '................',
      '.....w...w......',
      '..w..w...w......',
      '..w..dc..dc..w..',
      '..dc.dcb.dcb.v..',
      '..dcb.dcbdcb.cb.',
      '...dcbdccdcbdcb.',
      '...cdccdcccdcba.',
      '....cdccccccba..',
      '.w..cdcccccbba..',
      '.wdccdccccbba...',
      '..ccccccccbba...',
      '...bbcccccba....',
      '.....bbbbba.....']); P.px(1, 5, '#ff90e8'); P.px(14, 1, '#ff90e8'); P.px(7, 0, '#d068b0'); },
    rift_gate(P) { const C = ['#3a1470', '#6a2cc0', '#9a54f0', '#c890ff', '#f0dcff', '#ffffff'], cx = (y) => 8 + [0.8, 0.8, 1, 0.4, -0.3, -0.8, -0.2, 0.5, 0.9, 0.3, -0.5, -0.9, -0.3, 0.3, 0.2, 0][Math.floor(y)]; dab(P, (x, y) => { const w = 4.4 * Math.sin(Math.PI * Math.min(1, (y - 0.4) / 15.2)) ** 0.8, d = Math.abs(x - cx(y)) / Math.max(0.6, w); return y > 0.9 && y < 15 && d < 1 ? tone(C, 1.05 - d) : null; });
      for (const [x, y, c] of [[2, 3, 3], [2, 4, 2], [1, 9, 2], [2, 12, 3], [3, 13, 2], [13, 2, 2], [14, 6, 3], [14, 7, 2], [13, 11, 3], [14, 12, 2], [12, 13, 4]]) P.px(x, y, C[c]); },
    pact_pit(P) { dab(P, (x, y) => { const q = Math.hypot((x - 8) / 7.3, (y - 12.4) / 2.9); if (q > 1) return null; return q > 0.8 ? (x < 9 ? '#ffb040' : '#ff5a1a') : q > 0.55 ? '#c8240e' : '#ff7a1a'; });
      rowsOf(P, { h: '#fff0c8', i: '#d8b880', j: '#8a6040', a: '#3c0408', b: '#700c10', c: '#a81c18', d: '#d8402a', e: '#ff8050', y: '#ffe860', w: '#ffffff', m: '#1a0204' }, [
      '.h............i.',
      '.hi..........ij.',
      '.hij........iij.',
      '..hij.eddc..ij..',
      '..hiieddccciij..',
      '...jeddccccbj...',
      '....dbbccbbb....',
      '...edwybbywcb...',
      '...eddyccyccb...',
      '....ddcbbccb....',
      '....dcmmmmcb....',
      '....cmwmmwmb....',
      '.....ccccbb.....',
      '......cbba......']); },
    far_realm(P) { const C = ['#24083a', '#4a1480', '#7a2ac0', '#a858f0', '#dca8ff']; dab(P, (x, y) => { const dx = x - 8, dy = y - 8, d = Math.hypot(dx, dy); if (d > 7.3) return null; const l = 0.5 - dx / 7 * 0.34 - dy / 7 * 0.38; if (d > 5.1) return Math.abs(Math.abs(dx) - Math.abs(dy)) < 0.6 && d > 5.4 && d < 6.9 ? '#ffe890' : tone(C, 0.28 + l * 0.68); return Math.sin(Math.atan2(dy, dx) * 3 + d * 1.7) > 0.4 && d > 3 ? '#3a1068' : '#0e0218'; });
      rowsOf(P, { y: '#ffd860', w: '#fff8d0', o: '#ff8a2a', k: '#160208', e: '#b86a1a' }, ['..wwww..', '.wwookyy', 'wwyokoyy', '.yyokoe.', '..yyee..'].map((r) => r), 4, 5); },
    stoneskin(P) { const R = ['#46464f', '#62626e', '#80808e', '#a0a0ae', '#c4c4d0', '#e6e6ee']; dab(P, (x, y) => { const u = (x - 8) / 5.8, v = (y - 1.4) / 13.2, w = v < 0.42 ? 1 : Math.sqrt(Math.max(0, 1 - ((v - 0.42) / 0.58) ** 2)); if (v < 0 || v > 1 || Math.abs(u) > w || (v < 0.07 && Math.abs(u) > 0.94)) return null; const e = Math.min((w - Math.abs(u)) * 5.8, v * 13.2), row = Math.floor((y - 1) / 3.4), sx = (x + (row % 2) * 2.6 + 0.4) % 5.2, sy = (y - 1) - row * 3.4;
        if (e < 1.15) return tone(R, u < 0 || v < 0.1 ? 0.92 - v * 0.3 : 0.36 - v * 0.12); if (sx < 1 || sy > 2.5) return '#3a3a44'; const n = Math.sin(row * 12.9 + Math.floor((x + (row % 2) * 2.6 + 0.4) / 5.2) * 7.7); return tone(R, 0.52 + n * 0.13 - u * 0.16 - v * 0.14 + (sy < 1 ? 0.18 : 0)); }); for (const [x, y, c] of [[4, 4, '#6a9a4a'], [5, 4, '#8aba5a'], [4, 5, '#4e7a38'], [10, 10, '#6a9a4a'], [9, 11, '#4e7a38']]) P.px(x, y, c); },
    haste(P) { rowsOf(P, { a: '#0e5a58', b: '#1c8a84', c: '#36bcae', d: '#74e8d8', e: '#c0fff2', g: '#d09a34', G: '#ffe48a', w: '#ffffff', v: '#c4dce8', u: '#86a8c0', s: '#4a3018' }, [ // (its wing grows out of the ankle's side and sweeps back; user, 28 Dec: "its wings are facing the other direction and originate on the side of the boot rather than the front"; and "so it shows the new boot and recenter after": the toe stood out of the picture. The whole boot, a clear pixel for its outline all round, in the middle)
      '....GGGGGg....',
      'w...edccbb....',
      'www.edccbb....',
      '.wwwwdccbb....',
      '.uvwwwwcbb....',
      'wwwwvwwwbb....',
      '.uvwwwvwwb....',
      '...uuvwwvb....',
      '.wwwwwwvwcb...',
      '..uuvvvvGGdcc.',
      '....dcccGccccb',
      '....ddccccccbb',
      '....GGGggggggg',
      '....sss..sssss'], 1, 1); },
    ice_shards(P) { const cr = (x0, y0, x1, y1, w) => { const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L; dab(P, (x, y) => { const t = ((x - x0) * ux + (y - y0) * uy) / L, s = (x - x0) * -uy + (y - y0) * ux; if (t < 0 || t > 1) return null; const h = t < 0.72 ? w * (0.2 + 0.8 * t / 0.72) : w * (1 - t) / 0.28; if (Math.abs(s) > h) return null; const q = s / h; return q > 0.35 ? (t > 0.72 ? '#e8faff' : '#c4ecff') : q > -0.2 ? (t > 0.72 ? '#ffffff' : '#8ad0f6') : t > 0.72 ? '#8ad0f6' : '#3a8ad0'; }); };
      cr(4.4, 15, 1.6, 4.4, 1.9); cr(11.6, 15, 14.6, 4, 1.9); cr(8, 15.6, 8, 0.6, 2.9); P.px(4, 2, '#ffffff'); P.px(12, 1, '#c4ecff'); P.px(8, 3, '#ffffff'); },
    chain_lightning(P) { rowsOf(P, { a: '#a8700e', b: '#ffc832', c: '#fff08a', w: '#ffffff', p: '#3a52d0', q: '#7a96ff', r: '#c8d8ff', o: '#e8f0ff' }, [
      '.......bb.......',
      '..o...bcb.......',
      '.....bwba....q..',
      '....bwcbbb..qr..',
      '...bcwwwca.qrq..',
      '...aabwcaqrwqp..',
      '....bwca.qwrqqq.',
      '....bca.qrwwwrp.',
      '...bca..ppqwrp..',
      '...ba.....qwqp..',
      '..ba..o..qwqp...',
      '..b......qrp....',
      '.........qp...o.',
      '.o......qp......',
      '........q.......',
      '................']); },
    poison_cloud(P) { P.r(3, 5, 10, 8, '#4e9a30'); for (const [x, y, rx, ry, q] of [[2.6, 9.2, 2.3, 2.1, 1], [13.4, 8.6, 2.3, 2.1, 1], [4, 12.3, 2.7, 2.1, 1], [8.4, 13, 2.8, 2, 1], [12.4, 12.2, 2.3, 1.9, 1], [4, 4.8, 2.8, 2.5, 0], [12.2, 4.8, 2.5, 2.3, 0], [8.2, 3.2, 3, 2.6, 0]]) P.e(x, y, rx, ry, q ? '#58ac36' : '#78cc48'); P.r(3, 3, 2, 1, '#b8ff8a'); P.r(7, 1, 2, 1, '#b8ff8a'); P.r(11, 3, 1, 1, '#b8ff8a'); P.r(1, 8, 1, 1, '#a8f07a');
      const B = '#f0ecd6', S = '#c2c69e', D = '#182410', G2 = '#33691f'; P.r(4, 4, 8, 1, G2); P.r(3, 5, 10, 5, G2); P.r(4, 10, 8, 2, G2); P.r(5, 4, 6, 1, B); P.r(4, 5, 8, 4, B); P.r(5, 9, 6, 2, B); P.r(5, 11, 1, 1, B); P.r(7, 11, 2, 1, B); P.r(10, 11, 1, 1, S); P.r(11, 5, 1, 4, S); P.r(10, 9, 1, 2, S); P.r(5, 6, 2, 2, D); P.r(9, 6, 2, 2, D); P.r(7, 8, 2, 1, D); }, // (a death's head in the middle of the gas)
    hex(P) { P.e(8, 8, 7, 4.4, '#3a1050'); P.e(8, 8, 5.6, 3.4, '#c070ff'); P.e(8, 8, 2.6, 2.6, '#1a0420'); P.e(8, 8, 1, 2.2, '#ff3a5a'); P.l(1, 8, 3, 8, 1, '#c070ff'); P.l(13, 8, 15, 8, 1, '#c070ff'); },
    regrowth(P) { const lf = (x0, y0, x1, y1, w, R) => { const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L; dab(P, (x, y) => { const t = ((x - x0) * ux + (y - y0) * uy) / L, s = (x - x0) * -uy + (y - y0) * ux, h = w * Math.sin(Math.PI * Math.pow(Math.max(0, Math.min(1, t)), 0.8)); if (t < 0 || t > 1 || Math.abs(s) > h) return null; if (Math.abs(s) < 0.5 && t > 0.08 && t < 0.86) return '#d8ffc0'; return tone(R, 0.5 - (s * -uy) * 0.16 - (s * ux) * 0.2 + (t - 0.5) * 0.2); }); };
      const R = ['#14502c', '#1f7a3a', '#36a64c', '#5ccc62', '#9af08a']; lf(8, 12.6, 14.4, 5, 2.6, R); lf(7.6, 11, 4.2, 0.6, 3.1, R); P.l(8, 15, 7.6, 10, 1, '#5ccc62'); P.px(8, 14, '#1f7a3a'); lf(7.6, 14, 1, 11, 1.7, R); star(P, 13, 2, '#ffffff', '#9affb0'); P.px(1, 7, '#c8ffd0'); P.px(12, 13, '#c8ffd0'); },
    blizzard(P) { const W = ['#3a86c4', '#7ac0ee', '#bfe8ff', '#ffffff'], fl = (x, y, b) => { P.r(x - 1, y, 3, 1, '#ffffff'); P.r(x, y - 1, 1, 3, '#ffffff'); P.px(x, y, '#9ad4f6'); if (b) for (const [i, j] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) P.px(x + i, y + j, '#cfeeff'); };
      tubeOf(P, [[0.6, 6.6, 0.8], [5, 6.4, 1.1], [9, 6.2, 1.15], [11.6, 4.4, 1.1], [10.4, 2, 1], [8.2, 2.8, 0.8]], W); tubeOf(P, [[0.4, 10, 0.8], [6, 9.8, 1.1], [11.4, 9.6, 1.2], [14.2, 11.4, 1.1], [13, 13.8, 1], [10.8, 13, 0.8]], W); tubeOf(P, [[2.4, 13.6, 0.8], [5, 13.6, 1], [7.6, 13.4, 0.8]], W); fl(3, 2, 1); fl(14, 6, 1); P.px(14, 1, '#ffffff'); }, // (the wind, and the snow in it)
    earthquake(P) { rowsOf(P, { g: '#8a9a4a', G: '#b8c86a', a: '#3a2414', b: '#5c3c22', c: '#80583a', d: '#a87c50', e: '#d0a874', k: '#140a08', o: '#ff7a1a', y: '#ffd860' }, [
      '................',
      '...ed.......ed..',
      '...dc..ed...cb..',
      '.......dcb......',
      '.d...........e..',
      '..........d.dcb.',
      '....de..........',
      'GGGGg........GGg',
      'eddddGg..GGgeddd',
      'ddcccddk.kedddcc',
      'dcccccbkokcddccc',
      'ccbccckoyokccccb',
      'cccbbbkoyokbccbb',
      'bccbbkoyokbbbbbb',
      'bbbbbkoyyokbbbba',
      'abbaakoyyokaabba']); },
    battle_hymn(P) { const R = ['#5c3216', '#8e5826', '#c48a40', '#e8b868', '#ffe0a0', '#fff6d8']; tubeOf(P, [[0.9, 14.4, 0.7], [4.4, 13.4, 1.4], [8, 10.6, 2.2], [10.4, 7.6, 2.9]], R, (t, sd, l) => (t < 0.14 || (t > 0.44 && t < 0.56) ? tone(GOLD, l + 0.16) : null));
      dab(P, (x, y) => { const dx = x - 11.2, dy = y - 5.9, a = (dx * 0.8 + dy * 0.6) / 4.5, b = (dx * 0.6 - dy * 0.8) / 2.3, q = Math.hypot(a, b); return q > 1 ? null : q > 0.66 ? tone(GOLD, 0.92 - a * 0.42 + b * 0.1) : b > 0 ? '#3a1a0c' : '#7a4420'; }); // (into its mouth, with a rim of gold)
      rowsOf(P, { n: '#ffffff', m: '#ffe9a0' }, ['.nnnn', '.nnnm', '.n..m', 'nn.mm', 'nn.mm'], 1, 1); rowsOf(P, { n: '#ffffff', m: '#ffe9a0' }, ['.nm', '.n.', 'nn.', 'nn.'], 12, 11); },
    holy_nova(P) { dab(P, (x, y) => { const dx = Math.abs(x - 8), dy = Math.abs(y - 8), a = Math.max(dx, dy), b = Math.min(dx, dy), p = Math.abs(dx - dy) * 0.707, d = Math.hypot(dx, dy), s = x + y - 16; if (d < 3.7) return d < 1.8 ? '#ffffff' : s < -2 ? '#ffffff' : s < 1.6 ? '#fff6c0' : s < 3.6 ? '#ffe070' : '#ffc83a'; if (b < 1 && a < 7.9) return a < 5.5 ? '#fff0a8' : s < 0 ? '#ffe070' : '#ffc83a'; if (p < 0.8 && d < 6.6) return s < -3 ? '#fff0a8' : '#ffc83a'; return d < 4.8 ? (s < 0 ? '#e0a02c' : '#b0701a') : null; }); },
    time_warp(P) { dab(P, (x, y) => { if (y < 3 || y > 13) return null; const v = Math.abs(y - 8) / 5, w = 0.7 + 3.9 * Math.pow(v, 0.8), u = (x - 8) / w; if (Math.abs(u) > 1) return null; if (Math.abs(u) > 1 - 1 / w && w > 1.6) return u < 0 ? '#f0fcff' : '#9ad0ee'; const sand = y < 8 ? y > 4.9 : y > 11.4 - (1 - Math.abs(x - 8) / 4) * 1.6; return sand ? (u < -0.1 ? '#8ae0ff' : u < 0.4 ? '#4ab4f0' : '#2a80c8') : u < -0.3 ? '#4a7ea0' : '#2c5474'; }); P.l(8, 8, 8, 11, 1, '#c4f2ff');
      for (const y of [1, 13]) { P.r(3, y, 10, 2, '#d09a34'); P.r(3, y, 9, 1, '#ffe48a'); P.r(11, y + 1, 2, 1, '#8a5a1a'); P.px(2, y, '#d09a34'); P.px(13, y, '#9a6a1e'); P.px(2, y + 1, '#9a6a1e'); P.px(13, y + 1, '#6a4312'); } P.l(3, 3, 3, 12, 1, '#d09a34'); P.l(12, 3, 12, 12, 1, '#9a6a1e'); star(P, 14, 5, '#ffffff'); star(P, 1, 9, '#c4f2ff'); },
    firestorm(P) { dab(P, (x, y) => { const h = 2.2 + 1.5 * Math.sin(x * 1.5 + 0.6) + 0.8 * Math.sin(x * 3.1), k = (15.4 - y) / Math.max(1, h); return y > 11 && k < 1 && x > 0.6 && x < 15.4 ? tone(FIRE, 0.8 - k * 0.72) : null; }); const b = (x, y, r) => { tubeOf(P, [[x + r * 2.4, y - r * 2.4, 0.4], [x + r, y - r, r * 0.6], [x, y, r]], FIRE, (t, sd) => tone(FIRE, 0.3 + t * 0.5 - Math.abs(sd) * 0.3)); dab(P, (a, c) => { const d = Math.hypot(a - x, c - y); return d < r ? tone(FIRE, 1.08 - d / r * 0.6) : null; }); };
      b(11.2, 4.4, 1.7); b(3.6, 5.6, 2); b(8.2, 9.2, 2.3); P.px(14, 9, '#ffa82e'); P.px(1, 9, '#ff7a1a'); },
    vortex(P) { const C = ['#1c0a3c', '#3c1c80', '#6a3cc8', '#a070f4', '#d8b8ff', '#ffffff']; dab(P, (x, y) => { const dx = (x - 8) / 7.3, dy = (y - 8) / 6.2, d = Math.hypot(dx, dy); if (d > 1) return null; const a = Math.atan2(dy, dx), s = 0.5 + 0.5 * Math.cos(a * 2 - d * 9.5 + 1.2); if (d < 0.17) return '#ffffff'; if (d < 0.3) return '#d8b8ff'; return tone(C, s * (0.86 - d * 0.2) * (d > 0.86 ? 0.7 : 1) + (dx + dy < 0 ? 0.05 : -0.05)); }); P.px(1, 2, '#d8b8ff'); P.px(14, 13, '#d8b8ff'); P.px(14, 1, '#a070f4'); P.px(1, 14, '#a070f4'); },
    judgment(P) { dab(P, (x, y) => { const u = Math.abs(x - 8), w = 1.6 + y * 0.17, q = Math.hypot((x - 8) / 7.8, (y - 13) / 2.6); if (y < 13 && u < w) return u < w * 0.42 ? '#ffffff' : u < w * 0.74 ? '#fff6c0' : x < 8 ? '#ffe070' : '#f0c048'; if (q > 1) return null; return q > 0.84 ? '#e0a02c' : q > 0.62 ? '#fff0a8' : q > 0.46 ? '#ffd04a' : '#ffffff'; });
      for (const [x, y, c] of [[3, 2, '#ffffff'], [12, 3, '#ffffff'], [2, 7, '#ffe070'], [13, 8, '#ffd860']]) { P.px(x, y, c); P.px(x, y + 1, '#ffd860'); } },
  };
  const OUTL = { blizzard: '#12304e' }; // (the wind has a softer line round it)
  G.SPELL_ICON = G.SPELL_ICON || {};
  for (const id in ICONS) G.SPELL_ICON[id] = 'sp_' + id;
  const mk = G.makeIcons;
  G.makeIcons = () => { mk(); for (const id in ICONS) G.lazy(G.icons, 'sp_' + id, () => { const [c, g] = G.Art.canvas(16, 16), P = G.Art.pen(g); ICONS[id](P); return G.Art.finish(c, OUTL[id] ? { seed: 11, noise: 0.04, outline: OUTL[id] } : { seed: 11, noise: 0.04 }); }); }; // (made on first use: G.lazy)
})();
