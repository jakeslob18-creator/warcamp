// ===== WARCAMP — the end of a run: run-long tallies, the MVP, the Hall of Fame (a won run) and the fallen-camp
// screen (a lost one), plus the quips on battle result boxes =====
// RN.s.stats: { wins, kills, time (s), gold (earned), lost (our units killed), dmg (dealt), battles }
// RN.s.mvp:   { [card uid]: { id, tier, dmg, tank, heal, n } }  (summons' work counts for the card that summoned them)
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
  G.runTally = (B, won) => {
    const s = RN.s; if (!s || !B) return; const st = stats(); s.mvp = s.mvp || {};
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
    }
    st.lost += B.units.filter((u) => u.team === 0 && !u.summoned && !u.alive).length;
  };
  // the run's most valuable card: damage dealt + damage tanked (healing breaks ties)
  G.runMVP = () => {
    const s = RN.s; if (!s || !s.mvp) return null; let best = null;
    for (const [uid, m] of Object.entries(s.mvp)) { if (!G.UNITS[m.id]) continue; const sc = (m.dmg || 0) + (m.tank || 0) + (m.heal || 0) * 0.01; if (!best || sc > best.score) best = { uid, ...m, score: sc }; }
    return best;
  };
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
  function mvpCard(m) { return { id: m.id, kind: 'unit', tier: m.tier || 1, uid: 'mvp_' + m.uid }; }
  function mvpName(m) { const d = G.UNITS[m.id]; return d ? (G.unitName ? G.unitName(d, m.tier || 1) : d.name) : '?'; }

  // ---------- the fallen camp (a lost run) ----------
  G.drawRunLoss = (c, t, sc, why) => {
    const s = RN.s || {}, st = s.stats || {};
    if (!sc.init) { sc.init = true; sc.t0 = t; s.over = true; sc.quip = /so did every last one of yours/.test(why || '') && G.DRAW_LINE ? G.DRAW_LINE : G.quip('runLoss'); sc.mvp = G.runMVP(); G.Sfx.play('lose'); }
    const W = G.W, cx = W / 2;
    G.txt(c, 'YOUR CAMP HAS FALLEN', cx, 44, '#ff4a4a', 28, 'center', true, true);
    G.txt(c, why || '', cx, 74, '#e8d0d0', 13, 'center');
    const stg = G.BIOMES[s.stage || 0];
    G.txt(c, `Reached ${stg ? stg.stage : '?'} · ${st.wins || 0} battle${st.wins === 1 ? '' : 's'} won · ${fmtT(st.time)} in the field`, cx, 93, '#fff', 12, 'center');
    G.flavorText(c, `"${sc.quip}"`, cx, 112, Math.min(560, W - 40), { size: 11, col: '#ffcf8a', lines: 1 });
    const m = sc.mvp;
    if (m) {
      const cw = 84, ch = 117, x = cx - 140, y = 132;
      const a = Math.min(1, (t - sc.t0 - 0.4) / 0.5); if (a > 0) {
        c.globalAlpha = a; rays(c, x + cw / 2, y + ch / 2, 78, t, '255,140,90');
        G.drawCard(c, mvpCard(m), x, y, cw, ch, { time: t });
        G.hit(x, y, cw, ch, { info: mvpCard(m) });
        G.txt(c, 'MVP OF THE RUN', x + cw + 18, y + 12, '#ffd23a', 14, 'left', true, true);
        fitTxt(c, mvpName(m), x + cw + 18, y + 34, '#fff', 15, W - (x + cw + 18) - 10);
        G.txt(c, `Damage dealt  ${fmtN(m.dmg)}`, x + cw + 18, y + 58, '#ffb0a0', 12, 'left');
        G.txt(c, `Damage tanked  ${fmtN(m.tank)}`, x + cw + 18, y + 76, '#a8c8ff', 12, 'left');
        G.txt(c, `Fought in ${m.n || 0} battle${m.n === 1 ? '' : 's'}`, x + cw + 18, y + 94, '#c8c0d0', 11, 'left');
        fitTxt(c, 'It fought to the last. The rest of them... less so.', x + cw + 18, y + 111, '#9a90a8', 10, W - (x + cw + 18) - 10, 'left', false);
        c.globalAlpha = 1; }
    } else G.txt(c, 'No one stood out. No one stood up, either.', cx, 190, '#9a90a8', 12, 'center');
    G.button(c, 'Try again', cx - 70, 286, 140, 32, '#c0402a', () => { RN.clear(); G.go(G.TitleScene()); }, { size: 14 });
  };

  // ---------- the Hall of Fame (a won run) ----------
  // one line after another ticks up, a drumroll while the army's cards shuffle, then the MVP steps out of the light
  G.hallOfFame = () => {
    const s = RN.s || {}, st = s.stats || {}; s.over = true;
    const rows = [
      ['Time in the field', st.time || 0, fmtT],
      ['Battles won', st.wins || 0, fmtN],
      ['Gold earned', st.gold || 0, (v) => '$' + fmtN(v)],
      ['Enemies slain', st.kills || 0, fmtN],
      ['Units lost', st.lost || 0, fmtN],
      ['Damage dealt', st.dmg || 0, fmtN],
    ];
    const mvp = G.runMVP(), quip = G.quip('runWin');
    const pool = Object.values(s.mvp || {}).filter((m) => G.UNITS[m.id]).sort((a, b) => b.dmg + b.tank - a.dmg - a.tank).slice(0, 8);
    const ROW = 0.7, T_ROWS = 1.2, T_DRUM = T_ROWS + rows.length * ROW + 0.5, DRUM = 2.0, T_REVEAL = T_DRUM + DRUM;
    let t0 = null, skip = 0, lastTick = -1, nextDrum = 0, revealed = false;
    return {
      draw(c, tNow) {
        if (t0 == null) { t0 = tNow; G.Sfx.play('win'); }
        const t = tNow - t0 + skip, W = G.W, cx = W / 2;
        // tap anywhere to hurry it along (to the next beat; once revealed the button works as usual)
        if (t < T_REVEAL) G.hit(0, 0, W, G.H, { click: () => { const beats = [T_ROWS, ...rows.map((_, i) => T_ROWS + (i + 1) * ROW), T_DRUM, T_REVEAL]; const nx = beats.find((b) => b > t + 0.01); if (nx != null) skip += nx - t; } });
        // title
        const drop = Math.min(1, t / 0.6), ty = 40 - (1 - drop) * 30;
        c.globalAlpha = drop; G.txt(c, 'HALL OF FAME', cx, ty, '#ffd23a', 34, 'center', true, true); c.globalAlpha = 1;
        if (t > 0.5) G.txt(c, 'The Demon Lord falls. The land is yours.', cx, 70, '#fff', 13, 'center');
        // the review, line by line, numbers ticking up
        const lx = cx - 290, lw = 250;
        G.panel(c, lx - 10, 88, lw + 20, 30 + rows.length * 24, '#1c1424', '#0c070e', '#6a5a2a');
        G.txt(c, 'THE CAMPAIGN', lx + lw / 2, 102, '#c8a860', 11, 'center', true);
        rows.forEach(([label, v, fmt], i) => {
          const ts = T_ROWS + i * ROW; if (t < ts) return;
          const k = Math.min(1, (t - ts) / (ROW * 0.8)), shown = i === 0 ? v * k : Math.round(v * k);
          if (lastTick !== i && k < 1) { lastTick = i; G.Sfx.play('cashTick', { i }); }
          const y = 122 + i * 24;
          G.txt(c, label, lx, y, '#e8dcc0', 13, 'left');
          G.txt(c, fmt(shown), lx + lw, y, k >= 1 ? '#ffd23a' : '#fff', 14, 'right', true);
        });
        // the MVP
        const mx = cx + 60, mw = 104, mh = 145, my = 112;
        if (t >= T_DRUM) {
          G.txt(c, 'And the MVP of the run is...', mx + mw / 2 + 40, 96, '#ffd23a', 13, 'center', true, true);
          if (t < T_REVEAL) { // drumroll: the army's cards flick past, slowing down
            if (t >= nextDrum) { nextDrum = t + 0.05 + 0.05 * ((t - T_DRUM) / DRUM); G.Sfx.play('thud', { vol: 0.35, pitch: 6 + Math.random() * 3 }); }
            const list = pool.length ? pool : (mvp ? [mvp] : []);
            if (list.length) { const sp = 14 - 10 * ((t - T_DRUM) / DRUM), i = ((t - T_DRUM) * sp) | 0, m = list[i % list.length];
              c.globalAlpha = 0.85; G.drawCard(c, mvpCard(m), mx, my, mw, mh, { time: tNow }); c.globalAlpha = 1; }
            const k = (t - T_DRUM) / DRUM; c.fillStyle = `rgba(20,12,16,${0.45 + 0.2 * Math.sin(t * 30)})`; c.fillRect(mx - 2, my - 2, mw + 4, mh + 4);
            G.txt(c, '?', mx + mw / 2, my + mh / 2, '#ffd23a', 40 + 8 * k, 'center', true, true);
          } else if (mvp) {
            if (!revealed) { revealed = true; G.Sfx.play('tierup'); G.Sfx.play('horn'); }
            const age = t - T_REVEAL, pop = Math.min(1, age / 0.35), sc = 0.8 + 0.2 * pop + (pop < 1 ? Math.sin(pop * Math.PI) * 0.12 : 0);
            rays(c, mx + mw / 2, my + mh / 2, 120, tNow);
            const w2 = mw * sc, h2 = mh * sc, x2 = mx + (mw - w2) / 2, y2 = my + (mh - h2) / 2;
            G.drawCard(c, mvpCard(mvp), x2, y2, w2, h2, { time: tNow });
            G.hit(x2, y2, w2, h2, { info: mvpCard(mvp) });
            const tx = mx + mw + 14;
            fitTxt(c, mvpName(mvp), tx, my + 14, '#fff', 15, W - tx - 8);
            G.txt(c, `Damage dealt  ${fmtN(mvp.dmg)}`, tx, my + 40, '#ffb0a0', 12, 'left');
            G.txt(c, `Damage tanked  ${fmtN(mvp.tank)}`, tx, my + 58, '#a8c8ff', 12, 'left');
            if (mvp.heal > 0) G.txt(c, `Healing  ${fmtN(mvp.heal)}`, tx, my + 76, '#9aff9a', 12, 'left');
            G.txt(c, `${mvp.n || 0} battle${mvp.n === 1 ? '' : 's'}`, tx, my + (mvp.heal > 0 ? 94 : 76), '#c8c0d0', 11, 'left');
          } else G.txt(c, 'Nobody. It was a team effort.', mx + mw / 2 + 40, my + mh / 2, '#c8c0d0', 13, 'center');
        }
        if (t >= T_REVEAL) {
          confetti(c, tNow, t0 + T_REVEAL - skip);
          G.flavorText(c, `"${quip}"`, cx, 284, Math.min(560, W - 40), { size: 11, col: '#ffcf8a', lines: 1 });
          if (t > T_REVEAL + 0.6) G.button(c, 'New Run', cx - 70, 304, 140, 32, '#c0402a', () => { RN.clear(); G.go(G.TitleScene()); }, { size: 14 });
        }
      },
      get phase() { const t = (G.time - (t0 || G.time)) + skip; return t < T_DRUM ? 'review' : t < T_REVEAL ? 'drumroll' : 'mvp'; },
      skipAll() { skip += 1e3; },
    };
  };
})();
