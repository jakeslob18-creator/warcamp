// ===== WARCAMP — team size, shown one way everywhere: a small war banner with the number on it =====
// On a card it hangs from the art window's top right corner (how much of your team the card takes); in the shop, on the map and
// in the warband it is the big standard on the TEAM SIZE plate (how much your team holds).
//   G.drawTeamBanner(c, cx, top, w, label, o)   the banner alone: w wide, G.TEAM_BANNER_H * w tall, hung at (cx, top); label null: blank
//                                               o.col 'blue' | 'gold' (team full) | 'red' (doesn't fit) · o.sway -1..1 · o.pole: on a standing pole
//   G.drawTeamPlate(c, x, y, w, h, o)           the plate: o.need (what your units would take), o.max
(() => {
  const COL = { blue: ['#5a96ff', '#2f62e0', '#1b3a94', '#cfe0ff'], gold: ['#ffd75a', '#e8a524', '#9a6410', '#fff6d0'], red: ['#ff8a6a', '#d8402c', '#80180e', '#ffe0d8'] }, INK = '#140c10';
  const H = (G.TEAM_BANNER_H = 1.3);
  G.drawTeamBanner = (c, cx, top, w, label, o = {}) => {
    const [hi, mid, lo, pale] = COL[o.col] || COL.blue, h = w * H, rod = Math.max(1.2, w * 0.1), x0 = cx - w * 0.43, x1 = cx + w * 0.43, y0 = top + rod * 0.8, y1 = top + h, notch = h * 0.17, s = (o.sway || 0) * w * 0.05, ln = Math.max(0.8, w * 0.055);
    const cloth = (d) => { c.beginPath(); c.moveTo(x0 - d, y0); c.lineTo(x1 + d, y0); c.quadraticCurveTo(x1 + d + s * 0.4, (y0 + y1) / 2, x1 + d + s, y1 + d * 1.3); c.lineTo(cx + s, y1 - notch + d * 1.2); c.lineTo(x0 - d + s, y1 + d * 1.3); c.quadraticCurveTo(x0 - d + s * 0.4, (y0 + y1) / 2, x0 - d, y0); c.closePath(); };
    c.save(); c.lineJoin = 'round';
    if (o.pole) { c.fillStyle = INK; c.fillRect(cx - rod * 0.75, top - rod * 1.4, rod * 1.5, h + rod * 2.6); c.fillStyle = '#7a4a22'; c.fillRect(cx - rod * 0.4, top - rod, rod * 0.8, h + rod * 2); }
    cloth(ln); c.fillStyle = INK; c.fill();
    cloth(0); const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, hi); g.addColorStop(0.45, mid); g.addColorStop(1, lo); c.fillStyle = g; c.fill();
    c.save(); cloth(0); c.clip(); // a gold hem along the tails, a fold of light down the hoist
    c.strokeStyle = o.col === 'gold' ? '#fff2b0' : '#ffd060'; c.lineWidth = Math.max(1, w * 0.1); c.beginPath(); c.moveTo(x0 + s, y1); c.lineTo(cx + s, y1 - notch); c.lineTo(x1 + s, y1); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(x0, y0, Math.max(1, w * 0.1), h); c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(x0, y0, w, Math.max(1, w * 0.07)); c.restore();
    // the rod it hangs from, a ball at each end
    c.fillStyle = INK; c.fillRect(cx - w / 2, top - ln * 0.8, w, rod + ln * 1.6); c.beginPath(); c.arc(cx - w / 2, top + rod / 2, rod * 0.75 + ln, 0, 7); c.arc(cx + w / 2, top + rod / 2, rod * 0.75 + ln, 0, 7); c.fill();
    c.fillStyle = '#e8b040'; c.fillRect(cx - w / 2, top, w, rod); c.fillStyle = '#fff0b0'; c.fillRect(cx - w / 2, top, w, rod * 0.4); c.fillStyle = '#ffd060'; c.beginPath(); c.arc(cx - w / 2, top + rod / 2, rod * 0.75, 0, 7); c.fill(); c.beginPath(); c.arc(cx + w / 2, top + rod / 2, rod * 0.75, 0, 7); c.fill();
    if (label != null && label !== '') { const str = String(label), my = y0 + (y1 - notch - y0) * 0.52; let fs = w * 0.82; c.font = `700 ${fs}px ${G.FONT}`; const mw = c.measureText(str).width; if (mw > w * 0.8) { fs *= w * 0.8 / mw; c.font = `700 ${fs}px ${G.FONT}`; }
      c.textAlign = 'center'; c.textBaseline = 'middle'; const m = c.measureText(str), dy = m.actualBoundingBoxAscent != null ? (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 : fs * 0.05; // (the digits' ink centred, not the font's box)
      c.lineWidth = Math.max(1.4, fs * 0.22); c.strokeStyle = o.col === 'gold' ? '#5a3208' : '#0c1430'; if (o.col === 'red') c.strokeStyle = '#3a0804'; c.strokeText(str, cx + s * 0.5, my + dy); c.fillStyle = '#ffffff'; c.fillText(str, cx + s * 0.5, my + dy); }
    c.restore(); void pale;
  };
  // the plate of the shop, the map and the warband: the standard with your team size, and a bar that shows how much of it
  // your units would take (blue: room left, gold: they fill it, more than fits: you choose who fights)
  G.drawTeamPlate = (c, x, y, w, h, o) => {
    const max = o.max, need = o.need, over = need > max, full = need === max; G.panel(c, x, y, w, h, '#16182c', '#0c0a14', '#c9a050');
    const bw = Math.min(h * 0.72, (h + 6) / H), bx = x + 8 + bw / 2; G.drawTeamBanner(c, bx, y - 3, bw, max, { col: 'blue', sway: Math.sin((G.time || 0) * 1.8) });
    const tx = x + 8 + bw + 9, tw = x + w - 9 - tx, fs = Math.max(8.5, Math.min(12, h * 0.3)); G.txt(c, 'TEAM SIZE', tx, y + h * 0.26, '#cfe0ff', fs, 'left', true, true);
    if (need == null) return; const by = Math.round(y + h * 0.42), bh = Math.max(4, Math.round(h * 0.14)), n = Math.min(max, 40), pw = tw / n;
    c.fillStyle = '#08060c'; c.fillRect(tx - 1, by - 1, tw + 2, bh + 2);
    for (let i = 0; i < n; i++) { const a = Math.round(tx + i * pw), b = Math.round(tx + (i + 1) * pw) - (pw >= 3 ? 1 : 0), on = i < need; c.fillStyle = on ? (over || full ? '#ffc531' : '#3d8bff') : '#2c2840'; c.fillRect(a, by, Math.max(1, b - a), bh); if (bh > 3) { c.fillStyle = on ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.07)'; c.fillRect(a, by, Math.max(1, b - a), 1); } }
    G.txt(c, `Your units: ${need}`, tx, y + h * 0.72, over || full ? '#ffd98a' : '#b8d0ff', Math.max(8, Math.min(10.5, h * 0.27)), 'left');
  };
  // what the plate means, on hover or hold (shown with the banner itself)
  G.TEAM_TIP = { k: 'team_size', pol: 0, name: 'Team size', col: '#9ac0ff', desc: 'How much you can field in one battle. The banner on a unit card shows how much of it that card takes. It grows with every stage, and what you leave unused pays gold after a win.',
    get icon() { if (!this._i) { const cv = document.createElement('canvas'); cv.width = cv.height = 54; G.drawTeamBanner(cv.getContext('2d'), 27, 4, 36, null); this._i = cv; } return this._i; } };
  // what all the units you own would take together
  G.teamNeed = () => (G.Run.s ? G.Run.s.hand.reduce((a, cd) => a + (cd.kind === 'spell' ? 0 : G.costOf(cd)), 0) : 0);
})();
