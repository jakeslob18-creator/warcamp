// ===== WARCAMP — main loop, popups, title, packs, map, events =====
const RN = G.Run;
G.time = 0;
G.go = (scene) => { G.fade = { t: 0.25, next: scene }; };
G.toast = (s, col = '#fff') => { G.toasts = (G.toasts || []).concat([{ s, col, t: 2 }]); };
G.world = () => Math.min(3, Math.floor(((RN.s && RN.s.stage) || 0) / 3) + 1);
G.setMusic = (name) => { try { G.Music && G.Music.setTrack(name); } catch (e) {} };
G.townMusic = () => G.setMusic('town' + G.world());

// ---------- evolution preview: what the next copy (or a gem) does to a card ----------
G.evolveTarget = (card) => {
  if (!RN.s || card.kind !== 'unit') return null;
  const def = G.UNITS[card.id]; if (def.rarity === 'mythic') return null;
  if (RN.s.hand.includes(card)) return (card.tier || 1) < 3 ? card : null;
  return RN.s.hand.find((c) => c.id === card.id && (c.tier || 1) < 3) || null;
};
G.drawEvolve = (c, owned, x, y, w, t) => {
  const def = G.UNITS[owned.id], t0 = owned.tier || 1, t1 = t0 + 1, a = G.tierStats(def, t0), b = G.tierStats(def, t1);
  G.txt(c, `EVOLVES: TIER ${t0} → TIER ${t1}`, x, y, '#ffd23a', 12, 'left', true, true); y += 17;
  const rows = [['ATK', Math.round(a.atk), Math.round(b.atk)], ['ARMOR', a.armor, b.armor], ['HP', a.hp, b.hp], ['UNITS', a.count, b.count]];
  rows.forEach(([k, v0, v1], i) => {
    const cx = x + (i % 2) * (w / 2), cy = y + ((i / 2) | 0) * 15;
    G.txt(c, k, cx, cy, '#cfc6d8', 10); G.txt(c, `${v0}`, cx + 44, cy, '#fff', 11);
    G.txt(c, '→', cx + 66, cy, '#9a90a8', 11); G.txt(c, `${v1}`, cx + 80, cy, v1 > v0 ? '#7dff8a' : '#fff', 12);
    if (v1 > v0) G.txt(c, `+${Math.round((v1 - v0) * 10) / 10}`, cx + 108, cy, '#4cc05a', 9);
  });
  y += 34;
  const up = def.ability && def.ability.up && def.ability.up[t1 - 2];
  if (up) { G.txt(c, `${def.ability.name} upgrade`, x, y, '#9ad0ff', 11); y = G.wrap(c, up.replace(/^T\d:\s*/, ''), x, y + 14, w, 10, '#d8f0ff'); }
  return y;
};


// ---------- details on hover (mouse) or press-and-hold (touch) ----------
// Any hit region can carry `info`: a card, { item }, { trait }, { relic }.
G.tip = { info: null, t: 0, sticky: null }; // sticky: shown by press-and-hold on touch, stays until the next tap
function updateTip(dt) {
  const I = G.input; let target = null;
  if (G.popup || G.fade) G.tip.sticky = null;
  if (G.tip.sticky) target = G.tip.sticky;
  else if (!G.popup && !G.fade) {
    if (I.ptype === 'mouse' || !I.ptype) { if (!I.down && !I.drag) { const h = G.findHit(); if (h && h.info) target = h.info; } }
    else if (I.down && !I.moved && I.pressHit && I.pressHit.info && performance.now() - I.downAt > 380) {
      target = I.pressHit.info;
      if (!I.holdShown) { I.holdShown = true; G.tip.sticky = target; G.Sfx.play('cardSelect'); if (I.drag) { const d = I.drag; I.drag = null; if (d.cancel) d.cancel(); } }
    }
  }
  if (target !== G.tip.info) { G.tip.info = target; G.tip.t = 0; } else G.tip.t += dt;
}
function tipOps(c, info, w) {
  const ops = []; let y = 0;
  const T = (s, col, size, head, dx = 0) => { ops.push([s, dx, y, col, size, head]); y += size * 1.3; };
  const W = (s, col, size = 10) => { c.font = `700 ${size}px ${G.FONT}`; let line = ''; for (const wd of String(s).split(' ')) { const t = line ? line + ' ' + wd : wd; if (c.measureText(t).width > w && line) { T(line, col, size); line = wd; } else line = t; } if (line) T(line, col, size); };
  if (info.trait) { const tr = info.trait, D = G.TRAITS && G.TRAITS[tr.id]; T(tr.name, '#ffd23a', 13, true); T(`${tr.kind === 'species' ? 'Species' : 'Class'} trait · fielded ${tr.count}`, '#b8d0ff', 10);
    (D ? D.thresholds : tr.thresholds).forEach((th, i) => W(`(${th}) ${D && D.levels ? D.levels[i] : tr.desc}`, tr.level === i + 1 ? '#fff' : '#a098b0')); return { ops, h: y }; }
  if (info.relic) { const r = G.RELICS[info.relic]; T(r.name, '#ffc531', 13, true); W(r.desc, '#e8dcc0', 11); return { ops, h: y }; }
  if (info.item) { const it = RN.itemInfo(info.item); T(it.name, it.col, 13, true); W(it.desc, '#e8dcc0', 11); return { ops, h: y }; }
  const card = info, def = G.cardDef(card), rar = G.RAR[def.rarity], spell = card.kind === 'spell';
  T(def.name, '#fff', 13, true);
  const cls = def.cls ? (G.CLASS_NAMES && G.CLASS_NAMES[def.cls]) || def.cls : '';
  T(`${rar.name}${spell ? ' spell' : ` · ${def.race}${cls ? ' · ' + cls : ''}`}${card.tier > 1 ? ' · Tier ' + card.tier : ''}`, rar.color, 10);
  if (spell) { W(def.desc, '#e8dcc0'); W('Cast once per battle: tap it, then tap the field.', '#9a90a8', 9); return { ops, h: y }; }
  const st = G.tierStats(def, card.tier || 1);
  T(`ATK ${Math.round(st.atk)} · ARMOR ${st.armor}% · HP ${st.hp} · ×${st.count}`, '#ffe0b0', 10);
  T(`Team size ${def.cost} · ${def.ranged ? 'Ranged' : 'Melee'}${def.fly ? ' · Flies' : ''}${def.rogue ? ' · Stealth' : ''}${def.heavy ? ' · Heavy' : ''}`, '#b8d0ff', 9);
  if (def.ability) { T(def.ability.name + ((card.tier || 1) > 1 ? ' ' + 'I'.repeat(card.tier) : ''), '#9ad0ff', 11); W(def.ability.desc, '#e8dcc0');
    if (def.ability.up) for (let k = 0; k < (card.tier || 1) - 1; k++) W(def.ability.up[k], '#9ad0ff', 9); }
  const ev = card.enemy ? null : G.evolveTarget(card);
  if (ev) {
    const d2 = G.UNITS[ev.id], t0 = ev.tier || 1, a = G.tierStats(d2, t0), b = G.tierStats(d2, t0 + 1); y += 3;
    T(`${RN.s.hand.includes(card) ? 'Next copy' : 'Evolves yours'}: Tier ${t0} → ${t0 + 1}`, '#ffd23a', 11, true);
    T(`ATK ${Math.round(a.atk)}→${Math.round(b.atk)}  ARMOR ${a.armor}→${b.armor}  HP ${a.hp}→${b.hp}  ×${a.count}→${b.count}`, '#7dff8a', 10);
    const up = d2.ability && d2.ability.up && d2.ability.up[t0 - 1]; if (up) W(up, '#c8f0ff', 9);
  } else if (def.rarity === 'mythic') T('Mythic: unique, cannot evolve', '#ff7a8a', 9);
  if (card.enemy) T(card.boss ? 'Enemy leader' : 'Enemy', '#ff8a8a', 10);
  return { ops, h: y };
}
function drawTip(c, t) {
  const info = G.tip.info; if (!info) return;
  const touch = G.input.ptype && G.input.ptype !== 'mouse'; if (!touch && G.tip.t < 0.22) return;
  const isCard = !info.trait && !info.relic && !info.item, cw = isCard ? 78 : info.item ? 64 : 0, chh = isCard ? 109 : info.item ? 88 : 0;
  const tw = 206, { ops, h } = tipOps(c, info, tw);
  const W = 16 + (cw ? cw + 10 : 0) + tw, H = Math.max(chh, h) + 16;
  const I = G.input; let x = I.x < G.W / 2 ? I.x + 18 : I.x - 18 - W, y = I.y - H / 2;
  if (touch) { x = I.x < G.W / 2 ? Math.min(G.W - W - 6, I.x + 30) : Math.max(6, I.x - 30 - W); y = I.y - H - 24; if (y < 6) y = Math.min(G.H - H - 6, I.y + 28); }
  x = Math.max(4, Math.min(G.W - W - 4, x)); y = Math.max(4, Math.min(G.H - H - 4, y));
  c.globalAlpha = 0.97; G.panel(c, x, y, W, H, '#1c1422', '#0c080e', isCard ? G.RAR[G.cardDef(info).rarity].color : '#ffd23a'); c.globalAlpha = 1;
  if (isCard) G.drawCard(c, info, x + 8, y + 8, cw, chh, { time: t });
  else if (info.item) G.drawItem(c, info.item, x + 8, y + 8, cw, chh, t);
  const tx = x + 8 + (cw ? cw + 10 : 0), ty = y + 8 + 7;
  for (const [str, dx, oy, col, size, head] of ops) G.txt(c, str, tx + dx, ty + oy, col, size, 'left', true, head);
  if (G.tip.sticky) G.txt(c, 'tap anywhere to close', x + W - 8, y + H - 7, '#8a8098', 8, 'right');
}


// ---------- Balatro-style card feel: smooth lift, tilt toward the cursor, shadow, hover + select sounds ----------
G.dt = 1 / 60;
const cardFx = new WeakMap();
G.drawCardFx = (c, card, x, y, w, h, o = {}) => {
  const I = G.input, mouse = I.ptype === 'mouse' || !I.ptype;
  const hov = o.hover != null ? o.hover : mouse && !I.drag && !G.popup && G.over(x, y, w, h);
  let st = cardFx.get(o.key || card); if (!st) { st = { l: 0, h: false }; cardFx.set(o.key || card, st); }
  if (hov && !st.h && mouse) G.Sfx.play('cardHover');
  st.h = hov;
  const target = (hov ? 1 : 0) + (o.sel ? 0.9 : 0);
  st.l += (target - st.l) * Math.min(1, G.dt * 16);
  const lift = st.l * (o.liftPx || 7), sc = 1 + Math.min(1.4, st.l) * 0.045;
  const tilt = hov && mouse ? Math.max(-0.09, Math.min(0.09, ((I.x - (x + w / 2)) / w) * 0.14)) + Math.sin(G.time * 3.2) * 0.006 : (o.sel ? Math.sin(G.time * 2.4) * 0.012 : 0);
  c.save(); c.translate(x + w / 2, y + h / 2 - lift);
  if (st.l > 0.03) { c.fillStyle = `rgba(0,0,0,${0.32 * Math.min(1, st.l)})`; c.fillRect(-w / 2 + 3, -h / 2 + 3 + lift * 0.7, w, h); }
  c.rotate(tilt); c.scale(sc, sc);
  if (o.item) G.drawItem(c, o.item, -w / 2, -h / 2, w, h, G.time); else G.drawCard(c, card, -w / 2, -h / 2, w, h, o);
  c.restore();
  return lift;
};

// ---------- popups ----------
G.popup = null;
G.showCard = (card, actions = [], extra, opts = {}) => { G.popup = { card, actions, extra, opts }; G.Sfx.play('card'); };
function drawPopup(c, t) {
  const p = G.popup; if (!p) return;
  c.fillStyle = 'rgba(8,4,10,0.78)'; c.fillRect(0, 0, G.W, G.H);
  G.hit(0, 0, G.W, G.H, { click: () => (G.popup = null) });
  if (p.draw) { p.draw(c, t); return; }
  const card = p.card, def = G.cardDef(card), spell = card.kind === 'spell', rar = G.RAR[def.rarity];
  const owned = p.opts.noEvolve ? null : G.evolveTarget(card);
  const PX = 16, PY = 18, PW = G.W - 32, PH = G.H - 36;
  G.panel(c, PX, PY, PW, PH, '#211826', '#140c10', rar.color);
  G.hit(PX, PY, PW, PH, { click: () => {} });
  let tx;
  if (owned) { // current → next tier, side by side
    const cw = 104, ch = 146, cy = PY + 34;
    G.drawCard(c, owned, PX + 14, cy, cw, ch, { time: t });
    G.txt(c, '➜', PX + 14 + cw + 13, cy + ch / 2, '#ffd23a', 18, 'center');
    G.drawCard(c, Object.assign({}, owned, { tier: (owned.tier || 1) + 1 }), PX + 14 + cw + 26, cy + Math.sin(t * 2) * 2, cw, ch, { time: t });
    G.txt(c, 'Now', PX + 14 + cw / 2, cy - 10, '#cfc6d8', 10, 'center'); G.txt(c, 'After evolving', PX + 40 + cw * 1.5, cy - 10, '#7dff8a', 10, 'center');
    tx = PX + 14 + cw * 2 + 40;
  } else { G.drawCard(c, card, PX + 16, PY + 20, 140, 196, { time: t }); tx = PX + 172; }
  const tw = PX + PW - 14 - tx; let y = PY + 18;
  G.txt(c, def.name, tx, y, '#fff', 16, 'left', true, true); y += 18;
  const cls = def.cls ? (G.CLASS_NAMES && G.CLASS_NAMES[def.cls]) || def.cls : '';
  G.txt(c, `${rar.name}${spell ? ' spell' : ` · ${def.race}${cls ? ' · ' + cls : ''}`}${card.tier > 1 ? ' · Tier ' + card.tier : ''}`, tx, y, rar.color, 11); y += 16;
  if (spell) { y = G.wrap(c, def.desc, tx, y, tw, 11); y = G.wrap(c, 'Cast once per battle: tap the spell, then tap the battlefield.', tx, y + 2, tw, 10, '#9a90a8'); }
  else {
    const st = G.tierStats(def, card.tier || 1);
    G.txt(c, `ATK ${Math.round(st.atk)}   ARMOR ${st.armor}%   HP ${st.hp}   ×${st.count}`, tx, y, '#ffe0b0', 11); y += 14;
    G.txt(c, `Team size ${def.cost} · ${def.ranged ? 'Ranged' : 'Melee'}${def.fly ? ' · Flies' : ''}${def.rogue ? ' · Stealth' : ''}${def.heavy ? ' · Heavy' : ''}`, tx, y, '#b8d0ff', 10); y += 16;
    if (def.ability) {
      G.txt(c, def.ability.name, tx, y, '#9ad0ff', 12); y += 14;
      y = G.wrap(c, def.ability.desc, tx, y, tw, 10);
      if (!owned && def.ability.up && (card.tier || 1) > 1) for (let k = 0; k < (card.tier || 1) - 1; k++) y = G.wrap(c, def.ability.up[k], tx, y, tw, 10, '#9ad0ff');
    }
    y += 4;
    if (owned) y = G.drawEvolve(c, owned, tx, y + 4, tw, t);
    else if (def.rarity === 'mythic') y = G.wrap(c, 'Mythic: unique, cannot evolve.', tx, y, tw, 10, '#ff7a8a');
  }
  if (p.extra) G.txt(c, p.extra, tx, PY + PH - 44, '#ffd23a', 11);
  const bw = 124; p.actions.forEach((a, i) => G.button(c, a.label, PX + PW - 14 - (p.actions.length - i) * (bw + 8) + 8, PY + PH - 32, bw, 24, a.col || '#3d8b4a', () => { G.popup = null; a.fn(); }, { disabled: a.disabled, size: 12 }));
  G.button(c, 'Close', PX + 14, PY + PH - 32, 80, 24, '#5a4a6a', () => (G.popup = null), { size: 11 });
}
G.showItem = (slot, onBuy) => {
  const it = slot.item, info = RN.itemInfo(it);
  G.popup = { draw(c, t) {
    G.panel(c, 120, 70, 400, 210, '#211826', '#140c10', info.col); G.hit(120, 70, 400, 210, { click: () => {} });
    G.drawItem(c, it, 140, 92, 90, 124, t);
    G.txt(c, info.name, 246, 100, info.col, 15, 'left', true, true);
    G.wrap(c, info.desc, 246, 124, 256, 11);
    G.button(c, `Buy $${slot.price}`, 390, 240, 110, 26, '#3d8b4a', () => { G.popup = null; onBuy(); }, { disabled: RN.s.money < slot.price, size: 12 });
    G.button(c, 'Close', 140, 240, 80, 26, '#5a4a6a', () => (G.popup = null), { size: 11 });
  } };
};
G.drawItem = (c, it, x, y, w, h, t) => {
  if (it.type === 'relic') return G.drawRelic(c, G.RELICS[it.id], x, y, w, h, t);
  const col = it.type === 'gem' ? G.RAR[it.rarity].color : '#6aa8ff';
  c.fillStyle = '#140c10'; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = col; c.fillRect(x, y, w, h);
  const gr = c.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, w); gr.addColorStop(0, '#3a2c4a'); gr.addColorStop(1, '#140e1a'); c.fillStyle = gr; c.fillRect(x + 3, y + 3, w - 6, h - 6);
  const s = Math.max(2, Math.floor(w / 24)), ic = it.type === 'gem' ? G.gemIcon[it.rarity] : G.icons.banner;
  c.drawImage(ic, x + w / 2 - 8 * s, y + h / 2 - 8 * s - 6 + Math.sin(t * 2.5) * 2, 16 * s, 16 * s);
  G.txt(c, it.type === 'gem' ? 'GEM' : 'HORN', x + w / 2, y + h - 12, '#fff', Math.max(9, w / 7), 'center', true, true);
};

// ---------- shared HUD + hand strip ----------
G.drawMoney = (c, x, y, size = 16) => { const m = G.moneyShown == null ? RN.s.money : G.moneyShown; c.drawImage(G.icons.coin, x, y - size / 2, size, size); G.txt(c, '$' + Math.round(m), x + size + 4, y, '#ffd23a', size + 2); };
G.HAND_W = 50; G.HAND_H = 70;
G.drawHandStrip = (c, t, y, opts = {}) => {
  const s = RN.s, all = [...s.hand, ...s.spells], cw = G.HAND_W, ch = G.HAND_H;
  const room = 560 - 8 - (s.spells.length ? 8 : 0), step = Math.min(cw + 3, all.length > 1 ? (room - cw) / (all.length - 1) : cw);
  c.fillStyle = 'rgba(10,6,12,0.6)'; c.fillRect(0, y - 5, G.W, G.H - y + 5);
  let x = 8, hovI = -1;
  all.forEach((card, i) => { if (G.over(x + (i >= s.hand.length ? 8 : 0), y, step, ch)) hovI = i; x += step; });
  x = 8;
  all.forEach((card, i) => {
    if (i === s.hand.length) x += 8;
    card._hx = x;
    G.hit(x, y, i === all.length - 1 ? cw : step, ch, { info: card, click: () => { if (opts.onCard) return opts.onCard(card); G.handSel = G.handSel === card ? null : card; G.Sfx.play('cardSelect'); } });
    card._hx = x; x += step;
  });
  const sel = G.handSel && all.includes(G.handSel) && !opts.onCard ? G.handSel : null;
  const order = all.map((cd, i) => i).sort((a, b) => (a === hovI) - (b === hovI) || (all[a] === sel) - (all[b] === sel));
  for (const i of order) { const cd = all[i]; G.drawCardFx(c, cd, cd._hx, y, cw, ch, { time: t, hover: i === hovI && (G.input.ptype === 'mouse' || !G.input.ptype), sel: cd === sel, dim: opts.dim && opts.dim(cd) }); }
  if (sel) {
    G.button(c, `Sell $${G.sellPrice(sel)}`, Math.min(G.W - 84, Math.max(4, sel._hx + cw / 2 - 40)), y - 36, 80, 24, '#b0402a', () => { RN.sell(sel); G.handSel = null; G.Sfx.play('sell'); RN.save(); }, { size: 12 }); }
  s.gems.forEach((g, i) => { const gx = 548 - i * 20, gy = y + 4; c.drawImage(G.gemIcon[g], gx, gy, 18, 18); G.hit(gx - 2, gy - 2, 22, 22, { click: () => G.gemPicker(i) }); });
};
G.gemPicker = (gi) => {
  const rar = RN.s.gems[gi];
  G.popup = { draw(c, t) {
    G.panel(c, 70, 40, 500, 270, '#211826', '#140c10', G.RAR[rar].color);
    G.hit(70, 40, 500, 270, { click: () => {} });
    c.drawImage(G.gemIcon[rar], 88, 54, 28, 28);
    G.txt(c, `${G.RAR[rar].name} Gemstone`, 124, 68, G.RAR[rar].color, 15, 'left', true, true);
    G.wrap(c, `Evolves any ${G.RAR[rar].name.toLowerCase()} unit one tier, no duplicate needed. Tap a unit to preview the upgrade.`, 88, 96, 464, 11);
    const ok = RN.s.hand.filter((cd) => G.UNITS[cd.id].rarity === rar && (cd.tier || 1) < 3);
    if (!ok.length) G.txt(c, 'No eligible units yet. Keep it for later.', 88, 150, '#9a90a8', 11);
    ok.forEach((cd, i) => { const x = 88 + i * 66, y = 130; G.drawCard(c, cd, x, y, 58, 82, { time: t });
      G.hit(x, y, 58, 82, { click: () => G.showCard(cd, [{ label: 'Use gem', fn: () => { RN.useGem(gi, cd); G.Sfx.play('gem'); G.Sfx.play('tierup'); G.toast(`${G.UNITS[cd.id].name} evolved to Tier ${cd.tier}!`, '#ffd23a'); RN.save(); } }]) }); });
    G.button(c, 'Close', 460, 274, 96, 24, '#5a4a6a', () => (G.popup = null), { size: 11 });
  } };
};
G.armyPopup = () => { G.popup = { draw(c, t) {
  G.panel(c, 20, 16, 600, 328, '#211826'); G.hit(20, 16, 600, 328, { click: () => {} });
  G.txt(c, 'Your Warband', 36, 34, '#fff', 15, 'left', true, true);
  G.txt(c, `Team size ${RN.teamMax()} · Units ${RN.s.hand.length}/10 · Spells ${RN.s.spells.length}/${RN.spellMax()}`, 210, 34, '#b8d0ff', 11);
  [...RN.s.hand, ...RN.s.spells].forEach((cd, i) => { const x = 36 + (i % 9) * 62, y = 52 + ((i / 9) | 0) * 92; G.drawCard(c, cd, x, y, 58, 84, { time: t }); G.hit(x, y, 58, 84, { info: cd }); });
  G.txt(c, 'Relics', 36, 252, '#ffc531', 11); RN.s.relics.forEach((r, i) => { const x = 36 + i * 24; c.drawImage(G.icons[G.RELICS[r].icon], x, 262, 20, 20); G.hit(x, 262, 20, 20, { info: { relic: r } }); });
  G.txt(c, 'Gems', 300, 252, '#cfc6d8', 11); RN.s.gems.forEach((g, i) => { const x = 300 + i * 22; c.drawImage(G.gemIcon[g], x, 262, 18, 18); G.hit(x, 262, 18, 18, { click: () => G.gemPicker(i) }); });
  G.button(c, 'Close', 510, 306, 96, 26, '#5a4a6a', () => (G.popup = null), { size: 11 });
} }; };

// ---------- title (a live skirmish plays behind the logo) ----------
G.TitleScene = () => {
  G.setMusic('town1');
  const mk = () => G.Battle({ biome: 0, seed: (Math.random() * 1e6) | 0,
    allies: [{ card: { id: 'farmhands', tier: 2, uid: 'a' }, x: 200, y: 120 }, { card: { id: 'militia_archers', tier: 1, uid: 'b' }, x: 100, y: 180 }, { card: { id: 'pyromancer', tier: 1, uid: 'c' }, x: 60, y: 110 }],
    enemies: [{ card: { id: 'goblin_stabbers', tier: 2, uid: 'd' }, x: 440, y: 130 }, { card: { id: 'orc_grunts', tier: 1, uid: 'e' }, x: 460, y: 200 }, { card: { id: 'goblin_sneaks', tier: 1, uid: 'f' }, x: 520, y: 90 }] });
  let B = mk(); B.start();
  return {
    update(dt) { G.Sfx.quiet = true; B.update(dt); G.Sfx.quiet = false; if (B.over && B.endT < -1.5) { B = mk(); B.start(); } },
    draw(c, t) {
      c.save(); c.translate(0, 44); G.drawBattle(c, B, t); c.restore();
      c.fillStyle = 'rgba(10,6,14,0.5)'; c.fillRect(0, 0, G.W, G.H);
      const y = 88 + Math.sin(t * 1.5) * 3;
      G.txt(c, 'WARCAMP', G.W / 2 + 3, y + 4, '#140c10', 62, 'center', false, true);
      G.txt(c, 'WARCAMP', G.W / 2, y, '#ffd23a', 62, 'center', true, true);
      G.txt(c, 'Claim the land, card by card', G.W / 2, y + 44, '#f0e4c8', 14, 'center');
      const has = RN.hasSave();
      G.button(c, 'New Run', G.W / 2 - 80, 186, 160, 34, '#c0402a', () => { RN.fresh(); RN.clear(); G.go(G.PackScene('unit', RN.starterPack(), { free: true, title: 'Free Starter Pack', after: () => G.go(G.BattleScene('tutorial')) })); }, { size: 15 });
      if (has) G.button(c, 'Continue', G.W / 2 - 80, 230, 160, 30, '#3d6bff', () => { RN.load(); G.resume(); }, { size: 13 });
      const fy = has ? 272 : 232;
      if (G.installPrompt) {
        G.button(c, 'Fullscreen', G.W / 2 - 125, fy, 120, 24, '#5a4a6a', G.toggleFullscreen, { size: 11 });
        G.button(c, 'Install app', G.W / 2 + 5, fy, 120, 24, '#3d8b4a', () => { const p = G.installPrompt; G.installPrompt = null; try { p.prompt(); } catch (e) {} }, { size: 11 });
      } else if (!G.standalone) G.button(c, G.isFullscreen() ? 'Exit fullscreen' : 'Fullscreen', G.W / 2 - 60, fy, 120, 24, '#5a4a6a', G.toggleFullscreen, { size: 11 });
      G.txt(c, 'Working title · prototype v0.4', G.W / 2, G.H - 12, '#a098b0', 10, 'center');
    },
  };
};
G.resume = () => { const s = RN.s; if (s.resumeShop && s.shop) G.go(G.ShopScene()); else G.go(G.MapScene()); };

// ---------- booster pack opening ----------
G.PackScene = (kind, cards, o = {}) => {
  G.townMusic();
  let phase = 'pack', pt = 0, sel = -1, done = false, packTorn = false;
  const n = cards.length, cw = 92, ch = 128, gap = 12, x0 = (G.W - (n * cw + (n - 1) * gap)) / 2;
  const col = kind === 'spell' ? '#3d6bff' : '#c0402a';
  const finish = () => { if (done) return; done = true; (o.after || (() => G.go(G.ShopScene())))(); };
  const take = (cd) => {
    const r = RN.addCard(cd);
    if (!r.ok) { G.toast(r.msg, '#ff7a7a'); G.Sfx.play('deny'); return; }
    if (r.merged) { G.Sfx.play('tierup'); G.toast(`${G.cardDef(r.merged).name} evolved to Tier ${r.merged.tier}!`, '#ffd23a'); } else G.Sfx.play('buy');
    RN.save(); finish();
  };
  return {
    update(dt) { pt += dt; if (phase === 'pack' && pt > 0.9) { phase = 'reveal'; pt = 0; G.Sfx.play('pack'); } },
    draw(c, t) {
      const gr = c.createRadialGradient(G.W / 2, 150, 10, G.W / 2, 150, 380); gr.addColorStop(0, '#3a2a4a'); gr.addColorStop(1, '#120a16'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
      for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(255,220,150,0.25)'; const yy = (i * 53 - t * 14 * (1 + i % 3)) % G.H; c.fillRect((i * 97 + t * 10) % G.W, yy < 0 ? yy + G.H : yy, 1, 1); }
      G.txt(c, o.title || (kind === 'spell' ? 'Magic Standard Pack' : 'Creature Standard Pack'), G.W / 2, 22, '#fff', 17, 'center', true, true);
      G.txt(c, 'Choose 1 card', G.W / 2, 42, '#d8cce0', 12, 'center');
      if (phase === 'pack') {
        const sh = Math.sin(pt * 40) * pt * 4, tear = Math.max(0, (pt - 0.55) / 0.35);
        if (tear > 0 && !packTorn) { packTorn = true; G.Sfx.play('packTear'); }
        if (G.drawPack) G.drawPack(c, kind, G.W / 2 - 58 + sh, 62 - pt * 6, 116, 164, t, { tear, hover: true });
        else G.drawCardBack(c, G.W / 2 - 55 + sh, 70 - pt * 6, 110, 154, col, kind === 'spell' ? 'MAGIC' : 'CREATURE');
        G.hit(0, 0, G.W, G.H, { click: () => { pt = 0.9; } });
        return;
      }
      cards.forEach((cd, i) => {
        const k = G.ease((pt - i * 0.12) * 3), fx = G.W / 2 - cw / 2 + (x0 + i * (cw + gap) - (G.W / 2 - cw / 2)) * k;
        const y = 58 + (1 - k) * 40 - (sel === i ? 8 : 0) + Math.sin(t * 2 + i) * 1.5;
        const flip = Math.min(1, Math.max(0, (pt - i * 0.12 - 0.25) * 4));
        if (flip > 0 && flip < 1 && !cd._s) { cd._s = 1; G.Sfx.play('cardPlace', { i }); }
        const sx = Math.abs(Math.cos(flip * Math.PI)), front = flip > 0.5;
        c.save(); c.translate(fx + cw / 2, y); c.scale(Math.max(0.05, sx), 1);
        if (!front || flip < 1) { if (front) G.drawCard(c, cd, -cw / 2, 0, cw, ch, { time: t, sel: sel === i }); else G.drawCardBack(c, -cw / 2, 0, cw, ch, col); }
        c.restore();
        if (front && flip >= 1) G.drawCardFx(c, cd, fx, y, cw, ch, { time: t, sel: sel === i, liftPx: 9 });
        if (front) {
          if (RN.canAdd(cd) === 'merge') G.txt(c, 'EVOLVES!', fx + cw / 2, y + ch + 10, '#ffd23a', 11, 'center', true, true);
          if (G.RAR[G.cardDef(cd).rarity].idx >= 3 && flip >= 1) { c.strokeStyle = G.RAR[G.cardDef(cd).rarity].color; c.globalAlpha = 0.4 + Math.sin(t * 5) * 0.3; c.lineWidth = 2; c.strokeRect(fx - 3, y - 3, cw + 6, ch + 6); c.globalAlpha = 1; }
          G.hit(fx, y, cw, ch, { info: cd, click: () => { sel = i; G.Sfx.play('cardSelect'); } });
        }
      });
      if (sel >= 0) {
        const cd = cards[sel], def = G.cardDef(cd), ev = G.evolveTarget(cd);
        const line = ev ? `Evolves your ${def.name} to Tier ${(ev.tier || 1) + 1}. Hover or hold the card to preview it.` : def.ability ? `${def.ability.name}: ${def.ability.desc}` : def.desc || '';
        G.wrap(c, line, G.W / 2, 208, 560, 11, ev ? '#ffd23a' : '#d8ecff', 1.2, 'center');
        G.button(c, 'Take', G.W / 2 - 55, 236, 110, 28, '#3d8b4a', () => take(cd), { size: 13 });
      } else G.txt(c, 'Tap a card to choose it · hover or press-and-hold for details', G.W / 2, 220, '#a098b0', 11, 'center');
      if (!o.free) G.button(c, 'Skip', G.W / 2 + 65, 236, 100, 28, '#7a4a3a', finish, { size: 12 });
      G.drawHandStrip(c, t, 282, { onCard: () => {} });
    },
  };
};

// ---------- map: choose your path left → right ----------
G.MapScene = () => {
  RN.s.resumeShop = false; RN.save(); G.townMusic();
  const B = G.BIOMES[RN.s.stage], nodes = RN.s.map.nodes, next = new Set(RN.nextNodes().map((n) => n.id));
  const MX = 12, MY = 30, MW = G.W - 24, MH = 248;
  const pos = (n) => [MX + 38 + n.col * ((MW - 76) / 7), MY + 22 + n.y * (MH - 44)];
  const ICON = { camp: 'tent', battle: 'sword', elite: 'castle', event: 'question', tame: 'paw', shop: 'shop', special: 'shop', boss: 'skull' };
  const NAME = { camp: 'Camp', battle: 'Battle', elite: 'Fortress', event: 'Treasure', tame: 'Wild Beast', shop: 'Merchant', special: 'Merchant', boss: 'BOSS' };
  const enter = (n) => {
    RN.s.node = n.id; RN.s.visited.push(n.id); RN.save(); G.Sfx.play('place');
    if (n.type === 'battle' || n.type === 'elite' || n.type === 'boss' || n.type === 'tame') G.go(G.BattleScene(n.type, n.col));
    else if (n.type === 'shop' || n.type === 'special') { RN.newShop(true); RN.s.afterShop = 'map'; G.go(G.ShopScene()); }
    else G.go(G.EventScene());
  };
  return {
    draw(c, t) {
      c.fillStyle = B.sky; c.fillRect(0, 0, G.W, G.H);
      G.drawWorldMap(c, MX, MY, MW, MH, RN.s.stage, t);
      G.txt(c, `Stage ${B.stage} · ${B.name}`, 14, 15, '#fff', 15, 'left', true, true);
      G.drawMoney(c, 430, 15, 13);
      G.txt(c, `Team ${RN.teamMax()}`, 540, 15, '#b8d0ff', 13);
      for (const [a, b] of RN.s.map.edges) {
        const na = nodes.find((n) => n.id === a), nb = nodes.find((n) => n.id === b), [x1, y1] = pos(na), [x2, y2] = pos(nb);
        const walked = RN.s.visited.includes(a) && RN.s.visited.includes(b), live = a === RN.s.node;
        const d = Math.hypot(x2 - x1, y2 - y1);
        for (let s = 12; s < d - 12; s += 6) { const px = (x1 + (x2 - x1) * s / d) | 0, py = (y1 + (y2 - y1) * s / d) | 0;
          c.fillStyle = 'rgba(255,240,210,0.5)'; c.fillRect(px - 1, py - 1, 4, 4);
          c.fillStyle = walked ? '#9a1e12' : live ? '#3a2010' : 'rgba(60,40,20,0.75)'; c.fillRect(px, py, 2, 2); }
      }
      for (const n of nodes) {
        const [x, y] = pos(n), cur = n.id === RN.s.node, can = next.has(n.id), vis = RN.s.visited.includes(n.id);
        const r = n.type === 'boss' ? 19 : 14, pul = can ? 1 + Math.sin(t * 5) * 0.1 : 1;
        c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(x + 2, y + r * 0.8, r, r * 0.4, 0, 0, 7); c.fill();
        c.fillStyle = '#140c10'; c.beginPath(); c.arc(x, y, r * pul + 2, 0, 7); c.fill();
        c.fillStyle = cur ? '#ffd23a' : can ? '#fff4dc' : vis ? '#8a7a60' : '#d2bc90'; c.beginPath(); c.arc(x, y, r * pul, 0, 7); c.fill();
        if (can) { c.strokeStyle = '#ffd23a'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * pul + 4, 0, 7); c.stroke(); }
        const s = n.type === 'boss' ? 26 : 18; c.globalAlpha = can || cur ? 1 : 0.65; c.drawImage(G.icons[ICON[n.type]], x - s / 2, y - s / 2, s, s); c.globalAlpha = 1;
        if (can) { G.txt(c, NAME[n.type], x, y + r + 11, '#fff', 11, 'center'); G.hit(x - r - 6, y - r - 6, r * 2 + 12, r * 2 + 22, { click: () => enter(n) }); }
      }
      G.button(c, 'Warband', 12, 290, 96, 26, '#5a4a6a', G.armyPopup, { size: 12 });
      G.txt(c, `Units ${RN.s.hand.length}/10 · Spells ${RN.s.spells.length}/${RN.spellMax()} · Gems ${RN.s.gems.length}`, 120, 298, '#e0d8ea', 11);
      RN.s.relics.forEach((r, i) => { const x = 120 + i * 22; c.drawImage(G.icons[G.RELICS[r].icon], x, 312, 18, 18); G.hit(x, 312, 18, 18, { info: { relic: r } }); });
      G.txt(c, 'Pick a glowing node to march on', G.W / 2 + 120, 324, '#a098b0', 10, 'center');
    },
  };
};

// ---------- treasure event ----------
G.EventScene = () => {
  G.townMusic();
  const ev = RN.rollEvent(); let open = false, ot = 0, pick = null;
  const back = () => G.go(G.MapScene());
  return {
    update(dt) { if (open) ot += dt; },
    draw(c, t) {
      const B = G.BIOMES[RN.s.stage]; c.fillStyle = B.sky; c.fillRect(0, 0, G.W, G.H);
      const gr = c.createRadialGradient(G.W / 2, 150, 5, G.W / 2, 150, 260); gr.addColorStop(0, 'rgba(255,210,120,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
      G.txt(c, 'Abandoned Supply Cache', G.W / 2, 26, '#fff', 18, 'center', true, true);
      const sh = !open ? Math.sin(t * 8) * 1.5 : 0, s = 6;
      c.drawImage(G.icons.chest, G.W / 2 - 8 * s + sh, 56 - (open ? Math.min(10, ot * 40) : 0), 16 * s, 16 * s);
      if (!open) { G.txt(c, 'Tap to open', G.W / 2, 172, '#ffd23a', 14, 'center'); G.hit(G.W / 2 - 60, 50, 120, 120, { click: () => { open = true; G.Sfx.play('pack'); if (ev.type === 'gold') { RN.s.money += ev.amount; G.Sfx.play('coin'); } if (ev.type === 'gem') { RN.s.gems.push(ev.rarity); G.Sfx.play('gem'); } if (ev.extraGold) { RN.s.money += ev.extraGold; G.Sfx.play('cashTotal'); } RN.save(); } }); return; }
      if (ev.extraGold && ev.type !== 'gold') G.txt(c, `Treasure Map: +$${ev.extraGold}`, G.W / 2, 146, '#ffd23a', 12, 'center');
      if (ev.type === 'gold') { G.txt(c, `+$${ev.amount} gold`, G.W / 2, 180, '#ffd23a', 20, 'center', true, true); G.button(c, 'Onward', G.W / 2 - 60, 216, 120, 28, '#3d8b4a', back, { size: 13 }); }
      if (ev.type === 'gem') { c.drawImage(G.gemIcon[ev.rarity], G.W / 2 - 18, 158, 36, 36); G.txt(c, `${G.RAR[ev.rarity].name} Gemstone`, G.W / 2, 208, G.RAR[ev.rarity].color, 15, 'center', true, true); G.txt(c, 'Evolves one unit of that rarity a tier. Tap it in your hand to use.', G.W / 2, 228, '#e0d8ea', 11, 'center'); G.button(c, 'Onward', G.W / 2 - 60, 246, 120, 28, '#3d8b4a', back, { size: 13 }); }
      if (ev.type === 'scroll' || ev.type === 'card') {
        const opts = ev.type === 'scroll' ? ev.options : [ev.card];
        G.txt(c, ev.type === 'scroll' ? 'Ancient scrolls: learn one spell' : 'A lone mercenary offers to join', G.W / 2, 168, '#e0d8ea', 12, 'center');
        opts.forEach((cd, i) => { const x = G.W / 2 - (opts.length * 80) / 2 + i * 80 + 4, y = 182; G.drawCardFx(c, cd, x, y, 72, 100, { time: t, sel: pick === cd });
          G.hit(x, y, 72, 100, { info: cd, click: () => { pick = cd; G.Sfx.play('cardSelect'); } }); });
        if (pick) G.button(c, 'Take', G.W / 2 - 55, 300, 110, 26, '#3d8b4a', () => { const r = RN.addCard(pick); if (!r.ok) { G.toast(r.msg, '#ff7a7a'); return; } G.Sfx.play(r.merged ? 'tierup' : 'buy'); RN.save(); back(); }, { size: 13 });
        G.button(c, 'Leave it', G.W - 132, 300, 110, 26, '#7a4a3a', back, { size: 12 });
      }
    },
  };
};

// ---------- stage clear / game over ----------
G.StageClearScene = () => {
  const old = RN.teamMax(), last = RN.s.stage >= G.BIOMES.length - 1;
  G.setMusic(last ? 'town1' : 'town' + G.world());
  return { draw(c, t) {
    c.fillStyle = '#120a16'; c.fillRect(0, 0, G.W, G.H);
    for (let i = 0; i < 40; i++) { c.fillStyle = ['#ffd23a', '#ff6a3a', '#3d8bff', '#4cc05a'][i % 4]; c.fillRect((i * 83 + t * 30 * (1 + i % 3)) % G.W, (i * 47 + t * 60 * (1 + i % 2)) % G.H, 3, 3); }
    if (last) { G.txt(c, 'VICTORY!', G.W / 2, 110, '#ffd23a', 44, 'center', true, true); G.txt(c, 'The Demon Lord falls. The land is yours.', G.W / 2, 154, '#fff', 14, 'center');
      G.button(c, 'New Run', G.W / 2 - 70, 200, 140, 32, '#c0402a', () => { RN.clear(); G.go(G.TitleScene()); }, { size: 14 }); return; }
    const nb = G.BIOMES[RN.s.stage + 1];
    G.txt(c, `Stage ${G.BIOMES[RN.s.stage].stage} conquered!`, G.W / 2, 96, '#ffd23a', 28, 'center', true, true);
    G.txt(c, `Team size ${old} → ${old + G.teamSizeForStage(RN.s.stage + 1) - G.teamSizeForStage(RN.s.stage)}`, G.W / 2, 140, '#b8d0ff', 15, 'center');
    G.txt(c, `Next: ${nb.stage} · ${nb.name}`, G.W / 2, 166, '#fff', 14, 'center');
    G.button(c, 'March on', G.W / 2 - 70, 200, 140, 32, '#3d8b4a', () => { RN.s.stage++; RN.genMap(); RN.newShop(false); RN.s.afterShop = 'map'; RN.save(); G.go(G.ShopScene()); }, { size: 14 });
  } };
};
G.GameOverScene = (why) => { G.setMusic('town' + G.world()); return { draw(c, t) {
  c.fillStyle = '#16080a'; c.fillRect(0, 0, G.W, G.H);
  G.txt(c, 'YOUR CAMP HAS FALLEN', G.W / 2, 110, '#ff4a4a', 28, 'center', true, true);
  G.txt(c, why || '', G.W / 2, 148, '#e8d0d0', 13, 'center');
  G.txt(c, `Reached ${G.BIOMES[RN.s.stage].stage} · ${RN.s.stats.wins} battles won`, G.W / 2, 172, '#fff', 13, 'center');
  G.button(c, 'Try again', G.W / 2 - 70, 210, 140, 32, '#c0402a', () => { RN.clear(); G.go(G.TitleScene()); }, { size: 14 });
} }; };

// ---------- corner toggles: fullscreen, music, sound effects ----------
function drawToggles(c) {
  const y = G.H - 13, items = [
    ['fs', G.W - 60, G.isFullscreen(), G.toggleFullscreen],
    ['music', G.W - 40, !(G.Music && G.Music.muted), () => G.Music && G.Music.toggle()],
    ['sfx', G.W - 20, !G.Sfx.muted, () => G.Sfx.toggle()],
  ];
  for (const [k, x, on, fn] of items) {
    const hov = G.over(x - 3, y - 3, 18, 18);
    c.fillStyle = 'rgba(10,6,12,0.6)'; c.fillRect(x - 3, y - 3, 18, 18);
    c.fillStyle = hov ? '#ffd23a' : on || k === 'fs' ? '#e0d8ea' : '#7a7088';
    if (k === 'fs') { const p = on ? 2 : 0; for (const [ax, ay, dx, dy] of [[x, y, 1, 1], [x + 11, y, -1, 1], [x, y + 11, 1, -1], [x + 11, y + 11, -1, -1]]) { const ox = ax + dx * p, oy = ay + dy * p; c.fillRect(dx > 0 ? ox : ox - 3, oy, 4, 1); c.fillRect(ox, dy > 0 ? oy : oy - 3, 1, 4); } }
    if (k === 'music') { c.fillRect(x + 3, y + 8, 4, 4); c.fillRect(x + 6, y + 1, 1, 9); c.fillRect(x + 6, y + 1, 5, 2); c.fillRect(x + 10, y + 1, 1, 3); }
    if (k === 'sfx') { c.fillRect(x + 1, y + 4, 3, 4); c.beginPath(); c.moveTo(x + 4, y + 4); c.lineTo(x + 8, y + 1); c.lineTo(x + 8, y + 11); c.lineTo(x + 4, y + 8); c.fill(); if (on) { c.fillRect(x + 10, y + 4, 1, 4); c.fillRect(x + 12, y + 2, 1, 8); } }
    if (!on && k !== 'fs') { c.strokeStyle = '#ff5a5a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y + 12); c.lineTo(x + 12, y); c.stroke(); }
    G.hit(x - 4, y - 4, 20, 20, { click: fn });
  }
}

// ---------- main loop ----------
G.boot = () => {
  const cv = document.getElementById('game');
  G.initScreen(cv); G.initInput(cv); G.makeIcons();
  const snap = window.claude && window.claude.hot; if (snap && snap.snapshot) snap.snapshot(() => RN.s || {});
  G.scene = G.TitleScene();
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; G.time += dt; G.dt = dt;
    const c = G.ctx; c.setTransform(G.S, 0, 0, G.S, 0, 0); c.imageSmoothingEnabled = false;
    G.input.hits = [];
    if (G.moneyShown != null && RN.s) { G.moneyShown += (RN.s.money - G.moneyShown) * Math.min(1, dt * 8); if (Math.abs(G.moneyShown - RN.s.money) < 0.5) G.moneyShown = RN.s.money; }
    else if (RN.s) G.moneyShown = RN.s.money;
    if (G.scene.update) G.scene.update(dt);
    G.scene.draw(c, G.time);
    if (G.popup) drawPopup(c, G.time);
    updateTip(dt); drawTip(c, G.time);
    G.toasts = (G.toasts || []).filter((o) => (o.t -= dt) > 0);
    G.toasts.forEach((o, i) => { c.globalAlpha = Math.min(1, o.t * 3); G.txt(c, o.s, G.W / 2, 64 + i * 20 - (2 - o.t) * 6, o.col, 14, 'center'); c.globalAlpha = 1; });
    drawToggles(c);
    if (G.fade) { G.fade.t -= dt; const a = G.fade.t > 0 ? 1 - G.fade.t / 0.25 : 0; if (G.fade.t <= 0 && G.fade.next) { G.scene = G.fade.next; G.popup = null; G.fade = { t: -0.0001, out: 0.25 }; }
      if (G.fade.out != null) { G.fade.out -= dt; c.fillStyle = `rgba(8,4,10,${Math.max(0, G.fade.out / 0.25)})`; c.fillRect(0, 0, G.W, G.H); if (G.fade.out <= 0) G.fade = null; }
      else { c.fillStyle = `rgba(8,4,10,${a})`; c.fillRect(0, 0, G.W, G.H); } }
    if (G.portrait) { c.fillStyle = 'rgba(8,4,10,0.92)'; c.fillRect(0, 0, G.W, G.H); G.txt(c, 'Rotate your device to landscape', G.W / 2, G.H / 2, '#ffd23a', 22, 'center', true, true); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};
