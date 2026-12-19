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

  // ---------- frame materials, increasingly ornate by rarity ----------
  const MAT = {
    common:    { name: 'wood',     base: '#7a5230', lite: '#b4844e', dark: '#3a2412' },
    uncommon:  { name: 'stone',    base: '#7e828a', lite: '#bcc0c8', dark: '#3e4048' },
    rare:      { name: 'copper',   base: '#b4643a', lite: '#f4a676', dark: '#5a2a12' },
    epic:      { name: 'silver',   base: '#a8b0bc', lite: '#f4f8fc', dark: '#545c6a' },
    legendary: { name: 'gold',     base: '#d6a42e', lite: '#fff2a4', dark: '#74500e' },
    mythic:    { name: 'platinum', base: '#cdd6df', lite: '#ffffff', dark: '#66748a' },
  };
  const frameThick = (w) => Math.max(3, Math.round(w * 0.06));
  const K = 2; // frames are cached at 2× for finer detail
  const frameCache = new Map();

  function gem(c, cx, cy, r, col) { // faceted gem
    c.fillStyle = '#140c10'; c.beginPath(); c.moveTo(cx, cy - r - 1); c.lineTo(cx + r + 1, cy); c.lineTo(cx, cy + r + 1); c.lineTo(cx - r - 1, cy); c.fill();
    c.fillStyle = sh(col, -0.35); c.beginPath(); c.moveTo(cx, cy - r); c.lineTo(cx + r, cy); c.lineTo(cx, cy + r); c.lineTo(cx - r, cy); c.fill();
    c.fillStyle = col; c.beginPath(); c.moveTo(cx, cy - r); c.lineTo(cx + r * 0.55, cy - r * 0.05); c.lineTo(cx, cy + r * 0.45); c.lineTo(cx - r * 0.55, cy - r * 0.05); c.fill();
    c.fillStyle = sh(col, 0.55); c.beginPath(); c.moveTo(cx - r * 0.1, cy - r * 0.8); c.lineTo(cx + r * 0.3, cy - r * 0.25); c.lineTo(cx - r * 0.35, cy - r * 0.1); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(cx - r * 0.35, cy - r * 0.45, Math.max(0.6, r * 0.22), Math.max(0.6, r * 0.22));
  }
  function rivet(c, x, y, r, m) { c.fillStyle = m.dark; c.beginPath(); c.arc(x, y, r + 0.5, 0, 7); c.fill(); c.fillStyle = m.lite; c.beginPath(); c.arc(x - r * 0.2, y - r * 0.2, r * 0.75, 0, 7); c.fill(); }

  function buildFrame(rarity, w, h) {
    const key = rarity + '|' + w + '|' + h; if (frameCache.has(key)) return frameCache.get(key);
    const m = MAT[rarity], idx = G.RAR[rarity].idx, col = G.RAR[rarity].color, b = frameThick(w);
    const cv = document.createElement('canvas'); cv.width = (w + 2) * K; cv.height = (h + 2) * K;
    const c = cv.getContext('2d'); c.scale(K, K); c.translate(1, 1);
    const R = G.Art.rng(idx * 97 + w * 13 + h);
    const path = () => { c.beginPath(); c.rect(0, 0, w, h); c.rect(b, b, w - b * 2, h - b * 2); };
    c.fillStyle = '#100a0e'; c.beginPath(); c.rect(-1, -1, w + 2, h + 2); c.rect(b, b, w - b * 2, h - b * 2); c.fill('evenodd');
    c.save(); path(); c.clip('evenodd');
    const gr = c.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, m.lite); gr.addColorStop(0.35, m.base); gr.addColorStop(0.7, sh(m.base, -0.15)); gr.addColorStop(1, m.dark);
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    if (m.name === 'wood') { // grain lines that follow each strip, plus knots
      c.strokeStyle = 'rgba(40,20,8,0.45)'; c.lineWidth = 0.5;
      for (let i = 0; i < 2 + b; i++) { const o = 0.6 + i * 0.9 + R() * 0.3;
        c.beginPath(); for (let x = 0; x <= w; x += 3) c.lineTo(x, o + Math.sin(x * 0.4 + i) * 0.35); c.stroke();
        c.beginPath(); for (let x = 0; x <= w; x += 3) c.lineTo(x, h - o + Math.sin(x * 0.4 + i * 2) * 0.35); c.stroke();
        c.beginPath(); for (let y = 0; y <= h; y += 3) c.lineTo(o + Math.sin(y * 0.4 + i) * 0.35, y); c.stroke();
        c.beginPath(); for (let y = 0; y <= h; y += 3) c.lineTo(w - o + Math.sin(y * 0.4 + i * 3) * 0.35, y); c.stroke(); }
      for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(40,20,8,0.5)'; c.beginPath(); c.ellipse(R() * w, R() < 0.5 ? b / 2 : h - b / 2, 1.2, 0.6, 0, 0, 7); c.fill(); }
    } else if (m.name === 'stone') { // speckles and block seams
      for (let i = 0; i < w * h * 0.06; i++) { c.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.18)'; c.fillRect(R() * w, R() * h, 0.6, 0.6); }
      c.fillStyle = 'rgba(30,30,36,0.55)';
      for (let x = 6 + R() * 6; x < w - 4; x += 9 + R() * 6) { c.fillRect(x, 0, 0.5, b); c.fillRect(x + 3, h - b, 0.5, b); }
      for (let y = 7 + R() * 6; y < h - 4; y += 10 + R() * 7) { c.fillRect(0, y, b, 0.5); c.fillRect(w - b, y + 4, b, 0.5); }
    } else if (m.name === 'copper') { // hammered dimples + verdigris
      for (let i = 0; i < w * h * 0.03; i++) { c.fillStyle = 'rgba(255,220,180,0.22)'; c.beginPath(); c.arc(R() * w, R() * h, 0.5, 0, 7); c.fill(); }
      for (let i = 0; i < 10; i++) { c.fillStyle = 'rgba(70,170,140,0.55)'; c.fillRect(R() < 0.5 ? R() * b : w - R() * b, R() * h, 0.8, 0.8); }
    } else { // polished metals: engraved inner line + sheen streaks
      c.strokeStyle = sh(m.dark, 0.1); c.lineWidth = 0.5; c.strokeRect(b * 0.45, b * 0.45, w - b * 0.9, h - b * 0.9);
      c.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 3; i++) { const x = w * (0.15 + i * 0.32); c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 3, 0); c.lineTo(x - 3, h); c.lineTo(x - 6, h); c.fill(); }
    }
    // bevels
    c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(0, 0, w, 0.7); c.fillRect(0, 0, 0.7, h);
    c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(0, h - 0.7, w, 0.7); c.fillRect(w - 0.7, 0, 0.7, h);
    c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(b - 0.7, b - 0.7, w - b * 2 + 1.4, 0.7); c.fillRect(b - 0.7, b - 0.7, 0.7, h - b * 2 + 1.4);
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(b, h - b, w - b * 2, 0.6); c.fillRect(w - b, b, 0.6, h - b * 2);
    c.restore();
    c.strokeStyle = '#100a0e'; c.lineWidth = 0.6; c.strokeRect(b - 0.3, b - 0.3, w - b * 2 + 0.6, h - b * 2 + 0.6);
    // ornaments by tier
    const cs = Math.max(4, b * 1.7), corners = [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]];
    if (idx === 0) corners.forEach(([x, y, dx, dy]) => rivet(c, x + dx * b * 0.5, y + dy * b * 0.5, Math.max(0.7, b * 0.2), { dark: '#2a1a0c', lite: '#9a9aa0' }));
    if (idx === 1) corners.forEach(([x, y, dx, dy]) => { const qx = dx > 0 ? x : x - cs, qy = dy > 0 ? y : y - cs; c.fillStyle = sh(m.base, 0.15); c.fillRect(qx, qy, cs, cs); c.strokeStyle = m.dark; c.lineWidth = 0.6; c.strokeRect(qx + 0.3, qy + 0.3, cs - 0.6, cs - 0.6); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(qx, qy, cs, 0.6); });
    if (idx >= 2) corners.forEach(([x, y, dx, dy]) => {
      c.fillStyle = m.dark; c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx * cs * 1.25, y); c.lineTo(x + dx * cs * 0.45, y + dy * cs * 0.45); c.lineTo(x, y + dy * cs * 1.25); c.fill();
      c.fillStyle = m.lite; c.beginPath(); c.moveTo(x + dx * 0.6, y + dy * 0.6); c.lineTo(x + dx * cs * 1.05, y + dy * 0.6); c.lineTo(x + dx * cs * 0.4, y + dy * cs * 0.4); c.lineTo(x + dx * 0.6, y + dy * cs * 1.05); c.fill();
      c.fillStyle = m.base; c.beginPath(); c.moveTo(x + dx * 1.2, y + dy * 1.2); c.lineTo(x + dx * cs * 0.85, y + dy * 1.2); c.lineTo(x + dx * cs * 0.38, y + dy * cs * 0.38); c.lineTo(x + dx * 1.2, y + dy * cs * 0.85); c.fill();
      rivet(c, x + dx * b * 0.5, y + dy * b * 0.5, Math.max(0.7, b * 0.2), m);
    });
    if (idx >= 3) { const n = Math.max(2, Math.round(h / 34));
      for (let i = 1; i <= n; i++) { const yy = (h / (n + 1)) * i; rivet(c, b * 0.5, yy, Math.max(0.6, b * 0.16), m); rivet(c, w - b * 0.5, yy, Math.max(0.6, b * 0.16), m); } }
    if (idx >= 4) { c.strokeStyle = m.lite; c.lineWidth = Math.max(0.5, b * 0.14);
      for (const s of [-1, 1]) for (const [yy, f] of [[b * 0.5, 1], [h - b * 0.5, -1]]) {
        c.beginPath(); c.moveTo(w / 2 + s * b * 1.4, yy); c.bezierCurveTo(w / 2 + s * w * 0.12, yy - f * b * 0.45, w / 2 + s * w * 0.2, yy + f * b * 0.45, w / 2 + s * w * 0.3, yy); c.stroke();
        c.beginPath(); c.arc(w / 2 + s * w * 0.3, yy, Math.max(0.6, b * 0.22), 0, 7); c.stroke(); } }
    // rarity gem, top centre in a setting; copper+ adds a bottom gem; platinum adds corner gems
    const gr2 = Math.max(2.2, b * (idx >= 4 ? 0.95 : 0.8));
    c.fillStyle = m.dark; c.beginPath(); c.ellipse(w / 2, b * 0.5, gr2 * 1.55, gr2 * 1.2, 0, 0, 7); c.fill();
    c.fillStyle = m.lite; c.beginPath(); c.ellipse(w / 2, b * 0.5 - 0.3, gr2 * 1.35, gr2 * 1.0, 0, 0, 7); c.fill();
    gem(c, w / 2, b * 0.5, gr2, col);
    if (idx >= 2) gem(c, w / 2, h - b * 0.5, Math.max(1.4, gr2 * 0.6), col);
    if (idx >= 5) corners.forEach(([x, y, dx, dy]) => gem(c, x + dx * b * 0.55, y + dy * b * 0.55, Math.max(1.4, b * 0.45), col));
    const out = { cv, b }; frameCache.set(key, out); return out;
  }

  // ---------- stat emblems ----------
  function sword(c, cx, cy, len) { // diagonal sword, hilt bottom-left
    c.save(); c.translate(cx, cy); c.rotate(-Math.PI / 4);
    const bw = Math.max(2, len * 0.17), L = len / 2;
    c.fillStyle = '#140c10';
    c.beginPath(); c.moveTo(-L * 0.35, -bw / 2 - 0.9); c.lineTo(L * 0.78, -bw / 2 - 0.9); c.lineTo(L + 1.2, 0); c.lineTo(L * 0.78, bw / 2 + 0.9); c.lineTo(-L * 0.35, bw / 2 + 0.9); c.fill();
    c.fillRect(-L * 0.44 - 0.9, -len * 0.2 - 0.9, len * 0.11 + 1.8, len * 0.4 + 1.8);
    c.fillRect(-L - 0.9, -bw * 0.45 - 0.9, L * 0.6 + 1.8, bw * 0.9 + 1.8);
    c.beginPath(); c.arc(-L, 0, bw * 0.75 + 0.9, 0, 7); c.fill();
    const bg = c.createLinearGradient(0, -bw / 2, 0, bw / 2); bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.5, '#cfd8e2'); bg.addColorStop(1, '#7a8696');
    c.fillStyle = bg; c.beginPath(); c.moveTo(-L * 0.35, -bw / 2); c.lineTo(L * 0.78, -bw / 2); c.lineTo(L, 0); c.lineTo(L * 0.78, bw / 2); c.lineTo(-L * 0.35, bw / 2); c.fill();
    c.fillStyle = 'rgba(90,100,120,0.8)'; c.fillRect(-L * 0.3, -0.3, L * 1.0, 0.6);
    c.fillStyle = '#e8b030'; c.fillRect(-L * 0.44, -len * 0.2, len * 0.11, len * 0.4);
    c.fillStyle = '#fff0a0'; c.fillRect(-L * 0.44, -len * 0.2, len * 0.11, 0.8);
    c.fillStyle = '#6a3a1a'; c.fillRect(-L, -bw * 0.45, L * 0.6, bw * 0.9);
    c.fillStyle = '#e8b030'; c.beginPath(); c.arc(-L, 0, bw * 0.75, 0, 7); c.fill();
    c.restore();
  }
  function shield(c, cx, cy, w, h) {
    const p = (s) => { c.beginPath(); c.moveTo(cx - w / 2 * s, cy - h / 2 * s); c.quadraticCurveTo(cx, cy - h * 0.6 * s, cx + w / 2 * s, cy - h / 2 * s); c.lineTo(cx + w / 2 * s, cy + h * 0.02 * s); c.quadraticCurveTo(cx + w * 0.46 * s, cy + h * 0.36 * s, cx, cy + h / 2 * s); c.quadraticCurveTo(cx - w * 0.46 * s, cy + h * 0.36 * s, cx - w / 2 * s, cy + h * 0.02 * s); c.closePath(); };
    c.save(); c.lineJoin = 'round';
    p(1); c.strokeStyle = '#140c10'; c.lineWidth = 2; c.stroke();
    const g = c.createLinearGradient(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2); g.addColorStop(0, '#c4d6f4'); g.addColorStop(0.5, '#6e8ec8'); g.addColorStop(1, '#2e4680');
    c.fillStyle = g; c.fill();
    p(0.78); const g2 = c.createLinearGradient(0, cy - h / 2, 0, cy + h / 2); g2.addColorStop(0, '#4a68aa'); g2.addColorStop(1, '#22346a'); c.fillStyle = g2; c.fill();
    c.restore();
  }
  function heart(c, cx, cy, w, h) {
    const p = (s) => { const W = w * s, H = h * s, y0 = cy + H * 0.06; c.beginPath(); c.moveTo(cx, y0 + H * 0.46);
      c.bezierCurveTo(cx - W * 0.62, y0 + H * 0.02, cx - W * 0.58, y0 - H * 0.62, cx, y0 - H * 0.28);
      c.bezierCurveTo(cx + W * 0.58, y0 - H * 0.62, cx + W * 0.62, y0 + H * 0.02, cx, y0 + H * 0.46); c.closePath(); };
    c.save(); c.lineJoin = 'round';
    p(1); c.strokeStyle = '#140c10'; c.lineWidth = 2; c.stroke();
    const g = c.createLinearGradient(cx, cy - h / 2, cx, cy + h / 2); g.addColorStop(0, '#ff7a8a'); g.addColorStop(0.55, '#d42a44'); g.addColorStop(1, '#7a1022');
    c.fillStyle = g; c.fill();
    c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(cx - w * 0.2, cy - h * 0.18, w * 0.11, h * 0.08, -0.6, 0, 7); c.fill();
    c.restore();
  }
  // one number size per card width; fits "88" (ATK/ARMOR) and "950"/"1.3k" (HP)
  const sizeCache = {};
  const statLayout = (c, w, aw) => {
    const key = w + '|' + G.FONT; if (sizeCache[key]) return sizeCache[key];
    let size = Math.min(15, Math.max(9.5, w * 0.175));
    const slot = aw / 3;
    const fits = () => { c.font = `700 ${size}px ${G.FONT}`; const hp = Math.max(c.measureText('950').width, c.measureText('1.3k').width); return hp <= slot * 1.02 && c.measureText('88').width <= slot * 0.78; };
    while (size > 8.5 && !fits()) size -= 0.5;
    return (sizeCache[key] = { NUM: size, slot });
  };

  function drawArt(c, card, def, ax, ay, aw, ah, t, big) {
    const tier = card.tier || 1;
    const base = G.RACES[def.race] || '#555';
    const gr = c.createLinearGradient(0, ay, 0, ay + ah);
    gr.addColorStop(0, sh(base, -0.05)); gr.addColorStop(0.55, sh(base, -0.5)); gr.addColorStop(1, sh(base, -0.78));
    c.fillStyle = gr; c.fillRect(ax, ay, aw, ah);
    const set = G.Art.sprite(def.sprite, tier), f = set.walk[0], face = f.face || { x: f.ax, y: f.ay * 0.3, r: f.h * 0.15 };
    const beast = def.sprite === 'dragon' || def.sprite === 'wyrm' || def.sprite === 'drake' || def.sprite === 'wolf';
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
    const col = SPELL_BG[card.id] || '#5a3a8a';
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
    const { NUM, slot } = statLayout(c, w, aw);
    const shh = Math.max(14, Math.round(NUM * 1.75)), sy = ay + ah - shh;
    const nh = Math.max(10, Math.round(h * 0.115)), ny = sy - nh;
    const fg = c.createLinearGradient(0, ny - nh, 0, ay + ah);
    fg.addColorStop(0, 'rgba(10,6,12,0)'); fg.addColorStop(0.4, 'rgba(10,6,12,0.5)'); fg.addColorStop(1, 'rgba(10,6,12,0.85)');
    c.fillStyle = fg; c.fillRect(ax, ny - nh, aw, ay + ah - (ny - nh));
    let name = def.name, ns = fit(c, name, Math.min(big ? 13 : 9, Math.max(8, w * 0.16)), aw - 4, 7.5);
    c.font = `700 ${ns}px ${G.FONT}`;
    if (c.measureText(name).width > aw - 4) { name = def.name.split(' ').slice(-1)[0]; ns = fit(c, name, Math.min(big ? 13 : 9, Math.max(8, w * 0.16)), aw - 4, 7); }
    G.txt(c, name, w / 2, ny + nh / 2, '#fff', ns, 'center', true);
    const cy = sy + shh / 2;
    if (spell) {
      const lbl = def.kind === 'heal' ? `HEAL ${def.power}` : def.kind === 'buff' ? `+${Math.round(def.power * 100)}% ATK` : `DMG ${def.power}`;
      const col = def.kind === 'heal' ? '#8affa0' : def.kind === 'buff' ? '#ffb07a' : '#ffd27a';
      c.font = `700 ${NUM}px ${G.FONT}`;
      G.txt(c, lbl, w / 2, cy, col, c.measureText(lbl).width <= aw - 6 ? NUM : fit(c, lbl, NUM, aw - 6, 7), 'center', true);
    } else {
      const st = G.tierStats(def, tier), eh = Math.round(NUM * 1.5);
      // emblem sizes come from the widest possible value, so every card's emblems match
      c.font = `700 ${NUM}px ${G.FONT}`;
      const w88 = c.measureText('88').width, wHP = Math.max(c.measureText('950').width, c.measureText('1.3k').width);
      const shW = Math.min(slot * 1.0, w88 + NUM * 0.75), hW = Math.min(slot * 1.3, wHP + NUM * 1.05);
      const s1 = ax + slot * 0.5, s2 = ax + slot * 1.45, s3 = ax + aw - hW / 2 + NUM * 0.05;
      sword(c, s1, cy, Math.min(slot * 1.25, eh * 1.7));
      G.txt(c, G.fmtNum(st.atk), s1 + NUM * 0.08, cy - NUM * 0.05, '#fff6e8', NUM, 'center', true);
      shield(c, s2, cy, shW, eh * 1.08);
      G.txt(c, String(st.armor), s2, cy - eh * 0.06, '#ffffff', NUM, 'center', true);
      heart(c, s3, cy, hW, eh * 1.28);
      G.txt(c, G.fmtNum(st.hp), s3, cy - eh * 0.05, '#ffffff', NUM, 'center', true);
      if (def.rarity !== 'mythic') {
        const ps = Math.max(6, Math.round(w * 0.1));
        for (let i = 0; i < 3; i++) { const qx = ax + 2 + i * (ps + 1), qy = ay + 2, on = i < tier;
          c.fillStyle = '#140c10'; c.beginPath(); c.moveTo(qx + ps / 2, qy - 0.5); c.lineTo(qx + ps + 0.5, qy + ps / 2); c.lineTo(qx + ps / 2, qy + ps + 0.5); c.lineTo(qx - 0.5, qy + ps / 2); c.fill();
          c.fillStyle = on ? '#ffd23a' : 'rgba(255,255,255,0.18)'; c.beginPath(); c.moveTo(qx + ps / 2, qy + 1); c.lineTo(qx + ps - 1, qy + ps / 2); c.lineTo(qx + ps / 2, qy + ps - 1); c.lineTo(qx + 1, qy + ps / 2); c.fill();
          if (on) { c.fillStyle = '#fff6c0'; c.fillRect(Math.round(qx + ps / 2 - 1), Math.round(qy + ps / 2 - 1), 1, 1); } }
      } else G.txt(c, 'MYTHIC', ax + 3, ay + 6, '#ff9aaa', Math.max(7, w * 0.11), 'left', true);
      const cr = Math.max(6, Math.round(NUM * 0.72)), ccx = ax + aw - cr - 1, ccy = ay + cr + 1;
      c.fillStyle = '#140c10'; c.beginPath(); c.arc(ccx, ccy, cr + 1, 0, 7); c.fill();
      c.fillStyle = '#2f62e0'; c.beginPath(); c.arc(ccx, ccy, cr, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.arc(ccx - cr * 0.25, ccy - cr * 0.3, cr * 0.45, 0, 7); c.fill();
      G.txt(c, String(def.cost), ccx, ccy + 0.5, '#fff', NUM, 'center', false);
      if (st.count > 1) G.txt(c, '×' + st.count, ax + 3, ay + Math.max(6, Math.round(w * 0.1)) + 3 + NUM / 2 + 1, '#fff', NUM, 'left', true);
    }
    c.restore();
    // cached frame on top; the art shows through its window
    c.imageSmoothingEnabled = false;
    c.drawImage(fr.cv, -1, -1, w + 2, h + 2);
    if (rar.idx >= 5) { const sx = ((t * 40) % (w + h)) - h; c.save(); c.beginPath(); c.rect(0, 0, w, h); c.rect(b, b, w - b * 2, h - b * 2); c.clip('evenodd'); c.fillStyle = 'rgba(210,180,255,0.4)'; c.beginPath(); c.moveTo(sx, h); c.lineTo(sx + 8, h); c.lineTo(sx + 8 + h, 0); c.lineTo(sx + h, 0); c.fill(); c.restore(); }
    if (o.sel) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(-2, -2, w + 4, h + 4); }
    if (o.dim) { c.fillStyle = 'rgba(10,6,12,0.58)'; c.fillRect(-1, -1, w + 2, h + 2); }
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
    for (const d of [-1, 1]) { c.save(); c.translate(cx, cy); c.rotate(d * Math.PI / 4); c.fillStyle = '#140c10'; c.fillRect(-r * 0.07 - 0.5, -r * 0.72 - 0.5, r * 0.14 + 1, r * 1.2 + 1);
      c.fillStyle = '#dfe6ee'; c.fillRect(-r * 0.07, -r * 0.72, r * 0.14, r * 1.0); c.fillStyle = gold; c.fillRect(-r * 0.24, r * 0.26, r * 0.48, r * 0.09); c.fillStyle = '#6a3a1a'; c.fillRect(-r * 0.05, r * 0.33, r * 0.1, r * 0.17); c.restore(); }
    fl(1, '#ff6a1a'); fl(0.62, '#ffc040'); fl(0.3, '#fff2a0');
    c.fillStyle = '#5a3418'; c.fillRect(cx - r * 0.34, cy + r * 0.3, r * 0.68, Math.max(1, r * 0.1));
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
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(cx, cy, Math.max(1, r * 0.12), 0, 7); c.fill();
    } else { // roaring dragon head
      const spr = G.Art.sprite('dragon').atk[0], sc = spr.c, sw2 = sc.width * 0.58, sh2 = sc.height * 0.6, k = (r * 2.3) / sw2;
      const sil = G._packSil || (G._packSil = (() => { const cv = document.createElement('canvas'); cv.width = sc.width; cv.height = sc.height; const g2 = cv.getContext('2d'); g2.drawImage(sc, 0, 0); g2.globalCompositeOperation = 'source-in'; g2.fillStyle = '#1a0808'; g2.fillRect(0, 0, cv.width, cv.height); return cv; })());
      c.imageSmoothingEnabled = false;
      c.drawImage(sil, sc.width * 0.42, 0, sw2, sh2, cx - (sw2 * k) / 2 + 1.5, cy - (sh2 * k) / 2 + 1.5, sw2 * k, sh2 * k);
      c.drawImage(sc, sc.width * 0.42, 0, sw2, sh2, cx - (sw2 * k) / 2, cy - (sh2 * k) / 2, sw2 * k, sh2 * k);
    }
    const sx = ((t * 0.5) % 1.6) * w * 1.6 - w * 0.6; // foil sheen
    c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.moveTo(sx, h); c.lineTo(sx + w * 0.18, h); c.lineTo(sx + w * 0.6, 0); c.lineTo(sx + w * 0.42, 0); c.fill();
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
    if (tear < 1) { c.save(); c.globalAlpha = 1 - tear * 0.9;
      c.translate(w * 0.5 + tear * w * 0.45, by0 - tear * h * 0.35); c.rotate(-tear * 0.6); c.translate(-w * 0.5, -by0);
      seal(0, true); c.restore(); }
    if (tear > 0) { // ragged opening with light spilling out
      c.fillStyle = '#100a0e'; c.beginPath(); c.moveTo(1, by0); for (let i = 0; i <= 12; i++) c.lineTo(1 + (i / 12) * (w - 2), by0 + (i % 2 ? 2 : 0)); c.lineTo(w - 1, by0 + 3); c.lineTo(1, by0 + 3); c.fill();
      c.fillStyle = `rgba(255,240,190,${Math.min(0.8, tear)})`;
      for (let i = 0; i < 5; i++) { const xx = w * (0.15 + i * 0.17); c.beginPath(); c.moveTo(xx - 2, by0); c.lineTo(xx + 2, by0); c.lineTo(xx + 6 + i * 2, by0 - h * 0.35 * tear); c.lineTo(xx - 6 - i * 2, by0 - h * 0.35 * tear); c.fill(); }
    }
    c.restore();
  };
})();
