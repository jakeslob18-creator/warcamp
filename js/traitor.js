// ===== WARCAMP — traitors: a unit an event let you recruit may go over to the enemy =====
// "any event that has you recruiting a unit gives the unit a 10% chance to betray you, leaving your army and joining the enemy's side in the
// next battle, fortress or boss" (user, 23 Dec). Recruits come by G.Traitor.recruit(card) instead of G.Run.addCard: the deserter, the lost
// recruit in the bush, the mercenary at the supply cache, the trickster's prize, the drowned recruit and the prisoners at sea. (Shops, packs,
// chests and tamed beasts never turn.) The die is cast on the spot and kept in the save, unseen: card.oath =
//   { turn: 1 | 0, tier: the recruit's own tier, rest: the tier your own copies stay at when it walks out (0: the card is the recruit alone),
//     at: the card's tier when this was written (what gems have added since goes to whoever they were used on) }
// The next fight of KINDS settles it (js/scenes.js BattleScene): a traitor leaves the hand and stands with the enemy, the loyal are never doubted again.
(() => {
  const RN = G.Run, T = (G.Traitor = { P: 0.1, KINDS: ['battle', 'elite', 'boss'] });
  T.odds = () => RN.luck(T.P, false); // (Loaded Dice: a quarter less)
  T.pct = () => `${Math.round(T.odds() * 1000) / 10}%`;
  const top = (n) => Math.min(3, n), now = (o, tier) => { const up = Math.max(0, tier - o.at); return { turn: o.turn, tier: o.rest ? o.tier : tier, rest: o.rest ? top(o.rest + up) : 0, at: tier }; };
  // an event's recruit joins you
  T.recruit = (card) => {
    if (!card || card.kind === 'spell' || !G.UNITS[card.id]) return RN.addCard(card);
    const own = RN.canAdd(card) === 'merge' ? RN.s.hand.find((c) => c.id === card.id && (c.tier || 1) < 3) : null, t0 = own ? own.tier || 1 : 0, was = own && own.oath ? now(own.oath, t0) : null; if (own) delete own.oath;
    const r = RN.addCard(card); if (!r.ok) return r;
    const c = r.merged || r.card, bad = RN.rnd() < T.odds() ? 1 : 0, t1 = card.tier || 1; let o = { turn: bad, tier: t1, rest: t0 };
    if (was && was.turn) o = bad ? { turn: 1, tier: top(Math.max(was.tier, t1) + 1), rest: was.rest } : { turn: 1, tier: was.tier, rest: was.rest ? top(Math.max(was.rest, t1) + 1) : t1 }; // (two recruits in one card before any fight: either may be the one)
    o.at = c.tier || 1; c.oath = o; return r;
  };
  // a copy of your own (a shop, a pack...) falls in with a recruit still on trial: it stays if the recruit goes. Called by RN.addCard before the tier goes up
  T.joined = (same, card) => { const o = now(same.oath, same.tier || 1), t = card.tier || 1; o.rest = o.rest ? top(Math.max(o.rest, t) + 1) : t; o.at = RN.mergedTier(same, card); same.oath = o; };
  // a fight begins: who goes over? [{ card, stay }] (stay: the tier of your own copies that remain, 0: none). The same fight started again finds the same traitors
  T.turn = (kind) => {
    const s = RN.s; if (!s || !T.KINDS.includes(kind)) return []; const at = `${kind}@${s.stage}@${s.node}@${s.visited.length}`; if (s.turned && s.turned.at === at) return s.turned.list;
    const list = []; for (const cd of s.hand.slice()) { if (!cd.oath || !cd.oath.turn) continue; const o = now(cd.oath, cd.tier || 1);
      if (!o.rest && !s.hand.some((x) => x !== cd && RN.fieldable(x))) { cd.oath.turn = 0; continue; } // (never the last one you could field)
      if (o.rest) { cd.tier = Math.min(cd.tier || 1, o.rest); delete cd.oath; } else s.hand.splice(s.hand.indexOf(cd), 1);
      list.push({ card: { id: cd.id, kind: 'unit', tier: o.tier, uid: 'turn' + G.uid(), turncoat: 1 }, stay: o.rest }); }
    s.turned = list.length ? { at, list } : null; if (list.length) RN.save(); return list; };
  // where they stand: in the enemy's front line (or among the archers), at the widest gap. army: RN.enemyArmy's, in its own units
  T.place = (army, list) => { for (const { card } of list) { const d = G.UNITS[card.id], xs = d.ranged && !d.hybrid ? [500, 520, 480] : [384, 404, 424]; let best = null;
      for (const x of xs) for (let y = 86; y <= 210; y += 6) { const gap = army.reduce((m, e) => Math.min(m, Math.hypot(e.x - x, e.y - y) - ((G.UNITS[e.card.id] || {}).rad || 8)), 46) - Math.abs(y - 146) * 0.12; if (!best || gap > best[0] + 0.5) best = [gap, x, y]; } // (room to stand, and not out among the trees)
      army.push({ card, x: best[1], y: best[2] }); } return army; };
  // the fight is over: whoever turned is gone for good, and those who fought on your side (or waited in your camp) have proven themselves
  T.settle = (kind) => { const s = RN.s; if (!s || !T.KINDS.includes(kind)) return; s.turned = null; for (const cd of s.hand) delete cd.oath; };

  // ---------- words ----------
  const nameOf = (cd) => (G.unitName ? G.unitName(G.UNITS[cd.id], cd.tier || 1) : G.UNITS[cd.id].name), many = (cd) => (G.tierStats(G.UNITS[cd.id], cd.tier || 1).count || 1) > 1;
  T.hint = () => `${T.pct()} chance to betray you in the next fight`;
  T.rule = (cd) => (cd.turncoat ? 'A traitor: it marched with you until today.' : cd.oath || cd.recruit ? `Sworn in on the road: ${T.pct()} chance to go over to the enemy in your next battle, fortress or boss fight. After that it is loyal for good.` : null);
  // the small line under an event's offer
  T.line = (c, x, y, w, align = 'left') => { const s = T.hint(); G.txt(c, s, x, y, '#ff9a8a', G.fitPx(c, s, w, G.bodyPx('note')), align); };
  // the moment you find out, over the field before the fight
  T.reveal = (list) => { if (!list || !list.length) return; G.Sfx.play('lose'); const t0 = G.time;
    G.popup = { hold: false, draw(c) {
      const W = G.W, H = G.H, cx = W / 2, n = list.length, a = Math.max(0, G.time - t0), k = Math.max(1, Math.min(1.35, H / 380)), cw = Math.round(86 * k), ch = Math.round(120 * k), B = G.bodyPx('body', 13), PW = Math.min(W - 40, Math.round((n > 1 ? 40 + n * (cw + 14) + 250 : 400) * k)), tw = PW - 40 - n * (cw + 14);
      const f = list[0], m = many(f.card), nm = nameOf(f.card), who = n > 1 ? 'Units you took in on the road have' : `The ${nm} you took in ${m ? 'have' : 'has'}`;
      const say = `${who} gone over to the enemy and will fight against you in this battle.${n > 1 || !f.stay ? ` ${n > 1 || m ? 'They are' : 'It is'} gone from your army for good.` : ''}${n === 1 && f.stay ? ` Your own ${nameOf({ id: f.card.id, tier: f.stay })} ${many({ id: f.card.id, tier: f.stay }) ? 'stay' : 'stays'} with you, at Tier ${f.stay}.` : ''}`, fit = G.proseFit(c, say, tw, { size: B, h: ch - 34 * k });
      const PH = Math.round(ch + 92 * k), X = Math.round(cx - PW / 2), Y = Math.round((H - PH) / 2); G.panel(c, X, Y, PW, PH, '#2a1418', '#140a0c', '#e0483a'); G.hit(X, Y, PW, PH, { click: () => {} });
      G.txt(c, 'Betrayed!', cx, Y + 24 * k, '#ff7a6a', 24 * k, 'center', true, true);
      const cy = Y + Math.round(44 * k), shake = a < 0.45 ? Math.sin(a * 70) * 3 * (1 - a / 0.45) : 0;
      list.forEach((q, i) => { const x = X + 18 + i * (cw + 14) + shake; G.drawCardFx(c, q.card, x, cy, cw, ch, { time: G.time }); G.hit(x, cy, cw, ch, { info: q.card });
        const u = Math.min(1, Math.max(0, (a - 0.3) / 0.16)); if (u > 0) { const z = 1 + (1 - u) * 1.6; c.save(); c.globalAlpha = u; c.translate(x + cw / 2, cy + ch * 0.44); c.rotate(-0.22); c.scale(z, z); const sw = cw * 0.98, sh = 22 * k; // the stamp
          c.fillStyle = 'rgba(40,6,8,0.82)'; c.fillRect(-sw / 2, -sh / 2, sw, sh); c.strokeStyle = '#ff5a4a'; c.lineWidth = 2; c.strokeRect(-sw / 2 + 2, -sh / 2 + 2, sw - 4, sh - 4); G.txt(c, 'TRAITOR', 0, 1, '#ff7a6a', G.fitPx(c, 'TRAITOR', sw - 14, 15 * k, true), 'center', true, true); c.restore(); } });
      G.prose(c, '', X + 22 + n * (cw + 14), cy + 4 + fit.lh / 2, 0, { fit, col: '#f4e2dc' });
      G.button(c, 'To arms', X + PW - 18 - 120 * k, Y + PH - 40 * k, 120 * k, 28 * k, '#b03a2a', () => (G.popup = null), { size: 13 * k });
    } }; };
  // as the fight starts, those who can talk have a word to say about it
  const WORDS = ['Nothing personal!', 'They pay better.', 'Sorry, warlord.', 'No hard feelings?', 'I picked the winners.'];
  T.shout = (B) => { const d = (u) => G.UNITS[u.card.id] || {}; let i = (RN.s.seed || 0) + RN.s.visited.length; const seen = new Set();
    for (const u of B.units) { if (!u.card || !u.card.turncoat || seen.has(u.card.uid)) continue; seen.add(u.card.uid); const mute = ['Beasts', 'Undead', 'Constructs', 'Plants', 'Aberrations'].includes(d(u).race); B.api.FX.text(u.x, u.y - (u.alt || 0) - u.spr.h - 12, mute ? 'Traitor!' : WORDS[i++ % WORDS.length], '#ffb0a0', 2.4); } };
})();
