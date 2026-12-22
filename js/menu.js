// ===== WARCAMP — menu overlay (settings, back to main menu), the encyclopedia, and full-screen margins =====
// G.overlay is a modal layer drawn over the current scene; while it is open the scene is paused and gets no input.
//   G.Menu.open() / G.Menu.settings() / G.Menu.codex()     open the in-run menu, the settings panel, the encyclopedia
//   G.Menu.button(c)                                        the small menu plaque in the top-left corner of every scene
//   G.drawBleed(c)                                          fills the screen margins around the 640x360 play area
(() => {
  const pct = (v) => Math.round(v * 100) + '%';
  const MUSIC_MAX = 0.35;
  const dim = (c) => { c.fillStyle = 'rgba(8,4,10,0.74)'; c.fillRect(0, 0, G.W, G.H); };
  const block = () => G.hit(-400, -400, G.W + 800, G.H + 800, { click: () => {} });

  // ---------- slider: a wooden track with a brass knob; drag or tap anywhere on it ----------
  G.slider = (c, x, y, w, v, onChange, o = {}) => {
    const ty = Math.round(y), hov = G.over(x - 8, ty - 9, w + 16, 18) || (G.input.drag && G.input.drag.slider === o.id);
    v = Math.max(0, Math.min(1, v));
    c.fillStyle = '#140c10'; c.fillRect(x - 1, ty - 4, w + 2, 8);
    c.fillStyle = '#3a2a22'; c.fillRect(x, ty - 3, w, 6);
    c.fillStyle = o.off ? '#6a6070' : (o.col || '#ffa630'); c.fillRect(x, ty - 3, Math.round(w * v), 6);
    c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(x, ty - 3, Math.round(w * v), 1);
    for (let i = 1; i < 4; i++) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x + Math.round(w * i / 4), ty - 3, 1, 6); }
    const kx = Math.round(x + w * v);
    c.fillStyle = '#140c10'; c.fillRect(kx - 5, ty - 8, 10, 16);
    c.fillStyle = hov ? '#fff0a8' : '#e2b450'; c.fillRect(kx - 4, ty - 7, 8, 14);
    c.fillStyle = '#9a6a20'; c.fillRect(kx - 4, ty + 4, 8, 3); c.fillStyle = '#fff6c8'; c.fillRect(kx - 4, ty - 7, 8, 1);
    const set = (px) => onChange(Math.max(0, Math.min(1, (px - x) / w)));
    G.hit(x - 10, ty - 10, w + 20, 20, { down: (px) => { set(px); G.input.drag = { slider: o.id, move: (mx) => set(mx), drop: () => {} }; } });
  };

  // a small square icon button (speaker / note) that toggles mute
  function muteBtn(c, x, y, kind, on, fn) {
    const hov = G.over(x, y, 20, 20);
    c.fillStyle = '#140c10'; c.fillRect(x - 1, y - 1, 22, 22); c.fillStyle = hov ? '#5a4436' : '#3a2a22'; c.fillRect(x, y, 20, 20);
    c.fillStyle = on ? (hov ? '#fff0a8' : '#f0e4c8') : '#7a7088';
    const X = x + 4, Y = y + 4;
    if (kind === 'music') { c.fillRect(X + 2, Y + 8, 4, 4); c.fillRect(X + 5, Y + 1, 1, 9); c.fillRect(X + 5, Y + 1, 6, 2); c.fillRect(X + 10, Y + 1, 1, 9); c.fillRect(X + 7, Y + 8, 4, 3); }
    else { c.fillRect(X, Y + 4, 3, 4); c.beginPath(); c.moveTo(X + 3, Y + 4); c.lineTo(X + 7, Y + 1); c.lineTo(X + 7, Y + 11); c.lineTo(X + 3, Y + 8); c.fill(); if (on) { c.fillRect(X + 9, Y + 4, 1, 4); c.fillRect(X + 11, Y + 2, 1, 8); } }
    if (!on) { c.strokeStyle = '#ff5a5a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 3, y + 17); c.lineTo(x + 17, y + 3); c.stroke(); }
    G.hit(x - 2, y - 2, 24, 24, { click: fn });
  }

  // ---------- the settings rows, shared by the in-run menu and the title's settings panel ----------
  function settingsRows(c, PX, y, PW) {
    const M = G.Music, sx = PX + 142, sw = PW - 142 - 56;
    G.txt(c, 'Music', PX + 46, y, '#f0e4c8', 12, 'left', true);
    muteBtn(c, PX + 16, y - 10, 'music', !(M && M.muted), () => M && M.toggle());
    G.slider(c, sx, y, sw, M ? M.volume / MUSIC_MAX : 0.5, (v) => { if (M) { M.volume = v * MUSIC_MAX; if (M.muted && v > 0) M.toggle(); } }, { id: 'music', off: M && M.muted });
    G.txt(c, M && !M.muted ? pct(M.volume / MUSIC_MAX) : 'Off', sx + sw + 12, y, '#cfc6d8', 11, 'left', true);
    y += 34;
    G.txt(c, 'Sound effects', PX + 46, y, '#f0e4c8', 12, 'left', true);
    muteBtn(c, PX + 16, y - 10, 'sfx', !G.Sfx.muted, () => G.Sfx.toggle());
    let lastPing = 0;
    G.slider(c, sx, y, sw, G.Sfx.volume, (v) => { G.Sfx.volume = v; if (G.Sfx.muted && v > 0) G.Sfx.toggle(); const n = performance.now(); if (n - lastPing > 120) { lastPing = n; G.Sfx.play('cardHover'); } }, { id: 'sfx', off: G.Sfx.muted });
    G.txt(c, !G.Sfx.muted ? pct(G.Sfx.volume) : 'Off', sx + sw + 12, y, '#cfc6d8', 11, 'left', true);
    y += 30;
    G.txt(c, 'Fullscreen', PX + 46, y, '#f0e4c8', 12, 'left', true);
    const fs = G.isFullscreen();
    G.button(c, fs ? 'On' : 'Off', sx, y - 11, 64, 22, fs ? '#3d8b4a' : '#5a4a6a', G.toggleFullscreen, { size: 11 });
    if (G.standalone) G.txt(c, 'Installed app', sx + 74, y, '#9a90a8', 10, 'left');
    y += 30;
    G.txt(c, 'Auto fullscreen', PX + 46, y, '#f0e4c8', 12, 'left', true);
    const af = G.autoFullscreen ? G.autoFullscreen() : false;
    G.button(c, af ? 'On' : 'Off', sx, y - 11, 64, 22, af ? '#3d8b4a' : '#5a4a6a', () => G.autoFullscreen && G.autoFullscreen(!af), { size: 11 });
    G.txt(c, 'phones, on first tap', sx + 74, y, '#9a90a8', 10, 'left');
    y += 30; // which card borders to use (js/pixframe.js)
    G.txt(c, 'Card borders', PX + 46, y, '#f0e4c8', 12, 'left', true);
    G.CARD_FRAMES.forEach(([id, name], i) => G.button(c, name, sx + i * 74, y - 11, 68, 22, G.CARD_FRAME === id ? '#3d8b4a' : '#5a4a6a', () => { G.setCardFrame(id); G.Sfx.play('cardHover'); }, { size: 9.5 }));
    return y + 22;
  }

  function panelFrame(c, PX, PY, PW, PH, title) {
    G.panel(c, PX, PY, PW, PH, '#2a1d18', '#140c10', '#c9a050');
    G.hit(PX, PY, PW, PH, { click: () => {} });
    G.txt(c, title, PX + PW / 2, PY + 20, '#ffd23a', 17, 'center', true, true);
    c.fillStyle = 'rgba(201,160,80,0.45)'; c.fillRect(PX + 20, PY + 36, PW - 40, 1);
  }

  // ---------- in-run menu ----------
  function menuOverlay() {
    let confirm = false;
    const o = {
      back() { if (confirm) confirm = false; else G.overlay = null; },
      draw(c, t) {
        dim(c); G.hit(-400, -400, G.W + 800, G.H + 800, { click: () => (G.overlay = null) });
        const PW = 316, PH = confirm ? 150 : 314, PX = Math.round((G.W - PW) / 2), PY = Math.round((G.H - PH) / 2);
        if (confirm) {
          panelFrame(c, PX, PY, PW, PH, 'Return to main menu?');
          G.wrap(c, G.scene && G.scene.sandbox ? 'Leave the sandbox? Your setup is not saved.' : 'Your run is kept: Continue brings you right back here. If you close the game itself, a battle in progress starts over.', PX + PW / 2, PY + 58, PW - 40, 11, '#e8dcc0', 1.3, 'center');
          G.button(c, 'Main Menu', PX + 24, PY + PH - 40, 128, 28, '#c0402a', () => { G.overlay = null; G.popup = null; G.handSel = null; if (G.tip) { G.tip.sticky = null; G.tip.info = null; } if (G.park) G.park(); G.go(G.TitleScene()); }, { size: 13 });
          G.button(c, 'Cancel', PX + PW - 24 - 128, PY + PH - 40, 128, 28, '#5a4a6a', () => (confirm = false), { size: 13 });
          return;
        }
        panelFrame(c, PX, PY, PW, PH, 'Menu');
        const y = settingsRows(c, PX, PY + 60, PW);
        c.fillStyle = 'rgba(201,160,80,0.3)'; c.fillRect(PX + 20, y - 4, PW - 40, 1);
        const bw = (PW - 48 - 10) / 2;
        G.button(c, 'Resume', PX + 24, y + 8, bw, 28, '#3d8b4a', () => (G.overlay = null), { size: 13 });
        G.button(c, 'Encyclopedia', PX + 34 + bw, y + 8, bw, 28, '#3d6bff', () => G.Menu.codex(() => (G.overlay = menuOverlay())), { size: 12 });
        const locked = G.scene && G.scene.noQuit;
        G.button(c, 'Main Menu', PX + 24, y + 44, PW - 48, 26, '#9a3a2a', () => (confirm = true), { size: 12, disabled: locked });
        if (locked) G.txt(c, 'Finish opening this pack first', PX + PW / 2, y + 80, '#ffb070', 10, 'center');
      },
    };
    return o;
  }

  // ---------- settings panel (from the title screen) ----------
  function settingsOverlay() {
    return {
      back() { G.overlay = null; },
      draw(c) {
        dim(c); G.hit(-400, -400, G.W + 800, G.H + 800, { click: () => (G.overlay = null) });
        const PW = 316, PH = 286, PX = Math.round((G.W - PW) / 2), PY = Math.round((G.H - PH) / 2);
        panelFrame(c, PX, PY, PW, PH, 'Settings');
        const y = settingsRows(c, PX, PY + 60, PW);
        G.button(c, 'Done', PX + PW / 2 - 64, y + 6, 128, 26, '#3d8b4a', () => (G.overlay = null), { size: 13 });
      },
    };
  }

  // ---------- encyclopedia ----------
  const RACE_ORDER = ['Goblins', 'Orcs', 'Humans', 'Elves', 'Dragonkind', 'Beasts', 'Plants', 'Giants', 'Constructs', 'Undead', 'Demons', 'Aberrations', 'Angels'];
  const rIdx = (r) => { const i = RACE_ORDER.indexOf(r); return i < 0 ? 99 : i; };
  const rarIdx = (r) => (G.RAR[r] ? G.RAR[r].idx : 0);
  function lists() {
    const U = Object.entries(G.UNITS).filter(([, d]) => !d.noCodex).map(([id, d]) => ({ id, d })); // (noCodex: e.g. the bush's goblins, js/bush.js)
    const sortU = (a, b) => rIdx(a.d.race) - rIdx(b.d.race) || rarIdx(a.d.rarity) - rarIdx(b.d.rarity) || (a.d.cost || 0) - (b.d.cost || 0) || a.d.name.localeCompare(b.d.name);
    const units = U.filter((u) => !u.d.hidden).sort(sortU), summons = U.filter((u) => u.d.hidden).sort(sortU);
    const spells = Object.entries(G.SPELLS).map(([id, d]) => ({ id, d, spell: true })).sort((a, b) => rarIdx(a.d.rarity) - rarIdx(b.d.rarity) || a.d.name.localeCompare(b.d.name));
    return { units, summons, spells, items: itemList() };
  }
  // everything else a run can hand you: relics, evolve gems, booster packs, the spell scroll, the muster horn
  // ({ id, kind, grp, d: { name }, item | pack }); ids match the item flavor lines (js/flavor.js G.FLAVOR.i)
  function itemList() {
    const out = [];
    for (const r of Object.values(G.RELICS || {})) out.push({ id: r.id, kind: 'relic', grp: 'Relics', item: { type: 'relic', id: r.id }, d: { name: r.name } });
    for (const R of G.RARITIES || []) if (R.id !== 'mythic') out.push({ id: 'gem_' + R.id, kind: 'gem', grp: 'Gems', item: { type: 'gem', rarity: R.id }, d: { name: `${R.name} Gemstone`, rarity: R.id } });
    out.push({ id: 'gem_prismatic', kind: 'gem', grp: 'Gems', item: { type: 'gem', rarity: 'prismatic' }, d: { name: 'Prismatic Gemstone', rarity: 'mythic' } }); // fits any rarity
    for (const [kind, jumbo] of [['unit', false], ['unit', true], ['spell', false], ['spell', true]])
      out.push({ id: `pack_${kind}${jumbo ? '_jumbo' : ''}`, kind: 'pack', grp: 'Packs', pack: { kind, jumbo }, d: { name: `${jumbo ? 'Jumbo ' : ''}${kind === 'spell' ? 'Magic' : 'Creature'} Pack` } });
    for (const kind of ['unit', 'spell']) out.push({ id: `pack_${kind}_elite`, kind: 'pack', grp: 'Packs', pack: { kind, jumbo: true, elite: true }, d: { name: `Elite ${kind === 'spell' ? 'Magic' : 'Creature'} Pack` } });
    if (G.RELIC_PACK) out.push({ id: 'pack_relic', kind: 'pack', grp: 'Packs', pack: { kind: 'relic' }, d: { name: 'Relic Pack' } });
    out.push({ id: 'scroll', kind: 'scroll', grp: 'Other', item: { type: 'scroll' }, d: { name: 'Spell Scroll' } });
    out.push({ id: 'muster', kind: 'muster', grp: 'Other', item: { type: 'muster' }, d: { name: 'Muster Horn' } });
    return out;
  }
  // Opening the encyclopedia used to freeze for a moment: every card on its first page built its frame and its art
  // before anything showed. Now a card that hasn't been drawn here before is drawn only while the frame's small time
  // budget lasts (the first one always is); the rest wait a frame or two as a faint slot, so the page shows at once and
  // fills in, in reading order. (codexSeen: cards drawn here this visit, which are cheap from then on. bdWarm: the dim
  // backdrop's texture is built, which on the first opening waits for the second frame and fades in.)
  const codexSeen = new Set(); let bdWarm = false;
  // opts.pick(item, tier): picker mode (sandbox) - tapping a card chooses it instead of opening its sheet; no spells tab
  function codexOverlay(onBack, opts = {}) {
    const L = lists(), st = { tab: 'units', tier: opts.tier || 1, race: 'All', scroll: 0, sel: -1 };
    const CW = opts.pick ? 74 : 58, CH = opts.pick ? 102 : 80, GAP = 10, TOP = 60; // (picking for the sandbox: bigger cards, their numbers in full)
    let COLS = 9, GX = 0, builtW = 0, items = [], layout = [], contentH = 0, vel = 0; // columns follow the screen width
    let nFrame = 0, bdT = null; // (frames drawn; when the backdrop first showed, for its fade-in)
    const pickInfo = new Map(); // one card object per unit + tier, so its hover details hold still
    const card = (it) => (it.spell ? { id: it.id, kind: 'spell', tier: st.tier, uid: 'cx_' + it.id } : { id: it.id, kind: 'unit', tier: st.tier, uid: 'cx_' + it.id });
    const groupOf = (it) => (it.kind ? it.grp : it.spell ? G.RAR[it.d.rarity].name : it.d.race); // section heads: race / spell rarity / item kind
    const rebuild = () => {
      builtW = G.W; COLS = Math.max(6, Math.floor((G.W - 20 + GAP) / (CW + GAP))); GX = Math.round((G.W - (COLS * CW + (COLS - 1) * GAP)) / 2);
      const src = L[st.tab]; items = st.tab === 'spells' || st.race === 'All' ? src : src.filter((u) => groupOf(u) === st.race);
      layout = []; let y = 0, col = 0, lastRace = null;
      items.forEach((it, i) => {
        const group = groupOf(it);
        if (group !== lastRace && (st.race === 'All' || st.tab === 'spells')) { if (col) { y += CH + GAP; col = 0; } layout.push({ head: group, y, n: items.filter((u) => groupOf(u) === group).length }); y += 18; lastRace = group; }
        layout.push({ i, x: GX + col * (CW + GAP), y }); col++; if (col >= COLS) { col = 0; y += CH + GAP; }
      });
      contentH = y + (col ? CH + GAP : 0) + 6; st.scroll = Math.max(0, Math.min(st.scroll, contentH - (G.H - TOP)));
    };
    rebuild();
    const maxScroll = () => Math.max(0, contentH - (G.H - TOP));
    const setTab = (tab) => { st.tab = tab; st.race = 'All'; st.scroll = 0; st.sel = -1; rebuild(); G.Sfx.play('cardHover'); };
    const races = (tab) => (tab === 'items' ? ['All', 'Relics', 'Gems', 'Packs', 'Other'].filter((g) => g === 'All' || L.items.some((u) => u.grp === g)) : ['All'].concat(RACE_ORDER.filter((r) => L[tab].some((u) => u.d.race === r))));
    const o = {
      back() { if (prev) prev = null; else if (st.sel >= 0) st.sel = -1; else onBack(); },
      wheel(dy) { if (prev) return; if (st.sel < 0) { st.scroll = Math.max(0, Math.min(maxScroll(), st.scroll + dy * 0.5)); vel = 0; } else if (dy) o.step(dy > 0 ? 1 : -1); },
      get tips() { return !!opts.pick || st.sel < 0 || !(prev || (items[st.sel] || {}).kind); }, // picking a unit, browsing items, or a species' or class's name: hover / hold for the full details
      get previewing() { return prev ? { id: prev.it.id, tier: prev.tier } : null; }, // the battlefield preview showing (tests)
      select(id) { for (const tab of opts.pick ? ['units', 'summons'] : ['units', 'summons', 'spells', 'items']) { const i = L[tab].findIndex((u) => u.id === id); if (i >= 0) { st.tab = tab; st.race = 'All'; rebuild(); st.sel = items.findIndex((u) => u.id === id); return true; } } return false; }, // jump to a unit's sheet (tests, links)
      step(d) { if (!items.length) return; prev = null; st.sel = (st.sel + d + items.length) % items.length; G.Sfx.play('cardHover'); },
      draw(c, t) {
        // inertia after a flick
        if (builtW !== G.W) rebuild(); else st.scroll = Math.max(0, Math.min(maxScroll(), st.scroll));
        if (!G.input.drag && Math.abs(vel) > 0.1) { st.scroll = Math.max(0, Math.min(maxScroll(), st.scroll + vel)); vel *= 0.9; }
        c.fillStyle = '#18111c'; c.fillRect(-400, -400, G.W + 800, G.H + 800);
        if (G.Skin && G.Skin.shopBackdrop && (bdWarm || nFrame > 0)) { if (!bdWarm) { bdWarm = true; bdT = t; }
          c.save(); c.globalAlpha = 0.18 * (bdT == null ? 1 : Math.max(0, Math.min(1, (t - bdT) / 0.25))); G.Skin.shopBackdrop(c, t, true); c.restore(); }
        nFrame++;
        block();
        if (st.sel >= 0) drawDetail(c, t); else drawGrid(c, t);
        drawHeader(c, t);
        if (prev && st.sel >= 0) drawPreview(c, t); else prev = null;
      },
    };
    function drawHeader(c, t) {
      if (G.Skin && G.Skin.woodBar) G.Skin.woodBar(c, 0, 0, G.W, 34); else { c.fillStyle = '#3a2a22'; c.fillRect(0, 0, G.W, 34); }
      G.button(c, st.sel >= 0 ? '◂ List' : '◂ Back', 6, 6, 64, 22, '#5a4a6a', () => o.back(), { size: 11 });
      G.txt(c, opts.pick ? 'Choose a unit' : 'Encyclopedia', 80, 17, '#ffd23a', 15, 'left', true, true);
      const tabs = [['units', 'Units', L.units.length], ['summons', 'Summons', L.summons.length]].concat(opts.pick ? [] : [['spells', 'Spells', L.spells.length], ['items', 'Items', L.items.length]]);
      // the tab row squeezes to fit between the title and the tier buttons on narrow screens
      const tb = G.W - 132, tx0 = Math.max(206, Math.round(206 + (G.W - 640) * 0.45)), base = tabs.map(([k]) => (k === 'summons' ? 98 : 80)), avail = tb - 34 - tx0 - (tabs.length - 1) * 4;
      const kw = Math.min(1, avail / base.reduce((a, b) => a + b, 0)); let x = tx0;
      tabs.forEach(([k, lab, n], i) => { const w = Math.floor(base[i] * kw), sz = kw < 0.86 ? 10 : 11; G.button(c, kw < 0.78 ? lab : `${lab} ${n}`, x, 6, w, 22, st.tab === k ? '#b08a2a' : '#4a3e58', () => setTab(k), { size: sz }); x += w + 4; });
      const noTier = st.tab === 'items';
      G.txt(c, 'Tier', tb - 4, 17, noTier ? '#6a6070' : '#cfc6d8', 10, 'right');
      for (let i = 1; i <= 3; i++) G.button(c, 'I'.repeat(i), tb + (i - 1) * 42, 6, 38, 22, st.tier === i && !noTier ? '#c0402a' : '#4a3e58', () => { st.tier = i; G.Sfx.play('cardSelect'); }, { size: 12, disabled: noTier }); // spells have tiers too; items don't
    }
    function drawGrid(c, t) {
      // species filter chips
      if (st.tab !== 'spells') { // species filters (units), kind filters (items)
        const rs = races(st.tab); c.font = `700 10px ${G.FONT}`;
        let ws = rs.map((r) => c.measureText(r).width + 12), tot = ws.reduce((a, b) => a + b, 0) + (rs.length - 1) * 4, k = Math.min(1, (G.W - 16) / tot);
        let x = Math.round((G.W - tot * k) / 2);
        rs.forEach((r, i) => { const w = ws[i] * k, on = st.race === r, hov = G.over(x, 38, w, 17);
          c.fillStyle = '#140c10'; c.fillRect(x - 1, 37, w + 2, 19); c.fillStyle = on ? '#b08a2a' : hov ? '#4e4060' : '#2e2438'; c.fillRect(x, 38, w, 17);
          G.txt(c, r, x + w / 2, 47, on ? '#fff' : '#d8cce0', 10 * Math.max(0.85, k), 'center', true);
          const tr = st.tab !== 'items' && G.traitFor(r); G.hit(x, 38, w, 17, { info: tr ? { trait: tr } : undefined, click: () => { st.race = r; st.scroll = 0; rebuild(); G.Sfx.play('cardHover'); } }); x += w + 4 * k; });
      } else G.txt(c, 'Spells are cast once per battle. Tiers II and III make them stronger: pick a tier above.', G.W / 2, 47, '#a098b0', 10, 'center');
      // cards
      c.save(); c.beginPath(); c.rect(0, TOP - 2, G.W, G.H - TOP + 2); c.clip();
      const oy = TOP - Math.round(st.scroll), t0 = performance.now(); let fresh = false;
      for (const L2 of layout) {
        const y = oy + L2.y;
        if (L2.head) { if (y > TOP - 20 && y < G.H) { G.txt(c, `${L2.head}`, GX, y + 8, '#ffd23a', 12, 'left', true, true); c.font = `700 12px ${G.FONT_H}`; const hw = c.measureText(L2.head).width; G.txt(c, `${L2.n}`, GX + hw + 8, y + 8, '#a098b0', 10, 'left'); let lx = GX + hw + 24; if (st.tab !== 'spells' && st.tab !== 'items' && G.traitFor(L2.head)) { const hov = G.over(GX - 4, Math.max(TOP, y - 2), hw + 96, 20) && !G.input.drag; G.txt(c, 'Team bonus', lx, y + 8, hov ? '#ffffff' : '#8fb4e8', 9, 'left'); lx += c.measureText('Team bonus').width + 8; } c.fillStyle = 'rgba(201,160,80,0.3)'; c.fillRect(lx, y + 8, G.W - GX - lx, 1); } continue; }
        if (y + CH < TOP - 2 || y > G.H) continue;
        const it = items[L2.i], sk = it.kind ? 'i:' + it.id : it.id + '|' + st.tier;
        if (!codexSeen.has(sk)) { // (its frame and art may still have to be built: see codexSeen)
          if (fresh && performance.now() - t0 > 10) { c.fillStyle = 'rgba(40,28,48,0.55)'; c.fillRect(L2.x + 2, y + 2, CW - 4, CH - 4); continue; }
          codexSeen.add(sk); fresh = true; }
        const hov = G.over(L2.x, y, CW, CH) && y + CH > TOP && !G.input.drag;
        if (hov && it.kind) { c.strokeStyle = '#ffd23a'; c.lineWidth = 1; c.strokeRect(L2.x - 3.5, y - 5.5, CW + 7, CH + 7); } // the hover outline goes down first: a tile's frame sits over it, never under it
        if (it.kind) drawItemTile(c, it, L2.x, y - (hov ? 2 : 0), CW, CH, t); else G.drawCard(c, card(it), L2.x, y - (hov ? 2 : 0), CW, CH, { time: t, ring: hov ? '#ffd23a' : null }); // (a card's ring follows its frame, under it)
      }
      c.restore();
      // scroll bar
      const ms = maxScroll(), vh = G.H - TOP, bh = Math.max(24, vh * vh / contentH); if (ms > 0) { const by = TOP + (vh - bh) * (st.scroll / ms), hot = G.over(G.W - 14, TOP, 14, vh); c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(G.W - 8, TOP, 7, vh); c.fillStyle = '#140c10'; c.fillRect(G.W - 8, by, 7, bh); c.fillStyle = hot ? '#d8ae3e' : '#b08a2a'; c.fillRect(G.W - 7, by + 1, 5, bh - 2); c.fillStyle = 'rgba(255,240,180,0.55)'; c.fillRect(G.W - 7, by + 1, 1, bh - 2); }
      // drag to scroll, tap to open
      const gridDown = (x0, y0) => { const s0 = st.scroll; let ly = y0, lt = performance.now(); vel = 0;
        G.input.drag = { move: (mx, my) => { const n = performance.now(); vel = -(my - ly) * 16 / Math.max(8, n - lt); ly = my; lt = n; st.scroll = Math.max(0, Math.min(maxScroll(), s0 - (my - y0))); },
          drop: (mx, my, moved) => { if (moved) return; vel = 0; const oy2 = TOP - Math.round(st.scroll);
            for (const L2 of layout) if (!L2.head && mx >= L2.x && mx <= L2.x + CW && my >= oy2 + L2.y && my <= oy2 + L2.y + CH) { if (opts.pick) { G.Sfx.play('cardSelect'); opts.pick(items[L2.i], st.tier); return; } st.sel = L2.i; G.Sfx.play('card'); return; } } }; };
      G.hit(0, TOP, G.W, G.H - TOP, { down: gridDown });
      // a species' heading: hover it, or press and hold it, for its team bonuses; a tap opens them
      if (st.tab !== 'spells' && st.tab !== 'items') for (const L2 of layout) { if (!L2.head) continue; const y = oy + L2.y - 2, tr = y + 20 > TOP && y < G.H ? G.traitFor(L2.head) : null; if (!tr) continue;
        G.hit(GX - 4, Math.max(TOP, y), 190, y + 20 - Math.max(TOP, y), { info: { trait: tr }, down: (x0, y0) => { gridDown(x0, y0); const d = G.input.drag, drop = d.drop; d.drop = (mx, my, moved) => { if (moved) drop(mx, my, moved); else { vel = 0; G.traitPopup(G.traitFor(L2.head)); G.Sfx.play('cardSelect'); } }; } }); }
      // items: hover an item, or press and hold it, for what it does (tap opens its page)
      if (st.tab === 'items' && !opts.pick) for (const L2 of layout) { if (L2.head) continue; const y = oy + L2.y; if (y + CH < TOP || y > G.H) continue;
        G.hit(L2.x, Math.max(TOP, y), CW, Math.min(CH, y + CH - TOP), { info: itemInfo(items[L2.i]), down: gridDown }); }
      // choosing a unit (the sandbox): hover a card, or press and hold it, for its full details and description first
      if (opts.pick) for (const L2 of layout) { if (L2.head) continue; const y = oy + L2.y; if (y + CH < TOP || y > G.H) continue;
        const it = items[L2.i], key = it.id + ':' + st.tier; let cd = pickInfo.get(key); if (!cd) pickInfo.set(key, (cd = card(it)));
        G.hit(L2.x, Math.max(TOP, y), CW, Math.min(CH, y + CH - TOP), { info: cd, down: gridDown }); }
      if (ms > 0) G.scrollBar(G.W - 16, TOP, 16, vh, bh, () => st.scroll / ms, (k) => { vel = 0; st.scroll = k * ms; }); // (the bar itself can be dragged: it goes the way the finger goes)
    }
    // ---- tap the card art: the unit as it looks in battle, animated on a patch of its own biome's ground ----
    // A tiny real battle (G.Battle) is built for it but never started: each frame the preview sets the units' gait / swing
    // / altitude by hand and draws the field with the battle renderer, so wings, motion, groups and rings all match
    const BIOME_IX = { forest: 0, tundra: 1, volcano: 2, caves: 3, grotto: 4, magma: 5, hell: 6, styx: 7, throne: 8 };
    let prev = null;
    function openPreview(it) {
      if (!it || it.spell || !it.d.sprite) return;
      prev = { it, tier: it.d.rarity === 'mythic' ? 1 : st.tier, t0: null, wait: true }; G.Sfx.play('card'); // (built on the frame after the tap: drawPreview)
    }
    function buildPreview(grow) {
      const def = prev.it.d, gw = grow ? grow[0] : 0, gh = grow ? grow[1] : 0, FW = 720 + gw, FH2 = 260 + gh, gx = FW / 2, gy = 160 + gh; // wider and taller than the viewport, so the camps at the edges stay out of the crop and it never shows bare canvas
      const biome = BIOME_IX[(def.biomes || [])[0]] || 0;
      let B = null; try { B = G.Battle({ biome, seed: 7, allies: [{ card: { id: prev.it.id, kind: 'unit', tier: prev.tier, uid: 'cxp_' + prev.it.id }, x: gx, y: gy }], enemies: [], w: FW, h: FH2 }); } catch (e) { console.warn('preview', e); }
      if (!B || !B.units.length) { prev = null; return; }
      B.viewTop = -999; const us = B.units.filter((u) => u.alive), S = us[0].spr, fly = !!(S.fly && def.fly);
      // stand it on dry ground: slide the group sideways (then up/down) off any pond
      const T = B.T, wet = (dx, dy) => T && T.isWater && us.some((u) => T.isWater(u.x + dx, u.y + dy) || T.isWater(u.x + dx - 8, u.y + dy) || T.isWater(u.x + dx + 8, u.y + dy));
      if (!fly) { let best = null; for (const dy of [0, -24, 24, -44]) { for (const dx of [0, 24, -24, 48, -48, 72, -72, 96, -96]) if (!wet(dx, dy)) { best = [dx, dy]; break; } if (best) break; }
        if (best) us.forEach((u) => { u.x += best[0]; u.y += best[1]; }); }
      us.forEach((u, i) => { u.face = 1; u.anim = i * 1.3; u._wph = i * 0.37; if (fly) u.alt = 22; });
      // the acts it cycles through: walk (or fly), stand, then each kind of attack it has
      const vars = [null].concat(Object.keys((fly ? S.flyAtkV : S.atkV) || {})), acts = [[fly ? 'Flying' : 'Walking', 2.4, 'move'], [fly ? 'Hovering' : 'Standing', 1.0, 'idle']];
      if (def.previewActs) acts.splice(0, 9, ...def.previewActs); // (one with a clock of its own, that never walks: the Gorgebloom)
      else vars.forEach((v) => acts.push([v ? `${v[0].toUpperCase()}${v.slice(1)} attack` : def.ranged ? 'Attacking (ranged)' : 'Attacking', 1.3, 'atk', v]));
      // the crop: every frame it can show, at its place on the field (plus altitude), with some ground around it
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      const frames = [].concat(S.walk || [], S.atk || [], S.shoot ? [S.shoot] : [], S.fly || [], S.flyShoot || [], ...Object.values(S.atkV || {}), ...Object.values(S.flyAtkV || {}), S.fly && G.Turn && G.Turn.reach ? G.Turn.reach(S) : []).filter((f) => f && f.c);
      for (const u of us) for (const f of frames) { const ax = u.x - f.ax, ay = u.y - (u.alt || 0) - f.ay; x0 = Math.min(x0, ax); x1 = Math.max(x1, ax + f.c.width); y0 = Math.min(y0, ay - 4); y1 = Math.max(y1, ay + f.c.height); }
      y1 = Math.max(y1, Math.max(...us.map((u) => u.y)) + 6);
      // a big or high-flying unit (an adult dragon) reaches past the little field: rebuild it taller / wider, once
      if (!grow && (y0 < 12 || x0 < 12 || x1 > FW - 12)) return buildPreview([Math.ceil(Math.max(0, 12 - x0, x1 - FW + 12) * 2), Math.ceil(Math.max(0, 12 - y0))]);
      const pad = fly ? 15 : 10; x0 = Math.max(0, x0 - pad); x1 = Math.min(FW, x1 + pad); y0 = Math.max(0, y0 - pad); y1 = Math.min(FH2, y1 + pad);
      prev.B = B; prev.us = us; prev.fly = fly; prev.acts = acts; prev.box = [x0, y0, x1 - x0, y1 - y0];
      prev.cv = document.createElement('canvas'); prev.cv.width = FW; prev.cv.height = FH2; prev.t0 = null;
    }
    function drawPreview(c, t) {
      if (!prev) return;
      if (!prev.B) { // its little battle (ground, trees, the unit's every frame) can take a moment to build the first time: the
        // panel shows first, on the frame after the tap, and the field is built on the next one, instead of the tap freezing the screen
        if (prev.wait) { prev.wait = false; previewShell(c); return; }
        buildPreview(); if (!prev || !prev.B) return; }
      const B = prev.B, def = prev.it.d; if (prev.t0 == null) prev.t0 = prev.lt = t; const el = t - prev.t0, dt = Math.max(0, Math.min(0.05, t - prev.lt)); prev.lt = t; // (real time between frames: the gait must not depend on the frame rate)
      // where in the cycle we are
      const total = prev.acts.reduce((s, a) => s + a[1], 0); let k = el % total, act = prev.acts[0];
      for (const a of prev.acts) { if (k < a[1]) { act = a; break; } k -= a[1]; }
      B.time = el;
      for (const u of prev.us) {
        if (act[2] === 'own') { G.PASSIVES[def.passive].preview(u, act, k); continue; }
        u.moving = act[2] === 'move' && !prev.fly; u.walkVis = null; if (u.moving) u.anim += G.Motion ? G.Motion.animStep(u, u.speed * dt, dt) : dt * Math.max(4, u.speed / 5); // walking on the spot at its battle pace (legs as if covering ground at its speed), whatever the frame rate
        u.atkVar = act[3] || null; u.swingKind = null;
        if (act[2] === 'atk') { const per = 0.55, ph = k % per; u.swing = ph < 0.3 ? 0.3 - ph : 0; } else u.swing = 0;
        if (prev.fly) { u.alt = 22 + Math.sin(el * 2 + u.anim) * 1.5; u.simV = act[2] === 'move' ? 1 : 0; } // (simV: it hangs in one spot here, but its wings, neck, legs and tail go as if on its way: js/motion.js)
      }
      // the field, drawn by the battle renderer into its own canvas, then cropped and blown up crisp
      try { B.update(dt); } catch (e) {} // never started, so this only ticks the ground, wind and particles (steam, sparks), which would otherwise pile up frozen
      const g = prev.cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, prev.cv.width, prev.cv.height);
      try { G.drawBattle(g, B, t); } catch (e) { console.warn('preview draw', e); prev = null; return; }
      const PW = Math.min(G.W - 40, 560), PH = Math.min(G.H - 50, 300), PX = Math.round((G.W - PW) / 2), PY = Math.round((G.H - PH) / 2) + 6;
      c.fillStyle = 'rgba(8,4,10,0.72)'; c.fillRect(-400, -400, G.W + 800, G.H + 800);
      G.hit(-400, -400, G.W + 800, G.H + 800, { click: () => { prev = null; G.Sfx.play('cardHover'); } }); // tap outside: close
      G.panel(c, PX, PY, PW, PH, '#211826', '#140c10', G.RAR[def.rarity].color);
      G.hit(PX, PY, PW, PH, { click: () => {} }); // taps on the panel don't close it
      G.txt(c, `${G.unitName(def, prev.tier)}`, PX + 12, PY + 15, G.RAR[def.rarity].color, 14, 'left', true, true);
      G.txt(c, `on the battlefield · ${act[0]}`, PX + PW - 12, PY + 15, '#cfc6d8', 10, 'right');
      // viewport
      const VX = PX + 10, VY = PY + 28, VW = PW - 20, VH = PH - 66, [bx, by, bw, bh] = prev.box;
      const z = Math.max(1, Math.min(4, Math.floor(Math.min(VW / bw, VH / bh) * 2) / 2)), sw = VW / z, sh = VH / z;
      const cx = Math.max(0, Math.min(prev.cv.width - sw, bx + bw / 2 - sw / 2)), cy = Math.max(0, Math.min(prev.cv.height - sh, by + bh / 2 - sh / 2 + (prev.fly ? 0 : sh * 0.06)));
      c.fillStyle = '#0c080e'; c.fillRect(VX - 2, VY - 2, VW + 4, VH + 4);
      const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
      c.drawImage(prev.cv, cx, cy, Math.min(sw, prev.cv.width), Math.min(sh, prev.cv.height), VX, VY, Math.min(sw, prev.cv.width) * z, Math.min(sh, prev.cv.height) * z);
      c.imageSmoothingEnabled = sm;
      c.strokeStyle = '#5a4a3a'; c.lineWidth = 1; c.strokeRect(VX - 1.5, VY - 1.5, VW + 3, VH + 3);
      // tiers + close
      const ty = PY + PH - 30, mythic = def.rarity === 'mythic';
      G.txt(c, 'Tier', VX + 2, ty + 11, '#cfc6d8', 10, 'left');
      for (let i = 1; i <= 3; i++) { const dis = mythic && i > 1; G.button(c, 'I'.repeat(i), VX + 30 + (i - 1) * 42, ty, 38, 22, prev.tier === i ? '#c0402a' : '#4a3e58', () => { if (dis || prev.tier === i) return; prev.tier = i; buildPreview(); G.Sfx.play('cardSelect'); }, { size: 12, disabled: dis }); }
      if (prev) G.button(c, 'Close', PX + PW - 92, ty, 82, 22, '#5a4a6a', () => { prev = null; G.Sfx.play('cardHover'); }, { size: 11 });
    }
    function previewShell(c) { // the preview's panel with its window still empty (one frame, while the field is built)
      const def = prev.it.d, PW = Math.min(G.W - 40, 560), PH = Math.min(G.H - 50, 300), PX = Math.round((G.W - PW) / 2), PY = Math.round((G.H - PH) / 2) + 6;
      c.fillStyle = 'rgba(8,4,10,0.72)'; c.fillRect(-400, -400, G.W + 800, G.H + 800);
      G.hit(-400, -400, G.W + 800, G.H + 800, { click: () => {} });
      G.panel(c, PX, PY, PW, PH, '#211826', '#140c10', G.RAR[def.rarity].color);
      G.txt(c, `${G.unitName(def, prev.tier)}`, PX + 12, PY + 15, G.RAR[def.rarity].color, 14, 'left', true, true);
      const VX = PX + 10, VY = PY + 28, VW = PW - 20, VH = PH - 66;
      c.fillStyle = '#0c080e'; c.fillRect(VX - 2, VY - 2, VW + 4, VH + 4); c.strokeStyle = '#5a4a3a'; c.lineWidth = 1; c.strokeRect(VX - 1.5, VY - 1.5, VW + 3, VH + 3);
    }
    function drawDetail(c, t) {
      const it = items[st.sel]; if (!it) { st.sel = -1; return; }
      if (it.kind) return drawItemDetail(c, t, it);
      const cd = card(it), def = it.d;
      G.panel(c, 10, 40, G.W - 20, G.H - 48, '#211826', '#140c10', G.RAR[def.rarity].color);
      // the card, a line of flavor beneath it in italics (js/flavor.js), then the tiers; the card is a little smaller to make room
      const FL = !!G.flavorOf, ccw = FL ? 110 : 128, cch = FL ? 153 : 178;
      G.drawCard(c, cd, 90 - ccw / 2, FL ? 57 : 58, ccw, cch, { time: t });
      if (FL) G.flavorText(c, G.flavorOf(it), 90, 222, 132, { size: 9.5, min: 8, lines: 2, col: '#d8c8a0' });
      const ty0 = FL ? 254 : 250, trs = FL ? 19 : 20;
      // tier names under the card (units)
      if (it.spell && G.spellLabel) { for (let i = 1; i <= 3; i++) { const on = st.tier === i, w = 128, x = 26, yy = ty0 + (i - 1) * trs; // spell tiers: what each does
          c.fillStyle = on ? 'rgba(255,210,58,0.18)' : 'rgba(0,0,0,0.25)'; c.fillRect(x, yy - 8, w, 17);
          G.txt(c, 'I'.repeat(i), x + 6, yy, on ? '#ffd23a' : '#8a80a0', 10, 'left', true); G.txt(c, G.spellLabel(def, i), x + 26, yy, on ? '#fff' : '#a098b0', 10, 'left', true);
          G.hit(x, yy - 8, w, 17, { click: () => { st.tier = i; G.Sfx.play('cardSelect'); } }); } }
      if (!it.spell) {
        let y = ty0;
        if (def.rarity === 'mythic') G.txt(c, 'Mythic: one tier only', 90, y, '#ff9af0', 10, 'center');
        else for (let i = 1; i <= 3; i++) { const on = st.tier === i, nm = G.unitName(def, i), w = 128, x = 26, yy = y + (i - 1) * trs;
          c.fillStyle = on ? 'rgba(255,210,58,0.18)' : 'rgba(0,0,0,0.25)'; c.fillRect(x, yy - 8, w, 17);
          G.txt(c, `${'I'.repeat(i)}`, x + 6, yy, on ? '#ffd23a' : '#8a80a0', 10, 'left', true); G.txt(c, nm, x + 26, yy, on ? '#fff' : '#a098b0', 10, 'left', true);
          G.hit(x, yy - 8, w, 17, { click: () => { st.tier = i; G.Sfx.play('cardSelect'); } }); }
        if (def.sprite) { const pul = 0.75 + 0.25 * Math.sin(t * 3); c.globalAlpha = pul; // a gentle pulse, so the hint is noticed
          const hy = FL ? 311 : 306; G.txt(c, '▶ Tap the art to see', 90, hy, '#ffd23a', 10, 'center', true, true); G.txt(c, 'it on the battlefield', 90, hy + 12, '#ffd23a', 10, 'center', true, true); c.globalAlpha = 1; }
        const ny = FL ? 337 : 334;
        if (def.hidden && !def.enemyOnly) G.txt(c, 'Summoned or transformed in battle', 90, ny, '#9a90a8', 9, 'center');
        if (def.enemyOnly) G.txt(c, 'Only fought as an enemy', 90, ny, '#ff9a8a', 9, 'center');
      }
      const tx = 172, tw = G.W - tx - 24;
      G.unitInfo(c, cd, tw, { big: true, evolve: null, chipHits: true }).draw(tx, 50);
      // browse
      G.button(c, '‹', G.W - 76, G.H - 36, 30, 24, '#4a3e58', () => o.step(-1), { size: 16 });
      G.txt(c, `${st.sel + 1} / ${items.length}`, G.W - 84, G.H - 24, '#a098b0', 10, 'right');
      G.button(c, '›', G.W - 40, G.H - 36, 30, 24, '#4a3e58', () => o.step(1), { size: 16 });
      // swipe left/right on the card to browse
      // swipe left/right on the card to browse; tap it (the art) to watch the unit as it looks on the battlefield
      G.hit(20, 48, 140, 192, { down: (x0) => { G.input.drag = { move: () => {}, drop: (mx, my, moved) => { if (moved && Math.abs(mx - x0) > 24) o.step(mx < x0 ? 1 : -1); else if (!moved) openPreview(it); } }; } });
    }
    // ---- items ----
    const packN = (p) => (p.kind === 'relic' || p.kind === 'spell' ? 3 : 4) + (p.jumbo ? 2 : 0); // choices in a pack (the Overstuffed Packs relic adds one)
    const itemCol = (it) => (it.kind === 'relic' ? '#ffc531' : it.kind === 'gem' ? G.gemInfo(it.item.rarity).color : it.kind === 'pack' ? (it.pack.jumbo ? '#ffc531' : it.pack.kind === 'spell' ? '#8ab8ff' : '#ff9a6a') : it.kind === 'scroll' ? '#e8d8a8' : '#6aa8ff');
    const infoCache = new Map();
    function itemInfo(it) { // the tooltip info for an item tile (the tooltip already knows relics, gems, packs and the horn)
      let inf = infoCache.get(it.id); if (inf) return inf;
      inf = it.kind === 'relic' ? { relic: it.item.id } : it.kind === 'pack' ? { pack: it.pack, n: packN(it.pack) } : { item: it.item };
      infoCache.set(it.id, inf); return inf;
    }
    function drawItemTile(c, it, x, y, w, h, t) {
      if (it.kind === 'pack') { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x, y, w, h); if (G.drawPack) G.drawPack(c, it.pack.kind, x + 4, y + 3, w - 8, h - 26, t, { jumbo: it.pack.jumbo, elite: it.pack.elite }); }
      else if (G.drawItem) G.drawItem(c, it.item, x, y, w, h, t);
      // the real name along the bottom (over the tile's own short GEM / HORN label), inside the frame's opening, clear of its border
      const fb = it.kind === 'pack' || !G.frameThick ? 2 : G.frameThick(Math.round(w)) + 1;
      c.fillStyle = '#0e0910'; c.fillRect(x + fb, y + h - fb - 18, w - fb * 2, 17);
      G.pixBlock(c, it.d.name, x + w / 2, y + h - fb - 9.5, itemCol(it), G.cardNamePx(c, Math.round(w)), w - fb * 2 - 3); // (one line or two, in the size of the unit names)
    }
    // where it comes from, what it costs, what it does: one page per item
    function itemFacts(it) {
      const f = [];
      if (it.kind === 'relic') {
        const r = G.RELICS[it.item.id];
        f.push(['What it does', G.relicText(r.id)]); f.push(['Lasts', 'The whole run. Relics stack with each other.']);
        f.push(['Where to find it', `${r.from ? `Only once you own the ${G.RELICS[r.from].name}. ` : ''}One relic waits in every shop after a battle (this one: $${G.relicGrade(r.id).price}, half price in 1-1). Elite merchants sometimes stock one, and a rare Relic Pack shows three. Every mimic's hoard holds one: beat the mimic in a Treasure Chest or the swarm in a Treasure Trove.`]);
      } else if (it.kind === 'gem') {
        const pz = it.item.rarity === 'prismatic', nm = G.gemInfo(it.item.rarity).name, price = { uncommon: 10, rare: 15, epic: 22, legendary: 30, prismatic: 38 }[it.item.rarity];
        f.push(['What it does', pz ? 'Evolves any unit or spell one tier, whatever its rarity, no duplicate needed. Tap the gem, then the card.' : `Evolves any ${nm.toLowerCase()} unit or spell one tier, no duplicate needed. Tap the gem, then the card.`]);
        f.push(['Limits', 'Mythic units never evolve, and a tier III unit is already at its peak.']);
        f.push(['Where to find it', pz ? `Rare: about 3 stage bosses in 10 leave one in their hoard, now and then a treasure cache, Treasure Trove or Treasure Chest holds one, and elite merchants sometimes sell one for about $${price}.` : `Treasure caches, Treasure Troves and Treasure Chests on the map, mimic hoards, fortress strongboxes, events and loot at sea${price ? `; elite merchants sell them for about $${price}` : ''}.`]);
      } else if (it.kind === 'pack') {
        const p = it.pack, n = packN(p);
        if (p.kind === 'relic') { f.push(['What it does', `Open it and choose 1 of ${n} relics to keep. Relics for the species in your warband turn up more often. The Overstuffed Packs relic shows one more.`]); f.push(['Price', `$${G.RELIC_PACK.price}. A rare find: about 1 shop in ${Math.round(1 / G.RELIC_PACK.chance)} has one in place of a booster pack.`]); return f; }
        if (p.elite) {
          f.push(['What it does', `Open it and choose 1 of ${n} ${p.kind === 'spell' ? 'spells' : 'units'} to keep, every one rare or better. Always jumbo. The Overstuffed Packs relic shows one more.`]);
          f.push(['Price', `$${G.ELITE_PACK_PRICE[p.kind]} at elite merchants from world 2 on (one Creature and one Magic pack each visit). Epic and up come at the merchant's tripled odds, 6x with the Four-Leaf Clover.`]);
        } else {
        f.push(['What it does', `Open it and choose 1 of ${n} ${p.kind === 'spell' ? 'spells' : 'units'} to keep.${p.jumbo ? ' A jumbo pack holds 2 extra choices.' : ''} The Overstuffed Packs relic shows one more.`]);
        f.push(['Price', `$${p.jumbo ? 7 : 5} in the shop after each battle.${p.jumbo ? ' Jumbo packs turn up about 1 time in 5.' : ''}`]); }
        f.push(['Odds per card', null]); // drawn as bars
      } else if (it.kind === 'scroll') {
        f.push(['What it does', 'Unrolls into a choice of 3 spells: learn one of them (it takes a spell slot).']);
        f.push(['Where to find it', 'Treasure caches and some events.']);
      } else {
        f.push(['What it does', '+1 team size for the rest of the run.']);
        f.push(['Where to find it', 'Elite merchants sell it for about $15.']);
      }
      return f;
    }
    function drawItemDetail(c, t, it) {
      const col = itemCol(it);
      G.panel(c, 10, 40, G.W - 20, G.H - 48, '#211826', '#140c10', col);
      // the item, big, with its flavor line beneath
      const aw = 112, ah = it.kind === 'pack' ? 150 : 112, ax = 90 - aw / 2, ay = 56;
      if (it.kind === 'pack') { if (G.drawPack) G.drawPack(c, it.pack.kind, ax, ay, aw, ah, t, { jumbo: it.pack.jumbo, elite: it.pack.elite }); }
      else if (G.drawItem) G.drawItem(c, it.item, ax, ay, aw, ah, t);
      if (G.flavorText && G.flavorOf) G.flavorText(c, G.flavorOf(it), 90, ay + ah + 18, 132, { size: 9.5, min: 8, lines: 4, col: '#d8c8a0' });
      // the facts
      const tx = 176, tw = G.W - tx - 26; let y = 60;
      G.txt(c, it.d.name, tx, y, col, 17, 'left', true, true); y += 18;
      const kindName = { relic: 'Relic', gem: 'Evolve Gem', pack: 'Booster Pack', scroll: 'Scroll', muster: 'Item' }[it.kind];
      G.txt(c, kindName + (it.kind === 'gem' ? ` · ${it.item.rarity === 'prismatic' ? 'Any rarity' : G.RAR[it.item.rarity].name}` : ''), tx, y, '#a098b0', 10, 'left'); y += 16;
      for (const [head, body] of itemFacts(it)) {
        if (y > G.H - 60) break;
        G.txt(c, head, tx, y, '#ffd23a', 11, 'left', true); y += 13;
        if (body) { y = G.wrap(c, body, tx, y, tw, 11, '#e8dcc0', 1.3) + 6; continue; }
        // pack odds: one bar per rarity that has cards of this kind (a roll with none rerolls, so the rest share it)
        const pool = it.pack.kind === 'spell' ? Object.values(G.SPELLS) : Object.values(G.UNITS).filter((d) => !d.hidden && !d.enemyOnly);
        const od = G.Run.rarityOdds(it.pack.elite ? 'elite' : null), wOf = (r) => od[r.idx]; // (the Clover is not counted here)
        const rs = (G.RARITIES || []).filter((r) => wOf(r) > 0 && pool.some((d) => d.rarity === r.id)), tot = rs.reduce((a, r) => a + wOf(r), 0), bw = Math.max(60, Math.min(220, tw - 110));
        for (const r of rs) { if (y > G.H - 40) break; const pc = (wOf(r) / tot) * 100;
          G.txt(c, r.name, tx, y + 4, r.color, 10, 'left', true);
          c.fillStyle = '#140c10'; c.fillRect(tx + 72, y, bw, 8); c.fillStyle = r.color; c.fillRect(tx + 73, y + 1, Math.max(1, (bw - 2) * pc / 100), 6);
          G.txt(c, `${pc < 1 ? +pc.toFixed(2) : Math.round(pc * 100) / 100}%`, tx + 78 + bw, y + 4, '#cfc6d8', 10, 'left'); y += 13; }
        if (G.RELICS && G.RELICS.clover && y < G.H - 50) { G.txt(c, 'The Four-Leaf Clover relic tilts these toward rarer cards.', tx, y + 2, '#a098b0', 9, 'left'); y += 12; }
        y += 6;
      }
      // browse
      G.button(c, '‹', G.W - 76, G.H - 36, 30, 24, '#4a3e58', () => o.step(-1), { size: 16 });
      G.txt(c, `${st.sel + 1} / ${items.length}`, G.W - 84, G.H - 24, '#a098b0', 10, 'right');
      G.button(c, '›', G.W - 40, G.H - 36, 30, 24, '#4a3e58', () => o.step(1), { size: 16 });
      G.hit(20, 48, 140, 192, { down: (x0) => { G.input.drag = { move: () => {}, drop: (mx, my, moved) => { if (moved && Math.abs(mx - x0) > 24) o.step(mx < x0 ? 1 : -1); } }; } });
    }
    return o;
  }

  G.Menu = {
    open() { G.overlay = menuOverlay(); G.Sfx.play('card'); },
    settings() { G.overlay = settingsOverlay(); G.Sfx.play('card'); },
    codex(onBack, opts) { G.overlay = codexOverlay(onBack || (() => (G.overlay = null)), opts); G.Sfx.play('card'); },
    escape() { if (G.overlay && G.popup && G.popup.over) G.popup = null; else if (G.overlay) { if (G.overlay.back) G.overlay.back(); else G.overlay = null; } else if (G.popup) G.popup = null; else if (!(G.scene && G.scene.isTitle)) G.Menu.open(); },
    // small wooden plaque with three bars, top-LEFT corner of every scene except the title (scenes keep their own top-left
    // UI clear of x 0-28, y 0-25; the battle puts its Stats button in the top-right corner)
    button(c) {
      if (G.overlay || (G.scene && G.scene.isTitle)) return;
      const x = 3, y = 3, w = 22, h = 19, hov = G.over(x - 2, y - 2, w + 4, h + 4);
      c.fillStyle = '#140c10'; c.fillRect(x - 1, y - 1, w + 2, h + 2);
      c.fillStyle = hov ? '#8a5a34' : '#6a4426'; c.fillRect(x, y, w, h);
      c.fillStyle = 'rgba(255,220,160,0.28)'; c.fillRect(x, y, w, 1); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(x, y + h - 2, w, 2);
      c.fillStyle = '#e2b450'; for (const [a, b] of [[x, y], [x + w - 2, y], [x, y + h - 2], [x + w - 2, y + h - 2]]) c.fillRect(a, b, 2, 2);
      c.fillStyle = hov ? '#fff0a8' : '#f0e4c8'; for (let i = 0; i < 3; i++) c.fillRect(x + 5, y + 4 + i * 4, 12, 2);
      G.hit(x - 3, y - 3, w + 6, h + 6, { click: () => G.Menu.open() });
    },
  };

  // ---------- full-screen margins: a blurred, mirrored, darkened continuation of the scene ----------
  let AMB = null, AG = null, frameN = 0;
  G.drawBleed = (c) => {
    const ox = G.OX || 0, oy = G.OY || 0; if (ox < 1 && oy < 1) return;
    const cv = G.cv, W = cv.width, H = cv.height, sw = Math.round(G.W * G.S), sh = Math.round(G.H * G.S);
    if (!AMB) { AMB = document.createElement('canvas'); AMB.width = 96; AMB.height = 54; AG = AMB.getContext('2d'); }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    if (frameN++ % 2 === 0) { AG.imageSmoothingEnabled = true; AG.imageSmoothingQuality = 'high'; AG.drawImage(cv, ox, oy, sw, sh, 0, 0, 96, 54); }
    c.beginPath(); c.rect(0, 0, W, H); c.rect(ox, oy, sw, sh); c.clip('evenodd');
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    for (let fy = -1; fy <= 1; fy++) for (let fx = -1; fx <= 1; fx++) {
      if (!fx && !fy) continue; if (fx && ox < 1) continue; if (fy && oy < 1) continue;
      c.save(); c.translate(fx === -1 ? ox : fx === 1 ? ox + 2 * sw : ox, fy === -1 ? oy : fy === 1 ? oy + 2 * sh : oy); c.scale(fx ? -1 : 1, fy ? -1 : 1);
      c.drawImage(AMB, 0, 0, sw, sh); c.restore();
    }
    c.fillStyle = 'rgba(10,6,12,0.3)'; c.fillRect(0, 0, W, H);
    const vg = c.createRadialGradient(W / 2, H / 2, Math.min(sw, sh) * 0.55, W / 2, H / 2, Math.hypot(W, H) * 0.55);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(6,3,8,0.45)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    c.restore();
  };
})();
