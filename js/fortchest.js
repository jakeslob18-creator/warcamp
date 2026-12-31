// ---------- the fortress strongbox ----------
// Taking a fortress (an 'elite' node) pays its bigger purse on the result screen, then leaves a small iron-bound
// strongbox: one modest prize (a little gold, a gem, or a recruit). The prize is rolled once, when the battle is
// won, from a seed fixed by the run, stage and node, and kept in the save (s.fortChest) until you walk away, so
// quitting to the menu or reloading neither loses it nor rerolls it. Gold and gems are paid the moment the lid
// opens (and the save remembers it was opened), so it can't be paid twice. Leaving it goes on to the merchant
// as any won battle does.
// A boss guards one too, a size bigger and better stocked (roll(true): ch.boss); after it comes the stage-clear screen.
// A beast tamed with a full hand waits on the same screen until there is room for it (ch.tame, set by js/scenes.js).
//   G.fortChestRoll(boss)   -> { node, stage, type: 'gold'|'gem'|'card', amount | rarity | card, opened: false }
//   G.FortChestScene()  the strongbox screen (G.resume sends a Continue here while one is waiting)
(() => {
  const RN = G.Run;
  // the table: 9 in 20 a purse, 1 in 7 a gem (how often: js/run.js G.GEMS; which: G.GEM_ODDS), 2 in 5 a recruit at the normal odds
  G.FORT_CHEST = {
    gold: 0.45, gem: G.GEMS.fort, // the rest: a unit card
    purse: (w, R) => 5 + Math.floor(R() * 6) + 2 * w, // W1 $5-10 · W2 $7-12 · W3 $9-14 (a fortress pays $15 on top of the usual)
    boss: { gem: G.GEMS.boss, purse: (w, R) => 8 + Math.floor(R() * 7) + 3 * w }, // W1 $8-14 · W2 $11-17 · W3 $14-20; which gem: G.GEM_ODDS
    // (its recruit: the better of two draws, never a common)
  };
  const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  G.fortChestRoll = (boss) => {
    const s = RN.s, st = s.stage | 0, w = Math.max(0, Math.min(2, Math.floor(st / 3))), T = boss ? Object.assign({}, G.FORT_CHEST, G.FORT_CHEST.boss) : G.FORT_CHEST;
    const R = G.Art.rng((((s.seed | 0) >>> 0) ^ Math.imul(st + 1, 7919) ^ hash((boss ? 'boss:' : 'fort:') + s.node)) | 0); R(); R();
    const x = R(), out = { node: s.node, stage: st, opened: false }; if (boss) out.boss = true;
    // the boss that ends a world guards a gem far more often than others do (G.GEMS.world), a finer one (G.GEM_ODDS.world) and over a purse, or else a recruit; one in a hundred of the others has a Prismatic gem
    const end = boss && st % 3 === 2 && st < G.BIOMES.length - 1; if (end && x < G.GEMS.world) return Object.assign(out, { type: 'gem', rarity: G.rollGem('world', R), amount: T.purse(w, R) });
    if (end) return Object.assign(out, { type: 'card', card: RN.foundUnit(R, { best: 1, min: 'uncommon' }) });
    if (boss && st < G.BIOMES.length - 1 && RN.hashRoll && RN.hashRoll(st + 101) < 0.01) return Object.assign(out, { type: 'gem', rarity: 'prismatic', amount: T.purse(w, R) });
    if (x < T.gold) return Object.assign(out, { type: 'gold', amount: T.purse(w, R) });
    if (x < T.gold + T.gem) return Object.assign(out, { type: 'gem', rarity: G.rollGem(boss ? 'boss' : 'fort', R) });
    // a recruit, better the further the run has come (js/run.js G.FOUND; the clover counts); a boss's: the better of two draws, never a common
    return Object.assign(out, { type: 'card', card: RN.foundUnit(R, boss ? { best: 1, min: 'uncommon' } : {}) });
  };

  // the storeroom wall behind the box (the box itself is the iron-bound chest of the treasure screens: js/treasure.js)
  let ART = null;
  const art = () => {
    if (ART) return ART;
    const mk = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); fn((x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); }); return cv; };
    // a stretch of the fort's storeroom wall behind it: rough stone blocks, darker toward the edges
    const wall = mk(110, 28, (p) => {
      p(0, 0, 110, 28, '#1c1820');
      for (let r = 0; r < 4; r++) { const y = r * 7, off = (r % 2) * 6; for (let x = -off; x < 110; x += 12) { const v = ((x * 7 + r * 13) & 3);
        p(x + 1, y + 1, 11, 6, ['#3a3440', '#342f3a', '#403946', '#37323d'][v]); p(x + 1, y + 1, 11, 1, '#4a4352'); p(x + 1, y + 6, 11, 1, '#2a2530'); } }
      p(0, 27, 110, 1, '#120e14');
    });
    // fade the wall out toward its ends and its top (alpha masks), so it sits in any backdrop without hard edges
    const fadeOut = (src) => { const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; const g = cv.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'destination-in';
      const hz = g.createLinearGradient(0, 0, cv.width, 0); hz.addColorStop(0, 'rgba(0,0,0,0)'); hz.addColorStop(0.28, 'rgba(0,0,0,1)'); hz.addColorStop(0.72, 'rgba(0,0,0,1)'); hz.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = hz; g.fillRect(0, 0, cv.width, cv.height);
      const vt = g.createLinearGradient(0, 0, 0, cv.height); vt.addColorStop(0, 'rgba(0,0,0,0)'); vt.addColorStop(0.5, 'rgba(0,0,0,1)'); g.fillStyle = vt; g.fillRect(0, 0, cv.width, cv.height); return cv; };
    return (ART = { wall: fadeOut(wall) });
  };

  G.FortChestScene = () => {
    const s = RN.s, ch = s.fortChest;
    if (!ch) return G.MapScene();
    G.townMusic(); G.onSell = null; G.handSel = null;
    let ot = ch.opened ? 9 : 0, pick = false, left = false, D0 = 0; const drop = G.sceneDrop(ch.tame ? 44 : 82); // (D0: how far down the box stands just now)
    const leave = () => { if (left) return; left = true; delete s.fortChest; G.handSel = null; if (ch.tame) { RN.save(); G.go(G.MapScene()); return; } if (ch.boss) { RN.save(); G.go(G.StageClearScene()); return; } RN.newShop(false); s.afterShop = 'map'; G.go(G.ShopScene()); }; // on to the merchant, as after any won battle
    const open = () => {
      if (ch.opened) return; ch.opened = true; ot = 0; G.Sfx.play('pack');
      if (ch.type === 'gold') { s.money += ch.amount; G.Sfx.play('coin'); setTimeout(() => G.Sfx.play('cashTotal'), 260); }
      if (ch.type === 'gem') { s.gems.push(ch.rarity); if (ch.rarity === 'prismatic') s.stageGem = ch.stage; if (ch.amount) { s.money += ch.amount; G.Sfx.play('coin'); } setTimeout(() => G.Sfx.play('gem'), 200); }
      RN.save(); // opened and paid in the same save: a reload shows the open box, never pays again
    };
    const full = () => ch.type === 'card' && !['ok', 'merge'].includes(RN.canAdd(ch.card));
    return {
      band: true, rests: 6, update(dt) { ot += dt; },
      draw(c, t) {
        const strip = ch.opened && full(); D0 = drop(strip, !ch.opened ? 170 : ch.type === 'card' ? (ch.tame ? 200 : 256) : ch.boss ? 267 : ch.type === 'gem' && !ch.amount ? 220 : 254);
        if (G.envBackdrop) G.envBackdrop(c, t, 'fort:' + s.node); else { const B = G.BIOMES[Math.min(G.BIOMES.length - 1, s.stage)]; c.fillStyle = B.sky; c.fillRect(0, 0, G.W, G.H); }
        c.fillStyle = 'rgba(14,8,12,0.25)'; c.fillRect(0, 0, G.W, G.H); // dusk in the taken fort's yard
        const gy = G.H / 2 - 84 + D0, gr = c.createRadialGradient(G.W / 2, gy, 4, G.W / 2, gy, 200); gr.addColorStop(0, `rgba(255,200,110,${ch.opened ? 0.34 : 0.2})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
        G.midBlock(c, () => this.body(c, t));
        if (strip) G.drawHandStrip(c, t, G.H - 78, { noGems: true }); // a full hand can sell a card to make room for the recruit
      },
      body(c, t) {
        const cx = G.W / 2, ty = G.dropTitle(D0);
        G.txt(c, ch.tame ? 'Tamed!' : ch.boss ? 'Boss Strongbox' : 'Fortress Strongbox', cx, (ch.boss ? 20 : 24) + ty, '#ffd23a', 18, 'center', true, true);
        G.txt(c, ch.tame ? 'Your new beast waits while you make room in your army' : ch.boss ? 'What the fallen boss was guarding' : 'The fleeing garrison left something behind', cx, (ch.boss ? 39 : 44) + ty, '#e8d8b8', G.bodyPx(), 'center');
        G.shiftBlock(c, D0, () => this.inside(c, t));
      },
      inside(c, t) {
        const cx = G.W / 2, D = ch.boss ? 13 : 0, by = 116 + D, S = 3, CS = ch.boss ? 3.5 : 3; // (the boss's box stands a little bigger, and all below it a little lower: D)
        if (!ch.tame) { const W = art().wall, ww = 110 * S, wy = by - 28 * S + 10; c.save(); c.beginPath(); c.rect(0, 30, G.W, G.H); c.clip(); c.imageSmoothingEnabled = false; c.globalAlpha = 0.9; c.drawImage(W, Math.round(cx - ww / 2), wy, ww, 28 * S); c.restore(); } // (kept below the title lines)
        if (!ch.opened) {
          G.drawTreasureChest(c, 1, cx, by, CS, 0, Math.sin(t * 9) * 1.2);
          G.txt(c, 'Tap to open', cx, by + 20, '#ffd23a', 13, 'center');
          G.hit(cx - 60, 52, 120, 96 + D, { label: 'Open strongbox', click: open });
          return;
        }
        const op = Math.min(1, ot * 3.2); if (!ch.tame) G.drawTreasureChest(c, 1, cx, by, CS, op, 0, ch.type === 'gem' ? ch.rarity : null, ch.type === 'gem' && !ch.amount ? { L: [], gem: ch.rarity, t: ot } : ch.type === 'card' ? { L: [ch.card.kind === 'spell' ? 'spell' : 'unit'], t: ot } : null);
        if (ot < 1.2) for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i - 4.5) * 0.22, d = ot * 70 * (0.6 + (i % 3) * 0.2); // a puff of glints as it opens
          c.globalAlpha = Math.max(0, 1 - ot / 1.2); c.fillStyle = i % 2 ? '#ffd23a' : '#fff4dc'; c.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(by - 36 + Math.sin(a) * d), 2, 2); c.globalAlpha = 1; }
        if (ch.type === 'gold') {
          c.drawImage(G.icons.coin, cx - 54, 134 + D, 24, 24);
          G.txt(c, `+$${ch.amount} gold`, cx - 24, 146 + D, '#ffd23a', 18, 'left', true, true);
          G.button(c, 'Onward', cx - 55, 172 + D, 110, 26, '#3d8b4a', leave, { size: 13 });
        } else if (ch.type === 'gem') {
          const alone = !ch.amount, U = alone ? D - 34 : D; // (alone: it hangs over the box itself, js/treasure.js drawChest, and what is said of it comes up right under that)
          const gi = G.gemInfo(ch.rarity), pz = ch.rarity === 'prismatic', gs = pz ? 40 : 32, pop = Math.min(1, ot * 2.6), gy = Math.round(128 + D - (pz ? 6 : 0) - (1 - pop) * 14 + (pz ? Math.sin(t * 2.4) * 1.5 : 0));
          if (!alone) { if (pz && G.rays) G.rays(c, cx, gy + gs / 2, 46 * pop, t, '220,170,255'); G.drawGem(c, ch.rarity, cx - gs / 2, gy, gs, t);
            G.hit(cx - 22, 120 + D, 44, 44, { info: { item: { type: 'gem', rarity: ch.rarity } } }); }
          G.txt(c, `${gi.name} Gemstone`, cx, 174 + U, gi.color, 14, 'center', true, true);
          G.txt(c, pz ? 'Evolves one unit or spell of any rarity a tier. Tap it in your hand to use.' : 'Evolves one unit or spell of that rarity a tier. Tap it in your hand to use.', cx, 190 + U, '#e0d8ea', G.bodyPx(), 'center');
          if (ch.amount) { c.font = `700 14px ${G.FONT_H}`; const s2 = `+$${ch.amount} gold`, w2 = c.measureText(s2).width; c.drawImage(G.icons.coin, Math.round(cx - w2 / 2 - 11), 203 + D, 16, 16); G.txt(c, s2, cx + 10, 211 + D, '#ffd23a', 14, 'center', true, true); }
          G.button(c, 'Onward', cx - 55, (ch.amount ? 228 : 206) + U, 110, 26, '#3d8b4a', leave, { size: 13 });
        } else {
          const cd = ch.card, x = Math.round(cx - 36), y = ch.tame ? 92 : 148 + Math.min(D, 4); // (picked, its lift and crest stay clear of the line)
          G.txt(c, ch.tame ? 'Sell a card below, then take it along' : 'A prisoner in the cells offers to join you', cx, ch.tame ? 66 : 126 + Math.min(D, 7), '#e0d8ea', G.bodyPx(), 'center');
          G.drawOffer(c, cd, x, y, 72, 100, { time: t, sel: pick });
          G.hit(x, y, 72, 100, { info: cd, click: () => { pick = !pick; G.Sfx.play('cardSelect'); } });
          const take = () => { const r = RN.addCard(cd); if (!r.ok) { G.toast(r.msg + ' — sell a card below to make room', '#ff7a7a'); G.Sfx.play('deny'); return; } G.Sfx.play(r.merged ? 'tierup' : 'buy'); if (r.merged) G.toast(`${G.cardDef(r.merged).name} evolved to Tier ${r.merged.tier}!`, '#ffd23a'); leave(); };
          G.button(c, 'Take', cx + 46, y + 16, 100, 34, '#3d8b4a', take, { size: 18 });
          G.button(c, ch.tame ? 'Let it go' : 'Leave it', cx + 46, y + 68, 100, 24, '#7a4a3a', leave, { size: 12 }); // (a clear gap under Take)
        }
      },
    };
  };

  // Continue lands on a strongbox still waiting to be opened or emptied
  const resume0 = G.resume;
  G.resume = () => { const s = RN.s; if (s && s.fortChest && !s.voyage) { G.go(G.FortChestScene()); return; } resume0(); };
})();
