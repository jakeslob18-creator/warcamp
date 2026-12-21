// ---------- the fortress strongbox ----------
// Taking a fortress (an 'elite' node) pays its bigger purse on the result screen, then leaves a small iron-bound
// strongbox: one modest prize (a little gold, a gem, or a recruit). The prize is rolled once, when the battle is
// won, from a seed fixed by the run, stage and node, and kept in the save (s.fortChest) until you walk away, so
// quitting to the menu or reloading neither loses it nor rerolls it. Gold and gems are paid the moment the lid
// opens (and the save remembers it was opened), so it can't be paid twice. Leaving it goes on to the merchant
// as any won battle does.
//   G.fortChestRoll()   -> { node, stage, type: 'gold'|'gem'|'card', amount | rarity | card, opened: false }
//   G.FortChestScene()  the strongbox screen (G.resume sends a Continue here while one is waiting)
(() => {
  const RN = G.Run;
  // the table: about 4 in 10 a purse, 7 in 20 a gem (a step better each world), 1 in 4 a recruit at the normal odds
  G.FORT_CHEST = {
    gold: 0.40, gem: 0.35, // the rest: a unit card
    purse: (w, R) => 5 + Math.floor(R() * 6) + 2 * w, // W1 $5-10 · W2 $7-12 · W3 $9-14 (a fortress pays $15 on top of the usual)
    gems: [[['common', 0.55], ['uncommon', 0.45]], [['uncommon', 0.55], ['rare', 0.45]], [['rare', 0.75], ['epic', 0.25]]],
  };
  const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  G.fortChestRoll = () => {
    const s = RN.s, st = s.stage | 0, w = Math.max(0, Math.min(2, Math.floor(st / 3))), T = G.FORT_CHEST;
    const R = G.Art.rng((((s.seed | 0) >>> 0) ^ Math.imul(st + 1, 7919) ^ hash('fort:' + s.node)) | 0); R(); R();
    const x = R(), out = { node: s.node, stage: st, opened: false };
    if (x < T.gold) return Object.assign(out, { type: 'gold', amount: T.purse(w, R) });
    if (x < T.gold + T.gem) { let y = R(), r = T.gems[w][0][0]; for (const [id, p] of T.gems[w]) { if (y < p) { r = id; break; } y -= p; } return Object.assign(out, { type: 'gem', rarity: r }); }
    // a recruit: rarity at the normal shop odds (the clover counts), then any unit of it the player can own
    const odds = RN.rarityOdds(), tot = odds.reduce((a, b) => a + b, 0); let y = R() * tot, ri = 0;
    for (; ri < odds.length - 1; ri++) { if (y < odds[ri]) break; y -= odds[ri]; }
    for (let k = ri; k >= 0; k--) { const pool = Object.values(G.UNITS).filter((d) => d.rarity === G.RARITIES[k].id && !d.hidden && !d.enemyOnly);
      if (pool.length) return Object.assign(out, { type: 'card', card: { id: pool[Math.floor(R() * pool.length)].id, kind: 'unit', tier: 1 } }); }
    return Object.assign(out, { type: 'gold', amount: T.purse(w, R) });
  };

  // a little iron-bound strongbox, 20 x 16 art pixels (drawn at 3x: smaller and plainer than the supply cache)
  let ART = null;
  const art = () => {
    if (ART) return ART;
    const mk = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); fn((x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); }); return cv; };
    const WD = '#7a4526', WL = '#9a5e34', WS = '#4e2a16', WK = '#2a160c', IR = '#5c6068', IL = '#9aa0a8', ID = '#34363c', GO = '#ffd23a', GD = '#b0802a';
    const body = mk(20, 10, (p) => {
      p(0, 0, 20, 10, WK); p(1, 0, 18, 9, WD); // outline + planks
      p(1, 3, 18, 1, WS); p(1, 6, 18, 1, WS); p(2, 1, 16, 1, WL); p(2, 4, 3, 1, WL); p(11, 4, 5, 1, WL); p(1, 8, 18, 1, WS); // grain
      for (const bx of [3, 15]) { p(bx, 0, 2, 9, IR); p(bx, 0, 1, 9, IL); p(bx + 1, 8, 1, 1, ID); p(bx, 2, 1, 1, ID); p(bx, 6, 1, 1, ID); } // iron bands, rivets
      p(0, 0, 2, 2, IR); p(18, 0, 2, 2, IR); p(0, 8, 2, 2, IR); p(18, 8, 2, 2, IR); // corner caps
      p(7, 0, 5, 4, GD); p(7, 0, 4, 3, GO); p(9, 1, 1, 2, WK); // the lock plate and its keyhole
    });
    const lid = mk(20, 7, (p) => {
      p(1, 0, 18, 7, WK); p(0, 2, 20, 5, WK); p(2, 1, 16, 6, WD); p(1, 3, 18, 4, WD); // a gently domed lid
      p(3, 1, 14, 1, WL); p(2, 3, 16, 1, WL); p(1, 5, 18, 1, WS); p(1, 6, 18, 1, WK);
      for (const bx of [3, 15]) { p(bx, 0, 2, 7, IR); p(bx, 0, 1, 7, IL); p(bx, 2, 1, 1, ID); } // the bands run over it
      p(8, 5, 4, 2, GO); p(9, 6, 2, 1, GD); // the hasp
    });
    const inside = mk(18, 6, (p) => { p(0, 0, 18, 6, '#1a0c06'); p(1, 1, 16, 5, '#2c160a'); p(2, 4, 14, 2, '#5a3a14'); p(4, 5, 10, 1, '#c8962a'); }); // the dark inside (a glint of the prize) once the lid is up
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
    // the lid's underside, seen once it has swung back
    const lidIn = mk(20, 7, (p) => { p(1, 0, 18, 7, WK); p(0, 1, 20, 5, WK); p(2, 1, 16, 5, '#4a2814'); p(2, 2, 16, 1, '#3a1e0e'); p(2, 4, 16, 1, '#3a1e0e'); p(2, 5, 16, 1, '#5a3418');
      for (const bx of [3, 15]) { p(bx, 1, 2, 5, ID); p(bx, 1, 1, 5, IR); } });
    return (ART = { body, lid, lidIn, inside, wall: fadeOut(wall) });
  };
  // draw it: cx, bottom y, scale s, lid opening 0..1, shake
  const drawBox = (c, cx, by, s, open, sh) => {
    const A = art(), x = Math.round(cx - 10 * s + sh), y = Math.round(by - 10 * s);
    c.save(); c.imageSmoothingEnabled = false;
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(cx, by + 2, 12 * s, 2.6 * s, 0, 0, 7); c.fill(); // its shadow on the ground
    const lift = Math.round(open * 6) * s, hk = 1 - 0.35 * open; // the lid swings up and back: it rises and shows less of its face
    if (open > 0) c.drawImage(A.inside, x + s, y - 6 * s, 18 * s, 6 * s);
    c.drawImage(A.body, x, y, 20 * s, 10 * s);
    c.drawImage(open > 0.5 ? A.lidIn : A.lid, x, Math.round(y - 7 * s * hk - lift), 20 * s, Math.round(7 * s * hk));
    c.restore();
  };

  G.FortChestScene = () => {
    const s = RN.s, ch = s.fortChest;
    if (!ch) return G.MapScene();
    G.townMusic(); G.onSell = null; G.handSel = null;
    let ot = ch.opened ? 9 : 0, pick = false, left = false;
    const leave = () => { if (left) return; left = true; delete s.fortChest; G.handSel = null; RN.newShop(false); s.afterShop = 'map'; G.go(G.ShopScene()); }; // on to the merchant, as after any won battle
    const open = () => {
      if (ch.opened) return; ch.opened = true; ot = 0; G.Sfx.play('pack');
      if (ch.type === 'gold') { s.money += ch.amount; G.Sfx.play('coin'); setTimeout(() => G.Sfx.play('cashTotal'), 260); }
      if (ch.type === 'gem') { s.gems.push(ch.rarity); setTimeout(() => G.Sfx.play('gem'), 200); }
      RN.save(); // opened and paid in the same save: a reload shows the open box, never pays again
    };
    const full = () => ch.type === 'card' && !['ok', 'merge'].includes(RN.canAdd(ch.card));
    return {
      update(dt) { ot += dt; },
      draw(c, t) {
        if (G.envBackdrop) G.envBackdrop(c, t, 'fort:' + s.node); else { const B = G.BIOMES[Math.min(G.BIOMES.length - 1, s.stage)]; c.fillStyle = B.sky; c.fillRect(0, 0, G.W, G.H); }
        c.fillStyle = 'rgba(14,8,12,0.25)'; c.fillRect(0, 0, G.W, G.H); // dusk in the taken fort's yard
        const gr = c.createRadialGradient(G.W / 2, G.H / 2 - 60, 4, G.W / 2, G.H / 2 - 60, 200); gr.addColorStop(0, `rgba(255,200,110,${ch.opened ? 0.34 : 0.2})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
        G.midBlock(c, () => this.body(c, t));
        if (ch.opened && full()) G.drawHandStrip(c, t, G.H - 78, { noGems: true }); // a full hand can sell a card to make room for the recruit
      },
      body(c, t) {
        const cx = G.W / 2, by = 116, S = 3;
        { const W = art().wall, ww = 110 * S, wy = by - 28 * S + 10; c.save(); c.beginPath(); c.rect(0, 54, G.W, G.H); c.clip(); c.imageSmoothingEnabled = false; c.globalAlpha = 0.9; c.drawImage(W, Math.round(cx - ww / 2), wy, ww, 28 * S); c.restore(); } // (kept below the title lines)
        G.txt(c, 'Fortress Strongbox', cx, 24, '#ffd23a', 18, 'center', true, true);
        G.txt(c, 'The fleeing garrison left something behind', cx, 44, '#e8d8b8', 11, 'center');
        if (!ch.opened) {
          drawBox(c, cx, by, S, 0, Math.sin(t * 9) * 1.2);
          G.txt(c, 'Tap to open', cx, 136, '#ffd23a', 13, 'center');
          G.hit(cx - 50, 56, 100, 90, { label: 'Open strongbox', click: open });
          return;
        }
        const op = Math.min(1, ot * 3.2); drawBox(c, cx, by, S, op, 0);
        if (ot < 1.2) for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i - 4.5) * 0.22, d = ot * 70 * (0.6 + (i % 3) * 0.2); // a puff of glints as it opens
          c.globalAlpha = Math.max(0, 1 - ot / 1.2); c.fillStyle = i % 2 ? '#ffd23a' : '#fff4dc'; c.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(by - 36 + Math.sin(a) * d), 2, 2); c.globalAlpha = 1; }
        if (ch.type === 'gold') {
          c.drawImage(G.icons.coin, cx - 54, 134, 24, 24);
          G.txt(c, `+$${ch.amount} gold`, cx - 24, 146, '#ffd23a', 18, 'left', true, true);
          G.button(c, 'Onward', cx - 55, 172, 110, 26, '#3d8b4a', leave, { size: 13 });
        } else if (ch.type === 'gem') {
          const gi = G.gemInfo(ch.rarity); G.drawGem(c, ch.rarity, cx - 16, 128, 32, t);
          G.hit(cx - 18, 126, 36, 36, { info: { item: { type: 'gem', rarity: ch.rarity } } });
          G.txt(c, `${gi.name} Gemstone`, cx, 174, gi.color, 14, 'center', true, true);
          G.txt(c, 'Evolves one unit of that rarity a tier. Tap it in your hand to use.', cx, 190, '#e0d8ea', 10, 'center');
          G.button(c, 'Onward', cx - 55, 204, 110, 26, '#3d8b4a', leave, { size: 13 });
        } else {
          const cd = ch.card, x = Math.round(cx - 36), y = 138;
          G.txt(c, 'A prisoner in the cells offers to join you', cx, 128, '#e0d8ea', 11, 'center');
          G.drawCardFx(c, cd, x, y, 72, 100, { time: t, sel: pick });
          G.hit(x, y, 72, 100, { info: cd, click: () => { pick = !pick; G.Sfx.play('cardSelect'); } });
          const take = () => { const r = RN.addCard(cd); if (!r.ok) { G.toast(r.msg + ' — sell a card below to make room', '#ff7a7a'); G.Sfx.play('deny'); return; } G.Sfx.play(r.merged ? 'tierup' : 'buy'); if (r.merged) G.toast(`${G.cardDef(r.merged).name} evolved to Tier ${r.merged.tier}!`, '#ffd23a'); leave(); };
          G.button(c, 'Take', cx + 46, y + 22, 84, 26, '#3d8b4a', take, { size: 13 });
          G.button(c, 'Leave it', cx + 46, y + 68, 84, 24, '#7a4a3a', leave, { size: 12 }); // (a clear gap under Take)
        }
      },
    };
  };

  // Continue lands on a strongbox still waiting to be opened or emptied
  const resume0 = G.resume;
  G.resume = () => { const s = RN.s; if (s && s.fortChest && !s.voyage) { G.go(G.FortChestScene()); return; } resume0(); };
})();
