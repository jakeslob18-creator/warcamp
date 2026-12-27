// ===== WARCAMP — spells: tiers, casts, the spell list and its icons =====
// Spells tier up like units: a second copy of a spell you hold evolves it (Tier 1 → 2 → 3). Every spell has a cast
// (api, x, y, tier, sp) run by the battle (B.castSpell), a card headline lbl(T) and a description txt(T) built from its
// tier numbers, so the card, the details panel and the "evolves" preview always agree. A spell that works over time or on a
// stat says just that on its card (card(): REGEN, POISON, SLOW ...); its numbers are in the details. T = G.spellTier(sp, tier):
//   T.t tier · T.p power (× 1 / 1.6 / 2.4, or the spell's own pm) · T.r radius (× 1 / 1.1 / 1.2, or its own rm) · T.d duration (× 1 / 1.25 / 1.5)
// A rule for every damage spell: at Tier 3 it does more than any Tier 1 of the next rarity up, as units do (common 53 > 45, uncommon
// 82-108 > 64, rare 104 > 100, epic 112 and up > 110; tests: work/spellbal/rule.js). Whoever changes a power keeps to it.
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
  const LOWER = { uncommon: 'common', rare: 'uncommon', epic: 'rare', legendary: 'epic' }; // (what an echo of a summoning calls)
  function summonSpell(api, x, y, T, sp) {
    const pool = G.summonPool((T.e < 1 && LOWER[sp.rarity]) || sp.rarity); if (!pool.length) return;
    const def = pool[(rnd() * pool.length) | 0], st = G.tierStats(def, T.t), n = Math.max(1, st.count), R = 24 + Math.min(14, n * 4) + (def.big ? 10 : 0);
    { const [, c1, c2] = CIRCLE[def.race] || CIRCLE.other; look('gate', api, x, y, T, { id: sp.id, R, at: 0.75, cols: [c1, c1, c2] }); }
    summonCircle(api, x, y, R, def.race, 0.75, () => {
      api.B.shake = Math.max(api.B.shake || 0, def.big ? 4 : 2); api.S.play(def.big ? 'roar' : 'boom');
      for (let i = 0; i < n; i++) {
        const ang = n > 1 ? (i / n) * Math.PI * 2 + 0.4 : 0, rr = n > 1 ? R * 0.45 : 0;
        const u = api.summon(null, def.id, T.t, x + Math.cos(ang) * rr, y + Math.sin(ang) * rr * 0.5, { team: 0, scale: sp.scale || 0.75 });
        if (u) { u.flash = 0.35; u.stun = Math.max(u.stun || 0, 0.35); u.spellSummon = true; for (let k = 0; k < 2; k++) api.FX.smoke(u.x + (rnd() - 0.5) * 10, u.y); api.FX.sparkle(u.x, u.y - 4, (CIRCLE[def.race] || CIRCLE.other)[2], 6); }
      }
      api.text(x, y - 30, G.unitName ? G.unitName(def, T.t) : def.name, '#ffd0a0', 1.1);
    });
  }
  const sumTxt = (rar) => (T) => `Draws a summoning circle; a random ${rar} ${ANGEL_RAR.includes(rar) ? 'demon, aberration or angel' : 'demon or aberration'} steps out at Tier ${T.t} and fights for you this battle (summons at 75% strength).`;

  // a blast that isn't fire: the sparks it throws take the spell's colours
  const burstAs = (api, cols, x, y, r, dmg, o) => { const B = api.B, n0 = B.parts.length; api.explode(x, y, r, dmg, null, o); if (G.SpellFx) G.SpellFx.recolor(B, n0, cols, x, y); };
  const COLD = ['#ffffff', '#bfe8ff', '#7ac8f0', '#c8e4f4'], BOLT = ['#ffffff', '#cfe0ff', '#7aa4ff', '#4a5478'], RIFT = ['#ffffff', '#e0c0ff', '#a060ff', '#3a2a58'];

  // ---------- the spells ----------
  const S = {
    // --- the originals, now tiered ---
    heal: { kind: 'heal', bg: '#2f8a4a', icon: 'heart', lbl: (T) => `HEAL ${R0(T.p)}`, txt: (T) => `Heals allies in the circle for ${R0(T.p)} + ${R0(20 * (1 + 0.25 * (T.t - 1)))}% of their health.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), us = team(api, 0).filter((u) => near(u, x, y, T.r)); for (const u of us) api.heal(u, T.p + u.maxhp * 0.2 * T.e * (1 + 0.25 * (T.t - 1))); look('heal', api, x, y, T, us); api.S.play('heal'); } },
    lightning: { kind: 'dmg', element: 'lightning', bg: '#3a5ad8', icon: 'bolt', txt: (T) => `A bolt from above: ${R0(T.p)} damage in a small area. May set grass alight.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t); look('lightning', api, x, y, T); burstAs(api, BOLT, x, y, T.r, T.p, { ignite: sp.ignite * T.e, knock: 20, type: 'lightning' }); api.S.play('zap'); } },
    // War Drums: allies within earshot of the drums (the circle) fight harder; the circle grows with tier like other area spells
    drums: { kind: 'buff', bg: '#a8402a', icon: 'drum', radius: 60, vals: [0.4, 0.55, 0.7], card: () => 'ATTACK', lbl: (T) => `+${R0(T.v * 100)}% ATK`, txt: (T) => `Allies in the circle deal ${R0(T.v * 100)}% more damage, with blows and abilities alike, for ${(6 * DM[T.t - 1]).toFixed(1).replace('.0', '')}s.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), us = team(api, 0).filter((u) => near(u, x, y, T.r)); for (const u of us) { u.buffs.push({ k: 'atk', v: 1 + T.v, t: 6 * DM[T.t - 1], sp: 1 }); api.FX.sparkle(u.x, u.y - 10, '#ff8a3a', 2); }
        look('drums', api, x, y, T, us); const t0 = api.B.time, beats = [0.12, 0.42, 0.72]; tick(api, () => { while (beats.length && api.B.time - t0 >= beats[0]) { beats.shift(); api.S.play('thud'); } return beats.length > 0; }); api.S.play('roar'); } },
    fireball: { kind: 'dmg', element: 'fire', pm: [1, 1.6, 2.6], bg: '#d0561a', icon: 'flame', txt: (T) => `A big explosion: ${R0(T.p)} damage and everything in it catches fire.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), p = { kind: 'fireball', x: x - 80, y, z: 260, sx: x - 80, sy: y, sz: 260, tx: x, ty: y, tz: 0, t: 0, T: 0.6, arc: 0, aoe: T.r, dmg: T.p, ignite: sp.ignite * T.e, src: null, spin: 0 }; api.B.proj.push(p); look('fireball', api, x, y, T, p); api.S.play('whoosh'); } },
    meteor: { kind: 'dmg', element: 'fire', bg: '#8a3a1a', icon: 'meteor', txt: (T) => `A meteor crashes down: ${R0(T.p)} damage, a burning blast and a smoking crater.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), p = { kind: 'meteor', x: x - 80, y, z: 260, sx: x - 80, sy: y, sz: 260, tx: x, ty: y, tz: 0, t: 0, T: 0.9, arc: 0, aoe: T.r, dmg: T.p, ignite: (sp.ignite || 0) * T.e, crater: sp.crater, src: null, spin: 0 }; api.B.proj.push(p); look('meteor', api, x, y, T, p); api.S.play('whoosh'); } },

    // --- common ---
    lesser_summoning: { name: 'Lesser Summoning', rarity: 'common', kind: 'summon', radius: 26, bg: '#7a2a3a', lbl: (T) => `SUMMON T${T.t}`, card: () => 'SUMMON', txt: sumTxt('common'), cast: (api, x, y, t, sp) => summonSpell(api, x, y, G.spellTier(sp, t), sp) },
    stoneskin: { name: 'Stoneskin', rarity: 'common', kind: 'buff', radius: 48, bg: '#6a6a7a', vals: [20, 30, 40], dur: 6, col: '#c8d4ec', card: () => 'ARMOR', lbl: (T) => `+${T.v} ARMOR`,
      txt: (T) => `Allies in the circle grow stone skin: +${T.v} armor for ${T.d.toFixed(1).replace('.0', '')}s.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), us = team(api, 0).filter((u) => near(u, x, y, T.r)); for (const u of us) { u.buffs.push({ k: 'armor', v: T.v, t: T.d }); api.FX.dust(u.x, u.y, 4); api.FX.sparkle(u.x, u.y - u.spr.h * 0.5, '#c8ccd4', 2); }
        look('stoneskin', api, x, y, T, us); api.S.play('clank'); } },
    haste: { name: 'Haste', rarity: 'common', kind: 'buff', radius: 55, bg: '#2a8a8a', vals: [0.4, 0.55, 0.7], dur: 5, col: '#9affea', card: () => 'SPEED', lbl: (T) => `+${R0(T.v * 100)}% SPEED`,
      txt: (T) => `Allies in the circle attack ${R0(T.v * 100)}% faster and move 25% faster for ${T.d.toFixed(1).replace('.0', '')}s.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), us = team(api, 0).filter((u) => near(u, x, y, T.r)); for (const u of us) { u.buffs.push({ k: 'aspd', v: 1 + T.v, t: T.d }, { k: 'spd', v: 1 + 0.25 * T.e, t: T.d }); api.FX.sparkle(u.x, u.y - 8, '#9affea', 3); }
        look('haste', api, x, y, T, us); api.S.play('whoosh'); } },
    ice_shards: { name: 'Ice Shards', rarity: 'common', kind: 'dmg', element: 'frost', radius: 26, power: 22, bg: '#3a8ac8', col: '#bfe8ff', txt: (T) => `Shards of ice burst from the ground: ${R0(T.p)} damage and a chill (three chills freeze).`,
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
    poison_cloud: { name: 'Poison Cloud', rarity: 'uncommon', kind: 'debuff', hurts: 1, element: 'poison', radius: 34, power: 6, dur: 5, bg: '#4a8a2a', col: '#b8ff8a', card: () => 'POISON', lbl: (T) => `POISON ${R0(T.p)}/s`,
      txt: (T) => `A choking cloud hangs over the spot for ${T.d.toFixed(1).replace('.0', '')}s, poisoning enemies inside (${R0(T.p)} damage per second, and poisoned foes hit up to 30% weaker).`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t); let left = T.d, acc = 0;
        look('poison_cloud', api, x, y, T);
        tick(api, (dt) => { left -= dt; acc += dt; if (acc >= 0.5) { acc = 0; for (const v of team(api, 1)) if (near(v, x, y, T.r)) api.status(v, 'poison', 1.2, T.p, null); } return left > 0; });
        api.S.play('sizzle'); } },
    hex: { name: 'Hex of Weakness', rarity: 'uncommon', kind: 'debuff', radius: 45, vals: [0.3, 0.4, 0.5], dur: 6, bg: '#5a2a7a', card: () => 'WEAKEN', lbl: (T) => `-${R0(T.v * 100)}% ATK`,
      txt: (T) => `Enemies in the circle deal ${R0(T.v * 100)}% less damage and move 30% slower for ${T.d.toFixed(1).replace('.0', '')}s.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), vs = team(api, 1).filter((v) => near(v, x, y, T.r)); for (const v of vs) { v.buffs.push({ k: 'atk', v: 1 - T.v, t: T.d }, { k: 'spd', v: 1 - 0.3 * T.e, t: T.d }); api.FX.sparkle(v.x, v.y - v.spr.h * 0.6, '#c080ff', 3); }
        look('hex', api, x, y, T, vs); api.S.play('zap'); } },
    regrowth: { name: 'Regrowth', rarity: 'uncommon', kind: 'heal', radius: 50, vals: [0.06, 0.09, 0.13], dur: 5, bg: '#3a9a4a', card: () => 'REGEN', lbl: (T) => `REGEN ${R0(T.v * 100)}%/s`,
      txt: (T) => `Allies in the circle regenerate ${R0(T.v * 100)}% of their health every second for ${(5).toFixed(0)}s.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), us = team(api, 0).filter((u) => near(u, x, y, T.r)); for (const u of us) { u.buffs.push({ k: 'hot', v: T.v, t: 5, by: 'spells' }); api.FX.sparkle(u.x, u.y - 8, '#7dff8a', 3); }
        look('regrowth', api, x, y, T, us); api.S.play('heal'); } },

    // --- rare ---
    rift_gate: { name: 'Rift Gate', rarity: 'rare', kind: 'summon', radius: 30, bg: '#3a1a5a', lbl: (T) => `SUMMON T${T.t}`, card: () => 'SUMMON', txt: sumTxt('rare'), cast: (api, x, y, t, sp) => summonSpell(api, x, y, G.spellTier(sp, t), sp) },
    blizzard: { name: 'Blizzard', rarity: 'rare', kind: 'dmg', element: 'frost', radius: 45, power: 8, dur: 4, bg: '#6ab0e0', col: '#d8f4ff', card: () => 'FROST', lbl: (T) => `${R0(T.p * 2)} DMG/s`,
      txt: (T) => `A howling storm for ${T.d.toFixed(1).replace('.0', '')}s: ${R0(T.p * 2)} frost damage per second to enemies inside, and they freeze if they stay.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t); let left = T.d, acc = 0;
        look('blizzard', api, x, y, T);
        tick(api, (dt) => { left -= dt; acc += dt; if (acc >= 0.5) { acc = 0; for (const v of team(api, 1)) if (near(v, x, y, T.r)) { api.damage(null, v, T.p, { type: 'frost' }); } } return left > 0; });
        api.S.play('whoosh'); } },
    earthquake: { name: 'Earthquake', rarity: 'rare', kind: 'dmg', radius: 60, power: 40, pm: [1, 1.6, 2.6], vals: [0.8, 1, 1.2], bg: '#7a5a3a', col: '#e8c890',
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
    holy_nova: { name: 'Dawnburst', rarity: 'rare', kind: 'heal', radius: 45, power: 30, bg: '#c8a030', col: '#fff0a0', lbl: (T) => `+${R0(T.p)} / -${R0(T.p * G.SPELL_DMG)}`, card: (T) => `NOVA ${R0(T.p)}`,
      txt: (T) => `A burst of holy light: allies inside heal ${R0(T.p)} + 10% of their health, enemies inside take ${R0(T.p * G.SPELL_DMG)} radiant damage.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), us = api.units.filter((u) => u.alive && !u.gone && near(u, x, y, T.r)); look('holy_nova', api, x, y, T, us); for (const u of us) { if (!u.alive || u.gone) continue; if (u.team === 0) api.heal(u, T.p + u.maxhp * 0.1 * T.e); else api.damage(null, u, T.p * G.SPELL_DMG, { type: 'radiant' }); }
        api.S.play('heal'); } },

    // --- epic ---
    pact_pit: { name: 'Pact of the Pit', rarity: 'epic', kind: 'summon', radius: 32, bg: '#6a0a0a', lbl: (T) => `SUMMON T${T.t}`, card: () => 'SUMMON', txt: sumTxt('epic'), cast: (api, x, y, t, sp) => summonSpell(api, x, y, G.spellTier(sp, t), sp) },
    time_warp: { name: 'Time Warp', rarity: 'epic', kind: 'debuff', radius: 55, vals: [0.5, 0.45, 0.4], left: 1, dur: 5, bg: '#3a6a8a', col: '#a0e0ff', card: () => 'SLOW', lbl: (T) => `SLOW ${R0((1 - T.v) * 100)}%`,
      txt: (T) => `Time crawls inside the circle: enemies move and attack ${R0((1 - T.v) * 100)}% slower for ${T.d.toFixed(1).replace('.0', '')}s.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), vs = team(api, 1).filter((v) => near(v, x, y, T.r)); for (const v of vs) { v.buffs.push({ k: 'spd', v: T.v, t: T.d }, { k: 'aspd', v: T.v, t: T.d }); api.FX.sparkle(v.x, v.y - v.spr.h * 0.6, '#a0e0ff', 2); }
        look('time_warp', api, x, y, T, vs);
        api.S.play('zap'); } },
    firestorm: { name: 'Firestorm', rarity: 'epic', kind: 'dmg', element: 'fire', radius: 55, power: 25, n: [5, 7, 9], ignite: 0.6, bg: '#c04a1a', lbl: (T) => `DMG ${R0(T.p)} ×${T.n}`, card: (T) => `DMG ${R0(T.p)}`,
      txt: (T) => `${T.n} fireballs rain over the area, each ${R0(T.p)} damage in a small blast, setting the ground alight.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t);
        const balls = []; for (let i = 0; i < T.n; i++) { const a = rnd() * 7, d = Math.sqrt(rnd()) * T.r, tx = x + Math.cos(a) * d, ty = y + Math.sin(a) * d * 0.55, dl = i * 0.16;
          balls.push({ kind: 'fireball', x: tx - 70, y: ty, z: 240, sx: tx - 70, sy: ty, sz: 240, tx, ty, tz: 0, t: -dl, T: 0.55, arc: 0, aoe: 18, dmg: T.p, ignite: sp.ignite * T.e, src: null, spin: 0 }); } api.B.proj.push(...balls); look('firestorm', api, x, y, T, balls); api.S.play('whoosh'); } },
    vortex: { name: 'Vortex', rarity: 'epic', kind: 'dmg', radius: 70, power: 38, pm: [1, 1.7, 2.95], rm: [1, 1.15, 1.3], blast: [26, 31, 36], bg: '#4a2a8a', col: '#d8b0ff',
      txt: (T) => `A vortex drags every enemy within reach toward its eye for a moment, then implodes for ${R0(T.p)} damage.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t); let a = 0; const DUR = 1.2;
        look('vortex', api, x, y, T);
        let done = false;
        tick(api, (dt) => { a += dt; if (a < DUR) { for (const v of team(api, 1)) if (near(v, x, y, T.r) && !v.big) { const dx = x - v.x, dy = y - v.y, d = Math.hypot(dx, dy) || 1, sp2 = Math.min(d, 90 * dt); v.x += dx / d * sp2; v.y += dy / d * sp2; } return true; }
          if (!done) { done = true; burstAs(api, RIFT, x, y, sp.blast[T.t - 1], T.p, { knock: 40, type: 'arcane' }); } return false; });
        api.S.play('whoosh'); } },

    // --- legendary ---
    far_realm: { name: 'Outer Dark Gate', rarity: 'legendary', kind: 'summon', radius: 36, bg: '#2a0a3a', lbl: (T) => `SUMMON T${T.t}`, card: () => 'SUMMON', txt: (T) => `Draws a great summoning circle; a random legendary creature steps out at Tier ${T.t} and fights for you this battle (summons at 75% strength).`, cast: (api, x, y, t, sp) => summonSpell(api, x, y, G.spellTier(sp, t), sp) },
    judgment: { name: 'Divine Judgment', rarity: 'legendary', kind: 'dmg', radius: 40, power: 110, pm: [1, 1.75, 2.85], bg: '#c8a040', col: '#fff6c0', vals: [1.5, 1.75, 2],
      txt: (T) => `A pillar of holy light falls: ${R0(T.p)} radiant damage and a ${T.v}s stun to enemies under it; allies under it heal 25%.`,
      cast(api, x, y, t, sp) { const T = G.spellTier(sp, t), t0 = api.B.time; let hit = false; const lit = []; look('judgment', api, x, y, T, lit); api.S.play('heal');
        tick(api, () => { if (hit) return false; if (api.B.time - t0 < 0.6) return true; hit = true; api.B.shake = Math.max(api.B.shake || 0, 6);
          for (const u of api.units) if (u.alive && !u.gone && near(u, x, y, T.r)) { lit.push(u); if (u.team === 0) api.heal(u, u.maxhp * 0.25 * T.e); else { api.damage(null, u, T.p, { type: 'radiant', knock: 30, dust: '#ffe680', sky: 1 }); if (u.alive) api.stun(u, T.v); } }
          for (let i = 0; i < 16; i++) api.FX.sparkle(x + (rnd() - 0.5) * T.r * 2, y + (rnd() - 0.5) * T.r * 0.6, '#fff6c0', 1); api.S.play('boom'); api.S.play('zap'); return false; }); } },
  };
  for (const id in S) { const sp = G.SPELLS[id] || (G.SPELLS[id] = { id }); Object.assign(sp, S[id]); sp.id = id; } // the originals keep name / rarity / power / radius from data.js
  // every spell's short description is its tier-1 text
  for (const id in G.SPELLS) { const sp = G.SPELLS[id]; if (sp.txt) sp.desc = sp.txt(G.spellTier(sp, 1)); }

  // ---------- icons (16×16 pixel art, drawn like the rest of the game's icons) ----------
  const ICONS = {
    lesser_summoning(P) { P.e(8, 9, 7, 4, '#5a1a1a'); P.e(8, 9, 6, 3.2, '#ff5a2a'); P.e(8, 9, 4.6, 2.2, '#3a0a0a'); P.l(4, 9, 12, 9, 1, '#ffb070'); P.l(8, 7, 8, 11, 1, '#ffb070'); P.e(8, 5, 2, 2.4, '#c03020'); P.px(7, 4, '#ffd0a0'); P.px(9, 4, '#ffd0a0'); },
    call_abyss(P) { P.e(8, 10, 7, 4, '#3a0a2a'); P.e(8, 10, 6, 3, '#c040a0'); P.e(8, 10, 4, 2, '#1a0410'); P.p([[5, 9], [6, 3], [8, 7], [10, 3], [11, 9]], '#8a2a6a'); P.px(7, 6, '#ffb0f0'); P.px(9, 6, '#ffb0f0'); },
    rift_gate(P) { P.p([[8, 1], [12, 8], [8, 15], [4, 8]], '#2a0a4a'); P.p([[8, 3], [10.5, 8], [8, 13], [5.5, 8]], '#8a40e0'); P.p([[8, 5], [9.5, 8], [8, 11], [6.5, 8]], '#f0d8ff'); P.px(3, 3, '#c070ff'); P.px(13, 12, '#c070ff'); },
    pact_pit(P) { P.e(8, 11, 7, 3.6, '#2a0404'); P.e(8, 11, 5.6, 2.6, '#ff3a1a'); P.p([[3, 10], [4, 2], [6, 7]], '#a01a1a'); P.p([[13, 10], [12, 2], [10, 7]], '#a01a1a'); P.e(8, 8, 2.6, 2.4, '#5a0a0a'); P.px(7, 8, '#ffd060'); P.px(9, 8, '#ffd060'); },
    far_realm(P) { P.e(8, 8, 7, 7, '#1a0428'); P.e(8, 8, 5.6, 5.6, '#7a2ac0'); P.e(8, 8, 4, 4, '#1a0428'); P.e(8, 8, 2.4, 1.6, '#ffe080'); P.e(8, 8, 1, 1.4, '#1a0410'); P.px(2, 2, '#fff'); P.px(13, 3, '#f0d8ff'); P.px(3, 13, '#f0d8ff'); },
    stoneskin(P) { P.p([[3, 3], [13, 3], [13, 8], [8, 14], [3, 8]], '#7a7a86'); P.p([[5, 4], [11, 4], [11, 8], [8, 12], [5, 8]], '#a8a8b4'); P.l(6, 6, 9, 9, 1, '#5a5a66'); P.l(9, 5, 10, 8, 1, '#5a5a66'); },
    haste(P) { P.p([[3, 13], [7, 13], [9, 10], [12, 10], [12, 7], [8, 7], [7, 3], [4, 3]], '#3ac0b0'); P.l(1, 6, 5, 6, 1, '#d0fff8'); P.l(0, 9, 5, 9, 1, '#d0fff8'); P.l(1, 12, 3, 12, 1, '#d0fff8'); P.p([[10, 3], [15, 1], [12, 6]], '#ffffff'); },
    ice_shards(P) { P.p([[8, 1], [10, 9], [8, 15], [6, 9]], '#bfe8ff'); P.p([[3, 5], [6, 10], [3, 14], [1, 10]], '#8ad0f8'); P.p([[13, 4], [15, 10], [13, 14], [11, 10]], '#8ad0f8'); P.l(8, 2, 8, 13, 1, '#ffffff'); },
    chain_lightning(P) { P.p([[6, 1], [2, 7], [5, 7], [3, 12], [8, 6], [5, 6]], '#ffe060'); P.p([[12, 3], [9, 9], [12, 9], [10, 15], [15, 8], [12, 8]], '#9ab0ff'); },
    poison_cloud(P) { P.r(3, 5, 10, 8, '#4e9a30'); for (const [x, y, rx, ry, q] of [[2.6, 9.2, 2.3, 2.1, 1], [13.4, 8.6, 2.3, 2.1, 1], [4, 12.3, 2.7, 2.1, 1], [8.4, 13, 2.8, 2, 1], [12.4, 12.2, 2.3, 1.9, 1], [4, 4.8, 2.8, 2.5, 0], [12.2, 4.8, 2.5, 2.3, 0], [8.2, 3.2, 3, 2.6, 0]]) P.e(x, y, rx, ry, q ? '#58ac36' : '#78cc48'); P.r(3, 3, 2, 1, '#b8ff8a'); P.r(7, 1, 2, 1, '#b8ff8a'); P.r(11, 3, 1, 1, '#b8ff8a'); P.r(1, 8, 1, 1, '#a8f07a');
      const B = '#f0ecd6', S = '#c2c69e', D = '#182410', G2 = '#33691f'; P.r(4, 4, 8, 1, G2); P.r(3, 5, 10, 5, G2); P.r(4, 10, 8, 2, G2); P.r(5, 4, 6, 1, B); P.r(4, 5, 8, 4, B); P.r(5, 9, 6, 2, B); P.r(5, 11, 1, 1, B); P.r(7, 11, 2, 1, B); P.r(10, 11, 1, 1, S); P.r(11, 5, 1, 4, S); P.r(10, 9, 1, 2, S); P.r(5, 6, 2, 2, D); P.r(9, 6, 2, 2, D); P.r(7, 8, 2, 1, D); }, // (a death's head in the middle of the gas)
    hex(P) { P.e(8, 8, 7, 4.4, '#3a1050'); P.e(8, 8, 5.6, 3.4, '#c070ff'); P.e(8, 8, 2.6, 2.6, '#1a0420'); P.e(8, 8, 1, 2.2, '#ff3a5a'); P.l(1, 8, 3, 8, 1, '#c070ff'); P.l(13, 8, 15, 8, 1, '#c070ff'); },
    regrowth(P) { P.p([[3, 13], [5, 6], [11, 2], [13, 4], [9, 10]], '#3a9a4a'); P.l(4, 13, 11, 4, 1, '#9aff9a'); P.p([[7, 14], [9, 9], [14, 8], [12, 13]], '#5ac060'); P.px(12, 2, '#d0ffd0'); },
    blizzard(P) { for (const [x, y] of [[4, 3], [11, 2], [8, 7], [3, 11], [13, 9], [9, 13]]) { P.l(x - 1.5, y, x + 1.5, y, 1, '#ffffff'); P.l(x, y - 1.5, x, y + 1.5, 1, '#ffffff'); } P.l(1, 6, 6, 4, 1, '#9ad8ff'); P.l(9, 11, 15, 6, 1, '#9ad8ff'); },
    earthquake(P) { P.p([[0, 10], [7, 8], [8, 15], [0, 15]], '#8a6a44'); P.p([[9, 7], [16, 9], [16, 15], [9, 15]], '#7a5a3a'); P.l(0, 10, 7, 8, 1, '#c09a64'); P.l(9, 7, 16, 9, 1, '#c09a64');
      P.p([[7, 8], [9, 7], [10, 10], [8, 12], [9, 15], [7, 15], [6, 12], [8, 10]], '#140c08'); P.e(4, 4, 1.6, 1.4, '#a07a4a'); P.e(12, 3, 1.4, 1.2, '#a07a4a'); P.e(8, 2, 1, 1, '#c09a64'); P.l(3, 6, 4, 5, 1, '#e8d8b0'); P.l(13, 5, 12, 4, 1, '#e8d8b0'); },
    battle_hymn(P) { P.p([[3, 14], [2, 10], [4, 7], [8, 4], [13, 2], [15, 6], [10, 7], [6, 9], [5, 13]], '#e8c060'); P.e(14, 4, 1.8, 2.6, '#6b4a2e'); P.l(9, 9, 9, 14, 1, '#fff'); P.e(8, 14, 1.4, 1, '#fff'); },
    holy_nova(P) { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P.l(8, 8, 8 + Math.cos(a) * 7, 8 + Math.sin(a) * 7, 1, '#ffe680'); } P.e(8, 8, 3.6, 3.6, '#fff6c0'); P.e(8, 8, 2, 2, '#ffffff'); },
    time_warp(P) { P.r(4, 1, 8, 2, '#c8a060'); P.r(4, 13, 8, 2, '#c8a060'); P.p([[5, 3], [11, 3], [8, 8]], '#a0e0ff'); P.p([[5, 13], [11, 13], [8, 8]], '#a0e0ff'); P.p([[6, 13], [10, 13], [8, 10]], '#e0f8ff'); P.px(8, 6, '#ffffff'); },
    firestorm(P) { for (const [x, y] of [[4, 4], [11, 3], [7, 9], [13, 10]]) { P.l(x + 3, y - 3, x, y, 1.6, '#ff8a2a'); P.e(x, y, 2, 2, '#ffd060'); } P.r(1, 14, 14, 2, '#ff5a1a'); },
    vortex(P) { P.e(8, 8, 7, 5, '#2a1050'); for (let s = 0; s < 22; s++) { const q = s / 22, a = q * 9, r = 6.5 * (1 - q); P.px(8 + Math.cos(a) * r, 8 + Math.sin(a) * r * 0.75, q < 0.5 ? '#c090ff' : '#ffffff'); } },
    judgment(P) { P.r(6, 0, 4, 13, '#fff6c0'); P.r(7, 0, 2, 13, '#ffffff'); P.e(8, 13, 6, 2.4, '#ffe680'); P.l(2, 4, 5, 7, 1, '#ffe680'); P.l(14, 4, 11, 7, 1, '#ffe680'); },
  };
  G.SPELL_ICON = G.SPELL_ICON || {};
  for (const id in ICONS) G.SPELL_ICON[id] = 'sp_' + id;
  const mk = G.makeIcons;
  G.makeIcons = () => { mk(); for (const id in ICONS) G.lazy(G.icons, 'sp_' + id, () => { const [c, g] = G.Art.canvas(16, 16), P = G.Art.pen(g); ICONS[id](P); return G.Art.finish(c, { seed: 11, noise: 0.04 }); }); }; // (made on first use: G.lazy)
})();
