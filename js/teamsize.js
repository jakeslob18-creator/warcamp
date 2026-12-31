// ===== WARCAMP — team size, shown one way everywhere: a small war banner with the number on it =====
// On a card it hangs from the art window's top right corner (how much of your team the card takes); in the shop, on the map and
// in the warband it is the big standard on the TEAM SIZE plate (how much your team holds).
//   G.drawTeamBanner(c, cx, top, w, label, o)   the banner alone: about w wide, G.TEAM_BANNER_H * w tall, hung at (cx, top); label null: blank, with a sword on it
//                                               o.col 'blue' | 'gold' (team full) | 'red' (doesn't fit) · o.sway -1..1 · o.big: a larger number (the plate's)
//   G.drawTeamPlate(c, x, y, w, h, o)           the plate: o.need (what your units would take), o.max
(() => {
  const INK = '#140c10';
  const H = (G.TEAM_BANNER_H = 1.3);
  // the banner is a pixel sprite like the sword, shield and heart on the cards (js/cards.js pixSprite): one art pixel is one unit of
  // the screen, two on big cards. Two cuts of it: a full one and a little one for small places.
  const PAL = { // cloth: highlight, light, middle, fold, dark edge, shadow under the rod; the emblem on a blank one
    blue: { h: '#8db8ff', l: '#5a92ff', m: '#3d74f0', s: '#2c5ad0', d: '#20429e', n: '#1a3380', e: '#dbe8ff', E: '#a8c4f8' },
    gold: { h: '#fff0a8', l: '#ffd85a', m: '#f0b22c', s: '#d08e1c', d: '#a06612', n: '#7c4c0c', e: '#fffbe6', E: '#ffe9a4' },
    red: { h: '#ffa890', l: '#f8685a', m: '#dc4034', s: '#b42c26', d: '#861c1a', n: '#661214', e: '#ffe8e0', E: '#ffc0b0' } };
  const METAL = { y: '#fff0b0', Y: '#f0bc48', G: '#c88a24', O: '#8a5414' };
  const FULL = ['yY............yY', 'YGyyyyyyyyyyyyYG', 'GOYYYYYYYYYYYYGO', '..nnnnnnnnnnnn..', '..hlmssmmmlmsd..', '..hlmssmmmlmsd..', '..hlmmsmmmlmsd..', '..hlmmsmmmlmsd..', '..hlmmssmmllsd..',
    '..hlmmssmmmlsd..', '..hllmssmmmlsd..', '..hllmssmmmlsd..', '..hllmmssmmlsd..', '..hmlmmssmmlsd..', '..hmlmmssmmlsd..', '..hmlmmmssmlsd..', '..hmlmmyysmlsd..', '..hmlmyYYysmsd..', '..hmmyG..GYmsd..', '..hyYG....GYYd..', '..yYG......GYG..'];
  const SMALL = ['YyyyyyyyyY', 'GOYYYYYYOG', '.nnnnnnnn.', '.hlmsmlsd.', '.hlmsmlsd.', '.hlmssmsd.', '.hlmssmsd.', '.hmlmssld.', '.hmlmssld.', '.hmlyYsld.', '.hmyGGYsd.', '.hyG..GYd.', '.yG....GY.'];
  const SWORD = [[7, 6, 'e'], [8, 6, 'E'], [7, 7, 'e'], [8, 7, 'E'], [7, 8, 'e'], [8, 8, 'E'], [7, 9, 'e'], [8, 9, 'E'], [7, 10, 'e'], [8, 10, 'E'], [5, 11, 'e'], [6, 11, 'e'], [7, 11, 'e'], [8, 11, 'e'], [9, 11, 'e'], [10, 11, 'E'], [7, 12, 'E'], [8, 12, 'E'], [7, 13, 'e'], [8, 13, 'E']];
  const DAGGER = [[4, 4, 'e'], [5, 4, 'E'], [4, 5, 'e'], [5, 5, 'E'], [3, 6, 'e'], [4, 6, 'e'], [5, 6, 'e'], [6, 6, 'E'], [4, 7, 'e'], [5, 7, 'E']];
  const SPR = {};
  if (G.Mem) G.Mem.addGone(() => { for (const k in SPR) delete SPR[k]; }); // (every kept picture turned blank: js/core.js)
  const sprite = (small, col, sway, blank) => { // sway -1, 0 or 1: the lower half of the cloth has swung a pixel to that side
    const key = `${small ? 's' : 'f'}${col}${sway}${blank ? 'b' : ''}`; if (SPR[key]) return SPR[key];
    const rows = small ? SMALL : FULL, pal = PAL[col] || PAL.blue, [cv, g] = G.Art.canvas(rows[0].length + 2, rows.length + 2), turn = small ? 7 : 11;
    const put = (x, y, ch) => { g.fillStyle = pal[ch] || METAL[ch]; g.fillRect(x + 1 + (y >= turn ? sway : 0), y + 1, 1, 1); };
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') put(x, y, ch); })); if (blank) for (const [x, y, ch] of small ? DAGGER : SWORD) put(x, y, ch);
    G.Art.finish(cv, { seed: 7, noise: 0, grad: 0, outline: INK }); return (SPR[key] = cv); };
  G.drawTeamBanner = (c, cx, top, w, label, o = {}) => {
    const small = w < 15.5 || (w >= 21 && w < 30), base = small ? 12 : 18, k = w < 10.5 ? w / base : Math.max(1, Math.round(w / base)), blank = label == null || label === '';
    const sw = o.sway || 0, cv = sprite(small, o.col || 'blue', sw > 0.45 ? 1 : sw < -0.45 ? -1 : 0, blank), W = cv.width * k, x = Math.round(cx - W / 2), y = Math.round(top - k);
    c.save(); c.imageSmoothingEnabled = k !== Math.round(k); c.drawImage(cv, x, y, W, cv.height * k);
    if (!blank) { // the number on the cloth, written like the other numbers of the card
      const str = String(label), mx = x + W / 2, my = y + cv.height * k * (small ? 0.5 : 0.49), fs = W * (small ? 0.58 : 0.54); c.font = `700 ${fs}px ${G.FONT}`; { const mw = c.measureText(str).width; if (mw > W * 0.86) c.font = `700 ${fs * W * 0.86 / mw}px ${G.FONT}`; } const a = G.pixScale(c), px = Math.round(fs * G.pixCalm(a, c) * 0.098 * 1.25);
      if (o.big && G.pixFig && px > 0) G.pixFig(c, str, mx, my, { fig: [px, 0], room: W * 0.92, a }); else G.pixNum(c, str, mx, my, '#ffffff', fs, 'center', true); }
    c.restore();
  };
  G.bannerBox = (cx, top, w) => { const small = w < 15.5 || (w >= 21 && w < 30), rows = small ? SMALL : FULL, k = w < 10.5 ? w / (small ? 12 : 18) : Math.max(1, Math.round(w / (small ? 12 : 18))), W = (rows[0].length + 2) * k; return [Math.round(cx - W / 2), Math.round(top - k), W, (rows.length + 2) * k]; }; // (what it covers, as drawTeamBanner draws it, its dark line included)
  // where to hang one about w wide so that it is right in the middle of a box from y down, h tall (it is drawn in whole pixels, so it is seldom just as tall as asked for. User, 28 Dec: "so that it isnt slightly higher than the middle in its UI box")
  G.bannerTop = (w, y, h) => { const small = w < 15.5 || (w >= 21 && w < 30), base = small ? 12 : 18, k = w < 10.5 ? w / base : Math.max(1, Math.round(w / base)); return y + (h - ((small ? SMALL : FULL).length + 2) * k) / 2 + k; };
  // The bar: how much of it is taken, in one smooth piece without any lines in it (user, 28 Dec: "Make it so the team size bar no longer has any lines in it, but keep it a smooth progress/capacity bar instead"); its ends on whole pixels of the screen
  G.teamBar = (c, x, y, w, h, used, max, col, bed = '#2c2840', foot) => { const m = c.getTransform(), a = Math.abs(m.b) < 1e-4 && m.a > 0 ? m.a : 1, R = (v) => (Math.round(v * a + m.e) - m.e) / a, x0 = R(x), x1 = R(x + w), xf = used > 0 ? R(x0 + (x1 - x0) * Math.min(1, used / Math.max(1, max))) : x0;
    c.fillStyle = '#08060c'; c.fillRect(x0 - 1, y - 1, x1 - x0 + 2, h + 2); c.fillStyle = bed; c.fillRect(x0, y, x1 - x0, h); if (xf > x0) { c.fillStyle = col; c.fillRect(x0, y, xf - x0, h); }
    if (h > 3) { c.fillStyle = 'rgba(255,255,255,0.07)'; c.fillRect(xf, y, x1 - xf, 1); if (xf > x0) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x0, y, xf - x0, 1); } } if (foot) { c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(x0, y + h - 1, x1 - x0, 1); } };
  // the plate of the shop, the map and the warband: the standard with your team size, and a bar that shows how much of it
  // your units would take (blue: room left, gold: they fill it, more than fits: you choose who fights)
  G.drawTeamPlate = (c, x, y, w, h, o) => {
    const max = o.max, need = o.need, over = need > max, full = need === max; G.panel(c, x, y, w, h, '#16182c', '#0c0a14', '#c9a050');
    const bw = (h - 13) / H, bx = x + 9 + bw / 2; G.drawTeamBanner(c, bx, G.bannerTop(bw, y, h), bw, max, { col: 'blue', big: true, sway: Math.sin((G.time || 0) * 1.8) });
    const tx = x + 9 + bw + 9, tw = x + w - 9 - tx, fs = Math.max(8.5, Math.min(12, h * 0.3)); G.txt(c, 'TEAM SIZE', tx, y + h * (need == null ? 0.5 : 0.29), '#cfe0ff', fs, 'left', true, true);
    if (need == null) return; const bh = Math.max(8, Math.round(h * 0.32)), by = Math.round(y + h * 0.45);
    G.teamBar(c, tx, by, tw, bh, need, max, over || full ? '#e8a21c' : '#3d8bff');
    // how much of it is taken, in the bar itself, never more than there is (user, 30 Dec: "Make it so the total units on your team (capped at the max amount you can hold) is shown within the team size progress bar in the shop. Make the UI sizeable so its readable, while still fitting it within the bar itself")
    G.txt(c, `${Math.min(need, max)} / ${max}`, tx + tw / 2, by + bh / 2 - 0.4 /* (as much bar over it as under it: user, 30 Dec) */, '#fff', G.fitPx(c, `${max} / ${max}`, tw - 8, bh * 0.92), 'center', true, true);
  };
  // what the plate means, on hover or hold (shown with the banner itself)
  G.TEAM_TIP = { k: 'team_size', pol: 0, name: 'Team size', col: '#9ac0ff', get desc() { const n = G.teamNeed(); return `How much you can field in one battle. The banner on a unit card shows how much of it that card takes. It grows with every stage, and what you leave unused pays gold after a win.${n ? ` All your units together would take ${n}.` : ''}`; },
    get icon() { if (!this._i) { const cv = document.createElement('canvas'); cv.width = cv.height = 54; G.drawTeamBanner(cv.getContext('2d'), 27, 4, 36, null); this._i = cv; } return this._i; } };
  // what all the units you own would take together
  G.teamNeed = () => (G.Run.s ? G.Run.s.hand.reduce((a, cd) => a + (cd.kind === 'spell' ? 0 : G.costOf(cd)), 0) : 0);
})();
