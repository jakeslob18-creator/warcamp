// WARCAMP colorblind modes. (User, 23 Dec: "make the colorblind modes work a bit better, and not lag the game. It's too oversaturated right now".)
// They used to run the whole finished picture through a colour matrix: garish, and a second pass over every pixel of the screen, every frame. Now the
// world keeps its own colours and only what SAYS something with its colour changes: health bars, the rings on the ground, rarities (names, gems, stars),
// good and bad news in words, buttons, the rims of status icons, the glow of a card that evolves. Every set was worked out against a model of that kind
// of eye (Machado 2009; work/cbsafe): any two that must be told apart are at least 34 (rarities) apart in CIELAB for it, and stay close to their usual
// look. And colour is never alone: with a mode on, the enemy's bars are notched and his rings broken. Off costs nothing; on, a table lookup per word.
// Only 'No color' still greys the whole picture, with the browser's own grey filter (made for that, unlike the matrix).
(() => {
  const G = window.G, KEY = 'warcamp_colorblind', RAR0 = Object.fromEntries(G.RARITIES.map((r) => [r.id, r.color]));
  const set = (good, soft, bad, warn, go, stop) => Object.assign({}, ...[['#7dff8a', '#5dff7c', '#35e65c', '#5aff7a', '#7dffa0'].map((k) => ({ [k]: good })), ['#c8ffb8', '#a8ffbc'].map((k) => ({ [k]: soft })),
    ['#ff7a7a', '#ff7a6a', '#ff8a8a', '#ff9a8a', '#ff9a9a', '#ff6a5a', '#ff5a5a'].map((k) => ({ [k]: bad })), ['#ff4a4a'].map((k) => ({ [k]: warn })), [{ '#3d8b4a': go, '#c0402a': stop }]].flat());
  const RG = { sig: set('#74ccff', '#c4eaff', '#ff9a3a', '#ff8a1e', '#2b6ea6', '#b8621a'), own: ['#12303e', '#7fe4ff', '#d8f8ff'], foe: ['#3e2008', '#ff7a14', '#ffc48a'], mana: '#3558e8', rim: ['#8fe6ff', '#ff8a1e', '#8a30d0'], ring: ['rgba(110,190,255,0.9)', 'rgba(255,154,42,0.95)'] };
  const MODES = {
    deutan: Object.assign({}, RG, { rar: { common: '#9aa0a6', uncommon: '#76eb80', rare: '#889fff', epic: '#8f3cf5', legendary: '#ffc531', mythic: '#d60042' } }),
    protan: Object.assign({}, RG, { rar: { common: '#9aa0a6', uncommon: '#42bb5b', rare: '#6797ff', epic: '#a040f5', legendary: '#ffc531', mythic: '#e40044' } }),
    tritan: { sig: {}, own: ['#123a1c', '#3ee070', '#a8ffbc'], foe: ['#4a1418', '#ff3e50', '#ff9aa4'], mana: '#2f55d8', rim: ['#3ee070', '#ff4a5a', '#8a30d0'], ring: ['rgba(70,140,255,0.9)', 'rgba(255,70,60,0.9)'], rar: { common: '#a8acb0', uncommon: '#4ec35d', rare: '#1a6cdc', epic: '#b04dff', legendary: '#ffc531', mythic: '#ff3d5e' } },
    mono: { grey: true, sig: set('#ffffff', '#ffffff', '#a8a8a8', '#ffffff', '#4a4a4a', '#747474'), own: ['#2a2a2a', '#f4f4f4', '#ffffff'], foe: ['#141414', '#7a7a7a', '#a8a8a8'], mana: '#b4b4b4', rim: ['#ffffff', '#8a8a8a', '#505050'], ring: ['rgba(255,255,255,0.95)', 'rgba(12,12,12,0.95)'], rar: { common: '#808080', uncommon: '#979797', rare: '#adadad', epic: '#c4c4c4', legendary: '#dedede', mythic: '#ffffff' } },
  };
  for (const M of Object.values(MODES)) {
    M.ring = ((R) => (c, u, hx) => { c.strokeStyle = R[u.team ? 1 : 0]; c.lineWidth = 1; if (u.team) c.setLineDash([4, 2.5]); c.beginPath(); c.ellipse(u.x + hx, u.y, u.rad + 1.5, u.rad * 0.45 + 1, 0, 0, 7); c.stroke(); if (u.team) c.setLineDash([]); })(M.ring);
    M.bar = (c, u, x, y, w, fw, h) => { const K = u.team ? M.foe : M.own; c.fillStyle = K[0]; c.fillRect(x, y, w, h); c.fillStyle = K[1]; c.fillRect(x, y, fw, h); c.fillStyle = K[2]; c.fillRect(x, y, fw, 1); if (u.team) { c.fillStyle = K[0]; for (let i = 3; i < fw; i += 4) c.fillRect(x + i, y, 1, h); } }; // (the enemy's bar is notched)
  }
  G.COLORBLIND = [['off', 'Off'], ['deutan', 'Red-green 1'], ['protan', 'Red-green 2'], ['tritan', 'Blue-yellow'], ['mono', 'No color']]; // (red-green 1: green-weak eyes, the common kind; 2: red-weak ones)
  const T0 = G.txt, B0 = G.button, P0 = G.panel; let sig = null; const sg = (col) => sig[col] || col;
  const T1 = (c, s, x, y, col, ...r) => T0(c, s, x, y, sig[col] || col, ...r), B1 = (c, l, x, y, w, h, col, ...r) => B0(c, l, x, y, w, h, sig[col] || col, ...r), P1 = (c, x, y, w, h, col, edge, lite) => P0(c, x, y, w, h, col, edge, sig[lite] || lite);
  G.setColorblind = (id, keep) => {
    const M = MODES[id] || null; G.CB = M ? id : 'off'; if (!keep) try { localStorage.setItem(KEY, G.CB); } catch (e) { /* not kept */ }
    G.CBC = M; sig = M && M.sig; G.sg = M ? sg : (col) => col; G.txt = M ? T1 : T0; G.button = M ? B1 : B0; G.panel = M ? P1 : P0;
    for (const r of G.RARITIES) r.color = M ? M.rar[r.id] : RAR0[r.id];
    if (!keep || M) { for (const f of ['_clearFrames', '_clearStatusIcons', '_clearGems']) if (G[f]) G[f](); if (G.gemIcon && G.buildGemIcons) { for (const r of G.RARITIES) delete G.gemIcon[r.id]; G.buildGemIcons(); } } // (pictures with those colours in them are painted again)
    G.cv.style.filter = M && M.grey ? 'grayscale(1)' : ''; };
  G.CB = 'off'; G.sg = (col) => col;
  G.loadColorblind = () => { let v = null; try { v = localStorage.getItem(KEY); } catch (e) { /* none kept */ } if (v && v !== 'off') G.setColorblind(v, true); }; // (the one chosen last time: js/core.js, once there is a canvas)
})();
