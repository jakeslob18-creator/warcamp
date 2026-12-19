// ===== WARCAMP — card rendering =====
// Art-forward cards: the art fills the whole card, zoomed in on the creature's face,
// with stats, tier, cost and name overlaid on a soft fade (no boxes); all numbers share one size.
G.uid = () => Math.random().toString(36).slice(2, 9);
G.cardDef = (card) => (card.kind === 'spell' ? G.SPELLS[card.id] : G.UNITS[card.id]);
G.cardPrice = (card) => G.RAR[G.cardDef(card).rarity].price;
G.sellPrice = (card) => Math.max(1, Math.floor(G.cardPrice(card) / 2) * (card.tier || 1));
G.fmtNum = (v) => { v = Math.round(v); return v >= 10000 ? Math.round(v / 1000) + 'k' : v >= 1000 ? (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(v); };

(() => {
  const SPELL_BG = { heal: '#2f8a4a', lightning: '#3a5ad8', drums: '#a8402a', fireball: '#d0561a', meteor: '#8a3a1a' };
  const fit = (c, s, size, maxW, min = 6) => { // shrink text until it fits
    while (size > min) { c.font = `700 ${size}px ${G.FONT}`; if (c.measureText(s).width <= maxW) break; size -= 0.5; }
    return size;
  };
  // The stat font size depends only on the card's width, never on the value, so 7 and 950 look the same size.
  const sizeCache = {};
  // ATK and ARMOR never exceed two digits; HP can reach "950" / "1.3k", so it gets a slightly wider slot.
  G.STAT_SLOTS = (big) => (big ? [0.32, 0.31, 0.37] : [0.29, 0.29, 0.42]);
  const statSize = (c, w, aw, big) => {
    const key = w + '|' + G.FONT; if (sizeCache[key]) return sizeCache[key];
    const fr = G.STAT_SLOTS(big), inner = aw - 2;
    let size = big ? Math.min(17, w * 0.12) : Math.min(12, Math.max(9, w * 0.22));
    const fits = () => {
      c.font = `700 ${size}px ${G.FONT}`;
      const ic = big ? Math.round(size * 0.85) + 2 : 0, wide = Math.max(c.measureText('888').width, c.measureText('1.3k').width);
      return c.measureText('88').width + ic <= inner * fr[0] - 1 && wide + ic <= inner * fr[2] - 1;
    };
    while (size > 8 && !fits()) size -= 0.5;
    return (sizeCache[key] = size);
  };
  const plate = (c, x, y, w, h, a = 0.72) => {
    c.fillStyle = `rgba(14,8,14,${a})`; c.fillRect(x + 1, y, w - 2, h); c.fillRect(x, y + 1, w, h - 2);
    c.fillStyle = 'rgba(255,255,255,0.10)'; c.fillRect(x + 1, y, w - 2, 1);
  };

  function drawArt(c, card, def, ax, ay, aw, ah, t, big) {
    const tier = card.tier || 1;
    // backdrop: race colour, light from above, glow behind the face
    const base = G.RACES[def.race] || '#555';
    const gr = c.createLinearGradient(0, ay, 0, ay + ah);
    gr.addColorStop(0, G.Art.shade(base, -0.05)); gr.addColorStop(0.55, G.Art.shade(base, -0.5)); gr.addColorStop(1, G.Art.shade(base, -0.78));
    c.fillStyle = gr; c.fillRect(ax, ay, aw, ah);
    const set = G.Art.sprite(def.sprite, tier), f = set.walk[0], face = f.face || { x: f.ax, y: f.ay * 0.3, r: f.h * 0.15 };
    const beast = def.sprite === 'dragon' || def.sprite === 'wyrm' || def.sprite === 'drake' || def.sprite === 'wolf';
    const fx = ax + aw * (beast ? 0.42 : 0.5), fy = ay + ah * (beast ? 0.34 : 0.3);
    const glow = c.createRadialGradient(fx, fy, 1, fx, fy, aw * 0.6);
    const rar = G.RAR[def.rarity];
    glow.addColorStop(0, rar.idx >= 3 ? G.Art.shade(rar.color, 0.1) + '88' : 'rgba(255,240,200,0.35)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = glow; c.fillRect(ax, ay, aw, ah);
    // a few light rays / dust motes for depth
    c.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 3; i++) { const rx = ax + aw * (0.15 + i * 0.32); c.beginPath(); c.moveTo(rx, ay); c.lineTo(rx + aw * 0.12, ay); c.lineTo(rx - aw * 0.1, ay + ah); c.lineTo(rx - aw * 0.22, ay + ah); c.fill(); }
    // zoom so the head fills ~40% of the card width; integer zoom keeps the pixels crisp
    let z = (aw * (big ? 0.3 : 0.34)) / (2 * face.r);
    z = z >= 1 ? Math.max(1, Math.round(z + (beast ? 0.4 : 0))) : 1;
    const sx = Math.round(fx - face.x * z), sy = Math.round(fy - face.y * z);
    c.imageSmoothingEnabled = false;
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(fx, sy + f.ay * z, f.c.width * z * 0.25, 3 * z, 0, 0, 7); c.fill();
    c.drawImage(f.c, sx, sy, f.c.width * z, f.c.height * z);
    // vignette
    const vg = c.createRadialGradient(ax + aw / 2, ay + ah * 0.45, aw * 0.35, ax + aw / 2, ay + ah * 0.5, aw * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)'); c.fillStyle = vg; c.fillRect(ax, ay, aw, ah);
  }

  function drawSpellArt(c, card, def, ax, ay, aw, ah, t) {
    const col = SPELL_BG[card.id] || '#5a3a8a';
    const gr = c.createRadialGradient(ax + aw / 2, ay + ah * 0.4, 2, ax + aw / 2, ay + ah * 0.45, aw * 0.9);
    gr.addColorStop(0, G.Art.shade(col, 0.25)); gr.addColorStop(0.5, G.Art.shade(col, -0.45)); gr.addColorStop(1, '#120a16');
    c.fillStyle = gr; c.fillRect(ax, ay, aw, ah);
    // swirling sparks
    for (let i = 0; i < 10; i++) { const a = t * 0.8 + i * 0.63, r = aw * (0.22 + (i % 3) * 0.08);
      c.fillStyle = i % 2 ? 'rgba(255,255,255,0.55)' : G.Art.shade(col, 0.5); c.fillRect(Math.round(ax + aw / 2 + Math.cos(a) * r), Math.round(ay + ah * 0.4 + Math.sin(a) * r * 0.8), aw > 80 ? 2 : 1, aw > 80 ? 2 : 1); }
    const ic = G.icons && G.icons[G.SPELL_ICON[card.id]];
    if (ic) { const s = Math.max(1, Math.floor((aw * 0.66) / 16)); c.imageSmoothingEnabled = false;
      c.drawImage(ic, Math.round(ax + aw / 2 - 8 * s), Math.round(ay + ah * 0.4 - 8 * s + Math.sin(t * 2) * Math.max(1, s * 0.4)), 16 * s, 16 * s); }
  }

  G.drawCard = (c, card, x, y, w, h, o = {}) => {
    const def = G.cardDef(card), rar = G.RAR[def.rarity], spell = card.kind === 'spell', t = o.time || 0, tier = card.tier || 1;
    const big = w >= 90, b = Math.max(2, Math.round(w * 0.045));
    c.save(); c.translate(Math.round(x), Math.round(y));
    // frame (rarity colour)
    c.fillStyle = '#140c10'; c.fillRect(-1, -1, w + 2, h + 2);
    c.fillStyle = rar.color; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,0.28)'; c.fillRect(0, 0, w, 1); c.fillRect(0, 0, 1, h);
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(0, h - 1, w, 1); c.fillRect(w - 1, 0, 1, h);
    const ax = b, ay = b, aw = w - b * 2, ah = h - b * 2;
    c.fillStyle = '#140c10'; c.fillRect(ax - 1, ay - 1, aw + 2, ah + 2);
    c.save(); c.beginPath(); c.rect(ax, ay, aw, ah); c.clip();
    if (spell) drawSpellArt(c, card, def, ax, ay, aw, ah, t); else drawArt(c, card, def, ax, ay, aw, ah, t, big);
    // legendary / mythic: a glint sweeps across the art
    if (rar.idx >= 4) { const gx = ax - aw + ((t * 0.6) % 2) * aw * 1.6; c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.moveTo(gx, ay + ah); c.lineTo(gx + aw * 0.25, ay + ah); c.lineTo(gx + aw * 0.75, ay); c.lineTo(gx + aw * 0.5, ay); c.fill(); }

    // ---- overlays ----
    const sh = Math.max(12, Math.round(h * 0.155)), sy = ay + ah - sh - 1;      // stat row
    const nh = Math.max(10, Math.round(h * 0.12)), ny = sy - nh - 1;           // name banner
    // one soft fade at the bottom of the art (no boxes) keeps the name and stats readable
    const fg = c.createLinearGradient(0, ny - nh, 0, ay + ah);
    fg.addColorStop(0, 'rgba(10,6,12,0)'); fg.addColorStop(0.35, 'rgba(10,6,12,0.55)'); fg.addColorStop(1, 'rgba(10,6,12,0.9)');
    c.fillStyle = fg; c.fillRect(ax, ny - nh, aw, ay + ah - (ny - nh));
    const NUM = statSize(c, w, aw, big);                                          // ONE size for every number on this card
    let name = def.name, ns = fit(c, name, Math.min(big ? 13 : 9, Math.max(8, w * 0.16)), aw - 4, 7.5);
    c.font = `700 ${ns}px ${G.FONT}`;
    if (c.measureText(name).width > aw - 4) { name = def.name.split(' ').slice(-1)[0]; ns = fit(c, name, Math.min(big ? 13 : 9, Math.max(8, w * 0.16)), aw - 4, 7); }
    G.txt(c, name, w / 2, ny + nh / 2, '#fff', ns, 'center', true);
    if (spell) {
      const lbl = def.kind === 'heal' ? `HEAL ${def.power}` : def.kind === 'buff' ? `+${Math.round(def.power * 100)}% ATK` : `DMG ${def.power}`;
      const col = def.kind === 'heal' ? '#8affa0' : def.kind === 'buff' ? '#ffb07a' : '#ffd27a';
      c.font = `700 ${NUM}px ${G.FONT}`;
      G.txt(c, lbl, w / 2, sy + sh / 2 + 0.5, col, c.measureText(lbl).width <= aw - 6 ? NUM : fit(c, lbl, NUM, aw - 6, 7), 'center', true);
    } else {
      const st = G.tierStats(def, tier);
      // ATK (left) · ARMOR (middle) · HP (right): three equal slots, every number the same size, centred in its slot
      const cols = [[G.icons && G.icons.sword, G.fmtNum(st.atk), '#ffc2a8'], [G.icons && G.icons.shield, String(st.armor), '#c4d8ff'], [G.icons && G.icons.heart, G.fmtNum(st.hp), '#ffb0bc']];
      const fr = G.STAT_SLOTS(big), inner = aw - 2, cy = sy + sh / 2 + 0.5; let sx0 = ax + 1;
      cols.forEach(([ic, v, col], i) => {
        const slot = inner * fr[i];
        if (big && ic) {
          const is = Math.round(NUM * 0.85); c.font = `700 ${NUM}px ${G.FONT}`;
          const tw = Math.max(c.measureText('88').width, c.measureText(v).width), gx = sx0 + (slot - (is + 2 + tw)) / 2;
          c.drawImage(ic, Math.round(gx), Math.round(cy - is / 2), is, is);
          G.txt(c, v, gx + is + 2 + tw / 2, cy, col, NUM, 'center', true);
        } else G.txt(c, v, sx0 + slot / 2, cy, col, NUM, 'center', true);
        sx0 += slot;
      });
      // tier pips (gold gems), top-left; mythics never evolve so they show none
      if (def.rarity !== 'mythic') {
        const ps = Math.max(6, Math.round(w * 0.11));
        for (let i = 0; i < 3; i++) { const qx = ax + 2 + i * (ps + 1), qy = ay + 2, on = i < tier;
          c.fillStyle = '#140c10'; c.beginPath(); c.moveTo(qx + ps / 2, qy - 0.5); c.lineTo(qx + ps + 0.5, qy + ps / 2); c.lineTo(qx + ps / 2, qy + ps + 0.5); c.lineTo(qx - 0.5, qy + ps / 2); c.fill();
          c.fillStyle = on ? '#ffd23a' : 'rgba(255,255,255,0.18)'; c.beginPath(); c.moveTo(qx + ps / 2, qy + 1); c.lineTo(qx + ps - 1, qy + ps / 2); c.lineTo(qx + ps / 2, qy + ps - 1); c.lineTo(qx + 1, qy + ps / 2); c.fill();
          if (on) { c.fillStyle = '#fff6c0'; c.fillRect(Math.round(qx + ps / 2 - 1), Math.round(qy + ps / 2 - 1), 1, 1); } }
      } else G.txt(c, 'MYTHIC', ax + 3, ay + 6, '#ff9aaa', Math.max(7, w * 0.11), 'left', true);
      // team-size cost, top-right
      const cr = Math.max(6, Math.round(NUM * 0.78)), ccx = ax + aw - cr - 1, ccy = ay + cr + 1;
      c.fillStyle = '#140c10'; c.beginPath(); c.arc(ccx, ccy, cr + 1, 0, 7); c.fill();
      c.fillStyle = '#2f62e0'; c.beginPath(); c.arc(ccx, ccy, cr, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.arc(ccx - cr * 0.25, ccy - cr * 0.3, cr * 0.45, 0, 7); c.fill();
      G.txt(c, String(def.cost), ccx, ccy + 0.5, '#fff', NUM, 'center', false);
      // swarm count
      if (st.count > 1) G.txt(c, '×' + st.count, ax + 3, ay + Math.max(6, Math.round(w * 0.11)) + 3 + NUM / 2 + 1, '#fff', NUM, 'left', true);
    }
    c.restore();
    if (o.sel) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(-2, -2, w + 4, h + 4); }
    if (o.dim) { c.fillStyle = 'rgba(10,6,12,0.58)'; c.fillRect(-1, -1, w + 2, h + 2); }
    c.restore();
  };

  G.drawCardBack = (c, x, y, w, h, col = '#b04dff', label = '') => {
    c.save(); c.translate(Math.round(x), Math.round(y));
    c.fillStyle = '#140c10'; c.fillRect(-1, -1, w + 2, h + 2); c.fillStyle = col; c.fillRect(0, 0, w, h);
    c.fillStyle = G.Art.shade(col, -0.35); for (let i = 0; i < w; i += 6) c.fillRect(i, 0, 3, h);
    c.fillStyle = G.Art.shade(col, 0.3); c.fillRect(4, 4, w - 8, h - 8); c.fillStyle = G.Art.shade(col, -0.2); c.fillRect(6, 6, w - 12, h - 12);
    // central crest
    const r = Math.min(w, h) * 0.22; c.fillStyle = G.Art.shade(col, -0.5); c.beginPath(); c.moveTo(w / 2, h / 2 - r * 1.2); c.lineTo(w / 2 + r, h / 2); c.lineTo(w / 2, h / 2 + r * 1.2); c.lineTo(w / 2 - r, h / 2); c.fill();
    c.fillStyle = G.Art.shade(col, 0.45); c.beginPath(); c.moveTo(w / 2, h / 2 - r * 0.8); c.lineTo(w / 2 + r * 0.6, h / 2); c.lineTo(w / 2, h / 2 + r * 0.8); c.lineTo(w / 2 - r * 0.6, h / 2); c.fill();
    if (label) G.txt(c, label, w / 2, h - Math.max(10, h * 0.14), '#fff', fit(c, label, Math.max(8, Math.min(13, w * 0.15)), w - 10, 7), 'center', true, true);
    c.restore();
  };
})();
