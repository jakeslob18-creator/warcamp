// ===== WARCAMP — slow frames: what held up a picture in a fight, noted where it happens =====
// A frame that takes far longer than its neighbours is gone before anybody can look into it. While a battle stands or is fought, every one that comes more than LIM ms after the last is noted: when, how long, how much of it
// was the game's own work (moving the fight, drawing it), how much was the browser's (tidying memory, the graphics chip), pictures that came late, and, where the browser tells (Chrome's long animation frames), which script it was.
//   G.Slow.frame(gap, upd, work)   js/ui.js, at the end of each frame: ms since the frame before began, and of this frame's own work: all that moves, all of it
//   G.Slow.list()                  the notes, latest first · G.Menu.slow(): a page of them (the title screen: a tap on the version number)
// Costs a comparison a frame; kept in localStorage when the battle is left, never in the middle of it.
(() => {
  const KEY = 'warcamp_slow', LIM = 34, MAX = 60; let L = null, prev = null, scene = null, wait = [], told = [], dirty = false, usual = 16; // (usual: how long a frame takes here on the whole: on a device where all are long none of them is worth a note)
  const read = () => { if (!L) { try { L = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { L = []; } if (!Array.isArray(L)) L = []; } return L; };
  const save = () => { if (!dirty) return; dirty = false; try { localStorage.setItem(KEY, JSON.stringify(read().slice(-MAX))); } catch (e) { /* this visit only */ } };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { told.push(e); if (told.length > 40) told.shift(); } }).observe({ type: 'long-animation-frame' }); } catch (e) { /* this browser doesn't tell */ }
  const who = (s) => { const f = s.sourceFunctionName || s.invoker || s.name || '?', u = String(s.sourceURL || '').split('/').pop().replace(/\?.*/, '').replace('.js', ''); return `${u ? u + ' ' : ''}${f.replace(/^.*\/(?=[^/]*$)/, '')} ${Math.round(s.duration)}`; };
  // (what the browser says of a frame comes a moment after it)
  const settle = (now) => { while (wait.length && now - wait[0].at > 700) { const n = wait.shift(), e = told.filter((q) => q.startTime < n.at + 4 && q.startTime + q.duration > n.at - n.e.gap).sort((a, z) => z.duration - a.duration)[0]; if (e && e.scripts) { const S = [...e.scripts].sort((a, z) => z.duration - a.duration).filter((s) => s.duration >= 4).slice(0, 3); if (S.length) n.e.who = S.map(who).join(' · '); } dirty = true; } };
  const counts = () => [G.Easel ? G.Easel.late : 0, G.Art && G.Art.spare ? G.Art.spare.made : 0];
  G.Slow = { list: () => read().slice().reverse(),
    frame(gap, upd, work) { const now = performance.now(), sc = G.scene, on = !!(sc && sc.loading && sc.dbg) && !G.fade && !G.overlay && !document.hidden;
      if (sc !== scene) { if (scene && scene.loading) { settle(1e12); save(); } scene = sc; prev = null; }
      if (on && prev && gap < 3000) usual += (Math.min(gap, 100) - usual) * 0.03; if (on && prev && gap > LIM && gap > usual * 2 && gap < 3000) { const B = sc.dbg().B, s = (G.Run && G.Run.s) || {}, c = counts(), e = { d: Date.now(), v: window.WARCAMP_BUILD || '', w: s.stage != null ? Math.floor(s.stage / 3) + 1 + '-' + (s.stage % 3 + 1) : '', t: B && B.started ? Math.round(B.time * 10) / 10 : -1, gap: Math.round(gap), upd: Math.round(prev.upd), draw: Math.round(prev.work - prev.upd), late: c[0] - prev.c[0], units: B ? B.units.filter((u) => u.alive).length : 0 };
        read().push(e); if (L.length > MAX * 2) L.splice(0, L.length - MAX); wait.push({ at: now - work, e }); dirty = true; }
      if (wait.length) settle(now); if (on) { if (prev) { prev.upd = upd; prev.work = work; prev.c = G.Easel ? [G.Easel.late, 0] : prev.c; } else prev = { upd, work, c: counts() }; } else prev = null; } };

  // ---------- the page ----------
  const page = () => { const o = { tips: true, covers: true, back() { G.overlay = null; }, draw(c) { const W = G.W, H = G.H, R = G.Slow.list(), px = G.bodyPx('body', 11); c.fillStyle = '#18111c'; c.fillRect(-400, -400, W + 800, H + 800); G.hit(-400, -400, W + 800, H + 800, { click: () => {} });
    if (G.Skin && G.Skin.woodBar) G.Skin.woodBar(c, 0, 0, W, 34); G.button(c, '◂ Back', 6, 6, 64, 22, '#5a4a6a', () => o.back(), { size: 11 }); G.txt(c, 'Slow frames in battles', 80, 17, '#ffd23a', 15, 'left', true, true); if (R.length) G.button(c, 'Clear', W - 70, 6, 62, 22, '#8a3a2a', () => { L = []; dirty = true; save(); }, { size: 11 });
    if (!R.length) { G.prose(c, 'None noted yet. Every picture in a battle that comes late is written down here, with the reason as far as it is known.', W / 2, H * 0.45, W * 0.6, { align: 'center', col: '#d8ccb8', h: 60 }); return; }
    const rh = 25, n = Math.floor((H - 44) / rh); R.slice(0, n).forEach((e, i) => { const y = 42 + i * rh, rest = Math.max(0, e.gap - e.upd - e.draw), z = new Date(e.d); if (i % 2 === 0) { c.fillStyle = 'rgba(255,240,210,0.05)'; c.fillRect(8, y, W - 16, rh); }
      G.txt(c, `${e.gap} ms`, 62, y + 8, e.gap > 100 ? '#ff8a6a' : '#ffd23a', px + 1, 'right', true); G.txt(c, `${e.w}  ${e.t < 0 ? 'before the fight' : e.t + ' s'}  ·  ${e.units} units  ·  moving ${e.upd}, drawing ${e.draw}, browser ${rest}${e.late > 0 ? `  ·  ${e.late} pictures late` : ''}`, 72, y + 8, '#e8dcc0', px, 'left'); G.txt(c, `${z.getDate()}.${z.getMonth() + 1}. ${String(z.getHours()).padStart(2, '0')}:${String(z.getMinutes()).padStart(2, '0')}  v${e.v}`, W - 12, y + 8, '#8a8098', px - 1, 'right');
      if (e.who) G.txt(c, e.who, 72, y + 18, '#8fb8d8', G.fitPx(c, e.who, W - 90, px - 1), 'left'); }); } }; return o; };
  if (G.Menu) G.Menu.slow = () => { G.overlay = page(); };
})();
