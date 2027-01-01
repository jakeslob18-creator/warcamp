// ===== WARCAMP — species relics: one for each species, for the whole run =====
// A species relic gives every unit of that species something of its own, however few of them you field; owned, it stands in the
// species' trait details as an extra last line (G.relicOf). The data and icons are here; js/battle.js calls G.SR.unit when a unit is
// made ready, G.SR.hit after a blow has landed and G.SR.kill when somebody falls.
(() => {
  // (user, 30 Dec: "I want you to ensure there are no trait relics that are simply duplicates of their trait buff, and balance them around those", with the Dragon Eye and the Bloodied Tusk as his examples of good ones: each does something its species' bonus
  // doesn't, and goes well with what the bonus does. New since then: the Goblins' nails (bombs before, like their third level), the Giants' weight (shaken ground), the Undead's cold (risen dead), the Constructs' winding up (repairs), the Aberrations'
  // stolen mana (stuns), and the ring gives something to the Elves who fight up close too)
  // The numbers, measured with and without in the same fights (work/species/relic.js), brought to about the same worth:
  const N = G.SRN = { nail: 0.03, nails: 15, weight: 0.05, chill: 0.4, chillBoss: 0.2, chillT: 3, cog: 0.15, cogs: 8, cogEvery: 2, sap: 0.6, ringAspd: 0.2, ringReach: 0.25, ringBlade: 0.2, oath: 0.16, eye: 0.1, eyeMana: 0.4, fang: 0.07, haloHp: 0.25, haloHeal: 0.3 }, pc = (v) => Math.round(v * 1000) / 10 + '%';
  const S = G.SPECIES_RELICS = {
    fusebox:    { race: 'Goblins', name: 'Bag of Rusty Nails', desc: `Every hit by a Goblin leaves a nail in the wound: for each one the enemy takes ${pc(N.nail)} more damage from your Goblins (up to ${pc(N.nail * N.nails)}).` },
    bloodtusk:  { race: 'Orcs', name: 'Bloodied Tusk', desc: 'Orcs refuse to die: the first deadly blow leaves an Orc at 1 HP, and nothing can kill it for 1.2s.' },
    realmoath:  { race: 'Humans', name: 'Oath of the Realm', desc: `Humans +${pc(N.oath)} health and +${pc(N.oath)} damage.` },
    moonring:   { race: 'Elves', name: 'Moonstone Ring', desc: `Elves attack ${pc(N.ringAspd)} faster. Those with bows and spells reach ${pc(N.ringReach)} farther, those who fight up close take ${pc(N.ringBlade)} less damage.` },
    dragoneye:  { race: 'Dragonkind', name: 'Dragon Eye', desc: `Dragonkind +${pc(N.eye)} damage, and they start every battle with ${pc(N.eyeMana)} of their mana.` },
    kneebone:   { race: 'Giants', name: "Mountain's Knucklebone", desc: `Giants put their whole weight behind every blow: ${pc(N.weight)} of their max health is added to their attack.` },
    alphafang:  { race: 'Beasts', name: "Alpha's Fang", desc: `Each kill by a Beast gives all your Beasts +${pc(N.fang)} damage for the rest of the battle (up to +${pc(N.fang * 10)}).` },
    blackcandle:{ race: 'Undead', name: 'Black Candle', desc: `The living grow cold in its light: whoever an Undead hits attacks ${pc(N.chill)} slower for ${N.chillT}s (a boss ${pc(N.chillBoss)}).` },
    contract:   { race: 'Demons', name: 'Infernal Contract', desc: 'Demons +20% damage. A life for a life: whoever slays one of your Demons pays for it on the spot, with 50% of that Demon\'s full health taken out of their own.' },
    brokenhalo: { race: 'Angels', name: 'Broken Halo', desc: `Angels +${pc(N.haloHp)} health. When an Angel falls, its light heals all your units for ${pc(N.haloHeal)} of their health.` },
    whisperjar: { race: 'Aberrations', name: 'Jar of Whispers', desc: `Aberrations drink the minds they empty: ${pc(N.sap)} of the mana they drain becomes their own.` },
    evercog:    { race: 'Constructs', name: 'Ever-Turning Cog', desc: `Constructs wind themselves up: +${pc(N.cog)} attack speed every ${N.cogEvery}s of battle (up to +${pc(N.cog * N.cogs)}).` },
    goldacorn:  { race: 'Plants', name: 'Golden Acorn', desc: 'Where a Plant falls, a Sproutling springs up and fights on.' },
  };
  const BY = {}; for (const k in S) { const r = S[k]; r.id = k; r.species = r.race; r.icon = 'sr_' + k; G.RELICS[k] = r; BY[r.race] = r; }
  // the species relic of a trait, if you own it (null otherwise: nothing in the trait hints at it before)
  G.relicOf = (id) => { const r = BY[id], s = G.Run && G.Run.s; return r && s && s.relics && s.relics.includes(r.id) ? r : null; };
  Object.assign(G.FLAVOR && G.FLAVOR.i ? G.FLAVOR.i : {}, { fusebox: 'Pulled out of three fences, two boats and one mayor.', bloodtusk: 'The owner would like it back. The owner is still coming.', realmoath: 'Sworn, signed, sealed, and slightly stained.',
    moonring: 'It hums when nobody is looking.', dragoneye: 'It blinked. You are almost sure it blinked.', kneebone: 'Do not ask where the rest of the mountain went.', alphafang: 'First bite, first pick, first in line.', blackcandle: 'It gives no light. It only takes yours.',
    contract: 'The small print is also on fire.', brokenhalo: 'Still glows. Mostly out of spite.', whisperjar: 'Do not open. Do not listen. Do not answer.', evercog: 'It was running before there were machines to run.', goldacorn: 'Plant it and stand well back.', silvercoin: 'Not gold. Do not tell Snik.', napkin: 'There is soup on the contract. It is still binding.', clover3: 'One leaf short of a miracle.', strongbox: 'Strong for its size. It is not a big size.', token: 'Good for ten percent and one dirty look.', trophynail: 'A start.', barkchips: 'Whoever cut these went through nine axes.', shovel: 'Somebody has to. Somebody gets paid.', loupe: 'It makes every stone look bigger. That is the trick.', medal: 'Awarded for surviving the last idea.', pennant: 'Small flag, big plans.', echo: 'Cast it once. Cast it once.', roughstone: 'Sharpens swords. Also chips them.', bandage: 'One size fits nobody.', chalice: 'Hand wash only.', thunderstone: 'It is never the first bolt that gets you.', feather: 'Warm to the touch, a week later.', pack_relic: 'It does not rattle. It hums.' });

  // ---------- in battle ----------
  // the other battle relics are here too: G.SR.start when the horn sounds
  G.PACT = { share: 0.5, most: 0.6, boss: 0.15 }; // the Infernal Contract: how much of the fallen Demon's full health its killer loses; at most this much of its own (a boss: far less)
  const KILLS = 10, RISE = 0.9; // (RISE: how long the Ember Feather's one takes to get up)
  G.SR = {
    unit(u, R) { // (your units only)
      const r = u.def.race, has = (k) => R.has(k) && S[k].race === r; u.sr = null;
      if (has('fusebox')) u.sr = 'nail'; else if (has('bloodtusk')) u.sr = 'tusk';  else if (has('alphafang')) u.sr = 'pack'; else if (has('blackcandle')) u.sr = 'candle'; else if (has('evercog')) u.sr = 'cog'; else if (has('brokenhalo')) u.sr = 'halo'; else if (has('whisperjar')) u.sr = 'jar'; else if (has('goldacorn')) u.sr = 'acorn';
      if (has('realmoath')) { u.atk *= 1 + N.oath; u.maxhp *= 1 + N.oath; u.hp = u.maxhp; }
      if (has('moonring')) { u.aspdMul *= 1 + N.ringAspd; if (u.def.ranged) u.range *= 1 + N.ringReach; else u.dmgRed = 1 - (1 - (u.dmgRed || 0)) * (1 - N.ringBlade); }
      if (has('kneebone')) u.atk += u.maxhp * N.weight; // (the more health their own bonus gives them, the harder they hit)
      if (has('dragoneye')) { u.atk *= 1 + N.eye; u.mana = Math.max(u.mana, u.manaMax * N.eyeMana); } // (user, 31 Dec: "Give dragon eye 10% damage boost and 40% mana start instead of 50%"; it was 5%)
      if (has('brokenhalo')) { u.maxhp *= 1 + N.haloHp; u.hp = u.maxhp; }
      if (has('contract')) { u.atk *= 1.2; u.sr = 'pact'; } // (user, 26 Dec: "Infernal contract is the same as the trait buff, so give it uniqueness but keep the 20% dmg": no more fires, those are the Demons' own bonus; now somebody pays for every Demon that falls)
      if (R.has('chalice')) u.ls += G.CHALICE;
    },
    start(api, R) { const B = api.B; B._ember = R.has('feather') ? G.EMBER.n : 0; // (how many it can still lift; who may be next is got ready ahead: js/rising.js)
      if (R.has('evercog')) { let at = B.time + N.cogEvery; (B.tickers || (B.tickers = [])).push(() => { if (B.over) return false; if (B.time < at) return true; at += N.cogEvery; for (const u of B.units) if (u.alive && u.sr === 'cog' && u.team === 0) { const n = u._cog || 0; if (n >= N.cogs) continue; u._cog = n + 1; u.aspdMul *= (1 + N.cog * (n + 1)) / (1 + N.cog * n); if (n + 1 === N.cogs) api.FX.text(u.x, u.y - u.alt - u.z - u.spr.h - 8, 'FULLY WOUND', '#ffd86a', 0.9); } return true; }); }
      if (R.has('thunderstone')) { // every 6 s a little storm gathers over one of the enemy, only just before its bolt falls, and is gone again (its look: G.SpellFx.stormlet, js/spells_storm.js).
        // The bolt is as real as the spell's: who stands close gets a share of it (G.THUNDER.near), dry ground catches fire, and a black mark stays where it struck
        const K = G.THUNDER, st = (G.Run && G.Run.s && G.Run.s.stage) || 0, foes = () => B.units.filter((u) => u.alive && u.team === 1 && !u.gone); let at = B.time + K.first, v = null, o = null, topOf = null;
        (B.tickers || (B.tickers = [])).push((dt) => { dt = typeof dt === 'number' && dt > 0 && dt < 0.1 ? dt : 1 / 60; const now = B.time; if (B.over) { if (o && !o.end) o.end = now; return false; } if (now < at - K.gather) return true;
          if (!v || !v.alive || v.gone || v.team !== 1) { const es = foes(); v = es.length ? es[(api.R() * es.length) | 0] : null; } if (!v) { at = Math.max(at, now + 0.3); return true; }
          if (!o) { o = { x: v.x, y: v.y, charge: 0, hits: [], born: now, end: 0 }; topOf = G.SpellFx && G.SpellFx.stormlet ? G.SpellFx.stormlet(api, o) : () => o.y - 92; api.S.play('thud', { pitch: -7, vol: 0.35 }); } // (a low rumble, and there it is)
          const k = 1 - Math.exp(-dt * 7); o.x += (v.x - o.x) * k; o.y += (v.y - o.y) * k; o.charge = Math.max(0, Math.min(1, 1 - (at - now) / K.gather)); if (now < at) return true;
          const h = (v.alt || 0) + (v.z || 0), x = v.x, y = v.y, dmg = K.base + st * K.per, T = B.T; o.hits.push({ t: now, x, y, h: h > 4 ? h + v.spr.h * 0.5 : 0, u: v, cx: o.x, top: topOf() });
          api.damage(null, v, dmg, { type: 'lightning', noFire: true }); for (const w of foes()) if (w !== v && Math.hypot(w.x - x, (w.y - y) / 0.7) < K.r + w.rad && Math.abs((w.alt || 0) + (w.z || 0) - h) < 26) api.damage(null, w, dmg * K.near, { type: 'lightning', noFire: true, noStatus: true });
          if (T && T.crater && h < 12) { T.crater(x, y + 1, 9, true); if (T.ignite) T.ignite(x, y, 13, 0.6); }
          api.S.play('zap', { vol: 0.6 }); B.shake = Math.max(B.shake || 0, 2); o.end = now + 0.12; o.charge = 0; o = v = null; at = now + K.every; return true; }); }
    },
    hit(api, u, t, eff, o) { // u's blow has landed on t for eff
      if (o.sr || o.fire || o.again || !t.alive) return; // (a blow, a shot or a spell of its own: not what burns on, nor a share of another)
      if (u.sr === 'nail') { const n = t._nails || 0; if (n < N.nails) t._nails = n + 1; }
      else if (u.sr === 'candle') { api.buff(t, 'aspd', 1 - (t.card && t.card.boss ? N.chillBoss : N.chill), N.chillT, 'candle'); if (!(t._cold > api.B.time)) { t._cold = api.B.time + 1.4; api.FX.sparkle(t.x, t.y - (t.alt || 0) - (t.z || 0) - t.spr.h * 0.6, '#8affb0', 3); } } // (the same one's again: it lasts on, it doesn't add up)
    },
    more(u, t) { return u.sr === 'nail' && t._nails ? 1 + N.nail * t._nails : 1; }, // (how much more t takes from u: js/battle.js damage)
    // a deadly blow: true when the unit holds on (the Bloodied Tusk)
    deny(api, t, R) { const B = api.B, now = B.time;
      if (B._ember > 0 && !t._ember && !t.summoned) { // the Ember Feather: the first few to fall, nobody twice. (user, 31 Dec: "Make the ember feather animation work similarly to normal revives, where they stand up instead of just spawn up": it falls and gets up again in fire, js/rising.js; while it does, only a quarter of any harm gets through to it)
        B._ember--; t.status = {}; t.burn = 0; t.burnDps = 0; t.hp = t.maxhp * G.EMBER.hp; t.stun = RISE; t._ember = now + RISE; // (js/battle.js damage)
        api.FX.ring(t.x, t.y, 22, '#ff8a2a'); api.FX.text(t.x, t.y - t.alt - t.spr.h - 14, 'REBORN', '#ffd060', 1.4); api.S.play('sizzle', { vol: 0.6 }); if (G.Rising) G.Rising.trait(B, t, 'ember');
        later(api, RISE, () => { if (!t.alive) return; api.FX.ring(t.x, t.y, 32, '#ffb040'); api.FX.sparkle(t.x, t.y - (t.alt || 0) - t.spr.h * 0.5, '#ffd060', 12); api.S.play('heal'); }); return true; }
      if (t.sr !== 'tusk') return false;
      if (!t._tusk) { t._tusk = now + 1.2; t.hp = 1; api.FX.text(t.x, t.y - t.alt - t.spr.h - 14, 'NOT YET!', '#ff5a3a', 1.3); api.FX.ring(t.x, t.y, 20, '#ff5a3a'); api.S.play('roar', { vol: 0.5 }); return true; }
      if (t._tusk > now) { t.hp = 1; return true; } return false; },
    kill(api, t, src, R) {
      const B = api.B, E = B.srE || (B.srE = { pack: 0 });
      if (t.team === 0) {
        if (t.sr === 'pact') { t.sr = null; if (src && src.alive && !src.gone && src.team === 1) { // the forfeit: a red thread from the fallen to whoever did it
          const x0 = t.x, y0 = t.y - (t.alt || 0) - (t.z || 0) - t.spr.h * 0.5, x1 = src.x, y1 = src.y - (src.alt || 0) - (src.z || 0) - src.spr.h * 0.5, due = Math.min(t.maxhp * G.PACT.share, src.maxhp * (src.card && src.card.boss ? G.PACT.boss : G.PACT.most));
          api.FX.beam(x0, y0, x1, y1, '#ff4a1c', 2.5); api.FX.sparkle(x1, y1, '#ff8a2a', 7); api.FX.ring(src.x, src.y, src.rad + 9, '#ff4a1c'); if (due > src.maxhp * 0.08 && !(B._pactT > B.time)) { B._pactT = B.time + 0.35; api.FX.text(x1, y1 - src.spr.h * 0.5 - 12, 'PAID IN BLOOD', '#ff7a4a', 1.1); api.S.play('sizzle', { vol: 0.6 }); }
          api.damage(null, src, due, { pierce: true, sr: true, noStatus: true, knock: 0 }); } }
        else if (t.sr === 'halo') { t.sr = null; api.FX.ring(t.x, t.y, 60, '#ffe9a0'); for (const v of B.units) if (v.alive && v.team === 0 && !v.gone) { api.heal(v, v.maxhp * N.haloHeal); api.FX.sparkle(v.x, v.y - v.spr.h * 0.6, '#ffe9a0', 6); } }
        else if (t.sr === 'acorn' && !t.sprout && G.UNITS.sproutlings) { const x = t.x, y = t.y; t.sr = null; later(api, 0.7, () => { const u = api.summon(t, 'sproutlings', Math.max(1, t.tier || 1), x, y); if (u) { u.sprout = true; u.sr = null; api.FX.dust(x, y, 6); if (api.S) api.S.play('leaves'); } }); }
        return; }
      if (src && src.team === 0) {
        if (src.sr === 'pack' && E.pack < KILLS) { E.pack++; for (const v of B.units) if (v.alive && v.team === 0 && v.def.race === 'Beasts') { const k = 1 + N.fang * (E.pack - 1); v.atk *= (k + N.fang) / k; if (E.pack % 2) api.FX.text(v.x, v.y - v.alt - v.spr.h - 8, 'PACK!', '#ffb060', 0.8); } }
      }
    },
  };
  const later = (api, dt, fn) => { const B = api.B, at = B.time + dt; (B.tickers || (B.tickers = [])).push(() => { if (B.time < at) return true; fn(); return false; }); };

  // ---------- icons, 16 x 16 ----------
  const ICON = {
    fusebox(P) { // a tied bag in the middle of its square, the heads of three rusty nails just out of its neck, one more painted on its front. (user, 31 Dec: "update bag of rusty nails art to not have the nails so large and sticking out so much. Ensure to re-center after in art")
      for (const [h, y] of [[4, 3], [7, 2], [10, 3]]) { P.r(h, y, 2, 1, '#d0d8e2'); P.r(h === 4 ? 5 : h, y + 1, h === 7 ? 2 : 1, 5 - y, '#a4683e'); }
      P.e(8, 10.6, 5.2, 4.1, '#8a6a3c'); P.e(7.5, 10.2, 4.4, 3.3, '#b08c54'); P.r(4, 5, 8, 1, '#a07c46'); P.r(4, 5, 3, 1, '#d0ac70'); P.r(5, 6, 6, 1, '#7a5a30'); P.r(5, 7, 6, 1, '#c03a28'); P.r(9, 7, 2, 1, '#8a2418');
      P.px(4, 10, '#d0ac70'); P.px(4, 11, '#d0ac70'); P.px(11, 10, '#7a5a30'); P.px(5, 13, '#7a5a30'); P.px(11, 12, '#6b4e28'); P.r(6, 9, 4, 1, '#dfe6ee'); P.r(7, 10, 2, 1, '#aeb6c2'); P.r(7, 11, 2, 1, '#a4683e'); P.r(7, 12, 2, 1, '#7a4426'); },
    bloodtusk(P) { P.p([[3, 2], [6, 1], [9, 4], [12, 8], [13, 14], [9, 12], [6, 8]], '#efe4c8'); P.p([[3, 2], [5, 2], [8, 6], [11, 11], [12, 14], [9, 12], [6, 8]], '#c9b98e'); P.p([[10, 9], [12, 9], [13, 14], [10, 12]], '#c02a20'); P.px(12, 10, '#ff6a50'); P.r(2, 2, 4, 2, '#6b4a2e'); P.r(3, 4, 4, 1, '#8a6238'); P.px(4, 1, '#fff8e0'); },
    realmoath(P) { P.r(3, 2, 10, 11, '#ecdcae'); P.r(3, 2, 10, 1, '#fff4d0'); P.r(2, 1, 12, 2, '#c8a870'); P.r(2, 12, 12, 2, '#c8a870'); for (const y of [5, 7]) P.r(5, y, 6, 1, '#7a5a34'); P.r(5, 9, 3, 1, '#7a5a34'); P.e(10.5, 10.5, 2.4, 2.4, '#c02a2a'); P.px(10, 10, '#ff8a7a'); P.r(10, 13, 1, 2, '#3d6bff'); P.r(12, 13, 1, 2, '#3d6bff'); },
    moonring(P, g) { P.e(8, 10, 5, 4.8, '#aeb6c8'); P.e(7.4, 9.4, 4.4, 4.2, '#dfe6f2'); g.globalCompositeOperation = 'destination-out'; P.e(8, 10.4, 3, 2.9, '#000'); g.globalCompositeOperation = 'source-over'; P.e(8, 4, 3.4, 3, '#5a86c8'); P.e(7.8, 3.8, 2.8, 2.4, '#9ad8ff'); P.r(6, 2, 2, 1, '#ffffff'); P.px(9, 5, '#d0f0ff'); P.r(5, 6, 1, 1, '#f0d070'); P.r(10, 6, 1, 1, '#f0d070'); },
    dragoneye(P) { P.p([[1, 8], [4, 4], [8, 2], [12, 4], [15, 8], [12, 12], [8, 14], [4, 12]], '#8a1c14'); P.p([[2, 7], [5, 4], [8, 3], [11, 4], [13, 6], [8, 5]], '#c23a24'); P.e(8, 8, 5, 3.6, '#e08a14'); P.e(8, 8, 3.6, 3.2, '#ffd23a'); P.r(7, 5, 2, 7, '#1a0c08'); P.px(8, 4, '#1a0c08'); P.px(5, 7, '#fff6c0'); P.px(6, 6, '#ffffff'); P.px(3, 11, '#c23a24'); P.px(12, 11, '#5a100a'); },
    kneebone(P) { P.l(5, 11, 11, 5, 3.4, '#d8ceb0'); P.l(5, 10, 10, 5, 1.6, '#f4ecd6'); for (const [x, y] of [[3, 11], [5, 13], [11, 3], [13, 5]]) { P.e(x, y, 2.1, 2.1, '#d8ceb0'); P.px(x - 1, y - 1, '#fffaf0'); } P.px(8, 9, '#a89a78'); P.px(7, 10, '#a89a78'); P.px(9, 7, '#a89a78'); },
    alphafang(P) { P.l(2, 2, 7, 5, 1, '#6b4a2e'); P.l(14, 2, 9, 5, 1, '#6b4a2e'); P.r(6, 5, 4, 2, '#c89a3a'); P.r(6, 5, 4, 1, '#ffe08a'); P.p([[5, 7], [11, 7], [10, 11], [8, 15], [7, 11]], '#efe6d0'); P.p([[9, 7], [11, 7], [10, 11], [8, 15]], '#bfae88'); P.px(6, 8, '#ffffff'); P.px(3, 3, '#d8503a'); P.px(13, 3, '#d8503a'); },
    blackcandle(P) { P.e(8, 14, 5, 1.5, '#7a6a3a'); P.r(6, 6, 5, 8, '#2c2636'); P.r(6, 6, 1, 8, '#4c4460'); P.r(10, 7, 1, 7, '#181420'); P.r(5, 7, 1, 3, '#2c2636'); P.r(11, 6, 1, 5, '#2c2636'); P.r(8, 5, 1, 1, '#d8d0c0'); P.p([[8.5, 0], [10.6, 3.4], [8.5, 5.4], [6.4, 3.4]], '#3ad08a'); P.r(8, 3, 1, 2, '#e0fff0'); },
    contract(P) { P.r(3, 1, 10, 13, '#4a1712'); P.r(3, 1, 10, 1, '#7a2a1e'); P.r(4, 3, 8, 1, '#ff8a2a'); P.r(4, 5, 6, 1, '#d8502a'); P.r(4, 7, 7, 1, '#d8502a'); P.l(5, 11, 8, 10, 1, '#ffd23a'); P.l(8, 10, 10, 12, 1, '#ffd23a'); P.p([[13, 14], [13, 9], [11, 11], [10, 14]], '#ff7a1a'); P.px(12, 12, '#ffe060'); P.px(12, 13, '#ffe060'); P.px(3, 13, '#ff7a1a'); P.px(4, 14, '#ffb040'); P.px(13, 7, '#ffb040'); },
    brokenhalo(P, g) { P.e(8, 8, 6.4, 4, '#c8902a'); P.e(8, 7.4, 6.2, 3.7, '#ffe27a'); g.globalCompositeOperation = 'destination-out'; P.e(8, 7.8, 4, 2, '#000'); P.r(9, 9, 2, 4, '#000'); P.r(4, 2, 1, 4, '#000'); g.globalCompositeOperation = 'source-over'; P.px(4, 5, '#ffffff'); P.r(6, 4, 3, 1, '#fffbe0'); P.px(10, 13, '#ffe27a'); P.px(12, 2, '#fff6c0'); P.px(2, 12, '#fff6c0'); },
    whisperjar(P) { P.r(4, 1, 8, 2, '#8a6238'); P.r(4, 1, 8, 1, '#b08450'); P.r(3, 4, 10, 11, '#4a3a78'); P.r(4, 3, 8, 1, '#8a7ac0'); P.r(4, 5, 8, 9, '#6a4fae'); P.e(8, 9.6, 3.2, 3, '#f0e2ff'); P.e(8.4, 9.8, 1.6, 1.8, '#b04dff'); P.r(8, 9, 1, 2, '#1a0c24'); P.r(4, 5, 1, 6, '#c8b8f0'); P.px(6, 6, '#ffffff'); P.px(11, 13, '#c070ff'); P.px(5, 13, '#c070ff'); },
    evercog(P, g) { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; P.e(8 + Math.cos(a) * 5.6, 8 + Math.sin(a) * 5.6, 1.5, 1.5, k > 4 || k === 0 ? '#e0c070' : '#a8803a'); } P.e(8, 8, 5, 5, '#a8803a'); P.e(7.5, 7.5, 4.2, 4.2, '#d8b45c'); P.e(8, 8, 2.8, 2.8, '#7a5a24'); g.globalCompositeOperation = 'destination-out'; P.e(8, 8, 1.6, 1.6, '#000'); g.globalCompositeOperation = 'source-over'; P.px(5, 5, '#fff0b0'); P.px(6, 4, '#fff0b0'); },
    goldacorn(P) { P.e(8, 10, 4.2, 4.6, '#c88a1c'); P.e(7.4, 9.6, 3.4, 3.8, '#ffcf4a'); P.r(6, 8, 1, 3, '#fff3b0'); P.px(8, 15, '#8a5a10'); P.e(8, 6, 5.2, 2.6, '#6b4420'); P.e(7.6, 5.4, 4.4, 1.8, '#94622e'); for (const x of [4, 7, 10]) P.px(x, 6, '#4a2c12'); P.r(8, 1, 1, 3, '#6b4420'); P.e(11, 2, 2, 1.2, '#4cc05a'); P.px(10, 2, '#a0f0a8'); },
  };
  const X = { // the lesser halves and the newer relics
    silver(P) { P.e(8, 8, 6, 6, '#8f9aa8'); P.e(7.6, 7.6, 5.2, 5.2, '#c8d2de'); P.e(8, 8, 3.5, 3.5, '#9aa6b4'); P.r(7, 5, 2, 6, '#eef4fa'); P.px(4, 5, '#ffffff'); P.px(5, 4, '#ffffff'); },
    napkin(P) { P.p([[2, 4], [12, 2], [14, 12], [4, 14]], '#efe8dc'); P.p([[2, 4], [12, 2], [12, 4], [3, 6]], '#fffaf0'); P.l(5, 7, 10, 6, 1, '#4a5a8a'); P.l(5, 9, 11, 8, 1, '#4a5a8a'); P.l(6, 11, 9, 10.5, 1, '#4a5a8a'); P.e(11, 11, 1.6, 1.4, '#b08a5a'); P.px(3, 12, '#cfc4b0'); P.px(13, 8, '#cfc4b0'); },
    clover3(P) { for (const [x, y] of [[8, 4], [5, 8], [11, 8]]) { P.e(x, y, 2.9, 2.7, '#3a9a48'); P.e(x - 0.6, y - 0.6, 1.7, 1.5, '#66c86e'); } P.l(8, 8, 9, 15, 1, '#2a6a34'); P.px(8, 7, '#2a6a34'); },
    box(P) { P.r(3, 6, 10, 8, '#5a5e6a'); P.r(3, 6, 10, 2, '#8a90a0'); P.r(3, 9, 10, 1, '#33363e'); P.r(3, 13, 10, 1, '#33363e'); P.r(5, 4, 6, 1, '#a0a6b4'); P.r(5, 4, 1, 2, '#a0a6b4'); P.r(10, 4, 1, 2, '#a0a6b4'); P.r(7, 9, 2, 3, '#e0b040'); P.px(7, 10, '#4a3008'); P.px(4, 7, '#d0d6e2'); },
    token(P, g) { P.e(8, 8, 6, 6, '#9a5a2a'); P.e(7.6, 7.6, 5.2, 5.2, '#d08a48'); P.l(5, 11, 11, 5, 1, '#5a3010'); P.e(5.6, 6, 1.4, 1.4, '#5a3010'); P.e(10.4, 10, 1.4, 1.4, '#5a3010'); P.px(5, 6, '#d08a48'); P.px(10, 10, '#d08a48'); P.px(5, 3, '#ffd0a0'); g.globalCompositeOperation = 'source-over'; },
    nail(P) { P.r(1, 12, 14, 2, '#6b4a2e'); P.r(1, 12, 14, 1, '#94683e'); P.l(8, 3, 8, 12, 1.6, '#9aa4b2'); P.r(6, 2, 5, 1, '#d0d8e4'); P.p([[6, 5], [2, 6], [1, 9], [4, 8]], '#efe6d0'); P.p([[10, 5], [14, 6], [15, 9], [12, 8]], '#efe6d0'); P.px(3, 7, '#bfae88'); P.px(13, 7, '#bfae88'); },
    shovel(P) { P.l(12, 2, 6, 10, 1.4, '#8a5a30'); P.l(12, 1, 14, 3, 1.4, '#6b4420'); P.p([[2, 10], [6, 8], [8, 11], [6, 15], [2, 14]], '#9aa4b2'); P.p([[3, 10], [6, 9], [6, 12], [3, 13]], '#d0d8e4'); P.e(11, 14, 3.4, 1.4, '#5a4030'); P.px(10, 13, '#ffd23a'); P.px(12, 13, '#ffd23a'); },
    loupe(P, g) { P.e(7, 7, 5, 5, '#c8902a'); g.globalCompositeOperation = 'destination-out'; P.e(7, 7, 3.6, 3.6, '#000'); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.55; P.e(7, 7, 3.6, 3.6, '#a8dcff'); g.globalAlpha = 1; P.p([[7, 5], [9, 7], [7, 9], [5, 7]], '#ff4a6a'); P.px(6, 6, '#ffd0da'); P.l(10.5, 10.5, 14, 14, 2, '#7a4a22'); P.px(5, 4, '#ffffff'); },
    plank(P) { // a shelf on two brackets, two cards standing on it, and room for one more that glows
      P.r(1, 11, 14, 1, '#d09a5c'); P.r(1, 12, 14, 2, '#8a5a30'); P.px(4, 12, '#5a3818'); P.px(9, 13, '#5a3818'); P.px(12, 12, '#5a3818'); P.r(3, 14, 1, 2, '#9aa4b2'); P.r(12, 14, 1, 2, '#9aa4b2');
      P.r(1, 5, 4, 6, '#d8dee8'); P.r(2, 6, 2, 3, '#3d6bff'); P.px(2, 6, '#9ab4ff'); P.r(6, 5, 4, 6, '#d8dee8'); P.r(7, 6, 2, 3, '#c0402a'); P.px(7, 6, '#ff9a7a'); P.r(11, 3, 4, 8, '#a86a10'); P.r(11, 3, 4, 7, '#ffd23a'); P.r(12, 4, 2, 5, '#fff3b0'); P.px(13, 1, '#fff6c0'); P.px(10, 2, '#ffe08a'); P.px(15, 2, '#ffe08a'); },
    medal(P) { P.p([[4, 1], [8, 1], [9, 7], [6, 7]], '#3d6bff'); P.p([[8, 1], [12, 1], [10, 7], [7, 7]], '#c02a2a'); P.e(8, 10.5, 4.4, 4.4, '#b07a1c'); P.e(7.7, 10.2, 3.6, 3.6, '#ffd23a'); P.r(7, 8, 2, 5, '#a86a10'); P.r(6, 10, 4, 1, '#a86a10'); P.px(6, 8, '#fff6c0'); },
    pennant(P) { P.r(3, 1, 1, 14, '#6b4a2e'); P.px(3, 0, '#e0b040'); P.p([[4, 2], [14, 5], [4, 9]], '#3d6bff'); P.p([[4, 2], [11, 4], [4, 5]], '#7aa0ff'); P.px(6, 5, '#ffd23a'); P.px(7, 5, '#ffd23a'); },
    echo(P) { P.p([[8, 1], [12, 6], [10, 14], [6, 14], [4, 6]], '#5a3ab0'); P.p([[8, 1], [8, 14], [6, 14], [4, 6]], '#8a6aea'); P.p([[8, 1], [10, 6], [8, 8], [6, 6]], '#d0c0ff'); P.px(2, 5, '#c0a8ff'); P.px(1, 8, '#c0a8ff'); P.px(2, 11, '#c0a8ff'); P.px(14, 5, '#c0a8ff'); P.px(15, 8, '#c0a8ff'); P.px(14, 11, '#c0a8ff'); },
    rough(P) { P.p([[2, 9], [5, 5], [11, 5], [14, 8], [13, 12], [4, 13]], '#7a7670'); P.p([[2, 9], [5, 5], [11, 5], [8, 8], [4, 10]], '#a8a49a'); P.px(6, 11, '#54504a'); P.px(10, 10, '#54504a'); P.px(8, 7, '#d0ccc0'); P.l(4, 3, 7, 3, 1, '#ffd23a'); P.px(9, 2, '#ffb040'); },
    bark(P) { // a slab of ironbark, its ridges gleaming like metal, and two curls shaved off it
      P.p([[2, 5], [8, 1], [12, 3], [12, 9], [6, 13], [2, 11]], '#4c3a32'); P.p([[2, 5], [8, 1], [12, 3], [6, 7]], '#6e564a'); P.l(4, 6, 4, 11, 1, '#8e98a6'); P.l(7, 5, 7, 11, 1, '#8e98a6'); P.l(10, 4, 10, 9, 1, '#76808e'); P.l(5, 7, 5, 12, 1, '#2e221e'); P.l(8, 6, 8, 11, 1, '#2e221e'); P.px(4, 5, '#d4dce6'); P.px(7, 4, '#d4dce6'); P.px(10, 3, '#c4ccd8');
      P.e(12, 12, 3, 2.6, '#c89858'); P.e(12, 12.4, 1.7, 1.3, '#6a4526'); P.px(11, 10, '#f0cc90'); P.px(12, 12, '#e0b070'); P.e(5, 14, 2, 1.3, '#c89858'); P.px(5, 14, '#6a4526'); P.px(4, 13, '#f0cc90'); },
    bandage(P) { P.e(8, 9, 5.4, 5, '#d8cfbc'); P.e(7.6, 8.6, 4.6, 4.2, '#f4eee0'); P.e(8, 9, 2.4, 2.2, '#cfc4ac'); P.e(8, 9, 1, 0.9, '#9a8e76'); P.r(11, 11, 4, 3, '#efe8d8'); P.r(11, 13, 4, 1, '#cfc4ac'); P.r(12, 4, 1, 3, '#d83a3a'); P.r(11, 5, 3, 1, '#d83a3a'); },
    chalice(P) { P.p([[3, 2], [13, 2], [11, 8], [5, 8]], '#c8902a'); P.p([[3, 2], [8, 2], [7, 8], [5, 8]], '#ffd86a'); P.e(8, 2.6, 4.6, 1.4, '#a01420'); P.px(6, 2, '#ff6a70'); P.r(7, 8, 2, 4, '#b07a1c'); P.e(8, 13, 4, 1.6, '#c8902a'); P.e(7.6, 12.6, 3, 1, '#ffd86a'); P.px(12, 5, '#c02a30'); P.px(12, 7, '#c02a30'); },
    thunder(P) { P.e(8, 11, 6, 3.6, '#5a5e70'); P.e(7.4, 10.2, 5, 2.6, '#8088a0'); P.p([[9, 0], [5, 6], [8, 6], [6, 12], [12, 4], [9, 4]], '#ffe060'); P.p([[9, 1], [6, 5], [8, 5], [8, 4]], '#ffffff'); P.px(3, 7, '#9ad8ff'); P.px(13, 8, '#9ad8ff'); },
    feather(P) { P.p([[13, 1], [14, 5], [10, 11], [5, 13], [5, 8], [9, 3]], '#e0501a'); P.p([[13, 1], [9, 3], [5, 8], [6, 9], [11, 5]], '#ff9a2a'); P.l(13, 2, 2, 15, 1, '#ffe8a0'); P.px(11, 9, '#8a1c0c'); P.px(8, 11, '#8a1c0c'); P.px(12, 2, '#ffe060'); P.px(3, 5, '#ffb040'); P.px(12, 13, '#ff8a2a'); },
  };
  { const i0 = G.Art.icon; G.Art.icon = (kind, col) => { const f = typeof kind !== 'string' ? null : kind.startsWith('sr_') ? ICON[kind.slice(3)] : kind.startsWith('x_') ? X[kind.slice(2)] : null; if (!f) return i0(kind, col); const [c, g] = G.Art.canvas(16, 16); f(G.Art.pen(g), g); return G.Art.finish(c, { seed: 5, noise: 0.03, grad: 0.05 }); }; }

  // ---------- grades: how often a relic turns up (w) and what it costs ----------
  G.RELIC_GRADES = { lesser: { w: 1, price: 14, name: 'Lesser relic', frame: 'uncommon', col: '#c8d4e0' }, plain: { w: 0.75, price: 20, name: 'Relic', frame: 'legendary', col: '#ffc531' }, greater: { w: 0.5, price: 32, name: 'Greater relic', frame: 'greater', col: '#ffb25a' } };
  G.relicGrade = (id) => G.RELIC_GRADES[(G.RELICS[id] || {}).grade || 'plain'];
  G.relicCol = (id) => G.relicGrade(id).col;
  // what it does, and how it hangs together with its other half
  G.relicText = (id) => { const r = G.RELICS[id]; if (!r) return ''; const up = Object.values(G.RELICS).find((q) => q.from === id); const the = (n) => (/^Snik/.test(n) ? n : 'the ' + n); return r.desc + (r.from ? ` Takes the place of ${the(G.RELICS[r.from].name)}.` : up ? ` Own it, and ${the(up.name)} can turn up.` : ''); };

  // ---------- the relic pack: a rare yellow booster in the shop after a battle: choose 1 of 3 relics ----------
  G.THUNDER = { first: 3, every: 6, gather: 0.9, base: 14, per: 9, r: 22, near: 0.4 }; // the Thunderstone: its first bolt, and then one every so often; how long the cloud is there before; damage, more with every stage; how far round it strikes, and how much of it
  G.RELIC_PACK = { price: 20, first: 15, chance: 0.07, n: 3 }; // (first: its price in 1-1) // (chance per shop)
})();
