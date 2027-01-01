// ===== WARCAMP — the end of a run: run-long tallies, the MVP, the Hall of Fame (a won run) and the fallen-camp
// screen (a lost one), plus the quips on battle result boxes =====
// RN.s.stats: { wins, kills, time (s), gold (earned), lost (our units killed), dmg (dealt), battles }
// RN.s.mvp:   { [card uid]: { id, tier, dmg, tank, heal, n } }  (summons' work counts for the card that summoned them); mvpW: the same for each world
// RN.s.mvpSnap: { [world]: its MVP, as the card was when the world was won }
(() => {
  // ---------- quips ----------
  G.QUIPS = {
    win: [
      'Flawless? No. Victorious? Yes.',
      'The enemy has been politely asked to stop existing.',
      'Your troops would like a raise.',
      'Somewhere, a bard is already exaggerating this.',
      'Another field claimed. The real estate market trembles.',
      'They never stood a chance. Well, maybe a small one.',
      'Victory tastes like dirt and slightly burnt goblin.',
      'Tactical genius. Or luck. We will call it genius.',
      'The scouts report that everyone over there is having a bad day.',
      'Not bad, champ. Not bad at all.',
      'Even the goblin across the street clapped. Sarcastically, but he clapped.',
    ],
    loss: [
      "You'll get 'em next time, champ.",
      "I think the goblin across the street could've beaten that.",
      "Bold strategy. It didn't work, but bold.",
      'On the bright side, the crows are very well fed.',
      'Have you tried putting the big ones in front?',
      'That went about as well as a goblin tax audit.',
      'A bard is writing a very short song about this.',
      'Your army has been reassigned to fertilizer duty.',
    ],
    soft: [
      'Ran away with dignity. Mostly.',
      'Tactical retreat: the fancy name for running.',
      'No harm done. Well, some harm. Fine, a lot of harm.',
      'It wins this round. Rematch later?',
      'Live to fight another day. Preferably a better one.',
    ],
    runWin: [
      'Legends will be sung. Badly, by goblins, but sung.',
      'The land is yours. Please wipe your boots.',
      'Somewhere in a forest, somebody is already sewing a flag.',
      'The land is free of the Demon Emperor. Apart from you.',
      'First decree: snacks for the whole Warband. Second decree: more doom.',
      'Bards will exaggerate this for centuries.',
      'Even the goblin across the street is impressed. He will never admit it.',
      'The demons will be talking about you in therapy.',
    ],
    runLoss: [
      "You'll get 'em next time, champ.",
      "The goblin across the street could've beaten that. He's insufferable now.",
      'Your camp has been converted into a very nice ruin.',
      'Look on the bright side: the enemy needed the exercise.',
      "It's not losing, it's an advanced retreat with no survivors.",
      "The bards are already rhyming 'defeat' with 'complete'.",
    ],
  };
  const lastQ = {};
  // lost with fieldable units held back and room on the team for them: greed of biblical proportions ({u}: those units)
  const GREED = [
    'And lo, {u} sat in thy hand while thy camp burned. Verily, this was greed.',
    'Thou shalt not hoard {u}. It was right there in the commandments. Probably.',
    'Seven deadly sins, and you went with greed. {u} watched the whole thing from your pocket.',
    'Moses parted the Red Sea. You could not part with {u}.',
    'It is easier for a camel to pass through the eye of a needle than for {u} to see a battlefield under you.',
    'The Book of Roguewar, chapter 1: and the general kept {u} for himself, and the camp was no more.',
    'Even Midas would have spent {u}. Biblical levels of greed, champ.',
    'Forty days and forty nights {u} waited in reserve. The flood came anyway.',
    'Blessed are the generous, for they deploy {u}. You are not blessed.',
    '{u}, saved for a rainy day. Behold: it rained.',
  ];
  // lost with a spell that was never cast ({s}: those spells; that: 'that ' before a single one). User, 30 Dec: "When losing with spells to use, say something similar ... like 'I see that (spell name) glistening in your possession'"
  const HOARD = [
    'I see {that}{s} glistening in your possession.',
    '{s}: still sealed, still shiny, still not helping.',
    'Good news: {s} came through the battle without a scratch.',
    'You do know {s} can be cast during the fight, right?',
    'Somewhere, a wizard weeps for {s}.',
    'Saving {s} for a special occasion? That was it.',
    'Your enemies would like to thank you for not using {s}.',
    'The scribes list {s} among the survivors.',
    '{s} would have looked lovely on that battlefield.',
    'A mint-condition {s}. Collectors will be thrilled.',
  ];
  const listOf = (names) => (names.length === 1 ? names[0] : names.length === 2 ? `${names[0]} and ${names[1]}` : `${names[0]}, ${names[1]} and ${names.length - 2} more`);
  G.hoardQuip = (names) => { const one = names.length === 1, L = one ? HOARD : HOARD.slice(0, -1); return L[(Math.random() * L.length) | 0].replace('{that}', one ? 'that ' : '').replace('{s}', listOf(names)); };
  // what a lost battle has to say of what was held back: units, spells, or (both) one of the two
  G.heldQuip = (units, spells) => { const u = units && units.length, s = spells && spells.length; return u && (!s || Math.random() < 0.5) ? G.greedQuip(units) : s ? G.hoardQuip(spells) : null; };
  G.greedQuip = (names) => { const u = names.length === 1 ? names[0] : names.length === 2 ? `${names[0]} and ${names[1]}` : `${names[0]}, ${names[1]} and ${names.length - 2} more`;
    return GREED[(Math.random() * GREED.length) | 0].replace('{u}', u); };
  G.quip = (pool) => { const P = G.QUIPS[pool] || G.QUIPS.win; let i = (Math.random() * P.length) | 0; if (P.length > 1 && i === lastQ[pool]) i = (i + 1) % P.length; lastQ[pool] = i; return P[i]; };

  // ---------- run tallies ----------
  const stats = () => { const s = RN.s; s.stats = s.stats || { wins: 0, kills: 0 }; for (const k of ['time', 'gold', 'lost', 'dmg', 'battles']) if (s.stats[k] == null) s.stats[k] = 0; return s.stats; };
  let seen = null; // { seed, money }: gold earned is every rise in the purse while the run is on
  G.runTrack = (dt) => {
    const s = RN.s; if (!s || !s.started || s.over) { seen = null; return; }
    const st = stats();
    if (!(G.scene && G.scene.isTitle)) st.time += dt;
    if (!seen || seen.seed !== s.seed) { seen = { seed: s.seed, money: s.money || 0 }; return; }
    const m = s.money || 0; if (m > seen.money) st.gold += m - seen.money; seen.money = m;
  };
  // after every battle: each of our cards' damage dealt / taken / healing, summons counting for their summoner
  G.runTally = (B, won, kind) => {
    const s = RN.s; if (!s || !B) return; const st = stats(), d0 = st.dmg; s.mvp = s.mvp || {};
    st.battles++;
    let rows = []; try { rows = B.statRows ? B.statRows() : []; } catch (e) { rows = []; }
    for (const r of rows) {
      if (r.team !== 0) continue;
      if (r.spell) { st.dmg += r.dmg || 0; continue; }
      st.dmg += r.dmg || 0;
      let uid = r.card && r.card.uid, id = r.id, tier = r.tier || 1;
      if (r.summoned || !r.card) { const k = String(r.key || '').split(':')[1] || ''; uid = k.replace(/~+$/, ''); const own = (s.hand || []).find((c) => c.uid === uid); if (!own && !s.mvp[uid]) continue; if (own) { id = own.id; tier = own.tier || 1; } else { id = s.mvp[uid].id; tier = s.mvp[uid].tier; } }
      if (!uid || !G.UNITS[id]) continue;
      const m = s.mvp[uid] || (s.mvp[uid] = { id, tier, dmg: 0, tank: 0, heal: 0, n: 0 });
      if (!r.summoned) { m.id = id; m.tier = Math.max(m.tier || 1, tier); m.n++; }
      m.dmg += r.dmg || 0; m.tank += r.tank || 0; m.heal += r.heal || 0;
      // and per world, so the early favourite still gets its due once the late carries take over the board
      const wi = Math.max(0, Math.min(2, Math.floor((s.stage || 0) / 3))); s.mvpW = s.mvpW || [{}, {}, {}];
      const mw = s.mvpW[wi][uid] || (s.mvpW[wi][uid] = { id, tier, dmg: 0, tank: 0, heal: 0, n: 0 });
      if (!r.summoned) { mw.id = id; mw.tier = Math.max(mw.tier || 1, tier); mw.n++; }
      mw.dmg += r.dmg || 0; mw.tank += r.tank || 0; mw.heal += r.heal || 0;
    }
    st.lost += B.units.filter((u) => u.team === 0 && !u.summoned && !u.alive).length;
    st.big = Math.max(st.big || 0, st.dmg - d0); // the most damage in one battle (js/records.js)
    if (won && kind === 'boss' && (s.stage || 0) % 3 === 2 && s.stage < 8) freeze(s, Math.floor(s.stage / 3), true); // the world is won: its MVP is settled
  };
  // the run's most valuable card: damage dealt + damage tanked (healing breaks ties)
  const bestOf = (tab) => { let best = null; for (const [uid, m] of Object.entries(tab || {})) { if (!G.UNITS[m.id]) continue; const sc = (m.dmg || 0) + (m.tank || 0) + (m.heal || 0) * 0.01; if (!best || sc > best.score) best = { uid, ...m, score: sc }; } return best; };
  G.runMVP = (s = RN.s) => (s && s.mvp ? bestOf(s.mvp) : null);
  // one MVP per world (they can be three different cards, or the same one three times); null for a world with no tally
  // A world's MVP is a snapshot, taken when the world's last boss falls: the card as it was then, in the tier it had. Evolved later, sold
  // or merged away, it stays the MVP of that world just so. (now: at that very moment the hand knows its tier best, even if it sat the boss
  // fight out. A run from before snapshots: the tally of the world, which nothing has touched since.) The world you are in is still open.
  const freeze = (s, w, now) => { const S = s.mvpSnap || (s.mvpSnap = {}); if (S[w]) return S[w]; const m = s.mvpW && s.mvpW[w] ? bestOf(s.mvpW[w]) : null; if (!m) return null;
    const own = now && (s.hand || []).find((c) => c.uid === m.uid); if (own && G.UNITS[own.id]) { m.id = own.id; m.tier = own.tier || 1; } return (S[w] = m); };
  G.runMVPs = (s = RN.s) => [0, 1, 2].map((w) => (!s || !s.mvpW ? null : s.mvpSnap && s.mvpSnap[w] ? s.mvpSnap[w] : w < Math.floor((s.stage || 0) / 3) ? freeze(s, w) : s.mvpW[w] ? bestOf(s.mvpW[w]) : null));
  const fmtN = (v) => Math.round(v).toLocaleString('en-US');
  const fmtT = (sec) => { sec = Math.round(sec || 0); const h = (sec / 3600) | 0, m = ((sec % 3600) / 60) | 0, s2 = sec % 60; return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m ${String(s2).padStart(2, '0')}s`; };
  G.fmtRunTime = fmtT;

  // ---------- shared drawing bits ----------
  function rays(c, cx, cy, r, t, col = '255,210,58') {
    c.save(); c.translate(cx, cy); c.rotate(t * 0.35);
    const g = c.createRadialGradient(0, 0, 4, 0, 0, r); g.addColorStop(0, `rgba(${col},0.55)`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, a, a + Math.PI / 18); c.closePath(); c.fill(); }
    const g2 = c.createRadialGradient(0, 0, 2, 0, 0, r * 0.6); g2.addColorStop(0, `rgba(${col},0.35)`); g2.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g2; c.beginPath(); c.arc(0, 0, r * 0.6, 0, 7); c.fill();
    c.restore();
  }
  G.rays = rays;
  function confetti(c, t, t0, n = 70) {
    const cols = ['#ffd23a', '#ff6a3a', '#3d8bff', '#4cc05a', '#ff7ad8', '#ffffff'], age = t - t0;
    for (let i = 0; i < n; i++) {
      const sx = ((i * 137.5) % 100) / 100 * G.W, sp = 40 + (i * 29) % 50, y = -10 + age * sp - ((i * 53) % 120);
      if (y < -10 || y > G.H + 10) continue;
      const x = sx + Math.sin(age * 2 + i) * 14, w = 2 + (i % 3), flip = Math.abs(Math.cos(age * 5 + i));
      c.fillStyle = cols[i % cols.length]; c.fillRect(x | 0, y | 0, w, Math.max(1, Math.round(4 * flip)));
    }
  }
  // text that shrinks to fit the room it has (long unit names at the screen's edge)
  function fitTxt(c, s, x, y, col, size, maxW, align = 'left', bold = true) {
    let sz = size; for (; sz > 8; sz -= 0.5) { c.font = `700 ${sz}px ${G.FONT}`; if (c.measureText(s).width <= maxW) break; }
    G.txt(c, s, x, y, col, sz, align, bold);
  }
  // what an end screen settles: the run's figures against the save's records (js/records.js), written down once and kept in the run
  const settle = (s, how) => { if (!G.Records || !s.stats) return null; const had = !!s.closed, cl = G.Records.close(s, how); if (cl && !had) RN.save(); return cl; };
  function mvpCard(m) { return { id: m.id, kind: 'unit', tier: m.tier || 1, uid: 'mvp_' + m.uid }; }
  function mvpName(m) { const d = G.UNITS[m.id]; return d ? (G.unitName ? G.unitName(d, m.tier || 1) : d.name) : '?'; }

  // ---------- the fallen camp (a lost run) ----------
  G.drawRunLoss = (c, t, sc, why) => {
    const s = RN.s || {}, st = s.stats || {};
    if (!sc.init) { sc.init = true; sc.t0 = t; s.over = true; sc.quip = sc.quip || (G.lastGreed || G.lastHoard ? G.heldQuip(G.lastGreed, G.lastHoard) : /so did every last one of yours/.test(why || '') && G.DRAW_LINE ? G.DRAW_LINE : G.quip('runLoss')); G.lastGreed = G.lastHoard = null; sc.mvp = G.runMVP(); sc.worlds = G.runMVPs().slice(0, Math.floor((s.stage || 0) / 3) + 1); sc.rec = settle(s, 'lost'); sc.news = G.Records ? G.Records.news(sc.rec).length : 0; G.Sfx.play('lose'); }
    const W = G.W, cx = W / 2;
    G.txt(c, 'YOUR CAMP HAS FALLEN', cx, 44, '#ff4a4a', 28, 'center', true, true);
    const B = G.bodyPx('body', 12); G.txt(c, why || '', cx, 72, '#e8d0d0', G.fitPx(c, why || '', W - 40, B), 'center');
    const stg = G.BIOMES[s.stage || 0];
    G.txt(c, `Reached ${stg ? stg.stage : '?'}${G.Challenge.now() ? ` under ${G.Challenge.now().name}` : ''} · ${st.wins || 0} battle${st.wins === 1 ? '' : 's'} won · ${fmtT(st.time)} in the field`, cx, 92, '#fff', B, 'center');
    const qb = G.flavorText(c, `"${sc.quip}"`, cx, 112, W - 60, { size: 11, col: '#ffcf8a', lines: 2 });
    // on the left the best of the run (once a world is won: the MVP of each world, as it was then), on the right the figures beside the save's records
    const m = sc.mvp, R = sc.rec, y = Math.max(136, Math.round(qb + 10)), half = Math.min(340, W / 2 - 12), RX = cx + 8, RW = half - 8, LX = cx - half, LW = half - (R ? 14 : -half), many = sc.worlds.length > 1 && sc.worlds.filter(Boolean).length > 1, a = Math.min(1, (t - sc.t0 - 0.4) / 0.5);
    if (a > 0) { c.globalAlpha = a;
      if (many) { const n = sc.worlds.length, col = LW / n, cw = Math.min(70, Math.round(col - 14)), ch = Math.round(cw * 1.39), nt = G.bodyPx('note', 10); sc.worlds.forEach((q, i) => { const x = Math.round(LX + col * i + (col - cw) / 2), mx = x + cw / 2, y1 = y + 12; G.txt(c, i < n - 1 ? `World ${i + 1}` : `World ${i + 1} so far`, mx, y - 3, '#ffd23a', G.fitPx(c, `World ${i + 1} so far`, col - 4, nt), 'center', true);
          if (!q) { fitTxt(c, 'Nobody stood out', mx, y1 + ch / 2, '#c8c0d0', nt, col - 6, 'center', false); return; } rays(c, mx, y1 + ch / 2, cw * 0.82, t + i, '255,140,90'); G.drawCard(c, mvpCard(q), x, y1, cw, ch, { time: t }); G.hit(x, y1, cw, ch, { info: mvpCard(q) });
          fitTxt(c, mvpName(q), mx, y1 + ch + 10, '#fff', nt, col - 4, 'center'); fitTxt(c, q.dmg >= q.tank ? `${fmtN(q.dmg)} damage` : `${fmtN(q.tank)} tanked`, mx, y1 + ch + 23, q.dmg >= q.tank ? '#ffb0a0' : '#a8c8ff', nt, col - 4, 'center', false); }); }
      else if (m) { const cw = 84, ch = 117, x = R ? LX : cx - 150, tx = x + cw + 16, tw = R ? cx - 10 - tx : W - tx - 10; rays(c, x + cw / 2, y + ch / 2, 78, t, '255,140,90'); G.drawCard(c, mvpCard(m), x, y, cw, ch, { time: t }); G.hit(x, y, cw, ch, { info: mvpCard(m) });
        G.txt(c, 'MVP OF THE RUN', tx, y + 10, '#ffd23a', G.fitPx(c, 'MVP OF THE RUN', tw, 14, true), 'left', true, true); fitTxt(c, mvpName(m), tx, y + 31, '#fff', 15, tw);
        for (const [i, s2, k2] of [[0, `Damage dealt  ${fmtN(m.dmg)}`, '#ffb0a0'], [1, `Damage tanked  ${fmtN(m.tank)}`, '#a8c8ff'], [2, `Fought in ${m.n || 0} battle${m.n === 1 ? '' : 's'}`, '#c8c0d0']]) G.txt(c, s2, tx, y + 52 + i * 16, k2, G.fitPx(c, s2, tw, B), 'left');
        G.prose(c, 'It fought to the last. The rest of them... less so.', tx, y + 101, tw, { col: '#b0a6bc', h: 38 }); }
      else G.txt(c, 'No one stood out. No one stood up, either.', R ? LX + LW / 2 : cx, y + 56, '#b0a6bc', G.fitPx(c, 'No one stood out. No one stood up, either.', LW, B), 'center');
      if (R) G.Records.lossPanel(c, R, RX, y - 8, RW, 138, t);
      if (sc.news && !sc.rang && t - sc.t0 > 0.9) { sc.rang = true; G.Sfx.play('tierup'); }
      c.globalAlpha = 1; }
    G.button(c, 'Try again', cx - 70, Math.max(288, y + 140), 140, 32, '#c0402a', () => { RN.clear(); G.go(G.TitleScene()); }, { size: 14 });
  };

  // ---------- a stage cleared ----------
  // Your warband stands at the edge of the next land (js/backs.js), a banner over it says what is won, and three plates what comes of it:
  // the bigger team, the boss's hoard (only when a Prismatic gem lies in it), the stage ahead. o: { st0, old, next, prism, go }
  const ribbon = (c, cx, y, w, h, col) => { // a banner of cloth: its ends folded behind and cut to a swallowtail, a gold thread along both edges
    const [hi, md, lo, dk] = col, X = Math.round(cx - w / 2), T = Math.round(h * 0.78), d = Math.round(h * 0.2), r = (a, b, e, f, k) => { c.fillStyle = k; c.fillRect(Math.round(a), Math.round(b), Math.round(e), Math.round(f)); };
    for (const s of [-1, 1]) { const x0 = s < 0 ? X - T + 10 : X + w - 10, n = Math.floor(h / 2); for (let i = 0; i < n * 2; i++) { const cut = Math.round((1 - Math.abs(i + 0.5 - n) / n) * h * 0.36), a = s < 0 ? x0 + cut : x0, b = T - cut; r(a - 1, y + d + i, b + 2, 1, '#140a0c'); r(a, y + d + i, b, 1, i < 1 || i > n * 2 - 2 ? '#140a0c' : i === 3 || i === n * 2 - 4 ? '#c8922c' : i < h * 0.3 ? lo : dk); }
      for (let i = 0; i < d; i++) r(s < 0 ? X + i * (10 / d) : X + w - 10, y + h + i, s < 0 ? 10 - i * (10 / d) : 10 - i * (10 / d), 1, '#1c080a'); }
    r(X - 1, y - 1, w + 2, h + 2, '#140a0c'); r(X, y, w, h, md); r(X, y, w, Math.max(2, h * 0.16), hi); r(X, y + h * 0.8, w, h * 0.2, lo); r(X, y + 3, w, 1, '#ffd86a'); r(X, y + h - 4, w, 1, '#c8922c'); };
  const plate = (c, x, y, w, h, title, k) => { G.panel(c, x, y, w, h, '#241a30', '#0f0a14', '#c9a050'); const hh = Math.round(22 * k); c.fillStyle = 'rgba(255,210,58,0.13)'; c.fillRect(x + 4, y + 4, w - 8, hh); c.fillStyle = 'rgba(255,210,58,0.45)'; c.fillRect(x + 4, y + 4 + hh, w - 8, 1); G.txt(c, title, x + w / 2, y + 5 + hh / 2, '#ffd23a', G.fitPx(c, title, w - 16, G.bodyPx('head', 14 * k), true), 'center', true, true); return y + 5 + hh; };
  // who stands there: the cards you own, the biggest at the back, each kind once and the many-headed ones as a small group
  function muster(W, H, k, top) {
    const cards = (RN.s.hand || []).filter((q) => q.kind !== 'spell' && G.UNITS[q.id]).sort(G.Pet ? G.Pet.first : () => 0).slice(0, 16), F = []; // (dogs first: they want to be petted, js/pet.js)
    for (const q of cards) { const D = G.UNITS[q.id], key = D.sprite, T = q.tier || 1; let f = null; try { f = G.Art.sprite(key, T).walk[0]; } catch (e) { continue; } if (!f || !f.c) continue; F.push({ key, T, D, w: f.c.width, h: f.ay || f.c.height, f, n: Math.min(3, (G.tierStats ? G.tierStats(D, T).count : D.count) || 1), ph: F.length * 0.37 % 1 }); }
    F.sort((a, b) => b.h - a.h); const out = [], total = F.reduce((a, q) => a + q.n, 0); let room = Math.max(F.length, Math.min(total, Math.round(W / 34))) - F.length;
    if (G.Pet) room = G.Pet.packs(F, room);
    const side = [[], []]; let sum = [0, 0]; for (const q of F) { const m = q.m || 1 + Math.min(room, q.n - 1); if (!q.m) room -= m - 1; const s = sum[0] <= sum[1] ? 0 : 1; for (let i = 0; i < m; i++) { side[s].push(Object.assign({}, q, { ph: (q.ph + i * 0.29) % 1 })); sum[s] += Math.min(60, q.w * 0.62); } }
    // two wings, one each side of the road: tall ones behind, small ones before, spread over the width there is
    const mid = 104 * k, y0 = H * 0.78, y1 = H * 0.955; for (const s of [0, 1]) { const L = side[s], n = L.length, back = L.slice(0, Math.floor(n / 2)), front = L.slice(Math.floor(n / 2)); [[back, y0, mid * 0.62], [front, y1, mid]].forEach(([R, y, gap], row) => { const wd = W / 2 - gap - 22, m = R.length; R.forEach((q, i) => { const u = (i + 0.5) / m, x = gap + u * wd, z = (i % 2) * 7 * k; out.push(Object.assign(q, { x: W / 2 + (s ? x : -x), y: Math.min(y1, Math.max(y - z - (row ? 0 : (1 - u) * 6), top + Math.min(96 * k, q.h) * 0.94)), sx: s ? -1 : 1, way: 'se' })); }); }); }
    return out.sort((a, b) => a.y - b.y); }
  function stand(c, q, t, k, dark = 0) { // (dark 0..1: an angel's wings go black, the story's end)
    const E = G.Eight, L = E && E.lives(q.key), fly = q.D.fly && !(L && L.hover), hop = Math.max(0, Math.sin((t * 0.9 + q.ph * 3) * Math.PI)) > 0.55 ? Math.abs(Math.sin(t * 7 + q.ph * 9)) : 0; let e = null;
    if (E && E.has(q.key)) { const a = t * 1.15 + q.ph, w = Math.round(Math.cos(a * 6.283) * 4) / 4, p = fly ? { fly: 1, W: w, D: Math.abs(w) > 0.9 ? 0 : Math.sin(a * 6.283) > 0 ? 1 : -1, L: 0, unarmed: false } : { idle: 1, ii: Math.floor(((t / ((L && L.loop) || 3) + q.ph) % 1) * ((L && L.idle) || 1)), in: L && L.idle, unarmed: false }; if (!L) p.ii = 0; e = E.frame(q.key, q.T, q.way, p, t || 1); if (e && G.Alone && G.Alone[q.key]) e = G.Alone[q.key](e); /* (with what in a battle is drawn apart from him: js/units/khan.js) */ if (e) q.last = e; else e = q.last; if (dark > 0 && q.D.race === 'Angels') { const b = E.frame(q.key, q.T, q.way, Object.assign({}, p, { var: 'fallen' }), t || 1); if (b) q.black = b; } }
    if (!e) { if (E && E.has(q.key)) return; e = q.f; } if (!q.in) q.in = t; const al = Math.min(1, (t - q.in) / 0.35), up = fly ? 16 + Math.sin(t * 2 + q.ph * 6) * 2 : (q.D.structure ? 0 : hop * 5), z = Math.min(1, 96 * k / Math.max(1, q.h)), x = Math.round(q.x), y = Math.round(q.y);
    c.globalAlpha = 0.34 * al; c.fillStyle = '#0a0610'; const sw = Math.max(5, Math.min(30, q.w * 0.3 * z)); c.beginPath(); c.ellipse(x, y, sw, sw * 0.3, 0, 0, 7); c.fill(); c.globalAlpha = al;
    c.save(); c.translate(x, y - Math.round(up)); c.scale(q.sx * z, z); const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = z < 1; c.drawImage(e.c, -e.ax, -e.ay); if (dark > 0.01 && q.black) { c.globalAlpha = al * dark; c.drawImage(q.black.c, -q.black.ax, -q.black.ay); c.globalAlpha = al; } c.imageSmoothingEnabled = sm; c.restore(); c.globalAlpha = 1; q.put = { e, x, y: y - Math.round(up), sx: q.sx * z, z, al }; } // (put: the picture and just where it was drawn, hop and all, for whatever is laid over it)
  G.Warband = { muster, stand }; // (the story's ending has them too: js/story.js)
  G.stageClearPage = (o) => {
    const s = RN.s, st = s.stats || {}, B = G.BIOMES, nb = B[o.st0 + 1], newWorld = (o.st0 + 1) % 3 === 0; let t0 = null, men = null, at = '';
    const facts = [st.wins ? `${st.wins} battle${st.wins === 1 ? '' : 's'} won` : null, st.kills ? `${fmtN(st.kills)} enemies slain` : null, st.time > 59 ? `${fmtT(st.time)} in the field` : null].filter(Boolean).join('  ·  ');
    return (c, t) => {
      if (t0 == null) t0 = t; const W = G.W, H = G.H, cx = Math.round(W / 2), k = Math.max(0.9, Math.min(1.35, W / 720, H / 360)), a = t - t0, ease = (d, l = 0.45) => { const u = Math.max(0, Math.min(1, (a - d) / l)); return 1 - (1 - u) ** 3; };
      const tale = G.Story ? G.Story.line(o.st0) : '', rh = Math.round(52 * k), F = G.fitPx(c, facts || ' ', W - 60, G.bodyPx('body', 13 * k)), T = G.fitPx(c, tale || ' ', W - 60, G.bodyPx('body', 13 * k)), fy = Math.round(9 * k) + rh + 6 * k, ty0 = Math.round(facts ? fy + F * 1.45 + 3 * k : fy), ph = Math.round(118 * k), py = Math.round(Math.max(98 * k, Math.min(H * 0.29, 150), tale ? ty0 + T * 1.45 + 5 * k : 0));
      G.ShopBack.vista(c, o.st0 + 1, t, 0.62); c.fillStyle = 'rgba(12,6,18,0.22)'; c.fillRect(0, 0, W, H); if (at !== W + 'x' + H) { at = W + 'x' + H; men = muster(W, H, k, py + ph); }
      for (const q of men) (G.Pet && G.Pet.stand(c, q, t, k)) || stand(c, q, t, k); if (G.Pet) G.Pet.hits(c, t, men); // (tap a dog to pet it: js/pet.js)
      { const cols = ['#ffd23a', '#ff6a3a', '#3d8bff', '#4cc05a', '#ff7ad8', '#ffffff']; for (let i = 0, n = Math.round(W * H / 5200); i < n; i++) { const y = ((a * (26 + (i * 29) % 34) + (i * 97) % (H + 40)) % (H + 40)) - 20, x = ((i * 137.5) % W) + Math.sin(a * 2 + i) * 12; if (a * 60 < y) continue; c.fillStyle = cols[i % 6]; c.fillRect(x | 0, y | 0, 2 + (i % 2), Math.max(1, Math.round(4 * Math.abs(Math.cos(a * 4 + i))))); } }
      // the banner
      const title = `Stage ${B[o.st0].stage} conquered!`, rw = Math.min(W - 150, 470 * k), ry = Math.round(9 * k - (1 - ease(0)) * 80); ribbon(c, cx, ry, Math.round(rw), rh, ['#c8443a', '#a83028', '#7e2020', '#5a1518']);
      G.txt(c, title, cx, ry + rh / 2 - 2 * k, '#fff2c0', G.fitPx(c, title, rw - 34, G.bodyPx('head', 32 * k), true, 14), 'center', true, true);
      if (facts) { c.globalAlpha = ease(0.25); c.font = `700 ${F}px ${G.FONT}`; const fw = c.measureText(facts).width + 28; c.fillStyle = 'rgba(14,8,18,0.72)'; c.fillRect(Math.round(cx - fw / 2), Math.round(fy), Math.round(fw), Math.round(F * 1.45)); G.txt(c, facts, cx, Math.round(fy + F * 0.75), '#ffe9b8', F, 'center'); c.globalAlpha = 1; }
      if (tale) { const y = ty0; c.globalAlpha = ease(0.6); c.font = `700 ${T}px ${G.FONT}`; const tw = c.measureText(tale).width + 28; c.fillStyle = 'rgba(14,8,18,0.72)'; c.fillRect(Math.round(cx - tw / 2), y, Math.round(tw), Math.round(T * 1.45)); G.txt(c, tale, cx, Math.round(y + T * 0.75), '#ffffff', T, 'center'); c.globalAlpha = 1; } // the march so far (js/story.js)
      // the plates
      const gap = 12 * k, pw = Math.round(o.prism ? Math.min(190 * k, (W - 28 - gap * 2) / 3.25) : 232 * k), mw = o.prism ? Math.round(pw * 1.25) : 0, full = pw * 2 + gap * (o.prism ? 2 : 6) + mw, lx = Math.round(cx - full / 2), rx = Math.round(cx + full / 2 - pw), big = G.bodyPx('head', 20 * k), body = G.bodyPx('body', 13 * k);
      const show = (d, fn) => { const e = ease(d); if (e <= 0) return; c.save(); c.globalAlpha = e; c.translate(0, Math.round((1 - e) * 14)); fn(); c.restore(); };
      show(0.3, () => { const y = plate(c, lx, py, pw, ph, 'Team size', k), my = (y + py + ph) / 2, m = lx + pw / 2, bz = 43 * k; /* (before and after: two standards of one size) */ for (const [q, n, sw] of [[-0.26, o.old, 0], [0.26, o.next, Math.sin(t * 1.8)]]) G.drawTeamBanner(c, m + pw * q, my - bz * 0.66, bz, n, { col: 'blue', big: true, sway: sw }); G.txt(c, '→', m, my + 1, '#ffd23a', G.bodyPx('head', 24 * k), 'center', true); G.hit(lx, py, pw, ph, { info: G.TEAM_TIP ? { status: G.TEAM_TIP } : undefined }); });
      if (o.prism) show(0.5, () => { const x = lx + pw + gap, y = plate(c, x, py, mw, ph, "The boss's hoard", k), gs = Math.round(46 * k), gx = x + 12 * k, gy = Math.round((y + py + ph) / 2 - gs / 2 + Math.sin(t * 2.4) * 1.5), tx = gx + gs + 10 * k, tw = x + mw - 10 - tx, nm = 'Prismatic Gem', nz = G.fitPx(c, nm, tw, G.bodyPx('head', 15 * k), true), f = G.proseFit(c, 'It evolves a unit of any rarity.', tw, { size: body, h: ph - 30 * k - nz * 1.5 }), h = nz * 1.45 + f.h, ty = Math.round((y + py + ph) / 2 - h / 2);
        c.save(); c.beginPath(); c.rect(x + 7 * k, y + 1, mw - 14 * k, py + ph - y - 8 * k); c.clip(); rays(c, gx + gs / 2, gy + gs / 2, gs * 0.95, t, '220,170,255'); c.restore(); G.drawGem(c, 'prismatic', gx, gy, gs, t); G.txt(c, nm, tx, ty + nz * 0.55, '#ecdcff', nz, 'left', true, true); G.prose(c, '', tx, ty + nz * 1.45 + f.lh / 2, 0, { fit: f, col: '#f0e8f8' }); G.hit(x, py, mw, ph, { info: { item: { type: 'gem', rarity: 'prismatic' } } }); });
      show(0.7, () => { const y = plate(c, rx, py, pw, ph, 'Next stage', k), m = rx + pw / 2, nz = G.fitPx(c, nb.name, pw - 18, big, true), sz = G.bodyPx('head', 26 * k), sub = newWorld ? `World ${Math.floor((o.st0 + 1) / 3) + 1} begins` : null, h = sz * 1.1 + nz * 1.3 + (sub ? body * 1.2 : 0); let ty = (y + py + ph - 5 * k) / 2 - h / 2; G.txt(c, nb.stage, m, Math.round(ty + sz * 0.55), '#ffffff', sz, 'center', true, true); ty += sz * 1.1; G.txt(c, nb.name, m, Math.round(ty + nz * 0.65), '#8fe0ff', nz, 'center', true, true); ty += nz * 1.3; if (sub) G.txt(c, sub, m, Math.round(ty + body * 0.65), '#ffcf8a', G.fitPx(c, sub, pw - 16, body), 'center'); });
      if (G.Pet) G.Pet.draw(c, t, men, py + ph);
      const bw = Math.round(190 * k), bh = Math.round(42 * k); G.button(c, 'March on', cx - Math.round(bw / 2), Math.round(H - bh - 14 * k), bw, bh, '#3d8b4a', o.go, { size: 20 * k });
    };
  };

  // ---------- the Hall of Fame (a won run) ----------
  // one line after another ticks up, a drumroll while the army's cards shuffle, then the MVP steps out of the light
  G.hallOfFame = () => {
    const s = RN.s || {}, st = s.stats || {}; s.over = true; const REC = settle(s, 'won');
    const rows = [
      ['Time in the field', st.time || 0, fmtT, 'fast'],
      ['Battles won', st.wins || 0, fmtN, 'wins'],
      ['Gold earned', st.gold || 0, (v) => '$' + fmtN(v), 'gold'],
      ['Enemies slain', st.kills || 0, fmtN, 'kills'],
      ['Units lost', st.lost || 0, fmtN],
      ['Damage dealt', st.dmg || 0, fmtN, 'dmg'],
      ...(st.pets > 0 ? [['Dogs petted', st.pets, fmtN, 'pets']] : []),
      ...(G.Challenge.now() ? [['Challenge won', 1, () => G.Challenge.now().name]] : []),
    ], RH = rows.length > 6 ? 20.5 : 24;
    const mvps = G.runMVPs(), quip = G.quip('runWin');
    const fmtK = (v) => { v = Math.round(v || 0); return v >= 10000 ? Math.round(v / 1000) + 'k' : v >= 1000 ? (v / 1000).toFixed(1) + 'k' : String(v); };
    const pool = Object.values(s.mvp || {}).filter((m) => G.UNITS[m.id]).sort((a, b) => b.dmg + b.tank - a.dmg - a.tank).slice(0, 8);
    const ROW = 0.7, T_ROWS = 1.2, T_DRUM = T_ROWS + rows.length * ROW + 0.5, DRUM = 2.0, T_REVEAL = T_DRUM + DRUM;
    let t0 = null, skip = 0, lastTick = -1, nextDrum = 0, revealed = 0;
    return { noEvolve: true,
      draw(c, tNow) {
        if (t0 == null) { t0 = tNow; G.Sfx.play('win'); }
        const t = tNow - t0 + skip, W = G.W, cx = W / 2;
        // tap anywhere to hurry it along (to the next beat; once revealed the button works as usual)
        if (t < T_REVEAL + 0.9) G.hit(0, 0, W, G.H, { click: () => { const beats = [T_ROWS, ...rows.map((_, i) => T_ROWS + (i + 1) * ROW), T_DRUM, T_REVEAL, T_REVEAL + 0.45, T_REVEAL + 0.9]; const nx = beats.find((b) => b > t + 0.01); if (nx != null) skip += nx - t; } });
        // title
        const drop = Math.min(1, t / 0.6), ty = 40 - (1 - drop) * 30;
        c.globalAlpha = drop; G.txt(c, 'HALL OF FAME', cx, ty, '#ffd23a', 34, 'center', true, true); c.globalAlpha = 1;
        if (t > 0.5) G.txt(c, G.FinalBoss ? G.FinalBoss.fallLine(s) : 'The Demon Emperor falls. Long live the Demon Emperor.', cx, 70, '#fff', 13, 'center'); // (the final boss the run drew: js/finalboss.js)
        // the review, line by line, numbers ticking up
        const lx = cx - 290, lw = 250;
        G.panel(c, lx - 10, 88, lw + 20, 30 + rows.length * RH, '#1c1424', '#0c070e', '#6a5a2a');
        G.txt(c, 'THE CAMPAIGN', lx + lw / 2, 102, '#c8a860', 11, 'center', true);
        rows.forEach(([label, v, fmt, rk], i) => {
          const ts = T_ROWS + i * ROW; if (t < ts) return;
          const k = Math.min(1, (t - ts) / (ROW * 0.8)), shown = i === 0 ? v * k : Math.round(v * k);
          if (lastTick !== i && k < 1) { lastTick = i; G.Sfx.play('cashTick', { i }); }
          const y = 122 + i * RH;
          G.txt(c, label, lx, y, '#e8dcc0', 13, 'left');
          G.txt(c, fmt(shown), lx + lw, y, k >= 1 ? '#ffd23a' : '#fff', 14, 'right', true);
          if (k >= 1 && REC && rk) { c.font = `700 14px ${G.FONT}`; const vw = c.measureText(fmt(v)).width; c.font = `700 13px ${G.FONT}`; const lb = c.measureText(label).width; G.Records.note(c, REC, rk, lx + lw - vw - 9, y + 0.5, 10, tNow, lw - vw - lb - 24); }
        });
        // the MVPs: one for each world, revealed left to right after a drumroll
        // (each world has a column of its own, and everything under its card is fitted into it: name in one or two lines, then damage, tanked, healed)
        const EX = Math.max(0, G.H - 360), ax0 = cx + 18, aw = Math.min(W - 10 - ax0, 380 + EX), gap = 10, colW = Math.floor((aw - gap * 2) / 3), mw = Math.min(68 + Math.round(EX * 0.3), colW - 4), mh = Math.round(mw * 1.39), my = 126, quipY = Math.max(288, my + mh + 74);
        const slotX = (i) => Math.round(ax0 + i * (colW + gap) + (colW - mw) / 2);
        if (t >= T_DRUM) {
          { let hs = 13; c.font = `700 ${hs}px ${G.FONT_H}`; const hw = c.measureText('And the MVPs of each world are...').width; if (hw > aw) hs *= aw / hw; G.txt(c, 'And the MVPs of each world are...', ax0 + aw / 2, 92, '#ffd23a', hs, 'center', true, true); }
          for (let i = 0; i < 3; i++) {
            const x = slotX(i), m = mvps[i], tr = T_REVEAL + i * 0.45;
            G.txt(c, `WORLD ${i + 1}`, x + mw / 2, my - 15, '#c8a860', 10, 'center', true); // (clear of a legendary card's crown)
            if (t < tr) { // drumroll: the army's cards flick past, slowing down
              if (i === 0 && t < T_REVEAL && t >= nextDrum) { nextDrum = t + 0.05 + 0.05 * ((t - T_DRUM) / DRUM); G.Sfx.play('thud', { vol: 0.35, pitch: 6 + Math.random() * 3 }); }
              const list = pool.length ? pool : mvps.filter(Boolean);
              if (list.length) { const sp = 14 - 10 * Math.min(1, (t - T_DRUM) / DRUM), k2 = (((t - T_DRUM) * sp) | 0) + i * 3, mm = list[k2 % list.length];
                c.globalAlpha = 0.85; G.drawCard(c, mvpCard(mm), x, my, mw, mh, { time: tNow }); c.globalAlpha = 1; }
              c.fillStyle = `rgba(20,12,16,${0.45 + 0.2 * Math.sin(t * 30 + i)})`; c.fillRect(x - 2, my - 2, mw + 4, mh + 4);
              G.txt(c, '?', x + mw / 2, my + mh / 2, '#ffd23a', 30, 'center', true, true);
            } else if (m) {
              if (!(revealed & (1 << i))) { revealed |= 1 << i; G.Sfx.play('tierup'); if (i === 2) G.Sfx.play('horn'); }
              const age = t - tr, pop = Math.min(1, age / 0.35), sc = 0.8 + 0.2 * pop + (pop < 1 ? Math.sin(pop * Math.PI) * 0.12 : 0);
              rays(c, x + mw / 2, my + mh / 2, 62, tNow + i);
              const w2 = mw * sc, h2 = mh * sc, x2 = x + (mw - w2) / 2, y2 = my + (mh - h2) / 2;
              G.drawCard(c, mvpCard(m), x2, y2, w2, h2, { time: tNow });
              G.hit(x2, y2, w2, h2, { info: mvpCard(m) });
              const mx = x + mw / 2; let yy = my + mh + 12; { const nm = mvpName(m), ws = G.words(nm); c.font = `700 10px ${G.FONT}`; let ln = [nm];
                if (c.measureText(nm).width > colW - 2 && ws.length > 1) { let k = 1, best = 1e9; for (let j = 1; j < ws.length; j++) { const w3 = Math.max(c.measureText(ws.slice(0, j).join(' ')).width, c.measureText(ws.slice(j).join(' ')).width); if (w3 < best) { best = w3; k = j; } } ln = [ws.slice(0, k).join(' '), ws.slice(k).join(' ')]; }
                for (const l of ln) { fitTxt(c, l, mx, yy, '#fff', ln.length > 1 ? 10 : 11.5, colW - 2, 'center'); yy += 11; } yy += 3; }
              for (const [v, lab, col] of [[m.dmg, 'damage', '#ffb0a0'], [m.tank, 'tanked', '#a8c8ff'], [m.heal, 'healed', '#9aff9a']]) if (v >= 1) { fitTxt(c, `${fmtK(v)} ${lab}`, mx, yy, col, 9, colW - 2, 'center', false); yy += 10.5; }
            } else fitTxt(c, 'Nobody stood out', x + mw / 2, my + mh / 2, '#c8c0d0', 9, colW - 2, 'center', false);
          }
        }
        if (t >= T_REVEAL) {
          confetti(c, tNow, t0 + T_REVEAL - skip);
          const qb = G.flavorText(c, `"${quip}"`, cx, quipY, W - 60, { size: 11, col: '#ffcf8a', lines: G.H - quipY > 76 ? 2 : 1 });
          if (t > T_REVEAL + 1.4) G.button(c, G.Story ? 'Continue' : 'New Run', cx - 70, Math.round(qb + 3), 140, 32, '#c0402a', () => { const home = () => { RN.clear(); G.go(G.TitleScene()); }; if (G.Story) G.go(G.Story.thanks(home)); else home(); }, { size: 14 }); // (a last word from the throne first: js/story.js)
        }
      },
      get phase() { const t = (G.time - (t0 || G.time)) + skip; return t < T_DRUM ? 'review' : t < T_REVEAL ? 'drumroll' : 'mvp'; },
      skipAll() { skip += 1e3; },
    };
  };
})();
