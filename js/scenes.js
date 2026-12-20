// ===== WARCAMP — deploy + battle (zoom/pan, traits) + rewards, and the shops =====
G.FIELD_H = G.FIELD_H || 272; G.ZONE_X = 300; // ZONE_X is for a 640-wide field; battles scale it to their width

// trait list (left side of the battlefield); tap a row for details
G.drawTraits = (c, cards, x, y, t, activeOnly) => {
  if (!G.activeTraits || !cards.length) return;
  const list = G.activeTraits(cards).filter((tr) => tr.count > 0 && (!activeOnly || tr.level > 0)).slice(0, 9);
  list.forEach((tr, i) => {
    const yy = y + i * 17, on = tr.level > 0, w = 112;
    c.fillStyle = on ? 'rgba(60,40,10,0.82)' : 'rgba(14,10,18,0.7)'; c.fillRect(x, yy, w, 15);
    c.fillStyle = on ? '#ffd23a' : '#5a5068'; c.fillRect(x, yy, 3, 15);
    G.txt(c, tr.name, x + 7, yy + 8, on ? '#ffe9a0' : '#cfc6d8', 10);
    const th = tr.thresholds, nxt = tr.next || th[th.length - 1];
    G.txt(c, `${tr.count}/${nxt}`, x + w - 4, yy + 8, on ? '#fff' : '#a098b0', 10, 'right');
    G.hit(x, yy, w, 15, { info: { trait: tr }, click: () => G.traitPopup(tr) });
  });
};
G.traitPopup = (tr) => {
  const T = G.TRAITS && G.TRAITS[tr.id];
  G.popup = { draw(c) {
    const X = Math.round((G.W - 360) / 2), Y = Math.round((G.H - 200) / 2);
    G.panel(c, X, Y, 360, 200, '#211826', '#140c10', '#ffd23a'); G.hit(X, Y, 360, 200, { click: () => {} });
    G.txt(c, tr.name, X + 18, Y + 20, '#ffd23a', 16, 'left', true, true);
    G.txt(c, tr.kind === 'species' ? 'Species trait' : 'Class trait', X + 18, Y + 38, '#b8d0ff', 11);
    G.txt(c, `Fielded: ${tr.count}`, X + 342, Y + 20, '#fff', 11, 'right');
    let y = Y + 58;
    (T ? T.thresholds : tr.thresholds).forEach((th, i) => {
      const on = tr.level === i + 1, desc = T && T.levels ? T.levels[i] : tr.desc;
      G.txt(c, `(${th})`, X + 18, y, on ? '#ffd23a' : '#8a8098', 11);
      y = G.wrap(c, desc, X + 50, y, 292, 11, on ? '#fff' : '#a098b0') + 2;
    });
    G.button(c, 'Close', X + 260, Y + 170, 84, 22, '#5a4a6a', () => (G.popup = null), { size: 11 });
  } };
};

G.BattleScene = (kind, col = 0) => {
  const RN = G.Run, s = RN.s, seed = (s.seed + s.visited.length * 977 + s.stats.wins * 31) | 0;
  // the battlefield is sized to the screen when the battle starts: wider phones get a wider field, taller tablets a taller one
  const FW = Math.max(640, Math.ceil(G.W)), FH = Math.max(272, G.FIELD_H), ZX = Math.round(G.ZONE_X * FW / 640), EDX = FW - 640, EKY = FH / 272;
  const enemies = RN.enemyArmy(kind, col).map((e) => Object.assign({}, e, { x: e.x + EDX, y: Math.round(e.y * EKY) }));
  G.setMusic(kind === 'boss' ? (s.stage >= G.BIOMES.length - 1 ? 'final' : 'boss') : 'battle' + G.world());
  let placed = [], B = null, phase = 'deploy', speed = 1, paused = false, spellSel = null, used = new Set(), res = null, ghost = null;
  const build = () => { B = G.Battle({ biome: s.stage, seed, allies: placed, enemies, atkMul: RN.has('whetstone') ? 1.15 : 1, tutorial: kind === 'tutorial', fortress: kind === 'elite', w: FW, h: FH }); };
  const enemyInfo = new Map(); // stable info objects so hover details don't flicker
  build();
  const cost = () => placed.reduce((a, p) => a + G.UNITS[p.card.id].cost, 0);
  const inHand = () => s.hand.filter((c) => !placed.some((p) => p.card === c));
  const beast = kind === 'tame' && enemies[0] ? G.UNITS[enemies[0].card.id] : null, beastCol = beast ? G.RAR[beast.rarity].color : null; // the den's alpha: what you can tame
  const title = beast ? `Tame a ${G.RAR[beast.rarity].name} Beast: ${G.unitName ? G.unitName(beast, enemies[0].card.tame || 1) : beast.name}` : { tutorial: 'First Skirmish', battle: 'Battle', elite: 'Fortress Assault', boss: 'BOSS', tame: 'Wild Beast' }[kind];

  // ---- camera: wheel / pinch to zoom, drag empty ground to pan ----
  const cam = { z: 1, x: 0, y: 0 };
  let teamFlash = -9; // when a placement was refused for team size: the counter flashes red
  const ST = { open: false, tab: 'dmg', team: 0, slide: 0, rows: null, at: -9 }; // the battle-stats panel (right edge)
  const toWorld = (sx, sy) => [cam.x + sx / cam.z, cam.y + sy / cam.z];
  const toScreen = (wx, wy) => [(wx - cam.x) * cam.z, (wy - cam.y) * cam.z];
  const clampCam = () => { cam.z = Math.max(Math.max(1, G.W / FW), Math.min(3, cam.z)); cam.x = Math.max(0, Math.min(Math.max(0, FW - G.W / cam.z), cam.x)); cam.y = Math.max(0, Math.min(FH - FH / cam.z, cam.y)); };
  const zoomAt = (f, sx, sy) => { const [wx, wy] = toWorld(sx, sy); cam.z *= f; clampCam(); cam.x = wx - sx / cam.z; cam.y = wy - sy / cam.z; clampCam(); };

  function tryPlace(card, wx, wy) {
    const minX = (B.T.campX || 6) + 8;
    if (wy > FH - 8 || wx > ZX || wx < minX - 6) return false;
    if (cost() + G.UNITS[card.id].cost > RN.teamMax()) { teamFlash = G.time; G.toast(`Not enough team size (${cost()}/${RN.teamMax()})`, '#ff7a7a'); G.Sfx.play('deny'); return false; }
    placed.push({ card, x: Math.max(minX, Math.min(ZX - 10, wx)), y: Math.max(40, Math.min(FH - 14, wy)) }); build(); G.Sfx.play('place'); G.Sfx.play('cardPlace'); return true;
  }
  function autoDeploy() {
    const cards = inHand().sort((a, b) => G.UNITS[b.id].cost * (b.tier || 1) - G.UNITS[a.id].cost * (a.tier || 1));
    for (const cd of cards) {
      const d = G.UNITS[cd.id]; if (cost() + d.cost > RN.teamMax()) continue;
      const n = placed.length, x = d.ranged ? Math.max(90, (B.T.campX || 0) + 30) + (n % 2) * 30 : d.rogue ? 200 : 230 + (n % 2) * 30, y = 60 + ((n * 67) % 180);
      placed.push({ card: cd, x, y });
    }
    build(); G.Sfx.play('place');
  }
  function startDrag(card, from) { // from: null (hand) or the placed entry being moved
    G.input.drag = {
      move: (x, y) => { ghost = { card, x, y }; },
      drop: (x, y, moved) => {
        ghost = null;
        if (!moved && !from) return;
        const [wx, wy] = toWorld(x, y);
        if (!(y < FH && tryPlace(card, wx, wy)) && from) { G.Sfx.play('card'); }
      },
      cancel: () => { ghost = null; if (from) { placed.push(from); build(); } },
    };
    ghost = { card, x: G.input.x, y: G.input.y };
  }
  // a press that only becomes a drag once the pointer moves; holding still shows details instead
  function pending(start) { G.input.drag = { move: (x, y) => { if (!G.input.moved) return; start(); const d = G.input.drag; if (d && d.move) d.move(x, y); }, drop: () => {}, cancel: () => {} }; }
  // every unit on the field gets its own pressable box sized to its sprite (press-and-hold or hover shows its details)
  function fieldHits() {
    const z = cam.z, list = B.units.filter((u) => u.alive && u.spr).sort((a, b) => a.y - b.y); // front-most units registered last, so they win
    for (const u of list) {
      const own = u.team === 0, p = own ? placed.find((q) => q.card === u.card) : null;
      let info = u.card; if (!own) { if (!enemyInfo.has(u.card.uid)) enemyInfo.set(u.card.uid, Object.assign({ kind: 'unit', enemy: true }, u.card)); info = enemyInfo.get(u.card.uid); }
      const hgt = u.spr.h + 6, w = Math.max(16, Math.min(hgt * 0.95, u.rad * 2.4 + 10)), top = u.y - (u.alt || 0) - (u.z || 0) - hgt;
      const [sx, sy] = toScreen(u.x - w / 2, top), sh = Math.min(FH - sy, (hgt + 6) * z); if (sh <= 0) continue;
      const down = phase === 'deploy' && p ? () => pending(() => { placed = placed.filter((q) => q !== p); build(); startDrag(p.card, p); }) : startPan;
      G.hit(sx, sy, w * z, sh, { info, down });
    }
  }
  function startPan() {
    let lx = G.input.x, ly = G.input.y;
    G.input.drag = {
      move: (x, y) => { cam.x -= (x - lx) / cam.z; cam.y -= (y - ly) / cam.z; lx = x; ly = y; clampCam(); },
      drop: (x, y, moved) => { if (!moved && phase === 'fight' && spellSel) { const [wx, wy] = toWorld(x, y); B.castSpell(spellSel.id, wx, wy, spellSel.tier || 1); used.add(spellSel.uid); spellSel = null; } },
    };
  }
  function finish() {
    const won = B.winner === 0;
    s.inBattle = null; if (won && kind === 'boss') s.bossCleared = true; // saved below: a reload won't restart a finished fight
    res = { won, lines: [], total: 0, shown: 0, t: 0, tame: null };
    s.stats.kills += B.units.filter((u) => u.team === 1 && !u.alive).length;
    if (won) {
      res.lines = RN.reward(Math.max(0, RN.teamMax() - cost()), kind);
      res.total = res.lines.reduce((a, l) => a + l[1], 0);
      s.money += res.total; s.stats.wins++;
      if (kind === 'tame') { const w = enemies[0].card; res.tame = { card: { id: w.id, kind: 'unit', tier: w.tame || w.tier /* tamed a tier below the alpha you beat */ }, chance: Math.min(0.95, (RN.has('whistle') ? 0.75 : 0.5) + (placed.some((p) => G.UNITS[p.card.id] && G.UNITS[p.card.id].druid) ? 0.25 : 0)), rolled: false }; res.tame.ok = RN.rnd() < res.tame.chance; }
    }
    if (kind === 'tutorial') { s.started = true; RN.genMap(); }
    RN.save();
  }
  function cont() {
    if (!res.won) { if (kind === 'tame') { G.go(G.MapScene()); return; } RN.clear(); G.go(G.GameOverScene('Your army was routed.')); return; }
    if (res.tame && res.tame.ok) { const r = RN.addCard(res.tame.card); if (!r.ok) G.toast(r.msg + ' — the beast wanders off', '#ff7a7a'); }
    RN.save();
    if (kind === 'boss') { G.go(G.StageClearScene()); return; }
    if (kind === 'tame') { G.go(G.MapScene()); return; }
    RN.newShop(false); s.afterShop = 'map'; G.go(G.ShopScene());
  }

  return {
    update(dt) {
      if (phase === 'deploy') { B.update(dt); return; }
      if (!paused || res) { if (speed < 1) B.update(Math.min(dt, 1 / 30) * speed); else for (let i = 0; i < speed; i++) B.update(Math.min(dt, 1 / 30)); } // ½× runs one slowed step; paused: nothing moves
      if (phase === 'fight' && B.over && B.endT <= 0) { phase = 'result'; finish(); }
      if (res) { res.t += dt; const n = Math.min(res.lines.length, Math.floor(res.t / 0.35)); while (res.shown < n) { res.shown++; G.Sfx.play('cashTick', { i: res.shown }); }
        if (res.won && res.shown >= res.lines.length && !res.totalPlayed && res.t > res.lines.length * 0.35 + 0.25) { res.totalPlayed = true; G.Sfx.play('cashTotal'); res.coins = Array.from({ length: 26 }, (_, k) => ({ x: G.W / 2 + 120, y: 62 + 52 + res.lines.length * 19, vx: (Math.random() - 0.5) * 220, vy: -80 - Math.random() * 160, r: Math.random() * 6 })); }
        if (res.coins) for (const q of res.coins) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 420 * dt; q.r += dt * 10; } }
    },
    dbg: () => ({ placed, B, phase, cam, toScreen, speed, paused, start: () => { phase = 'fight'; B.start(); }, auto: autoDeploy }), // read-only peek for the test scripts (auto: the old Auto button, tests only)
    wheel(dy, x, y) { if (y < FH && !res) zoomAt(Math.exp(-dy * 0.0018), x, y); },
    pinch(r, mx, my, dx, dy) { if (res) return; zoomAt(r, mx, Math.min(my, FH)); cam.x -= dx / cam.z; cam.y -= dy / cam.z; clampCam(); },
    draw(c, t) {
      if (G.W > FW && cam.z < G.W / FW) clampCam();
      // pan catcher first, so everything else drawn later sits on top of it
      if (!res) G.hit(0, 20, G.W, FH - 20, { down: startPan });
      if (!res && phase === 'deploy') for (const p of placed) { const [sx, sy] = toScreen(p.x, p.y), z = cam.z; // grab area around each placed squad, under the per-unit boxes
        G.hit(sx - 18 * z, sy - 24 * z, 36 * z, 34 * z, { info: p.card, down: () => pending(() => { placed = placed.filter((q) => q !== p); build(); startDrag(p.card, p); }) }); }
      if (!res && !spellSel) fieldHits();
      c.save(); c.beginPath(); c.rect(0, 0, G.W, FH); c.clip();
      c.translate(-cam.x * cam.z, -cam.y * cam.z); c.scale(cam.z, cam.z);
      B.viewTop = cam.y + (phase === 'deploy' ? 20 : 36) / cam.z; // the world y under the title bar (and the fight's "3 vs 4"): health bars and status icons stay below it
      G.drawBattle(c, B, t);
      if (phase === 'deploy') worldDeploy(c, t);
      if (spellSel && G.input.y < FH) { const sp = G.SPELLS[spellSel.id], r0 = G.spellTier ? G.spellTier(sp, spellSel.tier || 1).r : sp.radius, r = r0 > 200 ? 30 : r0, [wx, wy] = toWorld(G.input.x, G.input.y); c.strokeStyle = '#ffd23a'; c.lineWidth = 1.5 / cam.z; c.setLineDash([3, 2]); c.beginPath(); c.ellipse(wx, wy, r, r * 0.55, 0, 0, 7); c.stroke(); c.setLineDash([]); }
      c.restore();
      // header
      { const label = `${G.BIOMES[s.stage].stage} · ${title}`; c.font = `700 12px ${G.FONT_H}`; const lw = c.measureText(label).width + 14;
        c.fillStyle = 'rgba(10,6,12,0.55)'; c.fillRect(G.W / 2 - lw / 2, 2, lw, 16); G.txt(c, label, G.W / 2, 10, kind === 'boss' ? '#ff6a5a' : kind === 'elite' ? '#ffc531' : beastCol || '#fff', 12, 'center', true, true); }
      if (phase !== 'deploy') { const a = B.units.filter((u) => u.alive && u.team === 0).length, e = B.units.filter((u) => u.alive && u.team === 1).length;
        c.fillStyle = 'rgba(10,6,12,0.55)'; c.fillRect(G.W / 2 - 30, 20, 60, 15); G.txt(c, `${a}`, G.W / 2 - 8, 27.5, '#6aa8ff', 12, 'right'); G.txt(c, 'vs', G.W / 2, 27.5, '#cfc6d8', 9, 'center'); G.txt(c, `${e}`, G.W / 2 + 8, 27.5, '#ff6a6a', 12); }
      // zoom controls
      if (!res) {
        G.button(c, '−', G.W - 80, 24, 22, 20, '#4a3e58', () => zoomAt(1 / 1.35, G.W / 2, FH / 2), { size: 14, disabled: cam.z <= Math.max(1, G.W / FW) + 0.01 });
        G.button(c, '+', G.W - 54, 24, 22, 20, '#4a3e58', () => zoomAt(1.35, G.W / 2, FH / 2), { size: 14, disabled: cam.z >= 2.99 });
        if (cam.z > 1.01) G.button(c, '1×', G.W - 28, 24, 24, 20, '#4a3e58', () => { cam.z = 1; clampCam(); }, { size: 10 });
      }
      if (!res) G.drawTraits(c, placed.map((p) => p.card), Math.round(((B.T.campX || 0) - cam.x) * cam.z) + 6 > 4 ? Math.min(150, Math.round(((B.T.campX || 0) - cam.x) * cam.z) + 6) : 4, 26, t, phase !== 'deploy');
      if (phase === 'deploy') drawDeploy(c, t); else drawFight(c, t);
      if (res) drawResult(c, t);
      if (phase !== 'deploy') drawStats(c, t);
    },
  };

  function bar(c) {
    if (G.Skin && G.Skin.woodBar) { G.Skin.woodBar(c, 0, FH, G.W, G.H - FH); return; }
    const gr = c.createLinearGradient(0, FH, 0, G.H); gr.addColorStop(0, '#3a2a22'); gr.addColorStop(1, '#22160f'); c.fillStyle = gr; c.fillRect(0, FH, G.W, G.H - FH);
    c.fillStyle = '#140c10'; c.fillRect(0, FH, G.W, 2); c.fillStyle = '#5a4030'; c.fillRect(0, FH + 2, G.W, 1);
  }
  function worldDeploy(c, t) {
    const zx = (B.T.campX || 6) + 2, ex = B.T.wallX || FW - 6;
    c.fillStyle = `rgba(61,120,255,${ghost ? 0.18 : 0.07})`; c.fillRect(zx, 22, ZX - zx, FH - 26);
    c.strokeStyle = 'rgba(120,170,255,0.75)'; c.lineWidth = 1; c.setLineDash([4, 3]); c.strokeRect(zx + 0.5, 22.5, ZX - zx - 1, FH - 27); c.setLineDash([]);
    c.fillStyle = 'rgba(255,60,60,0.05)'; c.fillRect(ZX + 40, 22, ex - ZX - 40, FH - 26);
    for (const p of placed) { c.strokeStyle = '#ffffff'; c.globalAlpha = 0.35 + Math.sin(t * 4) * 0.15; c.beginPath(); c.ellipse(p.x, p.y + 2, 16, 7, 0, 0, 7); c.stroke(); c.globalAlpha = 1; }
  }
  function drawDeploy(c, t) {
    { const [zs] = toScreen(ZX, 0), [es] = toScreen(ZX + 40, 0); if (zs > 70) G.txt(c, 'YOUR SIDE', zs - 50, 30, '#9ac0ff', 10); if (es < G.W - 120) G.txt(c, 'ENEMY', G.W - 90, 30, '#ff9a9a', 10, 'right'); }

    bar(c);
    // hand (compresses when full)
    // phone-sized cards (50×70) grow a little on big screens (G.CARD_K), upward, so they still sit inside the bottom bar
    const K = G.CARD_K || 1, hand = inHand(), cw = Math.round(50 * K), ch = Math.round(70 * K), hy = FH + 10 - Math.round((ch - 70) * 0.7), room = G.W - 190, step = Math.min(cw + 3, hand.length > 1 ? (room - cw) / (hand.length - 1) : cw);
    let hov = -1; hand.forEach((cd, i) => { if (G.over(8 + i * step, hy - 2, i === hand.length - 1 ? cw : step, ch)) hov = i; });
    const mouse = G.input.ptype === 'mouse' || !G.input.ptype;
    hand.forEach((cd, i) => { G.hit(8 + i * step, hy - 4, i === hand.length - 1 ? cw : step, ch + 6, { info: cd, down: () => pending(() => { G.Sfx.play('cardSelect'); startDrag(cd, null); }) }); });
    hand.map((cd, i) => i).sort((a, b) => (a === hov) - (b === hov)).forEach((i) => { const cd = hand[i], afford = cost() + G.UNITS[cd.id].cost <= RN.teamMax();
      G.drawCardFx(c, cd, 8 + i * step, hy, cw, ch, { time: t, dim: !afford, hover: i === hov && mouse && !G.input.drag, liftPx: 9 }); });
    if (!hand.length && !placed.length) G.txt(c, 'No units! Visit a shop.', 12, FH + 40, '#ff9a9a', 12);
    if (!hand.length && placed.length) G.txt(c, 'All cards deployed', 12, FH + 40, '#a098b0', 11);
    // team size, payout preview, buttons
    // team size: a framed counter with a banner, TEAM and a big used / max number; gold when the team is full, and it
    // flashes red when a unit doesn't fit
    const mx = G.W - 172, tm = RN.teamMax(), cu = cost(), full = cu >= tm, fa = G.time - teamFlash, blink = fa < 0.8 && (fa < 0.3 || ((fa * 6) | 0) % 2 === 0);
    const tcol = blink || cu > tm ? '#ff5a4a' : full ? '#ffd23a' : '#ffffff';
    c.fillStyle = blink ? 'rgba(90,14,14,0.85)' : 'rgba(14,8,16,0.78)'; c.fillRect(mx - 3, FH + 3, 170, 31);
    c.strokeStyle = blink ? '#ff4a4a' : full ? 'rgba(255,210,58,0.85)' : 'rgba(120,170,255,0.6)'; c.lineWidth = 1; c.strokeRect(mx - 2.5, FH + 3.5, 169, 30);
    if (G.icons.banner) c.drawImage(G.icons.banner, mx, FH + 5, 14, 14);
    G.txt(c, 'TEAM', mx + 17, FH + 12, '#b8d0ff', 12, 'left', true, true);
    G.txt(c, `${cu} / ${tm}`, G.W - 9, FH + 12, tcol, 17, 'right', true, true);
    const pw = Math.min(11, 162 / tm); for (let i = 0; i < tm; i++) { c.fillStyle = '#140c10'; c.fillRect(mx + i * pw, FH + 22, pw - 1, 9); c.fillStyle = i < cu ? (blink ? '#ff5a4a' : full ? '#ffc531' : '#3d8bff') : '#3a3040'; c.fillRect(mx + i * pw + 1, FH + 23, pw - 3, 7); }
    G.txt(c, `Unused slots pay +$${Math.max(0, tm - cu)}`, mx, FH + 39, '#7dff8a', 10);
    G.button(c, 'FIGHT!', mx + 14, FH + 44, 140, 26, '#c0402a', () => { phase = 'fight'; B.start(); }, { disabled: !placed.length, size: 15 }); // (no Auto button: place your units yourself)
    if (kind === 'tutorial' && !placed.length) G.txt(c, 'Drag your card onto the blue zone', 150, FH - 14, '#ffd23a', 13);
    if (cam.z === 1 && kind === 'tutorial') G.txt(c, 'Scroll or pinch to zoom · drag the ground to pan', G.W - 170, FH - 10, '#cfc6d8', 9, 'center');
    if (ghost) {
      const [wx] = toWorld(ghost.x, ghost.y), ok = ghost.y < FH && wx < ZX;
      c.fillStyle = ok ? 'rgba(80,150,255,0.35)' : 'rgba(255,80,80,0.3)'; c.beginPath(); c.ellipse(ghost.x, ghost.y, 20 * cam.z, 9 * cam.z, 0, 0, 7); c.fill();
      { const K = G.CARD_K || 1, gw = Math.round(50 * K), gh = Math.round(70 * K); G.drawCard(c, ghost.card, ghost.x - gw / 2, ghost.y - gh - 10, gw, gh, { time: t }); }
    }
  }
  function drawFight(c, t) {
    bar(c);
    let x = 8;
    const K = G.CARD_K || 1, cw = Math.round(46 * K), ch = Math.round(64 * K), fy = FH + 14 - Math.round((ch - 64) * 0.5), step = Math.min(cw + 3, placed.length > 1 ? (G.W - 340 - cw) / (placed.length - 1) : cw);
    placed.forEach((p) => { const alive = B.units.filter((u) => u.alive && u.team === 0 && u.card === p.card).length;
      G.drawCard(c, p.card, x, fy, cw, ch, { time: t, dim: !alive }); G.hit(x, fy, step, ch, { info: p.card });
      if (!alive) c.drawImage(G.icons.skull, x + cw / 2 - 10, fy + ch / 2 - 12, 20, 20);
      else { c.fillStyle = '#140c10'; c.fillRect(x + cw / 2 - 9, FH + 3, 18, 12); G.txt(c, `${alive}`, x + cw / 2, FH + 9, '#7dff8a', 11, 'center', false); }
      x += step; });
    x = Math.max(x + cw - step + 12, G.W - 310);
    if (s.spells.length) G.txt(c, 'SPELLS', x, fy - 6, '#d8c8ff', 10);
    s.spells.forEach((sp) => { const u = used.has(sp.uid), sel = spellSel === sp;
      G.drawCard(c, sp, x, fy + 2 - (sel ? 6 : 0), cw, ch, { time: t, dim: u || B.over, sel });
      G.hit(x, fy - 4, cw, ch + 6, { info: sp, click: () => { if (!u && !B.over) { spellSel = sel ? null : sp; G.Sfx.play('cardSelect'); } } }); x += cw + 4; });
    if (spellSel) G.txt(c, `Tap the battlefield to cast ${G.SPELLS[spellSel.id].name}`, G.W / 2, FH - 12, '#ffd23a', 12, 'center');
    // speed: ½× → 1× → 2× → 3×, and pause / resume underneath (paused: nothing moves, but details, stats and the menu still work)
    G.button(c, `${speed === 0.5 ? '½' : speed}× speed`, G.W - 92, FH + 6, 84, 24, '#5a4a6a', () => { speed = { 0.5: 1, 1: 2, 2: 3, 3: 0.5 }[speed] || 1; G.Sfx.play('cardSelect'); }, { size: 12, disabled: !!B.over });
    G.button(c, paused ? 'Resume' : 'Pause', G.W - 92, FH + 34, 84, 22, paused ? '#3d8b4a' : '#4a3e58', () => { paused = !paused; G.Sfx.play('cardSelect'); }, { size: 11, disabled: !!B.over });
    G.txt(c, `${Math.floor(B.time)}s`, G.W - 50, FH + 68, B.time > (G.SUDDEN_DEATH || 120) ? '#ff6a5a' : '#e0d8ea', 13, 'center');
    if (paused && !B.over) { c.fillStyle = 'rgba(10,6,12,0.5)'; c.fillRect(0, FH / 2 - 17, G.W, 34); G.txt(c, 'PAUSED', G.W / 2, FH / 2, '#ffd23a', 20, 'center', true, true); G.txt(c, 'tap Resume to continue', G.W / 2, FH / 2 + 12, '#cfc6d8', 8, 'center'); }
    if (B.time > (G.SUDDEN_DEATH || 120)) G.txt(c, 'SUDDEN DEATH', G.W / 2, 34, '#ff4a4a', 14, 'center', true, true);
  }
  // ---------- battle stats: a tab on the right edge slides out each unit's share of damage dealt, healing done and damage
  // tanked (raw, before armor). Live during the fight (refreshed a few times a second), and still there on the result.
  function portrait(id, tier) { // a small face crop from the unit's own sprite
    const portraits = ST.pc || (ST.pc = new Map()), k = id + '|' + tier; if (portraits.has(k)) return portraits.get(k);
    let cv = null;
    try { const d = G.UNITS[id], f = G.Art.sprite(d.sprite, tier).walk[0], fc = f.face && f.face.r ? f.face : { x: f.ax, y: f.ay * 0.35, r: Math.max(4, (f.h || f.c.height) * 0.18) };
      const sz = Math.max(8, fc.r * 2.8), [cc, g] = G.Art.canvas(16, 16); g.imageSmoothingEnabled = false;
      g.drawImage(f.c, Math.max(0, fc.x - sz / 2), Math.max(0, fc.y - sz / 2), sz, sz, 0, 0, 16, 16); cv = cc; } catch (e) { cv = null; }
    portraits.set(k, cv); return cv;
  }
  function drawStats(c, t) {
    const fdt = Math.min(0.1, Math.max(0, G.time - (ST.lt == null ? G.time : ST.lt))); ST.lt = G.time;
    ST.slide += ((ST.open ? 1 : 0) - ST.slide) * Math.min(1, fdt * 14);
    const PW = Math.min(250, Math.round(G.W * 0.42)), y0 = res ? 30 : 40, y1 = res ? G.H - 8 : FH - 6, px = Math.round(G.W - PW * ST.slide); // (y0: below the menu button and the zoom controls)
    // the tab: an arrow with a little bar chart, on the panel's left edge
    const tw = 16, th = 54, tx = px - tw, ty = Math.round((y0 + y1) / 2 - th / 2);
    c.fillStyle = 'rgba(20,12,24,0.9)'; c.fillRect(tx, ty, tw, th); c.strokeStyle = '#c9a050'; c.lineWidth = 1; c.strokeRect(tx + 0.5, ty + 0.5, tw, th - 1);
    for (let i = 0; i < 3; i++) { const bh = [5, 9, 7][i]; c.fillStyle = ['#ff8a4a', '#7dff8a', '#7ab0ff'][i]; c.fillRect(tx + 3 + i * 4, ty + 17 - bh, 3, bh); }
    G.txt(c, ST.open ? '▶' : '◀', tx + tw / 2, ty + 34, '#ffd23a', 12, 'center', false, true);
    G.hit(tx, ty, tw, th, { click: () => { ST.open = !ST.open; G.Sfx.play('cardSelect'); } });
    if (ST.slide < 0.02) return;
    G.panel(c, px, y0, PW + 6, y1 - y0, '#1c1422', '#0c080e', '#c9a050');
    G.hit(px, y0, PW + 6, y1 - y0, { click: () => {} }); // taps on the panel don't fall through to the field
    const X = px + 8, W = PW - 12;
    G.txt(c, 'BATTLE STATS', X, y0 + 11, '#ffd23a', 11, 'left', true, true);
    G.button(c, 'Yours', X + W - 98, y0 + 3, 48, 16, ST.team === 0 ? '#3d6bbf' : '#3a3040', () => { ST.team = 0; ST.at = -9; }, { size: 9 });
    G.button(c, 'Enemy', X + W - 48, y0 + 3, 48, 16, ST.team === 1 ? '#bf3d3d' : '#3a3040', () => { ST.team = 1; ST.at = -9; }, { size: 9 });
    const TABS = [['dmg', 'Damage', '#ff8a4a'], ['heal', 'Healing', '#7dff8a'], ['tank', 'Tanked', '#7ab0ff']], bw = (W - 8) / 3;
    TABS.forEach(([k, lbl, col], i) => G.button(c, lbl, X + i * (bw + 4), y0 + 22, bw, 18, ST.tab === k ? '#6a5a2a' : '#3a3040', () => { ST.tab = k; ST.at = -9; }, { size: 10 }));
    const col = TABS.find((q) => q[0] === ST.tab)[2];
    if (!ST.rows || G.time - ST.at > 0.25) { // refreshed a few times a second
      ST.at = G.time;
      ST.rows = (B.statRows ? B.statRows() : []).filter((r) => r.team === ST.team && (!r.spell || r.dmg + r.heal + r.tank > 0)).sort((a, b) => b[ST.tab] - a[ST.tab] || (a.summoned - b.summoned));
    }
    const rows = ST.rows, total = rows.reduce((a, r) => a + r[ST.tab], 0), top = Math.max(1, ...rows.map((r) => r[ST.tab]));
    G.txt(c, ST.tab === 'tank' ? 'Raw damage taken, before armor' : ST.tab === 'heal' ? 'Health restored' : 'Health removed from enemies', X, y0 + 49, '#a098b0', 9);
    G.txt(c, `Total ${Math.round(total)}`, X + W, y0 + 49, '#fff', 10, 'right', true);
    const RH = 19, ry0 = y0 + 58, fit = Math.max(1, Math.floor((y1 - 6 - ry0) / RH)), shown = rows.slice(0, rows.length > fit ? fit - 1 : fit);
    shown.forEach((r, i) => {
      const ry = ry0 + i * RH, v = r[ST.tab];
      c.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)'; c.fillRect(X - 2, ry - 1, W + 4, RH - 1);
      if (r.spell) { if (G.icons.scroll) c.drawImage(G.icons.scroll, X, ry, 16, 16); }
      else { const pc = portrait(r.id, r.tier); c.fillStyle = '#140c10'; c.fillRect(X, ry, 16, 16); if (pc) c.drawImage(pc, X, ry, 16, 16); }
      const d = r.spell ? null : G.UNITS[r.id], nm = r.spell ? 'Spells' : (G.unitName ? G.unitName(d, r.tier) : d.name);
      const nmCol = r.spell ? '#d8c8ff' : r.summoned ? '#e0b0ff' : (G.RAR[d.rarity] || {}).color || '#fff';
      G.txt(c, nm + (r.summoned ? ' (summon)' : ''), X + 20, ry + 5, nmCol, 9, 'left', true);
      const bx = X + 20, bwid = W - 20 - 40, frac = v / top;
      c.fillStyle = '#140c10'; c.fillRect(bx, ry + 11, bwid, 5); c.fillStyle = col; c.fillRect(bx + 1, ry + 12, Math.max(0, (bwid - 2) * frac), 3);
      G.txt(c, `${Math.round(v)}`, X + W, ry + 9, v > 0 ? '#fff' : '#6a6070', 10, 'right', true);
      if (total > 0 && v > 0) G.txt(c, `${Math.round((v / total) * 100)}%`, X + W - 34, ry + 5, '#a098b0', 8, 'right');
      if (r.card) G.hit(X - 2, ry - 1, W - 36, RH - 1, { info: r.card }); // hover / hold for the unit's details
    });
    if (rows.length > shown.length) G.txt(c, `+${rows.length - shown.length} more`, X + W / 2, ry0 + shown.length * RH + 6, '#a098b0', 9, 'center');
    if (!rows.length) G.txt(c, 'Nothing yet', X + W / 2, ry0 + 12, '#a098b0', 10, 'center');
  }
  function drawResult(c, t) {
    c.fillStyle = 'rgba(8,4,10,0.62)'; c.fillRect(0, 0, G.W, G.H);
    const w = 360, h = 230, x = (G.W - w) / 2, y = Math.round((G.H - h) / 2) - 13;
    G.panel(c, x, y, w, h, '#211826', '#140c10', res.won ? '#ffd23a' : '#ff4a4a');
    G.hit(x, y, w, h, { click: () => {} });
    G.button(c, ST.open ? 'Hide stats' : 'Stats', x + w - 78, y + 8, 70, 20, '#4a5a8a', () => { ST.open = !ST.open; G.Sfx.play('cardSelect'); }, { size: 10 });
    if (!res.won) {
      G.txt(c, kind === 'tame' ? 'The beast escaped' : 'DEFEAT', G.W / 2, y + 44, '#ff6a5a', 26, 'center', true, true);
      G.txt(c, kind === 'tame' ? 'No reward this time, but your camp stands.' : 'Your camp has fallen. The run is over.', G.W / 2, y + 90, '#e8d0d0', 12, 'center');
      G.button(c, kind === 'tame' ? 'Back to map' : 'Continue', G.W / 2 - 70, y + h - 46, 140, 30, '#7a4a3a', cont, { size: 13 }); return;
    }
    G.txt(c, kind === 'tame' ? 'Beast defeated!' : 'Territory claimed!', G.W / 2, y + 26, '#ffd23a', 19, 'center', true, true);
    res.lines.slice(0, res.shown).forEach(([l, v], i) => { G.txt(c, l, x + 24, y + 58 + i * 19, '#f0e4c8', 12); G.txt(c, `+$${v}`, x + w - 24, y + 58 + i * 19, '#ffd23a', 13, 'right'); });
    const done = res.shown >= res.lines.length;
    if (done) G.txt(c, `Total  +$${res.total}`, x + w - 24, y + 62 + res.lines.length * 19, '#fff', 15, 'right');
    if (done && res.tame) {
      const ty = y + 150, rolled = res.t > res.lines.length * 0.35 + 1.2;
      if (!rolled) G.txt(c, `Attempting to tame (${Math.round(res.tame.chance * 100)}%)` + '.'.repeat(1 + ((t * 4) | 0) % 3), G.W / 2, ty, '#cfe4ff', 13, 'center');
      else { if (!res.tame.rolled) { res.tame.rolled = true; G.Sfx.play(res.tame.ok ? 'tierup' : 'deny'); }
        G.txt(c, res.tame.ok ? `Tamed! ${G.unitName ? G.unitName(G.UNITS[res.tame.card.id], res.tame.card.tier || 1) : G.UNITS[res.tame.card.id].name} (${G.RAR[G.UNITS[res.tame.card.id].rarity].name}, Tier ${res.tame.card.tier || 1}) joins your army` : `It broke free and fled (${Math.round(res.tame.chance * 100)}% chance)`, G.W / 2, ty, res.tame.ok ? '#7dff8a' : '#ff9a9a', 13, 'center'); }
      if (!rolled) return;
    }
    if (res.coins) for (const q of res.coins) if (q.y < G.H + 10) { const w = Math.abs(Math.cos(q.r)) * 10 + 1; c.drawImage(G.icons.coin, q.x - w / 2, q.y - 5, w, 10); }
    if (done) G.button(c, kind === 'boss' ? 'Claim the stage' : kind === 'tame' ? 'Back to map' : 'To the shop', G.W / 2 - 75, y + h - 42, 150, 30, '#3d8b4a', cont, { size: 13 });
  }
};

// ---------- SHOPS ----------
// After a battle: Balatro layout (rerollable cards on top, relic bottom-left, packs bottom-right).
// Path merchant (special): 5 elite slots of cards and items, no rerolls, no packs.
G.ShopScene = () => {
  const RN = G.Run, s = RN.s; if (!s.shop) RN.newShop(false);
  s.resumeShop = true; RN.save(); G.townMusic();
  let flip = 1, pick = null; // tap a slot to select it (Buy appears), hover / hold for details
  let peek = null; // the Map button opens a read-only look at this stage's node map, to plan the route
  const shop = s.shop, sh = () => shop, elite = shop.special;
  const deny = (m) => { G.toast(m, '#ff7a7a'); G.Sfx.play('deny'); };
  const buyCard = (slot) => {
    if (s.money < slot.price) return deny('Not enough gold');
    const r = RN.addCard(slot.card); if (!r.ok) return deny(r.msg);
    s.money -= slot.price; slot.sold = true; G.Sfx.play(r.merged ? 'tierup' : 'buy');
    if (r.merged) G.toast(`${G.cardDef(r.merged).name} evolved to Tier ${r.merged.tier}!`, '#ffd23a'); RN.save();
  };
  const buyItem = (slot) => { if (s.money < slot.price) return deny('Not enough gold'); s.money -= slot.price; slot.sold = true; RN.buyItem(slot.item); G.Sfx.play(slot.item.type === 'gem' ? 'gem' : slot.item.type === 'relic' ? 'relic' : 'buy'); RN.save();
    if (slot.item.type === 'gem') { const g = slot.item.rarity; G.gemSel = { gi: s.gems.length - 1, rar: g }; G.toast(s.hand.some((cd) => G.UNITS[cd.id].rarity === g && (cd.tier || 1) < 3) ? 'Tap a glowing unit below to evolve it' : 'Gem saved in your pouch for later', '#ffd23a'); } };
  const reroll = () => { const cst = RN.rerollCost(shop); if (s.money < cst) return deny('Not enough gold'); s.money -= cst; sh().rerolls++; RN.fillSlots(); flip = 0; G.Sfx.play('reroll'); RN.save(); };
  const next = () => { s.shop = null; s.resumeShop = false; if (!s.map) RN.genMap(); RN.save(); G.go(G.MapScene()); };
  return {
    update(dt) { flip = Math.min(1, flip + dt * 3); },
    draw(c, t) {
      if (peek) { peek.draw(c, t); return; }
      if (G.Skin && G.Skin.shopBackdrop) G.Skin.shopBackdrop(c, t, elite);
      else { const gr = c.createLinearGradient(0, 0, 0, G.H); gr.addColorStop(0, elite ? '#2a1a34' : '#3a2418'); gr.addColorStop(1, elite ? '#140c1c' : '#1e120c'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
        c.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 0; y < G.H; y += 14) c.fillRect(0, y, G.W, 1); }
      // layout adapts to the screen: sidebar on the left, the shop counters fill the rest of the width; extra height goes into the counters
      // DH: how much taller the hand strip's cards are on a big screen (G.CARD_K); the counters above give up that height
      const DH = Math.round(G.HAND_H * (G.CARD_K || 1)) - G.HAND_H;
      const RX = 152, RW = G.W - RX - 6, EY = Math.max(0, G.H - 360), RRW = Math.round((RW - 8) * 0.42), PX = RX + RRW + 8, PW2 = RW - RRW - 8, BY = 172 + Math.round(EY * 0.55), BH = 106 + Math.round(EY * 0.45) - DH;
      // sidebar
      G.panel(c, 6, 6, 140, 272 + EY - DH, '#2a1e30', '#140c10', elite ? '#ffc531' : null);
      G.txt(c, elite ? 'ELITE MERCHANT' : 'WAR CAMP SHOP', 76, 20, elite ? '#ffc531' : '#fff', 11, 'center', true, true);
      G.txt(c, `Stage ${G.BIOMES[s.stage].stage}`, 16, 36, '#cfc6d8', 11, 'left');
      G.button(c, 'Map', 96, 27, 42, 17, '#5a4a6a', () => { if (!s.map) RN.genMap(); pick = null; peek = G.MapScene({ peek: true, close: () => { peek = null; } }); }, { size: 10 });
      G.panel(c, 14, 46, 124, 36, '#1a1220'); G.drawMoney(c, 24, 64, 16);
      G.txt(c, `Team size ${RN.teamMax()}`, 16, 96, '#b8d0ff', 11);
      G.txt(c, `Units ${s.hand.length}/10 · Spells ${s.spells.length}/${RN.spellMax()}`, 16, 112, '#e0d8ea', 10);
      s.relics.forEach((r, i) => { const rx = 16 + (i % 6) * 21, ry = 124 + ((i / 6) | 0) * 21; c.drawImage(G.icons[G.RELICS[r].icon], rx, ry, 18, 18); G.hit(rx, ry, 18, 18, { info: { relic: r } }); });
      if (elite) { G.wrap(c, 'Elite stock: rare and better cards are about 3× as likely. No rerolls, no packs.', 16, 178, 122, 10, '#d8c8a0'); }
      else { const rc = RN.rerollCost(shop); G.button(c, `Reroll $${rc}`, 16, 192 + EY - DH, 120, 32, '#3d8b4a', reroll, { disabled: s.money < rc, size: 13 }); }
      G.button(c, elite ? 'Leave' : 'Next Round', 16, 234 + EY - DH, 120, 34, '#c0602a', next, { size: 14 });
      // card / item row
      G.panel(c, RX, 6, RW, elite ? 272 + EY - DH : 160 + Math.round(EY * 0.55), '#2a1e30', '#140c10');
      // KC: taller screens; G.CARD_K: big screens draw the same-shaped cards a little larger
      const n = sh().slots.length, KC = (1 + EY / 270) * (G.CARD_K || 1), cw = elite ? Math.min(Math.round(86 * KC), Math.floor((RW - 20 - (n - 1) * 10) / n)) : Math.round(76 * KC), ch = elite ? Math.round(cw * 1.39) : Math.round(104 * KC), gap = elite ? Math.min(28, Math.max(10, (RW - 30 - n * cw) / Math.max(1, n - 1))) : Math.min(56, Math.max(30, (RW - 50 - n * cw) / Math.max(1, n - 1))), x0 = RX + (RW - (n * cw + (n - 1) * gap)) / 2, y = (elite ? 28 : 13) + Math.round(EY * 0.06);
      if (elite) G.txt(c, 'Cards', x0, 18, '#cfc6d8', 10);
      sh().slots.forEach((sl, i) => {
        const x = x0 + i * (cw + gap), k = Math.min(1, Math.max(0, flip * 1.6 - i * 0.15)), sx = Math.abs(Math.cos(k * Math.PI));
        if (sl.sold) { c.strokeStyle = 'rgba(255,255,255,0.14)'; c.setLineDash([3, 3]); c.strokeRect(x + 0.5, y + 0.5, cw, ch); c.setLineDash([]); G.txt(c, 'SOLD', x + cw / 2, y + ch / 2, '#7a6a80', 12, 'center', true, true); return; }
        const on = pick === sl, yy = y + Math.sin(t * 2 + i) * 1.5;
        if (k < 1) { c.save(); c.translate(x + cw / 2, 0); c.scale(Math.max(0.05, sx), 1);
          if (k <= 0.5) G.drawCardBack(c, -cw / 2, yy, cw, ch, '#6a4a8a'); else if (sl.item) G.drawItem(c, sl.item, -cw / 2, yy, cw, ch, t); else G.drawCard(c, sl.card, -cw / 2, yy, cw, ch, { time: t, sel: on });
          c.restore(); }
        else G.drawCardFx(c, sl.card || sl, x, yy, cw, ch, { time: t, sel: on, item: sl.item, key: sl, liftPx: 8 });
        if (on && sl.item) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(x - 2, yy - 9, cw + 4, ch + 4); }
        G.hit(x, y, cw, ch, { info: sl.item ? { item: sl.item } : sl.card, click: () => { pick = on ? null : sl; G.Sfx.play('cardSelect'); } });
        if (on) G.button(c, `Buy $${sl.price}`, x + 6, y + ch + 6, cw - 12, 24, '#3d8b4a', () => { pick = null; sl.item ? buyItem(sl) : buyCard(sl); }, { disabled: s.money < sl.price, size: 13 });
        else { G.panel(c, x + 16, y + ch + 8, cw - 32, 20, '#1a1220'); G.txt(c, `$${sl.price}`, x + cw / 2, y + ch + 18, s.money >= sl.price ? '#ffd23a' : '#b06a5a', 14, 'center'); G.hit(x, y + ch + 6, cw, 24, { click: () => { pick = sl; G.Sfx.play('cardSelect'); } }); }
        if (sl.item) { const nm = sl.item.type === 'gem' ? `Evolves ${/^[aeiou]/i.test(G.RAR[sl.item.rarity].name) ? 'an' : 'a'} ${G.RAR[sl.item.rarity].name.toLowerCase()} unit` : RN.itemInfo(sl.item).name; G.wrap(c, nm, x + cw / 2, y + ch + 38, cw + 10, 9, sl.item.type === 'gem' ? G.RAR[sl.item.rarity].color : '#e0d8ea', 1.1, 'center'); return; }
        const st = RN.canAdd(sl.card); if (st === 'merge') G.txt(c, 'EVOLVES', x + cw / 2, y + ch + 35, '#7dff8a', 10, 'center', true, true); else if (on && st !== 'ok') G.txt(c, st, x + cw / 2, y + ch + 35, '#ff9a8a', 9, 'center');
      });
      if (elite) {
        G.txt(c, 'Items', x0 + sh().slots.findIndex((o) => o.item) * (cw + gap), 18, '#cfc6d8', 10);
        G.wrap(c, 'Gemstones evolve a unit without a duplicate. Relics last the whole run. The Muster Horn adds +1 team size.', RX + 20, 210 + Math.round(EY * 0.6), RW - 40, 11, '#d8cce0');
      } else {
        // relic (bottom-left) + packs (bottom-right)
        G.panel(c, RX, BY, RRW, BH, '#2a1e30', '#140c10'); G.txt(c, 'RELIC', RX + 10, BY + 12, '#ffc531', 11, 'left', true, true);
        const RY = BY + 22 + Math.round((BH - 106) / 2);
        if (sh().relic) {
          const r = G.RELICS[sh().relic];
          G.drawRelic(c, r, RX + 10, RY, 58, 78, t); G.hit(RX + 10, RY, 58, 78, { info: { relic: sh().relic } });
          G.txt(c, r.name, RX + 76, RY + 8, '#fff', 11); G.wrap(c, r.desc, RX + 76, RY + 22, RRW - 84, 9, '#d8cce0', 1.15);
          const rp = sh().relicPrice || 20;
          G.button(c, `$${rp}`, RX + 76, RY + 58, 62, 20, '#b08a2a', () => { if (s.money < rp) return deny('Not enough gold'); s.money -= rp; s.relics.push(sh().relic); sh().relic = null; G.Sfx.play('relic'); RN.save(); }, { disabled: s.money < rp, size: 13 });
        } else G.txt(c, 'Sold out', RX + RRW / 2, RY + 36, '#7a6a80', 12, 'center');
        G.panel(c, PX, BY, PW2, BH, '#2a1e30', '#140c10'); G.txt(c, 'BOOSTER PACKS', PX + 10, BY + 12, '#ffc531', 11, 'left', true, true);
        const np = sh().packs.length, sw = (PW2 - 10) / Math.max(1, np), wide = np <= 2 || sw >= 128, PYo = Math.round((BH - 106) / 2);
        sh().packs.forEach((p, i) => {
          const n = (p.kind === 'spell' ? 3 : 4) + (RN.has('bigpacks') ? 1 : 0) + (p.jumbo ? 2 : 0);
          // like the cards above: a price plate under each pack; tap the pack (or its price) and a green Buy appears there
          const top = wide ? 18 : 15, pw = Math.max(30, Math.min(wide ? 56 : 46, Math.floor((BH - top - 30) / 1.43))), ph = Math.round(pw * 1.43);
          const x = wide ? PX + 14 + i * sw : PX + 5 + i * sw + (sw - pw) / 2, y2 = BY + top + Math.max(0, Math.round((BH - top - 30 - ph) / 2));
          if (p.sold) { G.txt(c, 'SOLD', x + pw / 2, y2 + ph / 2, '#7a6a80', 12, 'center', true, true); return; }
          const on = pick === p, hov = G.over(x, y2, pw, ph), py = y2 - (hov || on ? 4 : 0) + Math.sin(t * 2 + i * 2) * 1.5;
          if (on) { c.save(); c.shadowColor = '#fff6c0'; c.shadowBlur = 12; c.fillStyle = 'rgba(255,246,192,0.35)'; c.fillRect(x + 2, py + 2, pw - 4, ph - 4); c.restore(); }
          if (G.drawPack) G.drawPack(c, p.kind, x, py, pw, ph, t, { hover: hov || on, jumbo: p.jumbo });
          else G.drawCardBack(c, x, py, pw, ph, p.kind === 'spell' ? '#3d6bff' : '#c0402a', '');
          if (p.jumbo) { c.save(); c.translate(x + pw / 2, py + 9); c.fillStyle = '#140c10'; c.fillRect(-21, -6, 42, 12); c.fillStyle = '#ffc531'; c.fillRect(-20, -5, 40, 10); G.txt(c, 'JUMBO', 0, 0.5, '#3a1a00', 8, 'center', false, true); c.restore(); }
          const buy = () => { if (s.money < p.price) return; s.money -= p.price; p.sold = true; RN.save(); G.go(G.PackScene(p.kind, RN.packCards(p.kind, p.jumbo), { jumbo: p.jumbo, after: () => G.go(G.ShopScene()) })); };
          if (wide) { G.txt(c, p.kind === 'spell' ? 'Magic' : 'Creature', x + pw + 10, y2 + 12, p.jumbo ? '#ffc531' : '#fff', 12); G.txt(c, `1 of ${n} ${p.kind === 'spell' ? 'spells' : 'units'}`, x + pw + 10, y2 + 28, '#d8cce0', 10); }
          const bw = Math.min(wide ? 72 : sw - 6, Math.max(pw + 10, 60)), bx = Math.round(x + pw / 2 - bw / 2), byy = y2 + ph + 5;
          if (on) G.button(c, `Buy $${p.price}`, bx, byy, bw, 22, '#3d8b4a', () => { pick = null; buy(); }, { disabled: s.money < p.price, size: 12 });
          else { G.panel(c, bx + 8, byy + 1, bw - 16, 20, '#1a1220'); G.txt(c, `$${p.price}`, x + pw / 2, byy + 11, s.money >= p.price ? '#ffd23a' : '#b06a5a', 13, 'center'); G.hit(bx, byy, bw, 22, { click: () => { pick = p; G.Sfx.play('cardSelect'); } }); }
          G.hit(x, y2, pw, ph, { info: { pack: p, n }, click: () => { pick = on ? null : p; G.Sfx.play('cardSelect'); } });
        });
      }
      G.drawHandStrip(c, t, 284 + EY);
    },
  };
};
G.drawRelic = (c, r, x, y, w, h, t) => {
  c.fillStyle = '#140c10'; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = '#c8a040'; c.fillRect(x, y, w, h);
  const gr = c.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, w); gr.addColorStop(0, '#4a3a5a'); gr.addColorStop(1, '#1a1220'); c.fillStyle = gr; c.fillRect(x + 3, y + 3, w - 6, h - 6);
  const s = Math.max(2, Math.floor(w / 22)); c.drawImage(G.icons[r.icon], x + w / 2 - 8 * s, y + h / 2 - 8 * s + Math.sin(t * 2) * 2, 16 * s, 16 * s);
};
