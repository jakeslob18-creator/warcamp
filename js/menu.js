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
  // (y: the middle of the first row; step: from one row to the next, as the panel has room. -> the middle of the last one)
  const ROWS = G.TOUCH || (window.matchMedia && matchMedia('(pointer: coarse)').matches) ? 7 : 6, eyesH = () => (G.CBC && G.eyesShow ? 36 : 0); // (eyesH: room for what a colorblind mode does, shown under its row while one is on)
  const lab = (c, s, x, y) => G.within(92, () => G.txt(c, s, x, y, '#f0e4c8', 12, 'left', true)); // (what it names begins 96 behind its first letter)
  function settingsRows(c, PX, y, PW, step) {
    const bh = Math.max(18, Math.min(24, step - 5)); // (the buttons: never so tall that one row's touch the next)
    const M = G.Music, sx = PX + 142, sw = PW - 142 - 56;
    lab(c, 'Music', PX + 46, y);
    muteBtn(c, PX + 16, y - 10, 'music', !(M && M.muted), () => M && M.toggle());
    G.slider(c, sx, y, sw, M ? M.volume / MUSIC_MAX : 0.5, (v) => { if (M) { M.volume = v * MUSIC_MAX; if (M.muted && v > 0) M.toggle(); } }, { id: 'music', off: M && M.muted });
    G.txt(c, M && !M.muted ? pct(M.volume / MUSIC_MAX) : 'Off', sx + sw + 12, y, '#cfc6d8', 11, 'left', true);
    y += step;
    lab(c, 'Sound effects', PX + 46, y);
    { const s = G.Sound.state, say = s === 'asleep' ? 'asleep: tap the screen' : s === 'blocked' ? 'held back by this device' : G.Sound.heardOnSilent ? '' : 'silent with the ring switch'; if (say && !G.Sfx.muted) G.txt(c, say, PX + 46, y + 11, '#e0a860', 8.5, 'left'); } // (js/sound.js: why nothing is heard)
    muteBtn(c, PX + 16, y - 10, 'sfx', !G.Sfx.muted, () => G.Sfx.toggle());
    let lastPing = 0;
    G.slider(c, sx, y, sw, G.Sfx.volume, (v) => { G.Sfx.volume = v; if (G.Sfx.muted && v > 0) G.Sfx.toggle(); const n = performance.now(); if (n - lastPing > 120) { lastPing = n; G.Sfx.play('cardHover'); } }, { id: 'sfx', off: G.Sfx.muted });
    G.txt(c, !G.Sfx.muted ? pct(G.Sfx.volume) : 'Off', sx + sw + 12, y, '#cfc6d8', 11, 'left', true);
    y += step;
    lab(c, 'Fullscreen', PX + 46, y);
    const fs = G.isFullscreen();
    G.button(c, fs ? 'On' : 'Off', sx, y - bh / 2, 64, bh, fs ? '#3d8b4a' : '#5a4a6a', G.toggleFullscreen, { size: 11 });
    if (G.standalone) G.txt(c, 'Installed app', sx + 74, y, '#9a90a8', 10, 'left');
    y += step;
    lab(c, 'Auto fullscreen', PX + 46, y);
    const af = G.autoFullscreen ? G.autoFullscreen() : false;
    G.button(c, af ? 'On' : 'Off', sx, y - bh / 2, 64, bh, af ? '#3d8b4a' : '#5a4a6a', () => G.autoFullscreen && G.autoFullscreen(!af), { size: 11 });
    if (G.phoneBar && G.phoneBar()) { const kb = G.keepBar(); G.button(c, kb ? 'Buttons stay' : 'Buttons hide', sx + 70, y - bh / 2, 80, bh, kb ? '#3d8b4a' : '#5a4a6a', () => { G.keepBar(!kb); G.Sfx.play('cardHover'); if (G.isFullscreen()) G.toast(kb ? 'Hidden from the next full screen on' : 'Kept from the next full screen on', '#cfe4ff'); }, { size: 9.5 }); } /* (the bar with back, home and recent apps, while the game fills the screen: js/core.js) */
    else G.txt(c, 'phones only', sx + 74, y, '#9a90a8', 10, 'left');
    y += step; // which card borders to use (js/pixframe.js)
    lab(c, 'Card borders', PX + 46, y);
    G.CARD_FRAMES.forEach(([id, name], i) => G.button(c, name, sx + i * 74, y - bh / 2, 68, bh, G.CARD_FRAME === id ? '#3d8b4a' : '#5a4a6a', () => { G.setCardFrame(id); G.Sfx.play('cardHover'); }, { size: 9.5 }));
    y += step; // how much the picture asks of the device (js/core.js)
    lab(c, 'Graphics', PX + 46, y);
    [['auto', 'Auto'], ['full', 'Full'], ['light', 'Light']].forEach(([id, name], i) => G.button(c, name, sx + [0, 49.5, 98][i], y - bh / 2, [48, 47, 54][i], bh, G.GFX === id ? '#3d8b4a' : '#5a4a6a', () => { G.setGfx(id); G.Sfx.play('cardHover'); }, { size: 9.5 }));
    if (ROWS > 6) { y += step; // phones and tablets: half the pictures a second (js/ui.js resting())
      lab(c, 'Battery saver', PX + 46, y); G.button(c, G.SAVER ? 'On' : 'Off', sx, y - bh / 2, 64, bh, G.SAVER ? '#3d8b4a' : '#5a4a6a', () => { G.setSaver(!G.SAVER); G.Sfx.play('cardHover'); }, { size: 11 }); G.txt(c, 'max 60 fps', sx + 74, y, '#9a90a8', 10, 'left'); }
    return y;
  }

  // ---------- the other page: what makes the game easier to read for somebody (user, 31 Dec: "We need to have more accessible languages for the game. If you can't fit this easily on the main menu without squeezing it, just add a 2nd
  // tab to the menu that has the accessibility settings, like language and color blind settings"). Every language stands there under its own name; a tap, and the game speaks it (js/lang.js) ----------
  const LCOL = 3, LROW = 27, langRows = () => (G.LANG_LIST.length > 1 ? Math.ceil(G.LANG_LIST.length / LCOL) : 0), easeH = () => (langRows() ? 31 + langRows() * LROW : 0) + 12 + eyesH(); // (easeH: the room this page needs, from the middle of its first line to the middle of its last)
  let tab = 0; // 0: the menu as it always was, 1: accessibility
  function easeRows(c, PX, y, PW) {
    if (G.pixMore) G.pixMore(); // (the names of the languages have letters that English has not)
    if (langRows()) { G.txt(c, 'Language', PX + 16, y, '#f0e4c8', 12, 'left', true); y += 15;
    const gap = 7, w = (PW - 32 - gap * (LCOL - 1)) / LCOL; G.LANG_LIST.forEach(([id, name], i) => G.button(c, name, PX + 16 + (i % LCOL) * (w + gap), y + Math.floor(i / LCOL) * LROW, w, 22, G.LANG === id ? '#3d8b4a' : '#5a4a6a', () => { if (G.LANG !== id) G.setLang(id); G.Sfx.play('cardHover'); }, { size: 11 }));
    y += langRows() * LROW + 16; } // colorblind modes (js/colorsafe.js): each tap goes on to the next, and the whole screen shows it at once
    G.txt(c, 'Colorblind', PX + 16, y, '#f0e4c8', 12, 'left', true);
    const L = G.COLORBLIND, i = Math.max(0, L.findIndex(([id]) => id === G.CB)), go = (d) => { G.setColorblind(L[(i + d + L.length) % L.length][0]); G.Sfx.play('cardHover'); }, sx = PX + PW - 16 - 148, bh = 24;
    G.button(c, '‹', sx, y - bh / 2, 18, bh, '#5a4a6a', () => go(-1), { size: 12 }); G.button(c, L[i][1], sx + 20, y - bh / 2, 108, bh, i ? '#3d8b4a' : '#5a4a6a', () => go(1), { size: 9.5 }); G.button(c, '›', sx + 130, y - bh / 2, 18, bh, '#5a4a6a', () => go(1), { size: 12 }); if (eyesH()) G.eyesShow(c, PX + 16, y + 18, PW - 32);
  }
  // both pages have the one size, so that nothing jumps when a finger goes from tab to tab: { PW, PH, PX, PY, HD: from the panel's top to the first row, step: from row to row, low: a screen without room to spare }. foot: what stands under the rows
  const sizes = (foot) => { const n = ROWS - 1, tall = Math.min(G.H - 6, 384), low = (tall - 58 - foot) / n < 31, HD = low ? 48 : 58, step = Math.max(20, Math.min(tall - HD - foot, Math.max(34 * n, easeH())) / n), PW = 316, PH = Math.round(HD + step * n + foot); return { PW, PH, HD, step, low, PX: Math.round((G.W - PW) / 2), PY: Math.round((G.H - PH) / 2) }; };
  // the two tabs, where the title stood. (Their hit areas reach up to the panel's edge: they are for fingers)
  function tabs(c, Z, first) { const w = 136, h = 20, y = Z.PY + (Z.low ? 6 : 9); [first, 'Accessibility'].forEach((word, i) => { const x = Z.PX + Z.PW / 2 + (i ? 4 : -4 - w); G.button(c, word, x, y, w, h, tab === i ? '#b08a2a' : '#4a3e58', null, { size: 12 }); G.hit(x - 2, y - 5, w + 4, h + 10, { label: word, click: () => { if (tab === i) return; tab = i; G.Sfx.play('cardHover'); } }); }); }

  function panelFrame(c, PX, PY, PW, PH, title, low) { // (low: its title takes less room)
    G.panel(c, PX, PY, PW, PH, '#2a1d18', '#140c10', '#c9a050');
    G.hit(PX, PY, PW, PH, { click: () => {} });
    if (title) G.txt(c, title, PX + PW / 2, PY + (low ? 18 : 20), '#ffd23a', 17, 'center', true, true);
    c.fillStyle = 'rgba(201,160,80,0.45)'; c.fillRect(PX + 20, PY + (low ? 31 : 36), PW - 40, 1);
  }

  // ---------- in-run menu ----------
  function menuOverlay() {
    let confirm = false;
    const o = {
      back() { if (confirm) confirm = false; else G.overlay = null; },
      draw(c, t) {
        dim(c); G.hit(-400, -400, G.W + 800, G.H + 800, { click: () => (G.overlay = null) });
// always the same: the rows, then Resume beside Encyclopedia and Main Menu under them, all across (user, 30 Dec: "Lets actually just ensure it is always laid out like this"; "lets use a small amount of that space up top to ensure the buttons on the menu don't touch").
        // The rows share out what room there is; a low screen takes it from the title
        const locked = G.scene && G.scene.noQuit, Z = sizes(99), PW = confirm ? 360 : Z.PW, PH = confirm ? 172 : Z.PH, PX = Math.round((G.W - PW) / 2), PY = Math.round((G.H - PH) / 2);
        if (confirm) {
          panelFrame(c, PX, PY, PW, PH, 'Return to main menu?');
          G.prose(c, G.scene && G.scene.sandbox ? 'Leave the sandbox? Your setup is not saved.' : 'Your run is kept: Continue brings you right back here. If you close the game itself, a battle in progress starts over.', PX + PW / 2, PY + 56, PW - 40, { align: 'center', h: PH - 100 });
          G.button(c, 'Main Menu', PX + 24, PY + PH - 40, 128, 28, '#c0402a', () => { G.overlay = null; G.popup = null; G.handSel = null; if (G.tip) { G.tip.sticky = null; G.tip.info = null; } if (G.park) G.park(); G.go(G.TitleScene()); }, { size: 13 });
          G.button(c, 'Cancel', PX + PW - 24 - 128, PY + PH - 40, 128, 28, '#5a4a6a', () => (confirm = false), { size: 13 });
          return;
        }
        panelFrame(c, PX, PY, PW, PH, '', Z.low); tabs(c, Z, 'Menu');
        if (tab) easeRows(c, PX, PY + Z.HD, PW); else settingsRows(c, PX, PY + Z.HD, PW, Z.step); const y = PY + PH - 99 + 17;
        c.fillStyle = 'rgba(201,160,80,0.3)'; c.fillRect(PX + 20, y, PW - 40, 1);
        const bw = (PW - 48 - 10) / 2, as = ['Encyclopedia', bw]; // (all three in letters of one size: user, 31 Dec: "Main menu text in menu can be larger on bigger screen, so it's matching size to resume and encylopedia")
        if (!(G.scene && G.scene.sandbox)) G.Challenge.plate(c, PX + PW + 8, PY, Math.min(168, PX - 14)); // (a run under a challenge: js/challenges.js)
        G.button(c, 'Resume', PX + 24, y + 8, bw, 28, '#3d8b4a', () => (G.overlay = null), { size: 13, as });
        G.button(c, 'Encyclopedia', PX + 34 + bw, y + 8, bw, 28, '#3d6bff', () => G.Menu.codex(() => (G.overlay = menuOverlay())), { size: 13 });
        G.button(c, locked ? 'Finish opening this pack first' : 'Main Menu', PX + 24, y + 42, PW - 48, 28, '#9a3a2a', () => (confirm = true), { size: locked ? 10 : 13, disabled: locked, as: locked ? null : as }); // (why it can't be pressed stands on it)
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
        const Z = sizes(74), { PW, PH, PX, PY } = Z; panelFrame(c, PX, PY, PW, PH, '', Z.low); tabs(c, Z, 'Settings');
        if (tab) easeRows(c, PX, PY + Z.HD, PW); else settingsRows(c, PX, PY + Z.HD, PW, Z.step); const y = PY + PH - 74;
        if (G.Guide) { const on = G.Guide.on(); G.button(c, on ? 'Tutorial: next run' : 'Tutorial: off', PX + 20, y + 27, 142, 31, on ? '#b08a2a' : '#5a4a6a', () => { G.Guide.again(!on); G.Sfx.play('cardSelect'); if (!on) G.toast('Nib will show you around when you start your next run', '#c8f0a0'); }, { size: 12 }); } // (js/guide.js)
        G.button(c, 'Done', G.Guide ? PX + PW - 20 - 126 : PX + PW / 2 - 70, y + 27, G.Guide ? 126 : 140, 31, '#3d8b4a', () => (G.overlay = null), { size: 13 });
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
    const own = (u) => !u.d.hidden && !u.d.enemyOnly, units = U.filter(own).sort(sortU), summons = U.filter((u) => !own(u)).sort(sortU); // (Units: what can be yours. Everything else, summoned in battle or met only as a foe, is under Summons: user, 23 Dec)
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
    const card = (it) => (it.spell ? { id: it.id, kind: 'spell', tier: st.tier, uid: 'cx_' + it.id } : { id: it.id, kind: 'unit', tier: it.d && it.d.rarity === 'mythic' ? 1 : st.tier, uid: 'cx_' + it.id }); // (a mythic has the one tier only)
    const groupOf = (it) => (it.kind ? it.grp : it.spell ? G.RAR[it.d.rarity].name : it.d.race); // section heads: race / spell rarity / item kind
    // the credit that the free rules document's licence asks for: a few creatures' names are from it
    const CREDIT_H = 50, CREDIT = ['This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at', 'https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0', 'International License available at https://creativecommons.org/licenses/by/4.0/legalcode.'];
    const rebuild = () => {
      builtW = G.W; COLS = Math.max(6, Math.floor((G.W - 20 + GAP) / (CW + GAP))); GX = Math.round((G.W - (COLS * CW + (COLS - 1) * GAP)) / 2);
      const src = L[st.tab]; items = st.tab === 'spells' || st.race === 'All' ? src : src.filter((u) => groupOf(u) === st.race);
      const up = Math.ceil(G.frameAbove ? G.frameAbove(CW) : 7) + 1; layout = []; let y = 0, col = 0, lastRace = null; // (up: how far the crown of the grandest frame, or its glow, stands over its card: the first row, and one under a heading, leaves it room)
      items.forEach((it, i) => {
        const group = groupOf(it);
        if (group !== lastRace && (st.race === 'All' || st.tab === 'spells')) { if (col) { y += CH + GAP; col = 0; } layout.push({ head: group, y, n: items.filter((u) => groupOf(u) === group).length }); y += 14 + up; lastRace = group; } else if (!i) y = up;
        layout.push({ i, x: GX + col * (CW + GAP), y }); col++; if (col >= COLS) { col = 0; y += CH + GAP; }
      });
      contentH = y + (col ? CH + GAP : 0) + 6; if (st.tab === 'units' && st.race === 'All' && !opts.pick) contentH += CREDIT_H; st.scroll = Math.max(0, Math.min(st.scroll, contentH - (G.H - TOP)));
    };
    rebuild();
    const maxScroll = () => Math.max(0, contentH - (G.H - TOP));
    const setTab = (tab) => { st.tab = tab; st.race = 'All'; st.scroll = 0; st.sel = -1; rebuild(); G.Sfx.play('cardHover'); };
    const races = (tab) => (tab === 'items' ? ['All', 'Relics', 'Gems', 'Packs', 'Other'].filter((g) => g === 'All' || L.items.some((u) => u.grp === g)) : ['All'].concat(RACE_ORDER.filter((r) => L[tab].some((u) => u.d.race === r))));
    // the figures on the cards of this list that will be wanted next: the rows about to come into sight first (the way the list is moving), then all the rest of it (js/easel.js)
    let askedAt = null; const ahead = () => { if (!G.Easel || st.tab === 'spells' || st.tab === 'items') return; const all = st.tab + st.race + st.tier, row = Math.floor(st.scroll / (CH + GAP) / 2) + all; if (row === askedAt) return; const first = !askedAt || !askedAt.endsWith(all), dir = vel || (askedAt ? st.scroll - lastS : 1); lastS = st.scroll; askedAt = row;
      const job = (L2) => [items[L2.i].d.sprite, st.tier], VH = G.H - TOP, a = dir < 0 ? st.scroll - VH * 1.6 : st.scroll, b = dir < 0 ? st.scroll + VH : st.scroll + VH * 2.6, near = layout.filter((L2) => !L2.head && L2.y + CH > a && L2.y < b); if (dir < 0) near.reverse();
      if (first) G.Easel.faces(layout.filter((L2) => !L2.head).map(job)); G.Easel.faces(near.map(job), true); }; let lastS = 0;
    const o = {
      covers: true, // (js/ui.js: the scene behind needn't be drawn)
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
        block(); ahead();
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
      } else G.txt(c, 'Spells are cast once per battle. Tiers II and III make them stronger: pick a tier above.', G.W / 2, 47, '#a8a0b8', G.fitPx(c, 'Spells are cast once per battle. Tiers II and III make them stronger: pick a tier above.', G.W - 24, G.bodyPx('body', 10)), 'center');
      // cards
      c.save(); c.beginPath(); c.rect(0, TOP - 2, G.W, G.H - TOP + 2); c.clip();
      const oy = TOP - Math.round(st.scroll), t0 = performance.now(); let fresh = false; if (G.Easel) G.Easel.strokes(Math.abs(vel) > 0.5 || G.input.drag ? 4 : 8); // (where no second painter is at work: a few ms of portraits a frame)
      for (const L2 of layout) {
        const y = oy + L2.y;
        if (L2.head) { if (y > TOP - 20 && y < G.H) { G.txt(c, `${L2.head}`, GX, y + 8, '#ffd23a', 12, 'left', true, true); c.font = `700 12px ${G.FONT_H}`; const hw = c.measureText(L2.head).width; G.txt(c, `${L2.n}`, GX + hw + 8, y + 8, '#a098b0', 10, 'left'); let lx = GX + hw + 24; if (st.tab !== 'spells' && st.tab !== 'items' && G.traitFor(L2.head)) { const hov = G.over(GX - 4, Math.max(TOP, y - 2), hw + 96, 20) && !G.input.drag; G.txt(c, 'Team bonus', lx, y + 8, hov ? '#ffffff' : '#8fb4e8', 9, 'left'); lx += c.measureText('Team bonus').width + 8; } c.fillStyle = 'rgba(201,160,80,0.3)'; c.fillRect(lx, y + 8, G.W - GX - lx, 1); } continue; }
        if (y + CH < TOP - 2 || y > G.H) continue;
        const it = items[L2.i], sk = it.kind ? 'i:' + it.id : it.id + '|' + st.tier;
        if (!codexSeen.has(sk)) { // (its frame and art may still have to be built: see codexSeen)
          if (fresh && performance.now() - t0 > 7) { c.fillStyle = 'rgba(40,28,48,0.55)'; c.fillRect(L2.x + 2, y + 2, CW - 4, CH - 4); continue; }
          codexSeen.add(sk); fresh = true; }
        const hov = G.over(L2.x, y, CW, CH) && y + CH > TOP && !G.input.drag;
        if (hov && it.kind) { c.strokeStyle = '#ffd23a'; c.lineWidth = 1; c.strokeRect(L2.x - 3.5, y - 5.5, CW + 7, CH + 7); } // the hover outline goes down first: a tile's frame sits over it, never under it
        if (it.kind) drawItemTile(c, it, L2.x, y - (hov ? 2 : 0), CW, CH, t); else G.drawCard(c, card(it), L2.x, y - (hov ? 2 : 0), CW, CH, { time: t, ring: hov ? '#ffd23a' : null, soft: true }); // (a card's ring follows its frame, under it; soft: its figure may come a moment later)
      }
      if (st.tab === 'units' && st.race === 'All' && !opts.pick && oy + contentH > TOP && oy + contentH - CREDIT_H < G.H) CREDIT.forEach((q, i) => G.txt(c, q, G.W / 2, oy + contentH - CREDIT_H + 10 + i * 11, '#8a80a0', G.fitPx(c, q, G.W - 40, 9), 'center')); // (at the very foot of the list)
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
    // ---- tap the card art: the unit fights a band of its rivals on a patch of its own biome's ground (js/spar.js) ----
    let prev = null;
    function openPreview(it) {
      if (!it || it.spell || !it.d.sprite) return;
      prev = { it, tier: it.d.rarity === 'mythic' ? 1 : st.tier }; G.Sfx.play('card'); // (its field is built on the frame after the tap: drawPreview)
    }
    // the panel, and in it the window on the field
    const previewBox = () => { const PW = Math.round(Math.min(G.W - 24, 680)), PH = Math.round(Math.min(G.H - 16, 344)), PX = Math.round((G.W - PW) / 2), PY = Math.round((G.H - PH) / 2); return { PW, PH, PX, PY, VX: PX + 10, VY: PY + 28, VW: PW - 20, VH: PH - 66 }; };
    function drawPreview(c, t) {
      if (!prev) return;
      const q = previewBox(), { PW, PH, PX, PY, VX, VY, VW, VH } = q, def = prev.it.d;
      // the field (ground, trees), the two bands and their first pictures take a moment: the panel shows at once, on the frame after the tap, and all that is made one step
      // to a frame with the campfire burning in the window, if it takes longer than a blink (js/ui.js G.loadView)
      if (!prev.spar || prev.vw !== VW || prev.vh !== VH) { prev.vw = VW; prev.vh = VH; prev.spar = 1; prev.step = 0; prev.at = performance.now(); prev.lit = null; }
      if (prev.step != null) { const now = performance.now(), n = prev.step++; let k = Math.min(1, n / 5);
        try { if (n === 1) prev.made = G.Spar(prev.it.id, prev.tier, VW, VH); else if (n === 2) prev.made.step(0); else if (n === 3) { prev.made.draw(c, VX, VY, VW, VH, t); if (G.Eight && G.Eight.prewarm) { G.Eight.prewarm(prev.made.B.units); prev.jobs = G.Easel && G.Easel.on ? [() => G.Eight.pressing() > 0 && performance.now() - now < 700] : G.Eight.load(700); } }
          else if (n > 3) { const job = (prev.jobs || [])[0]; if (job && job() === true) { prev.step = n; k = 0.6 + 0.4 * (job.k != null ? job.k : Math.min(1, (now - prev.at) / 900)); } else if (prev.lit == null || now - prev.lit > 420) { prev.spar = prev.made; prev.step = null; prev.jobs = null; prev.lt = t; } else k = 1; } } catch (e) { console.warn('preview', e); prev = null; return; }
        if (prev.step != null) { previewShell(c); if (prev.lit == null && now - prev.at > 200) prev.lit = now; if (prev.lit != null) { c.globalAlpha = Math.min(1, (now - prev.lit) / 140); G.loadView(c, VX + VW / 2, VY + VH / 2, k, t, 'Marking out the ground'); c.globalAlpha = 1; } return; } }
      const dt = Math.max(0, Math.min(0.05, t - prev.lt)); prev.lt = t;
      try { prev.spar.step(dt); } catch (e) { console.warn('preview', e); prev = null; return; }
      c.fillStyle = 'rgba(8,4,10,0.72)'; c.fillRect(-400, -400, G.W + 800, G.H + 800);
      G.hit(-400, -400, G.W + 800, G.H + 800, { click: () => { prev = null; G.Sfx.play('cardHover'); } }); // tap outside: close
      G.panel(c, PX, PY, PW, PH, '#211826', '#140c10', G.RAR[def.rarity].color);
      G.hit(PX, PY, PW, PH, { click: () => {} }); // taps on the panel don't close it
      G.txt(c, `${G.unitName(def, prev.tier)}`, PX + 12, PY + 15, G.RAR[def.rarity].color, 14, 'left', true, true);
      G.txt(c, prev.spar.title, PX + PW - 12, PY + 15, '#cfc6d8', 10, 'right');
      c.fillStyle = '#0c080e'; c.fillRect(VX - 2, VY - 2, VW + 4, VH + 4);
      try { prev.spar.draw(c, VX, VY, VW, VH, t); } catch (e) { console.warn('preview draw', e); prev = null; return; }
      c.strokeStyle = '#5a4a3a'; c.lineWidth = 1; c.strokeRect(VX - 1.5, VY - 1.5, VW + 3, VH + 3);
      // tiers + close
      const ty = PY + PH - 30, mythic = def.rarity === 'mythic';
      G.txt(c, 'Tier', VX + 2, ty + 11, '#cfc6d8', 10, 'left');
      for (let i = 1; i <= 3; i++) { const dis = mythic && i > 1; G.button(c, 'I'.repeat(i), VX + 30 + (i - 1) * 42, ty, 38, 22, prev.tier === i ? '#c0402a' : '#4a3e58', () => { if (dis || prev.tier === i) return; prev.tier = i; prev.spar = null; G.Sfx.play('cardSelect'); }, { size: 12, disabled: dis }); }
      if (prev) G.button(c, 'Close', PX + PW - 92, ty, 82, 22, '#5a4a6a', () => { prev = null; G.Sfx.play('cardHover'); }, { size: 11 });
    }
    function previewShell(c) { // the preview's panel with its window still empty, while the field is built
      const def = prev.it.d, { PW, PH, PX, PY, VX, VY, VW, VH } = previewBox();
      c.fillStyle = 'rgba(8,4,10,0.72)'; c.fillRect(-400, -400, G.W + 800, G.H + 800);
      G.hit(-400, -400, G.W + 800, G.H + 800, { click: () => { prev = null; G.Sfx.play('cardHover'); } }); // (a tap closes it, as ever)
      G.panel(c, PX, PY, PW, PH, '#211826', '#140c10', G.RAR[def.rarity].color);
      G.txt(c, `${G.unitName(def, prev.tier)}`, PX + 12, PY + 15, G.RAR[def.rarity].color, 14, 'left', true, true);
      c.fillStyle = '#0c080e'; c.fillRect(VX - 2, VY - 2, VW + 4, VH + 4); c.strokeStyle = '#5a4a3a'; c.lineWidth = 1; c.strokeRect(VX - 1.5, VY - 1.5, VW + 3, VH + 3);
    }
    function drawDetail(c, t) {
      const it = items[st.sel]; if (!it) { st.sel = -1; return; }
      if (it.kind) return drawItemDetail(c, t, it);
      const cd = card(it), def = it.d;
      G.panel(c, 10, 40, G.W - 20, G.H - 48, '#211826', '#140c10', G.RAR[def.rarity].color);
      // the card, a line of flavor beneath it in italics (js/flavor.js), then the tiers; the card is a little smaller to make room
      const FL = !!G.flavorOf, ccw = FL ? 100 : 128, cch = FL ? 139 : 178, XT = Math.min(30, Math.max(0, G.H - 360)); // (XT: on a taller screen the tiers stand lower, clear of a longer line)
      if (G.Easel) G.Easel.strokes(8); G.drawCard(c, cd, 90 - ccw / 2, FL ? 54 : 58, ccw, cch, { time: t, soft: true });
      if (FL) G.flavorText(c, G.flavorOf(it), 90, 207 + XT * 0.3, 142, { size: 9.5, min: 8, lines: 3 });
      const ty0 = FL ? 256 + XT : 250, trs = FL ? 19 : 20;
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
          const hy = FL ? 312 + XT : 306; G.txt(c, '▶ Tap the art to', 90, hy, '#ffd23a', 10, 'center', true, true); G.txt(c, 'watch it fight', 90, hy + 12, '#ffd23a', 10, 'center', true, true); c.globalAlpha = 1; }
        const ny = FL ? 338 + XT : 334;
        if (def.hidden && !def.enemyOnly) G.txt(c, 'Summoned or transformed in battle', 90, ny, '#9a90a8', 9, 'center');
        if (def.enemyOnly) G.txt(c, def.seaTame ? 'Fought at sea: beat it to tame it' : 'Only fought as an enemy', 90, ny, '#ff9a8a', 9, 'center');
      }
      const tx = 172, tw = G.W - tx - 24;
      G.unitInfo(c, cd, tw, { big: true, evolve: null, chipHits: true, fit: G.H - 50 - 42 }).draw(tx, 50);
      { const m = !it.spell && G.shapeMate && G.shapeMate(it.id), k = m && ['units', 'summons'].some((tab) => L[tab].some((q) => q.id === m)); if (k) { const bx = tx + 11, by = G.H - 24; G.shapeButton(c, bx, by, 10); G.txt(c, G.unitName(G.UNITS[m], st.tier || 1), bx + 16, by + 0.5, '#c8b8e0', 10, 'left'); G.hit(bx - 16, by - 16, 32, 32, { click: () => { o.select(m); G.Sfx.play('cardSelect'); } }); } } // (a shapeshifter: over to its other shape's page)
      // browse
      G.button(c, '‹', G.W - 76, G.H - 36, 30, 24, '#4a3e58', () => o.step(-1), { size: 16 });
      G.txt(c, `${st.sel + 1} / ${items.length}`, G.W - 84, G.H - 24, '#a098b0', 10, 'right');
      G.button(c, '›', G.W - 40, G.H - 36, 30, 24, '#4a3e58', () => o.step(1), { size: 16 });
      // swipe left/right on the card to browse
      // swipe left/right on the card to browse; tap it (the art) to watch the unit fight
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
        f.push(['Where to find it', r.where || `${r.from ? `Only once you own the ${G.RELICS[r.from].name}. ` : ''}One relic waits in every shop after a battle (this one: $${G.relicGrade(r.id).price}, half price in 1-1). Elite merchants sometimes stock one, and a rare Relic Pack shows three. Every mimic's hoard holds one: beat the mimic in a Treasure Chest or the swarm in a Treasure Trove.`]);
      } else if (it.kind === 'gem') {
        const pz = it.item.rarity === 'prismatic', nm = G.gemInfo(it.item.rarity).name, price = { uncommon: 10, rare: 15, epic: 22, legendary: 30, prismatic: 38 }[it.item.rarity];
        f.push(['What it does', pz ? 'Evolves any unit or spell one tier, whatever its rarity, no duplicate needed. Tap the gem, then the card.' : `Evolves any ${nm.toLowerCase()} unit or spell one tier, no duplicate needed. Tap the gem, then the card.`]);
        f.push(['Limits', 'Mythic units never evolve, and a tier III unit is already at its peak.']);
        f.push(['Where to find it', pz ? `Very rare: the boss at the end of a world guards one now and then, a treasure cache, Treasure Trove or Treasure Chest may hold one, and elite merchants sometimes sell one for about $${price}.` : `Treasure caches, Treasure Troves and Treasure Chests on the map, mimic hoards, strongboxes (most of all, and the finest, those of the bosses that end a world), events and loot at sea${price ? `; elite merchants sell them for about $${price}` : ''}.`]);
      } else if (it.kind === 'pack') {
        const p = it.pack, n = packN(p);
        if (p.kind === 'relic') { f.push(['What it does', `Open it and choose 1 of ${n} relics to keep. Relics for the species in your warband turn up more often. The Overstuffed Packs relic shows one more.`]); f.push(['Price', `$${G.RELIC_PACK.price}, or $${G.RELIC_PACK.first} in 1-1. A rare find: about 1 shop in ${Math.round(1 / G.RELIC_PACK.chance)} has one in place of a booster pack.`]); return f; }
        if (p.elite) {
          f.push(['What it does', `Open it and choose 1 of ${n} ${p.kind === 'spell' ? 'spells' : 'units'} to keep, every one rare or better. Always jumbo. The Overstuffed Packs relic shows one more.`]);
          f.push(['Price', `$${G.ELITE_PACK_PRICE[p.kind]} at elite merchants from world 2 on (one Creature and one Magic pack each visit). Epic and up come at the merchant's tripled odds, 6x with the Four-Leaf Clover.`]);
        } else {
        f.push(['What it does', `Open it and choose 1 of ${n} ${p.kind === 'spell' ? 'spells' : 'units'} to keep.${p.jumbo ? ' A jumbo pack holds 2 extra choices.' : ''} The Overstuffed Packs relic shows one more.`]);
        f.push(['Price', `$${G.PACK_PRICE[p.kind][p.jumbo ? 1 : 0]} in the shop after each battle.${p.jumbo ? ' Jumbo packs turn up about 1 time in 5.' : ''}`]); }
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
      const aw = 112, ah = it.kind === 'pack' ? 150 : 112, ax = 90 - aw / 2, ay = it.kind === 'relic' && G.frameAbove ? 46 + Math.ceil(G.frameAbove(aw)) : 56; // (a greater relic's crown stays clear of the panel's rim)
      if (it.kind === 'pack') { if (G.drawPack) G.drawPack(c, it.pack.kind, ax, ay, aw, ah, t, { jumbo: it.pack.jumbo, elite: it.pack.elite }); }
      else if (G.drawItem) G.drawItem(c, it.item, ax, ay, aw, ah, t);
      if (G.flavorText && G.flavorOf) G.flavorText(c, G.flavorOf(it), 90, ay + ah + 19, 142, { size: 9.5, min: 8, lines: 5 });
      // the facts
      const tx = 176, tw = G.W - tx - 26; let y = 60;
      G.txt(c, it.d.name, tx, y, col, 17, 'left', true, true); y += 18;
      const kindName = { relic: 'Relic', gem: 'Evolve Gem', pack: 'Booster Pack', scroll: 'Scroll', muster: 'Item' }[it.kind];
      G.txt(c, kindName + (it.kind === 'gem' ? ` · ${it.item.rarity === 'prismatic' ? 'Any rarity' : G.RAR[it.item.rarity].name}` : ''), tx, y, '#a098b0', 10, 'left'); y += 18;
      const facts = itemFacts(it), low = G.bodyMin(11), tall = (z) => facts.reduce((a, [, b]) => a + z * 1.2 + 6 + (b ? G.proseLines(c, b, tw, z).length * z * 1.22 : 92), y); let z = G.bodyPx(); while (G.bodyDown(z) > low - 0.01 && tall(z) > G.H - 44) z = G.bodyDown(z); // (every page's words in one size; a page with more to say than it holds: a step smaller)
      for (const [head, body] of facts) {
        if (y > G.H - 60) break;
        G.txt(c, head, tx, y, '#ffd23a', z, 'left', true); y += z * 1.2;
        if (body) { y = G.prose(c, body, tx, y, tw, { size: z }) + 6; continue; }
        // pack odds: one bar per rarity that has cards of this kind (a roll with none rerolls, so the rest share it)
        const pool = it.pack.kind === 'spell' ? Object.values(G.SPELLS) : Object.values(G.UNITS).filter((d) => G.onSale(d));
        const od = G.Run.rarityOdds(it.pack.elite ? 'elite' : null), wOf = (r) => od[r.idx]; // (the Clover is not counted here)
        const rs = (G.RARITIES || []).filter((r) => wOf(r) > 0 && pool.some((d) => d.rarity === r.id)), tot = rs.reduce((a, r) => a + wOf(r), 0), bw = Math.max(60, Math.min(220, tw - 110));
        for (const r of rs) { if (y > G.H - 40) break; const pc = (wOf(r) / tot) * 100;
          G.txt(c, r.name, tx, y + 4, r.color, 10, 'left', true);
          c.fillStyle = '#140c10'; c.fillRect(tx + 72, y, bw, 8); c.fillStyle = r.color; c.fillRect(tx + 73, y + 1, Math.max(1, (bw - 2) * pc / 100), 6);
          G.txt(c, `${pc < 1 ? +pc.toFixed(2) : Math.round(pc * 100) / 100}%`, tx + 78 + bw, y + 4, '#cfc6d8', 10, 'left'); y += 13; }
        if (G.RELICS && G.RELICS.clover && y < G.H - 50) { G.txt(c, 'The Four-Leaf Clover relic tilts these toward rarer cards.', tx, y + 3, '#a8a0b8', G.bodyPx('note'), 'left'); y += 13; }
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
    open() { tab = 0; G.overlay = menuOverlay(); G.Sfx.play('card'); },
    settings() { tab = 0; G.overlay = settingsOverlay(); G.Sfx.play('card'); },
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
  // Only the margins themselves are painted. What they show is taken from the screen some eight times a second (each time the whole screen has to be copied) and
  // let in softly, so it still flows; a new scene is there at once
  let AMB = null, AG = null, NEW = null, NG = null, OUTC = null, OG2 = null, SHD = null, took = -1e9, amb = 0, of = null, shOf = ''; G.Mem.addGone(() => { AMB = null; shOf = ''; took = -1e9; });
  // how dark the margins are, painted on the small picture itself (it is soft enough): a tint, and darker toward the screen's corners
  function shade(W, H, ox, oy, sw, sh) { const c = document.createElement('canvas'); c.width = 96; c.height = 54; const g = c.getContext('2d'), im = g.createImageData(96, 54), r0 = Math.min(sw, sh) * 0.55, r1 = Math.hypot(W, H) * 0.55;
    for (let v = 0; v < 54; v++) for (let u = 0; u < 96; u++) { const px = (u + 0.5) / 96 * sw, py = (v + 0.5) / 54 * sh, X = ox < 1 ? ox + px : u < 48 ? ox - px : ox + 2 * sw - px, Y = oy < 1 ? oy + py : v < 27 ? oy - py : oy + 2 * sh - py, k = Math.max(0, Math.min(1, (Math.hypot(X - W / 2, Y - H / 2) - r0) / (r1 - r0))) * 0.45, a = 0.3 + k * 0.7, i = (v * 96 + u) * 4, q = k / a; im.data[i] = 10 + (6 - 10) * q; im.data[i + 1] = 6 + (3 - 6) * q; im.data[i + 2] = 12 + (8 - 12) * q; im.data[i + 3] = a * 255; }
    g.putImageData(im, 0, 0); return c; }
  G.drawBleed = (c) => {
    const ox = G.OX || 0, oy = G.OY || 0; if (ox < 1 && oy < 1) return;
    const cv = G.cv, W = cv.width, H = cv.height, sw = Math.round(G.W * G.S), sh = Math.round(G.H * G.S), now = performance.now();
    if (!AMB) { const mk = () => { const a = document.createElement('canvas'); a.width = 96; a.height = 54; const g = a.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; return [a, g]; }; [AMB, AG] = mk(); [NEW, NG] = mk(); [OUTC, OG2] = mk(); }
    const cut = of !== G.scene || !!G.fade; if (cut || now - took > 125) { took = now; of = G.scene; NG.drawImage(cv, ox, oy, sw, sh, 0, 0, 96, 54); }
    amb += G.dt || 0.016; if (cut || amb > 0.03) { /* (a blurred glow that follows slowly: 30 times a second will do) */ AG.globalAlpha = cut ? 1 : Math.min(1, amb * 10); amb = 0; AG.drawImage(NEW, 0, 0); if (shOf !== [W, H, ox, oy, sw, sh].join()) { shOf = [W, H, ox, oy, sw, sh].join(); SHD = shade(W, H, ox, oy, sw, sh); } OG2.drawImage(AMB, 0, 0); OG2.drawImage(SHD, 0, 0); }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; const xs = [[0, ox, -1], [ox, sw, 0], [ox + sw, W - ox - sw, 1]], ys = [[0, oy, -1], [oy, sh, 0], [oy + sh, H - oy - sh, 1]];
    for (const [y, h, fy] of ys) for (const [x, w, fx] of xs) { if ((!fx && !fy) || w < 1 || h < 1) continue; const u = w / sw * 96, v = h / sh * 54; // (mirrored at the edge of the scene)
      c.save(); c.translate(fx ? x + w : x, fy ? y + h : y); c.scale(fx ? -1 : 1, fy ? -1 : 1); c.drawImage(OUTC, fx > 0 ? 96 - u : 0, fy > 0 ? 54 - v : 0, fx ? u : 96, fy ? v : 54, 0, 0, w, h); c.restore(); }
    c.restore();
  };
})();
