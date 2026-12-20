// ===== WARCAMP — card rendering =====
// Art-forward cards: the art fills the card inside a rarity frame (wood / stone / copper / silver / gold / platinum,
// each with a rarity-coloured gem). Stats sit inside emblems: number over a sword (ATK), inside a shield (ARMOR)
// and inside a heart (HP); every number on a card shares one size.
G.uid = () => Math.random().toString(36).slice(2, 9);
G.cardDef = (card) => (card.kind === 'spell' ? G.SPELLS[card.id] : G.UNITS[card.id]);
G.cardPrice = (card) => G.RAR[G.cardDef(card).rarity].price;
G.sellPrice = (card) => Math.max(1, Math.floor(G.cardPrice(card) / 2) * (card.tier || 1));
G.fmtNum = (v) => { v = Math.round(v); return v >= 10000 ? Math.round(v / 1000) + 'k' : v >= 1000 ? (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(v); };

(() => {
  const SPELL_BG = { heal: '#2f8a4a', lightning: '#3a5ad8', drums: '#a8402a', fireball: '#d0561a', meteor: '#8a3a1a' };
  const sh = (c, f) => G.Art.shade(c, f);
  const fit = (c, s, size, maxW, min = 6, head = false) => { // shrink text until it fits (names / labels only)
    while (size > min) { c.font = `700 ${size}px ${head ? G.FONT_H : G.FONT}`; if (c.measureText(s).width <= maxW) break; size -= 0.5; }
    return size;
  };

  // ---------- frame materials, increasingly lavish by rarity ----------
  // Rounded, bevelled frames with depth (outer bevel, recessed window, inner shadow), perfectly symmetric.
  // wood (carved) → stone (masonry + corner caps) → copper (polished, rivets, scrollwork, big gem)
  // → silver (engraved filigree, side gems) → gold (crest, multiple gems, glow) → platinum (jewelled corners, radiant gem).
  const MAT = {
    common:    { name: 'wood',     stops: ['#c08a52', '#8a5a30', '#6a4220', '#3a2210'], lite: '#e0b07a', dark: '#2a160a' },
    uncommon:  { name: 'stone',    stops: ['#c6cad2', '#9a9ea8', '#7c8088', '#4a4c54'], lite: '#e8ecf2', dark: '#33353c' },
    rare:      { name: 'copper',   stops: ['#ffd2a8', '#e08a52', '#a8521e', '#5a2408'], lite: '#ffe6cc', dark: '#3e1604' },
    epic:      { name: 'silver',   stops: ['#ffffff', '#d4dce8', '#9aa6b8', '#58627a'], lite: '#ffffff', dark: '#3a4258' },
    legendary: { name: 'gold',     stops: ['#fff6b8', '#f2c444', '#c08a14', '#6a4404'], lite: '#fffbe0', dark: '#4a2e02' },
    mythic:    { name: 'platinum', stops: ['#ffffff', '#e6ecfa', '#b8c2d8', '#7a86a2'], lite: '#ffffff', dark: '#4a5470' },
  };
  const frameThick = (w) => Math.max(3, Math.round(w * 0.06));
  const K = 3, PAD = 6; // frames are cached at 3× with padding so crests, gems and glows can overhang the edge
  const frameCache = new Map();
  const rrPath = (c, x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

  function gem(c, cx, cy, r, col, set) { // brilliant-cut gem in a metal setting
    if (set) {
      c.fillStyle = '#0c0709'; c.beginPath(); c.arc(cx, cy, r * 1.42 + 0.6, 0, 7); c.fill();
      const sg = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r); sg.addColorStop(0, set.lite); sg.addColorStop(0.5, set.mid || set.lite); sg.addColorStop(1, set.dark);
      c.fillStyle = sg; c.beginPath(); c.arc(cx, cy, r * 1.42, 0, 7); c.fill();
      c.fillStyle = set.dark; for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; c.beginPath(); c.arc(cx + Math.cos(a) * r * 1.08, cy + Math.sin(a) * r * 1.08, Math.max(0.35, r * 0.2), 0, 7); c.fill(); }
    }
    const P = (rad, i) => { const a = -Math.PI / 2 + Math.PI / 8 + i * Math.PI / 4; return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]; };
    c.fillStyle = '#0c0709'; c.beginPath(); for (let i = 0; i < 8; i++) { const [x, y] = P(r + 0.6, i); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.fill();
    for (let i = 0; i < 8; i++) { // facets lit from the top-left
      const [x1, y1] = P(r, i), [x2, y2] = P(r, i + 1), am = -Math.PI / 2 + Math.PI / 8 + (i + 0.5) * Math.PI / 4;
      const f = Math.cos(am + Math.PI * 0.75); c.fillStyle = sh(col, f * 0.5 - 0.12);
      c.beginPath(); c.moveTo(cx, cy); c.lineTo(x1, y1); c.lineTo(x2, y2); c.fill();
    }
    c.fillStyle = sh(col, 0.28); c.beginPath(); for (let i = 0; i < 8; i++) { const [x, y] = P(r * 0.52, i); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.fill();
    c.fillStyle = sh(col, 0.6); c.beginPath(); for (let i = 5; i < 8; i++) { const [x, y] = P(r * 0.52, i); c.lineTo(x, y); } c.lineTo(cx, cy); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.ellipse(cx - r * 0.38, cy - r * 0.42, Math.max(0.45, r * 0.22), Math.max(0.3, r * 0.13), -0.7, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(cx + r * 0.25, cy + r * 0.2, Math.max(0.35, r * 0.12), Math.max(0.35, r * 0.12));
  }
  function rivet(c, x, y, r, m) { c.fillStyle = '#0c0709'; c.beginPath(); c.arc(x, y, r + 0.45, 0, 7); c.fill(); const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, 0.1, x, y, r); g.addColorStop(0, m.lite); g.addColorStop(1, m.dark); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  // run fn once per corner with the context mirrored, so corner ornaments are exactly symmetric
  const corners4 = (c, w, h, fn) => { for (const [x, y, sx, sy] of [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]]) { c.save(); c.translate(x, y); c.scale(sx, sy); fn(); c.restore(); } };

  function buildFrame(rarity, w, h) {
    const key = rarity + '|' + w + '|' + h; if (frameCache.has(key)) return frameCache.get(key);
    const m = MAT[rarity], idx = G.RAR[rarity].idx, col = G.RAR[rarity].color, b = frameThick(w);
    const R = Math.max(2.5, Math.min(w, h) * 0.07), ri = Math.max(1.2, R - b * 0.6);
    const pad = Math.max(PAD, Math.ceil(b * 2.6)); // room for crests, gems and glow to overhang
    const cv = document.createElement('canvas'); cv.width = (w + pad * 2) * K; cv.height = (h + pad * 2) * K;
    const c = cv.getContext('2d'); c.scale(K, K); c.translate(pad, pad); c.lineJoin = 'round'; c.lineCap = 'round';
    const lw = Math.max(0.45, b * 0.12), set = { lite: m.lite, mid: m.stops[1], dark: m.dark };
    const gems = [];
    const band = () => { c.beginPath(); rrPath(c, 0, 0, w, h, R); rrPath(c, b, b, w - b * 2, h - b * 2, ri); };
    // glow for gold / platinum
    if (idx >= 4) { c.save(); c.shadowColor = idx >= 5 ? 'rgba(200,190,255,0.95)' : 'rgba(255,205,80,0.9)'; c.shadowBlur = (idx >= 5 ? 5 : 4) * K; c.strokeStyle = idx >= 5 ? 'rgba(230,225,255,0.9)' : 'rgba(255,220,120,0.9)'; c.lineWidth = 1; c.beginPath(); rrPath(c, -0.5, -0.5, w + 1, h + 1, R + 0.5); c.stroke(); c.restore(); }
    // outline + drop depth
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); rrPath(c, -1, 0, w + 2, h + 1.6, R + 1); rrPath(c, b, b, w - b * 2, h - b * 2, ri); c.fill('evenodd');
    c.fillStyle = '#0c0709'; c.beginPath(); rrPath(c, -1, -1, w + 2, h + 2, R + 1); rrPath(c, b, b, w - b * 2, h - b * 2, ri); c.fill('evenodd');
    // band material
    c.save(); band(); c.clip('evenodd');
    const gr = c.createLinearGradient(0, 0, w * 0.6, h);
    gr.addColorStop(0, m.stops[0]); gr.addColorStop(0.3, m.stops[1]); gr.addColorStop(0.7, m.stops[2]); gr.addColorStop(1, m.stops[3]);
    c.fillStyle = gr; c.fillRect(-1, -1, w + 2, h + 2);
    const Rn = G.Art.rng(idx * 97 + w * 13 + h);
    if (m.name === 'wood') {
      c.strokeStyle = 'rgba(40,18,6,0.42)'; c.lineWidth = 0.3;
      for (let k = 1; k <= 3; k++) { const o = (b * k) / 4;
        c.beginPath(); for (let x = 0; x <= w; x += 1.5) c.lineTo(x, o + Math.sin(x * 0.5 + k * 1.7) * 0.22); c.stroke();
        c.beginPath(); for (let x = 0; x <= w; x += 1.5) c.lineTo(x, h - o + Math.sin(x * 0.5 + k * 1.7) * 0.22); c.stroke();
        c.beginPath(); for (let y = 0; y <= h; y += 1.5) c.lineTo(o + Math.sin(y * 0.5 + k * 1.7) * 0.22, y); c.stroke();
        c.beginPath(); for (let y = 0; y <= h; y += 1.5) c.lineTo(w - o + Math.sin(y * 0.5 + k * 1.7) * 0.22, y); c.stroke(); }
      c.strokeStyle = 'rgba(30,14,4,0.65)'; c.lineWidth = 0.45; // mitred joints like a real picture frame
      corners4(c, w, h, () => { c.beginPath(); c.moveTo(0.5, 0.5); c.lineTo(b, b); c.stroke(); });
    } else if (m.name === 'stone') {
      for (let i = 0; i < w * h * 0.05; i++) { c.fillStyle = Rn() < 0.5 ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.14)'; c.fillRect(Math.floor(Rn() * w * 2) / 2, Math.floor(Rn() * h * 2) / 2, 0.5, 0.5); }
      const n = Math.max(3, Math.round(w / (b * 3.4))), mm = Math.max(4, Math.round(h / (b * 3.4)));
      const seam = (x1, y1, x2, y2) => { c.strokeStyle = 'rgba(30,30,36,0.7)'; c.lineWidth = 0.45; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(x1 + 0.45, y1); c.lineTo(x2 + 0.45, y2); c.stroke(); };
      for (let i = 1; i < n; i++) { const x = (w * i) / n; seam(x, 0, x, b); seam(x, h - b, x, h); }
      for (let j = 1; j < mm; j++) { const y = (h * j) / mm; seam(0, y, b, y); seam(w - b, y, w, y); }
    } else if (m.name === 'copper') {
      for (let i = 0; i < w * h * 0.025; i++) { c.fillStyle = 'rgba(255,230,200,0.16)'; c.beginPath(); c.arc(Rn() * w, Rn() * h, 0.4, 0, 7); c.fill(); }
      const hl = c.createLinearGradient(0, 0, 0, b); hl.addColorStop(0, 'rgba(255,255,255,0)'); hl.addColorStop(0.45, 'rgba(255,240,220,0.55)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = hl; c.fillRect(0, 0, w, b);
    } else { // silver / gold / platinum: polished highlight streaks + engraved filigree
      c.fillStyle = 'rgba(255,255,255,0.32)'; for (let i = 0; i < 3; i++) { const x = w * (0.18 + i * 0.32); c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 2.2, 0); c.lineTo(x - 2.2, h); c.lineTo(x - 4.4, h); c.fill(); }
      if (idx >= 5) for (let i = 0; i < 5; i++) { c.fillStyle = ['rgba(255,170,220,0.12)', 'rgba(170,220,255,0.14)', 'rgba(200,255,220,0.1)'][i % 3]; c.fillRect(0, (h / 5) * i, w, h / 10); }
      c.strokeStyle = sh(m.dark, 0.15); c.lineWidth = 0.35; const f = b * 0.5, step = Math.max(4, b * 1.6);
      const curl = (x, y, dir) => { c.beginPath(); c.moveTo(x - step * 0.5, y); c.bezierCurveTo(x - step * 0.25, y - b * 0.3 * dir, x + step * 0.25, y + b * 0.3 * dir, x + step * 0.5, y); c.stroke(); };
      for (let x = w / 2 + step * 0.5; x < w - b * 1.6; x += step) { curl(x, f, 1); curl(w - x, f, 1); curl(x, h - f, -1); curl(w - x, h - f, -1); }
      for (let y = h / 2 + step * 0.5; y < h - b * 1.6; y += step) { for (const [yy] of [[y], [h - y]]) { c.beginPath(); c.moveTo(f, yy - step * 0.5); c.bezierCurveTo(f - b * 0.3, yy - step * 0.25, f + b * 0.3, yy + step * 0.25, f, yy + step * 0.5); c.stroke(); c.beginPath(); c.moveTo(w - f, yy - step * 0.5); c.bezierCurveTo(w - f + b * 0.3, yy - step * 0.25, w - f - b * 0.3, yy + step * 0.25, w - f, yy + step * 0.5); c.stroke(); } }
    }
    c.restore();
    // bevels: raised outer edge, recessed inner window
    const ob = c.createLinearGradient(0, 0, w, h); ob.addColorStop(0, 'rgba(255,255,255,0.75)'); ob.addColorStop(0.5, 'rgba(255,255,255,0.08)'); ob.addColorStop(1, 'rgba(0,0,0,0.6)');
    c.strokeStyle = ob; c.lineWidth = lw * 1.6; c.beginPath(); rrPath(c, lw * 0.8, lw * 0.8, w - lw * 1.6, h - lw * 1.6, R - lw * 0.8); c.stroke();
    const ib = c.createLinearGradient(b, b, w - b, h - b); ib.addColorStop(0, 'rgba(0,0,0,0.7)'); ib.addColorStop(0.5, 'rgba(0,0,0,0.15)'); ib.addColorStop(1, 'rgba(255,255,255,0.6)');
    c.strokeStyle = ib; c.lineWidth = lw * 1.5; c.beginPath(); rrPath(c, b - lw * 0.75, b - lw * 0.75, w - b * 2 + lw * 1.5, h - b * 2 + lw * 1.5, ri + lw * 0.75); c.stroke();
    if (idx <= 2) { // engraved groove around the middle of the band
      c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 0.4; c.beginPath(); rrPath(c, b * 0.5, b * 0.5, w - b, h - b, (R + ri) / 2); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 0.3; c.beginPath(); rrPath(c, b * 0.5 + 0.35, b * 0.5 + 0.35, w - b, h - b, (R + ri) / 2); c.stroke();
    }
    c.strokeStyle = '#0c0709'; c.lineWidth = 0.55; c.beginPath(); rrPath(c, b, b, w - b * 2, h - b * 2, ri); c.stroke();
    // inner shadow falling onto the art
    c.save(); c.beginPath(); rrPath(c, b, b, w - b * 2, h - b * 2, ri); c.clip();
    const sd = Math.max(2, b * 1.1);
    let g2 = c.createLinearGradient(0, b, 0, b + sd); g2.addColorStop(0, 'rgba(0,0,0,0.5)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(b, b, w - b * 2, sd);
    g2 = c.createLinearGradient(b, 0, b + sd, 0); g2.addColorStop(0, 'rgba(0,0,0,0.4)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(b, b, sd, h - b * 2);
    g2 = c.createLinearGradient(w - b, 0, w - b - sd * 0.7, 0); g2.addColorStop(0, 'rgba(0,0,0,0.25)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(w - b - sd, b, sd, h - b * 2);
    c.restore();

    // ---------- ornaments by rarity ----------
    if (idx === 0) corners4(c, w, h, () => rivet(c, b * 0.55, b * 0.55, Math.max(0.55, b * 0.17), { lite: '#d8d8dc', dark: '#3a3a40' })); // wooden pegs / nails
    if (idx === 1) { const cs = b * 1.45; c.save(); c.beginPath(); rrPath(c, -1, -1, w + 2, h + 2, R + 1); c.clip(); corners4(c, w, h, () => { // stone corner caps, rounded to the frame
      c.fillStyle = '#0c0709'; c.fillRect(-0.4, -0.4, cs + 0.8, cs + 0.8);
      const cg = c.createLinearGradient(0, 0, cs, cs); cg.addColorStop(0, m.lite); cg.addColorStop(1, m.stops[2]); c.fillStyle = cg; c.fillRect(0, 0, cs, cs);
      c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(0, 0, cs, 0.45); c.fillRect(0, 0, 0.45, cs);
      c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(0, cs - 0.45, cs, 0.45); c.fillRect(cs - 0.45, 0, 0.45, cs);
      c.fillStyle = m.dark; c.beginPath(); c.moveTo(cs / 2, cs * 0.22); c.lineTo(cs * 0.78, cs / 2); c.lineTo(cs / 2, cs * 0.78); c.lineTo(cs * 0.22, cs / 2); c.fill(); }); c.restore();
      c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = lw; c.beginPath(); rrPath(c, lw * 0.5, lw * 0.5, w - lw, h - lw, R - lw * 0.5); c.stroke(); }
    if (idx >= 2) { // scrollwork corners (copper+), increasingly ornate, clipped to the rounded outline
      c.save(); c.beginPath(); rrPath(c, -1, -1, w + 2, h + 2, R + 1); c.clip();
      corners4(c, w, h, () => {
        const s2 = b * (1.5 + (idx - 2) * 0.25);
        c.fillStyle = '#0c0709'; c.beginPath(); c.moveTo(-0.5, -0.5); c.lineTo(s2 * 1.5 + 0.6, -0.5); c.quadraticCurveTo(s2 * 0.6, s2 * 0.6, -0.5, s2 * 1.5 + 0.6); c.fill();
        const cg = c.createLinearGradient(0, 0, s2, s2); cg.addColorStop(0, m.lite); cg.addColorStop(0.6, m.stops[1]); cg.addColorStop(1, m.dark);
        c.fillStyle = cg; c.beginPath(); c.moveTo(0, 0); c.lineTo(s2 * 1.4, 0); c.quadraticCurveTo(s2 * 0.55, s2 * 0.55, 0, s2 * 1.4); c.fill();
        c.strokeStyle = m.lite; c.lineWidth = Math.max(0.35, b * 0.1); // curls
        c.beginPath(); c.arc(s2 * 0.62, s2 * 0.3, s2 * 0.22, Math.PI * 0.9, Math.PI * 2.4); c.stroke();
        c.beginPath(); c.arc(s2 * 0.3, s2 * 0.62, s2 * 0.22, Math.PI * 1.6, Math.PI * 3.1); c.stroke();
        c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = Math.max(0.25, b * 0.06); c.beginPath(); c.arc(s2 * 0.62, s2 * 0.3 + 0.3, s2 * 0.22, Math.PI * 0.9, Math.PI * 1.9); c.stroke();
        if (idx < 5) rivet(c, s2 * 0.34, s2 * 0.34, Math.max(0.5, b * 0.15), m);
      });
      c.restore();
      // evenly spaced rivets along the sides (copper, silver)
      if (idx <= 3) { const n = Math.max(2, Math.round((h - b * 6) / (b * 3.2)));
        for (let i = 0; i < n; i++) { const yy = b * 3.2 + ((h - b * 6.4) * (i + 0.5)) / n; if (idx === 3 && Math.abs(yy - h / 2) < b * 2) continue; rivet(c, b * 0.5, yy, Math.max(0.45, b * 0.13), m); rivet(c, w - b * 0.5, yy, Math.max(0.45, b * 0.13), m); } }
    }
    if (idx >= 4) { // crest behind the top gem (gold: crown, platinum: winged crown)
      const cx = w / 2, cy = b * 0.45 - b * 0.5, cr = b * (idx >= 5 ? 2.9 : 2.55); // crown sits higher and wider than the top gem so its points show
      if (idx >= 5) { c.fillStyle = '#0c0709'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * cr * 0.6, cy); c.quadraticCurveTo(cx + s * cr * 1.35, cy - cr * 0.8, cx + s * cr * 1.75, cy + cr * 0.1); c.quadraticCurveTo(cx + s * cr * 1.15, cy + cr * 0.05, cx + s * cr * 0.6, cy + cr * 0.45); c.fill(); }
        for (const s of [-1, 1]) { const wg = c.createLinearGradient(cx, cy - cr, cx + s * cr * 1.6, cy); wg.addColorStop(0, m.lite); wg.addColorStop(1, m.stops[2]); c.fillStyle = wg; c.beginPath(); c.moveTo(cx + s * cr * 0.6, cy + 0.3); c.quadraticCurveTo(cx + s * cr * 1.28, cy - cr * 0.65, cx + s * cr * 1.6, cy + cr * 0.06); c.quadraticCurveTo(cx + s * cr * 1.1, cy + cr * 0.02, cx + s * cr * 0.6, cy + cr * 0.32); c.fill(); } }
      c.fillStyle = '#0c0709'; c.beginPath(); c.moveTo(cx - cr - 0.6, cy + cr * 0.55); c.lineTo(cx - cr - 0.6, cy - cr * 0.55); c.lineTo(cx - cr * 0.5, cy - cr * 0.15); c.lineTo(cx, cy - cr * 1.05); c.lineTo(cx + cr * 0.5, cy - cr * 0.15); c.lineTo(cx + cr + 0.6, cy - cr * 0.55); c.lineTo(cx + cr + 0.6, cy + cr * 0.55); c.fill();
      const kg = c.createLinearGradient(cx, cy - cr, cx, cy + cr * 0.5); kg.addColorStop(0, m.lite); kg.addColorStop(0.5, m.stops[1]); kg.addColorStop(1, m.dark);
      c.fillStyle = kg; c.beginPath(); c.moveTo(cx - cr, cy + cr * 0.45); c.lineTo(cx - cr, cy - cr * 0.4); c.lineTo(cx - cr * 0.5, cy - cr * 0.02); c.lineTo(cx, cy - cr * 0.9); c.lineTo(cx + cr * 0.5, cy - cr * 0.02); c.lineTo(cx + cr, cy - cr * 0.4); c.lineTo(cx + cr, cy + cr * 0.45); c.fill();
      for (const s of [-1, 0, 1]) { c.fillStyle = s ? col : '#fff'; c.beginPath(); c.arc(cx + s * cr, cy - cr * (s ? 0.42 : 0.92), Math.max(0.45, b * 0.18), 0, 7); c.fill(); }
    }
    if (idx >= 5) { // radiant rays behind the top gem
      c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 0.35;
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * b * 1.9, b * 0.45 + Math.sin(a) * b * 1.9); c.lineTo(w / 2 + Math.cos(a) * b * 3.1, b * 0.45 + Math.sin(a) * b * 3.1); c.stroke(); }
    }
    // ---------- gems: bigger and more numerous with rarity ----------
    const add = (x, y, r) => { gem(c, x, y, r, col, set); gems.push({ x, y, r }); };
    add(w / 2, b * 0.45, b * [0.95, 1.1, 1.3, 1.4, 1.55, 1.75][idx]);
    if (idx >= 2) add(w / 2, h - b * 0.5, b * [0, 0, 0.75, 0.8, 0.9, 1.0][idx]);
    if (idx >= 3) { const sr = b * [0, 0, 0, 0.8, 0.85, 0.95][idx]; add(b * 0.5, h / 2, sr); add(w - b * 0.5, h / 2, sr); }
    if (idx >= 5) [[b * 0.62, b * 0.62], [w - b * 0.62, b * 0.62], [b * 0.62, h - b * 0.62], [w - b * 0.62, h - b * 0.62]].forEach(([x, y]) => add(x, y, b * 0.85));
    const out = { cv, b, R, ri, gems, pad }; frameCache.set(key, out); return out;
  }

  // ---------- stat emblems: hand-made pixel art (native res, scaled by whole numbers) ----------
  // G.CARD_STAT_STYLE: 'A' = number over sword / inside shield / inside heart along the bottom (default)
  //                    'B' = compact row, small icon beside each number
  //                    'C' = corner emblems: sword bottom-left, heart bottom-right, shield under the cost coin
  G.CARD_STAT_STYLE = G.CARD_STAT_STYLE || 'A';
  const PIX = {};
  function pixSprite(kind) {
    if (PIX[kind]) return PIX[kind];
    const pal = { L: '#f2f6fa', S: '#9aa8ba', Y: '#ffe27a', G: '#e0a428', O: '#a0661a', B: '#7a4422', b: '#4a2814',
      r: '#d42a44', l: '#ff6e80', h: '#ffd2da', d: '#8a1022' };
    let w, hgt, cells = [];
    if (kind === 'sword') { // an upright silver broadsword: wide blade with a fuller (the number sits on it), steel crossguard, leather grip, pommel
      const rows = [
        '.......e.......', '......elm......', '.....elLmd.....', '....elLfmmd....', '....elLfmmd....', '....elLfmmd....', '....elLfmmd....', '....elLfmmd....',
        '....elLfmmd....', '....elLfmmd....', '....elLfmmd....', '.hhhhhhhhhhhhh.', 'gssssssssssssss', 'g.............g', '......tTt......', '......TtT......', '.....pPPpp.....', '......ppp......'];
      const SW = { e: '#f4f7fb', l: '#d6dee8', L: '#bcc7d4', f: '#7f8ca0', m: '#a6b2c2', d: '#717e92', h: '#e4eaf2', s: '#7c899c', g: '#56627a',
        t: '#5a3820', T: '#7a5232', p: '#b8c3d0', P: '#eef2f7' };
      w = 17; hgt = 20; rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') cells.push([x + 1, y + 1, SW[ch]]); }));
    } else if (kind === 'heart') {
      const rows = ['..lll.....rrr..', '.lhhll...rrrrr.', 'lhhhlll.rrrrrrr', 'lhhllllrrrrrrrr', 'lhlllrrrrrrrrrd', 'llrrrrrrrrrrrrd', '.rrrrrrrrrrrrd.',
        '..rrrrrrrrrrd..', '...rrrrrrrrd...', '....rrrrrrd....', '.....rrrrd.....', '......rrd......', '.......d.......'];
      w = 17; hgt = 15; rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') cells.push([x + 1, y + 1, ch]); }));
    } else { // heater shield with a light and a dark half, rim and highlight
      const hw = [5, 6, 6, 6, 6, 6, 6, 6, 5, 5, 4, 3, 2, 1], C = 6; w = 15; hgt = 16;
      const inside = (x, y) => y >= 0 && y < hw.length && Math.abs(x - C) <= hw[y];
      for (let y = 0; y < hw.length; y++) for (let x = C - hw[y]; x <= C + hw[y]; x++) {
        const rim = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
        const leftTop = x <= C && y <= 7;
        cells.push([x + 1, y + 1, rim ? (leftTop ? '#cfe0fa' : '#2a3f78') : x < C ? '#4f6fbe' : x === C ? '#6d8ad0' : '#3d58a2']);
      }
      cells.push([3, 3, '#e8f0ff'], [4, 2, '#e8f0ff'], [3, 4, '#c8d8f4']);
    }
    const [cv, g] = G.Art.canvas(w, hgt);
    for (const [x, y, k] of cells) { g.fillStyle = pal[k] || k; g.fillRect(x, y, 1, 1); }
    G.Art.finish(cv, { seed: 7, noise: 0, grad: 0.06, outline: '#140c10' });
    return (PIX[kind] = cv);
  }
  G.statSprite = pixSprite; // the card stat emblems (sword / shield / heart), also used by the details panel
  const blit = (c, kind, cx, cy, k) => { const cv = pixSprite(kind); c.imageSmoothingEnabled = false; c.drawImage(cv, Math.round(cx - (cv.width * k) / 2), Math.round(cy - (cv.height * k) / 2), cv.width * k, cv.height * k); return cv; };
  // one number size per card width (smaller than before); every number on a card uses it
  const statLayout = (c, w) => ({ NUM: Math.max(9, Math.min(12.5, Math.round(w * 0.25) / 2)), k: w >= 104 ? 2 : 1 });
  function drawStats(c, st, def, w, h, ax, ay, aw, ah, NUM, k, style) {
    const atk = G.fmtNum(st.atk), arm = String(st.armor), hp = G.fmtNum(st.hp);
    if (style === 'B') { // compact row: icon beside number
      const ki = 1, iy = ay + ah - Math.round(NUM * 0.8) - 1;
      c.font = `700 ${NUM}px ${G.FONT}`;
      const groups = [['sword', atk, '#fff3d6'], ['shield', arm, '#e8f0ff'], ['heart', hp, '#ffe0e4']];
      const slot = aw / 3;
      groups.forEach(([kind, v, col], i) => { const gx = ax + slot * i + 1, cv = pixSprite(kind);
        blit(c, kind, gx + (cv.width * ki) / 2, iy, ki);
        G.txt(c, v, gx + cv.width * ki + 1, iy + 0.5, col, NUM, 'left', true); });
      return iy - 8;
    }
    if (style === 'C') { // corners
      const by = ay + ah - (8 * k) - 1;
      blit(c, 'sword', ax + 8 * k, by + 0.5 * k, k); G.txt(c, atk, ax + 8 * k + 0.5, by - 1 * k, '#ffffff', NUM, 'center', true);
      blit(c, 'heart', ax + aw - 7 * k, by, k); G.txt(c, hp, ax + aw - 7 * k, by - k * 0.5, '#ffffff', NUM, 'center', true);
      const cr = Math.max(6, Math.round(NUM * 0.72)), sy2 = ay + cr * 2 + 4 + 7 * k;
      blit(c, 'shield', ax + aw - cr - 1, sy2, k); G.txt(c, arm, ax + aw - cr - 1, sy2 - k * 0.5, '#ffffff', NUM, 'center', true);
      return by - 8 * k;
    }
    // A (default): sword / shield / heart evenly along the bottom, numbers on top
    // the three numbers share one size that always fits a third of the card (outline included): wide fonts, small screens
    // or three-digit stats shrink the numbers a little instead of running them into each other
    c.font = `700 ${NUM}px ${G.FONT}`;
    const slot = aw / 3 - 1, wMax = Math.max(c.measureText(atk).width, c.measureText(arm).width, c.measureText(hp).width);
    if (wMax + Math.max(2, NUM / 3.5) > slot) { let n2 = NUM; while (n2 > 6 && wMax * n2 / NUM + Math.max(2, n2 / 3.5) > slot) n2 -= 0.25; NUM = n2; }
    const cy = ay + ah - Math.round(8.5 * k) - 1, s1 = ax + aw / 6, s2 = ax + aw / 2, s3 = ax + aw * 5 / 6;
    blit(c, 'sword', s1, cy + 0.5 * k, k); G.txt(c, atk, s1, cy - k, '#ffffff', NUM, 'center', true); // the number sits on the blade, guard and grip below it
    blit(c, 'shield', s2, cy, k); G.txt(c, arm, s2, cy - k * 0.5, '#ffffff', NUM, 'center', true);
    blit(c, 'heart', s3, cy - k * 0.5, k); G.txt(c, hp, s3, cy - k, '#ffffff', NUM, 'center', true);
    return cy - 8 * k;
  }

  function drawArt(c, card, def, ax, ay, aw, ah, t, big) {
    const tier = card.tier || 1;
    const base = G.RACES[def.race] || '#555';
    const gr = c.createLinearGradient(0, ay, 0, ay + ah);
    gr.addColorStop(0, sh(base, -0.05)); gr.addColorStop(0.55, sh(base, -0.5)); gr.addColorStop(1, sh(base, -0.78));
    c.fillStyle = gr; c.fillRect(ax, ay, aw, ah);
    let set = null; try { set = G.Art.sprite(def.sprite, tier); } catch (e) { set = null; }
    const f = set && set.walk && set.walk[0]; if (!f || !f.c) return;
    const face = f.face && f.face.r ? f.face : { x: f.ax, y: f.ay * 0.3, r: Math.max(3, (f.h || f.c.height) * 0.15) };
    const beast = f.c.width > f.c.height * 1.25; // wide creatures (dragons, wolves, wurms): face sits off-centre
    const fx = ax + aw * (beast ? 0.42 : 0.5), fy = ay + ah * (beast ? 0.36 : 0.32);
    const glow = c.createRadialGradient(fx, fy, 1, fx, fy, aw * 0.6), rar = G.RAR[def.rarity];
    glow.addColorStop(0, rar.idx >= 3 ? sh(rar.color, 0.1) + '88' : 'rgba(255,240,200,0.35)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = glow; c.fillRect(ax, ay, aw, ah);
    c.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 3; i++) { const rx = ax + aw * (0.15 + i * 0.32); c.beginPath(); c.moveTo(rx, ay); c.lineTo(rx + aw * 0.12, ay); c.lineTo(rx - aw * 0.1, ay + ah); c.lineTo(rx - aw * 0.22, ay + ah); c.fill(); }
    let z = (aw * (big ? 0.3 : 0.34)) / (2 * face.r);
    z = z >= 1 ? Math.max(1, Math.round(z + (beast ? 0.4 : 0))) : 1;
    const sx = Math.round(fx - face.x * z), sy = Math.round(fy - face.y * z);
    c.imageSmoothingEnabled = false;
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(fx, sy + f.ay * z, f.c.width * z * 0.25, 3 * z, 0, 0, 7); c.fill();
    c.drawImage(f.c, sx, sy, f.c.width * z, f.c.height * z);
    const vg = c.createRadialGradient(ax + aw / 2, ay + ah * 0.45, aw * 0.35, ax + aw / 2, ay + ah * 0.5, aw * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)'); c.fillStyle = vg; c.fillRect(ax, ay, aw, ah);
  }

  function drawSpellArt(c, card, def, ax, ay, aw, ah, t) {
    const col = def.bg || SPELL_BG[card.id] || '#5a3a8a';
    const gr = c.createRadialGradient(ax + aw / 2, ay + ah * 0.4, 2, ax + aw / 2, ay + ah * 0.45, aw * 0.9);
    gr.addColorStop(0, sh(col, 0.25)); gr.addColorStop(0.5, sh(col, -0.45)); gr.addColorStop(1, '#120a16');
    c.fillStyle = gr; c.fillRect(ax, ay, aw, ah);
    for (let i = 0; i < 10; i++) { const a = t * 0.8 + i * 0.63, r = aw * (0.22 + (i % 3) * 0.08);
      c.fillStyle = i % 2 ? 'rgba(255,255,255,0.55)' : sh(col, 0.5); c.fillRect(Math.round(ax + aw / 2 + Math.cos(a) * r), Math.round(ay + ah * 0.4 + Math.sin(a) * r * 0.8), aw > 80 ? 2 : 1, aw > 80 ? 2 : 1); }
    const ic = G.icons && G.icons[G.SPELL_ICON[card.id]];
    if (ic) { const s = Math.max(1, Math.floor((aw * 0.66) / 16)); c.imageSmoothingEnabled = false;
      c.drawImage(ic, Math.round(ax + aw / 2 - 8 * s), Math.round(ay + ah * 0.4 - 8 * s + Math.sin(t * 2) * Math.max(1, s * 0.4)), 16 * s, 16 * s); }
  }

  G.drawCard = (c, card, x, y, w, h, o = {}) => {
    const def = G.cardDef(card), rar = G.RAR[def.rarity], spell = card.kind === 'spell', t = o.time || 0, tier = card.tier || 1;
    w = Math.round(w); h = Math.round(h);
    const big = w >= 90, fr = buildFrame(def.rarity, w, h), b = fr.b;
    c.save(); c.translate(Math.round(x), Math.round(y));
    const ax = b, ay = b, aw = w - b * 2, ah = h - b * 2;
    c.save(); c.beginPath(); c.rect(ax, ay, aw, ah); c.clip();
    if (spell) drawSpellArt(c, card, def, ax, ay, aw, ah, t); else drawArt(c, card, def, ax, ay, aw, ah, t, big);
    if (rar.idx >= 4) { const gx = ax - aw + ((t * 0.6) % 2) * aw * 1.6; c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.moveTo(gx, ay + ah); c.lineTo(gx + aw * 0.25, ay + ah); c.lineTo(gx + aw * 0.75, ay); c.lineTo(gx + aw * 0.5, ay); c.fill(); }
    const { NUM, k } = statLayout(c, w);
    let style = G.CARD_STAT_STYLE || 'A'; if (style === 'B' && w < 96) style = 'A'; // B needs room for icon + number side by side
    const shh = spell ? Math.max(14, Math.round(NUM * 1.75)) : style === 'B' ? Math.round(NUM * 1.6) : 17 * k + 2, sy = ay + ah - shh;
    const nh = Math.max(10, Math.round(h * 0.115)), ny = sy - nh;
    const fg = c.createLinearGradient(0, ny - nh, 0, ay + ah);
    fg.addColorStop(0, 'rgba(10,6,12,0)'); fg.addColorStop(0.4, 'rgba(10,6,12,0.5)'); fg.addColorStop(1, 'rgba(10,6,12,0.85)');
    c.fillStyle = fg; c.fillRect(ax, ny - nh, aw, ay + ah - (ny - nh));
    const fullName = !spell && G.unitName ? G.unitName(def, tier) : def.name;
    let name = fullName, ns = fit(c, name, Math.min(big ? 13 : 9, Math.max(8, w * 0.16)), aw - 4, 7.5);
    c.font = `700 ${ns}px ${G.FONT}`;
    if (c.measureText(name).width > aw - 4) { name = fullName.split(' ').slice(-1)[0]; ns = fit(c, name, Math.min(big ? 13 : 9, Math.max(8, w * 0.16)), aw - 4, 7); }
    G.txt(c, name, w / 2, ny + nh / 2, '#fff', ns, 'center', true);
    const cy = sy + shh / 2;
    if (spell) {
      // the headline follows the spell's tier (js/spells.js); spells show tier pips like units
      const lbl = G.spellLabel ? G.spellLabel(def, tier) : def.kind === 'heal' ? `HEAL ${def.power}` : def.kind === 'buff' ? `+${Math.round(def.power * 100)}% ATK` : `DMG ${def.power}`;
      const col = G.spellColor ? G.spellColor(def) : def.kind === 'heal' ? '#8affa0' : def.kind === 'buff' ? '#ffb07a' : '#ffd27a';
      c.font = `700 ${NUM}px ${G.FONT}`;
      G.txt(c, lbl, w / 2, cy, col, c.measureText(lbl).width <= aw - 6 ? NUM : fit(c, lbl, NUM, aw - 6, 7), 'center', true);
      const ps = Math.max(6, Math.round(w * 0.09));
      for (let i = 0; i < 3; i++) { const qx = ax + 3.5 + i * Math.round(ps * 0.82), qy = ay + 3.5, on = i < tier;
        c.fillStyle = '#140c10'; c.beginPath(); c.moveTo(qx + ps / 2, qy - 0.5); c.lineTo(qx + ps + 0.5, qy + ps / 2); c.lineTo(qx + ps / 2, qy + ps + 0.5); c.lineTo(qx - 0.5, qy + ps / 2); c.fill();
        c.fillStyle = on ? '#ffd23a' : 'rgba(255,255,255,0.18)'; c.beginPath(); c.moveTo(qx + ps / 2, qy + 1); c.lineTo(qx + ps - 1, qy + ps / 2); c.lineTo(qx + ps / 2, qy + ps - 1); c.lineTo(qx + 1, qy + ps / 2); c.fill();
        if (on) { c.fillStyle = '#fff6c0'; c.fillRect(Math.round(qx + ps / 2 - 1), Math.round(qy + ps / 2 - 1), 1, 1); } }
    } else {
      const st = G.tierStats(def, tier);
      drawStats(c, st, def, w, h, ax, ay, aw, ah, NUM, k, style);
      if (def.rarity !== 'mythic') {
        const ps = Math.max(6, Math.round(w * 0.09)); // tier diamonds: squeezed together and set in from the border so none touches it
        for (let i = 0; i < 3; i++) { const qx = ax + 3.5 + i * Math.round(ps * 0.82), qy = ay + 3.5, on = i < tier;
          c.fillStyle = '#140c10'; c.beginPath(); c.moveTo(qx + ps / 2, qy - 0.5); c.lineTo(qx + ps + 0.5, qy + ps / 2); c.lineTo(qx + ps / 2, qy + ps + 0.5); c.lineTo(qx - 0.5, qy + ps / 2); c.fill();
          c.fillStyle = on ? '#ffd23a' : 'rgba(255,255,255,0.18)'; c.beginPath(); c.moveTo(qx + ps / 2, qy + 1); c.lineTo(qx + ps - 1, qy + ps / 2); c.lineTo(qx + ps / 2, qy + ps - 1); c.lineTo(qx + 1, qy + ps / 2); c.fill();
          if (on) { c.fillStyle = '#fff6c0'; c.fillRect(Math.round(qx + ps / 2 - 1), Math.round(qy + ps / 2 - 1), 1, 1); } }
      }
      // a mythic has no tiers: a single red star sits where the tier diamonds go
      else { const ps = Math.max(6, Math.round(w * 0.1)), R1 = ps * 0.95, R2 = R1 * 0.45, sx0 = ax + 3.5 + R1, sy0 = ay + 3.5 + R1 * 0.95;
        const star = (r1, r2) => { c.beginPath(); for (let k2 = 0; k2 < 10; k2++) { const a2 = -Math.PI / 2 + k2 * Math.PI / 5, rr = k2 % 2 ? r2 : r1; c.lineTo(sx0 + Math.cos(a2) * rr, sy0 + Math.sin(a2) * rr); } c.closePath(); };
        c.fillStyle = '#140c10'; star(R1 + 1.2, R2 + 0.9); c.fill(); c.fillStyle = '#e8243e'; star(R1, R2); c.fill();
        c.fillStyle = '#ff8a9a'; star(R1 * 0.5, R2 * 0.5); c.fill(); c.fillStyle = '#fff0f2'; c.fillRect(Math.round(sx0 - 1), Math.round(sy0 - R1 * 0.45), 1, 1); }
      // the team-size dot (a touch smaller than before)
      const cr = Math.max(5, Math.round(NUM * 0.64)), ccx = ax + aw - cr - 1, ccy = ay + cr + 1;
      c.fillStyle = '#140c10'; c.beginPath(); c.arc(ccx, ccy, cr + 1, 0, 7); c.fill();
      c.fillStyle = '#2f62e0'; c.beginPath(); c.arc(ccx, ccy, cr, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.arc(ccx - cr * 0.25, ccy - cr * 0.3, cr * 0.45, 0, 7); c.fill();
      { const fs = Math.min(NUM, cr * 1.55), str = String(def.cost); c.font = `700 ${fs}px ${G.FONT}`; c.textBaseline = 'middle'; const m = c.measureText(str);
        const dy = m.actualBoundingBoxAscent != null ? (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2 : -fs * 0.08; // centre the digits' ink, not the font's em box
        G.txt(c, str, ccx, ccy - dy, '#fff', fs, 'center', false); }
      if (st.count > 1) G.txt(c, '×' + st.count, ax + 3, ay + Math.max(6, Math.round(w * 0.1)) + 3 + NUM / 2 + 1, '#fff', NUM, 'left', true);
    }
    c.restore();
    // the selected card's white outline goes down first: the frame's gems and crest sit over it, not under it
    if (o.sel) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); rrPath(c, -2, -2, w + 4, h + 4, fr.R + 2); c.stroke(); }
    // cached frame on top; the art shows through its window
    c.imageSmoothingEnabled = false;
    c.drawImage(fr.cv, -fr.pad, -fr.pad, w + fr.pad * 2, h + fr.pad * 2);
    fr.gems.forEach((g, i) => { // twinkle on the gems
      const ph = (t * 0.85 + i * 0.41 + rar.idx * 0.13) % 1.8; if (ph > 0.45) return;
      const a = Math.sin((ph / 0.45) * Math.PI), L = g.r * (1.3 + rar.idx * 0.12) * a;
      c.fillStyle = `rgba(255,255,255,${0.9 * a})`; const x = g.x - g.r * 0.35, y = g.y - g.r * 0.4;
      c.beginPath(); c.moveTo(x, y - L); c.lineTo(x + L * 0.18, y - L * 0.18); c.lineTo(x + L, y); c.lineTo(x + L * 0.18, y + L * 0.18); c.lineTo(x, y + L); c.lineTo(x - L * 0.18, y + L * 0.18); c.lineTo(x - L, y); c.lineTo(x - L * 0.18, y - L * 0.18); c.fill(); });
    if (rar.idx === 4) { const sx = ((t * 28) % (w + h * 2)) - h; c.save(); c.beginPath(); rrPath(c, 0, 0, w, h, fr.R); rrPath(c, b, b, w - b * 2, h - b * 2, fr.ri); c.clip('evenodd'); c.fillStyle = 'rgba(255,250,210,0.35)'; c.beginPath(); c.moveTo(sx, h); c.lineTo(sx + 6, h); c.lineTo(sx + 6 + h, 0); c.lineTo(sx + h, 0); c.fill(); c.restore(); }
    if (rar.idx >= 5) { const sx = ((t * 40) % (w + h)) - h; c.save(); c.beginPath(); rrPath(c, 0, 0, w, h, fr.R); rrPath(c, b, b, w - b * 2, h - b * 2, fr.ri); c.clip('evenodd'); c.fillStyle = 'rgba(210,180,255,0.4)'; c.beginPath(); c.moveTo(sx, h); c.lineTo(sx + 8, h); c.lineTo(sx + 8 + h, 0); c.lineTo(sx + h, 0); c.fill(); c.restore(); }
    if (o.dim) { c.fillStyle = 'rgba(10,6,12,0.58)'; c.beginPath(); rrPath(c, -1, -1, w + 2, h + 2, fr.R + 1); c.fill(); }
    c.restore();
  };

  // ---------- card back: ornate, MTG-style, with the WARCAMP title ----------
  function crest(c, cx, cy, r, gold) { // crossed swords over a campfire inside a ring
    c.save();
    c.strokeStyle = '#140c10'; c.lineWidth = Math.max(1.5, r * 0.18); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
    c.strokeStyle = gold; c.lineWidth = Math.max(1, r * 0.11); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
    c.lineWidth = Math.max(0.5, r * 0.04); c.beginPath(); c.arc(cx, cy, r * 0.8, 0, 7); c.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.fillStyle = gold; c.beginPath(); c.arc(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9, Math.max(0.5, r * 0.04), 0, 7); c.fill(); }
    const fl = (s, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(cx, cy - r * 0.55 * s); c.quadraticCurveTo(cx + r * 0.32 * s, cy - r * 0.05 * s, cx + r * 0.2 * s, cy + r * 0.3 * s); c.lineTo(cx - r * 0.2 * s, cy + r * 0.3 * s); c.quadraticCurveTo(cx - r * 0.32 * s, cy - r * 0.05 * s, cx, cy - r * 0.55 * s); c.fill(); };
    if (!G.Emblem) for (const d of [-1, 1]) { c.save(); c.translate(cx, cy); c.rotate(d * Math.PI / 4); c.fillStyle = '#140c10'; c.fillRect(-r * 0.07 - 0.5, -r * 0.72 - 0.5, r * 0.14 + 1, r * 1.2 + 1);
      c.fillStyle = '#dfe6ee'; c.fillRect(-r * 0.07, -r * 0.72, r * 0.14, r * 1.0); c.fillStyle = gold; c.fillRect(-r * 0.24, r * 0.26, r * 0.48, r * 0.09); c.fillStyle = '#6a3a1a'; c.fillRect(-r * 0.05, r * 0.33, r * 0.1, r * 0.17); c.restore(); }
    if (G.Emblem) { c.restore(); c.save(); c.beginPath(); c.arc(cx, cy, r * 0.78, 0, 7); c.clip(); const gl = c.createRadialGradient(cx, cy, 1, cx, cy, r * 0.8); gl.addColorStop(0, 'rgba(255,150,60,0.45)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gl; c.fillRect(cx - r, cy - r, r * 2, r * 2); c.restore(); c.save(); G.Emblem.draw(c, cx, cy - r * 0.04, r * 1.4, 0.4, { glow: false }); }
    else { fl(1, '#ff6a1a'); fl(0.62, '#ffc040'); fl(0.3, '#fff2a0');
    c.fillStyle = '#5a3418'; c.fillRect(cx - r * 0.34, cy + r * 0.3, r * 0.68, Math.max(1, r * 0.1)); }
    c.restore();
  }
  G.drawCardBack = (c, x, y, w, h, col = '#b04dff', label = '') => {
    w = Math.round(w); h = Math.round(h);
    c.save(); c.translate(Math.round(x), Math.round(y));
    const gold = '#e2b450', b = frameThick(w);
    c.fillStyle = '#100a0e'; c.fillRect(-1, -1, w + 2, h + 2);
    const bg = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, Math.max(w, h) * 0.7);
    bg.addColorStop(0, sh(col, -0.1)); bg.addColorStop(0.6, sh(col, -0.55)); bg.addColorStop(1, sh(col, -0.82));
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.save(); c.beginPath(); c.rect(b, b, w - b * 2, h - b * 2); c.clip();
    c.strokeStyle = 'rgba(255,255,255,0.06)'; c.lineWidth = 0.6;
    for (let i = -h; i < w + h; i += 6) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); c.beginPath(); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke(); }
    c.fillStyle = 'rgba(255,220,150,0.07)';
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; c.beginPath(); c.moveTo(w / 2, h * 0.4); c.lineTo(w / 2 + Math.cos(a) * w, h * 0.4 + Math.sin(a) * w); c.lineTo(w / 2 + Math.cos(a + 0.12) * w, h * 0.4 + Math.sin(a + 0.12) * w); c.fill(); }
    c.restore();
    c.strokeStyle = sh(col, -0.75); c.lineWidth = b; c.strokeRect(b / 2, b / 2, w - b, h - b);
    c.strokeStyle = gold; c.lineWidth = Math.max(0.8, b * 0.28); c.strokeRect(b * 0.35, b * 0.35, w - b * 0.7, h - b * 0.7);
    c.lineWidth = Math.max(0.5, b * 0.14); c.strokeRect(b * 1.25, b * 1.25, w - b * 2.5, h - b * 2.5);
    for (const [cx, cy] of [[b * 1.25, b * 1.25], [w - b * 1.25, b * 1.25], [b * 1.25, h - b * 1.25], [w - b * 1.25, h - b * 1.25]]) {
      const r = Math.max(2, b * 0.9); c.fillStyle = '#140c10'; c.beginPath(); c.moveTo(cx, cy - r - 1); c.lineTo(cx + r + 1, cy); c.lineTo(cx, cy + r + 1); c.lineTo(cx - r - 1, cy); c.fill();
      c.fillStyle = gold; c.beginPath(); c.moveTo(cx, cy - r); c.lineTo(cx + r, cy); c.lineTo(cx, cy + r); c.lineTo(cx - r, cy); c.fill();
      c.fillStyle = sh(col, 0.2); c.beginPath(); c.moveTo(cx, cy - r * 0.45); c.lineTo(cx + r * 0.45, cy); c.lineTo(cx, cy + r * 0.45); c.lineTo(cx - r * 0.45, cy); c.fill();
    }
    const r = Math.min(w * 0.3, h * 0.2);
    crest(c, w / 2, h * 0.4, r, gold);
    const ry = h * 0.4 + r + Math.max(5, h * 0.08), rh = Math.max(8, h * 0.11), rw = w * 0.86;
    c.fillStyle = '#140c10'; c.beginPath(); c.moveTo(w / 2 - rw / 2 - 2, ry - rh / 2 - 1); c.lineTo(w / 2 + rw / 2 + 2, ry - rh / 2 - 1); c.lineTo(w / 2 + rw / 2 - 2, ry); c.lineTo(w / 2 + rw / 2 + 2, ry + rh / 2 + 1); c.lineTo(w / 2 - rw / 2 - 2, ry + rh / 2 + 1); c.lineTo(w / 2 - rw / 2 + 2, ry); c.fill();
    c.fillStyle = '#8a1c1c'; c.beginPath(); c.moveTo(w / 2 - rw / 2, ry - rh / 2); c.lineTo(w / 2 + rw / 2, ry - rh / 2); c.lineTo(w / 2 + rw / 2 - 3, ry); c.lineTo(w / 2 + rw / 2, ry + rh / 2); c.lineTo(w / 2 - rw / 2, ry + rh / 2); c.lineTo(w / 2 - rw / 2 + 3, ry); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(w / 2 - rw / 2 + 3, ry - rh / 2, rw - 6, Math.max(1, rh * 0.18));
    const ts = fit(c, 'WARCAMP', Math.min(18, rh * 0.95), rw - 8, 5, true);
    G.txt(c, 'WARCAMP', w / 2, ry + 0.5, gold, ts, 'center', true, true);
    if (label) { const ls = fit(c, label, Math.max(7, Math.min(11, w * 0.11)), w - b * 3, 5); G.txt(c, label, w / 2, Math.min(h - b * 2 - ls / 2, ry + rh / 2 + ls * 0.9 + 1), '#f0e0c0', ls, 'center', true); }
    c.restore();
  };

  // ---------- booster pack: foil pouch with crimped seals ----------
  // G.drawPack(c, kind 'unit'|'spell', x, y, w, h, t, { tear: 0..1, hover })
  G.drawPack = (c, kind, x, y, w, h, t = 0, o = {}) => {
    const spell = kind === 'spell', base = spell ? '#2c47b4' : '#b02c26', trim = spell ? '#bfe4ff' : '#f2c450', deep = sh(base, -0.6);
    const tear = Math.max(0, Math.min(1, o.tear || 0));
    c.save(); c.translate(Math.round(x), Math.round(y));
    const hs = Math.max(5, Math.round(h * 0.09)), by0 = hs, by1 = h - hs, bow = Math.max(1, w * 0.035);
    if (o.hover) { c.fillStyle = spell ? 'rgba(120,180,255,0.25)' : 'rgba(255,190,90,0.25)'; c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.7, h * 0.62, 0, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(w / 2 + 2, h + 2, w * 0.45, Math.max(2, h * 0.03), 0, 0, 7); c.fill();
    const body = () => { c.beginPath(); c.moveTo(1, by0); c.lineTo(w - 1, by0); c.quadraticCurveTo(w + bow, h / 2, w - 1, by1); c.lineTo(1, by1); c.quadraticCurveTo(-bow, h / 2, 1, by0); c.closePath(); };
    body(); c.lineWidth = 2; c.strokeStyle = '#100a0e'; c.stroke();
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, deep); g.addColorStop(0.25, sh(base, 0.12)); g.addColorStop(0.5, base); g.addColorStop(0.78, sh(base, -0.25)); g.addColorStop(1, deep);
    c.fillStyle = g; c.fill();
    c.save(); body(); c.clip();
    const cx = w / 2, cy = h * 0.48, r = Math.min(w * 0.36, h * 0.24);
    const glow = c.createRadialGradient(cx, cy, 1, cx, cy, r * 1.6); glow.addColorStop(0, spell ? 'rgba(150,220,255,0.55)' : 'rgba(255,170,80,0.5)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = glow; c.fillRect(0, 0, w, h);
    if (spell) { // glowing rune circle
      c.strokeStyle = trim; c.lineWidth = Math.max(0.8, r * 0.06);
      c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); c.beginPath(); c.arc(cx, cy, r * 0.72, 0, 7); c.stroke();
      for (const off of [0, Math.PI / 4]) { c.beginPath(); for (let i = 0; i <= 4; i++) { const a = off + i * Math.PI / 2 + t * 0.3; const px = cx + Math.cos(a) * r * 0.72, py = cy + Math.sin(a) * r * 0.72; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); } // eight-point arcane star
      c.beginPath(); c.arc(cx, cy, r * 0.36, 0, 7); c.stroke();
      for (let i = 0; i < 10; i++) { const a = i * 0.628 - t * 0.5; c.fillStyle = trim; c.fillRect(cx + Math.cos(a) * r * 0.86 - 0.7, cy + Math.sin(a) * r * 0.86 - 0.7, 1.4, Math.max(1.4, r * 0.1)); }
      if (G.Emblem) G.Emblem.draw(c, cx, cy + r * 0.04, r * 1.45, t, { spell: true, glow: false });
      else { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(cx, cy, Math.max(1, r * 0.12), 0, 7); c.fill(); }
    } else if (G.Emblem) { // the Warcamp campfire emblem
      G.Emblem.draw(c, cx, cy + r * 0.05, r * 2.35, t, { glow: false });
    }
    { // foil sheen: a soft diagonal band of light sweeping across
      const sx = ((t * 0.5) % 1.6) * w * 1.6 - w * 0.6, mx = sx + w * 0.3, my = h / 2, L = Math.hypot(h, w * 0.42), nx = h / L, ny = w * 0.42 / L, bw = w * 0.16;
      const sg = c.createLinearGradient(mx - nx * bw, my - ny * bw, mx + nx * bw, my + ny * bw);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.2)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = sg; c.beginPath(); c.moveTo(sx - w * 0.2, h); c.lineTo(sx + w * 0.38, h); c.lineTo(sx + w * 0.8, 0); c.lineTo(sx + w * 0.22, 0); c.fill(); }
    for (let i = 0; i < 6; i++) { const a = (t * 1.7 + i * 1.3) % 1; if (a < 0.5) { c.fillStyle = `rgba(255,255,255,${0.9 - a * 1.8})`; const px = (((i * 37) % 100) / 100) * w, py = by0 + (((i * 61) % 100) / 100) * (by1 - by0); c.fillRect(px - 1.5, py, 3, 0.7); c.fillRect(px, py - 1.5, 0.7, 3); } }
    c.restore();
    const ts = fit(c, 'WARCAMP', Math.min(20, w * 0.2), w * 0.84, 5, true);
    G.txt(c, 'WARCAMP', w / 2, by0 + ts * 0.95, trim, ts, 'center', true, true);
    const eh = Math.max(7, h * 0.085), ey = by1 - eh * 1.15;
    c.fillStyle = 'rgba(10,6,12,0.65)'; c.fillRect(3, ey - eh / 2, w - 6, eh);
    c.fillStyle = trim; c.fillRect(3, ey - eh / 2, w - 6, 0.8); c.fillRect(3, ey + eh / 2 - 0.8, w - 6, 0.8);
    const ed = spell ? 'MAGIC EDITION' : 'CREATURE EDITION';
    G.txt(c, ed, w / 2, ey + 0.5, '#fff', fit(c, ed, Math.min(11, eh * 0.8), w - 12, 4.5), 'center', true);
    const seal = (y0, top) => { // crimped strip with a serrated outer edge
      const sg = c.createLinearGradient(0, y0, 0, y0 + hs); sg.addColorStop(0, sh(trim, top ? 0.2 : -0.25)); sg.addColorStop(1, sh(trim, top ? -0.3 : 0.15));
      const teeth = Math.max(6, Math.round(w / 5)), edge = top ? y0 : y0 + hs, inner = top ? y0 + hs : y0, d = top ? 1.6 : -1.6;
      c.beginPath(); c.moveTo(0, inner); for (let i = 0; i <= teeth; i++) c.lineTo((i / teeth) * w, edge + (i % 2 ? d : 0)); c.lineTo(w, inner); c.closePath();
      c.lineWidth = 1.5; c.strokeStyle = '#100a0e'; c.stroke(); c.fillStyle = sg; c.fill();
      c.fillStyle = 'rgba(0,0,0,0.28)'; for (let xx = 2; xx < w - 1; xx += 2.5) c.fillRect(xx, y0 + 1.5, 0.6, hs - 3);
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, top ? y0 + hs - 1 : y0, w, 0.7);
    };
    seal(by1, false);
    if (tear < 1) { // the torn strip peels off to the right along a smooth arc, fading as it goes
      const e = tear * tear * (3 - 2 * tear), a0 = c.globalAlpha;
      c.save(); c.globalAlpha = a0 * (1 - tear * tear);
      c.translate(w * 0.5 + e * w * 0.6, by0 - e * h * 0.3 + e * e * h * 0.12); c.rotate(-e * 0.55); c.translate(-w * 0.5, -by0);
      seal(0, true); c.restore(); }
    if (tear > 0) { // ragged opening with a soft glow welling up from inside
      c.fillStyle = '#100a0e'; c.beginPath(); c.moveTo(1, by0); for (let i = 0; i <= 12; i++) c.lineTo(1 + (i / 12) * (w - 2), by0 + (i % 2 ? 2 : 0)); c.lineTo(w - 1, by0 + 3); c.lineTo(1, by0 + 3); c.fill();
      const lc = spell ? '190,230,255' : '255,236,180', gr = c.createRadialGradient(w / 2, by0, 1, w / 2, by0, w * 0.7);
      gr.addColorStop(0, `rgba(${lc},${0.75 * tear})`); gr.addColorStop(0.35, `rgba(${lc},${0.3 * tear})`); gr.addColorStop(1, `rgba(${lc},0)`);
      c.save(); c.translate(w / 2, by0); c.scale(1, 0.55); c.translate(-w / 2, -by0); c.fillStyle = gr; c.beginPath(); c.arc(w / 2, by0, w * 0.7, 0, 7); c.fill(); c.restore();
    }
    c.restore();
  };
})();
