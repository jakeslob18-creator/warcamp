// ===== WARCAMP — storm casters: the Tempest Mage (rare, Humans) and the elven Arch Mage (legendary, Elves) =====
// Both use the tornado system (js/tornado.js). The Tempest Mage is the Pyromancer's windy cousin: its Twister wanders into
// the enemy, battering what's inside and flinging small units out to crash onto their friends. The Arch Mage floats over
// the field weaving whichever spell suits the moment (Fireball, Chain Lightning, Tornado, Frost Cone) and, when anything
// gets close or it's badly hurt, turns invisible and blinks away.
(() => {
  const A = G.Art, K = G.SCALE, H = G._H, GOLD = (H && H.GOLD) || '#f2c44a';
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});

  // ---------- sprites (the shared humanoid builder from js/units/humans.js, then a few touches of their own) ----------
  const SPEC = {
    // Tempest Mage (storm-grey robe, crystal staff) → Stormcaller (rune-stitched robe, wind orbit staff, cape)
    // → Tempest Lord (tattered storm cape, three wind-orbs, glowing eyes, pale orbit staff)
    tempest_mage: (T) => Object.assign({ h: 16, skin: '#e6c09c', hair: '#c8ccd6', robe: true, top: '#56789a', hood: '#34506e', seed: 23 },
      T === 1 ? { robeTrim: '#c8dce8', sash: '#2e4664', weapon: { kind: 'staff', head: 'crystal', gemCol: '#cdf2ff', shaft: '#8a7a5a' } }
      : T === 2 ? { top: '#4e7092', robeTrim: '#e8f4ff', runes: 4, runeCol: '#bfe8ff', sash: '#24384e', cape: '#34506e', bracer: '#3a4a60', weapon: { kind: 'staff', head: 'orbit', gemCol: '#9ad8ff', shaft: '#6a5a40' } }
      : { top: '#466888', robeTrim: '#f2f8ff', runes: 8, runeCol: '#e6f8ff', sash: '#1e2e44', cape: '#24344c', capeTatter: true, bracer: '#2e3e54', orbs: 3, orbCol: '#e8f8ff', glowEyes: '#bff0ff',
        weapon: { kind: 'staff', head: 'orbit', gemCol: '#e6faff', shaft: '#d8d0b8' } }),
    // Arch Mage (violet robe, silver circlet, crystal staff) → High Arch Mage (starred robe, cape, fire-and-frost orbs)
    // → Starborn Arch Mage (gold-trimmed, four elemental orbs, glowing eyes, orbit staff)
    elf_archmage: (T) => Object.assign({ h: 17, build: 0.85, skin: '#f2d4b2', hair: '#e6eaf4', hairStyle: 'long', ears: 'elf', robe: true, top: '#33296e', seed: 29 },
      T === 1 ? { robeTrim: '#d8b850', sash: '#5a3aa0', circlet: '#d8dce8', circletGem: '#9af0ff', runes: 3, runeCol: '#c8a8ff', cape: '#4a2a7a', weapon: { kind: 'staff', head: 'crystal', gemCol: '#c8a0ff', shaft: '#e8dcc0' } }
      : T === 2 ? { robeTrim: GOLD, sash: '#6a3ab0', circlet: '#e8ecf4', circletGem: '#ffb070', runes: 5, runeCol: '#d8b8ff', stars: 5, cape: '#3a1e6a', capeTrim: '#d8b850', orbs: 2, orbCol: '#ffb070',
        weapon: { kind: 'staff', head: 'star', gemCol: '#ffe8a0', shaft: '#e8dcc0' } }
      : { top: '#2a2060', robeTrim: GOLD, sash: '#7a44c8', crown: GOLD, crownGem: '#9af0ff', runes: 8, runeCol: '#f0d8ff', stars: 9, cape: '#22124a', capeW: 1.25, capeTrim: GOLD, orbs: 4, orbCol: '#bff4ff', glowEyes: '#bff4ff',
        weapon: { kind: 'staff', head: 'orbit', gemCol: '#e8d0ff', shaft: '#f2e8d0' } }),
  };
  if (H && H.SP) Object.assign(H.SP, SPEC);

  // drawn straight onto the finished frame (crisp pixels): K-scaled points relative to the feet anchor
  function px(g, x, y, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
  const side = (g) => { let was = null; return (z) => { const q = Math.round(z / 1.7) * 1.7; if (q !== was) { was = q; A.part(g, 'glow', { zp: q, t: 0.4 }); } }; }; // for the turned views: how near you the next sparks float
  function windy(f, T, pose) { // wind curling round the hem and up the staff side: pale streaks that shift each frame
    const g = f.c.getContext('2d'), ax = f.ax, ay = f.ay, s = K, ph = ((pose.walk || 0) + (pose.atk || 0) * 2) * 0.8, at = side(g);
    g.save(); g.globalAlpha = 0.85;
    const n = 3 + T;
    for (let i = 0; i < n; i++) {
      const a0 = ph + i * (Math.PI * 2 / n), r = (6 + (i % 2) * 2.2) * s, y0 = ay - (1.5 + i * 1.6) * s;
      for (let k = 0; k < 6; k++) { const a = a0 + k * 0.24, x = ax + Math.cos(a) * r, y = y0 + Math.sin(a) * r * 0.32; if (Math.sin(a) < -0.2) continue; at(Math.sin(a) * r * 0.9); px(g, x, y, k < 2 ? '#ffffff' : '#cfe6f4'); }
    }
    if (pose.atk) A.part(g, 'glow', { zs: 30, t: 1.4 }); // (a gust: loose sparks either side of the staff)
    if (pose.atk) for (let k = 0; k < 7; k++) { const a = ph * 2 + k * 0.9, x = ax + (5 + Math.cos(a) * 3) * s, y = ay - (12 + k * 1.4) * s; px(g, x, y, k % 2 ? '#ffffff' : '#bfe8ff'); } // gusts tearing off the staff as it casts
    g.restore(); return f;
  }
  function arcane(f, T, pose) { // a glowing sigil it floats on, and motes of its four elements drifting round it
    const g = f.c.getContext('2d'), ax = f.ax, ay = f.ay, s = K, ph = ((pose.walk || 0) + (pose.atk || 0) * 3) * 0.7, at = side(g);
    g.save();
    const rx = 6.5 * s, ry = 1.8 * s, cy = ay + 0.5 * s;
    for (let k = 0; k < 28; k++) { const a = (k / 28) * Math.PI * 2, x = ax + Math.cos(a) * rx, y = cy + Math.sin(a) * ry; at(Math.sin(a) * rx); g.globalAlpha = 0.55 + 0.4 * Math.sin(a + ph); px(g, x, y, k % 4 === 0 ? '#ffffff' : '#b89aff'); }
    g.globalAlpha = 0.9; for (let k = 0; k < 4; k++) { const a = ph + k * Math.PI / 2; at(Math.sin(a) * rx * 0.55); px(g, ax + Math.cos(a) * rx * 0.55, cy + Math.sin(a) * ry * 0.55, '#e8d8ff'); } // runes on the sigil
    const EL = ['#ff8a3a', '#9ad8ff', '#d8f0ff', '#e8f2ff'];
    for (let i = 0; i < 2 + T; i++) { at(Math.sin(ph + i * 2.1) * (7 + i) * s * 0.7); const a = ph + i * 2.1, x = ax + Math.cos(a) * (7 + i) * s * 0.9, y = ay - (8 + (i % 3) * 3.5 + Math.sin(a) * 1.5) * s; g.globalAlpha = 0.95; px(g, x, y, EL[i % 4]); g.globalAlpha = 0.5; px(g, x + 1, y, EL[i % 4]); }
    g.restore(); return f;
  }
  A.register('tempest_mage', (pose, T) => windy(H.humanoid(H.look('tempest_mage', T, SPEC.tempest_mage(T)), pose), T, pose));
  A.register('elf_archmage', (pose, T) => arcane(H.humanoid(H.look('elf_archmage', T, SPEC.elf_archmage(T)), pose), T, pose));

  // ---------- unit data ----------
  const U = {
    tempest_mage: { name: 'Tempest Mage', tierNames: ['Tempest Mage', 'Stormcaller', 'Tempest Lord'], race: 'Humans', cls: 'mage', rarity: 'rare', count: 1, hp: 54, atk: 8, armor: 0,
      range: 115, speed: 26, aspd: 1.3, cost: 3, tierMul: [1, 1.5, 1.95], sprite: 'tempest_mage', ranged: true, kite: true, proj: 'arcane', foot: [2, 'boot'], biomes: ['tundra', 'forest'],
      ability: { id: 'tempest_twister', mana: 52, name: 'Twister', desc: 'Summons a tornado that wanders into the enemy, battering everyone inside. Small units are caught up, spun helpless and hurled out to crash down on their friends.',
        up: ['T2: A bigger tornado that lasts longer and hits harder.', 'T3: Two tornados at once.'] } },
    elf_archmage: { name: 'Arch Mage', tierNames: ['Arch Mage', 'High Arch Mage', 'Starborn Arch Mage'], race: 'Elves', cls: 'mage', rarity: 'legendary', count: 1, hp: 170, atk: 23, armor: 8,
      range: 140, speed: 34, aspd: 1.15, cost: 6, tierMul: [1, 1.66, 2.8], sprite: 'elf_archmage', ranged: true, kite: true, proj: 'arcane', fly: true, hover: true, poise: 30, foot: [2, 'boot'], passive: 'elf_archblink', biomes: ['forest', 'tundra'],
      ability: { id: 'arch_spellweave', mana: 70, name: 'Spellweave', desc: 'Casts the spell the moment needs: a Fireball into a crowd, Chain Lightning through a spread-out line, a Tornado into the front, or a Frost Cone at anything that comes close. When threatened, it turns invisible and blinks away.',
        up: ['T2: Follows up with a second, different spell.', 'T3: Weaves three spells, each one stronger, and stays invisible longer.'] } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });

  // ---------- helpers ----------
  const ap = (u) => u.ap || 1;
  const bounds = (api) => { const T = api.T; return [Math.max(6, (T.campX || 0) + 4), T.wallX ? T.wallX - 6 : T.W - 6, T.Y0 != null ? T.Y0 : 26, T.Y1 != null ? T.Y1 : T.H - 6]; };
  const visibleFoes = (api, u) => api.enemies(u).filter((v) => v.alive && !v.gone && !(v.invis > 0) && !v.swallowed);
  function cluster(foes, r) { // the enemy with the most others around it, and how many
    let best = null, bn = 0;
    for (const v of foes) { let n = 0; for (const w of foes) if (Math.hypot(w.x - v.x, w.y - v.y) < r) n++; if (n > bn) { bn = n; best = v; } }
    return [best, bn];
  }

  // ---------- Tempest Mage: Twister ----------
  AB.tempest_twister = (api, u, t, T) => {
    const foes = visibleFoes(api, u).filter((v) => !api.flying(v));
    const [c] = cluster(foes.length ? foes : visibleFoes(api, u), 30); const tg = c || t; if (!tg) return;
    const big = T >= 2, n = T >= 3 ? 2 : 1, AP = u.atk * ap(u); if (G.Moves) G.Moves.act(u, 'hu_twister', 0.88, { hit: 0.12 });
    for (let i = 0; i < n; i++) {
      const ox = i ? (Math.random() - 0.5) * 50 : 0, oy = i ? (Math.random() < 0.5 ? -1 : 1) * (18 + Math.random() * 14) : 0;
      // it touches down a little short of them and wanders in
      const x = tg.x + (u.x < tg.x ? -16 : 16) + ox, y = tg.y + oy; api.castTo(u, x, y - 10, '#e6f6ff', { r: 9, w: 4 });
      G.Tornado.spawn(api, u, x, y, { r: big ? 16 : 13, H: big ? 48 : 40, life: big ? 4.4 : 3.6, dps: AP * (n > 1 ? 0.95 : big ? 1.2 : 1.05), liftMax: big ? 10 : 9, speed: 30 }); // (two at T3, each a little weaker)
    }
    { const q = api.castPt(u); api.FX.sparkle(q.x, q.y - q.z, '#e6f6ff', 6); }
  };

  // ---------- Arch Mage: Spellweave ----------
  const SPELLS = {
    fireball: (api, u, pw, foes) => { const [c] = cluster(foes, 28); const tg = c || foes[0]; if (!tg) return false;
      api.shoot(u, tg, { kind: 'fireball', dmg: u.atk * ap(u) * 2.4 * pw, aoe: pw > 1 ? 30 : 26, ignite: 1, speed: 175, aim: { x: tg.x, y: tg.y }, arc: 10 }); api.text(u.x, u.y - u.alt - u.spr.h - 6, 'Fireball', '#ffb070', 0.9); return true; },
    chain: (api, u, pw, foes) => { const near0 = foes.slice().sort((a, b) => api.dist(u, a) - api.dist(u, b))[0]; if (!near0) return false;
      let cur = near0, dmg = u.atk * ap(u) * 2.0 * pw; const c0 = api.castPt(u), hit = new Set(), pts = [[c0.x, c0.y - c0.z]], n = pw > 1 ? 7 : 5;
      for (let k = 0; k < n && cur; k++) {
        hit.add(cur); pts.push([cur.x, cur.y - (cur.alt || 0) - (cur.z || 0) - cur.spr.h * 0.5]);
        api.damage(u, cur, dmg, { type: 'lightning' }); if (cur.alive) api.status(cur, 'lightning', 2.5, 0, u);
        dmg *= 0.86; const c0 = cur; cur = foes.filter((v) => !hit.has(v) && v.alive && Math.hypot(v.x - c0.x, v.y - c0.y) < 78).sort((a, b) => Math.hypot(a.x - c0.x, a.y - c0.y) - Math.hypot(b.x - c0.x, b.y - c0.y))[0];
      }
      (api.B.bolts || (api.B.bolts = [])).push({ pts, t: 0.3, u }); api.S.play('zap'); api.text(u.x, u.y - u.alt - u.spr.h - 6, 'Chain Lightning', '#cfe4ff', 0.9); return true; },
    tornado: (api, u, pw, foes) => { const ground = foes.filter((v) => !api.flying(v)); const [c] = cluster(ground.length ? ground : foes, 30); const tg = c || foes[0]; if (!tg) return false;
      api.castTo(u, tg.x + (u.x < tg.x ? -14 : 14), tg.y - 10, '#e6f6ff', { flash: 0, w: 4 }); G.Tornado.spawn(api, u, tg.x + (u.x < tg.x ? -14 : 14), tg.y, { r: pw > 1 ? 16 : 14, H: pw > 1 ? 50 : 44, life: pw > 1 ? 4.2 : 3.6, dps: u.atk * ap(u) * 0.75 * pw, liftMax: 9, speed: 32 });
      api.text(u.x, u.y - u.alt - u.spr.h - 6, 'Tornado', '#e6f6ff', 0.9); return true; },
    frost: (api, u, pw, foes) => { const near0 = foes.slice().sort((a, b) => api.dist(u, a) - api.dist(u, b))[0]; if (!near0) return false;
      const ang = Math.atan2(near0.y - u.y, near0.x - u.x), L = 78, half = 0.5, dmg = u.atk * ap(u) * 1.5 * pw; u.face = Math.cos(ang) >= 0 ? 1 : -1;
      for (const v of foes) { const dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy); if (d > L + v.rad) continue; let da = Math.atan2(dy, dx) - ang; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) > half + (v.rad / Math.max(8, d))) continue;
        api.damage(u, v, dmg, { type: 'frost' }); for (let s = 0; s < (pw > 1 ? 3 : 2); s++) if (v.alive) api.status(v, 'frost', 2.5, 0, u); }
      const cp = api.castPt(u), z0 = cp.z, ox0 = cp.x - u.x; // (the cone opens from the head of his staff)
      for (let i = 0; i < 46; i++) { const r = Math.random() * L, a = ang + (Math.random() - 0.5) * half * 2, x = u.x + ox0 * (1 - r / L) + Math.cos(a) * r, y = u.y + Math.sin(a) * r;
        api.FX.mote(x, y, Math.max(1, z0 * (1 - r / L) + Math.random() * 4), i % 3 ? '#cfeeff' : '#ffffff', 0.5 + Math.random() * 0.4); }
      api.S.play('swish'); api.text(u.x, u.y - u.alt - u.spr.h - 6, 'Frost Cone', '#9ae4ff', 0.9); return true; },
  };
  function pickSpell(api, u, foes, used) {
    const near = foes.filter((v) => api.dist(u, v) < 52), [, cn] = cluster(foes, 28), ground = foes.filter((v) => !api.flying(v));
    const want = [];
    if (near.length) want.push('frost');
    if (cn >= 3) want.push('fireball');
    if (foes.length >= 3) want.push('chain');
    if (ground.length) want.push('tornado');
    want.push('fireball', 'chain', 'frost', 'tornado');
    return want.find((s) => !used.includes(s));
  }
  AB.arch_spellweave = (api, u, t, T) => {
    const n = T >= 3 ? 3 : T >= 2 ? 2 : 1, pw = T >= 3 ? 1.2 : 1, used = [];
    const castOne = () => { const foes = visibleFoes(api, u); if (!foes.length) return; let s = pickSpell(api, u, foes, used);
      while (s && !SPELLS[s](api, u, pw, foes)) { used.push(s); s = pickSpell(api, u, foes, used); }
      if (s) used.push(s); { const q = api.castPt(u); api.FX.sparkle(q.x, q.y - q.z, '#e8d8ff', 5); } api.castFlash(u, '#d8c0ff', 9); u.swing = 0.2; if (G.Moves && s) G.Moves.act(u, { fireball: 'el_am_fire', chain: 'el_am_bolt', tornado: 'el_am_wind', frost: 'el_am_frost' }[s], n > 1 && used.length < n ? 0.5 : 0.72, { hit: 0.12 }); };
    castOne();
    if (n > 1) { let k = 1; api.channel(u, 0.5 * (n - 1) + 0.05, (api, u, dt, el) => { u.swing = Math.max(u.swing || 0, 0.12); if (k < n && el >= 0.5 * k) { k++; castOne(); } }); }
  };

  // ---------- Arch Mage passive: Blink — when anything gets close, or it's badly hurt, it vanishes and reappears away ----------
  function blink(api, u, from) {
    const T = u.tier || 1, [X0, X1, Y0, Y1] = bounds(api), home = (u.charm ? u.charm.team : u.team) === 0 ? -1 : 1;
    const ax = from ? u.x - from.x : home, ay = from ? u.y - from.y : 0, d = Math.hypot(ax, ay) || 1, D = 58;
    api.FX.smoke(u.x, u.y - u.alt - 6); api.FX.sparkle(u.x, u.y - u.alt - u.spr.h * 0.5, '#c8a8ff', 8);
    u.x = Math.max(X0, Math.min(X1, u.x + (ax / d) * D * 0.7 + home * D * 0.5)); u.y = Math.max(Y0, Math.min(Y1, u.y + (ay / d) * D * 0.5));
    u.invis = T >= 3 ? 3.5 : T >= 2 ? 3 : 2.5; u.blinkCD = 10; api.S.play('whoosh'); if (u._soar) { u._soar.on = false; u._soar.t = 1; }
    for (const v of api.enemies(u)) if (v.tgt === u) { v.tgt = null; v.retarget = 0; }
    api.FX.sparkle(u.x, u.y - u.alt - u.spr.h * 0.5, '#c8a8ff', 8); api.text(u.x, u.y - u.alt - u.spr.h - 8, 'Blink', '#d8c8ff', 0.9); if (G.Moves) G.Moves.act(u, 'el_am_blink', 0.5, { hit: 0.12 });
  }
  // ---------- ...and he flies as he pleases: up and across the field in a high curve to a place he likes better (out of the melee's way,
  // his foes in range), casting all the while, then he sinks and hangs there a moment. Whoever closes in on him sends him off at once ----------
  function soar(api, u, dt) {
    const F = u._soar || (u._soar = { t: 0.8 + Math.random() * 0.8, on: false, bob: Math.random() * 6 }), free = !(u.stun > 0) && !u.held && !u.snatch && !(u.grounded > 0) && !(u.z > 3); F.bob += dt;
    if (!free) { F.on = false; F.t = Math.max(F.t, 0.4); u.flyAlt = 0; return; }
    const foes = api.enemies(u).filter((v) => v.alive && !v.gone), tg = u.tgt && u.tgt.alive ? u.tgt : foes[0]; if (!tg) { u.flyAlt = 22 + 3 * Math.sin(F.bob * 1.3); return; }
    const near = foes.filter((v) => !v.def.ranged), risk = (x, y) => { let d = 999; for (const v of near) d = Math.min(d, Math.hypot(v.x - x, v.y - y) - v.rad - v.range); return d; };
    if (!F.on) { F.t -= dt; u.flyAlt = 21 + 3.5 * Math.sin(F.bob * 1.3); if (F.t > 0.15 && risk(u.x, u.y) < 12) F.t = 0.15; if (F.t > 0 || u.channel) return;
      const [X0, X1, Y0, Y1] = bounds(api); let best = null; for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283, r = 45 + Math.random() * 85, x = Math.max(X0 + 6, Math.min(X1 - 6, u.x + Math.cos(a) * r)), y = Math.max(Y0 + 6, Math.min(Y1 - 4, u.y + Math.sin(a) * r * 0.75)), go = Math.hypot(x - u.x, y - u.y), dt2 = Math.hypot(x - tg.x, y - tg.y), s = Math.min(70, risk(x, y)) * 1.1 - Math.abs(dt2 - u.range * 0.72) * 0.7 - (dt2 > u.range + tg.rad ? 60 : 0) + Math.min(60, go) * 0.35 + Math.random() * 22; if (!best || s > best[0]) best = [s, x, y, go]; }
      if (best[3] < 24) { F.t = 0.5; return; } const side = Math.random() < 0.5 ? -1 : 1; Object.assign(F, { on: true, p: 0, x0: u.x, y0: u.y, x1: best[1], y1: best[2], D: Math.max(0.5, best[3] / 88), cx: (u.x + best[1]) / 2 - (best[2] - u.y) * 0.32 * side, cy: Math.max(Y0, Math.min(Y1, (u.y + best[2]) / 2 + (best[1] - u.x) * 0.2 * side)) }); api.FX.sparkle(u.x, u.y - u.alt, '#c8a8ff', 5); api.S.play('swish', { vol: 0.35 }); }
    F.p = Math.min(1, F.p + dt / F.D); const p = F.p, e = p * p * (3 - 2 * p), q = 1 - e, x = q * q * F.x0 + 2 * q * e * F.cx + e * e * F.x1, y = q * q * F.y0 + 2 * q * e * F.cy + e * e * F.y1; u.x = x; u.y = y; u.vx = u.vy = 0; u.flyAlt = 24 + 17 * Math.sin(Math.PI * Math.min(1, p * 1.15)); u.moving = true;
    if (Math.random() < dt * 26) api.FX.mote(u.x + (Math.random() - 0.5) * 7, u.y, u.alt + Math.random() * 5, Math.random() < 0.6 ? '#c8a8ff' : '#f0e6ff', 0.5 + Math.random() * 0.4);
    if (p >= 1) { F.on = false; F.t = 1.5 + Math.random() * 1.7; }
  }
  PS.elf_archblink = {
    onStart: (api, u) => { u.blinkCD = 2; },
    onTick: (api, u, dt) => {
      soar(api, u, dt);
      if (u.blinkCD > 0) { u.blinkCD -= dt; return; }
      if (u.stun > 0 || u.held || u.snatch || u.channel || u.invis > 0) return;
      const thr = api.enemies(u).find((v) => v.alive && !v.gone && !v.def.ranged && api.gap(u, v) < 24 + u.rad + v.rad && (v.tgt === u || api.gap(u, v) < 16 + u.rad + v.rad));
      if (thr) blink(api, u, thr);
    },
    onDamaged: (api, u, src) => { if (!(u.blinkCD > 0) && u.alive && u.hp < u.maxhp * 0.45 && !(u.invis > 0) && !u.held && !G.still(u)) blink(api, u, src && src.alive ? src : null); },
  };
})();
