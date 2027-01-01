// ===== WARCAMP — personal records: the best a save has ever done, and the units that were its MVPs =====
// Every save (js/run.js, three of them) keeps records of its own, in localStorage beside its run. They are settled once, when a run ends:
//   R.close(run, 'won' | 'lost' | 'left', slot) -> { first, how, m: { [key]: [this run, the best before it or null, 1 if it beat it] } }
// and kept in the run (run.closed), so coming back to an end screen neither counts the run twice nor forgets what was new.
//   { runs, won, streak, bestStreak, sum: { dmg, kills, time, battles }, best: { [key]: { v, id?, tier?, stage } },
//     units: { [id]: { n: worlds it was the MVP of, t: { [tier]: how often }, dmg: the most it dealt in one of them } } }
//   G.Menu.records()        the records page (title screen)
//   R.lossPanel / R.note    what the end screens show of them (js/runend.js)
(() => {
  const RN = G.Run, KEY = 'warcamp_records_v1', MEM = {}, CACHE = {}, R = (G.Records = {});
  const keyOf = (k) => (k > 1 ? `${KEY}_${k}` : KEY), GOLD = '#ffd23a';
  const N = (v) => Math.round(v || 0).toLocaleString('en-US'), T = (v) => G.fmtRunTime(v), K = (v) => (v >= 1e6 ? (v / 1e6).toFixed(v >= 1e7 ? 0 : 1) + 'M' : v >= 1e5 ? Math.round(v / 1000) + 'k' : N(v));
  const blank = () => ({ v: 1, runs: 0, won: 0, streak: 0, bestStreak: 0, sum: { dmg: 0, kills: 0, time: 0, battles: 0 }, best: {}, units: {} });
  // (one object per save, read again only when the stored text has changed)
  R.read = (k = RN.slot) => { let raw = null; try { raw = localStorage.getItem(keyOf(k)); } catch (e) { /* kept for this visit only */ } if (raw == null) raw = MEM[k] || null; const C = CACHE[k]; if (C && C.raw === raw) return C.v;
    let v = blank(); if (raw) try { const d = JSON.parse(raw); v = Object.assign(v, d, { sum: Object.assign(v.sum, d.sum), best: d.best || {}, units: d.units || {} }); } catch (e) { /* unreadable: start over */ } CACHE[k] = { raw, v }; return v; };
  const write = (k, v) => { const raw = JSON.stringify(v); MEM[k] = raw; CACHE[k] = { raw, v }; try { localStorage.setItem(keyOf(k), raw); } catch (e) { /* no room or no storage: this visit still knows */ } };

  // the unit that did the most damage over the whole run
  const hitter = (s) => { let b = null; for (const m of Object.values(s.mvp || {})) if (G.UNITS[m.id] && m.dmg > 0 && (!b || m.dmg > b.dmg)) b = m; return b; };
  // low: less is better · of: null when this run has nothing to say about it
  const M = (R.list = [
    { k: 'dmg', name: 'Damage dealt', col: '#ffb0a0', of: (s) => s.stats.dmg || 0, fmt: N },
    { k: 'big', name: 'Damage in one battle', col: '#ffb0a0', of: (s) => (s.stats.big == null ? null : s.stats.big), fmt: N },
    { k: 'unit', name: 'Damage by one unit', col: '#ffb0a0', of: (s) => { const m = hitter(s); return m ? m.dmg : null; }, who: hitter, fmt: N },
    { k: 'kills', name: 'Enemies slain', of: (s) => s.stats.kills || 0, fmt: N },
    { k: 'wins', name: 'Battles won', of: (s) => s.stats.wins || 0, fmt: N },
    { k: 'gold', name: 'Gold earned', of: (s) => s.stats.gold || 0, fmt: (v) => '$' + N(v) },
    { k: 'far', name: 'Furthest reached', of: (s, how) => (how === 'won' ? 9 : s.stage || 0), fmt: (v) => (v >= 9 ? 'Victory' : (G.BIOMES[v] || { stage: '?' }).stage) },
    { k: 'fast', name: 'Fastest victory', low: true, of: (s, how) => (how === 'won' && s.stats.time > 0 ? s.stats.time : null), fmt: T },
    { k: 'pets', name: 'Dogs petted', of: (s) => s.stats.pets || null, fmt: N },
  ]);
  const beats = (m, v, prev) => prev == null || (m.low ? v < prev : v > prev);

  R.close = (s, how, k = RN.runSlot) => {
    if (!s || !s.stats) return null; if (s.closed) return s.closed; if (!s.stats.battles) return null; // (never got past the opening battle: not a run)
    const all = JSON.parse(JSON.stringify(R.read(k))), ch = s.challenge, b = ch ? ((all.chal || (all.chal = {}))[ch] || (all.chal[ch] = blank())) : all, out = { first: !b.runs, how, m: {} };
    for (const m of M) { const v = m.of(s, how); if (v == null) continue; const p = b.best[m.k], prev = p ? p.v : null, neu = (m.low || v > 0) && beats(m, v, prev);
      if (neu) { const w = m.who && m.who(s); b.best[m.k] = Object.assign({ v, stage: s.stage || 0 }, w ? { id: w.id, tier: w.tier || 1 } : null); } out.m[m.k] = [v, prev, neu ? 1 : 0]; }
    b.runs++; if (how === 'won') { b.won++; b.streak++; b.bestStreak = Math.max(b.bestStreak, b.streak); } else b.streak = 0;
    b.last = how; b.lostRow = how === 'lost' ? (b.lostRow || 0) + 1 : 0; // (how the last one ended, and how many were lost in a row: the prologue tells of it, js/story.js)
    for (const q of ['dmg', 'kills', 'time', 'battles']) b.sum[q] += s.stats[q] || 0;
    const list = G.runMVPs(s).filter(Boolean), one = list.length ? null : G.runMVP(s); if (one) list.push(one); // each world's MVP counts once
    for (const m of list) { const u = b.units[m.id] || (b.units[m.id] = { n: 0, t: {}, dmg: 0 }); u.n++; u.t[m.tier || 1] = (u.t[m.tier || 1] || 0) + 1; u.dmg = Math.max(u.dmg, Math.round(m.dmg || 0)); }
    write(k, all); if (ch && G.Challenge) G.Challenge.note(s, how); s.closed = out; return out; // (a run under a challenge is measured against those under the same one, and leaves the others alone: js/challenges.js)
  };
  // the units that were MVP most often; tier: the one they usually were in (of two as frequent, the higher)
  R.favorites = (b) => Object.entries(b.units).filter(([id]) => G.UNITS[id]).map(([id, u]) => ({ id, n: u.n, dmg: u.dmg, tier: +Object.entries(u.t).sort((x, y) => y[1] - x[1] || y[0] - x[0]).map((q) => q[0])[0] || 1 })).sort((x, y) => y.n - x.n || y.dmg - x.dmg);
  R.news = (cl) => (cl && !cl.first ? M.filter((m) => cl.m[m.k] && cl.m[m.k][2]) : []); // the records a run broke (a save's first run has none to break)

  // ---------- the end screens ----------
  const star = (c, x, y, r, t = 0) => { c.save(); c.translate(x, y); c.rotate(Math.sin(t * 2.2) * 0.12); c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fillStyle = '#3a2408'; c.lineWidth = 2; c.strokeStyle = '#3a2408'; c.stroke(); c.fillStyle = GOLD; c.fill(); c.restore(); };
  // the small line beside a figure: a new record, or the one that still stands. -> its width
  R.note = (c, cl, k, x, y, size, t, room = 999) => { const e = cl && cl.m[k], m = M.find((q) => q.k === k); if (!e || !m) return 0; const neu = e[2] && !cl.first; if (!neu && (e[1] == null || cl.first)) return 0;
    const s = neu ? (k !== 'fast' ? 'New record' : e[1] == null ? 'First victory' : 'Fastest win') : e[0] === e[1] ? 'ties your best' : `best ${m.fmt(e[1])}`; const z = G.fitPx(c, s, room - (neu ? size * 1.3 : 0), size); G.txt(c, s, x, y, neu ? GOLD : '#a89cb4', z, 'right', neu); c.font = `700 ${z}px ${G.FONT}`; const w = c.measureText(s).width; if (neu) star(c, x - w - size * 0.75, y - 0.5, size * 0.52, t); return w + (neu ? size * 1.3 : 0); };
  // the fallen camp's table: this run beside the save's best
  R.lossPanel = (c, cl, x, y, w, h, t) => {
    const rows = M.filter((m) => ['dmg', 'big', 'kills', 'wins', 'gold', 'far'].includes(m.k) && cl.m[m.k]), n = R.news(cl).length, B = G.bodyPx('body', 11.5), hd = 24, rh = (h - hd - 8) / rows.length;
    G.panel(c, x, y, w, h, '#1c1218', '#0c070e', '#6a5a2a'); const title = cl.first ? 'Your first records' : n ? `${n} new record${n === 1 ? '' : 's'}!` : 'Personal records';
    G.txt(c, title, x + w / 2, y + 14, n || cl.first ? GOLD : '#c8a860', G.fitPx(c, title, w - 24, G.bodyPx('head', 13), true), 'center', true, true);
    rows.forEach((m, i) => { const e = cl.m[m.k], ry = y + hd + rh * i, my = ry + rh / 2, neu = e[2] && !cl.first; if (neu) { c.fillStyle = `rgba(255,210,58,${0.1 + 0.04 * Math.sin(t * 3 + i)})`; c.fillRect(Math.round(x + 5), Math.round(ry), Math.round(w - 10), Math.round(rh - 1)); }
      G.txt(c, m.name, x + 11, my, '#e8dcc0', G.fitPx(c, m.name, w * 0.4, B), 'left'); G.txt(c, m.fmt(e[0]), cl.first ? x + w - 11 : x + w * 0.65, my, neu ? GOLD : '#fff', B, 'right', true); R.note(c, cl, m.k, x + w - 11, my, G.bodyPx('note', 10), t, w * 0.31); });
  };

  // ---------- the records page ----------
  function page(onBack) {
    let bd = 0, at = 0, run = null; const cards = new Map(), cardOf = (u, tag) => { const k = tag + u.id + u.tier; if (!cards.has(k)) cards.set(k, { id: u.id, kind: 'unit', tier: u.tier, uid: 'rec_' + k }); return cards.get(k); };
    const o = { tips: true, back() { onBack(); },
      covers: true, draw(c, t) {
        const W = G.W, H = G.H, k = Math.max(0.94, Math.min(1.45, Math.min(W / 720, H / 360))), b = R.read(), now = (at !== RN.slot && (at = RN.slot, run = RN.peek())), live = run && !run.closed && run.stats && run.stats.battles ? run : null;
        c.fillStyle = '#18111c'; c.fillRect(-400, -400, W + 800, H + 800); if (G.Skin && G.Skin.shopBackdrop && bd++ > 0) { c.save(); c.globalAlpha = 0.18; G.Skin.shopBackdrop(c, t, true); c.restore(); }
        G.hit(-400, -400, W + 800, H + 800, { click: () => {} });
        // header: back, title, whose records these are
        if (G.Skin && G.Skin.woodBar) G.Skin.woodBar(c, 0, 0, W, 34); else { c.fillStyle = '#3a2a22'; c.fillRect(0, 0, W, 34); }
        G.button(c, '◂ Back', 6, 6, 64, 22, '#5a4a6a', () => o.back(), { size: 11 }); G.txt(c, 'Personal Records', 80, 17, GOLD, 15, 'left', true, true);
        for (let i = RN.slots, x = W - 8; i >= 1; i--) { x -= 66; G.button(c, `Save ${i}`, x, 6, 62, 22, i === RN.slot ? '#b08a2a' : '#4a3e58', () => RN.useSlot(i), { size: 11 }); }
        const m0 = 12, gap = 12, top = 44, foot = Math.round(24 * k), ph = H - top - foot - 6, lw = Math.round((W - m0 * 2 - gap) * 0.5), rx = m0 + lw + gap, rw = W - m0 - rx;
        const line = b.runs ? [`${N(b.runs)} run${b.runs === 1 ? '' : 's'}`, `${N(b.won)} won`, b.bestStreak > 1 ? `${b.bestStreak} wins in a row at best` : null, `${K(b.sum.dmg)} damage`, `${K(b.sum.kills)} slain`, `${T(b.sum.time)} in the field`, G.Challenge && G.Challenge.won() ? `${G.Challenge.won()} of ${G.CHALLENGES.length} challenges won` : null].filter(Boolean).join('  ·  ') : 'No run has ended on this save yet. Win one or lose one, and its best is kept here.';
        G.txt(c, line, W / 2, H - foot / 2 - 3, '#d8ccb8', G.fitPx(c, line, W - 24, G.bodyPx('body', 12 * k)), 'center');
        best(c, t, m0, top, lw, ph, k, b, live); mvps(c, t, rx, top, rw, ph, k, b, live, cardOf);
      } };
    return o;
  }
  const head = (c, x, y, w, s, k) => { G.txt(c, s, x + w / 2, y + 15 * k, GOLD, G.fitPx(c, s, w - 20, G.bodyPx('head', 14 * k), true), 'center', true, true); c.fillStyle = 'rgba(201,160,80,0.45)'; c.fillRect(Math.round(x + 14), Math.round(y + 27 * k), Math.round(w - 28), 1); };
  function best(c, t, x, y, w, h, k, b, live) {
    G.panel(c, x, y, w, h, '#241a30', '#0f0a14', '#c9a050'); head(c, x, y, w, 'Best in one run', k);
    const rows = M.filter((m) => m.k !== 'pets' || b.best.pets || (live && live.stats.pets)), y0 = y + 30 * k, hh = live ? 15 * k : 3, rh = Math.min(30 * k, (h - 30 * k - hh - 6) / rows.length), B = G.bodyPx('body', Math.min(13 * k, rh * 0.56)), a = x + w - 12, mid = live ? a - w * 0.25 : a;
    if (live) { const z = G.bodyPx('note', 10 * k); G.txt(c, 'Best', mid, y0 + hh * 0.55, '#b8a888', z, 'right'); G.txt(c, 'This run', a, y0 + hh * 0.55, '#8fe0ff', z, 'right'); }
    rows.forEach((m, i) => { const p = b.best[m.k], ry = y0 + hh + rh * i, my = Math.round(ry + rh / 2); if (i % 2 === 0) { c.fillStyle = 'rgba(255,240,210,0.045)'; c.fillRect(Math.round(x + 6), Math.round(ry), Math.round(w - 12), Math.round(rh)); }
      let lx = x + 12; G.txt(c, m.name, lx, my, '#e8dcc0', G.fitPx(c, m.name, w * (live ? 0.42 : 0.5), B), 'left');
      const v = p ? m.fmt(p.v) : '–', z = G.fitPx(c, v, w * 0.25, B); G.txt(c, v, mid, my, p ? GOLD : '#7a7088', z, 'right', true);
      if (p && p.id && G.UNITS[p.id] && !live) { c.font = `700 ${z}px ${G.FONT}`; const vw = c.measureText(v).width, s = G.unitName(G.UNITS[p.id], p.tier), r2 = mid - vw - 8, r1 = x + 12 + w * 0.45; if (r2 - r1 > 30) G.txt(c, s, r2, my, '#b8a8c8', G.fitPx(c, s, r2 - r1, G.bodyPx('note', 10 * k)), 'right'); }
      if (live) { const lv = m.of(live, null), up = lv != null && lv > 0 && !m.low && p && beats(m, lv, p.v), s = lv == null ? '–' : m.fmt(lv), lz = G.fitPx(c, s, w * 0.22, B); G.txt(c, s, a, my, up ? GOLD : lv == null ? '#7a7088' : '#e8f6ff', lz, 'right', up); if (up) { c.font = `700 ${lz}px ${G.FONT}`; star(c, a - c.measureText(s).width - B * 0.7, my - 0.5, B * 0.42, t); } } });
  }
  function mvps(c, t, x, y, w, h, k, b, live, cardOf) {
    G.panel(c, x, y, w, h, '#241a30', '#0f0a14', '#c9a050'); head(c, x, y, w, 'Your usual MVPs', k); const L = R.favorites(b), n = G.bodyPx('note', 10 * k), B = G.bodyPx('body', 12 * k);
    if (!L.length) { G.prose(c, 'The best unit of every world is counted here when a run ends. The one you lean on most takes the big card.', x + w / 2, y + h * 0.46, w - 60, { align: 'center', col: '#b8acc4', h: 80 }); return; }
    const top = y + 34 * k, room = y + h - 6 - top, times = (q) => `MVP ${q} time${q === 1 ? '' : 's'}`;
    // the first of them: a big card in the light
    const cw = Math.round(Math.min(w * 0.34, (room - 58 * k) / 1.39)), ch = Math.round(cw * 1.39), cx = Math.round(x + 14 + w * 0.02), cy = Math.round(top + 8 * k), F = L[0]; c.save(); c.beginPath(); c.rect(x + 4, y + 28 * k, w - 8, h - 32 * k); c.clip(); G.rays(c, cx + cw / 2, cy + ch / 2, cw * 0.95, t); c.restore();
    G.drawCard(c, cardOf(F, 'a'), cx, cy, cw, ch, { time: t }); G.hit(cx, cy, cw, ch, { info: cardOf(F, 'a') }); let ty = cy + ch + 13 * k; const mid = cx + cw / 2, tw = cw + 22, nm = G.unitName(G.UNITS[F.id], F.tier);
    G.txt(c, nm, mid, ty, '#fff', G.fitPx(c, nm, tw, B), 'center', true); ty += 15 * k; G.txt(c, times(F.n), mid, ty, GOLD, G.fitPx(c, times(F.n), tw, B), 'center', true); ty += 14 * k; { const s = `best ${K(F.dmg)} damage`; if (F.dmg > 0) G.txt(c, s, mid, ty, '#ffb0a0', G.fitPx(c, s, tw, n), 'center'); }
    // the runners-up: two rows of smaller ones
    const gx = cx + cw + 20, gw = x + w - 10 - gx, rest = L.slice(1), cols = gw > 260 && rest.length > 6 ? 4 : gw > 150 && rest.length > 4 ? 3 : 2, rh = room / 2, sw = Math.round(Math.min(gw / cols - 8, (rh - 26 * k) / 1.39)), sh = Math.round(sw * 1.39), step = gw / cols;
    if (!rest.length) { G.prose(c, 'No other unit has been your MVP yet.', gx + gw / 2, y + h * 0.5, gw - 16, { align: 'center', col: '#b8acc4', h: 60 }); return; }
    rest.slice(0, cols * 2).forEach((u, i) => { const X = Math.round(gx + (i % cols) * step + (step - sw) / 2), Y = Math.round(top + 6 * k + Math.floor(i / cols) * rh), cd = cardOf(u, 'b'); G.drawCard(c, cd, X, Y, sw, sh, { time: t }); G.hit(X, Y, sw, sh, { info: cd }); const s = `${u.n} time${u.n === 1 ? '' : 's'}`; G.txt(c, s, X + sw / 2, Y + sh + 11 * k, GOLD, G.fitPx(c, s, step - 4, n), 'center', true); });
  }
  if (G.Menu) G.Menu.records = (onBack) => { G.tip && (G.tip.sticky = null); G.overlay = page(onBack || (() => (G.overlay = null))); };
})();
