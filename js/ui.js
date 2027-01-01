// ===== WARCAMP — main loop, popups, title, packs, map, events =====
const RN = G.Run;
G.time = 0;
G.go = (scene) => { G.fade = { t: 0.25, next: scene }; };
// a scene that takes a while to set up (a battlefield): it is built once the screen is black, not under the finger. mark: where the run stands meanwhile (js/resume.js)
// (where the last one took long, G.fightMs, kept for the next visit, the campfire is lit before the work begins)
G.later = (make, mark, loading) => ({ later: make, mark: () => mark || null, loading }); G.fight = (kind, col) => G.later(() => G.BattleScene(kind, col), { k: 'fight', kind, col }, 'The armies take the field');
G.sluggish = () => { const t = performance.now(); let x = 0; for (let i = 0; i < 3e6; i++) x += Math.sqrt(i); return performance.now() - t > 16 && x > 0; }; // (the very first fight on a device: a few ms of sums tell a slow one)
G.fightMs = (() => { let v = null; try { v = localStorage.getItem('warcamp_fight_ms'); } catch (e) { /* not kept */ } return v == null ? null : +v || 0; })();
// the campfire with a bar under it, while something is got ready: k 0..1, centred on (x, y)
G.loadView = (c, x, y, k, t, words, size = 76) => {
  if (G.Emblem) G.Emblem.draw(c, x, y - size * 0.32, size, t); const w = Math.round(size * 1.7), h = 6, X = Math.round(x - w / 2), Y = Math.round(y + size * 0.3), f = Math.round((w - 2) * Math.max(0, Math.min(1, k)));
  c.fillStyle = '#140c10'; c.fillRect(X - 2, Y - 2, w + 4, h + 4); c.fillStyle = '#7a5214'; c.fillRect(X - 1, Y - 1, w + 2, h + 2); c.fillStyle = '#1e1216'; c.fillRect(X, Y, w, h);
  if (f > 0) { c.fillStyle = '#c8461a'; c.fillRect(X + 1, Y + 1, f, h - 2); c.fillStyle = '#ff9a30'; c.fillRect(X + 1, Y + 1, f, 2); c.fillStyle = '#fff0a8'; c.fillRect(X + Math.max(1, f), Y + 1, 1, h - 2); }
  if (words) G.txt(c, words, x, Y + h + 11, '#e8c98a', 11, 'center', true); };
// the back of a card, by the pack it comes out of (creatures red, magic blue, relics gold), painted once for each size: its canvas, with 4 px of air round it. The same for a pack being opened and for Snik's shelf (user, 25 Dec)
G.PACK_COL = { relic: '#c8901c', spell: '#3d6bff', unit: '#c0402a' };
G.backPic = (() => { const M = new Map(); if (G.Mem) G.Mem.add(() => M.clear()); return (kind, w, h) => { const k = G.S || 1, key = `${kind}|${w}|${h}|${k}|${G.CARD_FRAME}`; let cv = M.get(key); if (cv) return cv; cv = document.createElement('canvas'); cv.width = Math.ceil((w + 8) * k); cv.height = Math.ceil((h + 8) * k); const g = cv.getContext('2d'); g.scale(k, k); G.drawCardBack(g, 4, 4, w, h, G.PACK_COL[kind] || G.PACK_COL.unit); if (M.size > 8) M.clear(); M.set(key, cv); return cv; }; })();
G.toast = (s, col = '#fff') => { G.toasts = (G.toasts || []).concat([{ s, col, t: 2 }]); };
G.world = () => Math.min(3, Math.floor(((RN.s && RN.s.stage) || 0) / 3) + 1);
G.setMusic = (name) => { try { G.Music && G.Music.setTrack(name); } catch (e) {} };
G.townMusic = () => G.setMusic('town' + G.world());

// ---------- evolution preview: what the next copy (or a gem) does to a card ----------
// Shown only where it can happen: for a card on offer (a shop, a pack, a find) that would merge into one you hold, and for a card you
// hold while a gem that fits it is picked up. Never for units on a battlefield, a den's beast, or a card in a book (noEvolve scenes)
G.evolveTarget = (card, allowOwned) => {
  if (!RN.s || card.enemy) return null;
  if (!allowOwned) { if (card.live || card.noEv || RN.took(card) || G.overlay || (G.scene && G.scene.noEvolve)) return null; allowOwned = !!(G.gemSel && RN.s.gems[G.gemSel.gi] === G.gemSel.rar && G.gemFits(G.gemSel.rar, card)); }
  if (card.kind === 'spell') { // spells evolve too: a copy of a spell you hold takes it up a tier
    if (!G.SPELLS[card.id]) return null;
    if (RN.s.spells.includes(card)) return allowOwned && (card.tier || 1) < G.topTier(card) ? card : null;
    return RN.s.spells.find((c) => c.id === card.id && (c.tier || 1) < G.topTier(card)) || null;
  }
  if (card.kind !== 'unit') return null;
  const def = G.UNITS[card.id]; if (!def || def.rarity === 'mythic') return null;
  if (RN.s.hand.includes(card)) return allowOwned && (card.tier || 1) < G.topTier(card) ? card : null;
  return RN.s.hand.find((c) => c.id === card.id && (c.tier || 1) < G.topTier(card)) || null;
};
G.drawEvolve = (c, owned, x, y, w, t) => {
  if (owned.kind === 'spell') { const sp = G.SPELLS[owned.id], t0 = owned.tier || 1;
    G.txt(c, `EVOLVES: TIER ${t0} → TIER ${t0 + 1}`, x, y, '#ffd23a', 12, 'left', true, true);
    G.txt(c, `${G.spellLabel(sp, t0)}  →  ${G.spellLabel(sp, t0 + 1)}`, x, y + 17, '#7dff8a', 11);
    return G.wrap(c, G.spellText(sp, t0 + 1), x, y + 33, w, 10, '#d8f0ff'); }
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
  const up = def.ability && (def.ability.gain || def.ability.up || 0)[t1 - 2];
  if (up) { G.txt(c, `${def.ability.name} upgrade`, x, y, '#9ad0ff', 11); y = G.wrap(c, up.replace(/^T\d:\s*/, ''), x, y + 14, w, 10, '#d8f0ff'); }
  return y;
};



// ---------- unit / spell description layout (shared by hover/hold details and the big popup) ----------
// Returns { h, draw(x, y) }: header with name + tier pips, chips, stat cells, ability panel, evolve panel.
function wrapLines(c, text, maxW, size) { c.font = `700 ${size}px ${G.FONT}`; const out = []; let line = ''; for (const wd of G.words(text)) { const t = line ? line + ' ' + wd : wd; if (c.measureText(t).width > maxW && line) { out.push(line); line = wd; } else line = t; } if (line) out.push(line); return out; }
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); }
function chip(c, txt, x, y, col, bg, size = 9) { c.font = `700 ${size}px ${G.FONT}`; const w = Math.ceil(c.measureText(txt).width) + 10; rrect(c, x, y, w, size + 5, 3); c.fillStyle = bg; c.fill(); c.strokeStyle = col; c.lineWidth = 1; c.stroke(); G.txt(c, txt, x + w / 2, y + (size + 5) / 2 + 0.5, col, size, 'center', false); return w; }
function inset(c, x, y, w, h, edge) { rrect(c, x, y, w, h, 4); c.fillStyle = 'rgba(0,0,0,0.32)'; c.fill(); c.strokeStyle = edge; c.lineWidth = 1; c.stroke(); }
// a species or class trait as it stands for your warband (count and level from your hand; level 0 if you have none)
G.traitFor = (key) => { const T = G.TRAITS && G.TRAITS[key]; if (!T) return null;
  const a = (RN && RN.s && RN.s.hand ? G.activeTraits(RN.s.hand) : []).find((t) => t.id === key);
  return a || { id: key, name: T.name, kind: T.kind, count: 0, thresholds: T.thresholds, level: 0, desc: T.levels[0], next: T.thresholds[0], icon: T.icon, color: T.color, val: 0 }; };
// a unit's stats as they stand in the fight right now: its own (tier, traits, relics) with buffs, auras and afflictions on top
G.liveStats = (u, B) => {
  const bs = u.buffs || [], st = u.status || {}, prod = (k) => { let m = 1, s = 0; for (const b of bs) if (b.k === k) { if (b.sp) s += b.v - 1; else m *= b.v; } return m * (1 + s); }, sum = (k) => bs.reduce((m, b) => (b.k === k ? m + b.v : m), 0);
  const slow = u.status && G.statusSlow ? G.statusSlow(u) : 1, eat = st.acid && st.acid.eat ? 1 - st.acid.eat : 1; // (js/battle.js)
  const alive = B && B.units ? B.units.filter((q) => q.alive && q.card === u.card).length : 1;
  const L = { atk: u.atk * prod('atk'), armor: Math.max(0, u.armor + sum('armor')) * eat, maxhp: u.maxhp, aspd: prod('aspd') * (u.aspdMul || 1) * slow, spd: prod('spd') * slow, alive };
  if (B && !B.started && !B.over) { // before the fight: what the coming battle adds the moment it begins (a blessing or curse from the road; the aura of the Support it stands beside)
    const nb = u.team === 0 && B.boon; if (nb) { if (nb.atkMul) L.atk *= nb.atkMul; if (nb.armorAdd) L.armor = Math.max(0, Math.min(90, L.armor + nb.armorAdd)); }
    let o = null; if (!B.dry) for (const a of B.units) if (a.supportAura && a.team === u.team && Math.hypot(a.x - u.x, a.y - u.y) < 70 && (!o || a.supportAura > o.supportAura)) o = a; if (o) { L.aspd *= 1 + o.supportAura; L.armor += o.supportArmor || 0; } }
  return L;
};
// what else its team's bonuses and your relics give it, beyond the numbers in the cells: short lines, only what its own card doesn't have
G.liveExtras = (u, B) => {
  const d = u.def, pc = (v) => `${+(v * 100).toFixed(1)}%`, out = [], K = G.SCALE || 1, pre = B && !B.started && !B.over, nb = pre && u.team === 0 && B.boon;
  if (u.critC) out.push(`Critical hits ${pc(u.critC)}`); if (u.backMul > 3) out.push(`Backstab ×${u.backMul}`); if (u.dodge && !d.dodge) out.push(`Dodge ${pc(u.dodge)}`);
  if ((u.ls || 0) > (d.lifesteal || 0) + 0.001) out.push(`Lifesteal ${pc(u.ls)}`); if ((u.regen || 0) > (d.regen || 0) + 0.0001) out.push(`Heals ${pc(u.regen)} HP/s`);
  if (u.dmgRed) out.push(`Takes ${pc(u.dmgRed)} less damage`); { const im = G.immunities ? G.immunities(u) : [], left = im.length ? G.immuneLeft(u) : 0; if (im.length) out.push(left > 0 ? `Immune to ${im.length > 1 ? im.slice(0, -1).join(', ') + ' and ' + im[im.length - 1] : im[0]}${pre ? `, up to ${pc(G.IMMUNE.share)} of its max HP` : `: ${Math.max(1, Math.round(left * 100))}% of it left`}` : `Its immunity to ${im.join(', ')} is broken`); } if (u.stunImm && pre) out.push("Can't be stunned");
  { const ap = (u.ap || 1) / (u.def && u.def.pow || 1); if (ap > 1.01) out.push(`Ability power +${pc(ap - 1)}`); } if (pre && u.manaMax && u.mana > 0.5) out.push(`Starts with ${Math.round(100 * Math.min(1, u.mana / u.manaMax))}% mana`);
  if (u.bloodrage) out.push(`+${pc(u.bloodrage)} damage below ${Math.round((u.rageAt || 0.5) * 100)}% HP`); if (u.undeadRise && !u.risen) out.push(`Rises once at ${pc(u.undeadRise)} HP`);
  if (u.burnHit) out.push(`Hits burn for ${u.burnHit}s`); if (u.vsBurn) out.push(`+${pc(u.vsBurn)} damage to the burning`); if (u.manaDrain) out.push(`Hits drain ${u.manaDrain} mana`); if (u.quake) out.push('Blows shake the ground'); if (u.solo) out.push(`+${pc(u.solo)} damage to an enemy that stands alone`);
  if (u.rangerK) out.push(`Up to +${pc(u.rangerK)} damage from afar`); if (u.farPierce) out.push('Shots from afar ignore half the armor'); if (u.shot4 != null) out.push('Every fourth shot is a critical hit'); if (u.holdFast) out.push(`Below half health ${pc(u.holdFast)} less damage`); if (u.stabOn) out.push('A backstab after every kill'); if (u.auraMana > 1) out.push(`+${pc(u.auraMana - 1)} mana from everything`); { const rg = u.rangeB != null ? u.rangeB : u.range; if (!u.transformed && rg > d.range * K * 1.02) out.push(`Range +${Math.round((rg / (d.range * K) - 1) * 100)}%`); } /* (from relics and bonuses only: the longer arms of a large body, u.reachX, go without saying) */ if (nb && nb.hpFrac) out.push(`Starts at ${Math.round(nb.hpFrac * 100)}% health`);
  return out;
};
// a card's own numbers replaced by what its unit has (G.drawCard's o.st); null for a card that isn't on a field
G.liveFace = (card) => { const u = card && card.live; return u && u.alive !== false ? G.liveStats(u, card.liveB) : null; };
// SHAPESHIFTERS SHOW BOTH THEIR SHAPES (user, 27 Dec: "Add a (+) small button at the bottom left of unit descriptions for shapeshifters that allows you to see their transformed description. Also, when in combat, the description that shows is the one that
// matches the unit's current form (plus button still there to show the other one)"). G.shapeCard(card, other): the card as it is to be described: in the shape it stands in on the field right now, or, other, in the one it does not. G.shapeMate(id): the
// other shape's id, or null. (The Facetaker has none until it has taken a face; then it is whoever it looks like)
// Riders too: in the saddle and on foot (user, 29 Dec: "Riders should have their stats work just like shapeshifters, so they have the plus in the bottom left of their description, and you can see their individual stats upon them getting off their ride")
{ const foot = (d) => !!d && (!!d.fromMount || /dismount/.test(d.passive || '')); G.twoForms = (d) => !!d && (d.cls === 'shapeshifter' || foot(d) || !!(d.transform && foot(G.UNITS[d.transform.into]))); }
G.shapeMate = (id) => { const d = G.UNITS[id]; if (!G.twoForms(d)) return null; if (d.transform) return G.UNITS[d.transform.into] ? d.transform.into : null; for (const k in G.UNITS) { const q = G.UNITS[k]; if (q.transform && q.transform.into === id && G.twoForms(q)) return k; } return null; };
{ const SHAPES = new WeakMap(), pair = (card) => { if (!card || card.kind === 'spell' || !card.id) return null; const d = G.UNITS[card.id]; if (!G.twoForms(d)) return null; const u = card.live, now = u && u.def ? u.def.id : card.id; if (now !== card.id && G.UNITS[now]) return [now, card.id]; const m = G.shapeMate(card.id); return m ? [card.id, m] : null; };
  G.shapes = pair; G.shapeCard = (card, other) => { const p = pair(card); if (!p || (!other && p[0] === card.id)) return card; const id = p[other ? 1 : 0], u = card.live, t = !other && u && u.asT ? u.asT : card.tier || 1; let M = SHAPES.get(card); if (!M) SHAPES.set(card, (M = new Map())); const key = id + (other ? '+' : '-') + t; let q = M.get(key);
    if (!q) M.set(key, (q = Object.assign({}, card, { id, tier: t, noEv: true, live: other ? null : u, liveB: other ? null : card.liveB }))); if (other) { q.live = G.shapeLive(u, id); q.liveB = q.live ? (card.liveB && !card.liveB.started ? card.liveB : ASIDE) : null; } return q; };
  // the shape it does not stand in, with all that its team's bonuses, your relics and whatever lies on it give it there: the numbers js/battle.js doTransform would give it this moment, unhurt (user, 30 Dec: "Ensure that shapeshifts and rider's stat buffs from team comp traits
  // shows when you look at the description throgh the (+)"). Everything else is the unit's own. ASIDE: read as before a fight: no bar of its present health, nothing the fight would still add
  const ASIDE = { started: false, over: false, dry: true, units: [] };
  G.shapeLive = (u, id) => { const d = G.UNITS[id]; if (!u || !u.def || !d || u.alive === false) return null; const t = Math.max(1, Math.min(3, (u.card && u.card.tier) || u.tier || 1)), st = G.tierStats(d, t), m = u.shape0 && u.shape0.id === id ? u.shape0 : u, second = u.def.cls === 'shapeshifter' && u.def.transform && u.def.transform.into === id && !d.fromMount;
    const o = Object.create(u); o.def = d; o.tier = t; o.maxhp = o.hp = st.hp * (m.hpMul || 1); o.atk = st.atk * (m.atkMul0 || 1) * (1 + (second ? u.shiftDmg || 0 : 0)); { const cr = u.crown && G.crowned; if (cr) { o.maxhp = o.hp = cr(u, o.maxhp, 'hp'); o.atk = cr(u, o.atk, 'atk'); } } o.armor = st.armor + (u.armorAdd || 0); o.range = o.rangeB = d.range * G.SCALE; o.aspd = d.aspd; o.manaMax = d.ability ? d.ability.mana : 0; o.mana = 0; o.resist = d.resist || u.resist;
    o.ls = Math.max(u.ls || 0, d.lifesteal || 0); o.regen = Math.max(u.regen || 0, d.regen || 0); o.transformed = true; return o; };
  // the button itself: a small round plus, its middle at (x, y)
  G.shapeButton = (c, x, y, r = 8) => { const I = G.input, hot = (I.ptype === 'mouse' || !I.ptype) && Math.hypot(I.x - x, I.y - y) < r + 3; c.beginPath(); c.arc(x, y, r + 1.2, 0, 7); c.fillStyle = '#100a0e'; c.fill(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = hot ? '#7a5ab0' : '#54407c'; c.fill(); c.strokeStyle = '#ffd23a'; c.lineWidth = 1.1; c.beginPath(); c.arc(x, y, r - 0.6, 0, 7); c.stroke();
    const a = r * 0.52, b = r * 0.17; c.fillStyle = '#fff4d8'; c.fillRect(x - a, y - b, a * 2, b * 2); c.fillRect(x - b, y - a, b * 2, a * 2); }; }
// a unit's special rules, one sentence each (G.unitInfo lists them under its tags)
const ST_NAME = { poison: 'poison', burn: 'burn', frost: 'chill', bleed: 'bleed', stun: 'stun', acid: 'corrode', slow: 'slow' };
G.unitRules = (def) => {
  const out = [];
  if (def.infect) out.push(`Infection: enemies it kills rise as zombies on your side (${def.infectK ? '75% of their health and attack' : '40% health, half attack'}) and infect in turn. Undead, constructs and angels can\'t be raised.`);
  if (def.onHit && def.onHit.status && ST_NAME[def.onHit.status]) { const h = def.onHit, ch = h.chance == null ? 1 : h.chance;
    out.push(`${ch >= 1 ? 'Every' : Math.round(ch * 100) + '% of its'} hit${ch >= 1 ? '' : 's'} ${ST_NAME[h.status] === 'stun' ? 'stun' : ST_NAME[h.status]}${ch >= 1 ? 's' : ''} the target${h.dur ? ' for ' + h.dur + 's' : ''}.`); }
  if (def.passiveDesc) out.push(def.passiveDesc);
  if (def.druid && !def.hidden) out.push('Friend of beasts: taming never fails if it fought in the den (75% for legendary beasts).');
  return out;
};
G.unitInfo = (c, card, w, o = {}) => {
  const cmds = []; let y = 0; const add = (h, fn) => { const yy = y; cmds.push((x0, y0) => fn(x0, y0 + yy)); y += h; };
  const def = G.cardDef(card), spell = card.kind === 'spell', rar = G.RAR[def.rarity], tier = card.tier || 1, big = !!o.big;
  const S = (n) => (big ? Math.round(n * 1.15) : n), BZ = o.z || G.bodyPx('body', S(10.5)), LB = BZ * 1.2, UZ = o.z2 || G.bodyPx('body', S(9.5)), UB = UZ * 1.2, NZ = Math.min(BZ, G.bodyPx('note', S(9))); // BZ: the size of all it says (js/pixfont.js G.bodyPx), LB: its line; UZ, UB: its rules and upgrades (smaller only where the room runs out: o.fit); NZ: small print
  const name = !spell && G.unitName ? G.unitName(def, tier) : def.name;
  // header: name + tier pips
  add(S(18), (x, yy) => {
    const NW = w - (def.rarity === 'mythic' || tier >= 3 ? 20 : 42); let NZ = S(14); for (c.font = `700 ${NZ}px ${G.FONT_H}`; NZ > S(8) && c.measureText(name).width > NW; c.font = `700 ${NZ}px ${G.FONT_H}`) NZ -= 0.5; /* (a long name keeps clear of the pips) */
    G.txt(c, name, x, yy + S(8), '#fff', NZ, 'left', true, true);
    if (def.rarity === 'mythic' || tier >= 3) G.tierStar(c, x + w - 8, yy + S(8), 6, def.rarity); else for (let i = 0; i < 3; i++) { const px = x + w - 30 + i * 11, py = yy + S(8); c.fillStyle = '#140c10'; c.beginPath(); c.moveTo(px, py - 5); c.lineTo(px + 5, py); c.lineTo(px, py + 5); c.lineTo(px - 5, py); c.fill(); c.fillStyle = i < tier ? '#ffd23a' : '#3a3046'; c.beginPath(); c.moveTo(px, py - 3.5); c.lineTo(px + 3.5, py); c.lineTo(px, py + 3.5); c.lineTo(px - 3.5, py); c.fill(); }
  });
  // chips: rarity, species, class, team size, enemy
  const cls = def.cls ? (G.CLASS_NAMES && G.CLASS_NAMES[def.cls]) || def.cls : '';
  const chips = [[rar.name, rar.color, 'rgba(20,12,20,0.85)']];
  if (spell) { chips.push(['Spell', '#c8a8ff', 'rgba(40,20,60,0.85)']); if (def.element) { const E = (G.ELEMENT_COL || {})[def.element] || ['#ffffff', 'rgba(20,12,20,0.85)']; chips.push([def.element[0].toUpperCase() + def.element.slice(1), E[0], E[1]]); } }
  else { chips.push([def.race, (G.RACES && G.RACES[def.race]) || '#d8cce0', 'rgba(20,12,20,0.85)', def.race]); if (cls) chips.push([cls, '#b8d0ff', 'rgba(14,20,40,0.85)', def.cls]); chips.push([`Team Size ${G.costAt(def, card.tier || 1)}`, '#9ac0ff', 'rgba(14,20,40,0.85)']); }
  if (card.bounty) add(S(24), (x, yy) => G.Bounty.row(c, x, yy + 1, w, card.bounty, UZ, card.id)); // (a den's beast on the map: the price on its head, js/bounty.js)
  if (card.live && card.live.elder) chips.push(['Elder Wyrm', '#ffd23a', 'rgba(60,40,0,0.85)', 'Dragonkind']);
  if (card.enemy) chips.push([card.turncoat ? 'Traitor' : card.boss || card.lead ? 'Enemy leader' : 'Enemy', '#ff8a8a', 'rgba(50,10,10,0.85)']);
  { // chips flow onto a second row when they don't fit (nothing is dropped)
    c.font = `700 ${S(9)}px ${G.FONT}`; const rows = [[]]; let rw = 0;
    const tot = () => chips.reduce((a2, ch) => a2 + Math.ceil(c.measureText(ch[0]).width) + 14, 0), tc = chips.find((ch) => /^Team Size /.test(ch[0]));
    if (tc && tot() > w) { const full = tc[0]; tc[0] = full.replace('Team Size', 'Team Sz'); if (tot() > w) tc[0] = full; } // the short form only when it keeps everything on one row
    for (const ch of chips) { const cw2 = Math.ceil(c.measureText(ch[0]).width) + 10 + 4; if (rw + cw2 > w && rows[rows.length - 1].length) { rows.push([]); rw = 0; } rows[rows.length - 1].push(ch); rw += cw2; }
    // the species and class chips show that trait's team bonuses: hover / press-and-hold, or tap for the full panel
    for (const row of rows) add(S(18), (x, yy) => { let cx = x; for (const [t, col, bg, tk] of row) { const cw3 = chip(c, t, cx, yy + 2, col, bg, S(9));
      if (tk && o.chipHits) { const tr = G.traitFor(tk); if (tr) { const r = { x: cx, y: yy + 2, w: cw3, h: S(9) + 5, info: { trait: tr }, click: () => G.traitPopup(tr) }; if (o.chipRects) o.chipRects.push(r); else G.hit(r.x, r.y, r.w, r.h, { info: r.info, click: r.click }); } }
      cx += cw3 + 4; } });
  }
  // a unit on the field right now (in the fight, or viewing the battlefield after it): its current health
  // (pre: before the fight, on the field or in the box: what it will have when it begins, with your team's bonuses and relics)
  const lu = !spell && card.live, pre = !!lu && !!card.liveB && !card.liveB.started && !card.liveB.over, lv = lu && lu.alive ? G.liveStats(lu, card.liveB) : null;
  if (lu && !pre) { const u = card.live; add(S(17), (x, yy) => { const f = u.alive ? Math.max(0, Math.min(1, u.hp / u.maxhp)) : 0, bh = S(12);
    c.fillStyle = '#140c10'; c.fillRect(x, yy + 3, w, bh); c.fillStyle = f > 0.5 ? '#3fae54' : f > 0.25 ? '#d8a63a' : '#d8443a'; c.fillRect(x + 1, yy + 4, Math.round((w - 2) * f), bh - 2);
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(x + 1, yy + 4, Math.round((w - 2) * f), 1);
    G.txt(c, u.alive ? `On the field · HP ${Math.min(Math.ceil(u.hp), Math.ceil(u.maxhp))} / ${Math.ceil(u.maxhp)}` : 'Fallen', x + w / 2, yy + 3 + bh / 2, '#fff', S(9), 'center', true, true); }); }
  // stat cells
  if (spell) {
    add(S(30), (x, yy) => { inset(c, x, yy + 2, w, S(25), 'rgba(200,170,255,0.35)');
      const v = G.spellLabel ? G.spellLabel(def, tier) : def.kind === 'heal' ? `Heal ${def.power}` : def.kind === 'buff' ? `+${Math.round(def.power * 100)}% ATK` : `${def.power} damage`, rad = G.spellTier ? G.spellTier(def, tier).r : def.radius;
      G.txt(c, v, x + 10, yy + 2 + S(12.5), '#ffe0b0', S(13), 'left', true); if (rad && rad < 200) G.txt(c, def.reachTxt ? def.reachTxt(G.spellTier(def, tier)) : `radius ${Math.round(rad)}`, x + w - 10, yy + 2 + S(12.5), '#b8b0c8', S(10), 'right'); else if (rad >= 200) G.txt(c, 'whole field', x + w - 10, yy + 2 + S(12.5), '#b8b0c8', S(10), 'right'); });
  } else {
    const st = G.tierStats(def, tier);
    const stI = (k) => (G.statSprite ? G.statSprite(k) : G.icons[k]), swd = stI('sword'); // (the very emblems of the card)
    // live: what this unit has right now (traits, relics, buffs and auras, afflictions), next to the card's own number
    const lvc = (base, now, sfx = '') => { const b0 = Math.round(base), n0 = Math.round(now); return n0 === b0 ? [b0 + sfx, null] : [`${b0}→${n0}${sfx}`, n0 > b0 ? '#7dff8a' : '#ff7a6a']; };
    const ca = lv ? lvc(st.atk, lv.atk) : [Math.round(st.atk), null], cr = lv ? (Math.round(lv.armor) === Math.round(st.armor) ? [G.armorLabel(st.armor), null] : [`${Math.round(st.armor)}→${G.armorLabel(lv.armor)}`, lv.armor > st.armor ? '#7dff8a' : '#ff7a6a']) : [G.armorLabel(st.armor), null], chp = lv ? lvc(st.hp, lv.maxhp) : [G.fmtNum ? G.fmtNum(st.hp) : st.hp, null];
    const cells = [[swd, ca[0], 'ATK', ca[1] || '#ffb0a0'], [stI('shield'), cr[0], 'ARMOR', cr[1] || '#b8d0ff'], [stI('heart'), chp[0], lv && !pre ? 'MAX HP' : 'HP', chp[1] || '#ff8a9a'], [null, lv && !pre ? `${lv.alive}/${st.count}` : '×' + st.count, lv && !pre ? 'ALIVE' : 'UNITS', '#e8dcc0']];
    add(S(32), (x, yy) => { inset(c, x, yy + 2, w, S(27), 'rgba(255,255,255,0.12)');
      const icH = (ic) => (!ic ? 0 : ic === swd ? S(16) : S(13)); c.font = `700 ${S(13)}px ${G.FONT}`; const need = cells.map(([ic, v]) => (ic ? icH(ic) * ic.width / ic.height + S(3) : 0) + c.measureText(String(v)).width + S(6)), sum = need.reduce((p, q) => p + q, 0); // four even cells; when a number needs more than its share, each cell is as wide as what is in it
      const cws = Math.max(...need) <= w / 4 ? need.map(() => w / 4) : sum <= w ? need.map((n) => n + (w - sum) / 4) : need.map((n) => n * w / sum); let xc = x;
      cells.forEach(([ic, v, lab, col], i) => { const cw2 = cws[i], cl = xc, cx = cl + cw2 / 2; xc += cw2;
        // the icon always stands to the left of its number, never behind it: both are centred in the cell as one, and a long number ("14→25", "60 (56%)") shrinks until they fit
        const ih = icH(ic), iw = ic ? ih * ic.width / ic.height : 0, gap = ic ? S(3) : 0; let fs = S(13), tw2; do { c.font = `700 ${fs}px ${G.FONT}`; tw2 = c.measureText(String(v)).width; } while (iw + gap + tw2 > cw2 - S(4) && (fs -= 0.5) > S(7.5));
        const x0 = cx - (iw + gap + tw2) / 2; if (ic) c.drawImage(ic, Math.round(x0), Math.round(yy + 2 + S(10) - ih / 2), Math.round(iw), Math.round(ih));
        G.txt(c, String(v), x0 + iw + gap, yy + 2 + S(10), col, fs, 'left', true);
        G.txt(c, lab, cx, yy + 2 + S(22), '#8a8098', S(7.5), 'center', false); if (i) { c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(Math.round(cl), yy + 6, 1, S(19)); } }); });
    if (lv && (Math.abs(lv.aspd - 1) > 0.02 || Math.abs(lv.spd - 1) > 0.02)) add(S(14), (x, yy) => { // attack and move speed, when something has changed them
      const pc = (m) => `${m > 1 ? '+' : '−'}${Math.round(Math.abs(m - 1) * 100)}%`, parts = [];
      if (Math.abs(lv.aspd - 1) > 0.02) parts.push([`Attack speed ${pc(lv.aspd)}`, lv.aspd > 1 ? '#7dff8a' : '#ff7a6a']); if (Math.abs(lv.spd - 1) > 0.02) parts.push([`Move ${pc(lv.spd)}`, lv.spd > 1 ? '#7dff8a' : '#ff7a6a']);
      let cx = x + 2; for (const [t2, col2] of parts) { G.txt(c, t2, cx, yy + S(7), col2, S(9), 'left', true); c.font = `700 ${S(9)}px ${G.FONT}`; cx += c.measureText(t2).width + S(10); } });
    { const ex = lv && G.liveExtras ? G.liveExtras(lu, card.liveB) : []; if (ex.length) { const eL = wrapLines(c, ex.join('  ·  '), w - 4, UZ); add(eL.length * UB + S(3), (x, yy) => eL.forEach((l, i) => G.txt(c, l, x + 2, yy + UB * 0.55 + i * UB, '#7dff8a', UZ, 'left', true))); } } // (what the team's bonuses and your relics give it besides)
    const tags = [def.hybrid ? 'Melee + Ranged' : def.ranged ? 'Ranged' : 'Melee', def.fly && 'Flies', def.rogue && 'Stealth', def.heavy && 'Heavy', (def.dmgType || def.element) && (def.dmgType || def.element)[0].toUpperCase() + (def.dmgType || def.element).slice(1), def.lifesteal && 'Lifesteal', def.regen && 'Regenerates', def.revive && 'Revives', def.transform && G.twoForms(def) && def.cls !== 'shapeshifter' ? 'Rider' : (def.transform || def.id === 'facetaker') && 'Shapeshifts', def.infect && 'Infects', def.druid && 'Druid'].filter(Boolean);
    add(S(16), (x, yy) => G.txt(c, tags.join('  ·  '), x + 2, yy + S(8), '#a8b8d8', S(9.5), 'left', false));
    // special rules a card has beyond its ability (infection, on-hit effects, death bursts): spelled out so the card says it all
    for (const rl of G.unitRules ? G.unitRules(def, tier) : []) { const rL = wrapLines(c, rl, w - 4, UZ);
      add(rL.length * UB + S(4), (x, yy) => rL.forEach((l, i) => G.txt(c, l, x + 2, yy + UB * 0.55 + i * UB, '#b8e0a0', UZ, 'left', false))); }
    if (G.shieldBlocks && G.shieldBlocks(def, tier)) { const sl = wrapLines(c, `Shield: blocks ${Math.round(G.SHIELD_BLOCK * 100)}% of ranged damage while not attacking.`, w - 4, UZ);
      add(sl.length * UB + S(4), (x, yy) => sl.forEach((l, i) => G.txt(c, l, x + 2, yy + UB * 0.55 + i * UB, '#c8d4ec', UZ, 'left', false))); }
  }
  { const tl = !spell && G.Traitor.rule(card); if (tl) { const L = wrapLines(c, tl, w - 4, UZ); add(L.length * UB + S(4), (x, yy) => L.forEach((l, i) => G.txt(c, l, x + 2, yy + UB * 0.55 + i * UB, '#ff9a8a', UZ, 'left', false))); } } // (a recruit from the road, still on trial: js/traitor.js)
  // ability / description panel
  const ab = spell ? { name: 'Effect', desc: G.spellText ? G.spellText(def, tier) : def.desc } : def.ability;
  if (ab) {
    const lines = wrapLines(c, spell || !G.abDesc ? ab.desc : G.abDesc(def, tier), w - 14, BZ), ups = !spell && ab.up ? ab.up.slice(0, tier - 1) : [];
    const upLines = ups.map((u) => wrapLines(c, u.replace(/^T(\d):\s*/, 'Tier $1: '), w - 22, UZ)), cast = spell ? wrapLines(c, 'Cast once per battle: tap it, then tap the field.', w - 14, NZ) : [];
    const nUp = upLines.reduce((a, l) => a + l.length, 0), hh = S(17) + lines.length * LB + nUp * UB + cast.length * NZ * 1.25 + 6;
    add(hh + 4, (x, yy) => { inset(c, x, yy, w, hh, 'rgba(154,208,255,0.35)');
      G.txt(c, ab.name, x + 7, yy + S(10), '#9ad0ff', G.fitPx(c, ab.name, w - 14 - (tier > 1 ? 26 : 0), S(12), true), 'left', true, true); // (a long name a size smaller, clear of the tier's mark)
      if (tier > 1) chip(c, tier === 3 ? 'III' : 'II', x + w - 26, yy + 3, '#ffd23a', 'rgba(60,40,0,0.85)', S(9));
      let ly = yy + S(17) + LB * 0.5; for (const l of lines) { G.txt(c, l, x + 7, ly, '#f0e6d6', BZ, 'left', true); ly += LB; }
      for (const ul of upLines) { c.fillStyle = '#ffd23a'; c.fillRect(x + 8, ly - 2, 3, 3); for (const l of ul) { G.txt(c, l, x + 15, ly, '#bfe3ff', UZ, 'left', true); ly += UB; } }
      for (const l of cast) { G.txt(c, l, x + 7, ly, '#9a90a8', NZ, 'left', false); ly += NZ * 1.25; } });
  }
  // evolve panel (only when buying/taking would upgrade a copy you own, or a gem preview)
  const ev = o.evolve === undefined ? G.evolveTarget(card) : o.evolve;
  if (ev && spell && G.spellLabel) { // a copy of a spell you hold: what the next tier does
    const t0 = ev.tier || 1, a0 = G.spellLabel(def, t0), a1 = G.spellLabel(def, t0 + 1), L = wrapLines(c, G.spellText(def, t0 + 1), w - 14, UZ), hh = S(36) + L.length * UB + 4;
    add(hh + 4, (x, yy) => { inset(c, x, yy, w, hh, 'rgba(125,255,138,0.55)');
      G.txt(c, `EVOLVES YOUR COPY · TIER ${t0} → ${t0 + 1}`, x + 7, yy + S(10), '#7dff8a', S(10.5), 'left', true, true);
      c.font = `700 ${S(12)}px ${G.FONT}`; const p0 = `${a0}  →  `, w0 = c.measureText(p0).width; G.txt(c, p0, x + 7, yy + S(26), '#b8b0c8', S(12), 'left', true); G.txt(c, a1, x + 7 + w0, yy + S(26), '#7dff8a', S(12), 'left', true);
      let ly = yy + S(35) + UB * 0.5; for (const l of L) { G.txt(c, l, x + 7, ly, '#c8f0ff', UZ, 'left', true); ly += UB; } });
  }
  if (ev && !spell) {
    const d2 = G.UNITS[ev.id], t0 = ev.tier || 1, a = G.tierStats(d2, t0), b = G.tierStats(d2, t0 + 1), up = d2.ability && (d2.ability.gain || d2.ability.up || 0)[t0 - 1];
    const upL = up ? wrapLines(c, '\u2726 ' + (d2.ability.name || 'Ability') + ': ' + up.replace(/^T\d:\s*/, ''), w - 14, UZ) : [], hh = S(46) + (upL.length ? S(7) : 0) + upL.length * UB;
    add(hh + 4, (x, yy) => { inset(c, x, yy, w, hh, 'rgba(125,255,138,0.55)');
      G.txt(c, `EVOLVES YOUR COPY · TIER ${t0} → ${t0 + 1}`, x + 7, yy + S(10), '#7dff8a', S(10.5), 'left', true, true);
      const rows = [['ATK', Math.round(a.atk), Math.round(b.atk)], ['ARM', a.armor, b.armor], ['HP', a.hp, b.hp], ['×', a.count, b.count]]; { const k0 = G.costAt(d2, t0), k1 = G.costAt(d2, t0 + 1); if (k1 !== k0) rows.push(['TEAM', k0, k1]); } const cw2 = w / rows.length; // (a legendary takes more of the team with each tier)
      rows.forEach(([k, v0, v1], i) => { const cx = x + cw2 * i + cw2 / 2; G.txt(c, k === 'ARM' ? 'ARMOR' : k === '×' ? 'UNITS' : k === 'TEAM' ? 'TEAM SIZE' : k, cx, yy + S(24), '#8a8098', S(8), 'center', false);
        c.font = `700 ${S(12)}px ${G.FONT}`; const a1 = `${v0} → `, w1 = c.measureText(a1).width, w2 = c.measureText(String(v1)).width, sx = cx - (w1 + w2) / 2;
        G.txt(c, a1, sx, yy + S(37), '#b8b0c8', S(12), 'left', true); G.txt(c, String(v1), sx + w1, yy + S(37), k === 'TEAM' ? '#9ac0ff' : v1 > v0 ? '#7dff8a' : '#fff', S(12), 'left', true); });
      let ly = yy + S(48) + UB * 0.5; if (upL.length) { c.fillStyle = 'rgba(125,255,138,0.25)'; c.fillRect(x + 7, yy + S(46), w - 14, 1); } for (const l of upL) { G.txt(c, l, x + 7, ly, '#c8f0ff', UZ, 'left', true); ly += UB; } });
  }
  if (o.fit && y > o.fit) { const uz = G.bodyDown(UZ), bz = G.bodyDown(BZ), down = uz > G.bodyMin(S(9.5)) - 0.01 ? { z: BZ, z2: uz } : bz > G.bodyMin(S(9.5)) - 0.01 ? { z: bz, z2: UZ } : null; if (down) return G.unitInfo(c, card, w, Object.assign({}, o, down)); } // (more to say than the room holds: a step smaller, never under what it was)
  return { h: y, draw: (x, y0) => cmds.forEach((f) => f(x, y0)) };
};

// ---------- details on hover (mouse) or press-and-hold (touch) ----------
// Any hit region can carry `info`: a card, { item }, { trait }, { relic }.
G.tip = { info: null, t: 0, sticky: null }; // sticky: shown by press-and-hold on touch, stays until the next tap
G.HOLD_MS = 230; // press-and-hold time before the details pin (was 380, plus the mouse's hover delay on top)
// With a mouse, resting on anything that has details shows them after a moment, and a right-click pins them (G.rightTip) so
// the pointer can go to the trait chips. Moving on to a neighbouring card shows that one's at once, even from under the panel.
const isCardTip = (i) => !!i && !i.trait && !i.relic && !i.item && !i.pack && !i.status;
const inR = (r) => { const I = G.input; return I.x >= r.x && I.x <= r.x + r.w && I.y >= r.y && I.y <= r.y + r.h; };
// on its way to the plus of the details that are up (nearer to it than a moment ago): true for a fifth of a second after each step, so that the cards the way leads over don't take the details' place
let aimAt = 0, aimD = 1e9; function toPlus(I) { const r = G.tip.info && (G.tip.lastHits || []).find((q) => q.flip), now = performance.now(); if (!r) { aimD = 1e9; return false; }
  const d = Math.hypot(I.x - r.x - r.w / 2, I.y - r.y - r.h / 2); if (d < aimD - 0.5) { if (aimD < 1e8) aimAt = now; aimD = d; } else if (d > aimD + 0.5) { aimD = d; aimAt = 0; } return now - aimAt < 200; }
function updateTip(dt) {
  const I = G.input; let target = null;
  const popTips = !!(G.popup && G.popup.tips); // a popup can take part in hover / hold details (the Warband's cards and relics)
  if ((G.popup && !popTips) || G.fade) G.tip.sticky = null;
  const mouse = I.ptype === 'mouse' || !I.ptype, cov = !!G.Guide && !I.down && G.Guide.covers(I.x, I.y); // (cov: Nib's words lie over it, js/guide.js)
  if (G.tip.sticky) { target = G.tip.sticky;
    if (mouse && !I.down && !cov && G.tip.lastHits) { // a pinned card's trait chips answer the mouse: hover one for its bonuses (a click keeps them up)
      const lh = G.tip.lastHits.slice().reverse().find(inR);
      if (lh && lh.info && lh.info.trait) { if (!sameTip(G.tip.sub, lh.info)) { G.tip.sub = lh.info; G.tip.subPin = false; } }
      else if (!(lh && lh.keepSub) && !G.tip.subPin) G.tip.sub = null;
    } }
  else if (cov) G.tip.sub = null;
  else if ((!G.popup || popTips) && !G.fade) {
    if (mouse && !I.down && !I.drag) {
      const lh = G.tip.lastHits && G.tip.info ? G.tip.lastHits.slice().reverse().find(inR) : null;
      // on the tooltip: keep it up; a hovered trait chip opens that trait's bonuses beside it (G.tip.sub) without closing it
      const aim = toPlus(I), hv = G.findHit(), other = lh && !lh.flip && !lh.info.trait && isCardTip(G.tip.info) && hv && hv.info && !hv.info.trait && !sameTip(hv.info, G.tip.info) && !aim; // (a card's panel never blocks the cards it lies over; but its plus can be reached and pressed across them)
      if ((lh && !other) || (!lh && aim)) { target = G.tip.info; G.tip.sub = !lh ? null : lh.info.trait ? lh.info : lh.keepSub ? G.tip.sub : null; }
      else { G.tip.sub = null; if (hv && hv.info) { if (sameTip(hv.info, G.tip.hush)) { /* just clicked: its Buy button is what matters now */ } else { target = hv.info; G.tip.hush = null; G.tip.at = hv; } } else G.tip.hush = null; } }
    else if (mouse && I.down && I.consumed && G.tip.info && (G.tip.lastHits || []).some(inR)) target = G.tip.info; // (the button held on its plus: it stays)
    else if (mouse && I.down && !I.moved && !I.consumed && I.pressHit && I.pressHit.info && (I.held += dt * 1000) > 450) { // (click and hold with the mouse does what a right click does: it pins the details)
      target = I.pressHit.info; if (!I.holdShown) { I.holdShown = true; G.tip.at = I.pressHit; G.tip.sticky = target; G.tip.pos = null; G.tip.hush = null; G.Sfx.play('cardSelect'); if (I.drag) { const d = I.drag; I.drag = null; if (d.keep) I.kept = d; else if (d.cancel) d.cancel(); } } }
    else if (mouse && I.down && !I.consumed && I.pressHit && I.pressHit.info && isCardTip(I.pressHit.info)) G.tip.hush = I.pressHit.info; // (a click puts the panel away until the pointer has been elsewhere)
    else if (!mouse && I.down && !I.moved && I.pressHit && I.pressHit.info && (I.held += dt * 1000) > G.HOLD_MS) { // press-and-hold (touch) pins the details
      target = I.pressHit.info;
      if (!I.holdShown) { I.holdShown = true; G.tip.sticky = target; G.Sfx.play('cardSelect'); if (I.drag) { const d = I.drag; I.drag = null; if (d.keep) I.kept = d; else if (d.cancel) d.cancel(); } } // (kept: a card that is picked up after all if the finger moves on, js/core.js)
    }
  }
  if (!sameTip(target, G.tip.info)) { G.tip.info = target; G.tip.t = 0; G.tip.sub = null; G.tip.subPin = false; } else { G.tip.info = target; G.tip.t += dt; }
}
// PC: a right-click pins the details of what's under the pointer; right-click it again (or on nothing, or the tip itself) to close
G.rightTip = () => {
  const popTips = !!(G.popup && G.popup.tips);
  if ((G.popup && !popTips) || G.fade || (G.overlay && !G.overlay.tips) || (G.Guide && G.Guide.under(G.input.x, G.input.y))) return;
  const cur = G.tip.sticky, onTip = !!cur && (G.tip.lastHits || []).some(inR);
  { const chip = isCardTip(G.tip.info) && (G.tip.lastHits || []).find((r) => r.info && r.info.trait && inR(r)); // on one of the tags in a card's details: its bonuses stay up beside it, and the card's details with them (again: they go)
    if (chip) { const same = sameTip(G.tip.sub, chip.info) && G.tip.subPin; if (!cur) G.tip.sticky = G.tip.info; G.tip.sub = chip.info; G.tip.subPin = !same; G.Sfx.play('cardSelect'); return; } }
  const h = onTip ? null : G.findHit(), info = h && h.info;
  if (!info || (cur && sameTip(info, cur))) { if (cur) { G.tip.sticky = null; G.tip.info = null; G.tip.sub = null; G.tip.subPin = false; } return; }
  G.tip.at = h; G.tip.sticky = info; G.tip.info = info; G.tip.t = 0; G.tip.sub = null; G.tip.subPin = false; G.tip.pos = null; G.Sfx.play('cardSelect');
};
// relic, trait, pack and item tips are rebuilt as new objects every frame: compare what they point at, not the object
// (comparing objects restarted the hover delay every frame, so those tips never appeared on a mouse hover)
const tipKey = (i) => !i ? null : i.status ? 'status:' + i.status.k + i.status.pol + ':' + (i.status.uid || '') : i.relic ? 'relic:' + i.relic : i.trait ? 'trait:' + (i.trait.id || i.trait.name) : i.pack ? i.pack : i.item ? 'item:' + i.item.type + ':' + (i.item.id || i.item.rarity || '') : i;
const sameTip = (a, b) => a === b || (!!a && !!b && tipKey(a) === tipKey(b));
// where a panel W by H goes for the thing in rect r, so that thing and the button under it stay in view: to its right, its left,
// below (clear of its price tag or button) or above it
const beside = (r, W, H) => { const right = r.x + r.w + 12, left = r.x - 12 - W, my = r.y + r.h / 2 - H / 2, mx = r.x + r.w / 2 - W / 2;
  if (right + W <= G.W - 4) return [right, my]; if (left >= 4) return [left, my];
  if (r.y + r.h + 32 + H <= G.H - 4) return [mx, r.y + r.h + 32]; if (r.y - 10 - H >= 4) return [mx, r.y - 10 - H];
  return [right + W - G.W < -left ? right : left, my]; };
// (what every card, relic, pack and gem says about itself in the encyclopedia, js/flavor.js, stands under its description everywhere else too)
function tipOps(c, info, w) {
  const q = tipLines(c, info, w), s = G.flavorOf && !info.trait && !info.status && G.flavorOf(info); if (!s) return q; const o = { align: 'left', size: 10, lines: 4, rule: 1 }, y = q.h + 5, h = G.flavorText(c, s, 0, y, w, Object.assign({ dry: 1 }, o)) - y; q.h = y + h; q.flavor = (x, y0, first) => G.flavorText(c, s, x, y0 + y + G.bodyPx('body', 10) * 0.6, w, o); return q; }
function tipLines(c, info, w) {
  const ops = [], B = G.bodyPx('body'), N = G.bodyPx('note'), HD = G.bodyPx('head'); let y = 0; // (B: what it says, N: the line under its name, HD: the name)
  const T = (s, col, size, head, dx = 0) => { if (head) size = G.fitPx(c, s, w, size, true, 11); if (ops.length) y += size * 0.06; ops.push([s, dx, y, col, size, head]); y += size * 1.22; };
  const W = (s, col, size = B) => { c.font = `700 ${size}px ${G.FONT}`; let line = ''; for (const wd of G.words(s)) { const t = line ? line + ' ' + wd : wd; if (c.measureText(t).width > w && line) { T(line, col, size); line = wd; } else line = t; } if (line) T(line, col, size); };
  if (info.trait) { const tr = info.trait, D = G.TRAITS && G.TRAITS[tr.id]; T(tr.name, '#ffd23a', HD, true); T(`${tr.kind === 'species' ? 'Species' : 'Class'} trait · fielded ${tr.count}`, '#b8d0ff', N); if (D && D.about) W(D.about, '#d8cce0');
    const rule = (col) => { y += 3; ops.push([null, 0, y - B * 0.61, col, w]); y += 4; }; // (a fine line above every level; its text stands beside the number)
    (D ? D.thresholds : tr.thresholds).forEach((th, i) => { rule('rgba(216,204,224,0.2)'); const on = tr.level === i + 1, dx = Math.round(B * 1.9), n0 = ops.length, w0 = w; ops.push([`(${th})`, 0, y, on ? '#ffd23a' : '#8a8098', B]); w -= dx; W(D && D.levels ? D.levels[i] : tr.desc, on ? '#fff' : '#a098b0'); w = w0; for (let q = n0 + 1; q < ops.length; q++) ops[q][1] = dx; }); { const r = G.relicOf && G.relicOf(tr.id); if (r) { rule('rgba(255,210,58,0.35)'); W(`${r.name}: ${r.desc}`, '#ffd86a'); } } return { ops, h: y }; }
  if (info.pack) { const p = info.pack; if (p.elite) { T(`Elite ${p.kind === 'spell' ? 'Magic' : 'Creature'} Pack`, '#d890ff', HD, true); W(`A jumbo pack: choose 1 of ${info.n} ${p.kind === 'spell' ? 'spells' : 'units'}, every one rare or better, with epic and up at the merchant's tripled odds.`, '#e8dcc0'); return { ops, h: y }; }
    if (p.kind === 'relic') { T('Relic Pack', '#ffd23a', HD, true); W(`Open it and choose 1 of ${info.n} relics. A rare find: Snik hardly ever has one.`, '#e8dcc0'); return { ops, h: y }; }
    T(`${p.jumbo ? 'Jumbo ' : ''}${p.kind === 'spell' ? 'Magic' : 'Creature'} Pack`, p.jumbo ? '#ffc531' : '#fff', HD, true); W(`Open it and choose 1 of ${info.n} ${p.kind === 'spell' ? 'spells' : 'units'}.${p.jumbo ? ' Jumbo packs hold 2 extra choices and turn up less often.' : ''}`, '#e8dcc0'); return { ops, h: y }; }
  if (info.status) { const s = info.status; T(s.name, s.col, HD, true); if (s.desc) W(s.desc, '#e8dcc0'); return { ops, h: y }; }
  if (info.relic) { const r = G.RELICS[info.relic]; T(r.name, G.relicCol(info.relic), HD, true); T(r.species ? `Relic of the ${r.species}` : G.relicGrade(info.relic).name, '#b8a8c8', N); W(G.relicText(info.relic), '#e8dcc0'); return { ops, h: y }; }
  if (info.item) { const it = info.item.type === 'scroll' ? { name: 'Spell Scroll', desc: 'Unrolls into a choice of 3 spells: learn one of them.', col: '#e8d8a8' } : RN.itemInfo(info.item); T(it.name, it.col, HD, true); W(it.desc, '#e8dcc0'); return { ops, h: y }; }
  const card = info, def = G.cardDef(card), rar = G.RAR[def.rarity], spell = card.kind === 'spell';
  T(G.unitName && card.kind !== 'spell' ? G.unitName(def, card.tier || 1) : def.name, '#fff', HD, true);
  const cls = def.cls ? (G.CLASS_NAMES && G.CLASS_NAMES[def.cls]) || def.cls : '';
  T(`${rar.name}${spell ? ' spell' : ` · ${def.race}${cls ? ' · ' + cls : ''}`}${card.tier > 1 ? ' · Tier ' + card.tier : ''}`, rar.color, 10);
  if (spell) { const tr = card.tier || 1; W(G.spellText ? `${G.spellLabel(def, tr)} · ${G.spellText(def, tr)}` : def.desc, '#e8dcc0'); W('Cast once per battle: tap it, then tap the field.', '#9a90a8', N);
    const sev = card.enemy ? null : G.evolveTarget(card); if (sev && G.spellLabel) { const t0 = sev.tier || 1; y += 3; T(`Evolves yours: Tier ${t0} → ${t0 + 1}`, '#ffd23a', 11, true); T(`${G.spellLabel(def, t0)} → ${G.spellLabel(def, t0 + 1)}`, '#7dff8a', 10); }
    return { ops, h: y }; }
  const st = G.tierStats(def, card.tier || 1);
  T(`ATK ${Math.round(st.atk)} · ARMOR ${G.armorLabel(st.armor)} · HP ${st.hp} · ×${st.count}`, '#ffe0b0', 10);
  T(`Team size ${G.costAt(def, card.tier || 1)} · ${def.hybrid ? 'Melee + Ranged' : def.ranged ? 'Ranged' : 'Melee'}${def.fly ? ' · Flies' : ''}${def.rogue ? ' · Stealth' : def.cls === 'assassin' ? ' · Backstab' : ''}${def.heavy ? ' · Heavy' : ''}`, '#b8d0ff', 9);
  if (def.ability) { T(def.ability.name + ((card.tier || 1) > 1 ? ' ' + 'I'.repeat(card.tier) : ''), '#9ad0ff', 11); W(G.abDesc ? G.abDesc(def, card.tier || 1) : def.ability.desc, '#e8dcc0');
    if (def.ability.up) for (let k = 0; k < (card.tier || 1) - 1; k++) W(def.ability.up[k], '#9ad0ff', 9); }
  const ev = card.enemy ? null : G.evolveTarget(card);
  if (ev) {
    const d2 = G.UNITS[ev.id], t0 = ev.tier || 1, a = G.tierStats(d2, t0), b = G.tierStats(d2, t0 + 1); y += 3;
    T(`Evolves yours: Tier ${t0} → ${t0 + 1}`, '#ffd23a', 11, true);
    T(`ATK ${Math.round(a.atk)}→${Math.round(b.atk)}  ARMOR ${a.armor}→${b.armor}  HP ${a.hp}→${b.hp}  ×${a.count}→${b.count}`, '#7dff8a', 10); { const k0 = G.costAt(d2, t0), k1 = G.costAt(d2, t0 + 1); if (k1 !== k0) T(`Team size ${k0} → ${k1}`, '#9ac0ff', 10); }
    const up = d2.ability && (d2.ability.gain || d2.ability.up || 0)[t0 - 1]; if (up) W(up, '#c8f0ff', 9);
  }
  if (card.enemy) T(card.turncoat ? 'Traitor' : card.boss || card.lead ? 'Enemy leader' : 'Enemy', '#ff8a8a', 10);
  return { ops, h: y };
}
// a shapeshifter's panel is as high as the longer of its two descriptions needs, so that the plus stays under the finger
const twinH = (c, info, flip, cw, ch, tw, O, FO, left, h) => { const q = G.shapeCard(info, !flip), f = G.flavorOf ? G.flavorOf(q) : null, l2 = ch + 23 + (f ? G.flavorText(c, f, 0, 0, cw + 4, Object.assign({ dry: 1 }, FO)) + 10 : 0); return Math.min(G.H - 24, Math.max(left, l2, h, G.unitInfo(c, q, tw, Object.assign({ fit: G.H - 26 }, O, { chipRects: [] })).h)); };
G.tipFlip = () => { const i = G.tip.sticky || G.tip.info; G.tip.flip = G.tip.flip === i ? null : i; G.tip.sub = null; G.tip.subPin = false; G.Sfx.play('cardSelect'); }; // (its other shape, and back)
function drawTip(c, t) {
  { const I = G.input; // while a press is held still on something with details, a small ring fills round the pointer
    if (I.down && I.ptype !== 'mouse' && !I.moved && !I.holdShown && I.pressHit && I.pressHit.info && !G.tip.sticky) { const k = ((I.held || 0) - 60) / (G.HOLD_MS - 60);
      if (k > 0 && k < 1) { c.save(); c.lineCap = 'round'; c.strokeStyle = 'rgba(20,12,16,0.7)'; c.lineWidth = 4; c.beginPath(); c.arc(I.x, I.y, 10, 0, 7); c.stroke();
        c.strokeStyle = '#ffd23a'; c.lineWidth = 2.2; c.beginPath(); c.arc(I.x, I.y, 10, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); c.stroke(); c.restore(); } } }
  let info = G.tip.info; const info0 = info; if (!info) { G.tip.lastHits = null; G.tip.pos = null; G.tip.sub = null; G.tip.flip = null; return; }
  const touch = G.input.ptype && G.input.ptype !== 'mouse'; { const now = performance.now(), wait = now - (G.tip.shownAt || -9e9) < 250 ? 0.06 : isCardTip(info) ? 0.38 : 0.22; if (!touch && G.tip.t < wait && !(G.tip.sticky && sameTip(G.tip.sticky, info))) return; G.tip.shownAt = now; } // a held press or a right-click shows at once; moving from one shown card to the next hardly waits
  if (!info.trait && !info.relic && !info.item && !info.pack && !info.status) { // unit or spell card: rich layout
    const twin = G.shapes(info), flip = !!twin && G.tip.flip === info0; info = G.shapeCard(info0, flip); // (flip: the card whose other shape is asked for)
    const chipRects = [], cw = 88, ch = 123, k0 = Math.max(1, G.bodyPx('body', 10.5) / 11), O = { chipHits: true, chipRects }; let tw = Math.round(226 * Math.min(1.22, k0)), L = G.unitInfo(c, info, tw, O); if (L.h > G.H - 26) { tw = Math.round(226 * Math.min(1.5, k0 * 1.16)); L = G.unitInfo(c, info, tw, Object.assign({ fit: G.H - 26 }, O)); } // (as wide as its words are large; a card with a lot to say gets a wider panel)
    const fl = G.flavorOf ? G.flavorOf(info) : null, FO = { size: 9.5, min: 8, lines: 7, rule: 1 }, fh = fl ? G.flavorText(c, fl, 0, 0, cw + 4, Object.assign({ dry: 1 }, FO)) : 0, fb = fl ? fh + 10 : 0; // (the flavor line always stands beneath the card's picture, never among what the card does: user, 23 Dec; the panel grows for it)
    const W = 8 + cw + 10 + tw + 8, H = twin ? twinH(c, info0, flip, cw, ch, tw, O, FO, ch + fb + 23, L.h) + 16 : Math.max(ch + fb, L.h) + 16, I = G.input;
    let x = I.x < G.W / 2 ? I.x + 18 : I.x - 18 - W, y = I.y - H / 2;
    if (!touch && G.tip.at) [x, y] = beside(G.tip.at, W, H);
    if (touch) { x = I.x < G.W / 2 ? Math.min(G.W - W - 6, I.x + 30) : Math.max(6, I.x - 30 - W); y = I.y - H - 24; if (y < 6) y = Math.min(G.H - H - 6, I.y + 28); }
    x = Math.max(4, Math.min(G.W - W - 4, x)); y = Math.max(4, Math.min(G.H - H - 4, y));
    if (G.tip.sticky && G.Guide) { const q = G.Guide.side(W, H); if (q) { [x, y] = q; G.tip.pos = null; } } // (Nib talks about them: js/guide.js)
    if (G.tip.pos && sameTip(G.tip.pos.info, info0)) { x = Math.min(G.tip.pos.x, G.W - W - 4); y = Math.min(G.tip.pos.y, G.H - H - 4); } else G.tip.pos = { info: info0, x, y }; // once shown it stays put, so the pointer can move onto it
    const rc = G.RAR[G.cardDef(info).rarity].color;
    c.save(); c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 10; rrect(c, x, y, W, H, 6); c.fillStyle = '#18111e'; c.fill(); c.restore();
    rrect(c, x + 0.5, y + 0.5, W - 1, H - 1, 6); c.strokeStyle = rc; c.lineWidth = 1.5; c.stroke();
    const gr = c.createLinearGradient(x, y, x, y + 26); gr.addColorStop(0, 'rgba(255,255,255,0.07)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(x + 2, y + 2, W - 4, 24);
    G.drawCard(c, info, x + 8, y + 8, cw, ch, { time: t, st: G.liveFace(info) });
    L.draw(x + 8 + cw + 10, y + 8);
    if (fl) G.flavorText(c, fl, x + 8 + cw / 2, y + 8 + ch + 8 + G.bodyPx('body', 9.5) * 0.6, cw + 4, FO);
    if (G.tip.sticky) G.txt(c, touch ? 'tap a trait for its bonuses · tap elsewhere to close' : 'hover a trait for its bonuses · click elsewhere to close', x + W - 8, y + H - 6, '#8a8098', 8, 'right');
    else if (chipRects.length) G.txt(c, 'hover a trait for its bonuses', x + W - 8, y + H - 6, '#8a8098', 8, 'right');
    const plus = twin ? (touch ? { x: x - 8, y: y + H - 40, w: 48, h: 48, info: info0, flip: true } : { x: x + 1, y: y + H - 32, w: 32, h: 32, info: info0, flip: true }) : null; /* (a finger gets more room) */ if (plus) { G.shapeButton(c, x + 17, y + H - 16); const nm = G.unitName(G.UNITS[twin[flip ? 0 : 1]], (flip && info0.live && info0.live.asT) || info0.tier || 1); c.font = `700 8.5px ${G.FONT}`; const nw = c.measureText(nm).width, D2 = G.UNITS[twin[flip ? 0 : 1]], as = nw < 74 ? nm : D2.cls === 'shapeshifter' ? '' : D2.transform ? 'Mounted' : 'On foot'; if (as) G.txt(c, as, x + 29, y + H - 15.5, '#c8b8e0', 8.5, 'left'); }
    // the tooltip (with a margin bridging the gap from the card) keeps itself up while the pointer is on it; its trait chips are live
    G.tip.lastHits = [{ x: x - 22, y: y - 8, w: W + 44, h: H + 16, info: info0 }, ...chipRects]; if (plus) G.tip.lastHits.push(plus);
    for (const r of chipRects) { if (G.tip.sub && sameTip(G.tip.sub, r.info)) { c.strokeStyle = '#ffd23a'; c.lineWidth = 1; c.strokeRect(r.x - 0.5, r.y - 0.5, r.w + 1, r.h + 1); } }
    // the hovered (or, on touch, tapped) trait's bonuses: a small panel beside the tooltip, level with its chip
    const sub = G.tip.sub && chipRects.find((r) => sameTip(G.tip.sub, r.info));
    if (sub) { const sw = Math.round(196 * Math.max(1, G.bodyPx('body') / 11)), so = tipOps(c, sub.info, sw - 24), sh = so.h + 22;
      let sx = x + W + 6 + sw <= G.W - 4 ? x + W + 6 : x - 6 - sw >= 4 ? x - 6 - sw : Math.max(4, Math.min(G.W - sw - 4, sub.x)), sy = Math.max(4, Math.min(G.H - sh - 4, sub.y - 6));
      if (sx >= x && sx < x + W) sy = sub.y + sub.h + 4 + sh <= G.H - 4 ? sub.y + sub.h + 4 : Math.max(4, sub.y - sh - 4); // (no room at the sides: just under / over the chip)
      c.globalAlpha = 0.98; G.panel(c, sx, sy, sw, sh, '#1c1422', '#0c080e', '#ffd23a'); c.globalAlpha = 1;
      for (const [str, dx, oy, col, size, head] of so.ops) if (str === null) { c.fillStyle = col; c.fillRect(sx + 12, Math.round(sy + 11 + so.ops[0][4] / 2 + oy), size, 1); } else G.txt(c, str, sx + 12 + dx, sy + 11 + so.ops[0][4] / 2 + oy, col, size, 'left', true, head); if (so.flavor) so.flavor(sx + 12, sy + 11);
      G.tip.lastHits.push({ x: sx - 4, y: sy - 4, w: sw + 8, h: sh + 8, info: info0, keepSub: true }); }
    for (const r of chipRects) G.hit(r.x, r.y, r.w, r.h, { info: r.info, click: r.click }); if (plus) G.hit(plus.x, plus.y, plus.w, plus.h, { info: info0, click: G.tipFlip });
    return;
  }
  G.tip.lastHits = null; // (only the rich card tooltip has live parts; a stale list kept invisible chips hoverable)
  const isCard = !info.trait && !info.relic && !info.item && !info.pack && !info.status, IF = info.item && G.flavorOf ? G.flavorOf(info) : null, IO = { size: 9.5, min: 8, lines: 8, rule: 1 }, bare = !!info.status && !info.status.desc, cw = isCard ? 78 : info.item ? (IF ? 84 : 64) : info.status && !bare ? 27 : 0, chh = isCard ? 109 : info.item ? 88 : info.status && !bare ? 27 : 0, /* (bare: a name and no more) */ ifh = IF ? G.flavorText(c, IF, 0, 0, cw, Object.assign({ dry: 1 }, IO)) + 10 : 0, opsOf = IF ? tipLines : tipOps; // (an item's flavor stands beneath its picture, as a card's does)
  const kt = Math.max(1, G.bodyPx('body') / 11), NT = G.bodyPx('note', 8); let tw = Math.round((info.status ? 176 : 206) * kt); if (info.status && !info.status.desc) { c.font = `700 ${G.bodyPx('body', 12)}px ${G.FONT_H}`; tw = Math.ceil(c.measureText(info.status.name).width * 1.12); } let { ops, h, flavor } = opsOf(c, info, tw); for (let i = 0; i < 4 && h > G.H - 50; i++) { tw += 50; ({ ops, h, flavor } = opsOf(c, info, tw)); }
  const W = 24 + (cw ? cw + 10 : 0) + tw, H = Math.max(chh + ifh, h + (G.tip.sticky && !bare ? NT * 1.1 : 0)) + (bare ? 16 : 20); // (a pinned tip keeps a row of its own for 'tap anywhere to close')
  const I = G.input; let x = I.x < G.W / 2 ? I.x + 18 : I.x - 18 - W, y = I.y - H / 2;
  if (!touch && G.tip.at && (info.pack || info.relic || info.item) && G.tip.at.w > 40) [x, y] = beside(G.tip.at, W, H);
  if (touch) { x = I.x < G.W / 2 ? Math.min(G.W - W - 6, I.x + 30) : Math.max(6, I.x - 30 - W); y = I.y - H - 24; if (y < 6) y = Math.min(G.H - H - 6, I.y + 28); }
  x = Math.max(4, Math.min(G.W - W - 4, x)); y = Math.max(4, Math.min(G.H - H - 4, y));
  if (G.tip.sticky) { if (G.tip.pos && sameTip(G.tip.pos.info, info)) { x = G.tip.pos.x; y = G.tip.pos.y; } else G.tip.pos = { info, x, y }; } // a pinned tip stays put
  c.globalAlpha = 0.97; G.panel(c, x, y, W, H, '#1c1422', '#0c080e', isCard ? G.RAR[G.cardDef(info).rarity].color : '#ffd23a'); c.globalAlpha = 1;
  if (isCard) G.drawCard(c, info, x + 12, y + 10, cw, chh, { time: t });
  else if (info.item) { G.drawItem(c, info.item, x + 12 + (cw - 64) / 2, y + 10, 64, chh, t); if (IF) G.flavorText(c, IF, x + 12 + cw / 2, y + 10 + chh + 8 + G.bodyPx('body', 9.5) * 0.6, cw, IO); }
  else if (info.status && !bare) { const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(info.status.icon || G.statusIcon(info.status.k, info.status.pol), x + 12, y + 11, 27, 27); c.imageSmoothingEnabled = sm; }
  const tx = x + 12 + (cw ? cw + 10 : 0), ty = y + (bare ? 8 : 10) + ops[0][4] / 2;
  for (const [str, dx, oy, col, size, head] of ops) if (str === null) { c.fillStyle = col; c.fillRect(tx, Math.round(ty + oy), size, 1); } else G.txt(c, str, tx + dx, ty + oy, col, size, 'left', true, head); if (flavor) flavor(tx, y + 10);
  if (G.tip.sticky && !bare) G.txt(c, touch ? 'tap anywhere to close' : 'click anywhere to close', x + W - 11, y + H - 7 - NT * 0.45, '#8a8098', NT, 'right');
}


// ---------- Balatro-style card feel: smooth lift, tilt toward the cursor, shadow, hover + select sounds ----------
G.dt = 1 / 60; G.liftSc = 1;
const cardFx = new WeakMap();
// the feel itself, for anything lying on a table (cards, booster packs, relics): paint(c, x, y, w, h) draws it, sil is its outline
// (a Path2D from its own corner; without one, a box) for the shadow it leaves below. key: what the lift is remembered by
G.liftFx = (c, key, x, y, w, h, o, sil, paint) => {
  const I = G.input, mouse = I.ptype === 'mouse' || !I.ptype;
  const hov = o.hover != null ? o.hover : mouse && !I.drag && !G.popup && G.over(x, y, w, h);
  let st = cardFx.get(key); if (!st) { st = { l: 0, h: false }; cardFx.set(key, st); }
  if (hov && !st.h && mouse) G.Sfx.play('cardHover');
  st.h = hov;
  const target = (hov ? 1 : 0) + (o.sel ? 0.9 : 0);
  st.l += (target - st.l) * Math.min(1, G.dt * 16);
  const lift = st.l * (o.liftPx != null ? o.liftPx : 7), sc = 1 + Math.min(1.4, st.l) * 0.045;
  const tilt = hov && mouse ? Math.max(-0.09, Math.min(0.09, ((I.x - (x + w / 2)) / w) * 0.14)) + Math.sin(G.time * 3.2) * 0.006 : (o.sel ? Math.sin(G.time * 2.4) * 0.012 : 0);
  c.save(); c.translate(x + w / 2, y + h / 2 - lift);
  if (st.l > 0.03) { c.fillStyle = `rgba(0,0,0,${0.32 * Math.min(1, st.l)})`; if (sil) { c.save(); c.translate(-w / 2 + 3, -h / 2 + 3 + lift * 0.7); c.fill(sil); c.restore(); } else c.fillRect(-w / 2 + 3, -h / 2 + 3 + lift * 0.7, w, h); }
  c.rotate(tilt); c.scale(sc, sc); G.liftSc = sc; try { paint(c, -w / 2, -h / 2, w, h); } finally { G.liftSc = 1; } // (liftSc: how much larger than it lies there: what picks whole screen pixels for itself picks them for the thing at rest, G.drawRelic)
  c.restore();
  return lift;
};
// a card somebody offers you (a cache, a strongbox, a hoard, a recruit): one that would evolve a copy of yours says so and glows, as in the shop
G.drawOffer = (c, card, x, y, w, h, o = {}) => G.drawCardFx(c, card, x, y, w, h, RN.s && !o.taken && RN.evolves(card) ? Object.assign({}, o, { label: 'EVOLVES', labelCol: '#7dff8a', halo: null }) : o);
G.drawCardFx = (c, card, x, y, w, h, o = {}) => G.liftFx(c, o.key || card, x, y, w, h, o, !o.item && G.cardPath ? G.cardPath(G.cardDef(card).rarity, w, h) : null, (c2, X, Y) => { // (the card frame's own outline: js/cards.js)
  // a rarity halo rides the card's lift, tilt and scale; on a card, drawCard lays it along the frame's outline, under the frame
  if (o.halo && o.item) { c.globalAlpha = 0.4 + Math.sin(G.time * 5) * 0.3; c.strokeStyle = o.halo; c.lineWidth = 2; c.strokeRect(X - 3, Y - 3, w + 6, h + 6); c.globalAlpha = 1; }
  if (o.item) G.drawItem(c, o.item, X, Y, w, h, G.time); else G.drawCard(c, card, X, Y, w, h, o);
});

// ---------- popups ----------
G.popup = null;
G.showCard = (card, actions = [], extra, opts = {}) => { G.popup = { card, actions, extra, opts }; G.Sfx.play('card'); };
function drawPopup(c, t) {
  const p = G.popup; if (!p) return;
  c.fillStyle = 'rgba(8,4,10,0.78)'; c.fillRect(0, 0, G.W, G.H);
  G.hit(0, 0, G.W, G.H, { click: () => (G.popup = null) });
  if (p.draw) { p.draw(c, t); return; }
  const twin = G.shapes(p.card), sc = (q) => (twin && q ? G.shapeCard(q, p.flip) : q), card = sc(p.card), def = G.cardDef(card), spell = card.kind === 'spell', rar = G.RAR[def.rarity];
  const owned = p.opts.noEvolve ? null : sc(G.evolveTarget(p.card, p.opts.allowOwned)); // (p.flip: the other shape of a shapeshifter)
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
  const tw = PX + PW - 14 - tx;
  const U = G.unitInfo(c, card, tw, { big: true, evolve: owned, chipHits: true, fit: owned ? PH - 24 : PH - 54 }), low = owned && U.h > PH - 54; U.draw(tx, PY + 14); // (low: it reaches down to where the buttons stand, so they go under the two cards)
  { const fl = G.flavorOf ? G.flavorOf(card) : null, y0 = PY + (owned ? 34 + 146 + 18 : 20 + 196 + 16), fw = owned ? 104 * 2 + 26 : 156, fx = owned ? PX + 14 + fw / 2 : PX + 16 + 70, room = PY + PH - 40 - y0; if (fl) G.flavorText(c, fl, fx, y0, fw, { size: 10.5, min: 8, lines: Math.max(1, Math.floor(room / (G.bodyPx('body', 10.5) * 1.2))) }); }
  if (twin) { const bx = low ? PX + 240 : tx + 11, by = PY + PH - 20; G.shapeButton(c, bx, by, 10); if (!low && p.actions.length < 2) G.txt(c, G.unitName(G.UNITS[twin[p.flip ? 0 : 1]], card.tier || 1), bx + 16, by + 0.5, '#c8b8e0', 10, 'left'); G.hit(bx - 16, by - 16, 32, 32, { click: () => { p.flip = !p.flip; G.Sfx.play('cardSelect'); } }); }
  if (p.extra) G.txt(c, p.extra, tx, PY + PH - 44, '#ffd23a', 11);
  const bw = 124; p.actions.forEach((a, i) => G.button(c, a.label, low ? PX + 102 + i * (bw + 8) : PX + PW - 14 - (p.actions.length - i) * (bw + 8) + 8, PY + PH - 32, bw, 24, a.col || '#3d8b4a', () => { G.popup = null; a.fn(); }, { disabled: a.disabled, size: 12 }));
  G.button(c, 'Close', PX + 14, PY + PH - 32, 80, 24, '#5a4a6a', () => (G.popup = null), { size: 11 });
}
G.showItem = (slot, onBuy) => {
  const it = slot.item, info = RN.itemInfo(it);
  G.popup = { draw(c, t) {
    const ox = Math.round((G.W - 640) / 2), oy = Math.round((G.H - 360) / 2);
    G.panel(c, 120 + ox, 70 + oy, 400, 210, '#211826', '#140c10', info.col); G.hit(120 + ox, 70 + oy, 400, 210, { click: () => {} });
    G.drawItem(c, it, 140 + ox, 92 + oy, 90, 124, t);
    G.txt(c, info.name, 246 + ox, 100 + oy, info.col, 15, 'left', true, true);
    { const y2 = G.prose(c, info.desc, 246 + ox, 124 + oy, 256, { h: 84 }), fl = G.flavorOf({ item: it }); if (fl) G.flavorText(c, fl, 246 + ox, Math.min(y2 + 8, 210 + oy), 256, { size: 10, min: 8, lines: 2, align: 'left', rule: 1 }); }
    G.button(c, `Buy $${slot.price}`, 390 + ox, 240 + oy, 110, 26, '#3d8b4a', () => { G.popup = null; onBuy(); }, { disabled: RN.s.money < slot.price, size: 12 });
    G.button(c, 'Close', 140 + ox, 240 + oy, 80, 26, '#5a4a6a', () => (G.popup = null), { size: 11 });
  } };
};
// ---- upgrade gems: a cut of its own per rarity, each a little grander than the last, plus the Prismatic gem that evolves
// a unit of any rarity. Pixel art in the relics' style (the same rim light, foot shadow, faint grain and dark line: G.Art.finish), painted
// for the size it is shown at: whole screen pixels, some 22 to a gem, about as large as a relic's. The twinkle, inner glow, aura, star
// and rainbow move in pictures of their own, each painted when first shown and kept.
G.gemInfo = (g) => (g === 'prismatic' ? { id: 'prismatic', name: 'Prismatic', color: '#e6d6ff' } : G.RAR[g] || G.RAR.common);
{
  const TAU = Math.PI * 2, LOOP = { common: [1, 1], uncommon: [24, 3], rare: [1, 1], epic: [12, 2.4], legendary: [12, 3], mythic: [20, 2.6], prismatic: [36, 5.2] }, kept = new Map(); // (pictures, seconds)
  const ring = (n, r, rot = 0, cx = 16, cy = 16) => Array.from({ length: n }, (_, k) => { const a = rot + (k / n) * TAU; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  const litOf = (pts) => { let mx = 0, my = 0; for (const [a, b] of pts) { mx += a; my += b; } mx = mx / pts.length - 16; my = my / pts.length - 16; const L = Math.hypot(mx, my) || 1; return (-mx - my) / (L * 1.4142); }; // +1 faces the light (top-left)
  const hsl = (h, s, l) => { h = (((h % 360) + 360) % 360) / 30; const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
  // N x N cells for the 32 x 32 the cuts are laid out in; ph: how far the loop is (0..1)
  const paint = (g, N, ph) => {
    const col = G.gemInfo(g).color, sh = G.Art.shade, mk = () => { const cv = document.createElement('canvas'); cv.width = cv.height = N; return [cv, cv.getContext('2d', { willReadFrequently: true })]; }, [body, b] = mk(), [out, o] = mk(), U = 32 / N, after = [];
    const cell = (x, y) => [Math.floor(x / U), Math.floor(y / U)], px = (c, i, j, f) => { if (i < 0 || j < 0 || i >= N || j >= N) return; c.fillStyle = f; c.fillRect(i, j, 1, 1); };
    const each = (f) => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) f((i + 0.5) * U, (j + 0.5) * U, i, j); };
    const inside = (P, x, y) => { let q = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, ay] = P[i], [bx, by] = P[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) q = !q; } return q; };
    const fill = (P, f) => { const X = P.map((q) => q[0]), Y = P.map((q) => q[1]), i0 = Math.max(0, Math.floor(Math.min(...X) / U - 0.5)), i1 = Math.min(N - 1, Math.ceil(Math.max(...X) / U)), j0 = Math.max(0, Math.floor(Math.min(...Y) / U - 0.5)), j1 = Math.min(N - 1, Math.ceil(Math.max(...Y) / U)); b.fillStyle = f; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (inside(P, (i + 0.5) * U, (j + 0.5) * U)) b.fillRect(i, j, 1, 1); }, disc = (cx, cy, r, f) => each((x, y, i, j) => { if (Math.hypot(x - cx, y - cy) < r) px(b, i, j, typeof f === 'function' ? f(x, y) : f); });
    const facet = (P, base, amt, bias = 0) => fill(P, sh(base, litOf(P) * amt + bias));
    const glint = (x, y, big) => after.push(() => { const [i, j] = cell(x, y); for (const [a, e] of big ? [[0, 0], [1, 0], [0, 1], [2, -1], [-1, 2]] : [[0, 0], [1, 0], [0, 1]]) px(o, i + a, j + e, a + e > 1 || a < 0 ? 'rgba(255,255,255,0.75)' : '#ffffff'); });
    const spark = (x, y, r) => after.push(() => { const [i, j] = cell(x, y); if (r < 0) return; px(o, i, j, '#ffffff'); for (let k = 1; k <= r; k++) for (const [a, e] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) px(o, i + a * k, j + e * k, k === r && r > 1 ? 'rgba(255,255,255,0.6)' : '#ffffff'); }); // (a four-armed star of cells, r arms long)
    const aura = (rgb, a) => each((x, y, i, j) => { const d = Math.hypot(x - 16, y - 16); if (d < 15.8) px(o, i, j, `rgba(${rgb},${d < 13.4 ? a : a * 0.5})`); });
    if (g === 'common') { // a plain step-cut stone (emerald cut): flat table and stepped bevels
      const O = [[10, 5], [22, 5], [27, 10], [27, 22], [22, 27], [10, 27], [5, 22], [5, 10]], I = [[13, 10], [19, 10], [22, 13], [22, 19], [19, 22], [13, 22], [10, 19], [10, 13]];
      for (let k = 0; k < 8; k++) facet([O[k], O[(k + 1) % 8], I[(k + 1) % 8], I[k]], col, 0.42);
      fill(I, sh(col, 0.12)); each((x, y, i, j) => { if (inside(I, x, y) && x + y < 31) px(b, i, j, sh(col, 0.32)); }); glint(13.2, 12.6);
    } else if (g === 'uncommon') { // a faceted lozenge that twinkles now and then
      const O = [[16, 2], [28, 16], [16, 30], [4, 16]], I = [[16, 9.5], [21.6, 16], [16, 22.5], [10.4, 16]];
      for (let k = 0; k < 4; k++) facet([O[k], O[(k + 1) % 4], I[(k + 1) % 4], I[k]], col, 0.5);
      fill(I, sh(col, 0.24)); each((x, y, i, j) => { if (inside(I, x, y) && x < 16 && y < 16) px(b, i, j, sh(col, 0.55)); }); glint(13.6, 12.8);
      const tw = Math.sin(ph * TAU); spark(9, 8, tw < 0.15 ? -1 : tw < 0.5 ? 0 : tw < 0.88 ? 1 : 2);
    } else if (g === 'rare') { // a cushion brilliant held in a silver collet by four claws
      const R = ring(8, 14.4, Math.PI / 8), So = ring(8, 10, Math.PI / 8), Si = ring(8, 5, Math.PI / 8), Rd = ring(8, 10 + U * 1.1, Math.PI / 8);
      for (let k = 0; k < 8; k++) fill([R[k], R[(k + 1) % 8], [16, 16]], sh('#a8b2c4', litOf([R[k], R[(k + 1) % 8]]) * 0.5 + 0.1)); fill(Rd, '#232a3a');
      for (let k = 0; k < 8; k++) facet([So[k], So[(k + 1) % 8], Si[(k + 1) % 8], Si[k]], col, 0.55, (k % 2) * 0.06);
      fill(Si, sh(col, 0.26)); each((x, y, i, j) => { if (inside(Si, x, y) && x + y < 32) px(b, i, j, sh(col, 0.52)); }); glint(13, 12.4);
      for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, [i, j] = [Math.round((16 + Math.cos(a) * 11.6) / U) - 1, Math.round((16 + Math.sin(a) * 11.6) / U) - 1]; for (const [p, q, f] of [[0, 0, '#ffffff'], [1, 0, '#dfe6f0'], [0, 1, '#dfe6f0'], [1, 1, '#8a94a8']]) px(b, i + p, j + q, f); } // the claws
    } else if (g === 'epic') { // a round brilliant: crown and star facets round an octagonal table, with a light breathing inside it
      const O = ring(16, 14.2, Math.PI / 16), M = ring(8, 9.6), T = ring(8, 5.6, Math.PI / 8), gl = 0.12 + 0.1 * Math.sin(ph * TAU);
      for (let k = 0; k < 8; k++) { facet([O[(2 * k + 15) % 16], O[2 * k], M[k]], col, 0.5, 0.1); facet([O[2 * k], O[(2 * k + 1) % 16], M[(k + 1) % 8], M[k]], col, 0.5, -0.1); }
      for (let k = 0; k < 8; k++) { facet([M[k], M[(k + 1) % 8], T[k]], col, 0.45, -0.02 + gl * 0.5); facet([T[(k + 7) % 8], M[k], T[k]], col, 0.45, 0.14 + gl * 0.5); }
      fill(T, sh(col, 0.26 + gl)); each((x, y, i, j) => { if (inside(T, x, y) && x + y < 31) px(b, i, j, sh(col, 0.46 + gl)); }); glint(12.8, 11.8);
    } else if (g === 'legendary') { // a large ornate cut in gold filigree, with a warm aura round it
      aura('255,206,90', 0.2 + Math.sin(ph * TAU) * 0.07);
      for (const d of [-1, 1]) each((x, y, i, j) => { const X = (x - 16) * d, q = Math.hypot(X - 9.2, (y - 16) * 0.86); // the side scrolls: a gold bow each, its ends curling in
        if (X > 6 && q < 6 && q > 6 - U * 2.1) px(b, i, j, q > 6 - U * 1.05 ? sh('#d8a030', (16 - y) * 0.02) : '#ffe07a'); });
      const O = [[16, 3.5], [24.2, 9], [24.2, 23], [16, 28.5], [7.8, 23], [7.8, 9]], I = O.map(([p, q]) => [16 + (p - 16) * 0.48, 16 + (q - 16) * 0.5]), rim = O.map(([p, q]) => [16 + (p - 16) * 1.16, 16 + (q - 16) * 1.08]);
      fill(rim, '#140c10'); for (let k = 0; k < 6; k++) facet([O[k], O[(k + 1) % 6], I[(k + 1) % 6], I[k]], col, 0.5);
      fill(I, sh(col, 0.22)); each((x, y, i, j) => { if (inside(I, x, y) && x + y * 0.8 < 28.6) px(b, i, j, sh(col, 0.55)); }); glint(13.2, 11.6);
      for (const y of [2.6, 29.4]) { const i = Math.floor(N / 2) - 1, j = Math.max(1, Math.min(N - 3, Math.round(y / U) - 1)); for (const [p, q, f] of [[0, 0, '#fff4c0'], [1, 0, '#f0c040'], [0, 1, '#f0c040'], [1, 1, '#a86c14']]) px(b, i + p, j + q, f); if (N % 2) { px(b, i + 2, j, '#d8a030'); px(b, i + 2, j + 1, '#8a5610'); } } // a gold bead at each point
    } else if (g === 'mythic') { // a star ruby: a domed cabochon in a black-gold bezel whose six-rayed star breathes and drifts
      aura('255,60,90', 0.16 + Math.sin(ph * TAU) * 0.07);
      disc(16, 16, 14, (x, y) => { const k = ((Math.atan2(y - 16, x - 16) / TAU) * 12 + 24.5) % 12, l = (32 - x - y) / 40; return (k | 0) % 2 ? sh('#d8a03c', l + 0.12) : sh('#7a4a14', l); }); disc(16, 16, 11.2, '#1a0a0c'); // beads round the bezel
      const sa = 0.5 + Math.sin(ph * TAU) * 0.5, sx = 15.4 + Math.sin(ph * TAU) * 0.8, sy = 15.2 + Math.cos(ph * TAU) * 0.5, D = (x, y) => Math.hypot(x - 12.6, y - 12) / 15;
      disc(16, 16, 10, (x, y) => { const d = D(x, y), v = sh(col, d < 0.24 ? 0.42 : d < 0.48 ? 0.16 : d < 0.74 ? -0.1 : -0.38); // a dome in four tones
        let ray = 0; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + 0.2, u = (x - sx) * Math.cos(a) + (y - sy) * Math.sin(a), w = Math.abs((y - sy) * Math.cos(a) - (x - sx) * Math.sin(a)); if (w < U * 0.55) ray = Math.max(ray, 1 - Math.abs(u) / 11); }
        return ray > 0 ? sh(v, Math.min(0.92, (0.35 + ray * 0.6) * (0.72 + sa * 0.28))) : v; });
      spark(sx, sy, sa > 0.6 ? 2 : 1); glint(11.6, 10.4);
    } else if (g === 'prismatic') { // a hexagonal brilliant whose facets run through the whole rainbow, ringed by a rainbow halo
      const hue = ph * 360, O = ring(6, 13, -Math.PI / 2), M = ring(6, 8.4, -Math.PI / 3), T = ring(6, 5, -Math.PI / 2);
      aura('230,214,255', 0.14); each((x, y, i, j) => { const d = Math.hypot(x - 16, y - 16); if (d > 15.6 - U && d < 15.7) px(o, i, j, hsl(hue + ((Math.atan2(y - 16, x - 16) + Math.PI) / TAU) * 360, 0.85, 0.64)); });
      for (let k = 0; k < 6; k++) { const a = O[k], e = O[(k + 1) % 6], m = M[k], ta = T[k], te = T[(k + 1) % 6], h0 = hue + k * 60;
        for (const [P, l, dh] of [[[a, e, m], 0.54, 0], [[a, m, ta], 0.66, 20], [[e, te, m], 0.48, -20], [[ta, m, te], 0.74, 10]]) fill(P, hsl(h0 + dh, 0.9, l + litOf(P) * 0.1)); }
      fill(T, '#eadcff'); each((x, y, i, j) => { if (inside(T, x, y) && x + y < 32) px(b, i, j, '#ffffff'); });
      const s1 = Math.sin(ph * TAU * 2), s2 = Math.sin(ph * TAU * 2 + 2.4); spark(9, 9, s1 < 0.2 ? -1 : s1 < 0.6 ? 0 : s1 < 0.9 ? 1 : 2); spark(23, 21, s2 < 0.2 ? -1 : s2 < 0.7 ? 0 : 1);
    } else fill([[16, 4], [26, 16], [16, 28], [6, 16]], col);
    G.Art.finish(body, { seed: 5, noise: 0.03, grad: 0.05 }); o.drawImage(body, 0, 0); for (const f of after) f(); return out;
  };
  G._clearGems = () => kept.clear();
  G.drawGem = (c, g, x, y, s, t) => {
    if (t == null) t = G.time || 0; const m = c.getTransform(), a = Math.hypot(m.a, m.b) || 1, q = Math.max(1, Math.round((s * a) / 22)), N = Math.max(12, 2 * Math.round((s * a) / q / 2)), L = LOOP[g] || LOOP.common, f = Math.floor(((((t / L[1]) % 1) + 1) % 1) * L[0]), key = g + N + '|' + f; // (q: screen pixels to a cell)
    let cv = kept.get(key); if (!cv) { if (kept.size > 400) kept.clear(); kept.set(key, (cv = paint(g, N, f / L[0]))); }
    const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
    if (Math.abs(m.b) < 1e-4 && Math.abs(m.c) < 1e-4 && m.a > 0 && Math.abs(m.a - m.d) < 1e-3) { const S = N * q, X = Math.round(m.a * (x + s / 2) + m.e - S / 2), Y = Math.round(m.d * (y + s / 2) + m.f - S / 2); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(cv, X, Y, S, S); c.restore(); } else c.drawImage(cv, x, y, s, s);
    c.imageSmoothingEnabled = sm;
  };
}
G.buildGemIcons = () => { G.gemIcon = G.gemIcon || {}; for (const r of [...G.RARITIES.map((q) => q.id), 'prismatic']) G.lazy(G.gemIcon, r, () => { const cv = document.createElement('canvas'); cv.width = cv.height = 22; G.drawGem(cv.getContext('2d'), r, 0, 0, 22, 0); return cv; }); }; // (each made on first use: G.lazy)
{ const mk = G.makeIcons; G.makeIcons = () => { mk(); G.buildGemIcons(); }; } // still images for anything that blits G.gemIcon[...] (22 cells across)
// where the middle of a gem's cut lies in its box (0..1), measured from the picture once: some cuts sit higher or lower than others
const GEM_MID = {};
G.gemMid = (r) => { if (GEM_MID[r]) return GEM_MID[r]; let m = [0.5, 0.5]; try { const n = 96, pad = 24, cv = document.createElement('canvas'); cv.width = cv.height = n + pad * 2; const g = cv.getContext('2d', { willReadFrequently: true }); G.drawGem(g, r, pad, pad, n, 0.4); const d = g.getImageData(0, 0, n + pad * 2, n + pad * 2).data, W = n + pad * 2; let a = W, b = 0, c = W, e = 0;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 200) { if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > e) e = y; } if (b > a) m = [((a + b + 1) / 2 - pad) / n, ((c + e + 1) / 2 - pad) / n]; } catch (e) { /* keep the box's own middle */ } return (GEM_MID[r] = m); };
G.itemFrame = (it) => { if (it.type === 'relic') return G.relicFrame(G.RELICS[it.id]); return [it.type === 'gem' ? (it.rarity === 'prismatic' ? 'mythic' : it.rarity) : it.type === 'scroll' ? 'common' : 'rare', { gem: false, plain: true }]; }; // -> [whose frame, its options]
G.itemPath = (it, w, h) => { if (!G.framePath) return null; const [fr, fo] = G.itemFrame(it); return G.framePath(fr, w, h, fo); }; // (its outline, for its shadow)
G.drawItem = (c, it, x, y, w, h, t, sel) => {
  if (it.type === 'relic') return G.drawRelic(c, G.RELICS[it.id], x, y, w, h, t, sel);
  const col = it.type === 'gem' ? G.gemInfo(it.rarity).color : it.type === 'scroll' ? '#c8b080' : '#6aa8ff';
  // a carved frame (js/cards.js G.drawFrame): a gem's own rarity, wood for a scroll, bronze for the horn
  const fb = G.drawFrame ? G.frameThick(Math.round(w)) : 3;
  if (!G.drawFrame) { c.fillStyle = '#140c10'; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = col; c.fillRect(x, y, w, h); }
  if (sel && G.framePath) { c.save(); c.translate(Math.round(x), Math.round(y)); c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke(G.itemPath(it, w, h)); c.restore(); }
  G.atRest(c, x, y, w, h, (c, x, y) => { // (however it is lifted, its picture keeps its size: user, 28 Dec: "Muster horn art also changes as it is selected like the relics did")
  const gr = c.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, w); gr.addColorStop(0, '#3a2c4a'); gr.addColorStop(1, '#140e1a'); c.fillStyle = gr; c.fillRect(x + fb, y + fb, w - fb * 2, h - fb * 2);
  const s = Math.max(2, Math.floor(w / 24)), bob = Math.sin(t * 2.5) * 2;
  if (it.type === 'gem') { const gs = Math.round(Math.min(w * 0.64, h * 0.5)); const [ox, oy] = G.gemMid(it.rarity); G.drawGem(c, it.rarity, x + w / 2 - gs * ox, y + h * 0.445 - gs * oy + bob, gs, t); } // (it floats midway between the frame's top and the word below)
  else c.drawImage(it.type === 'scroll' ? G.icons.scroll : G.icons.banner, x + w / 2 - 8 * s, y + h / 2 - 8 * s - 6 + bob, 16 * s, 16 * s);
  G.txt(c, it.type === 'gem' ? 'GEM' : it.type === 'scroll' ? 'SCROLL' : 'HORN', x + w / 2, y + h - 12 - Math.max(0, fb - 3), '#fff', Math.max(9, w / 7), 'center', true, true); });
  if (G.drawFrame) { const [fr, fo] = G.itemFrame(it); G.drawFrame(c, fr, x, y, w, h, fo); } // the prismatic gem sits in platinum
};

// ---------- shared HUD + hand strip ----------
G.drawMoney = (c, x, y, size = 16) => { const m = G.moneyShown == null ? RN.s.money : G.moneyShown; c.drawImage(G.icons.coin, x, y - size / 2, size, size); G.txt(c, '$' + Math.round(m), x + size + 4, y, '#ffd23a', size + 2); };
// the collection box the hand lies in: a walnut rim with brass corners round a bed of red velvet. Baked once per size at
// device resolution (soft nap, not pixel noise) and blitted 1:1 when the canvas transform allows
const VELVET = new Map(); G.Mem.addGone(() => VELVET.clear()); // (the last few sizes are kept: a pack's box and a shop's are not the same height)
// (it can be painted in the other thread, js/easel.js: G.velvetId the box's name, G.velvetMake there, G.velvetTake back here, a canvas)
const velvetK = () => Math.max(1, Math.min(4, Math.round((G.S || 3) * 100) / 100)); G.velvetId = (w, h) => `${w}x${h}@${velvetK()}`; G.velvetHere = (w, h) => VELVET.has(G.velvetId(w, h)); G.velvetMake = (S, w, h) => { G.S = S; const d = document.createElement('canvas').getContext('2d'); G.drawVelvet(d, 0, 0, w, h); const cv = VELVET.get(G.velvetId(w, h)); VELVET.clear(); return cv; }; G.velvetTake = (S, w, h, cv) => { if (S === G.S && !G.velvetHere(w, h)) { VELVET.set(G.velvetId(w, h), cv); if (VELVET.size > 4) VELVET.delete(VELVET.keys().next().value); } };
G.stripBox = (y) => [G.W, Math.ceil(G.H - G.handTop(y))]; // (the box round a hand whose strip starts at y, as drawHandStrip has it)
G.drawVelvet = (c, x, y, w, h) => {
  const K = velvetK(), key = G.velvetId(w, h);
  let cv = VELVET.get(key);
  if (!cv) {
    const W = Math.ceil(w * K), H = Math.ceil(h * K); cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const RIM = 9; // (the top rail: as high as the plates that lie on it)
    // the velvet: deep crimson, lighter where the nap catches the light across the middle, darker into the corners
    g.save(); g.scale(K, K);
    const vg = g.createLinearGradient(0, RIM, 0, h); vg.addColorStop(0, '#4a0911'); vg.addColorStop(0.35, '#7c1422'); vg.addColorStop(0.7, '#6a101c'); vg.addColorStop(1, '#3e070e');
    g.fillStyle = vg; g.fillRect(0, RIM, w, h - RIM);
    const sh = g.createRadialGradient(w * 0.42, RIM + (h - RIM) * 0.42, 4, w * 0.42, RIM + (h - RIM) * 0.42, w * 0.55); sh.addColorStop(0, 'rgba(255,110,130,0.13)'); sh.addColorStop(1, 'rgba(255,110,130,0)');
    g.fillStyle = sh; g.fillRect(0, RIM, w, h - RIM);
    for (const [x0, d] of [[0, 1], [w, -1]]) { const sg = g.createLinearGradient(x0, 0, x0 + d * 28, 0); sg.addColorStop(0, 'rgba(10,0,2,0.45)'); sg.addColorStop(1, 'rgba(10,0,2,0)'); g.fillStyle = sg; g.fillRect(Math.min(x0, x0 + d * 28), RIM, 28, h - RIM); }
    g.restore();
    // the nap: fine grain at device resolution, plus soft crushed patches where the pile lies the other way
    const im = g.getImageData(0, Math.ceil(RIM * K), W, H - Math.ceil(RIM * K)), dd = im.data, ih = H - Math.ceil(RIM * K);
    const cw = Math.ceil(W / (14 * K)) + 2, chh = Math.ceil(ih / (10 * K)) + 2, cells = []; let sd = 1234567;
    const rnd = () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x7fffffff; };
    for (let i = 0; i < cw * chh; i++) cells.push(rnd());
    const ixs = new Int32Array(W), sxs = new Float64Array(W), at = (a, b2) => cells[Math.min(chh - 1, b2) * cw + Math.min(cw - 1, a)], up = new Float64Array(cw + 1), dn = new Float64Array(cw + 1); sd |= 0; const KN = 1 / 0x7fffff; // (KN: whole numbers all the way, many times faster: this box is as wide as the screen)
    for (let px = 0; px < W; px++) { const fx = px / (14 * K), ix = fx | 0, tx = fx - ix; ixs[px] = ix; sxs[px] = tx * tx * (3 - 2 * tx); }
    for (let py = 0, i = 0; py < ih; py++) { const fy = py / (10 * K), iy = fy | 0, ty = fy - iy, sy = ty * ty * (3 - 2 * ty); for (let a = 0; a <= cw; a++) { up[a] = at(a, iy) * (1 - sy); dn[a] = at(a, iy + 1) * sy; }
      for (let px = 0; px < W; px++, i += 4) { const ix = ixs[px], sx = sxs[px]; sd = (Math.imul(sd, 1103515245) + 12345) & 0x7fffffff; const n = 1 + ((sd >> 8) * KN - 0.5) * 0.12 + ((up[ix] + dn[ix]) * (1 - sx) + (up[ix + 1] + dn[ix + 1]) * sx - 0.5) * 0.16;
        dd[i] = dd[i] * n; dd[i + 1] = dd[i + 1] * n; dd[i + 2] = dd[i + 2] * n; } }
    g.putImageData(im, 0, Math.ceil(RIM * K));
    g.save(); g.scale(K, K);
    // the box's lip casts a shadow onto the velvet
    const ish = g.createLinearGradient(0, RIM, 0, RIM + 9); ish.addColorStop(0, 'rgba(12,0,3,0.7)'); ish.addColorStop(1, 'rgba(12,0,3,0)'); g.fillStyle = ish; g.fillRect(0, RIM, w, 9);
    // walnut rim: grain, a lit top edge, a dark undercut
    const rg = g.createLinearGradient(0, 0, 0, RIM); rg.addColorStop(0, '#7a4a24'); rg.addColorStop(0.45, '#5a3418'); rg.addColorStop(1, '#2e180a'); g.fillStyle = rg; g.fillRect(0, 0, w, RIM);
    g.globalAlpha = 0.25; for (let gx = 0; gx < w; gx += 3) { g.fillStyle = (gx * 7919) % 5 < 2 ? '#2a1408' : '#8a5a30'; g.fillRect(gx, 1 + ((gx * 31) % 4), 2 + ((gx * 13) % 9), 0.6); } g.globalAlpha = 1;
    g.fillStyle = '#c08a50'; g.fillRect(0, 0, w, 0.8); g.fillStyle = '#140804'; g.fillRect(0, RIM - 0.8, w, 0.8);
    // the rest of the box: the same walnut down both sides and along the bottom (the brass caps go over its corners),
    // each lit on its outer top/left edge with a dark undercut where it meets the velvet, and a soft shadow cast inward
    const SR = 5; // (the sides and bottom slimmer, so the hand keeps its room)
    for (const [x0, d] of [[SR, 1], [w - SR, -1]]) { const ss = g.createLinearGradient(x0, 0, x0 + d * 7, 0); ss.addColorStop(0, 'rgba(12,0,3,0.55)'); ss.addColorStop(1, 'rgba(12,0,3,0)'); g.fillStyle = ss; g.fillRect(Math.min(x0, x0 + d * 7), RIM, 7, h - RIM - SR); }
    { const bs = g.createLinearGradient(0, h - SR, 0, h - SR - 6); bs.addColorStop(0, 'rgba(12,0,3,0.45)'); bs.addColorStop(1, 'rgba(12,0,3,0)'); g.fillStyle = bs; g.fillRect(SR, h - SR - 6, w - SR * 2, 6); }
    for (const [x0, d] of [[0, 1], [w - SR, -1]]) { // the side boards (grain runs down them)
      const sg2 = g.createLinearGradient(x0, 0, x0 + SR, 0); if (d > 0) { sg2.addColorStop(0, '#7a4a24'); sg2.addColorStop(0.5, '#5a3418'); sg2.addColorStop(1, '#2e180a'); } else { sg2.addColorStop(0, '#2e180a'); sg2.addColorStop(0.5, '#5a3418'); sg2.addColorStop(1, '#4a2a12'); }
      g.fillStyle = sg2; g.fillRect(x0, RIM, SR, h - RIM);
      g.globalAlpha = 0.25; for (let gy = RIM; gy < h; gy += 3) { g.fillStyle = (gy * 7919) % 5 < 2 ? '#2a1408' : '#8a5a30'; g.fillRect(x0 + 1 + ((gy * 31) % 3), gy, 0.6, 2 + ((gy * 13) % 9)); } g.globalAlpha = 1;
      g.fillStyle = d > 0 ? '#c08a50' : '#140804'; g.fillRect(d > 0 ? x0 : x0 + SR - 0.8, RIM, 0.8, h - RIM); // the outer edge: lit on the left board, shaded on the right
      g.fillStyle = '#140804'; g.fillRect(d > 0 ? x0 + SR - 0.8 : x0, RIM, 0.8, h - RIM - SR); } // the inner undercut
    { const by = h - SR, bg2 = g.createLinearGradient(0, by, 0, h); bg2.addColorStop(0, '#5a3418'); bg2.addColorStop(1, '#2a1408'); g.fillStyle = bg2; g.fillRect(0, by, w, SR); // the bottom board
      g.globalAlpha = 0.25; for (let gx = 0; gx < w; gx += 3) { g.fillStyle = (gx * 7919) % 5 < 2 ? '#2a1408' : '#8a5a30'; g.fillRect(gx, by + 1 + ((gx * 31) % 3), 2 + ((gx * 13) % 9), 0.6); } g.globalAlpha = 1;
      g.fillStyle = '#a8743a'; g.fillRect(SR, by, w - SR * 2, 0.8); } // its lit top edge, where it meets the velvet
    // brass corner caps with a rivet, on all four corners (mirrored left/right and top/bottom)
    for (const [d, v] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const RIM = v < 0 ? SR - 0.6 : 9; /* (each as thick as the board it holds) */ g.save(); if (d < 0) { g.translate(w, 0); g.scale(-1, 1); } if (v < 0) { g.translate(0, h); g.scale(1, -1); }
      const bg = g.createLinearGradient(0, 0, 10, RIM + 8); bg.addColorStop(0, '#fff0b0'); bg.addColorStop(0.35, '#d8a838'); bg.addColorStop(1, '#7a5418');
      g.fillStyle = '#1a0e04'; g.beginPath(); g.moveTo(0, 0); g.lineTo(17, 0); g.lineTo(17, RIM + 0.6); g.lineTo(7, RIM + 0.6); g.lineTo(0.6, RIM + 8); g.lineTo(0, RIM + 8); g.closePath(); g.fill();
      g.fillStyle = bg; g.beginPath(); g.moveTo(0, 0.6); g.lineTo(16.2, 0.6); g.lineTo(16.2, RIM - 0.3); g.lineTo(6.6, RIM - 0.3); g.lineTo(0, RIM + 6.8); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(0.6, 0.9, 15, 0.6);
      g.fillStyle = '#5a3a10'; g.beginPath(); g.arc(5.5, 3.3, 1.6, 0, 7); g.fill(); g.fillStyle = '#ffe8a0'; g.beginPath(); g.arc(5, 2.8, 0.7, 0, 7); g.fill();
      g.restore(); }
    g.restore();
    VELVET.set(key, cv); if (VELVET.size > 4) VELVET.delete(VELVET.keys().next().value);
  }
  const t = c.getTransform ? c.getTransform() : null;
  if (t && Math.abs(t.b) < 1e-4 && Math.abs(t.c) < 1e-4 && Math.abs(t.a - K) < 0.01 && Math.abs(t.d - K) < 0.01) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(cv, Math.round(t.a * x + t.e), Math.round(t.d * y + t.f)); c.restore(); }
  else { const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = true; c.drawImage(cv, x, y, w, h); c.imageSmoothingEnabled = sm; }
};
// a small engraved brass plate on the box's rail. right: false, x is its left end; true, its right end; 'mid', its middle (never past maxR)
G.brassPlate = (c, txt, x, py, right, maxR = G.W - 21) => {
  c.font = `700 7.5px ${G.FONT_H || G.FONT}`; const w = Math.ceil(c.measureText(txt).width) + 13, h = 8; let px0 = right === 'mid' ? Math.min(maxR - w, x - w / 2) : right ? x - w : x; px0 = Math.round(Math.max(21, Math.min(G.W - 21 - w, px0)));
  // The words stand clear of the plate all round, by whole pixels of the screen: as much over them as under them and their lit lower lip. Where they are nearly as high as the plate it reaches up a hair further, never more than 1.1 (user, 31 Dec: "Unit and
  // spells x/x text should be moved up a tiny amount to not touch the box ui": they stood on its lower edge)
  const m = c.getTransform(), k = Math.hypot(m.c, m.d) || 1, fl = Math.abs(m.b) < 1e-3 && Math.abs(m.c) < 1e-3 && m.a > 0, Y = (v) => (fl ? Math.round(v * k + m.f) : v * k), X = (v) => (fl ? (Math.round(v * m.a + m.e) - m.e) / m.a : v), un = (v) => (fl ? (v - m.f) / k : v / k); c.textBaseline = 'middle';
  const q = c.measureText(txt), ink = (q.actualBoundingBoxAscent + q.actualBoundingBoxDescent) * k, lip = Math.max(1, Math.round(k * 0.3)), y1 = Y(py + h), y0 = Math.min(Y(py), Math.max(Y(py) - Math.round(k * 1.1), Math.round(y1 - ink - lip - (k >= 2.9 ? 4 : k >= 2.5 ? 3 : 2)))), top = y0 + Math.max(0, Math.floor((y1 - y0 - ink - lip) / 2 + 0.01));
  const xa = X(px0), xb = X(px0 + w), ya = un(y0), yb = un(y1), e = 1 / k, f = Math.max(1, Math.round(k * 0.5)) * e, mid = (ya + yb) / 2, ty = un(top + ink / 2);
  if (G._handPlates) G._handPlates.push({ x: px0, y: ya, w, h: yb - ya, txt }); c.fillStyle = '#1a0e04'; c.fillRect(xa - f * 2, ya - f, xb - xa + f * 4, yb - ya + f * 2);
  const bg = c.createLinearGradient(0, ya, 0, yb); bg.addColorStop(0, '#fff0b0'); bg.addColorStop(0.4, '#d8a838'); bg.addColorStop(1, '#7a5418'); c.fillStyle = bg; c.fillRect(xa, ya, xb - xa, yb - ya);
  c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(xa + e, ya + e, xb - xa - e * 2, Math.max(1, Math.round(k * 0.4)) * e);
  for (const rx of [xa + 2.5, xb - 2.5]) { c.fillStyle = '#5a3a10'; c.beginPath(); c.arc(rx, mid, 1.2, 0, 7); c.fill(); c.fillStyle = '#ffe8a0'; c.fillRect(rx - 0.6, mid - 0.9, 0.7, 0.7); }
  G.txt(c, txt, px0 + w / 2, ty + lip * e, 'rgba(255,240,190,0.55)', 7.5, 'center', false, true); // the engraving's lit lower lip
  G.txt(c, txt, px0 + w / 2, ty, '#2a1606', 7.5, 'center', false, true);
};
G.HAND_W = 50; G.HAND_H = 70; // at scale 1; the hand's cards are a little larger than that on every screen (they grow upward, the box with them)
G.handK = () => { const k = G.CARD_K || 1; return k > 1 ? k + 0.14 : 1.22; }; // (user, 30 Dec: "Can increase the size of cards so they are bigger but still within the inventory box UI": 9 % larger again, the box 6 px higher; was + 0.08 and 1.12)  (v0.9.206, user: "See if we can make the cards slightly bigger in our inventory without them touching the top border wood UI": 6 % larger, the box as much higher; was + 0.02 and 1.06)
// how the box is laid out (user, 28 Dec: "make the UI with the inventory and the cards not overlap the little bit that it currently does"): its top rail with the plates on it, 9 high; under it room for the crests of the cards (pad: the cards' top edge under the box's);
// the cards, their feet 8 over the box's. handTop(y): the box's top edge, for a caller's y as drawHandStrip takes it (without one: the box at the foot of the screen). What stands over the box keeps clear of that edge; the Sell button of a picked card takes the 24 px above it
G.handPad = () => (G.handK() < 1.24 ? 14 : 16); G.handTop = (y = G.H - 78) => y - (Math.round(G.HAND_H * G.handK()) - G.HAND_H) - G.handPad();
G.drawHandStrip = (c, t, y, opts = {}) => {
  const s = RN.s, K = G.handK(), nU = s.hand.length, nS = s.spells.length;
  let cw = Math.round(G.HAND_W * K), ch = Math.round(G.HAND_H * K); const TOP = G.handTop(y), y0 = TOP + G.handPad(), ch0 = ch; // (TOP: the box's top edge; y0, ch0: the row at its full size)
  y -= ch - G.HAND_H; // callers give the top of a phone-sized strip; bigger cards grow upward and keep the bottom margin
  // two sections in the box: units from the left, spells against the right end (by the gem pouch), each under its own
  // count plate. Cards keep their size: when the row runs out of room they stack, each partly covering the one before
  // (a fanned hand), and every covered card keeps a sliver a finger can still tap
  const pouch = !opts.onCard && !opts.noGems, L0 = 10, /* (the gem pouch keeps its place at the right end even when empty) */ R0 = G.W - (pouch ? 96 : 10), GAP = 14, FR = cw < 54 ? 4 : cw < 55 ? 5 : 7; // (FR: what two frames side by side take beyond their cards)
  const minS = Math.max(10, Math.ceil(16 / Math.max(0.5, (G.S || 1) / (G.dpr || 1)))); // ~16 css px
  const nat = (n) => (n ? n * (cw + 6) - 6 : 0), room = R0 - L0 - (nU && nS ? GAP : 0), kk = Math.max(0, nU - 1) + Math.max(0, nS - 1);
  let step = cw + 6;
  if (nat(nU) + nat(nS) > room && kk) {
    step = (room - (nU ? cw : 0) - (nS ? cw : 0)) / kk;
    if (step < cw + FR) { const f = (room - kk * FR) / ((kk + (nU ? 1 : 0) + (nS ? 1 : 0)) * cw); if (f >= 0.93) { cw = Math.floor(cw * f); ch = Math.round(ch * f); y += Math.round((ch0 - ch) / 2); step = (room - (nU ? cw : 0) - (nS ? cw : 0)) / kk; } else { const q = (K - 0.06) / K; cw = Math.round(cw * q); ch = Math.round(ch * q); y += Math.round((ch0 - ch) / 2); step = (room - (nU ? cw : 0) - (nS ? cw : 0)) / kk; } } // (a hair too many: all a hair smaller, side by side, rather than each just over the next. Where they must lie over each other, a little smaller too, so that more of each is seen)
    if (step < minS) { const f = Math.max(0.6, (room - kk * minS) / ((nU ? cw : 0) + (nS ? cw : 0))); cw = Math.round(cw * f); ch = Math.round(ch * f); step = (room - (nU ? cw : 0) - (nS ? cw : 0)) / kk; } // (last resort: smaller cards)
  }
  const wS = nS ? cw + (nS - 1) * step : 0, xU = L0, xS = R0 - wS;
  // units on the left, spells on the right, each in the player's own order. Drag a card along the row to move it:
  // it shows where it will land (units among units, spells among spells) and stays there
  const hd = G.handDrag && (s.hand.includes(G.handDrag.card) || s.spells.includes(G.handDrag.card)) && !opts.onCard ? G.handDrag : (G.handDrag = null);
  let hand = s.hand, spells = s.spells;
  if (hd) { const sp = hd.card.kind === 'spell', L = sp ? spells : hand, base = sp ? xS : xU;
    const ti = Math.max(0, Math.min(L.length - 1, Math.round((hd.x - cw / 2 - base) / step))), pv = L.filter((q) => q !== hd.card); pv.splice(ti, 0, hd.card); hd.ti = ti;
    if (sp) spells = pv; else hand = pv; }
  const all = [...hand, ...spells];
  // where each card rests (px) and the part of it left uncovered (sw: its sliver; the last of a section shows whole)
  const px = all.map((cd, i) => (i < hand.length ? xU + i * step : xS + (i - hand.length) * step));
  const sw = all.map((cd, i) => (i === hand.length - 1 || i === all.length - 1 ? cw : Math.min(cw, step)));
  { // the cards slide to their new places (a gap opens where a dragged card will land); a strip just shown snaps into place
    const now = G.time || t, snap = !(G._handLast != null && now - G._handLast >= 0 && now - G._handLast < 0.25), a = snap ? 1 : 1 - Math.exp(-(G.dt || 0.016) * 16); G._handLast = now;
    all.forEach((cd, i) => { cd._dx = snap || cd._dx == null || Math.abs(cd._dx - px[i]) > G.W ? px[i] : cd._dx + (px[i] - cd._dx) * a; if (Math.abs(cd._dx - px[i]) < 0.05) cd._dx = px[i]; });
  }
  G.drawVelvet(c, 0, TOP, G.W, Math.ceil(G.H - TOP)); // the collection box
  // THE SELL BUTTON of a picked card stands on the rail right over it, as wide as it always was, from 2 px over the box down to the card's head: nothing outside the box is ever under it, neither a Take nor a price nor Next Round (user, 28 Dec: "I have still
  // seen some sell scenes ... where the take button is overlapped"; 24 Dec: "Keep the 'sell' button above the units"). The plates stay where they are, it may lie over one. (SB: [x, y, how wide with what is said beside it])
  const sel = G.handSel && all.includes(G.handSel) && !opts.onCard ? G.handSel : null, gm = G.gemSel && s.gems[G.gemSel.gi] === G.gemSel.rar && !opts.onCard && !opts.noGems ? G.gemSel : (G.gemSel = null), WHY = 'Your only unit that fits the team'; let SB = null;
  if (sel) { const no = !RN.canLose(sel); let more = 0; if (no) { c.font = `700 9px ${G.FONT}`; more = Math.ceil(c.measureText(WHY).width) + 14; } SB = [Math.max(4, Math.min(R0 - 80 + 4, px[all.indexOf(sel)] + cw / 2 - 40)), y - 29, 80 + more, more]; /* (its foot just touches the white edge of the picked card: user, 28 Dec: "Sell button can be moved down so its touching the white highlight of the card, just barely"; "Its ok if they overlap things") */ if (SB[0] + SB[2] > G.W - 4) SB[0] = G.W - 4 - SB[2]; }
  else if (gm) SB = [Math.round(G.W / 2 - 176), TOP - 2, 352, 0];
  { // a brass plate on the box's top rail over each section: how many of its slots are taken (amber one short of full, red when full)
    let PE = 21; const plate = (txt, n, max, x, right) => { if (SB && !sel) { /* (Sell lies over a plate that is in its way, and none of them moves for it: user, 28 Dec: "Don't move the units or spells x/x UI when a card is selected to be sold. That is fine with how it would be overlapped before") */ c.font = `700 7.5px ${G.FONT_H || G.FONT}`; const w = Math.ceil(c.measureText(txt).width) + 13, x0 = right === 'mid' ? Math.min(R0 - w, x - w / 2) : x; if (x0 < SB[0] + SB[2] + 3 && x0 + w > SB[0] - 3) { const l = SB[0] - 5 - w, rr = SB[0] + SB[2] + 5; x = l >= PE && (rr + w > G.W - 21 || x0 - l < rr - x0) ? l : rr; right = false; } PE = Math.max(x, x0) + w + 5; } G.brassPlate(c, txt, x, TOP + 0.5, right, R0); }; // (on the rail, within it: clear of whatever stands over the box, and of the cards' crests below)
    const uMax = RN.unitMax ? RN.unitMax() : 10, sMax = RN.spellMax ? RN.spellMax() : 2; G._handPlates = []; // (kept for layout checks)
    plate(`UNITS ${nU}/${uMax}`, nU, uMax, xU + 13, false);
    plate(`SPELLS ${nS}/${sMax}`, nS, sMax, nS ? xS + wS / 2 : R0 - cw / 2, 'mid'); // (centred over the spells)
  }
  let hovI = -1; // the card under the mouse comes to the front, whole. (A finger leaves no hover behind it: a card tapped and let go
  // slips back into the stack, over the card on its left and under the one on its right)
  if (!G.input.ptype || G.input.ptype === 'mouse') all.forEach((card, i) => { if (!hd && G.over(px[i], y, sw[i], ch)) hovI = i; });
  // gem mode: a gem was tapped - eligible units glow, tapping one previews and applies the evolution
  const fits = (cd) => gm && G.gemFits(gm.rar, cd); // a rarity's gem fits that rarity; the prismatic gem fits any card that can still evolve
  const useOn = (cd) => G.showCard(cd, [{ label: 'Use gem', col: '#3d8b4a', fn: () => { RN.useGem(gm.gi, cd); G.gemSel = null; G.Sfx.play('gem'); G.Sfx.play('tierup'); G.toast(`${G.cardDef(cd).name} evolved to Tier ${cd.tier}!`, '#ffd23a'); RN.save(); } }], null, { allowOwned: true });
  const hitOf = [];
  all.forEach((card, i) => {
    const x = px[i]; card._hx = x;
    const tap = () => { if (opts.onCard) return opts.onCard(card); if (gm) { if (fits(card)) useOn(card); else { G.Sfx.play('deny'); G.toast(gm.rar === 'prismatic' ? 'That card can\'t evolve any further' : `This gem evolves ${G.RAR[gm.rar].name.toLowerCase()} units and spells`, '#ffb070'); } return; } G.handSel = G.handSel === card ? null : card; G.Sfx.play('cardSelect'); };
    // press: a tap selects as before; pressing and dragging sideways picks the card up to move it
    const down = () => { if (opts.onCard || gm) return; G.input.drag = { keep: true,
      move: (mx, my) => { if (!G.input.moved) return; if (!G.handDrag) { G.handSel = null; G.Sfx.play('cardSelect'); } G.handDrag = { card, x: mx, y: my, ti: G.handDrag && G.handDrag.ti }; },
      drop: (mx, my, moved) => { const d = G.handDrag; G.handDrag = null; if (!moved || !d) { tap(); return; }
        const L = card.kind === 'spell' ? s.spells : s.hand, from = L.indexOf(card); if (from >= 0 && d.ti != null && d.ti !== from) { L.splice(from, 1); L.splice(d.ti, 0, card); RN.save(); } G.Sfx.play('cardPlace'); },
      cancel: () => { G.handDrag = null; } }; };
    hitOf[i] = { info: card, down, click: tap }; G.hit(x, y, sw[i], ch, hitOf[i]); // (the uncovered sliver: what you see is what you tap)
  });
  if (sel && !hd && G.input.ptype && G.input.ptype !== 'mouse') { const si = all.indexOf(sel); G.hit(px[si], y - 4, cw, ch + 4, hitOf[si]); } // touch: the lifted selected card lies on top, so all of it is its own
  const order = all.map((cd, i) => i).sort((a, b) => (a === hovI) - (b === hovI) || (all[a] === sel) - (all[b] === sel));
  for (const i of order) { const cd = all[i], ok = fits(cd), X = cd._dx;
    if (!(hd && cd === hd.card)) { c.fillStyle = 'rgba(18,0,4,0.42)'; c.fillRect(X + 2, y + 3, cw, ch); // resting in the velvet
      if (i !== 0 && i !== hand.length && step < cw + 2) for (let k = 1; k <= 3; k++) { c.fillStyle = `rgba(14,0,4,${0.13 * k})`; c.fillRect(X - 4 + k, y + 2, 4 - k + 0.5, ch - 3); } } // stacked: a soft shadow on the card beneath
    if (hd && cd === hd.card) { c.save(); c.strokeStyle = 'rgba(255,210,58,0.55)'; c.setLineDash([3, 3]); c.strokeRect(X + 0.5, y + 0.5, cw - 1, ch - 1); c.restore(); continue; } // its landing spot
    const okCol = ok ? (gm.rar === 'prismatic' ? `hsl(${(t * 70 + i * 40) % 360},90%,66%)` : G.RAR[gm.rar].color) : null; // a card the gem can evolve: a pulsing ring of the gem's colour, along the frame's outline and under it
    // (EVOLVE rides on the card itself, a tab of the gem's colour at the foot of its art: inside the card, never over its border)
    G.drawCardFx(c, cd, X, y, cw, ch, { time: t, hover: i === hovI && (G.input.ptype === 'mouse' || !G.input.ptype), sel: cd === sel || ok || cd === opts.selected, dim: (opts.dim && opts.dim(cd)) || (gm && !ok), liftPx: cd === sel ? 0 : 2.5, ring: okCol, ringA: 0.55 + Math.sin(t * 6) * 0.35, label: ok ? 'EVOLVE' : null, labelBg: okCol, labelCol: '#140c10' }); } // (a smaller lift than elsewhere: the rail is right above; a picked one doesn't rise at all, its Sell button sits on its head)
  if (hd) G.drawCardFx(c, hd.card, Math.round(Math.max(2, Math.min(G.W - cw - 2, hd.x - cw / 2))), y - 12, cw, ch, { time: t, hover: true }); // the card in hand, lifted
  if (gm) { // banner: what to do, and how to back out
    const pz = gm.rar === 'prismatic', col = pz ? `hsl(${(t * 70) % 360},90%,66%)` : G.RAR[gm.rar].color, bw = SB[2], bx = SB[0], by = SB[1]; // (on the rail, like Sell: nothing of what stands over the box lies under it)
    c.fillStyle = 'rgba(14,8,16,0.96)'; c.fillRect(bx, by, bw, 20); c.fillStyle = col; c.fillRect(bx, by, 3, 20);
    G.drawGem(c, gm.rar, bx + 8, by + 1.5, 17, t);
    const n = all.filter(fits).length;
    const rn = pz ? '' : G.RAR[gm.rar].name.toLowerCase(), an = /^[aeiou]/.test(rn) ? 'an' : 'a';
    G.txt(c, pz ? (n ? 'Tap any glowing card to evolve it' : 'Nothing can evolve right now') : n ? `Tap ${an} ${rn} card to evolve it` : `No ${rn} cards to evolve yet`, bx + 32, by + 10.5, n ? '#fff' : '#ff9a8a', 11, 'left', true);
    G.button(c, `Sell $${G.gemSell(gm.rar)}`, bx + bw - 124, by + 1, 58, 18, '#b0402a', () => { const pr = RN.sellGem(gm.gi); if (!pr) return; G.gemSel = null; G.soldAt = performance.now(); G.Sfx.play('sell'); RN.save(); G.toast(`${G.gemInfo(gm.rar).name} gem sold for $${pr}`, '#ffd23a'); }, { size: 10 });
    G.button(c, 'Cancel', bx + bw - 62, by + 1, 58, 18, '#5a4a6a', () => (G.gemSel = null), { size: 10 });
  }
  G._handCW = cw;
  if (sel) { const [sbx, sby, sbw, more] = SB; // (where: above)
    if (!RN.canLose(sel)) { // your last unit that fits the team: keep it (selling it would leave nothing to field)
      G.button(c, 'Can\'t sell', sbx, sby, 80, 20, '#5a4a52', () => { G.Sfx.play('deny'); G.toast(RN.s.shop && RN.s.resumeShop ? `Keep one unit that fits your team (${RN.teamMax()}): nothing here that fits is within your gold` : `Keep at least one unit that fits your team size (${RN.teamMax()})`, '#ffb070'); }, { size: 11 });
      c.fillStyle = 'rgba(14,8,16,0.94)'; c.fillRect(sbx + 82, sby + 1.5, more - 2, 13); G.txt(c, WHY, sbx + 80 + more / 2, sby + 8, '#ffb070', 9, 'center', true);
    } else
    G.button(c, `Sell $${G.sellPrice(sel)}`, sbx, sby, 80, 20, '#b0402a', () => { const pr = G.sellPrice(sel); if (!RN.sell(sel)) return; G.handSel = null; G.soldAt = performance.now(); G.Sfx.play('sell'); RN.save(); if (G.onSell) G.onSell(sel, pr); }, { size: 12 }); } // G.onSell: set by the shop while it is on screen (the merchant's quip)
  // gem pouch (right end of the strip): bigger gems, a glow when one can be used now, tap to start evolving
  if (!opts.onCard && !opts.noGems) { // (always there, empty or not: the strip keeps one tidy shape)
    // (kept inside the box's walnut rim and clear of its brass corner cap: 8 px in from the right edge, 7 px up from the bottom)
    const gw = 82, gx0 = G.W - gw - 8, gy0 = y0 - 2, gh = Math.min(ch0 + 4, G.H - 7 - gy0);
    c.fillStyle = 'rgba(20,12,24,0.85)'; c.fillRect(gx0, gy0, gw, gh); c.strokeStyle = 'rgba(201,160,80,0.55)'; c.strokeRect(gx0 + 0.5, gy0 + 0.5, gw - 1, gh - 1);
    G.txt(c, 'GEMS', gx0 + gw / 2, gy0 + 8, '#ffc531', 9, 'center', true, true);
    // the gems lie in the box in rows, like the relics in their panel. The more there are, the closer they lie: past two rows they
    // shrink a little and pile up, each row settling between the stones of the one below it (the front row covers the back ones)
    { const n = s.gems.length, IW = gw - 8, y0 = gy0 + 14, IH = gy0 + gh - 12 - y0, big = Math.min(24, Math.floor(IH / 2)), cols = n <= 6 ? 3 : n <= 12 ? 4 : n <= 20 ? 5 : 6, rows = Math.ceil(n / cols), gs = n <= 6 ? big : Math.max(15, Math.min(big, 22 - (cols - 3) * 1.6)), heap = n > 6;
      const rs = rows > 1 ? Math.min(gs + 1, (IH - gs) / (rows - 1)) : 0, yB = heap ? y0 + IH - gs : y0 + Math.max(0, (IH - gs - (rows - 1) * rs) / 2);
      const spot = s.gems.map((g, i) => { const r = Math.floor(i / cols), m = r === rows - 1 && !heap ? n - r * cols : cols, cs = m > 1 ? Math.min(gs + 1, (IW - gs - (heap ? 5 : 0)) / (m - 1)) : 0, k = i - r * cols, h1 = ((i * 37 + 11) % 7) / 6 - 0.5, h2 = ((i * 53 + 5) % 5) / 4 - 0.5; // r: the row, from the front (bottom) of the box when heaped, from the top when they lie loose
        return heap ? [gx0 + 4 + k * cs + (r % 2 ? 5 : 0) + h1 * 1.6, yB - r * rs + h2 * 1.8] : [gx0 + 4 + (IW - gs - cs * (m - 1)) / 2 + k * cs, yB + r * rs]; });
      const order = s.gems.map((g, i) => i).sort((a, b) => (gm && gm.gi === a) - (gm && gm.gi === b) || (heap ? Math.floor(b / cols) - Math.floor(a / cols) : 0) || a - b);
      for (const i of order) { const g = s.gems[i], [gx, gy] = spot[i], usable = G.gemTargets(g).length > 0, on = gm && gm.gi === i, C = gs / 2;
        if (usable || on) { const gl = c.createRadialGradient(gx + C, gy + C, 2, gx + C, gy + C, C + 4); gl.addColorStop(0, on ? 'rgba(255,255,255,0.7)' : `rgba(255,230,140,${(heap ? 0.2 : 0.3) + Math.sin(t * 4 + i) * 0.12})`); gl.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gl; c.fillRect(gx - 5, gy - 5, gs + 10, gs + 10); }
        if (heap) { c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(gx + C, gy + gs - 1.5, C * 0.8, 2, 0, 0, 7); c.fill(); }
        G.drawGem(c, g, gx, gy + (on ? -3 : 0), gs, t + i * 0.7);
        G.hit(gx - 1, gy - 1, gs + 2, gs + 2, { info: { item: { type: 'gem', rarity: g } }, click: () => { G.gemSel = on ? null : { gi: i, rar: g }; G.handSel = null; G.Sfx.play('cardSelect'); } }); } }
    if (!s.gems.length) { // an empty pouch: two dim sockets waiting for gems
      for (const [dx, dy] of [[-13, 0], [13, 6]]) { const ex = gx0 + gw / 2 + dx, ey = gy0 + 30 + dy; c.strokeStyle = 'rgba(160,140,180,0.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(ex, ey - 8); c.lineTo(ex + 7, ey); c.lineTo(ex, ey + 8); c.lineTo(ex - 7, ey); c.closePath(); c.stroke(); }
      G.txt(c, 'None yet', gx0 + gw / 2, gy0 + gh - 9, '#6e6680', 8, 'center'); }
    else G.txt(c, gm ? 'Pick a card' : 'Tap a gem', gx0 + gw / 2, gy0 + gh - 6, '#a098b0', 8, 'center');
  }
};
G.gemPicker = (gi) => {
  const rar = RN.s.gems[gi], GI = G.gemInfo(rar), info = RN.itemInfo({ type: 'gem', rarity: rar });
  G.popup = { draw(c, t) {
    const ox = Math.round((G.W - 640) / 2), oy = Math.round((G.H - 360) / 2);
    G.panel(c, 70 + ox, 40 + oy, 500, 270, '#211826', '#140c10', GI.color);
    G.hit(70 + ox, 40 + oy, 500, 270, { click: () => {} });
    G.drawGem(c, rar, 88 + ox, 54 + oy, 28, t);
    G.txt(c, info.name, 124 + ox, 68 + oy, GI.color, 15, 'left', true, true);
    const cy0 = Math.max(130 + oy, Math.round((() => { const y2 = G.prose(c, `${info.desc} Tap a card to preview the upgrade.`, 88 + ox, 96 + oy, 464), fl = G.flavorOf({ item: { type: 'gem', rarity: rar } }); return fl ? G.flavorText(c, fl, 88 + ox, y2 + 3, 464, { size: 10, min: 8, lines: 1, align: 'left' }) : y2; })() + 4));
    const ok = G.gemTargets(rar);
    if (!ok.length) G.txt(c, 'Nothing it could evolve yet. Keep it for later.', 88 + ox, cy0 + 16, '#b0a6bc', G.bodyPx());
    ok.forEach((cd, i) => { const x = 88 + ox + i * 66, y = cy0; G.drawCard(c, cd, x, y, 58, 82, { time: t });
      G.hit(x, y, 58, 82, { click: () => G.showCard(cd, [{ label: 'Use gem', fn: () => { RN.useGem(gi, cd); G.Sfx.play('gem'); G.Sfx.play('tierup'); G.toast(`${G.cardDef(cd).name} evolved to Tier ${cd.tier}!`, '#ffd23a'); RN.save(); } }], null, { allowOwned: true }) }); });
    G.button(c, `Sell for $${G.gemSell(rar)}`, 352 + ox, 274 + oy, 100, 24, '#b0402a', () => { const pr = RN.sellGem(gi); G.popup = null; if (!pr) return; G.Sfx.play('sell'); RN.save(); G.toast(`${GI.name} gem sold for $${pr}`, '#ffd23a'); }, { size: 11 });
    G.button(c, 'Close', 460 + ox, 274 + oy, 96, 24, '#5a4a6a', () => (G.popup = null), { size: 11 });
  } };
};
// n things of one size laid out in a tray of w x h: as large as they fit (hi down to lo px), then in more, closer rows; [size, columns, step across, step down]
G.trayGrid = (n, w, h, hi, lo) => {
  for (let z = hi; z >= lo; z--) { const cols = Math.max(1, Math.floor((w + 3) / (z + 3))), rows = Math.ceil(n / cols); if (rows * (z + 2) - 2 <= h) return [z, cols, z + 3, z + 2]; }
  const rows = Math.max(1, Math.floor((h + 2) / (lo + 2))), cols = Math.max(2, Math.ceil(n / rows)); return [lo, cols, Math.min(lo + 3, (w - lo) / (cols - 1)), lo + 2]; };
// look === true: only to look at, in the middle of a choice (no gems spent; the scene behind waits)
G.armyPopup = (look) => { look = look === true; G.popup = { tips: true, hold: look, draw(c, t) {
  const s = RN.s, PX = 20, PY = 16, PW = G.W - 40, PH = G.H - 32, X0 = PX + 14, X1 = PX + PW - 14;
  G.panel(c, PX, PY, PW, PH, '#211826'); G.hit(PX, PY, PW, PH, { click: () => {} });
  // across the top: the name, three plates (the team standard, how many unit and spell cards you hold), Close
  G.txt(c, 'Your Warband', X0 + 2, 41, '#fff', 15, 'left', true, true);
  { const ph = 37, py = 22, cw = Math.min(96, PW - 520), px = (c.font = `700 15px ${G.FONT_H || G.FONT}`, Math.round(X0 + 12 + c.measureText('Your Warband').width)) /* (clear of the name) */, tw = 78, pw = Math.min(200, X1 - cw - 10 - px - 2 * (tw + 6)); G.drawTeamPlate(c, px, py, pw, ph, { max: RN.teamMax(), need: G.teamNeed() }); G.hit(px, py, pw, ph, { info: { status: G.TEAM_TIP } });
    const tile = (x, lab, n, m, col) => { G.panel(c, x, py, tw, ph, '#1c1424', '#0c0a14', '#6a5638'); G.txt(c, lab, x + tw / 2, py + 10, '#cfc6d8', 9, 'center', true, true); G.txt(c, `${n} / ${m}`, x + tw / 2, py + 25, n >= m ? '#ffd23a' : col, 15, 'center', true); };
    tile(px + pw + 6, 'UNITS', s.hand.length, RN.unitMax(), '#ffffff'); tile(px + pw + tw + 12, 'SPELLS', s.spells.length, RN.spellMax(), '#c8a8ff');
    G.button(c, 'Close', X1 - cw, py + 5, cw, 26, '#5a4a6a', () => (G.popup = null), { size: 11 }); }
  // at the foot two trays, the relics' and the gems', each with its own room: more of them stand smaller and in more rows, never over the other tray
  const th = 74, ty = PY + PH - 10 - th, nr = s.relics.length, ng = s.gems.length, W2 = X1 - X0 - 10, gw = Math.round(W2 * Math.max(0.24, Math.min(0.4, 0.34 + (ng - 8) * 0.006 - (nr - 16) * 0.004))), rw = W2 - gw;
  const tray = (x, w, name, list, hi, lo, each) => { G.panel(c, x, ty, w, th, '#17101e', '#0c0a14', '#6a5638'); const keep = G._handPlates; G._handPlates = null; G.brassPlate(c, `${name}${list.length ? ' ' + list.length : ''}`, x + 12, ty - 4, false); G._handPlates = keep;
    if (!list.length) { G.txt(c, 'None yet', x + w / 2, ty + th / 2 + 2, '#7d7490', G.bodyPx(), 'center'); return; }
    const iw = w - 20, ih = th - 18, [z, cols, dx, dy] = G.trayGrid(list.length, iw, ih, hi, lo), rows = Math.ceil(list.length / cols), y0 = ty + 11 + Math.round((ih - (rows * dy - (dy - z))) / 2);
    list.forEach((q, i) => each(q, i, x + 10 + (i % cols) * dx, y0 + ((i / cols) | 0) * dy, z, dx)); };
  tray(X0, rw, 'RELICS', s.relics, 27, 17, (r, i, x, y, z) => { c.drawImage(G.icons[G.RELICS[r].icon], x, y, z, z); G.hit(x - 1, y - 1, z + 2, z + 2, { info: { relic: r } }); });
  tray(X0 + rw + 10, gw, 'GEMS', s.gems, 25, 17, (g, i, x, y, z) => { G.drawGem(c, g, x, y, z, t + i * 0.7); G.hit(x - 1, y - 1, z + 2, z + 2, { info: { item: { type: 'gem', rarity: g } }, click: look ? undefined : () => G.gemPicker(i) }); });
  // between them your cards, units then spells, as large as all of them fit
  const cards = [...s.hand, ...s.spells], n = cards.length, y0 = 67, ch0 = ty - 9 - y0; let k = 1.62 * (G.CARD_K || 1), cw, ch, cols;
  for (;; k -= 0.02) { cw = Math.round(58 * k); ch = Math.round(84 * k); cols = Math.max(1, Math.floor((X1 - X0 + 4) / (cw + 4))); if (Math.ceil(n / cols) * (ch + 7) - 7 <= ch0 || k < 0.5) break; }
  const rows = Math.ceil(n / cols), gy = Math.min(14, 7 + (ch0 - rows * (ch + 7) + 7) / (rows + 1)), top = y0 + (ch0 - rows * ch - (rows - 1) * gy) / 2;
  cards.forEach((cd, i) => { const x = X0 + (i % cols) * (cw + 4), y = Math.round(top + ((i / cols) | 0) * (ch + gy)); G.drawCard(c, cd, x, y, cw, ch, { time: t }); G.hit(x, y, cw, ch, { info: cd }); });
} }; };

// a run begins (chal: under a challenge, js/challenges.js). The one it takes the place of still counts for the save's records
G.newRun = (chal) => { { const d = RN.peek(); if (d && G.Records) G.Records.close(d, d.at && d.at.k === 'over' ? 'lost' : 'left', RN.slot); } if (G.Guide) G.Guide.start(); RN.fresh(); if (chal) RN.s.challenge = chal; RN.clear();
  const open = () => G.go(G.PackScene('unit', RN.starterPack(), { free: true, title: 'Free Starter Pack', after: () => { RN.s.started = true; RN.s.opening = true; RN.save(); G.go(G.fight('tutorial')); } })), told = G.Story && G.Story.prologue(open); if (told) G.go(told); else open(); }; // (what all this is about, once a save and after every won run: js/story.js) // saved from the starter pack on: quitting in the opening battle keeps the run
// the question before it, if the save holds a run that isn't over
G.askNewRun = (c, keep, start) => { const info = RN.saveInfo(), PW = 340, PH = 142, PX = Math.round(G.W / 2 - PW / 2), PY = Math.round(G.H / 2 - PH / 2);
  G.panel(c, PX, PY, PW, PH); c.fillStyle = '#c0402a'; c.fillRect(PX + 4, PY + 4, PW - 8, 2); G.hit(PX, PY, PW, PH, { click: () => {} });
  G.txt(c, 'Start a new run?', G.W / 2, PY + 22, '#ffd23a', 15, 'center', true, true);
  G.prose(c, `Your current run${info ? ` (at ${info.where}, ${info.units} unit${info.units === 1 ? '' : 's'}, $${info.money})` : ''} will be deleted. This can't be undone.`, PX + 18, PY + 45, PW - 36, { col: '#f0e4c8', h: 54 });
  G.button(c, 'Keep my run', PX + 18, PY + PH - 50, 147, 38, '#3d6bff', keep, { size: 15 });
  G.button(c, 'Start new', PX + PW - 165, PY + PH - 50, 147, 38, '#c0402a', start, { size: 15 }); };
// ---------- title: its picture (js/titleart.js), the name (js/title.js) and the buttons ----------
G.TitleScene = () => {
  G.setMusic('town1');
  let confirmNew = false;
  return {
    isTitle: true,
    draw(c, t) {
      G.TitleArt.draw(c, t);
      const pets = G.Pet && G.TitleArt.pets(); if (pets && pets.length) { for (const q of pets) { q.hush = RN.hasSave(); q.roof = q.hush ? 311 + Math.round((G.H - 360) / 2) : 0; } G.Pet.hits(c, t, pets); if (confirmNew) G.Pet.draw(c, t, pets, 0); } // (the wolf by the fire: js/pet.js; before the buttons, which come first where they meet. hush: with a run waiting their row stands where his words would)
      const oy = Math.round((G.H - 360) / 2), y = 88 + oy * 0.8 + Math.sin(t * 1.5) * 3;
      G.drawLogo(c, G.W / 2, y - 6, { w: 484, t });
      G.txt(c, 'Claim the land, card by card', G.W / 2, y + 50, '#f0e4c8', 14, 'center');
      const has = RN.hasSave(), startNew = () => { confirmNew = false; G.newRun(); };
      if (confirmNew && has) { // starting over deletes the run in progress: say so, and make keeping it the easy choice
        c.fillStyle = 'rgba(6,3,8,0.72)'; c.fillRect(0, 0, G.W, G.H); G.hit(0, 0, G.W, G.H, { click: () => {} }); // (eats clicks behind the panel)
        G.askNewRun(c, () => { confirmNew = false; }, startNew);
        G.txt(c, 'v0.9.265', G.W / 2, G.H - 12, '#a098b0', 10, 'center'); return;
      }
      if (has) { // a run in progress: Continue is the big button; New Run sits apart below it, smaller, and asks first
        G.button(c, 'Continue', G.W / 2 - 90, 182 + oy, 180, 36, '#3d6bff', () => G.continueRun(), { size: 15 }); // (js/resume.js)
        G.button(c, 'New Run', G.W / 2 - 60, 240 + oy, 120, 24, '#8a3a2a', () => { const i = RN.saveInfo(); if (i && i.over) { startNew(); return; } confirmNew = true; G.Sfx.play('cardSelect'); }, { size: 11 }); // (a run already lost needs no asking)
      } else G.button(c, 'New Run', G.W / 2 - 80, 186 + oy, 160, 34, '#c0402a', startNew, { size: 15 });
      const fy = (has ? 280 : 232) + oy, row = [['Encyclopedia', '#3d6bff', () => G.Menu.codex()], ['Challenges', '#8a2f4a', () => G.Menu.challenges()], ['Records', '#b07a1c', () => G.Menu.records()], ['Sandbox', '#8a5a2a', () => G.go(G.SandboxScene())], ['Settings', '#5a4a6a', () => G.Menu.settings()]];
      if (G.installPrompt) row.push(['Install app', '#3d8b4a', () => { const p = G.installPrompt; G.installPrompt = null; try { p.prompt(); } catch (e) {} }]);
      const bw = Math.min(G.H > 400 ? 112 : 98, Math.floor((G.W - 18) / row.length) - 7), gx = G.W / 2 - (row.length * bw + (row.length - 1) * 7) / 2; // (five in the room of the four there were before, a hair wider: the picture keeps its own. A tall screen has steps between its letter sizes that need a little more)
      row.forEach(([lab, col, fn], i) => G.button(c, lab, gx + i * (bw + 7), fy, bw, 26, col, fn, { size: 11, as: ['Encyclopedia', bw] })); // (all in letters of one size)
      if (pets && pets.length) G.Pet.draw(c, t, pets, 0); // (the hand and the paw: over the row, where it is low)
      // the three saves, bottom right: small tabs like those of the records page; over them what the chosen one holds
      { const w = 62, h = 22, y = G.H - h - 9; let x = G.W - 8 - RN.slots * (w + 4) + 4; const I = RN.saveInfo(), note = I ? (I.over ? `Fallen at ${I.where}` : `${I.where} · ${I.units} unit${I.units === 1 ? '' : 's'} · $${I.money}`) : 'Empty'; const nz = G.bodyPx('note', 10); G.txt(c, note, G.W - 9, y - 9, I ? '#e8dcc0' : '#a89cb4', nz, 'right'); if (I && I.chal) { c.font = `700 ${nz}px ${G.FONT}`; G.Challenge.icon(c, I.chal.pic, G.W - 9 - c.measureText(note).width - 11, y - 9.5, 14); } /* (a run under a challenge: its icon) */
        for (let k = 1; k <= RN.slots; k++, x += w + 4) { const on = k === RN.slot; G.button(c, `Save ${k}`, x, y, w, h, on ? '#b08a2a' : '#4a3e58', () => { if (!on) RN.useSlot(k); }, { size: 11 }); if (!on && RN.hasSave(k)) { c.fillStyle = '#140c10'; c.fillRect(x + w - 8, y - 2, 6, 6); c.fillStyle = '#ffd23a'; c.fillRect(x + w - 7, y - 1, 4, 4); } } } // (a gold stud: a run waits in there)
      G.txt(c, 'v0.9.265', G.W / 2, G.H - 12, '#a098b0', 10, 'center'); if (G.Menu.slow) G.hit(G.W / 2 - 34, G.H - 22, 68, 22, { click: () => G.Menu.slow() }); // (js/slowlog.js)
    },
  };
};
G.resume = () => {
  if (RN.s.voyage && G.Sea && G.Sea.resume) { G.Sea.resume(); return; } // mid-crossing between levels (js/sea.js)
  const s = RN.s, n = s.map && s.map.nodes ? s.map.nodes.find((q) => q.id === s.node) : null;
  if (s.opening || !s.map) { G.go(G.fight('tutorial')); return; } // quit during the opening battle: fight it again
  if (n && s.inBattle === n.id) { G.go(G.fight(n.type, n.col)); return; } // a battle in progress starts over
  if (n && n.type === 'boss') { // standing on the boss node: it was either beaten (go on to stage clear) or never finished (fight it)
    if (s.bossCleared) { G.go(G.StageClearScene()); return; }
    if (!RN.nextNodes().length) { G.go(G.fight('boss', n.col)); return; }
  }
  if (s.resumeShop && s.shop) G.go(G.ShopScene()); else G.go(G.MapScene());
};

// ---------- booster pack opening ----------
// the Warband button beside the menu's, on every screen that asks the player to choose something (events, treasure, chests, packs):
// a scene asks for it with band: true, or band() -> whether it shows just now
G.bandButton = (c) => { const b = G.scene && G.scene.band; if (!b || G.popup || G.overlay || G.fade || (typeof b === 'function' && !G.scene.band())) return; G.button(c, 'Warband', 31, 3, 84, 22, '#5a4a6a', () => { G.Sfx.play('card'); G.armyPopup(true); }, { size: 12 }); };

G.packCards = (n, full) => { // how large the n cards of a pack are shown, and the air between them (full: how wide they are in the pack; chB: their height before the big screens' share)
  const gap = n > 5 ? 8 : 12 + Math.max(0, Math.min(10, (G.W - 640) / 20)), fit = Math.floor((G.W - 24 - (n - 1) * gap) / n), base = 92 + Math.max(0, G.H - 360) * 0.25, K2 = 1 + ((G.CARD_K || 1) - 1) * 0.6;
  const cwB = Math.min(base, fit), cw = Math.min(full || Math.round(base * K2), fit); return { gap, cw, ch: Math.round(cw * 1.39), chB: Math.round(cwB * 1.39) }; };
// Packs that may be opened soon (the shop's, js/scenes.js): all that their opening shows and that takes longer than a frame to paint is asked of the second painter now (js/easel.js): the borders of the
// cards at the size they lie in the row, by how likely they are, the pack's card back, and the borders the hand will want
G.warmPacks = (packs) => { if (!G.warmFrames) return; const L = [], hand = []; for (const p of packs) { const n = (p.kind === 'relic' ? G.RELIC_PACK.n : p.kind === 'spell' ? 3 : 4) + (RN.has('bigpacks') ? 1 : 0) + (p.jumbo ? 2 : 0), d = G.packDims(p.kind, n), k = G.handK();
    if (p.kind === 'relic') L.push(...['legendary', 'uncommon'].map((r) => [r, d.cw, d.ch, 'item', false, true, null]), ['greater', d.cw, d.ch, 'item', null, false, null]); else { L.push(...G.cardFrames(p.kind, d.cw, d.ch, p.elite ? ['rare', 'epic', 'legendary', 'mythic'] : ['common', 'uncommon', 'rare', 'epic', 'legendary'])); hand.push(...G.cardFrames(p.kind, G.HAND_W * k, G.HAND_H * k, ['common', 'uncommon', 'rare', 'epic', 'legendary'])); }
    L.push(['legendary', d.bw, d.bh, 'back', false, true, null]); if (G.CARD_FRAME === 'pixel') L.push(['mythic', d.cw, 100, 'unit', null, false, null]); /* (G.frameBelow) */ }
  { const [w, h] = G.stripBox(G.H - 78); if (!G.velvetHere(w, h) && G.Easel && G.Easel.on) L.unshift({ velvet: [w, h] }); } // (the box the hand lies in there is of another height)
  G.warmFrames(L.concat(hand)); };
G.packDims = (kind, n) => G.PackScene(kind, Array.from({ length: n }, () => ({ kind })), { dry: true }).dims();
G.PackScene = (kind, cards, o = {}) => {
  if (!o.dry) { G.townMusic(); if (kind === 'unit' && G.Easel) G.Easel.cards(cards.concat(RN.s ? RN.s.hand : [])); } // (their figures: js/easel.js; dry: only asked how large its cards will be, G.warmPacks below)
  let phase = 'pack', pt = 0, sel = -1, done = false, packPopped = false, popS = -1, burst = false, lastHS = null; // (popS: seconds the cut strip has been flying)
  // From the top: the title, the row of cards (RY: its top), under the chosen one its Take, then what it does, over your hand's box. On a screen high enough for it (foot) its flavor line follows, and Skip stands at the foot, in the middle;
  // on a low one Skip stands at the top right, across from Warband, and the flavor line up there between them, in the title's place while a card is chosen. Nothing of it ever moves
  const n = cards.length, TAKE = 27; let gap, cw, ch, x0, RY, stripY, skipY, endY, foot, LIFT = 9.5, bw, bh, BACK = null, FB = []; // (bw, bh: the cards as they stand in the pack, as wide as it holds them, however many there are. They stay as large in the row, unless it has no room for them all side by side; endY: how far down the words may go)
  const lay = () => { stripY = G.handTop(); skipY = stripY - 26; /* (stripY: the box's top edge) */ { const P = pack(); bw = Math.round(P.pw * 0.91); bh = Math.round(bw * 1.39); }
    ({ gap, cw, ch } = G.packCards(n, bw)); foot = 42 + bh + 36 + 62 <= skipY - 4; if (!foot) gap = Math.min(gap, 14); endY = foot ? skipY - 4 : stripY - 1;
    const z = G.bodyPx('body', 10), wide = (G.W - (n * cw + (n - 1) * gap)) / 2 < 127, words = foot ? 65 : (G.bodyDown(z) || z) * 3 * 1.02 + 0.5; LIFT = foot ? (wide ? 6 : 9.5) : wide ? 1 : 4; RY = wide ? 41 + LIFT : foot ? 42 : 38; // (wide: the row reaches under the buttons in the corners, glow and all. 13.5 px over the row stands the glow of a chosen card that evolves)
    const under = (h) => RY + h * 1.02 - LIFT + 12.5 + TAKE + 2, over = under(ch) + words - endY; if (over > 0) { ch = Math.max(92, Math.floor(ch - over / 1.02)); cw = Math.round(ch / 1.39); } else if (foot) RY += Math.round(Math.min(26, -over * 0.3));
    if (cw < bw && cw > bw * 0.95) { bw = cw; bh = ch; } // (so little less: they stand in the pack that size already)
    x0 = (G.W - (n * cw + (n - 1) * gap)) / 2; }; lay();
  // where Take stands: two px and a bit under the lowest line of the chosen card, lifted and grown as liftFx has it (FB: how far its frame hangs below its box, shine: how far what shines round it goes beyond that)
  const takeY = (shine) => { if (FB[0] !== cw || FB[1] !== G.CARD_FRAME) FB = [cw, G.CARD_FRAME, G.frameBelow(cw)]; return Math.ceil(RY + ch * 1.02 - LIFT - 2.7 + (FB[2] + shine) * 1.04 + 3); };
  const isR = kind === 'relic', cdef = (cd) => (isR ? { name: G.RELICS[cd.id].name, desc: G.relicText(cd.id), rarity: 'legendary' } : G.cardDef(cd)), relCard = (c2, cd, X, Y, w, h, t, on) => { const r = G.RELICS[cd.id]; G.drawRelic(c2, r, X, Y, w, h, t, on); G.relicName(c2, r.name, X, Y, w, h); }; // (a relic pack: relics instead of cards)
  const col = G.PACK_COL[isR ? 'relic' : kind], warm = isR ? '255,226,130' : kind === 'spell' ? '150,205,255' : '255,200,120';
  // SOMETHING SPECIAL INSIDE (user, 27 Dec: "Make it so the pack opens up with a special glow / sparkle of the respective color of it's highest rarity, but only if it is an epic or higher"): SPC 1 an epic, 2 a legendary, 3 a mythic, 0 the usual opening.
  // The light that wells out of the cut is of that colour, and stars of it twinkle up out of its mouth until the last card has left. The dearer, the more of it. (Relics have no rarity: theirs stays the usual gold)
  const SPC = o.dry || isR ? 0 : Math.max(0, Math.max(...cards.map((cd) => G.RAR[cdef(cd).rarity].idx)) - 2), TINT = SPC ? G.RARITIES[SPC + 2].color : null, tint = SPC ? [1, 3, 5].map((i) => parseInt(TINT.slice(i, i + 2), 16)).join(',') : warm, stars = []; let owed = 0, mouthNow = 0, SHAFTS = null;
  // (user, 27 Dec: "Lets change the special card pack opening color to come out of the pack rather than surrounding it. Also make it a little more subtle"): it rises from between the lips and nowhere else: a soft fan of light, narrow rays in it that sway a
  // little, and few stars. SHAFTS: both painted once, for a pack 116 wide; their foot is the middle of the mouth
  const shafts = () => { if (SHAFTS) return SHAFTS; const W = 150, H = 176, hb = 45, mk = (f) => { const cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H; const x = cv.getContext('2d'); x.translate(W, H); f(x); x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, 0, 0, -H); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.3, 'rgba(0,0,0,0.62)'); g.addColorStop(0.65, 'rgba(0,0,0,0.2)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-W, -H, W * 2, H); return cv; }, beam = (x, x0, w0, x1, w1, a) => { x.fillStyle = `rgba(${tint},${a})`; x.beginPath(); x.moveTo(x0 - w0, 0); x.lineTo(x1 - w1, -H); x.lineTo(x1 + w1, -H); x.lineTo(x0 + w0, 0); x.fill(); };
    const fan = mk((x) => { for (let i = 1; i <= 14; i++) beam(x, 0, hb * Math.min(1, 0.3 + i * 0.055), 0, (hb + 62) * i / 14, 0.034); }), N = 3 + SPC, rays = mk((x) => { for (let i = 0; i < N; i++) { const q = (i + 0.5) / N * 2 - 1, x0 = q * hb * 0.8, x1 = q * (hb + 46) + (i * 7 % 3 - 1) * 7; for (const k of [1, 0.72, 0.46, 0.22]) beam(x, x0, (2.4 + (i * 5 % 3)) * k, x1, (9 + (i * 5 % 4) * 2.6) * k, 0.085); } }); return (SHAFTS = { fan, rays, W, H }); };
  // (lip: what is behind the front lip of the pack stays behind it)
  const wells = (c, t, y, k, lip) => { if (!SPC || k <= 0.01) return; const S = shafts(), z = pack().pw / 116, a = k * (0.52 + SPC * 0.08) * (0.94 + 0.06 * Math.sin(t * 2.3)); c.save(); lip(); c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true; c.translate(pack().cx, y); c.scale(z, z * (0.72 + 0.28 * k)); c.globalAlpha = a; c.drawImage(S.fan, -S.W, -S.H); if (!G.LOW) { c.globalAlpha = a * 0.8; c.transform(1, 0, Math.sin(t * 0.7) * 0.07, 1, 0, 0); c.drawImage(S.rays, -S.W, -S.H); } c.restore(); };
  const starry = (dt) => { // new stars, out of the mouth
    for (const m of stars) { m.x += m.vx * dt; m.y += m.vy * dt; m.vx *= 1 - dt * 1.3; m.vy *= 1 - dt * 1.1; m.life -= dt; } for (let i = stars.length - 1; i >= 0; i--) if (stars[i].life <= 0) stars.splice(i, 1);
    const on = phase === 'pack' ? pt > POP + 0.06 : pt < OUT, first = on && owed === 0, P = pack(); if (!on) return; owed += dt * (8 + SPC * 6) * (G.LOW ? 0.5 : 1) + (first ? 3 + SPC * 3 : 0);
    for (; owed >= 1.001; owed--) { const life = 0.6 + Math.random() * (0.5 + SPC * 0.15), q = Math.random() * 2 - 1; stars.push({ x: P.cx + q * P.pw * 0.38, y: mouthNow + Math.random() * 3, vx: q * 34 + (Math.random() - 0.5) * 16, vy: -46 - Math.random() * (62 + SPC * 16), life, T: life, s: 1 + Math.random() * (1.3 + SPC * 0.4), ph: Math.random() * 6 }); } };
  const drawStars = (c) => { for (const m of stars) { const q = m.life / m.T, a = Math.min(1, q * 2.2), r = Math.round(m.s * (0.45 + 0.55 * Math.abs(Math.sin(m.ph + m.life * 8))) * 2) / 2, x = Math.round(m.x * 2) / 2, y = Math.round(m.y * 2) / 2; c.fillStyle = `rgba(${tint},${a})`; c.fillRect(x - r - 0.5, y - 0.5, r * 2 + 1, 1); c.fillRect(x - 0.5, y - r - 0.5, 1, r * 2 + 1); if (r >= 2) c.fillRect(x - 1, y - 1, 2, 2); c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(x - 0.5, y - 0.5, 1, 1); } };
  // the reveal: the open pack glides down (DOWN) until its mouth is under the row, each card slides up out of it, hidden by
  // the pack's front until it clears the lip (RISE), then sails to its place and turns over (FLY); STAG: between cards
  // the opening, s: it grows into its place, the blade goes through it from CUT on for SLASH, the strip springs off at POP and the mouth gapes for GAPE; at OPEN the cards come. Each sound is asked for a little ahead of its moment
  // (cue), so that it is heard when it is seen: a phone needs a tenth of a second and more to let one be heard, the screen some 20 ms to show a picture. The slice's bite comes 66 ms into its sound: as the blade is halfway
  const CUT = 0.42, SLASH = 0.085, POP = 0.52, GAPE = 0.34, OPEN = 1.14, cued = {}, cue = (name, at) => { const s = at - lead + 0.035; if (cued[name] || pt + 0.02 < s) return; cued[name] = 1; if (pt < at + 0.12 || name === 'pack') G.Sfx.play(name, { wait: Math.max(0, s - pt) }); };
  // Nothing calls a sound back once it is asked for, so (user, 26 Dec: the cut was heard before it was seen) from the first one on the opening goes by the real clock, however long a picture takes: a frame that hangs makes it leap ahead, never fall behind its sounds.
  // And the device's word on its delay is taken with care (lead): the least it has said since the pack appeared, only three quarters of that, and never more than a tenth of a second. A sound a few hundredths late still seems to belong to what is seen, one that comes before it never does
  let lead = 9, was = 0, skip = false, rush = false; const clock = (dt) => { const now = performance.now(), real = (now - was) / 1000; was = now; lead = Math.min(lead, G.Sfx.lag * 0.75, 0.1); return phase === 'pack' && cued.packSlice ? Math.max(dt, real) : dt; };
  const STAG = n <= 3 ? 0.155 : n <= 4 ? 0.14 : 0.125, DOWN = 0.24, RISE = 0.25, FLY = 0.36, T0 = (i) => DOWN * 0.8 + i * STAG, OUT = T0(cards.length - 1) + RISE, GONE = OUT + 0.42, END = OUT + FLY + 0.32;
  const HOVER = () => (foot ? 3 : 1.5); // how far a card rises under the mouse here (it stays clear of the title)
  const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const back = (v) => { v = Math.max(0, Math.min(1, v)); const k = 1.5; return 1 + (k + 1) * (v - 1) ** 3 + k * (v - 1) ** 2; }; // ease out with a small overshoot
  const lift = cards.map(() => 0), motes = [];
  // once the row lies still, each card is made ready at the size it has in the hand (and as what it would evolve into): the one taken appears there at once. What it takes is asked of the second painter (js/easel.js) before
  let later = isR ? null : cards.map((cd) => (c) => { const k = G.handK(), ev = G.evolveTarget(cd), w = Math.round(G.HAND_W * k), h = Math.round(G.HAND_H * k); G.drawCard(c, ev ? Object.assign({}, cd, { tier: (ev.tier || 1) + 1 }) : cd, G.W / 2 - w / 2, G.H - h + 4, w, h, { time: 0 }); }); if (later) later.n = 0;
  if (later && !o.dry && G.warmFrames) { const k = G.handK(), as = cards.map((cd) => { const ev = G.evolveTarget(cd); return ev ? Object.assign({}, cd, { tier: (ev.tier || 1) + 1 }) : cd; }), F = (cd, w, h) => G.cardFrames(kind, w, h, [G.cardDef(cd).rarity])[0]; later.fr = as.map((cd) => F(cd, G.HAND_W * k, G.HAND_H * k)); later.as = as; const d = (lay(), { cw, ch });
    G.warmFrames(cards.map((cd) => F(cd, d.cw, d.ch)).concat(later.fr)); } // (nearly always there already: G.warmPacks)
  const laterOk = () => { const i = later.as.length - later.length, cd = later.as[i], def = G.UNITS[cd.id]; if (pt > END + 5 || !G.Easel || !G.Easel.on) return true; const a = !def || kind === 'spell' || !def.sprite || G.Easel.face(def.sprite, cd.tier || 1); return G.frameHere(later.fr[i]) && a; };
  // the soft light of a rarity's colour behind a card that lands: painted once at the screen's own pixels (a shadow that wide, drawn afresh sixty times a second, is dear)
  const glows = new Map(), glow = (col2) => { const S = G.S || 1, key = `${col2}|${cw}|${ch}|${S}`; let g = glows.get(key); if (!g) { const m = Math.ceil(26 / S), cv = document.createElement('canvas'); cv.width = Math.ceil((cw + m * 2) * S); cv.height = Math.ceil((ch + m * 2) * S); const x = cv.getContext('2d'); x.setTransform(S, 0, 0, S, 0, 0); x.shadowColor = x.fillStyle = col2; x.shadowBlur = 22; x.fillRect(m + 4, m + 4, cw - 8, ch - 8); glows.set(key, (g = { cv, m, w: cv.width / S, h: cv.height / S })); } return g; };
  function pack() { const pk = Math.min(1.4, 1 + Math.max(0, G.H - 360) / 240), pw = 116 * pk, ph = 164 * pk, cy = G.H / 2 - 8; return { pw, ph, cx: G.W / 2, cy, mouth: cy - ph / 2 + Math.max(5, ph * 0.09) }; }
  const spawnMotes = () => { const P = pack(); for (let i = 0; i < 28; i++) motes.push({ x: P.cx + (Math.random() - 0.5) * P.pw * 0.8, y: P.mouth + Math.random() * 4, vx: (Math.random() - 0.5) * 70, vy: -30 - Math.random() * 80, life: 0.7 + Math.random() * 0.8, max: 1.5, s: Math.random() < 0.3 ? 2 : 1 }); };
  let doneAt = 0; const onward = () => { doneAt = performance.now(); try { (o.after || (() => G.go(G.ShopScene())))(); } catch (e) { if (G.fault) G.fault(e, 'pack'); } }, finish = () => { if (done) return; done = true; G.handSel = null; onward(); }; // (onward: asked again if nothing came of it, see update)
  const take = (cd) => {
    if (isR) { if (done) return; RN.s.relics.push(cd.id); RN.gotRelic(cd.id); G.Sfx.play('relic'); G.toast(`${G.RELICS[cd.id].name} is yours`, '#ffd23a'); RN.save(); finish(); return; }
    const r = RN.addCard(cd);
    if (!r.ok) { G.toast(r.msg, '#ff7a7a'); G.Sfx.play('deny'); return; }
    if (r.merged) { G.Sfx.play('tierup'); G.toast(`${G.cardDef(r.merged).name} evolved to Tier ${r.merged.tier}!`, '#ffd23a'); } else G.Sfx.play('buy');
    RN.save(); finish();
  };
  // THE CARDS IN THE PACK stand in it one behind the other, only their edges showing in its mouth (js/cards.js drawPack): exactly as many as have not left yet. The front one goes first.
  // backPic: a card's back once painted, for all of them
  const gone = (i) => phase !== 'pack' && pt >= T0(i) + RISE * 0.03, leftIn = () => cards.reduce((a, _, i) => a + (gone(i) ? 0 : 1), 0);
  const backPic = () => { const k = G.S || 1, /* (the shop's shelf has the same: G.backPic) */ key = `${bw}|${bh}|${k}`; if (BACK && BACK.key === key) return BACK; const cv = document.createElement('canvas'); cv.width = Math.ceil((bw + 8) * k); cv.height = Math.ceil((bh + 8) * k); const g = cv.getContext('2d'); g.scale(k, k); G.drawCardBack(g, 4, 4, bw, bh, col); return (BACK = { cv, key }); };
  const drawBack = (c, x, y, w, h) => { const kx = w / bw, ky = h / bh, sm0 = c.imageSmoothingEnabled; c.imageSmoothingEnabled = true; c.drawImage(backPic().cv, x - 4 * kx, y - 4 * ky, w + 8 * kx, h + 8 * ky); c.imageSmoothingEnabled = sm0; };
  // the pack, drawn around its centre so it can sway, squash and sink smoothly
  const drawPackAt = (c, t, tear, a, dx, dy, rot, sc, sy, slash, pop) => {
    const P = pack(); if (a <= 0.01) return;
    c.save(); c.globalAlpha = a; c.translate(P.cx + dx, P.cy + dy); c.rotate(rot); c.scale(sc, sc * sy);
    if (G.drawPack) G.drawPack(c, kind, -P.pw / 2, -P.ph / 2, P.pw, P.ph, t, { tear, slash, pop, hover: true, jumbo: o.jumbo, elite: o.elite, n, left: leftIn(), deckW: bw / P.pw, at: sc, light: SPC ? tint : null });
    else G.drawCardBack(c, -P.pw / 2, -P.ph / 2, P.pw, P.ph, col, kind === 'spell' ? 'MAGIC' : 'CREATURE');
    c.restore();
  };
  // only what shows over the front lip of the pack, dy lower than it stands
  const lipOver = (c, dy) => { const P = pack(), L = G.packLip ? G.packLip(P.pw, P.ph) : [[0, 0], [P.pw, 0]], E = L[Math.min(24, L.length - 1)], lx = P.cx - P.pw / 2, ly = P.cy + dy - P.ph / 2; c.beginPath(); c.moveTo(-50, -300); c.lineTo(G.W + 50, -300); c.lineTo(G.W + 50, ly + E[1]); for (let k = L.length - 1; k >= 0; k--) c.lineTo(lx + L[k][0], ly + L[k][1]); c.lineTo(-50, ly + L[0][1]); c.closePath(); c.clip(); };
  return {
    resize: lay, dims: () => (lay(), { cw, ch, bw, bh }),
    mark: () => (done || o.free ? null : { k: 'pack', kind, cards, jumbo: !!o.jumbo, elite: !!o.elite }), // left with a bought pack in hand: it is still there (js/resume.js)
    noQuit: !!o.free, rests: 6, band: () => phase === 'reveal' && !done,
    ready() { // everything this opening shows, painted once while the screen is still black (see making() in the main loop)
      lay(); const P = pack(), at = (f) => (c) => { c.save(); f(c); c.restore(); }, X = P.cx - P.pw / 2, Y = P.cy - P.ph / 2, k = { jumbo: o.jumbo, elite: o.elite, hover: true };
      return [() => backPic(), ...cards.map((cd, i) => (c) => (isR ? relCard(c, cd, x0 + i * (cw + gap), RY, cw, ch, 0) : G.drawCard(c, cd, x0 + i * (cw + gap), RY, cw, ch, { time: 0 }))),
        (c) => G.drawHandStrip(c, G.time, G.H - 78, { noGems: true }), (c) => { if (G.drawPack) { G.drawPack(c, kind, X, Y, P.pw, P.ph, G.time, Object.assign({ tear: 0, slash: 0 }, k)); G.drawPack(c, kind, X, Y, P.pw, P.ph, G.time, Object.assign({ tear: 1, slash: 1, pop: 0.5, n, left: n, deckW: bw / P.pw }, k)); } },
        () => { for (const cd of cards) glow(G.RAR[cdef(cd).rarity].color); takeY(0); if (SPC) shafts(); }, ...Array.from({ length: G.LOGO_STEPS || 0 }, (_, f) => () => G.logoStep(f))].map(at);
    },
    update(dt) {
      dt = clock(dt); pt += dt * (rush && phase === 'reveal' && pt < END ? 7 : 1) /* (a tap: the rest of it in a third of a second, light and all, not in one leap) */; if (popS >= 0) popS += dt; dt = Math.min(dt, 0.05); if (done && !G.fade && G.scene === this && performance.now() - doneAt > 1500) onward();
      if (skip && phase === 'pack' && pt < OPEN && (!cued.packSlice || pt > POP + 0.12)) { pt = OPEN; if (!burst) { burst = true; spawnMotes(); } }
      if (phase === 'pack') { cue('packSlice', CUT - 0.024); cue('packPop', POP); cue('pack', OPEN); }
      if (phase === 'pack' && pt > POP + 0.25 && !burst) { burst = true; spawnMotes(); }
      if (phase === 'pack' && pt > OPEN) { phase = 'reveal'; pt = 0; }
      for (const m of motes) { m.x += m.vx * dt; m.y += m.vy * dt; m.vx *= 1 - dt * 1.5; m.vy = m.vy * (1 - dt * 1.2) + 10 * dt; m.life -= dt; }
      for (let i = motes.length - 1; i >= 0; i--) if (motes[i].life <= 0) motes.splice(i, 1);
      if (SPC) starry(dt);
      cards.forEach((_, i) => { lift[i] += ((sel === i ? LIFT : 0) - lift[i]) * Math.min(1, dt * 14); });
    },
    draw(c, t) {
      lay();
      G.hit(0, 0, G.W, G.H, { click: () => { if (phase === 'reveal' && pt < END) rush = true; if (G.handSel) G.handSel = null; if (sel >= 0 && !done) { sel = -1; G.Sfx.play('cardSelect'); } } }); // tapping nothing puts the picked card (pack or hand) down
      const gr = c.createRadialGradient(G.W / 2, 150, 10, G.W / 2, 150, 380 * Math.max(1, G.W / 640)); gr.addColorStop(0, '#3a2a4a'); gr.addColorStop(1, '#120a16'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
      for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(255,220,150,0.25)'; const yy = (i * 53 - t * 14 * (1 + i % 3)) % G.H; c.fillRect((i * 97 + t * 10) % G.W, yy < 0 ? yy + G.H : yy, 1, 1); }
      const P = pack(), e0 = phase === 'pack' ? 0 : sm(pt / DOWN), sink = phase === 'pack' ? 0 : Math.pow(Math.max(0, Math.min(1, (pt - OUT - 0.02) / 0.5)), 2);
      const lipRow = RY + ch + 10, bump = phase === 'pack' ? 0 : cards.reduce((a, _, i) => { const q = (pt - T0(i)) / RISE; return a + (q > 0 && q < 1 ? Math.sin(q * Math.PI) * 2.5 : 0); }, 0); // (the pack gives a little as each card leaves)
      const packDY = phase === 'pack' ? 0 : -6 + (lipRow - P.mouth + 6) * e0 + bump + sink * (G.H + 40 - lipRow), mouthY = P.mouth + packDY; mouthNow = mouthY;
      const well = !SPC ? 0 : phase === 'pack' ? sm((pt - POP - 0.04) / 0.4) : 1 - sm((pt - OUT + 0.25) / 0.55); // (how much of its light comes out of it)
      if (!SPC) { // a warm bloom that swells as the pack opens and settles once the cards are out
        const b = phase === 'pack' ? sm((pt - POP - 0.03) / 0.34) : 1 - 0.65 * sm(pt / 1.1);
        if (b > 0.01) { const R = 200 * Math.max(1, G.H / 360), bl = c.createRadialGradient(P.cx, mouthY, 4, P.cx, mouthY, R);
          bl.addColorStop(0, `rgba(${warm},${0.32 * b})`); bl.addColorStop(0.45, `rgba(${warm},${0.1 * b})`); bl.addColorStop(1, `rgba(${warm},0)`);
          c.fillStyle = bl; c.fillRect(P.cx - R, mouthY - R, R * 2, R * 2); }
      }
      const titY = 11 + (foot ? Math.round((RY - 42) * 0.5) : 0), quote = !foot && sel >= 0 && !done && phase === 'reveal'; // (quote: the title makes room for the chosen card's flavor line)
      const heads = () => quote || G.txt(c, o.title || (isR ? 'Relic Pack' : `${o.elite ? 'Elite' : o.jumbo ? 'Jumbo' : 'Standard'} ${kind === 'spell' ? 'Magic' : 'Creature'} Pack`), G.W / 2, titY, o.elite ? '#d890ff' : o.jumbo || isR ? '#ffc531' : '#fff', 17, 'center', true, true);
      const flying = popS >= 0 && popS < (G.PACK_POP_T || 1); if (!flying) heads(); // (while the cut strip flies the titles are drawn over it, after the pack)
      const drawMotes = () => { for (const m of motes) { const a = Math.min(1, m.life / 0.4); c.fillStyle = `rgba(255,${kind === 'spell' ? 235 : 225},${kind === 'spell' ? 255 : 160},${a})`; c.fillRect(m.x - m.s / 2, m.y - m.s / 2, m.s, m.s); } if (SPC) drawStars(c); };
      if (phase === 'pack') {
        const intro = sm(pt / 0.28), grow = back(pt / 0.36);
        const sway = Math.sin(Math.max(0, pt - 0.2) * 20) * 0.05 * sm((pt - 0.2) / 0.2) * (1 - sm((pt - CUT - 0.08) / 0.22)); // a gentle rocking that builds, then settles as it tears
        const sl = (pt - CUT) / SLASH, slash = Math.max(0, Math.min(1, sl)), tr = (pt - POP) / GAPE, tear = sm(tr); // a quick slice across the top, then the strip slides off
        if (tr > 0 && !packPopped) { packPopped = true; popS = Math.min(0.03, pt - POP); }
        const pop = popS >= 0 ? Math.min(1, popS / (G.PACK_POP_T || 1)) : null; // the cut strip pops off and flies (on into the reveal: below)
        const squash = 1 - 0.045 * Math.sin(Math.PI * Math.max(0, Math.min(1, tr))), jolt = sl > 0 && sl < 1.6 ? Math.sin(Math.min(1.6, sl) / 1.6 * Math.PI) * 2 : 0; // the pack jolts with the cut
        const dy = (1 - intro) * 36 - 6 * sm((pt - CUT - 0.08) / 0.48); drawPackAt(c, t, tear, intro, jolt, dy, sway, 0.86 + 0.14 * grow, squash, slash, pop);
        wells(c, t, mouthY + dy + 7, well, () => lipOver(c, dy));
        drawMotes(); if (flying) heads();
        G.hit(0, 0, G.W, G.H, { click: () => { skip = true; } }); // (a tap goes straight to the cards; if the blade is on its way already it is seen through first, its sound can't be stopped)
        return;
      }
      if (sink < 1) { drawPackAt(c, t, 1, 1, 0, packDY, 0, 1, 1); wells(c, t, mouthY + 7, well, () => lipOver(c, packDY)); } // the open pack stands under the row, then, empty, drops away
      const lipC = G.packLip ? G.packLip(P.pw, P.ph) : [[0, 0], [P.pw, 0]], clipLip = () => lipOver(c, packDY);
      if (popS >= 0 && popS < (G.PACK_POP_T || 1) && G.drawPack) { // the cut strip finishes its flight where the pack stood (it falls on its own, not with the pack)
        const P2 = pack(); c.save(); c.translate(P2.cx, P2.cy - 6);
        G.drawPack(c, kind, -P2.pw / 2, -P2.ph / 2, P2.pw, P2.ph, t, { tear: 1, slash: 1, pop: popS / G.PACK_POP_T, stripOnly: true, jumbo: o.jumbo, elite: o.elite }); c.restore(); }
      if (flying) heads();
      const lipS = P.cy + packDY + Math.round(-P.ph / 2) + lipC[12][1], B0 = bw / cw; // (lipS: the front lip's lowest point; B0: how much larger a card is in the pack than in the row)
      let at0 = null; for (let i = n - 1; i >= 0; i--) { const cd = cards[i]; // (at0: where the first one lies this very moment; from the back: the one that leaves first stood in front of the others)
        const ts = T0(i), t0 = ts + RISE * 0.94, ur = Math.min(1, (pt - ts) / RISE), u = Math.max(0, (pt - t0) / FLY); if (ur <= 0) continue;
        const e = G.ease(u), tx = x0 + i * (cw + gap) + cw / 2, settle = sm(u);
        const ty = RY + ch / 2 - lift[i] + Math.sin(t * 2 + i) * 1.5 * settle * (1 - lift[i] / LIFT); // (the chosen one is held still, clear of its Take)
        const er = 1 - (1 - ur) * (1 - ur), in0 = lipS - P.pw * 0.112 * (1 - G.packSlice(n - 1 - i, n)), sy1 = lipRow - bh / 2 - 5, sy0 = in0 + bh / 2 + (sy1 - in0 - bh / 2) * er; // up out of the pack's mouth, from where its edge showed...
        const cx = P.cx + (tx - P.cx) * e, cy = sy0 + (ty - sy0) * e - Math.sin(Math.PI * Math.min(1, u)) * 8; // ...and over to its place in the row
        const sc = B0 + (1 - B0) * back(u), rot = Math.sin(Math.min(1, u) * Math.PI) * (i - (n - 1) / 2) * 0.07 + (1 - e) * (i % 2 ? 0.02 : -0.02) * ur, inside = ur < 1;
        if (!cd._o) { cd._o = 1; G.Sfx.play('cardHover'); for (let k = 0; k < 5; k++) motes.push({ x: P.cx + (Math.random() - 0.5) * P.pw * 0.7, y: lipRow, vx: (Math.random() - 0.5) * 50, vy: -40 - Math.random() * 60, life: 0.5 + Math.random() * 0.5, max: 1.5, s: 1 }); }
        const fr = (pt - t0 - FLY * 0.62) / 0.29, flip = sm(fr);
        if (fr > 0 && !cd._s) { cd._s = 1; G.Sfx.play('cardPlace', { i }); }
        const sx = Math.max(0.04, Math.abs(Math.cos(flip * Math.PI))), front = flip > 0.5, sq = 1 + 0.07 * Math.sin(Math.PI * flip);
        const fx = tx - cw / 2, y = ty - ch / 2, settled = flip >= 1 && u >= 1, rar = G.RAR[cdef(cd).rarity];
        const rp = (pt - t0 - FLY * 0.62 - 0.17) / 0.6; // a soft glow of the card's rarity colour blooms behind it as it lands face-up
        if (rp > 0 && rp < 1) { const k = Math.sin(Math.PI * Math.min(1, rp * 1.6)) * (rp < 0.62 ? 1 : 1 - (rp - 0.62) / 0.38);
          const g = glow(rar.color); c.save(); c.globalAlpha = Math.max(0, k) * (rar.idx >= 2 ? 0.9 : 0.55); c.imageSmoothingEnabled = true; c.drawImage(g.cv, fx - g.m, y - g.m, g.w, g.h); c.restore(); }
        if (!settled) {
          c.save(); if (inside) clipLip(); c.translate(cx, cy); c.rotate(rot); c.scale(sc * sx, sc * sq);
          if (front && isR) relCard(c, cd, -cw / 2, -ch / 2, cw, ch, t); else if (front) G.drawCard(c, cd, -cw / 2, -ch / 2, cw, ch, { time: t, sel: sel === i }); else drawBack(c, -cw / 2, -ch / 2, cw, ch);
          c.restore();
        } else if (isR) G.liftFx(c, cd, fx, y, cw, ch, { sel: sel === i, liftPx: HOVER() }, G.itemPath({ type: 'relic', id: cd.id }, cw, ch), (c2, X, Y) => relCard(c2, cd, X, Y, cw, ch, t, sel === i));
        else { const evolve = front && !done && RN.evolves(cd); G.drawCardFx(c, cd, fx, y, cw, ch, { time: t, sel: sel === i, liftPx: HOVER(), evolve, halo: front && !evolve && rar.idx >= 3 ? rar.color : null, haloA: sm((pt - t0 - FLY - 0.05) / 0.55) }); /* (it comes up as the light it landed in goes down) */ }
        if (front && settled) {
          if (!isR && !done && sel !== i && RN.evolves(cd)) G.txt(c, 'EVOLVES!', fx + cw / 2, y + ch + G.frameBelow(cw) + 9, '#7dff8a', 11, 'center', true, true); // (once taken, the card is in the hand: don't flash a false 'evolves'; the chosen card's line below says it)
        }
        if (i === 0) at0 = [fx, y]; if (front && !done) G.hit(fx, y, cw, ch, { info: isR ? { relic: cd.id } : cd, click: () => { sel = sel === i ? -1 : i; G.handSel = null; G.Sfx.play('cardSelect'); } }); // (tap the chosen card again to put it down; one choice up at a time: the pick or a hand card to sell)
      }
      drawMotes();
      if (G.handSel && G.handSel !== lastHS) sel = -1; lastHS = G.handSel; // picking a hand card to sell puts the pack's pick down
      if (o.free && G.Guide && pt > GONE && !done) G.Guide.at('pack', { cards: [x0, RY, n * cw + (n - 1) * gap, ch], card: [x0, RY, cw, ch], flag: cards[0].kind === 'spell' ? null : G.cardBanner(cards[0], x0, RY, cw, ch), live: at0 ? { card: [at0[0], at0[1], cw, ch], flag: cards[0].kind === 'spell' ? null : G.cardBanner(cards[0], at0[0], at0[1], cw, ch) } : null, keep: [[x0, RY, n * cw + (n - 1) * gap, ch]] });
      const clear = pt > GONE, y0 = takeY(5.8) + TAKE + 2, h = endY - y0, yc = foot ? y0 + h * 0.36 : y0 - 7, w = G.W - 40, touch = G.input.ptype && G.input.ptype !== 'mouse'; // (the lines and buttons under the row wait until the pack has dropped away)
      if (sel >= 0 && !done) { // what the chosen card does, and under it what the encyclopedia says of it
        const cd = cards[sel], def = cdef(cd), ev = isR ? null : G.evolveTarget(cd), tcx = x0 + sel * (cw + gap) + cw / 2, tbw = Math.min(cw + 10, 108);
        const line = ev ? `Evolves your ${def.name} to Tier ${(ev.tier || 1) + 1}. ${touch ? 'Hold' : 'Right-click'} the card to preview it.` : def.ability ? `${def.ability.name}: ${G.abDesc ? G.abDesc(def, cd.tier || 1) : def.ability.desc}` : def.desc || '';
        // right under the chosen card, like Buy in the shop, clear of all that shines round it: its white edge, the glow of its rarity, the green one of a card that evolves (drawCard)
        if (lift[sel] > LIFT * 0.7) G.button(c, 'Take', Math.round(tcx - tbw / 2), takeY(ev ? 8 : !isR && G.RAR[def.rarity].idx >= 3 ? 5.8 : 3), tbw, TAKE, '#3d8b4a', () => take(cd), { size: 17 });
        const fl0 = G.flavorOf ? G.flavorOf(isR ? { relic: cd.id } : cd) : null, fl = foot ? fl0 : null, z0 = G.bodyPx('body', 10), GAP = foot ? 2 : 0, flave = (z) => { const m = fl ? G.proseLines(c, fl, w, z).length : 0; return { z, n: m, h: m ? 8 + m * z * 1.2 : 0 }; }; let pf = null, f = null;
        // both at their full size; else the flavor line a step smaller, then both; the very longest a little closer set
        const fits = []; for (const lh of [1.16, 1.02]) for (let z = z0; z && z >= 7.9; z = G.bodyDown(z)) fits.push([z, lh]); if (!foot) fits.sort((a, b) => b[0] - a[0] || b[1] - a[1]); // (on a low screen: closer set before smaller)
        for (const [z, lh] of fits) for (const zf of [z, G.bodyDown(z)]) { if (pf || !zf || zf < 7.9) continue; const q = flave(zf), a = G.proseFit(c, line, w, { h: h - q.h - GAP, lh, size: z, was: 5 }); if (a.z === z && a.h + q.h + GAP <= h + 1) { f = q; pf = a; break; } }
        if (!pf) { pf = G.proseFit(c, line, w, { h, lh: 1.02, was: 8.5 }); const max = Math.max(1, Math.floor((h + 2) / pf.lh)); if (pf.L.length > max) { pf.L = pf.L.slice(0, max); pf.L[max - 1] = pf.L[max - 1].replace(/\s*\S*$/, '') + '\u2026'; pf.h = max * pf.lh; } }
        const top = y0 + (h - pf.h - (f && f.n ? f.h + GAP : 0)) / 2; G.prose(c, '', G.W / 2, top + pf.h / 2, 0, { fit: pf, mid: true, align: 'center', col: ev ? '#ffd23a' : '#d8ecff' }); if (f && f.n) G.flavorText(c, fl, G.W / 2, top + pf.h + GAP + f.z * 0.6, w, { size: 10, min: f.z, z: f.z, lines: f.n, rule: 1 });
        if (!foot && fl0) { const wq = G.W - 242, z = [z0, G.bodyDown(z0)].find((v) => v && G.proseLines(c, fl0, wq, v).length === 1) || G.bodyDown(z0) || z0, m = G.proseLines(c, fl0, wq, z).length; G.flavorText(c, fl0, G.W / 2, m > 1 ? 12 - z * 0.6 : 13, wq, { size: 10, min: z, z, lines: m }); }
      } else if (clear) { G.txt(c, isR ? 'Choose 1 relic' : 'Choose 1 card', G.W / 2, yc, '#e6dcee', G.bodyPx('body', 12), 'center'); if (!G.handSel) G.txt(c, touch ? 'Tap to pick it up · press and hold for details' : 'Click to pick it up · hover or right-click for details', G.W / 2, yc + G.bodyPx('body', 12) * 0.5 + G.bodyPx() * 0.5 + 5, '#b0a8c0', G.bodyPx(), 'center'); }
      const kx = Math.round(G.W / 2 - 50); if (!o.free && clear) { if (foot) G.button(c, 'Skip', kx, skipY, 100, 23, '#7a4a3a', finish, { size: 12 }); else G.button(c, 'Skip', G.W - 88, 3, 84, 22, '#7a4a3a', finish, { size: 12 }); }
      if (later && phase === 'reveal' && pt > END + 0.3 && !done && ++later.n % 7 === 0) { if (!later.length) later = null; else if (laterOk()) { c.save(); later.shift()(c); c.restore(); } } // (under the box, which is drawn over it)
      // your hand: tap a card to sell it while deciding (making room for the pick); no gems here
      if (done) G.drawHandStrip(c, t, G.H - 78, { onCard: () => {} });
      else { G.drawHandStrip(c, t, G.H - 78, { noGems: true }); if (!G.handSel && sel < 0 && clear && RN.s.hand.length + RN.s.spells.length) G.txt(c, 'Tap a card below to sell it', 16, stripY - 7, '#9a90a8', G.bodyPx('note'), 'left'); } // (the hint sits above the UNITS plate)
    },
  };
};

// ---------- map: choose your path left → right ----------
// o.peek: a planning view (opened from the shop): same map, the run and music are left alone; o.close() is called by its Close
// button or a tap outside the board, o.march(go) when the player picks a place there and marches on: it closes the shop, then go()
G.MapScene = (o = {}) => {
  const peek = !!o.peek; let sel = null; // (sel: the node picked in the planning view)
  if (!peek) { RN.s.resumeShop = false; RN.save(); G.townMusic(); }
  if (!peek && G.Easel && G.Easel.on) G.Eight.cards(RN.s.hand); // (your units' pictures for the next fight: the second painter has the time now)
  const B = G.BIOMES[RN.s.stage], nodes = RN.s.map.nodes, next = new Set(RN.nextNodes().map((n) => n.id));
  const skin = !!(G.Skin && G.Skin.mapBackdrop); // (the roomier layout: margins for the war table round the vellum)
  // the board grows with the screen (66 px of scenery each side). Above it a row of wooden plaques (stage, money/team;
  // the top-left corner stays free for the menu button), below it a clear gap, then the warband panel and the prompt
  const FOOT = 42; // footer panels: y from G.H - FOOT to G.H - 6
  let MX, MY, MW, MH; const lay = () => { MX = skin ? 66 : 12; MY = skin ? 48 : 40; MW = skin ? G.W - 132 : G.W - 24; MH = G.H - FOOT - MY - (skin ? 28 : 14); }; lay();
  // a dark wooden name tag with a brass rim (node labels), centred on x or starting at x
  const tag = (c, lab, x, y, col, left, fs = 11) => {
    c.font = `700 ${fs}px ${G.FONT}`; const w = Math.ceil(c.measureText(lab).width) + 10, lx = Math.round(left ? x : x - w / 2), ty = Math.round(y - 8);
    if (G._mapLabels) G._mapLabels.push({ x: lx - 1, y: ty - 1, w: w + 2, h: 18, lab }); // (tests: where the labels landed)
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(lx + 1, ty + 2, w + 2, 17);
    c.fillStyle = '#140c10'; c.fillRect(lx - 1, ty - 1, w + 2, 18); c.fillStyle = '#9a6a24'; c.fillRect(lx, ty, w, 16);
    c.fillStyle = '#3a2414'; c.fillRect(lx + 1, ty + 1, w - 2, 14); c.fillStyle = 'rgba(255,220,160,0.14)'; c.fillRect(lx + 1, ty + 1, w - 2, 1);
    G.txt(c, lab, lx + w / 2, ty + 8.5, col, fs, 'center');
  };
  // where each node's name tag goes: the first spot (below, above, beside, a little off to one side, a step further out)
  // that covers no node and no other tag and stays on screen, clear of the header plaques and the footer; failing that a
  // smaller tag, then a shorter name ('Beast', 'Shop', 'Fort'...), and only as a last resort the least-bad spot
  const SHORT = { 'Wild Beast': 'Beast', Merchant: 'Shop', Fortress: 'Fort', Mystery: '?', 'Treasure Trove': 'Trove', 'Treasure Chest': 'Chest' };
  // where a den's bounty hangs (user, 27 Dec: "placed wherever it isnt overlapping another node, similarly to the node names already. it can be similarly attached, but movable"): always on the rim of its own node, at the bottom if there
  // is room, else a little to one side, further round, or on top; clear of the other nodes, of the notes there already and of the board's edges
  const RIM = [[0, 1], [0.62, 0.86], [-0.62, 0.86], [1, 0.4], [-1, 0.4], [1, -0.3], [-1, -0.3], [0.62, -0.86], [-0.62, -0.86], [0, -1]];
  const hang = (N, n, taken) => { const [x, y] = pos(n), r = 14, on = (R, d, q) => { const dx = Math.max(R.x, Math.min(d[0], R.x + R.w)) - d[0], dy = Math.max(R.y, Math.min(d[1], R.y + R.h)) - d[1]; return Math.max(0, q - Math.hypot(dx, dy)); }; let best = null;
    RIM.forEach(([u, v], i) => { const R = { x: Math.round(x + u * (r + N.w * 0.36) - N.w / 2), y: Math.round(y + v * (r + N.h * 0.32) - N.h / 2), w: N.w, h: N.h }; let k = i * 0.6;
      for (const m of nodes) if (m !== n) { const o = on(R, pos(m), (m.type === 'boss' ? 19 : 14) + (next.has(m.id) ? 7 : 4)); if (o) k += 20 + o * 10; }
      for (const o of taken) { const ox = Math.min(R.x + R.w, o.x + o.w) - Math.max(R.x, o.x) + 2, oy = Math.min(R.y + R.h, o.y + o.h) - Math.max(R.y, o.y) + 2; if (ox > 0 && oy > 0) k += 20 + ox * oy; }
      k += 40 * (Math.max(0, 3 - R.x) + Math.max(0, R.x + R.w - G.W + 3) + Math.max(0, 33 - R.y) + Math.max(0, R.y + R.h - (G.H - FOOT - 2))); if (!best || k < best.k) best = { k, x: R.x, y: R.y }; });
    N.x = best.x; N.y = best.y; };
  const placeTags = (c, list, taken = []) => { // (taken: what else lies there, the bounties' notes)
    const discs = nodes.map((m) => { const [mx, my] = pos(m), r = m.type === 'boss' ? 19 : 14; return { x: mx, y: my, r: next.has(m.id) || m.id === RN.s.node ? r * 1.1 + 7 : r + 4, icon: (m.type === 'boss' ? 26 : 18) / 2 + 1 }; });
    const top = 31, bot = G.H - FOOT - 2, placed = taken.slice(), out = [];
    // ease: a tighter clearance round the other nodes; ownR: in the tightest corners the tag may sit across the rim of its
    // own node (never over its icon, never over another node), like a name plate fixed to it
    const cost = (R, ease, oi, ownR) => {
      let k = 0;
      discs.forEach((d, j) => { const nx = Math.max(R.x, Math.min(d.x, R.x + R.w)), ny = Math.max(R.y, Math.min(d.y, R.y + R.h)), q = (j === oi && ownR ? ownR : d.r - ease) - Math.hypot(nx - d.x, ny - d.y); if (q > 0) k += 10 + q * 10; });
      for (const o of placed) { const ox = Math.min(R.x + R.w, o.x + o.w) - Math.max(R.x, o.x) + 3, oy = Math.min(R.y + R.h, o.y + o.h) - Math.max(R.y, o.y) + 3; if (ox > 0 && oy > 0) k += 10 + ox * oy; }
      k += 50 * (Math.max(0, 2 - R.x) + Math.max(0, R.x + R.w - G.W + 2) + Math.max(0, top - R.y) + Math.max(0, R.y + R.h - bot));
      return k;
    };
    for (const L of list) {
      const { x, y, lab } = L, oi = nodes.indexOf(L.n), H = 18; let best = null;
      const names = SHORT[lab] ? [lab, SHORT[lab]] : / Beast$/.test(lab) ? [lab, 'Beast'] : [lab];
      const passes = [[0, 0], [1.5, 0], [1.5, discs[oi].icon]];
      search: for (let pi = 0; pi < passes.length; pi++) { const [ease, ownR] = passes[pi], own = ownR || discs[oi].r;
        for (const nm of names) for (const fs of [11, 10, 9]) {
          c.font = `700 ${fs}px ${G.FONT}`; const w = Math.ceil(c.measureText(nm).width) + 12;
          const spots = [[x - w / 2, y + own + 1], [x - w / 2, y - own - 1 - H], [x + own + 1, y - H / 2], [x - own - 1 - w, y - H / 2],
            [x + own + 1, y - H / 2 - 10], [x + own + 1, y - H / 2 + 10], [x - own - 1 - w, y - H / 2 - 10], [x - own - 1 - w, y - H / 2 + 10],
            [x - 10, y + own + 1], [x - w + 10, y + own + 1], [x - 10, y - own - 1 - H], [x - w + 10, y - own - 1 - H],
            [x - w / 2, y + own + 9], [x - w / 2, y - own - 9 - H], [x + own - 4, y + own - 6], [x - own + 4 - w, y + own - 6], [x + own - 4, y - own + 6 - H], [x - own + 4 - w, y - own + 6 - H]];
          if (!ownR) for (const d of [own + 1, own + 10, own + 20]) for (let a = 0; a < 12; a++) { const ca = Math.cos(a * Math.PI / 6), sa = Math.sin(a * Math.PI / 6), px = x + ca * d, py = y + sa * d; // (then a ring of spots further out)
            spots.push([px - w / 2 + ca * w / 2, py - H / 2 + sa * H / 2]); }
          for (let i = 0; i < spots.length; i++) { const R = { x: Math.round(spots[i][0]), y: Math.round(spots[i][1]), w, h: H }, k = cost(R, ease, oi, ownR) + i * 0.01 + (11 - fs) * 0.2 + (nm !== lab ? 1 : 0) + pi;
            if (!best || k < best.k) best = { R, k, nm, fs }; if (k < 5) break search; }
        } }
      placed.push(best.R); out.push(Object.assign({}, L, best));
    }
    G._mapTags = out.map((o) => ({ id: o.n.id, lab: o.nm, fs: o.fs, k: o.k, R: o.R })); // (tests)
    return out;
  };
  // a wooden plaque sized to its contents (G.panel: the skin's wood frame with brass corners)
  const plaque = G.plaque;
  const pos = (n) => [MX + 38 + n.col * ((MW - 76) / 7), MY + 22 + n.y * (MH - 44)];
  const AIR = { windAt: (t) => 0.8 + 0.3 * Math.sin(t * 0.6), windDir: 1, windDrift: (t) => t * 0.8 }; // (for the flags on the table)
  const ICON = { camp: 'tent', battle: 'club', elite: 'castle', event: 'question', tame: 'paw', shop: 'shop', special: 'shop', boss: 'skull', trove: 'lonechest', chest: 'lonechest' }; // (treasure: one icon; trove or lone chest is found out on arrival)
  const iconOf = (n) => (n.type === 'boss' && RN.s.stage >= G.BIOMES.length - 1 && G.icons.finalskull ? 'finalskull' : ICON[n.type]); // (the last boss of all has a mark of his own: js/bossnode.js)
  const NAME = { camp: 'Camp', battle: 'Battle', elite: 'Fortress', event: 'Mystery', tame: 'Wild Beast', shop: 'Merchant', special: 'Merchant', boss: 'BOSS', trove: 'Treasure', chest: 'Treasure' };
  // (a treasure node explains nothing: user, 27 Dec: "Treasure doesn't need to explain anything when hovering it", "Make the treasure icon just say 'Treasure'": its name and no more)
  // every other one says in a line or two what it is, as the dens show their beast (user, 31 Dec: "Click and hold on a note should give a brief description like tame notes currently do")
  const WG = (k) => G.WIN_GOLD[k] != null ? G.WIN_GOLD[k] : G.WIN_GOLD.battle, debt = () => (G.chal('gold') ? ' less the war debt' : ''), SAYS = {
    camp: ['Our camp', '#8fc4ff', () => 'This stage\'s march began here.'], battle: ['Battle', '#ffe9b8', () => `An enemy army holds this ground. Winning pays $${WG('battle')}${debt()}, and Snik opens his shop.`],
    elite: ['Fortress', '#ff9a6a', () => `A harder fight, behind walls. Winning pays $${WG('elite')}${debt()}, and there is a strongbox inside.`], event: ['Mystery', '#d0a8ff', () => 'A random event. It could be luck, it could be trouble.'],
    shop: ['Merchant', '#ffd23a', () => 'No fight. A traveling merchant with rarer goods: epic and better cards are 3× as likely.'], tame: ['Wild Beast', '#9fe08a', () => 'A beast\'s den. Beat the beast, then tame it or claim its bounty.'],
    boss: ['Boss', '#ff6a5a', () => (RN.s.stage >= G.BIOMES.length - 1 ? 'The throne itself. Whoever sits on it has to fall.' : `Whoever rules this land. Win, and stage ${G.BIOMES[RN.s.stage].stage} is ours.`)], chest: ['Treasure', '#ffd23a', () => ''] }; SAYS.special = SAYS.shop; SAYS.trove = SAYS.chest;
  const said = new Map(), saysOf = (n) => { const S = SAYS[n.type]; if (!S) return null; const had = n.type !== 'camp' && RN.s.visited.includes(n.id) && RN.s.inBattle !== n.id && (n.type !== 'boss' || RN.s.bossCleared), id = RN.s.stage + n.type + had; let v = said.get(id); if (!v) said.set(id, (v = { status: { k: 'node_' + n.type + (had ? '_had' : ''), pol: 0, name: S[0], col: S[1], desc: had ? 'Taken. This ground is ours.' : S[2](), icon: G.icons[iconOf(n)] } })); return v; }; // (one object each: what is shown must not flicker)
  // the card a beast den offers (the tier you would tame); one stable object per den, so hover details don't flicker
  const dens = new Map(), denCard = (n) => {
    if (n.type !== 'tame' || !n.beast || !G.UNITS[n.beast] || RN.s.visited.includes(n.id)) return null;
    let cd = dens.get(n.id); if (cd && cd.id === n.beast) return cd;
    const tier = Math.min(G.topTier(), G.tameTier ? G.tameTier(RN.s.stage, n.beast) : 1); // you tame it at the tier you fight it
    cd = { id: n.beast, kind: 'unit', tier, uid: 'den_' + n.id, noEv: true, bounty: G.Bounty ? G.Bounty.of(n) : null }; dens.set(n.id, cd); return cd;
  };
  const labOf = (n) => { const den = denCard(n); return den ? `${G.RAR[G.UNITS[den.id].rarity].name} Beast` : NAME[n.type]; };
  // the planning view: a tap picks a place you can reach; a second tap on it, or 'March on', leaves the shop for it (o.march: js/scenes.js)
  const choose = (n) => { if (sel === n) march(); else { sel = n; G.Sfx.play('cardSelect'); } }, march = () => { const n = sel; if (n && o.march) o.march(() => enter(n)); };
  const enter = (n) => { if (G.fade && G.fade.next) return; // (already on the way)
    const fight = n.type === 'battle' || n.type === 'elite' || n.type === 'boss' || n.type === 'tame';
    RN.s.node = n.id; if (!RN.s.visited.includes(n.id)) RN.s.visited.push(n.id); RN.s.inBattle = fight ? n.id : null; RN.save(); G.Sfx.play('place');
    if (n.type === 'battle' || n.type === 'elite' || n.type === 'boss' || n.type === 'tame') G.go(G.fight(n.type, n.col));
    else if ((n.type === 'trove' || n.type === 'chest') && G.TreasureScene) G.go(G.TreasureScene(n)); // js/treasure.js
    else if (n.type === 'shop' || n.type === 'special') { RN.newShop(true); RN.s.afterShop = 'map'; G.go(G.ShopScene()); }
    else if (G.startEvent) G.startEvent(); else G.go(G.EventScene()); // '?': a registered event (js/events.js), incl. ambushes and mimic chests (js/ambush.js)
  };
  // the nodes and paths in map pixels, for the map art (js/mapart.js) to keep its landmarks clear of them; rebuilt only
  // when the board changes size
  let geoK = null, geoV = null; const nodeSig = nodes.map((n) => n.col + ',' + Math.round(n.y * 997)).join(';'), sigSeed = [...nodeSig].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) | 0, 7);
  const mapGeo = () => { const k = MW + 'x' + MH; if (k !== geoK) { geoK = k; const P0 = (n) => { const [px, py] = pos(n); return [px - MX, py - MY]; };
      geoV = { key: RN.s.stage + ':' + sigSeed, seed: sigSeed & 0xffff, nodes: nodes.map((n) => P0(n).concat(n.type === 'boss' ? 19 : 14)),
        edges: RN.s.map.edges.map(([a, b]) => { const na = nodes.find((n) => n.id === a), nb = nodes.find((n) => n.id === b); return na && nb ? P0(na).concat(P0(nb)) : null; }).filter(Boolean) }; }
    return geoV; };
  G.WarMap.prep(RN.s.stage, MX, MY, MW, MH, mapGeo()); // (painted in slices while the last scene fades)
  return { isMap: true, rests: 2,
    resize: lay,
    draw(c, t) {
      lay();
      G.WarMap.draw(c, RN.s.stage, t, MX, MY, MW, MH, mapGeo()); // the war table and the inked vellum on it (js/mapart.js)
      if (peek) { G.hit(0, 0, G.W, G.H, { click: () => o.close && o.close() }); G.hit(MX - 8, MY - 8, MW + 16, MH + 16, { click: () => { sel = null; } }); } // a tap outside the board closes the peek
      { // header: the stage on a plaque right of the menu button (x 0-28 stays free for it); money and team on one at the right
        const title = `Stage ${B.stage} · ${B.name}`; c.font = `700 13px ${G.FONT_H}`; const tw = Math.ceil(c.measureText(title).width);
        plaque(c, 32, 3, tw + 26, 32); G.txt(c, title, 45, 19.5, '#ffe9b0', 13, 'left', true, true); if (RN.s.challenge) { const x = 32 + tw + 26 + 4; plaque(c, x, 3, 32, 32); G.Challenge.mark(c, x + 16, 19, 19, x, 3, 32, 32); } // (js/challenges.js)
        const m = G.moneyShown == null ? RN.s.money : G.moneyShown, team = String(RN.teamMax());
        c.font = `700 15px ${G.FONT}`; const mw = 17 + Math.ceil(c.measureText('$' + Math.round(m)).width); const tmw = 17; // (the standard)
        const pw = 12 + mw + 19 + tmw + 12, px = Math.round(G.W - 6 - pw); plaque(c, px, 3, pw, 32);
        G.drawMoney(c, px + 12, 19.5, 14);
        c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(px + 12 + mw + 9, 10, 1, 18); c.fillStyle = 'rgba(255,220,160,0.18)'; c.fillRect(px + 12 + mw + 10, 10, 1, 18);
        G.drawTeamBanner(c, px + 12 + mw + 19 + tmw / 2, G.bannerTop(tmw, 2, 32), tmw, team, { sway: Math.sin(t * 1.8) }); G.hit(px + 12 + mw + 12, 3, tmw + 14, 32, { info: { status: G.TEAM_TIP } }); // your team size on its war banner, inside the plaque
      }
      for (const [a, b] of RN.s.map.edges) {
        const na = nodes.find((n) => n.id === a), nb = nodes.find((n) => n.id === b), [x1, y1] = pos(na), [x2, y2] = pos(nb);
        const walked = RN.s.visited.includes(a) && RN.s.visited.includes(b), live = a === RN.s.node;
        const d = Math.hypot(x2 - x1, y2 - y1);
        // a pale line on the land, and dark steps on it: seen at a glance on every one of the nine maps
        const n = Math.max(2, Math.round((d - 26) / 6.5)); G.Kept.still(c, 'way' + a + '-' + b, [x1, y1, x2, y2, walked, live].join(), Math.min(x1, x2) - 4, Math.min(y1, y2) - 4, Math.abs(x2 - x1) + 8, Math.abs(y2 - y1) + 8, (c) => { for (let pass = 0; pass < 2; pass++) for (let i = 0; i <= n; i++) { const q = (13 + (d - 26) * i / n) / d, px = Math.round(x1 + (x2 - x1) * q) - 1, py = Math.round(y1 + (y2 - y1) * q) - 1;
          if (!pass) { c.fillStyle = live ? 'rgba(255,236,170,0.8)' : 'rgba(255,244,218,0.62)'; c.fillRect(px - 1, py - 1, 5, 5); } else { c.fillStyle = walked ? '#a81c10' : live ? '#2a1608' : '#4a2f18'; c.fillRect(px, py, 3, 3); } } });
      }
      const labels = [], notes = [], flags = []; G._mapLabels = []; G._mapNodes = [];
      for (const n of nodes) {
        const [x, y] = pos(n), cur = n.id === RN.s.node, can = next.has(n.id), vis = RN.s.visited.includes(n.id);
        const r = n.type === 'boss' ? 19 : 14, pul = can ? 1 + Math.sin(t * 5) * 0.1 : 1; G._mapNodes.push({ id: n.id, x, y, r });
        if (can || (cur && n.type === 'boss' && !next.size && !peek && !RN.s.bossCleared)) { // where you can go glows, so it reads at a glance
          const gl = c.createRadialGradient(x, y, r * 0.6, x, y, r + 15); gl.addColorStop(0, `rgba(255,214,80,${0.45 + Math.sin(t * 5) * 0.12})`); gl.addColorStop(1, 'rgba(255,214,80,0)');
          c.fillStyle = gl; c.beginPath(); c.arc(x, y, r + 15, 0, 7); c.fill(); }
        c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(x + 2, y + r * 0.8, r, r * 0.4, 0, 0, 7); c.fill();
        c.fillStyle = '#140c10'; c.beginPath(); c.arc(x, y, r * pul + 2, 0, 7); c.fill();
        const own = vis && RN.s.inBattle !== n.id && (n.type !== 'boss' || RN.s.bossCleared), here = cur && !(own && n.type !== 'camp'); /* (taken: dark, our flag on it, a beaten boss as well (user, 28 Dec: "I want it greyed with the flag"); here: what lies under us is lit only as long as it isn't done with. User, 28 Dec: "Ensure that the node that has just been visited is greyed out when youre selecting the next one in both graphics settings") */ c.fillStyle = here ? '#ffd23a' : can ? '#fff4dc' : vis ? '#8a7658' : '#d2bc90'; c.beginPath(); c.arc(x, y, r * pul, 0, 7); c.fill();
        if (can) { const on = sel === n; if (on) { c.strokeStyle = '#140c10'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, r * pul + 5, 0, 7); c.stroke(); } c.strokeStyle = on ? G.sg('#7dff8a') : '#ffd23a'; c.lineWidth = on ? 3.5 : 2; c.beginPath(); c.arc(x, y, r * pul + (on ? 5 : 4), 0, 7); c.stroke(); }
        const ik = iconOf(n), DS = G.S || 1, dz = Math.floor(34 * DS / 42), s = ik === 'finalskull' ? (dz > 1 ? 42 * dz / DS : 33) : /* (horns and all inside the ring, each of its pixels as large as the next. User, 31 Dec: "Boss node looks good, but make sure it fits within the node") */ n.type === 'boss' ? 26 : n.type === 'camp' ? 20 : own ? 24 : 18; /* (taken: larger, so that it is seen round the flag that lies on it) */ c.globalAlpha = can || here || ik === 'finalskull' ? 1 : own ? 0.95 : 0.65; c.drawImage(G.icons[ik], Math.round((x - s / 2) * DS) / DS, Math.round((y - s / 2) * DS) / DS, s, s); c.globalAlpha = 1; if (own && !here && n.type !== 'camp') { c.fillStyle = 'rgba(16,8,14,0.38)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } if (own && n.type !== 'camp') flags.push([x, y, r, n]); /* (the camp we start from is ours anyway: its tent is blue and bears no flag. User, 27 Dec) */
        const den = denCard(n); // a beast den: ring in the beast's rarity colour; hover / hold shows the card you can tame
        if (den) { c.strokeStyle = G.RAR[G.UNITS[den.id].rarity].color; c.lineWidth = 1.5; c.globalAlpha = can || here ? 1 : 0.7; c.beginPath(); c.arc(x, y, r * pul + 1, 0, 7); c.stroke(); c.globalAlpha = 1; }
        if (den && den.bounty) { const nw = G.Bounty.noteW(c, den.bounty), N = { x: Math.round(Math.max(4, Math.min(G.W - nw - 4, x - nw / 2))), y: Math.round(y + r - 3), w: nw, h: G.Bounty.NOTE_H, b: den.bounty, dim: !can, den, click: can ? (peek ? () => choose(n) : () => enter(n)) : null }; hang(N, n, notes); notes.push(N); } // (the price on its head, hung on its lower rim. User, 27 Dec: "Have the bounty board sit on the bottom of the tame node")
        if (can) { const click = peek ? () => choose(n) : () => enter(n); labels.push({ n, x, y, r, click, den }); G.hit(x - r - 6, y - r - 6, r * 2 + 12, r * 2 + 12, { click, info: den || saysOf(n) || undefined }); }
        else if (!(cur && n.type === 'boss' && !next.size && !peek)) { if (den || saysOf(n)) G.hit(x - r, y - r, r * 2, r * 2, { info: den || saysOf(n) }); }
        else { // nothing beyond the boss: tapping it fights it (or moves on if it's already beaten)
          const click = () => { if (RN.s.bossCleared) G.go(G.StageClearScene()); else enter(n); };
          c.strokeStyle = RN.s.bossCleared ? '#fff4dc' : '#ffd23a'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * (1 + Math.sin(t * 5) * 0.1) + 4, 0, 7); c.stroke(); labels.push({ n, x, y, r, click });
          G.hit(x - r - 6, y - r - 6, r * 2 + 12, r * 2 + 12, { click, info: saysOf(n) }); }
      }
      // whose land it is: a small flat sign with our flag on every place taken, over the icon of what stood there (user, 27 Dec: "no flag post and flag moving ... just a smaller flag icon sitting over the node icon. It can be 2d sat on like the nodes themselves"; none on the boss before he is beaten)
      if (G.flagSign && G.Story) for (const [x, y, r] of flags) { const F = G.flagSign(Math.min(1, G.Story.wear())); /* (so small a cloth can't be torn much and still be known) */ c.drawImage(F, Math.round(x - F.width / 2) + 1, Math.round(y - F.height / 2)); } /* (in the middle, a pixel to the right for the notch it has there: user, 27 Dec: "Center the blue flag icon on the node after we conquered it") */
      if (!peek && G.Guide && G.scene.isMap) { const N = {}; for (const n of nodes) { if (n.id === RN.s.node || RN.s.visited.includes(n.id)) continue; const [x, y] = pos(n), r = n.type === 'boss' ? 21 : 16, w = next.has(n.id) ? -9 : n.col; if (!N[n.type] || w < N[n.type].w) { N[n.type] = [x - r, y - r, r * 2, r * 2]; N[n.type].w = w; } } G.Guide.at('map', { nodes: N, board: [MX, MY, MW, MH] }); } // (js/guide.js)
      // labels last, on top, each where it covers no other node or label (placeTags); a tag can be tapped like its node
      for (const L of labels) { const den = L.den; L.lab = labOf(L.n); L.lc = den ? G.RAR[G.UNITS[den.id].rarity].color : '#fff'; }
      for (const N of notes) { G.Bounty.note(c, N.x, N.y, N.b, N.dim); G.hit(N.x, N.y, N.w, N.h, N.click ? { click: N.click, info: N.den } : { info: N.den }); }
      for (const P of placeTags(c, labels, notes)) { tag(c, P.nm, P.R.x + 1, P.R.y + 9, P.lc, true, P.fs); G.hit(P.R.x, P.R.y, P.R.w, P.R.h, { click: P.click, info: P.den || saysOf(P.n) || undefined }); }
      // footer, clear of the board: a wooden panel at the bottom left (Warband, what you carry; your relics are in the Warband) and the
      // prompt on its own plaque at the bottom right
      const PY = G.H - FOOT, PH = FOOT - 6, BX = 14, TX = BX + 92 + 10;
      if (peek) { // planning view: the way back to the shop, and the way on once a node is picked
        const msg = sel ? `Leave the shop: ${labOf(sel)}` : 'Tap a glowing node to leave the shop and march on'; c.font = `700 11px ${G.FONT}`; const TX2 = TX + (sel ? 102 : 0), end = TX2 + Math.ceil(c.measureText(msg).width) + 12;
        plaque(c, 6, PY, end - 6, PH); G.WarMap.setGap(end, G.W - 6);
        if (sel) G.button(c, 'March on', BX + 100, PY + 5, 92, 24, '#3d8b4a', march, { size: 12 });
        G.button(c, 'Close', BX, PY + 5, 92, 24, '#5a4a6a', () => o.close && o.close(), { size: 12 });
        G.txt(c, msg, TX2, PY + PH / 2, '#f0e4c8', 11);
        return;
      }
      const msg = next.size ? 'Pick a glowing node to march on' : 'Tap the glowing node to go on';
      c.font = `700 12px ${G.FONT}`; const mw = Math.ceil(c.measureText(msg).width) + 36, mx = Math.round(G.W - 6 - mw);
      const info = `Units ${RN.s.hand.length}/${RN.unitMax ? RN.unitMax() : 10} · Spells ${RN.s.spells.length}/${RN.spellMax()} · Gems ${RN.s.gems.length}`; c.font = `700 11px ${G.FONT}`;
      const end = TX + Math.ceil(c.measureText(info).width) + 12;
      plaque(c, 6, PY, end - 6, PH);
      G.WarMap.setGap(end, mx); // (the dice and coins on the table lie between the panels)
      G.button(c, 'Warband', BX, PY + 5, 92, 24, '#5a4a6a', G.armyPopup, { size: 12 });
      G.txt(c, info, TX, PY + PH / 2, '#f0e4c8', 11);
      plaque(c, mx, PY, mw, PH);
      { const dx = mx + 16, dy = PY + PH / 2, k = 1 + Math.sin(t * 5) * 0.12; // a little glowing node, like the ones to pick
        const gl = c.createRadialGradient(dx, dy, 1, dx, dy, 10); gl.addColorStop(0, `rgba(255,214,80,${0.5 + Math.sin(t * 5) * 0.15})`); gl.addColorStop(1, 'rgba(255,214,80,0)'); c.fillStyle = gl; c.fillRect(dx - 10, dy - 10, 20, 20);
        c.fillStyle = '#140c10'; c.beginPath(); c.arc(dx, dy, 5 * k + 1, 0, 7); c.fill(); c.fillStyle = '#fff4dc'; c.beginPath(); c.arc(dx, dy, 5 * k, 0, 7); c.fill();
        c.strokeStyle = '#ffd23a'; c.lineWidth = 1.5; c.beginPath(); c.arc(dx, dy, 5 * k + 2.5, 0, 7); c.stroke(); }
      G.txt(c, msg, mx + 28, PY + PH / 2, '#ffd23a', 12);
    },
  };
};

// the little wooden plaque with brass corners behind a title or a count (the travel map's header, the top of a battle)
G.plaque = (c, x, y, w, h) => { c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(Math.round(x) + 2, Math.round(y) + 3, Math.round(w), Math.round(h)); G.panel(c, x, y, w, h, '#3a2416'); };
// Draw a block designed for a 360-tall screen in the vertical middle of a taller one: the canvas, hit areas and
// hover tests all shift together, and inside fn G.H reads as 360 (G.W stays the real width, so horizontal
// layouts still adapt). Backgrounds should be drawn before calling this, at the full G.W x G.H.
G.midBlock = (c, fn, h = 360) => {
  const dy = Math.max(0, Math.round((G.H - h) / 2)); if (!dy) return fn();
  const h0 = G.hit, o0 = G.over, H0 = G.H, b0 = G.blockY || 0;
  G.hit = (x, y, w, hh, o) => h0(x, y + dy, w, hh, o); G.over = (x, y, w, hh) => o0(x, y + dy, w, hh); G.H = h; G.blockY = b0 + dy; // (blockY: how far down it all stands on the real screen: G.btnState)
  c.save(); c.translate(0, dy);
  try { fn(); } finally { c.restore(); G.hit = h0; G.over = o0; G.H = H0; G.blockY = b0; }
};

// the same, any number of px down (hits and hovers with it)
G.shiftBlock = (c, dy, fn) => { if (!dy) return fn(); const h0 = G.hit, o0 = G.over, b0 = G.blockY || 0; G.blockY = b0 + dy; G.hit = (x, y, w, hh, o) => h0(x, y + dy, w, hh, o); G.over = (x, y, w, hh) => o0(x, y + dy, w, hh);
  c.save(); c.translate(0, dy); try { fn(); } finally { c.restore(); G.hit = h0; G.over = o0; G.blockY = b0; } };
// where a scene built round a chest stands: DN px down its 360-tall block, so the chest is in the middle of the screen, not at its top. What comes
// out of it may need the room: low, the lowest thing drawn at no drop (px); strip, the hand is up at the foot. Then it slides up just as far as it must.
G.sceneDrop = (DN) => { let v = null; return (strip, low) => { const mid = Math.max(0, Math.round((G.H - 360) / 2)), foot = strip ? G.handTop() - 4 : mid + 352, want = Math.max(0, Math.min(DN, foot - mid - low));
  v = v == null ? want : v + (want - v) * Math.min(1, (G.dt || 0.016) * 9); if (Math.abs(want - v) < 0.6) v = want; return Math.round(v); }; };
G.dropTitle = (d) => Math.round(d * 0.35); // (its title comes down a little with it)

// ---------- treasure event ----------
G.EventScene = (o = {}) => {
  G.townMusic();
  const kp = o.keep, ev = kp ? kp.ev : RN.rollEvent(); let open = !!(kp && kp.open && !o.mimic), ot = open ? 9 : 0, pick = null, taken = false; G.handSel = null; // (o.keep: back in the middle of it, js/resume.js)
  // no room for any of what's on offer (spell slots or the hand full): the hand strip comes up so you can sell one
  const full = () => open && !taken && (ev.type === 'scroll' || ev.type === 'card') && (ev.type === 'scroll' ? ev.options : [ev.card]).every((cd) => !['ok', 'merge'].includes(RN.canAdd(cd)));
  const mst = o.mimic && G.Mimic ? { open: false, ot: 0 } : null; // the chest is a mimic: js/mimic.js draws it and springs the fight
  const back = () => G.go(G.MapScene());
  const drop = G.sceneDrop(56); let D = 0; // (D: how far down the chest stands just now)
  return {
    evState: () => ({ ev, open }), band: true, rests: 6,
    update(dt) { if (open) ot += dt; if (mst && mst.open) mst.ot += dt; },
    draw(c, t) {
      D = drop(!mst && full(), !open || mst ? 262 : ev.type === 'scroll' || ev.type === 'card' ? (full() ? 236 : 352) : 280);
      if (G.envBackdrop) G.envBackdrop(c, t, 'cache:' + RN.s.node); else { const B = G.BIOMES[RN.s.stage]; c.fillStyle = B.sky; c.fillRect(0, 0, G.W, G.H); } // (the land you're in, dimmed)
      const gy = G.H / 2 - 60 + D, gr = c.createRadialGradient(G.W / 2, gy, 5, G.W / 2, gy, 260); gr.addColorStop(0, 'rgba(255,210,120,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
      G.midBlock(c, () => this.body(c, t));
      if (!mst && full()) G.drawHandStrip(c, t, G.H - 78, { noGems: true }); // your spells (or units) are full: sell one here to make room
    },
    body(c, t) {
      if (mst) return G.Mimic.chestBody(c, t, mst, D);
      const ev0 = G.EvRoads && G.EvRoads.cacheLand(), title = () => G.txt(c, ev0 ? G.EvRoads.cacheTitle() : 'Abandoned Supply Cache', G.W / 2, 26 + G.dropTitle(D), '#fff', 18, 'center', true, true); if (!ev0) title(); // (elsewhere than in 1-1 the goods stand taller: there it is written over them)
      const F = full(); if (open && F && (ev.type === 'scroll' || ev.type === 'card')) G.button(c, 'Leave it', G.W - 118, 8, 106, 26, '#7a4a3a', back, { size: 12 }); // (the hand strip is up: Leave goes to the top corner)
      G.shiftBlock(c, D, () => this.inside(c, t, F)); if (ev0) title();
    },
    inside(c, t, F) {
      const sh = !open ? Math.sin(t * 8) * 0.8 : 0;
      // the same chest the treasure screens open (js/treasure.js); while the hand strip is up everything sits higher and smaller
      if (G.drawSupplies) G.drawSupplies(c, G.W / 2, F ? 96 : 140, F ? 3 : 4, open); // (the crates, sacks and barrels it was left with)
      if (G.drawTreasureChest) G.drawTreasureChest(c, G.EvRoads ? G.EvRoads.cacheChest() : 0, G.W / 2, F ? 96 : 140, F ? 3 : 4, open ? Math.min(1, ot * 3) : 0, sh, ev.type === 'gem' ? ev.rarity : null, ev.type === 'gem' && !ev.extraGold ? { L: [], gem: ev.rarity, t: ot } : ev.type === 'scroll' ? { L: ev.options.map(() => 'spell'), t: ot } : ev.type === 'card' ? { L: [ev.card.kind === 'spell' ? 'spell' : 'unit'], t: ot } : null); // (cards in it: their backs come out, no coin)
      else { const s = 6; c.drawImage(G.icons.chest, G.W / 2 - 8 * s + sh, 56 - (open ? Math.min(10, ot * 40) : 0), 16 * s, 16 * s); }
      if (!open) { G.txt(c, 'Tap to open', G.W / 2, 172, '#ffd23a', 14, 'center'); G.hit(G.W / 2 - 60, 50, 120, 120, { click: () => { open = true; G.Sfx.play('pack'); if (ev.type === 'gold') { RN.s.money += ev.amount; G.Sfx.play('coin'); } if (ev.type === 'gem') { RN.s.gems.push(ev.rarity); G.Sfx.play('gem'); } if (ev.extraGold) { RN.s.money += ev.extraGold; G.Sfx.play('cashTotal'); } RN.save(); } }); return; }
      if (ev.extraGold && ev.type !== 'gold') G.txt(c, `Treasure Map: +$${ev.extraGold}`, F ? G.W / 2 - (ev.options || [0]).length * 40 - 14 : G.W / 2, F ? 180 : 147, '#ffd23a', G.bodyPx(F ? 'note' : 'body'), F ? 'right' : 'center'); // (clear of the chest's foot and of the line below; with the hand up, left of the cards)
      if (ev.type === 'gold') { G.txt(c, `+$${ev.amount} gold`, G.W / 2, 180, '#ffd23a', 20, 'center', true, true); G.button(c, 'Onward', G.W / 2 - 60, 216, 120, 28, '#3d8b4a', back, { size: 13 }); }
      if (ev.type === 'gem') { const pz = ev.rarity === 'prismatic', al = ev.extraGold ? 0 : 34; if (!al) G.drawGem(c, ev.rarity, G.W / 2 - 18, 158, 36, t); /* (al: by itself in the chest, it hangs over it: js/treasure.js) */ G.txt(c, `${G.gemInfo(ev.rarity).name} Gemstone`, G.W / 2, 208 - al, G.gemInfo(ev.rarity).color, 15, 'center', true, true); G.txt(c, pz ? 'A rare find: evolves one unit or spell of any rarity a tier. Tap it in your hand to use.' : 'Evolves one unit or spell of that rarity a tier. Tap it in your hand to use.', G.W / 2, 228 - al, '#e0d8ea', G.bodyPx(), 'center'); G.button(c, 'Onward', G.W / 2 - 60, 246 - al, 120, 28, '#3d8b4a', back, { size: 13 }); }
      if (ev.type === 'scroll' || ev.type === 'card') {
        const opts = ev.type === 'scroll' ? ev.options : [ev.card];
        const ly = F ? 110.5 : 162, cy = F ? 130 : 188, by = F ? 164 : 294; // (with the hand strip up: above it, and Take beside the cards, clear of the box; the line sits clear of a picked card's lift and crest)
        if (F) G.txt(c, ev.type === 'scroll' ? 'Spell slots full: sell a spell below, then learn one' : 'Hand full: sell a card below, then take him on', G.W / 2, ly - 1, '#ffb070', G.bodyPx('body', 12), 'center');
        else G.txt(c, ev.type === 'scroll' ? 'Ancient scrolls: learn one spell' : 'A lone mercenary offers to join', G.W / 2, ly + 1, '#e0d8ea', G.bodyPx('body', 12), 'center');
        opts.forEach((cd, i) => { const x = G.W / 2 - (opts.length * 80) / 2 + i * 80 + 4, y = cy; G.drawOffer(c, cd, x, y, 72, 100, { time: t, sel: pick === cd, taken });
          G.hit(x, y, 72, 100, { info: cd, click: () => { pick = cd; G.Sfx.play('cardSelect'); } }); });
        const px = pick && !F ? G.W / 2 - (opts.length * 80) / 2 + Math.max(0, opts.indexOf(pick)) * 80 - 8 : G.W / 2 + opts.length * 40 + 14; if (pick) G.button(c, 'Take', px, by, 96, F ? 32 : 27, '#3d8b4a', () => { const r = G.Run.addCard(pick); if (!r.ok) { G.toast(r.msg, '#ff7a7a'); return; } taken = true; G.handSel = null; G.Sfx.play(r.merged ? 'tierup' : 'buy'); RN.save(); back(); }, { size: 17 });
        if (!F) G.button(c, 'Leave it', G.W / 2 - 55, 326, 110, 26, '#7a4a3a', back, { size: 12 });
      }
    },
  };
};

// ---------- stage clear / game over ----------
G.StageClearScene = () => {
  // everything shown is fixed when the screen opens: 'March on' moves the run to the next stage at once, and this screen
  // keeps drawing through the fade-out (it used to flash the stage after next); one tap only
  const old = RN.teamMax(), st0 = RN.s.stage, last = st0 >= G.BIOMES.length - 1; let marched = false, hof = null; // hof: the Hall of Fame (js/runend.js)
  const prism = false; // (a boss that ends a world has no certain Prismatic gem any more: what it guards lies in its strongbox, js/fortchest.js)
  G.setMusic(last ? 'town1' : 'town' + G.world());
  const go = () => { if (marched) return; marched = true; RN.s.stage = st0 + 1; RN.s.bossCleared = false; RN.s.inBattle = null; RN.genMap(); RN.newShop(false); RN.s.afterShop = 'map'; RN.save(); if (G.Sea && G.Sea.depart && G.Sea.depart()) return; /* sometimes the way on is by sea (js/sea.js) */ G.go(G.ShopScene()); };
  const page = last ? null : G.stageClearPage({ st0, old, next: old + G.teamSizeForStage(st0 + 1) - G.teamSizeForStage(st0), prism, go });
  let end = last && G.Story && !RN.s.crowned ? G.Story.ending(() => { end = null; }) : null; // the throne, and who sits on it now (js/story.js)
  return { ready: () => (end ? end.ready() : []), draw(c, t) {
    if (page) { page(c, t); return; } // (js/runend.js)
    if (end) { end.draw(c, t); return; }
    c.fillStyle = '#120a16'; c.fillRect(0, 0, G.W, G.H);
    for (let i = 0; i < 40 + Math.round((G.W * G.H) / 9000) - 25; i++) { c.fillStyle = ['#ffd23a', '#ff6a3a', '#3d8bff', '#4cc05a'][i % 4]; c.fillRect((i * 83 + t * 30 * (1 + i % 3)) % G.W, (i * 47 + t * 60 * (1 + i % 2)) % G.H, 3, 3); }
    G.midBlock(c, () => this.body(c, t));
  }, body(c, t) {
    if (G.hallOfFame) { (hof || (hof = G.hallOfFame())).draw(c, t); return; } // the run is won: the Hall of Fame review
    G.txt(c, 'VICTORY!', G.W / 2, 110, '#ffd23a', 44, 'center', true, true); G.txt(c, 'The Demon Emperor falls. Long live the Demon Emperor.', G.W / 2, 154, '#fff', 14, 'center');
    G.button(c, 'New Run', G.W / 2 - 70, 200, 140, 32, '#c0402a', () => { RN.clear(); G.go(G.TitleScene()); }, { size: 14 });
  } };
};
G.GameOverScene = (why, quip) => { G.setMusic('town' + G.world()); return { quip, rests: 8, mark() { return { k: 'over', why, quip: this.quip }; }, draw(c, t) { // (the run is kept until 'Try again', so leaving now comes back here)
  c.fillStyle = '#16080a'; c.fillRect(0, 0, G.W, G.H);
  G.midBlock(c, () => this.body(c, t));
}, body(c, t) {
  if (G.drawRunLoss) { G.drawRunLoss(c, t, this, why); return; } // the fallen camp: the run's numbers, a quip and its MVP (js/runend.js)
  G.txt(c, 'YOUR CAMP HAS FALLEN', G.W / 2, 110, '#ff4a4a', 28, 'center', true, true);
  G.txt(c, why || '', G.W / 2, 148, '#e8d0d0', 13, 'center');
  G.txt(c, `Reached ${G.BIOMES[RN.s.stage].stage} · ${RN.s.stats.wins} battles won`, G.W / 2, 172, '#fff', 13, 'center');
  G.button(c, 'Try again', G.W / 2 - 70, 210, 140, 32, '#c0402a', () => { RN.clear(); G.go(G.TitleScene()); }, { size: 14 });
} }; };

// ---------- main loop ----------
G.boot = () => {
  const cv = document.getElementById('game');
  G.initScreen(cv); G.initInput(cv); G.makeIcons();
  const snap = window.claude && window.claude.hot; if (snap && snap.snapshot) snap.snapshot(() => RN.s || {});
  G.scene = G.TitleScene();
  let last = performance.now();
  // One drawing that goes wrong must never stop the game: what failed is left out of this frame, the rest (the menu too) goes on, and the next
  // frame tries again. The usual cause is a device out of room for pictures, so the kept ones are let go (at most every 2 s)
  let lostAt = -1e9; const told = new Set();
  const lost = (e, c) => { for (let i = 0; i < 80; i++) c.restore(); c.setTransform(G.S, 0, 0, G.S, G.OX || 0, G.OY || 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.shadowColor = 'rgba(0,0,0,0)'; c.filter = 'none'; if (c.setLineDash) c.setLineDash([]); c.imageSmoothingEnabled = false;
    const n = performance.now(); if (n - lostAt > 2000) { lostAt = n; G.Mem.purge(true); } if (G.fault) { G.fault(e, 'screen'); return; } const k = String((e && e.message) || e); if (!told.has(k) && told.size < 20) { told.add(k); setTimeout(() => { throw e; }); } };
  const safe = (c, f) => { try { f(); } catch (e) { lost(e, c); } };
  G.frameSafe = safe;
  // A screen may name what it is about to show for the first time (ready(c): a list of jobs that each draw something, or have it made). They run
  // while the screen is black between two scenes, a few to a frame: a card's frame or a creature's portrait is painted then, not in the middle of
  // the animation it first appears in. What was made before costs next to nothing, so the black lasts longer only where there is something to make
  // A job with a weight (job.w) that returns true is not done yet and goes on in the next frame (job.k: how far it is, 0..1; job.w: how much of the bar it is, else 1). Where all this takes longer than a third of a second
  // the campfire is lit in the dark with a bar under it, and once it burns it stays for a moment: it never just flashes by
  // A battlefield that can't be set up (user, 25 Dec: after the first card of a run nothing happened any more; the screen of before stood there, its work done) must never leave anybody standing: it is tried again three times,
  // with all kept pictures let go; then the page starts over into the very same place (js/resume.js), which also fetches a file that never arrived; if that has just been done, the title, the run being kept
  const broken = (F, e) => { F.bad = (F.bad || 0) + 1; if (G.fault) G.fault(e, 'setting up'); else setTimeout(() => { throw e; }); if (F.bad <= 3) { G.Mem.purge(true); if (F.lit == null) F.lit = performance.now(); F.wait = performance.now() + 200 * F.bad; return true; }
    const s = RN.s, mk = F.next.mark && F.next.mark(), here = /claude\.ai|claudeusercontent|anthropic/.test(location.hostname); let again = false; if (s && s.started) { if (mk) s.at = mk; try { RN.save(); } catch (q) { /* as it was last kept */ } }
    try { const n = +sessionStorage.getItem('warcamp_again') || 0; if (!here && s && s.started && Date.now() - n > 60000) { sessionStorage.setItem('warcamp_again', String(Date.now())); sessionStorage.setItem('warcamp_back', 'run'); again = true; } } catch (q) { /* no place to note it */ }
    if (again) { location.reload(); F.wait = performance.now() + 8000; return true; } G.fade = null; G.popup = null; G.overlay = null; G.scene = G.TitleScene(); G.toast('The battle could not be set up. Your run is kept: reload the game and continue.', '#ffb070'); return false; };
  const LIT = 330, STAY = 400; const making = (c) => { const F = G.fade, now = performance.now(); if (F.at == null) { if (G.renew) G.renew('dark'); F.at = F.t0 = now; F.k = F.full = 0; if (F.next.later) { F.k0 = 0.3; if (G.fightMs == null ? G.LOW || G.sluggish() : G.fightMs > 400) F.lit = now; return true; } } // (the black is on the screen first)
    if (F.next.later) { if (F.lit != null && now - F.lit < 130) return true; if (F.wait && now < F.wait) return true; let sc = null; try { sc = F.next.later(); } catch (e) { return broken(F, e); } if (G.fade !== F) return true; F.next = sc; F.at = performance.now(); G.fightMs = Math.max(F.at - now, (G.fightMs || 0) * 0.6); try { localStorage.setItem('warcamp_fight_ms', Math.round(G.fightMs)); } catch (e) { /* not kept */ } if (G.arrived) G.arrived(sc); if (F.lit == null && F.at - now > 500) F.lit = F.at; /* (slower than thought: the first look at the field will take its time as well) */ return true; }
    if (!F.jobs) { F.jobs = []; safe(c, () => { F.jobs = F.next.ready ? F.next.ready(c) || [] : []; }); F.all = F.jobs.reduce((a, j) => a + (j.w || 1), 0); if (!F.jobs.length) return false; }
    if (G.fsSettling && G.fsSettling() && now - F.at < 600) { F.jobs = F.next.ready(c) || []; F.all = F.jobs.reduce((a, j) => a + (j.w || 1), 0); return true; } // (the first tap also asks for the whole screen: everything is sized for what comes of that)
    if (!F.jobs.length || now - F.at > 2500) { F.jobs = []; return F.lit != null && (now - F.lit < STAY || !F.full++); } // (never longer than that; the bar is seen full before it goes)
    do { const job = F.jobs[0]; let more = false; safe(c, () => { more = job(c) === true && !!job.w; }); if (more) break; F.jobs.shift(); } while (F.jobs.length && performance.now() - now < 16);
    const left = F.jobs.reduce((a, j, i) => a + (j.w || 1) * (i ? 1 : 1 - (j.k || 0)), 0), done = F.all - left, e = performance.now() - F.at; F.k = Math.max(F.k, F.all ? done / F.all : 1); if (F.lit == null && performance.now() - F.t0 > LIT * 0.6 && left > 0 && (e / Math.max(0.3, done)) * left > LIT * 0.6) F.lit = performance.now(); return true; };
  const dark = (c) => { c.setTransform(G.S, 0, 0, G.S, G.OX || 0, G.OY || 0); c.fillStyle = 'rgb(8,4,10)'; c.fillRect(0, 0, G.W, G.H); const F = G.fade; if (F && F.lit != null) { const a = Math.min(1, (performance.now() - F.lit) / 110); c.globalAlpha = a; const k0 = F.k0 || 0; G.loadView(c, G.W / 2, G.H / 2, F.jobs ? k0 + (1 - k0) * (F.jobs.length ? F.k : 1) : k0 * a * 0.5, G.time, F.next && F.next.loading); c.globalAlpha = 1; } safe(c, () => G.drawBleed(c)); };
  // SAVING THE BATTERY (user, 28 Dec: "See if you could reduce how much battery this game seems to drain without changing performance, or lag at all. I want all the animations as smooth as possible"): a fast screen asks for 120
  // pictures a second and more. In a fight and wherever a finger, a fade, a coin or a card is on the move it gets them all. On a screen that merely waits for the player (the map, the shop, setting up ...) nothing moves faster than
  // the figures' own drawings change, some 24 times a second: there, scene.rests seconds after the last touch, every second one is left out (60 a second, never fewer), and the first touch brings them all back with the very next picture.
  // scene.rests: that many seconds, or a function that says so; none: always all of them. With the battery saver on (G.SAVER) there are some 60 a second everywhere, fights included, and half of that where the game waits
  let period = 16.7, beat = 16.7, gaps = [], seenAt = 0, busyAt = 0, sceneWas = null; for (const k of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'wheel', 'keydown', 'resize', 'focus']) window.addEventListener(k, () => { busyAt = performance.now(); }, { capture: true, passive: true });
  const resting = (now) => { const g = now - seenAt; seenAt = now; if (g > 2 && g < 60 && gaps.push(g) > 40) { period = gaps.sort((a, b) => a - b)[20]; gaps = []; }
    const sc = G.scene; if (sc !== sceneWas || G.fade || (G.toasts && G.toasts.length) || G.input.down || (RN.s && G.moneyShown != null && G.moneyShown !== RN.s.money)) { sceneWas = sc; busyAt = Math.max(busyAt, now); }
    const q = G.overlay ? 3 : sc && (typeof sc.rests === 'function' ? sc.rests() : sc.rests), waits = !!q && now - busyAt > q * 1000, all = 16.7 / period; /* (pictures the screen could show in a 60th of a second; always every nth of them, so that they come evenly) */
    const n = G.SAVER ? (waits ? Math.floor(all * 2 + 0.15) : Math.ceil(all - 0.45)) : waits ? Math.floor(all + 0.15) : 1; beat = g; return n > 1 && now - last < (n - 0.5) * period; };
  G.Pace = { get hz() { return 1000 / period; }, get idle() { return performance.now() - busyAt; } };
  const frame = (now) => {
    requestAnimationFrame(frame); if (resting(now)) return; const w0 = performance.now(), gap = now - last;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; G.time += dt; G.dt = dt; G.frameNo = (G.frameNo | 0) + 1; // (never negative: the first frame's timestamp can predate boot on a busy machine)
    G.refit(); if (G.fresh) G.fresh(); // catches system bars / browser chrome appearing or hiding without a resize event (fresh: the canvas itself, made anew if it is time or if it has died: js/core.js G.renew)
    const c = G.ctx; c.setTransform(G.S, 0, 0, G.S, G.OX || 0, G.OY || 0); c.imageSmoothingEnabled = false;
    G.input.topHit = G.findHit ? G.findHit() : null; G.input.hits = []; // (topHit: what the pointer was on as the last frame was drawn)
    if (G.moneyShown != null && RN.s) { G.moneyShown += (RN.s.money - G.moneyShown) * Math.min(1, dt * 10); if (Math.abs(G.moneyShown - RN.s.money) < 0.5) G.moneyShown = RN.s.money; }
    else if (RN.s) G.moneyShown = RN.s.money;
    if (G.fade && G.fade.next && G.fade.t - dt <= 0) { if (making(c)) { G.input.hits = []; if (G.fade) G.fade.t = 0; dark(c); if (G.finePacks) safe(c, G.finePacks); return; }
      if (G.fade && G.fade.next) { G.scene = G.fade.next; G.popup = null; G.input.topHit = null; G.fade = { t: -0.0001, out: 0.25 + dt }; if (G.renew) G.renew('new', 1500); } } // (the new screen is there from this very picture on, still in the dark: the old one used to be drawn once more and flashed up through the black, user 26 Dec)
    if (G.runTrack) G.runTrack(dt); // run time and gold earned, for the end-of-run review (js/runend.js)
    safe(c, () => { if (G.scene.update && !G.overlay && !(G.popup && G.popup.hold) && !(G.Guide && G.Guide.holds())) G.scene.update(dt); }); const w1 = performance.now();
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#0c070e'; c.fillRect(0, 0, G.cv.width, G.cv.height); c.setTransform(G.S, 0, 0, G.S, G.OX || 0, G.OY || 0); // clean slate every frame (sizes can change). The very whole canvas: the graphics chip then lets go of the last picture instead of fetching it back first
    if (!(G.overlay && G.overlay.covers)) safe(c, () => G.scene.draw(c, G.time)); safe(c, () => G.bandButton(c)); // (covers: it fills the whole screen, the encyclopedia: nobody sees the scene behind it, so it isn't drawn)
    safe(c, () => {
    if (G.popup && !(G.popup.over && G.overlay)) drawPopup(c, G.time);
    if (G.overlay) { G.overlay.draw(c, G.time); if (G.popup && G.popup.over) drawPopup(c, G.time); /* (opened from the overlay: the encyclopedia's team bonuses) */ if (G.overlay && G.overlay.tips) { updateTip(dt); drawTip(c, G.time); } else { G.tip.info = null; G.tip.sticky = null; } } // (an overlay can take part in hover / hold details: the sandbox's unit picker)
    else { updateTip(dt); drawTip(c, G.time); }
    });
    G.toasts = (G.toasts || []).filter((o) => (o.t -= dt) > 0);
    G.toasts.forEach((o, i) => { c.globalAlpha = Math.min(1, o.t * 3); const ty = 64 + i * 20 - (2 - o.t) * 6; // on a dark pill, so a toast never reads as text piled on the screen under it
      c.font = `700 14px ${G.FONT}`; const tw = G.within(G.W - 40, () => c.measureText(o.s).width) + 20; c.fillStyle = 'rgba(14,8,16,0.88)'; c.beginPath(); c.roundRect ? c.roundRect(G.W / 2 - tw / 2, ty - 10, tw, 20, 6) : c.rect(G.W / 2 - tw / 2, ty - 10, tw, 20); c.fill();
      G.within(G.W - 40, () => G.txt(c, o.s, G.W / 2, ty, o.col, 14, 'center')); c.globalAlpha = 1; });
    if (G.Guide) safe(c, () => G.Guide.draw(c, G.time, dt)); // (Nib, for whoever plays for the first time: js/guide.js)
    safe(c, () => G.Menu.button(c));
    if (G.fade) { G.fade.t -= dt; const a = G.fade.t > 0 ? 1 - G.fade.t / 0.25 : 0; if (G.fade.t <= 0 && G.fade.next) { G.scene = G.fade.next; G.popup = null; G.fade = { t: -0.0001, out: 0.25 }; }
      if (G.fade.out != null) { G.fade.out -= dt; c.fillStyle = `rgba(8,4,10,${Math.max(0, G.fade.out / 0.25)})`; c.fillRect(0, 0, G.W, G.H); if (G.fade.out <= 0) G.fade = null; }
      else { c.fillStyle = `rgba(8,4,10,${a})`; c.fillRect(0, 0, G.W, G.H); } }
    if (G.portrait) { c.fillStyle = 'rgba(8,4,10,0.92)'; c.fillRect(0, 0, G.W, G.H); G.txt(c, 'Rotate your device to landscape', G.W / 2, G.H / 2, '#ffd23a', 22, 'center', true, true); }
    safe(c, () => G.drawBleed(c)); if (G.finePacks) safe(c, G.finePacks);
    const ms = performance.now() - w0; if (G.tune) G.tune(Math.min(gap, beat), ms, G.time); /* (beat: since the screen last asked. Pictures left out on purpose don't count as slow) */ if (G.Slow) G.Slow.frame(gap, w1 - w0, ms); /* (js/slowlog.js) */ if (G.letGoSoon.list.length) G.letGoSoon.some(); if (G.fields.size && !(G.frameNo & 63)) G.fieldsRest(performance.now());
  };
  requestAnimationFrame(frame); G.cameBack();
};
