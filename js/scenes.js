// ===== WARCAMP — deploy + battle (zoom/pan, traits) + rewards, and the shops =====
G.battleSpeed = (v) => { if (v != null) { G._bspd = v; try { localStorage.setItem('warcamp.speed', String(v)); } catch (e) {} return v; }
  if (G._bspd == null) { let k = 1; try { k = parseFloat(localStorage.getItem('warcamp.speed')) || 1; } catch (e) {} G._bspd = [0.5, 1, 2, 3].includes(k) ? k : 1; } return G._bspd; }; // the battle speed you last picked
// the controls of a battle, the same ones at the same place in a run and in the sandbox (user, 28 Dec: "Make sandbox UI have the ability to choose battle speed before the battle, and move the in-battle controls to the same spot as normal battles have them")
G.fightPouch = (c, x, TY, TCH, FH, w, col, rim) => { const y = TY - 2, h = Math.min(TCH + 4, FH + 81 - y); c.fillStyle = col || 'rgba(20,12,24,0.85)'; c.fillRect(x, y, w, h); c.lineWidth = 1; c.strokeStyle = rim || 'rgba(201,160,80,0.55)'; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); return h; };
G.speedPicks = (c, x, y, h, speed, set) => [0.5, 1, 2, 3].forEach((v, k) => { const on = speed === v, bx = x + k * 21.5; // before the fight: ½ 1 2 3
  G.button(c, `${v === 0.5 ? '½' : v}×`, bx, y, 20, h, on ? '#b07a1e' : '#4a3e58', () => { set(v); G.battleSpeed(v); G.Sfx.play('cardSelect'); }, { size: on ? 12 : 11 });
  if (on) { c.strokeStyle = '#ffd23a'; c.lineWidth = 1; c.strokeRect(bx - 0.5, y - 0.5, 21, h + 2); } });
G.fightCtl = (c, { TY, TCH, FH, speed, paused, B, speedTo, pause }) => { const CW = 92, px = G.W - 8 - CW, ph = G.fightPouch(c, px, TY, TCH, FH, CW), by = TY + 3, bh = Math.floor((ph - 26) / 2); // in it: speed, pause, the clock
  const sp = `${speed === 0.5 ? '½' : speed}× speed`; G.button(c, sp, px + 5, by, CW - 10, bh, '#5a4a6a', () => { const v = { 0.5: 1, 1: 2, 2: 3, 3: 0.5 }[speed] || 1; speedTo(v); G.battleSpeed(v); G.Sfx.play('cardSelect'); }, { size: 12, disabled: !!B.over });
  G.button(c, paused ? 'Resume' : 'Pause', px + 5, by + bh + 4, CW - 10, bh, paused ? '#3d8b4a' : '#4a3e58', () => { pause(); G.Sfx.play('cardSelect'); }, { size: 12, disabled: !!B.over, as: [sp, CW - 10] }); // (both in letters of one size)
  G.clockNum(c, `${Math.floor(B.time)}s`, px + CW / 2, TY - 2 + ph - 9, B.time > (B.bell || G.SUDDEN_DEATH || 120) ? '#ff6a5a' : '#e0d8ea', 13); return px; };
G.FIELD_H = G.FIELD_H || 272; G.ZONE_X = 300; // ZONE_X is for a 640-wide field; battles scale it to their width

// trait chips (left side of the battlefield): a small tile per trait with its icon, the count fielded and a pip per
// threshold (filled when reached), two to a row. Name and bonuses show on hover / press-and-hold; a tap opens the full card
G.drawTraits = (c, cards, x, y, t, activeOnly, right) => { // (right: they fill up from the right, for the side over there: js/sandbox.js)
  if (!G.activeTraits || !cards.length) return;
  const list = G.activeTraits(cards).filter((tr) => tr.count > 0 && (!activeOnly || tr.level > 0)).slice(0, 12);
  const W = 38, H = 14, GX = 2, GY = 2, COLS = 2;
  list.forEach((tr, i) => {
    const xx = x + (right ? COLS - 1 - (i % COLS) : i % COLS) * (W + GX), yy = y + Math.floor(i / COLS) * (H + GY), on = tr.level > 0, col = tr.color || (G.TRAITS[tr.id] || {}).color || '#ffd23a';
    c.fillStyle = 'rgba(12,8,14,0.78)'; c.fillRect(xx, yy, W, H);
    if (on) { c.globalAlpha = 0.28; c.fillStyle = col; c.fillRect(xx, yy, W, H); c.globalAlpha = 1; }
    c.strokeStyle = on ? col : 'rgba(120,110,135,0.55)'; c.lineWidth = 1; c.strokeRect(xx + 0.5, yy + 0.5, W - 1, H - 1);
    const ic = G.traitIcon(tr.id) || G.icons[tr.icon || (G.TRAITS[tr.id] || {}).icon];
    if (ic) { const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.globalAlpha = on ? 1 : 0.5; c.drawImage(ic, xx + 1, yy + 1, 12, 12); c.globalAlpha = 1; c.imageSmoothingEnabled = sm; }
    const th = tr.thresholds || [], px = xx + W - 3 - th.length * 4;
    th.forEach((_, k) => { const reached = tr.level > k; c.fillStyle = '#140c10'; c.fillRect(px + k * 4, yy + 4, 3, 6); c.fillStyle = reached ? '#ffd23a' : 'rgba(150,140,165,0.45)'; c.fillRect(px + k * 4 + (reached ? 0 : 1), yy + (reached ? 4 : 5), reached ? 3 : 1, reached ? 6 : 4); });
    { const n = `${tr.count}`; c.font = `700 10px ${G.FONT}`; c.textBaseline = 'middle'; const m = c.measureText(n); // centre the digits' actual ink in the badge (a 'middle' baseline sits digits low)
      const dy = m.actualBoundingBoxAscent != null ? (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 : 0;
      void dy; G.txt(c, n, px - 2, yy + H / 2, on ? '#fff' : '#a098b0', 10, 'right'); }
    G.hit(xx, yy, W, H, { info: { trait: tr }, click: () => G.traitPopup(tr) });
  });
};
G.traitPopup = (tr) => {
  const T = G.TRAITS && G.TRAITS[tr.id];
  G.popup = { over: !!G.overlay, draw(c) {
    // (every sentence in the size of the others, js/pixfont.js; the panel is as wide and as tall as they need)
    const B = G.bodyPx(), lh = B * 1.22, PW = Math.round(360 * Math.max(1, Math.min(1.25, B / 11))), r = G.relicOf && G.relicOf(tr.id), F = (s, w, z) => G.proseFit(c, s, w, z ? { size: z } : {});
    const lay = (z) => { const L = [], add = (h, fn) => { L.push([y, fn]); y += h; }; let y = 0; const k = (z || B) * 1.22;
      if (T && T.about) { const f = F(T.about, PW - 36, z); add(f.h + 6, (x, yy) => G.prose(c, '', x + 18, yy, 0, { fit: f, col: '#d8cce0' })); } // (what every unit of the class does, synergy or not)
      (T ? T.thresholds : tr.thresholds).forEach((th, i) => { const on = tr.level === i + 1, f = F(T && T.levels ? T.levels[i] : tr.desc, PW - 76, z); add(f.h + 9, (x, yy) => { c.fillStyle = 'rgba(216,204,224,0.2)'; c.fillRect(x + 18, Math.round(yy - k / 2 + 3), PW - 36, 1); yy += 9; /* (a fine line above every level) */ G.txt(c, `(${th})`, x + 18, yy, on ? '#ffd23a' : '#8a8098', z || B); G.prose(c, '', x + 56, yy, 0, { fit: f, col: on ? '#fff' : '#b0a8c0' }); }); });
      if (r) { const f = F(r.desc, PW - 76, z); add(9 + k + f.h, (x, yy) => { const ic = G.icons[r.icon]; c.fillStyle = 'rgba(255,210,58,0.35)'; c.fillRect(x + 18, Math.round(yy - k / 2 + 3), PW - 36, 1); yy += 2; if (ic) c.drawImage(ic, x + 20, yy + 5, 24, 24); G.txt(c, r.name, x + 56, yy + 7, '#ffd23a', z || B, 'left', true); G.prose(c, '', x + 56, yy + 7 + k, 0, { fit: f, col: '#fff2c0' }); }); } // your relic for this species: always on
      return { L, h: y }; };
    let q = lay(); if (62 + q.h + 34 > G.H - 12) q = lay(G.bodyMin(11)); const PH = Math.max(r ? 252 : 200, Math.round(62 + q.h + 34)), X = Math.round((G.W - PW) / 2), Y = Math.round((G.H - PH) / 2); void lh;
    G.panel(c, X, Y, PW, PH, '#211826', '#140c10', '#ffd23a'); G.hit(X, Y, PW, PH, { click: () => {} });
    { const ic = G.traitIcon(tr.id); if (ic) { const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(ic, X + 14, Y + 11, 36, 36); c.imageSmoothingEnabled = sm; } }
    G.txt(c, tr.name, X + 58, Y + 20, '#ffd23a', 16, 'left', true, true);
    G.txt(c, tr.kind === 'species' ? 'Species trait' : 'Class trait', X + 58, Y + 39, '#b8d0ff', G.bodyPx('note', 11));
    G.txt(c, `Fielded: ${tr.count}`, X + PW - 18, Y + 20, '#fff', G.bodyPx('note', 11), 'right');
    for (const [dy, fn] of q.L) fn(X, Y + 62 + dy);
    G.button(c, 'Close', X + PW - 100, Y + PH - 30, 84, 22, '#5a4a6a', () => (G.popup = null), { size: 11 });
  } };
};

// keep: the result screen of a fight already finished (mark().st, js/resume.js): the survivors stand on the field, the box is up
G.BattleScene = (kind, col = 0, keep = null) => {
  const RN = G.Run, s = RN.s, seed = (s.seed + s.visited.length * 977 + s.stats.wins * 31) | 0;
  // the battlefield is sized to the screen when the battle starts: wider phones get a wider field, taller tablets a taller one
  const FW = Math.max(640, Math.ceil(G.W)), FH = Math.max(272, G.FIELD_H), ZX = Math.round(G.ZONE_X * FW / 640), EDX = FW - 640, EKY = FH / 272;
  const TK = G.handK(), TCW = Math.round(G.HAND_W * TK), TCH = Math.round(G.HAND_H * TK), TY = FH + 80 - TCH, BT = TY - G.handPad(); // the velvet box, as at Snik's (js/ui.js G.drawHandStrip, G.handPad): its cards' size and top edge, and the box's own (its rail stands a little over the field)
  const TURN = keep ? [] : G.Traitor.turn(kind); // a recruit from the road who has gone over to them (js/traitor.js)
  const enemies = (keep ? keep.foes : G.Traitor.place(RN.armyFor(kind, col), TURN)).map((e) => (keep ? Object.assign({}, e, { x: e.x * FW - EDX, y: e.y * FH / EKY }) : e)).map((e) => Object.assign({}, e, { x: e.x + EDX, y: Math.round(e.y * EKY) }));
  for (const e of enemies) if (e.card && (e.card.boss || e.card.lead) && e.card.skull == null) e.card.skull = G.skullFor ? G.skullFor(kind) : 'boss'; // the skull by its bar: world boss, miniboss or none (js/fx.js)
  const AMB = kind === 'ambush' && !keep && G.Ambush ? G.Ambush.make({ enemies, FW, FH, ZX }) : null; // ambush: hides the war party, then springs it (js/ambush.js)
  const NIGHT = !keep && kind !== 'tutorial' && G.chal('dark') ? G.Challenge.night(FW, FH, ZX) : null; // (they stand in the dark until the fight begins: js/challenges.js)
  const SEAK = G.Sea && G.Sea.kinds && G.Sea.kinds[kind] ? kind : null; // a fight at sea, on the ship's deck (js/sea.js)
  const SCENE = !SEAK && G.sceneFor ? G.sceneFor(kind, enemies, s.stage) : null; // what stands on the enemy's side: their camp, a beast den, the boss's castle (js/scenery.js)
  const ORC = G.FinalBoss && !keep ? G.FinalBoss.scene(kind, s, () => B, () => { res = null; phase = 'fight'; view = false; }) : null; // the final boss the run drew and his false victory (js/finalboss.js, js/units/miasmar.js and friends)
  G.setMusic((SEAK || kind === 'sirens') && G.Sea.tune ? G.Sea.tune(kind) : kind === 'boss' ? (s.stage >= G.BIOMES.length - 1 ? 'final' : 'boss') : 'battle' + G.world());
  let overAt = 0, placed = [], B = null, phase = 'deploy', speed = G.battleSpeed(), paused = false, // speed carries over from the last fight (and across sessions)
       spellSel = null, spellDrag = null, used = new Set(), res = null, ghost = null,
       view = false; // after the fight: the result box tucked away to look over the field (survivors hoverable)
  // deploy rebuilds the battle on every change: each body keeps its wingbeat and its whips / chains in mid-swing, so nobody twitches
  const keepPose = (A, Bn) => { const key = (u, i) => u.team + ':' + (u.card.uid || '') + ':' + u.card.id + ':' + i, seen = new Map(), at = (u) => { const k = u.team + ':' + (u.card.uid || '') + ':' + u.card.id, n = seen.get(k) || 0; seen.set(k, n + 1); return key(u, n); };
    const old = new Map(); for (const u of A.units) old.set(at(u), u); seen.clear();
    for (const u of Bn.units) { const o = old.get(at(u)); if (!o || o.x !== u.x || o.y !== u.y) continue; for (const f of ['_wsd', '_wp', '_ropes']) if (o[f] != null) u[f] = o[f]; } };
  const MUL = () => (RN.has('whetstone') ? 1.15 : RN.has('roughstone') ? 1.07 : 1), boon = !keep && G.nextBoon ? G.nextBoon() : null;
  // (every unit set down, moved or taken back makes the battle anew, and until v0.9.275 the whole field with it: some two hundred pictures thrown away and two hundred new ones sent to the graphics chip, twice for every move. User, 2 Jan, with a list of 58 ms frames: "Shuddering before the
  // battle when moving units"; and two minutes later his phone took the chip away. Nothing has happened on that field yet: it stays)
  const build = () => { const prev = B, field = prev && prev.T && !prev.started && phase === 'deploy' ? prev.T : undefined; B = G.Battle({ terrain: field, biome: s.stage, seed, allies: placed, enemies, atkMul: MUL(), tutorial: kind === 'tutorial', fortress: kind === 'elite', w: FW, h: FH, ship: SEAK, scene: SCENE, throne: !!(G.FinalBoss && G.FinalBoss.isFinal(kind, s)), open: kind === 'ambush' || kind === 'tame' || (G.FinalBoss && G.FinalBoss.isFinal(kind, s)) }); /* (open: no camp of ours on this field, nor before the throne itself: user, 31 Dec, "3-3 final boss battleground doesnt need our camp outside of it") */ if (AMB) AMB.hide(B); if (NIGHT && phase === 'deploy') NIGHT.hide(B); if (SEAK) G.Sea.setup(B, SEAK); if (prev) keepPose(prev, B); else if (G.Eight) G.Eight.fresh(); if (G.Eight) { G.Eight.prewarm(B.units); if (!prev && phase === 'deploy') G.Eight.cards(s.hand); } B.boon = boon; B.ofRun = !keep; };
  // a card still in the box before the fight: what it would have beside the units that stand on the field now (their species and class bonuses count it in, your relics,
  // the Elder's crown). One info object per card, so its details stay put; worked out anew only when the team on the field changes
  const plans = { key: '', m: new Map() }, planInfo = new Map();
  const planOf = (cd) => { const key = placed.map((p) => p.card.uid + '.' + (p.card.tier || 1)).join() + '|' + s.relics.length; if (key !== plans.key) { plans.key = key; plans.m.clear(); }
    let q = plans.m.get(cd); if (!q || q.tier !== (cd.tier || 1)) { let b = null; try { b = G.fieldUnits(placed.map((p) => p.card).concat([cd]), { atkMul: MUL() }); b.boon = boon; b.dry = true; } catch (e) { b = null; } plans.m.set(cd, (q = { tier: cd.tier || 1, b, u: b && b.units.find((u) => u.card === cd) })); } return q; };
  const planned = (cd) => { let i = planInfo.get(cd); if (!i) { i = Object.assign({ kind: 'unit' }, cd); Object.defineProperty(i, 'live', { get: () => planOf(cd).u || null, enumerable: false }); Object.defineProperty(i, 'liveB', { get: () => planOf(cd).b, enumerable: false }); planInfo.set(cd, i); } i.tier = cd.tier; return i; };
  let faces = null; const faceOf = (cd) => { if (!faces) { faces = new Map(); for (const u of B.units) if (u.team === 0 && !u.summoned && u.card && !faces.has(u.card)) faces.set(u.card, G.liveStats(u, B)); } return faces.get(cd) || null; }; // (in the fight: what each card of yours went in with)
  const planField = (cd) => { const u = B.units.find((q) => q.card === cd); if (!u) return cd; if (!liveInfo.has(u)) liveInfo.set(u, Object.assign({ kind: 'unit' }, u.card, { live: u, liveB: B })); return liveInfo.get(u); };
  const enemyInfo = new Map(); // stable info objects so hover details don't flicker
  let sidN = 0; const statusInfo = new Map(); // one info object per unit + icon, so a hovered status tip stays put while its numbers tick
  const liveInfo = new Map(); // viewing the field: one info object per unit, carrying the unit itself (its current HP)
  // your card in the fight tells what its unit on the field tells, health and all (user, 29 Dec: "Clicking on the cards info in your inventory should give you the same description as the live fighting unit when you hover the unit itself,
  // when you're in an active battle"): the very same details. Of a squad it is the first who still stands, and stays him until he falls; of a card with nobody left, the last of them
  const stands = new WeakMap(), fighter = (cd) => { let q = stands.get(cd); if (!q || q.B !== B || !q.u || !q.u.alive) { const u = B.units.find((v) => v.alive && v.card === cd) || (q && q.B === B && q.u) || B.units.find((v) => v.card === cd); if (!u) return cd; stands.set(cd, (q = { B, u })); }
    if (!liveInfo.has(q.u)) liveInfo.set(q.u, Object.assign({ kind: 'unit' }, q.u.card, { live: q.u, liveB: B })); return liveInfo.get(q.u); };
  build();
  const figs = G.Easel ? G.Easel.cards(s.hand) : null; // (js/easel.js)
  const cost = () => placed.reduce((a, p) => a + RN.costIn(p.card), 0);
  const slid = new WeakMap(); // (where each card of the box was last drawn: they slide together when one leaves)
  const inHand = () => s.hand.filter((c) => !placed.some((p) => p.card === c));
  const barred = (card) => G.Challenge.bars(card, placed); // (why a challenge keeps this card off the field just now, or null: js/challenges.js)
  // units stand where they stood at the start of the last fight: sold cards are gone from the hand (skipped), new ones wait
  // in it. Spots are kept as fractions of the deploy zone, so a wider phone, a ship's deck or a fortress field still fits them
  const zone = () => ({ minX: (B.T.campX || 6) + 8, x1: ZX - 10, y0: B.T.Y0 != null ? B.T.Y0 + 2 : 40, y1: B.T.Y1 != null ? B.T.Y1 : FH - 14 });
  const remember = () => { const z = zone(); s.lastPlace = {};
    placed.forEach((p, i) => { s.lastPlace[p.card.uid] = { fx: +((p.x - z.minX) / Math.max(1, z.x1 - z.minX)).toFixed(4), fy: +((p.y - z.y0) / Math.max(1, z.y1 - z.y0)).toFixed(4), i }; });
    RN.save(); };
  const restore = () => { const L = s.lastPlace; if (!L || kind === 'tutorial') return; const z = zone(), cl = (v) => Math.max(0, Math.min(1, v || 0));
    for (const cd of s.hand.filter((c) => c.kind !== 'spell' && L[c.uid] && G.UNITS[c.id]).sort((a, b) => L[a.uid].i - L[b.uid].i)) {
      if (cost() + RN.costIn(cd) > RN.teamMax() || barred(cd)) continue; // over the team size now: the rest wait in the hand, in the old order
      const m = L[cd.uid]; placed.push({ card: cd, x: Math.round(z.minX + cl(m.fx) * (z.x1 - z.minX)), y: Math.round(z.y0 + cl(m.fy) * (z.y1 - z.y0)) }); }
    if (placed.length) build(); };
  if (keep) { // (the dead are gone: as many of each card stand as were left)
    placed = keep.ours.map((e) => ({ card: s.hand.find((c) => c.uid === e.card.uid) || e.card, x: e.x * FW, y: e.y * FH, n: e.n })); build();
    const left = new Map(); for (const e of keep.ours.concat(keep.foes)) left.set(e.card.uid, e.n);
    B.units = B.units.filter((u) => { const n = left.get(u.card.uid); if (n == null) return true; left.set(u.card.uid, n - 1); return n > 0; });
    phase = 'result'; B.over = true; B.endT = 0; B.winner = keep.res.won ? 0 : 1; res = Object.assign({}, keep.res, { shown: keep.res.lines.length, t: 99, totalPlayed: true }); if (res.tame) { res.tame.rolled = res.tame.pick !== ''; res.pt = 99; }
  } else restore();
  const beast = (kind === 'tame' || kind === 'mimic') && enemies[0] ? G.UNITS[enemies[0].card.id] : null, beastCol = beast ? G.RAR[beast.rarity].color : null; // the den's alpha: what you can tame
  const bounty = kind === 'tame' && G.Bounty ? G.Bounty.of() : null; // (the price on its head: js/bounty.js)
  const title = kind === 'mimic' && beast ? (G.Treasure && G.Treasure.fightTitle && G.Treasure.fightTitle()) || `${beast.name}!` : beast ? (bounty ? `Wanted: ${G.unitName ? G.unitName(beast, enemies[0].card.tame || 1) : beast.name} · ${G.Bounty.says(bounty)}` : `Tame ${/^[aeiou]/i.test(G.RAR[beast.rarity].name) ? 'an' : 'a'} ${G.RAR[beast.rarity].name} Beast: ${G.unitName ? G.unitName(beast, enemies[0].card.tame || 1) : beast.name}`) : { tutorial: 'First Skirmish', battle: 'Battle', elite: 'Fortress Assault', boss: (NIGHT && 'Boss') || (G.FinalBoss && G.FinalBoss.isFinal(kind, s) && G.FinalBoss.intro(s)) || (G.bossTitle && G.bossTitle(s.stage)) || 'BOSS', tame: 'Wild Beast', ambush: 'Scouts on the Road', mimic: 'Mimic', bush: 'Caught in the Bushes!' }[kind] || (SEAK ? G.Sea.kinds[SEAK].title : kind);

  // ---- camera: wheel / pinch to zoom, drag empty ground to pan ----
  const cam = { z: 1, x: 0, y: 0 };
  let teamFlash = -9; // when a placement was refused for team size: the counter flashes red
  const ST = { open: false, tab: 'dmg', team: 0, slide: 0, rows: null, at: -9 }; // the battle-stats panel (right edge)
  const toWorld = (sx, sy) => [cam.x + sx / cam.z, cam.y + sy / cam.z];
  const toScreen = (wx, wy) => [(wx - cam.x) * cam.z, (wy - cam.y) * cam.z];
  const clampCam = () => { cam.z = Math.max(Math.max(1, G.W / FW), Math.min(3, cam.z)); cam.x = Math.max(0, Math.min(Math.max(0, FW - G.W / cam.z), cam.x)); cam.y = Math.max(0, Math.min(FH - FH / cam.z, cam.y)); };
  const zoomAt = (f, sx, sy) => { const [wx, wy] = toWorld(sx, sy); cam.z *= f; clampCam(); cam.x = wx - sx / cam.z; cam.y = wy - sy / cam.z; clampCam(); };

  function tryPlace(card, wx, wy, from) { // (from: it stood here already and was moved: it keeps its place in the order they were set down)
    const minX = (B.T.campX || 6) + 8;
    if (wy > FH - 8 || wx > ZX || wx < minX - 6) return false;
    { const why = barred(card); if (why) { G.toast(why, '#ff7a7a'); G.Sfx.play('deny'); return false; } }
    if (cost() + RN.costIn(card) > RN.teamMax()) { teamFlash = G.time; G.toast(`Not enough team size (${cost()}/${RN.teamMax()})`, '#ff7a7a'); G.Sfx.play('deny'); return false; }
    placed.splice(from && from.at != null ? from.at : placed.length, 0, { card, x: Math.max(minX, Math.min(ZX - 10, wx)), y: Math.max(B.T.Y0 != null ? B.T.Y0 + 2 : 40, Math.min(B.T.Y1 != null ? B.T.Y1 : FH - 14, wy)) }); build(); G.Sfx.play('place'); G.Sfx.play('cardPlace'); return true;
  }
  function autoDeploy() {
    const cards = inHand().sort((a, b) => G.UNITS[b.id].cost * (b.tier || 1) - G.UNITS[a.id].cost * (a.tier || 1));
    for (const cd of cards) {
      const d = G.UNITS[cd.id]; if (cost() + RN.costIn(cd) > RN.teamMax() || barred(cd)) continue;
      const n = placed.length, x = d.ranged ? Math.max(90, (B.T.campX || 0) + 30) + (n % 2) * 30 : d.rogue ? 200 : 230 + (n % 2) * 30, y = 60 + ((n * 67) % 180);
      placed.push({ card: cd, x, y });
    }
    build(); G.Sfx.play('place');
  }
  function startDrag(card, from) { // from: null (hand) or the placed entry being moved
    G.input.drag = { keep: true, // (js/core.js: neither a slow start nor a second finger takes the card away)
      move: (x, y) => { ghost = { card, x, y }; },
      drop: (x, y, moved) => {
        ghost = null;
        if (!moved && !from) return;
        const [wx, wy] = toWorld(x, y);
        if (!(y < BT && tryPlace(card, wx, wy, from)) && from) { G.Sfx.play('card'); }
      },
      cancel: () => { ghost = null; if (from) { placed.splice(from.at != null ? from.at : placed.length, 0, from); build(); } },
    };
    ghost = { card, x: G.input.x, y: G.input.y };
  }
  // a spell card in the fight: a tap picks it (then tap the field, as before); pressing and dragging carries it out onto
  // the battlefield and casts it where it's let go. Let go back over the bar (or off the field) and nothing is spent
  function spellPress(sp) {
    if (RP || used.has(sp.uid) || B.over) return;
    G.input.drag = { keep: true, spell: true,
      move: (x, y) => { if (!G.input.moved) return; if (!spellDrag) { spellSel = null; G.Sfx.play('cardSelect'); } spellDrag = { sp, x, y }; },
      drop: (x, y, moved) => { const d = spellDrag; spellDrag = null;
        if (!moved || !d) { spellSel = spellSel === sp ? null : sp; G.Sfx.play('cardSelect'); return; } // a tap
        if (y < BT && !B.over && !used.has(sp.uid)) { const [wx, wy] = toWorld(x, Math.max(24, y)); /* (over the title: at the field's upper edge) */ B.castSpell(sp.id, wx, wy, sp.tier || 1, B._echo === sp.uid); spent(sp); }
        else G.Sfx.play('card'); }, // dropped back on the bar: cancelled
      cancel: () => { spellDrag = null; },
    };
  }
  // a press that only becomes a drag once the pointer moves; holding still shows details instead
  function pending(start, tap) { const me = { keep: true, move: (x, y) => { if (!G.input.moved) return; if (G.input.drag === me) G.input.drag = null; start(); const d = G.input.drag; if (d && d !== me && d.move) d.move(x, y); }, drop: (x, y, moved) => { if (!moved && tap) tap(); }, cancel: () => {} }; G.input.drag = me; } // (start may find nothing to drag any more: a spell already used, the fight over)
  // every unit on the field gets its own pressable box sized to its sprite (press-and-hold or hover shows its details)
  function fieldHits() {
    const z = cam.z, list = B.units.filter((u) => u.alive && u.spr && u.gone !== 'lurk').sort((a, b) => a.y - b.y); // front-most units registered last, so they win
    for (const u of list) {
      const own = u.team === 0, p = own ? placed.find((q) => q.card === u.card) : null;
      let info = u.card; if (!own) { if (!enemyInfo.has(u.card.uid)) enemyInfo.set(u.card.uid, Object.assign({ kind: 'unit', enemy: true }, u.card)); info = enemyInfo.get(u.card.uid); }
      if (u.card) { if (!liveInfo.has(u)) liveInfo.set(u, Object.assign({ kind: 'unit' }, u.card, own ? {} : { enemy: true }, { live: u, liveB: B })); info = liveInfo.get(u); } // this unit's stats as they stand: before the fight with its team's bonuses and your relics, in it (and viewing after it) with all that has befallen it
      const hgt = u.spr.h + 6, w = Math.max(16, Math.min(hgt * 0.95, u.rad * 2.4 + 10)), top = u.y - (u.alt || 0) - (u.z || 0) - hgt;
      const [sx, sy] = toScreen(u.x - w / 2, top), sh = Math.min(FH - sy, (hgt + 6) * z); if (sh <= 0) continue;
      const down = phase === 'deploy' && p ? () => pending(() => { p.at = placed.indexOf(p); placed = placed.filter((q) => q !== p); build(); startDrag(p.card, p); }) : startPan;
      G.hit(sx, sy, w * z, sh, { info, down });
    }
    // the overhead status / buff icons, registered after the bodies so an icon wins over the unit under it:
    // hover (or hold) one to read what it does
    for (const h of B.iconHits || []) { if (!h.u.alive) continue; const [ix, iy] = toScreen(h.x - 0.5, h.y - 0.5); if (iy < 0 || iy > FH) continue;
      const sid = h.u._sid || (h.u._sid = ++sidN), key = h.k + h.pol + ':' + sid;
      let inf = statusInfo.get(key); if (!inf) statusInfo.set(key, (inf = { status: null }));
      inf.status = Object.assign(G.statusInfo(h.u, h.k, h.pol), { uid: sid });
      G.hit(ix, iy, 10 * z, 10 * z, { info: inf, down: startPan }); }
  }
  // a spell is picked and the finger is on the field: it aims. The ring follows it, the map holds still, and the spell lands where the finger lifts
  // (let go over the bar, or put a second finger down to zoom, and the spell stays picked, unspent)
  function aimPress(sp) {
    spellDrag = { sp, x: G.input.x, y: G.input.y };
    G.input.drag = { spell: true,
      move: (x, y) => { spellDrag = { sp, x, y }; },
      drop: (x, y) => { spellDrag = null; if (y >= BT || y < 22) { G.Sfx.play('card'); return; } if (B.over || used.has(sp.uid) || spellSel !== sp) return; const [wx, wy] = toWorld(x, y); B.castSpell(sp.id, wx, wy, sp.tier || 1, B._echo === sp.uid); spellSel = null; spent(sp); },
      cancel: () => { spellDrag = null; },
    };
  }
  function startPan() {
    if (phase === 'fight' && spellSel) { aimPress(spellSel); return; }
    let lx = G.input.x, ly = G.input.y;
    G.input.drag = {
      move: (x, y) => { cam.x -= (x - lx) / cam.z; cam.y -= (y - ly) / cam.z; lx = x; ly = y; clampCam(); },
      drop: () => {},
    };
  }
  // a cast spell is used up; with the Echo Crystal the battle's first one stays, for a second cast
  function spent(sp) { if (RN.has('echo') && !B._echo) { B._echo = sp.uid; G.toast(`Echo Crystal: ${G.SPELLS[sp.id].name} can be cast once more, with less potency`, '#d0c0ff'); return; } used.add(sp.uid); }
  // what a win pays: the territory and the unused slots, the money units (js/units/econ.js), and last the interest on all of it
  // together with the gold you hold. peek: only looking (the plate at the top of the screen), nothing is marked as paid
  // spells you own and didn't cast in this fight (each pays $1, wherever unused team slots pay: user, 23 Dec)
  const kept = () => s.spells.filter((sp) => !used.has(sp.uid) && !(B && B._echo === sp.uid)).length;
  function payLines(peek, fake) {
    const den = kind === 'tame', lines = den ? [] : RN.reward(Math.max(0, RN.teamMax() - cost()), kind, peek, kept()), sum = () => lines.reduce((a, l) => a + l[1], 0);
    if (!den && RN.has('shovel')) { const v = Math.min(3, new Set(B.units.filter((u) => u.team === 1 && !u.summoned && u.card).map((u) => u.card.uid)).size); /* (cards, not heads: a squad of goblins counts as one, and so does a phoenix) */ if (v) lines.push(["Gravedigger's Shovel", v]); }
    if (G.Econ && !fake && !den) lines.push(...G.Econ.lines(B, sum())); // (a beast's den pays nothing for the win itself: only your interest, as every won battle does)
    const it = RN.interest(sum()); if (it) { lines.push(['Interest', it]); lines[lines.length - 1].interest = true; } if (G.chal('gold') && sum() > 0) lines.push(['War debt', -Math.max(1, Math.round(sum() * G.WAR_DEBT))]); /* (js/challenges.js) */ return lines;
  }
  // your gold and, beside it as in the shop, the interest you would get if you won as things stand (hover or hold: the whole pay,
  // line by line). It follows every unit you place or take back, and the purses in the fight. Before the fight it sits right of the
  // Spells button, during the fight in the top left corner
  function goldPlate(c, t, x, y, w, h) {
    if (kind === 'tutorial') return; const W = GOLD_WIN, m = '$' + Math.round(G.moneyShown == null ? s.money : G.moneyShown);
    if (!res && (W.b !== B || t - W.at > 0.25 || t < W.at)) { W.b = B; W.at = t; W.lines = payLines(true, false); W.total = W.lines.reduce((a, l) => a + l[1], 0); const l = W.lines.find((q) => q.interest); W.it = l ? l[1] : 0; }
    const it = res ? '' : `(+${W.it})`; let fs = 14, mw, iw; do { fs -= 0.5; c.font = `700 ${fs}px ${G.FONT}`; mw = c.measureText(m).width; c.font = `700 ${fs * 0.8}px ${G.FONT}`; iw = it ? c.measureText(it).width + 4 : 0; } while (w && fs > 8 && 27 + mw + iw > w);
    w = w || Math.round(29 + mw + iw); G.panel(c, x, y, w, h, '#1a1220'); const cy = y + h / 2 + 0.5, x0 = x + Math.max(6, (w - (15 + mw + iw)) / 2);
    if (G.icons.coin) c.drawImage(G.icons.coin, x0, cy - 6, 12, 12); G.txt(c, m, x0 + 15, cy, '#ffd23a', fs, 'left', true);
    if (it) { G.txt(c, it, x0 + 19 + mw, cy, W.it >= RN.interestCap() ? '#ffe08a' : W.it ? '#8ee08a' : '#9a90a8', fs * 0.8, 'left', true);
      GOLD_TIP.name = `Your gold: ${m}`; GOLD_TIP.desc = bounty ? `Win, and you may claim the bounty of $${bounty.gold}${bounty.gem ? ' and a gem' : ''} instead of taming the beast.${W.total ? ` Interest pays $${W.total} on top, whichever you choose.` : ''}` : !W.lines.length ? 'If you win as things stand, this fight pays no gold.' : `If you win as things stand: ${W.lines.map(([l, v]) => `${l} ${paid(v)}`).join(', ')}. In all +$${W.total}, which leaves you with $${Math.round((s.money || 0) + W.total)}. Interest is counted last, so what unused team slots pay counts toward it.`; G.hit(x, y, w, h, { info: { status: GOLD_TIP } }); }
    return w;
  }
  const PAY = 0.28, paid = (v) => (v < 0 ? `-$${-v}` : `+$${v}`);
  function finish() {
    G.DRAW_LINE = G.DRAW_LINE || "Well, all the enemies are dead, but you can't really take territory without any troops. Your camp collapses.";
    const won = B.winner === 0, fake = !!(ORC && ORC.fake()); // fake: the final boss's false victory (the box shows; nothing is paid or tallied until he falls for good)
    if (!fake) G.Traitor.settle(kind); s.inBattle = null; if (won && kind === 'boss' && !fake) s.bossCleared = true; // saved below: a reload won't restart a finished fight
    res = { won, lines: [], total: 0, shown: 0, t: 0, tame: null, draw: !won && !!B.draw }; // draw: both armies fell together
    // greed: you lost while holding fieldable units back with team size to spare for them (the loss quips call it out)
    if (!won && kind !== 'tutorial') { const left = RN.teamMax() - cost(), idle = s.hand.filter((cd) => cd.kind !== 'spell' && G.UNITS[cd.id] && (!RN.fieldable || RN.fieldable(cd)) && !placed.some((p) => p.card === cd) && RN.costIn(cd) <= left && !barred(cd));
      if (idle.length) { res.greed = idle.map((cd) => G.unitName(G.UNITS[cd.id], cd.tier)); G.lastGreed = res.greed; } else G.lastGreed = null;
      const kept = s.spells.filter((sp) => !used.has(sp.uid) && G.SPELLS[sp.id] && !(B && B._echo === sp.uid)); /* (and spells you never cast) */ if (kept.length) { res.hoard = kept.map((sp) => G.SPELLS[sp.id].name); G.lastHoard = res.hoard; } else G.lastHoard = null; }
    if (!fake) s.stats.kills += B.units.filter((u) => u.team === 1 && !u.alive).length;
    if (G.runTally && kind !== 'tutorial' && !fake) G.runTally(B, won, kind); // run-long damage / tanking per card (the MVP), our losses (js/runend.js)
    if (ORC) ORC.onFinish(won);
    if (!fake && kind !== 'tutorial') G.Challenge.home(B, placed, won); // (js/challenges.js)
    if (won) {
      res.lines = payLines(false, fake);
      res.total = res.lines.reduce((a, l) => a + l[1], 0);
      if (!fake) { s.money += res.total; s.stats.wins++; }
      if (kind === 'tame') { const w = enemies[0].card; res.tame = { card: { id: w.id, kind: 'unit', tier: Math.min(G.topTier(), w.tame || w.tier) /* tamed a tier below the alpha you beat */ }, chance: G.Bounty.chance(w.id, placed.some((p) => G.UNITS[p.card.id] && G.UNITS[p.card.id].druid)), rolled: false }; res.tame.ok = RN.rnd() < res.tame.chance; if (bounty) { res.tame.bounty = bounty; res.tame.pick = ''; } /* ('' until you choose between taming it and its bounty: drawDen; then 'tame' or 'bounty') */ } // (Loaded Dice: x1.25, at most 95%)
    }
    if (kind === 'tutorial') { s.started = true; delete s.opening; RN.genMap(); }
    if (kind === 'mimic' && !SEAK && G.Treasure) G.Treasure.onFight(won); // a treasure node's mimics (js/treasure.js): won -> its hoard waits; lost -> gone
    if (won && (kind === 'elite' || (kind === 'boss' && s.stage < G.BIOMES.length - 1)) && !fake && !SEAK && G.fortChestRoll && !s.fortChest) s.fortChest = G.fortChestRoll(kind === 'boss'); // a taken fortress leaves a small strongbox (js/fortchest.js): rolled once, kept in the save
    RN.save();
  }
  // where this fight stands, for a player who leaves now: its result screen, or the fight itself (it starts over)
  function mark() { if (RP) return RP.mark; // (while the replay is on, everybody stands where he stood some time ago)
    if (kind === 'tutorial' && !res) return null; if (!res || (ORC && ORC.fake())) return { k: 'fight', kind, col };
    const by = (team) => { const m = new Map(); for (const u of B.units) if (u.alive && u.team === team && u.card && !u.summoned && !u.gone) { const e = m.get(u.card.uid) || { card: u.card, x: 0, y: 0, n: 0 }; e.x += u.x; e.y += u.y; e.n++; m.set(u.card.uid, e); } return [...m.values()].map((e) => ({ card: e.card, x: e.x / e.n / FW, y: e.y / e.n / FH, n: e.n })); };
    const { won, lines, total, tame, draw, greed, hoard, quip } = res; return { k: 'result', kind, col, st: { res: { won, lines, total, tame, draw, greed, hoard, quip }, ours: by(0), foes: by(1) } };
  }
  // ---- the fight played again (js/replay.js) ----
  let tape = null, RP = null; // RP: the replay that is on: where it stands (s), which way it runs, how fast
  const moves = (q) => { if (phase === 'fight' && !res && G.Tape) { if (!tape || tape.B !== B) { tape = G.Tape(B); tape.B = B; } tape.step(q, () => B.update(q), speed > 1); } else B.update(q); };
  let stood = false; const canReplay = () => (left ? stood : (stood = !!tape && tape.B === B && tape.notes > 20 && !(ORC && ORC.fake()))); // (stood: on his way out the button stays where it was until the page is gone. User, 1 Jan: "Replay button seems to disappear right before moving to the next page after a battle")
  function replay() { if (left || !canReplay() || RP) return; const m = mark(), was = view; tape.open(); RP = { s: tape.lo, dir: 1, paused: false, speed: G.battleSpeed(), held: false, mark: m, was }; view = true; spellSel = spellDrag = null; G.Sfx.play('cardSelect'); }
  function replayEnd() { if (!RP) return; tape.close(); view = RP.was; RP = null; ST.at = -9; res.back = res.vt = G.time; G.Sfx.play('cardSelect'); }
  function replayOn(dt) { if (!RP.paused && !RP.held) { const a = RP.s, b = Math.max(tape.lo, Math.min(tape.len, a + Math.min(dt, 1 / 30) * RP.speed * RP.dir)); if (b > a) tape.sounds(a, b); RP.s = b; if (RP.dir > 0 ? b >= tape.len : b <= tape.lo) RP.paused = true; } tape.seek(RP.s); }
  let left = false; // (one tap: a second one while the screen fades must not take the beast twice)
  function cont() {
    if (left || (!SEAK && res.won && res.tame && res.tame.pick === '')) return; /* (the choice first) */ left = true; if (tape) { tape.drop(); tape = null; }
    if (SEAK) { RN.save(); G.Sea.after(SEAK, res.won); return; } // at sea: plunder (or losses), then landfall at the next level
    if (!res.won) { if (kind === 'tame' || kind === 'mimic' || kind === 'ambush') { G.go(G.MapScene()); return; } /* optional / surprise fights: a loss sends you back to the map */ G.go(G.GameOverScene(res.draw ? 'Every enemy fell, and so did every last one of yours.' : kind === 'bush' && G.BUSH_LOSS ? G.BUSH_LOSS : 'Your army was routed.')); return; }
    if (res.tame && res.tame.ok && res.tame.pick !== 'bounty') { const cd = res.tame.card, r = RN.addCard(cd); if (r.ok) { if (r.merged) G.toast(`${G.cardDef(r.merged).name} evolved to Tier ${r.merged.tier}!`, '#ffd23a'); }
      else if (G.FortChestScene) { s.fortChest = { node: s.node, stage: s.stage, type: 'card', card: cd, opened: true, tame: true }; RN.save(); G.go(G.FortChestScene()); return; } } // (a full hand: it waits while you make room, js/fortchest.js)
    RN.save();
    if (kind === 'boss') { G.go(s.fortChest && G.FortChestScene ? G.FortChestScene() : G.StageClearScene()); return; } // (the boss's strongbox first; it goes on to the stage-clear screen)
    if (kind === 'tame') { G.go(G.MapScene()); return; }
    if (kind === 'mimic' && G.MimicLootScene) { G.go(G.MimicLootScene()); return; }
    if (kind === 'elite' && s.fortChest && G.FortChestScene) { G.go(G.FortChestScene()); return; } // the strongbox first; it goes on to the merchant
    RN.newShop(false); s.afterShop = 'map'; G.go(G.ShopScene());
  }

  return {
    noEvolve: true, rests() { if (RP) return RP.paused ? 2 : 0; if (res) { overAt = overAt || performance.now(); return performance.now() - overAt > 7000 ? 3 : 0; } overAt = 0; return phase === 'deploy' || paused ? 2 : 0; }, mark, onBack() { if (phase === 'fight' && !res && !B.over) paused = true; }, // (back from the main menu: the fight waits, paused)
    loading: 'The armies take the field', ready() { return (figs ? figs() : []).concat((c) => { this.draw(c, G.time); }).concat(ORC && ORC.ready ? ORC.ready() : []).concat(B.ahead || []).concat(G.Eight && G.Eight.load ? G.Eight.load(1200) : []); }, // (all that is made as it is first drawn, and the first pictures of both armies, while the screen is still black: js/ui.js making())
    update(dt) {
      if (RP) { replayOn(dt); return; }
      if (phase === 'deploy') { if (TURN.length && !TURN.told) { TURN.told = true; G.Traitor.reveal(TURN); } B.update(dt); return; }
      if (paused && B.over) paused = false; // (Pause tapped in the very moment the last one falls: the fight is decided, the button is off, and it stood still for good. User, 29 Dec: "if you pause as the round ends you cannot unpause")
      if (!paused || res) { if (speed < 1) moves(Math.min(dt, 1 / 30) * speed); else for (let i = 0; i < speed; i++) moves(Math.min(dt, 1 / 30)); } // ½× runs one slowed step; paused: nothing moves
      if (AMB && phase === 'fight' && (!paused || res)) AMB.tick(B, Math.min(dt, 1 / 30) * speed);
      if (phase === 'fight' && B.over && B.endT <= 0) { phase = 'result'; finish(); }
      if (ORC) ORC.update(dt);
      if (res && res.pt != null) res.pt += dt;
      if (res) { res.t += dt; const n = Math.min(res.lines.length, Math.floor(res.t / PAY)); /* (PAY: seconds a line; user, 28 Dec: "Speed up the gold obtaining and count post-battle by about 20%": .35 before) */ while (res.shown < n) { res.shown++; G.Sfx.play('cashTick', { i: res.shown }); }
        if (res.won && res.shown >= res.lines.length && !res.totalPlayed && res.t > res.lines.length * PAY + 0.2) { res.totalPlayed = true; if (res.total > 0) G.Sfx.play('cashTotal'); if (res.total > 0 && !(res.tame && res.tame.pick != null)) res.coins = Array.from({ length: 26 }, (_, k) => ({ x: G.W / 2 + 120, y: 62 + 52 + res.lines.length * lineStep(), vx: (Math.random() - 0.5) * 220, vy: -80 - Math.random() * 160, r: Math.random() * 6 })); }
        if (res.coins) { const d = dt * 1.25; for (const q of res.coins) { q.x += q.vx * d; q.y += q.vy * d; q.vy += 420 * d; q.r += d * 10; } } }
    },
    // a right click (PC) puts the picked spell down again, wherever the pointer is (user, 27 Dec: "right clicking on pc will unselect any spell that you have selected, so you can unselect while you're hovering a spell on the field")
    rclick() { if (phase !== 'fight' || !(spellSel || spellDrag)) return false; spellSel = null; spellDrag = null; G.Sfx.play('card'); return true; },
    dbg: () => ({ spell: spellSel || (spellDrag && spellDrag.sp) || null, placed, B, phase, cam, toScreen, speed, paused, view, stats: ST.open, replay, RP, start: () => { phase = 'fight'; remember(); if (NIGHT) NIGHT.lift(B); B.start(); if (TURN.length) G.Traitor.shout(B); }, auto: autoDeploy }), // read-only peek for the test scripts (auto: the old Auto button, tests only)
    wheel(dy, x, y) { if (y < FH && (!res || view)) zoomAt(Math.exp(-dy * 0.0018), x, y); },
    pinch(r, mx, my, dx, dy) { if (res && !view) return; zoomAt(r, mx, Math.min(my, FH)); cam.x -= dx / cam.z; cam.y -= dy / cam.z; clampCam(); },
    draw(c, t) {
      if (G.W > FW && cam.z < G.W / FW) clampCam();
      // pan catcher first, so everything else drawn later sits on top of it
      const live = !res || view; // the field is interactive (pan, zoom, hover units): before the result, or while viewing it after
      if (live) G.hit(0, 20, G.W, FH - 20, { down: startPan });
      if (!res && phase === 'deploy') for (const p of placed) { const [sx, sy] = toScreen(p.x, p.y), z = cam.z; // grab area around each placed squad, under the per-unit boxes
        G.hit(sx - 18 * z, sy - 24 * z, 36 * z, 34 * z, { info: planField(p.card), down: () => pending(() => { p.at = placed.indexOf(p); placed = placed.filter((q) => q !== p); build(); startDrag(p.card, p); }) }); }
      if (live && !spellSel && !spellDrag) fieldHits();
      c.save(); c.beginPath(); c.rect(0, 0, G.W, FH); c.clip();
      c.translate(-cam.x * cam.z, -cam.y * cam.z); c.scale(cam.z, cam.z);
      B.viewTop = cam.y + (B.hudLow ? 48 : 25) / cam.z; // the world y under the title's plaque (and what hangs under it when there is no room beside it): health bars and status icons stay below it
      if (RP) tape.ready(); G.drawBattle(c, B, t);
      if (AMB && !RP) AMB.drawWorld(c, t);
      if (ORC && !RP) ORC.drawWorld(c, t);
      if (NIGHT && !RP) NIGHT.draw(c, t);
      if (phase === 'deploy') worldDeploy(c, t);
      const aimSp = spellDrag ? spellDrag.sp : spellSel; // a spell being dragged, or picked and waiting for a tap: show where it lands
      if (aimSp && G.input.y < BT) { const sp = G.SPELLS[aimSp.id], r0 = G.spellTier ? G.spellTier(sp, aimSp.tier || 1).r : sp.radius, r = r0 > 200 ? 30 : r0, [wx, wy] = toWorld(G.input.x, G.input.y); c.strokeStyle = '#ffd23a'; c.lineWidth = 1.5 / cam.z; c.setLineDash([3, 2]); c.beginPath(); if (sp.aim) sp.aim(c, wx, wy, G.spellTier(sp, aimSp.tier || 1), B); else c.ellipse(wx, wy, r, r * 0.55, 0, 0, 7); c.stroke(); c.setLineDash([]); }
      c.restore();
      if (AMB && !RP) AMB.drawHud(c, t);
      // header: the stage in the middle; in the fight how many still stand to the left of it, and what your money units have gathered to the right (user, 28 Dec: "Make the x vs x unit count sit to the left of the stage that
      // currently sits above it, and have any gold collected by econ units sit on the opposite side, to the right of the stage ui")
      { const label = `${RP ? 'Replay' : G.BIOMES[s.stage].stage} · ${title}`, on = phase !== 'deploy'; c.font = `700 12px ${G.FONT_H}`; const LR = G.W - 248 /* (clear of the gold on the left, for a long name in another language) */, lw = Math.ceil(G.within(LR, () => c.measureText(label).width)) + 24, x0 = Math.round(G.W / 2 - lw / 2), x1 = x0 + lw;
        const gw = on ? goldPlate(c, t, 32, 2, 0, 22) || 0 : 0; // (before the fight it stands beside the Spells button: drawDeploy)
        G.plaque(c, x0, 1, lw, 23); G.within(LR, () => G.txt(c, label, G.W / 2, 13, kind === 'boss' ? '#ff6a5a' : kind === 'elite' ? '#ffc531' : beastCol || '#fff', 12, 'center', true, true));
        if (on) { const a = B.units.filter((u) => u.alive && u.team === 0).length, e = B.units.filter((u) => u.alive && u.team === 1 && u.gone !== 'lurk').length;
          c.font = `700 12px ${G.FONT}`; const sw = Math.ceil(Math.max(c.measureText(`${a}`).width, c.measureText(`${e}`).width)), pw = 2 * (sw + 19), low = x0 - 4 - pw < 32 + gw + 3 /* (no room beside a very long name: under its left end) */, px = low ? x0 : x0 - 4 - pw, py = low ? 26 : 2, side = x1 + 4 + 50 <= G.W - 65, m = px + pw / 2, my = py + 11;
          G.plaque(c, px, py, pw, 21); G.txt(c, `${a}`, m - 9, my, '#7ab4ff', 12, 'right', true); G.txt(c, 'vs', m, my, '#e0d0b8', 9, 'center'); G.txt(c, `${e}`, m + 9, my, '#ff7a72', 12, 'left', true);
          B.hudLow = low || (!side && B.econ && B.econ.has);
          if (G.Econ) { G.Econ.drawHud(c, B, toScreen, t, side ? x1 + 4 : x1 - 50, side ? 2 : 26); } } } // (coins flying to it: js/units/econ.js)
      // zoom controls
      if (live) {
        const zy = phase === 'deploy' ? 3 : 25; // (in the corner; in the fight right under the Stats button there, the two of them as wide as it is)
        G.button(c, '−', G.W - 61, zy, 28, 20, '#4a3e58', () => zoomAt(1 / 1.35, G.W / 2, FH / 2), { size: 14, disabled: cam.z <= Math.max(1, G.W / FW) + 0.01 });
        G.button(c, '+', G.W - 31, zy, 28, 20, '#4a3e58', () => zoomAt(1.35, G.W / 2, FH / 2), { size: 14, disabled: cam.z >= 2.99 });
        if (cam.z > 1.01) G.button(c, '1×', G.W - 88, zy, 25, 20, '#4a3e58', () => { cam.z = 1; clampCam(); }, { size: 10 });
      }
      if (live) G.drawTraits(c, placed.map((p) => p.card), Math.round(((B.T.campX || 0) - cam.x) * cam.z) + 6 > 4 ? Math.min(150, Math.round(((B.T.campX || 0) - cam.x) * cam.z) + 6) : 4, 31, t, phase !== 'deploy');
      if (phase === 'deploy') drawDeploy(c, t); else drawFight(c, t);
      if (RP) drawReplay(c, t); else if (ORC && ORC.drawScreen(c, t)) { /* the boss's hand takes the box down (js/finalboss.js) */ } else if (res && !view) { c.save(); c.globalAlpha = ORC && ORC.active() ? 1 : Math.min(1, Math.max(0.05, (G.time - (res.back || -9)) / 0.18)); drawResult(c, t); c.restore(); } else if (res) drawView(c, t); // (the box fades back in)
      if (phase !== 'deploy') drawStats(c, t);
    },
  };

  // the box of red velvet your cards lie in, the same as at Snik's: units from the left, spells against the right end, the controls (cw wide)
  // where his shop has the gem pouch. Cards keep their size: when the row runs out of room they lie one over the other. An entry: { cd, dim, sel,
  // count (how many still stand), dead, away (in your hand: its place is marked), down, click }
  function tray(c, t, units, spells, ctrl, lu, ls, gap) { // (gap: [from, to], room kept free in the middle of it)
    if (G.H > FH + 89) bar(c); G.drawVelvet(c, 0, BT, G.W, FH + 88 - BT);
    let cw = TCW, ch = TCH, y = TY; const nU = units.length, nS = spells.length, L0 = 10, R0 = G.W - ctrl - 14, room = R0 - L0 - (nU && nS ? 14 : 0), kk = Math.max(0, nU - 1) + Math.max(0, nS - 1), nat = (n) => (n ? n * (cw + 6) - 6 : 0);
    const FR = cw < 54 ? 4 : cw < 55 ? 5 : 7, tight = nat(nU) + nat(nS) > room && kk, f = tight && (room - (nU ? cw : 0) - (nS ? cw : 0)) / kk < cw + FR ? (room - kk * FR) / ((kk + (nU ? 1 : 0) + (nS ? 1 : 0)) * cw) : 0; if (f >= 0.93) { cw = Math.floor(cw * f); ch = Math.round(ch * f); y += Math.round((TCH - ch) / 2); } else if (f) { cw = Math.round(cw * (TK - 0.06) / TK); ch = Math.round(ch * (TK - 0.06) / TK); y += Math.round((TCH - ch) / 2); } // (a hair too many: all a hair smaller, side by side; lying over each other, a little smaller too: as in the hand, js/ui.js)
    const step = tight ? Math.max(8, (room - (nU ? cw : 0) - (nS ? cw : 0)) / kk) : cw + 6, wS = nS ? cw + (nS - 1) * step : 0, all = units.concat(spells), n = all.length; let xS = R0 - wS, at = (i) => (i < nU ? L0 + i * step : xS + (i - nU) * step), stepOf = () => step;
    if (gap && n) { // as many to its left as can lie there best, the rest to its right, spells last; each side closes up as far as it must
      const A = gap[0] - 8 - L0, Z = R0 - gap[1] - 8, full = (k) => (k ? k * (cw + 6) - 6 : 1); let p = nU, b = -1; for (let k = nU; k >= 0; k--) { const q = Math.min(1, A / full(k), Z / full(n - k)); if (q > b + 1e-6) { b = q; p = k; } }
      const s1 = p > 1 ? Math.min(cw + 6, (A - cw) / (p - 1)) : cw + 6, r = n - p, s2 = r > 1 ? Math.min(cw + 6, (Z - cw) / (r - 1)) : cw + 6, x2 = R0 - (r ? cw + (r - 1) * s2 : 0); at = (i) => (i < p ? L0 + i * s1 : x2 + (i - p) * s2); stepOf = (i) => (i < p ? s1 : s2); xS = at(nU); all.forEach((q, i) => { q.end = i === p - 1; q.first = i === p; }); }
    const mouse = G.input.ptype === 'mouse' || !G.input.ptype, a = 1 - Math.exp(-(G.dt || 0.016) * 16); let hov = -1;
    all.forEach((q, i) => { q.last = q.end || (!gap && i === nU - 1) || i === all.length - 1; q.px = at(i); q.w = q.last ? cw : Math.min(cw, stepOf(i)); const o = slid.get(q.cd), x = o && t - o.t < 0.25 && t >= o.t ? o.x + (q.px - o.x) * a : q.px; q.x = Math.abs(x - q.px) < 0.05 ? q.px : x; slid.set(q.cd, { x: q.x, t }); if (mouse && !G.input.drag && G.over(q.px, y, q.w, ch)) hov = i; });
    G._handPlates = []; if (nU || !nS) G.brassPlate(c, lu, L0 + 13, BT + 0.5, false, R0); if (nS) G.brassPlate(c, ls, (at(nU) + at(n - 1) + cw) / 2, BT + 0.5, 'mid', R0);
    all.forEach((q) => G.hit(q.px, y - 3, q.w, ch + 5, { info: q.info || q.cd, down: q.down, click: q.click }));
    all.map((q, i) => i).sort((p, r) => (p === hov) - (r === hov) || (all[p].sel ? 1 : 0) - (all[r].sel ? 1 : 0)).forEach((i) => { const q = all[i], X = q.x; if (q.away) { c.save(); c.strokeStyle = 'rgba(255,210,58,0.55)'; c.setLineDash([3, 3]); c.strokeRect(X + 0.5, y + 0.5, cw - 1, ch - 1); c.restore(); return; }
      c.fillStyle = 'rgba(18,0,4,0.42)'; c.fillRect(X + 2, y + 3, cw, ch); if (i !== 0 && (gap ? !q.first : i !== nU) && stepOf(i) < cw + 2) for (let k = 1; k <= 3; k++) { c.fillStyle = `rgba(14,0,4,${0.13 * k})`; c.fillRect(X - 4 + k, y + 2, 4 - k + 0.5, ch - 3); }
      G.drawCardFx(c, q.cd, X, y, cw, ch, { time: t, dim: q.dim, st: q.st, sel: q.sel, count: q.count, hover: i === hov, liftPx: q.sel ? 4 : 2.5 });
      if (q.dead) { const S = G.S || 1, z = Math.max(1, Math.round(Math.min(22, ch * 0.28) * S / 16)), ks = 16 * z / S, on = (v) => Math.round(v * S) / S, sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(G.icons.skull, on(X + cw / 2 - ks / 2), on(y + ch * 0.36 - ks / 2), ks, ks); c.imageSmoothingEnabled = sm; /* (each of its pixels as large as the next, or its teeth are lost) */ } }); // (on the art, between the badges and the name plate)
  }
  // the dark tray the controls lie in, like the gem pouch of the shop. -> its height
  function pouch(c, x, w, col, rim) { return G.fightPouch(c, x, TY, TCH, FH, w, col, rim); }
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
    { const [zs] = toScreen(ZX, 0), [es] = toScreen(ZX + 40, 0); if (zs > 70) G.txt(c, 'YOUR SIDE', zs - 50, 33, '#9ac0ff', 10); if (es < G.W - 130) G.txt(c, 'ENEMY', G.W - 12, 33, '#ff9a9a', 10, 'right'); }

    // your units and your spells lie in the box; where the gem pouch is at Snik's stand the controls
    const CW = 172, hand = inHand(); tray(c, t, hand.map((cd) => ({ cd, info: planned(cd), st: G.liveFace(planned(cd)), dim: cost() + RN.costIn(cd) > RN.teamMax() || !!barred(cd), away: ghost && ghost.card === cd, down: () => pending(() => { G.Sfx.play('cardSelect'); startDrag(cd, null); }) })),
      s.spells.map((cd) => ({ cd, down: () => pending(() => {}, () => { G.Sfx.play('cardSelect'); G.toast('Spells are cast once the fight has begun', '#d8c8ff'); }) })), CW, `UNITS ${hand.length}`, `SPELLS ${s.spells.length}`);
    if (!hand.length) G.txt(c, placed.length ? 'All units deployed' : 'No units! Visit a shop.', 16, TY + TCH / 2, placed.length ? '#f0c0b8' : '#ff9a9a', G.bodyPx('body', 12));
    // team size, payout preview, buttons
    // team size: a framed counter with a banner, TEAM and a big used / max number; gold when the team is full, and it
    // flashes red when a unit doesn't fit
    const mx = G.W - 8 - CW + 3, tm = RN.teamMax(), cu = cost(), full = cu >= tm, fa = G.time - teamFlash, blink = fa < 0.8 && (fa < 0.3 || ((fa * 6) | 0) % 2 === 0);
    const tcol = blink || cu > tm ? '#ff5a4a' : full ? '#ffd23a' : '#ffffff';
    // one brass-rimmed panel holds everything: TEAM and the used / max count, its bar, and what unused slots pay
    { const px = mx - 3, py = TY - 2, pw0 = CW, inX = px + 7, inW = pw0 - 14; pouch(c, px, pw0, blink ? 'rgba(90,16,22,0.9)' : full ? 'rgba(52,40,12,0.9)' : null, blink ? 'rgba(255,90,74,0.95)' : full ? 'rgba(255,210,58,0.85)' : null);
      G.drawTeamBanner(c, inX + 6.5, py + 3.5, 11.5, null, { col: blink || cu > tm ? 'red' : full ? 'gold' : 'blue', sway: Math.sin(t * 1.8) });
      G.txt(c, 'TEAM', inX + 18, py + 11, '#b8d0ff', 11, 'left', true, true);
      const tt = `${cu} / ${tm}`; let fs = 15; c.font = `700 ${fs}px ${G.FONT_H || G.FONT}`; while (fs > 10 && c.measureText(tt).width > inW - 58) { fs--; c.font = `700 ${fs}px ${G.FONT_H || G.FONT}`; }
      G.txt(c, tt, inX + inW, py + 11, tcol, fs, 'right', true, true);
      // the bar under it: fills blue (gold when full, red when over), one smooth piece (js/teamsize.js)
      G.teamBar(c, inX, py + 19, inW, 10, cu, tm, blink ? '#ff5a4a' : full ? '#ffc531' : '#3d8bff', '#352b3e', true);
      // what the unused slots will pay, on the panel's bottom row
      const pay = Math.max(0, tm - cu), sk = kind === 'tame' ? 0 : kept(), says = kind === 'tame' ? (bounty ? `Tame it or claim ${G.Bounty.says(bounty)}` : 'Only interest pays here') : pay && sk ? `Unused slots +$${pay} · spells +$${sk}` : pay ? `Unused slots pay +$${pay}` : sk ? `Every slot filled · spells +$${sk}` : 'Every slot filled';
      if (G.icons.coin) c.drawImage(G.icons.coin, inX, py + 32.5, 9, 9);
      G.txt(c, says, inX + 12, py + 37.5, kind === 'tame' ? '#b8b0c8' : pay <= 0 ? '#ffd23a' : '#7dff8a', G.fitPx(c, says, inW - 12, 9), 'left', true); }
    // battle speed, picked before the fight (it sticks for later fights, and the in-fight button starts from it)
    G.speedPicks(c, mx + 1, TY - 2 + Math.min(TCH + 4, FH + 81 - TY + 2) - 32, 27, speed, (v) => (speed = v));
    G.button(c, 'FIGHT!', mx + 88, TY - 2 + Math.min(TCH + 4, FH + 81 - TY + 2) - 32, CW - 95, 27, '#c0402a', () => { phase = 'fight'; remember(); if (NIGHT) NIGHT.lift(B); B.start(); if (TURN.length) G.Traitor.shout(B); }, { disabled: !placed.length, size: 15 }); // (no Auto button: place your units yourself)
    goldPlate(c, t, G.W - 8 - 96, BT - 25, 96, 22);
    // every unit back into the hand at once (user, 27 Dec: "Make a 'Clear' button on the left side of the battle UI before combat that quick clears all your units off the battlefield", "Ensure it looks nice and doesn't touch anything", "lets put
    // it right above the units UI towards the bottom, so above our inventory"): over the UNITS plate, clear of it and of the blue zone's dashed lines, whether that begins at the camp's fence (x 52) or, in a den or an ambush, at the left edge (x 8);
    // only while there is somebody to take back
    if (placed.length && !ghost) G.button(c, 'Clear', 11, BT - 21, 38, 18, '#4a3e58', () => { if (phase !== 'deploy' || ghost) return; placed = []; build(); G.Sfx.play('card'); }, { size: 12 });
    if (kind === 'tutorial' && G.Guide) { const [z0, z1] = [toScreen((B.T.campX || 6) + 2, 26), toScreen(ZX, FH - 8)]; G.Guide.at('deploy', { team: [mx - 3, TY + 1.4, CW, 21], pay: [mx + 2, TY + 29.7, CW - 10, 12], zone: [Math.max(4, z0[0]), Math.max(26, z0[1]), z1[0] - Math.max(4, z0[0]), Math.min(BT - 6, z1[1]) - Math.max(26, z0[1])], placed: placed.length, keep: [[mx - 3, TY - 6, CW + 10, TCH + 12], [0, TY - 6, 40 + hand.length * (TCW + 6), TCH + 12]] }); }
    if (kind === 'tutorial') { // what to do on the left, how to look about on the right; on a screen too narrow for both beside each other the second stands above the first (user, 26 Dec: they ran into each other on a PC, whose picture is only 640 wide)
      const A = 'Drag your card onto the blue zone', a = placed.length || (G.Guide && G.Guide.now === 'drag') ? '' : A, b = cam.z === 1 ? `${G.input.ptype && G.input.ptype !== 'mouse' ? 'Pinch' : 'Scroll'} to zoom · drag the ground to pan` : '', wide = (q, z) => { c.font = `700 ${z}px ${G.FONT}`; return q ? c.measureText(q).width : 0; }, wa = wide(A, 13), wb = wide(b, 9), xb = Math.min(G.W - 10 - wb, G.W - 210 - wb / 2 + Math.max(0, 150 + wa + 24 - (G.W - 210 - wb / 2)));
      if (a) G.txt(c, a, 150, BT - 9, '#ffd23a', 13); if (b) G.txt(c, b, xb, a && 150 + wa + 14 > xb ? BT - 24 : BT - 7, '#cfc6d8', 9); }
    if (ghost) {
      const [wx] = toWorld(ghost.x, ghost.y), ok = ghost.y < BT && wx < ZX;
      c.fillStyle = ok ? 'rgba(80,150,255,0.35)' : 'rgba(255,80,80,0.3)'; c.beginPath(); c.ellipse(ghost.x, ghost.y, 20 * cam.z, 9 * cam.z, 0, 0, 7); c.fill();
      { const K = G.CARD_K || 1, gw = Math.round(50 * K), gh = Math.round(70 * K); G.drawCard(c, ghost.card, ghost.x - gw / 2, ghost.y - gh - 10, gw, gh, { time: t }); }
    }
  }
  function drawFight(c, t) {
    const CW = 92, cw = TCW, ch = TCH, up = placed.map((p) => B.units.filter((u) => u.alive && (u.charm ? u.charm.team : u.team) === 0 && u.card === p.card).length); // (how many of each still stand)
    tray(c, t, placed.map((p, i) => ({ cd: p.card, info: fighter(p.card), st: faceOf(p.card), dim: !up[i], count: up[i], dead: !up[i], tap: true })), s.spells.map((sp) => ({ cd: sp, dim: used.has(sp.uid) || !!B.over, sel: spellSel === sp, away: spellDrag && spellDrag.sp === sp && G.input.moved, down: () => spellPress(sp) })), CW, `UNITS ${up.filter((n) => n).length}/${placed.length}`, `SPELLS ${s.spells.filter((sp) => !used.has(sp.uid)).length}`, RP ? [resultsAt()[0], resultsAt()[0] + resultsAt()[2]] : null); if (RP) resultsBtn(c);
    if (spellDrag && spellDrag.x != null) { const gw = cw + 4, gh = ch + 6; G.drawCard(c, spellDrag.sp, Math.round(spellDrag.x - gw / 2), Math.round(spellDrag.y - gh - 8), gw, gh, { time: t, sel: true }); } // the card, carried
    if (spellDrag && spellDrag.x != null) G.txt(c, spellDrag.y < BT ? `Release to cast ${G.SPELLS[spellDrag.sp.id].name}` : 'Drop it on the battlefield to cast (or back here to cancel)', G.W / 2, BT - 9, spellDrag.y < BT ? '#ffd23a' : '#d8c8ff', 12, 'center');
    else if (spellSel) G.txt(c, G.input.ptype && G.input.ptype !== 'mouse' ? `Touch and drag to aim ${G.SPELLS[spellSel.id].name}, let go to cast` : `Click the battlefield to cast ${G.SPELLS[spellSel.id].name}`, G.W / 2, BT - 9, '#ffd23a', 12, 'center');
    // speed: ½× → 1× → 2× → 3×, and pause / resume underneath (paused: nothing moves, but details, stats and the menu still work)
    if (RP) G.fightCtl(c, { TY, TCH, FH, speed: RP.speed, paused: RP.paused, B: { time: RP.s, over: false }, speedTo: (v) => (RP.speed = speed = v), pause: () => replayGo() });
    else G.fightCtl(c, { TY, TCH, FH, speed, paused, B, speedTo: (v) => (speed = v), pause: () => (paused = !paused) });
    if (!RP && paused && !B.over) { const py = BT - 14; c.fillStyle = 'rgba(10,6,12,0.6)'; c.fillRect(0, py - 13, G.W, 26); G.txt(c, 'PAUSED', G.W / 2, py - 2, '#ffd23a', 16, 'center', true, true); G.txt(c, 'tap Resume to continue', G.W / 2, py + 9, '#cfc6d8', 8, 'center'); }
    if (B.time > (G.SUDDEN_DEATH || 120)) G.txt(c, 'SUDDEN DEATH', G.W / 2, 38, '#ff4a4a', 14, 'center', true, true); // (under the stage)
    else if (B.bell && B.time > B.bell && !B.over) G.txt(c, 'THE BELL HAS TOLLED', G.W / 2, 38, '#ffb04a', 14, 'center', true, true);
  }
  // ---------- battle stats: the Stats button (top-right corner) slides out a panel on the right with each unit's share of
  // damage dealt, healing done and damage tanked (raw, before armor). Live during the fight (refreshed a few times a
  // second), and still there on the result and while viewing the field after it.
  function portrait(id, tier) { const px = Math.max(16, Math.round(18 * (G.S || 1))); if (!G.unitPic.has(id, tier, px)) { if (ST.pt === G.time) return null; ST.pt = G.time; } return G.unitPic(id, tier, px); } // (a new one a frame: the panel slides in smoothly)
  // on the result screen the panel takes the room right of the result box (which slides left to make that room)
  function statsPW() { return res && !view ? Math.max(170, Math.min(268, G.W - 360 - 22)) : Math.min(268, Math.round(G.W * 0.42)); } // (a function: this part of the scene sits after its return, so consts here never initialise)
  function drawStats(c, t) {
    const fdt = Math.min(0.1, Math.max(0, G.time - (ST.lt == null ? G.time : ST.lt))); ST.lt = G.time;
    ST.slide += ((ST.open ? 1 : 0) - ST.slide) * Math.min(1, fdt * 14);
    const box = res && !view, PW = statsPW(), y0 = box ? 30 : 52, y1 = box ? G.H - 8 : BT - 5, px = Math.round(G.W - PW * ST.slide); // (y0: below the Stats button, and the zoom controls when they show)
    // the Stats button, top-right (the menu plaque is top-left): a little bar chart and the word; it closes the panel too
    { const bw = 58, bh = 19, bx = G.W - bw - 3, by = 3;
      G.button(c, '', bx, by, bw, bh, ST.open ? '#7a6230' : '#4a5a8a', null, { size: 10 }); // (drawn here, pressed via the labelled hit below)
      G.hit(bx, by, bw, bh + 2, { label: ST.open ? 'Hide stats' : 'Stats', click: () => { ST.open = !ST.open; G.Sfx.play('cardSelect'); } });
      for (let i = 0; i < 3; i++) { const h2 = [5, 9, 7][i]; c.fillStyle = '#140c10'; c.fillRect(bx + 6 + i * 4, by + 14 - h2, 4, h2 + 1); c.fillStyle = ['#ff8a4a', '#7dff8a', '#7ab0ff'][i]; c.fillRect(bx + 6 + i * 4, by + 14 - h2, 3, h2); }
      G.btnTxt(c, ST.open ? 'Hide' : 'Stats', bx + 20 + (bw - 24) / 2, by + bh / 2, '#fff', 10, 40); }
    if (ST.slide < 0.02) return;
    // (everything stands clear of the frame, which is whole on all four sides: user, 30 Dec: "In battle stats, lets move the text at the top ... We can move everything down because of the room. ... Just ensure nothing is touching the UI box and it looks good")
    G.panel(c, px, y0, PW - 3, y1 - y0, '#1c1422', '#0c080e', '#c9a050');
    G.hit(px, y0, PW + 6, y1 - y0, { click: () => {} }); // taps on the panel don't fall through to the field
    const X = px + 14, W = PW - 3 - 28, T0 = y0 + 9; // (T0: where the first row begins)
    G.txt(c, 'BATTLE STATS', X, T0 + 8.5, '#ffd23a', 11, 'left', true, true);
    /* (both as wide as the longer word needs, so that both stand in letters of one size: user, 28 Dec) */ G.button(c, 'Yours', X + W - 123, T0, 60, 17, ST.team === 0 ? '#3d6bbf' : '#3a3040', () => { ST.team = 0; ST.at = -9; }, { size: 9 });
    G.button(c, 'Enemy', X + W - 60, T0, 60, 17, ST.team === 1 ? '#bf3d3d' : '#3a3040', () => { ST.team = 1; ST.at = -9; }, { size: 9 });
    const TABS = [['dmg', 'Damage', '#ff8a4a'], ['heal', 'Healing', '#7dff8a'], ['tank', 'Tanked', '#7ab0ff']], bw = (W - 8) / 3;
    TABS.forEach(([k, lbl, col], i) => G.button(c, lbl, X + i * (bw + 4), T0 + 22, bw, 18, ST.tab === k ? '#6a5a2a' : '#3a3040', () => { ST.tab = k; ST.at = -9; }, { size: 10 }));
    const col = TABS.find((q) => q[0] === ST.tab)[2];
    if (!ST.rows || G.time - ST.at > 0.25) { // refreshed a few times a second
      ST.at = G.time;
      ST.rows = (B.statRows ? B.statRows() : []).filter((r) => r.team === ST.team && (!r.spell || r.dmg + r.heal + r.tank > 0)).sort((a, b) => b[ST.tab] - a[ST.tab] || (a.summoned - b.summoned));
    }
    const rows = ST.rows, total = rows.reduce((a, r) => a + r[ST.tab], 0), top = Math.max(1, ...rows.map((r) => r[ST.tab]));
    G.txt(c, ST.tab === 'tank' ? 'Raw damage taken, before armor' : ST.tab === 'heal' ? 'Health restored' : 'Health removed from enemies', X, T0 + 50, '#a098b0', 9);
    G.txt(c, `Total ${Math.round(total)}`, X + W, T0 + 50, '#fff', 10, 'right', true);
    // damage in the colours of its kinds, one after the other in the bar; what they mean stands at the foot of the panel (user, 29 Dec: "Make it so the stats screen shows damage type by color, so fire damage is orange, physical is grey, etc. Blended damage can be seen this way as well")
    const KN = { phys: ['Physical', '#b0aeb8'], fire: ['Fire', '#ff8a2a'], frost: ['Frost', '#8adcff'], lightning: ['Lightning', '#ffe64a'], poison: ['Poison', '#5fd05a'], acid: ['Acid', '#c6e03a'], holy: ['Holy', '#fff4c0'], magic: ['Magic', '#b980ff'] }, KO = Object.keys(KN), sum = {};
    if (ST.tab !== 'heal') for (const r of rows) for (const k in r.by[ST.tab]) sum[k] = (sum[k] || 0) + r.by[ST.tab][k]; const seen = KO.filter((k) => Math.round(sum[k] || 0) > 0).sort((a, b) => sum[b] - sum[a]), LEG = [[]]; { const z = 9; c.font = `700 ${z}px ${G.FONT}`; let x = 0; for (const k of seen) { const w = c.measureText(KN[k][0]).width + 17; if (x + w > W + 9 && x) { LEG.push([]); x = 0; } LEG[LEG.length - 1].push([k, x, z]); x += w; } }
    const legH = seen.length ? LEG.length * 12 + 4 : 0, y2 = y1 - 11; if (seen.length) { c.fillStyle = 'rgba(216,204,224,0.16)'; c.fillRect(X, y2 - legH, W, 1); } /* (y2: the foot of what is in it; a fine line above the colours) */ LEG.forEach((L, j) => { for (const [k, x, z] of L) { const yy = y2 - legH + 4 + j * 12 + 6; c.fillStyle = '#140c10'; c.fillRect(X + x, yy - 4, 8, 8); c.fillStyle = KN[k][1]; c.fillRect(X + x + 1, yy - 3, 6, 6); G.txt(c, KN[k][0], X + x + 11, yy, '#d8d0e4', z, 'left', true); } });
    const RH = 19, ry0 = T0 + 60, room = y2 - legH - 2 - ry0, fit = Math.max(1, Math.floor(room / RH)), shown = rows.slice(0, rows.length > fit && room - fit * RH < 11 ? fit - 1 : fit); // (11: the line that says how many more there are)
    shown.forEach((r, i) => {
      const ry = ry0 + i * RH, v = r[ST.tab];
      c.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)'; c.fillRect(X - 3, ry - 1, W + 6, RH - 1);
      if (r.spell) { if (G.icons.scroll) c.drawImage(G.icons.scroll, X, ry, 16, 16); }
      else { const pc = portrait(r.id, r.tier); if (pc) { const m = c.getTransform(); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(pc, Math.round(m.a * (X - 2) + m.e), Math.round(m.d * (ry - 1) + m.f)); c.restore(); } } // (on whole screen pixels)
      const d = r.spell ? null : G.UNITS[r.id], nm = r.spell ? 'Spells' : (G.unitName ? G.unitName(d, r.tier) : d.name);
      const nmCol = r.spell ? '#d8c8ff' : r.summoned ? '#e0b0ff' : (G.RAR[d.rarity] || {}).color || '#fff';
      G.txt(c, nm + (r.summoned ? ' (summon)' : ''), X + 20, ry + 5, nmCol, 9, 'left', true);
      const bx = X + 20, bwid = W - 20 - 40, frac = v / top;
      c.fillStyle = '#140c10'; c.fillRect(bx, ry + 11, bwid, 6); if (ST.tab === 'heal') { c.fillStyle = col; c.fillRect(bx + 1, ry + 12, Math.max(0, (bwid - 2) * frac), 4); } else { const full = (bwid - 2) * frac; let a = 0, x0 = bx + 1; for (const k of KO) { const q = r.by[ST.tab][k]; if (!q) continue; a += q; const x1 = Math.round(bx + 1 + full * Math.min(1, a / Math.max(1e-6, v))); if (x1 > x0) { c.fillStyle = KN[k][1]; c.fillRect(x0, ry + 12, x1 - x0, 4); x0 = x1; } } }
      G.txt(c, `${Math.round(v)}`, X + W, ry + 9, v > 0 ? '#fff' : '#6a6070', 10, 'right', true);
      if (total > 0 && v > 0) G.txt(c, `${Math.round((v / total) * 100)}%`, X + W - 34, ry + 5, '#a098b0', 8, 'right');
      if (r.card) G.hit(X - 2, ry - 1, W - 36, RH - 1, { info: r.card }); // hover / hold for the unit's details
    });
    if (rows.length > shown.length) G.txt(c, `+${rows.length - shown.length} more`, X + W / 2, ry0 + shown.length * RH + 6, '#a098b0', 9, 'center');
    if (!rows.length) G.txt(c, 'Nothing yet', X + W / 2, ry0 + 12, '#a098b0', 10, 'center');
  }
  // viewing the field after the fight: the dim lifts, survivors stand where the fight left them (idling: nothing left to
  // fight), hover / hold one for its details and current health; drag to pan, zoom as in the fight; Back brings the box back
  // pause and go on, as in the fight; at the end of it (or, backwards, at its beginning) it starts anew from the other end
  function replayGo(dir) { if (dir) { RP.dir = dir; RP.paused = false; return; } if (RP.paused && (RP.dir > 0 ? RP.s >= tape.len - 1e-3 : RP.s <= tape.lo + 1e-3)) RP.s = RP.dir > 0 ? tape.lo : tape.len; RP.paused = !RP.paused; }
  // the strip over your cards: which way it runs, how far it has got (press or drag to go anywhere in it), Speed and pause are where they are in every fight, and the way back to the result is large in the middle of the box
  // under it, your cards to both sides of it (user, 1 Jan: "Move the results button down to the bottom ui, center it, and make it bigger" ... "When inreplay")
  function resultsAt() { const w = 150, h = Math.min(46, TCH - 16); return [Math.round(G.W / 2 - w / 2), Math.round(TY + (TCH - h) / 2), w, h]; }
  function resultsBtn(c) { const [x, y, w, h] = resultsAt(); G.button(c, 'Results', x, y, w, h, '#3d8b4a', replayEnd, { size: 20 }); }
  function drawReplay(c, t) { void t; const h = 24, y = BT - h - 5, x = 6, W = G.W - 12, fwd = RP.dir > 0, arrow = (ax, d, col) => { c.fillStyle = col; for (let i = 0; i < 5; i++) c.fillRect(ax + (d > 0 ? i : 4 - i), y + h / 2 - 5 + i, 1, 10 - 2 * i); };
    G.hit(x, y - 2, W, h + 4, { click: () => {} }); c.fillStyle = 'rgba(14,8,12,0.78)'; c.fillRect(x, y, W, h); c.fillStyle = '#8a6a34'; c.fillRect(x, y, W, 1); c.fillRect(x, y + h - 1, W, 1); c.fillRect(x, y, 1, h); c.fillRect(x + W - 1, y, 1, h);
    const bw = 84, bb = -6; G.button(c, '', x + 3, y + 3, bw, h - 6, fwd ? '#5a4a6a' : '#8a5a2a', null, { size: 11 }); G.hit(x + 3, y, bw, h, { label: fwd ? 'Play it backwards' : 'Play it forwards', click: () => { replayGo(fwd ? -1 : 1); G.Sfx.play('cardSelect'); } }); arrow(x + 10, fwd ? -1 : 1, '#ffd23a'); arrow(x + 15, fwd ? -1 : 1, '#ffd23a'); G.btnTxt(c, fwd ? 'Reverse' : 'Forward', x + 3 + 18 + (bw - 18) / 2, y + h / 2, '#fff', 11, bw - 24);
    const mmss = (v) => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`, tw = 66, x0 = x + bw + 14, x1 = x + W - bb - 12 - tw, L = x1 - x0, k = Math.max(0, Math.min(1, (RP.s - tape.lo) / Math.max(0.01, tape.len - tape.lo))), my = y + h / 2;
    c.fillStyle = '#0a0608'; c.fillRect(x0 - 1, my - 4, L + 2, 8); c.fillStyle = '#3a2c34'; c.fillRect(x0, my - 3, L, 6); c.fillStyle = '#c89a2a'; c.fillRect(x0, my - 3, Math.round(L * k), 6); c.fillStyle = '#ffe08a'; c.fillRect(x0, my - 3, Math.round(L * k), 1);
    { const kx = Math.round(x0 + L * k); c.fillStyle = '#140c10'; c.fillRect(kx - 4, my - 8, 8, 16); c.fillStyle = '#ffd23a'; c.fillRect(kx - 3, my - 7, 6, 14); c.fillStyle = '#fff2c0'; c.fillRect(kx - 3, my - 7, 6, 1); c.fillRect(kx - 3, my - 7, 1, 14); c.fillStyle = '#8a6a20'; c.fillRect(kx - 1, my - 3, 1, 6); c.fillRect(kx + 1, my - 3, 1, 6); }
    G.clockNum(c, `${mmss(RP.s)} / ${mmss(tape.len)}`, x1 + 8 + (tw - 4) / 2, my, '#f0e4c8', 10, 'center', tw - 2);
    const to = (px) => { RP.s = tape.lo + Math.max(0, Math.min(1, (px - x0) / L)) * (tape.len - tape.lo); };
    G.hit(x0 - 8, y - 4, L + 16, h + 8, { down: () => { RP.held = true; to(G.input.x); G.input.drag = { keep: true, move: (px) => { if (RP) to(px); }, drop: () => { if (RP) RP.held = false; }, cancel: () => { if (RP) RP.held = false; } }; } }); }
  function drawView(c, t) {
    const a = Math.max(0, 1 - (G.time - (res.vt || 0)) / 0.25); if (a > 0) { c.fillStyle = `rgba(8,4,10,${(0.62 * a).toFixed(3)})`; c.fillRect(0, 0, G.W, G.H); }
    const touch = G.input.ptype && G.input.ptype !== 'mouse', msg = touch ? 'Hold a unit for its details · drag to pan, pinch to zoom' : 'Hover or right-click a unit for its details · drag to pan, scroll to zoom';
    const nz = G.bodyPx(); c.font = `700 ${nz}px ${G.FONT}`; const mw = c.measureText(msg).width + 16; c.fillStyle = 'rgba(10,6,12,0.6)'; c.fillRect(Math.round(G.W / 2 - mw / 2), 48, Math.round(mw), Math.round(nz + 5)); G.txt(c, msg, G.W / 2, 48 + (nz + 5) / 2, '#e0d8ea', nz, 'center');
    const bw = 150, bx = Math.round(Math.max(6, Math.min(G.W / 2 - bw / 2, G.W - statsPW() * (ST.slide || 0) - bw - 12)));
    const again = canReplay(), rx = bx + (again ? -46 : 0); if (again) G.button(c, 'Replay', rx + bw + 8, BT - 34, 84, 28, '#4a5a8a', replay, { size: 13 });
    G.button(c, res.won ? 'Back to results' : 'Back', rx, BT - 34, bw, 28, '#3d8b4a', () => { view = false; res.back = G.time; G.Sfx.play('cardSelect'); }, { size: 13 });
  }
  function lineStep() { const n = res ? res.lines.length : 0; return n > 4 ? Math.max(13, Math.round(19 - (n - 4) * 1.6)) : 19; } // result lines close up when economy units add more of them (a declaration: hoisted above the return)
  // THE DEN'S RESULT (v0.9.154, user 27 Dec: "Tame or slay is a cool idea, like a bounty system"): the beast's card on the left, to be tamed, the
  // WANTED poster with its reward on the right. You choose one; what comes of it is told in the same place, and the other side fades
  function pickDen(p) { const T = res.tame; if (!T || T.pick !== '') return; T.pick = p; res.pt = 0; res.quip = null;
    if (p === 'bounty') { T.rolled = true; s.money += T.bounty.gold; if (T.bounty.gem) s.gems.push(T.bounty.gem); G.Sfx.play('place'); G.Sfx.play('cashTotal'); if (T.bounty.gem) setTimeout(() => G.Sfx.play('gem'), 260); }
    RN.save(); }
  function drawDen(c, t) {
    const T = res.tame, b = T.bounty, bz = G.bodyPx('body', 12), w = Math.min(G.W - 8, 396), HH = 188, h = 54 + HH + 62, x = Math.round(Math.max(4, Math.min((G.W - w) / 2, G.W - statsPW() * (ST.slide || 0) - 14 - w))), y = Math.round(Math.max(4, (G.H - h) / 2 - 8)), cx = x + w / 2;
    const rolled = T.pick === 'tame' && res.pt > 1.2, over = T.pick === 'bounty' ? res.pt > 0.4 : rolled, def = G.UNITS[T.card.id], add = RN.canAdd(T.card);
    if (T.pick === 'bounty' && !res.paidFx) { res.paidFx = true; if (res.pt < 1) res.coins = Array.from({ length: 26 }, () => ({ x: x + w * 0.75, y: y + 54 + HH * 0.45, vx: (Math.random() - 0.5) * 220, vy: -80 - Math.random() * 160, r: Math.random() * 6 })); }
    if (rolled && !T.rolled) { T.rolled = true; G.Sfx.play(T.ok ? 'tierup' : 'deny'); }
    G.panel(c, x, y, w, h, '#211826', '#140c10', '#ffd23a'); G.hit(x, y, w, h, { click: () => {} });
    G.txt(c, 'Beast defeated!', cx, y + 22, '#ffd23a', 19, 'center', true, true);
    G.txt(c, T.pick === '' ? 'Tame it, or claim the price on its head?' : res.lines.length ? res.lines.map(([l, v]) => `${l} ${paid(v)}`).join(' · ') : ' ', cx, y + 42, T.pick === '' ? '#f0e4c8' : '#ffd23a', G.fitPx(c, 'Tame it, or claim the price on its head?', w - 30, bz), 'center');
    const gap = 10, pw = Math.floor((w - 24 - gap) / 2), Y0 = y + 54, L = x + 12, Rx = L + pw + gap, side = (px, on, col) => { c.fillStyle = '#120a14'; c.fillRect(px - 1, Y0 - 1, pw + 2, HH + 2); c.fillStyle = on ? '#2c2032' : '#1e1622'; c.fillRect(px, Y0, pw, HH); c.strokeStyle = on ? col : 'rgba(255,255,255,0.08)'; c.lineWidth = 1; c.strokeRect(px + 0.5, Y0 + 0.5, pw - 1, HH - 1); };
    // tame it
    { const mine = T.pick === '' || T.pick === 'tame', gone = T.pick === 'bounty' || (rolled && !T.ok), cw = 74, ch = 104, kx = Math.round(L + pw / 2 - cw / 2), ky = Y0 + 9; side(L, mine, '#7dc88a'); c.save(); if (gone) c.globalAlpha = 0.35; G.drawCard(c, T.card, kx, ky, cw, ch, { time: t }); c.restore(); G.hit(kx, ky, cw, ch, { info: T.card });
      const pc = Math.round(T.chance * 100), same = add === 'merge' && s.hand.find((q) => q.id === T.card.id && (q.tier || 1) < G.topTier()), nm = same ? `Evolves yours to Tier ${RN.mergedTier(same, T.card)}` : add === 'ok' ? (T.chance >= 1 ? 'It will join your army' : 'It would join your army') : T.chance >= 1 ? 'You will have to make room' : 'You would have to make room', ln = (s1, col, yy, z = bz) => G.txt(c, s1, L + pw / 2, yy, col, G.fitPx(c, s1, pw - 10, z), 'center');
      if (T.pick === '') { ln(`${pc}% chance${RN.has('dice') ? ' (Loaded Dice)' : ''}`, '#cfe4ff', Y0 + 126); ln(nm, '#b8b0c8', Y0 + 140, G.bodyPx('note', 10)); G.button(c, 'Try to tame it', L + 12, Y0 + HH - 36, pw - 24, 28, '#3d8b4a', () => pickDen('tame'), { size: 13 }); }
      else if (T.pick === 'tame' && !rolled) ln(`Taming${T.chance >= 1 ? '' : ` (${pc}%)`}` + '.'.repeat(1 + ((t * 4) | 0) % 3), '#cfe4ff', Y0 + 136);
      else if (rolled) { ln(T.ok ? 'Tamed!' : 'It broke free', T.ok ? '#7dff8a' : '#ff9a9a', Y0 + 132, 15); ln(T.ok ? (add === 'ok' ? 'It joins your army' : same ? `Yours becomes Tier ${RN.mergedTier(same, T.card)}` : 'It is yours: make room next') : `and fled (${pc}% chance)`, T.ok ? '#c8f0cc' : '#e8c0c0', Y0 + 151); }
      else ln('Turned in', '#8a8098', Y0 + 136); }
    // or claim the bounty
    { const mine = T.pick === '' || T.pick === 'bounty', ph = 128, pp = 96; side(Rx, mine, '#e0b04a'); c.save(); if (!mine) c.globalAlpha = 0.3; G.Bounty.poster(c, Rx + pw / 2 - pp / 2, Y0 + 11, pp, ph, { card: T.card, b, t, paid: T.pick === 'bounty' ? res.pt : null }); c.restore();
      if (b.gem && mine) G.hit(Rx + pw / 2 - pp / 2, Y0 + 11 + ph - 28, pp, 28, { info: { item: { type: 'gem', rarity: b.gem } } });
      if (T.pick === '') G.button(c, `Claim $${b.gold}${b.gem ? ' + gem' : ''}`, Rx + 12, Y0 + HH - 36, pw - 24, 28, '#a8761e', () => pickDen('bounty'), { size: 13 });
      else if (T.pick === 'bounty') { const s1 = `+$${b.gold}${b.gem ? ` and ${/^[aeiou]/i.test(G.gemInfo(b.gem).name) ? 'an' : 'a'} ${G.gemInfo(b.gem).name} gem` : ''}`; G.txt(c, s1, Rx + pw / 2, Y0 + 160, '#ffd23a', G.fitPx(c, s1, pw - 10, 13), 'center'); } }
    const den = canReplay(); if (den) G.button(c, 'Replay', over ? cx - 46 : cx + 32, y + h - 46, 74, 30, '#4a5a8a', replay, { size: 11 });
    G.button(c, 'View battlefield', over ? cx - (den ? 182 : 146) : cx - (den ? 104 : 64), y + h - 46, 128, 30, '#4a5a8a', () => { view = true; res.vt = G.time; spellSel = null; G.Sfx.play('cardSelect'); }, { size: 11 });
    if (over) G.button(c, 'Back to map', cx + (den ? 36 : -4), y + h - 46, 150, 30, '#3d8b4a', cont, { size: 13 });
    if (res.coins) for (const q of res.coins) if (q.y < G.H + 10) { const cw = Math.abs(Math.cos(q.r)) * 10 + 1; c.drawImage(G.icons.coin, q.x - cw / 2, q.y - 5, cw, 10); }
  }
  function drawResult(c, t) {
    c.fillStyle = 'rgba(8,4,10,0.62)'; c.fillRect(0, 0, G.W, G.H);
    if (res.won && res.tame && res.tame.bounty && res.tame.pick != null) { drawDen(c, t); return; }
    // laid out from the top: the money lines, their total, the taming line, a quip; the box grows so none of them ever meet
    // (its sentences all in one size, js/pixfont.js G.bodyPx: the quip and the taming line take two lines if they need them)
    const soft = kind === 'tame' || kind === 'mimic' || kind === 'ambush' || !!SEAK, B = G.bodyPx('body', 12), w = Math.min(G.W - 8, Math.round(360 * Math.max(1, Math.min(1.17, B / 12))));
    if (G.quip && !res.quip) res.quip = res.won ? G.quip('win') : res.greed || res.hoard ? G.heldQuip(res.greed, res.hoard) : res.draw && !soft ? G.DRAW_LINE : G.quip(soft ? 'soft' : 'loss'); // (a draw has its own line: you won the fight and lost the war)
    const qf = res.quip ? G.proseFit(c, `"${res.quip}"`, w - 40, { lines: 2 }) : { h: 0, lh: 0, L: [], z: B }, quipAt = (yy) => G.prose(c, '', x + w / 2, yy, 0, { fit: qf, align: 'center', col: '#ffcf8a' });
    const tl = !res.tame ? '' : res.tame.ok ? `Tamed! ${G.unitName ? G.unitName(G.UNITS[res.tame.card.id], res.tame.card.tier || 1) : G.UNITS[res.tame.card.id].name} (${G.RAR[G.UNITS[res.tame.card.id].rarity].name}, Tier ${res.tame.card.tier || 1}) ${RN.canAdd(res.tame.card) === 'ok' ? 'joins your army' : RN.canAdd(res.tame.card) === 'merge' ? 'joins the one you have' : 'is yours: make room next'}` : `It broke free and fled (${Math.round(res.tame.chance * 100)}% chance)`, tf = tl ? G.proseFit(c, tl, w - 40, { was: 12, lines: 2 }) : { h: 0 };
    const lostSub = res.won ? '' : res.draw ? (soft ? 'Both sides fell together. No reward, but your camp stands.' : 'Both armies fell together. The run is over.') : SEAK ? G.Sea.kinds[SEAK].lostSub : soft ? 'No reward this time, but your camp stands.' : 'Your camp has fallen. The run is over.', sf = res.won ? { h: 0 } : G.proseFit(c, lostSub, w - 40, { was: 12, lines: 2 });
    const n0 = res.won ? res.lines.length : 0, yTot = 62 + n0 * lineStep(), yTame = n0 ? Math.max(n0 > 1 ? 150 : 0, yTot + 24) : 74, yQuip = !res.won ? 84 + sf.h + 12 : Math.max(!n0 ? 0 : 162, res.tame ? yTame + tf.h + 8 : yTot + 22), noQuip = res.won && yQuip + qf.h + 80 > G.H - 8; // (no room for the quip on a short screen: it goes first)
    const h = Math.round(res.won ? Math.max(n0 || !res.tame ? 262 : 190, (noQuip ? (res.tame ? yTame + tf.h : yTot + 12) : yQuip + qf.h) + 80) : Math.max(262, yQuip + qf.h + 80)), x = Math.round(Math.max(4, Math.min((G.W - w) / 2, G.W - statsPW() * (ST.slide || 0) - 14 - w))), y = Math.round(Math.max(4, (G.H - h) / 2 - 13)); // (tall enough for View battlefield to sit above the continue button)
    if (G.panelReady && !G.panelReady(w, h, '#211826', res.won ? '#ffd23a' : '#ff4a4a')) return;
    G.panel(c, x, y, w, h, '#211826', '#140c10', res.won ? '#ffd23a' : '#ff4a4a');
    G.hit(x, y, w, h, { click: () => {} });
    // tuck this box away and look over the field: who's left standing, the fallen, the scorch marks (stats: the top-right button)
    const again = canReplay(); if (again) G.button(c, 'Replay', x + w / 2 + 24, y + h - 80, 84, 26, '#4a5a8a', replay, { size: 11 }); // (user, 31 Dec: "Add an option to replay a battle, with the normal speed controls and a reverse option")
    G.button(c, 'View battlefield', (x + w / 2) - (again ? 112 : 64), y + h - 80, 128, 26, '#4a5a8a', () => { view = true; res.vt = G.time; spellSel = null; G.Sfx.play('cardSelect'); }, { size: 11 });
    if (!res.won) {
      G.txt(c, SEAK ? G.Sea.kinds[SEAK].lost : kind === 'tame' ? 'The beast escaped' : kind === 'mimic' ? 'The mimic scuttled off' : kind === 'ambush' ? 'You broke out and fled' : 'DEFEAT', (x + w / 2), y + 44, '#ff6a5a', 26, 'center', true, true);
      G.prose(c, '', x + w / 2, y + 84, 0, { fit: sf, align: 'center', col: '#e8d0d0' }); quipAt(y + yQuip);
      G.button(c, SEAK ? 'Onward' : soft ? 'Back to map' : 'Continue', (x + w / 2) - 70, y + h - 46, 140, 30, '#7a4a3a', cont, { size: 13 }); return;
    }
    G.txt(c, SEAK ? G.Sea.kinds[SEAK].won + '!' : kind === 'tame' ? 'Beast defeated!' : kind === 'mimic' ? 'Mimic slain!' : kind === 'ambush' ? 'Ambush repelled!' : 'Territory claimed!', (x + w / 2), y + 26, '#ffd23a', 19, 'center', true, true);
    const LS = lineStep(), fs = LS < 17 ? Math.min(B, G.bodyMin(11)) : B;
    res.lines.slice(0, res.shown).forEach(([l, v], i) => { G.txt(c, l, x + 24, y + 58 + i * LS, '#f0e4c8', fs); G.txt(c, paid(v), x + w - 24, y + 58 + i * LS, v < 0 ? '#ff9a8a' : '#ffd23a', Math.max(fs, G.bodyMin(12)), 'right'); });
    const done = res.shown >= res.lines.length;
    if (done && res.lines.length) G.txt(c, `Total  +$${res.total}`, x + w - 24, y + 62 + res.lines.length * LS, '#fff', 15, 'right');
    if (done && res.lines.length && kind === 'tutorial' && G.Guide) G.Guide.at('result', { slots: res.lines.some((l) => /^Unused team slots/.test(l[0])), lines: [x + 14, y + 46, w - 28, 30 + res.lines.length * LS] });
    if (done && G.quip && !noQuip && !(res.tame && res.t <= res.lines.length * PAY + 1.2)) quipAt(y + yQuip);
    if (done && res.tame) {
      const ty = y + yTame, rolled = res.t > res.lines.length * PAY + 1.2;
      if (!rolled) G.txt(c, `Attempting to tame (${Math.round(res.tame.chance * 100)}%${RN.has('dice') ? ', Loaded Dice' : ''})` + '.'.repeat(1 + ((t * 4) | 0) % 3), (x + w / 2), ty, '#cfe4ff', B, 'center');
      else { if (!res.tame.rolled) { res.tame.rolled = true; G.Sfx.play(res.tame.ok ? 'tierup' : 'deny'); }
        G.prose(c, '', x + w / 2, ty, 0, { fit: tf, align: 'center', col: res.tame.ok ? '#7dff8a' : '#ff9a9a' }); }
      if (!rolled) return;
    }
    if (done) G.button(c, ORC ? ORC.label() : SEAK ? G.Sea.kinds[SEAK].next || 'Claim the plunder' : kind === 'boss' && !s.fortChest ? 'Claim the stage' : kind === 'tame' ? 'Back to map' : kind === 'mimic' ? 'Claim the hoard' : s.fortChest ? 'Open the strongbox' : 'To the shop', (x + w / 2) - 75, y + h - 42, 150, 30, '#3d8b4a', ORC && ORC.fake() ? () => ORC.tear(x, y, w, h) : cont, { size: ORC ? 20 : 13 });
    if (done && ORC && ORC.fake()) ORC.box(c, { x, y, w, h, coins: res.coins, title: ['Territory claimed!', x + w / 2, y + 26, 19], btns: [['View battlefield', x + w / 2 - 64, y + h - 80, 128, 26, '#4a5a8a', 11], [ORC.label(), x + w / 2 - 75, y + h - 42, 150, 30, '#3d8b4a', 20]] }); // (the boss's own business with this box: js/finalboss.js, js/winbreak.js)
    if (res.coins) for (const q of res.coins) if (q.y < G.H + 10) { const w = Math.abs(Math.cos(q.r)) * 10 + 1; c.drawImage(G.icons.coin, q.x - w / 2, q.y - 5, w, 10); }
  }
};

const INTEREST_TIP = { k: 'interest', pol: 0, name: 'Interest', col: '#ffd23a', desc: '', get icon() { return G.icons.coin; } }; // (hover or hold your gold in the shop)
const GOLD_TIP = { k: 'gold', pol: 0, name: 'Your gold', col: '#ffd23a', desc: '', get icon() { return G.icons.coin; } }, GOLD_WIN = { b: null, at: -9, lines: [], total: 0 }; // (the plate at the top of a battle)

// ---------- SHOP ART: Snik's travelling stall ----------
// The shop is Snik the goblin trader's roadside stall: the land of the stage behind (js/backs.js),
// a great cloth roof over bent timbers that ripples in the wind, a lantern, a shelf for the cards, a cloth-covered table for
// the relic and packs, his wagon, and Snik himself in 2x pixels (rubs his hands, darts his eyes, blinks, twitches an ear,
// talks in a typed-out speech bubble). The elite stall is the same cart dressed up: purple and gold, finer hat, monocle.
// Everything takes the shop layout L (see layout() in G.ShopScene) and draws at logical resolution.
G.ShopArt = (() => {
  const shade = (col, f) => G.Art.shade(col, f);
  const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const PAL = {
    n: { trim: '#d8a838', cloth: '#8a2a2a', clothD: '#5a1a1a', fringe: '#e0b040', wagon: '#6a4428', wagonD: '#3e2616',
      hat: '#6a2a3a', hatD: '#481a28', band: '#d8a838', feather: '#f0d860', featherD: '#b8902a', vest: '#2e5a5e', vestD: '#1c3a3e', scarf: '#a83a2a', scarfD: '#7a2418', cuff: '#e0d2ae',
      glass: '#ffcf6a', glow: '255,196,110', name: "SNIK'S GOODS", dim: 'rgba(14,8,6,0.26)' },
    e: { trim: '#ffd86a', cloth: '#4a1a6a', clothD: '#2c0c42', fringe: '#ffd86a', wagon: '#3e2648', wagonD: '#22122a',
      hat: '#2e1a4a', hatD: '#1c0e30', band: '#ffd86a', feather: '#5ad0c8', featherD: '#2a7a8a', vest: '#5a1a3a', vestD: '#380c22', scarf: '#ffd86a', scarfD: '#c89a2a', cuff: '#f0e6d0',
      glass: '#e8b8ff', glow: '226,170,255', name: "SNIK'S FINEST", dim: 'rgba(30,8,44,0.36)' },
  };
  const SK = { s: '#7cb84a', d: '#5a9034', dd: '#3e6a24', l: '#9cd468', o: '#16200e' };
  // ---- what Snik says. {name} = the card involved (a line with it is only used when there is one) ----
  const LINES = {
    // in the third world he has seen marches like yours before (added to the others there: js/story.js)
    greet3: ["Same flag as the last lot! Good customers, they were.", "Long way from the forest, eh? You look... taller.", "The last hero who shopped here wanted a crown. Never came back."],
    idle3: ["The Emperor? Used to be a customer. Nice kid.", "Funny. Your eyes weren't that red back in the forest.", "I sell to both sides. It's always the same side in the end."],
    leave3: ["If you end up on that throne, remember who sold you the gear!", "Greet the Emperor from me! Whoever it is this time."],
    greet: ["Welcome, welcome! Coin first, questions later.", "Ah, a customer! My favourite kind of person.", "Step right up! Everything's genuine. Mostly.", "Fresh off the road! Best prices in the realm!", "You look like someone with gold to spend!"],
    idle: ["Take your time... but not too much time.", "Everything's on sale! Prices are final.", "Psst. That one's my favourite.", "Touch it, you bought it. Kidding! Mostly.", "Fine wares for fine fighters!", "Don't mind the smell. That's the mule.", "No haggling. I always win anyway.", "Go on, treat yourself. I insist!"],
    buy: ["A steal! ...For me, anyway. Hehe.", "Great pick! Best one I had. Probably.", "Pleasure doing business! No refunds.", "Excellent taste! Expensive taste, too.", "Sold! You've got a merchant's eye, friend.", "Barely cursed, that one. You'll love it!", "Worth every coin! Every coin. Mine now.", "{name}! Fine soldiers. Slightly used."],
    merge: ["Two of a kind! Now THAT's a deal.", "Look at 'em grow! Told you it was worth it.", "Stronger already! You owe me a thank-you."],
    relic: ["A genuine relic! Found it... somewhere.", "Older than my gran, that. Handle it gently.", "Magic stuff! Don't ask where I got it."],
    wagon: ["More room? One moment!", "Ooh! Wait right there!", "Got just the thing. Hold on!"], // (as he goes to fetch the pack, and once it stands there)
    wagonDone: ["Phew! There. Heavy, that one.", "One more pack, still warm!", "There! Don't ask who packed it."],
    gem: ["Shiny! Polished it myself. With spit.", "A real gem! Not glass. I checked. Once."],
    horn: ["Toot that and more friends come running!", "Loud, isn't it? No returns on the horn."],
    sell: ["A fair price! Totally fair. Don't check.", "I'm practically robbing myself here!", "Generous, that's me. Far too generous!", "I'll take that off your hands. Out of kindness.", "Best offer on this road. Honest!", "Hehe... I mean, what a loss for me!", "{name}? I'll find 'em a nice home. Probably."],
    reroll: ["Fresh stock, just for you!", "New wares, straight off the... cart.", "Ooh, let me dig in the back...", "Shiny new junk! I mean, treasures!", "Didn't like those? Neither did I."],
    wasted: ["Ten times! TEN! And not one coin in my till!", "Do I look like a museum to you? BUY something!", "You're wasting my time, and my time costs extra.", "That's good stock you're turning your nose up at!", "Every one of those was a treasure. You wound me.", "Look, look, look. Spend, spend, spend! That's how it works!", "My arms hurt. My back hurts. My feelings hurt.", "You insult my wares, you insult my mother. She made half of 'em!"],
    mad: ["Hmph.", "Still just looking, are we?", "I've seen gravestones spend more.", "The mule and I are both judging you.", "Purse stuck, is it? Need a crowbar?", "Go on. Waste some more of my evening."],
    madGreet: ["Oh. You again. Buying this time?", "Back to stare at my shelves, are you?", "Hands where I can see 'em. Coin where I can count it."],
    finally: ["FINALLY! I take back most of what I said.", "A sale! He lives! All is forgiven.", "There. Was that so hard?", "Coin! Sweet coin! We're friends again."],
    broke: ["No coin, no deal, friend.", "Your purse is lighter than your head!", "I don't do credit. Or charity.", "Come back with more shinies."],
    full: ["No room? Sell me something, then!", "Pockets full! Lighten the load. I'm buying!"],
    pick: ["Ooh, that one? Good eye.", "Ah, {name}! A fine choice.", "Go on, it's practically free."],
    packBack: ["Good pulls? Told you they were lucky packs!", "Back already? Find anything shiny?", "Every pack's a winner! Some more than others."],
    mapBack: ["Seen enough road? My wares are right here!", "Plotting a route? Stock up first!", "All roads lead back to Snik."],
    leave: ["Come back soon! With fuller pockets!", "Off you go! Don't die, you're a good customer.", "Safe roads! Tell your friends about Snik!"],
    poke: ["Oi! Hands off the merchandise. That's me!", "Tickles! Buy something instead.", "I'm not for sale. ...Make me an offer."],
    toy: ["Ahh, that's, uh... not for sale. NOT for sale!", "Oi! That's not stock, that's... personal. Not for sale!", "Hey hey HEY! Family heirloom. Very old. Not for sale!"],
  };
  const LINES_E = { // the elite stall: finer goods, oilier manners
    greet: ["Ah, a discerning customer. Only the finest here.", "Psst... rare goods. Very rare. Very pricey.", "Welcome to the special stock. Shh!"],
    idle: ["Rare stock, friend. Won't see it again.", "Finest wares on the road. Finest prices, too.", "Don't ask where it came from. Just enjoy it."],
    buy: ["Exquisite choice! Worth a king's ransom.", "Ah, a connoisseur! A pleasure, truly.", "Rare as a dragon's tooth, that. Enjoy!", "{name}! Hand-picked. By me. For you."],
    sell: ["For you? A special price. Specially low.", "A generous offer from a generous goblin.", "I'll take it. Purely as a favour, of course.", "{name}? Hmm. I'm being far too kind."],
    broke: ["Fine goods need fine coin, friend.", "Window shopping? Hmph.", "Finest stock. Not finest credit."],
    leave: ["Until next time, dear customer.", "Do come back. Bring a bigger purse."],
  };
  const MOOD = { greet: 'happy', buy: 'happy', merge: 'happy', relic: 'happy', wagon: 'happy', wagonDone: 'happy', gem: 'happy', horn: 'happy', reroll: 'happy', packBack: 'happy', finally: 'happy', wasted: 'sour', mad: 'sour', madGreet: 'sour', sell: 'smug', pick: 'smug', poke: 'sour', broke: 'sour', full: 'sour', toy: 'sour' };

  function backdrop(c, t, P, L) {
    if (L && G.ShopBack) { G.ShopBack.draw(c, L, G.Run.s.stage, P === PAL.e, t); return; } // the land behind the stall (js/backs.js)
    const bi = Math.max(0, Math.min(G.BIOMES.length - 1, G.Run.s.stage | 0));
    if (G.Skin && G.Skin.mapBackdrop) G.Skin.mapBackdrop(c, bi, t);
    else { const b = G.BIOMES[bi], gr = c.createLinearGradient(0, 0, 0, G.H); gr.addColorStop(0, b.sky); gr.addColorStop(0.5, shade(b.sky, 0.3)); gr.addColorStop(0.52, b.grass[1]); gr.addColorStop(1, b.dirt); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H); }
    R(c, 0, 0, G.W, G.H, P.dim); // evening dim so the stock stands out
  }
  // his wagon fills the stall's right end behind him: planks, a bottle shelf, a hanging pan, a spare wheel
  function wagon(c, t, L, P) {
    const x0 = L.MX - 3, y0 = L.AWB - 2, y1 = L.TS - 5, w = G.W - x0, h = y1 - y0, cx = L.MX + L.MW / 2;
    R(c, x0 - 1, y0, 1, h, '#140c10');
    for (let x = x0, i = 0; x < G.W; x += 10, i++) { R(c, x, y0, 10, h, i % 2 ? P.wagon : shade(P.wagon, 0.08)); R(c, x, y0, 1, h, P.wagonD); }
    const gr = c.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(0,0,0,0.38)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)'); c.fillStyle = gr; c.fillRect(x0, y0, w, h);
    bookcase(c, t, L, P); // shelves of books and trinkets behind him (pixel art; the old bottle shelf and hanging pan are gone)
    const wr = 15, wx = G.W - wr - 9, wy = y1 - wr - 1; // the spare wheel
    if (wx - wr > cx + 26) { const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(wheelArt(), Math.round(wx) - 17, Math.round(wy) - 17); c.imageSmoothingEnabled = sm; }
  }
  // the spare wheel as pixel art (one pixel per game pixel, lit from the top left), made once
  let wheelCv = null;
  if (G.Mem) G.Mem.addGone(() => { wheelCv = toyCv = null; roofCv.clear(); tillCv.clear(); for (const k in caseCv) delete caseCv[k]; }); // (every kept picture turned blank: js/core.js)
  function wheelArt() {
    if (wheelCv) return wheelCv;
    const N = 35, C = 17, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    const lit = (x, y) => (-(x - C) - (y - C)) / Math.max(1, Math.hypot(x - C, y - C)); // +1 toward the light, -1 away
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const d = Math.hypot(x - C, y - C), L = lit(x, y);
      if (d > 16.5) continue;
      if (d > 15.4) { px(x, y, '#1a0e08'); continue; } // outline
      if (d > 14.2) { px(x, y, L > 0.45 ? '#6e7078' : L < -0.45 ? '#2a2a30' : '#4a4c54'); continue; } // iron tyre
      if (d > 11.6) { px(x, y, L > 0.5 ? '#b07c48' : L < -0.4 ? '#5e3c20' : '#8a5a30'); continue; } // the felloe (wooden rim)
      if (d > 10.6) { px(x, y, '#2a1a10'); continue; } // its inner edge
      if (d <= 3.6) { px(x, y, d > 2.6 ? '#1a0e08' : L > 0.3 ? '#b8946a' : '#8a6a42'); continue; } // hub
      // eight spokes, two pixels wide, each with a lit edge and a shadow edge
      for (let k = 0; k < 8; k++) { const sa = k * Math.PI / 4 + 0.3, perp = (x - C) * Math.sin(sa) - (y - C) * Math.cos(sa), along = (x - C) * Math.cos(sa) + (y - C) * Math.sin(sa);
        if (along > 0 && Math.abs(perp) < 1.25) { px(x, y, perp < -0.25 ? '#8a5a30' : perp > 0.6 ? '#3e2614' : '#6a4428'); break; } }
    }
    px(C - 1, C - 1, '#e0c090'); // a glint on the hub
    wheelCv = cv; return cv;
  }
  // ---- the bookcase behind Snik: a tall case of shelves (books, a leaning one, stacks, and trinkets: potions, a skull, a
  // candle, a scroll, a little chest, a jar of eyeballs, coins, a crystal ball), pixel art at 1 px per game px, made once per
  // stall size. One spot on a low shelf at its left (where he can't hide it) is kept for his golden trinket (toySpot). ----
  const CASE_RH = 30, caseCv = {}; // (the books' measure; a tall case has more air above them)
  const caseGeom = (L) => { const x0 = L.MX - 3, top = L.AWB + 20, y1 = L.TS - 5, w = Math.max(0, G.W - 7 - x0), h = Math.max(0, y1 - top);
    const boards = [], rh = h > 4 * CASE_RH + 10 ? 40 : CASE_RH; for (let b = h - 4; b - rh >= 6; b -= rh) boards.push(b); return { x0, top, w, h, boards }; };
  // where the trinket lies (game px, its left end and the shelf top it rests on), or null if the case is too small
  function toySpot(L) { const G0 = caseGeom(L); if (G0.boards.length < 2 || G0.w < 40) return null; return { x: G0.x0 + 4, y: G0.top + G0.boards[1], w: 18 }; }
  function bookcase(c, t, L, P) {
    const g0 = caseGeom(L); if (g0.w < 30 || g0.boards.length < 1) return;
    const el = P === PAL.e, key = g0.w + 'x' + g0.h + (el ? 'e' : 'n') + G.landOf(G.Run.s.stage);
    let A = caseCv[key];
    if (!A) {
      const cv = document.createElement('canvas'); cv.width = g0.w; cv.height = g0.h; const g = cv.getContext('2d');
      const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
      let sd = (1337 + (el ? 71 : 0) + G.landOf(G.Run.s.stage) * 13 + g0.w * 7) >>> 0; const rnd = () => { sd = (sd + 0x6D2B79F5) >>> 0; let q = sd; q = Math.imul(q ^ (q >>> 15), q | 1); q ^= q + Math.imul(q ^ (q >>> 7), q | 61); return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
      const pick = (a) => a[(rnd() * a.length) | 0], W = g0.w, H = g0.h, O = '#140c10';
      const WD = el ? ['#3a2246', '#2a1636', '#4e2e5e', '#1c0e26'] : ['#5a3a22', '#462c18', '#76502e', '#2e1c10']; // case wood: body, back, lit edge, dark
      // the case: back boards, side posts, a cornice
      px(0, 0, W, H, O); px(2, 3, W - 4, H - 3, WD[1]);
      for (let x = 2; x < W - 2; x += 18) px(x, 3, 1, H - 3, shade(WD[1], -0.14));
      px(0, 0, 3, H, WD[0]); px(0, 0, 1, H, WD[2]); px(W - 3, 0, 3, H, WD[0]); px(W - 1, 0, 1, H, WD[3]);
      px(0, 0, W, 3, WD[0]); px(0, 0, W, 1, WD[2]); px(0, 3, W, 1, O);
      const BOOK = el ? ['#472a62', '#33305e', '#57284e', '#3c2350'] : ['#5e2c26', '#33404c', '#3e4a30', '#6b4624']; // (a few quiet leathers)
      const GOLD = el ? '#ffd86a' : '#d8a838', BAND = el ? '#8a6a5a' : '#8a6430';
      const book = (x, by, bw, bh, col) => { px(x, by - bh, bw, bh, O); px(x + 1, by - bh + 1, bw - 1, bh - 1, col); px(x + 1, by - bh + 1, 1, bh - 1, shade(col, 0.18)); px(x + 1, by - bh + 1, bw - 1, 1, shade(col, 0.28));
        if (bw >= 3 && rnd() < 0.5) px(x + 1, by - bh + 4, bw - 1, 1, BAND); };
      const lean = (x, by, bh, col) => { for (let k = 0; k < bh; k++) { const sx = x + Math.floor(k / 3); px(sx, by - 1 - k, 4, 1, O); if (k > 0 && k < bh - 1) px(sx + 1, by - 1 - k, 2, 1, k === 3 ? BAND : col); } return Math.floor(bh / 3) + 4; };
      const stack = (x, by) => { const n = 2 + ((rnd() * 3) | 0); let y = by, mw = 0; for (let k = 0; k < n; k++) { const bw = 9 + ((rnd() * 4) | 0), bh = 2 + ((rnd() * 2) | 0), ox = (rnd() * 2) | 0, col = pick(BOOK);
        px(x + ox, y - bh - 1, bw, bh + 1, O); px(x + ox + 1, y - bh, bw - 2, bh, col); px(x + ox + 1, y - bh, bw - 2, 1, shade(col, 0.25)); px(x + ox + 2, y - bh + (bh > 2 ? 1 : 0), 1, 1, '#e8dcc0'); y -= bh + 1; mw = Math.max(mw, bw + ox); } return mw + 1; };
      const TR = {
        potion: (x, by) => { const col = pick(['#5ab0ff', '#e8504a', '#7ad06a', '#c890ff', '#ffb040']); px(x, by - 7, 7, 7, O); px(x + 1, by - 6, 5, 5, col); px(x + 1, by - 6, 1, 3, 'rgba(255,255,255,0.55)'); px(x + 2, by - 10, 3, 3, O); px(x + 3, by - 9, 1, 2, '#e8f0ff'); px(x + 2, by - 11, 3, 1, '#a07a4a'); return 8; },
        bottle: (x, by) => { const col = pick(['#3a8a4a', '#8a3a3a', '#4a5a9a']); px(x, by - 11, 5, 11, O); px(x + 1, by - 10, 3, 10, col); px(x + 1, by - 10, 1, 8, 'rgba(255,255,255,0.4)'); px(x + 1, by - 14, 3, 3, O); px(x + 2, by - 15, 1, 2, '#c8a070'); return 6; },
        skull: (x, by) => { px(x, by - 7, 8, 7, O); px(x + 1, by - 6, 6, 4, '#e8e0c8'); px(x + 2, by - 2, 4, 2, '#d0c6a8'); px(x + 2, by - 5, 1, 2, O); px(x + 5, by - 5, 1, 2, O); px(x + 3, by - 2, 1, 1, O); px(x + 1, by - 6, 1, 1, '#ffffff'); return 9; },
        candle: (x, by) => { px(x, by - 9, 4, 9, O); px(x + 1, by - 8, 2, 8, '#f0e8d0'); px(x + 1, by - 8, 1, 3, '#ffffff'); px(x + 2, by - 5, 1, 2, '#d8d0b8'); px(x - 1, by - 1, 6, 1, '#8a8a96'); A0.fl.push([x + 1, by - 11]); return 6; },
        scroll: (x, by) => { px(x, by - 4, 10, 4, O); px(x + 1, by - 3, 8, 2, '#e8dcb0'); px(x + 1, by - 3, 8, 1, '#fff4d0'); px(x + 4, by - 4, 2, 4, '#a83a2a'); return 11; },
        chest: (x, by) => { px(x, by - 7, 10, 7, O); px(x + 1, by - 6, 8, 5, '#8a5a30'); px(x + 1, by - 6, 8, 1, '#a87444'); px(x + 1, by - 4, 8, 1, GOLD); px(x + 4, by - 5, 2, 2, GOLD); px(x + 4, by - 4, 1, 1, O); return 11; },
        jar: (x, by) => { px(x, by - 9, 8, 9, O); px(x + 1, by - 8, 6, 7, '#7aa0a8'); px(x + 1, by - 9, 6, 1, '#6a4a2e'); for (const [ex, ey] of [[2, 6], [4, 4], [5, 7], [2, 3]]) { px(x + ex, by - ey, 2, 2, '#f0f0e8'); px(x + ex + 1, by - ey + 1, 1, 1, pick(['#2a6a2a', '#7a2a2a', '#2a3a7a'])); } px(x + 1, by - 8, 1, 5, 'rgba(255,255,255,0.45)'); return 9; },
        coins: (x, by) => { const n = 2 + ((rnd() * 3) | 0); for (let k = 0; k < n; k++) { px(x, by - 2 - k * 2, 6, 2, O); px(x + 1, by - 2 - k * 2, 4, 1, '#ffd23a'); px(x + 1, by - 1 - k * 2, 4, 1, '#b08020'); } px(x + 7, by - 2, 4, 2, O); px(x + 8, by - 2, 2, 1, '#ffd23a'); return 12; },
        orb: (x, by) => { px(x + 1, by - 2, 6, 2, O); px(x + 2, by - 2, 4, 1, '#8a6a3a'); px(x + 1, by - 9, 6, 7, O); px(x, by - 8, 8, 5, O); px(x + 2, by - 8, 4, 5, el ? '#c890ff' : '#7ab0ff'); px(x + 1, by - 7, 6, 3, el ? '#c890ff' : '#7ab0ff'); px(x + 2, by - 8, 2, 1, '#ffffff'); return 9; },
        glass: (x, by) => { px(x, by - 10, 7, 2, O); px(x, by - 2, 7, 2, O); px(x + 1, by - 9, 5, 1, '#8a6a3a'); px(x + 1, by - 2, 5, 1, '#8a6a3a'); px(x + 1, by - 8, 5, 6, O); px(x + 2, by - 8, 3, 2, '#e8d8a0'); px(x + 3, by - 6, 1, 2, '#e8d8a0'); px(x + 2, by - 4, 3, 1, '#e8d8a0'); return 8; },
        helm: (x, by) => { px(x, by - 8, 10, 8, O); px(x + 1, by - 9, 8, 1, O); px(x + 1, by - 7, 8, 6, '#8a90a0'); px(x + 2, by - 8, 5, 1, '#c6ccd8'); px(x + 1, by - 7, 2, 4, '#c6ccd8'); px(x + 7, by - 6, 2, 5, '#565a68'); px(x + 3, by - 4, 6, 1, O); px(x + 4, by - 12, 2, 4, '#b83a2a'); px(x + 6, by - 11, 2, 3, '#7a2418'); return 11; },
        vase: (x, by) => { const col = pick(['#2f8a94', '#b04068', '#4a5a9a']); px(x + 1, by - 9, 7, 9, O); px(x, by - 7, 9, 5, O); px(x + 2, by - 8, 5, 7, col); px(x + 1, by - 6, 7, 3, col); px(x + 2, by - 7, 1, 4, shade(col, 0.4)); px(x + 1, by - 5, 7, 1, GOLD); px(x + 2, by - 11, 5, 2, O); px(x + 3, by - 11, 3, 1, shade(col, 0.25)); return 10; },
        plant: (x, by) => { px(x + 1, by - 5, 7, 5, O); px(x + 2, by - 4, 5, 4, '#b8643a'); px(x + 2, by - 4, 5, 1, '#d8844a'); for (const [a, b, n] of [[4, 6, 6], [2, 6, 4], [6, 6, 5], [0, 7, 2], [8, 8, 2]]) { px(x + a, by - b - n + 1, 1, n, '#3a6a2a'); px(x + a - 1, by - b - n + 1, 2, 2, '#6fa83e'); } return 10; },
        crown: (x, by) => { px(x, by - 7, 11, 7, O); px(x + 1, by - 3, 9, 2, '#f0c850'); for (const k of [1, 5, 9]) px(x + k, by - 6, 1, 3, '#f0c850'); px(x + 3, by - 4, 1, 1, '#f0c850'); px(x + 7, by - 4, 1, 1, '#f0c850'); px(x + 1, by - 1, 9, 1, '#8a5a18'); px(x + 5, by - 3, 1, 1, '#e8384a'); px(x + 2, by - 3, 1, 1, '#5ad0ff'); px(x + 8, by - 3, 1, 1, '#5ad0ff'); return 12; },
        globe: (x, by) => { px(x + 2, by - 2, 6, 2, O); px(x + 3, by - 1, 4, 1, GOLD); px(x + 1, by - 11, 8, 9, O); px(x, by - 10, 10, 7, O); px(x + 2, by - 10, 6, 7, '#3a7ab0'); px(x + 1, by - 9, 8, 5, '#3a7ab0'); px(x + 3, by - 9, 3, 3, '#6fa84e'); px(x + 6, by - 6, 2, 2, '#6fa84e'); px(x + 2, by - 9, 1, 2, '#a8d8f0'); px(x + 9, by - 9, 1, 6, GOLD); return 11; },
      };
      const KINDS = ['potion', 'bottle', 'skull', 'candle', 'scroll', 'chest', 'jar', 'coins', 'orb', 'glass', 'helm', 'vase', 'plant', 'globe'].concat(el ? ['crown'] : []);
      const A0 = { cv, fl: [] }; A = A0; // (candle flames are drawn live, flickering)
      const used = new Set(); // (trinkets don't repeat until every kind has been placed once)
      g0.boards.forEach((b, r) => {
        // the board: a lit top edge, its front, a shadow under it on the back panel
        px(2, b, W - 4, 1, WD[2]); px(2, b + 1, W - 4, 2, WD[0]); px(2, b + 3, W - 4, 1, O); px(2, b + 4, W - 4, 2, 'rgba(0,0,0,0.35)');
        // each shelf holds two things, one on either side of him: a short row of books, and across from it a trinket or a small stack.
        // The boards behind him stay bare, and so does the corner behind the spare wheel, so he stands out
        const mid = W / 2 + 3, wide = Math.max(0, W / 2 - 34), res = r === 1 ? 26 : 6, books = (r + G.landOf(G.Run.s.stage)) % 2; // (row 1 keeps its left end clear for the golden trinket)
        const row = (x, x1) => { const n = 3 + ((rnd() * 3) | 0); for (let k = 0; k < n; k++) { const bw = 4 + ((rnd() * 2) | 0); if (x + bw > x1) return; book(x, b, bw, Math.round(CASE_RH * (0.46 + rnd() * 0.2)), pick(BOOK)); x += bw; } if (rnd() < 0.5 && x + 11 < x1) lean(x, b, Math.round(CASE_RH * 0.5), pick(BOOK)); };
        const thing = (x) => { if (rnd() < 0.25) { stack(x, b); return; } let k = pick(KINDS), tries = 0; while (used.has(k) && tries++ < 20) k = pick(KINDS); used.add(k); TR[k](x, b); };
        if (res + 14 < wide) { if (books === 0 && r !== 1) row(res, wide); else if (r !== 1) thing(res + ((rnd() * Math.max(1, wide - res - 14)) | 0)); }
        if (b < H - 44 || W < 110) { const x0 = Math.round(mid + 31); if (x0 + 14 < W - 6) { if (books === 1 || r === 1) row(Math.max(x0, W - 27), W - 4); else thing(Math.max(x0, W - 18)); } }
      });
      { const up = g0.boards.length ? g0.boards[g0.boards.length - 1] - 26 : 0; if (up > 22 && G.ShopBack) { px(3, 4, W - 6, 1, WD[3]); g.drawImage(G.ShopBack.hang(W - 8, Math.min(30, up), el, G.Run.s.stage | 0), 4, 5); } } // wares hung in its open top
      // a little shading: darker toward the bottom and the sides, so the case sits back behind him
      const sg = g.createLinearGradient(0, 0, 0, H); sg.addColorStop(0, 'rgba(0,0,0,0.12)'); sg.addColorStop(1, 'rgba(0,0,0,0.34)'); g.fillStyle = sg; g.fillRect(2, 3, W - 4, H - 3);
      caseCv[key] = A;
    }
    const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(A.cv, g0.x0, g0.top); c.imageSmoothingEnabled = sm;
    for (const [fx, fy] of A.fl) { const f = Math.sin(t * 13 + fx) > 0 ? 0 : 1; R(c, g0.x0 + fx, g0.top + fy + f, 2, 2 - f, '#ffd86a'); R(c, g0.x0 + fx, g0.top + fy - 1 + f, 1, 1, '#fff4c0'); }
  }
  // his golden trinket, lying on its side (pixel art, 18 x 10): a shaft that droops a little to a flared tip, a pair below its base
  let toyCv = null;
  function toyArt() {
    if (toyCv) return toyCv; const cv = document.createElement('canvas'); cv.width = 18; cv.height = 10; const g = cv.getContext('2d');
    const K = { O: '#3a2410', G: '#ffd84a', S: '#c89a20', L: '#fff6c0', T: '#ffbe52', D: '#d08a2c' };
    ['.OOOOOO...........',
      'OGLLLLGOOOO.......',
      'OGGGGGGLLLLOO.....',
      'OGGGGGGGGGGLLOOO..',
      'OSGGGGGGGGGGGSTTO.',
      'OGLGSGLGSGGGGSTLTO',
      'OGGGSGGGOSSGGSTTTO',
      'OGGGSGGGO.OSSSTTTO',
      'OSGGSGGSO..OOODDO.',
      '.OSSOSSO......OO..'].forEach((r, y) => { for (let x = 0; x < 18; x++) if (K[r[x]]) { g.fillStyle = K[r[x]]; g.fillRect(x, y, 1, 1); } });
    toyCv = cv; return cv;
  }
  function toy(c, x, y, a = 1) { const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; const ga = c.globalAlpha; c.globalAlpha = ga * a; c.drawImage(toyArt(), Math.round(x), Math.round(y) - 10); c.globalAlpha = ga; c.imageSmoothingEnabled = sm; }
  // the shelf the cards stand on, the posts, and the table (cloth runner under the stock, a fringe over its edge)
  function shelfAndTable(c, t, L, P) {
    { const rb = ribArt(L.TS + 2, P); put(c, rb, L.RX - 5, 0); put(c, rb, G.W - 10, 0, true); } // the bent timbers the roof is drawn over
    // (it all stands still: painted once, in two pieces)
    const top = L.y1 + L.ch - 1, lay = L.TS - 8, key = [L.RX, L.MX, L.TS, L.IX0, L.IX1, L.y1, L.ch, G.W, G.H, P.cloth, P.clothD, P.trim, P.fringe].join();
    G.Kept.still(c, 'shelf', key, L.RX + 3, top, L.MX - L.RX, 24, (g) => shelf(g, L)); G.Kept.still(c, 'table', key, L.RX - 5, lay, G.W - L.RX + 6, G.H - lay + 1, (g) => table(g, L, P));
  }
  function shelf(c, L) {
    const sy = L.y1 + L.ch, sx0 = L.RX + 4, sx1 = L.MX - 3;
    R(c, sx0, sy - 1, sx1 - sx0, 1, '#2a1a10'); R(c, sx0, sy, sx1 - sx0, 2, '#b8844a'); R(c, sx0, sy + 2, sx1 - sx0, 4, '#7a4e2a'); R(c, sx0, sy + 6, sx1 - sx0, 1, '#2a1a10');
    // a corner brace under each end of it: one leg against the timber, one under the board, a gently hollowed edge between them
    for (const d of [1, -1]) { const x = d > 0 ? sx0 : sx1, N = 14, wd = (k) => Math.max(1, Math.round(N * Math.pow(1 - k / N, 1.35))), bar = (k, a, w, col) => R(c, d > 0 ? x + a : x - a - w, sy + 7 + k, w, 1, col);
      for (let k = 0; k < N; k++) { const w = wd(k); bar(k, 0, w + 1, '#2a1a10'); bar(k, 0, w, k % 5 === 3 ? '#643f22' : '#744a28'); bar(k, 0, 1, d > 0 ? '#8e6038' : '#5a3a20'); bar(k, w - 1, 1, d > 0 ? '#5a3a20' : '#8e6038'); } bar(N, 0, 2, '#2a1a10'); R(c, d > 0 ? x + 3 : x - 4, sy + 10, 1, 1, '#c8c8d0'); }
  }
  function table(c, L, P) {
    const tx0 = L.RX - 4, ty = L.TS - 7, tw = G.W - tx0;
    R(c, tx0, ty - 1, tw, 1, '#2a1a10'); R(c, tx0, ty, tw, 8, '#8a5a30'); R(c, tx0, ty, tw, 2, '#a87444');
    for (let x = tx0 + 13; x < G.W; x += 29) R(c, x, ty + 4, 9, 1, '#74482a');
    R(c, tx0, L.TS + 1, tw, 2, '#c08a50'); R(c, tx0, L.TS + 3, tw, 1, '#2a1a10');
    for (let y = L.TS + 4, k = 0; y < G.H; y += 9, k++) { R(c, tx0, y, tw, 9, k % 2 ? '#5a3a22' : '#644228'); R(c, tx0, y + 8, tw, 1, '#2a1a10'); }
    const cx0 = L.IX0 - 4, cx1 = L.IX1 + 4, cw = cx1 - cx0;
    R(c, cx0, ty + 1, cw, 7, P.cloth); R(c, cx0, ty + 2, cw, 1, P.trim); R(c, cx0, ty + 6, cw, 1, P.trim);
    R(c, cx0, L.TS + 1, cw, 12, P.clothD); R(c, cx0, L.TS + 1, cw, 10, P.cloth); R(c, cx0, L.TS + 9, cw, 1, P.trim);
    for (let x = cx0 + 1; x < cx1 - 1; x += 4) R(c, x, L.TS + 12, 2, 2 + ((x >> 2) & 1), P.fringe);
  }
  // ---- the roof of his wagon: one great cloth drawn over bent timbers, gathered and bound at both ends and sagging between them, long soft
  // folds running its length, a braided hem with a fringe. Under its front corner hangs the lantern, over Snik his carved name board. Pixel art
  // at 1 px per game px (G.Pix, js/backs.js), painted once per size; a breath of wind goes through the cloth. ----
  const RAMPS = { n: { cloth: ['#2c0c10', '#5a171a', '#8c2a26', '#b4463a', '#d87a5c'], cuff: ['#6a4210', '#a06c1e', '#cf9a34', '#efc65c', '#fff0b4'], wood: ['#1e100a', '#3a2216', '#5c3a22', '#805632', '#a87a48'], board: ['#2a180c', '#4a2c18', '#6a4226', '#875832', '#a8743e'], iron: ['#15131a', '#2c2c36', '#4c4e5a', '#7c808e', '#b8bcc8'], glass: ['#a84a10', '#f08a20', '#ffc850', '#fff4c0'], ink: '#ffd86a' },
    e: { cloth: ['#1c0c2c', '#381a52', '#562c7a', '#7848a2', '#a67ad0'], cuff: ['#6a4210', '#a06c1e', '#cf9a34', '#efc65c', '#fff0b4'], wood: ['#180c20', '#2c1838', '#442a54', '#5e3e72', '#8260a0'], board: ['#241030', '#3a1e4c', '#543068', '#6e4486', '#8e62a8'], iron: ['#3a2408', '#6e4810', '#a87820', '#e0b040', '#fff0b0'], glass: ['#6a2a9a', '#b070e8', '#e8b8ff', '#fff0ff'], ink: '#ffd86a' } };
  const roofCv = new Map(), kept = (key, f) => { let v = roofCv.get(key); if (!v) { if (roofCv.size > 16) roofCv.clear(); roofCv.set(key, (v = f())); } return v; };
  const put = (c, cv, x, y, flip) => { const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; x = Math.round(x); y = Math.round(y); if (flip) { c.save(); c.translate(x + cv.width, y); c.scale(-1, 1); c.drawImage(cv, 0, 0); c.restore(); } else c.drawImage(cv, x, y); c.imageSmoothingEnabled = sm; };
  const rampsOf = (P) => { const k = P === PAL.e ? 'e' : 'n', { ramp } = G.Pix, o = {}; return kept('ramps' + k, () => { for (const q in RAMPS[k]) o[q] = q === 'ink' ? RAMPS[k][q] : ramp(RAMPS[k][q]); return o; }); };
  const cl01 = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), LINE = '#1a0f0a';
  const CUFF = 26, CUFR = 24, SWAG = (u) => Math.pow(Math.sin(Math.PI * cl01(u)), 0.9);
  const roofArt = (L, P) => kept(['roof', P === PAL.e, L.RX, L.MX, L.AWB, G.W].join(), () => {
    const { Pix, mix, dith, noise } = G.Pix, A = rampsOf(P), x0 = L.RX - 8, W = G.W - x0, B = L.AWB, H = B + 30, p = new Pix(W, H), nz = noise(17), nz2 = noise(5), xm = L.MX - 3 - x0;
    const fine = (R0) => { const o = []; for (let i = 0; i < R0.length - 1; i++) o.push(R0[i], mix(R0[i], R0[i + 1], 0.5)); o.push(R0[R0.length - 1]); return o; }, cl = fine(A.cloth), cu = fine(A.cuff);
    const SG = (x) => SWAG((x - CUFF) / (W - CUFF - CUFR));
    const ridge = (x) => (x < CUFF ? -4 + 2 * (x / CUFF) : -3 + 10 * (x < xm ? SWAG((x - CUFF) / (xm - CUFF)) : 0)); // (it sags over the stock, the open sky above it; over his wagon it goes up out of sight)
    const edge = (x) => (x < CUFF ? B - 3 + 14 * (1 - x / CUFF) ** 1.6 : x > W - CUFR ? B - 4 + 7 * ((x - W + CUFR) / CUFR) ** 2 : B - 4 + 8 * SG(x) + 0.7 * Math.sin(x * 0.11) + 0.5 * Math.sin(x * 0.047 + 2));
    const val = (x, y, b) => { const r = ridge(x), d = cl01((y - r) / (b - r)), end = Math.exp(-Math.min(Math.max(0, x - CUFF), Math.max(0, W - CUFR - x)) / 46);
      const ph = 0.1 + d * (1.35 + 2.1 * end) + (nz(x * 0.0075 + 2, 1.5) - 0.5) * 1.5 + (nz(x * 0.02 + 7, d * 1.2 + 5) - 0.5) * 0.4, f = Math.sin(ph * 6.283); // the folds: tight where it is gathered, opening into two or three soft swells
      let v = 0.66 + f * (0.13 + 0.07 * end); if (f < -0.8) v -= (-0.8 - f) * 0.9; v += 0.14 * (1 - d) - 0.2 * d * d; const e = b - y; if (e < 5) v += e > 3.4 ? 0.02 : e > 1.4 ? 0.2 : -0.2; if (y - r < 1.6) v += 0.12; return v + (nz2(x * 0.35, y * 0.35) - 0.5) * 0.03; };
    for (let x = 0; x < W; x++) { const b = edge(x); for (let y = Math.max(0, Math.ceil(ridge(x))); y < Math.floor(b); y++) p.set(x, y, dith(cl, cl01(val(x, y, b), 0.02, 0.98), x, y, 1.6)); }
    const cuff = (a, z, dir) => { for (let x = a; x < z; x++) { const q = dir > 0 ? (x - a) / (z - a) : (z - 1 - x) / (z - a), b = edge(x) + 1; for (let y = 0; y < Math.floor(b); y++) { const d = y / b, r = Math.sin((x + dir * 5 * d * d) * 6.283 / 6.2); let v = 0.56 + r * 0.24 - q * 0.05 + (dir > 0 ? (q < 0.3 ? -0.12 : 0.05) : -0.08) - 0.1 * d; if (d < 0.2) v -= 0.2 - d; if (b - y < 3) v -= 0.22; p.set(x, y, dith(cu, cl01(v, 0.02, 0.98), x, y, 1.6)); } } };
    cuff(0, CUFF, 1); cuff(W - CUFR, W, -1); // the bound ends, ridges running down them, each tied off with a strap
    for (const [x, dir] of [[CUFF - 1, 1], [W - CUFR, -1]]) for (let y = 0; y < edge(x) + 1; y++) { const bx = Math.round(x - dir * 2.4 * (y / B) ** 2); p.set(bx - 1, y, '#8a5a18'); p.set(bx, y, y % 5 === 2 ? '#927f6c' : '#4a2a0c'); p.set(bx + 1, y, '#291707'); }
    for (let x = CUFF; x < W - CUFR; x++) { const b = Math.floor(edge(x)); p.set(x, b - 5, '#f0c850'); p.set(x, b - 4, x % 6 < 3 ? '#c8922c' : '#e0b040'); p.set(x, b - 3, '#8a5a18'); if (x % 5 === 1) { p.set(x, b, '#f0c850'); p.set(x, b + 1, '#c8922c'); } }
    p.outline(LINE); return p.canvas(); });
  const ribArt = (h, P) => kept(['rib', P === PAL.e, h].join(), () => { const { Pix, dith, hash } = G.Pix, wd = rampsOf(P).wood, p = new Pix(13, h); // three laths bound together with cord, curving in under the cloth
    for (let y = 0; y < h; y++) { const k = Math.max(0, 1 - y / 34), off = Math.round(4 * k * k); for (let i = 0; i < 7; i++) p.set(1 + i + off, y, dith(wd, cl01([0.72, 0.5, 0.3][(i / 7 * 3) | 0] + (i === 0 ? 0.2 : i === 2 || i === 5 ? -0.24 : 0) + (hash(i, y >> 3, 4) - 0.5) * 0.12), i, y, 1)); if (y % 46 > 38 && y > 30) for (let i = 0; i < 9; i++) p.set(i + off, y, y % 2 ? '#d8c494' : '#8a6e40'); }
    p.outline(LINE); return p.canvas(); });
  function awning(c, t, L, P) {
    const cv = roofArt(L, P), x0 = L.RX - 8, W = cv.width, B = L.AWB, K = Math.max(1, G.S || 1);
    const sg = c.createLinearGradient(0, B, 0, B + 34); sg.addColorStop(0, 'rgba(0,0,0,0.4)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sg; c.fillRect(x0, B, G.W - x0, 34);
    const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; // a light breeze: the heavy cloth lifts and settles by less than a pixel, slowly, in steps as fine as the screen's; the bound ends hold still
    const at = (x) => (x < CUFF || x >= W - CUFR ? 0 : Math.round(K * 0.62 * SWAG((x - CUFF) / (W - CUFF - CUFR)) * (Math.sin(x * 0.024 - t * 0.5) * 0.75 + Math.sin(x * 0.011 + t * 0.27) * 0.35)) / K);
    let a = 0, d = at(0); for (let x = 2; x <= W; x += 2) { const q = x < W ? at(x) : 99; if (q === d) continue; const w = Math.min(x, W) - a; c.drawImage(cv, a, 0, w, cv.height, x0 + a, d, w, cv.height); if (d > 0) c.drawImage(cv, a, 0, w, d, x0 + a, 0, w, d); a = x; d = q; }
    if (a < W) c.drawImage(cv, a, 0, W - a, cv.height, x0 + a, 0, W - a, cv.height); c.imageSmoothingEnabled = sm;
  }
  // the stall's name board: a long plank with rounded ends, hung level under the hem right over Snik's head
  function sign(c, t, L, P) {
    const w = Math.min(L.MW - 14, 122), h = 18, x = Math.round(L.MX + L.MW / 2 - w / 2), y = L.AWB - 1, A = rampsOf(P);
    const cv = kept(['board', P === PAL.e, w].join(), () => { const { Pix, dith, noise } = G.Pix, p = new Pix(w + 4, h + 10), nz = noise(23), yo = () => 3; // (it hangs level)
      for (let q = 0; q < w; q++) { const e = Math.min(q, w - 1 - q), cut = e < 1 ? 4 : e < 2 ? 2 : e < 4 ? 1 : 0; for (let r = cut; r < h - cut; r++) { let v = 0.62 - 0.22 * (r / h) + (nz(q * 0.06, r * 0.7) - 0.5) * 0.5; if (r <= cut) v = 0.98; else if (r >= h - cut - 2) v = 0.12; if ((r === 3 || r === h - 4) && e > 4) v = 0.2; if ((r === 4 || r === h - 3) && e > 4) v += 0.12; p.set(q + 2, r + yo(q) + 1, dith(A.board, cl01(v), q, r, 1)); } }
      for (const q of [6, w - 5]) { p.set(q, yo(q) + 1 + (h >> 1), '#2a2a30'); p.set(q, yo(q) + (h >> 1), '#c8c8d0'); } p.outline(LINE); return p.canvas(); });
    for (const q of [10, w - 11]) R(c, x + q, y - 3, 1, 7, '#c8b890'); put(c, cv, x - 2, y);
    let fs = 11; c.font = `700 ${fs}px ${G.FONT_H}`; while (fs > 6 && c.measureText(P.name).width > w - 20) { fs--; c.font = `700 ${fs}px ${G.FONT_H}`; }
    G.txt(c, P.name, x + w / 2, y + 4.5 + h / 2, A.ink, fs, 'center', true, true);
  }
  // the lantern under the roof's front corner, beside the first card: an onion of bent iron bars round the glass, its flame flickering
  // (returns where its light is, for glows())
  function lantern(c, t, L, P) {
    const k = Math.sin(t * 17) > 0 ? 1 : 0, room = Math.min(L.col(0), L.x1) - (L.RX + 3), x = Math.round(L.RX + 3 + Math.max(7, Math.min(room / 2, 15)) + Math.sin(t * 1.7) * 0.8), y = L.AWB + 9;
    { // the rope it hangs by, down from under the roof's cloth and knotted into its ring (user, 31 Dec: "Ensure there is a rope connecting to the lantern on the left side of sniks shop so it isnt floating")
      const xa = Math.round(L.RX + 3 + Math.max(7, Math.min(room / 2, 15))), ya = L.AWB - 14, n = y + 1 - ya, at = (i) => Math.round(xa + (x - xa) * i / n); for (let i = 0; i < n; i++) R(c, at(i) - 1, ya + i, 4, 1, LINE); for (let i = 0; i < n; i++) { const a = (i % 4) < 2; R(c, at(i), ya + i, 1, 1, a ? '#f4e2b0' : '#c8a470'); R(c, at(i) + 1, ya + i, 1, 1, a ? '#b8945e' : '#8a683c'); }
      R(c, x - 2, y - 2, 6, 4, LINE); R(c, x - 1, y - 2, 4, 3, '#b8986a'); R(c, x - 1, y - 2, 3, 1, '#e6d4a4'); R(c, x + 2, y - 1, 1, 2, '#7a5c36'); }
    put(c, kept(['lamp', P === PAL.e, k].join(), () => { const { Pix, dith } = G.Pix, A = rampsOf(P), IR = A.iron, p = new Pix(21, 34), cx = 10;
      p.rect(cx, 0, 1, 4, IR[1]); p.rect(cx - 1, 3, 3, 1, IR[2]); p.set(cx - 1, 4, IR[2]); p.set(cx + 1, 4, IR[1]);
      p.vol([[cx - 2, 5], [cx + 3, 5], [cx + 7, 9], [cx + 8, 11], [cx - 7, 11], [cx - 6, 9]], IR, 'h'); p.rect(cx - 7, 10, 15, 1, IR[3]); p.rect(cx - 7, 11, 15, 1, IR[0]);
      for (let r = 12; r < 27; r++) { const u = (r - 12) / 14, hw = 4 + 3.6 * Math.sin(Math.PI * (0.12 + u * 0.8)) - (u > 0.8 ? (u - 0.8) * 8 : 0), a = Math.round(cx - hw), b = Math.round(cx + hw); for (let q = a; q <= b; q++) p.set(q, r, dith(A.glass, cl01(1.08 - Math.hypot((q - cx) * 1.15, (r - 21 + k) * 0.8) / 7 * 0.95, 0.08, 1), q, r, 1)); for (const q of [-1, -0.38, 0.38, 1]) p.set(Math.round(cx + hw * q), r, q === -1 ? IR[3] : q === -0.38 ? IR[2] : IR[1]); }
      for (let r = 17 - k; r < 24; r++) { const w = r < 19 - k ? 0 : 1; p.rect(cx - w, r, w * 2 + 1, 1, r < 22 ? '#fffbe8' : A.glass[2]); }
      p.vol([[cx - 5, 27], [cx + 6, 27], [cx + 7, 30], [cx - 6, 30]], IR, 'h'); p.rect(cx - 6, 29, 13, 1, IR[1]); p.rect(cx - 1, 30, 3, 2, IR[2]); p.outline(LINE); return p.canvas(); }), x - 10, y);
    return [x + 0.5, y + 20];
  }
  function glows(c, t, pts, P) {
    c.save(); c.globalCompositeOperation = 'lighter';
    pts.forEach(([x, y], i) => { const f = 0.22 + Math.sin(t * 7 + i * 2.1) * 0.035 + Math.sin(t * 13.3 + i) * 0.025, gr = c.createRadialGradient(x, y, 1, x, y, 54); gr.addColorStop(0, `rgba(${P.glow},${f})`); gr.addColorStop(0.35, `rgba(${P.glow},${f * 0.4})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - 54, y - 54, 108, 108); });
    c.restore();
  }
  // a paper price tag on a string, hung in a slot's plate box (x, y, w x 24)
  // cardB: the bottom of the card above it; the pin hangs just under that card's frame (its tab and bottom gem), never on it
  function priceTag(c, x, y, w, price, ok, cardB) {
    const cx = Math.round(x + w / 2), tw = Math.max(30, Math.min(44, w - 18)), tx = cx - Math.floor(tw / 2), ty = y + 3, th = 18; // (a short string: the lower row's tags hang clear of the UNITS and SPELLS plates)
    const pinY = cardB == null || !G.frameBelow ? y - 3 : Math.min(y + 1, Math.max(y - 3, Math.ceil(cardB + G.frameBelow(w) + 1)));
    R(c, cx - 1, pinY, 3, 2, '#7a7a86'); R(c, cx, pinY + 2, 1, Math.max(0, ty - pinY), '#d8c8a0');
    // the tag: its corners rounded the same way top and bottom (outline, then card, then a darker lip along the bottom)
    R(c, tx + 2, ty - 1, tw - 4, th + 2, '#3a2414'); R(c, tx - 1, ty + 2, tw + 2, th - 4, '#3a2414'); R(c, tx, ty + 1, tw, th - 2, '#3a2414');
    R(c, tx + 2, ty, tw - 4, th, '#ecdcae'); R(c, tx, ty + 2, tw, th - 4, '#ecdcae'); R(c, tx + 1, ty + 1, tw - 2, th - 2, '#ecdcae');
    R(c, tx, ty + th - 3, tw, 1, '#cdb47e'); R(c, tx + 1, ty + th - 2, tw - 2, 1, '#cdb47e'); R(c, tx + 2, ty + th - 1, tw - 4, 1, '#cdb47e');
    R(c, cx - 1, ty + 2, 2, 2, '#3a2414');
    G.pixTxt(c, `$${price}`, cx, ty + 10.5, 12.5, ok ? '#3a2414' : '#b0321e', { max: tw - 5 });
  }
  // a little wooden label (RELIC / BOOSTER PACKS) over the table
  function plaque(c, cx, y, txt) {
    c.font = `700 8px ${G.FONT_H}`; const w = Math.ceil(c.measureText(txt).width) + 12, x = Math.round(cx - w / 2);
    R(c, x - 1, y - 1, w + 2, 12, '#140c10'); R(c, x, y, w, 10, '#6a4428'); R(c, x, y, w, 1, '#8e6038'); R(c, x + 2, y + 4, 1, 1, '#c8c8d0'); R(c, x + w - 3, y + 4, 1, 1, '#c8c8d0');
    G.txt(c, txt, x + w / 2, y + 5.5, '#ffd23a', 8, 'center', false, true);
  }
  // a parchment note propped on the table (the elite stall's notes on its items)
  function note(c, x, y, w, h, txt) {
    R(c, x - 1, y - 1, w + 2, h + 2, '#3a2414'); R(c, x, y, w, h, '#ecdcae'); R(c, x, y + h - 3, w, 3, '#cdb47e');
    R(c, x - 3, y - 3, 4, h + 6, '#3a2414'); R(c, x - 2, y - 2, 2, h + 4, '#d8c494'); R(c, x + w - 1, y - 3, 4, h + 6, '#3a2414'); R(c, x + w, y - 2, 2, h + 4, '#d8c494');
    const F = G.proseFit(c, txt, w - 12, { was: 6, h: h - 6, lh: 1.15 }), fs = F.z, lines = F.L, lh = F.lh, // (as large as the parchment holds, up to the size of every other sentence)
      y0 = y + h / 2 - (lines.length * lh) / 2 + lh / 2;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#3a2414'; c.font = `700 ${fs}px ${G.FONT}`; lines.forEach((ln, i) => c.fillText(ln, x + w / 2, y0 + i * lh));
  }
  function wrapLines(c, s, maxW) { const out = []; let line = ''; for (const w of G.words(s)) { const tt = line ? line + ' ' + w : w; if (c.measureText(tt).width > maxW && line) { out.push(line); line = w; } else line = tt; } if (line) out.push(line); return out; }
  // the speech bubble: text typed out (shown = letters so far), a tail toward Snik; botY: the bubble's bottom edge
  function bubble(c, L, text, shown, alpha, tipX, botY) {
    if (alpha <= 0) return;
    const top = L.AWB + 21, maxW = L.MW - 22, fit = G.proseFit(c, text, maxW, { was: 7, h: botY - top - 8, lh: 1.12 }), fs = fit.z, lines = fit.L, lh = fit.lh; c.font = `700 ${fs}px ${G.FONT}`;
    const bw = Math.min(L.MW - 8, Math.ceil(Math.max(...lines.map((l) => c.measureText(l).width))) + 12), bh = lines.length * lh + 8;
    const bx = Math.round(Math.max(L.MX + 2, Math.min(G.W - 10 - bw, tipX - bw / 2))), by = Math.round(botY - bh), O = '#2a1a10', F = '#f6ecd2';
    c.save(); c.globalAlpha = Math.min(1, alpha);
    R(c, bx + 1, by - 1, bw - 2, bh + 2, O); R(c, bx - 1, by + 1, bw + 2, bh - 2, O); R(c, bx, by, bw, bh, O);
    R(c, bx + 1, by, bw - 2, bh, F); R(c, bx, by + 1, bw, bh - 2, F); R(c, bx + 1, by + bh - 2, bw - 2, 1, '#e0d0a8');
    const tx = Math.round(Math.max(bx + 5, Math.min(bx + bw - 12, tipX - 4)));
    // the pointed part: two stepped shapes, each filled in one go (row by row left hairlines across it on fractional screen scales)
    const point = (x, y, w, n, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < n; k++) { c.lineTo(x + k, y + k); c.lineTo(x + k, y + k + 1); } for (let k = n - 1; k >= 0; k--) { c.lineTo(x + w - k, y + k + 1); c.lineTo(x + w - k, y + k); } c.closePath(); c.fill(); };
    point(tx - 1, by + bh - 1, 10, 5, O); R(c, tx + 3, by + bh + 3, 2, 2, O); c.fillStyle = F; c.fillRect(tx, by + bh - 3, 8, 2.5); point(tx, by + bh - 1, 8, 4, F);
    c.font = `700 ${fs}px ${G.FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#3a2414';
    let left = shown; lines.forEach((ln, i) => { if (left <= 0) return; c.fillText(ln.slice(0, left), bx + 6, by + 4 + i * lh + lh / 2); left -= ln.length + 1; });
    c.restore();
  }
  // Snik, in 'art pixels' of s logical px around (ox, oy): his middle on the table's back edge, y < 0 above the table.
  // st: { bob, blink, look -1..1, mouth 0/1, mood idle|happy|smug|sour, rub -1..1, ear, ear2, cold (his winter scarf) }.
  // part 'body' draws all but his hands (before the table); 'hands' draws his hands on the table (after it).
  // Snik is painted at 1 canvas px per art pixel into a small offscreen canvas, then blown up crisply (nearest neighbour):
  // painting each art pixel straight onto a fractionally scaled screen left hairline seams between neighbouring rects.
  const SNIK_W = 64, SNIK_H = 74, SNIK_X = 32, SNIK_Y = 66, snikCv = {};
  // what he is painted with: it only notes the strokes, and they go onto his canvas when they are others than the last time (he changes some ten times a second, and is on the screen up to 120 times)
  const NOTE = { n: 0, L: [], fillStyle: '', globalAlpha: 1, fillRect(x, y, w, h) { const L = this.L; L[this.n++] = this.fillStyle; L[this.n++] = this.globalAlpha; L[this.n++] = x; L[this.n++] = y; L[this.n++] = w; L[this.n++] = h; } };
  if (G.Mem) G.Mem.add(() => { for (const k in snikCv) snikCv[k].n = -1; });
  const JAW = [10, 10, 10, 9, 9, 8, 7, 6, 4]; // half his jaw's width, row by row down to the chin
  const noteOn = (part, W, H) => { const K = snikCv[part] || (snikCv[part] = { cg: G.Art.canvas(W, H), W, H, n: -1, L: [] }); NOTE.n = 0; NOTE.L = K.b || []; NOTE.fillStyle = ''; NOTE.globalAlpha = 1; return K; };
  const noted = (K) => { const A = NOTE.L, B = K.L, n = NOTE.n, g = K.cg[1]; let same = n === K.n; for (let i = 0; same && i < n; i++) if (A[i] !== B[i]) same = false;
    if (same) K.b = A; else { K.b = B; K.L = A; K.n = n; g.clearRect(0, 0, K.W, K.H); for (let i = 0; i < n; i += 6) { g.fillStyle = A[i]; g.globalAlpha = A[i + 1]; g.fillRect(A[i + 2], A[i + 3], A[i + 4], A[i + 5]); } g.globalAlpha = 1; } return K.cg[0]; };
  function snik(c, t, ox, oy, s, st, P, elite, part) {
    const K = noteOn(part, SNIK_W, SNIK_H); snikPaint(NOTE, t, SNIK_X, SNIK_Y, 1, st, P, elite, part); const cv = noted(K);
    const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
    c.drawImage(cv, Math.round(ox) - SNIK_X * s, Math.round(oy) - SNIK_Y * s, SNIK_W * s, SNIK_H * s);
    c.imageSmoothingEnabled = sm;
  }
  function snikPaint(c, t, ox, oy, s, st, P, elite, part) {
    const r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(ox + x * s), Math.round(oy + y * s), w * s, h * s); };
    const el = (cx, cy, rx, ry, col) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01)))); r(cx - w, cy + y, w * 2 + 1, 1, col); } };
    const pg = (pts, col) => { let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) { const yc = y + 0.5, xs = [];
        for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
        xs.sort((p, q) => p - q); for (let i = 0; i + 1 < xs.length; i += 2) { const xa = Math.round(xs[i]), xb = Math.round(xs[i + 1]); if (xb > xa) r(xa, y, xb - xa, 1, col); } } };
    const O = SK.o, b = st.bob, md = st.mood, gold = '#ffd23a';
    if (part === 'hands') {
      // two goblin hands on the counter, thumb to thumb: cuff, the back of the hand with its knuckles, three long bony fingers with pale claw-nails hanging over the edge, and a thumb along the inner side. They are one drawing, the second is the
      // first in the mirror (sd: -1 on the left of the picture), and each keeps to its own half: when he rubs them one slides up along the other, then the other, and never over it. (User, 26 Dec: "a bit cleaner, so it doesnt look like he is
      // spawning in that 2nd thumb": they used to slide into one another, and the thumbs went under)
      const NAIL = '#e8dcc0', hand = (sd, dy, ring) => { const q = (x, y, w, h, col) => r(sd > 0 ? x : 1 - x - w, y + dy, w, h, col);
        q(2, -7, 7, 2, O); q(3, -6, 5, 1, P.cuff); // the cuff
        q(2, -5, 7, 4, O); q(3, -4, 5, 2, SK.s); q(3, -4, 5, 1, SK.l); for (const k of [3, 5, 7]) q(k, -3, 1, 1, SK.l); // the back of the hand, its knuckles
        q(2, -2, 7, 3 - dy, O); for (const k of [3, 5, 7]) { q(k, -2, 1, 2, SK.s); q(k, 0, 1, 1, NAIL); } // fingers and claw tips
        q(0, -5, 2, 4, O); q(1, -4, 1, 2, SK.l); q(1, -2, 1, 1, NAIL); // the thumb
        q(7, -2, 1, 1, ring); }; // (a ring on the outer finger)
      hand(-1, st.rub > 0 ? -1 : 0, gold); hand(1, st.rub < 0 ? -1 : 0, elite ? '#5ad0ff' : '#e83a5a');
      return;
    }
    if (st.go) { // on his feet (he fetches a pack: fetchPose): short legs in brown trousers, boots with curled toes, one foot where st.fl, the other where st.fr puts it
      for (const sd of [-1, 1]) { const [fx, fy] = sd < 0 ? st.fl : st.fr, hx = sd * 4, x = Math.round(fx), y = Math.round(fy), q = (a, b2, w, h, col) => r(sd > 0 ? x + a : x + 1 - a - w, b2 + y, w, h, col);
        pg([[hx - 3, 1], [hx + 4, 1], [x + 4, 10 + y], [x - 3, 10 + y]], O); pg([[hx - 2, 1], [hx + 3, 1], [x + 3, 10 + y], [x - 2, 10 + y]], '#54402c'); pg([[hx - 2, 1], [hx, 1], [x, 10 + y], [x - 2, 10 + y]], '#6e563a');
        q(-3, 8, 7, 7, O); q(3, 10, 5, 5, O); q(6, 8, 3, 4, O); q(-2, 9, 5, 5, '#7a4a26'); q(-2, 9, 5, 1, '#b07a42'); q(3, 11, 3, 3, '#7a4a26'); q(5, 10, 2, 3, '#7a4a26'); q(7, 9, 1, 2, '#b07a42'); q(1, 11, 2, 1, '#b07a42'); q(-2, 14, 8, 1, '#2c1a10'); }
      r(-4, 1, 9, 5, O); r(-4, 1, 9, 4, '#54402c'); }
    // ---- torso: a coat over a shirt and neckerchief; outlined coat sleeves bend in toward his hands on the table ----
    const opg = (pts, col) => { for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) pg(pts.map(([x, y]) => [x + dx, y + dy]), O); pg(pts, col); };
    el(0, -18 + b, 11, 4, O); r(-12, -18 + b, 24, 20 - b, O);
    el(0, -18 + b, 10, 3, P.vest); r(-11, -18 + b, 22, 20 - b, P.vest); r(-11, -18 + b, 2, 20 - b, P.vestD); r(9, -18 + b, 2, 20 - b, P.vestD);
    r(-3, -21 + b, 7, 23 - b, '#ece0c4'); r(-3, -21 + b, 1, 23 - b, '#c8bc9c');
    r(-4, -21 + b, 1, 23 - b, elite ? P.band : P.vestD); r(4, -21 + b, 1, 23 - b, elite ? P.band : P.vestD);
    r(-6, -14 + b, 1, 1, P.band); r(-6, -9 + b, 1, 1, P.band); r(6, -14 + b, 1, 1, P.band); r(6, -9 + b, 1, 1, P.band);
    // his arms: one drawing, and the other its mirror image, dot for dot (user, 26 Dec: "make his right arm as clean as his left arm ... there seems to be a disconnect at the elbow": the slanted edges of the two were rounded each its own way)
    if (st.go) { const tl = st.tail || 0; // the skirts of his coat, open over the trousers and swinging after him, and his belt
      for (const sd of [-1, 1]) for (let k = 0; k < 8; k++) { const q = Math.round(tl * k * k / 40), out = 12 + (k > 1 ? 1 : 0) + (k > 4 ? 1 : 0), inn = 4 + (k > 2 ? 1 : 0) + (k > 5 ? 2 : 0), w = out - inn, y = 1 + k; if (k === 7) { r((sd > 0 ? inn : 1 - out) + q, y, w, 1, O); continue; } r((sd > 0 ? inn - 1 : 1 - out - 1) + q, y, w + 2, 1, O); r((sd > 0 ? inn : 1 - out) + q, y, w, 1, P.vest); r((sd > 0 ? out - 2 : 1 - out) + q, y, 2, 1, P.vestD); }
      r(-4, 0, 9, 3, O); r(-3, 1, 7, 1, '#7a4e2a'); r(-1, 0, 3, 3, gold); r(0, 1, 1, 1, O); }
    else for (const sd of [1, -1]) { const r0 = (x, y, w, h, col) => r(sd > 0 ? x : 1 - x - w, y, w, h, col), arm = (pts, col) => { let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) { const yc = y + 0.5, xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], q = pts[(i + 1) % pts.length]; if ((a[1] <= yc && q[1] > yc) || (q[1] <= yc && a[1] > yc)) xs.push(a[0] + ((yc - a[1]) / (q[1] - a[1])) * (q[0] - a[0])); } if (xs.length > 1) { const xa = Math.round(Math.min(...xs)), xb = Math.round(Math.max(...xs)); if (xb > xa) r0(xa, y, xb - xa, 1, col); } } };
      const U = [[15, -17 + b], [10, -18 + b], [10, -9], [14, -8]], F = [[14, -10], [10, -11], [2, -6], [3, -4], [8, -4]], line = (pts) => { for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) arm(pts.map(([x, y]) => [x + dx, y + dy]), O); };
      line(U); arm(U, P.vestD); r0(13, -16 + b, 1, 6, P.vest); line(F); arm(F, P.vestD); r0(9, -10, 3, 1, P.vest); }
    // his pocket watch, hung at the breast on a short chain (user, 26 Dec); its hand goes round, a step a second (in the cold his scarf hangs there: then it is on the other side, clear of the scarf's ends, and its chain goes up under them; the posh coat's old golden chain and brooch are gone for it)
    { const q9 = st.cold, x = q9 ? 6 : -8, y = (q9 ? -15 : -17) + b, k = Math.floor(t) % 8, [hx, hy9] = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]][k], in9 = q9 ? -1 : 1; r(x + 1, y - 2, 3, 1, O); r(x, y - 1, 5, 7, O); r(x - 1, y, 7, 5, O); r(x + 2, y - 2, 1, 1, '#c8902e'); r(x + 1, y - 1, 3, 1, gold); r(x, y, 5, 5, gold); r(x + 1, y + 5, 3, 1, '#a87820'); r(x + 4, y + 1, 1, 4, '#c8902e'); r(x, y + 4, 5, 1, '#c8902e'); r(x + 1, y + 1, 3, 3, '#fff8e4'); r(x + 2, y + 2, 1, 1, '#4a2a10'); r(x + 2 + hx, y + 2 + hy9, 1, 1, '#8a5a30');
      for (const [cx, cy] of q9 ? [[1, -3], [2, -3], [3, -4], [4, -4]] : [[1, -3], [0, -4]]) r(x + 2 + cx * in9, y + cy, 1, 1, cy < -3 ? '#a87820' : gold); }
    r(-5, -26 + b, 11, 5, O); r(-4, -26 + b, 9, 5, SK.d); r(-4, -25 + b, 9, 1, SK.dd); r(-4, -24 + b, 2, 3, SK.s); // the neck, in the shade of his chin
    if (!st.cold) { r(-5, -23 + b, 11, 3, P.scarf); r(-5, -21 + b, 11, 1, P.scarfD); pg([[-2, -21 + b], [3, -21 + b], [1, -16 + b]], P.scarfD); }
    else { // in the cold (the snow, the ice caves) a knitted scarf instead of the neckerchief: once round the neck, snug under the chin,
      // its ends crossed and tucked into the coat, which he has buttoned up over them
      const A = elite ? ['#46226e', '#5e3496', '#7a4cb8'] : ['#6e1c16', '#96281e', '#b8443a'], B = elite ? '#c89a3a' : '#cbb894';
      r(-4, -18 + b, 9, 20 - b, P.vest); r(0, -10 + b, 1, 12 - b, P.vestD); r(2, -8 + b, 1, 1, P.band); // the coat, closed
      for (let k = 0; k < 8; k++) { const w = 4 - (k >> 1), y = -18 + b + k, f = 2 - k; for (let x = -w; x <= w; x++) r(x, y, 1, 1, x === f ? A[0] : k === 3 || k === 4 ? (x < f ? B : A[1]) : x < f ? A[2] : A[1]); r(-w - 1, y, 1, 1, elite ? P.band : P.vestD); r(w + 1, y, 1, 1, elite ? P.band : P.vestD); } // the ends, one over the other, between the lapels
      [6, 7, 8, 8, 7].forEach((w, i) => { const y = -24 + b + i; r(-w - 1, y, w * 2 + 3, 1, O); for (let x = -w; x <= w; x++) r(x, y, 1, 1, i === 4 || Math.abs(x) === w ? A[0] : (x + 35 + i) % 7 < 2 ? B : i < 3 ? A[2] : A[1]); }); r(-6, -19 + b, 13, 1, O);
      // one end hangs out over the coat, left of the buttons: knitted in bands, a fringe at its foot; it sways a little as he moves
      { const n = 9, sw = Math.sin(t * 1.5) * 1.2 + (st.rub || 0) * 0.4, X = (k) => Math.round(-5 + (k / n) * (k / n) * sw), y0 = -19 + b; for (let k = 0; k < n; k++) { const x = X(k), y = y0 + k; r(x - 1, y, 7, 1, O); for (let q = 0; q < 5; q++) r(x + q, y, 1, 1, k % 5 === 3 || k % 5 === 4 ? (q === 4 ? (elite ? '#9a7228' : '#9c8868') : B) : q === 4 ? A[0] : q < 2 && k > 0 ? A[2] : A[1]); }
        const x = X(n); r(x - 1, y0 + n, 7, 1, O); for (const q of [0, 2, 4]) { r(x + q - 1, y0 + n, 3, 3, O); r(x + q, y0 + n, 1, 2, B); } r(-7, y0 - 1, 9, 3, O); r(-6, y0 - 1, 7, 2, A[2]); r(-6, y0, 7, 1, A[1]); r(-4, y0 - 1, 2, 2, B); } } // (and the knot it comes out of)
    // the turn round his neck
    const hb = b - 1; // the head: its chin just clear of the collar
    // ---- ears (behind the head), the left one with a gold hoop; they twitch now and then ----
    const e1 = st.ear, e2 = st.ear2;
    pg([[-8, -39 + hb], [-25, -46 + hb + e1], [-21, -39 + hb], [-8, -31 + hb]], O); pg([[-8, -38 + hb], [-23, -45 + hb + e1], [-20, -39 + hb], [-9, -32 + hb]], SK.s);
    pg([[-10, -37 + hb], [-20, -43 + hb + e1], [-12, -35 + hb]], '#c87a68'); r(-20, -40 + hb, 6, 1, SK.d);
    pg([[8, -39 + hb], [25, -46 + hb + e2], [21, -39 + hb], [8, -31 + hb]], O); pg([[8, -38 + hb], [23, -45 + hb + e2], [20, -39 + hb], [9, -32 + hb]], SK.s);
    pg([[10, -37 + hb], [20, -43 + hb + e2], [12, -35 + hb]], '#c87a68'); r(14, -40 + hb, 6, 1, SK.d);
    r(-13, -34 + hb, 1, 3, gold); r(-12, -32 + hb, 1, 1, gold); r(-14, -32 + hb, 1, 1, '#a88a2a');
    // ---- head and jaw ----
    el(0, -34 + hb, 11, 8, O); JAW.forEach((w, i) => r(-w - 1, -32 + hb + i, w * 2 + 3, 1, O)); r(-4, -23 + hb, 9, 1, O);
    el(0, -34 + hb, 10, 7, SK.s); JAW.forEach((w, i) => { r(-w, -32 + hb + i, w * 2 + 1, 1, SK.s); if (i > 2) r(w - 1, -32 + hb + i, 2, 1, SK.d); }); // (the jaw narrows to a chin)
    r(-9, -31 + hb, 2, 3, SK.d); r(8, -31 + hb, 2, 3, SK.d); r(-5, -42 + hb, 6, 1, SK.l); r(-7, -41 + hb, 2, 1, SK.l);
    r(-8, -33 + hb, 1, 1, SK.dd); r(7, -34 + hb, 1, 1, SK.dd); r(-4, -26 + hb, 8, 1, SK.d); r(-3, -25 + hb, 4, 1, SK.l); r(-4, -24 + hb, 9, 1, SK.d);
    // ---- brows and eyes (yellow, pupils dart about; squint when pleased, half-lidded when smug) ----
    const by = -40 + hb, ey = -38 + hb, bw = st.brow || md;
    if (bw === 'sour') { for (const [q, w2, d] of [[-9, 2, -1], [-7, 2, 0], [-5, 3, 1]]) { r(q, by + d, w2, 2, O); r(-q - w2 + 1, by + d, w2, 2, O); } r(-1, by + 1, 1, 2, SK.dd); r(1, by + 1, 1, 2, SK.dd); } // a scowl: heavy brows driven down to the nose, the skin pinched between them
    else if (bw === 'happy' || bw === 'up') { r(-8, by - 1, 5, 1, O); r(3, by - 1, 5, 1, O); }
    else { r(-8, by, 5, 1, O); r(3, by - 1, 4, 1, O); r(7, by, 1, 1, O); }
    if (bw === 'happy') { for (const x of [-8, 3]) { r(x, ey + 2, 1, 1, O); r(x + 1, ey + 1, 3, 1, O); r(x + 4, ey + 2, 1, 1, O); } }
    else if (st.blink) { r(-8, ey + 1, 5, 1, O); r(3, ey + 1, 5, 1, O); }
    else {
      const lx = st.look, ly = st.ly || 0; // (ly: -1 his eyes turned up)
      for (const x of [-8, 3]) { r(x, ey, 5, 3, '#f4e86a'); r(x, ey + 3, 5, 1, SK.d); r(x + 1 + lx + 1 - 1, ey + 1 + ly, 2, 2, '#140c10'); r(x + 1 + lx, ey + 1 + ly, 1, 1, '#ffffff'); if (bw === 'smug' || bw === 'sour') r(x, ey, 5, 1, SK.d); if (bw === 'sour') r(x, ey + 3, 5, 1, SK.dd); }
    }
    if (elite) { r(2, ey - 1, 7, 1, gold); r(2, ey + 4, 7, 1, gold); r(2, ey - 1, 1, 6, gold); r(8, ey - 1, 1, 6, gold); r(7, ey, 1, 1, '#ffffff'); r(9, ey + 5, 1, 2, gold); r(10, ey + 7, 1, 3, gold); }
    // ---- the long nose and the grin (a gold tooth that glints) ----
    pg([[-1, -37 + hb], [2, -37 + hb], [5, -31 + hb], [3, -30 + hb], [-1, -31 + hb]], SK.d); r(0, -36 + hb, 1, 4, SK.l); r(-1, -31 + hb, 2, 1, SK.dd);
    const my = -28 + hb, M = '#3a1410';
    if (md === 'sour') { if (st.mouth) { r(-5, my - 1, 11, 3, M); r(-4, my - 1, 9, 1, '#f0ead8'); r(2, my - 1, 1, 1, gold); r(-7, my + 1, 2, 1, M); r(6, my + 1, 2, 1, M); } else { r(-4, my - 1, 9, 1, M); r(-6, my, 2, 1, M); r(5, my, 2, 1, M); r(-7, my + 1, 1, 1, M); r(7, my + 1, 1, 1, M); r(-3, my + 1, 7, 1, SK.d); } } // the corners of his mouth pulled right down
    else if (st.mouth) { r(-6, my - 1, 13, 4, M); r(-5, my - 1, 11, 1, '#f0ead8'); r(2, my - 1, 1, 1, gold); r(-2, my + 2, 4, 1, '#c84a4a'); }
    else if (md === 'smug') { r(-3, my, 10, 2, M); r(-2, my, 8, 1, '#f0ead8'); r(2, my, 1, 1, gold); r(7, my - 1, 1, 1, M); }
    else { r(-7, my - 1, 1, 1, M); r(7, my - 1, 1, 1, M); r(-6, my, 13, 2, M); r(-5, my, 11, 1, '#f0ead8'); for (const k of [-3, 0, 4]) r(k, my, 1, 1, '#c8bca0'); r(2, my, 1, 1, gold); }
    if (Math.sin(t * 0.9) > 0.97 && md !== 'sour') r(2, st.mouth ? my - 1 : my, 1, 1, '#fff2a0'); // (the glint stays on the tooth itself: nothing white on his skin)
    // ---- his pipe: clamped in the corner of his mouth, the bowl glowing, small smoke clouds puffing up from it ----
    { const py = my + (st.mouth ? 1 : 0), bx = -18, by = py - 1, WOOD = elite ? '#3a1a10' : '#5a3418', WL = elite ? '#6a3a22' : '#8a5a2e', ST = '#2a1a12';
      for (const [sx2, sy2] of [[-8, 1], [-10, 1], [-12, 2], [-14, 2]]) { r(sx2, py + sy2 + 1, 2, 1, O); r(sx2, py + sy2, 2, 1, ST); } // the stem, sloping down out of the corner of his mouth
      r(bx - 1, by - 1, 6, 7, O); r(bx, by, 4, 5, WOOD); r(bx, by, 1, 5, WL); r(bx + 3, by + 1, 1, 4, '#2a140a'); r(bx + 4, py + 2, 1, 2, ST); // the bowl, standing up at the end of it
      if (elite) r(bx, by + 2, 4, 1, gold); // (a gold band on the posh one)
      const puff = (t * 0.45) % 1, glow = puff < 0.12 ? '#ffd23a' : '#d0582a'; r(bx, by - 1, 4, 1, '#2a140a'); r(bx + 1, by - 1, 2, 1, glow); // the ember
    }
    // ---- the hat: a floppy brim and a feather (elite: a tall velvet hat with a jewel and a peacock plume) ----
    const hy = -40 + hb, fsw = Math.sin(t * 2.2) * 1.3;
    for (let k = 0; k < 12; k++) { const u = k / 11, fx = 4 + u * 10 + fsw * u * u, fy = hy - 4 - u * 13 + u * u * 4; r(Math.round(fx), Math.round(fy), 2, 2, k % 3 ? P.feather : P.featherD); if (k > 2 && k < 11) r(Math.round(fx) + 2, Math.round(fy) + 1, 1, 1, P.featherD); if (elite && k === 11) { r(Math.round(fx), Math.round(fy), 2, 2, '#1a4a8a'); r(Math.round(fx), Math.round(fy), 1, 1, gold); } }
    if (elite) { pg([[-8, hy + 1], [-7, hy - 14], [7, hy - 14], [8, hy + 1]], O); pg([[-7, hy], [-6, hy - 13], [6, hy - 13], [7, hy]], P.hat); r(3, hy - 13, 3, 13, P.hatD); r(-7, hy - 4, 14, 2, P.band); r(-1, hy - 5, 2, 3, '#5ad0ff'); r(-1, hy - 5, 1, 1, '#ffffff'); }
    else { pg([[-9, hy + 1], [-7, hy - 10], [-2, hy - 12], [5, hy - 11], [9, hy + 1]], O); pg([[-8, hy], [-6, hy - 9], [-2, hy - 11], [5, hy - 10], [8, hy]], P.hat); pg([[2, hy - 10], [5, hy - 10], [8, hy], [3, hy]], P.hatD); r(-8, hy - 3, 16, 2, P.band); }
    r(-16, hy - 2, 33, 4, O); r(-15, hy - 1, 31, 1, P.hat); r(-15, hy, 31, 1, P.hatD); if (elite) r(2, ey - 1, 7, 1, gold); /* (his monocle's rim, in front of it) */ // the brim: level, its ends cut off straight, pulled down onto his head to just above the brows
    { const bx = -18, by = -29 + hb + (st.mouth ? 1 : 0);
      // the clouds: a puff every couple of seconds, each a small round cloud that swells, drifts up and off with the breeze, and fades.
      // In front of his ear, his hat and all else, painted last. (Behind them until v0.9.257. User, 31 Dec: "Ensure sniks pipe smoke goes in front of his ear and anything else")
      for (let i = 0; i < 4; i++) { const ph = (t * 0.45 + i * 0.25) % 1, k = (t * 0.45 + i * 0.25 - ph) | 0, sway = Math.sin(t * 1.3 + i * 2.1) * 1.5 * ph;
        const cx = Math.round(bx + 2 - ph * 6 + ph * (st.wind || 0) + sway + ((k * 7 + i * 3) % 3) - 1), cy = Math.round(by - 3 - ph * 20), rr = 1 + Math.round(ph * 2.6), al = ph < 0.15 ? ph / 0.15 : 1 - (ph - 0.15) / 0.85;
        if (al <= 0.04) continue; c.globalAlpha = al * 0.85; el(cx, cy, rr + 1, rr, '#c8c0c8'); el(cx - 1, cy - 1, rr, Math.max(1, rr - 1), '#f0ecf0'); c.globalAlpha = 1; }
    }
  }
  // ---------- SNIK FETCHES A PACK (user, 31 Dec: "Relic that adds a 3rd booster pack should add it to the same shop it is bought in. Make it look like snik bends down behind his counter to grab the [p]ack, and then wobbles over and puts the pack on
  // the shelf. It is then there like normal after that") ----------
  // He looks up, dives behind his counter, rummages (his hat bobs over the edge, an old fishbone flies), comes up with the pack in his arms and waddles along behind the table with it, stretches over the edge, sets it down, dusts his hands, waddles back and hops up
  // onto the box he stands on. All of it is worked out from the seconds since he began (F.q), so it is smooth at any number of pictures a second. Lengths are his own pixels: x to the right, y down, 0 where his middle meets the table's back edge.
  //   fetch.make(steps)              when what happens, for so many steps of the way
  //   fetch.pose(T, q, g)            where everything is then. g: { dist: how far he goes, px, py: the pack's middle in its place, hw, hh: half its size, k: how large it is in his arms }
  //   fetch.draw(c, F, layer, ...)   'back' before the table is painted, 'front' after it, 'top' over the pack that stands there: his fingers, until he lets go
  const fetch = (() => {
    const FW = 64, FH = 92, FX = 32, FY = 66, AW = 116, AH = 92, AX = 58, AY = 56, FOOT = 13, sm = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u)), lp = (a, b, k) => a + (b - a) * k, up = (q, a, b) => sm((q - a) / (b - a)), PI = Math.PI;
    // from pose to pose: K = [time, value, time, value, ...], at rest in every one of them
    const key = (q, K) => { const n = K.length; if (q <= K[0]) return K[1]; for (let i = 2; i < n; i += 2) if (q < K[i]) return lp(K[i - 1], K[i + 1], sm((q - K[i - 2]) / (K[i] - K[i - 2]))); return K[n - 1]; };
    const STEP = 0.165, BACK = 0.135, rock = (u) => -0.085 * Math.cos(u * 30) * Math.exp(-u * 13); // (rock: the pack, set down on one corner, comes to rest)
    const make = (n) => { const dive = 0.2, low = 0.48, rise = 0.96, go = 1.34, there = go + n * STEP, set = there + 0.4, free = set + 0.1, home = set + 0.54, m = Math.max(3, n - 1), hop = home + m * BACK, end = hop + 0.42;
      return { n, m, dive, low, rise, go, there, set, free, home, hop, end,
        Y: [0, 0, 0.1, -1.6, dive, -2.4, low, 41, rise, 41, rise + 0.25, -1.5, go - 0.03, 4, there, 4, there + 0.09, 6.5, there + 0.26, 2, set, 3, free + 0.12, 0, home, 0, hop, 0, hop + 0.08, 3, hop + 0.22, -15, hop + 0.36, 1.5, end, 0],
        SQ: [0, 0, dive - 0.06, 0, low, 3, rise + 0.12, 0, go - 0.06, 2, there, 1.5, there + 0.09, 3, there + 0.26, 0, set + 0.04, 1, free + 0.12, 0, hop, 0, hop + 0.08, 2, hop + 0.21, -1, hop + 0.36, 2, end, 0],
        LN: [0, 0, dive - 0.04, 0.03, dive + 0.18, -0.12, low, 0, rise, 0, rise + 0.16, 0.05, go, 0, there, 0, there + 0.08, 0.05, there + 0.26, -0.17, set + 0.02, -0.15, free + 0.12, 0.03, home, 0],
        snd: [[0.02, 'cardHover', 0.6, 3], [dive + 0.04, 'swish', 0.2, -3], [low + 0.02, 'rustle', 0.35, -4], [low + 0.2, 'clank', 0.16, 5], [low + 0.36, 'cardPlace', 0.3, -5], [rise + 0.04, 'throw', 0.2, -4], [go - 0.04, 'cardPlace', 0.3, -7]].concat(Array.from({ length: n }, (_, i) => [go + (i + 1) * STEP, 'thud', i === n - 1 ? 0.12 : 0.16, 5 - (i % 2) * 2]), [[there + 0.06, 'creak', 0.12, 5], [set, 'place', 0.75, -2], [set + 0.01, 'thud', 0.16, 2], [free + 0.18, 'cardPlace', 0.2, 9], [free + 0.3, 'cardPlace', 0.2, 11]], Array.from({ length: m }, (_, i) => [home + (i + 1) * BACK, 'thud', 0.07, 9 - (i % 2) * 2]), [[hop + 0.05, 'throw', 0.1, 3], [hop + 0.35, 'place', 0.35, 2]]) }; };
    // hands: L (left in the picture) and R; each { x, y, k: which drawing, at: 'back' | 'front' | 'top' | '' (out of sight) }
    const F = { x: 0, y: 0, lean: 0, hd: 0, sq: 0, wind: 0, tail: 0, fl: [-5, 0], fr: [5, 0], L: { x: 0, y: 0, k: '', at: '' }, R: { x: 0, y: 0, k: '', at: '' }, pack: { x: 0, y: 0, k: 1, a: 0, at: '' } };
    // a waddle: p steps done of n, dir the way he goes. Every step he falls over onto the foot in front and heaves himself over it: the way is made in surges, his weight goes from side to side (the table hides his feet; they are seen in the hop)
    const walk = (p, n, dir, dist, A, B) => { const k = Math.min(n - 1, Math.floor(p)), u = p - k, env = sm(p / 0.7) * sm((n - p) / 0.7), big = 1 + 0.45 * Math.exp(-((p - n * 0.55) ** 2) / 1.2) * (dir < 0 ? 1 : 0), w = Math.sin(PI * p) * -dir * env, S = dist / n, done = (k + u - 0.6 * Math.sin(2 * PI * u) / (2 * PI)) * S;
      F.lean += A * big * w; F.x = dir * done + B * w; F.y -= 2.2 * Math.abs(Math.sin(PI * p)) * (0.35 + 0.65 * env); F.hd = -0.9 * Math.sin(PI * p - 0.7) * -dir * env; F.tail = -dir * 5 * env + 5 * Math.sin(PI * p - 0.9) * dir * env; return big; };
    const hand = (H, x, y, k, at) => { H.x = x; H.y = y; H.k = k; H.at = at; };
    const pose = (T, q, g) => { const { L, R, pack: K } = F; F.x = F.hd = F.tail = 0; F.lean = key(q, T.LN); F.y = key(q, T.Y); F.sq = key(q, T.SQ); F.fl[0] = -5; F.fr[0] = 5; F.fl[1] = F.fr[1] = 0; F.wind = 0; K.at = '';
      const off = (g.drop || 0) * up(q, T.go - 0.12, T.go + 0.2) * (1 - up(q, T.hop + 0.06, T.hop + 0.24)); F.y += off; const D = g.dist;
      if (q < T.go) { // looks up, bends down, rummages, comes up
        const w = up(q, T.dive + 0.06, T.low + 0.04) * (1 - up(q, T.rise - 0.1, T.rise + 0.04)), a = q - T.low; F.x = (-6 + 5 * Math.sin(a * 12)) * w; F.y += 2.2 * Math.sin(a * 27) * w; F.lean += 0.09 * Math.cos(a * 12) * w; }
      else if (q < T.there) { const p = (q - T.go) / STEP; const big = walk(p, T.n, -1, D, 0.118, 1.8); F.wind = 11 * sm(p / 1.5); K.a = 0.06 * Math.sin(PI * p - 0.75) * big * sm(p / 0.7) * sm((T.n - p) / 0.7); }
      else if (q < T.home) { F.x = -D + 3 * up(q, T.free, T.free + 0.2); F.wind = 11 * (1 - up(q, T.there, T.set)); }
      else if (q < T.hop) { const p = (q - T.home) / BACK; walk(p, T.m, 1, D - 3 - 7, 0.075, 1.3); F.x -= D - 3; F.wind = -7 * sm(p) * sm((T.m - p) / 1.5); }
      else { const u = Math.min(1, (q - T.hop) / 0.36); F.x = -7 * (1 - sm(u)); const j = Math.sin(PI * Math.max(0, Math.min(1, (q - T.hop - 0.08) / 0.28))); F.tail = -4 * j; F.fl[1] = F.fr[1] = -4 * j; F.fl[0] = -5 + 1.5 * j; F.fr[0] = 5 - 1.5 * j; }
      // ---- the pack: in his arms, over the edge of the table, down on its foot, and a little rocking ----
      const held = q >= T.low && q < T.set, hx = F.x + F.lean * (FOOT + 9), hy = -9 + F.y + F.sq * 0.7 - off * 0.45; /* (held the higher, the lower he walks) */
      if (q < T.go || q >= T.there) K.a = 0;
      if (held) { const u = (q - T.there) / (T.set - T.there); K.at = 'back'; K.k = g.k; K.x = hx; K.y = hy; K.a += F.lean * 0.9;
        if (u > 0) { const h = sm((u - 0.22) / 0.7), v = u < 0.55 ? sm((u - 0.12) / 0.43) : 1, dn = Math.max(0, (u - 0.62) / 0.38), top = Math.min(g.py - 3, -g.hh - 3); K.x = lp(hx, g.px, h); K.k = lp(g.k, 1, sm((u - 0.15) / 0.75)); K.a = lp(K.a, -0.085, sm((u - 0.3) / 0.6)); K.y = lp(lp(hy, top, v), g.py - Math.abs(Math.sin(K.a)) * g.hw, dn * dn); if (K.y + g.hh * K.k < -1.5 && u > 0.4 || u > 0.62) K.at = 'front'; }
        const s1 = Math.sin(K.a), c1 = Math.cos(K.a), ex = g.hw * K.k - 0.5, ey = -1; // his hands: one at either side of it, on its edge
        hand(R, K.x + ex * c1 - ey * s1, K.y + ex * s1 + ey * c1, 'gripR', K.at); hand(L, K.x - ex * c1 - ey * s1, K.y - ex * s1 + ey * c1, 'gripL', K.at); }
      else if (q < T.low) { const sl = T.dive + 0.14, d = q - sl; if (d < 0) { hand(L, -3.5, -3.5, 'tabL', 'front'); hand(R, 4.5, -3.5, 'tabR', 'front'); } else { const h = d < 0.05 ? -2.6 * sm(d / 0.05) : -2.6 + 2200 * (d - 0.05) ** 2, at = d < 0.05 ? 'front' : 'back'; hand(L, -3.5, -3.5 + h, 'tabL', at); hand(R, 4.5, -3.5 + h, 'tabR', at); } }
      else { const ex = g.hw - 0.5, u = q - T.set, s1 = u < 0.5 ? Math.sin(rock(u)) : 0, py = g.py - 1 - Math.abs(s1) * g.hw, sx = F.x + F.lean * (FOOT + 16), sy = F.y + F.sq; // done: his hands let go of it and are dusted off, one along the other; then they stand off at his sides as he goes home, and come down on the counter
        const go = up(q, T.free, T.free + 0.16), cl = q - T.free - 0.16, rub = cl > 0 && q < T.home ? 2.4 * Math.sin(cl * 23) * sm(cl / 0.06) * (1 - up(q, T.home - 0.08, T.home)) : 0, off = up(q, T.home - 0.06, T.home + 0.1), fl = Math.sin(PI * (q - T.home) / BACK) * up(q, T.home, T.home + 0.2), dn = up(q, T.hop + 0.16, T.hop + 0.35), a = up(q, T.hop, T.hop + 0.16) * (1 - dn);
        const tx = lp(4.6, 18.5, off), ty = lp(-12, -8, off) - a * 9, ax = lp(sx, 0.5, dn), kL = go < 0.45 ? 'gripL' : off < 0.5 ? 'upL' : dn < 0.6 ? 'gripR' : 'tabL', kR = go < 0.45 ? 'gripR' : off < 0.5 ? 'upR' : dn < 0.6 ? 'gripL' : 'tabR';
        const at = go < 0.12 ? 'top' : dn >= 1 ? 'front' : 'back', lx = ax - lp(tx, 4, dn), rx = ax + lp(tx, 4, dn), ly = lp(sy + ty + rub + fl * 1.2, -3.5, dn), ry = lp(sy + ty - rub - fl * 1.2, -3.5, dn);
        hand(L, lp(g.px - ex - 2 * sm(go * 6), lx, sm((go - 0.12) / 0.88)), lp(py - ex * s1 - 9 * Math.sin(PI * go), ly, go), kL, at); hand(R, lp(g.px + ex + 2 * sm(go * 6), rx, sm((go - 0.05) / 0.95)), lp(py + ex * s1, ry, go), kR, at); }
      return F; };
    // after it is set down: how it rocks (a: turned by, dy: its foot off the table by so much, his pixels), and how far its price tag has dropped out from under it
    const settle = (T, q, hw) => { const u = q - T.set, a = rock(u); return { a, dy: -Math.abs(Math.sin(a)) * hw, tag: up(u, 0.05, 0.2) }; };

    // ---- his hands, each a little picture of its own (o outline, s l D skin, n nails, c cuff, r the ring) ----
    const TAB = ['..ooooooo', '..occccco', 'ooooooooo', 'ololllllo', 'ololslslo', 'onososoro', '..osososo', '..ononono'], GRIP = ['..oooooo..', '.onssllsoo', '..oDDslsco', '.onssslsco', '..oDDsssco', '.onsrsssoo', '..oooooo..'];
    const HAND = { tabR: [TAB, 4.5, 3.5], gripR: [GRIP, 4.5, 3.5], upR: [TAB.slice().reverse(), 4.5, 4] }, pics = {}, sprite = (k, P, el) => { const id = k + (el ? 'e' : ''); let v = pics[id]; if (v) return v; const flip = k.endsWith('L'), [rows, ax, ay] = HAND[k.slice(0, -1) + 'R'], w = rows[0].length, h = rows.length, [cv, g] = G.Art.canvas(w, h), C = { o: SK.o, s: SK.s, l: SK.l, D: SK.dd, n: '#e8dcc0', c: P.cuff, r: flip ? '#ffd23a' : el ? '#5ad0ff' : '#e83a5a' };
      rows.forEach((l, y) => { for (let x = 0; x < w; x++) if (C[l[x]]) { g.fillStyle = C[l[x]]; g.fillRect(flip ? w - 1 - x : x, y, 1, 1); } }); return (pics[id] = { cv, w, h, ax: flip ? w - ax : ax, ay }); }; if (G.Mem) G.Mem.addGone(() => { for (const k in pics) delete pics[k]; });
    // ---- his sleeves: from the shoulder over the elbow to the cuff, wherever the hand is ----
    const limb = (r, sd, sx, sy, hx, hy, P) => { let dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || 1, k = Math.max(Math.min(1, d * 0.074), (d + 0.2) / 16), a = 7.5 * k, b = 8.5 * k; /* (bent toward us it looks shorter; far off he stretches) */ const m = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - m * m)), ux = dx / d, uy = dy / d; nx = sd * Math.abs(uy) || sd, ny = uy === 0 ? 0 : -ux * Math.sign(uy) * sd, w = Math.max(-1, Math.min(1, (0.5 * Math.abs(uy) + ny) * 2.5)) * h, ex = sx + ux * m + nx * w, ey = sy + uy * m + ny * w; // (the elbow out and down, whichever way the arm goes; it never flips over)
      const bar = (x0, y0, x1, y1, w0, w1, col, o) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l, P4 = [[x0 + nx * w0, y0 + ny * w0], [x1 + nx * w1, y1 + ny * w1], [x1 - nx * w1, y1 - ny * w1], [x0 - nx * w0, y0 - ny * w0]]; if (o) for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) quad(r, P4, i, j, col); else quad(r, P4, 0, 0, col); }, ball = (x, y, w, col) => { for (let j = -2; j <= 2; j++) { const q = w - (Math.abs(j) === 2 ? 1 : 0); r(x - q, y + j, q * 2 + 1, 1, col); } };
      const O = SK.o; bar(sx, sy, ex, ey, 2.5, 2.5, O, 1); ball(ex, ey, 3, O); bar(ex, ey, hx, hy, 2.4, 2, O, 1); bar(sx, sy, ex, ey, 2.5, 2.5, P.vestD); ball(ex, ey, 2, P.vestD); bar(ex, ey, hx, hy, 2.4, 2, P.vestD); bar(sx + sd, sy + 1, ex + sd, ey - 1, 0.5, 0.5, P.vest); bar(ex, ey - 1, (ex + hx) / 2, (ey + hy) / 2 - 1, 0.5, 0.5, P.vest); };
    const quad = (r, p, i, j, col) => { let y0 = 1e9, y1 = -1e9; for (const q of p) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) { const yc = y + 0.5; let xa = 1e9, xb = -1e9; for (let k = 0; k < 4; k++) { const a = p[k], b = p[(k + 1) & 3]; if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) { const x = a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0]); xa = Math.min(xa, x); xb = Math.max(xb, x); } } xa = Math.round(xa); xb = Math.round(xb); if (xb > xa) r(xa + i, y + j, xb - xa, 1, col); } };

    // ---- what flies about: dust from below the counter, the bones of his lunch, dust from his hands, drops of sweat (all of it from the seconds alone) ----
    const BONE = ['...ooo..o.o..oo.', '..owwwoowowoowwo', '.owwwwwowowoowo.', 'owowwwwwwwwwwwo.', '.owwwwwowowoowo.', '..owwwoowowoowwo', '...ooo..o.o..oo.'], bone = () => pics.bone || (pics.bone = (() => { const [cv, g] = G.Art.canvas(16, 7); BONE.forEach((l, y) => { for (let x = 0; x < 16; x++) { const w = l[x] === 'w'; if (w || l[x] === 'o') { g.fillStyle = !w ? SK.o : y > 3 ? '#b8ac8c' : '#ece2c6'; g.fillRect(x, y, 1, 1); } } }); return cv; })());
    const mote = (c, x, y, w, a, col) => { if (a <= 0.03) return; c.globalAlpha = Math.min(1, a); c.fillStyle = col; c.fillRect(x, y, w, w); c.globalAlpha = 1; };
    const rnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
    const X = { bx: 0, by: 0, s: 2, K: 2 }, snap = (v) => Math.round(v * X.s * X.K) / X.K; // (whole pixels of the screen, counted from where he always stands)
    const at = (y) => F.x + F.lean * (FOOT - y) + F.hd * (y < -25 ? 1 : y > -19 ? 0 : (-19 - y) / 6), dn = (y) => F.y + F.sq * (y <= -14 ? 1 : y >= 2 ? 0 : (2 - y) / 16);
    const body = (c, t, st, P) => { const S = X.s, K = noteOn('go', FW, FH); st.go = true; st.fl = F.fl; st.fr = F.fr; st.tail = Math.round(F.tail); st.wind = Math.round(F.wind); st.bob = 0; snikPaint(NOTE, t, FX, FY, 1, st, P, false, 'go'); const cv = noted(K);
      for (let r = 0; r < FH;) { const x = snap(at(r - FY)), y = snap(dn(r - FY)); let e = r + 1; while (e < FH && snap(at(e - FY)) === x && snap(dn(e - FY)) === y) e++; const y1 = e < FH ? snap(e - FY + dn(e - FY)) : snap(e - FY + F.y), y0 = snap(r - FY + dn(r - FY)); c.drawImage(cv, 0, r, FW, e - r, X.bx + x - FX * S, X.by + y0, FW * S, Math.max(0, y1 - y0)); r = e; } };
    const arms = (c, P) => { const S = X.s, ax = at(-16), ay = dn(-16), K = noteOn('goArms', AW, AH), r = (x, y, w, h, col) => { NOTE.fillStyle = col; NOTE.fillRect(Math.round(x) + AX, Math.round(y) + AY, w, h); }; for (const H of [F.L, F.R]) { const sd = H === F.L ? -1 : 1, g9 = H.k.slice(0, -1), si = H.k.endsWith('L') ? -1 : 1, wx = g9 === 'grip' ? 3.5 * si : g9 === 'tab' ? 0.6 * si : 0.6 * si, wy = g9 === 'grip' ? 0.5 : g9 === 'tab' ? -1.6 : 3.5; limb(r, sd, sd * 12.4 + 0.5, -16.4, Math.round(H.x + wx - ax), Math.round(H.y + wy - ay), P); /* (whole pixels: painted anew only when they are others; the hand itself covers the seam) */ }
      const cv = noted(K); c.drawImage(cv, X.bx + snap(ax) - AX * S, X.by + snap(ay) - AY * S, AW * S, AH * S); };
    const hands = (c, layer, P) => { const S = X.s; for (const H of [F.L, F.R]) if (H.at === layer) { const v = sprite(H.k, P, false); c.drawImage(v.cv, X.bx + snap(H.x) - v.ax * S, X.by + snap(H.y) - v.ay * S, v.w * S, v.h * S); } };
    // pic: { cv, x, y, w, h }: the pack's own picture, made as he goes down for it (x, y: its corner seen from its middle, all in game px)
    const packIn = (c, pic) => { const K = F.pack; c.save(); c.translate(X.bx + K.x * X.s, X.by + K.y * X.s); c.rotate(K.a); c.scale(K.k, K.k); c.imageSmoothingEnabled = true; c.drawImage(pic.cv, pic.x, pic.y, pic.w, pic.h); c.restore(); };
    const draw = (c, f, layer, t, ox, oy, s, st, P, g) => { const T = f.T, q = f.q, F0 = pose(T, q, g), S = s; X.bx = Math.round(ox); X.by = Math.round(oy); X.s = s; X.K = Math.max(0.5, c.getTransform().a); const sm0 = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
      if (layer === 'back') { c.save(); c.beginPath(); c.rect(0, 0, G.W, X.by - 1.4); c.clip(); // (down to the table and no further: its boards have fine seams, he would shine through them)
        { const u = (q - T.low - 0.1) / 0.56; if (u > 0 && u < 1) { const k = Math.floor(u * 7) & 3, x = X.bx + lp(5, 27, u) * S, y = X.by + (6 - 128 * u * (1 - u)) * S; c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(k * PI / 2); c.drawImage(bone(), -8 * S, -3.5 * S, 16 * S, 7 * S); c.restore(); } } // (over his shoulder they go)
        body(c, t, st, P); arms(c, P); if (F0.pack.at === 'back' && f.pic) packIn(c, f.pic); hands(c, 'back', P);
        for (let i = 0; i < 12; i++) { const u = (q - T.low - 0.02 - i * 0.043) / 0.55; if (u <= 0 || u >= 1) continue; const w = 1 + Math.round(2.4 * Math.sin(PI * Math.min(1, u * 1.2))); mote(c, X.bx + Math.round((rnd(i) * 40 - 20 + (rnd(i + 40) - 0.5) * 16 * u) * S), X.by + Math.round((3 - (9 + rnd(i + 9) * 13) * (1 - (1 - u) ** 2)) * S), w * S, 0.62 * (1 - u), i % 3 ? '#d8c8a4' : '#a8946c'); }
        for (let i = 0; i < 6; i++) { const u = (q - T.go - STEP * (1.5 + i * 0.8)) / 0.36; if (u <= 0 || u >= 1) continue; const sd = i % 2 ? 1 : -1; mote(c, X.bx + Math.round((at(-44) + sd * (12 + 9 * u)) * S), X.by + Math.round((F0.y - 42 - 10 * u + 26 * u * u) * S), S, 1.2 - u * u, '#e4f6ff'); mote(c, X.bx + Math.round((at(-44) + sd * (12 + 9 * u)) * S), X.by + Math.round((F0.y - 41 - 10 * u + 26 * u * u) * S), S, 1.2 - u * u, '#5ab4e8'); } c.restore(); } // (it is heavy)
      else { if (F0.pack.at === layer && f.pic) packIn(c, f.pic); hands(c, layer, P);
        if (layer === 'top') { for (let i = 0; i < 10; i++) { const u = (q - T.set) / (0.34 + rnd(i) * 0.14); if (u <= 0 || u >= 1) continue; const sd = i % 2 ? 1 : -1; mote(c, X.bx + Math.round((g.px + sd * (g.hw * (0.75 + rnd(i + 5) * 0.3) + 9 * u)) * S), X.by + Math.round((g.py + g.hh - 1 - (2 + rnd(i + 3) * 6) * Math.sin(PI * 0.6 * u)) * S), (u < 0.5 ? 2 : 1) * S, 0.7 * (1 - u), '#e0d0ac'); } // (where it came down)
          for (let i = 0; i < 9; i++) { const u = (q - T.free - 0.22 - (i / 3 | 0) * 0.1) / 0.32; if (u <= 0 || u >= 1) continue; const a = rnd(i) * 6.28; mote(c, X.bx + Math.round((F0.x + 0.5 + Math.cos(a) * (3 + 9 * u)) * S), X.by + Math.round((F0.y - 13 + Math.sin(a) * (2 + 5 * u) + 5 * u * u) * S), S, 0.75 * (1 - u), '#e8dcc0'); } } }
      c.imageSmoothingEnabled = sm0; };
    // his face meanwhile
    const face = (T, q, st, talking) => { st.rub = 0; st.ear = st.ear2 = 0; st.blink = false; st.ly = 0;
      if (q < T.dive) { st.ear = st.ear2 = -2; st.brow = 'up'; st.look = 0; st.ly = q < 0.13 ? -1 : 0; if (!talking) st.mood = 'idle'; }
      else if (q < T.rise) { const e = Math.sin((q - T.low) * 40); st.ear = e > 0.3 ? -2 : 0; st.ear2 = e < -0.3 ? -2 : 0; st.brow = 'up'; st.look = 1; }
      else if (q < T.set) { const p = (q - T.go) / STEP; st.brow = 'sour'; st.look = q < T.go || (p > 2 && p < 3.2) ? 0 : -1; if (!talking) st.mood = 'idle'; st.ear = 2 + Math.round(Math.sin(PI * p) * 1.5); st.ear2 = 2 - Math.round(Math.sin(PI * p) * 1.5); st.blink = q > T.rise + 0.2 && q < T.rise + 0.32; }
      else if (q < T.home) { st.mood = 'happy'; st.look = 0; }
      else { st.look = 1; st.ear = Math.round(Math.sin(PI * (q - T.home) / BACK)); st.ear2 = -st.ear; } };
    return { make, pose, settle, draw, face, F, key };
  })();
  // ---- his strongbox, open on the table beside him: all the gold you have spent with him this run (s.snikTill) lies in it. Bare at first,
  // it fills to the rim (about $220, a third of the way or so), is heaped at the end of a whole run (about $580), and only a very rich one makes it spill over onto the table beside it. (User, 23 Dec: it filled up much too quickly at $5 a coin)
  // x: its left end, y: the table under it, room: how much table there is to its right (game px; one art pixel each) ----
  const TILL_COIN = 13, tillCv = new Map();
  const tillN = (gold) => (gold > 0 ? 1 + Math.floor(gold / TILL_COIN) : 0); // (coins to be seen)
  function tillArt(n, w, room, el) {
    const { Pix, ramp } = G.Pix, { IRON, GOLD } = G.ShopBack, W = Math.max(w + 4, room), H = 42, p = new Pix(W, H), by = H - 5, rim = by - 11, x0 = 2, cx = x0 + w / 2, rnd = G.Art.rng(91), O = '#140c10';
    const R = el ? ramp('#1c0e26', '#2f1a3e', '#4a2a60', '#6a4286', '#9468b0') : ramp('#24140c', '#43281a', '#6b4428', '#92633a', '#bb8a54'), IR = el ? GOLD : IRON;
    const part = (f) => { const q = new Pix(W, H); f(q); q.outline(O); p.blit(q, 0, 0); };
    const coin = (q, x, y) => { x = Math.round(x); q.rect(x, y, 4, 1, '#ffd84a'); q.set(x + 1, y, '#fff2a8'); q.set(x + 3, y, '#e8b030'); q.rect(x, y + 1, 4, 1, '#c88a1e'); q.set(x + 3, y + 1, '#8e5c14'); };
    part((q) => { q.poly([[x0 + 1, rim], [x0 + 3, rim - 11], [x0 + w - 3, rim - 11], [x0 + w - 1, rim]], R[2]); q.poly([[x0 + 4, rim], [x0 + 5, rim - 9], [x0 + w - 5, rim - 9], [x0 + w - 4, rim]], el ? '#241038' : '#4a181a'); q.rect(x0 + 3, rim - 11, w - 6, 1, R[4]); q.rect(x0 + 5, rim - 9, w - 10, 1, el ? '#160822' : '#30100f'); }); // the lid, thrown back
    p.rect(x0 + 1, rim - 2, w - 2, 3, '#120a0a');
    // the heap: every coin has its place, and they come in the order a heap grows in, the middle first
    const L = []; for (let k = 0; k < 11; k++) { const hw = (w / 2 - 2) * (k < 2 ? 1 : 1 - Math.pow((k - 1) / 10, 1.25)), m = Math.floor((hw * 2) / 4); for (let i = 0; i < m; i++) { const x = cx - m * 2 + i * 4 + (k > 1 ? rnd() * 2 - 1 : k & 1 ? 1 : 0), u = (x + 2 - cx) / (w / 2); L.push([k + u * u * 2.6 + rnd() * 0.6, x, rim - 2 - k * 2, k]); } }
    L.sort((a, b) => a[0] - b[0]); const heap = L.slice(0, n).sort((a, b) => b[3] - a[3]); if (heap.length) part((q) => { for (const [, x, y] of heap) q.rect(x, y + 1, 5, 2, '#8e5c14'); for (const [, x, y] of heap) coin(q, x, y); });
    part((q) => { q.rect(x0, rim, w, by - rim, R[2]); q.rect(x0, rim, w, 1, R[4]); q.rect(x0, rim + 1, w, 1, R[3]); q.rect(x0, rim + 6, w, 1, R[1]); q.rect(x0, by - 1, w, 1, R[1]); for (const a of [x0 + 3, x0 + w - 6]) { q.rect(a, rim, 3, by - rim, IR[2]); q.rect(a, rim, 1, by - rim, IR[3]); q.set(a + 1, rim + 2, IR[4]); q.set(a + 1, by - 3, IR[4]); }
      q.rect(cx - 2, rim + 2, 5, 5, GOLD[2]); q.rect(cx - 2, rim + 2, 5, 1, GOLD[4]); q.rect(cx, rim + 4, 1, 2, O); }); // its front, iron bound, with a lock
    // what no longer fits: a coin or two before the box, then little stacks at its side
    const st = [w + 6, w + 12, w + 18].filter((x) => x + 5 <= room), high = [6, 8, 4], S2 = [], up = [0, 0, 0], front = [[x0 + 5, by + 1], [x0 + 19, by + 2], [x0 + 12, by + 2]];
    for (let k = 0, f = 0; S2.length < 24 && k < 40; k++) { if (k % 5 === 1 && f < 3) { S2.push(front[f++]); continue; } const a = [0, 1, 0, 2, 1][k % 5]; if (a < st.length && up[a] < high[a]) S2.push([st[a] + ((up[a] * 7) % 3 === 1 ? 1 : 0), by - 1 - up[a]++ * 2]); }
    const out = S2.slice(0, Math.max(0, n - L.length)); if (out.length) part((q) => { for (const [x, y] of out.sort((a, b) => b[1] - a[1])) coin(q, x, y); });
    return p.canvas();
  }
  function till(c, x, y, room, gold, el) {
    const w = Math.max(18, Math.min(30, Math.round(room) - 6)), n = Math.min(120, tillN(gold)), key = [n, w, Math.min(60, Math.round(room)), el ? 1 : 0].join(); let v = tillCv.get(key); if (!v) { if (tillCv.size > 12) tillCv.clear(); tillCv.set(key, (v = tillArt(n, w, Math.min(60, Math.round(room)), el))); }
    const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; R(c, x + 1, y, w + 3, 1, 'rgba(0,0,0,0.3)'); c.drawImage(v, Math.round(x) - 2, Math.round(y) - v.height + 5); c.imageSmoothingEnabled = sm; return { x: x + w / 2, y: y - 13 };
  }
  return { fetch, till, PAL, LINES, LINES_E, MOOD, backdrop, wagon, shelfAndTable, awning, sign, lantern, glows, priceTag, plaque, note, bubble, snik, toySpot, toy };
})();

// ---------- SHOPS ----------
// The shop is Snik's travelling stall (G.ShopArt above): the cards stand on a shelf under his awning, the relic and the
// booster packs on his table, all at one card size with a paper price tag (a green Buy once picked). Snik comments on
// what you do: buying, selling (G.onSell, from the hand strip's Sell), rerolling, coming up short, leaving.
// Path merchant (special): the same stall dressed up: elite cards on the shelf, two items on the table, no rerolls; from world 2, two elite packs.
G.ShopScene = (opts = {}) => {
  const RN = G.Run, s = RN.s; if (!s.shop) RN.newShop(false);
  s.resumeShop = true; RN.save(); G.townMusic();
  // A REROLL TURNS THE CARDS OVER, one after the other, with the half-turn of a card out of a pack (js/ui.js G.PackScene): the old one goes round, its back is already that of the one to come
  // (creatures red, magic blue), and out of that the new one turns up. turns[i]: { ph 'wait' | 'away' | 'back' | 'home', q: seconds in it, old: { cv, sold, price }, cv: the new one's picture }. (user, 25 Dec)
  // As quick as the plain flip it took the place of, a third of a second for five cards (user, 26 Dec: "the same speed as prior"; it took 0.9 s). WAIT: how long a back stays up, at most, for a portrait still being painted
  const AWAY = 0.09, HOME = 0.115, STEP = 0.031, WAIT = 0.1, AIR = 18, part = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x), spare = []; let turns = []; // (spare: the canvases of the last turn, used again)
  const evo = (cd) => (RN.evolves(cd) ? 'EVOLVES' : null), snap = (cd, label, L = layout()) => { const k = G.S || 1, w = Math.ceil((L.cw1 + AIR * 2) * k), h = Math.ceil((L.ch1 + AIR * 2) * k); let cv = spare.pop(); if (!cv || cv.width !== w || cv.height !== h) { cv = document.createElement('canvas'); cv.width = w; cv.height = h; } const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.scale(k, k); G.drawCard(g, cd, AIR, AIR, L.cw1, L.ch1, { time: G.time, label, labelCol: '#7dff8a' }); return cv; };
  const shown = () => sh().slots.filter((o) => o.card).map((sl) => ({ sl, sold: !!sl.sold, price: sl.price, label: sl.sold ? null : evo(sl.card) }));
  const turnOver = (was) => { const now = sh().slots.filter((o) => o.card); turns = now.map((sl, i) => { const T = turns[i], o = was[i] || { sold: true };
    if (T && (T.ph === 'wait' || (T.ph === 'away'))) return Object.assign(T, { cv: null }); /* (still the first one that is seen) */ if (T && (T.ph === 'back' || T.q < HOME / 2)) return Object.assign(T, { ph: 'back', q: 0, cv: null });
    const old = { sold: o.sold, price: o.price, cv: T ? T.cv : o.sold ? null : snap(o.sl.card, o.label) }; return T ? { ph: 'away', q: AWAY * Math.max(0, 1 - T.q / HOME), old, cv: null } : { ph: 'wait', q: -i * STEP, old, cv: null }; }); };
  const turning = (dt) => { let made = 0; const now = sh().slots.filter((o) => o.card); turns.forEach((T, i) => { if (!T) return; T.q += dt; if (T.ph === 'wait' && T.q >= 0) T.ph = 'away'; if (T.ph === 'away' && T.q >= AWAY) { T.ph = 'back'; T.q -= AWAY; }
      if (T.ph !== 'wait' && !T.cv && !made && now[i]) { const d = G.cardDef(now[i].card), k = now[i].card.kind; if (k === 'spell' || !d.sprite || !G.Easel || !G.Easel.on || G.Easel.face(d.sprite, now[i].card.tier || 1) || (T.ph === 'back' && T.q > WAIT)) { made = 1; T.cv = snap(now[i].card, evo(now[i].card)); } } // (one a frame, while the backs are up)
      if (T.ph === 'back' && T.cv) { T.ph = 'home'; T.q = Math.min(T.q, dt); G.Sfx.play('cardPlace', { i }); } if (T.ph === 'home' && T.q >= HOME) { for (const cv of [T.cv, T.old.cv]) if (cv && spare.length < 12) spare.push(cv); turns[i] = null; } }); if (turns.length && !turns.some(Boolean)) turns = []; };
  // Snik's Spare Plank bought in this very shop: the four on the shelf glide (NAIL s) to where they stand among five, and the fifth turns up as after a reroll. was: the layout before it; pics: each card as it was and as it will be, the one melting into the other, so that no letter jumps from size to size on the way
  const NAIL = 0.24; let nail = null; const widen = (was) => { if (layout().n1 <= was.n1) return; const L = layout(), now = sh().slots.filter((o) => o.card); nail = { q: 0, was, n: was.n1, pics: now.slice(0, was.n1).map((sl) => (sl.sold ? null : [was, L].map((l) => [snap(sl.card, evo(sl.card), l), l]))) }; if (G.Easel && G.Easel.cards) G.Easel.cards(now.slice(was.n1).map((o) => o.card)); turns = now.map((sl, i) => (i < was.n1 ? turns[i] || null : { ph: 'wait', q: -NAIL * 0.6, old: {}, cv: null })); };
  let pick = null; // tap a slot to select it (Buy appears), hover / hold for details
  const rel = { y: 0, max: 0, n: -1, box: [0, 0, 0, 0] }; // the relic window in the sidebar: how far it is scrolled, and how far it can be
  const relicPick = { relic: true }; // pick === relicPick: the shop's relic is selected
  let bring = null; // Snik fetches a pack (below)
  let stuffed = null; // Overstuffed Packs bought here: seconds since; the packs on the table swell, a card more in each (how many there are in one is asked as it is opened: RN.packCards)
  let peek = null; // the Map button opens a look at this stage's node map, to plan the route or to march on from there
  const shop = s.shop, sh = () => shop, elite = shop.special, ART = G.ShopArt, P = ART.PAL[elite ? 'e' : 'n'];
  // ---- Snik's chatter: one line at a time in a speech bubble, typed out (CPS letters a second); never the same line twice running ----
  const CPS = 40; let talk = null, idleT = 16 + Math.random() * 6, toyT = -1; const used = {}; // toyT: when his golden trinket was snatched away (s.snikToy: gone for the run)
  const line = (cat, name) => {
    const pool = ((elite && ART.LINES_E[cat]) || ART.LINES[cat] || []).concat((G.world() === 3 && ART.LINES[cat + '3']) || []).filter((q) => name || !q.includes('{name}'));
    let l = pool.filter((q) => q !== used[cat] && !(talk && talk.raw === q)); if (!l.length) l = pool;
    const raw = l[(Math.random() * l.length) | 0] || ''; used[cat] = raw; return { raw, text: raw.replace('{name}', name || '') };
  };
  const say = (cat, o = {}) => { const { raw, text } = line(cat, o.name); if (!text) return; talk = { raw, text, cat, age: -(o.delay || 0), mood: ART.MOOD[cat] || 'idle' }; idleT = 14 + Math.random() * 8; };
  const nameOf = (card) => { const d = card && G.cardDef(card); return d ? d.name : ''; };
  const picked = (price, name) => { if (s.money < price) { if (!talk || talk.cat !== 'broke') say('broke'); } else if (!talk && Math.random() < 0.3) say('pick', { name }); };
  // what you pay goes into his strongbox (s.snikTill, for the whole run): the heap in it is simply that much higher from then on (no coins in the air, no sound)
  const pay = (n) => { s.money -= n; if (n > 0) s.snikTill = (s.snikTill || 0) + n; };
  const deny = (m, cat) => { G.toast(m, '#ff7a7a'); G.Sfx.play('deny'); if (cat) say(cat); };
  // you sold your last unit that fits the team (allowed only while a fitting unit here is affordable: RN.canLose): until you
  // buy one, everything else waits (leaving, rerolling, other wares), so you never walk out with nobody to field
  const keepOne = () => { if (s.hand.some((cd) => (s.shop && s.shop.owes ? RN.fitsTeam(cd) : RN.fieldable(cd)))) return false; deny(`Buy a unit that fits your team (${RN.teamMax()}) first`); return true; };
  const buyCard = (slot) => {
    if (s.money < slot.price) return deny('Not enough gold', 'broke');
    if (!(slot.card && slot.card.kind !== 'spell' && RN.fieldable(slot.card)) && keepOne()) return;
    const vet = RN.has('medal') && slot.card.kind !== 'spell' && (slot.card.tier || 1) < G.topTier() && (G.UNITS[slot.card.id] || {}).rarity !== 'mythic' && RN.canAdd(slot.card) === 'ok' && RN.rnd() < 1 / 5; // the Veteran's Medal
    const r = RN.addCard(vet ? Object.assign({}, slot.card, { tier: (slot.card.tier || 1) + 1 }) : slot.card); if (!r.ok) return deny(r.msg, 'full'); if (vet) G.toast(`${(G.tierStats(G.UNITS[slot.card.id], (slot.card.tier || 1) + 1).count || 1) > 1 ? `Veterans! ${nameOf(slot.card)} arrive` : `A veteran! ${nameOf(slot.card)} arrives`} at Tier ${(slot.card.tier || 1) + 1}`, '#ffd23a');
    pay(slot.price); slot.sold = true; G.Sfx.play(r.merged ? 'tierup' : 'buy');
    if (r.merged) G.toast(`${G.cardDef(r.merged).name} evolved to Tier ${r.merged.tier}!`, '#ffd23a'); RN.save();
    sold(r.merged ? 'merge' : 'buy', { name: nameOf(slot.card) });
  };
  const buyItem = (slot) => { if (s.money < slot.price) return deny('Not enough gold', 'broke'); if (keepOne()) return; pay(slot.price); slot.sold = true; RN.buyItem(slot.item); G.Sfx.play(slot.item.type === 'gem' ? 'gem' : slot.item.type === 'relic' ? 'relic' : 'buy'); RN.save();
    sold(slot.item.type === 'gem' ? 'gem' : slot.item.type === 'relic' ? 'relic' : 'horn');
    if (slot.item.type === 'gem') { const g = slot.item.rarity, fits = G.gemTargets(g).length > 0; G.gemSel = fits ? { gi: s.gems.length - 1, rar: g } : null; /* (nothing it could evolve: straight into the pouch, nothing picked up) */ G.toast(fits ? 'Tap a glowing card below to evolve it' : 'Gem saved in your pouch for later', '#ffd23a'); } };
  const reroll = () => { const cst = RN.rerollCost(shop); if (s.money < cst) return deny('Not enough gold', 'broke'); if (keepOne()) return; const was = shown(); pay(cst); sh().rerolls++; RN.fillSlots(); pick = null; if (G.Easel && G.Easel.cards) G.Easel.cards(sh().slots.map((o) => o.card)); turnOver(was); G.Sfx.play('reroll');
    // he only remarks on the 1st, 4th and 8th reroll of a visit. More than ten in a row without buying a thing (s.snikDry, it
    // carries from shop to shop) and he has had enough: he says so, now and then again, and sulks until you buy something
    s.snikDry = (s.snikDry || 0) + 1; const n = sh().rerolls; RN.save();
    if (s.snikDry > 10) { if ((s.snikDry - 11) % 5 === 0) say('wasted'); } else if (n === 1 || n === 4 || n === 8) say('reroll'); };
  const mad = () => (s.snikDry || 0) > 10; // fed up with a customer who only looks
  const sold = (cat, o) => { const was = mad(); s.snikDry = 0; RN.save(); say(was ? 'finally' : cat, o); setTimeout(() => G.renew && G.renew('bought', 250), 300); }; // any purchase makes it up to him
  // on to the map; or (to), from the planning view, straight to the place picked there
  const next = (to) => { if (keepOne()) { peek = null; return; } G.onSell = null; const bye = line('leave').text; if (bye) G.toast(`Snik: "${bye}"`, '#c8f0a0');
    s.shop = null; s.resumeShop = false; if (!s.map) RN.genMap(); RN.save(); if (to) to(); else G.go(G.MapScene()); if (bye && G.Voice) G.Voice.say(elite ? 'goblinElite' : 'goblin', bye); };
  // SNIK BRINGS A PACK: the Merchant's Wagon, bought here, puts a third one on this very table (js/run.js gotRelic: it is his customer's from that moment on, whatever happens now), and he is seen fetching it (G.ShopArt.fetch). bring: { p: the pack, q: seconds in it,
  // T: when what happens, i: the next sound, pic: its picture for his arms }. Until he has set it down its place is empty; the others make room meanwhile; from then on it is one like the others
  const packCol = (L, i, np) => (np <= L.n - 1 ? L.col(L.n - np + i) : L.col(1) + i * ((L.col(L.n - 1) - L.col(1)) / Math.max(1, np - 1)));
  const packFace = (c, p, X, Y, cw, ch, t, o) => { G.drawPack(c, p.kind, X, Y, cw, ch, t, o);
    if (o.jumbo) { const band = (g) => { g.fillStyle = '#140c10'; g.fillRect(-21, -6, 42, 12); g.fillStyle = o.elite ? '#c070ff' : '#ffc531'; g.fillRect(-20, -5, 40, 10); G.within(38, () => G.txt(g, 'JUMBO', 0, 0.5, o.elite ? '#2a0a3a' : '#3a1a00', 8, 'center', false, true)); }; c.save(); c.translate(X + cw / 2, Y + Math.max(3, Math.round(ch * 0.045))); band(c); if (G.LOW && G.fine) { const p = new Path2D(); p.rect(-21, -6, 42, 12); G.fine(c, p, [-21, -6, 42, 12], band); } c.restore(); } };
  const bringGeo = { dist: 0, px: 0, py: 0, hw: 0, hh: 0, k: 1 }, bringAt = (L, sc, ox, oy) => { const g = bringGeo, np = sh().packs.length, x = Math.round(packCol(L, sh().packs.indexOf(bring.p), np)); g.hw = L.cw / 2 / sc; g.hh = L.ch / 2 / sc; g.px = (x + L.cw / 2 - ox) / sc; g.py = (L.y2 + L.ch / 2 - oy) / sc; g.k = Math.min(0.9, 12.6 / g.hw); g.dist = Math.max(12, -g.px - g.hw - 9); g.drop = Math.max(0, Math.min(13, Math.ceil((L.y1 + L.ch + 28 - oy) / sc + 53.5))); return g; }; // (drop: how far he comes down off his box for the way: hat and feather stay below the shelf, its braces and its price tags. User, 31 Dec: "Ensure that snik's head doesnt clip behind the shelf edge during his animation")
  const bringPic = (p, L, at) => { const k = G.S || 1, A = 8, cv = document.createElement('canvas'); cv.width = Math.ceil((L.cw + A * 2) * k); cv.height = Math.ceil((A + L.ch + 1) * k); const g = cv.getContext('2d'); g.scale(k, k); g.imageSmoothingEnabled = false; packFace(g, p, A, A, L.cw, L.ch, at, { jumbo: p.jumbo }); return { cv, x: -L.cw / 2 - A, y: -L.ch / 2 - A, w: cv.width / k, h: cv.height / k }; }; // (cut off at its foot: no shadow of a table under it)
  const startBring = (p, wait = 0) => { if (elite || !p || p.sold || !sh().packs.includes(p)) return; const L = layout(), sc = L.MW >= 170 && L.TS - L.AWB - 100 >= 57 * 3 ? 3 : 2; bring = { p, q: -wait, i: 0, pic: null, T: null }; const d = bringAt(L, sc, Math.round(L.MX + L.MW / 2), L.TS - 6).dist; bring.T = ART.fetch.make(Math.max(3, Math.min(10, Math.round(d / 8.6)))); };
  const bringing = (dt) => { const b = bring, T = b.T; b.q += dt; while (b.i < T.snd.length && b.q >= T.snd[b.i][0]) { const [at, n, vol, pitch] = T.snd[b.i++]; if (b.q - at < 0.2) G.Sfx.play(n, { vol, pitch }); }
    if (!b.pic && b.q > T.dive) b.pic = bringPic(b.p, layout(), G.time + T.set - b.q); /* (its foil and its lights as they will be when it stands there) */ if (!b.said && b.q > T.free + 0.1) { b.said = 1; if (!talk) say('wagonDone'); } if (b.q >= T.end) { bring = null; if (G.warmPacks && !b.p.sold) G.warmPacks([{ kind: b.p.kind, jumbo: b.p.jumbo }]); } };
  // the stall's layout: sidebar (left), the stock area, Snik's end (MW wide, right). Two rows of one card size: cards on the
  // shelf (y1), relic / packs / items on the table (y2, standing on its top at TS); each slot has a 24px tag / Buy box below
  // cw1, ch1: the shelf's own cards. With five of them (Snik's Spare Plank) everything else keeps the size and place it has with four (user, 30 Dec: "on bigger screens, like an iPad ... it changes the whole proportions of the shop when you buy it"):
  // they stand closer together, and only where that is not enough they are smaller themselves, with their feet on the same board (y1c: their top). five: ask how it would be
  const layout = (five = 0) => {
    const DH = Math.round(G.HAND_H * G.handK()) - G.HAND_H, EY = Math.max(0, G.H - 360), RX = 152, n = 4, n1 = elite ? n : Math.max(n, five, (shop.slots || []).filter((o) => o.card).length); // (n1: how many cards stand on the shelf: 5 with Snik's Spare Plank)
    const MW = Math.max(112, Math.min(220, Math.round(G.W * 0.2))), MX = G.W - 6 - MW, IX0 = RX + 6, IX1 = MX - 6;
    const AWB = 26 + Math.round(EY * 0.04), y1 = AWB + 8, TOP = 282 + EY - DH - G.handPad(), bottom = TOP + 6; // TOP: the top edge of the box your hand lies in (js/ui.js)
    const ch4 = Math.max(56, Math.min(Math.round(80 * (1 + EY / 270)), Math.floor((bottom - y1 - 70) / 2), Math.floor((IX1 - IX0 - 48) / n / 0.73))), fit = (g) => (n1 > n ? Math.floor((IX1 - RX - 25 - (n1 - 1) * g) / n1 / 0.73) : 999); // (fit: how tall n1 cards may be, g between them)
    const ch = (G.CARD_K || 1) <= 1 && fit(8) === ch4 - 1 ? ch4 - 1 : ch4, cw = Math.round(ch * 0.73), ch1 = Math.max(56, Math.min(ch, fit(5))), cw1 = Math.round(ch1 * 0.73); // (a phone that lacks one pixel takes it off both rows: they stay alike)
    let gap = Math.min(34, Math.max(10, (IX1 - IX0 - 12 - n * cw) / (n - 1))), x0 = IX0 + (IX1 - IX0 - (n * cw + (n - 1) * gap)) / 2;
    if (x0 < RX + 23) { gap = 10; x0 = Math.min(RX + 23, IX1 - 2 - (n * cw + (n - 1) * gap)); } // (a tight stall: the row moves over so the lantern hangs free beside the first card)
    let gap1 = gap, x1 = x0; if (n1 > n) { const room = IX1 - RX - 25; gap1 = Math.min(30, (room - n1 * cw1) / (n1 - 1)); x1 = RX + 23 + (room - n1 * cw1 - (n1 - 1) * gap1) / 2; } // (five on the shelf stand a little closer, over the whole of it)
    // the lower row: a tag's height (26) and the lift under the upper one, and its own tags always 3 px and more over the box below with its brass plates (UNITS, SPELLS), whose top edge is at TOP (user, 26 Dec: "Ensure that the
    // price tags dont ever touch the spell x/x UI in the shop. On pc it seems to be touching"): where there is little to spare (a PC's 16:9) it is the row that moves up
    const free = Math.max(0, bottom - y1 - 70 - 2 * ch), y2 = y1 + ch + Math.min(40 + Math.round(free / 2), 36 + free);
    return { DH, EY, TOP, RX, MW, MX, IX0, IX1, AWB, y1, y1c: y1 + ch - ch1, y2, TS: y2 + ch, ch, cw, ch1, cw1, n, n1, gap, gap1, x0, x1, col: (i) => Math.round(x0 + i * (cw + gap)) };
  };
  const onSell = (card) => { if (G.scene !== me || peek) return; say('sell', { name: nameOf(card) }); }; // from the hand strip's Sell (ui.js)
  if (G.ShopBack) G.ShopBack.prep(layout(), s.stage, elite); // (painted in slices while the last scene fades)
  G.onSell = onSell; say(mad() ? 'madGreet' : opts.back === 'pack' ? 'packBack' : 'greet', { delay: 0.5 });
  if (RN.brought) { const p = RN.brought; RN.brought = null; startBring(p, 0.7); } // (the wagon came out of a relic pack opened here)
  const figs = G.Easel ? G.Easel.cards(shop.slots.map((o) => !o.sold && o.card).concat(s.hand)) : null;
  const me = {
    ready() { const L = layout(); return (figs ? figs() : []).concat((sh().packs || []).filter((p) => !p.sold).map((p) => (c) => { c.save(); G.PackArt.rush = true; try { G.drawPack(c, p.kind, 0, 0, L.cw, L.ch, 0, { jumbo: p.jumbo || elite, elite }); } finally { G.PackArt.rush = false; c.restore(); } }), elite ? [] : ['unit', 'spell'].map((k) => () => { const L = layout(); G.backPic(k, L.cw1, L.ch1); }), sh().relic === 'wagon' && !elite ? ['unit', 'spell'].map((k) => () => { G.PackArt.rush = true; try { bringPic({ kind: k }, layout(), 0); } finally { G.PackArt.rush = false; } }) : [], (c) => { if (!peek) this.draw(c, G.time); }); }, // (the figures on the cards, the packs' faces, and all that is made as it is first drawn, painted while the screen is black: js/ui.js making())
    rests: () => (bring ? 0 : 3), relWin: () => ({ y: rel.y, max: rel.max, box: rel.box.slice() }),
    wheel(dy, x, y) { if (peek) { if (peek.wheel) peek.wheel(dy, x, y); return; } if (G.over(...rel.box)) rel.y = Math.max(0, Math.min(rel.max, rel.y + dy * 0.25)); },
    talkNow: () => talk && { cat: talk.cat, text: talk.text }, // (read-only, for the test scripts)
    update(dt) { if (turns.length) turning(dt); if (bring && !peek) bringing(dt); if (RN.stuffed) { const mine = RN.stuffed === shop; RN.stuffed = null; if (mine) stuffed = -0.15; if (mine && G.warmPacks) G.warmPacks(sh().packs.filter((p) => !p.sold).map((p) => ({ kind: p.kind, jumbo: p.jumbo || elite, elite }))); } if (stuffed != null && !peek) { const n = sh().packs.length, a = stuffed; stuffed += dt; for (let i = 0; i < n; i++) if (a <= i * 0.12 && stuffed > i * 0.12 && !sh().packs[i].sold) G.Sfx.play('cardPlace', { vol: 0.7, pitch: 3 + i * 2 }); if (stuffed > 1 + n * 0.12) stuffed = null; } if (nail && (nail.q += dt) >= NAIL) { for (const q of nail.pics) for (const [cv] of q || []) if (spare.length < 12) spare.push(cv); nail = null; }
      if (talk) { talk.age += dt; if (!talk.voiced && talk.age >= 0) { talk.voiced = true; if (G.Voice) G.Voice.say(elite ? 'goblinElite' : 'goblin', talk.text, { cps: CPS }); } // babbles in step with the typing
        if (talk.age > talk.text.length / CPS + (talk.cat === 'wagon' ? 0.7 : 2.6)) talk = null; }
      else if (!peek && (idleT -= dt) <= 0) say(mad() ? 'mad' : 'idle'); },
    draw(c, t) {
      if (peek) { peek.draw(c, t); return; }
      // a tap or click on nothing in particular puts down whatever is picked up (a shop card, a hand card, a gem)
      G.hit(0, 0, G.W, G.H, { click: () => { if (pick || G.handSel || G.gemSel) { pick = null; G.handSel = null; G.gemSel = null; } } });
      if (G.onSell !== onSell && G.scene === me) G.onSell = onSell;
      const L = layout(), { EY, TOP, cw, ch, cw1, ch1 } = L, gk = nail ? (1 - part(nail.q / NAIL)) ** 3 : 0; // (gk: how much of the old shelf is still in the picture, 1..0)
      // ---- the stall: the road behind, his wagon, Snik behind the table, the shelf, the awning, his sign, lanterns ----
      ART.backdrop(c, t, P, L); ART.wagon(c, t, L, P);
      // his golden trinket on the bookcase: tap it and he insists it's not for sale, then whisks it away for the rest of the run
      { const ts = ART.toySpot && ART.toySpot(L);
        if (ts && !s.snikToy) { ART.toy(c, ts.x, ts.y);
          G.hit(ts.x - 6, ts.y - 13, ts.w + 12, 18, { label: 'Golden trinket', click: () => { if (s.snikToy) return; s.snikToy = true; toyT = t; RN.save(); say('toy'); G.Sfx.play('deny'); } }); }
        else if (ts && toyT >= 0 && t - toyT < 0.45) { const k = (t - toyT) / 0.45; // snatched: it hops up and is gone in a little puff
          ART.toy(c, ts.x + k * 6, ts.y - Math.sin(k * Math.PI) * 6, 1 - k);
          for (let i = 0; i < 6; i++) { const a = i * 1.05, r = 2 + k * 9; c.fillStyle = `rgba(232,220,190,${0.7 * (1 - k)})`; c.fillRect(Math.round(ts.x + 6 + Math.cos(a) * r), Math.round(ts.y - 3 + Math.sin(a) * r * 0.6), 2, 2); } } }
      const talking = !!talk && talk.age >= 0, mood = mad() && !(talking && talk.cat === 'poke') ? 'sour' : talking ? talk.mood : 'idle', typing = talking && talk.age * CPS < talk.text.length;
      const bq = bring && bring.q >= 0 ? bring : null, FE = ART.fetch;
      const sc = L.MW >= 170 && L.TS - L.AWB - 100 >= 57 * 3 ? 3 : 2, ox = Math.round(L.MX + L.MW / 2), oy = L.TS - 6;
      const look = t % 2.3 < 0.5 ? [-1, 1, 0, 1, -1, 0, 1][Math.floor(t / 2.3) % 7] : Math.max(-1, Math.min(1, Math.round(((G.input.x || 0) - ox) / 70))); // darting eyes, else he eyes the pointer
      const st = { bob: Math.sin(t * 2.4) > 0.35 ? -1 : 0, blink: t % 3.9 < 0.13, look, mouth: typing ? ((t * 11) | 0) % 2 : 0, mood,
        rub: mood === 'happy' ? Math.round(Math.sin(t * 11)) : t % 4.6 < 1.713 && !mad() ? Math.round(Math.sin((t % 4.6) * 11)) : 0, /* (one hand up along the other, level, then the other; three rounds, and it ends level) */ ear: mad() ? 4 : t % 5.3 < 0.18 ? -1 : 0, ear2: mad() ? 4 : t % 6.7 < 0.15 ? -1 : 0, cold: /^(tundra|grotto)$/.test(G.BIOME_KEYS[s.stage]) }; // (sulking, his ears hang)
      const bg = bq && bringAt(L, sc, ox, oy); if (bq) FE.face(bq.T, bq.q, st, talking && talk.cat !== 'wagon');
      if (bq) FE.draw(c, bq, 'back', t, ox, oy, sc, st, P, bg); else ART.snik(c, t, ox, oy, sc, st, P, elite, 'body');
      ART.shelfAndTable(c, t, L, P);
      if (bq) FE.draw(c, bq, 'front', t, ox, oy, sc, st, P, bg); else ART.snik(c, t, ox, oy, sc, st, P, elite, 'hands');
      const sx9 = bq ? Math.round(FE.F.x * sc) : 0, sy9 = bq ? Math.round(FE.F.y * sc) : 0; // (how far he is from his place)
      { const bx = ox + 11 * sc - 2; ART.till(c, bx, oy + sc, G.W - 9 - bx, s.snikTill || 0, elite); } // his strongbox
      if (sy9 < 30) G.hit(ox - 12 * sc + sx9, oy - 46 * sc, 24 * sc, 44 * sc, { click: () => { if (!talk || talk.cat !== 'poke') say('poke'); } });
      // shelf card x (elite's 3 cards sit centred)
      const nC = sh().slots.filter((o) => o.card).length, rx1 = (i) => (L.n1 > L.n ? Math.round(L.x1 + i * (cw1 + L.gap1)) : Math.round(L.x0 + ((L.n - nC) * (cw + L.gap)) / 2 + i * (cw + L.gap)));
      const light = ART.lantern(c, t, gk ? Object.assign({}, L, { x1: L.x1 + (nail.was.x1 - L.x1) * gk }) : L, P); ART.awning(c, t, L, P); ART.sign(c, t, L, P); ART.glows(c, t, [light], P);
      // ---- sidebar ----
      G.panel(c, 6, 6, 140, TOP - 8, '#2a1e30', '#140c10', elite ? '#ffc531' : null);
      { const q = elite ? 'ELITE MERCHANT' : 'MERCHANT'; c.font = `700 11px ${G.FONT_H}`; G.txt(c, q, Math.max(76, 32 + c.measureText(q).width / 2), 20, elite ? '#ffc531' : '#fff', 11, 'center', true, true); } // (in the middle of its board, 6 to 146; the elite one's longer name just clear of the menu button)
      G.txt(c, `Stage ${G.BIOMES[s.stage].stage}`, 16, 36, '#cfc6d8', 11, 'left'); if (s.challenge) { c.font = `700 11px ${G.FONT}`; const x = 16 + c.measureText(`Stage ${G.BIOMES[s.stage].stage}`).width, m = (x + 96) / 2; G.Challenge.mark(c, m, 35.5, 15, Math.round(m - 12), 25, 24, 21); } // (js/challenges.js)
      G.button(c, 'Map', 96, 27, 42, 17, '#5a4a6a', () => { if (!s.map) RN.genMap(); pick = null; peek = G.MapScene({ peek: true, close: () => { peek = null; say('mapBack'); }, march: next }); }, { size: 10 });
      G.panel(c, 12, 46, 128, 28, '#1a1220'); G.drawMoney(c, 22, 60, 15);
      { // the interest you sit at, beside your gold: gold-coloured once it is at its cap
        const it = RN.interest(), cap = RN.interestCap(), top = it >= cap; c.font = `700 17px ${G.FONT}`; const mx = 41 + c.measureText('$' + Math.round(G.moneyShown == null ? s.money : G.moneyShown)).width + 6;
        G.txt(c, `(+${it})`, mx, 60.5, top ? '#ffe08a' : it ? '#8ee08a' : '#9a90a8', mx > 104 ? 10 : 12, 'left', true);
        INTEREST_TIP.desc = `$1 for every $${RN.interestPer()} you hold, up to $${cap}${cap > 7 ? ' (War Chest)' : cap > 5 ? ' (Small Strongbox)' : ''}, paid with every win. You sit at $${it} now${top ? ', the most it can be' : `; $${(it + 1) * RN.interestPer()} makes it $${it + 1}`}. It is counted last, on top of everything else the win pays.`; G.hit(12, 46, 128, 28, { info: { status: INTEREST_TIP } }); }
      G.drawTeamPlate(c, 12, 77, 128, 37, { max: RN.teamMax(), need: G.teamNeed() }); G.hit(12, 77, 128, 37, { info: { status: G.TEAM_TIP } }); // (js/teamsize.js)
      // your relics: six to a row in a window that ends above what sits below it (the elite merchant's note, or Reroll).
      // More rows than fit scroll: the wheel, or a drag up and down; a half-shown row and the bar say there is more
      const leaveY = TOP - 48 /* (clear of the frame: user, 29 Dec "make the reroll and next round button moved up a little bit so they don't touch the box UI"; until v0.9.212 7 px lower) */, nfit = elite ? G.proseFit(c, 'Epic and better cards are 3× as likely. No rerolls.', 118, { role: 'note', lh: 1.2 }) : null, noteY = elite ? Math.round(leaveY - 5 - nfit.h + nfit.lh / 2) : 0, wy = 121, wh = Math.max(20, (elite ? noteY - 11 : leaveY - 43) - wy), full = Math.ceil(s.relics.length / 6) * 20 - 1;
      rel.max = Math.max(0, full - wh); rel.box = [12, wy, 128, wh];
      if (rel.n !== s.relics.length) { if (rel.n >= 0 && s.relics.length > rel.n) rel.y = rel.max; rel.n = s.relics.length; } // (a new one: scroll to it)
      rel.y = Math.max(0, Math.min(rel.max, rel.y));
      const relDrag = rel.max > 0 ? { down: (mx, my) => { const y0 = rel.y; G.input.drag = { move: (x, y) => { rel.y = Math.max(0, Math.min(rel.max, y0 + my - y)); }, drop: () => {} }; } } : {};
      if (rel.max > 0) G.hit(...rel.box, relDrag);
      c.save(); c.beginPath(); c.rect(...rel.box); c.clip();
      s.relics.forEach((r, i) => { const rx = 16 + (i % 6) * 20, ry = wy + ((i / 6) | 0) * 20 - rel.y; if (ry > wy + wh || ry + 18 < wy) return;
        c.drawImage(G.icons[G.RELICS[r].icon], rx, ry, 18, 18);
        const y0 = Math.max(wy, ry), y1 = Math.min(wy + wh, ry + 18); if (y1 - y0 > 4) G.hit(rx, y0, 18, y1 - y0, { info: { relic: r }, ...relDrag }); });
      c.restore();
      if (rel.max > 0) { const bh = Math.max(8, (wh * wh) / full), by = wy + ((wh - bh) * rel.y) / rel.max; G.scrollBar(130, wy, 13, wh, bh, () => rel.y / rel.max, (k) => { rel.y = k * rel.max; }); c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(136, wy, 3, wh); c.fillStyle = '#c89a3c'; c.fillRect(136, by, 3, bh); c.fillStyle = '#ffe08a'; c.fillRect(136, by, 1, bh); }
      if (elite) G.prose(c, '', 16, noteY, 0, { fit: nfit, col: '#d8c8a0' });
      else { const rc = RN.rerollCost(shop), ry = leaveY - 39; G.button(c, rc < 1e9 ? `Reroll $${rc}` : 'No rerolls', 16, ry, 120, 32, '#3d8b4a', reroll, { disabled: s.money < rc, size: 13 }); if (s.money < rc) G.hit(16, ry, 120, 32, { click: () => (rc < 1e9 ? deny('Not enough gold', 'broke') : deny('Nothing is restocked on this run')) }); }
      G.button(c, elite ? 'Leave' : 'Next Round', 16, leaveY, 120, 34, '#c0602a', () => { if (performance.now() - (G.soldAt || -1e9) > 400) next(); /* (a quick second tap on Sell, whose place this takes) */ }, { size: 13 }); // (its words as large as the Reroll button's above it) // (clear of the hand's box below)
      // ---- the stock: one card size; a paper price tag under each slot, the green Buy once it is picked ----
      const plateY = (yy) => yy + ch + 4, lift2 = L.y2 - (L.y1 + ch + 29) >= 12 ? 0.5 : Math.max(3, Math.min(8, Math.round((L.y2 - L.y1 - ch - 26 - 4) / 1.9))); // (lift2: how far a thing of the lower row rises, pointed at and picked: never over the tags above it, nor over the RELIC and BOOSTER PACKS plaques where they hang close over it: there it only grows a little)
      const plate = (x, yy, price, on, buyFn, pickFn, cw = L.cw) => {
        if (on) { const bw = cw + Math.max(0, Math.min(26, (yy === L.y2 ? L.gap : L.gap1) - 6)), bx = Math.round(x + cw / 2 - bw / 2), by = plateY(yy) - (yy === L.y2 ? Math.max(1, Math.min(5, lift2 * 0.9 - 1.4)) : 3), /* (clear of the white edge of the chosen thing over it) */ bh = yy === L.y2 && lift2 < 1 ? 24 : 25; /* (wider than the card, into the gaps beside it, so its words can be large; close under the lifted thing, clear of the box of your cards below) */ G.button(c, `Buy $${price}`, bx, by, bw, bh, '#3d8b4a', buyFn, { disabled: s.money < price, size: 12 }); /* (in letters as large as the ones on Sell: user, 28 Dec) */ if (s.money < price) G.hit(bx, by, bw, bh, { click: () => deny('Not enough gold', 'broke') }); }
        else { ART.priceTag(c, x, plateY(yy), cw, price, s.money >= price, yy + ch); G.hit(x, plateY(yy), cw, 24, { click: pickFn }); }
      };
      // a label laid over an item tile's top: inside its frame's opening, narrowed (and its type shrunk) to fit, never over the border
      const tag = (x0, yy0, txt, col) => G.atRest(c, x0, yy0, cw, ch, (c, x, yy) => { const fb = G.frameThick ? G.frameThick(Math.round(cw)) : 3, room = cw - fb * 2 - 4; let fs = 8; c.font = `700 ${fs}px ${G.FONT_H}`;
        while (fs > 5.5 && c.measureText(txt).width + 6 > room) { fs -= 0.5; c.font = `700 ${fs}px ${G.FONT_H}`; }
        const tw = Math.min(room, Math.ceil(c.measureText(txt).width) + 6), ty = yy + fb + 1.5; c.fillStyle = 'rgba(14,8,16,0.92)'; c.fillRect(Math.round(x + cw / 2 - tw / 2), ty, tw, 11); G.txt(c, txt, x + cw / 2, ty + 5.5, col, fs, 'center', false, true); });
      const soldOut = (x, y, cw = L.cw, ch = L.ch) => { c.fillStyle = 'rgba(10,6,8,0.35)'; c.fillRect(x, y, cw, ch); c.strokeStyle = 'rgba(255,240,200,0.3)'; c.setLineDash([3, 3]); c.strokeRect(x + 0.5, y + 0.5, cw, ch); c.setLineDash([]); G.txt(c, 'SOLD', x + cw / 2, y + ch / 2, '#d8c8b0', 12, 'center', true, true); };
      const shadow = (x, y, cw = L.cw, ch = L.ch) => { c.fillStyle = 'rgba(0,0,0,0.32)'; c.fillRect(x + 3, y + ch - 1, cw - 6, 3); };
      const toggle = (on, pk) => () => { if (on) { pick = null; G.Sfx.play('cardSelect'); } else pk(); };
      // everything on the table is picked up just like the cards are: the same lift, tilt toward the pointer, shadow, sounds and white
      // edge when chosen (js/ui.js G.liftFx)
      const lay = (key, it, x, on, paint) => G.liftFx(c, key, x, y2, cw, ch, { sel: on, liftPx: lift2 }, G.itemPath(it, cw, ch), (c2, X, Y) => paint(c2, X, Y));
      const packUp = (p, x, on, o) => { const u = stuffed == null || bring && p === bring.p ? 1 : (stuffed - sh().packs.indexOf(p) * 0.12) / 0.95, go = u > 0 && u < 1, k = go ? 1 + (u < 0.36 ? 0.085 * Math.sin(Math.PI * u / 0.36) : u < 0.62 ? -0.018 * Math.sin(Math.PI * (u - 0.36) / 0.26) : 0) : 1; // (stuffed: it swells on its foot, and a +1 comes up out of it)
        if (go) { c.save(); c.translate(x + cw / 2, y2 + ch); c.scale(k, k); c.translate(-x - cw / 2, -y2 - ch); o = Object.assign({ at: k }, o); }
        G.liftFx(c, p, x, y2, cw, ch, { sel: on, liftPx: lift2 }, G.packPath(cw, ch), (c2, X, Y) => { if (on && o.jumbo) { c.save(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeRect(X + cw / 2 - 21, Y + Math.max(3, Math.round(ch * 0.045)) - 6, 42, 12); c.restore(); } /* (the white edge goes round its band as well) */ packFace(c, p, X, Y, cw, ch, t, Object.assign({ sel: on }, o)); });
        if (go) { c.restore(); const v = Math.min(1, u / 0.3), e = 1 - (1 - v) ** 3; c.globalAlpha = Math.min(1, u / 0.08, (1 - u) / 0.22); G.txt(c, '+1', x + cw / 2, y2 + ch * (0.62 - 0.2 * e), '#ffe08a', 24, 'center', true, true); c.globalAlpha = 1; } };
      // the shelf: the cards (elite: its 3-4 elite cards, centred)
      const cards = sh().slots.filter((o) => o.card), items = sh().slots.filter((o) => o.item);
      const front = L.gap1 < 7 ? cards.indexOf(pick) : -1, stand = (sl, i) => { // (front: five close together: the picked one is drawn last, or the next one would lie on its white edge)
        const x = rx1(i) + (gk && i < nail.n ? gk * (nail.was.col(i) + nail.was.cw1 / 2 - rx1(i) - cw1 / 2) : 0), y = L.y1c, T = turns[i], big = gk && i < nail.n ? 1 + gk * (nail.was.cw1 / cw1 - 1) : 1, w1 = cw1 * big, h1 = ch1 * big, xg = x + (cw1 - w1) / 2, yg = y + ch1 - h1, pic = gk && nail.pics[i]; // (in the glide: as large as it is just now, its foot on the board)
        if (T) { const a = T.ph === 'wait' ? 0 : T.ph === 'away' ? part(T.q / AWAY) : T.ph === 'back' ? 1 : 1 + part(T.q / HOME), front = a < 0.5 ? T.old.cv : a > 1.5 ? T.cv : null, back = a >= 0.5 && a <= 1.5, sx = Math.max(0.04, Math.abs(Math.cos(a * Math.PI))), sq = 1 + 0.07 * Math.abs(Math.sin(Math.PI * a));
          const cv = back ? G.backPic(sl.card.kind === 'spell' ? 'spell' : 'unit', cw1, ch1) : front, m = back ? 4 : AIR; if (T.old.sold && a < 1) soldOut(x, y, cw1, ch1); else if (cv) shadow(x, y, cw1, ch1);
          if (cv) { const sm0 = c.imageSmoothingEnabled; c.save(); c.imageSmoothingEnabled = sx < 1; c.translate(x + cw1 / 2, y + ch1 / 2); c.scale(sx, sq); c.drawImage(cv, -cw1 / 2 - m, -ch1 / 2 - m, cw1 + m * 2, ch1 + m * 2); c.restore(); c.imageSmoothingEnabled = sm0; }
          const pr = a < 1 ? T.old.price : sl.price; if (pr != null && !(a < 1 && T.old.sold)) ART.priceTag(c, x, plateY(L.y1), cw1, pr, s.money >= pr, y + ch1); return; }
        if (sl.sold) { soldOut(xg, yg, w1, h1); return; }
        const on = pick === sl, nm = nameOf(sl.card), pk = () => { pick = sl; G.Sfx.play('cardSelect'); picked(sl.price, nm); };
        // EVOLVES rides on the card itself, at the foot of its art, inside the frame (js/cards.js)
        const stt = RN.canAdd(sl.card), label = stt === 'merge' ? 'EVOLVES' : null, labelCol = '#7dff8a'; // (why it can't be bought is said when you try to: the words didn't fit a card. User, 29 and 30 Dec: "Mythics are unique doesn't have to appear on the card", "Remove the 'slots are full' text from cards themselves")
        shadow(xg, yg, w1, h1);
        if (pic) { const sm0 = c.imageSmoothingEnabled, ga = c.globalAlpha; c.imageSmoothingEnabled = true; pic.forEach(([cv, l], j) => { const k = w1 / l.cw1; c.globalAlpha = j ? ga * (1 - gk) : ga; c.drawImage(cv, xg - AIR * k, yg + h1 - (l.ch1 + AIR) * k, (l.cw1 + AIR * 2) * k, (l.ch1 + AIR * 2) * k); }); c.globalAlpha = ga; c.imageSmoothingEnabled = sm0; }
        else G.drawCardFx(c, sl.card, x, y, cw1, ch1, { time: t, sel: on, key: sl, liftPx: 8, label, labelCol });
        G.hit(x, y, cw1, ch1, { info: sl.card, click: toggle(on, pk) });
        plate(x, L.y1, sl.price, on, () => { pick = null; buyCard(sl); }, pk, cw1);
      };
      cards.forEach((sl, i) => { if (i !== front) stand(sl, i); }); if (front >= 0) stand(cards[front], front);
      // the table: relic + booster packs (elite: its two items and a note about them)
      let packsAt = []; const y2 = L.y2, col = L.col, plq = y2 - (L.y1 + ch + 29) >= 12;
      if (elite) {
        if (plq) ART.plaque(c, (col(0) + col(Math.max(0, items.length - 1)) + cw) / 2, y2 - 13, 'RARE GOODS');
        items.forEach((sl, i) => {
          const x = col(i), it = sl.item;
          if (sl.sold) { soldOut(x, y2); return; }
          const on = pick === sl, pk = () => { pick = sl; G.Sfx.play('cardSelect'); picked(sl.price, RN.itemInfo(it).name); };
          shadow(x, y2); lay(sl, it, x, on, (c2, X, Y) => { G.drawItem(c, it, X, Y, cw, ch, t, on);
            if (it.type === 'relic') G.relicName(c, G.RELICS[it.id].name, X, Y, cw, ch);
            else tag(X, Y, it.type === 'gem' ? G.gemInfo(it.rarity).name.toUpperCase() : 'MUSTER', it.type === 'gem' ? G.gemInfo(it.rarity).color : '#9ac8ff'); });
          G.hit(x, y2, cw, ch, { info: { item: it }, click: toggle(on, pk) });
          plate(x, y2, sl.price, on, () => { pick = null; buyItem(sl); }, pk);
        });
        // world 2 on: the elite booster packs (purple, jumbo, rare or better) at the right end of the table; the note fills any gap
        const eps = sh().packs || [], np = eps.length, pcol = (i) => col(L.n - np + i);
        if (np && plq) ART.plaque(c, (pcol(0) + pcol(np - 1) + cw) / 2, y2 - 13, 'ELITE PACKS');
        eps.forEach((p, i) => {
          const pn = (p.kind === 'spell' ? 3 : 4) + (RN.has('bigpacks') ? 1 : 0) + 2, x = Math.round(pcol(i));
          if (p.sold) { soldOut(x, y2); return; }
          const on = pick === p, pk = () => { pick = p; G.Sfx.play('cardSelect'); picked(p.price, ''); };
          shadow(x, y2); packUp(p, x, on, { jumbo: true, elite: true });
          const buy = () => { if (s.money < p.price) return deny('Not enough gold', 'broke'); if (keepOne()) return; pay(p.price); p.sold = true; s.snikDry = 0; RN.save(); G.onSell = null; G.go(G.PackScene(p.kind, RN.packCards(p.kind, true, 'elite'), { jumbo: true, elite: true, after: () => G.go(G.ShopScene({ special: true, back: 'pack' })) })); };
          G.hit(x, y2, cw, ch, { info: { pack: p, n: pn }, click: toggle(on, pk) });
          plate(x, y2, p.price, on, () => { pick = null; buy(); }, pk);
        });
        const nx = col(Math.min(L.n - 1, Math.max(2, items.length))), nend = np ? pcol(0) - 6 : col(L.n - 1) + cw; if (nx + 40 < nend) ART.note(c, nx + 3, y2 + 6, nend - nx - 6, ch - 9, 'Gems evolve a card. Relics last all run. The Horn: +1 team size.');
      } else {
        const np = sh().packs.length, room = (i) => { if (!bring) return 1; const u = (bring.q - bring.T.rise + 0.1 - i * 0.07) / 0.6; return u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u); }, /* (the others make room for the one he brings) */
          packX = (i) => { const x = packCol(L, i, np), k = room(i); return k < 1 && sh().packs[i] !== bring.p ? x + (packCol(L, i, np - 1) - x) * (1 - k) : x; }, gone = bring && bring.q < bring.T.set ? bring.p : null; // (gone: its place is still empty)
        packsAt = sh().packs.map((p, i) => (p.sold || p === gone ? null : Math.round(packX(i)))).filter((v) => v != null); // (for js/guide.js)
        const signs = () => { if (plq) { ART.plaque(c, col(0) + cw / 2, y2 - 13, 'RELIC'); if (np) { const k = room(0), a = (packCol(L, 0, np) + packCol(L, np - 1, np) + cw) / 2, b = k < 1 ? (packCol(L, 0, np - 1) + packCol(L, np - 2, np - 1) + cw) / 2 : a; ART.plaque(c, b + (a - b) * k, y2 - 13, 'BOOSTER PACKS'); } } }; signs();
        { const x = col(0), rid = sh().relic, rp = sh().relicPrice || RN.relicPrice(sh().relic) || 20;
          if (rid) {
            const r = G.RELICS[rid], on = pick === relicPick, pk = () => { pick = relicPick; G.Sfx.play('cardSelect'); picked(rp, r.name); };
            shadow(x, y2); lay(relicPick, { type: 'relic', id: r.id }, x, on, (c2, X, Y) => { G.drawRelic(c, r, X, Y, cw, ch, t, on); G.relicName(c, r.name, X, Y, cw, ch); });
            G.hit(x, y2, cw, ch, { info: { relic: rid }, click: toggle(on, pk) });
            plate(x, y2, rp, on, () => { pick = null; if (s.money < rp) return deny('Not enough gold', 'broke'); if (keepOne()) return; pay(rp); const was = layout(); s.relics.push(rid); sh().relic = null; if (RN.gotRelic) RN.gotRelic(rid); widen(was); G.Sfx.play('relic'); const nw = RN.brought; RN.brought = null; if (nw) startBring(nw); sold(nw ? 'wagon' : 'relic'); }, pk);
          } else soldOut(x, y2); }
        sh().packs.forEach((p, i) => {
          if (p === gone) return; const pn = (p.kind === 'relic' ? G.RELIC_PACK.n : p.kind === 'spell' ? 3 : 4) + (RN.has('bigpacks') ? 1 : 0) + (p.jumbo ? 2 : 0), xf = packX(i), x = Math.round(xf), off = bring ? Math.round((xf - x) * G.S) / G.S : 0, fresh = bring && bring.p === p ? FE.settle(bring.T, bring.q, cw / 2) : null; // (off: on its way it goes by the screen's own pixels)
          if (off) { c.save(); c.translate(off, 0); } if (p.sold) { soldOut(x, y2); if (off) c.restore(); return; }
          const on = pick === p, pk = () => { pick = p; G.Sfx.play('cardSelect'); picked(p.price, ''); };
          if (fresh && !on && fresh.tag < 1) { c.save(); c.beginPath(); c.rect(x - 9, y2 + ch, cw + 18, 40); c.clip(); c.translate(0, Math.round((fresh.tag - 1) * 24)); ART.priceTag(c, x, plateY(y2), cw, p.price, s.money >= p.price, y2 + ch); c.restore(); } // (its tag drops out from under it)
          shadow(x, y2); if (fresh && Math.abs(fresh.a) > 0.002) { c.save(); c.translate(x + cw / 2, y2 + ch / 2 + fresh.dy); c.rotate(fresh.a); c.translate(-x - cw / 2, -y2 - ch / 2); packUp(p, x, on, { jumbo: p.jumbo }); c.restore(); } else packUp(p, x, on, { jumbo: p.jumbo });
          const buy = () => { if (s.money < p.price) return; if (keepOne()) return; pay(p.price); p.sold = true; s.snikDry = 0; RN.save(); G.onSell = null; G.go(G.PackScene(p.kind, RN.packCards(p.kind, p.jumbo), { jumbo: p.jumbo, after: () => G.go(G.ShopScene({ back: 'pack' })) })); };
          G.hit(x, y2, cw, ch, { info: { pack: p, n: pn }, click: toggle(on, pk) });
          if (!(fresh && !on && fresh.tag < 1)) plate(x, y2, p.price, on, () => { pick = null; buy(); }, pk); if (off) c.restore();
        }); if (bq && !gone) FE.draw(c, bq, 'top', t, ox, oy, sc, st, P, bg); if (pick) signs(); // (over the picked thing's white edge)
      }
      if (!elite && G.scene === me && G.Guide && G.Guide.on()) { const q = cards.findIndex((o) => !o.sold && o.card.kind === 'spell'), hk = G.handK(), hs = s.hand.concat(s.spells).map((o) => o._hx).filter((v) => v != null); G.Guide.at('shop', { cards: [rx1(0) - 4, L.y1c - 4, rx1(cards.length - 1) + cw1 - rx1(0) + 8, ch1 + 8], spell: q >= 0 ? [rx1(q), L.y1c, cw1, ch1] : null, relic: sh().relic ? [col(0), y2, cw, ch] : null, packs: packsAt.length ? [Math.min(...packsAt), y2, Math.max(...packsAt) + cw - Math.min(...packsAt), ch] : null, held: hs.length, hand: hs.length ? [Math.min(...hs), G.handTop() + G.handPad(), Math.max(...hs) - Math.min(...hs) + G.HAND_W * hk, G.HAND_H * hk] : null }); } // (js/guide.js)
      // ---- Snik's speech bubble over his head ----
      if (talking) { const dur = talk.text.length / CPS + (talk.cat === 'wagon' ? 0.7 : 2.6), by9 = bq ? Math.round(Math.max(-8, Math.min(12, FE.F.y)) * sc * G.S) / G.S : 0; /* (it goes down and up with him, a little way) */ if (by9) { c.save(); c.translate(0, by9); } ART.bubble(c, L, talk.text, Math.floor(talk.age * CPS), Math.min(1, (dur - talk.age) / 0.3, talk.age / 0.08), ox - 2 * sc + sx9, oy - 58 * sc - 3); if (by9) c.restore(); }
      G.drawHandStrip(c, t, 282 + EY);
    },
  };
  { let n = 0; const warm = () => { if (G.scene !== me || G.fade) { if (n++ < 40) setTimeout(warm, 700); return; } if (G.warmPacks) G.warmPacks(sh().packs.filter((p) => !p.sold).map((p) => ({ kind: p.kind, jumbo: p.jumbo || elite, elite })));
    if (!elite && sh().relic === 'plank' && G.warmFrames) { const { cw1: w, ch1: h } = layout(5); if (w !== layout().cw1) for (const k of ['unit', 'spell']) G.warmFrames(G.cardFrames(k, w, h, ['common', 'uncommon', 'rare', 'epic', 'legendary'])); } /* (the borders of five smaller cards, before the plank is bought) */ }; setTimeout(warm, 900); } // (what opening one of these packs will show is painted meanwhile, js/ui.js)
  return me;
};
// a relic's name at the foot of its card: in the size of the unit names beside it, one line or two, always inside the frame
G.relicFoot = (h) => Math.max(21, h * 0.22); // (what the name takes of the card)
G.relicName = (c, name, x, y, w, h, col = '#fff2c8') => { const fb = G.frameThick ? G.frameThick(Math.round(w)) : 3, zone = G.relicFoot(h), a = G.pixScale(c) / (G.liftSc || 1), px = Math.max(1, Math.min(G.cardNamePx(c, Math.round(w)), Math.floor((zone - 1.5) * a / 18 + 0.15))); G.pixBlock(c, name === 'Quartermaster' && (G.pixSlim(name) + 1) * px / a > w - fb * 2 - 1 ? 'Quarter- master' : name, x + w / 2, y + h - fb - zone / 2 - 0.5, col, px, w - fb * 2 - 1); }; // (as large as the unit names; two lines never leave the zone)
// the mark of a relic: a band of eight old runes that turns slowly, q units to a pixel. A lesser relic's is silver and only half its
// runes are awake, a relic's is gold, a greater one's red with every rune lit, one after another flaring up. (Painted once per grade and size: a band, and the runes; R0: how many pixels from the middle to the runes)
G.runeRing = (() => {
  const PAL = { lesser: ['#eef4fb', '#b8c6d8', '#3c475c'], relic: ['#fff2b0', '#ffd048', '#6e4410'], greater: ['#ffe2b4', '#ff8a4a', '#6a1420'] }, kept = {};
  if (G.Mem) G.Mem.addGone(() => { for (const k in kept) delete kept[k]; });
  const RUNES = ['101111100100111', '010101010010111', '110011110011110', '101010111010101', '111001010100111', '010111010101101', '100110101110100', '111010010101101'];
  const cv = (w, h, f) => { const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d'); if (g) f(g); return k; };
  const make = (grade, R0) => { const N = R0 * 2 + 8, [L, M, K] = PAL[grade], band = cv(N, N, (g) => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = Math.hypot(i + 0.5 - N / 2, j + 0.5 - N / 2); let col = M, al = 0; if (d < R0 - 4) al = 0.1 + 0.14 * (1 - d / (R0 - 4)); else if (d < R0 - 3) al = 0.9; else if (d < R0 + 3) { col = K; al = 0.62; } else if (d < R0 + 4) { col = grade === 'greater' ? L : M; al = 0.9; } if (al) { g.globalAlpha = al; g.fillStyle = col; g.fillRect(i, j, 1, 1); } } });
    const rune = (col) => RUNES.map((b) => cv(3, 5, (g) => { g.fillStyle = col; [...b].forEach((v, i) => { if (v === '1') g.fillRect(i % 3, (i / 3) | 0, 1, 1); }); })); return { band, lit: rune(L), dim: rune(M), white: grade === 'greater' ? rune('#ffffff') : null }; };
  return (c, x, y, q, grade, t, R0 = 18) => { const N = R0 * 2 + 8, id = grade + R0, S = kept[id] || (kept[id] = make(grade, R0)), al = c.globalAlpha; c.drawImage(S.band, x - N / 2 * q, y - N / 2 * q, N * q, N * q);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + t * 0.12 + 0.2, X = Math.round(Math.cos(a) * R0 - 1.5), Y = Math.round(Math.sin(a) * R0 - 2.5), wake = grade !== 'lesser' || k % 2 === 0; c.globalAlpha = al * (wake ? 1 : 0.4); const flare = S.white && ((t * 1.6) | 0) % 8 === k; c.drawImage((flare ? S.white : wake ? S.lit : S.dim)[k], x + X * q, y + Y * q, 3 * q, 5 * q); }
    c.globalAlpha = al; };
})();
// how far a relic's picture sits off the middle of its own square, in sixteenths of it (measured once: between the middle of its outline box
// and its centre of weight, so neither a loose spark nor a heavy foot pulls it over): it hangs in the very middle of its ring
G.iconOff = (() => { const kept = {}; return (name) => { if (kept[name]) return kept[name]; let r = [0, 0]; try { const cv = G.icons[name], W = cv.width, H = cv.height, k = document.createElement('canvas'); k.width = W; k.height = H; const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(cv, 0, 0); const d = g.getImageData(0, 0, W, H).data; let a = W, b = -1, e = H, f = -1, sx = 0, sy = 0, n = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (d[(j * W + i) * 4 + 3] > 100) { a = Math.min(a, i); b = Math.max(b, i); e = Math.min(e, j); f = Math.max(f, j); sx += i + 0.5; sy += j + 0.5; n++; }
  if (n) r = [((a + b + 1) * 0.325 + (sx / n) * 0.35) * 16 / W - 8, ((e + f + 1) * 0.325 + (sy / n) * 0.35) * 16 / H - 8]; } catch (e) { /* a picture that can't be read stays where it is */ } return (kept[name] = r); }; })();
// silver frame: a lesser relic; gold; red gold with a crown and stones: a greater one. -> [whose frame, its options] (js/cards.js drawFrame)
G.relicFrame = (r) => { const gr = G.relicGrade ? G.relicGrade(r.id) : { frame: 'legendary' }; return [gr.frame, r.grade === 'greater' ? {} : { gem: false, plain: true }]; };
// What is inside the frame (its ring of runes, its picture; a horn, a scroll, a gem: js/ui.js drawItem) keeps its size to the last pixel however the relic is lifted, tilted or held: it is laid down as it lies at rest, and that picture is lifted as a whole (user, 28 Dec: "Ensure that
// relic art size proportions dont change upon highlight / click and hold"; it used to pick its whole screen pixels anew for the larger size). sel: chosen, with a card's white edge
let restCv = null;
G.atRest = (c, x, y, w, h, inner) => { const M = c.getTransform(); if (!(w >= 40 && (Math.abs((G.liftSc || 1) - 1) > 1e-4 || Math.abs(M.b) > 1e-4 || Math.abs(M.a - M.d) > 1e-4))) return inner(c, x, y);
  const a0 = (Math.hypot(M.a, M.b) || 1) / (G.liftSc || 1), W = Math.max(1, Math.round(w * a0)), H = Math.max(1, Math.round(h * a0)); if (!restCv) restCv = document.createElement('canvas'); if (restCv.width !== W || restCv.height !== H) { restCv.width = W; restCv.height = H; }
  const g = restCv.getContext('2d'), sc = G.liftSc; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H); g.setTransform(W / w, 0, 0, H / h, 0, 0); G.liftSc = 1; try { inner(g, 0, 0); } finally { G.liftSc = sc; } const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = true; c.drawImage(restCv, x, y, w, h); c.imageSmoothingEnabled = sm; };
G.drawRelic = (c, r, x, y, w, h, t, sel) => {
  const fb = G.drawFrame ? G.frameThick(Math.round(w)) : 3; // a carved gold frame (js/cards.js)
  if (!G.drawFrame) { c.fillStyle = '#140c10'; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = '#c8a040'; c.fillRect(x, y, w, h); }
  // (light graphics: the ring and the picture in it as large as full ones show them, and drawn in all the screen's pixels beneath the game's own canvas, as the packs are: js/cards.js G.fine. User, 1 Jan: "Ensure relic proportions are the same on light graphics as they currently are on full graphics")
  const inner = (c, x, y) => {
  const gr = c.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, w); gr.addColorStop(0, '#4a3a5a'); gr.addColorStop(1, '#1a1220'); c.fillStyle = gr; c.fillRect(x + fb, y + fb, w - fb * 2, h - fb * 2);
  const big = r.grade === 'greater';
  // what tells a relic: a ring of old runes turns round it (js/scenes.js G.runeRing), centred in what its name leaves free (a square tile has no name)
  const foot = y + h - fb - (h > w * 1.2 ? G.relicFoot(h) : 2), top = y + fb + (big ? 1.5 : 0), m = c.getTransform(), a = (Math.hypot(m.a, m.b) || 1) * (G.TXTQ || 1), snap = (v) => Math.max(1, Math.floor(v * a + 0.02)) / a, sm = c.imageSmoothingEnabled, cx = x + w / 2, cy = (top + foot) / 2; c.imageSmoothingEnabled = false;
  const io = G.iconOff(r.icon);
  if (w >= 40) { const free = Math.min(w - fb * 2 - Math.max(5, w * 0.075), foot - top - Math.max(3, w * 0.04)), q = snap(free / 44), R0 = Math.max(14, Math.min(26, Math.floor(free / q / 2) - 4)), s = snap(q * (R0 - 4) * 1.92 / 16), grade = big ? 'greater' : r.grade === 'lesser' ? 'lesser' : 'relic'; G.runeRing(c, cx, cy, q, grade, t || 0, R0); c.drawImage(G.icons[r.icon], cx - (8 + io[0]) * s, cy - (8 + io[1]) * s + Math.sin((t || 0) * 2) * q * 0.7, 16 * s, 16 * s); }
  else { const s = snap((w - fb * 2) / 16); c.drawImage(G.icons[r.icon], cx - (8 + io[0]) * s, cy - (8 + io[1]) * s + Math.sin((t || 0) * 2), 16 * s, 16 * s); }
  c.imageSmoothingEnabled = sm; };
  const [fr, fo] = G.drawFrame ? G.relicFrame(r) : ['legendary', {}];
  if (sel && G.framePath) { c.save(); c.translate(Math.round(x), Math.round(y)); c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke(G.framePath(fr, w, h, fo)); c.restore(); }
  let fine = false; if (G.LOW && G.fine && c === G.ctx) { const P = new Path2D(), lift = G.liftSc; P.rect(x + fb, y + fb, w - fb * 2, h - fb * 2); fine = G.fine(c, P, [x, y, w, h], (g) => { const l0 = G.liftSc; G.liftSc = lift; try { G.atRest(g, x, y, w, h, inner); } finally { G.liftSc = l0; } }); } if (!fine) G.atRest(c, x, y, w, h, inner);
  if (G.drawFrame) G.drawFrame(c, fr, x, y, w, h, fo); // (a greater relic's: red gold, crowned, with stones)
};

// ===== a unit's small picture, as the battle stats show it =====
// G.unitPic(id, tier, px): px x px screen pixels, cut from the very picture it stands in on the field, half turned to you: its face, and as much of it round that as there is room for. Every pixel of the sprite is a whole number of screen pixels; only the giants, whose head alone
// is larger than the picture, are drawn smaller, softly. (User, 30 Dec: "Rework the mini sprites in the battle stats of all units, good and bad, to look like more accurate representation of the unit": until then 16 x 16 picked out of the side view at odd steps, which bent every face)
(() => {
  const PICS = new Map();
  // all: machines, riders on their mounts and spiders are told by the whole of them, not by a face. side: how many of the sprite's pixels have to be in it at least; v: the way it is turned; dx, dy: moved by so much of its side
  const OWN = {}; for (const [side, ids] of [[42, 'worg_riders goblin_cannon boar_riders hound_rider giant_spiders spiderling'], [50, 'drake_rider elf_outrider goblin_gyrocopter goblin_stomper'], [60, 'wyvern_rider goblin_mech'], [78, 'war_elephant goblin_blimp kraken_tentacle kraken_tentacle_styx'], [120, 'spider_queen']]) for (const id of ids.split(' ')) OWN[id] = { side, all: 1 };
  Object.assign(OWN, { undefeated: { v: 's' }, glabrezu: { side: 40, v: 's' }, horned_devil: { side: 34, v: 's' }, gorehowler: { side: 34 } });
  const box = (f) => { const w = f.c.width, h = f.c.height, t = document.createElement('canvas'); t.width = w; t.height = h; const q = t.getContext('2d', { willReadFrequently: true }); q.drawImage(f.c, 0, 0); const d = q.getImageData(0, 0, w, h).data; /* (read from a copy: the sprite itself stays where it is quick to draw) */ let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, y0, x1 + 1, y1 + 1]; };
  G.unitPic = (id, tier, px) => { const k = id + '|' + tier + '|' + px; if (PICS.has(k)) return PICS.get(k); let cv = null;
    try { const d = G.UNITS[id], o = OWN[id] || {}, e = G.Eight.frame(d.sprite, tier || 1, o.v || 'se', { unarmed: false, idle: 1, ii: 0, in: 24 }), f = e && e.c && e.c.width ? e : G.Art.sprite(d.sprite, tier || 1).walk[0], [x0, y0, x1, y1] = box(f), bw = x1 - x0, bh = y1 - y0, fc = f.face && f.face.r && !o.all ? f.face : { x: (x0 + x1) / 2, y: y0 + bh * (o.all ? 0.46 : 0.35), r: Math.max(4, bh * 0.18) };
      const n = px - 2, need = Math.min(Math.max(bw, bh), Math.max(n >= 40 ? 18 : 16, o.side || fc.r * 3.1)), z = n / need >= 1 ? Math.floor(n / need) : n / need, side = n / z; // (z: screen pixels to one of its own)
      const fit = (a0, a1, c0, at) => { const w = a1 - a0; if (w <= side) return a0 - (side - w) / 2; return Math.max(a0 - 0.5 / z, Math.min(a1 - side + 0.5 / z, c0 - side * at)); };
      let X = fit(x0, x1, fc.x + (o.dx || 0) * side, 0.54), Y = bh <= side ? y1 - side + 0.5 : fit(y0, y1, fc.y + (o.dy || 0) * side, 0.46); X = Math.round(X); Y = Math.round(Y);
      cv = document.createElement('canvas'); cv.width = cv.height = px; const g = cv.getContext('2d'), bg = g.createLinearGradient(0, 0, 0, px); bg.addColorStop(0, '#4a4358'); bg.addColorStop(1, '#2c2636'); g.fillStyle = '#0c080e'; g.fillRect(0, 0, px, px); g.fillStyle = bg; g.fillRect(1, 1, n, n);
      g.beginPath(); g.rect(1, 1, n, n); g.clip(); const S = z >= 1 ? 1 : 0; g.imageSmoothingEnabled = !S; if (!S) g.imageSmoothingQuality = 'high'; g.drawImage(f.c, 1 - X * z, 1 - Y * z, f.c.width * z, f.c.height * z);
    } catch (e) { cv = null; } PICS.set(k, cv); if (PICS.size > 400) PICS.delete(PICS.keys().next().value); return cv; }; G.unitPic.has = (id, tier, px) => PICS.has(id + '|' + tier + '|' + px);
})();
