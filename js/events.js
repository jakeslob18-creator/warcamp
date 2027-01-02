// ===== WARCAMP — '?' node events (v0.9.13) =====
// G.EVENTS is the registry of things that can happen at a '?' node: { id, name, weight, kind: 'good'|'bad'|'risky',
// minStage, ok?() (may it appear now), scene() (returns the scene to G.go to) }. Other files can add to it with
// G.addEvent(entry) (same id replaces). RN.pickEvent() rolls one (never the same event twice in a row);
// G.startEvent(id?) picks one (or the named one) and goes to its scene. The original supply cache is the 'cache' event.
// Events that change the NEXT battle set RN.s.nextBattle = { atkMul, armorAdd, hpFrac, why }: it applies to the first
// battle fought after it was set (a battle that restarts on resume gets it again) and is dropped after that battle.
(() => {
  const RN = G.Run;
  const rnd = () => Math.random(), pick = (a) => a[(rnd() * a.length) | 0];

  // ---------- registry ----------
  G.EVENTS = G.EVENTS || [];
  G.addEvent = (e) => { const i = G.EVENTS.findIndex((q) => q.id === e.id); if (i >= 0) G.EVENTS[i] = e; else G.EVENTS.push(e); };
  // the one event every '?' turns out to be, for trying it out; null: all of them, each with its own chance again (user, 28 Dec: "I want every ? Node to be this event temporarily, so that I can test it. Keep all others in the
  // game, but make them show up 0% of the time until we want to set everything back to its normal chances")
  G.ONLY_EVENT = null; // (set back 28 Dec: "Go ahead and add the other random events back")
  RN.pickEvent = () => {
    const only = G.ONLY_EVENT && G.EVENTS.find((e) => e.id === G.ONLY_EVENT); if (only) return only;
    const st = RN.s.stage || 0;
    let l = G.EVENTS.filter((e) => (e.minStage || 0) <= st && (!e.ok || e.ok()) && e.id !== RN.s.lastEvent);
    if (!l.length) l = G.EVENTS.filter((e) => !e.ok || e.ok());
    let x = rnd() * l.reduce((a, e) => a + (e.weight || 1), 0);
    for (const e of l) { x -= e.weight || 1; if (x <= 0) { RN.s.lastEvent = e.id; return e; } }
    return l[0];
  };
  // keep: the state a scene had when the player left the game in the middle of it (its mark().st, js/resume.js)
  G.startEvent = (id, keep) => { const e = (id && G.EVENTS.find((q) => q.id === id)) || RN.pickEvent(); RN.s.lastEvent = e.id; RN.save();
    const sc = e.scene(keep), st = sc.evState; if (st && !sc.mark) sc.mark = () => ({ k: 'event', id: e.id, st: st() }); G.go(sc); return e; };
  // cards inside a kept state: one that is in your hand must be that very card again, not a copy
  const revive = (o) => { if (!o || typeof o !== 'object') return o; const mine = o.uid != null && RN.s.hand.concat(RN.s.spells).find((c) => c.uid === o.uid && c.id === o.id); if (mine) return mine; const out = Array.isArray(o) ? [] : {}; for (const k in o) out[k] = revive(o[k]); return out; };

  // ---------- next-battle boons and curses (consumed by the first battle fought after they were set) ----------
  G.nextBoon = () => { const nb = RN.s && RN.s.started && RN.s.nextBattle; return nb && (!nb.node || nb.node === (RN.s.inBattle || RN.s.node)) ? nb : null; }; // (the one the coming battle will be fought with: its numbers show before the fight, js/ui.js G.liveStats)
  G.onBattleStart = (B) => {
    const nb = RN.s && RN.s.nextBattle; if (!nb || !RN.s.started) return;
    if (!B.ofRun) return; // only a battle of the run itself (js/scenes.js marks it): never the sandbox, the encyclopedia's sparring or a test field, and those don't use it up either
    const here = RN.s.inBattle || RN.s.node;
    if (nb.node && nb.node !== here) { RN.s.nextBattle = null; RN.save(); return; } // it was used up by an earlier battle
    nb.node = here; RN.save();
    for (const u of B.units) if (u.team === 0) {
      if (nb.atkMul) { u.atk *= nb.atkMul; u.atkMul0 *= nb.atkMul; } // (atkMul0: kept when it changes its shape or loses its mount)
      if (nb.armorAdd) u.armor = Math.max(0, Math.min(90, u.armor + nb.armorAdd)); // (never below nothing: Sister Marrow's curse takes armor away)
      if (nb.hpFrac) u.hp = Math.max(1, Math.round(u.maxhp * nb.hpFrac));
    }
    if (B.FX && nb.why) { const u = B.units.find((q) => q.team === 0); if (u) B.FX.text(u.x, u.y - 30, nb.why, nb.hpFrac || nb.atkMul < 1 ? '#c890ff' : '#9affb0', 1.2); }
  };

  // ---------- low-res pixel canvases for the illustrations (drawn every frame at native size, scaled up crisply) ----------
  const lows = new Map();
  const low = (key, w, h) => { let e = lows.get(key); if (!e) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; e = { cv, g: cv.getContext('2d'), w, h }; lows.set(key, e); } e.g.clearRect(0, 0, w, h); return e; };
  const blit = (c, e, x, y, s) => { c.save(); c.imageSmoothingEnabled = false; c.drawImage(e.cv, Math.round(x), Math.round(y), e.w * s, e.h * s); c.restore(); };
  const rect = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const px = (g, x, y, col) => rect(g, x, y, 1, 1, col);
  const ell = (g, cx, cy, rx, ry, col) => { g.fillStyle = col; for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.0001)))); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } };
  const line = (g, x0, y0, x1, y1, col) => { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; g.fillStyle = col;
    for (let i = 0; i < 400; i++) { g.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } };
  const poly = (g, pts, col) => { // scanline fill: crisp, no soft edges
    let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    g.fillStyle = col;
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) { const yc = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
      xs.sort((p, q) => p - q); for (let i = 0; i + 1 < xs.length; i += 2) { const xa = Math.round(xs[i]), xb = Math.round(xs[i + 1]); if (xb > xa) g.fillRect(xa, y, xb - xa, 1); } } };
  const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  // shared backdrops (100 x 64 low-res frame)
  const sky = (g, w, h, cols, hz) => { const n = cols.length; for (let i = 0; i < n; i++) rect(g, 0, Math.floor((hz * i) / n), w, Math.ceil(hz / n) + 1, cols[i]); };
  const stars = (g, w, hz, t, n = 18) => { for (let i = 0; i < n; i++) { const x = Math.floor(hash(i) * w), y = Math.floor(-16 + hash(i + 50) * (hz * 0.7 + 16)), tw = Math.sin(t * 2 + i * 1.7) > 0.3; if (tw) px(g, x, y, i % 3 ? '#e8e0ff' : '#fff6c0'); } };
  const pines = (g, w, base, col, seed, n = 9) => { for (let i = 0; i < n; i++) { const x = Math.floor(hash(seed + i) * w), hh = 8 + Math.floor(hash(seed + i + 9) * 10); poly(g, [[x, base - hh], [x + 4, base], [x - 4, base]], col); } rect(g, 0, base, w, 2, col); };
  const ground = (g, w, h, y, col, col2) => { rect(g, 0, y, w, h - y, col); for (let i = 0; i < 18; i++) { const x = Math.floor(hash(i + 200) * w), yy = y + 2 + Math.floor(hash(i + 300) * (h - y - 3)); px(g, x, yy, col2); px(g, x + 1, yy - 1, col2); } };
  const fire = (g, cx, by, t, s = 1) => { // campfire: stones, logs, layered flickering flames, rising sparks
    for (let i = -2; i <= 2; i++) ell(g, cx + i * 3 * s, by + 1, 1.5 * s, 1, i % 2 ? '#6a6670' : '#84808a');
    line(g, cx - 5 * s, by, cx + 4 * s, by - 2 * s, '#5a3a22'); line(g, cx - 4 * s, by - 2 * s, cx + 5 * s, by, '#6a4428');
    for (let x = -4 * s; x <= 4 * s; x++) {
      const k = 1 - Math.abs(x) / (4.5 * s), hh = Math.max(1, (7 * s * k + Math.sin(t * 13 + x * 1.9) * 1.6 + Math.sin(t * 7.3 + x * 0.7) * 1.2) | 0);
      rect(g, cx + x, by - 1 - hh, 1, hh, '#d8401a'); if (hh > 2) rect(g, cx + x, by - 1 - hh + 2, 1, hh - 2, '#ff8a1a'); if (hh > 4 && Math.abs(x) < 3 * s) rect(g, cx + x, by - 1 - hh + 4, 1, hh - 4, '#ffd84a');
    }
    for (let i = 0; i < 6; i++) { const ph = (t * 0.7 + i * 0.173) % 1, x = cx + Math.sin(i * 2.3 + t * 2.1) * 3 * ph * s, y = by - 6 * s - ph * 22; if (ph < 0.85) px(g, x, y, ph < 0.4 ? '#ffd84a' : '#ff8a3a'); }
  };
  const glow = (c, x, y, r, col, a) => { const gr = c.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0)); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); };

  // ---------- the shared event layout: title, framed illustration (left), a speech panel and choices (right) ----------
  const S = 3, AW = 100, AH = 80, OY = AH - 64; // art frame: 100 x 80 low-res pixels shown 3x; scenes are drawn in a 100 x 64 box at its bottom
  // start an illustration: fill the extra headroom with the sky's top colour, then shift so scenes draw in 100 x 64 coordinates
  const art = (key, top) => { const e = low(key, AW, AH); e.g.setTransform(1, 0, 0, 1, 0, 0); rect(e.g, 0, 0, AW, AH, top); e.g.setTransform(1, 0, 0, 1, 0, OY); return e; };
  const clipArt = (c, L, fn) => { c.save(); c.beginPath(); c.rect(L.ax, L.ay, AW * S, L.ah * S); c.clip(); fn(); c.restore(); };
  // compact: the art shows only its 100 x 64 scene (no sky headroom), leaving room for the hand row at the bottom
  const frame = (c, title, col, compact) => {
    G.txt(c, title, G.W / 2, 22, col || '#ffd23a', 18, 'center', true, true);
    const ah = compact ? 64 : AH, ax = Math.round(G.W / 2 - AW * S - 8), ay = 38;
    G.panel(c, ax - 5, ay - 5, AW * S + 10, ah * S + 10, '#140c10', '#0a0608', '#5a4a3a');
    const px0 = Math.round(G.W / 2 + 6), pw = Math.min(310, G.W - px0 - 12);
    G.panel(c, px0, ay - 5, pw, ah * S + 10, '#241a2c', '#120a16');
    return { ax, ay, ah, oy: compact ? 0 : OY, px: px0 + 12, pw: pw - 24, py: ay + 12, bx: px0, bw: pw };
  };
  const blitArt = (c, e, L) => { c.save(); c.imageSmoothingEnabled = false; c.drawImage(e.cv, 0, AH - L.ah, AW, L.ah, L.ax, L.ay, AW * S, L.ah * S); c.restore(); };
  // the words of a scene, all in the size of the game's other sentences (js/pixfont.js G.bodyPx). L.side: room kept free on the left for a card; L.keep: room kept free under them
  const say = (c, L, who, text, col) => { let y = L.py; if (who) { G.txt(c, who, L.px, y, '#ffd23a', G.fitPx(c, who, L.pw, G.bodyPx('head'), true, 11), 'left', true, true); y += 20; } const sd = L.side || 0; return G.prose(c, text, L.px + sd, y, L.pw - sd, { col, h: L.ay + L.ah * S - 40 - y - (L.keep || 0) }); };
  // up to three choices along the bottom of the speech panel
  const choices = (c, L, list) => {
    const n = list.length, gap = 6, bw = Math.floor((L.bw - 24 - gap * (n - 1)) / Math.max(1, n)), y = L.ay + L.ah * S - 34;
    list.forEach((b, i) => G.button(c, b.label, L.bx + 12 + i * (bw + gap), y, bw, 28, b.col || '#3d8b4a', b.fn, { disabled: b.disabled, size: b.size || (b.label.length > 13 ? 10 : 12) }));
  };
  const onward = (c, L, label = 'Onward') => choices(c, L, [{ label, col: '#3d8b4a', fn: () => G.go(G.MapScene()) }]);
  const bg = (c, top, bot) => { const gr = c.createLinearGradient(0, 0, 0, G.H); gr.addColorStop(0, top); gr.addColorStop(1, bot); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H); };
  const relicIcon = (c, id, x, y, s = 24) => { const r = G.RELICS[id]; if (r && G.icons[r.icon]) c.drawImage(G.icons[r.icon], x, y, s, s); };
  const unowned = () => { const id = RN.pickRelic(); return id ? [id] : []; }; // (one relic you could find now, greater ones rarely)
  const mkScene = (o) => Object.assign({ noQuit: false, band: true, rests: 6, update(dt) { if (o.tick) o.tick(dt); }, draw(c, t) { bg(c, o.top || '#1a1024', o.bot || '#0a060c'); G.midBlock(c, () => o.body(c, t)); if (o.after) o.after(c, t); } }, o.extra || {});

  // =====================================================================================================================
  //  OLD GOBLIN'S COIN — a grey-bearded goblin by his campfire flips a coin. Money: you win or lose as much as you carry,
  //  at most $100 either way (user, 28 Dec: "Goblin coin flip maxes out at losing $100, and winning $100 rather than winning 50 and losing all"). Relics: win a relic from his sack, lose one of yours. Fair 50/50.
  // =====================================================================================================================
  // m: how he takes it once the coin has landed, as the words beside him say (user, 26 Dec: "give the old goblin that does coinflips a reaction depending on the flavor text after the flip"): { k, t: seconds since, icon }.
  //  hrmph: he has to pay: ears down, scowling past you, puffing, and shoves the purse over · grumble: the same, a relic held out to you at arm's length · empty: ears down, abashed, his sack turned inside out, a moth out of it
  //  cackle: head shaking with laughter, eye squeezed shut, mouth wide open, raking your coins in · grin: ears up, a wide toothless grin at your relic in his hand
  const drawGoblinCamp = (g, t, state, m) => { const k = m && m.k, glad = k === 'cackle' || k === 'grin', sore = k === 'hrmph' || k === 'grumble', abash = k === 'empty', up = m ? Math.min(1, m.t / 0.35) : 0, ed = Math.round((glad ? -3 : sore ? 4 : abash ? 5 : 0) * up);
    const W = G.EvFolk && G.EvFolk.goblin(g, t, state, m); if (W === true) return; const CL = W ? W.cloak : ['#4a3a2e', '#36281f', '#6a5540']; // (every other land has its own camp, World 2 and 3 somebody else at the fire: js/eventart_gob.js. W: his clothes for the weather)
    if (!W) { ell(g, 80, -6, 4, 4, '#efe6c8'); ell(g, 81, -7, 3, 3, '#f8f2dc'); px(g, 79, -5, '#d8ceb0'); // the moon over the camp
    sky(g, AW, 64, ['#1c1430', '#2a1a3e', '#43244a', '#6a3448', '#9a4a40', '#c46a3a'], 40); stars(g, AW, 40, t);
    pines(g, AW, 40, '#140e1c', 11, 12); ground(g, AW, 64, 41, '#2a2216', '#3a3020');
    // the lean-to: a tattered canvas roof on two poles
    line(g, 6, 54, 16, 22, '#4a3420'); line(g, 30, 54, 16, 22, '#4a3420');
    poly(g, [[3, 55], [16, 21], [33, 55]], '#7a6a4c'); poly(g, [[16, 21], [33, 55], [24, 55]], '#5e5038');
    rect(g, 9, 40, 4, 4, '#94805a'); rect(g, 20, 46, 3, 3, '#94805a'); line(g, 12, 33, 14, 36, '#2a2016'); poly(g, [[14, 55], [17, 48], [20, 55]], '#1a140e');
    // a pot on stones and a log seat
    ell(g, 28, 55, 3, 2, '#2a2a30'); rect(g, 25, 52, 6, 1, '#3c3c44'); for (let i = 0; i < 3; i++) { const ph = (t * 0.5 + i / 3) % 1; px(g, 27 + Math.sin(t + i * 2) * 1.5, 50 - ph * 8, ph < 0.6 ? '#8a8a96' : '#5a5a66'); }
    rect(g, 30, 58, 10, 3, '#5a3a22'); rect(g, 30, 58, 10, 1, '#7a5232'); ell(g, 30, 59, 1, 1, '#8a6a42');
    fire(g, 50, 56, t);
    // the old goblin on his log, hunched toward the fire
    rect(g, 58, 55, 30, 4, '#5a3a22'); rect(g, 58, 55, 30, 1, '#7a5232'); ell(g, 88, 57, 1, 2, '#8a6a42'); }
    const b = k === 'cackle' ? (Math.sin(m.t * 19) > 0 ? 1 : 0) - 1 : Math.sin(t * 1.6) > 0.6 ? 1 : 0, SK = '#8a9c62', SKD = '#64754a', SKL = '#a9b878', GR = ['#8c8c88', '#b4b4ae', '#d2d2ca', '#ecece4'];
    poly(g, [[59, 56], [63, 43 + b], [67, 39 + b], [78, 39 + b], [84, 45 + b], [87, 56]], CL[0]); poly(g, [[78, 39 + b], [84, 45 + b], [87, 56], [80, 56]], CL[1]); line(g, 63, 44 + b, 60, 55, CL[2]); if (W) W.coat(g, b); // cloak
    rect(g, 61, 54, 6, 2, '#2a1e16'); rect(g, 79, 54, 6, 2, '#241a13'); // his feet on the log's edge
    ell(g, 72, 33 + b, 9, 8, '#3e3024'); ell(g, 73, 33 + b, 8, 7, '#2c2119'); line(g, 65, 28 + b, 70, 25 + b, '#5e4a38'); // the hood, fallen back round his head
    poly(g, [[66, 32 + b], [55, 29 + b + ed], [58, 33 + b + ed], [65, 37 + b]], SK); poly(g, [[65, 33 + b], [58, 31 + b + ed], [64, 35 + b]], '#a8685a'); line(g, 56, 29 + b + ed, 65, 32 + b, SKL); // big ragged ears, a nick in one and a ring in the other
    if (!ed) px(g, 60, 30 + b, '#2a1a3e'); poly(g, [[78, 32 + b], [89, 30 + b + ed], [86, 34 + b + ed], [79, 37 + b]], SKD); poly(g, [[79, 33 + b], [86, 31 + b + ed], [80, 35 + b]], '#7e4c44'); px(g, 86, 34 + b + ed, '#ffd23a'); px(g, 86, 35 + b + ed, '#c89a1a');
    ell(g, 72, 33 + b, 7, 6, SK); ell(g, 70, 30 + b, 4, 2, SKL); poly(g, [[76, 28 + b], [79, 32 + b], [78, 38 + b], [75, 38 + b]], SKD); line(g, 69, 28 + b, 73, 28 + b, SKD); if (W) W.cap(g, b); // the old bald head, a wrinkle on its brow
    // two eyes: one gleams at you, the other was put out long ago: shut, with a scar from brow to cheek
    if (k === 'cackle') { rect(g, 65, 31 + b, 6, 4, SK); line(g, 65, 34 + b, 67, 32 + b, '#232b16'); line(g, 68, 32 + b, 70, 34 + b, '#232b16'); px(g, 64, 35 + b, SKD); px(g, 70, 35 + b, SKD); if (Math.sin(m.t * 5) > 0) px(g, 64, 36 + b, '#bfe4ff'); } // squeezed shut, a tear of laughter
    else { rect(g, 66, 32 + b, 4, 3, '#3c4629'); rect(g, 66, 32 + b, 4, 2, '#ffe27a'); const lx = sore ? 0 : abash ? (Math.sin(t * 2.2) > 0 ? 0 : 3) : k === 'grin' ? 3 : 1 + (Math.sin(t * 0.7) > 0.3 ? 1 : 0); rect(g, 66 + lx, (abash ? 33 : 32) + b, 1, abash ? 1 : 2, '#1a1410'); if (sore) rect(g, 66, 32 + b, 4, 1, SKD); if (k === 'grin') { rect(g, 66, 34 + b, 4, 1, SKL); px(g, 69, 32 + b, '#ffffff'); } if ((t * 0.31) % 1 > 0.97) rect(g, 66, 32 + b, 4, 2, SKD); }
    rect(g, 74, 32 + b, 4, 2, '#76884f'); rect(g, 74, 34 + b, 4, 1, '#232b16'); px(g, 73, 33 + b, '#232b16'); px(g, 78, 33 + b, '#232b16'); px(g, 74, 35 + b, '#3c4629'); px(g, 77, 35 + b, '#3c4629');
    for (const [x, y] of [[77, 28], [77, 29], [76, 30], [76, 31], [76, 32], [75, 33], [75, 34], [75, 35], [74, 36], [74, 37]]) px(g, x, y + b, '#d8a08e'); for (const [x, y] of [[78, 29], [75, 31], [77, 32], [74, 34], [76, 35]]) px(g, x, y + b, '#8e5248');
    if (sore) { line(g, 64, 29 + b, 70, 31 + b, GR[3]); line(g, 64, 30 + b, 68, 31 + b, GR[2]); line(g, 73, 31 + b, 77, 29 + b, GR[2]); px(g, 71, 30 + b, SKD); px(g, 72, 29 + b, SKD); } // knit
    else if (glad || abash) { const y = 28 + b; rect(g, 65, y + (abash ? 1 : 0), 4, 1, GR[3]); px(g, 64, y + (abash ? 2 : 1), GR[2]); px(g, 69, y + (abash ? 0 : 1), GR[2]); rect(g, 73, y + 1, 3, 1, GR[2]); rect(g, 78, y + 1, 2, 1, GR[1]); } // up
    else { rect(g, 65, 30 + b, 5, 1, GR[3]); px(g, 64, 31 + b, GR[2]); px(g, 70, 31 + b, GR[1]); rect(g, 73, 30 + b, 3, 1, GR[2]); rect(g, 78, 30 + b, 2, 1, GR[1]); } // bushy brows, one of them parted by the scar
    // a wizard's beard: grey, thick and wavy, down past his lap, stirring as he breathes
    const w = Math.sin(t * 1.1) * 0.8;
    poly(g, [[64, 38 + b], [79, 38 + b], [81, 43 + b], [79, 49], [76 + w, 54], [73 + w, 59], [70 + w, 55], [66, 50], [63, 44 + b]], GR[1]);
    poly(g, [[76, 39 + b], [79, 38 + b], [81, 43 + b], [79, 49], [76 + w, 54], [74 + w, 57], [76, 48]], GR[0]); // its shaded side
    for (const [x0, y0, x1, y1, c0] of [[65, 41 + b, 68, 50, GR[2]], [67, 41 + b, 70 + w, 54, GR[3]], [70, 42 + b, 72 + w, 57, GR[2]], [73, 42 + b, 73 + w, 54, GR[3]], [71, 45, 72 + w, 52, GR[0]], [68, 46, 70, 52, GR[0]], [77, 42 + b, 76, 50, GR[1]]]) line(g, x0, y0, x1, y1, c0);
    poly(g, [[71, 39 + b], [66, 39 + b], [62, 42 + b], [61, 45 + b], [66, 42 + b], [71, 41 + b], [77, 42 + b], [82, 45 + b], [81, 41 + b], [76, 39 + b]], GR[2]); line(g, 63, 42 + b, 69, 40 + b, GR[3]); line(g, 73, 40 + b, 79, 42 + b, GR[1]); if (W && W.tip) W.tip(g, t); // the drooping moustache over it
    // the long hooked nose, over the moustache
    poly(g, [[70, 32 + b], [73, 32 + b], [74, 37 + b], [73, 40 + b], [69, 41 + b], [67, 39 + b], [69, 37 + b]], '#4a5634'); poly(g, [[70, 32 + b], [72, 32 + b], [73, 37 + b], [72, 39 + b], [68, 39 + b], [69, 37 + b]], SK); line(g, 70, 33 + b, 69, 38 + b, SKL); px(g, 69, 40 + b, '#2c351d'); px(g, 71, 40 + b, '#2c351d');
    if (k === 'cackle') { const o = b < 0 ? 5 : 3; ell(g, 72, 44 + b, 5, o, '#2a0e12'); ell(g, 72, 44 + b + o - 2, 3, 1, '#a8423e'); rect(g, 74, 42 + b, 1, 2, '#e8dcb0'); line(g, 66, 41 + b, 69, 40 + b, GR[3]); line(g, 75, 40 + b, 79, 41 + b, GR[1]); } // wide open, with the one tooth left in it
    if (k === 'grin') { line(g, 64, 40 + b, 67, 43 + b, '#2a0e12'); rect(g, 67, 43 + b, 10, 2, '#2a0e12'); line(g, 77, 43 + b, 80, 40 + b, '#2a0e12'); rect(g, 68, 43 + b, 8, 1, '#c67a74'); px(g, 63, 39 + b, SKL); px(g, 81, 39 + b, SKL); } // from ear to ear, all gums
    if (sore) { line(g, 68, 44 + b, 71, 42 + b, '#2a1a16'); line(g, 71, 42 + b, 76, 44 + b, '#2a1a16'); }
    // pipe and smoke, from the corner of his mouth (laughing, he has let it drop; sore, he puffs like a chimney)
    if (k === 'cackle') { line(g, 61, 56, 67, 55, '#3a2414'); rect(g, 59, 54, 3, 3, '#4a2e18'); rect(g, 58, 56, 2, 1, '#ff8a3a'); }
    else { line(g, 65, 41 + b, 58, 43 + b, '#3a2414'); rect(g, 56, 41 + b, 3, 3, '#4a2e18'); rect(g, 56, 41 + b, 3, 1, Math.sin(t * (sore ? 9 : 3)) > 0 ? '#ff8a3a' : '#d8401a'); }
    if (sore) for (let i = 0; i < 4; i++) { const ph = (t * 0.8 + i * 0.25) % 1; if (ph < 0.92) ell(g, 57 - ph * 7 + Math.sin(t * 2 + i) * 1.5, 38 - ph * 24, ph > 0.4 ? 3 : 2, ph > 0.4 ? 2 : 1, ph < 0.5 ? '#aaa6b4' : '#6e6a7a'); }
    else if (k !== 'cackle') for (let i = 0; i < 4; i++) { const ph = (t * 0.35 + i * 0.25) % 1; const sx = 57 - ph * 9 + Math.sin(t * 1.3 + i) * 2, sy = 39 - ph * 22; if (ph < 0.9) ell(g, sx, sy, ph > 0.5 ? 2 : 1, 1, ph < 0.5 ? '#9a96a4' : '#6e6a7a'); }
    const CO = ['#ffd23a', '#c89a1a', '#fff6c0'], heap = (x, y, n) => { for (let i = 0; i < n; i++) { const r = i < n * 0.5 ? 0 : i < n * 0.8 ? 1 : 2; ell(g, x + ((i * 5) % 9) - 4 + r, y - r * 2, 1, 0, CO[i % 2]); } px(g, x + 1, y - 3, CO[2]); }, icon = (x, y, d) => { const ic = m.icon && G.icons[m.icon]; if (ic) { g.imageSmoothingEnabled = false; g.drawImage(ic, Math.round(x), Math.round(y), d, d); } };
    // an arm out of the cloak: from the shoulder over the elbow (bx, by: how far that stands off the straight line) to the hand, as thick whichever way it goes; the sleeve ends before the wrist. It comes out of the cloak in the first moments (up).
    // (user, 28 Dec: "Old golbins arm seems to be glitches in his animations after coin flip": it had been two boxes set side by side, which fell to nothing when the hand came under the elbow, and the hand that rakes leapt back at the end of every stroke)
    const seg = (x0, y0, x1, y1, w0, w1, col) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; poly(g, [[x0 + nx * w0, y0 + ny * w0], [x1 + nx * w1, y1 + ny * w1], [x1 - nx * w1, y1 - ny * w1], [x0 - nx * w0, y0 - ny * w0]], col); };
    const arm = (sx, sy, hx, hy, bx, by) => { hx = 66 + (hx - 66) * up; hy = 50 + (hy - 50) * up; const ex = (sx + hx) / 2 + bx * up, ey = (sy + hy) / 2 + by * up, cx = ex + (hx - ex) * 0.72, cy = ey + (hy - ey) * 0.72;
      seg(cx, cy, hx, hy, 1.2, 1.2, SKD); for (const [o, col] of [[1, '#241a13'], [0, CL[0]]]) { seg(sx, sy, ex, ey, 2.6 + o, 2.3 + o, col); ell(g, ex, ey, 2 + o, 2 + o, col); seg(ex, ey, cx, cy, 2.1 + o, 2.2 + o, col); } seg(sx - 1, sy - 1, ex - 1, ey - 1, 0.5, 0.5, CL[2]); return [Math.round(hx), Math.round(hy)]; };
    const hand = ([x, y], grip) => { rect(g, x - 2, y - 1, 4, 3, SK); rect(g, x - 2, y - 1, 4, 1, SKL); if (grip) { rect(g, x - 3, y - 1, 1, 1, SKL); rect(g, x - 3, y + 1, 1, 1, SKD); } else { rect(g, x - 4, y, 2, 1, SK); rect(g, x - 4, y + 1, 1, 1, SKD); rect(g, x - 3, y + 2, 2, 1, SKD); } }; // (grip: closed round what he holds)
    if (k !== 'grin') { poly(g, [[82, 45 + b], [86, 49], [84, 52], [81, 50]], '#3a2c22'); if (!m) { rect(g, 81, 49, 5, 2, SK); rect(g, 81, 49, 5, 1, SKL); if (state !== 'flipping') { ell(g, 84, 47, 2, 1, '#ffd23a'); px(g, 83, 46, '#fff6c0'); } } else { seg(80, 45 + b, 82, 50, 2.4, 2.1, '#241a13'); seg(80, 45 + b, 82, 50, 1.6, 1.4, '#3a2c22'); rect(g, 80, 51, 4, 2, SKD); rect(g, 80, 51, 4, 1, SK); px(g, 80, 53, SKD); px(g, 82, 53, SKD); px(g, 84, 52, SKD); } } // his other hand: the coin on its palm, and once that is thrown laid on his knee
    if (k === 'hrmph') { const x = 65 - Math.round(up * 5 + Math.max(0, Math.sin(m.t * 2.4)) * up); for (const [dx, dy] of [[-6, 60], [-3, 61], [3, 61]]) ell(g, x + dx, dy, 1, 0, CO[(dx + 9) & 1]); const h = arm(65, 45 + b, x + 4, 56, -1.5, 1); ell(g, x - 1, 57, 4, 3, '#5a3a20'); ell(g, x - 2, 56, 2, 1, '#8a6038'); rect(g, x - 2, 53, 3, 1, '#c8a060'); hand(h, 1); } // the purse, pushed across to you, nudge by nudge
    else if (k === 'grumble') { const q = Math.sin(t * 2.1), x = 58 - Math.round(up * 5 - (q > 0.55 ? 1 : 0)), y = q > 0.55 ? 1 : 0, h = arm(65, 45 + b, x + 5, 49 + y, 0, 2.5); icon(x - 9, 41 + y, 14); hand(h, 1); rect(g, h[0] - 4, h[1] + 1, 2, 1, SK); } // he'd rather not let go: now and then he draws it back a little
    else if (k === 'empty') { const h = arm(66, 45 + b, 63, 45, -0.5, 6); g.save(); g.translate(7, 0); const w = Math.round(Math.sin(t * 3)); poly(g, [[51, 44], [57, 43], [59 + w, 55], [53 + w, 58], [48 + w, 55]], '#7a6242'); poly(g, [[52, 45], [55, 44], [55 + w, 55], [51 + w, 55]], '#96805a'); poly(g, [[48 + w, 54], [59 + w, 54], [57 + w, 58], [50 + w, 58]], '#3a2c1c'); const f = m.t * 0.6 % 1, mx = 48 - f * 18 + Math.sin(m.t * 7) * 3, my = 56 - f * 20 + Math.cos(m.t * 9) * 2, fl = Math.sin(m.t * 30) > 0; px(g, mx, my, '#d8d0c0'); px(g, mx - 1, my - (fl ? 1 : 0), '#b8b0a0'); px(g, mx + 1, my - (fl ? 1 : 0), '#b8b0a0'); g.restore(); hand([h[0] - 1, h[1] - 1], 1); heap(72, 61, 7); } // turned inside out; a moth
    else if (k === 'cackle') { // raking them in, three strokes: the hand drags them over the ground, goes back over it lifted; then it lies about the heap, shaking with him
      const C = 1.15, n = Math.floor(m.t / C), u = m.t / C - n, on = n < 3, es = (v) => v * v * (3 - 2 * v), dr = Math.min(1, u / 0.6), bk = Math.max(0, (u - 0.6) / 0.4), far = 50, near = 62, hx = !on ? near : bk ? near + (n < 2 ? (far - near) * es(bk) : 0) : far + (near - far) * es(dr), hy = 58 - (on && n < 2 ? Math.sin(Math.PI * bk) * 5 : 0) + (on ? 0 : b);
      heap(69, 61, 8 + 4 * Math.min(3, n + (u > 0.55 ? 1 : 0))); if (on) for (let i = 0; i < 4; i++) { const x0 = 45 + (i * 5 + n * 3) % 9, x = Math.max(x0, hx + 1 + i % 3); if (u < 0.55) ell(g, x, 59 + i % 3, 1, 0, CO[i % 3]); } if (n < 2 && u >= 0.55) for (let i = 0; i < 4; i++) ell(g, 45 + (i * 5 + (n + 1) * 3) % 9, 59 + i % 3, 1, 0, CO[i % 3]);
      hand(arm(65, 45 + b, hx, hy, -2, -1)); }
    else if (k === 'grin') { const d = Math.max(0, Math.min(1, (m.t - 2.4) / 0.7)), y = 41 + b + Math.round(d * 7); if (d < 1) { icon(81 - d * 5, y - 1, 14); if (Math.sin(m.t * 6) > 0.7 && !d) { px(g, 93, y + 1, '#ffffff'); px(g, 92, y + 1, '#fff6c0'); px(g, 94, y + 1, '#fff6c0'); px(g, 93, y, '#fff6c0'); px(g, 93, y + 2, '#fff6c0'); } } poly(g, [[80, 45 + b], [86, 48 + b], [86 - d * 4, y + 13], [80, y + 12]], '#3a2c22'); { const hx = 83 - Math.round(d * 5), hy = y + 10; rect(g, hx, hy + 1, 7, 3, SK); rect(g, hx, hy + 1, 7, 1, SKL); if (d < 1) for (const q of [0, 2, 4, 6]) px(g, hx + q, hy, q % 4 ? SK : SKL); rect(g, hx, hy + 3, 7, 1, SKD); } } // he turns it in the firelight, then into the cloak it goes
    // his coins
    for (let i = 0; i < 6; i++) ell(g, 90 + (i % 3) * 3, 60 - ((i / 3) | 0) * 1, 1, 0, i % 2 ? '#ffd23a' : '#c89a1a');
  };
  const coinFace = (c, x, y, r, a, heads) => { // a: spin angle; the coin's face narrows and turns over as it spins
    const w = Math.max(1, Math.abs(Math.cos(a)) * r), up = Math.cos(a) >= 0 ? heads : !heads;
    c.fillStyle = '#7a5a10'; c.beginPath(); c.ellipse(x, y, w + 1, r + 1, 0, 0, 7); c.fill();
    c.fillStyle = '#ffd23a'; c.beginPath(); c.ellipse(x, y, w, r, 0, 0, 7); c.fill();
    if (w > r * 0.45) { c.fillStyle = '#c89a1a';
      if (up) { c.beginPath(); c.ellipse(x, y + r * 0.1, w * 0.45, r * 0.45, 0, 0, 7); c.fill(); if (RN.s && RN.s.stage >= 6) { c.fillStyle = '#ffd23a'; c.fillRect(x - w * 0.28, y - r * 0.05, w * 0.2, r * 0.24); c.fillRect(x + w * 0.1, y - r * 0.05, w * 0.2, r * 0.24); } /* (the dead one's own coin: a skull. User, 1 Jan: "The dead goblins coin in 3-x should have no ears") */ else { c.fillRect(x - w * 0.55, y - r * 0.35, w * 0.25, r * 0.3); c.fillRect(x + w * 0.3, y - r * 0.35, w * 0.25, r * 0.3); } } // heads: a goblin face with its big ears
      else { c.fillRect(x - w * 0.55, y - 1, w * 1.1, 2); c.fillRect(x - 1, y - r * 0.55, 2, r * 1.1); } } // tails: crossed blades
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(x - w * 0.5, y - r * 0.75, Math.max(1, w * 0.3), 1);
  };
  const goblinScene = (force, keep) => {
    G.townMusic(); const SY = FS('goblin'); // (who he is and what he says, by the world)
    const variant = (keep && keep.variant) || force || (RN.s.relics.length && rnd() < 0.5 ? 'relic' : 'money');
    let phase = 'offer', call = null, side = null, won = false, ft = 0, msg = '', gained = 0, lostRelic = null, wonRelic = null, rt0 = null; // (rt0: when the coin came to rest, for his face)
    if (keep) ({ phase, call, side, won, msg, gained, lostRelic, wonRelic } = keep); if (phase === 'result') ft = 9; // (a coin in the air comes down as it was going to)
    const flip = (c0) => { if (phase !== 'offer') return; call = c0; won = rnd() < RN.luck(0.5); side = won ? call : call === 'heads' ? 'tails' : 'heads'; /* (Loaded Dice: the coin favours you) */ phase = 'flipping'; ft = 0; G.Sfx.play('coin'); RN.save(); };
    const stake = () => Math.min(RN.s.money, 100); // (what lies on the coin, for him as for you)
    const settle = () => {
      phase = 'result';
      if (variant === 'money') {
        if (won) { gained = stake(); RN.s.money += gained; msg = `It lands ${side}! ${SY.deal || '"Hrmph. A deal\'s a deal."'} +$${gained}`; G.Sfx.play('win'); G.Sfx.play('coin'); }
        else { gained = -stake(); RN.s.money += gained; msg = RN.s.money > 0 ? `It lands ${side}. He cackles and rakes a hundred coins out of your purse (-$${-gained}).` : `It lands ${side}. He cackles and sweeps up every coin you carried (-$${-gained}).`; G.Sfx.play('lose'); }
      } else {
        if (won) { const l = unowned(); if (l.length) { wonRelic = pick(l); RN.s.relics.push(wonRelic); RN.gotRelic(wonRelic); msg = `It lands ${side}! ${SY.hands || 'He grumbles and hands over'} the ${G.RELICS[wonRelic].name}.`; G.Sfx.play('relic'); } else { RN.s.money += 30; msg = `It lands ${side}! His sack is empty, so he pays you $30 instead.`; G.Sfx.play('coin'); } }
        else { lostRelic = pick(RN.s.relics); RN.s.relics.splice(RN.s.relics.indexOf(lostRelic), 1); msg = `It lands ${side}. He pockets your ${G.RELICS[lostRelic].name} ${SY.grin || 'with a toothless grin'}.`; G.Sfx.play('lose'); }
      }
      RN.save();
    };
    const o = {
      top: '#160e22', bot: '#08050c',
      tick(dt) { if (phase === 'flipping') { ft += dt; if (ft > 1.5) settle(); } },
      body(c, t) {
        const L = frame(c, SY.title || "The Old Goblin's Coin", '#ffd23a');
        const e = art('gob', G.EvFolk ? G.EvFolk.goblinSky() : '#1c1430'); if (phase === 'result') { if (rt0 == null) rt0 = t; } drawGoblinCamp(e.g, t, phase, phase === 'result' ? { k: won ? (variant === 'money' ? 'hrmph' : wonRelic ? 'grumble' : 'empty') : variant === 'money' ? 'cackle' : 'grin', t: t - rt0, icon: (wonRelic || lostRelic) && G.RELICS[wonRelic || lostRelic].icon } : null); blit(c, e, L.ax, L.ay, S);
        const fx = L.ax + 50 * S, fy = L.ay + (50 + OY) * S; clipArt(c, L, () => glow(c, fx, fy, 90 + Math.sin(t * 9) * 6, G.EvFolk ? G.EvFolk.goblinLight() : 'rgba(255,150,60,A)', 0.22)); // firelight
        if (phase === 'flipping' || phase === 'result') { // the coin: tossed from his hand, spinning high, then landing by the fire
          const u = Math.min(1, ft / 1.35), x0 = L.ax + 84 * S, y0 = L.ay + (47 + OY) * S, x1 = L.ax + 41 * S, y1 = L.ay + (60 + OY) * S; // (this side of the fire: what he does next is in front of him)
          const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u - Math.sin(Math.PI * u) * 120, a = phase === 'result' ? 0 : ft * 26 * (1 - u * 0.6);
          coinFace(c, x, y, 7, phase === 'result' ? 0 : a, side === 'heads');
          if (phase === 'result') G.txt(c, side === 'heads' ? 'HEADS' : 'TAILS', x, y - 16, '#ffd23a', 11, 'center', true, true);
        }
        if (phase === 'offer') { if (G.Voice) G.Voice.line(SY.voice || 'oldGoblin', variant === 'money' ? `${SY.hail || '"Heh heh... a little wager, warlord? Call the coin.'}"` : `${SY.trinkets || '"Coins bore me. Let\'s play for trinkets!'}"`);
          say(c, L, SY.who || 'Old Grizzlebeard', (variant === 'money'
            ? `${SY.hail || '"Heh heh... a little wager, warlord? Call the coin.'} Right, and I double your purse. Wrong, and it's mine. A hundred at most, either way." You have $${RN.s.money}${RN.s.money > 100 ? ', and $100 of it is at stake' : ''}.`
            : `${SY.trinkets || '"Coins bore me. Let\'s play for trinkets!'} Call it right and you get a relic from my sack. Call it wrong and I keep one of yours."`) + (RN.has('dice') ? ` (Loaded Dice: ${Math.round(RN.luck(0.5) * 100)}% that it falls your way.)` : ''));
          const can = variant === 'relic' || RN.s.money > 0;
          choices(c, L, [{ label: 'Heads', fn: () => flip('heads'), disabled: !can }, { label: 'Tails', fn: () => flip('tails'), disabled: !can }, { label: 'Walk away', col: '#7a4a3a', fn: () => G.go(G.MapScene()) }]);
        } else if (phase === 'flipping') {
          say(c, L, SY.who || 'Old Grizzlebeard', `You call ${call}. He flicks the coin high over the fire...`);
        } else {
          if (G.Voice) G.Voice.line(SY.voice || 'oldGoblin', msg);
          L.keep = 32; const y = say(c, L, won ? 'You win!' : 'You lose...', msg, won ? '#9affb0' : '#ff9a8a');
          if (wonRelic) relicIcon(c, wonRelic, L.px, y + 4, 28); if (lostRelic) relicIcon(c, lostRelic, L.px, y + 4, 28);
          onward(c, L, 'Leave his camp');
        }
      },
    };
    const sc = mkScene(o); sc._dbg = () => ({ variant, phase, call, side, won }); sc._flip = flip; sc.evState = () => ({ variant, phase, call, side, won, msg, gained, lostRelic, wonRelic }); return sc;
  };

  // =====================================================================================================================
  //  THE TRICKSTER'S CARDS — follow your card through his shuffle. $10 a play. His cards are epic or better (70% epic,
  //  20% legendary, 10% mythic). Find yours and you keep it... unless he cheats (half the time he swaps it anyway).
  // =====================================================================================================================
  const trickRarity = () => { const x = rnd(); return x < 0.7 || G.chal('common') ? 'epic' : x < 0.9 ? 'legendary' : 'mythic'; };
  const trickCards = () => {
    const out = [], used = new Set();
    for (let g = 0; out.length < 3 && g < 60; g++) {
      let rar = trickRarity();
      let l = Object.values(G.UNITS).filter((d) => d.rarity === rar && !d.hidden && !d.enemyOnly && !used.has(d.id) && (!G.CHALLENGE_LOCKS || G.onSale(d)) && !(rar === 'mythic' && RN.s.hand.some((c) => c.id === d.id)));
      if (!l.length) { rar = 'legendary'; l = Object.values(G.UNITS).filter((d) => d.rarity === rar && !d.hidden && !d.enemyOnly && !used.has(d.id)); }
      if (!l.length) continue; const d = pick(l); used.add(d.id); out.push({ id: d.id, kind: 'unit', tier: 1, uid: 'tr_' + d.id, recruit: 1 });
    }
    return out;
  };
  const drawTrickster = (g, t, mood) => {
    // inside a carnival wagon: striped curtains, lanterns, a green-felt table
    for (let x = 0; x < AW; x += 8) { rect(g, x, 0, 4, 64, '#4a1a4a'); rect(g, x + 4, 0, 4, 64, '#2a1030'); }
    for (let i = 0; i < 3; i++) { const lx = 14 + i * 36, ly = 6 + (i % 2) * 3; line(g, lx, 0, lx, ly, '#8a7a5a'); rect(g, lx - 2, ly, 5, 5, '#ffcc66'); px(g, lx, ly + 2, '#fff6c0'); }
    const sway = Math.sin(t * 1.7) * 1;
    // the trickster: tall hat, starry cloak, curled moustache, sly grin, white gloves spread over the table
    const cx = 50 + sway;
    poly(g, [[cx - 16, 50], [cx - 9, 24], [cx + 9, 24], [cx + 16, 50]], '#5a2a8a'); poly(g, [[cx + 2, 24], [cx + 9, 24], [cx + 16, 50], [cx + 6, 50]], '#3e1a66');
    line(g, cx - 9, 24, cx - 16, 50, '#ffd23a'); line(g, cx + 9, 24, cx + 16, 50, '#ffd23a');
    for (let i = 0; i < 5; i++) { const sx = cx - 10 + hash(i + 40) * 20, sy = 30 + hash(i + 60) * 18; if (Math.sin(t * 3 + i) > -0.3) px(g, sx, sy, '#ffe680'); }
    // a high gold-trimmed collar, a sly face (raised brows, curled moustache, pointed goatee), a tall hat worn at a tilt
    poly(g, [[cx - 9, 25], [cx - 5, 31], [cx + 5, 31], [cx + 9, 25], [cx + 6, 33], [cx - 6, 33]], '#3e1a66'); line(g, cx - 9, 25, cx - 5, 31, '#ffd23a'); line(g, cx + 9, 25, cx + 5, 31, '#ffd23a');
    ell(g, cx, 21, 5, 5, '#f0d8c0'); rect(g, cx + 3, 18, 2, 7, '#dcbca2'); rect(g, cx - 4, 25, 8, 1, '#dcbca2');
    if (mood === 'wink') rect(g, cx - 3, 20, 2, 1, '#1a1014'); else { px(g, cx - 3, 20, '#ffffff'); px(g, cx - 2, 20, '#1a1014'); }
    px(g, cx + 2, 20, '#ffffff'); px(g, cx + 3, 20, '#1a1014');
    line(g, cx - 4, 17, cx - 1, 18, '#2a1a14'); line(g, cx + 1, 18, cx + 4, 17, '#2a1a14'); // sly brows
    rect(g, cx - 4, 23, 8, 1, '#2a1a14'); px(g, cx - 5, 22, '#2a1a14'); px(g, cx + 4, 22, '#2a1a14'); px(g, cx - 6, 21, '#2a1a14'); px(g, cx + 5, 21, '#2a1a14'); // moustache curls
    if (mood === 'sad') line(g, cx - 1, 25, cx + 1, 25, '#7a2a2a'); else { line(g, cx - 2, 24, cx + 2, 24, '#7a2a2a'); px(g, cx + 3, 23, '#7a2a2a'); }
    poly(g, [[cx - 1, 26], [cx + 2, 26], [cx, 30]], '#2a1a14'); // goatee
    rect(g, cx - 8, 15, 16, 2, '#141018'); poly(g, [[cx - 5, 15], [cx - 4, 3], [cx + 6, 3], [cx + 5, 15]], '#1e1824'); rect(g, cx - 5, 12, 10, 2, '#b02a4a'); px(g, cx + 3, 12, '#ffd23a'); rect(g, cx - 4, 3, 10, 1, '#2e2636');
    rect(g, 0, 46, AW, 18, '#3a2416'); rect(g, 4, 44, AW - 8, 3, '#1f6a3a'); rect(g, 4, 44, AW - 8, 1, '#2f8a4e'); // table and felt
    ell(g, cx - 18, 42, 3, 2, '#f4f0f0'); ell(g, cx + 18, 42, 3, 2, '#f4f0f0'); // gloves on the table
    if (mood === 'wink') { const k = (t * 6) % 1; px(g, cx - 8, 14 - k * 4, '#fff6c0'); px(g, cx - 9, 15 - k * 4, '#fff6c0'); px(g, cx - 7, 15 - k * 4, '#fff6c0'); }
  };
  const trickScene = (keep) => {
    G.townMusic(); const SY = FS('trickster'), VO = SY.voice || 'trickster';
    const cards = keep ? keep.cards : trickCards(), slotOf = cards.map((_, i) => i);
    let phase = 'pick', chosen = null, swaps = [], si = 0, st = 0, guess = null, outcome = null, revealCard = null, mood = 'grin', rt = 0, kept = false, plays = 0, wonCard = null;
    if (keep) { const at = (i) => (i >= 0 ? cards[i] : null); ({ phase, swaps, guess, outcome, mood, kept, plays } = keep); chosen = at(keep.chosen); revealCard = at(keep.reveal); wonCard = outcome === 'win' ? chosen : null;
      if (phase === 'flip' || phase === 'shuffle' || phase === 'guess') phase = 'flip'; else if (phase !== 'pick') { keep.slotOf.forEach((k, i) => { slotOf[i] = k; }); rt = 9; } } // (a shuffle you paid for is dealt again, the same way)
    const CW = 58, CH = 81;
    const slotX = (k) => G.W / 2 + (k - 1) * 86 - CW / 2, slotY = 150;
    const play = () => { // pay, flip face down, plan the shuffle
      if (phase !== 'pick' || !chosen || RN.s.money < 10) return;
      RN.s.money -= 10; plays++; RN.save(); G.Sfx.play('coin');
      const n = 10 + ((rnd() * 5) | 0); swaps = []; for (let i = 0; i < n; i++) { let a = (rnd() * 3) | 0, b = (rnd() * 3) | 0; if (a === b) b = (a + 1 + ((rnd() * 2) | 0)) % 3; swaps.push([a, b]); }
      phase = 'flip'; st = 0; si = 0; RN.save();
    };
    const dur = (i) => 0.28 - (0.1 * i) / Math.max(1, swaps.length - 1); // faster and faster: 0.28s down to 0.18s
    const choose = (k) => { // tapped a face-down slot
      if (phase !== 'guess') return; guess = k; const at = cards[slotOf.indexOf(k)];
      const right = at === chosen, cheat = right && rnd() < RN.luck(0.5, false); // (Loaded Dice: his sleight of hand slips more often)
      outcome = right && !cheat ? 'win' : cheat ? 'cheat' : 'lose';
      revealCard = outcome === 'cheat' ? pick(cards.filter((cd) => cd !== chosen)) : at;
      mood = outcome === 'win' ? 'sad' : outcome === 'cheat' ? 'wink' : 'grin'; phase = 'reveal'; rt = 0; if (outcome === 'win') wonCard = chosen; RN.save(); G.Sfx.play('cardPlace');
      if (outcome === 'win') { wonCard = chosen; G.Sfx.play('win'); } else G.Sfx.play(outcome === 'cheat' ? 'whoosh' : 'deny');
      if (G.Voice) { if (outcome === 'win') G.Voice.say(VO, 'Hmph... hmm. Well played.'); // a sore loser's grumble
        else if (outcome === 'cheat') { G.Voice.line(VO, SY.cheat || '"Oh dear, not that one!"'); G.Voice.laugh(VO, 'cackle', true); } // "wrong"... with a cackle
        else G.Voice.laugh(VO, 'giggle'); } // you really were wrong: a titter
    };
    const takeWin = () => { if (kept || !wonCard) return; const r = RN.addCard(wonCard); if (!r.ok) { G.toast(r.msg + ' — sell a card below to make room', '#ff7a7a'); G.Sfx.play('deny'); return; } kept = true; G.Sfx.play(r.merged ? 'tierup' : 'buy'); RN.save(); phase = 'done'; };
    const again = () => { if (RN.s.money < 10) return; for (let i = 0; i < 3; i++) slotOf[i] = i; phase = 'pick'; guess = null; outcome = null; revealCard = null; mood = 'grin'; };
    const o = {
      top: '#1e0e26', bot: '#0a060c',
      tick(dt) {
        if (phase === 'flip') { st += dt; if (st > 0.45) { phase = 'shuffle'; st = 0; si = 0; } }
        else if (phase === 'shuffle') { st += dt; if (st >= dur(si)) { const [a, b] = swaps[si]; const ia = slotOf.indexOf(a), ib = slotOf.indexOf(b); slotOf[ia] = b; slotOf[ib] = a; st = 0; si++; G.Sfx.play('cardPlace', { pitch: 4 }); if (si >= swaps.length) phase = 'guess'; } }
        else if (phase === 'reveal') rt += dt;
      },
      body(c, t) {
        G.txt(c, SY.title || "The Trickster's Cards", G.W / 2, 17, '#d890ff', 18, 'center', true, true);
        const ax = Math.round(G.W / 2 - AW * 1.5), ay = 34;
        G.panel(c, ax - 5, ay - 5, AW * 3 + 10, 64 * 3 + 10, '#140c10', '#0a0608', '#7a3a8a');
        const e = low('trick', AW, 64); (G.EventArtB ? G.EventArtB.trickster : drawTrickster)(e.g, t, mood, { phase, st, si, swaps, rt, outcome }); blit(c, e, ax, ay, 3);
        if (G.EventArtB) G.EventArtB.tricksterLight(c, ax, ay, t); else glow(c, G.W / 2, ay + 30, 160, 'rgba(255,200,120,A)', 0.12);
        // the cards on the felt
        cards.forEach((cd, i) => {
          let k = slotOf[i], x = slotX(k), y = slotY;
          if (phase === 'shuffle' && si < swaps.length) { const [a, b] = swaps[si], u = Math.min(1, st / dur(si)), ease = u * u * (3 - 2 * u);
            if (k === a || k === b) { const to = k === a ? b : a, lift = k === a ? -Math.sin(Math.PI * ease) * 30 : Math.sin(Math.PI * ease) * 6; x = slotX(k) + (slotX(to) - slotX(k)) * ease; y = slotY + lift; } }
          const faceUp = phase === 'pick' || ((phase === 'reveal' || phase === 'done') && k === guess) || (phase === 'flip' && st < 0.22) || ((phase === 'reveal' || phase === 'done') && rt > 1.1);
          let flipK = 1; if (phase === 'flip') flipK = Math.abs(Math.cos(Math.min(1, st / 0.45) * Math.PI));
          // when he cheats, the card you tapped and the one he palmed trade places
          const showCard = (phase === 'reveal' || phase === 'done') ? (k === guess ? revealCard : outcome === 'cheat' && cd === revealCard ? chosen : cd) : cd;
          c.save(); c.translate(x + CW / 2, y + CH / 2); c.scale(Math.max(0.05, flipK), 1);
          if (faceUp) G.drawCard(c, showCard, -CW / 2, -CH / 2, CW, CH, { time: t, sel: phase === 'pick' && chosen === cd, ring: phase === 'pick' && chosen === cd ? '#ffd23a' : null }); else G.drawCardBack(c, -CW / 2, -CH / 2, CW, CH, '#7a2a9a', '?');
          c.restore();
          if (phase === 'pick') { G.hit(x, y, CW, CH, { info: cd, click: () => { chosen = cd; G.Sfx.play('cardSelect'); } }); }
          else if (phase === 'guess') G.hit(x, y, CW, CH, { click: () => choose(k) });
          else if ((phase === 'reveal' || phase === 'done') && faceUp) G.hit(x, y, CW, CH, { info: showCard });
        });
        // words and choices
        const full = outcome === 'win' && !kept && wonCard && !['ok', 'merge'].includes(RN.canAdd(wonCard));
        const ty = full ? slotY + CH + 12 : slotY + CH + 14, row = slotY + CH + 32;
        const B = (label, x, w, col, fn, dis) => G.button(c, label, Math.round(x), row, w, 26, col, fn, { disabled: dis, size: 12 });
        if (G.Voice) { if (phase === 'pick' && !chosen) G.Voice.line(VO, SY.pick || '"Pick a card, any card! Follow it through my shuffle and it\'s yours."'); else if (phase === 'flip' || phase === 'shuffle') G.Voice.line(VO, SY.round || '"Round and round she goes..."'); }
        if (phase === 'pick') {
          { const l0 = chosen ? `Keep your eye on the ${G.cardDef(chosen).name}... one game, $10 (you have $${RN.s.money})` : SY.pick || '"Pick a card, any card! Follow it through my shuffle and it\'s yours."'; G.txt(c, l0, G.W / 2, ty, '#e8dcc0', G.fitPx(c, l0, G.W - 24, G.bodyPx()), 'center'); }
          B('Play  $10', G.W / 2 - 110, 104, '#3d8b4a', play, !chosen || RN.s.money < 10); B('Leave', G.W / 2 + 6, 104, '#7a4a3a', () => G.go(G.MapScene()));
        } else if (phase === 'flip' || phase === 'shuffle') G.txt(c, SY.round || '"Round and round she goes..."', G.W / 2, ty, '#d8c0ff', G.bodyPx('body', 12), 'center', true);
        else if (phase === 'guess') G.txt(c, 'Which one is yours? Tap it.', G.W / 2, ty, '#ffd23a', 13, 'center', true, true);
        if (RN.has('dice') && (phase === 'pick' || phase === 'guess')) G.txt(c, 'Loaded Dice: his sleight of hand slips more often', G.W / 2, ty + (phase === 'pick' ? 52 : 18), '#c8b0ff', G.bodyPx('note'), 'center');
        else if (phase === 'reveal' || phase === 'done') {
          const line0 = outcome === 'win' ? (kept ? `The ${G.cardDef(wonCard).name} joins your army!` : `You found it! The ${G.cardDef(chosen).name} is yours.`)
            : outcome === 'cheat' ? `${SY.cheat || '"Oh dear, not that one!"'} ...wasn't it under your finger a moment ago?` : `Wrong card! Your ${G.cardDef(chosen).name} was elsewhere.`;
          G.txt(c, line0, G.W / 2, ty, outcome === 'win' ? '#9affb0' : outcome === 'cheat' ? '#d890ff' : '#ff9a8a', G.fitPx(c, line0, G.W - 24, G.bodyPx('body', 12)), 'center', true);
          if (full) { const bx = Math.round(G.W / 2 + AW * 1.5 + 14); G.button(c, 'Take it', bx, 156, 104, 30, '#3d8b4a', takeWin, { size: 14 }); G.button(c, 'Leave it', bx, 196, 104, 24, '#7a4a3a', () => G.go(G.MapScene()), { size: 12 }); } // (beside the felt: your hand is up at the foot)
          else if (outcome === 'win' && !kept) { B('Take it', G.W / 2 - 110, 104, '#3d8b4a', takeWin); B('Leave it', G.W / 2 + 6, 104, '#7a4a3a', () => G.go(G.MapScene())); }
          else if (outcome === 'win') B('Onward', G.W / 2 - 52, 104, '#3d8b4a', () => G.go(G.MapScene()));
          else B('Leave', G.W / 2 - 52, 104, '#7a4a3a', () => G.go(G.MapScene())); // one game a visit: win or lose, you move on
        }
      },
      // a full hand can sell a card to make room for the prize
      after: (c, t) => { if (phase !== 'pick' && outcome === 'win' && !kept && wonCard && !['ok', 'merge'].includes(RN.canAdd(wonCard))) G.drawHandStrip(c, t, G.H - 78, { noGems: true }); },
    };
    const sc = mkScene(o); sc.rests = 0; sc.band = () => phase === 'pick' || phase === 'reveal'; // (not while he shuffles)
    sc._dbg = () => ({ phase, cards: cards.map((c0) => c0.id + ':' + G.UNITS[c0.id].rarity), chosen: chosen && chosen.id, slotOf: slotOf.slice(), outcome, plays, money: RN.s.money, kept, swaps: swaps.length });
    sc.evState = () => ({ cards, phase, swaps, guess, outcome, mood, kept, plays, chosen: cards.indexOf(chosen), reveal: cards.indexOf(revealCard), slotOf: slotOf.slice() });
    sc._pick = (i) => { chosen = cards[i]; }; sc._play = play; sc._choose = choose; sc._again = again; sc._take = takeWin; sc._slotOfChosen = () => slotOf[cards.indexOf(chosen)];
    return sc;
  };
  // =====================================================================================================================
  //  CHOICE EVENTS — an illustration, a few words, two or three choices, an outcome. cfg: { key, title, col, sky, top, bot,
  //  who, init() → ctx, text(ctx), art(g, t, ctx, res), light(c, L, t), show(c, L, y, t, ctx) (under the words),
  //  options(ctx) → [{ label, col, disabled, act(ctx) → { head, msg, good|bad, card, relic, gem } }], strip (hand row) }
  // =====================================================================================================================
  const VOICE_OF = { get healer() { return G.ArtA.healer.words().voice; }, deserter: 'soldier', bridge: 'ferryman', get dwarf() { return FS('dwarf').voice || 'dwarf'; }, get trader() { return FS('trader').voice || 'trader'; } }; // who speaks the quoted words (js/voice.js)
  const choiceEvent = (cfg) => (keep) => {
    G.townMusic(); if (G.Voice) G.Voice.reset();
    const ctx = keep ? revive(keep.ctx) : cfg.init ? cfg.init() : {}; let res = keep ? revive(keep.res) : null;
    const sc = mkScene({ top: cfg.top || '#141020', bot: cfg.bot || '#08060a', body(c, t) {
      const L = frame(c, typeof cfg.title === 'function' ? cfg.title() : cfg.title, cfg.col, cfg.compact);
      const e = art(cfg.key, cfg.sky || '#1c1430'); cfg.art(e.g, t, ctx, res); blitArt(c, e, L);
      if (cfg.light) clipArt(c, L, () => cfg.light(c, L, t, ctx, res));
      if (!res) {
        L.keep = cfg.show && !cfg.side ? 34 : 0; L.side = cfg.side || 0; const txt = cfg.text(ctx); if (G.Voice) G.Voice.line(VOICE_OF[cfg.key], txt);
        const y = say(c, L, typeof cfg.who === 'function' ? cfg.who(ctx) : cfg.who, txt);
        if (cfg.show) cfg.show(c, L, y, t, ctx);
        choices(c, L, cfg.options(ctx).map((o) => ({ label: o.label, col: o.col, disabled: o.disabled, fn: () => { if (res) return; const r = o.act(ctx); if (!r) return; res = r; RN.save(); G.Sfx.play(r.good ? 'win' : r.bad ? 'lose' : 'click'); } })));
      } else {
        if (G.Voice) G.Voice.line(VOICE_OF[cfg.key], res.msg);
        L.side = cfg.compact && res.card ? 66 : 0; L.keep = L.side ? 0 : res.card ? 82 : res.relic || res.gem ? 34 : 0; let y = say(c, L, res.head, res.msg, res.good ? '#9affb0' : res.bad ? '#ff9a8a' : '#e8dcc0') + 2; if (L.side) y = L.py + 17; // (in a low panel the card stands beside the words)
        if (res.card) { G.drawCardFx(c, res.card, L.px, y, 56, 78, { time: t }); G.hit(L.px, y, 56, 78, { info: res.card }); }
        if (res.relic) relicIcon(c, res.relic, L.px, y, 30);
        if (res.gem && G.gemIcon[res.gem]) G.drawGem(c, res.gem, L.px + (res.card ? 66 : 0), y, 30, t);
        onward(c, L);
      }
    }, after: cfg.strip ? (c, t) => cfg.strip(c, t, ctx, res) : null }); // (your hand lies at the foot of the screen, however tall it is)
    sc._dbg = () => ({ ctx: Object.fromEntries(Object.entries(ctx).filter(([k]) => typeof ctx[k] !== 'function').map(([k, v]) => [k, v && v.id ? v.id : v])), res: res && { head: res.head, msg: res.msg } });
    sc._ctx = ctx; sc.evState = () => ({ ctx, res });
    sc._opt = (i) => { const o = cfg.options(ctx)[i]; if (!o || o.disabled || res) return false; const r = o.act(ctx); if (r) { res = r; RN.save(); } return !!r; };
    return sc;
  };
  const units = () => RN.s.hand.filter((cd) => cd.kind !== 'spell');
  // when an event costs you a unit it's one of your least valuable: the lowest rarity you own, then the lowest tier
  // (never your only unit, nor the last one that can fight: RN.canTake; null when there's nothing it may take)
  const weakest = (l) => { if (!l.length) return null; const rk = (cd) => G.RAR[G.UNITS[cd.id].rarity].idx * 3 + (cd.tier || 1), lo = Math.min(...l.map(rk)), w = l.filter((cd) => rk(cd) === lo && RN.canTake(cd)); return w.length ? pick(w) : null; }; // (if your weakest is protected, nothing is taken)
  const nameOf = (cd) => (G.unitName ? G.unitName(G.UNITS[cd.id], cd.tier || 1) : G.UNITS[cd.id].name);
  const many = (cd) => (G.tierStats(G.UNITS[cd.id], cd.tier || 1).count || 1) > 1; // a squad card reads as plural ("your Footmen fall"), a single unit doesn't
  const vb = (cd, one, more) => (many(cd) ? more : one);
  const an = (w) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
  const gemUp = (rar) => { const i = Math.min(G.chal('common') ? 3 : 4, G.RAR[rar].idx + 1); return G.RARITIES[i].id; };
  const person = (g, x, y, o) => { // a small standing or sitting figure: hood/hat, face, body, arms (o: skin, robe, robeD, hood, beard, sit)
    const by = o.sit ? y - 4 : y;
    poly(g, [[x - 5, by], [x - 4, by - 12], [x + 4, by - 12], [x + 5, by]], o.robe); poly(g, [[x + 1, by - 12], [x + 4, by - 12], [x + 5, by], [x + 2, by]], o.robeD);
    if (o.sit) { rect(g, x - 5, by, 9, 3, o.robeD); rect(g, x - 6, by + 2, 3, 2, '#2a1e16'); }
    ell(g, x, by - 15, 3, 3, o.skin); px(g, x - 1, by - 15, '#1a1014'); px(g, x + 1, by - 15, '#1a1014');
    if (o.hood) poly(g, [[x - 4, by - 13], [x - 4, by - 18], [x, by - 20], [x + 4, by - 18], [x + 4, by - 13], [x + 3, by - 17], [x - 3, by - 17]], o.hood);
    if (o.beard) poly(g, [[x - 3, by - 13], [x + 3, by - 13], [x + 1, by - 7], [x - 1, by - 7]], o.beard);
  };

  // ---- the wandering healer (good): a blessing for the next battle ----
  // her blessing (user, 28 Dec: "gives you an extra 50% of the current stats she gives, as she isnt very appealing currently", then "Make it 25% attack": it was +15% attack and +10 armor)
  const BLESS = { atk: 25, armor: 15 }, blessing = `+${BLESS.atk}% attack and +${BLESS.armor} armor`;
  // who she is and what she says: js/eventart_healer.js, a healer for each world. In the underworld she turns it round (user, 31 Dec: "instead of buffing you, she makes you pay to not be cursed"): same price, same numbers, taken away
  const heal = () => G.ArtA.healer.words(), cursing = `-${BLESS.atk}% attack and -${BLESS.armor} armor`;
  const healer = choiceEvent({ key: 'healer', get title() { return heal().title; }, get col() { return heal().col; }, sky: '#5a8ac8', top: '#14202a', bot: '#080c10', who: () => heal().who,
    text: () => `${heal().ask} (${G.ArtA.healer.curse() ? `Refuse, and she curses your next battle: ${cursing}` : `${blessing} for your next battle`}) You have $${RN.s.money}.`,
    art: (g, t, x, res) => { if (G.ArtA) return G.ArtA.healer.art(g, t, x, res); sky(g, AW, 64, ['#5a8ac8', '#79a2d6', '#9abde0', '#c0d8e8'], 34); for (let i = 0; i < 4; i++) ell(g, 10 + i * 26, -4 + (i % 2) * 6, 7, 2, '#e8f0f8');
      pines(g, AW, 36, '#2a5a3a', 31, 12); ground(g, AW, 64, 37, '#4a7a3a', '#5e9048'); poly(g, [[30, 64], [44, 37], [56, 37], [70, 64]], '#9a8462'); poly(g, [[38, 64], [47, 37], [53, 37], [62, 64]], '#ab9470');
      if (G.EventArt) G.EventArt.healer(g, t); else person(g, 66, 58, { skin: '#f0d0b0', robe: '#e8e4d8', robeD: '#c8c2b0', hood: '#3a7a4a' });
      for (let i = 0; i < 5; i++) { const ph = (t * 0.6 + i * 0.2) % 1; px(g, 75 + Math.sin(t * 2 + i * 1.7) * 6 * ph, 15 - ph * 14, ph < 0.5 ? '#fff6c0' : '#b8f0c0'); } }, // motes rising from her lantern
    light: (c, L, t, x, res) => G.ArtA ? G.ArtA.healer.light(c, L, t, x, res) : glow(c, L.ax + 75 * S, L.ay + (16 + L.oy) * S, 60 + Math.sin(t * 4) * 4, 'rgba(255,230,150,A)', 0.25),
    options: () => G.ArtA.healer.curse() ? [{ label: 'Pay  $8', disabled: RN.s.money < 8, act: () => { if (RN.s.money < 8) return null; RN.s.money -= 8; G.Sfx.play('coin'); return { head: heal().head, msg: heal().msg, good: true }; } },
      { label: RN.s.money < 8 ? "Can't pay" : 'Refuse', col: '#7a4a3a', act: () => { const nb = RN.s.nextBattle, old = nb && !nb.node && nb.hpFrac; /* (a shrine's curse that still waits is not lifted by hers) */ RN.s.nextBattle = { atkMul: 1 - BLESS.atk / 100, armorAdd: -BLESS.armor, why: `Cursed! -${BLESS.atk}% attack, -${BLESS.armor} armor` }; if (old) { RN.s.nextBattle.hpFrac = old; RN.s.nextBattle.why += `, ${Math.round(old * 100)}% health`; }
        return { head: heal().no, msg: `${heal().bye} Your next battle: ${cursing}.`, bad: true }; } }]
      : [{ label: 'Bless us  $8', disabled: RN.s.money < 8, act: () => { if (RN.s.money < 8) return null; RN.s.money -= 8; RN.s.nextBattle = { atkMul: 1 + BLESS.atk / 100, armorAdd: BLESS.armor, why: `Blessed! +${BLESS.atk}% attack, +${BLESS.armor} armor` }; G.Sfx.play('heal');
      return { head: heal().head, msg: `${heal().msg} Your next battle: ${blessing}.`, good: true }; } },
      { label: 'No thanks', col: '#7a4a3a', act: () => ({ head: heal().no, msg: heal().bye }) }] });

  // ---- the cursed shrine (risky): a relic, but your army starts the next battle hurt ----
  const shrine = choiceEvent({ key: 'shrine', title: 'The Cursed Shrine', col: '#c890ff', sky: '#0e0a1a', top: '#120a1c', bot: '#06040a',
    init: () => ({ relic: pick(unowned()) }),
    text: (x) => `${G.ArtA.shrine.words()[0]} On it rests the ${G.RELICS[x.relic].name}: ${G.RELICS[x.relic].desc} ${G.ArtA.shrine.words()[1]} whoever takes it carries a curse into the next battle (your units start it at 75% health).`,
    show: (c, L, y, t, x) => relicIcon(c, x.relic, L.px, Math.min(y + 4, L.ay + L.ah * S - 74), 30),
    art: (g, t, x, res) => { if (G.ArtA) return G.ArtA.shrine.art(g, t, x, res); sky(g, AW, 64, ['#0e0a1a', '#160f26', '#1e1430', '#281a3a'], 40); stars(g, AW, 40, t, 10); ground(g, AW, 64, 44, '#1e1a22', '#2a2630');
      for (const [px0, hh] of [[14, 26], [28, 14], [74, 22], [88, 30]]) { rect(g, px0, 44 - hh, 6, hh, '#4a4656'); rect(g, px0, 44 - hh, 2, hh, '#5e5a6c'); rect(g, px0 - 1, 44 - hh, 8, 2, '#5e5a6c'); }
      if (G.EventArt) G.EventArt.statue(g, t); // a hooded stone mourner looms over the altar
      poly(g, [[38, 52], [42, 40], [58, 40], [62, 52]], '#2e2a36'); rect(g, 40, 38, 20, 3, '#3e3a48'); rect(g, 40, 38, 20, 1, '#524c60'); for (const [bx2, by2] of [[39, 52], [60, 51], [36, 53]]) { ell(g, bx2, by2, 1.5, 1.2, '#cfc6b4'); px(g, bx2 - 1, by2, '#1a1014'); } // skulls at its foot
      const pulse = 0.5 + Math.sin(t * 3) * 0.5; rect(g, 47, 44, 6, 1, '#b070ff'); rect(g, 49, 42, 2, 5, '#b070ff'); if (pulse > 0.5) { px(g, 46, 43, '#e0c0ff'); px(g, 53, 45, '#e0c0ff'); }
      if (!res) { rect(g, 47, 34, 6, 4, '#ffd23a'); px(g, 49, 35, '#fff6c0'); }
      for (const cx2 of [41, 59]) { rect(g, cx2, 34, 1, 4, '#e8e0d0'); px(g, cx2, 33 - (Math.sin(t * 9 + cx2) > 0 ? 1 : 0), '#ffb040'); }
      ell(g, 64, 50, 2, 2, '#d8d0c0'); px(g, 63, 50, '#1a1014'); px(g, 65, 50, '#1a1014');
    },
    light: (c, L, t, x, res) => { if (G.ArtA) return G.ArtA.shrine.light(c, L, t, x, res); glow(c, L.ax + 50 * S, L.ay + (44 + L.oy) * S, 70 + Math.sin(t * 3) * 8, 'rgba(176,112,255,A)', 0.28); const fy = L.ay + (54 + L.oy) * S, gr = c.createLinearGradient(0, fy - 30, 0, fy + 30); gr.addColorStop(0, 'rgba(120,90,170,0)'); gr.addColorStop(0.5, `rgba(120,90,170,${0.18 + Math.sin(t) * 0.05})`); gr.addColorStop(1, 'rgba(120,90,170,0)'); c.fillStyle = gr; c.fillRect(L.ax, fy - 30, AW * S, 60); },
    options: (x) => [{ label: 'Take the relic', col: '#7a3a9a', act: () => { RN.s.relics.push(x.relic); RN.gotRelic(x.relic); RN.s.nextBattle = { hpFrac: 0.75, why: 'Cursed: 75% health' }; G.Sfx.play('relic');
      return { head: 'It is yours...', msg: `You take the ${G.RELICS[x.relic].name}. A chill runs through your army: they start the next battle at 75% health.`, relic: x.relic }; } },
      { label: 'Leave it', col: '#7a4a3a', act: () => ({ head: 'Wise, perhaps', msg: `You leave the shrine and its relic to ${G.ArtA.shrine.words()[2]}.` }) }] });

  // ---- a deserter (good): a free soldier, a better one in every world, who may be a traitor (js/traitor.js) ----
  // (who can speak, and what to call them: the talking folk say it themselves, beasts, the dead, machines and plants show it)
  const mute = (d) => ['Beasts', 'Undead', 'Constructs', 'Plants', 'Aberrations'].includes(d.race) || ['hellhound', 'lemure', 'dretch'].includes(d.id);
  const pron = (cd) => (many(cd) ? { They: 'They', their: 'their', them: 'them' } : mute(G.UNITS[cd.id]) ? { They: 'It', their: 'its', them: 'it' } : ['hedge_witch'].includes(cd.id) ? { They: 'She', their: 'her', them: 'her' } : { They: 'He', their: 'his', them: 'him' });
  const said = (ev) => G.EvRoads.say(ev); // (the words of the land you are in: js/eventwords.js)
  const deserter = choiceEvent({ key: 'deserter', compact: true, side: 66, get title() { return said('road').title; }, col: '#e8dcc0', sky: '#d88a5a', top: '#1e1418', bot: '#0a0608', who: (x) => `${many(x.card) ? 'Ragged' : 'A ragged'} ${nameOf(x.card).toLowerCase()}`,
    init: () => ({ card: Object.assign(G.Traitor.onRoad(rnd), { uid: 'des', recruit: 1 }) }),
    text: (x) => { const d = G.UNITS[x.card.id], m = many(x.card), I = m ? 'us' : 'me', P1 = pron(x.card);
      const says = mute(d) ? { Undead: `${m ? 'They raise their hands' : 'It raises one hand'}, palm out, the way the living do when they have had enough.`, Constructs: `${m ? 'Their orders have' : 'Its last order has'} run out, and so has the oil. ${P1.They} ${m ? 'stand' : 'stands'} ${said('road').way} and ${m ? 'wait' : 'waits'} for new ones.`, Plants: `Half ${P1.their} leaves are torn off. ${P1.They} ${m ? 'have' : 'has'} taken root right in your path and will not let you by.` }[d.race]
        || `${P1.They} ${m ? 'limp' : 'limps'} ${said('road').out}, sore and hungry, and ${m ? 'lie' : 'lies'} down at your feet.` : `"Take ${I} in, warlord. ${m ? "We'll" : "I'll"} fight for you... anywhere's better than where ${m ? "we've" : "I've"} been."`;
      return `${says} The ${nameOf(x.card)} ${vb(x.card, 'offers', 'offer')} to join you for free.`; },
    show: (c, L, y, t, x) => { const yy = L.py + 17, hz = G.bodyPx(); G.drawOffer(c, x.card, L.px, yy, 56, 78, { time: t }); G.hit(L.px, yy, 56, 78, { info: x.card }); if (RN.canAdd(x.card) !== 'ok' && RN.canAdd(x.card) !== 'merge') G.prose(c, 'Hand full: tap a card below to sell one', L.px + 66, y + 3, L.pw - 66, { col: '#ff9a8a', h: L.ay + L.ah * S - 38 - y }); else if (RN.canAdd(x.card) === 'merge') G.txt(c, 'EVOLVES one of yours!', L.px + 66, y + 4, '#ffd23a', hz, 'left', true); },
    light: (c, L, t, x, res) => { if (G.ArtA) G.ArtA.deserter.light(c, L, t, x, res); }, art: (g, t, x, res) => { if (G.ArtA) return G.ArtA.deserter.art(g, t, x, res); sky(g, AW, 64, ['#d88a5a', '#e8a46a', '#f0c088', '#f4d4a0'], 36); ell(g, 74, 30, 7, 7, '#fff0c0'); pines(g, AW, 38, '#5a3a3a', 51, 6); ground(g, AW, 64, 39, '#8a6a42', '#9a7a52');
      poly(g, [[0, 64], [30, 39], [42, 39], [30, 64]], '#b09060'); rect(g, 70, 40, 2, 14, '#5a3a22'); rect(g, 62, 41, 12, 4, '#7a5232'); px(g, 63, 42, '#3a2414'); rect(g, 66, 47, 9, 3, '#7a5232');
      G.EventArt.deserter(g, t, x.card); },
    options: (x) => [{ label: `Take ${pron(x.card).them} in`, act: () => { const r = G.Traitor.recruit(x.card); if (!r.ok) { G.toast(r.msg, '#ff7a7a'); G.Sfx.play('deny'); return null; } G.Sfx.play(r.merged ? 'tierup' : 'buy');
      return { head: 'A new recruit', msg: r.merged ? `${pron(x.card).They} ${vb(x.card, 'joins', 'join')} ${pron(x.card).their} comrades: your ${G.UNITS[x.card.id].name} ${vb(r.merged, 'evolves', 'evolve')} to Tier ${r.merged.tier}!` : `The ${nameOf(x.card)} ${vb(x.card, 'falls', 'fall')} in with your army.`, good: true, card: r.merged || r.card }; } },
      { label: `Send ${pron(x.card).them} away`, col: '#7a4a3a', act: () => ({ head: 'You move on', msg: `${pron(x.card).They} ${mute(G.UNITS[x.card.id]) ? vb(x.card, 'watches', 'watch') + ' you go for a while, then' : vb(x.card, 'shrugs', 'shrug') + ' and'} ${vb(x.card, 'limps', 'limp')} ${said('road').off}.` }) }],
    strip: (c, t, x, res) => { if (!res && RN.canAdd(x.card) !== 'ok' && RN.canAdd(x.card) !== 'merge') G.drawHandStrip(c, t, G.H - 78, { noGems: true }); } });

  // ---- the rotten bridge (bad): pay the ferryman or lose a soldier ----
  const HOLDS = 0.6, pct = (p) => `${Math.round(p * 100)}%`;
  const bridge = choiceEvent({ key: 'bridge', get title() { return said('bridge').title; }, col: '#ff9a8a', sky: '#7a9ab8', top: '#141a22', bot: '#08080c', who: 'The ferryman',
    init: () => ({ cost: Math.min(15, Math.max(6, Math.ceil(RN.s.money / 2))) }) /* (half of what you carry, from $6 to $15: user, 28 Dec "Bridgefall event should cost a max of $15 to cross") */,
    text: (x) => `${said('bridge').span} "I'll row you across... for $${x.cost}," ${said('bridge').call}. Or you could risk ${said('bridge').it} (${pct(RN.luck(HOLDS))} it holds${RN.has('dice') ? ' with your Loaded Dice' : ''}; if it gives, your weakest unit falls). You have $${RN.s.money}.`,
    light: (c, L, t) => G.EventArtB && G.EventArtB.bridgeLight(c, L, t),
    art: (g, t, x, res) => { if (G.EventArtB) return G.EventArtB.bridge(g, t, x, res); sky(g, AW, 64, ['#7a9ab8', '#90acc4', '#a8c0d0', '#c0d0d8'], 30); pines(g, AW, 26, '#5a7a6a', 61, 10);
      rect(g, 22, 27, 56, 37, '#3a3028'); for (let y = 30; y < 58; y += 6) rect(g, 22, y, 56, 2, '#2e261f'); rect(g, 22, 27, 56, 3, '#4a3e32'); // the far wall of the gorge
      rect(g, 26, 56, 48, 8, '#2a5a8a'); for (let i = 0; i < 6; i++) px(g, 28 + ((t * 7 + i * 8) % 44), 58 + (i % 3), '#7ab0d8'); // the river far below
      poly(g, [[0, 26], [24, 26], [30, 64], [0, 64]], '#6a5844'); poly(g, [[76, 26], [100, 26], [100, 64], [70, 64]], '#6a5844'); rect(g, 0, 26, 24, 2, '#4a7a3a'); rect(g, 76, 26, 24, 2, '#4a7a3a');
      line(g, 24, 28, 28, 64, '#4e4032'); line(g, 76, 28, 72, 64, '#4e4032');
      line(g, 24, 23, 50, 30, '#7a5a3a'); line(g, 50, 30, 76, 23, '#7a5a3a'); // hand ropes
      for (let xx = 25; xx < 75; xx += 4) { const yy = 27 + Math.round(Math.sin(((xx - 24) / 52) * Math.PI) * 4); if (xx < 42 || xx > 58 || (xx === 49 && !res)) rect(g, xx, yy, 3, 1, '#9a7a50'); else if (xx === 45) line(g, xx, yy, xx + 1, yy + 6, '#7a5a3a'); }
      if (G.EventArt) G.EventArt.ferry(g, t); else { rect(g, 44, 58, 12, 2, '#7a5a3a'); ell(g, 50, 55, 1, 1, '#c8a080'); rect(g, 49, 56, 2, 2, '#4a5a6a'); line(g, 52, 57, 55, 52, '#8a6a42'); } }, // the ferryman on his raft, far below
    options: (x) => [{ label: `Pay  $${x.cost}`, disabled: RN.s.money < x.cost, act: () => { if (RN.s.money < x.cost) return null; RN.s.money -= x.cost; G.Sfx.play('coin'); return { head: 'Across safely', msg: `The ferryman takes his $${x.cost} ${said('bridge').row}`, bad: true }; } },
      { label: `Risk ${said('bridge').it}`, col: '#9a5a3a', act: () => { const l = units(), v = weakest(l); if (!v || rnd() < RN.luck(HOLDS)) return { head: 'Made it!', msg: said('bridge').made, good: true }; RN.s.hand.splice(RN.s.hand.indexOf(v), 1); G.Sfx.play('thud'); return { head: said('bridge').snap, msg: `Your ${nameOf(v)} ${vb(v, 'plunges', 'plunge')} ${said('bridge').into} and ${vb(v, 'is', 'are')} ${said('bridge').lost}. (The card is lost.)`, bad: true, card: v }; } }] });

  // ---- the blessed fountain (good): a random unit evolves ----
  const font = () => G.ArtA.fountain.words(); // (what it is in this land: js/eventart_holy.js)
  const fountain = choiceEvent({ key: 'fountain', get title() { return font().title; }, col: '#9ad8ff', sky: '#8ac0e8', top: '#121c26', bot: '#06080c',
    text: () => `${font().text} (One random unit evolves a tier; if none can, the ${font().what} leaves you a gemstone.)`,
    art: (g, t, x, res) => { if (G.ArtA) return G.ArtA.fountain.art(g, t, x, res); sky(g, AW, 64, ['#8ac0e8', '#a0d0f0', '#b8dcf4', '#d0e8f8'], 30); rect(g, 0, 30, AW, 34, '#8a8478'); for (let y = 32; y < 64; y += 5) for (let xx = (y % 10 ? 0 : 6); xx < AW; xx += 12) rect(g, xx, y, 11, 4, '#9a9488');
      for (let i = 0; i < 6; i++) { const ix = hash(i + 70) * AW; line(g, ix, 30, ix + 3, 44, '#3a7a3a'); px(g, ix + 1, 34, '#5a9a4a'); }
      ell(g, 50, 54, 22, 6, '#6a6a72'); ell(g, 50, 52, 19, 4, '#3a8ad0'); ell(g, 50, 51, 15, 2, '#6ab8f0'); rect(g, 47, 36, 6, 16, '#7a7a84'); rect(g, 47, 36, 2, 16, '#9a9aa4'); ell(g, 50, 36, 7, 3, '#8a8a94'); ell(g, 49, 35, 5, 1.5, '#a4a4ae');
      if (G.EventArt) G.EventArt.maiden(g, t); else for (let i = 0; i < 7; i++) { const ph = (t * 0.9 + i / 7) % 1, a = i * 0.9; px(g, 50 + Math.cos(a) * 6 * ph, 34 - Math.sin(ph * Math.PI) * 8 + ph * 14, '#bfe8ff'); }
      for (let i = 0; i < 6; i++) if (Math.sin(t * 4 + i * 1.3) > 0.4) px(g, 32 + hash(i + 90) * 36, 44 + hash(i + 95) * 10, '#ffffff'); },
    light: (c, L, t, x, res) => G.ArtA ? G.ArtA.fountain.light(c, L, t, x, res) : glow(c, L.ax + 50 * S, L.ay + (50 + L.oy) * S, 80, 'rgba(120,200,255,A)', 0.25),
    options: () => [{ label: 'Drink', act: () => { const l = units().filter((cd) => (cd.tier || 1) < G.topTier() && G.UNITS[cd.id].rarity !== 'mythic');
      if (!l.length) { const gem = G.rollGem('found', rnd); RN.s.gems.push(gem); G.Sfx.play('gem'); return { head: 'A gift', msg: `None of your units can grow stronger, so the ${font().stuff} leaves ${an(G.gemInfo(gem).name)} gemstone in the basin.`, good: true, gem }; }
      const v = pick(l); v.tier = (v.tier || 1) + 1; G.Sfx.play('tierup'); return { head: 'Strength flows', msg: `Your ${G.UNITS[v.id].name} ${vb(v, 'drinks deep and evolves', 'drink deep and evolve')} to Tier ${v.tier}!`, good: true, card: v }; } },
      { label: 'Walk on', col: '#7a4a3a', act: () => ({ head: 'You move on', msg: font().bye }) }] });

  // ---- the plague village (bad): lose a soldier (for a gem) or lose gold ----
  const plague = choiceEvent({ key: 'plague', get title() { return said('plague').title; }, col: '#b8e07a', sky: '#5a4a3a', top: '#141810', bot: '#060806',
    init: () => ({ toll: Math.min(RN.s.money, 12) }),
    text: (x) => `${said('plague').scene} ${said('plague').fate} (${said('plague').folk} give a gemstone one rarity higher); going around ${said('plague').round} costs $${x.toll} in lost supplies. You have $${RN.s.money}.`,
    art: (g, t, x, res) => { if (G.EventArtB) return G.EventArtB.plague(g, t, x, res); sky(g, AW, 64, ['#3a3428', '#4a4232', '#5a5038', '#6a5e40'], 34); ground(g, AW, 64, 40, '#3a3a24', '#4a4a2e');
      for (const [hx, hw, k] of [[6, 20, 0], [36, 24, 1], [68, 18, 2]]) { // timber-framed cottages under sagging thatch, doors daubed with the red cross of the sick
        rect(g, hx, 30, hw, 12, '#8a7a5e'); rect(g, hx, 30, 2, 12, '#9e8e70'); rect(g, hx + hw - 2, 30, 2, 12, '#6a5c44');
        for (const bx2 of [hx, hx + hw - 1, hx + (hw >> 1)]) rect(g, bx2, 30, 1, 12, '#3a2a1c'); rect(g, hx, 30, hw, 1, '#3a2a1c'); line(g, hx + 1, 31, hx + (hw >> 1) - 1, 40, '#4a3424'); // beams
        poly(g, [[hx - 3, 31], [hx + hw / 2, 19 + (k % 2)], [hx + hw + 3, 31]], '#6a5230'); poly(g, [[hx - 3, 31], [hx + hw / 2, 19 + (k % 2)], [hx + hw / 2 - 2, 31]], '#86683c'); // thatch, lit side
        for (let i = 0; i < 6; i++) line(g, hx + 1 + i * (hw / 6), 30, hx + hw / 2 + (i - 3) * 0.6, 22 + (k % 2), '#5a4426'); rect(g, hx - 3, 30, hw + 6, 1, '#4a3820'); // straw strokes, the eaves
        const dx2 = hx + (hw >> 1) - 2; rect(g, dx2, 35, 4, 7, '#2a1e16'); line(g, dx2, 35, dx2 + 3, 41, '#b0302a'); line(g, dx2 + 3, 35, dx2, 41, '#b0302a'); // a door marked with a cross
        rect(g, hx + 3, 33, 3, 3, '#1a140e'); line(g, hx + 2, 34, hx + 6, 33, '#7a5a3a'); px(g, hx + 4, 34, '#d8b040'); // a boarded window, a candle behind it
        rect(g, hx + hw - 5, 21 + (k % 2), 3, 5, '#5a4a40'); }
      for (let i = 0; i < 9; i++) { const ph = (t * 0.25 + i / 9) % 1, fx2 = (hash(i + 5) * AW + t * 3) % AW, fy2 = 38 - ph * 26, r2 = 2 + ph * 3; ell(g, fx2, fy2, r2 + 1, r2, ph < 0.6 ? '#7a9044' : '#5e6c3a'); ell(g, fx2 - 1, fy2 - 1, r2 - 1, r2 - 1, ph < 0.6 ? '#9ab25a' : '#6e7e44'); }
      for (const [bx2, by2] of [[24, 19], [55, 18], [82, 19]]) { px(g, bx2, by2, '#141014'); px(g, bx2 - 1, by2 - 1 + (Math.sin(t * 3 + bx2) > 0.8 ? 0 : 1), '#141014'); px(g, bx2 + 1, by2 - 1, '#141014'); }
      if (G.EventArt) G.EventArt.doctor(g, t); }, // a beaked plague doctor keeps watch at the edge of the village
    light: (c, L, t) => { if (G.EventArtB) return G.EventArtB.plagueLight(c, L, t); glow(c, L.ax + 50 * S, L.ay + (34 + L.oy) * S, 110, 'rgba(150,200,80,A)', 0.15); glow(c, L.ax + 95 * S, L.ay + (48 + L.oy) * S, 34 + Math.sin(t * 6) * 3, 'rgba(140,255,110,A)', 0.3); },
    options: (x) => [{ label: said('plague').tend, disabled: (() => { const l = units(); if (!l.length) return true; const rk = (cd) => G.RAR[G.UNITS[cd.id].rarity].idx * 3 + (cd.tier || 1), lo = Math.min(...l.map(rk)); return !l.some((cd) => rk(cd) === lo && RN.canTake(cd)); })(), act: () => { const l = units(); const v = weakest(l); if (!v) return null; RN.s.hand.splice(RN.s.hand.indexOf(v), 1); const gem = gemUp(G.UNITS[v.id].rarity); RN.s.gems.push(gem); // a gem one rarity up
      return { head: said('plague').head, msg: `Your ${nameOf(v)} ${vb(v, ...said('plague').stay)}. T${said('plague').folk.slice(1)} press ${an(G.RAR[gem].name)} gemstone into your hand.`, bad: true, card: v, gem }; } },
      { label: `Go around  -$${x.toll}`, col: '#7a4a3a', act: () => { RN.s.money -= x.toll; const w = said('plague'); return { head: w.round[0].toUpperCase() + w.round.slice(1), msg: x.toll ? `The detour ${w.round} costs you $${x.toll} in ${w.spoilt} supplies.` : w.none, bad: !!x.toll }; } }] });

  const FS = (ev) => (G.EvFolk && G.EvFolk.say[ev] && G.EvFolk.say[ev][G.EvLand.world()]) || {}; // (who stands there in this world, and how he talks: js/eventart_gob.js, _trick.js, _dwarf.js, _trader.js)
  // ---- the drunk dwarf (risky): arm-wrestle with your strongest unit, $10 bet ----
  const dwarf = choiceEvent({ key: 'dwarf', title: () => FS('dwarf').title || 'The Drunk Dwarf', col: '#ffb070', sky: '#2a1a12', top: '#1a100a', bot: '#080404', who: () => FS('dwarf').who || 'Borin Ironbelly',
    init: () => { const l = units(); let best = null, ba = -1; for (const cd of l) { const a = G.tierStats(G.UNITS[cd.id], cd.tier || 1).atk; if (a > ba) { ba = a; best = cd; } } return { champ: best, chance: Math.max(0.3, Math.min(0.7, 0.3 + (best ? ba : 0) / 150)) }; },
    text: (x) => `${FS('dwarf').call || '"HAH! Arm-wrestle me, warlord!'} Put up yer strongest. Ten gold says I win!" ${x.champ ? `Your champion: ${nameOf(x.champ)} (${pct(RN.luck(x.chance))} to win${RN.has('dice') ? ' with your Loaded Dice' : ''}).` : `You have no champion: you'll have to wrestle him yourself (${pct(RN.luck(x.chance))}${RN.has('dice') ? ' with your Loaded Dice' : ''}).`} Win and he pays $25. You have $${RN.s.money}.`,
    art: (g, t, x, res) => { if (G.EventArtB) return G.EventArtB.dwarf(g, t, x, res); rect(g, 0, -16, AW, 80, '#3a2416'); for (let xx = 0; xx < AW; xx += 10) { rect(g, xx, -16, 1, 80, '#2a1a10'); rect(g, xx + 1, -16, 1, 80, '#46301e'); } rect(g, 0, 40, AW, 24, '#4a3020');
      // the tavern wall: a shelf of bottles, a battered round shield, a hanging lantern
      rect(g, 74, 4, 24, 2, '#5a3a22'); rect(g, 74, 6, 24, 1, '#2a1a10'); for (let i = 0; i < 5; i++) { const bx2 = 76 + i * 4, bh = 4 + (i % 3); rect(g, bx2, 4 - bh, 3, bh, ['#3a6a3a', '#7a3a2a', '#3a4a7a', '#8a6a2a', '#5a3a6a'][i]); px(g, bx2, 4 - bh, '#d8e8d0'); rect(g, bx2 + 1, 2 - bh, 1, 2, '#6a4a2a'); }
      ell(g, 12, 10, 8, 8, '#2a1a10'); ell(g, 12, 10, 7, 7, '#6a6a74'); ell(g, 12, 10, 6, 6, '#8a5a32'); for (const xx of [8, 11, 14]) rect(g, xx, 4, 1, 12, '#6a4222'); ell(g, 11, 8, 3, 2, '#a06e40'); ell(g, 12, 10, 2, 2, '#9a9aa4'); px(g, 11, 9, '#e0e0ea'); line(g, 7, 13, 10, 15, '#2a1a10'); // a battered round shield: iron rim, oak planks, a boss
      rect(g, 26, 21, 5, 1, '#3a3a42'); rect(g, 28, 18, 1, 3, '#3a3a42'); rect(g, 27, 14, 2, 5, '#e8e0c8'); px(g, 27, 13 - (Math.sin(t * 8) > 0 ? 1 : 0), '#ffb040'); px(g, 28, 12, Math.sin(t * 11) > 0 ? '#ffd84a' : '#ff8a1a'); // a candle in an iron sconce
      if (G.EventArt) G.EventArt.dwarf(g, t, x, res); },
    light: (c, L, t) => G.EventArtB ? G.EventArtB.dwarfLight(c, L, t) : glow(c, L.ax + 28 * S, L.ay + (13 + L.oy) * S, 80 + Math.sin(t * 8) * 5, 'rgba(255,170,80,A)', 0.25),
    options: (x) => [{ label: 'Wrestle  $10', disabled: RN.s.money < 10, act: () => { if (RN.s.money < 10) return null; RN.s.money -= 10; G.Sfx.play('thud');
      if (rnd() < RN.luck(x.chance)) { RN.s.money += 35; G.Sfx.play('coin'); return { head: 'Victory!', msg: `${x.champ ? `Your ${G.UNITS[x.champ.id].name} ${vb(x.champ, 'slams', 'slam')}` : 'You slam'} his fist to the table! ${FS('dwarf').roar || 'Borin roars'} with laughter and pays up: +$25.`, good: true }; }
      return { head: 'Slammed!', msg: FS('dwarf').bend || 'Borin bends your arm flat and pockets your ten gold. "Again sometime!"', bad: true }; } },
      { label: 'Decline', col: '#7a4a3a', act: () => ({ head: 'You move on', msg: FS('dwarf').bah || '"Bah! Cowards, the lot of ye!" he bellows after you.' }) }] });

  // ---- the gem trader (mixed): trade one of your units for a gem one grade finer ----
  const trader = choiceEvent({ key: 'trader', compact: true, title: () => FS('trader').title || 'The Gem Trader', col: '#7ad8ff', sky: '#c89a6a', top: '#1a1410', bot: '#080604', who: () => FS('trader').who || 'Mirza the Collector',
    init: () => ({ sel: null }),
    text: (x) => `${FS('trader').call || '"Fine soldiers!'} I'll trade you a gemstone one grade finer than any warrior you give me." Tap one of your units below${x.sel ? `: ${nameOf(x.sel)} for ${an(G.RAR[gemUp(G.UNITS[x.sel.id].rarity)].name)} gem` : ''}. (Mythics are not for sale.)`,
    show: (c, L, y, t, x) => { if (x.sel) { const gem = gemUp(G.UNITS[x.sel.id].rarity); if (G.gemIcon[gem]) G.drawGem(c, gem, L.px, Math.min(y + 2, L.ay + L.ah * S - 74), 28, t); } },
    light: (c, L, t, x, res) => { if (G.ArtA) G.ArtA.trader.light(c, L, t, x, res); }, art: (g, t, x, res) => { if (G.ArtA) return G.ArtA.trader.art(g, t, x, res); sky(g, AW, 64, ['#c89a6a', '#d8ae7a', '#e8c48e', '#f0d4a0'], 34); ground(g, AW, 64, 40, '#a08050', '#b09060');
      rect(g, 24, 30, 44, 16, '#7a5232'); for (let i = 0; i < 6; i++) rect(g, 22 + i * 8, 20, 8, 6, i % 2 ? '#c83a3a' : '#e8d8b0'); poly(g, [[20, 26], [70, 26], [66, 30], [24, 30]], '#a0302a');
      ell(g, 30, 50, 5, 5, '#4a3020'); ell(g, 62, 50, 5, 5, '#4a3020'); px(g, 30, 50, '#8a6a42'); px(g, 62, 50, '#8a6a42');
      const cols = ['#4cc05a', '#3d8bff', '#b04dff', '#ffc531', '#ff3d5e']; cols.forEach((col, i) => { rect(g, 28 + i * 7, 33, 4, 3, col); if (Math.sin(t * 3 + i) > 0.7) px(g, 29 + i * 7, 33, '#ffffff'); });
      if (G.EventArt) G.EventArt.trader(g, t); else person(g, 78, 56, { skin: '#c8905a', robe: '#3a5a8a', robeD: '#2a4266', hood: '#e8d8b0', beard: '#2a2018' }); },
    options: (x) => [{ label: 'Trade', disabled: !x.sel || !RN.canTake(x.sel), act: () => { const v = x.sel; if (!v || !RN.s.hand.includes(v) || !RN.canTake(v)) return null; const gem = gemUp(G.UNITS[v.id].rarity); RN.s.hand.splice(RN.s.hand.indexOf(v), 1); RN.s.gems.push(gem); G.Sfx.play('gem');
      return { head: 'A fair trade?', msg: `${FS('trader').leads || 'Mirza leads'} your ${nameOf(v)} away and hands you ${an(G.RAR[gem].name)} gemstone. Tap it in your hand to evolve a unit or spell of that rarity.`, gem }; } },
      { label: 'No deal', col: '#7a4a3a', act: () => ({ head: 'You move on', msg: FS('trader').bye || '"Another time, perhaps!"' }) }],
    strip: (c, t, x, res) => { if (res) return; G.drawHandStrip(c, t, G.H - 78, { noGems: true, onCard: (cd) => { if (cd.kind === 'spell' || G.UNITS[cd.id].rarity === 'mythic') { G.Sfx.play('deny'); return; } x.sel = x.sel === cd ? null : cd; G.Sfx.play('cardSelect'); }, dim: (cd) => cd.kind === 'spell' || G.UNITS[cd.id].rarity === 'mythic', selected: x.sel });
    } });

  G.EventsTest = { trickRarity, trickCards, coin: () => (rnd() < 0.5 ? 'heads' : 'tails') };

  G.GoblinCoinScene = goblinScene; G.TricksterScene = trickScene;
  G.EV = { low, blit, rect, px, ell, line, poly, hash, sky, stars, pines, ground, fire, glow, frame, say, choices, onward, mkScene, relicIcon, unowned, S, AW, AH };

  G.addEvent({ id: 'cache', name: 'Supply Cache', weight: 26, kind: 'good', scene: (keep) => G.EventScene({ keep }) });
  G.addEvent({ id: 'goblin', name: "The Old Goblin's Coin", weight: 10, kind: 'risky', ok: () => RN.s.money > 0 || RN.s.relics.length > 0, scene: (keep) => goblinScene(null, keep) });
  G.addEvent({ id: 'trickster', name: "The Trickster's Cards", weight: 7, kind: 'risky', scene: trickScene });
  // (user, 28 Dec: "Make it so the healer that buffs your team from a random event only occurs before a fortress or stage boss": where a road from here leads straight to one)
  const strongNext = () => { const M = RN.s.map, last = RN.s.stage >= G.BIOMES.length - 1; /* (never before the final boss: user, 28 Dec) */ return !!M && M.edges.some(([a, b]) => a === RN.s.node && M.nodes.some((n) => n.id === b && (n.type === 'elite' || (n.type === 'boss' && !last)))); };
  G.addEvent({ id: 'healer', name: 'The Wandering Healer', weight: 7, kind: 'good', ok: strongNext, scene: healer });
  G.addEvent({ id: 'shrine', name: 'The Cursed Shrine', weight: 5, kind: 'risky', ok: () => unowned().length > 0, scene: shrine });
  G.addEvent({ id: 'deserter', name: 'A Deserter on the Road', weight: 8, kind: 'good', scene: deserter });
  G.addEvent({ id: 'bridge', name: 'The Rotten Bridge', weight: 6, kind: 'bad', scene: bridge });
  G.addEvent({ id: 'fountain', name: 'The Blessed Fountain', weight: 6, kind: 'good', scene: fountain });
  G.addEvent({ id: 'plague', name: 'The Plague Village', weight: 5, kind: 'bad', minStage: 1, scene: plague });
  G.addEvent({ id: 'dwarf', name: 'The Drunk Dwarf', weight: 7, kind: 'risky', scene: dwarf });
  G.addEvent({ id: 'trader', name: 'The Gem Trader', weight: 6, kind: 'risky', ok: () => units().some((cd) => G.UNITS[cd.id].rarity !== 'mythic' && RN.canTake(cd)), scene: trader }); // (he only comes when he could really take one: never when you have a single unit, user 30 Dec)
  // the shared event layout and pixel helpers, for events that live in their own files (js/bush.js)
  G._EV = { S, AW, AH, goblinCamp: drawGoblinCamp, art, frame, blitArt, clipArt, say, choices, onward, mkScene, relicIcon, unowned, sky, pines, ground, hash, rect, px, ell, line, poly };
})();
