// ===== WARCAMP — sandbox: summon any unit, at any tier, on either side, and watch them fight =====
// Tap the left half of the field to place your side, the right half for the enemy. Tap a placed group to remove it,
// drag it to move it. Pick units from the encyclopedia; the tier buttons change the tier of the next summon.
G.SandboxScene = () => {
  G.setMusic('battle1');
  const st = { pick: null, tier: 1, biome: 0, fort: false, speed: G.battleSpeed(), paused: false, phase: 'setup', seed: 1234, recent: [] };
  let FW = Math.max(640, Math.ceil(G.W)), FH = Math.max(272, G.FIELD_H), placed = [], B = null, uid = 0, drag = null, endT = 0, recentBox = null;
  const MAX = 40;
  // camera: wheel / pinch / +- buttons to zoom, drag the ground to pan (same feel as real battles)
  const cam = { z: 1, x: 0, y: 0 };
  const toWorld = (sx, sy) => [cam.x + sx / cam.z, cam.y + sy / cam.z];
  const toScreen = (wx, wy) => [(wx - cam.x) * cam.z, (wy - cam.y) * cam.z];
  const clampCam = () => { cam.z = Math.max(Math.max(1, G.W / FW), Math.min(3, cam.z)); cam.x = Math.max(0, Math.min(Math.max(0, FW - G.W / cam.z), cam.x)); cam.y = Math.max(0, Math.min(FH - FH / cam.z, cam.y)); };
  const zoomAt = (f, sx, sy) => { const [wx, wy] = toWorld(sx, sy); cam.z *= f; clampCam(); cam.x = wx - sx / cam.z; cam.y = wy - sy / cam.z; clampCam(); };
  const sideOf = (x) => (x < FW / 2 ? 0 : 1);
  const build = () => {
    const al = placed.filter((p) => p.side === 0).map((p) => ({ card: p.card, x: p.x, y: p.y }));
    const en = placed.filter((p) => p.side === 1).map((p) => ({ card: p.card, x: p.x, y: p.y }));
    B = G.Battle({ biome: st.biome, seed: st.seed, allies: al, enemies: en, relics: [], fortress: st.fort, w: FW, h: FH, throne: !!G.FinalBoss && en.some((p) => G.FinalBoss.unit(p.card.id)) }); // (throne: a final boss is fought where he is fought, if it is 3-3)
  };
  build();
  const clampPos = (x, y) => [Math.max((B.T.campX || 50) + 10, Math.min((B.T.wallX ? B.T.wallX - 12 : FW - 14), x)), Math.max(34, Math.min(FH - 14, y))];
  const tierOf = (id) => ((G.UNITS[id] || {}).rarity === 'mythic' ? 1 : st.tier); // (a mythic has no tiers. User, 29 Dec: "Remove the tier 2 and tier 3 stats from mythics when you're in sandbox")
  const place = (x, y) => {
    if (!st.pick) { openPicker(); return; }
    if (placed.length >= MAX) { G.toast(`That's plenty (${MAX} groups)`, '#ffb070'); return; }
    const [px, py] = clampPos(x, y);
    placed.push({ card: { id: st.pick, kind: 'unit', tier: tierOf(st.pick), uid: 'sb' + (++uid) }, x: px, y: py, side: sideOf(px) });
    build(); G.Sfx.play('place'); G.Sfx.play('cardPlace');
  };
  const openPicker = () => G.Menu.codex(() => (G.overlay = null), { tier: st.tier, pick: (it, tier) => {
    G.overlay = null; st.pick = it.id; st.tier = tier;
    st.recent = [it.id].concat(st.recent.filter((r) => r !== it.id)).slice(0, 12); st.rs = 0;
  } });
  const reset = () => { st.phase = 'setup'; st.paused = false; endT = 0; build(); };
  const liveOf = (u) => { if (!u) return null; let i = liveInfo.get(u); if (!i) liveInfo.set(u, (i = Object.assign({ kind: 'unit' }, u.card, u.team ? { enemy: true } : {}, { live: u, liveB: B }))); return i; }; // (before the fight too: with its side's species and class bonuses)
  const liveInfo = new Map(), statusInfo = new Map(); let sidN = 0; // the details of each fighting unit / status icon (live stats, like a real battle)
  const fight = () => { if (!placed.some((p) => p.side === 0) || !placed.some((p) => p.side === 1)) { G.toast('Put units on both sides first', '#ffb070'); G.Sfx.play('deny'); return; } st.phase = 'fight'; build(); B.start(); G.Sfx.play('whoosh'); };

  return {
    sandbox: true, noEvolve: true,
    dbg: () => ({ st, B, placed, cam, FH, place: (id, x, y, tier = 1) => { st.pick = id; st.tier = tier; place(x, y); }, fight }), // (tests)
    wheel(dy, x, y) { if (y < FH) zoomAt(Math.exp(-dy * 0.0018), x, y); else if (recentBox) st.rs = Math.max(0, (st.rs || 0) + dy * 0.4); },
    pinch(r, mx, my, dx, dy) { zoomAt(r, mx, Math.min(my, FH)); cam.x -= dx / cam.z; cam.y -= dy / cam.z; clampCam(); },
    resize() { if (st.phase === 'setup') { const k = (Math.max(640, Math.ceil(G.W))) / FW; FW = Math.max(640, Math.ceil(G.W)); FH = Math.max(272, G.FIELD_H); placed.forEach((p) => { p.x *= k; }); build(); } },
    update(dt) {
      if (st.phase !== 'fight') return;
      if (!st.paused || B.over) { if (st.speed < 1) B.update(Math.min(dt, 1 / 30) * st.speed); else for (let i = 0; i < st.speed; i++) B.update(Math.min(dt, 1 / 30)); } // ½× runs one slowed step; paused: nothing moves
      if (B.over) endT += dt;
    },
    draw(c, t) {
      // field
      // ground: tap to place (setup), drag to pan
      const groundDown = (x0, y0) => { let lx = x0, ly = y0; G.input.drag = { move: (mx, my) => { cam.x -= (mx - lx) / cam.z; cam.y -= (my - ly) / cam.z; lx = mx; ly = my; clampCam(); }, drop: (mx, my, moved) => { if (!moved && my < FH && st.phase === 'setup') { const [wx, wy] = toWorld(mx, my); place(wx, wy); } } }; };
      G.hit(0, 20, G.W, FH - 20, { down: groundDown });
      c.save(); c.beginPath(); c.rect(0, 0, G.W, FH); c.clip();
      c.translate(-cam.x * cam.z, -cam.y * cam.z); c.scale(cam.z, cam.z);
      B.viewTop = cam.y + 22 / cam.z; // (health bars stay below the bar at the top)
      G.drawBattle(c, B, t);
      if (st.phase === 'setup') {
        // the two halves
        c.fillStyle = 'rgba(61,120,255,0.06)'; c.fillRect(0, 20, FW / 2, FH - 20);
        c.fillStyle = 'rgba(255,60,60,0.06)'; c.fillRect(FW / 2, 20, FW / 2, FH - 20);
        c.fillStyle = 'rgba(255,255,255,0.25)'; for (let y = 24; y < FH - 4; y += 8) c.fillRect(Math.round(FW / 2), y, 1, 4);
        for (const p of placed) {
          const col = p.side ? '255,90,80' : '90,150,255';
          c.strokeStyle = `rgba(${col},${0.55 + Math.sin(t * 4) * 0.2})`; c.lineWidth = 1; c.beginPath(); c.ellipse(p.x, p.y + 2, 15, 6, 0, 0, 7); c.stroke();
        }
      }
      c.restore();
      if (st.phase === 'setup') {
        // placed groups: drag to move, tap to remove; hover/hold for details
        for (const p of placed) { const [sx, sy] = toScreen(p.x, p.y), z = cam.z; G.hit(sx - 16 * z, sy - 30 * z, 32 * z, 38 * z, { info: liveOf(B.units.find((u) => u.card === p.card)) || p.card, rclick: () => { placed = placed.filter((q) => q !== p); if (G.tip) G.tip.info = null; G.Sfx.play('sell'); build(); }, down: () => { drag = p; G.input.drag = { move: (mx, my) => { p.rm = my >= FH; const [wx, wy] = toWorld(mx, my), [px, py] = clampPos(wx, wy); p.x = px; p.y = py; p.side = sideOf(px); }, drop: (mx, my, moved) => { drag = null; p.rm = false; if (!moved || my >= FH) { placed = placed.filter((q) => q !== p); if (G.tip) G.tip.info = null; G.Sfx.play('sell'); } build(); } }; } }); } // (tap it, or drag it down off the field onto the cards below, to take it out)
        if (cam.z < 1.05) { G.txt(c, 'YOUR SIDE', 70, 30, '#9ac0ff', 10); G.txt(c, 'ENEMIES', G.W - 96, 30, '#ff9a9a', 10, 'right'); }
      }
      // header
      { const label = 'Sandbox'; c.font = `700 12px ${G.FONT_H}`; const lw = c.measureText(label).width + 14;
        c.fillStyle = 'rgba(10,6,12,0.55)'; c.fillRect(G.W / 2 - lw / 2, 2, lw, 16); G.txt(c, label, G.W / 2, 10, '#ffd23a', 12, 'center', true, true); }
      // what each side gains from who stands together, as in a real battle: all of them while you set it up, those at work in the fight (user, 29 Dec: "Show team traits in sandbox mode battles for both team, and ensure they work")
      const traits = () => { for (const side of [0, 1]) G.drawTraits(c, placed.filter((p) => p.side === side).map((p) => p.card), side ? G.W - 82 : 4, side ? 50 : 38, t, st.phase === 'fight', !!side); };
      if (st.phase === 'fight') { // every fighting unit (and its status icons) shows its live details on hover / hold, as in a real battle
        const z = cam.z;
        for (const u of B.units.filter((q) => q.alive && q.spr && q.gone !== 'lurk').sort((a, b) => a.y - b.y)) {
          if (!u.card) continue; const info = liveOf(u);
          const hgt = u.spr.h + 6, w = Math.max(16, Math.min(hgt * 0.95, u.rad * 2.4 + 10)), top = u.y - (u.alt || 0) - (u.z || 0) - hgt;
          const [sx, sy] = toScreen(u.x - w / 2, top), sh = Math.min(FH - sy, (hgt + 6) * z); if (sh > 0) G.hit(sx, sy, w * z, sh, { info, down: groundDown });
        }
        for (const h of B.iconHits || []) { if (!h.u.alive || !G.statusInfo) continue; const [ix, iy] = toScreen(h.x - 0.5, h.y - 0.5); if (iy < 0 || iy > FH) continue;
          const sid = h.u._sid || (h.u._sid = ++sidN), key = h.k + h.pol + ':' + sid; let inf = statusInfo.get(key); if (!inf) statusInfo.set(key, (inf = { status: null }));
          inf.status = Object.assign(G.statusInfo(h.u, h.k, h.pol), { uid: sid }); G.hit(ix, iy, 10 * z, 10 * z, { info: inf, down: groundDown }); }
        if (st.paused && !B.over) { const py = FH - 17; c.fillStyle = 'rgba(10,6,12,0.6)'; c.fillRect(0, py - 13, G.W, 26); G.txt(c, 'PAUSED', G.W / 2, py - 2, '#ffd23a', 16, 'center', true, true); G.txt(c, 'tap Resume to continue', G.W / 2, py + 9, '#cfc6d8', 8, 'center'); }
        const a = B.units.filter((u) => u.alive && u.team === 0).length, e = B.units.filter((u) => u.alive && u.team === 1).length;
        c.fillStyle = 'rgba(10,6,12,0.55)'; c.fillRect(G.W / 2 - 30, 20, 60, 15); G.txt(c, `${a}`, G.W / 2 - 8, 27.5, '#6aa8ff', 12, 'right'); G.txt(c, 'vs', G.W / 2, 27.5, '#cfc6d8', 9, 'center'); G.txt(c, `${e}`, G.W / 2 + 8, 27.5, '#ff6a6a', 12);
        if (B.over && endT > 0.6) {
          const won = B.winner === 0, msg = B.winner === 0 ? 'Your side wins' : B.winner === 1 ? 'The enemies win' : 'Draw';
          c.fillStyle = 'rgba(8,4,10,0.55)'; c.fillRect(G.W / 2 - 120, FH / 2 - 26, 240, 44);
          G.txt(c, msg, G.W / 2, FH / 2 - 4, won ? '#7dff8a' : B.winner === 1 ? '#ff7a6a' : '#ffd23a', 18, 'center', true, true);
        }
      }
      traits();
      G.button(c, '−', G.W - 61, 24, 28, 20, '#4a3e58', () => zoomAt(1 / 1.35, G.W / 2, FH / 2), { size: 14, disabled: cam.z <= Math.max(1, G.W / FW) + 0.01 });
      G.button(c, '+', G.W - 31, 24, 28, 20, '#4a3e58', () => zoomAt(1.35, G.W / 2, FH / 2), { size: 14, disabled: cam.z >= 2.99 });
      if (cam.z > 1.01) G.button(c, '1×', G.W - 88, 24, 25, 20, '#4a3e58', () => { cam.z = 1; clampCam(); }, { size: 10 });
      drawBar(c, t);
    },
  };

  function drawBar(c, t) {
    if (G.Skin && G.Skin.woodBar) G.Skin.woodBar(c, 0, FH, G.W, G.H - FH); else { c.fillStyle = '#2a1e18'; c.fillRect(0, FH, G.W, G.H - FH); }
    const y0 = FH + 8;
    if (st.phase === 'fight') {
      // speed, pause / resume and the clock: the very controls of a real battle, in the same corner; Reset, which only the sandbox has, on the left
      const TY = FH + 9, TCH = 75; // (all of them on the board, under its golden edge: there are no cards standing up over it here. User, 31 Dec: "ensure the speed and pause buttons dont sit outside of the UI in sandbox")
      G.fightCtl(c, { TY, TCH, FH, speed: st.speed, paused: st.paused, B, speedTo: (v) => (st.speed = v), pause: () => (st.paused = !st.paused) });
      G.button(c, 'Reset', 12, y0 + 20, 88, 34, '#c0602a', reset, { size: 13 });
      G.txt(c, B.over ? 'Reset to change the setup and fight again' : st.paused ? 'Paused: hover or hold a unit for its details' : 'Battle in progress...', 112, y0 + 37, '#cfc6d8', 11, 'left');
      return;
    }
    // the selected unit (shown here; "Choose unit" picks another, right-click clears it)
    const cw = 54, ch = 75;
    if (st.pick) G.drawCard(c, { id: st.pick, kind: 'unit', tier: tierOf(st.pick), uid: 'sb_pick' }, 8, y0, cw, ch, { time: t, sel: true });
    else { c.fillStyle = '#140c10'; c.fillRect(7, y0 - 1, cw + 2, ch + 2); c.fillStyle = '#231a20'; c.fillRect(8, y0, cw, ch); G.txt(c, 'No unit', 8 + cw / 2, y0 + ch / 2, '#6a5e70', 9, 'center'); } // an empty slot, not a second button: "Choose unit" picks
    G.hit(8, y0, cw, ch, { info: st.pick ? { id: st.pick, kind: 'unit', tier: tierOf(st.pick) } : null, rclick: () => { if (!st.pick) return; st.recent = st.recent.filter((q) => q !== st.pick); st.pick = null; if (G.tip) G.tip.info = null; G.Sfx.play('sell'); } });
    // tier
    G.txt(c, 'Tier', 70, y0 + 6, '#cfc6d8', 9);
    for (let i = 1; i <= 3; i++) G.button(c, 'I'.repeat(i), 68 + (i - 1) * 30, y0 + 14, 27, 20, (st.pick ? tierOf(st.pick) : st.tier) === i ? '#c0402a' : '#4a3e58', () => { st.tier = i; G.Sfx.play('cardSelect'); }, { size: 11, disabled: i > 1 && (G.UNITS[st.pick] || {}).rarity === 'mythic' });
    G.button(c, 'Choose unit', 68, y0 + 40, 87, 22, '#3d6bff', openPicker, { size: 11 });
    // recent picks: full-height cards, so their numbers read; more than fit slide sideways (drag, or the wheel)
    const rx = 164, rw = 54, rh = 75, gap = 5, room = G.W - rx - 252, n = st.recent.length, span = n * (rw + gap) - gap, max = Math.max(0, span - room); st.rs = Math.max(0, Math.min(max, st.rs || 0)); recentBox = max > 0 ? [rx, y0, room, rh] : null;
    if (n) { c.save(); c.beginPath(); c.rect(rx - 5, FH + 1, room + 10, G.H - FH - 1); c.clip();
      st.recent.forEach((id, i) => { const x = rx + i * (rw + gap) - st.rs, on = id === st.pick; if (x > rx + room || x + rw < rx) return; const cd = { id, kind: 'unit', tier: tierOf(id), uid: 'sb_r' + id };
        G.drawCard(c, cd, x, y0, rw, rh, { time: t, sel: on });
        const x0 = Math.max(rx, x), x1 = Math.min(rx + room, x + rw); if (x1 - x0 > 6) G.hit(x0, y0, x1 - x0, rh, { info: cd,
          down: (mx) => { const s0 = st.rs; G.input.drag = { move: (px) => { if (max > 0) st.rs = Math.max(0, Math.min(max, s0 + mx - px)); }, drop: (px, py, moved) => { if (!moved) { st.pick = id; G.Sfx.play('cardSelect'); } }, cancel: () => {} }; },
          rclick: () => { st.recent = st.recent.filter((q) => q !== id); if (st.pick === id) st.pick = st.recent[0] || null; if (G.tip) { G.tip.info = null; G.tip.sticky = null; } G.Sfx.play('sell'); } }); }); // right click: take it off the list
      c.restore();
      if (max > 0) for (const [on, x, d] of [[st.rs > 1, rx - 5, 1], [st.rs < max - 1, rx + room + 5, -1]]) if (on) { c.fillStyle = '#ffd23a'; c.beginPath(); c.moveTo(x, y0 + rh / 2 - 6); c.lineTo(x - 6 * d, y0 + rh / 2); c.lineTo(x, y0 + rh / 2 + 6); c.fill(); } } // (there is more that way)
    if (!n) G.prose(c, 'Pick a unit, then tap the left half of the field for your side or the right half for enemies. Tap a unit (or drag it down here) to remove it, drag to move it. Right-click a card to take it off your list.', rx, y0 + 6, Math.max(120, room), { was: 10, col: '#cfc6d8', h: G.H - y0 - 8, lh: 1.16 });
    // right: battlefield options and fight
    const bx = G.W - 244;
    G.txt(c, G.BIOMES[st.biome].name, bx + 70, y0 + 8, '#f0e4c8', 10, 'center');
    G.button(c, '‹', bx, y0 + 16, 26, 20, '#4a3e58', () => { st.biome = (st.biome + G.BIOMES.length - 1) % G.BIOMES.length; build(); }, { size: 13 });
    G.button(c, 'Field', bx + 30, y0 + 16, 80, 20, '#4a3e58', () => { st.seed = (Math.random() * 1e6) | 0; build(); }, { size: 10 });
    G.button(c, '›', bx + 114, y0 + 16, 26, 20, '#4a3e58', () => { st.biome = (st.biome + 1) % G.BIOMES.length; build(); }, { size: 13 });
    G.button(c, st.fort ? 'Castle: on' : 'Castle: off', bx, y0 + 42, 68, 22, st.fort ? '#8a6a2a' : '#4a3e58', () => { st.fort = !st.fort; placed.forEach((p) => { const [px, py] = clampPos(p.x, p.y); p.x = px; p.y = py; }); build(); placed.forEach((p) => { const [px, py] = clampPos(p.x, p.y); p.x = px; p.y = py; }); build(); }, { size: 10 });
    G.button(c, 'Clear', bx + 72, y0 + 42, 68, 22, '#7a4a3a', () => { placed = []; build(); }, { size: 11, disabled: !placed.length });
    G.speedPicks(c, G.W - 94, y0 + 13, 24, st.speed, (v) => (st.speed = v)); // (picked before the fight, as in a run: it sticks)
    G.button(c, 'FIGHT!', G.W - 96, y0 + 42, 88, 33, '#c0402a', fight, { size: 15, disabled: !placed.length });
    G.txt(c, `${placed.filter((p) => !p.side).length} vs ${placed.filter((p) => p.side).length}`, G.W - 52, y0 + 6, '#cfc6d8', 9, 'center');
    if (drag && drag.rm) { // a unit dragged down off the field: let go here to take it out
      c.fillStyle = 'rgba(120,20,20,0.72)'; c.fillRect(0, FH, G.W, G.H - FH); c.strokeStyle = '#ff6a5a'; c.lineWidth = 2; c.setLineDash([6, 4]); c.strokeRect(4, FH + 4, G.W - 8, G.H - FH - 8); c.setLineDash([]);
      G.txt(c, 'Release to remove this unit', G.W / 2, FH + (G.H - FH) / 2, '#ffd8d0', 14, 'center', true, true); }
  }
};
